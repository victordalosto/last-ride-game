// O volume da voz de cada um: microfone fraco ou forte, grito, silêncio, chiado. Aqui só as contas; o som de verdade é com os roteiros `voz` e `vozNoJogo`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criaNivelador, NIVEL } from '../../publico/vozes.js';
import { sorteio } from '../../regras/sorteio.js';

const CADA = 0.05, r = sorteio(3);
/** Alguém falando em média neste volume: sílabas que sobem e descem 7 dB, uma pausa a cada segundo e pouco. */
const fala = db => i => i % 24 > 20 ? -75 + 3 * r() : db + 7 * Math.sin(i * 1.7) + 2 * r() - 1;
/** Ouve por tantos segundos. Devolve o ganho no fim, o menor e o maior, e quanto do tempo contou como fala. */
function ouve(n, seg, som) {
  let ultimo, menor = Infinity, maior = -Infinity, vezes = 0; const total = Math.round(seg / CADA);
  for (let i = 0; i < total; i++) { ultimo = n.ouve(som(i), CADA); menor = Math.min(menor, ultimo.ganho); maior = Math.max(maior, ultimo.ganho); vezes += ultimo.falando; }
  return { ...ultimo, menor, maior, parte: vezes / total };
}
const perto = (x, y, folga, oque) => assert.ok(Math.abs(x - y) <= folga, `${oque}: ${x.toFixed(1)}, e era para ser ${y} (${folga} para mais ou para menos)`);

test('microfone fraco e forte chegam do mesmo tamanho, em poucos segundos', () => {
  for (const db of [-16, -24, -34, -46]) { const n = criaNivelador(); perto(db + ouve(n, 3, fala(db)).ganho, NIVEL.alvo, 6, `microfone de ${db} dB, em 3 s`); perto(db + ouve(n, 30, fala(db)).ganho, NIVEL.alvo, 4, `microfone de ${db} dB, em meio minuto`); }
});
test('o "segura!" gritado na sala não deixa a pessoa baixa: em 8 segundos de conversa a voz está no lugar', () => {
  const n = criaNivelador(); ouve(n, 1, () => -78); ouve(n, 1.3, () => -12); perto(-34 + ouve(n, 8, fala(-34)).ganho, NIVEL.alvo, 5, 'depois do grito');
});
test('um grito no meio da conversa: a fala seguinte quase não baixa, e logo volta', () => {
  const n = criaNivelador(), antes = ouve(n, 25, fala(-32)).ganho; ouve(n, 1, () => -12); const logo = ouve(n, 0.2, fala(-32)).ganho; assert.ok(logo > antes - 7, `caiu ${(antes - logo).toFixed(1)} dB`); perto(ouve(n, 5, fala(-32)).ganho, antes, 3, 'cinco segundos depois');
});
test('a pausa entre as palavras ainda é fala; meio segundo calado, não é mais', () => {
  const n = criaNivelador(); ouve(n, 5, fala(-30)); assert.ok(ouve(n, 5.8, fala(-30)).parte > 0.97); assert.equal(ouve(n, 0.3, () => -76).falando, true); assert.equal(ouve(n, 0.3, () => -76).falando, false);
});
test('ventilador, chiado e sobra de eco não viram voz, nem são aumentados', () => {
  for (const [nome, som] of [['silêncio', () => -90], ['chiado baixo', () => -64 + 2 * r()], ['ventilador', () => -50 + 3 * r()], ['sobra de eco', i => -52 + 5 * Math.sin(i)]]) {
    const n = criaNivelador(), antes = ouve(n, 20, fala(-30)).ganho, q = ouve(n, 40, som); assert.ok(q.parte < 0.12, `${nome}: contou como fala em ${(100 * q.parte).toFixed(0)}% do tempo`); assert.ok(q.maior < antes + 5, `${nome}: aumentou ${(q.maior - antes).toFixed(1)} dB`);
  }
});
test('há um limite: um microfone quase mudo não vira só chiado, e um estourado não some', () => {
  const n = criaNivelador(), m = criaNivelador(); assert.equal(ouve(n, 20, fala(-58)).maior <= NIVEL.sobe, true); assert.ok(ouve(m, 20, () => 0).menor >= -NIVEL.baixa); assert.equal(criaNivelador().ouve(-90, CADA).ganho, NIVEL.comeca);
});
