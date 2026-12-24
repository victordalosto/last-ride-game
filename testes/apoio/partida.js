// Partidas prontas para os testes: em qualquer etapa, com as mãos de cada um.
import { PASSO, TRANCO, ESCONDERIJOS } from '../../regras/numeros.js';
import { criaPartida, passo, acao, comecaEtapa } from '../../regras/partida.js';
import { visao, eventosDe } from '../../regras/visao.js';
import { esvazia } from './rua.js';

export const TRES = [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }, { lugar: 2, prof: 'ati' }];
export const DOIS = [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }];

export function jogo({ gente = TRES, vazia = true, onde, ...op } = {}) {
  const p = criaPartida({ semente: 1, modo: 'fase', gente, primeira: false, ...op });
  if (onde) Object.assign(p.rastreador, { onde, x: ESCONDERIJOS[onde] });
  if (vazia) esvazia(p);
  const j = {
    p, maos: {}, eventos: [],
    /** Segura estas teclas daqui em diante. */
    mao(lugar, e) { j.maos[lugar] = { ...j.maos[lugar], ...e }; return j; },
    anda(seg, cada) {
      for (let i = 0; i < Math.max(1, Math.round(seg / PASSO)); i++) {
        passo(p, j.maos); j.eventos.push(...p.eventos);
        if (cada?.(p, i) === false) break;
      }
      return j;
    },
    acao(lugar, a, d = {}) { acao(p, lugar, { a, ...d }); return j; },
    /** Um tranco desta força no próximo passo: uma lombada passada na velocidade certa. */
    tranco(forca) {
      const { v } = p.van; p.van.v = TRANCO.lombadaV + TRANCO.lombadaPor * forca;
      p.rua.coisas.push({ id: -1, tipo: 'lombada', z: p.van.z, x: 0, largo: 12, comp: 1 });
      j.anda(PASSO); p.van.v = v;
      return j;
    },
    quem: lugar => p.gente.find(g => g.lugar === lugar),
    v: lugar => visao(p, lugar), ev: lugar => eventosDe(p, lugar),
    nomes: () => j.eventos.map(e => e.e), limpa() { j.eventos.length = 0; return j; },
    tem: (nome, lugar) => j.eventos.some(e => e.e === nome && (lugar === undefined || e.lugar === lugar)),
  };
  return j;
}

/** Uma partida já nesta etapa, com a rua vazia. */
export function partidaEm(etapa, op = {}) {
  const j = jogo({ onde: 'maca', ...op });
  comecaEtapa(j.p, etapa); j.p.eventos = [];
  return j;
}
