// Quem dirige: a rua ao vivo, a cabine por cima, o volante que gira com as maos, o retrovisor e o painel.
import { criaTelinha, mola, pisca } from '../palco/palco.js';
import { criaClima, tremula } from '../palco/clima.js';
import { programa, poe, desenhaQuadrado } from '../palco/gl.js';
import { CAMINHAO, LUZ, VAN } from '../../regras/numeros.js';
import { criaAbelha } from './abelha.js';
import { criaRadio } from './radio.js';

const EIXO = [600, 704], PULSO = [153.6, 8], COTOVELO = [302, 987];          // meio do volante; pulso e cotovelo da direita, a partir dele
const espelhoEm = (dx, dy, k) => {
  const x = 600 + 640 * (1.171 + dx) / 2.96, y = 300 - 640 * (.945 + dy) / 2.96, l = .900 * k * 640 / 2.91, a = .302 * k * 640 / 2.91;
  return [x - l, y - a, 2 * l, 2 * a];
};
const gira = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)],
  roda = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const FONTE = "'Segoe UI', Arial, sans-serif", LENTE = 640;
const entre = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// peso de uma luz por cor. O valor junta as tres, para a camada guardada saber que mudou
const cor = (r, g, b) => Object.assign([r, g, b], { valueOf: () => r + 1.7 * g + 2.9 * b });
// o que entra pelas janelas do lado: o vermelho e o azul do giroflex, e o farol alto de quem vai bater
const RUBRO = [1, .11, .06], AZUL = [.10, .32, 1], ALTO = [1, .86, .62], SODIO = [1, .56, .22];
// o teto corta a luz do poste: conforme a van chega embaixo dele, a sombra sobe dos joelhos para o painel
const SOMBRA_V = 'in vec2 aP; uniform vec4 uMundo; out vec2 vP; void main(){ vP=uMundo.xy+aP*uMundo.zw; gl_Position=vec4((aP*2.-1.)*vec2(1.,-1.),0.,1.); }';
const SOMBRA_F = `in vec2 vP; uniform float uCorte, uForca; out vec4 o; void main(){
  float y=vP.y+.045*abs(vP.x-600.), a=uForca*smoothstep(uCorte-26.,uCorte+26.,y)*smoothstep(455.,500.,vP.y);
  o=vec4(mix(vec3(1.),vec3(.42,.50,.66),a),1.); }`;

export const IMAGENS = (prof, treino) => [
  treino ? 'cabine/treino' : 'cabine/fundo',
  ...['volante', 'manga-e', 'manga-d'].map(n => `cabine/${n}-${prof}`),
  ...(treino ? [] : ['cabine/chave'])
];

export async function criaVolante(palco, prof = 'moto', { treino = false } = {}) {
  const { comp, gl } = palco, cabine = treino ? 'cabine/treino' : 'cabine/fundo',
    ESPELHO = treino ? espelhoEm(-.50, .02, .84) : espelhoEm(0, 0, 1);
  const [rua] = await Promise.all([palco.rua(), comp.carrega(IMAGENS(prof, treino))]);
  const relogio = criaTelinha(gl, 400, 320), vidro = criaTelinha(gl, 640, 360),
    luzes = treino ? null : criaTelinha(gl, 1000, 200), beira = treino ? null : criaTelinha(gl, 460, 180),
    sombra = programa(gl, SOMBRA_V, SOMBRA_F), clima = criaClima(gl);
  let marcado = null, rachas = 0, acesas = '', voo = null;
  const abelha = criaAbelha(comp), radio = treino ? null : criaRadio(gl);
  // o corpo de quem dirige. vs, vr e vl: a velocidade do pulo, do tombo e do tranco de lado
  const corpo = { giro: 0, arfa: 0, rola: 0, sobe: 0, lado: 0 }, vel = { sobe: 0, rola: 0, lado: 0, treme: 0 }; let volta = 0, tombo = 0, quadro = 0;

  function velocimetro(kmh) { // um risco a cada 15 km/h, os rapidos em vermelho
    if (kmh === marcado) return;
    marcado = kmh;
    const { x } = relogio, k = 2;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 400, 320); x.fillStyle = '#000';
    x.fillRect(0, 0, 400, 320); x.setTransform(k, 0, 0, k, 200, 184); x.lineCap = 'round';
    for (let i = 0; i <= 8; i++) {
      const a = (-200 + i * 27.5) * Math.PI / 180, r = i % 2 ? 72 : 66;
      x.strokeStyle = i > 5 ? '#ff4a38' : '#e8d8c0'; x.lineWidth = 4.5; x.beginPath();
      x.moveTo(Math.cos(a) * 82, Math.sin(a) * 82); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke();
    }
    const a = (-200 + Math.min(110, kmh) / 110 * 220) * Math.PI / 180;
    x.strokeStyle = '#ff5a48'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0);
    x.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); x.stroke(); x.fillStyle = '#e8d8c0'; x.beginPath();
    x.arc(0, 0, 9, 0, 7); x.fill();
    // o contorno tira o ponteiro de cima do numero
    x.font = `800 27px ${FONTE}`; x.textAlign = 'center'; x.lineWidth = 9; x.lineJoin = 'round';
    x.strokeStyle = '#000'; x.strokeText(String(kmh), 0, -33); x.fillText(String(kmh), 0, -33);
    relogio.sobe();
  }
  // as luzes do painel: trava, CHOQUE, seta, farol ou maca, sirene. A folha cobre de (240, 500) a (1240, 700)
  function acende(P, pulso, apagao) {
    const T = P.trava, carga = Math.round(P.choque * 20),
      chave = [pulso, P.seta, P.bateria, P.sirene, carga, T?.estado, T && Math.round(T.p * 24), apagao].join();
    if (chave === acesas) return;
    acesas = chave;
    const { x } = luzes;
    x.clearRect(0, 0, 1000, 200); x.fillStyle = '#000'; x.fillRect(0, 0, 1000, 200); x.textAlign = 'center';
    x.textBaseline = 'middle';
    const nome = (t, px, py, aceso, cor = '#ffd9a0', corpo = 17) => {
      x.font = `800 ${corpo}px ${FONTE}`; x.fillStyle = aceso ? cor : '#8d7f95'; x.shadowColor = cor;
      x.shadowBlur = aceso ? 10 : 0; x.fillText(t, px, py); x.shadowBlur = 0;
    };
    const lampada = (px, py, r, cor) => {
      const g = x.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, cor); g.addColorStop(1, '#000'); x.fillStyle = g; x.beginPath();
      x.arc(px, py, r, 0, 7); x.fill();
    };
    if (P.seta) {
      const [px, py] = [649, 50];
      if (pulso) lampada(px, py, 40, 'rgba(255,150,30,.65)');
      x.save(); x.translate(px, py); x.scale(P.seta, 1); x.fillStyle = pulso ? '#ffd257' : '#4a3a20';
      x.beginPath(); x.moveTo(-15, -5); x.lineTo(1, -5); x.lineTo(1, -14); x.lineTo(17, 0);
      x.lineTo(1, 14); x.lineTo(1, 5); x.lineTo(-15, 5); x.fill(); x.restore();
    }
    // bateria queimada: a luz de aviso, e nenhum dos dois acende
    if (apagao && pulso) lampada(768, 101, 90, 'rgba(255,40,24,.55)');
    nome('SETA', 649, 101, false); nome('FAROL', 732, 101, !apagao && P.bateria === 'farol');
    nome('MACA', 803, 101, !apagao && P.bateria === 'maca'); nome('SIRENE', 914, 101, P.sirene, '#ff7a66');
    if (P.sirene) lampada(914, 54, 44, pulso ? 'rgba(255,70,50,.9)' : 'rgba(255,60,40,.45)');
    if (T) {
      const pronta = T.estado === 'pronta';
      nome('TRAVA', 52, 101, pronta || T.estado === 'agindo', '#8fe0ae'); x.lineWidth = 6;
      x.strokeStyle = '#37304a'; x.beginPath(); x.arc(52, 50, 18, 0, 7); x.stroke();
      x.strokeStyle = pronta ? '#8fe0ae' : T.estado === 'agindo' ? '#ffd257' : '#b98a4a';
      x.beginPath(); x.arc(52, 50, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * T.p); x.stroke();
      x.fillStyle = x.strokeStyle; x.fillRect(44, 48, 16, 11); x.lineWidth = 3.4; x.beginPath();
      x.arc(52, 48, 5, Math.PI, 0); x.stroke();
    }
    if (carga) {
      x.fillStyle = pulso ? 'rgba(255,196,60,.95)' : 'rgba(255,150,30,.42)';
      x.beginPath(); x.roundRect(664, 128, 236, 54, 10); x.fill(); x.fillStyle = '#000';
      x.font = `900 38px ${FONTE}`; x.fillText('CHOQUE', 782, 157);
    }
    luzes.sobe();
  }
  if (beira) {
    const { x } = beira;
    x.fillStyle = '#000'; x.fillRect(0, 0, 460, 180); x.strokeStyle = '#ff3a26'; x.shadowColor = '#ff2a18';
    for (const [l, b] of [[12, 26], [5, 8]]) {
      x.lineWidth = l; x.shadowBlur = b; x.beginPath(); x.roundRect(30, 30, 400, 120, 26); x.stroke();
    }
    beira.sobe();
  }

  // o maco que alguem jogou pela porta: as notas ficam para tras, girando
  function notas(ev, R, dt) {
    if (ev.some(e => e.e === 'notas')) voo = { t: 0, x: R.x, z: R.z - 3 };
    if (!voo || (voo.t += dt) > 3.2) return voo = null;
    const h = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); }, t = voo.t;
    return Array.from({ length: 34 }, (_, i) => [
      voo.x + (h(i) - .5) * (1 + 3.4 * t) + .3 * Math.sin(t * 7 + i),
      Math.max(.06, 1.1 + 1.5 * h(i + 40) + 1.1 * t - 1.25 * t * t * (.4 + h(i + 80) * .6)),
      voo.z + R.v * t * (.80 - .45 * Math.min(1, t / 1.6)) - 3 * h(i + 9),
      .26 * Math.abs(Math.sin(t * (6 + 5 * h(i + 3)) + i)) + .03
    ]);
  }

  // com a caixinha solta: a vaga do lado do caminhao, pintada de luz no asfalto. E para la que se leva a van
  let vaga = null;
  function pintaVaga(R, v, s) {
    const C = R.caminhao;
    if (!C || C.grudado || !(v.chao || [v.eu, ...v.outros].some(p => p.naMao === 'caixinha'))) return;
    if (!vaga) {
      vaga = criaTelinha(gl, 256, 640); const { x } = vaga; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 640); x.strokeStyle = '#ffb860'; x.lineJoin = x.lineCap = 'round';
      x.lineWidth = 15; x.beginPath(); x.roundRect(16, 16, 224, 608, 30); x.stroke(); x.lineWidth = 20;
      for (const y of [170, 300, 430]) { x.beginPath(); x.moveTo(74, y + 52); x.lineTo(128, y); x.lineTo(182, y + 52); x.stroke(); }
      vaga.sobe();
    }
    const x = C.x - CAMINHAO.meiaL - VAN.largura / 2 - CAMINHAO.boa, z = C.z + CAMINHAO.chapaZ, l = VAN.largura / 2 + .2, c = VAN.comprimento / 2 + .2;
    const cantos = [[x - l, z + c], [x + l, z + c], [x - l, z - c], [x + l, z - c]].map(([x, z]) => rua.naTela([x, .04, z]));
    if (cantos.every(q => q[2] > 0)) comp.telinha(vaga.tex, cantos.map(([x, y, k]) => [x, y, 1 / k]), .55 + .35 * Math.sin(s * 6));
  }

  function racha(n) { // cada batida deixa uma estrela no para-brisa
    rachas = n;
    const { x } = vidro;
    x.fillStyle = '#000'; x.fillRect(0, 0, 640, 360);
    let s = 7;
    const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const cx = 130 + h() * 330, cy = 40 + h() * 150;
      for (let k = 0; k < 11; k++) {
        let a = k / 11 * 6.28 + h() * .4, px = cx, py = cy;
        x.strokeStyle = `rgba(214,205,232,${.5 + h() * .4})`; x.lineWidth = 1 + h(); x.beginPath();
        x.moveTo(px, py);
        for (let j = 0, m = 3 + h() * 5; j < m; j++) {
          a += (h() - .5) * .5; px += Math.cos(a) * 13; py += Math.sin(a) * 13; x.lineTo(px, py);
        }
        x.stroke();
      }
      x.strokeStyle = 'rgba(214,205,232,.4)';
      for (const r of [9, 19]) { x.beginPath(); x.arc(cx, cy, r, h() * 6, h() * 6 + 4); x.stroke(); }
    }
    vidro.sobe();
  }

  // de onde veio a pancada: joga o corpo para o outro lado, e solta faisca onde as latarias se encostaram
  function sofre(ev, R) {
    for (const e of ev) {
      if (e.e === 'tranco') {
        const f = e.forca, deLado = e.tipo === 'lateral' || e.tipo === 'camburao' ? e.lado || 1 : 0;
        vel.sobe += e.tipo === 'buraco' ? -.9 * f : deLado ? .45 * f : 1.5 * f;
        if (deLado) { vel.lado -= deLado * 5.2 * f; vel.rola += deLado * 1.15 * f; tombo = Math.max(tombo, f); } else tombo = Math.max(tombo, f * .8);
        vel.treme = Math.max(vel.treme, f);
        if (R && deLado) faiscas(R.x + deLado * 1.08, R.z, deLado, f, R.v);
        if (R && e.tipo === 'empurrao') faiscas(R.x, R.z - 2.8, 0, f, R.v);
      }
      if (e.e === 'jogou' && R) faiscas(R.x + (e.lado || 1) * 1.08, R.z, e.lado || 1, .7, R.v);
    }
  }
  function faiscas(x, z, lado, f, v) {
    const n = Math.round(26 + 44 * f), r = Math.random;
    for (const d of lado ? [3, 4.4] : [0]) rua.solta({ o: 'clarao', x: x + lado * .08, y: .95, z: z + d, raio: 1.6 + 1.2 * f, cor: [3.4, 1.9, .6], dura: .20, vz: v });
    for (let i = 0; i < n; i++) rua.solta({
      o: 'faisca', x: x + lado * .05, y: .75 + r() * .6, z: z + (lado ? 2.6 + r() * 2.6 : 0), raio: 1.7 + r() * 2, cor: [5 * (.6 + r() * .4), 2.7 * (.45 + r() * .55), .7],
      dura: .25 + r() * .6, cai: 9.5, freia: .5, vx: lado ? -lado * (r() * 2.2 - 1.5) : (r() - .5) * 5, vy: 1.6 + r() * 4.2, vz: v * (.62 + r() * .5)
    });
  }
  // a tela sacode com o corpo: para o lado da pancada primeiro, e volta tremendo
  function janela(mundo, s) {
    const k = tombo;
    if (k <= .01) return mundo;
    // aproxima um pouco para ter folga: a imagem da cabine acaba na beira da tela
    const [x, y, w, h] = mundo, m = 34 * k, n = m * h / w, cabe = (q, a) => Math.max(-a, Math.min(a, q));
    return [x + m + cabe(-corpo.lado * 78 + 7 * k * Math.sin(s * 71), m), y + n + cabe(9 * k * Math.cos(s * 57) + corpo.sobe * 20, n), w - 2 * m, h - 2 * n];
  }
  // cada poste entra primeiro pelo para-brisa, ate o teto cortar a luz dele, e depois passa pela janela do lado em que esta
  function postesNaCabine(R) {
    const L = { frente: 0, e: 0, d: 0, corte: 770 };
    for (const q of rua.postes) {
      const dz = q.z - R.z, dir = q.x > R.x, k = q.a * (dir ? 1 : .55);
      if (dz < -7 || dz > 26) continue;
      const f = k * entre(1, 4.5, dz) * (1 - entre(6, 24, dz)), l = k * Math.exp(-(((dz + .4) / 2.7) ** 2));
      if (f > L.frente) { L.frente = f; L.corte = 470 + 300 * Math.max(0, Math.min(1, (dz - 2.6) / 6.5)); }
      if (dir) L.d += l; else L.e += l;
    }
    return L;
  }
  // o giroflex de quem esta perto entra pela janela do lado em que ele esta. Atras, entra fraco pelas duas. Preparando a batida, o farol
  // alto pisca aqui dentro: e o aviso de que lado vem
  function pelasJanelas(R, brilho, pisca, poste, n) {
    const L = { e: [0, 0, 0], d: [0, 0, 0] };
    for (const g of rua.giros) {
      const dx = g.c.x - R.x, dz = g.c.z - R.z, d2 = dx * dx + dz * dz, f = 1 / (1 + d2 / 30), lado = Math.abs(dx) > 1.6 && dz > -7 ? Math.sign(dx) : 0,
        k = lado ? 5.6 * f : 1.7 * f;
      for (const [o, e] of [['e', -1], ['d', 1]]) {
        const w = lado ? (lado === e ? 1 : .06) : .5;
        L[o][0] += k * w * g.vermelho; L[o][1] += k * w * g.azul * 1.15; L[o][2] += k * w * Math.max(0, g.alto - 1) * .55;
      }
    }
    // longe, so o clarao vago do retrovisor
    const vago = .30 * brilho, soma = ([v, a, b], q) => cor(...[0, 1, 2].map(i => .03 + v * RUBRO[i] + a * AZUL[i] + b * ALTO[i] + 2.5 * n * q * SODIO[i]));
    L.e[0] += vago * pisca; L.d[1] += vago * (1 - pisca);
    return [soma(L.e, poste.e), soma(L.d, poste.d)];
  }

  return {
    desenha(v, ev, vista, dt) {
      const R = v.rua, P = v.painel, luz = pisca(v.tique), s = v.tique / 60, dir = R?.dir ?? 0, [, Fw] = v.van.forca,
        n = v.ceu * v.ceu * (3 - 2 * v.ceu), veloz = Math.max(0, Math.min(1, (v.van.v - 9) / 17));
      quadro++;
      sofre(ev, R);
      vel.sobe += (-corpo.sobe * 260 - vel.sobe * 15) * dt; corpo.sobe += vel.sobe * dt;
      vel.lado += (-corpo.lado * 150 - vel.lado * 13) * dt; corpo.lado += vel.lado * dt;
      vel.rola += (-(corpo.tomba ??= 0) * 120 - vel.rola * 10) * dt; corpo.tomba += vel.rola * dt;
      tombo *= Math.exp(-dt * 5.5); vel.treme *= Math.exp(-dt * 6);
      // a tremida do motor, do asfalto, e a mao apertada quando anda depressa
      const treme = .0016 + .0052 * veloz * veloz + .05 * vel.treme;
      corpo.giro = mola(corpo.giro, dir * .125, 7, dt); corpo.rola = mola(corpo.rola, -dir * .032, 6, dt);
      corpo.arfa = mola(corpo.arfa, -Fw * .022, 8, dt); volta = mola(volta, dir * .9, 24, dt);
      const L = palco.hdr.w / 1280, mundo = janela(vista.mundo, s),
        c = {
          giro: corpo.giro + treme * .12 * Math.sin(s * 31), rola: corpo.rola + corpo.tomba * .16, lado: corpo.lado * .35,
          sobe: corpo.sobe + treme * (Math.sin(s * 61) + Math.sin(s * 37)),
          arfa: corpo.arfa + treme * .2 * Math.sin(s * 23)
        };
      if (R) {
        rua.escala = palco.qualidade.rua;
        rua.desenha(v, {
          mundo, espelho: ESPELHO, corpo: c, pisca: luz, dt, lenteEspelho: treino ? 330 : 400,
          // depressa, a vista abre: o que esta perto passa voando
          lente: LENTE * (1 - .15 * veloz * veloz), notas: notas(ev, R, dt) ?? [], ate: treino ? 490 : 514
        }, vista.tela[2] * L, vista.tela[3] * L);
      }
      // com o tablet na cara, a rua some
      comp.comeca(palco.hdr, { ...vista, mundo });
      if (R) { rua.cola(); pintaVaga(R, v, s); } else comp.tapa(.34 * (1 - n) + .012, .13 * (1 - n) + .007, .20 * (1 - n) + .026);
      const poste = R ? postesNaCabine(R) : { frente: 0, e: 0, d: 0, corte: 770 }, [esq, dirt] = pelasJanelas(R ?? { x: 0, z: 0 }, v.policia.brilho, luz, poste, n),
        acesa = v.apagao ? .25 : 1, fogo = v.fogo?.onde === 'painel' ? v.fogo.tamanho * tremula(s) : 0,
        pesos = [
          cor(...[1, .74, .46].map((q, i) => 1.5 * (1 - n) + n * (.035 + .10 * v.luz.farol + 5.2 * q * poste.frente) + 1.6 * fogo * [1, .6, .25][i])), esq, dirt,
          2 - 1.42 * n, (1.6 - .35 * n) * acesa + 2.2 * fogo
        ];
      if (P.trincas !== rachas) racha(P.trincas);
      // a rachadura so se ve quando alguma luz bate nela
      if (rachas) comp.telinha(vidro.tex, [[60, 20, 1], [1240, 20, 1], [60, 520, 1], [1240, 520, 1]], .75 * (1 - .78 * n) + .30 * n * poste.frente + .12 * n * v.luz.farol);
      comp.camada(cabine, { pesos, guarda: 3 });
      if (n * poste.frente > .02) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.useProgram(sombra.p);
        poe(gl, sombra, { uMundo: mundo, uCorte: poste.corte, uForca: Math.min(1, n * poste.frente * 2.2) });
        desenhaQuadrado(gl); gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
      }
      velocimetro(P.kmh); comp.telinha(relogio.tex, [[500, 530, 1], [700, 530, 1], [500, 690, 1], [700, 690, 1]], .55 * (v.apagao ? .4 : 1));
      if (!treino) {
        comp.camada('cabine/chave', { pesos, quadro: P.bateria === 'farol' ? 0 : 1, guarda: 3 });
        acende(P, s % (LUZ.setaPisca * 2) < LUZ.setaPisca, !!v.apagao);
        comp.telinha(luzes.tex, [[240, 500, 1], [1240, 500, 1], [240, 700, 1], [1240, 700, 1]], .8);
        radio.desenha(comp, v);
        // quase cercados: a borda do retrovisor pulsa, mais depressa quanto menos falta
        if (R?.quatro) {
          const [ex, ey, el, ea] = ESPELHO, dx = el * 30 / 400, dy = ea * 30 / 120;
          comp.telinha(beira.tex, [
            [ex - dx, ey - dy, 1], [ex + el + dx, ey - dy, 1], [ex - dx, ey + ea + dy, 1],
            [ex + el + dx, ey + ea + dy, 1]
          ], .35 + 1.1 * (.5 + .5 * Math.sin(s * (7 + 9 * R.cerco))));
        }
      }
      // as maos ja escurecem por inteiro, porque passam por cima do que tem luz propria no painel
      const sombreado = 1 - .55 * entre(poste.corte - 40, poste.corte + 40, 600) * Math.min(1, n * poste.frente * 2.2);
      pesos[0] = cor(...pesos[0].map(q => q * sombreado));
      comp.camada('cabine/volante-' + prof, { pesos, pivo: EIXO, m: gira(volta), guarda: 3 });
      // a manga acompanha o pulso e aponta para o cotovelo, que fica parado
      for (const [nome, e] of [['cabine/manga-e-' + prof, -1], ['cabine/manga-d-' + prof, 1]]) {
        const p = [e * PULSO[0], PULSO[1]], q = roda(p, volta),
          a = Math.atan2(COTOVELO[1] - q[1], e * COTOVELO[0] - q[0]) - Math.atan2(COTOVELO[1] - p[1], e * COTOVELO[0] - p[0]);
        comp.camada(nome, { pesos, pivo: [EIXO[0] + p[0], EIXO[1] + p[1]], anda: [q[0] - p[0], q[1] - p[1]], m: gira(a), guarda: 3 });
      }
      abelha.desenha(v, 'volante', { pivo: EIXO, m: gira(volta) }, pesos, mundo);
      if (fogo > 0) for (const [x, y, l, a, f] of [[1010, 520, 120, 190, 0], [1085, 528, 100, 150, 3], [950, 530, 90, 130, 5]])
        clima.labareda([x - l / 2, y - a, l, a], Math.min(1, v.fogo.tamanho * 1.3), s, f, mundo);
      const claro = Math.min(1, poste.frente * 1.2);
      clima.fumaca(v.fumaca ?? 0, s, {
        mundo, luz: [.11 * (1 - n) + .040 + .10 * claro, .075 * (1 - n) + .030 + .06 * claro, .12 * (1 - n) + .055 + .03 * claro],
        foco: [1.1 * fogo, .42 * fogo, .10 * fogo], onde: [1010, 470]
      });
      return { mundo };
    },
  };
}
