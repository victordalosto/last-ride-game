// A cidade passando do lado de fora, vista de lado: ceu, predios em duas distancias, rua e a luz da policia que vem de tras.
import { programa, poe, desenhaQuadrado } from './gl.js';
import { LUZ } from './luz.js';

const VERT = 'in vec2 aP; uniform vec4 uMundo; out vec2 vP; void main(){ vP=uMundo.xy+aP*uMundo.zw; gl_Position=vec4((aP*2.-1.)*vec2(1.,-1.),0.,1.); }';
const FRAG = `in vec2 vP; ${LUZ} uniform float uAnda, uV, uBeco, uSombra; uniform vec4 uGiro; out vec4 o;
const float PISO=604.;
// uma fila de predios: passo e o tamanho de cada um; devolve a cor e quanto cobre
vec4 predios(vec2 p,float anda,float passo,float base,float varia,vec3 cor,vec3 jan,float acesas,float macio) {
  float x=(p.x+anda)/passo,i=floor(x),f=fract(x)*passo;
  float s=h11(i+passo);
  float larg=passo*(.80+.20*h11(i*3.1+passo)), alto=base+varia*s;
  float topo=PISO-alto; float c=smoothstep(topo-macio,topo+macio,p.y)*smoothstep(-macio,macio,f)*smoothstep(-macio,macio,larg-f);
  vec2 q=vec2(f-8.,p.y-topo-16.)/vec2(21.,27.),g=fract(q);
  float j=step(0.,q.y)*step(0.,q.x)*step(f,larg-8.)*smoothstep(.0,.16,g.x)*smoothstep(.62,.46,g.x)*smoothstep(.0,.14,g.y)*smoothstep(.66,.52,g.y);
  float ac=step(1.-acesas,h21(floor(q)+i*7.));
  vec3 a=cor*(.90+.22*h11(i*5.+1.)); a=mix(a,a*.72,j*(1.-ac)); a=mix(a,jan,j*ac); return vec4(a,c); }
void main(){ vec2 p=vP; vec3 d=normalize(vec3((p.x-640.)/980.,(470.-p.y)/760.,-1.)); vec3 c=ceuCor(d);
  float az=p.x/420.+uAnda*.0006,h=(470.-p.y)/400.;
  float nu=smoothstep(.55,.80,v2(vec2(az*2.2,h*7.))*.65+v2(vec2(az*5.,h*15.)+5.)*.35)*smoothstep(.05,.25,h);
  c=mix(c,mix(vec3(1.25,.52,.30),vec3(.055,.035,.085),uHora),nu*.45);
  float disco=smoothstep(66.,58.,length(p-vec2(1206.,430.+170.*uHora))); c=mix(c,vec3(2.6,1.85,1.),disco*(1.-smoothstep(.55,.9,uHora)));
  float es=smoothstep(.45,.95,uHora);
  if(es>0.&&p.y<420.) {
    vec2 g=p/27.,i=floor(g);
    vec2 f=fract(g)-.5-(vec2(h21(i+3.),h21(i+9.))-.5)*.6;
    c+=vec3(.75,.70,.95)*es*step(.94,h21(i))*smoothstep(.10,.02,length(f));
  }
  vec3 luz=mix(vec3(1.),vec3(.12,.10,.22),uHora); float ac=.10+.10*uHora;
  vec4 b=predios(p,uAnda*7.,118.,190.,190.,vec3(.36,.105,.20)*luz,vec3(1.05,.50,.22),ac,2.5); c=mix(c,b.rgb,b.a*.92);
  b=predios(p,uAnda*22.+37.,96.,110.,170.,vec3(.135,.050,.145)*luz,vec3(1.15,.55,.22),ac+.14,1.6); c=mix(c,b.rgb,b.a);
  if(uBeco>0.) {
    vec2 q=vec2(p.x+uAnda*90.,p.y)/vec2(74.,30.); q.x+=.5*mod(floor(q.y),2.);
    vec2 e=abs(fract(q)-.5);
    float w=.02+uV*.012;
    float j=smoothstep(.5,.40-w,max(e.x-.0,e.y));
    vec3 m=mix(vec3(.050,.026,.045),vec3(.120,.052,.060)*(.7+.6*h21(floor(q))),j)*mix(1.,.55,uHora);
    float pt=fract((p.x+uAnda*90.)/1750.)*1750.-875.;
    m+=vec3(1.,.55,.22)*.20*exp(-pow(pt/190.,2.)-pow((p.y-170.)/240.,2.)); c=mix(c,m,uBeco*step(p.y,PISO));
  }
  // postes que passam rapido, borrados pela velocidade
  {
    float x=mod(p.x+uAnda*97.,1750.);
    float w=5.+uV*1.6;
    float t=smoothstep(w+3.,w*.4,abs(x-300.))*step(150.,p.y)*step(p.y,PISO)*(1.-uBeco);
    c=mix(c,vec3(.040,.022,.052),t*5./(3.+w));
    // de noite a lampada dele passa acesa, com a luz caindo na calcada
    float lx=x-300.; if(lx>875.) lx-=1750.;
    float n=uHora*(1.-uBeco), b=1.+uV*.055, y=p.y-172.;
    c+=vec3(1.,.57,.24)*n*(2.2*exp(-(lx*lx/(b*b)+y*y)/90.)+.26*exp(-(lx*lx/(b*b)+y*y)/1500.));
    c+=vec3(1.,.57,.24)*n*.11*step(172.,p.y)*exp(-pow(lx/(40.+(p.y-172.)*.42),2.))*exp(-(p.y-172.)/420.);
  }
  // calcada, meio-fio, asfalto
  if(p.y>PISO-8.){ float y=p.y-PISO; vec3 a=mix(vec3(.22,.105,.125),vec3(.045,.028,.055),uHora);
    if(y>5.) a=mix(vec3(.052,.036,.062),vec3(.024,.018,.040),uHora)*(.86+.28*v2(vec2((p.x+uAnda*97.)*.010/(1.+uV*.25),p.y*.11)))+ceuCor(vec3(d.x,.05,-1.))*.05*smoothstep(110.,0.,y);
    float x=mod(p.x+uAnda*97.*1.12,290.);
    float fx=smoothstep(74.,80.,p.y-PISO)*smoothstep(90.,84.,p.y-PISO)*smoothstep(0.,6.+uV*2.,x)*smoothstep(190.+uV*2.,184.,x);
    a=mix(a,mix(vec3(.62,.54,.46),vec3(.16,.13,.18),uHora),fx*.8*(1.-uBeco));
    { float lx=mod(p.x+uAnda*97.,1750.)-300.; if(lx>875.) lx-=1750.; a+=vec3(1.,.57,.24)*uHora*(1.-uBeco)*(y>5.?.055:.11)*exp(-lx*lx/68000.); }
    a*=1.-.72*uSombra*smoothstep(1.,.35,length((p-vec2(640.,664.))/vec2(610.,38.))); c=a; }
  // o clarao da policia, atras da van
  vec2 v=(p-vec2(-10.,470.))/250.,u=(p-vec2(70.,330.))/200.;
  c+=vec3(1.4,.10,.05)*uGiro.x*exp(-dot(v,v)*1.6)+vec3(.08,.35,1.4)*uGiro.y*exp(-dot(u,u)*1.6)+vec3(1.,.08,.04)*uGiro.x*.5*exp(-dot((p-vec2(0.,650.))/vec2(330.,60.),(p-vec2(0.,650.))/vec2(330.,60.)));
  // farol da van na rua, quando esta ligado
  c+=vec3(1.,.80,.52)*uFarol*.55*smoothstep(1236.,1300.,p.x)*exp(-pow((p.y-(480.+(p.x-1236.)*.35))/(40.+(p.x-1236.)*.5),2.));
  o=vec4(c,1.); }`;

export function criaCidade(gl) {
  const P = programa(gl, VERT, FRAG); let anda = 0, beco = 0;
  // com a janela do compositor ja aberta. pisca: 1 no vermelho, 0 no azul
  // sombra: a van em cima da rua. Na porta, quem olha esta dentro dela, e nao ha sombra
  // onde esta agora o poste que passa, em pixels. A van inteira tem 1200, e entre um e outro sao 1750
  const poste = () => { const x = ((300 - anda * 97) % 1750 + 1750) % 1750; return x > 1500 ? x - 1750 : x; };
  return {
    desenha(v, mundo, pisca, dt, sombra = 1) {
      anda += v.van.v * dt; beco += ((v.van.beco ? 1 : 0) - beco) * Math.min(1, dt * 4);
      const pol = v.policia.brilho, h = v.ceu, sol = [.52, .05 - .12 * h, -1], n = Math.hypot(...sol);
      gl.disable(gl.BLEND); gl.useProgram(P.p);
      poe(gl, P, {
        uMundo: mundo, uOlho: [0, 0, 0], uSol: sol.map(x => x / n), uHora: h, uFarol: v.luz.farol, uAnda: anda,
        uV: v.van.v, uBeco: beco, uSombra: sombra, uGiro: [pol * pisca, pol * (1 - pisca), 0, 0]
      });
      desenhaQuadrado(gl); gl.enable(gl.BLEND);
    },
    // a luz do poste entrando na van: o meio da faixa, em pixels, e quanto. No beco nao ha poste
    faixa: () => [poste(), 1 - beco],
    // quanto dela pega em quem esta em x, no comprido da van
    poste: x => { const d = (640 + (x - .58) * 97.4 - poste()) / 170; return (1 - beco) * Math.exp(-d * d); },
  };
}
