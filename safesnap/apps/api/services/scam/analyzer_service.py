"""Scam text analysis service unifying Member A's engine with Member C's YAML playbooks."""
import os
import re
from typing import Any, Dict, List

from apps.api.models.scam_schemas import (
    RiskLevel,
    ScamAnalyzeResponse,
    ScamMatchedPlaybookSchema,
    ScamMatchedSignalSchema,
    ScamReportRouteSchema,
    ScamTacticHighlightSchema,
)
from packages.scam.engine import analyze_scam as run_member_a_engine
from packages.scam.playbooks import load_playbooks

_REPORT_ROUTES: List[ScamReportRouteSchema] = [
    ScamReportRouteSchema(
        id="chakshu",
        label="Report on Chakshu",
        sublabel="Suspicious calls, SMS, or WhatsApp before money loss",
        href="https://sancharsaathi.gov.in/sfc",
        external=True,
        urgentWhenPaid=False,
    ),
    ScamReportRouteSchema(
        id="helpline_1930",
        label="Call 1930 Helpline",
        sublabel="Immediate cyber fraud response & transaction freeze",
        href="tel:1930",
        external=False,
        urgentWhenPaid=True,
    ),
    ScamReportRouteSchema(
        id="cybercrime_portal",
        label="File at cybercrime.gov.in",
        sublabel="National Cyber Crime Reporting Portal",
        href="https://cybercrime.gov.in",
        external=True,
        urgentWhenPaid=True,
    ),
]

_TACTIC_CATALOG: Dict[str, Dict[str, str]] = {
    "urgency": {
        "label": "Artificial Urgency",
        "explanation": (
            "Scammers create fake countdowns or same-day threats so you act before verifying with family or your bank."
        ),
    },
    "authority": {
        "label": "Fake Authority",
        "explanation": (
            "Impersonating CBI, Police, Customs, or RBI is a classic pressure tactic. Real officials never conduct 'digital arrests' on video calls."
        ),
    },
    "payment_trap": {
        "label": "Payment / PIN Trap",
        "explanation": (
            "Legitimate jobs never charge fees, and entering a UPI PIN or scanning a QR code ALWAYS sends money—never receives it."
        ),
    },
    "extortion": {
        "label": "Extortion Threat",
        "explanation": (
            "Threatening to leak photos or ruin your reputation unless you pay is extortion. Paying usually triggers repeat demands."
        ),
    },
    "remote_access": {
        "label": "Remote Access / Link Trap",
        "explanation": (
            "Unknown APK links or screen-sharing apps (AnyDesk, TeamViewer) let attackers read OTPs and drain bank accounts."
        ),
    },
}

_SIGNAL_TACTIC_MAP: Dict[str, str] = {
    "fake_law_enforcement": "authority",
    "forced_isolation_payment": "urgency",
    "upfront_fee": "payment_trap",
    "messaging_only_hr": "payment_trap",
    "urgency_offer": "urgency",
    "pay_to_delete": "extortion",
    "extortion_deadline": "urgency",
    "account_suspension_threat": "urgency",
    "suspicious_link_or_app": "remote_access",
    "pin_to_receive": "payment_trap",
}

_PAID_PRIORITY_STEPS: List[str] = [
    "Call 1930 immediately with your UPI/bank transaction ID (UTR) to request a freeze on the recipient account.",
    "Contact your bank or UPI app support immediately to block compromised cards, netbanking, or remote-access apps.",
    "Preserve all screenshots, caller IDs, profile links, and payment receipts, then file a complaint at https://cybercrime.gov.in.",
]

_SEVERITY_RANK = {"critical": 3, "high": 2, "medium": 1, "low": 0}


def _infer_tactic(phrase: str) -> str:
    lowered = phrase.lower()
    if any(k in lowered for k in ("cbi", "police", "ncb", "customs", "rbi", "arrest", "warrant")):
        return "authority"
    if any(k in lowered for k in ("anydesk", "teamviewer", "quicksupport", "apk", "click the link")):
        return "remote_access"
    if any(k in lowered for k in ("leak", "morphed", "nude", "delete", "blackmail", "sextortion", "family", "contacts")):
        return "extortion"
    if any(k in lowered for k in ("upi", "qr", "pin", "fee", "deposit", "pay", "transfer", "collect")):
        return "payment_trap"
    return "urgency"


def _match_yaml_playbooks(text: str, already_paid: bool) -> List[ScamMatchedPlaybookSchema]:
    normalized = re.sub(r"\s+", " ", text.strip().lower())
    matches: List[ScamMatchedPlaybookSchema] = []

    for pb in load_playbooks():
        matched_signals: List[ScamMatchedSignalSchema] = []
        for sig in pb.get("signals", []):
            hits = [
                pat for pat in sig.get("patterns", [])
                if pat and pat.lower() in normalized
            ]
            if hits:
                sig_id = str(sig.get("id", ""))
                matched_signals.append(
                    ScamMatchedSignalSchema(
                        id=sig_id,
                        tactic=_SIGNAL_TACTIC_MAP.get(sig_id, _infer_tactic(hits[0])),
                        label=str(sig.get("label", sig_id)),
                        matched_terms=hits,
                    )
                )

        if matched_signals:
            total_terms = sum(len(s.matched_terms) for s in matched_signals)
            raw_actions = [str(step) for step in pb.get("do_this_now", [])]
            actions = list(dict.fromkeys(_PAID_PRIORITY_STEPS + raw_actions)) if already_paid else raw_actions
            matches.append(
                ScamMatchedPlaybookSchema(
                    id=str(pb["id"]),
                    title=str(pb["title"]),
                    severity=str(pb.get("severity", "high")),
                    summary=str(pb.get("summary", "")).strip(),
                    score=len(matched_signals) * 10 + total_terms,
                    matched_signals=matched_signals,
                    actions=actions,
                    dont_do=[str(item) for item in pb.get("dont_do", [])],
                )
            )

    matches.sort(
        key=lambda m: (_SEVERITY_RANK.get(m.severity, 0), m.score),
        reverse=True,
    )
    return matches


def _build_tactics(
    matched_playbooks: List[ScamMatchedPlaybookSchema],
    engine_highlights: List[str],
    explanation: str,
) -> List[ScamTacticHighlightSchema]:
    tactics: List[ScamTacticHighlightSchema] = []
    seen: set[str] = set()

    for pb in matched_playbooks:
        for sig in pb.matched_signals:
            tactic_id = sig.tactic or "urgency"
            meta = _TACTIC_CATALOG.get(tactic_id, _TACTIC_CATALOG["urgency"])
            for phrase in sig.matched_terms:
                key = phrase.lower()
                if key not in seen:
                    seen.add(key)
                    tactics.append(
                        ScamTacticHighlightSchema(
                            phrase=phrase,
                            tactic=tactic_id,
                            tacticLabel=meta["label"],
                            explanation=meta["explanation"],
                        )
                    )

    for phrase in engine_highlights:
        key = phrase.lower()
        if key not in seen:
            seen.add(key)
            tactic_id = _infer_tactic(phrase)
            meta = _TACTIC_CATALOG.get(tactic_id, _TACTIC_CATALOG["urgency"])
            tactics.append(
                ScamTacticHighlightSchema(
                    phrase=phrase,
                    tactic=tactic_id,
                    tacticLabel=meta["label"],
                    explanation=explanation or meta["explanation"],
                )
            )

    return tactics


def analyze_scam_text(
    text: str,
    language: str = "auto",
    already_paid: bool = False,
) -> ScamAnalyzeResponse:
    """Analyze text/OCR/STT using Member A's engine and Member C's YAML playbooks."""
    del language  # Language-agnostic rules + optional LLM handle EN/HI/TE inputs uniformly.
    engine_res: Dict[str, Any] = run_member_a_engine(text=text, use_llm=True)
    matched_playbooks = _match_yaml_playbooks(text=text, already_paid=already_paid)

    engine_playbook = str(engine_res.get("playbook", "none"))
    engine_pressure = int(engine_res.get("pressure", 0) or 0)
    engine_verdict = str(engine_res.get("verdict", "uncertain"))
    engine_highlights = [str(h) for h in engine_res.get("highlights", []) if str(h).strip()]
    engine_actions = [str(a) for a in engine_res.get("actions", []) if str(a).strip()]
    explanation = str(engine_res.get("explanation", "")).strip()

    tactics = _build_tactics(matched_playbooks, engine_highlights, explanation)

    pb_pressure = 0
    if matched_playbooks:
        top_pb = matched_playbooks[0]
        base = 68 if top_pb.severity == "critical" else 48
        pb_pressure = min(100, base + len(tactics) * 7)

    pressure_score = max(engine_pressure, pb_pressure)
    if already_paid:
        pressure_score = max(pressure_score, 88)
    pressure_score = max(0, min(100, pressure_score))

    if engine_playbook != "none":
        category = engine_playbook
    elif matched_playbooks:
        category = matched_playbooks[0].id
    elif pressure_score >= 35 or engine_verdict in ("scam", "suspicious"):
        category = "general_caution"
    else:
        category = "none"

    flagged = bool(
        matched_playbooks
        or engine_verdict in ("scam", "suspicious")
        or pressure_score >= 35
        or already_paid
    )

    if already_paid or pressure_score >= 65 or engine_verdict == "scam":
        risk_level: RiskLevel = "high"
    elif pressure_score >= 35 or engine_verdict == "suspicious" or matched_playbooks:
        risk_level = "medium"
    else:
        risk_level = "low"

    if matched_playbooks:
        actions = list(matched_playbooks[0].actions)
    elif already_paid:
        actions = list(_PAID_PRIORITY_STEPS)
    else:
        actions = engine_actions or [
            "Pause and verify the request through an official channel before sharing money or OTPs.",
            "Call 1930 or report suspicious messages at https://cybercrime.gov.in.",
        ]

    all_signals = list(dict.fromkeys([t.phrase for t in tactics] + engine_highlights))
    used_llm = bool(os.getenv("LLM_API_KEY", "").strip())

    return ScamAnalyzeResponse(
        category=category,
        pressure_score=pressure_score,
        risk_level=risk_level,
        signals=all_signals,
        do_this_now=actions,
        helpline="Call 1930 or report at https://cybercrime.gov.in",
        engine="scam-engine+llm" if used_llm else "scam-engine+playbooks",
        is_mock=False,
        flagged=flagged,
        already_paid=bool(already_paid),
        input_text=text,
        explanation=explanation,
        tactics=tactics,
        matched_playbooks=matched_playbooks,
        actions=actions,
        report_routes=_REPORT_ROUTES,
    )
