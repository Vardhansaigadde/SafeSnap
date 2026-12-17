"""Printable Family Safety Card template and text generator (Member C)."""

from __future__ import annotations

from typing import Any, Iterable

GOLDEN_RULES: tuple[str, ...] = (
    "Pause for 2 minutes before paying, scanning a QR code, or clicking any urgent link.",
    "There is NO such thing as a 'digital arrest' on WhatsApp, Skype, or phone/video calls.",
    "You NEVER need to enter a UPI PIN or scan a QR code to receive money.",
    "Never pay blackmailers ('pay to delete' photos) — stop replying and save screenshots.",
    "Legitimate employers never ask for a registration or task deposit before hiring.",
)

EMERGENCY_CONTACTS: tuple[dict[str, str], ...] = (
    {"label": "National Cyber Crime Helpline", "value": "1930"},
    {"label": "National Cyber Crime Portal", "value": "https://cybercrime.gov.in"},
    {"label": "Chakshu (Report Scam SMS / Calls / WhatsApp)", "value": "https://sancharsaathi.gov.in/sfc"},
)


def build_family_card(
    trusted_contacts: Iterable[dict[str, str]] | None = None,
) -> dict[str, Any]:
    """Build structured and plain-text Family Safety Card content."""
    contacts = [
        {
            "name": str(c.get("name", "")).strip(),
            "phone": str(c.get("phone", "")).strip(),
        }
        for c in (trusted_contacts or [])
        if str(c.get("name", "")).strip() or str(c.get("phone", "")).strip()
    ]

    lines = [
        "SAFESNAP FAMILY CYBER SAFETY CARD",
        "=================================",
        "",
        "5 RULES TO CHECK BEFORE ACTING:",
        *[f"{idx}. {rule}" for idx, rule in enumerate(GOLDEN_RULES, start=1)],
        "",
        "OFFICIAL REPORTING & HELP:",
        *[f"- {item['label']}: {item['value']}" for item in EMERGENCY_CONTACTS],
    ]

    if contacts:
        lines.extend(["", "CALL A TRUSTED FAMILY MEMBER FIRST:"])
        for person in contacts:
            lines.append(f"- {person['name'] or 'Family Contact'}: {person['phone'] or 'Number not set'}")

    return {
        "title": "SafeSnap Family Cyber Safety Card",
        "golden_rules": list(GOLDEN_RULES),
        "emergency_contacts": list(EMERGENCY_CONTACTS),
        "trusted_contacts": contacts,
        "plain_text": "\n".join(lines),
    }
