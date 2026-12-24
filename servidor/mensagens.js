// O que chega do navegador. Nada daqui para dentro confia no que veio: tipo errado descarta, número fora da faixa é cortado.
import { TELA } from '../regras/numeros.js';

export const LIMITES = {
  json: 2048, sinal: 8192, voz: 1024, // bytes. O acerto da voz direta não cabe em 2 KB
  porSegundo: 60, rajada: 120,        // de cada tipo. Rajada: a rede engasga e solta tudo de uma vez, e isso não é abuso
  chaves: 20,
  vel: 50,                            // da ponta da pinça, em raios da ferida por segundo
};
const ACOES = new Set(['usa', 'sai', 'procura', 'manual', 'farol', 'sirene', 'janela', 'seta', 'fecha', 'aperta', 'massagem', 'tiro', 'pede']);
const PEDIDOS = new Set(['freia', 'acelera', 'esquerda', 'direita', 'luz']);
const PROFS = new Set(['moto', 'cir', 'ati']);

const corta = (x, a, b) => Math.max(a, Math.min(b, x));
class Torto extends Error {}
const exige = (certo, x) => { if (!certo) throw new Torto(); return x; };
const numero = (x, a, b) => corta(exige(Number.isFinite(x), x), a, b);
const inteiro = (x, a, b) => Math.trunc(numero(x, a, b));
const eixo = x => Math.sign(numero(x, -1, 1));
const sim = x => exige(typeof x === 'boolean', x);
const chave = x => typeof x === 'string' && /^[0-9a-f]{32}$/.test(x);
const ponto = (x, [a, b], [c, d]) => exige(Array.isArray(x) && x.length === 2, x) && [numero(x[0], a, b), numero(x[1], c, d)];

const FORMAS = {
  entra: m => ({
    ...(m.sala === undefined || m.sala === null ? {} : { sala: exige(typeof m.sala === 'string', m.sala).trim().toUpperCase().slice(0, 12) }),
    chaves: exige(Array.isArray(m.chaves), m.chaves).slice(0, LIMITES.chaves).filter(chave),
    ...(chave(m.minha) ? { minha: m.minha } : {}), // a conexão desta mesma página caiu: o lugar é dela, sem esperar a velha morrer
  }),
  prof: m => ({ p: exige(PROFS.has(m.p), m.p) }),
  pronto: m => sim(m.mic) ? { mic: true, piso: numero(m.piso, -120, 0), grito: numero(m.grito, -120, 0) } : { mic: false },
  carga: m => ({ pronta: sim(m.pronta) }),
  comeca: () => ({}), denovo: () => ({}), sala: () => ({}),
  e: m => ({
    n: inteiro(m.n, 0, 2 ** 40), dir: eixo(m.dir), acel: eixo(m.acel), anda: eixo(m.anda), segura: sim(m.segura), esq: sim(m.esq), dirMao: sim(m.dirMao),
    mira: ponto(m.mira, [0, TELA.largura], [0, TELA.altura]), nivel: inteiro(m.nivel, 0, 3), visto: numero(m.visto, 0, 2 ** 40), doi: m.doi !== undefined && sim(m.doi),
    ...(m.faz === undefined ? {} : { faz: sim(m.faz) }), ...(m.feito === undefined ? {} : { feito: numero(m.feito, 0, 1) }),
  }),
  a: m => ({
    a: exige(ACOES.has(m.a), m.a),
    ...(m.p === undefined ? {} : { p: ponto(m.p, [-TELA.largura, TELA.largura], [-TELA.largura, TELA.largura]) }),
    ...(m.v === undefined ? {} : { v: ponto(m.v, [-LIMITES.vel, LIMITES.vel], [-LIMITES.vel, LIMITES.vel]) }),
    ...(m.k === undefined ? {} : { k: numero(m.k, 0, 2 ** 40) }),
    ...(m.lado === undefined ? {} : { lado: exige(m.lado === 1 || m.lado === -1, m.lado) }),
    ...(m.liga === undefined ? {} : { liga: sim(m.liga) }),
    ...(m.o === undefined ? {} : { o: exige(PEDIDOS.has(m.o), m.o) }),
    ...(m.alvo === undefined ? {} : { alvo: m.alvo === null ? null : inteiro(m.alvo, 0, 2 ** 40) }), ...(m.passa === true ? { passa: true } : {}),
    ...(m.roda === undefined ? {} : { roda: sim(m.roda) }),
  }),
  sinal: m => ({ para: exige([0, 1, 2].includes(m.para), m.para), d: exige(m.d !== null && typeof m.d === 'object' && !Array.isArray(m.d), m.d) }),
};

/** Do texto para uma mensagem limpa. null: descarta. 'grande': derruba a conexão. */
export function le(texto) {
  const tamanho = Buffer.byteLength(texto);
  if (tamanho > LIMITES.sinal) return 'grande';
  let m;
  try { m = JSON.parse(texto); } catch { return tamanho > LIMITES.json ? 'grande' : null; }
  if (tamanho > LIMITES.json && m?.t !== 'sinal') return 'grande';
  if (m === null || typeof m !== 'object' || typeof m.t !== 'string' || !Object.hasOwn(FORMAS, m.t)) return null;
  try { return { t: m.t, ...FORMAS[m.t](m) }; } catch (erro) { if (erro instanceof Torto) return null; throw erro; }
}

/** Um balde por tipo de mensagem, que enche a cada uma e esvazia com o tempo. agora: segundos. */
export function criaLimite(agora) {
  const baldes = new Map();
  return tipo => {
    const t = agora(), b = baldes.get(tipo) ?? { cheio: 0, em: t };
    const cheio = Math.max(0, b.cheio - (t - b.em) * LIMITES.porSegundo) + 1;
    baldes.set(tipo, { cheio, em: t });
    return cheio <= LIMITES.rajada;
  };
}
