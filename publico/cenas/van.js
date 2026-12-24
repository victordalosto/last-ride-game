// Quem esta solto: a van em corte, com todos la dentro e a cidade passando. Nada aqui diz o que vem na rua.
import { criaCidade } from '../palco/cidade.js';
import { criaClima, tremula } from '../palco/clima.js';
import { criaMonitor } from '../palco/monitor.js';
import { boca, criaSacudida, criaTelinha, mola, pisca } from '../palco/palco.js';
import { ALCAS, LUZ } from '../../regras/numeros.js';
import { criaAbelha } from './abelha.js';

// a camera de imagens/van.glsl: 1 unidade sao uns 97 pixels
const FOCO = 360 * 4.06, OLHO = [.58, 1.95, 15];
export const naVan = (x, y = 0, z = 0) => {
  const k = FOCO / (OLHO[2] - z);
  return [640 + (x - OLHO[0]) * k, 360 - (y - OLHO[1]) * k, k * OLHO[2] / FOCO];
};
const placa = (x, y, z, l, a) => [[-l, a], [l, a], [-l, -a], [l, -a]].map(([dx, dy]) => [...naVan(x + dx, y + dy, z).slice(0, 2), 1]);
const MONITOR = placa(-2.16, 2.38, -1.25, .375, .205), PAINEL = placa(-.30, 3.02, -.53, .46, .155), BARRA = 3.44;

const PASSOS = ['andar1', 'andar1b', 'andar2', 'andar2b', 'andar3', 'andar3b', 'andar4', 'andar4b'],
  ATRAS_DA_MACA = new Set(['operar', 'massagem1', 'massagem2', 'choque']);
// quanto da van passa em um ciclo de passos. E o que faz o pe ficar parado no chao: correndo, igual a PASSADA em imagens/poses.mjs
const CICLO = { corre: 2.6, manca: 1.68 }, CORRENDO = 2.2;
// onde a caixinha e o extintor estao na imagem deles, em pixels, para levar ate a mao
const CAIXINHA = [445, 455], EXTINTOR = naVan(1.64, 1.49, .05), MURO = { boca: [134, -170], coice: [125, -206], bico: [87, -154] };
// o fogo: em pixels, a base de cada lingua, largura, altura e o ritmo. Com a luz que ele joga em volta
const CHAMAS = {
  painel: [[3.92, 1.66, 150, 150, 0], [3.72, 1.62, 96, 104, 3], [4.10, 1.20, 90, 150, 5], [3.86, .02, 96, 90, 8]],
  armario: [[1.06, 1.90, 128, 150, 1], [1.10, 1.18, 136, 170, 4], [.86, .34, 120, 150, 6], [1.24, .02, 120, 100, 9]],
  traseira: [[-4.34, .0, 150, 250, 2], [-4.60, .9, 90, 230, 5], [-3.98, -.02, 110, 140, 7], [-4.20, -.10, 130, 100, 11]]
}, MEIO_DO_FOGO = { painel: [3.9, 2.1], armario: [1.08, 1.9], traseira: [-4.3, 1.1] };
const FOGO = [1, .44, .10], gira = (a, e = 1) => [Math.cos(a) * e, Math.sin(a) * e, -Math.sin(a), Math.cos(a)];

export const IMAGENS = () => [
  'fundo', 'fundos', 'medo', 'apagado', 'encharcada', 'dinheiro', 'vidro', 'alca', 'coisas', 'extintor', ...['moto', 'cir', 'ati'].flatMap(p => [p, p + '-fala'])
].map(n => 'van/' + n);

export async function criaVan(palco) {
  const abelha = criaAbelha(palco.comp);
  // naquele ponto pende o painel da seta
  const { comp, gl } = palco, cidade = criaCidade(gl), clima = criaClima(gl), monitor = criaMonitor(gl),
    painel = criaTelinha(gl, 368, 124), sacudida = criaSacudida(), corpos = new Map(),
    alcas = ALCAS.filter(x => x !== -.2).map(x => ({ x, a: 0, v: 0 }));
  // o volante, claro contra o painel escuro: sem ele, quem dirige parece de bracos cruzados
  const roda = criaTelinha(gl, 144, 208), [vx, vy] = naVan(3.50, 1.62, 0), VOLANTE = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [vx + i * 48, vy + j * 69.3, 1]);
  {
    const { x } = roda; x.clearRect(0, 0, 144, 208); x.translate(72, 104); x.rotate(-.5); x.lineCap = 'round';
    const aro = (l, c) => { x.lineWidth = l; x.strokeStyle = c; x.beginPath(); x.ellipse(0, 0, 25, 71, 0, 0, 7); x.stroke(); };
    const raio = (l, c) => { x.lineWidth = l; x.strokeStyle = c; x.beginPath(); for (const a of [-1.75, .25, 2.2]) { x.moveTo(0, 0); x.lineTo(25 * Math.cos(a), 71 * Math.sin(a)); } x.stroke(); };
    aro(17, '#2b1d33'); raio(13, '#2b1d33'); raio(7, '#a88c66'); aro(10, '#d8bd8d'); x.translate(-2, -1.5); aro(3.5, '#fff1cf');
    x.fillStyle = '#8c7252'; x.beginPath(); x.ellipse(2, 1.5, 8, 15, 0, 0, 7); x.fill(); roda.sobe();
  }
  let seta = null, zoom = 0, meio = 640, abertos = 0, tiro = 9;
  await comp.carrega(IMAGENS());

  function desenhaSeta(qual) { // -1 e 1 acendem um lado; o outro fica apagado, mas a vista
    if (qual === seta) return;
    seta = qual; const { x } = painel; x.fillStyle = '#000'; x.fillRect(0, 0, 368, 124);
    for (const e of [-1, 1]) {
      x.save(); x.translate(184 + e * 88, 62); x.scale(e, 1);
      x.fillStyle = qual === e ? '#ffc23d' : '#2c2438';
      if (qual === e) { x.shadowColor = '#ffa21f'; x.shadowBlur = 16; }
      x.beginPath(); x.moveTo(-56, -15); x.lineTo(4, -15); x.lineTo(4, -40); x.lineTo(56, 0);
      x.lineTo(4, 40); x.lineTo(4, 15); x.lineTo(-56, 15); x.fill(); x.restore();
    }
    painel.sobe();
  }

  // a luz que chega numa pessoa depende de onde ela esta: perto da lampada, perto da porta de tras, na cabine, perto do fogo.
  // Vem pela esquerda ou pela direita da tela; de costas para la, a imagem dela esta espelhada
  function luzEm(x, vira, v, L) {
    const cab = x > 1.96, pol = v.policia.brilho * (1 + .5 * abertos) * Math.exp(-(x + 4.3) / 3.4) * (cab ? .25 : 1), { pis } = L,
      e = [pol * (1.25 * pis + .12 * (1 - pis)), pol * (.10 * pis + .42 * (1 - pis)), pol * (.06 * pis + 1.3 * (1 - pis))], d = [0, 0, 0];
    if (L.fogo > 0) {
      const dx = L.onde[0] - x, k = L.fogo * 2.6 / (1 + dx * dx * .55);
      for (let i = 0; i < 3; i++) (dx < 0 ? e : d)[i] += k * FOGO[i];
    }
    if (L.tiro > 0) { const k = L.tiro * 3.2 * Math.exp(-Math.max(0, x + 4.6) / 2.6); for (let i = 0; i < 3; i++) e[i] += k * [1, .74, .40][i]; }
    const poste = L.poste(x);
    return [
      cab ? 0 : v.luz.maca * (.16 + .62 * Math.exp(-(((x + 1.4) / 2.2) ** 2))),
      vira > 0 ? e : d, vira > 0 ? d : e, (.94 - .34 * v.ceu) * L.geral + .55 * poste,
      (cab ? .95 : .10) * (1 - .82 * v.ceu) + (cab ? .10 : 0) + .30 * poste
    ];
  }

  // Que quadro mostrar. Correndo, o passo sai de quanto o corpo andou na tela; parando ou virando de repente, ele derrapa
  function passo(p, c, dt) {
    if (Math.abs(c.x - p.x) > 1.5) { c.x = p.x; c.vel = c.correu = 0; } // trocou de lugar de uma vez: nao correu ate la
    const antes = c.x; c.x = mola(c.x, p.x, 30, dt);
    const andou = dt > 0 ? (c.x - antes) / dt : 0, vel = Math.abs(p.vx ?? 0) > .1 ? p.vx : andou, era = c.vel ?? 0;
    // arranca inclinado para a frente e freia jogado para tras. O tranco dura o tempo da mudanca, e a mola faz o resto
    c.forca = mola(c.forca ?? 0, dt > 0 ? Math.max(-1, Math.min(1, (vel - era) / dt / 26)) : 0, 26, dt);
    c.vel = mola(era, vel, 22, dt);
    c.tomba = (c.tomba ?? 0) + (c.vira ?? 0) * dt; c.vira = (c.vira ?? 0) + ((c.forca * .20 - c.tomba) * 210 - (c.vira ?? 0) * 17) * dt;
    const corre = Math.abs(vel) > CORRENDO, anda = p.pose === 'andar';
    if (c.correu && (!corre || Math.sign(vel) !== Math.sign(c.correu)) && (anda || p.pose === 'parado')) { c.derrapa = .15; c.para = Math.sign(c.correu); }
    c.correu = corre ? vel : 0; c.derrapa = Math.max(0, (c.derrapa ?? 0) - dt);
    c.fase = ((c.fase ?? p.passo ?? 0) + Math.abs(c.x - antes) / (corre ? CICLO.corre : CICLO.manca)) % 1;
    if (c.derrapa > 0 && (anda || p.pose === 'parado')) return { pose: 'freia', vira: c.para };
    if (!anda) return { pose: p.pose, vira: p.vira };
    const i = Math.floor(c.fase * 8) % 8, leva = p.naMao === 'caixinha' || p.naMao === 'extintor';
    return { pose: corre ? (leva ? 'leva' : 'corre') + (i + 1) : PASSOS[i], vira: p.vira, corre };
  }

  function pessoa(p, v, L, dt) {
    const img = comp.imagem('van/' + p.prof), s = v.tique / 60; let c = corpos.get(p.prof);
    if (!c) corpos.set(p.prof, c = { a: 0, x: p.x, y: 0 });
    let { pose, vira, corre } = passo(p, c, dt);
    if (pose === 'atirar' && tiro < .17) pose = 'atirar2';
    if (pose === 'recarregar' && Math.sin(s * 7.5) > 0) pose = 'recarregar2';
    const q = Math.max(0, img.nomes.indexOf(pose)), sentado = pose === 'dirigir', atras = ATRAS_DA_MACA.has(pose),
      z = atras ? -.90 : sentado ? -.10 : .52, [Fu, Fw] = v.van.forca, luz = luzEm(c.x, vira, v, L);
    const mole = sentado ? .02 : p.pose === 'segurar' || p.pose === 'porta' ? .06 : p.pose === 'caido' ? 0 : .085;
    c.a = mola(c.a, Fw * mole + Fu * mole * .35, 9, dt);
    const treme = p.treme > 0 && !sentado ? Math.sin(s * 47) * .008 * p.treme : 0,
      folego = 1 + (p.pose === 'parado' ? .0045 * Math.sin(s * 2.4 + p.lugar * 2) : 0);
    // atras da maca, um pouco menor: a cabeca passa por baixo da placa da seta, e o pe nao afunda no piso
    const [sx, sy, perto] = naVan(c.x, 0, z), k = perto * (atras ? .965 : 1), m = gira(c.a + treme + (c.tomba ?? 0), vira);
    m[3] *= folego;
    const anda = [sx - 640, sy - 550 - (sentado ? 17 : atras ? 4 : 0)];
    const corpo = { pesos: luz, pivo: [640, 550], anda, escala: k, m, z, opaco: p.ligado === false ? .45 : 1 };
    comp.camada('van/' + p.prof, { ...corpo, quadro: q });
    // de volta para o mundo: onde ficaram a boca, as maos e a ponta do que esta nelas
    const onde = ([x, y]) => [640 + anda[0] + k * (m[0] * x + m[2] * y), 550 + anda[1] + k * (m[1] * x + m[3] * y)],
      [labios, maoPerto, maoLonge, ponta] = img.pontos[q];
    // correndo, a cabeca vai sempre igual: a boca de um quadro serve em todos, no lugar certo
    const aberta = boca(p.nivel ?? 0, s), fala = 'van/' + p.prof + '-fala', ref = corre ? 'corre1' : pose.replace(/2$/, ''),
      qFala = aberta ? comp.imagem(fala).nomes.indexOf(ref + (aberta === 2 ? '!' : '')) : -1;
    if (qFala >= 0) {
      const [de] = img.pontos[img.nomes.indexOf(ref)], [ax, ay] = onde(labios), [bx, by] = onde(de);
      comp.camada(fala, { ...corpo, anda: [anda[0] + ax - bx, anda[1] + ay - by], quadro: qFala });
    }
    c.boca = onde(labios); c.mao = onde(p.pose === 'jogar' ? maoLonge : maoPerto);
    c.alto = onde([labios[0] * .6, labios[1] - 62]);
    c.ponta = onde(ponta ?? { atirar: MURO.boca, atirar2: MURO.coice, apagar: MURO.bico }[pose] ?? maoPerto); c.lado = vira;
    // o que vai na mao pende dela, e balanca com o passo. Apagando, o extintor ja esta na imagem
    if (p.naMao && p.pose !== 'apagar') {
      const ext = p.naMao === 'extintor', de = ext ? EXTINTOR : [CAIXINHA[0], CAIXINHA[1] - 16], pende = -(c.tomba ?? 0) * 1.4 + (corre ? .16 * Math.sin(c.fase * 2 * Math.PI) : 0) + c.a;
      comp.camada(ext ? 'van/extintor' : 'van/coisas', {
        pesos: luzEm(c.x, 1, v, L), ...(ext ? {} : { quadro: p.naMao === 'caixinha' ? 0 : 1 }), pivo: [de[0], de[1]],
        anda: [c.mao[0] - de[0], c.mao[1] - de[1]], escala: ext ? 1.06 : .95, m: gira(p.naMao === 'maco' ? 0 : pende)
      });
    }
    return c;
  }

  // a gaze do amigo encharcando, para se ver de longe e gritar: o sangue desce pelo lado dele, pinga e faz uma poca no piso
  function sangra(quanto, p, s) {
    const desce = Math.max(0, Math.min(1, (quanto - .25) / .5)), poca = Math.max(0, (quanto - .7) / .3);
    if (desce > 0) comp.recorte('van/encharcada', p, { opaco: Math.min(1, desce * 5), area: [380, 355, 130, 32 + 72 * desce], beira: 9 });
    if (poca <= 0) return;
    comp.recorte('van/encharcada', p, { opaco: poca, area: [380, 520, 130, 47], beira: 6 });
    const cor = [.52, .02, .035].map(c => c * (.35 + p[0] * .5 + p[3] * .3));
    for (const [i, x] of [-1.43, -1.21, -1.62].entries()) {
      // cada gota leva .45 s para cair e se abre no piso
      const t = (s * (.55 + .5 * poca) + i * .37) % 1 * 1.5, cai = t / .45, [px, py] = naVan(x, Math.max(0, .98 * (1 - cai * cai)), .46);
      if (cai < 1) comp.aro(px, py, 1.1, 2.4, { cor, grosso: 3.4 });
      else if (cai < 1.9) { const k = (cai - 1) / .9; comp.aro(px, py, 3 + 15 * k, 1 + 3 * k, { cor, opaco: .8 * (1 - k), grosso: 1.8 }); }
    }
  }

  // as linguas de fogo de um lugar, e o clarao em volta. de, ate: quais delas, para umas ficarem na frente das pessoas
  function queima(f, s, mundo, de, ate) {
    const t = Math.min(1, f.tamanho);
    for (const [x, y, l, a, fase] of CHAMAS[f.onde].slice(de, ate)) {
      const [px, py, e] = naVan(x, y, -.35), k = (.34 + .74 * t) * (fase > 7 ? Math.max(0, t - .35) * 1.6 : 1);
      if (k > .1) clima.labareda([px - l * k * e / 2, py - a * k * e, l * k * e, a * k * e], Math.min(1, .35 + t), s, fase, mundo);
    }
  }

  return {
    // onde cada um esta, em pixels da cena, para os aneis de voz e os nomes: corpos.get('ati') = { boca, alto, mao }
    corpos, get janela() { return this.mundo; }, mundo: [0, 0, 1280, 720],
    desenha(v, ev, vista, dt) {
      sacudida.leva(ev); tiro += dt; if (ev.some(e => e.e === 'tiro')) tiro = 0;
      const pis = pisca(v.tique), pol = v.policia.brilho, s = v.tique / 60, [Fu, Fw] = v.van.forca, eu = v.eu, todos = [eu, ...v.outros];
      let minhaMao = null;
      // com o bipe tocando a camera chega perto de quem procura, e o resto escurece
      const procura = v.bipe && v.etapa === 'bipe' && !eu.func;
      zoom = mola(zoom, procura ? 1 : 0, 2.6, dt); abertos = mola(abertos, v.van.fundos ? 1 : 0, 14, dt);
      const [ex] = naVan(eu.x, 0, .5);
      meio = mola(meio, ex, 5, dt);
      const l = 1280 - 400 * zoom, a = l * 9 / 16,
        x0 = Math.max(0, Math.min(1280 - l, meio - l / 2)) * Math.min(1, zoom * 1.5),
        y0 = (644 - a) * zoom;
      const base = vista.mundo[2] === 1280 ? [x0, Math.max(0, y0), l, a] : vista.mundo, mundo = sacudida.janela(base, dt);
      this.mundo = mundo;
      comp.comeca(palco.hdr, { ...vista, mundo }); cidade.desenha(v, mundo, pis, dt);
      const maca = v.luz.maca, n = v.ceu, f = v.fogo, geral = v.apagao ? .62 : 1, arde = f ? (.25 + .75 * Math.min(1, f.tamanho)) * tremula(s) : 0,
        L = { pis, geral, fogo: arde, onde: f ? MEIO_DO_FOGO[f.onde] : [0, 0], tiro: tiro < .12 ? (1 - tiro / .12) ** 2 : 0, poste: x => cidade.poste(x) * Math.max(0, n - .35) * 1.5 },
        atras = pol * (1 + .8 * abertos), claro = L.tiro * 5, // de porta aberta entra mais luz da policia
        noFundo = arde * (f?.onde === 'traseira' ? 3.2 : 0),
        p = [
          maca * (1.0 + .02 * Math.sin(s * 2.1)) + (f?.onde === 'armario' ? .16 * arde : 0),
          [.14 + 1.15 * atras * pis + claro + noFundo, .14 + 1.15 * atras * pis + claro * 5 + noFundo * 3.5, .14 + 1.15 * atras * pis + claro * 4 + noFundo * 1.2],
          .14 + 1.15 * atras * (1 - pis), (1.04 - .30 * n + .22 * (1 - maca)) * geral, 1.05 * (1 - .84 * n) + (f?.onde === 'painel' ? 1.3 * arde : 0)
        ];
      comp.fundo('van/fundo', p);
      comp.camada('van/fundos', { pesos: p, quadro: v.van.fundos ? 1 : 0 });
      const cara = { medo: 'van/medo', fraco: 'van/apagado', apagado: 'van/apagado' }[v.amigo?.rosto];
      if (cara) comp.recorte(cara, p, { beira: 8 });
      sangra(v.amigo?.gaze ?? 0, p, s);
      monitor.quadro(v.coracao, dt); comp.telinha(monitor.tex, MONITOR, .8);
      desenhaSeta(v.van.seta && s % (LUZ.setaPisca * 2) < LUZ.setaPisca ? v.van.seta : 0); comp.telinha(painel.tex, PAINEL, 1);
      const macos = Math.ceil(v.mala * 4 - .01);
      if (macos > 0) comp.camada('van/dinheiro', { pesos: p, quadro: 4 - Math.min(4, macos) });
      if (!todos.some(g => g.naMao === 'extintor' || g.pose === 'apagar')) comp.camada('van/extintor', { pesos: luzEm(1.64, 1, v, L).map((q, i) => i === 0 ? .5 * maca : q) });
      // a luz de cada poste entra pelo corte e atravessa a van, da frente para tras
      if (n > .35) { const [x, forca] = cidade.faixa(); clima.faixa(x, 150, [.95, .56, .26].map(c => c * forca * (n - .35) * 1.5), mundo); }
      if (f) {
        const [fx, fy] = naVan(...MEIO_DO_FOGO[f.onde], 0); clima.clarao(fx, fy, 300 + 200 * f.tamanho, FOGO.map(c => c * .34 * arde), { mundo });
        queima(f, s, mundo, 0, 3);
      }

      const gente = [{ ...eu, eu: true }, ...v.outros].sort((a, b) =>
        (ATRAS_DA_MACA.has(b.pose) ? 1 : 0) - (ATRAS_DA_MACA.has(a.pose) ? 1 : 0) || (b.x > 1.9 ? 1 : 0) - (a.x > 1.9 ? 1 : 0)
          || (a.eu ? 1 : 0) - (b.eu ? 1 : 0));
      // as alcas pendem com a van, e batem no vento da porta aberta. Quem se segura puxa a mais perto para a mao
      for (const k of alcas) {
        const vento = abertos * Math.exp(-(k.x + 4) / 2.4);
        k.v += (-k.a * 60 - k.v * 3.2 + Fw * 26 + Math.sin(s * 9 + k.x) * .25 * Math.min(1, v.van.v / 15) + vento * (9 + 14 * Math.sin(s * 13 + k.x * 3))) * dt;
        k.a += k.v * dt;
      }
      const presas = new Map();
      for (const g of gente) if (g.pose === 'segurar') {
        const perto = alcas.reduce((m, k) => Math.abs(k.x - g.x) < Math.abs(m.x - g.x) ? k : m);
        presas.set(perto, g.x + .40 * g.vira);
      }
      for (const k of alcas) {
        k.onde = mola(k.onde ?? k.x, presas.get(k) ?? k.x, 14, dt);
        const [ax, ay] = naVan(k.onde, BARRA, .10), [px, py] = naVan(-1.40, BARRA, .10);
        comp.camada('van/alca', {
          pesos: [p[0] * Math.exp(-(((k.onde + 1.4) / 2.2) ** 2)) + .1, pol * .5 * pis + .07, p[2] * .5, p[3], p[4]],
          pivo: [px, py], anda: [ax - px, ay - py], m: gira(-(presas.has(k) ? 0 : k.a) * .8), escala: .74
        });
      }
      if (v.chao) {
        const [cx, cy, e] = naVan(v.chao.x, .20, .62);
        comp.camada('van/coisas', {
          pesos: luzEm(v.chao.x, 1, v, L), quadro: 0, pivo: CAIXINHA, anda: [cx - CAIXINHA[0], cy - CAIXINHA[1]], escala: e,
          m: gira(1.35)
        });
      }
      const naCabine = (.30 + .55 * (1 - n) + .5 * L.poste(3.5)) * (.6 + .4 * geral) + (f?.onde === 'painel' ? .5 * arde : 0);
      comp.decalque(roda.tex, VOLANTE, { pagina: true, cor: [1, .90, .78].map(q => q * naCabine) });
      for (const g of gente) {
        const c = pessoa(g, v, L, dt);
        if (g.eu && !eu.func && !eu.manual) minhaMao = c.mao;
        // o po do extintor vai para o lado do fogo
        if (g.pose === 'apagar') {
          const [x, y] = c.ponta, [bx, by] = f ? naVan(MEIO_DO_FOGO[f.onde][0], MEIO_DO_FOGO[f.onde][1] - .65, 0) : [x + c.lado * 190, y + 60];
          clima.jato(c.ponta, Math.atan2(by - y, bx - x), Math.max(130, Math.min(260, Math.hypot(bx - x, by - y) + 50)), 150, [.62, .60, .66].map(q => q * (.35 + .65 * Math.max(maca, .8 * arde))), s, mundo);
        }
        if (g.pose === 'atirar' && tiro < .5) {
          const [x, y] = c.ponta, k = Math.max(0, 1 - tiro / .10);
          if (k > 0) { clima.clarao(x, y, 210, [5 * k, 2.9 * k, 1.1 * k], { mundo, pontas: 5, vira: c.lado > 0 ? 0 : Math.PI }); clima.clarao(x, y, 420, [.9 * k, .5 * k, .2 * k], { mundo }); }
          clima.jato([x, y], c.lado > 0 ? 0 : Math.PI, 90 + 260 * tiro, 60 + 90 * tiro, [.20, .17, .20].map(q => q * (1 - tiro * 2)), s * .4, mundo);
        }
      }
      if (f) queima(f, s, mundo, 3, 4);
      if (minhaMao) abelha.desenha(v, 'van', { anda: minhaMao }, luzEm(eu.x, 1, v, L), mundo);
      if (!v.van.janela) comp.camada('van/vidro', { pesos: p });
      if (abertos > .02) clima.vento([-40, 190, 480, 360], abertos * .55, s, mundo);
      const cheia = v.fumaca ?? 0;
      if (cheia > .01) {
        const cor = [.050 + .16 * maca + .03 * (1 - n), .038 + .12 * maca + .02 * (1 - n), .062 + .10 * maca + .03 * (1 - n)], [fx, fy] = f ? naVan(...MEIO_DO_FOGO[f.onde], 0) : [0, 0],
          o = { mundo, luz: cor, foco: FOGO.map(c => c * .55 * arde), onde: [fx, fy] };
        // atras, ate a divisoria; e a cabine, com o para-brisa inclinado
        clima.fumaca(cheia * .85, s, { ...o, area: [82, 172, 684, 390], canto: 26 }); clima.fumaca(cheia * .62, s + 40, { ...o, area: [797, 169, 222, 393], canto: 20, corta: [.766, -.643, -546] });
      }
      return { mundo, escuro: .55 * zoom + .3 * (1 - maca) * (f ? .4 : 1) };
    },
  };
}
