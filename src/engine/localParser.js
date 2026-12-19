/**
 * Sıfır-Hata Yerel Türkçe Sipariş Ayrıştırıcısı (Eachlabs API anahtarı yokken veya ağ kesintisinde yedek).
 * Örnek: "Demir Ofis için 4 tane 72x180 yan dikme, 6 adet 45x60 raf, desen yönü kilitli"
 */
export function parseOrderTextLocally(text, defaultGrainLock = true) {
  const raw = String(text || '').trim();
  if (!raw) return [];

  // Extract customer name if mentioned before "için" / "adına" / ":"
  let detectedCustomer = 'Yeni Sipariş';
  const customerMatch = raw.match(/([A-ZÇĞİÖŞÜa-zçğıöşü0-9&\s]{2,28}?)\s+(?:için|icin|adına|adina|siparişi|siparisi)/i);
  if (customerMatch) {
    detectedCustomer = customerMatch[1]
      .replace(/^(usta|selam|merhaba|abi)[,\s]*/i, '')
      .trim();
  }

  const lower = raw.toLowerCase();
  let globalGrain = defaultGrainLock;
  if (lower.includes('döndürme serbest') || lower.includes('dondurme serbest') || lower.includes('desensiz') || lower.includes('yönsüz')) {
    globalGrain = false;
  } else if (lower.includes('desen yönü') || lower.includes('desen yonu') || lower.includes('yön kilit') || lower.includes('su yolu')) {
    globalGrain = true;
  }

  // Split by comma, semicolon, newline, or " ve "
  const segments = raw.split(/[,;\n]+|\s+ve\s+/i);
  const parsedParts = [];

  for (const seg of segments) {
    const clean = seg.trim();
    if (!clean) continue;

    // Match dimension patterns like "72x180", "72 x 180", "72*180", "72'e 180", "72,5x140"
    const dimMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*(?:x|\*|×|'e|'a|e|a)\s*(\d+(?:[.,]\d+)?)(?:\s*(cm|mm))?/i);
    if (!dimMatch) continue;

    let w = parseFloat(dimMatch[1].replace(',', '.'));
    let h = parseFloat(dimMatch[2].replace(',', '.'));
    const unit = (dimMatch[3] || '').toLowerCase();
    if (unit === 'mm' || (w > 350 && h > 350)) {
      w = +(w / 10).toFixed(1);
      h = +(h / 10).toFixed(1);
    }

    // Extract quantity: "4 tane", "6 adet", "x3", or leading number before dimensions
    let qty = 1;
    const qtyMatch = clean.match(/(\d+)\s*(?:tane|adet|ad\.?|parça|parca)/i);
    if (qtyMatch) {
      qty = Math.max(1, parseInt(qtyMatch[1], 10));
    } else {
      const beforeDim = clean.slice(0, dimMatch.index).trim();
      const trailingNum = beforeDim.match(/(\d+)\s*$/);
      if (trailingNum && parseInt(trailingNum[1], 10) <= 50) {
        qty = Math.max(1, parseInt(trailingNum[1], 10));
      }
    }

    // Extract part label from text after dimensions
    const afterDim = clean
      .slice(dimMatch.index + dimMatch[0].length)
      .replace(/\b(ekleyelim|ekle|keselim|kes|olsun|desen.*|döndürme.*|dondurme.*|yön.*)\b/gi, '')
      .replace(/^[\s\-–:,.]+|[\s\-–:,.]+$/g, '')
      .trim();

    const name = afterDim.length >= 2 ? afterDim.charAt(0).toUpperCase() + afterDim.slice(1) : `Parça ${parsedParts.length + 1}`;

    parsedParts.push({
      id: `ai-${Date.now()}-${parsedParts.length + 1}`,
      customer: detectedCustomer || 'Yeni Sipariş',
      name,
      widthCm: w,
      heightCm: h,
      qty,
      grainLock: globalGrain,
    });
  }

  return parsedParts;
}
