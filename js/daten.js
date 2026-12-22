import { ableiten, oeffnen, alsJson, vonB64, b64, saubererCode } from './krypto.js';

const wurzel = new URL('../d/', import.meta.url);
let verzeichnis;
export async function ladeVerzeichnis() {
  verzeichnis ??= fetch(new URL('index.json', wurzel), { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error('Verzeichnis fehlt'); return r.json();
  });
  return verzeichnis;
}
const hole = async (id, datei) => {
  const r = await fetch(new URL(`${id}/${datei}`, wurzel));
  if (!r.ok) throw new Error(`Datei fehlt: ${datei}`);
  return new Uint8Array(await r.arrayBuffer());
};

/** Übung mit Inhaltsschlüssel. medium(name) liefert eine lokale Adresse für Bild oder Ton. */
export async function ladeUebung(id, schluessel) {
  const k = typeof schluessel === 'string' ? vonB64(schluessel) : schluessel;
  const e = (await ladeVerzeichnis()).uebungen.find(x => x.id === id);
  if (!e) throw new Error('Übung unbekannt');
  const u = alsJson(await oeffnen(k, await hole(id, e.datei), `${id}/schueler`));
  const lager = new Map();
  u.id = id; u.schluessel = b64(k);
  u.medium = name => {
    if (!lager.has(name)) lager.set(name, (async () => {
      const m = u.medien[name];
      if (!m) throw new Error(`Medium fehlt: ${name}`);
      const roh = await oeffnen(k, await hole(id, m.datei), `${id}/${m.datei}`);
      return URL.createObjectURL(new Blob([roh], { type: m.typ }));
    })());
    return lager.get(name);
  };
  return u;
}

export async function oeffneMitCode(id, code) {
  const v = await ladeVerzeichnis();
  const e = v.uebungen.find(x => x.id === id);
  if (!e) throw new Error('Übung unbekannt');
  const kek = await ableiten(saubererCode(code), e.salz, v.runden);
  return b64(await oeffnen(kek, vonB64(e.schueler), `${id}/code`));
}

export const lehrerSchluessel = async passwort => {
  const v = await ladeVerzeichnis();
  return b64(await ableiten(passwort.trim(), v.salz, v.runden));
};

/** Alle Übungen mit Fragen und Lösungen. Nur mit dem Lehrerpasswort lesbar. */
export async function oeffneAlsLehrer(kek) {
  const v = await ladeVerzeichnis(), aus = [];
  for (const e of v.uebungen) {
    const s = alsJson(await oeffnen(vonB64(kek), vonB64(e.lehrer), `${e.id}/lehrer-zugang`));
    const l = alsJson(await oeffnen(vonB64(s.lehrer), await hole(e.id, e.lehrerdatei), `${e.id}/lehrer`));
    aus.push({ id: e.id, code: s.code, schluessel: s.schueler, lehrer: l, schueler: await ladeUebung(e.id, s.schueler) });
  }
  return aus;
}

const FACH = 'fide.freigaben';
export const freigaben = () => { try { return JSON.parse(localStorage.getItem(FACH)) || {}; } catch { return {}; } };
export const merkeFreigabe = (id, k) => localStorage.setItem(FACH, JSON.stringify({ ...freigaben(), [id]: k }));
export const vergissFreigabe = id => { const f = freigaben(); delete f[id]; localStorage.setItem(FACH, JSON.stringify(f)); };
