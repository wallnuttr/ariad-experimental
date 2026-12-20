import { INITIAL_REMNANTS } from '../data/presets.js';

const STORAGE_KEY = 'ariad_experimental_remnants_v4';
const SAVED_PLANS_KEY = 'ariad_experimental_saved_plans_v4';

export function loadRemnants() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...INITIAL_REMNANTS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return [...INITIAL_REMNANTS];
}

export function saveRemnants(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadSavedPlanSignatures() {
  try {
    const raw = window.localStorage.getItem(SAVED_PLANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return [];
}

export function savePlanSignatures(list) {
  try {
    window.localStorage.setItem(SAVED_PLANS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function resetRemnants() {
  saveRemnants(INITIAL_REMNANTS);
  savePlanSignatures([]);
  return [...INITIAL_REMNANTS];
}

export function nextRemnantCode(existingList) {
  const nums = existingList
    .map((r) => {
      const m = String(r.id).match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : 100;
    })
    .filter((n) => !Number.isNaN(n));
  const maxNum = nums.length > 0 ? Math.max(...nums) : 400;
  return `ART-${maxNum + 1}`;
}

export function buildOrderSignature({ materialId, plateId, kerfCm, trimCm, enablePooling, enableRemnants, cuttingMode = 'guillotine', parts }) {
  const partSig = parts
    .map((p) => `${p.customer}|${p.name}|${p.shapeType || 'rect'}|${p.widthCm}x${p.heightCm}|${p.qty}|${p.grainLock ? 1 : 0}`)
    .sort()
    .join(';');
  return `${cuttingMode}|${materialId}|${plateId}|${kerfCm}|${trimCm}|${enablePooling ? 1 : 0}|${enableRemnants ? 1 : 0}|${partSig}`;
}

export function commitGeneratedRemnants({
  existingRemnants,
  savedPlanSignatures,
  planSignature,
  orderSignature,
  material,
  generatedRemnants,
}) {
  if (!generatedRemnants || generatedRemnants.length === 0) {
    return { added: [], nextRemnants: existingRemnants, nextSignatures: savedPlanSignatures, alreadySaved: false };
  }
  if (savedPlanSignatures.includes(planSignature)) {
    return { added: [], nextRemnants: existingRemnants, nextSignatures: savedPlanSignatures, alreadySaved: true };
  }

  const nextRemnants = [...existingRemnants];
  const added = [];
  for (const rem of generatedRemnants) {
    const code = nextRemnantCode(nextRemnants);
    const entry = {
      id: code,
      materialId: material.id,
      label: `Kesimden kayıt · ${material.name}`,
      batchLot: rem.batchLot || material.defaultLot || 'LOT-2026-A1',
      widthCm: rem.w,
      heightCm: rem.h,
      daysInShelf: 0,
      sourceJob: rem.fromSheetLabel,
      createdFromOrderSignature: orderSignature,
    };
    nextRemnants.unshift(entry);
    added.push(entry);
  }

  return {
    added,
    nextRemnants,
    nextSignatures: [...savedPlanSignatures, planSignature],
    alreadySaved: false,
  };
}
