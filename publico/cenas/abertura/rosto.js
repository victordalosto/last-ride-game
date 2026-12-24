// 5. La dentro: o rosto dele na maca, com a policia dos dois lados e a luz dos postes passando.
import { pisca } from '../../palco/palco.js';
import { FIM, ROSTO } from './tempos.js';
import { vai } from './oficina.js';

export const criaRosto = ({ comp, clima, comeca, janela }) => ({
  comeca() {},
  desenha(t, vista) {
    const d = t - ROSTO, vermelho = pisca(t * 60), balanca = .72 + .10 * Math.sin(t * 9) * Math.sin(t * 2.3),
      luz = [balanca, .25 + 1.5 * vermelho, .25 + 1.5 * (1 - vermelho), .62, .4],
      mundo = janela(620 + 9 * Math.sin(t * 1.7), 372 + 5 * Math.sin(t * 2.9), 1.05 + .026 * d, 1.5, t);
    comeca(vista, mundo);
    comp.fundo('abertura/rosto', luz); comp.recorte('abertura/rosto-fraco', luz, { opaco: vai(d, .75, .95) });   // a dor passa, e ele abre os olhos
    clima.faixa(1700 - 2300 * ((d * .75 + .25) % 1), 190, [.85, .55, .25], mundo);
    return { mundo, escuro: .55, apaga: 1 - vai(d, 0, .18) + vai(t, FIM - .05, FIM) };
  }
});
