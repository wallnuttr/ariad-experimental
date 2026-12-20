import { packGuillotine } from './guillotine.js';

/**
 * Akıllı Satın Alma: Seçili malzemenin piyasadaki 3 standart plaka ebadını paralel yarıştırır.
 */
export function runPlateSizeComparison({ parts, material, remnants, enableRemnants, kerfCm, trimCm }) {
  const matchingRemnants = remnants.filter((r) => r.materialId === material.id);

  const results = material.plateSizes.map((plate) => {
    const packed = packGuillotine({
      parts,
      plate,
      kerfCm: kerfCm ?? material.kerfCm,
      trimCm: trimCm ?? material.trimCm,
      minRemnantCm: material.minRemnantCm,
      remnants: matchingRemnants,
      useRemnants: enableRemnants,
    });

    const netScrapCostCredit = Math.round((packed.netScrapAreaCm2 / 10000) * material.scrapValuePerM2);
    const netMaterialCostTl = Math.max(0, packed.newPlatesCostTl - netScrapCostCredit);

    return {
      plate,
      feasible: packed.unplaced.length === 0,
      unplacedCount: packed.unplaced.length,
      newPlatesCount: packed.newPlatesCount,
      remnantsUsedCount: packed.remnantsUsedCount,
      grossWastePct: packed.grossWastePct,
      trueScrapPct: packed.trueScrapPct,
      totalCostTl: packed.newPlatesCostTl,
      netMaterialCostTl,
    };
  });

  const feasibleResults = results.filter((r) => r.feasible);
  const best =
    feasibleResults.length > 0
      ? feasibleResults.reduce((min, cur) =>
          cur.netMaterialCostTl < min.netMaterialCostTl ||
          (cur.netMaterialCostTl === min.netMaterialCostTl && cur.grossWastePct < min.grossWastePct)
            ? cur
            : min
        )
      : null;

  return results.map((r) => ({
    ...r,
    isBest: best ? r.plate.id === best.plate.id : false,
    deltaFromBestTl: best && r.feasible ? r.netMaterialCostTl - best.netMaterialCostTl : null,
  }));
}

/**
 * Proaktif "2 cm Kuralı" Tasarım Esnekliği Uyarıcısı:
 * Son yeni plaka düşük doluluktaysa veya sadece birkaç parça taşıyorsa,
 * kritik parçalardan birini <= 3 cm kısaltmanın (veya desen kilidini açmanın)
 * toplam plaka sayısını >= 1 düşürüp düşürmediğini deterministik olarak test eder.
 */
export function findDesignFlexibilityOpportunity({
  parts,
  material,
  plate,
  remnants,
  enableRemnants,
  currentResult,
  kerfCm,
  trimCm,
}) {
  if (!currentResult || currentResult.newPlatesCount <= 1 || parts.length === 0) {
    return null;
  }

  const matchingRemnants = remnants.filter((r) => r.materialId === material.id);
  const basePlates = currentResult.newPlatesCount;
  const newSheets = currentResult.sheets.filter((s) => !s.isRemnant);
  if (newSheets.length === 0) return null;

  // Inspect candidate parts (prioritize parts placed on the least-utilized new sheet, plus largest parts)
  const leastUsedSheet = [...newSheets].sort((a, b) => a.utilizationPct - b.utilizationPct)[0];
  const priorityPartIds = new Set(leastUsedSheet.placed.map((p) => p.partId));
  const candidateParts = [
    ...parts.filter((p) => priorityPartIds.has(p.id)),
    ...parts.filter((p) => !priorityPartIds.has(p.id)),
  ].slice(0, 12);

  const deltasCm = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
  let bestOpportunity = null;

  for (const targetPart of candidateParts) {
    for (const axis of ['widthCm', 'heightCm']) {
      for (const delta of deltasCm) {
        const newVal = +(Number(targetPart[axis]) - delta).toFixed(1);
        if (newVal < 15) continue;

        const modifiedParts = parts.map((p) => (p.id === targetPart.id ? { ...p, [axis]: newVal } : p));
        const trial = packGuillotine({
          parts: modifiedParts,
          plate,
          kerfCm: kerfCm ?? material.kerfCm,
          trimCm: trimCm ?? material.trimCm,
          minRemnantCm: material.minRemnantCm,
          remnants: matchingRemnants,
          useRemnants: enableRemnants,
        });

        if (trial.unplaced.length === 0 && trial.newPlatesCount < basePlates) {
          const platesSaved = basePlates - trial.newPlatesCount;
          const moneySavedTl = platesSaved * plate.priceTl;
          const wasteDrop = +(currentResult.grossWastePct - trial.grossWastePct).toFixed(1);

          // Pick smallest dimension tweak that saves the most plates
          if (
            !bestOpportunity ||
            platesSaved > bestOpportunity.platesSaved ||
            (platesSaved === bestOpportunity.platesSaved && delta < bestOpportunity.deltaCm)
          ) {
            bestOpportunity = {
              type: 'dimension',
              partId: targetPart.id,
              partName: targetPart.name,
              customer: targetPart.customer,
              axis,
              axisLabel: axis === 'widthCm' ? 'Genişlik' : 'Yükseklik',
              oldValueCm: Number(targetPart[axis]),
              newValueCm: newVal,
              deltaCm: delta,
              platesSaved,
              moneySavedTl,
              wasteDrop,
              newPlatesCount: trial.newPlatesCount,
              newWastePct: trial.grossWastePct,
            };
          }
          break; // Found smallest working delta on this axis
        }
      }
    }

    // Also test unlocking grain direction on this single part if currently locked
    if (targetPart.grainLock) {
      const modifiedParts = parts.map((p) => (p.id === targetPart.id ? { ...p, grainLock: false } : p));
      const trial = packGuillotine({
        parts: modifiedParts,
        plate,
        kerfCm: kerfCm ?? material.kerfCm,
        trimCm: trimCm ?? material.trimCm,
        minRemnantCm: material.minRemnantCm,
        remnants: matchingRemnants,
        useRemnants: enableRemnants,
      });

      if (trial.unplaced.length === 0 && trial.newPlatesCount < basePlates) {
        const platesSaved = basePlates - trial.newPlatesCount;
        if (!bestOpportunity || platesSaved > bestOpportunity.platesSaved) {
          bestOpportunity = {
            type: 'grain-unlock',
            partId: targetPart.id,
            partName: targetPart.name,
            customer: targetPart.customer,
            platesSaved,
            moneySavedTl: platesSaved * plate.priceTl,
            wasteDrop: +(currentResult.grossWastePct - trial.grossWastePct).toFixed(1),
            newPlatesCount: trial.newPlatesCount,
            newWastePct: trial.grossWastePct,
            deltaCm: 0,
          };
        }
      }
    }
  }

  return bestOpportunity;
}
