import { GoogleGenAI } from '@google/genai';

function loadKeys(): string[] {
  const keys = new Set<string>();

  const csv = process.env.GEMINI_API_KEYS;
  if (csv) {
    csv.split(',').map(k => k.trim()).filter(Boolean).forEach(k => keys.add(k));
  }

  for (const [name, value] of Object.entries(process.env)) {
    if (!value) continue;
    if (/^GEMINI_API_KEY(_\d+)?$/.test(name)) {
      keys.add(value.trim());
    }
  }

  return Array.from(keys);
}

export function getGeminiClient(): GoogleGenAI {
  const keys = loadKeys();
  if (keys.length === 0) {
    throw new Error('No Gemini API keys configured. Set GEMINI_API_KEY, GEMINI_API_KEY_1..N, or GEMINI_API_KEYS.');
  }
  const apiKey = keys[Math.floor(Math.random() * keys.length)];
  return new GoogleGenAI({ apiKey });
}

export function getGeminiClientCount(): number {
  return loadKeys().length;
}
