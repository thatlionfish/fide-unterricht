import { el } from './el.js';
import { zeige } from './ansichten.js';
import { ladeVerzeichnis, ladeUebung, oeffneMitCode, freigaben, merkeFreigabe, vergissFreigabe } from './daten.js';

const buehne = document.querySelector('main');
const ton = new Audio();
const setze = (...k) => buehne.replaceChildren(...k);

// ---------- Unterricht: ferngesteuert vom Lehrerfenster ----------
function unterricht() {
  document.body.classList.add('live');
  const kanal = new BroadcastChannel('fide.unterricht');
  const sende = (typ, mehr = {}) => kanal.postMessage({ von: 'schueler', typ, bereit, ...mehr });
  let bereit = false, u = null, lauf = 0, letzter = null;

  async function uebung(paket) {
    if (u?.id !== paket.id || u.schluessel !== paket.schluessel) u = await ladeUebung(paket.id, paket.schluessel);
  }
  async function zeichne() {
    if (!bereit) return;
    if (!letzter) return setze(el('div.leer'));
    const meiner = letzter;
    await uebung(meiner.uebung);
    if (meiner === letzter) setze(zeige(meiner.ansicht, u));
  }
  async function spiele(m) {
    const n = ++lauf;
    try {
      await uebung(m.uebung);
      const quelle = await u.medium(m.ton);
      if (n !== lauf) return;
      ton.src = quelle;
      document.body.classList.add('spielt');
      await ton.play();
      if (n === lauf) sende('spielt', { nr: m.nr });
    } catch (f) {
      if (n !== lauf) return;
      document.body.classList.remove('spielt');
      sende('tonfehler', { nr: m.nr, grund: String(f.message || f) });
    }
    ton.onended = () => { if (n === lauf) { document.body.classList.remove('spielt'); sende('fertig', { nr: m.nr }); } };
  }
  const stopp = () => { lauf++; ton.pause(); document.body.classList.remove('spielt'); };

  kanal.onmessage = ({ data: m }) => {
    if (m.von !== 'lehrer') return;
    if (m.typ === 'zeige') { letzter = m; zeichne().catch(f => sende('fehler', { grund: String(f.message || f) })); }
    if (m.typ === 'spiele') spiele(m);
    if (m.typ === 'stopp') stopp();
    if (m.typ === 'hallo') sende('hallo');
  };
  setze(el('div.leer', el('button.start', { type: 'button', onclick: () => {
    // Der Klick gibt den Ton in Chrome für dieses Fenster frei.
    const stumm = new AudioContext(); stumm.resume(); bereit = true; sende('neu'); zeichne();
  } }, 'Unterricht starten')));
  sende('neu');
  addEventListener('pagehide', () => sende('weg'));
}

// ---------- Zu Hause: freigegebene Übungen ----------
const spieleHier = u => async name => {
  try { ton.src = await u.medium(name); await ton.play(); } catch { /* Klick auf einen anderen Satz */ }
};
async function uebungsseite(id) {
  const u = await ladeUebung(id, freigaben()[id]), spiele = spieleHier(u);
  const hoer = u.hoeren.map((h, i) => h.ton.length ? el('div.hoerstueck',
    el('button', { type: 'button', onclick: () => spiele(h.ton[0]) }, `Hören ${i + 1}`),
    h.bilder && zeige({ art: 'auswahl', nr: i }, u)) : null).filter(Boolean);
  setze(el('article.zuhause',
    el('button.zurueck', { type: 'button', onclick: () => { ton.pause(); start(); } }, 'Alle Übungen'),
    el('h1', u.titel), el('p.unter', u.untertitel),
    zeige({ art: 'wortschatz' }, u), zeige({ art: 'redemittel' }, u), zeige({ art: 'dialog', spiele }, u),
    el('section.blatt', el('h2', 'Bild'), zeige({ art: 'bild' }, u)),
    hoer.length ? el('section.blatt', el('h2', 'Hören'), hoer) : null));
  scrollTo(0, 0);
}
async function start(hinweis) {
  const v = await ladeVerzeichnis(), f = freigaben();
  const liste = await Promise.all(v.uebungen.map(async (e, i) => {
    if (f[e.id]) try {
      const u = await ladeUebung(e.id, f[e.id]);
      return el('li', el('button', { type: 'button', onclick: () => uebungsseite(e.id) }, u.titel, el('small', u.untertitel)));
    } catch { vergissFreigabe(e.id); }
    return el('li.zu', `Übung ${i + 1}`, el('small', 'noch nicht freigegeben'));
  }));
  const feld = el('input', { name: 'code', autocomplete: 'off', placeholder: 'Code', 'aria-label': 'Code' });
  setze(el('article.zuhause', el('h1', 'Deutsch sprechen'), el('p.unter', 'Übungen für den fide-Test'),
    hinweis && el('p.hinweis', { role: 'alert' }, hinweis), el('ul.uebungen', liste),
    el('form.code', { onsubmit: async ev => {
      ev.preventDefault();
      const knopf = ev.target.querySelector('button'); knopf.disabled = true;
      for (const e of v.uebungen) try { merkeFreigabe(e.id, await oeffneMitCode(e.id, feld.value)); return uebungsseite(e.id); } catch { /* nächste */ }
      start('Dieser Code passt nicht. Schau noch einmal genau hin.');
    } }, feld, el('button', 'Öffnen'))));
}

if (new URLSearchParams(location.search).has('live')) unterricht();
else {
  const h = new URLSearchParams(location.hash.slice(1)), id = h.get('u'), code = h.get('c');
  if (id && code) {
    history.replaceState(null, '', location.pathname);
    oeffneMitCode(id, code).then(k => { merkeFreigabe(id, k); return uebungsseite(id); })
      .catch(() => start('Dieser Link funktioniert nicht mehr. Bitte frag nach einem neuen.'));
  } else start().catch(() => setze(el('p.hinweis', 'Die Seite konnte nicht geladen werden. Bitte lade sie neu.')));
}
