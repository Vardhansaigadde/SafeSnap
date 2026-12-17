"""Optional LLM refinement with safe fallback when API key or call fails."""

from __future__ import annotations

import json
import os
import urllib.request
from typing import Callable


def _default_llm_call(prompt: str, api_key: str, model: str) -> str:
    """Call an OpenAI-compatible chat completions endpoint using stdlib urllib."""
    base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    payload = json.dumps(
        {
            "model": model,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are a scam-triage assistant. Return ONLY valid JSON with keys: "
                        "verdict (scam|suspicious|safe|uncertain), playbook (digital_arrest|job|blackmail|none), "
                        "pressure (0-100 int), highlights (list[str]), explanation (str), "
                        "actions (list[str]), report_route (str)."
                    ),
                },
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.1,
            "response_format": {"type": "json_object"},
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data["choices"][0]["message"]["content"]


def refine_with_llm(
    text: str,
    rules_result: dict,
    llm_caller: Callable[[str, str, str], str] | None = None,
) -> dict:
    """Refine rules_result via LLM if LLM_API_KEY is set; fall back to rules_result on any error."""
    api_key = os.getenv("LLM_API_KEY", "").strip()
    if not api_key and llm_caller is None:
        return rules_result

    model = os.getenv("LLM_MODEL", "gpt-4o-mini")
    caller = llm_caller or _default_llm_call
    prompt = (
        f"Message:\n{text}\n\n"
        f"Initial rules analysis:\n{json.dumps(rules_result, ensure_ascii=False)}"
    )

    try:
        raw = caller(prompt, api_key, model)
        parsed = json.loads(raw)
    except Exception:
        return rules_result

    required_keys = (
        "verdict",
        "playbook",
        "pressure",
        "highlights",
        "explanation",
        "actions",
        "report_route",
    )
    if not isinstance(parsed, dict) or not all(k in parsed for k in required_keys):
        return rules_result

    try:
        pressure = max(0, min(100, int(parsed["pressure"])))
    except (TypeError, ValueError):
        return rules_result

    return {
        "verdict": str(parsed["verdict"]),
        "playbook": str(parsed["playbook"]),
        "pressure": pressure,
        "highlights": [str(h) for h in parsed.get("highlights", [])],
        "explanation": str(parsed["explanation"]),
        "actions": [str(a) for a in parsed.get("actions", [])],
        "report_route": str(parsed["report_route"]),
    }
