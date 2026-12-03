"use client";

import React, { useState } from "react";
import { SEOStructuredDataReport } from "../types/scan";

interface SEOStructuredDataViewProps {
  report?: SEOStructuredDataReport;
  lang?: string;
}

export default function SEOStructuredDataView({
  report,
  lang = "tr",
}: SEOStructuredDataViewProps) {
  const isTr = lang === "tr";
  const [activeSubTab, setActiveSubTab] = useState<
    "PREVIEWS" | "TAGS" | "SCHEMA" | "DEFECTS" | "CODE"
  >("PREVIEWS");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("Google SERP");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [defectFilter, setDefectFilter] = useState<string>("ALL");

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🏷️</span>
        <h3>{isTr ? "SEO & Yapısal Veri Raporu Bulunamadı" : "No SEO Report Available"}</h3>
        <p>
          {isTr
            ? "Bu tarama için SEO ve yapısal veri raporu henüz oluşturulmadı."
            : "SEO and structured data analysis has not been generated for this scan yet."}
        </p>
      </div>
    );
  }

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const scoreTone =
    report.seo_health_score >= 90
      ? "is-ok"
      : report.seo_health_score >= 70
      ? "is-warn"
      : "is-danger";

  const getSeverityBadge = (sev: string) => {
    if (sev === "CRITICAL") return "sec-badge--danger";
    if (sev === "HIGH") return "sec-badge--warn";
    if (sev === "MEDIUM") return "sec-badge--info";
    return "sec-badge--ok";
  };

  const filteredDefects = report.defects.filter((d) => {
    if (defectFilter === "ALL") return true;
    return d.severity === defectFilter;
  });

  const currentPreview =
    report.social_previews.find((p) => p.platform === selectedPlatform) || report.social_previews[0];

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık & 4 KPI Kartı ── */}
      <div className="sec-hero sec-hero--sky">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🏷️</span>
              <h2 className="sec-title">
                {isTr
                  ? "SEO & Sosyal Paylaşım Yapısal Veri"
                  : "SEO & Structured Data Auditor"}
              </h2>
              {report.google_rich_result_eligible ? (
                <span className="sec-badge sec-badge--ok">
                  ✓ {isTr ? "Zengin Sonuçlara Uygun" : "Rich Results Ready"}
                </span>
              ) : (
                <span className="sec-badge sec-badge--warn">
                  ⚠️ {isTr ? "Zengin Sonuç Eksikleri Var" : "Rich Result Gaps"}
                </span>
              )}
            </div>

            <p className="sec-desc">
              {isTr
                ? "Google Rich Results, Schema.org (JSON-LD), OpenGraph ve Twitter Card etiketlerinin doğruluğunu ve sosyal kart önizlemelerini denetler."
                : "Audits Google Rich Results, Schema.org JSON-LD, OpenGraph, and Twitter Cards with live social card previews."}
            </p>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box" style={{ borderRight: "none", paddingRight: 0 }}>
              <div className={`sec-score-val ${scoreTone}`}>
                {report.seo_health_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "SEO Sağlığı" : "SEO Score"}</div>
            </div>
          </div>
        </div>

        <div className="sec-kpi-grid">
          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Schema.org {isTr ? "Varlıkları" : "Entities"}</span>
              <span>🧩</span>
            </div>
            <div className="sec-kpi-val is-info">{report.schema_entities.length}</div>
            <div className="sec-kpi-hint">
              {report.schema_entities.map((e) => e.schema_type).join(", ") ||
                (isTr ? "Tanımlanmadı" : "None")}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Toplam Kusur" : "Total Defects"}</span>
              <span>⚠️</span>
            </div>
            <div
              className={`sec-kpi-val ${report.total_defects_count > 0 ? "is-danger" : "is-ok"}`}
            >
              {report.total_defects_count}
            </div>
            <div className="sec-kpi-hint">
              {report.defects.filter((d) => d.severity === "HIGH" || d.severity === "CRITICAL").length}{" "}
              {isTr ? "Kritik / Yüksek" : "Critical / High"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Sosyal Etiketler" : "Social Tags"}</span>
              <span>📱</span>
            </div>
            <div className="sec-kpi-val">
              {Object.keys(report.open_graph_tags).length +
                Object.keys(report.twitter_tags).length}
            </div>
            <div className="sec-kpi-hint">
              {Object.keys(report.open_graph_tags).length} OG •{" "}
              {Object.keys(report.twitter_tags).length} Twitter
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Canonical &amp; Robots</span>
              <span>🤖</span>
            </div>
            <div className={`sec-kpi-val ${report.canonical_url ? "is-ok" : "is-warn"}`}>
              {report.canonical_url ? (isTr ? "Tanımlı" : "Defined") : isTr ? "Eksik" : "Missing"}
            </div>
            <div className="sec-kpi-hint">
              {report.meta_robots || "index, follow"}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Alt Sekme Barı ── */}
      <div className="sec-tabs">
        <button
          type="button"
          onClick={() => setActiveSubTab("PREVIEWS")}
          className={`sec-tab-btn ${activeSubTab === "PREVIEWS" ? "is-active" : ""}`}
        >
          <span>📱 {isTr ? "Sosyal Önizleme & SERP" : "Social Previews"}</span>
          <span className="sec-tab-count">{report.social_previews.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("TAGS")}
          className={`sec-tab-btn ${activeSubTab === "TAGS" ? "is-active" : ""}`}
        >
          <span>📊 {isTr ? "Meta & Etiketler" : "Meta Tags"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("SCHEMA")}
          className={`sec-tab-btn ${activeSubTab === "SCHEMA" ? "is-active" : ""}`}
        >
          <span>🧩 JSON-LD</span>
          <span className="sec-tab-count">{report.schema_entities.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("DEFECTS")}
          className={`sec-tab-btn ${activeSubTab === "DEFECTS" ? "is-active" : ""}`}
        >
          <span>⚠️ {isTr ? "Kusurlar" : "Defects"}</span>
          <span className="sec-tab-count">{report.defects.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("CODE")}
          className={`sec-tab-btn ${activeSubTab === "CODE" ? "is-active" : ""}`}
        >
          <span>💻 {isTr ? "Hazır Kod Şablonları" : "Templates"}</span>
        </button>
      </div>

      {/* ── TAB 1: SOSYAL ÖNİZLEME & SERP ── */}
      {activeSubTab === "PREVIEWS" && currentPreview && (
        <div className="sec-card">
          <div className="sec-card-header">
            <div>
              <h3 className="sec-card-title">
                {isTr ? "Sosyal Paylaşım & SERP Simülatörü" : "Social & SERP Preview"}
              </h3>
              <p className="sec-card-desc">
                {isTr
                  ? "Bağlantınız Google'da veya sosyal ağlarda paylaşıldığında nasıl göründüğünü inceler."
                  : "Previews how your link renders across Google SERP and social platforms."}
              </p>
            </div>

            <div className="sec-filter-row">
              {report.social_previews.map((preview) => (
                <button
                  key={preview.platform}
                  type="button"
                  onClick={() => setSelectedPlatform(preview.platform)}
                  className={`sec-filter-btn ${
                    selectedPlatform === preview.platform ? "is-active" : ""
                  }`}
                >
                  {preview.platform}
                </button>
              ))}
            </div>
          </div>

          <div className="seo-preview-wrap">
            {selectedPlatform === "Google SERP" && (
              <div className="seo-serp-card">
                <div style={{ fontSize: 12, color: "#9aa0a6" }}>
                  🌐 {currentPreview.display_url} › index
                </div>
                <div style={{ fontSize: 18, fontWeight: 500, color: "#8ab4f8" }}>
                  {currentPreview.title}
                </div>
                <div style={{ fontSize: 13, color: "#bdc1c6", lineHeight: 1.5 }}>
                  {currentPreview.description}
                </div>
              </div>
            )}

            {selectedPlatform === "Facebook / LinkedIn" && (
              <div className="seo-og-card">
                <div className="seo-img-banner">
                  {currentPreview.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={currentPreview.image_url} alt={currentPreview.title} />
                  ) : (
                    <span style={{ fontSize: 12, color: "#94a3b8" }}>
                      ⚠️ {isTr ? "og:image bulunamadı" : "Missing og:image"}
                    </span>
                  )}
                </div>
                <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ fontSize: 11, color: "#b0b3b8", textTransform: "uppercase" }}>
                    {currentPreview.display_url}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#e4e6eb" }}>
                    {currentPreview.title}
                  </div>
                  <div style={{ fontSize: 12, color: "#b0b3b8" }}>{currentPreview.description}</div>
                </div>
              </div>
            )}

            {selectedPlatform === "Twitter / X" && (
              <div className="seo-x-card">
                <div className="seo-img-banner" style={{ height: 170 }}>
                  {currentPreview.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={currentPreview.image_url} alt={currentPreview.title} />
                  ) : (
                    <span style={{ fontSize: 12, color: "#94a3b8" }}>
                      ⚠️ {isTr ? "twitter:image eksik" : "Missing twitter:image"}
                    </span>
                  )}
                </div>
                <div style={{ padding: "10px 14px", display: "flex", flexDirection: "column", gap: 3 }}>
                  <div style={{ fontSize: 11, color: "#71767b" }}>{currentPreview.display_url}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#e7e9ea" }}>
                    {currentPreview.title}
                  </div>
                  <div style={{ fontSize: 12, color: "#71767b" }}>{currentPreview.description}</div>
                </div>
              </div>
            )}

            {selectedPlatform === "Slack / Discord" && (
              <div className="seo-slack-card">
                <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>
                  {currentPreview.display_url}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#22d3ee" }}>
                  {currentPreview.title}
                </div>
                <div style={{ fontSize: 12.5, color: "#cbd5e1", lineHeight: 1.5 }}>
                  {currentPreview.description}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: META & ETİKETLER ── */}
      {activeSubTab === "TAGS" && (
        <div className="sec-stack">
          <div className="sec-card">
            <h3 className="sec-card-title">
              {isTr ? "Temel İndeksleme Parametreleri" : "Core Indexing Parameters"}
            </h3>

            <div className="sec-grid-2">
              <div className="sec-kv-box">
                <div className="sec-card-header" style={{ marginBottom: 4 }}>
                  <div className="sec-kv-label" style={{ margin: 0 }}>Canonical URL</div>
                  <span className={`sec-badge ${report.canonical_url ? "sec-badge--ok" : "sec-badge--danger"}`}>
                    {report.canonical_url ? (isTr ? "✓ Tanımlı" : "✓ Defined") : isTr ? "✗ Eksik" : "✗ Missing"}
                  </span>
                </div>
                <div className="sec-kv-val is-info">
                  {report.canonical_url || (isTr ? "Tanımlanmamış" : "Not defined")}
                </div>
              </div>

              <div className="sec-kv-box">
                <div className="sec-card-header" style={{ marginBottom: 4 }}>
                  <div className="sec-kv-label" style={{ margin: 0 }}>Meta Robots</div>
                  <span
                    className={`sec-badge ${
                      report.meta_robots?.includes("noindex") ? "sec-badge--danger" : "sec-badge--ok"
                    }`}
                  >
                    {report.meta_robots || "index, follow"}
                  </span>
                </div>
                <div className="sec-card-desc">
                  {report.meta_robots?.includes("noindex")
                    ? isTr
                      ? "⚠️ noindex arama motorlarını engelliyor!"
                      : "⚠️ noindex blocks search engines!"
                    : isTr
                    ? "Sayfa dizine eklenmeye uygundur."
                    : "Page is indexable."}
                </div>
              </div>

              <div className="sec-kv-box">
                <div className="sec-card-header" style={{ marginBottom: 4 }}>
                  <div className="sec-kv-label" style={{ margin: 0 }}>&lt;title&gt; (30–60)</div>
                  <span className="sec-mono-chip">
                    {report.title_tag ? `${report.title_tag.length} ch` : "Eksik"}
                  </span>
                </div>
                <div className="sec-kv-val">{report.title_tag || "—"}</div>
                <div className="sec-progress-track">
                  <div
                    className="sec-progress-fill"
                    style={{
                      width: `${Math.min(100, ((report.title_tag?.length || 0) / 70) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="sec-kv-box">
                <div className="sec-card-header" style={{ marginBottom: 4 }}>
                  <div className="sec-kv-label" style={{ margin: 0 }}>Description (120–160)</div>
                  <span className="sec-mono-chip">
                    {report.meta_description ? `${report.meta_description.length} ch` : "Eksik"}
                  </span>
                </div>
                <div className="sec-kv-val">{report.meta_description || "—"}</div>
                <div className="sec-progress-track">
                  <div
                    className="sec-progress-fill"
                    style={{
                      width: `${Math.min(100, ((report.meta_description?.length || 0) / 165) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="sec-grid-2">
            <div className="sec-card">
              <div className="sec-card-header">
                <h4 className="sec-card-title">OpenGraph (og:*)</h4>
                <span className="sec-tab-count">{Object.keys(report.open_graph_tags).length}</span>
              </div>
              {Object.keys(report.open_graph_tags).length === 0 ? (
                <p className="sec-card-desc">Hiçbir og:* etiketi bulunamadı.</p>
              ) : (
                <div className="cb-call-list" style={{ maxHeight: 240 }}>
                  {Object.entries(report.open_graph_tags).map(([k, v]) => (
                    <div key={k} className="sec-kv-box">
                      <div className="sec-kv-label" style={{ color: "#a5b4fc" }}>og:{k}</div>
                      <div className="sec-kv-val">{v}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="sec-card">
              <div className="sec-card-header">
                <h4 className="sec-card-title">Twitter Card (twitter:*)</h4>
                <span className="sec-tab-count">{Object.keys(report.twitter_tags).length}</span>
              </div>
              {Object.keys(report.twitter_tags).length === 0 ? (
                <p className="sec-card-desc">Hiçbir twitter:* etiketi bulunamadı.</p>
              ) : (
                <div className="cb-call-list" style={{ maxHeight: 240 }}>
                  {Object.entries(report.twitter_tags).map(([k, v]) => (
                    <div key={k} className="sec-kv-box">
                      <div className="sec-kv-label" style={{ color: "#7dd3fc" }}>twitter:{k}</div>
                      <div className="sec-kv-val">{v}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: SCHEMA.ORG JSON-LD ── */}
      {activeSubTab === "SCHEMA" && (
        <div className="sec-stack">
          {report.schema_entities.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">🧩</span>
              <h4>{isTr ? "JSON-LD Bloğu Bulunamadı" : "No JSON-LD Blocks Found"}</h4>
              <p>
                {isTr
                  ? "Bu sayfada Schema.org yapısal veri bloğu bulunmadı."
                  : "No Schema.org JSON-LD scripts detected."}
              </p>
            </div>
          ) : (
            report.schema_entities.map((entity) => (
              <div
                key={entity.entity_id}
                className={`sec-card ${entity.is_valid ? "sec-card--ok" : "sec-card--danger"}`}
              >
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span>🧩</span>
                    <h4 className="sec-card-title">Schema.org / {entity.schema_type}</h4>
                    <span
                      className={`sec-badge ${entity.is_valid ? "sec-badge--ok" : "sec-badge--danger"}`}
                    >
                      {entity.is_valid ? "✓ Valid" : "✗ Hatalı"}
                    </span>
                  </div>
                  <span className="sec-mono-chip">{entity.entity_id}</span>
                </div>

                {entity.validation_errors.length > 0 && (
                  <div className="sec-callout sec-callout--danger">
                    {entity.validation_errors.join(" • ")}
                  </div>
                )}

                <pre className="sec-pre">{JSON.stringify(entity.raw_properties, null, 2)}</pre>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 4: KUSURLAR ── */}
      {activeSubTab === "DEFECTS" && (
        <div className="sec-stack">
          <div className="sec-toolbar">
            <span className="sec-chip-label">{isTr ? "Kritiklik:" : "Severity:"}</span>
            <div className="sec-filter-row">
              {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setDefectFilter(sev)}
                  className={`sec-filter-btn ${defectFilter === sev ? "is-active" : ""}`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          {filteredDefects.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">✓</span>
              <h4>{isTr ? "Seçili Filtrede SEO Kusuru Yok" : "No SEO Defects in Filter"}</h4>
            </div>
          ) : (
            filteredDefects.map((defect) => (
              <div key={defect.defect_id} className="sec-card sec-card--warn">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span className={`sec-badge ${getSeverityBadge(defect.severity)}`}>
                      {defect.severity}
                    </span>
                    <span className="sec-mono-chip">{defect.data_type}</span>
                    <h4 className="sec-card-title">{defect.title}</h4>
                  </div>
                  <span className="sec-mono-chip">{defect.defect_id}</span>
                </div>

                <p className="sec-card-desc">{defect.description}</p>

                <div className="sec-kv-grid">
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">{isTr ? "Mevcut Değer" : "Actual"}</div>
                    <div className="sec-kv-val is-danger">
                      {defect.actual_value || (isTr ? "Tanımsız" : "Undefined")}
                    </div>
                  </div>
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">{isTr ? "Beklenen Standart" : "Expected"}</div>
                    <div className="sec-kv-val is-ok">{defect.expected_format}</div>
                  </div>
                </div>

                <div className="sec-callout sec-callout--info">
                  <strong>💡 {isTr ? "Çözüm:" : "Fix:"}</strong> {defect.remediation}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 5: HAZIR KOD ŞABLONLARI ── */}
      {activeSubTab === "CODE" && (
        <div className="sec-stack">
          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>💻</span>
                <span>Next.js App Router Metadata API</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy("next-meta", report.recommended_nextjs_metadata_code)}
                className={`sec-copy-btn ${copiedKey === "next-meta" ? "is-copied" : ""}`}
              >
                {copiedKey === "next-meta" ? "✓ Kopyalandı!" : "Kodu Kopyala"}
              </button>
            </div>
            <pre className="sec-pre">{report.recommended_nextjs_metadata_code}</pre>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🧩</span>
                <span>Schema.org JSON-LD Şablonu</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy("jsonld-meta", report.recommended_json_ld_code)}
                className={`sec-copy-btn ${copiedKey === "jsonld-meta" ? "is-copied" : ""}`}
              >
                {copiedKey === "jsonld-meta" ? "✓ Kopyalandı!" : "Kodu Kopyala"}
              </button>
            </div>
            <pre className="sec-pre">{report.recommended_json_ld_code}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
