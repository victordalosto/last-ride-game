// O radio no painel, do lado direito do volante: apagado, so se adivinha; quando a batida liga ele, acende, procura a estacao e as barras acompanham a narracao.
import { EVENTOS, PASSO } from '../../regras/numeros.js';
import { criaTelinha } from '../palco/palco.js';

const L = 640, A = 150, ONDE = [896, 630, 320, 75], FONTE = "'Segoe UI', Arial, sans-serif", AMBAR = '#ffb255', CREME = '#ffe2b8'; // onde ele fica na cena: x, y, largura, altura
const BARRAS = 13, acaso = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };

export function criaRadio(gl) {
  const tela = criaTelinha(gl, L, A), { x } = tela; let feito = '';
  function pinta(ligado, quadro, t) {
    x.fillStyle = '#000'; x.fillRect(0, 0, L, A); x.lineWidth = 4; x.strokeStyle = ligado ? '#4a3a52' : '#34293c'; x.beginPath(); x.roundRect(6, 6, L - 12, A - 12, 20); x.stroke();
    for (const [cx, liga] of [[62, true], [L - 62, false]]) { // os dois botoes de girar
      const a = ligado ? (liga ? .9 : 2.4 + Math.min(1, t / EVENTOS.radio.antes) * 2.2) : -2.2; x.strokeStyle = ligado ? '#8a6a4a' : '#3a2e42'; x.lineWidth = 6; x.beginPath(); x.arc(cx, A / 2, 34, 0, 7); x.stroke();
      x.strokeStyle = ligado ? CREME : '#4a3d52'; x.beginPath(); x.moveTo(cx + 14 * Math.cos(a), A / 2 + 14 * Math.sin(a)); x.lineTo(cx + 30 * Math.cos(a), A / 2 + 30 * Math.sin(a)); x.stroke();
    }
    x.fillStyle = ligado ? '#3a2208' : '#0d0a10'; x.beginPath(); x.roundRect(118, 26, L - 236, A - 52, 10); x.fill();
    if (!ligado) return;
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.shadowColor = AMBAR; x.shadowBlur = 14; x.fillStyle = AMBAR;
    const procura = t < EVENTOS.radio.antes;
    if (procura) { x.font = `800 58px ${FONTE}`; x.fillText(`FM ${(88 + 19 * (t / EVENTOS.radio.antes)).toFixed(1).replace('.', ',')}`, 146, 78); }
    else { // ao vivo: o ponto pisca, e as barras sobem e descem
      x.fillStyle = quadro % 12 < 8 ? '#ff5a3c' : '#5a2016'; x.beginPath(); x.arc(156, 76, 13, 0, 7); x.fill(); x.fillStyle = AMBAR; x.font = `800 44px ${FONTE}`; x.fillText('AO VIVO', 182, 78);
      x.shadowBlur = 0; for (let i = 0; i < BARRAS; i++) { const a = 10 + 62 * (.25 + .75 * acaso(i * 7.3 + quadro)) * (.45 + .55 * Math.sin(Math.PI * (i + .5) / BARRAS)); x.fillRect(392 + i * 9.4, 75 - a / 2, 6, a); }
    }
    x.shadowBlur = 0;
  }
  return {
    /** Depois das outras luzes do painel. comp: o compositor, com a vista ja aberta. */
    desenha(comp, v) {
      const r = v.radio, t = r ? (v.tique - r.inicio) * PASSO : 0, quadro = r ? Math.floor(t * 14) : -1, chave = r ? r.inicio + ':' + quadro : '';
      if (chave !== feito || !tela.pronta) { feito = chave; tela.pronta = true; pinta(!!r, quadro, t); tela.sobe(); }
      const [px, py, l, a] = ONDE; comp.telinha(tela.tex, [[px, py, 1], [px + l, py, 1], [px, py + a, 1], [px + l, py + a, 1]], r ? 1.05 : .55);
    },
  };
}
