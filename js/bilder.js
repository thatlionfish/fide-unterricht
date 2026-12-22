// Antwortbilder als Zeichnung. Gleiche Kürzel wie in LearnwithLeoni:
// clock:18:30 · cal:5,19@3 · week:Di,Sa · price:4.50 · text:500 g · dazu bild:datei.webp
import { el } from './el.js';
const NS = 'http://www.w3.org/2000/svg';
const INK = '#5a4a3f', HELL = '#fffaf0', AKZENT = '#e0c79f', LINIE = '#d5c7b2';
function s(name, attr, ...kinder) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  e.append(...kinder); return e;
}
const t = (x, y, g, inhalt, fett = 700) => s('text', { x, y, 'font-size': g, 'font-weight': fett, 'text-anchor': 'middle',
  'dominant-baseline': 'central', fill: INK, 'font-family': 'Nunito, sans-serif' }, inhalt);
const bild = (name, ...k) => s('svg', { viewBox: '0 0 320 200', role: 'img', 'aria-label': name }, ...k);
const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

function uhr(v) {
  const [h, m = 0] = v.split(':').map(Number), c = [160, 82], r = 70, k = [];
  const p = (a, d) => [c[0] + Math.sin(a) * d, c[1] - Math.cos(a) * d];
  const l = (a, d1, d2, w) => { const [x1, y1] = p(a, d1), [x2, y2] = p(a, d2);
    return s('line', { x1, y1, x2, y2, stroke: INK, 'stroke-width': w, 'stroke-linecap': 'round' }); };
  k.push(s('circle', { cx: c[0], cy: c[1], r, fill: HELL, stroke: INK, 'stroke-width': 3 }));
  for (let i = 0; i < 12; i++) k.push(l(i * Math.PI / 6, r * (i % 3 ? .86 : .78), r * .92, i % 3 ? 2 : 3));
  k.push(l(((h % 12) + m / 60) * Math.PI / 6, 0, r * .5, 6), l(m * Math.PI / 30, 0, r * .74, 4));
  return bild(`Uhr ${v}`, ...k, t(160, 178, 26, `${String(h).padStart(2, 0)}:${String(m).padStart(2, 0)}`));
}
function woche(v) {
  const an = v.split(',').map(x => x.trim());
  return bild(`Wochentag ${v}`, ...TAGE.flatMap((d, i) => { const x = 13 + i * 42, ja = an.includes(d);
    return [s('rect', { x, y: ja ? 62 : 72, width: 40, height: ja ? 76 : 56, rx: 7, fill: ja ? AKZENT : HELL, stroke: ja ? INK : LINIE, 'stroke-width': ja ? 3 : 1.5 }),
      t(x + 20, 100, ja ? 23 : 18, d, ja ? 700 : 500)]; }));
}
function kalender(v) {
  const [tage, start = 1] = v.split('@'), an = tage.split(',').map(Number), k = [], z = 28;
  const zeilen = Math.ceil((+start + 31) / 7), x0 = 160 - 3.5 * z, h = Math.min(z, 176 / (zeilen + 1));
  for (let r = 0; r <= zeilen; r++) for (let c = 0; c < 7; c++) {
    const n = r ? (r - 1) * 7 + c - start + 1 : 0, gut = n > 0 && n < 32, ja = gut && an.includes(n);
    k.push(s('rect', { x: x0 + c * z, y: 12 + r * h, width: z, height: h, fill: r ? (ja ? AKZENT : HELL) : '#f1e8d9', stroke: LINIE }));
    if (!r || gut) k.push(t(x0 + (c + .5) * z, 12 + (r + .5) * h, 13, r ? String(n) : TAGE[c], ja || !r ? 700 : 500));
  }
  return bild(`Kalender, Tag ${tage}`, ...k);
}
const preis = v => bild(`${v} Franken`,
  s('path', { d: 'M62 52h190a10 10 0 0 1 10 10v76a10 10 0 0 1-10 10H62L30 100Z', fill: HELL, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }),
  s('circle', { cx: 62, cy: 100, r: 7, fill: AKZENT, stroke: INK, 'stroke-width': 2.5 }), t(164, 80, 19, 'CHF', 500), t(164, 114, 42, v, 700));
const schrift = v => bild(v, s('rect', { x: 50, y: 50, width: 220, height: 100, rx: 12, fill: HELL, stroke: INK, 'stroke-width': 3 }), t(160, 100, 36, v, 700));

/** Beschreibung für die Lehrerseite */
export function benennen(k) {
  const i = k.indexOf(':'), v = k.slice(i + 1);
  return { week: v, clock: `${v} Uhr`, cal: `Tag ${v.split('@')[0]}`, price: `CHF ${v}`, text: v }[k.slice(0, i)] ?? '';
}
export function zeichne(kuerzel, u) {
  const i = kuerzel.indexOf(':'), art = kuerzel.slice(0, i), v = kuerzel.slice(i + 1);
  if (art === 'bild') {
    const b = el('img', { alt: '' });
    u.medium(v).then(a => { b.src = a; }, () => { b.alt = 'Bild fehlt'; });
    return b;
  }
  const f = { clock: uhr, week: woche, cal: kalender, price: preis, text: schrift }[art];
  if (!f) throw new Error(`Unbekanntes Bild: ${kuerzel}`);
  return f(v);
}
