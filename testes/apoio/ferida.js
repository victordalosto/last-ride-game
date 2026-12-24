// Uma ferida sozinha, sem van nem partida, para testar as mãos.
import { PASSO, COSTURA } from '../../regras/numeros.js';
import { criaFerida, passoFerida, fecha } from '../../regras/cirurgia.js';
import { pontoEm } from '../../regras/corte.js';
import { feridaParaTela } from '../../regras/bala.js';
import { sorteio } from '../../regras/sorteio.js';

export const MAOS = { esq: false, dirMao: false, segura: false, mira: feridaParaTela([1.4, .6]).slice(0, 2) };
export const mira = (u, w) => feridaParaTela([u, w]).slice(0, 2);

/** parte: em que parte ela já está. bala: onde. O resto entra direto na ferida. */
export function mesa({ parte = 'bala', bala, semente = 1, ...resto } = {}) {
  const f = criaFerida(1, sorteio(semente)), eventos = [], r = sorteio(1);
  if (parte !== 'corte') { f.parte = parte; f.abre = f.corte.feito = 1; }
  if (parte === 'costura') { Object.assign(f.bala, { fora: true }); f.tiradas = 1; f.pontos = COSTURA.marcas.map(u => ({ u, w: COSTURA.w, feito: 0 })); }
  Object.assign(f, resto); if (bala) Object.assign(f.bala, { u: bala[0], w: bala[1] });
  const m = {
    f, eventos, tique: 0,
    /** Vive `seg` segundos com estas mãos. ctx: F, trancos (só no primeiro passo), ajuda, treme, M... cada: devolve false para parar. */
    vive(seg, maos, { trancos = [], manual = false, ajuda = null, ...ctx } = {}, cada) {
      const n = Math.max(1, Math.round(seg / PASSO));
      for (let i = 0; i < n; i++) {
        const dela = typeof maos === 'function' ? maos() : maos;
        passoFerida(f, { tique: ++m.tique, F: [0, 0], r, ...ctx, trancos: i ? [] : trancos, opera: dela && { entrada: { ...MAOS, ...dela }, manual }, ajuda: ajuda && { entrada: { ...MAOS, ...ajuda } } }, e => eventos.push(e));
        if (cada?.() === false) break;
      }
      return m;
    },
    /** Leva a ponta até a bala, fecha e segura. */
    pega(maos = {}) { const { u, w } = f.bala; m.vive(.8, { mira: mira(u, w), ...maos }); m.fecha(); return m.vive(PASSO, { dirMao: true, mira: mira(u, w), ...maos }); },
    fecha(d = {}, c) { return fecha(f, d, m.tique, e => eventos.push(e), c); },
    /** A mão que segue a linha do corte, um pouco adiante da lâmina. */
    corta: (adiante = .06) => ({ dirMao: true, mira: mira(...pontoEm(f.corte.linha, f.corte.feito + adiante)) }),
    naMarca: () => ({ mira: mira(...pontoEm(f.corte.linha, f.corte.feito)) }),
    /** Um ponto da costura: leva a agulha até a marca, clica e espera a linha passar. */
    costura(i) { const q = f.pontos[i], la = { mira: mira(q.u, q.w) }; m.vive(.8, la); m.fecha(); return m.vive(COSTURA.passa + .05, la); },
    nomes: () => eventos.map(e => e.e),
    limpa() { eventos.length = 0; return m; },
  };
  return m;
}
