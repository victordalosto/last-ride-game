import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as N from '../../regras/numeros.js';

const pasta = new URL('../../regras/', import.meta.url);

// tira comentários e textos: o que sobra é conta
const limpa = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''");

test('nenhum número do jogo fora de numeros.js', () => {
  const pode = new Set(['0.5', '.5']); // meio é conta, não é ajuste
  const achados = [];
  for (const arq of fs.readdirSync(pasta)) {
    if (arq === 'numeros.js' || !arq.endsWith('.js')) continue;
    limpa(fs.readFileSync(new URL(arq, pasta), 'utf8')).split('\n').forEach((linha, i) => {
      for (const m of linha.matchAll(/(?<![\w.])(\d*\.\d+)(?![\w.])/g)) if (!pode.has(m[1])) achados.push(`${arq}:${i + 1} ${m[1]}`);
    });
  }
  assert.deepEqual(achados, []);
});

test('as regras não conhecem tela, rede, relógio nem Math.random', () => {
  for (const arq of fs.readdirSync(pasta).filter(a => a.endsWith('.js'))) {
    const t = limpa(fs.readFileSync(new URL(arq, pasta), 'utf8'));
    assert.doesNotMatch(t, /Math\.random|Date\.|performance\.|setTimeout|setInterval|\bwindow\b|\bdocument\b|\bfetch\(|from 'node:|\bprocess\b/, arq);
  }
});

test('os números da tabela 4.4 estão no valor inicial, ou dentro da faixa em que faz sentido ajustar', () => {
  const casos = [ // [valor, mínimo, máximo]
    [N.GERAL.folgaPrimeira, 1, 1.3], [N.GERAL.calma, 50, 90], [N.GERAL.respiro, 12, 40], [N.GERAL.sossego, 2, 10], [N.GERAL.parada, 45, 90], [N.GERAL.corrida, 1400, 3200], [N.GERAL.postoSeguinte, 800, 1800],
    [N.VAN.acel, 4, 6], [N.VAN.freio, 7, 11], [N.VAN.dirVai, 4, 8], [N.VAN.curvaV, 16, 26], [N.VAN.curvaDeriva, 2, 5],
    [N.BALA.G, 4.6, 4.6], [N.BALA.atrito, .24, .24], [N.BALA.arrasto, 1.5, 3.5], [N.BALA.cavidade, 1.28, 1.4],
    [N.PINCA.mola, 10, 20], [N.PINCA.inercia, .08, .2], [N.PINCA.pega, .15, .32], [N.PINCA.puxa, 1, 2.2], [N.PINCA.comprido, .5, 1], [N.PINCA.cede, .25, .6], [N.PINCA.sobe, 3, 5], [N.PINCA.borda, .75, .95], [N.PINCA.salva, .8, .95],
    [N.LAMINA.v, .3, .6], [N.LAMINA.lado, .6, 2], [N.LAMINA.risca[0], .09, .35], [N.LAMINA.risca[1], .09, .35], [N.LAMINA.encosta, .1, .3], [N.ANEL.r, .4, .6], [N.COSTURA.acerta, .1, .22], [N.COSTURA.passa, .3, .9], [N.COSTURA.puxa, .1, .6],
    [N.SANGUE.sobe, .03, .07], [N.SANGUE.limpa, .3, 1], [N.SANGUE.gaze, 30, 70],
    [N.GENTE.anda, 3.6, 5.2], [N.GENTE.arranca, .05, .25],
    [N.ARMA.entre, .2, .6], [N.ARMA.recarrega, 1, 2.5], [N.ARMA.alcance, 30, 60], [N.FOGO.primeiro, 3, 9], [N.FOGO.outros, 3, 9], [N.FOGO.cresce, 14, 35], [N.FOGO.some, .4, 1.2], [N.FOGO.volta, .05, .2], [N.FOGO.pula, .5, .95], [N.GENTE.treme, 50, 100], [N.GENTE.firma, 15, 40],
    [N.POLICIA.patrulha, 50, 150], [N.POLICIA.bipe.cada, 11, 24], [N.POLICIA.corrida.cada, 6, 14], [N.POLICIA.cerco.por, 3, 8], [N.POLICIA.v, 22, 27], [N.POLICIA.ataque.cada, 2.5, 6], [N.POLICIA.aviso, .5, 1], [N.POLICIA.naCorrida, 3, 7],
    [N.CAMINHAO.fica, 25, 60], [N.CAMINHAO.folga, .9, 1.25], [N.CAMINHAO.alinha, .8, 1.8],
    [N.RUA.transitoDesde, 30, 70], [N.RUA.livre, 18, 30], [N.TREINO.lombadaPrimeira, 100, 200],
    ...Object.values(N.RUA.densidade).map(d => [d, .5, 1.5]), ...Object.values(N.RUA.operando).map(d => [d, 1, 3.5]), [N.TREINO.densidade, .7, 1.2],
  ];
  for (const [v, a, b] of casos) assert.ok(v >= a && v <= b, `${v} fora de ${a}..${b}`);
});
