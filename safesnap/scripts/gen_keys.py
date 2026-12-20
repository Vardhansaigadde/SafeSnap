"""Generate an Ed25519 keypair for SafeSnap policy signing (saved outside git)."""
from __future__ import annotations

import argparse
from pathlib import Path
import sys

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey


def generate_keypair(output_dir: Path, prefix: str = "safesnap_policy") -> tuple[Path, Path]:
    """Generate Ed25519 private and public PEM files in ``output_dir``."""
    output_dir.mkdir(parents=True, exist_ok=True)
    priv_path = output_dir / f"{prefix}_private.pem"
    pub_path = output_dir / f"{prefix}_public.pem"

    private_key = Ed25519PrivateKey.generate()
    public_key = private_key.public_key()

    priv_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    pub_pem = public_key.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )

    priv_path.write_bytes(priv_pem)
    pub_path.write_bytes(pub_pem)
    return priv_path, pub_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate Ed25519 policy keys for SafeSnap.")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path("keys"),
        help="Gitignored directory where PEM files will be written (default: ./keys).",
    )
    parser.add_argument("--prefix", default="safesnap_policy", help="Key filename prefix.")
    args = parser.parse_args()

    priv_path, pub_path = generate_keypair(args.out_dir, prefix=args.prefix)
    print(f"Generated private key: {priv_path}")
    print(f"Generated public key:  {pub_path}")
    print("\nAdd these paths to your local .env (never commit .pem files):")
    print(f"SAFESNAP_POLICY_PRIVATE_KEY_PATH={priv_path.resolve()}")
    print(f"SAFESNAP_POLICY_PUBLIC_KEY_PATH={pub_path.resolve()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
