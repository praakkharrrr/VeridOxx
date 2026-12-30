"""Private storage abstraction (local private filesystem for dev, S3-compatible ready)."""

from pathlib import Path
import shutil

from ..config import settings


def _safe_resolve(key: str) -> Path:
    base = settings.local_storage_dir.resolve()
    target = (base / key).resolve()
    if not str(target).startswith(str(base)):
        raise ValueError("Invalid storage key path traversal attempt.")
    return target


def put_bytes(key: str, data: bytes) -> str:
    target = _safe_resolve(key)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return key


def get_bytes(key: str) -> bytes | None:
    target = _safe_resolve(key)
    if not target.exists():
        return None
    return target.read_bytes()


def get_path(key: str) -> Path | None:
    target = _safe_resolve(key)
    return target if target.exists() else None


def delete_key(key: str) -> None:
    target = _safe_resolve(key)
    if target.exists():
        target.unlink()


def delete_prefix(prefix: str) -> None:
    target = _safe_resolve(prefix)
    if target.exists() and target.is_dir():
        shutil.rmtree(target)
