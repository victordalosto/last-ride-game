// "Vou pra esquerda!" "Tô segurando... vai!" Virar com a bala na pinça é um susto que dá para salvar, e quem foi avisado salva mais.
import test from 'node:test';
import assert from 'node:assert/strict';
import { susto, MANOBRAS } from '../apoio/susto.js';

const cem = x => `${Math.round(100 * x)}%`;
test('trocar de faixa sem aviso derruba a bala muitas vezes, mas não sempre; com aviso, bem menos', () => {
  const sem = susto(MANOBRAS.faixa), com = susto(MANOBRAS.faixa, { avisado: true });
  assert.ok(sem >= 0.4 && sem <= 0.9, `sem aviso, ${cem(sem)}`); assert.ok(com <= 0.7 * sem, `com aviso, ${cem(com)}; sem, ${cem(sem)}`);
});
test('frear assusta menos do que virar: derruba quem começou agora, e quem já jogou salva quase sempre', () => {
  const novo = susto(MANOBRAS.freada, { habilidade: 0.7 }), avisado = susto(MANOBRAS.freada, { habilidade: 0.7, avisado: true }), jogou = susto(MANOBRAS.freada);
  assert.ok(novo >= 0.3 && novo <= 0.8, cem(novo)); assert.ok(avisado <= novo, `com aviso, ${cem(avisado)}; sem, ${cem(novo)}`); assert.ok(jogou <= 0.3, cem(jogou));
});
test('quem joga há tempo salva quase toda troca de faixa; quem começou agora, avisado, salva algumas', () => {
  const tempo = susto(MANOBRAS.faixa, { habilidade: 1 }), novo = susto(MANOBRAS.faixa, { habilidade: 0.7, avisado: true });
  assert.ok(tempo <= 0.3, cem(tempo)); assert.ok(novo <= 0.8, cem(novo));
});
test('ajeitar a van na faixa ou frear aos toques quase nunca derruba: dirigir com cuidado vale a pena', () => {
  for (const m of [MANOBRAS.ajeita, MANOBRAS.toques]) for (const habilidade of [0.7, 0.85, 1]) { const x = susto(m, { habilidade }); assert.ok(x <= 0.2, `${cem(x)} em ${habilidade}`); }
});
