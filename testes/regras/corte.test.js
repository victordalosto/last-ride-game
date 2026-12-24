import test from 'node:test';
import assert from 'node:assert/strict';
import { LAMINA, BALA } from '../../regras/numeros.js';
import { criaLinha, comprimento, pontoEm, aoLado } from '../../regras/corte.js';
import { sorteio } from '../../regras/sorteio.js';

const linhas = Array.from({ length: 60 }, (_, i) => criaLinha(sorteio(i + 1)));

test('a linha vai de uma ponta à outra, sempre para a frente, dentro da pele que se vê', () => {
  for (const l of linhas) {
    assert.equal(l.length, LAMINA.pontos); assert.deepEqual([l[0][0], l.at(-1)[0]], [-LAMINA.ate, LAMINA.ate]);
    for (let i = 1; i < l.length; i++) assert.ok(l[i][0] > l[i - 1][0], 'nunca volta');
    assert.ok(Math.max(...l.map(([, w]) => Math.abs(w))) <= LAMINA.onda[1] + .001); assert.ok(l.every(([u, w]) => Math.hypot(u, w) < BALA.cavidade));
  }
});

test('os desenhos variam, e os pontos ficam a distâncias iguais: a lâmina anda no mesmo passo na linha toda', () => {
  assert.ok(new Set(linhas.map(l => l.map(([, w]) => Math.sign(Math.round(w * 50))).join(''))).size >= 4, 'desenhos diferentes');
  for (const l of linhas) { const d = l.slice(1).map((q, i) => Math.hypot(q[0] - l[i][0], q[1] - l[i][1])); assert.ok(Math.max(...d) - Math.min(...d) < .02, String([Math.min(...d), Math.max(...d)])); }
  const { v } = LAMINA; for (const l of linhas) { const t = comprimento(l) / v; assert.ok(t > 4.2 && t < 7.5, `corta de uma vez em ${t.toFixed(1)} s`); }
});

test('andar pela linha: o ponto numa fração, e quanto a mira está acima ou abaixo dela', () => {
  const l = [[-1, 0], [0, 0], [1, .5]]; assert.deepEqual(pontoEm(l, 0), [-1, 0]); assert.deepEqual(pontoEm(l, .5), [0, 0]); assert.deepEqual(pontoEm(l, .75), [.5, .25]); assert.deepEqual(pontoEm(l, 9), [1, .5]);
  assert.deepEqual(aoLado(l, [-.5, .1]), { em: .25, fora: .1 }); assert.deepEqual(aoLado(l, [.5, .25]), { em: .75, fora: 0 }); assert.deepEqual(aoLado(l, [.5, 0]), { em: .75, fora: -.25 });
});

test('a mira antes do começo ou depois do fim vale a ponta: passar do fim da linha não é sair dela', () => {
  for (const l of linhas) { assert.equal(aoLado(l, [-3, l[0][1]]).em, 0); const fim = aoLado(l, [3, l.at(-1)[1]]); assert.equal(fim.em, 1); assert.ok(Math.abs(fim.fora) < 1e-9); }
});

test('ida e volta: em qualquer ponto da linha, a mira está em cima dela', () => {
  for (const l of linhas.slice(0, 20)) for (let f = 0; f <= 1; f += .05) { const q = aoLado(l, pontoEm(l, f)); assert.ok(Math.abs(q.em - f) < 1e-9 && Math.abs(q.fora) < 1e-9, `${f}: ${q.em}, ${q.fora}`); }
});
