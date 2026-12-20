import React, { useState } from 'react';
import { BookmarkPlus, Check, AlertTriangle, Download, Play, ListPlus } from 'lucide-react';
import SheetSvg, { getCustomerColor } from './SheetSvg.jsx';
import QrModal from './QrModal.jsx';
import { generatePlanDxf, downloadDxf } from '../engine/dxfExport.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

export default function CuttingView({
  result,
  hasCalculated,
  pendingPartCount,
  calculationVersion,
  designOpportunity,
  onApplyOpportunity,
  onSaveGeneratedRemnants,
  remnantsAlreadySaved,
  onOpenOperatorForSheet,
  remnantsSavedNotice,
  onLoadDemoParts,
  onCalculate,
}) {
  const { active, customerNames, plate, material } = result;
  const [sheetFilter, setSheetFilter] = useState('all'); // 'all' | 'new' | 'remnant'
  const [highlightedCustomer, setHighlightedCustomer] = useState(null);
  const [qrPiece, setQrPiece] = useState(null);

  // Calm empty stage until user adds parts and clicks "Kesim Hesapla"
  if (!hasCalculated) {
    return (
      <div
        style={{ viewTransitionName: 'cutting-stage' }}
        className="cad-grid flex min-h-[440px] flex-col items-center justify-center rounded-xl border border-dashed border-[#BFD4E4] px-6 py-16 text-center"
      >
        <div className="max-w-[44ch]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E7F8F7] text-[#0B7A75]">
            {pendingPartCount === 0 ? (
              <ListPlus className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Play className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <h2 className="text-[20px] font-bold tracking-[-0.01em] text-[#0F2544]">
            {pendingPartCount === 0
              ? 'Kesim planı için parça bekleniyor'
              : `${pendingPartCount} parça hesaplamaya hazır`}
          </h2>
          <p className="mt-2 text-[14px] leading-[1.6] text-[#52667D]">
            {pendingPartCount === 0
              ? 'Sol panelden parça ölçülerini elle girin, WhatsApp / fiş yükleyin veya hazır demo listesini tek tıkla ekleyin.'
              : 'Optimum 2D giyotin yerleşimini, raf artığı eşleşmelerini ve 2 cm fırsatlarını görmek için kesim hesabını başlatın.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {pendingPartCount === 0 ? (
              <button
                type="button"
                onClick={onLoadDemoParts}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F2544] px-5 py-2.5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#193A68] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
              >
                <ListPlus className="h-4 w-4 text-[#2EE6D6]" aria-hidden="true" />
                <span>Demo Listesi Ekle</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCalculate}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#00B5AD] px-6 py-2.5 text-[14px] font-bold text-[#07202D] shadow-xs transition-colors hover:bg-[#00A29A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Kesim Hesabını Yap</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const visibleSheets = active.sheets.filter((s) => {
    if (sheetFilter === 'new') return !s.isRemnant;
    if (sheetFilter === 'remnant') return s.isRemnant;
    return true;
  });

  return (
    <div key={calculationVersion} style={{ viewTransitionName: 'cutting-stage' }} className="space-y-5">
      {/* Layer 1: Proactive 2 cm opportunity strip */}
      {designOpportunity && (
        <div className="glide-in flex flex-col justify-between gap-3 rounded-xl border border-[#F2C9A8] bg-[#FFF6EE] px-5 py-4 shadow-2xs sm:flex-row sm:items-center">
          <p className="text-[14px] leading-snug text-[#0F2544]">
            <strong className="font-bold text-[#C85A14]">Tasarım fırsatı: </strong>
            {designOpportunity.type === 'dimension' ? (
              <>
                {designOpportunity.partName} ({designOpportunity.customer}){' '}
                {designOpportunity.axisLabel.toLowerCase()} ölçüsü{' '}
                <span className="font-mono-num font-bold">
                  {designOpportunity.oldValueCm} → {designOpportunity.newValueCm}&nbsp;cm
                </span>{' '}
                esnetilirse <strong className="font-mono-num">{designOpportunity.platesSaved} plaka</strong> (
                <strong className="font-mono-num text-[#0B7A75]">
                  {TL_FMT.format(designOpportunity.moneySavedTl)}&nbsp;TL
                </strong>
                ) daha kurtarılır.
              </>
            ) : (
              <>
                {designOpportunity.partName} desen kilidi açılırsa{' '}
                <strong className="font-mono-num">{designOpportunity.platesSaved} plaka</strong> (
                <strong className="font-mono-num text-[#0B7A75]">
                  {TL_FMT.format(designOpportunity.moneySavedTl)}&nbsp;TL
                </strong>
                ) daha kurtarılır.
              </>
            )}
          </p>

          <button
            type="button"
            onClick={() => onApplyOpportunity(designOpportunity)}
            className="min-h-[40px] shrink-0 rounded-lg bg-[#E06D1F] px-4 py-2 text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#C45A14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06D1F] focus-visible:ring-offset-2"
          >
            Ölçüyü Uygula
          </button>
        </div>
      )}

      {active.unplaced.length > 0 && (
        <div
          role="alert"
          className="glide-in flex items-center gap-2.5 rounded-xl border border-[#F2B8B5] bg-[#FEF2F2] px-4 py-3 text-[13px] font-medium text-[#8C1D18]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {active.unplaced.length} parça mevcut plaka ebadına ({plate.widthCm}×{plate.heightCm} cm) sığmadı.
            Maliyet &amp; Teklif sekmesinden daha büyük plaka seçin.
          </span>
        </div>
      )}

      {/* Layer 2: Single slim toolbar */}
      <div className="glide-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8E4EE] bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#3E5269]">
          {customerNames.map((cust) => {
            const c = getCustomerColor(cust, customerNames);
            const selected = highlightedCustomer === cust;
            return (
              <button
                key={cust}
                type="button"
                onClick={() => setHighlightedCustomer(selected ? null : cust)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                  selected ? 'bg-[#0F2544] text-white' : 'hover:bg-[#EDF4FA]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-xs border"
                  style={{ backgroundColor: c.fill, borderColor: c.stroke }}
                />
                <span className="font-semibold">{cust}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-[#EDF4FA] p-0.5 text-[12px]">
            {[
              { id: 'all', label: `Tümü (${active.sheets.length})` },
              { id: 'new', label: `Yeni (${active.newPlatesCount})` },
              { id: 'remnant', label: `Raf (${active.remnantsUsedCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSheetFilter(f.id)}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                  sheetFilter === f.id ? 'bg-white text-[#0F2544] shadow-2xs' : 'text-[#52667D] hover:text-[#0F2544]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => downloadDxf(`ariad-${material.id}-plan.dxf`, generatePlanDxf(active, material.name))}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#C8D9E8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] transition-colors hover:border-[#00B5AD] hover:text-[#0B7A75] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DXF</span>
          </button>

          {active.generatedRemnants.length > 0 && (
            <button
              type="button"
              disabled={remnantsAlreadySaved}
              onClick={onSaveGeneratedRemnants}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                remnantsAlreadySaved
                  ? 'border border-[#B4E6E2] bg-[#E7F8F7] text-[#0B7A75] opacity-85'
                  : 'border border-[#00B5AD]/45 bg-[#E7F8F7] text-[#0B7A75] hover:bg-[#D4F2F0]'
              }`}
            >
              {remnantsAlreadySaved ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Rafa Eklendi</span>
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
          className="rounded-lg border border-[#B4E6E2] bg-[#E7F8F7] px-4 py-2.5 text-[13px] font-medium text-[#0B7A75]"
        >
          {remnantsSavedNotice}
        </div>
      )}

      {/* Layer 3: Spacious SVG cutting grid with staggered glide-in */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {visibleSheets.map((sheet, idx) => (
          <article
            key={`${sheet.index}-${sheet.label}`}
            style={{ animationDelay: `${Math.min(idx * 55, 330)}ms` }}
            className="glide-in rounded-xl border border-[#D8E4EE] bg-white p-5 shadow-2xs transition-colors hover:border-[#BFD4E4]"
          >
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[14px] font-bold text-[#0F2544]">
                {sheet.label}
                {sheet.isRemnant && (
                  <span className="ml-2 rounded-full bg-[#E7F8F7] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#0B7A75]">
                    0 TL · Raf
                  </span>
                )}
              </h3>

              <div className="flex items-center gap-3 text-[12px]">
                <span className="font-mono-num text-[#52667D]">
                  Doluluk <strong className="text-[#0F2544]">%{sheet.utilizationPct}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenOperatorForSheet(sheet.index)}
                  className="font-semibold text-[#1D6FD6] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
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
                  title: 'Parça QR Etiketi',
                  code: p.qrCodeId || p.uid,
                  dimensions: `${p.placedW} × ${p.placedH} cm`,
                  subtitle: `${p.name} · ${p.customer}`,
                  meta: `${s.label}`,
                  payload: { id: p.qrCodeId, customer: p.customer, name: p.name, size: `${p.placedW}x${p.placedH}` },
                })
              }
              maxHeightPx={340}
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#52667D]">
              <span>
                <strong className="font-mono-num text-[#0F2544]">{sheet.placed.length}</strong> parça ·{' '}
                <span className="text-[#7890A8]">QR için parçaya tıklayın</span>
              </span>
              <span>
                Temiz artık:{' '}
                <strong className="font-mono-num text-[#0B7A75]">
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
