# ClaudeReader

A modern web app for narrating text in English or Spanish. Paste text, upload a
PDF/DOCX/TXT file, or import an article from a URL — then listen with
synchronized sentence-by-sentence highlighting, click-to-jump playback, and
full playback controls (play/pause/resume/stop, rewind/forward, speed, and a
seek bar).

## Features

- **Multiple input sources**: paste text, drag-and-drop or upload PDF/DOCX/TXT,
  or import a cleaned article from any URL (via Mozilla Readability).
- **Editable extracted text** before narration begins.
- **English & Spanish voices** via the browser's built-in speech synthesis,
  with automatic language detection and a voice preview button.
- **Optional Google Cloud TTS engine**: switch to higher-quality Chirp 3: HD
  (generative) and Studio (narration-focused) voices — English (US & UK) and
  Spanish (US) — when a `GOOGLE_TTS_API_KEY` is configured.
- **Optional Cartesia engine**: switch to Cartesia's Sonic voices (English &
  Spanish) when a `CARTESIA_API_KEY` is configured.
- **Playback controls**: play, pause, resume, stop, previous/next sentence,
  previous/next paragraph, a seek bar, and speed control (0.75x–2x).
- **Synchronized reading**: the active sentence (and word, where supported)
  is highlighted and auto-scrolled into view. Click any sentence to jump
  narration there — even mid-playback.
- **Accessible**: keyboard navigable, ARIA labels, high contrast, large touch
  targets, dark mode.
- **Optional login gate**: require a shared username/password before the app
  is reachable at all, when `APP_USERNAME`/`APP_PASSWORD` are configured.
- **Background playback support**: Media Session API integration shows
  lock-screen transport controls and helps keep narration going with the
  screen off or the app backgrounded (most reliable on the Google Cloud TTS
  engine; the browser SpeechSynthesis engine is best-effort on mobile — see
  "Known limitations" below).

## Tech stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS 4
- Zustand for state management
- `pdf-parse` (PDF), `mammoth` (DOCX) for file parsing
- `@mozilla/readability` + `linkedom` for URL article extraction
- Browser `SpeechSynthesis` API for narration (no API keys required)
- Optional: Google Cloud Text-to-Speech REST API for higher-quality voices

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables or API keys are required — by default narration runs
entirely in the browser using the operating system / browser's built-in
voices. Available voices (and their quality) vary by browser and OS; Chrome
and Edge on Windows/macOS typically ship several English and Spanish voices.

### Optional: enable Google Cloud TTS

To offer the higher-quality Google Chirp 3: HD and Studio voices as an
alternate "Narration engine" option in Voice & playback settings:

1. In Google Cloud Console, enable the **Cloud Text-to-Speech API** and create
   an API key.
2. Copy `.env.local.example` to `.env.local` and set:
   ```
   GOOGLE_TTS_API_KEY=your-api-key-here
   ```
3. Restart the dev server. The "Google Cloud TTS" engine option becomes
   selectable once `/api/tts/google` reports the key is configured; otherwise
   a warning explains how to enable it.

The API key is only ever read server-side (in `src/app/api/tts/google/route.ts`)
and is never sent to the browser.

### Optional: enable Cartesia TTS

To offer Cartesia's Sonic voices as an alternate "Narration engine" option:

1. Create an API key at [play.cartesia.ai/keys](https://play.cartesia.ai/keys).
2. Copy `.env.local.example` to `.env.local` (if you haven't already) and set:
   ```
   CARTESIA_API_KEY=your-api-key-here
   ```
3. Restart the dev server. The "Cartesia" engine option becomes selectable
   once `/api/tts/cartesia` reports the key is configured.

This uses Cartesia's non-streaming `/tts/bytes` endpoint (full sentence audio
per request, same request/response shape as the Google engine) via
`src/app/api/tts/cartesia/route.ts`, so the API key stays server-side and
never reaches the browser. A lower-latency streaming engine (Cartesia's
WebSocket API, played back with the Web Audio API) is a possible follow-up —
see "V2 ideas" below.

### Optional: require a login

To gate the whole app behind a single shared username and password:

1. Copy `.env.local.example` to `.env.local` (if you haven't already) and set:
   ```
   APP_USERNAME=your-username
   APP_PASSWORD=a-strong-password
   ```
2. Restart the dev server. Visiting any page now redirects to `/login` until
   you sign in; a "log out" button appears in the header once signed in.

Without these two variables set, the app stays open to anyone who can reach
it (same optional-by-default pattern as the TTS engines above). This is a
single shared credential, not per-user accounts — enough to keep a public
deployment from being open to the world, not a substitute for real
multi-user auth. See `src/proxy.ts` and `src/lib/auth.ts` for the
implementation: a signed, stateless session cookie (HMAC-SHA256, keyed by
`APP_PASSWORD`), checked on every request in `src/proxy.ts` (Next.js 16's
renamed Middleware — see its file header for why `proxy.ts` and not
`middleware.ts`).

## Project structure

```
src/
  app/
    api/
      extract-url/route.ts   # Fetches a URL and extracts readable article text
      parse-file/route.ts    # Parses uploaded PDF/DOCX/TXT into plain text
      tts/google/route.ts    # Server-side Google Cloud TTS synthesis proxy
      tts/cartesia/route.ts  # Server-side Cartesia TTS synthesis proxy
      auth/login/route.ts    # Validates username/password, sets the session cookie
      auth/logout/route.ts   # Clears the session cookie
    login/page.tsx          # Login form (shown when the login gate is enabled)
    layout.tsx
    page.tsx
  components/
    ReaderApp.tsx             # Top-level layout/composition
    Header.tsx
    InputPanel.tsx            # Paste / Upload / URL tabs
    VoiceSettings.tsx         # Engine, language, voice, speed, font size
    ReaderPanel.tsx           # Synchronized reader with highlighting + edit mode
    PlayerControls.tsx        # Transport controls + seek bar
    StatusBanner.tsx          # Loading & error states
  lib/
    textSegmentation.ts        # Paragraph/sentence segmentation + language detection
    ttsEngine.ts                # SpeechSynthesis wrapper (TTSEngine interface)
    googleTtsEngine.ts           # Google Cloud TTS engine (implements TTSEngine)
    cartesiaTtsEngine.ts          # Cartesia TTS engine (implements TTSEngine)
    auth.ts                       # Session token signing/verification (login gate)
  store/
    useReaderStore.ts           # Zustand store: text, voices, playback state, provider
  proxy.ts                      # Next.js 16's renamed Middleware; enforces the login gate
```

## How narration sync works

Text is segmented into paragraphs and sentences with character offsets. The
`SpeechTTSEngine` speaks one sentence-utterance at a time (rather than the
whole document at once), which:

- avoids the ~15s `speechSynthesis.pause()` bug in Chrome on long utterances
- lets playback jump to any sentence instantly (click-to-jump, prev/next,
  seek bar)
- uses the `boundary` event for word-level highlighting where the browser
  supports it, falling back gracefully to sentence-level highlighting

## Adding another cloud TTS provider

`src/lib/ttsEngine.ts` exports a `TTSEngine` interface, implemented by
`SpeechTTSEngine` (browser), `src/lib/googleTtsEngine.ts`'s `GoogleTTSEngine`
(Google Cloud), and `src/lib/cartesiaTtsEngine.ts`'s `CartesiaTTSEngine`
(Cartesia). To add another provider (Azure Speech, ElevenLabs, etc.):

1. Implement `TTSEngine` with calls to your provider's audio API, generating
   audio server-side via a new API route and keeping API keys server-only.
2. Add a new `TTSProvider` value and engine singleton in
   `useReaderStore.ts`, following the `google` case as a template.
3. Add the provider as an option in `VoiceSettings.tsx`.

## Deploying to Netlify

This repo includes a [`netlify.toml`](netlify.toml) configured with the
official `@netlify/plugin-nextjs` plugin, which supports Next.js 16's App
Router, API routes (as serverless functions), and Turbopack builds.

1. Push this repo to GitHub/GitLab/Bitbucket and create a new Netlify site
   from it (or use `netlify deploy` from the Netlify CLI for a manual deploy).
2. In **Site settings > Environment variables**, add `GOOGLE_TTS_API_KEY`
   and/or `CARTESIA_API_KEY` with your API key(s) (only needed for the cloud
   TTS engines you want enabled in production), and/or `APP_USERNAME` /
   `APP_PASSWORD` if you want the login gate enabled in production. Never
   commit `.env.local`.
3. Trigger a deploy. Netlify auto-detects the build command (`next build`)
   from `netlify.toml`.

No other configuration is required — file parsing (PDF/DOCX) and URL
extraction run in Netlify's serverless functions (`runtime = "nodejs"`),
and the browser-based narration engine needs no server resources at all.

## Known limitations / next steps

- Voice quality and availability depend on the user's browser/OS.
- PDF text extraction may not perfectly preserve paragraph breaks for complex
  layouts (e.g. multi-column PDFs); use "Edit text" to clean up before playback.
- Scanned/image-only PDFs have no extractable text — the app surfaces a clear
  error in that case.
- Background/screen-off playback is OS- and browser-dependent. It's reliable
  on the Google Cloud TTS engine (real `<audio>` playback + Media Session).
  The browser SpeechSynthesis engine is inherently less reliable in the
  background on mobile — iOS Safari in particular frequently pauses
  `speechSynthesis` itself on screen lock, which no web API can override. If
  uninterrupted screen-off listening matters, prefer the Google TTS engine.
- V2 ideas: downloadable audio export, saved session history, word-level sync
  on engines that support it, summarization for long documents, a low-latency
  Cartesia streaming engine (WebSocket API + Web Audio API playback) as a
  faster alternative to the current `/tts/bytes`-based Cartesia engine.
