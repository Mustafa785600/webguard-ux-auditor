"use client";

import { useState } from "react";
import type { MultiViewportReport, ViewportAuditResult, DeviceProfile } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface MultiViewportViewProps {
  report?: MultiViewportReport | null;
  lang?: Language;
}

const DEVICE_ICONS: Record<DeviceProfile, string> = {
  MOBILE: "📱",
  TABLET: "📟",
  DESKTOP: "💻",
};

const RESPONSIVE_CSS_SNIPPET = `/* 1. Sıfır Yatay Taşma Kuralı */
*, *::before, *::after {
  box-sizing: border-box;
}
img, video, canvas, svg {
  max-width: 100%;
  height: auto;
}

/* 2. WCAG 2.5.5 Dokunmatik Buton Standartları */
@media (pointer: coarse) {
  button, a, input, select {
    min-height: 44px;
    min-width: 44px;
    touch-action: manipulation;
  }
}`;

export default function MultiViewportView({
  report,
  lang = "tr",
}: MultiViewportViewProps) {
  const isTr = lang === "tr";
  const [selectedDevice, setSelectedDevice] = useState<DeviceProfile>("MOBILE");
  const [showFullScreenshot, setShowFullScreenshot] = useState<boolean>(false);
  const [copiedCss, setCopiedCss] = useState<boolean>(false);

  if (!report || !report.tested_viewports || report.tested_viewports.length === 0) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">📱</span>
        <h3>{isTr ? "Çoklu Cihaz Denetim Verisi Bulunamadı" : "No Multi-Viewport Data Available"}</h3>
        <p>
          {isTr
            ? "Bu tarama için duyarlı tasarım (responsive layout) ve cihaz testleri henüz yürütülmedi veya hedef siteye erişilemedi."
            : "Multi-viewport responsive audit has not been executed for this scan yet or target was unreachable."}
        </p>
      </div>
    );
  }

  const r = report;
  const currentViewport: ViewportAuditResult =
    r.tested_viewports.find((v) => v.device === selectedDevice) || r.tested_viewports[0];

  const overallTone =
    r.overall_responsive_score >= 85
      ? "is-ok"
      : r.overall_responsive_score >= 65
      ? "is-warn"
      : "is-danger";

  const currentTone =
    currentViewport.score >= 85
      ? "is-ok"
      : currentViewport.score >= 65
      ? "is-warn"
      : "is-danger";

  function handleCopyCss() {
    navigator.clipboard.writeText(RESPONSIVE_CSS_SNIPPET);
    setCopiedCss(true);
    setTimeout(() => setCopiedCss(false), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık ve Genel Responsive Skor Özeti ── */}
      <div className="sec-hero sec-hero--sky">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">📱</span>
              <h2 className="sec-title">
                {isTr
                  ? "Çoklu Cihaz ve Duyarlı Tasarım (Responsive)"
                  : "Multi-Viewport & Responsive Layout"}
              </h2>
              <span className="sec-std-pill">WCAG 2.1 &amp; Mobile-Friendly</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "Mobil (390px), Tablet (768px) ve Masaüstü (1920px) ekranlarında yatay taşma, dokunma alanı yetersizliği (<44px) ve küçük yazı tipleri denetlenir."
                : "Audits Mobile (390px), Tablet (768px), and Desktop (1920px) for horizontal overflow, touch targets, and font readability."}
            </p>

            <div className="sec-chip-row">
              <span
                className={`sec-badge ${
                  r.meta_viewport_tag_found ? "sec-badge--ok" : "sec-badge--danger"
                }`}
              >
                {r.meta_viewport_tag_found ? "✓" : "✗"}{" "}
                {r.meta_viewport_tag_found
                  ? isTr
                    ? "Viewport Meta Aktif"
                    : "Viewport Meta Active"
                  : isTr
                  ? "Viewport Meta Eksik"
                  : "Missing Viewport Meta"}
              </span>

              <span
                className={`sec-badge ${
                  r.pinch_to_zoom_allowed ? "sec-badge--ok" : "sec-badge--warn"
                }`}
              >
                {r.pinch_to_zoom_allowed ? "✓" : "⚠️"}{" "}
                {r.pinch_to_zoom_allowed
                  ? isTr
                    ? "Yakınlaştırma Serbest"
                    : "Zoom Allowed"
                  : isTr
                  ? "Yakınlaştırma Engelli"
                  : "Zoom Disabled"}
              </span>

              <span className="sec-mono-chip">
                🔍 {isTr ? "Toplam Kusur:" : "Defects:"} {r.total_defects}
              </span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${overallTone}`}>
                {r.overall_responsive_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "Duyarlılık" : "Responsive"}</div>
            </div>

            <div className="sec-stack" style={{ gap: 6 }}>
              {r.tested_viewports.map((v) => (
                <div
                  key={v.device}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    fontSize: 12,
                  }}
                >
                  <span style={{ color: "#94a3b8", fontWeight: 600 }}>
                    {DEVICE_ICONS[v.device]} {v.device}
                  </span>
                  <span
                    className={`sec-badge ${
                      v.score >= 85
                        ? "sec-badge--ok"
                        : v.score >= 65
                        ? "sec-badge--warn"
                        : "sec-badge--danger"
                    }`}
                  >
                    {v.score}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Cihaz Seçim Sekmeleri ── */}
      <div className="sec-tabs">
        {r.tested_viewports.map((v) => {
          const isActive = v.device === currentViewport.device;
          return (
            <button
              key={v.device}
              type="button"
              onClick={() => setSelectedDevice(v.device)}
              className={`sec-tab-btn ${isActive ? "is-active" : ""}`}
            >
              <span>{DEVICE_ICONS[v.device]}</span>
              <span>{v.device_label}</span>
              <span className="sec-tab-count">
                {v.width}×{v.height}
              </span>
              <span
                className={`sec-badge ${
                  v.score >= 85
                    ? "sec-badge--ok"
                    : v.score >= 65
                    ? "sec-badge--warn"
                    : "sec-badge--danger"
                }`}
              >
                {v.score}%
              </span>
            </button>
          );
        })}
      </div>

      {/* ── 3. Aktif Cihaz 4 KPI Özeti ── */}
      <div className="sec-kpi-grid" style={{ paddingTop: 0, borderTop: "none" }}>
        <div className="sec-kpi-card">
          <div className="sec-kpi-head">
            <span>{isTr ? "Yatay Taşma (Overflow)" : "Horizontal Overflow"}</span>
            <span>↔️</span>
          </div>
          <div
            className={`sec-kpi-val ${
              currentViewport.horizontal_overflow_px > 0 ? "is-danger" : "is-ok"
            }`}
          >
            {currentViewport.horizontal_overflow_px === 0
              ? isTr
                ? "0 px (Taşma Yok)"
                : "0 px (Clean)"
              : `+${currentViewport.horizontal_overflow_px} px`}
          </div>
          <div className="sec-kpi-hint">
            {currentViewport.horizontal_overflow_px === 0
              ? isTr
                ? "Sayfa genişliği ekrana tam oturuyor"
                : "Page fits cleanly inside viewport"
              : isTr
              ? "İstenmeyen yatay kaydırma oluşuyor"
              : "Unwanted horizontal scrollbar!"}
          </div>
        </div>

        <div className="sec-kpi-card">
          <div className="sec-kpi-head">
            <span>{isTr ? "Dokunma Hedefleri (≥44px)" : "Touch Targets (≥44px)"}</span>
            <span>👆</span>
          </div>
          <div
            className={`sec-kpi-val ${
              currentViewport.small_touch_targets_count > 0 ? "is-warn" : "is-ok"
            }`}
          >
            {currentViewport.small_touch_targets_count === 0
              ? isTr
                ? "Tümü Uygun"
                : "All Valid"
              : `${currentViewport.small_touch_targets_count} ${isTr ? "Küçük Öğe" : "Small"}`}
          </div>
          <div className="sec-kpi-hint">
            {currentViewport.total_touch_targets_checked}{" "}
            {isTr ? "buton ve link denetlendi" : "interactive elements checked"}
          </div>
        </div>

        <div className="sec-kpi-card">
          <div className="sec-kpi-head">
            <span>{isTr ? "Tipografi & Font" : "Typography"}</span>
            <span>🔤</span>
          </div>
          <div
            className={`sec-kpi-val ${
              currentViewport.small_fonts_count > 0 ? "is-warn" : "is-ok"
            }`}
          >
            {currentViewport.small_fonts_count === 0
              ? isTr
                ? "Okunaklı (≥12px)"
                : "Readable (≥12px)"
              : `${currentViewport.small_fonts_count} ${isTr ? "Küçük Yazı" : "Small"}`}
          </div>
          <div className="sec-kpi-hint">WCAG 1.4.4 {isTr ? "metin ölçeği" : "text scale"}</div>
        </div>

        <div className="sec-kpi-card">
          <div className="sec-kpi-head">
            <span>{isTr ? "Cihaz Skoru" : "Device Score"}</span>
            <span>🎯</span>
          </div>
          <div className={`sec-kpi-val ${currentTone}`}>
            {currentViewport.score}
            <span className="sec-score-denom">/100</span>
          </div>
          <div className="sec-kpi-hint">
            {currentViewport.defects.length} {isTr ? "kusur bulundu" : "defects found"}
          </div>
        </div>
      </div>

      {/* ── 4. Cihaz Önizleme & Kusur Listesi ── */}
      <div className="vp-split-grid">
        <div className="sec-card">
          <div className="sec-card-header">
            <div className="sec-card-title-wrap">
              <span>{DEVICE_ICONS[currentViewport.device]}</span>
              <h3 className="sec-card-title">
                {currentViewport.device_label} {isTr ? "Canlı Snapshot" : "Snapshot"}
              </h3>
            </div>
            {currentViewport.screenshot_b64 && (
              <button
                type="button"
                onClick={() => setShowFullScreenshot(!showFullScreenshot)}
                className="sec-copy-btn"
              >
                {showFullScreenshot
                  ? isTr
                    ? "🔍 Sığdır"
                    : "🔍 Fit"
                  : isTr
                  ? "🔍 Tam Boyut"
                  : "🔍 Full"}
              </button>
            )}
          </div>

          {currentViewport.screenshot_b64 ? (
            <div className="vp-preview-stage">
              <div
                className={`vp-device-frame ${
                  selectedDevice === "MOBILE"
                    ? "vp-device-frame--mobile"
                    : selectedDevice === "TABLET"
                    ? "vp-device-frame--tablet"
                    : ""
                } ${showFullScreenshot ? "vp-device-frame--full" : ""}`}
              >
                {selectedDevice === "MOBILE" && <div className="vp-device-notch" />}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentViewport.screenshot_b64}
                  alt={`${currentViewport.device_label} Render Snapshot`}
                  className="vp-device-img"
                />
              </div>
            </div>
          ) : (
            <div className="vp-placeholder">
              <span style={{ fontSize: 32 }}>{DEVICE_ICONS[currentViewport.device]}</span>
              <div className="sec-card-title">{currentViewport.device_label}</div>
              <p className="sec-card-desc">
                {currentViewport.width}px × {currentViewport.height}px{" "}
                {isTr ? "çözünürlük simülasyonu tamamlandı." : "simulation complete."}
              </p>
            </div>
          )}
        </div>

        <div className="sec-stack">
          <div className="sec-card">
            <div className="sec-card-header">
              <h3 className="sec-card-title">
                ⚠️ {currentViewport.device_label}{" "}
                {isTr ? `Kusurları (${currentViewport.defects.length})` : `Defects (${currentViewport.defects.length})`}
              </h3>
              <span className="sec-mono-chip">{currentViewport.width}px</span>
            </div>

            {currentViewport.defects.length === 0 ? (
              <div className="sec-empty" style={{ padding: "28px 16px" }}>
                <span className="sec-empty-icon">🎉</span>
                <h4>{isTr ? "Bu Cihaz İçin Tasarım Tam Uyumlu!" : "Fully Responsive!"}</h4>
                <p>
                  {isTr
                    ? "Yatay taşma yok, tüm dokunma alanları ≥44px ve fontlar okunaklı."
                    : "Zero horizontal overflow, compliant touch targets, and readable typography."}
                </p>
              </div>
            ) : (
              <div className="sec-stack">
                {currentViewport.defects.map((defect, idx) => (
                  <div key={idx} className="sec-kv-box" style={{ padding: "12px 14px" }}>
                    <div className="sec-card-header" style={{ marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 13, color: "#f8fafc" }}>
                        ● {defect.defect_type}
                      </span>
                      <span
                        className={`sec-badge ${
                          defect.severity === "HIGH" ? "sec-badge--danger" : "sec-badge--warn"
                        }`}
                      >
                        {defect.severity}
                      </span>
                    </div>

                    <p className="sec-card-desc" style={{ marginBottom: 8 }}>
                      {defect.description}
                    </p>

                    {defect.selector && (
                      <div className="sec-mono-chip" style={{ marginBottom: 8, maxWidth: "100%", overflowX: "auto" }}>
                        {defect.selector}
                      </div>
                    )}

                    <div className="sec-callout sec-callout--info">
                      <strong>💡 {isTr ? "Çözüm:" : "Fix:"}</strong> {defect.recommended_fix}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🛠️</span>
                <span>
                  {isTr ? "Kurumsal Duyarlı CSS Standartları" : "Responsive CSS Standards"}
                </span>
              </h4>
              <button
                type="button"
                onClick={handleCopyCss}
                className={`sec-copy-btn ${copiedCss ? "is-copied" : ""}`}
              >
                {copiedCss ? (isTr ? "Kopyalandı!" : "Copied!") : isTr ? "Kopyala" : "Copy"}
              </button>
            </div>
            <pre className="sec-pre">{RESPONSIVE_CSS_SNIPPET}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
