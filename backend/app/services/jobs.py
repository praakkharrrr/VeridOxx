"""Background worker execution for certificate generation & bulk exports.

In production with REDIS_URL set, jobs are dispatched to Celery workers.
In local development without Redis, a bounded ThreadPoolExecutor processes jobs
asynchronously in the background so HTTP requests never block on bulk batches.
"""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import io
import zipfile

from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas as rl_canvas
from sqlalchemy import select

from ..config import settings
from ..database import SessionLocal
from ..models import (
    Certificate,
    Event,
    ExportJob,
    GenerationJob,
    Organization,
    Participant,
    Template,
    TemplateVersion,
    VerificationToken,
)
from ..security import generate_certificate_id, generate_token, hash_token
from .audit import record_audit
from .pdf_engine import render_certificate_pdf
from .storage import get_bytes, put_bytes

_executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="owliflow-worker")


def dispatch_generation_job(job_id: str, sync: bool = False) -> None:
    if sync:
        run_generation_job(job_id)
    else:
        _executor.submit(run_generation_job, job_id)


def dispatch_export_job(export_id: str, sync: bool = False) -> None:
    if sync:
        run_export_job(export_id)
    else:
        _executor.submit(run_export_job, export_id)


def _unique_cert_code(db) -> str:
    for _ in range(10):
        code = generate_certificate_id(datetime.now(timezone.utc).year)
        exists = db.execute(select(Certificate.id).where(Certificate.certificate_code == code)).first()
        if not exists:
            return code
    return generate_certificate_id(datetime.now(timezone.utc).year)


def run_generation_job(job_id: str) -> None:
    db = SessionLocal()
    try:
        job = db.get(GenerationJob, job_id)
        if not job or job.status in ("cancelled", "completed"):
            return

        if job.cancel_requested:
            job.status = "cancelled"
            job.completed_at = datetime.now(timezone.utc)
            db.commit()
            return

        job.status = "running"
        if not job.started_at:
            job.started_at = datetime.now(timezone.utc)
        db.commit()

        event = db.get(Event, job.event_id)
        org = db.get(Organization, job.organization_id)
        tv = db.get(TemplateVersion, job.template_version_id)
        template = db.get(Template, tv.template_id) if tv else None
        if not event or not org or not tv or not template:
            job.status = "failed"
            job.error_summary = [{"reason": "Referenced event, organization, or template version missing."}]
            job.completed_at = datetime.now(timezone.utc)
            db.commit()
            return

        # Determine target participants
        query = select(Participant).where(
            Participant.organization_id == job.organization_id,
            Participant.event_id == job.event_id,
            Participant.status == "valid",
        )
        if job.participant_ids:
            query = query.where(Participant.id.in_(job.participant_ids))
        participants = db.execute(query.order_by(Participant.created_at.asc())).scalars().all()

        job.total_count = len(participants)
        db.commit()

        issue_date_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        errors: list[dict] = list(job.error_summary or [])

        for p in participants:
            db.refresh(job)
            if job.cancel_requested:
                job.status = "cancelled"
                job.completed_at = datetime.now(timezone.utc)
                db.commit()
                return
            if job.pause_requested:
                job.status = "paused"
                db.commit()
                return

            # Idempotency check: skip if cert already generated for this job+participant
            already = db.execute(
                select(Certificate.id).where(
                    Certificate.generation_job_id == job.id,
                    Certificate.participant_id == p.id,
                )
            ).first()
            if already:
                continue

            try:
                cert_code = _unique_cert_code(db)
                raw_verify_token = generate_token(24)
                token_h = hash_token(raw_verify_token)
                verify_url = f"{settings.public_app_url}/verify?token={raw_verify_token}"

                field_values = {
                    "student_name": p.student_name,
                    "college_name": p.college_name or "",
                    "event_name": event.name,
                    "certificate_id": cert_code,
                    "issue_date": issue_date_str,
                    "completion_date": p.completion_date or event.completion_date or "",
                    "achievement": p.achievement or "",
                    "course_name": p.course_name or event.category or "",
                    "issuer_name": event.issuer_name or org.name,
                    "signatory_name": event.signatory_name or org.name,
                    "signatory_title": event.signatory_title or "Authorized Signatory",
                }
                for k, v in (p.extra_fields or {}).items():
                    field_values.setdefault(k, str(v))

                pdf_bytes = render_certificate_pdf(
                    design_json=tv.design_json or {},
                    background_key=tv.background_key,
                    width=template.width,
                    height=template.height,
                    field_values=field_values,
                    verify_url=verify_url,
                )
                pdf_key = f"orgs/{org.id}/certs/{cert_code}.pdf"
                put_bytes(pdf_key, pdf_bytes)

                cert = Certificate(
                    organization_id=org.id,
                    event_id=event.id,
                    participant_id=p.id,
                    template_version_id=tv.id,
                    generation_job_id=job.id,
                    certificate_code=cert_code,
                    status="valid",
                    student_name=p.student_name,
                    college_name=p.college_name,
                    event_name=event.name,
                    achievement=p.achievement,
                    course_name=p.course_name,
                    recipient_email=p.email,
                    issue_date=issue_date_str,
                    completion_date=p.completion_date or event.completion_date,
                    pdf_key=pdf_key,
                )
                db.add(cert)
                db.flush()

                db.add(
                    VerificationToken(
                        organization_id=org.id,
                        certificate_id=cert.id,
                        token_hash=token_h,
                    )
                )

                job.processed_count += 1
                job.success_count += 1
                db.commit()
            except Exception as exc:
                db.rollback()
                job = db.get(GenerationJob, job_id)
                if job:
                    job.processed_count += 1
                    job.failure_count += 1
                    if len(errors) < 100:
                        errors.append({"participant_id": p.id, "name": p.student_name, "error": str(exc)[:240]})
                    job.error_summary = errors
                    db.commit()

        job = db.get(GenerationJob, job_id)
        if job and job.status == "running":
            job.status = "completed" if job.failure_count == 0 or job.success_count > 0 else "failed"
            job.completed_at = datetime.now(timezone.utc)
            record_audit(
                db,
                organization_id=job.organization_id,
                actor_user_id=job.created_by,
                action="generation.completed",
                entity_type="generation_job",
                entity_id=job.id,
                details={
                    "success": job.success_count,
                    "failed": job.failure_count,
                    "total": job.total_count,
                },
            )
            db.commit()
    finally:
        db.close()


def run_export_job(export_id: str) -> None:
    db = SessionLocal()
    try:
        exp = db.get(ExportJob, export_id)
        if not exp:
            return
        exp.status = "running"
        db.commit()

        query = select(Certificate).where(Certificate.organization_id == exp.organization_id)
        if exp.event_id:
            query = query.where(Certificate.event_id == exp.event_id)
        if exp.certificate_ids:
            query = query.where(Certificate.id.in_(exp.certificate_ids))
        certs = db.execute(query.order_by(Certificate.issued_at.desc())).scalars().all()

        if exp.export_type == "zip":
            zbuf = io.BytesIO()
            with zipfile.ZipFile(zbuf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for cert in certs:
                    if cert.pdf_key:
                        data = get_bytes(cert.pdf_key)
                        if data:
                            safe_name = "".join(ch if ch.isalnum() or ch in "-_ " else "_" for ch in cert.student_name).strip()
                            zf.writestr(f"{cert.certificate_code}_{safe_name or 'cert'}.pdf", data)
            key = f"orgs/{exp.organization_id}/exports/{exp.id}.zip"
            put_bytes(key, zbuf.getvalue())
            exp.file_key = key
        else:
            # Combined PDF manifest/summary fallback using ReportLab
            pbuf = io.BytesIO()
            c = rl_canvas.Canvas(pbuf, pagesize=(1200, 850))
            for cert in certs:
                tv = db.get(TemplateVersion, cert.template_version_id)
                c.setFont("Helvetica-Bold", 28)
                c.drawCentredString(600, 520, cert.student_name)
                c.setFont("Helvetica", 18)
                c.drawCentredString(600, 470, cert.event_name)
                c.setFont("Courier-Bold", 14)
                c.drawCentredString(600, 420, f"ID: {cert.certificate_code} · Status: {cert.status.upper()}")
                c.setFont("Helvetica", 12)
                c.drawCentredString(600, 380, f"Issued: {cert.issue_date} · Template v{tv.version_number if tv else 1}")
                c.showPage()
            if not certs:
                c.setFont("Helvetica", 16)
                c.drawCentredString(600, 425, "No certificates matched this export.")
                c.showPage()
            c.save()
            key = f"orgs/{exp.organization_id}/exports/{exp.id}.pdf"
            put_bytes(key, pbuf.getvalue())
            exp.file_key = key

        exp.certificate_count = len(certs)
        exp.status = "completed"
        exp.completed_at = datetime.now(timezone.utc)
        db.commit()
    except Exception as exc:
        db.rollback()
        exp = db.get(ExportJob, export_id)
        if exp:
            exp.status = "failed"
            exp.error_message = str(exc)[:400]
            exp.completed_at = datetime.now(timezone.utc)
            db.commit()
    finally:
        db.close()
