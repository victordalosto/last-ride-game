// A abelha na mao de quem esta com ela: chega voando, pousa, se agita quando a mao se mexe, e pica ou vai embora. Cada cena so diz onde
// foi parar a camada da mao; o resto e daqui. Os outros nao a veem.
import { EVENTOS, PASSO } from '../../regras/numeros.js';

const IMAGENS = ['abelha/corpo', 'abelha/asas'], MEIO = [642, 360], ABELHA = EVENTOS.abelha;
// onde ela pousa, nas imagens calculadas: em cima da mao que menos se mexe. tam: o tamanho dela. vira: para onde fica, em radianos. longe: de quantos pixels ela vem. aviso: onde fica o aviso, a partir dela, se nao for em cima
const MAO = {
  volante: { em: [446, 572], tam: .56, vira: 1.0 }, cirurgia: { em: [1105, 375], tam: .60, vira: .35 }, cirurgiaE: { em: [500, 440], tam: .60, vira: 2.6 }, caixinhaE: { em: [285, 525], tam: .56, vira: 2.5 }, caixinhaD: { em: [935, 645], tam: .56, vira: .6 },
  porta: { em: [128, 372], tam: .52, vira: 2.7 }, arma: { em: [716, 548], tam: .42, vira: 1.2 }, armaAberta: { em: [815, 655], tam: .46, vira: .5 }, fogo: { em: [130, 486], tam: .56, vira: 2.3 },
  massagem: { em: [652, 312], tam: .52, vira: .3, aviso: [-330, -30] }, manual: { em: [190, 352], tam: .56, vira: 1.4 }, van: { em: [0, 0], tam: .25, vira: 0, longe: 190, aviso: [0, 150] },
};
const macio = x => x * x * (3 - 2 * x), fica = x => Math.max(0, Math.min(1, x));

// a marca vermelha fica enquanto doi, mesmo trocando de cena. naTela: onde ela esta agora, em 1280 x 720, para o aviso ir junto
let marca = null, naTela = null;

/** Para onde a camada da mao levou este ponto da imagem dela. */
const leva = ({ pivo = [0, 0], anda = [0, 0], escala = 1, m = [1, 0, 0, 1] }, [x, y]) => {
  const u = (x - pivo[0]) * escala, w = (y - pivo[1]) * escala; return [pivo[0] + anda[0] + m[0] * u + m[2] * w, pivo[1] + anda[1] + m[1] * u + m[3] * w]; };

/** No ar, em volta da mao. u: 1 pousada, 0 longe. Vem de perto do rosto, por isso grande. */
function voo([x, y], u, s, longe, lado) {
  const r = longe * Math.max(0, 1 - u) ** 1.2, a = lado + 5.2 * (1 - u) ** 1.4, sobe = .16 * longe * Math.sin(Math.PI * fica(u)), perto = 1 - fica(u);
  return [x + Math.cos(a) * r + .022 * longe * perto * Math.sin(s * 15), y + Math.sin(a) * r * .70 - sobe + .020 * longe * perto * Math.sin(s * 21)];
}

export function criaAbelha(comp) {
  let pedida = false;
  function bicho([x, y], { tam, gira, corpo, asas, pesos }) {
    const c = Math.cos(gira), z = Math.sin(gira), o = { pesos, pivo: MEIO, anda: [x - MEIO[0], y - MEIO[1]], escala: tam, m: [c, z, -z, c] };
    comp.camada('abelha/corpo', { ...o, quadro: corpo, sombra: corpo === 1 ? 0 : .85 }); for (const [quadro, opaco] of asas) comp.camada('abelha/asas', { ...o, quadro, opaco });
  }
  return {
    /** Depois de desenhar a mao. qual: o nome em MAO. camada: o que foi para comp.camada() com ela. pesos: as luzes da mao. mundo: a janela da cena. */
    desenha(v, qual, camada, pesos, mundo = [0, 0, 1280, 720]) {
      const b = v.abelha, s = v.tique / 60, M = MAO[qual], { tam, longe = 420 } = M, mao = leva(camada, M.em), giro = camada.m ? Math.atan2(camada.m[1], camada.m[0]) : 0;
      if (b?.fase === 'picou') marca = b.inicio;
      const doi = marca === null || v.tique < marca ? 0 : 1 - (v.tique - marca) * PASSO / ABELHA.doi; if (doi <= 0) marca = null;
      else for (const [r, k] of [[8, .16], [5, .30], [2, .75]]) comp.aro(...mao, r * tam, r * tam * .8, { cor: [.50, .035, .03], opaco: k * fica(doi * 3), grosso: r * 3 * tam });
      naTela = null; if (!b) return;
      const poe = ([x, y]) => { naTela = { x: (x - mundo[0]) / mundo[2] * 1280, y: (y - mundo[1]) / mundo[3] * 720, aviso: M.aviso }; }; poe(mao); // o aviso nao espera as imagens
      if (!comp.tem(IMAGENS)) { if (!pedida) { pedida = true; comp.carrega(IMAGENS).catch(() => { pedida = false; }); } return; }
      // ela se ve bem mesmo no escuro: a luz geral nao desce de um tanto
      const luz = [pesos[0], pesos[1], pesos[2], Math.max(.95, +pesos[3] || 0), .5], t = Math.max(0, (v.tique - b.inicio) * PASSO), lado = mao[0] > 640 ? -2.3 : -.85, pisca = Math.floor(s * 60) % 2, bate = [[2, .22 + .22 * pisca], [3, .44 - .22 * pisca]];
      let em = mao;
      if (b.fase === 'pousada') {
        const brava = b.agita, i = brava < .10 ? 0 : Math.sin(s * (30 + 60 * brava)) > 0 ? 1 : 0, treme = 5 * brava * tam;
        em = [mao[0] + treme * Math.sin(s * 71) + 2.2 * tam * Math.sin(s * .9), mao[1] + treme * Math.sin(s * 89) + 1.6 * tam * Math.sin(s * 1.3)];
        bicho(em, { tam: tam * (1 + .10 * brava), gira: M.vira + giro + .16 * Math.sin(s * .7) + .25 * brava * Math.sin(s * 19), corpo: brava > .8 ? 2 : 0, asas: brava > .45 ? bate : [[i, .55]], pesos: luz });
      } else {
        const pica = b.fase === 'picou' ? .24 : 0, u = b.fase === 'chega' ? fica(t / ABELHA.chega) : 1 - 1.9 * macio(fica((t - pica) / ABELHA.vai) * .75);
        if (t < pica) {
          bicho(mao, { tam: tam * 1.16, gira: M.vira + giro, corpo: 2, asas: bate, pesos: luz });
          comp.aro(...mao, (24 + 260 * t) * tam, (20 + 220 * t) * tam, { cor: [2.4, .20, .10], opaco: 1 - t / pica, grosso: 12 * tam });
        } else {
          em = voo(mao, u, s, longe, lado); const passo = b.fase === 'chega' ? .015 : -.015, [px, py] = voo(mao, u + passo, s, longe, lado), chegando = macio(fica((u - .86) / .14)), rumo = Math.atan2(py - em[1], px - em[0]) - Math.PI, alvo = M.vira + giro;
          const falta = Math.atan2(Math.sin(alvo - rumo), Math.cos(alvo - rumo)); // o caminho mais curto ate a pose de pousada
          bicho(em, { tam: tam * (1 + 1.3 * fica(1 - u) ** 1.5), gira: rumo + falta * chegando, corpo: u > .97 ? 0 : 1, asas: bate, pesos: luz });
        }
      }
      poe(em);
    },
  };
}

/** O aviso curto, do lado dela, com o tempo que falta para ela ir embora. As outras dicas saem da frente: mandam mexer. */
export function criaAvisoDaAbelha(capa) {
  const el = document.createElement('div'), texto = document.createElement('span'), barra = document.createElement('i'); el.className = 'dica bicho'; el.hidden = true; el.append(texto, barra); capa.append(el); let em = null, disse = '';
  return {
    quadro(v) {
      const b = v.abelha, t = b ? (v.tique - b.inicio) * PASSO : 0, mostra = !!b && !!naTela && !v.fim && (b.fase === 'chega' && t > .35 || b.fase === 'pousada');
      capa.classList.toggle('com-abelha', !!b && (b.fase === 'chega' || b.fase === 'pousada')); el.hidden = !mostra; if (!mostra) { em = null; return; }
      const nela = b.fase === 'pousada', diz = nela ? 'não se mexa' : 'uma abelha!', { x, y, aviso: [dx, dy] = [0, y > 190 ? -92 : 92] } = naTela, alvo = [Math.max(130, Math.min(1150, x + dx)), Math.max(40, Math.min(680, y + dy))];
      if (diz !== disse) texto.textContent = disse = diz;
      em = em ? em.map((q, i) => q + (alvo[i] - q) * .2) : alvo; const treme = nela ? b.agita : 0;
      el.style.left = em[0] + 6 * treme * Math.sin(v.tique * 1.9) + 'px'; el.style.top = em[1] + 'px';
      el.classList.toggle('brava', treme > .3); barra.style.transform = `scaleX(${nela ? Math.max(0, 1 - t / ABELHA.fica).toFixed(3) : 1})`;
    },
    fecha() { capa.classList.remove('com-abelha'); el.remove(); marca = naTela = null; },
  };
}
