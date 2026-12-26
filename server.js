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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DICT_DIR = path.join(__dirname, 'data', 'dicts');
const SENTENCE_DIR = path.join(__dirname, 'data', 'sentences');
const EXAMPLES_DIR = path.join(__dirname, 'data', 'examples');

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

server.listen(PORT, HOST, () => {
  console.log(`⚡ ready2Run · 准备开润 is running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`   Loaded ${index.length} dictionaries (${index.reduce((n, d) => n + d.count, 0)} words)`);
  console.log(`   Loaded ${sentenceIndex.reduce((n, s) => n + s.covered, 0)} cloze sentences`);
  console.log(`   SQLite database: ${DB_PATH}`);
});
