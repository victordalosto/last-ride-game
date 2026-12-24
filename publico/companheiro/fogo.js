// Fogo na van: grita onde é, busca o extintor, corre até lá e varre as labaredas, da maior para a menor.
import { LUGARES } from '../../regras/numeros.js';

export function criaFogo(m) {
  const { diz, deVez, normal, erra, rnd, usaEm, levaMira } = m; let alvo = null, erro = [0, 0];
  return {
    apaga(v) {
      if (!v.fogo) return;
      if (v.eu.func !== 'fogo') return v.eu.naMao === 'extintor' ? usaEm(v, v.fogo.x, ['fogo']) : usaEm(v, LUGARES.extintor, ['extintor']);
      const { chamas } = v;
      if (alvo === null || chamas[alvo].f <= 0.02) alvo = chamas.reduce((a, c, i) => c.f > chamas[a].f + 0.05 ? i : a, 0);
      if (deVez('erroDoJato', 0.4)) erro = [normal(8 + 50 * erra), normal(6 + 40 * erra)];
      levaMira(chamas[alvo].x + erro[0], chamas[alvo].y + erro[1], 1100);
      m.teclas.esq = true;
    },
    aconteceu(e) {
      if (e.e === 'fogo' && rnd() < 0.75 && deVez('fogo', 6)) diz('fogo', { onde: e.onde });
      if (e.e === 'apagou' && m.ha('erroDoJato') < 1.5) diz('apaguei');
    },
    ouve() {},
    acorda() { alvo = null; },
  };
}
