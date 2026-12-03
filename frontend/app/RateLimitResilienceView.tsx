"use client";

import { useState } from "react";
import type { RateLimitResilienceReport, RateLimitStatus } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface RateLimitResilienceViewProps {
  report?: RateLimitResilienceReport | null;
  lang?: Language;
}

const STATUS_CONFIG: Record<
  RateLimitStatus,
  { labelTr: string; labelEn: string; icon: string; badgeClass: string; descTr: string; descEn: string }
> = {
  ENFORCED_HTTP_429: {
    labelTr: "Hız Sınırı Aktif (HTTP 429)",
    labelEn: "Rate-Limiting Enforced (HTTP 429)",
    icon: "🛡️",
    badgeClass: "sec-badge--ok",
    descTr: "Sunucu istek patlamasını algılayarak standart HTTP 429 Too Many Requests engeli uyguladı.",
    descEn: "Server detected burst traffic and enforced HTTP 429 Too Many Requests.",
  },
  ENFORCED_ACCOUNT_LOCK: {
    labelTr: "Hesap / IP Kısıtlaması Aktif",
    labelEn: "Account / IP Throttling Active",
    icon: "🔒",
    badgeClass: "sec-badge--info",
    descTr: "Sunucu ardışık başarısız denemeleri tespit ederek erişimi engelledi (HTTP 403 / IP Throttling).",
    descEn: "Server blocked consecutive bursts via IP or account throttling.",
  },
  PARTIAL_DELAY: {
    labelTr: "Kademeli Gecikme (Tarpit)",
    labelEn: "Progressive Latency (Tarpit)",
    icon: "⏳",
    badgeClass: "sec-badge--warn",
    descTr: "Sunucu HTTP 429 dönmedi ancak yanıt süresini kademeli olarak uzatarak kaba kuvveti yavaşlattı.",
    descEn: "No HTTP 429 returned, though response latency increased progressively.",
  },
  NOT_ENFORCED: {
    labelTr: "Hız Sınırı Yok (Savunmasız)",
    labelEn: "No Rate Limiting (Vulnerable)",
    icon: "🚨",
    badgeClass: "sec-badge--danger",
    descTr: "Sunucu art arda gelen tüm istekleri sınırlamasız kabul etti. Kaba kuvvet ve DoS riskine açıktır.",
    descEn: "All burst requests succeeded without throttling. Exposed to brute-force and DoS.",
  },
};

const CODE_TEMPLATES = {
  slowapi: {
    title: "FastAPI / SlowAPI (Python)",
    code: `# pip install slowapi
from fastapi import FastAPI, Request
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)
app = FastAPI()
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

@app.post("/api/auth/login")
@limiter.limit("5/minute")
async def login(request: Request):
    return {"status": "authenticated"}`,
  },
  nginx: {
    title: "Nginx Reverse Proxy",
    code: `# nginx.conf http bloğu
limit_req_zone $binary_remote_addr zone=login_limit:10m rate=2r/s;
limit_req_status 429;

server {
    location /api/auth/login {
        limit_req zone=login_limit burst=5 nodelay;
        proxy_pass http://backend_upstream;
    }
}`,
  },
  express: {
    title: "Express.js (Node.js)",
    code: `// npm install express-rate-limit
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  statusCode: 429,
  standardHeaders: true,
  legacyHeaders: false,
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  // Giriş işlemleri...
});`,
  },
};

export default function RateLimitResilienceView({
  report,
  lang = "tr",
}: RateLimitResilienceViewProps) {
  const isTr = lang === "tr";
  const [activeCodeTab, setActiveCodeTab] = useState<"slowapi" | "nginx" | "express">("slowapi");
  const [copiedCode, setCopiedCode] = useState(false);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">⏱️</span>
        <h3>{isTr ? "Hız Sınırı Direnç Verisi Bulunamadı" : "No Rate-Limiting Data Available"}</h3>
        <p>
          {isTr
            ? "Bu tarama için hız sınırı ve kaba kuvvet denetimi henüz yürütülmedi veya hedef uç noktaya ulaşılamadı."
            : "Rate-limiting and brute-force audit was not executed for this scan or target was unreachable."}
        </p>
      </div>
    );
  }

  const r = report;
  const statusCfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.NOT_ENFORCED;
  const scoreTone =
    r.resilience_score >= 85 ? "is-ok" : r.resilience_score >= 60 ? "is-warn" : "is-danger";

  function handleCopyTemplate() {
    navigator.clipboard.writeText(CODE_TEMPLATES[activeCodeTab].code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık ve Direnç Skoru Özeti ── */}
      <div className="sec-hero sec-hero--purple">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">⏱️</span>
              <h2 className="sec-title">
                {isTr ? "Hız Sınırı ve Kaba Kuvvet Direnci" : "Rate-Limiting & Brute-Force Resilience"}
              </h2>
              <span className={`sec-badge ${statusCfg.badgeClass}`}>
                <span>{statusCfg.icon}</span>
                <span>{isTr ? statusCfg.labelTr : statusCfg.labelEn}</span>
              </span>
            </div>

            <p className="sec-desc">{isTr ? statusCfg.descTr : statusCfg.descEn}</p>

            <div className="sec-chip-row">
              <span className="sec-chip-label">{isTr ? "Hedef:" : "Endpoint:"}</span>
              <span className="sec-mono-chip">{r.tested_endpoint}</span>
              <span className="sec-chip-label">{isTr ? "Gönderilen:" : "Burst:"}</span>
              <span className="sec-mono-chip">
                {r.total_burst_requests} {isTr ? "Sentetik İstek" : "Synthetic Requests"}
              </span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${scoreTone}`}>
                {r.resilience_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "Direnç Skoru" : "Resilience"}</div>
            </div>

            <div className="sec-mini-stats">
              <div
                className={`sec-mini-stat ${
                  r.http_429_received ? "sec-mini-stat--ok" : "sec-mini-stat--danger"
                }`}
              >
                <span>{r.http_429_received ? "✓" : "✗"}</span>
                <span>{r.http_429_received ? "HTTP 429 Var" : "HTTP 429 Yok"}</span>
              </div>
              <div
                className={`sec-mini-stat ${
                  r.retry_after_header_present ? "sec-mini-stat--ok" : "sec-mini-stat--warn"
                }`}
              >
                <span>{r.retry_after_header_present ? "✓" : "⚠️"}</span>
                <span>{r.retry_after_header_present ? "Retry-After Var" : "Retry-After Yok"}</span>
              </div>
              <div className="sec-mini-stat">
                <span>🎯</span>
                <span>
                  {r.throttled_at_attempt
                    ? `${r.throttled_at_attempt}. ${isTr ? "İstekte Engel" : "Req Block"}`
                    : isTr
                    ? "Engellenmedi"
                    : "Unblocked"}
                </span>
              </div>
              <div className="sec-mini-stat sec-mini-stat--info">
                <span>📋</span>
                <span>
                  {Object.keys(r.rate_limit_headers).length} {isTr ? "Başlık" : "Headers"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Kurumsal Uyum Standartları ── */}
      <div className="sec-grid-3">
        <div className="sec-card">
          <div className="sec-card-title-wrap">
            <span>🏛️</span>
            <span className="sec-badge sec-badge--info">BDDK Madde 34</span>
          </div>
          <h4 className="sec-card-title">
            {isTr ? "Elektronik Bankacılık Koruması" : "Banking Brute-Force Guard"}
          </h4>
          <p className="sec-card-desc">
            {r.rate_limiting_detected
              ? isTr
                ? "Ardışık hatalı denemeler sınırlandırılarak BDDK şartı karşılanıyor."
                : "Consecutive attempts are throttled per BDDK requirements."
              : isTr
              ? "Hız sınırı bulunmaması BDDK denetimlerinde doğrudan Majör Bulgu sayılır."
              : "Missing rate-limit triggers a major finding in banking compliance audits."}
          </p>
        </div>

        <div className="sec-card">
          <div className="sec-card-title-wrap">
            <span>🛡️</span>
            <span className="sec-badge sec-badge--purple">OWASP API4:2023</span>
          </div>
          <h4 className="sec-card-title">Unrestricted Resource Consumption</h4>
          <p className="sec-card-desc">
            {isTr
              ? "Uç noktanın sınırsız istek tüketimine izin verip vermediği ve DoS direnci teyit edilir."
              : "Verifies endpoint protection against automated resource exhaustion and DoS."}
          </p>
        </div>

        <div className="sec-card">
          <div className="sec-card-title-wrap">
            <span>💳</span>
            <span className="sec-badge sec-badge--ok">PCI-DSS 8.3.4</span>
          </div>
          <h4 className="sec-card-title">
            {isTr ? "Kimlik Deneme Sınırlaması" : "Auth Attempt Throttling"}
          </h4>
          <p className="sec-card-desc">
            {isTr
              ? "Maksimum 6–10 başarısız denemeden sonra hesabın veya IP adresinin kısıtlanmasını şart koşar."
              : "Mandates temporary lockout or throttling after 6-10 failed login attempts."}
          </p>
        </div>
      </div>

      {/* ── 3. İstek Patlaması Akış Tablosu ── */}
      <div className="sec-table-wrap">
        <div className="sec-table-header">
          <h3>
            📊 {isTr ? "İstek Patlaması Akış Çizelgesi (Burst Timeline)" : "Burst Probing Timeline"}
          </h3>
          <span className="sec-badge sec-badge--neutral">
            {r.attempts.length} {isTr ? "Prob Yanıtı" : "Probes"}
          </span>
        </div>

        <table className="sec-table">
          <thead>
            <tr>
              <th>#</th>
              <th>{isTr ? "HTTP Kodu" : "Status"}</th>
              <th>{isTr ? "Gecikme" : "Latency"}</th>
              <th>{isTr ? "Kalan Kota" : "Remaining"}</th>
              <th>Retry-After</th>
              <th>{isTr ? "Sonuç" : "Outcome"}</th>
            </tr>
          </thead>
          <tbody>
            {r.attempts.map((att) => {
              const isThrottled = att.throttled;
              const codeBadge =
                att.status_code === 429
                  ? "sec-badge--purple"
                  : att.status_code >= 400
                  ? "sec-badge--warn"
                  : "sec-badge--ok";

              return (
                <tr key={att.attempt_number} className={isThrottled ? "is-highlight" : ""}>
                  <td style={{ fontFamily: "'JetBrains Mono', monospace" }}>#{att.attempt_number}</td>
                  <td>
                    <span className={`sec-badge ${codeBadge}`}>
                      {att.status_code === 0 ? "TIMEOUT" : att.status_code}
                    </span>
                  </td>
                  <td style={{ fontFamily: "'JetBrains Mono', monospace" }}>{att.latency_ms} ms</td>
                  <td style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    {att.rate_limit_remaining !== undefined && att.rate_limit_remaining !== null
                      ? att.rate_limit_remaining
                      : "—"}
                  </td>
                  <td style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    {att.retry_after_seconds ? `${att.retry_after_seconds}s` : "—"}
                  </td>
                  <td>
                    {isThrottled ? (
                      <span className="sec-badge sec-badge--purple">
                        🛡️ {isTr ? "Engellendi (Throttled)" : "Throttled"}
                      </span>
                    ) : (
                      <span className="sec-badge sec-badge--neutral">
                        {isTr ? "Doğrudan İletildi" : "Passed"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── 4. Sunucu Başlıkları & Hazır Koruma Kodları ── */}
      <div className="sec-grid-2">
        <div className="sec-card">
          <div className="sec-card-header">
            <h3 className="sec-card-title">
              📋 {isTr ? "Rate-Limit Yanıt Başlıkları" : "Rate-Limit Headers"}
            </h3>
            <span className="sec-badge sec-badge--neutral">RFC 6585</span>
          </div>

          {Object.keys(r.rate_limit_headers).length > 0 ? (
            <div className="sec-stack">
              {Object.entries(r.rate_limit_headers).map(([k, v]) => (
                <div
                  key={k}
                  className="sec-kv-box"
                  style={{ display: "flex", justifyContent: "space-between", gap: 10 }}
                >
                  <span className="sec-kv-val" style={{ color: "#d8b4fe", fontWeight: 700 }}>
                    {k}
                  </span>
                  <span className="sec-kv-val">{v}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="sec-kv-box">
              <div className="sec-card-desc">
                {isTr
                  ? "Yanıtlarda standart RateLimit-*, X-RateLimit-* veya Retry-After başlığı bulunamadı."
                  : "No standard RateLimit-*, X-RateLimit-*, or Retry-After headers were detected."}
              </div>
            </div>
          )}

          <div className="sec-callout sec-callout--info">
            <strong>💡 {isTr ? "Tavsiye:" : "Tip:"}</strong>{" "}
            {isTr
              ? "Kullanıcıya bekleme sayacı gösterebilmek için HTTP 429 yanıtlarında Retry-After başlığı döndürülmelidir."
              : "Include a Retry-After header with HTTP 429 responses so clients can display accurate wait timers."}
          </div>
        </div>

        <div className="sec-code-card">
          <div className="sec-code-head">
            <h4>
              <span>🛠️</span>
              <span>{isTr ? "Hazır Hız Sınırı Kod Şablonları" : "Rate-Limit Code Templates"}</span>
            </h4>
            <div className="sec-filter-row">
              {(["slowapi", "nginx", "express"] as const).map((tab) => (
                <button
                  type="button"
                  key={tab}
                  onClick={() => setActiveCodeTab(tab)}
                  className={`sec-filter-btn ${activeCodeTab === tab ? "is-active" : ""}`}
                >
                  {tab === "slowapi" ? "FastAPI" : tab === "nginx" ? "Nginx" : "Express"}
                </button>
              ))}
              <button
                type="button"
                onClick={handleCopyTemplate}
                className={`sec-copy-btn ${copiedCode ? "is-copied" : ""}`}
              >
                {copiedCode ? (isTr ? "Kopyalandı!" : "Copied!") : isTr ? "Kopyala" : "Copy"}
              </button>
            </div>
          </div>

          <pre className="sec-pre">{CODE_TEMPLATES[activeCodeTab].code}</pre>
        </div>
      </div>
    </div>
  );
}
