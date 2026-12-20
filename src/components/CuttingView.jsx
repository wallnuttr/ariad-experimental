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
                ? 'Düzensiz şekil parçaları bekleniyor'
                : 'Kesim planı için parça bekleniyor'
              : `${pendingPartCount} parça hesaplamaya hazır`}
          </h2>
          <p className="mt-2 text-[14px] leading-[1.6] text-[#52667D]">
            {pendingPartCount === 0
              ? isIrregular
                ? 'Yamuk, L-köşe, kemerli, U-çentikli veya S-dalga parçaları ekleyin ya da hazır düzensiz şekil senaryosunu tek tıkla yükleyin.'
                : 'Sol panelden ölçü girin, WhatsApp / fiş yükleyin veya hazır demo listesini tek tıkla başlatın.'
              : isIrregular
                ? 'NFP + BLF + Sürekli Sıkıştırma (ILSQN) motoruyla parçaları iç içe kenetleyin ve klasik kutu yerleşimiyle farkı görün.'
                : 'Optimum 2D giyotin yerleşimini, raf artığı eşleşmelerini ve 2 cm tasarruf fırsatını anında hesaplayın.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-[#52667D]">
            <span className={`rounded-full px-3 py-1 ${pendingPartCount === 0 ? 'bg-[#0F2544] text-white' : 'bg-[#E7F8F7] text-[#0B7A75]'}`}>
              1 · Demo Listesi Ekle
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

  return (
    <div key={calculationVersion} style={{ viewTransitionName: 'cutting-stage' }} className="space-y-4">
      {/* Layer 1A: Irregular CNC/Laser Polygon Interlocking Advantage Banner */}
      {isIrregular && bboxComparison && (
        <div
          style={{ animationDelay: '40ms' }}
          className="glide-in flex flex-col justify-between gap-3 rounded-xl border border-[#B4E6E2] border-l-4 border-l-[#00B5AD] bg-gradient-to-r from-[#E7F8F7] via-[#F4FCFB] to-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F2544] text-[#2EE6D6]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-[13.5px] leading-snug text-[#0F2544]">
              <strong className="font-bold text-[#0B7A75]">Düzensiz Şekil Yerleştirme (NFP + BLF + Sıkıştırma): </strong>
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
        <div
          style={{ animationDelay: '40ms' }}
          className="glide-in flex flex-col justify-between gap-3 rounded-xl border border-[#F2C9A8] border-l-4 border-l-[#E06D1F] bg-gradient-to-r from-[#FFF7EE] via-[#FFFBF7] to-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center"
        >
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
      <div
        style={{ animationDelay: '130ms' }}
        className="glide-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8E4EE] bg-white px-4 py-2.5 shadow-2xs"
      >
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

      {/* Layer 3: Compact 4-column no-scroll plate grid; click any card to zoom */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {visibleSheets.map((sheet, idx) => {
          const cardDelayMs = 200 + Math.min(idx * 105, 840);
          const shortTitle = sheet.isRemnant
            ? sheet.remnantId || `Raf #${sheet.index + 1}`
            : `Plaka #${sheet.index + 1}`;
          return (
            <article
              key={`${sheet.index}-${sheet.label}`}
              style={{ animationDelay: `${cardDelayMs}ms` }}
              className="glide-in group overflow-hidden rounded-xl border border-[#D8E4EE] bg-white shadow-2xs transition-all hover:border-[#00B5AD] hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setExpandedSheetIndex(sheet.index)}
                aria-label={`${sheet.label} büyüt`}
                className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5AD]"
              >
                <div className="flex items-center justify-between gap-1.5 border-b border-[#E6EFF6] bg-[#F8FBFE] px-3 py-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono-num text-[9px] font-bold uppercase tracking-wide ${
                        sheet.isRemnant
                          ? 'bg-[#E7F8F7] text-[#0B7A75]'
                          : 'bg-[#0F2544] text-[#2EE6D6]'
                      }`}
                    >
                      {sheet.isRemnant ? 'RAF' : 'PLAKA'}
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
                      className="h-3.5 w-3.5 text-[#7890A8] transition-colors group-hover:text-[#00B5AD]"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div className="p-2.5">
                  <SheetSvg
                    sheet={sheet}
                    customerNames={customerNames}
                    highlightedCustomer={highlightedCustomer}
                    showBoundingBoxes={showBoundingBoxes}
                    maxHeightPx={152}
                    animatePieces
                    pieceDelayBaseMs={cardDelayMs + 130}
                    compact
                  />

                  <div className="mt-2 flex items-center justify-between gap-1 text-[11px] text-[#52667D]">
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
                      <span className="shrink-0 font-semibold text-[#1D6FD6] group-hover:text-[#0B7A75]">
                        Büyüt →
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
