// Os três acasos da fuga: a abelha que pousa na mão de alguém, o que passa fazendo barulho na rua, e o rádio que liga quando quem dirige bate.
// Têm sorte própria: o que acontece aqui não muda a sorte da partida. Os relógios e as filas seguem de uma fuga para a outra, por `lembraAcaso`.
import { PASSO, EVENTOS, VAN, RUA, CAMINHAO, POLICIA, LUGARES, TREMOR } from './numeros.js';
import { limita, anda, avisa, desce, dono, quem } from './comum.js';
import { dado, embaralha, faixa } from './sorteio.js';
import { tremorDedo } from './rastreador.js';

const { abelha: ABELHA, rua: NA_RUA, radio: RADIO } = EVENTOS;

// ---------- filas ----------

/** Tira o próximo da fila. Vazia, enche de novo, sem começar pelo que acabou de tocar: nenhum repete antes de tocarem todos. */
function proximo(a, f, quantos) {
  if (!f.fila.length) {
    f.fila = embaralha(() => dado(a), [...Array(quantos).keys()]);
    if (f.fila.at(-1) === f.ultimo) f.fila.unshift(f.fila.pop());
  }
  return f.ultimo = f.fila.pop();
}

const inteiro = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
/** Uma fila guardada só vale inteira: sem número repetido, nem de gravação que não existe mais. */
const filaBoa = (f, n) => ({ fila: Array.isArray(f?.fila) && f.fila.every(x => inteiro(x, n)) && new Set(f.fila).size === f.fila.length ? [...f.fila] : [], ultimo: inteiro(f?.ultimo, n) ? f.ultimo : null });
const tempo = (x, ate, padrao) => Number.isFinite(x) ? limita(x, 0, ate) : padrao;

const sorteiaHora = a => faixa(() => dado(a), ABELHA.cedo, ABELHA.cada - ABELHA.chega - ABELHA.fica);

/** antes: o que `lembraAcaso` devolveu da fuga anterior, ou null. Pode vir do navegador, então nada nele é de confiança. */
export function criaAcaso(semente, antes = null) {
  const a = { dado: semente ^ 0x2f6e2b1 }, velha = antes?.abelha;
  const hora = sorteiaHora(a), boa = velha && Number.isFinite(velha.hora) && Number.isFinite(velha.relogio);
  a.abelha = { relogio: boa ? tempo(velha.relogio, ABELHA.cada, 0) : 0, hora: boa ? tempo(velha.hora, ABELHA.cada, hora) : hora, veio: boa && velha.veio === true, fase: null, inicio: 0, lugar: null, agita: 0, gesto: 0, mira: null, esq: false, dirMao: false };
  if (boa && !a.abelha.veio) a.abelha.hora = Math.max(a.abelha.hora, a.abelha.relogio + ABELHA.cedo); // nem na virada de uma fuga para a outra ela chega de cara
  a.rua = { ...filaBoa(antes?.rua, NA_RUA.sons.length), falta: Math.max(NA_RUA.cedo, tempo(antes?.rua?.falta, NA_RUA.cada, NA_RUA.cada)), passa: null };
  a.radio = { ...filaBoa(antes?.radio, RADIO.dura.length), trava: tempo(antes?.radio?.trava, RADIO.trava, 0), toca: null };
  return a;
}

/** O que a próxima fuga da mesma turma precisa saber. O que estava tocando conta como já tocado. */
export function lembraAcaso({ acaso: { abelha: b, rua: r, radio: q } }) {
  return { abelha: { relogio: b.relogio, hora: b.hora, veio: b.veio }, rua: { fila: [...r.fila], ultimo: r.ultimo, falta: r.falta }, radio: { fila: [...q.fila], ultimo: q.ultimo, trava: q.toca ? RADIO.trava : q.trava } };
}

// ---------- a abelha ----------

/** Quanto a mão de quem foi picado ainda treme, de 0 a 1. */
export const dorDaPicada = g => Math.min(1, (g.picada ?? 0) / ABELHA.passa);
/** Para onde aponta quem atira ou apaga o fogo, com a mão tremendo. Roda também no navegador. */
export const miraTremendo = (mira, tique, treme) => { const t = tremorDedo(tique, treme, TREMOR.mira); return [mira[0] + t[0], mira[1] + t[1]]; };
export const miraDe = (p, g) => miraTremendo(g.mira, p.tique, dorDaPicada(g));

/** Em quem ela pousa: alguém ligado e de pé. Sozinho, sempre em quem a pessoa está jogando. */
function emQuem(p) {
  const podem = p.gente.filter(g => g.ligado && g.caido <= 0 && (p.pessoa === null || g.lugar === p.pessoa));
  return podem.length ? podem[Math.floor(dado(p.acaso) * podem.length)] : null;
}

const fase = (p, nome) => Object.assign(p.acaso.abelha, { fase: nome, inicio: p.tique });
/** O que cada tecla de uma vez só gasta da paciência dela. As outras ações são cliques, e o clique já conta. */
const GESTO = { usa: ABELHA.larga, sai: ABELHA.larga, procura: ABELHA.larga, manual: ABELHA.clique, farol: ABELHA.clique, sirene: ABELHA.clique, seta: ABELHA.clique, janela: ABELHA.clique };
/** Alguém fez uma ação. Com ela na mão, isso é se mexer. */
export function gesticulou(p, g, d) {
  const b = p.acaso.abelha;
  if (b.fase === 'pousada' && b.lugar === g.lugar && !(d.a === 'procura' && !d.liga)) b.gesto += GESTO[d.a] ?? 0;
}

function pica(p, g) {
  fase(p, 'picou'); g.picada = ABELHA.doi;
  avisa(p, { e: 'picou', lugar: g.lugar, x: g.x });
}

/** Quanto a mão se mexeu neste passo: 1 gasta toda a paciência dela. O que conta é o que a mão faz naquele lugar. */
function mexeu(g, e, b) {
  const noTeclado = g.func === 'volante' ? e.dir || e.acel : !g.func && (e.anda || g.fazendo?.o === 'procura'), noMouse = g.func !== 'volante' && (g.func || g.manual);
  let quanto = b.gesto + (noTeclado ? PASSO / ABELHA.tecla : 0);
  if (noMouse) quanto += Math.hypot(e.mira[0] - (b.mira ?? e.mira)[0], e.mira[1] - (b.mira ?? e.mira)[1]) / ABELHA.mouse + ((e.esq && !b.esq) + (e.dirMao && !b.dirMao)) * ABELHA.clique;
  return quanto;
}

function passoAbelha(p, maos) {
  const b = p.acaso.abelha;
  for (const g of p.gente) g.picada = desce(g.picada, PASSO);
  b.relogio += PASSO;
  if (b.relogio >= ABELHA.cada && !b.fase) Object.assign(b, { relogio: b.relogio - ABELHA.cada, hora: sorteiaHora(p.acaso), veio: false });
  if (!b.fase) {
    const g = !b.veio && b.relogio >= b.hora && !p.fim ? emQuem(p) : null;
    if (g) { Object.assign(b, { veio: true, lugar: g.lugar, agita: 0, gesto: 0 }); fase(p, 'chega'); avisa(p, { e: 'abelha' }, g.lugar); }
    return;
  }
  const t = (p.tique - b.inicio) * PASSO, g = quem(p, b.lugar), trocou = p.pessoa !== null && p.pessoa !== b.lugar; // quem joga sozinho virou outra pessoa
  if (b.fase === 'vai' || b.fase === 'picou') { if (t >= ABELHA.vai) b.fase = null; return; }
  if (!g?.ligado || g.caido > 0 || p.fim) return fase(p, 'vai'); // levou um tombo, ou caiu da conexão: ela se assusta e vai
  if (trocou) { if (b.fase === 'pousada') return pica(p, g); b.lugar = p.pessoa; return fase(p, 'chega'); } // a mão que ela largou se mexeu. Ainda no ar, a abelha vai atrás dela
  const e = maos(g);
  if (b.fase === 'chega') { if (t < ABELHA.chega) return; fase(p, 'pousada'); }
  else if (t >= ABELHA.fica) return fase(p, 'vai');
  else if (t >= ABELHA.tolera) {
    b.agita = Math.min(1, desce(b.agita, PASSO / ABELHA.acalma) + mexeu(g, e, b));
    if (b.agita >= 1) return pica(p, g);
  }
  Object.assign(b, { mira: [...e.mira], esq: !!e.esq, dirMao: !!e.dirMao, gesto: 0 });
}

// ---------- o que passa na rua ----------

/** Quanto se ouve de cada gravação, e em que segundo ela acaba para quem está na van. */
const dura = q => Math.min(NA_RUA.sons[q.qual].dura, NA_RUA.toca), total = q => NA_RUA.antes + dura(q);
/** Onde ele quer estar, em metros à frente da van, neste ponto do som. aberta: tem gente na porta de correr. */
function ondeQuer(q, aberta) {
  const parte = dura(q) * NA_RUA.parte, chega = NA_RUA.antes + Math.min(NA_RUA.chega, parte), sai = total(q) - Math.min(NA_RUA.sai, parte), [de, ate] = NA_RUA.passeia;
  if (q.t >= sai) return NA_RUA.some * 2;
  const quer = q.t < chega ? de : de + (ate - de) * (q.t - chega) / (sai - chega), { vao } = NA_RUA;
  if (!aberta || Math.abs(quer) >= vao) return quer;
  return quer >= 0 || q.dz >= 0 ? vao : -vao; // parado no vão pareceria o caminhão, e ninguém entenderia por que nada gruda nele: ali ele só cruza
}

/** Os pedaços do canto da rua em que ele não pode estar agora: [[de, até]], em metros à frente da van. */
function ocupados(p, m) {
  const { van } = p, canto = cantoDe(m) - m.meiaL - NA_RUA.folga, poe = (z, meio, mais) => [z - van.z - meio - m.meioC - NA_RUA.longe - mais, z - van.z + meio + m.meioC + NA_RUA.longe + mais];
  // onde a viatura está, ou onde vai estar se vem pela direita
  const ate = (c, T) => T.meiaL + Math.max(c.x, c.lado === 1 || c.o === 'emparelha' && c.x > van.x ? van.x + VAN.largura / 2 + T.meiaL + POLICIA.aoLado : -Infinity);
  const L = p.viaturas.filter(c => ate(c, POLICIA.tipos[c.tipo]) > canto).map(c => poe(van.z - c.d, POLICIA.tipos[c.tipo].meioC, 2));
  if (p.caminhao && p.caminhao.x + CAMINHAO.meiaL > canto) L.push(poe(p.caminhao.z, CAMINHAO.meioC, 2));
  if (p.rua.coisas.some(b => b.tipo === 'boca' && !b.passou && van.z > b.z - NA_RUA.bocaVe && van.z < b.z + b.comp)) L.push(NA_RUA.boca);
  return L.sort((a, b) => a[0] - b[0]);
}
/** No canto direito, entre a faixa e o meio-fio. Ali não passa trânsito. */
const cantoDe = m => RUA.pista[1] - m.meiaL - NA_RUA.guia;

/** O lugar livre mais perto de onde ele quer. aqui: onde ele está, para não atravessar ninguém. */
function livre(quer, aqui, L) {
  let de = -Infinity, ate = Infinity;
  for (const [a, b] of L) { if (aqui >= (a + b) / 2) de = Math.max(de, b); else ate = Math.min(ate, a); }
  return de > ate ? (aqui - de > ate - aqui ? ate : de) : limita(quer, de, ate);
}

function passoDaRua(p) {
  const r = p.acaso.rua, { van } = p;
  r.falta -= PASSO;
  if (!r.passa) {
    if (r.falta > 0 || p.fim) return;
    r.falta += NA_RUA.cada; const qual = proximo(p.acaso, r, NA_RUA.sons.length);
    r.passa = { qual, inicio: p.tique, t: 0, dz: NA_RUA.vem, x: cantoDe(NA_RUA.tipos[NA_RUA.sons[qual].tipo]), v: 0, vx: 0 };
    avisa(p, { e: 'passa', qual });
  }
  const q = r.passa, m = NA_RUA.tipos[NA_RUA.sons[q.qual].tipo]; q.t += PASSO;
  // só some longe da vista. Se não deu para ir pela frente, fica para trás
  if (q.t >= total(q) && (q.dz >= NA_RUA.some || q.dz <= NA_RUA.vem || q.t >= total(q) + NA_RUA.atrasa)) { r.passa = null; return; }
  if (p.rua.beco) { q.dz = Math.min(q.dz, NA_RUA.vem); q.v = 0; q.x = cantoDe(m); return; } // ficou na avenida, e ainda se ouve
  const aberta = !!dono(p, 'porta'), L = ocupados(p, m), fecharam = q.t >= total(q) && L.some(([a]) => a > q.dz && a < q.dz + NA_RUA.frente), alvo = livre(fecharam ? NA_RUA.vem * 2 : ondeQuer(q, aberta), q.dz, L), corre = aberta && Math.abs(q.dz) < NA_RUA.vao ? NA_RUA.cruza : NA_RUA.v;
  q.v = anda(q.v, limita((alvo - q.dz) * NA_RUA.chegou, -corre, corre), NA_RUA.acel * PASSO); q.v = Math.max(q.v, -van.v);
  q.dz = Math.min(q.dz + q.v * PASSO, NA_RUA.some);
  // ao lado da van ele nunca encosta: se ela vem para cima, sobe na calçada, e volta para o canto devagar
  const antes = q.x, junto = Math.abs(q.dz) < m.meioC + VAN.comprimento / 2 + NA_RUA.perto;
  q.x = Math.max(anda(q.x, cantoDe(m), NA_RUA.volta * PASSO), junto ? van.x + VAN.largura / 2 + m.meiaL + NA_RUA.folga : -Infinity);
  q.vx = anda(q.vx, (q.x - antes) / PASSO, 30 * PASSO);
}

/** O que se ouve lá de fora: qual gravação, desde quando, e onde ele está, para saber de que lado vem. */
export const verDaRua = p => { const q = p.acaso.rua.passa; return q && { qual: q.qual, inicio: q.inicio, frente: q.dz, direita: q.x - p.van.x }; };
/** E o que se vê, para quem vê a rua. Dentro do beco, nada. tras: só o que já ficou para trás. giro: em radianos, como o das viaturas. */
export const verPassa = (p, tras = false) => { const q = p.acaso.rua.passa; return q && !p.rua.beco && !(tras && q.dz >= 0) ? { tipo: NA_RUA.sons[q.qual].tipo, z: p.van.z + q.dz, x: q.x, v: p.van.v + q.v, giro: -limita(q.vx / Math.max(6, p.van.v + q.v), -NA_RUA.vira, NA_RUA.vira) } : null; };
/** O mesmo, da porta de correr: folga entre as laterais e quanto ele está adiante do vão, como o caminhão. */
export const verPassaNaPorta = p => { const v = verPassa(p); return v && { tipo: v.tipo, folga: v.x - NA_RUA.tipos[v.tipo].meiaL - p.van.x - VAN.largura / 2, alinha: v.z - p.van.z }; };

// ---------- o rádio ----------

function passoRadio(p) {
  const q = p.acaso.radio;
  if (q.toca) { if ((p.tique - q.toca.inicio) * PASSO >= RADIO.antes + RADIO.dura[q.toca.qual]) { q.toca = null; q.trava = RADIO.trava; } return; }
  q.trava = desce(q.trava, PASSO);
  const foiEle = t => RADIO.batida.includes(t.tipo) || t.tipo === 'meioFio' && p.rua.beco; // no beco, a beirada é muro
  if (q.trava > 0 || p.fim || !dono(p, 'volante') || !p.trancos.some(foiEle)) return;
  if (dado(p.acaso) >= RADIO.chance) return;
  q.toca = { qual: proximo(p.acaso, q, RADIO.dura.length), inicio: p.tique };
  avisa(p, { e: 'radio', qual: q.toca.qual, x: LUGARES.volante });
}
export const verRadio = p => p.acaso.radio.toca && { ...p.acaso.radio.toca };

/** O que quem está com a abelha vê. Os outros, só se ela contar. */
export const verAbelha = (p, g) => { const b = p.acaso.abelha; return b.fase && b.lugar === g.lugar ? { fase: b.fase, inicio: b.inicio, agita: b.agita } : null; };

export function passoAcaso(p, maos) {
  if (p.treino) return; // dois no mesmo computador: cada rodada dura um minuto
  passoAbelha(p, maos); passoDaRua(p); passoRadio(p);
}
