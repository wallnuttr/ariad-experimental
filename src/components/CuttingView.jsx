import React, { useState, useEffect } from 'react';
import {
  BookmarkPlus,
  Check,
  AlertTriangle,
  Download,
  Play,
  ListPlus,
  Sparkles,
  ArrowRight,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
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
  const [expandedSheetIndex, setExpandedSheetIndex] = useState(null);

  const visibleSheets = active.sheets.filter((s) => {
    if (sheetFilter === 'new') return !s.isRemnant;
    if (sheetFilter === 'remnant') return s.isRemnant;
    return true;
  });

  const expandedPos =
    expandedSheetIndex !== null ? visibleSheets.findIndex((s) => s.index === expandedSheetIndex) : -1;
  const expandedSheet = expandedPos >= 0 ? visibleSheets[expandedPos] : null;

  useEffect(() => {
    setExpandedSheetIndex(null);
  }, [calculationVersion, cuttingMode]);

  useEffect(() => {
    if (!expandedSheet) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (!qrPiece) setExpandedSheetIndex(null);
      } else if (e.key === 'ArrowLeft' && visibleSheets.length > 1) {
        const prevIdx = (expandedPos - 1 + visibleSheets.length) % visibleSheets.length;
        setExpandedSheetIndex(visibleSheets[prevIdx].index);
      } else if (e.key === 'ArrowRight' && visibleSheets.length > 1) {
        const nextIdx = (expandedPos + 1) % visibleSheets.length;
        setExpandedSheetIndex(visibleSheets[nextIdx].index);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedSheet, expandedPos, visibleSheets, qrPiece]);

  // Calm architectural empty stage until user adds parts and clicks "Kesim Hesapla"
  if (!hasCalculated) {
    return (
      <div
        style={{ viewTransitionName: 'cutting-stage' }}
        className="cad-grid flex min-h-[460px] flex-col items-center justify-center rounded-2xl border border-[#DCE7F0] bg-white px-6 py-12 text-center shadow-[0_1px_3px_rgba(15,37,68,0.05)]"
      >
        <div className="max-w-[44ch]">
          {/* Subtle CAD blueprint icon */}
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F2544] text-[#2EE6D6] shadow-md">
            {pendingPartCount === 0 ? (
              <ListPlus className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Play className="h-6 w-6" aria-hidden="true" />
            )}
          </div>

          <h2 className="text-[22px] font-extrabold tracking-[-0.025em] text-[#0F2544]">
            {pendingPartCount === 0
              ? isIrregular
                ? 'Düzensiz şekil parçalarını ekleyin'
                : 'Kesim planı için hazır'
              : `${pendingPartCount} parça hesaplamaya hazır`}
          </h2>
          <p className="mt-2 text-[14px] leading-[1.6] text-[#52667D]">
            {pendingPartCount === 0
              ? isIrregular
                ? 'Yamuk, kemerli veya S-dalga parçaları tek tıkla yükleyip gerçek çokgen kenetlenmesini görün.'
                : 'Hazır demo listesini yükleyin ya da sol panelden WhatsApp mesajı, fiş veya ölçü ekleyin.'
              : isIrregular
                ? 'Gerçek çokgen kenetlenmesini ve klasik kutu yerleşimiyle plaka farkını tek tıkla hesaplayın.'
                : 'Önce raftaki temiz artıkları tüketen, fireyi en aza indiren giyotin yerleşimini anında hesaplayın.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {pendingPartCount === 0 ? (
              <button
                type="button"
                onClick={onLoadDemoParts}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0F2544] px-6 text-[13.5px] font-bold text-white shadow-sm transition-all hover:bg-[#193A68] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
              >
                <ListPlus className="h-4 w-4 text-[#2EE6D6]" aria-hidden="true" />
                <span>Demo Listesi Ekle</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCalculate}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#00B5AD] px-7 text-[14px] font-extrabold text-[#07202D] shadow-sm transition-all hover:bg-[#00A29A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] focus-visible:ring-offset-2"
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

  return (
    <div key={calculationVersion} style={{ viewTransitionName: 'cutting-stage' }} className="space-y-3">
      {/* Layer 1A: Crisp single-line Irregular Interlocking Advantage Strip */}
      {isIrregular && bboxComparison && (
        <div
          style={{ animationDelay: '40ms' }}
          className="glide-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B4E6E2] bg-[#EAF9F8] px-4 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-2.5 text-[13px] text-[#0F2544]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#0B7A75]" aria-hidden="true" />
            <p className="leading-snug">
              <strong className="font-mono-num font-bold text-[#0B7A75]">{bboxComparison.interlockedCount} parça</strong>{' '}
              birbirine kenetlendi
              {bboxComparison.savedPlatesVsBbox > 0 ? (
                <>
                  {' '}· kutu yerleşimine ({bboxComparison.pooledBboxPlates} plaka) göre{' '}
                  <strong className="font-mono-num text-[#0B7A75]">
                    +{TL_FMT.format(bboxComparison.savedTlVsBbox)}&nbsp;TL ({bboxComparison.savedPlatesVsBbox} plaka)
                  </strong>{' '}
                  ekstra tasarruf.
                </>
              ) : (
                <> · gerçek çokgen konturları ve kerf mesafesi doğrulandı.</>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBoundingBoxes((v) => !v)}
            className={`h-8 shrink-0 rounded-lg px-3 text-[12px] font-bold transition-colors ${
              showBoundingBoxes
                ? 'bg-[#E06D1F] text-white'
                : 'bg-[#0F2544] text-[#2EE6D6] hover:bg-[#193A68]'
            }`}
          >
            {showBoundingBoxes ? 'Kutu Sınırını Gizle' : 'Kutu vs Gerçek'}
          </button>
        </div>
      )}

      {/* Layer 1B: Crisp single-line 2 cm Design Opportunity Strip (Guillotine mode) */}
      {!isIrregular && designOpportunity && (
        <div
          style={{ animationDelay: '40ms' }}
          className="glide-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F2C9A8] bg-[#FFF8F1] px-4 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-2.5 text-[13px] text-[#0F2544]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#C85A14]" aria-hidden="true" />
            <p className="leading-snug">
              <strong className="font-bold text-[#C85A14]">Tasarım fırsatı: </strong>
              {designOpportunity.type === 'dimension' ? (
                <>
                  {designOpportunity.partName} {designOpportunity.axisLabel.toLowerCase()} ölçüsü{' '}
                  <span className="rounded bg-[#0F2544]/8 px-1.5 py-0.5 font-mono-num font-bold">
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
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#E06D1F] px-3.5 text-[12px] font-bold text-white transition-colors hover:bg-[#C45A14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06D1F] focus-visible:ring-offset-1"
          >
            <span>Ölçüyü Uygula</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {active.unplaced.length > 0 && (
        <div
          role="alert"
          className="glide-in flex items-center gap-2.5 rounded-xl border border-[#F2B8B5] bg-[#FEF2F2] px-4 py-2.5 text-[12.5px] font-medium text-[#8C1D18]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {active.unplaced.length} parça mevcut plaka ebadına ({plate.widthCm}×{plate.heightCm} cm) sığmadı.
          </span>
        </div>
      )}

      {/* Layer 2: Lightweight inline filter & action toolbar (no outer card box) */}
      <div
        style={{ animationDelay: '110ms' }}
        className="glide-in flex flex-wrap items-center justify-between gap-2 py-0.5"
      >
        <div className="flex flex-wrap items-center gap-1 text-[12px] text-[#3E5269]">
          {customerNames.map((cust) => {
            const c = getCustomerColor(cust, customerNames);
            const selected = highlightedCustomer === cust;
            return (
              <button
                key={cust}
                type="button"
                onClick={() => setHighlightedCustomer(selected ? null : cust)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                  selected ? 'bg-[#0F2544] text-white' : 'bg-white text-[#3E5269] ring-1 ring-[#DCE7F0] hover:ring-[#00B5AD]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: c.dot }}
                />
                <span className="font-semibold">{cust}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-lg bg-[#E9F1F8] p-0.5 text-[11.5px]">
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
            onClick={() => downloadDxf(`cutmaxxer-${material.id}-plan.dxf`, generatePlanDxf(active, material.name))}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4E2EE] bg-white px-2.5 text-[11.5px] font-semibold text-[#0F2544] transition-colors hover:border-[#00B5AD] hover:text-[#0B7A75] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DXF</span>
          </button>

          {active.generatedRemnants.length > 0 && (
            <button
              type="button"
              disabled={remnantsAlreadySaved}
              onClick={onSaveGeneratedRemnants}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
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
                  <span>{active.generatedRemnants.length} Artığı Kaydet</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {remnantsSavedNotice && (
        <div
          aria-live="polite"
          className="rounded-lg border border-[#B4E6E2] bg-[#E7F8F7] px-3.5 py-2 text-[12.5px] font-medium text-[#0B7A75]"
        >
          {remnantsSavedNotice}
        </div>
      )}

      {/* Layer 3: Compact 4-column above-the-fold plate grid; click any card to zoom */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {visibleSheets.map((sheet, idx) => {
          const cardDelayMs = 175 + Math.min(idx * 100, 800);
          const newPlateOrder =
            active.sheets.filter((s) => !s.isRemnant && s.index <= sheet.index).length || 1;
          const shortTitle = sheet.isRemnant
            ? sheet.remnantId || `Raf #${sheet.index + 1}`
            : isIrregular
              ? `CNC Plaka #${newPlateOrder}`
              : `Plaka #${newPlateOrder}`;
          const utilPct = Math.min(100, Math.max(4, sheet.utilizationPct));
          return (
            <article
              key={`${sheet.index}-${sheet.label}`}
              style={{ animationDelay: `${cardDelayMs}ms` }}
              className="glide-in group relative overflow-hidden rounded-xl border border-[#DCE7F0] bg-white shadow-[0_1px_3px_rgba(15,37,68,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00B5AD] hover:shadow-[0_10px_24px_rgba(15,37,68,0.09)]"
            >
              {/* Razor-thin top utilization hairline */}
              <div className="h-[2.5px] w-full bg-[#EDF3F8]" aria-hidden="true">
                <div
                  className={`h-full ${sheet.isRemnant ? 'bg-[#00B5AD]' : 'bg-[#0F2544]'}`}
                  style={{ width: `${utilPct}%` }}
                />
              </div>

              <button
                type="button"
                onClick={() => setExpandedSheetIndex(sheet.index)}
                aria-label={`${sheet.label} büyüt`}
                className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5AD]"
              >
                <div className="flex items-center justify-between gap-1.5 px-3 pb-1.5 pt-2.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wide ${
                        sheet.isRemnant
                          ? 'bg-[#E7F8F7] text-[#0B7A75]'
                          : 'bg-[#0F2544] text-[#2EE6D6]'
                      }`}
                    >
                      {sheet.isRemnant ? 'RAF' : isIrregular ? 'CNC' : 'YENİ'}
                    </span>
                    <h3 className="truncate text-[12px] font-bold text-[#0F2544]" title={sheet.label}>
                      {shortTitle}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-mono-num text-[11px] font-bold text-[#0F2544]">
                      %{sheet.utilizationPct}
                    </span>
                    <Maximize2
                      className="h-3 w-3 text-[#8FA5BA] transition-colors group-hover:text-[#00B5AD]"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div className="px-2.5 pb-2.5">
                  <SheetSvg
                    sheet={sheet}
                    customerNames={customerNames}
                    highlightedCustomer={highlightedCustomer}
                    showBoundingBoxes={showBoundingBoxes}
                    maxHeightPx={142}
                    animatePieces
                    pieceDelayBaseMs={cardDelayMs + 120}
                    compact
                  />

                  <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5 text-[11px] text-[#627992]">
                    <span className="truncate">
                      <strong className="font-mono-num text-[#0F2544]">{sheet.placed.length}</strong> parça ·{' '}
                      <span className="font-mono-num">
                        {sheet.widthCm}×{sheet.heightCm}
                      </span>
                    </span>
                    {sheet.cleanRemnants.length > 0 ? (
                      <span className="shrink-0 font-mono-num font-semibold text-[#0B7A75]">
                        +{sheet.cleanRemnants.length} artık
                      </span>
                    ) : (
                      <span className="shrink-0 font-semibold text-[#1D6FD6] opacity-80 group-hover:opacity-100">
                        İncele →
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </article>
          );
        })}
      </div>

      {/* Expanded Sheet Lightbox Modal (navy + turquoise executive style) */}
      {expandedSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={expandedSheet.label}
          onClick={() => setExpandedSheetIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09182E]/70 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glide-in max-h-[92vh] w-full max-w-[1040px] overflow-y-auto rounded-2xl border border-[#D8E4EE] bg-white shadow-2xl"
          >
            {/* Dark-navy executive modal header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#193A68] bg-[#0F2544] px-5 py-3.5 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wide ${
                    expandedSheet.isRemnant
                      ? 'bg-[#2EE6D6]/20 text-[#2EE6D6]'
                      : 'bg-[#00B5AD] text-[#07202D]'
                  }`}
                >
                  {expandedSheet.isRemnant ? 'RAF · 0 TL' : 'YENİ PLAKA'}
                </span>
                <h3 className="truncate text-[15px] font-bold text-white">{expandedSheet.label}</h3>
                <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#2EE6D6] sm:inline-flex">
                  %{expandedSheet.utilizationPct} doluluk · {expandedSheet.placed.length} parça
                </span>
              </div>

              <div className="flex items-center gap-2">
                {visibleSheets.length > 1 && (
                  <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        const prevIdx = (expandedPos - 1 + visibleSheets.length) % visibleSheets.length;
                        setExpandedSheetIndex(visibleSheets[prevIdx].index);
                      }}
                      aria-label="Önceki plaka"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#C6D8EC] transition-colors hover:bg-white/15 hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="px-1.5 font-mono-num font-semibold text-white">
                      {expandedPos + 1} / {visibleSheets.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (expandedPos + 1) % visibleSheets.length;
                        setExpandedSheetIndex(visibleSheets[nextIdx].index);
                      }}
                      aria-label="Sonraki plaka"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#C6D8EC] transition-colors hover:bg-white/15 hover:text-white"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setExpandedSheetIndex(null)}
                  aria-label="Pencereyi kapat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="p-5">
              <SheetSvg
                sheet={expandedSheet}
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
                    payload: {
                      id: p.qrCodeId,
                      customer: p.customer,
                      name: p.name,
                      shape: p.shapeType || 'rect',
                      size: `${p.widthCm}x${p.heightCm}`,
                    },
                  })
                }
                maxHeightPx={540}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EFF6] bg-[#F8FBFE] px-5 py-3.5 text-[12px]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#52667D]">
                <span>
                  Temiz artık:{' '}
                  <strong className="font-mono-num text-[#0B7A75]">
                    {expandedSheet.cleanRemnants.length > 0
                      ? `${expandedSheet.cleanRemnants.map((r) => `${r.w}×${r.h}`).join(', ')} cm`
                      : 'Yok'}
                  </strong>
                </span>
                <span className="text-[#7890A8]">QR etiketi için herhangi bir parçaya tıklayın</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isIrregular && (
                  <button
                    type="button"
                    onClick={() => setShowBoundingBoxes((v) => !v)}
                    className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-[12px] font-bold transition-colors ${
                      showBoundingBoxes
                        ? 'border-[#E06D1F] bg-[#E06D1F] text-white'
                        : 'border-[#C8D9E8] bg-white text-[#0F2544] hover:border-[#00B5AD] hover:text-[#0B7A75]'
                    }`}
                  >
                    {showBoundingBoxes ? 'Kutu Sınırını Gizle' : 'Kutu vs Gerçek Göster'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const idx = expandedSheet.index;
                    setExpandedSheetIndex(null);
                    onOpenOperatorForSheet(idx);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#00B5AD] px-4 py-1.5 text-[12px] font-bold text-[#07202D] transition-colors hover:bg-[#00A29A]"
                >
                  <span>Kesim Sırası ({expandedSheet.cutSteps.length} adım)</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <QrModal item={qrPiece} onClose={() => setQrPiece(null)} />
    </div>
  );
}
