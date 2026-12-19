/**
 * %100 Deterministik 2D Giyotin (Binary Space Partitioning) Kesim Motoru.
 * - Her kesim uçtan uca düz hat (panel ebatlama testeresi / giyotin makas uyumlu).
 * - Kerf (bıçak kalınlığı), kenar tıraşlama (trim) ve desen/suyolu yönü kilidi tam uygulanır.
 * - Her yerleştirme adımının fiziksel kesim sırasını (cutSteps) kaydeder.
 * - Önce dijital artık rafını (remnants) tarar, kalanları yeni plakalara yerleştirir.
 */

import { evaluateWarehousePolicy, DEFAULT_WAREHOUSE_SETTINGS } from './warehousePolicy.js';

const EPS = 1e-6;

export function expandParts(parts, defaultLot = 'LOT-2026-A1') {
  const expanded = [];
  for (const part of parts) {
    const qty = Math.max(0, Math.floor(Number(part.qty) || 0));
    const widthCm = Number(part.widthCm) || 0;
    const heightCm = Number(part.heightCm) || 0;
    if (qty <= 0 || widthCm <= 0 || heightCm <= 0) continue;
    const surfaceGrade = part.surfaceGrade || 'visible';
    const customer = (part.customer || 'Genel Sipariş').trim();
    for (let i = 0; i < qty; i += 1) {
      const uid = `${part.id}-${i + 1}`;
      expanded.push({
        uid,
        qrCodeId: `PRC-${String(uid).toUpperCase()}`,
        partId: part.id,
        customer,
        name: (part.name || 'Parça').trim(),
        widthCm,
        heightCm,
        grainLock: Boolean(part.grainLock),
        surfaceGrade,
        preferredLot: part.preferredLot || defaultLot,
        priority: Number(part.priority) || 2,
        dueDate: part.dueDate || 'Planlı sevkiyat',
        stagingArea: part.stagingArea || `Palet · ${customer}`,
        nextOperation: part.nextOperation || 'Kenar Bantlama → Montaj',
        labelingMode: surfaceGrade === 'internal' ? 'Arka Köşe Lazer QR' : 'Termal Yapışkanlı QR',
        instanceIndex: i + 1,
        totalQty: qty,
      });
    }
  }
  return expanded;
}

function isLotCompatible(piece, bin) {
  if (piece.surfaceGrade === 'visible' && piece.preferredLot && bin.batchLot) {
    return piece.preferredLot === bin.batchLot;
  }
  return true;
}

function getCandidateOrientations(piece, rect) {
  const options = [];
  if (piece.widthCm <= rect.w + EPS && piece.heightCm <= rect.h + EPS) {
    options.push({ w: piece.widthCm, h: piece.heightCm, rotated: false });
  }
  if (
    !piece.grainLock &&
    Math.abs(piece.widthCm - piece.heightCm) > EPS &&
    piece.heightCm <= rect.w + EPS &&
    piece.widthCm <= rect.h + EPS
  ) {
    options.push({ w: piece.heightCm, h: piece.widthCm, rotated: true });
  }
  return options;
}

function splitFreeRect(rect, pw, ph, kerfCm, splitRule, sheetIndex, pieceLabel, stepCounter) {
  const rightW = rect.w - pw - kerfCm;
  const bottomH = rect.h - ph - kerfCm;
  const hasRightCut = rect.w - pw > EPS;
  const hasBottomCut = rect.h - ph > EPS;

  let horizontalFirst = false;
  if (splitRule === 'shorter-axis') {
    horizontalFirst = rect.w <= rect.h;
  } else if (splitRule === 'longer-leftover') {
    // Keep the larger single rectangular remnant intact
    const hFirstMaxArea = Math.max(
      bottomH > EPS ? rect.w * bottomH : 0,
      rightW > EPS ? rightW * ph : 0
    );
    const vFirstMaxArea = Math.max(
      rightW > EPS ? rightW * rect.h : 0,
      bottomH > EPS ? pw * bottomH : 0
    );
    horizontalFirst = hFirstMaxArea >= vFirstMaxArea;
  } else {
    // shorter-leftover
    horizontalFirst = rect.w - pw >= rect.h - ph;
  }

  const newRects = [];
  const cuts = [];

  if (horizontalFirst) {
    if (hasBottomCut) {
      const cutY = +(rect.y + ph + kerfCm / 2).toFixed(2);
      cuts.push({
        stepNo: stepCounter.next(),
        sheetIndex,
        orientation: 'H',
        x1: +rect.x.toFixed(2),
        y1: cutY,
        x2: +(rect.x + rect.w).toFixed(2),
        y2: cutY,
        cutFromOriginCm: +ph.toFixed(2),
        spanCm: +rect.w.toFixed(2),
        pieceLabel,
        instructionTr: `Yatay giyotin kesimi: ${ph.toFixed(1)} cm derinlikten ${rect.w.toFixed(1)} cm boydan boya kes (${pieceLabel}).`,
      });
    }
    if (hasRightCut) {
      const cutX = +(rect.x + pw + kerfCm / 2).toFixed(2);
      cuts.push({
        stepNo: stepCounter.next(),
        sheetIndex,
        orientation: 'V',
        x1: cutX,
        y1: +rect.y.toFixed(2),
        x2: cutX,
        y2: +(rect.y + ph).toFixed(2),
        cutFromOriginCm: +pw.toFixed(2),
        spanCm: +ph.toFixed(2),
        pieceLabel,
        instructionTr: `Dikey giyotin kesimi: ${pw.toFixed(1)} cm genişlikten ${ph.toFixed(1)} cm şeridi ayır (${pieceLabel}).`,
      });
    }
    if (bottomH > EPS) {
      newRects.push({
        x: rect.x,
        y: rect.y + ph + kerfCm,
        w: rect.w,
        h: bottomH,
      });
    }
    if (rightW > EPS) {
      newRects.push({
        x: rect.x + pw + kerfCm,
        y: rect.y,
        w: rightW,
        h: ph,
      });
    }
  } else {
    if (hasRightCut) {
      const cutX = +(rect.x + pw + kerfCm / 2).toFixed(2);
      cuts.push({
        stepNo: stepCounter.next(),
        sheetIndex,
        orientation: 'V',
        x1: cutX,
        y1: +rect.y.toFixed(2),
        x2: cutX,
        y2: +(rect.y + rect.h).toFixed(2),
        cutFromOriginCm: +pw.toFixed(2),
        spanCm: +rect.h.toFixed(2),
        pieceLabel,
        instructionTr: `Dikey giyotin kesimi: ${pw.toFixed(1)} cm genişlikten ${rect.h.toFixed(1)} cm boydan boya kes (${pieceLabel}).`,
      });
    }
    if (hasBottomCut) {
      const cutY = +(rect.y + ph + kerfCm / 2).toFixed(2);
      cuts.push({
        stepNo: stepCounter.next(),
        sheetIndex,
        orientation: 'H',
        x1: +rect.x.toFixed(2),
        y1: cutY,
        x2: +(rect.x + pw).toFixed(2),
        y2: cutY,
        cutFromOriginCm: +ph.toFixed(2),
        spanCm: +pw.toFixed(2),
        pieceLabel,
        instructionTr: `Yatay giyotin kesimi: ${ph.toFixed(1)} cm yükseklikten ${pw.toFixed(1)} cm parçayı çıkar (${pieceLabel}).`,
      });
    }
    if (rightW > EPS) {
      newRects.push({
        x: rect.x + pw + kerfCm,
        y: rect.y,
        w: rightW,
        h: rect.h,
      });
    }
    if (bottomH > EPS) {
      newRects.push({
        x: rect.x,
        y: rect.y + ph + kerfCm,
        w: pw,
        h: bottomH,
      });
    }
  }

  return { newRects, cuts };
}

function createSheetBin({
  index,
  widthCm,
  heightCm,
  trimCm,
  remnantTrimBufferCm = 0,
  isRemnant,
  remnantId,
  label,
  priceTl,
  batchLot = 'LOT-2026-A1',
  daysInShelf = 0,
  rackSlot = '',
  stackDepth = 1,
}) {
  const effectiveTrim = isRemnant ? remnantTrimBufferCm : trimCm;
  const depth = Math.max(1, Number(stackDepth) || 1);
  return {
    index,
    widthCm,
    heightCm,
    trimCm: effectiveTrim,
    isRemnant,
    remnantId: remnantId || null,
    label,
    batchLot,
    daysInShelf: Number(daysInShelf) || 0,
    rackSlot: rackSlot || (isRemnant ? 'Dikey Raf' : 'Ana Plaka İstifi'),
    stackDepth: depth,
    handlingCostTl: isRemnant ? Math.max(0, depth - 1) * 18 : 0,
    priceTl: isRemnant ? 0 : priceTl,
    placed: [],
    cutSteps: [],
    freeRects: [
      {
        x: effectiveTrim,
        y: effectiveTrim,
        w: Math.max(0, widthCm - 2 * effectiveTrim),
        h: Math.max(0, heightCm - 2 * effectiveTrim),
      },
    ],
  };
}

function scoreFit(rect, w, h) {
  // Best Short Side Fit + Area tie-breaker
  const leftoverX = rect.w - w;
  const leftoverY = rect.h - h;
  const shortSide = Math.min(leftoverX, leftoverY);
  const longSide = Math.max(leftoverX, leftoverY);
  return shortSide * 10000 + longSide;
}

function sortPieces(pieces, sortRule) {
  const copy = [...pieces];
  if (sortRule === 'area-desc') {
    copy.sort((a, b) => b.widthCm * b.heightCm - a.widthCm * a.heightCm || Math.max(b.widthCm, b.heightCm) - Math.max(a.widthCm, a.heightCm));
  } else if (sortRule === 'max-side-desc') {
    copy.sort((a, b) => Math.max(b.widthCm, b.heightCm) - Math.max(a.widthCm, a.heightCm) || b.widthCm * b.heightCm - a.widthCm * a.heightCm);
  } else if (sortRule === 'height-desc') {
    copy.sort((a, b) => b.heightCm - a.heightCm || b.widthCm - a.widthCm);
  } else {
    copy.sort((a, b) => b.widthCm + b.heightCm - (a.widthCm + a.heightCm));
  }
  return copy;
}

function runSingleStrategy({
  expandedPieces,
  plate,
  kerfCm,
  trimCm,
  remnantTrimBufferCm,
  minRemnantCm,
  remnants,
  useRemnants,
  defaultLot,
  warehousePolicy,
  sortRule,
  splitRule,
}) {
  const ordered = sortPieces(expandedPieces, sortRule);
  const unplaced = [];
  const stepCounter = {
    value: 0,
    next() {
      this.value += 1;
      return this.value;
    },
  };

  // Pre-seed candidate remnant bins sorted by area asc (tightest Best-Fit first!)
  const candidateRemnants = useRemnants
    ? [...remnants]
        .sort((a, b) => a.widthCm * a.heightCm - b.widthCm * b.heightCm)
        .map((r, idx) =>
          createSheetBin({
            index: idx,
            widthCm: r.widthCm,
            heightCm: r.heightCm,
            trimCm: 0,
            remnantTrimBufferCm,
            isRemnant: true,
            remnantId: r.id,
            label: `${r.id} (${r.widthCm}×${r.heightCm} cm Raf Artığı)`,
            priceTl: 0,
            batchLot: r.batchLot || defaultLot,
            daysInShelf: r.daysInShelf || 0,
            rackSlot: r.rackSlot || r.label || 'Dikey Raf',
            stackDepth: r.stackDepth || 1,
          })
        )
    : [];

  const activeNewSheets = [];

  for (const piece of ordered) {
    let bestChoice = null;

    // 1. Check compatible shelf remnants first (lot-safe + tightest Best-Fit + FIFO aging + stack depth cost)
    if (useRemnants) {
      for (const bin of candidateRemnants) {
        if (!isLotCompatible(piece, bin)) continue;
        for (let rIdx = 0; rIdx < bin.freeRects.length; rIdx += 1) {
          const rect = bin.freeRects[rIdx];
          const orientations = getCandidateOrientations(piece, rect);
          for (const opt of orientations) {
            const usedBonus = bin.placed.length > 0 ? -500000 : 0;
            const fifoAgingBonus = bin.daysInShelf >= 30 ? -65000 : -bin.daysInShelf * 1000;
            const warehouseDrainBonus =
              warehousePolicy?.regime !== 'NORMAL' && bin.daysInShelf >= 30 ? -85000 : 0;
            const stackDepthPenalty = Math.max(0, bin.stackDepth - 1) * 18000;
            const leftoverAreaPenalty = (rect.w * rect.h - opt.w * opt.h) * 20;
            const score =
              usedBonus +
              fifoAgingBonus +
              warehouseDrainBonus +
              stackDepthPenalty +
              leftoverAreaPenalty +
              scoreFit(rect, opt.w, opt.h);
            if (!bestChoice || score < bestChoice.score) {
              bestChoice = { bin, rIdx, opt, score };
            }
          }
        }
      }
    }

    // 2. If it did not fit any remnant, check already open new sheets
    if (!bestChoice) {
      for (const bin of activeNewSheets) {
        for (let rIdx = 0; rIdx < bin.freeRects.length; rIdx += 1) {
          const rect = bin.freeRects[rIdx];
          const orientations = getCandidateOrientations(piece, rect);
          for (const opt of orientations) {
            const score = scoreFit(rect, opt.w, opt.h);
            if (!bestChoice || score < bestChoice.score) {
              bestChoice = { bin, rIdx, opt, score };
            }
          }
        }
      }
    }

    // 3. Otherwise open a brand-new standard plate
    if (!bestChoice) {
      const freshBin = createSheetBin({
        index: activeNewSheets.length,
        widthCm: plate.widthCm,
        heightCm: plate.heightCm,
        trimCm,
        isRemnant: false,
        remnantId: null,
        label: `Yeni Plaka #${activeNewSheets.length + 1} (${plate.widthCm}×${plate.heightCm} cm)`,
        priceTl: plate.priceTl,
        batchLot: piece.preferredLot || defaultLot,
      });

      const rect = freshBin.freeRects[0];
      const orientations = getCandidateOrientations(piece, rect);
      if (orientations.length === 0) {
        unplaced.push(piece);
        continue;
      }
      orientations.sort((a, b) => scoreFit(rect, a.w, a.h) - scoreFit(rect, b.w, b.h));
      activeNewSheets.push(freshBin);
      bestChoice = { bin: freshBin, rIdx: 0, opt: orientations[0], score: 0 };
    }

    const { bin, rIdx, opt } = bestChoice;
    const rect = bin.freeRects[rIdx];
    const partArea = opt.w * opt.h;
    const needsMicroTab = partArea < 1600 || Math.min(opt.w, opt.h) < 28;
    const px = +rect.x.toFixed(3);
    const py = +rect.y.toFixed(3);
    const pw = +opt.w.toFixed(3);
    const ph = +opt.h.toFixed(3);
    const microTabPoints = needsMicroTab
      ? [
          { x: +(px + pw / 2).toFixed(2), y: +py.toFixed(2) },
          { x: +(px + pw / 2).toFixed(2), y: +(py + ph).toFixed(2) },
        ]
      : [];
    const placedItem = {
      ...piece,
      x: px,
      y: py,
      placedW: pw,
      placedH: ph,
      rotated: opt.rotated,
      sheetLot: bin.batchLot,
      needsMicroTab,
      microTabPoints,
    };
    bin.placed.push(placedItem);

    const { newRects, cuts } = splitFreeRect(
      rect,
      opt.w,
      opt.h,
      kerfCm,
      splitRule,
      bin.index,
      `${piece.name} (${piece.customer})`,
      stepCounter
    );
    bin.freeRects.splice(rIdx, 1, ...newRects);
    bin.cutSteps.push(...cuts);
  }

  // Keep only remnants that actually received >= 1 piece, then append new sheets
  const usedRemnants = candidateRemnants.filter((b) => b.placed.length > 0);
  const allSheets = [...usedRemnants, ...activeNewSheets];

  // Re-index sheets & cut steps cleanly per sheet and extract clean remnants
  let totalSheetAreaCm2 = 0;
  let totalUsedAreaCm2 = 0;
  let totalCleanRemnantAreaCm2 = 0;
  let largestRemnantAreaCm2 = 0;
  const generatedRemnants = [];

  allSheets.forEach((sheet, idx) => {
    sheet.index = idx;
    if (!sheet.isRemnant) {
      const newPlateNumber = idx - usedRemnants.length + 1;
      sheet.label = `Yeni Plaka #${newPlateNumber} (${sheet.widthCm}×${sheet.heightCm} cm)`;
    }
    sheet.cutSteps.forEach((step, sIdx) => {
      step.sheetIndex = idx;
      step.localStepNo = sIdx + 1;
    });

    // Safe inside-out cut order: smallest pieces first while vacuum holds sheet rigid
    const byAreaAsc = [...sheet.placed].sort((a, b) => a.placedW * a.placedH - b.placedW * b.placedH);
    byAreaAsc.forEach((p, cIdx) => {
      p.cutOrder = cIdx + 1;
      p.sheetLabel = sheet.label;
    });

    const sheetArea = sheet.widthCm * sheet.heightCm;
    const usedArea = sheet.placed.reduce((acc, p) => acc + p.placedW * p.placedH, 0);
    const cleanRects = [];
    const scrapRects = [];

    for (const r of sheet.freeRects) {
      if (r.w >= minRemnantCm - EPS && r.h >= minRemnantCm - EPS) {
        const area = r.w * r.h;
        totalCleanRemnantAreaCm2 += area;
        if (area > largestRemnantAreaCm2) largestRemnantAreaCm2 = area;
        const cleanObj = {
          x: +r.x.toFixed(2),
          y: +r.y.toFixed(2),
          w: +r.w.toFixed(1),
          h: +r.h.toFixed(1),
          areaCm2: Math.round(area),
          fromSheetLabel: sheet.label,
          batchLot: sheet.batchLot,
        };
        cleanRects.push(cleanObj);
        generatedRemnants.push(cleanObj);
      } else if (r.w > 0.5 && r.h > 0.5) {
        scrapRects.push({
          x: +r.x.toFixed(2),
          y: +r.y.toFixed(2),
          w: +r.w.toFixed(2),
          h: +r.h.toFixed(2),
        });
      }
    }

    sheet.cleanRemnants = cleanRects;
    sheet.scrapRects = scrapRects;
    sheet.lastCutIsRemnantSeparator = cleanRects.length > 0;
    sheet.microTabCount = sheet.placed.filter((p) => p.needsMicroTab).length;
    sheet.utilizationPct = sheetArea > 0 ? +((usedArea / sheetArea) * 100).toFixed(1) : 0;
    sheet.trueScrapPct = sheetArea > 0 ? +(((sheetArea - usedArea - cleanRects.reduce((s, c) => s + c.w * c.h, 0)) / sheetArea) * 100).toFixed(1) : 0;

    totalSheetAreaCm2 += sheetArea;
    totalUsedAreaCm2 += usedArea;
  });

  // Urgent customer completion timeline (which sheet finishes each customer's order 100%)
  const timelineMap = new Map();
  allSheets.forEach((sheet, idx) => {
    for (const p of sheet.placed) {
      const prev = timelineMap.get(p.customer) || {
        customer: p.customer,
        priority: p.priority || 2,
        dueDate: p.dueDate || 'Planlı sevkiyat',
        stagingArea: p.stagingArea || `Palet · ${p.customer}`,
        pieceCount: 0,
        sheetNos: new Set(),
        completedAtSheetNo: 0,
      };
      prev.pieceCount += 1;
      prev.priority = Math.min(prev.priority, p.priority || 2);
      prev.sheetNos.add(idx + 1);
      prev.completedAtSheetNo = Math.max(prev.completedAtSheetNo, idx + 1);
      timelineMap.set(p.customer, prev);
    }
  });
  const projectCompletionTimeline = Array.from(timelineMap.values())
    .map((item) => ({
      ...item,
      sheetNos: Array.from(item.sheetNos).sort((a, b) => a - b),
      isUrgent: item.priority === 1,
    }))
    .sort((a, b) => a.priority - b.priority || a.completedAtSheetNo - b.completedAtSheetNo);

  const newPlatesCount = activeNewSheets.length;
  const remnantsUsedCount = usedRemnants.length;
  const totalHandlingCostTl = usedRemnants.reduce((s, r) => s + (r.handlingCostTl || 0), 0);
  const newPlatesCostTl = newPlatesCount * plate.priceTl;
  const wasteAreaCm2 = Math.max(0, totalSheetAreaCm2 - totalUsedAreaCm2);
  const netScrapAreaCm2 = Math.max(0, wasteAreaCm2 - totalCleanRemnantAreaCm2);
  const grossWastePct = totalSheetAreaCm2 > 0 ? +((wasteAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0;
  const trueScrapPct = totalSheetAreaCm2 > 0 ? +((netScrapAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0;

  return {
    strategy: `${sortRule}/${splitRule}`,
    sheets: allSheets,
    unplaced,
    newPlatesCount,
    remnantsUsedCount,
    usedRemnantIds: usedRemnants.map((r) => r.remnantId),
    newPlatesCostTl,
    totalHandlingCostTl,
    totalSheetAreaCm2,
    totalUsedAreaCm2,
    totalCleanRemnantAreaCm2,
    largestRemnantAreaCm2,
    wasteAreaCm2,
    netScrapAreaCm2,
    grossWastePct,
    trueScrapPct,
    generatedRemnants,
    projectCompletionTimeline,
  };
}

export function packGuillotine({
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
  optimizationMode = 'min-plates', // 'min-plates' | 'clean-remnant'
}) {
  const expandedPieces = expandParts(parts, defaultLot);
  const effectiveMinRemnant = warehousePolicy ? warehousePolicy.effectiveMinRemnantCm : minRemnantCm;
  const usablePlateArea = Math.max(1, (plate.widthCm - 2 * trimCm) * (plate.heightCm - 2 * trimCm));
  const totalPartsAreaCm2 = expandedPieces.reduce((acc, p) => acc + p.widthCm * p.heightCm, 0);
  const theoreticalMinPlates = totalPartsAreaCm2 > 0 ? Math.ceil(totalPartsAreaCm2 / usablePlateArea) : 0;

  if (expandedPieces.length === 0) {
    return {
      strategy: 'empty',
      sheets: [],
      unplaced: [],
      newPlatesCount: 0,
      remnantsUsedCount: 0,
      usedRemnantIds: [],
      newPlatesCostTl: 0,
      totalHandlingCostTl: 0,
      totalSheetAreaCm2: 0,
      totalUsedAreaCm2: 0,
      totalCleanRemnantAreaCm2: 0,
      largestRemnantAreaCm2: 0,
      wasteAreaCm2: 0,
      netScrapAreaCm2: 0,
      grossWastePct: 0,
      trueScrapPct: 0,
      generatedRemnants: [],
      projectCompletionTimeline: [],
      theoreticalMinPlates: 0,
      matchesLowerBound: true,
      totalPiecesCount: 0,
    };
  }

  const sortRules = ['area-desc', 'max-side-desc', 'height-desc', 'perimeter-desc'];
  const splitRules = ['longer-leftover', 'shorter-leftover', 'shorter-axis'];

  const candidates = [];
  for (const sortRule of sortRules) {
    for (const splitRule of splitRules) {
      candidates.push(
        runSingleStrategy({
          expandedPieces,
          plate,
          kerfCm,
          trimCm,
          remnantTrimBufferCm,
          minRemnantCm: effectiveMinRemnant,
          remnants,
          useRemnants,
          defaultLot,
          warehousePolicy,
          sortRule,
          splitRule,
        })
      );
    }
  }

  const pickBest = (mode) => {
    let best = null;
    for (const candidate of candidates) {
      if (!best) {
        best = candidate;
        continue;
      }

      const betterUnplaced = candidate.unplaced.length < best.unplaced.length;
      const sameUnplaced = candidate.unplaced.length === best.unplaced.length;

      if (mode === 'clean-remnant') {
        // Clean-remnant trade-off: prioritize largest reusable rectangular remnant & lowest true scrap
        // (allows at most +1 extra plate if it yields substantially cleaner remnant / lower true scrap)
        const withinPlateCap = sameUnplaced && candidate.newPlatesCount <= best.newPlatesCount + 1;
        const betterTrueScrap = withinPlateCap && candidate.trueScrapPct < best.trueScrapPct - 0.5;
        const similarTrueScrap =
          sameUnplaced && Math.abs(candidate.trueScrapPct - best.trueScrapPct) <= 0.5;
        const muchLargerRemnant =
          similarTrueScrap &&
          candidate.newPlatesCount <= best.newPlatesCount + 1 &&
          candidate.largestRemnantAreaCm2 > best.largestRemnantAreaCm2 + 500;
        const tieBreakPlates =
          similarTrueScrap &&
          Math.abs(candidate.largestRemnantAreaCm2 - best.largestRemnantAreaCm2) <= 500 &&
          candidate.newPlatesCount < best.newPlatesCount;

        if (betterUnplaced || betterTrueScrap || muchLargerRemnant || tieBreakPlates) {
          best = candidate;
        }
      } else {
        // Default min-plates mode: fewest unplaced, fewest new plates paid for; secondary: lowest gross waste, largest single clean remnant
        const betterPlates = sameUnplaced && candidate.newPlatesCount < best.newPlatesCount;
        const samePlates = sameUnplaced && candidate.newPlatesCount === best.newPlatesCount;
        const betterWaste = samePlates && candidate.grossWastePct < best.grossWastePct - 0.1;
        const sameWaste = samePlates && Math.abs(candidate.grossWastePct - best.grossWastePct) <= 0.1;
        const betterRemnant = sameWaste && candidate.largestRemnantAreaCm2 > best.largestRemnantAreaCm2;

        if (betterUnplaced || betterPlates || betterWaste || betterRemnant) {
          best = candidate;
        }
      }
    }
    return best;
  };

  const best = pickBest(optimizationMode);

  // Lower bound check (valid against new plates when no remnants used, or total equivalent plates)
  const matchesLowerBound = best.newPlatesCount <= theoreticalMinPlates && best.unplaced.length === 0;

  return {
    ...best,
    optimizationMode,
    theoreticalMinPlates,
    matchesLowerBound,
    totalPiecesCount: expandedPieces.length,
  };
}

/**
 * 3'lü Karşılaştırmalı Tam Optimizasyon:
 * 1) Klasik (Her müşteri ayrı kesilir, artık rafı yok)
 * 2) Havuzlu (Çoklu müşteri birleşik, sıfır plaka)
 * 3) Ariad Tam Optimal (Önce Dijital Artık Rafı + Çoklu Müşteri Havuzlama)
 */
export function runFullOptimization({
  parts,
  material,
  plate,
  remnants = [],
  enablePooling = true,
  enableRemnants = true,
  optimizationMode = 'min-plates',
  kerfCmOverride = null,
  trimCmOverride = null,
  warehouseSettings = DEFAULT_WAREHOUSE_SETTINGS,
}) {
  const kerfCm = kerfCmOverride ?? material.kerfCm;
  const trimCm = trimCmOverride ?? material.trimCm;
  const defaultLot = material.defaultLot || 'LOT-2026-A1';
  const matchingRemnants = remnants.filter((r) => r.materialId === material.id);
  const warehousePolicy = evaluateWarehousePolicy(remnants, warehouseSettings, material.minRemnantCm);
  const effectiveUseRemnants = enableRemnants || warehousePolicy.forceDrainRemnants;

  // Group parts by customer
  const customerMap = new Map();
  for (const part of parts) {
    const key = (part.customer || 'Genel Sipariş').trim();
    if (!customerMap.has(key)) customerMap.set(key, []);
    customerMap.get(key).push(part);
  }
  const customerNames = Array.from(customerMap.keys());

  // 1. Baseline: every customer cut separately, no remnants
  let baselinePlates = 0;
  let baselineSheetArea = 0;
  let baselineUsedArea = 0;
  const baselineByCustomer = {};

  for (const cust of customerNames) {
    const res = packGuillotine({
      parts: customerMap.get(cust),
      plate,
      kerfCm,
      trimCm,
      minRemnantCm: material.minRemnantCm,
      remnants: [],
      useRemnants: false,
    });
    baselinePlates += res.newPlatesCount;
    baselineSheetArea += res.totalSheetAreaCm2;
    baselineUsedArea += res.totalUsedAreaCm2;
    baselineByCustomer[cust] = {
      plates: res.newPlatesCount,
      costTl: res.newPlatesCostTl,
      usedAreaCm2: res.totalUsedAreaCm2,
      wastePct: res.grossWastePct,
    };
  }

  const baselineCostTl = baselinePlates * plate.priceTl;
  const baselineWastePct =
    baselineSheetArea > 0 ? +(((baselineSheetArea - baselineUsedArea) / baselineSheetArea) * 100).toFixed(1) : 0;

  // 2. Active plan according to user toggles (pooling, remnants, optimizationMode)
  let activePlan;
  let comparisonPlans = null;
  if (enablePooling) {
    const minPlatesPlan = packGuillotine({
      parts,
      plate,
      kerfCm,
      trimCm,
      remnantTrimBufferCm: warehousePolicy.remnantTrimBufferCm,
      minRemnantCm: material.minRemnantCm,
      remnants: matchingRemnants,
      useRemnants: effectiveUseRemnants,
      defaultLot,
      warehousePolicy,
      optimizationMode: 'min-plates',
    });
    const cleanRemnantPlan = packGuillotine({
      parts,
      plate,
      kerfCm,
      trimCm,
      remnantTrimBufferCm: warehousePolicy.remnantTrimBufferCm,
      minRemnantCm: material.minRemnantCm,
      remnants: matchingRemnants,
      useRemnants: effectiveUseRemnants,
      defaultLot,
      warehousePolicy,
      optimizationMode: 'clean-remnant',
    });
    comparisonPlans = { minPlates: minPlatesPlan, cleanRemnant: cleanRemnantPlan };
    activePlan = optimizationMode === 'clean-remnant' ? cleanRemnantPlan : minPlatesPlan;
  } else {
    // Cut each customer separately, optionally using remnants sequentially
    let remainingRemnants = [...matchingRemnants];
    const combinedSheets = [];
    const combinedUnplaced = [];
    const combinedGeneratedRemnants = [];
    const usedRemnantIds = [];
    let newPlatesCount = 0;
    let totalHandlingCostTl = 0;
    let totalSheetAreaCm2 = 0;
    let totalUsedAreaCm2 = 0;
    let totalCleanRemnantAreaCm2 = 0;
    let totalPiecesCount = 0;

    for (const cust of customerNames) {
      const res = packGuillotine({
        parts: customerMap.get(cust),
        plate,
        kerfCm,
        trimCm,
        remnantTrimBufferCm: warehousePolicy.remnantTrimBufferCm,
        minRemnantCm: material.minRemnantCm,
        remnants: remainingRemnants,
        useRemnants: effectiveUseRemnants,
        defaultLot,
        warehousePolicy,
        optimizationMode,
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
      totalHandlingCostTl += res.totalHandlingCostTl || 0;
      totalSheetAreaCm2 += res.totalSheetAreaCm2;
      totalUsedAreaCm2 += res.totalUsedAreaCm2;
      totalCleanRemnantAreaCm2 += res.totalCleanRemnantAreaCm2;
      totalPiecesCount += res.totalPiecesCount;
    }

    const usablePlateArea = Math.max(1, (plate.widthCm - 2 * trimCm) * (plate.heightCm - 2 * trimCm));
    const theoreticalMinPlates = totalUsedAreaCm2 > 0 ? Math.ceil(totalUsedAreaCm2 / usablePlateArea) : 0;
    const wasteAreaCm2 = Math.max(0, totalSheetAreaCm2 - totalUsedAreaCm2);
    const netScrapAreaCm2 = Math.max(0, wasteAreaCm2 - totalCleanRemnantAreaCm2);

    activePlan = {
      strategy: 'separate-per-customer',
      optimizationMode,
      sheets: combinedSheets,
      unplaced: combinedUnplaced,
      newPlatesCount,
      remnantsUsedCount: usedRemnantIds.length,
      usedRemnantIds,
      newPlatesCostTl: newPlatesCount * plate.priceTl,
      totalHandlingCostTl,
      totalSheetAreaCm2,
      totalUsedAreaCm2,
      totalCleanRemnantAreaCm2,
      largestRemnantAreaCm2: combinedGeneratedRemnants.reduce((m, r) => Math.max(m, r.areaCm2), 0),
      wasteAreaCm2,
      netScrapAreaCm2,
      grossWastePct: totalSheetAreaCm2 > 0 ? +((wasteAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0,
      trueScrapPct: totalSheetAreaCm2 > 0 ? +((netScrapAreaCm2 / totalSheetAreaCm2) * 100).toFixed(1) : 0,
      generatedRemnants: combinedGeneratedRemnants,
      projectCompletionTimeline: [],
      theoreticalMinPlates,
      matchesLowerBound: newPlatesCount <= theoreticalMinPlates && combinedUnplaced.length === 0,
      totalPiecesCount,
    };
  }

  // Savings calculation (including scrap resale value adjustment for metal/ACP)
  const plateAreaM2 = (plate.widthCm * plate.heightCm) / 10000;
  const savedPlates = Math.max(0, baselinePlates - activePlan.newPlatesCount);
  const grossSavedTl = savedPlates * plate.priceTl;
  const scrapCreditBaselineTl = Math.round(((baselineSheetArea - baselineUsedArea) / 10000) * material.scrapValuePerM2);
  const scrapCreditActiveTl = Math.round((activePlan.netScrapAreaCm2 / 10000) * material.scrapValuePerM2);
  const netSavedTl = Math.max(0, baselineCostTl - scrapCreditBaselineTl - (activePlan.newPlatesCostTl - scrapCreditActiveTl));
  const savedCo2Kg = +(savedPlates * plateAreaM2 * material.co2KgPerM2).toFixed(1);
  const equivalentTrees = +(savedCo2Kg / 21).toFixed(1); // ~21 kg CO2/year per mature tree

  // Fair customer cost allocation (proportional to actual used part area)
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
    optimizationMode,
    comparisonPlans,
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
      wasteDropPoints: +(baselineWastePct - activePlan.grossWastePct).toFixed(1),
      savedCo2Kg,
      equivalentTrees,
    },
    customerBreakdown,
  };
}
