"""Worker client supporting USE_MOCK_WORKER, Modal remote worker, and mock fallback."""
import base64
from dataclasses import dataclass
import hashlib
import importlib
import importlib.util
from pathlib import Path
import time
from typing import List, Literal, Union

import httpx
import numpy as np
from PIL import Image, ImageDraw

from apps.api.mocks import build_mock_tests, generate_mock_protected_png
from apps.api.models.photo_schemas import GradeLabel, TestResultSchema

WorkerMode = Literal["modal", "local", "mock", "mock-fallback"]


def _prompt_palette(prompt: str) -> tuple[tuple[int, int, int], tuple[int, int, int]]:
    lower = (prompt or "").lower()
    if any(k in lower for k in ("beach", "ocean", "sea", "coast", "island")):
        return (56, 189, 248), (245, 208, 138)
    if any(k in lower for k in ("sunset", "warm", "golden", "evening")):
        return (249, 115, 22), (168, 85, 247)
    if any(k in lower for k in ("forest", "garden", "park", "green", "nature")):
        return (125, 211, 252), (34, 150, 83)
    if any(k in lower for k in ("night", "space", "galaxy", "dark", "neon")):
        return (15, 23, 42), (67, 56, 202)
    if any(k in lower for k in ("blue", "shirt", "studio")):
        return (59, 130, 246), (30, 58, 138)
    digest = hashlib.sha256(lower.encode("utf-8")).digest()
    return (80 + digest[0] % 150, 80 + digest[1] % 150, 80 + digest[2] % 150), (
        60 + digest[3] % 140,
        60 + digest[4] % 140,
        60 + digest[5] % 140,
    )


def render_mock_edited_png(src_path: Path, prompt: str, out_path: Path) -> Path:
    """Create a deterministic prompt-driven mock edited PNG when USE_MOCK_WORKER=true."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src_path) as img:
        rgb = img.convert("RGB")
        w, h = rgb.size
        src_arr = np.asarray(rgb, dtype=np.float32)

    top_col, bot_col = _prompt_palette(prompt)
    yy = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None, None]
    backdrop = (
        np.array(top_col, dtype=np.float32)[None, None, :] * (1.0 - yy)
        + np.array(bot_col, dtype=np.float32)[None, None, :] * yy
    )

    y_norm = (np.linspace(-1.0, 1.0, h, dtype=np.float32)[:, None]) ** 2 / (0.58**2)
    x_norm = (np.linspace(-1.0, 1.0, w, dtype=np.float32)[None, :]) ** 2 / (0.52**2)
    dist = np.sqrt(x_norm + y_norm)
    subject_mask = np.clip((1.15 - dist) / 0.35, 0.0, 1.0)[:, :, None]

    bg_blend = 0.28 * src_arr + 0.72 * backdrop
    edited_arr = np.clip(subject_mask * src_arr + (1.0 - subject_mask) * bg_blend, 0, 255).astype(
        np.uint8
    )

    edited_img = Image.fromarray(edited_arr, mode="RGB")
    draw = ImageDraw.Draw(edited_img)
    banner_text = f"Demo result: {(prompt or 'background edit')[:38]}"
    draw.rectangle([10, 10, min(w - 10, 18 + len(banner_text) * 7), 34], fill=(15, 23, 42))
    draw.text((16, 16), banner_text, fill=(255, 255, 255))
    edited_img.save(out_path, format="PNG")
    return out_path


@dataclass
class EditWorkerOutput:
    """Edited PNG output from Modal/local/mock Edit Lab worker."""

    edited_path: Path
    worker_mode: WorkerMode
    is_mock: bool = False


@dataclass
class ProtectWorkerOutput:
    """Raw protected PNG output from Modal/local/mock before provenance watermarking."""

    protected_path: Path
    tests: List[TestResultSchema]
    grade: GradeLabel
    worker_mode: WorkerMode


class WorkerClient:
    """Calls Modal GPU worker when USE_MOCK_WORKER=false, falling back to mock on error."""

    def __init__(
        self,
        use_mock_worker: bool = True,
        modal_worker_url: str = "",
        modal_token_id: str = "",
        modal_token_secret: str = "",
        mock_delay_seconds: float = 0.5,
    ) -> None:
        self.use_mock_worker = use_mock_worker
        self.modal_worker_url = modal_worker_url.strip()
        self.modal_token_id = modal_token_id.strip()
        self.modal_token_secret = modal_token_secret.strip()
        self.mock_delay_seconds = max(0.0, mock_delay_seconds)

    def _call_modal(
        self, original_path: Path, protected_path: Path, job_id: str
    ) -> ProtectWorkerOutput:
        headers = {}
        if self.modal_token_id and self.modal_token_secret:
            headers["Authorization"] = f"Bearer {self.modal_token_id}:{self.modal_token_secret}"

        with original_path.open("rb") as handle:
            resp = httpx.post(
                self.modal_worker_url,
                files={"file": (original_path.name, handle, "image/png")},
                data={"job_id": job_id},
                headers=headers,
                timeout=120.0,
            )
        resp.raise_for_status()

        content_type = resp.headers.get("content-type", "").lower()
        if "image/png" in content_type:
            protected_path.write_bytes(resp.content)
            tests, grade = build_mock_tests()
        else:
            payload = resp.json()
            protected_path.write_bytes(base64.b64decode(payload["protected_image_b64"]))
            raw_tests = payload.get("tests")
            if raw_tests:
                tests = [TestResultSchema(**t) for t in raw_tests]
                grade = payload.get("grade", "Partial")
            else:
                tests, grade = build_mock_tests()

        return ProtectWorkerOutput(
            protected_path=protected_path,
            tests=tests,
            grade=grade,
            worker_mode="modal",
        )

    def _try_local_ml(
        self, original_path: Path, protected_path: Path
    ) -> ProtectWorkerOutput | None:
        spec = importlib.util.find_spec("workers.gpu.protect")
        if spec is None:
            return None
        mod = importlib.import_module("workers.gpu.protect")
        protect_fn = getattr(mod, "protect", None)
        if not callable(protect_fn):
            return None

        result_path = Path(protect_fn(str(original_path)))
        if result_path.resolve() != protected_path.resolve():
            protected_path.write_bytes(result_path.read_bytes())
            result_path.unlink(missing_ok=True)

        eval_spec = importlib.util.find_spec("packages.photo.evaluation")
        if eval_spec is not None:
            eval_mod = importlib.import_module("packages.photo.evaluation")
            evaluate_fn = getattr(eval_mod, "evaluate", None)
            if callable(evaluate_fn):
                eval_data = evaluate_fn(str(original_path), str(protected_path))
                tests = [TestResultSchema(**t) for t in eval_data.get("tests", [])]
                grade: GradeLabel = eval_data.get("grade", "Partial")
                return ProtectWorkerOutput(protected_path, tests, grade, "local")

        tests, grade = build_mock_tests()
        return ProtectWorkerOutput(protected_path, tests, grade, "local")

    def _run_mock(
        self,
        original_path: Path,
        protected_path: Path,
        mode: WorkerMode = "mock",
    ) -> ProtectWorkerOutput:
        if self.mock_delay_seconds > 0:
            time.sleep(self.mock_delay_seconds)
        generate_mock_protected_png(original_path, protected_path)
        tests, grade = build_mock_tests()
        return ProtectWorkerOutput(
            protected_path=protected_path,
            tests=tests,
            grade=grade,
            worker_mode=mode,
        )

    def protect_image(
        self,
        original_path: Union[str, Path],
        protected_path: Union[str, Path],
        job_id: str,
    ) -> ProtectWorkerOutput:
        """Run protection via Modal/local worker if USE_MOCK_WORKER=false, else mock/fallback."""
        orig = Path(original_path)
        prot = Path(protected_path)
        prot.parent.mkdir(parents=True, exist_ok=True)

        if self.use_mock_worker:
            return self._run_mock(orig, prot, mode="mock")

        if self.modal_worker_url:
            try:
                return self._call_modal(orig, prot, job_id)
            except Exception:
                return self._run_mock(orig, prot, mode="mock-fallback")

        local = None
        try:
            local = self._try_local_ml(orig, prot)
        except Exception:
            return self._run_mock(orig, prot, mode="mock-fallback")
        if local is not None:
            return local

        return self._run_mock(orig, prot, mode="mock-fallback")

    def _call_modal_edit(
        self, image_path: Path, prompt: str, output_path: Path
    ) -> EditWorkerOutput:
        headers = {}
        if self.modal_token_id and self.modal_token_secret:
            headers["Authorization"] = f"Bearer {self.modal_token_id}:{self.modal_token_secret}"

        with image_path.open("rb") as handle:
            resp = httpx.post(
                self.modal_worker_url,
                files={"file": (image_path.name, handle, "image/png")},
                data={"action": "edit", "prompt": prompt},
                headers=headers,
                timeout=120.0,
            )
        resp.raise_for_status()

        content_type = resp.headers.get("content-type", "").lower()
        if "image/png" in content_type:
            output_path.write_bytes(resp.content)
        else:
            payload = resp.json()
            if payload.get("error"):
                raise RuntimeError(payload.get("message") or payload["error"])
            b64 = payload.get("edited_image_b64") or payload.get("protected_image_b64")
            if not b64:
                raise RuntimeError("Modal edit response did not contain image bytes.")
            output_path.write_bytes(base64.b64decode(b64))

        return EditWorkerOutput(edited_path=output_path, worker_mode="modal", is_mock=False)

    def _try_local_edit(
        self, image_path: Path, prompt: str, output_path: Path
    ) -> EditWorkerOutput | None:
        if importlib.util.find_spec("torch") is None or importlib.util.find_spec("diffusers") is None:
            return None
        spec = importlib.util.find_spec("workers.gpu.edit_lab")
        if spec is None:
            return None
        mod = importlib.import_module("workers.gpu.edit_lab")
        edit_fn = getattr(mod, "edit", None)
        if not callable(edit_fn):
            return None
        result_path = Path(edit_fn(str(image_path), prompt=prompt, output_path=str(output_path)))
        if result_path.resolve() != output_path.resolve():
            output_path.write_bytes(result_path.read_bytes())
        return EditWorkerOutput(edited_path=output_path, worker_mode="local", is_mock=False)

    def edit_image(
        self,
        image_path: Union[str, Path],
        prompt: str,
        output_path: Union[str, Path],
    ) -> EditWorkerOutput:
        """Edit an unprotected image via Modal/local GPU worker or mock worker."""
        src = Path(image_path)
        dst = Path(output_path)
        dst.parent.mkdir(parents=True, exist_ok=True)

        if self.use_mock_worker:
            if self.mock_delay_seconds > 0:
                time.sleep(self.mock_delay_seconds)
            render_mock_edited_png(src, prompt, dst)
            return EditWorkerOutput(edited_path=dst, worker_mode="mock", is_mock=True)

        if self.modal_worker_url:
            return self._call_modal_edit(src, prompt, dst)

        local = self._try_local_edit(src, prompt, dst)
        if local is not None:
            return local

        render_mock_edited_png(src, prompt, dst)
        return EditWorkerOutput(edited_path=dst, worker_mode="mock-fallback", is_mock=True)
