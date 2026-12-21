import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'ready2run.db');
const LEGACY_DB_PATH = path.join(__dirname, 'data', 'qwerty.db');
const LEGACY_PROGRESS_FILE = path.join(__dirname, 'data', 'progress.json');

export const MAX_PRIORITY = 5;

/* ---------------------------------- setup ---------------------------------- */

// One-time rename of the legacy database file from the old project name.
if (!process.env.DB_PATH && !fs.existsSync(DB_PATH) && fs.existsSync(LEGACY_DB_PATH)) {
  try {
    for (const suffix of ['', '-wal', '-shm']) {
      if (fs.existsSync(LEGACY_DB_PATH + suffix)) {
        fs.renameSync(LEGACY_DB_PATH + suffix, DB_PATH + suffix);
      }
    }
    console.log('   Migrated data/qwerty.db → data/ready2run.db');
  } catch (err) {
    console.error('[db] legacy database migration failed:', err.message);
  }
}

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 3000;

  CREATE TABLE IF NOT EXISTS clients (
    client_id       TEXT PRIMARY KEY,
    settings_json   TEXT NOT NULL DEFAULT '{}',
    totals_json     TEXT NOT NULL DEFAULT '{}',
    current_dict_id TEXT NOT NULL DEFAULT 'ielts',
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS dict_progress (
    client_id  TEXT NOT NULL,
    dict_id    TEXT NOT NULL,
    position   INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (client_id, dict_id)
  );

  CREATE TABLE IF NOT EXISTS cloze_progress (
    client_id  TEXT NOT NULL,
    dict_id    TEXT NOT NULL,
    position   INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (client_id, dict_id)
  );

  CREATE TABLE IF NOT EXISTS wrong_words (
    client_id        TEXT NOT NULL,
    word_key         TEXT NOT NULL,
    word             TEXT NOT NULL,
    trans_json       TEXT NOT NULL DEFAULT '[]',
    usphone          TEXT NOT NULL DEFAULT '',
    ukphone          TEXT NOT NULL DEFAULT '',
    dict_id          TEXT NOT NULL DEFAULT '',
    dict_name        TEXT NOT NULL DEFAULT '',
    wrong_count      INTEGER NOT NULL DEFAULT 1,
    review_count     INTEGER NOT NULL DEFAULT 0,
    correct_count    INTEGER NOT NULL DEFAULT 0,
    correct_streak   INTEGER NOT NULL DEFAULT 0,
    priority         INTEGER NOT NULL DEFAULT 1,
    added_at         INTEGER NOT NULL,
    last_wrong_at    INTEGER NOT NULL,
    last_reviewed_at INTEGER,
    PRIMARY KEY (client_id, word_key)
  );

  CREATE INDEX IF NOT EXISTS idx_wrong_priority
    ON wrong_words (client_id, priority DESC, wrong_count DESC, last_wrong_at DESC);

  CREATE TABLE IF NOT EXISTS practice_sessions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id   TEXT NOT NULL,
    ts          INTEGER NOT NULL,
    dict_id     TEXT NOT NULL DEFAULT '',
    dict_name   TEXT NOT NULL DEFAULT '',
    mode        TEXT NOT NULL DEFAULT 'typing',
    words       INTEGER NOT NULL DEFAULT 0,
    wrong       INTEGER NOT NULL DEFAULT 0,
    wpm         INTEGER NOT NULL DEFAULT 0,
    accuracy    INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_client_ts
    ON practice_sessions (client_id, ts DESC);

  CREATE TABLE IF NOT EXISTS daily_stats (
    client_id TEXT NOT NULL,
    day       TEXT NOT NULL,
    words     INTEGER NOT NULL DEFAULT 0,
    time_ms   INTEGER NOT NULL DEFAULT 0,
    keys      INTEGER NOT NULL DEFAULT 0,
    errors    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (client_id, day)
  );
`);

/* ------------------------------- statements -------------------------------- */

const stmts = {
  getClient: db.prepare('SELECT * FROM clients WHERE client_id = ?'),
  upsertClient: db.prepare(`
    INSERT INTO clients (client_id, settings_json, totals_json, current_dict_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(client_id) DO UPDATE SET
      settings_json = excluded.settings_json,
      totals_json = excluded.totals_json,
      current_dict_id = excluded.current_dict_id,
      updated_at = excluded.updated_at
  `),
  deleteClient: db.prepare('DELETE FROM clients WHERE client_id = ?'),

  getDictProgress: db.prepare('SELECT dict_id, position FROM dict_progress WHERE client_id = ?'),
  deleteDictProgress: db.prepare('DELETE FROM dict_progress WHERE client_id = ?'),
  insertDictProgress: db.prepare('INSERT INTO dict_progress (client_id, dict_id, position, updated_at) VALUES (?, ?, ?, ?)'),

  getClozeProgress: db.prepare('SELECT dict_id, position FROM cloze_progress WHERE client_id = ?'),
  deleteClozeProgress: db.prepare('DELETE FROM cloze_progress WHERE client_id = ?'),
  insertClozeProgress: db.prepare('INSERT INTO cloze_progress (client_id, dict_id, position, updated_at) VALUES (?, ?, ?, ?)'),

  getWrongWords: db.prepare(`
    SELECT * FROM wrong_words
    WHERE client_id = ?
    ORDER BY priority DESC, wrong_count DESC, last_wrong_at DESC, added_at DESC
  `),
  deleteWrongWords: db.prepare('DELETE FROM wrong_words WHERE client_id = ?'),
  insertWrongWord: db.prepare(`
    INSERT INTO wrong_words (
      client_id, word_key, word, trans_json, usphone, ukphone, dict_id, dict_name,
      wrong_count, review_count, correct_count, correct_streak, priority,
      added_at, last_wrong_at, last_reviewed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  getSessions: db.prepare(`
    SELECT ts, dict_id, dict_name, words, wrong, wpm, accuracy, duration_ms
    FROM practice_sessions WHERE client_id = ?
    ORDER BY ts DESC LIMIT 50
  `),
  deleteSessions: db.prepare('DELETE FROM practice_sessions WHERE client_id = ?'),
  insertSession: db.prepare(`
    INSERT INTO practice_sessions (client_id, ts, dict_id, dict_name, mode, words, wrong, wpm, accuracy, duration_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  getDaily: db.prepare('SELECT day, words, time_ms, keys, errors FROM daily_stats WHERE client_id = ?'),
  deleteDaily: db.prepare('DELETE FROM daily_stats WHERE client_id = ?'),
  insertDaily: db.prepare('INSERT INTO daily_stats (client_id, day, words, time_ms, keys, errors) VALUES (?, ?, ?, ?, ?, ?)'),
};

/* --------------------------------- helpers --------------------------------- */

function toInt(value, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function safeParse(text, fallback) {
  try {
    const v = JSON.parse(text);
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

function sanitizePositions(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [dictId, pos] of Object.entries(obj)) {
    if (!/^[a-z0-9_-]{1,32}$/.test(dictId)) continue;
    out[dictId] = toInt(pos, 0, 0);
  }
  return out;
}

function sanitizeWrongWord(w) {
  if (!w || typeof w !== 'object') return null;
  const name = typeof w.name === 'string' ? w.name.trim().slice(0, 128) : '';
  if (!name) return null;
  const wrongCount = Math.max(1, toInt(w.wrongCount, 1));
  const priority = toInt(w.priority, Math.min(MAX_PRIORITY, wrongCount), 1, MAX_PRIORITY);
  const addedAt = toInt(w.addedAt, Date.now());
  const lastReviewedAt = toInt(w.lastReviewedAt, 0);
  return {
    wordKey: name.toLowerCase(),
    name,
    trans: Array.isArray(w.trans) ? w.trans.slice(0, 20).map((t) => String(t).slice(0, 500)) : [],
    usphone: typeof w.usphone === 'string' ? w.usphone.slice(0, 128) : '',
    ukphone: typeof w.ukphone === 'string' ? w.ukphone.slice(0, 128) : '',
    dictId: typeof w.dictId === 'string' ? w.dictId.slice(0, 64) : '',
    dictName: typeof w.dictName === 'string' ? w.dictName.slice(0, 128) : '',
    wrongCount,
    reviewCount: toInt(w.reviewCount, 0),
    correctCount: toInt(w.correctCount, 0),
    correctStreak: toInt(w.correctStreak, 0),
    priority,
    addedAt,
    lastWrongAt: toInt(w.lastWrongAt, addedAt),
    lastReviewedAt: lastReviewedAt || null,
  };
}

function sanitizeSession(s) {
  if (!s || typeof s !== 'object') return null;
  const ts = toInt(s.ts, 0);
  if (!ts) return null;
  const dictId = typeof s.dictId === 'string' ? s.dictId.slice(0, 64) : '';
  const dictName = typeof s.dictName === 'string' ? s.dictName.slice(0, 128) : '';
  const mode = dictId.startsWith('cloze:') ? 'cloze' : dictId === 'wrongbook' ? 'review' : 'typing';
  return {
    ts,
    dictId,
    dictName,
    mode,
    words: toInt(s.words, 0),
    wrong: toInt(s.wrong, 0),
    wpm: toInt(s.wpm, 0),
    accuracy: toInt(s.accuracy, 0, 0, 100),
    durationMs: toInt(s.durationMs, 0),
  };
}

function sanitizeDaily(obj) {
  const out = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  const keys = Object.keys(obj).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-400);
  for (const day of keys) {
    const d = obj[day] || {};
    out.push({
      day,
      words: toInt(d.words, 0),
      timeMs: toInt(d.timeMs, 0),
      keys: toInt(d.keys, 0),
      errors: toInt(d.errors, 0),
    });
  }
  return out;
}

/* ----------------------------------- API ----------------------------------- */

export function getClientState(clientId) {
  const user = stmts.getClient.get(clientId);
  if (!user) return null;

  const positions = {};
  for (const r of stmts.getDictProgress.all(clientId)) positions[r.dict_id] = r.position;

  const clozePositions = {};
  for (const r of stmts.getClozeProgress.all(clientId)) clozePositions[r.dict_id] = r.position;

  const wrongBook = stmts.getWrongWords.all(clientId).map((r) => ({
    name: r.word,
    trans: safeParse(r.trans_json, []),
    usphone: r.usphone,
    ukphone: r.ukphone,
    dictId: r.dict_id,
    dictName: r.dict_name,
    wrongCount: r.wrong_count,
    reviewCount: r.review_count,
    correctCount: r.correct_count,
    correctStreak: r.correct_streak,
    priority: r.priority,
    addedAt: r.added_at,
    lastWrongAt: r.last_wrong_at,
    lastReviewedAt: r.last_reviewed_at ?? null,
  }));

  const sessions = stmts.getSessions.all(clientId).map((r) => ({
    ts: r.ts,
    dictId: r.dict_id,
    dictName: r.dict_name,
    words: r.words,
    wrong: r.wrong,
    wpm: r.wpm,
    accuracy: r.accuracy,
    durationMs: r.duration_ms,
  }));

  const daily = {};
  for (const r of stmts.getDaily.all(clientId)) {
    daily[r.day] = { words: r.words, timeMs: r.time_ms, keys: r.keys, errors: r.errors };
  }

  const totals = safeParse(user.totals_json, {});
  return {
    clientId,
    settings: safeParse(user.settings_json, {}),
    stats: {
      totalWords: toInt(totals.totalWords, 0),
      totalTimeMs: toInt(totals.totalTimeMs, 0),
      totalKeys: toInt(totals.totalKeys, 0),
      totalErrors: toInt(totals.totalErrors, 0),
      bestWpm: toInt(totals.bestWpm, 0),
      sessions,
      daily,
    },
    wrongBook,
    positions,
    clozePositions,
    currentDictId: user.current_dict_id || 'ielts',
  };
}

export function saveClientState(clientId, body) {
  const now = Date.now();
  const settings = body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings) ? body.settings : {};
  const stats = body.stats && typeof body.stats === 'object' && !Array.isArray(body.stats) ? body.stats : {};
  const totals = {
    totalWords: toInt(stats.totalWords, 0),
    totalTimeMs: toInt(stats.totalTimeMs, 0),
    totalKeys: toInt(stats.totalKeys, 0),
    totalErrors: toInt(stats.totalErrors, 0),
    bestWpm: toInt(stats.bestWpm, 0),
  };
  const currentDictId = typeof body.currentDictId === 'string' && /^[a-z0-9_-]{1,32}$/.test(body.currentDictId) ? body.currentDictId : 'ielts';
  const positions = sanitizePositions(body.positions);
  const clozePositions = sanitizePositions(body.clozePositions);

  const wrongMap = new Map();
  if (Array.isArray(body.wrongBook)) {
    for (const raw of body.wrongBook.slice(0, 5000)) {
      const w = sanitizeWrongWord(raw);
      if (w && !wrongMap.has(w.wordKey)) wrongMap.set(w.wordKey, w);
    }
  }
  const wrongWords = [...wrongMap.values()];

  const sessions = Array.isArray(stats.sessions)
    ? stats.sessions.slice(0, 50).map(sanitizeSession).filter(Boolean)
    : [];
  const daily = sanitizeDaily(stats.daily);

  db.exec('BEGIN IMMEDIATE');
  try {
    stmts.upsertClient.run(clientId, JSON.stringify(settings), JSON.stringify(totals), currentDictId, now, now);

    stmts.deleteDictProgress.run(clientId);
    for (const [dictId, pos] of Object.entries(positions)) {
      stmts.insertDictProgress.run(clientId, dictId, pos, now);
    }

    stmts.deleteClozeProgress.run(clientId);
    for (const [dictId, pos] of Object.entries(clozePositions)) {
      stmts.insertClozeProgress.run(clientId, dictId, pos, now);
    }

    stmts.deleteWrongWords.run(clientId);
    for (const w of wrongWords) {
      stmts.insertWrongWord.run(
        clientId,
        w.wordKey,
        w.name,
        JSON.stringify(w.trans),
        w.usphone,
        w.ukphone,
        w.dictId,
        w.dictName,
        w.wrongCount,
        w.reviewCount,
        w.correctCount,
        w.correctStreak,
        w.priority,
        w.addedAt,
        w.lastWrongAt,
        w.lastReviewedAt
      );
    }

    stmts.deleteSessions.run(clientId);
    for (const s of sessions) {
      stmts.insertSession.run(
        clientId,
        s.ts,
        s.dictId,
        s.dictName,
        s.mode,
        s.words,
        s.wrong,
        s.wpm,
        s.accuracy,
        s.durationMs
      );
    }

    stmts.deleteDaily.run(clientId);
    for (const d of daily) {
      stmts.insertDaily.run(clientId, d.day, d.words, d.timeMs, d.keys, d.errors);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function deleteClientState(clientId) {
  db.exec('BEGIN IMMEDIATE');
  try {
    stmts.deleteClient.run(clientId);
    stmts.deleteDictProgress.run(clientId);
    stmts.deleteClozeProgress.run(clientId);
    stmts.deleteWrongWords.run(clientId);
    stmts.deleteSessions.run(clientId);
    stmts.deleteDaily.run(clientId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

/* ------------------------- legacy JSON migration --------------------------- */

export async function migrateLegacyProgress() {
  let raw;
  try {
    raw = await fsp.readFile(LEGACY_PROGRESS_FILE, 'utf8');
  } catch {
    return;
  }
  try {
    const obj = JSON.parse(raw);
    let migrated = 0;
    for (const [clientId, data] of Object.entries(obj)) {
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(clientId)) continue;
      if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
      if (getClientState(clientId)) continue;
      saveClientState(clientId, data);
      migrated++;
    }
    await fsp.rename(LEGACY_PROGRESS_FILE, LEGACY_PROGRESS_FILE + '.migrated');
    console.log(`   Migrated ${migrated} client(s) from progress.json to SQLite`);
  } catch (err) {
    console.error('[db] legacy migration failed:', err.message);
  }
}
