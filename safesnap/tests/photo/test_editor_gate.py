"""Unit tests for Member A's compliant-editor gate (EDIT_RESTRICTED) and post-embed check."""
from __future__ import annotations

from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import warnings

import numpy as np
from PIL import Image
import pytest

from packages.photo.provenance.manifest_embed import embed_manifest
from packages.photo.provenance.policy import create_policy, derive_watermark_id
from packages.photo.provenance.registry import PolicyRegistry
from packages.photo.provenance.signing import PolicySigner
from packages.photo.provenance.watermark_id import embed_watermark_id
from packages.photo.sourcefinder.phash import compute_phash_hex
from workers.gpu.edit_lab import EditRestrictedError, check_edit_policy, edit


def _sample_image(path: Path) -> Path:
    rng = np.random.default_rng(19)
    arr = rng.integers(40, 215, size=(512, 512, 3), dtype=np.uint8)
    Image.fromarray(arr, mode="RGB").save(path, format="PNG")
    return path


def _make_protected_and_stripped(tmp_path: Path):
    orig = _sample_image(tmp_path / "orig.png")
    wm_path = tmp_path / "wm.png"
    prot_path = tmp_path / "protected.png"
    stripped_path = tmp_path / "stripped.png"

    policy_id = "pol_gate_01"
    wm_id = derive_watermark_id(policy_id)
    embed_watermark_id(orig, wm_id, output_path=wm_path)

    signer = PolicySigner()
    registry = PolicyRegistry(tmp_path / "gate_reg.db")
    fp = compute_phash_hex(wm_path)
    pol = create_policy(fingerprint=fp, key_id=signer.key_id, policy_id=policy_id, ai_editing="notAllowed")
    bundle = signer.sign(pol.to_dict())
    registry.register(bundle.payload, bundle.signature, wm_id, signer.public_key_pem)
    embed_manifest(wm_path, bundle.to_dict(), output_path=prot_path)

    with Image.open(prot_path) as img:
        Image.fromarray(np.asarray(img.convert("RGB"))).save(stripped_path, format="PNG")

    return orig, prot_path, stripped_path, signer, registry


def test_edit_lab_refuses_valid_and_recovered_protected_images(tmp_path: Path, monkeypatch) -> None:
    orig, prot_path, stripped_path, signer, registry = _make_protected_and_stripped(tmp_path)

    # Protected with manifest (valid) -> EDIT_RESTRICTED
    with pytest.raises(EditRestrictedError) as exc_info:
        edit(
            prot_path,
            prompt="change the background to a beach",
            registry=registry,
            public_keys=[signer.public_key],
            pipeline=object(),
        )
    assert exc_info.value.error == "EDIT_RESTRICTED"
    assert exc_info.value.policy_id == "pol_gate_01"
    assert exc_info.value.to_dict()["error"] == "EDIT_RESTRICTED"

    # Stripped metadata recovered via watermark (recovered) -> EDIT_RESTRICTED
    with pytest.raises(EditRestrictedError) as exc_rec:
        edit(
            stripped_path,
            prompt="change the background to a beach",
            registry=registry,
            public_keys=[signer.public_key],
            pipeline=object(),
        )
    assert exc_rec.value.error == "EDIT_RESTRICTED"
    assert exc_rec.value.policy_id == "pol_gate_01"

    # Probable match -> emits UserWarning and allows check_edit_policy to return
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        probable_res = check_edit_policy(
            orig,
            verifier_fn=lambda _: {
                "status": "probable",
                "method": "fingerprint",
                "confidence": 0.86,
                "policy_id": "pol_gate_01",
                "policy": {"policy": {"ai_editing": "notAllowed"}},
            },
        )
    assert any(issubclass(w.category, UserWarning) for w in caught)
    assert "warning" in probable_res

    # Unprotected image -> edit proceeds cleanly using mock pipeline (stub torch if absent)
    if "torch" not in sys.modules:
        fake_torch = ModuleType("torch")
        fake_torch.cuda = SimpleNamespace(is_available=lambda: False)
        fake_torch.Generator = lambda device="cpu": SimpleNamespace(manual_seed=lambda s: f"gen-{s}")
        monkeypatch.setitem(sys.modules, "torch", fake_torch)

    class _MockPipe:
        def __call__(self, prompt, image, mask_image, num_inference_steps, guidance_scale, generator):
            return SimpleNamespace(images=[Image.new("RGB", image.size, (120, 180, 220))])

    out_edited = edit(
        orig,
        prompt="change the background to a beach",
        seed=42,
        output_path=tmp_path / "unprotected_edited.png",
        pipeline=_MockPipe(),
        registry=registry,
    )
    assert Path(out_edited).is_file()
    registry.close()
