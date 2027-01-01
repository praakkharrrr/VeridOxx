"""Streaming CSV/XLSX parser, automatic column mapping, validation, and duplicate detection."""

import csv
import io
import re
from typing import Any

from openpyxl import load_workbook

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$")

# Canonical VeridOxx fields and header aliases for automatic mapping
FIELD_ALIASES: dict[str, list[str]] = {
    "student_name": [
        "student_name",
        "student name",
        "name",
        "full_name",
        "full name",
        "participant_name",
        "participant name",
        "participant",
        "recipient",
        "recipient_name",
        "candidate",
    ],
    "email": [
        "email",
        "email_address",
        "email address",
        "mail",
        "e-mail",
        "student_email",
        "participant_email",
    ],
    "college_name": [
        "college_name",
        "college name",
        "college",
        "institution",
        "university",
        "school",
        "organization",
        "organisation",
        "org",
    ],
    "achievement": [
        "achievement",
        "award",
        "role",
        "position",
        "rank",
        "prize",
        "remark",
        "distinction",
        "track",
    ],
    "course_name": [
        "course_name",
        "course name",
        "course",
        "program",
        "programme",
        "workshop",
        "track_name",
        "module",
    ],
    "completion_date": [
        "completion_date",
        "completion date",
        "completed_at",
        "completed_on",
        "date",
        "end_date",
    ],
    "external_id": [
        "external_id",
        "external id",
        "roll_no",
        "roll no",
        "roll_number",
        "roll number",
        "reg_no",
        "registration_id",
        "student_id",
        "id",
    ],
}


def auto_map_headers(headers: list[str]) -> dict[str, str]:
    """Maps source CSV/XLSX header names to canonical VeridOxx field names."""
    mapping: dict[str, str] = {}
    used_targets: set[str] = set()
    for raw in headers:
        norm = raw.strip().lower().replace("-", "_").replace("  ", " ")
        for target, aliases in FIELD_ALIASES.items():
            if target in used_targets:
                continue
            if norm in aliases or norm.replace("_", " ") in aliases:
                mapping[target] = raw
                used_targets.add(target)
                break
    return mapping


def read_tabular_bytes(filename: str, content: bytes) -> tuple[list[str], list[dict[str, str]]]:
    lower = filename.lower()
    if lower.endswith(".csv"):
        text = content.decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(text))
        headers = [h.strip() for h in (reader.fieldnames or []) if h and h.strip()]
        rows: list[dict[str, str]] = []
        for row in reader:
            cleaned = {k.strip(): (str(v).strip() if v is not None else "") for k, v in row.items() if k and k.strip()}
            if any(cleaned.values()):
                rows.append(cleaned)
        return headers, rows

    if lower.endswith(".xlsx") or lower.endswith(".xlsm"):
        wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        ws = wb.active
        it = ws.iter_rows(values_only=True)
        header_row = next(it, None)
        if not header_row:
            return [], []
        headers = [str(c).strip() if c is not None else f"col_{i}" for i, c in enumerate(header_row)]
        rows = []
        for raw_row in it:
            if not raw_row or all(c is None or str(c).strip() == "" for c in raw_row):
                continue
            row_dict = {
                headers[i]: (str(raw_row[i]).strip() if i < len(raw_row) and raw_row[i] is not None else "")
                for i in range(len(headers))
            }
            rows.append(row_dict)
        wb.close()
        return headers, rows

    raise ValueError("Unsupported file type. Please upload a .csv or .xlsx file.")


def validate_and_classify_rows(
    rows: list[dict[str, str]],
    mapping: dict[str, str],
    *,
    duplicate_key: str = "email",
    existing_keys: set[str] | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Validates every row and detects duplicates without discarding any row.

    NOTE: Identical names alone are NEVER treated as duplicates unless the user
    explicitly chooses 'email+name' or 'external_id'. Defaults to 'email'.
    """
    seen_keys: set[str] = set(existing_keys or set())
    valid: list[dict[str, Any]] = []
    errors: list[dict[str, Any]] = []

    name_col = mapping.get("student_name", "")
    email_col = mapping.get("email", "")
    college_col = mapping.get("college_name", "")
    ach_col = mapping.get("achievement", "")
    course_col = mapping.get("course_name", "")
    date_col = mapping.get("completion_date", "")
    ext_col = mapping.get("external_id", "")

    mapped_src_cols = {c for c in [name_col, email_col, college_col, ach_col, course_col, date_col, ext_col] if c}

    for idx, raw in enumerate(rows, start=2):  # 1-indexed header is row 1
        student_name = (raw.get(name_col, "") if name_col else "").strip()
        email = (raw.get(email_col, "") if email_col else "").strip().lower()
        college_name = (raw.get(college_col, "") if college_col else "").strip() or None
        achievement = (raw.get(ach_col, "") if ach_col else "").strip() or None
        course_name = (raw.get(course_col, "") if course_col else "").strip() or None
        completion_date = (raw.get(date_col, "") if date_col else "").strip() or None
        external_id = (raw.get(ext_col, "") if ext_col else "").strip() or None

        extra = {k: v for k, v in raw.items() if k not in mapped_src_cols and v != ""}

        if not student_name or len(student_name) < 2:
            errors.append(
                {
                    "row_number": idx,
                    "error_type": "invalid",
                    "reason": "Missing or invalid student_name (must be at least 2 characters).",
                    "raw_data": raw,
                }
            )
            continue

        if email and not EMAIL_RE.match(email):
            errors.append(
                {
                    "row_number": idx,
                    "error_type": "invalid",
                    "reason": f"Invalid email format: '{email}'.",
                    "raw_data": raw,
                }
            )
            continue

        # Configurable duplicate detection — identical names alone are NEVER duplicates
        dup_val: str | None = None
        if duplicate_key == "email":
            dup_val = f"email:{email}" if email else None
        elif duplicate_key == "external_id":
            dup_val = f"ext:{external_id.lower()}" if external_id else None
        elif duplicate_key == "email_and_external_id":
            if email or external_id:
                dup_val = f"both:{email}|{(external_id or '').lower()}"
        elif duplicate_key == "none":
            dup_val = None

        if dup_val:
            if dup_val in seen_keys:
                errors.append(
                    {
                        "row_number": idx,
                        "error_type": "duplicate",
                        "reason": f"Duplicate record detected using key '{duplicate_key}'.",
                        "raw_data": raw,
                    }
                )
                continue
            seen_keys.add(dup_val)

        valid.append(
            {
                "student_name": student_name,
                "email": email or None,
                "college_name": college_name,
                "achievement": achievement,
                "course_name": course_name,
                "completion_date": completion_date,
                "external_id": external_id,
                "extra_fields": extra,
            }
        )

    return valid, errors


def build_error_report_csv(errors: list[dict[str, Any]]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["row_number", "error_type", "reason", "raw_data"])
    for err in errors:
        writer.writerow([err["row_number"], err["error_type"], err["reason"], str(err["raw_data"])])
    return buf.getvalue().encode("utf-8")
