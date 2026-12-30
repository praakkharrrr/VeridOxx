from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, require_role
from ..models import Certificate, EmailDelivery
from ..services.audit import record_audit
from ..services.email import send_email
from ..services.storage import get_bytes

router = APIRouter(prefix="/api/emails", tags=["emails"])


class SendEmailsRequest(BaseModel):
    certificate_ids: list[str] = Field(min_length=1)
    subject: str | None = Field(default=None, max_length=255)
    attach_pdf: bool = True


@router.get("/status")
def email_provider_status(ctx: AuthContext = Depends(get_auth_context)):
    return {
        "provider": settings.email_provider,
        "configured": settings.email_configured,
        "from_address": settings.email_from_address if settings.email_configured else None,
        "note": (
            "Email provider is active."
            if settings.email_configured
            else "Pending credentials: set EMAIL_PROVIDER=resend and RESEND_API_KEY (or AWS SES keys) in .env."
        ),
    }


@router.post("/send", status_code=status.HTTP_201_CREATED)
def send_certificate_emails(
    payload: SendEmailsRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    certs = db.execute(
        select(Certificate).where(
            Certificate.organization_id == ctx.organization.id,
            Certificate.id.in_(payload.certificate_ids),
        )
    ).scalars().all()
    if not certs:
        raise HTTPException(status_code=404, detail="No matching certificates found.")

    results = []
    for cert in certs:
        if not cert.recipient_email:
            delivery = EmailDelivery(
                organization_id=ctx.organization.id,
                certificate_id=cert.id,
                recipient_email="missing",
                subject=payload.subject or f"Your certificate: {cert.event_name}",
                provider=settings.email_provider,
                status="failed",
                attempts=1,
                last_error="Participant does not have an email address on record.",
            )
            db.add(delivery)
            db.flush()
            results.append({"id": delivery.id, "certificate_id": cert.id, "status": delivery.status})
            continue

        subject = payload.subject or f"Your certificate for {cert.event_name}"
        verify_url = f"{settings.public_app_url}/verify?id={cert.certificate_code}"
        html_body = (
            f"<p>Hello {cert.student_name},</p>"
            f"<p>Your certificate for <strong>{cert.event_name}</strong> issued by "
            f"<strong>{ctx.organization.name}</strong> is ready.</p>"
            f"<p>Certificate ID: <code>{cert.certificate_code}</code></p>"
            f"<p><a href='{verify_url}'>Verify your certificate online</a></p>"
        )
        pdf_bytes = get_bytes(cert.pdf_key) if (payload.attach_pdf and cert.pdf_key) else None
        res = send_email(
            to_email=cert.recipient_email,
            subject=subject,
            html_body=html_body,
            attachment_filename=f"{cert.certificate_code}.pdf" if pdf_bytes else None,
            attachment_bytes=pdf_bytes,
        )
        delivery = EmailDelivery(
            organization_id=ctx.organization.id,
            certificate_id=cert.id,
            recipient_email=cert.recipient_email,
            subject=subject,
            provider=res.provider,
            status=res.status,
            provider_message_id=res.message_id,
            attempts=1,
            last_error=res.error,
            sent_at=datetime.now(timezone.utc) if res.status == "sent" else None,
        )
        db.add(delivery)
        db.flush()
        results.append(
            {
                "id": delivery.id,
                "certificate_id": cert.id,
                "recipient_email": delivery.recipient_email,
                "status": delivery.status,
                "error": delivery.last_error,
            }
        )

    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="emails.dispatched",
        entity_type="email_delivery",
        details={"count": len(results), "configured": settings.email_configured},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"configured": settings.email_configured, "deliveries": results}


@router.get("/history")
def list_email_history(
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    q = select(EmailDelivery).where(EmailDelivery.organization_id == ctx.organization.id)
    if status_filter:
        q = q.where(EmailDelivery.status == status_filter)
    rows = db.execute(q.order_by(EmailDelivery.created_at.desc()).limit(100)).scalars().all()
    return [
        {
            "id": e.id,
            "certificate_id": e.certificate_id,
            "recipient_email": e.recipient_email,
            "subject": e.subject,
            "provider": e.provider,
            "status": e.status,
            "attempts": e.attempts,
            "last_error": e.last_error,
            "sent_at": e.sent_at.isoformat() if e.sent_at else None,
            "created_at": e.created_at.isoformat(),
        }
        for e in rows
    ]


@router.post("/{delivery_id}/retry")
def retry_email(
    delivery_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    delivery = db.execute(
        select(EmailDelivery).where(
            EmailDelivery.id == delivery_id, EmailDelivery.organization_id == ctx.organization.id
        )
    ).scalar_one_or_none()
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery record not found.")
    cert = db.get(Certificate, delivery.certificate_id)
    if not cert or delivery.recipient_email == "missing":
        raise HTTPException(status_code=400, detail="Cannot retry delivery without valid recipient email.")

    pdf_bytes = get_bytes(cert.pdf_key) if cert.pdf_key else None
    res = send_email(
        to_email=delivery.recipient_email,
        subject=delivery.subject,
        html_body=f"<p>Your certificate <strong>{cert.certificate_code}</strong> is ready.</p>",
        attachment_filename=f"{cert.certificate_code}.pdf" if pdf_bytes else None,
        attachment_bytes=pdf_bytes,
    )
    delivery.attempts += 1
    delivery.status = res.status
    delivery.provider = res.provider
    delivery.provider_message_id = res.message_id
    delivery.last_error = res.error
    if res.status == "sent":
        delivery.sent_at = datetime.now(timezone.utc)
    db.commit()
    return {
        "id": delivery.id,
        "status": delivery.status,
        "attempts": delivery.attempts,
        "last_error": delivery.last_error,
    }
