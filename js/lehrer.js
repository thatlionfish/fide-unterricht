import { el } from './el.js';
import { zeichne as antwortbild, benennen } from './bilder.js';
import { lehrerSchluessel, oeffneAlsLehrer, ladeVerzeichnis } from './daten.js';
import { KRITERIEN, auswerten, vorschlaege, feedbacktext } from './bewertung.js';

const wurzel = document.querySelector('#app');
const kanal = new BroadcastChannel('fide.unterricht');
const SITZUNG = 'fide.lehrer', NOTIZEN = 'fide.notizen';
const lies = (k, sonst) => { try { return JSON.parse(localStorage.getItem(k)) ?? sonst; } catch { return sonst; } };

let uebungen = [], x = null;            // x = aktuelle Übung
let schritt = 'einstieg', modus = 'ueben', kuerzel = lies('fide.kuerzel', '');
let stand = leer(), ansicht = { art: 'leer' }, gehoert = {}, spielNr = 0, laeuft = null, tonmeldung = '';
let gesehen = 0, bereit = false, uhr = { an: 0, summe: 0 }, zufall = 0, offen = null;
let zurueck = null;                     // Ansicht, die nach „Ausblenden“ wieder kommt
function leer() { return { punkte: {}, wahl: {}, notiz: {}, fb: {}, thema: null }; }

// ---------- Speichern: nur in diesem Browser ----------
function laden() { stand = { ...leer(), ...(lies(NOTIZEN, {})[kuerzel]?.[x.id] ?? {}) }; }
function sichern() {
  const a = lies(NOTIZEN, {}); (a[kuerzel] ??= {})[x.id] = stand;
  localStorage.setItem(NOTIZEN, JSON.stringify(a));
}

// ---------- Verbindung zum Schülerfenster ----------
const paket = () => ({ id: x.id, schluessel: x.schluessel });
const sende = (typ, m = {}) => kanal.postMessage({ von: 'lehrer', typ, ...m });
function zeige(a) { ansicht = a; if (x) sende('zeige', { ansicht: a, uebung: paket() }); male(); }
function spiele(ton, nr) {
  if (!verbunden() || !bereit) { tonmeldung = 'Der Ton braucht das Schülerfenster. Öffne es und klick dort auf „Unterricht starten“.'; return male(); }
  tonmeldung = ''; laeuft = { ton, hoer: nr, nr: ++spielNr };
  sende('spiele', { ton, nr: spielNr, uebung: paket() }); male();
}
function stopp() { laeuft = null; sende('stopp'); male(); }
const verbunden = () => Date.now() - gesehen < 5000;
kanal.onmessage = ({ data: m }) => {
  if (m.von !== 'schueler') return;
  const vorher = verbunden() && bereit;
  gesehen = m.typ === 'weg' ? 0 : Date.now(); bereit = m.bereit && m.typ !== 'weg';
  if (m.typ === 'neu' && x) sende('zeige', { ansicht, uebung: paket() });
  if (m.nr === laeuft?.nr) {
    if (m.typ === 'spielt' && laeuft.hoer != null) { gehoert[laeuft.hoer] = (gehoert[laeuft.hoer] ?? 0) + 1; male(); }
    if (m.typ === 'fertig') { laeuft = null; male(); }
    if (m.typ === 'tonfehler') { laeuft = null; tonmeldung = 'Der Ton startet nicht. Klick einmal ins Schülerfenster und versuch es noch einmal.'; male(); }
  }
  if (m.typ === 'fehler') { tonmeldung = `Das Schülerfenster meldet: ${m.grund}`; male(); }
  if (vorher !== (verbunden() && bereit)) kopfzeile();
};
setInterval(() => { sende('hallo'); if (x) kopfzeile(); }, 1500);

// ---------- Bausteine ----------
const knopf = (text, onclick, art = '') => el(`button${art && '.' + art}`, { type: 'button', onclick }, text);
const sprich = t => el('p.sprich', t);                       // zum Vorlesen, grösser
/** Text mit Knopf, der ihn beim Schüler einblendet. Nur beim Üben, in der Prüfung sind Fragen mündlich. */
const mitKnopf = (text, inhalt = el('p', text), dazu = SCHRITTE[schritt].start(), danach = SCHRITTE[schritt].start()) => {
  if (modus !== 'ueben') return inhalt;
  const an = ansicht.text === text;
  return el('div.zeile', inhalt, el(`button.zeig${an ? '.an' : ''}`, { type: 'button', 'aria-label': `${an ? 'Ausblenden' : 'Zeigen'}: ${text}`,
    onclick: () => { if (an) return zeige(zurueck); zurueck = danach; zeige({ ...dazu, text }); } }, an ? 'Ausblenden' : 'Zeigen'));
};
const frag = (text, ...mehr) => mitKnopf(text, sprich(text), ...mehr);
const punkt = (name, ...k) => k.flat(3).some(Boolean) && el('div.punkt', el('span.name', name), el('div', k));
const block = (...k) => el('section.block', k);
const liste = k => el('ul', k.map(t => el('li', t)));
const ueben = f => modus === 'ueben' && f();
const zeigen = (text, a) => knopf(text, () => zeige(a), JSON.stringify(a) === JSON.stringify(ansicht) ? 'aktiv' : '');
/** Kriterien zum Aufklappen. Offen ist immer nur eines, nach dem Bewerten kommt das nächste. */
function skalen(ids) {
  const auf = offen ?? ids.find(id => stand.punkte[id] == null);
  return ids.map(id => {
    const k = KRITERIEN[id], p = stand.punkte[id], ist = id === auf;
    return el('div.skala', el('button.kopf', { type: 'button', 'aria-expanded': String(ist), onclick: () => { offen = ist ? '' : id; male(); } },
      el('span', k.name), el('span', p == null ? 'offen' : `${p} von ${k.max}`)),
    ist && el('div.stufen', k.stufen.map((s, i) => el('button', { type: 'button', 'aria-pressed': String(p === i),
      onclick: () => { if (p === i) delete stand.punkte[id]; else { stand.punkte[id] = i; offen = null; } sichern(); male(); } }, el('span', i), el('span', s)))));
  });
}
const notiz = () => el('label.notiz', 'Notizen', el('textarea', { rows: 5, value: stand.notiz[schritt] ?? '',
  placeholder: 'Gute Sätze, Fehler, Wörter', oninput: e => { stand.notiz[schritt] = e.target.value; sichern(); } }));

// ---------- Schritte ----------
const L = () => x.lehrer;
const themenAnsicht = () => ({ art: 'themen', ...(stand.thema != null && { gewaehlt: stand.thema }) });
const frageblock = f => {
  const dazu = schritt === 'b1' ? { art: 'leer' } : undefined;   // die Themen wären neben der Frage zu viel
  return el('section.block.frage', punkt(f.art ?? 'Frage', frag(f.frage, dazu)),
    f.nachfragen && punkt('Nachfragen', f.nachfragen.map(n => mitKnopf(n, undefined, dazu))), ueben(() => f.hilfe && punkt('Hilfe', mitKnopf(f.hilfe, undefined, dazu))), punkt('Erwartet', f.erwartet));
};
/** Abspielen mit Zähler. nr ist der Platz im Hörteil oder 'lang'. */
const aufnahme = (nr, ton, auf, fehlt) => { const an = laeuft?.hoer === nr, mal = gehoert[nr] ?? 0; return [
  ton.length ? (an ? knopf('Stopp', stopp, 'aktiv') : el('button.haupt', { type: 'button', disabled: modus === 'pruefung' && mal >= 2,
    onclick: () => { if (ansicht.nr !== nr) ansicht = auf; sende('zeige', { ansicht, uebung: paket() }); spiele(ton[(kuerzel.length + (+nr || 0)) % ton.length], nr); } }, 'Abspielen')) : null,
  el('small', ton.length ? (mal ? `${mal}-mal gehört` : 'noch nicht gehört') : `Aufnahme fehlt noch. ${fehlt}`)]; };
/** Training: längeres Gespräch mit mehreren Fragen. Gibt es bei fide nicht, zählt darum nie zur Bewertung. */
function langteil() {
  const g = L().lang, auf = { art: 'nurhoeren', nr: 'lang' };
  return [block(punkt('Ablauf', 'Training, schwerer als fide: Ein so langes Gespräch kommt in der fide-Prüfung nicht vor und zählt nicht zum Ergebnis. Lies zuerst Situation und Fragen vor, dann das ganze Gespräch hören, dann antworten.')),
    block(punkt('Situation', frag(g.situation, auf, auf)), punkt('Aufnahme', el('div.reihe', aufnahme('lang', g.ton, auf, 'Lies das Gespräch vor, mit einer Pause zwischen den Rollen.')))),
    g.fragen.map((f, i) => el('section.block', punkt(`Frage ${i + 1}`, frag(f.frage, auf, auf)), punkt('Lösung', f.antwort))),
    block(g.zeilen.map(z => el('div.dialogzeile', el('span.name', z.wer), mitKnopf(z.text, undefined, auf, auf))))];
}
function hoerteil(niveau) {
  return L().hoeren.map((h, i) => ({ h, i })).filter(o => o.h.niveau === niveau).map(({ h, i }) => {
    const auf = h.bilder ? { art: 'auswahl', nr: i } : { art: 'nurhoeren', nr: i };
    const setze = (p, w) => { stand.punkte[`h${i}`] = p; if (w != null) stand.wahl[i] = w; sichern(); male(); };
    return el('section.block.hoertext', punkt('Situation', frag(h.situation, auf, auf)), punkt('Frage', frag(h.frage, auf, auf)),
      punkt('Aufnahme', el('div.reihe',
        h.bilder && zeigen('Bilder zeigen', auf),
        aufnahme(i, h.ton, auf, h.bilder ? 'Zeig die Bilder und lies den Text vor.' : 'Lies den Text vor.'))),
      punkt('Text', mitKnopf(h.text, undefined, auf, auf)), punkt('Lösung', h.antwort), punkt('Falle', h.falle),
      h.bilder ? punkt('Antwort', el('div.wahl', h.bilder.map((b, j) => el(`button${j === h.richtig ? '.richtig' : ''}`, { type: 'button',
        'aria-pressed': String(stand.wahl[i] === j), 'aria-label': `Antwort ${'abc'[j]} ${benennen(b)}`, onclick: () => setze(j === h.richtig ? 1 : 0, j) },
        antwortbild(b, x.schueler), el('span', 'abc'[j])))))
        : punkt('Punkte', el('div.reihe', [0, 1, 2].map(p => el('button', { type: 'button', 'aria-pressed': String(stand.punkte[`h${i}`] === p), onclick: () => setze(p) }, p)), el('small', h.teil))));
  });
}
/** Fehlt das Bild noch, steht hier, was darauf zu sehen wäre. */
const bildfehlt = () => !x.schueler.bild && block(punkt('Bild fehlt noch', el('p', 'Beschreib die Szene kurz mündlich, dann geht die Aufgabe trotzdem.'), mitKnopf(L().bild.szene)));
const redegruppen = () => x.schueler.einstieg.redemittel.map(r => r.titel).filter(t => ['Verschieben', 'Nachfragen'].includes(t));
const SCHRITTE = {
  einstieg: { name: 'Einstieg', start: () => ({ art: 'leer' }), punkte: [], inhalt: () => {
    const d = x.schueler.einstieg.dialog;
    return [block(punkt('Zeigen', el('div.reihe', zeigen('Wortschatz', { art: 'wortschatz' }), zeigen('Redemittel', { art: 'redemittel' }), d && zeigen('Dialog', { art: 'dialog' })))),
      d && block(d.zeilen.map((z, i) => el('div.dialogzeile', el('span.name', z.wer), el('span', z.text), knopf(laeuft?.ton === z.ton ? 'Stopp' : 'Abspielen', () => {
        if (laeuft?.ton === z.ton) return stopp();
        ansicht = { art: 'dialog', zeile: i }; sende('zeige', { ansicht, uebung: paket() }); spiele(z.ton); })))),
      block(punkt('Gut zu wissen', L().einstiegLehrer.map(t => el('p', t))))];
  } },
  bild: { name: 'Bild', start: () => ({ art: 'bild' }), punkte: ['bild'], inhalt: () => [bildfehlt(), L().bild.fragen.map(frageblock), block(punkt('Beispiel', mitKnopf(L().bild.loesung)))] },
  telefonat: { name: 'Telefonat', start: () => ({ art: 'bild' }), punkte: ['telefon'], inhalt: () => { const t = L().telefonat; return [bildfehlt(),
    block(punkt('Aufgabe', frag(t.auftrag), t.auftragFrau && el('details', { open: ansicht.text === t.auftragFrau }, el('summary', 'Variante für Frauen'), frag(t.auftragFrau)))),
    block(punkt('Deine Rolle', t.rolle), punkt('Abnehmen', frag(t.abnehmen)), t.schritte.map(s => punkt(s.was, frag(s.text)))),
    block(punkt('Geht', liste(t.termine.geht)), punkt('Geht nicht', liste(t.termine.gehtNicht))),
    block(punkt('Überraschung', frag(t.unerwartet[zufall % t.unerwartet.length]), el('div.reihe', knopf('Andere Nachfrage', () => { zufall++; male(); })))),
    ueben(() => block(punkt('Hilfe', el('div.reihe', zeigen('Redemittel zeigen', { art: 'redemittel', nur: redegruppen() }), zeigen('Zurück zum Bild', { art: 'bild' })), liste(t.hilfe.slice(0, 2))))),
    block(punkt('Gelungen', liste(t.gelungen)))]; } },
  gespraech: { name: 'Drei Fragen', start: () => ({ art: 'leer' }), punkte: ['gespraech', 'a2wort', 'a2korrekt', 'a2fluss'], inhalt: () => L().gespraech.map(frageblock) },
  b1: { name: 'B1: Thema', start: themenAnsicht, punkte: ['b1f1', 'b1f2', 'b1f3', 'b1f4', 'b1wort', 'b1korrekt', 'b1fluss'], inhalt: () => [
    block(punkt('Auswahl', sprich(L().b1.einleitung), el('div.reihe', L().b1.themen.map((t, i) => el('button', { type: 'button', 'aria-pressed': String(stand.thema === i),
      onclick: () => { stand.thema = stand.thema === i ? null : i; sichern(); zeige(themenAnsicht()); } }, t.titel))))),
    stand.thema == null ? block(punkt('Danach', 'Klick das gewählte Thema an, dann erscheinen die vier Fragen.')) : L().b1.themen[stand.thema].fragen.map(frageblock)] },
  hoerenA2: { name: 'Hören A2', start: () => ({ art: 'leer' }), punkte: [], inhalt: () => [block(punkt('Ablauf', 'Situation, Frage, Aufnahme, Frage noch einmal. Ein zweites Mal hören ist erlaubt.')), hoerteil('A2')] },
  hoerenB1: { name: 'Hören B1', start: () => ({ art: 'leer' }), punkte: [], inhalt: () => [block(punkt('Ablauf', 'Situation, Frage, Aufnahme, Frage noch einmal. Ohne Bilder, die Person antwortet frei. Ein zweites Mal hören ist erlaubt.')), hoerteil('B1')] },
  hoerenLang: { name: 'Hören lang', start: () => ({ art: 'leer' }), punkte: [], inhalt: langteil },
  ergebnis: { name: 'Ergebnis', start: () => ({ art: 'leer' }), punkte: [], inhalt: ergebnis },
};
/** Schritte, zu denen die Übung nichts hat, fehlen in der Leiste. Das Training gehört nicht in die Prüfung. */
const gibt = k => k === 'hoerenA2' ? L().hoeren.some(h => h.niveau === 'A2') : k === 'hoerenLang' ? !!L().lang && modus === 'ueben' : true;
function ergebnis() {
  const e = auswerten(stand.punkte, L().hoeren), f = stand.fb;
  const vorschau = el('pre.vorschau', feedbacktext(f, x.schueler.titel));
  const feld = (k, name) => el('label', name, el('textarea', { rows: 2, value: f[k] ?? '', oninput: ev => { f[k] = ev.target.value; sichern(); vorschau.textContent = feedbacktext(f, x.schueler.titel); } }));
  const notizen = Object.entries(stand.notiz).filter(([, t]) => t.trim());
  return [
    block(punkt('Niveau', sprich(e.niveau ? `ungefähr ${e.niveau}` : 'noch nicht vollständig'),
      el('p', e.niveau ? `${e.prozent.toLocaleString('de-CH')} %. A2 ab 43 %, B1 ab 79 %.` : `${e.offen.length} Bewertungen fehlen noch.`)),
      punkt('Sprechen A2', `${e.a2} von 18`), punkt('Sprechen B1', `${e.b1} von 24`), punkt('Hören', `${e.h} von ${e.hMax}`),
      punkt('Hinweis', el('small', `Annäherung, kein offizielles Resultat. ${L().hoeren.some(h => h.niveau === 'A2') ? 'Hier sind es 6 Hörtexte, in der Prüfung 12.' : 'Hier gibt es nur Hörtexte auf B1, in der Prüfung kommen 6 auf A2 dazu.'}`))),
    notizen.length > 0 && block(notizen.map(([s, t]) => punkt(SCHRITTE[s]?.name, t))),
    block(punkt('Feedback', el('div.felder', feld('stark1', 'Stärke 1'), feld('stark2', 'Stärke 2'), feld('gesagt', 'Gesagt'), feld('besser', 'Besser'), feld('naechst', 'Nächster Schritt')),
      el('div.reihe', knopf('Vorschlag aus der Bewertung', () => { const v = vorschlaege(stand.punkte);
        f.stark1 = v.stark[0] ?? f.stark1; f.stark2 = v.stark[1] ?? f.stark2; f.naechst = v.naechst || f.naechst; sichern(); male(); }))),
      punkt('Text', vorschau, el('div.reihe', kopieren('Feedback kopieren', () => feedbacktext(f, x.schueler.titel))))),
    block(punkt('Freigeben', freigabe()))];
}
const kopieren = (text, was) => { const b = knopf(text, async () => {
  try { await navigator.clipboard.writeText(was()); b.textContent = 'Kopiert'; } catch { b.textContent = 'Kopieren ging nicht'; }
  setTimeout(() => { b.textContent = text; }, 1800); }, 'haupt'); return b; };
let adresse = '';
export const schuelerlink = (basis, id, code) => `${new URL('index.html', basis)}#u=${id}&c=${code}`;
function freigabe() {
  const lokal = ['localhost', '127.0.0.1'].includes(location.hostname) && !adresse;
  return lokal ? el('p', 'Der Link für zu Hause funktioniert erst, wenn die Seite veröffentlicht ist. Im Unterricht brauchst du ihn nicht.')
    : el('div.reihe', kopieren('Link kopieren', () => schuelerlink(adresse || location.href, x.id, x.code)), el('small', 'Der Link öffnet nur diese Übung, ohne Fragen und Lösungen.'));
}

// ---------- Rahmen ----------
const zeit = () => { const s = Math.floor((uhr.summe + (uhr.an ? Date.now() - uhr.an : 0)) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, 0)}`; };
const uhrStart = () => { uhr.an ||= Date.now(); };
const SIEHT = { leer: 'leere Seite', bild: 'Bild', wortschatz: 'Wortschatz', redemittel: 'Redemittel', dialog: 'Dialog', auswahl: 'Antwortbilder', nurhoeren: 'Hören ohne Bild', themen: 'Themen zur Wahl' };
let kopf;
function kopfzeile() {
  const da = verbunden();
  const neu = el('header', el('strong.lehrer', 'Nur für dich'),
    da ? el('span.status', bereit ? `Schüler sieht: ${ansicht.text ? (ansicht.art === 'leer' ? 'Text' : `${SIEHT[ansicht.art]} und Text`) : SIEHT[ansicht.art]}` : 'Klick im Schülerfenster auf „Unterricht starten“')
      : knopf('Schülerfenster öffnen', () => window.open('index.html?live', 'fide-schueler'), 'haupt'),
    da && (ansicht.art !== 'leer' || ansicht.text) ? knopf('Leeren', () => { stopp(); zeige({ art: 'leer' }); }) : null,
    el('span.uhr', zeit()), knopf(uhr.an ? 'Pause' : 'Uhr starten', () => { if (uhr.an) { uhr.summe += Date.now() - uhr.an; uhr.an = 0; } else uhrStart(); kopfzeile(); }),
    uhr.summe && !uhr.an ? knopf('Auf null', () => { uhr = { an: 0, summe: 0 }; kopfzeile(); }) : null);
  // Nur tauschen, wenn sich etwas geändert hat, sonst gehen Fokus und Klicks verloren.
  if (kopf && kopf.innerHTML.replace(/\d+:\d\d/, '') === neu.innerHTML.replace(/\d+:\d\d/, '')) { kopf.querySelector('.uhr').textContent = zeit(); return; }
  kopf?.replaceWith(neu); kopf = neu;
}
function gehe(s) { if (laeuft) { laeuft = null; sende('stopp'); } schritt = s; offen = null; tonmeldung = ''; if (modus === 'pruefung' && s !== 'einstieg') uhrStart(); zeige(SCHRITTE[s].start()); document.querySelector('.inhalt')?.scrollTo(0, 0); }
function male() {
  if (!x) return;
  const oben = document.querySelector('.inhalt')?.scrollTop ?? 0, seite = document.querySelector('.bewerten')?.scrollTop ?? 0, s = SCHRITTE[schritt];
  kopf = null; const h = el('header');
  wurzel.replaceChildren(h, el('nav', { 'aria-label': 'Ablauf' },
    uebungen.length > 1 ? el('select', { 'aria-label': 'Übung', onchange: e => waehle(e.target.value) }, [...new Set(uebungen.map(u => u.schueler.titel))].map(t => el('optgroup', { label: t }, uebungen.filter(u => u.schueler.titel === t).map(u =>
      el('option', { value: u.id, selected: u === x }, `${t}, ${u.schueler.untertitel}`))))) : el('p.titel', x.schueler.titel, el('small', x.schueler.untertitel)),
    el('ol', Object.entries(SCHRITTE).filter(([k]) => gibt(k)).map(([k, v]) => el('li', el(`button${k === schritt ? '.aktiv' : ''}`, { type: 'button', onclick: () => gehe(k), ...(k === schritt && { 'aria-current': 'step' }) }, v.name)))),
    el('div.modus', [['ueben', 'Üben'], ['pruefung', 'Prüfung']].map(([k, n]) => el('button', { type: 'button', 'aria-pressed': String(modus === k), onclick: () => { modus = k; gehoert = {}; if (!gibt(schritt)) gehe('hoerenB1'); else if (k === 'pruefung' && ansicht.text) zeige(zurueck); else male(); } }, n))),
    el('label.person', 'Kürzel', el('input', { value: kuerzel, maxLength: 12, placeholder: 'z. B. M1', onchange: e => { kuerzel = e.target.value.trim(); localStorage.setItem('fide.kuerzel', JSON.stringify(kuerzel)); gehoert = {}; laden(); male(); } }), el('small', 'Bitte keinen vollen Namen.')),
    knopf('Bewertung löschen', () => { if (confirm(`Punkte und Notizen${kuerzel ? ` von ${kuerzel}` : ''} zu dieser Übung löschen?`)) { stand = leer(); gehoert = {}; offen = null; sichern(); male(); } }, 'leise')),
  el('main.inhalt', el('h2', s.name), tonmeldung && el('p.meldung', { role: 'alert' }, tonmeldung), s.inhalt()),
  el('aside.bewerten', s.punkte.length ? [el('h2', 'Bewertung'), skalen(s.punkte)] : null, schritt === 'ergebnis' ? null : notiz()));
  kopf = h; kopfzeile();
  document.querySelector('.inhalt').scrollTop = oben; document.querySelector('.bewerten').scrollTop = seite;
}
function waehle(id) { x = uebungen.find(u => u.id === id); gehoert = {}; laden(); gehe('einstieg'); }

// ---------- Anmelden ----------
async function anmelden(kek) {
  uebungen = await oeffneAlsLehrer(kek); adresse = (await ladeVerzeichnis()).adresse || '';
  sessionStorage.setItem(SITZUNG, kek); document.body.classList.add('drin'); waehle(uebungen[0].id);
}
function tor(fehler) {
  const feld = el('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'Lehrerpasswort', placeholder: 'Lehrerpasswort' });
  wurzel.replaceChildren(el('form.tor', { onsubmit: async e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
    try { await anmelden(await lehrerSchluessel(feld.value)); } catch (f) { tor(f.name === 'OperationError' ? 'Das Passwort stimmt nicht.' : `Laden ging nicht: ${f.message}`); } } },
  el('h1', 'Lehrerseite'), el('p', 'Dieses Fenster nie teilen. Es zeigt Fragen und Lösungen.'), feld, el('button.haupt', 'Öffnen'), fehler && el('p.meldung', { role: 'alert' }, fehler)));
  feld.focus();
}
const alt = sessionStorage.getItem(SITZUNG);
if (alt) anmelden(alt).catch(() => { sessionStorage.removeItem(SITZUNG); tor(); }); else tor();
