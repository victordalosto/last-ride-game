// Navegadores de mentira que falam com sala.js sem rede, num relógio que o teste controla.
import { criaSalas } from '../../servidor/sala.js';

export function predio(op = {}) {
  let agora = 100; const registro = [];
  const salas = criaSalas({ agora: () => agora, registra: r => registro.push(r), semente: 5, ...op });
  const t = {
    salas, registro, get agora() { return agora; },
    /** Passa o tempo, de 10 em 10 ms, com cada navegador ligado mandando a sua entrada 30 vezes por segundo. */
    passa(seg, cada) { for (let i = 0; i < Math.round(seg * 100); i++) { agora += .01; if (i % 3 === 0) for (const c of abertos) if (c.fala) c.manda({ t: 'e', ...c.maos, n: ++c.n }); salas.passa(); cada?.(); } return t; },
    /** O relógio salta, sem ninguém fazer nada no meio. */
    pula(seg) { agora += seg; for (const c of abertos) c.manda({ t: 'e', ...c.maos, n: ++c.n }); },
    abre() {
      const c = {
        recebidas: [], voz: [], fala: true, n: 0, chaves: [], maos: { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360], nivel: 0, visto: 0 },
        con: { manda: m => c.recebidas.push(structuredClone(m)), mandaVoz: b => c.voz.push(b), fecha: () => { c.fechada = true; abertos.delete(c); } },
        manda: m => salas.recebe(c.con, m), acao: (a, d) => c.manda({ t: 'a', a, ...d }),
        entra(sala, chaves = c.chaves) { c.manda({ t: 'entra', ...(sala ? { sala } : {}), chaves }); const e = c.ultima('entrou'); if (e) { c.lugar = e.lugar; c.sala = e.sala; c.chaves = [e.chave]; } return c; },
        ultima: tipo => c.recebidas.findLast(m => m.t === tipo), v: () => c.ultima('f').v, quais: tipo => c.recebidas.filter(m => m.t === tipo), limpa() { c.recebidas.length = 0; return c; },
        cai() { salas.caiu(c.con); abertos.delete(c); return c; },
        pronto() { c.manda({ t: 'pronto', mic: false }); return c; },
      };
      abertos.add(c); return c;
    },
    /** Uma sala com n pessoas prontas; com `joga`, já na fuga. */
    turma(n = 3, joga = true) { const a = t.abre().entra(), outros = Array.from({ length: n - 1 }, () => t.abre().entra(a.sala)), todos = [a, ...outros]; todos.forEach(c => c.pronto()); if (joga) { a.manda({ t: 'comeca' }); t.passa(.1); } return todos; },
  };
  const abertos = new Set();
  return t;
}
