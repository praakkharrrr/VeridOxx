from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, require_role
from ..models import Certificate, Event, Participant
from ..services.audit import record_audit

router = APIRouter(prefix="/api/events", tags=["events"])


class EventCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    category: str = Field(default="workshop", max_length=64)
    certificate_type: str = Field(default="participation", max_length=64)
    description: str | None = None
    event_date: str | None = None
    completion_date: str | None = None
    issuer_name: str | None = None
    signatory_name: str | None = None
    signatory_title: str | None = None


class EventUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    category: str | None = Field(default=None, max_length=64)
    certificate_type: str | None = Field(default=None, max_length=64)
    description: str | None = None
    event_date: str | None = None
    completion_date: str | None = None
    issuer_name: str | None = None
    signatory_name: str | None = None
    signatory_title: str | None = None
    archived: bool | None = None


def _serialize_event(db: Session, ev: Event) -> dict:
    p_count = db.execute(
        select(func.count(Participant.id)).where(
            Participant.event_id == ev.id, Participant.organization_id == ev.organization_id
        )
    ).scalar() or 0
    c_count = db.execute(
        select(func.count(Certificate.id)).where(
            Certificate.event_id == ev.id, Certificate.organization_id == ev.organization_id
        )
    ).scalar() or 0
    return {
        "id": ev.id,
        "organization_id": ev.organization_id,
        "name": ev.name,
        "category": ev.category,
        "certificate_type": ev.certificate_type,
        "description": ev.description,
        "event_date": ev.event_date,
        "completion_date": ev.completion_date,
        "issuer_name": ev.issuer_name,
        "signatory_name": ev.signatory_name,
        "signatory_title": ev.signatory_title,
        "archived": ev.archived,
        "participant_count": p_count,
        "certificate_count": c_count,
        "created_at": ev.created_at.isoformat(),
        "updated_at": ev.updated_at.isoformat(),
    }


@router.get("")
def list_events(
    include_archived: bool = Query(default=False),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    q = select(Event).where(Event.organization_id == ctx.organization.id)
    if not include_archived:
        q = q.where(Event.archived.is_(False))
    events = db.execute(q.order_by(Event.created_at.desc())).scalars().all()
    return [_serialize_event(db, ev) for ev in events]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreateRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    ev = Event(
        organization_id=ctx.organization.id,
        name=payload.name.strip(),
        category=payload.category.strip(),
        certificate_type=payload.certificate_type.strip(),
        description=payload.description,
        event_date=payload.event_date,
        completion_date=payload.completion_date,
        issuer_name=(payload.issuer_name or ctx.organization.name).strip(),
        signatory_name=payload.signatory_name,
        signatory_title=payload.signatory_title,
        created_by=ctx.user.id,
    )
    db.add(ev)
    db.flush()
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="event.created",
        entity_type="event",
        entity_id=ev.id,
        details={"name": ev.name, "category": ev.category},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _serialize_event(db, ev)


@router.get("/{event_id}")
def get_event(
    event_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    ev = db.execute(
        select(Event).where(Event.id == event_id, Event.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    return _serialize_event(db, ev)


@router.patch("/{event_id}")
def update_event(
    event_id: str,
    payload: EventUpdateRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    ev = db.execute(
        select(Event).where(Event.id == event_id, Event.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    for field_name in (
        "name",
        "category",
        "certificate_type",
        "description",
        "event_date",
        "completion_date",
        "issuer_name",
        "signatory_name",
        "signatory_title",
        "archived",
    ):
        val = getattr(payload, field_name)
        if val is not None:
            setattr(ev, field_name, val.strip() if isinstance(val, str) else val)
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="event.updated",
        entity_type="event",
        entity_id=ev.id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _serialize_event(db, ev)


@router.delete("/{event_id}")
def delete_event(
    event_id: str,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("admin")),
):
    ev = db.execute(
        select(Event).where(Event.id == event_id, Event.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="event.deleted",
        entity_type="event",
        entity_id=ev.id,
        details={"name": ev.name},
        ip_address=get_client_ip(request),
    )
    db.delete(ev)
    db.commit()
    return {"ok": True}
