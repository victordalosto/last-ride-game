import test from 'node:test';
import assert from 'node:assert/strict';
import { sorteio, dado, faixa, escolhe, embaralha } from '../../regras/sorteio.js';

test('mesma semente, mesma sequência', () => {
  const a = sorteio(7), b = sorteio(7), c = sorteio(8);
  const A = Array.from({ length: 50 }, a), B = Array.from({ length: 50 }, b), C = Array.from({ length: 50 }, c);
  assert.deepEqual(A, B);
  assert.notDeepEqual(A, C);
  assert.ok(A.every(x => x >= 0 && x < 1));
});

test('o estado do dado mora num objeto simples: vira JSON e continua do mesmo ponto', () => {
  const p = { dado: 7 }, ref = sorteio(7);
  for (let i = 0; i < 10; i++) assert.equal(dado(p), ref());
  const q = JSON.parse(JSON.stringify(p));
  assert.equal(dado(q), dado(p));
});

test('espalha bem: média perto de meio e nenhum décimo vazio', () => {
  const r = sorteio(123), casas = new Array(10).fill(0); let soma = 0;
  for (let i = 0; i < 20000; i++) { const x = r(); soma += x; casas[Math.floor(x * 10)]++; }
  assert.ok(Math.abs(soma / 20000 - .5) < .01);
  assert.ok(casas.every(n => n > 1800 && n < 2200), casas.join());
});

test('faixa, escolhe e embaralha ficam dentro do pedido e não mexem no original', () => {
  const r = sorteio(3), lista = [1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = 0; i < 200; i++) { const x = faixa(r, -2, 5); assert.ok(x >= -2 && x < 5); assert.ok(lista.includes(escolhe(r, lista))); }
  const m = embaralha(r, lista);
  assert.deepEqual([...m].sort(), lista);
  assert.notDeepEqual(m, lista);
  assert.deepEqual(lista, [1, 2, 3, 4, 5, 6, 7, 8]);
});
