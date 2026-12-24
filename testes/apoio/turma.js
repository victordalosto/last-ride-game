// Partidas e treinos jogados por robôs, sem rede. É o que as tabelas de `npm run partidas` e `npm run treinos` repetem centenas de vezes.
import { PASSO, BALA, SOLO } from '../../regras/numeros.js';
import { criaPartida, passo, acao, resumo, desliga, religa } from '../../regras/partida.js';
import { visao, eventosDe } from '../../regras/visao.js';
import { forca } from '../../regras/van.js';
import { sorteio } from '../../regras/sorteio.js';
import { criaCompanheiro, POR_SEGUNDO } from '../../publico/companheiro/companheiro.js';
import { SOLTAS } from '../../publico/companheiro/mente.js';

const PROFS = ['moto', 'cir', 'ati'], CADA = Math.round(1 / PASSO / POR_SEGUNDO);
const FALA = { demora: 1.0, varia: 0.35 }; // de um pedido até o outro começar a fazer
const SOZINHO = { demora: 0.25, varia: 0.08 }; // uma pessoa só, uma mão em cada: não precisa falar, mas os olhos têm de trocar de lado
const COM_COMPANHEIROS = { demora: SOLO.ouve[0], varia: SOLO.ouve[1] };  // a fala de quem joga sozinho com o computador
const CONTA = new Set(['abriu', 'ponto', 'estourou', 'rodou', 'jogou', 'tiro', 'acertou', 'fogo', 'apagou', 'apagao', 'espetada', 'escapou', 'pegou', 'caiu', 'erro', 'escorregou', 'desviou', 'trinca', 'beco', 'notas', 'choque', 'nada', 'curto', 'lataria', 'posto', 'tranco', 'vazio']);

/** A chance de entender quem falou: cai com a distância, a parede e o barulho, que já estão no volume da voz dele na visão. */
export const entende = (v, de) => { const o = v.outros.find(g => g.lugar === de); return o ? Math.min(0.98, 0.55 + 0.9 * o.voz.vol) : 0; };

/**
 * Os robôs jogam a partida p enquanto segue() deixar. fala: quanto demora entre dizer e o outro fazer. ouviu(v, de): se entendeu.
 * fixas: as teclas de quem não é robô. cada(teclas): depois de cada passo. Devolve quantas vezes cada coisa aconteceu, com o porquê: `espetada.puxou`.
 */
function jogam(p, robos, { segue, fala, ouviu, rnd, pode = () => true, fixas = {}, cada, escuta, chega = (f, demora) => [{ f, demora }] }) {
  const evs = robos.map(() => []), teclas = { ...fixas }, quantos = {}, soma = k => { quantos[k] = (quantos[k] ?? 0) + 1; }; let agenda = [], ar = [];
  while (segue()) {
    if (p.tique % CADA === 0) {
      const t = p.tique * PASSO, vs = robos.map(r => visao(p, r.lugar));
      for (const f of ar.filter(x => x.em <= t)) robos.forEach((r, i) => { if (i === f.de) return; const foi = ouviu(vs[i], robos[f.de].lugar); escuta?.(t, f, i, foi); if (foi) r.ouve({ ...f.f, demorou: t - f.disse }); });
      ar = ar.filter(x => x.em > t);
      robos.forEach((r, i) => {
        const q = r.ve(vs[i], evs[i]); evs[i] = []; teclas[r.lugar] = q.teclas;
        for (const a of q.acoes) if (pode(a)) agenda.push({ lugar: r.lugar, em: a.em ?? 0, a });
        for (const f of q.falas) { for (const { f: dita, demora } of chega(f, fala.demora + fala.varia * (2 * rnd() - 1), r.lugar)) ar.push({ de: i, disse: t, em: t + demora, f: dita }); soma('fala.' + f.o); }
      });
    }
    agenda = agenda.filter(x => { if (x.em > p.tique) return true; acao(p, x.lugar, x.a); return false; });
    passo(p, teclas);
    robos.forEach((r, i) => evs[i].push(...eventosDe(p, r.lugar)));
    for (const e of p.eventos) if (CONTA.has(e.e)) { soma(e.e); if (e.por ?? e.tipo) soma(`${e.e}.${e.por ?? e.tipo}`); }
    cada?.(teclas);
  }
  return quantos;
}

const PELAS_TECLAS = { freia: () => 'freia', acelera: () => 'acelera', luz: () => 'luz', vira: f => f.lado < 0 ? 'esquerda' : 'direita' }, CLICADAS = new Set(['desenho', 'numero']);
/** Quem joga sozinho não fala: pede pelas teclas, por um instante, e pergunta ou responde com um clique. O resto, os companheiros não ouvem. */
function semVoz(f, demora) {
  if (CLICADAS.has(f.o)) return [{ f, demora }];
  const que = PELAS_TECLAS[f.o]?.(f);
  return que ? [true, false].map(liga => ({ f: { o: 'pede', que, liga }, demora: SOLO.obedece + (liga ? 0 : 0.8) })) : [];
}

/**
 * O que quem opera sente. manobras: quantas vezes a van fez força de verdade. pegadas: a cada vez que a bala veio na pinça, se a van
 * manobrou com ela presa, e como acabou: 'salva', ou o porquê de ter caído.
 */
function criaOlheiro() {
  const o = { manobras: 0, pegadas: [] }; let forte = 0, calmo = 1, nesta = false, pegada = null;
  return Object.assign(o, {
    olha(p) {
      const f = Math.hypot(...forca(p.van)) > 1.5 * BALA.atrito;
      forte = f ? forte + PASSO : 0; calmo = f ? 0 : calmo + PASSO;
      if (f && forte >= 0.1 && !nesta) { nesta = true; o.manobras++; if (pegada) pegada.manobrou = true; }
      if (calmo > 0.4) nesta = false;
      for (const e of p.eventos) {
        if (e.e === 'pegou') o.pegadas.push(pegada = { manobrou: nesta, acabou: null });
        else if (pegada && ['escapou', 'espetada', 'salva'].includes(e.e)) { pegada.acabou = e.por ?? e.e; pegada = null; }
      }
    },
  });
}

/** Quanto demorou cada parte da cirurgia, em segundos: { corte, bala, costura }, e as da segunda bala com 2 no fim. */
function criaCronometro(p) {
  const partes = {}; let nome = 'corte', desde = 0;
  return { partes, olha() { const f = p.ferida, agora = f.parte === 'pronta' ? null : f.parte + (f.qual > 1 ? '2' : ''); if (agora === nome) return; if (nome && !(nome in partes)) partes[nome] = p.tique * PASSO - desde; nome = agora; desde = p.tique * PASSO; } };
}

/** Uma letra para cada coisa que se faz: V volante, C cirurgia, a segura junto, R caixinha, P porta, M massagem, A arma, F fogo, L manual, $ dinheiro, > andando, . livre */
const letra = g => g.func ? g.manda ? { volante: 'V', cirurgia: 'C', caixinha: 'R', porta: 'P', massagem: 'M', arma: 'A', fogo: 'F' }[g.func] : 'a' : g.manual ? 'L' : g.naMao === 'maco' ? '$' : g.naMao === 'extintor' ? 'F' : g.naMao || g.fazendo ? 'R' : g.andando ? '>' : '.';

/**
 * Uma fuga inteira. queda: { func, por }: a primeira pessoa que passar 3 s nesta função cai da conexão por este tempo.
 * Com dois, a partida para enquanto só há um, como no servidor.
 * missao, dificil, solo: como quem joga sozinho. parada: o lugar de uma pessoa que não toca em nada; os outros são os companheiros dela.
 * dela: { lugar, habilidade }, uma pessoa que joga assim, sem voz, com os companheiros de verdade nos outros lugares.
 */
export function jogaPartida({ semente = 1, pessoas = 3, habilidade = 0.85, primeira = false, manias = [], ate = 1200, queda = null, missao, dificil = false, solo = false, parada = null, dela = null, olha, escuta } = {}) {
  const pessoa = parada ?? dela?.lugar ?? null, gente = PROFS.slice(0, pessoas).map((prof, lugar) => ({ lugar, prof })), p = criaPartida({ semente, gente, primeira, missao, dificil, solo, pessoa }), rnd = sorteio(semente + 7919);
  const robos = gente.filter(g => g.lugar !== parada).map(g => criaCompanheiro({ lugar: g.lugar, habilidade: g.lugar === dela?.lugar ? dela.habilidade : habilidade, semente: semente * 31 + g.lugar + 1, manias, chefe: () => g.lugar === pessoa ? null : pessoa })), cronometro = criaCronometro(p);
  const linhas = gente.map(() => ''), conta = gente.map(() => ({})), naCalma = { soDirige: 0 }, olheiro = criaOlheiro(); let caido = null, naFuncao = 0, naCirurgia = null;
  const quantos = jogam(p, robos, {
    rnd, fala: solo ? COM_COMPANHEIROS : FALA, escuta, segue: () => !p.fim && p.tique * PASSO < ate, ouviu: (v, de) => solo || rnd() < entende(v, de), chega: (f, demora, de) => de === dela?.lugar ? semVoz(f, demora) : [{ f, demora }], fixas: parada === null ? {} : { [parada]: SOLTAS },
    cada(teclas) {
      olha?.(p, robos); cronometro.olha();
      if (queda && !caido) {
        const g = p.gente.find(x => x.func === queda.func && x.manda); naFuncao = g ? naFuncao + PASSO : 0;
        if (naFuncao > 3) { caido = { lugar: g.lugar, volta: p.tique * PASSO + (pessoas > 2 ? queda.por : 0) }; desliga(p, g.lugar); teclas[g.lugar] = undefined; }
      } else if (caido && p.tique * PASSO >= caido.volta) { religa(p, caido.lugar); caido.volta = Infinity; }
      p.gente.forEach((g, i) => { const l = letra(g), c = conta[i][p.etapa] ??= { total: 0, livre: 0, treme: 0 }; c.total++; if (l === '.') c.livre++; if (g.func && g.cansaco[g.func === 'porta' ? 'caixinha' : g.func] > 1) c.treme++; if (p.tique % 120 === 0) linhas[i] += l; });
      if (p.etapa === 'calma' && p.gente.every(g => g.func === 'volante' || letra(g) === '.')) naCalma.soDirige += PASSO;
      if (!p.ferida.tiradas) olheiro.olha(p); else naCirurgia ??= { manobras: olheiro.manobras, dura: p.tique * PASSO };
    },
  });
  return { semente, caiu: caido !== null, ...resumo(p), motivo: p.fim?.motivo ?? 'tempo', etapa: p.etapa, naEtapa: p.etapaT, marcos: p.marcos, perdido: p.ferida.perdido, linhas, conta, quantos, naCalma, naCirurgia, partes: cronometro.partes, pegadas: olheiro.pegadas };
}

/** Uma rodada de treino. sozinho: uma pessoa só, uma mão em cada lado da tela. Sem ninguém operar (manias: ['bala']), mede só a rua. */
export function jogaTreino({ semente = 1, rodada = 1, habilidade = 0.85, sozinho = false, manias = [], ate = 150, olha, escuta } = {}) {
  const p = criaPartida({ semente, modo: 'treino', rodada, gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }] }), rnd = sorteio(semente + 7919), cronometro = criaCronometro(p);
  const robos = [0, 1].map(lugar => criaCompanheiro({ lugar, habilidade, semente: semente * 31 + lugar + 1, manias })), olheiro = criaOlheiro();
  const quantos = jogam(p, robos, {
    rnd, fala: sozinho ? SOZINHO : FALA, escuta, segue: () => !p.treino.tirou && p.tique * PASSO < ate, ouviu: () => rnd() < 0.97, pode: a => a.a === 'fecha',
    cada() { olha?.(p, robos); if (!p.ferida.tiradas) olheiro.olha(p); cronometro.olha(); },
  });
  return { semente, tirou: p.treino.tirou, tempo: p.treino.tempo, partes: cronometro.partes, quantos, manobras: olheiro.manobras, pegadas: olheiro.pegadas, dura: p.tique * PASSO };
}
