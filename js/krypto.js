// Verschlüsselung. AES-GCM für Inhalte, PBKDF2 macht aus Code oder Passwort einen Schlüssel.
const text = new TextEncoder();
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
export const vonB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function ableiten(geheim, salz, runden) {
  const roh = await crypto.subtle.importKey('raw', text.encode(geheim.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: vonB64(salz), iterations: runden }, roh, 256);
  return new Uint8Array(bits);
}

/** daten = 12 Byte IV + Geheimtext. Wirft einen Fehler, wenn der Schlüssel nicht passt. */
export async function oeffnen(schluessel, daten, zweck) {
  const k = await crypto.subtle.importKey('raw', schluessel, 'AES-GCM', false, ['decrypt']);
  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: daten.slice(0, 12), additionalData: text.encode(zweck) }, k, daten.slice(12));
}
export const alsJson = puffer => JSON.parse(new TextDecoder().decode(puffer));
/** Codes ohne Leerzeichen und Striche, Gross- und Kleinschreibung egal. */
export const saubererCode = c => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
