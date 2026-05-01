import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAccessToken } from './_lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireAccessToken(req, res)) return;
  return res.status(200).json({ ok: true });
}
