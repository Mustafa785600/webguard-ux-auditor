"use client";

import { useState, useMemo } from "react";
import type {
  DASTVerificationReport,
  DASTVerificationStatus,
  DASTTestCategory,
} from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface DASTVerificationViewProps {
  report?: DASTVerificationReport | null;
  lang?: Language;
}

const STATUS_CONFIG: Record<
  DASTVerificationStatus,
  { labelTr: string; labelEn: string; icon: string; badgeClass: string; cardClass: string }
> = {
  CONFIRMED: {
    labelTr: "Kesin Zafiyet",
    labelEn: "Confirmed Vulnerability",
    icon: "🚨",
    badgeClass: "sec-badge--danger",
    cardClass: "sec-card--danger",
  },
  POTENTIAL_RISK: {
    labelTr: "Şüpheli / İnceleme",
    labelEn: "Potential Risk",
    icon: "⚠️",
    badgeClass: "sec-badge--warn",
    cardClass: "sec-card--warn",
  },
  SAFE_OR_FALSE_POSITIVE: {
    labelTr: "Elendi (Güvenli)",
    labelEn: "Filtered (Safe)",
    icon: "🛡️",
    badgeClass: "sec-badge--ok",
    cardClass: "sec-card--ok",
  },
};

const CATEGORY_CONFIG: Record<
  DASTTestCategory,
  { labelTr: string; labelEn: string; icon: string; cwe: string }
> = {
  REFLECTED_INPUT_SANITIZATION: {
    labelTr: "Girdi Yansıması & XSS Teyidi",
    labelEn: "Reflected Input & XSS",
    icon: "💉",
    cwe: "CWE-79",
  },
  SENSITIVE_EXPOSURE: {
    labelTr: "Hassas Dosya İfşası",
    labelEn: "Sensitive File Exposure",
    icon: "📂",
    cwe: "CWE-200",
  },
  CORS_MISCONFIGURATION: {
    labelTr: "Güvensiz CORS Politikası",
    labelEn: "CORS Misconfiguration",
    icon: "🌐",
    cwe: "CWE-942",
  },
  OPEN_REDIRECT: {
    labelTr: "Açık Yönlendirme",
    labelEn: "Open Redirect",
    icon: "↗️",
    cwe: "CWE-601",
  },
  SSRF_FILTER_RESILIENCE: {
    labelTr: "SSRF İç Ağ Direnci",
    labelEn: "SSRF Filter Resilience",
    icon: "🔌",
    cwe: "CWE-918",
  },
};

export default function DASTVerificationView({
  report,
  lang = "tr",
}: DASTVerificationViewProps) {
  const isTr = lang === "tr";
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | DASTVerificationStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredItems = useMemo(() => {
    const items = report?.verifications ?? [];
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const matchesStatus = selectedStatus === "ALL" || item.verification_status === selectedStatus;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        item.test_name.toLowerCase().includes(q) ||
        item.target_endpoint.toLowerCase().includes(q) ||
        item.canary_payload.toLowerCase().includes(q) ||
        (item.evidence_response_snippet || "").toLowerCase().includes(q)
      );
    });
  }, [report?.verifications, selectedStatus, searchQuery]);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🎯</span>
        <h3>{isTr ? "DAST Doğrulama Verisi Bulunamadı" : "No DAST Verification Data Available"}</h3>
        <p>
          {isTr
            ? "Bu tarama için sentetik kanarya ve DAST istismar teyit motoru henüz koşturulmadı veya hedef sunucuya erişilemedi."
            : "DAST exploit verification engine has not been run for this scan yet or target was unreachable."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.dast_confidence_score >= 85
      ? "is-ok"
      : r.dast_confidence_score >= 60
      ? "is-warn"
      : "is-danger";

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık ve Skor Özeti ── */}
      <div className="sec-hero sec-hero--rose">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🎯</span>
              <h2 className="sec-title">
                {isTr
                  ? "Güvenlik Açığı Doğrulaması (DAST)"
                  : "DAST Exploit Verification"}
              </h2>
              <span className="sec-std-pill">OWASP Top 10 &amp; CWE Verified</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "Potansiyel açıklar sisteme zarar vermeyen sentetik kanaryalarla test edilir; yanlış pozitifler elenerek yalnızca gerçek riskler raporlanır."
                : "Tests potential weaknesses with non-destructive synthetic canaries to filter false positives and surface only verified risks."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">
                {isTr ? "Kapsanan CWE'ler:" : "Verified CWEs:"}
              </span>
              {["CWE-79", "CWE-200", "CWE-942", "CWE-601", "CWE-918"].map((cwe) => (
                <span key={cwe} className="sec-mono-chip">
                  {cwe}
                </span>
              ))}
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${scoreTone}`}>
                {r.dast_confidence_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">
                {isTr ? "DAST Skoru" : "DAST Score"}
              </div>
            </div>

            <div className="sec-mini-stats">
              <div
                className={`sec-mini-stat ${
                  r.confirmed_vulnerabilities_count > 0 ? "sec-mini-stat--danger" : ""
                }`}
              >
                <span>🚨</span>
                <span>
                  {r.confirmed_vulnerabilities_count} {isTr ? "Doğrulandı" : "Confirmed"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${
                  r.potential_risks_count > 0 ? "sec-mini-stat--warn" : ""
                }`}
              >
                <span>⚠️</span>
                <span>
                  {r.potential_risks_count} {isTr ? "Şüpheli" : "Suspect"}
                </span>
              </div>
              <div className="sec-mini-stat sec-mini-stat--ok">
                <span>🛡️</span>
                <span>
                  {r.false_positives_filtered_count} {isTr ? "Temiz" : "Filtered"}
                </span>
              </div>
              <div className="sec-mini-stat">
                <span>🔍</span>
                <span>
                  {r.total_tests_executed} {isTr ? "Toplam Test" : "Total Probes"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Durum Filtreleri & Arama ── */}
      <div className="sec-toolbar">
        <div className="sec-filter-row">
          <button
            type="button"
            onClick={() => setSelectedStatus("ALL")}
            className={`sec-filter-btn ${selectedStatus === "ALL" ? "is-active" : ""}`}
          >
            {isTr ? `Tüm Testler (${r.total_tests_executed})` : `All Tests (${r.total_tests_executed})`}
          </button>
          <button
            type="button"
            onClick={() => setSelectedStatus("CONFIRMED")}
            className={`sec-filter-btn ${
              selectedStatus === "CONFIRMED" ? "is-active is-active--rose" : ""
            }`}
          >
            🚨 {isTr ? `Doğrulanan (${r.confirmed_vulnerabilities_count})` : `Confirmed (${r.confirmed_vulnerabilities_count})`}
          </button>
          <button
            type="button"
            onClick={() => setSelectedStatus("POTENTIAL_RISK")}
            className={`sec-filter-btn ${
              selectedStatus === "POTENTIAL_RISK" ? "is-active is-active--amber" : ""
            }`}
          >
            ⚠️ {isTr ? `Şüpheli (${r.potential_risks_count})` : `Potential (${r.potential_risks_count})`}
          </button>
          <button
            type="button"
            onClick={() => setSelectedStatus("SAFE_OR_FALSE_POSITIVE")}
            className={`sec-filter-btn ${
              selectedStatus === "SAFE_OR_FALSE_POSITIVE" ? "is-active is-active--emerald" : ""
            }`}
          >
            🛡️ {isTr ? `Temiz (${r.false_positives_filtered_count})` : `Safe (${r.false_positives_filtered_count})`}
          </button>
        </div>

        <div className="sec-search-wrap">
          <span className="sec-search-icon">🔍</span>
          <input
            type="text"
            placeholder={isTr ? "Test, URL veya kanarya ara..." : "Search test, URL or payload..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="sec-search-input"
          />
        </div>
      </div>

      {/* ── 3. Test Sonuç Kartları ── */}
      {filteredItems.length === 0 ? (
        <div className="sec-empty">
          <span className="sec-empty-icon">🔍</span>
          <h4>
            {isTr ? "Filtreyle Eşleşen Sonuç Bulunamadı" : "No Matching Verification Results"}
          </h4>
          <p>
            {isTr
              ? "Farklı bir durum filtresi seçerek veya arama kutusunu temizleyerek tüm sonuçları görüntüleyebilirsiniz."
              : "Adjust your status filter or search query to inspect other probes."}
          </p>
        </div>
      ) : (
        <div className="sec-stack">
          {filteredItems.map((item) => {
            const statusCfg =
              STATUS_CONFIG[item.verification_status] || STATUS_CONFIG.SAFE_OR_FALSE_POSITIVE;
            const catCfg = CATEGORY_CONFIG[item.category] || {
              labelTr: "Genel Güvenlik Testi",
              labelEn: "Security Test",
              icon: "🛡️",
              cwe: "CWE",
            };
            const isConfirmed = item.verification_status === "CONFIRMED";
            const isSafe = item.verification_status === "SAFE_OR_FALSE_POSITIVE";

            return (
              <div key={item.test_id} className={`sec-card ${statusCfg.cardClass}`}>
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span>{catCfg.icon}</span>
                    <h3 className="sec-card-title">{item.test_name}</h3>
                    <span className="sec-mono-chip">{catCfg.cwe}</span>
                  </div>

                  <div className="sec-filter-row">
                    <span className={`sec-badge ${statusCfg.badgeClass}`}>
                      <span>{statusCfg.icon}</span>
                      <span>{isTr ? statusCfg.labelTr : statusCfg.labelEn}</span>
                    </span>
                    <span className="sec-badge sec-badge--neutral">
                      %{item.confidence_percentage} {isTr ? "Güven" : "Confidence"}
                    </span>
                  </div>
                </div>

                <div className="sec-chip-row">
                  <span className="sec-chip-label">{isTr ? "Hedef:" : "Target:"}</span>
                  <span className="sec-mono-chip">{item.target_endpoint}</span>
                  {item.parameter_tested && (
                    <>
                      <span className="sec-chip-label">{isTr ? "Parametre:" : "Param:"}</span>
                      <span className="sec-mono-chip">{item.parameter_tested}</span>
                    </>
                  )}
                </div>

                <p className="sec-card-desc">{item.description}</p>

                <div className="sec-kv-grid">
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">
                      🧪 {isTr ? "Gönderilen Kanarya (Payload)" : "Canary Payload"}
                    </div>
                    <div className="sec-kv-val is-warn">{item.canary_payload}</div>
                  </div>

                  <div className="sec-kv-box">
                    <div className="sec-kv-label">
                      🔍 {isTr ? "Sunucu Yanıt Kanıtı" : "Evidence Snippet"}
                    </div>
                    <div className={`sec-kv-val ${isConfirmed ? "is-danger" : "is-ok"}`}>
                      {item.evidence_response_snippet ||
                        (isTr ? "Yanıt başarıyla doğrulandı" : "Response verified cleanly")}
                    </div>
                  </div>
                </div>

                {item.remediation && (
                  <div
                    className={`sec-callout ${
                      isConfirmed
                        ? "sec-callout--danger"
                        : isSafe
                        ? "sec-callout--info"
                        : "sec-callout--warn"
                    }`}
                  >
                    <strong>💡 {isTr ? "Önerilen Aksiyon:" : "Remediation:"}</strong>{" "}
                    {item.remediation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── 4. DAST Doğrulama İlkeleri (Özet) ── */}
      <div className="sec-card">
        <div className="sec-card-header">
          <div className="sec-card-title-wrap">
            <span>🛡️</span>
            <h4 className="sec-card-title">
              {isTr ? "DAST Doğrulama İlkeleri" : "DAST Verification Principles"}
            </h4>
          </div>
        </div>
        <div className="sec-grid-3">
          <div className="sec-kv-box">
            <div className="sec-kv-label">
              1. {isTr ? "Sıfır Sistem Hasarı" : "Non-Destructive"}
            </div>
            <div className="sec-card-desc">
              {isTr
                ? "Kanaryalar veri silmez veya zararlı kod çalıştırmaz; yalnızca yansıma ve erişim durumunu ölçer."
                : "Canaries never mutate data or execute harmful scripts; they strictly measure reflection and access."}
            </div>
          </div>
          <div className="sec-kv-box">
            <div className="sec-kv-label">
              2. {isTr ? "Yanlış Pozitif Eleme" : "False-Positive Filtering"}
            </div>
            <div className="sec-card-desc">
              {isTr
                ? "Statik taramaların yanlış alarmları canlı yanıt doğrulamasıyla elenerek ekip zamanı korunur."
                : "Eliminates misleading static alerts using live response evidence."}
            </div>
          </div>
          <div className="sec-kv-box">
            <div className="sec-kv-label">
              3. {isTr ? "Canlı Kanıt Kaydı" : "Evidence Proof"}
            </div>
            <div className="sec-card-desc">
              {isTr
                ? "Her test için HTTP durum kodu ve yanıt özeti saklanarak doğrudan geliştirici aksiyonu sağlanır."
                : "Retains HTTP status codes and snippets for immediate engineering triage."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
