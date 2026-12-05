# 📜 WebGuard — Proje Ana Özellik Kütüğü & Envanteri (Master Feature Registry)

> **Gizlilik ve Kullanım Notu:** Bu dosya proje kök dizininde yer alan ve yalnızca kullanıcı ile yapay zeka asistanının (Antigravity) erişimine açık olan özel bir envanter kütüğüdür. Tüm dosya yolları, semboller ve test sayıları kod tabanındaki gerçek durumla senkronize tutulur.

---

## 📌 Master Mimari ve Modül Matrisi (27 Çekirdek Modül & Altyapı Katmanı)

| # | Modül Adı | Kategori | Backend Servisi / Tarayıcı | Frontend Arayüzü | Birim Test Dosyası | Kurumsal Standart & Kapsam |
|---|---|---|---|---|---|---|
| **1** | Kod Tabanı & Mimari Zeka | Mimari / Statik Analiz | `backend/app/services/codebase_intelligence.py` | `frontend/app/CodebaseIntelligenceView.tsx` | `test_codebase_intelligence.py` (2 test) | Clean Architecture, AST & Blast Radius |
| **2** | Core Web Vitals & Performans SLA | Performans / SLA | `backend/app/services/performance_tester.py` | `frontend/app/PerformanceView.tsx` | `test_performance_and_bddk.py` (7 test), `test_performance_vitals.py` (1 test) | Google Web Vitals (LCP/FCP/CLS), BDDK SLA |
| **3** | WAF & Hata Sızıntısı Direnci | Güvenlik / Dayanıklılık | `backend/app/services/waf_leakage_prober.py` | `frontend/app/WAFResilienceView.tsx` | `test_waf_leakage_prober.py` (3 test) | OWASP A05:2021, WAF Parmak İzi |
| **4** | Kaos Mühendisliği & Ağ Hata Enjeksiyonu | Güvenilirlik / Kaos | `backend/app/services/chaos_engine.py` | `frontend/app/ChaosEngineeringView.tsx` | `test_chaos_engine.py` (4 test) | Chaos Fault Injection, WSOD Tespiti |
| **5** | Hız Sınırı & Kaba Kuvvet Direnci | Güvenlik / API | `backend/app/services/rate_limit_auditor.py` | `frontend/app/RateLimitResilienceView.tsx` | `test_rate_limit_auditor.py` (3 test) | OWASP API4:2023, BDDK Madde 34, PCI-DSS |
| **6** | Çoklu Cihaz & Duyarlı Tasarım | UX / A11y / Responsive | `backend/app/services/responsive_auditor.py` | `frontend/app/MultiViewportView.tsx` | `test_responsive_auditor.py` (5 test) | WCAG 2.5.5, Mobil/Tablet/Desktop |
| **7** | API Sözleşme & Şema Sapması | API / Kalite | `backend/app/services/api_contract_auditor.py` | `frontend/app/APIContractDriftView.tsx` | `test_api_contract_auditor.py` (5 test) | OpenAPI 3.0/3.1, OWASP API8/API9, Shadow API |
| **8** | DAST Güvenlik Açığı Otomatik Doğrulama | Güvenlik / DAST | `backend/app/services/dast_verifier.py` | `frontend/app/DASTVerificationView.tsx` | `test_dast_verifier.py` (5 test) | CWE-79, CWE-200, CWE-942, CWE-601, CWE-918 |
| **9** | Canlı Yayın, Proxy Viewport & CDP Screencast | Canlı HUD / İzleme | `backend/app/services/live_screencast.py` | `frontend/app/LiveScreencastPanel.tsx` | `test_screencast.py` (4 test) | Chrome DevTools Protocol (CDP), WebSocket, JPEG Stream & Chromium Status |
| **10** | Otonom Auto-Heal & Flaky Test Onarımı | Test Mühendisliği | `backend/app/services/self_healing.py` | `frontend/app/AutoHealView.tsx` | `test_self_healing.py` (4 test) | Role-Based & Semantic Selector Repair |
| **11** | PRD Zekası & Otomatik Senaryo Üretimi | Ürün / QA | `backend/app/services/prd_agent.py` | `frontend/app/PrdIntelligenceCard.tsx` | `test_prd_agent.py` (5 test) | Gemini LLM + Deterministik Fallback, RTM & `.spec.ts` |
| **12** | Otonom Tarayıcı & Site Ağacı Grafı | Keşif / Tarama | `backend/app/services/crawler.py` | `frontend/app/CrawlGraphView.tsx` | `test_crawler.py` (4 test) | Breadth-First Crawler, Route Graph |
| **13** | 4'lü Bileşik KPI Skorlama & RCA Triyajı | Skorlama / Yönetim | `backend/app/services/scorer.py` | `frontend/app/ScoreCard.tsx`, `RcaTriageBar.tsx` | `test_scoring_orchestration.py` (7 test) | Ağırlıklı Güvenlik/UX/Uyumluluk/Dayanıklılık + Tekilleştirme & Hard Caps |
| **14** | Kullanıcı Oturum Kaydı & Isı Haritası | UX / Telemetri | `backend/app/services/session_heatmap_engine.py` | `frontend/app/SessionReplayHeatmapView.tsx` | `test_session_heatmap_engine.py` (4 test) | Rage/Dead Click, Scroll Waterfall, KVKK/GDPR Maskeleme |
| **15** | Veritabanı & Yavaş Sorgu Sızıntı Denetimi | Veritabanı / Güvenlik | `backend/app/services/database_leak_prober.py` | `frontend/app/DatabaseSlowQueryView.tsx` | `test_database_leak_prober.py` (4 test) | OWASP A05, CWE-209, CWE-200, N+1 Analizi |
| **16** | Çok Dilli (i18n) & Lokalizasyon Denetimi | UX / L10n / Erişilebilirlik | `backend/app/services/localization_auditor.py` | `frontend/app/LocalizationAuditView.tsx` | `test_localization_auditor.py` (5 test) | W3C i18n, WCAG 3.1.1, BCP 47, hreflang, RTL |
| **17** | SPA Bellek & DOM Sızıntı Radarı | Performans / Bellek / UX | `backend/app/services/memory_leak_profiler.py` | `frontend/app/MemoryLeakView.tsx` | `test_memory_leak_profiler.py` (5 test) | W3C Memory Spec, Heap Profiler, Detached DOM |
| **18** | 3. Taraf Script, İzleyici & CSP Sandbox | Güvenlik / Gizlilik / Tedarik | `backend/app/services/third_party_security_auditor.py` | `frontend/app/ThirdPartySecurityView.tsx` | `test_third_party_security_auditor.py` (5 test) | CSP3, SRI Hash, KVKK Madde 5-7, GDPR, PCI-DSS |
| **19** | SSL/TLS Sertifika & Kriptografi Sağlığı | Kriptografi / Altyapı | `backend/app/services/tls_crypto_auditor.py` | `frontend/app/TLSCryptoView.tsx` | `test_tls_crypto_auditor.py` (5 test) | PCI-DSS v4.0 Req 4, NIST SP 800-52r2, RFC 8446 |
| **20** | Otonom Olay Köprüsü & Webhook Hub | Olay Yönetimi / Entegrasyon | `backend/app/services/incident_dispatcher.py` | `frontend/app/IncidentHubView.tsx` | `test_incident_dispatcher.py` (5 test) | ISO/IEC 27035, NIST SP 800-61, Slack/Teams/Discord/Jira/SIEM |
| **21** | SEO & Sosyal Paylaşım Yapısal Veri | SEO / Veri / Sosyal | `backend/app/services/seo_structured_data_auditor.py` | `frontend/app/SEOStructuredDataView.tsx` | `test_seo_structured_data_auditor.py` (5 test) | Google Rich Results, Schema.org, OpenGraph, Twitter Cards |
| **22** | Etik Siber Güvenlik & Dayanıklılık Motoru | Etik Red-Teaming | `backend/app/services/ethical_security_engine.py` | `frontend/app/EthicalSecurityReportView.tsx` | `test_ethical_security.py` (3 test) | Non-Destructive WAF/Bot-Shield (Fortress Tier), Açık Dizin & Burst Dayanıklılığı |
| **23** | Kurumsal Yetkili Denetim Modu (`X-Audit-Token`) | Kurumsal Yetkili Tarama | `orchestrator.py`, `crawler.py`, `ethical_security_engine.py` | `frontend/app/ScanDashboard.tsx` (Config Drawer) | `test_authorized_audit.py` (3 test) | Sanctioned WAF Bypass Token & Authenticated Session Cookie Enjeksiyonu |
| **24** | Otonom Kullanıcı Persona & Tarayıcı QA | UX / Davranış Simülasyonu | `persona_engine.py`, `playwright_qa.py`, `cookie_manager.py`, `scroll_manager.py`, `menu_explorer.py`, `journey_engine.py`, `challenge_detector.py` | `frontend/app/UserPersonaReportView.tsx`, `NetworkWaterfallCard.tsx` | `test_playwright_qa.py` (8), `test_persona_engine.py` (5), `test_cookie_manager.py` (4), `test_scroll_manager.py` (3), `test_menu_explorer.py` (4), `test_journey_engine.py` (4), `test_challenge_detector.py` (5) | Shopper, Rage Tester, A11y, Explorer; KVKK Cookie, HITL Challenge Guard |
| **25** | Çekirdek Güvenlik, Sektörel Uyumluluk & SSRF | Çekirdek Tarayıcılar | `headers.py`, `ssl_tls.py`, `exposure.py`, `error_handling.py`, `technologies.py`, `compliance.py`, `core/security.py` | `frontend/app/GeneralControlModal.tsx`, `FindingCard.tsx` | `test_scanners_security.py` (18), `test_scanners_compliance.py` (11), `test_ssrf_and_security.py` (4), `test_scanners.py` (8), `test_scanners_ux.py` (5) | COOP/HSTS/CSP, `security.txt`, Magic-Byte Validation, PCI-DSS/KVKK/HIPAA/BDDK |
| **26** | Kanıt Odaklı Teşhis & Yönetici Raporları | Raporlama & Triyaj UI | `backend/app/api/routes.py`, `notifier.py` | `DiagnosticBundleModal.tsx`, `AuditReportModal.tsx`, `ExecutiveDeckModal.tsx` | `test_api_endpoints.py` (5), `test_notifier.py` (3), `test_cli.py` (1) | Evidence-First Teşhis Modalı, IDE JSON/Jira Export, PDF Denetim Raporu |
| **27** | Container & Çoklu Ortam Dağıtım Altyapısı | DevOps / Dağıtım | `backend/Dockerfile`, `backend/requirements.txt` | `frontend/app/globals.css` (Pure Scoped CSS, Zero Tailwind) | `npm run build --prefix frontend` | Python 3.12 + Chromium Headless Docker İmajı & Next.js 16 (Turbopack) |

---

## 🔍 Temel Mimari Kazanımlar ve Güncel Durum

### 1. Kalibre Edilmiş 4 Bileşik KPI Skorlama (`backend/app/services/scorer.py`)
Eski düz çıkarma mantığı yerine, gerçek risk profilini yansıtan **4 bağımsız ağırlıklı KPI motoru** devrededir:
- **Güvenlik Skoru (`security_score`):** Başlık/TLS hijyeni (`%30`), siber savunma/dayanıklılık (`%40`, WAF & açık dizin & Etik Güvenlik bulguları) ve zafiyet/DAST (`%30`) ağırlıklı; tekrar eden bulgular (`deduplicate_findings`) azaltılmış etkiyle sayılır, kritik sızıntılarda (`.env`/DB dump, XSS/SQLi/SSRF/RCE) sert üst sınır (**Hard Cap**) uygulanır; doğrulanmış `COOP` ve `/.well-known/security.txt` pozitif katkı sağlar.
- **UX Skoru (`ux_score`):** Core Web Vitals/Hız (`%30`), Erişilebilirlik/Formlar/Lokalizasyon (`%35`) ve Kullanıcı Yolculuğu/Kırık Bağlantı/Hata/Isı Haritası (`%35`) ağırlıklı; Beyaz Ekran Çöküşü (WSOD) durumunda Hard Cap uygulanır.
- **Uyumluluk & Standartlar (`compliance_score`):** KVKK/GDPR/PCI-DSS/BDDK/HIPAA, çerez bayrakları, üçüncü taraf takipçi rızası, `security.txt`, erişilebilirlik ve OpenAPI şema/SEO uyumluluğu üzerinden hesaplanır.
- **Dayanıklılık & Sağlamlık (`resilience_score`):** WAF filtreleme, burst/rate-limit direnci, kaos enjeksiyonu sağ kalımı ve eşzamanlı yük altındaki kararlılığı birleştirir.

### 2. Kanıt Odaklı Teşhis ve Canlı Tarama Akışı (`DiagnosticBundleModal.tsx`, `LiveScreencastPanel.tsx`)
- **Evidence-First Teşhis Modalı:** Jenerik dolgu adımlar yerine gerçek ölçüm kanıtlarını (`evidence`), doğrulanmış HTTP/performans adımlarını, mevcut vs önerilen kod farkını ve JSON/Jira dışa aktarımını sunar.
- **Canlı Tarama & Scroll-Safe Action HUD:** Sol tarayıcı önizlemesi (`Gerçek Sayfa` proxy veya `Chromium Ekranı` CDP JPEG akışı) + sağ tarafta yukarı kaydırma kilidi olmayan, duraklatılabilir/takip edilebilir (`autoFollow`) 200 adımlık etkileşim akışı; Chromium'un çalışmadığı ortamlarda `chromium_status` (`unavailable`) bildirimi ile kullanıcıyı doğru görünüme yönlendirir.

---

## 🧪 Aktif Test ve Derleme Envanteri (Kod Tabanından Doğrulanmış)
- **Backend Test Dosyaları:** `backend/tests/` altında **39 test dosyası**, toplam **191 toplanan pytest testi** (*Not: dış ağ/DNS erişimi gerektiren canlı tarama testleri internet bağlantısı olan ortamda koşulmalıdır; çevrimdışı çekirdek/güvenlik/skorlama/API birim testleri mock transport ile çalışır*).
- **Frontend Tasarım & Derleme:** Tailwind CSS tamamen kaldırılmış olup tüm görünümler `frontend/app/globals.css` (saf CSS) kullanır; `npx tsc --noEmit` ve `npm run build --prefix frontend` (Next.js 16.4.2 Turbopack) ile doğrulanır.
- **Aktif Git Branch:** `main`
