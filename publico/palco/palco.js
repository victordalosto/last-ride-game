// O palco: abre a placa de video e monta cada quadro. Quem desenha sao as cenas; aqui fica o que todas usam.
import { abre, alvo } from './gl.js';
import { criaCompositor } from './compositor.js';
import { criaFinal } from './final.js';
import { criaRua } from './rua.js';
import { criaQualidade } from './qualidade.js';

export function criaPalco(canvas, { qualidade: q = null, pasta } = {}) {
  const gl = abre(canvas);
  if (!gl) return null;
  const qualidade = criaQualidade(gl, q), comp = criaCompositor(gl, { escala: qualidade.texturas, pasta }), final = criaFinal(gl);
  let hdr = null, rua = null;
  function ajusta() {
    const L = Math.min(qualidade.maximo, Math.max(640, Math.round(canvas.clientWidth * (devicePixelRatio || 1) / 16) * 16)),
      A = Math.round(L * 9 / 16);
    if (hdr && canvas.width === L) return;
    canvas.width = L; canvas.height = A; hdr?.some(); hdr = alvo(gl, L, A);
  }
  return {
    gl, comp, qualidade, get hdr() { return hdr; }, get perdido() { return gl.isContextLost(); },
    rua: () => rua ??= criaRua(gl, { perto: qualidade.fraca ? 11 : 30 }),
    // partes: [{ cena, v, ev, vista: { tela, mundo } }]. Cada cena devolve o que o acabamento precisa: { mundo, flash, escuro }
    quadro(partes, dt) {
      ajusta(); const vistas = partes.map(({ cena, v, ev, vista }) => ({ ...vista, ...cena.desenha(v, ev, vista, dt) }));
      comp.termina(); final.desenha(hdr, vistas, canvas.width, canvas.height);
    },
  };
}

// a sacudida do tranco, igual em todas as telas: 14 px x forca, some em meio segundo. Fecha um pouco o quadro para a beira nao aparecer
export function criaSacudida() {
  let f = 0, t = 0, lado = 1;
  return {
    leva(ev) {
      for (const e of ev) if (e.e === 'tranco' && e.forca > .1) { f = Math.max(f, Math.min(1.2, e.forca)); t = 0; lado = -lado; }
    },
    janela(mundo, dt) {
      t += dt; const k = f * Math.max(0, 1 - t / .5) ** 1.5;
      if (k <= 0) { f = 0; return mundo; }
      const [x, y, w, h] = mundo, m = 15 * k;
      return [
        x + m + lado * 14 * k * Math.sin(t * 38),
        y + m * h / w + 14 * k * Math.cos(t * 47) * Math.min(1, h / w),
        w - 2 * m, h - 2 * m * h / w
      ];
    },
  };
}
export const mola = (de, para, rapidez, dt) => de + (para - de) * (1 - Math.exp(-rapidez * dt));
// o giroflex: 1 no vermelho, 0 no azul, com a troca macia
// a boca de quem fala: 0 fechada, 1 falando, 2 gritando
export const boca = (nivel, s) => nivel === 3 ? 2 : nivel > 0 && Math.sin(s * 19) > -.2 ? 1 : 0;
export const pisca = tique => .5 + .5 * Math.tanh(4 * Math.sin(tique / 60 * 2 * Math.PI * 1.5));
export const telaCheia = { tela: [0, 0, 1280, 720], mundo: [0, 0, 1280, 720] };
// um desenho de canvas que vira textura, para o que muda a toda hora: monitor, velocimetro
export function criaTelinha(gl, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d'), t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { x, tex: t, w, h, sobe() {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
  } };
}
