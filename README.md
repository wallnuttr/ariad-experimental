# Ariad Experimental — Akıllı Plaka & Kesim Verimlilik Kokpiti

**HackVenture 2026 (YTÜ · TOBB İGGK)** — Takım **Ariad** (`ARIAD`)

Ariad Experimental; mobilya (18 mm MDFLAM), cephe/tabela (4 mm Alüminyum Kompozit) ve metal pano (1,5 mm DKP Giyotin Sac) atölyelerinde hammadde firesini ve kesim hatalarını ortadan kaldıran, **%100 deterministik 2D Giyotin (BSP) kesim motoru** ile **Eachlabs AI çok modlu sipariş yakalayıcısını** birleştiren tarayıcı tabanlı sanayi verimlilik kokpitidir.

## Çözdüğü Problem ve Farklılaşma
* **Offline tek-PC yazılımların (OptiCut / MaxCut) kör noktalarını aşar:**
  1. **Çoklu Müşteri Havuzlama & Adil Maliyet Bölüştürme:** Aynı malzemeden gelen birden fazla müşteri siparişini tek plaka havuzunda renk kodlu birleştirir ve tasarrufu alan payına göre şeffaf bölüştürür.
  2. **Akıllı Satın Alma (Plaka Ebat Yarıştırıcısı):** Piyasadaki tüm standart plaka ebatlarını paralel yarıştırıp en düşük net maliyetli satın alma ebadını önerir.
  3. **Sıfır-Ölçüm Dijital Artık Rafı ("Önce Rafı Yak!"):** Kesim planından kalan `>=40x40 cm` temiz artıkları otomatik hesaplar, QR kodlu raf etiketi üretir ve sonraki siparişte sıfır plaka açmadan önce rafı tarar.
  4. **Proaktif "2 cm Kuralı" Tasarım Uyarıcısı:** Son plakada 1–2 parça yüzünden yeni tam plaka açılıyorsa, ilgili parçada `<=3 cm` esnetmeyle 1 tam plaka kurtarma fırsatını tespit eder ve tek tıkla uygular.
  5. **Usta Modu (Adım Adım İnteraktif Giyotin Rehberi):** Kesim ağacından çıkan uçtan uca düz kesim adımlarını (`1..N`) canlı animasyonlu bıçak hattı, sesli okuma (TTS) ve WhatsApp kesim emriyle operatöre sunar.
  6. **Scope 3 Gömülü Karbon & Teklif Raporu:** Kurtarılan her plakanın net TL kârını, önlenen `kg CO2` emisyonunu ve yazdırılabilir 1 sayfalık teklif/verimlilik PDF raporunu üretir.

## Kullanılan Eachlabs AI Modelleri (`https://api.eachlabs.ai`)
Yapay zekâ asla matematiksel yerleşim veya maliyet hesabına karıştırılmaz (sıfır halüsinasyon). Eachlabs yalnızca yapılandırılmamış gerçek atölye girdileri ve görselleştirme için güvenli sunucu proxy'si (`server.mjs` + `.env`) üzerinden kullanılır:
* **`google/gemini-2.5-flash` (Eachlabs LLM Router & Vision):** Dağınık Türkçe WhatsApp sipariş mesajlarını ve el yazısı sipariş fişi fotoğraflarını yapılandırılmış JSON kesim listesine çevirir.
* **`deepgram-nova-3-speech-to-text-pro`:** Eller serbest atölye Türkçe sesli sipariş kaydı.
* **`xai-grok-tts-text-to-speech`:** Usta Modu adım adım sesli kesim talimatı.
* **`flux-2-flash`:** Teklif PDF kapağı için 1 saniyede fotogerçekçi ürün/malzeme konsept önizlemesi.
*(Not: API anahtarı bulunmadığında veya ağ kesildiğinde yerel Türkçe ayrıştırıcı, tarayıcı Speech/TTS ve teknik SVG şema yedeği otomatik devreye girer.)*

## Kullanılan Açık Kaynak Kütüphaneler ve Araçlar
* **Runtime & Build:** Node.js LTS, Vite 6, React 19, Tailwind CSS v4
* **UI & Yardımcılar:** `lucide-react` (ikonlar), `qrcode` (yazdırılabilir raf QR etiketleri)
* **Backend:** Harici bağımlılıksız saf Node.js `http` / `fetch` güvenli proxy sunucusu (`server.mjs`)
* **Algoritma:** Sıfırdan yazılmış deterministik 2D Giyotin (Binary Space Partitioning) çoklu strateji kesim motoru + teorik alt sınır (lower bound) doğrulaması (`src/engine/guillotine.js`, `src/engine/advisor.js`)

## Kurulum ve Ekip İçi Çalışma (Arkadaşınız İçin 3 Adım)

```bash
# 1. Repoyu klonlayın ve klasöre girin
git clone https://github.com/wallnuttr/ariad-experimental.git
cd ariad-experimental

# 2. Bağımlılıkları yükleyin (Node.js 20+ gerekir)
npm install

# 3. API anahtarını yerel .env dosyanıza ekleyin (.env asla GitHub'a yüklenmez!)
copy .env.example .env
# Test için ücretsiz GEMINI_API_KEY (gemini-3.5-flash-lite) veya yarışma için EACHLABS_API_KEY ekleyin.
# (Hiç anahtar girmeden de yerel ayrıştırıcı + tüm 2D Giyotin motoru eksiksiz çalışır.)

# 4. Derleyin ve başlatın
npm run build
npm start
# -> http://localhost:3001
```

> **Windows PowerShell Notu:** Sisteminizde `npm.ps1` script politikası kapalıysa `npm` yerine `npm.cmd install`, `npm.cmd run build`, `npm.cmd test` kullanın.

### Ekipçe Çakışmasız Git Akışı
```bash
# Yeni değişiklik yapmadan önce her zaman güncel kodu çekin:
git pull origin main

# Kendi özelliğiniz için dal (branch) açıp çalışın:
git checkout -b feat/yeni-ozellik
git add .
git commit -m "feat: aciklama"
git push -u origin feat/yeni-ozellik
```

Geliştirme modunda (sıcak yenileme):
```bash
# Terminal 1 (Eachlabs API proxy)
npm start
# Terminal 2 (Vite dev server)
npm run dev
# -> http://localhost:5173
```

## Otomatik Testler

```bash
npm test
```
Deterministik 2D Giyotin motoru üzerinde üst üste binme (overlap), plaka dışına taşma, kerf aralığı, desen yönü kilidi, artık rafı tüketimi, 2 cm kuralı ve API proxy testlerini doğrular.
