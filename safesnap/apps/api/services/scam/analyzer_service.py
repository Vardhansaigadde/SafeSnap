"""Scam text analysis service (delegates to Member A's packages.scam.engine or rules fallback)."""
import importlib
import importlib.util
from typing import Dict, List, Tuple

from apps.api.models.scam_schemas import RiskLevel, ScamAnalyzeResponse

_RULES: List[Tuple[str, List[str], List[str]]] = [
    (
        "digital_arrest",
        ["digital arrest", "cbi", "ncb", "customs", "money laundering", "stay on video", "warrant"],
        [
            "Hang up immediately. Real police or CBI never conduct 'digital arrests' over video calls.",
            "Do not transfer money for 'verification' or 'bail'.",
            "Call 1930 or report at https://cybercrime.gov.in.",
        ],
    ),
    (
        "blackmail",
        ["morphed", "nude", "leak", "pay to delete", "viral", "contacts", "sextortion"],
        [
            "Do not pay any money; paying rarely stops demands.",
            "Take screenshots of the threat, handle/number, and payment ID.",
            "Call 1930 and report at https://cybercrime.gov.in.",
        ],
    ),
    (
        "job",
        ["registration fee", "joining fee", "work from home", "task", "prepaid", "guaranteed income"],
        [
            "Never pay an upfront fee or 'task deposit' for a job.",
            "Verify the recruiter on the company's official website.",
            "Report suspicious numbers on Chakshu (sancharsaathi.gov.in) or 1930.",
        ],
    ),
    (
        "kyc",
        ["kyc", "account suspended", "pan update", "blocked", "verify immediately", "link below"],
        [
            "Do not click links in SMS/WhatsApp messages claiming your bank/SIM is suspended.",
            "Open your bank's official app or call the helpline printed on your card.",
        ],
    ),
    (
        "upi_qr",
        ["upi pin", "scan qr", "receive money", "collect request", "refund qr"],
        [
            "Never enter your UPI PIN or scan a QR code to RECEIVE money.",
            "Decline unknown UPI collect requests and report at 1930 if debited.",
        ],
    ),
]


def analyze_scam_text(text: str, language: str = "auto") -> ScamAnalyzeResponse:
    """Analyze text/OCR/STT output using Member A's engine if present, else deterministic rules."""
    spec = importlib.util.find_spec("packages.scam.engine")
    if spec is not None:
        mod = importlib.import_module("packages.scam.engine")
        analyze_fn = getattr(mod, "analyze", None)
        if callable(analyze_fn):
            data: Dict = analyze_fn(text=text, language=language)
            return ScamAnalyzeResponse(**data)

    lowered = text.lower()
    best_cat = "general_caution"
    best_signals: List[str] = []
    best_steps: List[str] = [
        "Pause and verify the request through an official channel before sharing money or OTPs.",
        "Call 1930 or report suspicious messages at https://cybercrime.gov.in.",
    ]

    for category, keywords, steps in _RULES:
        hits = [kw for kw in keywords if kw in lowered]
        if len(hits) > len(best_signals):
            best_cat = category
            best_signals = hits
            best_steps = steps

    urgency_words = ["urgent", "immediately", "today", "now", "suspended", "arrest", "fee"]
    urgency_hits = [w for w in urgency_words if w in lowered]
    all_signals = list(dict.fromkeys(best_signals + urgency_hits))

    score = min(100, 15 + len(best_signals) * 25 + len(urgency_hits) * 10) if all_signals else 10
    risk: RiskLevel = "high" if score >= 65 else ("medium" if score >= 35 else "low")

    return ScamAnalyzeResponse(
        category=best_cat,
        pressure_score=score,
        risk_level=risk,
        signals=all_signals,
        do_this_now=best_steps,
        engine="rules-fallback",
        is_mock=False,
    )
