import test from 'node:test';
import assert from 'node:assert/strict';
import { criaSolo, desenhoEm } from '../../publico/solo.js';
import { MISSOES } from '../../regras/missoes.js';
import { SOLO, LUGARES, TELA_CAIXA, TELA_TABLET, ESCONDERIJOS, RASTREADOR } from '../../regras/numeros.js';
import { feridaParaTela } from '../../regras/bala.js';
import { esvazia } from '../apoio/rua.js';

const SOLTO = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] };
/** Uma pessoa jogando sozinha, sem navegador. teclas: o que ela segura. */
function pessoa(op = {}) {
  const solo = criaSolo({ semente: 11, ...op }), j = { solo, t: 1000, teclas: { ...SOLTO }, q: null, ev: [], falas: [], p: () => solo.partida,
    anda(seg, cada) { for (let i = 0; i < seg * 60; i++) { j.t += 1000 / 60; j.q = solo.quadro(j.t, j.teclas); j.ev.push(...j.q.ev); j.falas.push(...j.q.ev.filter(e => e.e === 'fala')); if (cada?.(j.q) === false) break; } return j; },
    seguro() { const p = j.p(); p.ferida.perdido = 0; p.policia.cerco = 0; p.coracao.gasto = 0; return j; } };
  j.anda(1 / 60); return j;
}
const JOGAVEIS = Object.keys(MISSOES).filter(m => m !== 'treino');

test('toda missão abre com os três personagens, nas duas dificuldades, e já diz quem é a pessoa', () => {
  for (const missao of JOGAVEIS) for (const lugar of [0, 1, 2]) for (const dificil of [false, true]) {
    const { solo, q } = pessoa({ missao, lugar, dificil });
    assert.equal(q.v.eu.lugar, lugar); assert.deepEqual([q.v.missao.id, q.v.missao.dificil, q.v.missao.solo], [missao, dificil, true]);
    assert.deepEqual(solo.sala.gente.map(g => g.companheiro), [0, 1, 2].map(l => l !== lugar)); assert.equal(solo.estado, 'partida');
  }
  assert.equal(pessoa({ missao: 'nacola' }).solo.lugar, 2, 'sem dizer quem, é a pessoa que a missão pede');
});

test('os companheiros fazem o que a pessoa não está fazendo, e nunca o que é dela', () => {
  const j = pessoa({ missao: 'fuga', lugar: 1 }); j.anda(12);
  assert.equal(j.p().gente[0].func, 'volante'); assert.ok(j.p().van.z > 120, 'alguém dirige'); assert.equal(j.p().ferida.bala.fora, false); assert.equal(j.ev.filter(e => e.e === 'pegou').length, 0, 'ninguém opera por ela');
  const k = pessoa({ missao: 'fuga', lugar: 0 }); k.anda(4); assert.equal(k.p().gente[1].func, 'cirurgia'); assert.equal(k.p().gente[0].func, 'volante'); assert.ok(k.p().van.v < 16, 'sem ela no pedal, a van só perde velocidade');
});

test('trocar é na hora: a visão é a do outro no mesmo instante, e a van não dá salto', () => {
  const j = pessoa({ missao: 'fuga', lugar: 1 }); j.anda(6); const antes = { ...j.p().van };
  j.solo.troca(0); assert.equal(j.solo.lugar, 0); j.anda(1 / 60); assert.equal(j.q.v.eu.func, 'volante'); assert.ok(j.q.v.rua && !j.q.v.ferida);
  assert.ok(Math.abs(j.q.v.rua.x - antes.x) < .2 && Math.abs(j.q.v.van.v - antes.v) < .3);
  assert.deepEqual(j.solo.sala.gente.map(g => g.companheiro), [false, true, true]); j.solo.troca(7); assert.equal(j.solo.lugar, 0);
});

test('quem pega o volante com a mão no bolso não bate: o companheiro segue até a primeira tecla, e só por um instante', () => {
  const j = pessoa({ missao: 'nacola', lugar: 1 }); j.anda(5); j.solo.troca(0);
  let pisou = 0; j.anda(SOLO.segue - .2, () => { if (j.p().van.a !== 0 || j.p().van.dir !== 0) pisou++; }); assert.ok(pisou > 0, 'ele ainda dirige');
  j.anda(1.2); let mexeu = 0; j.anda(3, () => { if (j.p().van.dir !== 0) mexeu++; }); assert.equal(mexeu, 0, 'depois disso o volante é dela');
  const k = pessoa({ missao: 'primeira', lugar: 1 }); k.anda(5); k.solo.troca(0); k.teclas.dir = 1; k.anda(.2); assert.ok(k.p().van.dir > .8, 'a primeira tecla já é dela');
});

test('trocar para quem opera: a ponta anda do mouse dele até o dela, sem pular', () => {
  const j = pessoa({ missao: 'fuga', lugar: 0 }); j.anda(5); j.teclas.mira = [200, 300]; const onde = () => { const { u, w } = j.q.v.ferida.pinca; return feridaParaTela([u, w]); };
  j.solo.troca(1); j.anda(1 / 60); let a = onde(), maior = 0; j.anda(1, () => { const b = onde(); maior = Math.max(maior, Math.hypot(b[0] - a[0], b[1] - a[1])); a = b; });
  assert.ok(maior < 60, `andou ${maior.toFixed(0)} pixels num quadro`);
});

test('com a bala na pinça, ela não cai na troca: o companheiro segura até a pessoa apertar', () => {
  const j = pessoa({ missao: 'primeira', lugar: 0 }); const { ferida } = j.p(); j.anda(3); esvazia(j.p());
  j.anda(40, () => { j.p().van.v = 16; if (!ferida.bala.presa) Object.assign(ferida.bala, { u: 0, w: .1, vu: 0, vw: 0 }); return !ferida.bala.presa; }); assert.ok(ferida.bala.presa, 'o companheiro pegou');
  j.solo.troca(j.p().gente.find(g => g.func === 'cirurgia' && g.manda).lugar); j.anda(1); assert.ok(ferida.bala.presa, 'continua presa'); j.teclas.dirMao = true; j.teclas.mira = feridaParaTela([0, .1]).slice(0, 2); j.anda(.5); assert.ok(ferida.bala.presa, 'e agora é ela quem segura');
  j.teclas.dirMao = false; j.anda(.1); assert.equal(ferida.bala.presa, false, 'soltou, caiu');
});

test('onde há um companheiro, E tira ele dali: o lugar é da pessoa', () => {
  const j = pessoa({ missao: 'fuga', lugar: 2 }); j.anda(1); const eu = j.p().gente[2]; assert.equal(eu.func, null);
  eu.x = LUGARES.ferida; j.solo.acao({ a: 'usa' }); j.anda(.1); assert.equal(eu.func, 'cirurgia'); assert.equal(eu.manda, true); assert.ok(!(j.p().gente[1].func === 'cirurgia' && j.p().gente[1].manda));
  j.solo.acao({ a: 'sai' }); eu.x = LUGARES.volante; j.anda(.1); j.solo.acao({ a: 'usa' }); j.anda(.1); assert.deepEqual([eu.func, eu.manda], ['volante', true]); assert.equal(j.p().trava.resta, 0);
  j.anda(3); assert.equal(j.p().gente.some(g => g.func === 'cirurgia'), false, 'ela acabou de sair dali: ninguém corre para o lugar dela'); j.anda(4); assert.equal(j.p().gente.find(g => g.func === 'cirurgia')?.lugar < 2, true, 'uns segundos depois alguém volta para a ferida');
});

test('ela cai da arma num tranco: ninguém rouba o lugar antes de ela levantar. Demorou, alguém assume', () => {
  const j = pessoa({ missao: 'nacola', lugar: 2 }); j.anda(.2); const eu = j.p().gente[2]; assert.equal(eu.func, 'arma'); Object.assign(eu, { func: null, manda: false, caido: 1.2 });
  let roubou = false; j.anda(4.5, () => { j.seguro(); if (j.p().gente.some(g => g !== eu && g.func === 'arma')) roubou = true; }); assert.equal(roubou, false); assert.ok(!j.falas.some(f => f.o === 'assumo' && f.onde === 'arma'));
  j.anda(8, () => { j.seguro(); for (const c of j.p().viaturas) c.d = Math.min(c.d, 40); return !j.p().gente.some(g => g.func === 'arma'); }); assert.equal(j.p().gente.find(g => g.func === 'arma')?.lugar, 1);
});

test('quem opera sozinho faz as duas coisas: nenhum companheiro pega a gaze enquanto a ferida é dela', () => {
  for (const missao of ['primeira', 'apagao', 'fuga']) {
    const j = pessoa({ missao, lugar: 1 }); let ajudou = 0; j.anda(20, () => { j.seguro(); if (j.p().gente.some(g => g.lugar !== 1 && g.func === 'cirurgia')) ajudou++; }); assert.equal(ajudou, 0, missao); assert.equal(j.p().gente[1].func, 'cirurgia');
  }
  const k = pessoa({ missao: 'primeira', lugar: 0 }); k.anda(3); assert.equal(k.p().gente.filter(g => g.func === 'cirurgia').length, 2, 'com um companheiro operando, o outro ajuda');
});

test('pedir pelas teclas: quem dirige freia, vira e acelera enquanto ela segura', () => {
  const j = pessoa({ missao: 'primeira', lugar: 1 }); esvazia(j.p()); j.anda(4); const { van } = j.p();
  const pede = (o, liga) => j.solo.acao({ a: 'pede', o, liga });
  const antes = van.v; pede('freia', true); j.anda(.7); assert.ok(van.v < antes - 3, `de ${antes.toFixed(1)} para ${van.v.toFixed(1)}`); assert.ok(j.falas.some(f => f.de === 1 && f.o === 'freia'), 'o pedido dela também é uma fala');
  pede('freia', false); j.anda(.4); const parou = van.v; j.anda(.5); assert.ok(van.v > parou - 1, 'soltou, ele para de frear');
  pede('acelera', true); j.anda(.8); assert.ok(van.v > parou + 2); pede('acelera', false); j.anda(.5);
  van.x = -3.55; j.anda(.5); let x = van.x; pede('direita', true); j.anda(.8); assert.ok(van.x > x + .8, 'virou à direita'); pede('direita', false); j.anda(1); x = van.x; pede('esquerda', true); j.anda(.8); assert.ok(van.x < x - .8); pede('esquerda', false);
  van.x = 2.4; j.anda(.5); /* ele vê com atraso */ van.x = 2.4; j.falas.length = 0; pede('direita', true); j.anda(.8); pede('direita', false); assert.ok(j.falas.some(f => f.de === 0 && f.o === 'abre' && f.lado === 1), 'encostado no meio-fio, ele avisa que vai abrir primeiro'); j.anda(6, () => !j.falas.some(f => f.o === 'vou')); assert.ok(j.falas.some(f => f.de === 0 && f.o === 'vou' && f.lado === 1), 'e depois vira para onde ela pediu');
});

test('os companheiros falam por eventos, com o que o balão precisa e nada mais', () => {
  const j = pessoa({ missao: 'fuga', lugar: 0 }); j.anda(20, () => { j.seguro(); }); assert.ok(j.falas.length > 2);
  for (const f of j.falas) { assert.notEqual(f.de, 0, 'ninguém fala por ela'); assert.equal(typeof f.o, 'string'); assert.deepEqual(Object.keys(f).filter(k => !['e', 'de', 'o', 'lado', 'des', 'n', 'onde'].includes(k)), []); }
  const { de } = j.falas.at(-1); assert.ok(de === 1 || de === 2);
  let boca = 0; const k = pessoa({ missao: 'fuga', lugar: 0 }); k.anda(20, q => { k.seguro(); if (q.v.outros.some(o => o.nivel >= 2)) boca++; }); assert.ok(boca > 60, 'e a boca mexe');
});

test('sozinho na caixinha: pergunta o número de um desenho, e quem está com o manual responde', () => {
  const j = pessoa({ missao: 'bipe', lugar: 2 }), { rastreador: r, gente } = j.p(); r.onde = 'maca'; r.x = gente[2].x = ESCONDERIJOS.maca; r.estado = 'preso'; j.solo.acao({ a: 'usa' }); j.anda(3, () => { j.seguro(); });
  assert.equal(gente[2].func, 'caixinha'); j.falas.length = 0; const i = r.botoes.findIndex(b => !b.certo), { des } = r.botoes[i];
  j.solo.acao({ a: 'pergunta', p: TELA_CAIXA.botoes[i] }); j.anda(8, () => { j.seguro(); return !j.falas.some(f => f.o === 'numero'); });
  assert.ok(j.falas.some(f => f.de === 2 && f.o === 'desenho' && f.des === des)); const resposta = j.falas.find(f => f.o === 'numero'); assert.ok(resposta && resposta.de !== 2 && resposta.des === des && resposta.n >= 1);
});

test('sozinho com o manual: o companheiro diz o desenho, e o clique no tablet manda o número', () => {
  const j = pessoa({ missao: 'bipe', lugar: 1 }), { rastreador: r } = j.p(); r.estado = 'preso'; j.solo.acao({ a: 'manual' });
  let respondidas = 0; j.anda(150, () => { // cada batida derruba quem não se segura, e aí é abrir de novo
    j.seguro(); if (!j.p().gente[1].manual) j.solo.acao({ a: 'manual' }); const pediu = j.falas.filter(f => f.o === 'desenho').length;
    if (pediu > respondidas) { const { des } = j.falas.findLast(f => f.o === 'desenho'), i = r.manual.findIndex(m => m.des === des), { em, cada } = TELA_TABLET.van; j.solo.acao({ a: 'responde', p: [em[0] + i % 4 * cada[0], em[1] + Math.floor(i / 4) * cada[1]] }); respondidas = pediu; }
    return r.estado === 'preso';
  });
  assert.ok(respondidas >= 3, `respondeu ${respondidas}`); assert.notEqual(r.estado, 'preso', 'com os números dela, ele solta a caixinha'); assert.equal(j.ev.filter(e => e.e === 'erro').length <= 1, true);
});

test('o tablet: cada desenho no seu lugar, em cada cena; fora deles, nenhum', () => {
  for (const [onde, { em, cada }] of Object.entries(TELA_TABLET)) for (let i = 0; i < 8; i++) assert.equal(desenhoEm([em[0] + i % 4 * cada[0] + 20, em[1] + Math.floor(i / 4) * cada[1] - 20], onde), i, `${onde} ${i}`);
  assert.equal(desenhoEm([20, 700], 'van'), -1);
});

test('pausa: o tempo para, e na volta não corre atrás do que passou', () => {
  const j = pessoa({ missao: 'primeira', lugar: 0 }); j.anda(1); const { tique } = j.p(); let avisos = 0; j.solo.aoMudar(() => avisos++);
  j.solo.pausa(true); j.anda(2); assert.equal(j.p().tique, tique); assert.equal(j.solo.sala.pausa, true); j.solo.pausa(false); j.anda(1); assert.ok(Math.abs(j.p().tique - tique - 60) < 8); assert.equal(avisos, 2);
  j.t += 60000; const k = j.p().tique; j.anda(1 / 60); assert.ok(j.p().tique - k < 9, 'nem quem só parou de chamar quadro()');
});

test('acabou: a cena ainda anda um pouco, depois vem o fim com o resumo; de novo é outra rua, com a mesma missão', () => {
  const j = pessoa({ missao: 'nacola', lugar: 2 }), estados = []; j.solo.aoMudar(() => estados.push(j.solo.estado)); j.p().policia.derrubadas = 12; j.anda(.5);
  assert.equal(j.solo.estado, 'partida'); assert.equal(j.q.v.fim.motivo, 'meta'); const { z } = j.p().van; j.anda(.5); assert.ok(j.p().van.z > z, 'a van segue');
  j.anda(SOLO.fim); assert.equal(j.solo.estado, 'fim'); assert.deepEqual(estados, ['fim']); assert.deepEqual([j.solo.sala.fim.missao, j.solo.sala.fim.ganhou, j.solo.sala.fim.solo], ['nacola', true, true]);
  assert.equal(j.ev.filter(e => e.e === 'fim').length, 1, 'o evento sai uma vez só');
  const semente = j.p().semente; j.solo.denovo(); assert.equal(j.solo.estado, 'partida'); assert.equal(j.solo.sala.fim, null); assert.notEqual(j.p().semente, semente); assert.equal(j.p().missao.id, 'nacola');
});

test('parado, sem fazer nada, a pessoa perde a fuga inteira', () => {
  for (const lugar of [0, 1]) { const j = pessoa({ missao: 'fuga', lugar }); j.anda(600, () => j.solo.estado === 'partida'); assert.equal(j.solo.sala.fim?.ganhou, false, `lugar ${lugar}`); }
});

test('O bipe não acaba na hora em que gruda: espera o caminhão ir embora e a polícia passar, mesmo que a pessoa saia da porta antes', () => {
  for (const cedo of [false, true]) {
    const solo = criaSolo({ missao: 'bipe', lugar: 2, semente: 7 }), p = solo.partida, g = p.gente[2]; let i = 0; const parado = { dir: 0, acel: 0, anda: 0, segura: true, esq: false, dirMao: false, mira: [640, 500] }, quadro = () => solo.quadro(++i * 1000 / 60, parado);
    quadro(); Object.assign(p.rastreador, { estado: 'foi', olha: RASTREADOR.olha }); Object.assign(g, { func: 'porta', manda: true, naMao: null }); if (cedo) solo.acao({ a: 'sai' });
    let t = 0; while (solo.estado === 'partida' && t < 20) { quadro(); t += 1 / 60; } assert.equal(solo.estado, 'fim'); assert.ok(t > RASTREADOR.olha - .2 && t < RASTREADOR.olha + 3, `${cedo ? 'saiu' : 'ficou'}: ${t.toFixed(1)} s`);
  }
});
