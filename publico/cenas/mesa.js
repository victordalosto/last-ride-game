// O que a cirurgia e a massagem tem em comum: a mesa vista de cima, o rosto do amigo, o monitor e a luz.
import { CAMERA_FERIDA as CAM } from '../../regras/numeros.js';
import { camera } from '../palco/camera.js';
import { criaSacudida, mola, pisca } from '../palco/palco.js';
import { criaMonitor } from '../palco/monitor.js';
import { criaAr } from '../palco/ar.js';

export const OLHAR = camera({ olho: CAM.olho, alvo: CAM.alvo, lente: CAM.foco, rolo: CAM.rolo });
const entre = (a, b, t) => a + (b - a) * t;
const CARAS = { dor: 'cirurgia/dor', fraco: 'cirurgia/fraco', apagado: 'cirurgia/fechado' }, OLHOS = [572, 138, 156, 62];
export const IMAGENS_DA_MESA = ['cirurgia/fundo', ...Object.values(CARAS)];

// os quatro cantos da tela do monitor, desfazendo os giros de toMon() em cena.glsl
const gira = ([x, y], a) => { const c = Math.cos(a), s = Math.sin(a); return [c * x + s * y, -s * x + c * y]; };
export const cantosDoMonitor = (olhar, { centro, giros: [rola, arfa, vira], escala = 1, espelhada = false }) =>
  [[-.55, .40], [.49, .40], [-.55, -.30], [.49, -.30]].map(([a, b]) => {
    let [x, y, z] = [espelhada ? -.06 - a : a, b, .165].map(v => v * escala);
    [x, y] = gira([x, y], -rola); [y, z] = gira([y, z], arfa); [x, z] = gira([x, z], vira);
    const [px, py, longe] = olhar.projeta([x + centro[0], y + centro[1], z + centro[2]]);
    return [espelhada ? 1280 - px : px, py, longe];
  });
const CANTOS = cantosDoMonitor(OLHAR, { centro: [2.36, 1.55, -.75], giros: [.05, .22, .46] });

export function criaMesa(palco) {
  const { comp } = palco, monitor = criaMonitor(palco.gl), ar = criaAr(palco.gl), sacudida = criaSacudida(), cam = [0, 0, 0, 0],
    cara = { dor: 0, fraco: 0, apagado: 0 };
  return {
    // desenha a mesa e o rosto. contrai: a ferida se fechando num ponto. aflito: ele sente que vem dor.
    // Devolve o peso de cada luz e que pedaco da cena se ve
    comeca(v, ev, vista, dt, { contrai, aflito = false } = {}) {
      const A = v.amigo, [Fu, Fw] = v.van.forca, s = v.tique / 60, pis = pisca(v.tique), pol = v.policia.brilho, escuro = 1 - v.luz.maca;
      sacudida.leva(ev);
      for (const e of ev) if (e.e === 'tranco') cam[3] += 60 * e.forca;
      // o fundo pende com a van
      for (const [i, alvo] of [[0, -Fu * 11], [1, -Fw * 7]]) {
        cam[i + 2] += ((alvo - cam[i]) * 70 - cam[i + 2] * 9) * dt; cam[i] += cam[i + 2] * dt;
      }
      const p = [
        // sem a luz da maca sobra o monitor, e a policia quando ela esta perto. O resto e quase preto
        v.luz.maca * (1 + .02 * Math.sin(s * 2.1)) + ar.clarao(v), entre(.42, .07, escuro) + 1.15 * pol * pis,
        entre(.42, .09, escuro) + 1.15 * pol * (1 - pis), entre(1 - .22 * v.ceu, .13, escuro),
        1 + escuro * 1.4 + .25 * monitor.bate
      ],
        mundo = sacudida.janela(vista.mundo, dt);
      comp.comeca(palco.hdr, { ...vista, mundo }, [cam[0], cam[1]], contrai); comp.fundo('cirurgia/fundo', p);
      // medo e o rosto do fundo; os outros entram por cima. De vez em quando, pisca
      const rosto = aflito ? 'dor' : A?.rosto ?? 'medo';
      const pal = A?.palidez ?? 0, tinta = [1 - .16 * pal, 1 - .05 * pal, 1 + .05 * pal];
      for (const c in CARAS) {
        cara[c] = mola(cara[c], rosto === c ? 1 : 0, c === 'dor' ? 26 : 7, dt);
        if (cara[c] > .01) comp.recorte(CARAS[c], p, { opaco: cara[c], tinta });
      }
      const olho = s % 4.3;
      if (rosto === 'medo' && (olho < .13 || olho > 2.1 && olho < 2.2))
        comp.recorte('cirurgia/fechado', p, { area: OLHOS, beira: 10 });
      return { p, mundo, escuro: .55 * escuro };
    },
    // o monitor, e a fumaca por cima de tudo
    termina(v, dt, mundo) { monitor.quadro(v.coracao, dt); comp.telinha(monitor.tex, CANTOS, 1); ar.fumaca(v, mundo); },
  };
}
