import pytest
from app.models.schema import (
    Category,
    ChaosResilienceReport,
    ConsentComplianceStatus,
    DASTVerificationReport,
    DatabaseLeakReport,
    EthicalSecurityReport,
    Finding,
    JSHeapMetric,
    LocalizationAuditReport,
    MemoryLeakReport,
    MultiViewportReport,
    PerformanceMetrics,
    PersonaAuditReport,
    RCACategory,
    RateLimitResilienceReport,
    RateLimitStatus,
    SEOStructuredDataReport,
    SectorType,
    SessionReplayReport,
    Severity,
    ThirdPartySecurityReport,
    TLSCryptoReport,
    UserPersona,
    WAFResilienceReport,
)
from app.services.scorer import (
    SEVERITY_PENALTIES,
    calculate_category_score,
    compute_composite_scores,
    deduplicate_findings,
)


def test_perfect_score_when_no_findings():
    score = calculate_category_score([], Category.SECURITY)
    assert score == 100


def test_score_deductions_by_severity():
    findings = [
        Finding(id="F1", category=Category.SECURITY, severity=Severity.CRITICAL, title="T", description="", remediation=""),
        Finding(id="F2", category=Category.SECURITY, severity=Severity.HIGH, title="T", description="", remediation=""),
        Finding(id="F3", category=Category.SECURITY, severity=Severity.MEDIUM, title="T", description="", remediation=""),
        Finding(id="F4", category=Category.SECURITY, severity=Severity.LOW, title="T", description="", remediation=""),
        Finding(id="F5", category=Category.SECURITY, severity=Severity.INFO, title="T", description="", remediation=""),
    ]
    score = calculate_category_score(findings, Category.SECURITY)
    assert score == 30


def test_score_bounded_at_zero():
    findings = [
        Finding(id=f"F{i}", category=Category.SECURITY, severity=Severity.CRITICAL, title="T", description="", remediation="")
        for i in range(5)
    ]
    score = calculate_category_score(findings, Category.SECURITY)
    assert score == 0


def test_category_isolation_in_scoring():
    findings = [
        Finding(id="SEC1", category=Category.SECURITY, severity=Severity.CRITICAL, title="T", description="", remediation=""),
        Finding(id="UX1", category=Category.UX, severity=Severity.LOW, title="T", description="", remediation=""),
    ]
    sec_score = calculate_category_score(findings, Category.SECURITY)
    ux_score = calculate_category_score(findings, Category.UX)

    assert sec_score == 65  # 100 - 35
    assert ux_score == 95   # 100 - 5


def test_composite_realistic_ecommerce_does_not_drop_to_zero_or_fake_100():
    """Sites with solid WAF/DAST/TLS but missing headers & weak rate-limit must score realistically."""
    findings = [
        Finding(id="SEC_HSTS_MISSING", category=Category.SECURITY, severity=Severity.HIGH, title="HSTS", description="", remediation="", target_location="nginx.conf"),
        Finding(id="SEC_CSP_MISSING", category=Category.SECURITY, severity=Severity.HIGH, title="CSP", description="", remediation="", target_location="nginx.conf"),
        Finding(id="SEC_COOP_MISSING", category=Category.SECURITY, severity=Severity.LOW, title="COOP", description="", remediation="", target_location="nginx.conf"),
        Finding(id="SEC_INSECURE_COOKIE", category=Category.SECURITY, severity=Severity.MEDIUM, title="Cookie", description="", remediation="", target_location="Set-Cookie"),
    ]

    scores = compute_composite_scores(
        findings=findings,
        detected_sector=SectorType.ECOMMERCE,
        dast_report=DASTVerificationReport(dast_confidence_score=90, total_tests_executed=10, confirmed_vulnerabilities_count=0),
        tls_report=TLSCryptoReport(crypto_score=78, ssl_labs_grade="B"),
        waf_report=WAFResilienceReport(waf_detected=True, waf_vendor="Cloudflare", waf_protection_score=95, total_probes_executed=10, probes_blocked_by_waf=8, probes_handled_cleanly=2, unhandled_500_crashes=0, stack_trace_leaks=0),
        ethical_report=EthicalSecurityReport(target_url="https://shop.example.com", scan_timestamp="2026-12-03T09:50:00Z", waf_detected=True, executive_verdict="Shield verified", cyber_resilience_score=92, resilience_tier="FORTRESS", bot_shield_detected=True),
        third_party_report=ThirdPartySecurityReport(security_score=72, consent_status=ConsentComplianceStatus(has_consent_banner=True, gdpr_kvkk_compliant=True, detail="CMP active")),
        db_leak_report=DatabaseLeakReport(db_health_score=100),
        rate_limit_report=RateLimitResilienceReport(rate_limiting_detected=False, status=RateLimitStatus.NOT_ENFORCED, resilience_score=30, tested_endpoint="/login", total_burst_requests=15, http_429_received=False, retry_after_header_present=False),
        chaos_report=ChaosResilienceReport(chaos_resilience_score=95, total_experiments=4, resilient_experiments=4, degraded_experiments=0, crashed_experiments=0, white_screens_count=0),
        multi_viewport_report=MultiViewportReport(overall_responsive_score=86),
        perf_metrics=PerformanceMetrics(total_requests=10, concurrency=5, success_rate=100.0, avg_latency_ms=220, min_latency_ms=110, max_latency_ms=420, p50_latency_ms=210, p90_latency_ms=340, p95_latency_ms=390, p99_latency_ms=415, throughput_req_per_sec=18.0, sla_status="EXCELLENT"),
        session_replay=SessionReplayReport(session_id="s1", duration_seconds=12.0, ux_friction_score=88),
        persona_report=PersonaAuditReport(persona=UserPersona.SHOPPER, persona_title="Shopper", persona_icon="🛒", total_actions=8, satisfaction_score=84),
        l10n_report=LocalizationAuditReport(l10n_score=90, declared_lang="tr"),
        seo_report=SEOStructuredDataReport(seo_health_score=82),
        memory_report=MemoryLeakReport(
            memory_health_score=94,
            heap_metrics=JSHeapMetric(
                total_js_heap_size_mb=40.0,
                used_js_heap_size_mb=18.0,
                js_heap_size_limit_mb=512.0,
                heap_utilization_pct=45.0,
                heap_growth_delta_mb=0.8,
                growth_rate_status="HEALTHY",
            ),
        ),
    )

    assert 55 <= scores["security_score"] <= 85
    assert 70 <= scores["ux_score"] <= 95
    assert 55 <= scores["compliance_score"] <= 90
    # Rate limit is 30%, so resilience must NOT falsely show 100
    assert 65 <= scores["resilience_score"] < 90


def test_composite_hard_caps_for_critical_exploits_and_wsod():
    """Confirmed DAST exploits, plaintext HTTP, and WSOD must strictly cap scores."""
    http_findings = [
        Finding(id="SEC_NO_ENCRYPTION", category=Category.SECURITY, severity=Severity.CRITICAL, title="HTTP", description="", remediation=""),
    ]
    scores_http = compute_composite_scores(
        findings=http_findings,
        dast_report=DASTVerificationReport(dast_confidence_score=40, confirmed_vulnerabilities_count=1),
        chaos_report=ChaosResilienceReport(chaos_resilience_score=30, total_experiments=4, resilient_experiments=1, degraded_experiments=1, crashed_experiments=1, white_screens_count=1),
    )
    assert scores_http["security_score"] <= 25
    assert scores_http["resilience_score"] <= 40

    dast_only_scores = compute_composite_scores(
        findings=[],
        dast_report=DASTVerificationReport(dast_confidence_score=40, confirmed_vulnerabilities_count=1),
    )
    assert dast_only_scores["security_score"] <= 45


def test_deduplication_and_security_txt_credit():
    dup_findings = [
        Finding(id="SEC_CSP_MISSING", category=Category.SECURITY, severity=Severity.HIGH, title="CSP", description="", remediation="", target_location="nginx.conf"),
        Finding(id="SEC_CSP_MISSING", category=Category.SECURITY, severity=Severity.HIGH, title="CSP", description="", remediation="", target_location="nginx.conf"),
        Finding(id="SEC_SECURITY_TXT_VERIFIED", category=Category.SECURITY, severity=Severity.INFO, rca_category=RCACategory.EXPECTED_BEHAVIOR, compliance_standard="RFC 9116", title="security.txt", description="", remediation=""),
    ]
    deduped = deduplicate_findings(dup_findings)
    assert len(deduped) == 2

    with_txt = compute_composite_scores(findings=dup_findings)
    without_txt = compute_composite_scores(findings=dup_findings[:1])
    assert with_txt["compliance_score"] >= without_txt["compliance_score"]
