"""Automated unit & integration tests for the Link Checker risk assessment system.

Covers all 15 required scenarios using mocked external API responses — never touches
live malicious sites or real network endpoints.
"""

from datetime import datetime, timezone
from pathlib import Path
import sys
import unittest
from unittest.mock import MagicMock, patch

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient
import httpx
from sqlalchemy import create_engine
from sqlalchemy.dialects.mysql import INTEGER as MYSQL_INT, TINYINT as MYSQL_TINYINT
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool


@compiles(MYSQL_TINYINT, "sqlite")
def _compile_mysql_tinyint_sqlite(_element, _compiler, **_kw):
    return "INTEGER"


@compiles(MYSQL_INT, "sqlite")
def _compile_mysql_int_sqlite(_element, _compiler, **_kw):
    return "INTEGER"

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.main import app
from app.models.enhancements import ScanActivityLog
from app.models.url_analysis import UrlAnalysis
from app.models.user import User
from app.services import safe_browsing
from app.services.risk_assessment import (
    HeuristicIndicator,
    ThreatIntelFinding,
    assess_url_risk,
    classify_score_band,
    deduplicate_indicators,
)
from app.services.url_analyzer import collect_heuristic_indicators, validate_and_normalize_url


def _mock_httpx_response(status_code: int = 200, json_data: object = None, exc: Exception | None = None):
    mock_client = MagicMock()
    if exc is not None:
        mock_client.__enter__.return_value.get.side_effect = exc
    else:
        resp = MagicMock(status_code=status_code)
        resp.json.return_value = json_data
        mock_client.__enter__.return_value.get.return_value = resp
    return mock_client


class LinkCheckerUnitAndIntegrationTests(unittest.TestCase):
    def setUp(self) -> None:
        safe_browsing.clear_cache()
        limiter._hits.clear()
        self.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(
            self.engine,
            tables=[User.__table__, UrlAnalysis.__table__, ScanActivityLog.__table__],
        )
        self.Session = sessionmaker(bind=self.engine, autocommit=False, autoflush=False)
        self.db = self.Session()
        self.user = User(
            id=1,
            full_name="Test Analyst",
            email="analyst@example.com",
            password_hash="hashed",
            role="user",
        )
        self.db.add(self.user)
        self.db.commit()

        app.dependency_overrides[get_db] = lambda: self.db
        app.dependency_overrides[get_current_user] = lambda: self.user
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()
        self.db.close()
        self.engine.dispose()

    def _run_api_scan(self, url: str, status_code: int = 200, json_data: object = None, exc: Exception | None = None):
        mock_client = _mock_httpx_response(status_code=status_code, json_data=json_data, exc=exc)
        with patch.object(settings, "GOOGLE_SAFE_BROWSING_API_KEY", "unit-test-key"), patch.object(
            httpx, "Client", return_value=mock_client
        ):
            return self.client.post("/api/url-analysis", json={"url": url})

    # 1. Trusted domain with no threat match (NOT 0/100!)
    def test_01_trusted_domain_clean_lookup(self) -> None:
        r = self._run_api_scan("https://example.com", json_data={"cacheDuration": "300s"})
        self.assertEqual(r.status_code, 201)
        body = r.json()
        self.assertEqual(body["assessment_status"], "no_known_threat")
        self.assertEqual(body["risk_level"], "low")
        self.assertGreater(body["risk_score"], 0)
        self.assertLessEqual(body["risk_score"], 19)
        self.assertNotIn("guaranteed safe", body["status_label"].lower())

    # 2. Confirmed phishing match varies with corroborating evidence (not hardcoded 92)
    def test_02_confirmed_phishing_granular_scoring(self) -> None:
        clean_phish = "https://phish-clean.example/page"
        noisy_phish = "http://paypal-secure-login-verify.xyz/update-account/kyc"

        r1 = self._run_api_scan(
            clean_phish,
            json_data={
                "threats": [{"url": "phish-clean.example/page", "threatTypes": ["SOCIAL_ENGINEERING"]}],
                "cacheDuration": "300s",
            },
        )
        r2 = self._run_api_scan(
            noisy_phish,
            json_data={
                "threats": [{"url": "paypal-secure-login-verify.xyz/update-account/kyc", "threatTypes": ["SOCIAL_ENGINEERING"]}],
                "cacheDuration": "300s",
            },
        )
        b1, b2 = r1.json(), r2.json()
        self.assertEqual(b1["assessment_status"], "confirmed_threat")
        self.assertEqual(b2["assessment_status"], "confirmed_threat")
        self.assertGreaterEqual(b1["risk_score"], 70)
        self.assertGreater(b2["risk_score"], b1["risk_score"])
        self.assertNotEqual(b1["risk_score"], 92)

    # 3. Confirmed malware match
    def test_03_confirmed_malware_match(self) -> None:
        r = self._run_api_scan(
            "http://malware-demo.example/dropper.exe",
            json_data={
                "threats": [
                    {
                        "url": "malware-demo.example/dropper.exe",
                        "threatTypes": ["MALWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
                    }
                ],
                "cacheDuration": "300s",
            },
        )
        body = r.json()
        self.assertEqual(body["assessment_status"], "confirmed_threat")
        self.assertEqual(body["risk_level"], "critical")
        self.assertGreaterEqual(body["risk_score"], 80)
        self.assertIn("Malware", body["threat_labels"])

    # 4. Single weak heuristic indicator is NOT confirmed malicious
    def test_04_single_weak_heuristic_indicator(self) -> None:
        r = self._run_api_scan("http://example.com", json_data={"cacheDuration": "300s"})
        body = r.json()
        self.assertEqual(body["assessment_status"], "no_known_threat")
        self.assertEqual(body["risk_level"], "moderate")
        self.assertGreaterEqual(body["risk_score"], 20)
        self.assertLessEqual(body["risk_score"], 39)

    # 5. Multiple independent suspicious indicators (no intel match)
    def test_05_multiple_suspicious_indicators(self) -> None:
        url = "http://hdfc-verify-login.secure-account.tk/kyc/update?redirect=http://evil.example"
        r = self._run_api_scan(url, json_data={"cacheDuration": "300s"})
        body = r.json()
        self.assertEqual(body["assessment_status"], "suspicious")
        self.assertGreaterEqual(body["risk_score"], 40)
        self.assertLessEqual(body["risk_score"], 74)  # Capped below Critical (80+)

    # 6. Malformed URL rejected
    def test_06_malformed_url(self) -> None:
        r = self._run_api_scan("not a valid url")
        self.assertEqual(r.status_code, 422)

    # 7. Unsupported URL scheme rejected
    def test_07_unsupported_scheme(self) -> None:
        for bad in ("javascript:alert(1)", "ftp://files.example.com", "data:text/html,hi"):
            r = self._run_api_scan(bad)
            self.assertEqual(r.status_code, 422, bad)

    # 8. API timeout -> scan_failed with risk_score=None
    def test_08_api_timeout(self) -> None:
        r = self._run_api_scan("https://timeout-test.example", exc=httpx.TimeoutException("timeout"))
        body = r.json()
        self.assertEqual(body["assessment_status"], "scan_failed")
        self.assertEqual(body["risk_level"], "unavailable")
        self.assertIsNone(body["risk_score"])

    # 9. API auth failure (403) -> scan_failed, no key leak
    def test_09_api_auth_failure(self) -> None:
        r = self._run_api_scan("https://auth-fail.example", status_code=403)
        body = r.json()
        self.assertEqual(body["assessment_status"], "scan_failed")
        self.assertIsNone(body["risk_score"])
        self.assertNotIn("unit-test-key", str(body))

    # 10. API rate-limit (429) -> scan_failed
    def test_10_api_rate_limit(self) -> None:
        r = self._run_api_scan("https://ratelimit.example", status_code=429)
        body = r.json()
        self.assertEqual(body["assessment_status"], "scan_failed")
        self.assertIsNone(body["risk_score"])

    # 11. Empty threat-intel response -> no_known_threat (never guaranteed safe)
    def test_11_empty_threat_intel_response(self) -> None:
        r = self._run_api_scan("https://empty-resp.example", json_data={})
        body = r.json()
        self.assertEqual(body["assessment_status"], "no_known_threat")
        self.assertEqual(body["threat_intel_status"], "no_threat_found")
        self.assertGreater(body["risk_score"], 0)

    # 12. Conflicting threat-intel (clean) vs strong heuristic flags
    def test_12_conflicting_intel_and_heuristics(self) -> None:
        url = "http://203.0.113.10/login/paypal-verify.apk"
        indicators = collect_heuristic_indicators(validate_and_normalize_url(url))
        res = assess_url_risk(ThreatIntelFinding(status="no_threat_found"), indicators)
        self.assertEqual(res.assessment_status, "suspicious")
        self.assertLessEqual(res.risk_score, 74)
        self.assertEqual(res.confidence, "moderate")

    # 13. Failed lookup combined with suspicious heuristic findings
    def test_13_failed_lookup_with_suspicious_heuristics(self) -> None:
        url = "http://paypal-login-verify.tk/account/otp-update.apk"
        r = self._run_api_scan(url, status_code=503)
        body = r.json()
        self.assertEqual(body["assessment_status"], "scan_failed")
        self.assertIsNone(body["risk_score"])
        self.assertGreaterEqual(body["heuristic_score"], 40)
        self.assertEqual(body["confidence"], "low")

    # 14. Repeated request for the same normalized URL deduplicates history
    def test_14_repeated_url_deduplicated(self) -> None:
        r1 = self._run_api_scan("https://Example.COM:443/", json_data={"cacheDuration": "300s"})
        r2 = self._run_api_scan("https://example.com", json_data={"cacheDuration": "300s"})
        self.assertEqual(r1.json()["id"], r2.json()["id"])
        self.assertFalse(r1.json()["deduplicated"])
        self.assertTrue(r2.json()["deduplicated"])
        count = self.db.query(UrlAnalysis).count()
        self.assertEqual(count, 1)

    # 15. Recent history pagination & null risk_score consistency
    def test_15_history_pagination_and_consistency(self) -> None:
        self._run_api_scan("https://one.example", json_data={"cacheDuration": "300s"})
        self._run_api_scan("https://two.example", status_code=500)
        self._run_api_scan("https://three.example", json_data={"cacheDuration": "300s"})

        p1 = self.client.get("/api/url-analysis/history?page=1&page_size=2").json()
        p2 = self.client.get("/api/url-analysis/history?page=2&page_size=2").json()
        self.assertEqual(p1["total"], 3)
        self.assertEqual(p1["total_pages"], 2)
        self.assertEqual(len(p1["items"]), 2)
        self.assertEqual(len(p2["items"]), 1)

        failed_item = next(i for i in p1["items"] + p2["items"] if "two.example" in i["submitted_url"])
        self.assertEqual(failed_item["assessment_status"], "scan_failed")
        self.assertIsNone(failed_item["risk_score"])

    # Bonus: Deduplication & per-group capping
    def test_indicator_deduplication_and_band_mapping(self) -> None:
        inds = [
            HeuristicIndicator("dup", "host_anomaly", "A", "d", 20, "medium"),
            HeuristicIndicator("dup", "host_anomaly", "A", "d", 20, "medium"),
            HeuristicIndicator("other_host", "host_anomaly", "B", "d", 25, "high"),
        ]
        unique, score = deduplicate_indicators(inds)
        self.assertEqual(len(unique), 2)
        self.assertEqual(score, 30)  # capped at host_anomaly=30
        self.assertEqual(classify_score_band(15)[0], "low")
        self.assertEqual(classify_score_band(25)[0], "moderate")
        self.assertEqual(classify_score_band(45)[0], "medium")
        self.assertEqual(classify_score_band(65)[0], "high")
        self.assertEqual(classify_score_band(85)[0], "critical")
        self.assertEqual(classify_score_band(None)[0], "unavailable")


if __name__ == "__main__":
    unittest.main(verbosity=2)
