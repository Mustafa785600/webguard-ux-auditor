"use client";

import { useState } from "react";
import type { ChaosResilienceReport, ChaosExperimentResult, ChaosVerdict } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface ChaosEngineeringViewProps {
  report?: ChaosResilienceReport | null;
  lang?: Language;
}

const VERDICT_CONFIG: Record<
  ChaosVerdict,
  { labelTr: string; labelEn: string; icon: string; badgeClass: string; cardClass: string }
> = {
  RESILIENT: {
    labelTr: "Dirençli (Pass)",
    labelEn: "Resilient (Graceful)",
    icon: "🛡️",
    badgeClass: "sec-badge--ok",
    cardClass: "sec-card--ok",
  },
  DEGRADED: {
    labelTr: "Kısmi Bozulma",
    labelEn: "Degraded Experience",
    icon: "⚠️",
    badgeClass: "sec-badge--warn",
    cardClass: "sec-card--warn",
  },
  CRASH_UNHANDLED: {
    labelTr: "JS Çöküşü",
    labelEn: "Unhandled JS Crash",
    icon: "💥",
    badgeClass: "sec-badge--danger",
    cardClass: "sec-card--danger",
  },
  WHITE_SCREEN_OF_DEATH: {
    labelTr: "Beyaz Ekran (WSOD)",
    labelEn: "White Screen of Death",
    icon: "☠️",
    badgeClass: "sec-badge--danger",
    cardClass: "sec-card--danger",
  },
};

const ERROR_BOUNDARY_SNIPPET = `// React Error Boundary Örneği
<ErrorBoundary fallback={<OfflineFallback />}>
  <UserProfileAndOrders />
</ErrorBoundary>`;

const RETRY_SNIPPET = `// Axios / Fetch Üstel Geri Çekilme (Exponential Backoff)
axiosRetry(axios, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (e) => e.response?.status === 500
});`;

export default function ChaosEngineeringView({
  report,
  lang = "tr",
}: ChaosEngineeringViewProps) {
  const isTr = lang === "tr";
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">💥</span>
        <h3>{isTr ? "Kaos Mühendisliği Verisi Bulunamadı" : "No Chaos Engineering Data Available"}</h3>
        <p>
          {isTr
            ? "Bu tarama için ağ hata enjeksiyonu denetimi henüz yürütülmedi veya hedef sunucuya erişilemedi."
            : "Chaos fault injection audit was not executed for this scan or target was unreachable."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.chaos_resilience_score >= 85
      ? "is-ok"
      : r.chaos_resilience_score >= 60
      ? "is-warn"
      : "is-danger";

  function handleCopy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık ve Kaos Dayanıklılık Skoru ── */}
      <div className="sec-hero sec-hero--rose">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">💥</span>
              <h2 className="sec-title">
                {isTr
                  ? "Kaos Mühendisliği ve Ağ Hata Enjeksiyonu"
                  : "Chaos Engineering & API Fault Injection"}
              </h2>
              <span className="sec-std-pill">Netflix Chaos &amp; WSOD Guard</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "Arka plan API çağrılarına kontrollü HTTP 500 hataları, gecikme sıçramaları ve bozuk JSON enjekte edilerek arayüzün beyaz ekrana (WSOD) düşüp düşmediği ölçülür."
                : "Injects controlled HTTP 500 faults, latency spikes, and corrupted JSON into background APIs to verify frontend fault tolerance."}
            </p>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${scoreTone}`}>
                {r.chaos_resilience_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "Kaos Direnci" : "Chaos Score"}</div>
            </div>

            <div className="sec-mini-stats">
              <div className="sec-mini-stat sec-mini-stat--ok">
                <span>🛡️</span>
                <span>
                  {r.resilient_experiments} {isTr ? "Dirençli" : "Resilient"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${r.degraded_experiments > 0 ? "sec-mini-stat--warn" : ""}`}
              >
                <span>⚠️</span>
                <span>
                  {r.degraded_experiments} {isTr ? "Kısmi" : "Degraded"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${r.crashed_experiments > 0 ? "sec-mini-stat--danger" : ""}`}
              >
                <span>💥</span>
                <span>
                  {r.crashed_experiments} {isTr ? "JS Çöküşü" : "JS Crash"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${r.white_screens_count > 0 ? "sec-mini-stat--danger" : ""}`}
              >
                <span>☠️</span>
                <span>
                  {r.white_screens_count} {isTr ? "Beyaz Ekran" : "WSOD"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Kaos Deney Kartları ── */}
      <div className="sec-grid-2">
        {r.experiments.map((exp: ChaosExperimentResult) => {
          const cfg = VERDICT_CONFIG[exp.verdict] || VERDICT_CONFIG.RESILIENT;
          const isSelected = selectedId === exp.experiment_id;

          return (
            <div
              key={exp.experiment_id}
              onClick={() => setSelectedId(isSelected ? null : exp.experiment_id)}
              className={`sec-card sec-card--clickable ${cfg.cardClass} ${
                isSelected ? "sec-card--selected" : ""
              }`}
            >
              <div className="sec-card-header">
                <div className="sec-card-title-wrap">
                  <span>{cfg.icon}</span>
                  <div>
                    <h3 className="sec-card-title">{exp.name}</h3>
                    <div className="sec-mono-chip" style={{ marginTop: 4 }}>
                      {exp.target_pattern} • {exp.duration_ms} ms
                    </div>
                  </div>
                </div>
                <span className={`sec-badge ${cfg.badgeClass}`}>
                  {isTr ? cfg.labelTr : cfg.labelEn}
                </span>
              </div>

              <div className="sec-kv-grid">
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Enjekte Edilen Arıza" : "Injected Fault"}</div>
                  <div className="sec-kv-val">{exp.injected_fault_description}</div>
                </div>
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Arayüz Tepkisi" : "UI Reaction"}</div>
                  <div className="sec-kv-val is-info">{exp.ui_reaction}</div>
                </div>
              </div>

              {exp.js_exceptions && exp.js_exceptions.length > 0 && (
                <div className="sec-callout sec-callout--danger">
                  <strong>⚠️ {isTr ? "İstemci İstisnası:" : "Client Exception:"}</strong>{" "}
                  <code>{exp.js_exceptions[0]}</code>
                </div>
              )}

              {exp.white_screen_detected && (
                <div className="sec-callout sec-callout--danger">
                  <strong>🚨 {isTr ? "Kritik Hata:" : "Critical:"}</strong>{" "}
                  {isTr
                    ? "Sayfa tamamen beyaz ekrana (WSOD) düştü!"
                    : "Page suffered a White Screen of Death (WSOD)!"}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── 3. Kurumsal SRE & Dayanıklılık Şablonları ── */}
      <div className="sec-grid-2">
        <div className="sec-code-card">
          <div className="sec-code-head">
            <h4>
              <span>🛡️</span>
              <span>React / Vue Error Boundary</span>
            </h4>
            <button
              type="button"
              onClick={() => handleCopy(ERROR_BOUNDARY_SNIPPET, "err-boundary")}
              className={`sec-copy-btn ${copiedKey === "err-boundary" ? "is-copied" : ""}`}
            >
              {copiedKey === "err-boundary"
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
              ? "Kritik bileşenleri Error Boundary ile sararak beyaz ekran (WSOD) çöküşlerini engelleyin."
              : "Wrap critical UI trees in Error Boundaries to prevent White Screen crashes."}
          </p>
          <pre className="sec-pre">{ERROR_BOUNDARY_SNIPPET}</pre>
        </div>

        <div className="sec-code-card">
          <div className="sec-code-head">
            <h4>
              <span>🔌</span>
              <span>Circuit Breaker &amp; Retry</span>
            </h4>
            <button
              type="button"
              onClick={() => handleCopy(RETRY_SNIPPET, "retry")}
              className={`sec-copy-btn ${copiedKey === "retry" ? "is-copied" : ""}`}
            >
              {copiedKey === "retry"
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
              ? "Geçici 500 hatalarında ve ağ kopmalarında üstel geri çekilme (exponential backoff) uygulayın."
              : "Apply exponential backoff retries during transient 500 errors or timeouts."}
          </p>
          <pre className="sec-pre">{RETRY_SNIPPET}</pre>
        </div>
      </div>
    </div>
  );
}
