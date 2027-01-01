from datetime import datetime, timezone
import io
import re
from urllib.parse import parse_qs, urlparse

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_client_ip
from ..models import Certificate, Event, Organization, VerificationLog, VerificationToken
from ..security import hash_token

router = APIRouter(prefix="/api/verify", tags=["verification"])

_CERT_CODE_RE = re.compile(r"\bOLF-\d{4}-[A-Z0-9]{4,}\b", re.IGNORECASE)
_MAX_PDF_BYTES = 15 * 1024 * 1024


def _perform_verify(
    db: Session,
    request: Request,
    *,
    cert_id: str | None = None,
    token: str | None = None,
    method: str = "manual",
) -> dict:
    cert: Certificate | None = None
    lookup_val = (cert_id or token or "").strip()

    if token and token.strip():
        th = hash_token(token.strip())
        vt = db.execute(select(VerificationToken).where(VerificationToken.token_hash == th)).scalar_one_or_none()
        if vt:
            cert = db.get(Certificate, vt.certificate_id)
    elif cert_id and cert_id.strip():
        code = cert_id.strip().upper()
        cert = db.execute(select(Certificate).where(Certificate.certificate_code == code)).scalar_one_or_none()

    if not cert:
        db.add(
            VerificationLog(
                organization_id=None,
                certificate_id=None,
                lookup_value=lookup_val[:255],
                method=method,
                result_status="not_found",
                ip_address=get_client_ip(request),
                user_agent=request.headers.get("user-agent", "")[:512],
            )
        )
        db.commit()
        return {
            "status": "not_found",
            "label": "Not Found",
            "lookup": lookup_val,
        }

    # Check expiry dynamically against DB
    effective_status = cert.status
    if effective_status == "valid" and cert.expires_at:
        exp = cert.expires_at if cert.expires_at.tzinfo else cert.expires_at.replace(tzinfo=timezone.utc)
        if exp < datetime.now(timezone.utc):
            effective_status = "expired"

    org = db.get(Organization, cert.organization_id)
    event = db.get(Event, cert.event_id)
    privacy = (org.public_privacy_settings if org else None) or {}

    db.add(
        VerificationLog(
            organization_id=cert.organization_id,
            certificate_id=cert.id,
            lookup_value=lookup_val[:255],
            method=method,
            result_status=effective_status,
            ip_address=get_client_ip(request),
            user_agent=request.headers.get("user-agent", "")[:512],
        )
    )
    db.commit()

    scan_count = db.execute(
        select(func.count(VerificationLog.id)).where(VerificationLog.certificate_id == cert.id)
    ).scalar() or 0

    labels = {
        "valid": "Valid",
        "revoked": "Revoked",
        "expired": "Expired",
        "suspended": "Suspended",
    }

    return {
        "status": effective_status,
        "label": labels.get(effective_status, effective_status.title()),
        "certificate_id": cert.certificate_code,
        "event_name": cert.event_name,
        "issuer": (event.issuer_name if event and event.issuer_name else (org.name if org else "Organization")),
        "issue_date": cert.issue_date,
        "student_name": cert.student_name if privacy.get("show_student_name", True) else "Hidden by organizer",
        "college_name": cert.college_name if privacy.get("show_college_name", True) else None,
        "achievement": cert.achievement if privacy.get("show_achievement", True) else None,
        "course_name": cert.course_name if privacy.get("show_course_name", True) else None,
        "completion_date": cert.completion_date if privacy.get("show_completion_date", True) else None,
        "revocation_reason": cert.revocation_reason if effective_status in ("revoked", "suspended") else None,
        "verification_count": scan_count,
        "method": method,
    }


@router.get("")
def verify_certificate(
    request: Request,
    id: str | None = Query(default=None),
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    method = "qr" if (token and token.strip()) else "manual"
    return _perform_verify(db, request, cert_id=id, token=token, method=method)


@router.post("/pdf")
async def verify_certificate_pdf(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    filename = (file.filename or "").lower()
    ctype = (file.content_type or "").lower()
    if not filename.endswith(".pdf") and ctype != "application/pdf":
        raise HTTPException(status_code=400, detail="Please upload a valid PDF file.")

    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded PDF is empty.")
    if len(data) > _MAX_PDF_BYTES:
        raise HTTPException(status_code=400, detail="PDF file is too large (max 15 MB).")

    from pypdf import PdfReader

    try:
        reader = PdfReader(io.BytesIO(data))
    except Exception:
        raise HTTPException(status_code=400, detail="Could not parse the uploaded PDF file.")

    found_token: str | None = None
    found_id: str | None = None

    for page in reader.pages:
        # 1. Check link annotations for embedded verify URLs
        annots = page.get("/Annots") or []
        for ref in annots:
            try:
                obj = ref.get_object()
                action = obj.get("/A") or {}
                uri = str(action.get("/URI") or "")
                if uri:
                    parsed = urlparse(uri)
                    qs = parse_qs(parsed.query)
                    if qs.get("token"):
                        found_token = qs["token"][0]
                        break
                    if qs.get("id"):
                        found_id = qs["id"][0]
                        break
            except Exception:
                continue
        if found_token or found_id:
            break

        # 2. Extract page text and match certificate code (e.g. OLF-2026-XXXXXXXX)
        text = page.extract_text() or ""
        match = _CERT_CODE_RE.search(text)
        if match:
            found_id = match.group(0).upper()
            break

    if not found_token and not found_id:
        raise HTTPException(
            status_code=400,
            detail="No VeridOxx certificate ID or verification link was found in this PDF. Try uploading a PNG/JPG image of the QR code or enter the certificate ID manually.",
        )

    return _perform_verify(db, request, cert_id=found_id, token=found_token, method="pdf")
