// 2. A corrida: os quatro saem da fumaca do cofre, um atras do outro, com o alarme girando.
import { tremula } from '../../palco/clima.js';
import { CORRE } from './tempos.js';
import { METRO, mistura, passo, prende, RUBRO, vai, vezes } from './oficina.js';

// quem, em que segundo sai da boca do cofre, e com que passo
const FILA = [['ati', .05, 0], ['moto', .34, 3], ['cir', .62, 6], ['amigo', .95, 1]], BOCA = 165, PISO = 560;

export const criaCorrida = ({ comp, clima, notas, comeca, escurece, pessoa, janela }) => ({
  comeca() { notas.limpa(); },
  desenha(t, vista, dt) {
    const d = t - CORRE, gira = d * 7.4, fogo = .85 + .3 * tremula(t, 1), esq = Math.max(0, Math.cos(gira)) ** 2, dir = Math.max(0, -Math.cos(gira)) ** 2,
      mundo = janela(mistura(520, 760, vai(d, .3, 2.3)), 385, 1.18, 1.6, t);
    comeca(vista, mundo);
    comp.fundo('abertura/corredor', [.16, vezes(RUBRO, .35 + 2.6 * esq), vezes(RUBRO, .35 + 2.6 * dir), .17, 1.15 * fogo]);
    for (const [quem, sai, fase] of FILA) {
      const foi = d - sai; if (foi < 0) continue;
      const m = 5.1 * foi + .4 * foi * foi, x = BOCA + METRO * m, y = PISO + 5 * Math.sin(sai * 20), perto = prende(1 - (x - BOCA) / 520) * fogo,
        // da esquerda vem o fogo do cofre, que fica para tras, e o alarme
        esquerda = [.10 + perto + 1.6 * esq, .10 + .55 * perto + .12 * esq, .10 + .20 * perto + .06 * esq];
      escurece([x, y + 4, 74, 13], 1, .38, .1, mundo);
      const [folha, pose] = quem === 'amigo' ? ['amigo', 'leva'] : ['bando', quem + '-corre'];
      pessoa(folha, pose + passo(m, fase), x, y, 1.03, [.20, esquerda, vezes(RUBRO, .3 + 1.9 * dir), .22, .10]);
      // da mala dele escapa uma nota ou outra
      if (quem === 'amigo' && Math.random() < dt * 9) notas.solta(1, [(x - 20) / METRO, (190 - y) / METRO, 0], [-.6, .8, 0], [.8, .6, .2], 2);
    }
    notas.anda(dt); notas.desenha(([x, y]) => [x * METRO, -y * METRO, METRO], [.55, .34, .26], .13);
    clima.fumaca(.92 - .18 * d, t, {
      mundo, area: [-420, -20, 1130, 760], canto: 380, some: 330, luz: [.24 + .22 * esq, .115, .10], foco: vezes([.75, .36, .11], fogo), onde: [150, 380]
    });
    clima.fumaca(.20, t * .8, { mundo, luz: [.10 + .10 * (esq + dir), .055, .085] });
    return { mundo, escuro: .45, flash: vezes([1, .5, .2], .35 * Math.exp(-d * 9)) };
  }
});
