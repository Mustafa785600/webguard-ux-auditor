"""
WebGuard 4-KPI Scoring Engine.

Combines deterministic severity penalties (backward-compatible) with a weighted
composite scoring model + hard vulnerability caps across all 22 audit engines.
"""

from typing import Dict, List, Optional
from app.models.schema import (
    APIContractDriftReport,
    Category,
    ChaosResilienceReport,
    DASTVerificationReport,
    DatabaseLeakReport,
    EthicalSecurityReport,
    Finding,
    LocalizationAuditReport,
    MemoryLeakReport,
    MultiViewportReport,
    PerformanceMetrics,
    PersonaAuditReport,
    RCACategory,
    RateLimitResilienceReport,
    SEOStructuredDataReport,
    SectorType,
    SessionReplayReport,
    Severity,
    ThirdPartySecurityReport,
    TLSCryptoReport,
    WAFResilienceReport,
)

SEVERITY_PENALTIES = {
    Severity.CRITICAL: 35,
    Severity.HIGH: 20,
    Severity.MEDIUM: 10,
    Severity.LOW: 5,
    Severity.INFO: 0,
}

_SEVERITY_RANK = {
    Severity.CRITICAL: 4,
    Severity.HIGH: 3,
    Severity.MEDIUM: 2,
    Severity.LOW: 1,
    Severity.INFO: 0,
}


def calculate_category_score(findings: List[Finding], category: Category) -> int:
    """Legacy linear severity-penalty calculator preserved for unit compatibility."""
    category_findings = [f for f in findings if f.category == category]
    total_penalty = sum(SEVERITY_PENALTIES.get(f.severity, 0) for f in category_findings)
    return max(0, 100 - total_penalty)


def deduplicate_findings(findings: List[Finding]) -> List[Finding]:
    """Keep the highest-severity instance per (finding.id, target_location) root cause."""
    deduped: Dict[tuple, Finding] = {}
    for f in findings:
        key = (f.id, (f.target_location or "").strip().lower())
        existing = deduped.get(key)
        if existing is None or _SEVERITY_RANK.get(f.severity, 0) > _SEVERITY_RANK.get(existing.severity, 0):
            deduped[key] = f
    return list(deduped.values())


def _clamp(val: float, low: int = 0, high: int = 100) -> int:
    return max(low, min(high, round(val)))


def _avg(values: List[float], fallback: float = 85.0) -> float:
    return sum(values) / len(values) if values else fallback


def _score_performance(perf: Optional[PerformanceMetrics]) -> float:
    if not perf:
        return 80.0
    score = 100.0
    if perf.sla_status == "BREACH":
        score -= 40.0
    elif perf.sla_status == "ACCEPTABLE":
        score -= 16.0

    if perf.p95_latency_ms > 2000:
        score -= 15.0
    elif perf.p95_latency_ms > 1000:
        score -= 8.0

    if perf.lcp_ms is not None:
        if perf.lcp_ms > 4000:
            score -= 18.0
        elif perf.lcp_ms > 2500:
            score -= 8.0

    if perf.success_rate < 95.0:
        score -= (100.0 - perf.success_rate) * 1.2

    return float(_clamp(score))


def compute_security_score(
    deduped_findings: List[Finding],
    dast_report: Optional[DASTVerificationReport] = None,
    tls_report: Optional[TLSCryptoReport] = None,
    waf_report: Optional[WAFResilienceReport] = None,
    ethical_report: Optional[EthicalSecurityReport] = None,
    third_party_report: Optional[ThirdPartySecurityReport] = None,
    db_leak_report: Optional[DatabaseLeakReport] = None,
    api_contract_report: Optional[APIContractDriftReport] = None,
) -> int:
    """Compute weighted composite Security Score with hard caps for confirmed exploits."""
    sec_findings = [f for f in deduped_findings if f.category == Category.SECURITY]
    finding_ids = {f.id for f in sec_findings}

    # 1. DAST Verification (30%)
    if dast_report is not None:
        dast_score = float(dast_report.dast_confidence_score)
    else:
        critical_exposures = sum(
            1 for f in sec_findings
            if f.id.startswith("SEC_EXPOSED_") and f.severity == Severity.CRITICAL
        )
        dast_score = float(_clamp(100 - critical_exposures * 35))

    # 2. Transport & Cryptography (20%)
    if tls_report is not None:
        tls_score = float(tls_report.crypto_score)
        if "SEC_NO_ENCRYPTION" in finding_ids:
            tls_score = min(tls_score, 15.0)
        elif "SEC_CERT_VERIFY_FAILED" in finding_ids or "SEC_CERT_EXPIRED" in finding_ids:
            tls_score = min(tls_score, 20.0)
        elif "SEC_HTTP_NO_REDIRECT" in finding_ids:
            tls_score = max(0.0, tls_score - 10.0)
    else:
        tls_score = 20.0 if "SEC_NO_ENCRYPTION" in finding_ids else 85.0

    # 3. WAF & Perimeter / Error Resilience (15%)
    edge_signals: List[float] = []
    if waf_report is not None:
        edge_signals.append(float(waf_report.waf_protection_score))
    if ethical_report is not None:
        edge_signals.append(float(ethical_report.cyber_resilience_score))
    edge_score = _avg(edge_signals, fallback=80.0)

    # 4. 3rd-Party Supply Chain & CSP (15%)
    supply_score = float(third_party_report.security_score) if third_party_report is not None else 80.0

    # 5. Database & API Security (10%)
    db_api_signals: List[float] = []
    if db_leak_report is not None:
        db_api_signals.append(float(db_leak_report.db_health_score))
    if api_contract_report is not None:
        shadow_penalty = api_contract_report.shadow_endpoints_count * 8
        db_api_signals.append(float(_clamp(api_contract_report.contract_compatibility_score - shadow_penalty)))
    db_api_score = _avg(db_api_signals, fallback=90.0)

    # 6. HTTP Header & Cookie Hygiene (10%) - bounded within its own 100-pt bucket
    hygiene_ids = {
        "SEC_HSTS_MISSING",
        "SEC_CSP_MISSING",
        "SEC_CLICKJACKING_RISK",
        "SEC_NOSNIFF_MISSING",
        "SEC_REFERRER_POLICY_MISSING",
        "SEC_INSECURE_REFERRER_POLICY",
        "SEC_PERMISSIONS_POLICY_MISSING",
        "SEC_COOP_MISSING",
        "SEC_SERVER_INFO_LEAK",
        "SEC_INSECURE_COOKIE",
        "SEC_ROBOTS_PATH_DISCLOSURE",
    }
    hygiene_penalty = 0
    for f in sec_findings:
        if f.id in hygiene_ids:
            if f.severity == Severity.HIGH:
                hygiene_penalty += 18
            elif f.severity == Severity.MEDIUM:
                hygiene_penalty += 12
            elif f.severity == Severity.LOW:
                hygiene_penalty += 6
    hygiene_score = float(_clamp(100 - hygiene_penalty))

    weighted = (
        dast_score * 0.30
        + tls_score * 0.20
        + edge_score * 0.15
        + supply_score * 0.15
        + db_api_score * 0.10
        + hygiene_score * 0.10
    )
    final_score = _clamp(weighted)

    # Hard Caps for critical verifiable exploits
    if "SEC_NO_ENCRYPTION" in finding_ids or "SEC_CERT_EXPIRED" in finding_ids or "SEC_CERT_VERIFY_FAILED" in finding_ids:
        final_score = min(final_score, 25)

    confirmed_dast = dast_report.confirmed_vulnerabilities_count if dast_report else 0
    critical_exposed = any(
        f.id in {"SEC_EXPOSED_ENV_FILE", "SEC_EXPOSED_GIT_REPO", "SEC_EXPOSED_DB_DUMP", "SEC_EXPOSED_BACKUP_ARCHIVE"}
        for f in sec_findings
    )
    if confirmed_dast > 0 or critical_exposed:
        final_score = min(final_score, 45)

    if db_leak_report and db_leak_report.total_leaks_count > 0:
        final_score = min(final_score, 50)

    return final_score


def compute_ux_score(
    deduped_findings: List[Finding],
    multi_viewport_report: Optional[MultiViewportReport] = None,
    perf_metrics: Optional[PerformanceMetrics] = None,
    session_replay: Optional[SessionReplayReport] = None,
    persona_report: Optional[PersonaAuditReport] = None,
    l10n_report: Optional[LocalizationAuditReport] = None,
    seo_report: Optional[SEOStructuredDataReport] = None,
    memory_report: Optional[MemoryLeakReport] = None,
    bot_shield_blocked: bool = False,
) -> int:
    """Compute weighted composite UX Score across responsiveness, speed, friction, a11y, and i18n/SEO."""
    ux_findings = [f for f in deduped_findings if f.category == Category.UX]

    # 1. Responsive / Multi-Viewport (25%)
    responsive_score = (
        float(multi_viewport_report.overall_responsive_score)
        if multi_viewport_report is not None
        else 85.0
    )

    # 2. Core Web Vitals & Speed (25%)
    perf_score = _score_performance(perf_metrics)

    # 3. Interaction & Friction (20%)
    ux_defect_penalty = sum(
        14 if f.severity == Severity.HIGH else 7 if f.severity == Severity.MEDIUM else 3
        for f in ux_findings
        if not f.id.startswith("PERF_")
    )
    friction_signals: List[float] = [float(_clamp(100 - min(70, ux_defect_penalty)))]
    if session_replay is not None:
        friction_signals.append(float(session_replay.ux_friction_score))
    interaction_score = _avg(friction_signals, fallback=85.0)

    # 4. Accessibility & Persona Satisfaction (15%)
    if persona_report is not None and not bot_shield_blocked:
        persona_score = float(persona_report.satisfaction_score)
    else:
        a11y_penalty = sum(
            12 if f.severity in (Severity.CRITICAL, Severity.HIGH) else 6
            for f in ux_findings
            if "A11Y" in f.id or "CONTRAST" in f.id or "ALT" in f.id or "LABEL" in f.id
        )
        persona_score = float(_clamp(92 - a11y_penalty))

    # 5. i18n, SEO & SPA Memory Fluidity (15%)
    polish_signals: List[float] = []
    if l10n_report is not None:
        polish_signals.append(float(l10n_report.l10n_score))
    if seo_report is not None:
        polish_signals.append(float(seo_report.seo_health_score))
    if memory_report is not None:
        polish_signals.append(float(memory_report.memory_health_score))
    polish_score = _avg(polish_signals, fallback=85.0)

    weighted = (
        responsive_score * 0.25
        + perf_score * 0.25
        + interaction_score * 0.20
        + persona_score * 0.15
        + polish_score * 0.15
    )
    return _clamp(weighted)


def compute_compliance_score(
    deduped_findings: List[Finding],
    detected_sector: SectorType = SectorType.GENERAL,
    third_party_report: Optional[ThirdPartySecurityReport] = None,
    tls_report: Optional[TLSCryptoReport] = None,
    multi_viewport_report: Optional[MultiViewportReport] = None,
    l10n_report: Optional[LocalizationAuditReport] = None,
    rate_limit_report: Optional[RateLimitResilienceReport] = None,
    api_contract_report: Optional[APIContractDriftReport] = None,
) -> int:
    """Compute pass/fail regulatory compliance score with sector weighting and RFC 9116 credit."""
    finding_ids = {f.id for f in deduped_findings}
    comp_findings = [f for f in deduped_findings if f.compliance_standard]

    # 1. Privacy / KVKK / GDPR (25%)
    if third_party_report is not None:
        privacy_score = 100.0 if third_party_report.consent_status.gdpr_kvkk_compliant else (
            70.0 if third_party_report.consent_status.has_consent_banner else 45.0
        )
    else:
        privacy_score = 75.0
    privacy_violations = sum(
        15 if f.severity in (Severity.CRITICAL, Severity.HIGH) else 8
        for f in comp_findings
        if any(k in (f.compliance_standard or "") for k in ("KVKK", "GDPR"))
    )
    privacy_score = float(_clamp(privacy_score - min(40, privacy_violations)))

    # 2. Crypto / PCI-DSS / BDDK Transport (25%)
    if tls_report is not None:
        crypto_comp = float(tls_report.crypto_score)
        if tls_report.supports_legacy_tls:
            crypto_comp -= 20.0
        if not tls_report.hsts_status.is_enabled:
            crypto_comp -= 12.0
    else:
        crypto_comp = 25.0 if "SEC_NO_ENCRYPTION" in finding_ids else 80.0
    if "SEC_HTTP_NO_REDIRECT" in finding_ids:
        crypto_comp -= 10.0
    crypto_comp = float(_clamp(crypto_comp))

    # 3. WCAG Accessibility & i18n Standards (20%)
    wcag_score = 100.0
    if multi_viewport_report is not None:
        if not multi_viewport_report.meta_viewport_tag_found:
            wcag_score -= 20.0
        if not multi_viewport_report.pinch_to_zoom_allowed:
            wcag_score -= 15.0
        if multi_viewport_report.overall_responsive_score < 70:
            wcag_score -= 15.0
    if l10n_report is not None and not l10n_report.declared_lang:
        wcag_score -= 15.0
    wcag_findings = sum(
        10 if f.severity in (Severity.CRITICAL, Severity.HIGH) else 5
        for f in comp_findings
        if "WCAG" in (f.compliance_standard or "")
    )
    wcag_score = float(_clamp(wcag_score - min(35, wcag_findings)))

    # 4. API & Rate-Limit Governance (15%)
    gov_signals: List[float] = []
    if rate_limit_report is not None:
        gov_signals.append(float(rate_limit_report.resilience_score))
    if api_contract_report is not None:
        gov_signals.append(float(api_contract_report.contract_compatibility_score))
    gov_score = _avg(gov_signals, fallback=80.0)

    # 5. Cookie & Supply Chain Integrity (15%)
    supply_comp = 100.0
    if "SEC_INSECURE_COOKIE" in finding_ids:
        supply_comp -= 25.0
    if third_party_report is not None and third_party_report.missing_sri_count > 0:
        supply_comp -= min(35.0, third_party_report.missing_sri_count * 7.0)
    supply_comp = float(_clamp(supply_comp))

    # Strict sectors amplify crypto/governance failures slightly; general sectors stay balanced
    if detected_sector in (SectorType.FINTECH_BANKING, SectorType.ECOMMERCE, SectorType.HEALTHCARE):
        weighted = (
            privacy_score * 0.25
            + crypto_comp * 0.28
            + wcag_score * 0.15
            + gov_score * 0.17
            + supply_comp * 0.15
        )
    else:
        weighted = (
            privacy_score * 0.25
            + crypto_comp * 0.25
            + wcag_score * 0.20
            + gov_score * 0.15
            + supply_comp * 0.15
        )

    # RFC 9116 security.txt responsible disclosure credit (+3)
    if "SEC_SECURITY_TXT_VERIFIED" in finding_ids:
        weighted += 3.0

    return _clamp(weighted)


def compute_resilience_score(
    deduped_findings: List[Finding],
    chaos_report: Optional[ChaosResilienceReport] = None,
    waf_report: Optional[WAFResilienceReport] = None,
    ethical_report: Optional[EthicalSecurityReport] = None,
    rate_limit_report: Optional[RateLimitResilienceReport] = None,
    perf_metrics: Optional[PerformanceMetrics] = None,
    memory_report: Optional[MemoryLeakReport] = None,
    tls_report: Optional[TLSCryptoReport] = None,
) -> int:
    """Compute true operational Resilience Score across Chaos, WAF, Rate-Limit, SLA/Memory, and Test stability."""
    # 1. Chaos & WSOD Fault Tolerance (30%)
    chaos_score = float(chaos_report.chaos_resilience_score) if chaos_report is not None else 85.0

    # 2. WAF & Perimeter Shield (25%)
    waf_signals: List[float] = []
    if waf_report is not None:
        waf_signals.append(float(waf_report.waf_protection_score))
    if ethical_report is not None:
        waf_signals.append(float(ethical_report.cyber_resilience_score))
    perimeter_score = _avg(waf_signals, fallback=80.0)

    # 3. Rate-Limiting & Brute-Force / DoS Shield (20%)
    rate_score = float(rate_limit_report.resilience_score) if rate_limit_report is not None else 75.0

    # 4. Load SLA, Memory Stability & Operational Continuity (15%)
    ops_signals: List[float] = []
    if perf_metrics is not None:
        ops_signals.append(float(_clamp(perf_metrics.success_rate)))
    if memory_report is not None:
        ops_signals.append(float(memory_report.memory_health_score))
    ops_score = _avg(ops_signals, fallback=90.0)
    if tls_report is not None and tls_report.days_until_cert_expiry < 14:
        ops_score = max(0.0, ops_score - 25.0)

    # 5. Test & Selector Stability (10%)
    fragile_findings = [f for f in deduped_findings if f.rca_category == RCACategory.TEST_FRAGILITY]
    test_stability_score = float(_clamp(100 - len(fragile_findings) * 10))

    weighted = (
        chaos_score * 0.30
        + perimeter_score * 0.25
        + rate_score * 0.20
        + ops_score * 0.15
        + test_stability_score * 0.10
    )
    final_score = _clamp(weighted)

    if chaos_report is not None:
        if chaos_report.white_screens_count > 0:
            final_score = min(final_score, 40)
        elif chaos_report.crashed_experiments > 0:
            final_score = min(final_score, 65)

    return final_score


def compute_composite_scores(
    findings: List[Finding],
    detected_sector: SectorType = SectorType.GENERAL,
    perf_metrics: Optional[PerformanceMetrics] = None,
    waf_report: Optional[WAFResilienceReport] = None,
    chaos_report: Optional[ChaosResilienceReport] = None,
    rate_limit_report: Optional[RateLimitResilienceReport] = None,
    multi_viewport_report: Optional[MultiViewportReport] = None,
    api_contract_report: Optional[APIContractDriftReport] = None,
    dast_report: Optional[DASTVerificationReport] = None,
    session_replay: Optional[SessionReplayReport] = None,
    db_leak_report: Optional[DatabaseLeakReport] = None,
    l10n_report: Optional[LocalizationAuditReport] = None,
    memory_report: Optional[MemoryLeakReport] = None,
    third_party_report: Optional[ThirdPartySecurityReport] = None,
    tls_report: Optional[TLSCryptoReport] = None,
    seo_report: Optional[SEOStructuredDataReport] = None,
    persona_report: Optional[PersonaAuditReport] = None,
    ethical_report: Optional[EthicalSecurityReport] = None,
    bot_shield_blocked: bool = False,
) -> Dict[str, int]:
    """Compute all 4 calibrated executive KPI scores from full-spectrum WebGuard telemetry."""
    deduped = deduplicate_findings(findings)

    return {
        "security_score": compute_security_score(
            deduped_findings=deduped,
            dast_report=dast_report,
            tls_report=tls_report,
            waf_report=waf_report,
            ethical_report=ethical_report,
            third_party_report=third_party_report,
            db_leak_report=db_leak_report,
            api_contract_report=api_contract_report,
        ),
        "ux_score": compute_ux_score(
            deduped_findings=deduped,
            multi_viewport_report=multi_viewport_report,
            perf_metrics=perf_metrics,
            session_replay=session_replay,
            persona_report=persona_report,
            l10n_report=l10n_report,
            seo_report=seo_report,
            memory_report=memory_report,
            bot_shield_blocked=bot_shield_blocked,
        ),
        "compliance_score": compute_compliance_score(
            deduped_findings=deduped,
            detected_sector=detected_sector,
            third_party_report=third_party_report,
            tls_report=tls_report,
            multi_viewport_report=multi_viewport_report,
            l10n_report=l10n_report,
            rate_limit_report=rate_limit_report,
            api_contract_report=api_contract_report,
        ),
        "resilience_score": compute_resilience_score(
            deduped_findings=deduped,
            chaos_report=chaos_report,
            waf_report=waf_report,
            ethical_report=ethical_report,
            rate_limit_report=rate_limit_report,
            perf_metrics=perf_metrics,
            memory_report=memory_report,
            tls_report=tls_report,
        ),
    }
