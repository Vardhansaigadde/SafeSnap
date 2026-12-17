"""ReportLab PDF generator for SafeSnap Photo Evidence Packs (/api/photo/evidence)."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
from typing import Any, Iterable
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


class EvidencePackError(ValueError):
    """Raised when required report metadata is missing or invalid."""


DEFAULT_STEPS_TAKEN: tuple[str, ...] = (
    "Stripped EXIF and location metadata from the uploaded photo.",
    "Resized the image to 512-768 px while preserving aspect ratio.",
    "Applied experimental adversarial perturbation for tested open-source editors.",
    "Recorded SHA-256 cryptographic hashes and a signed timestamp.",
)

KNOWN_LIMITS: tuple[str, ...] = (
    "Helps prove which image is the original (evidence, not legal proof).",
    "Protection is model-specific and weakened by JPEG compression, resizing, screenshots and denoisers.",
    "Closed models (ChatGPT etc.) are not targeted and are not expected to be affected.",
    "Source Finder gives confidence, not proof.",
)

VICTIM_GUIDANCE_STEPS: tuple[str, ...] = (
    "Call India's National Cyber Crime Helpline at 1930 as soon as possible.",
    "Submit a formal complaint at https://cybercrime.gov.in with this Evidence Pack.",
    "Do not pay blackmailers or delete chats; preserve screenshots, profile URLs, phone numbers, and UPI/payment IDs.",
    "Keep the original photo file and protected copy unaltered so SHA-256 hashes remain verifiable.",
)


def _build_styles() -> dict[str, ParagraphStyle]:
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "SafeSnapTitle",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=18,
            leading=22,
            textColor=colors.HexColor("#0F172A"),
            spaceAfter=4,
        ),
        "subtitle": ParagraphStyle(
            "SafeSnapSubtitle",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=10,
            leading=14,
            textColor=colors.HexColor("#334155"),
            spaceAfter=10,
        ),
        "heading": ParagraphStyle(
            "SafeSnapHeading",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            textColor=colors.HexColor("#1E3A5F"),
            spaceBefore=10,
            spaceAfter=5,
        ),
        "body": ParagraphStyle(
            "SafeSnapBody",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13.5,
            textColor=colors.HexColor("#0F172A"),
            spaceAfter=3,
        ),
        "mono": ParagraphStyle(
            "SafeSnapMono",
            parent=base["Normal"],
            fontName="Courier",
            fontSize=8.5,
            leading=11.5,
            textColor=colors.HexColor("#0F172A"),
        ),
        "table_header": ParagraphStyle(
            "SafeSnapTableHeader",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8.5,
            leading=11,
            textColor=colors.white,
        ),
    }


def _kv_table(rows: list[tuple[str, Paragraph]], col_widths: list[float]) -> Table:
    body_style = _build_styles()["body"]
    table_data = [[Paragraph(f"<b>{escape(k)}</b>", body_style), v] for k, v in rows]
    table = Table(table_data, colWidths=col_widths)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    return table


def _bullet_paragraphs(items: Iterable[str], style: ParagraphStyle) -> list[Paragraph]:
    return [Paragraph(f"&bull; {escape(str(item))}", style) for item in items]


def _validate_report(report: dict[str, Any]) -> None:
    if not isinstance(report, dict):
        raise EvidencePackError("Report payload must be a dictionary.")
    if not report.get("job_id"):
        raise EvidencePackError("Report must include a non-empty 'job_id'.")
    hashes = report.get("hashes")
    if not isinstance(hashes, dict) or not hashes.get("original_sha256"):
        raise EvidencePackError("Report must include 'hashes.original_sha256'.")


def build_evidence_pdf(
    report: dict[str, Any],
    *,
    steps_taken: Iterable[str] | None = None,
    finder_match: dict[str, Any] | None = None,
    notes: str | None = None,
    output_path: str | Path | None = None,
) -> bytes:
    """Generate a SafeSnap Evidence Pack PDF from a photo report dictionary."""
    _validate_report(report)
    styles = _build_styles()
    buffer = BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"SafeSnap Evidence Pack - {report['job_id']}",
        author="SafeSnap",
    )

    hashes = report.get("hashes", {})
    timestamp = report.get("timestamp", {})
    invisibility = report.get("invisibility", {})
    tests = report.get("tests") or []
    grade = str(report.get("grade") or "Unspecified")

    story: list[Any] = [
        Paragraph("SafeSnap Evidence &amp; Provenance Pack", styles["title"]),
        Paragraph(
            "Prepared to help document which image is the original (evidence, not legal proof).",
            styles["subtitle"],
        ),
        Paragraph("1. Job &amp; Provenance Summary", styles["heading"]),
        _kv_table(
            [
                ("Job ID", Paragraph(escape(str(report["job_id"])), styles["mono"])),
                ("Measured Grade", Paragraph(escape(grade), styles["body"])),
                (
                    "Signed Timestamp",
                    Paragraph(escape(str(timestamp.get("time") or "Unavailable")), styles["mono"]),
                ),
                (
                    "Timestamp Signature",
                    Paragraph(
                        escape(str(timestamp.get("signature") or "Unavailable")),
                        styles["mono"],
                    ),
                ),
                (
                    "Original SHA-256",
                    Paragraph(
                        escape(str(hashes.get("original_sha256") or "Unavailable")),
                        styles["mono"],
                    ),
                ),
                (
                    "Protected SHA-256",
                    Paragraph(
                        escape(str(hashes.get("protected_sha256") or "Unavailable")),
                        styles["mono"],
                    ),
                ),
                (
                    "Invisibility",
                    Paragraph(
                        escape(
                            f"PSNR: {float(invisibility.get('psnr', 0.0)):.2f} dB | "
                            f"SSIM: {float(invisibility.get('ssim', 0.0)):.3f}"
                        ),
                        styles["body"],
                    ),
                ),
            ],
            col_widths=[45 * mm, 133 * mm],
        ),
        Spacer(1, 6),
        Paragraph("2. Steps Taken", styles["heading"]),
        *_bullet_paragraphs(steps_taken or DEFAULT_STEPS_TAKEN, styles["body"]),
    ]

    if tests:
        story.append(Paragraph("3. Measured Open-Source Edit Tests", styles["heading"]))
        header_row = [
            Paragraph("Condition", styles["table_header"]),
            Paragraph("Model", styles["table_header"]),
            Paragraph("Edit Diff SSIM", styles["table_header"]),
            Paragraph("CLIP Score", styles["table_header"]),
            Paragraph("Result", styles["table_header"]),
        ]
        rows = [header_row]
        for row in tests:
            rows.append(
                [
                    Paragraph(escape(str(row.get("condition", ""))), styles["mono"]),
                    Paragraph(escape(str(row.get("model", ""))), styles["body"]),
                    Paragraph(f"{float(row.get('edit_diff_ssim', 0.0)):.2f}", styles["body"]),
                    Paragraph(f"{float(row.get('clip_score', 0.0)):.2f}", styles["body"]),
                    Paragraph(escape(str(row.get("result", "")).upper()), styles["body"]),
                ]
            )
        test_table = Table(rows, colWidths=[30 * mm, 42 * mm, 36 * mm, 35 * mm, 35 * mm])
        test_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A5F")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        story.append(test_table)

    if finder_match:
        story.append(Paragraph("Source Finder Check (Confidence, Not Proof)", styles["heading"]))
        story.append(
            _kv_table(
                [
                    ("Match Found", Paragraph(escape(str(bool(finder_match.get("match")))), styles["body"])),
                    (
                        "Confidence",
                        Paragraph(f"{float(finder_match.get('confidence', 0.0)):.2%}", styles["body"]),
                    ),
                    (
                        "Matched Original ID",
                        Paragraph(
                            escape(str(finder_match.get("matched_original_id") or "None")),
                            styles["mono"],
                        ),
                    ),
                ],
                col_widths=[45 * mm, 133 * mm],
            )
        )

    if notes:
        story.append(Paragraph("Additional Incident Notes", styles["heading"]))
        story.append(Paragraph(escape(notes), styles["body"]))

    story.append(Paragraph("4. Reporting &amp; Victim Guidance (1930 / cybercrime.gov.in)", styles["heading"]))
    story.extend(_bullet_paragraphs(VICTIM_GUIDANCE_STEPS, styles["body"]))

    story.append(Paragraph("5. Known Limits (Honest Scope)", styles["heading"]))
    story.extend(_bullet_paragraphs(KNOWN_LIMITS, styles["body"]))

    doc.build(story)
    pdf_bytes = buffer.getvalue()

    if output_path is not None:
        dest = Path(output_path)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(pdf_bytes)

    return pdf_bytes
