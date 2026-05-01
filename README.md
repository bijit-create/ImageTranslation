# Anuvaad Studio — AI Image Tools

Translate, edit, generate, and analyze images using Gemini. Deploys to Vercel with rotating Gemini API keys server-side.

> **Note:** the access-token gate is currently disabled. The deployed `/api/*` endpoints are open to anyone who reaches them. To re-enable, see [Re-enabling auth](#re-enabling-auth-later) below.

## How key rotation works

- All Gemini calls happen in Vercel serverless functions under [api/](./api). The browser bundle never sees a Gemini key.
- For every Gemini request the server picks **one** key at random from the configured pool (`GEMINI_API_KEY`, `GEMINI_API_KEY_1..N`, or `GEMINI_API_KEYS=key_a,key_b,...`).

## Run locally

```bash
npm install
cp .env.example .env.local        # then edit .env.local
npm i -g vercel                   # one-time
vercel dev                        # runs Vite + serverless functions together
```

`.env.local` should contain at minimum:

```
GEMINI_API_KEY_1=...
GEMINI_API_KEY_2=...
```

> Use `vercel dev` (not `npm run dev`) locally — `npm run dev` only starts Vite and won't serve `/api/*`.

## Deploy to Vercel

1. Push to GitHub.
2. Import the repo at https://vercel.com/new (Vite preset auto-detected).
3. Under **Environment Variables**, add one or more Gemini keys (`GEMINI_API_KEY`, `GEMINI_API_KEY_N`, or comma-separated `GEMINI_API_KEYS`).
4. Deploy.

## Project layout

```
api/                Vercel serverless functions (server-only)
  _lib/gemini.ts    Random key picker
  translate.ts      POST /api/translate
  edit.ts           POST /api/edit
  generate.ts       POST /api/generate
  analyze.ts        POST /api/analyze
src/                React app
  services/gemini.ts
```

## Re-enabling auth later

The access-token gate was removed in this revision. To restore it:

1. Add `ACCESS_TOKEN` env var on Vercel.
2. Restore `api/_lib/auth.ts` with a `requireAccessToken` bearer check, and `api/verify.ts`.
3. Re-add `if (!requireAccessToken(req, res)) return;` at the top of each `/api/*` handler.
4. Restore `src/services/auth.ts` and `src/components/AccessTokenGuard.tsx`, wrap `App.tsx` in `<AccessTokenGuard>`, and have `services/gemini.ts` send `Authorization: Bearer <token>`.

The previous commit on `main` has all of these — `git show HEAD~1 --stat` to recover.

## Notes

- `vercel.json` sets `maxDuration: 60s` for functions; image generation at 4K can take a while.
- Vercel's default function payload limit is 4.5 MB. The translate/edit/analyze routes raise the body parser to 10 MB; if your source images are bigger you'll need to compress them client-side or move to Vercel Pro.
