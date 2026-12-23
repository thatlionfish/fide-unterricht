// Bewertungsschlüssel. Maximum (18/24/6/12), Gewichtung (2/3 zu 1/3) und Grenzen (43/79 %) sind offiziell.
// Wie sich die Punkte auf die Kriterien verteilen, ist unsere Annäherung.
// A2-Teil: 1, 2, 3 Punkte = A1, A2, B1. Die Stufen folgen den Erwartungen im Handbuch (Mai 2026, Kapitel 5), die Zuordnung zu Punkten ist unser Schluss.
const frage = ['keine verwertbare Antwort', 'nur Stichworte oder mit viel Hilfe', 'verständlich, aber knapp oder mit Nachfragen', 'zusammenhängend, mit Details oder Begründung'];
export const KRITERIEN = {
  bild: { teil: 'A2', name: 'Bild beschreiben', max: 3, stufen: ['beschreibt nichts Verständliches', 'A1: nennt einzelne Dinge, den Rest muss ich erraten', 'A2: was passiert ist, wird verständlich', 'B1: mit Details, Zusammenhänge sind klar („weil“, „deshalb“)'], stark: 'Du beschreibst ein Bild klar und verständlich.', naechst: 'Sag beim Bild immer drei Dinge: wer da ist, wo das ist und was passiert ist.' },
  telefon: { teil: 'A2', name: 'Telefonat', max: 3, stufen: ['das Anliegen bleibt unklar', 'A1: Anliegen ganz einfach, dann führe ich das Gespräch', 'A2: neuer Termin gelingt ohne grosse Hilfe', 'B1: flüssig, Grund klar erklärt, höflich von Anfang bis Schluss'], stark: 'Du kannst am Telefon dein Anliegen erklären und einen Termin finden.', naechst: 'Übe den Anfang am Telefon: Name, Grund, Bitte.' },
  gespraech: { teil: 'A2', name: 'Drei Fragen', max: 3, stufen: ['versteht die Fragen nicht', 'A1: kurze Antworten, nur mit viel Hilfe', 'A2: Austausch gelingt, ich helfe noch, Details fehlen', 'B1: recht spontan, zusammenhängend und mit Details'], stark: 'Du antwortest auf Fragen aus dem Alltag in ganzen Sätzen.', naechst: 'Antworte mit mindestens zwei Sätzen und sag immer auch warum.' },
  a2wort: { teil: 'A2', name: 'Wortschatz', max: 3, stufen: ['Wörter fehlen fast ganz', 'A1: einzelne Wörter und feste Wendungen', 'A2: einfache Alltagswörter, bei Lücken lange Pausen', 'B1: umschreibt fehlende Wörter und findet den Faden schnell wieder'], stark: 'Dein Wortschatz für den Alltag reicht gut aus.', naechst: 'Lerne zehn Wörter zum Thema, immer mit einem ganzen Satz.' },
  a2korrekt: { teil: 'A2', name: 'Korrektheit', max: 3, stufen: ['kaum verständlich', 'A1: fast nur auswendig gelernte Sätze', 'A2: einfache Sätze meist richtig, typische Fehler bleiben', 'B1: wichtige Strukturen ziemlich richtig, Fehler eher in langen Sätzen'], stark: 'Deine einfachen Sätze sind meistens richtig.', naechst: 'Achte auf das Verb: im Hauptsatz auf Platz zwei, nach „weil“ am Schluss.' },
  a2fluss: { teil: 'A2', name: 'Flüssigkeit', max: 3, stufen: ['spricht kaum', 'A1: bricht oft ab', 'A2: setzt oft neu an, kommt aber zum Ende', 'B1: wenig Stocken, Pausen nur zum Planen'], stark: 'Du sprichst so, dass man dir gut folgen kann.', naechst: 'Sprich weiter, auch wenn ein Wort fehlt. Umschreibe es einfach.' },
  b1f1: { teil: 'B1', name: 'Erfahrung', max: 3, stufen: frage, stark: 'Du erzählst eigene Erlebnisse mit Details.', naechst: 'Erzähl ein Erlebnis in drei Schritten: was war, was ist passiert, wie ging es aus.' },
  b1f2: { teil: 'B1', name: 'Ablauf', max: 3, stufen: frage, stark: 'Du erklärst einen Ablauf in einer klaren Reihenfolge.', naechst: 'Ordne einen Ablauf mit „zuerst“, „danach“ und „am Schluss“.' },
  b1f3: { teil: 'B1', name: 'Vor- und Nachteile', max: 3, stufen: frage, stark: 'Du zeigst beide Seiten und sagst deine Meinung.', naechst: 'Nenne immer beide Seiten: „Einerseits …, andererseits …“' },
  b1f4: { teil: 'B1', name: 'Vorstellung', max: 3, stufen: frage, stark: 'Du kannst über Ideen sprechen und sie begründen.', naechst: 'Übe Sätze mit „Ich würde …, weil …“ und „Ich könnte …“.' },
  b1wort: { teil: 'B1', name: 'Wortschatz', max: 4, stufen: ['reicht nicht für das Thema', 'nur einfache Alltagswörter', 'reicht knapp, Lücken stören', 'reicht gut, umschreibt fehlende Wörter', 'breit und passend zum Thema'], stark: 'Du findest gute Wörter und umschreibst, was fehlt.', naechst: 'Sammle zum Thema Wörter für deine Meinung: Vorteil, Nachteil, Erfahrung.' },
  b1korrekt: { teil: 'B1', name: 'Korrektheit', max: 4, stufen: ['oft nicht verständlich', 'nur sehr einfache Sätze stimmen', 'einfache Sätze richtig, Nebensätze selten', 'Grundstrukturen ziemlich richtig', 'auch Nebensätze meist richtig'], stark: 'Auch deine längeren Sätze sind meistens richtig.', naechst: 'Übe Nebensätze mit „weil“, „wenn“ und „dass“. Das Verb steht am Schluss.' },
  b1fluss: { teil: 'B1', name: 'Flüssigkeit', max: 4, stufen: ['spricht kaum von selbst', 'viele lange Pausen', 'stockt oft, kommt aber weiter', 'wenig Stocken, Planungspausen normal', 'spricht recht spontan und zusammenhängend'], stark: 'Du sprichst spontan und in zusammenhängenden Sätzen.', naechst: 'Gewinne Zeit mit „Das ist eine gute Frage“ oder „Lassen Sie mich kurz überlegen“.' },
};
const summe = (teil, punkte) => Object.entries(KRITERIEN).filter(([, k]) => k.teil === teil).reduce((n, [id]) => n + (punkte[id] ?? 0), 0);

/** hoeren: [{niveau}], punkte: {bild: 2, …, h0: 1, …}. Hören A2 zählt 1, B1 zählt 2 Punkte. */
export function auswerten(punkte, hoeren) {
  const offen = [...Object.keys(KRITERIEN), ...hoeren.map((_, i) => `h${i}`)].filter(k => punkte[k] == null);
  const a2 = summe('A2', punkte), b1 = summe('B1', punkte);
  const hMax = hoeren.reduce((n, h) => n + (h.niveau === 'A2' ? 1 : 2), 0);
  const h = hoeren.reduce((n, _, i) => n + (punkte[`h${i}`] ?? 0), 0);
  const prozent = (2 / 3 * (a2 + b1) / 42 + 1 / 3 * (hMax ? h / hMax : 0)) * 100;
  // Erst vergleichen, dann runden: 78,9 % ist noch nicht B1.
  const niveau = offen.length ? null : prozent >= 79 - 1e-9 ? 'B1' : prozent >= 43 - 1e-9 ? 'A2' : 'unter A2';
  return { a2, b1, h, hMax, prozent: Math.floor(prozent * 10 + 1e-9) / 10, niveau, offen };
}

export function vorschlaege(punkte) {
  const r = Object.entries(KRITERIEN).filter(([id]) => punkte[id] != null).map(([id, k]) => ({ k, q: punkte[id] / k.max }));
  const hoch = [...r].sort((a, b) => b.q - a.q).filter(x => x.q >= .66), tief = [...r].sort((a, b) => a.q - b.q).filter(x => x.q < 1);
  return { stark: hoch.slice(0, 2).map(x => x.k.stark), naechst: tief[0]?.k.naechst ?? '' };
}

export function feedbacktext(f, titel) {
  const z = [`Dein Feedback zu „${titel}“`];
  const gut = [f.stark1, f.stark2].filter(Boolean);
  if (gut.length) z.push('', 'Das ist dir gelungen:', ...gut.map(x => `• ${x}`));
  if (f.naechst) z.push('', 'Dein nächster Schritt:', `• ${f.naechst}`);
  if (f.gesagt && f.besser) z.push('', `Gesagt: „${f.gesagt}“`, `Besser: „${f.besser}“`);
  return z.join('\n');
}
