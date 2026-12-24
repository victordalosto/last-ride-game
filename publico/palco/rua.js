// A rua ao vivo: chao, predios, transito, postes e ceu, vistos da cabine e no retrovisor. Desenha so a partir de visao.rua.
import { programa, poe, alvo, liga, desenhaQuadrado, TELA_CHEIA } from './gl.js';
import { carregaMalha } from './malhas.js';
import * as T from './tintas.js';
import { PASSO_POSTE, POSTES, LAMPADA } from './luz.js';
import { LAMPADAS_PASSA, VEIC_PASSA, criaPassantes, letreiros } from './passantes.js';

const BLOCO = 54;                                     // a rua se repete em blocos: 54 m cabem 10 tracos da faixa e 3 postes
const LENTE = 640, MEIO = [600, 300], OLHO = 1.95;    // a mesma camera da tela 3
const CURVATURA = .0042;                              // quanto a rua entorta por metro, numa curva de forca 1
const h = x => { const v = Math.sin(x * 127.1) * 43758.5453; return v - Math.floor(v); };
const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const LATARIA = ['#b8495c', '#d99a3a', '#7a5a86', '#e2ddd2', '#4f8a8f', '#8d9a5b', '#3d5b75', '#c9723f'].map(linear),
  LONA = ['#c2574f', '#3f7f86', '#d99a3a', '#7a4f86'].map(linear),
  VERDE = [.075, .33, .30];
const VEIC = {
  carro: { t: 0, l: 1.9, c: 4 }, viatura: { t: 1, l: 1.9, c: 4 }, caminhao: { t: 2, l: 2.7, c: 10.4 },
  onibus: { t: 3, l: 2.6, c: 9.4 }, moto: { t: 4, l: .8, c: 2 }, van: { t: 5, l: 2.1, c: 5.6 }, 'van-aberta': { t: 5, l: 2.1, c: 5.6 },
  lixo: { t: 6, l: 1.2, c: 1 }, posto: { t: 7, l: 0, c: 0 }, camburao: { t: 8, l: 2.1, c: 4.9 }
};
// lanternas e farois de cada um: meia distancia entre os dois, altura, e onde ficam a frente e a traseira
const LAMPADAS = {
  carro: [.70, .68, 1.95], viatura: [.70, .68, 1.95], camburao: [.80, .96, 2.40], onibus: [1.05, .95, 4.65], caminhao: [1.05, .84, 5.1], moto: [0, .75, .9]
};
// o giroflex: meia distancia entre o vermelho e o azul, altura, e onde fica no comprido
const GIROFLEX = { viatura: [.33, 1.72, .15], camburao: [.42, 2.31, -.35] };
Object.assign(VEIC, VEIC_PASSA); Object.assign(LAMPADAS, LAMPADAS_PASSA);
const SODIO = [1, .57, .24], RUBRO = [1, .05, .025], AZUL = [.05, .20, 1], CLARO = [1, .88, .66];
const vezesCor = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const MAIOR = 5.5;                                    // do meio a ponta do veiculo mais comprido, em metros, com folga
const POSTO = 12.4, FUNDO = 20.5;                     // o meio do posto, e ate onde vao os predios, a partir da faixa da direita
// canto e tamanho na folha, largura, altura e base em metros
const PLACA = {
  lombada: [0, 0, .25, .5, 1.05, 1.05, 2.1], beco: [.25, 0, .25, .1875, 1.7, .64, 2.5],
  posto500: [.5, 0, .25, .3125, 2.1, 1.3, 2.6], posto200: [.75, 0, .25, .3125, 2.1, 1.3, 2.6],
  letreiro: [.25, .3125, .25, .1875, 2.9, 1.1, 5.4], cone: [.5, .34375, .125, .1875, .62, .78, .02]
};

const vezes = (a, b) => {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) r[c * 4 + l] += a[k * 4 + l] * b[c * 4 + k];
  return r;
};
const gira = (i, j, a) => {
  const m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), c = Math.cos(a), s = Math.sin(a);
  m[i * 4 + i] = c; m[j * 4 + j] = c; m[i * 4 + j] = s; m[j * 4 + i] = -s;
  return m;
};

// a folha com tudo o que se le na rua. Os textos sao placas, em portugues, como numa avenida daqui
function folhaDePlacas(gl) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const F = "'Segoe UI', Arial, sans-serif";
  x.save(); x.translate(128, 128); x.rotate(Math.PI / 4); x.fillStyle = '#1d1626'; x.beginPath();
  x.roundRect(-86, -86, 172, 172, 14); x.fill(); x.fillStyle = '#f2b632'; x.beginPath();
  x.roundRect(-76, -76, 152, 152, 10); x.fill(); x.restore();
  x.fillStyle = '#1d1626'; x.beginPath(); x.moveTo(58, 152); x.quadraticCurveTo(92, 152, 104, 118);
  x.quadraticCurveTo(128, 84, 152, 118); x.quadraticCurveTo(164, 152, 198, 152); x.lineTo(198, 168);
  x.lineTo(58, 168); x.fill();
  const chapa = (px, py, w, a, cor, l) => {
    x.fillStyle = '#e8e2d8'; x.beginPath(); x.roundRect(px, py, w, a, 12); x.fill(); x.fillStyle = cor;
    x.beginPath(); x.roundRect(px + 6, py + 6, w - 12, a - 12, 8); x.fill(); x.fillStyle = '#fff';
    l.forEach(([s, t, y]) => { x.font = `800 ${t}px ${F}`; x.fillText(s, px + w / 2, py + y); });
  };
  chapa(256, 0, 256, 96, '#34608f', [['BECO', 62, 51]]);
  chapa(512, 0, 256, 160, '#1f6b4a', [['POSTO', 62, 52], ['500 m', 50, 112]]);
  chapa(768, 0, 256, 160, '#1f6b4a', [['POSTO', 62, 52], ['200 m', 50, 112]]);
  chapa(256, 160, 256, 96, '#c2371f', [['POSTO', 66, 51]]);
  // o cone que alguem deixou dentro do buraco. Com as faixas que devolvem o farol, e o que se ve de longe
  {
    const cor = (a, b, c) => { const g = x.createLinearGradient(528, 0, 624, 0); g.addColorStop(0, a); g.addColorStop(.42, b); g.addColorStop(1, c); return g; };
    const tronco = (y0, y1, c) => {
      const l = y => 7 + (y - 184) * .19;
      x.fillStyle = c; x.beginPath(); x.moveTo(576 - l(y0), y0); x.lineTo(576 + l(y0), y0); x.lineTo(576 + l(y1), y1);
      x.quadraticCurveTo(576, y1 + 6, 576 - l(y1), y1); x.fill();
    };
    x.fillStyle = cor('#7a2408', '#c8450f', '#6a1f08'); x.beginPath(); x.roundRect(530, 250, 92, 17, 6); x.fill();
    tronco(184, 252, cor('#c9480f', '#ff7a24', '#a83a0c')); tronco(200, 214, cor('#b9b4b0', '#ffffff', '#9a949c')); tronco(226, 240, cor('#b9b4b0', '#ffffff', '#9a949c'));
  }
  x.fillStyle = '#000'; x.fillRect(0, 384, 512, 128); x.fillRect(512, 448, 256, 64); x.fillStyle = '#fff';
  x.font = `800 92px ${F}`; x.fillText('CENTRO', 256, 452, 480); x.font = `900 58px ${F}`;
  x.fillText('POLÍCIA', 640, 482, 246); x.fillStyle = '#000'; x.fillRect(768, 448, 256, 64);
  x.fillStyle = '#fff'; x.fillText('POSTO', 896, 482, 246);
  letreiros(x, F);
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}

// acabamento da rua, no tamanho em que ela foi feita: primeiro o traco escuro nas bordas, pela distancia; depois tira o serrilhado
const TRACO = `in vec2 vUv; uniform sampler2D uT, uZ; uniform vec2 uPx; uniform vec4 uAr, uFora; uniform vec3 uPo; out vec4 o; float z(vec2 u){ return .3/(1.00071-texture(uZ,u).r); }
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float v2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main() {
  vec3 c=texture(uT,vUv).rgb;
  float z0=z(vUv),e=0.;
  for(int i=0;i<4;i++) {
    vec2 d=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
    float zz=z(vUv+d*uPx); e=max(e,clamp((z0-zz)/z0-.03,0.,.12)/.12);
  }
  e*=.62*(1.-smoothstep(40.,120.,z0)); c*=1.-e*(1.-vec3(.26,.17,.30));
  // o farol aceso aparece no ar: uma claridade na frente da van, com po correndo dentro. Quanto mais longe o que esta atras, mais ar
  if(uAr.w>0.&&!(vUv.x>uFora.x&&vUv.y>uFora.y&&vUv.x<uFora.z&&vUv.y<uFora.w)) {
    vec2 q=(vUv-uAr.xy)*vec2(1.7778,1.)/uAr.z;
    // larga embaixo, perto da van, e fechando para o fim da rua
    float l=q.y>0.?.62:.62-q.y*.75, a=exp(-q.x*q.x/(l*l)-q.y*q.y*(q.y>0.?26.:2.6));
    if(a>.01) {
      vec2 r=vUv-uAr.xy; float d=max(length(r),.03);
      float po=v2(vec2(r.x*26./(d+.2),1.3/d+uPo.x))*.6+v2(vec2(r.x*61./(d+.2),2.6/d+uPo.x*1.7))*.4;
      c+=vec3(1.,.80,.52)*uAr.w*a*(1.-exp(-z0*.030))*(.82+.36*po);
    }
  }
  o=vec4(c,1.);
}`;
const ALISA = `in vec2 vUv;
uniform sampler2D uT;
uniform vec2 uPx;
out vec4 o;
vec3 s(vec2 u) { return texture(uT,u).rgb; }
float l(vec3 c) { float y=dot(c,vec3(.3,.59,.11)); return sqrt(y/(1.+y)); }
void main() {
  vec3 m=s(vUv);
  float a=l(s(vUv+vec2(-.5,-.5)*uPx)),b=l(s(vUv+vec2(.5,-.5)*uPx)),c=l(s(vUv+vec2(-.5,.5)*uPx)),d=l(s(vUv+vec2(.5,.5)*uPx)),e=l(m);
  float mi=min(e,min(min(a,b),min(c,d))),ma=max(e,max(max(a,b),max(c,d)));
  if(ma-mi<.035) { o=vec4(m,1.); return; }
  vec2 v=vec2(c+d-a-b,a+c-b-d); v=clamp(v/(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*uPx;
  vec3 A=.5*(s(vUv+v*(-1./6.))+s(vUv+v*(1./6.))),B=A*.5+.25*(s(vUv-v*.5)+s(vUv+v*.5));
  float q=l(B); o=vec4(q<mi||q>ma?A:B,1.);
}`;
const COLA = 'in vec2 vUv; uniform sampler2D uT; out vec4 o; void main(){ o=vec4(texture(uT,vUv).rgb,1.); }';

export async function criaRua(gl, { perto = 14 } = {}) {
  const A = { aA: 0, aB: 1, aC: 2 },
    P = {
      chao: programa(gl, T.CHAO_V, T.CHAO_F, { aNada: 0 }), predio: programa(gl, T.PREDIO_V, T.PREDIO_F, A),
      toldo: programa(gl, T.TOLDO_V, T.TOLDO_F, A), veiculo: programa(gl, T.VEICULO_V, T.VEICULO_F, { aP: 0 }),
      lombada: programa(gl, T.LOMBADA_V, T.LOMBADA_F, A), cartaz: programa(gl, T.CARTAZ_V, T.CARTAZ_F, A),
      fio: programa(gl, T.FIO_V, T.FIO_F, { aNada: 0 }), ceu: programa(gl, T.CEU_V, T.CEU_F),
      brilho: programa(gl, T.BRILHO_V, T.BRILHO_F, A),
      traco: programa(gl, TELA_CHEIA, TRACO), alisa: programa(gl, TELA_CHEIA, ALISA),
      cola: programa(gl, TELA_CHEIA, COLA)
    };
  const nomes = ['van', 'van-detalhe', 'carro', 'viatura', 'camburao', 'caminhao', 'onibus', 'moto', 'lixo', 'posto', 'palmeira', 'poste'], malhas = {};
  await Promise.all(nomes.flatMap(n => [n, n + '.longe']).map(async n => { malhas[n] = await carregaMalha(gl, n); }));
  const placas = folhaDePlacas(gl), vazio = gl.createVertexArray();
  const passantes = criaPassantes();
  const copias = n => {
    const vao = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (let i = 0; i < n; i++) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, n * 16, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return (dados, verts, modo = gl.TRIANGLES) => {
      if (!dados.length) return;
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dados.flat()), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(modo, 0, verts, dados.length);
    };
  };
  const poePredio = copias(2), poeToldo = copias(2), poeLombada = copias(1), poeCartaz = copias(3), poeBrilho = copias(3);
  const passadas = new Map(), soltos = [], resto = new Map(); let sol = 0, antes = null, tela = null, meio = null, pronta = null, ultima = null, relogio = 0;

  // de que lado a rua vai a cada 6 m, em volta de z0. atras: quantos pedacos de 6 m para tras. Olhando para tras, e quase tudo la
  function entorta(rua, z0, atras) {
    for (const c of rua.curvas) passadas.set(c.id, c);
    for (const [id, c] of passadas) if (c.z + c.comp < rua.z - 220) passadas.delete(id);
    const k = z => {
      for (const c of passadas.values()) {
        const t = (z - c.z) / c.comp;
        if (t > 0 && t < 1) return c.lado * c.forca * CURVATURA * Math.min(1, Math.min(t, 1 - t) * 5);
      }
      return 0;
    }, v = new Float32Array(43);
    let x = 0, i = 0;
    for (let d = 0; d < (42 - atras) * 6; d += 3) { i += k(z0 + d + 1.5) * 3; x += i * 3; if (d % 6 === 3) v[atras + (d + 3) / 6] = x; }
    x = i = 0;
    for (let d = 0; d < atras * 6; d += 3) { i -= k(z0 - d - 1.5) * 3; x -= i * 3; if (d % 6 === 3) v[atras - (d + 3) / 6] = x; }
    return { v, atras, aqui: k(rua.z) };
  }
  // a mesma conta de curva() em luz.js: quanto a rua ja andou de lado a d metros
  const desvio = ({ v, atras }, d) => {
    const t = Math.max(0, Math.min(41.999, d / 6 + atras)), i = Math.floor(t);
    return v[i] + (v[i + 1] - v[i]) * (t - i);
  };
  // predios e toldos de cada bloco, sempre os mesmos naquele ponto da rua. vaos: [de, ate] sem predio, do lado direito
  function constroi(base, de, ate, beco, vaos) {
    const pr = [], to = [];
    for (let b = Math.floor((base + de) / BLOCO); b * BLOCO < base + ate; b++) for (const lado of [-1, 1]) {
      const s = b * 7.13 + (lado > 0 ? 311 : 17), l1 = 13 + h(s) * 9, l2 = 13 + h(s + 1) * 9; let z = b * BLOCO;
      for (const [i, l] of [l1, l2, BLOCO - l1 - l2].entries()) {
        const sem = Math.floor(h(s + i + 5) * 997) + .37, alt = 9 + h(s + i * 3 + 9) ** 1.4 * 25,
          x = beco ? lado * 2.95 : lado < 0 ? -13 : 6.5;
        let pedacos = [[z, z + l]];
        if (lado > 0)
          for (const [a, b2] of vaos)
            pedacos = pedacos.flatMap(([p, q]) => q <= a || p >= b2 ? [[p, q]] : [[p, a], [b2, q]].filter(([m, n]) => n - m > .6));
        for (const [p, q] of pedacos) pr.push([x, -(p - base), q - p, beco ? 7 + alt * .35 : alt, lado, sem, 14, beco ? 1 : 0]);
        if (!beco && pedacos.length === 1 && pedacos[0][1] - pedacos[0][0] === l) {
          const n = Math.max(1, Math.floor(l / 3.6));
          for (let k = 0; k < n; k++)
            if (h(sem + k * 5.7) < .72)
              to.push([x, -(z - base) - l * k / n - .25, l / n - .5, 0, ...LONA[Math.floor(h(sem + k) * 4)], lado]);
        }
        z += l;
      }
    }
    // a parede no fundo do vao
    for (const [a, b] of vaos) pr.push([FUNDO, -(a - base), b - a, 11, 1, Math.floor(h(a) * 997) + .37, 2, 1]);
    return { pr, to };
  }
  const cor = c => LATARIA[Math.min(LATARIA.length - 1, Math.floor(c * LATARIA.length))];

  // ---------- o que voa: faisca, fumaca e caco. Cada um nasce, anda e some sozinho ----------
  function solta(o) { soltos.push({ t: 0, vx: 0, vy: 0, vz: 0, cai: 0, freia: 0, cresce: 0, ...o }); if (soltos.length > 420) soltos.shift(); }
  function voa(dt, z) {
    for (let i = soltos.length - 1; i >= 0; i--) {
      const k = soltos[i], f = Math.exp(-k.freia * dt);
      k.t += dt; k.vy -= k.cai * dt; k.vx *= f; k.vz *= f; k.vy *= f;
      k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.raio += k.cresce * dt;
      if (k.y < .03 && k.cai) { k.y = .03; k.vy *= -.35; k.vx *= .7; k.vz *= .8; }
      if (k.t > k.dura || Math.abs(k.z - z) > 120) soltos.splice(i, 1);
    }
  }

  function cena(vista, D) { // vista: { VP, raio, abre, escala, tras }
    const { u, quente } = D, comum = { ...u, uVP: vista.VP, uOlho: D.olho };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE); gl.frontFace(vista.tras ? gl.CW : gl.CCW); gl.cullFace(gl.BACK);
    const usa = p => { gl.useProgram(p.p); poe(gl, p, comum); return p; };
    // dirigindo, a distancia e a da rua. Com a camera solta, conta tambem de lado
    const longe = i => D.livre ? Math.hypot(i[0] - D.olho[0], i[1] - D.olho[2]) : Math.abs(i[1] - D.olho[2]);
    // So o que cabe no quadro. Numa placa fraca o que custa e o numero de triangulos, e uma palmeira ao lado da van, que ninguem ve,
    // tem 10 mil. Dirigindo, de 40 m em diante vai tudo: a curva da rua pode trazer para dentro o que a conta reta deixaria de fora
    const M = vista.VP, cabe = (i, n) => {
      if (n === 'posto' || !D.livre && longe(i) > 40) return true;
      const x = i[0] - D.olho[0], z = i[1] - D.olho[2], fundo = M[3] * x + M[11] * z;
      return fundo > -MAIOR && Math.abs(M[0] * x + M[8] * z) < fundo + MAIOR * vista.abre;
    };
    let p = usa(P.veiculo); liga(gl, 1, placas); poe(gl, p, { uPlacas: 1, uLe: vista.tras ? 1 : -1 });
    for (const n of nomes) {
      const L = D.veic[n]?.filter(i => (D.livre || (vista.tras ? i[1] > D.olho[2] - 1 : i[1] < D.olho[2] + 5)) && cabe(i, n)) ?? [];
      if (!L.length) continue;
      const lim = quente(n, vista.tras), a = L.filter(i => longe(i) < lim), b = L.filter(i => longe(i) >= lim && longe(i) < 170);
      for (const [lista, m] of [[a, malhas[n]], [b, malhas[n + '.longe']]]) if (lista.length) {
        poe(gl, p, { uMin: m.min, uTam: m.tam }); m.desenha(lista);
      }
    }
    gl.disable(gl.CULL_FACE); usa(P.predio);
    // do mais perto para o mais longe: o que um predio tapa a placa nem chega a pintar
    const deCaPraLa = l => vista.tras || D.volta ? [...l].reverse() : l;
    poePredio(deCaPraLa(D.livre ? D.pr : vista.tras ? D.pr.filter(b => b[1] > D.olho[2]) : D.pr.filter(b => b[1] - b[2] < D.olho[2])), 18);
    if (D.to.length) {
      usa(P.toldo);
      poeToldo(deCaPraLa(D.to.filter(b => D.livre || (vista.tras ? b[1] > D.olho[2] : b[1] - b[2] < D.olho[2] && b[1] > D.olho[2] - 110))), 12);
    }
    if (D.lombadas.length) { usa(P.lombada); poeLombada(D.lombadas, 36); }
    p = usa(P.chao); gl.bindVertexArray(vazio);
    poe(gl, p, { uCol: D.col, uDe: Math.ceil(D.olho[2] / 6) * 6 + (D.volta ? 204 : vista.tras ? 72 : D.livre ? 60 : 12) });
    gl.drawArrays(gl.TRIANGLES, 0, 7 * 6 * (vista.tras ? 14 : 36));
    if (!D.beco) {
      p = usa(P.fio); gl.bindVertexArray(vazio);
      poe(gl, p, { uDe: Math.ceil(D.olho[2] / 18) * 18 + (D.volta ? 126 : vista.tras || D.livre ? 54 : 18) });
      gl.drawArraysInstanced(gl.LINES, 0, 12, 6 * (vista.tras ? 5 : 8));
    }
    usa(P.ceu); poe(gl, P.ceu, { uRaio: vista.raio, uAnda: D.az, uFrente: D.volta || vista.tras ? -1 : 1 }); desenhaQuadrado(gl);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.depthMask(false); p = usa(P.cartaz);
    poe(gl, p, { uPlacas: 1 }); poeCartaz(D.chapados, 4, gl.TRIANGLE_STRIP);
    if (D.cartazes.length) { gl.depthMask(true); gl.disable(gl.BLEND); poeCartaz(D.cartazes, 4, gl.TRIANGLE_STRIP); gl.enable(gl.BLEND); gl.depthMask(false); }
    // o que brilha, por cima de tudo, do mais longe para o mais perto
    const B = D.brilhos(vista);
    if (B.length) { p = usa(P.brilho); poe(gl, p, { uLente: vista.escala }); poeBrilho(B, 4, gl.TRIANGLE_STRIP); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }

  // Tudo o que acende e aparece no ar ou no chao. Cada um: [x, y, z, raio, r, g, b, forma, ...]. As formas estao em BRILHO_F
  function acendeRua(v, o, { noite, zg, postes, base, giros, livre, volta, vanEm }) {
    const rua = v.rua, F = v.luz.farol, L = [], s = v.tique / 60;
    const halo = (x, y, z, raio, c, minimo = 1.6, puxa = .5) => L.push([x, y, zg(z), raio, ...c, 0, minimo, puxa, 0, 0]);
    // forma 1: o facho de um farol. 5: uma mancha. Nascem em (x, z) e vao para onde giro manda
    const noChao = (x, z, larg, comp, c, forma, giro = 0) => L.push([x, .045, zg(z), 0, ...c, forma, larg, comp, giro, 0]);
    for (const q of postes) if (q.a) {
      const a = Math.abs(q.a) * noite, x = q.a > 0 ? LAMPADA.dir : LAMPADA.esq;
      halo(x, LAMPADA.alto, q.z, 1.7, vezesCor(SODIO, 1.7 * a), 3.2);
      if (Math.abs(q.z - rua.z) < 95) L.push([x, LAMPADA.alto, zg(q.z), 0, ...vezesCor(SODIO, .050 * a), 2, 3.7, 0, 0, 0]);
    }
    // cada carro com as suas luzes. frente: quem olha esta na frente dele
    const luzes = (k, tipo, giro, { freia = false, alto = 1, vivo = 1 } = {}) => {
      const [meia, y, c] = LAMPADAS[tipo], se = Math.sin(giro), co = Math.cos(giro),
        // de um ponto do carro (x para o lado, d para a frente) para a rua
        em = (x, d) => [k.x + co * x - se * d, k.z + se * x + co * d], lados = meia ? [-1, 1] : [0];
      for (const e of lados) {
        const [tx, tz] = em(e * meia, -c - .05), [fx, fz] = em(e * meia, c + .05);
        L.push([tx, y, zg(tz), .30, ...vezesCor(RUBRO, noite * (freia ? 3.2 : 1.1)), 0, freia ? 3 : 1.7, .3, 1, giro]);
        L.push([fx, y, zg(fz), .52, ...vezesCor(CLARO, noite * 1.9 * alto * vivo), 0, 2.4, .3, 2, giro]);
      }
      const [ax, az] = em(0, c + .4), [bx, bz] = em(0, -c + .4);
      if (alto * vivo > .05) noChao(ax, az, 4.8, 17, vezesCor(CLARO, noite * .165 * alto * vivo), 1, giro);
      noChao(bx, bz, 2.6 + meia, 4.4, vezesCor(RUBRO, noite * (freia ? .16 : .060)), 5, giro + Math.PI);
    };
    for (const k of rua.carros) luzes(k, k.tipo, k.giro ?? 0, { freia: k.freia });
    if (rua.caminhao) luzes(rua.caminhao, 'caminhao', 0);
    if (rua.passa && malhas[rua.passa.tipo + '.longe']) passantes.acende(rua.passa, { luzes, halo, noChao, noite });
    // a porta de correr aberta: a luz da maca cai na calcada
    if (rua.van?.aberta) noChao(rua.van.x + .7, rua.van.z - .24, 3.0, 5.2, vezesCor([1, .70, .40], noite * .30), 1, (rua.van.giro ?? 0) - Math.PI / 2);
    for (const k of giros) {
      const { c, tipo, giro, vermelho, azul } = k, [meia, y, z0] = GIROFLEX[tipo];
      luzes(c, tipo, giro, { alto: k.alto, vivo: k.vivo, freia: c.freia });
      const se = Math.sin(giro), co = Math.cos(giro);
      for (const [e, nivel, cor] of [[-1, vermelho, RUBRO], [1, azul, AZUL]])
        halo(c.x + co * e * meia - se * -z0, y + .02, c.z + se * e * meia - co * z0, .95, vezesCor(cor, (.25 + 3.4 * nivel) * (.35 + .65 * noite)), 3.2, .4);
    }
    // olho-de-gato: devolve o farol para quem o acendeu. Sem farol, nada
    if (F > 0 && !volta) {
      const { x, z, sen, cos } = vanEm, passo = 7.2, de = Math.ceil((z + 6) / passo);
      for (let i = de; i < de + 13; i++) for (const cx of rua.pista[1] < 3 ? [] : [-5.325, -1.775, 1.83, -8.62]) {
        const f = (i * passo - z) * cos + (cx - x) * sen, l = (cx - x) * cos - (i * passo - z) * sen, w = 2.4 + f * .26,
          a = F * noite * Math.max(0, 1 - Math.abs(l) / w) * Math.min(1, f / 9) * Math.max(0, 1 - f / 100);
        if (a > .02) halo(cx, .05, i * passo + 1.2, .075, vezesCor(cx > 0 || cx < -8 ? [1, .42, .10] : [1, .93, .80], 2.6 * a), 1.25, .2);
      }
    }
    // atras da van: a lanterna dela no asfalto e, de porta aberta, a luz da maca que escapa
    if (volta) {
      const { x, z } = vanEm.traseira;
      noChao(x, z, 5, 9, vezesCor(RUBRO, noite * .10), 5, Math.PI);
      noChao(x, z + 1.5, 7.5, 9.5, vezesCor([1, .74, .44], noite * .24 * v.luz.maca), 1, Math.PI);
    }
    for (const k of soltos) {
      const vai = k.t / k.dura, y = k.y;
      if (k.o === 'faisca') L.push([k.x, y, zg(k.z), k.raio, ...vezesCor(k.cor, (1 - vai) ** 1.4), 3, k.x - k.vx * .035, y - k.vy * .035, zg(k.z - k.vz * .035), 0]);
      else if (k.o === 'clarao') halo(k.x, y, k.z, k.raio, vezesCor(k.cor, (1 - vai) ** 2), 2, .8);
      else {
        // a fumaca nao tem luz propria: pega a do giroflex de quem a soltou, a do poste e um resto da noite
        const g = k.de && giros.find(q => q.c.id === k.de), c = k.cor ?? [.34 - .235 * noite, .25 - .162 * noite, .28 - .155 * noite];
        L.push([k.x, y, zg(k.z), k.raio, ...(g ? c.map((q, i) => q + .085 * noite * (g.vermelho * RUBRO[i] + g.azul * AZUL[i])) : c), 4, 0, .2, 0, k.id + Math.max(0, Math.min(.99, k.alfa * Math.min(1, vai * 6) * (1 - vai)))]);
      }
    }
    for (const q of o.brilhos ?? []) halo(q.x, q.y, q.z, q.raio, q.cor, q.minimo ?? 2, q.puxa ?? .5);
    const nevoa = d => Math.exp(-((d * .0062) ** 1.25) * .75);
    // de cada vista: o que esta na frente dela. Farol so ofusca quem esta na frente dele, lanterna so aparece por tras
    return vista => {
      const [ox, , oz] = vista.olho, frente = vista.tras || volta ? 1 : -1, S = [];
      for (const q of L) {
        const d = (q[2] - oz) * frente;
        if (!livre && d < (q[7] === 1 || q[7] === 5 ? -12 : -3) || Math.abs(d) > 210) continue;
        if (livre && !volta && Math.hypot(q[2] - oz, q[0] - ox) > 210) continue;
        let k = q[7] === 4 ? 1 : nevoa(Math.hypot(q[2] - oz, q[0] - ox));
        if (q[7] === 0 && q[10] > 0) {
          const n = Math.hypot(ox - q[0], oz - q[2]) || 1, a = (-Math.sin(q[11]) * (ox - q[0]) - Math.cos(q[11]) * (oz - q[2])) / n * (q[10] === 2 ? 1 : -1);
          k *= Math.max(0, a) ** (q[10] === 2 ? 5 : 1.5);
        }
        if (k < .004) continue;
        const r = q.slice();
        if (q[7] !== 4) { r[4] *= k; r[5] *= k; r[6] *= k; }
        if (q[7] === 0) r[10] = 0;
        S.push([d, r]);
      }
      return S.sort((a, b) => (b[1][7] === 4 ? b[0] : 1e4) - (a[1][7] === 4 ? a[0] : 1e4)).map(x => x[1]);
    };
  }

  return {
    escala: 1,
    // depois de desenha(): os postes acesos em volta, [{ x, z, a }], e as viaturas, com quanto o giroflex delas acende agora
    postes: [], giros: [],
    // v: a visao. o: { mundo: que pedaco da vista, espelho: [x, y, l, a] ou null, corpo: { giro, arfa, rola, sobe, lado },
    // pisca, dt, lente }. Desenha num alvo proprio; cola() poe na tela
    // o.livre: { olho: [x, altura, z na rua], lente, meio, tras } poe a camera em outro lugar: sala, fim, abertura e a arma. tras:
    // true olha para tras sem espelhar, como quem esta na porta de tras: o que esta a direita na pista aparece a esquerda
    // o.ate: abaixo desta altura da cena o painel tapa tudo, e a rua nem e pintada
    // o.sombras: [[x, z, largura, comprimento]]. o.notas: [[x, altura, z, largura]]. o.brilhos: [{ x, y, z, raio, cor }]
    // Nos veiculos, giro > 0 vira a frente para a esquerda, em radianos
    desenha(v, o, larguraPx, alturaPx) {
      const rua = v.rua, W = Math.max(16, Math.round(larguraPx * this.escala)), H = Math.max(16, Math.round(alturaPx * this.escala));
      if (!tela || tela.w !== W || tela.h !== H) {
        for (const a of [tela, meio, pronta]) a?.some();
        tela = alvo(gl, W, H, { fundura: true }); [meio, pronta] = [0, 1].map(() => alvo(gl, W, H));
      }
      if (antes !== null && Math.abs(rua.z - antes) > 150) { passadas.clear(); resto.clear(); soltos.length = 0; antes = null; } // outra partida
      const livre = o.livre, volta = !!livre?.tras, z0 = livre ? livre.olho[2] : rua.z;
      const base = Math.floor(rua.z / BLOCO) * BLOCO, beco = !!rua.beco || rua.pista[1] < 3,
        dobra = entorta(rua, z0, volta ? 32 : 10), { aqui } = dobra, c = o.corpo,
        hora = v.ceu * v.ceu * (3 - 2 * v.ceu);       // escurece devagar no comeco, e de vez no fim
      if (antes !== null) {
        sol = Math.max(-.6, Math.min(.6, (sol - aqui * Math.max(0, Math.min(5, rua.z - antes)) * .55) * Math.exp(-o.dt * .28)));
      }
      antes = rua.z; relogio += o.dt; voa(o.dt, z0);
      const alt = .062 - .10 * hora, n = Math.hypot(1, alt), veic = { poste: [], palmeira: [] }, chapados = [],
        cartazes = [], lombadas = [], avisos = [], zg = z => -(z - base), noite = Math.max(0, Math.min(1, (hora - .30) / .45)), F = v.luz.farol,
        entra = (n, x, z, giro, tom, estado = 0, alto = 0) => {
          (veic[n] ??= []).push([x, zg(z), giro, (VEIC[n]?.t ?? 9) + alto, ...tom, estado]);
          const m = VEIC[n];
          if (m) {
            const s = Math.abs(Math.sin(giro)), l = m.l * (1 - s) + m.c * s, k = m.c * (1 - s) + m.l * s;
            chapados.push([x, zg(z), l * 1.45, k * 1.22, 0, 0, 0, 2, .025 + alto, 0, 0, 1]);
          }
        };
      // de onde sai o farol da van
      const vz = rua.van ? { x: rua.van.x, z: rua.van.z, g: -(rua.van.giro ?? 0) } : { x: rua.x, z: rua.z, g: livre ? 0 : c.giro },
        vanEm = { x: vz.x + Math.sin(vz.g) * 2.7, z: vz.z + Math.cos(vz.g) * 2.7, sen: Math.sin(vz.g), cos: Math.cos(vz.g), traseira: { x: vz.x, z: vz.z - 2.7 } };
      // a sombra que o farol faz atras do que ele pega: cresce para longe, e de farol apagado nao existe
      const sombra = (x, z, larg, comp, forca = 1) => {
        const f = z - vanEm.z, l = Math.abs(x - vanEm.x) / (2 + f * .26), k = F * noite * forca * Math.max(0, 1 - f / 55) * Math.max(0, 1 - l * l);
        if (f > 1 && k > .05) chapados.push([x + (x - vanEm.x) / f * comp * .5, zg(z + comp / 2), larg * 1.9, comp, k, 0, 0, 8, .03, 0, 0, 1]);
      };
      for (const k of rua.carros) {
        entra(k.tipo, k.x, k.z, k.giro ?? 0, cor(k.cor), k.freia ? 1 : 0);
        sombra(k.x, k.z - VEIC[k.tipo].c * .45, VEIC[k.tipo].l, 20);
      }
      const giros = rua.viaturas.map(k => {
        const tipo = k.tipo ?? 'viatura', pronta = k.prepara ?? k.ataque ?? 0, fora = k.fora ?? 0, giro = k.giro ?? 0,
          fase = relogio * (pronta > 0 ? 18.84 : 9.42) + (k.id ?? 0) * 1.7, pulsa = q => .5 + .5 * Math.tanh(4 * Math.sin(fase + q)),
          // preparando a batida, pisca o farol alto. Rodando, os farois falham
          alto = pronta > 0 ? 1 + 2.2 * pronta * (Math.sin(relogio * 34) > 0 ? 1 : -.35) : 1, vivo = fora > 0 ? Math.max(0, 1 - fora * 1.4) * (Math.sin(relogio * 47) > -.3 ? 1 : .3) : 1,
          vermelho = pulsa(0) * (1 - fora * .6), azul = (1 - pulsa(0)) * (1 - fora * .6);
        entra(tipo, k.x, k.z, giro, [vermelho, azul, vivo], 2 + Math.max(0, alto - 1));
        if (fora <= 0) sombra(k.x, k.z - VEIC[tipo].c * .45, VEIC[tipo].l, 20);
        return { c: k, tipo, giro, alto: Math.max(0, alto), vivo, vermelho, azul, fase };
      });
      // quem perdeu o controle risca o asfalto e solta fumaca das rodas ate parar
      for (const g of giros) if ((g.c.fora ?? 0) > 0 && g.c.fora < 1) {
        const vai = (resto.get(g.c.id) ?? 0) + o.dt * 34 * (1 - g.c.fora * .6), q = Math.floor(vai), se = Math.sin(g.giro), co = Math.cos(g.giro), { z: comp } = { z: VEIC[g.tipo].c / 2 - .7 };
        resto.set(g.c.id, vai - q);
        for (let i = 0; i < Math.min(q, 6); i++) {
          const e = Math.random() < .5 ? -.8 : .8, d = Math.random() < .5 ? -comp : comp, r = Math.random;
          solta({ o: 'fumaca', de: g.c.id, id: Math.floor(r() * 900) + 1, x: g.c.x + co * e - se * d, y: .25 + r() * .2, z: g.c.z + se * e + co * d, vx: (r() - .5) * 2, vy: .6 + r() * 1.1, vz: (g.c.v ?? 0) * .35, raio: .30 + r() * .25, cresce: 1.1 + r() * .6, freia: 1.4, dura: 1 + r(), alfa: .55 });
        }
      }
      if (rua.caminhao) {
        entra('caminhao', rua.caminhao.x, rua.caminhao.z, rua.caminhao.giro ?? 0, LATARIA[4], rua.caminhao.seta && v.tique % 40 < 20 ? 1 : 0);
        sombra(rua.caminhao.x, rua.caminhao.z - 4.6, 2.6, 24);
      }
      if (rua.passa) { if (malhas[rua.passa.tipo + '.longe']) passantes.poe(v, { entra, sombra, solta, dt: o.dt }); else passantes.pede(rua.passa.tipo, n => this.traz(n)); }
      if (rua.van) for (const n of [rua.van.aberta && malhas['van-aberta'] ? 'van-aberta' : 'van', 'van-detalhe']) {
        const { x, z, giro = 0, freia, alto } = rua.van;
        entra(n, x, z, giro, VERDE, freia ? 1 : 0, alto);
      }
      for (const k of rua.coisas) {
        if (k.tipo === 'lombada') {
          const x = k.x || (rua.pista[0] + rua.pista[1]) / 2;
          lombadas.push([x, zg(k.z), k.largo, k.comp]);
          if (k.z > vanEm.z && F > 0) chapados.push([x, zg(k.z + k.comp * .5 + 1.1), k.largo, 2.2, F * noite * .8 * Math.max(0, 1 - (k.z - vanEm.z) / 60), 0, 0, 8, .012, 0, 0, 1]);
        }
        if (k.tipo === 'lixo') { entra('lixo', k.x, k.z, h(k.id) * 6, LATARIA[3]); sombra(k.x, k.z, 1.1, 7); }
        if (k.tipo === 'buraco') {
          chapados.push([k.x, zg(k.z), k.largo * 1.06, k.comp * 1.35, 0, 0, 0, 3, .02, 0, 0, 1]);
          sombra(k.x + .1, k.z, .5, 5, .8); avisos.push([k.x + .12, k.z + .1]);
        }
      }
      // a haste e a chapa. tinta: 1 placa comum, 6 letreiro aceso
      const poePlaca = (tipo, x, z, sobe = 0, tinta = 1) => {
        const q = PLACA[tipo];
        cartazes.push([x, zg(z) - .04, .09, q[6] + sobe + .2, 0, 0, 0, 0, 0, 0, 0, 0], [
          x, zg(z), q[4], q[5], q[0], q[1], q[2], tinta, q[6] + sobe, q[3], 0, 0
        ]);
      };
      const vaos = beco ? [] : rua.coisas.filter(k => k.tipo === 'boca').map(k => [k.z + 3, k.z + k.comp - 3]),
        // embaixo de tudo: a sombra dos veiculos cai em cima dele
        chao = (a, b, tipo) => chapados.unshift([(3.3 + FUNDO) / 2, zg((a + b) / 2), FUNDO - 3.3, b - a, 0, 0, 0, tipo, .175, 0, 0, 1]);
      for (const [a, b] of vaos) { chao(a, b, 4); poePlaca('beco', 5.7, a - .4, .9); }
      if (rua.posto) {
        const { z } = rua.posto;
        vaos.push([z - 9, z + 9]); chao(z - 9, z + 9, 5); entra('posto', POSTO, z, 0, [1, 1, 1]);
        if (!livre) poePlaca('letreiro', 5.4, z - 9.5, 0, 6);
      }
      for (const [x, y, z, l] of o.notas ?? []) cartazes.push([x, zg(z), l, .11, 0, 0, 0, 7, y, 0, 0, 0]);
      for (const [x, z, l, k] of o.sombras ?? []) chapados.push([x, zg(z), l, k, 0, 0, 0, 2, .03, 0, 0, 1]);
      for (const k of rua.placas) if (PLACA[k.tipo]) poePlaca(k.tipo, beco ? 2 : 5.1, k.z);
      for (const [x, z] of avisos) { const q = PLACA.cone; cartazes.push([x, zg(z), q[4], q[5], q[0], q[1], q[2], 1, q[6], q[3], 0, 0]); }

      // os postes: um a cada 18 m, com a luz de um lado e do outro, e nenhum nos trechos apagados. No beco, uma lampada fraca aqui e ali
      const j0 = Math.floor((z0 - base - (volta ? 324 : 108)) / PASSO_POSTE), postes = [], lamp = new Float32Array(POSTES);
      for (let j = j0; j < j0 + POSTES; j++) {
        const z = base + j * PASSO_POSTE, i = Math.round(z / PASSO_POSTE), e = i % 2 ? -1 : 1,
          semLuz = rua.apagados?.some(a => z > a.z && z < a.z + a.comp),
          // um em cada catorze esta com mau contato
          falha = h(i * 5.3) > .93 ? (Math.sin(relogio * 31 + i) + Math.sin(relogio * 13.7) > .2 ? 1 : .12) : 1,
          a = beco ? (i % 2 ? 0 : .42) : semLuz ? 0 : falha;
        postes.push({ z, i, a: a * (beco ? 1 : e) }); lamp[j - j0] = a * (beco ? 1 : e) * (235 * hora + 8);
      }
      if (!beco) for (const { z, i, a } of postes) {
        if (volta ? z > z0 + 30 || z < z0 - 200 : z < z0 - 60 || z > z0 + 192) continue;
        const L = Math.abs(a) * noite * 4.2 + .05;
        veic.poste.push([4.3, zg(z), 0, 9, 1, 1, 1, a > 0 ? L : .02]);
        if (i % 2) veic.poste.push([-9.75, zg(z), Math.PI, 9, 1, 1, 1, L]);
        if (h(i * 3.3) > .25) veic.palmeira.push([-10.6, zg(z + 9), h(i) * 6.28, 9, 1, 1, 1, 0]);
      }
      const { pr, to } = constroi(base, z0 - base - (volta ? 200 : 60), z0 - base + (volta ? 24 : 200), beco, vaos),
        olho = livre ? [livre.olho[0], livre.olho[1], zg(livre.olho[2])] : [rua.x + (c.lado ?? 0), OLHO + (c.sobe ?? 0), zg(rua.z)];
      this.postes = postes.filter(q => q.a).map(q => ({ x: q.a > 0 ? LAMPADA.dir : LAMPADA.esq, z: q.z, a: Math.abs(q.a) })); this.giros = giros;
      // as tres viaturas mais perto varrem a rua
      const perto3 = giros.map(g => ({ g, d: Math.hypot(g.c.z - z0, g.c.x - olho[0]) })).filter(k => k.d < 90).sort((a, b) => a.d - b.d).slice(0, 3),
        varre = new Float32Array(12);
      perto3.forEach(({ g, d }, i) => varre.set([g.c.x, zg(g.c.z), 155 * (.30 + .70 * noite) * (1 - (g.c.fora ?? 0) * .5) * Math.min(1, (90 - d) / 25), g.fase - Math.PI / 2 - g.giro], i * 4));
      const brilhos = noite > 0 || soltos.length || giros.length ? acendeRua(v, o, { noite, zg, postes, base, giros, livre, volta, vanEm }) : () => [];
      const D = {
        veic, pr, to, lombadas, chapados, cartazes, beco, olho, livre: !!livre, volta, az: sol, brilhos: vista => brilhos({ ...vista, olho }),
        // ate que distancia vale a malha de perto. No retrovisor, que e pequeno, palmeira e poste sao sempre os de longe
        quente: (n, tras) => tras && (n === 'palmeira' || n === 'poste') ? 0
          : (n === 'palmeira' ? 1.5 - .8 * noite : n === 'onibus' || n === 'caminhao' ? 1.4 : 1) * perto * (tras ? .5 : 1),
        col: (beco ? [-14, .14, -2.3, .14, -2.3, 0, -1, 0, 1, 0, 2.3, 0, 2.3, .14, 14, .14] : [
          -13.2, .16, -8.9, .16, -8.82, 0, -4, 0, 0, 0, 3.52, 0, 3.6, .16, 6.7, .16
        ]),
        u: {
          uHora: hora, uFarol: F, uVan: [vanEm.x, zg(vanEm.z), vanEm.sen, vanEm.cos], uLamp: lamp, uLampDe: j0, uGiros: varre,
          uSol: [Math.sin(sol) / n, alt / n, -Math.cos(sol) / n], uCurva: dobra.v, uCurvaDe: dobra.atras, uBloco: base / BLOCO % 97,
          uBeco: beco ? 1 : 0, uPosto: rua.posto ? [POSTO, zg(rua.posto.z), .95 * noite] : [0, 0, 0]
        }
      };
      gl.bindFramebuffer(gl.FRAMEBUFFER, tela.fb); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1);
      const lente = livre?.lente ?? o.lente ?? LENTE, meia = livre ? livre.meio ?? (volta ? [640, 330] : [640, 360]) : MEIO;
      // o que o painel da van tapa nao precisa ser pintado: quantas linhas de baixo sobram de fora
      const tapado = o.ate ? Math.max(0, Math.min(H - 16, Math.floor((1 - (o.ate - o.mundo[1]) / o.mundo[3]) * H))) : 0;
      const vista = (px, mundo, lente, meio, tras) => {
        gl.viewport(...px); if (tras) gl.scissor(...px); else gl.scissor(0, tapado, W, H - tapado); gl.clear(gl.DEPTH_BUFFER_BIT);
        const [x0, y0, w, a] = mundo, N = .3, L = 420, ax = 2 * lente / w, ay = 2 * lente / a,
          bx = 1 - 2 * (meio[0] - x0) / w, by = 2 * (meio[1] - y0) / a - 1;
        const proj = new Float32Array([ax, 0, 0, 0, 0, ay, 0, 0, bx, by, -(L + N) / (L - N), -1, 0, 0, -2 * L * N / (L - N), 0]),
          R = tras
            ? new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1])
            : vezes(gira(0, 1, c.rola), vezes(gira(1, 2, -c.arfa), gira(0, 2, (volta ? Math.PI : 0) - c.giro)));
        const raio = new Float32Array(9);
        for (let l = 0; l < 3; l++) {
          raio[l] = R[l * 4] / ax; raio[3 + l] = R[l * 4 + 1] / ay;
          raio[6 + l] = R[l * 4] * bx / ax + R[l * 4 + 1] * by / ay - R[l * 4 + 2];
        }
        const VP = vezes(proj, R);
        if (!tras) ultima = { VP, olho, base, mundo, z0, dobra };
        cena({ VP, raio, abre: Math.hypot(ax, 1), escala: [ax, ay, lente], tras }, D);
      };
      vista([0, 0, W, H], o.mundo, lente, meia, false);
      let fora = [2, 2, 2, 2];
      if (o.espelho) {
        const k = W / o.mundo[2], [x, y, l, a] = o.espelho,
          px = [Math.round((x - o.mundo[0]) * k), Math.round((o.mundo[1] + o.mundo[3] - y - a) * k), Math.round(l * k), Math.round(a * k)];
        vista(px, o.espelho, o.lenteEspelho ?? 420, [x + l / 2 + (o.miraEspelho ?? 0), y + a * .40], true);
        fora = [px[0] / W, px[1] / H, (px[0] + px[2]) / W, (px[1] + px[3]) / H];
      }
      gl.scissor(0, tapado, W, H - tapado); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW);
      const px = [1 / W, 1 / H], [mx, my, mw, ma] = o.mundo;
      gl.viewport(0, 0, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, meio.fb); gl.useProgram(P.traco.p); liga(gl, 0, tela.tex);
      liga(gl, 1, tela.z);
      // o ar aceso so para quem esta dentro da van, olhando para a frente
      poe(gl, P.traco, {
        uT: 0, uZ: 1, uPx: px, uFora: fora, uPo: [relogio * 1.1 + rua.z * .02, 0, 0],
        uAr: [(meia[0] + Math.tan(-c.giro + vz.g) * lente - mx) / mw, 1 - (meia[1] + 14 - my) / ma, 330 / ma, livre ? 0 : F * noite * .085]
      });
      desenhaQuadrado(gl);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pronta.fb); gl.useProgram(P.alisa.p); liga(gl, 0, meio.tex);
      poe(gl, P.alisa, { uT: 0, uPx: px }); desenhaQuadrado(gl); gl.disable(gl.SCISSOR_TEST);
    },
    // onde um ponto da rua aparece, em pixels de 1280 x 720, ja com a curva, e quantos pixels vale um metro ali. Depois de
    // desenha(). O terceiro numero sai negativo quando o ponto esta atras de quem olha
    naTela([x, y, z]) {
      const { VP, olho, base, mundo: [x0, y0, w, a], z0, dobra } = ultima,
        p = [x + desvio(dobra, z - z0) - olho[0], y - olho[1], -(z - base) - olho[2]],
        [cx, cy, , cw] = [0, 1, 2, 3].map(l => VP[l] * p[0] + VP[4 + l] * p[1] + VP[8 + l] * p[2] + VP[12 + l]);
      return [x0 + (cx / cw + 1) / 2 * w, y0 + (1 - cy / cw) / 2 * a, Math.hypot(VP[0], VP[4], VP[8]) * w / 2 / cw];
    },
    solta,
    // uma malha que so uma tela usa: a van de porta aberta (rua.van.aberta), na abertura do jogo
    async traz(n) {
      if (malhas[n]) return;
      const [a, b] = await Promise.all([carregaMalha(gl, n), carregaMalha(gl, n + '.longe')]);
      malhas[n] = a; malhas[n + '.longe'] = b; nomes.push(n);
    },
    // no alvo da cena, com a janela ja aberta por comeca()
    cola() {
      gl.disable(gl.BLEND); gl.useProgram(P.cola.p); liga(gl, 0, pronta.tex); poe(gl, P.cola, { uT: 0 });
      desenhaQuadrado(gl); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
    },
  };
}
