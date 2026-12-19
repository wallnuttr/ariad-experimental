import { parseOrderTextLocally } from '../engine/localParser.js';

export async function fetchHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, eachlabsConfigured: false };
    return await res.json();
  } catch {
    return { ok: false, eachlabsConfigured: false };
  }
}

export async function parseOrderViaAi({ text, imageDataUrl, defaultGrainLock }) {
  try {
    const res = await fetch('/api/ai/parse-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, imageDataUrl, defaultGrainLock }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Fall through to pure client-side fallback (e.g., on GitHub Pages static deployment)
  }

  return {
    parts: text ? parseOrderTextLocally(text, defaultGrainLock) : [],
    source: 'client-fallback',
    note: 'Sunucu çevrimdışı; yerel tarayıcı ayrıştırıcısı kullanıldı.',
  };
}

export async function transcribeAudioViaAi({ audioBase64, mimeType, defaultGrainLock }) {
  try {
    const res = await fetch('/api/ai/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64, mimeType, defaultGrainLock }),
    });
    if (res.ok) return await res.json();
  } catch {
    // fall back
  }
  return { fallback: true };
}

export async function speakInstruction(text) {
  try {
    const res = await fetch('/api/ai/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('audio')) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
      return { source: 'eachlabs' };
    }
  } catch {
    // fall back to browser SpeechSynthesis
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'tr-TR';
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
    return { source: 'browser-tts' };
  }

  return { source: 'none' };
}

export async function generateConceptPreview({ materialName, finish, partSummary }) {
  try {
    const res = await fetch('/api/ai/concept-render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ materialName, finish, partSummary }),
    });
    if (res.ok) return await res.json();
  } catch {
    // fall back
  }
  return { fallback: true };
}
