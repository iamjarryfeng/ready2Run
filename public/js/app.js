/* ==========================================================================
   ready2Run · 准备开润 — front-end application
   ========================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const LS_KEY = 'ready2run-v1';
const LEGACY_LS_KEY = 'qwerty-learn-v1';
const THEME_KEY = 'ready2run-theme';
const LEGACY_THEME_KEY = 'qwerty-learn-theme';
const DAILY_GOAL = 20; // words

const TOUCH_MODE = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
if (TOUCH_MODE) document.documentElement.classList.add('touch-mode');
let practicePointerActive = false;
let clozePointerActive = false;

const MAX_PRIORITY = 5;
const PRIORITY_LABELS = ['', '低', '中', '高', '很高', '极高'];

function clampPriority(p) {
  const n = Math.trunc(Number(p));
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_PRIORITY, Math.max(1, n));
}

function priorityLabel(p) {
  return PRIORITY_LABELS[clampPriority(p)];
}

function compareWrongEntries(a, b) {
  return (
    (b.priority || 1) - (a.priority || 1) ||
    (b.wrongCount || 0) - (a.wrongCount || 0) ||
    (b.lastWrongAt || b.addedAt || 0) - (a.lastWrongAt || a.addedAt || 0)
  );
}

const els = {
  sidebar: $('#sidebar'),
  brandTrigger: $('#brandTrigger'),
  brandPopover: $('#brandPopover'),
  sidebarCloseBtn: $('#sidebarCloseBtn'),
  railDonateBtn: $('#railDonateBtn'),
  backdrop: $('#backdrop'),
  menuBtn: $('#menuBtn'),
  topbarTitle: $('#topbarTitle'),
  themeToggle: $('#themeToggle'),
  syncStatus: $('#syncStatus'),
  dictList: $('#dictList'),
  dictSearch: $('#dictSearch'),
  dictCount: $('#dictCount'),
  dailyMiniCount: $('#dailyMiniCount'),
  wrongBadge: $('#wrongBadge'),
  // practice
  dictTitle: $('#dictTitle'),
  dictDesc: $('#dictDesc'),
  optShuffle: $('#optShuffle'),
  optDictation: $('#optDictation'),
  statWpm: $('#statWpm'),
  statAccuracy: $('#statAccuracy'),
  statTime: $('#statTime'),
  statProgress: $('#statProgress'),
  progressFill: $('#progressFill'),
  stage: $('#stage'),
  touchInput: $('#touchInput'),
  phoneticRow: $('#phoneticRow'),
  wordDisplay: $('#wordDisplay'),
  wordTypes: $('#wordTypes'),
  imeHint: $('#imeHint'),
  clozeImeHint: $('#clozeImeHint'),
  transDisplay: $('#transDisplay'),
  wordExample: $('#wordExample'),
  exampleEn: $('#exampleEn'),
  exampleZh: $('#exampleZh'),
  exampleSource: $('#exampleSource'),
  stageHint: $('#stageHint'),
  spaceHint: $('#spaceHint'),
  btnRestart: $('#btnRestart'),
  btnSkip: $('#btnSkip'),
  btnSpeak: $('#btnSpeak'),
  keyboardWrap: $('#keyboardWrap'),
  keyboard: $('#keyboard'),
  // cloze
  clozeDictTitle: $('#clozeDictTitle'),
  clozeDictDesc: $('#clozeDictDesc'),
  clozeShuffle: $('#clozeShuffle'),
  setClozeAutoSpeak: $('#setClozeAutoSpeak'),
  setClozeAdvanceDelay: $('#setClozeAdvanceDelay'),
  clozeAccentSwitch: $('#clozeAccentSwitch'),
  clozeRestart: $('#clozeRestart'),
  clozeProgress: $('#clozeProgress'),
  clozeCorrect: $('#clozeCorrect'),
  clozeRevealed: $('#clozeRevealed'),
  clozeTime: $('#clozeTime'),
  clozeProgressFill: $('#clozeProgressFill'),
  clozeCard: $('#clozeCard'),
  clozeActions: $('#clozeActions'),
  clozeSentence: $('#clozeSentence'),
  clozeZh: $('#clozeZh'),
  clozeInput: $('#clozeInput'),
  clozeAnswerInfo: $('#clozeAnswerInfo'),
  clozePlay: $('#clozePlay'),
  clozeHint: $('#clozeHint'),
  clozeReveal: $('#clozeReveal'),
  clozeSkip: $('#clozeSkip'),
  clozeNext: $('#clozeNext'),
  clozeEmpty: $('#clozeEmpty'),
  // plan
  planMeta: $('#planMeta'),
  planNewBatch: $('#planNewBatch'),
  planGoalOptions: $('#planGoalOptions'),
  planGoalInput: $('#planGoalInput'),
  planGoalSave: $('#planGoalSave'),
  planProgress: $('#planProgress'),
  planStatus: $('#planStatus'),
  planWordsMeta: $('#planWordsMeta'),
  planWordsList: $('#planWordsList'),
  // wrongbook
  wrongList: $('#wrongList'),
  reviewWrongBtn: $('#reviewWrongBtn'),
  clearWrongBtn: $('#clearWrongBtn'),
  // stats
  overviewGrid: $('#overviewGrid'),
  weekChart: $('#weekChart'),
  weekTotal: $('#weekTotal'),
  sessionList: $('#sessionList'),
  // settings
  themeSeg: $('#themeSeg'),
  accentSeg: $('#accentSeg'),
  setKeyboard: $('#setKeyboard'),
  setAutoSpeak: $('#setAutoSpeak'),
  setErrorSound: $('#setErrorSound'),
  btnExport: $('#btnExport'),
  btnImport: $('#btnImport'),
  importFile: $('#importFile'),
  btnReset: $('#btnReset'),
  installBtn: $('#installBtn'),
  donateBtn: $('#donateBtn'),
  btnDonateSettings: $('#btnDonateSettings'),
  // overlays
  toast: $('#toast'),
  modal: $('#modal'),
  modalCard: $('#modalCard'),
};

/* ------------------------------- utilities -------------------------------- */

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);
}

function getCookie(name) {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}

function randomId() {
  if (crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '');
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDuration(ms) {
  const total = Math.floor(ms / 1000);
  if (total < 60) return `${total} 秒`;
  const m = Math.floor(total / 60);
  if (m < 60) return `${m} 分 ${total % 60} 秒`;
  const h = Math.floor(m / 60);
  return `${h} 小时 ${m % 60} 分`;
}

function formatDateTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (sameDay) return `今天 ${hm}`;
  return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}

function formatPhone(p) {
  if (!p) return '';
  return '/' + p.replace(/'/g, 'ˈ').replace(/:/g, 'ː') + '/';
}

function normalizeImeText(str) {
  return str
    .replace(/[\uFF01-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ');
}

function isLatinInputText(str) {
  return !/[^\x20-\x7e]/.test(str);
}

function showTypingImeHint() {
  if (!els.imeHint) return;
  els.imeHint.classList.remove('hidden');
  clearTimeout(imeHintTimer);
  imeHintTimer = setTimeout(() => els.imeHint.classList.add('hidden'), 5000);
}

function hideTypingImeHint() {
  clearTimeout(imeHintTimer);
  if (els.imeHint) els.imeHint.classList.add('hidden');
}

function showClozeImeHint() {
  if (!els.clozeImeHint) return;
  els.clozeImeHint.classList.remove('hidden');
  clearTimeout(clozeImeHintTimer);
  clozeImeHintTimer = setTimeout(() => els.clozeImeHint.classList.add('hidden'), 5000);
}

function hideClozeImeHint() {
  clearTimeout(clozeImeHintTimer);
  if (els.clozeImeHint) els.clozeImeHint.classList.add('hidden');
}

/* ------------------------------- celebration ------------------------------- */

let lastConfettiAt = 0;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function fireConfetti({ strong = false } = {}) {
  if (typeof document === 'undefined' || !document.body || prefersReducedMotion()) return;
  const now = performance.now();
  if (now - lastConfettiAt < 900) return;
  lastConfettiAt = now;

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ['#c9481f', '#e07a4a', '#2c7a4d', '#d9a441', '#1b1915', '#8a3a1c'];
  const bursts = strong
    ? [
        { x: 0.02, y: 0.76, angle: 62, count: 58, spread: 100, delay: 40, speed: 20 },
        { x: 0.98, y: 0.76, angle: 118, count: 58, spread: 100, delay: 120, speed: 20 },
        { x: 0.5, y: 0.84, angle: 90, count: 60, spread: 140, delay: 300, speed: 19 },
        { x: 0.06, y: 0.82, angle: 68, count: 36, spread: 85, delay: 560, speed: 17 },
        { x: 0.94, y: 0.82, angle: 112, count: 36, spread: 85, delay: 620, speed: 17 },
      ]
    : [
        { x: 0.02, y: 0.76, angle: 60, count: 50, spread: 100, delay: 100, speed: 19 },
        { x: 0.98, y: 0.76, angle: 120, count: 50, spread: 100, delay: 220, speed: 19 },
      ];
  const particles = [];
  const spawn = (b) => {
    for (let i = 0; i < b.count; i++) {
      const angle = ((b.angle + (Math.random() - 0.5) * b.spread) * Math.PI) / 180;
      const speed = b.speed * (0.6 + Math.random() * 0.75);
      particles.push({
        x: b.x * W + (Math.random() - 0.5) * 12,
        y: b.y * H + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.32,
        tilt: Math.random() * Math.PI,
        vt: 0.08 + Math.random() * 0.12,
        life: 0,
        maxLife: 120 + Math.random() * 50,
      });
    }
  };

  const start = performance.now();
  let frame = 0;
  const tick = (ts) => {
    const elapsed = ts - start;
    for (const b of bursts) {
      if (!b.done && elapsed >= b.delay) {
        b.done = true;
        spawn(b);
      }
    }
    ctx.clearRect(0, 0, W, H);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      p.vy += 0.32;
      p.vx *= 0.992;
      p.vy *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.tilt += p.vt;
      if (p.life >= p.maxLife || p.y > H + 40) {
        particles.splice(i, 1);
        continue;
      }
      const fade = Math.min(1, (p.maxLife - p.life) / 28);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.tilt))));
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
      ctx.restore();
    }
    if (particles.length || bursts.some((b) => !b.done)) {
      frame = requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  };
  frame = requestAnimationFrame(tick);
  setTimeout(() => {
    if (canvas.isConnected) {
      cancelAnimationFrame(frame);
      canvas.remove();
    }
  }, 5200);
}

/* --------------------------------- state ---------------------------------- */

const PLAN_MIN_GOAL = 1;
const PLAN_MAX_GOAL = 200;
const PLAN_DEFAULT_GOAL = 20;

function clampPlanGoal(value) {
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n) || n < PLAN_MIN_GOAL) return PLAN_DEFAULT_GOAL;
  return Math.min(PLAN_MAX_GOAL, n);
}

function normalizePlan(raw, fallbackDict) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const plans = {};
  if (p.plans && typeof p.plans === 'object') {
    for (const [id, entry] of Object.entries(p.plans)) {
      if (!entry || typeof entry !== 'object') continue;
      const words = Array.isArray(entry.words)
        ? entry.words.filter((w) => typeof w === 'string' && w.trim())
        : [];
      if (!words.length) continue;
      const keys = new Set(words.map((w) => w.toLowerCase()));
      const cleanDone = (arr) =>
        Array.isArray(arr)
          ? arr.filter((w) => typeof w === 'string' && keys.has(w.toLowerCase()))
          : [];
      plans[id] = {
        date: typeof entry.date === 'string' ? entry.date : todayKey(),
        start: Math.max(0, Math.trunc(Number(entry.start) || 0)),
        words,
        wordDone: cleanDone(entry.wordDone),
        clozeDone: cleanDone(entry.clozeDone),
      };
    }
  }
  return {
    dailyGoal: clampPlanGoal(p.dailyGoal),
    dictId: typeof p.dictId === 'string' && p.dictId ? p.dictId : fallbackDict || 'ielts',
    plans,
  };
}

function createDefaultState(clientId) {
  return {
    version: 6,
    clientId: clientId || getCookie('r2r_client') || getCookie('ql_client') || randomId(),
    settings: {
      theme: 'light',
      accent: 'us',
      autoSpeak: true,
      showKeyboard: false,
      errorSound: true,
      shuffle: false,
      clozeShuffle: false,
      clozeAutoSpeak: true,
      clozeAdvanceDelay: 0.9,
      dictation: false,
    },
    stats: {
      totalWords: 0,
      totalTimeMs: 0,
      totalKeys: 0,
      totalErrors: 0,
      bestWpm: 0,
      sessions: [],
      daily: {},
    },
    wrongBook: [],
    positions: {},
    clozePositions: {},
    currentDictId: 'ielts',
    plan: { dailyGoal: PLAN_DEFAULT_GOAL, dictId: 'ielts', plans: {} },
  };
}

function normalizeState(input) {
  const def = createDefaultState();
  if (!input || typeof input !== 'object') return def;
  const s = input.settings && typeof input.settings === 'object' ? input.settings : {};
  const st = input.stats && typeof input.stats === 'object' ? input.stats : {};
  const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
  const legacy = Number(input.version) < 2;
  const legacyTheme = Number(input.version) < 3;
  const legacyKeyboard = Number(input.version) < 4;
  const legacyClozeSpeak = Number(input.version) < 5;
  const fallbackDict = typeof input.currentDictId === 'string' ? input.currentDictId : 'ielts';
  return {
    version: 6,
    clientId: /^[A-Za-z0-9_-]{8,64}$/.test(input.clientId || '') ? input.clientId : def.clientId,
    settings: {
      theme: legacyTheme ? 'light' : (s.theme === 'dark' ? 'dark' : 'light'),
      accent: s.accent === 'uk' ? 'uk' : 'us',
      autoSpeak: s.autoSpeak !== false,
      showKeyboard: legacyKeyboard ? false : s.showKeyboard === true,
      errorSound: s.errorSound !== false,
      shuffle: s.shuffle === true,
      clozeShuffle: s.clozeShuffle === true,
      clozeAutoSpeak: legacyClozeSpeak ? true : s.clozeAutoSpeak !== false,
      clozeAdvanceDelay: (() => {
        const v = Number(s.clozeAdvanceDelay);
        return Number.isFinite(v) && s.clozeAdvanceDelay !== '' && s.clozeAdvanceDelay !== null && s.clozeAdvanceDelay !== undefined && v >= 0 && v <= 5
          ? Math.round(v * 10) / 10
          : 0.9;
      })(),
      dictation: s.dictation === true,
    },
    stats: {
      totalWords: num(st.totalWords),
      totalTimeMs: num(st.totalTimeMs),
      totalKeys: num(st.totalKeys),
      totalErrors: num(st.totalErrors),
      bestWpm: num(st.bestWpm),
      sessions: Array.isArray(st.sessions) ? st.sessions.filter((x) => x && typeof x === 'object').slice(0, 50) : [],
      daily: st.daily && typeof st.daily === 'object' ? st.daily : {},
    },
    wrongBook: (() => {
      if (!Array.isArray(input.wrongBook)) return [];
      const list = input.wrongBook
        .filter((w) => w && typeof w.name === 'string')
        .map((w) => {
          const wrongCount = Math.max(1, Math.trunc(num(w.wrongCount) || 1));
          const addedAt = num(w.addedAt) || Date.now();
          const rawPriority = Math.trunc(Number(w.priority));
          const priority = Number.isFinite(rawPriority) && rawPriority >= 1
            ? Math.min(MAX_PRIORITY, rawPriority)
            : Math.min(MAX_PRIORITY, wrongCount);
          return {
            name: w.name,
            trans: Array.isArray(w.trans) ? w.trans : [],
            usphone: w.usphone || '',
            ukphone: w.ukphone || '',
            dictId: w.dictId || '',
            dictName: w.dictName || '',
            wrongCount,
            reviewCount: Math.max(0, Math.trunc(num(w.reviewCount) || 0)),
            correctCount: Math.max(0, Math.trunc(num(w.correctCount) || 0)),
            correctStreak: Math.max(0, Math.trunc(num(w.correctStreak) || 0)),
            priority,
            addedAt,
            lastWrongAt: num(w.lastWrongAt) || addedAt,
            lastReviewedAt: num(w.lastReviewedAt) || null,
          };
        });
      list.sort(compareWrongEntries);
      return list;
    })(),
    positions: input.positions && typeof input.positions === 'object' ? input.positions : {},
    clozePositions: input.clozePositions && typeof input.clozePositions === 'object' ? input.clozePositions : {},
    currentDictId: fallbackDict,
    plan: normalizePlan(input.plan, fallbackDict),
  };
}

async function bootstrapState() {
  try {
    let raw = localStorage.getItem(LS_KEY);
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_LS_KEY);
      if (legacy) {
        raw = legacy;
        try {
          localStorage.setItem(LS_KEY, legacy);
          localStorage.removeItem(LEGACY_LS_KEY);
        } catch {}
      }
    }
    if (raw) return normalizeState(JSON.parse(raw));
  } catch {
    /* corrupted local storage — fall through */
  }
  const cookieId = getCookie('r2r_client') || getCookie('ql_client');
  if (cookieId) {
    try {
      const res = await fetch(`/api/progress?clientId=${encodeURIComponent(cookieId)}`);
      if (res.ok) {
        const { data } = await res.json();
        if (data) return normalizeState({ ...data, clientId: cookieId });
      }
    } catch {
      /* offline — start fresh */
    }
  }
  return createDefaultState(cookieId);
}

const state = await bootstrapState();

/* ------------------------------ persistence -------------------------------- */

let syncTimer = null;

function setSyncStatus(kind, text) {
  els.syncStatus.textContent = text;
  els.syncStatus.classList.toggle('saving', kind === 'saving');
  els.syncStatus.classList.toggle('error', kind === 'error');
}

function saveState({ sync = true } = {}) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    /* storage full / private mode — ignore */
  }
  if (sync) {
    setSyncStatus('saving', '保存中…');
    clearTimeout(syncTimer);
    syncTimer = setTimeout(pushProgress, 800);
  }
}

async function pushProgress() {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(state.clientId)) return;
  try {
    const res = await fetch(`/api/progress?clientId=${encodeURIComponent(state.clientId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    setSyncStatus('ok', '已保存');
  } catch {
    setSyncStatus('error', '云端同步失败');
  }
}

window.addEventListener('pagehide', () => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {}
});

/* ------------------------------ app variables ------------------------------ */

let dicts = [];
let dictCache = new Map();
let currentDictId = 'ielts';
let mode = 'dict'; // 'dict' | 'wrongbook'
let words = [];
let order = [];
let cursor = 0;
let currentWord = null;
let typed = 0;
let errorAt = -1;
let wordErrored = false;
let wordErrorCount = 0;
let inputLocked = false;
let session = null;
let tickTimer = null;
let currentView = 'practice';
let toastTimer = null;
let modalDismissHandler = null;
let brandPopoverOpen = false;
let brandPausedPractice = false;
let brandPausedCloze = false;
let typingDictId = null;
const examplesCache = new Map();
let currentExamples = null;
let posMap = null;
let errorResetTimer = null;
let imeHintTimer = null;
let clozeImeHintTimer = null;

// cloze (fill-in-the-blank) mode
let clozeCache = new Map();
let clozeLoadedId = null;
let clozeQuestions = null;
let clozeOrder = [];
let clozeCursor = 0;
let clozeCurrent = null;
let clozeSession = null;
let clozePhase = 'idle'; // idle | active | correct | revealed | transition | finished
let clozeHintPrefix = 0;
let clozeHintSuffix = 0;
let clozeTyped = 0;
let clozeErrorAt = -1;
let clozeWrongChar = '';
let clozeLocked = false;
let clozeWordErrored = false;
let clozeErrorTimer = null;
let clozeTimer = null;
let clozeNextTimer = null;

/* ---------------------------------- audio ---------------------------------- */

let voices = [];
let audioCtx = null;

function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = speechSynthesis.getVoices() || [];
}

// macOS ships novelty voices (Albert, Bubbles, Zarvox, …) alongside real ones.
// They are listed first in Chrome and sound garbled, so always skip them.
const NOVELTY_VOICE_RE = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|fred|kathy)\b/i;

// Natural / standard voices in order of preference per accent.
const VOICE_PREFERENCES = {
  'en-US': [
    'Samantha',
    'Alex',
    'Ava',
    'Allison',
    'Susan',
    'Tom',
    'Google US English',
    'Microsoft Aria Online (Natural) - English (United States)',
    'Microsoft Guy Online (Natural) - English (United States)',
    'Microsoft Zira - English (United States)',
    'Microsoft David - English (United States)',
  ],
  'en-GB': [
    'Daniel',
    'Serena',
    'Kate',
    'Oliver',
    'Google UK English Female',
    'Google UK English Male',
    'Microsoft Sonia Online (Natural) - English (United Kingdom)',
    'Microsoft Ryan Online (Natural) - English (United Kingdom)',
    'Microsoft Libby Online (Natural) - English (United Kingdom)',
    'Microsoft Hazel - English (United Kingdom)',
  ],
};

function pickVoice(lang) {
  const norm = (v) => (v.lang || '').replace('_', '-');
  const usable = voices.filter((v) => !NOVELTY_VOICE_RE.test(v.name || ''));
  const exact = usable.filter((v) => norm(v).toLowerCase() === lang.toLowerCase());
  const pool = exact.length ? exact : usable.filter((v) => norm(v).toLowerCase().startsWith('en'));
  if (!pool.length) return null;
  const prefs = VOICE_PREFERENCES[lang] || [];
  for (const name of prefs) {
    const hit =
      pool.find((v) => v.name === name) ||
      pool.find((v) => (v.name || '').toLowerCase().startsWith(name.toLowerCase()));
    if (hit) return hit;
  }
  return pool.find((v) => v.default) || pool[0];
}

let activeAudio = null;
let activeAudioUrl = null;
let speechRequestId = 0;

function stopActiveAudio() {
  speechRequestId++;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.removeAttribute('src');
      activeAudio.load();
    } catch {}
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if ('speechSynthesis' in window) {
    try {
      speechSynthesis.cancel();
      if (speechSynthesis.paused) speechSynthesis.resume();
    } catch {}
  }
}

function speakBrowser(text, accent = state.settings.accent) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    if (speechSynthesis.paused) speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance(text);
    const lang = accent === 'uk' ? 'en-GB' : 'en-US';
    u.lang = lang;
    u.rate = 0.9;
    if (!voices.length) loadVoices();
    const voice = pickVoice(lang);
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch {
    /* speech not available */
  }
}

async function speak(text, accent = state.settings.accent) {
  if (!text) return;
  const normalized = String(text).trim().replace(/\s+/g, ' ');
  if (!normalized) return;
  const usedAccent = accent === 'uk' ? 'uk' : 'us';
  stopActiveAudio();
  if (typeof window.R2R_NATIVE_SPEAK === 'function') {
    try {
      if (window.R2R_NATIVE_SPEAK(normalized, usedAccent)) return;
    } catch {}
  }
  const requestId = speechRequestId;
  let fellBack = false;
  const fallback = () => {
    if (fellBack || requestId !== speechRequestId) return;
    fellBack = true;
    speakBrowser(normalized, usedAccent);
  };
  try {
    const res = await fetch(`/api/tts?text=${encodeURIComponent(normalized)}&accent=${usedAccent}&v=2`);
    if (!res.ok) throw new Error(`TTS ${res.status}`);
    const blob = await res.blob();
    if (requestId !== speechRequestId) return;
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    activeAudio = audio;
    activeAudioUrl = url;
    const cleanup = () => {
      if (activeAudioUrl === url) {
        URL.revokeObjectURL(url);
        activeAudioUrl = null;
      }
      if (activeAudio === audio) activeAudio = null;
    };
    audio.addEventListener('ended', cleanup, { once: true });
    audio.addEventListener(
      'error',
      () => {
        cleanup();
        fallback();
      },
      { once: true }
    );
    try {
      await audio.play();
    } catch {
      cleanup();
      fallback();
    }
  } catch {
    fallback();
  }
}

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

// Sound effects (key click / wrong beep / word-complete chime) sampled from
// Qwerty Learner (RealKai42/qwerty-learner, GPL-3.0).
const SOUND_FILES = {
  key: '/sounds/key-sound/Default.wav',
  wrong: '/sounds/beep.wav',
  correct: '/sounds/correct.wav',
};
const soundBuffers = {};
const soundLoading = {};

function ensureSoundBuffers() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  for (const [name, url] of Object.entries(SOUND_FILES)) {
    if (soundBuffers[name] || soundLoading[name]) continue;
    soundLoading[name] = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((audio) => {
        soundBuffers[name] = audio;
      })
      .catch(() => {})
      .finally(() => {
        soundLoading[name] = null;
      });
  }
}

function playSample(name, volume = 1) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  if (!soundBuffers[name]) ensureSoundBuffers();
  const buffer = soundBuffers[name];
  if (!buffer) return;
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    source.start(0);
  } catch {
    /* ignore */
  }
}

const playKeySound = () => playSample('key', 0.85);
const playErrorSound = () => playSample('wrong', 0.8);
const playCorrectSound = () => playSample('correct', 0.8);

/* -------------------------------- daily stats ------------------------------ */

function getDaily(date = new Date()) {
  const key = todayKey(date);
  if (!state.stats.daily[key]) {
    state.stats.daily[key] = { words: 0, timeMs: 0, keys: 0, errors: 0 };
  }
  return state.stats.daily[key];
}

function updateDailyMini() {
  const entry = typeof currentDictId === 'string' ? getTodayPlan(currentDictId) : null;
  const label = els.dailyMiniCount.previousElementSibling;
  if (entry && entry.words.length) {
    const len = entry.words.length;
    const wordDone = countPlanDone(entry, 'word');
    const clozeDone = countPlanDone(entry, 'cloze');
    if (label) label.textContent = '跟打 / 填空';
    els.dailyMiniCount.textContent = `${wordDone}/${len} · ${clozeDone}/${len}`;
    els.dailyMiniCount.title = `跟打 ${wordDone}/${len}，填空 ${clozeDone}/${len}`;
    return;
  }
  const d = getDaily();
  const goal = state.plan?.dailyGoal || DAILY_GOAL;
  if (label) label.textContent = '今日已练';
  els.dailyMiniCount.title = '';
  els.dailyMiniCount.textContent = `${d.words || 0} 词${d.words >= goal ? ' ✓' : ` / ${goal}`}`;
}

/* ---------------------------------- plan ----------------------------------- */

function getTodayPlan(dictId = currentDictId) {
  if (!dictId || !state.plan || !state.plan.plans) return null;
  const entry = state.plan.plans[dictId];
  if (!entry || entry.date !== todayKey() || !Array.isArray(entry.words) || !entry.words.length) return null;
  return entry;
}

function isPlanModeDict(dictId = currentDictId) {
  return !!getTodayPlan(dictId);
}

function countPlanDone(entry, kind) {
  if (!entry || !Array.isArray(entry.words)) return 0;
  const done = new Set((kind === 'word' ? entry.wordDone : entry.clozeDone).map((w) => w.toLowerCase()));
  return entry.words.filter((w) => done.has(w.toLowerCase())).length;
}

function markPlanDone(dictId, kind, wordName) {
  if (!dictId || !wordName) return false;
  const entry = getTodayPlan(dictId);
  if (!entry) return false;
  const key = wordName.toLowerCase();
  if (!entry.words.some((w) => w.toLowerCase() === key)) return false;
  const arr = kind === 'word' ? entry.wordDone : entry.clozeDone;
  if (arr.some((w) => w.toLowerCase() === key)) return false;
  const len = entry.words.length;
  const wasComplete = countPlanDone(entry, 'word') >= len && countPlanDone(entry, 'cloze') >= len;
  arr.push(wordName);
  saveState();
  const nowComplete = countPlanDone(entry, 'word') >= len && countPlanDone(entry, 'cloze') >= len;
  if (!wasComplete && nowComplete) {
    toast('今日计划已完成');
    setTimeout(() => fireConfetti({ strong: true }), 120);
  }
  return true;
}

function invalidatePlanSessions(dictId = null) {
  if (!dictId || typingDictId === dictId) typingDictId = null;
  if (!dictId || clozeLoadedId === dictId) {
    clearClozeNextTimer();
    clearTimeout(clozeErrorTimer);
    clozeErrorTimer = null;
    pauseClozeTimer();
    clozeLoadedId = null;
    clozeQuestions = null;
    clozeOrder = [];
    clozeCurrent = null;
    clozePhase = 'idle';
  }
}

const prewarmRequested = new Set();

async function prewarmPlanAudio(dictId, entry) {
  if (!dictId || !entry || !Array.isArray(entry.words) || !entry.words.length) return;
  const accent = state.settings.accent === 'uk' ? 'uk' : 'us';
  const key = `${accent}|${dictId}|${entry.date}|${entry.start}|${entry.words.join(',')}`;
  if (prewarmRequested.has(key)) return;
  prewarmRequested.add(key);
  const texts = new Set(entry.words);
  try {
    const ex = await fetchExamples(dictId);
    for (const w of entry.words) {
      const e = ex && ex[w];
      if (e && e.en) texts.add(String(e.en).trim().replace(/\s+/g, ' '));
    }
  } catch {}
  try {
    const list = await fetchCloze(dictId);
    const inPlan = new Set(entry.words.map((w) => String(w).toLowerCase()));
    for (const q of list || []) {
      if (q && q.en && inPlan.has(String(q.word || '').toLowerCase())) {
        texts.add(String(q.en).trim().replace(/\s+/g, ' '));
      }
    }
  } catch {}
  try {
    await fetch('/api/tts/prewarm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: [...texts].slice(0, 200), accent }),
    });
  } catch {}
}

async function ensureTodayPlan(dictId, { wordsData = null, reset = false, newStart = null } = {}) {
  if (!dictId || !state.plan) return null;
  let dictWords = wordsData;
  if (!dictWords) {
    try {
      dictWords = await fetchDict(dictId);
    } catch {
      return null;
    }
  }
  if (!dictWords || !dictWords.length) return null;
  if (dictId === 'it') {
    try {
      const clozeList = await fetchCloze('it');
      const covered = new Set(clozeList.map((q) => q.word.toLowerCase()));
      const supported = dictWords.filter((w) => covered.has(w.name.toLowerCase()));
      if (supported.length) dictWords = supported;
    } catch {
      /* fall back to full dictionary */
    }
  }
  const total = dictWords.length;
  const goal = clampPlanGoal(state.plan.dailyGoal);
  const count = Math.min(goal, total);
  const today = todayKey();
  let entry = state.plan.plans[dictId];
  const buildWords = (start) => {
    const wordsList = [];
    for (let i = 0; i < count; i++) wordsList.push(dictWords[(start + i) % total].name);
    return wordsList;
  };
  let changed = false;
  if (!entry) {
    const base = Number.isInteger(state.positions[dictId]) ? state.positions[dictId] : 0;
    const start = ((base % total) + total) % total;
    entry = { date: today, start, words: buildWords(start), wordDone: [], clozeDone: [] };
    state.plan.plans[dictId] = entry;
    changed = true;
  } else if (reset || entry.date !== today) {
    const base =
      newStart !== null && newStart !== undefined
        ? newStart
        : entry.date !== today && Array.isArray(entry.words) && entry.words.length
          ? (Number(entry.start) || 0) + entry.words.length
          : Number(entry.start) || 0;
    const start = ((base % total) + total) % total;
    entry = { date: today, start, words: buildWords(start), wordDone: [], clozeDone: [] };
    state.plan.plans[dictId] = entry;
    changed = true;
  } else if (entry.words.length !== count) {
    const start = ((Number(entry.start) || 0) % total + total) % total;
    entry = { date: today, start, words: buildWords(start), wordDone: [], clozeDone: [] };
    state.plan.plans[dictId] = entry;
    changed = true;
  }
  if (!state.plan.plans[dictId]) state.plan.plans[dictId] = entry;
  state.plan.dictId = dictId;
  if (changed) {
    invalidatePlanSessions(dictId);
    saveState();
  }
  updateDailyMini();
  void prewarmPlanAudio(dictId, state.plan.plans[dictId]);
  return entry;
}

async function renderPlanView() {
  if (!dicts.length) return;
  const dictId = dicts.some((d) => d.id === currentDictId) ? currentDictId : dicts[0].id;
  const meta = dicts.find((d) => d.id === dictId);
  els.planGoalInput.value = String(state.plan.dailyGoal);
  els.planGoalOptions.querySelectorAll('.plan-chip').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.goal) === state.plan.dailyGoal);
  });
  let wordsData;
  try {
    wordsData = await fetchDict(dictId);
  } catch {
    toast('词库加载失败，请检查服务是否运行');
    return;
  }
  if (currentView !== 'plan' || currentDictId !== dictId) return;
  const entry = await ensureTodayPlan(dictId, { wordsData });
  if (!entry || currentView !== 'plan' || currentDictId !== dictId) return;
  const total = entry.words.length;
  const wordDone = countPlanDone(entry, 'word');
  const clozeDone = countPlanDone(entry, 'cloze');
  els.planMeta.textContent = `${planDateLabel()} · ${meta.name} · ${total} 词`;
  els.planProgress.innerHTML = `
    <div class="plan-progress-row">
      <div class="plan-progress-info">
        <span class="plan-progress-label">跟打</span>
        <strong class="plan-progress-value">${wordDone}<small>/${total}</small></strong>
      </div>
      <div class="plan-bar"><div style="width:${total ? (wordDone / total) * 100 : 0}%"></div></div>
      <button class="btn" type="button" data-plan-go="practice">去跟打</button>
    </div>
    <div class="plan-progress-row">
      <div class="plan-progress-info">
        <span class="plan-progress-label">填空</span>
        <strong class="plan-progress-value">${clozeDone}<small>/${total}</small></strong>
      </div>
      <div class="plan-bar"><div style="width:${total ? (clozeDone / total) * 100 : 0}%"></div></div>
      <button class="btn" type="button" data-plan-go="cloze">去填空</button>
    </div>`;
  const doneAll = wordDone >= total && clozeDone >= total;
  els.planStatus.className = `plan-status${doneAll ? ' done' : ''}`;
  els.planStatus.textContent = doneAll
    ? '今日计划已完成'
    : `待完成 · 跟打 ${Math.max(0, total - wordDone)} · 填空 ${Math.max(0, total - clozeDone)}`;
  els.planWordsMeta.textContent = `${total} 词 · ${planDateLabel()} · ${meta.name}`;
  const wordSet = new Set(entry.wordDone.map((w) => w.toLowerCase()));
  const clozeSet = new Set(entry.clozeDone.map((w) => w.toLowerCase()));
  els.planWordsList.innerHTML = entry.words
    .map((word, i) => {
      const wd = wordSet.has(word.toLowerCase());
      const cd = clozeSet.has(word.toLowerCase());
      return `<div class="plan-word-row">
        <span class="plan-word-index">${String(i + 1).padStart(total >= 100 ? 3 : 2, '0')}</span>
        <span class="plan-word-name" title="${esc(word)}">${esc(word)}</span>
        <span class="plan-pill${wd ? ' done' : ''}" title="${wd ? '已完成跟打' : '待跟打'}">${wd ? '跟打 ✓' : '跟打'}</span>
        <span class="plan-pill${cd ? ' done' : ''}" title="${cd ? '已完成填空' : '待填空'}">${cd ? '填空 ✓' : '填空'}</span>
      </div>`;
    })
    .join('');
}

function planDateLabel() {
  const d = new Date();
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

async function selectPlanDict(id) {
  const meta = dicts.find((d) => d.id === id);
  if (!meta) return;
  currentDictId = id;
  state.currentDictId = id;
  state.plan.dictId = id;
  mode = 'dict';
  invalidatePlanSessions();
  saveState();
  renderDictList();
  closeSidebar();
  await ensureTodayPlan(id);
  if (currentView !== 'plan' || currentDictId !== id) return;
  await renderPlanView();
}

async function setPlanGoal(value) {
  const goal = Math.trunc(Number(value));
  if (!Number.isFinite(goal) || goal < PLAN_MIN_GOAL || goal > PLAN_MAX_GOAL) {
    toast(`请输入 ${PLAN_MIN_GOAL}–${PLAN_MAX_GOAL} 之间的数字`);
    return;
  }
  if (state.plan.dailyGoal === goal) {
    renderPlanView();
    return;
  }
  state.plan.dailyGoal = goal;
  let wordsData;
  try {
    wordsData = await fetchDict(currentDictId);
  } catch {
    toast('词库加载失败，请检查服务是否运行');
    return;
  }
  await ensureTodayPlan(currentDictId, { wordsData, reset: true });
  saveState();
  updateDailyMini();
  await renderPlanView();
  toast(`每日计划已设为 ${goal} 词`);
}

async function newPlanBatch() {
  if (!dicts.length) return;
  const entry = getTodayPlan(currentDictId);
  const base = entry ? entry.start + entry.words.length : 0;
  let wordsData;
  try {
    wordsData = await fetchDict(currentDictId);
  } catch {
    toast('词库加载失败，请检查服务是否运行');
    return;
  }
  await ensureTodayPlan(currentDictId, { wordsData, reset: true, newStart: base });
  invalidatePlanSessions();
  saveState();
  updateDailyMini();
  await renderPlanView();
  toast('已换一组今日单词');
}

function updatePracticeDesc() {
  if (mode !== 'dict') return;
  const meta = dicts.find((d) => d.id === currentDictId);
  const entry = getTodayPlan(currentDictId);
  if (meta && entry) {
    els.dictDesc.textContent = `今日计划 · 共用 ${entry.words.length} 词`;
  } else if (meta) {
    els.dictDesc.textContent = meta.description;
  }
}

/* --------------------------------- sidebar --------------------------------- */

function openSidebar() {
  closeBrandPopover();
  els.sidebar.classList.add('open');
  if (els.menuBtn) els.menuBtn.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
  closeBrandPopover();
  els.sidebar.classList.remove('open');
  if (els.menuBtn) els.menuBtn.setAttribute('aria-expanded', 'false');
}

/* ------------------------------ brand popover ------------------------------ */

function positionBrandPopover() {
  const pop = els.brandPopover;
  const trigger = els.brandTrigger;
  const sidebar = els.sidebar;
  if (!pop || !trigger || !sidebar) return;
  const sr = sidebar.getBoundingClientRect();
  const isOpen = sidebar.classList.contains('open');
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let width;
  let left;
  let top;
  if (isOpen) {
    width = Math.min(248, Math.max(200, sr.width - 24));
    left = Math.max(8, sr.left + 12);
    top = sr.top + 60;
  } else {
    width = 292;
    left = sr.right + 8;
    top = 10;
    if (left + width > vw - 8) {
      left = Math.max(8, vw - width - 8);
      top = sr.bottom + 8;
    }
  }
  pop.style.width = `${width}px`;
  pop.style.left = `${Math.max(8, left)}px`;
  pop.style.top = `${Math.max(8, Math.min(top, vh - 236))}px`;
}

function openBrandPopover({ focus = true } = {}) {
  if (!els.brandPopover || !els.brandTrigger || brandPopoverOpen) return;
  brandPopoverOpen = true;
  positionBrandPopover();
  els.brandPopover.classList.remove('hidden');
  els.brandTrigger.setAttribute('aria-expanded', 'true');
  if (currentView === 'practice' && session && session.activeSince) {
    pauseTimer();
    brandPausedPractice = true;
  } else if (currentView === 'cloze' && clozePhase === 'active') {
    pauseClozeTimer();
    brandPausedCloze = true;
  }
  if (focus) {
    const first = els.brandPopover.querySelector('.brand-pop-item');
    if (first) first.focus({ preventScroll: true });
  }
}

function closeBrandPopover({ restoreFocus = false } = {}) {
  if (!brandPopoverOpen) return;
  brandPopoverOpen = false;
  if (els.brandPopover) els.brandPopover.classList.add('hidden');
  if (els.brandTrigger) els.brandTrigger.setAttribute('aria-expanded', 'false');
  if (brandPausedPractice) {
    brandPausedPractice = false;
    resumeTimer();
  }
  if (brandPausedCloze) {
    brandPausedCloze = false;
    if (clozePhase === 'active') resumeClozeTimer();
  }
  if (restoreFocus && els.brandTrigger) els.brandTrigger.focus({ preventScroll: true });
}

function renderDictList() {
  const q = els.dictSearch.value.trim().toLowerCase();
  const filtered = dicts.filter((d) =>
    !q || [d.name, d.fullName, d.description, d.category].join(' ').toLowerCase().includes(q)
  );
  els.dictCount.textContent = `${dicts.length} 个词库`;
  let html = '';
  let lastCat = null;
  for (const d of filtered) {
    if (d.category !== lastCat) {
      html += `<div class="dict-group-label">${esc(d.category)}</div>`;
      lastCat = d.category;
    }
    const active = currentView === 'cloze'
      ? d.id === clozeLoadedId
      : currentView === 'plan'
        ? d.id === currentDictId
        : (mode === 'dict' && d.id === currentDictId);
    html += `<button class="dict-item${active ? ' active' : ''}" data-id="${esc(d.id)}" title="${esc(d.description)}">
      <span class="dict-item-name">${esc(d.name)}</span>
      <span class="dict-item-count">${d.count}</span>
    </button>`;
  }
  if (!filtered.length) html = '<div class="dict-empty">没有找到匹配的词库</div>';
  els.dictList.innerHTML = html;
}

/* --------------------------------- keyboard -------------------------------- */

const keyMap = new Map();

function buildKeyboard() {
  const rows = [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  ];
  const homeKeys = new Set(['f', 'j']);
  const frag = document.createDocumentFragment();
  rows.forEach((row, ri) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'keyboard-row';
    if (ri === 1) rowEl.style.paddingLeft = '18px';
    if (ri === 2) rowEl.style.paddingLeft = '44px';
    for (const ch of row) {
      const key = document.createElement('div');
      key.className = 'key' + (homeKeys.has(ch) ? ' home' : '');
      key.dataset.key = ch;
      key.textContent = ch;
      keyMap.set(ch, key);
      rowEl.appendChild(key);
    }
    frag.appendChild(rowEl);
  });
  const bottom = document.createElement('div');
  bottom.className = 'keyboard-row';
  const space = document.createElement('div');
  space.className = 'key wide';
  space.dataset.key = ' ';
  space.textContent = 'space';
  keyMap.set(' ', space);
  bottom.appendChild(space);
  frag.appendChild(bottom);
  els.keyboard.replaceChildren(frag);
}

function updateKeyboardHighlight() {
  for (const el of keyMap.values()) el.classList.remove('highlight');
  if (!currentWord || !session || session.finished) return;
  const ch = currentWord.name[typed];
  if (!ch) return;
  const key = ch === ' ' ? ' ' : ch.toLowerCase();
  const el = keyMap.get(key);
  if (el) el.classList.add('highlight');
}

function pulseKey(ch) {
  const key = ch === ' ' ? ' ' : ch.toLowerCase();
  const el = keyMap.get(key);
  if (!el) return;
  el.classList.add('pressed');
  setTimeout(() => el.classList.remove('pressed'), 110);
}

/* ---------------------------------- words ---------------------------------- */

function newSession(kind) {
  return {
    kind,
    started: false,
    activeSince: null,
    elapsedMs: 0,
    keys: 0,
    errors: 0,
    correctChars: 0,
    wordsDone: 0,
    wrongWords: [],
    wordLog: [],
    finished: false,
  };
}

function sessionElapsed() {
  if (!session) return 0;
  return session.elapsedMs + (session.activeSince ? Date.now() - session.activeSince : 0);
}

function startTimer() {
  stopTimer();
  tickTimer = setInterval(() => {
    if (currentView === 'practice' && session && session.activeSince) updateStatsDisplays();
  }, 200);
}

function stopTimer() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

function pauseTimer() {
  if (session && session.activeSince) {
    session.elapsedMs += Date.now() - session.activeSince;
    session.activeSince = null;
  }
}

function resumeTimer() {
  if (session && session.started && !session.finished && !session.activeSince) {
    session.activeSince = Date.now();
    startTimer();
  }
}

async function fetchDict(id) {
  if (dictCache.has(id)) return dictCache.get(id);
  const res = await fetch(`/api/dicts/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('加载词库失败');
  const data = await res.json();
  dictCache.set(id, data);
  return data;
}

async function selectDict(id, { silent = false } = {}) {
  const meta = dicts.find((d) => d.id === id);
  if (!meta) return;
  currentDictId = id;
  state.currentDictId = id;
  mode = 'dict';
  saveState();
  renderDictList();

  els.dictTitle.textContent = meta.name;
  els.dictDesc.textContent = meta.description;
  els.stageHint.textContent = '正在加载词库…';
  els.stageHint.classList.remove('hidden');

  try {
    words = await fetchDict(id);
  } catch {
    toast('词库加载失败，请检查服务是否运行');
    return;
  }
  if (currentDictId !== id) return;
  await ensureTodayPlan(id, { wordsData: words });
  if (currentDictId !== id) return;
  typingDictId = id;
  state.plan.dictId = id;
  updateDailyMini();
  currentExamples = examplesCache.get(id) || null;
  startDictSession();
  loadExamplesFor(id);
  if (currentView === 'practice') focusPracticeStage();
  if (!silent) toast(`已切换到 ${meta.name} · ${meta.count} 词`);
  closeSidebar();
}

function startDictSession() {
  if (!words.length) return;
  stopTimer();
  mode = 'dict';
  const planEntry = getTodayPlan(currentDictId);
  if (planEntry && planEntry.words.length) {
    const byName = new Map(words.map((w, i) => [w.name.toLowerCase(), i]));
    const indices = [];
    for (const name of planEntry.words) {
      const idx = byName.get(name.toLowerCase());
      if (idx !== undefined) indices.push(idx);
    }
    order = indices.length ? indices : words.map((_, i) => i);
    if (state.settings.shuffle) shuffleArray(order);
    const done = new Set(planEntry.wordDone.map((w) => w.toLowerCase()));
    const firstPending = order.findIndex((idx) => !done.has(words[idx].name.toLowerCase()));
    cursor = firstPending >= 0 ? firstPending : 0;
  } else {
    order = words.map((_, i) => i);
    if (state.settings.shuffle) shuffleArray(order);
    let pos = Number.isInteger(state.positions[currentDictId]) ? state.positions[currentDictId] : 0;
    if (pos < 0 || pos >= order.length) pos = 0;
    cursor = pos;
  }
  session = newSession('dict');
  inputLocked = false;
  beginWord();
  updatePracticeDesc();
  updateAllStats();
}

function startWrongBookReview(names = null) {
  let entries = state.wrongBook.slice().sort(compareWrongEntries);
  if (names && names.length) {
    const set = new Set(names.map((n) => n.toLowerCase()));
    const subset = entries.filter((e) => set.has(e.name.toLowerCase()));
    if (subset.length) entries = subset;
  }
  if (!entries.length) {
    toast('错词本还是空的，先去练习吧');
    return;
  }
  stopTimer();
  mode = 'wrongbook';
  typingDictId = null;
  currentExamples = null;
  words = entries.map((w) => ({
    name: w.name,
    trans: w.trans || [],
    usphone: w.usphone || '',
    ukphone: w.ukphone || '',
    dictId: w.dictId || '',
    dictName: w.dictName || '',
  }));
  order = words.map((_, i) => i);
  cursor = 0;
  session = newSession('wrongbook');
  inputLocked = false;
  els.dictTitle.textContent = '错词复习';
  els.dictDesc.textContent = `共 ${words.length} 个错词 · 按优先级从高到低复习 · 答对降低优先级，归零后移出`;
  renderDictList();
  showView('practice');
  beginWord();
  updateAllStats();
}

function beginWord() {
  if (!order.length) return;
  clearTimeout(errorResetTimer);
  errorResetTimer = null;
  currentWord = words[order[cursor]];
  typed = 0;
  errorAt = -1;
  wordErrored = false;
  wordErrorCount = 0;
  hideTypingImeHint();
  if (els.spaceHint) els.spaceHint.hidden = !currentWord.name.includes(' ');
  let hint = '';
  if (TOUCH_MODE) hint = '轻点输入区域，使用手机键盘输入';
  else if (state.settings.dictation) hint = '根据释义和发音拼写单词';
  els.stageHint.textContent = hint;
  els.stageHint.classList.toggle('hidden', !hint || !!(session && session.started));
  currentExamples = mode === 'dict' ? examplesCache.get(currentDictId) || null : null;
  renderWord();
  renderPhonetic();
  renderWordTypes();
  renderTrans();
  renderWordExample();
  updateKeyboardHighlight();
  updateStatsDisplays();
  if (TOUCH_MODE && currentView === 'practice') focusPracticeStage();
  if (state.settings.autoSpeak || state.settings.dictation) speak(currentWord.name);
}

function focusPracticeStage() {
  if (TOUCH_MODE && els.touchInput) {
    // When the on-screen virtual keyboard is expanded, keep the OS keyboard closed
    // so it doesn't cover the clickable keyboard.
    if (!state.settings.showKeyboard) {
      try {
        els.touchInput.focus({ preventScroll: true });
      } catch {
        els.touchInput.focus();
      }
      return;
    }
  }
  els.stage.focus({ preventScroll: true });
}

function renderWord() {
  if (!currentWord) return;
  const word = currentWord.name;
  const dictation = state.settings.dictation === true;
  const frag = document.createDocumentFragment();
  // Qwerty Learner style: keep each word (with its trailing space) in one
  // wrapping unit, so line breaks happen between words unless a single word
  // is wider than the stage. Desktop shows ␣ for spaces; touch devices show
  // an invisible non-breaking space like Qwerty's phone view.
  const parts = word.match(/[^ ]* ?/g)?.filter(Boolean) ?? [word];
  let index = 0;
  for (const part of parts) {
    const partSpan = document.createElement('span');
    partSpan.className = 'word-part';
    for (const ch of part) {
      const i = index++;
      const span = document.createElement('span');
      span.className = 'char';
      if (ch === ' ') span.classList.add('space');
      if (i < typed) {
        span.classList.add('done');
      } else if (i === typed) {
        span.classList.add(errorAt === typed ? 'error' : 'active');
      } else {
        span.classList.add('pending');
      }
      if (ch === ' ') {
        span.textContent = TOUCH_MODE ? '\u00A0' : '␣';
        span.setAttribute('aria-label', '空格');
      } else {
        span.textContent = dictation && i >= typed ? '_' : ch;
      }
      partSpan.appendChild(span);
    }
    frag.appendChild(partSpan);
  }
  els.wordDisplay.replaceChildren(frag);
}

function renderPhonetic() {
  const w = currentWord;
  const phones = [];
  if (w.usphone) phones.push({ accent: 'us', tag: '美', text: formatPhone(w.usphone) });
  if (w.ukphone && w.ukphone !== w.usphone) phones.push({ accent: 'uk', tag: '英', text: formatPhone(w.ukphone) });
  else if (w.ukphone) phones.push({ accent: 'uk', tag: '英', text: formatPhone(w.ukphone) });
  // show preferred accent first
  phones.sort((a, b) => (a.accent === state.settings.accent ? -1 : 0) - (b.accent === state.settings.accent ? -1 : 0));
  if (!phones.length) {
    els.phoneticRow.replaceChildren();
    return;
  }
  els.phoneticRow.innerHTML = phones
    .map(
      (p) =>
        `<button class="phonetic-btn" data-accent="${p.accent}" title="点击朗读${p.tag}音">` +
        `<span class="tag">${p.tag}</span>${esc(p.text)}</button>`
    )
    .join('');
}

function renderTrans() {
  const frag = document.createDocumentFragment();
  for (const line of currentWord.trans || []) {
    const div = document.createElement('div');
    div.textContent = cleanMeaning(line);
    frag.appendChild(div);
  }
  els.transDisplay.replaceChildren(frag);
}

const POS_INFO = {
  n: { label: 'n.', name: '名词', kind: '实词', desc: '人、事、物或抽象概念，分可数/不可数、专有/普通（book, water, Beijing）' },
  v: { label: 'v.', name: '动词', kind: '实词', desc: '动作或状态：实义动词（及物/不及物）、系动词、助动词、情态动词（run, be, do, can）' },
  adj: { label: 'adj.', name: '形容词', kind: '实词', desc: '修饰名词或代词，说明特征/状态（good, tall, boring）' },
  adv: { label: 'adv.', name: '副词', kind: '实词', desc: '修饰动词、形容词、副词或全句，表方式、程度、时间等（quickly, very, here）' },
  pron: { label: 'pron.', name: '代词', kind: '实词', desc: '替代名词或短语，如人称、物主、指示、疑问代词等（he, mine, this, who）' },
  num: { label: 'num.', name: '数词', kind: '实词', desc: '数量或顺序，分基数词和序数词（one, first）' },
  art: { label: 'art.', name: '冠词', kind: '虚词', desc: '限定名词，分不定冠词和定冠词（a, an, the）' },
  prep: { label: 'prep.', name: '介词', kind: '虚词', desc: '放在名词/代词前表时间、地点、方向、关系（in, on, at, for）' },
  conj: { label: 'conj.', name: '连词', kind: '虚词', desc: '连接词、短语或句子，分并列连词和从属连词（and, but, because）' },
  int: { label: 'int.', name: '感叹词', kind: '虚词', desc: '表达强烈情绪或招呼（wow, oh, ouch）' },
};
const POS_ALIAS = { a: 'adj', ad: 'adv', vt: 'v', vi: 'v', interj: 'int', aux: 'v', modal: 'v', pl: 'n', abbr: '' };
const POS_TOKEN_SRC = 'interj|adj|adv|prep|conj|pron|num|art|aux|modal|abbr|pl|vt|vi|ad|int|n|v|a';
const POS_RE = new RegExp(`(?<![A-Za-z])(${POS_TOKEN_SRC})\\.`, 'gi');
const POS_LEAD_RE = new RegExp(`^\\s*(?:(?:${POS_TOKEN_SRC})\\s*\\.\\s*(?:[&/,，、]?\\s*(?:${POS_TOKEN_SRC})\\s*\\.\\s*)*)+`, 'i');
const POS_PAREN_RE = new RegExp(`\\s*[\\(（]\\s*(?:${POS_TOKEN_SRC})\\s*\\.\\s*[\\)）]`, 'gi');
const POS_INLINE_RE = new RegExp(`(?<![A-Za-z])(?:${POS_TOKEN_SRC})\\.\\s*`, 'gi');

function extractWordTypes(trans, wordName) {
  const out = [];
  const seen = new Set();
  const add = (rawKey) => {
    const key = Object.prototype.hasOwnProperty.call(POS_ALIAS, rawKey) ? POS_ALIAS[rawKey] : rawKey;
    if (!key || !POS_INFO[key] || seen.has(key)) return;
    seen.add(key);
    out.push(key);
  };
  for (const line of trans || []) {
    POS_RE.lastIndex = 0;
    let m;
    while ((m = POS_RE.exec(line))) add(m[1].toLowerCase());
  }
  if (wordName && posMap) {
    const fromDict = posMap[wordName.toLowerCase()] || [];
    for (const t of fromDict) add(String(t).toLowerCase());
  }
  return out;
}

function cleanMeaning(line) {
  let out = line.replace(POS_LEAD_RE, '').replace(POS_PAREN_RE, '');
  out = out.replace(POS_INLINE_RE, '');
  out = out.replace(/\s+/g, ' ').replace(/\s*([，；：、。？！])\s*/g, '$1').trim();
  return out || line.trim();
}

function renderWordTypes() {
  if (!els.wordTypes) return;
  const types = currentWord ? extractWordTypes(currentWord.trans, currentWord.name) : [];
  if (!types.length) {
    els.wordTypes.classList.add('hidden');
    els.wordTypes.replaceChildren();
    return;
  }
  els.wordTypes.replaceChildren(
    ...types.map((t) => {
      const info = POS_INFO[t];
      const span = document.createElement('span');
      span.className = 'word-type' + (info.kind === '虚词' ? ' func' : '');
      span.textContent = `${info.label} ${info.name}`;
      span.title = `${info.kind} · ${info.name} ${info.label}：${info.desc}`;
      return span;
    })
  );
  els.wordTypes.classList.remove('hidden');
}

async function loadPosMap() {
  try {
    const res = await fetch('/api/pos');
    if (!res.ok) return;
    posMap = await res.json();
    if (currentWord) renderWordTypes();
  } catch {
    /* ignore */
  }
}

async function fetchExamples(id) {
  if (examplesCache.has(id)) return examplesCache.get(id);
  const res = await fetch(`/api/examples/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('加载例句失败');
  const data = await res.json();
  examplesCache.set(id, data);
  return data;
}

async function loadExamplesFor(id) {
  let map = examplesCache.get(id);
  if (!map) {
    try {
      map = await fetchExamples(id);
    } catch {
      return;
    }
  }
  if (mode !== 'dict' || currentDictId !== id) return;
  currentExamples = map;
  if (currentWord) renderWordExample();
}

function renderWordExample() {
  if (!els.wordExample) return;
  const q = currentWord && mode === 'dict' && currentExamples ? currentExamples[currentWord.name] : null;
  if (!q || !q.en) {
    els.wordExample.classList.add('hidden');
    return;
  }
  const target = q.form || currentWord.name;
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(escaped, 'i');
  const m = q.en.match(re);
  els.exampleEn.replaceChildren();
  if (m && m.index !== undefined) {
    const idx = m.index;
    els.exampleEn.append(document.createTextNode(q.en.slice(0, idx)));
    if (state.settings.dictation) {
      const blank = document.createElement('span');
      blank.className = 'example-blank';
      blank.textContent = '____';
      els.exampleEn.append(blank, document.createTextNode(q.en.slice(idx + m[0].length)));
    } else {
      const strong = document.createElement('strong');
      strong.textContent = q.en.slice(idx, idx + m[0].length);
      els.exampleEn.append(strong, document.createTextNode(q.en.slice(idx + m[0].length)));
    }
  } else {
    els.exampleEn.textContent = q.en;
  }
  els.exampleZh.textContent = q.zh || '';
  if (q.source === 'AI') {
    els.exampleSource.textContent = '';
    els.exampleSource.hidden = true;
  } else {
    els.exampleSource.hidden = false;
    els.exampleSource.textContent = `例句 · ${q.source || 'Tatoeba'}`;
  }
  els.wordExample.classList.remove('hidden');
}

/* ------------------------------ typing handling ---------------------------- */

function handleChar(key) {
  if (!currentWord || !session || session.finished || inputLocked) return;

  if (!session.started) {
    session.started = true;
    session.activeSince = Date.now();
    startTimer();
    els.stageHint.classList.add('hidden');
  }

  const expected = currentWord.name[typed];
  const daily = getDaily();
  session.keys++;
  daily.keys = (daily.keys || 0) + 1;

  const typedMatches = expected === ' ' ? key === ' ' || key === '·' : key.toLowerCase() === expected.toLowerCase();
  if (typedMatches) {
    session.correctChars++;
    typed++;
    errorAt = -1;
    pulseKey(key);
    if (typed >= currentWord.name.length) {
      completeWord();
      return;
    }
    if (state.settings.errorSound) playKeySound();
    renderWord();
    updateKeyboardHighlight();
  } else {
    session.errors++;
    daily.errors = (daily.errors || 0) + 1;
    errorAt = typed;
    wordErrored = true;
    wordErrorCount++;
    if (state.settings.errorSound) playErrorSound();
    pulseKey(key);
    renderWord();
    // Qwerty Learner style: show the wrong letter in red, shake the word, then restart from the first letter
    els.wordDisplay.classList.remove('shake');
    void els.wordDisplay.offsetWidth;
    els.wordDisplay.classList.add('shake');
    inputLocked = true;
    clearTimeout(errorResetTimer);
    errorResetTimer = setTimeout(() => {
      els.wordDisplay.classList.remove('shake');
      inputLocked = false;
      if (!currentWord || !session || session.finished) return;
      typed = 0;
      errorAt = -1;
      renderWord();
      updateKeyboardHighlight();
      updateStatsDisplays();
    }, 300);
  }
  updateStatsDisplays();
  saveState();
}

function completeWord() {
  session.wordsDone++;
  const daily = getDaily();
  daily.words = (daily.words || 0) + 1;

  const w = currentWord;
  const dictForWord = mode === 'dict' ? currentDictId : w.dictId || '';
  const reviewed = mode === 'wrongbook';
  const exMap = mode === 'dict' ? examplesCache.get(currentDictId) : null;
  const ex = exMap && exMap[w.name] ? exMap[w.name] : null;
  session.wordLog.push({
    name: w.name,
    trans: Array.isArray(w.trans) ? w.trans : [],
    wrongCount: wordErrorCount || (wordErrored ? 1 : 0),
    peeked: false,
    exampleEn: ex && ex.en ? ex.en : '',
    exampleZh: ex && ex.zh ? ex.zh : '',
    exampleForm: (ex && ex.form) || w.name,
  });
  if (wordErrored) {
    session.wrongWords.push(w.name);
    addToWrongBook(w, dictForWord, { reviewed });
  } else {
    handleCorrectWord(w.name, { reviewed });
  }

  if (mode === 'dict') {
    if (isPlanModeDict()) markPlanDone(currentDictId, 'word', w.name);
    else state.positions[currentDictId] = cursor + 1;
  }

  if (state.settings.errorSound) {
    if (wordErrored) playKeySound();
    else playCorrectSound();
  }
  inputLocked = true;
  updateWrongBadge();
  updateDailyMini();
  updatePracticeDesc();
  updateStatsDisplays();
  saveState();

  cursor++;
  setTimeout(() => {
    inputLocked = false;
    if (!session || session.finished) return;
    if (cursor >= order.length) {
      finishSession();
    } else {
      beginWord();
    }
  }, 90);
}

function skipWord() {
  if (!currentWord || !session || session.finished || inputLocked) return;
  inputLocked = true;
  cursor++;
  if (mode === 'dict' && !isPlanModeDict()) state.positions[currentDictId] = cursor;
  saveState();
  setTimeout(() => {
    inputLocked = false;
    if (!session || session.finished) return;
    if (cursor >= order.length) {
      if (session.wordsDone === 0) {
        restartCurrent();
      } else {
        finishSession();
      }
    } else {
      beginWord();
    }
  }, 80);
}

function finishSession() {
  if (!session || session.finished) return;
  pauseTimer();
  session.finished = true;
  stopTimer();
  const elapsedMs = session.elapsedMs;
  const minutes = elapsedMs / 60000;
  const wpm = minutes > 0 ? Math.round(session.correctChars / 5 / minutes) : 0;
  const accuracy = session.keys ? Math.round(((session.keys - session.errors) / session.keys) * 100) : 100;
  const dictName = mode === 'dict' ? dicts.find((d) => d.id === currentDictId)?.name || currentDictId : '错词复习';

  const st = state.stats;
  if (session.wordsDone > 0) {
    st.totalWords += session.wordsDone;
    st.totalTimeMs += elapsedMs;
    st.totalKeys += session.keys;
    st.totalErrors += session.errors;
    if (wpm > st.bestWpm) st.bestWpm = wpm;
    st.sessions.unshift({
      ts: Date.now(),
      dictId: mode === 'dict' ? currentDictId : 'wrongbook',
      dictName,
      words: session.wordsDone,
      wrong: session.wrongWords.length,
      wpm,
      accuracy,
      durationMs: elapsedMs,
    });
    st.sessions = st.sessions.slice(0, 50);
  }
  const daily = getDaily();
  daily.timeMs = (daily.timeMs || 0) + elapsedMs;

  saveState();
  updateDailyMini();
  updateWrongBadge();
  updateKeyboardHighlight();
  updateStatsDisplays();

  if (session.wordsDone === 0) {
    restartCurrent();
    return;
  }

  fireConfetti();
  showSummary({
    kind: mode,
    dictName,
    wpm,
    accuracy,
    durationMs: elapsedMs,
    words: session.wordsDone,
    wrong: session.wrongWords.length,
    wrongWords: session.wrongWords.slice(),
    wordLog: session.wordLog.slice(),
  });
}

function restartCurrent() {
  closeModal();
  if (mode === 'wrongbook') {
    if (state.wrongBook.length) {
      startWrongBookReview();
    } else {
      mode = 'dict';
      selectDict(currentDictId, { silent: true });
      showView('wrongbook');
    }
  } else {
    if (!isPlanModeDict()) state.positions[currentDictId] = 0;
    saveState();
    startDictSession();
  }
}

/* --------------------------------- stats UI -------------------------------- */

function updateStatsDisplays() {
  const elapsedMs = sessionElapsed();
  const keys = session?.keys || 0;
  const errors = session?.errors || 0;
  const correctChars = session?.correctChars || 0;

  const wpm = elapsedMs > 300 ? Math.round(correctChars / 5 / (elapsedMs / 60000)) : 0;
  const accuracy = keys ? Math.round(((keys - errors) / keys) * 100) : 100;
  const len = order.length || 1;
  let pos;
  if (session?.finished) pos = len;
  else pos = Math.min(cursor + 1, len);

  els.statWpm.textContent = String(wpm);
  els.statAccuracy.innerHTML = `${accuracy}<small>%</small>`;
  els.statTime.textContent = formatTime(elapsedMs);
  els.statProgress.innerHTML = `${pos}<small>/${len}</small>`;
  els.progressFill.style.width = `${session?.finished ? 100 : Math.min(100, (cursor / len) * 100)}%`;
}

function updateAllStats() {
  updateStatsDisplays();
}

/* -------------------------------- wrong book ------------------------------- */

function sortWrongBook() {
  state.wrongBook.sort(compareWrongEntries);
}

/**
 * Record a wrong answer.
 * - New word: enters the wrong book at priority Lv.1.
 * - Existing word: wrongCount +1, reviewCount +1 when answered in review mode,
 *   and priority is escalated by 1 level (max Lv.5).
 */
function addToWrongBook(word, dictId, { reviewed = false } = {}) {
  const meta = dicts.find((d) => d.id === dictId);
  const key = word.name.toLowerCase();
  const now = Date.now();
  const existing = state.wrongBook.find((w) => w.name.toLowerCase() === key);
  if (existing) {
    existing.wrongCount = (existing.wrongCount || 1) + 1;
    existing.priority = Math.min(MAX_PRIORITY, (existing.priority || 1) + 1);
    existing.correctStreak = 0;
    existing.lastWrongAt = now;
    if (reviewed) {
      existing.reviewCount = (existing.reviewCount || 0) + 1;
      existing.lastReviewedAt = now;
    }
    if (word.trans && word.trans.length) existing.trans = word.trans;
    if (word.usphone) existing.usphone = word.usphone;
    if (word.ukphone) existing.ukphone = word.ukphone;
    if (dictId) {
      existing.dictId = dictId;
      if (meta) existing.dictName = meta.name;
    }
    sortWrongBook();
    return existing;
  }
  const entry = {
    name: word.name,
    trans: word.trans || [],
    usphone: word.usphone || '',
    ukphone: word.ukphone || '',
    dictId: dictId || '',
    dictName: meta?.name || (mode === 'wrongbook' ? '错词复习' : ''),
    wrongCount: 1,
    reviewCount: reviewed ? 1 : 0,
    correctCount: 0,
    correctStreak: 0,
    priority: 1,
    addedAt: now,
    lastWrongAt: now,
    lastReviewedAt: reviewed ? now : null,
  };
  state.wrongBook.push(entry);
  sortWrongBook();
  return entry;
}

/**
 * Record a correct answer for a word in the wrong book.
 * - Priority drops by 1 level; once it falls to 0 the word is removed (mastered).
 * - reviewCount increments only when answered in wrong-book review mode.
 */
function handleCorrectWord(name, { reviewed = false } = {}) {
  const key = name.toLowerCase();
  const idx = state.wrongBook.findIndex((w) => w.name.toLowerCase() === key);
  if (idx === -1) return { found: false, removed: false };
  const entry = state.wrongBook[idx];
  const now = Date.now();
  entry.correctCount = (entry.correctCount || 0) + 1;
  entry.correctStreak = (entry.correctStreak || 0) + 1;
  if (reviewed) {
    entry.reviewCount = (entry.reviewCount || 0) + 1;
    entry.lastReviewedAt = now;
  }
  entry.priority = (entry.priority || 1) - 1;
  if (entry.priority <= 0) {
    state.wrongBook.splice(idx, 1);
    return { found: true, removed: true };
  }
  sortWrongBook();
  return { found: true, removed: false };
}

function removeFromWrongBook(name) {
  const idx = state.wrongBook.findIndex((w) => w.name.toLowerCase() === name.toLowerCase());
  if (idx !== -1) {
    state.wrongBook.splice(idx, 1);
    return true;
  }
  return false;
}

function updateWrongBadge() {
  const n = state.wrongBook.length;
  els.wrongBadge.textContent = String(n);
  els.wrongBadge.hidden = n === 0;
  els.wrongBadge.title = n ? `错词本：${n} 个错词` : '';
}

function renderWrongBook() {
  if (!state.wrongBook.length) {
    els.wrongList.innerHTML = `<div class="empty-state">
      <strong>错词本为空</strong>
      <span>拼错或看答案的单词会自动收录；再错升优先级，答对降级，归零移出。</span>
    </div>`;
    els.reviewWrongBtn.disabled = true;
    els.clearWrongBtn.disabled = true;
    return;
  }
  els.reviewWrongBtn.disabled = false;
  els.clearWrongBtn.disabled = false;
  const accent = state.settings.accent;
  els.wrongList.innerHTML = state.wrongBook
    .slice()
    .sort(compareWrongEntries)
    .map((w) => {
      const phone = accent === 'uk' ? w.ukphone || w.usphone : w.usphone || w.ukphone;
      const p = clampPriority(w.priority);
      return `<article class="wrong-card">
        <div class="wrong-card-head">
          <div class="wrong-head-left">
            <span class="wrong-word">${esc(w.name)}</span>
            <span class="prio prio-${p}" title="错题优先级：重复答错提升，答对降低，归零后移出错词本">Lv.${p} · ${priorityLabel(p)}</span>
          </div>
          <div class="wrong-actions">
            <button class="mini-btn" data-action="speak" data-name="${esc(w.name)}" title="朗读">♪</button>
            <button class="mini-btn danger" data-action="remove" data-name="${esc(w.name)}" title="移出错词本">✕</button>
          </div>
        </div>
        ${phone ? `<div class="wrong-phonetic">${esc(formatPhone(phone))}</div>` : ''}
        <div class="wrong-trans">${(w.trans || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="wrong-meta">
          <span class="wrong-stats">
            <span class="wrong-count">答错 ${w.wrongCount} 次</span>
            <span class="wrong-reviews">复习 ${w.reviewCount || 0} 次</span>
          </span>
          <span>${esc(w.dictName || '自定义')}</span>
        </div>
      </article>`;
    })
    .join('');
}

/* ---------------------------------- cloze ---------------------------------- */

function dictName(id) {
  return dicts.find((d) => d.id === id)?.name || id;
}

function newClozeSession() {
  return {
    started: false,
    activeSince: null,
    elapsedMs: 0,
    done: 0,
    correct: 0,
    revealed: 0,
    wrongSubmits: 0,
    hintsUsed: 0,
    revealedNames: [],
    wordLog: [],
    finished: false,
  };
}

async function fetchCloze(id) {
  if (clozeCache.has(id)) return clozeCache.get(id);
  const res = await fetch(`/api/sentences/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('加载例句失败');
  const data = await res.json();
  clozeCache.set(id, data);
  return data;
}

function clozeElapsed() {
  if (!clozeSession) return 0;
  return clozeSession.elapsedMs + (clozeSession.activeSince ? Date.now() - clozeSession.activeSince : 0);
}

function startClozeTimer() {
  stopClozeTimer();
  clozeTimer = setInterval(() => {
    if (currentView === 'cloze') updateClozeStats();
  }, 250);
}

function stopClozeTimer() {
  if (clozeTimer) {
    clearInterval(clozeTimer);
    clozeTimer = null;
  }
}

function pauseClozeTimer() {
  if (clozeSession && clozeSession.activeSince) {
    clozeSession.elapsedMs += Date.now() - clozeSession.activeSince;
    clozeSession.activeSince = null;
  }
  stopClozeTimer();
}

function resumeClozeTimer() {
  if (clozeSession && clozeSession.started && !clozeSession.finished && !clozeSession.activeSince) {
    clozeSession.activeSince = Date.now();
    startClozeTimer();
  }
}

function ensureClozeStarted() {
  if (!clozeSession || clozeSession.finished) return;
  if (!clozeSession.started) {
    clozeSession.started = true;
    clozeSession.activeSince = Date.now();
    startClozeTimer();
  }
}

function openClozeView() {
  if (!dicts.length) return;
  if (clozeLoadedId !== currentDictId || !clozeQuestions) {
    selectClozeDict(currentDictId);
    return;
  }
  els.clozeDictTitle.textContent = dictName(currentDictId);
  if (!clozeQuestions.length) {
    updateClozeStats();
    return;
  }
  if (!clozeSession || clozeSession.finished || clozePhase === 'idle' || clozePhase === 'finished') {
    startClozeSession();
  } else {
    if (clozePhase === 'active') {
      resumeClozeTimer();
      focusClozeInput();
    }
    updateClozeStats();
  }
}

async function selectClozeDict(id) {
  const meta = dicts.find((d) => d.id === id);
  if (!meta) return;
  currentDictId = id;
  state.currentDictId = id;
  clozeLoadedId = null;
  clozeQuestions = null;
  clozeOrder = [];
  clozeCurrent = null;
  clozePhase = 'idle';
  clearTimeout(clozeNextTimer);
  clozeNextTimer = null;
  pauseClozeTimer();
  els.clozeDictTitle.textContent = meta.name;
  els.clozeDictDesc.textContent = '正在加载例句…';
  els.clozeEmpty.classList.add('hidden');
  els.clozeCard.classList.remove('hidden');
  renderDictList();
  saveState();

  let data;
  try {
    data = await fetchCloze(id);
  } catch {
    els.clozeDictDesc.textContent = '例句加载失败，请检查服务后重试';
    toast('例句加载失败，请检查服务是否运行');
    return;
  }
  if (currentView !== 'cloze' || currentDictId !== id) return;

  await ensureTodayPlan(id);
  if (currentView !== 'cloze' || currentDictId !== id) return;
  state.plan.dictId = id;
  clozeLoadedId = id;
  clozeQuestions = data;
  updateDailyMini();
  renderDictList();

  if (!data.length) {
    els.clozeCard.classList.add('hidden');
    els.clozeEmpty.classList.remove('hidden');
    clozeSession = newClozeSession();
    clozeOrder = [];
    updateClozeStats();
    return;
  }
  startClozeSession();
  closeSidebar();
}

function startClozeSession() {
  clearTimeout(clozeNextTimer);
  clozeNextTimer = null;
  stopClozeTimer();
  if (!clozeQuestions || !clozeQuestions.length) return;
  const planEntry = getTodayPlan(clozeLoadedId);
  if (planEntry && planEntry.words.length) {
    const byWord = new Map();
    clozeQuestions.forEach((q, i) => {
      const key = q.word.toLowerCase();
      if (!byWord.has(key)) byWord.set(key, i);
    });
    const indices = [];
    const seen = new Set();
    for (const name of planEntry.words) {
      const idx = byWord.get(name.toLowerCase());
      if (idx !== undefined && !seen.has(idx)) {
        indices.push(idx);
        seen.add(idx);
      }
    }
    clozeOrder = indices.length ? indices : clozeQuestions.map((_, i) => i);
    if (state.settings.clozeShuffle) shuffleArray(clozeOrder);
    const done = new Set(planEntry.clozeDone.map((w) => w.toLowerCase()));
    const firstPending = clozeOrder.findIndex((qi) => !done.has(clozeQuestions[qi].word.toLowerCase()));
    clozeCursor = firstPending >= 0 ? firstPending : 0;
  } else {
    clozeOrder = clozeQuestions.map((_, i) => i);
    if (state.settings.clozeShuffle) shuffleArray(clozeOrder);
    let pos = Number.isInteger(state.clozePositions[clozeLoadedId]) ? state.clozePositions[clozeLoadedId] : 0;
    if (pos < 0 || pos >= clozeOrder.length) pos = 0;
    clozeCursor = pos;
  }
  clozeSession = newClozeSession();
  renderClozeQuestion();
  updateClozeStats();
}

function renderClozeQuestion() {
  if (!clozeOrder.length) return;
  clearClozeNextTimer();
  clozeCurrent = clozeQuestions[clozeOrder[clozeCursor]];
  clozePhase = 'active';
  clozeHintPrefix = 0;
  clozeHintSuffix = 0;
  clozeTyped = 0;
  clozeErrorAt = -1;
  clozeWrongChar = '';
  clozeLocked = false;
  clozeWordErrored = false;
  clearTimeout(clozeErrorTimer);
  clozeErrorTimer = null;
  const q = clozeCurrent;
  const ans = q.answer;

  renderClozeZh(q);
  hideClozeImeHint();

  els.clozeAnswerInfo.classList.add('hidden');
  els.clozeAnswerInfo.replaceChildren();

  els.clozeInput.value = '';
  els.clozeHint.disabled = false;
  els.clozeReveal.disabled = false;
  els.clozeSkip.classList.remove('hidden');
  els.clozeSkip.disabled = false;
  els.clozePlay.disabled = false;
  els.clozeNext.classList.add('hidden');

  renderClozeSentence();
  if (currentView === 'cloze' && clozeSession && clozeSession.started && !clozeSession.finished) {
    resumeClozeTimer();
  }
  if (currentView === 'cloze') focusClozeInput();
  if (currentView === 'cloze' && state.settings.clozeAutoSpeak && q.en) speak(q.en);
}

function clearClozeNextTimer() {
  clearTimeout(clozeNextTimer);
  clozeNextTimer = null;
}

function renderClozeSentence() {
  const q = clozeCurrent;
  const frag = document.createDocumentFragment();
  const before = document.createElement('span');
  before.className = 'cloze-text';
  before.textContent = q.before;
  const blankWrap = document.createElement('span');
  blankWrap.className = 'cloze-blank-wrap';
  const blank = document.createElement('span');
  blank.className = 'cloze-blank';
  blank.id = 'clozeBlank';
  const count = document.createElement('span');
  count.className = 'cloze-count';
  count.id = 'clozeCount';
  count.setAttribute('aria-hidden', 'true');
  blankWrap.append(blank, count);
  const after = document.createElement('span');
  after.className = 'cloze-text';
  after.textContent = q.after;
  frag.append(before, blankWrap, after);
  els.clozeSentence.replaceChildren(frag);
  renderClozeBlank();
}

function renderClozeZh(q) {
  const zh = q.zh || '';
  els.clozeZh.replaceChildren();
  const hl = Array.isArray(q.zh_hl) && q.zh_hl.length === 2 ? q.zh_hl : null;
  if (hl && hl[0] >= 0 && hl[1] > hl[0] && hl[1] <= zh.length) {
    els.clozeZh.append(document.createTextNode(zh.slice(0, hl[0])));
    const mark = document.createElement('mark');
    mark.className = 'cloze-zh-hl';
    mark.textContent = zh.slice(hl[0], hl[1]);
    els.clozeZh.append(mark, document.createTextNode(zh.slice(hl[1])));
  } else {
    els.clozeZh.textContent = zh;
  }
}

function renderClozeBlank() {
  const blank = document.getElementById('clozeBlank');
  if (!blank || !clozeCurrent) return;
  const ans = clozeCurrent.answer;
  const n = ans.length;
  blank.className = 'cloze-blank';
  const hasOther = ans.replace(/[A-Za-z]/g, '').length > 0;
  const countLabel = hasOther ? `${n} 个字符` : `${n} 个字母`;
  const wrap = blank.parentElement;
  const countEl = document.getElementById('clozeCount');
  if (countEl) countEl.textContent = countLabel;
  if (wrap) wrap.classList.toggle('has-input', clozeTyped > 0 || clozePhase === 'correct' || clozePhase === 'revealed');
  blank.setAttribute('aria-label', `空位，共 ${countLabel}`);
  const slotW = n >= 12 ? 0.64 : n >= 9 ? 0.78 : n >= 7 ? 0.9 : 1.06;
  const slotGap = n >= 12 ? 1.5 : n >= 9 ? 2.5 : n >= 7 ? 4 : 5;
  blank.style.setProperty('--slot-w', `${slotW}em`);
  blank.style.setProperty('--slot-gap', `${slotGap}px`);
  if (clozePhase === 'correct') blank.classList.add('correct');
  else if (clozePhase === 'revealed') blank.classList.add('wrong-reveal');
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const ch = ans[i];
    const slot = document.createElement('span');
    slot.className = 'slot';
    const isLetter = /[A-Za-z]/.test(ch);
    if (!isLetter) {
      slot.classList.add('fixed');
      slot.textContent = ch;
      if (clozePhase === 'active' && i === clozeTyped) slot.classList.add('current');
    } else if (clozePhase === 'correct' || clozePhase === 'revealed') {
      slot.textContent = ch;
    } else if (i < clozeTyped) {
      slot.classList.add('typed');
      slot.textContent = ch;
    } else if (i === clozeErrorAt) {
      slot.classList.add('error');
      slot.textContent = ch;
    } else {
      if (i < clozeHintPrefix || i >= n - clozeHintSuffix) {
        slot.classList.add('revealed');
        slot.textContent = ch;
      } else {
        slot.classList.add('empty');
        slot.textContent = '·';
      }
      if (clozePhase === 'active' && i === clozeTyped) slot.classList.add('current');
    }
    frag.appendChild(slot);
  }
  blank.replaceChildren(frag);
}

function focusClozeInput() {
  if (currentView !== 'cloze' || !els.clozeInput) return;
  requestAnimationFrame(() => {
    if (currentView !== 'cloze') return;
    try {
      els.clozeInput.focus({ preventScroll: true });
    } catch {
      els.clozeInput.focus();
    }
  });
}

function updateClozeDesc() {
  if (!clozeLoadedId) return;
  const meta = dicts.find((d) => d.id === clozeLoadedId);
  const entry = getTodayPlan(clozeLoadedId);
  if (entry && clozeOrder.length && clozeQuestions) {
    els.clozeDictTitle.textContent = meta?.name || dictName(clozeLoadedId);
    els.clozeDictDesc.textContent = `今日计划 · 共用 ${entry.words.length} 词`;
    return;
  }
  if (meta && clozeQuestions) {
    els.clozeDictTitle.textContent = meta.name;
    els.clozeDictDesc.textContent = clozeQuestions.length
      ? `共 ${clozeQuestions.length} 道题 · 补全缺失的单词`
      : '';
  }
}

function updateClozeStats() {
  const len = clozeOrder ? clozeOrder.length : 0;
  const pos = len ? Math.min(clozeCursor + 1, len) : 0;
  els.clozeProgress.innerHTML = `${pos}<small>/${len}</small>`;
  els.clozeCorrect.textContent = String(clozeSession?.correct || 0);
  els.clozeRevealed.textContent = String(clozeSession?.revealed || 0);
  els.clozeTime.textContent = formatTime(clozeElapsed());
  els.clozeProgressFill.style.width = len ? `${Math.min(100, (clozeCursor / len) * 100)}%` : '0%';
  updateClozeDesc();
}

function clozePlaySentence() {
  if (!clozeCurrent) return;
  ensureClozeStarted();
  speak(clozeCurrent.en);
  focusClozeInput();
}

function clozeGiveHint() {
  if (!clozeCurrent || clozePhase !== 'active') return;
  ensureClozeStarted();
  const ans = clozeCurrent.answer;
  const n = ans.length;
  // Letters the player already typed count as known prefix; hints only reveal beyond it.
  const knownPrefix = Math.max(clozeHintPrefix, clozeTyped);
  if (knownPrefix + clozeHintSuffix >= n - 1) {
    toast('提示已用完，可点击「答案」');
    focusClozeInput();
    return;
  }
  let revealedPos;
  if (clozeTyped > 0) {
    // Mid-word: continue forward from the next untyped position instead of re-revealing typed letters.
    clozeHintPrefix = knownPrefix + 1;
    revealedPos = clozeHintPrefix - 1;
  } else if (clozeHintPrefix <= clozeHintSuffix) {
    clozeHintPrefix++;
    revealedPos = clozeHintPrefix - 1;
  } else {
    clozeHintSuffix++;
    revealedPos = n - clozeHintSuffix;
  }
  clozeSession.hintsUsed++;
  renderClozeBlank();
  focusClozeInput();
}

function handleClozeChar(key) {
  if (!clozeCurrent || clozePhase !== 'active') return;
  // A new keystroke interrupts the error state immediately so fast typing keeps its rhythm.
  if (clozeLocked) {
    clearTimeout(clozeErrorTimer);
    clozeErrorTimer = null;
    clozeLocked = false;
    clozeErrorAt = -1;
    clozeWrongChar = '';
    clozeTyped = 0;
  }
  ensureClozeStarted();
  const ans = clozeCurrent.answer;
  const expected = ans[clozeTyped];
  if (expected === undefined) return;
  if (key.toLowerCase() === expected.toLowerCase()) {
    clozeTyped++;
    clozeErrorAt = -1;
    clozeWrongChar = '';
    if (clozeTyped >= ans.length) {
      if (state.settings.errorSound) {
        if (clozeWordErrored) playKeySound();
        else playCorrectSound();
      }
      resolveClozeCorrect();
      return;
    }
    if (state.settings.errorSound) playKeySound();
    renderClozeBlank();
    return;
  }
  clozeSession.wrongSubmits++;
  clozeErrorAt = clozeTyped;
  clozeWrongChar = key;
  clozeWordErrored = true;
  if (state.settings.errorSound) playErrorSound();
  renderClozeBlank();
  const blank = document.getElementById('clozeBlank');
  if (blank) {
    blank.classList.remove('shake');
    void blank.offsetWidth;
    blank.classList.add('shake');
  }
  clozeLocked = true;
  clearTimeout(clozeErrorTimer);
  clozeErrorTimer = setTimeout(() => {
    clozeLocked = false;
    clozeErrorAt = -1;
    clozeWrongChar = '';
    if (!clozeCurrent || clozePhase !== 'active') return;
    clozeTyped = 0;
    renderClozeBlank();
  }, 900);
}

function renderClozeAnswerInfo() {
  const q = clozeCurrent;
  const types = extractWordTypes(q.trans || [], q.word);
  const typesHtml = types.length
    ? `<div class="word-types cloze-answer-types">${types
        .map((t) => {
          const info = POS_INFO[t];
          const title = `${info.kind} · ${info.name} ${info.label}：${info.desc}`;
          return `<span class="word-type${info.kind === '虚词' ? ' func' : ''}" title="${esc(title)}">${esc(info.label)} ${esc(info.name)}</span>`;
        })
        .join('')}</div>`
    : '';
  const baseHtml =
    q.answer.toLowerCase() !== q.word.toLowerCase()
      ? `<div class="cloze-answer-base"><strong>${esc(q.word)}</strong></div>`
      : '';
  els.clozeAnswerInfo.innerHTML = `${baseHtml}${typesHtml}<div class="cloze-answer-trans">${(q.trans || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>`;
  els.clozeAnswerInfo.classList.remove('hidden');
}

function advanceClozeSave() {
  if (!isPlanModeDict(clozeLoadedId)) state.clozePositions[clozeLoadedId] = clozeCursor + 1;
}

function lockClozeActiveControls() {
  els.clozeHint.disabled = true;
  els.clozeReveal.disabled = true;
  els.clozeSkip.disabled = true;
}

function resolveClozeCorrect() {
  const q = clozeCurrent;
  const hadMistake = clozeWordErrored;
  clearClozeNextTimer();
  clearTimeout(clozeErrorTimer);
  clozeErrorTimer = null;
  clozePhase = 'correct';
  clozeSession.correct++;
  clozeSession.done++;
  const daily = getDaily();
  daily.words = (daily.words || 0) + 1;
  clozeSession.wordLog.push({
    name: q.word,
    trans: Array.isArray(q.trans) ? q.trans : [],
    wrongCount: hadMistake ? 1 : 0,
    peeked: false,
  });
  if (hadMistake) {
    addToWrongBook({ name: q.word, trans: q.trans, usphone: q.usphone, ukphone: q.ukphone }, clozeLoadedId, { reviewed: false });
  } else {
    handleCorrectWord(q.word, { reviewed: false });
  }
  markPlanDone(clozeLoadedId, 'cloze', q.word);
  updateWrongBadge();
  updateDailyMini();
  advanceClozeSave();
  clozeLocked = false;
  clozeErrorAt = -1;
  clozeWrongChar = '';
  clozeTyped = q.answer.length;
  renderClozeBlank();
  lockClozeActiveControls();
  els.clozeSkip.classList.add('hidden');
  if (hadMistake) {
    els.clozeNext.classList.remove('hidden');
  } else {
    els.clozeNext.classList.add('hidden');
  }
  renderClozeAnswerInfo();
  updateClozeStats();
  saveState();
  if (hadMistake || state.settings.autoSpeak) speak(q.en);
  if (!hadMistake) {
    const delayMs = Math.round(Math.max(0, Number(state.settings.clozeAdvanceDelay ?? 0.9)) * 1000);
    clozeNextTimer = setTimeout(() => {
      if (clozePhase === 'correct') clozeNext();
    }, delayMs);
  }
}

function revealClozeAnswer() {
  if (!clozeCurrent || clozePhase !== 'active') return;
  ensureClozeStarted();
  clearClozeNextTimer();
  const q = clozeCurrent;
  clozePhase = 'revealed';
  clozeSession.revealed++;
  clozeSession.done++;
  clozeSession.revealedNames.push(q.word);
  clozeSession.wordLog.push({
    name: q.word,
    trans: Array.isArray(q.trans) ? q.trans : [],
    wrongCount: 0,
    peeked: true,
  });
  const daily = getDaily();
  daily.words = (daily.words || 0) + 1;
  addToWrongBook({ name: q.word, trans: q.trans, usphone: q.usphone, ukphone: q.ukphone }, clozeLoadedId, { reviewed: false });
  markPlanDone(clozeLoadedId, 'cloze', q.word);
  updateWrongBadge();
  updateDailyMini();
  advanceClozeSave();
  clearTimeout(clozeErrorTimer);
  clozeErrorTimer = null;
  clozeLocked = false;
  clozeErrorAt = -1;
  clozeWrongChar = '';
  renderClozeBlank();
  lockClozeActiveControls();
  els.clozeSkip.classList.add('hidden');
  els.clozeNext.classList.remove('hidden');
  renderClozeAnswerInfo();
  updateClozeStats();
  saveState();
  speak(q.en);
  focusClozeInput();
}

function clozeNext() {
  if (clozePhase !== 'correct' && clozePhase !== 'revealed') return;
  clearClozeNextTimer();
  if (!clozeSession || clozeSession.finished) return;
  clozePhase = 'transition';
  clozeCursor++;
  if (clozeCursor >= clozeOrder.length) {
    finishClozeSession();
    return;
  }
  renderClozeQuestion();
  updateClozeStats();
}

function clozeSkip() {
  if (!clozeCurrent || clozePhase !== 'active') return;
  clearClozeNextTimer();
  clozePhase = 'transition';
  clozeCursor++;
  if (!isPlanModeDict(clozeLoadedId)) state.clozePositions[clozeLoadedId] = clozeCursor;
  saveState();
  if (clozeCursor >= clozeOrder.length) {
    if (clozeSession && clozeSession.done > 0) {
      finishClozeSession();
      return;
    }
    clozeCursor = 0;
    clozeSession = newClozeSession();
    if (!isPlanModeDict(clozeLoadedId)) state.clozePositions[clozeLoadedId] = 0;
    saveState();
  }
  renderClozeQuestion();
  updateClozeStats();
}

function restartCloze() {
  closeModal();
  clearClozeNextTimer();
  stopClozeTimer();
  if (!clozeQuestions || !clozeQuestions.length) return;
  if (!isPlanModeDict(clozeLoadedId)) state.clozePositions[clozeLoadedId] = 0;
  saveState();
  startClozeSession();
  if (currentView !== 'cloze') showView('cloze');
  else {
    updateClozeStats();
    focusClozeInput();
  }
}

function finishClozeSession() {
  if (!clozeSession || clozeSession.finished) return;
  pauseClozeTimer();
  stopClozeTimer();
  clozePhase = 'finished';
  clozeSession.finished = true;
  const elapsedMs = clozeSession.elapsedMs;
  const done = clozeSession.done;
  const correct = clozeSession.correct;
  const revealed = clozeSession.revealed;
  const accuracy = done ? Math.round((correct / done) * 100) : 100;
  const id = clozeLoadedId;
  const name = dictName(id);

  const st = state.stats;
  if (done > 0) {
    st.totalWords += done;
    st.totalTimeMs += elapsedMs;
    st.totalKeys += done;
    st.totalErrors += revealed;
    st.sessions.unshift({
      ts: Date.now(),
      dictId: 'cloze:' + id,
      dictName: `填空 · ${name}`,
      words: done,
      wrong: revealed,
      wpm: 0,
      accuracy,
      durationMs: elapsedMs,
    });
    st.sessions = st.sessions.slice(0, 50);
    const daily = getDaily();
    daily.timeMs = (daily.timeMs || 0) + elapsedMs;
  }
  updateDailyMini();
  updateWrongBadge();
  updateClozeStats();
  saveState();

  if (done === 0) {
    clozeCursor = 0;
    clozeSession = newClozeSession();
    if (!isPlanModeDict(id)) state.clozePositions[id] = 0;
    renderClozeQuestion();
    updateClozeStats();
    return;
  }
  els.clozeProgressFill.style.width = '100%';
  const wrongWords = [];
  for (const item of clozeSession.wordLog) {
    if ((item.wrongCount > 0 || item.peeked) && !wrongWords.includes(item.name)) wrongWords.push(item.name);
  }
  fireConfetti();
  showClozeSummary({
    id,
    name,
    done,
    correct,
    revealed,
    accuracy,
    durationMs: elapsedMs,
    revealedNames: clozeSession.revealedNames.slice(),
    wrongWords,
    wordLog: clozeSession.wordLog.slice(),
  });
}

function renderResultWords(wordLog) {
  if (!Array.isArray(wordLog) || !wordLog.length) return '';
  const wrongItems = wordLog.filter((w) => w.wrongCount > 0 || w.peeked);
  if (!wrongItems.length) return '';
  const items = wrongItems
    .map((w) => {
      const trans = Array.isArray(w.trans) && w.trans.length ? w.trans[0] : '';
      const tag = w.peeked ? '看过答案' : `拼错 ${w.wrongCount} 次`;
      const cls = w.peeked ? ' peeked' : ' wrong';
      return `<button type="button" class="result-word${cls}" data-say="${esc(w.name)}" title="点击朗读 ${esc(w.name)}">
        <span class="rw-head"><strong>${esc(w.name)}</strong><em>${esc(tag)}</em></span>
        <span class="rw-trans">${esc(trans)}</span>
      </button>`;
    })
    .join('');
  return `<div class="result-words">
    <div class="result-words-head"><span>本轮错词</span><span>点击朗读</span></div>
    <div class="result-word-list">${items}</div>
  </div>`;
}

function supportButtonHtml() {
  return `<button class="btn support-btn" type="button" data-support>
      <svg class="btn-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/></svg>
      支持作者
    </button>`;
}

function resultStripHtml(note) {
  return `<div class="result-strip">
    <span class="result-strip-note">${esc(note)}</span>
    ${supportButtonHtml()}
  </div>`;
}

function bindResultModalExtras() {
  els.modalCard.querySelectorAll('[data-say]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const word = btn.dataset.say;
      if (word) speak(word);
    });
  });
  els.modalCard.querySelectorAll('[data-support]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      openDonateModal();
    });
  });
}

function renderClozeBatchCards(r) {
  const log = Array.isArray(r.wordLog) ? r.wordLog : [];
  const wrongItems = log.filter((w) => w.wrongCount > 0 || w.peeked);
  if (!wrongItems.length) {
    const chips = log
      .map(
        (w) =>
          `<button type="button" class="batch-chip" data-say="${esc(w.name)}" title="点击朗读 ${esc(w.name)}">${esc(w.name)}</button>`
      )
      .join('');
    return `<div class="batch-panel">
      <div class="batch-perfect">
        <div class="batch-perfect-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7"/></svg></div>
        <strong>本轮全部答对</strong>
        <span>${esc(r.done)} 道题都顺利通过，继续保持。</span>
        <div class="batch-chips">${chips}</div>
      </div>
      <div class="batch-strip">
        <span class="batch-strip-msg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11H7Zm0 0 3.8-5.6a1.6 1.6 0 0 1 2.9.9V10h4.2a2 2 0 0 1 2 2.4l-1.1 5.4a2 2 0 0 1-2 1.6H7"/></svg>本轮无错词，状态很好！</span>
        ${supportButtonHtml()}
      </div>
    </div>`;
  }
  const cards = wrongItems
    .map((w) => {
      const trans = Array.isArray(w.trans) ? w.trans.filter(Boolean).join('；') : '';
      const tag = w.peeked ? '看过答案' : `错 ${w.wrongCount} 次`;
      return `<button type="button" class="batch-word-card${w.peeked ? ' peeked' : ''}" data-say="${esc(w.name)}" title="点击朗读 ${esc(w.name)}">
        <div class="bwc-head"><strong>${esc(w.name)}</strong><em>${esc(tag)}</em></div>
        ${trans ? `<div class="bwc-trans">${esc(trans)}</div>` : ''}
      </button>`;
    })
    .join('');
  const passed = log.filter((w) => !w.wrongCount && !w.peeked);
  const passedHtml = passed.length
    ? `<div class="batch-passed">
        <span>一次通过</span>
        <div class="batch-passed-chips">${passed
          .map(
            (w) =>
              `<button type="button" class="batch-chip" data-say="${esc(w.name)}" title="点击朗读 ${esc(w.name)}">${esc(w.name)}</button>`
          )
          .join('')}</div>
      </div>`
    : '';
  return `<div class="batch-panel">
    <div class="batch-cards">${cards}</div>
    ${passedHtml}
    <div class="batch-strip">
      <span class="batch-strip-msg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11H7Zm0 0 3.8-5.6a1.6 1.6 0 0 1 2.9.9V10h4.2a2 2 0 0 1 2 2.4l-1.1 5.4a2 2 0 0 1-2 1.6H7"/></svg>有些小问题，下一次可以做得更好！</span>
      ${supportButtonHtml()}
    </div>
  </div>`;
}

function showClozeSummary(r) {
  const wrongWords = Array.isArray(r.wrongWords) ? r.wrongWords : [];
  const wrongCount = wrongWords.length;
  const html = `
    <div class="batch-head">
      <div>
        <h2>${esc(r.name)} · 填空完成</h2>
        <p class="modal-sub">共完成 ${esc(r.done)} 道题</p>
      </div>
      <button class="batch-close" type="button" data-cz="close" aria-label="关闭" title="关闭">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div class="batch-body">
      <div class="batch-metrics">
        ${batchRingHtml({ value: `${r.accuracy}`, unit: '%', label: '正确率', pct: r.accuracy })}
        ${batchRingHtml({ value: formatTime(r.durationMs), label: '用时', pct: null, soft: true })}
        ${batchRingHtml({ value: `${r.correct}`, label: '答对', pct: null, soft: true })}
      </div>
      ${renderClozeBatchCards(r)}
    </div>
    <div class="batch-actions">
      <button class="btn batch-btn${wrongCount ? '' : ' primary'}" type="button" data-cz="again">再来一轮</button>
      <button class="btn batch-btn${wrongCount ? ' primary' : ''}" type="button" data-cz="retry-wrong" data-batch="retry-wrong"${wrongCount ? '' : ' disabled'}>再练这 ${wrongCount} 个词 <kbd>R</kbd></button>
      <button class="btn batch-btn" type="button" data-cz="back-wrongbook">查看错词本</button>
    </div>
  `;
  showModal(
    html,
    () => {
      closeModal();
      restartCloze();
    },
    'summary-modal batch-result-modal'
  );
  bindResultModalExtras();
  els.modalCard.querySelectorAll('[data-cz]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const action = btn.dataset.cz;
      if (action === 'review-wrong' || action === 'retry-wrong') {
        if (!wrongWords.length) return;
        closeModal();
        startWrongBookReview(wrongWords);
      } else if (action === 'again') {
        closeModal();
        restartCloze();
      } else if (action === 'back-wrongbook') {
        closeModal();
        restartCloze();
        showView('wrongbook');
      } else if (action === 'close') {
        closeModal();
        restartCloze();
      }
    });
  });
}

/* ---------------------------------- stats ---------------------------------- */

function renderStats() {
  const st = state.stats;
  const accuracy = st.totalKeys ? Math.round(((st.totalKeys - st.totalErrors) / st.totalKeys) * 100) : 100;
  const cards = [
    { label: '累计单词', value: st.totalWords, unit: '词' },
    { label: '累计时长', value: escapeHtml(formatDuration(st.totalTimeMs)), unit: '', raw: true },
    { label: '最佳速度', value: st.bestWpm, unit: 'WPM' },
    { label: '正确率', value: accuracy, unit: '%' },
    { label: '练习次数', value: st.sessions.length, unit: '次' },
  ];
  els.overviewGrid.innerHTML = cards
    .map(
      (c) => `<div class="overview-card">
        <span class="ov-label">${c.label}</span>
        <span class="ov-value">${c.raw ? c.value : esc(c.value)}${c.unit ? `<small>${c.unit}</small>` : ''}</span>
      </div>`
    )
    .join('');

  // 7 day chart
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    const entry = st.daily[key] || {};
    days.push({
      key,
      words: Number(entry.words) || 0,
      label: i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`,
      today: i === 0,
    });
  }
  const maxWords = Math.max(1, ...days.map((d) => d.words));
  const weekSum = days.reduce((n, d) => n + d.words, 0);
  els.weekTotal.textContent = `共 ${weekSum} 词`;
  els.weekChart.innerHTML = days
    .map((d) => {
      const pct = d.words ? Math.max(6, Math.round((d.words / maxWords) * 100)) : 2;
      const barH = d.words ? Math.max(6, Math.round((d.words / maxWords) * 84)) : 2;
      return `<div class="chart-col${d.today ? ' today' : ''}">
        <div class="chart-bar-wrap">
          <div class="chart-bar${d.words ? ' has-data' : ''}${d.today ? ' today' : ''}" style="height:${barH}%" data-pct="${pct}">
            ${d.words ? `<span class="chart-value">${d.words}</span>` : ''}
          </div>
        </div>
        <span class="chart-label">${esc(d.label)}</span>
      </div>`;
    })
    .join('');

  // sessions
  if (!st.sessions.length) {
    els.sessionList.innerHTML = '<div class="list-empty">暂无练习记录</div>';
    return;
  }
  const rows = st.sessions
    .slice(0, 20)
    .map(
      (s) => `<div class="session-row">
        <span class="muted">${esc(formatDateTime(s.ts))}</span>
        <span>${esc((s.dictName || '-').replace(/^句子填空/, '填空'))}</span>
        <span class="num">${esc(s.words)} 词</span>
        <span class="num">${s.wpm ? `${esc(s.wpm)} WPM` : '—'}</span>
        <span class="num col-acc good">${esc(s.accuracy)}%</span>
      </div>`
    )
    .join('');
  els.sessionList.innerHTML = `<div class="session-row head">
      <span>时间</span><span>词库</span><span>单词</span><span>速度</span><span class="col-acc">正确率</span>
    </div>${rows}`;
}

function escapeHtml(s) {
  return esc(s);
}

/* ---------------------------------- modal ---------------------------------- */

function showModal(html, onDismiss = null, extraClass = '') {
  modalDismissHandler = onDismiss;
  els.modalCard.className = 'modal-card' + (extraClass ? ` ${extraClass}` : '');
  els.modalCard.innerHTML = html;
  els.modal.classList.remove('hidden');
}

function closeModal() {
  els.modal.classList.add('hidden');
  els.modalCard.className = 'modal-card';
  els.modalCard.innerHTML = '';
  modalDismissHandler = null;
}

/* ---------------------------------- donate --------------------------------- */

const DONATE_CHANNELS = {
  wechat: {
    name: '微信赞赏',
    img: '/assets/donate/wechat.png',
    alt: '微信赞赏码',
    tip: '打开微信扫一扫，或长按识别二维码',
  },
  alipay: {
    name: '支付宝',
    img: '/assets/donate/alipay.png',
    alt: '支付宝收款码',
    tip: '打开支付宝扫一扫，或长按识别二维码',
  },
};

let donateChannel = 'wechat';

function renderDonatePanel() {
  const ch = DONATE_CHANNELS[donateChannel];
  const img = $('#donateQr');
  const tip = $('#donateTip');
  if (img) {
    img.src = ch.img;
    img.alt = ch.alt;
  }
  if (tip) tip.textContent = ch.tip;
  $$('.donate-tab').forEach((b) => b.classList.toggle('active', b.dataset.donateTab === donateChannel));
}

function openDonateModal() {
  donateChannel = 'wechat';
  if (currentView === 'practice') pauseTimer();
  else if (currentView === 'cloze') pauseClozeTimer();
  const html = `
    <h2 class="modal-title"><svg class="title-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2"/><path d="M10 2v2"/><path d="M14 2v2"/></svg>支持作者</h2>
    <p class="modal-sub">ready2Run 免费无广告；打赏自愿，不影响任何功能。</p>
    <div class="donate-tabs" role="tablist">
      <button class="donate-tab active" data-donate-tab="wechat" role="tab" type="button">微信赞赏</button>
      <button class="donate-tab" data-donate-tab="alipay" role="tab" type="button">支付宝</button>
    </div>
    <div class="donate-panel">
      <div class="donate-qr-wrap">
        <img id="donateQr" class="donate-qr" alt="" />
      </div>
      <p class="donate-tip" id="donateTip"></p>
    </div>
    <div class="modal-actions"><button class="btn" type="button" data-donate-close>关闭</button></div>
  `;
  showModal(html, closeDonateModal);
  els.modalCard.querySelectorAll('.donate-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      donateChannel = tab.dataset.donateTab === 'alipay' ? 'alipay' : 'wechat';
      renderDonatePanel();
    });
  });
  const closeBtn = els.modalCard.querySelector('[data-donate-close]');
  closeBtn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    closeDonateModal();
  });
  renderDonatePanel();
}

function resumeAfterInfoModal() {
  if (currentView === 'practice') {
    resumeTimer();
    focusPracticeStage();
  } else if (currentView === 'cloze') {
    if (clozePhase === 'active') resumeClozeTimer();
    focusClozeInput();
  }
}

function closeDonateModal() {
  closeModal();
  resumeAfterInfoModal();
}

function openAboutModal() {
  if (currentView === 'practice') pauseTimer();
  else if (currentView === 'cloze') pauseClozeTimer();
  const html = `
    <h2>ready2Run · 准备开润</h2>
    <p class="modal-sub">敲击 · 记忆 · 流利</p>
    <p class="about-body">仿 Qwerty Learner 的英语单词学习网站：跟打记拼写，填空练语境，错词按优先级复习。免费开源、无广告，无需登录。</p>
    <ul class="about-facts">
      <li><strong>9 大词库</strong> · 22,261 词 · 22,261 道填空题</li>
      <li><strong>每日计划</strong> · 同组单词双练，进度保存在本地</li>
      <li><strong>开源许可</strong> · AGPL-3.0，欢迎 Star 与反馈</li>
    </ul>
    <div class="modal-actions">
      <a class="btn" href="https://github.com/iamjarryfeng/ready2Run" target="_blank" rel="noopener noreferrer">GitHub 仓库</a>
      <button class="btn" type="button" data-about-donate>支持作者</button>
      <button class="btn primary" type="button" data-about-close>知道了</button>
    </div>
  `;
  showModal(html, closeAboutModal, 'about-modal');
  els.modalCard.querySelectorAll('[data-about-close]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      closeAboutModal();
    });
  });
  const donateBtn = els.modalCard.querySelector('[data-about-donate]');
  if (donateBtn) {
    donateBtn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      openDonateModal();
    });
  }
}

function closeAboutModal() {
  closeModal();
  resumeAfterInfoModal();
}


function highlightBatchExample(en, target) {
  const text = String(en || '');
  const t = String(target || '').trim();
  if (!t) return esc(text);
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${escaped})`, 'i');
  return text
    .split(re)
    .map((part, i) => (i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)))
    .join('');
}

function batchRingHtml({ value, unit = '', label, pct = null, soft = false }) {
  const C = 326.73;
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const offset = C * (1 - clamped / 100);
  const fill =
    pct === null
      ? ''
      : `<circle class="batch-ring-fill" cx="60" cy="60" r="52" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>`;
  return `<div class="batch-metric">
    <div class="batch-ring${soft ? ' soft' : ''}">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="batch-ring-track" cx="60" cy="60" r="52"/>
        ${fill}
      </svg>
      <div class="batch-ring-val">${esc(value)}${unit ? `<small>${esc(unit)}</small>` : ''}</div>
    </div>
    <span class="batch-ring-label">${esc(label)}</span>
  </div>`;
}

function renderBatchWordCards(r) {
  const log = Array.isArray(r.wordLog) ? r.wordLog : [];
  const wrongItems = log.filter((w) => w.wrongCount > 0);
  if (!wrongItems.length) {
    const chips = log
      .map(
        (w) =>
          `<button type="button" class="batch-chip" data-say="${esc(w.name)}" title="点击朗读 ${esc(w.name)}">${esc(w.name)}</button>`
      )
      .join('');
    return `<div class="batch-panel">
      <div class="batch-perfect">
        <div class="batch-perfect-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7"/></svg></div>
        <strong>本组全部一次拼对</strong>
        <span>${esc(r.words)} 个单词都顺利完成，继续保持。</span>
        <div class="batch-chips">${chips}</div>
      </div>
      <div class="batch-strip">
        <span class="batch-strip-msg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11H7Zm0 0 3.8-5.6a1.6 1.6 0 0 1 2.9.9V10h4.2a2 2 0 0 1 2 2.4l-1.1 5.4a2 2 0 0 1-2 1.6H7"/></svg>本组无错词，状态很好！</span>
        ${supportButtonHtml()}
      </div>
    </div>`;
  }
  const cards = wrongItems
    .map((w) => {
      const trans = Array.isArray(w.trans) ? w.trans.filter(Boolean).join('；') : '';
      const ex = w.exampleEn
        ? `<div class="batch-card-ex">
            <div class="bwc-en">${highlightBatchExample(w.exampleEn, w.exampleForm || w.name)}</div>
            ${w.exampleZh ? `<div class="bwc-zh">${esc(w.exampleZh)}</div>` : ''}
          </div>`
        : '';
      return `<button type="button" class="batch-word-card" data-say="${esc(w.name)}" title="点击朗读 ${esc(w.name)}">
        <div class="bwc-head"><strong>${esc(w.name)}</strong><em>错 ${esc(w.wrongCount)} 次</em></div>
        ${trans ? `<div class="bwc-trans">${esc(trans)}</div>` : ''}
        ${ex}
      </button>`;
    })
    .join('');
  const passed = log.filter((w) => !w.wrongCount && !w.peeked);
  const passedHtml = passed.length
    ? `<div class="batch-passed">
        <span>一次通过</span>
        <div class="batch-passed-chips">${passed
          .map(
            (w) =>
              `<button type="button" class="batch-chip" data-say="${esc(w.name)}" title="点击朗读 ${esc(w.name)}">${esc(w.name)}</button>`
          )
          .join('')}</div>
      </div>`
    : '';
  return `<div class="batch-panel">
    <div class="batch-cards">${cards}</div>
    ${passedHtml}
    <div class="batch-note">例句与释义仅供学习参考</div>
    <div class="batch-strip">
      <span class="batch-strip-msg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11H7Zm0 0 3.8-5.6a1.6 1.6 0 0 1 2.9.9V10h4.2a2 2 0 0 1 2 2.4l-1.1 5.4a2 2 0 0 1-2 1.6H7"/></svg>有些小问题，下一次可以做得更好！</span>
      ${supportButtonHtml()}
    </div>
  </div>`;
}

function dismissBatchSummary() {
  closeModal();
  showView('plan');
}

async function startNextPlanBatch() {
  closeModal();
  let wordsData;
  try {
    wordsData = await fetchDict(currentDictId);
  } catch {
    toast('词库加载失败，请检查服务是否运行');
    return;
  }
  const entry = getTodayPlan(currentDictId);
  const base = entry ? entry.start + entry.words.length : 0;
  await ensureTodayPlan(currentDictId, { wordsData, reset: true, newStart: base });
  invalidatePlanSessions();
  typingDictId = currentDictId;
  state.plan.dictId = currentDictId;
  saveState();
  updateDailyMini();
  startDictSession();
  updatePracticeDesc();
  focusPracticeStage();
  toast('已进入下一组');
}

function startBatchDictation() {
  state.settings.dictation = true;
  if (els.optDictation) els.optDictation.checked = true;
  saveState();
  restartCurrent();
  focusPracticeStage();
  toast('默写模式已开启');
}

function bindBatchSummaryActions(r) {
  const closeBtn = els.modalCard.querySelector('[data-batch-close]');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      dismissBatchSummary();
    });
  }
  els.modalCard.querySelectorAll('[data-batch]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.currentTarget.blur();
      const action = btn.dataset.batch;
      if (action === 'repeat') {
        closeModal();
        restartCurrent();
        focusPracticeStage();
      } else if (action === 'dictation') {
        closeModal();
        startBatchDictation();
      } else if (action === 'retry-wrong') {
        if (!Array.isArray(r.wrongWords) || !r.wrongWords.length) return;
        closeModal();
        startWrongBookReview(r.wrongWords);
      } else if (action === 'next') {
        await startNextPlanBatch();
      }
    });
  });
}

function showBatchSummary(r) {
  const planEntry = mode === 'dict' ? getTodayPlan(currentDictId) : null;
  const sub = planEntry ? `今日计划 · 共 ${r.words} 词` : `词库练习 · 共 ${r.words} 词`;
  const wrongCount = Array.isArray(r.wrongWords) ? r.wrongWords.length : 0;
  const html = `
    <div class="batch-head">
      <div>
        <h2>${esc(r.dictName)} · 本组完成</h2>
        <p class="modal-sub">${esc(sub)}</p>
      </div>
      <button class="batch-close" type="button" data-batch-close aria-label="关闭" title="关闭">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div class="batch-body">
      <div class="batch-metrics">
        ${batchRingHtml({ value: `${r.accuracy}`, unit: '%', label: '正确率', pct: r.accuracy })}
        ${batchRingHtml({ value: formatTime(r.durationMs), label: '用时', pct: null, soft: true })}
        ${batchRingHtml({ value: `${r.wpm}`, label: 'WPM', pct: null, soft: true })}
      </div>
      ${renderBatchWordCards(r)}
    </div>
    <div class="batch-actions">
      <button class="btn batch-btn" type="button" data-batch="repeat">重复本组</button>
      <button class="btn batch-btn" type="button" data-batch="dictation">默写本组</button>
      <button class="btn batch-btn" type="button" data-batch="retry-wrong"${wrongCount ? '' : ' disabled'}>再练这 ${wrongCount} 个词 <kbd>R</kbd></button>
      <button class="btn batch-btn primary" type="button" data-batch="next">下一组 <kbd>Enter</kbd></button>
    </div>
  `;
  showModal(html, () => dismissBatchSummary(), 'summary-modal batch-result-modal');
  bindResultModalExtras();
  bindBatchSummaryActions(r);
}

function showWrongbookSummary(r) {
  const remaining = state.wrongBook.length;
  const html = `
    <div class="batch-head">
      <div>
        <h2>错词复习完成</h2>
        <p class="modal-sub">共复习 ${esc(r.words)} 个错词</p>
      </div>
      <button class="batch-close" type="button" data-action="close" aria-label="关闭" title="关闭">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div class="batch-body">
      <div class="batch-metrics">
        ${batchRingHtml({ value: `${r.accuracy}`, unit: '%', label: '正确率', pct: r.accuracy })}
        ${batchRingHtml({ value: formatTime(r.durationMs), label: '用时', pct: null, soft: true })}
        ${batchRingHtml({ value: `${r.wpm}`, label: 'WPM', pct: null, soft: true })}
      </div>
      ${renderBatchWordCards(r)}
    </div>
    <div class="batch-actions">
      ${remaining > 0 ? `<button class="btn batch-btn primary" type="button" data-action="review-all">继续复习剩余错词 (${remaining})</button>` : ''}
      <button class="btn batch-btn${remaining > 0 ? '' : ' primary'}" type="button" data-action="again">再练一轮</button>
      <button class="btn batch-btn${remaining > 0 ? '' : ' primary'}" type="button" data-action="back">返回错词本</button>
    </div>
  `;
  showModal(html, () => dismissSummary(r), 'summary-modal batch-result-modal');
  bindResultModalExtras();
  els.modalCard.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const action = btn.dataset.action;
      if (action === 'review-all' || action === 'again') {
        closeModal();
        startWrongBookReview();
      } else if (action === 'back' || action === 'close') {
        dismissSummary(r);
      }
    });
  });
}

function showSummary(r) {
  if (r.kind === 'dict') {
    showBatchSummary(r);
    return;
  }
  if (r.kind === 'wrongbook') {
    showWrongbookSummary(r);
    return;
  }
  const buttons = [];
  if (r.kind === 'wrongbook') {
    const remaining = state.wrongBook.length;
    if (remaining > 0) {
      buttons.push(`<button class="btn primary" data-action="review-all">继续复习剩余错词 (${remaining})</button>`);
    }
    buttons.push(`<button class="btn${remaining > 0 ? '' : ' primary'}" data-action="back">返回错词本</button>`);
    if (r.words > 0) buttons.push('<button class="btn" data-action="again">再练一轮</button>');
  } else {
    if (r.wrong > 0) buttons.push('<button class="btn primary" data-action="review-wrong">复习本轮错词</button>');
    buttons.push(`<button class="btn${r.wrong > 0 ? '' : ' primary'}" data-action="again">再来一轮</button>`);
    buttons.push('<button class="btn" data-action="back-wrongbook">查看错词本</button>');
  }

  const note = r.wrong > 0 ? '错词已加入错词本' : '本轮无错词';
  const html = `
    <h2>${r.kind === 'wrongbook' ? '错词复习完成' : '本轮练习完成'}</h2>
    <p class="modal-sub">${esc(r.dictName)} · 共完成 ${r.words} 个单词</p>
    <div class="summary-stats">
      <div class="summary-stat accent">
        <span class="s-label">速度</span>
        <span class="s-value">${r.wpm}<small>WPM</small></span>
      </div>
      <div class="summary-stat">
        <span class="s-label">正确率</span>
        <span class="s-value">${r.accuracy}<small>%</small></span>
      </div>
      <div class="summary-stat">
        <span class="s-label">用时</span>
        <span class="s-value">${formatTime(r.durationMs)}</span>
      </div>
      <div class="summary-stat${r.wrong ? ' danger' : ''}">
        <span class="s-label">错词数</span>
        <span class="s-value">${r.wrong}</span>
      </div>
    </div>
    ${renderResultWords(r.wordLog)}
    ${resultStripHtml(note)}
    <div class="modal-actions">${buttons.join('')}</div>
  `;

  showModal(html, () => dismissSummary(r), 'summary-modal');
  bindResultModalExtras();
  els.modalCard.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const action = btn.dataset.action;
      if (action === 'review-wrong') {
        closeModal();
        startWrongBookReview(r.wrongWords);
      } else if (action === 'review-all') {
        closeModal();
        startWrongBookReview();
      } else if (action === 'again') {
        closeModal();
        if (r.kind === 'wrongbook') startWrongBookReview();
        else restartCurrent();
      } else if (action === 'back') {
        closeModal();
        mode = 'dict';
        selectDict(currentDictId, { silent: true });
        showView('wrongbook');
      } else if (action === 'back-wrongbook') {
        closeModal();
        restartCurrent();
        showView('wrongbook');
      }
    });
  });
}

function dismissSummary(r) {
  closeModal();
  if (r.kind === 'wrongbook') {
    mode = 'dict';
    selectDict(currentDictId, { silent: true });
    showView('wrongbook');
  } else {
    restartCurrent();
  }
}

/* --------------------------------- settings -------------------------------- */

function applyTheme() {
  const theme = state.settings.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  els.themeToggle.textContent = theme === 'dark' ? '☀' : '☾';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f1ede4' : '#131210');
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

/* ----------------------------------- PWA ----------------------------------- */

let deferredInstallPrompt = null;

function isStandaloneMode() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIOSDevice() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function updateInstallButton() {
  if (!els.installBtn) return;
  const show = !isStandaloneMode() && (!!deferredInstallPrompt || isIOSDevice());
  els.installBtn.classList.toggle('hidden', !show);
}

function showInstallGuide() {
  const html = isIOSDevice()
    ? `<h2 class="modal-title"><svg class="title-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>安装到主屏幕</h2>
       <p class="modal-sub">把 ready2Run 添加到主屏幕，像 App 一样全屏使用，支持离线练习。</p>
       <ol class="install-steps">
         <li>点击 Safari 底部（或顶部）的 <b>分享</b> 按钮</li>
         <li>向下滑动，选择 <b>「添加到主屏幕」</b></li>
         <li>点击右上角 <b>「添加」</b>，桌面就会出现 ready2Run 图标</li>
       </ol>
       <div class="modal-actions"><button class="btn primary" type="button" data-install-close>知道了</button></div>`
    : `<h2 class="modal-title"><svg class="title-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>安装到桌面</h2>
       <p class="modal-sub">ready2Run 支持离线使用，安装后像原生 App 一样打开。</p>
       <ol class="install-steps">
         <li>Chrome / Edge：点击地址栏右侧的 <b>安装</b> 图标，或浏览器菜单 →「安装 ready2Run」</li>
         <li>macOS Safari：菜单栏「文件」→「添加到程序坞」</li>
       </ol>
       <div class="modal-actions"><button class="btn primary" type="button" data-install-close>知道了</button></div>`;
  showModal(html, closeModal);
  const btn = els.modalCard.querySelector('[data-install-close]');
  if (btn) {
    btn.addEventListener('click', () => {
      btn.blur();
      closeModal();
    });
  }
}

async function onInstallClick() {
  if (deferredInstallPrompt && !isIOSDevice()) {
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') toast('已安装到桌面，感谢使用！');
    } catch {
      /* ignore */
    }
    updateInstallButton();
    return;
  }
  showInstallGuide();
}

function initPWA() {
  if ('serviceWorker' in navigator && !window.R2R_NATIVE_SPEAK) {
    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updateInstallButton();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    updateInstallButton();
    toast('ready2Run 已安装到桌面');
  });
  updateInstallButton();
}

function syncSettingsUI() {
  const s = state.settings;
  els.themeSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.value === s.theme));
  els.accentSeg.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.value === s.accent));
  els.setKeyboard.checked = s.showKeyboard;
  els.setAutoSpeak.checked = s.autoSpeak;
  els.setErrorSound.checked = s.errorSound;
  els.optShuffle.checked = s.shuffle;
  els.optDictation.checked = s.dictation === true;
  els.clozeShuffle.checked = s.clozeShuffle;
  els.setClozeAutoSpeak.checked = s.clozeAutoSpeak !== false;
  if (els.setClozeAdvanceDelay) els.setClozeAdvanceDelay.value = String(s.clozeAdvanceDelay ?? 0.9);
  if (els.clozeAccentSwitch) {
    const label = s.accent === 'uk' ? '英音' : '美音';
    els.clozeAccentSwitch.textContent = label;
    els.clozeAccentSwitch.dataset.accent = s.accent === 'uk' ? 'uk' : 'us';
    els.clozeAccentSwitch.setAttribute('aria-label', `朗读口音：${label}，点击切换`);
  }
  els.keyboardWrap.classList.toggle('hidden', !s.showKeyboard);
}

function setTheme(theme) {
  state.settings.theme = theme === 'light' ? 'light' : 'dark';
  applyTheme();
  syncSettingsUI();
  saveState();
}

function setSetting(key, value) {
  state.settings[key] = value;
  if (key === 'accent') {
    const planDict = state.plan?.dictId || currentDictId;
    const entry = state.plan?.plans?.[planDict];
    if (entry) void prewarmPlanAudio(planDict, entry);
  }
  if (key === 'showKeyboard' && value && TOUCH_MODE && els.touchInput) els.touchInput.blur();
  syncSettingsUI();
  if (key === 'showKeyboard' && value) updateKeyboardHighlight();
  saveState();
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ready2run-${todayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('学习数据已导出');
}

async function importData(file) {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') throw new Error('bad file');
    const next = normalizeState({ ...parsed, clientId: state.clientId });
    if (!dicts.some((d) => d.id === next.currentDictId)) next.currentDictId = currentDictId;
    Object.assign(state, next);
    applyTheme();
    syncSettingsUI();
    updateWrongBadge();
    updateDailyMini();
    renderDictList();
    saveState();
    clozeLoadedId = null;
    clozeQuestions = null;
    clozePhase = 'idle';
    await selectDict(state.currentDictId, { silent: true });
    toast('学习数据已导入');
  } catch {
    toast('导入失败：文件格式不正确');
  }
}

async function resetAllData() {
  if (!window.confirm('确定要重置所有学习数据吗？进度、错词本与统计数据都将被清空，此操作不可撤销。')) return;
  const clientId = state.clientId;
  Object.assign(state, createDefaultState(clientId));
  try {
    localStorage.removeItem(LS_KEY);
  } catch {}
  saveState();
  try {
    await fetch(`/api/progress?clientId=${encodeURIComponent(clientId)}`, { method: 'DELETE' });
  } catch {}
  applyTheme();
  syncSettingsUI();
  renderDictList();
  updateWrongBadge();
  updateDailyMini();
  clozeLoadedId = null;
  clozeQuestions = null;
  clozePhase = 'idle';
  await selectDict(dicts.some((d) => d.id === state.currentDictId) ? state.currentDictId : dicts[0]?.id, { silent: true });
  toast('已重置所有数据');
}

/* ---------------------------------- views ---------------------------------- */

const VIEW_TITLES = { practice: '跟打', cloze: '填空', plan: '计划', wrongbook: '错词本', stats: '数据', settings: '设置' };

function showView(name) {
  if (currentView === 'practice' && name !== 'practice') pauseTimer();
  if (currentView === 'cloze' && name !== 'cloze') pauseClozeTimer();
  if (name !== 'practice' && TOUCH_MODE && els.touchInput) els.touchInput.blur();
  if (name !== 'practice') {
    document.body.classList.remove('kb-open');
    practicePointerActive = false;
  }
  if (name !== 'cloze') {
    if (TOUCH_MODE && els.clozeInput) els.clozeInput.blur();
    document.body.classList.remove('cloze-kb-open');
    clozePointerActive = false;
  }
  currentView = name;
  $$('.view').forEach((v) => v.classList.toggle('hidden', v.id !== `view-${name}`));
  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  els.topbarTitle.textContent = VIEW_TITLES[name] || '';
  closeSidebar();
  if (name === 'plan') renderPlanView();
  if (name === 'wrongbook') renderWrongBook();
  if (name === 'stats') renderStats();
  if (name === 'settings') syncSettingsUI();
  if (name === 'practice') {
    if (mode === 'dict' && typingDictId !== currentDictId) {
      selectDict(currentDictId, { silent: true });
    } else {
      resumeTimer();
      updateKeyboardHighlight();
      if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
      focusPracticeStage();
    }
  }
  if (name === 'cloze') openClozeView();
}

/* ---------------------------------- toast ---------------------------------- */

function toast(msg, ms = 2200) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), ms);
}

/* ---------------------------------- events --------------------------------- */

function onKeyDown(e) {
  if (brandPopoverOpen) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeBrandPopover({ restoreFocus: true });
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = Array.from(els.brandPopover.querySelectorAll('.brand-pop-item'));
      const idx = items.indexOf(document.activeElement);
      if (items.length && idx >= 0) {
        e.preventDefault();
        const next = items[(idx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
        next.focus();
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      closeBrandPopover({ restoreFocus: true });
      return;
    }
  }
  if (e.key === 'Escape' && els.sidebar.classList.contains('open')) {
    e.preventDefault();
    closeSidebar();
    return;
  }
  if (!els.modal.classList.contains('hidden')) {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (modalDismissHandler) modalDismissHandler();
      else closeModal();
      return;
    }
    if (els.modalCard.classList.contains('batch-result-modal')) {
      const tag = e.target && e.target.tagName;
      if (e.key === 'Enter') {
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        const btn = els.modalCard.querySelector('[data-batch="next"]');
        if (btn) btn.click();
        return;
      }
      if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const btn = els.modalCard.querySelector('[data-batch="retry-wrong"]');
        if (btn && !btn.disabled) btn.click();
        return;
      }
    }
    return;
  }
  if (currentView === 'cloze') {
    const t = e.target;
    if (e.key === 'Enter') {
      if ((clozePhase === 'correct' || clozePhase === 'revealed') && !(t && t.tagName === 'BUTTON')) {
        e.preventDefault();
        clozeNext();
      }
      return;
    }
    if (e.key === 'Escape') {
      if (clozePhase === 'active') {
        e.preventDefault();
        clozeSkip();
      }
      return;
    }
    if (t && t.tagName === 'INPUT') return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.keyCode === 229) return;
    if (e.key.length === 1 && clozePhase === 'active') {
      e.preventDefault();
      focusClozeInput();
      handleClozeChar(e.key);
    }
    return;
  }
  if (currentView !== 'practice') return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.keyCode === 229) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    skipWord();
    return;
  }
  if (e.key === 'Backspace') {
    e.preventDefault();
    return;
  }
  if (e.key.length !== 1) return;
  e.preventDefault();
  handleChar(e.key);
}

function bindEvents() {
  window.addEventListener('keydown', onKeyDown);

  // nav
  $$('.nav-item').forEach((btn) => btn.addEventListener('click', () => showView(btn.dataset.view)));
  els.menuBtn.addEventListener('click', () => {
    if (els.sidebar.classList.contains('open')) closeSidebar();
    else openSidebar();
  });
  if (els.brandTrigger) {
    els.brandTrigger.addEventListener('click', (e) => {
      e.preventDefault();
      if (brandPopoverOpen) closeBrandPopover({ restoreFocus: true });
      else openBrandPopover();
    });
  }
  if (els.brandPopover) {
    els.brandPopover.querySelectorAll('[data-brand-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        const action = btn.dataset.brandAction;
        closeBrandPopover();
        if (action === 'about') openAboutModal();
        else if (action === 'donate') openDonateModal();
      });
    });
    els.brandPopover.querySelectorAll('a.brand-pop-item').forEach((a) => {
      a.addEventListener('click', () => closeBrandPopover());
    });
  }
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!brandPopoverOpen) return;
      if (els.brandPopover?.contains(e.target) || els.brandTrigger?.contains(e.target)) return;
      closeBrandPopover();
    },
    true
  );
  window.addEventListener('resize', () => {
    if (brandPopoverOpen) positionBrandPopover();
  });
  window.addEventListener(
    'scroll',
    () => {
      if (brandPopoverOpen) closeBrandPopover();
    },
    { passive: true }
  );
  els.sidebarCloseBtn.addEventListener('click', closeSidebar);
  els.railDonateBtn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    openDonateModal();
  });
  els.backdrop.addEventListener('click', closeSidebar);

  // theme toggle
  els.themeToggle.addEventListener('click', () => {
    setTheme(state.settings.theme === 'dark' ? 'light' : 'dark');
  });

  // dict list
  els.dictSearch.addEventListener('input', renderDictList);
  els.dictList.addEventListener('click', (e) => {
    const item = e.target.closest('.dict-item');
    if (!item) return;
    item.blur();
    if (currentView === 'cloze') selectClozeDict(item.dataset.id);
    else if (currentView === 'plan') selectPlanDict(item.dataset.id);
    else selectDict(item.dataset.id);
  });

  // plan
  els.planGoalOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.plan-chip');
    if (btn) setPlanGoal(Number(btn.dataset.goal));
  });
  els.planGoalSave.addEventListener('click', (e) => {
    e.currentTarget.blur();
    setPlanGoal(els.planGoalInput.value);
  });
  els.planGoalInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setPlanGoal(els.planGoalInput.value);
    }
  });
  els.planNewBatch.addEventListener('click', (e) => {
    e.currentTarget.blur();
    newPlanBatch();
  });
  els.planProgress.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-plan-go]');
    if (!btn) return;
    btn.blur();
    showView(btn.dataset.planGo);
  });

  // practice options
  els.optShuffle.addEventListener('change', () => {
    state.settings.shuffle = els.optShuffle.checked;
    saveState();
    syncSettingsUI();
    if (mode === 'dict') {
      if (!isPlanModeDict()) state.positions[currentDictId] = 0;
      startDictSession();
      toast(state.settings.shuffle ? '已开启乱序，从头开始本轮' : '已关闭乱序，从头开始本轮');
    }
  });
  els.optDictation.addEventListener('change', () => {
    state.settings.dictation = els.optDictation.checked;
    syncSettingsUI();
    renderWord();
    renderWordExample();
    updateKeyboardHighlight();
    if (state.settings.dictation && currentWord) speak(currentWord.name);
    saveState();
  });

  // practice controls
  els.btnRestart.addEventListener('click', (e) => {
    e.currentTarget.blur();
    restartCurrent();
  });
  els.btnSkip.addEventListener('click', (e) => {
    e.currentTarget.blur();
    skipWord();
  });
  els.btnSpeak.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (currentWord) speak(currentWord.name);
    if (TOUCH_MODE && currentView === 'practice') focusPracticeStage();
  });
  let phoneticTouchHandled = false;
  els.phoneticRow.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.phonetic-btn');
    if (!btn || !currentWord || !TOUCH_MODE) return;
    // Keep focus on the hidden input so the mobile soft keyboard stays open
    e.preventDefault();
    phoneticTouchHandled = true;
    speak(currentWord.name, btn.dataset.accent);
    if (currentView === 'practice') focusPracticeStage();
    setTimeout(() => {
      phoneticTouchHandled = false;
    }, 350);
  });
  els.phoneticRow.addEventListener('click', (e) => {
    const btn = e.target.closest('.phonetic-btn');
    if (!btn || !currentWord) return;
    if (phoneticTouchHandled) return;
    btn.blur();
    speak(currentWord.name, btn.dataset.accent);
    if (TOUCH_MODE && currentView === 'practice') focusPracticeStage();
  });
  els.stage.addEventListener('click', () => focusPracticeStage());
  let touchComposing = false;
  const consumeTouchInput = () => {
    const raw = els.touchInput.value;
    els.touchInput.value = '';
    if (currentView !== 'practice' || !raw) return;
    const val = normalizeImeText(raw);
    if (!isLatinInputText(val)) {
      showTypingImeHint();
      return;
    }
    hideTypingImeHint();
    for (const ch of val) {
      if (!currentWord || !session || session.finished || inputLocked) break;
      handleChar(ch);
    }
  };
  els.touchInput.addEventListener('compositionstart', () => {
    touchComposing = true;
  });
  els.touchInput.addEventListener('compositionend', () => {
    touchComposing = false;
    consumeTouchInput();
  });
  els.touchInput.addEventListener('input', (e) => {
    if (touchComposing || e.isComposing) return;
    consumeTouchInput();
  });
  const practiceView = document.getElementById('view-practice');
  if (practiceView) {
    practiceView.addEventListener(
      'pointerdown',
      () => {
        if (TOUCH_MODE) practicePointerActive = true;
      },
      true
    );
  }
  els.touchInput.addEventListener('focus', () => {
    if (!TOUCH_MODE) return;
    if (practicePointerActive && !state.settings.showKeyboard) document.body.classList.add('kb-open');
    const align = () => {
      if (currentView === 'practice' && document.activeElement === els.touchInput && document.body.classList.contains('kb-open')) {
        window.scrollTo(0, 0);
      }
    };
    requestAnimationFrame(align);
    setTimeout(align, 320);
  });
  els.touchInput.addEventListener('blur', () => {
    document.body.classList.remove('kb-open');
  });
  if (els.stage) {
    els.stage.addEventListener('pointerdown', () => {
      if (TOUCH_MODE && currentView === 'practice' && !state.settings.showKeyboard) {
        document.body.classList.add('kb-open');
        const align = () => {
          if (document.activeElement === els.touchInput) window.scrollTo(0, 0);
        };
        requestAnimationFrame(align);
        setTimeout(align, 320);
      }
    });
  }
  const keepVisible = () => {
    if (TOUCH_MODE && currentView === 'practice' && document.activeElement === els.touchInput && document.body.classList.contains('kb-open')) {
      requestAnimationFrame(() => window.scrollTo(0, 0));
    }
    if (TOUCH_MODE && currentView === 'cloze' && document.activeElement === els.clozeInput && document.body.classList.contains('cloze-kb-open')) {
      requestAnimationFrame(() => window.scrollTo(0, 0));
    }
  };
  if (window.visualViewport) window.visualViewport.addEventListener('resize', keepVisible);
  window.addEventListener('resize', keepVisible);
  els.keyboard.addEventListener('click', (e) => {
    const keyEl = e.target.closest('.key');
    if (!keyEl || keyEl.dataset.key === undefined) return;
    if (currentView !== 'practice' || !currentWord || !session || session.finished) return;
    handleChar(keyEl.dataset.key);
  });
  els.touchInput.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      skipWord();
    } else if (e.key === 'Enter') {
      e.preventDefault();
    }
  });

  // cloze controls
  let clozeComposing = false;
  const consumeClozeInput = () => {
    const raw = els.clozeInput.value;
    els.clozeInput.value = '';
    if (!clozeCurrent || clozePhase !== 'active') return;
    if (!raw) return;
    const val = normalizeImeText(raw);
    if (!isLatinInputText(val)) {
      showClozeImeHint();
      return;
    }
    hideClozeImeHint();
    for (const ch of val) {
      if (clozePhase !== 'active') break;
      handleClozeChar(ch);
    }
  };
  els.clozeInput.addEventListener('pointerdown', () => {
    if (TOUCH_MODE && currentView === 'cloze') clozePointerActive = true;
  });
  els.clozeInput.addEventListener('click', () => {
    if (!TOUCH_MODE || currentView !== 'cloze') return;
    clozePointerActive = true;
    if (!document.body.classList.contains('cloze-kb-open')) {
      document.body.classList.add('cloze-kb-open');
      const align = () => {
        if (currentView === 'cloze' && document.activeElement === els.clozeInput) window.scrollTo(0, 0);
      };
      requestAnimationFrame(align);
      setTimeout(align, 320);
    }
  });
  els.clozeInput.addEventListener('focus', () => {
    if (!TOUCH_MODE) return;
    if (clozePointerActive) {
      document.body.classList.add('cloze-kb-open');
      const align = () => {
        if (currentView === 'cloze' && document.activeElement === els.clozeInput) window.scrollTo(0, 0);
      };
      requestAnimationFrame(align);
      setTimeout(align, 320);
    }
  });
  let clozeBlurTimer = null;
  els.clozeInput.addEventListener('blur', () => {
    clearTimeout(clozeBlurTimer);
    clozeBlurTimer = setTimeout(() => {
      if (document.activeElement !== els.clozeInput) {
        document.body.classList.remove('cloze-kb-open');
        clozePointerActive = false;
      }
    }, 120);
  });
  els.clozeInput.addEventListener('compositionstart', () => {
    clozeComposing = true;
  });
  els.clozeInput.addEventListener('compositionend', () => {
    clozeComposing = false;
    consumeClozeInput();
  });
  els.clozeInput.addEventListener('input', (e) => {
    if (clozeComposing || e.isComposing) return;
    consumeClozeInput();
  });
  els.clozeInput.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (clozePhase === 'correct' || clozePhase === 'revealed') clozeNext();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (clozePhase === 'active') clozeSkip();
    }
  });
  els.clozeCard.addEventListener('pointerdown', (e) => {
    if (!TOUCH_MODE) return;
    if (e.target.closest('input')) return;
    // Keep focus on the answer input so the keyboard / compact layout stays while tapping card content
    e.preventDefault();
  });
  els.clozeActions.addEventListener('pointerdown', (e) => {
    if (TOUCH_MODE) e.preventDefault();
  });
  els.clozeRestart.addEventListener('pointerdown', (e) => {
    if (TOUCH_MODE) e.preventDefault();
  });
  els.clozePlay.addEventListener('click', (e) => {
    e.currentTarget.blur();
    clozePlaySentence();
  });
  els.clozeHint.addEventListener('click', (e) => {
    e.currentTarget.blur();
    clozeGiveHint();
  });
  els.clozeReveal.addEventListener('click', (e) => {
    e.currentTarget.blur();
    revealClozeAnswer();
  });
  els.clozeSkip.addEventListener('click', (e) => {
    e.currentTarget.blur();
    clozeSkip();
  });
  els.clozeNext.addEventListener('click', (e) => {
    e.currentTarget.blur();
    clozeNext();
  });
  els.clozeRestart.addEventListener('click', (e) => {
    e.currentTarget.blur();
    restartCloze();
    toast('已重新开始本轮填空');
  });
  els.setClozeAutoSpeak.addEventListener('change', () => {
    setSetting('clozeAutoSpeak', els.setClozeAutoSpeak.checked);
    if (els.setClozeAutoSpeak.checked && currentView === 'cloze' && clozeCurrent) speak(clozeCurrent.en);
  });
  els.setClozeAdvanceDelay.addEventListener('change', () => {
    const raw = Number(els.setClozeAdvanceDelay.value);
    const val = els.setClozeAdvanceDelay.value.trim() !== '' && Number.isFinite(raw)
      ? Math.min(5, Math.max(0, Math.round(raw * 10) / 10))
      : 0.9;
    setSetting('clozeAdvanceDelay', val);
    els.setClozeAdvanceDelay.value = String(val);
  });
  els.clozeShuffle.addEventListener('change', () => {
    state.settings.clozeShuffle = els.clozeShuffle.checked;
    saveState();
    syncSettingsUI();
    if (clozeQuestions && clozeQuestions.length) {
      state.clozePositions[clozeLoadedId] = 0;
      startClozeSession();
      toast(state.settings.clozeShuffle ? '已开启乱序，从头开始本轮' : '已关闭乱序，从头开始本轮');
    }
  });
  els.clozeAnswerInfo.addEventListener('click', (e) => {
    const btn = e.target.closest('.phonetic-btn');
    if (!btn || !clozeCurrent) return;
    btn.blur();
    speak(clozeCurrent.word, btn.dataset.accent);
  });
  const activateClozeInput = () => {
    if (TOUCH_MODE && currentView === 'cloze') clozePointerActive = true;
    focusClozeInput();
  };
  els.clozeSentence.addEventListener('click', activateClozeInput);
  els.clozeCard.addEventListener('click', (e) => {
    if (e.target.closest('button, input')) return;
    activateClozeInput();
  });

  // wrong book
  els.reviewWrongBtn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    startWrongBookReview();
  });
  els.clearWrongBtn.addEventListener('click', () => {
    if (!state.wrongBook.length) return;
    if (!window.confirm('确定要清空错词本吗？')) return;
    state.wrongBook = [];
    saveState();
    updateWrongBadge();
    renderWrongBook();
    toast('错词本已清空');
  });
  els.wrongList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const name = btn.dataset.name;
    if (btn.dataset.action === 'speak') {
      speak(name);
    } else if (btn.dataset.action === 'remove') {
      removeFromWrongBook(name);
      saveState();
      updateWrongBadge();
      renderWrongBook();
      toast(`已将 ${name} 移出错词本`);
    }
  });

  // settings
  els.themeSeg.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-value]');
    if (btn) setTheme(btn.dataset.value);
  });
  els.accentSeg.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-value]');
    if (btn) setSetting('accent', btn.dataset.value);
  });
  if (els.clozeAccentSwitch) {
    els.clozeAccentSwitch.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const accent = state.settings.accent === 'uk' ? 'us' : 'uk';
      setSetting('accent', accent);
      if (currentView === 'cloze' && clozeCurrent && clozeCurrent.en) {
        speak(clozeCurrent.en, accent);
      }
    });
  }
  els.setKeyboard.addEventListener('change', () => setSetting('showKeyboard', els.setKeyboard.checked));
  els.setAutoSpeak.addEventListener('change', () => setSetting('autoSpeak', els.setAutoSpeak.checked));
  els.setErrorSound.addEventListener('change', () => setSetting('errorSound', els.setErrorSound.checked));
  els.btnExport.addEventListener('click', exportData);
  els.btnImport.addEventListener('click', () => els.importFile.click());
  els.importFile.addEventListener('change', () => {
    const file = els.importFile.files && els.importFile.files[0];
    if (file) importData(file);
    els.importFile.value = '';
  });
  els.btnReset.addEventListener('click', resetAllData);
  els.installBtn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    onInstallClick();
  });
  window.addEventListener('online', () => {
    saveState();
  });
  els.donateBtn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    openDonateModal();
  });
  els.btnDonateSettings.addEventListener('click', (e) => {
    e.currentTarget.blur();
    openDonateModal();
  });

  // modal overlay
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) {
      if (modalDismissHandler) modalDismissHandler();
      else closeModal();
    }
  });

  // voices
  if ('speechSynthesis' in window) {
    loadVoices();
    if (speechSynthesis.addEventListener) {
      speechSynthesis.addEventListener('voiceschanged', loadVoices);
    }
  }
  // unlock audio context on first interaction
  window.addEventListener('pointerdown', () => { getAudioCtx(); ensureSoundBuffers(); }, { once: true });
}

/* ----------------------------------- init ---------------------------------- */

async function init() {
  applyTheme();
  if (TOUCH_MODE) document.body.classList.add('touch-mode');
  initPWA();
  ensureSoundBuffers();
  loadPosMap();
  buildKeyboard();
  bindEvents();
  syncSettingsUI();
  updateDailyMini();
  updateWrongBadge();

  try {
    const res = await fetch('/api/dicts');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    dicts = await res.json();
  } catch {
    els.dictTitle.textContent = '无法连接到服务';
    els.dictDesc.textContent = '请确认 Node.js 服务已启动后刷新页面';
    els.stageHint.textContent = '';
    return;
  }

  if (!dicts.some((d) => d.id === 'ielts')) state.currentDictId = dicts[0]?.id || 'ielts';
  currentDictId = state.currentDictId;
  renderDictList();

  showView('practice');
  const initial = dicts.some((d) => d.id === currentDictId) ? currentDictId : dicts[0].id;
  await selectDict(initial, { silent: true });
  focusPracticeStage();
}

init();
