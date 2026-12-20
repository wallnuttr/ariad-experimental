export const EACHLABS_BASE = 'https://api.eachlabs.ai';

export function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function getConfig(env = {}) {
  const eachlabsKey = String(env.EACHLABS_API_KEY || '').trim();
  const geminiKey = String(env.GEMINI_API_KEY || '').trim();
  const geminiModel = String(env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const models = {
    llm: String(env.EACHLABS_LLM_MODEL || 'google/gemini-2.5-flash'),
    vision: String(env.EACHLABS_VISION_MODEL || 'google/gemini-2.5-flash'),
    stt: String(env.EACHLABS_STT_MODEL || 'deepgram-nova-3-speech-to-text-pro'),
    tts: String(env.EACHLABS_TTS_MODEL || 'xai-grok-tts-text-to-speech'),
    image: String(env.EACHLABS_IMAGE_MODEL || 'flux-2-flash'),
  };
  return { eachlabsKey, geminiKey, geminiModel, models };
}

export function sanitizeParsedParts(rawParts, defaultGrainLock = true) {
  if (!Array.isArray(rawParts)) return [];
  const now = Date.now();
  return rawParts
    .map((p, idx) => {
      const widthCm = Number(p.widthCm ?? p.width ?? p.en);
      const heightCm = Number(p.heightCm ?? p.height ?? p.boy);
      const qty = Math.max(1, Math.min(200, Math.round(Number(p.qty ?? p.quantity ?? p.adet) || 1)));
      if (!Number.isFinite(widthCm) || !Number.isFinite(heightCm) || widthCm <= 0 || heightCm <= 0) {
        return null;
      }
      return {
        id: `ai-${now}-${idx + 1}`,
        customer: String(p.customer || 'Yeni Sipariş').trim().slice(0, 40),
        name: String(p.name || `Parça ${idx + 1}`).trim().slice(0, 50),
        widthCm: +widthCm.toFixed(1),
        heightCm: +heightCm.toFixed(1),
        qty,
        grainLock: typeof p.grainLock === 'boolean' ? p.grainLock : defaultGrainLock,
      };
    })
    .filter(Boolean);
}

const ORDER_SYSTEM_PROMPT = `Sen Türk mobilya, panel ebatlama, cephe ve sac kesim atölyeleri için sipariş ayrıştıran bir asistansın.
Verilen WhatsApp mesajından, ses dökümünden veya el yazısı sipariş fişi fotoğrafından kesilecek dikdörtgen parçaları çıkar.
Ölçüler mm verilmişse (örn. 720x1800) cm'ye çevir (72x180).
Sadece şu JSON şemasını dön:
{
  "parts": [
    {
      "customer": "Müşteri adı (belirtilmediyse Yeni Sipariş)",
      "name": "Parça adı (örn. Yan Dikme, Raf, Kapak)",
      "widthCm": 70.0,
      "heightCm": 180.0,
      "qty": 4,
      "grainLock": true
    }
  ]
}`;

export async function callEachlabsOrderExtractor({ env, text, imageDataUrl, defaultGrainLock }) {
  const { eachlabsKey, models } = getConfig(env);
  if (!eachlabsKey) return null;

  const userContent = [];
  if (text) userContent.push({ type: 'text', text: `Sipariş metni:\n${text}` });
  if (imageDataUrl) {
    userContent.push({
      type: 'text',
      text: 'Bu sipariş fişi / el yazısı kesim listesi fotoğrafındaki tüm dikdörtgen parçaları JSON olarak çıkar.',
    });
    userContent.push({ type: 'image_url', image_url: { url: imageDataUrl } });
  }

  const response = await fetch(`${EACHLABS_BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${eachlabsKey}`,
    },
    body: JSON.stringify({
      model: imageDataUrl ? models.vision : models.llm,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: ORDER_SYSTEM_PROMPT },
        { role: 'user', content: userContent.length === 1 && !imageDataUrl ? userContent[0].text : userContent },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Eachlabs error ${response.status}: ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content || '';
  const cleaned = content.replace(/^```json\s*|\s*```$/g, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    parts: sanitizeParsedParts(parsed.parts || parsed, defaultGrainLock),
    model: imageDataUrl ? models.vision : models.llm,
  };
}

export async function callGeminiOrderExtractor({ env, text, imageDataUrl, audioBase64, audioMimeType, defaultGrainLock }) {
  const { geminiKey, geminiModel } = getConfig(env);
  if (!geminiKey) return null;

  const parts = [];
  if (text) parts.push({ text: `Sipariş metni:\n${text}` });
  if (imageDataUrl) {
    const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      parts.push({
        text: 'Bu sipariş fişi / el yazısı kesim listesi fotoğrafındaki tüm dikdörtgen parçaları JSON olarak çıkar.',
      });
      parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
    }
  }
  if (audioBase64) {
    parts.push({
      text: 'Bu Türkçe ses kaydındaki siparişi dinle, konuşulan metni "transcript" alanına ve tüm dikdörtgen parçaları "parts" dizisine JSON olarak çıkar.',
    });
    parts.push({ inlineData: { mimeType: audioMimeType || 'audio/webm', data: audioBase64 } });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: ORDER_SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini error ${response.status}: ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = content.replace(/^```json\s*|\s*```$/g, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    parts: sanitizeParsedParts(parsed.parts || parsed, defaultGrainLock),
    transcript: parsed.transcript ? String(parsed.transcript) : '',
    model: geminiModel,
  };
}
