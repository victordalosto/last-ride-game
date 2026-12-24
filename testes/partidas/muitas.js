// Joga muitas partidas e treinos simulados ao mesmo tempo, uma leva em cada processador, e resume.
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as numeros from '../../regras/numeros.js';
import { jogaPartida, jogaTreino } from '../apoio/turma.js';
import { operaDeLonge } from '../apoio/deLonge.js';

export const HABILIDADES = [0.7, 0.85, 1];
export const ETAPAS = ['calma', 'bipe', 'respiro', 'parada', 'corrida'];

/** O valor que deixa esta parte da lista abaixo dele. */
export const corte = (l, x) => l.length ? [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * x))] : null;
const meio = l => corte(l, 0.5);
export const media = l => l.length ? l.reduce((s, x) => s + x, 0) / l.length : 0;

/** pedidos: [{ semente, pessoas, habilidade, ... }]; com treino: true, [{ semente, rodada, habilidade, sozinho }]; com longe: true, [{ semente, atraso }], a cirurgia online. muda: { 'POLICIA.v': 21 }, para experimentar um número sem mexer no arquivo. Devolve na mesma ordem. */
export async function jogaMuitas(pedidos, muda = {}, trabalhadores = Math.max(1, Math.min(10, os.availableParallelism() - 4))) {
  try { os.setPriority(os.constants.priority.PRIORITY_LOW); } catch { /* sem permissão, só não cede a vez */ } // alguém pode estar usando o computador
  const saida = new Array(pedidos.length); let prox = 0;
  await Promise.all(Array.from({ length: Math.min(trabalhadores, pedidos.length) }, () => new Promise((ok, erro) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { joga: true, muda } });
    const manda = () => { if (prox >= pedidos.length) { w.terminate(); return ok(); } w.i = prox++; w.postMessage(pedidos[w.i]); };
    w.on('message', r => { saida[w.i] = r; manda(); }); w.on('error', erro);
    manda();
  })));
  return saida;
}

/** O número que os argumentos de linha de comando mudam: ['POLICIA.v=21'] vira { 'POLICIA.v': 21 }. */
export const mudancas = argumentos => Object.fromEntries(argumentos.filter(a => a.includes('=')).map(a => { const [k, v] = a.split('='); return [k, JSON.parse(v)]; }));

/** Quantas vezes por jogo cada coisa aconteceu, em média. */
export function porJogo(rs) {
  const q = {};
  for (const r of rs) for (const k in r.quantos) q[k] = (q[k] ?? 0) + r.quantos[k] / rs.length;
  return q;
}

/** Das vezes em que a bala foi pega, quantas ela caiu: com a van reta e com a van manobrando. */
export function cai(rs) {
  const parte = l => l.length ? `${Math.round(100 * l.filter(x => x.acabou !== 'salva').length / l.length)}%` : '—';
  const l = rs.flatMap(r => r.pegadas).filter(x => x.acabou), m = l.filter(x => x.manobrou);
  return `${parte(l)} (reta ${parte(l.filter(x => !x.manobrou))}, manobrando ${parte(m)}, que foi ${Math.round(100 * m.length / Math.max(1, l.length))}% das vezes)`;
}

export function resume(rs) {
  const ganhas = rs.filter(r => r.ganhou), marcos = {}, livre = {}, treme = {}, motivos = {};
  for (const r of rs) if (!r.ganhou) motivos[r.motivo] = (motivos[r.motivo] ?? 0) + 1;
  for (const m of ['tlim', 'curativo', 'bipe', 'achou', 'solta', 'grudou', 'parada', 'voltou']) marcos[m] = meio(rs.map(r => r.marcos[m]).filter(x => x !== undefined));
  for (const e of ETAPAS) {
    const c = rs.flatMap(r => r.conta.map(g => g[e])).filter(Boolean);
    livre[e] = media(c.map(x => x.livre / x.total)); treme[e] = media(c.map(x => x.treme / x.total));
  }
  return { vitoria: ganhas.length / rs.length, tempo: meio(ganhas.map(r => r.tempo)), motivos, marcos, livre, treme, quantos: porJogo(rs), perdido: media(rs.map(r => r.perdido)), balas: media(rs.map(r => r.balas)) };
}

/** Põe estes números no lugar dos do arquivo, só neste processador. */
export function poeNumeros(muda) {
  for (const [onde, valor] of Object.entries(muda)) {
    const partes = onde.split('.'), nome = partes.pop(), grupo = partes.reduce((o, k) => o?.[k], numeros);
    if (grupo?.[nome] !== undefined && typeof grupo[nome] !== typeof valor || !grupo) throw new Error(`Não existe o número ${onde}`);
    grupo[nome] = valor;
  }
}

if (!isMainThread && workerData?.joga) {
  poeNumeros(workerData.muda);
  parentPort.on('message', op => parentPort.postMessage(op.treino ? jogaTreino(op) : op.longe ? operaDeLonge(op) : jogaPartida(op)));
}
