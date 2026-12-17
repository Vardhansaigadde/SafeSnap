"""Main Scam Engine entrypoint combining rules and optional LLM with fallback."""

from __future__ import annotations

from typing import Callable

from .llm import refine_with_llm
from .rules import run_rules_engine


def analyze_scam(
    text: str,
    use_llm: bool = True,
    llm_caller: Callable[[str, str, str], str] | None = None,
) -> dict:
    """Analyze suspicious text and return exact scam engine response fields.

    Returns dict with keys:
        verdict, playbook, pressure, highlights, explanation, actions, report_route
    """
    rules_result = run_rules_engine(text)
    if not use_llm or not (text or "").strip():
        return rules_result
    return refine_with_llm(text, rules_result, llm_caller=llm_caller)
