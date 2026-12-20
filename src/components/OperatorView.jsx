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
} from 'lucide-react';
import SheetSvg from './SheetSvg.jsx';
import { speakInstruction } from '../services/aiClient.js';
import { generatePlanDxf, downloadDxf } from '../engine/dxfExport.js';

export default function OperatorView({ result, selectedSheetIndex, onSelectSheetIndex }) {
  const { active, customerNames, material } = result;
  const sheets = active.sheets;
  const safeIndex = Math.min(selectedSheetIndex, Math.max(0, sheets.length - 1));
  const sheet = sheets[safeIndex];

  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState('');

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
      <div className="rounded-xl border border-dashed border-[#BFD4E4] bg-white p-10 text-center text-[13px] text-[#52667D]">
        Kesim planında görüntülenecek plaka yok. Önce sol panelden parça ekleyip kesim hesabını başlatın.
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
      `*CUTMAXXER (by Ariad) KESİM EMRİ — ${sheet.label}*`,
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8E4EE] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {sheets.map((s, idx) => {
            const newPlateOrder = sheets.filter((item, i) => !item.isRemnant && i <= idx).length || 1;
            const pillLabel = s.isRemnant
              ? s.remnantId
              : result.isIrregularMode
                ? `CNC Plaka #${newPlateOrder}`
                : `Plaka #${newPlateOrder}`;
            return (
              <button
                key={`${s.index}-${s.label}`}
                type="button"
                onClick={() => onSelectSheetIndex(idx)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  idx === safeIndex
                    ? 'bg-[#0F2544] text-white shadow-2xs'
                    : 'border border-[#D8E4EE] bg-[#F7FBFE] text-[#3E5269] hover:border-[#00B5AD] hover:text-[#0F2544]'
                }`}
              >
                {pillLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadDxf(`cutmaxxer-plaka-${safeIndex + 1}.dxf`, generatePlanDxf({ sheets: [sheet] }, material.name))}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#C8D9E8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] hover:border-[#00B5AD] hover:text-[#0B7A75]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DXF İndir</span>
          </button>

          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#C8D9E8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] hover:border-[#00B5AD] hover:text-[#0B7A75]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>WhatsApp Planını Kopyala</span>
          </button>
        </div>
      </div>

      {copiedMsg && (
        <div className="rounded-lg border border-[#B4E6E2] bg-[#E7F8F7] px-3.5 py-2 text-[12px] font-medium text-[#0B7A75]">
          {copiedMsg}
        </div>
      )}

      {/* Main Operator Cockpit */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Live Animated SVG */}
        <div className="space-y-3 rounded-xl border border-[#D8E4EE] bg-white p-4 shadow-2xs xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-bold text-[#0F2544]">{sheet.label}</h3>
              <p className="text-[11px] text-[#52667D]">
                Turuncu hat aktif giyotin kesim bıçağını gösterir — tüm kesimler uçtan uca düzdür.
              </p>
            </div>
            <span className="rounded-full bg-[#FFF6EE] px-2.5 py-1 font-mono-num text-[12px] font-bold text-[#C85A14]">
              Adım {steps.length > 0 ? stepIdx + 1 : 0} / {steps.length}
            </span>
          </div>

          <SheetSvg
            sheet={sheet}
            customerNames={customerNames}
            activeCutStep={currentStep}
            completedStepCount={stepIdx}
            maxHeightPx={460}
          />

          {/* Step Transport Controls (large, tablet-friendly buttons) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EFF6] pt-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={stepIdx <= 0}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#C8D9E8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] hover:border-[#00B5AD] disabled:opacity-40"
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
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F2544] px-4 py-1.5 text-[12px] font-bold text-white hover:bg-[#193A68] disabled:opacity-40"
              >
                {playing ? <Pause className="h-3.5 w-3.5 text-[#2EE6D6]" /> : <Play className="h-3.5 w-3.5 text-[#2EE6D6]" />}
                <span>{playing ? 'Duraklat' : 'Adımları Oynat'}</span>
              </button>

              <button
                type="button"
                disabled={stepIdx >= steps.length - 1}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx((p) => Math.min(steps.length - 1, p + 1));
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#C8D9E8] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0F2544] hover:border-[#00B5AD] disabled:opacity-40"
              >
                <span>Sonraki</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!currentStep || speaking}
              onClick={handleSpeak}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#B4E6E2] bg-[#E7F8F7] px-3.5 py-1.5 text-[12px] font-semibold text-[#0B7A75] hover:bg-[#D4F2F0] disabled:opacity-50"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{speaking ? 'Okunuyor…' : 'Sesli Oku (TTS)'}</span>
            </button>
          </div>
        </div>

        {/* Right: Active Step Card & Checklist */}
        <div className="flex flex-col gap-3 xl:col-span-5">
          {currentStep && (
            <div className="rounded-xl border border-[#F2C9A8] bg-[#FFF6EE] p-4 shadow-2xs">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#C85A14]">
                <Scissors className="h-3.5 w-3.5" />
                <span>
                  Aktif Kesim · #{currentStep.localStepNo} ({currentStep.orientation === 'H' ? 'YATAY' : 'DİKEY'})
                </span>
              </div>
              <p className="mt-2 text-[14px] font-semibold leading-snug text-[#0F2544]">
                {currentStep.instructionTr}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                <div className="rounded-lg border border-[#F2C9A8]/60 bg-white px-2.5 py-2">
                  <span className="text-[#52667D]">Kesim Ölçüsü: </span>
                  <strong className="text-[#0F2544]">{currentStep.cutFromOriginCm} cm</strong>
                </div>
                <div className="rounded-lg border border-[#F2C9A8]/60 bg-white px-2.5 py-2">
                  <span className="text-[#52667D]">Kesim Boyu: </span>
                  <strong className="text-[#0F2544]">{currentStep.spanCm} cm</strong>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 rounded-xl border border-[#D8E4EE] bg-white p-4 shadow-2xs">
            <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#0F2544]">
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
                    className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left text-[12px] transition-colors ${
                      isCurrent
                        ? 'border-[#E06D1F] bg-[#FFF6EE] text-[#0F2544]'
                        : isDone
                          ? 'border-[#E6EFF6] bg-[#F7FBFE] text-[#6B8199]'
                          : 'border-[#E6EFF6] bg-white text-[#0F2544] hover:border-[#BFD4E4] hover:bg-[#F7FBFE]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono-num text-[10px] font-bold ${
                        isCurrent
                          ? 'bg-[#E06D1F] text-white'
                          : isDone
                            ? 'bg-[#E7F8F7] text-[#0B7A75]'
                            : 'bg-[#EDF4FA] text-[#52667D]'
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
    </div>
  );
}
