import { getConfig, jsonResponse, callGeminiOrderExtractor } from '../_shared.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const { geminiKey } = getConfig(env);
    const defaultGrainLock = body.defaultGrainLock !== false;

    if (!body.audioBase64 || !geminiKey) {
      return jsonResponse({ fallback: true, reason: 'no-api-key' });
    }

    const gemRes = await callGeminiOrderExtractor({
      env,
      audioBase64: body.audioBase64,
      audioMimeType: body.mimeType || 'audio/webm',
      defaultGrainLock,
    });

    if (gemRes && gemRes.parts.length > 0) {
      return jsonResponse({
        transcript: gemRes.transcript || 'Sesli sipariş algılandı',
        parts: gemRes.parts,
        source: 'gemini',
        model: gemRes.model,
      });
    }
    return jsonResponse({ fallback: true, reason: 'gemini-empty' });
  } catch (err) {
    return jsonResponse({ fallback: true, error: err.message });
  }
}
