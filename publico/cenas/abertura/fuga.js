// 4. A van arranca: sai da guia cantando pneu e some avenida acima, com as viaturas atras. O letreiro entra por cima do ceu.
import { FOGE, ROSTO } from './tempos.js';
import { mistura, RUBRO, vai, vezes, viatura } from './oficina.js';

export const criaFuga = ({ notas, rua, solta, janela }) => {
  // de cada lado do eixo de tras sai fumaca, enquanto ela patina
  function patina(x, z) {
    const r = Math.random;
    for (const lado of [-1, 1]) solta({
      o: 'fumaca', id: Math.floor(r() * 900) + 1, x: x + lado * .86, y: .20, z: z - 1.7, vx: lado * .77 + r() - .5, vy: .55 + .5 * r(), vz: -2.6 * r(),
      raio: .22, cresce: .72, freia: 1.1, dura: .9 + .5 * r(), alfa: .34, cor: [.15, .11, .15]
    });
  }
  return {
    comeca() { notas.limpa(); },
    desenha(t, vista, dt) {
      const d = t - FOGE, z = -.6 + 1.2 * d + 2.9 * d * d, x = mistura(-6.3, -1.7, vai(d, .05, 1.55)), giro = -.42 * Math.sin(Math.PI * vai(d, 0, 1.6)),
        se = Math.sin(giro), co = Math.cos(giro), mundo = janela(640, 360, 1.03, 4 * Math.exp(-d * 1.5) + 1.4, t);
      if (Math.random() < dt * 34 * Math.min(1, 1.1 - d)) patina(x, z);
      // as viaturas vem mais depressa que ela, e param a uma distancia
      const vem = (de, v, a, folga) => Math.min(de + v * d + a * d * d, z - folga);
      rua(vista, mundo, t, dt, {
        olho: [-2.2, 1.05, -7.6 + 1.5 * d], giro: -.06 * (1 - vai(d, 0, 1.4)), arfa: .120, lente: 700, van: { x, z, giro },
        viaturas: [
          viatura(1, 1 - vai(d, 1, 2.2), vem(-19, 9.5, 3.4, 7.5), .04 * Math.cos(d * 2.4), { v: 14 }),
          viatura(2, -5.6 + .7 * vai(d, 1, 2.3), vem(-28, 11, 3.6, 12), -.03, { v: 14 })
        ],
        // as lanternas dela
        brilhos: [-.89, .89].map(e => ({ x: x + e * co + 2.76 * se, y: 1.04, z: z + e * se - 2.76 * co, raio: .42, cor: vezes(RUBRO, 2.8) }))
      });
      return { mundo, escuro: .4, apaga: vai(t, ROSTO - .10, ROSTO) };
    }
  };
};
