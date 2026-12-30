from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, require_role
from ..models import Template, TemplateVersion
from ..services.audit import record_audit
from ..services.storage import get_bytes, put_bytes

router = APIRouter(prefix="/api/templates", tags=["templates"])

ALLOWED_BG_TYPES = {"image/png", "image/jpeg", "image/jpg", "application/pdf"}


def _default_design_json(theme: str = "gold") -> dict:
    return {
        "theme": theme,
        "backgroundColor": "#FCF8EF" if theme != "onyx" else "#0B1124",
        "elements": [
            {
                "id": "border-outer",
                "type": "rect",
                "x": 28,
                "y": 28,
                "width": 1144,
                "height": 794,
                "stroke": "#C08A26",
                "strokeWidth": 3,
                "fill": None,
            },
            {
                "id": "title-kicker",
                "type": "text",
                "text": "CERTIFICATE OF ACHIEVEMENT",
                "x": 150,
                "y": 130,
                "width": 900,
                "height": 34,
                "fontSize": 20,
                "fontWeight": "bold",
                "color": "#9A6608",
                "align": "center",
            },
            {
                "id": "subtitle",
                "type": "text",
                "text": "This is to certify that",
                "x": 200,
                "y": 195,
                "width": 800,
                "height": 36,
                "fontSize": 26,
                "fontStyle": "italic",
                "color": "#6E6552",
                "align": "center",
            },
            {
                "id": "student-name",
                "type": "text",
                "text": "{{student_name}}",
                "x": 100,
                "y": 260,
                "width": 1000,
                "height": 78,
                "fontSize": 64,
                "fontWeight": "bold",
                "color": "#0B1226",
                "align": "center",
            },
            {
                "id": "college-name",
                "type": "text",
                "text": "{{college_name}}",
                "x": 200,
                "y": 355,
                "width": 800,
                "height": 34,
                "fontSize": 22,
                "color": "#6E6552",
                "align": "center",
            },
            {
                "id": "event-name",
                "type": "text",
                "text": "{{event_name}}",
                "x": 120,
                "y": 420,
                "width": 960,
                "height": 46,
                "fontSize": 32,
                "fontWeight": "bold",
                "color": "#0B1226",
                "align": "center",
            },
            {
                "id": "achievement",
                "type": "text",
                "text": "{{achievement}}",
                "x": 160,
                "y": 480,
                "width": 880,
                "height": 36,
                "fontSize": 22,
                "fontStyle": "italic",
                "color": "#6E6552",
                "align": "center",
            },
            {
                "id": "issue-date",
                "type": "text",
                "text": "Issued: {{issue_date}}",
                "x": 110,
                "y": 655,
                "width": 320,
                "height": 30,
                "fontSize": 18,
                "color": "#6E6552",
                "align": "left",
            },
            {
                "id": "cert-id",
                "type": "text",
                "text": "ID: {{certificate_id}}",
                "x": 440,
                "y": 655,
                "width": 320,
                "height": 30,
                "fontSize": 16,
                "fontWeight": "bold",
                "color": "#0B1226",
                "align": "center",
            },
            {
                "id": "qr-code",
                "type": "qr",
                "x": 965,
                "y": 590,
                "width": 140,
                "height": 140,
            },
        ],
    }


def _serialize_template(db: Session, t: Template) -> dict:
    versions = db.execute(
        select(TemplateVersion)
        .where(TemplateVersion.template_id == t.id)
        .order_by(TemplateVersion.version_number.desc())
    ).scalars().all()
    latest = versions[0] if versions else None
    return {
        "id": t.id,
        "name": t.name,
        "mode": t.mode,
        "orientation": t.orientation,
        "width": t.width,
        "height": t.height,
        "latest_version_number": t.latest_version_number,
        "published_version_id": t.published_version_id,
        "latest_version": (
            {
                "id": latest.id,
                "version_number": latest.version_number,
                "is_published": latest.is_published,
                "has_background": bool(latest.background_key),
                "background_mime": latest.background_mime,
                "design_json": latest.design_json,
                "field_mapping": latest.field_mapping,
                "created_at": latest.created_at.isoformat(),
                "published_at": latest.published_at.isoformat() if latest.published_at else None,
            }
            if latest
            else None
        ),
        "versions": [
            {
                "id": v.id,
                "version_number": v.version_number,
                "is_published": v.is_published,
                "created_at": v.created_at.isoformat(),
                "published_at": v.published_at.isoformat() if v.published_at else None,
            }
            for v in versions
        ],
        "created_at": t.created_at.isoformat(),
        "updated_at": t.updated_at.isoformat(),
    }


class TemplateCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    mode: str = Field(default="studio", pattern="^(studio|upload)$")
    orientation: str = Field(default="landscape", pattern="^(landscape|portrait)$")
    width: int = Field(default=1200, ge=300, le=4000)
    height: int = Field(default=850, ge=300, le=4000)
    theme: str = Field(default="gold")
    design_json: dict | None = None
    field_mapping: dict | None = None


class TemplateUpdateVersionRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    orientation: str | None = Field(default=None, pattern="^(landscape|portrait)$")
    width: int | None = Field(default=None, ge=300, le=4000)
    height: int | None = Field(default=None, ge=300, le=4000)
    design_json: dict
    field_mapping: dict = Field(default_factory=dict)


@router.get("")
def list_templates(db: Session = Depends(get_db), ctx: AuthContext = Depends(get_auth_context)):
    rows = db.execute(
        select(Template)
        .where(Template.organization_id == ctx.organization.id)
        .order_by(Template.updated_at.desc())
    ).scalars().all()
    return [_serialize_template(db, t) for t in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_template(
    payload: TemplateCreateRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    t = Template(
        organization_id=ctx.organization.id,
        name=payload.name.strip(),
        mode=payload.mode,
        orientation=payload.orientation,
        width=payload.width,
        height=payload.height,
        latest_version_number=1,
        created_by=ctx.user.id,
    )
    db.add(t)
    db.flush()

    v = TemplateVersion(
        organization_id=ctx.organization.id,
        template_id=t.id,
        version_number=1,
        is_published=False,
        design_json=payload.design_json or _default_design_json(payload.theme),
        field_mapping=payload.field_mapping or {},
        created_by=ctx.user.id,
    )
    db.add(v)
    db.flush()

    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="template.created",
        entity_type="template",
        entity_id=t.id,
        details={"name": t.name, "mode": t.mode},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _serialize_template(db, t)


@router.get("/{template_id}")
def get_template(
    template_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    t = db.execute(
        select(Template).where(Template.id == template_id, Template.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found.")
    return _serialize_template(db, t)


@router.put("/{template_id}/draft")
def save_draft(
    template_id: str,
    payload: TemplateUpdateVersionRequest,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    """Saves changes to the latest draft version.

    Published versions are IMMUTABLE: if the latest version is already published,
    a brand-new draft version (version_number + 1) is automatically created so
    previously issued certificates never change!
    """
    t = db.execute(
        select(Template).where(Template.id == template_id, Template.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found.")
    if payload.name:
        t.name = payload.name.strip()
    if payload.orientation:
        t.orientation = payload.orientation
    if payload.width:
        t.width = payload.width
    if payload.height:
        t.height = payload.height

    latest = db.execute(
        select(TemplateVersion)
        .where(TemplateVersion.template_id == t.id)
        .order_by(TemplateVersion.version_number.desc())
    ).scalars().first()

    if not latest or latest.is_published:
        next_num = (latest.version_number + 1) if latest else 1
        draft = TemplateVersion(
            organization_id=ctx.organization.id,
            template_id=t.id,
            version_number=next_num,
            is_published=False,
            background_key=latest.background_key if latest else None,
            background_mime=latest.background_mime if latest else None,
            design_json=payload.design_json,
            field_mapping=payload.field_mapping,
            created_by=ctx.user.id,
        )
        db.add(draft)
        t.latest_version_number = next_num
    else:
        latest.design_json = payload.design_json
        latest.field_mapping = payload.field_mapping

    db.commit()
    return _serialize_template(db, t)


@router.post("/{template_id}/publish")
def publish_template(
    template_id: str,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    t = db.execute(
        select(Template).where(Template.id == template_id, Template.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found.")

    latest = db.execute(
        select(TemplateVersion)
        .where(TemplateVersion.template_id == t.id)
        .order_by(TemplateVersion.version_number.desc())
    ).scalars().first()
    if not latest:
        raise HTTPException(status_code=400, detail="Template has no versions to publish.")

    if not latest.is_published:
        latest.is_published = True
        latest.published_at = datetime.now(timezone.utc)
    t.published_version_id = latest.id

    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="template.published",
        entity_type="template_version",
        entity_id=latest.id,
        details={"template_id": t.id, "version_number": latest.version_number},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return _serialize_template(db, t)


@router.post("/{template_id}/background")
async def upload_background(
    template_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    t = db.execute(
        select(Template).where(Template.id == template_id, Template.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found.")
    filename = (file.filename or "").lower()
    ctype = (file.content_type or "").lower()
    if ctype in ("image/png",) or filename.endswith(".png"):
        ext, mime = "png", "image/png"
    elif ctype in ("image/jpeg", "image/jpg", "image/pjpeg") or filename.endswith((".jpg", ".jpeg")):
        ext, mime = "jpg", "image/jpeg"
    elif ctype in ("image/webp",) or filename.endswith(".webp"):
        ext, mime = "webp", "image/webp"
    elif ctype in ("application/pdf",) or filename.endswith(".pdf"):
        ext, mime = "pdf", "application/pdf"
    else:
        raise HTTPException(
            status_code=400,
            detail="Template background must be a PNG, JPG, JPEG, WebP, or PDF file.",
        )

    data = await file.read()
    max_bytes = settings.max_template_file_mb * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(status_code=400, detail=f"File exceeds {settings.max_template_file_mb} MB limit.")

    latest = db.execute(
        select(TemplateVersion)
        .where(TemplateVersion.template_id == t.id)
        .order_by(TemplateVersion.version_number.desc())
    ).scalars().first()

    if not latest or latest.is_published:
        next_num = (latest.version_number + 1) if latest else 1
        target_v = TemplateVersion(
            organization_id=ctx.organization.id,
            template_id=t.id,
            version_number=next_num,
            is_published=False,
            design_json=latest.design_json if latest else _default_design_json("gold"),
            field_mapping=latest.field_mapping if latest else {},
            created_by=ctx.user.id,
        )
        db.add(target_v)
        db.flush()
        t.latest_version_number = next_num
    else:
        target_v = latest

    key = f"orgs/{ctx.organization.id}/templates/{t.id}_v{target_v.version_number}.{ext}"
    put_bytes(key, data)
    target_v.background_key = key
    target_v.background_mime = mime
    t.mode = "upload"
    db.commit()
    return _serialize_template(db, t)


@router.get("/{template_id}/background")
def get_background(
    template_id: str,
    version_id: str | None = None,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    t = db.execute(
        select(Template).where(Template.id == template_id, Template.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found.")
    if version_id:
        v = db.execute(
            select(TemplateVersion).where(TemplateVersion.id == version_id, TemplateVersion.template_id == t.id)
        ).scalar_one_or_none()
    else:
        v = db.execute(
            select(TemplateVersion)
            .where(TemplateVersion.template_id == t.id)
            .order_by(TemplateVersion.version_number.desc())
        ).scalars().first()
    if not v or not v.background_key:
        raise HTTPException(status_code=404, detail="No background uploaded for this template version.")
    data = get_bytes(v.background_key)
    if not data:
        raise HTTPException(status_code=404, detail="Background file missing.")
    return Response(content=data, media_type=v.background_mime or "application/octet-stream")


@router.post("/{template_id}/duplicate", status_code=status.HTTP_201_CREATED)
def duplicate_template(
    template_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("editor")),
):
    orig = db.execute(
        select(Template).where(Template.id == template_id, Template.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not orig:
        raise HTTPException(status_code=404, detail="Template not found.")
    orig_v = db.execute(
        select(TemplateVersion)
        .where(TemplateVersion.template_id == orig.id)
        .order_by(TemplateVersion.version_number.desc())
    ).scalars().first()

    copy_t = Template(
        organization_id=ctx.organization.id,
        name=f"{orig.name} (Copy)",
        mode=orig.mode,
        orientation=orig.orientation,
        width=orig.width,
        height=orig.height,
        latest_version_number=1,
        created_by=ctx.user.id,
    )
    db.add(copy_t)
    db.flush()
    db.add(
        TemplateVersion(
            organization_id=ctx.organization.id,
            template_id=copy_t.id,
            version_number=1,
            is_published=False,
            background_key=orig_v.background_key if orig_v else None,
            background_mime=orig_v.background_mime if orig_v else None,
            design_json=dict(orig_v.design_json) if orig_v else _default_design_json("gold"),
            field_mapping=dict(orig_v.field_mapping) if orig_v else {},
            created_by=ctx.user.id,
        )
    )
    db.commit()
    return _serialize_template(db, copy_t)


@router.delete("/{template_id}")
def delete_template(
    template_id: str,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("admin")),
):
    t = db.execute(
        select(Template).where(Template.id == template_id, Template.organization_id == ctx.organization.id)
    ).scalar_one_or_none()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found.")
    try:
        db.delete(t)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete this template because certificates or generation jobs already use it.",
        )
    return {"ok": True}
