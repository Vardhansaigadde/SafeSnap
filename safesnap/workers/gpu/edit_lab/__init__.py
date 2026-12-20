"""Edit Lab runner for testing open-source edits with compliant policy gate."""

from .editor import (
    EditConfig,
    EditRestrictedError,
    check_edit_policy,
    create_background_mask,
    edit,
)

__all__ = [
    "EditConfig",
    "EditRestrictedError",
    "check_edit_policy",
    "create_background_mask",
    "edit",
]
