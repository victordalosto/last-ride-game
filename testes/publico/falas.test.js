import test from 'node:test';
import assert from 'node:assert/strict';
import { criaSolo } from '../../publico/solo.js';
import { criaPessoa } from '../apoio/pessoa.js';
import { textoDaFala, FALAS, METAS, URGENTE } from '../../publico/falas.js';
import { MISSOES } from '../../regras/missoes.js';

const ids = Object.keys(MISSOES).filter(m => m !== 'treino');

/** Joga uma missão sem tela, com alguém no lugar da pessoa, e devolve tudo o que se falou e as metas que apareceram. */
function joga(missao, lugar, semente, minutos = 6) {
  const s = criaSolo({ missao, lugar, semente }), pessoa = criaPessoa(s, { semente }), falas = [], metas = new Set(); let teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] };
  for (let t = 0; s.estado === 'partida' && t < minutos * 60e3;) { const { v, ev } = s.quadro(t += 1000 / 60, teclas); for (const e of ev) if (e.e === 'fala') falas.push(e); for (const m of v.missao.metas) metas.add(m.id); teclas = pessoa(v, ev); }
  return { falas, metas: [...metas] };
}

test('em todas as missões, tudo o que os companheiros dizem tem frase no balão, e toda meta tem nome', () => {
  const ditas = new Set();
  for (const [i, missao] of ids.entries()) {
    const { falas, metas } = joga(missao, i % 3, 40 + i);
    assert.ok(falas.length > 2, `${missao}: os companheiros quase não falam (${falas.length})`);
    for (const e of falas) { const texto = textoDaFala(e); ditas.add(e.o); assert.ok(typeof texto === 'string' && texto.length > 1 && !/undefined|null|NaN/.test(texto), `${missao}: ${JSON.stringify(e)} virou ${texto}`); }
    for (const id of metas) assert.ok(METAS[id]?.length === 2, `${missao}: a meta ${id} não tem frase`);
  }
  assert.ok(ditas.size >= 8, `poucas falas diferentes: ${[...ditas]}`);
});

test('uma fala que ninguém escreveu não vira balão, e as urgentes existem', () => {
  assert.equal(textoDaFala({ o: 'isto-nao-existe' }), null);
  for (const o of URGENTE) assert.ok(FALAS[o], o);
  assert.equal(textoDaFala({ o: 'vira', lado: -1 }), 'Vira pra esquerda!'); assert.equal(textoDaFala({ o: 'viatura' }), 'Viatura colada atrás!'); assert.equal(textoDaFala({ o: 'numero', des: 'aranha', n: 3 }), 'Aranha: 3.');
});
