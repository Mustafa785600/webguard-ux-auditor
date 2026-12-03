"use client";

import { useState, useMemo } from "react";
import type { WAFResilienceReport, WAFProbeResult, WAFProbeStatus } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface WAFResilienceViewProps {
  report?: WAFResilienceReport | null;
  lang?: Language;
}

const STATUS_CONFIG: Record<
  WAFProbeStatus,
  { labelTr: string; labelEn: string; icon: string; badgeClass: string }
> = {
  BLOCKED_BY_WAF: {
    labelTr: "WAF Engelledi",
    labelEn: "Blocked by WAF",
    icon: "🛡️",
    badgeClass: "sec-badge--ok",
  },
  HANDLED_CLEANLY: {
    labelTr: "Temiz İşlendi",
    labelEn: "Handled Cleanly",
    icon: "🧼",
    badgeClass: "sec-badge--info",
  },
  UNHANDLED_500_CRASH: {
    labelTr: "500 Çöküşü",
    labelEn: "Unhandled 500",
    icon: "⚠️",
    badgeClass: "sec-badge--warn",
  },
  STACK_TRACE_LEAK: {
    labelTr: "Hata Sızıntısı",
    labelEn: "Stack Trace Leak",
    icon: "🚨",
    badgeClass: "sec-badge--danger",
  },
};

const WAF_RULE_SNIPPET = `# Cloudflare Managed Ruleset: Enabled
# OWASP Core Ruleset (CRS): Paranoia Level 2
# Action: Block (403 Forbidden)`;

const ERROR_HANDLER_SNIPPET = `// Express.js / Node.js Global Error Handler
app.use((err, req, res, next) => {
  logger.error(err);
  res.status(500).json({ error: "Sunucu hatası oluştu." });
});`;

export default function WAFResilienceView({
  report,
  lang = "tr",
}: WAFResilienceViewProps) {
  const isTr = lang === "tr";
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    (report?.probe_results ?? []).forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [report?.probe_results]);

  const filteredProbes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (report?.probe_results ?? []).filter((probe) => {
      const matchesCategory = selectedCategory === "ALL" || probe.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        probe.probe_name.toLowerCase().includes(q) ||
        probe.payload_sample.toLowerCase().includes(q) ||
        (probe.detected_leakage || "").toLowerCase().includes(q)
      );
    });
  }, [report?.probe_results, selectedCategory, searchQuery]);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🛡️</span>
        <h3>{isTr ? "WAF Direnç Verisi Bulunamadı" : "No WAF Resilience Data Available"}</h3>
        <p>
          {isTr
            ? "Bu tarama için WAF ve hata sızıntısı direnç denetimi henüz yürütülmedi veya hedef sunucuya ulaşılamadı."
            : "WAF and error leakage probe was not executed for this scan or target was unreachable."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.waf_protection_score >= 85
      ? "is-ok"
      : r.waf_protection_score >= 60
      ? "is-warn"
      : "is-danger";

  function handleCopy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık ve WAF Skor Özeti ── */}
      <div className="sec-hero sec-hero--indigo">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🛡️</span>
              <h2 className="sec-title">
                {isTr ? "WAF ve Hata Sızıntısı Direnci" : "WAF & Error Leakage Resilience"}
              </h2>
              <span className={`sec-badge ${r.waf_detected ? "sec-badge--ok" : "sec-badge--warn"}`}>
                {r.waf_detected
                  ? isTr
                    ? "WAF Aktif"
                    : "WAF Active"
                  : isTr
                  ? "WAF Tespit Edilmedi"
                  : "No WAF Detected"}
              </span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "SQLi, XSS, Path Traversal ve bozuk JSON gibi sentetik güvenlik problarına karşı sunucunun 500 çöküşü veya hata detayı (stack trace) sızdırıp sızdırmadığını ölçer."
                : "Measures server behavior against synthetic SQLi, XSS, Path Traversal, and malformed JSON probes to verify clean handling without 500 crashes or stack leaks."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">
                {isTr ? "Tespit Edilen Koruma:" : "Detected Protection:"}
              </span>
              <span className="sec-mono-chip">{r.waf_vendor}</span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${scoreTone}`}>
                {r.waf_protection_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">
                {isTr ? "WAF Direnç Skoru" : "WAF Score"}
              </div>
            </div>

            <div className="sec-mini-stats">
              <div className="sec-mini-stat sec-mini-stat--ok">
                <span>🛡️</span>
                <span>
                  {r.probes_blocked_by_waf} {isTr ? "Engellendi" : "Blocked"}
                </span>
              </div>
              <div className="sec-mini-stat sec-mini-stat--info">
                <span>🧼</span>
                <span>
                  {r.probes_handled_cleanly} {isTr ? "Temiz" : "Clean"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${
                  r.unhandled_500_crashes > 0 ? "sec-mini-stat--warn" : ""
                }`}
              >
                <span>⚠️</span>
                <span>
                  {r.unhandled_500_crashes} {isTr ? "500 Çöküşü" : "500 Crash"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${
                  r.stack_trace_leaks > 0 ? "sec-mini-stat--danger" : ""
                }`}
              >
                <span>🚨</span>
                <span>
                  {r.stack_trace_leaks} {isTr ? "Sızıntı" : "Leak"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Kategori Filtresi & Arama ── */}
      <div className="sec-toolbar">
        <div className="sec-filter-row">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={`sec-filter-btn ${selectedCategory === "ALL" ? "is-active" : ""}`}
          >
            {isTr ? `Tüm Problar (${r.total_probes_executed})` : `All Probes (${r.total_probes_executed})`}
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`sec-filter-btn ${selectedCategory === cat ? "is-active" : ""}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="sec-search-wrap">
          <span className="sec-search-icon">🔍</span>
          <input
            type="text"
            placeholder={isTr ? "Prob veya yük ara..." : "Search probe or payload..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="sec-search-input"
          />
        </div>
      </div>

      {/* ── 3. Sentetik Prob Tablosu ── */}
      <div className="sec-table-wrap">
        <table className="sec-table">
          <thead>
            <tr>
              <th>{isTr ? "Kategori & Prob" : "Category & Probe"}</th>
              <th>{isTr ? "Vektör" : "Vector"}</th>
              <th>{isTr ? "Sentetik Yük (Payload)" : "Payload"}</th>
              <th>{isTr ? "HTTP Durum" : "HTTP Status"}</th>
              <th>{isTr ? "Süre" : "Latency"}</th>
              <th>{isTr ? "Sunucu / WAF Yanıtı" : "Response Status"}</th>
            </tr>
          </thead>
          <tbody>
            {filteredProbes.map((p: WAFProbeResult, idx: number) => {
              const cfg = STATUS_CONFIG[p.probe_status] || STATUS_CONFIG.HANDLED_CLEANLY;
              const httpBadgeClass =
                p.status_code === 403
                  ? "sec-badge--ok"
                  : p.status_code === 400
                  ? "sec-badge--info"
                  : p.status_code >= 500
                  ? "sec-badge--danger"
                  : "sec-badge--neutral";

              return (
                <tr key={idx}>
                  <td>
                    <div style={{ fontWeight: 700, color: "#f8fafc" }}>{p.probe_name}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{p.category}</div>
                  </td>
                  <td>
                    <span className="sec-mono-chip">{p.target_vector}</span>
                  </td>
                  <td className="sec-payload-cell" title={p.payload_sample}>
                    {p.payload_sample}
                  </td>
                  <td>
                    <span className={`sec-badge ${httpBadgeClass}`}>HTTP {p.status_code}</span>
                  </td>
                  <td style={{ fontFamily: "'JetBrains Mono', monospace", color: "#94a3b8" }}>
                    {p.response_time_ms} ms
                  </td>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
                      <span className={`sec-badge ${cfg.badgeClass}`}>
                        <span>{cfg.icon}</span>
                        <span>{isTr ? cfg.labelTr : cfg.labelEn}</span>
                      </span>
                      {p.detected_leakage && (
                        <span className="sec-badge sec-badge--danger">
                          {isTr ? "İç İfşa:" : "Leak:"} {p.detected_leakage}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── 4. Kurumsal Güvenlik ve İyileştirme Şablonları ── */}
      <div className="sec-grid-2">
        <div className="sec-code-card">
          <div className="sec-code-head">
            <h4>
              <span>🛡️</span>
              <span>{isTr ? "WAF Kenar Koruma Kuralı" : "WAF Edge Protection Rule"}</span>
            </h4>
            <button
              type="button"
              onClick={() => handleCopy(WAF_RULE_SNIPPET, "waf-rule")}
              className={`sec-copy-btn ${copiedKey === "waf-rule" ? "is-copied" : ""}`}
            >
              {copiedKey === "waf-rule"
                ? isTr
                  ? "Kopyalandı!"
                  : "Copied!"
                : isTr
                ? "Kopyala"
                : "Copy"}
            </button>
          </div>
          <p className="sec-card-desc">
            {isTr
              ? "Cloudflare veya AWS WAF kurallarıyla SQLi ve XSS isteklerini sunucuya ulaşmadan HTTP 403 ile durdurun."
              : "Block SQLi and XSS payloads at the CDN edge with HTTP 403 before reaching your origin server."}
          </p>
          <pre className="sec-pre">{WAF_RULE_SNIPPET}</pre>
        </div>

        <div className="sec-code-card">
          <div className="sec-code-head">
            <h4>
              <span>🧼</span>
              <span>{isTr ? "Genel Hata Yakalayıcı (Error Handler)" : "Global Error Handler"}</span>
            </h4>
            <button
              type="button"
              onClick={() => handleCopy(ERROR_HANDLER_SNIPPET, "err-handler")}
              className={`sec-copy-btn ${copiedKey === "err-handler" ? "is-copied" : ""}`}
            >
              {copiedKey === "err-handler"
                ? isTr
                  ? "Kopyalandı!"
                  : "Copied!"
                : isTr
                ? "Kopyala"
                : "Copy"}
            </button>
          </div>
          <p className="sec-card-desc">
            {isTr
              ? "Beklenmeyen istisnalarda stack trace yerine güvenli, standart bir JSON yanıtı döndürün."
              : "Return sanitized JSON error messages on unhandled exceptions instead of exposing stack traces."}
          </p>
          <pre className="sec-pre">{ERROR_HANDLER_SNIPPET}</pre>
        </div>
      </div>
    </div>
  );
}
