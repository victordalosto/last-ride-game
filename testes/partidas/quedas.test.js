// Alguém cai da conexão no meio de cada função, por uns segundos: a fuga continua, e ainda dá para ganhar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jogaMuitas } from './muitas.js';

const QUEDAS = [3, 2].flatMap(pessoas => ['volante', 'cirurgia', 'caixinha', 'porta', 'massagem', 'arma', 'fogo'].filter(func => pessoas > 2 || func !== 'arma').map(func => ({ pessoas, func }))), VEZES = 12;
const caidas = await jogaMuitas(QUEDAS.flatMap(q => Array.from({ length: VEZES }, (_, i) => ({ pessoas: q.pessoas, habilidade: 1, semente: i + 1, queda: { func: q.func, por: 6 } }))));
QUEDAS.forEach((q, i) => test(`alguém cai no meio (${q.func}, ${q.pessoas} pessoas): a fuga continua e ainda dá para ganhar`, () => {
  const r = caidas.slice(i * VEZES, (i + 1) * VEZES), cairam = r.filter(x => x.caiu); assert.ok(cairam.length >= VEZES * 0.4, `caiu em ${cairam.length} de ${VEZES}`); assert.ok(r.every(x => x.motivo !== 'tempo'), 'ninguém ficou preso');
  assert.ok(cairam.filter(x => x.ganhou).length >= cairam.length * 0.3, `ganharam ${cairam.filter(x => x.ganhou).length} de ${cairam.length}`);
}));
