"""Security primitives: password hashing, opaque tokens, CSRF, signed URLs, rate limiter."""

import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Tuple

from .config import settings

SCRYPT_N = 16384
SCRYPT_R = 8
SCRYPT_P = 1


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
    ).hex()
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${salt}${derived}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, n_s, r_s, p_s, salt, expected = stored_hash.split("$", 5)
        if scheme != "scrypt":
            return False
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt.encode("utf-8"),
            n=int(n_s),
            r=int(r_s),
            p=int(p_s),
        ).hex()
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


def generate_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def sign_download_token(resource_key: str, expires_at: int) -> str:
    msg = f"{resource_key}:{expires_at}".encode("utf-8")
    return hmac.new(settings.app_secret_key.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def make_signed_download_params(resource_key: str, ttl_seconds: int | None = None) -> Tuple[int, str]:
    ttl = ttl_seconds or settings.signed_url_ttl_seconds
    expires_at = int(time.time()) + ttl
    sig = sign_download_token(resource_key, expires_at)
    return expires_at, sig


def verify_signed_download(resource_key: str, expires_at: int, sig: str) -> bool:
    if expires_at < int(time.time()):
        return False
    expected = sign_download_token(resource_key, expires_at)
    return hmac.compare_digest(expected, sig)


_CERT_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def generate_certificate_id(year: int = 2026) -> str:
    chars = "".join(secrets.choice(_CERT_ALPHABET) for _ in range(8))
    return f"OLF-{year}-{chars}"


class InMemoryRateLimiter:
    """Thread-safe sliding window rate limiter (use Redis in multi-node production)."""

    def __init__(self, max_requests: int = 180, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            dq = self._hits[key]
            while dq and dq[0] < cutoff:
                dq.popleft()
            if len(dq) >= self.max_requests:
                return False
            dq.append(now)
            return True


rate_limiter = InMemoryRateLimiter(max_requests=settings.rate_limit_rpm, window_seconds=60)
