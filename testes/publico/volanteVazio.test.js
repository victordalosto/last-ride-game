// O aviso de que ninguém está no volante: quando aparece, o que diz da trava do Motorista, e quando some. A van, a trava e a rua são as de verdade.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criaVolanteVazio } from '../../publico/volanteVazio.js';
import { PASSO, VAN } from '../../regras/numeros.js';
import { DOIS, partidaEm } from '../apoio/partida.js';
import { visao } from '../../regras/visao.js';

const SEM_MOTORISTA = [{ lugar: 0, prof: 'ati' }, { lugar: 1, prof: 'cir' }];

/** Dois na van: o lugar 0 dirige e o 1 olha, 30 vezes por segundo. olha(segundos) devolve o que o aviso disse: [quando, null ou quanto falta da trava]. */
function van(gente = DOIS) {
  const j = partidaEm('bipe', { gente }), aviso = criaVolanteVazio(); let t = 0, evs = [];
  return { j, olha(seg, cada) {
    const l = [];
    j.anda(seg, (p, i) => {
      p.viaturas.length = 0; p.policia.proxima = Infinity; // sem polícia: aqui a fuga não pode acabar
      t += PASSO; evs.push(...j.ev(1)); cada?.(p, t); if (i % 2) return;
      const q = aviso.quadro(j.v(1), evs, 2 * PASSO); evs = []; l.push([t, q && q.trava]);
    });
    return l;
  } };
}
const primeiro = (l, sim) => l.find(([, q]) => sim(q))?.[0], perto = (x, y, folga) => assert.ok(Math.abs(x - y) <= folga, `${x?.toFixed(2)}, e era para ser ${y} (${folga} para mais ou para menos)`);

test('com alguém dirigindo, nenhum aviso', () => { const { olha } = van(); assert.ok(olha(3).every(([, q]) => q === null)); });

test('largou e pegou de novo em meio segundo: nada pisca na tela', () => {
  const { j, olha } = van(); j.acao(0, 'sai'); const l = olha(0.5); j.acao(0, 'usa'); assert.ok([...l, ...olha(3)].every(([, q]) => q === null)); assert.equal(j.quem(0).func, 'volante');
});

test('sem o Motorista não há trava: em 0,8 s o aviso diz que a van está parando, e fica até alguém sentar', () => {
  const { j, olha } = van(SEM_MOTORISTA); assert.equal(j.quem(0).func, 'volante'); j.acao(0, 'sai'); const v = j.p.van.v, l = olha(3);
  perto(primeiro(l, q => q !== null), 0.8, 0.07); assert.ok(l.every(([, q]) => !q)); assert.ok(j.p.van.v < v - 3, 'a van perdeu velocidade mesmo');
  j.acao(0, 'usa'); assert.ok(olha(1).slice(1).every(([, q]) => q === null));
});

test('o Motorista larga: a barra da trava desce de 1 a 0 em 12 segundos, e só então a van está parando', () => {
  const { j, olha } = van(); j.acao(0, 'sai'); const l = olha(14).filter(([, q]) => q !== null);
  perto(l[0][0], 0.8, 0.07); perto(l[0][1], 1 - 0.8 / VAN.trava, 0.02); assert.ok(l.every(([, q], i) => !i || q <= l[i - 1][1]), 'a barra nunca sobe');
  perto(primeiro(l, q => q === 0), VAN.trava, 0.15); assert.equal(l.at(-1)[1], 0);
});

test('uma curva acaba a trava antes da hora: o aviso nota em menos de 1 segundo, e nunca antes', () => {
  for (const longe of [20, 45, 80]) {
    const { j, olha } = van(); j.p.rua.curvas.push({ id: -1, z: j.p.van.z + longe, comp: 30, lado: 1, forca: 0.8 }); j.acao(0, 'sai'); let acabou = null;
    const l = olha(11, (p, t) => { if (acabou === null && p.trava.resta <= 0) acabou = t; }), notou = primeiro(l, q => q === 0);
    assert.ok(acabou && acabou < 9, `a curva a ${longe} m acaba a trava`); assert.ok(notou >= acabou && notou - acabou < 1, `acabou em ${acabou.toFixed(1)} s, e o aviso notou em ${notou?.toFixed(1)}`);
  }
});

test('frear atrás de um carro lento, ou perder velocidade numa batida, não parece o fim da trava', () => {
  const { j, olha } = van(); j.p.van.v = 20; j.acao(0, 'sai');
  const l = olha(11, (p, t) => { if (t > 2 && t < 2.6) p.van.v = Math.max(9, p.van.v - VAN.freio * PASSO); if (Math.abs(t - 5) < PASSO / 2) p.van.v -= 2.5; });
  assert.ok(j.p.van.v < 13); assert.equal(primeiro(l, q => q === 0), undefined);
});

test('quem senta solta a trava. Largou de novo sem ela pronta: não há o que segure', () => {
  const { j, olha } = van(); j.acao(0, 'sai'); assert.ok(olha(3).at(-1)[1] > 0.7); j.acao(0, 'usa'); assert.equal(olha(1).at(-1)[1], null); j.acao(0, 'sai');
  const l = olha(2).filter(([, q]) => q !== null); assert.ok(l.length > 20 && l.every(([, q]) => q === 0));
});

test('na tela dividida e depois do fim, nenhum aviso', () => {
  const v = visao(partidaEm('bipe', { gente: DOIS }).p, 1), vazia = { ...v, outros: v.outros.map(o => ({ ...o, func: null })) };
  const diz = m => { const a = criaVolanteVazio(); a.quadro({ ...vazia, ...m }, [], 1); return a.quadro({ ...vazia, ...m }, [], 1); };
  assert.deepEqual(diz({}), { trava: 0 }); assert.equal(diz({ modo: 'treino' }), null); assert.equal(diz({ fim: { ganhou: false, motivo: 'cerco' } }), null);
});
