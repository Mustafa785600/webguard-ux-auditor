# 🛡️ WebGuard V2.0 Enterprise — Autonomous Security, Performance & UX Auditor

Modern web uygulamalarını **tek tıkla** güvenlik, uyumluluk, performans, mimari ve kullanıcı deneyimi (UX) açısından uçtan uca denetleyen otonom kalite ve siber dayanıklılık platformu.

---

## 🚀 Öne Çıkan Yetenekler

- **🛡️ Güvenlik, DAST & Etik Siber Dayanıklılık:**
  - HTTP Güvenlik Başlıkları (HSTS, CSP, COOP, X-Frame-Options, Referrer/Permissions-Policy), güvenli çerezler (`Secure`/`HttpOnly`/`SameSite`) ve `/.well-known/security.txt` doğrulaması.
  - Magic-Byte içerik doğrulamalı hassas dosya/dizin taraması (`/.env`, `/.git/HEAD`, `dump.sql`, `swagger.json`), WAF parmak izi (`waf_leakage_prober.py`), DAST zararsız exploit kanaryaları (`XSS`, `CORS`, `Open Redirect`, `SSRF`), Hız Sınırı (`RateLimitingAuditor`), Veritabanı/SQL hata sızıntısı (`DatabaseLeakSlowQueryProber`), 3. Taraf Script/SRI/CSP Sandbox (`ThirdPartySecurityAuditor`) ve TLS/SSL kriptografi denetimi (`TLSCryptoAuditor`).
  - **Etik Siber Dayanıklılık & Kurumsal Yetkili Denetim (`X-Audit-Token`):** WAF/Bot-Shield savunmalarını (Fortress Tier) ölçer ve yetkili test anahtarıyla iç sayfaların derin denetimine olanak tanır.
- **⚡ Performans, Kaos & Dayanıklılık:**
  - Core Web Vitals SLA ölçümü, eşzamanlı stres testi (`PerformanceBenchmarkEngine`), SPA bellek/DOM sızıntı profili (`MemoryLeakProfilerEngine`), kaos hata enjeksiyonu (`ChaosFaultInjectionEngine`) ve çoklu cihaz duyarlılık denetimi (`ResponsiveLayoutAuditor`).
- **🎭 Otonom Persona, Canlı Akış & UX / SEO Zekası:**
  - Playwright Headless Chromium ile 4 kullanıcı personası (Shopper, Rage Tester, Accessibility, Explorer), KVKK/GDPR çerez yönetimi, insan kaydırma simülasyonu, çok sayfalı BFS gezgin (`AutonomousCrawler`), oturum/ısı haritası (`SessionHeatmapEngine`), çok dilli i18n/RTL denetimi (`LocalizationI18nAuditor`) ve Schema.org/OpenGraph SEO doğrulaması (`SEOStructuredDataAuditor`).
  - **Canlı Tarama & Action HUD:** Proxy `Gerçek Sayfa` önizlemesi, CDP `Chromium Ekranı` JPEG kare akışı ve duraklatılabilir/başa sarılabilir etkileşim zaman çizelgesi.
- **🧠 Mimari, Test Zekası & Olay Yönetimi:**
  - Python & TypeScript AST kod tabanı ve Blast Radius analizi (`CodebaseIntelligenceEngine`), OpenAPI sözleşme sapması (`APIContractDriftAuditor`), AI Self-Healing seçici onarımı (`self_healing.py`), PRD'den Playwright `.spec.ts` ve RTM üreten PRD Zekası (`prd_agent.py`), 4'lü ağırlıklı bileşik KPI skorlama (`scorer.py`) ve Slack/Teams/Discord/Jira/SIEM olay köprüsü (`IncidentDispatcherHub`).
- **📋 Kanıt Odaklı Teşhis & Yönetici Raporları:**
  - *Özet & Nasıl Düzeltilir*, *Kanıt & Doğrulama* (gerçek ölçüm verileri + kod farkı) ve *Görsel Karşılaştırma* sunan `DiagnosticBundleModal`, 27 maddelik `GeneralControlModal`, `ExecutiveDeckModal` ve yazdırılabilir PDF `AuditReportModal`.

---

## 🏗️ Proje Mimarisi

```text
EyupHocaOdev/
├── backend/
│   ├── app/
│   │   ├── api/routes.py               # REST, Proxy Viewport & WebSocket Screencast API
│   │   ├── core/                       # Ayarlar ve SSRF / URL güvenlik doğrulayıcıları
│   │   ├── models/schema.py            # Pydantic v2 veri modelleri (Finding, ScanResult vb.)
│   │   ├── scanners/
│   │   │   ├── security/               # headers, ssl_tls, exposure, error_handling, technologies, compliance
│   │   │   └── ux/                     # basic_ux, forms_a11y, links, playwright_qa
│   │   └── services/                   # 30 uzman servis (orchestrator, scorer, crawler, prd_agent, WAF/DAST/Chaos vb.)
│   ├── tests/                          # 39 test dosyası, 191 pytest testi
│   ├── Dockerfile                      # Python 3.12 + Playwright Chromium container tanımı
│   └── requirements.txt
│
└── frontend/
    ├── app/                            # Next.js 16 App Router & 33 TypeScript bileşeni (5-Hub Cockpit)
    │   ├── ScanDashboard.tsx           # Ana kokpit, tarama başlatıcı, 4 KPI skoru & filtreleme
    │   ├── LiveScreencastPanel.tsx     # Canlı tarama önizlemesi & CDP/HUD zaman çizelgesi
    │   ├── DiagnosticBundleModal.tsx   # Kanıt odaklı teşhis, RCA, çözüm farkı & IDE/Jira export
    │   └── globals.css                 # Saf scoped CSS cam-efektli koyu tema (Zero Tailwind)
    ├── lib/                            # API istemcisi ve TR/EN i18n sözlüğü
    └── types/scan.ts                   # Backend Pydantic modelleriyle birebir TypeScript arayüzleri
```

---

## ⚡ Kurulum ve Çalıştırma

### Tek Tıkla Başlatma (Windows)
```bat
start.bat
```
Backend'i `http://localhost:8000` ve frontend'i `http://localhost:3000` üzerinde başlatır (`stop.bat` ile durdurulur).

### 1. Backend (FastAPI + Playwright)
```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

pip install -r requirements.txt
python -m playwright install chromium
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- API Dokümantasyonu (Swagger): `http://127.0.0.1:8000/api/v1/docs`

### 2. Frontend (Next.js 16 Turbopack)
```bash
cd frontend
npm install
npm run dev
```
- Kullanıcı Arayüzü: `http://localhost:3000`

### 3. Doğrulama & Testler
```bash
# Backend testleri (39 dosya / 191 test)
.\backend\.venv\Scripts\python.exe -m pytest backend/tests/ -v

# Frontend TypeScript & Production Build
cd frontend
npx tsc --noEmit
npm run build
```

---

## 📄 Ek Dokümantasyon
- Mühendislik sözleşmesi ve kodlama kuralları: [`Rules.md`](Rules.md)
- Güncel modül envanteri: [`PROJECT_FEATURE_REGISTRY.md`](PROJECT_FEATURE_REGISTRY.md)
- Teknik devir özeti: [`HANDOVER.md`](HANDOVER.md)
- PRD Zekası kullanım rehberi: [`PRD_ZEKASI_REHBERI.md`](PRD_ZEKASI_REHBERI.md)
