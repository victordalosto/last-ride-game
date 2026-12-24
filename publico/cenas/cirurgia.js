// Quem opera, em tres partes: o bisturi que abre a pele, a bala que rola la dentro ou passa por baixo como um caroco, e a agulha
// que fecha. A ponta da ferramenta vai aonde a seta do mouse vai; quem diz o que da para fazer e o desenho.
import { feridaParaTela } from '../../regras/bala.js';
import { COSTURA, PINCA, SANGUE } from '../../regras/numeros.js';
import { mola } from '../palco/palco.js';
import { criaPele, entrePontos, ondeCaroco, IMAGENS_DA_PELE } from '../palco/pele.js';
import { criaSeta } from '../palco/seta.js';
import { criaMesa, OLHAR, IMAGENS_DA_MESA } from './mesa.js';
import { criaAbelha } from './abelha.js';

export const IMAGENS = () => [
  ...IMAGENS_DA_MESA, ...IMAGENS_DA_PELE,
  ...['bala', 'gaze', 'esq', 'braco-e', 'dir', 'braco-d', 'pinca', 'bisturi', 'agulha'].map(n => 'cirurgia/' + n)
];
// onde cada coisa esta nas imagens calculadas: a ponta da ferramenta, o fim da pinca, onde os dois bracos dela se juntam, a bala e o chumaco
const TIP = [.205, .59, 1.06], CABO = [1.24, 1.77, 1.40], PONTA = OLHAR.projeta(TIP), PIVO = OLHAR.projeta(CABO),
  BALA0 = OLHAR.projeta([.03, .372, .946]), GAZE0 = OLHAR.projeta([-.01, .715, 1.05]);
// a abertura na tela: o meio, para os lados, para cima e para baixo. E onde a mao da gaze descansa
const ABERTURA = [641, 521, 165, 78, 72], CANTO = [-352, 132], GIROS = 16, PASSO_GIRO = 2 * Math.PI / GIROS, ACHATA = .60, TAM_BALA = .82;
const LARANJA = [1.9, .62, .08], VERMELHO = [1.9, .22, .05], CREME = [1.25, 1.12, .95], FERRAMENTA = { corte: 'bisturi', bala: 'pinca', costura: 'agulha' };
// do furo da agulha, e de onde a pinca a segura, ate a ponta dela, em pixels
const FURO = [17, -46], SEGURA = [27, -21];

const fica = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), macio = x => x * x * (3 - 2 * x), entre = (a, b, t) => a + (b - a) * t,
  gira = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)],
  // o chao da ferida visto de cima e de lado: um giro vira elipse
  oval = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s * ACHATA, -s / ACHATA, c]; };
// para que lado da tela cada braco da pinca se afasta quando ela abre, e quanto mede dali ate a ponta
const BRACOS = (() => {
  const a = TIP.map((v, i) => v - CABO[i]), n = Math.hypot(...a), o = [-a[2] / n, .25, a[0] / n], l = Math.hypot(...o),
    q = OLHAR.projeta(TIP.map((v, i) => v + o[i] / l * .05)), t = [PONTA[0] - PIVO[0], PONTA[1] - PIVO[1]],
    lado = Math.sign(-t[1] * (q[0] - PONTA[0]) + t[0] * (q[1] - PONTA[1]));
  return [lado, -lado];
})();
// fechando, a pele se junta numa linha quase reta
export const FENDA = COSTURA.marcas.map(u => [u, COSTURA.w + .03 * Math.sin(u * 7)]);
const FECHADA = .012, PARADA = .045, PERTO = .125, NA_BALA = .072, CALCULADA = .06, COMPRIDA = 1.606;   // meia abertura entre as pontas

/** De limpa, 0, ate nao se ver mais nada, 1. */
const quantoSangue = F => fica((F.sangue - SANGUE.minimo) / (SANGUE.cobre - SANGUE.minimo));
/** O ponto da linha de corte na fracao f dela. */
const noCorte = (linha, f) => {
  const k = fica(f) * (linha.length - 1), i = Math.min(linha.length - 2, Math.floor(k)), [a, b] = [linha[i], linha[i + 1]];
  return [entre(a[0], b[0], k - i), entre(a[1], b[1], k - i)];
};
/** Onde a bala solta aparece dentro da ferida: inteira, para antes da borda. Do lado de fora ela e so um caroco. Nunca meia bala. */
export function ondeSeVe({ u, w }) {
  const r = Math.hypot(u, w) || 1e-6, k = r < .70 ? r : Math.min(.84, .70 + (r - .70) * .45);
  return [u * k / r, w * k / r];
}

export async function criaCirurgia(palco) {
  const abelha = criaAbelha(palco.comp);
  const { comp } = palco; await comp.carrega(IMAGENS()); const mesa = criaMesa(palco), pele = criaPele(palco), seta = criaSeta(palco);
  const E = {
    parte: null, vao: 0, fora: 0, aceso: 0, vazio: 0, nao: 0, flash: 0, sobe: 0, naPele: 1, sai: null,
    ferramenta: null, troca: 0, abre: PARADA, cose: 0,
    gaze: [...CANTO], desce: 0, mao: 1, suja: 0, nova: null,
    braco: 0, bala: 0, vBala: 0,                              // o braco e a bala indo atras da forca da van, em radianos
    aperta: 0, onde: [0, 0, 0, 0], aflito: false,             // a carne se contraindo em volta da ponta
    faixa: 0, risco: 0                                        // a faixa em volta da linha, e o quanto a lamina esta para sair dela
  };

  // ---------- a pele e o que esta nela ----------
  function barriga(F, p, s, dt) {
    const { parte, corte: C } = F, primeira = E.parte === null, alvo = parte === 'bala' ? 1 : parte === 'costura' ? .20 : .03;
    if (parte === 'corte') E.vao = macio(F.abre); else E.vao = primeira ? alvo : mola(E.vao, alvo, parte === 'bala' ? 9 : 5, dt);
    E.parte = parte;
    // quanto a pele esta aberta em cada altura da linha: um risco vermelho atras da lamina, a ferida inteira, ou a fenda entre os pontos
    const L = C.linha, [u0] = L[0], lado = Math.sign(L[L.length - 1][0] - u0), ate = (noCorte(L, C.feito)[0] - u0) * lado, cortando = parte === 'corte',
      risco = u => {
        const t = (u - u0) * lado, falta = ate - t;
        return t > 0 && falta > 0 ? .10 * macio(fica(t / .12)) * macio(fica(falta / .09)) : 0;
      };
    // costurada, sobra um risco vermelho entre um ponto e outro
    const vao = u => { if (!cortando) return Math.max(E.vao * entrePontos(F.pontos ?? [], u), .012); const r = risco(u); return r + (1 - r) * E.vao; },
      caneta = u => { const t = (u - u0) * lado; return cortando && t > ate && t > -.01 && t < 1.85 ? 1 - E.vao : 0; };
    // ate onde a lamina pode sair da linha sem riscar
    E.faixa = mola(E.faixa, cortando && F.abre <= 0 ? C.cortando ? 1 : .45 : 0, 8, dt); E.risco = mola(E.risco, C.cortando ? fica((C.desvio - .4) / .5) : 0, 20, dt);
    // a bala: inteira la dentro, ou so um caroco
    const B = F.bala; E.fora = mola(E.fora, B?.embaixo ? 1 : 0, 20, dt);
    const [x, y] = B ? ondeCaroco(B) : [0, 0], alto = B && !B.presa ? macio(fica((E.fora - .25) / .75)) * E.vao : 0;
    // o sangue enche a ferida. Fechada, ele sai do buraco da bala e do que ja foi cortado, fica por perto, e so no fim cobre tudo
    const cheio = quantoSangue(F), tudo = macio(fica((cheio - .55) / .45)), pele0 = fica(1 - 2.2 * (E.vao - (cortando ? 0 : .20))),
      corte = [Math.min(u0, u0 + (ate - .05) * lado), Math.max(u0, u0 + (ate - .05) * lado), pele0 * cheio ** 2.2 * fica(ate / .15)],
      furo = [-.06 - .9 * tudo, .03 + .9 * tudo, pele0 * fica((cheio - .2) / .8)];
    E.aceso = mola(E.aceso, parte === 'bala' && F.anel.dentro ? 1 : 0, 14, dt);
    pele.desenha({
      pesos: p, s, vao, caneta, linha: cortando || E.vao > .97 ? L : FENDA,
      pontas: cortando && E.vao <= 0 ? [Math.min(u0, u0 + ate * lado), Math.max(u0, u0 + ate * lado)] : undefined,
      nivel: E.vao > .1 ? fica(cheio) * .13 : 0, tiro: cortando ? 1 - E.vao : 0, pocas: cortando ? [corte, furo] : [[-.85, .85, pele0 * cheio ** 1.6]],
      caroco: alto > .01 ? { x, y, alto, giro: B.giro } : null, faixa: [E.faixa, E.risco],
      anel: parte === 'bala' ? {
        ...F.anel, aceso: E.aceso * (.92 + .08 * Math.sin(s * 5)), erro: E.nao, enche: B?.presa ? Math.max(.02, B.sobe / PINCA.salva) : 0,
        bala: B?.presa ? [B.u, B.w] : B && !B.embaixo ? ondeSeVe(B) : null
      } : null
    });
    // os riscos errados ficam. Com a ferida aberta, so o que passa da borda dela
    for (const [u, w, du, dw] of C.riscos) {
      let de = 0;
      if (E.vao > .3) while (de < 1 && Math.hypot(u + du * de, w + dw * de) < 1.13) de += .05;
      if (de < .9) pele.traco('risco', feridaParaTela([u + du * de, w + dw * de]), feridaParaTela([u + du, w + dw]), p, { grosso: 2.0 });
    }
  }
  // dentro do circulo ela brilha, mesmo com a luz da maca apagada
  const iluminada = ([maca, ...outras]) => [Math.max(maca, .85 * E.aceso), ...outras];
  function solta(F, p) { // a bala solta la dentro
    const B = F.bala;
    if (!B || B.presa || E.fora > .55 || E.vao < .3) return;
    const [u, w] = ondeSeVe(B), k = 1 + E.fora * .5, [x, y, z] = feridaParaTela([u * k, w * k]),
      g = ((B.giro / PASSO_GIRO) % GIROS + GIROS) % GIROS, q = Math.round(g), acesa = entre(.86, 1.9, E.aceso), cheio = quantoSangue(F) * .13;
    comp.camada('cirurgia/bala', {
      pesos: iluminada(p), quadro: q % GIROS, pivo: BALA0, anda: [x - BALA0[0], y - BALA0[1]],
      escala: TAM_BALA * BALA0[2] / z, m: oval(-(g - q) * PASSO_GIRO), raio: OLHAR, solto: true, recinto: ABERTURA.map((v, i) => i > 2 ? v * E.vao : v),
      afunda: (.302 + cheio * 1.32 - .28) / .30 - (cheio ? 0 : .1), sombra: fica(1 - cheio / .13), tinta: [acesa, acesa, acesa]
    });
  }
  // as marcas: de onde segue o corte, ou os cinco pares de pontinhos e a linha que ja passou
  function marcas(F, p, s) {
    const pulso = (s * 1.15) % 1, cor = CREME.map((c, i) => entre(c, LARANJA[i], E.nao)), visto = 1 - fica((F.sangue - .30) / .15);
    const pulsa = (x, y, forca, r = 8) => {
      comp.aro(x, y, r + 17 * pulso, (r + 17 * pulso) * .66, { cor, opaco: (1 - pulso) * .85 * forca, grosso: 3 });
      comp.aro(x, y, r * .55, r * .37, { cor, opaco: Math.max(E.nao, .65 * forca), grosso: r * .7 });
    };
    if (F.parte === 'corte' && F.abre <= 0 && !F.corte.cortando) { const [x, y] = feridaParaTela(noCorte(F.corte.linha, F.corte.feito)); pulsa(x, y, Math.max(.35, visto), 10); }
    if (!F.pontos || E.vao > .5) return;
    const { u, w } = F.pinca, longe = F.pontos.map(q => q.feito > 0 ? 9 : Math.hypot(q.u - u, q.w - w)), perto = longe.indexOf(Math.min(...longe));
    F.pontos.forEach((q, i) => {
      const [x, y] = feridaParaTela([q.u, q.w]);
      if (q.feito <= 0) {
        for (const dy of [-25, 27]) pele.traco('caneta', [x, y + dy], [x + .5, y + dy], p, { grosso: 4.2, forca: .4 + .6 * visto });
        if (F.parte === 'costura') pulsa(x, y, (i === perto ? 1 : .4) * Math.max(.3, visto), 7);
      }
    });
    pele.costura(F.pontos, p);
  }

  // a carne se contrai onde vai doer: a bala presa chegando na borda, ou a lamina saindo da linha. Ele faz careta antes
  function aflicao(F, s, dt) {
    const { u, w } = F.pinca, r = Math.hypot(u, w) || 1e-6, B = F.bala, C = F.corte;
    let k = 0, onde = E.onde;
    if (F.parte === 'corte' && C.cortando) {
      k = C.desvio; const [x, y] = feridaParaTela([u, w]), [lx, ly] = feridaParaTela(noCorte(C.linha, C.feito)), l = Math.hypot(x - lx, y - ly) || 1;
      onde = [lx, ly, 13 * (x - lx) / l, 13 * (y - ly) / l];
    } else if (B?.presa && B.sobe < PINCA.salva) {
      k = fica((r - .50) / (PINCA.borda - .50)); const [cx, cy, rx, , ry] = ABERTURA, a = u / r, b = w / r, l = Math.hypot(a * rx, b * ry);
      onde = [cx + rx * a, cy + ry * b, -18 * a * rx / l, -18 * b * ry / l];
    }
    E.aperta = mola(E.aperta, k, k > E.aperta ? 22 : 9, dt); E.aflito = k > (E.aflito ? .5 : .68); if (k > 0) E.onde = onde;
    const [x, y, dx, dy] = E.onde, f = macio(E.aperta) * (1 + .09 * Math.sin(s * 31));
    return E.aperta > .02 ? [x, y, dx * f, dy * f, macio(E.aperta)] : undefined;
  }

  // ---------- a mao da gaze: descansa no canto; apertando, desce, tapa a ferida e o chumaco vai ficando vermelho ----------
  function esquerda(F, manual, p, s, dt) {
    const aperta = F.mao === 'aperta', fica0 = F.mao === 'gaze';
    let alvo = aperta || fica0 ? [0, 0] : CANTO;
    if (F.ajuda && !fica0) { // a mao e de quem ajuda, e vai onde o mouse dele vai
      const [x, y] = feridaParaTela([F.ajuda.u, F.ajuda.w]), k = aperta ? .35 : 1;
      alvo = [(x - GAZE0[0]) * k, (y - GAZE0[1]) * k - (aperta ? 0 : 26)];
    }
    E.gaze = E.gaze.map((g, i) => mola(g, alvo[i], aperta ? 32 : 13, dt));
    E.desce = mola(E.desce, aperta || fica0 || !F.ajuda ? 1 : 0, 26, dt); E.mao = mola(E.mao, fica0 ? 0 : 1, 9, dt);
    // encharcado, a mao leva embora e volta com um novo. Se precisar dela antes, ela vem
    if (!E.nova && F.gaze < E.suja && E.suja > .4) E.nova = { t: 0 };
    let some = 0;
    if (E.nova && !aperta) {
      E.nova.t += dt; const t = E.nova.t / .6; some = Math.sin(Math.PI * fica(t));
      if (t > .5) E.suja = 0;
      if (t >= 1) E.nova = null;
    } else { E.nova = null; E.suja = F.gaze; }
    const alto = (1 - E.desce) * .5 + E.sobe * .6, k = 1 + .10 * alto, treme = aperta ? 1.6 * Math.sin(s * 2.6) : 0,
      x = E.gaze[0] - 620 * some, y = E.gaze[1] + 90 * some - 60 * E.sobe + treme, sombra = 1 - .6 * alto,
      // com o tablet na esquerda, quem aperta e a direita: a mesma mao, espelhada
      em = (dx = 0, dy = 0) => manual
        ? { pesos: p, pivo: [GAZE0[0], GAZE0[1]], anda: [-x - dx, y + dy], escala: k, m: [-1, 0, 0, 1], sombra }
        : { pesos: p, pivo: [GAZE0[0], GAZE0[1]], anda: [x + dx, y + dy], escala: k, sombra };
    E.maoEsquerda = em();
    comp.camada('cirurgia/gaze', { ...em(), mancha: [.80 - .92 * E.suja, .13], guarda: 6 });
    if (E.mao > .02) {
      const vai = 1 - E.mao, m = em(CANTO[0] * 1.6 * vai, CANTO[1] * 1.6 * vai);
      comp.camada('cirurgia/braco-e', { ...m, sombra: 0, guarda: 4 }); comp.camada('cirurgia/esq', { ...m, sombra: sombra * E.mao, guarda: 3 });
    }
  }

  // ---------- a mao da ferramenta ----------
  function direita(F, p, [Fu, Fw], s, dt) {
    const P = F.pinca, B = F.bala, presa = !!B?.presa; if (B && !presa) E.sai = null;
    const quer = E.sai ? E.ferramenta : FERRAMENTA[F.parte] ?? null;
    if (E.troca === 0 && E.ferramenta === null && quer) E.ferramenta = quer;
    // troca de ferramenta fora da tela. Sem ferramenta para usar, a mao nao volta
    if (quer !== E.ferramenta || E.troca > 0) {
      E.troca += dt / .5;
      if (E.troca >= .5 && quer !== E.ferramenta) { E.ferramenta = quer; E.troca = .5; }
      if (quer === null) E.troca = Math.min(.5, E.troca);
      if (E.troca >= 1) E.troca = 0;
    }
    const longe = Math.sin(Math.PI * E.troca); if (E.ferramenta === null) return;
    E.sobe = mola(E.sobe, P.levantada || P.fora > 0 ? 1 : 0, 14, dt);
    E.naPele = mola(E.naPele, Math.hypot(P.u, P.w) < 1 && E.vao > .5 ? 0 : 1, 18, dt);
    const [cx, cy, cz] = feridaParaTela([P.u, P.w]); let sobe = presa ? B.sobe * .22 : 0, [x, y] = feridaParaTela([P.u, P.w], sobe), leva = presa;
    if (E.sai) { // a bala saiu: vai para a bandeja, cai, e a mao volta
      E.sai.t += dt; const t = E.sai.t, k = macio(fica(t / .7)), v = macio(fica((t - 1.0) / .45)), [ax, ay] = feridaParaTela([P.u, P.w], .22);
      x = entre(entre(ax, 1120, k), cx, v); y = entre(entre(ay, 545, k) - 120 * Math.sin(Math.PI * k), cy, v); leva = t < .74; sobe = .3 * (1 - v);
      if (v === 1) E.sai = null;
    }
    // a van puxa: o braco vai atras da forca e treme de esforco, e a bala balanca na ponta
    const usa = P.fechada, forca = Math.min(1, Math.hypot(Fu, Fw)), treme = usa ? .010 * forca * (Math.sin(s * 97) + Math.sin(s * 61 + 1)) / 2 : 0;
    E.braco = mola(E.braco, usa ? .15 * Fu + .05 * Fw : 0, 10, dt);
    E.vBala += ((fica(-.75 * Fu - .25 * Fw, -.8, .8) - E.bala) * 130 - E.vBala * 3.6) * dt; E.bala += E.vBala * dt;
    const agulha = E.ferramenta === 'agulha', passando = agulha ? (F.pontos ?? []).find(q => q.feito > 0 && q.feito < 1)?.feito ?? 0 : 0;
    E.cose = mola(E.cose, passando, 24, dt); const volta = Math.sin(Math.PI * E.cose);
    const alto = Math.max(sobe / .3, E.sobe, E.naPele), a = E.braco + treme + (E.ferramenta === 'bisturi' && usa ? .035 : 0) - .10 * volta,
      esc = PONTA[2] / (cz * (1 - .11 * alto)) * (1 + .09 * E.sobe), seg = agulha ? SEGURA : [0, 0],
      dx = x - PONTA[0] + seg[0] * esc + 78 * E.sobe + 620 * longe - 12 * volta, dy = y - PONTA[1] + seg[1] * esc - 112 * E.sobe + 190 * longe + 9 * volta,
      em = { pesos: p, pivo: PONTA.slice(0, 2), m: gira(a), anda: [dx, dy], escala: esc };
    comp.camada('cirurgia/dir', {
      ...em, m: gira(0), escala: 1, anda: [cx - PONTA[0] + seg[0] + 78 * E.sobe + 620 * longe + 60 * sobe, cy - PONTA[1] + seg[1] + 30 * E.sobe + 80 * sobe],
      soSombra: true, sombra: (1 - .65 * Math.max(E.sobe, sobe * 2)) * (1 - longe)
    });
    if (agulha && F.parte === 'costura') linhaDaAgulha(F, p, [x + 78 * E.sobe + 620 * longe, y - 112 * E.sobe + 190 * longe], esc);
    // a sombra da bala no fundo do circulo diz onde ela esta, por mais alto que ja tenha subido
    if (presa) comp.camada('cirurgia/bala', {
      pesos: p, quadro: 3, pivo: BALA0, anda: [cx - BALA0[0], cy - BALA0[1]], escala: TAM_BALA * BALA0[2] / cz, raio: OLHAR, solto: true, recinto: ABERTURA,
      soSombra: true, sombra: 1 - .4 * B.sobe
    });
    E.maoDireita = em;
    comp.camada('cirurgia/braco-d', { ...em, sombra: 0, guarda: 4 }); comp.camada('cirurgia/dir', { ...em, sombra: 0, guarda: 3 });
    if (E.ferramenta === 'bisturi') return comp.camada('cirurgia/bisturi', { ...em, guarda: 3 });
    // a pinca abre mais quando da para pegar
    const pode = F.parte === 'bala' && F.anel.dentro && B && Math.hypot(P.u - B.u, P.w - B.w) < .45;
    E.abre = mola(E.abre, leva ? NA_BALA : agulha || usa ? FECHADA : pode ? PERTO : PARADA, leva || usa ? 40 : 16, dt);
    const braco = i => { // gira em torno de onde os dedos seguram, junto com a mao
      const g = BRACOS[i] * (E.abre - CALCULADA) / COMPRIDA, [c, d] = [Math.cos(a) * esc, Math.sin(a) * esc], u = PIVO[0] - PONTA[0], w = PIVO[1] - PONTA[1];
      comp.camada('cirurgia/pinca', {
        pesos: p, quadro: i, pivo: PIVO.slice(0, 2), m: gira(a + g), escala: esc, anda: [c * u - d * w - u + dx, d * u + c * w - w + dy], guarda: 3
      });
    };
    braco(0);
    if (leva) comp.camada('cirurgia/bala', { // entre um braco da pinca e o outro
      pesos: iluminada(p), quadro: 14, pivo: BALA0.slice(0, 2), anda: [x - BALA0[0], y - BALA0[1]], escala: TAM_BALA * 1.06, m: gira(a + E.bala), sombra: 0,
      tinta: [1.15, 1.15, 1.15]
    });
    braco(1);
    if (agulha) comp.camada('cirurgia/agulha', { // gira presa na ponta da pinca: a ponta dela entra na pele e sai do outro lado
      pesos: p, pivo: [PONTA[0] + SEGURA[0], PONTA[1] + SEGURA[1]], anda: [dx - SEGURA[0], dy - SEGURA[1]], escala: esc, m: gira(a - 1.1 * volta), guarda: 3
    });
  }
  // do furo da agulha ate o ultimo ponto dado, com folga
  function linhaDaAgulha(F, p, [x, y], esc) {
    const feitos = (F.pontos ?? []).filter(q => q.feito > 0), q = feitos[feitos.length - 1], de = [x + FURO[0] * esc, y + FURO[1] * esc],
      para = q ? feridaParaTela([q.u, q.w]).map((v, i) => v + [13, -19][i]) : [de[0] + 120, de[1] + 150], cai = q ? 46 : 60;
    let antes = de;
    for (let i = 1; i <= 9; i++) {
      const t = i / 9, k = 1 - t, m = [(de[0] + para[0]) / 2, Math.max(de[1], para[1]) + cai],
        agora = [0, 1].map(j => k * k * de[j] + 2 * k * t * m[j] + t * t * para[j]);
      pele.traco('fio', antes, agora, p, { grosso: 1.5, forca: q ? 1 : 1 - t * .9 }); antes = agora;
    }
  }

  // a seta do mouse. A ferramenta em uso pode ficar para tras, ou ser levada pela van: uma linha de pontos vai da ponta ate a seta.
  // null: a do sistema esta na tela, por cima de um cartao, e duas setas parecem defeito
  function aponta(F, manda, onde) {
    const [tx, ty] = feridaParaTela([F.pinca.u, F.pinca.w]), [x, y] = onde ?? [tx, ty], C = F.corte, usa = manda && (F.parte === 'corte' && C.cortando || !!F.bala?.presa), longe = Math.hypot(x - tx, y - ty),
      cor = CREME.map((c, i) => entre(c, VERMELHO[i], E.risco));
    if (usa && longe > 16) for (let i = 1, n = Math.round(longe / 10); i < n; i++) comp.aro(entre(tx, x, i / n), entre(ty, y, i / n), .8, .8, { cor, opaco: .8, grosso: 2.8 });
    if (usa && F.parte === 'corte') comp.aro(tx, ty, 1.5, 1.5, { cor, grosso: 4 });
    seta(x, y, cor, F.pinca.levantada || F.pinca.fora > 0 ? .6 : 1);
  }

  return {
    desenha(v, ev, vista, dt) {
      const F = v.ferida, s = v.tique / 60, manual = v.eu.manual;
      for (const e of ev) {
        if (e.e === 'espetada') E.flash = 1;
        if (e.e === 'vazio') E.vazio = 1;
        if (e.e === 'tranco') E.vBala += Math.sin(v.tique) * 7 * e.forca;
        if (e.e === 'tlim' || e.e === 'salva') E.sai ??= { t: 0 };
      }
      E.flash = Math.max(0, E.flash - dt * 1.7); E.vazio = Math.max(0, E.vazio - dt * 1.5);
      E.nao = fica(E.vazio * 3) * (.7 + .3 * Math.cos(E.vazio * 28)); // clicou fora do lugar: pisca duas vezes, laranja
      const contrai = aflicao(F, s, dt), { p, mundo, escuro } = mesa.comeca(v, ev, vista, dt, { contrai, aflito: E.aflito });
      barriga(F, p, s, dt); solta(F, p); marcas(F, p, s);
      esquerda(F, manual, p, s, dt); if (!manual) direita(F, p, v.van.forca, s, dt);
      if (!manual) E.ferramenta && E.maoDireita ? abelha.desenha(v, 'cirurgia', E.maoDireita, p, mundo) : abelha.desenha(v, 'cirurgiaE', E.maoEsquerda, p, mundo);
      mesa.termina(v, dt, mundo); if (!manual && vista.mouse !== null) aponta(F, v.eu.manda, vista.mouse);
      return { mundo, flash: [E.flash, .05 * E.flash, .07 * E.flash], escuro };
    },
  };
}
