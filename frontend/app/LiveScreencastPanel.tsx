"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";

interface ActionItem {
  id: string;
  type: string;
  time: string;
  label: string;
  action_type: string;
  target?: string;
  details?: string;
  coords?: { x: number; y: number };
}

interface LiveScreencastPanelProps {
  targetUrl: string;
  isActive: boolean;
  lang?: "tr" | "en";
  persona?: string;
  auditMode?: "UX_PERSONA" | "ETHICAL_SECURITY";
  onClose?: () => void;
}

const PERSONA_BADGES: Record<string, { icon: string; titleTr: string; titleEn: string }> = {
  SHOPPER: { icon: "🛒", titleTr: "Alışverişçi", titleEn: "Shopper" },
  RAGE_TESTER: { icon: "⚡", titleTr: "Sabırsız Kullanıcı", titleEn: "Rage Tester" },
  ACCESSIBILITY: { icon: "♿", titleTr: "Erişilebilirlik", titleEn: "Accessibility" },
  POWER_EXPLORER: { icon: "🔍", titleTr: "Kapsamlı Kaşif", titleEn: "Power Explorer" },
};

function getBadgeMeta(actionType: string, lang: "tr" | "en") {
  const isTr = lang === "tr";
  switch (actionType) {
    case "NAVIGATE":
      return { icon: "🧭", label: isTr ? "BAĞLANTI" : "NAVIGATE" };
    case "COOKIE":
      return { icon: "🍪", label: isTr ? "ÇEREZ / KVKK" : "COOKIE" };
    case "SCROLL":
      return { icon: "↕️", label: isTr ? "KAYDIRMA" : "SCROLL" };
    case "MENU":
      return { icon: "📂", label: isTr ? "MENÜ" : "MENU" };
    case "TYPE":
      return { icon: "⌨️", label: isTr ? "FORM / GİRİŞ" : "INPUT" };
    case "CLICK":
      return { icon: "🖱️", label: isTr ? "TIKLAMA" : "CLICK" };
    case "JOURNEY":
      return { icon: "🚀", label: isTr ? "AKIŞ TESTİ" : "JOURNEY" };
    case "GATE":
      return { icon: "🛡️", label: isTr ? "GÜVENLİK KAPISI" : "SECURITY" };
    case "WAF":
      return { icon: "🧱", label: "WAF" };
    case "CANARY":
      return { icon: "🧪", label: isTr ? "KANARYA" : "CANARY" };
    case "BURST":
      return { icon: "⚡", label: isTr ? "HIZ SINIRI" : "BURST" };
    case "OPEN_DOOR":
      return { icon: "🚪", label: isTr ? "AÇIK DİZİN" : "EXPOSURE" };
    case "TLS":
      return { icon: "🔒", label: "TLS / SSL" };
    default:
      return { icon: "⚡", label: actionType || (isTr ? "İŞLEM" : "ACTION") };
  }
}

export default function LiveScreencastPanel({
  targetUrl,
  isActive,
  lang = "tr",
  persona = "SHOPPER",
  auditMode = "UX_PERSONA",
  onClose,
}: LiveScreencastPanelProps) {
  const [frame, setFrame] = useState<string | null>(null);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [connected, setConnected] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [frameCount, setFrameCount] = useState<number>(0);
  const [activeAction, setActiveAction] = useState<ActionItem | null>(null);
  const [viewMode, setViewMode] = useState<"web" | "cdp">("web");
  const [autoFollow, setAutoFollow] = useState<boolean>(true);
  const [chromiumStatus, setChromiumStatus] = useState<"idle" | "starting" | "streaming" | "unavailable">("starting");
  const [chromiumError, setChromiumError] = useState<string | null>(null);

  const hudListRef = useRef<HTMLDivElement>(null);
  const prevActionCountRef = useRef<number>(0);
  const isTr = lang === "tr";

  const domainName = useMemo(() => {
    try {
      const u = new URL(targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`);
      return u.hostname || targetUrl;
    } catch {
      return targetUrl.replace(/^https?:\/\//, "").split("/")[0] || "target-site.com";
    }
  }, [targetUrl]);

  const scrollToBottom = useCallback(() => {
    const el = hudListRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setAutoFollow(true);
  }, []);

  const scrollToTop = useCallback(() => {
    const el = hudListRef.current;
    if (!el) return;
    setAutoFollow(false);
    el.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleHudScroll = useCallback(() => {
    const el = hudListRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 48;
    setAutoFollow((prev) => (prev === nearBottom ? prev : nearBottom));
  }, []);

  // Scroll only the HUD list container, and only when new actions arrive AND user has autoFollow enabled
  useEffect(() => {
    const prevCount = prevActionCountRef.current;
    prevActionCountRef.current = actions.length;
    if (actions.length > prevCount && autoFollow && hudListRef.current) {
      const el = hudListRef.current;
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [actions.length, autoFollow]);

  const getBackendUrls = () => {
    if (typeof window === "undefined") {
      return {
        baseHttp: "http://localhost:8000",
        httpUrl: "http://localhost:8000/api/v1/screencast/state",
        wsUrl: "ws://localhost:8000/api/v1/ws/screencast",
      };
    }
    const envApi = process.env.NEXT_PUBLIC_API_URL;
    const baseHttp = envApi
      ? envApi.replace(/\/api\/v1\/?$/, "")
      : `${window.location.protocol}//${window.location.hostname}:8000`;
    const isHttps = window.location.protocol === "https:" || baseHttp.startsWith("https:");
    const wsProto = isHttps ? "wss:" : "ws:";
    const baseWs = baseHttp.replace(/^http(s)?:/, wsProto);
    return {
      baseHttp,
      httpUrl: `${baseHttp}/api/v1/screencast/state`,
      wsUrl: `${baseWs}/api/v1/ws/screencast`,
    };
  };

  const { baseHttp } = getBackendUrls();
  const proxyViewportUrl = `${baseHttp}/api/v1/proxy/viewport?url=${encodeURIComponent(
    targetUrl || "https://example.com"
  )}`;
  const activePersonaBadge = PERSONA_BADGES[persona] || PERSONA_BADGES.SHOPPER;

  // Derive simulated cursor coordinates directly from activeAction (no effect needed)
  const cursorPos = useMemo<{ x: number; y: number }>(() => {
    if (!activeAction) return { x: 50, y: 50 };
    if (activeAction.coords && activeAction.coords.x && activeAction.coords.y) {
      return {
        x: Math.min(94, Math.max(6, (activeAction.coords.x / 1024) * 100)),
        y: Math.min(92, Math.max(8, (activeAction.coords.y / 640) * 100)),
      };
    }
    switch (activeAction.action_type) {
      case "NAVIGATE":
        return { x: 28, y: 14 };
      case "COOKIE":
        return { x: 74, y: 86 };
      case "SCROLL":
        return { x: 50, y: 55 };
      case "TYPE":
        return { x: 64, y: 18 };
      case "MENU":
        return { x: 34, y: 16 };
      case "JOURNEY":
        return { x: 28, y: 48 };
      case "GATE":
        return { x: 50, y: 36 };
      default:
        return { x: 50, y: 50 };
    }
  }, [activeAction]);

  // Dual Sync: HTTP Polling + WebSocket
  useEffect(() => {
    let ws: WebSocket | null = null;
    let pollInterval: NodeJS.Timeout | null = null;
    let stageInterval: NodeJS.Timeout | null = null;
    let isSubscribed = true;

    const { httpUrl, wsUrl } = getBackendUrls();

    const STAGE_EVENTS =
      auditMode === "ETHICAL_SECURITY"
        ? [
            {
              type: "WAF",
              label: isTr
                ? `WAF & Ters Proxy mimarisi inceleniyor: ${domainName}`
                : `Fingerprinting WAF & Reverse Proxy: ${domainName}`,
              coords: { x: 280, y: 90 },
            },
            {
              type: "CANARY",
              label: isTr
                ? "Güvenli SQLi & XSS kanaryaları ile hata sızıntısı test ediliyor"
                : "Dispatching non-destructive SQLi/XSS error leakage canaries",
              coords: { x: 512, y: 220 },
            },
            {
              type: "BURST",
              label: isTr
                ? "Hız sınırı (429 Rate Limit) ve burst toleransı ölçülüyor"
                : "Measuring rate-limit and micro-burst resilience",
              coords: { x: 512, y: 350 },
            },
            {
              type: "OPEN_DOOR",
              label: isTr
                ? "Hassas yollar (/.env, /.git/HEAD, yedek dosyalar) kontrol ediliyor"
                : "Checking exposed sensitive paths (/.env, /.git/HEAD, dumps)",
              coords: { x: 350, y: 90 },
            },
            {
              type: "TLS",
              label: isTr
                ? "TLS/SSL sertifika zinciri ve güvenlik başlıkları doğrulanıyor"
                : "Validating TLS/SSL chain and HTTP security headers",
              coords: { x: 660, y: 90 },
            },
            {
              type: "GATE",
              label: isTr
                ? "Siber dayanıklılık skoru ve bulgu raporu derleniyor"
                : "Compiling Cyber Resilience score and remediation plan",
              coords: { x: 512, y: 320 },
            },
          ]
        : [
            {
              type: "NAVIGATE",
              label: isTr
                ? `Hedef sayfaya bağlanılıyor: ${domainName}`
                : `Connecting to target URL: ${domainName}`,
              coords: { x: 280, y: 90 },
            },
            {
              type: "COOKIE",
              label: isTr
                ? "Çerez ve KVKK onay pencereleri inceleniyor"
                : "Inspecting cookie & privacy consent banners",
              coords: { x: 750, y: 540 },
            },
            {
              type: "SCROLL",
              label: isTr
                ? "Sayfa derinliği kaydırılarak görsel ve düzen tutarlılığı test ediliyor"
                : "Scrolling viewport depth to audit layout & lazy assets",
              coords: { x: 512, y: 350 },
            },
            {
              type: "TYPE",
              label: isTr
                ? "Form ve arama alanları sınır değerleriyle test ediliyor"
                : "Testing forms and search inputs with boundary values",
              coords: { x: 660, y: 120 },
            },
            {
              type: "MENU",
              label: isTr
                ? "Menüler, bağlantılar ve gezinme hiyerarşisi taranıyor"
                : "Exploring navigation menus and link hierarchy",
              coords: { x: 350, y: 110 },
            },
            {
              type: "JOURNEY",
              label: isTr
                ? "Temel kullanıcı akışları ve buton etkileşimleri deneniyor"
                : "Executing critical user flows and interactive controls",
              coords: { x: 260, y: 300 },
            },
            {
              type: "GATE",
              label: isTr
                ? "Güvenlik başlıkları, WAF direnci ve DAST kontrolleri çalışıyor"
                : "Running security header, WAF resilience, and DAST checks",
              coords: { x: 512, y: 220 },
            },
            {
              type: "JOURNEY",
              label: isTr
                ? "Performans (Core Web Vitals) ve skor matrisi hazırlanıyor"
                : "Profiling Core Web Vitals SLA and compiling scorecard",
              coords: { x: 512, y: 320 },
            },
          ];

    let currentStageIdx = 0;
    stageInterval = setInterval(() => {
      if (!isSubscribed || !isActive) return;
      if (currentStageIdx < STAGE_EVENTS.length) {
        const ev = STAGE_EVENTS[currentStageIdx];
        const now = new Date().toLocaleTimeString("tr-TR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        const actionObj: ActionItem = {
          id: `stage_${currentStageIdx}_${Date.now()}`,
          type: "ACTION",
          time: now,
          label: ev.label,
          action_type: ev.type,
          target: "browser_engine",
          coords: ev.coords,
        };
        setActions((prev) => {
          if (prev.some((a) => a.label === ev.label)) return prev;
          return [...prev, actionObj];
        });
        setActiveAction(actionObj);
        currentStageIdx++;
      }
    }, 2800);

    const mergeIncomingActions = (incoming: ActionItem[]) => {
      if (!incoming || incoming.length === 0) return;
      setActions((prev) => {
        const seenLabels = new Set(prev.map((p) => p.label));
        const additions: ActionItem[] = [];
        for (const act of incoming) {
          if (!seenLabels.has(act.label)) {
            seenLabels.add(act.label);
            additions.push(act);
          }
        }
        // Keep the exact same array reference when nothing new arrived so scroll never jumps
        if (additions.length === 0) return prev;
        return [...prev, ...additions].slice(-200);
      });
    };

    const runHttpPoll = async () => {
      try {
        const res = await fetch(httpUrl);
        if (!res.ok) return;
        const data = await res.json();
        if (!isSubscribed) return;
        if (data.latest_frame) {
          setFrame(data.latest_frame);
          setChromiumStatus("streaming");
        } else if (data.chromium_status) {
          setChromiumStatus(data.chromium_status);
        }
        if (data.chromium_error) {
          setChromiumError(data.chromium_error);
        }
        if (data.recent_actions && data.recent_actions.length > 0) {
          mergeIncomingActions(data.recent_actions);
          setActiveAction(data.recent_actions[data.recent_actions.length - 1]);
        }
        if (data.total_frames) {
          setFrameCount(data.total_frames);
        }
        setConnected(true);
      } catch {
        // Polling silent catch
      }
    };

    runHttpPoll();
    pollInterval = setInterval(runHttpPoll, 500);

    try {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        if (!isSubscribed) return;
        setConnected(true);
      };

      ws.onmessage = (event) => {
        if (!isSubscribed) return;
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === "FRAME" && payload.data) {
            setFrame(payload.data);
            setFrameCount((prev) => prev + 1);
            setChromiumStatus("streaming");
            setChromiumError(null);
            setConnected(true);
          } else if (payload.type === "CHROMIUM_STATUS") {
            if (payload.status) setChromiumStatus(payload.status);
            if (payload.error !== undefined) setChromiumError(payload.error);
          } else if (payload.type === "ACTION") {
            mergeIncomingActions([payload]);
            setActiveAction(payload);
          } else if (payload.type === "INIT_STATE") {
            if (payload.latest_frame) setFrame(payload.latest_frame);
            if (payload.chromium_status) setChromiumStatus(payload.chromium_status);
            if (payload.chromium_error) setChromiumError(payload.chromium_error);
            if (payload.recent_actions && payload.recent_actions.length > 0) {
              mergeIncomingActions(payload.recent_actions);
              setActiveAction(payload.recent_actions[payload.recent_actions.length - 1]);
            }
            setConnected(true);
          }
        } catch {
          // non-json frame
        }
      };
    } catch {
      // WS constructor error
    }

    return () => {
      isSubscribed = false;
      if (ws) ws.close();
      if (pollInterval) clearInterval(pollInterval);
      if (stageInterval) clearInterval(stageInterval);
    };
  }, [targetUrl, domainName, isActive, lang, isTr, auditMode]);

  const activeBadge = activeAction ? getBadgeMeta(activeAction.action_type, lang) : null;

  return (
    <div className={`live-screencast-container ${isExpanded ? "expanded" : ""}`}>
      <div className="live-screencast-card">
        {/* Top Clean Control & Status Header */}
        <div className="screencast-topbar">
          <div className="screencast-topbar-left">
            <div className="live-badge-indicator">
              <span className="live-pulse-dot" />
              <span className="live-badge-text">
                {isActive
                  ? isTr
                    ? "CANLI TARAMA"
                    : "LIVE SCAN"
                  : isTr
                    ? "TAMAMLANDI"
                    : "COMPLETED"}
              </span>
            </div>

            <div className="screencast-target-meta">
              <span className="screencast-domain-title" title={targetUrl}>
                {domainName}
              </span>
              {auditMode === "ETHICAL_SECURITY" ? (
                <span className="address-persona-tag tag-cyber">
                  {isTr ? "Etik Siber Denetim" : "White-Hat Security Audit"}
                </span>
              ) : (
                <span className="address-persona-tag">
                  {activePersonaBadge.icon}{" "}
                  {isTr ? activePersonaBadge.titleTr : activePersonaBadge.titleEn}
                </span>
              )}
            </div>
          </div>

          <div className="screencast-meta-actions">
            <div className="viewport-viewmode-toggles">
              <button
                type="button"
                className={`viewmode-btn ${viewMode === "web" ? "active" : ""}`}
                onClick={() => setViewMode("web")}
                title={isTr ? "Hedef web sitesini canlı yansıt" : "Stream live target website"}
              >
                {isTr ? "Gerçek Sayfa" : "Live Web"}
              </button>
              <button
                type="button"
                className={`viewmode-btn ${viewMode === "cdp" ? "active" : ""}`}
                onClick={() => setViewMode("cdp")}
                title={isTr ? "Chromium Playwright ekran görüntüsü" : "Chromium CDP screen capture"}
              >
                {isTr ? "Chromium Ekranı" : "Chromium CDP"}
                {frame && <span className="cdp-ready-dot" />}
              </button>
            </div>

            <button
              type="button"
              className="screencast-expand-btn"
              onClick={() => setIsExpanded(!isExpanded)}
              title={isExpanded ? (isTr ? "Küçült" : "Minimize") : isTr ? "Tam Ekran Genişlet" : "Expand"}
            >
              {isExpanded ? (isTr ? "Küçült" : "Exit") : isTr ? "Genişlet" : "Expand"}
            </button>

            {onClose && (
              <button
                type="button"
                className="screencast-close-btn"
                onClick={onClose}
                title={isTr ? "Kapat" : "Close"}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Clean Current Step Status Strip */}
        <div className="screencast-stage-banner">
          <div className="stage-banner-left">
            {activeAction && activeBadge ? (
              <>
                <span className={`hud-action-badge ${activeAction.action_type.toLowerCase()}`}>
                  {activeBadge.icon} {activeBadge.label}
                </span>
                <span className="stage-banner-text">{activeAction.label}</span>
              </>
            ) : (
              <span className="stage-banner-text muted">
                {isTr
                  ? "Tarayıcı oturumu hazırlanıyor ve hedef sayfa analiz ediliyor..."
                  : "Initializing browser session and inspecting target page..."}
              </span>
            )}
          </div>
          <div className="stage-banner-metrics">
            <span className="stage-metric-chip">
              {connected ? (isTr ? "Bağlı • Canlı Akış" : "Connected • Live") : isTr ? "Başlatılıyor" : "Starting"}
            </span>
            <span className="stage-metric-chip mono">
              {frameCount > 0 ? `#${frameCount} kare` : `${actions.length} ${isTr ? "adım" : "steps"}`}
            </span>
          </div>
        </div>

        {/* Main Split Workspace: Left Browser Preview + Right Scrollable Action Log */}
        <div className="screencast-body-grid">
          {/* Left: Clean Browser Viewport */}
          <div className="screencast-viewport-pane">
            <div className="browser-chrome-bar">
              <div className="screencast-window-controls">
                <span className="dot dot-red" />
                <span className="dot dot-yellow" />
                <span className="dot dot-green" />
              </div>
              <div className="browser-url-pill" title={targetUrl}>
                <span className="address-lock-icon">🔒</span>
                <span className="address-url">{targetUrl || "https://example.com"}</span>
              </div>
              <span className="address-live-tag">
                {viewMode === "web" ? "PROXY VIEW" : "CDP STREAM"}
              </span>
            </div>

            <div className="viewport-screen-stage">
              {viewMode === "web" ? (
                <iframe
                  key={targetUrl}
                  src={proxyViewportUrl}
                  title={`Live Target Viewport: ${domainName}`}
                  className="viewport-live-iframe"
                  sandbox="allow-same-origin allow-scripts allow-forms"
                />
              ) : frame ? (
                <div className="viewport-image-wrapper">
                  <img
                    src={frame}
                    alt={`Chromium Viewport: ${domainName}`}
                    className="viewport-live-img"
                  />
                </div>
              ) : chromiumStatus === "unavailable" ? (
                <div className="viewport-waiting-cdp cdp-unavailable-box">
                  <div className="cdp-unavailable-badge">
                    {isTr ? "CHROMIUM AKISI DEVRE DISI" : "CHROMIUM STREAM UNAVAILABLE"}
                  </div>
                  <h4 className="cdp-unavailable-title">
                    {isTr
                      ? "Bu sunucu ortamında Chromium ekran görüntüsü açılamadı"
                      : "Headless Chromium could not start in this server environment"}
                  </h4>
                  <p>
                    {chromiumError ||
                      (isTr
                        ? "Bulut ortamında headless tarayıcı kısıtı olabilir. Sayfa denetimi arka planda HTTP tarayıcılarıyla devam ediyor."
                        : "The server lacks Chromium binaries or memory. Audits continue via HTTP scanners.")}
                  </p>
                  <button
                    type="button"
                    className="cdp-switch-web-btn"
                    onClick={() => setViewMode("web")}
                  >
                    {isTr ? "Gerçek Sayfa Görünümüne Geç →" : "Switch to Live Web View →"}
                  </button>
                </div>
              ) : (
                <div className="viewport-waiting-cdp">
                  <div className="hud-empty-spinner" />
                  <p>
                    {isTr
                      ? "Chromium ekran görüntüsü hazırlanıyor. Hedef sayfa açılınca canlı kareler burada belirecektir; beklemek istemezseniz 'Gerçek Sayfa' görünümüne geçebilirsiniz."
                      : "Waiting for initial Chromium paint. Live frames will appear once the page opens, or switch to 'Live Web'."}
                  </p>
                  <button
                    type="button"
                    className="cdp-switch-web-btn secondary"
                    onClick={() => setViewMode("web")}
                  >
                    {isTr ? "Gerçek Sayfa'yı Aç" : "Open Live Web"}
                  </button>
                </div>
              )}

              {isActive && (viewMode === "web" || Boolean(frame)) && (
                <>
                  <div
                    className={`ai-laser-scanner ${
                      auditMode === "ETHICAL_SECURITY" ? "cyber-laser-red" : ""
                    }`}
                  />
                  <div
                    className={`ai-cursor-pulse ${
                      auditMode === "ETHICAL_SECURITY" ? "cyber-reticle" : ""
                    }`}
                    style={{
                      left: `${cursorPos.x}%`,
                      top: `${cursorPos.y}%`,
                    }}
                  >
                    <span className="ai-cursor-icon">
                      {auditMode === "ETHICAL_SECURITY" ? "🎯" : "👆"}
                    </span>
                    <span className="ai-cursor-tag">
                      {activeBadge
                        ? activeBadge.label
                        : isTr
                          ? "DENETİM"
                          : "AUDIT"}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Independent Scrollable Interaction Timeline */}
          <aside className="screencast-action-hud-pane">
            <div className="hud-pane-header">
              <div className="hud-pane-title-wrap">
                <span className="hud-pane-title">
                  {isTr ? "Etkileşim Akışı" : "Interaction Log"}
                </span>
                <span className="hud-step-count">{actions.length}</span>
              </div>

              <div className="hud-scroll-controls">
                {actions.length > 3 && (
                  <button
                    type="button"
                    className="hud-ctrl-btn"
                    onClick={scrollToTop}
                    title={isTr ? "En baştaki ilk adıma çık" : "Jump to first step"}
                  >
                    ↑ {isTr ? "En Baş" : "Top"}
                  </button>
                )}
                <button
                  type="button"
                  className={`hud-ctrl-btn ${autoFollow ? "active" : ""}`}
                  onClick={() => {
                    if (autoFollow) {
                      setAutoFollow(false);
                    } else {
                      scrollToBottom();
                    }
                  }}
                  title={
                    autoFollow
                      ? isTr
                        ? "Yeni adımlar geldikçe otomatik aşağı kaydırır (Durdurmak için tıklayın)"
                        : "Auto-following latest step"
                      : isTr
                        ? "En son adıma dön ve canlı takibi aç"
                        : "Resume auto-follow"
                  }
                >
                  {autoFollow
                    ? isTr
                      ? "Takip Açık"
                      : "Following"
                    : isTr
                      ? "↓ En Sona"
                      : "↓ Latest"}
                </button>
              </div>
            </div>

            <div
              ref={hudListRef}
              onScroll={handleHudScroll}
              className="hud-actions-scroll-list"
            >
              {actions.length === 0 ? (
                <div className="hud-empty-state">
                  <span className="hud-empty-spinner" />
                  <p>
                    {isTr
                      ? "Otonom etkileşimler başlatılıyor..."
                      : "Starting autonomous interactions..."}
                  </p>
                </div>
              ) : (
                actions.map((act, index) => {
                  const badge = getBadgeMeta(act.action_type, lang);
                  const isLatest = index === actions.length - 1;
                  return (
                    <div
                      key={act.id || `${act.action_type}_${index}`}
                      className={`hud-action-row ${isLatest ? "latest" : ""}`}
                    >
                      <div className="hud-action-top">
                        <span className="hud-step-num">#{String(index + 1).padStart(2, "0")}</span>
                        <span className={`hud-action-badge ${act.action_type.toLowerCase()}`}>
                          {badge.icon} {badge.label}
                        </span>
                        <span className="hud-action-time">{act.time}</span>
                      </div>
                      <div className="hud-action-label" title={act.label}>
                        {act.label}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {!autoFollow && actions.length > 0 && (
              <button
                type="button"
                className="hud-resume-float-btn"
                onClick={scrollToBottom}
              >
                ↓ {isTr ? "Yeni adımlara dön (Canlı Takip)" : "Back to latest (Auto-follow)"}
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
