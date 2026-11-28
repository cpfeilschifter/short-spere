// Passt Titel, Maskottchen und Text an den Sperrgrund an
const VARIANTS = {
  limit: [
    { m: '🪫', t: 'Akku leer!', s: 'Deine YouTube-Zeit für heute ist aufgebraucht. Morgen ist sie wieder voll geladen.' },
    { m: '🍿', t: 'Popcorn alle!', s: 'Für heute ist Schluss mit YouTube – morgen gibt’s Nachschub.' },
    { m: '🦥', t: 'YouTube hält Mittagsschlaf', s: 'Deine Minuten für heute sind verbraucht. Zeit für echtes Abenteuer!' }
  ],
  manual: [
    { m: '🛑', t: 'Pause-Knopf gedrückt!', s: 'Die Eltern-Zentrale hat YouTube kurz angehalten.' },
    { m: '🐻', t: 'YouTube im Winterschlaf', s: 'Gerade ist YouTube aus. Frag Mama oder Papa, wann es weitergeht.' },
    { m: '🚧', t: 'Baustelle: YouTube gesperrt', s: 'Hier wird gerade nicht geguckt. Bitte später wiederkommen!' }
  ],
  hours: [
    { m: '😴', t: 'YouTube schläft', s: 'Gerade ist keine YouTube-Zeit.' },
    { m: '🌙', t: 'Psst … YouTube träumt', s: 'Außerhalb der YouTube-Zeiten ist hier Funkstille.' }
  ],
  ok: [
    { m: '🎉', t: 'YouTube ist wieder da!', s: 'Viel Spaß – und denk an deine Minuten.' }
  ]
};

let shownReason = null;

async function show() {
  const s = await chrome.runtime.sendMessage({ type: 'status' });
  const reason = s.reason || 'ok';
  if (reason !== shownReason) {
    const list = VARIANTS[reason] || VARIANTS.ok;
    const v = list[Math.floor(Math.random() * list.length)];
    document.getElementById('mascot').textContent = v.m;
    document.getElementById('title').textContent = v.t;
    document.getElementById('text').textContent = v.s;
    document.title = v.t;
    shownReason = reason;
  }
  const hint = document.getElementById('hint');
  if (reason === 'limit') hint.textContent = `Heute geschaut: ${Math.round(s.usedSec / 60)} Minuten.`;
  else if (reason === 'hours') hint.textContent = `YouTube-Zeit ist ${s.allowedHours} Uhr.`;
  else hint.textContent = '';
  document.getElementById('back').classList.toggle('hidden', reason !== 'ok');
  // Eigenes Schild-Bild (mascot.png) bei Zeitlimit und Eltern-Sperre zeigen
  const sign = document.getElementById('sign');
  const useSign = (reason === 'limit' || reason === 'manual') && sign.naturalWidth > 0;
  sign.classList.toggle('hidden', !useSign);
  document.body.classList.toggle('sign-mode', useSign);
}

document.getElementById('sign').addEventListener('load', show);
show();
setInterval(show, 30000);
