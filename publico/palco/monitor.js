// O monitor do coracao: a linha que corre e o numero. O mesmo desenho serve na ferida, na van e na massagem.
import { criaTelinha } from './palco.js';

const VERDE = '#5df09a', BRILHO = '#36c674', W = 416, H = 280;
// a forma de uma batida, de 0 a 1 do tempo entre uma e outra
const batida = f =>
  f < .06
    ? -f / .06 * 22
    : f < .13
      ? -22 - (f - .06) / .07 * 88
      : f < .20
        ? -110 + (f - .13) / .07 * 172
        : f < .27 ? 62 - (f - .20) / .07 * 62 : f > .42 && f < .60 ? -Math.sin((f - .42) / .18 * Math.PI) * 20 : 0;

export function criaMonitor(gl) {
  const tela = criaTelinha(gl, W, H), { x } = tela;
  let linha = 0, y = 150, fase = 0, antes = 1, bate = 0, numero = null;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  return {
    tex: tela.tex, get bate() { return bate; },                                              // 1 no instante da batida, caindo
    quadro(C, dt) {
      const parou = C.estado === 'parou', ate = linha + 78 * dt, f = (fase += C.bat / 60 * dt) % 1;
      if (f < antes && !parou) bate = 1;
      antes = f; bate = Math.max(0, bate - dt * 5);
      const novo = 150 + (parou
        ? (Math.random() - .5) * 3
        : batida(f) * .74 * (C.estado === 'torto' ? .45 + .5 * Math.abs(Math.sin(fase * 9)) : 1));
      x.fillStyle = '#000'; x.fillRect(20 + linha * .46, 0, 40, H); x.strokeStyle = VERDE; x.lineWidth = 8;
      x.lineCap = 'round'; x.shadowColor = BRILHO; x.shadowBlur = 10; x.beginPath();
      x.moveTo(20 + linha * .46, y); x.lineTo(20 + ate * .46, novo); x.stroke(); x.shadowBlur = 0;
      y = novo; linha = ate > 400 ? 0 : ate; const n = parou ? '0' : String(C.bat);
      if (n !== numero || linha > 330) {
        numero = n; x.fillStyle = '#000'; x.fillRect(214, 0, 202, H); x.fillStyle = VERDE;
        x.font = "800 122px 'Segoe UI', Arial, sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.shadowBlur = 14; x.fillText(n, 318, 146); x.shadowBlur = 0;
      }
      tela.sobe();
    },
  };
}
