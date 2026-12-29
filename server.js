import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  DB_PATH,
  getClientState,
  saveClientState,
  deleteClientState,
  migrateLegacyProgress,
} from './db.js';
import { synthesizeEdgeTts } from './edge-tts.js';
import { sendAlert, formatError, isAlertConfigured } from './alert.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DICT_DIR = path.join(__dirname, 'data', 'dicts');
const SENTENCE_DIR = path.join(__dirname, 'data', 'sentences');
const EXAMPLES_DIR = path.join(__dirname, 'data', 'examples');
const AUDIO_DIR = path.join(__dirname, 'data', 'audio');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY = 1024 * 1024; // 1 MB

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.wav': 'audio/wav',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/* ------------------------------- dictionaries ------------------------------ */

const index = JSON.parse(await fsp.readFile(path.join(DICT_DIR, 'index.json'), 'utf8'));
const dictMeta = new Map(index.map((d) => [d.id, d]));
const dictCache = new Map();

async function loadDict(id) {
  if (!dictMeta.has(id)) return null;
  if (!dictCache.has(id)) {
    dictCache.set(id, await fsp.readFile(path.join(DICT_DIR, dictMeta.get(id).file), 'utf8'));
  }
  return dictCache.get(id);
}

/* -------------------------------- sentences ------------------------------- */

let sentenceIndex = [];
try {
  sentenceIndex = JSON.parse(await fsp.readFile(path.join(SENTENCE_DIR, 'index.json'), 'utf8'));
} catch {
  sentenceIndex = [];
}
const sentenceIds = new Set(sentenceIndex.map((s) => s.id));
const sentenceCache = new Map();

async function loadSentences(id) {
  if (!sentenceIds.has(id)) return null;
  if (!sentenceCache.has(id)) {
    sentenceCache.set(id, await fsp.readFile(path.join(SENTENCE_DIR, id + '.json'), 'utf8'));
  }
  return sentenceCache.get(id);
}

/* --------------------------------- examples ------------------------------- */

const exampleCache = new Map();

async function loadExamples(id) {
  if (!dictMeta.has(id)) return null;
  if (!exampleCache.has(id)) {
    try {
      exampleCache.set(id, await fsp.readFile(path.join(EXAMPLES_DIR, id + '.json'), 'utf8'));
    } catch {
      return null;
    }
  }
  return exampleCache.get(id);
}

/* ------------------------------ parts of speech --------------------------- */

const POS_FILE = path.join(__dirname, 'data', 'pos.json');
let posCache = null;
async function loadPos() {
  if (posCache === null) {
    try {
      posCache = await fsp.readFile(POS_FILE, 'utf8');
    } catch {
      posCache = '{}';
    }
  }
  return posCache;
}

/* --------------------------------- database -------------------------------- */

await migrateLegacyProgress();

const CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

/* ---------------------------------- helpers -------------------------------- */

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    ...headers,
  });
  res.end(body);
}

function sendJson(req, res, status, data, cacheControl = 'no-store') {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
  };
  const accept = String(req.headers['accept-encoding'] || '');
  if (accept.includes('gzip') && payload.length > 1024) {
    const zipped = zlib.gzipSync(payload);
    res.writeHead(status, {
      ...headers,
      'Content-Encoding': 'gzip',
      'Content-Length': zipped.length,
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Accept-Encoding',
    });
    res.end(zipped);
  } else {
    send(res, status, payload, headers);
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/* ----------------------------------- TTS ----------------------------------- */

const EDGE_VOICES = {
  us: process.env.EDGE_TTS_VOICE_US || 'en-US-AvaMultilingualNeural',
  uk: process.env.EDGE_TTS_VOICE_UK || 'en-GB-RyanNeural',
};
const EDGE_TTS_RATE = process.env.EDGE_TTS_RATE || '+0%';
const ttsInFlight = new Map();
let ttsAllowed = null;
let ttsAllowedPromise = null;

async function getTtsAllowed() {
  if (ttsAllowed) return ttsAllowed;
  if (!ttsAllowedPromise) {
    ttsAllowedPromise = (async () => {
      const set = new Set();
      for (const d of index) {
        try {
          const raw = await loadDict(d.id);
          if (raw) for (const w of JSON.parse(raw)) if (w && w.name) set.add(String(w.name).trim());
        } catch {}
      }
      for (const s of sentenceIndex) {
        try {
          const raw = await loadSentences(s.id);
          if (raw) for (const q of JSON.parse(raw)) if (q && q.en) set.add(String(q.en).trim());
        } catch {}
      }
      for (const d of index) {
        try {
          const raw = await loadExamples(d.id);
          if (raw) {
            const obj = JSON.parse(raw);
            for (const k of Object.keys(obj)) {
              const v = obj[k];
              if (v && v.en) set.add(String(v.en).trim());
            }
          }
        } catch {}
      }
      ttsAllowed = set;
      return set;
    })();
  }
  return ttsAllowedPromise;
}

function sendAudio(req, res, buffer, etag) {
  const headers = {
    'Content-Type': 'audio/mpeg',
    'Content-Length': buffer.length,
    'Cache-Control': 'public, max-age=31536000, immutable',
    ETag: `"${etag}"`,
    'X-Content-Type-Options': 'nosniff',
  };
  if (req.headers['if-none-match'] === `"${etag}"`) {
    res.writeHead(304, { ETag: `"${etag}"`, 'Cache-Control': headers['Cache-Control'] });
    res.end();
    return;
  }
  res.writeHead(200, headers);
  res.end(buffer);
}

function ttsCacheKeyFor(text, accent) {
  const voice = EDGE_VOICES[accent === 'uk' ? 'uk' : 'us'];
  return crypto
    .createHash('sha256')
    .update(`${voice}|${EDGE_TTS_RATE}|${text}`)
    .digest('hex');
}

async function ensureTtsCached(text, accent) {
  const cacheKey = ttsCacheKeyFor(text, accent);
  const filePath = path.join(AUDIO_DIR, `${cacheKey}.mp3`);
  try {
    const stat = await fsp.stat(filePath);
    if (stat.isFile() && stat.size > 100) return { cacheKey, buf: null, hit: true };
  } catch {}
  let job = ttsInFlight.get(cacheKey);
  if (!job) {
    const voice = EDGE_VOICES[accent === 'uk' ? 'uk' : 'us'];
    job = (async () => {
      await fsp.mkdir(AUDIO_DIR, { recursive: true });
      const buf = await synthesizeEdgeTts({ text, voice, rate: EDGE_TTS_RATE });
      const tmp = `${filePath}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
      await fsp.writeFile(tmp, buf);
      await fsp.rename(tmp, filePath);
      return buf;
    })().finally(() => ttsInFlight.delete(cacheKey));
    ttsInFlight.set(cacheKey, job);
  }
  const buf = await job;
  return { cacheKey, buf, hit: false };
}

/* ------------------------- TTS prewarm queue (low rate) ------------------- */

const TTS_PREWARM_GAP_MS = Math.max(200, Number(process.env.TTS_PREWARM_GAP_MS) || 1500);
const PREWARM_MAX_QUEUE = 500;
const prewarmQueue = [];
const prewarmQueued = new Set();
let prewarmRunning = false;

async function runPrewarmQueue() {
  if (prewarmRunning) return;
  prewarmRunning = true;
  try {
    while (prewarmQueue.length) {
      const { text, accent } = prewarmQueue.shift();
      const key = `${accent}|${text}`;
      try {
        const { hit } = await ensureTtsCached(text, accent);
        // Space real synthesis calls out to stay gentle on the external TTS endpoint.
        if (!hit) await new Promise((r) => setTimeout(r, TTS_PREWARM_GAP_MS));
      } catch (err) {
        console.error('[tts prewarm]', err && err.message ? err.message : err);
        void sendAlert('tts-prewarm', 'TTS 预热失败', formatError(err));
        await new Promise((r) => setTimeout(r, TTS_PREWARM_GAP_MS * 2));
      } finally {
        prewarmQueued.delete(key);
      }
    }
  } finally {
    prewarmRunning = false;
  }
}

async function handleTtsPrewarm(req, res) {
  let body;
  try {
    body = JSON.parse(await readBody(req));
  } catch (err) {
    return sendJson(req, res, err.status || 400, { error: err.status ? err.message : 'Invalid JSON' });
  }
  const rawTexts = body && Array.isArray(body.texts) ? body.texts : null;
  if (!rawTexts) return sendJson(req, res, 400, { error: 'Invalid texts' });
  const accentParam = body.accent === 'us' || body.accent === 'uk' ? body.accent : 'both';
  const accents = accentParam === 'both' ? ['us', 'uk'] : [accentParam];
  const allowed = await getTtsAllowed();
  let queued = 0;
  for (const raw of rawTexts.slice(0, 200)) {
    if (typeof raw !== 'string') continue;
    const text = raw.trim().replace(/\s+/g, ' ');
    if (!text || text.length > 600 || !allowed.has(text)) continue;
    for (const accent of accents) {
      if (prewarmQueue.length >= PREWARM_MAX_QUEUE) break;
      const key = `${accent}|${text}`;
      if (prewarmQueued.has(key)) continue;
      prewarmQueued.add(key);
      prewarmQueue.push({ text, accent });
      queued++;
    }
  }
  if (queued > 0) void runPrewarmQueue();
  return sendJson(req, res, 200, { queued, pending: prewarmQueue.length });
}

async function handleTts(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(req, res, 405, { error: 'Method not allowed' });
  }
  const raw = url.searchParams.get('text') || '';
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text || text.length > 600) {
    return sendJson(req, res, 400, { error: 'Invalid text' });
  }
  const accent = url.searchParams.get('accent') === 'uk' ? 'uk' : 'us';
  const voice = EDGE_VOICES[accent];
  const allowed = await getTtsAllowed();
  if (!allowed.has(text)) {
    return sendJson(req, res, 404, { error: 'Text not found in corpus' });
  }
  const cacheKey = ttsCacheKeyFor(text, accent);
  const filePath = path.join(AUDIO_DIR, `${cacheKey}.mp3`);
  try {
    const stat = await fsp.stat(filePath);
    if (stat.isFile() && stat.size > 100) {
      const buf = await fsp.readFile(filePath);
      if (req.method === 'HEAD') {
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Content-Length': buf.length,
          'Cache-Control': 'public, max-age=31536000, immutable',
          ETag: `"${cacheKey}"`,
        });
        res.end();
      } else {
        sendAudio(req, res, buf, cacheKey);
      }
      return;
    }
  } catch {}
  try {
    const { buf } = await ensureTtsCached(text, accent);
    if (req.method === 'HEAD') {
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': buf.length,
        'Cache-Control': 'public, max-age=31536000, immutable',
        ETag: `"${cacheKey}"`,
      });
      res.end();
    } else {
      sendAudio(req, res, buf, cacheKey);
    }
  } catch (err) {
    console.error('[tts]', err && err.message ? err.message : err);
    void sendAlert('tts', 'TTS 合成失败', `${text.slice(0, 120)}\n${formatError(err)}`);
    sendJson(req, res, 502, { error: 'TTS temporarily unavailable' });
  }
}

/* ----------------------------------- API ----------------------------------- */

async function handleApi(req, res, url) {
  const { pathname } = url;

  if (pathname === '/api/dicts' && req.method === 'GET') {
    return sendJson(req, res, 200, index, 'public, max-age=300');
  }

  const dictMatch = pathname.match(/^\/api\/dicts\/([a-z0-9_-]+)$/);
  if (dictMatch && req.method === 'GET') {
    const raw = await loadDict(dictMatch[1]);
    if (raw === null) return sendJson(req, res, 404, { error: 'Dictionary not found' });
    return sendJson(req, res, 200, raw, 'public, max-age=3600');
  }

  if (pathname === '/api/sentences' && req.method === 'GET') {
    return sendJson(req, res, 200, sentenceIndex, 'public, max-age=300');
  }

  const sentenceMatch = pathname.match(/^\/api\/sentences\/([a-z0-9_-]+)$/);
  if (sentenceMatch && req.method === 'GET') {
    const raw = await loadSentences(sentenceMatch[1]);
    if (raw === null) return sendJson(req, res, 404, { error: 'Sentences not found' });
    return sendJson(req, res, 200, raw, 'public, max-age=3600');
  }

  const exampleMatch = pathname.match(/^\/api\/examples\/([a-z0-9_-]+)$/);
  if (exampleMatch && req.method === 'GET') {
    const raw = await loadExamples(exampleMatch[1]);
    if (raw === null) return sendJson(req, res, 404, { error: 'Examples not found' });
    return sendJson(req, res, 200, raw, 'public, max-age=3600');
  }

  if (pathname === '/api/pos' && req.method === 'GET') {
    return sendJson(req, res, 200, await loadPos(), 'public, max-age=3600');
  }

  if (pathname === '/api/tts/prewarm') {
    if (req.method !== 'POST') return sendJson(req, res, 405, { error: 'Method not allowed' });
    return handleTtsPrewarm(req, res);
  }

  if (pathname === '/api/tts') {
    return handleTts(req, res, url);
  }

  if (pathname === '/api/progress') {
    const clientId = url.searchParams.get('clientId') || '';
    if (!CLIENT_ID_RE.test(clientId)) {
      return sendJson(req, res, 400, { error: 'Invalid clientId' });
    }

    if (req.method === 'GET') {
      return sendJson(req, res, 200, { data: getClientState(clientId) });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      let body;
      try {
        body = JSON.parse(await readBody(req));
      } catch (err) {
        return sendJson(req, res, err.status || 400, { error: err.status ? err.message : 'Invalid JSON' });
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return sendJson(req, res, 400, { error: 'Invalid payload' });
      }
      saveClientState(clientId, body);
      return sendJson(req, res, 200, { ok: true });
    }

    if (req.method === 'DELETE') {
      deleteClientState(clientId);
      return sendJson(req, res, 200, { ok: true });
    }

    return sendJson(req, res, 405, { error: 'Method not allowed' });
  }

  return sendJson(req, res, 404, { error: 'Not found' });
}

/* --------------------------------- static ---------------------------------- */

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, 'Bad Request');
  }
  if (pathname === '/') pathname = '/index.html';

  const filePath = path.resolve(PUBLIC_DIR, '.' + pathname);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return send(res, 403, 'Forbidden');
  }

  let stat;
  try {
    stat = await fsp.stat(filePath);
    if (stat.isDirectory()) {
      return send(res, 404, 'Not Found');
    }
  } catch {
    // SPA fallback for extension-less paths
    if (!path.extname(pathname)) {
      return serveFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
    }
    return send(res, 404, 'Not Found');
  }
  return serveFile(req, res, filePath, stat);
}

async function serveFile(req, res, filePath, stat) {
  let finalStat = stat;
  if (!finalStat) {
    try {
      finalStat = await fsp.stat(filePath);
    } catch {
      return send(res, 404, 'Not Found');
    }
  }
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const etag = `W/"${finalStat.size}-${Math.floor(finalStat.mtimeMs)}"`;

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag });
    return res.end();
  }

  const headers = {
    'Content-Type': type,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=0, must-revalidate',
    ETag: etag,
    'X-Content-Type-Options': 'nosniff',
  };

  // Assign a stable anonymous client id so progress can be restored across sessions.
  if (ext === '.html') {
    const cookieHeader = req.headers.cookie || '';
    const hasClientCookie = /(?:^|;\s*)r2r_client=([A-Za-z0-9_-]{8,64})/.test(cookieHeader);
    if (!hasClientCookie) {
      const legacy = cookieHeader.match(/(?:^|;\s*)ql_client=([A-Za-z0-9_-]{8,64})/);
      const clientId = legacy ? legacy[1] : crypto.randomBytes(16).toString('hex');
      headers['Set-Cookie'] = legacy
        ? [
            `r2r_client=${clientId}; Path=/; Max-Age=31536000; SameSite=Lax`,
            'ql_client=; Path=/; Max-Age=0; SameSite=Lax',
          ]
        : `r2r_client=${clientId}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }
  }

  if (req.method === 'HEAD') {
    res.writeHead(200, { ...headers, 'Content-Length': finalStat.size });
    return res.end();
  }

  const data = await fsp.readFile(filePath);
  send(res, 200, data, headers);
}

/* ---------------------------------- server --------------------------------- */

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    return send(res, 400, 'Bad Request');
  }

  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else {
      await serveStatic(req, res, url);
    }
  } catch (err) {
    console.error('[server] error:', err);
    void sendAlert(
      `http-${err && (err.code || err.message) ? err.code || err.message : 'error'}`,
      '接口异常 500',
      `${req.method} ${url.pathname}\n${formatError(err)}`
    );
    if (!res.headersSent) {
      sendJson(req, res, 500, { error: 'Internal server error' });
    } else {
      res.end();
    }
  } finally {
    if (process.env.LOG_REQUESTS) {
      console.log(`${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - started}ms`);
    }
  }
});

process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err);
  void sendAlert('uncaught-exception', '进程未捕获异常', formatError(err));
});

process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason);
  void sendAlert('unhandled-rejection', '未处理的 Promise 拒绝', formatError(reason));
});

server.listen(PORT, HOST, () => {
  console.log(`⚡ ready2Run · 准备开润 is running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`   Loaded ${index.length} dictionaries (${index.reduce((n, d) => n + d.count, 0)} words)`);
  console.log(`   Loaded ${sentenceIndex.reduce((n, s) => n + s.covered, 0)} cloze sentences`);
  console.log(`   SQLite database: ${DB_PATH}`);
  console.log(`   Feishu alerts: ${isAlertConfigured() ? 'enabled' : 'disabled (set FEISHU_WEBHOOK_URL)'}`);
});
