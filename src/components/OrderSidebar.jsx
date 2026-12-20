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

export default function OrderSidebar({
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
  // Progressive disclosure: 2 calm sidebar modes instead of 3 stacked card walls
  const [railMode, setRailMode] = useState('list'); // 'list' | 'ai'
  const [showSettings, setShowSettings] = useState(false);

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
        grainLock: newPart.grainLock,
      },
    ]);
    setNewPart((prev) => ({ ...prev, name: '' }));
  }

  return (
    <aside className="no-print flex w-full flex-col gap-3 lg:w-[348px] lg:shrink-0">
      {/* Main unified rail card */}
      <div className="rounded-lg border border-[#E2E1DB] bg-white p-4">
        {/* Clean 2-tab switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-md bg-[#F3F2EE] p-1 text-[13px] font-medium">
          <button
            type="button"
            onClick={() => setRailMode('list')}
            className={`rounded py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
              railMode === 'list' ? 'bg-white text-[#141517] shadow-2xs' : 'text-[#5E6066] hover:text-[#141517]'
            }`}
          >
            Kesim Listesi ({totalPieceCount})
          </button>
          <button
            type="button"
            onClick={() => setRailMode('ai')}
            className={`rounded py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
              railMode === 'ai' ? 'bg-white text-[#141517] shadow-2xs' : 'text-[#5E6066] hover:text-[#141517]'
            }`}
          >
            AI ile Sipariş Ekle
          </button>
        </div>

        {/* Mode A: Editable Parts List */}
        {railMode === 'list' && (
          <div className="mt-3.5">
            {parts.length > 0 && (
              <div className="mb-2 flex items-center justify-between text-[12px] text-[#5E6066]">
                <span>{parts.length} kalem · {totalPieceCount} parça</span>
                <button
                  type="button"
                  onClick={onClearParts}
                  className="text-[#5E6066] underline-offset-2 hover:text-[#A33622] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                >
                  Listeyi temizle
                </button>
              </div>
            )}

            {parts.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#D8D7D0] bg-[#FAF9F6] px-4 py-6 text-center text-[13px] text-[#5E6066]">
                Henüz parça eklenmedi. Aşağıdan elle ekleyin veya hazır demo listesini yükleyin.
              </div>
            ) : (
              <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                {parts.map((part) => {
                  const color = getCustomerColor(part.customer, customerNames);
                  return (
                    <div
                      key={part.id}
                      className="rounded-md border border-[#ECEBE6] bg-[#FAF9F6] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: color.dot }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-medium text-[#141517]">{part.name}</div>
                            <div className="truncate text-[11px] text-[#5E6066]">{part.customer}</div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            aria-label={
                              part.grainLock
                                ? `${part.name} desen yönü kilidini aç`
                                : `${part.name} desen yönünü kilitle`
                            }
                            title={part.grainLock ? 'Desen yönü kilitli' : '90° döndürme serbest'}
                            onClick={() => onUpdatePart(part.id, { grainLock: !part.grainLock })}
                            className={`rounded p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                              part.grainLock ? 'text-[#141517]' : 'text-[#9A9CA3] hover:text-[#141517]'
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
                            className="rounded p-1.5 text-[#86888F] transition-colors hover:text-[#A33622] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        <label className="flex items-center gap-1 rounded border border-[#E2E1DB] bg-white px-2 py-1 focus-within:ring-2 focus-within:ring-[#141517]">
                          <span className="text-[11px] text-[#6B6D73]">En</span>
                          <input
                            type="number"
                            name={`w-${part.id}`}
                            autoComplete="off"
                            step="0.5"
                            min="5"
                            value={part.widthCm}
                            onChange={(e) => onUpdatePart(part.id, { widthCm: Number(e.target.value) })}
                            className="w-full bg-transparent text-right font-mono-num text-[12px] text-[#141517] focus:outline-none"
                          />
                        </label>
                        <label className="flex items-center gap-1 rounded border border-[#E2E1DB] bg-white px-2 py-1 focus-within:ring-2 focus-within:ring-[#141517]">
                          <span className="text-[11px] text-[#6B6D73]">Boy</span>
                          <input
                            type="number"
                            name={`h-${part.id}`}
                            autoComplete="off"
                            step="0.5"
                            min="5"
                            value={part.heightCm}
                            onChange={(e) => onUpdatePart(part.id, { heightCm: Number(e.target.value) })}
                            className="w-full bg-transparent text-right font-mono-num text-[12px] text-[#141517] focus:outline-none"
                          />
                        </label>
                        <label className="flex items-center gap-1 rounded border border-[#E2E1DB] bg-white px-2 py-1 focus-within:ring-2 focus-within:ring-[#141517]">
                          <span className="text-[11px] text-[#6B6D73]">Adet</span>
                          <input
                            type="number"
                            name={`q-${part.id}`}
                            autoComplete="off"
                            min="1"
                            max="100"
                            value={part.qty}
                            onChange={(e) => onUpdatePart(part.id, { qty: Math.max(1, Number(e.target.value)) })}
                            className="w-full bg-transparent text-right font-mono-num text-[12px] text-[#141517] focus:outline-none"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Primary Workflow Actions: Demo List + Calculate Cut Plan (placed right above manual add form) */}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EFEFEA] pt-3">
              <button
                type="button"
                onClick={onLoadDemoParts}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D8D7D0] bg-white px-2.5 py-2 text-[12px] font-medium text-[#141517] transition-colors hover:border-[#141517] hover:bg-[#FAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
              >
                <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Demo Listesi Ekle</span>
              </button>

              <button
                type="button"
                disabled={parts.length === 0}
                onClick={onCalculate}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-[12px] font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                  hasPendingChanges || !hasCalculated
                    ? 'bg-[#B8501A] hover:bg-[#9C4214] focus-visible:ring-[#B8501A]'
                    : 'bg-[#141517] hover:bg-[#2A2C30] focus-visible:ring-[#141517]'
                }`}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{hasCalculated && hasPendingChanges ? 'Yeniden Hesapla' : 'Kesim Hesabını Yap'}</span>
              </button>
            </div>

            {/* Quick manual add */}
            <form onSubmit={handleAddManualPart} className="mt-3 space-y-2 border-t border-[#EFEFEA] pt-3">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  name="customer"
                  autoComplete="off"
                  aria-label="Müşteri adı"
                  placeholder="Müşteri adı…"
                  value={newPart.customer}
                  onChange={(e) => setNewPart({ ...newPart, customer: e.target.value })}
                  className="rounded border border-[#E2E1DB] bg-[#FAF9F6] px-2.5 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                />
                <input
                  type="text"
                  name="partName"
                  autoComplete="off"
                  aria-label="Parça adı"
                  placeholder="Parça adı (Raf)…"
                  value={newPart.name}
                  onChange={(e) => setNewPart({ ...newPart, name: e.target.value })}
                  className="rounded border border-[#E2E1DB] bg-[#FAF9F6] px-2.5 py-1.5 text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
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
                  className="rounded border border-[#E2E1DB] bg-[#FAF9F6] px-2 py-1.5 font-mono-num text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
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
                  className="rounded border border-[#E2E1DB] bg-[#FAF9F6] px-2 py-1.5 font-mono-num text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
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
                  className="rounded border border-[#E2E1DB] bg-[#FAF9F6] px-2 py-1.5 font-mono-num text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded bg-[#141517] px-2 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#2A2C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ekle</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Mode B: Multimodal AI Order Intake */}
        {railMode === 'ai' && (
          <div className="mt-3.5 space-y-3">
            <div className="grid grid-cols-3 gap-1 border-b border-[#EFEFEA] pb-2 text-[12px] font-medium">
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
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                      active ? 'bg-[#141517] text-white' : 'text-[#5E6066] hover:bg-[#F3F2EE] hover:text-[#141517]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {aiTab === 'text' && (
              <div className="space-y-2.5">
                <label htmlFor="wa-order-input" className="block text-[12px] text-[#4A4C52]">
                  Sipariş mesajını yapıştırın — ölçüler otomatik çıkarılır.
                </label>
                <textarea
                  id="wa-order-input"
                  name="whatsappOrder"
                  rows={4}
                  value={waText}
                  onChange={(e) => setWaText(e.target.value)}
                  placeholder="Örn: Ahmet Bey için 4 tane 70x180 yan dikme, 6 adet 48x62 raf…"
                  className="w-full rounded-md border border-[#E2E1DB] bg-[#FAF9F6] p-2.5 text-[13px] text-[#141517] placeholder:text-[#86888F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setWaText(sampleWhatsapp)}
                    className="text-[12px] text-[#5E6066] underline-offset-2 hover:text-[#141517] hover:underline"
                  >
                    Örnek mesaj
                  </button>
                  <button
                    type="button"
                    disabled={aiBusy || !waText.trim()}
                    onClick={handleParseText}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#141517] px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#2A2C30] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                  >
                    {aiBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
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
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[#CFCFC7] bg-[#FAF9F6] px-4 py-7 text-center transition-colors hover:border-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                >
                  {aiBusy ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#B8501A]" aria-hidden="true" />
                  ) : (
                    <Camera className="h-5 w-5 text-[#5E6066]" aria-hidden="true" />
                  )}
                  <span className="text-[13px] font-medium text-[#141517]">
                    {aiBusy ? 'Fiş okunuyor…' : 'El yazısı fiş veya eskiz seç'}
                  </span>
                  <span className="text-[12px] text-[#5E6066]">JPG veya PNG yükleyebilirsiniz</span>
                </button>
              </div>
            )}

            {aiTab === 'voice' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={handleToggleVoice}
                  className={`flex w-full items-center justify-center gap-2 rounded-md px-3 py-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517] ${
                    recording
                      ? 'bg-[#B8501A] text-white'
                      : 'border border-[#D8D7D0] bg-[#FAF9F6] text-[#141517] hover:border-[#141517]'
                  }`}
                >
                  {recording ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{recording ? 'Kaydı Durdur ve Ekle' : 'Türkçe Sesli Sipariş Söyle'}</span>
                </button>
                <p className="text-[12px] text-[#5E6066]">
                  Örnek: “Kaya Mobilya için 3 adet 60’a 140 kapak ve 4 adet 45’e 70 raf ekle.”
                </p>
              </div>
            )}

            {aiMessage && (
              <div
                aria-live="polite"
                className="rounded-md border border-[#E2E1DB] bg-[#FAF9F6] px-3 py-2 text-[12px] text-[#141517]"
              >
                {aiMessage}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Collapsible Machine & Strategy Settings — zero clutter until opened */}
      <div className="rounded-lg border border-[#E2E1DB] bg-white">
        <button
          type="button"
          onClick={() => setShowSettings((s) => !s)}
          aria-expanded={showSettings}
          className="flex w-full items-center justify-between px-4 py-3 text-[13px] font-medium text-[#141517] transition-colors hover:bg-[#FAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#141517]"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#5E6066]" aria-hidden="true" />
            <span>Tezgah & Strateji Ayarları</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 text-[#5E6066] transition-transform ${showSettings ? 'rotate-180' : ''}`}
          />
        </button>

        {showSettings && (
          <div className="space-y-3 border-t border-[#EFEFEA] p-4">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px]">
              <span className="text-[#141517]">Çoklu müşteri havuzlama</span>
              <input
                type="checkbox"
                checked={enablePooling}
                onChange={(e) => onTogglePooling(e.target.checked)}
                className="h-4 w-4 accent-[#141517]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px]">
              <span className="text-[#141517]">Önce dijital artık rafını yak</span>
              <input
                type="checkbox"
                checked={enableRemnants}
                onChange={(e) => onToggleRemnants(e.target.checked)}
                className="h-4 w-4 accent-[#1E6B4C]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#EFEFEA] pt-3">
              <label className="block text-[12px] text-[#5E6066]">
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
                  className="mt-1 w-full rounded border border-[#E2E1DB] bg-[#FAF9F6] px-2.5 py-1.5 font-mono-num text-[13px] text-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                />
              </label>
              <label className="block text-[12px] text-[#5E6066]">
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
                  className="mt-1 w-full rounded border border-[#E2E1DB] bg-[#FAF9F6] px-2.5 py-1.5 font-mono-num text-[13px] text-[#141517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141517]"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
