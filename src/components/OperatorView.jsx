import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  Share2,
  Download,
  Check,
  Scissors,
  QrCode,
} from 'lucide-react';
import SheetSvg from './SheetSvg.jsx';
import QrModal from './QrModal.jsx';
import { speakInstruction } from '../services/aiClient.js';
import { generatePlanDxf, downloadDxf } from '../engine/dxfExport.js';

export default function OperatorView({
  result,
  selectedSheetIndex,
  onSelectSheetIndex,
  pickedUids,
  onTogglePick,
  onEmergencyRecut,
}) {
  const { active, customerNames, material } = result;
  const sheets = active.sheets;
  const safeIndex = Math.min(selectedSheetIndex, Math.max(0, sheets.length - 1));
  const sheet = sheets[safeIndex];

  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState('');
  const [selectedPiece, setSelectedPiece] = useState(null);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [safeIndex, sheets.length]);

  useEffect(() => {
    if (!playing || !sheet) return undefined;
    if (stepIdx >= sheet.cutSteps.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setStepIdx((prev) => Math.min(sheet.cutSteps.length - 1, prev + 1));
    }, 1800);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, sheet]);

  if (!sheet) {
    return (
      <div className="rounded-lg border border-[#E5E5E0] bg-white p-8 text-center text-[13px] text-[#6B6D73]">
        Kesim planında görüntülenecek plaka yok.
      </div>
    );
  }

  const steps = sheet.cutSteps;
  const currentStep = steps[stepIdx] || null;

  async function handleSpeak() {
    if (!currentStep) return;
    setSpeaking(true);
    try {
      await speakInstruction(`Adım ${currentStep.localStepNo}. ${currentStep.instructionTr}`);
    } finally {
      setSpeaking(false);
    }
  }

  function handleCopyWhatsApp() {
    const lines = [
      `*ARIAD KESİM EMRİ — ${sheet.label}*`,
      `Malzeme: ${material.name} | Bıçak Payı: ${(result.kerfCm * 10).toFixed(1)} mm`,
      `Toplam Kesim: ${steps.length} adım | Yerleşen: ${sheet.placed.length} parça`,
      '',
      ...steps.map((s) => `${s.localStepNo}. ${s.instructionTr}`),
      '',
      sheet.cleanRemnants.length > 0
        ? `Rafa Ayrılacak Temiz Artıklar: ${sheet.cleanRemnants.map((r) => `${r.w}x${r.h} cm`).join(', ')}`
        : 'Temiz artık çıkmıyor.',
    ];
    const text = lines.join('\n');
    navigator.clipboard?.writeText(text);
    setCopiedMsg('WhatsApp kesim planı panoya kopyalandı.');
    setTimeout(() => setCopiedMsg(''), 3000);
  }

  return (
    <div className="space-y-4">
      {/* Sheet selector + Share bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E0] bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {sheets.map((s, idx) => (
            <button
              key={`${s.index}-${s.label}`}
              type="button"
              onClick={() => onSelectSheetIndex(idx)}
              className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${
                idx === safeIndex
                  ? 'bg-[#141517] text-white'
                  : 'border border-[#E5E5E0] bg-[#FAF9F6] text-[#3F4147] hover:bg-[#EFEFEA]'
              }`}
            >
              {s.isRemnant ? s.remnantId : `Plaka #${idx + 1}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadDxf(`ariad-plaka-${safeIndex + 1}.dxf`, generatePlanDxf({ sheets: [sheet] }, material.name))}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#141517] hover:bg-[#F6F6F3]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DXF İndir</span>
          </button>

          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#141517] hover:bg-[#F6F6F3]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>WhatsApp Planını Kopyala</span>
          </button>
        </div>
      </div>

      {copiedMsg && (
        <div className="rounded-md border border-[#1E6B4C]/30 bg-[#ECF6F1] px-3.5 py-2 text-[12px] text-[#1E6B4C]">
          {copiedMsg}
        </div>
      )}

      {/* Main Operator Cockpit */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Live Animated SVG */}
        <div className="space-y-3 rounded-lg border border-[#E5E5E0] bg-white p-4 xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-[#141517]">{sheet.label}</h3>
              <p className="text-[11px] text-[#6B6D73]">
                Kırmızı hat aktif giyotin kesim bıçağını gösterir — tüm kesimler uçtan uca düzdür.
              </p>
            </div>
            <span className="font-mono-num text-[12px] font-semibold text-[#C2571A]">
              Adım {steps.length > 0 ? stepIdx + 1 : 0} / {steps.length}
            </span>
          </div>

          <SheetSvg
            sheet={sheet}
            customerNames={customerNames}
            activeCutStep={currentStep}
            completedStepCount={stepIdx}
            pickedUids={pickedUids}
            onSelectPiece={(p) => setSelectedPiece(p)}
            maxHeightPx={460}
          />

          {/* Step Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEFEA] pt-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={stepIdx <= 0}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#141517] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Önceki</span>
              </button>

              <button
                type="button"
                disabled={steps.length <= 1}
                onClick={() => {
                  if (stepIdx >= steps.length - 1) setStepIdx(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#141517] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#2A2C30] disabled:opacity-40"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{playing ? 'Duraklat' : 'Adımları Oynat'}</span>
              </button>

              <button
                type="button"
                disabled={stepIdx >= steps.length - 1}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((p) => Math.min(steps.length - 1, p + 1));
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#141517] disabled:opacity-40"
              >
                <span>Sonraki</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!currentStep || speaking}
              onClick={handleSpeak}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C2571A]/40 bg-[#FDF6F0] px-3 py-1.5 text-[12px] font-medium text-[#C2571A] hover:bg-[#FAECE0] disabled:opacity-50"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{speaking ? 'Okunuyor…' : 'Sesli Oku (TTS)'}</span>
            </button>
          </div>
        </div>

        {/* Right: Active Step Card & Checklist */}
        <div className="flex flex-col gap-3 xl:col-span-5">
          {currentStep && (
            <div className="rounded-lg border border-[#C2571A]/35 bg-[#FDF6F0] p-4">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#C2571A]">
                <Scissors className="h-3.5 w-3.5" />
                <span>
                  Aktif Kesim · #{currentStep.localStepNo} ({currentStep.orientation === 'H' ? 'YATAY' : 'DİKEY'})
                </span>
              </div>
              <p className="mt-2 text-[14px] font-medium leading-snug text-[#141517]">
                {currentStep.instructionTr}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                <div className="rounded bg-white px-2.5 py-1.5">
                  <span className="text-[#6B6D73]">Kesim Ölçüsü: </span>
                  <strong className="text-[#141517]">{currentStep.cutFromOriginCm} cm</strong>
                </div>
                <div className="rounded bg-white px-2.5 py-1.5">
                  <span className="text-[#6B6D73]">Kesim Boyu: </span>
                  <strong className="text-[#141517]">{currentStep.spanCm} cm</strong>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 rounded-lg border border-[#E5E5E0] bg-white p-4">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#141517]">
              Kesim Sırası Listesi ({steps.length} Adım)
            </h4>
            <div className="mt-2.5 max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
              {steps.map((s, idx) => {
                const isCurrent = idx === stepIdx;
                const isDone = idx < stepIdx;
                return (
                  <button
                    key={s.localStepNo}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStepIdx(idx);
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-md border p-2.5 text-left text-[12px] transition-colors ${
                      isCurrent
                        ? 'border-[#C2571A] bg-[#FDF6F0]'
                        : isDone
                          ? 'border-[#ECECE7] bg-[#FAF9F6] text-[#6B6D73]'
                          : 'border-[#ECECE7] bg-white hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono-num text-[10px] font-semibold ${
                        isCurrent
                          ? 'bg-[#C2571A] text-white'
                          : isDone
                            ? 'bg-[#ECF6F1] text-[#1E6B4C]'
                            : 'bg-[#F3F3EF] text-[#5E6066]'
                      }`}
                    >
                      {isDone ? <Check className="h-3 w-3" /> : s.localStepNo}
                    </span>
                    <span className="leading-snug">{s.instructionTr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Per-sheet QR Digital Picking & Sorting Catalog */}
      <div className="rounded-lg border border-[#E5E5E0] bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-[13px] font-semibold text-[#141517]">
            Bu Plakadan Çıkan Parçalar · QR Ayıklama Listesi ({sheet.placed.length} parça)
          </h4>
          <span className="font-mono-num text-[12px] text-[#5E6066]">
            {sheet.placed.filter((p) => pickedUids?.has(p.uid)).length} / {sheet.placed.length} ayıklandı
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sheet.placed.map((p) => {
            const isPicked = pickedUids?.has(p.uid);
            return (
              <div
                key={p.uid}
                className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-[12px] transition-colors ${
                  isPicked ? 'border-[#1E6B4C]/40 bg-[#F5FAF7]' : 'border-[#ECEBE6] bg-[#FAF9F6]'
                }`}
              >
                <label className="flex min-w-0 cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(isPicked)}
                    onChange={() => onTogglePick?.(p.uid)}
                    className="mt-0.5 h-3.5 w-3.5 accent-[#1E6B4C]"
                  />
                  <div className="min-w-0">
                    <div className={`truncate font-medium ${isPicked ? 'text-[#1E6B4C] line-through' : 'text-[#141517]'}`}>
                      {p.name} · {p.placedW}×{p.placedH}
                    </div>
                    <div className="truncate text-[11px] text-[#5E6066]">
                      {p.customer} → {p.stagingArea} ({p.dueDate})
                    </div>
                  </div>
                </label>

                <button
                  type="button"
                  onClick={() => setSelectedPiece(p)}
                  title="QR Etiket & Hasarlı Yeniden Kesim"
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D8D7D0] bg-white px-2 py-1 text-[11px] font-medium text-[#141517] hover:bg-[#141517] hover:text-white"
                >
                  <QrCode className="h-3 w-3" aria-hidden="true" />
                  <span>QR</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <QrModal
        item={
          selectedPiece
            ? {
                title: 'Parça QR İzlenebilirlik Etiketi',
                code: selectedPiece.qrCodeId || selectedPiece.uid,
                dimensions: `${selectedPiece.placedW} × ${selectedPiece.placedH} cm`,
                subtitle: `${selectedPiece.name} · ${selectedPiece.customer}`,
                meta: `${sheet.label} · Parti: ${selectedPiece.sheetLot || sheet.batchLot} · Sıra #${selectedPiece.cutOrder || 1}`,
                storageLocation: selectedPiece.stagingArea || `Palet · ${selectedPiece.customer}`,
                scheduledUse: `${selectedPiece.dueDate || 'Planlı sevkiyat'} (${selectedPiece.nextOperation || 'Montaj'})`,
                labelingMode:
                  selectedPiece.labelingMode ||
                  (selectedPiece.surfaceGrade === 'internal' ? 'Arka Köşe Lazer QR' : 'Termal Yapışkanlı QR'),
                isPicked: pickedUids?.has(selectedPiece.uid),
                onTogglePick: onTogglePick ? () => onTogglePick(selectedPiece.uid) : undefined,
                onEmergencyRecut: onEmergencyRecut ? () => onEmergencyRecut(selectedPiece) : undefined,
                payload: {
                  id: selectedPiece.qrCodeId,
                  customer: selectedPiece.customer,
                  name: selectedPiece.name,
                  size: `${selectedPiece.placedW}x${selectedPiece.placedH}`,
                  lot: selectedPiece.sheetLot,
                  staging: selectedPiece.stagingArea,
                  due: selectedPiece.dueDate,
                },
              }
            : null
        }
        onClose={() => setSelectedPiece(null)}
      />
    </div>
  );
}
