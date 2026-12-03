"use client";

import { useState } from "react";
import type { MemoryLeakReport } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface MemoryLeakViewProps {
  report?: MemoryLeakReport | null;
  lang?: Language;
}

const USE_EVENT_LISTENER_SNIPPET = `import { useEffect, useRef } from "react";

export function useEventListener<K extends keyof WindowEventMap>(
  eventName: K,
  handler: (event: WindowEventMap[K]) => void,
  element = typeof window !== "undefined" ? window : null
) {
  const savedHandler = useRef(handler);
  useEffect(() => {
    savedHandler.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!element?.addEventListener) return;
    const eventListener = (event: Event) => savedHandler.current(event as WindowEventMap[K]);
    element.addEventListener(eventName, eventListener);
    return () => element.removeEventListener(eventName, eventListener);
  }, [eventName, element]);
}`;

const WEAKMAP_SNIPPET = `// DOM elemanları silindiğinde bellekte asılı kalmasını önler:
const elementMetadataCache = new WeakMap<HTMLElement, { scrollPos: number }>();

function cacheElementState(node: HTMLElement) {
  elementMetadataCache.set(node, { scrollPos: window.scrollY });
  // Node DOM'dan söküldüğünde WeakMap otomatik GC tarafından toplanır.
}`;

export default function MemoryLeakView({
  report,
  lang = "tr",
}: MemoryLeakViewProps) {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<
    "LEAKS" | "DETACHED_DOM" | "LISTENERS" | "REMEDIATION_GUIDE"
  >("LEAKS");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🧠</span>
        <h3>
          {isTr
            ? "Bellek ve DOM Sızıntı Denetim Verisi Bulunamadı"
            : "No Memory & DOM Leak Profiling Data Available"}
        </h3>
        <p>
          {isTr
            ? "Bu tarama için SPA bellek tüketimi, kopuk DOM ağaçları ve temizlenmemiş dinleyiciler henüz analiz edilmedi."
            : "SPA memory consumption, detached DOM trees, and uncleaned event listeners have not been profiled yet."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.memory_health_score >= 85
      ? "is-ok"
      : r.memory_health_score >= 65
      ? "is-warn"
      : "is-danger";

  const growthBadge =
    r.heap_metrics.growth_rate_status === "HEALTHY"
      ? "sec-badge--ok"
      : r.heap_metrics.growth_rate_status === "MODERATE_RISK"
      ? "sec-badge--warn"
      : "sec-badge--danger";

  const growthText =
    r.heap_metrics.growth_rate_status === "HEALTHY"
      ? isTr
        ? "Sağlıklı (Dengeli GC)"
        : "Healthy GC"
      : r.heap_metrics.growth_rate_status === "MODERATE_RISK"
      ? isTr
        ? "Orta Risk (+Büyüme)"
        : "Moderate Growth"
      : isTr
      ? "Kritik Büyüme (Bloat)"
      : "Critical Growth";

  function handleCopy(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık, Skor & 4 Bellek KPI Kartı ── */}
      <div className="sec-hero sec-hero--indigo">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🧠</span>
              <h2 className="sec-title">
                {isTr ? "SPA Bellek ve DOM Sızıntı Radarı" : "SPA Memory & DOM Leak Profiler"}
              </h2>
              <span className="sec-std-pill">Chrome Memory &amp; W3C</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "React / Next.js / Vue uygulamalarında bileşen kapandıktan sonra bellekte asılı kalan kopuk DOM düğümlerini, temizlenmemiş dinleyicileri ve JS Heap büyümesini tespit eder."
                : "Detects detached DOM nodes, dangling event listeners, uncleaned timers, and unbounded JS Heap growth in SPAs."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">{isTr ? "Heap Durumu:" : "Heap Status:"}</span>
              <span className={`sec-badge ${growthBadge}`}>{growthText}</span>
              <span className="sec-chip-label">{isTr ? "Büyüme Hızı:" : "Growth Delta:"}</span>
              <span className="sec-mono-chip">
                +{r.heap_metrics.heap_growth_delta_mb} MB / {isTr ? "Gezinme" : "Navigation"}
              </span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box" style={{ borderRight: "none", paddingRight: 0 }}>
              <div className={`sec-score-val ${scoreTone}`}>
                {r.memory_health_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">
                {r.total_leaks_count === 0
                  ? isTr
                    ? "Temiz GC"
                    : "Clean GC"
                  : `${r.total_leaks_count} ${isTr ? "Sızıntı" : "Leaks"}`}
              </div>
            </div>
          </div>
        </div>

        <div className="sec-kpi-grid">
          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Kullanılan JS Heap" : "Used JS Heap"}</span>
              <span>{r.heap_metrics.used_js_heap_size_mb} MB</span>
            </div>
            <div className="sec-kpi-val is-info">
              {r.heap_metrics.heap_utilization_pct}%{" "}
              <span className="sec-score-denom">/ {r.heap_metrics.total_js_heap_size_mb} MB</span>
            </div>
            <div className="sec-progress-track">
              <div
                className={`sec-progress-fill ${
                  r.heap_metrics.heap_utilization_pct > 75 ? "is-danger" : ""
                }`}
                style={{ width: `${Math.min(100, r.heap_metrics.heap_utilization_pct)}%` }}
              />
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Kopuk DOM Düğümü" : "Detached DOM"}</span>
              <span>🌲</span>
            </div>
            <div className={`sec-kpi-val ${r.detached_dom_nodes_count > 0 ? "is-warn" : "is-ok"}`}>
              {r.detached_dom_nodes_count > 0
                ? `${r.detached_dom_nodes_count} ${isTr ? "Düğüm" : "Nodes"}`
                : isTr
                ? "0 (Temiz)"
                : "0 (Clean)"}
            </div>
            <div className="sec-kpi-hint">
              {r.detached_clusters.length} {isTr ? "farklı portal kümesi" : "clusters"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Yetim Dinleyiciler" : "Dangling Listeners"}</span>
              <span>🎧</span>
            </div>
            <div
              className={`sec-kpi-val ${r.dangling_listeners_count > 0 ? "is-danger" : "is-ok"}`}
            >
              {r.dangling_listeners_count > 0
                ? `${r.dangling_listeners_count} ${isTr ? "Temizlenmemiş" : "Uncleaned"}`
                : isTr
                ? "0 (Dengeli)"
                : "0 (Clean)"}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "window/document dinleyicileri" : "Global event bindings"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Açık Zamanlayıcılar" : "Active Timers"}</span>
              <span>⏲️</span>
            </div>
            <div className={`sec-kpi-val ${r.uncleaned_timers_count > 0 ? "is-warn" : "is-ok"}`}>
              {r.uncleaned_timers_count > 0
                ? `${r.uncleaned_timers_count} setInterval`
                : isTr
                ? "Tümü Temiz"
                : "All Cleared"}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "Periyodik polling döngüleri" : "Polling loop cycles"}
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
          <span>⚠️ {isTr ? "Tespit Edilen Sızıntılar" : "Detected Leaks"}</span>
          <span className="sec-tab-count">{r.leaks.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("DETACHED_DOM")}
          className={`sec-tab-btn ${activeTab === "DETACHED_DOM" ? "is-active" : ""}`}
        >
          <span>🌲 {isTr ? "Kopuk DOM Ağaçları" : "Detached DOM"}</span>
          <span className="sec-tab-count">{r.detached_clusters.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("LISTENERS")}
          className={`sec-tab-btn ${activeTab === "LISTENERS" ? "is-active" : ""}`}
        >
          <span>🎧 {isTr ? "Yetim Dinleyiciler" : "Listeners"}</span>
          <span className="sec-tab-count">{r.dangling_listeners.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("REMEDIATION_GUIDE")}
          className={`sec-tab-btn ${activeTab === "REMEDIATION_GUIDE" ? "is-active" : ""}`}
        >
          <span>🛠️ {isTr ? "React/Next.js Çözüm Rehberi" : "Remediation Recipes"}</span>
        </button>
      </div>

      {/* ── TAB 1: TESPİT EDİLEN SIZINTILAR ── */}
      {activeTab === "LEAKS" && (
        <div className="sec-stack">
          {r.leaks.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">✨</span>
              <h4>{isTr ? "Hiçbir Bellek Sızıntısı Tespit Edilmedi" : "No Memory Leaks Detected"}</h4>
              <p>
                {isTr
                  ? "Tüm event listener'lar, zamanlayıcılar ve DOM referansları temiz şekilde yönetiliyor."
                  : "All event listeners, timers, and DOM references are cleaned up cleanly."}
              </p>
            </div>
          ) : (
            r.leaks.map((leak, idx) => (
              <div
                key={idx}
                className={`sec-card ${
                  leak.severity === "CRITICAL" || leak.severity === "HIGH"
                    ? "sec-card--danger"
                    : "sec-card--warn"
                }`}
              >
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
                    <h4 className="sec-card-title">{leak.title}</h4>
                  </div>
                  {leak.component_or_symbol && (
                    <span className="sec-mono-chip">{leak.component_or_symbol}</span>
                  )}
                </div>

                <p className="sec-card-desc">{leak.impact_explanation}</p>

                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Metrik Kanıtı" : "Metric Evidence"}</div>
                  <div className="sec-kv-val is-info">{leak.metric_snippet}</div>
                </div>

                {leak.remediation && (
                  <div className="sec-callout sec-callout--fix">
                    <strong>💡 {isTr ? "Çözüm Önerisi:" : "Remediation:"}</strong>{" "}
                    {leak.remediation}
                  </div>
                )}

                {leak.code_fix_template && (
                  <div className="sec-code-card">
                    <div className="sec-code-head">
                      <div className="sec-kv-label" style={{ margin: 0 }}>
                        {isTr ? "Önerilen Düzeltme Kodu" : "Recommended Code Fix"}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(leak.code_fix_template!, `leak-${idx}`)}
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
                    <pre className="sec-pre">{leak.code_fix_template}</pre>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 2: KOPUK DOM AĞAÇLARI ── */}
      {activeTab === "DETACHED_DOM" && (
        <div className="sec-stack">
          <div className="sec-callout sec-callout--info">
            {isTr
              ? "Kopuk DOM düğümleri, ekrandan silindiği halde JS referansları nedeniyle Garbage Collector tarafından temizlenemeyen hayalet öğelerdir."
              : "Detached DOM nodes remain in memory when JS closures or global listeners retain references to removed elements."}
          </div>

          {r.detached_clusters.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">🌲</span>
              <h4>{isTr ? "Kopuk DOM Kümesi Bulunmadı" : "No Detached DOM Clusters"}</h4>
            </div>
          ) : (
            <div className="sec-grid-2">
              {r.detached_clusters.map((cluster, idx) => (
                <div key={idx} className="sec-card">
                  <div className="sec-card-header">
                    <span className="sec-mono-chip">&lt;{cluster.tag_name}&gt;</span>
                    <span className="sec-badge sec-badge--warn">
                      ~{cluster.count} {isTr ? "Düğüm" : "Nodes"}
                    </span>
                  </div>
                  <p className="sec-card-desc">{cluster.description}</p>
                  <div className="sec-kv-grid">
                    <div className="sec-kv-box">
                      <div className="sec-kv-label">{isTr ? "Bileşen" : "Component"}</div>
                      <div className="sec-kv-val">{cluster.suspected_component || "Generic"}</div>
                    </div>
                    <div className="sec-kv-box">
                      <div className="sec-kv-label">{isTr ? "Tutulan Bellek" : "Retained"}</div>
                      <div className="sec-kv-val is-info">
                        ~{(cluster.retained_size_bytes_est / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: YETİM DİNLEYİCİLER ── */}
      {activeTab === "LISTENERS" && (
        <div className="sec-stack">
          <div className="sec-callout sec-callout--info">
            {isTr
              ? "useEffect içinde eklenen window.addEventListener dinleyicileri return ile kaldırılmazsa her sayfa geçişinde bellekte birikir."
              : "Failing to return removeEventListener in React useEffect causes listener accumulation across navigations."}
          </div>

          {r.dangling_listeners.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">🎧</span>
              <h4>{isTr ? "Yetim Dinleyici Tespit Edilmedi" : "No Dangling Listeners"}</h4>
            </div>
          ) : (
            r.dangling_listeners.map((item, idx) => (
              <div key={idx} className="sec-card sec-card--warn">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span className="sec-badge sec-badge--danger">
                      {item.target_object}.{item.event_type}
                    </span>
                    <span className="sec-card-desc">
                      ({item.detected_count} {isTr ? "Temizlenmemiş Dinleyici" : "Uncleaned"})
                    </span>
                  </div>
                  <span className="sec-mono-chip">{item.suspected_pattern}</span>
                </div>

                <div className="sec-code-card">
                  <div className="sec-code-head">
                    <div className="sec-kv-label" style={{ margin: 0 }}>
                      {isTr ? "Temizleme Kodu" : "Cleanup Fix"}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.remediation_code, `listener-${idx}`)}
                      className={`sec-copy-btn ${
                        copiedId === `listener-${idx}` ? "is-copied" : ""
                      }`}
                    >
                      {copiedId === `listener-${idx}`
                        ? isTr
                          ? "Kopyalandı!"
                          : "Copied!"
                        : isTr
                        ? "Kopyala"
                        : "Copy"}
                    </button>
                  </div>
                  <pre className="sec-pre">{item.remediation_code}</pre>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 4: REACT / NEXT.JS ÇÖZÜM REHBERİ ── */}
      {activeTab === "REMEDIATION_GUIDE" && (
        <div className="sec-stack">
          <div className="sec-card">
            <h4 className="sec-card-title">
              🛡️ {isTr ? "Kurumsal Bellek İyileştirme İlkeleri" : "Enterprise Memory Best Practices"}
            </h4>
            <div className="sec-checklist">
              {r.remediation_recipes.map((recipe, idx) => (
                <div key={idx} className="sec-check-item">
                  <span className="sec-check-icon is-ok">✓</span>
                  <span>{recipe}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>⚡</span>
                <span>
                  {isTr ? "Güvenli Özel Hook: useEventListener" : "Safe Hook: useEventListener"}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(USE_EVENT_LISTENER_SNIPPET, "hook-listener")}
                className={`sec-copy-btn ${copiedId === "hook-listener" ? "is-copied" : ""}`}
              >
                {copiedId === "hook-listener"
                  ? isTr
                    ? "Kopyalandı!"
                    : "Copied!"
                  : isTr
                  ? "Kopyala"
                  : "Copy"}
              </button>
            </div>
            <pre className="sec-pre">{USE_EVENT_LISTENER_SNIPPET}</pre>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🧹</span>
                <span>
                  {isTr
                    ? "WeakMap ile Güvenli DOM Önbellekleme"
                    : "Safe DOM Caching with WeakMap"}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(WEAKMAP_SNIPPET, "weakmap")}
                className={`sec-copy-btn ${copiedId === "weakmap" ? "is-copied" : ""}`}
              >
                {copiedId === "weakmap"
                  ? isTr
                    ? "Kopyalandı!"
                    : "Copied!"
                  : isTr
                  ? "Kopyala"
                  : "Copy"}
              </button>
            </div>
            <pre className="sec-pre">{WEAKMAP_SNIPPET}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
