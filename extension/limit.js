async function show() {
  const s = await chrome.runtime.sendMessage({ type: 'status' });
  const title = document.getElementById('title');
  const text = document.getElementById('text');
  if (s.reason === 'limit') {
    title.textContent = '⏰ YouTube-Zeit für heute aufgebraucht';
    text.textContent = `Heute genutzt: ${Math.round(s.usedSec / 60)} Minuten. Morgen geht es weiter.`;
  } else if (s.reason === 'manual') {
    title.textContent = '⛔ YouTube ist gerade gesperrt';
    text.textContent = 'Die Eltern haben YouTube vorübergehend gesperrt.';
  } else if (s.reason === 'hours') {
    title.textContent = '🌙 YouTube ist jetzt nicht erlaubt';
    text.textContent = `Erlaubte Zeit: ${s.allowedHours} Uhr.`;
  } else {
    title.textContent = '✅ YouTube ist wieder verfügbar';
    text.textContent = '';
  }
  document.getElementById('back').hidden = Boolean(s.reason);
}
show();
setInterval(show, 30000);
