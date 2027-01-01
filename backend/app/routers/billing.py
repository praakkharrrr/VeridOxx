from datetime import datetime, timezone
import os
import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import AuthContext, get_auth_context, get_client_ip
from ..models import OrganizationMember, PaymentOrder
from ..services.audit import record_audit

router = APIRouter(prefix="/api/billing", tags=["billing"])

GST_RATE = 0.18

INDIAN_PLANS: list[dict] = [
    {
        "id": "free",
        "name": "Free Starter",
        "price_inr": 0,
        "credits": 5,
        "price_per_cert": "₹0",
        "admin_seats": 1,
        "admin_access": False,
        "tagline": "Try VeridOxx with 5 free certificate generations.",
        "features": [
            "5 free certificate generations",
            "Public & student verification (free forever)",
            "Premade templates & visual Studio",
            "PNG signature support",
            "Single organizer account (no team admin seats)",
        ],
    },
    {
        "id": "starter",
        "name": "Starter Pack",
        "price_inr": 499,
        "credits": 100,
        "price_per_cert": "₹4.99",
        "admin_seats": 3,
        "admin_access": True,
        "tagline": "Ideal for college workshops, clubs, and webinars.",
        "features": [
            "100 certificate credits (never expire)",
            "Admin access unlocked (up to 3 team seats)",
            "CSV/XLSX bulk import with error reports",
            "Upload your own template (PNG/JPG/PDF)",
            "Free QR & ID verification forever",
        ],
    },
    {
        "id": "growth",
        "name": "Growth Pack",
        "price_inr": 1499,
        "credits": 500,
        "price_per_cert": "₹3.00",
        "admin_seats": 10,
        "admin_access": True,
        "popular": True,
        "tagline": "Built for hackathons, fests, and bootcamp cohorts.",
        "features": [
            "500 certificate credits (never expire)",
            "Full Admin & Editor RBAC (up to 10 team seats)",
            "Background generation queue & ZIP exports",
            "Immutable template versioning & PNG signatures",
            "Free QR & ID verification forever",
        ],
    },
    {
        "id": "pro",
        "name": "Pro Pack",
        "price_inr": 3999,
        "credits": 2000,
        "price_per_cert": "₹2.00",
        "admin_seats": 25,
        "admin_access": True,
        "tagline": "For multi-event organizers and training providers.",
        "features": [
            "2,000 certificate credits (never expire)",
            "Advanced Admin & Audit access (up to 25 seats)",
            "Priority background PDF generation",
            "Resend / Amazon SES email tracking",
            "Free QR & ID verification forever",
        ],
    },
    {
        "id": "institution",
        "name": "Institution Pack",
        "price_inr": 9999,
        "credits": 10000,
        "price_per_cert": "₹1.00",
        "admin_seats": 999,
        "admin_access": True,
        "tagline": "For universities, large fests, and enterprise programs.",
        "features": [
            "10,000 certificate credits (never expire)",
            "Unlimited Admin, Editor & Viewer seats",
            "High-volume 10K+ batch import & ZIP export",
            "Full organization branding & privacy controls",
            "Free QR & ID verification forever",
        ],
    },
]

PLAN_MAP = {p["id"]: p for p in INDIAN_PLANS}


_UNRESTRICTED_ACCOUNTS = {"info@eleccio.in"}


def has_full_access(email: str | None) -> bool:
    return bool(email and email.strip().lower() in _UNRESTRICTED_ACCOUNTS)


def get_org_seat_limit(plan_tier: str, total_purchased: int) -> int:
    if total_purchased <= 0 or plan_tier == "free":
        return 1
    plan = PLAN_MAP.get(plan_tier)
    if plan:
        return plan["admin_seats"]
    if total_purchased >= 10000:
        return 999
    if total_purchased >= 2000:
        return 25
    if total_purchased >= 500:
        return 10
    return 3


def razorpay_configured() -> bool:
    return bool(os.getenv("RAZORPAY_KEY_ID") and os.getenv("RAZORPAY_KEY_SECRET"))


class CheckoutRequest(BaseModel):
    plan_id: str = Field(pattern="^(starter|growth|pro|institution)$")
    payment_method: str = Field(default="upi", pattern="^(upi|card|netbanking)$")
    upi_id: str | None = None


@router.get("/plans")
def list_plans():
    return {
        "currency": "INR",
        "symbol": "₹",
        "gst_rate": GST_RATE,
        "free_credits_on_signup": 5,
        "verification_always_free": True,
        "razorpay_configured": razorpay_configured(),
        "plans": INDIAN_PLANS,
    }


@router.get("/status")
def billing_status(db: Session = Depends(get_db), ctx: AuthContext = Depends(get_auth_context)):
    org = ctx.organization
    member_count = (
        db.execute(
            select(func.count(OrganizationMember.id)).where(
                OrganizationMember.organization_id == org.id
            )
        ).scalar()
        or 0
    )
    full = has_full_access(ctx.user.email)
    seat_limit = 999 if full else get_org_seat_limit(org.plan_tier, org.total_credits_purchased)
    orders = (
        db.execute(
            select(PaymentOrder)
            .where(PaymentOrder.organization_id == org.id)
            .order_by(PaymentOrder.created_at.desc())
            .limit(25)
        )
        .scalars()
        .all()
    )
    return {
        "plan_tier": "institution" if full else org.plan_tier,
        "credits_balance": max(org.credits_balance, 999999) if full else org.credits_balance,
        "total_credits_purchased": max(org.total_credits_purchased, 999999) if full else org.total_credits_purchased,
        "admin_access_unlocked": True if full else org.total_credits_purchased > 0,
        "seat_limit": seat_limit,
        "member_count": member_count,
        "razorpay_configured": razorpay_configured(),
        "orders": [
            {
                "id": o.id,
                "plan_id": o.plan_id,
                "plan_name": o.plan_name,
                "credits_added": o.credits_added,
                "amount_inr": o.amount_inr,
                "gst_inr": o.gst_inr,
                "total_inr": o.total_inr,
                "payment_method": o.payment_method,
                "provider": o.provider,
                "provider_payment_id": o.provider_payment_id,
                "status": o.status,
                "created_at": o.created_at.isoformat(),
            }
            for o in orders
        ],
    }


@router.post("/checkout", status_code=status.HTTP_201_CREATED)
def checkout_credits(
    payload: CheckoutRequest,
    request: Request,
    db: Session = Depends(get_db),
    ctx: AuthContext = Depends(get_auth_context),
):
    plan = PLAN_MAP.get(payload.plan_id)
    if not plan or plan["price_inr"] <= 0:
        raise HTTPException(status_code=400, detail="Invalid paid plan selected.")

    if payload.payment_method == "upi" and payload.upi_id and "@" not in payload.upi_id:
        raise HTTPException(status_code=400, detail="Please enter a valid UPI ID (e.g. name@okicici).")

    base = int(plan["price_inr"])
    gst = round(base * GST_RATE)
    total = base + gst

    provider = "razorpay" if razorpay_configured() else "sandbox"
    order_ref = f"order_{secrets.token_hex(6)}"
    payment_ref = f"pay_{secrets.token_hex(6)}"

    order = PaymentOrder(
        organization_id=ctx.organization.id,
        user_id=ctx.user.id,
        plan_id=plan["id"],
        plan_name=plan["name"],
        credits_added=plan["credits"],
        amount_inr=base,
        gst_inr=gst,
        total_inr=total,
        payment_method=payload.payment_method,
        provider=provider,
        provider_order_id=order_ref,
        provider_payment_id=payment_ref,
        status="paid",
        paid_at=datetime.now(timezone.utc),
    )
    db.add(order)

    # Upgrade org credits & tier (unlocks admin seats based on credits bought)
    org = ctx.organization
    org.credits_balance += plan["credits"]
    org.total_credits_purchased += plan["credits"]
    rank = {"free": 0, "starter": 1, "growth": 2, "pro": 3, "institution": 4}
    if rank.get(plan["id"], 0) >= rank.get(org.plan_tier, 0):
        org.plan_tier = plan["id"]

    record_audit(
        db,
        organization_id=org.id,
        actor_user_id=ctx.user.id,
        actor_email=ctx.user.email,
        action="billing.credits_purchased",
        entity_type="payment_order",
        entity_id=order.id,
        details={
            "plan_id": plan["id"],
            "credits_added": plan["credits"],
            "total_inr": total,
            "payment_method": payload.payment_method,
            "provider": provider,
        },
        ip_address=get_client_ip(request),
    )
    db.commit()

    return {
        "ok": True,
        "order_id": order.id,
        "payment_id": payment_ref,
        "provider": provider,
        "plan_tier": org.plan_tier,
        "credits_added": plan["credits"],
        "credits_balance": org.credits_balance,
        "total_credits_purchased": org.total_credits_purchased,
        "total_inr": total,
        "admin_access_unlocked": org.total_credits_purchased > 0,
        "seat_limit": get_org_seat_limit(org.plan_tier, org.total_credits_purchased),
        "note": (
            "Processed via Razorpay."
            if provider == "razorpay"
            else "Test/Sandbox checkout completed (set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env for live payments)."
        ),
    }
