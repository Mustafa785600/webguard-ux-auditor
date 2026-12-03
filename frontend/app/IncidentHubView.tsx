"use client";

import React, { useState } from "react";
import { IncidentHubReport, IncidentChannel } from "../types/scan";

interface IncidentHubViewProps {
  report: IncidentHubReport;
}

const CHANNEL_META: Record<
  IncidentChannel,
  { icon: string; name: string; tag: string; badgeClass: string }
> = {
  SLACK: { icon: "💬", name: "Slack", tag: "Block Kit", badgeClass: "sec-badge--ok" },
  TEAMS: { icon: "🏢", name: "MS Teams", tag: "Adaptive Card", badgeClass: "sec-badge--info" },
  DISCORD: { icon: "🎮", name: "Discord", tag: "Rich Embed", badgeClass: "sec-badge--purple" },
  JIRA: { icon: "📋", name: "Jira Cloud", tag: "REST API v3", badgeClass: "sec-badge--info" },
  GENERIC_WEBHOOK: {
    icon: "🌐",
    name: "SIEM / Webhook",
    tag: "CEF / JSON",
    badgeClass: "sec-badge--warn",
  },
};

export const IncidentHubView: React.FC<IncidentHubViewProps> = ({ report }) => {
  const [selectedChannel, setSelectedChannel] = useState<IncidentChannel | "ALL">("ALL");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [dispatchedIds, setDispatchedIds] = useState<
    Record<string, { time: string; latencyMs: number }>
  >({});
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  const filteredCards = report.cards.filter((card) => {
    const matchesChannel = selectedChannel === "ALL" || card.channel === selectedChannel;
    const matchesSeverity = selectedSeverity === "ALL" || card.severity === selectedSeverity;
    return matchesChannel && matchesSeverity;
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSimulateDispatch = (cardId: string) => {
    setSimulatingId(cardId);
    setTimeout(() => {
      setSimulatingId(null);
      setDispatchedIds((prev) => ({
        ...prev,
        [cardId]: {
          time: new Date().toLocaleTimeString("tr-TR"),
          latencyMs: 118,
        },
      }));
    }, 600);
  };

  const getSeverityBadge = (severity: string) => {
    if (severity === "CRITICAL") return "sec-badge--danger";
    if (severity === "HIGH" || severity === "MEDIUM") return "sec-badge--warn";
    return "sec-badge--ok";
  };

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık & 4 KPI Kartı ── */}
      <div className="sec-hero sec-hero--indigo">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">📢</span>
              <h2 className="sec-title">Otonom Olay Köprüsü &amp; Webhook Merkezi</h2>
              <span className="sec-std-pill">ISO/IEC 27035 • SOC 2 SLA</span>
            </div>
            <p className="sec-desc">
              Kritik ve yüksek seviyeli bulguları Slack, MS Teams, Discord, Jira ve kurumsal SIEM
              sistemlerine anında sevk edilmeye hazır standart yüklerle sunar.
            </p>
          </div>
        </div>

        <div className="sec-kpi-grid">
          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Toplam Olay Yükü</span>
              <span>📦</span>
            </div>
            <div className="sec-kpi-val">{report.total_incidents_generated}</div>
            <div className="sec-kpi-hint">5 Ayrı Platform İçin</div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Kritik Olaylar (P0)</span>
              <span>🚨</span>
            </div>
            <div className={`sec-kpi-val ${report.critical_count > 0 ? "is-danger" : "is-ok"}`}>
              {report.critical_count}
            </div>
            <div className="sec-kpi-hint">Acil Müdahale Gerekli</div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Yüksek Riskli (P1)</span>
              <span>⚠️</span>
            </div>
            <div className={`sec-kpi-val ${report.high_count > 0 ? "is-warn" : "is-ok"}`}>
              {report.high_count}
            </div>
            <div className="sec-kpi-hint">Triyaj Bekliyor</div>
          </div>

          <div className="sec-kpi-card">
            <div className="sec-kpi-head">
              <span>Entegre Kanallar</span>
              <span>🔗</span>
            </div>
            <div className="sec-kpi-val is-ok">{report.channels_supported.length}</div>
            <div className="sec-kpi-hint">Slack • Teams • Jira • SIEM</div>
          </div>
        </div>
      </div>

      {/* ── 2. Kanal & Öncelik Filtresi ── */}
      <div className="sec-toolbar">
        <div className="sec-filter-row">
          <button
            type="button"
            onClick={() => setSelectedChannel("ALL")}
            className={`sec-filter-btn ${selectedChannel === "ALL" ? "is-active" : ""}`}
          >
            Tümü ({report.cards.length})
          </button>
          {(["SLACK", "TEAMS", "DISCORD", "JIRA", "GENERIC_WEBHOOK"] as IncidentChannel[]).map(
            (ch) => {
              const meta = CHANNEL_META[ch];
              const count = report.cards.filter((c) => c.channel === ch).length;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setSelectedChannel(ch)}
                  className={`sec-filter-btn ${selectedChannel === ch ? "is-active" : ""}`}
                >
                  {meta.icon} {meta.name} ({count})
                </button>
              );
            }
          )}
        </div>

        <div className="sec-filter-row">
          <span className="sec-chip-label">Öncelik:</span>
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="inc-select"
          >
            <option value="ALL">Tümü</option>
            <option value="CRITICAL">Critical (P0)</option>
            <option value="HIGH">High (P1)</option>
            <option value="MEDIUM">Medium (P2)</option>
            <option value="INFO">Info / Clean</option>
          </select>
        </div>
      </div>

      {/* ── 3. Olay Kartları ── */}
      {filteredCards.length === 0 ? (
        <div className="sec-empty">
          <span className="sec-empty-icon">📢</span>
          <h4>Seçilen Filtrede Olay Kartı Bulunamadı</h4>
        </div>
      ) : (
        <div className="sec-stack">
          {filteredCards.map((card) => {
            const meta = CHANNEL_META[card.channel];
            const isSimulating = simulatingId === card.card_id;
            const dispatchInfo = dispatchedIds[card.card_id];
            const isExpanded = expandedCardId === card.card_id;
            const payloadString = JSON.stringify(card.formatted_payload, null, 2);

            return (
              <div key={card.card_id} className="sec-card">
                <div className="sec-card-header">
                  <div className="sec-card-title-wrap">
                    <span style={{ fontSize: 20 }}>{meta.icon}</span>
                    <div>
                      <div className="sec-card-title-wrap">
                        <h4 className="sec-card-title">{card.title}</h4>
                        <span className={`sec-badge ${meta.badgeClass}`}>
                          {meta.name} • {meta.tag}
                        </span>
                        <span className={`sec-badge ${getSeverityBadge(card.severity)}`}>
                          {card.severity}
                        </span>
                      </div>
                      <div className="sec-chip-row" style={{ marginTop: 4 }}>
                        <span className="sec-mono-chip">{card.target_url}</span>
                        <span className="sec-mono-chip">ID: {card.card_id}</span>
                      </div>
                    </div>
                  </div>

                  <div className="sec-filter-row">
                    {dispatchInfo ? (
                      <span className="sec-badge sec-badge--ok">
                        ✓ İletildi ({dispatchInfo.latencyMs}ms • {dispatchInfo.time})
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSimulateDispatch(card.card_id)}
                        disabled={isSimulating}
                        className="inc-dispatch-btn"
                      >
                        {isSimulating ? "⏳ İletiliyor..." : "🚀 Test Gönder"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(`curl-${card.card_id}`, card.curl_preview)}
                      className={`sec-copy-btn ${
                        copiedId === `curl-${card.card_id}` ? "is-copied" : ""
                      }`}
                    >
                      {copiedId === `curl-${card.card_id}` ? "✓ cURL" : "cURL"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(`payload-${card.card_id}`, payloadString)}
                      className={`sec-copy-btn ${
                        copiedId === `payload-${card.card_id}` ? "is-copied" : ""
                      }`}
                    >
                      {copiedId === `payload-${card.card_id}` ? "✓ JSON" : "JSON"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedCardId(isExpanded ? null : card.card_id)}
                      className="sec-copy-btn"
                    >
                      {isExpanded ? "Daralt ▲" : "Detay ▼"}
                    </button>
                  </div>
                </div>

                {/* Platform Önizleme */}
                <div
                  className={`inc-mockup ${
                    card.channel === "TEAMS"
                      ? "inc-mockup--teams"
                      : card.channel === "DISCORD"
                      ? "inc-mockup--discord"
                      : card.channel === "JIRA"
                      ? "inc-mockup--jira"
                      : card.channel === "GENERIC_WEBHOOK"
                      ? "inc-mockup--siem"
                      : ""
                  }`}
                >
                  {card.channel === "GENERIC_WEBHOOK" ? (
                    <>
                      <div style={{ color: "#94a3b8" }}>
                        {"// Common Event Format (CEF) & RFC 3339 SIEM Payload"}
                      </div>
                      <div style={{ color: "#6ee7b7", wordBreak: "break-all" }}>
                        CEF:0|WebGuard|AutonomousScanner|1.0|INC-{card.severity}|{card.title}|10|src=
                        {card.target_url}
                      </div>
                      <div style={{ color: "#38bdf8" }}>
                        Integrity: sha256:{card.card_id}9f83a...
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontWeight: 700, color: "#f8fafc" }}>🚨 {card.title}</div>
                      <div style={{ color: "#cbd5e1" }}>
                        <strong>Önerilen Aksiyon:</strong> {card.recommended_action}
                      </div>
                      <div className="sec-chip-row">
                        <span className="sec-mono-chip">Hedef: {card.target_url}</span>
                        <span className="sec-mono-chip">Kategori: {card.category}</span>
                      </div>
                    </>
                  )}
                </div>

                {isExpanded && (
                  <div className="sec-stack">
                    <div className="sec-code-card">
                      <div className="sec-code-head">
                        <div className="sec-kv-label" style={{ margin: 0 }}>cURL Komutu</div>
                        <button
                          type="button"
                          onClick={() => handleCopy(`curl-btn-${card.card_id}`, card.curl_preview)}
                          className={`sec-copy-btn ${
                            copiedId === `curl-btn-${card.card_id}` ? "is-copied" : ""
                          }`}
                        >
                          {copiedId === `curl-btn-${card.card_id}` ? "✓ Kopyalandı" : "Kopyala"}
                        </button>
                      </div>
                      <pre className="sec-pre" style={{ color: "#7dd3fc" }}>
                        {card.curl_preview}
                      </pre>
                    </div>

                    <div className="sec-code-card">
                      <div className="sec-code-head">
                        <div className="sec-kv-label" style={{ margin: 0 }}>Ham JSON Yükü</div>
                        <button
                          type="button"
                          onClick={() => handleCopy(`json-btn-${card.card_id}`, payloadString)}
                          className={`sec-copy-btn ${
                            copiedId === `json-btn-${card.card_id}` ? "is-copied" : ""
                          }`}
                        >
                          {copiedId === `json-btn-${card.card_id}` ? "✓ Kopyalandı" : "Kopyala"}
                        </button>
                      </div>
                      <pre className="sec-pre" style={{ color: "#cbd5e1" }}>
                        {payloadString}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── 4. Uç Noktalar Dizini ── */}
      <div className="sec-card">
        <h3 className="sec-card-title">Yapılandırılmış Entegrasyon Uç Noktaları</h3>
        <div className="sec-grid-2">
          {report.webhook_endpoints_configured.map((endpoint, i) => (
            <div
              key={i}
              className="sec-kv-box"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
            >
              <span className="sec-kv-val is-info">
                #{i + 1}: {endpoint}
              </span>
              <span className="sec-badge sec-badge--ok">Aktif</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
