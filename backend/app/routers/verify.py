from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_client_ip
from ..models import Certificate, Event, Organization, VerificationLog, VerificationToken
from ..security import hash_token

router = APIRouter(prefix="/api/verify", tags=["verification"])


@router.get("")
def verify_certificate(
    request: Request,
    id: str | None = Query(default=None),
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    cert: Certificate | None = None
    method = "manual"
    lookup_val = (id or token or "").strip()

    if token and token.strip():
        method = "qr"
        th = hash_token(token.strip())
        vt = db.execute(select(VerificationToken).where(VerificationToken.token_hash == th)).scalar_one_or_none()
        if vt:
            cert = db.get(Certificate, vt.certificate_id)
    elif id and id.strip():
        method = "manual"
        code = id.strip().upper()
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
