// As contas da voz e do barulho, separadas do WebAudio: quem ouve quem, quanto e quão abafado.
import { VOZ, BARULHO, VAN, LUGARES } from './numeros.js';
import { limita } from './comum.js';

const mistura = (a, b, t) => a + (b - a) * t;

/** Como um som que sai de xDe chega em xPara: { vol: 0..1, corte: Hz }. */
export function caminho(xDe, xPara, janela) {
  const t = limita((Math.abs(xDe - xPara) - VOZ.perto) / (VOZ.longe - VOZ.perto), 0, 1), [claro, abafado] = VOZ.cortes;
  const c = { vol: mistura(1, VOZ.sobra, t), corte: claro * (abafado / claro) ** t };
  if ((xDe > LUGARES.parede) === (xPara > LUGARES.parede)) return c;
  const parede = VOZ.parede[janela ? 'aberta' : 'fechada'];
  return { vol: c.vol * parede.vol, corte: Math.min(c.corte, parede.corte) };
}

/** Grito passa melhor que fala. nivel: 0 calado, 1 cochicho, 2 fala, 3 grito. */
export const comGrito = (c, nivel) => nivel === 3 ? { vol: c.vol * VOZ.grito.vol, corte: c.corte * VOZ.grito.corte } : c;

/** Quanto a voz sobra com este barulho. */
export const abafa = total => 1 - VOZ.abafa * total;

/** O barulho no ponto x da van. viaturas: distâncias. */
export function barulho({ v, sirene, viaturas, porta, janela, x }) {
  const passa = alem => alem === (x > LUGARES.parede) ? 1 : VOZ.parede[janela ? 'aberta' : 'fechada'].vol;
  const motor = mistura(...BARULHO.motor, (v - VAN.vMin) / (VAN.vMax - VAN.vMin)) * passa(true);
  const perto = viaturas.filter(d => d <= BARULHO.viaturaAte), roubada = sirene ? BARULHO.sirene : 0, vento = porta ? BARULHO.porta * passa(false) : 0;
  return {
    motor, roubada, vento,
    sirenes: Math.min(1, perto.reduce((s, d) => s + BARULHO.viatura * 2 * (1 - d / BARULHO.viaturaAte), 0)), // o que se ouve: cresce com as mais perto
    total: Math.min(1, motor + roubada + vento + perto.length * BARULHO.viatura),
  };
}

/** db: volume agora. piso e grito: medidos no teste do "segura!". */
export function nivelDaVoz(db, { piso, grito }) {
  if (db >= grito + VOZ.niveis.grito) return 3;
  if (db < Math.max(piso + VOZ.niveis.cochicho, grito + VOZ.niveis.quieto)) return 0;
  return db >= grito + VOZ.niveis.fala ? 2 : 1;
}

export const testeDaVoz = ({ piso, grito }) => grito - piso >= VOZ.teste.minimo;
