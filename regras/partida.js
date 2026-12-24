// A partida inteira: junta as regras, na mesma ordem a cada passo, e decide as etapas, ganhar e perder.
import { PASSO, GERAL, VAN, TREINO, LUZ, LUGARES, GENTE, RUA, DINHEIRO, MISSAO, DIFICIL } from './numeros.js';
import { limita, anda, desce, avisa, quem, dono, ajuda } from './comum.js';
import { dado, sorteio } from './sorteio.js';
import { criaVan, passoVan, forca, deLado, deriva } from './van.js';
import { criaRua, passoRua, curvaEm, farolAceso, poePosto } from './estrada.js';
import { criaFerida, passoFerida, fecha, costurada, fechou, balas } from './cirurgia.js';
import { criaRastreador, passoRastreador, passoCaminhao, aperta } from './rastreador.js';
import { criaPolicia, passoPolicia, etapaDaPolicia } from './policia.js';
import { criaCoracao, comecaParada, passoCoracao, massagem } from './coracao.js';
import { criaArma, passoArma, tiro } from './arma.js';
import { criaFogo, passoFogo } from './fogo.js';
import { criaAmigo, passoAmigo } from './amigo.js';
import { criaAcaso, passoAcaso, gesticulou } from './eventos.js';
import { poeGente, passoGente, treme, usa, sai, procura, manual } from './gente.js';
import { MISSOES, metasDe } from './missoes.js';

export { desliga, religa } from './gente.js';

const MARCOS = new Set(['tlim', 'curativo', 'achou', 'solta', 'grudou', 'voltou', 'etapa']); // quando cada coisa aconteceu, para o registro e o ajuste
const NADA = Object.freeze({ dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [1000, 640], nivel: 0 });

/** Os números da missão. No Difícil de quem joga sozinho, os que ela tem em `dificil` entram no lugar. */
function regraDe(missao, dificil) {
  const { dificil: mais, ...r } = MISSAO[missao];
  return dificil && mais ? { ...r, ...mais, policia: { ...r.policia, ...mais.policia } } : r;
}

/**
 * gente: [{ lugar, prof }]. primeira: a primeira partida da sala tem folga. rodada: só no treino. missao: uma de missoes.js.
 * acaso: o que lembraAcaso(), de eventos.js, devolveu da fuga anterior desta turma.
 * solo: uma pessoa, com companheiros do computador. pessoa: o lugar dela. Devolve um objeto simples, que vira JSON. `p.eventos` é a lista do último passo.
 */
export function criaPartida({ semente = 1, modo = 'fase', gente = [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }], primeira = false, rodada = 1, missao = modo === 'treino' ? 'treino' : 'fuga', dificil = false, solo = false, pessoa = null, acaso = null, regra = regraDe(missao, dificil && solo) } = {}) {
  const p = {
    semente, dado: semente | 0, modo, missao: { id: missao, dificil, solo }, regra, dureza: dificil ? DIFICIL.dureza : 1, fogo: null, apagao: false, incendio: criaFogo(), arma: criaArma(), tique: 0, etapa: 'calma', etapaT: 0, prazo: 0, sossego: 0, dobro: GERAL.doisJogadores, M: 1, folga: (primeira ? GERAL.folgaPrimeira : 1) * (dificil ? DIFICIL.folga : 1) * (regra.folga ?? 1),
    van: criaVan(), trava: { resta: 0, rearma: 0, faixa: 0, curva: false },
    luz: { bateria: 'maca', farol: 0, maca: 1, escuro: 0, sirene: false, seta: 0, janela: true },
    caminhao: null, ferida: null, dinheiro: { jogado: 0 }, aviso: null, fim: null, marcos: {},
    amigo: criaAmigo(semente), trancos: [], eventos: [], pendentes: [],
    acaso: criaAcaso(semente, acaso), pessoa,
  };
  if (modo === 'treino') { p.treino = { rodada, tempo: 0, tirou: false }; p.van.v = TREINO.v; }
  p.ferida = criaFerida(dado(p) < 0.5 ? -1 : 1, sorteio(semente));
  criaPolicia(p); criaCoracao(p); criaRastreador(p, primeira); criaRua(p); poeGente(p, gente);
  if (p.treino) p.rastreador.estado = 'foi';
  if (regra.ferida) costurada(p.ferida);
  if (regra.etapa) comecaEtapa(p, regra.etapa);
  if (fechou(p.ferida)) for (const g of p.gente) if (g.func === 'cirurgia') sai(p, g); // não há o que fazer ali
  poeNosPostos(p, pessoa);
  p.eventos = []; p.pendentes = [];
  return p;
}

/** Em algumas missões cada um já abre no seu lugar. A gaze, só se quem opera não é a pessoa: aí cortar e limpar é com ela. */
function poeNosPostos(p, pessoa) {
  for (const g of p.gente) {
    const posto = p.regra.postos?.[g.prof], opera = dono(p, 'cirurgia');
    if (!posto || g.func || posto === 'ferida' && opera?.lugar === pessoa) continue;
    g.x = LUGARES[posto]; usa(p, g);
  }
}

// ---------- ações que acontecem uma vez ----------

const naCabine = g => g.func === 'volante' && g.manda;
/** O que quem não dirige pede pelas teclas, e como isso é dito. */
const PEDIDOS = { freia: { o: 'freia' }, acelera: { o: 'acelera' }, esquerda: { o: 'vira', lado: -1 }, direita: { o: 'vira', lado: 1 }, luz: { o: 'luz' } };
const ACOES = {
  usa, aperta, massagem, tiro, sai: (p, g) => sai(p, g), procura: (p, g, d) => procura(p, g, d.liga === true), manual: (p, g) => manual(p, g),
  farol(p, g) { if (!naCabine(g)) return; p.luz.bateria = p.luz.bateria === 'farol' ? 'maca' : 'farol'; avisa(p, { e: 'bateria', para: p.luz.bateria }); },
  sirene(p, g) { if (!naCabine(g)) return; p.luz.sirene = !p.luz.sirene; avisa(p, { e: 'sirene', ligada: p.luz.sirene }); },
  janela(p, g) { if (g.func !== 'volante' && Math.abs(g.x - LUGARES.parede) > GENTE.alcance) return; p.luz.janela = !p.luz.janela; avisa(p, { e: 'janela', aberta: p.luz.janela }); },
  seta(p, g, d) { if (!naCabine(g) || ![-1, 1].includes(d.lado)) return; p.luz.seta = p.luz.seta === d.lado ? 0 : d.lado; avisa(p, { e: 'seta', lado: p.luz.seta }); },
  pede(p, g, d) { if (d.liga === true && !naCabine(g) && Object.hasOwn(PEDIDOS, d.o)) avisa(p, { e: 'fala', de: g.lugar, ...PEDIDOS[d.o] }); },
  fecha(p, g, d) { if (g.func === 'cirurgia' && g.manda && !g.manual) fecha(p.ferida, d, p.tique, e => avisaFerida(p, e), { F: forca(p.van), M: p.M, folga: p.folga }); },
};

/** Uma ação de alguém. O que a posição ou o estado não permitem é ignorado. */
export function acao(p, lugar, d) {
  const g = quem(p, lugar);
  if (!g?.ligado || p.fim || typeof d?.a !== 'string' || !Object.hasOwn(ACOES, d.a)) return;
  // o evento da ação sai junto com os do próximo passo
  const doPasso = p.eventos;
  p.eventos = p.pendentes;
  gesticulou(p, g, d);
  ACOES[d.a](p, g, d);
  p.eventos = doPasso;
}

// ---------- um passo ----------

const SO_DA_FERIDA = ['pegou', 'escapou', 'vazio', 'salva'];
const avisaFerida = (p, e) => avisa(p, { ...e, x: LUGARES.ferida }, SO_DA_FERIDA.includes(e.e) ? 'cirurgia' : undefined);

function passoVolante(p, maos) {
  const { van, rua, trava } = p, motorista = dono(p, 'volante'), curva = curvaEm(rua, van.z);
  trava.rearma = desce(trava.rearma, PASSO);
  if (motorista) {
    const treino = p.modo === 'treino' ? { cruzeiro: TREINO.v, recupera: TREINO.recupera } : {};
    return passoVan(van, maos(motorista), { tique: p.tique, curva, treme: treme(motorista), ...treino });
  }
  if (trava.resta <= 0) return passoVan(van, NADA, { curva, perde: VAN.semMotorista });
  // a trava segue o meio da faixa por 12 s ou uma curva, e alivia o pé atrás de quem vai devagar
  trava.resta = desce(trava.resta, PASSO);
  if (curva !== 0) trava.curva = true; else if (trava.curva) trava.resta = 0;
  const meio = rua.beco ? 0 : RUA.faixas[trava.faixa], alguem = rua.carros.some(c => c.v < van.v && c.z > van.z && c.z - van.z < VAN.travaLonge && Math.abs(c.x - van.x) < RUA.larguraFaixa / 2);
  passoVan(van, { dir: limita((meio - van.x) * VAN.travaMira - deriva(curva, van.v) / deLado(van.v), -1, 1) }, { curva, perde: alguem ? VAN.freio : VAN.solta });
}

function passoLuz(p) {
  const l = p.luz;
  l.escuro = p.apagao ? LUZ.apagao : desce(l.escuro, PASSO); // a bateria queimada apaga as duas, como o choque
  l.farol = anda(l.farol, p.treino || farolAceso(l) ? 1 : 0, PASSO / LUZ.troca); // na tela dividida não há escolha a fazer: as duas acesas
  l.maca = anda(l.maca, l.bateria === 'maca' && l.escuro <= 0 ? 1 : 0, PASSO / LUZ.troca);
}

function passoDaFerida(p, maos) {
  const opera = dono(p, 'cirurgia'), outro = ajuda(p, 'cirurgia');
  passoFerida(p.ferida, {
    tique: p.tique, F: forca(p.van), trancos: p.trancos, r: () => dado(p), M: p.M, folga: p.folga, treino: p.modo === 'treino',
    opera: opera ? { entrada: maos(opera), manual: opera.manual } : null, ajuda: outro ? { entrada: maos(outro) } : null, treme: opera ? treme(opera) : 0,
  }, e => { avisaFerida(p, e); if (e.e === 'curativo' && p.treino) p.treino.tirou = true; });
}

// ---------- etapas, ganhar e perder ----------

export function comecaEtapa(p, etapa) {
  p.etapa = etapa; p.etapaT = 0; p.prazo = 0;
  etapaDaPolicia(p, etapa);
  if (etapa === 'parada') comecaParada(p);
  if (etapa === 'corrida' && querPosto(p)) poePosto(p, p.regra.posto ?? GERAL.corrida);
  avisa(p, { e: 'etapa', etapa });
}

function acaba(p, ganhou, motivo) {
  if (p.fim) return;
  p.fim = { ganhou, motivo };
  avisa(p, { e: 'fim', ganhou, motivo });
}

function passoEtapas(p) {
  if (p.fim) return;
  p.etapaT += PASSO;
  if (p.treino) { if (!p.treino.tirou) p.treino.tempo += PASSO; return; }
  if (p.policia.cerco >= 1) return acaba(p, false, 'cerco');
  if (p.ferida.perdido >= 1 || p.coracao.gasto >= 1) return acaba(p, false, 'coracao');
  const dura = { calma: GERAL.calma * (p.M > 1 ? GERAL.calmaCom2 : 1), respiro: GERAL.respiro }[p.etapa];
  if (dura) p.prazo += PASSO / dura; // guarda a fração, para a conta não pular quando alguém cai
  if (p.missao.id !== 'fuga') { // uma situação só, até fazer tudo o que ela pede
    if (querPosto(p)) return passoPosto(p);
    if (metasDe(p).every(m => m.feita)) acaba(p, true, 'meta');
    return;
  }
  if (p.etapa === 'calma' && fechou(p.ferida)) p.sossego += PASSO;
  if (p.etapa === 'calma' && (p.prazo >= 1 || p.sossego >= GERAL.sossego)) comecaEtapa(p, 'bipe');
  else if (p.etapa === 'bipe' && p.rastreador.estado === 'foi') comecaEtapa(p, 'respiro');
  else if (p.etapa === 'respiro' && p.prazo >= 1) comecaEtapa(p, 'parada');
  else if (p.etapa === 'parada' && p.coracao.estado === 'bate') comecaEtapa(p, 'corrida');
  else if (p.etapa === 'corrida') passoPosto(p);
}

const querPosto = p => MISSOES[p.missao.id].metas.includes('posto');

/** Com a bala fora e sem rastreador, a van entra sozinha. Se falta algo, passa direto e segue até o próximo. */
function passoPosto(p) {
  if (p.aviso) { p.aviso.t -= PASSO; if (p.aviso.t <= 0) p.aviso = null; }
  if (p.van.z < p.rua.posto.z) return;
  const [fora, todas] = balas(p.ferida), falta = [fora < todas && 'bala', p.missao.id === 'fuga' && p.rastreador.estado !== 'foi' && 'rastreador'].filter(Boolean);
  if (!falta.length) return acaba(p, true, 'posto');
  p.aviso = { falta, t: GERAL.aviso };
  avisa(p, { e: 'posto', falta });
  poePosto(p, GERAL.postoSeguinte);
}

/** O que vai para a tela do fim e para o registro. */
export function resumo(p) {
  const { total } = DINHEIRO, { jogado } = p.dinheiro;
  return {
    ...p.fim, missao: p.missao.id, dificil: p.missao.dificil, solo: p.missao.solo, metas: metasDe(p), derrubadas: p.policia.derrubadas, tempo: Math.round(p.tique * PASSO), dinheiro: { saiu: total, jogado, chegou: p.fim?.ganhou ? total - jogado : 0 },
    balas: p.ferida.tiradas, choques: p.coracao.feitos, gente: p.gente.map(g => ({ lugar: g.lugar, prof: g.prof })),
  };
}

/** 1/60 s. entradas[lugar] = { dir, acel, anda, segura, esq, dirMao, mira, nivel }. Sempre nesta ordem, para a mesma semente dar a mesma partida. */
export function passo(p, entradas = {}) {
  p.eventos = p.pendentes; p.pendentes = [];
  if (p.fim && !p.missao.solo) return; // sozinho, a cena ainda anda um pouco depois do fim
  p.tique++;
  p.trancos = [];
  const maos = g => g.ligado && entradas[g.lugar] ? { ...NADA, ...entradas[g.lugar] } : NADA;
  passoVolante(p, maos);
  passoRua(p);
  passoCaminhao(p);
  passoLuz(p);
  passoPolicia(p);
  passoGente(p, maos);
  passoArma(p);
  passoFogo(p);
  passoDaFerida(p, maos);
  passoRastreador(p, maos);
  passoCoracao(p, maos);
  passoEtapas(p);
  passoAcaso(p, maos);
  passoAmigo(p);
  for (const { e, etapa } of p.eventos) if (MARCOS.has(e)) p.marcos[etapa ?? e] ??= Math.round(p.tique * PASSO);
}
