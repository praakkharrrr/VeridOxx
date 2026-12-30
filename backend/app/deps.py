from datetime import datetime, timezone
from dataclasses import dataclass

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import Organization, OrganizationMember, User, UserSession
from .security import hash_token

ROLE_ORDER = {"viewer": 1, "editor": 2, "admin": 3, "owner": 4}


@dataclass
class AuthContext:
    user: User
    session: UserSession
    organization: Organization
    role: str

    def has_role(self, min_role: str) -> bool:
        return ROLE_ORDER.get(self.role, 0) >= ROLE_ORDER.get(min_role, 99)


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    return request.client.host[:64] if request.client else "unknown"


def _extract_session_token(request: Request) -> str | None:
    auth_header = request.headers.get("authorization", "")
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()
    cookie_tok = request.cookies.get(settings.session_cookie_name)
    if cookie_tok:
        return cookie_tok
    return None


def get_current_user_and_session(
    request: Request,
    db: Session = Depends(get_db),
) -> tuple[User, UserSession]:
    raw_token = _extract_session_token(request)
    if not raw_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")

    token_h = hash_token(raw_token)
    sess = db.execute(select(UserSession).where(UserSession.token_hash == token_h)).scalar_one_or_none()
    if not sess:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session.")

    expires_at = sess.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        db.delete(sess)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session has expired.")

    user = db.get(User, sess.user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account unavailable.")
    return user, sess


def get_auth_context(
    request: Request,
    db: Session = Depends(get_db),
    pair: tuple[User, UserSession] = Depends(get_current_user_and_session),
) -> AuthContext:
    user, sess = pair

    # Allow explicit org header if user is a member, otherwise active org from session
    requested_org_id = request.headers.get("x-organization-id") or sess.active_organization_id
    membership = None
    if requested_org_id:
        membership = db.execute(
            select(OrganizationMember).where(
                OrganizationMember.user_id == user.id,
                OrganizationMember.organization_id == requested_org_id,
            )
        ).scalar_one_or_none()
        if request.headers.get("x-organization-id") and not membership:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to the requested organization.",
            )

    if not membership:
        membership = db.execute(
            select(OrganizationMember)
            .where(OrganizationMember.user_id == user.id)
            .order_by(OrganizationMember.created_at.asc())
        ).scalars().first()

    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No organization membership found.",
        )

    org = db.get(Organization, membership.organization_id)
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found.")

    if sess.active_organization_id != org.id:
        sess.active_organization_id = org.id
        db.commit()

    return AuthContext(user=user, session=sess, organization=org, role=membership.role)


def require_role(min_role: str):
    def _guard(ctx: AuthContext = Depends(get_auth_context)) -> AuthContext:
        if not ctx.has_role(min_role):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires '{min_role}' role or higher.",
            )
        return ctx

    return _guard
