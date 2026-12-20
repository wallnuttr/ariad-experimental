import React, { useState, useEffect } from 'react';
import {
  BookmarkPlus,
  Check,
  AlertTriangle,
  Download,
  Play,
  ListPlus,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import SheetSvg, { getCustomerColor } from './SheetSvg.jsx';
import QrModal from './QrModal.jsx';
import { generatePlanDxf, downloadDxf } from '../engine/dxfExport.js';

const TL_FMT = new Intl.NumberFormat('tr-TR');

function getShortSheetTitle(sheet) {
  if (sheet.isRemnant) return sheet.remnantId || 'Raf Artığı';
  const match = sheet.label.match(/Yeni Plaka #\d+/);
  return match ? match[0] : sheet.label;
}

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
  const [zoomSheetIndex, setZoomSheetIndex] = useState(null);
  const [qrPiece, setQrPiece] = useState(null);

  const visibleSheets = active.sheets.filter((s) => {
    if (sheetFilter === 'new') return !s.isRemnant;
    if (sheetFilter === 'remnant') return s.isRemnant;
    return true;
  });

  const zoomedPos = zoomSheetIndex === null ? -1 : visibleSheets.findIndex((s) => s.index === zoomSheetIndex);
  const zoomedSheet = zoomedPos >= 0 ? visibleSheets[zoomedPos] : null;

  useEffect(() => {
    if (!zoomedSheet) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (qrPiece) setQrPiece(null);
        else setZoomSheetIndex(null);
      } else if (!qrPiece && e.key === 'ArrowRight' && zoomedPos < visibleSheets.length - 1) {
        setZoomSheetIndex(visibleSheets[zoomedPos + 1].index);
      } else if (!qrPiece && e.key === 'ArrowLeft' && zoomedPos > 0) {
        setZoomSheetIndex(visibleSheets[zoomedPos - 1].index);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedSheet, zoomedPos, visibleSheets, qrPiece]);

  // Calm empty stage until user adds parts and clicks "Kesim Hesabını Yap"
  if (!hasCalculated) {
    return (
      <div
        style={{ viewTransitionName: 'cutting-stage' }}
        className="cad-grid flex min-h-[440px] flex-col items-center justify-center rounded-lg border border-dashed border-[#D8D7D0] px-6 py-16 text-center"
      >
        <div className="max-w-[44ch]">
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[#141517]">
            {pendingPartCount === 0
              ? 'Kesim planı için parça bekleniyor'
              : `${pendingPartCount} parça hesaplamaya hazır`}
          </h2>
          <p className="mt-2 text-[14px] leading-[1.6] text-[#5E6066]">
            {pendingPartCount === 0
              ? 'Sol panelden parça ölçülerini elle girin, WhatsApp / fiş yükleyin veya hazır demo listesini tek tıkla ekleyin.'
              : 'Optimum 2D giyotin yerleşimini, raf artığı eşleşmelerini ve 2 cm fırsatlarını görmek için kesim hesabını başlatın.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {pendingPartCount === 0 ? (
              <button
                type="button"
                onClick={onLoadDemoParts}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D7D0] bg-white px-4 py-2.5 text-[13px] font-medium text-[#141517] transition-colors hover:border-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
              >
                <ListPlus className="h-4 w-4" aria-hidden="true" />
                <span>Demo Listesi Ekle</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCalculate}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B8501A] px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#9C4214] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8501A] focus-visible:ring-offset-2"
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
    <div key={calculationVersion} style={{ viewTransitionName: 'cutting-stage' }} className="space-y-3.5">
      {/* Layer 1: Proactive 2 cm opportunity strip */}
      {designOpportunity && (
        <div className="glide-in flex flex-col justify-between gap-2.5 rounded-lg border border-[#E2C5B2] bg-[#FCF6F1] px-4 py-3 sm:flex-row sm:items-center">
          <p className="text-[13px] leading-snug text-[#141517]">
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
                {designOpportunity.partName} desen kilidi açılırsa{' '}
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
            className="shrink-0 rounded-md bg-[#B8501A] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#9C4214] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8501A] focus-visible:ring-offset-2"
          >
            Ölçüyü Uygula
          </button>
        </div>
      )}

      {active.unplaced.length > 0 && (
        <div
          role="alert"
          className="glide-in flex items-center gap-2.5 rounded-lg border border-[#E5B8B2] bg-[#FCF2F0] px-4 py-2.5 text-[13px] text-[#7F2319]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {active.unplaced.length} parça mevcut plaka ebadına ({plate.widthCm}×{plate.heightCm} cm) sığmadı.
            Maliyet & Teklif sekmesinden daha büyük plaka seçin.
          </span>
        </div>
      )}

      {/* Layer 2: Single slim toolbar */}
      <div
        style={{ animationDelay: '90ms' }}
        className="glide-in flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#E2E1DB] bg-white px-3.5 py-2"
      >
        <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#4A4C52]">
          {customerNames.map((cust) => {
            const c = getCustomerColor(cust, customerNames);
            const selected = highlightedCustomer === cust;
            return (
              <button
                key={cust}
                type="button"
                onClick={() => setHighlightedCustomer(selected ? null : cust)}
                className={`inline-flex items-center gap-1.5 rounded px-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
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
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D7D0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#141517] transition-colors hover:border-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DXF</span>
          </button>

          {active.generatedRemnants.length > 0 && (
            <button
              type="button"
              disabled={remnantsAlreadySaved}
              onClick={onSaveGeneratedRemnants}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B4C] ${
                remnantsAlreadySaved
                  ? 'border border-[#D5E6DD] bg-[#F5FAF7] text-[#1E6B4C] opacity-80'
                  : 'border border-[#1E6B4C]/35 bg-[#ECF6F1] text-[#1E6B4C] hover:bg-[#DFF0E8]'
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
          className="rounded-md border border-[#1E6B4C]/30 bg-[#F5FAF7] px-4 py-2 text-[13px] text-[#1E6B4C]"
        >
          {remnantsSavedNotice}
        </div>
      )}

      {/* Layer 3: Compact 4-column no-scroll grid (click any sheet to enlarge) */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {visibleSheets.map((sheet, idx) => {
          const cardDelayMs = 150 + Math.min(idx * 105, 630);
          return (
            <button
              key={`${sheet.index}-${sheet.label}`}
              type="button"
              onClick={() => setZoomSheetIndex(sheet.index)}
              style={{ animationDelay: `${cardDelayMs}ms` }}
              aria-label={`${sheet.label} büyüt`}
              className="glide-in group flex flex-col rounded-lg border border-[#E2E1DB] bg-white p-2.5 text-left transition-colors hover:border-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
            >
              <div className="mb-1.5 flex items-center justify-between gap-1">
                <span className="truncate text-[12px] font-semibold text-[#141517]">
                  {getShortSheetTitle(sheet)}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono-num text-[11px] font-medium text-[#5E6066]">
                    %{sheet.utilizationPct}
                  </span>
                  <Maximize2
                    className="h-3 w-3 text-[#9A9CA3] transition-colors group-hover:text-[#141517]"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="w-full">
                <SheetSvg
                  sheet={sheet}
                  customerNames={customerNames}
                  highlightedCustomer={highlightedCustomer}
                  animatePieces
                  pieceDelayBaseMs={cardDelayMs + 130}
                  compact
                  maxHeightPx={152}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-1 font-mono-num text-[11px] text-[#5E6066]">
                <span>
                  {sheet.widthCm}×{sheet.heightCm}
                </span>
                <span className={sheet.isRemnant ? 'font-medium text-[#1E6B4C]' : ''}>
                  {sheet.isRemnant ? 'Raf · 0 TL' : `${sheet.placed.length} parça`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded Sheet Lightbox Modal */}
      {zoomedSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="zoom-sheet-title"
          onClick={() => setZoomSheetIndex(null)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glide-in w-full max-w-[860px] rounded-lg border border-[#E2E1DB] bg-white p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 id="zoom-sheet-title" className="text-[16px] font-semibold text-[#141517]">
                  {zoomedSheet.label}
                  {zoomedSheet.isRemnant && (
                    <span className="ml-2 font-mono-num text-[13px] font-medium text-[#1E6B4C]">0 TL</span>
                  )}
                </h3>
                <p className="mt-0.5 text-[12px] text-[#5E6066]">
                  Doluluk <strong className="font-mono-num text-[#141517]">%{zoomedSheet.utilizationPct}</strong> ·{' '}
                  <strong className="font-mono-num text-[#141517]">{zoomedSheet.placed.length}</strong> parça ·
                  QR etiketi için herhangi bir parçaya tıklayın.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={zoomedPos <= 0}
                  aria-label="Önceki plaka"
                  onClick={() => setZoomSheetIndex(visibleSheets[zoomedPos - 1].index)}
                  className="rounded-md border border-[#D8D7D0] p-1.5 text-[#141517] transition-colors hover:bg-[#F3F2EE] disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="font-mono-num text-[12px] text-[#5E6066]">
                  {zoomedPos + 1} / {visibleSheets.length}
                </span>
                <button
                  type="button"
                  disabled={zoomedPos >= visibleSheets.length - 1}
                  aria-label="Sonraki plaka"
                  onClick={() => setZoomSheetIndex(visibleSheets[zoomedPos + 1].index)}
                  className="rounded-md border border-[#D8D7D0] p-1.5 text-[#141517] transition-colors hover:bg-[#F3F2EE] disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const targetIdx = zoomedSheet.index;
                    setZoomSheetIndex(null);
                    onOpenOperatorForSheet(targetIdx);
                  }}
                  className="ml-1 rounded-md bg-[#141517] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#2A2C30]"
                >
                  Kesim Sırası ({zoomedSheet.cutSteps.length})
                </button>

                <button
                  type="button"
                  aria-label="Büyütülmüş plakayı kapat"
                  onClick={() => setZoomSheetIndex(null)}
                  className="rounded-md p-1.5 text-[#5E6066] hover:bg-[#F3F2EE] hover:text-[#141517]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <SheetSvg
              sheet={zoomedSheet}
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
              maxHeightPx={540}
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#5E6066]">
              <span>
                Temiz artık:{' '}
                <strong className="font-mono-num text-[#1E6B4C]">
                  {zoomedSheet.cleanRemnants.length > 0
                    ? `${zoomedSheet.cleanRemnants.map((r) => `${r.w}×${r.h}`).join(', ')} cm`
                    : 'Yok'}
                </strong>
              </span>
              <span>Ok tuşları (← →) ile plakalar arasında gezinebilir, Esc ile kapatabilirsiniz.</span>
            </div>
          </div>
        </div>
      )}

      <QrModal item={qrPiece} onClose={() => setQrPiece(null)} />
    </div>
  );
}
