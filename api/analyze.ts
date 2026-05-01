import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAccessToken } from './_lib/auth';
import { getGeminiClient } from './_lib/gemini';

export const config = {
  api: {
    bodyParser: { sizeLimit: '10mb' },
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  if (!requireAccessToken(req, res)) return;

  const { base64Image, mimeType, prompt } = (req.body || {}) as {
    base64Image?: string;
    mimeType?: string;
    prompt?: string;
  };

  if (!base64Image || !mimeType || !prompt) {
    return res.status(400).json({ error: 'base64Image, mimeType, and prompt are required.' });
  }

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt },
        ],
      },
    });

    return res.status(200).json({ analysis: response.text || 'No analysis provided.' });
  } catch (err: any) {
    console.error('analyze error', err);
    return res.status(500).json({ error: err?.message || 'Image analysis failed.' });
  }
}
