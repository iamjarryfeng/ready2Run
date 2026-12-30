# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

ready2Run（准备开润）is a zero-dependency English vocabulary trainer: typing practice (跟打) and fill-in-the-blank cloze (填空), sharing one daily word plan, a priority-based mistake notebook (错词本), stats, and TTS pronunciation. Node.js ≥ 22.5 ESM backend using built-in `node:http` and `node:sqlite`; vanilla HTML/CSS/ES-module SPA frontend with no build step and no `npm install`.

## Commands

- `npm start` — run the server (`HOST` default `127.0.0.1`, `PORT` default `3000`, `DB_PATH` default `data/ready2run.db`).
- `npm run dev` — same with `node --watch`.
- `npm run check` — validate dictionaries and cloze sentence data (`scripts/check-data.mjs`).
- Syntax checks (what CI runs): `node --check server.js && node --check db.js && node --check public/js/app.js && node --check scripts/check-data.mjs`.
- CI (`.github/workflows/ci.yml`) additionally boots the server on port 3456 with a temp DB and smoke-tests `/api/dicts`, `/api/dicts/ielts`, `/api/sentences/cet4`, and GET/PUT `/api/progress`. There is no unit test suite; verify UI changes by running the server and exercising the page in a browser.

Key env vars: `EDGE_TTS_VOICE_US`, `EDGE_TTS_VOICE_UK`, `EDGE_TTS_RATE`, `TTS_PREWARM_GAP_MS` (default 1500), `FEISHU_WEBHOOK_URL`, `LOG_REQUESTS=1`.

## Delivery workflow (project defaults)

- After any code/UI change: commit, `git push origin main`, then refresh the Tencent Cloud server:
  `ssh root@119.28.56.76 'cd /opt/ready2run && git pull && systemctl restart ready2run'`
  (app lives at `/opt/ready2run`, systemd unit `ready2run.service`, Caddy reverse-proxies to `127.0.0.1:3000`).
- Whenever files under `public/` change, bump `VERSION` in `public/sw.js` (e.g. `v73` → `v74`) so clients drop the cached app shell.
- Do **not** auto-regenerate README screenshots or promo images in `docs/` after UI edits; only refresh them when the user explicitly asks.
- Commit messages follow `ui(scope): ...`, `ui: ...`, `fix(cloze): ...`, `feat(...): ...`; UI copy is Chinese.

## Architecture

### Backend

- `server.js` — single HTTP server. At startup it reads `data/dicts/index.json`, `data/sentences/index.json`, and `data/pos.json`; dictionary/sentence/example JSON files are loaded lazily and kept in in-memory caches, served with ETag + gzip. Routes:
  - `GET /api/dicts`, `/api/dicts/:id`, `/api/sentences`, `/api/sentences/:id`, `/api/examples/:id`, `/api/pos`.
  - `GET /api/tts?text=&accent=us|uk` — only speaks text present in the loaded corpus (allowlist built from dicts, sentences, examples); caches MP3s by sha256 in `data/audio/` with in-flight dedupe; delegates synthesis to `edge-tts.js` (raw Edge Read Aloud protocol, no deps). Client falls back to Web Speech API on failure.
  - `POST /api/tts/prewarm` — allowlisted texts queued to a single-worker low-rate prewarm queue (1.5s gap after each real synthesis, deduped, max 500 pending). Client calls it for the today-plan words + examples + cloze sentences on plan load / accent change.
  - `alert.js` — Feishu bot alerts (`FEISHU_WEBHOOK_URL`, prefix `[ready2Run]`, 10s global throttle, 5min per-key dedupe) on HTTP 500, TTS failure, uncaughtException / unhandledRejection. Webhook only lives in server `/etc/ready2run.env`.
  - `/api/progress?clientId=` GET / PUT / POST / DELETE — per-client state; `clientId` must match `/^[A-Za-z0-9_-]{8,64}$/`.
  - Static files from `public/` (SPA fallback to `index.html` for extension-less paths). HTML responses set the `r2r_client` cookie (migrating legacy `ql_client`) which the frontend uses as its anonymous `clientId`.
  - Calls `migrateLegacyProgress()` from `db.js` before listening.
- `db.js` — `node:sqlite` with WAL; tables `clients`, `dict_progress`, `cloze_progress`, `wrong_words`, `practice_sessions`, `daily_stats`. Exposes `DB_PATH`, `MAX_PRIORITY` (5), `getClientState`, `saveClientState` (sanitizes/limits every field before writing in a transaction), `deleteClientState`, `migrateLegacyProgress`. One-time migrations rename `data/qwerty.db` → `data/ready2run.db` and `data/progress.json` → SQLite.

### Data (`data/`)

- `dicts/index.json`: `{id, name, fullName, description, category, count, file}`; word files: `[{name, trans: string[], usphone, ukphone}]`.
- `sentences/index.json` + `<id>.json`: cloze questions `{word, answer, before, after, en, zh, zh_hl: [start, end], trans, usphone, ukphone}`; `answer` is the inflected form in the sentence, `word` the dictionary lemma.
- `examples/<id>.json`: map of lowercase word → `{en, zh, source}` (Tatoeba / AI).
- `pos.json`: word → part-of-speech map (ECDICT).
- Runtime artifacts (gitignored): `data/ready2run.db*`, `data/audio/`.

### Frontend (`public/`)

All logic lives in `public/js/app.js` (ES module, organized by section comments: utilities, celebration, state, persistence, audio, daily stats, plan, sidebar, keyboard, words, typing handling, stats UI, wrong book, cloze, modal, donate, settings, PWA, views, toast, events, init).

- **Completion modals**: 跟打 (`showBatchSummary`), 填空 (`showClozeSummary`) and 错词复习 (`showWrongbookSummary`) all render the Qwerty-style `.batch-result-modal` layout (`.batch-ring`, `.batch-word-card`, `.batch-strip`, `.batch-actions`).
- **State & sync**: single `state` object persisted immediately to `localStorage` and debounced (~800ms) `PUT /api/progress`; loaded from server by cookie `clientId` on startup. Sync indicator in the header (`已保存` / `保存中…` / `云端同步失败`). Settings include `clozeAdvanceDelay` (seconds, default 0.9) for cloze auto-advance after a clean correct answer.
- **Daily plan**: one group of words per day shared by practice and cloze (`wordDone` / `clozeDone` arrays), stored in state; both pages must complete the group to finish the plan. `state.clozePositions` tracks per-dict cloze resume position.
- **Practice (跟打)**: `renderWord()` renders per-char spans (`.done`/`.active`/`.pending`/`.error`); wrong char turns red, word shakes, resets after 300ms; WPM/accuracy/timer, dictation mode, virtual keyboard, dictation/order/shuffle options.
- **Cloze (填空)**: `renderClozeSentence()` builds `before + blank-wrap(blank + count) + after` inside `#clozeSentence`; each character of `answer` is a `.slot` (`typed`/`error`/`revealed`/`empty`/`current`/`fixed`). `handleClozeChar()` drives phases `idle → active → correct/revealed → transition`; a wrong key shows the correct letter in the slot (`.slot.error`, accent with float-in) and a red underline/shake, holds 900ms; any next keystroke interrupts the hold and restarts from letter 1. Hint (`clozeGiveHint`) counts already-typed letters as known prefix and reveals the next untyped letter forward; when nothing typed it alternates prefix/suffix, always leaving at least one letter unrevealed. Typing is captured by a transparent `#clozeInput` (input event + global keydown), with IME composition guards and a quiet `.ime-hint` pill.
- **Wrong book**: wrong answers escalate `priority` (1–5); correct answers in review/practice decrement it, reaching 0 removes the word. Sorting: priority DESC → wrongCount DESC → lastWrongAt DESC.
- **Audio**: `speak()` calls `/api/tts` with chosen accent (`state.settings.accent`), falls back to Web Speech API; UI sounds are WAV files under `public/sounds/`.
- **PWA**: `public/sw.js` caches app shell and data (stale-while-revalidate), never `/api/progress`; `manifest.webmanifest` + icons in `public/assets/`.
- **Styling**: `public/style.css` — CSS variables for light/dark (`:root[data-theme="dark"]`). Typography convention: `--font-mono` for English content being typed/read (big word, cloze sentence, example English), `--font-sans` for Chinese translation lines (`.trans`, `.example-zh`, `.cloze-zh`) and UI chrome; static pending text uses `--muted`, translations/insights use `--text-2`, user input/answer uses `--text`, `--accent` for hints/caret/blank underline, `--success`/`--danger` for feedback. Accent toggle chip shows current accent (美音 uses `--accent` vermilion, 英音 uses `--uk` ink blue); settings UK segment shares `--uk`. Wrongbook priority badge is always stacked under the word.

### Apple client (`apple/`)
- `apple/Ready2Run.xcodeproj`: single iOS target with Mac Catalyst enabled. `WebView.swift` serves the bundled `public/` folder over a custom `r2r://` scheme, proxies `/api/*` to `https://ready2run.cn` (non-GET bodies via `X-R2R-Body-B64` header), injects `window.R2R_NATIVE_SPEAK` (AVSpeechSynthesizer) used by `speak()` in `app.js`, and hides donation entry points in-app. Bump `sw.js` VERSION for web changes as usual; rebuild via `xcodebuild -project apple/Ready2Run.xcodeproj -scheme Ready2Run ...`.

### Docs

`README.md` (Chinese main content + English summary at the end), `CONTRIBUTING.md`, `NOTICE` (brand + third-party data licenses). Screenshots and promo images live in `docs/` and are referenced by README. License is AGPL-3.0 with brand identity reserved in `NOTICE`.
