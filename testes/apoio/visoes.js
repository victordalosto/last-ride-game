// Uma visão de exemplo de cada tela, para desenhar sem servidor: `mostra('cirurgia', VISOES.cirurgia)`.
// O contrato está no topo de regras/visao.js. Um teste confere que estes exemplos têm a forma da visão de verdade.

import { alcanca, chapaNaTela, noVao } from '../../regras/rastreador.js';

const eu = (m = {}) => ({ lugar: 0, prof: 'moto', x: 0.2, vx: 0, vira: 1, pose: 'parado', passo: 0, func: null, manda: false, junto: null, manual: false, cansaco: 0, treme: 0, caido: 0, manca: 0, seguro: false, naMao: null, frente: null, fazendo: null, ...m });
const outro = (m = {}) => ({ lugar: 1, prof: 'cir', x: -0.14, vx: 0, vira: -1, pose: 'operar', passo: 0, func: 'cirurgia', manda: true, manual: false, treme: 0, naMao: null, ligado: true, nivel: 0, voz: { vol: 0.9, corte: 15000 }, lado: 1, ...m });

const MOTO = { lugar: 0, prof: 'moto', x: 2.62, vira: 1, pose: 'dirigir', func: 'volante', manda: true };
const CIR = { lugar: 1, prof: 'cir', x: -0.14, vira: -1, pose: 'operar', func: 'cirurgia', manda: true };
const ELE = { lugar: 2, prof: 'ati', x: -3.1, vira: 1, pose: 'parado', func: null, manda: false };

// o que falta fazer na fuga inteira. feitas: quantas da frente já foram
const metas = (feitas = 0, quanto = {}) => ['corte', 'bala', 'costura', 'achar', 'soltar', 'grudar', 'coracao', 'posto'].map((id, i) => ({
  id, feita: i < feitas, quanto: quanto[id] ?? { bala: [i < feitas ? 1 : 0, 2], costura: [i < feitas ? 5 : 0, 5], soltar: [i < feitas ? 4 : 0, 4] }[id] ?? null,
}));
const missao = (m = {}) => ({ id: 'fuga', dificil: false, solo: false, metas: metas(), tempo: 20, ...m });
const LUGAR = (nome, x, ocupado = null, chama = false) => ({ nome, x, ocupado, chama });
const lugares = (...mais) => [LUGAR('volante', 2.62, 0), LUGAR('ferida', -0.14, 1), LUGAR('arma', -4.35), LUGAR('extintor', 1.62), ...mais, LUGAR('janela', 1.96)];
const esconderijos = (...vistos) => [['maca', -1.4], ['armario', 1.06], ['porta', -4.35], ['banco', 2.2], ['mapa', -3.22]].map(([nome, x]) => ({ nome, x, visto: vistos.includes(nome) }));

const base = (m = {}) => ({
  tique: 1200, modo: 'fase', missao: missao(), etapa: 'calma', etapaT: 20, ceu: 0.8, aviso: null, fim: null,
  van: { v: 16.5, kmh: 59, forca: [0, 0], beco: false, janela: true, porta: false, fundos: false, seta: 0, sirene: false },
  luz: { maca: 1, farol: 0 }, apagao: false, fogo: null, fumaca: 0, lugares: lugares(LUGAR('mala', 1.06)), esconderijos: null,
  policia: { perto: null, brilho: 0 },
  coracao: { bat: 74, estado: 'bate', calmo: false },
  bipe: null,
  barulho: { motor: 0.18, sirenes: 0, roubada: 0, vento: 0, total: 0.18 },
  amigo: { rosto: 'medo', palidez: 0.05, gaze: 0.1, mao: true, parte: 'bala' },
  mala: 1, chao: null,
  daRua: null, radio: null, abelha: null,
  eu: eu(), outros: [],
  ...m,
});

const painel = (m = {}) => ({ kmh: 59, seta: 0, bateria: 'maca', sirene: false, choque: 0, trava: { estado: 'pronta', p: 1 }, trincas: 0, ...m });
const rua = (m = {}) => ({
  z: 480, x: 0, v: 16.5, dir: 0, pista: [-8.9, 3.6],
  curvas: [{ id: 5, z: 590, comp: 62, lado: 1, forca: 0.8 }],
  coisas: [{ id: 3, tipo: 'lombada', z: 556, x: 0, largo: 12.5, comp: 1.6 }, { id: 4, tipo: 'buraco', z: 520, x: -2.66, largo: 1.775, comp: 1.6 }],
  placas: [{ id: 3, tipo: 'lombada', z: 466 }],
  apagados: [{ id: 9, z: 570, comp: 180 }],
  carros: [{ id: 6, tipo: 'onibus', z: 538, x: -3.55, v: 10, cor: 0.2, freia: false }, { id: 7, tipo: 'carro', z: 572, x: 0, v: 12.1, cor: 0.7, freia: true }, { id: 8, tipo: 'moto', z: 531, x: -7.1, v: 13.9, cor: 0.4, freia: false }],
  viaturas: [], caminhao: null, passa: null, beco: null, posto: null, cerco: 0, quatro: false,
  ...m,
});
// a linha de caneta, com o começo à esquerda
const linha = Array.from({ length: 17 }, (_, i) => [+(-0.92 + 0.115 * i).toFixed(3), +(0.05 + 0.17 * Math.sin(Math.PI * i / 8)).toFixed(3)]);
const corte = (m = {}) => ({ linha, feito: 1, cortando: false, desvio: 0, riscos: [], ...m });
const pontos = (...feitos) => [-0.72, -0.36, 0, 0.36, 0.72].map((u, i) => ({ u, w: 0.05, feito: feitos[i] ?? 0 }));
const ferida = (m = {}) => ({
  parte: 'bala', qual: 1, abre: 1, corte: corte(), anel: { u: 0, w: 0.05, r: 0.52, dentro: false }, pontos: null,
  bala: { u: -0.62, w: 0.35, giro: 1.2, presa: false, sobe: 0, embaixo: false, coberta: false },
  pinca: { u: 0.35, w: 0.3, fechada: false, dentro: true, fora: 0, levantada: false },
  mao: 'longe', gaze: 0.15, sangue: 0.1, ajuda: null, dor: 0,
  ...m,
});
const noAnel = { u: 0, w: 0.05, r: 0.52, dentro: true };
// antes de abrir: não há bala à vista
const cortando = (feito, m = {}) => ferida({ parte: 'corte', abre: 0, bala: null, corte: corte({ feito }), pinca: { u: linha[0][0], w: linha[0][1], fechada: false, dentro: true, fora: 0, levantada: false }, ...m });
const costurando = (feitos, m = {}) => ferida({ parte: 'costura', bala: null, pontos: pontos(...feitos), pinca: { u: 0.36, w: 0.05, fechada: false, dentro: true, fora: 0, levantada: false }, ...m });
const caixa = (m = {}) => ({
  onde: 'maca',
  botoes: [{ des: 'polvoChapeu', certo: false, fundo: 0 }, { des: 'aranha', certo: true, fundo: 1 }, { des: 'disco', certo: false, fundo: 0 }, { des: 'polvoBravo', certo: false, fundo: 0 }],
  dentes: 1, erros: 0, vira: 0, balanco: [0, 0], dedo: [760, 540], mao: 1, erro: 0,
  ...m,
});
const manual = [['polvoBravo', 7], ['polvoTriste', 3], ['polvoChapeu', 5], ['aguaViva', 1], ['aranha', 2], ['aranhaChapeu', 8], ['chapeu', 4], ['disco', 6]].map(([des, n]) => ({ des, n }));
const BIPE = { vol: 0.62, corte: 4200, arcos: 3, chiado: false, cada: 1.1, toque: 1190 };

const daVan = (m = {}) => base({ eu: eu({ lugar: 2, prof: 'ati', x: -3.1 }), outros: [outro(CIR), outro({ ...MOTO, voz: { vol: 0.42, corte: 3000 } })], ...m });
const doVolante = (m = {}) => base({ amigo: null, eu: eu({ ...MOTO, cansaco: 0.3 }), outros: [outro({ ...CIR, voz: { vol: 0.5, corte: 3000 } }), outro({ ...ELE, voz: { vol: 0.3, corte: 1800 } })], painel: painel(), rua: rua(), ...m });
const daFerida = (m = {}) => { const v = base({ eu: eu({ ...CIR, cansaco: 0.3 }), outros: [outro({ ...MOTO, voz: { vol: 0.5, corte: 3000 }, lado: -1 }), outro({ ...ELE, voz: { vol: 0.6, corte: 9000 } })], ferida: ferida(), ...m }); if (v.ferida) v.amigo = { ...v.amigo, parte: v.ferida.parte }; return v; };
const viatura = (id, d, x, m = {}) => ({ id, tipo: 'viatura', z: 480 - d, x, v: 18, lado: 0, prepara: 0, giro: 0, fora: 0, vida: 1, embora: false, ...m });
const viaturas = [viatura(20, 9, 0, { prepara: 0.5 }), viatura(21, -3.2, -6.9, { lado: -1, prepara: 0.6 }), viatura(22, 12, 0, { tipo: 'camburao' }), viatura(23, 40, -3.55)];
// quem atira só recebe o que ficou para trás
const deTras = (m = {}) => rua({
  curvas: [{ id: 4, z: 380, comp: 55, lado: -1, forca: 0.6 }], coisas: [{ id: 2, tipo: 'lombada', z: 452, x: 0, largo: 12.5, comp: 1.6 }], placas: [], apagados: [{ id: 8, z: 350, comp: 90 }],
  carros: [{ id: 5, tipo: 'carro', z: 441, x: -7.1, v: 12, cor: 0.6, freia: false }], viaturas: [viatura(21, 11, -3.4), viatura(22, 21, 0.4), viatura(23, 38, -3.55)], ...m,
});
const arma = (m = {}) => ({ mira: [700, 380], canos: 2, recarrega: null, coice: 0, ...m });
const naArma = (m = {}) => base({
  ceu: 1, luz: { maca: 1, farol: 0 }, van: { v: 18, kmh: 65, forca: [0.1, 0], beco: false, janela: true, porta: false, fundos: true, seta: 0, sirene: false }, policia: { perto: 11, brilho: 0.88 },
  barulho: { motor: 0.2, sirenes: 0.35, roubada: 0, vento: 0.25, total: 0.8 }, lugares: [LUGAR('volante', 2.62, 0), LUGAR('ferida', -0.14, 1), LUGAR('arma', -4.35, 2), LUGAR('extintor', 1.62), LUGAR('mala', 1.06), LUGAR('janela', 1.96)],
  eu: eu({ lugar: 2, prof: 'ati', x: -4.35, vira: -1, pose: 'atirar', func: 'arma', manda: true, cansaco: 0.2 }),
  outros: [outro({ ...CIR, lado: 1 }), outro({ ...MOTO, voz: { vol: 0.25, corte: 1500 } })], arma: arma(), rua: deTras(), ...m,
});
const chamas = (...f) => [[330, 430], [485, 395], [640, 430], [795, 395], [950, 430]].map(([x, y], i) => ({ x, y, f: f[i] ?? 0.6 }));
const noFogo = (m = {}) => base({
  ceu: 1, luz: { maca: 1, farol: 1 }, fogo: { onde: 'armario', x: 1.06, tamanho: 0.55 }, fumaca: 0.6, policia: { perto: 9, brilho: 0.9 },
  eu: eu({ lugar: 2, prof: 'ati', x: 1.06, vira: 1, pose: 'apagar', func: 'fogo', manda: true, naMao: 'extintor' }), outros: [outro(CIR), outro({ ...MOTO, voz: { vol: 0.5, corte: 3000 } })],
  chamas: chamas(0.5, 0.15, 0.8, 0.7, 0.6), jato: { x: 500, y: 410, liga: true }, ...m,
});

// quem esta na porta, com a caixinha. d: a que distancia esta o caminhao, ou null
const NA_PORTA = base({ etapa: 'bipe', etapaT: 80, ceu: 1, bipe: { ...BIPE, vol: 1, corte: 6000, arcos: 4 }, van: { v: 14.5, kmh: 52, forca: [0, 0], beco: false, janela: true, porta: true, fundos: false, seta: 0, sirene: false }, policia: { perto: 9, brilho: 0.9 }, barulho: { motor: 0.2, sirenes: 0.3, roubada: 0, vento: 0.25, total: 0.75 },
  eu: eu({ lugar: 2, prof: 'ati', x: -3.4, pose: 'porta', func: 'porta', manda: true, naMao: 'caixinha' }), outros: [outro(CIR), outro({ ...MOTO, voz: { vol: 0.3, corte: 1500 }, lado: -1 })],
  caixa: caixa({ onde: 'mao', dentes: 4, botoes: caixa().botoes.map(b => ({ ...b, certo: true, fundo: 1 })) }) });
const daPorta = (d, m = {}) => ({ ...NA_PORTA, porta: { caminhao: d && { ...d, alcanca: alcanca(d), chapa: chapaNaTela(d) }, passa: null, grudou: false, passam: [], braco: 0, lataria: false, arranca: 0, alca: true, dedo: [470, 430], ...m } });
const passando = (id, alinha, folga = 1.1) => ({ id, tipo: 'viatura', folga, alinha, em: noVao({ folga, alinha }) });
// grudou: o caminhao vai embora com ela, e as viaturas passam atras
const jaFoi = (d, viaturas) => ({ ...daPorta(d, { grudou: true, passam: viaturas }), etapa: 'respiro', etapaT: 1, bipe: null, eu: { ...NA_PORTA.eu, naMao: null } });

export const VISOES = {
  van: daVan(),
  vanAndando: daVan({ eu: eu({ lugar: 2, prof: 'ati', x: 0.95, vx: 4.4, vira: 1, pose: 'andar', passo: 0.3, frente: { nome: 'mala', x: 1.06, ocupada: false, procura: false } }) }),
  vanFalando: daVan({ outros: [outro({ ...CIR, nivel: 3 }), outro({ ...MOTO, nivel: 2, voz: { vol: 0.42, corte: 3000 } })], van: { v: 18, kmh: 65, forca: [0.8, 0], beco: false, janela: false, porta: false, fundos: false, seta: 1, sirene: false } }),
  vanCaido: daVan({ eu: eu({ lugar: 2, prof: 'ati', x: -2, pose: 'caido', caido: 0.7, manca: 11 }) }),
  // cada esconderijo tem uma lupa; onde já procuraram, um X
  vanBipe: daVan({ etapa: 'bipe', etapaT: 14, ceu: 0.9, bipe: BIPE, esconderijos: esconderijos('mapa', 'porta'), policia: { perto: 12, brilho: 0.87 }, barulho: { motor: 0.2, sirenes: 0.18, roubada: 0, vento: 0, total: 0.38 },
    eu: eu({ lugar: 2, prof: 'ati', x: -1.5, pose: 'ajoelhado', frente: { nome: null, x: -1.4, ocupada: false, procura: true }, fazendo: { o: 'procura', p: 0.4 } }) }),
  // ninguém na arma nem na ferida: as marcas chamam
  vanChama: daVan({ ceu: 1, luz: { maca: 1, farol: 0 }, policia: { perto: 9, brilho: 0.9 }, amigo: { rosto: 'medo', palidez: 0.2, gaze: 0.5, mao: false, parte: 'bala' }, outros: [outro({ ...MOTO, voz: { vol: 0.42, corte: 3000 } })],
    lugares: [LUGAR('volante', 2.62, 0), LUGAR('ferida', -0.14, null, true), LUGAR('arma', -4.35, null, true), LUGAR('extintor', 1.62), LUGAR('mala', 1.06), LUGAR('janela', 1.96)] }),
  vanFogo: daVan({ ceu: 1, fogo: { onde: 'painel', x: 2.2, tamanho: 0.3 }, fumaca: 0.2, lugares: [LUGAR('volante', 2.62, 0), LUGAR('ferida', -0.14, 1), LUGAR('arma', -4.35), LUGAR('extintor', 1.62, null, true), LUGAR('mala', 1.06), LUGAR('janela', 1.96)] }),
  vanExtintor: daVan({ ceu: 1, fogo: { onde: 'traseira', x: -3.85, tamanho: 0.6 }, fumaca: 0.45, lugares: lugares(LUGAR('fogo', -3.85, null, true)).filter(l => l.nome !== 'extintor'),
    eu: eu({ lugar: 2, prof: 'ati', x: -1.2, vx: -4.4, vira: -1, pose: 'andar', passo: 0.6, naMao: 'extintor' }) }),
  // outra pessoa apagando, outra atirando
  vanTodos: daVan({ ceu: 1, luz: { maca: 1, farol: 1 }, van: { v: 18, kmh: 65, forca: [0, 0], beco: false, janela: false, porta: false, fundos: true, seta: 0, sirene: false }, fogo: { onde: 'armario', x: 1.06, tamanho: 0.4 }, fumaca: 0.3,
    eu: eu({ lugar: 1, prof: 'cir', x: -2.4 }), outros: [outro({ ...MOTO, voz: { vol: 0.42, corte: 3000 } }), outro({ ...ELE, x: -4.35, vira: -1, pose: 'recarregar', func: 'arma', manda: true })] }),
  // o fogo chegou ao máximo e queimou a bateria
  vanApagao: daVan({ ceu: 1, luz: { maca: 0, farol: 0 }, apagao: true, fogo: { onde: 'armario', x: 1.06, tamanho: 1 }, fumaca: 0.9, lugares: [LUGAR('volante', 2.62, 0), LUGAR('ferida', -0.14, 1), LUGAR('arma', -4.35), LUGAR('extintor', 1.62, null, true), LUGAR('mala', 1.06), LUGAR('janela', 1.96)] }),
  vanNoite: daVan({ etapa: 'corrida', etapaT: 60, ceu: 1, luz: { maca: 0, farol: 1 }, mala: 0.85, policia: { perto: 9, brilho: 0.9 }, barulho: { motor: 0.3, sirenes: 0.35, roubada: 0, vento: 0, total: 0.65 },
    amigo: { rosto: 'fraco', palidez: 0.4, gaze: 0.8, mao: false, parte: 'bala' }, eu: eu({ lugar: 2, prof: 'ati', x: -4.2, pose: 'jogar', naMao: 'maco', fazendo: { o: 'joga', p: 0.5 } }) }),

  volante: doVolante(),
  // chegando a um trecho sem poste, com a luz na maca: não se vê o que vem
  volanteApagado: doVolante({ ceu: 1, rua: rua({ z: 566, apagados: [{ id: 9, z: 560, comp: 180 }], coisas: [{ id: 3, tipo: 'lombada', z: 612, x: 0, largo: 12.5, comp: 1.6 }, { id: 4, tipo: 'buraco', z: 590, x: -0.9, largo: 1.775, comp: 1.6 }], carros: [{ id: 7, tipo: 'carro', z: 605, x: -3.55, v: 12.1, cor: 0.7, freia: false }] }) }),
  volanteFarol: doVolante({ ceu: 1, luz: { maca: 0, farol: 1 }, painel: painel({ bateria: 'farol' }), rua: rua({ z: 566, apagados: [{ id: 9, z: 560, comp: 180 }], coisas: [{ id: 3, tipo: 'lombada', z: 612, x: 0, largo: 12.5, comp: 1.6 }, { id: 4, tipo: 'buraco', z: 590, x: -0.9, largo: 1.775, comp: 1.6 }], carros: [{ id: 7, tipo: 'carro', z: 605, x: -3.55, v: 12.1, cor: 0.7, freia: false }] }) }),
  // emparelhou pela esquerda, abriu e vem
  volanteAoLado: doVolante({ ceu: 1, policia: { perto: 0.5, brilho: 1 }, rua: rua({ viaturas: [viatura(20, -3.4, -3.35, { lado: -1, prepara: 0.6 }), viatura(21, 10.5, 0)] }) }),
  volanteCamburao: doVolante({ etapa: 'corrida', etapaT: 40, ceu: 1, luz: { maca: 0, farol: 1 }, painel: painel({ bateria: 'farol', kmh: 74 }), policia: { perto: 0.4, brilho: 1 }, rua: rua({ x: -3.55, viaturas: [viatura(24, -3, 0, { tipo: 'camburao', lado: 1, prepara: 0.9 }), viatura(21, 9, -3.55)] }) }),
  // uma foi jogada no poste e está rodando; outra passou reto e ficou na frente
  volanteRodou: doVolante({ ceu: 1, policia: { perto: 5, brilho: 0.95 }, rua: rua({ viaturas: [viatura(20, 4, 2.6, { giro: 2.1, fora: 0.4, vida: 0.3 }), viatura(21, -9, -3.55, { v: 12 })] }) }),
  volanteFumaca: doVolante({ ceu: 1, fogo: { onde: 'painel', x: 2.2, tamanho: 0.7 }, fumaca: 0.7 }),
  volanteApagao: doVolante({ ceu: 1, luz: { maca: 0, farol: 0 }, apagao: true, fogo: { onde: 'traseira', x: -3.85, tamanho: 1 }, fumaca: 0.35, painel: painel({ bateria: 'farol' }), rua: rua({ z: 566, apagados: [{ id: 9, z: 560, comp: 180 }] }) }),
  volanteNoite: doVolante({ etapa: 'corrida', etapaT: 50, ceu: 1, luz: { maca: 0, farol: 1 }, policia: { perto: 9, brilho: 0.9 }, painel: painel({ bateria: 'farol', kmh: 78, trincas: 2, trava: { estado: 'rearma', p: 0.4 } }), rua: rua({ v: 21.7, dir: 0.6, viaturas, cerco: 0.2, quatro: true, posto: { z: 860, falta: 380 }, placas: [{ id: 90, tipo: 'posto500', z: 485 }] }) }),
  volanteBeco: doVolante({ ceu: 1, luz: { maca: 1, farol: 0 }, van: { v: 14, kmh: 50, forca: [0, 0], beco: true, janela: true, porta: false, fundos: false, seta: 1, sirene: false }, rua: rua({ v: 14, pista: [-2.3, 2.3], curvas: [], placas: [], carros: [], apagados: [], coisas: [{ id: 31, tipo: 'lixo', z: 512, x: 1.1, largo: 1.2, comp: 1 }, { id: 32, tipo: 'poste', z: 498, x: 2.3, largo: 0.3, comp: 0.3 }], beco: { t: 5, dura: 13, saida: 112, escuro: 0.6 } }) }),
  volanteCaminhao: doVolante({ etapa: 'bipe', etapaT: 70, ceu: 0.5, bipe: { ...BIPE, vol: 0.05, arcos: 0 }, rua: rua({ x: -2.9, v: 14.5, coisas: [], placas: [], curvas: [], viaturas, caminhao: { z: 479.6, x: 0, v: 14.5, seta: false, folga: 0.62, alinha: 0.2, alcanca: true, giro: 0, grudado: false } }) }),
  volanteManual: (({ rua: _, ...v }) => ({ ...v, etapa: 'bipe', bipe: BIPE, eu: { ...v.eu, manual: true, pose: 'dirigir' }, manual }))(doVolante()),
  volanteChoque: doVolante({ etapa: 'parada', etapaT: 20, ceu: 0.7, luz: { maca: 0, farol: 0 }, coracao: { bat: 0, estado: 'parou', calmo: false }, painel: painel({ choque: 0.7 }) }),

  // 1. cortar
  corte: daFerida({ ferida: cortando(0) }),
  corteAndando: daFerida({ ferida: cortando(0.45, { corte: corte({ feito: 0.45, cortando: true, desvio: 0.15 }), pinca: { u: -0.09, w: 0.115, fechada: true, dentro: true, fora: 0, levantada: false }, sangue: 0.22 }) }),
  corteQuaseRisca: daFerida({ van: { v: 17, kmh: 61, forca: [0.55, 0], beco: false, janela: true, porta: false, fundos: false, seta: 0, sirene: false }, ferida: cortando(0.45, { corte: corte({ feito: 0.45, cortando: true, desvio: 0.85 }), pinca: { u: 0.02, w: 0.16, fechada: true, dentro: true, fora: 0, levantada: false } }) }),
  corteRiscou: daFerida({ amigo: { rosto: 'dor', palidez: 0.15, gaze: 0.1, mao: false, parte: 'bala' }, ferida: cortando(0.45, { corte: corte({ feito: 0.45, riscos: [[-0.09, 0.115, 0.34, 0.2]] }), dor: 0.9, sangue: 0.4, pinca: { u: 0.25, w: 0.3, fechada: false, dentro: false, fora: 0.7, levantada: true } }) }),
  corteParado: daFerida({ ferida: cortando(0.45, { corte: corte({ feito: 0.45, riscos: [[-0.09, 0.115, 0.34, 0.2]] }), pinca: { u: -1.5, w: 0.9, fechada: false, dentro: false, fora: 0, levantada: false } }) }),
  corteAbrindo: daFerida({ ferida: cortando(1, { abre: 0.5, corte: corte({ feito: 1 }), bala: { u: 0.78, w: -0.5, giro: 0, presa: false, sobe: 0, embaixo: false, coberta: false } }) }),
  // 2. tirar a bala: na abertura mas fora do anel, dentro dele, e de cada lado embaixo da pele
  cirurgia: daFerida(),
  cirurgiaAnel: daFerida({ ferida: ferida({ anel: noAnel, bala: { u: 0.18, w: 0.22, giro: 2, presa: false, sobe: 0, embaixo: false, coberta: false }, pinca: { u: 0.3, w: 0.35, fechada: false, dentro: true, fora: 0, levantada: false } }) }),
  cirurgiaVazio: daFerida({ ferida: ferida({ pinca: { u: -0.6, w: 0.34, fechada: true, dentro: true, fora: 0, levantada: false } }) }),
  cirurgiaEscondida: daFerida({ ferida: ferida({ bala: { u: 0.25, w: -1.2, giro: 0, presa: false, sobe: 0, embaixo: 'fundo', coberta: false } }) }),
  cirurgiaPerto: daFerida({ ferida: ferida({ bala: { u: 0.1, w: 1.2, giro: 3, presa: false, sobe: 0, embaixo: 'perto', coberta: false } }) }),
  cirurgiaEsquerda: daFerida({ ferida: ferida({ bala: { u: -1.22, w: 0.1, giro: -4, presa: false, sobe: 0, embaixo: 'esquerda', coberta: false } }) }),
  cirurgiaDireita: daFerida({ ferida: ferida({ bala: { u: 1.22, w: 0.1, giro: 4, presa: false, sobe: 0, embaixo: 'direita', coberta: false } }) }),
  cirurgiaGaze: daFerida({ ferida: ferida({ mao: 'aperta', gaze: 0.45, sangue: 0.35, bala: { u: 0.2, w: 0.1, giro: 2, presa: false, sobe: 0, embaixo: false, coberta: true } }) }),
  cirurgiaCoberta: daFerida({ ferida: ferida({ sangue: 0.62, bala: { u: 0.2, w: 0.1, giro: 2, presa: false, sobe: 0, embaixo: false, coberta: true } }) }),
  cirurgiaPresa: daFerida({ ferida: ferida({ anel: noAnel, bala: { u: 0.1, w: 0.2, giro: 0.4, presa: true, sobe: 0.3, embaixo: false, coberta: false }, pinca: { u: 0.1, w: 0.2, fechada: true, dentro: true, fora: 0, levantada: false } }) }),
  // fora do anel ela para de subir
  cirurgiaPuxada: daFerida({ van: { v: 17, kmh: 61, forca: [0.85, 0], beco: false, janela: true, porta: false, fundos: false, seta: 0, sirene: false }, ferida: ferida({ bala: { u: 0.62, w: 0.12, giro: 0.4, presa: true, sobe: 0.45, embaixo: false, coberta: false }, pinca: { u: 0.62, w: 0.12, fechada: true, dentro: true, fora: 0, levantada: false } }) }),
  cirurgiaSaindo: daFerida({ ferida: ferida({ anel: noAnel, bala: { u: 0.05, w: 0.1, giro: 0.4, presa: true, sobe: 0.92, embaixo: false, coberta: false }, pinca: { u: 0.05, w: 0.1, fechada: true, dentro: true, fora: 0, levantada: false } }) }),
  cirurgiaDor: daFerida({ amigo: { rosto: 'dor', palidez: 0.2, gaze: 0.2, mao: true, parte: 'bala' }, ferida: ferida({ dor: 0.9, sangue: 0.3, pinca: { u: 0.9, w: 0.3, fechada: false, dentro: false, fora: 1, levantada: true } }) }),
  cirurgiaEscura: daFerida({ ceu: 1, luz: { maca: 0, farol: 1 }, policia: { perto: 9, brilho: 0.9 }, amigo: { rosto: 'fraco', palidez: 0.5, gaze: 0.5, mao: true, parte: 'bala' }, eu: eu({ ...CIR, cansaco: 1.15, treme: 0.75 }) }),
  cirurgiaAjuda: daFerida({ eu: eu({ lugar: 2, prof: 'ati', x: -0.74, vira: 1, pose: 'operar', func: 'cirurgia', manda: false, junto: 1 }), outros: [outro(CIR), outro({ ...MOTO, voz: { vol: 0.5, corte: 3000 }, lado: -1 })], ferida: ferida({ ajuda: { lugar: 2, u: -0.3, w: 0.2, aperta: true } }) }),
  cirurgiaSegunda: daFerida({ etapa: 'corrida', etapaT: 20, ceu: 1, luz: { maca: 0, farol: 1 }, policia: { perto: 9, brilho: 0.9 }, missao: missao({ metas: metas(7), tempo: 260 }), amigo: { rosto: 'fraco', palidez: 0.45, gaze: 0.4, mao: false, parte: 'bala' }, ferida: ferida({ qual: 2, corte: corte({ riscos: [[-0.09, 0.115, 0.34, 0.2]] }), sangue: 0.3 }) }),
  cirurgiaFumaca: daFerida({ ceu: 1, fogo: { onde: 'traseira', x: -3.85, tamanho: 0.8 }, fumaca: 0.6 }),
  cirurgiaApagao: daFerida({ ceu: 1, luz: { maca: 0, farol: 0 }, apagao: true, fogo: { onde: 'traseira', x: -3.85, tamanho: 1 }, fumaca: 0.7 }),
  // 3. costurar
  costura: daFerida({ ferida: costurando([]) }),
  costuraPassando: daFerida({ ferida: costurando([1, 1, 0.5], { pinca: { u: 0, w: 0.05, fechada: true, dentro: true, fora: 0, levantada: false } }) }),
  costuraFurou: daFerida({ amigo: { rosto: 'dor', palidez: 0.2, gaze: 0.2, mao: false, parte: 'bala' }, ferida: costurando([1, 1], { dor: 0.9, sangue: 0.3, pinca: { u: 0.2, w: 0.4, fechada: false, dentro: false, fora: 0.6, levantada: true } }) }),
  costuraPronta: daFerida({ amigo: { rosto: 'medo', palidez: 0.1, gaze: 0, mao: false, parte: 'bala' }, ferida: ferida({ parte: 'pronta', bala: null, pontos: pontos(1, 1, 1, 1, 1), gaze: 0, sangue: 0.08 }) }),
  cirurgiaManual: daFerida({ etapa: 'bipe', bipe: BIPE, eu: eu({ ...CIR, manual: true, pose: 'manual' }), manual }),

  caixinha: base({ etapa: 'bipe', etapaT: 30, ceu: 0.95, bipe: { ...BIPE, vol: 1, corte: 6000, arcos: 4 }, eu: eu({ lugar: 2, prof: 'ati', x: -1.4, pose: 'ajoelhado', func: 'caixinha', manda: true, cansaco: 0.2 }), outros: [outro({ ...CIR, nivel: 2 }), outro({ ...MOTO, voz: { vol: 0.4, corte: 3000 } })], caixa: caixa() }),
  caixinhaErro: base({ etapa: 'bipe', etapaT: 45, ceu: 0.4, bipe: { ...BIPE, vol: 1, corte: 6000, arcos: 4, cada: 0.95 }, eu: eu({ lugar: 2, prof: 'ati', x: -1.4, pose: 'ajoelhado', func: 'caixinha', manda: true, cansaco: 1.1, treme: 0.5 }), outros: [outro({ ...CIR, manual: true }), outro(MOTO)], caixa: caixa({ dentes: 2, erro: 0.8, balanco: [9, -3], dedo: [560, 380], mao: -1 }) }),
  manual: daVan({ etapa: 'bipe', etapaT: 30, bipe: BIPE, eu: eu({ lugar: 2, prof: 'ati', x: 0.3, pose: 'manual', manual: true }), manual }),
  arma: naArma(),
  armaTiro: naArma({ arma: arma({ canos: 1, coice: 0.8, mira: [840, 350] }) }),
  armaRecarrega: naArma({ eu: eu({ lugar: 2, prof: 'ati', x: -4.35, vira: -1, pose: 'recarregar', func: 'arma', manda: true, cansaco: 0.2 }), arma: arma({ canos: 0, recarrega: 0.4, mira: [560, 420] }) }),
  // a van vira: a mira sai do lugar, e uma viatura roda no meio da pista
  armaPuxada: naArma({ van: { v: 18, kmh: 65, forca: [0.8, 0], beco: false, janela: true, porta: false, fundos: true, seta: 0, sirene: false }, arma: arma({ mira: [900, 372] }), rua: deTras({ dir: 0.8, viaturas: [viatura(21, 13, -2.6, { giro: 1.7, fora: 0.5, vida: 0 }), viatura(22, 24, 0.4)] }) }),
  armaCamburao: naArma({ rua: deTras({ viaturas: [viatura(24, 12, -0.6, { tipo: 'camburao', vida: 0.6 }), viatura(22, 27, -3.55)] }) }),
  fogo: noFogo(),
  fogoComeco: noFogo({ fogo: { onde: 'painel', x: 2.2, tamanho: 0.12 }, fumaca: 0.15, eu: eu({ lugar: 2, prof: 'ati', x: 2.2, vira: 1, pose: 'apagar', func: 'fogo', manda: true, naMao: 'extintor' }), chamas: chamas(0.3, 0.3, 0.35, 0.3, 0.3), jato: { x: 640, y: 420, liga: false } }),
  fogoGrande: noFogo({ luz: { maca: 0, farol: 0 }, apagao: true, fogo: { onde: 'traseira', x: -3.85, tamanho: 1 }, fumaca: 1, eu: eu({ lugar: 2, prof: 'ati', x: -3.85, vira: -1, pose: 'apagar', func: 'fogo', manda: true, naMao: 'extintor' }), chamas: chamas(1, 1, 0.4, 1, 1) }),
  porta: daPorta({ folga: 0.8, alinha: 0.3 }),
  portaMirando: daPorta({ folga: 0.7, alinha: 0.1 }, { dedo: chapaNaTela({ folga: 0.7, alinha: 0.1 }).slice(0, 2) }),
  portaEsticando: daPorta({ folga: 0.7, alinha: 0.1 }, { braco: 0.9, dedo: chapaNaTela({ folga: 0.7, alinha: 0.1 }).slice(0, 2) }),
  portaLonge: daPorta({ folga: 1.7, alinha: 0.4 }),
  portaVindo: daPorta({ folga: 1.1, alinha: 24 }),
  portaPassou: daPorta({ folga: 1.1, alinha: -7 }),
  portaLataria: daPorta({ folga: 0.8, alinha: 0.3 }, { lataria: true, arranca: 0.4 }),
  portaGrudou: jaFoi({ folga: 0.7, alinha: 1.6 }, []),
  portaPassam: jaFoi(null, [passando(5, 1.4), passando(6, -4.6)]),
  massagem: daFerida({ etapa: 'parada', etapaT: 14, ceu: 0.6, coracao: { bat: 0, estado: 'parou', calmo: false }, amigo: { rosto: 'apagado', palidez: 0.5, gaze: 0.35, mao: false, parte: 'pronta' }, ferida: undefined,
    eu: eu({ lugar: 0, prof: 'moto', x: -0.14, vira: -1, pose: 'massagem1', func: 'massagem', manda: true, cansaco: 0.5 }), outros: [outro({ ...CIR, x: 1.1, func: null, pose: 'parado', manda: false }), outro({ ...ELE, ...{ x: 2.62, func: 'volante', pose: 'dirigir', manda: true } })],
    massagem: { fluxo: 0.55, inicio: 300, periodo: 32.727, janela: 0.098, cansada: false, pas: false, carga: 0, feitos: 0, falta: 41, total: 60, ultima: { tique: 1191, boa: true } } }),
  massagemChoque: daFerida({ etapa: 'parada', etapaT: 30, ceu: 0.7, coracao: { bat: 0, estado: 'parou', calmo: false }, amigo: { rosto: 'apagado', palidez: 0.6, gaze: 0.4, mao: false, parte: 'pronta' }, ferida: undefined,
    eu: eu({ lugar: 0, prof: 'moto', x: -0.14, vira: -1, pose: 'choque', func: 'massagem', manda: true, cansaco: 1.1, treme: 0.5 }), outros: [outro({ ...CIR, x: 1.1, func: null, pose: 'parado', manda: false })],
    massagem: { fluxo: 1, inicio: 300, periodo: 32.727, janela: 0.06, cansada: true, pas: true, carga: 0.6, feitos: 1, falta: 12, total: 60, ultima: { tique: 1150, boa: false } } }),
  treinoVolante: base({ modo: 'treino', amigo: null, eu: eu(MOTO), outros: [outro(CIR)], painel: painel(), rua: rua(), treino: { rodada: 1, tempo: 12.4, tirou: false } }),
  treinoFerida: base({ modo: 'treino', eu: eu(CIR), outros: [outro({ ...MOTO, lado: -1 })], ferida: ferida(), treino: { rodada: 1, tempo: 12.4, tirou: false } }),
};
for (const v of [VISOES.massagem, VISOES.massagemChoque]) delete v.ferida;

// os três acasos, em cima dos exemplos de sempre: a abelha em cada mão, quem passa fazendo barulho, visto das três janelas, e o rádio aceso
const comAcaso = (nome, m) => ({ ...VISOES[nome], ...m }), ABELHA = { fase: 'pousada', inicio: 1080, agita: 0.2 };
for (const nome of ['van', 'volante', 'cirurgia', 'corte', 'caixinha', 'porta', 'arma', 'fogo', 'massagem', 'manual', 'volanteManual', 'cirurgiaManual']) VISOES[nome + '_abelha'] = comAcaso(nome, { abelha: ABELHA });
VISOES.volante_radio = comAcaso('volante', { radio: { qual: 0, inicio: 900 } });
['ovo', 'amor', 'funk', 'pivete'].forEach((tipo, i) => {
  const som = frente => ({ qual: [0, 1, 2, 4][i], inicio: 600, frente, direita: 2.65 }), na = dz => ({ tipo, z: 480 + dz, x: 2.65, v: 17, giro: 0 });
  VISOES['volante_' + tipo] = comAcaso('volante', { daRua: som(9), rua: { ...VISOES.volante.rua, carros: [], coisas: [], placas: [], passa: na(9) } });
  VISOES['arma_' + tipo] = comAcaso('arma', { daRua: som(-8), rua: { ...VISOES.arma.rua, viaturas: [], passa: na(-8) } });
  VISOES['porta_' + tipo] = comAcaso('porta', { daRua: som(0.3), porta: { ...VISOES.porta.porta, caminhao: null, braco: 0, dedo: [900, 560], passa: { tipo, folga: tipo === 'pivete' ? 1.2 : 0.75, alinha: 0.3 } } });
});

// O que chega na sala, antes da fuga, e no fim. joga: está na fuga que está andando; quem chegou depois espera
export const SALAS = {
  esperando: { codigo: 'VAN2C47', gente: [{ lugar: 0, prof: 'moto', pronto: false, mic: null, ligado: true, joga: false }], falta: { gente: 1, grito: [0] }, jogando: false, pausa: null, fim: null, denovo: [] },
  pronta: { codigo: 'VAN2C47', gente: [{ lugar: 0, prof: 'moto', pronto: true, mic: true, ligado: true, joga: false }, { lugar: 1, prof: 'cir', pronto: true, mic: false, ligado: true, joga: false }, { lugar: 2, prof: 'ati', pronto: true, mic: true, ligado: true, joga: false }], falta: null, jogando: false, pausa: null, fim: null, denovo: [] },
};
const TUDO = { missao: 'fuga', dificil: false, solo: false, metas: metas(8), derrubadas: 7 };
export const FINS = {
  ganhou: { ...TUDO, ganhou: true, motivo: 'posto', tempo: 352, dinheiro: { saiu: 300000, jogado: 45000, chegou: 255000 }, balas: 1, choques: 2, gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }, { lugar: 2, prof: 'ati' }] },
  // sozinho, numa missão: 'meta' é ter feito o que ela pedia
  missao: { ...TUDO, missao: 'nacola', dificil: true, solo: true, metas: [{ id: 'derruba', feita: true, quanto: [12, 12] }], derrubadas: 12, ganhou: true, motivo: 'meta', tempo: 148, dinheiro: { saiu: 300000, jogado: 0, chegou: 300000 }, balas: 1, choques: 0, gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }, { lugar: 2, prof: 'ati' }] },
  cerco: { ...TUDO, metas: metas(3), derrubadas: 2, ganhou: false, motivo: 'cerco', tempo: 141, dinheiro: { saiu: 300000, jogado: 0, chegou: 0 }, balas: 1, choques: 0, gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }] },
  coracao: { ...TUDO, metas: metas(0), derrubadas: 1, ganhou: false, motivo: 'coracao', tempo: 205, dinheiro: { saiu: 300000, jogado: 15000, chegou: 0 }, balas: 0, choques: 1, gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }] },
};
