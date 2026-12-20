import { jsonResponse } from '../_shared.js';

export async function onRequestPost() {
  // Browser Web Speech API (tr-TR) handles low-latency workshop voice guidance directly
  return jsonResponse({ fallback: true });
}
