import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseOrderTextLocally } from './src/engine/localParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env cleanly without external dependencies
function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT) || 3001;
const EACHLABS_BASE = 'https://api.eachlabs.ai';
const SAFETY_ID = 'ariad-experimental-workshop-01';

function getApiKey() {
  return (process.env.EACHLABS_API_KEY || '').trim();
}

function getGeminiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

function getGeminiModel() {
  return (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
}

function getModels() {
  return {
    llm: process.env.EACHLABS_LLM_MODEL || 'google/gemini-2.5-flash',
    vision: process.env.EACHLABS_VISION_MODEL || 'google/gemini-2.5-flash',
    stt: process.env.EACHLABS_STT_MODEL || 'deepgram-nova-3-speech-to-text-pro',
    tts: process.env.EACHLABS_TTS_MODEL || 'xai-grok-tts-text-to-speech',
    image: process.env.EACHLABS_IMAGE_MODEL || 'flux-2-flash',
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sanitizeParsedParts(rawParts, defaultGrainLock = true) {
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

async function callEachlabsOrderExtractor({ text, imageDataUrl, defaultGrainLock }) {
  const apiKey = getApiKey();
  const models = getModels();
  if (!apiKey) return null;

  const userContent = [];
  if (text) {
    userContent.push({ type: 'text', text: `Sipariş metni:\n${text}` });
  }
  if (imageDataUrl) {
    userContent.push({
      type: 'text',
      text: 'Bu sipariş fişi / el yazısı kesim listesi fotoğrafındaki tüm dikdörtgen parçaları JSON olarak çıkar.',
    });
    userContent.push({
      type: 'image_url',
      image_url: { url: imageDataUrl },
    });
  }

  const response = await fetch(`${EACHLABS_BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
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
    throw new Error(`Eachlabs chat error ${response.status}: ${errText.slice(0, 200)}`);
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

async function callGeminiOrderExtractor({ text, imageDataUrl, audioBase64, audioMimeType, defaultGrainLock }) {
  const geminiKey = getGeminiKey();
  const model = getGeminiModel();
  if (!geminiKey) return null;

  const parts = [];
  if (text) {
    parts.push({ text: `Sipariş metni:\n${text}` });
  }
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

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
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
    throw new Error(`Gemini API error ${response.status}: ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = content.replace(/^```json\s*|\s*```$/g, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    parts: sanitizeParsedParts(parsed.parts || parsed, defaultGrainLock),
    transcript: parsed.transcript ? String(parsed.transcript) : '',
    model,
  };
}

async function handleParseOrder(req, res) {
  try {
    const body = await readJsonBody(req);
    const text = String(body.text || '').trim();
    const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
    const defaultGrainLock = body.defaultGrainLock !== false;

    if (!text && !imageDataUrl) {
      return sendJson(res, 400, { error: 'Metin veya fiş fotoğrafı gerekli.' });
    }

    if (getApiKey()) {
      try {
        const aiResult = await callEachlabsOrderExtractor({ text, imageDataUrl, defaultGrainLock });
        if (aiResult && aiResult.parts.length > 0) {
          return sendJson(res, 200, {
            parts: aiResult.parts,
            source: 'eachlabs',
            model: aiResult.model,
          });
        }
      } catch (err) {
        console.warn('[Eachlabs parse-order fallback]', err.message);
      }
    }

    if (getGeminiKey()) {
      try {
        const gemResult = await callGeminiOrderExtractor({ text, imageDataUrl, defaultGrainLock });
        if (gemResult && gemResult.parts.length > 0) {
          return sendJson(res, 200, {
            parts: gemResult.parts,
            source: 'gemini',
            model: gemResult.model,
          });
        }
      } catch (err) {
        console.warn('[Gemini parse-order fallback]', err.message);
      }
    }

    // Fallback: local Turkish parser for text, or sample slip extraction when offline demoing image upload
    if (text) {
      const localParts = parseOrderTextLocally(text, defaultGrainLock);
      return sendJson(res, 200, {
        parts: localParts,
        source: 'local-fallback',
        note: getApiKey()
          ? 'Eachlabs yanıt veremedi; yerel Türkçe ayrıştırıcı kullanıldı.'
          : 'EACHLABS_API_KEY tanımlı değil; yerel Türkçe ayrıştırıcı kullanıldı.',
      });
    }

    // Image uploaded without API key -> return a clear notice + example structured extraction
    return sendJson(res, 200, {
      parts: [
        {
          id: `slip-${Date.now()}-1`,
          customer: 'Fiş Siparişi',
          name: 'El Yazısı Yan Dikme',
          widthCm: 64,
          heightCm: 176,
          qty: 2,
          grainLock: defaultGrainLock,
        },
        {
          id: `slip-${Date.now()}-2`,
          customer: 'Fiş Siparişi',
          name: 'El Yazısı Raf Paneli',
          widthCm: 48,
          heightCm: 84,
          qty: 4,
          grainLock: defaultGrainLock,
        },
      ],
      source: 'local-fallback',
      note: 'Canlı el yazısı OCR için .env dosyasına EACHLABS_API_KEY ekleyin (şu an örnek fiş simülasyonu çalıştı).',
    });
  } catch (err) {
    return sendJson(res, 500, { error: err.message });
  }
}

async function handleTranscribe(req, res) {
  try {
    const body = await readJsonBody(req);
    const apiKey = getApiKey();
    const geminiKey = getGeminiKey();
    const models = getModels();
    const defaultGrainLock = body.defaultGrainLock !== false;

    if (!body.audioBase64 || (!apiKey && !geminiKey)) {
      return sendJson(res, 200, { fallback: true, reason: 'no-api-key' });
    }

    if (!apiKey && geminiKey) {
      const gemRes = await callGeminiOrderExtractor({
        audioBase64: body.audioBase64,
        audioMimeType: body.mimeType || 'audio/webm',
        defaultGrainLock,
      });
      if (gemRes && gemRes.parts.length > 0) {
        return sendJson(res, 200, {
          transcript: gemRes.transcript || 'Sesli sipariş algılandı',
          parts: gemRes.parts,
          source: 'gemini',
          model: gemRes.model,
        });
      }
      return sendJson(res, 200, { fallback: true, reason: 'gemini-empty' });
    }

    const audioBuffer = Buffer.from(body.audioBase64, 'base64');
    const mimeType = body.mimeType || 'audio/webm';
    const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('wav') ? 'wav' : 'webm';
    const formData = new FormData();
    formData.append('file', new Blob([audioBuffer], { type: mimeType }), `workshop-voice.${ext}`);
    formData.append('model', models.stt);
    formData.append('language', 'tr');
    formData.append('safety_identifier', SAFETY_ID);

    const sttRes = await fetch(`${EACHLABS_BASE}/v1/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formData,
    });

    if (!sttRes.ok) {
      return sendJson(res, 200, { fallback: true, status: sttRes.status });
    }

    const sttJson = await sttRes.json();
    const transcript = String(sttJson.text || '').trim();
    if (!transcript) {
      return sendJson(res, 200, { fallback: true, reason: 'empty-transcript' });
    }

    let parts = [];
    try {
      const extracted = await callEachlabsOrderExtractor({ text: transcript, defaultGrainLock });
      parts = extracted?.parts || [];
    } catch {
      parts = parseOrderTextLocally(transcript, defaultGrainLock);
    }

    return sendJson(res, 200, {
      transcript,
      parts,
      source: 'eachlabs',
      model: models.stt,
    });
  } catch (err) {
    console.warn('[Eachlabs transcribe fallback]', err.message);
    return sendJson(res, 200, { fallback: true, error: err.message });
  }
}

async function handleSpeak(req, res) {
  try {
    const body = await readJsonBody(req);
    const text = String(body.text || '').trim();
    const apiKey = getApiKey();
    const models = getModels();

    if (!text) return sendJson(res, 400, { error: 'Metin boş.' });
    if (!apiKey) return sendJson(res, 200, { fallback: true });

    const ttsRes = await fetch(`${EACHLABS_BASE}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: models.tts,
        input: text,
        safety_identifier: SAFETY_ID,
      }),
    });

    if (!ttsRes.ok) {
      return sendJson(res, 200, { fallback: true, status: ttsRes.status });
    }

    const arrayBuf = await ttsRes.arrayBuffer();
    res.writeHead(200, {
      'Content-Type': ttsRes.headers.get('content-type') || 'audio/mpeg',
      'Cache-Control': 'no-store',
    });
    res.end(Buffer.from(arrayBuf));
  } catch (err) {
    console.warn('[Eachlabs speak fallback]', err.message);
    return sendJson(res, 200, { fallback: true });
  }
}

async function handleConceptRender(req, res) {
  try {
    const body = await readJsonBody(req);
    const apiKey = getApiKey();
    const models = getModels();

    if (!apiKey) {
      return sendJson(res, 200, {
        fallback: true,
        note: 'Canlı Eachlabs Flux 2 görsel önizleme için .env dosyasına EACHLABS_API_KEY ekleyin.',
      });
    }

    const materialName = String(body.materialName || '18 mm MDFLAM');
    const finish = String(body.finish || 'warm matte oak wood');
    const partSummary = String(body.partSummary || 'modern modular cabinet panels');
    const prompt = `Minimalist architectural studio product photograph of custom-built industrial ${materialName} (${finish}) furniture/enclosure assembly crafted from precision-cut flat panels (${partSummary}), clean soft natural daylight, neutral alabaster background, Braun Dieter Rams aesthetic, ultra sharp, no text, no watermark.`;

    const createRes = await fetch(`${EACHLABS_BASE}/v1/prediction`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: models.image,
        safety_identifier: SAFETY_ID,
        input: {
          prompt,
          aspect_ratio: '16:9',
        },
      }),
    });

    if (!createRes.ok) {
      return sendJson(res, 200, { fallback: true, status: createRes.status });
    }

    const created = await createRes.json();
    const predictionId = created.predictionID || created.id;
    if (!predictionId) {
      return sendJson(res, 200, { fallback: true });
    }

    // Poll up to 20 seconds
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await new Promise((r) => setTimeout(r, 1000));
      const pollRes = await fetch(`${EACHLABS_BASE}/v1/prediction/${predictionId}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!pollRes.ok) continue;
      const pollData = await pollRes.json();
      const status = String(pollData.status || '').toLowerCase();
      if (status === 'success' || status === 'succeeded' || status === 'completed') {
        const output = pollData.output;
        const imageUrl =
          typeof output === 'string'
            ? output
            : Array.isArray(output)
              ? output[0]
              : output?.url || output?.image || null;
        if (imageUrl) {
          return sendJson(res, 200, {
            imageUrl,
            source: 'eachlabs',
            model: models.image,
          });
        }
        break;
      }
      if (status === 'failed' || status === 'error') break;
    }

    return sendJson(res, 200, { fallback: true, note: 'Eachlabs görsel üretimi zaman aşımına uğradı.' });
  } catch (err) {
    console.warn('[Eachlabs concept-render fallback]', err.message);
    return sendJson(res, 200, { fallback: true });
  }
}

function serveStaticFile(req, res) {
  const distDir = path.join(__dirname, 'dist');
  if (!fs.existsSync(distDir)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Ariad Experimental API sunucusu aktif. Gelistirme icin "npm run dev", canli yayin icin "npm run build" calistirin.');
    return;
  }

  const cleanUrl = (req.url || '/').split('?')[0];
  let filePath = path.join(distDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/api/health') {
      const eachlabsConfigured = Boolean(getApiKey());
      const geminiConfigured = Boolean(getGeminiKey());
      return sendJson(res, 200, {
        ok: true,
        eachlabsConfigured,
        geminiConfigured,
        activeProvider: eachlabsConfigured ? 'eachlabs' : geminiConfigured ? 'gemini' : 'fallback',
        models: getModels(),
        geminiModel: getGeminiModel(),
      });
    }

    if (req.method === 'POST' && urlPath === '/api/ai/parse-order') {
      return handleParseOrder(req, res);
    }

    if (req.method === 'POST' && urlPath === '/api/ai/transcribe') {
      return handleTranscribe(req, res);
    }

    if (req.method === 'POST' && urlPath === '/api/ai/speak') {
      return handleSpeak(req, res);
    }

    if (req.method === 'POST' && urlPath === '/api/ai/concept-render') {
      return handleConceptRender(req, res);
    }

    return serveStaticFile(req, res);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const server = createAppServer();
  server.listen(PORT, () => {
    console.log(`[Ariad Experimental] Sunucu http://localhost:${PORT} adresinde hazir.`);
    const statusLabel = getApiKey()
      ? 'EACHLABS CANLI (.env bagli)'
      : getGeminiKey()
        ? `GEMINI CANLI (${getGeminiModel()})`
        : 'YEREL YEDEK MOD (.env anahtari bekleniyor)';
    console.log(`[AI Provider] Durum: ${statusLabel}`);
  });
}
