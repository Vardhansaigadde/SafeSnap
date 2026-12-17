"""Stateless-privacy SQLite job store (stores job reports only; never stores originals)."""
from pathlib import Path
import sqlite3
import threading
from typing import Optional, Union

from apps.api.models.photo_schemas import JobStatus, JobStatusResponse, ReportSchema


class JobStore:
    """Persists protection job states and reports without storing user originals."""

    def __init__(self, db_path: Union[str, Path] = ":memory:") -> None:
        self.db_path = str(db_path)
        if self.db_path != ":memory:":
            Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        with self._lock, self._conn:
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS jobs (
                    job_id TEXT PRIMARY KEY,
                    status TEXT NOT NULL,
                    report_json TEXT,
                    error TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
                """
            )

    def create_job(self, job_id: str, status: JobStatus = "queued") -> JobStatusResponse:
        with self._lock, self._conn:
            self._conn.execute(
                "INSERT INTO jobs (job_id, status, report_json) VALUES (?, ?, NULL)",
                (job_id, status),
            )
        return JobStatusResponse(job_id=job_id, status=status, report=None)

    def update_job(
        self,
        job_id: str,
        status: JobStatus,
        report: Optional[ReportSchema] = None,
        error: Optional[str] = None,
    ) -> None:
        report_json = report.model_dump_json() if report is not None else None
        with self._lock, self._conn:
            cursor = self._conn.execute(
                """
                UPDATE jobs
                SET status = ?, report_json = COALESCE(?, report_json), error = ?, updated_at = CURRENT_TIMESTAMP
                WHERE job_id = ?
                """,
                (status, report_json, error, job_id),
            )
            if cursor.rowcount == 0:
                raise KeyError(f"Unknown job_id: {job_id}")

    def get_job(self, job_id: str) -> Optional[JobStatusResponse]:
        with self._lock:
            row = self._conn.execute(
                "SELECT job_id, status, report_json, error FROM jobs WHERE job_id = ?",
                (job_id,),
            ).fetchone()
        if row is None:
            return None
        report = ReportSchema.model_validate_json(row["report_json"]) if row["report_json"] else None
        return JobStatusResponse(
            job_id=row["job_id"],
            status=row["status"],
            report=report,
            error=row["error"],
        )

    def close(self) -> None:
        with self._lock:
            self._conn.close()
