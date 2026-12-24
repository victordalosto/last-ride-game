// A rede não pode roubar: a mesma cirurgia, com o servidor longe, tem de dar o mesmo. Dois robôs, em navegadores de mentira: corta, tira e costura.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jogaMuitas, corte } from '../partidas/muitas.js';

const QUANTAS = 90, DISTANCIAS = [0, 0.04, 0.08]; // segundos para cada lado
const rs = await jogaMuitas(DISTANCIAS.flatMap(atraso => Array.from({ length: QUANTAS }, (_, i) => ({ longe: true, semente: i + 1, atraso }))));
const [perto, ...longe] = DISTANCIAS.map((atraso, i) => {
  const l = rs.slice(i * QUANTAS, (i + 1) * QUANTAS), soma = k => l.reduce((s, r) => s + r[k], 0);
  return { atraso, salva: soma('salva') / soma('pegou'), espetada: soma('espetada'), riscou: soma('riscou') / QUANTAS, furou: soma('furou') / QUANTAS, doNada: soma('doNada'), fechou: l.filter(r => r.fechou).length, metade: corte(l.map(r => r.tempo), 0.5) };
}), ida = d => `${d.atraso * 2000} ms de ida e volta: ${JSON.stringify(d)}, contra ${JSON.stringify(perto)}`;

test('de perto ou de longe, a mesma parte das pegadas dá certo, e a ferida fecha', () => {
  assert.ok(perto.salva > 0.15 && perto.fechou > QUANTAS * 0.8, JSON.stringify(perto));
  for (const l of longe) { assert.ok(l.salva > perto.salva - 0.12, ida(l)); assert.ok(l.fechou > perto.fechou - QUANTAS * 0.12, ida(l)); }
});

test('de longe não se corta nem se costura pior, e quase não demora mais', () => {
  for (const l of longe) { assert.ok(l.riscou < perto.riscou + 0.6, ida(l)); assert.ok(l.furou < perto.furou + 0.3, ida(l)); assert.ok(l.metade < perto.metade * 1.3 + 3, ida(l)); }
});

test('quando fere, a tela de quem opera mostrava o porquê: a lâmina fora da linha, a ponta na borda, a agulha longe da marca', () => {
  for (const d of [perto, ...longe]) assert.ok(d.doNada <= Math.max(1, d.espetada * 0.03), JSON.stringify(d));
});
