"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import type { SessionReplayReport } from "@/types/scan";
import type { Language } from "@/lib/i18n";

interface SessionReplayHeatmapViewProps {
  report?: SessionReplayReport | null;
  lang?: Language;
}

export default function SessionReplayHeatmapView({
  report,
  lang = "tr",
}: SessionReplayHeatmapViewProps) {
  const isTr = lang === "tr";
  const [activeTab, setActiveTab] = useState<"PLAYER" | "HEATMAP" | "SCROLL" | "FRICTION">("PLAYER");
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentProgressMs, setCurrentProgressMs] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [heatmapFilter, setHeatmapFilter] = useState<"ALL" | "RAGE" | "DEAD">("ALL");
  const animationFrameRef = useRef<number | null>(null);
  const lastTickTimeRef = useRef<number | null>(null);

  const maxDurationMs = useMemo(() => {
    if (!report || !report.events || report.events.length === 0) return 15000;
    return Math.max(10000, report.events[report.events.length - 1].timestamp_ms + 1000);
  }, [report]);

  const { currentCursor, activeEventsList } = useMemo(() => {
    if (!report || !report.events || report.events.length === 0) {
      return {
        currentCursor: { x: 50, y: 30, type: "MOUSE_MOVE", text: "" },
        activeEventsList: [],
      };
    }

    const pastEvents = report.events.filter((e) => e.timestamp_ms <= currentProgressMs);
    const lastEvent = pastEvents[pastEvents.length - 1] || report.events[0];

    return {
      currentCursor: {
        x: lastEvent.x_pct,
        y: lastEvent.y_pct,
        type: lastEvent.event_type,
        text: lastEvent.element_text,
      },
      activeEventsList: pastEvents.slice(-6).reverse(),
    };
  }, [report, currentProgressMs]);

  useEffect(() => {
    if (!isPlaying) {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      lastTickTimeRef.current = null;
      return;
    }

    const animate = (now: number) => {
      if (lastTickTimeRef.current !== null) {
        const delta = now - lastTickTimeRef.current;
        setCurrentProgressMs((prev) => {
          const nextVal = prev + delta * playbackSpeed;
          if (nextVal >= maxDurationMs) {
            setIsPlaying(false);
            return maxDurationMs;
          }
          return nextVal;
        });
      }
      lastTickTimeRef.current = now;
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isPlaying, playbackSpeed, maxDurationMs]);

  if (!report) {
    return (
      <div className="sec-empty">
        <span className="sec-empty-icon">🎬</span>
        <h3>
          {isTr ? "Oturum Kaydı ve Isı Haritası Verisi Bulunamadı" : "No Session Replay Data Available"}
        </h3>
        <p>
          {isTr
            ? "Bu tarama için kullanıcı oturum telemetrisi ve tıklama ısı haritası henüz oluşturulmadı."
            : "User session telemetry and heatmap data has not been recorded for this scan yet."}
        </p>
      </div>
    );
  }

  const r = report;
  const scoreTone =
    r.ux_friction_score >= 85 ? "is-ok" : r.ux_friction_score >= 65 ? "is-warn" : "is-danger";

  const filteredHotspots = r.click_hotspots.filter((h) => {
    if (heatmapFilter === "RAGE") return h.is_rage_click;
    if (heatmapFilter === "DEAD")
      return (h.selector || "").startsWith("div") || (h.selector || "").startsWith("p");
    return true;
  });

  return (
    <div className="sec-dash">
      {/* ── 1. Başlık ve Sürtünme Skoru Özeti ── */}
      <div className="sec-hero sec-hero--purple">
        <div className="sec-hero-top">
          <div className="sec-hero-main">
            <div className="sec-title-row">
              <span className="sec-title-icon">🎬</span>
              <h2 className="sec-title">
                {isTr ? "Oturum Kaydı ve Isı Haritası" : "Session Replay & Heatmap"}
              </h2>
              <span className="sec-std-pill">Hotjar / FullStory Style</span>
            </div>

            <p className="sec-desc">
              {isTr
                ? "Kullanıcı fare hareketlerini, tıklamalarını, kaydırma derinliğini ve takıldığı noktaları (Kızgın / Ölü Tıklamalar) görsel ısı haritasıyla analiz eder."
                : "Replays cursor movements, clicks, and scroll depth with heatmaps to detect rage clicks and dead interactions."}
            </p>

            <div className="sec-chip-row">
              <span className="sec-mono-chip">ID: {r.session_id}</span>
              <span className="sec-mono-chip">
                {isTr ? "Süre:" : "Duration:"} {r.duration_seconds}s
              </span>
              <span className="sec-badge sec-badge--ok">
                ✓ {isTr ? "KVKK / GDPR Maskeli" : "PII Masked"}
              </span>
            </div>
          </div>

          <div className="sec-score-panel">
            <div className="sec-score-box">
              <div className={`sec-score-val ${scoreTone}`}>
                {r.ux_friction_score}
                <span className="sec-score-denom">/100</span>
              </div>
              <div className="sec-score-sub">{isTr ? "Akıcılık" : "Friction"}</div>
            </div>

            <div className="sec-mini-stats">
              <div className="sec-mini-stat">
                <span>🖱️</span>
                <span>
                  {r.total_clicks} {isTr ? "Tıklama" : "Clicks"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${r.rage_clicks_count > 0 ? "sec-mini-stat--danger" : ""}`}
              >
                <span>😡</span>
                <span>
                  {r.rage_clicks_count} {isTr ? "Kızgın" : "Rage"}
                </span>
              </div>
              <div
                className={`sec-mini-stat ${r.dead_clicks_count > 0 ? "sec-mini-stat--warn" : ""}`}
              >
                <span>⚠️</span>
                <span>
                  {r.dead_clicks_count} {isTr ? "Ölü Tık" : "Dead"}
                </span>
              </div>
              <div className="sec-mini-stat sec-mini-stat--info">
                <span>📜</span>
                <span>%{r.max_scroll_depth_pct} Scroll</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Sekmeler ── */}
      <div className="sec-tabs">
        <button
          type="button"
          onClick={() => setActiveTab("PLAYER")}
          className={`sec-tab-btn ${activeTab === "PLAYER" ? "is-active" : ""}`}
        >
          <span>🎬 {isTr ? "Oturum Oynatıcı" : "Session Replay"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("HEATMAP")}
          className={`sec-tab-btn ${activeTab === "HEATMAP" ? "is-active" : ""}`}
        >
          <span>🌡️ {isTr ? "Isı Haritası" : "Heatmap"}</span>
          <span className="sec-tab-count">{r.click_hotspots.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("SCROLL")}
          className={`sec-tab-btn ${activeTab === "SCROLL" ? "is-active" : ""}`}
        >
          <span>📉 {isTr ? "Kaydırma Derinliği" : "Scroll Depth"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("FRICTION")}
          className={`sec-tab-btn ${activeTab === "FRICTION" ? "is-active" : ""}`}
        >
          <span>⚠️ {isTr ? "Sürtünme Kusurları" : "Friction"}</span>
          <span className="sec-tab-count">{r.rage_clicks_count + r.dead_clicks_count}</span>
        </button>
      </div>

      {/* ── TAB 1: OTURUM OYNATICI ── */}
      {activeTab === "PLAYER" && (
        <div className="sr-split-grid">
          <div className="sec-card">
            <div className="sec-card-header">
              <span className="sec-mono-chip">https://webguard-virtual-session.local</span>
              <span className="sec-badge sec-badge--warn">
                {Math.floor(currentProgressMs / 1000)}s / {Math.floor(maxDurationMs / 1000)}s
              </span>
            </div>

            <div className="sr-stage">
              <div className="sr-wireframe">
                <div className="sr-wf-bar" style={{ width: "35%" }} />
                <div className="sr-wf-bar" style={{ width: "68%", height: 14 }} />
                <div className="sr-wf-grid">
                  <div className="sr-wf-box" />
                  <div className="sr-wf-box" />
                  <div className="sr-wf-box" />
                </div>
                <div
                  className="sr-wf-bar"
                  style={{ width: 150, height: 34, background: "rgba(245, 158, 11, 0.25)" }}
                />
              </div>

              <div
                className="sr-cursor"
                style={{ left: `${currentCursor.x}%`, top: `${currentCursor.y}%` }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#fbbf24">
                  <path d="M3 3l7 18 3-7 7-3L3 3z" />
                </svg>
                {currentCursor.type === "CLICK" && <div className="sr-ripple" />}
                {currentCursor.type === "RAGE_CLICK" && <div className="sr-ripple sr-ripple--rage" />}
                {currentCursor.text && <span className="sr-cursor-label">{currentCursor.text}</span>}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 11,
                  color: "#64748b",
                }}
              >
                <span>Viewport: 1440×900</span>
                <span>
                  {isTr ? "Olay:" : "Event:"}{" "}
                  <strong style={{ color: "#cbd5e1" }}>{currentCursor.type}</strong>
                </span>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={maxDurationMs}
              value={currentProgressMs}
              onChange={(e) => setCurrentProgressMs(Number(e.target.value))}
              className="sr-range"
            />

            <div className="sr-controls">
              <div className="sec-filter-row">
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="sr-play-btn"
                >
                  {isPlaying ? (isTr ? "⏸️ Duraklat" : "⏸️ Pause") : isTr ? "▶️ Oynat" : "▶️ Play"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentProgressMs(0);
                  }}
                  className="sec-copy-btn"
                >
                  ⏮️ {isTr ? "Başa Sar" : "Reset"}
                </button>
              </div>

              <div className="sec-filter-row">
                <span className="sec-chip-label">{isTr ? "Hız:" : "Speed:"}</span>
                {[1, 2, 4].map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => setPlaybackSpeed(speed)}
                    className={`sec-filter-btn ${playbackSpeed === speed ? "is-active" : ""}`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="sec-card">
            <div className="sec-card-header">
              <h3 className="sec-card-title">📜 {isTr ? "Canlı Olay Günlüğü" : "Event Log"}</h3>
              <span className="sec-tab-count">{r.events.length}</span>
            </div>

            <div className="sec-stack" style={{ gap: 8 }}>
              {activeEventsList.map((ev, idx) => {
                const isRage = ev.event_type === "RAGE_CLICK";
                const isDead = ev.event_type === "DEAD_CLICK";
                return (
                  <div
                    key={idx}
                    className="sec-kv-box"
                    style={{
                      borderColor: isRage
                        ? "rgba(244, 63, 94, 0.45)"
                        : isDead
                        ? "rgba(245, 158, 11, 0.4)"
                        : undefined,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 10.5,
                        color: "#94a3b8",
                        marginBottom: 3,
                      }}
                    >
                      <span>{ev.event_type}</span>
                      <span>{Math.round(ev.timestamp_ms)}ms</span>
                    </div>
                    <div className="sec-kv-val">
                      {ev.selector ||
                        ev.element_text ||
                        `(${Math.round(ev.x_pct)}%, ${Math.round(ev.y_pct)}%)`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="sec-callout sec-callout--info" style={{ marginTop: "auto" }}>
              <strong>🔒 {isTr ? "KVKK Gizlilik Koruması:" : "Privacy Guard:"}</strong>{" "}
              {isTr
                ? "Parolalar ve kişisel form verileri oturum kaydında maskelenir."
                : "Passwords and sensitive inputs are masked automatically."}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: TIKLAMA ISI HARİTASI ── */}
      {activeTab === "HEATMAP" && (
        <div className="sec-stack">
          <div className="sec-toolbar">
            <div className="sec-filter-row">
              <button
                type="button"
                onClick={() => setHeatmapFilter("ALL")}
                className={`sec-filter-btn ${heatmapFilter === "ALL" ? "is-active" : ""}`}
              >
                {isTr ? `Tümü (${r.click_hotspots.length})` : `All (${r.click_hotspots.length})`}
              </button>
              <button
                type="button"
                onClick={() => setHeatmapFilter("RAGE")}
                className={`sec-filter-btn ${
                  heatmapFilter === "RAGE" ? "is-active is-active--rose" : ""
                }`}
              >
                😡 {isTr ? `Kızgın (${r.rage_clicks_count})` : `Rage (${r.rage_clicks_count})`}
              </button>
              <button
                type="button"
                onClick={() => setHeatmapFilter("DEAD")}
                className={`sec-filter-btn ${
                  heatmapFilter === "DEAD" ? "is-active is-active--amber" : ""
                }`}
              >
                ⚠️ {isTr ? `Ölü Tık (${r.dead_clicks_count})` : `Dead (${r.dead_clicks_count})`}
              </button>
            </div>

            <div className="sr-legend">
              <span>
                <span className="sr-dot" style={{ background: "#22d3ee" }} />
                {isTr ? "Düşük" : "Low"}
              </span>
              <span>
                <span className="sr-dot" style={{ background: "#fbbf24" }} />
                {isTr ? "Orta" : "Medium"}
              </span>
              <span>
                <span className="sr-dot" style={{ background: "#f43f5e" }} />
                {isTr ? "Yüksek / Kızgın" : "High / Rage"}
              </span>
            </div>
          </div>

          <div className="sr-heatmap-canvas">
            <div className="sr-wireframe">
              <div className="sr-wf-bar" style={{ width: "30%" }} />
              <div className="sr-wf-bar" style={{ width: "75%", height: 54, margin: "0 auto" }} />
              <div className="sr-wf-grid">
                <div className="sr-wf-box" style={{ height: 170 }} />
                <div className="sr-wf-box" style={{ height: 170 }} />
                <div className="sr-wf-box" style={{ height: 170 }} />
              </div>
            </div>

            {filteredHotspots.map((hotspot, idx) => {
              const size = Math.max(50, hotspot.click_count * 28);
              const color = hotspot.is_rage_click
                ? "radial-gradient(circle, rgba(244,63,94,0.9) 0%, rgba(244,63,94,0.4) 40%, transparent 70%)"
                : hotspot.intensity > 0.6
                ? "radial-gradient(circle, rgba(251,191,36,0.9) 0%, rgba(251,191,36,0.4) 40%, transparent 70%)"
                : "radial-gradient(circle, rgba(34,211,238,0.8) 0%, rgba(34,211,238,0.3) 40%, transparent 70%)";

              return (
                <div
                  key={idx}
                  className="sr-heatspot"
                  style={{
                    left: `${hotspot.x_pct}%`,
                    top: `${hotspot.y_pct}%`,
                    width: `${size}px`,
                    height: `${size}px`,
                    background: color,
                  }}
                >
                  <div className="sr-heatspot-tip">
                    <div style={{ color: "#fbbf24", fontWeight: 700 }}>
                      {hotspot.click_count} {isTr ? "Tıklama" : "Clicks"}{" "}
                      {hotspot.is_rage_click ? (isTr ? "(Kızgın)" : "(Rage)") : ""}
                    </div>
                    <div>{hotspot.selector || "Component"}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── TAB 3: KAYDIRMA DERİNLİĞİ ── */}
      {activeTab === "SCROLL" && (
        <div className="sec-grid-2">
          <div className="sec-card">
            <h3 className="sec-card-title">
              📉 {isTr ? "Sayfa Kaydırma Derinlik Şelalesi" : "Scroll Depth Waterfall"}
            </h3>
            <p className="sec-card-desc">
              {isTr
                ? "Ziyaretçilerin sayfanın hangi derinliğine kadar indiğini gösterir."
                : "Shows how far visitors scroll down the page."}
            </p>

            <div className="sec-stack">
              {r.scroll_milestones.map((m) => (
                <div key={m.depth_percentage}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      marginBottom: 4,
                    }}
                  >
                    <span>
                      %{m.depth_percentage} {isTr ? "Derinlik" : "Depth"}
                    </span>
                    <span style={{ color: "#38bdf8", fontWeight: 700 }}>
                      %{m.visitors_reached_pct} {isTr ? "Kullanıcı" : "Visitors"} (
                      {m.avg_time_spent_seconds}s)
                    </span>
                  </div>
                  <div className="sec-progress-track">
                    <div
                      className="sec-progress-fill"
                      style={{
                        width: `${m.visitors_reached_pct}%`,
                        background: "linear-gradient(90deg, #06b6d4, #3b82f6)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sec-card">
            <h3 className="sec-card-title">
              💡 {isTr ? "Kaydırma Dönüşüm Tavsiyeleri" : "Conversion Tips"}
            </h3>
            <div className="sec-callout sec-callout--warn">
              <strong>{isTr ? "Kritik Butonları (CTA) Üste Taşıyın:" : "Keep CTAs Above Fold:"}</strong>{" "}
              {isTr
                ? "Ana eylem butonları sayfanın ilk %25'lik alanında görünür olmalıdır."
                : "Primary action buttons should remain visible in the top 25% fold."}
            </div>
            <div className="sec-callout sec-callout--info">
              <strong>{isTr ? "Görsel Kaydırma İpuçları:" : "Add Visual Scroll Cues:"}</strong>{" "}
              {isTr
                ? "Aşağı yönlendiren görsel işaretler alt bölüm erişimini artırır."
                : "Scroll cues increase lower-section engagement."}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: SÜRTÜNME KUSURLARI ── */}
      {activeTab === "FRICTION" && (
        <div className="sec-stack">
          {r.rage_clicks_count === 0 && r.dead_clicks_count === 0 ? (
            <div className="sec-empty">
              <span className="sec-empty-icon">🎉</span>
              <h4>{isTr ? "Sıfır UX Sürtünmesi!" : "Zero UX Friction!"}</h4>
              <p>
                {isTr
                  ? "Oturum boyunca kızgın tıklama veya ölü tıklama tespit edilmedi."
                  : "No rage clicks or dead clicks detected during the session."}
              </p>
            </div>
          ) : (
            <>
              {r.rage_clicks_count > 0 && (
                <div className="sec-card sec-card--danger">
                  <div className="sec-card-header">
                    <h4 className="sec-card-title">
                      😡 {isTr ? "Kızgın Tıklama (Rage Click)" : "Rage Clicks"} ({r.rage_clicks_count})
                    </h4>
                    <span className="sec-badge sec-badge--danger">MEDIUM SEVERITY</span>
                  </div>
                  <p className="sec-card-desc">
                    {isTr
                      ? "Kullanıcılar tepki vermediğini düşünerek aynı öğeye peş peşe tıkladı. Butonlara loading durumu ve debouncing ekleyin."
                      : "Users repeatedly clicked unresponsive elements. Add loading states and debouncing."}
                  </p>
                </div>
              )}

              {r.dead_clicks_count > 0 && (
                <div className="sec-card sec-card--warn">
                  <div className="sec-card-header">
                    <h4 className="sec-card-title">
                      ⚠️ {isTr ? "Ölü Tıklama (Dead Click)" : "Dead Clicks"} ({r.dead_clicks_count})
                    </h4>
                    <span className="sec-badge sec-badge--warn">LOW SEVERITY</span>
                  </div>
                  <p className="sec-card-desc">
                    {isTr
                      ? "Tıklanabilir görünen öğeler işlem yapmıyor. cursor: pointer stilini kaldırın veya aksiyon bağlayın."
                      : "Non-interactive elements look clickable. Remove cursor: pointer or bind actions."}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
