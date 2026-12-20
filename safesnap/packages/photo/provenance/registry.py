"""SQLite policy registry storing ONLY policy metadata, fingerprint, and public key info (never photos)."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import json
from pathlib import Path
import sqlite3
import threading
from typing import Any, Dict, List, Optional, Tuple, Union

from packages.photo.provenance.policy import canonical_json, is_policy_expired
from packages.photo.sourcefinder.phash import hamming_distance


@dataclass(frozen=True)
class PolicyRecord:
    """Stored policy record returned from SQLite lookup."""

    policy_id: str
    watermark_id: str
    fingerprint: str
    key_id: str
    public_key_pem: str
    policy: Dict[str, Any]
    signature: str
    created_at: str
    expires_at: str

    @property
    def is_expired(self) -> bool:
        return is_policy_expired(self.policy)


class PolicyRegistry:
    """SQLite registry for signed protection policies (never stores images or private keys)."""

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
                CREATE TABLE IF NOT EXISTS policy_registry (
                    policy_id TEXT PRIMARY KEY,
                    watermark_id TEXT NOT NULL,
                    fingerprint TEXT NOT NULL,
                    key_id TEXT NOT NULL,
                    public_key_pem TEXT NOT NULL,
                    policy_json TEXT NOT NULL,
                    signature TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                )
                """
            )
            self._conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_policy_watermark_id ON policy_registry(watermark_id)"
            )
            self._conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_policy_fingerprint ON policy_registry(fingerprint)"
            )

    @staticmethod
    def _row_to_record(row: sqlite3.Row) -> PolicyRecord:
        return PolicyRecord(
            policy_id=row["policy_id"],
            watermark_id=row["watermark_id"],
            fingerprint=row["fingerprint"],
            key_id=row["key_id"],
            public_key_pem=row["public_key_pem"],
            policy=json.loads(row["policy_json"]),
            signature=row["signature"],
            created_at=row["created_at"],
            expires_at=row["expires_at"],
        )

    def register(
        self,
        policy_dict: Dict[str, Any],
        signature: str,
        watermark_id: str,
        public_key_pem: str,
    ) -> PolicyRecord:
        """Persist signed policy metadata, pHash fingerprint, and public key PEM."""
        policy_id = str(policy_dict["policy_id"])
        fingerprint = str(policy_dict["fingerprint"]).lower()
        key_id = str(policy_dict["key_id"])
        created_at = str(policy_dict["created"])
        expires_at = str(policy_dict["expires_at"])
        policy_json = canonical_json(policy_dict).decode("utf-8")

        with self._lock, self._conn:
            self._conn.execute(
                """
                INSERT INTO policy_registry (
                    policy_id, watermark_id, fingerprint, key_id,
                    public_key_pem, policy_json, signature, created_at, expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(policy_id) DO UPDATE SET
                    watermark_id = excluded.watermark_id,
                    fingerprint = excluded.fingerprint,
                    key_id = excluded.key_id,
                    public_key_pem = excluded.public_key_pem,
                    policy_json = excluded.policy_json,
                    signature = excluded.signature,
                    created_at = excluded.created_at,
                    expires_at = excluded.expires_at
                """,
                (
                    policy_id,
                    watermark_id.lower(),
                    fingerprint,
                    key_id,
                    public_key_pem,
                    policy_json,
                    signature,
                    created_at,
                    expires_at,
                ),
            )
        return PolicyRecord(
            policy_id=policy_id,
            watermark_id=watermark_id.lower(),
            fingerprint=fingerprint,
            key_id=key_id,
            public_key_pem=public_key_pem,
            policy=json.loads(policy_json),
            signature=signature,
            created_at=created_at,
            expires_at=expires_at,
        )

    def get_by_policy_id(
        self, policy_id: str, include_expired: bool = False
    ) -> Optional[PolicyRecord]:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM policy_registry WHERE policy_id = ?",
                (policy_id,),
            ).fetchone()
        if row is None:
            return None
        record = self._row_to_record(row)
        if not include_expired and record.is_expired:
            return None
        return record

    def get_by_watermark_id(
        self, watermark_id: str, include_expired: bool = False
    ) -> Optional[PolicyRecord]:
        with self._lock:
            row = self._conn.execute(
                "SELECT * FROM policy_registry WHERE watermark_id = ? ORDER BY created_at DESC LIMIT 1",
                (watermark_id.lower(),),
            ).fetchone()
        if row is None:
            return None
        record = self._row_to_record(row)
        if not include_expired and record.is_expired:
            return None
        return record

    def find_by_fingerprint(
        self,
        phash_hex: str,
        max_distance: int = 10,
        include_expired: bool = False,
    ) -> Optional[Tuple[PolicyRecord, int]]:
        """Find closest non-expired policy by 64-bit pHash Hamming distance."""
        with self._lock:
            rows = self._conn.execute("SELECT * FROM policy_registry").fetchall()

        best_record: Optional[PolicyRecord] = None
        best_dist: Optional[int] = None
        for row in rows:
            record = self._row_to_record(row)
            if not include_expired and record.is_expired:
                continue
            try:
                dist = hamming_distance(phash_hex, record.fingerprint)
            except ValueError:
                continue
            if dist <= max_distance and (best_dist is None or dist < best_dist):
                best_record = record
                best_dist = dist

        if best_record is None or best_dist is None:
            return None
        return best_record, best_dist

    def list_public_keys(self, key_id: str) -> List[str]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT DISTINCT public_key_pem FROM policy_registry WHERE key_id = ?",
                (key_id,),
            ).fetchall()
        return [str(r["public_key_pem"]) for r in rows if r["public_key_pem"]]

    def purge_expired(self, now: Optional[datetime] = None) -> int:
        ref = now.astimezone(timezone.utc) if now is not None else datetime.now(timezone.utc)
        with self._lock:
            rows = self._conn.execute("SELECT policy_id, policy_json FROM policy_registry").fetchall()
            expired_ids = [
                row["policy_id"]
                for row in rows
                if is_policy_expired(json.loads(row["policy_json"]), now=ref)
            ]
            if not expired_ids:
                return 0
        with self._lock, self._conn:
            self._conn.executemany(
                "DELETE FROM policy_registry WHERE policy_id = ?",
                [(pid,) for pid in expired_ids],
            )
        return len(expired_ids)

    def close(self) -> None:
        with self._lock:
            self._conn.close()
