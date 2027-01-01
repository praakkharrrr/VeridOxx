"""Certificate PDF rendering engine powered by ReportLab, Pillow, and qrcode."""

import base64
import io
from typing import Any

import qrcode
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas as rl_canvas

from .storage import get_bytes

THEMES: dict[str, dict[str, str]] = {
    "gold": {
        "paper": "#FCF8EF",
        "ink": "#0B1226",
        "muted": "#6E6552",
        "accent": "#C08A26",
        "line": "#D8BF8A",
    },
    "indigo": {
        "paper": "#F7F8FD",
        "ink": "#141A46",
        "muted": "#5C6088",
        "accent": "#3F4BC4",
        "line": "#AFB5E8",
    },
    "forest": {
        "paper": "#F6F9F2",
        "ink": "#10261A",
        "muted": "#586A5D",
        "accent": "#1F7A4D",
        "line": "#9CC4AA",
    },
    "onyx": {
        "paper": "#0B1124",
        "ink": "#F7F1E3",
        "muted": "#A9A28F",
        "accent": "#D9A441",
        "line": "#7A6128",
    },
}


def make_qr_png_bytes(url: str, box_size: int = 8) -> bytes:
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=box_size,
        border=2,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def replace_placeholders(text: str, data: dict[str, str]) -> str:
    result = text
    for key, val in data.items():
        result = result.replace(f"{{{{{key}}}}}", val or "")
    return result


def _hex(value: str | None, fallback: str = "#0B1226") -> HexColor:
    if not value:
        return HexColor(fallback)
    try:
        return HexColor(value)
    except Exception:
        return HexColor(fallback)


def render_certificate_pdf(
    *,
    design_json: dict[str, Any],
    background_key: str | None,
    width: int,
    height: int,
    field_values: dict[str, str],
    verify_url: str,
) -> bytes:
    """Renders a certificate to PDF bytes using logical canvas coordinates (y top-down)."""
    buf = io.BytesIO()
    w = float(width or 1200)
    h = float(height or 850)
    c = rl_canvas.Canvas(buf, pagesize=(w, h))

    theme_id = str(design_json.get("theme", "gold"))
    theme = THEMES.get(theme_id, THEMES["gold"])
    bg_color = design_json.get("backgroundColor") or theme["paper"]

    # Background fill
    c.setFillColor(_hex(bg_color, theme["paper"]))
    c.rect(0, 0, w, h, stroke=0, fill=1)

    # Uploaded background image (PNG/JPG/JPEG)
    if background_key:
        bg_bytes = get_bytes(background_key)
        if bg_bytes:
            try:
                img = ImageReader(io.BytesIO(bg_bytes))
                c.drawImage(img, 0, 0, width=w, height=h, preserveAspectRatio=False, mask="auto")
            except Exception:
                pass

    elements: list[dict[str, Any]] = design_json.get("elements") or []
    qr_png = make_qr_png_bytes(verify_url)

    if elements:
        # Render custom Studio elements (supports drag-and-drop coordinates)
        for el in elements:
            el_type = el.get("type", "text")
            x = float(el.get("x", 0))
            y_top = float(el.get("y", 0))
            ew = float(el.get("width", 200))
            eh = float(el.get("height", 40))
            y_pdf = h - y_top - eh

            if el_type == "rect":
                fill = el.get("fill")
                stroke = el.get("stroke")
                lw = float(el.get("strokeWidth", 1))
                c.setLineWidth(lw)
                if fill:
                    c.setFillColor(_hex(fill))
                if stroke:
                    c.setStrokeColor(_hex(stroke))
                c.rect(x, y_pdf, ew, eh, stroke=1 if stroke else 0, fill=1 if fill else 0)
            elif el_type == "qr":
                c.setFillColor(_hex("#FFFFFF"))
                c.roundRect(x - 6, y_pdf - 6, ew + 12, eh + 12, 8, stroke=0, fill=1)
                c.drawImage(ImageReader(io.BytesIO(qr_png)), x, y_pdf, width=ew, height=eh, mask="auto")
            elif el_type in ("signature", "image"):
                src = str(el.get("src") or "")
                img_bytes: bytes | None = None
                if src.startswith("data:image/") and "," in src:
                    try:
                        img_bytes = base64.b64decode(src.split(",", 1)[1])
                    except Exception:
                        img_bytes = None
                elif src:
                    img_bytes = get_bytes(src)
                if img_bytes:
                    try:
                        c.drawImage(
                            ImageReader(io.BytesIO(img_bytes)),
                            x,
                            y_pdf,
                            width=ew,
                            height=eh,
                            preserveAspectRatio=True,
                            anchor="c",
                            mask="auto",
                        )
                    except Exception:
                        pass
            elif el_type == "text":
                raw_text = str(el.get("text", ""))
                text = replace_placeholders(raw_text, field_values)
                font_size = float(el.get("fontSize", 24))
                color = _hex(el.get("color"), theme["ink"])
                bold = el.get("fontWeight") in ("bold", "700", "800", 700, 800)
                italic = el.get("fontStyle") == "italic"
                family = str(el.get("fontFamily", "sans")).lower()
                if family in ("serif", "times"):
                    font_name = (
                        "Times-BoldItalic" if bold and italic
                        else "Times-Bold" if bold
                        else "Times-Italic" if italic
                        else "Times-Roman"
                    )
                elif family in ("mono", "courier"):
                    font_name = (
                        "Courier-BoldOblique" if bold and italic
                        else "Courier-Bold" if bold
                        else "Courier-Oblique" if italic
                        else "Courier"
                    )
                else:
                    font_name = (
                        "Helvetica-BoldOblique" if bold and italic
                        else "Helvetica-Bold" if bold
                        else "Helvetica-Oblique" if italic
                        else "Helvetica"
                    )

                c.setFillColor(color)
                c.setFont(font_name, font_size)
                align = el.get("align", "center")
                text_y = y_pdf + (eh - font_size) / 2 + font_size * 0.2
                if align == "left":
                    c.drawString(x, text_y, text)
                elif align == "right":
                    c.drawRightString(x + ew, text_y, text)
                else:
                    c.drawCentredString(x + ew / 2, text_y, text)
    else:
        # Clean default certificate layout when no custom elements array is supplied
        c.setStrokeColor(_hex(theme["accent"]))
        c.setLineWidth(3)
        c.rect(28, 28, w - 56, h - 56, stroke=1, fill=0)
        c.setStrokeColor(_hex(theme["line"]))
        c.setLineWidth(1)
        c.rect(40, 40, w - 80, h - 80, stroke=1, fill=0)

        c.setFillColor(_hex(theme["accent"]))
        c.setFont("Helvetica-Bold", 16)
        c.drawCentredString(w / 2, h - 135, "CERTIFICATE OF ACHIEVEMENT")

        c.setFillColor(_hex(theme["muted"]))
        c.setFont("Times-Italic", 24)
        c.drawCentredString(w / 2, h - 195, "This is to certify that")

        c.setFillColor(_hex(theme["ink"]))
        student_name = field_values.get("student_name", "Participant")
        c.setFont("Times-Bold", 56 if len(student_name) < 28 else 40)
        c.drawCentredString(w / 2, h - 278, student_name)

        c.setStrokeColor(_hex(theme["accent"]))
        c.setLineWidth(1.5)
        c.line(w / 2 - 190, h - 300, w / 2 + 190, h - 300)

        c.setFillColor(_hex(theme["muted"]))
        c.setFont("Helvetica", 18)
        c.drawCentredString(w / 2, h - 348, "has successfully participated in / completed")

        c.setFillColor(_hex(theme["ink"]))
        c.setFont("Helvetica-Bold", 28)
        c.drawCentredString(w / 2, h - 398, field_values.get("event_name", "Event"))

        ach = field_values.get("achievement") or ""
        if ach:
            c.setFillColor(_hex(theme["muted"]))
            c.setFont("Times-Italic", 20)
            c.drawCentredString(w / 2, h - 442, ach)

        college = field_values.get("college_name") or ""
        if college:
            c.setFillColor(_hex(theme["muted"]))
            c.setFont("Helvetica", 16)
            c.drawCentredString(w / 2, h - 476, college)

        # Signature block
        sig_name = field_values.get("signatory_name") or "Authorized Signatory"
        sig_title = field_values.get("signatory_title") or field_values.get("issuer_name") or "Organizer"
        c.setFillColor(_hex(theme["ink"]))
        c.setFont("Times-Italic", 26)
        c.drawCentredString(230, 172, sig_name)
        c.setStrokeColor(_hex(theme["muted"]))
        c.setLineWidth(1)
        c.line(110, 160, 350, 160)
        c.setFont("Helvetica-Bold", 12)
        c.drawCentredString(230, 140, sig_title)

        # Center metadata
        c.setFillColor(_hex(theme["muted"]))
        c.setFont("Helvetica", 13)
        c.drawCentredString(w / 2, 162, f"Issued on {field_values.get('issue_date', '')}")
        comp = field_values.get("completion_date")
        if comp:
            c.drawCentredString(w / 2, 140, f"Completed: {comp}")

        # QR block
        qr_size = 122
        qr_x = w - 210
        qr_y = 148
        c.setFillColor(_hex("#FFFFFF"))
        c.roundRect(qr_x - 8, qr_y - 8, qr_size + 16, qr_size + 16, 8, stroke=0, fill=1)
        c.drawImage(ImageReader(io.BytesIO(qr_png)), qr_x, qr_y, width=qr_size, height=qr_size, mask="auto")
        c.setFillColor(_hex(theme["ink"]))
        c.setFont("Courier-Bold", 10)
        c.drawCentredString(qr_x + qr_size / 2, qr_y - 22, field_values.get("certificate_id", ""))
        c.setFillColor(_hex(theme["muted"]))
        c.setFont("Helvetica", 9)
        c.drawCentredString(qr_x + qr_size / 2, qr_y - 36, "SCAN TO VERIFY")

        # Footer microcopy
        c.setFillColor(_hex(theme["muted"]))
        c.setFont("Courier", 9)
        c.drawCentredString(w / 2, 72, "VERIFY ONLINE AT VERIDOXX  ·  DATABASE-BACKED AUTHENTICITY")

    c.showPage()
    c.save()
    return buf.getvalue()
