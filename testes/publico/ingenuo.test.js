// Quem nunca jogou, com o bisturi na mão: aperta o botão na marca e leva a seta pela linha, sem olhar a van nem esperar a reta. Os robôs dos
// outros testes jogam bem demais para mostrar isto: no segundo teste com gente, quem fazia assim riscava a pele em 6 a 8 de cada 10 cortes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criaSolo } from '../../publico/solo.js';
import { feridaParaTela } from '../../regras/bala.js';
import { pontoEm } from '../../regras/corte.js';

const QUANTAS = 30, NADA = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 200] }, tela = p => feridaParaTela(p).slice(0, 2);

/** Um corte na Primeira bala, com a seta a tantos pixels por segundo. direto: reto até o fim da linha, sem seguir as curvas dela. */
function corta(semente, passo, direto) {
  const s = criaSolo({ missao: 'primeira', lugar: 1, semente }), f = s.partida.ferida; let t = 0, x = 0, riscos = 0, teclas = NADA;
  while (s.estado === 'partida' && f.parte === 'corte' && t < 40e3) {
    const { v, ev } = s.quadro(t += 1000 / 60, teclas), F = v.ferida; riscos += ev.filter(e => e.e === 'espetada').length; teclas = NADA;
    if (!F || v.eu.func !== 'cirurgia') continue;
    const k = F.corte, [de, ate] = [0, 1].map(q => tela(pontoEm(k.linha, q))), marca = tela(pontoEm(k.linha, k.feito));
    if (F.sangue > 0.42) teclas = { ...NADA, esq: true, mira: marca };                                                     // limpa, como a dica manda
    else if (!k.cortando) { x = k.feito; teclas = { ...NADA, mira: marca, dirMao: F.pinca.fora <= 0 && t > 1500 }; }        // um segundo e meio para entender a tela
    else {
      x = Math.min(1, x + passo / (ate[0] - de[0]) / 60); const mira = tela(pontoEm(k.linha, x)); if (direto) mira[1] = de[1] + (ate[1] - de[1]) * x;
      teclas = { ...NADA, mira, dirMao: true };
    }
  }
  return { riscos, abriu: f.parte !== 'corte', seg: t / 1000 };
}
const leva = (passo, direto) => Array.from({ length: QUANTAS }, (_, i) => corta(500 + i, passo, direto)), riscos = l => l.reduce((s, c) => s + c.riscos, 0);

test('seguindo a linha, devagar, depressa ou correndo com o mouse, quase ninguém risca, e a pele abre', () => {
  for (const passo of [80, 200, 500]) {
    const l = leva(passo, false), limpos = l.filter(c => !c.riscos).length;
    assert.ok(limpos >= QUANTAS * 0.9, `a ${passo} pontos por segundo: ${limpos} de ${QUANTAS} sem riscar`);
    assert.ok(l.every(c => c.abriu && c.seg < 20), `a ${passo}: o mais demorado levou ${Math.max(...l.map(c => c.seg)).toFixed(0)} s`);
  }
});

test('ir direto ao fim, sem seguir a linha, risca: ainda é preciso acompanhar as curvas dela', () => {
  assert.ok(riscos(leva(400, true)) >= riscos(leva(400, false)) + QUANTAS / 3);
});
