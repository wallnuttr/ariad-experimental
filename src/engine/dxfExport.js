/**
 * 6-Katmanlı CAM DXF dışa aktarıcı (sıfır bağımlılık, mm ölçekli).
 * Katmanlar: 01_SHEET_BOUNDARY, 03_PART_CUTS, 04_REMNANT_GUILLOTINE_CUT_LAST,
 *            05_LASER_ETCH_QR_BACKSIDE, 06_MICRO_HOLDING_TABS
 */

export function generatePlanDxf(activePlan, materialName = 'Malzeme') {
  const MM = 10;
  const out = ['0', 'SECTION', '2', 'ENTITIES'];
  let ox = 0;

  const line = (x1, y1, x2, y2, layer) =>
    out.push('0', 'LINE', '8', layer, '10', x1.toFixed(2), '20', y1.toFixed(2), '30', '0', '11', x2.toFixed(2), '21', y2.toFixed(2), '31', '0');

  const rect = (x, y, w, h, layer) => {
    line(x, y, x + w, y, layer);
    line(x + w, y, x + w, y + h, layer);
    line(x + w, y + h, x, y + h, layer);
    line(x, y + h, x, y, layer);
  };

  const text = (txt, x, y, h, layer) =>
    out.push('0', 'TEXT', '8', layer, '10', x.toFixed(2), '20', y.toFixed(2), '30', '0', '40', h.toFixed(1), '1', String(txt));

  const circle = (cx, cy, r, layer) =>
    out.push('0', 'CIRCLE', '8', layer, '10', cx.toFixed(2), '20', cy.toFixed(2), '30', '0', '40', r.toFixed(2));

  for (const sheet of activePlan.sheets || []) {
    const sw = sheet.widthCm * MM;
    const sh = sheet.heightCm * MM;
    rect(ox, 0, sw, sh, '01_SHEET_BOUNDARY');
    text(`${sheet.label} | ${materialName} | ${sheet.batchLot || 'LOT-2026-A1'}`, ox, sh + 40, 22, '05_LASER_ETCH_QR_BACKSIDE');

    for (const p of sheet.placed || []) {
      const px = ox + p.x * MM;
      const py = sh - (p.y + p.placedH) * MM;
      const pw = p.placedW * MM;
      const ph = p.placedH * MM;

      if (Array.isArray(p.polygon) && p.polygon.length >= 3) {
        // Gerçek düzensiz / kıvrımlı CNC/Lazer çokgen konturu
        const n = p.polygon.length;
        for (let i = 0; i < n; i += 1) {
          const a = p.polygon[i];
          const b = p.polygon[(i + 1) % n];
          line(ox + a.x * MM, sh - a.y * MM, ox + b.x * MM, sh - b.y * MM, '03_PART_CUTS');
        }
      } else {
        rect(px, py, pw, ph, '03_PART_CUTS');
      }

      if (p.surfaceGrade === 'internal') {
        text(`${p.qrCodeId || p.uid} (${p.customer})`, px + 15, py + ph / 2, 14, '05_LASER_ETCH_QR_BACKSIDE');
      }
      if (Math.min(p.placedW, p.placedH) <= 30) {
        circle(px + pw / 2, py, 3.5, '06_MICRO_HOLDING_TABS');
        circle(px + pw / 2, py + ph, 3.5, '06_MICRO_HOLDING_TABS');
      }
    }

    for (const rem of sheet.cleanRemnants || []) {
      const rx = ox + rem.x * MM;
      const ry = sh - (rem.y + rem.h) * MM;
      rect(rx, ry, rem.w * MM, rem.h * MM, '04_REMNANT_GUILLOTINE_CUT_LAST');
      text(`ARTIK ${rem.w}x${rem.h}cm`, rx + 15, ry + (rem.h * MM) / 2, 16, '05_LASER_ETCH_QR_BACKSIDE');
    }

    ox += sw + 250;
  }

  out.push('0', 'ENDSEC', '0', 'EOF');
  return out.join('\n');
}

export function downloadDxf(filename, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/dxf;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
