// Alles, was Schülerinnen und Schüler sehen. Fragen und Texte kommen nur, wenn die Lehrperson sie beim Üben einblendet.
import { el } from './el.js';
import { zeichne } from './bilder.js';

const wortschatz = u => el('section.blatt', el('h2', 'Wortschatz'), el('dl.worte', u.einstieg.wortschatz.map(w =>
  el('div', el('dt', w.wort), el('dd', w.satz)))));
const redemittel = (u, nur) => el('section.blatt', el('h2', 'Redemittel'), el('div.redemittel', u.einstieg.redemittel
  .filter(r => !nur || nur.includes(r.titel)).map(r => el('div', el('h3', r.titel), el('ul', r.saetze.map(x => el('li', x)))))));
const dialog = (u, { zeile, spiele } = {}) => el('section.blatt.dialog', el('h2', u.einstieg.dialog.titel),
  u.einstieg.dialog.zeilen.map((z, i) => el(`p.${i === zeile ? 'an' : 'zeile'}`, el('span.wer', z.wer),
    spiele ? el('button.satz', { type: 'button', onclick: () => spiele(z.ton) }, z.text) : el('span', z.text))));
function bild(u) {
  if (!u.bild) return el('div.leer');
  const b = el('img.gross', { alt: 'Bild zum Beschreiben' });
  u.medium(u.bild).then(a => { b.src = a; }, () => { b.alt = 'Das Bild konnte nicht geladen werden.'; });
  return b;
}
const auswahl = (u, { nr }) => el('div.auswahl', u.hoeren[nr].bilder.map((k, i) =>
  el('figure', zeichne(k, u), el('figcaption', 'abc'[i]))));
const nurHoeren = () => el('div.nurhoeren', el('span.wellen', { 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('i'), el('i')));
const themen = (u, { gewaehlt }) => el('div.themen', u.themen.map((t, i) =>
  el(`p.${gewaehlt == null ? 'thema' : i === gewaehlt ? 'thema.an' : 'thema.weg'}`, t)));

/** z = {art, …} → Element. Unbekanntes ergibt eine ruhige leere Seite. */
export function zeige(z, u) {
  const f = { wortschatz, redemittel: (a, b) => redemittel(a, b.nur), dialog, bild, auswahl, nurhoeren: nurHoeren, themen }[z?.art];
  const sicht = f && f(u, z);
  if (z?.text) return el('div.mittext', sicht, el('p.text', { 'aria-live': 'polite' }, z.text));
  return sicht || el('div.leer');
}
