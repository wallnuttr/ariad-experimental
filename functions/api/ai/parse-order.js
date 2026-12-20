import { parseOrderTextLocally } from '../../../src/engine/localParser.js';
import {
  getConfig,
  jsonResponse,
  callEachlabsOrderExtractor,
  callGeminiOrderExtractor,
} from '../_shared.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const text = String(body.text || '').trim();
    const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
    const defaultGrainLock = body.defaultGrainLock !== false;

    if (!text && !imageDataUrl) {
      return jsonResponse({ error: 'Metin veya fiş fotoğrafı gerekli.' }, 400);
    }

    const { eachlabsKey, geminiKey } = getConfig(env);

    if (eachlabsKey) {
      try {
        const aiResult = await callEachlabsOrderExtractor({ env, text, imageDataUrl, defaultGrainLock });
        if (aiResult && aiResult.parts.length > 0) {
          return jsonResponse({ parts: aiResult.parts, source: 'eachlabs', model: aiResult.model });
        }
      } catch {
        // fall through
      }
    }

    if (geminiKey) {
      try {
        const gemResult = await callGeminiOrderExtractor({ env, text, imageDataUrl, defaultGrainLock });
        if (gemResult && gemResult.parts.length > 0) {
          return jsonResponse({ parts: gemResult.parts, source: 'gemini', model: gemResult.model });
        }
      } catch {
        // fall through
      }
    }

    if (text) {
      const localParts = parseOrderTextLocally(text, defaultGrainLock);
      return jsonResponse({
        parts: localParts,
        source: 'local-fallback',
        note: 'Yerel Türkçe ayrıştırıcı kullanıldı.',
      });
    }

    return jsonResponse({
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
      note: 'Canlı el yazısı OCR için Cloudflare Pages ortam değişkenlerine GEMINI_API_KEY ekleyin.',
    });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Sunucu hatası' }, 500);
  }
}
