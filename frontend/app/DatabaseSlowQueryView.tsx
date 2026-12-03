"use client";

import { useState } from "react";
import type { DatabaseLeakReport } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface DatabaseSlowQueryViewProps {
  report?: DatabaseLeakReport | null;
  lang?: Language;
}

const ORM_SQL_SNIPPET = `# 1. PostgreSQL Ağır Sorgu İndeksi (Kilitlenme olmadan)
CREATE INDEX CONCURRENTLY idx_orders_user_created 
ON orders (user_id, created_at DESC);

# 2. SQLAlchemy / FastAPI Eager Loading (N+1 Önleme)
from sqlalchemy.orm import selectinload
query = select(User).options(selectinload(User.orders)).where(User.is_active == True)`;

export default function DatabaseSlowQueryView({
  report,
  lang = "tr",
}: DatabaseSlowQueryViewProps) {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<"LEAKS" | "SLOW_QUERIES" | "TIME_PROBES" | "ORM_FIXES">("LEAKS");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🗄️</span>
        <h3>
          {isTr
            ? "Veritabanı ve Yavaş Sorgu Denetim Verisi Bulunamadı"
            : "No Database Leak & Slow Query Data Available"}
        </h3>
        <p>
          {isTr
            ? "Bu tarama için veritabanı hata sızıntısı ve yavaş sorgu telemetrisi henüz toplanmadı."
            : "Database error leakage and slow query telemetry has not been recorded for this scan yet."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.db_health_score >= 85 ? "is-ok" : r.db_health_score >= 65 ? "is-warn" : "is-danger";

  function handleCopy(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık, Skor & 4 KPI Kartı ── */}
      <div className="sec-hero sec-hero--indigo">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🗄️</span>
              <h2 className="sec-title">
                {isTr
                  ? "Veritabanı ve Yavaş Sorgu Sızıntı Denetimi"
                  : "Database Leak & Slow Query Prober"}
              </h2>
              <span className="sec-std-pill">OWASP A05 &amp; CWE-209</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "HTTP yanıtlarında ifşa olan SQL hata mesajlarını, açık bağlantı URI'lerini, 800ms SLA sınırını aşan yavaş sorguları ve N+1 sorgu darboğazlarını denetler."
                : "Audits exposed SQL syntax errors, connection URIs, slow queries breaching 800ms SLAs, and N+1 query bottlenecks."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">
                {isTr ? "Algılanan Veritabanları:" : "Detected Engines:"}
              </span>
              {r.detected_engines.map((eng) => (
                <span key={eng} className="sec-mono-chip">
                  ⚡ {eng}
                </span>
              ))}
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box" style={{ borderRight: "none", paddingRight: 0 }}>
              <div className={`sec-score-val ${scoreTone}`}>
                {r.db_health_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "DB Sağlığı" : "DB Health"}</div>
            </div>
          </div>
        </div>

        <div className="sec-kpi-grid">
          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Kritik Sızıntılar" : "Database Leaks"}</span>
              <span>🚨</span>
            </div>
            <div className={`sec-kpi-val ${r.total_leaks_count > 0 ? "is-danger" : "is-ok"}`}>
              {r.total_leaks_count} {isTr ? "Tespit" : "Found"}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "SQL hata / URI ifşası" : "SQL error / URI exposure"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Yavaş Sorgular (>800ms)" : "Slow Queries (>800ms)"}</span>
              <span>⏱️</span>
            </div>
            <div className={`sec-kpi-val ${r.slow_queries_count > 0 ? "is-warn" : "is-ok"}`}>
              {r.slow_queries_count} {isTr ? "Uç Nokta" : "Endpoints"}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "SLA gecikme limiti aşımı" : "SLA latency breach"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "N+1 Patern Şüphesi" : "N+1 Query Suspects"}</span>
              <span>🔁</span>
            </div>
            <div className={`sec-kpi-val ${r.n_plus_one_suspects_count > 0 ? "is-danger" : "is-ok"}`}>
              {r.n_plus_one_suspects_count} {isTr ? "Patern" : "Patterns"}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "Döngü içi sorgu darboğazı" : "Nested query bottleneck"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Zaman Probu Durumu" : "Time Probe Status"}</span>
              <span>🧪</span>
            </div>
            <div
              className={`sec-kpi-val ${
                r.time_probes.every((p) => p.status === "SAFE") ? "is-ok" : "is-warn"
              }`}
            >
              {r.time_probes.every((p) => p.status === "SAFE")
                ? isTr
                  ? "Korumalı"
                  : "Safe"
                : isTr
                ? "Gecikme Şüphesi"
                : "Anomaly"}
            </div>
            <div className="sec-kpi-hint">
              {r.time_probes.length} {isTr ? "zaman testi koşturuldu" : "time probes executed"}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Alt Sekmeler ── */}
      <div className="sec-tabs">
        <button
          type="button"
          onClick={() => setActiveTab("LEAKS")}
          className={`sec-tab-btn ${activeTab === "LEAKS" ? "is-active" : ""}`}
        >
          <span>🛡️ {isTr ? "Veritabanı Sızıntıları" : "Database Leaks"}</span>
          <span className="sec-tab-count">{r.leaks.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("SLOW_QUERIES")}
          className={`sec-tab-btn ${activeTab === "SLOW_QUERIES" ? "is-active" : ""}`}
        >
          <span>⏱️ {isTr ? "Yavaş Sorgular & N+1" : "Slow Queries"}</span>
          <span className="sec-tab-count">{r.slow_queries.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("TIME_PROBES")}
          className={`sec-tab-btn ${activeTab === "TIME_PROBES" ? "is-active" : ""}`}
        >
          <span>🧪 {isTr ? "Zaman Probları" : "Time Probes"}</span>
          <span className="sec-tab-count">{r.time_probes.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ORM_FIXES")}
          className={`sec-tab-btn ${activeTab === "ORM_FIXES" ? "is-active" : ""}`}
        >
          <span>💡 {isTr ? "ORM & İndeks Rehberi" : "ORM & Index Guide"}</span>
        </button>
      </div>

      {/* ── TAB 1: SIZINTILAR ── */}
      {activeTab === "LEAKS" && (
        <div className="sec-stack">
          {r.leaks.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">✅</span>
              <h4>{isTr ? "Sıfır Veritabanı Hata Sızıntısı" : "No Database Leaks Detected"}</h4>
              <p>
                {isTr
                  ? "HTTP yanıtlarında SQL sözdizimi hatası, ORM stack trace veya açık veritabanı bağlantı adresi tespit edilmedi."
                  : "No raw SQL errors, stack traces, or exposed connection URIs found in responses."}
              </p>
            </div>
          ) : (
            r.leaks.map((leak, idx) => (
              <div key={idx} className="sec-card sec-card--danger">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span
                      className={`sec-badge ${
                        leak.severity === "CRITICAL"
                          ? "sec-badge--danger"
                          : leak.severity === "HIGH"
                          ? "sec-badge--warn"
                          : "sec-badge--info"
                      }`}
                    >
                      {leak.severity}
                    </span>
                    <span className="sec-badge sec-badge--purple">{leak.leak_type}</span>
                    <span className="sec-mono-chip">{leak.detected_engine}</span>
                  </div>
                  <span className="sec-mono-chip">{leak.endpoint}</span>
                </div>

                <p className="sec-card-desc">{leak.description}</p>

                <div className="sec-code-card">
                  <div className="sec-code-head">
                    <div className="sec-kv-label" style={{ margin: 0 }}>
                      {isTr ? "Yakalanan Sızıntı Kesiti" : "Captured Leak Snippet"}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(leak.leak_sample, `leak-${idx}`)}
                      className={`sec-copy-btn ${copiedId === `leak-${idx}` ? "is-copied" : ""}`}
                    >
                      {copiedId === `leak-${idx}`
                        ? isTr
                          ? "Kopyalandı!"
                          : "Copied!"
                        : isTr
                        ? "Kopyala"
                        : "Copy"}
                    </button>
                  </div>
                  <pre className="sec-pre" style={{ color: "#fda4af" }}>
                    {leak.leak_sample}
                  </pre>
                </div>

                <div className="sec-callout sec-callout--info">
                  <strong>💡 {isTr ? "Önerilen Çözüm:" : "Remediation:"}</strong>{" "}
                  {leak.remediation}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 2: YAVAŞ SORGULAR & N+1 ── */}
      {activeTab === "SLOW_QUERIES" && (
        <div className="sec-stack">
          {r.slow_queries.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">⚡</span>
              <h4>{isTr ? "Tüm Veritabanı Çağrıları Hızlı" : "All Database Endpoints Fast"}</h4>
              <p>
                {isTr
                  ? "Hiçbir uç nokta 800ms SLA eşiğini aşmadı ve N+1 sorgu paternine rastlanmadı."
                  : "No queries breached the 800ms SLA threshold and no N+1 query patterns found."}
              </p>
            </div>
          ) : (
            r.slow_queries.map((q, idx) => (
              <div key={idx} className="sec-card sec-card--warn">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span className="sec-mono-chip">{q.method}</span>
                    <h4 className="sec-card-title" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      {q.endpoint}
                    </h4>
                  </div>
                  <span
                    className={`sec-badge ${
                      q.severity === "CRITICAL" ? "sec-badge--danger" : "sec-badge--warn"
                    }`}
                  >
                    ⏱️ {q.observed_latency_ms} ms
                  </span>
                </div>

                <div className="sec-kv-grid">
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">
                      {isTr ? "Şüpheli Darboğaz" : "Suspected Cause"}
                    </div>
                    <div className="sec-kv-val is-warn">{q.suspected_cause}</div>
                  </div>
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">
                      {isTr ? "Sorgu Kalıbı İpucu" : "Query Pattern Hint"}
                    </div>
                    <div className="sec-kv-val is-info">{q.query_pattern_hint || "N/A"}</div>
                  </div>
                </div>

                <div className="sec-callout sec-callout--fix">
                  <strong>🚀 {isTr ? "ORM / İndeks İyileştirmesi:" : "ORM Optimization:"}</strong>{" "}
                  {q.orm_fix_recommendation}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 3: ZAMAN BAZLI PROBLAMA ── */}
      {activeTab === "TIME_PROBES" && (
        <div className="sec-stack">
          {r.time_probes.map((probe, idx) => (
            <div
              key={idx}
              className={`sec-card ${probe.status === "SAFE" ? "sec-card--ok" : "sec-card--danger"}`}
            >
              <div className="sec-card-header">
                <div>
                  <h4 className="sec-card-title">{probe.probe_name}</h4>
                  <div className="sec-mono-chip" style={{ marginTop: 6 }}>
                    {probe.endpoint}
                  </div>
                </div>
                <span
                  className={`sec-badge ${
                    probe.status === "SAFE" ? "sec-badge--ok" : "sec-badge--danger"
                  }`}
                >
                  {probe.status === "SAFE"
                    ? isTr
                      ? "✅ Korumalı (Safe)"
                      : "✅ Safe"
                    : isTr
                    ? "⚠️ Gecikme Şüphesi"
                    : "⚠️ Latency Spike"}
                </span>
              </div>

              <div className="sec-grid-3">
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Taban Süre" : "Baseline"}</div>
                  <div className="sec-kv-val">{probe.baseline_latency_ms} ms</div>
                </div>
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Prob Süresi" : "Probed"}</div>
                  <div className="sec-kv-val is-info">{probe.probed_latency_ms} ms</div>
                </div>
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Gecikme Farkı" : "Delta"}</div>
                  <div
                    className={`sec-kv-val ${
                      probe.latency_delta_ms > 1200 ? "is-danger" : "is-ok"
                    }`}
                  >
                    +{probe.latency_delta_ms} ms
                  </div>
                </div>
              </div>

              <p className="sec-card-desc">{probe.detail}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── TAB 4: ORM & İNDEKS ÇÖZÜM REHBERİ ── */}
      {activeTab === "ORM_FIXES" && (
        <div className="sec-stack">
          <div className="sec-card">
            <h4 className="sec-card-title">
              📚 {isTr ? "ORM ve Veritabanı Optimizasyon Önerileri" : "Enterprise ORM Standards"}
            </h4>
            <div className="sec-checklist">
              {r.orm_recommendations.map((rec, i) => (
                <div key={i} className="sec-check-item">
                  <span className="sec-check-icon is-ok">✓</span>
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>⚡</span>
                <span>
                  {isTr
                    ? "PostgreSQL İndeks & SQLAlchemy Eager Loading Örneği"
                    : "PostgreSQL Index & SQLAlchemy Eager Loading"}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(ORM_SQL_SNIPPET, "orm-sql")}
                className={`sec-copy-btn ${copiedId === "orm-sql" ? "is-copied" : ""}`}
              >
                {copiedId === "orm-sql"
                  ? isTr
                    ? "Kopyalandı!"
                    : "Copied!"
                  : isTr
                  ? "Kodu Kopyala"
                  : "Copy Code"}
              </button>
            </div>
            <pre className="sec-pre">{ORM_SQL_SNIPPET}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
