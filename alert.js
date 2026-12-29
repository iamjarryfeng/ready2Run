/**
 * Lightweight Feishu (Lark) custom-bot alerting.
 * Configure FEISHU_WEBHOOK_URL in the environment to enable.
 * Alerts are throttled globally and deduped per key to avoid spam storms.
 */
const WEBHOOK_URL = process.env.FEISHU_WEBHOOK_URL || '';
const APP_NAME = process.env.ALERT_APP_NAME || 'ready2Run';
const MIN_INTERVAL_MS = Math.max(1000, Number(process.env.ALERT_MIN_INTERVAL_MS) || 10000);
const DEDUPE_MS = Math.max(1000, Number(process.env.ALERT_DEDUPE_MS) || 300000);

let lastSentAt = 0;
const recent = new Map();

export function isAlertConfigured() {
  return Boolean(WEBHOOK_URL);
}

export function formatError(err) {
  if (!err) return '未知错误';
  const text = err && err.stack ? err.stack : `${err.name || 'Error'}: ${err.message || String(err)}`;
  return String(text).slice(0, 1500);
}

export async function sendAlert(key, title, detail = '') {
  if (!WEBHOOK_URL) return false;
  const now = Date.now();
  if (recent.has(key) && now - recent.get(key) < DEDUPE_MS) return false;
  if (now - lastSentAt < MIN_INTERVAL_MS) return false;
  recent.set(key, now);
  if (recent.size > 200) {
    for (const [k, t] of recent) {
      if (now - t > DEDUPE_MS) recent.delete(k);
    }
  }
  lastSentAt = now;
  const text = `[${APP_NAME}] ${title}${detail ? '\n' + detail : ''}`.slice(0, 2000);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ msg_type: 'text', content: { text } }),
      signal: ctrl.signal,
    });
    const raw = await res.text().catch(() => '');
    let payload = null;
    try {
      payload = raw ? JSON.parse(raw) : null;
    } catch {}
    const ok = res.ok && (!payload || payload.code === undefined || payload.code === 0);
    if (!ok) console.error('[alert] feishu webhook error:', res.status, raw.slice(0, 200));
    return ok;
  } catch (err) {
    console.error('[alert] failed:', err && err.message ? err.message : err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
