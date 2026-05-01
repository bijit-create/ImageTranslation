import { authHeaders, clearAccessToken } from './auth';

export interface TranslationBox {
  id?: string;
  originalText: string;
  translatedText: string;
  box2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax]
  textColor: string;
  backgroundColor: string;
  alignment?: 'left' | 'center' | 'right';
  fontSizeMultiplier?: number;
  maskPadding?: number;
  isTransparent?: boolean;
}

export interface TranslationResponse {
  isPlainTextImage: boolean;
  translations: TranslationBox[];
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(body),
  });

  if (res.status === 401) {
    clearAccessToken();
    window.location.reload();
    throw new Error('Access token rejected. Please log in again.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `Request failed: ${res.status}`);
  }
  return data as T;
}

export async function translateImageText(
  base64Image: string,
  mimeType: string,
  targetLanguage: string = 'Hindi',
): Promise<TranslationResponse> {
  return postJson<TranslationResponse>('/api/translate', { base64Image, mimeType, targetLanguage });
}

export async function editImage(base64Image: string, mimeType: string, prompt: string): Promise<string> {
  const data = await postJson<{ image: string }>('/api/edit', { base64Image, mimeType, prompt });
  return data.image;
}

export async function generateImage(
  prompt: string,
  size: '1K' | '2K' | '4K',
  aspectRatio: '1:1' | '3:4' | '4:3' | '9:16' | '16:9' = '1:1',
): Promise<string> {
  const data = await postJson<{ image: string }>('/api/generate', { prompt, size, aspectRatio });
  return data.image;
}

export async function analyzeImage(base64Image: string, mimeType: string, prompt: string): Promise<string> {
  const data = await postJson<{ analysis: string }>('/api/analyze', { base64Image, mimeType, prompt });
  return data.analysis;
}
