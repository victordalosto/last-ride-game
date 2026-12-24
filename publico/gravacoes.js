// As gravações do jogo: que arquivo de sons/ toca em cada som, e com que volume. Para trocar uma, ponha outro MP3 no lugar, com o mesmo nome.
// O som que não está aqui, ou cujo arquivo não chegou, sai feito por código, em som.js.
import { TABLET } from '../regras/numeros.js';
import { busca as insiste } from './busca.js';
import { ASSUME, FALAS, ONDE, textoDaFala } from './falas.js';

const variacoes = (arq, quantos) => quantos ? Array.from({ length: quantos }, (_, i) => `${arq}-${i + 1}`) : [arq], LADOS = [{ lado: -1 }, { lado: 1 }];

// ---------- os barulhos ----------

/**
 * arq: em sons/, sem o .mp3. quantos: se há variações, elas são -1, -2, -3..., e nunca toca a mesma duas vezes seguidas. db: quanto sobe ou
 * desce na mesa. vol: 0..1, pela força do que aconteceu. t: quantos segundos depois. afina: mais rápido e mais agudo.
 * lado: de onde vem, e passa: para onde vai. fixo: sem a pequena diferença de tom que cada um tem a cada vez.
 * abaixa: [[de, até]], quando o volume cai para alguém falar por cima.
 */
const um = (arq, quantos, db, mais) => [{ arq, quantos, db, ...mais }];
/** Os nomes são os de SONS, em som.js, e recebem as mesmas opções. Cada um devolve o que tocar. */
export const GRAVADOS = {
  // rua
  tranco: ({ forca = .5 }) => forca < .42 ? um('van/tranco-leve', 2, 4.5, { vol: .6 + forca }) : um('van/tranco-forte', 3, 5.5, { vol: Math.min(1, .35 + forca) }),
  range: () => um('van/range', 2, -2.5), batida: () => um('van/batida', 2, 3), raspa: () => um('van/raspa', 2, -.5), vuum: ({ lado = 1 }) => um('van/vuum', 3, .5, { passa: lado }), pneu: () => um('van/pneu', 3, -6),
  encontrao: ({ forca = .5, pesado }) => pesado ? um('policia/encontrao-pesado', 2, 2) : um('policia/encontrao', 3, 5.5, { vol: .45 + .6 * forca }),
  ronco: ({ lado = 0 }) => um('policia/ronco', 2, -2, { lado: lado * .85 }), rodopio: () => um('policia/rodopio', 2, -.5), somem: () => um('policia/somem', 0, -5), sirenada: () => um('policia/sirenada', 4, -1),
  vidro: () => um('van/vidro', 2, 8.5), beco: ({ sai }) => um('van/beco', 0, -4, { afina: sai ? 1.2 : 1 }),
  // ferida
  espetada: () => um('ferida/espetada', 2, 0), plip: () => um('ferida/escapou', 2, 2), abre: () => um('ferida/abre', 2, -2),
  pinca: () => um('ferida/pinca', 2, 7), vazio: () => um('ferida/vazio', 0, 1.5), bandeja: () => um('ferida/bandeja', 3, 7), gaze: () => um('ferida/gaze', 2, -6), curativo: () => um('ferida/curativo', 0, -2), ponto: () => um('ferida/ponto', 2, -1.5),
  arrebenta: ({ n = 1 }) => Array.from({ length: n }, (_, i) => um('ferida/arrebenta', 0, 5.5, { t: i * .08, afina: 1 + .07 * i })[0]),
  // arma. Recarregar é a soma das partes, para caber no tempo de cada um
  tiro: () => um('arma/tiro', 3, 6), seco: () => um('arma/seco', 0, 1.5), chumbo: () => um('arma/chumbo', 3, -2.5), furaPneu: () => um('arma/fura-pneu', 2, 4.5), pistola: () => um('arma/pistola', 3, 1),
  recarrega: ({ dura = 1.5 }) => [um('arma/cano-abre', 0, 2.5), um('arma/cartuchos-caem', 0, -.5, { t: .1 * dura }), um('arma/cartucho-entra', 2, 2, { t: .4 * dura }), um('arma/cartucho-entra', 2, 2, { t: .6 * dura }), um('arma/cano-fecha', 0, 4, { t: .88 * dura })].flat(),
  // fogo e gente
  incendio: () => um('fogo/incendio', 2, 1.5), vapor: () => um('fogo/vapor', 0, 4.5), apagao: () => um('fogo/apagao', 0, 0), queda: () => um('van/queda', 2, 2),
  // rastreador. O clac desce um pouco a cada dente
  achou: () => um('rastreador/achou', 0, -1.5), nada: () => um('rastreador/nada', 2, -.5), botao: () => um('rastreador/botao', 0, 2), clac: ({ n = 1 }) => um('rastreador/clac', 2, 0, { afina: [1.3, 1.15, 1, .86][n - 1] ?? 1 }),
  solta: () => um('rastreador/solta', 0, 3), embaralha: () => um('rastreador/embaralha', 0, 2), tum: () => um('rastreador/gruda', 0, 4), lataria: () => um('rastreador/lataria', 2, 7.5), arranca: () => um('rastreador/arranca', 0, -3),
  porta: ({ fecha }) => fecha ? um('van/porta-fecha', 0, 1) : um('van/porta-abre', 0, -1),
  // coração. A massagem fora de hora continua com o som dela, para não se confundir com a certa
  massagem: ({ boa = true }) => boa ? um('coracao/massagem', 2, 4.5) : null, choque: ({ ok = true }) => ok ? um('coracao/choque', 2, 2.5) : um('coracao/choque-falhou', 0, 2.5),
  // dinheiro, luz e cabine
  papel: () => um('dinheiro/papel', 0, -4.5), notas: () => um('dinheiro/notas', 2, 3), chave: () => um('van/chave', 0, 3.5), janelinha: () => um('van/janelinha', 0, 1), trava: () => um('van/trava', 0, -2.5), desliga: () => um('van/desliga', 0, -.5),
  // abertura
  explosao: () => um('abertura/explosao', 0, 5.5), alarme: () => um('abertura/alarme', 0, -5.5, { fixo: true }), corre: () => um('abertura/corre', 2, 4), arrancada: () => um('abertura/arrancada', 0, -3), trilha: ({ abaixa }) => um('abertura/trilha', 0, -4.5, { fixo: true, abaixa }),
  // menus. Os botões soam como as coisas da van. parte: bate a porta e arranca. chega e saiu: alguém entra na sala, alguém vai embora
  toque: () => um('rastreador/botao', 0, 6), escolhe: () => um('van/chave', 0, 1.5), cartao: () => um('dinheiro/papel', 0, 2), volta: () => um('van/janelinha', 0, 0), chega: () => um('van/porta-abre', 0, -4), saiu: () => um('van/porta-fecha', 0, -7),
  parte: () => [um('van/porta-fecha', 0, -1), um('abertura/arrancada', 0, -3, { t: .3 })].flat(),
};
const giro = v => { const marcha = Math.floor(v / 6.5); return 36 + (v / 6.5 - marcha) * 30 + marcha * 5; };
/** Os que não param. ganho: com volume 1. afina: pela velocidade, em m/s; o motor sobe e troca de marcha. vozes: quantas sirenes, cada uma num tom. */
export const LACOS_GRAVADOS = {
  motor: { ganho: 2.8, afina: v => giro(v) / 54 }, rua: { ganho: 3.7, afina: v => .75 + v / 60 }, vento: { ganho: 6.7 }, sirenes: { ganho: 9, vozes: [1, 1.07, .93] }, roubada: { ganho: 2.5 }, chamas: { ganho: 5 }, jato: { ganho: 2.5 },
  lamina: { ganho: .6, afina: fora => 1 + .35 * Math.min(1, fora) },
};

// ---------- a trilha dos menus ----------

/** "Chase Pulse", de Kevin MacLeod (incompetech.com), licença CC BY 4.0: um trecho, em laço. volta: de onde até onde ele se repete, em segundos. */
export const MUSICA = { arq: 'menu/perseguicao', volta: [.15, 60.15], ganho: 1.7 };
/** Quanto se ouve em cada tela. musica: 0 a 1. abafa: os agudos acima disto somem, para a conversa ficar por cima. sirene: as viaturas lá longe, e corte: os agudos delas. */
export const MESAS = {
  menu: { musica: 1, abafa: 20000, sirene: .22, corte: 1000 }, missoes: { musica: 1, abafa: 20000, sirene: .5, corte: 1700 }, sala: { musica: .26, abafa: 1700, sirene: 0 }, teste: { musica: 0, abafa: 400, sirene: 0 },
};
/** A viatura que passa rente a quem olha: a partir de `longe` metros ela cresce, e em `rente` está cheia. dobra: quanto a sirene muda de tom chegando e indo embora. */
export const SIRENE = { longe: 6, rente: 2.4, cheia: 2.8, corte: 9000, dobra: .008, tons: [1, 1.06] };

// ---------- o amigo ----------

/** O fim do nome de cada arquivo em sons/amigo, por tipo. A regra manda o tipo e a posição na lista. Quantas há de cada um está em AMIGO.falas, em numeros.js. */
const AMIGO_DIZ = {
  gemido: '1 2 3 4 5 6 ofegante 7 8 meu-deus 9 doi-doi 10 11 12 13 14 15 16 ta-doendo minha-barriga agua que-dor 17 18',
  'gemido-forte': '1 2 3 4 5 6 7 8 9 meu-deus 10',
  grito: '1 2 3 4 5 6 7 8 9 cuidado ai-nao pegou-no-osso 10 11 para',
  corte: 'devagar ta-cortando avisa-antes ta-gelado ta-afiado cade-a-anestesia',
  bala: 'tira-logo 1 ta-puxando vai-vai achou',
  ponto: '1 2 3 4 de-novo falta-muito 5 6 7 8',
  alivio: 'saiu saiu-rindo tava-dentro-de-mim obrigado de-lembranca',
  fechou: 'gracas-a-deus ficou-torto pedir-musica',
  abriu: 'abriu-tudo meus-pontos',
  tranco: 'devagar olha-o-buraco 1 passa-em-cima-de-todos minhas-costas 2 vou-vomitar quem-ta-dirigindo 3 4 5',
  tiro: 'que-foi-isso e-tiro meu-ouvido em-mim-nao',
  fogo: 'que-cheiro-e-esse to-amarrado abre-a-janela me-tira-daqui',
  apaga: 'ta-ficando-escuro fala-pra-minha-mae meu-peito',
  voltou: 'o-que-eu-perdi vi-minha-vo ja-chegou to-vivo',
  drama: 'ai-meu-coracao-1 ai-meu-coracao-2 ai-meu-coracao-3 vendo-a-luz fala-pra-minha-mae doi-ate-o-cabelo nao-sinto-as-pernas so-vim-pela-carona minha-parte-e-maior novo-e-bonito eu-mato-voces faz-concurso nossa-senhora pagar-o-celular nunca-mais-assalto fecha-essa-janela ja-acabou avisa-no-trabalho salva-o-dinheiro diz-pra-jessica adeus-mundo-cruel nem-no-videogame salgadinho coracao-do-outro-lado',
  mesa: 'voce-e-medico lavou-a-mao cocega ta-feio',
  ganhou: 'nao-me-faz-rir eu-to-vivo posso-desmaiar',
  cercou: 'agora-ferrou eu-falei',
};
export const doAmigo = Object.fromEntries(Object.entries(AMIGO_DIZ).map(([o, nomes]) => [o, nomes.split(' ').map(n => `amigo/${o}-${n}`)]));
/** db: quanto sobe ou desce na mesa. quando: ele responde ao que aconteceu, e não em cima. grita: ouve-se de mais longe. feito: o som por código que entra no lugar se o arquivo não veio. */
export const JEITO = {
  gemido: { db: 2.5, feito: 'gemido' }, 'gemido-forte': { db: -4, feito: 'gemido' }, grito: { db: 1, quando: .03, grita: true, feito: 'grito' }, abriu: { db: 0, quando: .1, grita: true, feito: 'grito' }, tranco: { db: 0, quando: .12, grita: true, feito: 'grito' }, alivio: { db: 0, quando: .7, feito: 'respira' },
  fechou: { db: 0, quando: .8 }, fogo: { db: 0, quando: .9 }, tiro: { db: 0, quando: .5 }, bala: { db: 0, quando: .15 }, ponto: { db: -1 }, apaga: { db: 1, quando: .3 }, voltou: { db: 0, quando: .3, feito: 'respira' }, ganhou: { db: 0, quando: .9 }, cercou: { db: 0, quando: .9 },
};

// ---------- os companheiros ----------

const PASTA = { moto: 'motorista', cir: 'cirurgiao', ati: 'atiradora' };
/** O nome do arquivo de uma frase: sem acento, em minúsculas e com hífen. */
export const apelido = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** O que mais se repete tem mais de uma gravação: -1, -2, -3. */
export const VARIAS = { segura: 3, 'vai-reto': 2, 'menos-uma': 2, 'viatura-na-esquerda': 2, 'viatura-na-direita': 2 };
/** O que tocar, em ordem, quando alguém desta profissão diz isto: [[arquivo, quantos há]]. "Polvo bravo: 3." são dois. */
export function daFala(prof, e) {
  const texto = textoDaFala(e); if (!texto || !PASTA[prof]) return [];
  const partes = e.o === 'numero' ? [apelido(texto.replace(/:.*/, '')), `e-o-${e.n}`] : [apelido(texto)];
  return partes.map(n => [`${PASTA[prof]}/${n}`, VARIAS[n] ?? 0]);
}
/** Tudo o que se diz num balão, um evento de cada. */
export const TUDO_QUE_SE_DIZ = Object.keys(FALAS).flatMap(o => ({
  vira: LADOS, vou: LADOS, viatura: [...LADOS, { lado: 0 }], desenho: TABLET.map(des => ({ des })), numero: TABLET.flatMap(des => TABLET.map((_, i) => ({ des, n: i + 1 }))),
  fogo: [...Object.keys(ONDE), 'van'].map(onde => ({ onde })), assumo: [...Object.keys(ASSUME), '?'].map(onde => ({ onde })),
}[o] ?? [{}]).map(e => ({ e: 'fala', o, ...e })));
export const vozesDe = prof => [...new Set(TUDO_QUE_SE_DIZ.flatMap(e => daFala(prof, e)).flatMap(([arq, n]) => variacoes(arq, n)))];

// ---------- trazer ----------

/** Todos os arquivos que um som pode tocar. */
export const arquivosDe = (nome, op = {}) => (GRAVADOS[nome]?.(op) ?? []).flatMap(q => variacoes(q.arq, q.quantos));
const OPCOES = { tranco: [{ forca: .3 }, { forca: 1 }], encontrao: [{}, { pesado: true }], porta: [{}, { fecha: true }], choque: [{}, { ok: false }] };
export const BARULHOS = [...new Set(Object.keys(GRAVADOS).flatMap(n => (OPCOES[n] ?? [{}]).flatMap(op => arquivosDe(n, op))))].filter(a => !a.startsWith('abertura/'));
export const LACOS_ARQ = Object.keys(LACOS_GRAVADOS).map(n => 'lacos/' + n), VOZ_DO_AMIGO = Object.values(doAmigo).flat();

/** Onde o som começa de verdade: o MP3 traz um pouquinho de silêncio na frente, e cada navegador corta um tanto. */
export function comeco(b) {
  const d = b.getChannelData(0); let pico = 0; for (let i = 0; i < d.length; i += 3) pico = Math.max(pico, Math.abs(d[i]));
  let i = 0; while (i < d.length && Math.abs(d[i]) < pico * .012) i++; return Math.max(0, i / b.sampleRate - .002);
}

/**
 * Traz e guarda os arquivos. abre(bytes): vira AudioBuffer. Os barulhos ficam prontos na memória; as vozes, que são muitas e tocam uma vez ou
 * outra, ficam como vieram e só abrem na hora.
 */
export function criaGravacoes({ busca = arq => insiste(`/sons/${arq}.mp3`).then(r => r.ok ? r.arrayBuffer() : null), abre }) {
  const crus = new Map(), prontas = new Map(), ultima = new Map(); // crus: arquivo -> promessa dos bytes. prontas: { b, de }
  const cru = arq => { if (!crus.has(arq)) crus.set(arq, Promise.resolve(busca(arq)).catch(() => null).then(x => { if (!x) crus.delete(arq); return x; })); return crus.get(arq); };
  const vira = async arq => { const x = await cru(arq); if (!x) return null; const b = await abre(x.slice(0)).catch(() => null); return b && { b, de: comeco(b) }; };
  return {
    /** Pronto para tocar já, ou undefined. */
    pronta: arq => prontas.get(arq),
    /** Abre agora uma voz. Devolve null se ela não existe ou a rede falhou. */
    abre: arq => prontas.has(arq) ? Promise.resolve(prontas.get(arq)) : vira(arq),
    /** Traz uma lista, poucos por vez para não atrasar o resto do jogo. guarda: já deixa aberto. */
    async traz(lista, guarda = true, juntos = 5) {
      const fila = lista.filter(a => guarda ? !prontas.has(a) : !crus.has(a));
      await Promise.all(Array.from({ length: juntos }, async () => { for (let a; (a = fila.shift());) { if (!guarda) await cru(a); else { const g = await vira(a); if (g) prontas.set(a, g); crus.delete(a); } } }));
    },
    /** Esquece o que não vai mais tocar: tudo o que tem isto no nome. */
    solta(parte) { for (const a of prontas.keys()) if (a.includes(parte)) prontas.delete(a); },
    /** Uma das variações, sem repetir a que acabou de tocar. */
    escolhe(arq, quantos, r = Math.random) {
      const nomes = variacoes(arq, quantos); if (nomes.length < 2) return nomes[0];
      const antes = ultima.get(arq); let i = Math.floor(r() * (quantos - (antes === undefined ? 0 : 1))); if (antes !== undefined && i >= antes) i++;
      ultima.set(arq, i); return nomes[i];
    },
  };
}
