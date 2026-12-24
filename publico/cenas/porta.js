// A porta de correr aberta: a caixinha segura pela alca, com o ima para fora, e o caminhao que encosta e desliza do lado. A moldura na
// chapa diz se o braco alcanca. Grudou, a pessoa fica olhando: o caminhao arranca com ela, e as viaturas passam atras.
import { criaCidade } from '../palco/cidade.js';
import { criaSacudida, criaTelinha, mola, pisca } from '../palco/palco.js';
import { criaAlvo } from '../palco/alvo.js';
import { criaAr } from '../palco/ar.js';
import { TELA_PORTA } from '../../regras/numeros.js';
import { criaDoLado } from './doLado.js';
import { criaAbelha } from './abelha.js';

// nas imagens calculadas: o meio e o meio tamanho da chapa, e o meio entre as duas pontas do ima
const CHAPA = [568, 486.6, 107.1, 56.2], IMA = [612, 397], RUA = [170, 214, 960, 540];
// a viatura foi calculada no plano do bau. Tudo la fora cresce a partir da altura do olho
const NO_BAU = CHAPA[2] / TELA_PORTA.meia[0], OLHO = TELA_PORTA.centro[1], NO_CHAO = 610; // NO_CHAO: onde as rodas dela encostam na rua
// longe do braco a caixinha espera embaixo da mira, para nao tapar a chapa. Esticada, a ponta do ima vai ate a mira, e ela encolhe
const DESCANSA = [196, 118], LONGE = .30, VAO = [215, 1130], NA_LATARIA = [1046, 372];
const AMBAR = [2.3, 1.25, .30], VERDE = [.55, 2.1, .95], CREME = [1.25, 1.12, .95];

export const IMAGENS = prof => ['batente', 'caixa', 'caminhao', 'viatura', 'mao-e-' + prof, 'mao-d-' + prof].map(n => 'porta/' + n);

export async function criaPorta(palco, prof) {
  const { comp, gl } = palco, cidade = criaCidade(gl), alvo = criaAlvo(palco), ar = criaAr(gl), sacudida = criaSacudida(), sombra = criaTelinha(gl, 256, 64);
  { const { x } = sombra; x.setTransform(1, 0, 0, .25, 0, 0); const g = x.createRadialGradient(128, 128, 30, 128, 128, 126); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255, 255, 255, 0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); sombra.sobe(); }
  await comp.carrega(IMAGENS(prof));
  const E = { alca: 1, tum: 0, bip: 0, toque: null, dentro: 0, perto: 0, foi: 0 };
  const doLado = criaDoLado(comp, ar.clima), abelha = criaAbelha(comp); // quem passa fazendo barulho, e a abelha
  return {
    desenha(v, ev, vista, dt) {
      sacudida.leva(ev);
      const P = v.porta, C = P.caminhao, pis = pisca(v.tique), pol = v.policia.brilho, s = v.tique / 60,
        mundo = sacudida.janela(vista.mundo, dt), n = v.ceu;
      for (const e of ev) if (e.e === 'grudou' || e.e === 'lataria') E.tum = 1;
      E.tum = Math.max(0, E.tum - dt * 4); E.foi = P.grudou ? E.foi + dt : 0;
      if (v.bipe && v.bipe.toque !== E.toque) { E.toque = v.bipe.toque; E.bip = 1; }
      E.bip = P.grudou ? Math.max(0, 1 - s % .5 / .22) : Math.max(0, E.bip - dt * 4.5); // no caminhao ela continua apitando
      // quem passa na frente da porta enche a van de vermelho e azul
      const passa = Math.max(0, ...P.passam.map(c => Math.exp(-((c.alinha / 3.2) ** 2)))), giro = 1.25 * pol + 2.4 * passa;
      const p = [1.05 * (1 - .82 * n), .18 + giro * pis, .18 + giro * (1 - pis), 1.0 - .46 * n, .10 + 1.6 * E.bip],
        dentro = [p[0] * .55 + .35 * v.luz.maca + ar.clarao(v), p[1] * .8, p[2] * .8, p[3], P.grudou ? .10 : p[4]];
      // la fora: a cidade, com o chao na altura da porta, e o caminhao no tamanho que a distancia manda
      const k = mundo[2] / 1280, janela = [RUA[0] + mundo[0] * .75, RUA[1] + mundo[1] * .75, RUA[2] * k, RUA[3] * k];
      comp.comeca(palco.hdr, { ...vista, mundo: janela }); cidade.desenha(v, janela, pis, dt, 0);
      comp.comeca(palco.hdr, { ...vista, mundo });
      doLado.desenha(v, p, s, mundo);
      for (const { id, tipo, em: [x, q] } of P.passam) {
        const e = q / NO_BAU * (tipo === 'camburao' ? 1.16 : 1), y = OLHO + (NO_CHAO - OLHO) * e, l = 372 * e, a = 30 * e;
        comp.decalque(sombra.tex, [[x - l, y - a, 1], [x + l, y - a, 1], [x - l, y + a, 1], [x + l, y + a, 1]], { cor: [.004, .003, .008], opaco: .8 });
        comp.camada('porta/viatura', {
          pesos: [.4 * p[0], .10 + 1.5 * pisca(v.tique + id * 13), .10 + 1.5 * (1 - pisca(v.tique + id * 13)), .8 * p[3], 1],
          pivo: [640, OLHO], anda: [x - 640, 1.2 * Math.sin(s * 23 + id)], escala: e
        });
      }
      const caixinha = (x, y, escala, a, pesos) => ({ pivo: IMA, anda: [x - IMA[0], y - IMA[1]], escala, m: [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)], pesos });
      if (C && C.chapa[0] > -900) {
        const [x, y, l] = C.chapa, e = l / CHAPA[2], treme = 1.5 * Math.sin(s * 21) * e;
        comp.camada('porta/caminhao', { pesos: p, pivo: CHAPA, anda: [x - CHAPA[0], y - CHAPA[1] + treme], escala: e });
        if (P.grudou) comp.camada('porta/caixa', caixinha(x, y + treme, .62 * e * (1 + .10 * E.tum), -.04, p));
      }
      comp.fundo('porta/batente', dentro);
      E.alca = mola(E.alca, P.alca || P.grudou ? 1 : 0, 12, dt);
      comp.camada('porta/mao-e-' + prof, {
        pesos: dentro, pivo: [190, 360], anda: [-150 * (1 - E.alca), 120 * (1 - E.alca)], opaco: E.alca
      });

      const b = P.braco * P.braco * (3 - 2 * P.braco), dx = Math.max(150, Math.min(1130, P.dedo[0])), dy = Math.max(170, Math.min(640, P.dedo[1]));
      // a moldura na chapa, e a mira onde o ima vai bater
      const vale = C && !C.grudado && !P.grudou && !P.lataria && C.chapa[0] > VAO[0] - 40 && C.chapa[0] < VAO[1] + 40, naChapa = vale && Math.abs(dx - C.chapa[0]) < C.chapa[2] && Math.abs(dy - C.chapa[1]) < C.chapa[3];
      E.perto = mola(E.perto, vale && C.alcanca ? 1 : 0, 14, dt); E.dentro = mola(E.dentro, naChapa && C.alcanca ? 1 : 0, 16, dt);
      if (vale) {
        const [x, y, l, a] = C.chapa, bate = .5 + .5 * Math.sin(s * 9), folga = 9 + 7 * bate * E.perto * (1 - E.dentro), cor = [0, 1, 2].map(i => CREME[i] + (AMBAR[i] - CREME[i]) * E.perto + (VERDE[i] - AMBAR[i]) * E.dentro * E.perto);
        alvo(x, y, l + folga, a + folga, { cor, opaco: .55 + .45 * E.perto, firme: E.perto, enche: E.perto * (.03 + .05 * bate + .07 * E.dentro) });
      }
      if (!P.grudou) {
        const puxa = P.arranca > 0 ? Math.sin(s * 60) * 5 * P.arranca : 0, solto = (1 - b) * (1 + .03 * Math.sin(s * 1.6));
        const [x, y, e, a] = P.lataria ? [NA_LATARIA[0] + puxa + 40 * P.arranca, NA_LATARIA[1], .84, .30] : [dx + DESCANSA[0] * solto, dy + DESCANSA[1] * solto + 3 * Math.sin(s * 2.1), 1 - LONGE * b, -.05 * b + .02 * Math.sin(s * 1.6)];
        const o = caixinha(x, y, e * (1 + .05 * E.tum), a, p);
        comp.camada('porta/caixa', o); comp.camada('porta/mao-d-' + prof, { ...o, pesos: dentro.map((w, i) => (w + p[i]) / 2) });
        if (!P.lataria) { const cor = E.dentro > .5 ? VERDE : CREME, opaco = (.5 + .5 * E.perto) * (1 - .8 * b); comp.aro(dx, dy, 17, 17, { cor, opaco, grosso: 3.4 }); comp.aro(dx, dy, 1.4, 1.4, { cor, opaco, grosso: 4.5 }); }
      } else if (E.foi < .5) { // a mao volta vazia
        const f = E.foi / .5; comp.camada('porta/mao-d-' + prof, { ...caixinha(dx + 420 * f * f, dy + 380 * f * f, 1 - LONGE * (1 - f), -.05, dentro), opaco: 1 - f * f });
      }
      if (E.tum > 0) { const [x, y] = P.lataria ? NA_LATARIA : C ? C.chapa : [dx, dy]; comp.aro(x, y, 40 + 90 * (1 - E.tum), 40 + 90 * (1 - E.tum), { cor: [2.4, 1.8, .9], opaco: E.tum, grosso: 8 }); }
      abelha.desenha(v, 'porta', { anda: [-150 * (1 - E.alca), 120 * (1 - E.alca)] }, dentro, mundo);
      // de porta aberta, quase toda a fumaca sai
      ar.fumaca({ ...v, fumaca: .45 * (v.fumaca ?? 0) }, mundo);
      const luz = .10 * passa; return { mundo, flash: [.5 * E.tum + luz * pis, .4 * E.tum, .2 * E.tum + luz * (1 - pis)], escuro: .15 };
    },
  };
}
