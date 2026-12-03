# 🧠 WebGuard — PRD Zekası & Otonom Test Üretimi Rehberi

> **Bu Dokümanın Amacı:** WebGuard platformundaki **"PRD Zekası & Otomatik Test Üretimi"** modülünü teknik ya da ürün tarafında ilk kez anlatacak bir ekip arkadaşının, modülün ne işe yaradığını, kimin problemini çözdüğünü, arka planda nasıl çalıştığını ve canlı demoda nasıl sunulacağını eksiksiz şekilde aktarmasını sağlamak.

---

## 1. Tek Cümlelik Özet (Asansör Konuşması)

> **"PRD Zekası, bir ürün yöneticisinin yazdığı düz metin gereksinimlerini (PRD) saniyeler içinde hem fonksiyonel E2E test senaryolarına hem de siber güvenlik istismar testlerine dönüştürüp doğrudan çalıştırılabilir Playwright (`.spec.ts`) koduna döken yapay zeka destekli test üretim motorudur."**

---

## 2. Kimin Hangi Problemini Çözer?

### Hedef Kullanıcılar
* **QA / Test Otomasyon Mühendisleri**
* **Ürün Yöneticileri (PM) ve İş Analistleri**
* **Tek Başına Çalışan Geliştiriciler (Solo Dev) & Küçük Ekipler**

### Çözdüğü Temel Problem
Gerçek yazılım projelerinde **fikir/doküman (PRD)** ile **test kodu** arasında büyük bir kopukluk vardır:
1. PM yeni bir özellik için 3–5 maddelik gereksinim yazar.
2. Yazılımcı özelliği kodlar ancak test yazmaya zaman bulamaz veya yalnızca *"normal kullanıcı nasıl kullanır?"* (Happy Path) kısmını test eder.
3. **Güvenlik sınırları** (SQL Injection, XSS, negatif fiyat/bakiye gönderme, yetki yükseltme vb.) ve **izlenebilirlik** (hangi gereksinim hangi testle doğrulandı?) genellikle unutulur.

### Kullanıcının Ana Motivasyonu
* **Hız:** Saatler sürecek test senaryosu çıkarma ve Playwright kodu yazma işini **birkaç saniyeye** indirmek.
* **Sıfır Kör Nokta:** Yalnızca pozitif iş akışını değil, akla gelmeyebilecek **negatif güvenlik & istismar testlerini** de otomatik almak.
* **Kanıtlanabilir Kalite:** Yöneticiye/denetçiye her iş kuralının test edildiğini gösteren **Gereksinim İzlenebilirlik Matrisi (RTM)** sunmak.

---

## 3. Teknik Mimari ve Arka Planda Nasıl Çalışır?

Bu modül ön yüzde **`frontend/app/PrdIntelligenceCard.tsx`**, arka yüzde ise **`backend/app/services/prd_agent.py`** (`POST /api/v1/prd/analyze`) servisi üzerinden çalışır.

```
[Kullanıcı PRD Metni / Hazır Şablon]
               │
               ▼
    analyze_prd_and_generate_tests()
       ├── GEMINI_API_KEY tanımlıysa ──► Google Gemini LLM Semantik Analiz
       └── Anahtar yoksa / hata olursa ──► TestSprite Deterministik Heuristic Motoru (Kesintisiz Fallback)
               │
               ▼
    [1] Kullanıcı Rolleri + Fonksiyonel Senaryolar (POSITIVE)
    [2] Negatif Güvenlik & İstismar Senaryoları (NEGATIVE_SECURITY)
    [3] Gereksinim İzlenebilirlik Matrisi (RTM) & Kapsam Yüzdesi
    [4] Çalıştırılabilir Playwright (.spec.ts) Test Dosyası
```

### Çift Katmanlı Güvenilir Motor (LLM + Deterministik Fallback)
* **Birincil Katman (LLM):** Sistem ortamında `GEMINI_API_KEY` tanımlı olduğunda Google Gemini modeli ile metni anlamsal olarak ayrıştırır.
* **Yedek Katman (Zero-Downtime Heuristic Engine):** Harici API anahtarı bulunmasa veya ağ kesintisi yaşansa bile modül asla çökmez; yerleşik TestSprite semantik kural motoru devreye girerek aşağıdaki 5 kritik alanı otomatik tanır:
  1. **Kimlik Doğrulama (Auth/Login):** Giriş akışı + *SQLi & Brute-Force Rate Limit* testi (`' OR '1'='1' --`)
  2. **E-Ticaret / Sepet / Ödeme:** Sipariş tamamlama + *Negatif Miktar / Fiyat Manipülasyonu & IDOR* testi
  3. **Arama & Filtreleme:** Dinamik arama + *Reflected XSS & ReDoS* testi (`<script>alert("XSS")</script>`)
  4. **Profil & Hesap Ayarları:** Tercih güncelleme + *Mass Assignment (`"isAdmin": true`) & CSRF* testi
  5. **Finans / Bankacılık (BDDK):** Para transferi (FAST/Havale/IBAN) + *Negatif Tutar / Çift Harcama & MFA Atlama* testi

*(Metin bu alanların dışındaysa genel satır ayrıştırma ile yine fonksiyonel + XSS/input sanitization sınır testleri üretir.)*

---

## 4. Arayüz Kullanımı ve 4 Çıktı Sekmesi

Kullanıcı sisteme ister **kendi metnini** yazar ister üstteki **4 hazır sektör şablonundan** birini seçer:
* `🏦 FinTek / FAST & Para Transferi`
* `🛒 E-Ticaret Sepet & PCI-DSS Ödeme`
* `🔐 SaaS Kullanıcı Girişi & Oturum`
* `🔍 Dinamik Arama & Çoklu Filtre`

**`🚀 Playwright & Güvenlik Matrisini Üret`** butonuna basıldığında ekranda şu **4 sekme** oluşur:

| Sekme | İçerik | Kime Hitap Eder? |
|---|---|---|
| **1. Senaryolar & Güvenlik Sınırları** | Rolleri, adım adım yürütme adımlarını, beklenen sonuçları, uç durumları (Edge Cases) ve saldırı payload'larını gösterir. `Tümü` / `Fonksiyonel` / `Negatif Güvenlik` olarak filtrelenebilir. | QA Mühendisi, Güvenlik Uzmanı |
| **2. Gereksinim İzlenebilirlik Matrisi (RTM)** | Her `REQ-01`, `REQ-02` gereksinimini pozitif test + güvenlik testi + risk seviyesi (`HIGH`/`MEDIUM`) ve `COVERED` durumuyla eşleştirir. | Ürün Yöneticisi (PM), Denetçi |
| **3. Playwright `.spec.ts` Kodu** | Doğrudan `tests/e2e/testsprite_prd_matrix.spec.ts` olarak indirilebilen veya tek tıkla kopyalanabilen çalıştırılabilir TypeScript E2E + Güvenlik test kodu. | Yazılımcı, Test Otomasyoncu |
| **4. Cursor / Claude Code Prompt'u** | Üretilen senaryoları ve riskleri içeren, geliştiricinin kendi AI IDE'sine (Cursor vb.) yapıştırıp mevcut proje seçicilerine göre özelleştirebileceği hazır mühendislik komutu. | Yazılımcı |

---

## 5. Canlı Demoda Anlatım Akışı (2 Dakikalık Sunum Metni)

Arkadaşın sunum sırasında şu sırayı takip edebilir:

1. **Giriş (Problem Tanımı):**  
   *"Hocam, normalde bir yazılım ekibinde Ürün Yöneticisi bir özellik ister, QA ekibi bunları tek tek test senaryosuna ve koda dökerken çok vakit kaybeder; güvenlik açıkları da genelde sonradan akla gelir. Biz bunu çözmek için PRD Zekası modülünü geliştirdik."*
2. **Canlı Girdi (Demo Tıklaması):**  
   *Hazır şablonlardan **`🛒 E-Ticaret Sepet & PCI-DSS Ödeme`** (veya kendi yazdığınız 2 cümlelik bir senaryo) seçilir ve **`Playwright & Güvenlik Matrisini Üret`** butonuna basılır.*
3. **Senaryo ve Güvenlik Farkını Gösterme:**  
   *"Bakın sistem sadece 'sepete ürün ekle ve öde' (Happy Path) testini yazmadı; hemen altına 'saldırgan sepet API'sine negatif adet veya 0.01 fiyat gönderirse sunucu HTTP 400 ile reddediyor mu?' diye negatif güvenlik testini de otomatik ekledi."*
4. **RTM ve Hazır Kod Çıktısı:**  
   *"Burada RTM tablosuyla her gereksinimin %100 kapsandığını belgeliyoruz. Sağdaki sekmeden ise bu testlerin tamamının çalıştırılabilir Playwright `.spec.ts` kodunu tek tıkla indirip CI/CD sürecimize dahil edebiliyoruz. İstersek Cursor veya Claude Code için hazır mühendislik prompt'unu da alabiliyoruz."*

---

## 6. Sunumda Gelebilecek Muhtemel Sorular & Hazır Cevaplar

* **Soru 1: "Üretilen kod hedef sitenin gerçek buton ID'lerini bilmeden nasıl çalışıyor?"**  
  **Cevap:** *"Üretilen kod ilk aşamada semantik lokatörler (`button`, `input:visible`, metin eşleştirme) ile çalışan standart bir taslak test paketi (`testsprite_prd_matrix.spec.ts`) oluşturur. Eğer sitede seçici değişikliği veya kırılma olursa, platformumuzdaki diğer modül olan **Auto-Heal** veya burada üretilen **Cursor/Claude Code Prompt'u** devreye girerek testi hedef DOM'a uyarlar."*

* **Soru 2: "Harici yapay zeka API kotası biterse veya internet yoksa bu modül durur mu?"**  
  **Cevap:** *"Hayır. Sistem çift katmanlıdır: `GEMINI_API_KEY` varsa LLM ile analiz yapar; anahtar yoksa veya API erişilemezse anında yerleşik deterministik **TestSprite Heuristic Motoru** devreye girer ve sıfır kesintiyle senaryo, RTM ve Playwright kodu üretmeye devam eder."*

* **Soru 3: "Bu modülü neden tarama yapmadan da ana sayfada kullanabiliyoruz?"**  
  **Cevap:** *"Çünkü buna 'Shift-Left Testing' (Testi Sola Kaydırma) denir. Henüz site canlıya çıkmadan, sadece fikir ve PRD aşamasındayken bile test altyapısını ve güvenlik sınırlarını önceden kurabilmek için doğrudan ana sayfaya ve tarama sonrası kokpit üst barına yerleştirdik."*
