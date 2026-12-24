// Os três acasos na sala: a turma toda ouve a mesma coisa na mesma hora, e a fila segue de uma fuga para a outra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTOS } from '../../regras/numeros.js';
import { predio } from '../apoio/conexao.js';
import { pousa } from '../apoio/acaso.js';

/** A fuga acaba agora, e todos pedem outra. */
function outra(t, turma) {
  const p = t.salas.espia(turma[0].sala); p.coracao.gasto = 1e9; p.policia.cerco = 1; for (let i = 0; i < 40 && !turma[0].ultima('fim'); i++) t.passa(5);
  assert.ok(turma[0].ultima('fim'), 'acabou'); turma.forEach(c => { c.limpa(); c.manda({ t: 'denovo' }); }); t.passa(.3); assert.notEqual(t.salas.espia(turma[0].sala), p, 'é outra partida');
}

test('todos na sala recebem o mesmo som da rua e o mesmo rádio, com a mesma hora de começo; a abelha, só quem está com ela', () => {
  const t = predio(), turma = t.turma(3), p = t.salas.espia(turma[0].sala); p.acaso.rua.falta = .1; p.acaso.radio.toca = { qual: 5, inicio: p.tique }; pousa(p, 1); t.passa(.4);
  const v = turma.map(c => c.v()); for (const x of v) { assert.deepEqual([x.daRua.qual, x.daRua.inicio], [v[0].daRua.qual, v[0].daRua.inicio]); assert.deepEqual(x.radio, v[0].radio); }
  assert.equal(v[0].radio.qual, 5); assert.deepEqual(turma.filter(c => c.v().abelha).map(c => c.lugar), [1]);
});

test('na fuga seguinte da mesma sala, a fila e os relógios continuam de onde estavam', () => {
  const t = predio(), turma = t.turma(3), tocou = [], cada = EVENTOS.rua.sons.length;
  for (let vez = 0; vez < 3; vez++) {
    const p = t.salas.espia(turma[0].sala), { rua, radio, abelha } = p.acaso;
    for (let i = 0; i < 2; i++) { rua.passa = null; rua.falta = .01; t.passa(.1); tocou.push(rua.passa.qual); }
    if (!vez) { radio.trava = 90; abelha.relogio = 200; abelha.veio = true; }
    const antes = { trava: radio.trava, relogio: abelha.relogio }; outra(t, turma); const { acaso } = t.salas.espia(turma[0].sala);
    assert.ok(acaso.radio.trava <= antes.trava && acaso.radio.trava > antes.trava - 60 || antes.trava === 0, 'a trava do rádio continua contando'); assert.ok(acaso.abelha.relogio !== 0, 'o relógio da abelha não volta para o zero');
  }
  assert.equal(new Set(tocou.slice(0, cada)).size, cada, `nenhum repete antes de tocarem todos: ${tocou}`); assert.notEqual(tocou[cada], tocou[cada - 1]);
});

test('voltar para a sala também não esquece; uma sala nova começa do zero', () => {
  const t = predio(), turma = t.turma(2), p = t.salas.espia(turma[0].sala); p.acaso.abelha.relogio = 123; p.coracao.gasto = 1e9; p.policia.cerco = 1; for (let i = 0; i < 40 && !turma[0].ultima('fim'); i++) t.passa(5);
  turma[1].manda({ t: 'sala' }); turma[0].manda({ t: 'comeca' }); t.passa(.2); const q = t.salas.espia(turma[0].sala); assert.notEqual(q, p); assert.ok(q.acaso.abelha.relogio >= 123, String(q.acaso.abelha.relogio));
  const nova = t.turma(2); assert.ok(t.salas.espia(nova[0].sala).acaso.abelha.relogio < 1);
});
