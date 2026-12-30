from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import AuthContext, get_auth_context
from ..models import (
    AuditLog,
    Certificate,
    EmailDelivery,
    Event,
    GenerationJob,
    Participant,
    VerificationLog,
)

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/overview")
def analytics_overview(
    event_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    org_id = ctx.organization.id

    ev_total = db.execute(select(func.count(Event.id)).where(Event.organization_id == org_id)).scalar() or 0

    p_q = select(func.count(Participant.id)).where(Participant.organization_id == org_id)
    if event_id:
        p_q = p_q.where(Participant.event_id == event_id)
    p_total = db.execute(p_q).scalar() or 0

    c_q = select(func.count(Certificate.id)).where(Certificate.organization_id == org_id)
    if event_id:
        c_q = c_q.where(Certificate.event_id == event_id)
    c_total = db.execute(c_q).scalar() or 0

    revoked_total = db.execute(
        c_q.where(Certificate.status == "revoked")
    ).scalar() or 0

    valid_total = db.execute(
        c_q.where(Certificate.status == "valid")
    ).scalar() or 0

    pending_jobs = db.execute(
        select(func.count(GenerationJob.id)).where(
            GenerationJob.organization_id == org_id,
            GenerationJob.status.in_(["queued", "running", "paused"]),
        )
    ).scalar() or 0

    failed_jobs = db.execute(
        select(func.count(GenerationJob.id)).where(
            GenerationJob.organization_id == org_id,
            GenerationJob.status == "failed",
        )
    ).scalar() or 0

    emails_sent = db.execute(
        select(func.count(EmailDelivery.id)).where(
            EmailDelivery.organization_id == org_id,
            EmailDelivery.status == "sent",
        )
    ).scalar() or 0

    emails_pending = db.execute(
        select(func.count(EmailDelivery.id)).where(
            EmailDelivery.organization_id == org_id,
            EmailDelivery.status.in_(["pending_credentials", "queued"]),
        )
    ).scalar() or 0

    emails_failed = db.execute(
        select(func.count(EmailDelivery.id)).where(
            EmailDelivery.organization_id == org_id,
            EmailDelivery.status == "failed",
        )
    ).scalar() or 0

    verifications_total = db.execute(
        select(func.count(VerificationLog.id)).where(VerificationLog.organization_id == org_id)
    ).scalar() or 0

    # Per-event breakdown (real DB rows)
    events = db.execute(
        select(Event).where(Event.organization_id == org_id).order_by(Event.created_at.desc()).limit(10)
    ).scalars().all()
    by_event = []
    for ev in events:
        ev_p = db.execute(
            select(func.count(Participant.id)).where(
                Participant.organization_id == org_id, Participant.event_id == ev.id
            )
        ).scalar() or 0
        ev_c = db.execute(
            select(func.count(Certificate.id)).where(
                Certificate.organization_id == org_id, Certificate.event_id == ev.id
            )
        ).scalar() or 0
        by_event.append({"event_id": ev.id, "event_name": ev.name, "participants": ev_p, "certificates": ev_c})

    return {
        "events": ev_total,
        "participants": p_total,
        "certificates": c_total,
        "certificates_valid": valid_total,
        "certificates_revoked": revoked_total,
        "jobs_pending": pending_jobs,
        "jobs_failed": failed_jobs,
        "emails_sent": emails_sent,
        "emails_pending": emails_pending,
        "emails_failed": emails_failed,
        "verifications": verifications_total,
        "by_event": by_event,
    }


@router.get("/audit-logs")
def list_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    rows = db.execute(
        select(AuditLog)
        .where(AuditLog.organization_id == ctx.organization.id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    ).scalars().all()
    return [
        {
            "id": a.id,
            "action": a.action,
            "entity_type": a.entity_type,
            "entity_id": a.entity_id,
            "actor_email": a.actor_email,
            "details": a.details,
            "ip_address": a.ip_address,
            "created_at": a.created_at.isoformat(),
        }
        for a in rows
    ]
