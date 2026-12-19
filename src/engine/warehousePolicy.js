/**
 * Depo kapasitesi ve doluluk bazlı dinamik artık politikası.
 * Doluluk %70 -> DRAIN (eritme), %85 -> CRITICAL (yeni artık frenleme).
 */

const STORAGE_KEY = 'ariad_warehouse_policy_v1';

export const DEFAULT_WAREHOUSE_SETTINGS = {
  maxRemnantCount: 12,
  maxRemnantAreaM2: 14,
  drainThresholdPct: 70,
  criticalThresholdPct: 85,
  remnantTrimBufferCm: 0.3, // 3 mm artık kenar sıfırlama payı
};

export function loadWarehouseSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_WAREHOUSE_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_WAREHOUSE_SETTINGS };
  } catch {
    return { ...DEFAULT_WAREHOUSE_SETTINGS };
  }
}

export function saveWarehouseSettings(settings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function evaluateWarehousePolicy(remnants = [], settings = DEFAULT_WAREHOUSE_SETTINGS, baseMinCm = 40) {
  const cfg = { ...DEFAULT_WAREHOUSE_SETTINGS, ...settings };
  const activeCount = remnants.length;
  const activeAreaM2 = +(remnants.reduce((s, r) => s + (r.widthCm * r.heightCm) / 10000, 0)).toFixed(2);
  const agedCount = remnants.filter((r) => (Number(r.daysInShelf) || 0) >= 30).length;
  const occupancyPct = +Math.max((activeCount / cfg.maxRemnantCount) * 100, (activeAreaM2 / cfg.maxRemnantAreaM2) * 100).toFixed(1);

  const isCritical = occupancyPct >= cfg.criticalThresholdPct;
  const isDrain = !isCritical && occupancyPct >= cfg.drainThresholdPct;
  const regime = isCritical ? 'CRITICAL' : isDrain ? 'DRAIN' : 'NORMAL';
  const multiplier = isCritical ? 1.4 : isDrain ? 1.15 : 1.0;

  return {
    regime,
    regimeLabel: isCritical ? 'Kritik doluluk · Eritme aktif' : isDrain ? 'Yüksek doluluk · Depo eritme' : 'Normal kapasite',
    activeCount,
    maxCount: cfg.maxRemnantCount,
    activeAreaM2,
    maxAreaM2: cfg.maxRemnantAreaM2,
    occupancyPct,
    agedCount,
    remnantTrimBufferCm: cfg.remnantTrimBufferCm,
    effectiveMinRemnantCm: Math.round(baseMinCm * multiplier),
  };
}
