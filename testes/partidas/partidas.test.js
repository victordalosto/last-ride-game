// O alvo da fuga inteira (ajuste-2.md): dá para ganhar e para perder, com dois e com três, e dura uns seis minutos. No Difícil, uns 20 pontos a menos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jogaMuitas, resume, porJogo, corte, media } from './muitas.js';
import { jogaPartida } from '../apoio/turma.js';

const QUANTAS = 60, SOBRA = 0.13; // com 60 partidas, a taxa varia uns 6 pontos para cima e para baixo
const NORMAL = { 0.7: [0.45, 0.60], 0.85: [0.60, 0.75], 1: [0.80, 0.90] }, DIFICIL = { 0.7: [0.25, 0.40], 0.85: [0.40, 0.55], 1: [0.60, 0.70] };
// o Difícil só existe para quem joga sozinho: vale com as regras dali
const COMBOS = [[3, false], [3, true], [2, false]].flatMap(([pessoas, dificil]) => Object.keys(NORMAL).map(h => ({ pessoas, dificil, solo: dificil, habilidade: Number(h) })));
const rs = await jogaMuitas(COMBOS.flatMap(c => Array.from({ length: QUANTAS }, (_, i) => ({ ...c, semente: i + 1 })))), leva = i => rs.slice(i * QUANTAS, (i + 1) * QUANTAS);
const nome = c => `${c.solo ? 'sozinho, com dois companheiros' : c.pessoas + ' pessoas'}, ${c.dificil ? 'Difícil' : 'Normal'}, habilidade ${c.habilidade}`, metade = l => corte(l, 0.5);

COMBOS.forEach((c, i) => test(`${nome(c)}: ganham o bastante, e nem sempre`, () => {
  const r = resume(leva(i)), [de, ate] = (c.dificil ? DIFICIL : NORMAL)[c.habilidade];
  assert.ok(r.vitoria >= de - SOBRA && r.vitoria <= ate + SOBRA, `ganharam ${Math.round(r.vitoria * 100)}%`);
  if (!c.dificil) assert.ok(r.tempo > 270 && r.tempo < 480, `duração mediana de ${r.tempo} s`);
}));

// a cirurgia de quem já jogou, em segundos: nem sai sozinha, nem não sai nunca (B3). O robô é mais rápido que gente
const PARTES = { corte: [8, 15], bala: [11, 35], costura: [6, 10] };
COMBOS.forEach((c, i) => { if (c.habilidade === 0.85) test(`${nome(c)}: cada parte da cirurgia dá trabalho, e sai`, () => {
  const l = leva(i), q = porJogo(l); for (const [parte, [de, ate]] of Object.entries(PARTES)) { const t = metade(l.map(r => r.partes[parte] ?? Infinity)); assert.ok(t >= de && t <= ate, `${parte}: metade em ${t.toFixed(1)} s`); }
  assert.ok(q['fala.freia'] + q['fala.acelera'] + q['fala.vira'] >= 3.5, 'pede manobra a quem dirige'); assert.ok(q['fala.vira'] >= 0.7, `e pede para virar: ${q['fala.vira'].toFixed(1)}`);
  assert.ok(media(l.map(r => r.naCalma.soDirige)) <= 10, 'na calma, ninguém fica muito tempo olhando');
}); });

test('com três, a segunda bala ocupa quem opera na corrida, e a arma trabalha: ninguém fica sem função', () => {
  const l = leva(1), q = porJogo(l); assert.ok(l.filter(r => r.marcos.voltou && r.partes.bala2 !== undefined).length >= l.filter(r => r.marcos.voltou).length * 0.4); assert.ok(q['rodou.tiro'] >= 2.5, `${q['rodou.tiro'].toFixed(1)} no tiro`); assert.ok(q['rodou.van'] >= 1.5, `${q['rodou.van'].toFixed(1)} com a van`); assert.ok(q.fogo >= 0.5 && q.fogo <= 5, `${q.fogo.toFixed(1)} fogos`);
});

test('nenhuma partida simulada fica sem fim', () => { const presas = rs.filter(r => r.motivo === 'tempo'); assert.ok(presas.length <= 3, presas.map(r => `${r.semente} em ${r.etapa}`).join(', ')); });

test('ninguém toca no rastreador: as viaturas cercam', () => { const r = jogaPartida({ semente: 3, manias: ['rastreador'] }); assert.deepEqual([r.ganhou, r.motivo, r.marcos.grudou], [false, 'cerco', undefined]); });
test('ninguém toca na ferida: o coração para de vez', () => { const r = jogaPartida({ semente: 3, manias: ['ferida'] }); assert.deepEqual([r.ganhou, r.motivo, r.balas], [false, 'coracao', 0]); });
test('ninguém faz massagem: ele não volta', () => {
  const r = [1, 2, 3, 4, 5, 6].map(semente => jogaPartida({ semente, manias: ['massagem'] })).find(x => x.etapa === 'parada' && x.motivo === 'coracao'); assert.ok(r, 'alguém tem de chegar à parada'); assert.ok(Math.abs(r.naEtapa - 61.5) < 1, 'três bipes tortos e 60 s');
});
test('chegam ao posto com a bala dentro: passam direto, e a fuga continua', () => {
  const r = [1, 2, 3, 4, 5, 6, 7, 8].map(semente => jogaPartida({ semente, missao: 'apagao', solo: true, habilidade: 1, manias: ['bala'], ate: 400 })).find(x => x.quantos.posto);
  assert.ok(r, 'alguém tem de chegar'); assert.equal(r.balas, 0); assert.equal(r.ganhou ?? false, false);
});

test('com dois, os dois têm sempre o que fazer, e ninguém fica preso numa função só', () => {
  const r = rs.filter(x => x.conta.length === 2 && x.ganhou)[0], funcoes = r.linhas.map(l => new Set(l.replace(/[.>]/g, '')));
  assert.ok(funcoes.every(f => f.size >= 3), r.linhas.join('\n'));
});
