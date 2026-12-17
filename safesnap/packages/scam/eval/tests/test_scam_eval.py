"""Unit tests for packages/scam/eval."""

from __future__ import annotations

from packages.scam.eval import evaluate_dataset, load_testset


def test_sample_testset_accuracy() -> None:
    records = load_testset()
    assert len(records) == 10

    summary = evaluate_dataset(use_llm=False)
    assert summary["total"] == 10
    assert summary["verdict_accuracy"] >= 0.9
    assert summary["playbook_accuracy"] >= 0.9
