import test from 'node:test';
import assert from 'node:assert/strict';
import { GERAL, DINHEIRO, LUZ } from '../../regras/numeros.js';
import { resumo, passo, acao, criaPartida } from '../../regras/partida.js';
import { desliga } from '../../regras/gente.js';
import { costurada } from '../../regras/cirurgia.js';
import { jogo, partidaEm, DOIS, TRES } from '../apoio/partida.js';

const perto = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} longe de ${b}`);
const semPolicia = p => { p.viaturas = []; p.ferida.perdido = 0; }; // ninguém dirige nestes testes, e van parada é cercada
const tirou = j => { j.p.ferida.tiradas = 1; };
const pronto = (j) => { tirou(j); j.p.rastreador.estado = 'foi'; return j; };
const correndo = (j, v = 25) => j.anda(200, p => { p.van.v = v; p.van.x = 0; p.viaturas = []; p.ferida.perdido = 0; return !p.fim; });

test('a calma dura mais com dois, e aí começa o bipe', () => {
  for (const [gente, s] of [[TRES, GERAL.calma], [DOIS, GERAL.calma * GERAL.calmaCom2]]) { const j = jogo({ gente }); j.anda(s - .2, semPolicia); assert.equal(j.p.etapa, 'calma'); j.anda(.4); assert.equal(j.p.etapa, 'bipe'); assert.deepEqual(j.eventos.filter(e => e.e === 'etapa'), [{ e: 'etapa', etapa: 'bipe' }]); assert.ok(j.v(0).etapaT < 1); }
});

test('sem tempo morto: com a ferida fechada, a calma acaba uns segundos depois, ou no limite de sempre', () => {
  for (const gente of [TRES, DOIS]) {
    const j = jogo({ gente }); j.anda(10); costurada(j.p.ferida);
    j.anda(GERAL.sossego - .2); assert.equal(j.p.etapa, 'calma'); j.anda(.4); assert.equal(j.p.etapa, 'bipe');
  }
  const j = jogo(); j.anda(GERAL.calma - 1, semPolicia); costurada(j.p.ferida); j.anda(1.2); assert.equal(j.p.etapa, 'bipe', 'fechou no fim: vale o limite');
});

test('alguém cai no meio da calma: a fração gasta fica, sem salto', () => {
  const j = jogo(); const falta = GERAL.calma * GERAL.calmaCom2 / 2; j.anda(GERAL.calma / 2, semPolicia); desliga(j.p, 2); j.anda(falta - 1, semPolicia); assert.equal(j.p.etapa, 'calma'); j.anda(2); assert.equal(j.p.etapa, 'bipe');
});

test('com a bala fora e sem rastreador, a van entra no posto: ganhou, com o dinheiro que sobrou', () => {
  const j = pronto(partidaEm('corrida')); j.p.dinheiro.jogado = 3 * DINHEIRO.maco; correndo(j);
  assert.deepEqual(j.p.fim, { ganhou: true, motivo: 'posto' }); const r = resumo(j.p); assert.deepEqual(r.dinheiro, { saiu: 300000, jogado: 45000, chegou: 255000 }); assert.equal(r.balas, 1); assert.deepEqual(r.gente, TRES); assert.deepEqual(j.v(1).fim, { ganhou: true, motivo: 'posto' });
});

test('com a bala dentro, passa direto, avisa todos do que falta, e o próximo fica a 1.250 m', () => {
  const j = partidaEm('corrida'); j.p.rastreador.estado = 'foi'; j.anda(200, p => { p.van.v = 25; p.van.x = 0; p.viaturas = []; p.ferida.perdido = 0; return !p.aviso; });
  assert.deepEqual([0, 1, 2].map(l => j.v(l).aviso), [['bala'], ['bala'], ['bala']]); assert.deepEqual(j.eventos.filter(e => e.e === 'posto'), [{ e: 'posto', falta: ['bala'] }]); assert.equal(j.p.fim, null); perto(j.p.rua.posto.z - j.p.van.z, GERAL.postoSeguinte, 1);
  j.anda(GERAL.aviso + .1, p => { p.van.v = 20; }); assert.equal(j.v(0).aviso, null);
  j.p.ferida.outra = true; tirou(j); correndo(j); assert.equal(j.p.fim, null, 'uma de duas ainda não basta'); j.p.ferida.tiradas = 2; j.anda(200, p => { p.van.v = 25; p.van.x = 0; p.viaturas = []; p.ferida.perdido = 0; return !p.fim; }); assert.equal(j.p.fim.ganhou, true);
});

test('as placas do posto aparecem a 500 e a 200 m, e a luz dele, a partir da primeira', () => {
  const j = pronto(partidaEm('corrida')), vistas = new Map(); let luz = null;
  j.anda(200, p => { p.van.v = 25; p.van.x = 0; p.viaturas = []; p.ferida.perdido = 0; const { rua } = j.v(0); for (const q of rua?.placas ?? []) if (q.tipo.startsWith('posto')) vistas.set(q.tipo, p.rua.posto.z - q.z); if (rua?.posto) luz ??= rua.posto.falta; return !p.fim; });
  assert.deepEqual([...vistas].map(([t, d]) => [t, Math.round(d)]), [['posto500', 500], ['posto200', 200]]); perto(luz, 500, 1);
});

test('perder: o coração para de vez se o amigo perde sangue demais; o placar zera e nada mais anda', () => {
  const j = jogo(); j.p.ferida.perdido = .9999; j.acao(1, 'sai').anda(2); assert.deepEqual(j.p.fim, { ganhou: false, motivo: 'coracao' }); assert.equal(resumo(j.p).dinheiro.chegou, 0);
  const t = j.p.tique; j.anda(1); assert.equal(j.p.tique, t); j.acao(1, 'usa'); assert.equal(j.quem(1).func, null); assert.equal(j.eventos.filter(e => e.e === 'fim').length, 1);
});

test('a bateria alimenta o farol ou a luz da maca, nunca os dois, e quem dirige escolhe', () => {
  const j = jogo(); assert.deepEqual(j.v(0).luz, { maca: 1, farol: 0 });
  for (let i = 0; i < 40; i++) { if (i % 7 === 0) j.acao(0, 'farol'); j.anda(.05); const { maca, farol } = j.v(0).luz; assert.ok(maca + farol <= 1 + 1e-9, 'uma sobe enquanto a outra desce'); }
  j.p.luz.bateria = 'maca'; j.anda(1).acao(0, 'farol').anda(LUZ.troca + .02); assert.deepEqual(j.v(1).luz, { maca: 0, farol: 1 }); assert.ok(j.tem('bateria'));
  j.acao(1, 'farol').anda(.3); assert.equal(j.p.luz.bateria, 'farol', 'só quem dirige mexe na chave');
});

test('sirene, seta e janelinha', () => {
  const j = jogo(); j.acao(0, 'sirene').acao(2, 'sirene').anda(.02); assert.equal(j.v(2).van.sirene, true); assert.equal(j.v(2).barulho.roubada, .5);
  j.acao(0, 'seta', { lado: 1 }).anda(.02); assert.equal(j.v(1).van.seta, 1); j.acao(0, 'seta', { lado: 1 }); assert.equal(j.p.luz.seta, 0); j.acao(0, 'seta', { lado: 5 }); assert.equal(j.p.luz.seta, 0);
  j.acao(2, 'janela'); assert.equal(j.p.luz.janela, true, 'longe da parede não alcança'); j.quem(2).x = 1.6; j.acao(2, 'janela'); assert.equal(j.p.luz.janela, false); j.acao(0, 'janela'); assert.equal(j.p.luz.janela, true);
});


test('mesma semente e mesmas entradas, mesma fase inteira, até guardada em JSON no meio', () => {
  const maos = i => ({ 0: { dir: [0, 1, 0, -1][Math.floor(i / 50) % 4], acel: i % 300 < 20 ? -1 : 1 }, 1: { esq: i % 400 < 300, dirMao: i % 80 < 40, mira: [560 + i % 160, 500] }, 2: { anda: [1, 0, -1, 0][Math.floor(i / 90) % 4], segura: i % 500 < 60 } });
  const acoes = [null, 'usa', 'sai', 'farol', 'manual', 'sirene', 'janela', 'fecha'];
  const vive = (p, de, ate) => { for (let i = de; i < ate; i++) { if (i % 37 === 0) acao(p, i % 3, { a: acoes[(i / 37) % acoes.length | 0] }); passo(p, maos(i)); } return p; };
  const cria = () => criaPartida({ semente: 11, gente: TRES }), a = vive(cria(), 0, 9000), b = vive(cria(), 0, 9000); assert.equal(JSON.stringify(a), JSON.stringify(b));
  for (const meio of [500, 4000]) { const c = vive(JSON.parse(JSON.stringify(vive(cria(), 0, meio))), meio, 9000); assert.equal(JSON.stringify(c), JSON.stringify(a), `guardada no passo ${meio}`); }
});

test('o relógio de um só passo: nenhum evento de ação se perde', () => { const j = jogo(); acao(j.p, 0, { a: 'sirene' }); assert.equal(j.p.eventos.length, 0); passo(j.p, {}); assert.ok(j.p.eventos.some(e => e.e === 'sirene')); passo(j.p, {}); assert.ok(!j.p.eventos.some(e => e.e === 'sirene')); });
