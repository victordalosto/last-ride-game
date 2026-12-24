// O volante sem ninguém. Quem está atrás não vê a van parar, e com ela quase parada uma viatura só já basta para cercar. Aqui se decide quando avisar;
// quem desenha o aviso é cenas/interface.js.
import { PASSO, VAN } from '../regras/numeros.js';

// depois: segundos até avisar, para não piscar quando um só troca de lugar com o outro. cada, perde: a trava do Motorista acaba antes da hora se a rua
// fizer uma curva, e a visão não conta isso a quem está atrás. Dá para notar pela van: a cada tantos segundos, quanto de velocidade ela perdeu por segundo.
// Com a trava é VAN.solta, sem ninguém é VAN.semMotorista, e atrás de um carro lento, com a trava, é VAN.freio
const AVISO = { depois: 0.8, cada: 0.25, perde: [0.8, 1.8] };

/** quadro(v, ev, dt), uma vez por quadro: null com alguém dirigindo, ou { trava }, quanto falta da trava do Motorista, de 1 a 0. Em 0, a van está parando. */
export function criaVolanteVazio() {
  let vazio = 0, desde = null, marcos = []; // desde: o tique em que a trava entrou. marcos: [tique, velocidade], os três últimos
  function travaAcabou(v) {
    if ((v.tique - desde) * PASSO >= VAN.trava) return true;
    if (marcos.length && (v.tique - marcos.at(-1)[0]) * PASSO < AVISO.cada) return false;
    marcos = [...marcos, [v.tique, v.van.v]].slice(-3);
    const perdeu = marcos.slice(1).map(([t, veloz], i) => (marcos[i][1] - veloz) / ((t - marcos[i][0]) * PASSO));
    return perdeu.length === 2 && perdeu.every(q => q > AVISO.perde[0] && q < AVISO.perde[1]); // duas vezes seguidas: uma só pode ser uma freada
  }
  return {
    quadro(v, ev, dt) {
      for (const e of ev) if (e.e === 'trava') desde = e.agindo ? v.tique : null;
      if (v.modo !== 'fase' || v.fim || [v.eu, ...v.outros].some(g => g.func === 'volante')) { vazio = 0; marcos = []; return null; }
      vazio += dt;
      if (desde !== null && travaAcabou(v)) desde = null;
      return vazio < AVISO.depois ? null : { trava: desde === null ? 0 : 1 - (v.tique - desde) * PASSO / VAN.trava };
    },
  };
}
