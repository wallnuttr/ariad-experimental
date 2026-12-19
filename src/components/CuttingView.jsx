import React, { useState } from 'react';
import { BookmarkPlus, Check, AlertTriangle, Download } from 'lucide-react';
import SheetSvg, { getCustomerColor } from './SheetSvg.jsx';
import QrModal from './QrModal.jsx';
import { generatePlanDxf, downloadDxf } from '../engine/dxfExport.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

export default function CuttingView({
  result,
  designOpportunity,
  onApplyOpportunity,
  onSaveGeneratedRemnants,
  remnantsAlreadySaved,
  onOpenOperatorForSheet,
  remnantsSavedNotice,
}) {
  const { baseline, active, customerNames, plate, material } = result;
  const [sheetFilter, setSheetFilter] = useState('all'); // 'all' | 'new' | 'remnant'
  const [highlightedCustomer, setHighlightedCustomer] = useState(null);
  const [qrPiece, setQrPiece] = useState(null);

  const visibleSheets = active.sheets.filter((s) => {
    if (sheetFilter === 'new') return !s.isRemnant;
    if (sheetFilter === 'remnant') return s.isRemnant;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Proactive "2 cm Rule" Opportunity Strip — calm, direct, actionable */}
      {designOpportunity && (
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#E2C5B2] bg-[#FCF6F1] px-4 py-3.5 sm:flex-row sm:items-center">
          <p className="text-[14px] leading-snug text-[#141517]">
            <strong className="font-semibold text-[#B8501A]">Tasarım fırsatı: </strong>
            {designOpportunity.type === 'dimension' ? (
              <>
                {designOpportunity.partName} ({designOpportunity.customer}){' '}
                {designOpportunity.axisLabel.toLowerCase()} ölçüsü{' '}
                <span className="font-mono-num font-semibold">
                  {designOpportunity.oldValueCm} → {designOpportunity.newValueCm}&nbsp;cm
                </span>{' '}
                esnetilirse <strong className="font-mono-num">{designOpportunity.platesSaved} plaka</strong> (
                <strong className="font-mono-num text-[#1E6B4C]">
                  {TL_FMT.format(designOpportunity.moneySavedTl)}&nbsp;TL
                </strong>
                ) daha kurtarılır.
              </>
            ) : (
              <>
                {designOpportunity.partName} parçasında desen kilidi açılırsa{' '}
                <strong className="font-mono-num">{designOpportunity.platesSaved} plaka</strong> (
                <strong className="font-mono-num text-[#1E6B4C]">
                  {TL_FMT.format(designOpportunity.moneySavedTl)}&nbsp;TL
                </strong>
                ) daha kurtarılır.
              </>
            )}
          </p>

          <button
            type="button"
            onClick={() => onApplyOpportunity(designOpportunity)}
            className="shrink-0 rounded-md bg-[#B8501A] px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#9C4214] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8501A] focus-visible:ring-offset-2"
          >
            Ölçüyü Uygula
          </button>
        </div>
      )}

      {/* Unplaced warning */}
      {active.unplaced.length > 0 && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-[#E5B8B2] bg-[#FCF2F0] px-4 py-3 text-[13px] text-[#7F2319]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {active.unplaced.length} parça mevcut plaka ebadına ({plate.widthCm}×{plate.heightCm} cm) sığmadı.
            Satın Alma sekmesinden daha büyük plaka seçin.
          </span>
        </div>
      )}

      {/* Single calm toolbar: Legend + Sheet Filter + One-Shot Remnant Save */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E1DB] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#4A4C52]">
          {customerNames.map((cust) => {
            const c = getCustomerColor(cust, customerNames);
            const selected = highlightedCustomer === cust;
            return (
              <button
                key={cust}
                type="button"
                onClick={() => setHighlightedCustomer(selected ? null : cust)}
                className={`inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                  selected ? 'bg-[#141517] text-white' : 'hover:bg-[#F3F2EE]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-xs border"
                  style={{ backgroundColor: c.fill, borderColor: c.stroke }}
                />
                <span className="font-medium">{cust}</span>
              </button>
            );
          })}
          <span className="hidden text-[#D8D7D0] sm:inline">|</span>
          <span className="font-mono-num text-[#5E6066]">
            Klasik {baseline.plates} plaka → {active.newPlatesCount} yeni plaka
            {active.matchesLowerBound && active.newPlatesCount > 0 ? ' · Alt sınır optimumu' : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-md bg-[#F3F2EE] p-0.5 text-[12px]">
            {[
              { id: 'all', label: `Tümü (${active.sheets.length})` },
              { id: 'new', label: `Yeni (${active.newPlatesCount})` },
              { id: 'remnant', label: `Raf (${active.remnantsUsedCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSheetFilter(f.id)}
                className={`rounded px-2 py-1 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                  sheetFilter === f.id ? 'bg-white text-[#141517] shadow-2xs' : 'text-[#5E6066] hover:text-[#141517]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => downloadDxf(`ariad-${material.id}-plan.dxf`, generatePlanDxf(active, material.name))}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D7D0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#141517] transition-colors hover:border-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DXF</span>
          </button>

          {active.generatedRemnants.length > 0 && (
            <button
              type="button"
              disabled={remnantsAlreadySaved}
              onClick={onSaveGeneratedRemnants}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B4C] ${
                remnantsAlreadySaved
                  ? 'border border-[#D5E6DD] bg-[#F5FAF7] text-[#1E6B4C] opacity-80'
                  : 'border border-[#1E6B4C]/35 bg-[#ECF6F1] text-[#1E6B4C] hover:bg-[#DFF0E8]'
              }`}
            >
              {remnantsAlreadySaved ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Artıklar Rafa Eklendi</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{active.generatedRemnants.length} Artığı Rafa Kaydet</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {remnantsSavedNotice && (
        <div
          aria-live="polite"
          className="rounded-md border border-[#1E6B4C]/30 bg-[#F5FAF7] px-4 py-2.5 text-[13px] text-[#1E6B4C]"
        >
          {remnantsSavedNotice}
        </div>
      )}

      {/* Clean spacious SVG sheet grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {visibleSheets.map((sheet) => (
          <article key={`${sheet.index}-${sheet.label}`} className="rounded-lg border border-[#E2E1DB] bg-white p-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[14px] font-semibold text-[#141517]">
                {sheet.label}
                {sheet.isRemnant && (
                  <span className="ml-2 font-mono-num text-[12px] font-medium text-[#1E6B4C]">0 TL</span>
                )}
              </h3>

              <div className="flex items-center gap-3 text-[12px]">
                <span className="font-mono-num text-[#5E6066]">
                  Doluluk <strong className="text-[#141517]">%{sheet.utilizationPct}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenOperatorForSheet(sheet.index)}
                  className="font-medium text-[#B8501A] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                >
                  Kesim sırası ({sheet.cutSteps.length})
                </button>
              </div>
            </div>

            <SheetSvg
              sheet={sheet}
              customerNames={customerNames}
              highlightedCustomer={highlightedCustomer}
              onSelectPiece={(p, s) =>
                setQrPiece({
                  title: 'Parça QR İzlenebilirlik Etiketi',
                  code: p.qrCodeId || p.uid,
                  dimensions: `${p.placedW} × ${p.placedH} cm`,
                  subtitle: `${p.name} · ${p.customer}`,
                  meta: `${s.label} · Parti: ${p.sheetLot || s.batchLot}`,
                  payload: { id: p.qrCodeId, customer: p.customer, name: p.name, size: `${p.placedW}x${p.placedH}`, lot: p.sheetLot },
                })
              }
              maxHeightPx={340}
            />

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#5E6066]">
              <span>
                <strong className="font-mono-num text-[#141517]">{sheet.placed.length}</strong> parça yerleşti
              </span>
              <span>
                Temiz artık:{' '}
                <strong className="font-mono-num text-[#1E6B4C]">
                  {sheet.cleanRemnants.length > 0
                    ? `${sheet.cleanRemnants.map((r) => `${r.w}×${r.h}`).join(', ')} cm`
                    : 'Yok'}
                </strong>
              </span>
            </div>
          </article>
        ))}
      </div>

      <QrModal item={qrPiece} onClose={() => setQrPiece(null)} />
    </div>
  );
}
