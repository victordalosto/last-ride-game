// A bala que rola na ferida e a pinça que vai atrás dela. Roda também no navegador de quem opera.
// Na ferida: u de −1 (esquerda de quem opera) a 1, w de −1 (fundo) a 1 (perto).
import { PASSO, BALA, PINCA, COSTURA, ANEL, TREMOR, CAMERA_FERIDA as CAM, TELA } from './numeros.js';
import { limita } from './comum.js';

/** lado: 1 ou −1, em que canto ela começa. */
export const criaBala = (lado = 1) => ({ u: lado * BALA.inicio[0], w: BALA.inicio[1], vu: 0, vw: 0, giro: 0 });

/** Um passo da bala solta. F: força da van. Só sai do lugar se a força passar do atrito. Parada no canto, desce devagar até a beira. */
export function passoBala(b, F, dt = PASSO) {
  const vel = Math.hypot(b.vu, b.vw), f = Math.hypot(...F), rola = vel > BALA.parada;
  if (!rola && f <= BALA.atrito) {
    b.vu = b.vw = 0; const r = Math.hypot(b.u, b.w), desce = Math.min(BALA.escorrega * dt, r - BALA.beira);
    if (desce > 0) { const k = desce / r; b.giro += (b.w - b.u) * k * BALA.giro; b.u -= b.u * k; b.w -= b.w * k; }
    return;
  }
  const d = rola ? [b.vu / vel, b.vw / vel] : [F[0] / f, F[1] / f];
  b.vu += (BALA.G * (F[0] - BALA.atrito * d[0]) - BALA.arrasto * b.vu) * dt;
  b.vw += (BALA.G * (F[1] - BALA.atrito * d[1]) - BALA.arrasto * b.vw) * dt;
  if (rola && b.vu * d[0] + b.vw * d[1] < 0 && f <= BALA.atrito) b.vu = b.vw = 0; // o atrito para, não empurra para trás
  b.u += b.vu * dt; b.w += b.vw * dt; b.giro += (b.vu - b.vw) * BALA.giro * dt;
  const r = Math.hypot(b.u, b.w), fim = BALA.cavidade;
  if (r <= fim) return;
  const x = b.u / r, y = b.w / r, vn = b.vu * x + b.vw * y;
  b.u = fim * x; b.w = fim * y;
  if (vn > 0) { b.vu -= (1 + BALA.quica) * vn * x; b.vw -= (1 + BALA.quica) * vn * y; }
}

/** O chute de um tranco. lado: −1 ou 1, para onde as coisas vão, nos trancos de lado. r: sorteio. */
export function chuta(b, tipo, forca, lado, r) {
  const C = BALA.chute;
  if (tipo === 'lombada') { b.vw += C.lombada * forca; b.vu += (2 * r() - 1) * C.lombadaLado; }
  else if (tipo === 'batida') b.vw += C.batida * forca;
  else if (tipo === 'empurrao') b.vw -= C.empurrao * forca;
  else b.vu += lado * (tipo === 'buraco' || tipo === 'beco' ? C.buraco : C.lado) * forca;
}

/** Para que lado a bala sumiu, embaixo da pele, onde só se vê um caroço. false: está na abertura, inteira. */
export function sumiu(u, w) {
  if (Math.hypot(u, w) <= 1) return false;
  return Math.abs(w) > Math.abs(u) ? (w < 0 ? 'fundo' : 'perto') : u < 0 ? 'esquerda' : 'direita';
}
/** Este ponto está dentro do círculo de luz? sobra: a dúvida aceita, em raios da ferida. */
export const noAnel = ([u, w], sobra = 0) => Math.hypot(u - ANEL.u, w - ANEL.w) <= ANEL.r + sobra;

export const criaPinca = () => ({ u: 3 / 2, w: 1, vu: 0, vw: 0, pu: 0, pw: 0 }); // pu, pw: quanto a van já arrastou a mão

/** Quanto a van arrasta a mão. Com a bala presa é de verdade, e menos se outra pessoa cuida da gaze. */
export const quantoPuxa = (parte, presa, comAjuda) => parte === 'costura' ? COSTURA.puxa : !presa ? PINCA.inercia : comAjuda ? PINCA.puxa * PINCA.comAjuda : PINCA.puxa;

/**
 * A ponta persegue o mouse como uma mola. A van arrasta a mão: com a bala presa, aos poucos, para dar tempo de levar o mouse
 * para o outro lado. mira: [u, w]. puxa: em raios, com força 1.
 */
export function passoPinca(p, mira, F, puxa = PINCA.inercia, dt = PASSO) {
  const k = PINCA.mola ** 2, c = 2 * PINCA.amortece * PINCA.mola, cede = Math.min(1, dt / PINCA.cede);
  p.pu += (puxa * F[0] - p.pu) * cede; p.pw += (puxa * PINCA.comprido * F[1] - p.pw) * cede;
  p.vu += (k * (mira[0] + p.pu - p.u) - c * p.vu) * dt; p.vw += (k * (mira[1] + p.pw - p.w) - c * p.vw) * dt;
  p.u += p.vu * dt; p.w += p.vw * dt;
}

/** Quanto a ponta sai do lugar com a mão tremendo. Só depende do tique, então servidor e navegador concordam. */
export function tremorPinca(tique, treme) {
  if (treme <= 0) return [0, 0];
  const [de, ate] = TREMOR.pinca, A = de + (ate - de) * treme, t = 2 * Math.PI * tique * PASSO, R = TREMOR.pincaRitmos;
  const onda = f => R.reduce((s, r, i) => s + Math.sin(r * t + (i + 1) * f), 0) / R.length;
  return [A * onda(1), A * onda(2)];
}

// ---------- câmera da ferida (anexo A2) ----------
const mais = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => a.map(x => x / Math.hypot(...a));
const frente = unit(mais(CAM.alvo, CAM.olho, -1)), lado0 = unit(cruz(frente, [0, 1, 0])), cima0 = cruz(lado0, frente);
const co = Math.cos(CAM.rolo), se = Math.sin(CAM.rolo);
const direita = mais(lado0.map(x => x * co), cima0, se), cima = mais(cima0.map(x => x * co), lado0, -se);
const meia = TELA.altura / 2, centro = TELA.largura / 2;

/** Do mouse para a ferida, na tela inteira: corta o raio com o plano dela. */
export function telaParaFerida([x, y]) {
  const d = mais(mais(frente.map(v => v * CAM.foco), direita, (x - centro) / meia), cima, (meia - y) / meia);
  const t = (CAM.plano - CAM.olho[1]) / Math.min(d[1], -1 / 50); // mouse acima do horizonte: fica no fundo
  const p = mais(CAM.olho, d, t), { u, w } = PINCA.alcance;
  return [limita((p[0] - CAM.centro[0]) / CAM.raio[0], -u, u), limita((p[2] - CAM.centro[1]) / CAM.raio[1], ...w)];
}

/** Da ferida para a tela: [x, y, z]. sobe: 0..1 da subida. z é a distância, para a escala da imagem (2,615 / z). A mão nunca fica pequena demais. */
export function feridaParaTela([u, w], sobe = 0) {
  const v = mais([CAM.centro[0] + CAM.raio[0] * u, CAM.plano + CAM.sobe * sobe, CAM.centro[1] + CAM.raio[1] * w], CAM.olho, -1), z = ponto(v, frente);
  return [centro + meia * CAM.foco * ponto(v, direita) / z, meia - meia * CAM.foco * ponto(v, cima) / z, Math.min(z, CAM.longe)];
}

// de comprido, um raio da ferida aparece menor que de lado
const achata = (feridaParaTela([0, 1])[1] - feridaParaTela([0, -1])[1]) / (feridaParaTela([1, 0])[0] - feridaParaTela([-1, 0])[0]);
/** Uma distância na ferida como se vê na tela, na medida dos lados: é por ela que se julga onde alguém clicou. */
export const naVista = (du, dw) => Math.hypot(du, dw * achata);
