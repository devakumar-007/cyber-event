"""Lightweight in-memory sliding-window rate limiter for FastAPI endpoints."""

from collections import defaultdict, deque
import threading
import time

from fastapi import HTTPException, Request, status


class SlidingWindowRateLimiter:
    """Thread-safe per-key sliding-window rate limiter."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            dq = self._hits[key]
            while dq and dq[0] <= cutoff:
                dq.popleft()
            if len(dq) >= limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        f"Rate limit exceeded ({limit} requests per {window_seconds}s). "
                        "Please wait before trying again."
                    ),
                )
            dq.append(now)


limiter = SlidingWindowRateLimiter()


def rate_limit(scope: str, limit: int = 20, window_seconds: int = 60):
    """Create a FastAPI dependency enforcing a per-IP/scope sliding window."""

    def _dependency(request: Request) -> None:
        client_host = request.client.host if request.client else "unknown"
        limiter.check(f"{scope}:{client_host}", limit=limit, window_seconds=window_seconds)

    return _dependency
