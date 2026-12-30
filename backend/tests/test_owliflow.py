import io
import os
import sys
import tempfile
import time
import zipfile

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

os.environ["APP_ENV"] = "test"
_tmp_dir = tempfile.mkdtemp(prefix="owliflow_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_tmp_dir, 'test.db').replace(os.sep, '/')}"
os.environ["LOCAL_STORAGE_DIR"] = os.path.join(_tmp_dir, "storage")
os.environ["EMAIL_PROVIDER"] = "none"

import pytest
from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app


@pytest.fixture(scope="module")
def client():
    init_db()
    with TestClient(app) as c:
        yield c


def _wait_for_job(client: TestClient, headers: dict, job_id: str, timeout: float = 10.0) -> dict:
    deadline = time.time() + timeout
    while time.time() < deadline:
        r = client.get(f"/api/generation/jobs/{job_id}", headers=headers)
        assert r.status_code == 200
        data = r.json()
        if data["status"] in ("completed", "failed", "cancelled"):
            return data
        time.sleep(0.05)
    raise AssertionError(f"Job {job_id} did not finish within {timeout}s")


def _wait_for_export(client: TestClient, headers: dict, export_id: str, timeout: float = 10.0) -> dict:
    deadline = time.time() + timeout
    while time.time() < deadline:
        r = client.get("/api/certificates/exports/list", headers=headers)
        assert r.status_code == 200
        for item in r.json():
            if item["id"] == export_id and item["status"] in ("completed", "failed"):
                return item
        time.sleep(0.05)
    raise AssertionError(f"Export {export_id} did not finish within {timeout}s")


def test_health(client: TestClient):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert r.json()["email_configured"] is False


def test_full_saas_workflow_and_security(client: TestClient):
    # 1. Signup Org A (Owner)
    r_a = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Alice Owner",
            "email": "alice@orga.example.com",
            "password": "StrongPassword123!",
            "organization_name": "Org Alpha",
        },
    )
    assert r_a.status_code == 201, r_a.text
    tok_a = r_a.json()["session_token"]
    headers_a = {"Authorization": f"Bearer {tok_a}"}
    assert r_a.json()["active_organization"]["role"] == "owner"

    # 2. Signup Org B (Owner) for tenant isolation checks
    r_b = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Bob Owner",
            "email": "bob@orgb.example.com",
            "password": "StrongPassword123!",
            "organization_name": "Org Beta",
        },
    )
    assert r_b.status_code == 201, r_b.text
    tok_b = r_b.json()["session_token"]
    headers_b = {"Authorization": f"Bearer {tok_b}"}

    # 2b. Free account starts with 5 credits and team/admin access is locked until purchase
    assert r_a.json()["active_organization"]["credits_balance"] == 5
    assert r_a.json()["active_organization"]["admin_access_unlocked"] is False
    r_locked = client.post(
        "/api/orgs/members",
        headers=headers_a,
        json={"email": "viewer@orga.example.com", "full_name": "Vera Viewer", "role": "viewer"},
    )
    assert r_locked.status_code == 402

    # Purchase Starter Pack (INR ₹499 + 18% GST) to add 100 credits & unlock admin access
    r_pay = client.post(
        "/api/billing/checkout",
        headers=headers_a,
        json={"plan_id": "starter", "payment_method": "upi", "upi_id": "alice@okicici"},
    )
    assert r_pay.status_code == 201, r_pay.text
    assert r_pay.json()["credits_balance"] == 105
    assert r_pay.json()["admin_access_unlocked"] is True

    # 3. Add Viewer to Org A and verify RBAC blocks writes
    r_mem = client.post(
        "/api/orgs/members",
        headers=headers_a,
        json={
            "email": "viewer@orga.example.com",
            "full_name": "Vera Viewer",
            "role": "viewer",
            "temporary_password": "ViewerPassword123!",
        },
    )
    assert r_mem.status_code == 201, r_mem.text
    r_v_login = client.post(
        "/api/auth/login",
        json={"email": "viewer@orga.example.com", "password": "ViewerPassword123!"},
    )
    assert r_v_login.status_code == 200
    headers_viewer = {"Authorization": f"Bearer {r_v_login.json()['session_token']}"}
    r_forbidden = client.post(
        "/api/events",
        headers=headers_viewer,
        json={"name": "Unauthorized Event"},
    )
    assert r_forbidden.status_code == 403

    # 4. Create Event in Org A
    r_ev = client.post(
        "/api/events",
        headers=headers_a,
        json={
            "name": "National Hackathon 2026",
            "category": "hackathon",
            "certificate_type": "winner",
            "signatory_name": "Dr. Rao",
            "signatory_title": "Director",
        },
    )
    assert r_ev.status_code == 201
    event_id = r_ev.json()["id"]

    # Tenant isolation: Org B cannot access Org A's event
    assert client.get(f"/api/events/{event_id}", headers=headers_b).status_code == 404

    # 5. CSV import: valid rows + identical names with different emails (NOT duplicates!)
    #    + 1 duplicate email + 1 invalid email + 1 missing name
    csv_content = (
        "Full Name,Email,College,Achievement\n"
        "Priya Sharma,priya1@example.com,IIT Delhi,Winner\n"
        "Priya Sharma,priya2@example.com,NIT Surathkal,Runner-up\n"
        "Duplicate Person,priya1@example.com,IIT Bombay,Participant\n"
        "Bad Email,not-an-email,DTU,Participant\n"
        ",emptyname@example.com,BITS,Participant\n"
    )
    r_prev = client.post(
        "/api/participants/import/preview",
        headers=headers_a,
        data={"event_id": event_id},
        files={"file": ("participants.csv", csv_content.encode("utf-8"), "text/csv")},
    )
    assert r_prev.status_code == 200, r_prev.text
    imp_id = r_prev.json()["import_id"]
    mapping = r_prev.json()["suggested_mapping"]
    assert mapping["student_name"] == "Full Name"
    assert mapping["email"] == "Email"

    r_conf = client.post(
        "/api/participants/import/confirm",
        headers=headers_a,
        json={"import_id": imp_id, "column_mapping": mapping, "duplicate_key": "email"},
    )
    assert r_conf.status_code == 200, r_conf.text
    stats = r_conf.json()
    assert stats["total_rows"] == 5
    assert stats["valid_rows"] == 2  # Both Priya Sharma rows kept!
    assert stats["duplicate_rows"] == 1
    assert stats["invalid_rows"] == 2
    assert stats["has_error_report"] is True

    r_err_csv = client.get(f"/api/participants/imports/{imp_id}/errors", headers=headers_a)
    assert r_err_csv.status_code == 200
    assert "duplicate" in r_err_csv.text
    assert "invalid" in r_err_csv.text

    # 6. Create & Publish Template + verify version immutability
    r_tpl = client.post(
        "/api/templates",
        headers=headers_a,
        json={"name": "Hackathon Gold", "mode": "studio", "theme": "gold"},
    )
    assert r_tpl.status_code == 201
    tpl_id = r_tpl.json()["id"]

    r_pub = client.post(f"/api/templates/{tpl_id}/publish", headers=headers_a)
    assert r_pub.status_code == 200
    v1_id = r_pub.json()["published_version_id"]

    # Editing a published template creates v2 draft without changing v1!
    r_draft = client.put(
        f"/api/templates/{tpl_id}/draft",
        headers=headers_a,
        json={"design_json": {"theme": "indigo", "elements": []}},
    )
    assert r_draft.status_code == 200
    assert r_draft.json()["latest_version_number"] == 2
    assert r_draft.json()["published_version_id"] == v1_id

    # 7. Background Bulk Generation
    r_job = client.post(
        "/api/generation/jobs",
        headers=headers_a,
        json={"event_id": event_id, "template_id": tpl_id, "idempotency_key": "job-1"},
    )
    assert r_job.status_code == 202
    job_id = r_job.json()["id"]

    # Idempotency check returns same job
    r_job_dup = client.post(
        "/api/generation/jobs",
        headers=headers_a,
        json={"event_id": event_id, "template_id": tpl_id, "idempotency_key": "job-1"},
    )
    assert r_job_dup.json()["id"] == job_id

    job_done = _wait_for_job(client, headers_a, job_id)
    assert job_done["status"] == "completed"
    assert job_done["success_count"] == 2
    assert job_done["failure_count"] == 0

    # 8. Certificate Library & Unique IDs & PDF Download
    r_certs = client.get("/api/certificates", headers=headers_a)
    assert r_certs.status_code == 200
    certs = r_certs.json()["items"]
    assert len(certs) == 2
    codes = {c["certificate_code"] for c in certs}
    assert len(codes) == 2  # Every certificate ID is unique!

    cert1 = certs[0]
    r_pdf = client.get(f"/api/certificates/{cert1['id']}/download", headers=headers_a)
    assert r_pdf.status_code == 200
    assert r_pdf.content.startswith(b"%PDF")

    # Tenant isolation: Org B cannot see or download Org A's certificates
    assert client.get(f"/api/certificates/{cert1['id']}", headers=headers_b).status_code == 404
    assert client.get(f"/api/certificates/{cert1['id']}/download", headers=headers_b).status_code == 404

    # 9. Public Verification (Valid -> Revoke -> Revoked -> Reissue -> Valid)
    r_ver = client.get(f"/api/verify?id={cert1['certificate_code']}")
    assert r_ver.status_code == 200
    assert r_ver.json()["status"] == "valid"

    assert client.get("/api/verify?id=OLF-9999-DOESNTEXIST").json()["status"] == "not_found"

    r_rev = client.post(
        f"/api/certificates/{cert1['id']}/status",
        headers=headers_a,
        json={"status": "revoked", "reason": "Name correction required"},
    )
    assert r_rev.status_code == 200
    assert client.get(f"/api/verify?id={cert1['certificate_code']}").json()["status"] == "revoked"

    r_reissue = client.post(
        f"/api/certificates/{cert1['id']}/reissue",
        headers=headers_a,
        json={"student_name": "Priya Sharma (Updated)"},
    )
    assert r_reissue.status_code == 201
    new_code = r_reissue.json()["certificate_code"]
    assert new_code != cert1["certificate_code"]
    assert client.get(f"/api/verify?id={new_code}").json()["status"] == "valid"

    # 10. Bulk ZIP Export with signed download link
    r_exp = client.post(
        "/api/certificates/exports",
        headers=headers_a,
        json={"event_id": event_id, "export_type": "zip"},
    )
    assert r_exp.status_code == 202
    exp_done = _wait_for_export(client, headers_a, r_exp.json()["id"])
    assert exp_done["status"] == "completed"
    assert exp_done["download_url"]
    r_zip = client.get(exp_done["download_url"])
    assert r_zip.status_code == 200
    with zipfile.ZipFile(io.BytesIO(r_zip.content)) as zf:
        assert len(zf.namelist()) >= 2

    # 11. Email delivery never fakes sent when credentials are missing
    r_mail = client.post(
        "/api/emails/send",
        headers=headers_a,
        json={"certificate_ids": [r_reissue.json()["id"]]},
    )
    assert r_mail.status_code == 201
    assert r_mail.json()["configured"] is False
    assert r_mail.json()["deliveries"][0]["status"] == "pending_credentials"

    # 12. Real DB Analytics & Audit Logs
    r_ana = client.get("/api/analytics/overview", headers=headers_a)
    assert r_ana.status_code == 200
    ana = r_ana.json()
    assert ana["events"] == 1
    assert ana["participants"] == 2
    assert ana["certificates"] == 3  # 2 original + 1 reissued
    assert ana["certificates_revoked"] == 1
    assert ana["verifications"] >= 3

    r_audit = client.get("/api/analytics/audit-logs", headers=headers_a)
    assert r_audit.status_code == 200
    assert len(r_audit.json()) >= 5
