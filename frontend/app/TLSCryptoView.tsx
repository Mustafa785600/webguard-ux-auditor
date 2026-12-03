"use client";

import { useState } from "react";
import type { TLSCryptoReport } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface TLSCryptoViewProps {
  report?: TLSCryptoReport | null;
  lang?: Language;
}

export default function TLSCryptoView({
  report,
  lang = "tr",
}: TLSCryptoViewProps) {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<"CERT_CHAIN" | "CIPHERS" | "HSTS" | "CONFIG">("CERT_CHAIN");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🔐</span>
        <h3>
          {isTr
            ? "SSL/TLS ve Kriptografi Denetim Verisi Bulunamadı"
            : "No SSL/TLS & Cryptography Audit Data Available"}
        </h3>
        <p>
          {isTr
            ? "Bu tarama için sertifika zinciri, şifreleme süitleri ve HSTS başlıkları henüz analiz edilmedi."
            : "Certificate chain, cipher suites, and HSTS headers have not been audited yet."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.crypto_score >= 85 ? "is-ok" : r.crypto_score >= 65 ? "is-warn" : "is-danger";
  const gradeBadgeClass =
    r.ssl_labs_grade === "A+" || r.ssl_labs_grade === "A"
      ? "sec-badge--ok"
      : r.ssl_labs_grade === "B"
      ? "sec-badge--warn"
      : "sec-badge--danger";

  function handleCopy(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık, Kriptografi Skoru & 4 KPI ── */}
      <div className="sec-hero sec-hero--emerald">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🔐</span>
              <h2 className="sec-title">
                {isTr
                  ? "SSL/TLS Sertifika ve Kriptografi Sağlığı"
                  : "SSL/TLS Handshake & Cryptography"}
              </h2>
              <span className="sec-std-pill">PCI-DSS 4.0 &amp; NIST SP 800-52r2</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "TLS protokol sürümlerini, şifreleme süitlerini (Cipher Suites), Forward Secrecy (PFS) desteğini, sertifika bitiş süresini ve HSTS yapılandırmasını denetler."
                : "Audits TLS protocols, cipher suite strength, Forward Secrecy (PFS), certificate expiration, and HSTS compliance."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">{isTr ? "SSL Labs Notu:" : "SSL Labs:"}</span>
              <span className={`sec-badge ${gradeBadgeClass}`}>{r.ssl_labs_grade}</span>
              <span className="sec-chip-label">{isTr ? "Protokol:" : "Protocol:"}</span>
              <span className="sec-mono-chip">{r.negotiated_protocol}</span>
              <span className="sec-chip-label">{isTr ? "Şifre:" : "Cipher:"}</span>
              <span className="sec-mono-chip">{r.negotiated_cipher}</span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box" style={{ borderRight: "none", paddingRight: 0 }}>
              <div className={`sec-score-val ${scoreTone}`}>
                {r.crypto_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">
                {r.has_pfs
                  ? isTr
                    ? "PFS Aktif"
                    : "PFS Active"
                  : isTr
                  ? "PFS Eksik"
                  : "No PFS"}
              </div>
            </div>
          </div>
        </div>

        <div className="sec-kpi-grid">
          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Sertifika Bitişi" : "Cert Expiration"}</span>
              <span>📜</span>
            </div>
            <div
              className={`sec-kpi-val ${
                r.days_until_cert_expiry > 30
                  ? "is-ok"
                  : r.days_until_cert_expiry > 7
                  ? "is-warn"
                  : "is-danger"
              }`}
            >
              {r.days_until_cert_expiry} {isTr ? "Gün Kaldı" : "Days Left"}
            </div>
            <div className="sec-kpi-hint">
              {r.cert_chain[0]?.issuer_name || "CA Verified"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "HSTS Koruması" : "HSTS Protection"}</span>
              <span>🛡️</span>
            </div>
            <div
              className={`sec-kpi-val ${
                r.hsts_status.preload_ready
                  ? "is-ok"
                  : r.hsts_status.is_enabled
                  ? "is-warn"
                  : "is-danger"
              }`}
            >
              {r.hsts_status.preload_ready
                ? isTr
                  ? "Preload Hazır"
                  : "Preload Ready"
                : r.hsts_status.is_enabled
                ? isTr
                  ? "Kısmi HSTS"
                  : "Partial HSTS"
                : isTr
                ? "HSTS Eksik"
                : "Missing HSTS"}
            </div>
            <div className="sec-kpi-hint">
              {r.hsts_status.max_age_seconds
                ? `max-age=${r.hsts_status.max_age_seconds}s`
                : isTr
                ? "SSL Stripping riski"
                : "SSL Stripping risk"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>{isTr ? "Modern TLS" : "Modern TLS"}</span>
              <span>⚡</span>
            </div>
            <div
              className={`sec-kpi-val ${
                r.supports_legacy_tls ? "is-danger" : r.supports_tls13 ? "is-ok" : "is-warn"
              }`}
            >
              {r.supports_tls13 ? "TLS 1.3" : "TLS 1.2"}
            </div>
            <div className="sec-kpi-hint">
              {r.supports_legacy_tls
                ? isTr
                  ? "Eski TLS 1.0/1.1 açık!"
                  : "Legacy TLS active!"
                : isTr
                ? "Eski protokoller kapalı"
                : "Legacy disabled"}
            </div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Forward Secrecy (PFS)</span>
              <span>🔑</span>
            </div>
            <div className={`sec-kpi-val ${r.has_pfs ? "is-ok" : "is-danger"}`}>
              {r.has_pfs ? "ECDHE / DHE" : isTr ? "Desteklenmiyor" : "Missing"}
            </div>
            <div className="sec-kpi-hint">
              {r.has_pfs
                ? isTr
                  ? "Geçmiş oturumlar güvende"
                  : "Past sessions protected"
                : isTr
                ? "Anahtar sızıntısı riski"
                : "Key compromise risk"}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Sekmeler ── */}
      <div className="sec-tabs">
        <button
          type="button"
          onClick={() => setActiveTab("CERT_CHAIN")}
          className={`sec-tab-btn ${activeTab === "CERT_CHAIN" ? "is-active" : ""}`}
        >
          <span>📜 {isTr ? "Sertifika Zinciri" : "Certificate Chain"}</span>
          <span className="sec-tab-count">{r.cert_chain.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("CIPHERS")}
          className={`sec-tab-btn ${activeTab === "CIPHERS" ? "is-active" : ""}`}
        >
          <span>🔑 {isTr ? "Şifreleme Süitleri" : "Cipher Suites"}</span>
          <span className="sec-tab-count">{r.ciphers.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("HSTS")}
          className={`sec-tab-btn ${activeTab === "HSTS" ? "is-active" : ""}`}
        >
          <span>🛡️ {isTr ? "HSTS Durumu" : "HSTS Status"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("CONFIG")}
          className={`sec-tab-btn ${activeTab === "CONFIG" ? "is-active" : ""}`}
        >
          <span>⚙️ {isTr ? "Hazır SSL Kodu" : "SSL Config"}</span>
        </button>
      </div>

      {/* ── TAB 1: SERTİFİKA ZİNCİRİ ── */}
      {activeTab === "CERT_CHAIN" && (
        <div className="sec-stack">
          {r.cert_chain.map((cert, idx) => (
            <div key={idx} className="sec-card">
              <div className="sec-card-header">
                <div className="sec-card-title-wrap">
                  <span>📜</span>
                  <div>
                    <h4 className="sec-card-title" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      {cert.common_name}
                    </h4>
                    <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
                      {cert.organization || (isTr ? "Alan Adı Doğrulaması (DV)" : "Domain Validated (DV)")}
                    </div>
                  </div>
                </div>
                <span
                  className={`sec-badge ${cert.days_remaining > 30 ? "sec-badge--ok" : "sec-badge--danger"}`}
                >
                  {cert.days_remaining} {isTr ? "Gün Geçerli" : "Days Left"}
                </span>
              </div>

              <div className="sec-kv-grid">
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Sertifika Otoritesi (CA)" : "Issuer"}</div>
                  <div className="sec-kv-val">{cert.issuer_name}</div>
                </div>
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Anahtar Tipi" : "Key Strength"}</div>
                  <div className="sec-kv-val is-ok">
                    {cert.key_type} {cert.key_size_bits}-bit
                  </div>
                </div>
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "İmza Algoritması" : "Signature"}</div>
                  <div className="sec-kv-val is-info">{cert.signature_algorithm}</div>
                </div>
                <div className="sec-kv-box">
                  <div className="sec-kv-label">{isTr ? "Bitiş Tarihi" : "Valid To"}</div>
                  <div className="sec-kv-val">{cert.valid_to}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── TAB 2: ŞİFRELEME SÜİTLERİ ── */}
      {activeTab === "CIPHERS" && (
        <div className="sec-stack">
          <div className="sec-callout sec-callout--info">
            {isTr
              ? "PCI-DSS 4.0 ve NIST standartlarına göre AEAD şifreleme ve Perfect Forward Secrecy (PFS) destekli süitler kullanılmalıdır."
              : "PCI-DSS 4.0 mandates AEAD ciphers and Perfect Forward Secrecy (PFS)."}
          </div>

          {r.ciphers.map((cipher, idx) => {
            const levelBadge =
              cipher.security_level === "AEAD_MODERN"
                ? "sec-badge--ok"
                : cipher.security_level === "SECURE"
                ? "sec-badge--info"
                : cipher.security_level === "WEAK_CBC"
                ? "sec-badge--warn"
                : "sec-badge--danger";

            return (
              <div key={idx} className="sec-card">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span className={`sec-badge ${levelBadge}`}>{cipher.security_level}</span>
                    <h4 className="sec-card-title" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      {cipher.cipher_name}
                    </h4>
                  </div>
                  <span className="sec-mono-chip">{cipher.protocol}</span>
                </div>

                <div className="sec-grid-3">
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">{isTr ? "Anahtar Değişimi" : "Key Exchange"}</div>
                    <div className="sec-kv-val">{cipher.key_exchange}</div>
                  </div>
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">{isTr ? "Simetrik Şifre" : "Encryption"}</div>
                    <div className="sec-kv-val is-info">{cipher.encryption}</div>
                  </div>
                  <div className="sec-kv-box">
                    <div className="sec-kv-label">{isTr ? "Bütünlük (MAC)" : "MAC"}</div>
                    <div className="sec-kv-val">{cipher.mac}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── TAB 3: HSTS DURUMU ── */}
      {activeTab === "HSTS" && (
        <div className="sec-stack">
          <div
            className={`sec-callout ${
              r.hsts_status.is_enabled ? "sec-callout--fix" : "sec-callout--danger"
            }`}
            style={{ padding: "14px 18px" }}
          >
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
              {r.hsts_status.is_enabled ? "🛡️ " : "🚨 "}
              {r.hsts_status.is_enabled
                ? isTr
                  ? "HSTS (HTTP Strict Transport Security) Aktif"
                  : "HSTS Active"
                : isTr
                ? "Kritik Risk: HSTS Başlığı Eksik"
                : "Missing HSTS Header"}
            </div>
            <div>
              {r.hsts_status.is_enabled
                ? `max-age=${r.hsts_status.max_age_seconds}s | includeSubdomains: ${
                    r.hsts_status.include_subdomains ? (isTr ? "Evet" : "Yes") : isTr ? "Hayır" : "No"
                  } | preload: ${
                    r.hsts_status.preload_ready ? (isTr ? "Hazır" : "Ready") : isTr ? "Eksik" : "Missing"
                  }`
                : isTr
                ? "Kullanıcılar ilk bağlantıda SSL Stripping saldırılarına maruz kalabilir."
                : "Users may be downgraded to HTTP via SSL Stripping."}
            </div>
          </div>

          {r.hsts_status.warnings.length > 0 && (
            <div className="sec-card sec-card--warn">
              <h4 className="sec-card-title">
                {isTr ? "HSTS İyileştirme Uyarıları" : "HSTS Hardening Warnings"}
              </h4>
              <div className="sec-checklist">
                {r.hsts_status.warnings.map((warn, wIdx) => (
                  <div key={wIdx} className="sec-check-item">
                    <span className="sec-check-icon is-warn">!</span>
                    <span>{warn}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="sec-kv-box">
            <div className="sec-kv-label">{isTr ? "Mevcut Ham Başlık" : "Raw HTTP Header"}</div>
            <div className="sec-kv-val is-info">
              {r.hsts_status.raw_header ||
                (isTr
                  ? "Strict-Transport-Security başlığı döndürülmedi."
                  : "No Strict-Transport-Security header returned.")}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: HAZIR NGINX & APACHE SSL KODU ── */}
      {activeTab === "CONFIG" && (
        <div className="sec-stack">
          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🌐</span>
                <span>
                  {isTr ? "Nginx Sıkılaştırılmış SSL/TLS Yapılandırması" : "Nginx Hardened TLS Config"}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(r.recommended_nginx_conf, "nginx-tls")}
                className={`sec-copy-btn ${copiedId === "nginx-tls" ? "is-copied" : ""}`}
              >
                {copiedId === "nginx-tls"
                  ? isTr
                    ? "Kopyalandı!"
                    : "Copied!"
                  : isTr
                  ? "Kopyala"
                  : "Copy"}
              </button>
            </div>
            <pre className="sec-pre">{r.recommended_nginx_conf}</pre>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>⚡</span>
                <span>{isTr ? "Apache Web Sunucusu SSL Kuralı" : "Apache SSL Config"}</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(r.recommended_apache_conf, "apache-tls")}
                className={`sec-copy-btn ${copiedId === "apache-tls" ? "is-copied" : ""}`}
              >
                {copiedId === "apache-tls"
                  ? isTr
                    ? "Kopyalandı!"
                    : "Copied!"
                  : isTr
                  ? "Kopyala"
                  : "Copy"}
              </button>
            </div>
            <pre className="sec-pre">{r.recommended_apache_conf}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
