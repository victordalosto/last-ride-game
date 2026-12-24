// A caixinha: achar pelo bipe, soltar com o manual do outro, grudar num caminhão. E o caminhão.
import { PASSO, RASTREADOR, ESCONDERIJOS, GENTE, DESENHOS, TABLET, CAMINHAO, TELA_CAIXA, TELA_PORTA, TREMOR, TRANCO, VAN, RUA, REDE } from './numeros.js';
import { limita, anda, desce, avisa, daTranco, dono, ajuda, maiorTranco } from './comum.js';
import { dado, embaralha as mexe, escolhe } from './sorteio.js';
import { forca } from './van.js';
import { bate } from './estrada.js';
import { chamaViatura, vaoEmbora } from './policia.js';
import { sai, treme } from './gente.js';

/** estado: escondido, preso (achado, na trava), solto (na mão ou no chão) ou foi. */
export function criaRastreador(p, primeira) {
  const onde = primeira ? 'maca' : escolhe(() => dado(p), Object.keys(ESCONDERIJOS));
  p.rastreador = {
    onde, x: ESCONDERIJOS[onde], estado: 'escondido', vistos: [], chao: null, cada: RASTREADOR.bipe, falta: 0, toque: 0, erro: 0, erros: 0, vira: 0, olha: 0,
    braco: 0, volta: 0, lataria: false, arranca: 0, proximo: 0, ids: 0,
  };
  sorteiaBotoes(p);
}

/** Quatro desenhos de duas famílias só, para todos terem um parecido, e um número para cada um dos oito. Ao trocar, entra uma família nova. */
function sorteiaBotoes(p) {
  const r = () => dado(p), antes = p.rastreador.familias, fora = antes && Object.keys(DESENHOS).find(f => !antes.includes(f));
  const familias = mexe(r, Object.keys(DESENHOS)).sort((a, b) => (b === fora) - (a === fora)).slice(0, RASTREADOR.familias);
  const des = mexe(r, familias.flatMap(f => DESENHOS[f])).slice(0, RASTREADOR.botoes), n = mexe(r, TABLET.map((_, i) => i + 1));
  Object.assign(p.rastreador, { familias, botoes: des.map(d => ({ des: d, certo: false, fundo: 0 })), manual: TABLET.map((d, i) => ({ des: d, n: n[i] })), dentes: 0, erros: 0 });
}

const quemLeva = p => p.gente.find(g => g.naMao === 'caixinha');
export const bipando = p => p.etapa === 'bipe' && p.rastreador.estado !== 'foi';
export const ondeEsta = p => p.rastreador.estado === 'solto' ? quemLeva(p)?.x ?? p.rastreador.chao : p.rastreador.x;

/** Como o bipe chega no ponto x da van. */
export function bipeEm(p, x) {
  const R = RASTREADOR, vol = Math.max(R.piso, 1 - Math.abs(ondeEsta(p) - x) / R.alcance) ** R.expoente, chiado = p.luz.sirene;
  return { vol: chiado ? vol * R.sirene : vol, corte: R.cortes[0] + (R.cortes[1] - R.cortes[0]) * vol, arcos: chiado ? 0 : Math.round(vol * R.arcos), chiado, cada: p.rastreador.cada, toque: p.rastreador.toque };
}

// ---------- achar ----------

export function podeProcurar(p, g) {
  if (!bipando(p) || p.rastreador.estado !== 'escondido' || g.func || g.naMao || g.caido > 0) return null;
  const longe = k => Math.abs(ESCONDERIJOS[k] - g.x);
  return Object.keys(ESCONDERIJOS).filter(k => longe(k) <= GENTE.alcance).sort((a, b) => longe(a) - longe(b))[0] ?? null;
}
export function procurou(p, g) {
  const aqui = podeProcurar(p, g), achou = aqui === p.rastreador.onde;
  if (achou) p.rastreador.estado = 'preso'; else if (aqui && !p.rastreador.vistos.includes(aqui)) p.rastreador.vistos.push(aqui);
  avisa(p, { e: achou ? 'achou' : 'nada', lugar: g.lugar, x: g.x });
  return achou;
}

// ---------- soltar ----------

/** Troca tudo: desenhos, números e ordem. porErro: foram dois erros; senão, alguém largou no meio. */
export function embaralha(p, porErro = false) {
  sorteiaBotoes(p); p.rastreador.vira = RASTREADOR.vira;
  avisa(p, { e: 'embaralhou', x: p.rastreador.x, porErro });
}
export function largaCaixinha(p, g) { g.naMao = null; p.rastreador.chao = g.x; }
export function pegaCaixinha(p, g) { g.naMao = 'caixinha'; p.rastreador.chao = null; }

/** Quanto o dedo erra o alvo com a mão tremendo, em pixels. */
export function tremorDedo(tique, treme, max) {
  const [a, b] = TREMOR.dedoRitmos, t = 2 * Math.PI * tique * PASSO, r = treme * max * Math.abs(Math.sin(a * t));
  return [r * Math.cos(b * t), r * Math.sin(b * t)];
}
export const balanco = p => forca(p.van).map((f, i) => limita(f, -1, 1) * TELA_CAIXA.balanco / (i + 1));

function apertaBotao(p, g, i) {
  const r = p.rastreador, b = r.botoes[i], n = d => r.manual.find(m => m.des === d).n;
  if (r.vira > 0) return;
  avisa(p, { e: 'botao', i }, 'caixinha');
  if (b.certo) return;
  const proximo = r.botoes.filter(k => !k.certo).sort((k, l) => n(k.des) - n(l.des))[0];
  if (b === proximo) {
    b.certo = true; r.dentes++;
    avisa(p, { e: 'clac', n: r.dentes, x: r.x });
    if (r.dentes === r.botoes.length) soltou(p, g);
    return;
  }
  avisa(p, { e: 'erro', x: r.x, n: ++r.erros });
  r.erro = RASTREADOR.erroPor; r.cada = Math.max(RASTREADOR.minimo, r.cada - RASTREADOR.acelera);
  chamaViatura(p, RASTREADOR.erroTraz * p.M);
  if (r.erros >= RASTREADOR.erros) embaralha(p, true);
}

function soltou(p, g) {
  p.rastreador.estado = 'solto';
  const outro = ajuda(p, 'caixinha');
  if (outro) sai(p, outro);
  sai(p, g);
  pegaCaixinha(p, g);
  avisa(p, { e: 'solta', lugar: g.lugar, x: g.x });
  saiCaminhao(p);
}

/** Clique num ponto da tela. A mão tremendo, como estava no tique d.k, e a caixinha balançando contam. */
export function aperta(p, g, d) {
  if (g.func !== 'caixinha' || !g.manda || g.seguro || !Array.isArray(d.p) || d.p.length !== 2 || !d.p.every(Number.isFinite)) return;
  const k = Number.isFinite(d.k) ? limita(d.k, p.tique - REDE.historico / PASSO, p.tique) : p.tique;
  const t = tremorDedo(k, treme(g), TREMOR.caixinha), b = balanco(p), [x, y] = d.p.map((v, i) => v + t[i] - b[i]);
  const i = TELA_CAIXA.botoes.findIndex(([bx, by]) => Math.abs(x - bx) <= TELA_CAIXA.meio && Math.abs(y - by) <= TELA_CAIXA.meio);
  if (i >= 0) apertaBotao(p, g, i);
}

/** Um tranco sem espaço: a mão pula para o botão ao lado ou para o de cima, ou de baixo, e aperta. */
function escorrega(p, g) {
  const longe = ([x, y]) => Math.hypot(x - g.mira[0], y - g.mira[1]), B = TELA_CAIXA.botoes, perto = B.indexOf([...B].sort((a, b) => longe(a) - longe(b))[0]);
  const i = perto ^ (dado(p) < 0.5 ? 1 : 2);
  avisa(p, { e: 'escorregou', i }, 'caixinha');
  apertaBotao(p, g, i);
}

// ---------- o caminhão ----------

/** Um caminhão no acostamento, d metros à frente. */
export function saiCaminhao(p, d = CAMINHAO.parado) {
  p.caminhao = { id: ++p.rastreador.ids, z: p.van.z + d, x: CAMINHAO.acostamento, v: 0, t: 0, vira: 0, grudado: false };
}

/** Do vão da porta até o caminhão. folga: entre as laterais. alinha: > 0 se a chapa está adiante. */
export function distancias(p) {
  const { caminhao: c, van } = p;
  return { folga: c.x - CAMINHAO.meiaL - van.x - VAN.largura / 2, alinha: c.z + CAMINHAO.chapaZ - van.z };
}
/** O braço alcança a chapa: perto, e com ela no vão da porta. */
export const alcanca = d => d.folga <= CAMINHAO.folga && Math.abs(d.alinha) <= CAMINHAO.alinha;
/** Onde algo do lado da van aparece para quem está na porta: [x, tamanho]. O tamanho vale 1 na folga de `folgaRef`. */
export function noVao({ folga, alinha }) {
  const T = TELA_PORTA, k = (T.olho + T.folgaRef) / (T.olho + Math.max(0, folga));
  return [T.centro[0] - alinha * T.porMetro * k, k];
}
/** Onde a chapa aparece: [x, y, meia largura, meia altura], em pixels. */
export function chapaNaTela(d) {
  const T = TELA_PORTA, [x, k] = noVao(d);
  return [x, T.centro[1] + T.desce * k, T.meia[0] * k, T.meia[1] * k];
}

function encosta(p) {
  const { caminhao: c, van, rua } = p, C = CAMINHAO, lx = C.meiaL + VAN.largura / 2, lz = C.meioC + VAN.comprimento / 2, dx = c.x - van.x, dz = c.z - van.z, folga = Math.abs(dx) - lx;
  if (Math.abs(dz) >= lz || folga >= C.bate) return;
  if (dz > 0 && folga < 0 && lz - dz < -folga) { bate(p, 1); c.z = van.z + lz; van.v = Math.min(van.v, c.v); return; } // por trás
  van.x = c.x - (Math.sign(dx) || 1) * (lx + (rua.protegida > 0 ? C.bate : C.bate + C.empurra)); van.dir = 0;
  if (rua.protegida > 0) return;
  rua.protegida = TRANCO.invulneravel;
  daTranco(p, 'caminhao', TRANCO.caminhao, Math.sign(dx) || 1);
}

export function passoCaminhao(p) {
  const r = p.rastreador, C = CAMINHAO, c = p.caminhao;
  if (!c) {
    if (r.estado !== 'solto' || p.rua.beco) return;
    r.proximo -= PASSO;
    if (r.proximo <= 0) { r.proximo = C.entre; saiCaminhao(p, C.outro); }
    return;
  }
  c.t += PASSO;
  if (!c.vira && (c.t >= C.fica || p.van.z - c.z > C.desiste || (c.grudado && c.t >= C.acelera))) { c.vira = PASSO; r.proximo = C.entre; }
  if (c.vira) { c.vira += PASSO; c.x += C.viraX / C.vira * PASSO; if (c.vira >= C.vira) { p.caminhao = null; return; } }
  else c.x = anda(c.x, RUA.faixas.at(-1), C.acostamento / C.acelera * PASSO);
  c.v = anda(c.v, C.v + (c.grudado ? C.foge : 0), (c.grudado ? C.arranca : C.v / C.acelera) * PASSO);
  c.z += c.v * PASSO;
  encosta(p);
}

// ---------- grudar ----------

function passoPorta(p, g, e) {
  const r = p.rastreador, R = RASTREADOR;
  r.volta = desce(r.volta, PASSO);
  if (r.lataria) {
    r.arranca = e.dirMao && !g.seguro ? r.arranca + PASSO / R.ima : 0;
    if (r.arranca >= 1) { r.lataria = false; r.arranca = 0; r.volta = CAMINHAO.volta; avisa(p, { e: 'arrancou', x: g.x }); }
    return;
  }
  if (!e.dirMao || g.seguro || r.volta > 0) { r.braco = desce(r.braco, PASSO / CAMINHAO.estica); return; }
  r.braco += PASSO / CAMINHAO.estica;
  if (r.braco < 1) return;
  r.braco = 0; r.volta = CAMINHAO.volta;
  const d = p.caminhao && !p.caminhao.vira ? distancias(p) : null;
  if (!d || !alcanca(d)) return avisa(p, { e: 'curto' }, 'porta');
  const t = tremorDedo(p.tique, treme(g), TREMOR.porta), [x, y, mx, my] = chapaNaTela(d);
  if (Math.abs(e.mira[0] + t[0] - x) > mx || Math.abs(e.mira[1] + t[1] - y) > my) { r.lataria = true; return avisa(p, { e: 'lataria', x: g.x }); }
  r.estado = 'foi'; g.naMao = null; r.olha = R.olha; // fica na porta, para ver as viaturas irem atrás do caminhão
  Object.assign(p.caminhao, { grudado: true, t: 0 });
  avisa(p, { e: 'grudou', x: g.x });
  for (const o of p.gente) o.manual = false; // quem estava lendo volta a ver a cena
  vaoEmbora(p);
}

export function passoRastreador(p, maos) {
  const r = p.rastreador, naCaixinha = dono(p, 'caixinha'), naPorta = dono(p, 'porta');
  r.erro = desce(r.erro, PASSO); r.vira = desce(r.vira, PASSO); r.olha = desce(r.olha, PASSO);
  if (naPorta && r.estado === 'foi' && r.olha <= 0) sai(p, naPorta);
  for (const b of r.botoes) b.fundo = anda(b.fundo, b.certo ? 1 : 0, PASSO / RASTREADOR.afunda);
  if (!bipando(p)) return;
  r.falta -= PASSO;
  if (r.falta <= 0) { r.falta += r.cada; r.toque = p.tique; }
  if (naCaixinha && !naCaixinha.seguro && maiorTranco(p) > RASTREADOR.escorrega) escorrega(p, naCaixinha);
  if (naPorta?.naMao === 'caixinha') passoPorta(p, naPorta, maos(naPorta));
}
