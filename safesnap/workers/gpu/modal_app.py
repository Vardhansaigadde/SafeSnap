
"""Modal deployment for SafeSnap GPU protection and Edit Lab evaluation."""

from __future__ import annotations

import base64
import tempfile
from pathlib import Path

import modal

app = modal.App("safesnap-gpu-worker")

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install(
        "torch>=2.1.0",
        "torchvision>=0.16.0",
        "diffusers>=0.27.0",
        "transformers>=4.38.0",
        "accelerate>=0.27.0",
        "pillow>=10.0.0",
        "numpy>=1.24.0",
        "pyyaml>=6.0",
        "scikit-image>=0.22.0",
        "lpips>=0.1.4",
        "open-clip-torch>=2.24.0",
    )
    .add_local_python_source("workers", "packages")
)


def protect_bytes_local(image_bytes: bytes, encoder_fn=None) -> bytes:
    """Protect raw image bytes and return protected PNG bytes, deleting temp files."""
    from workers.gpu.protect import protect

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp = Path(tmp_dir)
        orig_path = tmp / "input.png"
        orig_path.write_bytes(image_bytes)
        protected_path = Path(
            protect(orig_path, output_path=tmp / "protected.png", encoder_fn=encoder_fn)
        )
        return protected_path.read_bytes()


def run_protection_and_eval(
    image_bytes: bytes,
    prompt: str = "change the background to a beach",
    seed: int = 42,
) -> dict:
    """Run protection + evaluation on raw image bytes and clean up temp files."""
    from packages.photo.evaluation import evaluate
    from workers.gpu.edit_lab import edit
    from workers.gpu.protect import protect

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp = Path(tmp_dir)
        orig_path = tmp / "input.png"
        orig_path.write_bytes(image_bytes)

        protected_path = Path(protect(orig_path, output_path=tmp / "protected.png"))
        eval_result = evaluate(
            original=orig_path,
            protected=protected_path,
            edit_fn=lambda img_p, p, s, out_p: edit(img_p, p, seed=s, output_path=out_p),
            prompt=prompt,
            seed=seed,
            work_dir=tmp / "eval",
        )
        protected_b64 = base64.b64encode(protected_path.read_bytes()).decode("ascii")

    return {
        "protected_image_b64": protected_b64,
        "invisibility": eval_result["invisibility"],
        "tests": eval_result["tests"],
        "grade": eval_result["grade"],
    }


@app.function(image=image, gpu="T4", timeout=300)
def protect_bytes(image_bytes: bytes) -> bytes:
    """Modal GPU entrypoint callable by Member B: bytes in -> PNG bytes out.

    Modal reads MODAL_TOKEN_ID and MODAL_TOKEN_SECRET from environment variables.
    """
    return protect_bytes_local(image_bytes)


@app.function(image=image, gpu="T4", timeout=600)
def protect_and_evaluate(
    image_bytes: bytes,
    prompt: str = "change the background to a beach",
    seed: int = 42,
) -> dict:
    """Modal GPU entrypoint for SafeSnap protection and Edit Lab evaluation."""
    return run_protection_and_eval(image_bytes=image_bytes, prompt=prompt, seed=seed)


@app.function(image=image, gpu="T4", timeout=600)
def edit_bytes(
    image_bytes: bytes,
    prompt: str = "change the background to a beach",
    seed: int = 42,
) -> dict:
    """Modal GPU entrypoint for editing an unprotected image."""
    from workers.gpu.edit_lab import edit

    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp = Path(tmp_dir)
        in_path = tmp / "input.png"
        out_path = tmp / "edited.png"
        in_path.write_bytes(image_bytes)
        edit(in_path, prompt=prompt, seed=seed, output_path=out_path)
        edited_b64 = base64.b64encode(out_path.read_bytes()).decode("ascii")
    return {"edited_image_b64": edited_b64}


@app.function(image=image, gpu="T4", timeout=600)
@modal.fastapi_endpoint(method="POST")
async def protect_http(request) -> dict:
    """HTTP endpoint compatible with apps/api WorkerClient (protect and edit actions)."""
    form = await request.form()
    upload = form.get("file")
    if upload is None:
        return {"error": "missing_file", "message": "Multipart field 'file' is required."}
    image_bytes = await upload.read()
    action = str(form.get("action") or "protect").strip().lower()
    prompt = str(form.get("prompt") or "change the background to a beach")
    if action == "edit":
        from workers.gpu.edit_lab import edit

        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp = Path(tmp_dir)
            in_path = tmp / "input.png"
            out_path = tmp / "edited.png"
            in_path.write_bytes(image_bytes)
            edit(in_path, prompt=prompt, seed=42, output_path=out_path)
            edited_b64 = base64.b64encode(out_path.read_bytes()).decode("ascii")
        return {"edited_image_b64": edited_b64}
    return run_protection_and_eval(image_bytes=image_bytes, prompt=prompt, seed=42)


@app.local_entrypoint()
def main(image_path: str, prompt: str = "change the background to a beach", seed: int = 42) -> None:
    """CLI helper: `modal run workers/gpu/modal_app.py --image-path sample.png`."""
    raw_bytes = Path(image_path).read_bytes()
    result = protect_and_evaluate.remote(raw_bytes, prompt=prompt, seed=seed)
    out_path = Path(image_path).with_name(f"{Path(image_path).stem}_protected.png")
    out_path.write_bytes(base64.b64decode(result["protected_image_b64"]))
    print(f"Saved protected image to {out_path}")
    print(f"Grade: {result['grade']} | Invisibility: {result['invisibility']}")
    for test in result["tests"]:
        print(f"  - {test['condition']}: {test['result']} (ssim={test['edit_diff_ssim']})")
