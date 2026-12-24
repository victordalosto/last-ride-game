// As poses, tiradas dos desenhos em 2D: juntas em pixels, com origem no quadril. juntas() poe em 3D e gira o corpo para a camera.
const LAR = [[-52, 50], [-41, 38], [-38, 36], [-42, 39]];                        // meia largura dos ombros de cada um
// [tronco, cab dx, cab giro, joelho perto, pe perto, joelho longe, pe longe, cotovelo perto, mao perto, cotovelo longe, mao
// longe, altura do quadril]
export const POSES = {
  parado: [0, 6, 0, [-24, 106], [-30, 209], [24, 106], [30, 209], [-70, -66], [-58, 14], [64, -70], [74, 6], 2.09],
  andar1: [4, 8, 0, [36, 98], [66, 204], [-20, 104], [-74, 192], [-88, -72], [-104, 4], [78, -76], [114, -22], 2.05],
  andar2: [4, 8, 0, [6, 106], [0, 209], [30, 96], [-26, 176], [-70, -66], [-58, 14], [66, -70], [80, 0], 2.09],
  andar3: [4, 8, 0, [-20, 104], [-74, 192], [36, 98], [66, 204], [-34, -68], [8, -8], [44, -72], [2, -6], 2.05],
  andar4: [4, 8, 0, [30, 96], [-26, 176], [6, 106], [0, 209], [-66, -66], [-50, 14], [60, -70], [70, 4], 2.09],
  segurar: [-2, 6, 5, [-30, 100], [-64, 202], [44, 100], [58, 209], [-84, -70], [-70, 6], [104, -196], [68, -296], 2.09],
  cair: [26, 16, 14, [-44, 92], [-112, 168], [54, 88], [44, 196], [-70, -160], [-126, -214], [128, -170], [186, -200], 1.96],
  caido: [-20, 0, -8, [66, -44], [126, 40], [56, -58], [134, 36], [-96, -56], [-116, 40], [44, -84], [92, -44], .40],
  ajoelhado: [16, 10, 16, [16, 98], [-84, 108], [88, 6], [86, 110], [38, -58], [108, -64], [92, -78], [130, -82], 1.10],
  manual: [2, 10, 16, [-24, 106], [-32, 209], [26, 106], [34, 209], [-14, -52], [64, -92], [84, -72], [96, -104], 2.09],
  porta: [8, 8, -2, [-52, 94], [-84, 202], [54, 92], [70, 207], [-98, -128], [-116, -216], [112, -132], [182, -150], 2.07],
  operar: [8, 14, 6, [-24, 106], [-26, 209], [26, 106], [30, 209], [30, -70], [112, -96], [120, -70], [160, -106], 2.09],
  massagem1: [20, 16, 14, [-24, 104], [-52, 209], [30, 104], [26, 209], [72, -108], [126, -62], [98, -112], [132, -60], 2.09],
  massagem2: [28, 18, 16, [-26, 100], [-52, 209], [34, 100], [26, 209], [84, -92], [136, -40], [108, -96], [142, -38], 2.05],
  choque: [14, 12, 8, [-28, 104], [-46, 209], [32, 104], [38, 209], [48, -70], [116, -72], [112, -92], [166, -88], 2.09],
  jogar: [10, 12, 4, [-40, 100], [-66, 204], [48, 98], [70, 209], [-72, -74], [-40, -14], [112, -186], [186, -226], 2.07],
  pegar: [38, 18, 16, [36, 74], [-24, 158], [62, 66], [40, 166], [40, -52], [104, 18], [92, -58], [128, 20], 1.62],
  dirigir: [4, 10, -4, [104, -6], [140, 110], [96, -12], [150, 104], [30, -62], [118, -92], [94, -86], [146, -126], 1.14],
};
// maos que se juntam na frente do corpo pedem profundidade. a: quanto o corpo gira para a camera
const FUNDO = {
  operar: { cP: .55, mP: .60, cL: -.05, mL: .25 }, massagem1: { mP: .16, mL: .02 },
  massagem2: { mP: .16, mL: .02 }, choque: { mP: .40, mL: .05 },
  ajoelhado: { mP: .42, mL: .10, cP: .4 }, manual: { mP: .5, mL: .25 }, dirigir: { cP: .45, mP: .30, mL: -.25, a: 35 },
};
function juntasDaPose(quem, pose, giro) {
  const [tronco, dx, rot, jP, pP, jL, pL, cP, mP, cL, mL, alto] = POSES[pose], z = FUNDO[pose] ?? {}, a = giro ?? z.a ?? 50;
  const r = tronco * Math.PI / 180, gira = ([u, v]) => [u * Math.cos(r) - v * Math.sin(r), u * Math.sin(r) + v * Math.cos(r)];
  const w = (LAR[quem][1] - LAR[quem][0]) / 200, ca = Math.cos(a * Math.PI / 180),
    sa = Math.sin(a * Math.PI / 180), zo = w * ca + .06, p3 = ([u, v], zz) => [u / 100, alto - v / 100, zz];
  const J = [
    p3([0, 0], 0), p3(gira([2, -160]), 0), p3(gira([dx, -212]), .02), p3(gira([LAR[quem][0], -140]), zo),
    p3(cP, z.cP ?? zo + .08), p3(mP, z.mP ?? .50), p3(gira([LAR[quem][1], -140]), -zo),
    p3(cL, z.cL ?? -zo - .05), p3(mL, z.mL ?? -.12),
    p3([-20, -4], .17), p3(jP, .20), p3(pP, .20), p3([18, -4], -.17), p3(jL, -.18), p3(pL, -.18), [0, 0, 0]];
  return { uQuem: quem, J: J.flat(), uGiro: [-sa, ca, (a - 90) * Math.PI / 180, rot * Math.PI / 180] };
}
// ---------- as poses que saem de angulos, e nao dos desenhos: correr, frear, atirar, recarregar e apagar ----------
const RAD = Math.PI / 180, COXA = 1.10, CANELA = 1.03, BRACO = .76, ANTEBRACO = .78;
// a articulacao do meio de uma perna (sinal 1, dobra para a frente) ou de um braco (-1, para tras e para baixo)
function dobra(a, b, l1, l2, sinal) {
  const v = b.map((x, i) => x - a[i]), d = Math.min(Math.hypot(...v), l1 + l2 - .005), t = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - t * t)) * sinal, n = Math.hypot(v[0], v[1]) || 1;
  return [a[0] + v[0] / d * t - v[1] / n * h, a[1] + v[1] / d * t + v[0] / n * h, a[2] + v[2] / d * t];
}
const largura = quem => (LAR[quem][1] - LAR[quem][0]) / 200, deLado = a => [-Math.sin(a * RAD), 0, Math.cos(a * RAD)];
const soma = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
// braco por angulos: quanto sobe para a frente, quanto o cotovelo dobra, quanto abre para fora e quanto a mao cruza para dentro
function balanca(S, sobe, dobrado, lado, abre, cruza) {
  const a = sobe * RAD, b = (sobe + dobrado) * RAD, C = [S[0] + BRACO * Math.sin(a), S[1] - BRACO * Math.cos(a), S[2] + lado * abre];
  return [C, [C[0] + ANTEBRACO * Math.sin(b), C[1] - ANTEBRACO * Math.cos(b), C[2] - lado * cruza]];
}
/** alto: altura do quadril. tronco, ombros, cintura: graus. pes: [x, altura, z, inclinacao] do de perto e do de longe. bracos: [cotovelo, mao] x 2, ou funcoes dos ombros */
function monta(quem, { alto, tronco, ombros = 50, cintura = ombros, cabeca = [ombros, 0], olha = [.10, .02], pes, bracos, quadril = 0, ...mais }) {
  const Q = [quadril, alto, 0], r = tronco * RAD, ax = [Math.sin(r), Math.cos(r), 0], w = largura(quem),
    C = soma(Q, ax, 1.40), P = soma(C, deLado(ombros), w), L = soma(C, deLado(ombros), -w), N = soma(Q, ax, 1.60),
    H = [N[0] + .52 * Math.sin(r * .45) + olha[0], N[1] + .52 * Math.cos(r * .45) + olha[1], .02],
    qP = soma([Q[0], alto + .04, 0], deLado(cintura), .19), qL = soma([Q[0], alto + .04, 0], deLado(cintura), -.19),
    pP = pes[0].slice(0, 3), pL = pes[1].slice(0, 3), [bP, bL] = bracos.map((b, i) => typeof b === 'function' ? b(i ? L : P) : b);
  const J = [Q, N, H, P, ...bP, L, ...bL, qP, dobra(qP, pP, COXA, CANELA, 1), pP, qL, dobra(qL, pL, COXA, CANELA, 1), pL, [0, 0, 0]];
  return {
    uQuem: quem, J: J.flat(), uGiro: [-Math.sin(ombros * RAD), Math.cos(ombros * RAD), (cabeca[0] - 90) * RAD, cabeca[1] * RAD],
    uPe: [(pes[0][3] ?? 0) * RAD, (pes[1][3] ?? 0) * RAD], ...mais
  };
}
// A corrida, em oito quadros: toca o chao, passa por cima do pe, empurra, voa, e o mesmo com a outra perna.
// De cada perna: onde o tornozelo esta a partir do quadril, a altura dele e a inclinacao do pe. Com o pe no chao, ele anda para tras
// PASSADA / 8 por quadro: e o que nao deixa patinar
export const PASSADA = 2.6;                                                      // metros da van por ciclo, dois passos
const PERNA = [[.56, .05, 14], [.02, 0, 0], [-.50, .12, -30], [-1.02, .44, -66], [-1.16, .80, -90], [-.66, .88, -72], [.14, .68, -32], [.68, .36, -4]],
  ALTO = [1.95, 1.87, 2.02, 2.12];
function corrida(quem, k, leva) {
  const f = k / 8 * 2 * Math.PI, c = Math.cos(f), pe = (i, z) => { const [x, y, g] = PERNA[(k + i) % 8]; return [x, y, z, g]; };
  const o = monta(quem, {
    alto: ALTO[k % 4] - (quem === 0 ? .03 : 0), tronco: (leva ? 13 : 18) + 2 * Math.cos(2 * f), ombros: 38 + 15 * c, cintura: 38 - 9 * c, cabeca: [40, 1], olha: [.14, .0],
    pes: [pe(0, .16), pe(4, -.16)],
    bracos: [
      S => leva ? balanca(S, -9 - 8 * c, 14, 1, .16, .02) : balanca(S, -8 - 48 * c, 94 - 8 * c, 1, .12, .02 + .20 * (.5 - .5 * c)),
      S => balanca(S, -8 + (leva ? 54 : 48) * c, 94 + 8 * c, -1, .10, .02 + .22 * (.5 + .5 * c))
    ],
    uVento: [.92, f * 2 + quem]
  });
  return quem === 3 && leva ? { ...o, uPeca: 4, uArma: [...o.J.slice(15, 18), 0, 0, 0, 0, 0, 0] } : o;
}
const mira = (a, x, y, z) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), em = d => [x + c * d, y + s * d, z - .03 * d]; return em; };
// na porta de tras, de lado para quem vem: a coronha no ombro de perto, a outra mao embaixo dos canos
function atira(quem, coice) {
  const g = mira(coice ? 11 : -5, coice ? .02 : .14, coice ? 3.12 : 3.10, .30);
  return monta(quem, {
    alto: 1.93, tronco: coice ? -3 : 9, ombros: 34, cabeca: [26, coice ? -3 : 5], olha: [coice ? .02 : .13, -.05], pes: [[-.62, 0, .18], [.62, 0, -.16]],
    bracos: [S => [dobra(S, g(.66), BRACO, ANTEBRACO, -1).map((v, i) => i === 2 ? v + .16 : v), g(.66)], S => [dobra(S, g(1.34), BRACO, ANTEBRACO, -1), soma(g(1.34), [0, -.07, 0])]],
    uPeca: 1, uArma: [...g(0), ...g(.84), ...g(2.16)], uVento: [.55, coice ? 2.2 : 0]
  });
}
function recarrega(quem, busca) {
  const B = [-.12, 2.62, .40], H = [.66, 2.44, .34], d = mira(-46, ...H), mL = d(.52);
  return monta(quem, {
    alto: 1.98, tronco: 10, ombros: 44, cabeca: [40, 17], olha: [.12, -.04], pes: [[-.42, 0, .18], [.44, 0, -.16]],
    bracos: [S => { const m = busca ? [-.30, 2.06, .50] : [.52, 2.64, .42]; return [dobra(S, m, BRACO, ANTEBRACO, -1).map((v, i) => i === 2 ? v + .14 : v), m]; }, S => [dobra(S, mL, BRACO, ANTEBRACO, -1), soma(mL, [0, -.06, 0])]],
    uPeca: 2, uArma: [...B, ...H, ...d(1.30)], uVento: [.35, busca ? 1.5 : 0]
  });
}
// contra o fogo: o extintor pendurado numa mao e o bico na outra
function apaga(quem) {
  const A = [.06, 2.12, .60], N = [1.16, 2.72, .02], T = mira(-16, ...N)(.34);
  return monta(quem, {
    alto: 1.92, tronco: 7, ombros: 40, cabeca: [38, 3], olha: [.12, -.02], pes: [[-.60, 0, .18], [.60, 0, -.16]],
    bracos: [S => [dobra(S, A, BRACO, ANTEBRACO, -1).map((v, i) => i === 2 ? v + .10 : v), A], S => [dobra(S, N, BRACO, ANTEBRACO, -1), N]],
    uPeca: 3, uArma: [...A, ...N, ...T], uVento: [0, 0]
  });
}
// o corpo joga para tras e a perna da frente segura
const freia = quem => monta(quem, {
  alto: 1.80, tronco: -13, ombros: 44, cintura: 30, cabeca: [42, 6], olha: [.10, -.02], pes: [[.98, .05, .16, 24], [-.34, .04, -.16, -14]],
  bracos: [S => balanca(S, 52, 42, 1, .20, .05), S => balanca(S, -46, 48, -1, .16, 0)], uVento: [-.25, 1]
});
// so na abertura: o amigo leva o tiro, cai, fica de joelhos e e arrastado, e quem puxa anda de costas. De quem e arrastado, a cabeca
// fica para tras do lado para onde ele olha: no jogo a imagem aparece espelhada
const QUEDA = {
  levou: q => monta(q, {
    alto: 2.0, tronco: -21, ombros: 54, cabeca: [48, -13], olha: [-.05, .0], quadril: .08, pes: [[.40, .02, .17, 4], [-.56, .14, -.17, -34]],
    bracos: [S => balanca(S, -64, 34, 1, .26, 0), S => balanca(S, 96, 40, -1, .24, 0)], uCara: 1, uMancha: .13
  }),
  cai: q => monta(q, {
    alto: 1.42, tronco: 38, ombros: 48, cabeca: [44, 16], olha: [.12, -.02], pes: [[-.42, .03, .17, -22], [-.98, .16, -.17, -52]],
    bracos: [S => balanca(S, 62, 34, 1, .16, .04), S => balanca(S, 78, 26, -1, .16, 0)], uCara: 1, uMancha: .26
  }),
  ferido: q => monta(q, {
    alto: 1.10, tronco: 25, ombros: 46, cabeca: [44, 12], olha: [.10, -.02], pes: [[-.82, .12, .19, -84], [-.40, .02, -.18, -6]],
    bracos: [S => [dobra(S, [.46, 1.74, .44], BRACO, ANTEBRACO, -1), [.46, 1.74, .44]], S => balanca(S, 24, 40, -1, .14, 0)], uCara: 1, uMancha: .36
  }),
  ...Object.fromEntries([0, 1].map(k => ['arrasta' + (k + 1), q => monta(q, {
    alto: .66, tronco: -50, ombros: 58, cintura: 48, cabeca: [54, -20], olha: [.02, .06], pes: [[1.34 + .10 * k, .06, .18, 34], [1.12 - .12 * k, .05, -.18, 26 + 8 * k]],
    bracos: [S => [dobra(S, [.02, 1.02, .50], BRACO, ANTEBRACO, -1), [.02, 1.02, .50]], S => balanca(S, -64, -30, -1, .10, 0)], uCara: 1, uMancha: .40
  })])),
  ...Object.fromEntries([0, 1].map(k => ['puxa' + (k + 1), q => monta(q, {
    alto: 1.80 - .05 * k, tronco: 21, ombros: 44, cabeca: [44, 13], olha: [.10, -.03], quadril: -.10, pes: k ? [[-.62, .06, .18, -20], [.30, 0, -.17]] : [[.26, 0, .18], [-.66, .07, -.17, -22]],
    bracos: [S => [dobra(S, [.98, 1.72, .34], BRACO, ANTEBRACO, -1), [.98, 1.72, .34]], S => [dobra(S, [1.06, 1.78, -.10], BRACO, ANTEBRACO, -1), [1.06, 1.78, -.10]]], uVento: [.35, k * 2]
  })]))
};
// o pulo para dentro da van: curvado, um pe ja no degrau e as maos no batente
QUEDA.entra = q => monta(q, {
  alto: 2.02, tronco: 46, ombros: 54, cabeca: [46, 14], olha: [.12, -.02], quadril: .10, pes: [[.52, .74, .17, 4], [-.58, .10, -.17, -44]],
  bracos: [S => balanca(S, 74, 46, 1, .20, 0), S => balanca(S, 52, 60, -1, .18, 0)], uVento: [.6, 1 + q]
});
export const BANDO = [['moto', 0], ['cir', 1], ['ati', 2]].flatMap(([n, q]) => [...[1, 2, 3, 4, 5, 6, 7, 8].map(k => 'corre' + k), 'entra', ...(q === 2 ? ['atirar', 'atirar2'] : ['puxa1', 'puxa2'])].map(p => [n + '-' + p, q, p]));
export const AMIGO = [...[1, 2, 3, 4, 5, 6, 7, 8].map(k => 'leva' + k), 'levou', 'cai', 'ferido', 'arrasta1', 'arrasta2'];
const ANGULOS = {
  ...QUEDA,
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].flatMap(k => [['corre' + (k + 1), q => corrida(q, k, false)], ['leva' + (k + 1), q => corrida(q, k, true)]])),
  freia, atirar: q => atira(q, false), atirar2: q => atira(q, true), recarregar: q => recarrega(q, false), recarregar2: q => recarrega(q, true), apagar: apaga
};
// oito quadros de passada: as quatro poses e o meio do caminho entre elas
const meio = (a, b) => ({ ...a, J: a.J.map((v, i) => (v + b.J[i]) / 2) });
export const QUADROS = [
  'parado', 'andar1', 'andar1b', 'andar2', 'andar2b', 'andar3', 'andar3b', 'andar4', 'andar4b',
  ...Object.keys(POSES).slice(5),
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(k => 'corre' + k), ...[1, 2, 3, 4, 5, 6, 7, 8].map(k => 'leva' + k), 'freia', 'atirar', 'atirar2', 'recarregar', 'recarregar2', 'apagar'
];
// giro: quanto o corpo vira para a camera, em graus; 90 e de frente
export function juntas(quem, quadro, giro) {
  if (ANGULOS[quadro]) return ANGULOS[quadro](quem);
  const p = quadro.endsWith('b') && quadro.slice(0, -1);
  if (!p) return juntasDaPose(quem, quadro, giro);
  return meio(juntasDaPose(quem, p), juntasDaPose(quem, 'andar' + (+p.slice(-1) % 4 + 1)));
}
// em pixels da tela da van, a partir do quadril no piso: [boca, mao de perto, mao de longe, boca do cano ou do extintor]
export function pontos(quem, quadro) {
  const { J, uArma } = juntas(quem, quadro),
    px = (i, dx = 0, dy = 0) => [Math.round((J[i * 3] + dx) * 58.46), Math.round(-(J[i * 3 + 1] + dy) * 58.46)];
  return [px(2, .42, -.28), px(5), px(8), ...(uArma ? [[Math.round(uArma[6] * 58.46), Math.round(-uArma[7] * 58.46)]] : [])];
}
