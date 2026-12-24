// A bala está na pinça, e a van manobra no meio. Quantas vezes ela cai? É o que separa um susto de uma injustiça.
import { criaPartida, passo, acao } from '../../regras/partida.js';
import { visao, eventosDe } from '../../regras/visao.js';
import { PASSO, RUA, SANGUE } from '../../regras/numeros.js';
import { criaCompanheiro, POR_SEGUNDO } from '../../publico/companheiro/companheiro.js';

const QUANDO = 1.2, ANTES = 0.8; // a manobra vem a este tanto da pegada, e o aviso, este tanto antes dela

/** manobra: { tecla, dura, aviso, pulsa }. Devolve de 0 a 1 quantas vezes espetou. */
export function susto(manobra, { habilidade = 0.85, avisado = false, quantas = 60 } = {}) {
  const { tecla, dura, aviso, pulsa = () => true } = manobra; let espetou = 0;
  for (let semente = 1; semente <= quantas; semente++) {
    const p = criaPartida({ semente, modo: 'treino', gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }] }), robo = criaCompanheiro({ lugar: 1, habilidade, semente: semente * 7 }), { bala } = p.ferida;
    Object.assign(p.rua, { carros: [], curvas: [], coisas: [] }); for (const k in p.rua.prox) p.rua.prox[k] = Infinity; // só a manobra
    p.van.x = RUA.faixas[1]; Object.assign(p.ferida, { parte: 'bala', abre: 1 }); p.ferida.corte.feito = 1; Object.assign(bala, { u: 0, w: 0.2 });
    let teclas = {}, ev = [], pegou = null, disse = false;
    for (let i = 0; i < 20 / PASSO; i++) {
      p.viaturas = []; p.ferida.sangue = SANGUE.minimo; // nem polícia nem gaze
      if (i % Math.round(1 / PASSO / POR_SEGUNDO) === 0) { const r = robo.ve(visao(p, 1), ev); ev = []; teclas = r.teclas; for (const a of r.acoes) acao(p, 1, a); }
      if (bala.presa) pegou ??= p.tique;
      const t = pegou === null ? -Infinity : (p.tique - pegou) * PASSO - QUANDO;
      if (avisado && !disse && t >= -ANTES) { disse = true; robo.ouve({ ...aviso, demorou: 1 }); }
      passo(p, { 0: t >= 0 && t < dura && pulsa(t) ? tecla : {}, 1: teclas }); ev.push(...eventosDe(p, 1));
      if (pegou !== null && p.eventos.some(e => e.e === 'espetada')) { espetou++; break; }
      if (bala.fora) break;
    }
  }
  return espetou / quantas;
}

export const MANOBRAS = {
  faixa: { tecla: { dir: 1 }, dura: 0.65, aviso: { o: 'vou', lado: 1 } },
  ajeita: { tecla: { dir: 1 }, dura: 0.3, aviso: { o: 'vou', lado: 1 } },
  freada: { tecla: { acel: -1 }, dura: 0.6, aviso: { o: 'vouFrear' } },
  toques: { tecla: { acel: -1 }, dura: 1.5, aviso: { o: 'vouFrear' }, pulsa: t => t % 0.4 < 0.1 },
};
