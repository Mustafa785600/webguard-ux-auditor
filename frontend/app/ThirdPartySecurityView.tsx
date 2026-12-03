"use client";

import { useState } from "react";
import type { ThirdPartySecurityReport } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface ThirdPartySecurityViewProps {
  report?: ThirdPartySecurityReport | null;
  lang?: Language;
}

const NEXTJS_CSP_SNIPPET = `// middleware.ts (Next.js App Router)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const cspHeader = \`
    default-src 'self';
    script-src 'self' 'nonce-\${nonce}' 'strict-dynamic' https:;
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: https:;
    font-src 'self' data:;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
  \`.replace(/\\s{2,}/g, ' ').trim();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', cspHeader);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set('Content-Security-Policy', cspHeader);
  return response;
}`;

export default function ThirdPartySecurityView({
  report,
  lang = "tr",
}: ThirdPartySecurityViewProps) {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<"TRACKERS" | "CSP" | "CONSENT" | "RECOMMENDED_CSP">("TRACKERS");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🔒</span>
        <h3>
          {isTr
            ? "Üçüncü Taraf Script ve CSP Denetim Verisi Bulunamadı"
            : "No Third-Party & CSP Security Data Available"}
        </h3>
        <p>
          {isTr
            ? "Bu tarama için harici script envanteri, SRI hash bütünlüğü ve CSP sandbox başlıkları henüz analiz edilmedi."
            : "Third-party script inventory, SRI hash integrity, and CSP sandbox headers have not been audited yet."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.security_score >= 85 ? "is-ok" : r.security_score >= 65 ? "is-warn" : "is-danger";
  const gradeBadgeClass =
    r.csp_grade === "A+" || r.csp_grade === "A"
      ? "sec-badge--ok"
      : r.csp_grade === "B"
      ? "sec-badge--warn"
      : "sec-badge--danger";

  function handleCopy(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const nginxCspSnippet = `add_header Content-Security-Policy "${r.recommended_csp_header}" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;`;

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık, Skor & 4 KPI Kartı ── */}
      <div className="sec-hero sec-hero--sky">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🔒</span>
              <h2 className="sec-title">
                {isTr
                  ? "3. Taraf Script, İzleyici ve CSP Sandbox Denetimi"
                  : "Third-Party Script, Tracker & CSP Sandbox"}
              </h2>
              <span className="sec-std-pill">W3C CSP3 &amp; SRI</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "Harici CDN kütüphanelerindeki SRI bütünlük imzalarını, reklam/analitik izleyicilerin KVKK/GDPR çerez rızasına uyumunu ve CSP başlık direncini denetler."
                : "Audits external CDN Subresource Integrity (SRI), GDPR/KVKK tracker consent compliance, and Content-Security-Policy strength."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">{isTr ? "CSP Notu:" : "CSP Grade:"}</span>
              <span className={`sec-badge ${gradeBadgeClass}`}>{r.csp_grade}</span>
              <span className="sec-chip-label">{isTr ? "Çerez Rızası (CMP):" : "Consent:"}</span>
              <span
                className={`sec-badge ${
                  r.consent_status.gdpr_kvkk_compliant ? "sec-badge--ok" : "sec-badge--danger"
                }`}
              >
                {r.consent_status.has_consent_banner
                  ? `${r.consent_status.detected_cmp_vendor} ${isTr ? "Aktif" : "Active"}`
                  : isTr
                  ? "Banner Eksik (Riskli)"
                  : "Missing CMP Banner"}
              </span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box" style={{ borderRight: "none", paddingRight: 0 }}>
              <div className={`sec-score-val ${scoreTone}`}>
                {r.security_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">
                {r.csp_configured
                  ? isTr
                    ? "CSP Tanımlı"
                    : "CSP Active"
                  : isTr
                  ? "CSP Eksik"
                  : "Missing CSP"}
              </div>
            </div>
          </div>
        </div>

        <div className="sec-kpi-grid">
          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Harici Scriptler" : "Third-Party Scripts"}</span>
              <span>📦</span>
            </div>
            <div className="sec-kpi-val is-info">
              {r.third_party_scripts_count} / {r.total_scripts_count}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "Dış alan adlarından yüklenen" : "Loaded from external hosts"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "İzleyici & Piksel" : "Trackers / Pixels"}</span>
              <span>👁️</span>
            </div>
            <div className={`sec-kpi-val ${r.trackers_count > 0 ? "is-warn" : "is-ok"}`}>
              {r.trackers_count} {isTr ? "İzleyici" : "Trackers"}
            </div>
            <div className="sec-kpi-hint">
              {r.session_recording_count > 0
                ? `${r.session_recording_count} ${isTr ? "Oturum Kaydedici" : "Session Recorder"}`
                : isTr
                ? "Oturum kaydedici yok"
                : "No session recorders"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Eksik SRI Koruması" : "Missing SRI Hashes"}</span>
              <span>🔗</span>
            </div>
            <div className={`sec-kpi-val ${r.missing_sri_count > 0 ? "is-danger" : "is-ok"}`}>
              {r.missing_sri_count > 0
                ? `${r.missing_sri_count} ${isTr ? "Korumasız" : "Unprotected"}`
                : isTr
                ? "Tamamı Güvenli"
                : "All Secured"}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "CDN tedarik zinciri riski" : "Supply-chain tampering risk"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "CSP Başlık Durumu" : "CSP Status"}</span>
              <span>🛡️</span>
            </div>
            <div className={`sec-kpi-val ${r.csp_configured ? "is-ok" : "is-danger"}`}>
              {r.csp_configured ? `${r.csp_grade}` : isTr ? "Eksik (F)" : "Missing (F)"}
            </div>
            <div className="sec-kpi-hint">
              {r.csp_directives.length} {isTr ? "direktif incelendi" : "directives audited"}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Alt Sekmeler ── */}
      <div className="sec-tabs">
        <button
          type="button"
          onClick={() => setActiveTab("TRACKERS")}
          className={`sec-tab-btn ${activeTab === "TRACKERS" ? "is-active" : ""}`}
        >
          <span>📦 {isTr ? "Script & İzleyiciler" : "Scripts & Trackers"}</span>
          <span className="sec-tab-count">{r.scripts.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("CSP")}
          className={`sec-tab-btn ${activeTab === "CSP" ? "is-active" : ""}`}
        >
          <span>🔒 {isTr ? "CSP Direktif Analizi" : "CSP Directives"}</span>
          <span className="sec-tab-count">{r.csp_grade}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("CONSENT")}
          className={`sec-tab-btn ${activeTab === "CONSENT" ? "is-active" : ""}`}
        >
          <span>🍪 {isTr ? "KVKK & GDPR Uyumu" : "Consent & GDPR"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("RECOMMENDED_CSP")}
          className={`sec-tab-btn ${activeTab === "RECOMMENDED_CSP" ? "is-active" : ""}`}
        >
          <span>⚙️ {isTr ? "Hazır CSP Kodu" : "CSP Template"}</span>
        </button>
      </div>

      {/* ── TAB 1: SCRIPT ENVANTERİ ── */}
      {activeTab === "TRACKERS" && (
        <div className="sec-stack">
          {r.scripts.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">✨</span>
              <h4>{isTr ? "Hiçbir Harici Script Tespit Edilmedi" : "No External Scripts Detected"}</h4>
              <p>
                {isTr
                  ? "Sitede tüm kütüphaneler yerel olarak sunuluyor ve harici izleyici bulunmuyor."
                  : "All scripts are self-hosted with zero external tracking overhead."}
              </p>
            </div>
          ) : (
            r.scripts.map((script, idx) => {
              const catBadge =
                script.category === "SESSION_RECORDING"
                  ? "sec-badge--danger"
                  : script.category === "ADVERTISING_TRACKER"
                  ? "sec-badge--warn"
                  : "sec-badge--info";

              return (
                <div key={idx} className="sec-card">
                  <div className="sec-card-header">
                    <div className="sec-card-title-wrap">
                      <span className={`sec-badge ${catBadge}`}>{script.category}</span>
                      <h4 className="sec-card-title">{script.tracker_name}</h4>
                    </div>

                    <div className="sec-filter-row">
                      {script.pii_leak_risk && (
                        <span className="sec-badge sec-badge--danger">
                          ⚠️ {isTr ? "PII / Kayıt Riski" : "PII Risk"}
                        </span>
                      )}
                      <span
                        className={`sec-badge ${
                          script.has_sri ? "sec-badge--ok" : "sec-badge--warn"
                        }`}
                      >
                        {script.has_sri
                          ? isTr
                            ? "✓ SRI Doğrulandı"
                            : "✓ SRI Verified"
                          : isTr
                          ? "SRI Eksik"
                          : "Missing SRI"}
                      </span>
                    </div>
                  </div>

                  <p className="sec-card-desc">{script.description}</p>

                  <div className="sec-kv-box">
                    <div className="sec-kv-label">Script URL</div>
                    <div className="sec-kv-val is-info">{script.script_url}</div>
                  </div>

                  {script.remediation && (
                    <div className="sec-callout sec-callout--fix">
                      <strong>💡 {isTr ? "Önerilen Çözüm:" : "Remediation:"}</strong>{" "}
                      {script.remediation}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ── TAB 2: CSP DİREKTİF ANALİZİ ── */}
      {activeTab === "CSP" && (
        <div className="sec-stack">
          <div className="sec-card">
            <div className="sec-card-header">
              <div>
                <h4 className="sec-card-title">Content-Security-Policy (CSP Level 3)</h4>
                <p className="sec-card-desc" style={{ marginTop: 4 }}>
                  {isTr
                    ? "Tarayıcının yalnızca onaylı kaynaklardan script ve içerik yüklemesini sağlayarak XSS saldırılarını engeller."
                    : "Restricts unauthorized scripts and data exfiltration, mitigating XSS attacks."}
                </p>
              </div>
              <span className={`sec-badge ${gradeBadgeClass}`} style={{ fontSize: 14, padding: "5px 14px" }}>
                {r.csp_grade}
              </span>
            </div>
          </div>

          {r.csp_directives.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">⚠️</span>
              <h4>{isTr ? "CSP Başlığı Bulunamadı" : "No CSP Header Configured"}</h4>
              <p>
                {isTr
                  ? "Sitenizde XSS ve yetkisiz script çalıştırmaya karşı CSP kuralı yok. 'Hazır CSP Kodu' sekmesinden hemen ekleyebilirsiniz."
                  : "Your site lacks CSP protection against XSS. Apply the template from the CSP Template tab."}
              </p>
            </div>
          ) : (
            r.csp_directives.map((dir, idx) => (
              <div key={idx} className={`sec-card ${dir.is_secure ? "sec-card--ok" : "sec-card--danger"}`}>
                <div className="sec-card-header">
                  <span className="sec-mono-chip">{dir.directive}</span>
                  <span className={`sec-badge ${dir.is_secure ? "sec-badge--ok" : "sec-badge--danger"}`}>
                    {dir.is_secure ? (isTr ? "✓ Güvenli" : "✓ Secure") : isTr ? "Zayıf / Riskli" : "Weak / Risky"}
                  </span>
                </div>

                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Mevcut Değer" : "Current Policy Value"}</div>
                  <div className="sec-kv-val">{dir.raw_value}</div>
                </div>

                {dir.warnings.map((warn, wIdx) => (
                  <div key={wIdx} className="sec-callout sec-callout--danger">
                    ⚠️ {warn}
                  </div>
                ))}

                <div className="sec-callout sec-callout--fix">
                  <strong>💡 {isTr ? "Tavsiye:" : "Fix:"}</strong> <code>{dir.recommendation}</code>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 3: KVKK & GDPR ÇEREZ RIZA UYUMU ── */}
      {activeTab === "CONSENT" && (
        <div className="sec-stack">
          <div
            className={`sec-callout ${
              r.consent_status.gdpr_kvkk_compliant ? "sec-callout--fix" : "sec-callout--danger"
            }`}
            style={{ padding: "14px 18px" }}
          >
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
              {r.consent_status.gdpr_kvkk_compliant ? "✅ " : "🚨 "}
              {r.consent_status.gdpr_kvkk_compliant
                ? isTr
                  ? "KVKK ve GDPR Çerez Rızası Uyumlu"
                  : "GDPR & KVKK Consent Compliant"
                : isTr
                ? "Mevzuat İhlali Riski: Rıza Öncesi İzleyici Aktif"
                : "Non-Compliant: Pre-Consent Tracking"}
            </div>
            <div>{r.consent_status.detail}</div>
          </div>

          <div className="sec-card">
            <h4 className="sec-card-title">
              {isTr ? "Mevzuat Denetim Kontrol Listesi" : "Compliance Audit Checklist"}
            </h4>
            <div className="sec-checklist">
              <div className="sec-check-item">
                <span
                  className={`sec-check-icon ${
                    r.consent_status.has_consent_banner ? "is-ok" : "is-danger"
                  }`}
                >
                  {r.consent_status.has_consent_banner ? "✓" : "✗"}
                </span>
                <span>
                  <strong>{isTr ? "Açık Rıza Banner'ı (CMP):" : "Consent Banner (CMP):"}</strong>{" "}
                  {isTr
                    ? "Ziyaretçiye tercih hakkı sunan bir rıza yönetim sistemi (OneTrust, Cookiebot vb.) bulunmalıdır."
                    : "A consent management platform must ask for user preference before loading trackers."}
                </span>
              </div>

              <div className="sec-check-item">
                <span
                  className={`sec-check-icon ${
                    r.session_recording_count === 0 ? "is-ok" : "is-warn"
                  }`}
                >
                  {r.session_recording_count === 0 ? "✓" : "!"}
                </span>
                <span>
                  <strong>{isTr ? "Oturum Kaydedici İfşası:" : "Session Recorder Disclosure:"}</strong>{" "}
                  {isTr
                    ? "Hotjar/Clarity gibi araçlarda form alanları ve hassas veriler maskelenmelidir."
                    : "Session recording tools must mask sensitive form fields."}
                </span>
              </div>

              <div className="sec-check-item">
                <span
                  className={`sec-check-icon ${r.missing_sri_count === 0 ? "is-ok" : "is-danger"}`}
                >
                  {r.missing_sri_count === 0 ? "✓" : "✗"}
                </span>
                <span>
                  <strong>PCI-DSS 4.0 Madde 6.4.3:</strong>{" "}
                  {isTr
                    ? "Dış kaynaklı tüm scriptlerin SRI hash bütünlüğü doğrulanmalıdır."
                    : "All external scripts must enforce SRI hash integrity."}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: HAZIR CSP KODU ── */}
      {activeTab === "RECOMMENDED_CSP" && (
        <div className="sec-stack">
          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🔒</span>
                <span>
                  {isTr ? "Next.js Middleware CSP Şablonu" : "Next.js Middleware CSP Template"}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(NEXTJS_CSP_SNIPPET, "nextjs-csp")}
                className={`sec-copy-btn ${copiedId === "nextjs-csp" ? "is-copied" : ""}`}
              >
                {copiedId === "nextjs-csp"
                  ? isTr
                    ? "Kopyalandı!"
                    : "Copied!"
                  : isTr
                  ? "Kodu Kopyala"
                  : "Copy Code"}
              </button>
            </div>
            <p className="sec-card-desc">
              {isTr
                ? "Dinamik Nonce desteğiyle unsafe-inline riskini ortadan kaldıran güvenli CSP middleware kodu."
                : "Strict Next.js middleware with dynamic nonce generation, eliminating unsafe-inline."}
            </p>
            <pre className="sec-pre">{NEXTJS_CSP_SNIPPET}</pre>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🌐</span>
                <span>{isTr ? "Nginx Güvenlik Başlığı" : "Nginx Server Header"}</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(nginxCspSnippet, "nginx-csp")}
                className={`sec-copy-btn ${copiedId === "nginx-csp" ? "is-copied" : ""}`}
              >
                {copiedId === "nginx-csp"
                  ? isTr
                    ? "Kopyalandı!"
                    : "Copied!"
                  : isTr
                  ? "Kodu Kopyala"
                  : "Copy Code"}
              </button>
            </div>
            <pre className="sec-pre">{nginxCspSnippet}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
