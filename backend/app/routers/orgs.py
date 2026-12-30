import re

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from fastapi.responses import Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, require_role
from ..models import Organization, OrganizationMember, User
from ..security import hash_password, generate_token
from ..services.audit import record_audit
from ..services.storage import get_bytes, put_bytes
from .billing import get_org_seat_limit, has_full_access

router = APIRouter(prefix="/api/orgs", tags=["organizations"])

ALLOWED_LOGO_TYPES = {"image/png", "image/jpeg", "image/jpg"}


class UpdateOrgRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    primary_color: str | None = Field(default=None, max_length=20)
    accent_color: str | None = Field(default=None, max_length=20)
    support_email: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=255)
    public_privacy_settings: dict | None = None


class CreateOrgRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)


class AddMemberRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    role: str = Field(pattern="^(admin|editor|viewer)$")
    temporary_password: str | None = Field(default=None, min_length=8, max_length=128)


class UpdateMemberRoleRequest(BaseModel):
    role: str = Field(pattern="^(admin|editor|viewer)$")


@router.get("/current")
def get_current_org(ctx: AuthContext = Depends(get_auth_context)):
    org = ctx.organization
    return {
        "id": org.id,
        "name": org.name,
        "slug": org.slug,
        "primary_color": org.primary_color,
        "accent_color": org.accent_color,
        "support_email": org.support_email,
        "website": org.website,
        "public_privacy_settings": org.public_privacy_settings,
        "has_logo": bool(org.logo_key),
        "role": ctx.role,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_org(
    payload: CreateOrgRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    base_slug = re.sub(r"[^a-z0-9]+", "-", payload.name.lower()).strip("-") or "org"
    slug = base_slug
    c = 1
    while db.execute(select(Organization.id).where(Organization.slug == slug)).first():
        c += 1
        slug = f"{base_slug}-{c}"
    org = Organization(name=payload.name.strip(), slug=slug, support_email=ctx.user.email)
    db.add(org)
    db.flush()
    db.add(OrganizationMember(organization_id=org.id, user_id=ctx.user.id, role="owner"))
    record_audit(
        db,
        organization_id=org.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="org.created",
        entity_type="organization",
        entity_id=org.id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"id": org.id, "name": org.name, "slug": org.slug, "role": "owner"}


@router.patch("/current")
def update_current_org(
    payload: UpdateOrgRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("admin")),
):
    org = ctx.organization
    if payload.name is not None:
        org.name = payload.name.strip()
    if payload.primary_color is not None:
        org.primary_color = payload.primary_color.strip()
    if payload.accent_color is not None:
        org.accent_color = payload.accent_color.strip()
    if payload.support_email is not None:
        org.support_email = payload.support_email.strip()
    if payload.website is not None:
        org.website = payload.website.strip()
    if payload.public_privacy_settings is not None:
        org.public_privacy_settings = {
            **dict(org.public_privacy_settings or {}),
            **payload.public_privacy_settings,
        }
    record_audit(
        db,
        organization_id=org.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="org.updated",
        entity_type="organization",
        entity_id=org.id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return get_current_org(ctx)


@router.post("/current/logo")
async def upload_org_logo(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("admin")),
):
    if file.content_type not in ALLOWED_LOGO_TYPES:
        raise HTTPException(status_code=400, detail="Logo must be PNG or JPEG.")
    data = await file.read()
    if len(data) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Logo must be under 2 MB.")
    ext = "png" if file.content_type == "image/png" else "jpg"
    key = f"orgs/{ctx.organization.id}/branding/logo.{ext}"
    put_bytes(key, data)
    ctx.organization.logo_key = key
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="org.logo_uploaded",
        entity_type="organization",
        entity_id=ctx.organization.id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"ok": True, "has_logo": True}


@router.get("/current/logo")
def get_org_logo(ctx: AuthContext = Depends(get_auth_context)):
    if not ctx.organization.logo_key:
        raise HTTPException(status_code=404, detail="No logo uploaded.")
    data = get_bytes(ctx.organization.logo_key)
    if not data:
        raise HTTPException(status_code=404, detail="Logo file not found.")
    media = "image/png" if ctx.organization.logo_key.endswith(".png") else "image/jpeg"
    return Response(content=data, media_type=media)


@router.get("/members")
def list_members(db: Session = Depends(get_db), ctx: AuthContext = Depends(get_auth_context)):
    rows = db.execute(
        select(OrganizationMember, User)
        .join(User, User.id == OrganizationMember.user_id)
        .where(OrganizationMember.organization_id == ctx.organization.id)
        .order_by(OrganizationMember.created_at.asc())
    ).all()
    return [
        {
            "id": m.id,
            "user_id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": m.role,
            "email_verified": u.email_verified,
            "joined_at": m.created_at.isoformat(),
        }
        for m, u in rows
    ]


@router.post("/members", status_code=status.HTTP_201_CREATED)
def add_member(
    payload: AddMemberRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("admin")),
):
    seat_limit = get_org_seat_limit(
        ctx.organization.plan_tier, ctx.organization.total_credits_purchased
    )
    current_count = (
        db.execute(
            select(func.count(OrganizationMember.id)).where(
                OrganizationMember.organization_id == ctx.organization.id
            )
        ).scalar()
        or 0
    )
    if not has_full_access(ctx.user.email):
        if ctx.organization.total_credits_purchased <= 0:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail="Admin & team member access unlocks after purchasing a credit pack on the Pricing page.",
            )
        if current_count >= seat_limit:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=f"Your current plan allows up to {seat_limit} team seats. Upgrade your credits to add more admins.",
            )

    email_norm = payload.email.strip().lower()
    user = db.execute(select(User).where(User.email == email_norm)).scalar_one_or_none()
    if not user:
        temp_pw = payload.temporary_password or generate_token(12)
        user = User(
            email=email_norm,
            full_name=payload.full_name.strip(),
            password_hash=hash_password(temp_pw),
            email_verified=False,
        )
        db.add(user)
        db.flush()

    existing = db.execute(
        select(OrganizationMember).where(
            OrganizationMember.organization_id == ctx.organization.id,
            OrganizationMember.user_id == user.id,
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="User is already a member of this organization.")

    member = OrganizationMember(organization_id=ctx.organization.id, user_id=user.id, role=payload.role)
    db.add(member)
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="org.member_added",
        entity_type="member",
        entity_id=member.id,
        details={"email": email_norm, "role": payload.role},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {
        "id": member.id,
        "user_id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": member.role,
    }


@router.patch("/members/{member_id}")
def update_member_role(
    member_id: str,
    payload: UpdateMemberRoleRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("owner")),
):
    member = db.execute(
        select(OrganizationMember).where(
            OrganizationMember.id == member_id,
            OrganizationMember.organization_id == ctx.organization.id,
        )
    ).scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    if member.role == "owner":
        raise HTTPException(status_code=400, detail="Cannot downgrade the organization owner.")
    member.role = payload.role
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="org.member_role_updated",
        entity_type="member",
        entity_id=member.id,
        details={"role": payload.role},
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"id": member.id, "role": member.role}


@router.delete("/members/{member_id}")
def remove_member(
    member_id: str,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(require_role("admin")),
):
    member = db.execute(
        select(OrganizationMember).where(
            OrganizationMember.id == member_id,
            OrganizationMember.organization_id == ctx.organization.id,
        )
    ).scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    if member.role == "owner":
        raise HTTPException(status_code=400, detail="Cannot remove the organization owner.")
    db.delete(member)
    record_audit(
        db,
        organization_id=ctx.organization.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="org.member_removed",
        entity_type="member",
        entity_id=member_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"ok": True}
