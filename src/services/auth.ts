const STORAGE_KEY = 'anuvaad.accessToken';

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string) {
  localStorage.setItem(STORAGE_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(STORAGE_KEY);
}

export async function verifyAccessToken(token: string): Promise<boolean> {
  const res = await fetch('/api/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.ok;
}

export function authHeaders(): Record<string, string> {
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
