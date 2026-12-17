"""Accuracy evaluation script for the SafeSnap scam engine."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from packages.scam.engine import analyze_scam

DEFAULT_TESTSET_PATH = Path(__file__).resolve().parent / "sample_testset.jsonl"


def load_testset(path: str | Path | None = None) -> list[dict]:
    """Load JSONL test records with text, expected_verdict, expected_playbook."""
    src = Path(path) if path is not None else DEFAULT_TESTSET_PATH
    records: list[dict] = []
    for line in src.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            records.append(json.loads(line))
    return records


def evaluate_dataset(
    path: str | Path | None = None,
    use_llm: bool = False,
) -> dict:
    """Evaluate scam engine verdict and playbook accuracy on a JSONL test set."""
    records = load_testset(path)
    total = len(records)
    verdict_correct = 0
    playbook_correct = 0
    failures: list[dict] = []

    for rec in records:
        pred = analyze_scam(rec["text"], use_llm=use_llm)
        v_ok = pred["verdict"] == rec["expected_verdict"]
        p_ok = pred["playbook"] == rec["expected_playbook"]
        if v_ok:
            verdict_correct += 1
        if p_ok:
            playbook_correct += 1
        if not (v_ok and p_ok):
            failures.append(
                {
                    "id": rec.get("id"),
                    "expected_verdict": rec["expected_verdict"],
                    "predicted_verdict": pred["verdict"],
                    "expected_playbook": rec["expected_playbook"],
                    "predicted_playbook": pred["playbook"],
                }
            )

    return {
        "total": total,
        "verdict_accuracy": round(verdict_correct / total, 4) if total else 0.0,
        "playbook_accuracy": round(playbook_correct / total, 4) if total else 0.0,
        "failures": failures,
    }


if __name__ == "__main__":
    testset = sys.argv[1] if len(sys.argv) > 1 else None
    summary = evaluate_dataset(testset, use_llm=False)
    print(json.dumps(summary, indent=2))
