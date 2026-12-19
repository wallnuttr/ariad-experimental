import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_SCENARIOS, INITIAL_REMNANTS, getMaterialById, getPlateById } from '../src/data/presets.js';
import { runFullOptimization } from '../src/engine/guillotine.js';
import { runPlateSizeComparison, findDesignFlexibilityOpportunity } from '../src/engine/advisor.js';
import { parseOrderTextLocally } from '../src/engine/localParser.js';
import { buildOrderSignature, commitGeneratedRemnants } from '../src/engine/remnants.js';
import { evaluateWarehousePolicy } from '../src/engine/warehousePolicy.js';
import { generatePlanDxf } from '../src/engine/dxfExport.js';
import { createAppServer } from '../server.mjs';

const EPS = 1e-3;

function assertValidSheetGeometry(sheet, kerfCm) {
  const { widthCm, heightCm, trimCm, placed } = sheet;

  for (const p of placed) {
    assert.ok(p.x >= trimCm - EPS, `${p.uid} left edge violates trim`);
    assert.ok(p.y >= trimCm - EPS, `${p.uid} top edge violates trim`);
    assert.ok(p.x + p.placedW <= widthCm - trimCm + EPS, `${p.uid} right edge exceeds plate`);
    assert.ok(p.y + p.placedH <= heightCm - trimCm + EPS, `${p.uid} bottom edge exceeds plate`);

    if (p.grainLock) {
      assert.equal(p.rotated, false, `${p.uid} rotated despite grainLock=true`);
    }
  }

  // Pairwise non-overlap + kerf separation check
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = i + 1; j < placed.length; j += 1) {
      const a = placed[i];
      const b = placed[j];
      const sepX = a.x + a.placedW + kerfCm <= b.x + EPS || b.x + b.placedW + kerfCm <= a.x + EPS;
      const sepY = a.y + a.placedH + kerfCm <= b.y + EPS || b.y + b.placedH + kerfCm <= a.y + EPS;
      assert.ok(sepX || sepY, `Overlap/kerf violation between ${a.uid} and ${b.uid} on ${sheet.label}`);
    }
  }
}

test('All 3 demo scenarios have zero overlaps, zero out-of-bounds, strict grainLock, and valid cutSteps', () => {
  for (const sc of DEMO_SCENARIOS) {
    const material = getMaterialById(sc.materialId);
    const plate = getPlateById(material, sc.plateId);

    const res = runFullOptimization({
      parts: sc.parts,
      material,
      plate,
      remnants: INITIAL_REMNANTS,
      enablePooling: true,
      enableRemnants: true,
    });

    assert.equal(res.active.unplaced.length, 0, `${sc.id} should place all pieces`);
    assert.ok(res.active.sheets.length > 0, `${sc.id} should produce sheets`);

    for (const sheet of res.active.sheets) {
      assertValidSheetGeometry(sheet, res.kerfCm);
      assert.ok(sheet.cutSteps.length > 0, `${sheet.label} should emit guillotine cut steps`);
    }
  }
});

test('Scenario 1 (MDFLAM) strictly beats baseline via pooling + remnant shelf burning', () => {
  const sc = DEMO_SCENARIOS[0];
  const material = getMaterialById(sc.materialId);
  const plate = getPlateById(material, sc.plateId);

  const res = runFullOptimization({
    parts: sc.parts,
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enablePooling: true,
    enableRemnants: true,
  });

  console.log(
    `[Scenario 1] Baseline: ${res.baseline.plates} plates (${res.baseline.costTl} TL) -> Ariad: ${res.active.newPlatesCount} new plates + ${res.active.remnantsUsedCount} remnants (${res.active.newPlatesCostTl} TL), Net Saved: ${res.savings.netSavedTl} TL`
  );

  assert.ok(res.active.remnantsUsedCount >= 1, 'Should burn at least 1 shelf remnant');
  assert.ok(res.savings.savedPlates >= 2, `Should save at least 2 plates vs baseline, saved ${res.savings.savedPlates}`);
  assert.ok(res.savings.netSavedTl > 0, 'Should yield positive TL savings');
});

test('Proactive 2 cm Rule advisor detects an actionable opportunity and genuinely reduces plate count', () => {
  const sc = DEMO_SCENARIOS[0];
  const material = getMaterialById(sc.materialId);
  const plate = getPlateById(material, sc.plateId);

  const res = runFullOptimization({
    parts: sc.parts,
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enablePooling: true,
    enableRemnants: true,
  });

  const opp = findDesignFlexibilityOpportunity({
    parts: sc.parts,
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enableRemnants: true,
    currentResult: res.active,
  });

  console.log('[2 cm Advisor]', opp);
  assert.ok(opp, 'Scenario 1 should surface a 2 cm design flexibility opportunity');
  assert.ok(opp.platesSaved >= 1, 'Applying opportunity must save at least 1 full plate');

  const updatedParts = sc.parts.map((p) => {
    if (p.id !== opp.partId) return p;
    if (opp.type === 'dimension') return { ...p, [opp.axis]: opp.newValueCm };
    return { ...p, grainLock: false };
  });

  const after = runFullOptimization({
    parts: updatedParts,
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enablePooling: true,
    enableRemnants: true,
  });

  assert.equal(after.active.newPlatesCount, res.active.newPlatesCount - opp.platesSaved);
});

test('Smart Purchasing plate size comparator evaluates all 3 sizes and picks an optimal winner', () => {
  const sc = DEMO_SCENARIOS[0];
  const material = getMaterialById(sc.materialId);
  const rows = runPlateSizeComparison({
    parts: sc.parts,
    material,
    remnants: INITIAL_REMNANTS,
    enableRemnants: true,
  });

  assert.equal(rows.length, 3);
  assert.equal(rows.filter((r) => r.isBest).length, 1);
});

test('Local Turkish WhatsApp order parser extracts customer, dimensions, qty, and grainLock', () => {
  const parts = parseOrderTextLocally(
    'Demir Ofis için 4 tane 72x180 yan dikme ve 6 adet 45x60 raf, döndürme serbest',
    true
  );
  assert.equal(parts.length, 2);
  assert.equal(parts[0].customer, 'Demir Ofis');
  assert.equal(parts[0].widthCm, 72);
  assert.equal(parts[0].heightCm, 180);
  assert.equal(parts[0].qty, 4);
  assert.equal(parts[0].grainLock, false);
  assert.equal(parts[1].qty, 6);
});

test('Remnant shelf commit prevents infinite duplicate saves on the same cut plan', () => {
  const sc = DEMO_SCENARIOS[0];
  const material = getMaterialById(sc.materialId);
  const plate = getPlateById(material, sc.plateId);

  const orderSig = buildOrderSignature({
    materialId: material.id,
    plateId: plate.id,
    kerfCm: material.kerfCm,
    trimCm: material.trimCm,
    enablePooling: true,
    enableRemnants: true,
    parts: sc.parts,
  });

  const res = runFullOptimization({
    parts: sc.parts,
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enablePooling: true,
    enableRemnants: true,
  });

  const planSig = `${orderSig}::${res.active.generatedRemnants.map((r) => `${r.w}x${r.h}`).join(',')}`;

  const first = commitGeneratedRemnants({
    existingRemnants: INITIAL_REMNANTS,
    savedPlanSignatures: [],
    planSignature: planSig,
    orderSignature: orderSig,
    material,
    generatedRemnants: res.active.generatedRemnants,
  });

  assert.equal(first.alreadySaved, false);
  assert.equal(first.added.length, res.active.generatedRemnants.length);
  assert.equal(first.nextRemnants.length, INITIAL_REMNANTS.length + res.active.generatedRemnants.length);

  // Clicking a second time on the exact same cut plan must be a strict no-op
  const second = commitGeneratedRemnants({
    existingRemnants: first.nextRemnants,
    savedPlanSignatures: first.nextSignatures,
    planSignature: planSig,
    orderSignature: orderSig,
    material,
    generatedRemnants: res.active.generatedRemnants,
  });

  assert.equal(second.alreadySaved, true);
  assert.equal(second.added.length, 0);
  assert.equal(second.nextRemnants.length, first.nextRemnants.length);
});

test('API proxy server serves /api/health and /api/ai/parse-order cleanly', async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);

    const parseRes = await fetch(`http://127.0.0.1:${port}/api/ai/parse-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Yılmaz Mutfak için 3 adet 60x120 kapak ve 2 tane 45x80 raf',
        defaultGrainLock: true,
      }),
    });
    assert.equal(parseRes.status, 200);
    const parseJson = await parseRes.json();
    assert.equal(parseJson.parts.length, 2);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Scenario 4 (Best-Fit 45x53) picks 50x60 remnant ART-104 instead of larger remnants or new plate', () => {
  const sc = DEMO_SCENARIOS.find((s) => s.id === 'best-fit-depot-50x60');
  assert.ok(sc);
  const material = getMaterialById(sc.materialId);
  const plate = getPlateById(material, sc.plateId);

  const res = runFullOptimization({
    parts: sc.parts,
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enablePooling: true,
    enableRemnants: true,
  });

  assert.equal(res.active.newPlatesCount, 0);
  assert.equal(res.active.remnantsUsedCount, 1);
  assert.equal(res.active.usedRemnantIds[0], 'ART-104');
});

test('Warehouse capacity policy transitions NORMAL -> DRAIN -> CRITICAL and raises minRemnantCm', () => {
  const normal = evaluateWarehousePolicy(INITIAL_REMNANTS, { maxRemnantCount: 20, maxRemnantAreaM2: 20 }, 40);
  assert.equal(normal.regime, 'NORMAL');
  assert.equal(normal.effectiveMinRemnantCm, 40);

  const critical = evaluateWarehousePolicy(INITIAL_REMNANTS, { maxRemnantCount: 8, maxRemnantAreaM2: 4 }, 40);
  assert.equal(critical.regime, 'CRITICAL');
  assert.ok(critical.effectiveMinRemnantCm > 40);
});

test('Lot color-tone safety, per-part QR IDs, and 6-layer CAM DXF export work end-to-end', () => {
  const sc = DEMO_SCENARIOS[0];
  const material = getMaterialById(sc.materialId);
  const plate = getPlateById(material, sc.plateId);

  const res = runFullOptimization({
    parts: sc.parts,
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enablePooling: true,
    enableRemnants: true,
  });

  for (const sheet of res.active.sheets) {
    for (const p of sheet.placed) {
      assert.ok(p.qrCodeId && p.qrCodeId.startsWith('PRC-'));
      if (p.surfaceGrade === 'visible') {
        assert.equal(p.sheetLot, p.preferredLot);
      }
    }
  }

  const dxf = generatePlanDxf(res.active, material.name);
  assert.ok(dxf.includes('01_SHEET_BOUNDARY'));
  assert.ok(dxf.includes('02_INNER_FEATURES_FIRST'));
  assert.ok(dxf.includes('03_PART_CUTS'));
  assert.ok(dxf.includes('04_REMNANT_GUILLOTINE_CUT_LAST'));
  assert.ok(dxf.includes('05_LASER_ETCH_QR_BACKSIDE'));
});

test('Shop-floor safeguards: clean-remnant mode, completion timeline, micro-tabs, QR metadata, and verified remnant commit', () => {
  const sc = DEMO_SCENARIOS[0];
  const material = getMaterialById(sc.materialId);
  const plate = getPlateById(material, sc.plateId);

  const res = runFullOptimization({
    parts: [
      ...sc.parts,
      {
        id: 'tiny-1',
        customer: 'Yılmaz Mutfak',
        name: 'Baza Köşe Desteği',
        widthCm: 20,
        heightCm: 24,
        qty: 1,
        grainLock: false,
        priority: 1,
        dueDate: 'Bugün 17:00',
        stagingArea: 'Palet A-1 · Mutfak Montaj',
        surfaceGrade: 'internal',
        preferredLot: 'LOT-2026-A1',
      },
    ],
    material,
    plate,
    remnants: INITIAL_REMNANTS,
    enablePooling: true,
    enableRemnants: true,
    optimizationMode: 'clean-remnant',
  });

  assert.ok(res.comparisonPlans?.minPlates && res.comparisonPlans?.cleanRemnant);
  assert.ok(res.active.projectCompletionTimeline.length >= 3);
  assert.equal(res.active.projectCompletionTimeline[0].isUrgent, true);

  const allPlaced = res.active.sheets.flatMap((s) => s.placed);
  const tiny = allPlaced.find((p) => p.partId === 'tiny-1');
  assert.ok(tiny, 'Small part should be placed');
  assert.equal(tiny.needsMicroTab, true);
  assert.equal(tiny.microTabPoints.length, 2);
  assert.equal(tiny.labelingMode, 'Arka Köşe Lazer QR');
  assert.ok(tiny.stagingArea.includes('Palet A-1'));

  const dxf = generatePlanDxf(res.active, material.name);
  assert.ok(dxf.includes('06_MICRO_HOLDING_TABS'));

  // Verified remnant commit: 1 edited + 1 discarded as scrap
  const sampleGen = [
    { w: 62.5, h: 90.0, fromSheetLabel: 'Yeni Plaka #1', batchLot: 'LOT-2026-A1' },
    { w: 45.0, h: 55.0, fromSheetLabel: 'Yeni Plaka #2', batchLot: 'LOT-2026-A1' },
  ];
  const committed = commitGeneratedRemnants({
    existingRemnants: INITIAL_REMNANTS,
    savedPlanSignatures: [],
    planSignature: 'test-verified-sig',
    orderSignature: 'test-order-sig',
    material,
    generatedRemnants: sampleGen,
    verifiedOverrides: [
      { widthCm: 61.5, heightCm: 89.0, rackSlot: 'Dikey Raf D-09', discardAsScrap: false },
      { widthCm: 45.0, heightCm: 55.0, rackSlot: 'Dikey Raf D-10', discardAsScrap: true },
    ],
  });

  assert.equal(committed.added.length, 1);
  assert.equal(committed.added[0].widthCm, 61.5);
  assert.equal(committed.added[0].rackSlot, 'Dikey Raf D-09');
  assert.equal(committed.added[0].verifiedByOperator, true);
});
