import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Type } from '@google/genai';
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

  const { base64Image, mimeType, targetLanguage } = (req.body || {}) as {
    base64Image?: string;
    mimeType?: string;
    targetLanguage?: string;
  };

  if (!base64Image || !mimeType) {
    return res.status(400).json({ error: 'base64Image and mimeType are required.' });
  }

  const language = targetLanguage || 'Hindi';

  const prompt = `
Analyze the provided image and extract ALL English text blocks. Search deeply for text in diagrams, charts, graphs, tables, and axis labels.

TASK:
1. Identify if this image is "Plain Text Only" (e.g., purely text on a solid background, like an assertion/reason question) or "Complex Layout" (contains diagrams, illustrations, or non-text graphics).
2. Translate all English text to ${language} following NCERT standards.

For each text block, provide:
1. The original English text.
2. The ${language} translation.
   - Translate all descriptive and technical text unless it is an industry-standard acronym or symbol.
   - For diagrams/charts: Translate ALL labels, titles, legends, and axis units correctly to ${language}.
   - For educational content (Assertion/Reason): Use standard educational terminology (e.g., 'अभिकथन' for Assertion, 'कारण' for Reason).
3. The bounding box [ymin, xmin, ymax, xmax] (0-1000). The box MUST be tight around the text.
4. The text color (hex code).
5. The background color (hex code). Use the exact color behind the text.
6. The alignment (left, center, or right).

CRITICAL CONSTRAINTS:
- DO NOT return "phantom" text (text that does not exist in the image).
- IGNORE metadata, board marks, noise, dots, or non-text artifacts.
- DO NOT return auxiliary symbols like dashes, underscores, or separators (e.g., "---") unless they are actual text characters.
- EVERY detected word must be accounted for in the JSON output.
`;

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isPlainTextImage: { type: Type.BOOLEAN },
            translations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  originalText: { type: Type.STRING },
                  translatedText: { type: Type.STRING },
                  box2d: {
                    type: Type.ARRAY,
                    items: { type: Type.INTEGER },
                  },
                  textColor: { type: Type.STRING },
                  backgroundColor: { type: Type.STRING },
                  alignment: { type: Type.STRING, enum: ['left', 'center', 'right'] },
                },
                required: ['originalText', 'translatedText', 'box2d', 'textColor', 'backgroundColor', 'alignment'],
              },
            },
          },
          required: ['isPlainTextImage', 'translations'],
        },
      },
    });

    const text = response.text;
    if (!text) return res.status(502).json({ error: 'No response from Gemini.' });

    return res.status(200).json(JSON.parse(text));
  } catch (err: any) {
    console.error('translate error', err);
    return res.status(500).json({ error: err?.message || 'Translation failed.' });
  }
}
