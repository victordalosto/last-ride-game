// O fogo na van: acende depois de muita pancada, cresce, e no máximo queima a bateria. Apaga varrendo o jato do extintor pelas labaredas.
import { PASSO, FOGO, TELA_FOGO, TRANCO, LUGARES } from './numeros.js';
import { limita, anda, avisa, dono } from './comum.js';
import { dado, escolhe } from './sorteio.js';
import { miraDe } from './eventos.js';

export const criaFogo = () => ({ dano: 0, acendeu: 0, nivel: 0 }); // nivel: quanta fumaça há na van

/** A missão pode pedir que a van pegue fogo no meio: `fogo` diz com quantas viaturas derrubadas, a cada vez. */
const chegouAHora = p => p.policia.derrubadas >= (p.regra.fogo?.[p.incendio.acendeu] ?? Infinity);
const tamanho = f => f.chamas.reduce((s, x) => s + x, 0) / f.chamas.length;

export function acende(p, onde = escolhe(() => dado(p), Object.keys(FOGO.onde))) {
  p.fogo = { onde, x: FOGO.onde[onde], chamas: Array(FOGO.labaredas).fill(FOGO.comeca) };
  p.incendio.dano = 0; p.incendio.acendeu++;
  avisa(p, { e: 'fogo', onde, x: p.fogo.x });
}

function apaga(p) {
  avisa(p, { e: 'apagou', x: p.fogo.x });
  p.fogo = null;
  for (const g of p.gente) { if (g.func === 'fogo') Object.assign(g, { func: null, manda: false }); if (g.naMao === 'extintor') g.naMao = null; } // o extintor volta para a parede
  if (p.apagao) { p.apagao = false; avisa(p, { e: 'apagao', ligado: false }); }
}

/** Quem está apagando, e onde o jato bate: { x, y, liga }. */
export const jato = (p, g) => { const [x, y] = miraDe(p, g); return { x, y, liga: g.alca && !g.seguro }; };

export function passoFogo(p) {
  const s = p.incendio, f = p.fogo;
  s.nivel = anda(s.nivel, f ? tamanho(f) : 0, PASSO / FOGO.espalha);
  if (p.treino) return;
  if (!f) {
    for (const t of p.trancos) if (t.forca > TRANCO.cai) s.dano += FOGO.dano[t.tipo] ?? 0;
    if (s.dano >= (s.acendeu ? FOGO.outros : FOGO.primeiro) || chegouAHora(p)) acende(p);
    return;
  }
  const g = dono(p, 'fogo'), j = g && jato(p, g), cresce = (j?.liga ? FOGO.volta : 1 / FOGO.cresce / p.M / p.folga) * PASSO;
  f.chamas = f.chamas.map((c, i, todas) => {
    const [x, y] = TELA_FOGO.labaredas[i], molha = j?.liga && Math.hypot(j.x - x, j.y - y) <= TELA_FOGO.jato;
    if (molha) return Math.max(0, c - PASSO / FOGO.some);
    return c > 0 || Math.max(todas[i - 1] ?? 0, todas[i + 1] ?? 0) >= FOGO.pula ? Math.min(1, c + cresce) : 0; // a que apagou só volta se a do lado estiver alta
  });
  if (f.chamas.every(c => c <= 0)) return apaga(p);
  if (!p.apagao && tamanho(f) >= 1) { p.apagao = true; avisa(p, { e: 'apagao', ligado: true }); }
}

export const verFogo = p => p.fogo && { onde: p.fogo.onde, x: p.fogo.x, tamanho: limita(tamanho(p.fogo), 0, 1) };
export const verChamas = p => p.fogo.chamas.map((f, i) => ({ x: TELA_FOGO.labaredas[i][0], y: TELA_FOGO.labaredas[i][1], f }));

/** Quanta fumaça chega em x. A parede da cabine, com a janelinha fechada, segura quase toda. */
export function fumacaEm(p, x) {
  const de = p.fogo?.x ?? LUGARES.mala, parede = (x > LUGARES.parede) !== (de > LUGARES.parede) && !p.luz.janela;
  return limita(p.incendio.nivel * (1 - Math.abs(x - de) / FOGO.longe) * (parede ? FOGO.fechada : 1), 0, 1);
}
