// Uma abelha na mão dele: faz o que uma pessoa faria. Para quieto e espera, a não ser que parar seja pior do que a picada.
import { EVENTOS } from '../../regras/numeros.js';
import { POR_SEGUNDO } from './mente.js';

const { tecla, acalma } = EVENTOS.abelha;
// uma olhada com a tecla apertada irrita este tanto, e uma sem, acalma este
const IRRITA = 1 / POR_SEGUNDO / tecla, ACALMA = 1 / POR_SEGUNDO / acalma;
// o que não espera dez segundos: o coração parado, e o caminhão do lado
const NAO_ESPERA = new Set(['massagem', 'porta']);

export function criaAbelha(m) {
  let viu = false, fica = false, parou = false, gastou = 0, mira = null, segurava = {};
  return {
    /** Antes de decidir o que fazer. Devolve se é para ficar parado, sem fazer mais nada. */
    para(v) {
      const vem = v.abelha?.fase === 'chega', nela = v.abelha?.fase === 'pousada', { func } = v.eu;
      if (!vem && !nela) { viu = parou = false; return false; }
      if (!viu) { viu = true; gastou = 0; fica = m.rnd() < 0.4 + 0.6 * m.habilidade; } // quem está aprendendo às vezes esquece, ou se assusta
      gastou = Math.max(0, gastou - ACALMA);
      if (!nela || !fica || func === 'volante' || NAO_ESPERA.has(func)) return false;
      if (!parou) { parou = true; mira = m.mira; const antes = m.minhas.at(-1) ?? {}; segurava = { esq: !!antes.esq, dirMao: !!antes.dirMao }; } // o botão que ele já segurava fica
      m.mira = mira; Object.assign(m.teclas, segurava, { mira, segura: !func });
      return true;
    },
    /** Quem dirige não larga a van: vira e freia aos toquinhos, que ela perdoa, menos na hora do aperto. */
    alivia(v) {
      if (v.abelha?.fase !== 'pousada' || !fica || v.eu.func !== 'volante' || v.eu.manual || !v.rua) return;
      const { teclas } = m, r = v.rua, aperto = r.viaturas.some(c => c.prepara > 0.4) || r.carros.some(c => Math.abs(c.x - r.x) < 1.7 && c.z > r.z && (c.z - r.z - 5) / Math.max(0.1, r.v - c.v) < 1.6);
      if (!teclas.dir && !teclas.acel) return;
      if (!aperto && gastou + 2 * IRRITA > 0.8) { teclas.dir = teclas.acel = 0; return; }
      if (!aperto && teclas.dir) teclas.acel = 0;
      gastou += IRRITA;
    },
  };
}
