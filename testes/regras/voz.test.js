import test from 'node:test';
import assert from 'node:assert/strict';
import { VOZ, LUGARES } from '../../regras/numeros.js';
import { caminho, comGrito, abafa, barulho, nivelDaVoz, testeDaVoz } from '../../regras/voz.js';

const perto = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} longe de ${b}`);

test('até 1,4 a voz chega inteira; em 5,4 sobram 22%, abafados', () => {
  assert.deepEqual(caminho(-2, -1, true), { vol: 1, corte: 20000 });
  const longe = caminho(-4.4, 1, true); perto(longe.vol, .22, .001); perto(longe.corte, 900, 1);
  const meio = caminho(-3.4, 0, true); perto(meio.vol, .61, .001); assert.ok(meio.corte > 900 && meio.corte < 20000);
  assert.deepEqual(caminho(1, -4.4, true), longe, 'vale igual nos dois sentidos');
});

test('a parede: janelinha aberta deixa 80%, fechada 35% e só os graves', () => {
  const aberta = caminho(LUGARES.volante, 1.5, true), fechada = caminho(LUGARES.volante, 1.5, false);
  assert.deepEqual(aberta, { vol: .8, corte: 3000 }); assert.deepEqual(fechada, { vol: .35, corte: 600 });
  assert.deepEqual(caminho(2.62, 2.2, false), { vol: 1, corte: 20000 }, 'os dois na cabine: a parede não conta');
});

test('grito passa melhor: +4 dB e corte em dobro', () => {
  const g = comGrito({ vol: .35, corte: 600 }, 3), f = comGrito({ vol: .35, corte: 600 }, 2);
  perto(20 * Math.log10(g.vol / .35), 4, .02); assert.equal(g.corte, 1200); assert.deepEqual(f, { vol: .35, corte: 600 });
});

test('o barulho: motor, sirene roubada, cada viatura até 60 m e porta aberta, até 1', () => {
  const b = (d, x = -1) => barulho({ v: 4, sirene: false, viaturas: [], porta: false, janela: true, x, ...d });
  perto(b({ x: 2.6 }).motor, .10, .001); perto(b({ v: 26, x: 2.6 }).motor, .35, .001);
  perto(b({ v: 26, x: -1 }).motor, .35 * .8, .001, 'pela janelinha aberta'); perto(b({ v: 26, x: -1, janela: false }).motor, .35 * .35, .001, 'fechada, a traseira fica mais quieta');
  const quieto = b({}).total;
  perto(b({ sirene: true }).total - quieto, .5, .001); perto(b({ viaturas: [9, 30, 61] }).total - quieto, .2, .001); perto(b({ porta: true }).total - quieto, .25, .001);
  assert.equal(b({ v: 26, sirene: true, viaturas: [9, 10, 12, 13], porta: true }).total, 1);
});

test('barulho no máximo tira 60% da voz', () => { assert.equal(abafa(0), 1); perto(abafa(1), .4, 1e-9); perto(abafa(.5), .7, 1e-9); });

test('cochicho, fala e grito conforme o teste de cada um', () => {
  const n = db => nivelDaVoz(db, { piso: -60, grito: -10 });
  assert.deepEqual([-70, -53, -51, -36, -33, -20, -18, -5].map(n), [0, 0, 1, 1, 2, 2, 3, 3]);
  const calmo = db => nivelDaVoz(db, { piso: -45, grito: -25 }); // microfone ruim: a fala começa junto com o cochicho
  assert.deepEqual([-46, -40, -36, -30].map(calmo), [0, 0, 2, 3]);
  const zerado = db => nivelDaVoz(db, { piso: -90, grito: -10 }); // o corta-ruído do navegador zera o silêncio: um estalo não vira cochicho
  assert.deepEqual([-80, -60, -45, -30].map(zerado), [0, 0, 1, 2]);
});

test('o teste do "segura!" pede 18 dB entre o silêncio e o grito', () => {
  assert.equal(testeDaVoz({ piso: -50, grito: -33 }), false); assert.equal(testeDaVoz({ piso: -50, grito: -32 }), true);
  assert.equal(testeDaVoz({ piso: NaN, grito: -10 }), false);
  assert.ok(VOZ.teste.minimo === 18);
});
