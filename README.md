# Determinant AI Tutor

A full-stack educational prototype for learning, calculating and practicing 2×2 and 3×3 determinants.

## Features

- Dashboard with learning statistics and lesson completion.
- Four structured lessons covering the definition, 2×2 formula, 3×3 expansion and core properties.
- Interactive 2×2 / 3×3 matrix calculator with validation and deterministic step-by-step solutions.
- AI tutor chat with matrix context, hints, explanations and a built-in fallback tutor.
- Gemini integration through a server-side Next.js route. The API key is never sent to the browser.
- Random practice questions with difficulty selection, instant feedback and saved accuracy.
- Local browser progress persistence.

## Requirements

- Node.js 20.9+ (recommended)
- npm
- Optional: Google Gemini API key

## Setup

```bash
# 1. Extract the ZIP and enter the project folder
cd "Determinants Project"

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env.local
```

Open `.env.local` and add your Gemini key:

```env
GEMINI_API_KEY=your_actual_key
GEMINI_MODEL=gemini-2.5-flash
```

Do not commit `.env.local` or expose the key in client-side code. The app still works without a key using its built-in tutor fallback.

```bash
# 4. Start the development server
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run build
npm start
```

## Deploy

Deploy the repository to Vercel or another Node.js hosting provider. Add `GEMINI_API_KEY` and optionally `GEMINI_MODEL` in the host's server-side environment variables, then build and deploy. Never prefix the key with `NEXT_PUBLIC_`.

## Architecture

```text
app/
  api/tutor/route.ts    Server-side Gemini API route + input validation + fallback
  globals.css           Tailwind and application styles
  layout.tsx            Root layout and KaTeX stylesheet
  page.tsx               Client application and feature views
lib/
  determinants.ts       Validated deterministic 2×2 / 3×3 math and solution steps
  progress.ts            Progress types and accuracy helper
```

## Mathematical approach

- 2×2: `ad - bc`
- 3×3: first-row cofactor expansion: `a(ei - fh) - b(di - fg) + c(dh - eg)`
- All calculator and answer-check computations are performed in TypeScript, not by the AI model.
- The AI receives server-computed matrix results and is instructed to explain those verified results rather than calculate independently.

## Notes and prototype scope

- Progress is stored in browser local storage, so it is per-browser/device and can be cleared by the user.
- The practice module currently uses generated multiple-choice determinant questions. The dashboard quiz score field is reserved for extension; best quiz score remains 0 until a scored quiz workflow is added.
- Gemini model availability can vary by API account. Change `GEMINI_MODEL` if needed.
- For production use, add rate limiting, request logging with privacy safeguards, authentication and a persistent database if multiple devices or users need synced progress.

## Windows quick start
Double-click `START-WINDOWS.bat` after installing Node.js 22 LTS. It creates `.env.local` if missing and installs the locked dependencies. Edit `.env.local` with your own Gemini API key from https://aistudio.google.com/apikey and restart the server. The default model is configurable; if Google no longer offers it for your account, use a supported model ID. Local fallback responses are explicitly labeled and are not equivalent to Gemini.

## Verification
TypeScript checking passed using the uploaded dependencies. Run `npm run typecheck` and `node --experimental-strip-types tests/math.cjs` with Node.js 22. A production build could not be completed in the repair environment because the archive contained Windows dependencies and the Linux SWC download was blocked by network/DNS restrictions. Live Gemini requests were not tested. The original environment file is intentionally excluded; rotate any key that was shared in the original ZIP.
