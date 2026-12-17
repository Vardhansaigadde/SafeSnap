"""Unit tests for packages/scam/engine."""

from __future__ import annotations

import json

from packages.scam.engine import analyze_scam

EXPECTED_KEYS = {
    "verdict",
    "playbook",
    "pressure",
    "highlights",
    "explanation",
    "actions",
    "report_route",
}


def test_digital_arrest_detection() -> None:
    msg = (
        "This is CBI Cyber Police. Your FedEx parcel had illegal drugs. "
        "Stay on WhatsApp video call for digital arrest verification and do not tell anyone."
    )
    res = analyze_scam(msg, use_llm=False)
    assert set(res.keys()) == EXPECTED_KEYS
    assert res["verdict"] == "scam"
    assert res["playbook"] == "digital_arrest"
    assert res["pressure"] >= 50
    assert len(res["highlights"]) >= 1
    assert "1930" in res["report_route"]


def test_job_and_blackmail_detection() -> None:
    job_msg = "Part-time job work from home! Rate hotels to earn Rs 5000 per day. Pay registration fee now."
    job_res = analyze_scam(job_msg, use_llm=False)
    assert job_res["verdict"] == "scam"
    assert job_res["playbook"] == "job"

    bm_msg = "Pay Rs 10000 via UPI or else I will leak your private video to your family and Instagram."
    bm_res = analyze_scam(bm_msg, use_llm=False)
    assert bm_res["verdict"] == "scam"
    assert bm_res["playbook"] == "blackmail"


def test_safe_message_and_empty_message() -> None:
    safe_res = analyze_scam("Let's meet at the library at 4 pm.", use_llm=False)
    assert set(safe_res.keys()) == EXPECTED_KEYS
    assert safe_res["verdict"] == "safe"
    assert safe_res["playbook"] == "none"

    empty_res = analyze_scam("   ", use_llm=True)
    assert empty_res["verdict"] == "uncertain"


def test_llm_fallback_on_error_and_invalid_json() -> None:
    msg = "Pay registration fee for part-time job work from home immediately."

    def failing_llm(prompt: str, api_key: str, model: str) -> str:
        raise RuntimeError("API down")

    res_err = analyze_scam(msg, use_llm=True, llm_caller=failing_llm)
    assert set(res_err.keys()) == EXPECTED_KEYS
    assert res_err["playbook"] == "job"

    def bad_json_llm(prompt: str, api_key: str, model: str) -> str:
        return json.dumps({"verdict": "scam"})

    res_bad = analyze_scam(msg, use_llm=True, llm_caller=bad_json_llm)
    assert set(res_bad.keys()) == EXPECTED_KEYS
    assert res_bad["playbook"] == "job"
