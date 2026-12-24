// O coracao parou e nao voltou: a mao dele no peito, a de quem operou por cima. Quase nada se mexe. A luz da maca baixa, a linha
// segue reta no monitor, e a policia vai chegando atras das janelas.
import { camera } from '../palco/camera.js';
import { criaMonitor } from '../palco/monitor.js';
import { pisca } from '../palco/palco.js';
import { cantosDoMonitor } from './mesa.js';

// a camera e o monitor de cena.glsl com uAdeus em 1. A imagem e espelhada, para sobrar lugar para a placa do fim
const OLHAR = camera({ olho: [.10, 2.20, 2.30], alvo: [-.108, 1.773, 1.42], lente: 2.85 }),
  CANTOS = cantosDoMonitor(OLHAR, { centro: [1.35, 1.06, -2.86], giros: [.04, .18, .22], escala: .75, espelhada: true }),
  PAROU = { estado: 'parou', bat: 0 };

export async function criaDespedida(palco) {
  const { comp } = palco, monitor = criaMonitor(palco.gl);
  await comp.carrega(['fim/coracao']);
  return {
    desenha(vista, { t }, dt) {
      const vai = (de, dura) => { const k = Math.min(1, Math.max(0, (t - de) / dura)); return k * k * (3 - 2 * k); },
        chega = vai(1, 16), gira = pisca(t * 34), lado = k => .30 + .30 * chega + (.25 + .75 * chega) * k;
      comp.comeca(palco.hdr, vista, [9 * Math.sin(t * .23), 5 * Math.sin(t * .17)]);
      comp.fundo('fim/coracao', [.72 - .26 * vai(1, 9), lado(gira), lado(1 - gira), .95, 2.6]);
      monitor.quadro(PAROU, dt); comp.telinha(monitor.tex, CANTOS, 1);
      return { escuro: .3, apaga: 1 - vai(-.4, 1.4) };
    },
  };
}
