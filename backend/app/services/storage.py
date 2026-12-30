"""Private storage abstraction supporting local filesystem (dev) and S3/Cloudflare R2 (prod)."""

from pathlib import Path
import shutil
from functools import lru_cache

from ..config import settings


def _safe_resolve(key: str) -> Path:
    base = settings.local_storage_dir.resolve()
    target = (base / key).resolve()
    if not str(target).startswith(str(base)):
        raise ValueError("Invalid storage key path traversal attempt.")
    return target


def _use_s3() -> bool:
    return settings.storage_backend.lower() in ("s3", "r2") and bool(settings.s3_bucket)


@lru_cache(maxsize=1)
def _s3_client():
    import boto3  # optional production dependency (see requirements-prod.txt)
    import os

    kwargs: dict = {}
    if settings.s3_endpoint_url:
        kwargs["endpoint_url"] = settings.s3_endpoint_url
    if settings.s3_region:
        kwargs["region_name"] = settings.s3_region
    ak = os.getenv("S3_ACCESS_KEY_ID")
    sk = os.getenv("S3_SECRET_ACCESS_KEY")
    if ak and sk:
        kwargs["aws_access_key_id"] = ak
        kwargs["aws_secret_access_key"] = sk
    return boto3.client("s3", **kwargs)


def put_bytes(key: str, data: bytes) -> str:
    if _use_s3():
        _s3_client().put_object(Bucket=settings.s3_bucket, Key=key, Body=data)
        return key
    target = _safe_resolve(key)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return key


def get_bytes(key: str) -> bytes | None:
    if _use_s3():
        try:
            resp = _s3_client().get_object(Bucket=settings.s3_bucket, Key=key)
            return resp["Body"].read()
        except Exception:
            return None
    target = _safe_resolve(key)
    if not target.exists():
        return None
    return target.read_bytes()


def get_path(key: str) -> Path | None:
    if _use_s3():
        return None
    target = _safe_resolve(key)
    return target if target.exists() else None


def delete_key(key: str) -> None:
    if _use_s3():
        _s3_client().delete_object(Bucket=settings.s3_bucket, Key=key)
        return
    target = _safe_resolve(key)
    if target.exists():
        target.unlink()


def delete_prefix(prefix: str) -> None:
    if _use_s3():
        client = _s3_client()
        resp = client.list_objects_v2(Bucket=settings.s3_bucket, Prefix=prefix)
        objs = [{"Key": o["Key"]} for o in resp.get("Contents", [])]
        if objs:
            client.delete_objects(Bucket=settings.s3_bucket, Delete={"Objects": objs})
        return
    target = _safe_resolve(prefix)
    if target.exists() and target.is_dir():
        shutil.rmtree(target)
