"use client";

import { useState } from "react";
import type { LocalizationAuditReport } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface LocalizationAuditViewProps {
  report?: LocalizationAuditReport | null;
  lang?: Language;
}

const NEXTJS_I18N_SNIPPET = `// app/[lang]/layout.tsx
export default async function RootLayout({
  children,
  params: { lang },
}: {
  children: React.ReactNode;
  params: { lang: string };
}) {
  const isRtl = ['ar', 'he', 'fa', 'ur'].includes(lang);
  return (
    <html lang={lang} dir={isRtl ? 'rtl' : 'ltr'}>
      <body>{children}</body>
    </html>
  );
}`;

const INTL_SNIPPET = `// Asla "$100 TL" şeklinde sabit format yazmayın:
const formatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
});
console.log(formatter.format(1250.5)); // "₺1.250,50"`;

export default function LocalizationAuditView({
  report,
  lang = "tr",
}: LocalizationAuditViewProps) {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<"DEFECTS" | "HREFLANG" | "LOCALES" | "I18N_GUIDE">("DEFECTS");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🌐</span>
        <h3>
          {isTr
            ? "Lokalizasyon ve Çok Dilli Denetim Verisi Bulunamadı"
            : "No Localization & i18n Data Available"}
        </h3>
        <p>
          {isTr
            ? "Bu tarama için çok dilli altyapı, çevrilmemiş anahtarlar ve dil etiketleri henüz analiz edilmedi."
            : "Multi-language infrastructure, untranslated keys, and language tags have not been audited yet."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone = r.l10n_score >= 85 ? "is-ok" : r.l10n_score >= 65 ? "is-warn" : "is-danger";

  function handleCopy(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık, Skor & 4 KPI ── */}
      <div className="sec-hero sec-hero--emerald">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🌐</span>
              <h2 className="sec-title">
                {isTr ? "Çok Dilli (i18n) ve Lokalizasyon Denetimi" : "Localization & i18n Auditor"}
              </h2>
              <span className="sec-std-pill">W3C i18n &amp; WCAG 3.1.1</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "Çevrilmemiş i18n anahtar sızıntılarını, HTML lang / BCP-47 etiketlerini, RTL yön uyumunu ve bölgesel hreflang yapısını denetler."
                : "Audits untranslated i18n key leaks, HTML lang / BCP-47 tags, RTL readiness, and hreflang SEO tags."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">{isTr ? "Beyan Edilen Dil:" : "Declared Lang:"}</span>
              <span className="sec-mono-chip">
                {r.declared_lang ? `<html lang="${r.declared_lang}">` : isTr ? "Eksik" : "Missing"}
              </span>
              <span className="sec-chip-label">{isTr ? "Metin Yönü:" : "Direction:"}</span>
              <span className="sec-mono-chip">
                {r.has_rtl_support ? "RTL (Sağdan Sola)" : "LTR (Soldan Sağa)"}
              </span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box" style={{ borderRight: "none", paddingRight: 0 }}>
              <div className={`sec-score-val ${scoreTone}`}>
                {r.l10n_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "L10n Kalitesi" : "L10n Score"}</div>
            </div>
          </div>
        </div>

        <div className="sec-kpi-grid">
          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Çevrilmemiş Anahtarlar" : "Untranslated Keys"}</span>
              <span>🔑</span>
            </div>
            <div className={`sec-kpi-val ${r.untranslated_keys_count > 0 ? "is-danger" : "is-ok"}`}>
              {r.untranslated_keys_count} {isTr ? "Sızıntı" : "Leaks"}
            </div>
            <div className="sec-kpi-hint">
              {isTr ? "auth.login.title gibi ham anahtarlar" : "Raw i18n keys"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>HTML Lang Durumu</span>
              <span>🏷️</span>
            </div>
            <div className={`sec-kpi-val ${r.declared_lang ? "is-ok" : "is-danger"}`}>
              {r.declared_lang ? isTr ? "Tanımlı" : "Defined" : isTr ? "Eksik" : "Missing"}
            </div>
            <div className="sec-kpi-hint">WCAG 3.1.1 {isTr ? "standart uyumu" : "compliance"}</div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Hreflang {isTr ? "Etiketleri" : "Tags"}</span>
              <span>🔗</span>
            </div>
            <div className="sec-kpi-val is-info">
              {r.hreflang_tags.length} {isTr ? "Bölge" : "Regions"}
            </div>
            <div className="sec-kpi-hint">{isTr ? "Bölgesel SEO bağlantısı" : "Regional SEO"}</div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Format Kusurları" : "Format Defects"}</span>
              <span>💱</span>
            </div>
            <div className={`sec-kpi-val ${r.formatting_defects_count > 0 ? "is-warn" : "is-ok"}`}>
              {r.formatting_defects_count} {isTr ? "Kusur" : "Defects"}
            </div>
            <div className="sec-kpi-hint">{isTr ? "Tarih ve para birimi" : "Date & currency"}</div>
          </div>
        </div>
      </div>

      {/* ── 2. Sekmeler ── */}
      <div className="sec-tabs">
        <button
          type="button"
          onClick={() => setActiveTab("DEFECTS")}
          className={`sec-tab-btn ${activeTab === "DEFECTS" ? "is-active" : ""}`}
        >
          <span>⚠️ {isTr ? "Lokalizasyon Kusurları" : "L10n Defects"}</span>
          <span className="sec-tab-count">{r.defects.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("HREFLANG")}
          className={`sec-tab-btn ${activeTab === "HREFLANG" ? "is-active" : ""}`}
        >
          <span>🔗 Hreflang</span>
          <span className="sec-tab-count">{r.hreflang_tags.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("LOCALES")}
          className={`sec-tab-btn ${activeTab === "LOCALES" ? "is-active" : ""}`}
        >
          <span>🌍 {isTr ? "Diller & RTL" : "Locales & RTL"}</span>
          <span className="sec-tab-count">{r.detected_languages.length || 1}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("I18N_GUIDE")}
          className={`sec-tab-btn ${activeTab === "I18N_GUIDE" ? "is-active" : ""}`}
        >
          <span>💡 {isTr ? "i18n Kod Rehberi" : "i18n Guide"}</span>
        </button>
      </div>

      {/* ── TAB 1: KUSURLAR ── */}
      {activeTab === "DEFECTS" && (
        <div className="sec-stack">
          {r.defects.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">✅</span>
              <h4>{isTr ? "Kusursuz Lokalizasyon Altyapısı" : "Zero Localization Defects"}</h4>
              <p>
                {isTr
                  ? "Çevrilmemiş anahtar sızıntısı bulunamadı, HTML lang özniteliği geçerli ve metin yönü standartlara uygun."
                  : "No untranslated keys, valid HTML lang attribute, and proper text direction."}
              </p>
            </div>
          ) : (
            r.defects.map((defect, idx) => (
              <div key={idx} className="sec-card sec-card--warn">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span
                      className={`sec-badge ${
                        defect.severity === "HIGH"
                          ? "sec-badge--danger"
                          : defect.severity === "MEDIUM"
                          ? "sec-badge--warn"
                          : "sec-badge--info"
                      }`}
                    >
                      {defect.severity}
                    </span>
                    <span className="sec-badge sec-badge--ok">{defect.defect_type}</span>
                  </div>
                  <span className="sec-mono-chip">
                    {defect.element_or_selector || (isTr ? "Sayfa Gövdesi" : "Document Body")}
                  </span>
                </div>

                <p className="sec-card-desc">{defect.description}</p>

                <div className="sec-kv-grid">
                  <div className="sec-kv-box">
                    <div className="sec-code-head" style={{ marginBottom: 4 }}>
                      <div className="sec-kv-label" style={{ margin: 0 }}>
                        {isTr ? "Yakalanan Hatalı İfade" : "Detected Defect"}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(defect.detected_snippet, `def-${idx}`)}
                        className={`sec-copy-btn ${copiedId === `def-${idx}` ? "is-copied" : ""}`}
                      >
                        {copiedId === `def-${idx}` ? (isTr ? "Kopyalandı!" : "Copied!") : isTr ? "Kopyala" : "Copy"}
                      </button>
                    </div>
                    <div className="sec-kv-val is-danger">{defect.detected_snippet}</div>
                  </div>

                  <div className="sec-kv-box">
                    <div className="sec-kv-label">
                      {isTr ? "Beklenen Standart" : "Expected Standard"}
                    </div>
                    <div className="sec-kv-val is-ok">{defect.expected_standard}</div>
                  </div>
                </div>

                <div className="sec-callout sec-callout--fix">
                  <strong>💡 {isTr ? "Düzeltme Adımı:" : "Remediation:"}</strong>{" "}
                  {defect.remediation}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 2: HREFLANG ── */}
      {activeTab === "HREFLANG" && (
        <div className="sec-stack">
          {r.hreflang_tags.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">🔗</span>
              <h4>{isTr ? "Hreflang Etiketi Tanımlanmamış" : "No Hreflang Tags Found"}</h4>
              <p>
                {isTr
                  ? "Site tek dilli olabilir veya bölgesel SEO için alternate hreflang bağlantıları eklenmemiş."
                  : "Single-language site or missing alternate hreflang tags."}
              </p>
            </div>
          ) : (
            r.hreflang_tags.map((tag, idx) => (
              <div key={idx} className="sec-card">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span className="sec-mono-chip">hreflang=&quot;{tag.locale}&quot;</span>
                    <span className="sec-mono-chip" style={{ color: "#cbd5e1" }}>
                      {tag.url}
                    </span>
                  </div>
                  <span className={`sec-badge ${tag.is_valid ? "sec-badge--ok" : "sec-badge--danger"}`}>
                    {tag.is_valid
                      ? isTr
                        ? "BCP-47 Geçerli"
                        : "Valid BCP-47"
                      : isTr
                      ? "Format Hatası"
                      : "Invalid"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── TAB 3: DESTEKLENEN DİLLER & RTL ── */}
      {activeTab === "LOCALES" && (
        <div className="sec-card">
          <h4 className="sec-card-title">
            🌍 {isTr ? "Algılanan Diller ve Metin Yönü" : "Detected Locales & BiDi"}
          </h4>

          <div className="sec-chip-row">
            {r.detected_languages.length > 0 ? (
              r.detected_languages.map((l) => (
                <span key={l} className="sec-badge sec-badge--info">
                  🌐 {l.toUpperCase()}
                </span>
              ))
            ) : (
              <span className="sec-badge sec-badge--neutral">
                {r.declared_lang ? r.declared_lang.toUpperCase() : "TR"} ({isTr ? "Varsayılan" : "Default"})
              </span>
            )}
          </div>

          <div className="sec-callout sec-callout--info">
            <strong>{isTr ? "BiDi & RTL Durumu:" : "BiDi & RTL Status:"}</strong>{" "}
            {r.has_rtl_support
              ? isTr
                ? "Sağdan sola (RTL) dil algılandı; arayüz simetrisi (mirroring) kontrol edilmelidir."
                : "RTL language detected; verify layout mirroring."
              : isTr
              ? "Sayfada soldan sağa (LTR) metin yönü kullanılıyor."
              : "Standard LTR text direction detected."}
          </div>
        </div>
      )}

      {/* ── TAB 4: i18n KOD REHBERİ ── */}
      {activeTab === "I18N_GUIDE" && (
        <div className="sec-stack">
          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🌐</span>
                <span>Next.js Dinamik HTML Lang &amp; BiDi</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(NEXTJS_I18N_SNIPPET, "next-i18n")}
                className={`sec-copy-btn ${copiedId === "next-i18n" ? "is-copied" : ""}`}
              >
                {copiedId === "next-i18n" ? (isTr ? "Kopyalandı!" : "Copied!") : isTr ? "Kopyala" : "Copy"}
              </button>
            </div>
            <pre className="sec-pre">{NEXTJS_I18N_SNIPPET}</pre>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>💱</span>
                <span>Intl API ile Para Birimi &amp; Sayı Formatı</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(INTL_SNIPPET, "intl")}
                className={`sec-copy-btn ${copiedId === "intl" ? "is-copied" : ""}`}
              >
                {copiedId === "intl" ? (isTr ? "Kopyalandı!" : "Copied!") : isTr ? "Kopyala" : "Copy"}
              </button>
            </div>
            <pre className="sec-pre">{INTL_SNIPPET}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
