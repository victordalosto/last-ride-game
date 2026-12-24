// As pessoas dentro da van: andar, usar uma função, segurar junto, cansar a mão, cair, mancar, e o dinheiro.
import { PASSO, GENTE, LUGARES, TRANCO, DINHEIRO, VAN, RUA, RASTREADOR, TELA, ARMA } from './numeros.js';
import { limita, anda, desce, avisa, quem, dono, ajuda, maiorTranco } from './comum.js';
import { podeProcurar, procurou, largaCaixinha, pegaCaixinha, embaralha } from './rastreador.js';
import { atrasaViaturas } from './policia.js';
import { fechou } from './cirurgia.js';
import { dorDaPicada } from './eventos.js';

// Onde fica cada função, para onde a pessoa olha e de que lado fica quem segura junto. A caixinha fica onde estiver escondida
const POSTO = {
  volante: { x: LUGARES.volante, vira: 1, aoLado: -1 }, cirurgia: { x: LUGARES.ferida, vira: -1, aoLado: -1 },
  massagem: { x: LUGARES.ferida, vira: -1, aoLado: -1 }, porta: { x: LUGARES.porta, vira: 1, aoLado: 1 }, caixinha: { vira: 1, aoLado: 1 },
  arma: { x: LUGARES.arma, vira: -1 }, fogo: { vira: 1 },
};
const SO_UM = new Set(['arma', 'fogo']); // aqui ninguém segura junto
const MAO = { volante: 'volante', cirurgia: 'cirurgia', caixinha: 'caixinha', porta: 'caixinha', massagem: 'massagem' }; // a porta cansa a mesma mão da caixinha
export const DEMORA = { procura: RASTREADOR.procura, pega: DINHEIRO.pega, joga: DINHEIRO.joga };

const criaPessoa = ({ lugar, prof }) => ({
  lugar, prof, ligado: true, deixou: false, x: 0, vx: 0, vira: 1, andou: 0, func: null, manda: false, manual: false,
  cansaco: { volante: 0, cirurgia: 0, caixinha: 0, massagem: 0 },
  picada: 0, caido: 0, manca: 0, seguro: false, alca: false, andando: false, naMao: null, fazendo: null, nivel: 0, mira: [TELA.largura / 2, TELA.altura / 2],
});

/** Motorista ao volante, cirurgião na ferida, quem sobra em pé no meio. Com dois, sempre há um em cada. */
export function poeGente(p, gente) {
  p.gente = gente.map(criaPessoa);
  const livre = prof => p.gente.find(g => !g.func && g.prof === prof) ?? p.gente.find(g => !g.func);
  for (const [func, prof] of [['volante', p.gente.some(g => g.prof === 'moto') ? 'moto' : 'ati'], ['cirurgia', p.gente.some(g => g.prof === 'cir') ? 'cir' : 'ati']]) {
    const g = livre(prof);
    if (g) entra(p, g, func);
  }
  for (const g of p.gente) if (!g.func) g.x = (LUGARES.ferida + LUGARES.mala) / 2;
  ajustaM(p);
}

/** Com menos de três ligados, tudo aguenta o dobro. As frações gastas não mudam, então não há salto. */
export function ajustaM(p) {
  p.M = p.modo === 'treino' || p.gente.filter(g => g.ligado).length >= 3 ? 1 : p.dobro;
}

/** Quanto a mão desta função já cansou. Atirar e apagar fogo não cansam: 0. A picada da abelha faz tremer qualquer uma. */
export const cansacoDe = (g, func = g.func) => g.cansaco[MAO[func]] ?? 0;
export const treme = (g, func = g.func) => Math.max(limita((cansacoDe(g, func) - 1) / GENTE.cheio, 0, 1), dorDaPicada(g));

// ---------- usar e sair ----------

const FUNCAO = { ferida: 'cirurgia' }; // os outros lugares têm o nome da função
export const donoDo = (p, nome) => dono(p, FUNCAO[nome] ?? nome);

/** Tudo o que esta pessoa pode usar agora, perto ou longe: [{ nome, x, chama }]. chama: está precisando de gente. */
export function usaveis(p, g) {
  const r = p.rastreador, parado = p.coracao.estado !== 'bate', temFerida = parado || !fechou(p.ferida), daMala = DINHEIRO.total - p.dinheiro.jogado - DINHEIRO.maco * p.gente.filter(o => o.naMao === 'maco').length;
  return [
    r.chao !== null && { nome: 'caixinha', x: r.chao, chama: true },
    r.estado === 'preso' && !g.naMao && { nome: 'caixinha', x: r.x, chama: !dono(p, 'caixinha') },
    p.fogo && g.naMao === 'extintor' && { nome: 'fogo', x: p.fogo.x, chama: true },
    p.fogo && !p.gente.some(o => o.naMao === 'extintor') && { nome: 'extintor', x: LUGARES.extintor, chama: true },
    { nome: 'volante', x: LUGARES.volante, chama: !dono(p, 'volante') },
    temFerida && { nome: parado ? 'massagem' : 'ferida', x: LUGARES.ferida, chama: !dono(p, parado ? 'massagem' : 'cirurgia') },
    g.naMao === 'caixinha' && { nome: 'porta', x: LUGARES.porta, chama: true },
    g.naMao === 'maco' ? { nome: 'jogar', x: LUGARES.traseira, chama: false } : g.naMao !== 'caixinha' && !p.treino && { nome: 'arma', x: LUGARES.arma, chama: !dono(p, 'arma') && p.viaturas.some(c => c.d > 0 && c.d < ARMA.alcance) },
    !g.naMao && daMala > 0 && { nome: 'mala', x: LUGARES.mala, chama: false },
  ].filter(Boolean);
}

/** O que a tecla E faz aqui: { nome, x } ou null. */
export function frente(p, g) {
  if (g.func || g.caido > 0) return null;
  const longe = l => l.nome === 'fogo' && Math.abs(l.x - g.x) <= GENTE.alcance ? 0 : Math.abs(l.x - g.x); // com o extintor na mão, o fogo vem primeiro
  return usaveis(p, g).filter(l => longe(l) <= GENTE.alcance).sort((a, b) => longe(a) - longe(b))[0] ?? null;
}

function entra(p, g, func) {
  const chefe = dono(p, func), posto = POSTO[func], x = func === 'caixinha' ? p.rastreador.x : func === 'fogo' ? p.fogo.x : posto.x;
  if (chefe && SO_UM.has(func)) return;
  if (chefe && func === 'massagem') solta(p, chefe); // quem chega na massagem assume na hora, sem perder o fluxo
  else if (chefe && ajuda(p, func)) return;
  if (g.naMao === 'caixinha' && func !== 'porta') largaCaixinha(p, g);
  if (g.naMao === 'maco' || g.naMao === 'extintor' && func !== 'fogo') g.naMao = null; // volta para a mala, ou para a parede
  const junto = chefe && func !== 'massagem';
  Object.assign(g, { func, manda: !junto, manual: false, fazendo: null, vx: 0, vira: func === 'fogo' && p.fogo.onde === 'traseira' ? -1 : posto.vira, x: junto ? limita(x + posto.aoLado * GENTE.aoLado, ...GENTE.limites) : x });
  if (func === 'volante' && p.trava.resta > 0) { p.trava.resta = 0; avisa(p, { e: 'trava', agindo: false }); }
  if (func === 'porta') avisa(p, { e: 'porta', aberta: true });
}

/** Sai da função, sem mais nada. */
function solta(p, g) { Object.assign(g, { func: null, manda: false, manual: false }); }

export function sai(p, g) {
  const { func, manda } = g, outro = ajuda(p, func);
  if (!func) return;
  solta(p, g);
  if (!manda) return;
  if (outro) { outro.manda = true; outro.x = func === 'caixinha' ? p.rastreador.x : POSTO[func].x; return; }
  if (func === 'volante' && g.prof === 'moto' && p.trava.rearma <= 0) {
    const longe = i => Math.abs(RUA.faixas[i] - p.van.x), faixa = RUA.faixas.map((_, i) => i).sort((a, b) => longe(a) - longe(b))[0];
    p.trava = { resta: VAN.trava, rearma: VAN.travaRearma, faixa, curva: false };
    avisa(p, { e: 'trava', agindo: true });
  }
  if (func === 'caixinha' && p.rastreador.estado === 'preso') embaralha(p);
  if (func === 'porta') avisa(p, { e: 'porta', aberta: false });
}

export function usa(p, g) {
  if (g.func || g.caido > 0 || g.fazendo) return;
  const f = frente(p, g);
  if (!f) { if (g.naMao === 'caixinha') largaCaixinha(p, g); return; }
  if (f.nome === 'mala') g.fazendo = { o: 'pega', t: 0 };
  else if (f.nome === 'jogar') g.fazendo = { o: 'joga', t: 0 };
  else if (f.nome === 'extintor') { if (g.naMao === 'caixinha') largaCaixinha(p, g); g.naMao = 'extintor'; } // ela fica no chão, apitando, para alguém pegar depois
  else if (f.nome === 'caixinha' && p.rastreador.chao !== null) { g.naMao = null; pegaCaixinha(p, g); }
  else entra(p, g, f.nome === 'ferida' ? 'cirurgia' : f.nome);
}

export function procura(p, g, liga) {
  if (!liga) { if (g.fazendo?.o === 'procura') g.fazendo = null; return; }
  if (!g.func && !g.fazendo && g.caido <= 0 && podeProcurar(p, g)) g.fazendo = { o: 'procura', t: 0 };
}

/** O tablet serve para a caixinha: sem ela na van, não abre. */
export function manual(p, g) {
  if (p.rastreador.estado === 'foi' || g.naMao === 'caixinha' || g.caido > 0 || ['caixinha', 'porta', 'massagem', 'arma', 'fogo'].includes(g.func)) return;
  g.manual = !g.manual; g.fazendo = null;
}

/** O coração parou: quem estava com a pinça já está na massagem, e quem segurava a gaze fica livre. */
export function entraNaMassagem(p) {
  const opera = dono(p, 'cirurgia'), outro = ajuda(p, 'cirurgia');
  if (outro) solta(p, outro);
  if (opera) Object.assign(opera, { func: 'massagem', manual: false });
}
export function voltaParaFerida(p) {
  const g = dono(p, 'massagem');
  if (g) g.func = 'cirurgia';
}

// ---------- quem cai da conexão ----------

export function desliga(p, lugar) {
  const g = quem(p, lugar);
  if (!g?.ligado) return;
  const deixou = !!g.func && g.manda;
  sai(p, g);
  if (g.naMao === 'caixinha') largaCaixinha(p, g);
  Object.assign(g, { ligado: false, deixou, naMao: null, manual: false, fazendo: null, seguro: false, nivel: 0 });
  ajustaM(p);
}
/** Quem volta ainda está no lugar onde caiu: se ninguém pegou a função dele, retoma. */
export function religa(p, lugar) {
  const g = quem(p, lugar);
  if (!g || g.ligado) return;
  g.ligado = true; ajustaM(p);
  const f = g.deixou && frente(p, g);
  if (f && !dono(p, f.nome === 'ferida' ? 'cirurgia' : f.nome)) usa(p, g);
}

// ---------- um passo ----------

function cansa(p, g) {
  if (p.modo === 'treino' || p.missao.solo) return; // sozinho a mão não treme
  for (const mao of Object.keys(g.cansaco)) {
    const usa = g.func && MAO[g.func] === mao;
    if (usa && !g.manda) continue; // quem segura junto não cansa nem descansa
    const aguenta = (mao === 'massagem' ? GENTE.massagemTreme : GENTE.treme * (mao === 'cirurgia' && g.prof === 'cir' ? GENTE.cirurgiao : 1)) * p.M * p.folga;
    const cheio = 1 + GENTE.cheio, firma = mao === 'massagem' ? GENTE.massagemFirma : GENTE.firma;
    g.cansaco[mao] = limita(g.cansaco[mao] + (usa ? PASSO / aguenta : -PASSO * cheio / firma), 0, cheio);
  }
}

/** Acima de 0,3, quem não se segura cai ou erra o que está fazendo; a partir de 0,8, sai mancando. */
function sofre(p, g, e, tranco) {
  if (g.func === 'volante' || g.seguro || tranco <= TRANCO.cai) return; // quem dirige está de cinto
  if (tranco >= TRANCO.forte) g.manca = GENTE.mancaPor + GENTE.caido;
  if (g.func && g.func !== 'arma' && !(g.func === 'porta' && !e.esq)) return; // nas outras funções, o erro é da função
  sai(p, g);
  g.caido = GENTE.caido; g.manual = false; g.fazendo = null; g.vx = 0;
  avisa(p, { e: 'caiu', lugar: g.lugar, x: g.x });
}

function passoFazendo(p, g) {
  g.fazendo.t += PASSO;
  if (g.fazendo.t < DEMORA[g.fazendo.o]) return;
  const { o } = g.fazendo;
  g.fazendo = null;
  if (o === 'procura') { if (procurou(p, g)) entra(p, g, 'caixinha'); }
  else if (o === 'pega') { g.naMao = 'maco'; avisa(p, { e: 'maco', lugar: g.lugar, x: g.x }); }
  else { g.naMao = null; p.dinheiro.jogado += DINHEIRO.maco; atrasaViaturas(p); avisa(p, { e: 'notas', x: g.x }); }
}

/** Um passo de quem anda pela van: arranca e para com o corpo. Roda também no navegador de quem anda. Devolve se a pessoa quer andar. */
export function caminha(g, e) {
  const vai = g.seguro || (g.fazendo && g.fazendo.o !== 'procura') ? 0 : e.anda ?? 0;
  g.vx = anda(g.vx, vai * (g.manca > 0 ? GENTE.manca : GENTE.anda), GENTE.anda * PASSO / GENTE.arranca);
  const x = limita(g.x + g.vx * PASSO, ...GENTE.limites);
  g.andou += Math.abs(x - g.x); if (x === g.x) g.vx = 0; g.x = x;
  if (vai) g.vira = vai;
  return !!vai;
}

export function passoGente(p, maos) {
  const tranco = maiorTranco(p);
  for (const g of p.gente) {
    const e = maos(g);
    g.caido = desce(g.caido, PASSO); g.manca = desce(g.manca, PASSO);
    g.seguro = !!e.segura && g.func !== 'volante' && g.caido <= 0;
    g.nivel = e.nivel ?? 0;
    cansa(p, g);
    sofre(p, g, e, tranco);
    g.andando = false; g.mira = e.mira; g.alca = !!e.esq;
    if (g.func || g.caido > 0) { g.vx = 0; continue; }
    if (caminha(g, e)) { g.andando = true; g.manual = false; g.fazendo = null; }
    if (g.fazendo) passoFazendo(p, g);
  }
}
