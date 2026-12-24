// A massagem no compasso e o choque na reta. E o dinheiro pela porta de trás.
import { PASSO, VAN, LUGARES } from '../../regras/numeros.js';

export function criaCoracao(m) {
  const { erra, normal, diz, deVez, usaEm, vaiAte } = m; let batida = -1, tortas = 2.6;
  return {
    massageia(v) {
      const c = v.massagem;
      if (!c || v.coracao.estado !== 'parou' || m.t < m.pensaAte) return;
      if (c.pas) {
        const giro = Math.abs(v.van.forca[0]) * VAN.curvaV / v.van.v;
        if (deVez('carreguei', 2.5)) diz('reto', { seg: 2.6 });
        m.teclas.dirMao = !(c.carga >= 1 && giro < 0.2 && m.ha('carreguei') > 1.4);
        return;
      }
      // marca a próxima batida com a mão que tem: mais certeira em quem é bom. As primeiras saem tortas
      const agora = m.t / PASSO, n = Math.ceil((agora + 2 - c.inicio) / c.periodo);
      if (n <= batida || c.inicio + n * c.periodo - agora >= 12) return;
      batida = n; tortas = Math.max(1, tortas - 0.2);
      const em = c.inicio + n * c.periodo + normal((0.036 + 0.1 * erra) * tortas) / PASSO;
      m.acoes.push({ a: 'massagem', em, k: em });
    },
    jogaDinheiro(v) {
      if (v.eu.naMao === 'maco') return usaEm(v, LUGARES.traseira, ['jogar']);
      if (v.mala > 0.05 && !v.eu.fazendo) return usaEm(v, LUGARES.mala, ['mala']);
      if (vaiAte(LUGARES.mala)) m.agarra();
    },
    aconteceu(e) { if (e.e === 'parou') { batida = -1; tortas = 2.6; } if (e.e === 'notas') m.feito.set('joguei', m.t); },
    ouve(f) { if (f.o === 'viatura' && f.quantas >= 3) m.feito.set('muitas', m.t); },
  };
}
