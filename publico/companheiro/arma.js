// Atirar: mirar no pneu quando a van deixa, na lataria quando não, e descontar o quanto ela puxa a mira.
import { ARMA, LUGARES, POLICIA, SOLO, TELA, TELA_ARMA, VAN } from '../../regras/numeros.js';
import { POR_SEGUNDO, limita } from './mente.js';

const OFICIO = 0.2; // quem não é a Atiradora atira pior este tanto: acerta a lataria, e o pneu fica para ela
const ATE = ARMA.perto + 3; // ele não gasta cartucho de longe: deixa chegar, e quem dirige ainda tem o que fazer
const metros = c => Math.max(1, c.d - POLICIA.tipos[c.tipo].meioC - VAN.comprimento / 2);

export function criaArma(m) {
  const { normal, diz, deVez, usaEm, cabeca } = m, atraso = cabeca / POR_SEGUNDO; let { habilidade, erra } = m;
  const antes = new Map(); let erro = [0, 0], noPneu = true, alvo = null;

  /** Onde pôr a mira para acertar este carro daqui a pouco, em pixels, e meia largura do que se quer acertar. */
  function onde(c, van) {
    const era = antes.get(c.id), dt = 1 / POR_SEGUNDO, vx = era ? (c.x - era.x) / dt : 0, vd = era ? (c.d - era.d) / dt : 0, T = POLICIA.tipos[c.tipo];
    const d = c.d + vd * atraso * habilidade, x = c.x + vx * atraso * habilidade, k = TELA_ARMA.lente / metros({ ...c, d }), chao = TELA_ARMA.meio[1] + TELA_ARMA.olho * k;
    return noPneu ? { q: [TELA_ARMA.meio[0] - (x - van.x + Math.sign(x - van.x || 1) * -(T.meiaL - ARMA.pneu[0])) * k, chao - ARMA.pneu[1] / 2 * k], meia: ARMA.pneu[0] * k } : { q: [TELA_ARMA.meio[0] - (x - van.x) * k, chao - ARMA.capo / 2 * k], meia: T.meiaL * k * 0.8 };
  }

  return {
    atira(v) {
      if (v.eu.func !== 'arma') return usaEm(v, LUGARES.arma, ['arma']);
      habilidade = m.habilidade - (v.eu.prof === 'ati' ? 0 : OFICIO); erra = 1 - habilidade;
      const { arma: a, rua } = v, { t, teclas } = m, atras = rua.viaturas.map(c => ({ ...c, d: rua.z - c.z })).filter(c => !c.embora && c.fora <= 0 && c.d > 4 && c.d < ATE);
      const c = atras.sort((x, y) => (x.d - (x.id === alvo ? 6 : 0)) - (y.d - (y.id === alvo ? 6 : 0)))[0]; // não fica trocando de alvo
      if (!c) { alvo = null; antes.clear(); m.levaMira(...TELA_ARMA.meio, 900); return; }
      if (c.id !== alvo) { alvo = c.id; m.feito.set('alvo', t); }
      noPneu = c.d < ARMA.perto && Math.abs(v.van.forca[0]) < 0.2 && v.eu.prof === 'ati';
      if (deVez('erroDaMira', 0.45)) erro = [normal(9 + 75 * erra), normal(7 + 45 * erra)];
      const { q, meia } = onde(c, rua), mouse = m.minhas[0]?.mira ?? m.mira, puxao = a.mira.map((x, i) => x - mouse[i]); // o que a van está tirando da mira
      // a mão não sai da tela: a pessoa pode trocar para cá no meio, e o que está colado do lado ela também não veria
      const chegou = m.levaMira(limita(q[0] + erro[0] - puxao[0], 0, TELA.largura), limita(q[1] + erro[1] - puxao[1], 0, TELA.altura), 900 + 900 * habilidade);
      antes.clear(); for (const k of atras) antes.set(k.id, k);
      const longe = Math.abs(a.mira[0] - q[0]);
      if (a.canos > 0 && a.recarrega === null && !v.eu.seguro && m.ha('alvo') > SOLO.atira.mira + 1.5 * erra && (chegou || longe < 2 * meia) && longe < meia * (1.1 + 1.5 * erra) + 6 && deVez('tiro', ARMA.entre + SOLO.atira.entre + 1.5 * erra)) m.acoes.push({ a: 'tiro' });
      teclas.segura = false;
    },
    aconteceu(e) { if (e.e === 'rodou' && e.por === 'tiro' && m.ha('tiro') < 1 && deVez('derrubei', 4)) diz('derrubei'); },
    ouve() {},
    acorda() { alvo = null; antes.clear(); },
  };
}
