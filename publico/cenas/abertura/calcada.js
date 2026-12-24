// 3. A calcada: eles correm para a van, a policia chega e atira, o amigo cai, e os outros voltam, pegam ele e entram com ele.
import { mola, pisca } from '../../palco/palco.js';
import { RESPOSTA, RUA, TIROS } from './tempos.js';
import { depois, entre, macio, METRO, mistura, passo, prende, vai, vezes, viatura } from './oficina.js';

const CAMERA = { olho: [.5, 1.45, 0], giro: -2.42, arfa: -.055, lente: 860 };
const VAN = { x: -6.7, z: -4.4 };                                           // na guia da esquerda, de frente para a direita da tela, com a porta aberta para a rua
// todos correm para a porta numa linha reta. s: quantos metros ja andaram nela. lado: metros para mais perto de quem ve
const DE = [-3.0, -13.5], ATE = [-5.45, -4.75], COMPRIDA = Math.hypot(ATE[0] - DE[0], ATE[1] - DE[1]), RUMO = ATE.map((q, i) => (q - DE[i]) / COMPRIDA);
const na = (s, lado = 0) => [DE[0] + RUMO[0] * s + RUMO[1] * lado, 0, DE[1] + RUMO[1] * s - RUMO[0] * lado];

const CORREM = 5.2, CAIU = 5.2;                                             // metros por segundo, e em que metro da linha o tiro pega ele
const PEGOU = TIROS.at(-1) - RUA, OUVIRAM = PEGOU + .26, LEVAM = [2.75, 4.0], FECHA = 4.66;                 // em segundos desta parte
const ENTRA = { cir: 4.02, amigo: 4.12, moto: 4.24, ati: 4.26 }, ENTRANDO = .34;                           // quando cada um sobe na van, e em quanto tempo
const ENCOSTA = [-5.2, 0, -6.55];                                           // a traseira da van, de onde a Atiradora cobre os outros
const CIR = { saiu: 1.0, porta: 8.5, veloz: 5.4, lado: -.1, naVolta: -.1, fase: 6 }, MOTO = { saiu: 2.4, porta: 8.8, veloz: 6.2, lado: .25, naVolta: -.55, fase: 3 };
const ALVOS = [[-5.7, 1.5, -6.2], [-4.2, .1, -7.0], [na(CAIU)[0], 1.2, na(CAIU)[2]]];                      // a lata da van, o asfalto e ele

// ---------- onde cada um esta, e com que figura. d: segundos desta parte ----------
// dentro: quanto ja entrou na van, de 0 a 1. cano: esta de arma na mao
const figura = (folha, pose, q, mais = {}) => ({ folha, pose, q, vira: 1, ...mais });
/** Sobe no degrau e some para dentro, do lado da cabine. */
function entrando(d, folha, pose, de, quando, { fundo = .42, ...mais } = {}) {
  const k = entre(d, quando, quando + ENTRANDO), e = macio(k);
  return k < 1 ? figura(folha, pose, [mistura(de[0], -6.45, e), .52 * macio(k * 1.7), mistura(de[2], VAN.z + fundo, e)], { ...mais, dentro: k }) : null;
}
/** Chega primeiro, encosta na traseira e atira de volta ate todos entrarem. */
function atiradora(d, atirou) {
  if (d >= ENTRA.ati) return entrando(d, 'bando', d < ENTRA.ati + .08 ? 'ati-corre' + passo(CORREM * d) : 'ati-entra', ENCOSTA, ENTRA.ati);
  const chega = vai(d, .52, .86), q = na(Math.min(7.6, 3.7 + CORREM * d), -.2).map((c, i) => mistura(c, ENCOSTA[i], chega));
  return chega < 1 ? figura('bando', 'ati-corre' + passo(3.7 + CORREM * d), q) : figura('bando', atirou ? 'ati-atirar2' : 'ati-atirar', q, { vira: -1, cano: true });
}
/** Ja esta na porta quando ouve o grito, e volta ate la. null: chegou. */
function acode(d, quem, { saiu, porta, veloz, lado, naVolta, fase }, la) {
  const s = Math.min(porta, saiu + CORREM * Math.min(d, OUVIRAM)), volta = s - veloz * (d - OUVIRAM);
  if (d < OUVIRAM) return figura('bando', s < porta ? quem + '-corre' + passo(s, fase) : quem + '-entra', na(s, lado));
  return volta > la + .02 ? figura('bando', quem + '-corre' + passo(-volta, fase), na(volta, naVolta), { vira: -1 }) : null;
}
/** Vem por ultimo, com a mala. O terceiro tiro pega ele. */
function amigo(d, arrasto, pe) {
  const cai = d - PEGOU, s = CAIU + CORREM * Math.min(cai, 0) + .5 * macio(cai / .5);
  if (cai < 0) return figura('amigo', 'leva' + passo(s, 1), na(s));
  if (d < LEVAM[0]) return figura('amigo', cai < .30 ? 'levou' : cai < .54 ? 'cai' : 'ferido', na(s));
  return d < ENTRA.amigo ? figura('amigo', 'arrasta' + pe, na(arrasto), { vira: -1 }) : entrando(d, 'amigo', 'arrasta' + pe, na(arrasto), ENTRA.amigo, { vira: -1 });
}
function todos(d, atirou) {
  // o Cirurgiao pega pelos bracos e puxa andando de costas; o Motorista, pelas pernas
  const arrasto = CAIU + .5 + 2.75 * macio(entre(d, ...LEVAM)), pe = Math.floor(d * 5.6) % 2 + 1, bracos = arrasto + 1.42, pernas = arrasto - 1.45 + 1.2 * vai(d, LEVAM[1], ENTRA.moto);
  return [
    atiradora(d, atirou),
    acode(d, 'cir', CIR, bracos) ?? (d < ENTRA.cir ? figura('bando', 'cir-puxa' + pe, na(bracos, -.1), { vira: -1 })
      : entrando(d, 'bando', 'cir-puxa' + pe, na(bracos, -.1), ENTRA.cir, { vira: -1, fundo: 1.5 })),
    acode(d, 'moto', MOTO, pernas) ?? (d < ENTRA.moto ? figura('bando', 'moto-puxa' + (3 - pe), na(pernas, .05))
      : entrando(d, 'bando', 'moto-entra', na(pernas, .05), ENTRA.moto)),
    amigo(d, arrasto, pe)
  ].filter(Boolean);
}

export function criaCalcada({ comp, clima, notas, rua, naTela, solta, pessoa, recorta, janela }) {
  let disparos = 0, espalhou = false, recuo = 0;
  // cada tiro: clarao na janela da viatura, um risco no ar e faisca onde bate
  function atira(t, boca) {
    for (; disparos < TIROS.length && t >= TIROS[disparos]; disparos++) {
      const [x, y, z] = boca, alvo = ALVOS[disparos], [vx, vy, vz] = alvo.map((q, i) => (q - boca[i]) * 7), r = Math.random;
      solta({ o: 'faisca', x, y, z, vx, vy, vz, raio: .035, cor: [9, 6.5, 3], dura: .14 }); solta({ o: 'clarao', x, y, z, raio: 1.6, cor: [9, 5.5, 2], dura: .12 });
      if (disparos < 2) for (let i = 0; i < 14; i++) solta({
        o: 'faisca', x: alvo[0], y: alvo[1], z: alvo[2], vx: 2 + 5 * r(), vy: 4 * r(), vz: 6 * r() - 2, cai: 12, raio: .02, cor: [6, 3.4, 1], dura: .25 + .3 * r()
      });
    }
  }
  // chegam uma atras da outra e freiam de lado
  function policia(d) {
    const freia = (de, ate, a, b) => mistura(ate, de, (1 - entre(d, a, b)) ** 2.2);
    return [
      viatura(1, -2.6, freia(-46, -16.5, 0, 1.0), .42 * vai(d, .5, 1.0), { freia: d < 1.1 }),
      viatura(2, -5.6, freia(-74, -20.5, .2, 1.9), -.36 * vai(d, 1.3, 1.9), { freia: d < 2 })
    ];
  }
  // a mala escapa da mao dele, gira no ar, bate no chao e abre
  function desenhaMala({ q, cai }, [x, y, m], luz) {
    const a = prende(cai / .55), escala = m / METRO, c = Math.cos(4.6 * a), s = -Math.sin(4.6 * a);
    if (a < 1) comp.camada('abertura/mala', { pesos: luz, quadro: 0, pivo: [640, 434], anda: [x - 640, y - 434 - escala * (148 - 118 * a + 420 * a * (1 - a))], escala, m: [c, s, -s, c] });
    else comp.camada('abertura/mala', { pesos: luz, quadro: 1, pivo: [640, 550], anda: [x - 640, y - 550], escala });
    if (cai > .16 && !espalhou) { espalhou = true; notas.solta(46, [q[0], 1.5, q[2]], [.4, 3.3, -.2], [2.3, 1.7, 2.3], 6); }
  }
  return {
    comeca() { notas.limpa(); disparos = 0; espalhou = false; recuo = 0; },
    desenha(t, vista, dt) {
      const d = t - RUA, tiro = depois(TIROS, t, .10), resposta = depois(RESPOSTA, t, .11), cai = d - PEGOU, viaturas = policia(d), gente = todos(d, resposta > 0);
      recuo = mola(recuo, tiro > .5 || resposta > .5 ? 1 : 0, 18, dt);
      const mundo = janela(mistura(500, 590, vai(d, .4, 3.6)), 292, 1.30 + .006 * d, 5 * recuo + 1.1, t), boca = [-3.7, 1.12, mistura(-46, -16.5, 1 - (1 - entre(d, 0, 1)) ** 2.2) + 1.2];
      atira(t, boca);
      rua(vista, mundo, t, dt, {
        ...CAMERA, van: { ...VAN, giro: 0, aberta: d < FECHA }, viaturas, sombras: gente.filter(g => !(g.dentro > .15)).map(g => [g.q[0], g.q[2]]),
        brilhos: [-.72, .72].map(e => ({ x: VAN.x + e, y: .86, z: VAN.z + 2.75, raio: .34, cor: [2.2, 1.9, 1.4] }))
      });

      // do mais longe para o mais perto, a mala no meio deles
      const longe = ({ q }) => (q[0] - CAMERA.olho[0]) * Math.sin(CAMERA.giro) + (q[2] - CAMERA.olho[2]) * Math.cos(CAMERA.giro);
      if (cai >= 0) { const a = prende(cai / .55); gente.push({ mala: true, cai, q: na(CAIU - .25 - a, .35 + .75 * a) }); }
      const vermelho = pisca(t * 60), perto = .35 + .65 * vai(d, 0, 1), giroflex = [.10 + perto * vermelho, .10, .10 + 1.1 * perto * (1 - vermelho)];
      const [direita, alto] = naTela([VAN.x + .98, 1.95, VAN.z + .36]);     // o canto da porta: quem entrou some atras do batente
      for (const g of gente.sort((a, b) => longe(b) - longe(a))) {
        const onde = naTela(g.q), [x, y, m] = onde, escala = m / METRO;
        if (g.mala) { desenhaMala(g, onde, [.5, giroflex, .16, .55, .3]); continue; }
        // da esquerda vem a policia e o clarao dos tiros; perto da porta, a luz de dentro da van
        const porta = prende(1 - Math.hypot(g.q[0] - VAN.x - .9, g.q[2] - VAN.z + .2) / 3.2), claro = tiro * prende(1.5 - (g.q[2] + 13) / 9),
          luz = [.36 + .45 * porta, giroflex.map((q, i) => q + [2.6, 1.7, .8][i] * claro), .16 + .6 * resposta, .44, .10 + 1.15 * porta];
        if (g.dentro > 0) recorta(direita, g.dentro > .3 ? alto : undefined, mundo);
        pessoa(g.folha, g.pose, x, y, escala, luz, { vira: g.vira, opaco: g.dentro > 0 ? prende((1 - g.dentro) * 4) : 1 });
        if (g.dentro > 0) recorta();
        if (g.cano && resposta > 0) {
          const { nomes, pontos } = comp.imagem('abertura/bando'), [px, py] = pontos[nomes.indexOf('ati-atirar2')][3];      // a boca do cano
          clima.clarao(x - (px - 640) * escala, y + (py - 550) * escala, 110 * resposta, [9, 5.5, 2.2], { mundo, pontas: 5, vira: Math.PI });
        }
      }
      if (tiro > 0) { const [x, y, m] = naTela(boca); clima.clarao(x, y, 1.2 * m * tiro, [10, 6.4, 2.8], { mundo, pontas: 6, vira: .2 }); }
      notas.anda(dt, .19); notas.desenha(naTela, [.46 + .5 * giroflex[0], .44, .42 + .4 * giroflex[2]], .19);
      return { mundo, escuro: .45, flash: vezes([1, .7, .4], .22 * tiro) };
    }
  };
}
