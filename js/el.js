/** Kleiner Baukasten: el('p.klein', {onclick}, 'Text', kind, [kinder]) */
export function el(art, ...rest) {
  const [name, ...klassen] = art.split('.');
  const e = document.createElement(name || 'div');
  if (klassen.length) e.className = klassen.join(' ');
  for (const r of rest.flat(3)) {
    if (r == null || r === false) continue;
    if (r instanceof Node) e.append(r);
    else if (typeof r === 'object') for (const [k, v] of Object.entries(r)) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
    } else e.append(String(r));
  }
  return e;
}
