# 🛡️ WebGuard — Proje Durumu ve Devir Özeti (Handover Document)

Bu belge, WebGuard projesinin güncel mimarisini, tamamlanan modüllerini, mühendislik kurallarını (`Rules.md`) ve oturumlar arası kesintisiz devir için gereken doğrulanmış bağlamı içerir.

---

## 📌 Genel Proje Bilgileri
- **Proje Adı:** WebGuard V2.0 Enterprise (Autonomous Security, Performance & UX Intelligence Platform)
- **Teknoloji Yığını:**
  - **Backend:** FastAPI (Python 3.12), Uvicorn, Playwright (Headless Chromium + CDP Screencast), HTTPX, BeautifulSoup4, lxml, Pydantic v2, Pytest
  - **Frontend:** Next.js 16.4.2 (App Router / Turbopack), React 19, TypeScript (Strict Mode), Pure Scoped CSS (`frontend/app/globals.css`, **Zero Tailwind**)
  - **Container / Dağıtım:** `backend/Dockerfile` (Python 3.12-slim + Playwright Chromium `--with-deps`), Vercel (Frontend) / Render veya Docker (Backend)
- **Git Durumu:** `main` branch (ayrıntılı modül matrisi için `PROJECT_FEATURE_REGISTRY.md` dosyasına bakın).

---

## 🚀 Tamamlanan ve Canlıda Olan Modüller

### 1. Bütünsel Kod Tabanı ve Mimari Zeka (`CodebaseIntelligenceEngine`)
- Python ve TypeScript/React kod tabanını statik AST analiziyle tarar.
- Mimari katmanları (`API_CONTROLLER`, `SERVICE_LOGIC`, `SECURITY_GUARD`, `DATA_MODEL`, `FRONTEND_UI`, `INFRA_CONFIG`) tespit eder.
- Semboller arası bağımlılık grafını, etki yarıçapını (Blast Radius) ve uçtan uca akışları (`FullStackFlow`) çıkarır.
- **Arayüz:** `CodebaseIntelligenceView.tsx`

### 2. Core Web Vitals ve Sayfa Yükleme Performansı (`PlaywrightQAScanner` & `PerformanceBenchmarkEngine`)
- FCP, LCP, DOM yükleme süresi, TTFB ve eşzamanlı yük altındaki gecikme SLA (p50, p90, p95, p99, throughput) dağılımını ölçer.
- **Arayüz:** `PerformanceView.tsx`

### 3. WAF ve Hata Sızıntısı Direnç Testi (`WAFLeakageProbingEngine`)
- Sentetik SQLi, XSS, Path Traversal ve bozuk JSON probları ile sunucu tepkilerini ve WAF sağlayıcısını (Cloudflare, AWS WAF, Akamai, Imperva vb.) saptar.
- HTTP 500 çöküşlerini ve stack trace / veritabanı hata sızıntılarını yakalar.
- **Arayüz:** `WAFResilienceView.tsx`

### 4. Kaos Mühendisliği ve Ağ Hata Enjeksiyonu (`ChaosFaultInjectionEngine`)
- Tarayıcı seviyesinde HTTP 500, gecikme sıçraması (Latency Spike), bağlantı kesintisi ve bozuk JSON enjekte ederek WSOD (Beyaz Ekran Çöküşü) direncini ölçer.
- **Arayüz:** `ChaosEngineeringView.tsx`

### 5. Hız Sınırı ve Kaba Kuvvet Direnci (`RateLimitingAuditor`)
- OWASP API4:2023, BDDK Madde 34 ve PCI-DSS standartlarında burst istek dayanıklılığını (`HTTP 429`, `Retry-After`, `RateLimit-*`) denetler.
- **Arayüz:** `RateLimitResilienceView.tsx`

### 6. Çoklu Cihaz ve Duyarlı Tasarım Denetimi (`ResponsiveLayoutAuditor`)
- Mobil (`390x844`), Tablet (`768x1024`) ve Masaüstü (`1920x1080`) görünümlerinde yatay taşma ve küçük dokunma hedeflerini (`< 44x44px`, WCAG 2.5.5) denetler.
- **Arayüz:** `MultiViewportView.tsx`

### 7. API Sözleşme ve Şema Sapması Denetimi (`APIContractDriftAuditor`)
- OpenAPI 3.0/3.1 ve Swagger şemalarını keşfedip canlı `network_traces` trafiğiyle kıyaslar; tip uyumsuzluğu, eksik alan ve Shadow API'leri (`OWASP API9`) bulur.
- **Arayüz:** `APIContractDriftView.tsx`

### 8. Güvenlik Açığı Otomatik Doğrulaması (`DASTExploitVerifier`)
- Zararsız sentetik kanaryalarla Reflected XSS (`CWE-79`), Hassas Dosya İfşası (`CWE-200` + Magic-Byte doğrulama), Güvensiz CORS (`CWE-942`), Açık Yönlendirme (`CWE-601`) ve SSRF direncini (`CWE-918`) doğrular.
- **Arayüz:** `DASTVerificationView.tsx`

### 9. Canlı Tarama, Proxy Önizleme & CDP Screencast (`live_screencast.py` & `playwright_qa.py`)
- Çift görünüm (`Gerçek Sayfa` proxy `iframe` + `Chromium Ekranı` CDP/JPEG kare akışı) ve WebSocket/HTTP eşzamanlı Action HUD sunar.
- Yukarı kaydırmayı kilitlemeyen `autoFollow` etkileşim akışı (`#01..#200` adım geçmişi) ve Chromium başlatılamadığında `chromium_status: unavailable` durum bildirimi içerir.
- **Arayüz:** `LiveScreencastPanel.tsx`

### 10. Otonom E2E Auto-Heal & Flaky Test İyileştirici (`self_healing.py`)
- Kırılgan DOM seçicilerini (ID/XPath) rol tabanlı ve semantik alternatiflerle onarır.
- **Arayüz:** `AutoHealView.tsx`

### 11. PRD Zekası & Otomatik Test Üretimi (`prd_agent.py`)
- Düz metin gereksinim dokümanından (`GEMINI_API_KEY` varsa LLM, yoksa deterministik TestSprite Heuristic fallback motoru ile) pozitif + negatif güvenlik senaryoları, RTM ve Playwright `.spec.ts` üretir (ayrıntılar: `PRD_ZEKASI_REHBERI.md`).
- **Arayüz:** `PrdIntelligenceCard.tsx`

### 12. Otonom Tarayıcı ve Site Ağacı Grafı (`AutonomousCrawler`)
- Derinlik bazlı iç sayfa taraması (`max_pages`, `crawl_depth`) ve rota bazlı ekran görüntüsü ağacı.
- **Arayüz:** `CrawlGraphView.tsx`

### 13. 4 Katmanlı Kök Neden Analizi (RCA) ve Ekip Ataması
- Tüm bulguları `REAL_BUG`, `ENV_ISSUE`, `TEST_FRAGILITY`, `EXPECTED_BEHAVIOR` sınıflarına ayırır ve sorumlu ekibe (Dev, DevOps, QA, Uyum) yönlendirir.
- **Arayüz:** `RcaTriageBar.tsx`

### 14. Kullanıcı Oturum Kaydı & Isı Haritası (`SessionHeatmapEngine`)
- Rage Click (`3+` hızlı tıklama / `800ms`), Dead Click, radyal tıklama ısı haritası ve kaydırma şelalesi analizi (KVKK/GDPR maskeleme destekli).
- **Arayüz:** `SessionReplayHeatmapView.tsx`

### 15. Veritabanı ve Yavaş Sorgu Sızıntı Denetimi (`DatabaseLeakSlowQueryProber`)
- SQL/ORM hata sızıntıları, parola maskeli bağlantı URI ifşası, yavaş sorgu SLA ihlalleri, N+1 patern şüphesi ve zaman bazlı gecikme probları.
- **Arayüz:** `DatabaseSlowQueryView.tsx`

### 16. Çok Dilli (i18n) ve Lokalizasyon Kusurları Denetimi (`LocalizationI18nAuditor`)
- Çevrilmemiş i18n anahtar sızıntıları, `<html lang>` (WCAG 3.1.1 / BCP 47), RTL/BiDi ve `hreflang` denetimleri.
- **Arayüz:** `LocalizationAuditView.tsx`

### 17. SPA Bellek ve DOM Sızıntı Radarı (`MemoryLeakProfilerEngine`)
- Yetim event listener'lar, Detached DOM düğümleri, temizlenmemiş timer/observer nesneleri ve JS Heap şişmesi analizi.
- **Arayüz:** `MemoryLeakView.tsx`

### 18. Üçüncü Taraf Script, İzleyici ve CSP Sandbox Denetimi (`ThirdPartySecurityAuditor`)
- İzleyici/piksel envanteri, dış CDN'lerde SRI (`integrity="sha384-..."`) bütünlüğü, CSP Level 3 direktif analizi (`A+..F`) ve CMP rıza öncesi yükleme denetimi.
- **Arayüz:** `ThirdPartySecurityView.tsx`

### 19. SSL/TLS Sertifika Zinciri ve Modern Kriptografi Sağlığı (`TLSCryptoAuditor`)
- TLS 1.2/1.3, PFS, kırılmış şifre paketleri, sertifika bitiş süresi, HSTS preload ve Nginx/Apache SSL şablonları.
- **Arayüz:** `TLSCryptoView.tsx`

### 20. Otonom Olay Köprüsü ve Webhook Entegrasyon Merkezi (`IncidentDispatcherHub`)
- Slack Block Kit, Microsoft Teams Adaptive Cards, Discord Embeds, Jira Cloud ADF ve SIEM RFC 3339/CEF formatlı olay gönderimi.
- **Arayüz:** `IncidentHubView.tsx`

### 21. SEO & Sosyal Paylaşım Yapısal Veri Denetleyicisi (`SEOStructuredDataAuditor`)
- JSON-LD (`Schema.org`), OpenGraph, Twitter Card, Canonical, Meta Robots denetimi ve canlı sosyal önizleme simülatörü.
- **Arayüz:** `SEOStructuredDataView.tsx`

### 22. Modern Cockpit, 5-Hub Kenar Çubuğu & Saf CSS Tasarımı (`ScanDashboard.tsx`)
- Tüm modüller **5 Tematik Hub** altında gruplanmıştır:
  - 🏠 **Genel Bakış (Executive Cockpit):** 4'lü KPI kartları, Kritik vs Yüksek ayrımı ve Güvenlik/UX kırılımı (`Crit/High` otomatik filtrelemeli), RCA dağılımı ve öncelikli bulgular.
  - 🛡️ **Güvenlik & Uyum Hub:** Etik Siber Dayanıklılık, DAST, WAF, 3. Taraf & CSP, TLS/SSL, Veritabanı Sızıntıları, Hız Sınırı.
  - ⚡ **Performans & Dayanıklılık Hub:** Web Vitals/SLA, Bellek & DOM Sızıntısı, Kaos Testi, Çoklu Cihaz.
  - 🧠 **Mimari & Test Zekası Hub:** Kod Tabanı AST, API Sözleşme Drift, Auto-Heal, PRD Senaryoları.
  - 🌐 **UX, Telemetri & SEO Hub:** Tüm Bulgular, Persona Raporu, Isı Haritası, Çok Dilli (i18n), SEO & Schema.org, Site Keşif Ağacı.
  - 📢 **Olay Yönetimi Hub:** Olay Köprüsü (Slack, Teams, Discord, Jira, SIEM).
- Tüm arayüz bileşenleri sıfır Tailwind ile `frontend/app/globals.css` içindeki saf cam-efektli koyu tema sınıflarıyla yenilenmiştir.

### 23. Etik Siber Dayanıklılık & Kurumsal Yetkili Denetim Modu (`EthicalSecurityEngine` & `X-Audit-Token`)
- Hedef sisteme zarar vermeyen WAF/Bot-Shield tespiti (ör. Cloudflare/Akamai Bot Manager algılandığında 100/100 Fortress Tier çevre savunması olarak değerlendirir), açık dizin magic-byte taraması ve kontrollü burst dayanıklılık testi.
- Kurumsal Yetkili Denetim Modu ile site sahipleri `X-Audit-Token`, özel başlıklar ve oturum çerezi sağlayarak iç sayfaların (`orchestrator`, `crawler`, `playwright_qa`) derin UX ve güvenlik denetimini gerçekleştirebilir.
- **Arayüz:** `EthicalSecurityReportView.tsx` & `ScanDashboard.tsx` (Config Drawer)

### 24. Kalibre Edilmiş 4 Bileşik KPI Skorlama & Kanıt Odaklı Teşhis (`scorer.py` & `DiagnosticBundleModal.tsx`)
- **`scorer.py`:** Basit doğrusal düşüş yerine 4 ayrı bileşik KPI hesaplar:
  - **Güvenlik Skoru:** Başlık/TLS (`%30`) + Savunma/WAF/Etik (`%40`) + Zafiyet/DAST (`%30`), bulgu tekilleştirme (`deduplicate_findings`), kritik açıklarda sert üst sınırlar (**Hard Caps**) ve `COOP` / `security.txt` kredileri.
  - **UX Skoru:** Hız/CWV (`%30`) + Erişilebilirlik/i18n (`%35`) + Akış/Hata/Isı Haritası (`%35`) + WSOD Hard Cap.
  - **Uyumluluk & Standartlar:** KVKK/GDPR/PCI-DSS/BDDK/HIPAA, çerez bayrakları, takipçi rızası, `security.txt`, erişilebilirlik ve OpenAPI uyumu.
  - **Dayanıklılık & Sağlamlık:** WAF filtreleme, rate-limit, kaos sağ kalımı ve eşzamanlı yük başarısı.
- **`DiagnosticBundleModal.tsx`:** Eski jenerik şablon adımlar ve sahte DOM kutusu kaldırılarak **Kanıt Odaklı (Evidence-First)** yapıya geçildi; *Özet & Nasıl Düzeltilir*, *Kanıt & Doğrulama* (Türkçe kanıt metrikleri + gerçek adımlar + mevcut/önerilen kod farkı) ve varsa *Görsel Karşılaştırma* sekmeleri sunar.

---

## 🧪 Doğrulama ve Test Durumu
- **Backend Test Envanteri:** `backend/tests/` altında **39 test dosyası** ve toplam **191 toplanan pytest testi** bulunur. Çevrimdışı ortamda mock transport ile çalışan çekirdek güvenlik, skorlama, API, etik güvenlik ve yetkili denetim testleri izole şekilde geçmektedir; dış ağ/DNS erişimi gerektiren canlı tarama testleri internet bağlantılı ortamda çalıştırılmalıdır.
- **Frontend Derlemesi:** `npx tsc --noEmit` ve `npm run build --prefix frontend` (Next.js 16.4.2 Turbopack) başarıyla derlenir.

---

## 💡 Sıradaki Olası Adımlar
1. **🐳 Konteyner ve Bulut Altyapı Güvenlik Yapılandırma Analizörü:** `Dockerfile`, `docker-compose.yml` ve Kubernetes manifestlerini statik güvenlik kuralları (`root` kullanıcı engeli, `read_only_root_filesystem`, açık portlar) açısından denetleme.
2. **📊 Geçmiş Tarama Karşılaştırma ve Regresyon Takibi:** Aynı hedef URL'nin ardışık taramalarını kıyaslayarak skor ve bulgu regresyonlarını raporlama.

---

## 🌐 Canlı Ortam & Yeni Sohbet Başlangıcı
- **Depo:** `https://github.com/Mustafa785600/webguard-ux-auditor.git` (`main` branch)
- **Dağıtım:** Frontend Vercel üzerinde; Backend Render / `backend/Dockerfile` üzerinde; yerel geliştirme `start.bat` (`localhost:3000` & `localhost:8000`) ile başlatılır (`stop.bat` ile kapatılır).
- **Yeni Sohbette Devam Etme:** `AGENTS.md` ve `.agents/skills/security-audit/SKILL.md` otomatik keşfedilir. Yeni oturumda bağlamı hızlı yüklemek için şunu yazmanız yeterlidir:
  > *"WebGuard projemize devam ediyoruz; lütfen `HANDOVER.md` ve `PROJECT_FEATURE_REGISTRY.md` dosyalarını okuyup güncel durumu özetle."*
