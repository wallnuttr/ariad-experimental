# Ariad Experimental — Model / Geliştirici Devir Teslim Dokümanı (`HANDOFF.md`)

Bu doküman, projeyi başka bir yapay zeka modelinin veya geliştiricinin sıfır bağlam kaybıyla anında devralabilmesi için hazırlanmıştır.

---

## 1. Depo & Branch Durumu
- **Repo:** `https://github.com/wallnuttr/ariad-experimental`
- **Aktif Özellik Branch'i:** `feat/shop-floor-safeguards` *(tüm yeni geliştirmeler bu branch üzerinden yürütülür)*
- **Ana Branch (`main`):** İlk temiz sürüm olan `7a3a380` noktasında tutulmaktadır.
- **Tasarım Dili:** Sakin, yüksek kontrastlı İsviçre-minimalist açık tema (`#F7F6F2` tuval, `#FFFFFF` kartlar, `#141517` metin, `#1E6B4C` tasarruf/artık yeşili, `#B8501A` vurgu turuncusu). Mevcut sade görsel hiyerarşiyi bozmadan ilerleyin.

---

## 2. Mimari Özet & Dosya Haritası

### Çekirdek Motor (`src/engine/`)
- **`guillotine.js`** — Deterministik 2D Giyotin (BSP) kesim motoru:
  - Çoklu müşteri havuzlama (`enablePooling`) ve önce dijital artık rafı yakma (`enableRemnants`).
  - **Best-Fit Raf Eşleştirme:** `45×53 cm` parça için `50×60` (`ART-104`), `60×70` (`ART-105`), `70×80` (`ART-106`) arasından en sıkı olan `ART-104` raf artığını seçer.
  - **Mod Karşılaştırması (`optimizationMode`):** `'min-plates'` (*En Az Plaka*) vs `'clean-remnant'` (*Temiz Artık Korumalı* — `comparisonPlans` döner).
  - **Lot / Parti Renk Tonu Koruması:** `surfaceGrade === 'visible'` (Dış Yüzey) parçalarda sadece `preferredLot === bin.batchLot` eşleşmesine izin verir; `internal` (İç İskelet) parçalar yaşlı partileri (`LOT-2025-ESKI`) güvenle eritebilir.
  - **FIFO Yaşlandırma & Yatay İstif Maliyeti:** `daysInShelf >= 30` artıklara eritme önceliği; `stackDepth > 1` yatay istiflere `+18 TL/plaka` elleçleme maliyeti ve skor cezası.
  - **Mikro-Köprü (Holding Tabs) & İçten-Dışa Kesim Sırası:** `area < 1600 cm²` veya `minSide < 28 cm` küçük parçalarda `needsMicroTab` ve `microTabPoints`; parçalar küçükten büyüğe `cutOrder` sırasıyla sıralanır.
  - **Acil Proje Tamamlanma Sırası:** `projectCompletionTimeline` her müşterinin hangi plakada %100 tamamlanıp hangi palete (`stagingArea`) gideceğini hesaplar.
  - **Parça QR İzlenebilirliği:** Her kesilen parça için benzersiz `qrCodeId` (`PRC-...`), `stagingArea`, `dueDate`, `nextOperation` ve yüzeye zarar vermeyen `labelingMode` (*Termal Yapışkanlı QR* vs *Arka Köşe Lazer QR*).
- **`warehousePolicy.js`** — Şirket depo kapasitesi ve doluluk bazlı dinamik politika:
  - Varsayılan limitler: `maxRemnantCount: 16`, `maxRemnantAreaM2: 18`, `drainThresholdPct: 70`, `criticalThresholdPct: 85`, `remnantTrimBufferCm: 0.3` (`3 mm` artık kenar sıfırlama payı).
  - Rejimler: `NORMAL` (`<%70`), `DRAIN` (`%70–84`), `CRITICAL` (`>=%85` → `forceDrainRemnants: true` ve `effectiveMinRemnantCm` büyütülerek yeni küçük artık üretimi frenlenir).
- **`remnants.js`** — `localStorage` artık rafı kalıcılığı, çift-kayıt koruması (`savedPlanSignatures`) ve operatör ölçü doğrulama desteği (`verifiedOverrides`: gerçek ölçü, `rackSlot`, `discardAsScrap`).
- **`advisor.js`** — 3 standart plaka ebadı paralel yarışı (`runPlateSizeComparison`) ve proaktif **2 cm Kuralı** tasarım esnekliği önericisi (`findDesignFlexibilityOpportunity`).
- **`dxfExport.js`** — Tarayıcıda sıfır bağımlılıkla 6-katmanlı mm ölçekli CAM DXF dışa aktarıcı (`01_SHEET_BOUNDARY`, `02_INNER_FEATURES_FIRST`, `03_PART_CUTS`, `04_REMNANT_GUILLOTINE_CUT_LAST`, `05_LASER_ETCH_QR_BACKSIDE`, `06_MICRO_HOLDING_TABS`).
- **`localParser.js`** — Türkçe WhatsApp sipariş ayrıştırıcısı (API anahtarı olmasa bile çevrimdışı çalışır).

### Arayüz Bileşenleri (`src/components/`)
- **`QrModal.jsx`** — Tek birleşik yazdırılabilir QR etiketi modalı (hem raf artıkları hem kesilen parçalar için; Depo/İstif, Planlı Kullanım, Etiketleme Modu, *Ayıklandı* işaretleme ve *Hasarlı → Yeniden Kes* aksiyonlarını içerir).
- **`CuttingView.jsx`** — Plaka ızgarası, `En Az Plaka` / `Temiz Artık` geçişi, sevkiyat tamamlanma şeridi, `DXF` indir, **Operatör Artık Ölçü Doğrulama Modalı** ve parça tıklayınca açılan `QrModal`.
- **`OperatorView.jsx`** — Adım adım giyotin kesim oynatıcı, TTS sesli okuma, WhatsApp kesim emri kopyalama ve **Plaka Bazlı QR Parça Ayıklama Listesi**.
- **`RemnantShelfView.jsx`** — Depo doluluk çubuğu, açılır kapasite eşiği ayarları + `%85+ Dolu Test`, yaşlı (`30+ gün`) artıklar için tek tık **Erit** aksiyonu ve raf QR kartları.
- **`KpiStrip.jsx`** — Net tasarruf, net hurda, kullanılan raf artığı, tıklanabilir **Depo %** doluluk göstergesi ve 4 hazır senaryo seçici.
- **`OrderSidebar.jsx`** — Kesim listesi (her parçada `Dış`/`İç` yüzey seçici + desen kilidi), AI Sipariş (WhatsApp / Foto / Ses) ve Tezgah Ayarları.
- **`SheetSvg.jsx`** — İnteraktif SVG plaka çizimi (mikro-köprü noktaları, ayıklandı `✓` işareti, müşteri vurgulama, parça tıklama).

### Sunucu & Veri
- **`server.mjs`** — Node HTTP API proxy sunucusu (`PORT=3001`, `/api/health`, `/api/ai/parse-order`, `/api/ai/tts`). `.env` dosyasını otomatik okur.
- **`src/data/presets.js`** — 3 malzeme (`mdflam-18`, `acp-4`, `dkp-15`), 10 başlangıç raf artığı (`ART-101..ART-302`) ve 4 demo senaryosu (4. senaryo: Best-Fit `45×53 → 50×60 ART-104`).

---

## 3. Yerel Kurulum ve Çalıştırma

### Gereksinimler
- **Node.js 20+** (Bu makinede `Node.js v26.15.1` ve `Git v2.56.1.2` kuruludur).
- Bağımlılıklar: `npm install` (PowerShell'de execution policy nedeniyle gerekirse `npm.cmd install`).

### `.env` Yapılandırması (Git'e eklenmez)
Proje kökünde `.env` dosyası oluşturabilirsiniz (örnek: `.env.example`):
```env
PORT=3001
# Opsiyonel — boş bırakılırsa yerel Türkçe ayrıştırıcı ve tarayıcı TTS otomatik devreye girer
EACHLABS_API_KEY=
GEMINI_API_KEY=
```

### Çalıştırma Komutları
- **Tek Tık (Windows):** Kök dizindeki `start-local.bat` dosyasını çalıştırın (API `http://localhost:3001` + önce `vite`, Windows App Control engellerse otomatik saf JS `scripts/dev-preview.mjs` → `http://localhost:5173`).
- **Manuel:**
  1. `node server.mjs` → API sunucusu (`http://localhost:3001/api/health`)
  2. `npm.cmd run dev` (Vite) veya `npm.cmd run dev:safe` (`scripts/dev-preview.mjs` — sıfır native binary, `http://localhost:5173`)
- **Birim Testleri:**
  ```powershell
  node --test tests/engine.test.mjs
  ```

> **Windows 11 Smart App Control (WDAC) Notu:**
> Bazı Windows 11 cihazlarında Uygulama Denetimi ilkesi `node_modules/@rollup/rollup-win32-x64-msvc/rollup.win32-x64-msvc.node` native eklentisini engelleyebilir. Bu bir işletim sistemi güvenlik politikasıdır; **asla devre dışı bırakılmaya çalışılmamalıdır**. Bu cihazlarda yerel geliştirme için yerleşik saf JS sunucusu `npm.cmd run dev:safe` (`scripts/dev-preview.mjs`) ve `node server.mjs` kısıtlama olmadan çalışır; üretim `vite build` doğrulaması ise `.github/workflows/ci.yml` üzerinden GitHub Actions Ubuntu runner'ında otomatik çalışır.

---

## 4. Kritik Regresyon Kuralları (Değişiklik Yaparken Dikkat!)
1. **3 mm Kenar Sıfırlama Payı (`remnantTrimBufferCm: 0.3`):** `0.4` veya üstüne çıkarılırsa Senaryo 1'deki `ART-102 (96×145)` iç genişliği `p-5 (52) + kerf (0.35) + p-6 (43) = 95.35 cm` toplamını 1.5 mm ile kaçırır ve 2 cm kuralı testi bozulur.
2. **Lot Dağılımı:** `ART-101/102/103/104` `LOT-2026-A1` olarak kalmalı; yaşlı/farklı parti (`LOT-2025-ESKI`, `36g`) `ART-105 (60×70)` üzerinde tutulmalıdır.
3. **Best-Fit Dengesi:** FIFO yaşlandırma bonusu (`-65000`) `ART-104 (50×60)`'ün Senaryo 4 (`45×53`) seçimini bozmamalıdır.
4. **Her değişiklikten sonra** `node --test tests/engine.test.mjs` komutunu çalıştırın (11/11 test geçmelidir).

---

## 5. Sonraki Adımlar / Açık Fikirler
- QR tarayıcı kamera modu (mobil/tablet kamerasıyla raf QR'ı okutup doğrudan parçayı veya artığı vurgulama).
- Çoklu kullanıcı eşzamanlı atölye senkronizasyonu (localStorage yerine isteğe bağlı PostgreSQL / Supabase veya SQLite arka ucu).
