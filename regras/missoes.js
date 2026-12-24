// As missões: cada uma é uma situação diferente da mesma fuga, com as mesmas regras. Online, é sempre a fuga inteira.
import { COSTURA, RASTREADOR } from './numeros.js';
import { fechou, balas } from './cirurgia.js';

/** quem: o personagem que já vem escolhido (null, qualquer um). metas: o que aparece na tela, na ordem. Feitas todas, acabou. Os números de cada uma estão em MISSAO. */
export const MISSOES = {
  primeira: { quem: 'cir', metas: ['corte', 'bala', 'costura'] },
  apagao: { quem: 'moto', metas: ['corte', 'bala', 'posto'] },
  nacola: { quem: 'ati', metas: ['derruba'] },
  bipe: { quem: 'ati', metas: ['achar', 'soltar', 'grudar'] },
  coracao: { quem: 'cir', metas: ['coracao'] },
  fuga: { quem: null, metas: ['corte', 'bala', 'costura', 'achar', 'soltar', 'grudar', 'coracao', 'posto'] },
  treino: { quem: null, metas: ['corte', 'bala', 'costura'] }, // a tela dividida
};

const METAS = {
  corte: ({ ferida: f }) => [f.corte.feito >= 1],
  bala: ({ ferida: f }) => { const [fora, todas] = balas(f); return [fora >= todas, [fora, todas]]; },
  costura: ({ ferida: f }) => { const { length: n } = COSTURA.marcas; return [fechou(f), [fechou(f) ? n : f.dados.length, n]]; },
  achar: ({ rastreador: r }) => [r.estado !== 'escondido'],
  soltar: ({ rastreador: r }) => [['solto', 'foi'].includes(r.estado), [r.estado === 'foi' ? RASTREADOR.botoes : r.dentes, RASTREADOR.botoes]],
  grudar: ({ rastreador: r }) => [r.estado === 'foi'],
  coracao: ({ coracao: c }) => [c.estado === 'bate' && c.feitos > 0],
  derruba: ({ policia: { derrubadas: n }, regra: { derruba } }) => [n >= derruba, [Math.min(n, derruba), derruba]],
  posto: p => [p.fim?.motivo === 'posto'],
};

/** O que falta e o que já foi: [{ id, feita, quanto }]. */
export const metasDe = p => MISSOES[p.missao.id].metas.map(id => { const [feita, quanto = null] = METAS[id](p); return { id, feita, quanto }; });
