// Zufällige Sprüche, Ideen und Witze für die Sperrseiten
const IDEAS = [
  'Bau aus Lego das verrückteste Fahrzeug der Welt 🚀',
  'Fordere Mama oder Papa zu einer Runde Uno heraus 🃏',
  'Geh raus und finde den coolsten Stein in der Straße 🪨',
  'Mal ein Monster mit sieben Armen und Turnschuhen 🎨',
  'Mach 20 Hampelmänner – schaffst du es in 30 Sekunden? 🤸',
  'Lies ein Kapitel in deinem Lieblingsbuch 📖',
  'Erfinde einen eigenen Witz und erzähl ihn beim Abendessen 🤡',
  'Bau eine Höhle aus Decken und Kissen 🏕️',
  'Falte einen Papierflieger und mach einen Weitflug-Rekord ✈️',
  'Räum dein Zimmer in Rekordzeit auf (Eltern lieben das) 🧹',
  'Lern einen Zaubertrick und führ ihn vor 🎩',
  'Mach ein Foto vom lustigsten Wolkengesicht ☁️',
  'Spiel eine Runde Schach oder Mühle ♟️',
  'Back mit jemandem Pfannkuchen 🥞',
  'Schreib eine Geheimbotschaft mit Zitronensaft 🍋',
  'Bau einen Parcours im Garten oder Flur 🏃'
];

const JOKES = [
  'Was macht ein Pirat am Computer? – Er drückt die Enter-Taste! 🏴‍☠️',
  'Warum können Geister so schlecht lügen? – Weil man durch sie hindurchsieht. 👻',
  'Was ist grün und klopft an die Tür? – Ein Klopfsalat! 🥬',
  'Treffen sich zwei Magnete. Sagt der eine: „Was soll ich heute bloß anziehen?“ 🧲',
  'Was sitzt auf einem Baum und winkt? – Ein Huhu! 🦉',
  'Warum hat der Mathebuch-Junge so schlechte Laune? – Er hat zu viele Probleme. 📚',
  'Was ist ein Keks unter einem Baum? – Ein schattiges Plätzchen. 🍪',
  'Wie nennt man einen Bumerang, der nicht zurückkommt? – Stock. 🪃',
  'Was macht ein Clown im Büro? – Faxen! 📠',
  'Welcher Bus fährt über den Ozean? – Kolumbus! ⛵'
];

const FLOATERS = ['⭐', '🎈', '🍕', '🚀', '🦖', '🎮', '🌈', '⚽', '🐙', '🍩'];

const pick = (arr, not) => {
  let x;
  do { x = arr[Math.floor(Math.random() * arr.length)]; } while (arr.length > 1 && x === not);
  return x;
};

function startFloaters() {
  const box = document.querySelector('.floaters');
  if (!box) return;
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('span');
    s.textContent = pick(FLOATERS);
    s.style.left = Math.random() * 100 + 'vw';
    s.style.animationDuration = 9 + Math.random() * 10 + 's';
    s.style.animationDelay = -Math.random() * 15 + 's';
    s.style.fontSize = 24 + Math.random() * 26 + 'px';
    box.appendChild(s);
  }
}

function setupBoxes() {
  const idea = document.getElementById('idea');
  const joke = document.getElementById('joke');
  if (idea) idea.textContent = pick(IDEAS);
  if (joke) joke.textContent = pick(JOKES);
  const again = document.getElementById('again');
  if (again) again.addEventListener('click', () => {
    idea.textContent = pick(IDEAS, idea.textContent);
    joke.textContent = pick(JOKES, joke.textContent);
    for (const el of [idea, joke]) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  });
}

startFloaters();
setupBoxes();

