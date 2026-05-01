# Anuvaad Studio — AI Image Tools

Translate, edit, generate, and analyze images using Gemini. Deploys to Vercel with a private access-token gate and rotating Gemini API keys server-side.

## How auth and key rotation work

- All Gemini calls happen in Vercel serverless functions under [api/](./api). The browser bundle never sees a Gemini key.
- Each request from the browser must include `Authorization: Bearer <ACCESS_TOKEN>`. The login screen prompts the user once, verifies against `/api/verify`, and stores the token in `localStorage`.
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
ACCESS_TOKEN=some-long-random-string
GEMINI_API_KEY_1=...
GEMINI_API_KEY_2=...
```

> Use `vercel dev` (not `npm run dev`) locally — `npm run dev` only starts Vite and won't serve `/api/*`.

## Deploy to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-user>/<repo>.git
git push -u origin main
```

### 2. Import on Vercel

1. Go to https://vercel.com/new and import the repo.
2. Framework preset: **Vite** (auto-detected). Build command and output dir come from `vercel.json`.
3. Under **Environment Variables**, add:
   - `ACCESS_TOKEN` — long random string you share with users
   - `GEMINI_API_KEY_1`, `GEMINI_API_KEY_2`, … — one or more Gemini keys (any combination of `GEMINI_API_KEY`, `GEMINI_API_KEY_N`, or comma-separated `GEMINI_API_KEYS` works)
4. Deploy.

### 3. Share access

Send `ACCESS_TOKEN` to authorized users. They paste it into the unlock screen on first visit; it is stored in `localStorage` so they don't have to re-enter it. Rotate by changing `ACCESS_TOKEN` in Vercel and redeploying — every existing session will be forced to re-authenticate.

## Project layout

```
api/                Vercel serverless functions (server-only)
  _lib/auth.ts      Bearer-token check
  _lib/gemini.ts    Random key picker
  translate.ts      POST /api/translate
  edit.ts           POST /api/edit
  generate.ts       POST /api/generate
  analyze.ts        POST /api/analyze
  verify.ts         POST /api/verify  (login probe)
src/                React app
  components/AccessTokenGuard.tsx
  services/auth.ts
  services/gemini.ts
```

## Notes

- `vercel.json` sets `maxDuration: 60s` for functions; image generation at 4K can take a while.
- Vercel's default function payload limit is 4.5 MB. The translate/edit/analyze routes raise the body parser to 10 MB; if your source images are bigger you'll need to compress them client-side or move to Vercel Pro.
