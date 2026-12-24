// O amigo na maca: o que ele geme, grita e reclama, e quando. Cada tipo de fala tem várias gravações, e é aqui que se escolhe
// qual delas, para todos ouvirem a mesma.
import { PASSO, LUGARES, AMIGO } from './numeros.js';
import { avisa, desce, dono } from './comum.js';
import { dado, embaralha, faixa } from './sorteio.js';
import { colados } from './coracao.js';

/** O que cada acontecimento arranca dele. O que não está aqui não mexe com ele. */
const REACAO = {
  espetada: () => 'grito', estourou: () => 'abriu', tlim: () => 'alivio', curativo: () => 'fechou', ponto: () => 'ponto', pegou: () => 'bala',
  fogo: () => 'fogo', tiro: () => 'tiro', parou: () => 'apaga', voltou: () => 'voltou', tranco: e => e.forca >= AMIGO.tranco && 'tranco',
  fim: e => e.ganhou ? 'ganhou' : e.motivo === 'cerco' && 'cercou',
};
/** Com o coração parado ele se cala: só apagar, voltar e o fim. */
const DESACORDADO = new Set(['apaga', 'voltou', 'ganhou', 'cercou']);

/** A sorte dele é separada da sorte da partida: o que ele fala não muda o que acontece. */
export function criaAmigo(semente) {
  const a = { dado: ~semente, fala: null, resta: 0, calado: 0, drama: 0, deve: null, descansa: {}, saco: {}, ultima: {} };
  a.drama = faixa(() => dado(a), ...AMIGO.drama);
  return a;
}

/** Tira uma gravação do saco. Vazio, enche de novo, sem começar pela que acabou de tocar. */
function sorteia(a, o) {
  if (!a.saco[o]?.length) {
    a.saco[o] = embaralha(() => dado(a), [...Array(AMIGO.falas[o]).keys()]);
    if (a.saco[o].at(-1) === a.ultima[o]) a.saco[o].unshift(a.saco[o].pop());
  }
  return a.ultima[o] = a.saco[o].pop();
}

function diz(p, o, vol = 1) {
  const a = p.amigo;
  Object.assign(a, { fala: o, resta: AMIGO.dura[o], calado: 0 });
  if (AMIGO.descansa[o]) a.descansa[o] = AMIGO.descansa[o];
  avisa(p, { e: 'amigo', o, n: sorteia(a, o), x: LUGARES.maca, vol });
}

/** Quanto mais alto, mais vezes sai um dos fortes. */
const gemido = (p, { vol }) => vol >= AMIGO.forte && dado(p.amigo) < AMIGO.fortes ? 'gemido-forte' : 'gemido';

/** O que pesa mais, de tudo o que aconteceu neste passo. */
function reage(p) {
  const { descansa } = p.amigo, vivo = p.coracao.estado === 'bate'; let quer = null;
  const pesa = (o, vol) => { if (o && !(descansa[o] > 0) && (vivo || DESACORDADO.has(o)) && !(quer && AMIGO.peso[quer.o] >= AMIGO.peso[o])) quer = { o, vol }; };
  if (p.ferida.corte?.cortando) pesa('corte');
  for (const e of p.eventos) pesa(e.e === 'gemido' ? gemido(p, e) : REACAO[e.e]?.(e), e.vol);
  return quer;
}

export function passoAmigo(p) {
  const a = p.amigo, vivo = p.coracao.estado === 'bate', quieto = colados(p) > AMIGO.quieto;
  a.resta = desce(a.resta, PASSO);
  if (a.resta <= 0) a.calado += PASSO;
  for (const o in a.descansa) a.descansa[o] = desce(a.descansa[o], PASSO);
  if (vivo && !quieto) a.drama = desce(a.drama, PASSO);
  let quer = p.fim && !p.eventos.some(e => e.e === 'fim') ? null : reage(p);
  const alto = quer?.vol >= AMIGO.forte;
  if (quer?.o === 'gemido' && !alto && a.fala && a.calado < AMIGO.espera) quer = null; // acabou de reclamar: não precisa gemer
  if (a.deve && (!vivo || p.fim || (a.deve.falta -= PASSO) <= 0)) a.deve = null;
  if (quer) {
    if (a.resta <= 0 || AMIGO.peso[quer.o] > AMIGO.peso[a.fala] || quer.o === 'grito' && a.fala === 'grito') return diz(p, quer.o, quer.vol);
    if (alto) a.deve = { ...quer, falta: AMIGO.espera };
  }
  if (a.resta > 0 || p.fim) return;
  if (a.deve) { const { o, vol } = a.deve; a.deve = null; return diz(p, o, vol); }
  if (!vivo || a.drama > 0 || a.calado < AMIGO.calmo || quieto) return;
  a.drama = faixa(() => dado(a), ...AMIGO.drama);
  diz(p, dono(p, 'cirurgia') && dado(a) < AMIGO.mesa ? 'mesa' : 'drama');
}
