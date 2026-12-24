// As viaturas. Cada uma é um carro: persegue, encosta ao lado, abre e bate. Quem dirige joga elas para fora com a van, freia para
// passarem reto, ou põe um ônibus no caminho. Quem está na arma resolve as de trás. Só esses dois veem quantas são.
import { PASSO, POLICIA, BECO, CAMINHAO, DINHEIRO, RUA, VAN } from './numeros.js';
import { limita, anda, desce, avisa, daTranco } from './comum.js';
import { dado } from './sorteio.js';
import { deLado } from './van.js';

/** O que a missão muda na polícia: { patrulha, comeca: [a quantos metros já há viaturas], ritmo: de que etapa, maximo, primeira, cada, onda: quantas de uma vez, de: de quantos metros vêm, emenda: sem nenhuma atrás, a próxima onda sai em no máximo tantos segundos, ataque, camburao }. Sem missão, vale a tabela. */
const regra = p => p.regra?.policia ?? {}, ritmoDe = (p, etapa) => POLICIA[regra(p).ritmo ?? etapa];
const dureza = p => p.dureza ?? 1;
const T = c => POLICIA.tipos[c.tipo];
/** Encostadas na van, a distância entre o meio de uma e o da outra: de lado e de comprido. */
const largas = c => T(c).meiaL + VAN.largura / 2, compridas = c => T(c).meioC + VAN.comprimento / 2;
const pista = p => p.rua.beco ? [-BECO.largura / 2, BECO.largura / 2] : RUA.pista;
const naPista = (p, c, x) => { const [a, b] = pista(p); return limita(x, a + T(c).meiaL, b - T(c).meiaL); };
const cabe = (p, c, x) => Math.abs(naPista(p, c, x) - x) <= POLICIA.rente;
const comRastreador = p => p.etapa === 'bipe' && p.rastreador.estado !== 'foi';
const PERSEGUE = c => !c.patrulha && !c.embora && c.o !== 'roda';
const ATACA = new Set(['emparelha', 'abre', 'bate', 'mira', 'investe']);

/**
 * d: metros atrás da van; negativo, na frente. o: o que ela está fazendo, há `t` segundos.
 * segue → emparelha → abre (o aviso) → bate → solta · segue → mira (o aviso) → investe, por trás · passou · jogada · roda
 */
export function criaPolicia(p) {
  p.viaturas = [];
  p.policia = { id: 0, vieram: 0, derrubadas: 0, proxima: null, ataque: POLICIA.ataque.primeiro, voltam: [], perdidas: 0, noBeco: false, cerco: 0, embora: 0, empurrao: 0, folga: 0 };
  if (p.modo === 'treino') chamaViatura(p, POLICIA.bipe.de);
  else if (regra(p).patrulha !== false) chamaViatura(p, POLICIA.patrulha).patrulha = true;
  p.policia.proxima = ritmoDe(p, p.etapa)?.primeira ?? null; // na calma não chega ninguém, a não ser que a missão peça
  if (p.modo !== 'treino') for (const d of regra(p).comeca ?? []) chamaViatura(p, d); // a missão já abre com elas no encalço
}

export function chamaViatura(p, d, tipo = 'viatura') {
  if (p.viaturas.filter(c => c.o !== 'roda').length >= (regra(p).maximo ?? POLICIA.maximo)) return null;
  const c = { id: ++p.policia.id, tipo, d, x: RUA.faixas[1], v: maxima(p), vx: 0, giro: 0, gira: 0, lado: 0, prepara: 0, fora: 0, vida: 1, o: 'segue', t: 0, espera: 0, patrulha: false, embora: false };
  p.viaturas.push(c);
  if (d < POLICIA.patrulha) avisa(p, { e: 'chegou' }, 'volante');
  return c;
}

/** Quando a etapa muda, muda o ritmo em que elas chegam. */
export function etapaDaPolicia(p, etapa) {
  p.viaturas = p.viaturas.filter(c => !c.patrulha);
  const ritmo = ritmoDe(p, etapa);
  p.policia.proxima = !ritmo ? null : regra(p).primeira ?? (etapa === 'bipe' ? ritmo.primeira / p.M : ritmo.primeira); // no bipe, a primeira vem na mesma hora com dois ou três
  p.policia.ataque = POLICIA.ataque.primeiro;
  if (!ritmo) p.policia.voltam = [];
}

/** As notas na rua param as mais perto. */
export function atrasaViaturas(p) {
  p.viaturas.filter(c => PERSEGUE(c) && c.d <= DINHEIRO.ate).sort((a, b) => a.d - b.d).slice(0, DINHEIRO.viaturas).forEach(c => { c.d = Math.max(c.d, 0) + DINHEIRO.perdem; muda(c, 'segue', POLICIA.espera); });
}

/** A caixinha grudou no caminhão: vão todas atrás dele. */
export function vaoEmbora(p) {
  p.policia.embora = POLICIA.emboraEm; p.policia.esquina = null; p.policia.voltam = []; p.policia.proxima = null; p.policia.cerco = 0;
  for (let ha = p.viaturas.filter(c => c.o !== 'roda').length; ha < POLICIA.passam.length; ha++) chamaViatura(p, POLICIA.passam[ha]);
  // a ordem da fila se combina aqui: primeiro quem chega antes na direita, sem passar por quem está na mesma faixa. Quem está emparelhada tem de voltar para trás da van
  const demora = c => Math.abs(c.x - RUA.faixas.at(-1)) / RUA.trocaV + Math.max(c.d, 2 * compridas(c) - c.d) / (POLICIA.emboraV - CAMINHAO.v);
  const mesmaFaixa = (a, b) => Math.abs(a.x - b.x) < T(a).meiaL + T(b).meiaL + POLICIA.rente, fila = [];
  for (const c of [...p.viaturas].sort((a, b) => a.d - b.d)) { let i = fila.length; while (i > 0 && !mesmaFaixa(fila[i - 1], c) && demora(c) < demora(fila[i - 1])) i--; fila.splice(i, 0, c); }
  p.viaturas = fila;
  for (const c of p.viaturas) if (c.o !== 'roda') { muda(c, 'segue'); c.embora = true; c.patrulha = false; c.espera = 0; }
}

/** Levou chumbo. roda: no pneu, e aí é uma só. longe: de longe amassa menos. Devolve se parou de perseguir. */
export function acerta(p, id, { roda: noPneu = false, longe = false } = {}) {
  const c = p.viaturas.find(k => k.id === id);
  if (!c || !PERSEGUE(c)) return false;
  c.vida -= (noPneu ? POLICIA.noPneu : longe ? POLICIA.longe : 1) / T(c).aguenta;
  if (c.vida <= 1e-6) { roda(p, c, 'tiro'); return true; }
  c.v -= POLICIA.susto; muda(c, 'segue', POLICIA.espera); // o susto estraga o ataque dela
  return false;
}

// ---------- o que cada uma está fazendo ----------

function muda(c, o, espera = 0) { c.o = o; c.t = 0; c.prepara = 0; c.espera = Math.max(c.espera, espera); if (o === 'segue') c.lado = 0; }

/** O máximo que elas correm agora. */
const maxima = p => (p.M > 1 ? POLICIA.vCom2 : POLICIA.v) + (comRastreador(p) ? POLICIA.comRastreador : 0) + (p.etapa === 'corrida' ? POLICIA.naCorrida : 0);

/** Vai para d metros atrás da van, e para x da pista. mais: quanto passa do máximo, num arranque. */
function vai(p, c, x, d, mais = 0) {
  const quer = limita(p.van.v + limita((c.d - d) * POLICIA.puxa, -6, 9), 0, maxima(p) + mais);
  c.v = anda(c.v, quer, (quer > c.v ? POLICIA.acel : POLICIA.freia) * PASSO);
  deslada(p, c, x);
}
function deslada(p, c, x, vel = POLICIA.deLado) { const antes = c.x; c.x = anda(c.x, naPista(p, c, x), vel * PASSO); c.vx = (c.x - antes) / PASSO; }

const transito = p => p.caminhao ? [...p.rua.carros, { ...p.caminhao, tipo: 'caminhao' }] : p.rua.carros;
const medida = k => k.tipo === 'caminhao' ? CAMINHAO : RUA.veiculos[k.tipo];
/** O veículo mais perto na frente dela, naquele x, até tantos metros de para-choque a para-choque: { k, falta } ou null. */
function naFrente(p, c, x, ate) {
  const z = p.van.z - c.d; let perto = null;
  for (const k of transito(p)) {
    const m = medida(k), falta = k.z - z - m.meioC - T(c).meioC;
    if (falta > ate || k.z - z < -m.meioC - T(c).meioC || Math.abs(k.x - x) > m.meiaL + T(c).meiaL + POLICIA.rente) continue;
    if (!perto || falta < perto.falta) perto = { k, falta };
  }
  return perto;
}

const FAZ = {
  /** Atrás, cada uma na sua vaga. Desvia do trânsito, ou freia atrás dele. */
  segue(p, c, i) {
    const [d, faixa] = POLICIA.vagas[Math.min(i, POLICIA.vagas.length - 1)]; let x = naPista(p, c, p.rua.beco ? 0 : p.van.x + faixa * RUA.larguraFaixa);
    const tapa = !p.rua.beco && naFrente(p, c, x, POLICIA.enxerga);
    if (tapa) x = [...RUA.faixas].sort((a, b) => Math.abs(a - c.x) - Math.abs(b - c.x)).find(f => !naFrente(p, c, f, POLICIA.enxerga)) ?? x;
    vai(p, c, x, d);
    const preso = naFrente(p, c, c.x, 6);
    if (preso) c.v = Math.min(c.v, preso.k.v + Math.max(0, preso.falta - 1));
  },
  /** Do lado, com o capô à vista de quem dirige. Só passa para a frente quando já está fora da faixa da van. */
  emparelha(p, c) {
    const { van } = p, x = van.x + c.lado * (largas(c) + POLICIA.aoLado), livre = c.lado * (c.x - van.x) > largas(c) + POLICIA.rente;
    vai(p, c, x, livre ? POLICIA.capo : compridas(c) + 1, POLICIA.arranque);
    if (c.t > POLICIA.desiste || !cabe(p, c, x)) return muda(c, 'segue', POLICIA.espera);
    if (Math.abs(c.d - POLICIA.capo) > POLICIA.nivela || Math.abs(c.x - x) > POLICIA.nivela) return;
    muda(c, 'abre'); avisaQueVem(p, c);
  },
  /** O aviso: abre espaço e já escolheu a velocidade. Quem freia agora vê ela passar reto. */
  abre(p, c) {
    const { van } = p;
    c.prepara = Math.min(1, c.prepara + PASSO * dureza(p) / POLICIA.aviso);
    c.v = anda(c.v, van.v, POLICIA.teima * PASSO);
    deslada(p, c, van.x + c.lado * (largas(c) + POLICIA.abre));
    if (c.prepara < 1) return;
    c.o = 'bate'; c.t = 0; c.vx = -c.lado * POLICIA.pancada;
  },
  bate(p, c) {
    c.x = naPista(p, c, c.x + c.vx * PASSO);
    if (c.t < POLICIA.erra) return;
    avisa(p, { e: 'desviou' }, 'volante'); muda(c, c.d < 0 ? 'passou' : 'segue', POLICIA.espera);
  },
  /** Depois da pancada fica ali ao lado. Às vezes emenda outra. */
  solta(p, c) {
    vai(p, c, p.van.x + c.lado * (largas(c) + POLICIA.abre), POLICIA.capo, POLICIA.arranque);
    if (c.t < POLICIA.respira) return;
    if (dado(p) < POLICIA.insiste * dureza(p) && Math.abs(c.d - POLICIA.capo) < 3 * POLICIA.nivela) { muda(c, 'abre'); avisaQueVem(p, c); } else muda(c, 'segue', POLICIA.espera);
  },
  /** Ficou na frente da van: breca, e volta para trás por um dos lados. */
  passou(p, c) {
    const { van } = p, lado = Math.sign(c.x - van.x) || 1, sai = c.t > POLICIA.tranca;
    c.v = anda(c.v, Math.max(3, van.v - 5), POLICIA.freia * PASSO);
    deslada(p, c, sai ? van.x + lado * (largas(c) + POLICIA.abre) : c.x);
    if (c.d > compridas(c) + 1) muda(c, 'segue', POLICIA.espera);
  },
  /** Por trás: farol alto na traseira. Mudar de faixa faz errar. */
  mira(p, c) {
    c.prepara = Math.min(1, c.prepara + PASSO * dureza(p) / POLICIA.aviso);
    vai(p, c, c.prepara < 0.5 ? p.van.x : c.x, POLICIA.vagas[0][0] - 1, POLICIA.arranque);
    if (c.prepara >= 1) { c.o = 'investe'; c.t = 0; }
  },
  investe(p, c) {
    c.v = anda(c.v, p.van.v + POLICIA.investida, POLICIA.acel * 3 * PASSO); c.vx = 0;
    if (c.t < POLICIA.desiste / 2 && c.d > -compridas(c)) return;
    avisa(p, { e: 'desviou' }, 'volante'); muda(c, 'passou', POLICIA.espera);
  },
  /** A van jogou ela para o lado: ou bate em alguma coisa, ou perde terreno e volta. */
  jogada(p, c) {
    const x = c.x + c.vx * PASSO; c.x = naPista(p, c, x); c.vx = anda(c.vx, 0, POLICIA.arrasto * PASSO); c.v = Math.max(4, c.v - 5 * PASSO);
    if (c.x !== x) return roda(p, c, 'van');
    if (c.t > POLICIA.desgoverna) muda(c, 'segue', 2 * POLICIA.espera);
  },
  /** Rodando no meio da pista: fica para trás. */
  roda(p, c) {
    c.fora = Math.min(1, c.fora + PASSO / POLICIA.rodando); c.giro += c.gira * (1 - c.fora * c.fora) * PASSO;
    c.v = Math.max(0, c.v - POLICIA.paraEm * PASSO); c.vx = anda(c.vx, 0, POLICIA.arrasto * PASSO); c.x = naPista(p, c, c.x + c.vx * PASSO);
  },
};

function avisaQueVem(p, c) {
  avisa(p, { e: 'ataque' }); avisa(p, { e: 'prepara', id: c.id, lado: c.lado }, 'volante');
}

/** Saiu da perseguição, rodando. por: 'van', 'transito' ou 'tiro'. Quem vinha colada atrás às vezes vai junto. */
function roda(p, c, por) {
  if (c.o === 'roda') return;
  const s = p.policia;
  muda(c, 'roda'); c.gira = (Math.sign(c.vx) || (dado(p) < .5 ? -1 : 1)) * (4 + 3 * dado(p)); s.derrubadas++;
  avisa(p, { e: 'rodou', id: c.id, por });
  for (const k of p.viaturas) if (PERSEGUE(k) && k.d > c.d && k.d - c.d < POLICIA.engavetaAte && Math.abs(k.x - c.x) < T(k).meiaL + T(c).meiaL && dado(p) < POLICIA.engaveta) { roda(p, k, 'transito'); break; }
}

// ---------- batidas ----------

/** Ela acertou a van: joga para o outro lado (lado 0: para a frente), e tudo lá dentro balança. */
function pancada(p, c, lado) {
  const s = p.policia, { van } = p, t = T(c);
  if (s.folga > 0) return;
  s.folga = POLICIA.folga;
  if (lado) { s.empurrao = -lado * t.joga; van.v = Math.max(VAN.vMin, van.v * t.freia); } else van.v = Math.min(VAN.vMax, van.v + POLICIA.embala);
  daTranco(p, lado ? (t.pesado ? 'camburao' : 'lateral') : 'empurrao', t.tranco, lado);
}

function encosta(p, c) {
  const { van } = p, dx = c.x - van.x, lado = Math.sign(dx) || 1, sobraL = largas(c) - Math.abs(dx), sobraC = compridas(c) - Math.abs(c.d);
  if (sobraL <= 0 || sobraC <= 0 || c.o === 'roda') return;
  if (sobraL >= sobraC) { // de ponta
    if (c.d > 0) {
      const veio = c.o === 'investe' || c.v - van.v > 4;
      c.d = Math.min(compridas(c), c.d + 12 * PASSO);
      if (veio) { pancada(p, c, 0); muda(c, 'segue', POLICIA.espera); c.v = van.v - 2; } else c.v = Math.min(c.v, van.v);
      return;
    }
    const forca = van.v - c.v; c.d = Math.max(-compridas(c), c.d - 12 * PASSO);
    if (forca < POLICIA.atropela) { c.v = Math.max(c.v, van.v); return; }
    van.v = Math.max(VAN.vMin, van.v * T(c).freia); daTranco(p, 'empurrao', POLICIA.naTraseira, 0); c.v = van.v + 3; c.vx = lado * 4;
    return roda(p, c, 'van');
  }
  // de lado: quem vem com mais força ganha
  const nossa = Math.max(0, lado * van.giro * deLado(van.v)), dela = c.o === 'bate' ? POLICIA.pancada : 0;
  c.x = van.x + lado * largas(c);
  if (nossa > POLICIA.revida && nossa > dela * POLICIA.vence) {
    if (T(c).pesado) { van.dir = 0; if (p.policia.folga <= 0) { p.policia.folga = POLICIA.folga; daTranco(p, 'lateral', POLICIA.naBlindagem, lado); } if (dela) muda(c, 'solta'); return; }
    if (c.o === 'jogada') { c.vx = lado * Math.max(lado * c.vx, nossa); return; } // continua empurrando, até prensar no meio-fio
    muda(c, 'jogada'); c.vx = lado * (POLICIA.arremesso + .5 * nossa); daTranco(p, 'lateral', POLICIA.naPorta, lado);
    return avisa(p, { e: 'jogou', id: c.id, lado }, 'volante');
  }
  if (dela) { pancada(p, c, lado); muda(c, 'solta'); c.lado = lado; }
}

/** Atacando ou jogada, ela não desvia: acerta quem estiver ali. Seguindo, não atravessa ninguém. */
function noTransito(p, c) {
  const z = p.van.z - c.d, brava = c.o !== 'segue' && c.o !== 'mira';
  for (const k of transito(p)) {
    const m = medida(k), dz = k.z - z, dx = k.x - c.x, sobraC = m.meioC + T(c).meioC - Math.abs(dz), sobraL = m.meiaL + T(c).meiaL - Math.abs(dx);
    if (sobraC <= 0 || sobraL <= 0) continue;
    if (brava && k.tipo !== 'moto') {
      const dono = p.rua.carros.find(o => o.id === k.id);
      if (dono) { dono.v = Math.max(2, dono.v - 4); dono.freia = true; }
      c.v = Math.min(c.v, k.v); return roda(p, c, 'transito');
    }
    if (sobraL < sobraC) c.x = naPista(p, c, c.x - (Math.sign(dx) || 1) * Math.min(sobraL, 2 * POLICIA.deLado * PASSO));
    if (dz > 0) { c.d += Math.min(sobraC, 8 * PASSO); c.v = Math.min(c.v, k.v - 1); } // de moto elas não encostam: ninguém se machuca aqui
  }
}

/** Duas viaturas não ocupam o mesmo lugar: a de trás alivia. */
function separa(lista) {
  lista.forEach((a, i) => { for (const b of lista.slice(i + 1)) {
    const falta = T(a).meioC + T(b).meioC + POLICIA.rente - Math.abs(b.d - a.d);
    if (falta > 0 && Math.abs(a.x - b.x) < T(a).meiaL + T(b).meiaL) { const tras = b.d >= a.d ? b : a; tras.d += Math.min(falta, 6 * PASSO); tras.v = Math.min(tras.v, Math.max(0, tras === b ? a.v : b.v)); }
  } });
}

// ---------- chegar, atacar, sumir ----------

function some(p, quais, volta = null) {
  if (!quais.length) return;
  p.viaturas = p.viaturas.filter(c => !quais.includes(c));
  if (volta !== null) p.policia.voltam.push(...quais.map((_, i) => volta + i * BECO.voltaMais));
  if (!p.viaturas.some(PERSEGUE)) avisa(p, { e: 'sumiram' }, 'volante');
}

function passoNoBeco(p, seguem) {
  const s = p.policia, b = p.rua.beco;
  if (b && !s.noBeco) { // passam direto pela boca, e só a mais perto entra atrás
    s.noBeco = true; s.perdidas = Math.max(0, seguem.length - 1);
    some(p, [...seguem.slice(1), ...p.viaturas.filter(c => c.o === 'roda')]);
    if (seguem[0]) { muda(seguem[0], 'segue', POLICIA.espera); seguem[0].d = Math.max(seguem[0].d, compridas(seguem[0]) + 3); }
  }
  if (b && b.escuro >= BECO.escuro && seguem.length) { s.perdidas += 1; some(p, p.viaturas.filter(c => !c.patrulha)); }
  if (!b && s.noBeco) {
    s.noBeco = false;
    const volta = p.etapa === 'corrida' ? BECO.voltaCorrida : p.etapa === 'bipe' ? BECO.volta : null;
    if (volta !== null) for (let i = 0; i < s.perdidas; i++) s.voltam.push(volta + i * BECO.voltaMais);
  }
}

/** Do meio em diante, algumas vêm de camburão. */
function qualVem(p) {
  const { desde, chance } = { ...POLICIA.camburao, ...regra(p).camburao };
  return (p.etapa === 'corrida' || regra(p).camburao) && ++p.policia.vieram > desde && dado(p) < chance ? 'camburao' : 'viatura';
}

function chegam(p) {
  const s = p.policia, ritmo = ritmoDe(p, p.etapa), passa = PASSO / p.M;
  if (p.rua.beco) return;
  s.voltam = s.voltam.map(t => t - passa);
  for (const t of s.voltam) if (t <= 0) chamaViatura(p, POLICIA.bipe.de);
  s.voltam = s.voltam.filter(t => t > 0);
  if (!ritmo || s.proxima === null) return;
  const aperta = 1 + Math.max(0, p.etapaT - POLICIA.aperta.desde) / POLICIA.aperta.dobra; // ninguém fica parado numa etapa para sempre
  if (regra(p).emenda && !p.viaturas.some(PERSEGUE)) s.proxima = Math.min(s.proxima, regra(p).emenda);
  s.proxima -= passa * aperta / (p.etapa === 'bipe' ? p.folga : 1);
  if (s.proxima > 0) return;
  s.proxima += (regra(p).cada ?? ritmo.cada) / dureza(p) / (regra(p).chega ?? 1);
  for (let i = 0; i < (regra(p).onda ?? 1); i++) chamaViatura(p, (regra(p).de ?? ritmo.de) + i * POLICIA.fila, qualVem(p));
}

/** De que lado dá para encostar: dentro da pista, sem outra viatura nem veículo parado ali. */
function ladosLivres(p, c) {
  if (p.rua.beco) return [];
  const { van } = p;
  return [-1, 1].filter(lado => {
    const x = van.x + lado * (largas(c) + POLICIA.aoLado);
    if (!cabe(p, c, x) || p.viaturas.some(k => k !== c && k.lado === lado)) return false;
    return !transito(p).some(k => Math.abs(k.x - x) < medida(k).meiaL + T(c).meiaL && k.z - van.z > -9 && k.z - van.z < POLICIA.olha);
  }).sort((a, b) => Math.abs(van.x + a * 3 - c.x) - Math.abs(van.x + b * 3 - c.x));
}

/** De tempos em tempos uma ataca, quase sempre de lado. Com mais viaturas, mais depressa, e com três, duas de cada vez. */
function atacam(p, seguem) {
  const A = POLICIA.ataque, s = p.policia, perto = seguem.filter(c => c.d < A.perto), prontas = perto.filter(c => c.o === 'segue' && c.espera <= 0);
  if (!perto.length) return;
  const colado = p.caminhao && !p.caminhao.grudado && Math.abs(p.caminhao.z - p.van.z) < 30; // encostar no caminhão já é difícil
  s.ataque -= PASSO * (1 + A.mais * (perto.length - 1)) * dureza(p) * (regra(p).ataque ?? 1) * (colado ? .5 : 1);
  if (s.ataque > 0 || !prontas.length || seguem.filter(c => ATACA.has(c.o)).length >= (perto.length >= A.juntas ? 2 : 1)) return;
  s.ataque = A.cada + A.varia * (2 * dado(p) - 1);
  const c = prontas[0], [lado] = ladosLivres(p, c);
  if (lado && dado(p) < A.deLado) { muda(c, 'emparelha'); c.lado = lado; } else if (!naFrente(p, c, p.van.x, c.d - compridas(c))) { muda(c, 'mira'); avisaQueVem(p, c); } else s.ataque = A.varia; // sem jeito agora: tenta logo mais
}

export const quantasPerto = p => p.viaturas.filter(c => PERSEGUE(c) && c.d < POLICIA.cerco.perto).length;
/** Quantas bastam para cercar a van agora: parada, ou quase, bem menos. */
export const bastam = p => p.van.v < POLICIA.cerco.devagar ? POLICIA.cerco.parada : POLICIA.cerco.quantas;

function passoPatrulha(p) {
  const c = p.viaturas.find(k => k.patrulha), { van } = p;
  if (!c) return;
  c.d = Math.min(POLICIA.patrulha, c.d + (van.v - POLICIA.patrulhaV) * PASSO); c.v = POLICIA.patrulhaV;
  if (c.d <= POLICIA.patrulhaVira || p.etapaT > POLICIA.patrulhaAte) { c.patrulha = false; avisa(p, { e: 'chegou' }, 'volante'); }
}

/** Fazem fila atrás do caminhão, passando pela van uma a uma, pela direita, e viram na mesma esquina que ele. Ninguém atravessa ninguém. */
function vaoAtrasDoCaminhao(p) {
  const s = p.policia, C = CAMINHAO, { van, caminhao: k } = p, direita = RUA.faixas.at(-1);
  s.embora = desce(s.embora, PASSO);
  if (k?.vira && !s.esquina) s.esquina = k.z;
  // por onde ela passa pela van: pela direita, a não ser que ali não caiba
  const porOnde = c => { const x = van.x + largas(c) + POLICIA.rasante; return x > RUA.pista[1] - T(c).meiaL ? van.x - largas(c) - POLICIA.rasante : Math.abs(c.d) < compridas(c) + 4 ? Math.max(direita, x) : direita; };
  let rabo = k ? k.z - C.meioC : Infinity, segue = k ? k.v : C.v + C.foge; // a traseira e a velocidade de quem vai na frente
  for (const c of p.viaturas.filter(c => c.embora)) {
    const z = van.z - c.d, meia = T(c).meioC, lugar = rabo - POLICIA.fila - meia, antes = c.d, x = porOnde(c);
    if (s.esquina && z >= s.esquina - 1) {
      c.v = C.v + C.foge; c.x += C.viraX / C.vira * PASSO; c.saiu = (c.saiu ?? 0) + PASSO; c.giro = anda(c.giro, -C.viraGiro, C.viraGiro / C.vira * PASSO);
    } else {
      // do outro lado, ou bem atrás da van: espera ali até sair de trás dela
      const presa = c.d > -compridas(c) && (x - van.x) * (c.x - van.x) < largas(c) * Math.abs(x - van.x), ate = presa ? Math.min(lugar, van.z - compridas(c) - 2 * POLICIA.rasante) : lugar;
      c.v = limita((presa ? van.v : segue) + (ate - z) * 2, 3, POLICIA.emboraV);
      const passando = (c.x - van.x) * (x - van.x) > 0 && Math.abs(c.x - van.x) >= largas(c), livre = passando || z <= lugar + POLICIA.rasante && Math.abs(c.d) > compridas(c) + POLICIA.rasante / 2;
      let vai = livre ? anda(c.x, x, POLICIA.emboraLado * PASSO) : c.x;
      if (Math.abs(c.d) < compridas(c) && Math.abs(vai - van.x) < largas(c)) vai = van.x + (Math.sign(c.x - van.x) || 1) * largas(c); // a van veio para cima dela: abre
      c.giro = anda(c.giro, -Math.atan2((vai - c.x) / PASSO, Math.max(c.v, POLICIA.respeita)), POLICIA.vira * PASSO); c.x = vai;
    }
    c.d += (van.v - c.v) * PASSO; rabo = Math.min(lugar, z) - meia; segue = c.v;
    if (antes > 0 && c.d <= 0) avisa(p, { e: 'vuum', lado: Math.sign(c.x - van.x) || 1 });
  }
  for (const c of p.viaturas) if (!c.embora) { FAZ.roda(p, c); c.d += (van.v - c.v) * PASSO; } // esta já tinha saído da perseguição
  p.viaturas = p.viaturas.filter(c => c.embora ? !(c.saiu >= C.vira) : c.d < POLICIA.ficou);
  if (!p.viaturas.length) s.embora = 0; else if (s.embora <= 0) p.viaturas = [];
}

export function passoPolicia(p) {
  const s = p.policia, { van } = p;
  s.folga = desce(s.folga, PASSO);
  if (s.empurrao) { van.x += s.empurrao * PASSO; s.empurrao = Math.abs(s.empurrao) < POLICIA.rente ? 0 : s.empurrao * (1 - POLICIA.empurraoAcaba * PASSO); }
  if (s.embora > 0) return vaoAtrasDoCaminhao(p);
  passoPatrulha(p);
  chegam(p);
  passoNoBeco(p, p.viaturas.filter(PERSEGUE).sort((a, b) => a.d - b.d));
  const seguem = p.viaturas.filter(PERSEGUE).sort((a, b) => a.d - b.d); let vaga = 0;
  for (const c of p.viaturas) if (!c.patrulha) {
    c.t += PASSO; c.espera = desce(c.espera, PASSO);
    FAZ[c.o](p, c, c.o === 'segue' ? vaga++ : 0);
    c.d += (van.v - c.v) * PASSO;
    if (c.o !== 'roda') { c.giro = anda(c.giro, -Math.atan2(c.vx, Math.max(c.v, POLICIA.respeita)), POLICIA.vira * PASSO); encosta(p, c); if (c.o !== 'roda' && !p.rua.beco) noTransito(p, c); }
  }
  separa(p.viaturas.filter(c => PERSEGUE(c)));
  atacam(p, seguem.filter(PERSEGUE));
  p.viaturas = p.viaturas.filter(c => c.o !== 'roda' || c.d < POLICIA.ficou);
  if (p.modo === 'treino') { for (const c of p.viaturas) c.d = Math.min(c.d, POLICIA.bipe.de); if (!p.viaturas.length) chamaViatura(p, POLICIA.bipe.de); return; }
  const rastreia = comRastreador(p), limite = rastreia ? POLICIA.perdeRastreador : POLICIA.perde;
  some(p, seguem.filter(c => PERSEGUE(c) && c.d > limite), rastreia ? POLICIA.volta : null);
  if (quantasPerto(p) >= bastam(p)) s.cerco += PASSO * dureza(p) / (POLICIA.cerco.por * p.M);
  else if (van.v >= POLICIA.cerco.devagar) s.cerco = desce(s.cerco, PASSO); // só se escapa andando
}
