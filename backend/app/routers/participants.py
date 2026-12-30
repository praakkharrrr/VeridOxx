from datetime import datetime, timezone
import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, require_role
from ..models import Event, ImportErrorRecord, Participant, ParticipantImport
from ..services.audit import record_audit
from ..services.imports import (
    auto_map_headers,
    build_error_report_csv,
    read_tabular_bytes,
    validate_and_classify_rows,
)
from ..services.storage import get_bytes, put_bytes

router = APIRouter(prefix="/api/participants", tags=["participants"])


def _ensure_event(db: Session, org_id: str, event_id: str) -> Event:
    ev = db.execute(select(Event).where(Event.id == event_id, Event.organization_id == org_id)).scalar_one_or_none()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    return ev


class ParticipantCreateRequest(BaseModel):
    event_id: str
    student_name: str = Field(min_length=2, max_length=255)
    email: str | None = None
    college_name: str | None = None
    achievement: str | None = None
    course_name: str | None = None
    completion_date: str | None = None
    external_id: str | None = None


class ParticipantUpdateRequest(BaseModel):
    student_name: str | None = Field(default=None, min_length=2, max_length=255)
    email: str | None = None
    college_name: str | None = None
    achievement: str | None = None
    course_name: str | None = None
    completion_date: str | None = None
    external_id: str | None = None
    status: str | None = Field(default=None, pattern="^(valid|invalid|duplicate)$")


class ImportConfirmRequest(BaseModel):
    import_id: str
    column_mapping: dict[str, str]
    duplicate_key: str = Field(default="email", pattern="^(email|external_id|email_and_external_id|none)$")


@router.get("")
def list_participants(
    event_id: str = Query(...),
    search: str = Query(default=""),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    _ensure_event(db, ctx.organization.id, event_id)
    q = select(Participant).where(
        Participant.organization_id == ctx.organization.id,
        Participant.event_id == event_id,
    )
    if search.strip():
        like = f"%{search.strip()}%"
        q = q.where(
            or_(
                Participant.student_name.ilike(like),
                Participant.email.ilike(like),
                Participant.college_name.ilike(like),
                Participant.external_id.ilike(like),
            )
        )
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar() or 0
    rows = (
        db.execute(q.order_by(Participant.created_at.desc()).offset((page - 1) * page_size).limit(page_size))
        .scalars()
        .all()
    )
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": [
            {
                "id": p.id,
                "event_id": p.event_id,
                "student_name": p.student_name,
                "email": p.email,
                "college_name": p.college_name,
                "achievement": p.achievement,
                "course_name": p.course_name,
                "completion_date": p.completion_date,
                "external_id": p.external_id,
                "extra_fields": p.extra_fields,
                "status": p.status,
                "created_at": p.created_at.isoformat(),
            }
            for p in rows
        ],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_participant(
    payload: ParticipantCreateRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    _ensure_event(db, ctx.organization.id, payload.event_id)
    p = Participant(
        organization_id=ctx.organization.id,
        event_id=payload.event_id,
        student_name=payload.student_name.strip(),
        email=payload.email.strip().lower() if payload.email else None,
        college_name=payload.college_name,
        achievement=payload.achievement,
        course_name=payload.course_name,
        completion_date=payload.completion_date,
        external_id=payload.external_id,
        status="valid",
    )
    db.add(p)
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="participant.created",
        entity_type="participant",
        entity_id=p.id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {
        "id": p.id,
        "event_id": p.event_id,
        "student_name": p.student_name,
        "email": p.email,
        "college_name": p.college_name,
        "achievement": p.achievement,
        "course_name": p.course_name,
        "completion_date": p.completion_date,
        "external_id": p.external_id,
        "status": p.status,
    }


@router.patch("/{participant_id}")
def update_participant(
    participant_id: str,
    payload: ParticipantUpdateRequest,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    p = db.execute(
        select(Participant).where(
            Participant.id == participant_id, Participant.organization_id == ctx.organization.id
        )
    ).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Participant not found.")
    for field_name in ("student_name", "email", "college_name", "achievement", "course_name", "completion_date", "external_id", "status"):
        val = getattr(payload, field_name)
        if val is not None:
            setattr(p, field_name, val.strip().lower() if field_name == "email" and val else val)
    db.commit()
    return {"id": p.id, "student_name": p.student_name, "email": p.email, "status": p.status}


@router.delete("/{participant_id}")
def delete_participant(
    participant_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    p = db.execute(
        select(Participant).where(
            Participant.id == participant_id, Participant.organization_id == ctx.organization.id
        )
    ).scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Participant not found.")
    db.delete(p)
    db.commit()
    return {"ok": True}


@router.post("/import/preview")
async def preview_import(
    event_id: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    _ensure_event(db, ctx.organization.id, event_id)
    filename = file.filename or "upload.csv"
    if not (filename.lower().endswith(".csv") or filename.lower().endswith(".xlsx")):
        raise HTTPException(status_code=400, detail="Only .csv and .xlsx files are supported.")
    data = await file.read()
    max_bytes = settings.max_import_file_mb * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(status_code=400, detail=f"File exceeds {settings.max_import_file_mb} MB limit.")

    try:
        headers, rows = read_tabular_bytes(filename, data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {exc}")

    if not headers:
        raise HTTPException(status_code=400, detail="No headers found in uploaded file.")

    auto_map = auto_map_headers(headers)
    imp = ParticipantImport(
        organization_id=ctx.organization.id,
        event_id=event_id,
        filename=filename,
        status="preview",
        column_mapping=auto_map,
        total_rows=len(rows),
        uploaded_by=ctx.user.id,
    )
    db.add(imp)
    db.flush()

    storage_key = f"orgs/{ctx.organization.id}/imports/{imp.id}_{filename.replace(' ', '_')}"
    put_bytes(storage_key, data)
    imp.storage_key = storage_key
    db.commit()

    return {
        "import_id": imp.id,
        "filename": filename,
        "headers": headers,
        "suggested_mapping": auto_map,
        "total_rows": len(rows),
        "sample_rows": rows[:10],
    }


@router.post("/import/confirm")
def confirm_import(
    payload: ImportConfirmRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    imp = db.execute(
        select(ParticipantImport).where(
            ParticipantImport.id == payload.import_id,
            ParticipantImport.organization_id == ctx.organization.id,
        )
    ).scalar_one_or_none()
    if not imp or not imp.storage_key:
        raise HTTPException(status_code=404, detail="Import session not found.")
    if not payload.column_mapping.get("student_name"):
        raise HTTPException(status_code=400, detail="Please map a column to 'student_name'.")

    content = get_bytes(imp.storage_key)
    if content is None:
        raise HTTPException(status_code=404, detail="Uploaded file no longer available.")

    _, rows = read_tabular_bytes(imp.filename, content)

    # Collect existing keys inside this event for duplicate detection
    existing_keys: set[str] = set()
    if payload.duplicate_key != "none":
        existing_rows = db.execute(
            select(Participant.email, Participant.external_id).where(
                Participant.organization_id == ctx.organization.id,
                Participant.event_id == imp.event_id,
            )
        ).all()
        for em, ext in existing_rows:
            if payload.duplicate_key == "email" and em:
                existing_keys.add(f"email:{em.lower()}")
            elif payload.duplicate_key == "external_id" and ext:
                existing_keys.add(f"ext:{ext.lower()}")
            elif payload.duplicate_key == "email_and_external_id" and (em or ext):
                existing_keys.add(f"both:{(em or '').lower()}|{(ext or '').lower()}")

    valid_rows, error_rows = validate_and_classify_rows(
        rows,
        payload.column_mapping,
        duplicate_key=payload.duplicate_key,
        existing_keys=existing_keys,
    )

    # Bulk insert valid participants in chunks of 500
    chunk: list[Participant] = []
    for vr in valid_rows:
        chunk.append(
            Participant(
                organization_id=ctx.organization.id,
                event_id=imp.event_id,
                import_id=imp.id,
                status="valid",
                **vr,
            )
        )
        if len(chunk) >= 500:
            db.bulk_save_objects(chunk)
            chunk.clear()
    if chunk:
        db.bulk_save_objects(chunk)

    # Record every invalid & duplicate row explicitly — never silently discard!
    invalid_count = 0
    duplicate_count = 0
    err_objs: list[ImportErrorRecord] = []
    for er in error_rows:
        if er["error_type"] == "duplicate":
            duplicate_count += 1
        else:
            invalid_count += 1
        err_objs.append(
            ImportErrorRecord(
                organization_id=ctx.organization.id,
                import_id=imp.id,
                row_number=er["row_number"],
                error_type=er["error_type"],
                reason=er["reason"],
                raw_data=er["raw_data"],
            )
        )
        if len(err_objs) >= 500:
            db.bulk_save_objects(err_objs)
            err_objs.clear()
    if err_objs:
        db.bulk_save_objects(err_objs)

    if error_rows:
        report_csv = build_error_report_csv(error_rows)
        report_key = f"orgs/{ctx.organization.id}/imports/{imp.id}_errors.csv"
        put_bytes(report_key, report_csv)
        imp.error_report_key = report_key

    imp.column_mapping = payload.column_mapping
    imp.duplicate_key = payload.duplicate_key
    imp.total_rows = len(rows)
    imp.valid_rows = len(valid_rows)
    imp.invalid_rows = invalid_count
    imp.duplicate_rows = duplicate_count
    imp.status = "completed"
    imp.completed_at = datetime.now(timezone.utc)

    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="participants.imported",
        entity_type="import",
        entity_id=imp.id,
        details={
            "total": imp.total_rows,
            "valid": imp.valid_rows,
            "invalid": imp.invalid_rows,
            "duplicate": imp.duplicate_rows,
        },
        ip_address=get_client_ip(request),
    )
    db.commit()

    return {
        "import_id": imp.id,
        "status": imp.status,
        "total_rows": imp.total_rows,
        "valid_rows": imp.valid_rows,
        "invalid_rows": imp.invalid_rows,
        "duplicate_rows": imp.duplicate_rows,
        "has_error_report": bool(imp.error_report_key),
    }


@router.get("/imports/history")
def import_history(
    event_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    q = select(ParticipantImport).where(ParticipantImport.organization_id == ctx.organization.id)
    if event_id:
        q = q.where(ParticipantImport.event_id == event_id)
    rows = db.execute(q.order_by(ParticipantImport.created_at.desc()).limit(50)).scalars().all()
    return [
        {
            "id": i.id,
            "event_id": i.event_id,
            "filename": i.filename,
            "status": i.status,
            "duplicate_key": i.duplicate_key,
            "total_rows": i.total_rows,
            "valid_rows": i.valid_rows,
            "invalid_rows": i.invalid_rows,
            "duplicate_rows": i.duplicate_rows,
            "has_error_report": bool(i.error_report_key),
            "created_at": i.created_at.isoformat(),
        }
        for i in rows
    ]


@router.get("/imports/{import_id}/errors")
def download_import_errors(
    import_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    imp = db.execute(
        select(ParticipantImport).where(
            ParticipantImport.id == import_id,
            ParticipantImport.organization_id == ctx.organization.id,
        )
    ).scalar_one_or_none()
    if not imp or not imp.error_report_key:
        raise HTTPException(status_code=404, detail="No error report available for this import.")
    data = get_bytes(imp.error_report_key)
    if not data:
        raise HTTPException(status_code=404, detail="Error report file missing.")
    return Response(
        content=data,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="import-errors-{imp.id[:8]}.csv"'},
    )
