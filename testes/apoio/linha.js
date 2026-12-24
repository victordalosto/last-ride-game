// Um WebSocket de mentira com atraso, ligado direto em sala.js, num relógio que o teste controla. É a internet, sem a internet.
import { criaSalas } from '../../servidor/sala.js';
import { le } from '../../servidor/mensagens.js';

export function internet({ atraso = 0.04, varia = 0, semente = 5, ritmo = 1 } = {}) {
  let agora = 50, fila = [], n = 0; const salas = criaSalas({ agora: () => agora, semente, ritmo }), relogios = [];
  const depois = (seg, f) => fila.push({ em: agora + seg, n: n++, f });
  const demora = () => atraso + varia * ((n * 7919) % 100) / 100;
  let ultimaIda = 0, ultimaVolta = 0; // TCP: chega em ordem
  class Soquete {
    constructor() {
      this.readyState = 0; this.bufferedAmount = 0; Soquete.abertos.push(this);
      this.con = { lugar: null, sala: null, manda: m => { const t = JSON.stringify(m, (_, x) => typeof x === 'number' && !Number.isInteger(x) ? Math.round(x * 1e4) / 1e4 : x); ultimaVolta = Math.max(ultimaVolta, agora + demora()); fila.push({ em: ultimaVolta, n: n++, f: () => this.readyState === 1 && this.onmessage?.({ data: t }) }); }, mandaVoz: () => {}, fecha: () => this.cai() };
      if (Soquete.foraDoAr) depois(demora(), () => { this.readyState = 3; this.onclose?.({ code: 1006 }); }); else depois(demora(), () => { this.readyState = 1; this.onopen?.({}); });
    }
    send(t) { if (typeof t !== 'string') return; ultimaIda = Math.max(ultimaIda, agora + demora()); fila.push({ em: ultimaIda, n: n++, f: () => { const m = le(t); if (m && m !== 'grande' && this.readyState === 1) salas.recebe(this.con, m); } }); }
    close() { this.cai(); }
    cai() { if (this.readyState === 3) return; this.readyState = 3; salas.caiu(this.con); this.onclose?.({ code: 1006 }); }
  }
  Soquete.abertos = []; Soquete.foraDoAr = false;
  const t = {
    salas, Soquete, get agora() { return agora * 1000; },
    relogio: { espera: (f, ms) => { const r = { vale: true }; relogios.push(r); depois(ms / 1000, () => r.vale && f()); return r; }, cancela: r => { if (r) r.vale = false; } },
    /** Passa o tempo em passos de 1/120 s; cada: chamada a 60 por segundo, como um quadro. */
    passa(seg, cada) { for (let i = 0; i < Math.round(seg * 120); i++) { agora += 1 / 120; for (;;) { const p = fila.filter(x => x.em <= agora).sort((a, b) => a.em - b.em || a.n - b.n)[0]; if (!p) break; fila.splice(fila.indexOf(p), 1); p.f(); } salas.passa(); if (i % 2 === 0) cada?.(agora * 1000); } return t; },
  };
  return t;
}
export const guardaDeMentira = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
