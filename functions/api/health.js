import { getConfig, jsonResponse } from './_shared.js';

export async function onRequestGet({ env }) {
  const { eachlabsKey, geminiKey, geminiModel, models } = getConfig(env);
  const eachlabsConfigured = Boolean(eachlabsKey);
  const geminiConfigured = Boolean(geminiKey);

  return jsonResponse({
    ok: true,
    eachlabsConfigured,
    geminiConfigured,
    activeProvider: eachlabsConfigured ? 'eachlabs' : geminiConfigured ? 'gemini' : 'fallback',
    models,
    geminiModel,
  });
}
