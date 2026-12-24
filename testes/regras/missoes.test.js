import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSAO, DIFICIL, GERAL } from '../../regras/numeros.js';
import { MISSOES, metasDe } from '../../regras/missoes.js';
import { costurada } from '../../regras/cirurgia.js';
import { resumo } from '../../regras/partida.js';
import { passoRua, apagadoEm } from '../../regras/estrada.js';
import { jogo } from '../apoio/partida.js';

const solo = (missao, op = {}) => jogo({ missao, solo: true, ...op });
const metas = j => Object.fromEntries(metasDe(j.p).map(m => [m.id, m.feita]));

test('cada missão tem os seus números, e cada uma diz quem joga e o que se faz', () => {
  assert.deepEqual(Object.keys(MISSOES).sort(), Object.keys(MISSAO).sort());
  for (const [id, { metas: m }] of Object.entries(MISSOES)) assert.ok(m.length, id);
});

test('online e no treino nada muda: a fuga inteira começa na calma, e o treino é treino', () => {
  const j = jogo(); assert.equal(j.v(0).missao.id, 'fuga'); assert.equal(j.v(0).missao.solo, false); assert.equal(j.p.etapa, 'calma'); assert.equal(j.p.dureza, 1); assert.equal(j.p.folga, 1);
  assert.equal(jogo({ modo: 'treino' }).v(0).missao.id, 'treino');
});

test('é de noite: a fuga e a primeira bala começam escurecendo, e em um minuto é noite fechada; as outras já começam nela', () => {
  const comeca = { fuga: .7, primeira: .7, apagao: 1, nacola: 1, bipe: 1, coracao: 1 };
  for (const [missao, ceu] of Object.entries(comeca)) for (const lugar of [0, 1, 2]) assert.equal(solo(missao).v(lugar).ceu, ceu, `${missao}, lugar ${lugar}`);
  assert.equal(jogo().v(0).ceu, .7, 'online também');
  for (const missao of ['fuga', 'primeira']) { const j = solo(missao); j.anda(30, p => { p.ferida.perdido = 0; }); assert.ok(Math.abs(j.v(0).ceu - .85) < .01); j.anda(31, p => { p.ferida.perdido = 0; }); assert.equal(j.v(0).ceu, 1); }
});

test('primeira bala: rua calma, sem polícia, e acaba quando a ferida fecha', () => {
  const j = solo('primeira'); assert.equal(j.p.viaturas.length, 0);
  j.anda(GERAL.calma + 5, p => { p.ferida.perdido = 0; }); assert.equal(j.p.etapa, 'calma', 'o bipe nunca começa'); assert.equal(j.p.fim, null);
  costurada(j.p.ferida); j.anda(.1); assert.deepEqual([j.p.fim.ganhou, j.p.fim.motivo], [true, 'meta']);
});

test('apagão: já começa fugindo, com o posto adiante; sem a bala fora passa direto, com ela ganha', () => {
  const j = solo('apagao'); assert.equal(j.p.etapa, 'corrida'); assert.equal(Math.round(j.p.rua.posto.z), MISSAO.apagao.posto);
  j.p.van.z = j.p.rua.posto.z; j.anda(.1); assert.equal(j.p.fim, null); assert.deepEqual(j.v(0).aviso, ['bala'], 'o rastreador não faz parte desta');
  Object.assign(j.p.ferida, { tiradas: 1 }); j.p.van.z = j.p.rua.posto.z; j.anda(.1); assert.deepEqual([j.p.fim.ganhou, j.p.fim.motivo], [true, 'posto']); assert.ok(metas(j).posto);
});

test('apagão: quatro quintos da avenida sem poste', () => {
  const parte = missao => { let escuro = 0, total = 0; for (let semente = 1; semente <= 6; semente++) { const { p } = solo(missao, { semente, vazia: false }); for (let z = 100; z < 4000; z += 5) { if (z % 50 === 0) { p.van.z = z; passoRua(p); } total++; if (apagadoEm(p.rua, z)) escuro++; } } return escuro / total; };
  const na = parte('apagao'), normal = parte('fuga'); assert.ok(na > .72 && na < .88, `${(100 * na).toFixed(0)}% no escuro`); assert.ok(normal > .35 && normal < .55, `na fuga, ${(100 * normal).toFixed(0)}%`);
});

test('na cola: sem posto, com a ferida fechada; derrubou doze, acabou', () => {
  const j = solo('nacola'); assert.equal(j.p.rua.posto, null); assert.equal(j.v(1).amigo.mao, false); assert.equal(j.p.ferida.parte, 'pronta');
  const r = solo('nacola', { vazia: false }); r.anda(60, p => { p.viaturas = []; p.van.v = 25; p.van.x = 0; p.rua.carros = []; assert.ok(!p.rua.coisas.some(c => c.tipo === 'boca'), 'não há beco para se esconder'); });
  j.p.policia.derrubadas = MISSAO.nacola.derruba - 1; j.anda(.1); assert.equal(j.p.fim, null); assert.deepEqual(metasDe(j.p), [{ id: 'derruba', feita: false, quanto: [11, 12] }]);
  j.p.policia.derrubadas++; j.anda(.1); assert.equal(j.p.fim.motivo, 'meta');
});

test('o bipe: já toca, e acaba quando a caixinha gruda no caminhão', () => {
  const j = solo('bipe'); assert.ok(j.v(2).bipe); assert.ok(j.v(2).esconderijos); assert.deepEqual(metas(j), { achar: false, soltar: false, grudar: false });
  j.p.rastreador.estado = 'preso'; assert.deepEqual(metas(j), { achar: true, soltar: false, grudar: false });
  j.p.rastreador.estado = 'foi'; j.anda(.1); assert.equal(j.p.fim.motivo, 'meta'); assert.equal(j.p.etapa, 'bipe', 'não vira outra coisa depois');
});

test('coração parado: já começa parado, com a pessoa certa na massagem, e acaba quando ele volta', () => {
  const j = solo('coracao'); assert.equal(j.p.etapa, 'parada'); assert.equal(j.p.coracao.estado, 'torto'); assert.equal(metas(j).coracao, false);
  Object.assign(j.p.coracao, { estado: 'bate', feitos: 1 }); j.anda(.1); assert.equal(j.p.fim.motivo, 'meta');
});

test('difícil: tudo aguenta menos, e a polícia sabe', () => {
  const j = solo('fuga', { dificil: true }); assert.equal(j.p.dureza, DIFICIL.dureza); assert.equal(j.p.folga, DIFICIL.folga); assert.equal(j.v(0).missao.dificil, true);
});

test('difícil, sozinho: a missão traz o que muda nela; online, esses números não entram', () => {
  const { dificil } = MISSAO.primeira; assert.equal(solo('primeira').p.viaturas.length, 0); assert.equal(solo('primeira', { dificil: true }).p.viaturas.length, dificil.policia.comeca.length);
  assert.equal(solo('fuga', { dificil: true }).p.regra.policia.chega, MISSAO.fuga.dificil.policia.chega);
  for (const j of [solo('fuga'), jogo({ dificil: true })]) assert.equal(j.p.regra.policia, undefined);
});

test('sozinho a mão não treme de cansaço', () => {
  const j = solo('fuga'); j.anda(200, p => { p.ferida.perdido = 0; p.policia.cerco = 0; return !p.fim; }); assert.equal(j.v(0).eu.cansaco, 0); assert.equal(j.v(0).eu.treme, 0);
});

test('o resumo do fim diz que missão foi, o que se fez e quantas caíram', () => {
  const j = solo('nacola', { dificil: true }); j.p.policia.derrubadas = 12; j.anda(.1);
  const r = resumo(j.p); assert.deepEqual([r.missao, r.dificil, r.solo, r.derrubadas, r.ganhou], ['nacola', true, true, 12, true]); assert.deepEqual(r.metas, [{ id: 'derruba', feita: true, quanto: [12, 12] }]);
});
