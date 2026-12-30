from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, require_role
from ..models import Event, GenerationJob, Participant, Template, TemplateVersion
from ..services.audit import record_audit
from ..services.jobs import dispatch_generation_job
from .billing import has_full_access

router = APIRouter(prefix="/api/generation", tags=["generation"])


class StartGenerationRequest(BaseModel):
    event_id: str
    template_id: str | None = None
    template_version_id: str | None = None
    participant_ids: list[str] = Field(default_factory=list)
    idempotency_key: str | None = None


def _serialize_job(j: GenerationJob) -> dict:
    return {
        "id": j.id,
        "event_id": j.event_id,
        "template_version_id": j.template_version_id,
        "status": j.status,
        "total_count": j.total_count,
        "processed_count": j.processed_count,
        "success_count": j.success_count,
        "failure_count": j.failure_count,
        "error_summary": j.error_summary or [],
        "cancel_requested": j.cancel_requested,
        "pause_requested": j.pause_requested,
        "created_at": j.created_at.isoformat(),
        "started_at": j.started_at.isoformat() if j.started_at else None,
        "completed_at": j.completed_at.isoformat() if j.completed_at else None,
    }


@router.post("/jobs", status_code=status.HTTP_202_ACCEPTED)
def start_generation_job(
    payload: StartGenerationRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    # Idempotency check
    if payload.idempotency_key:
        existing = db.execute(
            select(GenerationJob).where(
                GenerationJob.organization_id == ctx.organization.id,
                GenerationJob.idempotency_key == payload.idempotency_key,
            )
        ).scalar_one_or_none()
        if existing:
            return _serialize_job(existing)

    event = db.execute(
        select(Event).where(Event.id == payload.event_id, Event.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found.")

    tv: TemplateVersion | None = None
    if payload.template_version_id:
        tv = db.execute(
            select(TemplateVersion).where(
                TemplateVersion.id == payload.template_version_id,
                TemplateVersion.organization_id == ctx.organization.id,
            )
        ).scalar_one_or_none()
    elif payload.template_id:
        t = db.execute(
            select(Template).where(
                Template.id == payload.template_id, Template.organization_id == ctx.organization.id
            )
        ).scalar_one_or_none()
        if not t:
            raise HTTPException(status_code=404, detail="Template not found.")
        if t.published_version_id:
            tv = db.get(TemplateVersion, t.published_version_id)
        else:
            tv = db.execute(
                select(TemplateVersion)
                .where(TemplateVersion.template_id == t.id)
                .order_by(TemplateVersion.version_number.desc())
            ).scalars().first()
            # Automatically publish immutable snapshot upon first issuance
            if tv:
                tv.is_published = True
                tv.published_at = datetime.now(timezone.utc)
                t.published_version_id = tv.id
    if not tv:
        raise HTTPException(status_code=400, detail="Please select a valid template.")

    p_query = select(func.count(Participant.id)).where(
        Participant.organization_id == ctx.organization.id,
        Participant.event_id == event.id,
        Participant.status == "valid",
    )
    if payload.participant_ids:
        p_query = p_query.where(Participant.id.in_(payload.participant_ids))
    total = db.execute(p_query).scalar() or 0
    if total == 0:
        raise HTTPException(status_code=400, detail="No valid participants found for this event.")

    # Credit enforcement: free users get 5 certificate generations; paid users use purchased credits
    if not has_full_access(ctx.user.email):
        if ctx.organization.credits_balance < total:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=(
                    f"Insufficient credits: need {total}, have {ctx.organization.credits_balance}. "
                    "Free accounts include 5 certificate generations. Purchase a credit pack on the Pricing & Billing page."
                ),
            )
        ctx.organization.credits_balance -= total

    job = GenerationJob(
        organization_id=ctx.organization.id,
        event_id=event.id,
        template_version_id=tv.id,
        idempotency_key=payload.idempotency_key,
        status="queued",
        total_count=total,
        participant_ids=payload.participant_ids,
        created_by=ctx.user.id,
    )
    db.add(job)
    db.flush()

    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="generation.queued",
        entity_type="generation_job",
        entity_id=job.id,
        details={"event_id": event.id, "total_count": total, "template_version_id": tv.id},
        ip_address=get_client_ip(request),
    )
    db.commit()

    dispatch_generation_job(job.id)
    return _serialize_job(job)


@router.get("/jobs")
def list_jobs(
    event_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    q = select(GenerationJob).where(GenerationJob.organization_id == ctx.organization.id)
    if event_id:
        q = q.where(GenerationJob.event_id == event_id)
    rows = db.execute(q.order_by(GenerationJob.created_at.desc()).limit(50)).scalars().all()
    return [_serialize_job(j) for j in rows]


@router.get("/jobs/{job_id}")
def get_job(job_id: str, db: Session = Depends(get_db), ctx: AuthContext = Depends(get_auth_context)):
    job = db.execute(
        select(GenerationJob).where(
            GenerationJob.id == job_id, GenerationJob.organization_id == ctx.organization.id
        )
    ).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    return _serialize_job(job)


@router.post("/jobs/{job_id}/cancel")
def cancel_job(
    job_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    job = db.execute(
        select(GenerationJob).where(
            GenerationJob.id == job_id, GenerationJob.organization_id == ctx.organization.id
        )
    ).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    job.cancel_requested = True
    if job.status in ("queued", "paused"):
        job.status = "cancelled"
        job.completed_at = datetime.now(timezone.utc)
    db.commit()
    return _serialize_job(job)


@router.post("/jobs/{job_id}/pause")
def pause_job(
    job_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    job = db.execute(
        select(GenerationJob).where(
            GenerationJob.id == job_id, GenerationJob.organization_id == ctx.organization.id
        )
    ).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    job.pause_requested = True
    db.commit()
    return _serialize_job(job)


@router.post("/jobs/{job_id}/resume")
def resume_job(
    job_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    job = db.execute(
        select(GenerationJob).where(
            GenerationJob.id == job_id, GenerationJob.organization_id == ctx.organization.id
        )
    ).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job.status not in ("paused", "failed"):
        raise HTTPException(status_code=400, detail="Only paused or failed jobs can be resumed.")
    job.pause_requested = False
    job.cancel_requested = False
    job.status = "queued"
    db.commit()
    dispatch_generation_job(job.id)
    return _serialize_job(job)
