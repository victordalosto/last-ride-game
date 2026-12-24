// Quem atira: a porta de tras aberta, a rua indo embora e a espingarda de dois canos nas maos. O mouse leva a mira, e a van a puxa.
import { ARMA, TELA_ARMA } from '../../regras/numeros.js';
import { puxaMira } from '../../regras/arma.js';
import { criaClima } from '../palco/clima.js';
import { texturaDe } from '../palco/gl.js';
import { criaSacudida, mola, pisca } from '../palco/palco.js';
import { criaAlvos } from './alvos.js';
import { criaAbelha } from './abelha.js';

const CREME = [1.25, 1.12, .95], AMBAR = [2.1, 1.05, .30], ACESO = [3.0, 2.3, 1.1], FOGO = [3.4, 1.9, .6];
const RUBRO = [1, .11, .06], AZUL = [.10, .32, 1], ALTO = [1, .86, .62], SODIO = [1, .56, .22];
// nas imagens a arma aponta para MEIO. OMBRO: por onde os bracos se prendem. BOCA: a ponta dos canos. CAMARA: onde entra o cartucho
const MEIO = TELA_ARMA.meio, OMBRO = [900, 1080], ANDA = .45, BOCA = [722, 440], CAMARA = [706, 470];
// na imagem da porta: abaixo da SOLEIRA nao se ve a rua, e dentro do VAO [x, y, larg, alt] nao ha porta
const SOLEIRA = 694, VAO = [160, 48, 964, 626];
// a recarga, de 0 a 1, no tempo do som em som.js: quando abre, quando entra cada cartucho e quando fecha
const ABRE = .10, ENTRA = [.42, .60], FECHA = .90;
const fica = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), entre = (a, b, t) => a + (b - a) * t;
const passa = (a, b, x) => { const t = fica((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const acaso = (a, b) => a + (b - a) * Math.random(), angulo = ([x, y]) => Math.atan2(x, -y);
const nosCanos = rec => ENTRA.filter(t => rec > t).length;

export const IMAGENS = prof => ['portas', 'dentro', 'cartucho', ...['mira-', 'aberta-', 'poe-'].map(n => n + prof)].map(n => 'arma/' + n);

// os dois cartuchos que andam ao lado da mira, deitados: cheio em cima, gasto embaixo
function desenhaCartuchos() {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 128; c.height = 128;
  const caixa = (a, b, l, h, r, cor) => { x.fillStyle = cor; x.beginPath(); x.roundRect(a, b, l, h, r); x.fill(); };
  for (const y of [0, 64]) {
    const cor = y ? 'rgba(27,18,38,.45)' : '#1b1226';
    caixa(4, y + 8, 120, 48, 14, cor); caixa(88, y + 3, 24, 58, 8, cor);
  }
  caixa(12, 16, 72, 32, 8, '#ea4f40'); caixa(18, 20, 60, 7, 3, '#ff9a86');
  caixa(84, 16, 14, 32, 2, '#c98f3a'); caixa(95, 11, 11, 42, 4, '#f2c869');
  return c;
}

// quanto a arma desce enquanto recarrega: baixa e abre com um tranco; no fim fecha com outro, para cima
function desce(rec) {
  if (rec === null || rec < .04) return 0;
  if (rec < FECHA) return 30 * passa(.04, ABRE, rec) + 40 * Math.exp(-(((rec - ABRE) / .05) ** 2)) + 26 * passa(.80, FECHA, rec);
  return 56 * (1 - passa(FECHA, 1, rec)) - 16 * Math.sin(Math.PI * fica((rec - .92) / .08));
}

export async function criaArma(palco, prof) {
  const { comp, gl } = palco, [rua] = await Promise.all([palco.rua(), comp.carrega(IMAGENS(prof))]);
  const clima = criaClima(gl), sacudida = criaSacudida(), alvos = criaAlvos(rua, clima), desenho = texturaDe(gl, desenhaCartuchos());
  // clarao, coice e acerto somem sozinhos. pousa: quanto a arma sai da mira para recarregar. bom: quanto a mira esta em cima de algo
  const E = { puxou: [0, 0], clarao: 0, coice: 0, acerto: 0, bom: 0, pousa: 0, cam: [0, 0, 0], caem: [], saiu: false };
  let naMira = { alvo: null, roda: false };
  const abelha = criaAbelha(comp);

  // para onde a arma vai: aponta sempre para a mira, e os ombros acompanham pela metade. Mirando para baixo ela deita, vindo da
  // direita, para nao sair da tela. Aberta, fica onde da para ver a mao trabalhar
  function aponta([mx, my], rec, treme, s) {
    const alto = my < 200 ? 200 - .45 * (200 - my) : my;
    const gx = entre(mx, fica(mx, 360, 880), E.pousa), gy = entre(alto, fica(my, 250, 330), E.pousa), direita = passa(760, 1180, gx);
    const deita = .75 * passa(360, 600, gy) * (1 - .35 * direita) - .35 * direita * passa(120, 330, gy) * (1 - passa(430, 560, gy));
    const dx = gx - MEIO[0], dy = gy - MEIO[1], v0 = [MEIO[0] - OMBRO[0], MEIO[1] - OMBRO[1]];
    const v1 = [gx - OMBRO[0] - ANDA * dx, gy - OMBRO[1] - ANDA * dy];
    const torce = fica(angulo(v1) - angulo(v0) - deita, -.62 - .28 * passa(400, 900, gx), .75);
    const vira = torce + .06 * E.coice + .010 * Math.sin(s * 1.3);
    const escala = Math.sqrt(Math.hypot(...v1) / Math.hypot(...v0)) * (1 + .06 * E.coice);
    const c = Math.cos(vira) * escala, z = Math.sin(vira) * escala;
    const gira = ([x, y]) => [c * (x - MEIO[0]) - z * (y - MEIO[1]), z * (x - MEIO[0]) + c * (y - MEIO[1])];
    // no canto da tela ela para antes, e um pedaco sempre se ve: a boca dos canos nao passa daqui
    const [u, w] = gira(BOCA), bx = gx + u, by = gy + w;
    const anda = [
      dx + fica(bx, 80, 1185) - bx + 2.5 * Math.sin(s * 1.1) + treme * Math.sin(s * 41) + 16 * E.coice,
      dy + Math.min(645, by) - by + 2.5 * Math.sin(s * 1.7) + treme * Math.sin(s * 53) + 22 * E.coice + desce(rec)
    ];
    // onde um ponto da imagem foi parar na tela
    const em = ponto => { const [x, y] = gira(ponto); return [MEIO[0] + anda[0] + x, MEIO[1] + anda[1] + y]; };
    return { em, camada: { pivo: MEIO, anda, m: [c, z, -z, c] } };
  }

  // de onde a luz vem aqui atras: a maca, por tras de quem atira; la de fora, de cada lado, o giroflex e o farol de quem persegue e os
  // postes que ficam para tras; e o clarao do tiro
  function luzes(v, R, n) {
    const dia = .05 + .5 * (1 - n), L = [[dia, dia, dia], [dia, dia, dia]];
    const soma = (i, cor, k) => cor.forEach((c, q) => { L[i][q] += c * k; });
    for (const g of rua.giros) {
      const d = R.z - g.c.z, f = 1.5 / (1 + (d / 8) ** 2), lado = fica(.5 - (g.c.x - R.x) / 6);
      for (const [i, w] of [[0, f * (1 - lado)], [1, f * lado]]) {
        soma(i, RUBRO, w * g.vermelho); soma(i, AZUL, w * g.azul);
        if (d > 0) soma(i, ALTO, .55 * w * g.alto * g.vivo);
      }
    }
    for (const q of rua.postes) {
      const k = q.a * n * .55 * Math.exp(-(((R.z - q.z - 5) / 6) ** 2));
      if (k > .01) soma(q.x > R.x ? 0 : 1, SODIO, k);
    }
    const vago = v.policia.brilho * .10, luz = pisca(v.tique);
    soma(0, RUBRO, vago * luz); soma(1, AZUL, vago * (1 - luz));
    return [1.05 * v.luz.maca, ...L, 1.25 - .35 * n, 5 * E.clarao];
  }

  // a arma aberta: os dois vazios pulam para fora, a mao traz dois novos, e cada um entra no seu cano
  function recarrega({ em, camada }, pesos, rec, R) {
    const o = { ...camada, pesos }, dentro = nosCanos(rec), [ax, ay] = o.anda;
    if (!E.saiu) {
      const [x, y] = em(CAMARA);
      E.saiu = true; alvos.sopra(R, [x, y - 10], .9, 3);
      for (const e of [-1, 1]) E.caem.push({
        x: x + e * 20, y: y - 10, vx: 190 + e * 80 + acaso(-30, 30), vy: -560 + acaso(-60, 60), a: 1.4 + e * .2, va: acaso(9, 15), t: 0
      });
    }
    comp.camada('arma/aberta-' + prof, o);
    if (dentro) comp.camada('arma/dentro', { ...o, quadro: dentro - 1 });
    // a mao chega de baixo, encosta, empurra um, empurra o outro e vai embora
    if (rec <= .14 || rec >= .80) return;
    const chega = passa(.14, .34, rec), longe = 1 - chega + passa(.64, .80, rec);
    const empurra = .5 * passa(.36, ENTRA[0], rec) + .5 * passa(...ENTRA, rec) - passa(ENTRA[1], .66, rec);
    const anda = [ax - 300 * longe + 4 * empurra, ay + 330 * longe - 34 * (1 - chega) - 10 + 24 * empurra];
    comp.camada('arma/poe-' + prof, { ...o, anda, quadro: dentro });
  }
  function caindo(pesos, dt) {
    for (const c of E.caem) {
      c.t += dt; c.vy += 2300 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
      const e = .46 + .5 * c.t, q = Math.cos(c.a) * e, w = Math.sin(c.a) * e;
      comp.camada('arma/cartucho', { pesos, pivo: MEIO, anda: [c.x - MEIO[0], c.y - MEIO[1]], m: [q, w, -w, q] });
    }
    E.caem = E.caem.filter(c => c.y < 900);
  }

  // o pneu e o alvo: acende conforme a mira chega perto, e de vez embaixo dela
  function acende(pneus, mundo) {
    for (const { x, y, rx, ry, perto, dentro } of pneus) if (perto > .02) {
      const k = perto ** 2, cor = dentro ? ACESO : AMBAR, brilho = dentro ? .55 : .20 * k;
      clima.clarao(x, y, 2.4 * ry + 14, cor.map(q => q * brilho), { mundo });
      comp.aro(x, y, rx + 3, ry + 3, { cor, opaco: dentro ? 1 : .15 + .65 * k, grosso: dentro ? 4.5 : 2 + k });
    }
  }
  // a mira, o fio que a liga a mao quando a van a tirou do lugar, e o que ainda ha para atirar
  function mira({ mira: [mx, my], canos, recarrega: rec, coice }, armado, dt) {
    const mao = [mx - E.puxou[0], my - E.puxou[1] + ARMA.coice * coice], longe = Math.hypot(mx - mao[0], my - mao[1]), ate = 1 - 24 / longe;
    if (longe > 26) for (let i = 0; i < 7; i++) {
      comp.aro(entre(mao[0], mx, ate * i / 6), entre(mao[1], my, ate * i / 6), 1.2, 1.2, { cor: CREME, opaco: .55, grosso: i ? 2.4 : 5 });
    }
    const pega = armado && naMira.alvo !== null;
    E.bom = mola(E.bom, !pega ? 0 : naMira.roda ? 2 : 1, 22, dt);
    if (rec === null) {
      const cor = !pega ? CREME : naMira.roda ? ACESO : AMBAR, r = 17 - 3 * E.bom + 16 * E.coice;
      comp.aro(mx, my, r, r, { cor, opaco: armado ? .95 : .25, grosso: 3 + .5 * E.bom });
      comp.aro(mx, my, 1.4, 1.4, { cor, opaco: armado ? 1 : .4, grosso: 3 + E.bom });
    } else {
      comp.aro(mx, my, 17, 17, { cor: CREME, opaco: .22, grosso: 3 });
      comp.aro(mx, my, 17, 17, { cor: CREME, ate: Math.min(1, rec / .92), grosso: 4 });
    }
    // acertou: quatro pontos que se abrem
    if (E.acerto > 0) for (const g of [.8, 2.36, 3.93, 5.5]) {
      const k = 24 + 14 * (1 - E.acerto), cor = E.acerto > .6 ? ACESO : AMBAR;
      comp.aro(mx + Math.cos(g) * k, my + Math.sin(g) * k, 1.5, 1.5, { cor, opaco: fica(E.acerto * 2), grosso: 6 });
    }
    const cheios = rec === null ? canos : nosCanos(rec);
    for (let i = 0; i < 2; i++) {
      const x = mx + 32, y = my + 1 - i * 17;
      comp.decalque(desenho, [[x, y, 1], [x + 32, y, 1], [x, y + 16, 1], [x + 32, y + 16, 1]], {
        uv: [0, i < cheios ? 0 : .5, 1, .5], pagina: true, cor: [1.5, 1.5, 1.5]
      });
    }
  }

  return {
    /** O que esta na mira agora: vai junto na acao `tiro`. */
    get naMira() { return naMira; },
    desenha(v, ev, vista, dt) {
      const A = v.arma, R = v.rua, s = v.tique / 60, n = v.ceu * v.ceu * (3 - 2 * v.ceu), [Fu, Fw] = v.van.forca, rec = A.recarrega;
      const armado = A.canos > 0 && rec === null, aberta = rec !== null && rec > ABRE && rec < FECHA;
      const treme = .5 + 1.6 * fica((v.van.v - 9) / 17);
      sacudida.leva(ev); E.puxou = puxaMira(E.puxou, [Fu, Fw]);
      for (const [k, r] of [['clarao', 20], ['coice', 7], ['acerto', 2.6]]) E[k] = Math.max(0, E[k] - dt * r * (.35 + E[k]));
      E.pousa = mola(E.pousa, aberta ? 1 : 0, 20, dt);
      const arma = aponta(A.mira, rec, treme, s), boca = arma.em(BOCA);
      if (ev.some(e => e.e === 'tiro')) { E.clarao = 1; E.coice = 1; alvos.sopra(R, boca, 1.9, 8); }
      alvos.fumega(R, dt);

      // a rua. A van joga quem esta na porta: o corpo pende, e a rua inteira se mexe
      for (const [i, alvo] of [[0, Fu * .05], [1, -Fw * .03], [2, Fu * .12]]) E.cam[i] = mola(E.cam[i], alvo, 6, dt);
      const mundo = sacudida.janela(vista.mundo, dt), L = palco.hdr.w / 1280, olho = TELA_ARMA.olho + .001 * treme * Math.sin(s * 47);
      // aqui a rua toma a tela toda, sem painel que tape um pedaco: na placa fraca ela desce mais um pouco, para custar o mesmo
      rua.escala = palco.qualidade.rua < 1 ? .9 * palco.qualidade.rua : 1;
      rua.desenha(v, {
        mundo, espelho: null, dt, pisca: pisca(v.tique), ate: SOLEIRA,
        livre: { olho: [R.x + E.cam[2], olho, R.z], lente: TELA_ARMA.lente, meio: MEIO, tras: true },
        corpo: { giro: 0, rola: E.cam[0], arfa: E.cam[1] + .012 * E.coice, sobe: 0, lado: 0 }
      }, vista.tela[2] * L, vista.tela[3] * L);
      for (const e of ev) if (e.e === 'acertou') { if (e.id === null) { alvos.raspa(R, A.mira); continue; } E.acerto = e.roda ? 1 : .6; alvos.bate(e, R, A.mira); }
      const achou = alvos.procura(R, A.mira);
      ({ naMira } = achou);
      comp.comeca(palco.hdr, { ...vista, mundo }); rua.cola(); alvos.pancadas(dt, mundo);
      if (armado) acende(achou.pneus, mundo);

      // a porta e a arma
      const pesos = luzes(v, R, n), [bx, by] = boca;
      comp.camada('arma/portas', { pesos, guarda: 2, vao: VAO });
      if (E.clarao > .02) clima.clarao(bx, by - 6, 210 * (.6 + .4 * E.clarao), FOGO.map(q => q * E.clarao), {
        mundo, pontas: 5, vira: Math.atan2(by - A.mira[1], bx - A.mira[0]) + Math.PI
      });
      if (aberta) recarrega(arma, pesos, rec, R); else { E.saiu = false; comp.camada('arma/mira-' + prof, { ...arma.camada, pesos }); }
      abelha.desenha(v, aberta ? 'armaAberta' : 'arma', arma.camada, pesos, mundo);
      caindo(pesos, dt); mira(A, armado, dt);

      const luz = [.10, .07, .12].map((q, i) => q * (.4 + .5 * v.luz.maca) + .02 * (pesos[1][i] + pesos[2][i]));
      clima.fumaca(v.fumaca ?? 0, s, { mundo, luz });
      return { mundo, flash: [.10, .07, .03].map(q => q * E.clarao), escuro: .25 };
    },
  };
}
