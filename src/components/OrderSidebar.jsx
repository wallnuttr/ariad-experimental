import React, { useState, useRef } from 'react';
import {
  MessageSquareText,
  Camera,
  Mic,
  MicOff,
  Plus,
  Trash2,
  Lock,
  Unlock,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  Play,
  ListPlus,
} from 'lucide-react';
import { getCustomerColor } from './SheetSvg.jsx';
import { parseOrderViaAi, transcribeAudioViaAi } from '../services/aiClient.js';
import { SHAPE_CATALOG } from '../engine/irregularPacking.js';

export default function OrderSidebar({
  cuttingMode = 'guillotine',
  parts,
  customerNames,
  material,
  sampleWhatsapp,
  enablePooling,
  onTogglePooling,
  enableRemnants,
  onToggleRemnants,
  kerfCm,
  onChangeKerf,
  trimCm,
  onChangeTrim,
  onAddParts,
  onUpdatePart,
  onDeletePart,
  onLoadDemoParts,
  onClearParts,
  onCalculate,
  hasCalculated,
  hasPendingChanges,
}) {
  // Progressive disclosure: 2 calm sidebar modes + compact expandable part rows
  const [railMode, setRailMode] = useState('list'); // 'list' | 'ai'
  const [showSettings, setShowSettings] = useState(false);
  const [expandedPartId, setExpandedPartId] = useState(null);
  const [showManualForm, setShowManualForm] = useState(false);

  const [aiTab, setAiTab] = useState('text'); // 'text' | 'photo' | 'voice'
  const [waText, setWaText] = useState(sampleWhatsapp || '');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [recording, setRecording] = useState(false);

  const [newPart, setNewPart] = useState({
    customer: customerNames[0] || 'Yeni Sipariş',
    name: '',
    widthCm: 60,
    heightCm: 90,
    qty: 2,
    shapeType: 'trapezoid',
    grainLock: material.grainLockDefault,
  });

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fileInputRef = useRef(null);

  const totalPieceCount = parts.reduce((sum, p) => sum + (Number(p.qty) || 0), 0);

  async function handleParseText() {
    if (!waText.trim()) return;
    setAiBusy(true);
    setAiMessage('');
    try {
      const res = await parseOrderViaAi({
        text: waText,
        defaultGrainLock: material.grainLockDefault,
      });
      if (res.parts && res.parts.length > 0) {
        onAddParts(res.parts);
        const providerLabel =
          res.source === 'eachlabs'
            ? `Eachlabs · ${res.model}`
            : res.source === 'gemini'
              ? `Gemini · ${res.model}`
              : 'Yerel Ayrıştırıcı';
        setAiMessage(`${res.parts.length} parça kesim listesine eklendi (${providerLabel}).`);
      } else {
        setAiMessage('Ölçü bulunamadı. Örnek: “4 tane 60x120 raf, 2 adet 70x180 yan”.');
      }
    } finally {
      setAiBusy(false);
    }
  }

  function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setAiBusy(true);
      setAiMessage('');
      try {
        const res = await parseOrderViaAi({
          imageDataUrl: String(reader.result || ''),
          defaultGrainLock: material.grainLockDefault,
        });
        if (res.parts && res.parts.length > 0) {
          onAddParts(res.parts);
          const providerLabel =
            res.source === 'eachlabs'
              ? 'Eachlabs Vision'
              : res.source === 'gemini'
                ? `Gemini Vision · ${res.model}`
                : 'Örnek Fiş';
          setAiMessage(res.note || `${res.parts.length} parça fişten okundu (${providerLabel}).`);
        } else {
          setAiMessage('Fiş fotoğrafından parça çıkarılamadı.');
        }
      } finally {
        setAiBusy(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleToggleVoice() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    setAiMessage('');
    if (navigator.mediaDevices && window.MediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = async () => {
            setAiBusy(true);
            try {
              const base64 = String(reader.result || '').split(',')[1] || '';
              const res = await transcribeAudioViaAi({
                audioBase64: base64,
                mimeType: blob.type,
                defaultGrainLock: material.grainLockDefault,
              });
              if (!res.fallback && res.parts?.length > 0) {
                onAddParts(res.parts);
                const voiceProvider = res.source === 'gemini' ? `Gemini · ${res.model}` : 'Eachlabs Deepgram';
                setAiMessage(`“${res.transcript}” → ${res.parts.length} parça eklendi (${voiceProvider}).`);
              } else {
                startBrowserSpeechFallback();
              }
            } finally {
              setAiBusy(false);
            }
          };
          reader.readAsDataURL(blob);
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setRecording(true);
        setAiMessage('Dinleniyor… Durdurmak için tekrar basın.');
        return;
      } catch {
        // fall through
      }
    }
    startBrowserSpeechFallback();
  }

  function startBrowserSpeechFallback() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setAiMessage('Tarayıcı mikrofon desteği yok; WhatsApp sekmesini kullanabilirsiniz.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    setRecording(true);
    setAiMessage('Ses tanıma dinliyor…');
    rec.onresult = async (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || '';
      setRecording(false);
      if (spoken) {
        setWaText(spoken);
        setAiTab('text');
        const parsed = await parseOrderViaAi({ text: spoken, defaultGrainLock: material.grainLockDefault });
        if (parsed.parts?.length > 0) {
          onAddParts(parsed.parts);
          setAiMessage(`“${spoken}” → ${parsed.parts.length} parça eklendi.`);
        } else {
          setAiMessage(`Algılanan: “${spoken}” — ölçüleri kontrol edin.`);
        }
      }
    };
    rec.onerror = () => {
      setRecording(false);
      setAiMessage('Ses algılanamadı; mikrofon iznini kontrol edin.');
    };
    rec.onend = () => setRecording(false);
    rec.start();
  }

  function handleAddManualPart(e) {
    e.preventDefault();
    const w = Number(newPart.widthCm);
    const h = Number(newPart.heightCm);
    const qty = Math.max(1, Math.floor(Number(newPart.qty) || 1));
    if (!w || !h) return;
    onAddParts([
      {
        id: `man-${Date.now()}`,
        customer: newPart.customer.trim() || 'Genel Sipariş',
        name: newPart.name.trim() || `Parça ${parts.length + 1}`,
        widthCm: w,
        heightCm: h,
        qty,
        shapeType: cuttingMode === 'irregular' ? newPart.shapeType || 'trapezoid' : 'rect',
        grainLock: newPart.grainLock,
      },
    ]);
    setNewPart((prev) => ({ ...prev, name: '' }));
  }

  return (
    <aside className="no-print flex w-full flex-col gap-3 lg:w-[340px] lg:shrink-0">
      {/* Main unified rail surface */}
      <div className="overflow-hidden rounded-xl border border-[#DCE7F0] bg-white shadow-[0_1px_3px_rgba(15,37,68,0.05)]">
        {/* Clean 2-tab underline switcher */}
        <div className="grid grid-cols-2 border-b border-[#E8F0F6] px-2 text-[13px] font-semibold">
          <button
            type="button"
            onClick={() => setRailMode('list')}
            className={`relative py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5AD] ${
              railMode === 'list' ? 'text-[#0F2544]' : 'text-[#627992] hover:text-[#0F2544]'
            }`}
          >
            Kesim Listesi <span className="font-mono-num text-[11.5px] text-[#0B7A75]">({totalPieceCount})</span>
            {railMode === 'list' && (
              <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#00B5AD]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setRailMode('ai')}
            className={`relative py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5AD] ${
              railMode === 'ai' ? 'text-[#0F2544]' : 'text-[#627992] hover:text-[#0F2544]'
            }`}
          >
            AI Sipariş Ekle
            {railMode === 'ai' && (
              <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#00B5AD]" />
            )}
          </button>
        </div>

        <div className="p-3.5">
        {/* Mode A: Clean 2-line Scannable Parts List (zero title clipping) */}
        {railMode === 'list' && (
          <div>
            {/* Primary Workflow Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onLoadDemoParts}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#D4E2EE] bg-[#F8FBFE] px-2.5 text-[12px] font-semibold text-[#0F2544] transition-colors hover:border-[#00B5AD] hover:bg-[#E7F8F7]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
              >
                <ListPlus className="h-3.5 w-3.5 text-[#0B7A75]" aria-hidden="true" />
                <span>Demo Listesi</span>
              </button>

              <button
                type="button"
                disabled={parts.length === 0}
                onClick={onCalculate}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                  hasPendingChanges || !hasCalculated
                    ? 'bg-[#00B5AD] text-[#07202D] shadow-xs hover:bg-[#00A29A] focus-visible:ring-[#00B5AD]'
                    : 'bg-[#0F2544] text-white hover:bg-[#193A68] focus-visible:ring-[#0F2544]'
                }`}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{hasCalculated && hasPendingChanges ? 'Yeniden Hesapla' : 'Kesim Hesapla'}</span>
              </button>
            </div>

            {parts.length > 0 && (
              <div className="mt-3 mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#6B829B]">
                <span>{parts.length} kalem · {totalPieceCount} parça</span>
                <button
                  type="button"
                  onClick={onClearParts}
                  className="font-semibold text-[#6B829B] transition-colors hover:text-[#C0392B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                >
                  Temizle
                </button>
              </div>
            )}

            {parts.length === 0 ? (
              <div className="mt-3 rounded-lg border border-dashed border-[#C8D9E8] bg-[#F8FBFE] px-4 py-6 text-center text-[12px] leading-relaxed text-[#52667D]">
                Parça eklemek için <strong>Demo Listesi</strong>&apos;ne basın veya aşağıdan ölçü girin.
              </div>
            ) : (
              <div className="max-h-[404px] divide-y divide-[#EEF3F8] overflow-y-auto pr-0.5">
                {parts.map((part) => {
                  const color = getCustomerColor(part.customer, customerNames);
                  const isExpanded = expandedPartId === part.id;
                  const shapeShort =
                    cuttingMode === 'irregular'
                      ? (SHAPE_CATALOG.find((s) => s.id === (part.shapeType || 'rect')) || SHAPE_CATALOG[5]).shortLabel
                      : null;
                  return (
                    <div
                      key={part.id}
                      className={`group transition-colors ${isExpanded ? 'rounded-lg bg-[#F5FAFD]' : 'hover:bg-[#FAFDFE]'}`}
                    >
                      <div className="flex items-start justify-between gap-2 px-1.5 py-2.5">
                        <button
                          type="button"
                          onClick={() => setExpandedPartId(isExpanded ? null : part.id)}
                          className="min-w-0 flex-1 text-left focus-visible:outline-none"
                        >
                          {/* Line 1: Full unobstructed part name */}
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: color.dot }}
                            />
                            <span className="truncate text-[12.5px] font-semibold text-[#0F2544]">
                              {part.name}
                            </span>
                          </div>

                          {/* Line 2: Customer + shape on left, crisp monospace size on right */}
                          <div className="mt-1 flex items-center justify-between gap-2 pl-4">
                            <span className="flex min-w-0 items-center gap-1.5 truncate text-[11px] text-[#627992]">
                              <span className="truncate">{part.customer}</span>
                              {shapeShort && (
                                <span className="shrink-0 rounded bg-[#E7F8F7] px-1.5 py-0.2 font-medium text-[#0B7A75]">
                                  {shapeShort}
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 font-mono-num text-[11.5px] font-semibold text-[#0F2544]">
                              {part.widthCm}×{part.heightCm} · ×{part.qty}
                            </span>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5 pt-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            aria-label={
                              part.grainLock
                                ? `${part.name} desen yönü kilidini aç`
                                : `${part.name} desen yönünü kilitle`
                            }
                            title={part.grainLock ? 'Desen yönü kilitli' : '90° döndürme serbest'}
                            onClick={() => onUpdatePart(part.id, { grainLock: !part.grainLock })}
                            className={`rounded p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                              part.grainLock ? 'text-[#0F2544]' : 'text-[#9BB0C4] hover:text-[#0F2544]'
                            }`}
                          >
                            {part.grainLock ? (
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label={`${part.name} parçasını sil`}
                            title="Parçayı sil"
                            onClick={() => onDeletePart(part.id)}
                            className="rounded p-1 text-[#9BB0C4] transition-colors hover:text-[#C0392B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="space-y-2 border-t border-[#E6EFF6] bg-[#F7FBFE] px-2.5 py-2">
                          <div className="grid grid-cols-3 gap-1.5">
                            <label className="flex items-center gap-1 rounded-md border border-[#D8E4EE] bg-white px-2 py-1 focus-within:ring-2 focus-within:ring-[#00B5AD]">
                              <span className="text-[11px] text-[#52667D]">En</span>
                              <input
                                type="number"
                                name={`w-${part.id}`}
                                autoComplete="off"
                                step="0.5"
                                min="5"
                                value={part.widthCm}
                                onChange={(e) => onUpdatePart(part.id, { widthCm: Number(e.target.value) })}
                                className="w-full bg-transparent text-right font-mono-num text-[12px] font-semibold text-[#0F2544] focus:outline-none"
                              />
                            </label>
                            <label className="flex items-center gap-1 rounded-md border border-[#D8E4EE] bg-white px-2 py-1 focus-within:ring-2 focus-within:ring-[#00B5AD]">
                              <span className="text-[11px] text-[#52667D]">Boy</span>
                              <input
                                type="number"
                                name={`h-${part.id}`}
                                autoComplete="off"
                                step="0.5"
                                min="5"
                                value={part.heightCm}
                                onChange={(e) => onUpdatePart(part.id, { heightCm: Number(e.target.value) })}
                                className="w-full bg-transparent text-right font-mono-num text-[12px] font-semibold text-[#0F2544] focus:outline-none"
                              />
                            </label>
                            <label className="flex items-center gap-1 rounded-md border border-[#D8E4EE] bg-white px-2 py-1 focus-within:ring-2 focus-within:ring-[#00B5AD]">
                              <span className="text-[11px] text-[#52667D]">Adet</span>
                              <input
                                type="number"
                                name={`q-${part.id}`}
                                autoComplete="off"
                                min="1"
                                max="100"
                                value={part.qty}
                                onChange={(e) => onUpdatePart(part.id, { qty: Math.max(1, Number(e.target.value)) })}
                                className="w-full bg-transparent text-right font-mono-num text-[12px] font-semibold text-[#0F2544] focus:outline-none"
                              />
                            </label>
                          </div>

                          {cuttingMode === 'irregular' && (
                            <div className="grid grid-cols-3 gap-1">
                              {SHAPE_CATALOG.map((sh) => {
                                const active = (part.shapeType || 'rect') === sh.id;
                                return (
                                  <button
                                    key={sh.id}
                                    type="button"
                                    onClick={() => onUpdatePart(part.id, { shapeType: sh.id })}
                                    className={`rounded border px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                                      active
                                        ? 'border-[#00B5AD] bg-[#0F2544] text-[#2EE6D6]'
                                        : 'border-[#D8E4EE] bg-white text-[#52667D] hover:border-[#00B5AD]'
                                    }`}
                                  >
                                    {sh.shortLabel}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Collapsible quick manual add (always open when list is empty, toggleable when populated) */}
            <div className="mt-3 border-t border-[#E6EFF6] pt-3">
              {parts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowManualForm((v) => !v)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[12px] font-semibold text-[#0B7A75] hover:bg-[#E7F8F7]/60"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Manuel Parça Ekle</span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${showManualForm ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}

              {(parts.length === 0 || showManualForm) && (
                <form onSubmit={handleAddManualPart} className="mt-2 space-y-2">
                  {cuttingMode === 'irregular' && (
                    <div className="grid grid-cols-3 gap-1">
                      {SHAPE_CATALOG.map((sh) => {
                        const active = newPart.shapeType === sh.id;
                        return (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() => setNewPart({ ...newPart, shapeType: sh.id })}
                            title={sh.hint}
                            className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                              active
                                ? 'border-[#00B5AD] bg-[#0F2544] text-[#2EE6D6]'
                                : 'border-[#D8E4EE] bg-[#F7FBFE] text-[#52667D] hover:border-[#00B5AD]'
                            }`}
                          >
                            {sh.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      name="customer"
                      autoComplete="off"
                      aria-label="Müşteri adı"
                      placeholder="Müşteri adı…"
                      value={newPart.customer}
                      onChange={(e) => setNewPart({ ...newPart, customer: e.target.value })}
                      className="rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2.5 py-2 text-[12px] text-[#0F2544] placeholder:text-[#8EA2B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    />
                    <input
                      type="text"
                      name="partName"
                      autoComplete="off"
                      aria-label="Parça adı"
                      placeholder="Parça adı (Raf)…"
                      value={newPart.name}
                      onChange={(e) => setNewPart({ ...newPart, name: e.target.value })}
                      className="rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2.5 py-2 text-[12px] text-[#0F2544] placeholder:text-[#8EA2B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    <input
                      type="number"
                      name="newWidth"
                      autoComplete="off"
                      aria-label="En santimetre"
                      step="0.5"
                      placeholder="En…"
                      value={newPart.widthCm}
                      onChange={(e) => setNewPart({ ...newPart, widthCm: Number(e.target.value) })}
                      className="rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2 py-2 font-mono-num text-[12px] text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    />
                    <input
                      type="number"
                      name="newHeight"
                      autoComplete="off"
                      aria-label="Boy santimetre"
                      step="0.5"
                      placeholder="Boy…"
                      value={newPart.heightCm}
                      onChange={(e) => setNewPart({ ...newPart, heightCm: Number(e.target.value) })}
                      className="rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2 py-2 font-mono-num text-[12px] text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    />
                    <input
                      type="number"
                      name="newQty"
                      autoComplete="off"
                      aria-label="Adet"
                      min="1"
                      placeholder="Adet…"
                      value={newPart.qty}
                      onChange={(e) => setNewPart({ ...newPart, qty: Number(e.target.value) })}
                      className="rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2 py-2 font-mono-num text-[12px] text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1 rounded-md bg-[#0F2544] px-2 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#193A68] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#2EE6D6]" aria-hidden="true" />
                      <span>Ekle</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Mode B: Multimodal AI Order Intake */}
        {railMode === 'ai' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1 border-b border-[#E6EFF6] pb-2.5 text-[12px] font-semibold">
              {[
                { id: 'text', label: 'WhatsApp', icon: MessageSquareText },
                { id: 'photo', label: 'Fiş Foto', icon: Camera },
                { id: 'voice', label: 'Sesli', icon: Mic },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = aiTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAiTab(tab.id)}
                    className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                      active ? 'bg-[#0F2544] text-white' : 'text-[#52667D] hover:bg-[#EDF4FA] hover:text-[#0F2544]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#2EE6D6]' : ''}`} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {aiTab === 'text' && (
              <div className="space-y-2.5">
                <label htmlFor="wa-order-input" className="block text-[12px] text-[#3E5269]">
                  Sipariş mesajını yapıştırın — ölçüler otomatik çıkarılır.
                </label>
                <textarea
                  id="wa-order-input"
                  name="whatsappOrder"
                  rows={4}
                  value={waText}
                  onChange={(e) => setWaText(e.target.value)}
                  placeholder="Örn: Ahmet Bey için 4 tane 70x180 yan dikme, 6 adet 48x62 raf…"
                  className="w-full rounded-lg border border-[#D8E4EE] bg-[#F7FBFE] p-2.5 text-[13px] text-[#0F2544] placeholder:text-[#8EA2B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setWaText(sampleWhatsapp)}
                    className="text-[12px] font-medium text-[#0B7A75] underline-offset-2 hover:underline"
                  >
                    Örnek mesaj
                  </button>
                  <button
                    type="button"
                    disabled={aiBusy || !waText.trim()}
                    onClick={handleParseText}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F2544] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#193A68] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                  >
                    {aiBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2EE6D6]" aria-hidden="true" />}
                    <span>{aiBusy ? 'Çözümleniyor…' : 'Listeye Aktar'}</span>
                  </button>
                </div>
              </div>
            )}

            {aiTab === 'photo' && (
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  aria-label="Sipariş fişi fotoğrafı yükle"
                  onChange={handlePhotoSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#BFD4E4] bg-[#F7FBFE] px-4 py-7 text-center transition-colors hover:border-[#00B5AD] hover:bg-[#E7F8F7]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                >
                  {aiBusy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#00B5AD]" aria-hidden="true" />
                  ) : (
                    <Camera className="h-5 w-5 text-[#0B7A75]" aria-hidden="true" />
                  )}
                  <span className="text-[13px] font-semibold text-[#0F2544]">
                    {aiBusy ? 'Fiş okunuyor…' : 'El yazısı fiş veya eskiz seç'}
                  </span>
                  <span className="text-[12px] text-[#52667D]">JPG veya PNG yükleyebilirsiniz</span>
                </button>
              </div>
            )}

            {aiTab === 'voice' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={handleToggleVoice}
                  className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg px-3 py-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD] ${
                    recording
                      ? 'bg-[#E06D1F] text-white'
                      : 'border border-[#C8D9E8] bg-[#F7FBFE] text-[#0F2544] hover:border-[#00B5AD]'
                  }`}
                >
                  {recording ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4 text-[#0B7A75]" aria-hidden="true" />
                  )}
                  <span>{recording ? 'Kaydı Durdur ve Ekle' : 'Türkçe Sesli Sipariş Söyle'}</span>
                </button>
                <p className="text-[12px] text-[#52667D]">
                  Örnek: “Kaya Mobilya için 3 adet 60’a 140 kapak ve 4 adet 45’e 70 raf ekle.”
                </p>
              </div>
            )}

            {aiMessage && (
              <div
                aria-live="polite"
                className="rounded-lg border border-[#B4E6E2] bg-[#E7F8F7] px-3 py-2 text-[12px] font-medium text-[#0B7A75]"
              >
                {aiMessage}
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      {/* Collapsible Machine & Strategy Settings */}
      <div className="rounded-xl border border-[#DCE7F0] bg-white shadow-[0_1px_2px_rgba(15,37,68,0.04)]">
        <button
          type="button"
          onClick={() => setShowSettings((s) => !s)}
          aria-expanded={showSettings}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-4 py-3 text-[13px] font-semibold text-[#0F2544] transition-colors hover:bg-[#F7FBFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00B5AD]"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#0B7A75]" aria-hidden="true" />
            <span>Tezgah &amp; Strateji Ayarları</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 text-[#52667D] transition-transform ${showSettings ? 'rotate-180' : ''}`}
          />
        </button>

        {showSettings && (
          <div className="space-y-3 border-t border-[#E6EFF6] p-4">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px]">
              <span className="text-[#0F2544]">Çoklu müşteri havuzlama</span>
              <input
                type="checkbox"
                checked={enablePooling}
                onChange={(e) => onTogglePooling(e.target.checked)}
                className="h-4 w-4 accent-[#0F2544]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px]">
              <span className="text-[#0F2544]">Önce dijital artık rafını yak</span>
              <input
                type="checkbox"
                checked={enableRemnants}
                onChange={(e) => onToggleRemnants(e.target.checked)}
                className="h-4 w-4 accent-[#00B5AD]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#E6EFF6] pt-3">
              <label className="block text-[12px] text-[#52667D]">
                Bıçak payı (mm)
                <input
                  type="number"
                  name="kerfMm"
                  autoComplete="off"
                  step="0.5"
                  min="0"
                  max="12"
                  value={+(kerfCm * 10).toFixed(1)}
                  onChange={(e) => onChangeKerf(Math.max(0, Number(e.target.value) / 10))}
                  className="mt-1 w-full rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2.5 py-1.5 font-mono-num text-[13px] text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                />
              </label>
              <label className="block text-[12px] text-[#52667D]">
                Tıraşlama (mm)
                <input
                  type="number"
                  name="trimMm"
                  autoComplete="off"
                  step="1"
                  min="0"
                  max="30"
                  value={+(trimCm * 10).toFixed(0)}
                  onChange={(e) => onChangeTrim(Math.max(0, Number(e.target.value) / 10))}
                  className="mt-1 w-full rounded-md border border-[#D8E4EE] bg-[#F7FBFE] px-2.5 py-1.5 font-mono-num text-[13px] text-[#0F2544] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B5AD]"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
