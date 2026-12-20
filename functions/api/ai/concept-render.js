import { EACHLABS_BASE, getConfig, jsonResponse } from '../_shared.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const { eachlabsKey, models } = getConfig(env);
    if (!eachlabsKey) return jsonResponse({ fallback: true });

    const materialName = String(body.materialName || '18 mm MDFLAM');
    const finish = String(body.finish || 'Modern matte texture');
    const partSummary = String(body.partSummary || 'modular cabinet panels');

    const prompt = `Minimalist industrial design studio product photography of a clean finished furniture/panel assembly crafted from ${materialName} (${finish}), composed of ${partSummary}. Soft natural daylight, warm concrete workshop backdrop, architectural catalog style, ultra clean, no text.`;

    const res = await fetch(`${EACHLABS_BASE}/v1/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${eachlabsKey}`,
      },
      body: JSON.stringify({
        model: models.image,
        prompt,
        size: '1024x576',
        n: 1,
      }),
    });

    if (!res.ok) return jsonResponse({ fallback: true });
    const data = await res.json();
    const img = data?.data?.[0];
    if (img?.url) return jsonResponse({ imageUrl: img.url, model: models.image, source: 'eachlabs' });
    if (img?.b64_json) {
      return jsonResponse({
        imageUrl: `data:image/png;base64,${img.b64_json}`,
        model: models.image,
        source: 'eachlabs',
      });
    }
    return jsonResponse({ fallback: true });
  } catch {
    return jsonResponse({ fallback: true });
  }
}
