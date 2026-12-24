// O treino a dois, na tela dividida: uma rua só, já com lombada e viatura. Corta, tira e costura, cada parte no seu tempo (ajuste-2.md, B3), e nunca vira um beco sem saída.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jogaMuitas, porJogo, corte } from './muitas.js';

const QUANTAS = 80, SOBRA = 3; // segundos: com 80 rodadas, a metade varia um pouco
const QUEM = [{ habilidade: 0.7, inteira: [38, 65] }, { habilidade: 0.85, inteira: [33, 58] }, { habilidade: 1, inteira: [30, 52] }, { habilidade: 0.85, sozinho: true, inteira: [30, 58] }];
const PARTES = { corte: [9, 15], bala: [18, 35], costura: [6, 10] }; // de quem já jogou
const rs = await jogaMuitas(QUEM.flatMap(({ habilidade, sozinho }) => Array.from({ length: QUANTAS }, (_, i) => ({ treino: true, habilidade, sozinho, semente: i + 1 }))));
const leva = i => rs.slice(i * QUANTAS, (i + 1) * QUANTAS), metade = l => corte(l, 0.5);

QUEM.forEach(({ habilidade, sozinho, inteira: [de, ate] }, i) => test(`${sozinho ? 'um só, uma mão em cada' : `dois, habilidade ${habilidade}`}: a rodada dá trabalho, e acaba`, () => {
  const l = leva(i), q = porJogo(l), t = l.map(r => r.tempo);
  assert.ok(metade(t) >= de - SOBRA && metade(t) <= ate + SOBRA, `metade em ${metade(t).toFixed(0)} s`);
  assert.ok(corte(t, 0.9) < 100, `9 em cada 10 em até ${corte(t, 0.9).toFixed(0)} s`); assert.ok(l.filter(x => !x.tirou).length <= 2, `${l.filter(x => !x.tirou).length} de ${QUANTAS} passaram de 150 s`);
  assert.ok(q.tranco >= 3, `${q.tranco.toFixed(1)} trancos`); assert.ok(q['fala.vira'] >= 0.8, 'e pede para virar');
}));

test('quem já jogou: cortar, tirar e costurar demoram cada um o seu tanto', () => {
  for (const [parte, [de, ate]] of Object.entries(PARTES)) { const t = metade(leva(1).map(r => r.partes[parte] ?? Infinity)); assert.ok(t >= de - SOBRA && t <= ate + SOBRA, `${parte}: metade em ${t.toFixed(1)} s`); }
});

const rua = await jogaMuitas(Array.from({ length: 60 }, (_, i) => ({ treino: true, habilidade: 1, semente: i + 1, manias: ['bala'], ate: 90 })));
test('sem ninguém operar, a rua do treino obriga a uma manobra a cada 9 s ou menos', () => {
  const cada = rua.reduce((s, x) => s + x.dura, 0) / rua.reduce((s, x) => s + x.manobras, 0); assert.ok(cada > 3.5 && cada < 9.5, `uma a cada ${cada.toFixed(1)} s`);
});
