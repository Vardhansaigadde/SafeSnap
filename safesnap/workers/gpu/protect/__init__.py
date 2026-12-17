"""Image protection module implementing PhotoGuard-style encoder attacks."""

from .protector import (
    ProtectConfig,
    load_thresholds,
    pgd_encoder_attack,
    protect,
    protect_with_metadata,
)

__all__ = [
    "ProtectConfig",
    "load_thresholds",
    "pgd_encoder_attack",
    "protect",
    "protect_with_metadata",
]
