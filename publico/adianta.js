// O que a própria pessoa faz aparece na hora, sem esperar o servidor: a van de quem dirige, os passos de quem anda,
// a mão de quem opera, o dedo na caixinha. O navegador roda as mesmas regras com as teclas de agora, a partir da última
// foto do servidor, e o que ficou diferente some aos poucos.
import { PASSO, GENTE, REDE, VAN, TREMOR, TELA, CORACAO, PINCA, SANGUE, LUGARES } from '../regras/numeros.js';
import { limita } from '../regras/comum.js';
import { passoVan, forca, serpenteia } from '../regras/van.js';
import { curvaEm } from '../regras/estrada.js';
import { passoBala, sumiu, noAnel, telaParaFerida } from '../regras/bala.js';
import { criaFerida, passoMao, fecha, maoEsquerda } from '../regras/cirurgia.js';
import { comprimento } from '../regras/corte.js';
import { puxaMira, ondeMira } from '../regras/arma.js';
import { caminha } from '../regras/gente.js';
import { distancias, tremorDedo } from '../regras/rastreador.js';
import { miraTremendo } from '../regras/eventos.js';

const GUARDA = Math.round(2 / PASSO); // passos guardados: mais que qualquer ida e volta
const ECO = 90, FOTO = 1 / REDE.fotos / PASSO, FOLGA = 3; // em passos: quanto o servidor demora, no máximo, para repetir o que já se viu aqui; de uma foto à outra; e a sobra depois de espetar
const QUEBRADOS = ['k', 'x', 'z', 'v', 'giro', 'andou'], SUAVES = ['k', 'x', 'z', 'v', 'giro']; // k: o tique em que ela está
const doMeio = lista => [...lista].sort((a, b) => a - b)[lista.length >> 1];
const anda = v => !v.eu.func && v.eu.caido <= 0;
const mesmoCaso = (a, b) => a.rua || b.rua ? !!a.rua && !!b.rua && !a.rua.beco === !b.rua.beco : anda(a) && anda(b);

export function criaAdianta() {
  let passos, contados, sobra, enviadas, diferencas; // a conta de passos daqui e a do servidor
  let foto, erro, cru, mostrado, mao, puxou = [0, 0];                // cru: como veio do servidor; mostrado: como foi para a tela

  /** Onde a pessoa está agora: a foto f mais as teclas que ela ainda não conhecia. */
  function preve(f) {
    const { eu, rua } = f.v, n = limita(contados + doMeio(diferencas) - f.k, 0, passos.length), t = sobra / PASSO;
    const o = rua ? { k: f.k, x: rua.x, z: rua.z, v: rua.v, giro: rua.dir, dir: rua.dir - serpenteia(f.k, eu.treme), a: 0 }
      : { k: f.k, x: eu.x, vx: eu.vx, vira: eu.vira, manca: eu.manca, fazendo: eu.fazendo, andou: 0, andando: false };
    let antes = { ...o };
    for (const teclas of n ? passos.slice(-n) : []) {
      antes = { ...o }; o.k++;
      if (rua) { passoVan(o, teclas, { tique: o.k, curva: curvaEm(rua, o.z), treme: eu.treme }); o.x = limita(o.x, rua.pista[0] + VAN.largura / 2, rua.pista[1] - VAN.largura / 2); }
      else { o.seguro = teclas.segura; o.andando = caminha(o, teclas); }
    }
    for (const c of QUEBRADOS) if (c in o) o[c] = antes[c] + (o[c] - antes[c]) * t;
    return o;
  }

  // ---------- o que muda na visão ----------

  function dirige(m, o) {
    const vem = mesmoCaso(m, foto.v) ? m : foto.v, r = vem.rua, adiante = (o.k - vem.tique) * PASSO;
    const corre = c => ({ ...c, z: c.z + c.v * adiante }), caminhao = r.caminhao && corre(r.caminhao), { posto } = foto.v.rua;
    m.rua = {
      ...foto.v.rua, x: o.x, z: o.z, v: o.v, dir: o.giro, carros: r.carros.map(corre), viaturas: r.viaturas.map(c => ({ ...c, z: o.z - (r.z - c.z) })),
      caminhao: caminhao && { ...caminhao, ...distancias({ caminhao, van: o }) }, posto: posto && { ...posto, falta: posto.z - o.z },
    };
    m.van = { ...m.van, v: o.v, kmh: Math.round(o.v * VAN.kmh), forca: forca(o) };
    m.painel = { ...m.painel, kmh: m.van.kmh };
  }

  function passeia(m, o, teclas) {
    m.eu = { ...m.eu, x: o.x, vx: o.vx, vira: o.vira, passo: (foto.v.eu.passo + o.andou / GENTE.passada) % 1, seguro: teclas.segura };
    if (['parado', 'andar', 'segurar'].includes(m.eu.pose)) m.eu.pose = teclas.segura ? 'segurar' : o.andando ? 'andar' : 'parado';
  }

  function opera(m, teclas, dt) {
    const f = m.ferida, { eu } = m, aperta = teclas.esq && !teclas.segura;
    if (!eu.manda) { const [u, w] = telaParaFerida(teclas.mira); m.ferida = { ...f, mao: aperta ? 'aperta' : 'longe', bala: f.bala && { ...f.bala, coberta: !f.bala.presa && (aperta || f.sangue > SANGUE.cobre) }, ajuda: { lugar: eu.lugar, u, w, aperta } }; return; }
    if (eu.manual || !mao) return;
    const { pinca: p, bala: b, dor, corte: k } = mao.f, daqui = f.ajuda ? f.mao : mao.f.mao; let bala = foto.v.ferida && !foto.v.ferida.bala ? null : f.bala; // saiu: "tlim"
    if (bala) {
      if (mao.antes && m.tique > mao.antes.tique) mao.vel = ['u', 'w'].map(c => (bala[c] - mao.antes[c]) / (m.tique - mao.antes.tique) / PASSO);
      mao.antes = { tique: m.tique, u: bala.u, w: bala.w };
      if (mao.solta && m.tique >= mao.sabeEm + FOTO) { mao.solta = false; mao.erro = [b.u - bala.u, b.w - bala.w]; } // a tela já chegou onde o servidor sabe que ela caiu
      mao.erro = mao.erro.map(x => x * (1 - REDE.corrige) ** (dt / PASSO));
      if (b.presa) bala = { ...bala, presa: true, sobe: b.sobe, u: b.u, w: b.w, coberta: false, embaixo: false }; // vai com a ponta
      else if (mao.solta) bala = { ...bala, presa: false, sobe: 0, u: b.u, w: b.w, giro: b.giro, embaixo: sumiu(b.u, b.w) };
      else bala = { ...bala, u: bala.u + mao.erro[0], w: bala.w + mao.erro[1] };
      if (!bala.presa) bala.coberta = daqui === 'aperta' || f.sangue > SANGUE.cobre;
    }
    m.ferida = {
      ...f, bala, mao: daqui, anel: { ...f.anel, dentro: f.parte === 'bala' && !!bala && noAnel([bala.u, bala.w]) },
      corte: f.parte === 'corte' ? { ...f.corte, feito: k.feito, cortando: k.cortando, desvio: limita(k.desvio, 0, 1), riscos: k.riscos } : f.corte,
      pontos: f.pontos && (mao.f.pontos ?? f.pontos), dor: Math.max(f.dor, limita(dor / SANGUE.dor, 0, 1)),
      pinca: { u: p.u + p.tu, w: p.w + p.tw, fechada: p.fechada, dentro: p.dentro, fora: p.fora, levantada: p.levantada },
    };
  }

  // ---------- a mão direita de quem opera ----------
  // Roda aqui a mesma regra do servidor, com a van do jeito que a tela mostra: cortar, pegar, costurar e ferir acontecem na hora, no
  // instante em que se vê. O servidor julga pelo mesmo que apareceu aqui e confirma depois; se discordar, vale o dele.

  /** O corte e a costura como o servidor diz. O que ele também já começou segue daqui, que está mais adiante. */
  function adota(f, dele) {
    const k = f.corte, d = dele.corte, novo = (q, i) => q.feito > 0 && q.feito < 1 ? Math.max(q.feito, f.pontos?.[i].feito ?? 0) : q.feito;
    if (dele.parte === 'costura' && f.parte === 'bala' || dele.qual > f.qual) f.pinca.trava = PINCA.leva;
    if (f.parte !== dele.parte) f.pinca.fechada = false;
    Object.assign(f, { parte: dele.parte, qual: dele.qual, abre: dele.abre });
    if (k.linha.length !== d.linha.length || k.linha.some((q, i) => q[1] !== d.linha[i][1])) Object.assign(k, { linha: d.linha, longa: comprimento(d.linha) });
    if (!(k.cortando && d.cortando)) Object.assign(k, { feito: d.feito, cortando: false, desvio: 0, riscos: [...d.riscos] });
    f.pontos = dele.pontos && dele.pontos.map((q, i) => ({ ...q, feito: novo(q, i) }));
    const dados = (f.pontos ?? []).flatMap((q, i) => q.feito >= 1 ? [i] : []); f.dados = [...f.dados.filter(i => dados.includes(i)), ...dados.filter(i => !f.dados.includes(i))];
  }

  const criaMao = v => {
    const f = criaFerida(); Object.assign(f.pinca, { u: v.ferida.pinca.u, w: v.ferida.pinca.w, fora: v.ferida.pinca.fora }); adota(f, v.ferida);
    // solta: caiu aqui, e rola aqui até a tela chegar na foto que sabe disso (sabeEm). mudou, desde: a primeira mensagem que conta a novidade
    return { f, solta: false, sabeEm: Infinity, mudou: false, desde: 0, doeu: false, tranco: 0, vel: [0, 0], antes: null, erro: [0, 0], eventos: [], ecos: [] };
  };

  function aconteceu(e) {
    if (e.e === 'salva') return; // esta quem diz é o servidor
    if (e.e === 'espetada') { mao.doeu = true; mao.f.pinca.fora += FOLGA * PASSO; }
    if (e.e !== 'vazio') mao.mudou = true;
    mao.eventos.push({ ...e, x: LUGARES.ferida, daqui: true }); mao.ecos.push({ e: e.e, ate: contados + ECO });
  }

  /** Em que ponto do trabalho a mão está: quando muda, o servidor precisa saber antes de a palavra dele valer. */
  const gesto = f => `${f.corte.cortando} ${f.pontos?.findIndex(q => q.feito > 0 && q.feito < 1)}`;

  function passoDaMao(teclas, v) {
    const { f } = mao, fazia = gesto(f), b = f.bala, vista = v.ferida.bala, F = v.van.forca, presa = b.presa;
    b.fora = !vista;
    if (vista && !presa) { if (mao.solta) passoBala(b, F); else Object.assign(b, { u: vista.u, w: vista.w, giro: vista.giro, vu: mao.vel[0], vw: mao.vel[1] }); }
    if (presa) b.sobe = Math.min(b.sobe > PINCA.salva - REDE.salvaAntes ? Math.max(b.sobe, PINCA.salva) : b.sobe, 1 - 2 * PASSO / PINCA.sobe); // sair, só quando o servidor disser
    const opera = { entrada: teclas, manual: v.eu.manual }; f.mao = v.ferida.ajuda ? v.ferida.mao : maoEsquerda(f, { opera });
    passoMao(f, { tique: v.tique, F, tranco: mao.tranco, opera, ajuda: v.ferida.ajuda, treme: v.eu.treme, M: 1 }, aconteceu);
    if (gesto(f) !== fazia) mao.mudou = true;
    f.dor = Math.max(0, f.dor - PASSO); mao.tranco = 0;
    if (presa && !b.presa) { mao.solta = true; mao.sabeEm = Infinity; }
  }

  /** O servidor já soube do que aconteceu aqui? Então vale o que ele diz da bala. */
  function confere(f) {
    const { ferida: dele, eu } = f.v, b = mao.f.bala;
    if (!dele || !eu.manda || mao.mudou || (f.d > 0 ? f.n : f.n - 1) < mao.desde) return;
    adota(mao.f, dele);
    if (!dele.bala) return;
    if (dele.bala.presa && !b.presa) { Object.assign(b, { presa: true, sobe: dele.bala.sobe }); mao.solta = false; mao.f.pinca.fechada = true; }
    if (!dele.bala.presa && b.presa) { Object.assign(b, { presa: false, sobe: 0, vu: 0, vw: 0 }); mao.solta = true; mao.sabeEm = Infinity; mao.f.pinca.fechada = false; }
    if (mao.solta && mao.sabeEm === Infinity) mao.sabeEm = f.k;
  }

  /** O cano segue o mouse na hora, com o puxão da van do jeito que ela aparece aqui. */
  function aponta(m, teclas, dt) {
    for (let t = dt; t > PASSO / 2; t -= PASSO) puxou = puxaMira(puxou, m.van.forca);
    m.arma = { ...m.arma, mira: ondeMira(miraTremendo(teclas.mira, m.tique, m.eu.treme), puxou, m.arma.coice) };
  }

  /** O dedo está onde o mouse está, com o tremor de quem cansou. */
  const dedo = (m, teclas, max) => { const t = tremorDedo(m.tique, m.eu.treme, max); return teclas.mira.map((x, i) => x + t[i]); };

  const ad = {
    recomeca() { ad.retoma(); foto = cru = mostrado = mao = null; erro = {}; },

    /** O tempo ficou parado, numa pausa: a conta de passos é outra, mas a tela segue de onde estava. */
    retoma() {
      passos = []; contados = 0; sobra = 0; enviadas = []; diferencas = []; if (mao) mao.ecos = [];
      if (mostrado && cru) erro = Object.fromEntries(SUAVES.filter(c => c in cru).map(c => [c, mostrado[c] - cru[c]]));
    },

    /** Roda os passos que cabem em dt com estas teclas. v: a última visão mostrada. Devolve quantos passos foram. */
    anda(teclas, dt, v) {
      let n = 0;
      if (v?.ferida && v.eu.manda) mao ??= criaMao(v); else mao = null;
      for (sobra += dt; sobra >= PASSO; sobra -= PASSO, n++) { passos.push(teclas); contados++; if (mao) passoDaMao(teclas, v); }
      passos = passos.slice(-GUARDA);
      return n;
    },

    /** Quão rápido vai a ponta da pinça agora. */
    velocidade: () => mao ? [mao.f.pinca.vu, mao.f.pinca.vw] : [0, 0],
    /** A mão direita fechou: já dá para saber se pegou. v: a última visão mostrada. */
    fecha(v) { if (!mao || !v.ferida) return; const fazia = gesto(mao.f); fecha(mao.f, {}, v.tique, aconteceu, { F: v.van.forca, M: 1 }); if (gesto(mao.f) !== fazia) mao.mudou = true; },
    /** O que a ferramenta está fazendo aqui: cortando, ou puxando a bala dentro do círculo. E até onde a pele já abriu. */
    faz() {
      if (!mao) return {};
      const { parte, corte: k, pinca: p, bala: b, mao: gaze } = mao.f;
      return parte === 'corte' ? { faz: k.cortando, feito: Math.round(k.feito * 1000) / 1000 } : parte === 'bala' ? { faz: b.presa && gaze !== 'aperta' && noAnel([p.u + p.tu, p.w + p.tw]) } : {};
    },
    /** Os trancos que a tela mostrou agora: contam para a mão no próximo passo. */
    trancos(ev) { if (mao) mao.tranco = Math.max(0, ...ev.filter(e => e.e === 'tranco').map(e => e.forca)); },
    /** A ponta encostou desde a última pergunta? Vai junto com as teclas. */
    doeu() { const doi = !!mao?.doeu; if (doi) mao.doeu = false; return doi; },
    /** O que aconteceu com a mão aqui, ainda não contado às cenas. */
    eventos: () => mao ? mao.eventos.splice(0) : [],
    /** Este evento do servidor é só a confirmação do que já apareceu aqui? */
    eco(e) {
      if (!mao) return false;
      mao.ecos = mao.ecos.filter(x => x.ate > contados);
      const i = mao.ecos.findIndex(x => x.e === e.e);
      if (i >= 0) { mao.ecos.splice(i, 1); return true; }
      if (e.e === 'espetada') { mao.f.pinca.fora = PINCA.fora; mao.f.dor = SANGUE.dor; } // esta só o servidor viu
      return false;
    },

    /** A mensagem n saiu agora, com as teclas dos últimos `ja` passos. */
    enviou(n, ja) { enviadas.push({ n, passo: contados - ja }); if (enviadas.length > GUARDA) enviadas.shift(); if (mao?.mudou) { mao.mudou = false; mao.desde = n; } },

    /**
     * Chegou uma foto. f.n: a última mensagem que o servidor tinha recebido, e f.d, há quantos passos.
     * Daí sai a diferença entre a conta de passos dele e a daqui, que já embute o tempo de ida.
     */
    foto(f) {
      const sabia = foto && diferencas.length > 0, antes = sabia ? preve(foto) : mostrado, igual = foto && mesmoCaso(foto.v, f.v);
      while (enviadas.length > 1 && enviadas[1].n <= f.n) enviadas.shift();
      if (enviadas[0]?.n === f.n) diferencas = [...diferencas, f.k - f.d - enviadas[0].passo].slice(-REDE.fotos);
      foto = f;
      if (mao) confere(f);
      if (!igual) { erro = {}; mostrado = null; return; }
      if (!antes || !diferencas.length) return;
      const depois = preve(f);
      if (!sabia) erro = {}; // o que estava na tela já trazia o erro dentro
      for (const c of SUAVES) if (c in antes && c in depois) erro[c] = (erro[c] ?? 0) + antes[c] - depois[c];
      if (Math.hypot(erro.x, erro.z ?? 0) > REDE.salta) erro = {};
    },

    /** Troca, na visão misturada m, o que é da própria pessoa pelo que ela está fazendo agora. */
    aplica(m, teclas, dt) {
      if (foto && (m.rua ? foto.v.rua : anda(m) && anda(foto.v))) {
        const sabe = diferencas.length > 0, resta = sabe ? (1 - REDE.corrige) ** (dt / PASSO) : 1;
        cru = m.rua ? { k: m.tique, x: m.rua.x, z: m.rua.z, v: m.rua.v, giro: m.rua.dir, a: 0 } : { k: m.tique, x: m.eu.x, vx: m.eu.vx, vira: m.eu.vira, andou: 0, andando: false };
        const o = mostrado = sabe ? preve(foto) : { ...cru };
        for (const c in erro) { erro[c] *= resta; o[c] += erro[c]; }
        if (m.rua) dirige(m, o); else passeia(m, o, teclas);
      } else cru = mostrado = null;

      if (m.ferida) opera(m, teclas, dt);
      if (m.arma) aponta(m, teclas, dt); else puxou = [0, 0];
      if (m.jato) { const [x, y] = miraTremendo(teclas.mira, m.tique, m.eu.treme); m.jato = { ...m.jato, x, y, liga: teclas.esq && !teclas.segura }; }
      if (m.porta) m.porta = { ...m.porta, alca: teclas.esq, dedo: dedo(m, teclas, TREMOR.porta) };
      else if (m.caixa) m.caixa = { ...m.caixa, mao: teclas.mira[0] < TELA.largura / 2 ? -1 : 1, dedo: dedo(m, teclas, TREMOR.caixinha) };
      return m;
    },
  };
  ad.recomeca();
  return ad;
}

/** A batida que a pessoa acabou de dar, antes de o servidor responder. b: { tique, boa } */
export function mostraBatida(m, b) {
  const { massagem } = m;
  if (!massagem.ultima || massagem.ultima.tique < b.tique) m.massagem = { ...massagem, ultima: { tique: b.tique, boa: b.boa } };
  if (massagem.carga === 0) m.eu = { ...m.eu, pose: (m.tique - b.tique) * PASSO < CORACAO.empurra ? 'massagem2' : 'massagem1' };
}
