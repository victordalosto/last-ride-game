// As salas: quem está em cada lugar, a chave que traz de volta quem caiu, a pausa, e a partida andando.
// Não conhece a rede. Cada conexão é { manda(mensagem), mandaVoz(bytes), fecha() }, e as mensagens já chegam limpas.
import crypto from 'node:crypto';
import { PASSO, REDE } from '../regras/numeros.js';
import { criaPartida, passo, acao, resumo, desliga, religa } from '../regras/partida.js';
import { visao, eventosDe } from '../regras/visao.js';
import { testeDaVoz } from '../regras/voz.js';
import { sorteio, embaralha } from '../regras/sorteio.js';
import { lembraAcaso } from '../regras/eventos.js';

const LUGARES = [0, 1, 2], PROFS = ['moto', 'cir', 'ati'];
const LETRAS = 'ABCDEFGHJKLMNPRSTUVWXYZ'; // sem I, O e Q, que se confundem ao ditar
const PARADO = Object.freeze({ dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360], nivel: 0 });

/** Como uma placa: três letras, número, letra, dois números. */
function criaCodigo() {
  const l = () => LETRAS[crypto.randomInt(LETRAS.length)], n = () => crypto.randomInt(10);
  return `${l()}${l()}${l()}${n()}${l()}${n()}${n()}`;
}

/** agora: segundos. ritmo: acelera a partida, nos testes. registra: recebe o resumo de cada partida. */
export function criaSalas({ agora, ritmo = 1, semente, registra = () => {} }) {
  const salas = new Map(), dados = semente === undefined ? Math.random : sorteio(semente);
  let ultimo = agora();

  const ligados = s => s.lugares.filter(l => l?.con);
  const todos = (s, m) => { for (const l of ligados(s)) l.con.manda(m); };
  const jogando = s => !!s.partida && !s.fim;

  /** Conta a sala para quem está nela. As chaves nunca saem. */
  function anuncia(s) {
    const presentes = ligados(s), gente = s.lugares.filter(Boolean).map(l => ({ lugar: l.i, prof: l.prof, pronto: l.pronto, mic: l.mic, ligado: !!l.con, joga: l.joga && !!s.partida }));
    const falta = { gente: Math.max(0, 2 - presentes.length), grito: presentes.filter(l => !l.pronto).map(l => l.i), carga: presentes.filter(l => l.carrega !== null).map(l => l.i) };
    todos(s, { t: 'sala', codigo: s.codigo, gente, falta: falta.gente || falta.grito.length || falta.carga.length ? falta : null, jogando: jogando(s), pausa: s.pausa, fim: s.fim, denovo: [...s.denovo] });
  }

  // ---------- entrar, sair e voltar ----------

  function entra(con, m) {
    if (con.lugar) return;
    let s = salas.get(m.sala);
    if (!m.sala) {
      if (salas.size >= REDE.salas) return con.manda({ t: 'cheia' });
      let codigo; do codigo = criaCodigo(); while (salas.has(codigo));
      s = { codigo, lugares: [null, null, null], partida: null, pausa: null, fim: null, denovo: new Set(), jogadas: 0, sobra: 0, proximaFoto: 0, proximoOi: 0, vaziaDesde: null };
      salas.set(codigo, s);
    } else if (!s) return con.manda({ t: 'naoexiste' });

    const t = agora(), volta = s.lugares.find(l => l && (l.chave === m.minha || (m.chaves.includes(l.chave) && (!l.con || t - l.visto > REDE.mudo))));
    const i = volta ? volta.i : LUGARES.find(k => !s.lugares[k]);
    if (i === undefined) return con.manda({ t: 'cheia' });
    if (volta?.con) { const velha = volta.con; velha.lugar = null; velha.fecha(); }
    const l = volta ?? { i, chave: crypto.randomBytes(16).toString('hex'), prof: embaralha(dados, PROFS).find(p => !s.lugares.some(o => o?.prof === p)), pronto: false, mic: null, joga: false };
    Object.assign(l, { con, visto: t, saiu: null, carrega: null, maos: PARADO, pulso: {}, n: 0, nk: 0, ev: [], mudo: false });
    s.lugares[i] = l; s.vaziaDesde = null; con.lugar = l; con.sala = s;
    con.manda({ t: 'entrou', lugar: i, chave: l.chave, sala: s.codigo, ritmo });
    if (l.joga && jogando(s)) { religa(s.partida, i); conferePausa(s); manda(s, l); }
    anuncia(s);
  }

  function caiu(con) {
    const { lugar: l, sala: s } = con;
    if (!l || l.con !== con) return;
    con.lugar = null; l.con = null; l.saiu = agora(); l.maos = PARADO;
    if (l.joga && jogando(s)) { desliga(s.partida, l.i); conferePausa(s); }
    if (!ligados(s).length) s.vaziaDesde = agora();
    anuncia(s);
  }

  /** Com um só ligado, a partida para e diz quem falta. */
  function conferePausa(s) {
    const fora = s.partida.gente.filter(g => !g.ligado), pausa = s.partida.gente.length - fora.length < 2 ? fora.map(g => g.prof) : null;
    if (JSON.stringify(pausa) === JSON.stringify(s.pausa)) return;
    s.pausa = pausa;
    todos(s, { t: 'pausa', quem: pausa });
    anuncia(s);
  }

  // ---------- começar, acabar, recomeçar ----------

  /** O que passa na rua e o rádio não se repetem de uma fuga para a outra. */
  const lembra = s => { if (s.partida) s.acaso = lembraAcaso(s.partida); };

  function comeca(s) {
    lembra(s);
    const gente = ligados(s).filter(l => l.pronto);
    s.partida = criaPartida({ semente: Math.floor(dados() * 2 ** 31), gente: gente.map(l => ({ lugar: l.i, prof: l.prof })), primeira: s.jogadas === 0, acaso: s.acaso });
    for (const l of s.lugares) if (l) Object.assign(l, { joga: gente.includes(l), maos: PARADO, pulso: {}, nk: 0, ev: [], mudo: false, visto: agora() });
    Object.assign(s, { fim: null, pausa: null, sobra: 0, proximaFoto: 0 }); s.denovo.clear();
    anuncia(s);
  }

  function acaba(s) {
    const p = s.partida;
    s.fim = resumo(p); s.jogadas++;
    for (const l of ligados(s)) if (l.joga) manda(s, l);
    todos(s, { t: 'fim', ...s.fim });
    const { gente, ...r } = s.fim;
    registra({ pessoas: gente.length, profs: gente.map(g => g.prof), primeira: s.jogadas === 1, ...r, marcos: p.marcos });
    anuncia(s);
  }

  const TRATA = {
    prof(s, l, m) {
      if (jogando(s)) return;
      const dono = s.lugares.find(o => o?.prof === m.p);
      if (dono === l || (dono?.con && dono.pronto)) return;
      if (dono) dono.prof = l.prof;
      l.prof = m.p;
      anuncia(s);
    },
    pronto(s, l, m) {
      if (m.mic && !testeDaVoz(m)) return;
      l.pronto = true; l.mic = m.mic;
      anuncia(s);
    },
    /** Esta página começou ou acabou de baixar as imagens. Quem não diz nada não segura ninguém. */
    carga(s, l, m) { l.carrega = m.pronta ? null : agora(); anuncia(s); },
    comeca(s) { const presentes = ligados(s); if (!s.partida && presentes.length >= 2 && presentes.every(l => l.pronto && l.carrega === null)) comeca(s); },
    denovo(s, l) {
      if (!s.fim) return;
      s.denovo.add(l.i);
      const jogaram = ligados(s).filter(o => o.joga);
      if (ligados(s).filter(o => o.pronto).length >= 2 && jogaram.every(o => s.denovo.has(o.i))) comeca(s); else anuncia(s);
    },
    sala(s) {
      if (!s.fim && !s.pausa) return;
      lembra(s);
      Object.assign(s, { partida: null, fim: null, pausa: null }); s.denovo.clear();
      anuncia(s);
    },
    e(s, l, { n, doi, ...maos }) {
      l.maos = { ...maos, doi: false }; l.n = n; l.nk = s.partida?.tique ?? 0;
      // um clique que começa e acaba entre dois passos ainda vale por um. E a ponta que encostou na tela dela encostou uma vez só
      if (maos.esq) l.pulso.esq = true;
      if (maos.dirMao) l.pulso.dirMao = true;
      if (doi) l.pulso.doi = true;
      if (l.mudo && jogando(s)) { l.mudo = false; religa(s.partida, l.i); conferePausa(s); }
    },
    a(s, l, m) { if (l.joga && jogando(s) && !s.pausa) acao(s.partida, l.i, m); },
    sinal(s, l, m) { s.lugares[m.para]?.con?.manda({ t: 'sinal', de: l.i, d: m.d }); },
  };

  // ---------- o relógio ----------

  function manda(s, l) {
    // d: há quantos passos a mensagem n está valendo, para o navegador saber quais teclas dele faltam aqui
    l.con.manda({ t: 'f', k: s.partida.tique, n: l.n, d: Math.max(0, s.partida.tique - l.nk), v: visao(s.partida, l.i), ev: l.ev });
    l.ev = [];
  }

  function roda(s, dt, t) {
    const p = s.partida, jogam = s.lugares.filter(l => l?.joga);
    for (s.sobra += dt; s.sobra >= PASSO && !p.fim; s.sobra -= PASSO) {
      passo(p, Object.fromEntries(jogam.map(l => [l.i, { ...l.maos, ...l.pulso }])));
      for (const l of jogam) { l.pulso = {}; if (l.con) l.ev.push(...eventosDe(p, l.i).map(e => ({ ...e, k: p.tique }))); }
    }
    if (p.fim) return acaba(s);
    if (t < s.proximaFoto) return;
    s.proximaFoto = Math.max(t, s.proximaFoto + 1 / REDE.fotos);
    for (const l of jogam) if (l.con) manda(s, l);
  }

  function cuida(s, t) {
    if (s.vaziaDesde !== null && t - s.vaziaDesde > REDE.salaVazia) { salas.delete(s.codigo); return; }
    if (t >= s.proximoOi) { s.proximoOi = t + REDE.oi; todos(s, { t: 'oi' }); } // na sala e na pausa quase nada sai daqui
    for (const l of s.lugares) {
      if (!l) continue;
      if (l.carrega !== null && t - l.carrega > REDE.carrega) { l.carrega = null; anuncia(s); }
      // quem parou de dar notícia não segura o volante para sempre
      if (l.con && l.joga && jogando(s) && !l.mudo && t - l.visto > REDE.mudo) { l.mudo = true; l.maos = PARADO; desliga(s.partida, l.i); conferePausa(s); }
      if (!l.con && !(l.joga && jogando(s)) && t - l.saiu > REDE.guarda) { s.lugares[l.i] = null; anuncia(s); }
    }
  }

  return {
    recebe(con, m) {
      if (m.t === 'entra') return entra(con, m);
      if (!con.lugar) return;
      con.lugar.visto = agora();
      TRATA[m.t](con.sala, con.lugar, m);
    },
    voz(con, bytes) {
      if (!con.lugar) return;
      con.lugar.visto = agora();
      const pacote = Buffer.concat([Buffer.from([con.lugar.i]), bytes]);
      for (const l of ligados(con.sala)) if (l !== con.lugar) l.con.mandaVoz(pacote);
    },
    caiu,
    /** Chame muitas vezes por segundo. Conta quantos passos cabem no tempo que passou. */
    passa() {
      const t = agora(), dt = Math.min(REDE.engasgo, t - ultimo);
      ultimo = t;
      for (const s of salas.values()) { cuida(s, t); if (jogando(s) && !s.pausa) roda(s, dt * ritmo, t); }
    },
    quantas: () => salas.size,
    /** Para os testes: a partida de uma sala, e um jeito de cortar a conexão de alguém. */
    espia: codigo => salas.get(codigo)?.partida ?? null,
    corta: (codigo, lugar) => salas.get(codigo)?.lugares[lugar]?.con?.fecha(),
  };
}
