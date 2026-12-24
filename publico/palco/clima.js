// O que enche o ar dentro da van: a fumaca, a labareda vista de longe, o clarao do tiro, o jato do extintor, o vento e a luz do poste
// que atravessa. Tudo por conta, sem imagem nenhuma. Chame com a janela do compositor aberta: mundo e o da vista.
import { programa, poe, desenhaQuadrado } from './gl.js';

const RUIDO = `float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float v2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`;
const TELA = 'in vec2 aP; uniform vec4 uMundo; out vec2 vP; void main(){ vP=uMundo.xy+aP*uMundo.zw; gl_Position=vec4((aP*2.-1.)*vec2(1.,-1.),0.,1.); }';
const GIRA = 'in vec2 aP; uniform vec4 uMundo, uRet; uniform vec2 uDir; out vec2 vP; void main(){ vP=aP; vec2 q=vec2(aP.x*uRet.z,(aP.y-.5)*uRet.w), p=uRet.xy+vec2(uDir.x*q.x-uDir.y*q.y,uDir.y*q.x+uDir.x*q.y); gl_Position=vec4(((p-uMundo.xy)/uMundo.zw*2.-1.)*vec2(1.,-1.),0.,1.); }';
const PECA = 'in vec2 aP; uniform vec4 uMundo, uRet; out vec2 vP; void main(){ vP=aP; vec2 p=uRet.xy+aP*uRet.zw; gl_Position=vec4(((p-uMundo.xy)/uMundo.zw*2.-1.)*vec2(1.,-1.),0.,1.); }';
// A fumaca sobe e se junta embaixo do teto: com pouca, so o alto da tela embaca; com muita, sobra quase nada
const FUMACA = `in vec2 vP; uniform vec4 uArea; uniform vec3 uLuz, uFoco, uCorta; uniform vec2 uOnde; uniform float uCanto, uSome; uniform float uQuanto, uT; out vec4 o; ${RUIDO}
void main() {
  vec2 q=(vP-uArea.xy)/uArea.zw, g=abs(vP-uArea.xy-uArea.zw*.5)-uArea.zw*.5+uCanto;
  // a forma do lugar: cantos redondos em cima, e um corte reto onde a parede e inclinada
  float fora=length(max(g,0.))+min(max(g.x,g.y),0.)-uCanto, dentro=smoothstep(1.5,-uSome,max(fora,dot(vec3(vP,1.),uCorta)));
  if(dentro<=0.) discard;
  vec2 p=vec2(vP.x*.0042,vP.y*.0062);
  float a=v2(p*1.+vec2(uT*.13,uT*.21)), b=v2(p*2.3+vec2(-uT*.22,uT*.36)+a*1.4), c=v2(p*5.1+vec2(uT*.31,uT*.62)+b*1.7);
  float n=a*.45+b*.35+c*.20;
  float teto=1.15-q.y*mix(2.1,.70,uQuanto), k=uQuanto*clamp(teto+(n-.5)*1.5,0.,1.35);
  float al=min(1.-exp(-k*2.3),.95)*dentro;
  if(al<.004) discard;
  vec2 d=(vP-uOnde)/320.;
  o=vec4((uLuz*(.55+.8*n)+uFoco*exp(-dot(d,d))*(.4+n))*al,1.-al);
}`;
// uma moita de fogo: base larga, linguas que sobem, se rasgam e se soltam. Soma na luz, e o miolo tapa o que esta atras
const LABAREDA = `in vec2 vP; uniform float uT, uForca, uFase; out vec4 o; ${RUIDO}
void main() {
  vec2 q=vec2(vP.x*2.-1.,1.-vP.y); float t=uT*1.7+uFase*7.;
  float a=v2(vec2(q.x*1.9+uFase*5.,q.y*2.0-t*1.5)), b=v2(vec2(q.x*4.3-uFase*3.,q.y*3.7-t*2.7)), c=v2(vec2(q.x*9.+uFase,q.y*7.5-t*4.4));
  float n=a*.50+b*.32+c*.18, x=q.x+(a-.5)*1.1*q.y+(b-.5)*.35*q.y;
  float l=abs(x)/(.92-.45*q.y), perfil=1.-l*l*.95;
  float h=perfil*(.62+.55*uForca)-q.y*(1.28-.12*uForca)+(n-.5)*1.5*(.18+q.y);
  h*=smoothstep(0.,.09,q.y-.13*q.x*q.x)*step(0.,perfil+.2)*smoothstep(1.,.80,q.y)*smoothstep(1.,.88,abs(q.x));
  float f=smoothstep(.02,.20,h); if(f<=.003) discard;
  vec3 k=mix(vec3(.85,.050,.008),vec3(1.9,.42,.045),smoothstep(.06,.34,h)); k=mix(k,vec3(2.7,1.25,.24),smoothstep(.30,.66,h)); k=mix(k,vec3(3.1,2.2,.85),smoothstep(.62,1.05,h));
  float v=min(1.,uForca*3.); o=vec4(k*f*v,1.-f*mix(.35,.85,smoothstep(.1,.5,h))*v);
}`;
// um clarao redondo que soma na luz. uPontas: 0 e so a nuvem; mais que zero, sai fogo em pontas, como na boca do cano
const CLARAO = `in vec2 vP; uniform vec3 uCor; uniform float uPontas, uVira; out vec4 o; void main(){
  vec2 q=vP*2.-1.; float r=length(q), a=max(1.-r,0.); if(a<=0.) discard; a*=a;
  if(uPontas>0.) { float g=atan(q.y,q.x)-uVira, p=pow(abs(cos(g*uPontas*.5)),14.)*(.55+.45*cos(g)); a=a*.5+3.*max(1.-r/(.16+.84*p),0.)*step(.0,.16+.84*p-r); }
  o=vec4(uCor*a,1.); }`;
// o po do extintor: sai estreito do bico e abre, rolando. Tapa o que esta atras
const JATO = `in vec2 vP; uniform vec3 uCor; uniform float uT; out vec4 o; ${RUIDO} void main(){
  float x=vP.x, l=mix(.10,1.,pow(x,.75)), y=(vP.y*2.-1.)/l;
  float n=v2(vec2(x*5.-uT*7.,vP.y*5.+uT*.7))*.55+v2(vec2(x*11.-uT*11.,vP.y*11.))*.45;
  float a=(1.-smoothstep(.35,1.,abs(y)+(n-.5)*.9))*smoothstep(0.,.03,x)*(1.-smoothstep(.55,1.,x+(n-.5)*.35))*(.95-.35*x);
  if(a<.004) discard; o=vec4(uCor*(.62+.5*n-.18*y)*a,1.-a); }`;
// riscos finos de ar correndo para um lado
const VENTO = `in vec2 vP; uniform float uT, uForca; out vec4 o; ${RUIDO} void main(){
  float y=vP.y*46., i=floor(y), h=h21(vec2(i,3.)), x=vP.x*(3.2+h*2.6)+uT*(6.4+h*4.6), c=floor(x), f=fract(x);
  float a=step(.86,h21(vec2(i,c)))*smoothstep(0.,.35,f)*smoothstep(1.,.75,f)*smoothstep(.5,.12,abs(fract(y)-.5))*smoothstep(1.,.35,vP.x)*uForca;
  if(a<.004) discard; o=vec4(vec3(.17,.15,.24)*a,1.-a*.15); }`;
// multiplica o que ja esta desenhado: a luz de um poste passando de um lado ao outro da van
const FAIXA = `in vec2 vP; uniform vec3 uCor; uniform vec2 uOnde; out vec4 o; void main(){ float x=(vP.x-uOnde.x+(vP.y-360.)*.35)/uOnde.y, a=exp(-x*x); if(a<.01) discard; o=vec4(uCor*a,1.); }`;

export function criaClima(gl) {
  const P = { fumaca: programa(gl, TELA, FUMACA), labareda: programa(gl, PECA, LABAREDA), clarao: programa(gl, PECA, CLARAO),
    jato: programa(gl, GIRA, JATO), vento: programa(gl, PECA, VENTO), faixa: programa(gl, TELA, FAIXA) };
  const abre = p => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.useProgram(p.p); };
  return {
    // Com a janela do compositor ja aberta, por ultimo. mundo: o da vista. s: segundos. luz: a cor da fumaca. area: onde ela pode aparecer.
    // canto: o raio dos cantos. corta: [a, b, c], so onde a x + b y + c < 0. foco e onde: um clarao dentro dela, como o fogo.
    // some: em quantos pixels ela se desfaz na beira da area
    fumaca(quanto, s, { mundo = [0, 0, 1280, 720], area = [mundo[0] - 30, mundo[1] - 30, mundo[2] + 60, mundo[3] + 60], canto = 0, corta = [0, 0, -999], luz = [.10, .075, .125], foco = [0, 0, 0], onde = [0, 0], some = 7 } = {}) {
      if (!(quanto > .01)) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.useProgram(P.fumaca.p);
      poe(gl, P.fumaca, { uMundo: mundo, uArea: area, uQuanto: Math.min(1, quanto), uT: s % 900, uLuz: luz, uFoco: foco, uOnde: onde, uCanto: canto, uCorta: corta, uSome: some });
      desenhaQuadrado(gl);
    },
    // ret: [x, y, largura, altura] em pixels da cena, com a base embaixo. forca: 0 a 1. fase: um numero para cada uma dancar no seu ritmo
    labareda(ret, forca, s, fase = 0, mundo = [0, 0, 1280, 720]) {
      if (forca <= .02) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.useProgram(P.labareda.p);
      poe(gl, P.labareda, { uMundo: mundo, uRet: ret, uForca: forca, uT: s % 900, uFase: fase });
      desenhaQuadrado(gl);
    },
    // soma luz em volta de (x, y). pontas: quantas linguas de fogo, saindo para o lado de vira
    clarao(x, y, raio, cor, { mundo = [0, 0, 1280, 720], pontas = 0, vira = 0 } = {}) {
      abre(P.clarao); poe(gl, P.clarao, { uMundo: mundo, uRet: [x - raio, y - raio, 2 * raio, 2 * raio], uCor: cor, uPontas: pontas, uVira: vira }); desenhaQuadrado(gl);
    },
    // de [x, y] para o lado do angulo, com o comprimento e a largura no fim
    jato([x, y], angulo, comp, larg, cor, s, mundo = [0, 0, 1280, 720]) {
      abre(P.jato); poe(gl, P.jato, { uMundo: mundo, uRet: [x, y, comp, larg], uDir: [Math.cos(angulo), Math.sin(angulo)], uCor: cor, uT: s % 900 }); desenhaQuadrado(gl);
    },
    vento(ret, forca, s, mundo = [0, 0, 1280, 720]) {
      if (forca <= .02) return;
      abre(P.vento); poe(gl, P.vento, { uMundo: mundo, uRet: ret, uForca: forca, uT: s % 900 }); desenhaQuadrado(gl);
    },
    // cor: quanto a mais, por cor. x: o meio da faixa; larg: a meia largura
    faixa(x, larg, cor, mundo = [0, 0, 1280, 720]) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ONE); gl.useProgram(P.faixa.p);
      poe(gl, P.faixa, { uMundo: mundo, uOnde: [x, larg], uCor: cor }); desenhaQuadrado(gl); gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
    },
  };
}
// o tremular da luz do fogo: 0,6 a 1,2, sem se repetir
export const tremula = (s, fase = 0) => .9 + .16 * Math.sin(s * 11.3 + fase) + .09 * Math.sin(s * 23.7 + fase * 2.1) + .05 * Math.sin(s * 41 + fase * 3.7);
