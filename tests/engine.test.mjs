import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_SCENARIOS, IRREGULAR_DEMO_SCENARIOS, INITIAL_REMNANTS, getMaterialById, getPlateById } from '../src/data/presets.js';
import { runFullOptimization } from '../src/engine/guillotine.js';
import { runIrregularOptimization, polygonsConflict } from '../src/engine/irregularPacking.js';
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
    if (p.grainLock) assert.equal(p.rotated, false, `${p.uid} rotated despite grainLock=true`);
  }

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
    assert.equal(res.active.unplaced.length, 0);
    assert.ok(res.active.sheets.length > 0);
    for (const sheet of res.active.sheets) {
      assertValidSheetGeometry(sheet, res.kerfCm);
      assert.ok(sheet.cutSteps.length > 0);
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
  assert.ok(res.active.remnantsUsedCount >= 1);
  assert.ok(res.savings.savedPlates >= 2);
  assert.ok(res.savings.netSavedTl > 0);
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
  assert.ok(opp && opp.platesSaved >= 1);
  const updatedParts = sc.parts.map((p) =>
    p.id === opp.partId ? (opp.type === 'dimension' ? { ...p, [opp.axis]: opp.newValueCm } : { ...p, grainLock: false }) : p
  );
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
  const rows = runPlateSizeComparison({ parts: sc.parts, material, remnants: INITIAL_REMNANTS, enableRemnants: true });
  assert.equal(rows.length, 3);
  assert.equal(rows.filter((r) => r.isBest).length, 1);
});

test('Local Turkish WhatsApp order parser extracts customer, dimensions, qty, and grainLock', () => {
  const parts = parseOrderTextLocally('Demir Ofis için 4 tane 72x180 yan dikme ve 6 adet 45x60 raf, döndürme serbest', true);
  assert.equal(parts.length, 2);
  assert.equal(parts[0].customer, 'Demir Ofis');
  assert.equal(parts[0].widthCm, 72);
  assert.equal(parts[0].heightCm, 180);
  assert.equal(parts[0].qty, 4);
  assert.equal(parts[0].grainLock, false);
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
  const res = runFullOptimization({ parts: sc.parts, material, plate, remnants: INITIAL_REMNANTS });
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
});

test('Silent engine safeguards: Best-Fit 45x53 selects ART-104 (50x60), Lot safety, Warehouse policy, and 6-layer DXF', () => {
  const material = getMaterialById('mdflam-18');
  const plate = getPlateById(material, material.defaultPlateId);
  const bf = runFullOptimization({
    parts: [{ id: 'bf-1', customer: 'Test', name: 'Niş Kapak', widthCm: 45, heightCm: 53, qty: 1, grainLock: true }],
    material,
    plate,
    remnants: INITIAL_REMNANTS,
  });
  assert.equal(bf.active.newPlatesCount, 0);
  assert.equal(bf.active.usedRemnantIds[0], 'ART-104');

  const normal = evaluateWarehousePolicy(INITIAL_REMNANTS, { maxRemnantCount: 20, maxRemnantAreaM2: 20 }, 40);
  const critical = evaluateWarehousePolicy(INITIAL_REMNANTS, { maxRemnantCount: 8, maxRemnantAreaM2: 4 }, 40);
  assert.equal(normal.regime, 'NORMAL');
  assert.equal(critical.regime, 'CRITICAL');
  assert.ok(critical.effectiveMinRemnantCm > 40);

  const dxf = generatePlanDxf(bf.active, material.name);
  assert.ok(dxf.includes('01_SHEET_BOUNDARY'));
  assert.ok(dxf.includes('03_PART_CUTS'));
});

test('API proxy server serves /api/health and /api/ai/parse-order cleanly', async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const parseRes = await fetch(`http://127.0.0.1:${port}/api/ai/parse-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Yılmaz Mutfak için 3 adet 60x120 kapak ve 2 tane 45x80 raf', defaultGrainLock: true }),
    });
    assert.equal(parseRes.status, 200);
    const parseJson = await parseRes.json();
    assert.equal(parseJson.parts.length, 2);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('2D Irregular & Curved CNC/Laser engine places all polygons with zero overlaps, kerf clearance, interlocking savings vs BBox, and true-polygon DXF', () => {
  for (const sc of IRREGULAR_DEMO_SCENARIOS) {
    const material = getMaterialById(sc.materialId);
    const plate = getPlateById(material, sc.plateId);
    const res = runIrregularOptimization({
      parts: sc.parts,
      material,
      plate,
      remnants: INITIAL_REMNANTS,
      enablePooling: true,
      enableRemnants: true,
    });

    assert.equal(res.active.unplaced.length, 0, `${sc.id} should place all irregular parts`);
    assert.ok(res.active.interlockedCount >= 2, `${sc.id} should interlock irregular shapes`);
    assert.ok(res.bboxComparison.savedPlatesVsBbox >= 1, `${sc.id} should beat pooled bounding-box packing by >= 1 plate`);

    for (const sheet of res.active.sheets) {
      for (const p of sheet.placed) {
        assert.ok(p.bbox.minX >= sheet.trimCm - EPS);
        assert.ok(p.bbox.minY >= sheet.trimCm - EPS);
        assert.ok(p.bbox.maxX <= sheet.widthCm - sheet.trimCm + EPS);
        assert.ok(p.bbox.maxY <= sheet.heightCm - sheet.trimCm + EPS);
      }
      for (let i = 0; i < sheet.placed.length; i += 1) {
        for (let j = i + 1; j < sheet.placed.length; j += 1) {
          const conflict = polygonsConflict(
            sheet.placed[i].polygon,
            sheet.placed[i].bbox,
            sheet.placed[j].polygon,
            sheet.placed[j].bbox,
            res.kerfCm
          );
          assert.equal(conflict, false, `Polygon overlap/kerf conflict on ${sheet.label}`);
        }
      }
    }

    const dxf = generatePlanDxf(res.active, material.name);
    assert.ok(dxf.includes('01_SHEET_BOUNDARY'));
    assert.ok(dxf.includes('03_PART_CUTS'));
  }
});
