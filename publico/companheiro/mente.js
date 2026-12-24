// A cabeça de um companheiro: olha com atraso, lembra, leva a mão e fala. Cada ofício (volante, ferida, caixinha...) usa esta.
// Ele só sabe o que um jogador naquele lugar saberia: vive da visão e do que os outros dizem.
import { PASSO, GENTE } from '../../regras/numeros.js';
import { sorteio } from '../../regras/sorteio.js';
import { caminha } from '../../regras/gente.js';

export const POR_SEGUNDO = 20; // quantas vezes por segundo ele olha e decide
export const SOLTAS = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360], nivel: 0 };
export const limita = (x, a, b) => Math.max(a, Math.min(b, x));
export const menor = (lista, nota) => lista.reduce((m, x) => nota(x) < nota(m) ? x : m, lista[0]);

/** habilidade: 0,7 (primeira vez), 0,85 (já jogou), 1 (joga junto há tempo). manias: o que este se recusa a fazer. */
export function criaMente({ lugar, habilidade, semente, manias }) {
  const rnd = sorteio(semente), erra = 1 - habilidade, feito = new Map(); let corpo = null; // como ele está agora, para saber onde vai parar
  const m = {
    lugar, habilidade, erra, rnd, feito, nao: x => manias.includes(x),
    cabeca: Math.round((0.2 + 0.3 * erra) * POR_SEGUNDO), // quantas olhadas o que ele vê leva para virar ação
    normal: s => s * Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd()),
    t: 0, x: 0, mira: [640, 360], teclas: { ...SOLTAS }, acoes: [], falas: [],
    minhas: [],     // as teclas das últimas olhadas: o que ele já fez e ainda não viu acontecer
    sabe: {},       // o que já aconteceu nesta fuga
    pensaAte: (3 + rnd()) * (1 + erra),

    diz(o, d = {}) { m.falas.push({ o, ...d }); },
    /** Há quantos segundos fez isto. */
    ha: nome => m.t - (feito.get(nome) ?? -99),
    /** Faz no máximo uma vez a cada `seg` segundos. */
    deVez(nome, seg) { if (m.ha(nome) < seg) return false; feito.set(nome, m.t); return true; },
    /** Uma ação, sem repetir antes de ver o resultado. */
    age(a, d = {}) { if (m.deVez(a, 0.4)) m.acoes.push({ a, ...d }); },
    /** Leva o mouse para (x, y), a no máximo `vel` pixels por segundo. Devolve se chegou. */
    levaMira(x, y, vel = 2600) {
      const dx = x - m.mira[0], dy = y - m.mira[1], d = Math.hypot(dx, dy), k = Math.min(1, vel / POR_SEGUNDO / (d || 1));
      m.mira = [m.mira[0] + dx * k, m.mira[1] + dy * k];
      return d * (1 - k) < 6;
    },
    /** Corre até x. O corpo ainda desliza quando ele solta a tecla: aperta só se assim acaba mais perto. */
    vaiAte(x, folga = 0.2) {
      const lado = Math.sign(x - m.x), sobra = anda => { const g = { ...corpo }; for (let i = 0; i < PASSOS || g.vx; i++) caminha(g, { anda: i < PASSOS ? anda : 0 }); return Math.abs(g.x - x); };
      if (sobra(0) > folga && sobra(lado) < sobra(0)) m.teclas.anda = lado;
      return Math.abs(x - m.x) <= folga + 0.15;
    },
    /** Vai até x e aperta E, se ali for um destes lugares. Só parado: correndo, o que ele viu já ficou para trás, e o E pegaria outra coisa. */
    usaEm(v, x, nomes) {
      const f = v.eu.frente, parado = Math.abs(v.eu.vx) < 0.5 && !m.minhas.some(q => q.anda);
      if (f && nomes.includes(f.nome) && parado) { m.age('usa'); return; }
      m.vaiAte(x, f && Math.abs(m.x - x) < 0.4 ? 0.06 : 0.2); // o E pegaria outra coisa: chega mais perto
    },
    /** Quem está parado, sem nada na mão, segura na alça. Quem já apanhou, sempre. */
    agarra() { m.teclas.segura = !m.teclas.anda && rnd() < 0.2 + 0.8 * habilidade; },

    /** Começa uma olhada. */
    abre(t) { m.t = t; m.teclas = { ...SOLTAS, mira: m.mira }; m.acoes = []; m.falas = []; },
    /** Onde ele está agora: onde se viu, mais o que as pernas já fizeram desde então. */
    acheMe(eu) {
      const g = { ...eu, andou: 0, fazendo: null };
      if (!eu.func) for (const q of m.minhas) for (let i = 0; i < PASSOS; i++) { g.seguro = !!q.segura; caminha(g, q); }
      if (eu.func) g.vx = 0;
      g.seguro = false; corpo = g; m.x = g.x;
    },
    lembra(teclas) { m.minhas.push(teclas); if (m.minhas.length > m.cabeca) m.minhas.shift(); },
  };
  return m;
}

export const PASSOS = Math.round(1 / PASSO / POR_SEGUNDO); // passos do jogo entre uma olhada e outra
