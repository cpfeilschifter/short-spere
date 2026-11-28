// Blendet Shorts aus, leitet zu Sperrseiten um und meldet aktive YouTube-Nutzung.
const BLOCKED = chrome.runtime.getURL('blocked.html');
const LIMIT = chrome.runtime.getURL('limit.html');
let state = { unlocked: false, shortsFree: false, reason: null };
let known = false; // erst umleiten, wenn der Zustand vom Hintergrund bekannt ist

function apply() {
  document.documentElement.classList.toggle('sb-on', !state.shortsFree);
  if (!known) return;
  if (state.reason) return location.replace(LIMIT);
  if (!state.shortsFree && location.pathname.startsWith('/shorts')) location.replace(BLOCKED);
}

// Zählt als Nutzung: Tab sichtbar ODER ein Video läuft (auch im Hintergrund)
function watching() {
  return document.visibilityState === 'visible' ||
    [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended);
}

async function beat() {
  try {
    const r = await chrome.runtime.sendMessage({ type: watching() ? 'heartbeat' : 'status' });
    if (r && r.ok) { state = r; known = true; apply(); }
  } catch { /* Erweiterung wird gerade neu geladen */ }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.unlockUntil || changes.haConfig)) beat();
});
document.addEventListener('visibilitychange', beat);
document.addEventListener('yt-navigate-start', apply);
document.addEventListener('yt-navigate-finish', apply);

let lastUrl = location.href;
setInterval(() => {
  if (location.href !== lastUrl) { lastUrl = location.href; apply(); }
}, 250);
setInterval(beat, 15000);

apply();
beat();
