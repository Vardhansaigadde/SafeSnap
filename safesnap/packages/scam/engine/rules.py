"""Deterministic rules-based scam detector and pressure scorer."""

from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class PlaybookMatch:
    """Matched scam playbook rule set."""

    playbook: str
    score: int
    highlights: list[str]
    explanation: str
    actions: list[str]
    report_route: str


_PLAYBOOK_RULES: dict[str, dict] = {
    "digital_arrest": {
        "patterns": [
            r"\bdigital\s+arrest\b",
            r"\b(?:cbi|ncb|ed|enforcement\s+directorate|cyber\s+police|mumbai\s+police|customs)\b",
            r"\b(?:fedex|dhl|parcel|courier)\b.*\b(?:drugs|narcotics|illegal|passport|aadhaar)\b",
            r"\b(?:video\s+call|skype|whatsapp\s+video)\b.*\b(?:statement|verification|stay\s+on\s+call)\b",
            r"\b(?:arrest\s+warrant|money\s+laundering|account\s+freeze|non[- ]?bailable)\b",
            r"\b(?:rbi|supreme\s+court|police\s+clearance)\b.*\b(?:transfer|escrow|verify)\b",
        ],
        "explanation": (
            "Matches common 'digital arrest' impersonation tactics where callers pretend to be "
            "law enforcement or customs officials, threaten arrest or frozen accounts, and demand "
            "secrecy or money transfers on a video call."
        ),
        "actions": [
            "Disconnect the call immediately. Indian police, CBI, ED, or courts never conduct 'digital arrests' or demand money over video calls.",
            "Do not transfer any money, share OTPs, or install screen-sharing apps.",
            "Save screenshots, caller numbers, and transaction IDs, then report at 1930 or cybercrime.gov.in.",
        ],
        "report_route": "1930 / cybercrime.gov.in (Cyber Financial Fraud & Impersonation)",
    },
    "job": {
        "patterns": [
            r"\b(?:work\s+from\s+home|part[- ]?time\s+job|daily\s+income|easy\s+money)\b",
            r"\b(?:like\s+videos|subscribe|rate\s+hotels|google\s+maps\s+review|prepaid\s+task)\b",
            r"\b(?:registration\s+fee|security\s+deposit|training\s+fee|upgrade\s+vip)\b",
            r"\b(?:telegram\s+group|hr\s+manager|mentor)\b.*\b(?:earn|salary|task|commission)\b",
            r"\b(?:guaranteed\s+income|earn\s+(?:rs\.?|₹|\$)\s*\d{3,}\s*(?:per|a|/)\s*day)\b",
        ],
        "explanation": (
            "Matches common fake job / prepaid-task scam patterns promising high daily pay for "
            "simple online tasks before asking for registration fees, deposits, or 'VIP upgrades'."
        ),
        "actions": [
            "Stop sending any deposits, registration fees, or 'task recharge' payments.",
            "Legitimate employers never ask you to pay money to unlock salary or commissions.",
            "Block the recruiter on WhatsApp/Telegram and report any UPI/bank transfers at 1930 or cybercrime.gov.in.",
        ],
        "report_route": "1930 / cybercrime.gov.in (Job & Prepaid Task Fraud)",
    },
    "blackmail": {
        "patterns": [
            r"\b(?:leak|upload(?:ed)?\b.*\b(?:instagram|facebook|online|private|nude|intimate|morphed|photos?|video)|(?:send|share)\b.*\bto\s+(?:your\s+)?(?:family|friends|contacts|instagram|facebook)|goes?\s+to\s+(?:every|all)\s+follower)",
            r"\b(?:private\s+(?:video|photo|photos|pictures)|morphed|nude|intimate)\b",
            r"\b(?:pay|send|transfer)\b.*\b(?:otherwise|or\s+else|delete\s+the\s+video|unless\s+you\s+(?:pay|send))\b",
            r"\bunless\s+you\s+(?:pay|send|transfer)\b",
            r"\b(?:sextortion|blackmail|ruin\s+your\s+reputation)\b",
            r"\b(?:screenshot|screen\s+recording)\b.*\b(?:video\s+call|contacts)\b",
        ],
        "explanation": (
            "Matches extortion or image-blackmail indicators where someone threatens to share "
            "private or manipulated photos/videos with contacts unless money is paid."
        ),
        "actions": [
            "Do not pay—paying almost always leads to repeated demands.",
            "Save screenshots of the threats, profile URLs, and payment handles, then block the sender.",
            "Report immediately at cybercrime.gov.in (including 'Report & Track' / NCII-style takedown guidance) or call 1930, and talk to a trusted family member.",
        ],
        "report_route": "cybercrime.gov.in / 1930 (Online Blackmail & Non-Consensual Imagery)",
    },
}

_PRESSURE_PATTERNS: list[tuple[str, int]] = [
    (r"\b(?:urgent|immediately|right\s+now|within\s+\d+\s+(?:min|minute|minutes|hour|hours))\b", 20),
    (r"\b(?:do\s+not\s+tell|keep\s+secret|don'?t\s+inform|nobody\s+must\s+know)\b", 20),
    (r"\b(?:arrest|jail|warrant|police|legal\s+action|court|freeze|blocked)\b", 20),
    (r"\b(?:last\s+chance|final\s+warning|expire|today\s+only|limited\s+slots)\b", 15),
    (r"\b(?:pay|transfer|upi|qr|deposit|fee|otp|cvv)\b", 15),
]


def _extract_highlights(text: str, patterns: list[str]) -> list[str]:
    """Return deduplicated matched phrases from text."""
    seen: set[str] = set()
    highlights: list[str] = []
    for pat in patterns:
        for match in re.finditer(pat, text, flags=re.IGNORECASE):
            phrase = match.group(0).strip()
            key = phrase.lower()
            if phrase and key not in seen:
                seen.add(key)
                highlights.append(phrase)
    return highlights


def run_rules_engine(text: str) -> dict:
    """Score text using deterministic scam playbook and pressure rules."""
    cleaned = (text or "").strip()
    if not cleaned:
        return {
            "verdict": "uncertain",
            "playbook": "none",
            "pressure": 0,
            "highlights": [],
            "explanation": "No message text was provided to analyze.",
            "actions": ["Paste the suspicious message, transcript, or screenshot text to check it."],
            "report_route": "1930 / cybercrime.gov.in",
        }

    best_playbook = "none"
    best_score = 0
    best_highlights: list[str] = []

    for name, cfg in _PLAYBOOK_RULES.items():
        matched = _extract_highlights(cleaned, cfg["patterns"])
        if len(matched) > best_score:
            best_score = len(matched)
            best_playbook = name
            best_highlights = matched

    pressure = 0
    pressure_highlights: list[str] = []
    for pat, weight in _PRESSURE_PATTERNS:
        hits = _extract_highlights(cleaned, [pat])
        if hits:
            pressure += weight
            pressure_highlights.extend(hits)

    # Combine playbook signal with urgency/pressure score (capped at 100)
    pressure = min(100, pressure + best_score * 15)

    all_highlights = list(dict.fromkeys(best_highlights + pressure_highlights))[:8]

    if best_score >= 2 or (best_score == 1 and pressure >= 45):
        verdict = "scam"
        cfg = _PLAYBOOK_RULES[best_playbook]
        explanation = cfg["explanation"]
        actions = list(cfg["actions"])
        report_route = cfg["report_route"]
    elif best_score == 1 or pressure >= 35:
        verdict = "suspicious"
        if best_playbook != "none":
            cfg = _PLAYBOOK_RULES[best_playbook]
            explanation = f"Shows warning signs of a {best_playbook.replace('_', ' ')} scam. {cfg['explanation']}"
            actions = list(cfg["actions"])
            report_route = cfg["report_route"]
        else:
            explanation = "Contains high-pressure or payment-urgency language often used in scams."
            actions = [
                "Pause before clicking links, sharing OTPs, or sending money.",
                "Verify independently using an official phone number or app—never a number from the message.",
                "If money was lost or threatened, report at 1930 or cybercrime.gov.in.",
            ]
            report_route = "1930 / cybercrime.gov.in"
    else:
        verdict = "safe"
        best_playbook = "none"
        explanation = "No strong scam playbook or high-pressure manipulation patterns were detected."
        actions = [
            "Stay cautious with unexpected links, OTP requests, or urgent payment demands.",
        ]
        report_route = "None needed (1930 / cybercrime.gov.in if suspicious later)"

    return {
        "verdict": verdict,
        "playbook": best_playbook,
        "pressure": pressure,
        "highlights": all_highlights,
        "explanation": explanation,
        "actions": actions,
        "report_route": report_route,
    }
