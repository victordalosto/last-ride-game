import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMA, LUGARES, POLICIA, TELA_ARMA, VAN, PASSO } from '../../regras/numeros.js';
import { chamaViatura } from '../../regras/policia.js';
import { jogo } from '../apoio/partida.js';

/** Alguém na arma, com uma viatura quieta a d metros, em x a partir da van. */
function naArma({ lugar = 2, d = 20, x = 0, tipo = 'viatura', tem = 1 } = {}) {
  const j = jogo({ onde: 'maca' }); j.p.viaturas = []; for (let i = 0; i < tem; i++) chamaViatura(j.p, d + i * 9, tipo);
  const fica = p => { p.van.v = 16; p.van.x = 0; p.van.dir = p.van.giro = 0; for (const [i, c] of p.viaturas.entries()) if (c.o !== 'roda') Object.assign(c, { d: d + i * 9, x: p.van.x + x, vx: 0, v: 16, o: 'segue', espera: 9 }); p.policia.ataque = 9; };
  j.quem(lugar).x = LUGARES.arma; j.acao(lugar, 'usa').anda(.1, fica); assert.equal(j.quem(lugar).func, 'arma');
  const c = j.p.viaturas[0], k = () => TELA_ARMA.lente / (d - POLICIA.tipos[tipo].meioC - VAN.comprimento / 2), chao = () => TELA_ARMA.meio[1] + TELA_ARMA.olho * k();
  return Object.assign(j, { c, fica, lugar, vive: s => j.anda(s, fica), capo: () => [TELA_ARMA.meio[0] - x * k(), chao() - .95 * k()], pneu: () => [TELA_ARMA.meio[0] - (x + POLICIA.tipos[tipo].meiaL - .2) * k(), chao() - .3 * k()], mira(q) { j.mao(lugar, { mira: q }); return j.vive(.05); }, atira(d = {}) { j.acao(lugar, 'tiro', d); return j.vive(ARMA.entre + .02); } });
}

test('qualquer um assume a arma, olhando para trás, com a porta de trás aberta; e E de novo sai', () => {
  for (const lugar of [0, 1, 2]) {
    const j = jogo(); if (lugar < 2) j.acao(lugar, 'sai'); j.quem(lugar).x = LUGARES.arma; assert.equal(j.v(lugar).eu.frente.nome, 'arma'); j.acao(lugar, 'usa').anda(.1);
    const v = j.v(lugar); assert.deepEqual([v.eu.func, v.eu.vira, v.eu.pose, v.van.fundos], ['arma', -1, 'atirar', true]); assert.equal(v.arma.canos, ARMA.canos); assert.ok(v.rua); j.acao(lugar, 'sai').anda(.1); assert.equal(j.v(0).van.fundos, false);
  }
  const dois = naArma(); dois.acao(1, 'sai'); dois.quem(1).x = LUGARES.arma; dois.acao(1, 'usa'); assert.equal(dois.quem(1).func, null, 'é de uma pessoa só');
});

test('quem atira só vê o que ficou para trás', () => {
  const j = naArma(); const z = j.p.van.z; j.p.rua.coisas = [{ id: 1, tipo: 'buraco', z: z + 30, x: 0, largo: 1.7, comp: 1.6 }, { id: 2, tipo: 'buraco', z: z - 30, x: 0, largo: 1.7, comp: 1.6 }]; j.p.rua.carros = [{ id: 3, tipo: 'carro', z: z + 40, x: -3, v: 12, cor: 1, freia: false, faixa: 1 }, { id: 4, tipo: 'carro', z: z - 40, x: -3, v: 12, cor: 1, freia: false, faixa: 1 }]; chamaViatura(j.p, -6);
  const { rua } = j.v(2); assert.deepEqual(rua.coisas.map(c => c.id), [2]); assert.deepEqual(rua.carros.map(c => c.id), [4]); assert.equal(rua.viaturas.length, 1); assert.deepEqual([rua.placas, rua.posto, rua.cerco, rua.quatro], [[], null, 0, false]); assert.equal(j.v(2).painel, undefined);
});

test('no pneu, um tiro só; na lataria, três', () => {
  const p = naArma(); p.mira(p.pneu()).limpa().atira(); assert.deepEqual(p.eventos.filter(e => e.e === 'acertou').map(e => e.roda), [true]); assert.ok(p.tem('rodou')); assert.equal(p.p.policia.derrubadas, 1); assert.deepEqual(p.eventos.filter(e => e.e === 'rodou').map(e => e.por), ['tiro'], 'uma vez só, e todos ouvem');
  const l = naArma(); l.mira(l.capo()).limpa(); for (let n = 1; n <= 3; n++) { assert.ok(!l.tem('rodou'), `${n - 1} tiros`); l.atira(); l.vive(ARMA.recarrega); } assert.equal(l.eventos.filter(e => e.e === 'acertou' && !e.roda).length, 3); assert.ok(l.tem('rodou'));
});

test('dois canos e recarrega sozinha: a Atiradora, bem mais depressa. Sem cano carregado, só um clique seco', () => {
  for (const [lugar, tempo] of [[2, ARMA.atiradora], [1, ARMA.recarrega]]) {
    const j = jogo({ onde: 'maca' }); j.acao(lugar, 'sai'); j.quem(lugar).x = LUGARES.arma; j.acao(lugar, 'usa').limpa().acao(lugar, 'tiro').anda(.1); assert.equal(j.v(lugar).arma.canos, 1); j.acao(lugar, 'tiro').anda(.05); assert.equal(j.eventos.filter(e => e.e === 'tiro').length, 1, 'depressa demais');
    j.anda(ARMA.entre).acao(lugar, 'tiro').anda(.02); const a = j.v(lugar).arma; assert.equal(a.canos, 0); assert.ok(a.recarrega !== null && a.recarrega < .2); assert.equal(j.v(lugar).eu.pose, 'recarregar'); assert.ok(j.tem('recarrega'));
    j.anda(ARMA.entre).acao(lugar, 'tiro').anda(.02); assert.ok(j.tem('seco')); assert.equal(j.eventos.filter(e => e.e === 'tiro').length, 2); j.anda(tempo - ARMA.entre - .1); assert.equal(j.v(lugar).arma.canos, 0); j.anda(.12); assert.deepEqual([j.v(lugar).arma.canos, j.v(lugar).arma.recarrega], [ARMA.canos, null]);
  }
});

test('a van puxa a mira: numa curva é preciso levar o mouse para o outro lado. E o cano pula a cada tiro', () => {
  const j = naArma(); j.mao(2, { mira: [640, 360] }).vive(.5); assert.deepEqual(j.v(2).arma.mira, [640, 360]); j.anda(.6, p => { p.van.v = 16; p.van.x = 0; p.van.giro = p.van.dir = 1; }); assert.ok(Math.abs(j.v(2).arma.mira[0] - 640) > 60, String(j.v(2).arma.mira));
  const q = naArma(); q.mao(2, { mira: [640, 360] }).vive(.5); q.acao(2, 'tiro').anda(.02, q.fica); assert.ok(q.v(2).arma.mira[1] < 330 && q.v(2).arma.coice > .8); q.vive(ARMA.coiceSome); assert.deepEqual(q.v(2).arma.mira, [640, 360]);
});

test('a tela de quem atira diz o que estava na mira; as regras só desconfiam se for longe demais', () => {
  const j = naArma(), [x, y] = j.capo(); j.mira([x + 60, y]).limpa().atira({ alvo: j.c.id, roda: true }); assert.deepEqual(j.eventos.find(e => e.e === 'acertou'), { e: 'acertou', id: j.c.id, roda: true, para: 'arma' });
  const mente = naArma(); mente.mira([60, 60]).limpa().atira({ alvo: mente.c.id, roda: true }); assert.ok(!mente.tem('acertou')); assert.ok(mente.tem('tiro'), 'gastou o tiro');
  const errou = naArma(); errou.mira(errou.capo()).limpa().atira({ alvo: null }); assert.ok(!errou.tem('acertou'), 'na tela dele, não pegou'); const nada = naArma(); nada.mira(nada.capo()).limpa().atira({ alvo: 999 }); assert.ok(!nada.tem('acertou'));
  const longe = naArma({ d: ARMA.alcance + 5 }); longe.mira(longe.capo()).limpa().atira({ alvo: longe.c.id, roda: true }); assert.ok(!longe.tem('acertou'), 'fora do alcance');
});

test('viatura colada, na faixa do lado: se o pneu aparece na mira, o tiro vale', () => {
  // onde o pneu da frente cai na tela de quem atira, que olha do meio da van
  const pneu = (d, x) => { const k = TELA_ARMA.lente / (d - 1.56); return [TELA_ARMA.meio[0] - (x - .8 * Math.sign(x)) * k, TELA_ARMA.meio[1] + 1.5 * k]; };
  for (const d of [5, 6, 8.5]) for (const x of [-3.5, 3.5]) {
    const j = naArma({ d, x }), mira = pneu(d, x); assert.ok(mira[0] > 0 && mira[0] < 1280, 'está na tela');
    j.mira(mira).limpa().atira({ alvo: j.c.id, roda: true }); assert.ok(j.tem('rodou'), `a ${d} m, em ${x}`);
  }
});

test('de longe amassa menos; o camburão aguenta bem mais; e quem está na frente leva por quem está atrás', () => {
  const tiros = (op, onde) => { const j = naArma(op); let n = 0; j.mira(j[onde]()); while (!j.tem('rodou') && n < 30) { j.atira(); j.vive(ARMA.recarrega); n++; } return n; };
  assert.equal(tiros({ d: 38 }, 'capo'), 6); assert.equal(tiros({ tipo: 'camburao' }, 'capo'), 8); assert.equal(tiros({ tipo: 'camburao' }, 'pneu'), 3);
  const fila = naArma({ tem: 2 }); fila.mira(fila.capo()).limpa().atira(); assert.equal(fila.eventos.find(e => e.e === 'acertou').id, fila.c.id);
});

test('um tranco sem espaço joga quem atira no chão; com espaço, fica de pé, mas não atira', () => {
  const j = naArma(); j.tranco(.6); assert.equal(j.quem(2).func, null); assert.ok(j.quem(2).caido > 0); assert.ok(j.tem('caiu', 2));
  const s = naArma(); s.mao(2, { segura: true }).vive(.05); s.tranco(.6); assert.equal(s.quem(2).func, 'arma'); s.limpa().acao(2, 'tiro').vive(.1); assert.ok(!s.tem('tiro'));
});

test('a marca da arma chama quando há viatura atrás e ninguém nela', () => {
  const j = naArma(), marca = () => j.v(0).lugares.find(l => l.nome === 'arma'); assert.deepEqual([marca().ocupado, marca().chama], [2, false]); j.acao(2, 'sai').vive(.1); assert.deepEqual([marca().ocupado, marca().chama], [null, true]); j.p.viaturas = []; assert.equal(marca().chama, false);
});

test('com o maço na mão, ali se joga o dinheiro; o recuo de um passo não muda a mira guardada', () => { const j = jogo(); j.quem(2).x = LUGARES.traseira; j.quem(2).naMao = 'maco'; assert.equal(j.v(2).eu.frente.nome, 'jogar'); j.anda(PASSO); assert.equal(j.v(2).arma, undefined); });
