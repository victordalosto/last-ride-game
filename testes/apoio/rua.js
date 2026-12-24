// Uma rua com uma van em cima, sem o resto da partida.
import { PASSO } from '../../regras/numeros.js';
import { criaVan, passoVan } from '../../regras/van.js';
import { criaRua, passoRua, curvaEm } from '../../regras/estrada.js';

export function pista({ semente = 1, etapa = 'calma', v = 16, vazia = false, ...resto } = {}) {
  const p = { dado: semente, tique: 0, modo: 'fase', etapa, van: { ...criaVan(), v }, luz: { bateria: 'farol', sirene: false, escuro: 0, seta: 0 }, caminhao: null, viaturas: [], eventos: [], trancos: [], ...resto };
  p.rua = criaRua(p);
  if (vazia) esvazia(p);
  p.anda = (seg, teclas = {}, cada) => {
    for (let i = 0; i < Math.max(1, Math.round(seg / PASSO)); i++) {
      p.tique++; p.trancos = [];
      passoVan(p.van, teclas, { curva: curvaEm(p.rua, p.van.z) });
      passoRua(p, teclas);
      if (cada?.(p) === false) break;
    }
    return p;
  };
  p.nomes = () => p.eventos.map(e => e.e);
  return p;
}
/** Tira tudo da rua e não deixa nascer mais nada. */
export function esvazia(p) {
  const r = p.rua; r.carros = []; r.coisas = []; r.curvas = []; r.placas = [];
  for (const k of Object.keys(r.prox)) r.prox[k] = Infinity;
  return p;
}
