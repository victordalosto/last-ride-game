// 1. O cofre: a lanterna acha a porta, a mao da Atiradora gruda a carga, a luzinha apita no escuro, e a porta voa.
import { tremula } from '../../palco/clima.js';
import { BIPES, BUM } from './tempos.js';
import { mistura, vai, vezes } from './oficina.js';

// a camera de imagens/abertura.glsl: a porta no meio da tela, e a luzinha da carga
const naTela = ([x, y, z]) => { const k = 943 / (7.4 - z); return [640 + k * x, 360 - k * (y - .05), k]; };
const LUZINHA = [833, 363], BURACO = [640, 372], VOA = .56;                  // VOA: em quanto tempo a porta passa por quem ve

export function criaCofre({ comp, clima, notas, comeca, escurece, risca, janela }) {
  let brasas = null;
  function espera(t, vista) {
    const bip = BIPES.some(b => t >= b && t < b + .10) ? 1 : 0, ligada = t >= 1.5, luzinha = ligada ? .22 + 2.3 * bip : 0,
      chega = vai(t, .3, .98), larga = vai(t, 1.35, 1.95), sai = vai(t, 2.0, 2.7), aperta = 5 * Math.max(0, 1 - Math.abs(t - 1.04) / .10),
      mundo = janela(mistura(640, 800, vai(t, .2, 3)), 360, 1.02 + .56 * vai(t, .2, 4), 0, t),
      luz = [1.05 * (1 - sai), luzinha, 0, .13 + .05 * sai, 0], mao = [430 * (1 - chega), 300 * (1 - chega) + aperta];
    comeca(vista, mundo);
    comp.fundo('abertura/cofre', luz); comp.camada('abertura/porta', { pesos: luz });
    comp.camada('abertura/carga', { pesos: [luz[0] * .72, luzinha * .20, 0, .22, 0], anda: mao });
    if (ligada) clima.clarao(...LUZINHA, 15 + 13 * bip, vezes([1, .10, .05], 1.3 + 3.4 * bip), { mundo });
    if (larga < 1) comp.camada('abertura/mao', { pesos: [luz[0], luzinha, 0, .20, 0], anda: [mao[0] + 470 * larga, mao[1] + 330 * larga] });
    // a lanterna procura, para na porta, acompanha a mao e vai embora: sobra so a luzinha
    const x = mistura(mistura(170, 700, vai(t, 0, .6)), 800, vai(t, .6, 1.1)) - 700 * sai + 9 * Math.sin(t * 2.3),
      y = mistura(520, 350, vai(t, 0, .7)) + 150 * sai + 7 * Math.sin(t * 3.1);
    escurece([x, y, 430, 430], mistura(.045, 1, sai), 1, .35, mundo);
    return { mundo, escuro: .6, apaga: 1 - vai(t, 0, .45) };
  }
  function estoura() {
    notas.solta(64, [0, .1, .4], [0, 1.6, 2.6], [2.6, 1.7, 1.3], 5);
    brasas = Array.from({ length: 46 }, () => {
      const a = Math.random() * 2 * Math.PI, de = 200 * Math.random(), v = 260 + 900 * Math.random();
      return { x: BURACO[0] + de * Math.cos(a), y: BURACO[1] + de * Math.sin(a), vx: v * Math.cos(a), vy: v * Math.sin(a) - 160, dura: .5 + 1.1 * Math.random() };
    });
  }
  function voaBrasas(d, dt, mundo) {
    for (const b of brasas) {
      if (d >= b.dura) continue;
      const k = 1 - d / b.dura; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 620 * dt; b.vx *= Math.exp(-1.1 * dt);
      risca([b.x - b.vx * .034, b.y - b.vy * .034], [b.x + 3, b.y], 2.2 + 1.6 * k, vezes([9, 3.6, .8], k), mundo);
    }
  }
  function explode(t, vista, dt) {
    if (!brasas) estoura();
    const d = t - BUM, forte = 5 * Math.exp(-d * 5), arde = .8 + .25 * tremula(t, 2),
      mundo = janela(640, 372, 1.04 + .10 * vai(d, 0, 2), 26 * Math.max(0, 1 - d / .9) ** 2, t);
    comeca(vista, mundo);
    comp.fundo('abertura/cofre', [0, 0, 1.25, .20 + .5 * Math.exp(-d * 3), arde * (.9 + forte)]);
    // o fogo na beira de baixo do buraco
    for (let i = 0; i < 11; i++) {
      const a = .74 + i * .166, l = 150 + 50 * Math.sin(i * 2.4), h = (104 + 60 * Math.sin(i * 1.7 + 1)) * (1.5 - .42 * d);
      clima.labareda([BURACO[0] + 262 * Math.cos(a) - l / 2, BURACO[1] + 262 * Math.sin(a) + 16 - h, l, h], (.62 + .2 * Math.sin(i * 3.1)) * vai(d, .05, .3), t, i, mundo);
    }
    notas.anda(dt); notas.desenha(naTela, vezes([.75, .66, .50], .9 + forte), .19);
    if (d < VOA) { // a porta gira e vem em cima de quem ve
      const k = d / VOA, giro = -1.7 * k, c = Math.cos(giro), s = Math.sin(giro), tomba = .55 + .45 * Math.cos(k * 3);
      comp.camada('abertura/porta', {
        pesos: [.18, .5, 0, .62, 2.6 * (1 - k) ** 2], pivo: [640, 360], anda: [-560 * k ** 1.3, -110 * Math.sin(k * 3)],
        escala: 1 + 6 * k ** 2.1, m: [c * tomba, s * tomba, -s, c], opaco: Math.min(1, (1 - k) * 4)
      });
    }
    voaBrasas(d, dt, mundo);
    clima.fumaca(.80 * Math.exp(-d * .42) * (.12 + .88 * vai(d, .12, .75)), t, {
      mundo, luz: [.13, .10, .135].map((q, i) => mistura(q, [.58, .24, .07][i], Math.exp(-d * 2.8))), foco: vezes([.55, .26, .09], arde), onde: [640, 400]
    });
    clima.clarao(...BURACO, 1500, vezes([1, .74, .42], 34 * Math.exp(-d * 28) + .7 * Math.exp(-d * 6)), { mundo });
    return { mundo, escuro: .35, flash: vezes([1, .72, .42], .9 * Math.exp(-d * 11)) };
  }
  return {
    comeca() { notas.limpa(); brasas = null; },
    desenha: (t, vista, dt) => t >= BUM ? explode(t, vista, dt) : espera(t, vista)
  };
}
