// O que o amigo na maca fala, geme e grita, e quando.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AMIGO, GEMIDO, LUGARES, PASSO } from '../../regras/numeros.js';
import { criaAmigo, passoAmigo } from '../../regras/amigo.js';
import { avisa } from '../../regras/comum.js';
import { criaPartida, passo } from '../../regras/partida.js';
import { eventosDe } from '../../regras/visao.js';
import { DOIS, TRES, jogo } from '../apoio/partida.js';

/** Só ele, sem o resto da partida: diz(acontecimento...) faz acontecer, passa(s) deixa o tempo correr. Cada um devolve o que ele falou. */
function maca({ perto = 9, coracao = 'bate', opera = false, semente = 5 } = {}) {
  const p = { gente: [{ lugar: 0, ligado: true, x: LUGARES.maca + perto, func: opera ? 'cirurgia' : null, manda: opera }], rastreador: { estado: 'escondido', onde: 'maca', x: LUGARES.maca }, coracao: { estado: coracao }, ferida: {}, eventos: [], fim: null, amigo: criaAmigo(semente) };
  const passa = (seg, cada) => { const falou = []; for (let i = 0; i < Math.max(1, Math.round(seg / PASSO)); i++) { p.eventos = []; cada?.(i); passoAmigo(p); falou.push(...p.eventos.filter(e => e.e === 'amigo').map(e => ({ ...e, t: i * PASSO }))); } return falou; };
  return { p, passa, diz: (...es) => passa(PASSO, () => es.forEach(e => avisa(p, typeof e === 'string' ? { e } : e))) };
}
const tipos = l => l.map(e => e.o);

test('cada coisa que dói arranca dele a sua reação, e todos ouvem a mesma gravação', () => {
  const casos = { espetada: 'grito', estourou: 'abriu', tlim: 'alivio', curativo: 'fechou', ponto: 'ponto', pegou: 'bala', fogo: 'fogo', tiro: 'tiro', parou: 'apaga', voltou: 'voltou' };
  for (const [e, o] of Object.entries(casos)) { const [f] = maca().diz(e); assert.deepEqual([f.o, f.x, f.vol], [o, LUGARES.maca, 1]); assert.ok(f.n >= 0 && f.n < AMIGO.falas[o]); }
  assert.deepEqual(tipos(maca().diz({ e: 'tranco', forca: AMIGO.tranco })), ['tranco']); assert.deepEqual(maca().diz({ e: 'tranco', forca: AMIGO.tranco - .01 }), []); assert.deepEqual(maca().diz('achou'), [], 'o que não é com ele passa');
  const j = jogo({ gente: TRES }); avisa({ eventos: j.p.pendentes }, { e: 'espetada', x: 0 }); j.anda(PASSO); const ouviram = [0, 1, 2].map(l => j.ev(l).find(e => e.e === 'amigo')); assert.equal(ouviram[0].o, 'grito'); assert.deepEqual(ouviram[1], ouviram[0]); assert.deepEqual(ouviram[2], ouviram[0]);
});

test('o grito passa por cima de qualquer reclamação, e a reclamação não corta o grito nem a piada', () => {
  const m = maca(); m.diz('pegou'); assert.deepEqual(tipos(m.diz('espetada')), ['grito']); assert.deepEqual(m.diz('tiro'), []); assert.deepEqual(tipos(m.diz('espetada')), ['grito'], 'doeu de novo, grita de novo');
  const n = maca(); n.p.amigo.drama = 0; const [piada] = n.passa(AMIGO.calmo + .1); assert.equal(piada.o, 'drama'); assert.deepEqual(n.diz({ e: 'gemido', vol: 1 }), []); assert.deepEqual(tipos(n.diz({ e: 'tranco', forca: 1 })), ['tranco']);
  assert.deepEqual(tipos(maca().diz({ e: 'tranco', forca: 1 }, 'espetada', { e: 'gemido', vol: 1 })), ['grito'], 'de tudo o que aconteceu junto, sai o que pesa mais');
});

test('depois de reclamar de uma coisa, demora a reclamar dela de novo', () => {
  const m = maca(); m.p.amigo.drama = 1e9; const lombadas = m.passa(60, i => { if (i % 60 === 0) avisa(m.p, { e: 'tranco', forca: 1 }); });
  assert.ok(lombadas.length >= 3 && lombadas.length <= 1 + 60 / AMIGO.descansa.tranco, String(lombadas.length)); lombadas.slice(1).forEach((e, i) => assert.ok(e.t - lombadas[i].t >= AMIGO.descansa.tranco - .02));
  const c = maca(); c.p.amigo.drama = 1e9; c.p.ferida.corte = { cortando: true }; assert.deepEqual(tipos(c.passa(AMIGO.descansa.corte + .1)), ['corte', 'corte'], 'enquanto cortam');
});

test('passa por todas as gravações antes de repetir, e nunca a mesma duas vezes seguidas', () => {
  const m = maca(), n = AMIGO.falas.grito, saiu = Array.from({ length: n * 3 }, () => m.diz('espetada')[0].n);
  for (let i = 0; i < 3; i++) assert.equal(new Set(saiu.slice(i * n, i * n + n)).size, n); saiu.slice(1).forEach((x, i) => assert.notEqual(x, saiu[i]));
  assert.notDeepEqual(Array.from({ length: 9 }, () => 0).map((_, i) => maca({ semente: i }).diz('espetada')[0].n), Array(9).fill(saiu[0]), 'cada partida começa por uma');
});

test('exagera de tempos em tempos, e com alguém operando às vezes é com quem opera', () => {
  const so = maca().passa(600), com = maca({ opera: true }).passa(1200); assert.deepEqual([...new Set(tipos(so))], ['drama']); assert.ok(so.length >= 600 / (AMIGO.drama[1] + 1) - 1 && so.length <= 600 / AMIGO.drama[0], String(so.length));
  const mesa = com.filter(e => e.o === 'mesa').length / com.length; assert.ok(mesa > .15 && mesa < .7, String(mesa));
});

test('colado no rastreador ele não exagera, e o gemido alto nunca se perde: espera a fala acabar', () => {
  const m = maca({ perto: 0 }); m.p.amigo.drama = 0; assert.deepEqual(m.passa(60), []);
  const forte = { e: 'gemido', vol: GEMIDO.volPerto }; m.diz('ponto'); assert.deepEqual(m.diz(forte), []); const [g] = m.passa(AMIGO.dura.ponto); assert.deepEqual([g.o.startsWith('gemido'), g.vol], [true, GEMIDO.volPerto]);
  const f = maca({ perto: 0 }), saiu = Array.from({ length: 200 }, () => { f.passa(AMIGO.dura.gemido); return f.diz(forte)[0].o; }), fortes = saiu.filter(o => o === 'gemido-forte').length / 200; assert.ok(Math.abs(fortes - AMIGO.fortes) < .12, String(fortes));
  const n = maca(); n.p.amigo.drama = 1e9; assert.deepEqual(tipos(n.diz({ e: 'gemido', vol: 1 })), ['gemido']); n.passa(AMIGO.dura.gemido); assert.deepEqual(n.diz({ e: 'gemido', vol: 1 }), [], 'acabou de reclamar'); n.passa(AMIGO.espera); assert.deepEqual(tipos(n.diz({ e: 'gemido', vol: 1 })), ['gemido']);
});

test('com o coração parado ele se cala, e volta falando', () => {
  const m = maca({ coracao: 'parou' }); m.p.amigo.drama = 0; assert.deepEqual(m.passa(60, i => { if (i === 30) avisa(m.p, { e: 'tranco', forca: 1 }); }), []); m.p.coracao.estado = 'bate'; assert.deepEqual(tipos(m.diz('estourou', 'voltou')), ['voltou']);
});

test('no fim ele fala uma última vez, conforme acabou', () => {
  for (const [ganhou, motivo, o] of [[true, 'posto', 'ganhou'], [true, 'meta', 'ganhou'], [false, 'cerco', 'cercou'], [false, 'coracao', undefined]]) { const m = maca(); m.p.amigo.drama = 0; m.p.fim = { ganhou, motivo }; assert.equal(m.diz({ e: 'fim', ganhou, motivo })[0]?.o, o); assert.deepEqual(m.passa(60, i => { if (i === 9) avisa(m.p, 'espetada'); }), []); }
});

test('a sorte dele não mexe na da partida', () => {
  const p = criaPartida({ semente: 7, gente: DOIS }), q = criaPartida({ semente: 7, gente: DOIS }); q.amigo = criaAmigo(1234); q.amigo.drama = 0; const fora = e => e.filter(x => x.e !== 'amigo');
  for (let i = 0; i < 60 * 60; i++) { passo(p); passo(q); assert.equal(q.dado, p.dado); assert.deepEqual(fora(eventosDe(q, 0)), fora(eventosDe(p, 0))); }
});
