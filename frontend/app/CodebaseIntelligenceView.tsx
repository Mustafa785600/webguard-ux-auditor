"use client";

import { useState, useEffect, useMemo } from "react";
import type {
  CodebaseIntelligenceReport,
  CodeSymbolNode,
  ArchitectureLayer,
  FullStackFlow,
} from "@/types/scan";
import { getCodebaseIntelligence } from "@/lib/api";

interface CodebaseIntelligenceViewProps {
  initialReport?: CodebaseIntelligenceReport | null;
}

const LAYER_CONFIG: Record<
  ArchitectureLayer,
  { label: string; icon: string; badgeClass: string }
> = {
  FRONTEND_UI: {
    label: "Frontend & UI",
    icon: "🎨",
    badgeClass: "sec-badge--info",
  },
  API_CONTROLLER: {
    label: "API Kontrolcüleri",
    icon: "⚡",
    badgeClass: "sec-badge--warn",
  },
  SERVICE_LOGIC: {
    label: "İş Mantığı & Servisler",
    icon: "⚙️",
    badgeClass: "sec-badge--ok",
  },
  SECURITY_GUARD: {
    label: "Güvenlik & Savunma",
    icon: "🛡️",
    badgeClass: "sec-badge--danger",
  },
  DATA_MODEL: {
    label: "Veri Modelleri (Schema)",
    icon: "📦",
    badgeClass: "sec-badge--purple",
  },
  INFRA_CONFIG: {
    label: "Altyapı & Yapılandırma",
    icon: "🔧",
    badgeClass: "sec-badge--neutral",
  },
};

export default function CodebaseIntelligenceView({
  initialReport,
}: CodebaseIntelligenceViewProps) {
  const [report, setReport] = useState<CodebaseIntelligenceReport | null>(initialReport ?? null);
  const [loading, setLoading] = useState<boolean>(!initialReport);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedLayer, setSelectedLayer] = useState<string>("ALL");
  const [selectedSymbolId, setSelectedSymbolId] = useState<string | null>(
    initialReport?.symbols?.[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<"SYMBOLS" | "FLOWS" | "PIPELINE">("SYMBOLS");

  useEffect(() => {
    if (initialReport || report) return;
    let cancelled = false;
    getCodebaseIntelligence()
      .then((data) => {
        if (cancelled) return;
        setReport(data);
        if (data.symbols?.length > 0) {
          setSelectedSymbolId(data.symbols[0].id);
        }
      })
      .catch((err) => {
        console.error("Codebase intelligence fetch failed:", err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialReport, report]);

  const filteredSymbols = useMemo(() => {
    if (!report?.symbols) return [];
    const q = searchQuery.toLowerCase().trim();
    return report.symbols.filter((sym) => {
      const matchesLayer = selectedLayer === "ALL" || sym.layer === selectedLayer;
      if (!matchesLayer) return false;
      if (!q) return true;
      return (
        sym.name.toLowerCase().includes(q) ||
        sym.file_path.toLowerCase().includes(q) ||
        sym.purpose_summary.toLowerCase().includes(q)
      );
    });
  }, [report, searchQuery, selectedLayer]);

  const selectedSymbol: CodeSymbolNode | null = useMemo(() => {
    if (!report?.symbols?.length) return null;
    if (selectedSymbolId) {
      const match = report.symbols.find((s) => s.id === selectedSymbolId);
      if (match) return match;
    }
    return filteredSymbols[0] ?? report.symbols[0] ?? null;
  }, [report, selectedSymbolId, filteredSymbols]);

  async function handleRescan() {
    setLoading(true);
    try {
      const data = await getCodebaseIntelligence();
      setReport(data);
      if (data.symbols?.length > 0) {
        setSelectedSymbolId(data.symbols[0].id);
      }
    } catch (err) {
      console.error("Codebase intelligence rescan failed:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="sec-empty">
        <div className="cb-spinner" />
        <h3>Kod Tabanı AST Hiyerarşisi Taranıyor...</h3>
        <p>Mimari katmanlar, sembol bağımlılıkları ve etki yarıçapı (Blast Radius) çözümleniyor.</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🧬</span>
        <h3>Kod Tabanı Mimari Zeka Raporu Yüklenemedi</h3>
        <p>Backend servisinin çalıştığından emin olun ve tekrar deneyin.</p>
      </div>
    );
  }

  const scoreTone =
    report.architectural_health_score >= 85
      ? "is-ok"
      : report.architectural_health_score >= 65
      ? "is-warn"
      : "is-danger";

  return (
    <div className="sec-dash">
      {/* ── 1. Mimari Sağlık ve İstatistik Başlığı ── */}
      <div className="sec-hero sec-hero--indigo">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🧬</span>
              <h2 className="sec-title">Bütünsel Kod Tabanı ve Mimari Zeka Motoru</h2>
              <span className="sec-badge sec-badge--ok">A+ AST Analizi</span>
            </div>

            <p className="sec-desc">
              Tüm projenin kaynak kodlarını tarayarak her sembolün amacını, katman dağılımını,
              uçtan uca veri akışlarını ve değişiklik etki yarıçapını (Blast Radius) haritalar.
            </p>

            {report.detected_frameworks?.length > 0 && (
              <div className="sec-chip-row">
                <span className="sec-chip-label">Teknolojiler:</span>
                {report.detected_frameworks.map((fw) => (
                  <span key={fw} className="sec-mono-chip">
                    {fw}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${scoreTone}`}>
                {report.architectural_health_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">Mimari Sağlık</div>
            </div>

            <div className="sec-mini-stats">
              <div className="sec-mini-stat">
                <span>📁</span>
                <span>{report.total_files} Dosya</span>
              </div>
              <div className="sec-mini-stat sec-mini-stat--info">
                <span>📏</span>
                <span>{report.total_lines_of_code.toLocaleString()} Satır</span>
              </div>
              <div className="sec-mini-stat">
                <span>🧩</span>
                <span>{report.total_symbols} Sembol</span>
              </div>
              <div className="sec-mini-stat sec-mini-stat--ok">
                <span>🌊</span>
                <span>{report.full_stack_flows?.length || 0} Akış</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Görünüm Sekmeleri ── */}
      <div className="sec-toolbar" style={{ padding: "10px 14px" }}>
        <div className="sec-filter-row">
          <button
            type="button"
            onClick={() => setActiveTab("SYMBOLS")}
            className={`sec-tab-btn ${activeTab === "SYMBOLS" ? "is-active" : ""}`}
          >
            <span>🧩 Sembol Müfettişi</span>
            <span className="sec-tab-count">{report.total_symbols}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("FLOWS")}
            className={`sec-tab-btn ${activeTab === "FLOWS" ? "is-active" : ""}`}
          >
            <span>🔄 Uçtan Uca Akışlar</span>
            <span className="sec-tab-count">{report.full_stack_flows?.length || 0}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("PIPELINE")}
            className={`sec-tab-btn ${activeTab === "PIPELINE" ? "is-active" : ""}`}
          >
            <span>🏛️ 5 Katmanlı Mimari</span>
          </button>
        </div>

        <button type="button" onClick={handleRescan} className="sec-copy-btn">
          ↻ Yeniden Tara
        </button>
      </div>

      {/* ── TAB 1: SEMBOL VE KOD MÜFETTİŞİ ── */}
      {activeTab === "SYMBOLS" && (
        <div className="sec-stack">
          <div className="sec-toolbar">
            <div className="sec-filter-row">
              <button
                type="button"
                onClick={() => setSelectedLayer("ALL")}
                className={`sec-filter-btn ${selectedLayer === "ALL" ? "is-active" : ""}`}
              >
                Hepsi ({report.symbols.length})
              </button>
              {(Object.keys(LAYER_CONFIG) as ArchitectureLayer[]).map((layer) => {
                const cfg = LAYER_CONFIG[layer];
                const count = report.layer_distribution?.[layer] ?? 0;
                if (count === 0) return null;
                return (
                  <button
                    type="button"
                    key={layer}
                    onClick={() => setSelectedLayer(layer)}
                    className={`sec-filter-btn ${selectedLayer === layer ? "is-active" : ""}`}
                  >
                    {cfg.icon} {cfg.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="sec-search-wrap">
              <span className="sec-search-icon">🔍</span>
              <input
                type="text"
                placeholder="Sembol, dosya veya amaç ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="sec-search-input"
              />
            </div>
          </div>

          <div className="cb-split-grid">
            {/* Sol Liste */}
            <div className="cb-symbol-list">
              {filteredSymbols.length === 0 ? (
                <div className="sec-empty" style={{ padding: 28 }}>
                  <span className="sec-empty-icon">🔍</span>
                  <h4>Sembol Bulunamadı</h4>
                  <p>Arama kriterinize veya seçili katmana uygun sembol yok.</p>
                </div>
              ) : (
                filteredSymbols.map((sym) => {
                  const cfg = LAYER_CONFIG[sym.layer] || LAYER_CONFIG.INFRA_CONFIG;
                  const isSelected = selectedSymbol?.id === sym.id;
                  return (
                    <div
                      key={sym.id}
                      onClick={() => setSelectedSymbolId(sym.id)}
                      className={`sec-card sec-card--clickable ${
                        isSelected ? "sec-card--selected" : ""
                      }`}
                      style={{ padding: "12px 14px", gap: 8 }}
                    >
                      <div className="sec-card-header">
                        <span
                          className="sec-card-title"
                          style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
                        >
                          {sym.name}
                        </span>
                        <span className={`sec-badge ${cfg.badgeClass}`}>
                          {cfg.icon} {sym.symbol_type}
                        </span>
                      </div>

                      <div className="sec-mono-chip" style={{ alignSelf: "flex-start" }}>
                        {sym.file_path}:{sym.line_start}
                      </div>

                      <p className="sec-card-desc" style={{ fontSize: 12 }}>
                        {sym.purpose_summary}
                      </p>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 11,
                          color: "#94a3b8",
                          borderTop: "1px solid rgba(148,163,184,0.12)",
                          paddingTop: 6,
                        }}
                      >
                        <span>Etki Alanı: {sym.blast_radius_score}</span>
                        <span>
                          Çağrılan: {sym.calls?.length || 0} | Çağıran: {sym.called_by?.length || 0}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sağ Detay Paneli */}
            <div className="cb-detail-sticky">
              {selectedSymbol ? (
                <div className="sec-card">
                  <div className="sec-card-header">
                    <div className="sec-card-title-wrap">
                      <span style={{ fontSize: 20 }}>
                        {LAYER_CONFIG[selectedSymbol.layer]?.icon || "📦"}
                      </span>
                      <h3
                        className="sec-card-title"
                        style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 16 }}
                      >
                        {selectedSymbol.name}
                      </h3>
                    </div>
                    <span
                      className={`sec-badge ${
                        LAYER_CONFIG[selectedSymbol.layer]?.badgeClass || "sec-badge--neutral"
                      }`}
                    >
                      {LAYER_CONFIG[selectedSymbol.layer]?.label}
                    </span>
                  </div>

                  <div className="sec-chip-row">
                    <span className="sec-mono-chip">📁 {selectedSymbol.file_path}</span>
                    <span className="sec-mono-chip">
                      Satır {selectedSymbol.line_start} – {selectedSymbol.line_end}
                    </span>
                  </div>

                  <div className="sec-callout sec-callout--info">
                    <div className="sec-kv-label" style={{ color: "#a5b4fc" }}>
                      💡 Neden Yazıldı? (Mimari Amaç)
                    </div>
                    <div>{selectedSymbol.purpose_summary}</div>
                  </div>

                  <div className="sec-kv-box">
                    <div className="sec-card-header" style={{ marginBottom: 6 }}>
                      <div className="sec-kv-label" style={{ margin: 0, color: "#fcd34d" }}>
                        💥 Değişiklik Etki Alanı (Blast Radius)
                      </div>
                      <span className="sec-badge sec-badge--warn">
                        Skor: {selectedSymbol.blast_radius_score}
                      </span>
                    </div>
                    <p className="sec-card-desc" style={{ marginBottom: 8 }}>
                      Bu sembolde yapılacak bir değişiklikten etkilenecek sistem genişliğini gösterir.
                    </p>
                    <div className="sec-progress-track">
                      <div
                        className={`sec-progress-fill ${
                          selectedSymbol.blast_radius_score > 15 ? "is-danger" : ""
                        }`}
                        style={{
                          width: `${Math.min(100, selectedSymbol.blast_radius_score * 4)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="sec-grid-2">
                    <div className="sec-kv-box">
                      <div className="sec-kv-label">
                        🔗 Çağırdığı Bileşenler ({selectedSymbol.calls?.length || 0})
                      </div>
                      {selectedSymbol.calls?.length > 0 ? (
                        <div className="cb-call-list">
                          {selectedSymbol.calls.map((c, i) => (
                            <span key={i} className="sec-mono-chip" style={{ color: "#7dd3fc" }}>
                              ➔ {c}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="sec-card-desc" style={{ color: "#64748b" }}>
                          Doğrudan dış çağrı yapmıyor (Yaprak Düğüm).
                        </div>
                      )}
                    </div>

                    <div className="sec-kv-box">
                      <div className="sec-kv-label">
                        🎯 Bunu Çağıranlar ({selectedSymbol.called_by?.length || 0})
                      </div>
                      {selectedSymbol.called_by?.length > 0 ? (
                        <div className="cb-call-list">
                          {selectedSymbol.called_by.map((cb, i) => (
                            <span key={i} className="sec-mono-chip" style={{ color: "#6ee7b7" }}>
                              ⬅ {cb}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="sec-card-desc" style={{ color: "#64748b" }}>
                          Giriş noktası veya bağımsız kontrolcü.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="sec-empty">
                  <span className="sec-empty-icon">🧩</span>
                  <p>İncelemek için sol listeden bir sembol seçin.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: UÇTAN UCA SİSTEM AKIŞLARI ── */}
      {activeTab === "FLOWS" && (
        <div className="sec-stack">
          <div className="sec-callout sec-callout--info">
            Sistemdeki ana işlevlerin kullanıcı arayüzünden backend servislerine ve veri modellerine
            uzanan uçtan uca mimari akışları:
          </div>

          {report.full_stack_flows?.map((flow: FullStackFlow) => (
            <div key={flow.id} className="sec-card">
              <div className="sec-card-header">
                <div className="sec-card-title-wrap">
                  <span>🌊</span>
                  <h3 className="sec-card-title">{flow.flow_name}</h3>
                </div>
                <span className="sec-mono-chip">{flow.api_route}</span>
              </div>

              <p className="sec-card-desc">{flow.description}</p>

              <div className="sec-kv-box">
                <div className="sec-kv-label">Boru Hattı Yürütme Sırası</div>
                <div className="cb-flow-chain">
                  <span className="sec-badge sec-badge--info">🎨 {flow.entry_point}</span>
                  <span className="cb-flow-arrow">➔</span>
                  <span className="sec-badge sec-badge--warn">⚡ {flow.api_route}</span>
                  <span className="cb-flow-arrow">➔</span>
                  {flow.service_pipeline?.map((srv, idx) => (
                    <span key={idx} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <span className="sec-badge sec-badge--ok">⚙️ {srv}</span>
                      {idx < flow.service_pipeline.length - 1 && (
                        <span className="cb-flow-arrow">➔</span>
                      )}
                    </span>
                  ))}
                  <span className="cb-flow-arrow">➔</span>
                  <span className="sec-badge sec-badge--purple">📦 {flow.model_schema}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── TAB 3: 5 KATMANLI MİMARİ BORU HATTI ── */}
      {activeTab === "PIPELINE" && (
        <div className="sec-stack">
          <div className="sec-callout sec-callout--info">
            Sistemin 5 katmanlı modüler mimarisi. Herhangi bir sembole tıklayarak detay müfettişine
            geçebilirsiniz.
          </div>

          <div className="cb-pipeline-grid">
            {(
              [
                "FRONTEND_UI",
                "API_CONTROLLER",
                "SECURITY_GUARD",
                "SERVICE_LOGIC",
                "DATA_MODEL",
              ] as ArchitectureLayer[]
            ).map((layer) => {
              const cfg = LAYER_CONFIG[layer];
              const layerSymbols = report.symbols.filter((s) => s.layer === layer);

              return (
                <div key={layer} className="cb-layer-col">
                  <div className="sec-card-header">
                    <span className={`sec-badge ${cfg.badgeClass}`}>
                      {cfg.icon} {cfg.label}
                    </span>
                    <span className="sec-tab-count">{layerSymbols.length}</span>
                  </div>

                  <div className="cb-layer-items">
                    {layerSymbols.map((sym) => (
                      <button
                        type="button"
                        key={sym.id}
                        onClick={() => {
                          setSelectedSymbolId(sym.id);
                          setActiveTab("SYMBOLS");
                        }}
                        className="cb-layer-item"
                      >
                        <div
                          style={{
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#f8fafc",
                            marginBottom: 4,
                            wordBreak: "break-word",
                          }}
                        >
                          {sym.name}
                        </div>
                        <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.4 }}>
                          {sym.purpose_summary}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
