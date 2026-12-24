// O que calcular. Posicoes e tamanhos em pixels da tela virtual de 1280 x 720; o arquivo sai 1,5 vez maior (1920 x 1080).
//   tipo 'fundo'   uma imagem inteira ou um recorte opaco (ret), com profundidade e altura
//   tipo 'objeto'  camada transparente, com a sombra que ela faz; quadros[] vira uma folha de quadros
//                  desbota: some nestes ultimos pixels da direita, por cima de outra imagem que continua a mesma forma
// De cada quadro: alvo, o que se grava; ve, o que mais a camera enxerga (e pode tapar o alvo); tem, o que mais faz sombra nele;
// faz, quem faz a sombra guardada; chao, onde essa sombra cai. u sao os botoes da cena (uniforms).
import { AMIGO, BANDO, QUADROS, juntas, pontos } from './poses.mjs';
const MAO_E = 1, GAZE = 2, MAO_D = 4, PINCA = 8, BALA = 16, CABECA = 32, BRACO_E = 256, BRACO_D = 512, ADEUS = 1024, BISTURI = 2048,
  AGULHA = 4096;
const cir = {
  cena: ['maos.glsl', 'amigo.glsl', 'cena.glsl'], chao: CABECA,
  base: { uBala: [-.13, 1.12, -.30, .372], uPin: [0, 0, 0], uMaoE: [0, 0, 0], uAbre: .030, uAberta: 0, uTiro: 0, uRamo: 0, uSangue: 0, uSuja: 0, uCara: 0, uAdeus: 0 }
};
const NA_PELE = { uPin: [0, .17, 0] };                                       // a ponta encosta na pele: e ali que a sombra tem de chegar
const FERIDA = [330, 370, 640, 320], ROSTO = [500, 10, 330, 330], PINCA_0 = .06;
const giros = n => Array.from({ length: n }, (_, i) => i * 2 * Math.PI / n);
const CABINE = 1, ARO = 2, MAOS = 4, MANGA_E = 8, MANGA_D = 16, ALAVANCA = 32;
const cab = { cena: ['maos.glsl', 'cabine.glsl'], chao: CABINE, base: { uEspelho: [0, 0, 1], uQuem: 0, uChave: -1 } };
const van = { cena: ['amigo.glsl', 'van.glsl'], chao: 1, base: { uCara: 1, uMacos: 8, uEncharca: 0, uAbertos: 0 } };
const cai = {
  cena: ['maos.glsl', 'caixa.glsl', 'caixinha.glsl'], chao: 1,
  base: { uBotao: 0, uQuem: 2, uFundo: 0, uCerto: 0, uDentes: 0, uLugar: 0, uAntena: 0 }
};
const por = { cena: ['maos.glsl', 'caixa.glsl', 'porta.glsl'], chao: 1, base: { uQuem: 2, uFundo: 1, uCerto: 1, uDentes: 4, uAntena: 1 } };
const atras = { cena: ['veiculos.glsl', 'passa.glsl'], chao: 0, base: { uGordo: 0 } }; // a viatura que passa atras do caminhao
const bicho = { cena: ['abelha.glsl'], base: { uPose: 0 }, tipo: 'objeto', ret: [522, 216, 240, 288], esc: 1.7, n: 96, col: 3 };
// os que passam fazendo barulho, vistos da porta de correr
const barulho = { cena: ['veiculos.glsl', 'passantes.glsl', 'lado.glsl'], chao: 0, base: { uGordo: 0 }, tipo: 'objeto', n: 96 };
const tab = { cena: ['maos.glsl', 'tablet.glsl'], chao: 1, base: { uQuem: 1 } };
const ret = {
  cena: ['amigo.glsl', 'gente.glsl', 'retrato.glsl'], chao: 1, base: { uFala: 0, uOlhar: [.05, -.02], uCara: 0, uPe: [0, 0], uVento: [0, 0], uPeca: 0, uArma: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  tipo: 'objeto', ret: [520, 240, 240, 240], esc: 1, n: 128, col: 3, pronta: [1.15, .75, .75, 1.05, 0]
};
const rosto = { ...cir, cena: ['maos.glsl', 'amigo.glsl', 'rosto.glsl', 'cena.glsl', 'rosto.glsl'] };
// a porta de tras aberta e a espingarda. As da arma sao calculadas sozinhas, sem a porta em volta
const arm = { cena: ['maos.glsl', 'arma.glsl'], chao: 0, base: { uQuem: 2, uPasso: 0, uCheios: 2 } };
const ext = { cena: ['maos.glsl', 'extintor.glsl'], chao: 0, base: { uQuem: 2, uAperta: 0 } };
const abre = { cena: ['maos.glsl', 'abertura.glsl'], chao: 1, base: { uLugar: 0, uMala: 0 } };
// uma pessoa na van em corte
const corpo = {
  cena: ['gente.glsl', 'pose.glsl'], chao: 1, base: { uFala: 0, uOlhar: [.12, -.02], uPe: [0, 0], uVento: [0, 0], uPeca: 0, uArma: [0, 0, 0, 0, 0, 0, 0, 0, 0] }, tipo: 'objeto',
  ret: [505, 222, 310, 360], esc: 1.5, n: 96, prof: [13.0, 3.2], terceiro: 'z'
};
const FALAM = ['parado', 'segurar', 'ajoelhado', 'manual', 'porta', 'operar', 'massagem1', 'choque', 'dirigir', 'corre1', 'atirar', 'recarregar', 'apagar'];
// a camera da caixinha, da porta e do tablet: de um ponto da cena para a tela
const na100 = ([x, y, z]) => {
  const v = [x, y - .9, z - 11], n = Math.hypot(.95, 11), d = (-.95 * v[1] - 11 * v[2]) / n,
    c = (11 * v[1] - .95 * v[2]) / n, k = 360 * 3.07 / d;
  return [+(640 + x * k).toFixed(1), +(360 - c * k).toFixed(1), +d.toFixed(3)];
};

// a mesma imagem com as maos de cada um: nome-moto, nome-cir, nome-ati. No jogo so se carrega a de quem joga
const cada = (nome, m) =>
  Object.fromEntries(['moto', 'cir', 'ati'].map((q, uQuem) => [`${nome}-${q}`, { ...m, tipo: 'objeto', u: { uQuem } }]));

export const IMAGENS = {
  'cirurgia/fundo': { ...cir, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [2.0, 1.2] },
  // onde a bala entrou, antes de cortar
  'cirurgia/tiro': { ...cir, tipo: 'fundo', ret: [540, 440, 210, 150], n: 96, prof: [2.0, 1.2], u: { uTiro: 1 } },
  // a ferida aberta, limpa e cheia de sangue. O jogo abre a pele do fundo e mostra estas por dentro
  'cirurgia/aberta': { ...cir, tipo: 'fundo', ret: FERIDA, n: 160, prof: [2.0, 1.2], u: { uAberta: 1 } },
  'cirurgia/cheia': { ...cir, tipo: 'fundo', ret: FERIDA, n: 160, prof: [2.0, 1.2], u: { uAberta: 1, uSangue: .13 } },
  'cirurgia/dor': { ...cir, tipo: 'fundo', ret: ROSTO, n: 96, u: { uCara: 1 } },
  'cirurgia/fraco': { ...cir, tipo: 'fundo', ret: ROSTO, n: 96, u: { uCara: 2 } },
  'cirurgia/fechado': { ...cir, tipo: 'fundo', ret: ROSTO, n: 96, u: { uCara: 3 } },
  // a bala no meio da ferida, em 16 giros. No jogo ela anda por translacao
  'cirurgia/bala': {
    ...cir, tipo: 'objeto', ret: [507, 470, 270, 180], n: 96, col: 4,
    quadros: giros(16).map(a => ({ alvo: BALA, u: { uBala: [.03, .946, a, .372] } }))
  },
  // o chumaco: limpo e encharcado. O terceiro canal guarda por onde a mancha sobe
  'cirurgia/gaze': {
    ...cir, tipo: 'objeto', ret: [440, 330, 400, 300], n: 96, col: 2, terceiro: 'mancha',
    quadros: [0, 1].map(s => ({ alvo: GAZE, u: { uSuja: s } }))
  },
  // as maos, e os antebracos a parte, compridos e em tamanho menor: a mao vai a qualquer canto da tela sem o braco acabar no ar
  'cirurgia/esq': {
    ...cir, tipo: 'objeto', ret: [130, 280, 660, 440], n: 96,
    quadros: [{ alvo: MAO_E, ve: GAZE | BRACO_E, tem: GAZE | BRACO_E, faz: MAO_E | BRACO_E, chao: CABECA | GAZE }]
  },
  'cirurgia/braco-e': { ...cir, tipo: 'objeto', ret: [-560, 340, 1000, 980], n: 64, esc: 1, quadros: [{ alvo: BRACO_E, ve: MAO_E, tem: MAO_E, sombra: false }] },
  'cirurgia/dir': {
    ...cir, tipo: 'objeto', ret: [640, 200, 640, 520], n: 96, u: NA_PELE, desbota: 70,
    quadros: [{ alvo: MAO_D, ve: BRACO_D, tem: PINCA | BRACO_D, faz: MAO_D | BRACO_D | PINCA }]
  },
  'cirurgia/braco-d': { ...cir, tipo: 'objeto', ret: [1190, 120, 900, 760], n: 64, esc: 1, u: NA_PELE, quadros: [{ alvo: BRACO_D | MAO_D, sombra: false }] },
  // as ferramentas, so o pedaco que se ve entre os dedos. A pinca vem em dois bracos: o jogo abre e fecha girando cada um
  'cirurgia/pinca': {
    ...cir, tipo: 'objeto', ret: [650, 190, 580, 380], n: 128, col: 1,
    quadros: [1, 2].map(uRamo => ({ alvo: PINCA, ve: MAO_D, sombra: false, u: { ...NA_PELE, uAbre: PINCA_0, uRamo } }))
  },
  'cirurgia/bisturi': { ...cir, tipo: 'objeto', ret: [650, 190, 580, 380], n: 128, u: NA_PELE, quadros: [{ alvo: BISTURI, ve: MAO_D, sombra: false }] },
  'cirurgia/agulha': { ...cir, tipo: 'objeto', ret: [600, 380, 220, 180], n: 128, u: NA_PELE, quadros: [{ alvo: AGULHA, sombra: false }] },

  // a massagem: as duas maos no peito, e as pas
  'massagem/maos': { ...cir, tipo: 'objeto', ret: [-60, 60, 1400, 860], n: 96, quadros: [{ alvo: 64 }] },
  'massagem/pas': { ...cir, tipo: 'objeto', ret: [-60, 60, 1400, 860], n: 96, quadros: [{ alvo: 128 }] },

  // o fim, quando o coracao nao volta
  'fim/coracao': { ...cir, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, chao: CABECA | ADEUS, prof: [1.8, 4.2], u: { uCara: 4, uAdeus: 1 } },

  // a cabine, furada no para-brisa e no retrovisor. O volante gira em torno de (600, 704); cada manga gira no pulso
  'cabine/fundo': { ...cab, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, faz: ARO },
  'cabine/treino': { ...cab, tipo: 'fundo', ret: [270, 0, 660, 720], n: 96, faz: ARO, u: { uEspelho: [-.50, .02, .84] } },
  ...cada('cabine/volante', {
    ...cab, ret: [310, 414, 580, 580], n: 96,
    quadros: [{ alvo: ARO | MAOS, tem: MANGA_E | MANGA_D, sombra: false }]
  }),
  ...cada('cabine/manga-e', { ...cab, ret: [330, 620, 220, 270], n: 96, quadros: [{ alvo: MANGA_E, ve: ARO | MAOS, sombra: false }] }),
  ...cada('cabine/manga-d', { ...cab, ret: [650, 620, 220, 270], n: 96, quadros: [{ alvo: MANGA_D, ve: ARO | MAOS, sombra: false }] }),
  'cabine/chave': {
    ...cab, tipo: 'objeto', ret: [920, 500, 140, 100], n: 128, col: 2,
    quadros: [-1, 1].map(k => ({ alvo: ALAVANCA, u: { uChave: k } }))
  },

  // a van em corte, furada em volta e na janela da cabine
  'van/fundo': { ...van, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [13.0, 3.8] },
  // outras caras do amigo na maca. A do fundo e a de dor
  'van/medo': { ...van, tipo: 'fundo', ret: [250, 320, 140, 120], n: 96, prof: [13.0, 3.8], u: { uCara: 0 } },
  'van/apagado': { ...van, tipo: 'fundo', ret: [250, 320, 140, 120], n: 96, prof: [13.0, 3.8], u: { uCara: 3 } },
  // a gaze encharcada, vista de longe. No jogo aparece de cima para baixo, conforme encharca
  'van/encharcada': { ...van, tipo: 'fundo', ret: [380, 355, 130, 212], n: 96, prof: [13.0, 3.8], u: { uEncharca: 1 } },
  'van/dinheiro': {
    ...van, tipo: 'objeto', ret: [630, 490, 160, 70], n: 96, col: 2,
    quadros: [8, 6, 4, 2].map(uMacos => ({ alvo: 8, sombra: false, u: { uMacos } }))
  },
  // a porta de tras fechada e aberta: a imagem do fundo tem o vao, e a cidade passa por ele
  'van/fundos': { ...van, tipo: 'objeto', ret: [0, 170, 180, 420], n: 96, col: 2, quadros: [0, 1].map(uAbertos => ({ alvo: 64, sombra: false, u: { uAbertos } })) },
  'van/extintor': { ...van, tipo: 'objeto', ret: [708, 385, 70, 105], n: 96, quadros: [{ alvo: 128, sombra: false }] },
  'van/vidro': { ...van, tipo: 'objeto', ret: [735, 230, 90, 130], n: 96, quadros: [{ alvo: 2, sombra: false }] },
  // a caixinha caida no piso ou na mao, e um maco de dinheiro
  'van/coisas': {
    ...van, tipo: 'objeto', ret: [410, 420, 70, 70], n: 96, col: 2,
    quadros: [16, 32].map(alvo => ({ alvo, sombra: false }))
  },
  'van/alca': { ...van, tipo: 'objeto', ret: [405, 200, 80, 95], n: 96, quadros: [{ alvo: 4, sombra: false }] },

  // a caixinha, em pecas: o lugar, a caixa, cada botao (solto, afundado, certo), a trava com 0 a 4 dentes abertos e as maos dos tres
  'caixinha/fundo': { ...cai, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [8.0, 9.0] },
  // os outros esconderijos, com os nomes de ESCONDERIJOS em regras/numeros.js
  ...Object.fromEntries(['armario', 'porta', 'banco', 'mapa'].map((nome, i) => [`caixinha/fundo-${nome}`, {
    ...cai, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [8.0, 9.0], u: { uLugar: i + 1 }
  }])),
  'caixinha/caixa': { ...cai, tipo: 'objeto', ret: [380, 60, 520, 640], n: 96, quadros: [{ alvo: 2 }] },
  ...Object.fromEntries([[540, 373], [740, 373], [540, 543], [740, 543]].map(([x, y], uBotao) => [
    'caixinha/botao' + uBotao,
    {
      ...cai, chao: 3, tipo: 'objeto', ret: [x - 95, y - 95, 190, 190], n: 96, col: 3,
      quadros: [[0, 0], [1, 0], [1, 1]].map(([uFundo, uCerto]) => ({ alvo: 4, sombra: false, u: { uBotao, uFundo, uCerto } }))
    }
  ])),
  'caixinha/trava': {
    ...cai, chao: 1, tipo: 'objeto', ret: [440, 60, 360, 150], n: 96, col: 2,
    quadros: [0, 1, 2, 3, 4].map(uDentes => ({ alvo: 8, ve: 2, tem: 2, u: { uDentes } }))
  },
  ...cada('caixinha/mao-e', { ...cai, chao: 3, ret: [-190, 300, 700, 520], n: 96, quadros: [{ alvo: 16 }] }),
  ...cada('caixinha/mao-d', { ...cai, chao: 3, ret: [700, 440, 760, 560], n: 96, quadros: [{ alvo: 32 }] }),

  // a porta de correr: a moldura, a mao na alca, a caixinha com o ima, a mao que estica e o caminhao, com a chapa em (518, 527)
  'porta/batente': { ...por, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [6.0, 9.0], faz: 2 },
  ...cada('porta/mao-e', { ...por, ret: [-140, 200, 520, 620], n: 96, quadros: [{ alvo: 2, sombra: false }] }),
  'porta/caixa': { ...por, tipo: 'objeto', ret: [560, 210, 560, 560], n: 96, u: { uDentes: 4 }, quadros: [{ alvo: 4, tem: 8, sombra: false }] },
  ...cada('porta/mao-d', { ...por, ret: [860, 400, 760, 680], n: 96, quadros: [{ alvo: 8, ve: 4, tem: 4, sombra: false }] }),
  // a abelha, na mao de alguem. O corpo faz sombra na pele; as asas vao por cima, quase transparentes
  'abelha/corpo': { ...bicho, chao: 1, quadros: [{ alvo: 2, u: { uPose: 0 } }, { alvo: 2, u: { uPose: 1 } }, { alvo: 2, u: { uPose: 2 } }] },
  'abelha/asas': { ...bicho, chao: 0, col: 4, quadros: [0, 1, 2, 3].map(uPose => ({ alvo: 4, sombra: false, u: { uPose } })) },
  'porta/ovo': { ...barulho, ret: [208, 4, 864, 604], quadros: [{ alvo: 1, sombra: false }] },
  'porta/amor': { ...barulho, ret: [240, 128, 800, 480], quadros: [{ alvo: 2, sombra: false }] },
  'porta/funk': { ...barulho, ret: [240, 220, 800, 388], quadros: [{ alvo: 4, sombra: false }] },
  'porta/pivete': { ...barulho, ret: [430, 250, 440, 356], quadros: [{ alvo: 8, sombra: false }] },
  'porta/caminhao': { ...por, tipo: 'objeto', ret: [40, 0, 1120, 640], n: 96, quadros: [{ alvo: 16, tem: 16, sombra: false }] },
  'porta/viatura': { ...atras, tipo: 'objeto', ret: [250, 260, 780, 380], n: 96, quadros: [{ alvo: 1, sombra: false }] },

  // quem atira: a porta aberta, com a rua no vao; a espingarda nas maos, mirando e aberta; a mao que poe os cartuchos, com dois, um e
  // nenhum; o latao dos que ja entraram; e o cartucho vazio, que cai girando
  'arma/portas': { ...arm, chao: 1, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [3.0, 3.0] },
  ...cada('arma/mira', { ...arm, ret: [440, 400, 780, 730], n: 192, quadros: [{ alvo: 2, sombra: false }] }),
  ...cada('arma/aberta', { ...arm, ret: [655, 430, 470, 700], n: 192, quadros: [{ alvo: 2, sombra: false, u: { uPasso: 1 } }] }),
  ...cada('arma/poe', { ...arm, ret: [80, 380, 740, 740], esc: 1.25, n: 96, col: 3, quadros: [2, 1, 0].map(uCheios => ({ alvo: 8, sombra: false, u: { uPasso: 1, uCheios } })) }),
  'arma/dentro': { ...arm, tipo: 'objeto', ret: [655, 430, 125, 75], n: 96, col: 2, quadros: [1, 2].map(uCheios => ({ alvo: 16, ve: 2, tem: 2, sombra: false, u: { uPasso: 1, uCheios } })) },
  'arma/cartucho': { ...arm, tipo: 'objeto', ret: [560, 280, 160, 100], n: 96, quadros: [{ alvo: 4, sombra: false }] },

  // quem apaga: o bico na mao direita, apontado para o meio do fogo, e o cilindro na esquerda, com a alavanca solta e apertada
  // os lugares em que pega fogo, com os nomes de FOGO.onde: os do rastreador, sem a caixinha e com a fiacao que queima
  ...Object.fromEntries([['painel', 4], ['armario', 1], ['traseira', 2]].map(([nome, uLugar]) => [`fogo/${nome}`, { ...cai, cena: ['fogo.glsl', ...cai.cena], tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [8.0, 9.0], u: { uLugar } }])),
  ...cada('fogo/bico', { ...ext, ret: [640, 380, 760, 640], n: 128, quadros: [{ alvo: 2, sombra: false }] }),
  ...cada('fogo/corpo', { ...ext, ret: [-120, 300, 560, 640], n: 128, col: 2, quadros: [0, 1].map(uAperta => ({ alvo: 1, sombra: false, u: { uAperta } })) }),

  // o tablet do manual e a mao que segura. pontos: os cantos da pagina, na tela
  'manual/tablet': {
    ...tab, tipo: 'objeto', ret: [200, 20, 900, 580], n: 96,
    pontos: [[-3.47, 2.46], [3.57, 2.46], [-3.47, -1.62], [3.57, -1.62]].map(([x, y]) => na100([x, y, .14])),
    quadros: [{ alvo: 2, sombra: false }]
  },
  ...cada('manual/mao', { ...tab, ret: [-260, 250, 620, 720], n: 96, quadros: [{ alvo: 4, ve: 2, tem: 2, sombra: false }] }),

  // as pessoas: uma folha por pessoa, um quadro para cada nome de QUADROS, sempre olhando para a direita, com o quadril em x 640 e o chao em y 550
  ...Object.fromEntries(['moto', 'cir', 'ati'].map((nome, quem) => ['van/' + nome, {
    ...corpo, justo: 1536, nomes: QUADROS, pontos: QUADROS.map(p => pontos(quem, p)),
    quadros: QUADROS.map(p => ({ alvo: 2, sombra: false, u: juntas(quem, p) })),
  }])),
  // a boca aberta, falando e gritando ('!'): so um circulo em volta dela, para desenhar por cima da mesma pose
  ...Object.fromEntries(['moto', 'cir', 'ati'].map((nome, quem) => [`van/${nome}-fala`, {
    ...corpo, justo: 256, nomes: FALAM.flatMap(p => [p, p + '!']),
    so: FALAM.flatMap(p => { const [[x, y]] = pontos(quem, p), aqui = [640 + x, 550 + y, 17]; return [aqui, aqui]; }),
    quadros: FALAM.flatMap(p => [.6, 1].map(uFala => ({ alvo: 2, sombra: false, u: { ...juntas(quem, p), uFala } }))),
  }])),

  // a abertura: o cofre aberto, a porta dele e a carga, soltas, e o corredor por onde eles correm
  'abertura/cofre': { ...abre, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [6.0, 8.0] },
  'abertura/porta': { ...abre, tipo: 'objeto', ret: [350, 70, 580, 580], n: 96, quadros: [{ alvo: 2, tem: 4, sombra: false }] },
  'abertura/carga': { ...abre, tipo: 'objeto', ret: [741, 273, 170, 160], n: 128, quadros: [{ alvo: 4, ve: 2, tem: 2, sombra: false }] },
  // o amigo de pe: corre com a mala, leva o tiro, cai e e arrastado. E os dois quadros de quem puxa ele, do motorista e do cirurgiao
  'abertura/amigo': {
    ...corpo, cena: ['amigo.glsl', 'bando.glsl', 'gente.glsl', 'pose.glsl'], base: { ...corpo.base, uCara: 0, uMancha: 0 }, ret: [470, 222, 380, 360], justo: 1536, nomes: AMIGO,
    pontos: AMIGO.map(p => pontos(3, p)), quadros: AMIGO.map(p => ({ alvo: 2, sombra: false, u: juntas(3, p) }))
  },
  'abertura/bando': {
    ...corpo, ret: [470, 222, 380, 360], justo: 2048, nomes: BANDO.map(b => b[0]), pontos: BANDO.map(([, q, p]) => pontos(q, p)),
    quadros: BANDO.map(([, q, p]) => ({ alvo: 2, sombra: false, u: juntas(q, p) }))
  },
  // a mao que gruda a carga, a mala no ar e caida, e o rosto dele na maca, com duas caras
  'abertura/mao': { ...abre, tipo: 'objeto', ret: [600, 200, 680, 520], n: 96, chao: 6, quadros: [{ alvo: 8, ve: 6, tem: 6 }] },
  'abertura/mala': { ...abre, tipo: 'objeto', ret: [510, 370, 260, 200], n: 96, col: 2, u: { uLugar: 1 }, quadros: [0, 1].map(m => ({ alvo: 16, sombra: false, u: { uMala: m } })) },
  'abertura/rosto': { ...rosto, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [1.2, 3.2], u: { uCara: 1 } },
  'abertura/rosto-fraco': { ...rosto, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [1.2, 3.2], u: { uCara: 2 } },
  'abertura/corredor': { ...abre, tipo: 'fundo', ret: [0, 0, 1280, 720], n: 96, prof: [13.0, 6.0], u: { uLugar: 1 } },

  // os retratos da interface, ja com a cor final: tres rostos (calado, falando, gritando) de cada um, e do amigo (medo,
  // dor, olhos fechados, aliviado)
  'retratos/bando': {
    ...ret,
    quadros: [0, 1, 2].flatMap(quem => [0, .5, 1].map(uFala => ({ alvo: 2, sombra: false, u: { ...juntas(quem, 'parado', 66), uFala } })))
  },
  'retratos/amigo': {
    ...ret, col: 4,
    quadros: [0, 1, 3, 5].map(uCara => ({ alvo: 2, sombra: false, u: { ...juntas(0, 'parado'), uQuem: 3, uCara } }))
  },

  // prova/: a cena de uma vez, so o fundo, o fundo com a sombra da bala, so a bala. As partes tem de somar o todo. Vai para a pasta
  // temporaria, nao para o jogo
  'prova/quatro': { ...cir, tipo: 'prova', ret: [0, 0, 1280, 720], esc: .75, n: 128, alvo: BALA },
};

// Desdobra uma imagem nas passadas que a placa faz. rapido: previa em um terco do tamanho
export function passadas(nome, rapido = false) {
  const m = IMAGENS[nome], k = rapido ? .75 : m.esc ?? 1.5, id = nome.replaceAll('/', '_'), n = rapido ? Math.min(m.n, 20) : m.n;
  const quadro = ([x, y, w, h], esc) => ({
    W: Math.round(w * esc), H: Math.round(h * esc), alt: 720 * esc,
    centro: [(x + w / 2 - 640) * esc, (360 - y - h / 2) * esc]
  });
  const u = (o = {}, ve, tem, alvo = 0) => ({ ...m.base, ...m.u, ...o, uVe: ve, uTem: tem, uAlvo: alvo });
  if (m.tipo === 'fundo') return [{ id, n, niveis: 3, ...quadro(m.ret, k), u: u({}, m.chao, m.chao | (m.faz ?? 0)) }];
  if (m.tipo === 'prova') {
    const { chao, alvo } = m, todos = chao | alvo,
      partes = { tudo: [todos, todos], fundo: [chao, chao], sombra: [chao, todos], cor: [todos, todos, alvo] };
    return Object.entries(partes).map(([papel, [ve, tem, so]]) => ({
      id: `${id}_${papel}`, papel, quadro: 0, n, niveis: 3, ...quadro(m.ret, k), u: u({}, ve, tem, so)
    }));
  }
  const L = [];
  m.quadros.forEach((q, i) => {
    const chao = q.chao ?? m.chao, faz = q.faz ?? q.alvo;
    L.push({
      id: `${id}_${i}_c`, papel: 'cor', quadro: i, n, niveis: 3, ...quadro(m.ret, k),
      u: u(q.u, m.chao | (q.ve ?? 0) | q.alvo, m.chao | (q.ve ?? 0) | (q.tem ?? 0) | q.alvo, q.alvo)
    });
    if (q.sombra === false) return;
    // o chao sem o objeto e a regua da sombra. Sombra e lisa: metade do tamanho basta
    if (i === 0) L.push({ id: `${id}_${i}_b`, papel: 'base', quadro: i, n, ...quadro(m.ret, k / 2), u: u(q.u, chao, chao) });
    L.push({ id: `${id}_${i}_s`, papel: 'sombra', quadro: i, n, ...quadro(m.ret, k / 2), u: u(q.u, chao, chao | faz) });
  });
  return L;
}
