// Shorts-Sperre – Hintergrundlogik (Chrome/Edge: Service Worker, Firefox: Event-Page)
const SALT = 'shorts-sperre:';
const MAX_FAILS = 5;
const LOCKOUT_MS = 10 * 60 * 1000;
const MAX_BEAT_GAP_MS = 20000;   // Content-Script meldet alle 15 s
const YT_RULE_ID = 100;
const HA_MAX_AGE_MS = 12 * 60 * 60 * 1000; // ältere HA-Einstellungen verfallen

// ---------- Hilfsfunktionen ----------
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function today() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // wie Home Assistant (ISO)
}

function parseHours(s) {
  const m = /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/.exec(s || '');
  return m ? [m[1] * 60 + +m[2], m[3] * 60 + +m[4]] : null;
}

function insideHours(win) {
  if (!win) return true;
  const d = new Date();
  const now = d.getHours() * 60 + d.getMinutes();
  const [from, to] = win;
  return from <= to ? now >= from && now < to : now >= from || now < to;
}

// Richtlinien-Werte cachen (der erste Zugriff kann einige Sekunden dauern)
let managedCache = null;
function getManaged() {
  managedCache ??= chrome.storage.managed.get(null).catch(() => ({}));
  return managedCache;
}
chrome.storage.onChanged.addListener((_c, area) => {
  if (area === 'managed') { managedCache = null; applyState(); }
});
getManaged();

// Nachrichten nacheinander abarbeiten (mehrere Tabs melden gleichzeitig)
let queue = Promise.resolve();
const serial = fn => (queue = queue.then(fn, fn));

// ---------- Zustand ----------
// Effektive Einstellungen: Richtlinie als Grundlage, Home Assistant (falls erreichbar) überschreibt
function effectiveConfig(m, ha) {
  const cfg = {
    dailyYoutubeMinutes: m.dailyYoutubeMinutes, weekendYoutubeMinutes: m.weekendYoutubeMinutes,
    allowedHours: m.allowedHours || null, bonusMinutes: 0,
    shortsAllowed: false, youtubeBlocked: false, freeMode: false, source: 'policy'
  };
  if (ha && Date.now() - ha.fetchedAt < HA_MAX_AGE_MS) {
    for (const k of ['dailyYoutubeMinutes', 'weekendYoutubeMinutes', 'allowedHours']) if (k in ha) cfg[k] = ha[k];
    for (const k of ['shortsAllowed', 'youtubeBlocked', 'freeMode']) cfg[k] = Boolean(ha[k]);
    if (ha.date === today() && Number.isInteger(ha.bonusMinutes)) cfg.bonusMinutes = ha.bonusMinutes;
    cfg.source = 'ha';
  }
  return cfg;
}

async function computeState() {
  const st = await chrome.storage.local.get({
    unlockUntil: 0, usageDate: '', usedSec: 0, lockoutUntil: 0, haConfig: null, haOkAt: 0, haError: ''
  });
  const m = await getManaged();
  const cfg = effectiveConfig(m, st.haConfig);
  const now = Date.now();
  const unlocked = now < st.unlockUntil || cfg.freeMode;
  const usedSec = st.usageDate === today() ? st.usedSec : 0;

  const weekend = [0, 6].includes(new Date().getDay());
  const minutes = weekend && Number.isInteger(cfg.weekendYoutubeMinutes)
    ? cfg.weekendYoutubeMinutes
    : cfg.dailyYoutubeMinutes;
  const limitSec = Number.isInteger(minutes) ? (minutes + cfg.bonusMinutes) * 60 : null;
  const remainingSec = limitSec === null ? null : Math.max(0, limitSec - usedSec);

  let reason = null;
  if (!unlocked) {
    if (cfg.youtubeBlocked) reason = 'manual';
    else if (remainingSec === 0) reason = 'limit';
    else if (!insideHours(parseHours(cfg.allowedHours))) reason = 'hours';
  }

  return {
    ok: true, unlocked, shortsFree: unlocked || cfg.shortsAllowed,
    unlockUntil: st.unlockUntil, freeMode: cfg.freeMode, lockoutUntil: st.lockoutUntil,
    usedSec: Math.round(usedSec), limitSec, remainingSec: remainingSec === null ? null : Math.round(remainingSec),
    reason, allowedHours: cfg.allowedHours, bonusMinutes: cfg.bonusMinutes,
    source: cfg.source, haConfigured: Boolean(m.haUrl), haOkAt: st.haOkAt, haError: st.haError,
    hasPassword: Boolean(m.passwordSha256), maxMinutes: m.maxUnlockMinutes || 60
  };
}

const STATUS = { manual: 'gesperrt', limit: 'limit', hours: 'uhrzeit' };

// Mit Home Assistant abgleichen: Nutzung melden, Einstellungen holen
async function syncHA() {
  const m = await getManaged();
  if (!m.haUrl) return;
  const s = await computeState();
  const report = {
    date: today(), usedSec: s.usedSec, remainingSec: s.remainingSec,
    status: s.unlocked ? 'freigegeben' : STATUS[s.reason] || 'aktiv'
  };
  try {
    const res = await fetch(m.haUrl, {
      method: 'POST', body: JSON.stringify(report),
      headers: { 'Content-Type': 'text/plain' }, // „einfacher“ Request, kein CORS-Preflight
      cache: 'no-store', signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const cfg = await res.json();
    await chrome.storage.local.set({ haConfig: { ...cfg, fetchedAt: Date.now() }, haOkAt: Date.now(), haError: '' });
  } catch (e) {
    await chrome.storage.local.set({ haError: String(e.message || e) });
  }
}

async function applyState() {
  const s = await computeState();
  await chrome.declarativeNetRequest.updateEnabledRulesets(
    s.shortsFree ? { disableRulesetIds: ['shorts'] } : { enableRulesetIds: ['shorts'] }
  );
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [YT_RULE_ID],
    addRules: s.reason ? [{
      id: YT_RULE_ID,
      priority: 2,
      action: { type: 'redirect', redirect: { extensionPath: '/limit.html' } },
      condition: { requestDomains: ['youtube.com', 'youtube-nocookie.com'], resourceTypes: ['main_frame', 'sub_frame'] }
    }] : []
  });
  const badge = s.unlocked ? '' : s.reason ? '0' : s.remainingSec !== null ? String(Math.ceil(s.remainingSec / 60)) : '';
  await chrome.action.setBadgeText({ text: badge });
  await chrome.action.setBadgeBackgroundColor({ color: s.reason ? '#c00' : '#555' });
  return s;
}

async function relock() {
  await chrome.alarms.clear('relock');
  await chrome.storage.local.set({ unlockUntil: 0 });
  return applyState();
}

async function tick() {
  await syncHA();
  return applyState();
}

async function startup() {
  chrome.alarms.create('tick', { periodInMinutes: 1 }); // HA-Abgleich, Uhrzeitfenster, Mitternacht
  const { unlockUntil = 0 } = await chrome.storage.local.get('unlockUntil');
  if (Date.now() < unlockUntil) chrome.alarms.create('relock', { when: unlockUntil });
  return tick();
}

chrome.runtime.onInstalled.addListener(() => serial(startup));
chrome.runtime.onStartup.addListener(() => serial(startup));
chrome.alarms.onAlarm.addListener(a => serial(a.name === 'relock' ? relock : tick));

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  serial(() => handle(msg)).then(sendResponse, e => sendResponse({ ok: false, error: String(e) }));
  return true;
});

// ---------- Nachrichten ----------
async function handle(msg) {
  if (msg.type === 'status') return computeState();

  if (msg.type === 'heartbeat') {
    const st = await chrome.storage.local.get({ usageDate: '', usedSec: 0, lastBeat: 0, unlockUntil: 0 });
    const now = Date.now();
    let used = st.usageDate === today() ? st.usedSec : 0;
    const gap = now - st.lastBeat;
    const free = (await computeState()).unlocked;
    // Freigegebene Zeit zählt nicht; Lücken > 20 s (Pause, Browser zu) auch nicht
    if (!free && gap > 0 && gap <= MAX_BEAT_GAP_MS) used += gap / 1000;
    await chrome.storage.local.set({ usageDate: today(), usedSec: used, lastBeat: now });
    return applyState();
  }

  if (msg.type === 'lock') return relock();
  if (msg.type === 'sync') { await syncHA(); return applyState(); }

  if (msg.type === 'unlock') {
    const st = await chrome.storage.local.get({ fails: 0, lockoutUntil: 0 });
    const managed = await getManaged();
    if (Date.now() < st.lockoutUntil) return { ok: false, error: 'Zu viele Fehlversuche – bitte später erneut.' };
    if (!managed.passwordSha256) return { ok: false, error: 'Kein Passwort per Richtlinie hinterlegt.' };

    const ok = (await sha256(SALT + (msg.password || ''))) === managed.passwordSha256.trim().toLowerCase();
    if (!ok) {
      const fails = st.fails + 1;
      await chrome.storage.local.set(
        fails >= MAX_FAILS ? { fails: 0, lockoutUntil: Date.now() + LOCKOUT_MS } : { fails }
      );
      return { ok: false, error: 'Falsches Passwort.' };
    }

    const maxMinutes = managed.maxUnlockMinutes || 60;
    const minutes = Math.min(Math.max(1, parseInt(msg.minutes, 10) || 30), maxMinutes);
    const until = Date.now() + minutes * 60000;
    await chrome.storage.local.set({ unlockUntil: until, fails: 0 });
    chrome.alarms.create('relock', { when: until });
    return applyState();
  }

  return { ok: false, error: 'Unbekannte Aktion' };
}
