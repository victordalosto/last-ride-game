import test from 'node:test';
import assert from 'node:assert/strict';
import { le, criaLimite, LIMITES } from '../../servidor/mensagens.js';

const E = { t: 'e', n: 3, dir: 1, acel: -1, anda: 0, segura: false, esq: true, dirMao: false, mira: [10, 20], nivel: 2, visto: 100, doi: true };
const m = o => le(JSON.stringify(o));

test('entrada certa passa inteira; número fora da faixa é cortado', () => {
  assert.deepEqual(m(E), E);
  assert.deepEqual(m({ ...E, dir: 99, acel: -.4, mira: [-50, 9999], nivel: 40 }), { ...E, dir: 1, acel: -1, mira: [0, 720], nivel: 3 });
});

test('campo de tipo errado, faltando ou torto descarta a mensagem', () => {
  for (const ruim of [{ dir: '1' }, { mira: 5 }, { mira: [1] }, { mira: [1, 'x'] }, { mira: [1, null] }, { segura: 1 }, { esq: 'sim' }, { n: null }, { nivel: {} }, { visto: 'x' }, { doi: 1 }]) assert.equal(m({ ...E, ...ruim }), null, JSON.stringify(ruim));
  for (const t of ['', 'x', '{', '[]', 'null', '7', '"e"', '{"t":"nada"}', '{"t":"__proto__"}', '{"t":"constructor"}', '{"t":["e"]}']) assert.equal(le(t), null, t);
  assert.equal(le(JSON.stringify(E).replace('"n":3', '"n":1e999')), null);
});

test('só os campos conhecidos passam: nada de contrabando', () => {
  assert.deepEqual(m({ ...E, extra: 1, __proto__: { admin: true } }), E); assert.deepEqual(m({ t: 'comeca', semente: 5 }), { t: 'comeca' });
});

test('entrar: código arrumado, e só chaves com cara de chave', () => {
  const k = 'a'.repeat(32); assert.deepEqual(m({ t: 'entra', sala: ' van2c47 ', chaves: [k, 'curta', 7, 'Z'.repeat(32)] }), { t: 'entra', sala: 'VAN2C47', chaves: [k] });
  assert.deepEqual(m({ t: 'entra', chaves: [] }), { t: 'entra', chaves: [] }); assert.equal(m({ t: 'entra', sala: 5, chaves: [] }), null); assert.equal(m({ t: 'entra', chaves: 'x' }), null);
  assert.equal(m({ t: 'entra', chaves: Array(40).fill(k) }).chaves.length, 20);
  assert.equal(m({ t: 'entra', chaves: [], minha: k }).minha, k); assert.equal('minha' in m({ t: 'entra', chaves: [], minha: 'x' }), false);
});

test('profissão, pronto, ação e sinal', () => {
  assert.deepEqual(m({ t: 'prof', p: 'cir' }), { t: 'prof', p: 'cir' }); assert.equal(m({ t: 'prof', p: 'hacker' }), null); assert.equal(m({ t: 'prof', p: 'toString' }), null);
  assert.deepEqual(m({ t: 'pronto', mic: false }), { t: 'pronto', mic: false }); assert.deepEqual(m({ t: 'pronto', mic: true, piso: -300, grito: 5 }), { t: 'pronto', mic: true, piso: -120, grito: 0 }); assert.equal(m({ t: 'pronto', mic: true }), null);
  assert.deepEqual(m({ t: 'carga', pronta: false }), { t: 'carga', pronta: false }); assert.equal(m({ t: 'carga', pronta: 'sim' }), null); assert.equal(m({ t: 'carga' }), null);
  assert.deepEqual(m({ t: 'a', a: 'fecha', p: [.1, .2], k: 33.4 }), { t: 'a', a: 'fecha', p: [.1, .2], k: 33.4 }); assert.deepEqual(m({ t: 'a', a: 'fecha', p: [.1, .2], v: [900, -1], k: 3 }).v, [50, -1]); assert.deepEqual(m({ t: 'a', a: 'procura', liga: true }), { t: 'a', a: 'procura', liga: true }); assert.deepEqual(m({ t: 'a', a: 'seta', lado: -1 }), { t: 'a', a: 'seta', lado: -1 });
  assert.deepEqual(m({ t: 'a', a: 'tiro', alvo: null, roda: false, passa: true }), { t: 'a', a: 'tiro', alvo: null, passa: true, roda: false }); assert.deepEqual(m({ t: 'a', a: 'tiro', alvo: 7, roda: true, passa: 'x' }), { t: 'a', a: 'tiro', alvo: 7, roda: true });
  for (const ruim of [{ a: 'explode' }, { a: 5 }, { a: 'fecha', p: 'x' }, { a: 'fecha', k: 'x' }, { a: 'seta', lado: 9 }, { a: 'procura', liga: 1 }]) assert.equal(m({ t: 'a', ...ruim }), null, JSON.stringify(ruim));
  assert.deepEqual(m({ t: 'sinal', para: 1, d: { sdp: 'x' } }), { t: 'sinal', para: 1, d: { sdp: 'x' } }); assert.equal(m({ t: 'sinal', para: 7, d: {} }), null); assert.equal(m({ t: 'sinal', para: 1, d: 'x' }), null);
});

test('acima de 2 KB derruba; o acerto da voz, que é maior, vai até 8 KB', () => {
  assert.equal(m({ ...E, lixo: 'x'.repeat(LIMITES.json) }), 'grande'); assert.equal(m({ t: 'sinal', para: 1, d: { sdp: 'x'.repeat(5000) } }).t, 'sinal'); assert.equal(m({ t: 'sinal', para: 1, d: { sdp: 'x'.repeat(9000) } }), 'grande');
});

test('60 de cada tipo por segundo passam sempre; uma rajada também, porque a rede engasga; abuso, não', () => {
  let agora = 0; const pode = criaLimite(() => agora);
  for (let i = 0; i < 600; i++) { agora += 1 / 60; assert.ok(pode('e')); } // dez segundos no limite
  agora = 100; let ok = 0; for (let i = 0; i < 500; i++) ok += pode('e'); assert.equal(ok, LIMITES.rajada); assert.equal(pode('a'), true, 'tipos diferentes contam separado');
  const f = criaLimite(() => agora); let caiu = null; for (let i = 0; i < 1000 && caiu === null; i++) { agora += 1 / 120; if (!f('e')) caiu = i / 120; } assert.ok(caiu > 1.5 && caiu < 2.5, `120 por segundo cai em ${caiu} s`);
});
