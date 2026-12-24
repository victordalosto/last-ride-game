// Todos os sons do jogo. As vozes e os barulhos são gravações, listadas em gravacoes.js. O que é eletrônico, como o bipe e o monitor, é feito aqui
// por código, e os outros sons feitos por código são a reserva: tocam enquanto a gravação não chega, ou se ela falta.
/*
O QUE AS CENAS CHAMAM

  import { criaSom } from './som.js';

  const som = criaSom();
  som.liga()                     dentro de um clique (o navegador só deixa tocar depois de um). Antes disso nada toca e nada quebra.
                                 Quem recarrega a página no meio da fuga não clica em nada: o primeiro clique ou tecla liga sozinho
  som.quadro(v, ev)              uma vez por quadro, com a visão e os eventos. Toca sozinho tudo o que a partida pede:
                                 motor, sirenes, bipe, monitor, trancos, lâmina, tiro, fogo, o amigo, os companheiros... A cena não precisa escolher nada
  som.toca(nome, { vol, lado, corte })     avulso, para a interface. Nomes em som.nomes. lado: -1 a 1
                                 Nome com barra é uma gravação: som.toca('motorista/abertura-vai')
  som.abre(arquivo)              promessa de uma gravação aberta, { b, de }, ou null. Para quem liga os nós por conta própria, como trilha.js
  som.prepara([arquivos])        traz gravações antes da hora, antes até do primeiro clique. Devolve uma promessa
  som.solta(parte)               esquece as que têm isto no nome, e não vão mais tocar
  som.cala()                     para as vozes e tudo o que não acaba sozinho, ao pausar ou sair da partida
  som.corta()                    e corta também o que estava tocando, para quem pula a abertura
  som.volume(0..1)               dos sons do jogo. A voz de gente não muda
  som.ctx  som.saida             o AudioContext e a saída geral, para trilha.js. som.ligado: promessa que entrega o ctx quando o som ligar
  som.vozes                      a saída da voz de gente, para vozes.js. Não passa pelo aperto do jogo
  som.conversa(sim)              alguém de verdade está falando agora: o resto do som abre espaço, e volta quando a pessoa se cala
*/
import { VOZ, LUGARES, LUZ, ARMA } from '../regras/numeros.js';
import { caminho, comGrito } from '../regras/voz.js';
import { sorteio } from '../regras/sorteio.js';
import { textoDaFala } from './falas.js';
import { criaSonsDosAcasos } from './eventos.js';
import { BARULHOS, GRAVADOS, JEITO, LACOS_ARQ, LACOS_GRAVADOS, VOZ_DO_AMIGO, criaGravacoes, daFala, doAmigo, vozesDe } from './gravacoes.js';

// ---------- peças ----------

export const junta = (...nos) => nos.reduce((a, b) => (a.connect(b), b));

/** Dois segundos de chiado, sempre o mesmo. */
function criaChiado(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0), r = sorteio(9);
  for (let i = 0; i < d.length; i++) d[i] = 2 * r() - 1;
  return b;
}
export const no = (ctx, tipo, props) => { const n = ctx['create' + tipo](); for (const k in props) typeof n[k] === 'object' && n[k]?.setValueAtTime ? n[k].value = props[k] : n[k] = props[k]; return n; };
const filtro = (s, type, frequency, Q = 1) => no(s.ctx, 'BiquadFilter', { type, frequency, Q });

/** Volume ao longo do tempo: [[segundos, volume], ...]. */
function volume(s, t, pontos) {
  const g = s.ctx.createGain(); g.gain.setValueAtTime(pontos[0][1], t + pontos[0][0]);
  for (const [dt, v] of pontos.slice(1)) g.gain.linearRampToValueAtTime(v, t + dt);
  return g;
}
/** Uma frequência que passeia: 440, ou [[0, 880], [0.1, 440]]. */
function passeia(param, t, f) {
  if (typeof f === 'number') return param.setValueAtTime(f, t);
  param.setValueAtTime(f[0][1], t + f[0][0]);
  for (const [dt, v] of f.slice(1)) param.exponentialRampToValueAtTime(v, t + dt);
}
/** Um tom com começo rápido e cauda. */
function tom(s, t, { tipo = 'sine', f, dur, vol = 1, ataque = 0.004, corte }) {
  const o = no(s.ctx, 'Oscillator', { type: tipo }), g = volume(s, t, [[0, 0], [Math.min(ataque, dur / 2), vol], [dur, 0]]);
  passeia(o.frequency, t, f);
  corte ? junta(o, filtro(s, 'lowpass', corte), g, s.sai) : junta(o, g, s.sai);
  o.start(t); o.stop(t + dur + 0.01);
}
/** Um pedaço de chiado passando por um filtro. */
function sopro(s, t, { tipo = 'bandpass', f, q = 1, dur, vol = 1, ataque = 0.004 }) {
  const n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true }), k = filtro(s, tipo, 1000, q), g = volume(s, t, [[0, 0], [Math.min(ataque, dur / 2), vol], [dur, 0]]);
  passeia(k.frequency, t, f);
  junta(n, k, g, s.sai); n.start(t, s.r() * 1.5); n.stop(t + dur + 0.01);
}
/** Voz humana: pulso passando por três filtros de vogal, com sopro. */
function vogal(s, t, { f, dur, vol = 1, abre = 1, rouco = 0.1 }) {
  const o = no(s.ctx, 'Oscillator', { type: 'sawtooth' }), n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true }), gn = no(s.ctx, 'Gain', { gain: rouco });
  const g = volume(s, t, [[0, 0], [dur * 0.18, vol], [dur * 0.55, vol * 0.8], [dur, 0]]), tremula = no(s.ctx, 'Oscillator', { frequency: 5.5 }), quanto = no(s.ctx, 'Gain', { gain: 4 });
  passeia(o.frequency, t, f); junta(tremula, quanto, o.frequency); junta(n, gn);
  for (const [hz, q, v] of [[600 * abre, 7, 1], [1040 * abre, 9, 0.55], [2250, 11, 0.22]]) { const k = filtro(s, 'bandpass', hz, q), a = no(s.ctx, 'Gain', { gain: v * 3 }); o.connect(k); gn.connect(k); junta(k, a, g); }
  g.connect(s.sai);
  for (const x of [o, n, tremula]) { x.start(t); x.stop(t + dur + 0.02); }
}
/** Coisas de metal batendo: vários tons curtos, espalhados. */
function chacoalha(s, t, { n = 5, em = 0.35, f = [2000, 5200], vol = 0.2, dur = 0.05 }) {
  for (let i = 0; i < n; i++) { const q = s.r() * em; tom(s, t + q, { tipo: 'triangle', f: f[0] + (f[1] - f[0]) * s.r(), dur: dur * (0.6 + s.r()), vol: vol * (1 - q / em / 1.6) }); }
}
const estalo = (s, t, vol = 0.5, f = 3000) => sopro(s, t, { tipo: 'highpass', f, dur: 0.012, vol, ataque: 0.001 });
/** Uma sílaba: a voz saindo pela boca numa vogal. */
const BOCA = { a: [760, 1250], e: [480, 1850], i: [310, 2250], o: [480, 860], u: [340, 720] };
function silaba(s, t, { v, f, dur, vol, rouco }) {
  const o = no(s.ctx, 'Oscillator', { type: 'sawtooth' }), n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true }), gn = no(s.ctx, 'Gain', { gain: rouco }), g = volume(s, t, [[0, 0], [dur * 0.2, vol], [dur * 0.62, vol * 0.75], [dur, 0]]);
  passeia(o.frequency, t, [[0, f * 0.95], [dur * 0.35, f * 1.05], [dur, f * 0.9]]); junta(n, gn);
  for (const [hz, q, k] of [[BOCA[v][0], 6, 3], [BOCA[v][1], 9, 1.6], [2700, 10, 0.5]]) { const b = filtro(s, 'bandpass', hz, q), a = no(s.ctx, 'Gain', { gain: k }); o.connect(b); gn.connect(b); junta(b, a, g); }
  g.connect(s.sai); for (const x of [o, n]) { x.start(t); x.stop(t + dur + 0.02); }
}
/** De um lado ou do outro de quem ouve. */
const doLado = (s, lado) => { const p = no(s.ctx, 'StereoPanner', { pan: lado }); p.connect(s.sai); return { ...s, sai: p }; };

// ---------- os sons. Cada um devolve quanto dura ----------

const SONS = {
  // rua
  tranco(s, t, { forca = 0.5 }) { const v = Math.min(1, 0.35 + forca); sopro(s, t, { tipo: 'lowpass', f: [[0, 420], [0.3, 90]], dur: 0.36, vol: v }); tom(s, t, { f: [[0, 74], [0.22, 38]], dur: 0.28, vol: v * 0.9 }); chacoalha(s, t + 0.03, { n: 3 + Math.round(forca * 6), vol: 0.10 + 0.12 * forca }); return 0.5; },
  range(s, t) { tom(s, t, { tipo: 'sawtooth', f: [[0, 92], [0.18, 150], [0.45, 84]], dur: 0.48, vol: 0.16, ataque: 0.08, corte: 900 }); sopro(s, t, { f: 210, dur: 0.4, vol: 0.2, ataque: 0.1 }); return 0.5; },
  batida(s, t) { // lata amassando, depois vidro caindo
    SONS.tranco(s, t, { forca: 0.35 }); sopro(s, t, { f: [[0, 2100], [0.14, 700]], q: 0.5, dur: 0.18, vol: 1.3, ataque: 0.001 }); sopro(s, t + 0.09, { f: [[0, 1500], [0.2, 450]], q: 0.7, dur: 0.24, vol: 0.9 });
    for (const f of [317, 523, 811]) tom(s, t, { tipo: 'square', f, dur: 0.16, vol: 0.1, corte: 2600 });
    for (let i = 0; i < 26; i++) tom(s, t + 0.07 + s.r() ** 1.6 * 0.85, { f: 3000 + s.r() * 5600, dur: 0.05 + s.r() * 0.14, vol: 0.13, ataque: 0.001 });
    return 1.05;
  },
  raspa(s, t) { for (let i = 0; i < 9; i++) sopro(s, t + i * 0.045, { f: 2100 + s.r() * 1700, q: 3, dur: 0.05, vol: 0.3 }); tom(s, t, { tipo: 'sawtooth', f: [[0, 190], [0.4, 120]], dur: 0.42, vol: 0.14, corte: 1200 }); return 0.46; },
  vuum(s, t, { lado = 1 }) { const p = no(s.ctx, 'StereoPanner', {}), d = { ...s, sai: p }; p.pan.setValueAtTime(-lado * 0.1, t); p.pan.linearRampToValueAtTime(lado, t + 0.45); p.connect(s.sai); sopro(d, t, { f: [[0, 900], [0.2, 700], [0.55, 260]], q: 0.9, dur: 0.6, vol: 0.9, ataque: 0.2 }); tom(d, t, { tipo: 'sawtooth', f: [[0, 150], [0.55, 92]], dur: 0.58, vol: 0.14, ataque: 0.2, corte: 600 }); return 0.62; },
  pneu(s, t) { tom(s, t, { tipo: 'sawtooth', f: [[0, 820], [0.35, 640]], dur: 0.4, vol: 0.07, ataque: 0.05, corte: 2600 }); sopro(s, t, { f: 1300, q: 5, dur: 0.4, vol: 0.4, ataque: 0.05 }); return 0.42; },
  encontrao(s, t, { forca = 0.5, pesado = false }) { // lata contra lata
    const v = 0.45 + 0.6 * forca; sopro(s, t, { tipo: 'lowpass', f: [[0, 1500], [0.13, 240]], dur: 0.2, vol: v * 1.2, ataque: 0.001 }); tom(s, t, { f: [[0, pesado ? 70 : 94], [0.2, 34]], dur: 0.27, vol: v });
    for (const f of pesado ? [88, 141, 233] : [133, 211, 347]) tom(s, t, { tipo: 'square', f, dur: pesado ? 0.3 : 0.19, vol: 0.13, corte: 1900, ataque: 0.001 });
    for (let i = 0; i < 6; i++) sopro(s, t + 0.08 + i * 0.045, { f: 1700 + s.r() * 1500, q: 3, dur: 0.05, vol: 0.2 }); chacoalha(s, t + 0.04, { n: 4, vol: 0.12 }); return 0.46;
  },
  ronco(s, t, { lado = 0 }) { const d = doLado(s, lado * 0.85); for (const [k, vol, corte] of [[1, 0.42, 900], [1.5, 0.2, 1500]]) tom(d, t, { tipo: 'sawtooth', f: [[0, 74 * k], [0.5, 170 * k], [0.8, 150 * k]], dur: 0.85, vol, ataque: 0.12, corte }); sopro(d, t, { f: [[0, 500], [0.5, 1300]], q: 0.8, dur: 0.8, vol: 0.25, ataque: 0.2 }); return 0.88; },
  rodopio(s, t) { // canta pneu de lado, e bate lá atrás
    tom(s, t, { tipo: 'sawtooth', f: [[0, 980], [0.5, 760], [1.1, 520]], dur: 1.15, vol: 0.1, ataque: 0.05, corte: 2400 }); sopro(s, t, { f: [[0, 1500], [1.1, 900]], q: 4, dur: 1.15, vol: 0.5, ataque: 0.06 });
    sopro(s, t + 1, { tipo: 'lowpass', f: [[0, 900], [0.25, 160]], dur: 0.3, vol: 0.8 }); tom(s, t + 1, { f: [[0, 110], [0.2, 45]], dur: 0.26, vol: 0.7 }); chacoalha(s, t + 1.04, { n: 8, em: 0.5, f: [1400, 3600], vol: 0.1 }); return 1.65;
  },
  somem(s, t) { tom(s, t, { tipo: 'triangle', f: [[0, 1500], [1.1, 620]], dur: 1.2, vol: 0.12, ataque: 0.1 }); return 1.22; },
  vidro(s, t) { estalo(s, t, 0.6, 4000); sopro(s, t, { tipo: 'highpass', f: 5200, dur: 0.07, vol: 0.35 }); for (let i = 0; i < 9; i++) tom(s, t + s.r() * 0.24, { f: 3300 + s.r() * 3700, dur: 0.04 + s.r() * 0.08, vol: 0.13, ataque: 0.001 }); return 0.36; },
  beco(s, t, { sai = false }) { sopro(s, t, { f: sai ? [[0, 240], [0.35, 1000]] : [[0, 1000], [0.35, 240]], q: 0.6, dur: 0.5, vol: 0.55, ataque: 0.12 }); return 0.52; },
  sirenada(s, t) { const o = no(s.ctx, 'Oscillator', { type: 'triangle' }), g = volume(s, t, [[0, 0], [0.05, 0.27], [0.9, 0.27], [1.05, 0]]); o.frequency.setValueAtTime(800, t); for (let i = 0; i < 5; i++) { o.frequency.linearRampToValueAtTime(1700, t + i * 0.2 + 0.12); o.frequency.linearRampToValueAtTime(800, t + i * 0.2 + 0.2); } junta(o, g, s.sai); o.start(t); o.stop(t + 1.1); return 1.1; },
  // ferida
  pinca(s, t) { estalo(s, t, 0.5); tom(s, t, { f: 3100, dur: 0.07, vol: 0.32, ataque: 0.001 }); tom(s, t, { f: 4730, dur: 0.05, vol: 0.18, ataque: 0.001 }); tom(s, t, { tipo: 'square', f: 420, dur: 0.02, vol: 0.16 }); return 0.09; },
  vazio(s, t) { estalo(s, t, 0.35, 2200); tom(s, t, { f: 1750, dur: 0.02, vol: 0.2, ataque: 0.001 }); return 0.05; },
  plip(s, t) { tom(s, t, { f: [[0, 940], [0.05, 380]], dur: 0.07, vol: 0.4 }); tom(s, t + 0.06, { f: [[0, 420], [0.06, 1150]], dur: 0.09, vol: 0.3 }); return 0.17; },
  salva(s, t) { tom(s, t, { f: 1320, dur: 0.12, vol: 0.08 }); return 0.13; },
  bandeja(s, t) { [[0, 1], [0.115, 0.4], [0.2, 0.2], [0.262, 0.1]].forEach(([q, v]) => { tom(s, t + q, { f: 2600, dur: 1.1 * v + 0.1, vol: 0.34 * v, ataque: 0.001 }); tom(s, t + q, { f: 5200, dur: 0.7 * v + 0.08, vol: 0.2 * v, ataque: 0.001 }); tom(s, t + q, { f: 3870, dur: 0.12, vol: 0.12 * v, ataque: 0.001 }); }); return 1.25; },
  espetada(s, t) { sopro(s, t, { tipo: 'lowpass', f: [[0, 1400], [0.09, 300]], dur: 0.1, vol: 0.55 }); return 0.11; },
  grito(s, t) { vogal(s, t, { f: [[0, 170], [0.15, 262], [0.6, 150]], dur: 0.78, vol: 0.9, abre: 1.35, rouco: 0.35 }); return 0.8; },
  gemido(s, t, { grave = 1 }) { vogal(s, t, { f: [[0, 112 * grave], [0.35, 138 * grave], [1.1, 104 * grave]], dur: 1.15, vol: 0.5, abre: 0.8, rouco: 0.14 }); return 1.2; },
  respira(s, t) { sopro(s, t, { f: [[0, 700], [0.7, 2100]], q: 1.6, dur: 0.85, vol: 0.55, ataque: 0.55 }); vogal(s, t + 0.75, { f: [[0, 150], [0.6, 105]], dur: 0.7, vol: 0.35, abre: 1.1, rouco: 0.4 }); return 1.5; },
  gaze(s, t) { sopro(s, t, { f: [[0, 1700], [0.14, 900]], q: 0.7, dur: 0.16, vol: 0.26, ataque: 0.05 }); return 0.17; },
  curativo(s, t) { sopro(s, t, { f: [[0, 1600], [0.34, 4300]], q: 2, dur: 0.36, vol: 0.5, ataque: 0.03 }); tom(s, t + 0.38, { f: 130, dur: 0.09, vol: 0.3 }); return 0.5; },
  abre(s, t) { sopro(s, t, { f: [[0, 700], [0.4, 1900]], q: 1.8, dur: 0.45, vol: 0.42, ataque: 0.08 }); SONS.plip(s, t + 0.36); return 0.55; },
  acende(s, t) { for (const [q, f] of [[0, 587], [0.07, 880]]) { tom(s, t + q, { tipo: 'triangle', f, dur: 0.2, vol: 0.17, ataque: 0.012 }); tom(s, t + q, { f: f * 2, dur: 0.12, vol: 0.05 }); } return 0.28; }, // a bala entrou no círculo
  ponto(s, t) { estalo(s, t, 0.2, 4200); sopro(s, t, { f: [[0, 2400], [0.2, 4600]], q: 4, dur: 0.24, vol: 0.42, ataque: 0.04 }); tom(s, t + 0.24, { f: 1500, dur: 0.03, vol: 0.16 }); return 0.29; },
  arrebenta(s, t, { n = 1 }) { for (let i = 0; i < n; i++) { estalo(s, t + i * 0.08, 0.6, 2400); tom(s, t + i * 0.08, { tipo: 'sawtooth', f: [[0, 1150], [0.05, 240]], dur: 0.07, vol: 0.3, corte: 3200 }); } return n * 0.08 + 0.05; },
  // arma
  tiro(s, t) { // o estouro, o soco no peito, e a rua devolvendo
    estalo(s, t, 0.7, 2600); sopro(s, t, { tipo: 'lowpass', f: [[0, 7000], [0.06, 2200], [0.34, 220]], dur: 0.38, vol: 0.95, ataque: 0.001 });
    tom(s, t, { f: [[0, 165], [0.16, 42]], dur: 0.26, vol: 0.75, ataque: 0.001 }); sopro(s, t + 0.05, { f: [[0, 900], [0.8, 260]], q: 0.5, dur: 0.85, vol: 0.3, ataque: 0.03 }); return 0.92;
  },
  recarrega(s, t, { dura = 1.5 }) { // abre, caem dois cartuchos, entram dois, fecha
    SONS.clac(s, t, { n: 2 }); chacoalha(s, t + 0.1 * dura, { n: 3, em: 0.2 * dura, f: [1500, 2900], vol: 0.16, dur: 0.07 });
    for (const q of [0.42, 0.6]) { tom(s, t + q * dura, { f: [[0, 300], [0.04, 170]], dur: 0.06, vol: 0.5 }); estalo(s, t + q * dura, 0.35, 1400); }
    const fim = t + 0.9 * dura; tom(s, fim, { tipo: 'square', f: 240, dur: 0.05, vol: 0.35, corte: 2400 }); estalo(s, fim, 0.8, 1100); tom(s, fim, { f: [[0, 190], [0.06, 80]], dur: 0.1, vol: 0.6 }); return 0.9 * dura + 0.13;
  },
  seco(s, t) { estalo(s, t, 0.6, 1800); tom(s, t, { tipo: 'square', f: 1180, dur: 0.014, vol: 0.2, corte: 4000 }); tom(s, t + 0.012, { f: 290, dur: 0.04, vol: 0.3 }); return 0.06; },
  chumbo(s, t) { estalo(s, t, 0.8, 1900); for (const f of [431, 692, 1240]) tom(s, t, { tipo: 'square', f, dur: 0.12, vol: 0.13, corte: 3000, ataque: 0.001 }); chacoalha(s, t + 0.02, { n: 6, em: 0.22, f: [1800, 4600], vol: 0.18 }); return 0.31; },
  furaPneu(s, t) { // estoura, bate na roda e vaza
    sopro(s, t, { tipo: 'lowpass', f: [[0, 2600], [0.16, 160]], dur: 0.2, vol: 1.2, ataque: 0.001 }); tom(s, t, { f: [[0, 215], [0.13, 60]], dur: 0.15, vol: 0.8 });
    for (let i = 0; i < 6; i++) sopro(s, t + 0.16 + i * (0.06 + i * 0.008), { tipo: 'lowpass', f: 520, dur: 0.05, vol: 0.55 - i * 0.07 }); sopro(s, t + 0.04, { tipo: 'highpass', f: [[0, 3400], [0.4, 2200]], dur: 0.45, vol: 0.2, ataque: 0.03 }); return 0.62;
  },
  // fogo
  incendio(s, t) { sopro(s, t, { tipo: 'lowpass', f: [[0, 180], [0.25, 1500], [0.7, 420]], dur: 0.8, vol: 1, ataque: 0.16 }); tom(s, t, { f: [[0, 70], [0.5, 46]], dur: 0.6, vol: 0.5, ataque: 0.1 }); for (let i = 0; i < 9; i++) estalo(s, t + 0.1 + s.r() * 0.7, 0.35, 1600 + s.r() * 2200); return 0.86; },
  vapor(s, t) { sopro(s, t, { tipo: 'highpass', f: [[0, 4200], [0.8, 1800]], dur: 0.9, vol: 0.5, ataque: 0.02 }); tom(s, t, { f: [[0, 140], [0.2, 60]], dur: 0.24, vol: 0.4 }); return 0.92; },
  apagao(s, t) { estalo(s, t, 0.7, 1200); tom(s, t, { tipo: 'sawtooth', f: [[0, 300], [0.5, 38]], dur: 0.6, vol: 0.3, corte: 1400 }); tom(s, t + 0.02, { f: 190, dur: 0.05, vol: 0.4 }); return 0.62; },
  // gente
  /** Quem fala no balão murmura as vogais do que está escrito, cada um no seu tom. f: o tom. */
  fala(s, t, { texto = 'aeo', f = 110, grita = false }) {
    const vogais = (texto.normalize('NFD').toLowerCase().match(/[aeiou]+/g) ?? ['a']).slice(0, 9), cada = grita ? 0.17 : 0.125; let q = 0;
    vogais.forEach((v, i) => {
      const dur = cada * (i === vogais.length - 1 ? 1.7 : 1) * (0.9 + 0.2 * s.r()), sobe = (grita ? 1.5 : 1.12) - 0.24 * i / vogais.length;
      silaba(s, t + q, { v: v[0], f: f * sobe * (0.97 + 0.06 * s.r()), dur: dur * 0.94, vol: grita ? 0.75 : 0.36, rouco: grita ? 0.3 : 0.1 }); q += dur;
    });
    return q + 0.03;
  },
  queda(s, t) { tom(s, t, { f: [[0, 96], [0.16, 42]], dur: 0.2, vol: 0.9 }); sopro(s, t, { tipo: 'lowpass', f: 340, dur: 0.16, vol: 0.6 }); vogal(s, t + 0.12, { f: [[0, 190], [0.2, 140]], dur: 0.3, vol: 0.5, abre: 1.25, rouco: 0.25 }); return 0.44; },
  // rastreador
  bipe(s, t) { tom(s, t, { f: 2100, dur: 0.08, vol: 0.42 }); tom(s, t, { f: 4200, dur: 0.05, vol: 0.09 }); return 0.09; },
  achou(s, t) { tom(s, t, { f: [[0, 210], [0.06, 120]], dur: 0.1, vol: 0.5 }); chacoalha(s, t, { n: 3, em: 0.12, f: [1400, 2600], vol: 0.2 }); return 0.2; },
  nada(s, t) { for (const q of [0, 0.13]) { tom(s, t + q, { f: [[0, 260], [0.05, 170]], dur: 0.07, vol: 0.4 }); estalo(s, t + q, 0.12, 900); } return 0.22; },
  botao(s, t) { estalo(s, t, 0.3, 1800); tom(s, t, { f: 310, dur: 0.035, vol: 0.3 }); return 0.05; },
  escorrega(s, t) { sopro(s, t, { f: [[0, 1900], [0.1, 800]], q: 1.4, dur: 0.12, vol: 0.4, ataque: 0.02 }); return 0.13; },
  clac(s, t, { n = 1 }) { const f = [0, 920, 700, 530, 390][n] ?? 390; estalo(s, t, 0.6, 1500); tom(s, t, { tipo: 'square', f, dur: 0.045, vol: 0.3, corte: 3200 }); tom(s, t + 0.01, { f: f * 2.76, dur: 0.12, vol: 0.13 }); tom(s, t, { f: [[0, 170], [0.05, 90]], dur: 0.07, vol: 0.4 }); return 0.14; },
  erro(s, t) { tom(s, t, { tipo: 'square', f: 110, dur: 0.46, vol: 0.24, corte: 1100 }); tom(s, t, { tipo: 'square', f: 117, dur: 0.46, vol: 0.24, corte: 1100 }); return 0.48; },
  solta(s, t) { SONS.clac(s, t, { n: 4 }); tom(s, t + 0.12, { f: [[0, 150], [0.09, 70]], dur: 0.14, vol: 0.6 }); chacoalha(s, t + 0.12, { n: 4, em: 0.16, f: [900, 2200], vol: 0.18 }); return 0.36; },
  embaralha(s, t) { [2, 3, 4, 4].forEach((n, i) => SONS.clac(s, t + i * 0.07, { n })); return 0.4; },
  porta(s, t, { fecha = false }) { sopro(s, t, { f: fecha ? [[0, 900], [0.5, 380]] : [[0, 380], [0.5, 900]], q: 0.8, dur: 0.55, vol: 0.55, ataque: 0.12 }); tom(s, t + 0.5, { f: [[0, 130], [0.08, 60]], dur: 0.14, vol: 0.8 }); estalo(s, t + 0.5, 0.4, 1200); return 0.68; },
  tum(s, t) { tom(s, t, { f: [[0, 150], [0.3, 48]], dur: 0.4, vol: 1 }); for (const [f, v] of [[700, 0.2], [1130, 0.14], [1910, 0.09]]) tom(s, t, { f, dur: 0.55, vol: v, ataque: 0.001 }); sopro(s, t, { f: 3000, dur: 0.05, vol: 0.4 }); return 0.6; },
  lataria(s, t) { tom(s, t, { f: [[0, 190], [0.16, 92]], dur: 0.22, vol: 0.7 }); tom(s, t, { f: 262, dur: 0.4, vol: 0.2 }); tom(s, t, { f: 611, dur: 0.26, vol: 0.1 }); return 0.42; },
  arranca(s, t) { tom(s, t, { tipo: 'sawtooth', f: [[0, 120], [0.18, 330]], dur: 0.2, vol: 0.14, corte: 1400 }); tom(s, t + 0.2, { f: [[0, 420], [0.06, 130]], dur: 0.09, vol: 0.6 }); return 0.3; },
  curto(s, t) { sopro(s, t, { f: [[0, 500], [0.12, 1500], [0.28, 500]], q: 1.4, dur: 0.3, vol: 0.35, ataque: 0.12 }); return 0.31; },
  // coração
  monitor(s, t, { torto = 0 }) { tom(s, t, { f: 880 * (1 - torto * 0.13), dur: 0.06 + torto * 0.1, vol: 0.2 }); return 0.17; },
  apaga(s, t) { tom(s, t, { f: 880, dur: 6, vol: 0.08, ataque: 0.02 }); return 6.05; }, // a linha reta, que vai sumindo
  massagem(s, t, { boa = true }) { if (boa) { tom(s, t, { f: [[0, 78], [0.12, 46]], dur: 0.16, vol: 1 }); sopro(s, t, { tipo: 'lowpass', f: 300, dur: 0.09, vol: 0.4 }); } else { tom(s, t, { tipo: 'sawtooth', f: [[0, 240], [0.13, 330]], dur: 0.16, vol: 0.14, ataque: 0.03, corte: 1500 }); } return 0.17; },
  compasso(s, t) { tom(s, t, { tipo: 'triangle', f: 392, dur: 0.05, vol: 0.12, ataque: 0.001 }); estalo(s, t, 0.03, 1200); return 0.06; },
  carga(s, t) { tom(s, t, { tipo: 'sawtooth', f: [[0, 280], [1, 2300]], dur: 1.08, vol: 0.09, ataque: 0.2, corte: 3600 }); tom(s, t, { f: [[0, 560], [1, 4600]], dur: 1.08, vol: 0.06, ataque: 0.3 }); return 1.1; },
  choque(s, t, { ok = true }) { sopro(s, t, { tipo: 'highpass', f: 1700, dur: ok ? 0.12 : 0.4, vol: ok ? 0.8 : 0.3 }); tom(s, t, { tipo: 'sawtooth', f: 62, dur: 0.2, vol: 0.5, corte: 2400 }); if (ok) { tom(s, t + 0.05, { f: [[0, 110], [0.2, 36]], dur: 0.3, vol: 1 }); chacoalha(s, t + 0.08, { n: 6, vol: 0.14 }); } else for (let i = 0; i < 8; i++) estalo(s, t + s.r() * 0.4, 0.4, 2600); return 0.44; },
  // dinheiro, luz e porta
  papel(s, t) { for (let i = 0; i < 3; i++) sopro(s, t + i * 0.055, { f: 3600 + s.r() * 1500, q: 0.8, dur: 0.045, vol: 0.32 }); return 0.17; },
  notas(s, t) { for (let i = 0; i < 16; i++) sopro(s, t + i * 0.055 + s.r() * 0.03, { f: 2300 + s.r() * 2900, q: 1.6, dur: 0.05, vol: 0.4 * (1 - i / 19) }); sopro(s, t, { f: 600, dur: 0.9, vol: 0.3, ataque: 0.2 }); return 0.98; },
  chave(s, t) { estalo(s, t, 0.7, 1300); tom(s, t, { f: 240, dur: 0.04, vol: 0.5 }); estalo(s, t + 0.05, 0.4, 1900); tom(s, t + 0.05, { f: 170, dur: 0.05, vol: 0.4 }); tom(s, t + 0.06, { tipo: 'sawtooth', f: [[0, 130], [0.2, 55]], dur: 0.22, vol: 0.1, corte: 500 }); return 0.3; },
  janelinha(s, t) { sopro(s, t, { f: [[0, 700], [0.2, 1500]], q: 1.2, dur: 0.22, vol: 0.35, ataque: 0.06 }); tom(s, t + 0.2, { f: 310, dur: 0.06, vol: 0.4 }); estalo(s, t + 0.2, 0.3, 1500); return 0.28; },
  seta(s, t, { volta = false }) { estalo(s, t, 0.12, 2600); tom(s, t, { f: volta ? 1250 : 1650, dur: 0.014, vol: 0.13, ataque: 0.001 }); return 0.03; },
  trava(s, t) { for (let i = 0; i < 4; i++) { estalo(s, t + i * 0.06, 0.4, 1700); tom(s, t + i * 0.06, { f: 760 - i * 60, dur: 0.03, vol: 0.2 }); } return 0.26; },
  desliga(s, t) { tom(s, t, { tipo: 'sawtooth', f: [[0, 74], [0.9, 24]], dur: 1, vol: 0.4, corte: 380 }); chacoalha(s, t + 0.7, { n: 5, em: 0.3, vol: 0.12 }); return 1.05; },
  toque(s, t) { estalo(s, t, 0.12, 2200); tom(s, t, { f: 520, dur: 0.04, vol: 0.14 }); return 0.05; },
  feito(s, t) { [[0, 392, 0.2], [0.13, 587, 0.42]].forEach(([q, f, dur]) => { tom(s, t + q, { tipo: 'triangle', f, dur, vol: 0.2, ataque: 0.01 }); tom(s, t + q, { f: f * 2, dur: dur * 0.6, vol: 0.05 }); }); return 0.56; }, // uma parte da missão ficou pronta
  vitoria(s, t) { [[0, 294, 0.5], [0.18, 440, 0.6], [0.36, 587, 1.5]].forEach(([q, f, dur]) => { tom(s, t + q, { tipo: 'triangle', f, dur, vol: 0.24, ataque: 0.02 }); tom(s, t + q, { f: f / 2, dur, vol: 0.2, ataque: 0.03 }); }); return 1.88; },
  // menus
  passa(s, t) { estalo(s, t, 0.12, 3200); tom(s, t, { f: 760, dur: 0.03, vol: 0.13, ataque: 0.002 }); return 0.04; },
  escolhe(s, t) { return SONS.chave(s, t); }, cartao(s, t) { return SONS.papel(s, t); }, volta(s, t) { return SONS.janelinha(s, t); }, chega(s, t) { return SONS.porta(s, t, {}); }, saiu(s, t) { return SONS.porta(s, t, { fecha: true }); },
  parte(s, t) { SONS.porta(s, t, { fecha: true }); return 0.3 + SONS.arrancada(s, t + 0.3); },
  // abertura
  pavio(s, t) { sopro(s, t, { tipo: 'highpass', f: 3800, dur: 1.2, vol: 0.16, ataque: 0.05 }); for (let i = 0; i < 26; i++) estalo(s, t + s.r() * 1.15, 0.12 + 0.2 * s.r(), 3000 + s.r() * 3000); return 1.22; },
  explosao(s, t) { estalo(s, t, 0.7, 900); tom(s, t, { f: [[0, 120], [0.25, 44], [1.3, 24]], dur: 1.5, vol: 0.85, ataque: 0.003 }); sopro(s, t, { tipo: 'lowpass', f: [[0, 5200], [0.2, 1100], [1.6, 90]], dur: 1.8, vol: 0.9, ataque: 0.003 }); chacoalha(s, t + 0.25, { n: 22, em: 1.5, f: [500, 3200], vol: 0.16, dur: 0.09 }); return 1.95; },
  alarme(s, t, { dura = 3 }) { for (let q = 0; q < dura; q += 0.11) { tom(s, t + q, { tipo: 'triangle', f: 1250, dur: 0.1, vol: 0.12, ataque: 0.001 }); tom(s, t + q, { f: 1873, dur: 0.08, vol: 0.07, ataque: 0.001 }); } return dura + 0.1; },
  pistola(s, t) { estalo(s, t, 0.6, 2200); sopro(s, t, { tipo: 'lowpass', f: [[0, 4200], [0.12, 500]], dur: 0.16, vol: 1, ataque: 0.001 }); tom(s, t, { f: [[0, 240], [0.07, 80]], dur: 0.1, vol: 0.6 }); sopro(s, t + 0.04, { f: 700, q: 0.6, dur: 0.4, vol: 0.18, ataque: 0.02 }); return 0.45; },
  corre(s, t, { dura = 1.5, passo = 0.16 }) { for (let q = 0, i = 0; q < dura; q += passo, i++) { tom(s, t + q, { f: [[0, i % 2 ? 150 : 132], [0.04, 66]], dur: 0.07, vol: 0.4 }); sopro(s, t + q, { tipo: 'lowpass', f: 900, dur: 0.035, vol: 0.28 }); } return dura + 0.05; },
  arrancada(s, t) { for (const [k, vol, corte] of [[1, 0.42, 1100], [1.503, 0.2, 1700]]) tom(s, t, { tipo: 'sawtooth', f: [[0, 44 * k], [0.35, 62 * k], [1.6, 188 * k]], dur: 1.9, vol, ataque: 0.1, corte }); tom(s, t + 0.3, { tipo: 'sawtooth', f: [[0, 740], [0.9, 900]], dur: 1, vol: 0.07, ataque: 0.08, corte: 2600 }); sopro(s, t + 0.3, { f: 1400, q: 5, dur: 1, vol: 0.4, ataque: 0.08 }); return 1.95; },
  /** O baixo da abertura: só o pulso até `cheia`, e daí em diante tudo. Acaba num golpe. */
  trilha(s, t, { dura = 18, cheia = 4 }) {
    const colcheia = 60 / 128 / 2, NOTAS = [41.2, 41.2, 49, 41.2, 55, 41.2, 58.3, 61.7], fim = dura - 0.5;
    // antes de encher, o ar da sala: um zumbido que cresce, e se cala um instante antes
    tom(s, t, { tipo: 'sawtooth', f: [[0, 55], [cheia, 73]], dur: cheia - 0.12, vol: 0.075, ataque: cheia * 0.45, corte: 240 }); sopro(s, t, { f: 420, q: 0.5, dur: cheia - 0.12, vol: 0.05, ataque: cheia * 0.45 });
    for (let i = 0; i * colcheia < fim; i++) {
      const q = i * colcheia, tudo = q >= cheia, f = NOTAS[i % 8] * (Math.floor(i / 32) % 2 ? 1.06 : 1);
      if (tudo || i % 4 === 0) { tom(s, t + q, { tipo: 'sawtooth', f, dur: colcheia * 0.92, vol: tudo ? 0.3 : 0.2, ataque: 0.006, corte: tudo ? 420 + 260 * Math.min(1, q / dura) : 260 }); tom(s, t + q, { f: f * 2, dur: colcheia * 0.8, vol: 0.1 }); }
      if (i % 4 === 0) tom(s, t + q, { f: [[0, 128], [0.1, 44]], dur: 0.16, vol: tudo ? 0.6 : 0.34 });
      if (tudo && i % 2) sopro(s, t + q, { tipo: 'highpass', f: 7000, dur: 0.03, vol: 0.09 });
      if (tudo && i % 8 === 4) sopro(s, t + q, { f: 1700, q: 0.6, dur: 0.12, vol: 0.28 });
    }
    tom(s, t + fim, { tipo: 'sawtooth', f: 41.2, dur: 1, vol: 0.34, corte: 340 }); tom(s, t + fim, { f: [[0, 130], [0.14, 38]], dur: 0.5, vol: 0.8 }); return dura + 0.5;
  },
};

// ---------- sons que não param: cada um devolve ajusta(volume, valor) ----------

/** O tom que sobe quando a lâmina sai da linha, antes de riscar a pele. */
function foraDaLinha(ctx, sai) {
  const o = no(ctx, 'Oscillator', { type: 'triangle', frequency: 190 }), g = no(ctx, 'Gain', { gain: 0 }); junta(o, g, sai); o.start();
  return (t, vol, fora) => { g.gain.setTargetAtTime(vol * 0.16 * fora * fora, t, 0.04); o.frequency.setTargetAtTime(190 + 330 * fora, t, 0.04); };
}
const LACOS = {
  /** Duas serras com filtro preso à velocidade, e chiado. valor: m/s. */
  motor(s, sai) {
    const f = filtro(s, 'lowpass', 220, 0.8), g = no(s.ctx, 'Gain', { gain: 0 }), a = no(s.ctx, 'Oscillator', { type: 'sawtooth', frequency: 40 }), b = no(s.ctx, 'Oscillator', { type: 'sawtooth', frequency: 60 }), gb = no(s.ctx, 'Gain', { gain: 0.5 }), n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true }), gn = no(s.ctx, 'Gain', { gain: 0.25 });
    junta(a, f); junta(b, gb, f); junta(n, gn, f); junta(f, g, sai); a.start(); b.start(); n.start();
    return (t, vol, v) => { const marcha = Math.floor(v / 6.5), giro = 36 + (v / 6.5 - marcha) * 30 + marcha * 5; g.gain.setTargetAtTime(vol * 0.42, t, 0.08); a.frequency.setTargetAtTime(giro, t, 0.06); b.frequency.setTargetAtTime(giro * 1.503, t, 0.06); f.frequency.setTargetAtTime(150 + v * 16, t, 0.1); };
  },
  rua(s, sai) {
    const n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true }), f = filtro(s, 'bandpass', 300, 0.4), g = no(s.ctx, 'Gain', { gain: 0 });
    junta(n, f, g, sai); n.start();
    return (t, vol, v) => { g.gain.setTargetAtTime(vol, t, 0.15); f.frequency.setTargetAtTime(160 + v * 22, t, 0.15); };
  },
  vento(s, sai) {
    const n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true, playbackRate: 0.7 }), f = filtro(s, 'bandpass', 520, 0.7), g = no(s.ctx, 'Gain', { gain: 0 }), o = no(s.ctx, 'Oscillator', { frequency: 0.31 }), k = no(s.ctx, 'Gain', { gain: 190 });
    junta(o, k, f.frequency); junta(n, f, g, sai); o.start(); n.start();
    return (t, vol) => g.gain.setTargetAtTime(vol * 2.2, t, 0.1);
  },
  /** As viaturas: três afinações, que entram conforme o volume cresce. */
  sirenes(s, sai) {
    const vozes = [[0.22, 1], [0.27, 1.07], [0.18, 0.93]].map(([ritmo, afina]) => {
      const o = no(s.ctx, 'Oscillator', { frequency: 1075 * afina }), l = no(s.ctx, 'Oscillator', { type: 'triangle', frequency: ritmo }), k = no(s.ctx, 'Gain', { gain: 425 * afina }), g = no(s.ctx, 'Gain', { gain: 0 });
      junta(l, k, o.frequency); junta(o, g, sai); o.start(); l.start();
      return g;
    });
    return (t, vol) => vozes.forEach((g, i) => g.gain.setTargetAtTime(Math.max(0, Math.min(0.16, vol * 0.5 - i * 0.05)), t, 0.4));
  },
  roubada(s, sai) {
    const o = no(s.ctx, 'Oscillator', { type: 'square', frequency: 520 }), l = no(s.ctx, 'Oscillator', { frequency: 0.4 }), k = no(s.ctx, 'Gain', { gain: 170 }), f = filtro(s, 'lowpass', 1500, 2), g = no(s.ctx, 'Gain', { gain: 0 });
    junta(l, k, o.frequency); junta(o, f, g, sai); o.start(); l.start();
    return (t, vol) => g.gain.setTargetAtTime(vol * 0.42, t, 0.06);
  },
  /** O bisturi na pele, baixo, para não cobrir a conversa. valor: quanto está fora da linha, de 0 a 1. */
  lamina(s, sai) {
    const n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true }), f = filtro(s, 'bandpass', 2600, 3), g = no(s.ctx, 'Gain', { gain: 0 }), avisa = foraDaLinha(s.ctx, sai);
    junta(n, f, g, sai); n.start();
    return (t, vol, valor) => { const fora = Math.min(1, valor); g.gain.setTargetAtTime(vol * 0.1, t, 0.03); f.frequency.setTargetAtTime(2300 + 2600 * fora, t, 0.04); avisa(t, vol, fora); };
  },
  /** Fogo: um ronco baixo, e a lenha estalando. */
  chamas(s, sai) {
    const n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true, playbackRate: 0.5 }), f = filtro(s, 'lowpass', 340, 0.7), T = s.ctx.sampleRate, b = s.ctx.createBuffer(1, T * 3, T), d = b.getChannelData(0), r = sorteio(17);
    for (let i = 0; i < 46; i++) { const de = Math.floor(r() * (d.length - 900)), alto = 0.25 + 0.75 * r(), some = 90 + 420 * r(); for (let k = 0; k < 900; k++) d[de + k] += (2 * r() - 1) * alto * Math.exp(-k / some); }
    const e = no(s.ctx, 'BufferSource', { buffer: b, loop: true }), fe = filtro(s, 'highpass', 900, 0.5), g = no(s.ctx, 'Gain', { gain: 0 }); junta(n, f, g); junta(e, fe, g); junta(g, sai); n.start(); e.start();
    return (t, vol) => g.gain.setTargetAtTime(vol * 0.75, t, 0.12);
  },
  jato(s, sai) {
    const n = no(s.ctx, 'BufferSource', { buffer: s.chiado, loop: true }), f = filtro(s, 'highpass', 1500, 0.6), f2 = filtro(s, 'lowpass', 7500, 0.6), g = no(s.ctx, 'Gain', { gain: 0 });
    junta(n, f, f2, g, sai); n.start();
    return (t, vol) => g.gain.setTargetAtTime(vol * 0.5, t, 0.03);
  },
  linha(s, sai) {
    const o = no(s.ctx, 'Oscillator', { frequency: 880 }), g = no(s.ctx, 'Gain', { gain: 0 });
    junta(o, g, sai); o.start();
    return (t, vol) => g.gain.setTargetAtTime(vol * 0.11, t, 0.02);
  },
};

// ---------- gravações ----------

/**
 * Toca as partes de um som gravado num contexto qualquer. pega(arq, quantos): { b, de }, ou nada se ainda não chegou.
 * Devolve quanto dura, ou 0 se falta alguma parte: aí toca o feito por código.
 */
export function gravadoEm(ctx, partes, pega, t, sai, r = Math.random) {
  const todas = partes.map(q => ({ ...q, g: pega(q.arq, q.quantos) })); let fim = 0;
  if (todas.some(q => !q.g)) return 0;
  for (const { g: { b, de }, db, vol = 1, t: depois = 0, afina = 1, lado = 0, passa, fixo, abaixa = [] } of todas) {
    const veloz = afina * (fixo ? 1 : 0.97 + 0.06 * r()), cheio = vol * 10 ** (db / 20), em = t + depois;
    const n = no(ctx, 'BufferSource', { buffer: b, playbackRate: veloz }), g = no(ctx, 'Gain', { gain: cheio }), p = no(ctx, 'StereoPanner', { pan: lado });
    if (passa) { p.pan.setValueAtTime(-passa * 0.1, t); p.pan.linearRampToValueAtTime(passa, t + 0.45); }
    for (const [cai, volta] of abaixa) {
      g.gain.setValueAtTime(cheio, em + cai - 0.15); g.gain.linearRampToValueAtTime(cheio * 0.45, em + cai + 0.05);
      g.gain.setValueAtTime(cheio * 0.45, em + volta); g.gain.linearRampToValueAtTime(cheio, em + volta + 0.3);
    }
    junta(n, g, p, sai); n.start(em, de); fim = Math.max(fim, depois + (b.duration - de) / veloz);
  }
  return fim;
}
/** Emenda o fim no começo, para dar a volta sem estalo. seg: quanto dura a emenda. */
export function emenda(ctx, { b, de }, seg) {
  const d = b.getChannelData(0), T = b.sampleRate, x = Math.round(seg * T), i0 = Math.ceil(de * T) + 60; let f = d.length - 1, pico = 0; for (let i = 0; i < d.length; i += 5) pico = Math.max(pico, Math.abs(d[i]));
  while (f > 0 && Math.abs(d[f]) < pico * 0.004) f--;
  const n = f - 60 - x - i0, o = ctx.createBuffer(1, n, T), q = o.getChannelData(0);
  for (let i = 0; i < n; i++) q[i] = i < x ? d[i0 + i] * Math.sqrt(i / x) + d[i0 + n + i] * Math.sqrt(1 - i / x) : d[i0 + i];
  return o;
}
/** Um laço gravado, com o mesmo ajusta(t, volume, valor) dos feitos por código. */
export function lacoGravado(ctx, nome, gravada, sai) {
  const { ganho, afina, vozes = [1] } = LACOS_GRAVADOS[nome], buffer = emenda(ctx, gravada, ['sirenes', 'roubada'].includes(nome) ? 0.05 : 0.4);
  const avisa = nome === 'lamina' && foraDaLinha(ctx, sai), todas = vozes.map((tom, i) => { const n = no(ctx, 'BufferSource', { buffer, loop: true, playbackRate: tom }), g = no(ctx, 'Gain', { gain: 0 }); junta(n, g, sai); n.start(0, buffer.duration * i / vozes.length); return { n, g }; });
  return (t, vol, valor) => {
    todas.forEach(({ n, g }, i) => { g.gain.setTargetAtTime(ganho * (vozes.length > 1 ? Math.max(0, Math.min(0.16, vol * 0.5 - i * 0.05)) : vol), t, vozes.length > 1 ? 0.4 : 0.08); if (afina) n.playbackRate.setTargetAtTime(afina(valor), t, 0.1); });
    if (avisa) avisa(t, vol, Math.min(1, valor));
  };
}

/** Toca um som feito por código num contexto qualquer, inclusive OfflineAudioContext. É o que os testes usam. */
export function tocaEm(ctx, nome, t, op = {}, sai = ctx.destination, chiado = criaChiado(ctx), r = sorteio(4)) { return SONS[nome]({ ctx, sai, chiado, r }, t, op); }
// reta até 0,7, e dali em diante dobra devagar até 1. A entrada vai de -2 a 2
const DOBRA = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 256 - 2, a = Math.abs(x); return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.29 * Math.tanh((a - 0.7) / 0.29)); });
/**
 * O fim da linha: aperta os picos e dobra o que ainda passa, para muita coisa junta não estourar a caixa. semAperto: o que é para ensurdecer e a
 * voz de gente. No aperto dos outros, tudo voltaria para o mesmo nível.
 */
export function fechaMesa(ctx, de, ...semAperto) {
  const dobra = no(ctx, 'WaveShaper', { curve: DOBRA }); for (const x of semAperto) x?.connect(dobra);
  return junta(de, no(ctx, 'DynamicsCompressor', { threshold: -14, ratio: 5, attack: 0.004, release: 0.16 }), no(ctx, 'Gain', { gain: 0.5 }), dobra, ctx.destination);
}
export function lacoEm(ctx, nome, sai = ctx.destination) { return LACOS[nome]({ ctx, chiado: criaChiado(ctx), r: sorteio(4) }, sai); }
export const NOMES = Object.keys(SONS), NOMES_DOS_LACOS = Object.keys(LACOS);

// ---------- o que cada evento toca: [som, opções], de onde e quando ----------

const RADIO = LUGARES.volante, MONITOR = LUGARES.maca, TOM = { moto: 98, cir: 126, ati: 196 }, GRITA = new Set(['tranco', 'freia', 'fogo', 'viatura', 'naoDa', 'parou']);
const DE_LATA = { lateral: {}, empurrao: { forca: 0.4 }, camburao: { pesado: true } };
const EVENTOS = {
  tranco: e => DE_LATA[e.tipo] ? [['encontrao', { forca: e.forca, ...DE_LATA[e.tipo] }]] : e.tipo === 'batida' || e.tipo === 'caminhao' ? [['batida']] : e.tipo === 'meioFio' ? [['raspa'], ['tranco', { forca: e.forca }]] : [['tranco', { forca: e.forca }]],
  range: () => [['range']], vuum: e => [['vuum', { lado: e.lado }]], desviou: () => [['pneu']], ataque: () => [['sirenada']],
  prepara: e => [['ronco', { lado: e.lado }]], jogou: e => [['encontrao', { forca: 0.7 }]], rodou: () => [['rodopio']], sumiram: () => [['somem']], trinca: () => [['vidro']], raspou: () => [['raspa']], beco: e => [['beco', { sai: !e.entrou }]], posto: () => [['vuum', { lado: 1 }]],
  pegou: () => [['pinca']], vazio: () => [['vazio']], escapou: () => [['plip']], salva: () => [['salva']],
  tlim: e => [['bandeja', {}, e.x]], espetada: e => [['espetada', {}, e.x]], curativo: e => [['curativo', {}, e.x]],
  abriu: e => [['abre', {}, e.x]], ponto: e => [['ponto', {}, e.x]], estourou: e => [['arrebenta', { n: e.n ? 1 : 4 }, e.x]],
  tiro: e => [['tiro', {}, e.x]], recarrega: (e, v) => [['recarrega', { dura: v.eu.prof === 'ati' ? ARMA.atiradora : ARMA.recarrega }]], seco: () => [['seco']], acertou: e => [[e.roda ? 'furaPneu' : 'chumbo', {}, undefined, 0.05]],
  fogo: e => [['incendio', {}, e.x]], apagou: e => [['vapor', {}, e.x]], apagao: e => [[e.ligado ? 'apagao' : 'chave', {}, RADIO]],
  caiu: e => [['queda', {}, e.x]],
  achou: e => [['achou', {}, e.x]], nada: e => [['nada', {}, e.x]], botao: () => [['botao']], escorregou: () => [['escorrega']], clac: e => [['clac', { n: e.n }, e.x]], erro: e => [['erro', {}, e.x]], solta: e => [['solta', {}, e.x]], embaralhou: e => [['embaralha', {}, e.x]],
  porta: e => [['porta', { fecha: !e.aberta }, LUGARES.porta]], grudou: e => [['tum', {}, e.x]], lataria: e => [['lataria', {}, e.x]], arrancou: e => [['arranca', {}, e.x]], curto: () => [['curto']],
  massagem: e => [['massagem', { boa: e.boa }, e.x]], carga: e => [['carga', {}, e.x]], choque: e => [['choque', { ok: e.ok }, e.x]],
  parou: () => [0, 0.42, 1.05].map((q, i) => ['monitor', { torto: (i + 1) / 2 }, MONITOR, q]),
  maco: e => [['papel', {}, e.x]], notas: e => [['notas', {}, e.x]], bateria: () => [['chave', {}, RADIO]], janela: () => [['janelinha', {}, LUGARES.parede]], sirene: () => [['chave', {}, RADIO]], trava: () => [['trava', {}, RADIO]],
  fim: e => e.ganhou ? e.motivo === 'meta' ? [['vitoria']] : [['desliga'], ['vitoria', {}, undefined, 0.8]] : e.motivo === 'cerco' ? [['pneu'], ['batida', {}, undefined, 0.3]] : [['apaga', {}, MONITOR]],
};

const GESTOS = ['pointerdown', 'keydown'];
// (0,4 a 1) os sons do jogo, tirando as vozes de gente e o que ensurdece. Menor: a pessoa aumenta o volume dela, e o que ensurdece assusta mais
const AMBIENTE = 0.6;
// enquanto alguém de verdade fala: até onde descem os sons do jogo e os que ensurdecem (0,2 a 1; em 1 não descem). Em segundos: o quanto demora para descer, e para voltar
const CONVERSA = { jogo: 0.7, alto: 0.25, desce: 0.04, volta: 0.3 };

export function criaSom() {
  // um contexto só para abrir arquivos, fora do que toca: assim as gravações podem vir antes do primeiro clique
  let abridor = null; const gravadas = criaGravacoes({ abre: x => (abridor ??= new OfflineAudioContext(1, 1, 48000)).decodeAudioData(x) }), falando = new Map(), trouxe = new Set();
  let ctx = null, s = null, geral = null, ambiente = null, alto = null, vozes = null, abre = null, avulsos = null, lacos = null, bipe = null, batida = 0, ultimo = 0, mao = null, anel = false, feitas = null, seta = 0, nivel = 1, avisa;
  let acasos = null; // o que passa na rua, o rádio e a abelha
  const ligado = new Promise(ok => { avisa = ok; });

  function toca(nome, { vol = 1, corte = VOZ.cortes[0], lado = 0, quando = 0, ...op } = {}) {
    if (nome.includes('/')) return fala(nome.split('/')[0], [[nome, 0]], { vol, corte, quando });
    if (!ctx || !SONS[nome] || vol <= 0) return;
    const f = filtro(s, 'lowpass', Math.min(corte, ctx.sampleRate / 2.1), 0.3), g = no(ctx, 'Gain', { gain: vol }), p = no(ctx, 'StereoPanner', { pan: lado }), t = ctx.currentTime + 0.005 + quando;
    junta(f, g, p, avulsos);
    const partes = GRAVADOS[nome]?.(op), dura = partes && gravadoEm(ctx, partes, (arq, n) => gravadas.pronta(gravadas.escolhe(arq, n)), t, f) || SONS[nome]({ ...s, sai: f }, t, op);
    setTimeout(() => p.disconnect(), (quando + dura + 0.3) * 1000);
  }
  /** Toca algo que aconteceu em x, do jeito que chega em quem ouve. */
  function deLa(v, nome, op, x, quando = 0, vol = 1) {
    if (x === undefined) return toca(nome, { ...op, quando, vol });
    const c = caminho(x, v.eu.x, v.van.janela);
    toca(nome, { ...op, quando, vol: vol * c.vol * (1 - v.barulho.roubada), corte: c.corte });
  }

  /** Alguém fala. Cada um tem uma voz só: falar de novo corta o que ele dizia. lista: [[arquivo, quantas variações]], um atrás do outro. */
  async function fala(quem, lista, { vol = 1, corte = VOZ.cortes[0], db = 0, quando = 0, reserva } = {}) {
    if (!ctx || vol <= 0 || !lista.length) return;
    const minha = { para() {} }, pediu = ctx.currentTime; falando.get(quem)?.para(); falando.set(quem, minha);
    const sons = await Promise.all(lista.map(([arq, n]) => gravadas.abre(gravadas.escolhe(arq, n))));
    if (falando.get(quem) !== minha) return;
    if (sons.some(x => !x)) return reserva?.();
    if (ctx.currentTime > pediu + quando + 0.6) return; // a rede demorou, e já não faz sentido
    const f = filtro(s, 'lowpass', Math.min(corte, ctx.sampleRate / 2.1), 0.3), g = no(ctx, 'Gain', { gain: vol * 10 ** (db / 20) }), tom = 0.985 + 0.03 * Math.random(); let em = Math.max(ctx.currentTime + 0.005, pediu + quando); junta(f, g, avulsos);
    const nos = sons.map(({ b, de }) => { const n = no(ctx, 'BufferSource', { buffer: b, playbackRate: tom }); n.connect(f); n.start(em, de); em += (b.duration - de) / tom; return n; });
    minha.para = () => { const t = ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.02); for (const n of nos) n.stop(t + 0.12); };
    nos.at(-1).onended = () => { g.disconnect(); if (falando.get(quem) === minha) falando.delete(quem); };
  }
  const calaVozes = () => { for (const x of falando.values()) x.para(); falando.clear(); }, paraLacos = () => { if (lacos) for (const l of Object.values(lacos)) l(ctx.currentTime, 0, 0); bipe = mao = feitas = null; anel = false; };
  /** De quem está em x, do jeito que chega em quem ouve. grita: vai mais longe, como o grito de quem joga. */
  function falaDeLa(v, quem, lista, x, { vol = 1, grita, reserva, ...op }) {
    const c = comGrito(caminho(x, v.eu.x, v.van.janela), grita ? 3 : 2), [nome, com] = reserva ?? [];
    return fala(quem, lista, { ...op, vol: vol * c.vol * (1 - v.barulho.roubada), corte: c.corte, reserva: () => nome && deLa(v, nome, com, x, op.quando, vol) });
  }
  /** O amigo na maca: a regra diz que tipo de fala, e qual das gravações. */
  function oAmigo(v, e) { const { feito, ...jeito } = JEITO[e.o] ?? {}; falaDeLa(v, 'amigo', [[doAmigo[e.o]?.[e.n], 0]], e.x, { vol: e.vol, ...jeito, reserva: feito && [feito, {}] }); }
  /** Quem joga sozinho ouve os companheiros, e a si mesmo pelas teclas. A voz de gente de verdade vem por voz.js. */
  function companheiro(v, e) {
    const eu = e.de === v.eu.lugar, g = eu ? v.eu : v.outros.find(o => o.lugar === e.de); if (!v.missao.solo || !g) return;
    const grita = GRITA.has(e.o), longe = Math.abs(g.x - v.eu.x) > 2 * VOZ.perto; // de longe, todo mundo grita
    falaDeLa(v, e.de, daFala(g.prof, e), g.x, { grita: grita || longe, vol: eu ? 0.7 : 1, db: grita ? 0.5 : -1.5, reserva: ['fala', { texto: textoDaFala(e) ?? 'aeo', f: TOM[g.prof], grita }] });
  }
  /** As vozes dos companheiros só descem quando há companheiros. */
  function trazVozes(v) { for (const { prof } of [v.eu, ...v.outros]) if (!trouxe.has(prof)) { trouxe.add(prof); gravadas.traz(vozesDe(prof), false, 3); } }
  async function trazTudo() {
    await gravadas.traz([...BARULHOS, ...LACOS_ARQ]); gravadas.traz(VOZ_DO_AMIGO, false, 4);
    for (const arq of LACOS_ARQ) { const nome = arq.split('/')[1], g = gravadas.pronta(arq); if (!g) continue; lacos[nome](ctx.currentTime, 0, 0); lacos[nome] = lacoGravado(ctx, nome, g, ambiente); }
  }

  const som = {
    get ctx() { return ctx; }, get saida() { return geral; }, get vozes() { return vozes; }, nomes: NOMES, ligado,
    async liga() {
      if (!ctx) {
        ctx = new AudioContext({ latencyHint: 'interactive' });
        // ambiente: os sons do jogo, que cedem quando passa algo ensurdecedor. vozes: gente de verdade, que não cede a nada. abre: o espaço que o resto dá a elas
        geral = no(ctx, 'Gain', { gain: nivel }); ambiente = no(ctx, 'Gain', { gain: AMBIENTE }); avulsos = no(ctx, 'Gain', { gain: 1 }); alto = no(ctx, 'Gain', { gain: nivel }); vozes = no(ctx, 'Gain', { gain: 1 });
        abre = { jogo: no(ctx, 'Gain', { gain: 1 }), alto: no(ctx, 'Gain', { gain: 1 }) }; junta(avulsos, ambiente, abre.jogo, geral); alto.connect(abre.alto); fechaMesa(ctx, geral, abre.alto, vozes);
        s = { ctx, chiado: criaChiado(ctx), r: sorteio(Date.now() | 0) };
        lacos = Object.fromEntries(Object.entries(LACOS).map(([nome, cria]) => [nome, cria(s, ambiente)]));
        ultimo = ctx.currentTime; trazTudo();
        acasos = criaSonsDosAcasos({ ctx, saida: alto, gravadas, chiado: s.chiado, cede: x => ambiente.gain.setTargetAtTime(AMBIENTE * x, ctx.currentTime, 0.12) });
      }
      if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
      if (ctx.state === 'running') avisa(ctx);
      return ctx;
    },
    toca,
    conversa(sim) { if (!abre || abre.sim === sim) return; abre.sim = sim; for (const q of ['jogo', 'alto']) abre[q].gain.setTargetAtTime(sim ? CONVERSA[q] : 1, ctx.currentTime, sim ? CONVERSA.desce : CONVERSA.volta); },
    volume(x) { nivel = x; for (const g of [geral, alto]) g?.gain.setTargetAtTime(x, ctx.currentTime, 0.03); },
    prepara: lista => gravadas.traz(lista, true, 6), abre: arq => gravadas.abre(arq), solta: parte => gravadas.solta(parte),
    cala() { paraLacos(); calaVozes(); acasos?.cala(); },
    corta() { som.cala(); if (!avulsos) return; const antes = avulsos; antes.gain.setTargetAtTime(0, ctx.currentTime, 0.06); setTimeout(() => antes.disconnect(), 500); avulsos = no(ctx, 'Gain', { gain: 1 }); avulsos.connect(ambiente); },
    quadro(v, ev) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, dt = Math.min(0.2, t - ultimo), { van, barulho: b, eu, coracao } = v, noVolante = eu.func === 'volante'; ultimo = t;
      if (v.missao?.solo && trouxe.size < 3) trazVozes(v);
      acasos.quadro(v, ev);
      if (v.fim) paraLacos();
      else {
        lacos.motor(t, b.motor, van.v);
        lacos.rua(t, (van.beco ? 0.03 : 0.07) * van.v / 26 * (noVolante ? 1.4 : 1), van.v);
        lacos.vento(t, b.vento); lacos.sirenes(t, b.sirenes); lacos.roubada(t, b.roubada);
        const m = caminho(MONITOR, eu.x, van.janela), abafado = 1 - b.roubada;
        lacos.linha(t, coracao.estado === 'parou' ? m.vol * abafado : 0);
        if (coracao.estado === 'bate') { batida += dt * coracao.bat / 60; if (batida >= 1) { batida %= 1; toca('monitor', { vol: m.vol * abafado * (coracao.calmo ? 0.6 : 1), corte: m.corte }); } }
        if (v.bipe && bipe !== null && v.bipe.toque !== bipe) toca('bipe', { vol: v.bipe.vol, corte: v.bipe.corte });
        bipe = v.bipe ? v.bipe.toque : -1;
        const F = v.ferida, corta = F?.corte?.cortando, dentro = !!F?.anel?.dentro && !F.bala?.presa;
        if (F) { if (mao !== null && mao !== F.mao && F.mao === 'aperta') toca('gaze'); mao = F.mao; } else mao = null;
        if (dentro && !anel) toca('acende'); anel = dentro; lacos.lamina(t, corta ? 1 : 0, corta ? Math.min(1, F.corte.desvio) : 0);
        const arde = v.fogo ? (eu.func === 'fogo' ? 1 : caminho(v.fogo.x, eu.x, van.janela).vol) * (0.3 + 0.7 * v.fogo.tamanho) : 0, apaga = v.jato?.liga ? eu : v.outros.find(o => o.pose === 'apagar');
        lacos.chamas(t, arde); lacos.jato(t, apaga ? caminho(apaga.x, eu.x, van.janela).vol : 0);
        const prontas = v.missao?.metas?.filter(q => q.feita).length ?? 0; if (feitas !== null && prontas > feitas) toca('feito', { quando: 0.35 }); feitas = prontas;
        const acesa = van.seta ? Math.floor(v.tique / 60 / LUZ.setaPisca) : 0;
        if (van.seta && acesa !== seta) toca('seta', { volta: acesa % 2 === 1, vol: noVolante ? 1 : 0.4 });
        seta = acesa;
        if (v.massagem) { const n = Math.floor((v.tique - v.massagem.inicio) / v.massagem.periodo); if (n !== som.compasso) { som.compasso = n; toca('compasso'); } }
      }
      for (const e of ev) {
        if (e.e === 'amigo') oAmigo(v, e); else if (e.e === 'fala') companheiro(v, e);
        else for (const [nome, op, x, quando, vol] of EVENTOS[e.e]?.(e, v) ?? []) deLa(v, nome, op, x, quando, vol);
      }
    },
  };
  const primeiro = async () => { if ((await som.liga()).state === 'running') for (const tipo of GESTOS) removeEventListener(tipo, primeiro, true); };
  for (const tipo of GESTOS) globalThis.addEventListener?.(tipo, primeiro, true);
  return som;
}
