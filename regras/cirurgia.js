// A ferida, em três partes, uma ferramenta em cada: o bisturi que segue a linha, a pinça que tira a bala, a agulha que fecha. E a gaze.
import { PASSO, BALA, PINCA, LAMINA, COSTURA, SANGUE, TRANCO, REDE } from './numeros.js';
import { criaBala, passoBala, chuta, criaPinca, passoPinca, quantoPuxa, telaParaFerida, tremorPinca, noAnel, naVista } from './bala.js';
import { criaLinha, comprimento, pontoEm, aoLado } from './corte.js';
import { limita, desce, anda } from './comum.js';

const novaBala = lado => ({ ...criaBala(lado), presa: false, sobe: 0, fora: false });

/** lado: −1 ou 1, em que canto a bala está. r: sorteio, para a linha do corte. */
export function criaFerida(lado = 1, r = () => 0) {
  const linha = criaLinha(r);
  return {
    parte: 'corte', qual: 1, abre: 0, lado, outra: false, tiradas: 0, // outra: há mais uma bala, que ainda não apareceu
    corte: { linha, longa: comprimento(linha), feito: 0, cortando: false, desvio: 0, riscos: [], lado: 0, pode: 0 }, // lado: quanto a mira levou a lâmina para cima ou para baixo da linha. pode: até onde já dava para ter cortado
    pontos: null, dados: [], // dados: que pontos já foram, na ordem
    bala: novaBala(lado),
    // tu, tw: o tremor deste instante. trava: não usa a ferramenta de novo logo depois
    pinca: { ...criaPinca(), tu: 0, tw: 0, fechada: false, dentro: false, levantada: true, fora: 0, trava: 0 },
    mao: 'gaze', gaze: 0, sangue: SANGUE.inicio, perdido: 0, dor: 0, calmo: 0,
    rastro: [], // os últimos instantes, para a rede: [tique, u, w, vu, vw] da bala, [Fu, Fw, tranco] da van
    viu: 0,     // até que tique quem opera já viu a van
  };
}
export const fechou = f => f.parte === 'pronta';
/** Quantas balas saíram, de quantas se sabe que há. */
export const balas = f => [f.tiradas, f.outra || f.qual > 1 ? 2 : 1];

const semPontos = () => COSTURA.marcas.map(u => ({ u, w: COSTURA.w, feito: 0 }));
/** Nas missões em que a cirurgia já passou. */
export function costurada(f) { Object.assign(f, { parte: 'pronta', abre: 1, tiradas: 1, sangue: SANGUE.minimo, mao: 'longe', pontos: semPontos().map(q => ({ ...q, feito: 1 })) }); f.corte.feito = 1; f.bala.fora = true; }

const HISTORICO = Math.round(REDE.historico / PASSO);
const ponta = p => [p.u + p.tu, p.w + p.tw];

/** A bala que estava presa cai de volta, com um empurrãozinho da van. */
function solta(f, F) {
  const b = f.bala;
  b.presa = false; b.sobe = 0; b.vu = F[0]; b.vw = F[1];
  f.pinca.fechada = false;
}

/** por: 'puxou' (a van arrastou a mão), 'encostou' (foi a mão mesmo), 'tranco', 'riscou' (a mão tirou a lâmina da linha), 'arrastou' (foi a van que tirou) ou 'furou' (a agulha). */
function espeta(f, c, avisa, por, fora = PINCA.fora) {
  if (f.bala.presa) solta(f, c.F);
  f.pinca.fechada = false; f.pinca.fora = fora; f.dor = SANGUE.dor;
  f.sangue = Math.min(1, f.sangue + SANGUE.espetada);
  f.perdido += SANGUE.perde.espetada / c.M / (c.folga ?? 1);
  avisa({ e: 'espetada', por });
}

/** O que a pessoa diz, se estiver perto do que as regras calcularam aqui; senão, o daqui. */
const confia = (dela, daqui, ate) => Array.isArray(dela) && dela.length === 2 && dela.every(Number.isFinite) && Math.hypot(dela[0] - daqui[0], dela[1] - daqui[1]) <= ate ? dela : daqui;

// ---------- o clique, em cada parte. p: onde a ponta está ----------

const vazio = (f, avisa) => { f.pinca.trava = PINCA.vazio; f.pinca.fechada = true; avisa({ e: 'vazio' }); return false; };
const naMarca = (f, [u, w], sobra = 0) => { const [mu, mw] = pontoEm(f.corte.linha, f.corte.feito); return naVista(u - mu, w - mw) <= LAMINA.encosta + sobra; };

const CLICA = {
  /** A lâmina entra quando encosta na marca com o botão apertado, em mexeCorte. Aqui, só avisa que não é ali. */
  corte: (f, d, onde, tique, avisa) => f.corte.feito < 1 && !f.corte.cortando && !naMarca(f, onde, d.p ? REDE.confiaCorte : 0) && vazio(f, avisa),

  /** Só pega com a bala dentro do anel. */
  bala(f, d, [pu, pw], tique, avisa) {
    const p = f.pinca, b = f.bala;
    if (b.fora || b.presa) return false;
    const [pvu, pvw] = confia(d.v, [p.vu, p.vw], REDE.confiaVel), antes = Number.isFinite(d.k) ? f.rastro.find(r => r[0] >= d.k) : null;
    const [, u, w, vu, vw] = antes ?? [tique, b.u, b.w, b.vu, b.vw], longe = naVista(pu - u, pw - w);
    if (!noAnel([u, w]) || longe >= PINCA.pega || Math.hypot(pvu - vu, pvw - vw) >= PINCA.velPega) return vazio(f, avisa);
    Object.assign(b, { presa: true, sobe: 0, vu: 0, vw: 0 }); p.fechada = true;
    avisa({ e: 'pegou' });
    return true;
  },

  /** A agulha entra na marca mais perto. Fora dela, fura a pele. */
  costura(f, d, [u, w], tique, avisa, c) {
    if (f.pontos.some(q => q.feito > 0 && q.feito < 1) || f.pontos.every(q => q.feito > 0)) return false;
    const longe = f.pontos.map(q => q.feito > 0 ? Infinity : naVista(u - q.u, w - q.w)), i = longe.indexOf(Math.min(...longe));
    if (longe[i] <= COSTURA.acerta) { f.pontos[i].feito = PASSO; f.pinca.fechada = true; return true; }
    if (Math.hypot(u, w) > BALA.cavidade) return vazio(f, avisa);
    espeta(f, c ?? { F: [0, 0], M: 1 }, avisa, 'furou', COSTURA.fora);
    return false;
  },
};

/**
 * A mão direita usou a ferramenta. d: o que a pessoa estava vendo, porque a rede atrasa. p e v: a ponta e a velocidade dela. k: o tique.
 * Devolve se deu certo.
 */
export function fecha(f, d, tique, avisa, c) {
  const p = f.pinca;
  if (p.fora > 0 || p.trava > 0 || p.levantada) return false;
  if (f.mao === 'aperta' && !fechou(f)) return vazio(f, avisa); // embaixo do chumaço não se vê nem se pega
  return CLICA[f.parte]?.(f, d, confia(d.p, ponta(p), REDE.confia), tique, avisa, c) ?? false;
}

// ---------- a mão direita, em cada parte ----------

function risca(f, c, avisa, por) {
  const k = f.corte, de = pontoEm(k.linha, k.feito), para = ponta(f.pinca), d = [para[0] - de[0], para[1] - de[1]], n = Math.hypot(...d) || 1, comp = Math.max(LAMINA.risco, n), casas = x => Math.round(x * 100) / 100;
  k.riscos.push([...de, d[0] / n * comp, d[1] / n * comp].map(casas)); if (k.riscos.length > LAMINA.riscos) k.riscos.shift();
  k.cortando = false; k.desvio = 0;
  espeta(f, c, avisa, por, LAMINA.fora);
}

function mexeCorte(f, c, { e, mira, usa }, avisa) {
  const k = f.corte, p = f.pinca;
  if (k.feito >= 1 && !k.cortando) { // a pele se abre, e a bala aparece
    f.abre = Math.min(1, f.abre + PASSO / LAMINA.abre); p.fechada = false;
    if (f.abre >= 1) f.parte = 'bala';
    return;
  }
  if (!k.cortando) {
    if (!e?.dirMao) p.fechada = false;
    if (usa && p.trava <= 0 && (e.faz ?? true) && naMarca(f, ponta(p), e.faz ? REDE.confia : 0)) Object.assign(k, { cortando: true, lado: 0, desvio: 0, pode: k.feito + REDE.confiaCorte }); // a lâmina encaixa na marca
    if (!k.cortando) return;
    p.pu = p.pw = 0;
  }
  const passo = LAMINA.v * PASSO / k.longa; k.pode += passo;
  if (Number.isFinite(e?.feito) && e.feito > k.feito && e.feito <= k.pode) k.feito = e.feito; // na tela dele a lâmina já está adiante
  if (k.feito >= LAMINA.chega) { Object.assign(k, { feito: 1, cortando: false, desvio: 0 }); return avisa({ e: 'abriu' }); }
  if (!usa || e.faz === false) { k.cortando = false; k.desvio = 0; p.fechada = false; p.pu = p.pw = 0; return; } // tirou a lâmina: não fere
  p.fechada = true;
  if (c.tranco > TRANCO.cai) return risca(f, c, avisa, 'tranco');
  // para a frente, a lâmina vai pela linha no passo dela, até onde a mira estiver. Para cima e para baixo, vai com a mira. E a van arrasta a mão:
  // para trás ela só volta por onde já abriu, para a frente ela pula
  const cede = Math.min(1, PASSO / LAMINA.cede), { em, fora } = aoLado(k.linha, mira);
  p.pu += (LAMINA.puxa * c.F[0] - p.pu) * cede; p.pw += (LAMINA.puxa * c.F[1] - p.pw) * cede;
  if (p.pu > -LAMINA.risca[0] / 4) k.feito = Math.max(k.feito, Math.min(em, k.feito + passo));
  k.lado = anda(k.lado, fora, LAMINA.lado * PASSO);
  const [u, w] = pontoEm(k.linha, aoLado(k.linha, [pontoEm(k.linha, k.feito)[0] + p.pu, 0]).em), daVan = [Math.max(0, p.pu) / LAMINA.risca[0], Math.abs(p.pw) / LAMINA.risca[1]];
  p.u = u; p.w = w + k.lado + p.pw; p.vu = p.vw = 0;
  k.desvio = Math.max(daVan[0], Math.abs(k.lado + p.pw + p.tw) / LAMINA.risca[1]);
  if (e.doi === undefined ? k.desvio >= 1 : e.doi || k.desvio >= LAMINA.duvida) risca(f, c, avisa, Math.max(...daVan) > 0.5 ? 'arrastou' : 'riscou');
}

const naBorda = ([u, w]) => Math.hypot(u, w) > PINCA.borda;

function mexeBala(f, c, { e, mira }, avisa) {
  const { bala: b, pinca: p } = f, [u, w] = ponta(p);
  if (!e?.dirMao || p.levantada) p.fechada = false;
  if (!b.presa) return; // de mãos vazias, um tranco não fere ninguém
  if (b.sobe < PINCA.salva) {
    const larga = !e || c.opera.manual || !e.dirMao ? 'mao' : e.segura ? 'segurou' : null;
    if (!e?.segura && c.tranco > TRANCO.cai) return espeta(f, c, avisa, 'tranco');
    if (larga) { solta(f, c.F); return avisa({ e: 'escapou', por: larga }); }
    const encostou = e.doi === undefined ? naBorda([u, w]) : e.doi || Math.hypot(u, w) > PINCA.borda + REDE.confia;
    if (encostou) return espeta(f, c, avisa, Math.hypot(...c.F) > BALA.atrito && !naBorda(mira) ? 'puxou' : 'encostou'); // com a mão no meio, foi a van
  }
  const antes = b.sobe, sobe = antes >= PINCA.salva || f.mao !== 'aperta' && (e.faz === undefined ? noAnel([u, w]) : e.faz && noAnel([u, w], REDE.confia));
  if (sobe) b.sobe = Math.min(1, b.sobe + PASSO / (PINCA.sobe * (f.qual > 1 ? PINCA.funda : 1)));
  b.u = limita(u, -1, 1); b.w = limita(w, -1, 1);
  if (antes < PINCA.salva && b.sobe >= PINCA.salva) avisa({ e: 'salva' });
  if (b.sobe < 1) return;
  Object.assign(b, { presa: false, fora: true }); Object.assign(p, { fechada: false, trava: PINCA.leva });
  f.tiradas++; f.calmo = SANGUE.calmo;
  avisa({ e: 'tlim', qual: f.qual });
  if (f.outra) aSegunda(f); else { f.parte = 'costura'; f.pontos = semPontos(); f.dados = []; }
}

function mexeCostura(f, c, { e }, avisa) {
  const p = f.pinca;
  if (c.tranco > COSTURA.estoura && e && !p.levantada) { // sem se segurar, a mão puxa a linha
    for (const q of f.pontos) if (q.feito < 1) q.feito = 0;
    const ultimo = f.dados.pop();
    if (ultimo !== undefined) { f.pontos[ultimo].feito = 0; f.sangue = Math.min(1, f.sangue + COSTURA.sangra); avisa({ e: 'estourou', n: f.dados.length }); }
  }
  const i = f.pontos.findIndex(q => q.feito > 0 && q.feito < 1), q = f.pontos[i];
  if (!q) { if (!e?.dirMao) p.fechada = false; return; }
  p.fechada = true; Object.assign(p, { u: q.u, w: q.w, vu: 0, vw: 0 }); // a agulha está na pele: a mão fica ali
  q.feito = Math.min(1, q.feito + PASSO / COSTURA.passa);
  if (q.feito < 1) return;
  f.dados.push(i); p.fechada = false;
  avisa({ e: 'ponto', n: f.dados.length });
  if (f.dados.length === f.pontos.length) { f.parte = 'pronta'; avisa({ e: 'curativo' }); }
}

const MEXE = { corte: mexeCorte, bala: mexeBala, costura: mexeCostura };

// ---------- a segunda bala ----------

function aSegunda(f) { Object.assign(f, { outra: false, qual: 2, parte: 'bala', abre: 1, pontos: null, dados: [], bala: novaBala(-f.lado) }); }

/** A massagem estoura os pontos, e aparece outra bala, mais funda. Se a primeira ainda está lá, a outra só aparece quando ela sair. */
export function reabre(f, avisa) {
  if (f.qual > 1) return;
  f.outra = true;
  if (f.parte !== 'costura' && f.parte !== 'pronta') return;
  if (f.dados.length || f.parte === 'pronta') avisa({ e: 'estourou', n: 0 });
  aSegunda(f);
  f.gaze = SANGUE.reabre;
}

// ---------- um passo ----------

/**
 * A van como está na tela de quem opera. Pela rede ela chega atrasada, e a mão só pode responder ao que já viu: é aquela força que
 * arrasta a ponta, e o tranco conta quando aparece lá. visto: o tique que a tela mostrava. Sem rede, é o de agora.
 */
function naTela(f, visto = Infinity) {
  const [tique, , , , , Fu, Fw] = f.rastro.findLast(r => r[0] <= visto) ?? f.rastro[0], tranco = Math.max(0, ...f.rastro.filter(r => r[0] > f.viu && r[0] <= tique).map(r => r[7]));
  f.viu = Math.max(f.viu, tique);
  return { tique: Math.min(visto, f.rastro.at(-1)[0]), F: [Fu, Fw], tranco };
}

/**
 * A mão direita. c: { tique, F, tranco } como na tela de quem opera, mais opera, ajuda, treme e M. Roda também no navegador dele, e por
 * isso tudo acontece ali na hora. Quem diz que machucou (`doi`) e que a ferramenta está em uso (`faz`) é a tela dele; o servidor só
 * desconfia se a ponta estiver longe.
 */
export function passoMao(f, c, avisa) {
  const p = f.pinca, e = c.opera?.entrada, mira = e && telaParaFerida(e.mira);
  p.fora = desce(p.fora, PASSO); p.trava = desce(p.trava, PASSO);
  p.levantada = !e || !!c.opera.manual || !!e.segura;
  if (mira && !f.corte.cortando) passoPinca(p, mira, c.F, quantoPuxa(f.parte, f.bala.presa, !!c.ajuda));
  [p.tu, p.tw] = tremorPinca(c.tique, c.treme);
  p.dentro = !p.levantada && p.fora <= 0 && Math.hypot(...ponta(p)) < 1;
  if (MEXE[f.parte]) MEXE[f.parte](f, c, { e, mira, usa: !!e?.dirMao && !p.levantada && p.fora <= 0 && f.mao !== 'aperta' }, avisa); else p.fechada = false;
}

/** Quem está com a gaze: a segunda pessoa, se houver; senão a mão esquerda de quem opera. Quem sai deixa o chumaço apertado ali. */
export function maoEsquerda(f, { opera, ajuda }) {
  const aperta = e => e.esq && !e.segura;
  if (fechou(f)) return 'longe';
  if (ajuda) return aperta(ajuda.entrada) ? 'aperta' : 'longe';
  if (!opera) return 'gaze';
  const e = opera.entrada;
  if (opera.manual) return (e.esq || e.dirMao) && !e.segura ? 'aperta' : 'gaze';
  return aperta(e) ? 'aperta' : 'longe';
}

function passoSangue(f, c) {
  const S = SANGUE, antes = f.sangue;
  if (fechou(f)) { f.sangue = Math.max(S.minimo, f.sangue - PASSO / S.limpa); f.gaze = desce(f.gaze, PASSO / S.gazeNova); return; }
  if (f.mao === 'aperta') { // o chumaço chupa o sangue, e vai ficando vermelho
    f.sangue = Math.max(S.minimo, f.sangue - PASSO / S.limpa);
    f.gaze = Math.min(1, f.gaze + (antes - f.sangue) * S.encharca);
  } else {
    const cheia = f.gaze >= 1, largada = f.mao === 'gaze';
    if (largada) f.gaze = Math.min(1, f.gaze + PASSO * (f.qual > 1 ? S.fundaMais : 1) / (S.gaze * c.M * c.folga)); else f.gaze = desce(f.gaze, PASSO / S.gazeNova);
    f.sangue = Math.min(1, f.sangue + (largada && !cheia ? S.sujaGaze : S.sobe * (1 - f.dados.length * COSTURA.segura)) / c.folga * PASSO);
  }
  f.perdido += (f.sangue > S.alto ? S.perde.alto : S.perde.baixo) / c.M / c.folga * PASSO;
  if (c.treino) f.perdido = Math.min(f.perdido, S.perdeTreino);
}

/**
 * Um passo da ferida. F: força da van · trancos: os deste passo · opera: { entrada, manual } de quem comanda, ou null.
 * Pela rede, a entrada traz também `visto`, o tique que a tela mostrava, `doi`, se ali a ponta machucou, `faz`, se ali a ferramenta
 * estava cortando ou puxando, e `feito`, até onde a pele já abriu · ajuda: { entrada } da segunda pessoa, ou null · treme: 0..1 da mão de quem opera
 */
export function passoFerida(f, { trancos = [], opera = null, ajuda = null, treme = 0, M = 1, folga = 1, treino = false, ...resto }, avisa) {
  const c = { trancos, opera, ajuda, treme, M, folga, treino, ...resto }, b = f.bala;
  f.dor = desce(f.dor, PASSO); f.calmo = desce(f.calmo, PASSO);
  if (f.parte === 'bala' && !b.presa && !b.fora) { for (const t of trancos) chuta(b, t.tipo, t.forca, t.lado, c.r); passoBala(b, c.F); }
  f.rastro.push([c.tique, b.u, b.w, b.vu, b.vw, ...c.F, Math.max(0, ...trancos.map(t => t.forca))]);
  if (f.rastro.length > HISTORICO) f.rastro.shift();
  f.mao = maoEsquerda(f, c);
  passoMao(f, { ...c, ...naTela(f, opera?.entrada.visto) }, avisa);
  passoSangue(f, c);
}
