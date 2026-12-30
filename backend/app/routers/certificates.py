from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, require_role
from ..models import (
    Certificate,
    EmailDelivery,
    Event,
    ExportJob,
    Organization,
    Template,
    TemplateVersion,
    VerificationLog,
    VerificationToken,
)
from ..security import (
    generate_certificate_id,
    generate_token,
    hash_token,
    make_signed_download_params,
    verify_signed_download,
)
from ..services.audit import record_audit
from ..services.jobs import dispatch_export_job
from ..services.pdf_engine import render_certificate_pdf
from ..services.storage import get_bytes, put_bytes

router = APIRouter(prefix="/api/certificates", tags=["certificates"])


class RevokeRequest(BaseModel):
    reason: str = Field(default="Revoked by organizer", max_length=500)
    status: str = Field(default="revoked", pattern="^(revoked|suspended|expired|valid)$")


class ReissueRequest(BaseModel):
    student_name: str | None = Field(default=None, min_length=2, max_length=255)
    achievement: str | None = None
    college_name: str | None = None
    course_name: str | None = None


class CreateExportRequest(BaseModel):
    event_id: str | None = None
    export_type: str = Field(default="zip", pattern="^(zip|combined_pdf)$")
    certificate_ids: list[str] = Field(default_factory=list)


def _serialize_cert(c: Certificate) -> dict:
    return {
        "id": c.id,
        "certificate_code": c.certificate_code,
        "event_id": c.event_id,
        "event_name": c.event_name,
        "participant_id": c.participant_id,
        "template_version_id": c.template_version_id,
        "status": c.status,
        "student_name": c.student_name,
        "college_name": c.college_name,
        "achievement": c.achievement,
        "course_name": c.course_name,
        "recipient_email": c.recipient_email,
        "issue_date": c.issue_date,
        "completion_date": c.completion_date,
        "revocation_reason": c.revocation_reason,
        "revoked_at": c.revoked_at.isoformat() if c.revoked_at else None,
        "reissued_from_id": c.reissued_from_id,
        "has_pdf": bool(c.pdf_key),
        "issued_at": c.issued_at.isoformat(),
    }


@router.get("")
def list_certificates(
    search: str = Query(default=""),
    event_id: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    q = select(Certificate).where(Certificate.organization_id == ctx.organization.id)
    if event_id:
        q = q.where(Certificate.event_id == event_id)
    if status_filter:
        q = q.where(Certificate.status == status_filter)
    if search.strip():
        like = f"%{search.strip()}%"
        q = q.where(
            or_(
                Certificate.student_name.ilike(like),
                Certificate.certificate_code.ilike(like),
                Certificate.recipient_email.ilike(like),
                Certificate.event_name.ilike(like),
            )
        )
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar() or 0
    rows = (
        db.execute(q.order_by(Certificate.issued_at.desc()).offset((page - 1) * page_size).limit(page_size))
        .scalars()
        .all()
    )
    return {"total": total, "page": page, "page_size": page_size, "items": [_serialize_cert(c) for c in rows]}


@router.get("/{cert_id}")
def get_certificate(
    cert_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    cert = db.execute(
        select(Certificate).where(Certificate.id == cert_id, Certificate.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found.")
    verifications = db.execute(
        select(VerificationLog)
        .where(VerificationLog.certificate_id == cert.id)
        .order_by(VerificationLog.checked_at.desc())
        .limit(50)
    ).scalars().all()
    emails = db.execute(
        select(EmailDelivery)
        .where(EmailDelivery.certificate_id == cert.id)
        .order_by(EmailDelivery.created_at.desc())
        .limit(20)
    ).scalars().all()
    data = _serialize_cert(cert)
    data["verification_history"] = [
        {
            "id": v.id,
            "method": v.method,
            "result_status": v.result_status,
            "ip_address": v.ip_address,
            "checked_at": v.checked_at.isoformat(),
        }
        for v in verifications
    ]
    data["email_history"] = [
        {
            "id": e.id,
            "recipient_email": e.recipient_email,
            "status": e.status,
            "provider": e.provider,
            "last_error": e.last_error,
            "created_at": e.created_at.isoformat(),
        }
        for e in emails
    ]
    return data


@router.get("/{cert_id}/download")
def download_certificate_pdf(
    cert_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    cert = db.execute(
        select(Certificate).where(Certificate.id == cert_id, Certificate.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not cert or not cert.pdf_key:
        raise HTTPException(status_code=404, detail="Certificate PDF not found.")
    data = get_bytes(cert.pdf_key)
    if not data:
        raise HTTPException(status_code=404, detail="Certificate PDF file missing.")
    return Response(
        content=data,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{cert.certificate_code}.pdf"'},
    )


@router.post("/{cert_id}/status")
def update_certificate_status(
    cert_id: str,
    payload: RevokeRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    cert = db.execute(
        select(Certificate).where(Certificate.id == cert_id, Certificate.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found.")
    cert.status = payload.status
    if payload.status == "revoked":
        cert.revocation_reason = payload.reason
        cert.revoked_at = datetime.now(timezone.utc)
    elif payload.status == "valid":
        cert.revocation_reason = None
        cert.revoked_at = None
    else:
        cert.revocation_reason = payload.reason

    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action=f"certificate.{payload.status}",
        entity_type="certificate",
        entity_id=cert.id,
        details={"certificate_code": cert.certificate_code, "reason": payload.reason},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _serialize_cert(cert)


@router.post("/{cert_id}/reissue", status_code=status.HTTP_201_CREATED)
def reissue_certificate(
    cert_id: str,
    payload: ReissueRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    old = db.execute(
        select(Certificate).where(Certificate.id == cert_id, Certificate.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not old:
        raise HTTPException(status_code=404, detail="Original certificate not found.")

    org = db.get(Organization, old.organization_id)
    event = db.get(Event, old.event_id)
    tv = db.get(TemplateVersion, old.template_version_id)
    template = db.get(Template, tv.template_id) if tv else None
    if not org or not event or not tv or not template:
        raise HTTPException(status_code=400, detail="Missing related metadata for reissue.")

    # Revoke old certificate
    old.status = "revoked"
    old.revocation_reason = "Reissued with updated details"
    old.revoked_at = datetime.now(timezone.utc)

    # Mint new certificate with fresh ID & hashed token
    new_code = generate_certificate_id(datetime.now(timezone.utc).year)
    raw_token = generate_token(24)
    verify_url = f"{settings.public_app_url}/verify?token={raw_token}"
    issue_date_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    student_name = payload.student_name or old.student_name
    achievement = payload.achievement if payload.achievement is not None else old.achievement
    college_name = payload.college_name if payload.college_name is not None else old.college_name
    course_name = payload.course_name if payload.course_name is not None else old.course_name

    pdf_bytes = render_certificate_pdf(
        design_json=tv.design_json or {},
        background_key=tv.background_key,
        width=template.width,
        height=template.height,
        field_values={
            "student_name": student_name,
            "college_name": college_name or "",
            "event_name": event.name,
            "certificate_id": new_code,
            "issue_date": issue_date_str,
            "completion_date": old.completion_date or "",
            "achievement": achievement or "",
            "course_name": course_name or "",
            "issuer_name": event.issuer_name or org.name,
            "signatory_name": event.signatory_name or org.name,
            "signatory_title": event.signatory_title or "Authorized Signatory",
        },
        verify_url=verify_url,
    )
    pdf_key = f"orgs/{org.id}/certs/{new_code}.pdf"
    put_bytes(pdf_key, pdf_bytes)

    new_cert = Certificate(
        organization_id=org.id,
        event_id=event.id,
        participant_id=old.participant_id,
        template_version_id=tv.id,
        certificate_code=new_code,
        status="valid",
        student_name=student_name,
        college_name=college_name,
        event_name=event.name,
        achievement=achievement,
        course_name=course_name,
        recipient_email=old.recipient_email,
        issue_date=issue_date_str,
        completion_date=old.completion_date,
        pdf_key=pdf_key,
        reissued_from_id=old.id,
    )
    db.add(new_cert)
    db.flush()
    db.add(VerificationToken(organization_id=org.id, certificate_id=new_cert.id, token_hash=hash_token(raw_token)))

    record_audit(
        db,
        organization_id=org.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="certificate.reissued",
        entity_type="certificate",
        entity_id=new_cert.id,
        details={"old_id": old.id, "old_code": old.certificate_code, "new_code": new_code},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _serialize_cert(new_cert)


@router.post("/exports", status_code=status.HTTP_202_ACCEPTED)
def create_export(
    payload: CreateExportRequest,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    exp = ExportJob(
        organization_id=ctx.organization.id,
        event_id=payload.event_id,
        export_type=payload.export_type,
        certificate_ids=payload.certificate_ids,
        status="queued",
        created_by=ctx.user.id,
    )
    db.add(exp)
    db.commit()
    dispatch_export_job(exp.id)
    return {
        "id": exp.id,
        "export_type": exp.export_type,
        "status": exp.status,
        "certificate_count": exp.certificate_count,
    }


@router.get("/exports/list")
def list_exports(db: Session = Depends(get_db), ctx: AuthContext = Depends(get_auth_context)):
    rows = db.execute(
        select(ExportJob)
        .where(ExportJob.organization_id == ctx.organization.id)
        .order_by(ExportJob.created_at.desc())
        .limit(30)
    ).scalars().all()
    items = []
    for e in rows:
        signed_url = None
        if e.status == "completed" and e.file_key:
            expires, sig = make_signed_download_params(e.file_key)
            signed_url = f"/api/certificates/exports/{e.id}/download?expires={expires}&sig={sig}"
        items.append(
            {
                "id": e.id,
                "export_type": e.export_type,
                "status": e.status,
                "certificate_count": e.certificate_count,
                "download_url": signed_url,
                "error_message": e.error_message,
                "created_at": e.created_at.isoformat(),
                "completed_at": e.completed_at.isoformat() if e.completed_at else None,
            }
        )
    return items


@router.get("/exports/{export_id}/download")
def download_export(
    export_id: str,
    expires: int = Query(...),
    sig: str = Query(...),
    db: Session = Depends(get_db),
):
    exp = db.get(ExportJob, export_id)
    if not exp or not exp.file_key:
        raise HTTPException(status_code=404, detail="Export not found.")
    if not verify_signed_download(exp.file_key, expires, sig):
        raise HTTPException(status_code=403, detail="Signed download link is invalid or expired.")
    data = get_bytes(exp.file_key)
    if not data:
        raise HTTPException(status_code=404, detail="Export file missing.")
    media = "application/zip" if exp.export_type == "zip" else "application/pdf"
    ext = "zip" if exp.export_type == "zip" else "pdf"
    return Response(
        content=data,
        media_type=media,
        headers={"Content-Disposition": f'attachment; filename="owliflow-export-{exp.id[:8]}.{ext}"'},
    )
