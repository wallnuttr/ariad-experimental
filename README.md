# Ariad Experimental — Akıllı Plaka & Kesim Verimlilik Kokpiti

**HackVenture 2026 (YTÜ · TOBB İGGK)** — Takım **Ariad** (`ARIAD`)

Ariad Experimental; mobilya (18 mm MDFLAM), cephe/tabela (4 mm Alüminyum Kompozit) ve metal pano (1,5 mm DKP Giyotin Sac) atölyelerinde hammadde firesini ve kesim hatalarını ortadan kaldıran, **%100 deterministik 2D Giyotin (BSP) kesim motoru** ile **Eachlabs AI çok modlu sipariş yakalayıcısını** birleştiren tarayıcı tabanlı sanayi verimlilik kokpitidir.

## Çözdüğü Problem ve Farklılaşma
* **Offline tek-PC yazılımların (OptiCut / MaxCut) kör noktalarını aşar:**
  1. **Çoklu Müşteri Havuzlama & Adil Maliyet Bölüştürme:** Aynı malzemeden gelen birden fazla müşteri siparişini tek plaka havuzunda renk kodlu birleştirir ve tasarrufu alan payına göre şeffaf bölüştürür.
  2. **Akıllı Satın Alma (Plaka Ebat Yarıştırıcısı):** Piyasadaki tüm standart plaka ebatlarını paralel yarıştırıp en düşük net maliyetli satın alma ebadını önerir.
  3. **Best-Fit Dijital Artık Rafı & Dinamik Depo Kapasitesi:** Kesim planından kalan temiz artıkları operatör ölçü doğrulamasıyla QR kodlu rafa kaydeder; `45×53 cm` gibi küçük siparişlerde `50×60` (`ART-104`) gibi en sıkı artığı seçer. Depo doluluğu `%70` (*Eritme*) ve `%85` (*Kritik*) eşiklerini aştığında otomatik depo eritme ve minimum artık eşiği büyütme devreye girer.
  4. **Atölye Korumaları & Parça QR İzlenebilirliği:** Her kesilen parçada benzersiz QR kodu, istif paleti, kullanım zamanı, yüzey tipine göre etiketleme (*Termal QR* / *Arka Köşe Lazer QR*), parti (lot) renk tonu koruması (`Dış` / `İç`), FIFO 30+ gün yaşlı stok eritme, yatay istif elleçleme maliyeti, küçük parça mikro-köprüleri, hasarlı parçayı tek tıkla artıktan yeniden kesme ve 6-katmanlı CAM DXF dışa aktarımı.
  5. **Proaktif "2 cm Kuralı" & En Az Plaka / Temiz Artık Modu:** Son plakada 1–2 parça yüzünden yeni tam plaka açılıyorsa `<=3 cm` esnetmeyle 1 tam plaka kurtarma fırsatını yakalar; ayrıca *En Az Plaka* ile *Temiz Artık Korumalı* plan arasında tek tıkla karşılaştırma sunar.
  6. **Usta Modu (Adım Adım Giyotin Rehberi & QR Ayıklama):** Kesim adımlarını (`1..N`) canlı animasyonlu bıçak hattı, sesli okuma (TTS), WhatsApp kesim emri ve plaka bazlı QR parça ayıklama listesiyle operatöre sunar.
  7. **Scope 3 Gömülü Karbon & Teklif Raporu:** Kurtarılan her plakanın net TL kârını, istif elleçleme maliyetini, önlenen `kg CO2` emisyonunu ve yazdırılabilir 1 sayfalık teklif/verimlilik PDF raporunu üretir.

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

> **Windows 11 Smart App Control (Uygulama Denetimi) Alternatifi:** Rollup native `.node` eklentisi engelleniyorsa `npm run dev:safe` (veya tek tıkla `start-local.bat`) saf JavaScript yerel önizleme sunucusunu `http://localhost:5173` üzerinde otomatik başlatır. Ayrıntılı teknik devir teslim notları için `HANDOFF.md` dosyasına bakın.

## Otomatik Testler

```bash
npm test
```
Deterministik 2D Giyotin motoru üzerinde üst üste binme (overlap), plaka dışına taşma, kerf aralığı, desen yönü kilidi, Best-Fit raf tüketimi (`ART-104`), dinamik depo doluluk politikası, lot koruması, mikro-köprü, doğrulanmış artık kaydı, 6-katmanlı CAM DXF, 2 cm kuralı ve API proxy testlerini (11/11) doğrular.
