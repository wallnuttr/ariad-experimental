import React, { useState } from 'react';
import { BookmarkPlus, Check, AlertTriangle, Download, Play, ListPlus, Sparkles, ArrowRight } from 'lucide-react';
import SheetSvg, { getCustomerColor } from './SheetSvg.jsx';
import QrModal from './QrModal.jsx';
import { generatePlanDxf, downloadDxf } from '../engine/dxfExport.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

export default function CuttingView({
  result,
  cuttingMode = 'guillotine',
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
  const { active, customerNames, plate, material, bboxComparison } = result;
  const isIrregular = cuttingMode === 'irregular';
  const [sheetFilter, setSheetFilter] = useState('all'); // 'all' | 'new' | 'remnant'
  const [highlightedCustomer, setHighlightedCustomer] = useState(null);
  const [showBoundingBoxes, setShowBoundingBoxes] = useState(false);
  const [qrPiece, setQrPiece] = useState(null);

  // Calm empty stage until user adds parts and clicks "Kesim Hesapla"
  if (!hasCalculated) {
    return (
      <div
        style={{ viewTransitionName: 'cutting-stage' }}
        className="cad-grid flex min-h-[460px] flex-col items-center justify-center rounded-2xl border border-[#D8E4EE] bg-white px-6 py-14 text-center shadow-2xs"
      >
        <div className="max-w-[48ch]">
          <div className="mx-auto mb-4 flex h-13 w-13 items-center justify-center rounded-2xl bg-[#0F2544] text-[#2EE6D6] shadow-md">
            {pendingPartCount === 0 ? (
              <ListPlus className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Play className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <h2 className="text-[22px] font-extrabold tracking-[-0.02em] text-[#0F2544]">
            {pendingPartCount === 0
              ? isIrregular
                ? 'Kıvrımlı CNC / Lazer parçaları bekleniyor'
                : 'Kesim planı için parça bekleniyor'
              : `${pendingPartCount} parça hesaplamaya hazır`}
          </h2>
          <p className="mt-2 text-[14px] leading-[1.6] text-[#52667D]">
            {pendingPartCount === 0
              ? isIrregular
                ? 'Yamuk, L-köşe, kemerli, U-çentikli veya S-dalga parçaları ekleyin ya da hazır kıvrımlı CNC senaryosunu tek tıkla yükleyin.'
                : 'Sol panelden ölçü girin, WhatsApp / fiş yükleyin veya hazır demo listesini tek tıkla başlatın.'
              : isIrregular
                ? 'NFP + BLF + Sürekli Sıkıştırma (ILSQN) motoruyla parçaları iç içe kenetleyin ve klasik kutu yerleşimiyle farkı görün.'
                : 'Optimum 2D giyotin yerleşimini, raf artığı eşleşmelerini ve 2 cm tasarruf fırsatını anında hesaplayın.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-[#52667D]">
            <span className={`rounded-full px-3 py-1 ${pendingPartCount === 0 ? 'bg-[#0F2544] text-white' : 'bg-[#E7F8F7] text-[#0B7A75]'}`}>
              1 · {isIrregular ? 'Kıvrımlı Demo Ekle' : 'Demo Listesi Ekle'}
            </span>
            <span className="text-[#9FB5C9]">→</span>
            <span className={`rounded-full px-3 py-1 ${pendingPartCount > 0 ? 'bg-[#00B5AD] text-[#07202D]' : 'bg-[#EDF4FA]'}`}>
              2 · Kesim Hesabını Yap
            </span>
            <span className="text-[#9FB5C9]">→</span>
            <span className="rounded-full bg-[#EDF4FA] px-3 py-1">
              3 · {isIrregular ? 'Kutu vs Gerçek Nesting' : '1 cm ile Plaka Kurtar'}
            </span>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            {pendingPartCount === 0 ? (
              <button
                type="button"
                onClick={onLoadDemoParts}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F2544] px-6 py-2.5 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-[#193A68] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
              >
                <ListPlus className="h-4 w-4 text-[#2EE6D6]" aria-hidden="true" />
                <span>Demo Listesi Ekle</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCalculate}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#00B5AD] px-7 py-2.5 text-[14px] font-extrabold text-[#07202D] shadow-sm transition-colors hover:bg-[#00A29A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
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
      {/* Layer 1A: Irregular CNC/Laser Polygon Interlocking Advantage Banner */}
      {isIrregular && bboxComparison && (
        <div className="glide-in flex flex-col justify-between gap-3 rounded-xl border border-[#B4E6E2] border-l-4 border-l-[#00B5AD] bg-gradient-to-r from-[#E7F8F7] via-[#F4FCFB] to-white px-5 py-4 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F2544] text-[#2EE6D6]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-[13.5px] leading-snug text-[#0F2544]">
              <strong className="font-bold text-[#0B7A75]">Kıvrımlı CNC / Lazer Nesting (NFP + BLF + Sıkıştırma): </strong>
              <strong className="font-mono-num">{bboxComparison.interlockedCount} parça</strong> birbirinin eğimli kenarına veya iç oyuğuna sıfır çakışmayla kenetlendi.
              {bboxComparison.savedPlatesVsBbox > 0 ? (
                <>
                  {' '}Klasik dikdörtgen kutu (bounding-box) yerleşimi <strong className="font-mono-num">{bboxComparison.pooledBboxPlates} plaka</strong> isterken, gerçek çokgen yerleşimi <strong className="font-mono-num text-[#0B7A75]">{active.newPlatesCount} plaka</strong> ile{' '}
                  <strong className="font-mono-num text-[#0B7A75]">+{TL_FMT.format(bboxComparison.savedTlVsBbox)}&nbsp;TL</strong> ekstra tasarruf sağladı.
                </>
              ) : (
                <> Gerçek çokgen konturları ve tam kerf mesafesi doğrulandı; DXF çıktısı gerçek eğri konturlarıyla hazır.</>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBoundingBoxes((v) => !v)}
            className={`min-h-[38px] shrink-0 rounded-lg border px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
              showBoundingBoxes
                ? 'border-[#E06D1F] bg-[#E06D1F] text-white'
                : 'border-[#0F2544] bg-[#0F2544] text-[#2EE6D6] hover:bg-[#193A68]'
            }`}
          >
            {showBoundingBoxes ? 'Kutu Sınırını Gizle' : 'Kutu vs Gerçek Göster'}
          </button>
        </div>
      )}

      {/* Layer 1B: High-impact executive 2 cm opportunity strip (Guillotine mode) */}
      {!isIrregular && designOpportunity && (
        <div className="glide-in flex flex-col justify-between gap-3 rounded-xl border border-[#F2C9A8] border-l-4 border-l-[#E06D1F] bg-gradient-to-r from-[#FFF7EE] via-[#FFFBF7] to-white px-5 py-4 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E06D1F]/12 text-[#C85A14]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-[14px] leading-snug text-[#0F2544]">
              <strong className="font-bold text-[#C85A14]">Tasarım fırsatı: </strong>
              {designOpportunity.type === 'dimension' ? (
                <>
                  {designOpportunity.partName} ({designOpportunity.customer}){' '}
                  {designOpportunity.axisLabel.toLowerCase()} ölçüsü{' '}
                  <span className="rounded bg-[#0F2544]/6 px-1.5 py-0.5 font-mono-num font-bold">
                    {designOpportunity.oldValueCm} → {designOpportunity.newValueCm}&nbsp;cm
                  </span>{' '}
                  esnetilirse <strong className="font-mono-num">{designOpportunity.platesSaved} plaka</strong> (
                  <strong className="font-mono-num text-[#0B7A75]">
                    +{TL_FMT.format(designOpportunity.moneySavedTl)}&nbsp;TL
                  </strong>
                  ) daha kurtarılır.
                </>
              ) : (
                <>
                  {designOpportunity.partName} desen kilidi açılırsa{' '}
                  <strong className="font-mono-num">{designOpportunity.platesSaved} plaka</strong> (
                  <strong className="font-mono-num text-[#0B7A75]">
                    +{TL_FMT.format(designOpportunity.moneySavedTl)}&nbsp;TL
                  </strong>
                  ) daha kurtarılır.
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onApplyOpportunity(designOpportunity)}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#E06D1F] px-4 py-2 text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#C45A14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06D1F] focus-visible:ring-offset-2"
          >
            <span>Ölçüyü Uygula</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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

      {/* Layer 3: Spacious SVG cutting grid with engineering card headers & mini utilization bars */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {visibleSheets.map((sheet, idx) => (
          <article
            key={`${sheet.index}-${sheet.label}`}
            style={{ animationDelay: `${Math.min(idx * 55, 330)}ms` }}
            className="glide-in overflow-hidden rounded-2xl border border-[#D8E4EE] bg-white shadow-2xs transition-all hover:border-[#9ECAD6] hover:shadow-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6EFF6] bg-[#F8FBFE] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wide ${
                    sheet.isRemnant
                      ? 'bg-[#E7F8F7] text-[#0B7A75]'
                      : 'bg-[#0F2544] text-[#2EE6D6]'
                  }`}
                >
                  {sheet.isRemnant ? 'RAF · 0 TL' : 'YENİ PLAKA'}
                </span>
                <h3 className="truncate text-[14px] font-bold text-[#0F2544]">{sheet.label}</h3>
              </div>

              <div className="flex items-center gap-3 text-[12px]">
                <div className="flex items-center gap-2">
                  <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-[#DCE8F2] sm:block">
                    <div
                      className="h-full rounded-full bg-[#00B5AD]"
                      style={{ width: `${Math.min(100, Math.max(5, sheet.utilizationPct))}%` }}
                    />
                  </div>
                  <span className="font-mono-num font-bold text-[#0F2544]">%{sheet.utilizationPct}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenOperatorForSheet(sheet.index)}
                  className="font-semibold text-[#1D6FD6] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                >
                  Kesim ({sheet.cutSteps.length}) →
                </button>
              </div>
            </div>

            <div className="p-4">
              <SheetSvg
                sheet={sheet}
                customerNames={customerNames}
                highlightedCustomer={highlightedCustomer}
                showBoundingBoxes={showBoundingBoxes}
                onSelectPiece={(p, s) =>
                  setQrPiece({
                    title: isIrregular ? 'CNC / Lazer Parça QR Etiketi' : 'Parça QR Etiketi',
                    code: p.qrCodeId || p.uid,
                    dimensions: `${p.widthCm} × ${p.heightCm} cm${p.angleDeg ? ` (${p.angleDeg}°)` : ''}`,
                    subtitle: `${p.name} · ${p.customer}`,
                    meta: `${s.label}`,
                    payload: { id: p.qrCodeId, customer: p.customer, name: p.name, shape: p.shapeType || 'rect', size: `${p.widthCm}x${p.heightCm}` },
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
            </div>
          </article>
        ))}
      </div>

      <QrModal item={qrPiece} onClose={() => setQrPiece(null)} />
    </div>
  );
}
