import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAccessToken } from './_lib/auth';
import { getGeminiClient } from './_lib/gemini';

export const config = {
  api: {
    bodyParser: { sizeLimit: '4mb' },
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  if (!requireAccessToken(req, res)) return;

  const { prompt, size, aspectRatio } = (req.body || {}) as {
    prompt?: string;
    size?: '1K' | '2K' | '4K';
    aspectRatio?: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  };

  if (!prompt) {
    return res.status(400).json({ error: 'prompt is required.' });
  }

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || '1:1',
          imageSize: size || '1K',
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const dataUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        return res.status(200).json({ image: dataUrl });
      }
    }

    return res.status(502).json({ error: 'No image returned from Gemini.' });
  } catch (err: any) {
    console.error('generate error', err);
    return res.status(500).json({ error: err?.message || 'Image generation failed.' });
  }
}
