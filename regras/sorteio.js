// Sorte com semente: a mesma semente dá a mesma partida, no servidor, no navegador e no teste.

/** Tira o próximo número de 0 a 1. O estado fica em `p.dado`, um inteiro, para a partida virar JSON. */
export function dado(p) {
  p.dado = (p.dado + 0x6d2b79f5) | 0;
  let t = Math.imul(p.dado ^ (p.dado >>> 15), 1 | p.dado);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}

export function sorteio(semente) {
  const p = { dado: semente | 0 };
  return () => dado(p);
}

export const faixa = (r, a, b) => a + (b - a) * r();
export const escolhe = (r, lista) => lista[Math.floor(r() * lista.length)];

export function embaralha(r, lista) {
  const o = [...lista];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}
