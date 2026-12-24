// A barriga que se corta, se abre e se costura. Duas imagens calculadas antes, a inteira e a aberta, e aqui a borda da aberta
// anda para onde a pele estiver agora: risco do bisturi, fenda ou ferida aberta sao a mesma conta, com mais ou menos abertura.
// A bala que passa por baixo da pele vira um relevo, iluminado pelas mesmas luzes da cena.
import { programa } from './gl.js';
import { VERT } from './compositor.js';
import { CAMERA_FERIDA as CAM, LAMINA } from '../../regras/numeros.js';
import { feridaParaTela } from '../../regras/bala.js';

const N = 64, PONTA = 1.03;                         // em quantos pedacos a borda e guardada, e ate onde ela vai, em raios
const JANELA = [330, 370, 640, 320];                // o pedaco da tela onde a pele muda: o mesmo recorte de cirurgia/aberta
const COMPRIDO = 56, LARGO = 43, ACHATA = 1.45;     // o caroco, em pixels do meio ate o pe, e quanto a barriga inclinada o achata
export const IMAGENS_DA_PELE = ['cirurgia/fundo', 'cirurgia/aberta', 'cirurgia/cheia', 'cirurgia/tiro'];

const PELE = `in vec2 vP; out vec4 o;
uniform sampler2DArray uT, uA, uC, uB;              // a barriga inteira, a aberta, a aberta cheia de sangue, e o buraco do tiro
uniform vec4 uOnde, uFuro, uAperta, uAnel; uniform vec3 uCaroco, uBrilho, uPoca[2], uPeso[5], uBorda[${N + 1}]; uniform vec2 uCam, uEixo, uPontas;
uniform mat3 uH, uG; uniform float uNivel, uEnche, uErro, uTiro, uTempo, uCora; uniform vec3 uFaixa;
const vec2 TELA=vec2(1280.,720.), MEIO=vec2(${CAM.centro.map(v => v.toFixed(3))}), RAIO=vec2(${CAM.raio.map(v => v.toFixed(3))}); const float U=${PONTA.toFixed(3)}, FAIXA=${(LAMINA.risca[1] * 72).toFixed(2)};
const vec3 OLHO=vec3(${CAM.olho.map(v => v.toFixed(3))});
const vec3 LUZ[5]=vec3[5](vec3(.40,3.45,.55),vec3(-1.02,1.62,-2.62),vec3(1.02,1.62,-2.62),vec3(-2.35,2.9,3.4),vec3(2.05,1.52,-.30));
const vec3 COR[5]=vec3[5](vec3(1.38,1.10,.80),vec3(.48,.06,.03),vec3(.06,.20,.58),vec3(.16,.13,.30),vec3(.01,.06,.03));
const float ACHATA=${ACHATA.toFixed(2)};
float R[5]; vec3 brilho=vec3(0.);

vec3 le(vec3 c){ return c*c*4.; }
vec3 soma(sampler2DArray t,vec2 uv){ vec3 c=vec3(0.); for(int i=0;i<5;i++) c+=uPeso[i]*R[i]*le(texture(t,vec3(uv,float(i))).rgb); return c; }
vec2 leva(mat3 m,vec2 p){ vec3 q=m*vec3(p,1.); return q.xy/q.z; }
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
// pixels por raio: para os lados, e para o fundo ou para perto
float poRaio(float w){ return w<0.?63.:82.; }
// a distancia, em pixels, ate a borda de uma elipse de eixos e. q: a posicao em eixos. negativo e dentro
float ate(vec2 q,vec2 e){ float r=length(q); return (r-1.)*r/max(length(q/(e*vec2(165.,poRaio(q.y)))),1e-5); }
// quanto a pele esta aberta, por onde passa a linha e a tinta da caneta, na altura u
vec3 bordaEm(float u){ float i=acos(clamp(-u/U,-1.,1.))/3.14159265*${N}.; int k=min(int(i),${N - 1}); return mix(uBorda[k],uBorda[k+1],i-float(k)); }
// onde, na imagem aberta, esta a beira que fica a esta distancia da borda. Nas pontas ela fica em pe: numa fenda fina, usa a do meio
vec2 naBeira(float u,float lado,float d) {
  float x=u*.78, s=sqrt(max(0.,1.-x*x/(U*U)));
  return (leva(uG,vec2(x,lado*s))+normalize(vec2(x/(U*U*165.),lado*s/poRaio(lado)))*d-uOnde.xy)/uOnde.zw;
}
vec3 inteira(vec2 p) {
  vec3 c=soma(uT,p/TELA); if(uTiro<=0.) return c;
  vec2 q=p-uFuro.xy, b=min(q,uFuro.zw-q); float a=uTiro*smoothstep(0.,16.,min(b.x,b.y)); return a>0.?mix(c,soma(uB,q/uFuro.zw),a):c;
}

// ---------- o caroco: x e y do meio, altura de 0 a 1; uEixo: para onde a bala aponta ----------
vec2 noCaroco(vec2 q){ vec2 d=(q-uCaroco.xy)*vec2(1.,ACHATA); return vec2(dot(d,uEixo)/${COMPRIDO}.,dot(d,vec2(-uEixo.y,uEixo.x))/${LARGO}.); }
float alto(vec2 q){ vec2 k=noCaroco(q); float t=max(0.,1.-dot(k,k)); return uCaroco.z*t*t*(1.6-.6*t); }
vec2 levanta(vec2 p,vec3 P,vec3 V,vec3 n) {
  vec2 q=p; for(int i=0;i<5;i++) q=p+vec2(0.,15.*alto(q));
  float h=alto(q), e=1.5; vec2 g=vec2(alto(q+vec2(e,0.))-alto(q-vec2(e,0.)),alto(q+vec2(0.,e))-alto(q-vec2(0.,e)))/(2.*e);
  // em metros da cena: 290 pixels por unidade de lado, 195 ao longo da barriga, que se ve inclinada
  vec3 m=normalize(vec3(n.x/n.y-g.x*290.*.110,1.,n.z/n.y-g.y*195.*.050));
  // o pe do caroco escurece em volta, e mais do lado de la da lampada
  vec2 k=noCaroco(q); float pe=length(k)-1., tras; pe=exp(-pe*pe*22.)*uCaroco.z; tras=max(0.,alto(q-vec2(13.,9.))-h);
  for(int i=0;i<5;i++) {
    vec3 L=LUZ[i]-P; L=normalize(L); float antes=max((dot(n,L)+.22)/1.22,.10), agora=max((dot(m,L)+.22)/1.22,.02);
    // a luz rasante da policia faz sombra comprida
    float s=0.; vec2 l=vec2(L.x*290.,L.z*195.)/max(L.y,.12)*.022;
    for(int j=1;j<=3;j++) { float f=float(j); s=max(s,(alto(q+l*f)-h)*.110-.022*f); }
    // sem limite, a luz da policia, que vem rente, pintaria o caroco inteiro de vermelho
    R[i]=clamp(agora/antes*(1.-.72*smoothstep(0.,.030,s)),.76,1.40)*(1.-.15*pe)*(1.-.24*tras);
    vec3 H=normalize(L+V); brilho+=uPeso[i]*COR[i]*max(0.,pow(max(dot(m,H),0.),38.)-pow(max(dot(n,H),0.),38.)*.6)*.24*min(1.,h*3.);
  }
  return q;
}

void main() {
  vec2 p=vP+uCam*(texture(uT,vec3(vP/TELA,5.)).r*1.4444-.9);
  if(uAperta.z!=0.||uAperta.w!=0.){ vec2 d=p-uAperta.xy; p-=uAperta.zw*exp(-dot(d,d)/3364.); }
  for(int i=0;i<5;i++) R[i]=1.;
  vec2 uw=leva(uH,p); bool mexe=false; float h=0.;
  if(uCaroco.z>.01&&distance(p,uCaroco.xy)<112.) {
    // onde este ponto da pele esta na cena: a barriga e quase um elipsoide
    vec3 P=vec3(MEIO.x+uw.x*RAIO.x,0.,OLHO.z+(MEIO.y+uw.y*RAIO.y-OLHO.z)*.89), k=vec3(P.x/1.12,0.,(P.z-.95)/1.45);
    P.y=.02+.58*sqrt(max(.06,1.-dot(k,k)));
    p=levanta(p,P,normalize(OLHO-P),normalize(vec3(P.x/1.254,(P.y-.02)/.336,(P.z-.95)/2.10)));
    uw=leva(uH,p); mexe=true; h=alto(p);
  }
  // ---------- a que distancia da borda de agora, em pixels: negativo e dentro ----------
  vec3 b=bordaEm(uw.x); float a=b.x, y=uw.y-b.y*(1.-a), lado=sign(y+1e-6), S=sqrt(max(0.,1.-uw.x*uw.x/(U*U))), linha=(uw.y-b.y)*72., d=99., passa=0.;
  // uPontas: ate onde vai a abertura. Aberta, e uma elipse; numa fenda fina, a distancia ate o fio da linha ou ate a ponta dele
  if(uPontas.y>uPontas.x) {
    float K=poRaio(y); passa=max(uPontas.x-uw.x,uw.x-uPontas.y)*165.;
    d=passa>0.?length(vec2(passa,y*K)):abs(y)*K-a*S*K;
    if(a>.25) d=mix(d,max(ate(vec2(uw.x/U,y/a),vec2(U,a)),passa),smoothstep(.25,.75,a));
  }
  bool caneta=b.z>.02&&abs(linha)<7.&&d>-1., faixa=uFaixa.x>.01&&b.z>.02&&abs(linha)<FAIXA+4.&&d>-1.;
  // ---------- sangue por cima da pele, quando nao ha onde ele se juntar: em volta do que ja foi cortado ----------
  float poca=0.;
  for(int i=0;i<2;i++) if(uPoca[i].z>.02) {
    // escorre mais para baixo do que para cima, em lobos largos
    vec2 q=vec2(uw.x-.5*(uPoca[i].x+uPoca[i].y),linha/90.); float l=length(vec2(max(max(uPoca[i].x-uw.x,uw.x-uPoca[i].y),0.)*165.,linha*(linha<0.?1.5:1.05))), v=atan(q.y,q.x);
    if(l<150.) poca=max(poca,uPoca[i].z*96.-l+(3.+15.*uPoca[i].z)*(.5*sin(v*3.+1.)+.3*sin(v*5.+2.3)+.25*sin(v*9.+.7))+3.*(vn(uw*vec2(9.,5.))-.5));
  }
  if(d>36.&&!mexe&&!caneta&&!faixa&&poca<=0.) discard;

  vec3 c=vec3(0.);
  // ---------- dentro ----------
  if(d<-1.) {
    for(int i=0;i<5;i++) R[i]=1.;
    vec2 uv=(p-uOnde.xy)/uOnde.zw; c=soma(uA,uv);
    if(uNivel>0.) {
      float e=texture(uA,vec3(uv,5.)).b*.30, s=texture(uC,vec3(uv,5.)).b*.30, cobre=smoothstep(-.004,.004,s-(.13-uNivel)-e);
      if(cobre>0.) c=mix(c,soma(uC,uv),cobre);
    }
    // com pouca abertura, a luz nao chega la dentro
    c*=mix(mix(.30,.75,smoothstep(0.,24.,-d)),1.,a*a);
    // ---------- a mancha de luz no fundo: e dentro dela que da para pegar. uAnel.w: 0 a espera, 1 a bala esta ali ----------
    float luz=uAnel.w<0.?0.:smoothstep(.55,1.,a);
    if(luz>0.) {
      vec2 k=(uw-uAnel.xy)/uAnel.z; float t=ate(k,uAnel.zz), on=uAnel.w, volta=fract(atan(k.x,-k.y)/6.2831853+1.), cheio=uEnche>0.?smoothstep(uEnche+.012,uEnche-.012,volta):0., resta=volta<uEnche?0.:min(volta-uEnche,1.-volta);
      vec3 cor=mix(vec3(1.30,1.00,.62),vec3(1.7,.22,.01),uErro);
      // coberta de sangue, quase nao se ve: nao adianta clicar
      luz*=1.-.80*smoothstep(.095,.13,uNivel);
      float disco=smoothstep(1.,-15.,t)*luz, aro=smoothstep(5.8,2.8,abs(t+1.5))*luz, halo=exp(-t*t/190.)*luz*(uEnche>0.?mix(1.15,.18,smoothstep(0.,.08,resta)):1.);
      c*=mix(1.,mix(.66,.42,on),luz*(1.-smoothstep(1.,-15.,t)));
      c+=(c*mix(1.15,2.5,on)+mix(.018,.075,on))*cor*disco*(1.-.7*uErro);
      c+=cor*halo*mix(.05,.30,on);
      c=mix(c,cor*mix(.46,1.35,max(on,uErro))*(uEnche>0.?mix(.20,1.75,cheio):1.),aro*mix(.72,.96,max(on,uErro)));
      vec2 q=(uw-uBrilho.xy)*vec2(165.,72.); c+=vec3(1.35,.86,.34)*uBrilho.z*.55*exp(-dot(q,q)/1700.)*luz;
    }
  }
  // ---------- a pele ----------
  if(d>-7.) {
    vec3 pele=vec3(0.);
    if(d>8.) pele=inteira(p);
    if(d<36.) {
      vec2 aqui=(p-uOnde.xy)/uOnde.zw; float larga=smoothstep(.45,.97,a), outra=passa>0.?.5*smoothstep(12.,0.,abs(linha)):0.;
      vec3 beira=soma(uA,larga<1.?mix(naBeira(uw.x,lado,d),aqui,larga):aqui);
      if(outra>0.) beira=mix(beira,soma(uA,mix(naBeira(uw.x,-lado,d),aqui,larga)),outra);          // depois da ponta, as duas beiras se encontram
      pele=mix(beira,pele,smoothstep(8.,mix(36.,14.,smoothstep(0.,.12,h)),d));
    }
    // esticada, a pele fica mais clara em cima e mais vermelha no pe do caroco
    if(mexe) pele=pele*mix(vec3(1.),vec3(1.22,1.18,1.14),smoothstep(.25,1.,h))*mix(vec3(1.),vec3(1.,.93,.91),smoothstep(0.,.18,h)*smoothstep(.55,.2,h))+brilho;
    if(faixa) { // ate onde a lamina pode ir: mais clara por dentro, com um fio na beira, que fica vermelho quando ela esta para sair
      float t=FAIXA-abs(linha), dentro=smoothstep(-1.,3.,t), fio=smoothstep(2.4,.4,abs(t-1.));
      pele*=mix(vec3(1.),mix(vec3(1.32,1.27,1.20),vec3(1.42,1.02,.92),uFaixa.y),dentro*b.z*uFaixa.x*.7);
      pele+=mix(vec3(.62,.52,.40),vec3(1.3,.10,.03),uFaixa.y)*fio*b.z*uFaixa.x*uFaixa.z*.5;
    }
    if(caneta) {
      // tracos de caneta de cirurgiao, com a mao que falha um pouco
      float x=uw.x*165., t=abs(fract(x/27.)-.5)*27.-8.6, v=length(vec2(max(t,0.),linha+.8*sin(x*.21)));
      pele*=mix(vec3(1.),vec3(.10,.07,.30),smoothstep(3.6,2.3,v)*b.z*(.84+.16*vn(p*.35)));
    }
    c=d<-1.?mix(c,pele,smoothstep(-7.,-1.,d)):pele;
  }
  // ---------- a poca: escura, grossa na beira, com reflexo ----------
  if(poca>0.) {
    float t=smoothstep(0.,3.,poca), beira=smoothstep(13.,0.,poca); vec2 g=normalize(vec2(uw.x*.5,linha*.02)+.4*vec2(vn(p*.035)-.5,vn(p*.035+9.)-.5)+1e-3);
    vec3 n=normalize(vec3(g.x*beira*.9,1.,g.y*beira*.9)+.12*vec3(vn(p*.030+uTempo*.2)-.5,0.,vn(p*.030+7.)-.5)), V=vec3(0.,.70,.71), r=vec3(0.);
    for(int i=0;i<4;i++){ vec3 L=normalize(LUZ[i]-vec3(0.,.6,1.04)); r+=uPeso[i]*COR[i]*pow(max(dot(n,normalize(L+V)),0.),60.); }
    c=mix(c,c*vec3(.17,.018,.030)+vec3(.050,.0016,.0030)*(.5+.5*smoothstep(0.,30.,poca))+r*.34,t*.97);
  }
  if(uCora>0.){ vec2 k=vP-uAperta.xy; c*=mix(vec3(1.),vec3(1.32,.56,.58),uCora*exp(-dot(k,k)/2304.)); }
  o=vec4(c,0.);
}`;

// um traco curto por cima da pele: o risco do bisturi, a bolinha de caneta e a linha da costura, roliça e com sombra
const TRACO = `in vec2 vP; out vec4 o; uniform vec4 uSeg; uniform vec3 uLuz; uniform float uTipo, uGrosso, uForca;
float dseg(vec2 p,vec4 s,out float h){ vec2 a=p-s.xy, b=s.zw-s.xy; h=clamp(dot(a,b)/max(dot(b,b),1e-3),0.,1.); return length(a-b*h); }
void main() {
  float h; float d=dseg(vP,uSeg,h);
  if(uTipo<.5) {                                     // risco: fino nas pontas, com a pele vermelha em volta
    float g=uGrosso*(.35+.65*sin(3.1416*clamp(h*.92+.06,0.,1.)))*(1.+.35*sin(h*37.)), a=smoothstep(g+.9,g-.6,d), v=exp(-d*d/70.)*.42;
    o=vec4(uLuz*vec3(.15,.006,.010)*a*uForca,1.-(a*.92+v*(1.-a))*uForca); o.rgb+=uLuz*vec3(.20,.018,.022)*v*(1.-a)*uForca; return;
  }
  if(uTipo<1.5){ float a=smoothstep(uGrosso+.8,uGrosso-.8,d)*uForca; o=vec4(uLuz*vec3(.045,.030,.12)*a,1.-a*.90); return; }
  float a=smoothstep(uGrosso+.7,uGrosso-.7,d)*uForca, h2; float s=smoothstep(uGrosso+3.4,uGrosso-1.,dseg(vP-vec2(1.6,3.2),uSeg,h2))*.55*uForca;
  vec2 e=normalize(uSeg.zw-uSeg.xy+1e-3), c=vP-uSeg.xy; float lado=(c.x*e.y-c.y*e.x)/uGrosso, alto=sqrt(max(0.,1.-lado*lado));
  vec3 cor=vec3(.050,.085,.20)*(.35+.85*alto)+vec3(.55,.60,.70)*pow(max(0.,alto*.8+lado*.6*sign(e.x)),14.)*.55; cor*=.82+.18*sin(h*42.+lado*2.);
  o=vec4(uLuz*cor*a,(1.-a)*(1.-s*(1.-a)));
}`;

const inversa = m => { // 3 x 3, em colunas
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / det);
};
// da ferida (u, w) para a tela numa conta so, para o programa. Quatro pontos bastam para achar a matriz
const G = (() => {
  const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => feridaParaTela(p)), M = [];
  // a perspectiva esta na distancia z: x*z, y*z e z sao retas em u e w
  const col = f => { const [a, b, c, d] = pts.map(f); return [(b - a + c - d) / 4, (c - b + d - a) / 4, (a + b + c + d) / 4]; };
  const X = col(q => q[0] * q[2]), Y = col(q => q[1] * q[2]), Z = col(q => q[2]);
  for (let i = 0; i < 3; i++) M.push(X[i], Y[i], Z[i]);
  return M;
})(), H = inversa(G);
/** Onde fica o meio do caroco, na tela, para a bala embaixo da pele na direcao (u, w): inteiro do lado de fora da borda. */
export function ondeCaroco({ u, w, giro }) {
  const r = Math.hypot(u, w) || 1e-6, [bx, by] = feridaParaTela([u / r, w / r]), k = [u / r / 165, w / r / (w < 0 ? 63 : 82)], n = Math.hypot(...k),
    [x, y] = k.map(v => v / n), c = Math.cos(giro), s = Math.sin(giro), yy = y / ACHATA,
    longe = Math.hypot(COMPRIDO * (x * c + yy * s), LARGO * (yy * c - x * s)) - 3 + (r - 1) * 34;
  return [bx + x * longe, by + y * longe];
}
// onde ficam as amostras da borda, mais juntas nas pontas
const AMOSTRAS = Array.from({ length: N + 1 }, (_, k) => -Math.cos(Math.PI * k / N) * PONTA);

/** A altura de uma linha de pontos [[u, w]...], da esquerda para a direita, em u. */
function alturaEm(L, u) {
  if (u <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++) if (u <= L[i][0]) {
    const [a, b] = L[i - 1], [c, d] = L[i];
    return b + (d - b) * (u - a) / Math.max(1e-6, c - a);
  }
  return L[L.length - 1][1];
}

const macio = x => x * x * (3 - 2 * x);
/** Quanto cada ponto dado fecha a fenda na altura u: 1 sem ponto nenhum por perto, quase 0 em cima de um. */
export const entrePontos = (pontos, u) => pontos.reduce((k, q) => k * (1 - .95 * macio(q.feito) * Math.exp(-(((u - q.u) / .20) ** 2))), 1);

export function criaPele(palco) {
  const { gl, comp } = palco, pele = programa(gl, VERT, PELE), traco = programa(gl, VERT, TRACO), borda = new Float32Array((N + 1) * 3);
  // quanta luz chega na barriga, de cada lampada: para o que e pintado por cima
  const CHEGA = [[1.62, 1.28, .92], [.20, .03, .02], [.03, .09, .24], [.30, .25, .52], [.005, .02, .01]];
  const luz = p => [0, 1, 2].map(k => p.reduce((s, w, i) => s + w * CHEGA[i][k], 0));
  return {
    // vao(u): quanto a pele esta aberta ali, de 0 a 1. linha: por onde. caneta(u): quanto da tinta ainda se ve
    // pontas: de que u a que u. tiro: quanto se ve do buraco da bala. caroco: { x, y, alto, giro }, na tela. nivel: ate onde o sangue enche a ferida aberta
    // faixa: [quanto se ve a faixa em volta da linha, quao perto a lamina esta de sair dela]
    // anel, a mancha de luz: { u, w, r, aceso, erro, enche, bala: [u, w] }. pocas: o sangue na pele, ate duas: [de u, ate u, quanto]
    desenha({ pesos, linha, vao, pontas = [-PONTA, PONTA], caneta = () => 0, tiro = 0, caroco, anel, nivel = 0, pocas = [], faixa = [0, 0], s = 0 }) {
      const L = linha[0][0] <= linha[linha.length - 1][0] ? linha : [...linha].reverse(), furo = comp.imagem(IMAGENS_DA_PELE[3]).ret;
      AMOSTRAS.forEach((u, k) => borda.set([vao(u), alturaEm(L, u), caneta(u)], k * 3));
      const { x: cx = 0, y: cy = 0, alto = 0, giro = 0 } = caroco ?? {};
      if (tiro > 0) comp.recorte(IMAGENS_DA_PELE[3], pesos, { opaco: tiro });
      comp.com(pele, IMAGENS_DA_PELE, JANELA, {
        uT: 0, uA: 1, uC: 2, uB: 3, uOnde: comp.imagem(IMAGENS_DA_PELE[1]).ret, uFuro: furo, uTiro: tiro, uH: H, uG: G, uBorda: borda,
        uPeso: pesos.flatMap(p => [p, p, p]), uCaroco: [cx, cy, alto], uEixo: [Math.cos(giro), Math.sin(giro)], uPontas: pontas,
        uAnel: anel ? [anel.u, anel.w, anel.r, anel.aceso] : [0, 0, 1, -1], uErro: anel?.erro ?? 0, uEnche: anel?.enche ?? 0,
        uBrilho: anel?.bala ? [...anel.bala, anel.aceso] : [0, 0, 0], uNivel: nivel, uFaixa: [...faixa, .12 + .88 * Math.min(1, pesos[0])], uPoca: [...pocas, [0, 0, 0], [0, 0, 0]].slice(0, 2).flat(), uTempo: s
      });
    },
    // tipo: 'risco' 'caneta' 'fio'. de, ate: em pixels
    traco(tipo, de, ate, pesos, { grosso, forca = 1 }) {
      const m = grosso * 2 + 14, x = Math.min(de[0], ate[0]) - m, y = Math.min(de[1], ate[1]) - m;
      comp.com(traco, [], [x, y, Math.max(de[0], ate[0]) + m - x, Math.max(de[1], ate[1]) + m - y], {
        uSeg: [de[0], de[1], ate[0], ate[1]], uLuz: luz(pesos), uTipo: { risco: 0, caneta: 1, fio: 2 }[tipo], uGrosso: grosso, uForca: forca
      });
    },
    // a linha da costura: em cada ponto um X, uma perna e depois a outra
    costura(pontos, pesos) {
      for (const q of pontos) for (const [k, lado] of [[0, 1], [1, -1]]) {
        const f = Math.min(1, q.feito * 2 - k), [x, y] = feridaParaTela([q.u, q.w]), de = [x - 13 * lado, y - 19], para = [x + 13 * lado, y + 20];
        if (f > 0) this.traco('fio', de, [de[0] + (para[0] - de[0]) * f, de[1] + (para[1] - de[1]) * f], pesos, { grosso: 2.1 });
      }
    },
  };
}
