"use client";

import { useState, useMemo } from "react";
import type { APIContractDriftReport, SchemaDriftType } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface APIContractDriftViewProps {
  report?: APIContractDriftReport | null;
  lang?: Language;
}

const DRIFT_BADGES: Record<
  SchemaDriftType,
  { labelTr: string; labelEn: string; icon: string; badgeClass: string }
> = {
  TYPE_MISMATCH: {
    labelTr: "Tip Uyuşmazlığı",
    labelEn: "Type Mismatch",
    icon: "🔀",
    badgeClass: "sec-badge--danger",
  },
  MISSING_REQUIRED_FIELD: {
    labelTr: "Zorunlu Alan Eksik",
    labelEn: "Missing Required Field",
    icon: "⚠️",
    badgeClass: "sec-badge--warn",
  },
  UNDOCUMENTED_SHADOW_API: {
    labelTr: "Gölge API",
    labelEn: "Shadow API",
    icon: "👻",
    badgeClass: "sec-badge--purple",
  },
  STATUS_CODE_UNSPECIFIED: {
    labelTr: "Tanımsız Durum Kodu",
    labelEn: "Unspecified Status",
    icon: "❓",
    badgeClass: "sec-badge--info",
  },
  DEPRECATED_ENDPOINT_ACTIVE: {
    labelTr: "Kullanım Dışı API",
    labelEn: "Deprecated Active",
    icon: "⏳",
    badgeClass: "sec-badge--warn",
  },
  UNEXPECTED_FIELD: {
    labelTr: "Beklenmeyen Alan",
    labelEn: "Unexpected Field",
    icon: "📦",
    badgeClass: "sec-badge--neutral",
  },
};

const METHOD_BADGE: Record<string, string> = {
  GET: "sec-badge--info",
  POST: "sec-badge--ok",
  PUT: "sec-badge--warn",
  DELETE: "sec-badge--danger",
  PATCH: "sec-badge--purple",
};

const PYDANTIC_SNIPPET = `from pydantic import BaseModel, ConfigDict
from fastapi import FastAPI

app = FastAPI(title="FinTech API", version="2.4.0")

class AccountResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")  # Ekstra tanımsız alanları engeller
    account_id: int
    balance: float
    currency: str
    is_active: bool = True

@app.get("/api/accounts", response_model=AccountResponse)
async def get_account():
    return {"account_id": 1001, "balance": 1500.50, "currency": "TRY"}`;

const SCHEMATHESIS_SNIPPET = `# GitHub Actions CI Adımı
- name: Run Schemathesis API Contract Test
  run: |
    pip install schemathesis
    st run http://localhost:8000/openapi.json \\
      --checks all \\
      --validate-schema=true \\
      --hypothesis-max-examples=50`;

export default function APIContractDriftView({
  report,
  lang = "tr",
}: APIContractDriftViewProps) {
  const isTr = lang === "tr";
  const [activeSubTab, setActiveSubTab] = useState<"DRIFTS" | "SHADOW" | "CATALOG" | "FIXES">("DRIFTS");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filteredDrifts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (report?.drifts ?? []).filter((d) => {
      if (!q) return true;
      return (
        d.endpoint.toLowerCase().includes(q) ||
        (d.field_path || "").toLowerCase().includes(q) ||
        d.drift_type.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q)
      );
    });
  }, [report?.drifts, searchQuery]);

  const shadowEndpoints = useMemo(() => {
    return (report?.endpoints ?? []).filter((e) => !e.documented_in_spec);
  }, [report?.endpoints]);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">📋</span>
        <h3>{isTr ? "API Sözleşme Verisi Bulunamadı" : "No API Contract Data Available"}</h3>
        <p>
          {isTr
            ? "Bu tarama için API şartname ve şema sapması denetimi henüz yürütülmedi veya API trafiği yakalanamadı."
            : "API contract and schema drift audit has not been executed for this scan yet or no API traffic was captured."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.contract_compatibility_score >= 85
      ? "is-ok"
      : r.contract_compatibility_score >= 65
      ? "is-warn"
      : "is-danger";

  function handleCopy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık ve Skor Kartı ── */}
      <div className="sec-hero sec-hero--sky">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">📋</span>
              <h2 className="sec-title">
                {isTr ? "API Sözleşme ve Şema Sapması" : "API Contract & Schema Drift"}
              </h2>
              <span className={`sec-badge ${r.spec_detected ? "sec-badge--ok" : "sec-badge--warn"}`}>
                {r.spec_detected
                  ? `OpenAPI: ${r.spec_title || (isTr ? "Aktif" : "Active")} (v${r.spec_version || "1.0"})`
                  : isTr
                  ? "Açık OpenAPI Şartnamesi Yok"
                  : "No Public OpenAPI Spec"}
              </span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "Resmi OpenAPI / Swagger şartnamesi ile canlı ağ trafiğindeki API yanıtları karşılaştırılarak tip uyuşmazlığı, eksik alanlar ve Gölge API'ler (OWASP API8/9) tespit edilir."
                : "Compares OpenAPI/Swagger specs against live network traces to catch schema drift and undocumented Shadow APIs."}
            </p>

            <div className="sec-chip-row">
              {r.spec_url && (
                <>
                  <span className="sec-chip-label">{isTr ? "Şartname URL:" : "Spec URL:"}</span>
                  <span className="sec-mono-chip">{r.spec_url}</span>
                </>
              )}
              <span className="sec-chip-label">{isTr ? "Rota Sayısı:" : "Endpoints:"}</span>
              <span className="sec-mono-chip">
                {r.total_endpoints_evaluated} {isTr ? "Rota" : "Routes"}
              </span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${scoreTone}`}>
                {r.contract_compatibility_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "Sözleşme Uyumu" : "Contract Score"}</div>
            </div>

            <div className="sec-mini-stats">
              <div className="sec-mini-stat sec-mini-stat--ok">
                <span>✓</span>
                <span>
                  {r.documented_endpoints_count} {isTr ? "Kayıtlı" : "Documented"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${
                  r.shadow_endpoints_count > 0 ? "sec-mini-stat--warn" : ""
                }`}
              >
                <span>👻</span>
                <span>
                  {r.shadow_endpoints_count} {isTr ? "Gölge API" : "Shadow API"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${
                  r.total_drifts_detected > 0 ? "sec-mini-stat--danger" : "sec-mini-stat--ok"
                }`}
              >
                <span>⚡</span>
                <span>
                  {r.total_drifts_detected} {isTr ? "Sapma" : "Drifts"}
                </span>
              </div>
              <div className="sec-mini-stat sec-mini-stat--info">
                <span>⚖️</span>
                <span>OWASP API8/9</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Alt Sekmeler & Arama ── */}
      <div className="sec-toolbar">
        <div className="sec-filter-row">
          <button
            type="button"
            onClick={() => setActiveSubTab("DRIFTS")}
            className={`sec-tab-btn ${activeSubTab === "DRIFTS" ? "is-active" : ""}`}
          >
            <span>⚡ {isTr ? "Şema Sapmaları" : "Schema Drifts"}</span>
            <span className="sec-tab-count">{r.drifts.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("SHADOW")}
            className={`sec-tab-btn ${activeSubTab === "SHADOW" ? "is-active" : ""}`}
          >
            <span>👻 {isTr ? "Gölge API" : "Shadow APIs"}</span>
            <span className="sec-tab-count">{shadowEndpoints.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("CATALOG")}
            className={`sec-tab-btn ${activeSubTab === "CATALOG" ? "is-active" : ""}`}
          >
            <span>📑 {isTr ? "Uç Nokta Kataloğu" : "Endpoint Catalog"}</span>
            <span className="sec-tab-count">{r.endpoints.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("FIXES")}
            className={`sec-tab-btn ${activeSubTab === "FIXES" ? "is-active" : ""}`}
          >
            <span>🛠️ {isTr ? "Düzeltme Kodları" : "Remediation"}</span>
          </button>
        </div>

        {activeSubTab === "DRIFTS" && (
          <div className="sec-search-wrap">
            <span className="sec-search-icon">🔍</span>
            <input
              type="text"
              placeholder={isTr ? "Rota veya alan ara..." : "Search route or field..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="sec-search-input"
            />
          </div>
        )}
      </div>

      {/* ── TAB 1: ŞEMA SAPMALARI ── */}
      {activeSubTab === "DRIFTS" && (
        <div className="sec-stack">
          {filteredDrifts.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">🎉</span>
              <h4>{isTr ? "Hiçbir Şema Sapması Bulunmadı!" : "Zero Schema Drifts Detected!"}</h4>
              <p>
                {isTr
                  ? "Tüm çalışma zamanı API yanıtları OpenAPI şartnamesiyle %100 uyumludur."
                  : "All runtime API responses match the OpenAPI specification 100%."}
              </p>
            </div>
          ) : (
            filteredDrifts.map((drift, idx) => {
              const badgeCfg = DRIFT_BADGES[drift.drift_type] || DRIFT_BADGES.TYPE_MISMATCH;
              const methodBadge = METHOD_BADGE[drift.method] || "sec-badge--neutral";

              return (
                <div
                  key={idx}
                  className={`sec-card ${drift.severity === "HIGH" ? "sec-card--danger" : "sec-card--warn"}`}
                >
                  <div className="sec-card-header">
                    <div className="sec-card-title-wrap">
                      <span className={`sec-badge ${methodBadge}`}>{drift.method}</span>
                      <h4 className="sec-card-title" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                        {drift.endpoint}
                      </h4>
                      {drift.field_path && (
                        <span className="sec-mono-chip">
                          {isTr ? "alan:" : "field:"} {drift.field_path}
                        </span>
                      )}
                    </div>

                    <div className="sec-filter-row">
                      <span className={`sec-badge ${badgeCfg.badgeClass}`}>
                        <span>{badgeCfg.icon}</span>
                        <span>{isTr ? badgeCfg.labelTr : badgeCfg.labelEn}</span>
                      </span>
                      <span
                        className={`sec-badge ${
                          drift.severity === "HIGH" ? "sec-badge--danger" : "sec-badge--warn"
                        }`}
                      >
                        {drift.severity}
                      </span>
                    </div>
                  </div>

                  <p className="sec-card-desc">{drift.description}</p>

                  <div className="sec-kv-grid">
                    <div className="sec-kv-box">
                      <div className="sec-kv-label">
                        📄 {isTr ? "Beklenen Şartname" : "Expected Contract"}
                      </div>
                      <div className="sec-kv-val is-ok">{drift.expected_contract}</div>
                    </div>

                    <div className="sec-kv-box">
                      <div className="sec-kv-label">
                        ⚡ {isTr ? "Gerçekleşen Yanıt" : "Actual Runtime"}
                      </div>
                      <div className="sec-kv-val is-danger">{drift.actual_runtime}</div>
                    </div>
                  </div>

                  <div className="sec-callout sec-callout--info">
                    <strong>💡 {isTr ? "Çözüm:" : "Fix:"}</strong> {drift.recommended_fix}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ── TAB 2: GÖLGE API RADARI ── */}
      {activeSubTab === "SHADOW" && (
        <div className="sec-stack">
          <div className="sec-callout sec-callout--info">
            <strong>👻 OWASP API9:2023 — Gölge API Koruması:</strong>{" "}
            {isTr
              ? "Gölge API'ler, istemcinin çağırdığı ancak resmi OpenAPI dokümantasyonunda yer almayan uç noktalardır."
              : "Shadow APIs are client-invoked endpoints missing from official OpenAPI documentation."}
          </div>

          {shadowEndpoints.length === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">🛡️</span>
              <h4>{isTr ? "Gölge API Tespit Edilmedi" : "No Shadow APIs Detected"}</h4>
              <p>
                {isTr
                  ? "İstemcinin yaptığı tüm API çağrıları şartnamede eksiksiz belgelenmiştir."
                  : "All client API calls are properly documented in the specification."}
              </p>
            </div>
          ) : (
            <div className="sec-grid-2">
              {shadowEndpoints.map((ep, idx) => {
                const methodBadge = METHOD_BADGE[ep.method] || "sec-badge--neutral";
                return (
                  <div key={idx} className="sec-card sec-card--warn">
                    <div className="sec-card-header">
                      <div className="sec-card-title-wrap">
                        <span className={`sec-badge ${methodBadge}`}>{ep.method}</span>
                        <h4 className="sec-card-title" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                          {ep.path}
                        </h4>
                      </div>
                      <span className="sec-badge sec-badge--purple">
                        {isTr ? "Şartnamede Yok" : "Undocumented"}
                      </span>
                    </div>

                    <p className="sec-card-desc">
                      {isTr
                        ? "Ön yüz bu rotayı çağırıyor ancak OpenAPI spesifikasyonunda tanımlanmamış."
                        : "Frontend calls this route, yet it is absent from the OpenAPI spec."}
                    </p>

                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                      <span className="sec-mono-chip">
                        HTTP: {ep.runtime_status_code || (isTr ? "Bilinmiyor" : "Unknown")}
                      </span>
                      <span className="sec-badge sec-badge--warn">
                        {isTr ? "Envantere Ekleyin" : "Add to Inventory"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: UÇ NOKTA KATALOĞU ── */}
      {activeSubTab === "CATALOG" && (
        <div className="sec-table-wrap">
          <div className="sec-table-header">
            <h3>
              📑 {isTr ? "Kayıtlı API Uç Noktaları" : "Registered Endpoints"} ({r.endpoints.length})
            </h3>
            <span className="sec-badge sec-badge--neutral">OpenAPI 3.0 / 3.1</span>
          </div>

          <table className="sec-table">
            <thead>
              <tr>
                <th>{isTr ? "Metot & Rota" : "Method & Route"}</th>
                <th>{isTr ? "Açıklama" : "Summary"}</th>
                <th>{isTr ? "Şartname" : "Spec Status"}</th>
                <th>{isTr ? "Çalışma Zamanı" : "Runtime"}</th>
                <th>{isTr ? "Sapma" : "Drifts"}</th>
              </tr>
            </thead>
            <tbody>
              {r.endpoints.map((ep, idx) => {
                const methodBadge = METHOD_BADGE[ep.method] || "sec-badge--neutral";
                return (
                  <tr key={idx}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className={`sec-badge ${methodBadge}`}>{ep.method}</span>
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700 }}>
                          {ep.path}
                        </span>
                      </div>
                    </td>
                    <td>{ep.summary || "—"}</td>
                    <td>
                      {ep.documented_in_spec ? (
                        <span className="sec-badge sec-badge--ok">
                          {isTr ? "✓ Belgelenmiş" : "✓ Documented"}
                        </span>
                      ) : (
                        <span className="sec-badge sec-badge--purple">
                          👻 {isTr ? "Gölge API" : "Shadow API"}
                        </span>
                      )}
                    </td>
                    <td>
                      {ep.runtime_status_code ? (
                        <span className="sec-badge sec-badge--info">HTTP {ep.runtime_status_code}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {ep.drift_count > 0 ? (
                        <span className="sec-badge sec-badge--danger">
                          {ep.drift_count} {isTr ? "Sapma" : "Drifts"}
                        </span>
                      ) : (
                        <span className="sec-badge sec-badge--ok">
                          0 {isTr ? "Sapma" : "Drifts"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 4: DÜZELTME KODLARI ── */}
      {activeSubTab === "FIXES" && (
        <div className="sec-grid-2">
          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🐍</span>
                <span>FastAPI &amp; Pydantic V2 Tip Güvencesi</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(PYDANTIC_SNIPPET, "pydantic")}
                className={`sec-copy-btn ${copiedKey === "pydantic" ? "is-copied" : ""}`}
              >
                {copiedKey === "pydantic"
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
                ? "Beklenmeyen alan sızıntılarını önlemek için FastAPI response_model ve extra='forbid' kullanın."
                : "Use FastAPI response_model and extra='forbid' to enforce strict schema outputs."}
            </p>
            <pre className="sec-pre">{PYDANTIC_SNIPPET}</pre>
          </div>

          <div className="sec-code-card">
            <div className="sec-code-head">
              <h4>
                <span>🛡️</span>
                <span>CI/CD Şema Doğrulama (Schemathesis)</span>
              </h4>
              <button
                type="button"
                onClick={() => handleCopy(SCHEMATHESIS_SNIPPET, "schemathesis")}
                className={`sec-copy-btn ${copiedKey === "schemathesis" ? "is-copied" : ""}`}
              >
                {copiedKey === "schemathesis"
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
                ? "Her Pull Request aşamasında canlı API yanıtlarını OpenAPI şemasına karşı otomatik test edin."
                : "Validate live responses against your OpenAPI schema in CI on every Pull Request."}
            </p>
            <pre className="sec-pre">{SCHEMATHESIS_SNIPPET}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
