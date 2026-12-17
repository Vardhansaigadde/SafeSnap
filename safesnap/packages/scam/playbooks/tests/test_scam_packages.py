"""Unit tests for packages.scam.playbooks and packages.scam.family_card."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

SAFESNAP_ROOT = Path(__file__).resolve().parents[4]
if str(SAFESNAP_ROOT) not in sys.path:
    sys.path.insert(0, str(SAFESNAP_ROOT))

from packages.scam.family_card import build_family_card  # noqa: E402
from packages.scam.playbooks import PlaybookLoadError, load_playbook, load_playbooks  # noqa: E402


def test_load_playbooks_loads_required_yaml_files():
    playbooks = load_playbooks()
    ids = {pb["id"] for pb in playbooks}
    assert {"digital_arrest", "job", "blackmail", "kyc", "upi_qr"} <= ids


def test_load_playbook_rejects_missing_required_keys(tmp_path: Path):
    bad_file = tmp_path / "broken.yaml"
    bad_file.write_text("id: broken\ntitle: Incomplete\n", encoding="utf-8")

    with pytest.raises(PlaybookLoadError, match="missing"):
        load_playbook(bad_file)


def test_build_family_card_includes_rules_contacts_and_trusted_people():
    card = build_family_card(trusted_contacts=[{"name": "Sister", "phone": "+91-90000-00000"}])
    assert len(card["golden_rules"]) == 5
    assert any(c["value"] == "1930" for c in card["emergency_contacts"])
    assert "cybercrime.gov.in" in card["plain_text"]
    assert "sancharsaathi.gov.in/sfc" in card["plain_text"]
    assert "Sister" in card["plain_text"]
