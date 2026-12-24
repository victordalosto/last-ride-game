import test from 'node:test';
import assert from 'node:assert/strict';
import { criaTreino, mistura } from '../../publico/rede.js';
import { feridaParaTela } from '../../regras/bala.js';
import { pontoEm } from '../../regras/corte.js';
import { PINCA, COSTURA } from '../../regras/numeros.js';

const SOLTO = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] };

test('mistura duas fotos: número vira meio, inteiro que é nome não, e coisa casa por id', () => {
  const a = { tique: 10, eu: { lugar: 1, x: 0 }, van: { forca: [0, 1] }, rua: { beco: null, carros: [{ id: 1, z: 10 }, { id: 2, z: 50 }] }, bala: null, passo: .9 };
  const b = { tique: 13, eu: { lugar: 2, x: 1 }, van: { forca: [1, 0] }, rua: { beco: null, carros: [{ id: 2, z: 60 }, { id: 3, z: 90 }] }, bala: { u: 1 }, passo: .1 };
  const m = mistura(a, b, .5);
  assert.equal(m.tique, 11.5); assert.deepEqual(m.eu, { lugar: 2, x: .5 }); assert.deepEqual(m.van.forca, [.5, .5]);
  assert.deepEqual(m.rua.carros, [{ id: 2, z: 55 }, { id: 3, z: 90 }]); assert.deepEqual(m.bala, { u: 1 });
  assert.ok(m.passo < .001 || m.passo > .999, 'a passada dá a volta');
  assert.equal(b.tique, 13, 'não mexe nas fotos');
});

test('entrar no beco não mistura a rua: é outro lugar', () => {
  const a = { rua: { x: 2, beco: null } }, b = { rua: { x: 0, beco: { t: 0 } } };
  assert.equal(mistura(a, b, .5).rua.x, 0);
});

test('o treino roda no navegador sem servidor: teclas de um lado, mouse do outro', () => {
  const t = criaTreino({ semente: 5, guarda: null }); let agora = 1000, q = t.quadro(agora, SOLTO);
  const roda = (seg, teclas = {}, cada) => { for (let i = 0; i < seg * 60; i++) { agora += 1000 / 60; q = t.quadro(agora, { ...SOLTO, ...teclas }); cada?.(q); } };
  assert.equal(q.volante.v.eu.func, 'volante'); assert.equal(q.ferida.v.eu.func, 'cirurgia'); assert.ok(q.volante.v.rua && !q.ferida.v.rua && q.ferida.v.ferida && !q.volante.v.ferida);
  const vistos = [], F = () => q.ferida.v.ferida, em = (u, w) => ({ mira: feridaParaTela([u, w]).slice(0, 2) }), cada = q => { vistos.push(...q.ferida.ev.map(e => e.e)); Object.assign(t.partida.rua, { carros: [], coisas: [], curvas: [] }); t.partida.viaturas = []; t.partida.ferida.sangue = .1; };
  roda(.8, em(...F().corte.linha[0]), cada); for (let i = 0; i < 400 && F().parte === 'corte'; i++) roda(1 / 60, { ...em(...pontoEm(F().corte.linha, F().corte.feito + .06)), dirMao: true }, cada); assert.equal(F().parte, 'bala'); assert.ok(F().bala, 'a pele abriu, e ela aparece');
  roda(.4, { acel: -1 }, cada); roda(1.2, {}, cada); for (let i = 0; i < 12 && !F().anel.dentro; i++) { t.partida.van.x = 0; roda(.25, { dir: -Math.sign(F().bala.u) }, cada); roda(.9, {}, cada); } assert.ok(F().anel.dentro, 'com a manobra contrária, ela entra no círculo');
  const { u, w } = F().bala; roda(.6, em(u, w), cada); t.acao({ a: 'fecha' }); roda(PINCA.sobe + .2, { ...em(0, .1), dirMao: true }, cada); assert.equal(vistos.filter(e => e === 'pegou').length, 1); assert.equal(vistos.filter(e => e === 'tlim').length, 1, 'cada evento sai uma vez só');
  roda(PINCA.leva, {}, cada); for (const x of COSTURA.marcas) { roda(.6, em(x, COSTURA.w), cada); t.acao({ a: 'fecha' }); roda(.7, em(x, COSTURA.w), cada); } assert.equal(vistos.filter(e => e === 'ponto').length, 5);
  assert.ok(q.ferida.v.treino.tirou); assert.ok(Math.abs(t.melhor - q.ferida.v.treino.tempo) < .05); t.denovo(); roda(.1); assert.equal(q.ferida.v.treino.rodada, 2); assert.equal(q.ferida.v.treino.tirou, false); assert.equal(F().parte, 'corte');
});

test('voltar de uma aba escondida não dá um salto de minutos', () => {
  const t = criaTreino({ semente: 5, guarda: null }); t.quadro(0, SOLTO);
  const q = t.quadro(600000, SOLTO); assert.ok(q.volante.v.tique < 10, String(q.volante.v.tique));
});

test('fechar a pinça entre dois quadros não se perde, mesmo num clique curto', () => {
  const t = criaTreino({ semente: 5, guarda: null }); t.quadro(0, SOLTO); t.quadro(1000, SOLTO);
  t.acao({ a: 'fecha' }); const evs = []; for (let i = 1; i < 5; i++) evs.push(...t.quadro(1000 + i * 17, SOLTO).ferida.ev.map(e => e.e));
  assert.deepEqual(evs.filter(e => e === 'vazio').length, 1);
});
