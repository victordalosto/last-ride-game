// Soma na hora as imagens calculadas antes, uma por luz, e empilha as camadas que se mexem.
// Uma vista = { tela:[x,y,l,a] onde aparece, mundo:[x,y,l,a] que pedaco da cena mostra }, tudo em pixels de 1280 x 720.
import { programa, poe, textura, alvo, liga, desenhaQuadrado, TELA_CHEIA } from './gl.js';
import { busca } from '../busca.js';

export const VERT = `in vec2 aP; uniform vec4 uRet, uMundo, uFolha; uniform vec2 uPivo, uAnda; uniform mat2 uM; out vec2 vUv, vP, vL;
void main() {
  vec2 p=uRet.xy+aP*uRet.zw; p=uM*(p-uPivo)+uPivo+uAnda; vP=p; vL=aP; vUv=(uFolha.xy+aP)*uFolha.zw;
  gl_Position=vec4(((p-uMundo.xy)/uMundo.zw*2.-1.)*vec2(1.,-1.),0.,1.);
}`;
const SOMA = `uniform sampler2DArray uT; uniform vec3 uPeso[5]; uniform vec3 uTinta; out vec4 o;
vec3 le(vec3 c){ return c*c*4.; }
vec3 soma(vec2 uv) {
  return uTinta*(uPeso[0]*le(texture(uT,vec3(uv,0.)).rgb)+uPeso[1]*le(texture(uT,vec3(uv,1.)).rgb)+uPeso[2]*le(texture(uT,vec3(uv,2.)).rgb)+uPeso[3]*le(texture(uT,vec3(uv,3.)).rgb)+uPeso[4]*le(texture(uT,vec3(uv,4.)).rgb));
}`;
// o fundo anda mais longe ou mais perto conforme a distancia: e o que da profundidade quando a van balanca.
// uAperta: onde o fundo se mexe, e para que lado, como a carne que se contrai. uCora: quanto ela cora ali
const PARALAXE = `uniform sampler2DArray uF; uniform vec2 uCam; uniform vec4 uAperta; uniform float uCora; const vec2 TELA=vec2(1280.,720.);
float perto(vec2 p,float raio){ vec2 d=p-uAperta.xy; return exp(-dot(d,d)/(raio*raio)); }
vec2 fundoUv(vec2 p) {
  if(uAperta.z!=0.||uAperta.w!=0.) p-=uAperta.zw*perto(p,58.);
  vec2 uv=p/TELA; float r=texture(uF,vec3(uv,5.)).r; return uv+uCam*(r*1.4444-.9)/TELA;
}
vec3 corada(vec3 c,vec2 p){ return uCora>0.?c*mix(vec3(1.),vec3(1.32,.56,.58),uCora*perto(p,48.)):c; }`;

const FUNDO = `in vec2 vP; ${SOMA} ${PARALAXE} void main(){ o=vec4(corada(soma(fundoUv(vP)),vP),0.); }`;
// fundo com buracos, por onde aparece o que foi desenhado antes: a cidade em volta da van
const FURADO = `in vec2 vP; ${SOMA} void main(){ vec2 uv=vP/vec2(1280.,720.); float a=texture(uT,vec3(uv,5.)).r; o=vec4(soma(uv)*a,1.-a); }`;
// recorte opaco do mesmo fundo: outra cara, ou a ferida cheia ate a altura do sangue
const RECORTE = `in vec2 vP; uniform vec4 uRet, uArea; uniform float uOpaco, uNivel, uBeira; ${SOMA} ${PARALAXE}
void main() {
  vec2 f=fundoUv(vP), uv=(f*TELA-uRet.xy)/uRet.zw;
  vec2 g=f*TELA-uArea.xy, b=min(g,uArea.zw-g);
  float a=uOpaco*smoothstep(0.,uBeira,min(b.x,b.y));
  if(a<=0.) discard;
  if(uNivel>=0.) {
    float h0=texture(uF,vec3(f,5.)).b*.30, h1=texture(uT,vec3(uv,5.)).b*.30;
    a*=smoothstep(-.004,.004,h1-(.13-uNivel)-h0);
    if(a<=0.) discard;
  }
  o=vec4(corada(soma(uv),vP)*a,1.-a); }`;
// camada com sombra. Por cima do que ja esta: cor*alfa + fundo*sombra*(1-alfa)
const CAMADA = `in vec2 vUv, vP, vL;
${SOMA} ${PARALAXE} uniform float uSombra[5];
uniform float uOpaco, uSombraForca, uAfunda, uContorno;
uniform vec2 uProf, uMancha;
uniform vec4 uOutra, uRaio, uRecinto;
uniform vec2 uLente;
uniform vec3 uPorZ;
uniform float uFurado, uBaixo;
void main(){ vec4 d=texture(uT,vec3(vUv,5.)); float al=d.r, s=0.; vec3 c=vec3(0.);
  for(int i=0;i<5;i++){ vec4 t=texture(uT,vec3(vUv,float(i))); s+=uSombra[i]*t.a; vec3 k=t.rgb;
#ifdef MANCHA
    k=mix(k,texture(uT,vec3(vUv+uOutra.xy,float(i))).rgb,smoothstep(uMancha.x-uMancha.y,uMancha.x+uMancha.y,d.b));
#endif
    c+=uPeso[i]*le(k); }
  float v=1.;
#ifdef FUNDURA
  // a que distancia este ponto do objeto esta, pela altura dele; some se o fundo estiver na frente
  vec2 q=(vP-vec2(640.,360.))/360.*vec2(1.,-1.);
  float y=mix(.34,d.b*.30+.28,step(.05,al)), r=(uRaio.w-y)*sqrt(uLente.x+dot(q,q))/-(uRaio.x*q.x+uRaio.y*q.y+uRaio.z);
  // pessoa: a distancia vem guardada na imagem
  if(uPorZ.y>0.) r=uPorZ.x+uPorZ.y*mix(.5,d.b,step(.05,al))-uPorZ.z;
  // num buraco do fundo so ha o ceu, que esta sempre atras
  vec4 f=texture(uF,vec3(fundoUv(vP),5.)); v=smoothstep(-.030,-.008,f.g*uProf.y+uProf.x-r); if(uFurado>.5) v=max(v,1.-f.r);
  if(uRecinto.z>0.) { vec2 g=(vP-uRecinto.xy)/vec2(uRecinto.z,vP.y<uRecinto.y?uRecinto.w:uBaixo); v*=smoothstep(1.03,1.,dot(g,g)); }
  al*=smoothstep(uAfunda-.012,uAfunda+.012,d.b);                                                      // o sangue cobre de baixo para cima
#endif
  al*=v*uOpaco*uLente.y; s=mix(1.,s,uSombraForca*v*uOpaco)*mix(1.,d.g,v*uOpaco*uContorno*uLente.y); o=vec4(uTinta*c*al,s*(1.-al)); }`;
// camada ja somada, guardada de uns quadros atras: uma leitura so
const PRONTA = 'in vec2 vL; uniform sampler2D uT; out vec4 o; void main(){ o=texture(uT,vec2(vL.x,1.-vL.y)); }';
// a tela do monitor, desenhada num canvas e encaixada pelos quatro cantos
const TELINHA = 'in vec2 aP; uniform vec4 uMundo; uniform vec3 uC[4]; out vec3 vQ; void main(){ int i=gl_VertexID; vec3 c=uC[i]; vQ=vec3(aP,1.)/c.z; vec2 p=(c.xy-uMundo.xy)/uMundo.zw*2.-1.; gl_Position=vec4(p*vec2(1.,-1.),0.,1.); }';
const TELINHA_F = 'in vec3 vQ; uniform sampler2D uT; uniform float uForca; out vec4 o; void main(){ vec3 t=texture(uT,vQ.xy/vQ.z).rgb; o=vec4(t*t*1.55*uForca,1.); }';
// um desenho colado em cima de uma peca: so a forma, na cor pedida, ou a pagina inteira com as cores dela
const DECALQUE_F = 'in vec3 vQ; uniform sampler2D uT; uniform vec4 uUv; uniform vec3 uCor; uniform float uOpaco, uPagina; out vec4 o; void main(){ vec4 t=texture(uT,uUv.xy+vQ.xy/vQ.z*uUv.zw); float a=t.a*uOpaco; o=vec4(mix(uCor,pow(t.rgb,vec3(2.2))*uCor,uPagina)*a,1.-a); }';
// um aro de luz, inteiro ou ate certo ponto da volta
const ARO = `in vec2 vP; uniform vec4 uAro; uniform vec3 uCor; uniform float uAte, uOpaco, uGrosso; out vec4 o;
void main(){ vec2 v=vP-uAro.xy, q=v/uAro.zw; float d=abs(length(q)-1.)*min(uAro.z,uAro.w), fim=uAte*6.2831853;
  // depois da ponta, a distancia ate ela
  if(fract(atan(q.x,-q.y)/6.2831853+1.)>uAte) d=min(length(v-vec2(sin(fim),-cos(fim))*uAro.zw),length(v+vec2(0.,uAro.w)));
  float a=smoothstep(uGrosso*.5+.8,uGrosso*.5-.8,d)*uOpaco, g=pow(clamp(1.-d/(uGrosso*3.),0.,1.),2.5)*.34*uOpaco;
  o=vec4(uCor*(a+g),1.-a*.92);
}`;
const EMPILHA = 'in vec2 vUv; uniform sampler2D uCor, uSom; uniform vec3 uFaixa; out vec4 o; void main(){ float v=(uFaixa.x+clamp(vUv.y,uFaixa.y,1.-uFaixa.y))/5.; o=vec4(texture(uCor,vUv).rgb,uFaixa.z>.5?texture(uSom,vec2(vUv.x,v)).r:.8); }';

const IGUAL = new Float32Array([1, 0, 0, 1]), BRANCO = [1, 1, 1], PARADO = [0, 0, 0, 0, 0];

export function criaCompositor(gl, { escala = 1.5, pasta = '/imagens/' } = {}) {
  const P = {
    fundo: programa(gl, VERT, FUNDO), furado: programa(gl, VERT, FURADO), recorte: programa(gl, VERT, RECORTE),
    camada: programa(gl, VERT, CAMADA), atras: programa(gl, VERT, '#define FUNDURA\n' + CAMADA),
    mancha: programa(gl, VERT, '#define MANCHA\n' + CAMADA), pronta: programa(gl, VERT, PRONTA),
    telinha: programa(gl, TELINHA, TELINHA_F), decalque: programa(gl, TELINHA, DECALQUE_F),
    aro: programa(gl, VERT, ARO), empilha: programa(gl, TELA_CHEIA, EMPILHA)
  };
  const imagens = new Map(), pedidos = new Map(), guardadas = new Map();
  let manifesto = null, fundo = null, cam = [0, 0], aperta = PARADO, vista = null, onde = null, janela = null, n = 0;
  // placa fraca usa as imagens em tamanho menor
  const fbo = gl.createFramebuffer(), fator = reg => Math.min(1, escala / (reg.esc ?? 1.5));

  async function abreImagem(nome, sufixo, reg) {
    const r = await busca(`${pasta}${nome}.${sufixo}.webp?v=${reg.v ?? 0}`);
    if (!r.ok) throw new Error('falta a imagem ' + nome);
    const op = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' },
      b = await r.blob(), k = fator(reg),
      [w, h] = reg.folha ?? [reg.px[0] * (reg.col ?? 1), reg.px[1] * Math.ceil((reg.quadros ?? 1) / (reg.col ?? 1))];
    if (k < 1 && sufixo !== 's') { op.resizeWidth = Math.round(w * k); op.resizeHeight = Math.round(h * k); op.resizeQuality = 'high'; }
    return createImageBitmap(b, op);
  }
  function sobe(img) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    img.close();
    return t;
  }

  // cada imagem vira uma textura de seis fatias: cor de cada luz com a sombra no alfa, e os dados
  async function carregaUma(nome) {
    manifesto ??= busca(pasta + 'manifesto.json').then(r => r.json()).catch(e => { manifesto = null; throw e; });
    const reg = (await manifesto)[nome];
    if (!reg) throw new Error('imagem fora do manifesto: ' + nome);
    const [som, dados, ...cores] = await Promise.all([
      reg.sombra ? abreImagem(nome, 's', reg) : null, abreImagem(nome, 'd', reg),
      ...[0, 1, 2, 3, 4].map(i => abreImagem(nome, i, reg))
    ]);
    const { width: w, height: h } = dados, lin = Math.ceil((reg.quadros ?? 1) / (reg.col ?? 1)),
      tex = textura(gl, w, h, gl.RGBA8, { camadas: 6 }), tSom = som && sobe(som);
    for (let i = 0; i < 6; i++) {
      const t = sobe(i < 5 ? cores[i] : dados);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i);
      gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
      gl.useProgram(P.empilha.p); liga(gl, 0, t); liga(gl, 1, tSom ?? t);
      poe(gl, P.empilha, { uCor: 0, uSom: 1, uFaixa: [i, .01, tSom && i < 5 ? 1 : 0] });
      desenhaQuadrado(gl); gl.deleteTexture(t);
      // no meio do jogo, uma luz por quadro para nao engasgar
      if (api.semPressa) await new Promise(requestAnimationFrame);
    }
    if (tSom) gl.deleteTexture(tSom);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const img = { nome, B: [1, 1, 1, 1, 1], ...reg, tex, col: reg.col ?? 1, lin, bytes: w * h * 24 }; imagens.set(nome, img);
    return img;
  }
  const quad = (pr, img, o = {}) => {
    const q = o.quadro ?? 0, c = o.escala ?? 1, m = o.m ?? IGUAL;
    liga(gl, 0, img.tex, gl.TEXTURE_2D_ARRAY);
    if (fundo) liga(gl, 1, fundo.tex, gl.TEXTURE_2D_ARRAY);
    let ret = img.ret, folha = [q % img.col, Math.floor(q / img.col), 1 / img.col, 1 / img.lin];
    // quadros recortados, cada um do seu tamanho
    if (img.celas) {
      const [x, y, w, h, dx, dy] = img.celas[q], e = img.esc ?? 1.5;
      ret = [ret[0] + dx / e, ret[1] + dy / e, w / e, h / e];
      folha = [x / w, y / h, w / img.folha[0], h / img.folha[1]];
    }
    poe(gl, pr, {
      uT: 0, uF: 1, uCam: cam, uAperta: aperta.slice(0, 4), uCora: aperta[4], uMundo: vista.mundo, uRet: ret, uPivo: o.pivo?.slice(0, 2) ?? [0, 0],
      uAnda: o.anda ?? [0, 0], uM: [m[0] * c, m[1] * c, m[2] * c, m[3] * c], uFolha: folha,
      uPeso: o.pesos.flatMap(p => Array.isArray(p) ? p : [p, p, p]),
      uTinta: o.tinta ?? BRANCO, uOpaco: o.opaco ?? 1
    });
  };
  const media = p => Array.isArray(p) ? (p[0] + p[1] + p[2]) / 3 : p;
  const sombras = (img, pesos) => {
    let t = 1e-6;
    const s = pesos.map((p, i) => { const v = media(p) * img.B[i] + 1e-6; t += v; return v; });
    return s.map(v => v / t * 1.25);
  };

  function pinta(pr, img, o) {
    gl.useProgram(pr.p); quad(pr, img, o);
    poe(gl, pr, {
      uSombra: sombras(img, o.pesos), uSombraForca: o.sombra ?? 1, uRaio: o.raio?.raio ?? [0, 0, -1, 0],
      uLente: [(o.raio?.lente ?? 1) ** 2, o.soSombra ? 0 : 1],
      uPorZ: o.z === undefined ? [0, 0, 0] : [...img.prof, o.z], uAfunda: o.afunda ?? -1,
      uContorno: img.tipo === 'objeto' ? 1 - Math.max(0, Math.min(1, ((o.afunda ?? 0) - .42) / .14)) : 0,
      uRecinto: o.recinto?.slice(0, 4) ?? [0, 0, 0, 0], uBaixo: o.recinto?.[4] ?? 1, uProf: o.solto ? [99, 0] : fundo?.prof ?? [0, 1], uFurado: fundo?.recorte ? 1 : 0, uMancha: o.mancha ?? [0, 1],
      uOutra: [1 / img.col, 0, 0, 0]
    });
    desenhaQuadrado(gl);
  }
  // soma as cinco luzes de uma camada parada so de tantos em tantos quadros, e guarda. O que gira ou anda depois custa uma
  // leitura por pixel
  function guardada(img, o) {
    const chave = img.nome + '@' + (o.quadro ?? 0);
    let g = guardadas.get(chave);
    if (!g) {
      const k = fator(img);
      g = {
        alvo: alvo(gl, Math.round(img.px[0] * k), Math.round(img.px[1] * k), { formato: gl.RGBA16F }),
        pesos: null, proxima: 0
      };
      guardadas.set(chave, g);
    }
    const cada = o.pesos.flat(), mudou = !g.pesos || o.mancha || cada.some((p, i) => Math.abs(p - g.pesos[i]) > .004);
    if (g.pesos && (!mudou || n < g.proxima)) return g.alvo.tex;
    g.proxima = n + (g.pesos ? o.guarda : 1 + guardadas.size % o.guarda); g.pesos = cada; // cada uma no seu quadro, para nao pesar tudo junto
    const v = vista;
    vista = { mundo: img.ret }; gl.bindFramebuffer(gl.FRAMEBUFFER, g.alvo.fb);
    gl.viewport(0, 0, g.alvo.w, g.alvo.h); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
    pinta(o.mancha ? P.mancha : P.camada, img, { pesos: o.pesos, quadro: o.quadro, mancha: o.mancha, tinta: o.tinta, sombra: o.sombra });
    vista = v; onde(); gl.enable(gl.BLEND);
    return g.alvo.tex;
  }

  // so em volta de um vao [x, y, larg, alt] que a imagem deixa vazio, em quatro tiras: nao paga pelo que nao aparece
  function emVolta(vao) {
    // em pixels desta janela, sem passar das beiradas dela
    const [x, y, w, h] = janela, [mx, my, ml, ma] = vista.mundo, em = (q, de, tam, max) => Math.max(0, Math.min(max, Math.round((q - de) / tam * max)));
    const e = em(vao[0], mx, ml, w), d = em(vao[0] + vao[2], mx, ml, w), c = em(vao[1], my, ma, h), b = em(vao[1] + vao[3], my, ma, h);
    for (const [x0, y0, x1, y1] of [[0, 0, w, c], [0, b, w, h], [0, c, e, b], [d, c, w, b]]) {
      gl.scissor(x + x0, y + h - y1, x1 - x0, y1 - y0); desenhaQuadrado(gl);
    }
    gl.scissor(...janela);
  }

  const api = {
    semPressa: false,
    carrega(nomes) {
      return Promise.all([nomes].flat().map(n => {
        if (!pedidos.has(n)) pedidos.set(n, carregaUma(n).catch(e => { pedidos.delete(n); throw e; }));
        return pedidos.get(n);
      }));
    },
    tem: nomes => [nomes].flat().every(n => imagens.has(n)), imagem: n => imagens.get(n),
    solta(prefixo) {
      for (const [n, i] of imagens) if (n.startsWith(prefixo)) { gl.deleteTexture(i.tex); imagens.delete(n); pedidos.delete(n); }
      for (const [c, g] of guardadas) if (c.startsWith(prefixo)) { g.alvo.some(); guardadas.delete(c); }
    },
    memoria: () => [...imagens.values()].reduce((s, i) => s + i.bytes, 0) / 1048576,
    // comeca uma vista: daqui em diante tudo cai neste pedaco da tela. contrai: [x, y, dx, dy, cor], o fundo se
    // mexendo e corando em volta de um ponto
    comeca(alvo, v, camera = [0, 0], contrai = PARADO) {
      vista = v; cam = camera; aperta = contrai; fundo = null; n++; const k = alvo.w / 1280, [x, y, w, h] = v.tela.map(n => Math.round(n * k));
      janela = [x, alvo.h - y - h, w, h];
      onde = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.fb); gl.viewport(...janela); gl.scissor(...janela); gl.enable(gl.SCISSOR_TEST);
      };
      onde(); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
    },
    fundo(nome, pesos) {
      const img = imagens.get(nome);
      if (!img) return;
      fundo = img;
      const pr = img.recorte ? P.furado : P.fundo;
      if (!img.recorte) gl.disable(gl.BLEND);
      gl.useProgram(pr.p); quad(pr, img, { pesos }); desenhaQuadrado(gl); gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
    },
    // area: so um pedaco do recorte. nivel: 0 a 0,13, ate onde o sangue subiu. tinta: palidez
    recorte(nome, pesos, { opaco = 1, nivel = -1, beira = 16, area, tinta } = {}) {
      const img = imagens.get(nome);
      if (!img || opaco <= 0) return;
      gl.useProgram(P.recorte.p); quad(P.recorte, img, { pesos, opaco, tinta });
      poe(gl, P.recorte, { uNivel: nivel, uBeira: beira, uArea: area ?? img.ret });
      desenhaQuadrado(gl);
    },
    // o: { pesos, quadro, anda:[x,y], pivo, escala, m (matriz 2x2), opaco, sombra (forca), tinta, raio (a camera da cena:
    // some atras do que estiver mais perto; solto: nao some), recinto: [x, y, para os lados, para cima, para baixo], a elipse de onde
    // ela nao sai, z (quanto a pessoa esta mais perto do que na imagem dela), afunda (altura do sangue), soSombra, mancha: [onde,
    // largura], guarda: refaz a soma so a cada tantos quadros, vao: com guarda, o pedaco do meio que a imagem deixa vazio }
    camada(nome, o) {
      const img = imagens.get(nome);
      if (!img || o.opaco <= 0) return;
      if (o.guarda) { const t = guardada(img, o); gl.useProgram(P.pronta.p); quad(P.pronta, img, o); liga(gl, 0, t); if (o.vao) emVolta(o.vao); else desenhaQuadrado(gl); }
      else pinta(o.mancha ? P.mancha : o.raio || o.z !== undefined ? P.atras : P.camada, img, o);
    },
    // cantos: quatro [x, y, z] na ordem de cima-esquerda, cima-direita, baixo-esquerda, baixo-direita
    telinha(tex, cantos, forca = 1) {
      gl.useProgram(P.telinha.p); liga(gl, 0, tex); gl.blendFunc(gl.ONE, gl.ONE);
      poe(gl, P.telinha, { uT: 0, uMundo: vista.mundo, uForca: forca });
      gl.uniform3fv(P.telinha.u.uC.onde, cantos.flat()); desenhaQuadrado(gl);
      gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
    },
    // tex, cantos como em telinha. uv: que pedaco da folha. cor: a tinta, ou o brilho da pagina
    decalque(tex, cantos, { uv = [0, 0, 1, 1], cor = [.014, .009, .022], opaco = 1, pagina = false } = {}) {
      gl.useProgram(P.decalque.p); liga(gl, 0, tex);
      poe(gl, P.decalque, { uT: 0, uMundo: vista.mundo, uUv: uv, uCor: cor, uOpaco: opaco, uPagina: pagina ? 1 : 0 });
      gl.uniform3fv(P.decalque.u.uC.onde, cantos.flat()); desenhaQuadrado(gl);
    },
    aro(x, y, rx, ry, { cor, ate = 1, opaco = 1, grosso = 9 }) {
      if (opaco <= 0) return;
      const f = 3;
      gl.useProgram(P.aro.p);
      poe(gl, P.aro, {
        uMundo: vista.mundo,
        uRet: [x - rx - grosso * f, y - ry - grosso * f, 2 * (rx + grosso * f), 2 * (ry + grosso * f)],
        uPivo: [0, 0], uAnda: [0, 0], uM: IGUAL, uFolha: [0, 0, 1, 1], uAro: [x, y, rx, ry], uCor: cor,
        uAte: ate, uOpaco: opaco, uGrosso: grosso
      });
      desenhaQuadrado(gl);
    },
    // desenha com um programa de fora, na vista de agora. nomes: as imagens que ele le, na ordem das unidades 0, 1, 2...
    com(pr, nomes, ret, valores) {
      gl.useProgram(pr.p); nomes.forEach((n, i) => liga(gl, i, imagens.get(n).tex, gl.TEXTURE_2D_ARRAY));
      poe(gl, pr, {
        uMundo: vista.mundo, uRet: ret, uPivo: [0, 0], uAnda: [0, 0], uM: IGUAL, uFolha: [0, 0, 1, 1],
        uCam: cam, uAperta: aperta.slice(0, 4), uCora: aperta[4], ...valores
      });
      desenhaQuadrado(gl);
    },
    // cobre a vista com uma cor so
    tapa(r, g, b) { gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    termina() { gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); },
  };
  return api;
}
