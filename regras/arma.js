// A espingarda na porta de trás: mira com o mouse, a van puxa a mira, dois tiros e recarrega sozinha.
import { PASSO, ARMA, POLICIA, TELA_ARMA, VAN } from './numeros.js';
import { limita, desce, avisa, dono } from './comum.js';
import { forca } from './van.js';
import { acerta } from './policia.js';
import { miraDe, verPassa } from './eventos.js';

export const criaArma = () => ({ canos: ARMA.canos, recarrega: 0, espera: 0, coice: 0, puxou: [0, 0] });

const tempoDeRecarga = g => g?.prof === 'ati' ? ARMA.atiradora : ARMA.recarrega;

/** Quanto a van já tirou a mira do lugar, em pixels. Roda também no navegador de quem atira. */
export const puxaMira = (puxou, F) => puxou.map((x, i) => x + ((i ? -1 : 1) * ARMA.puxa[i] * F[i] - x) * Math.min(1, PASSO / ARMA.cede));
/** Onde o cano aponta, em pixels: o mouse, mais o puxão da van, mais o coice. */
export const ondeMira = (mouse, puxou, coice) => [mouse[0] + puxou[0], mouse[1] + puxou[1] - ARMA.coice * coice];

export function passoArma(p) {
  const a = p.arma, g = dono(p, 'arma');
  a.espera = desce(a.espera, PASSO); a.coice = desce(a.coice, PASSO / ARMA.coiceSome);
  a.puxou = puxaMira(a.puxou, forca(p.van));
  if (a.recarrega > 0) { a.recarrega = desce(a.recarrega, PASSO / tempoDeRecarga(g)); if (a.recarrega <= 0) a.canos = ARMA.canos; }
}

/**
 * Quanto da rua cada metro ocupa na tela, para um carro a `d` metros. A frente dele está mais perto que o meio. olho: quanto atrás do
 * meio da van está quem olha: na porta, para as regras; no meio, na tela de quem atira, que assim vê mais dos lados.
 */
const escala = (c, olho) => TELA_ARMA.lente / Math.max(1, c.d - POLICIA.tipos[c.tipo].meioC - olho);
const naMiraDe = (p, c, [x, y], sobra, olho = VAN.comprimento / 2) => {
  const k = escala(c, olho), T = POLICIA.tipos[c.tipo], dx = Math.abs(x - (TELA_ARMA.meio[0] - (c.x - p.van.x) * k)), alto = (y - TELA_ARMA.meio[1]) / k - TELA_ARMA.olho; // metros acima do chão, com sinal trocado
  const larga = T.meiaL + sobra;
  if (dx > larga * k || -alto > ARMA.capo + sobra || alto > sobra) return null;
  return { roda: -alto < ARMA.pneu[1] && Math.abs(dx / k - (T.meiaL - ARMA.pneu[0])) < ARMA.pneu[0] };
};
const aoAlcance = c => !c.embora && !c.patrulha && c.o !== 'roda' && c.d > POLICIA.tipos[c.tipo].meioC && c.d <= ARMA.alcance;

/** Um tiro. d.alvo e d.roda: o que estava na mira na tela de quem atirou, naquele quadro; sem isso, uma conta com a rua reta. d.passa: era quem passa fazendo barulho, e o chumbo só faz faísca. */
export function tiro(p, g, d) {
  const a = p.arma;
  if (g.func !== 'arma' || !g.manda || g.seguro || g.caido > 0 || a.espera > 0) return;
  if (a.recarrega > 0 || a.canos <= 0) return avisa(p, { e: 'seco' }, 'arma');
  a.canos--; a.espera = ARMA.entre; a.coice = 1;
  avisa(p, { e: 'tiro', x: g.x });
  if (a.canos <= 0) { a.recarrega = 1; avisa(p, { e: 'recarrega' }, 'arma'); }
  const mira = ondeMira(miraDe(p, g), a.puxou, 0), perto = p.viaturas.filter(aoAlcance).sort((b, c) => b.d - c.d);
  let c, roda;
  if (d.alvo === null) { if (d.passa === true && verPassa(p, true)) avisa(p, { e: 'acertou', id: null, roda: false }, 'arma'); return; }
  if (d.alvo !== undefined) { c = perto.find(k => k.id === d.alvo); if (!c || !naMiraDe(p, c, mira, ARMA.confia, 0)) return; roda = d.roda === true; } // longe demais do que as regras veem, não vale
  else for (const k of perto) { const foi = naMiraDe(p, k, mira, 0); if (foi) { c = k; ({ roda } = foi); break; } }
  if (!c) return;
  avisa(p, { e: 'acertou', id: c.id, roda }, 'arma');
  acerta(p, c.id, { roda, longe: c.d > ARMA.perto });
}

export const verArma = (p, g) => { const a = p.arma; return { mira: ondeMira(miraDe(p, g), a.puxou, a.coice).map(Math.round), canos: a.canos, recarrega: a.recarrega > 0 ? limita(1 - a.recarrega, 0, 1) : null, coice: a.coice }; };
