/**
 * 2D Düzensiz ve Kıvrımlı Parça Yerleştirme Motoru (CNC Router & Lazer Kesim).
 * Referans: klaoli/2D_Irregular_Packing (NFP / BLF + Sürekli Yerel Sıkıştırma / ILSQN yaklaşımı).
 *
 * - Gerçek 2D poligon geometrisi (yamuk, L-parça, kemerli/kıvrımlı, U-çentikli, S-dalga, özel çokgen).
 * - Kesin çakışma + minimum kerf (bıçak/lazer çapı) mesafesi doğrulaması (0 çakışma garantisi).
 * - Çok açılı döndürme (desen kilitliyse 0°/180° kilitlemeli; serbestse 0°/90°/180°/270°).
 * - İçbükey oyuklara ve eğimli kenarlara iç içe kenetlenme (interlocking) + sürekli ince kaydırma.
 * - Klasik dikdörtgen kutu (Bounding-Box) yerleştirme ile birebir tasarruf karşılaştırması.
 * - Kesim sonrası düz giyotin hattıyla ayrılabilen temiz dikdörtgen artıkların QR rafa aktarımı.
 */

import { packGuillotine } from './guillotine.js';
import { evaluateWarehousePolicy, DEFAULT_WAREHOUSE_SETTINGS } from './warehousePolicy.js';

const EPS = 1e-6;

export const SHAPE_CATALOG = [
  { id: 'trapezoid', label: 'Yamuk', shortLabel: 'Yamuk', hint: '180° ters kenetlenir' },
  { id: 'l-shape', label: 'L-Parça', shortLabel: 'L-Köşe', hint: 'İç boşluğa parça sığar' },
  { id: 'arch', label: 'Kemerli / Kıvrımlı', shortLabel: 'Kemerli', hint: 'CNC yay konturu' },
  { id: 'notch', label: 'U-Çentikli', shortLabel: 'Çentikli', hint: 'Oyuğa parça yerleşir' },
  { id: 'wave', label: 'Kıvrımlı S-Dalga', shortLabel: 'S-Dalga', hint: 'Kıvrımlar iç içe geçer' },
  { id: 'rect', label: 'Dikdörtgen', shortLabel: 'Kutu', hint: 'Klasik düz parça' },
];

/**
 * Parametrik 2D kapalı poligon üreticisi (cm cinsinden, (0,0) tabanlı).
 */
export function buildShapePolygon(shapeType = 'rect', widthCm, heightCm, customPoints = null) {
  const w = Math.max(4, Number(widthCm) || 20);
  const h = Math.max(4, Number(heightCm) || 20);

  if (shapeType === 'polygon' && Array.isArray(customPoints) && customPoints.length >= 3) {
    return normalizePolygon(customPoints);
  }

  if (shapeType === 'trapezoid') {
    // Dik açılı yamuk: üst kenar %46 genişlikte; 180° döndürülen ikinci yamuk eğimli kenara tam oturur!
    const topW = +(w * 0.46).toFixed(3);
    return [
      { x: 0, y: 0 },
      { x: topW, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];
  }

  if (shapeType === 'l-shape') {
    // L-şekilli köşe masa / gövde paneli: içbükey geniş boşluk başka parça veya ters L-parça alır
    const armX = +(w * 0.42).toFixed(3);
    const armY = +(h * 0.42).toFixed(3);
    return [
      { x: 0, y: 0 },
      { x: armX, y: 0 },
      { x: armX, y: +(h - armY).toFixed(3) },
      { x: w, y: +(h - armY).toFixed(3) },
      { x: w, y: h },
      { x: 0, y: h },
    ];
  }

  if (shapeType === 'arch') {
    // Üst kısmı yumuşak yarım daire / kemerli kapak ve başlık (12 parçalı gerçek yay poligonu)
    const r = Math.min(w / 2, h * 0.45);
    const cx = w / 2;
    const cy = r;
    const pts = [];
    const steps = 12;
    for (let i = 0; i <= steps; i += 1) {
      const theta = Math.PI + (Math.PI * i) / steps; // PI -> 2*PI (sol kenardan sağ kenara üst yay)
      pts.push({
        x: +(cx + (w / 2) * Math.cos(theta)).toFixed(3),
        y: +(cy + r * Math.sin(theta)).toFixed(3),
      });
    }
    pts.push({ x: w, y: h });
    pts.push({ x: 0, y: h });
    return normalizePolygon(pts);
  }

  if (shapeType === 'notch') {
    // U-çentikli braket / kablo geçitli gövde: orta üst oyuğa küçük parçalar yerleşebilir
    const shoulder = +(w * 0.27).toFixed(3);
    const depth = +(h * 0.46).toFixed(3);
    return [
      { x: 0, y: 0 },
      { x: shoulder, y: 0 },
      { x: shoulder, y: depth },
      { x: +(w - shoulder).toFixed(3), y: depth },
      { x: +(w - shoulder).toFixed(3), y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];
  }

  if (shapeType === 'wave') {
    // Sağ ve sol kenarları birbirine paralel sinüs kıvrımlı dekoratif CNC panel (yan yana kilitlenir!)
    const amp = Math.min(w * 0.22, 14);
    const bodyW = Math.max(w - amp * 2, w * 0.56);
    const steps = 10;
    const rightEdge = [];
    const leftEdge = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const y = +(t * h).toFixed(3);
      const offset = amp + Math.sin(t * Math.PI * 2) * amp;
      rightEdge.push({ x: +(bodyW + offset).toFixed(3), y });
      leftEdge.push({ x: +offset.toFixed(3), y });
    }
    return normalizePolygon([...rightEdge, ...leftEdge.reverse()]);
  }

  // Default rectangle
  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
}

export function getBoundingBox(pts) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    w: +(maxX - minX).toFixed(3),
    h: +(maxY - minY).toFixed(3),
  };
}

export function normalizePolygon(pts) {
  const bb = getBoundingBox(pts);
  return pts.map((p) => ({
    x: +(p.x - bb.minX).toFixed(3),
    y: +(p.y - bb.minY).toFixed(3),
  }));
}

export function rotatePolygon(pts, angleDeg) {
  if (!angleDeg || Math.abs(angleDeg % 360) < EPS) {
    return normalizePolygon(pts);
  }
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const rotated = pts.map((p) => ({
    x: p.x * c - p.y * s,
    y: p.x * s + p.y * c,
  }));
  return normalizePolygon(rotated);
}

export function translatePolygon(pts, dx, dy) {
  return pts.map((p) => ({
    x: +(p.x + dx).toFixed(3),
    y: +(p.y + dy).toFixed(3),
  }));
}

/**
 * Shoelace formülü ile gerçek 2D poligon alanı (cm²).
 */
export function polygonArea(pts) {
  let sum = 0;
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/**
 * Poligon görsel etiketi için görsel merkez (centroid'in içbükey şekillerde parça içinde kalmasını sağlar).
 */
export function getPolygonLabelPoint(pts) {
  const bb = getBoundingBox(pts);
  const cx = (bb.minX + bb.maxX) / 2;
  const cy = (bb.minY + bb.maxY) / 2;
  if (pointInPolygon(cx, cy, pts)) {
    return { x: +cx.toFixed(2), y: +cy.toFixed(2) };
  }
  // İçbükey şekiller (L-parça, U-çentik) için iç kısımdaki en güvenli noktayı tarayarak seç
  const grid = 6;
  let best = { x: cx, y: cy, score: -1 };
  for (let gx = 1; gx < grid; gx += 1) {
    for (let gy = 1; gy < grid; gy += 1) {
      const px = bb.minX + (bb.w * gx) / grid;
      const py = bb.minY + (bb.h * gy) / grid;
      if (!pointInPolygon(px, py, pts)) continue;
      const d = minDistPointToPolygonEdges(px, py, pts);
      if (d > best.score) best = { x: px, y: py, score: d };
    }
  }
  return { x: +best.x.toFixed(2), y: +best.y.toFixed(2) };
}

export function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function orient2d(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(a, b, p) {
  return (
    p.x >= Math.min(a.x, b.x) - EPS &&
    p.x <= Math.max(a.x, b.x) + EPS &&
    p.y >= Math.min(a.y, b.y) - EPS &&
    p.y <= Math.max(a.y, b.y) + EPS
  );
}

function segmentsIntersect(a1, a2, b1, b2) {
  const o1 = orient2d(a1, a2, b1);
  const o2 = orient2d(a1, a2, b2);
  const o3 = orient2d(b1, b2, a1);
  const o4 = orient2d(b1, b2, a2);
  if ((o1 > EPS && o2 < -EPS || o1 < -EPS && o2 > EPS) && (o3 > EPS && o4 < -EPS || o3 < -EPS && o4 > EPS)) {
    return true;
  }
  if (Math.abs(o1) <= EPS && onSegment(a1, a2, b1)) return true;
  if (Math.abs(o2) <= EPS && onSegment(a1, a2, b2)) return true;
  if (Math.abs(o3) <= EPS && onSegment(b1, b2, a1)) return true;
  if (Math.abs(o4) <= EPS && onSegment(b1, b2, a2)) return true;
  return false;
}

function distSqPointToSegment(px, py, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-12) {
    const dx = px - a.x;
    const dy = py - a.y;
    return dx * dx + dy * dy;
  }
  let t = ((px - a.x) * vx + (py - a.y) * vy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = a.x + t * vx;
  const projY = a.y + t * vy;
  const dx = px - projX;
  const dy = py - projY;
  return dx * dx + dy * dy;
}

function minDistPointToPolygonEdges(px, py, poly) {
  let minSq = Infinity;
  for (let i = 0; i < poly.length; i += 1) {
    const dSq = distSqPointToSegment(px, py, poly[i], poly[(i + 1) % poly.length]);
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

function segmentDistanceSq(a1, a2, b1, b2) {
  if (segmentsIntersect(a1, a2, b1, b2)) return 0;
  return Math.min(
    distSqPointToSegment(a1.x, a1.y, b1, b2),
    distSqPointToSegment(a2.x, a2.y, b1, b2),
    distSqPointToSegment(b1.x, b1.y, a1, a2),
    distSqPointToSegment(b2.x, b2.y, a1, a2)
  );
}

/**
 * Kesin poligon çakışma + kerf (bıçak/lazer çapı) güvenlik mesafesi kontrolü.
 * true dönerse iki parça çakışıyor veya aralarında kerfCm'den az boşluk var demektir.
 */
export function polygonsConflict(polyA, bboxA, polyB, bboxB, kerfCm) {
  const minClear = Math.max(0, kerfCm - 1e-3);
  if (
    bboxA.maxX + minClear <= bboxB.minX ||
    bboxB.maxX + minClear <= bboxA.minX ||
    bboxA.maxY + minClear <= bboxB.minY ||
    bboxB.maxY + minClear <= bboxA.minY
  ) {
    return false;
  }

  const minClearSq = minClear * minClear;
  const nA = polyA.length;
  const nB = polyB.length;

  for (let i = 0; i < nA; i += 1) {
    const a1 = polyA[i];
    const a2 = polyA[(i + 1) % nA];
    for (let j = 0; j < nB; j += 1) {
      const b1 = polyB[j];
      const b2 = polyB[(j + 1) % nB];
      if (segmentDistanceSq(a1, a2, b1, b2) < minClearSq - 1e-6) {
        return true;
      }
    }
  }

  // Bir poligonun tamamen diğerinin içinde kalması durumu
  if (pointInPolygon(polyA[0].x, polyA[0].y, polyB)) return true;
  if (pointInPolygon(polyB[0].x, polyB[0].y, polyA)) return true;

  return false;
}

function isLotCompatible(piece, bin) {
  if (piece.surfaceGrade === 'visible' && piece.preferredLot && bin.batchLot) {
    return piece.preferredLot === bin.batchLot;
  }
  return true;
}

function expandIrregularParts(parts, defaultLot = 'LOT-2026-A1') {
  const expanded = [];
  for (const part of parts) {
    const qty = Math.max(0, Math.floor(Number(part.qty) || 0));
    const widthCm = Number(part.widthCm) || 0;
    const heightCm = Number(part.heightCm) || 0;
    if (qty <= 0 || widthCm <= 0 || heightCm <= 0) continue;
    const shapeType = part.shapeType || 'rect';
    const basePolygon = buildShapePolygon(shapeType, widthCm, heightCm, part.customPoints);
    const trueAreaCm2 = +polygonArea(basePolygon).toFixed(2);
    const bboxAreaCm2 = +(widthCm * heightCm).toFixed(2);
    for (let i = 0; i < qty; i += 1) {
      const uid = `${part.id}-${i + 1}`;
      expanded.push({
        uid,
        qrCodeId: `CNC-${String(uid).toUpperCase()}`,
        partId: part.id,
        customer: (part.customer || 'Genel Sipariş').trim(),
        name: (part.name || 'Parça').trim(),
        widthCm,
        heightCm,
        shapeType,
        basePolygon,
        trueAreaCm2,
        bboxAreaCm2,
        grainLock: Boolean(part.grainLock),
        surfaceGrade: part.surfaceGrade || 'visible',
        preferredLot: part.preferredLot || defaultLot,
        instanceIndex: i + 1,
        totalQty: qty,
      });
    }
  }
  return expanded;
}

function createIrregularBin({
  index,
  widthCm,
  heightCm,
  trimCm,
  isRemnant,
  remnantId,
  label,
  priceTl,
  batchLot = 'LOT-2026-A1',
  daysInShelf = 0,
}) {
  return {
    index,
    widthCm,
    heightCm,
    trimCm,
    isRemnant,
    remnantId: remnantId || null,
    label,
    batchLot,
    daysInShelf: Number(daysInShelf) || 0,
    priceTl: isRemnant ? 0 : priceTl,
    isIrregularSheet: true,
    placed: [],
    cutSteps: [],
  };
}

function isPlacementValid(polyAtPos, bboxAtPos, bin, kerfCm) {
  if (
    bboxAtPos.minX < bin.trimCm - EPS ||
    bboxAtPos.minY < bin.trimCm - EPS ||
    bboxAtPos.maxX > bin.widthCm - bin.trimCm + EPS ||
    bboxAtPos.maxY > bin.heightCm - bin.trimCm + EPS
  ) {
    return false;
  }
  for (const existing of bin.placed) {
    if (polygonsConflict(polyAtPos, bboxAtPos, existing.polygon, existing.bbox, kerfCm)) {
      return false;
    }
  }
  return true;
}

function dedupeSorted(arr, minGap = 2.0) {
  arr.sort((a, b) => a - b);
  const out = [];
  for (const v of arr) {
    if (out.length === 0 || v - out[out.length - 1] >= minGap) {
      out.push(+v.toFixed(2));
    }
  }
  return out;
}

/**
 * NFP-ilhamlı aday noktaları + ızgara taraması + sürekli yerel sıkıştırma (ILSQN benzeri kaydırma).
 */
function findBestPlacementInBin(piece, bin, kerfCm) {
  // Desen kilitliyse 0° ve 180° (ahşap lif yönü paralel kalır, yamuk/L-parçalar kenetlenir!)
  // Desen serbestse 0°, 90°, 180°, 270°
  const angles = piece.grainLock ? [0, 180] : [0, 90, 180, 270];
  const minXBound = bin.trimCm;
  const minYBound = bin.trimCm;
  const maxXBound = bin.widthCm - bin.trimCm;
  const maxYBound = bin.heightCm - bin.trimCm;

  // Deduplicated rotated variants (rectangles don't need 180° duplicate)
  const variants = [];
  const seenKeys = new Set();
  for (const angle of angles) {
    const rotPoly = rotatePolygon(piece.basePolygon, angle);
    const bb = getBoundingBox(rotPoly);
    if (bb.w > maxXBound - minXBound + EPS || bb.h > maxYBound - minYBound + EPS) continue;
    const key = rotPoly.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('|');
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    variants.push({ angle, poly: rotPoly, w: bb.w, h: bb.h });
  }

  if (variants.length === 0) return null;

  // Candidate coordinate sets: sheet walls + exact NFP-style contact & interlocking anchors (+1.2cm diagonal safety buffer)
  const diagPad = kerfCm + 1.2;
  const xsBase = [minXBound];
  const ysBase = [minYBound];

  for (const ex of bin.placed) {
    xsBase.push(ex.bbox.minX, ex.bbox.maxX + kerfCm, ex.bbox.maxX + diagPad);
    ysBase.push(ex.bbox.minY, ex.bbox.maxY + kerfCm, ex.bbox.maxY + diagPad);
    xsBase.push(ex.bbox.minX + ex.bbox.w * 0.48, ex.bbox.minX + ex.bbox.w * 0.56);
    ysBase.push(ex.bbox.minY + ex.bbox.h * 0.48, ex.bbox.minY + ex.bbox.h * 0.56);
    for (const v of ex.polygon) {
      xsBase.push(v.x + diagPad);
      ysBase.push(v.y + diagPad);
    }
  }

  const stepX = Math.max(14, Math.round((maxXBound - minXBound) / 10));
  const stepY = Math.max(14, Math.round((maxYBound - minYBound) / 11));
  for (let gx = minXBound; gx <= maxXBound; gx += stepX) xsBase.push(gx);
  for (let gy = minYBound; gy <= maxYBound; gy += stepY) ysBase.push(gy);

  let best = null;

  for (const variant of variants) {
    const maxValidX = maxXBound - variant.w;
    const maxValidY = maxYBound - variant.h;

    const rawXs = [...xsBase, maxValidX];
    const rawYs = [...ysBase, maxValidY];
    for (const ex of bin.placed) {
      rawXs.push(ex.bbox.maxX - variant.w, ex.bbox.minX + ex.bbox.w * 0.5 - variant.w * 0.5);
      rawYs.push(ex.bbox.maxY - variant.h, ex.bbox.minY + ex.bbox.h * 0.5 - variant.h * 0.5);
    }

    const xs = dedupeSorted(rawXs.filter((x) => x >= minXBound - EPS && x <= maxValidX + EPS), 2.5);
    const ys = dedupeSorted(rawYs.filter((y) => y >= minYBound - EPS && y <= maxValidY + EPS), 2.5);

    for (const y of ys) {
      if (best && y > best.score + 60) break;

      for (const x of xs) {
        const shiftedPoly = translatePolygon(variant.poly, x, y);
        const shiftedBbox = {
          minX: x,
          minY: y,
          maxX: +(x + variant.w).toFixed(3),
          maxY: +(y + variant.h).toFixed(3),
          w: variant.w,
          h: variant.h,
        };

        if (!isPlacementValid(shiftedPoly, shiftedBbox, bin, kerfCm)) continue;

        let interlockBonus = 0;
        for (const ex of bin.placed) {
          const bboxOverlapX = Math.min(shiftedBbox.maxX, ex.bbox.maxX) - Math.max(shiftedBbox.minX, ex.bbox.minX);
          const bboxOverlapY = Math.min(shiftedBbox.maxY, ex.bbox.maxY) - Math.max(shiftedBbox.minY, ex.bbox.minY);
          if (bboxOverlapX > 1 && bboxOverlapY > 1) {
            interlockBonus -= Math.min(55, (bboxOverlapX * bboxOverlapY) / 60);
          }
        }

        const score = y * 1.0 + x * 0.8 + (x + variant.w) * 0.22 + interlockBonus;
        if (!best || score < best.score) {
          best = {
            x,
            y,
            angle: variant.angle,
            basePoly: variant.poly,
            w: variant.w,
            h: variant.h,
            score,
          };
        }
      }
    }
  }

  if (!best) return null;

  // Stage 2: Continuous Local Compaction (ILSQN-inspired micro-sliding down to 0.25 cm)
  let cx = best.x;
  let cy = best.y;
  const slideSteps = [4, 2, 1, 0.5, 0.25];
  for (const delta of slideSteps) {
    let moved = true;
    let guard = 0;
    while (moved && guard < 40) {
      moved = false;
      guard += 1;
      for (const [dx, dy] of [
        [-delta, -delta],
        [0, -delta],
        [-delta, 0],
      ]) {
        const nx = +(cx + dx).toFixed(3);
        const ny = +(cy + dy).toFixed(3);
        const poly = translatePolygon(best.basePoly, nx, ny);
        const bbox = {
          minX: nx,
          minY: ny,
          maxX: +(nx + best.w).toFixed(3),
          maxY: +(ny + best.h).toFixed(3),
          w: best.w,
          h: best.h,
        };
        if (isPlacementValid(poly, bbox, bin, kerfCm)) {
          cx = nx;
          cy = ny;
          moved = true;
          break;
        }
      }
    }
  }

  const finalPoly = translatePolygon(best.basePoly, cx, cy);
  const finalBbox = {
    minX: cx,
    minY: cy,
    maxX: +(cx + best.w).toFixed(3),
    maxY: +(cy + best.h).toFixed(3),
    w: best.w,
    h: best.h,
  };

  let interlockedWith = [];
  for (const ex of bin.placed) {
    const ox = Math.min(finalBbox.maxX, ex.bbox.maxX) - Math.max(finalBbox.minX, ex.bbox.minX);
    const oy = Math.min(finalBbox.maxY, ex.bbox.maxY) - Math.max(finalBbox.minY, ex.bbox.minY);
    if (ox > 1 && oy > 1) interlockedWith.push(ex.uid);
  }

  return {
    x: cx,
    y: cy,
    placedW: best.w,
    placedH: best.h,
    angleDeg: best.angle,
    rotated: best.angle === 90 || best.angle === 270,
    polygon: finalPoly,
    bbox: finalBbox,
    labelPoint: getPolygonLabelPoint(finalPoly),
    interlocked: interlockedWith.length > 0,
    interlockedWith,
  };
}

/**
 * Kesim sonrası plakada kalan ve tek düz giyotin hattıyla ayrılabilen temiz dikdörtgen artıkları bulur.
 */
function extractCleanRemnantsAfterIrregular(sheet, kerfCm, minRemnantCm) {
  if (sheet.placed.length === 0) return [];
  const trim = sheet.trimCm;
  let maxX = trim;
  let maxY = trim;
  for (const p of sheet.placed) {
    if (p.bbox.maxX > maxX) maxX = p.bbox.maxX;
    if (p.bbox.maxY > maxY) maxY = p.bbox.maxY;
  }

  const usableRightX = sheet.widthCm - trim;
  const usableBottomY = sheet.heightCm - trim;
  const rightW = +(usableRightX - (maxX + kerfCm)).toFixed(1);
  const bottomH = +(usableBottomY - (maxY + kerfCm)).toFixed(1);
  const fullH = +(usableBottomY - trim).toFixed(1);
  const fullW = +(usableRightX - trim).toFixed(1);

  const remnants = [];
  // Prefer whichever single clean guillotine split yields the larger clean rectangular remnant
  const rightFirstArea =
    (rightW >= minRemnantCm && fullH >= minRemnantCm ? rightW * fullH : 0) +
    (maxX - trim >= minRemnantCm && bottomH >= minRemnantCm ? (maxX - trim) * bottomH : 0);
  const bottomFirstArea =
    (fullW >= minRemnantCm && bottomH >= minRemnantCm ? fullW * bottomH : 0) +
    (rightW >= minRemnantCm && maxY - trim >= minRemnantCm ? rightW * (maxY - trim) : 0);

  if (bottomFirstArea >= rightFirstArea) {
    if (fullW >= minRemnantCm && bottomH >= minRemnantCm) {
      remnants.push({
        x: +trim.toFixed(2),
        y: +(maxY + kerfCm).toFixed(2),
        w: fullW,
        h: bottomH,
        areaCm2: Math.round(fullW * bottomH),
        fromSheetLabel: sheet.label,
        batchLot: sheet.batchLot,
      });
    }
    if (rightW >= minRemnantCm && maxY - trim >= minRemnantCm) {
      const h = +(maxY - trim).toFixed(1);
      remnants.push({
        x: +(maxX + kerfCm).toFixed(2),
        y: +trim.toFixed(2),
        w: rightW,
        h,
        areaCm2: Math.round(rightW * h),
        fromSheetLabel: sheet.label,
        batchLot: sheet.batchLot,
      });
    }
  } else {
    if (rightW >= minRemnantCm && fullH >= minRemnantCm) {
      remnants.push({
        x: +(maxX + kerfCm).toFixed(2),
        y: +trim.toFixed(2),
        w: rightW,
        h: fullH,
        areaCm2: Math.round(rightW * fullH),
        fromSheetLabel: sheet.label,
        batchLot: sheet.batchLot,
      });
    }
    if (maxX - trim >= minRemnantCm && bottomH >= minRemnantCm) {
      const w = +(maxX - trim).toFixed(1);
      remnants.push({
        x: +trim.toFixed(2),
        y: +(maxY + kerfCm).toFixed(2),
        w,
        h: bottomH,
        areaCm2: Math.round(w * bottomH),
        fromSheetLabel: sheet.label,
        batchLot: sheet.batchLot,
      });
    }
  }

  return remnants;
}

export function packIrregular({
  parts,
  plate,
  kerfCm,
  trimCm,
  remnantTrimBufferCm = DEFAULT_WAREHOUSE_SETTINGS.remnantTrimBufferCm,
  minRemnantCm = 40,
  remnants = [],
  useRemnants = false,
  defaultLot = 'LOT-2026-A1',
  warehousePolicy = null,
}) {
  const expanded = expandIrregularParts(parts, defaultLot);
  const effectiveMinRemnant = warehousePolicy ? warehousePolicy.effectiveMinRemnantCm : minRemnantCm;

  if (expanded.length === 0) {
    return {
      strategy: 'irregular-nfp-blf-empty',
      isIrregularMode: true,
      sheets: [],
      unplaced: [],
      newPlatesCount: 0,
      remnantsUsedCount: 0,
      usedRemnantIds: [],
      newPlatesCostTl: 0,
      totalSheetAreaCm2: 0,
      totalUsedAreaCm2: 0,
      totalCleanRemnantAreaCm2: 0,
      largestRemnantAreaCm2: 0,
      wasteAreaCm2: 0,
      netScrapAreaCm2: 0,
      grossWastePct: 0,
      trueScrapPct: 0,
      generatedRemnants: [],
      interlockedCount: 0,
      totalPiecesCount: 0,
      theoreticalMinPlates: 0,
      matchesLowerBound: true,
    };
  }

  // Sort: largest irregular/concave shapes first so small shapes & inverted pairs tuck into voids!
  const ordered = [...expanded].sort((a, b) => {
    const aConcave = a.shapeType !== 'rect' ? 1 : 0;
    const bConcave = b.shapeType !== 'rect' ? 1 : 0;
    return (
      b.bboxAreaCm2 - a.bboxAreaCm2 ||
      bConcave - aConcave ||
      b.trueAreaCm2 - a.trueAreaCm2
    );
  });

  const candidateRemnants = useRemnants
    ? [...remnants]
        .sort((a, b) => a.widthCm * a.heightCm - b.widthCm * b.heightCm)
        .map((r, idx) =>
          createIrregularBin({
            index: idx,
            widthCm: r.widthCm,
            heightCm: r.heightCm,
            trimCm: remnantTrimBufferCm,
            isRemnant: true,
            remnantId: r.id,
            label: `${r.id} (${r.widthCm}×${r.heightCm} cm Raf · CNC)`,
            priceTl: 0,
            batchLot: r.batchLot || defaultLot,
            daysInShelf: r.daysInShelf || 0,
          })
        )
    : [];

  const activeNewSheets = [];
  const unplaced = [];

  for (const piece of ordered) {
    let placedResult = null;
    let targetBin = null;

    // 1. Check shelf remnants first (tightest fit, lot-safe)
    if (useRemnants) {
      let bestRemChoice = null;
      for (const bin of candidateRemnants) {
        if (!isLotCompatible(piece, bin)) continue;
        const fit = findBestPlacementInBin(piece, bin, kerfCm);
        if (!fit) continue;
        const usedBonus = bin.placed.length > 0 ? -500000 : 0;
        const areaScore = bin.widthCm * bin.heightCm;
        const score = usedBonus + areaScore + fit.y * 10;
        if (!bestRemChoice || score < bestRemChoice.score) {
          bestRemChoice = { bin, fit, score };
        }
      }
      if (bestRemChoice) {
        targetBin = bestRemChoice.bin;
        placedResult = bestRemChoice.fit;
      }
    }

    // 2. Check open new sheets (prioritize sheet where it interlocks or fits tightly)
    if (!placedResult) {
      let bestOpen = null;
      for (const bin of activeNewSheets) {
        const fit = findBestPlacementInBin(piece, bin, kerfCm);
        if (!fit) continue;
        const score = (fit.interlocked ? -500 : 0) + fit.y * 1.2 + fit.x;
        if (!bestOpen || score < bestOpen.score) {
          bestOpen = { bin, fit, score };
        }
      }
      if (bestOpen) {
        targetBin = bestOpen.bin;
        placedResult = bestOpen.fit;
      }
    }

    // 3. Open a fresh standard plate
    if (!placedResult) {
      const freshBin = createIrregularBin({
        index: activeNewSheets.length,
        widthCm: plate.widthCm,
        heightCm: plate.heightCm,
        trimCm,
        isRemnant: false,
        remnantId: null,
        label: `CNC Plaka #${activeNewSheets.length + 1} (${plate.widthCm}×${plate.heightCm} cm)`,
        priceTl: plate.priceTl,
        batchLot: piece.preferredLot || defaultLot,
      });
      const fit = findBestPlacementInBin(piece, freshBin, kerfCm);
      if (!fit) {
        unplaced.push(piece);
        continue;
      }
      activeNewSheets.push(freshBin);
      targetBin = freshBin;
      placedResult = fit;
    }

    targetBin.placed.push({
      ...piece,
      ...placedResult,
      sheetLot: targetBin.batchLot,
    });
  }

  const usedRemnants = candidateRemnants.filter((b) => b.placed.length > 0);
  const allSheets = [...usedRemnants, ...activeNewSheets];

  let totalSheetAreaCm2 = 0;
  let totalUsedAreaCm2 = 0;
  let totalCleanRemnantAreaCm2 = 0;
  let largestRemnantAreaCm2 = 0;
  let interlockedCount = 0;
  const generatedRemnants = [];

  allSheets.forEach((sheet, idx) => {
    sheet.index = idx;
    if (!sheet.isRemnant) {
      const newNum = idx - usedRemnants.length + 1;
      sheet.label = `CNC Plaka #${newNum} (${sheet.widthCm}×${sheet.heightCm} cm)`;
    }

    const cleanRects = extractCleanRemnantsAfterIrregular(sheet, kerfCm, effectiveMinRemnant);
    sheet.cleanRemnants = cleanRects;
    sheet.scrapRects = [];

    for (const r of cleanRects) {
      totalCleanRemnantAreaCm2 += r.areaCm2;
      if (r.areaCm2 > largestRemnantAreaCm2) largestRemnantAreaCm2 = r.areaCm2;
      generatedRemnants.push(r);
    }

    // Build CNC/Laser toolpath steps (inside-out: smaller parts first, then large contours, then final remnant cut)
    const orderedToolpath = [...sheet.placed].sort((a, b) => a.trueAreaCm2 - b.trueAreaCm2);
    const steps = orderedToolpath.map((p, sIdx) => {
      const shapeMeta = SHAPE_CATALOG.find((s) => s.id === p.shapeType);
      const shapeLabel = shapeMeta ? shapeMeta.shortLabel : p.shapeType;
      return {
        stepNo: sIdx + 1,
        localStepNo: sIdx + 1,
        sheetIndex: idx,
        orientation: 'CNC',
        pieceUid: p.uid,
        polygon: p.polygon,
        x1: p.x,
        y1: p.y,
        x2: +(p.x + p.placedW).toFixed(2),
        y2: +(p.y + p.placedH).toFixed(2),
        cutFromOriginCm: +(p.placedW).toFixed(1),
        spanCm: +(p.placedH).toFixed(1),
        pieceLabel: `${p.name} (${p.customer})`,
        instructionTr: `CNC/Lazer kontur #${sIdx + 1}: ${p.name} (${shapeLabel} · ${p.widthCm}×${p.heightCm} cm, ${p.angleDeg}°) — ${p.customer}.`,
      };
    });

    cleanRects.forEach((rem) => {
      const isRightStrip = rem.x > sheet.trimCm + 1;
      steps.push({
        stepNo: steps.length + 1,
        localStepNo: steps.length + 1,
        sheetIndex: idx,
        orientation: isRightStrip ? 'V' : 'H',
        x1: rem.x,
        y1: rem.y,
        x2: isRightStrip ? rem.x : +(rem.x + rem.w).toFixed(2),
        y2: isRightStrip ? +(rem.y + rem.h).toFixed(2) : rem.y,
        cutFromOriginCm: isRightStrip ? rem.x : rem.y,
        spanCm: isRightStrip ? rem.h : rem.w,
        pieceLabel: `Temiz Artık Ayırma (${rem.w}×${rem.h} cm)`,
        instructionTr: `Son düz ayırma kesimi: ${rem.w}×${rem.h} cm temiz dikdörtgen artığı QR rafa ayır.`,
      });
    });

    sheet.cutSteps = steps;

    const sheetArea = sheet.widthCm * sheet.heightCm;
    const usedArea = sheet.placed.reduce((acc, p) => acc + p.trueAreaCm2, 0);
    const cleanArea = cleanRects.reduce((acc, r) => acc + r.areaCm2, 0);
    sheet.utilizationPct = sheetArea > 0 ? +((usedArea / sheetArea) * 100).toFixed(1) : 0;
    sheet.trueScrapPct = sheetArea > 0 ? +(Math.max(0, (sheetArea - usedArea - cleanArea) / sheetArea) * 100).toFixed(1) : 0;
    sheet.interlockedCount = sheet.placed.filter((p) => p.interlocked).length;
    interlockedCount += sheet.interlockedCount;

    totalSheetAreaCm2 += sheetArea;
    totalUsedAreaCm2 += usedArea;
  });

  const newPlatesCount = activeNewSheets.length;
  const remnantsUsedCount = usedRemnants.length;
  const newPlatesCostTl = newPlatesCount * plate.priceTl;
  const wasteAreaCm2 = Math.max(0, totalSheetAreaCm2 - totalUsedAreaCm2);
  const netScrapAreaCm2 = Math.max(0, wasteAreaCm2 - totalCleanRemnantAreaCm2);
  const grossWastePct = totalSheetAreaCm2 > 0 ? +((wasteAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0;
  const trueScrapPct = totalSheetAreaCm2 > 0 ? +((netScrapAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0;
  const usablePlateArea = Math.max(1, (plate.widthCm - 2 * trimCm) * (plate.heightCm - 2 * trimCm));
  const theoreticalMinPlates = totalUsedAreaCm2 > 0 ? Math.ceil(totalUsedAreaCm2 / usablePlateArea) : 0;

  return {
    strategy: 'irregular-nfp-blf-compaction',
    isIrregularMode: true,
    sheets: allSheets,
    unplaced,
    newPlatesCount,
    remnantsUsedCount,
    usedRemnantIds: usedRemnants.map((r) => r.remnantId),
    newPlatesCostTl,
    totalSheetAreaCm2,
    totalUsedAreaCm2,
    totalCleanRemnantAreaCm2,
    largestRemnantAreaCm2,
    wasteAreaCm2,
    netScrapAreaCm2,
    grossWastePct,
    trueScrapPct,
    generatedRemnants,
    interlockedCount,
    totalPiecesCount: expanded.length,
    theoreticalMinPlates,
    matchesLowerBound: newPlatesCount <= theoreticalMinPlates && unplaced.length === 0,
  };
}

/**
 * Tam Düzensiz & Kıvrımlı Optimizasyon:
 * 1) Klasik Kutu (Bounding-Box) + Ayrı Müşteri baz hattı
 * 2) Gerçek 2D Kıvrımlı Poligon Nesting (NFP + BLF + Sürekli Sıkıştırma + Raf Artığı)
 */
export function runIrregularOptimization({
  parts,
  material,
  plate,
  remnants = [],
  enablePooling = true,
  enableRemnants = true,
  kerfCmOverride = null,
  trimCmOverride = null,
  warehouseSettings = DEFAULT_WAREHOUSE_SETTINGS,
}) {
  const kerfCm = kerfCmOverride ?? material.kerfCm;
  const trimCm = trimCmOverride ?? material.trimCm;
  const defaultLot = material.defaultLot || 'LOT-2026-A1';
  const matchingRemnants = remnants.filter((r) => r.materialId === material.id);
  const warehousePolicy = evaluateWarehousePolicy(matchingRemnants, warehouseSettings, material.minRemnantCm);

  const customerMap = new Map();
  for (const part of parts) {
    const key = (part.customer || 'Genel Sipariş').trim();
    if (!customerMap.has(key)) customerMap.set(key, []);
    customerMap.get(key).push(part);
  }
  const customerNames = Array.from(customerMap.keys());

  // 1. Classical Bounding-Box Baseline (each customer cut as bounding rectangles, no remnants)
  let baselinePlates = 0;
  let baselineSheetArea = 0;
  let baselineTrueUsedArea = 0;
  const baselineByCustomer = {};

  for (const cust of customerNames) {
    const custParts = customerMap.get(cust);
    const expandedCust = expandIrregularParts(custParts, defaultLot);
    const custTrueArea = expandedCust.reduce((s, p) => s + p.trueAreaCm2, 0);
    const bboxRes = packGuillotine({
      parts: custParts,
      plate,
      kerfCm,
      trimCm,
      minRemnantCm: material.minRemnantCm,
      remnants: [],
      useRemnants: false,
    });
    baselinePlates += bboxRes.newPlatesCount;
    baselineSheetArea += bboxRes.totalSheetAreaCm2;
    baselineTrueUsedArea += custTrueArea;
    baselineByCustomer[cust] = {
      plates: bboxRes.newPlatesCount,
      costTl: bboxRes.newPlatesCostTl,
      usedAreaCm2: custTrueArea,
      wastePct:
        bboxRes.totalSheetAreaCm2 > 0
          ? +(((bboxRes.totalSheetAreaCm2 - custTrueArea) / bboxRes.totalSheetAreaCm2) * 100).toFixed(1)
          : 0,
    };
  }

  const baselineCostTl = baselinePlates * plate.priceTl;
  const baselineWastePct =
    baselineSheetArea > 0 ? +(((baselineSheetArea - baselineTrueUsedArea) / baselineSheetArea) * 100).toFixed(1) : 0;

  // Also compute pooled Bounding-Box comparison so user sees pure polygon-vs-bbox gain!
  const pooledBboxRes = packGuillotine({
    parts,
    plate,
    kerfCm,
    trimCm,
    remnantTrimBufferCm: warehousePolicy.remnantTrimBufferCm,
    minRemnantCm: material.minRemnantCm,
    remnants: matchingRemnants,
    useRemnants: enableRemnants,
    defaultLot,
    warehousePolicy,
  });

  // 2. Active Irregular Polygon Plan
  let activePlan;
  if (enablePooling) {
    activePlan = packIrregular({
      parts,
      plate,
      kerfCm,
      trimCm,
      remnantTrimBufferCm: warehousePolicy.remnantTrimBufferCm,
      minRemnantCm: material.minRemnantCm,
      remnants: matchingRemnants,
      useRemnants: enableRemnants,
      defaultLot,
      warehousePolicy,
    });
  } else {
    let remainingRemnants = [...matchingRemnants];
    const combinedSheets = [];
    const combinedUnplaced = [];
    const combinedGeneratedRemnants = [];
    const usedRemnantIds = [];
    let newPlatesCount = 0;
    let totalSheetAreaCm2 = 0;
    let totalUsedAreaCm2 = 0;
    let totalCleanRemnantAreaCm2 = 0;
    let totalPiecesCount = 0;
    let interlockedCount = 0;

    for (const cust of customerNames) {
      const res = packIrregular({
        parts: customerMap.get(cust),
        plate,
        kerfCm,
        trimCm,
        remnantTrimBufferCm: warehousePolicy.remnantTrimBufferCm,
        minRemnantCm: material.minRemnantCm,
        remnants: remainingRemnants,
        useRemnants: enableRemnants,
        defaultLot,
        warehousePolicy,
      });
      for (const s of res.sheets) {
        s.index = combinedSheets.length;
        s.label = `${cust} · ${s.label}`;
        combinedSheets.push(s);
      }
      combinedUnplaced.push(...res.unplaced);
      combinedGeneratedRemnants.push(...res.generatedRemnants);
      usedRemnantIds.push(...res.usedRemnantIds);
      remainingRemnants = remainingRemnants.filter((r) => !res.usedRemnantIds.includes(r.id));
      newPlatesCount += res.newPlatesCount;
      totalSheetAreaCm2 += res.totalSheetAreaCm2;
      totalUsedAreaCm2 += res.totalUsedAreaCm2;
      totalCleanRemnantAreaCm2 += res.totalCleanRemnantAreaCm2;
      totalPiecesCount += res.totalPiecesCount;
      interlockedCount += res.interlockedCount;
    }

    const usablePlateArea = Math.max(1, (plate.widthCm - 2 * trimCm) * (plate.heightCm - 2 * trimCm));
    const wasteAreaCm2 = Math.max(0, totalSheetAreaCm2 - totalUsedAreaCm2);
    const netScrapAreaCm2 = Math.max(0, wasteAreaCm2 - totalCleanRemnantAreaCm2);
    activePlan = {
      strategy: 'irregular-separate-per-customer',
      isIrregularMode: true,
      sheets: combinedSheets,
      unplaced: combinedUnplaced,
      newPlatesCount,
      remnantsUsedCount: usedRemnantIds.length,
      usedRemnantIds,
      newPlatesCostTl: newPlatesCount * plate.priceTl,
      totalSheetAreaCm2,
      totalUsedAreaCm2,
      totalCleanRemnantAreaCm2,
      largestRemnantAreaCm2: combinedGeneratedRemnants.reduce((m, r) => Math.max(m, r.areaCm2), 0),
      wasteAreaCm2,
      netScrapAreaCm2,
      grossWastePct: totalSheetAreaCm2 > 0 ? +((wasteAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0,
      trueScrapPct: totalSheetAreaCm2 > 0 ? +((netScrapAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0,
      generatedRemnants: combinedGeneratedRemnants,
      interlockedCount,
      theoreticalMinPlates: totalUsedAreaCm2 > 0 ? Math.ceil(totalUsedAreaCm2 / usablePlateArea) : 0,
      matchesLowerBound: false,
      totalPiecesCount,
    };
  }

  const plateAreaM2 = (plate.widthCm * plate.heightCm) / 10000;
  const savedPlates = Math.max(0, baselinePlates - activePlan.newPlatesCount);
  const grossSavedTl = savedPlates * plate.priceTl;
  const scrapCreditBaselineTl = Math.round(((baselineSheetArea - baselineTrueUsedArea) / 10000) * material.scrapValuePerM2);
  const scrapCreditActiveTl = Math.round((activePlan.netScrapAreaCm2 / 10000) * material.scrapValuePerM2);
  const netSavedTl = Math.max(0, baselineCostTl - scrapCreditBaselineTl - (activePlan.newPlatesCostTl - scrapCreditActiveTl));
  const savedCo2Kg = +(savedPlates * plateAreaM2 * material.co2KgPerM2).toFixed(1);
  const equivalentTrees = +(savedCo2Kg / 21).toFixed(1);

  const totalActiveUsedArea = Math.max(1, activePlan.totalUsedAreaCm2);
  const customerBreakdown = customerNames.map((cust) => {
    const base = baselineByCustomer[cust];
    const areaShare = base.usedAreaCm2 / totalActiveUsedArea;
    const allocatedCostTl = Math.round(activePlan.newPlatesCostTl * areaShare);
    const customerSavedTl = Math.max(0, base.costTl - allocatedCostTl);
    return {
      customer: cust,
      usedAreaM2: +(base.usedAreaCm2 / 10000).toFixed(2),
      areaSharePct: +(areaShare * 100).toFixed(1),
      baselinePlates: base.plates,
      baselineCostTl: base.costTl,
      allocatedCostTl,
      savedTl: customerSavedTl,
    };
  });

  return {
    material,
    plate,
    kerfCm,
    trimCm,
    customerNames,
    warehousePolicy,
    isIrregularMode: true,
    bboxComparison: {
      pooledBboxPlates: pooledBboxRes.newPlatesCount,
      pooledBboxCostTl: pooledBboxRes.newPlatesCostTl,
      savedPlatesVsBbox: Math.max(0, pooledBboxRes.newPlatesCount - activePlan.newPlatesCount),
      savedTlVsBbox: Math.max(0, pooledBboxRes.newPlatesCostTl - activePlan.newPlatesCostTl),
      interlockedCount: activePlan.interlockedCount,
    },
    baseline: {
      plates: baselinePlates,
      costTl: baselineCostTl,
      wastePct: baselineWastePct,
      sheetAreaM2: +(baselineSheetArea / 10000).toFixed(2),
    },
    active: activePlan,
    savings: {
      savedPlates,
      grossSavedTl,
      netSavedTl,
      wasteDropPoints: +(baselineWastePct - activePlan.trueScrapPct).toFixed(1),
      savedCo2Kg,
      equivalentTrees,
    },
    customerBreakdown,
  };
}
