"""Load and validate Scam playbooks from YAML."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import yaml

PLAYBOOKS_DIR = Path(__file__).resolve().parent
REQUIRED_KEYS = ("id", "title", "category", "severity", "signals", "do_this_now")


class PlaybookLoadError(ValueError):
    """Raised when a playbook YAML file is missing required fields."""


def load_playbook(path: str | Path) -> dict[str, Any]:
    """Load a single YAML playbook file and validate its required schema."""
    playbook_path = Path(path)
    data = yaml.safe_load(playbook_path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise PlaybookLoadError(f"Playbook {playbook_path.name} must be a YAML mapping.")

    for key in REQUIRED_KEYS:
        if not data.get(key):
            raise PlaybookLoadError(f"Playbook {playbook_path.name} is missing '{key}'.")

    return data


def load_playbooks(directory: str | Path | None = None) -> list[dict[str, Any]]:
    """Load all ``*.yaml`` playbooks from ``directory`` sorted by filename."""
    target_dir = Path(directory) if directory is not None else PLAYBOOKS_DIR
    playbooks = [load_playbook(path) for path in sorted(target_dir.glob("*.yaml"))]
    if not playbooks:
        raise PlaybookLoadError(f"No YAML playbooks found in {target_dir}.")
    return playbooks
