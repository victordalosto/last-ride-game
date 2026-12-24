// Quem joga pela primeira vez aperta tudo. Aqui alguém aperta tudo ao acaso, em todas as missões e com os três personagens, trocando de um para
// o outro no meio: nada pode quebrar, e nenhum número da visão pode virar lixo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criaSolo } from '../../publico/solo.js';
import { MISSAO, TELA } from '../../regras/numeros.js';

const SEGUNDOS = 90, ACOES = ['usa', 'usa', 'usa', 'sai', 'farol', 'seta', 'sirene', 'janela', 'manual', 'clac', 'tiro', 'massagem', 'choque', 'fecha', 'solta', 'procura', 'espaco', 'joga', 'naoExiste'];
const acaso = a => () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
/** O caminho até o primeiro número que não é número, ou null. */
function lixo(x, onde = 'v') {
  if (typeof x === 'number') return Number.isFinite(x) || x === Infinity ? null : onde;
  if (x && typeof x === 'object') for (const k in x) { const r = lixo(x[k], `${onde}.${k}`); if (r) return r; }
  return null;
}

for (const missao of Object.keys(MISSAO)) test(`${missao}: apertando tudo ao acaso, nada quebra`, () => {
  for (const lugar of [0, 1, 2]) {
    const semente = 900 + lugar, r = acaso(semente * 7919 + missao.length), um = L => L[Math.floor(r() * L.length)], ponto = () => [r() * TELA.largura, r() * TELA.altura], s = criaSolo({ missao, lugar, semente, dificil: lugar === 1 });
    const teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] };
    for (let i = 1; s.estado === 'partida' && i < SEGUNDOS * 60; i++) {
      if (r() < .05) teclas.dir = um([-1, 0, 1]); if (r() < .05) teclas.acel = um([-1, 0, 1]); if (r() < .03) teclas.anda = um([-1, 0, 1]); if (r() < .02) teclas.segura = r() < .3;
      if (r() < .06) teclas.esq = !teclas.esq; if (r() < .06) teclas.dirMao = !teclas.dirMao; if (r() < .1) teclas.mira = ponto();
      if (r() < .08) s.acao({ a: um(ACOES), p: ponto(), ...(r() < .3 && { alvo: Math.floor(r() * 30), roda: r() < .5 }), ...(r() < .4 && { liga: r() < .5, lado: um([-1, 1]) }) });
      if (r() < .02) s.acao({ a: 'pede', o: um(['freia', 'acelera', 'esquerda', 'direita', 'luz']), liga: r() < .5 }); if (r() < .02) s.acao({ a: um(['pergunta', 'responde']), p: ponto() });
      if (r() < .006) s.troca(Math.floor(r() * 3));
      const q = s.quadro(i * 1000 / 60, { ...teclas, mira: [...teclas.mira] }); if (q && i % 20 === 0) assert.equal(lixo(q.v), null, `aos ${(i / 60).toFixed(1)} s, com ${lugar}`);
    }
    s.sai?.();
  }
});
