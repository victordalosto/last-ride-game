// Quem passa fazendo barulho, visto da porta de correr: a mesma camera do caminhao, e o tamanho que a distancia manda.
import { TELA_PORTA } from '../../regras/numeros.js';
import { anima } from '../palco/passantes.js';

// nas imagens calculadas: o chao embaixo do meio dele, na lateral que se ve, e o eixo da roda de tras e o cano da moto
const CHAO = [640, 592.6], EIXO = [741, 523], CANO = [742, 517];
// na tela, com a folga de referencia: quantas vezes a imagem cresce, quantos pixels vale um metro, e a que altura do horizonte fica o chao
const TAMANHO = 1.139, METRO = 198, DESCE = 342.7;

export function criaDoLado(comp, clima) {
  let pedido = null;
  return {
    /** pesos: as luzes de fora. s: segundos, para o balanco. */
    desenha(v, pesos, s, mundo) {
      const q = v.porta.passa; if (!q) return;
      const nome = 'porta/' + q.tipo; if (!comp.tem(nome)) { if (pedido !== nome) comp.carrega(pedido = nome).catch(() => { pedido = null; }); return; } // so vem quando ele aparece, la longe
      const k = (TELA_PORTA.olho + TELA_PORTA.folgaRef) / (TELA_PORTA.olho + q.folga), e = TAMANHO * k, [mx, my] = TELA_PORTA.centro, x = mx - q.alinha * METRO * k, y = my + DESCE * k + 1.4 * Math.sin(s * 23) * e;
      if (Math.abs(x - 640) > 640 + 460 * e) return;
      const { bate, neon, empina, chama } = anima(v, q.tipo), aceso = { ovo: 0, amor: [1, .03, .13].map(c => c * (.45 + .75 * bate)), funk: neon.map(c => c * (.6 + 1.5 * bate)), pivete: 1.3 * chama }[q.tipo];
      // o neon no asfalto, embaixo dele
      if (q.tipo === 'funk') for (const i of [-2, -1, 0, 1, 2]) clima.clarao(x + 150 * i * e, y - 8 * e, 150 * e, neon.map(c => c * (.10 + .22 * bate)), { mundo });
      const pivo = q.tipo === 'pivete' ? EIXO : CHAO, vai = ([px, py]) => [x + e * (px - CHAO[0]), y + e * (py - CHAO[1])], [ax, ay] = vai(pivo), c = Math.cos(empina), z = Math.sin(empina);
      comp.camada(nome, { pesos: [...pesos.slice(0, 4), aceso], pivo, anda: [ax - pivo[0], ay - pivo[1]], escala: e, m: [c, z, -z, c] });
      // a fumaca do escapamento fica para tras
      if (q.tipo === 'pivete') { const fx = CANO[0] - EIXO[0], fy = CANO[1] - EIXO[1]; clima.jato([ax + e * (c * fx - z * fy), ay + e * (z * fx + c * fy)], -.16, 330 * e, 120 * e, [.17, .15, .20], s, mundo); }
    },
  };
}
