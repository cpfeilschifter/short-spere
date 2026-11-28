const $ = id => document.getElementById(id);
const send = msg => chrome.runtime.sendMessage(msg);
const fmt = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const min = s => Math.round(s / 60);

async function render() {
  const s = await send({ type: 'status' });

  $('status').className = 'status ' + (s.unlocked ? 'off' : 'on');
  $('status').textContent = s.freeMode ? 'Alles freigegeben (Home Assistant)'
    : s.unlocked ? `Alles freigegeben bis ${fmt(s.unlockUntil)} Uhr`
    : s.reason === 'manual' ? 'YouTube ist gerade gesperrt.'
    : s.reason === 'limit' ? 'YouTube-Zeit für heute aufgebraucht.'
    : s.reason === 'hours' ? `YouTube nur ${s.allowedHours} Uhr erlaubt.`
    : 'Shorts sind gesperrt.';

  const info = [];
  if (s.limitSec !== null) info.push(`Heute: ${min(s.usedSec)} von ${min(s.limitSec)} Min. genutzt`);
  if (s.bonusMinutes) info.push(`inkl. ${s.bonusMinutes} Min. Extrazeit`);
  if (s.allowedHours) info.push(`Erlaubt: ${s.allowedHours} Uhr`);
  if (s.haConfigured) info.push(s.haError ? `Home Assistant nicht erreichbar (${s.haError})`
    : s.haOkAt ? `Home Assistant verbunden (${fmt(s.haOkAt)})` : 'Home Assistant: verbinde …');
  $('info').textContent = info.join(' · ');

  $('lock').classList.toggle('hidden', !s.unlocked || s.freeMode);
  $('unlockForm').classList.toggle('hidden', s.unlocked || !s.hasPassword);
  if (!s.hasPassword && !s.unlocked) $('err').textContent = 'Kein Eltern-Passwort per Richtlinie gesetzt.';

  const sel = $('minutes');
  sel.innerHTML = '';
  for (const m of [15, 30, 60, 120, 240]) {
    if (m > s.maxMinutes) continue;
    sel.add(new Option(`${m} Minuten`, m));
  }
  if (!sel.options.length) sel.add(new Option(`${s.maxMinutes} Minuten`, s.maxMinutes));
}

$('unlock').addEventListener('click', async () => {
  const r = await send({ type: 'unlock', password: $('pw').value, minutes: $('minutes').value });
  $('pw').value = '';
  $('err').textContent = r.ok ? '' : r.error;
  render();
});
$('pw').addEventListener('keydown', e => { if (e.key === 'Enter') $('unlock').click(); });
$('lock').addEventListener('click', async () => { await send({ type: 'lock' }); render(); });

render();
