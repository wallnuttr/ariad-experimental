export const BRAND_NAME = 'Ariad Experimental';
export const BRAND_SUBTITLE = 'Akıllı Plaka & Kesim Verimlilik Kokpiti';

export const CUSTOMER_PALETTE = [
  { fill: '#E4EEF6', stroke: '#3B6E9C', text: '#1D4161', dot: '#3B6E9C' },
  { fill: '#F5EBDD', stroke: '#B0742F', text: '#6A4215', dot: '#B0742F' },
  { fill: '#E4F0EA', stroke: '#2F6F54', text: '#184431', dot: '#2F6F54' },
  { fill: '#EFE7F1', stroke: '#7A5680', text: '#4B3150', dot: '#7A5680' },
  { fill: '#F3E8E4', stroke: '#B4533C', text: '#6D2C1D', dot: '#B4533C' },
];

export const MATERIALS = [
  {
    id: 'mdflam-18',
    name: '18 mm MDFLAM',
    category: 'Mobilya & Panel Ebatlama',
    finish: 'Atlantik Çam / Mat Beyaz',
    kerfCm: 0.35,
    trimCm: 1.0,
    grainLockDefault: true,
    scrapValuePerM2: 0,
    co2KgPerM2: 12.6,
    minRemnantCm: 40,
    defaultLot: 'LOT-2026-A1',
    plateSizes: [
      { id: 'mdf-210x280', label: '210 × 280 cm (Standart)', widthCm: 210, heightCm: 280, priceTl: 2750 },
      { id: 'mdf-183x244', label: '183 × 244 cm (Orta)', widthCm: 183, heightCm: 244, priceTl: 2050 },
      { id: 'mdf-122x244', label: '122 × 244 cm (Kompakt)', widthCm: 122, heightCm: 244, priceTl: 1420 },
    ],
    defaultPlateId: 'mdf-210x280',
  },
  {
    id: 'acp-4',
    name: '4 mm Alüminyum Kompozit',
    category: 'Cephe & Tabela Ebatlama',
    finish: 'Antrasit Gri (RAL 7016)',
    kerfCm: 0.3,
    trimCm: 1.0,
    grainLockDefault: true,
    scrapValuePerM2: 45,
    co2KgPerM2: 24.0,
    minRemnantCm: 40,
    defaultLot: 'LOT-ACP-7016',
    plateSizes: [
      { id: 'acp-125x320', label: '125 × 320 cm (Standart)', widthCm: 125, heightCm: 320, priceTl: 2480 },
      { id: 'acp-125x250', label: '125 × 250 cm (Kısa)', widthCm: 125, heightCm: 250, priceTl: 1960 },
      { id: 'acp-150x320', label: '150 × 320 cm (Geniş)', widthCm: 150, heightCm: 320, priceTl: 2980 },
    ],
    defaultPlateId: 'acp-125x320',
  },
  {
    id: 'dkp-15',
    name: '1,5 mm DKP Sac (Giyotin)',
    category: 'Metal Pano & Kabin Giyotin Makas',
    finish: 'DC01 Soğuk Haddelenmiş Sac',
    kerfCm: 0.05,
    trimCm: 0.5,
    grainLockDefault: false,
    scrapValuePerM2: 210,
    co2KgPerM2: 24.8,
    minRemnantCm: 35,
    defaultLot: 'LOT-SAC-401',
    plateSizes: [
      { id: 'dkp-125x250', label: '125 × 250 cm (Standart)', widthCm: 125, heightCm: 250, priceTl: 1780 },
      { id: 'dkp-100x200', label: '100 × 200 cm (Küçük)', widthCm: 100, heightCm: 200, priceTl: 1160 },
      { id: 'dkp-150x300', label: '150 × 300 cm (Büyük)', widthCm: 150, heightCm: 300, priceTl: 2620 },
    ],
    defaultPlateId: 'dkp-125x250',
  },
];

export const INITIAL_REMNANTS = [
  { id: 'ART-101', materialId: 'mdflam-18', label: 'Raf A-04 · 18 mm MDFLAM', batchLot: 'LOT-2026-A1', widthCm: 118, heightCm: 162, daysInShelf: 12, sourceJob: 'Sipariş #412' },
  { id: 'ART-102', materialId: 'mdflam-18', label: 'Raf A-09 · 18 mm MDFLAM', batchLot: 'LOT-2026-A1', widthCm: 96, heightCm: 145, daysInShelf: 19, sourceJob: 'Sipariş #398' },
  { id: 'ART-103', materialId: 'mdflam-18', label: 'Raf B-02 · 18 mm MDFLAM', batchLot: 'LOT-2026-A1', widthCm: 84, heightCm: 112, daysInShelf: 26, sourceJob: 'Sipariş #381' },
  { id: 'ART-104', materialId: 'mdflam-18', label: 'Raf B-04 · 18 mm MDFLAM', batchLot: 'LOT-2026-A1', widthCm: 50, heightCm: 60, daysInShelf: 6, sourceJob: 'Sipariş #419' },
  { id: 'ART-105', materialId: 'mdflam-18', label: 'Raf B-05 · 18 mm MDFLAM', batchLot: 'LOT-2025-ESKI', widthCm: 60, heightCm: 70, daysInShelf: 36, sourceJob: 'Sipariş #364' },
  { id: 'ART-106', materialId: 'mdflam-18', label: 'Raf B-06 · 18 mm MDFLAM', batchLot: 'LOT-2026-A1', widthCm: 70, heightCm: 80, daysInShelf: 22, sourceJob: 'Sipariş #395' },
  { id: 'ART-201', materialId: 'acp-4', label: 'Raf C-01 · 4 mm Kompozit', batchLot: 'LOT-ACP-7016', widthCm: 82, heightCm: 148, daysInShelf: 9, sourceJob: 'Cephe #118' },
  { id: 'ART-202', materialId: 'acp-4', label: 'Raf C-05 · 4 mm Kompozit', batchLot: 'LOT-ACP-7016', widthCm: 64, heightCm: 124, daysInShelf: 21, sourceJob: 'Tabela #104' },
  { id: 'ART-301', materialId: 'dkp-15', label: 'Raf M-03 · 1,5 mm DKP Sac', batchLot: 'LOT-SAC-401', widthCm: 76, heightCm: 120, daysInShelf: 7, sourceJob: 'Pano #221' },
  { id: 'ART-302', materialId: 'dkp-15', label: 'Raf M-08 · 1,5 mm DKP Sac', batchLot: 'LOT-SAC-401', widthCm: 65, heightCm: 110, daysInShelf: 16, sourceJob: 'Kabin #209' },
];

export const DEMO_SCENARIOS = [
  {
    id: 'inegol-mobilya',
    title: 'İnegöl 3 Müşterili MDFLAM Havuzu',
    shortLabel: '1 · MDFLAM Havuz',
    description:
      'Üç farklı atölye siparişinin tek plaka havuzunda birleştirilmesi, dijital artık rafının yakılması ve 1 cm esnetmeyle 1 tam plaka daha kurtarılması.',
    materialId: 'mdflam-18',
    plateId: 'mdf-210x280',
    sampleWhatsapp:
      'Usta selam, Demir Ofis için 18lik MDFLAMdan 3 tane 64x118 kitaplık yan dikme ve 4 tane 46x82 raf ekleyelim, desen yönü kilitli olsun.',
    parts: [
      { id: 'p-1', customer: 'Yılmaz Mutfak', name: 'Dolap Yan Dikme', widthCm: 68, heightCm: 192, qty: 3, grainLock: true },
      { id: 'p-2', customer: 'Yılmaz Mutfak', name: 'Üst Dolap Kapak', widthCm: 54, heightCm: 82, qty: 4, grainLock: true },
      { id: 'p-3', customer: 'Kaya Konut', name: 'Gardırop Yan Panel', widthCm: 70.5, heightCm: 198, qty: 3, grainLock: true },
      { id: 'p-4', customer: 'Kaya Konut', name: 'İç Bölme Raf', widthCm: 56, heightCm: 76, qty: 3, grainLock: true },
      { id: 'p-5', customer: 'Demir Ofis', name: 'Dosya Dolabı Yan', widthCm: 52, heightCm: 142, qty: 2, grainLock: true },
      { id: 'p-6', customer: 'Demir Ofis', name: 'Masa Ön Perde', widthCm: 43, heightCm: 118, qty: 2, grainLock: true },
    ],
  },
  {
    id: 'cephe-kompozit',
    title: 'Cephe & Tabela Alüminyum Kompozit',
    shortLabel: '2 · Kompozit',
    description:
      'Antrasit kompozit kasetleme ve mağaza tabela panellerinin desen kilidiyle giyotin optimizasyonu ve ebat yarışı.',
    materialId: 'acp-4',
    plateId: 'acp-125x320',
    sampleWhatsapp:
      'Merkez Plaza cephe ek siparişi: 4 adet 58x142 köşe kaset, 6 adet 42x96 parapet kaplama, yön kilitli.',
    parts: [
      { id: 'a-1', customer: 'Merkez Plaza', name: 'Ana Cephe Kaseti', widthCm: 60, heightCm: 146, qty: 5, grainLock: true },
      { id: 'a-2', customer: 'Merkez Plaza', name: 'Kolon Kaplama', widthCm: 42, heightCm: 142, qty: 4, grainLock: true },
      { id: 'a-3', customer: 'Nord Tabela', name: 'Işıklı Kutu Yüzey', widthCm: 56, heightCm: 118, qty: 4, grainLock: true },
      { id: 'a-4', customer: 'Nord Tabela', name: 'Alın Bandı', widthCm: 34, heightCm: 124, qty: 4, grainLock: true },
    ],
  },
  {
    id: 'pano-dkp-sac',
    title: 'Elektrik Panosu Giyotin DKP Sac',
    shortLabel: '3 · DKP Sac',
    description:
      '1,5 mm DKP sac giyotin makas kesiminde serbest döndürme, 0,5 mm ince kerf ve hurda değerinin net kâra etkisi.',
    materialId: 'dkp-15',
    plateId: 'dkp-125x250',
    sampleWhatsapp:
      'Voltaj Pano için 1,5mm DKP sactan 4 tane 58x112 arka sac ve 6 tane 36x72 kapak keselim, döndürme serbest.',
    parts: [
      { id: 's-1', customer: 'Voltaj Pano', name: 'Pano Arka Plaka', widthCm: 60, heightCm: 118, qty: 5, grainLock: false },
      { id: 's-2', customer: 'Voltaj Pano', name: 'Ön Kapak Sacı', widthCm: 56, heightCm: 108, qty: 4, grainLock: false },
      { id: 's-3', customer: 'Kuzey Otomasyon', name: 'Yan Gövde', widthCm: 42, heightCm: 112, qty: 6, grainLock: false },
      { id: 's-4', customer: 'Kuzey Otomasyon', name: 'Montaj Tabanı', widthCm: 48, heightCm: 68, qty: 5, grainLock: false },
    ],
  },
];

export const IRREGULAR_DEMO_SCENARIOS = [
  {
    id: 'duzensiz-cnc-mdflam',
    mode: 'irregular',
    title: 'Düzensiz CNC Mobilya & L-Köşe Masa (MDFLAM)',
    shortLabel: '1 · MDFLAM',
    description:
      'Yamuk yan panellerin 180° ters kenetlenmesi, L-köşe masaların iç oyuğuna raf yerleşimi ve kemerli/S-dalga CNC parçalarının sıfır çakışmalı çözümü.',
    materialId: 'mdflam-18',
    plateId: 'mdf-210x280',
    sampleWhatsapp:
      'Atölye Kavis için 4 adet 92x138 yamuk yan panel, 2 adet 112x126 L-masa tablası ve 4 adet 48x56 iç raf, CNC kesim.',
    parts: [
      { id: 'ir-1', customer: 'Atölye Kavis', name: 'L-Köşe Masa Tablası', widthCm: 112, heightCm: 126, qty: 2, shapeType: 'l-shape', grainLock: true },
      { id: 'ir-2', customer: 'Atölye Kavis', name: 'Yamuk Merdiven Yanı', widthCm: 92, heightCm: 138, qty: 4, shapeType: 'trapezoid', grainLock: true },
      { id: 'ir-3', customer: 'Nordic Loft', name: 'Kemerli Gardırop Kapağı', widthCm: 64, heightCm: 122, qty: 3, shapeType: 'arch', grainLock: true },
      { id: 'ir-4', customer: 'Nordic Loft', name: 'S-Dalga Dekor Panel', widthCm: 56, heightCm: 118, qty: 3, shapeType: 'wave', grainLock: false },
      { id: 'ir-5', customer: 'Studio Form', name: 'U-Çentikli Kablo Gövde', widthCm: 82, heightCm: 92, qty: 2, shapeType: 'notch', grainLock: false },
      { id: 'ir-6', customer: 'Studio Form', name: 'Oyuk İçi Ara Raf', widthCm: 48, heightCm: 56, qty: 4, shapeType: 'rect', grainLock: false },
    ],
  },
  {
    id: 'duzensiz-kompozit',
    mode: 'irregular',
    title: 'Düzensiz Cephe & Tabela Kompozit',
    shortLabel: '2 · Kompozit',
    description:
      'Eğimli cephe yamuk kasetleri, L-köşe parapetler ve kemerli mağaza alın panellerinin 4 mm alüminyum kompozit üzerinde iç içe yerleştirilmesi.',
    materialId: 'acp-4',
    plateId: 'acp-125x320',
    sampleWhatsapp:
      'Merkez Plaza için 6 adet 68x118 yamuk cephe kaseti, 4 adet 76x104 L-köşe parapet ve 4 adet 48x82 kemerli tabela.',
    parts: [
      { id: 'ia-1', customer: 'Merkez Plaza', name: 'Yamuk Cephe Kaseti', widthCm: 68, heightCm: 118, qty: 6, shapeType: 'trapezoid', grainLock: true },
      { id: 'ia-2', customer: 'Merkez Plaza', name: 'L-Köşe Parapet', widthCm: 76, heightCm: 104, qty: 4, shapeType: 'l-shape', grainLock: true },
      { id: 'ia-3', customer: 'Nord Tabela', name: 'Kemerli Tabela Yüzeyi', widthCm: 48, heightCm: 82, qty: 4, shapeType: 'arch', grainLock: true },
      { id: 'ia-4', customer: 'Nord Tabela', name: 'U-Çentikli Alın Bandı', widthCm: 58, heightCm: 90, qty: 3, shapeType: 'notch', grainLock: true },
      { id: 'ia-5', customer: 'Nord Tabela', name: 'Köşe Kapatma Parçası', widthCm: 36, heightCm: 48, qty: 4, shapeType: 'rect', grainLock: false },
    ],
  },
  {
    id: 'duzensiz-lazer-sac',
    mode: 'irregular',
    title: 'Yamuk & Girintili Lazer DKP Sac',
    shortLabel: '3 · DKP Sac',
    description:
      'Serbest açılı (0°/90°/180°/270°) lazer sac kesiminde yamuk braketlerin, U-çentikli şasi plakalarının ve kemerli flanşların iç içe kenetlenmesi.',
    materialId: 'dkp-15',
    plateId: 'dkp-125x250',
    sampleWhatsapp:
      'Delta Makine lazer sac: 6 adet 64x98 yamuk braket, 3 adet 74x88 U-çentikli şasi ve 6 adet 28x36 destek.',
    parts: [
      { id: 'ls-1', customer: 'Delta Makine', name: 'Yamuk Taşıyıcı Braket', widthCm: 64, heightCm: 98, qty: 6, shapeType: 'trapezoid', grainLock: false },
      { id: 'ls-2', customer: 'Delta Makine', name: 'U-Çentikli Şasi Plaka', widthCm: 74, heightCm: 88, qty: 3, shapeType: 'notch', grainLock: false },
      { id: 'ls-3', customer: 'Eksen Otomasyon', name: 'L-Pano Köşe Sacı', widthCm: 70, heightCm: 84, qty: 4, shapeType: 'l-shape', grainLock: false },
      { id: 'ls-4', customer: 'Eksen Otomasyon', name: 'Kemerli Kontrol Kapağı', widthCm: 46, heightCm: 64, qty: 4, shapeType: 'arch', grainLock: false },
      { id: 'ls-5', customer: 'Eksen Otomasyon', name: 'Boşluk İçi Destek', widthCm: 28, heightCm: 36, qty: 6, shapeType: 'rect', grainLock: false },
    ],
  },
];

export function getMaterialById(id) {
  return MATERIALS.find((m) => m.id === id) || MATERIALS[0];
}

export function getPlateById(material, plateId) {
  return material.plateSizes.find((p) => p.id === plateId) || material.plateSizes[0];
}
