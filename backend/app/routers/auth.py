from datetime import datetime, timedelta, timezone
import re

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip, get_current_user_and_session
from ..models import (
    EmailVerificationToken,
    Organization,
    OrganizationMember,
    PasswordResetToken,
    User,
    UserSession,
)
from ..security import generate_token, hash_password, hash_token, rate_limiter, verify_password
from ..services.audit import record_audit
from ..services.email import send_email
from .billing import get_org_seat_limit, has_full_access

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return (s or "org")[:80]


def _set_session_cookies(response: Response, raw_token: str) -> str:
    csrf = generate_token(16)
    max_age = settings.session_ttl_days * 86400
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_token,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf,
        httponly=False,
        secure=settings.session_cookie_secure,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    return csrf


def _clear_session_cookies(response: Response) -> None:
    response.delete_cookie(settings.session_cookie_name, path="/")
    response.delete_cookie(settings.csrf_cookie_name, path="/")


def _serialize_me(db: Session, ctx: AuthContext) -> dict:
    memberships = db.execute(
        select(OrganizationMember, Organization)
        .join(Organization, Organization.id == OrganizationMember.organization_id)
        .where(OrganizationMember.user_id == ctx.user.id)
        .order_by(OrganizationMember.created_at.asc())
    ).all()
    return {
        "user": {
            "id": ctx.user.id,
            "email": ctx.user.email,
            "full_name": ctx.user.full_name,
            "email_verified": ctx.user.email_verified,
            "created_at": ctx.user.created_at.isoformat(),
        },
        "active_organization": {
            "id": ctx.organization.id,
            "name": ctx.organization.name,
            "slug": ctx.organization.slug,
            "primary_color": ctx.organization.primary_color,
            "accent_color": ctx.organization.accent_color,
            "support_email": ctx.organization.support_email,
            "website": ctx.organization.website,
            "public_privacy_settings": ctx.organization.public_privacy_settings,
            "has_logo": bool(ctx.organization.logo_key),
            "role": ctx.role,
            "plan_tier": "institution" if has_full_access(ctx.user.email) else ctx.organization.plan_tier,
            "credits_balance": (
                max(ctx.organization.credits_balance, 999999)
                if has_full_access(ctx.user.email)
                else ctx.organization.credits_balance
            ),
            "total_credits_purchased": (
                max(ctx.organization.total_credits_purchased, 999999)
                if has_full_access(ctx.user.email)
                else ctx.organization.total_credits_purchased
            ),
            "admin_access_unlocked": (
                True if has_full_access(ctx.user.email) else ctx.organization.total_credits_purchased > 0
            ),
            "seat_limit": (
                999
                if has_full_access(ctx.user.email)
                else get_org_seat_limit(
                    ctx.organization.plan_tier, ctx.organization.total_credits_purchased
                )
            ),
        },
        "organizations": [
            {"id": org.id, "name": org.name, "slug": org.slug, "role": m.role}
            for m, org in memberships
        ],
        "email_provider_configured": settings.email_configured,
    }


class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    organization_name: str = Field(min_length=2, max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class EmailTokenRequest(BaseModel):
    token: str = Field(min_length=10)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10)
    new_password: str = Field(min_length=8, max_length=128)


class SwitchOrgRequest(BaseModel):
    organization_id: str


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    if not rate_limiter.allow(f"signup:{ip}"):
        raise HTTPException(status_code=429, detail="Too many signup attempts. Try again shortly.")

    email_norm = payload.email.strip().lower()
    existing = db.execute(select(User.id).where(User.email == email_norm)).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = User(
        email=email_norm,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        email_verified=False,
    )
    db.add(user)
    db.flush()

    base_slug = _slugify(payload.organization_name)
    slug = base_slug
    counter = 1
    while db.execute(select(Organization.id).where(Organization.slug == slug)).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    org = Organization(
        name=payload.organization_name.strip(),
        slug=slug,
        support_email=email_norm,
    )
    db.add(org)
    db.flush()

    db.add(OrganizationMember(organization_id=org.id, user_id=user.id, role="owner"))

    # Create email verification token
    verify_raw = generate_token(24)
    db.add(
        EmailVerificationToken(
            user_id=user.id,
            token_hash=hash_token(verify_raw),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=48),
        )
    )

    # Create session
    raw_sess = generate_token(32)
    sess = UserSession(
        user_id=user.id,
        active_organization_id=org.id,
        token_hash=hash_token(raw_sess),
        ip_address=ip,
        user_agent=request.headers.get("user-agent", "")[:512],
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.session_ttl_days),
    )
    db.add(sess)

    record_audit(
        db,
        organization_id=org.id,
        actor_user_id=user.id,
        actor_email=user.email,
        action="auth.signup",
        entity_type="user",
        entity_id=user.id,
        ip_address=ip,
    )
    db.commit()

    verify_link = f"{settings.public_app_url}/verify-email?token={verify_raw}"
    email_res = send_email(
        to_email=user.email,
        subject="Verify your Owliflow email address",
        html_body=f"<p>Welcome to Owliflow, {user.full_name}.</p><p><a href='{verify_link}'>Verify Email</a></p>",
    )

    _set_session_cookies(response, raw_sess)
    ctx = AuthContext(user=user, session=sess, organization=org, role="owner")
    data = _serialize_me(db, ctx)
    data["email_verification_status"] = email_res.status
    data["session_token"] = raw_sess
    return data


@router.post("/login")
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    if not rate_limiter.allow(f"login:{ip}"):
        raise HTTPException(status_code=429, detail="Too many login attempts. Try again shortly.")

    email_norm = payload.email.strip().lower()
    user = db.execute(select(User).where(User.email == email_norm)).scalar_one_or_none()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled.")

    membership = db.execute(
        select(OrganizationMember)
        .where(OrganizationMember.user_id == user.id)
        .order_by(OrganizationMember.created_at.asc())
    ).scalars().first()
    if not membership:
        raise HTTPException(status_code=403, detail="No organization membership found.")
    org = db.get(Organization, membership.organization_id)

    raw_sess = generate_token(32)
    sess = UserSession(
        user_id=user.id,
        active_organization_id=org.id,
        token_hash=hash_token(raw_sess),
        ip_address=ip,
        user_agent=request.headers.get("user-agent", "")[:512],
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.session_ttl_days),
    )
    db.add(sess)
    record_audit(
        db,
        organization_id=org.id,
        actor_user_id=user.id,
        actor_email=user.email,
        action="auth.login",
        entity_type="session",
        entity_id=sess.id,
        ip_address=ip,
    )
    db.commit()

    _set_session_cookies(response, raw_sess)
    ctx = AuthContext(user=user, session=sess, organization=org, role=membership.role)
    data = _serialize_me(db, ctx)
    data["session_token"] = raw_sess
    return data


@router.post("/logout")
def logout(
    response: Response,
    db: Session = Depends(get_db),
    pair: tuple[User, UserSession] = Depends(get_current_user_and_session),
):
    _, sess = pair
    db.delete(sess)
    db.commit()
    _clear_session_cookies(response)
    return {"ok": True}


@router.get("/me")
def me(db: Session = Depends(get_db), ctx: AuthContext = Depends(get_auth_context)):
    return _serialize_me(db, ctx)


@router.post("/switch-organization")
def switch_org(
    payload: SwitchOrgRequest,
    db: Session = Depends(get_db),
    pair: tuple[User, UserSession] = Depends(get_current_user_and_session),
):
    user, sess = pair
    membership = db.execute(
        select(OrganizationMember).where(
            OrganizationMember.user_id == user.id,
            OrganizationMember.organization_id == payload.organization_id,
        )
    ).scalar_one_or_none()
    if not membership:
        raise HTTPException(status_code=403, detail="Not a member of that organization.")
    sess.active_organization_id = membership.organization_id
    db.commit()
    org = db.get(Organization, membership.organization_id)
    return _serialize_me(db, AuthContext(user=user, session=sess, organization=org, role=membership.role))


@router.post("/verify-email")
def verify_email(payload: EmailTokenRequest, db: Session = Depends(get_db)):
    th = hash_token(payload.token)
    tok = db.execute(select(EmailVerificationToken).where(EmailVerificationToken.token_hash == th)).scalar_one_or_none()
    if not tok or tok.used_at is not None:
        raise HTTPException(status_code=400, detail="Invalid or already used verification token.")
    exp = tok.expires_at if tok.expires_at.tzinfo else tok.expires_at.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Verification token has expired.")
    user = db.get(User, tok.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    user.email_verified = True
    tok.used_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True, "email_verified": True}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    if not rate_limiter.allow(f"forgot:{ip}"):
        raise HTTPException(status_code=429, detail="Too many requests. Please wait.")
    user = db.execute(select(User).where(User.email == payload.email.strip().lower())).scalar_one_or_none()
    email_status = "pending_credentials" if not settings.email_configured else "queued"
    if user:
        raw = generate_token(24)
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=hash_token(raw),
                expires_at=datetime.now(timezone.utc) + timedelta(hours=2),
            )
        )
        db.commit()
        reset_link = f"{settings.public_app_url}/reset-password?token={raw}"
        res = send_email(
            to_email=user.email,
            subject="Reset your Owliflow password",
            html_body=f"<p>Click below to reset your password:</p><p><a href='{reset_link}'>Reset Password</a></p>",
        )
        email_status = res.status
    return {
        "ok": True,
        "message": "If an account exists for that email, a password reset link has been prepared.",
        "email_delivery_status": email_status,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    th = hash_token(payload.token)
    tok = db.execute(select(PasswordResetToken).where(PasswordResetToken.token_hash == th)).scalar_one_or_none()
    if not tok or tok.used_at is not None:
        raise HTTPException(status_code=400, detail="Invalid or already used reset token.")
    exp = tok.expires_at if tok.expires_at.tzinfo else tok.expires_at.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired.")
    user = db.get(User, tok.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    user.password_hash = hash_password(payload.new_password)
    tok.used_at = datetime.now(timezone.utc)
    # Invalidate existing sessions on password reset
    sessions = db.execute(select(UserSession).where(UserSession.user_id == user.id)).scalars().all()
    for s in sessions:
        db.delete(s)
    db.commit()
    return {"ok": True}
