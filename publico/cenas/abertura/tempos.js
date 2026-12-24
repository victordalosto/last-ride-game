// Quando cada coisa acontece na abertura, em segundos. A imagem, as frases e os sons saem todos daqui.
// A explosao, e onde comecam a corrida, a calcada, a fuga e o rosto. A trilha entra cheia na explosao e acaba num golpe no fim
export const BUM = 4, CORRE = 5.9, RUA = 8.2, FOGE = 13, ROSTO = 15.3, FIM = 18;
export const BIPES = [1.75, 2.3, 2.75, 3.08, 3.32, 3.5, 3.64, 3.75, 3.84, 3.92];                // a carga apita cada vez mais depressa
export const TIROS = [RUA + 1.15, RUA + 1.45, RUA + 1.72], RESPOSTA = [RUA + 2.75, RUA + 3.6];  // os da policia, e os da Atiradora
const PEGOU = TIROS.at(-1);                                                                    // o ultimo pega o amigo
export const FRASES = [
  { de: BUM + .8, ate: CORRE + .75, texto: 'O assalto deu certo.' },
  { de: RUA + .05, ate: RUA + 1.9, texto: 'A saída, não.' },
  { de: ROSTO + .1, ate: FIM - .1, texto: 'Hospital não dá: a polícia está em todos.' }
], LETREIRO = { de: FOGE + .45, ate: ROSTO };

/** Enquanto alguem conta a historia, a trilha abaixa. */
const CONTANDO = FRASES.map(f => [f.de, f.ate]);
// { t, nome, op }: os nomes e as opcoes de som.toca(). Com barra, e uma gravacao de sons/. O Motorista e quem conta a historia
export const SONS = [
  [0, 'trilha', { dura: FIM, cheia: BUM, abaixa: CONTANDO }],
  [1.02, 'clac', { n: 3, vol: .8 }], [1.04, 'tum', { vol: .22 }], ...BIPES.map(t => [t, 'bipe', { vol: .7 }]),
  [BUM, 'explosao', {}], [BUM + .5, 'notas', { vol: .7 }], [BUM + 1.1, 'alarme', { dura: RUA - BUM - 1.2, vol: .5 }],
  [BUM + .8, 'motorista/abertura-assalto', { vol: 1.5 }], [CORRE, 'corre', { dura: 2.2, passo: .1, vol: .7 }], [CORRE + .95, 'motorista/abertura-vai', { vol: .8 }],
  [RUA, 'corre', { dura: 1.6, passo: .13, vol: .35 }], [RUA, 'sirenada', { vol: .25, lado: -.6 }], [RUA + .05, 'motorista/abertura-saida', { vol: 1.8 }],
  [RUA + .35, 'pneu', { vol: .25, lado: -.6 }], [RUA + 1.2, 'sirenada', { vol: .6, lado: -.5 }],
  ...TIROS.map(t => [t, 'pistola', { lado: -.6, vol: t === PEGOU ? 1 : .8 }]),
  [PEGOU + .05, 'amigo/abertura-baleado', { vol: 1.1 }], [PEGOU + .12, 'notas', { vol: .7 }], [PEGOU + .5, 'queda', { vol: .8 }],
  [RUA + 2.6, 'corre', { dura: 1.5, passo: .24, vol: .4 }], ...RESPOSTA.map(t => [t, 'tiro', { vol: .8, lado: .35 }]),
  [RUA + 2.35, 'atiradora/abertura-puxa', { vol: .9 }], [RUA + 4.05, 'cirurgiao/abertura-entra', { vol: 1.25 }], [FOGE - .9, 'porta', { fecha: true }],
  [FOGE, 'arrancada', {}], [FOGE + .5, 'sirenada', { vol: .7, lado: -.4 }], [FOGE + .9, 'vuum', { lado: 1, vol: .8 }],
  [FOGE + 1.3, 'sirenada', { vol: .6, lado: .3 }],
  [ROSTO + .1, 'motorista/abertura-hospital', { vol: 1.4 }], [ROSTO + .05, 'amigo/abertura-respira', { vol: .9 }], [ROSTO + .15, 'sirenada', { vol: .25, corte: 520 }],
  [ROSTO + 1.3, 'sirenada', { vol: .22, corte: 520 }],
  ...[.3, .95, 1.62, 2.3].map(t => [ROSTO + t, 'monitor', { vol: .6 }])
].map(([t, nome, op]) => ({ t, nome, op })).sort((a, b) => a.t - b.t);
