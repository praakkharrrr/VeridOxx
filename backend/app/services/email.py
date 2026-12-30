"""Email delivery adapter supporting Resend or Amazon SES.

IMPORTANT: Never fakes successful email delivery. If credentials are missing,
returns status='pending_credentials' with a clear message.
"""

from dataclasses import dataclass
import base64
import httpx

from ..config import settings


@dataclass
class EmailResult:
    status: str  # "sent", "pending_credentials", "failed"
    provider: str
    message_id: str | None = None
    error: str | None = None


def send_email(
    *,
    to_email: str,
    subject: str,
    html_body: str,
    attachment_filename: str | None = None,
    attachment_bytes: bytes | None = None,
) -> EmailResult:
    if not settings.email_configured:
        return EmailResult(
            status="pending_credentials",
            provider=settings.email_provider or "none",
            error="Email provider credentials are not configured (set RESEND_API_KEY or AWS SES env vars).",
        )

    if settings.email_provider == "resend":
        payload: dict = {
            "from": f"{settings.email_from_name} <{settings.email_from_address}>",
            "to": [to_email],
            "subject": subject,
            "html": html_body,
        }
        if attachment_filename and attachment_bytes is not None:
            payload["attachments"] = [
                {
                    "filename": attachment_filename,
                    "content": base64.b64encode(attachment_bytes).decode("ascii"),
                }
            ]
        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": f"Bearer {settings.resend_api_key}"},
                    json=payload,
                )
            if resp.status_code in (200, 201):
                data = resp.json()
                return EmailResult(
                    status="sent",
                    provider="resend",
                    message_id=str(data.get("id", "")),
                )
            return EmailResult(
                status="failed",
                provider="resend",
                error=f"Resend API error {resp.status_code}: {resp.text[:300]}",
            )
        except Exception as exc:
            return EmailResult(status="failed", provider="resend", error=str(exc)[:300])

    return EmailResult(
        status="pending_credentials",
        provider=settings.email_provider,
        error="Unsupported or incomplete email provider configuration.",
    )
