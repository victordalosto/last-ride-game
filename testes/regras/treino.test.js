import test from 'node:test';
import assert from 'node:assert/strict';
import { TREINO, BALA, PINCA } from '../../regras/numeros.js';
import { criaPartida, passo, acao } from '../../regras/partida.js';
import { visao, eventosDe } from '../../regras/visao.js';
import { feridaParaTela, noAnel } from '../../regras/bala.js';
import { pontoEm } from '../../regras/corte.js';

const treino = (op = {}) => criaPartida({ semente: 3, modo: 'treino', gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }], ...op });
const vive = (p, seg, maos = {}, cada) => { for (let i = 0; i < seg * 60; i++) { passo(p, typeof maos === 'function' ? maos() : maos); if (cada?.() === false) break; } };
const mira = (u, w) => feridaParaTela([u, w]).slice(0, 2), vazia = p => { p.rua.carros = []; p.rua.coisas = []; p.viaturas = []; p.rua.prox.transito = p.rua.prox.curva = Infinity; p.rua.curvas = []; };

test('a van já anda a 58 km/h sozinha, e volta a isso depois de frear', () => {
  const p = treino(); vazia(p); vive(p, 3); assert.equal(Math.round(p.van.v * 3.6), 58); vive(p, .5, { 0: { acel: -1 } }); assert.ok(p.van.v < TREINO.v - 3); vive(p, 6); assert.ok(Math.abs(p.van.v - TREINO.v) < .2);
});

test('uma rodada inteira a dois: corta, freia, vira, a bala entra no círculo, sobe, "tlim", costura, e o tempo congela', () => {
  const p = treino(); vazia(p); p.ferida.sangue = .08; const vistos = [], cada = () => { vistos.push(...eventosDe(p, 1).map(e => e.e).filter(e => !['tranco', 'gemido', 'amigo'].includes(e))); p.rua.carros = []; p.rua.coisas = []; p.viaturas = []; p.ferida.sangue = .1; }, F = () => visao(p, 1).ferida;
  assert.equal(F().bala, null, 'com a pele fechada, ninguém sabe onde ela está'); vive(p, 1, { 1: { mira: mira(...F().corte.linha[0]) } }, cada);
  vive(p, 9, () => ({ 1: { dirMao: true, mira: mira(...pontoEm(p.ferida.corte.linha, p.ferida.corte.feito + .06)) } }), () => { cada(); return p.ferida.parte === 'corte'; }); assert.equal(p.ferida.parte, 'bala');
  assert.deepEqual([Math.abs(p.ferida.bala.u), p.ferida.bala.w], BALA.inicio); vive(p, .5, { 0: { acel: -1 } }, cada); vive(p, 1.2, {}, cada); const lado = Math.sign(p.ferida.bala.u);
  p.van.x = lado * 2; for (let i = 0; i < 4 && !noAnel([p.ferida.bala.u, p.ferida.bala.w]); i++) { vive(p, .3, { 0: { dir: -Math.sign(p.ferida.bala.u) } }, cada); vive(p, 1, {}, cada); }
  const { bala, anel } = F(); assert.equal(anel.dentro, true, `${bala.u}, ${bala.w}`); vive(p, .7, { 1: { mira: mira(bala.u, bala.w) } }, cada); acao(p, 1, { a: 'fecha' }); vive(p, PINCA.sobe + .2, { 1: { dirMao: true, mira: mira(0, .1) } }, cada);
  assert.deepEqual(vistos, ['abriu', 'pegou', 'salva', 'tlim']); assert.equal(visao(p, 1).treino.tirou, false, 'ainda falta costurar'); vive(p, PINCA.leva, {}, cada);
  for (const q of F().pontos) { vive(p, .6, { 1: { mira: mira(q.u, q.w) } }, cada); acao(p, 1, { a: 'fecha' }); vive(p, .7, { 1: { mira: mira(q.u, q.w) } }, cada); }
  assert.equal(vistos.at(-1), 'curativo'); const { tempo, tirou } = visao(p, 1).treino; assert.ok(tirou && tempo > 15 && tempo < 35, String(tempo)); vive(p, 1); assert.equal(visao(p, 1).treino.tempo, tempo);
});

test('a rua já tem de tudo desde o começo: carros, uma lombada cedo e uma viatura; e a bala começa num canto ou no outro', () => {
  const lados = new Set(Array.from({ length: 20 }, (_, i) => Math.sign(treino({ semente: i + 1 }).ferida.bala.u))); assert.deepEqual([...lados].sort(), [-1, 1]);
  for (let semente = 1; semente <= 20; semente++) {
    const p = treino({ semente }); let bateu = false, l = null, viaturas = 0, carros = 0; vive(p, 45, {}, () => { l ??= p.rua.coisas.find(c => c.tipo === 'lombada'); bateu ||= p.trancos.some(t => t.tipo === 'lombada'); viaturas = Math.max(viaturas, p.viaturas.length); carros = Math.max(carros, p.rua.carros.length); });
    assert.ok(l.z >= TREINO.lombadaPrimeira && l.z < TREINO.lombadaPrimeira + 200 && bateu, `semente ${semente}: ${l?.z}`); assert.ok(viaturas >= 1 && carros >= 1, `semente ${semente}: ${viaturas} viaturas, ${carros} carros`);
  }
});

test('não há como perder: dez minutos sem ninguém tocar em nada', () => {
  const p = treino(); vive(p, 600); assert.equal(p.fim, null); assert.ok(p.ferida.perdido < 1); assert.equal(p.gente[1].cansaco.cirurgia, 0, 'sozinho não há com quem trocar: a mão não cansa');
});

test('mesma semente e mesmas entradas, mesma partida; e a partida vira JSON sem perder nada', () => {
  const maos = i => ({ 0: { dir: Math.sin(i / 40) > .5 ? 1 : Math.sin(i / 40) < -.5 ? -1 : 0, acel: i % 200 < 30 ? -1 : 0 }, 1: { esq: i % 90 < 20, dirMao: i % 200 < 120, mira: [500 + i % 280, 510] } });
  const a = treino({ rodada: 2 }), b = treino({ rodada: 2 }); let c;
  for (let i = 0; i < 3000; i++) { passo(a, maos(i)); passo(b, maos(i)); if (i === 1500) c = JSON.parse(JSON.stringify(a)); else if (c) passo(c, maos(i)); }
  assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.equal(JSON.stringify(c), JSON.stringify(a), 'guardada no meio e continuada');
});
