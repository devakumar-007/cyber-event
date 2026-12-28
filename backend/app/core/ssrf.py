"""SSRF protection utilities for inspecting user-supplied URLs safely.

Important: The backend NEVER visits user-submitted URLs directly. These checks
guard against internal/private/reserved network targets and unsafe schemes.
"""

import ipaddress
from urllib.parse import urlparse

BLOCKED_HOSTNAMES = frozenset(
    {
        "localhost",
        "localhost.localdomain",
        "metadata.google.internal",
        "metadata.goog",
        "169.254.169.254",
    }
)


def inspect_ssrf_risk(raw_url: str) -> list[str]:
    """Return security warnings if a URL targets unsafe schemes or internal networks."""
    warnings: list[str] = []
    parsed = urlparse(raw_url.strip())
    scheme = (parsed.scheme or "").lower()

    if scheme not in {"http", "https"}:
        warnings.append(
            f"Unsafe or non-web URL scheme '{scheme or 'none'}://' detected. Only http/https are allowed."
        )
        return warnings

    host = (parsed.hostname or "").lower().rstrip(".")
    if not host:
        warnings.append("URL does not contain a valid hostname.")
        return warnings

    if host in BLOCKED_HOSTNAMES or host.endswith(".local") or host.endswith(".internal"):
        warnings.append(
            f"Blocked internal/metadata hostname '{host}' (SSRF protection active)."
        )
        return warnings

    try:
        ip_obj = ipaddress.ip_address(host)
        if ip_obj.is_private:
            warnings.append("URL points to a private/internal IP address (RFC1918/local).")
        if ip_obj.is_loopback:
            warnings.append("URL points to a loopback address (localhost/127.0.0.1/::1).")
        if ip_obj.is_link_local:
            warnings.append("URL points to a link-local address (e.g., cloud metadata range).")
        if ip_obj.is_reserved or ip_obj.is_multicast:
            warnings.append("URL points to a reserved or multicast IP range.")
    except ValueError:
        pass

    return warnings
