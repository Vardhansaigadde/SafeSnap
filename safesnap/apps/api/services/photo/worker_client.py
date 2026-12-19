"""Worker client supporting USE_MOCK_WORKER, Modal remote worker, and mock fallback."""
import base64
from dataclasses import dataclass
import importlib
import importlib.util
from pathlib import Path
import time
from typing import List, Literal, Union

import httpx

from apps.api.mocks import build_mock_tests, generate_mock_protected_png
from apps.api.models.photo_schemas import GradeLabel, TestResultSchema

WorkerMode = Literal["modal", "local", "mock", "mock-fallback"]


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

        try:
            local = self._try_local_ml(orig, prot)
            if local is not None:
                return local
        except Exception:
            return self._run_mock(orig, prot, mode="mock-fallback")

        return self._run_mock(orig, prot, mode="mock-fallback")
