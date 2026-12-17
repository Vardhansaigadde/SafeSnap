"""Route for POST /api/photo/evidence (delegates to packages.photo.evidence or fallback PDF)."""
import importlib
import importlib.util
from typing import List

from fastapi import APIRouter, Request, Response

from apps.api.config import AppContainer
from apps.api.models.photo_schemas import EvidenceRequest, ReportSchema
from apps.api.services.scam.ocr_service import ApiServiceError

router = APIRouter()


def _escape_pdf_text(text: str) -> str:
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _build_minimal_pdf(lines: List[str]) -> bytes:
    """Build a minimal single-page PDF 1.4 summary until packages.photo.evidence is ready."""
    content_ops = ["BT", "/F1 11 Tf", "50 760 Td", "16 TL"]
    for idx, line in enumerate(lines):
        escaped = _escape_pdf_text(line)
        content_ops.append(f"({escaped}) Tj" if idx == 0 else f"T* ({escaped}) Tj")
    content_ops.append("ET")
    stream_bytes = "\n".join(content_ops).encode("latin-1", errors="replace")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n"
        ),
        (
            f"4 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("ascii")
            + stream_bytes
            + b"\nendstream\nendobj\n"
        ),
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_offset}\n%%EOF\n"
        ).encode("ascii")
    )
    return bytes(pdf)


def generate_evidence_pdf_bytes(report: ReportSchema) -> bytes:
    """Delegate PDF generation to Member C's packages.photo.evidence if available."""
    spec = importlib.util.find_spec("packages.photo.evidence")
    if spec is not None:
        mod = importlib.import_module("packages.photo.evidence")
        builder = getattr(mod, "build_evidence_pdf", None)
        if callable(builder):
            return bytes(builder(report.model_dump()))

    lines = [
        "SafeSnap Evidence Pack (Provisional Summary)",
        f"Job ID: {report.job_id}",
        f"Original SHA-256: {report.hashes.original_sha256}",
        f"Protected SHA-256: {report.hashes.protected_sha256}",
        f"Timestamp (UTC): {report.timestamp.time} ({report.timestamp.label})",
        f"Signature/Token: {report.timestamp.signature[:48]}...",
        f"Measured Grade: {report.grade}",
        f"Invisibility: PSNR={report.invisibility.psnr} dB, SSIM={report.invisibility.ssim}",
        "Note: Evidence summary only, not legal proof. Protection makes AI edits harder",
        "on tested open-source editors and does not affect closed tools.",
        "Victim Support (India): Call 1930 or report at https://cybercrime.gov.in",
    ]
    return _build_minimal_pdf(lines)


@router.post("/evidence")
def create_evidence_pack(payload: EvidenceRequest, request: Request) -> Response:
    """Generate and return an Evidence Pack PDF for a completed protection job."""
    container: AppContainer = request.app.state.container
    job = container.job_store.get_job(payload.job_id)
    if job is None:
        raise ApiServiceError(404, "job_not_found", f"Job '{payload.job_id}' was not found.")
    if job.status != "done" or job.report is None:
        raise ApiServiceError(409, "job_not_ready", f"Job '{payload.job_id}' is not completed yet.")

    pdf_bytes = generate_evidence_pdf_bytes(job.report)
    headers = {"Content-Disposition": f'attachment; filename="safesnap_{payload.job_id}.pdf"'}
    return Response(content=pdf_bytes, media_type="application/pdf", headers=headers)
