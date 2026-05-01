import type { VercelRequest, VercelResponse } from '@vercel/node';

export function requireAccessToken(req: VercelRequest, res: VercelResponse): boolean {
  const expected = process.env.ACCESS_TOKEN;
  if (!expected) {
    res.status(500).json({ error: 'Server misconfigured: ACCESS_TOKEN is not set.' });
    return false;
  }

  const header = req.headers['authorization'];
  const token = typeof header === 'string' && header.startsWith('Bearer ')
    ? header.slice('Bearer '.length).trim()
    : '';

  if (!token || !timingSafeEqual(token, expected)) {
    res.status(401).json({ error: 'Unauthorized. Provide a valid access token.' });
    return false;
  }
  return true;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}
