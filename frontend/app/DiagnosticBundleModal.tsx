"use client";

import { useState, useEffect, useMemo } from "react";
import type { Finding } from "@/types/scan";
import { type Language, localizeFinding } from "@/lib/i18n";

interface DiagnosticBundleModalProps {
  finding: Finding;
  lang?: Language;
  onClose: () => void;
}

type ModalTab = "overview" | "trace" | "visual";

const RCA_META: Record<
  string,
  { labelEn: string; labelTr: string; hintTr: string; hintEn: string; color: string; dotClass: string }
> = {
  REAL_BUG: {
    labelEn: "Application Code Defect",
    labelTr: "Uygulama / Kod Hatası",
    hintTr: "Ön yüz veya arka uç kaynak kodunda doğrudan düzeltme gerektirir.",
    hintEn: "Requires a direct fix in frontend or backend source code.",
    color: "#f87171",
    dotClass: "dot-red",
  },
  TEST_FRAGILITY: {
    labelEn: "Selector / Timing Fragility",
    labelTr: "Seçici / Zamanlama Kırılganlığı",
    hintTr: "Arayüz öğesi geç yükleniyor veya kararlı test seçicisi eksik.",
    hintEn: "UI element loads slowly or lacks a stable selector.",
    color: "#fbbf24",
    dotClass: "dot-amber",
  },
  ENV_ISSUE: {
    labelEn: "Server / Infrastructure Config",
    labelTr: "Sunucu / Altyapı Yapılandırması",
    hintTr: "Web sunucusu, reverse-proxy, CDN veya HTTP başlık ayarlarından kaynaklanır.",
    hintEn: "Originates from web server, reverse-proxy, CDN, or HTTP header settings.",
    color: "#60a5fa",
    dotClass: "dot-blue",
  },
  EXPECTED_BEHAVIOR: {
    labelEn: "Informational / Expected",
    labelTr: "Bilgilendirme / Beklenen Durum",
    hintTr: "Güvenlik veya kalite standardı açısından doğrulama amaçlı not.",
    hintEn: "Informational validation note for security or quality review.",
    color: "#94a3b8",
    dotClass: "dot-slate",
  },
};

function inferSnapshotContext(finding: Finding, lang: Language) {
  const loc = (finding.target_location || "").toLowerCase();
  const id = (finding.id || "").toLowerCase();
  const code = (finding.dom_snapshot || finding.problematic_code || "").toLowerCase();

  const isServerOrHeader =
    id.startsWith("sec_") ||
    loc.includes(".conf") ||
    loc.includes("nginx") ||
    loc.includes("apache") ||
    loc.includes("header") ||
    loc.includes("server") ||
    loc.includes("tls") ||
    loc.includes("cookie") ||
    code.includes("server {") ||
    code.includes("add_header") ||
    code.includes("strict-transport");

  if (isServerOrHeader) {
    return {
      snapshotTitle: lang === "tr" ? "Sunucu / HTTP Yapılandırma Anlık Görüntüsü" : "Server / HTTP Configuration Snapshot",
      snapshotBadge: lang === "tr" ? "Altyapı / Başlık" : "Server / Header",
      defaultTeam: lang === "tr" ? "DevOps & Güvenlik Mühendisliği" : "DevOps & Security Engineering",
    };
  }

  const isPerfOrNet =
    id.startsWith("perf_") ||
    id.startsWith("chaos_") ||
    id.startsWith("rl_") ||
    id.startsWith("waf_") ||
    id.startsWith("mem_") ||
    loc.includes("api") ||
    loc.includes("endpoint") ||
    code.includes("status") ||
    code.includes("fetch(") ||
    id.includes("cors") ||
    id.includes("api");

  if (isPerfOrNet) {
    return {
      snapshotTitle: lang === "tr" ? "Ağ İsteği / Performans Anlık Görüntüsü" : "Network / Performance Snapshot",
      snapshotBadge: lang === "tr" ? "Ağ & Performans" : "Network & Perf",
      defaultTeam: lang === "tr" ? "Backend & Altyapı Ekibi" : "Backend & Infra Team",
    };
  }

  return {
    snapshotTitle: lang === "tr" ? "Etkilenen Arayüz / DOM Öğesi" : "Affected UI / DOM Element",
    snapshotBadge: "DOM / UI",
    defaultTeam: lang === "tr" ? "Frontend / UI Ekibi" : "Frontend / UI Team",
  };
}

const EVIDENCE_KEY_LABELS_TR: Record<string, string> = {
  checked_url: "Kontrol Edilen Adres",
  http_status: "HTTP Durum Kodu",
  status_codes: "HTTP Durum Dağılımı",
  success_rate_pct: "Başarı Oranı",
  total_requests: "Toplam Gönderilen İstek",
  concurrency: "Eşzamanlı İstek Sayısı",
  p50_ms: "Medyan Gecikme (P50)",
  p90_ms: "P90 Gecikme",
  p95_ms: "P95 Gecikme (SLA)",
  p99_ms: "P99 Gecikme",
  avg_ms: "Ortalama Gecikme",
  ttfb_ms: "İlk Bayt Süresi (TTFB)",
  throughput_req_sec: "Saniyedeki İstek (RPS)",
  present_security_headers: "Yanıtta Bulunan Güvenlik Başlıkları",
  content_encoding: "İçerik Sıkıştırma (Encoding)",
  cookie_name: "Çerez Adı",
  issues: "Tespit Edilen Eksikler",
  waf_vendor: "Algılanan WAF / CDN",
  error: "Hata Mesajı",
};

function describeHttpCode(code: string, isTr: boolean): string {
  const mapTr: Record<string, string> = {
    "200": "Başarılı",
    "401": "Yetkisiz",
    "403": "Erişim Engellendi / WAF",
    "404": "Bulunamadı",
    "429": "Hız Sınırı Aşıldı",
    "500": "Sunucu Hatası",
    "502": "Ağ Geçidi Hatası",
    "503": "Hizmet Kullanılamıyor",
    "504": "Zaman Aşımı",
  };
  const mapEn: Record<string, string> = {
    "200": "OK",
    "401": "Unauthorized",
    "403": "Forbidden / Blocked",
    "404": "Not Found",
    "429": "Rate Limited",
    "500": "Server Error",
    "502": "Bad Gateway",
    "503": "Service Unavailable",
    "504": "Gateway Timeout",
  };
  return (isTr ? mapTr[code] : mapEn[code]) || "";
}

function formatEvidenceField(key: string, val: unknown, isTr: boolean): { label: string; display: string } {
  const label = (isTr && EVIDENCE_KEY_LABELS_TR[key]) || key.replace(/_/g, " ");

  if (val === null || val === undefined) return { label, display: "—" };
  if (typeof val === "boolean") return { label, display: val ? (isTr ? "Evet" : "True") : (isTr ? "Hayır" : "False") };

  if (key === "status_codes" && typeof val === "object" && !Array.isArray(val)) {
    const parts = Object.entries(val as Record<string, number>).map(([code, cnt]) => {
      const hint = describeHttpCode(code, isTr);
      return hint ? `${cnt} × HTTP ${code} (${hint})` : `${cnt} × HTTP ${code}`;
    });
    return { label, display: parts.join(", ") || "—" };
  }

  if (key === "success_rate_pct" && typeof val === "number") {
    return { label, display: `%${val}` };
  }

  if (key.endsWith("_ms") && typeof val === "number") {
    return { label, display: `${val} ms` };
  }

  if (Array.isArray(val)) {
    if (val.length === 0) return { label, display: isTr ? "Hiçbiri bulunamadı" : "None" };
    return { label, display: val.join(", ") };
  }

  if (typeof val === "string" || typeof val === "number") return { label, display: String(val) };

  try {
    return { label, display: JSON.stringify(val) };
  } catch {
    return { label, display: String(val) };
  }
}

export default function DiagnosticBundleModal({
  finding: rawFinding,
  lang = "tr",
  onClose,
}: DiagnosticBundleModalProps) {
  const finding = useMemo(() => localizeFinding(rawFinding, lang), [rawFinding, lang]);

  const beforeImg = finding.screenshot_before_b64;
  const afterImg = finding.screenshot_after_b64 || finding.screenshot_before_b64;
  const hasScreenshots = Boolean(beforeImg || afterImg);

  const [activeTab, setActiveTab] = useState<ModalTab>("overview");
  const [viewMode, setViewMode] = useState<"split" | "before" | "after">("split");
  const [copiedIde, setCopiedIde] = useState(false);
  const [copiedJira, setCopiedJira] = useState(false);
  const [copiedDom, setCopiedDom] = useState(false);
  const [copiedFix, setCopiedFix] = useState(false);

  const isTr = lang === "tr";
  const rcaKey = finding.rca_category || "REAL_BUG";
  const rcaMeta = RCA_META[rcaKey] || RCA_META.REAL_BUG;
  const rcaLabel = isTr ? rcaMeta.labelTr : rcaMeta.labelEn;
  const rcaHint = isTr ? rcaMeta.hintTr : rcaMeta.hintEn;

  const contextMeta = useMemo(() => inferSnapshotContext(finding, lang), [finding, lang]);
  const assignedTeam = finding.team_assignment || contextMeta.defaultTeam;

  const routeDisplay = useMemo(() => {
    if (!finding.page_url) return "/";
    try {
      const u = new URL(finding.page_url);
      return u.pathname && u.pathname !== "/" ? u.pathname : u.hostname;
    } catch {
      return finding.page_url;
    }
  }, [finding.page_url]);

  const reproductionSteps = useMemo(() => {
    if (!finding.reproduction_steps || finding.reproduction_steps.length === 0) {
      return [];
    }
    return finding.reproduction_steps.map((step, idx) => ({
      phase: isTr ? `Adım ${idx + 1}` : `Step ${idx + 1}`,
      text: step.replace(/^\d+\.\s*/, ""),
    }));
  }, [finding.reproduction_steps, isTr]);

  const rootCause = finding.root_cause_hypothesis || finding.remediation;
  const currentCode = finding.problematic_code || "";
  const fixCode = finding.code_example || "";
  const domSnapshot = finding.dom_snapshot || finding.problematic_code || "";
  const hasRealSnapshot = Boolean(domSnapshot.trim());

  const evidenceEntries = useMemo(() => {
    if (!finding.evidence || typeof finding.evidence !== "object") return [];
    return Object.entries(finding.evidence).slice(0, 12);
  }, [finding.evidence]);

  const hasInteractionLog = Boolean(finding.interaction_log && finding.interaction_log.length > 0);
  const hasProofSection =
    evidenceEntries.length > 0 || reproductionSteps.length > 0 || hasRealSnapshot || hasInteractionLog;
  const proofCount =
    evidenceEntries.length + reproductionSteps.length + (hasRealSnapshot ? 1 : 0);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleCopyIdeBundle() {
    const ideBundle = {
      diagnostic_bundle_version: "1.1",
      generator: "WebGuard & UX Auditor (TestSprite AI Engine)",
      issue: {
        id: finding.id,
        title: finding.title,
        severity: finding.severity,
        rca_category: rcaKey,
        assigned_team: assignedTeam,
        compliance_standard: finding.compliance_standard || null,
        target_location: finding.target_location || "Unknown",
        line_number: finding.line_number ?? null,
        page_url: finding.page_url || null,
      },
      failure_analysis: {
        summary: finding.description,
        risk_impact: finding.risk_impact || null,
        root_cause_hypothesis: rootCause,
        reproduction_trace: reproductionSteps.map((s) => `${s.phase}: ${s.text}`),
        evidence: finding.evidence || null,
        dom_snapshot: domSnapshot || null,
        deficient_code: currentCode || null,
        recommended_fix: fixCode || finding.remediation,
      },
      instructions_for_ai:
        `Please resolve the issue '${finding.title}' identified at ${finding.target_location || "the target page"}. ` +
        `Root cause: ${rootCause}. ` +
        `Apply the recommended fix: ${finding.remediation}`,
    };

    navigator.clipboard.writeText(JSON.stringify(ideBundle, null, 2));
    setCopiedIde(true);
    setTimeout(() => setCopiedIde(false), 3000);
  }

  function handleCopyJiraIssue() {
    const steps = reproductionSteps.map((s) => `# *${s.phase}:* ${s.text}`).join("\n");
    const jiraMarkdown = [
      `h2. [WebGuard Audit] ${finding.title}`,
      `*Issue ID:* \`${finding.id}\``,
      `*Severity:* ${finding.severity}`,
      `*RCA Classification:* ${rcaKey} (${rcaLabel})`,
      `*Assigned Team:* ${assignedTeam}`,
      `*Target Location:* ${finding.target_location || "Application"}${finding.line_number ? ` (Line ${finding.line_number})` : ""}`,
      ...(finding.page_url ? [`*Page URL:* ${finding.page_url}`] : []),
      ...(finding.compliance_standard ? [`*Standard:* ${finding.compliance_standard}`] : []),
      "",
      "h3. Problem & Risk",
      finding.description,
      ...(finding.risk_impact ? [`\n*Risk:* ${finding.risk_impact}`] : []),
      "",
      "h3. Root Cause (RCA)",
      rootCause,
      "",
      ...(steps
        ? ["", "h3. Reproduction & Verification Steps", steps]
        : []),
      "",
      "h3. Remediation",
      finding.remediation,
      ...(fixCode
        ? ["", "{code:text}", "// Recommended Fix:", fixCode, "{code}"]
        : []),
      "",
      `*Labels:* webguard, ${finding.severity.toLowerCase()}, ${rcaKey.toLowerCase().replace(/_/g, "-")}, ${finding.category.toLowerCase()}`,
    ].join("\n");

    navigator.clipboard.writeText(jiraMarkdown);
    setCopiedJira(true);
    setTimeout(() => setCopiedJira(false), 3000);
  }

  function handleCopyText(text: string, setter: (v: boolean) => void) {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2200);
  }

  return (
    <div className="diagnostic-modal-backdrop" onClick={onClose}>
      <div
        className="diagnostic-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isTr ? "Hata Teşhis ve Çözüm Paketi" : "Failure Diagnostic Bundle"}
      >
        {/* Header */}
        <header className="diagnostic-modal-header">
          <div className="diagnostic-modal-title-wrap">
            <div className="diag-eyebrow-row">
              <span className="diagnostic-brand-badge">
                {isTr ? "TEŞHİS & ÇÖZÜM PAKETİ" : "DIAGNOSTIC & FIX BRIEF"}
              </span>
              <span className="diag-rule-chip">{finding.id}</span>
              {finding.compliance_standard && (
                <span className="diag-compliance-chip">{finding.compliance_standard}</span>
              )}
            </div>

            <h2 className="diagnostic-modal-heading">{finding.title}</h2>

            <div className="diagnostic-tags-row">
              <span className={`severity-badge ${finding.severity}`}>{finding.severity}</span>
              <span className="diag-meta-pill" style={{ borderColor: rcaMeta.color, color: rcaMeta.color }}>
                <span className={`diag-dot ${rcaMeta.dotClass}`} />
                {isTr ? `Kök Neden: ${rcaLabel}` : `RCA: ${rcaLabel}`}
              </span>
              <span className="diag-meta-pill diag-team-pill">
                {isTr ? `Sorumlu: ${assignedTeam}` : `Owner: ${assignedTeam}`}
              </span>
              {finding.target_location && (
                <span className="diagnostic-loc-tag">
                  {finding.target_location}
                  {finding.line_number ? `:${finding.line_number}` : ""}
                </span>
              )}
              {finding.page_url && (
                <span className="diagnostic-route-tag" title={finding.page_url}>
                  {routeDisplay}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="diagnostic-close-btn"
            onClick={onClose}
            aria-label={isTr ? "Kapat" : "Close"}
            title="ESC"
          >
            ✕
          </button>
        </header>

        {/* Action & Navigation Toolbar */}
        <div className="diagnostic-action-toolbar">
          <nav className="diag-tabs-bar" aria-label="Diagnostic sections">
            <button
              type="button"
              className={`diag-tab-btn ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              {isTr ? "Özet & Nasıl Düzeltilir" : "Overview & Fix"}
            </button>
            {hasProofSection && (
              <button
                type="button"
                className={`diag-tab-btn ${activeTab === "trace" ? "active" : ""}`}
                onClick={() => setActiveTab("trace")}
              >
                {isTr ? "Kanıt & Doğrulama" : "Evidence & Trace"}
                {proofCount > 0 && <span className="diag-tab-count">{proofCount}</span>}
              </button>
            )}
            {hasScreenshots && (
              <button
                type="button"
                className={`diag-tab-btn ${activeTab === "visual" ? "active" : ""}`}
                onClick={() => setActiveTab("visual")}
              >
                {isTr ? "Görsel Karşılaştırma" : "Visual Diff"}
                <span className="diag-live-dot" />
              </button>
            )}
          </nav>

          <div className="diag-export-group">
            <button
              type="button"
              className={`diag-ide-export-btn ${copiedIde ? "copied" : ""}`}
              onClick={handleCopyIdeBundle}
              title={
                isTr
                  ? "Cursor / Claude Code / Windsurf yapay zeka editörüne yapıştırmak için JSON paketi kopyalar"
                  : "Copy structured JSON bundle for Cursor / Claude Code"
              }
            >
              <span>
                {copiedIde
                  ? isTr
                    ? "✓ JSON Kopyalandı"
                    : "✓ Copied JSON"
                  : isTr
                    ? "Cursor / Claude İçin Kopyala"
                    : "Copy for AI IDE"}
              </span>
            </button>

            <button
              type="button"
              className={`diag-jira-export-btn ${copiedJira ? "copied" : ""}`}
              onClick={handleCopyJiraIssue}
              title={isTr ? "Jira / GitHub Issue formatında kopyalar" : "Copy formatted Jira / GitHub issue"}
            >
              <span>
                {copiedJira
                  ? isTr
                    ? "✓ Jira Kopyalandı"
                    : "✓ Copied Jira"
                  : isTr
                    ? "Jira Issue Kopyala"
                    : "Copy Jira Issue"}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="diagnostic-modal-body">
          {/* TAB 1: OVERVIEW & FIX */}
          {activeTab === "overview" && (
            <>
              {/* 1. Plain-Language What & Why Grid */}
              <div className="diag-summary-grid">
                <section className="diag-card">
                  <div className="diag-card-label">
                    {isTr ? "1. NE TESPİT EDİLDİ?" : "1. WHAT WAS DETECTED?"}
                  </div>
                  <p className="diag-card-body">{finding.description}</p>
                </section>

                <section className="diag-card diag-card--risk">
                  <div className="diag-card-label diag-card-label--warn">
                    {isTr ? "2. NEDEN ÖNEMLİ? (RİSK ETKİSİ)" : "2. WHY DOES IT MATTER? (RISK)"}
                  </div>
                  <p className="diag-card-body">
                    {finding.risk_impact ||
                      (isTr
                        ? `${finding.severity} seviyesindeki bu bulgu, uygulamanın güvenliğini veya kullanıcı deneyimini doğrudan olumsuz etkileyebilir.`
                        : `This ${finding.severity} finding can directly impact application security or user experience.`)}
                  </p>
                </section>
              </div>

              {/* Screenshot shortcut callout if available */}
              {hasScreenshots && (
                <div className="diag-visual-callout">
                  <div>
                    <div className="diag-visual-callout-title">
                      {isTr
                        ? "Öncesi ve Sonrası Ekran Görüntüsü Mevcut"
                        : "Before & After Visual Evidence Available"}
                    </div>
                    <div className="diag-visual-callout-sub">
                      {isTr
                        ? "Sayfanın hata öncesi ve hata anındaki görsel farkını tam ekran karşılaştırabilirsiniz."
                        : "Compare the baseline and failure states side by side."}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="diag-mode-btn active"
                    onClick={() => setActiveTab("visual")}
                  >
                    {isTr ? "Görsel Kanıtı Aç →" : "Open Visual Diff →"}
                  </button>
                </div>
              )}

              {/* 2. Root Cause Analysis */}
              <section className="diag-section">
                <div className="diag-section-header">
                  <div className="diag-section-title-group">
                    <span className="section-title">
                      {isTr ? "3. KÖK NEDEN ANALİZİ (RCA)" : "3. ROOT CAUSE ANALYSIS (RCA)"}
                    </span>
                  </div>
                  <span className="diag-section-hint">{rcaHint}</span>
                </div>
                <div className="diag-rca-box" style={{ borderLeftColor: rcaMeta.color }}>
                  <div className="diag-rca-top">
                    <span className="diag-rca-tag" style={{ color: rcaMeta.color }}>
                      {rcaLabel}
                    </span>
                    <span className="diag-rca-owner">
                      {isTr ? `Sorumlu Ekip: ${assignedTeam}` : `Assigned: ${assignedTeam}`}
                    </span>
                  </div>
                  <p className="diag-rca-text">{rootCause}</p>
                </div>
              </section>

              {/* 3. How to Fix & Before/After Code Diff */}
              <section className="diag-section">
                <div className="diag-section-header">
                  <div className="diag-section-title-group">
                    <span className="section-title">
                      {isTr ? "4. NASIL DÜZELTİLİR? (ÇÖZÜM ADIMLARI)" : "4. HOW TO FIX (REMEDIATION)"}
                    </span>
                  </div>
                  {fixCode && (
                    <button
                      type="button"
                      className="diag-snippet-copy-btn diag-snippet-copy-btn--fix"
                      onClick={() => handleCopyText(fixCode, setCopiedFix)}
                    >
                      {copiedFix
                        ? isTr
                          ? "✓ Çözüm Kopyalandı"
                          : "✓ Fix Copied"
                        : isTr
                          ? "Çözüm Kodunu Kopyala"
                          : "Copy Solution Code"}
                    </button>
                  )}
                </div>

                <div className="diag-remediation-card">
                  <p className="diag-remediation-text">{finding.remediation}</p>
                </div>

                {(currentCode || fixCode) && (
                  <div className={`diag-diff-grid ${currentCode && fixCode ? "two-cols" : "one-col"}`}>
                    {currentCode && (
                      <div className="diag-diff-pane diag-diff-pane--before">
                        <div className="diag-diff-header before">
                          <span>{isTr ? "MEVCUT DURUM (SORUNLU)" : "CURRENT STATE (ISSUE)"}</span>
                          {finding.target_location && <code>{finding.target_location}</code>}
                        </div>
                        <pre className="diag-code-pre diag-code-pre--before">
                          <code>{currentCode}</code>
                        </pre>
                      </div>
                    )}

                    {fixCode && (
                      <div className="diag-diff-pane diag-diff-pane--after">
                        <div className="diag-diff-header after">
                          <span>{isTr ? "ÖNERİLEN ÇÖZÜM (UYGULANACAK)" : "RECOMMENDED FIX"}</span>
                          <button
                            type="button"
                            className="diag-inline-copy"
                            onClick={() => handleCopyText(fixCode, setCopiedFix)}
                          >
                            {copiedFix ? "✓" : isTr ? "Kopyala" : "Copy"}
                          </button>
                        </div>
                        <pre className="diag-code-pre diag-code-pre--after">
                          <code>{fixCode}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {/* TAB 2: EVIDENCE-FIRST PROOF & VERIFICATION */}
          {activeTab === "trace" && hasProofSection && (
            <>
              {evidenceEntries.length > 0 && (
                <section className="diag-section">
                  <div className="diag-section-header">
                    <div className="diag-section-title-group">
                      <span className="section-title">
                        {isTr ? "TEKNİK ÖLÇÜM & KANIT" : "TECHNICAL EVIDENCE"}
                      </span>
                    </div>
                    <span className="diag-section-hint">
                      {isTr
                        ? "Denetim sırasında sunucu ve tarayıcıdan elde edilen gerçek veriler."
                        : "Measured telemetry and responses observed during inspection."}
                    </span>
                  </div>
                  <div className="diag-evidence-grid">
                    {evidenceEntries.map(([key, value]) => {
                      const formatted = formatEvidenceField(key, value, isTr);
                      return (
                        <div key={key} className="diag-evidence-item">
                          <span className="diag-evidence-key">{formatted.label}</span>
                          <span className="diag-evidence-val">{formatted.display}</span>
                        </div>
                      );
                    })}
                  </div>
                  <details className="diag-raw-details">
                    <summary>
                      {isTr ? "Ham JSON Kanıtını Göster" : "Show Raw JSON Evidence"}
                    </summary>
                    <pre className="diag-code-pre diag-raw-pre">
                      <code>{JSON.stringify(finding.evidence, null, 2)}</code>
                    </pre>
                  </details>
                </section>
              )}

              {reproductionSteps.length > 0 && (
                <section className="diag-section">
                  <div className="diag-section-header">
                    <div className="diag-section-title-group">
                      <span className="section-title">
                        {isTr
                          ? "ADIM ADIM DOĞRULAMA İZİ"
                          : "STEP-BY-STEP VERIFICATION TRACE"}
                      </span>
                    </div>
                    <span className="diag-section-hint">
                      {isTr
                        ? "Tarayıcının/denetleyicinin bulguyu yakalarken izlediği gerçek adımlar."
                        : "Actual steps executed by the scanner to detect this finding."}
                    </span>
                  </div>
                  <div className="diag-steps-timeline">
                    {reproductionSteps.map((step, idx) => (
                      <div key={idx} className="diag-step-item">
                        <div className="diag-step-num-badge">{idx + 1}</div>
                        <div className="diag-step-content">
                          <div className="diag-step-phase">{step.phase}</div>
                          <div className="diag-step-text">{step.text}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {hasRealSnapshot && (
                <section className="diag-section">
                  <div className="diag-section-header">
                    <div className="diag-section-title-group">
                      <span className="section-title">{contextMeta.snapshotTitle}</span>
                      <span className="diag-context-pill">{contextMeta.snapshotBadge}</span>
                    </div>
                    <button
                      type="button"
                      className="diag-snippet-copy-btn"
                      onClick={() => handleCopyText(domSnapshot, setCopiedDom)}
                    >
                      {copiedDom
                        ? isTr
                          ? "✓ Kopyalandı"
                          : "✓ Copied"
                        : isTr
                          ? "Kodu Kopyala"
                          : "Copy Snippet"}
                    </button>
                  </div>
                  <div className="diag-code-box">
                    <pre className="diag-code-pre">
                      <code>{domSnapshot}</code>
                    </pre>
                  </div>
                </section>
              )}

              {finding.interaction_log && finding.interaction_log.length > 0 && (
                <section className="diag-section">
                  <div className="diag-section-header">
                    <div className="diag-section-title-group">
                      <span className="section-title">
                        {isTr ? "OTONOM TARAYICI ETKİLEŞİM GÜNLÜĞÜ" : "AUTONOMOUS INTERACTION LOG"}
                      </span>
                    </div>
                  </div>
                  <ol className="diag-interaction-list">
                    {finding.interaction_log.map((entry, idx) => (
                      <li key={idx}>{entry}</li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}

          {/* TAB 3: VISUAL DIFF */}
          {activeTab === "visual" && hasScreenshots && (
            <section className="diag-section">
              <div className="diag-section-header">
                <div className="diag-section-title-group">
                  <span className="section-title">
                    {isTr
                      ? "GÖRSEL KANIT & ÖNCESİ / SONRASI KARŞILAŞTIRMA"
                      : "VISUAL EVIDENCE & BEFORE / AFTER DIFF"}
                  </span>
                </div>
                <div className="diagnostic-view-toggles">
                  <button
                    type="button"
                    className={`diag-mode-btn ${viewMode === "split" ? "active" : ""}`}
                    onClick={() => setViewMode("split")}
                  >
                    {isTr ? "Yan Yana" : "Side by Side"}
                  </button>
                  <button
                    type="button"
                    className={`diag-mode-btn ${viewMode === "before" ? "active" : ""}`}
                    onClick={() => setViewMode("before")}
                  >
                    {isTr ? "Öncesi (Normal)" : "Before (Baseline)"}
                  </button>
                  <button
                    type="button"
                    className={`diag-mode-btn ${viewMode === "after" ? "active" : ""}`}
                    onClick={() => setViewMode("after")}
                  >
                    {isTr ? "Sonrası (Hata)" : "After (Failure)"}
                  </button>
                </div>
              </div>

              {viewMode === "split" && (
                <div className="diag-split-grid">
                  <div className="diag-screenshot-panel panel-before">
                    <div className="panel-status-bar status-before">
                      <span className="status-dot green" />
                      <span className="panel-title">
                        {isTr ? "Öncesi (Beklenen Durum)" : "Before (Baseline State)"}
                      </span>
                    </div>
                    <div className="diag-img-wrapper">
                      {beforeImg ? (
                        <img src={beforeImg} alt="Baseline State" className="diag-screen-img" />
                      ) : (
                        <div className="diag-placeholder-screen">
                          {isTr ? "Öncesi ekran görüntüsü yok" : "Baseline screenshot not available"}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="diag-screenshot-panel panel-after">
                    <div className="panel-status-bar status-after">
                      <span className="status-dot red" />
                      <span className="panel-title">
                        {isTr ? "Sonrası (Hata / Anomali)" : "After (Anomaly Triggered)"}
                      </span>
                    </div>
                    <div className="diag-img-wrapper">
                      {afterImg ? (
                        <img src={afterImg} alt="Failure State" className="diag-screen-img" />
                      ) : (
                        <div className="diag-placeholder-screen">
                          {isTr ? "Hata ekran görüntüsü yok" : "Failure screenshot not available"}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {viewMode === "before" && beforeImg && (
                <div className="diag-single-screen-panel panel-before">
                  <div className="panel-status-bar status-before">
                    <span className="status-dot green" />
                    <span className="panel-title">{isTr ? "Öncesi (Beklenen)" : "Before (Baseline)"}</span>
                  </div>
                  <img src={beforeImg} alt="Baseline State" className="diag-screen-img-full" />
                </div>
              )}

              {viewMode === "after" && afterImg && (
                <div className="diag-single-screen-panel panel-after">
                  <div className="panel-status-bar status-after">
                    <span className="status-dot red" />
                    <span className="panel-title">{isTr ? "Sonrası (Hata / Anomali)" : "After (Failure)"}</span>
                  </div>
                  <img src={afterImg} alt="Failure State" className="diag-screen-img-full" />
                </div>
              )}
            </section>
          )}
        </div>

        {/* Modal Footer */}
        <footer className="diagnostic-modal-footer">
          <span className="diag-footer-hint">
            {isTr ? "Kapatmak için ESC tuşuna basın" : "Press ESC to close"}
          </span>
          <button type="button" className="diag-footer-close-btn" onClick={onClose}>
            {isTr ? "Paneli Kapat" : "Close Panel"}
          </button>
        </footer>
      </div>
    </div>
  );
}
