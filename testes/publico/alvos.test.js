// O que está embaixo da mira de quem atira: a viatura, o pneu, e quem passa fazendo barulho, que tapa os de trás.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criaAlvos } from '../../publico/cenas/alvos.js';
import { TELA_ARMA } from '../../regras/numeros.js';

// a rua reta, vista da porta de trás: o que está à direita da van aparece à esquerda
const { olho, lente, meio } = TELA_ARMA, naTela = ([x, y, z]) => { const k = lente / Math.max(.01, 100 - z); return [meio[0] - x * k, meio[1] + (olho - y) * k, k]; };
function cena({ viaturas = [], passa = null }) { const soltos = [], R = { x: 0, z: 100, v: 16, viaturas: viaturas.map(c => ({ tipo: 'viatura', v: 16, giro: 0, fora: 0, vida: 1, ...c })), passa: passa && { v: 16, giro: 0, ...passa } }; return { R, soltos, A: criaAlvos({ naTela, solta: o => soltos.push(o) }, { clarao() {} }) }; }
const em = (x, y, z) => naTela([x, y, z]).slice(0, 2);

test('a viatura e o pneu dela se acertam', () => {
  const { A, R } = cena({ viaturas: [{ id: 5, x: 0, z: 80 }] }); assert.deepEqual(A.procura(R, em(0, .9, 82)).naMira, { alvo: 5, roda: false }); assert.deepEqual(A.procura(R, em(.8, .3, 81.6)).naMira, { alvo: 5, roda: true }); assert.deepEqual(A.procura(R, em(5, .9, 82)).naMira, { alvo: null, roda: false });
});

test('quem passa fazendo barulho tapa a viatura de trás, e a da frente tapa ele', () => {
  const ovo = { tipo: 'ovo', x: 2.65, z: 80 }, atras = cena({ viaturas: [{ id: 7, x: 3.7, z: 70 }], passa: ovo }), mira = em(2.65, 1, 82.1);
  const r = atras.A.procura(atras.R, mira); assert.deepEqual(r.naMira, { alvo: null, roda: false, passa: true }); assert.equal(r.pneus.length, 0, 'pneu tapado não acende');
  const frente = cena({ viaturas: [{ id: 7, x: 2.65, z: 93.5 }], passa: ovo }); assert.equal(frente.A.procura(frente.R, em(2.65, 1, 95.6)).naMira.alvo, 7);
  const lado = cena({ viaturas: [{ id: 7, x: -2, z: 80 }], passa: ovo }); assert.equal(lado.A.procura(lado.R, em(-2, .9, 82)).naMira.alvo, 7);
});

test('o chumbo nele só solta faísca, onde a mira estava; na moto, sempre no motor', () => {
  const { A, R, soltos } = cena({ passa: { tipo: 'ovo', x: 2.65, z: 92 } }); A.raspa(R, em(3, 1.4, 94.15)); assert.ok(soltos.length > 10 && soltos.every(o => o.o === 'faisca' && Math.abs(o.x - 3) < .3 && Math.abs(o.y - 1.4) < .1), JSON.stringify(soltos[0]));
  const moto = cena({ passa: { tipo: 'pivete', x: 2.65, z: 92 } }); moto.A.raspa(moto.R, em(2.65, 1.1, 93.1)); assert.ok(moto.soltos.length && moto.soltos.every(o => o.y <= .6)); const nada = cena({}); nada.A.raspa(nada.R, [640, 400]); assert.equal(nada.soltos.length, 0);
});
