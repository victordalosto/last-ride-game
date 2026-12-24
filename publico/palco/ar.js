// O ar da van dentro das cenas de mao: a fumaca que toma a tela, e o clarao do fogo que arde em outro canto.
import { criaClima, tremula } from './clima.js';

export function criaAr(gl) {
  const clima = criaClima(gl);
  let arde = 0;
  return {
    clima,
    /** Quanto do fogo ilumina quem esta aqui: soma na luz 0 da cena, que e a quente. Chame no comeco do quadro. */
    clarao(v) {
      const f = v.fogo;
      arde = f ? (.2 + .8 * f.tamanho) * tremula(v.tique / 60) / (1 + .10 * (f.x - v.eu.x) ** 2) : 0;
      return .55 * arde;
    },
    /** A fumaca, por cima de tudo, com a janela do compositor aberta. Do lado do fogo ela fica laranja. */
    fumaca(v, mundo) {
      if (!(v.fumaca > .01)) return;
      const { maca } = v.luz, lado = v.fogo ? Math.sign(v.fogo.x - v.eu.x) || 1 : 0;
      clima.fumaca(v.fumaca, v.tique / 60, {
        mundo, luz: [.045 + .060 * maca, .036 + .042 * maca, .058 + .058 * maca],
        foco: [.75 * arde, .28 * arde, .06 * arde], onde: [640 + 560 * lado, 470]
      });
    },
  };
}
