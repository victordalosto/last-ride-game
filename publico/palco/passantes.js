// Os que passam fazendo barulho do lado da van: a pintura, as luzes e a fumaca de cada um. So enfeite. As formas estao em imagens/passantes.glsl.
import { EVENTOS, PASSO } from '../../regras/numeros.js';

/** O que rua.js precisa saber de cada um. t: o numero dele na pintura; l e c: largura e comprimento, para a sombra. */
export const VEIC_PASSA = { ovo: { t: 10, l: 1.9, c: 4.5 }, amor: { t: 11, l: 1.9, c: 4 }, funk: { t: 12, l: 1.9, c: 4 }, pivete: { t: 13, l: .8, c: 2 } };
/** Lanternas e farois: meia distancia entre os dois, altura, e onde ficam no comprido. */
export const LAMPADAS_PASSA = { ovo: [.66, .87, 2.12], amor: [.70, .68, 1.95], funk: [.70, .68, 1.95], pivete: [0, .84, .85] };

const ROSA = [.62, .17, .27], NEON = [[.30, .05, 1], [1, .04, .55], [.04, .45, 1]];
// as luzes do paredao batem com o som: batidas por minuto, e em que segundo cai a primeira, em cada gravacao (posicao em EVENTOS.rua.sons)
const BATIDA = { bpm: 130, fase: { 2: .371, 3: .38 } };
const EMPINA = { angulo: .62, cada: 11, por: 6.5 };     // em radianos; a cada tantos segundos, por tantos

/** O que se le neles, em branco sobre preto, no canto livre da folha de placas: a esquerda e a direita de (0, 256) a (512, 384). */
export function letreiros(x, fonte) {
  x.fillStyle = '#000'; x.fillRect(0, 256, 512, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `900 100px ${fonte}`; x.fillText('OVOS', 128, 326, 236); x.font = `italic 900 78px ${fonte}`; x.fillText('Te amo', 384, 322, 230);
}

/** Na malha: a moto empina em volta do eixo de tras. q, o ponto; N, a normal. */
export const EMPINA_V = `if(aI.w>=13.&&aI.w<14.) { float e=aC.r,k=cos(e),j=sin(e); vec2 d=q.yz-vec2(.32,.62); q.yz=vec2(.32,.62)+vec2(k*d.x-j*d.y,j*d.x+k*d.y); N.yz=vec2(k*N.y-j*N.z,j*N.y+k*N.z); }`;

// vC.a: quanto o som bate agora. No do paredao, vC.rgb e a cor do neon. Na moto, vC.r e quanto ela empina, e vC.g, a chama do escapamento
export const PINTA_PASSA = `float coracao(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355; vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y); }
float letra(vec2 u,float de){ return u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.?texture(uPlacas,vec2(de+u.x*.25,.75-u.y*.25)).r:0.; }
void passante(int t,int m,vec3 p,vec3 n,inout vec3 a,inout vec3 em,inout float br) {
  float ax=abs(p.x),y=p.y,x=abs(n.x)>.5?p.z*(n.x>0.?-1.:1.):n.z>.5?p.x:p.x*uLe; bool lado=abs(n.x)>.5;     // x: para que lado se le
  if(m==5) em=vec3(1.,.055,.028)*mix(.30,1.15,uHora);
  else if(m==33) { a=vec3(.60,.58,.60); br=1.3; }
  if(t==10) {
    if(m==1) {
      float v=0.,corte=n.z<-.3?1.17-.40*(1.-min(1.,ax/.76)):1.17;                                          // o V na frente
      a=mix(vec3(.52,.055,.040),vec3(.80,.73,.60),step(corte,y)); a=mix(a,vec3(.88,.84,.76),ent(y,corte-.030,corte+.008)); br=1.;
      if(n.z<-.3) v=ent(y,1.32,1.72)*ent(ax,.022,.70); else if(n.z>.5) v=ent(y,1.32,1.66)*step(ax,.56);
      else if(lado) v=ent(y,1.32,1.66)*ent(p.z,-1.84,1.86)*step(.055,abs(fract((p.z+1.84)/.74)-.0)*.74)*step(abs(fract((p.z+1.84)/.74))*.74,.70);
      if(lado) a=mix(a,vec3(.88,.82,.66),letra(vec2(x/1.62+.5,(y-.60)/.52),0.));
      if(v>.5) { a=vec3(.045,.032,.070)+vec3(.05,.035,.06)*smoothstep(1.32,1.70,y); br=2.2; em=vec3(1.,.62,.30)*.05*uHora; }
      if(y<.52) a*=.55;
    }
    if((m==1||m==6)&&p.z<-1.95&&y<1.10) { // o farol redondo: a malha faz dentes na beirada dele
      float d=length(vec2(ax,y)-vec2(.60,.88)); if(d<.150) { a=vec3(.75,.70,.62); br=1.5; em=vec3(1.,.86,.62)*mix(.10,2.6,uHora); }
      else { a=d<.180?vec3(.62,.60,.62):y>1.17-.40*(1.-min(1.,ax/.76))?vec3(.80,.73,.60):vec3(.52,.055,.040); em=vec3(0.); br=1.; } }
    else if(m==30) { float e=p.z-.62,k=clamp(floor(e/.92+.5),-1.,1.); a=mix(vec3(.80,.72,.62),vec3(.70,.42,.26),step(.55,h11(floor(p.x/.29+.5)*7.+(floor((e-k*.92)/.29+.5)+3.*k)*3.1))); br=.8; em=a*.20*uHora; }
    else if(m==31) { a=vec3(.36,.31,.33)*(.8+.4*step(.5,fract(y*16.))); br=.1; }
    else if(m==32) {
      float k=lado?0.:letra(vec2(x/1.62+.5,(y-2.72)/.60),0.); bool borda=ax>.75||abs(y-3.02)>.245;
      a=mix(vec3(.80,.52,.06),vec3(.45,.02,.02),k); em=mix(vec3(1.,.62,.12)*mix(.35,1.05,uHora),vec3(.42,.012,.008),k); if(borda||abs(n.z)<.5) { a=vec3(.50,.04,.03); em=a*.35; } br=.4;
    }
    else if(m==34) { a=vec3(.12,.075,.060); br=.2; }
  }
  else if(t==11) {
    if(m==1&&br<2.) {
      if(lado) {
        a=mix(a,vec3(.88,.82,.82),smoothstep(.02,-.02,coracao(vec2(x+.62,y-.47)/.36))); a=mix(a,vec3(.88,.82,.82),letra(vec2((x-.32)/1.30+.5,(y-.46)/.40),.25));
      }
      else if(n.z>.5) a=mix(a,vec3(.88,.82,.82),smoothstep(.02,-.02,coracao(vec2(p.x,y-.70)/.17)));
    }
    else if(m==40) { a=vec3(.62,.015,.07); em=vec3(1.,.022,.105)*mix(.45,1.35,uHora)*(.45+.55*vC.a); br=1.; }
    else if(m==44) { a=p.x<-.2?vec3(.72,.03,.08):p.x<.25?vec3(.80,.62,.64):vec3(.78,.20,.34); br=1.8; em=a*.10*uHora; }
  }
  else if(t==12) {
    if(m==1&&br<2.) { a=vec3(.055,.035,.115); br=2.4; if(lado&&ent(y,.50,.56)>.5) { a=vC.rgb*.5; em=vC.rgb*.25; } }
    else if(m==41) {
      a=vec3(.030,.024,.040); br=.4; float d=length(vec2(ax-.36,y-.88)),q=length(vec2(ax-.36,y-1.30)),w=fwidth(d)+.004,aro=smoothstep(.030+w,.030,abs(d-.265))+smoothstep(.018+w,.018,abs(q-.108));
      if(d<.24) { a=mix(vec3(.13,.12,.15),vec3(.035,.030,.045),smoothstep(.06,.22,d))*(.75+.35*step(.5,fract(d*24.-vC.a*1.5))); if(d<.09) { a=vec3(.42,.40,.46); br=1.4; } }
      else if(q<.09) { a=vec3(.30,.28,.34); br=1.2; } em=vC.rgb*.10*(.3+vC.a);
      if(p.z>1.74) em+=min(1.,aro)*mix(vC.rgb,vC.brg,step(1.15,y))*(.7+3.4*vC.a);
    }
    else if(m==42) { a=vec3(.1); em=vC.rgb*(1.5+2.0*vC.a); }
  }
  else if(t==13) { // o garoto pega um resto de luz da rua: sem isto ele e so um vulto
    if(m==1) { a=vec3(.62,.045,.035); br=1.3; }
    else if(m==36) { a=vec3(.27,.135,.085); br=.35; } else if(m==37) { a=vec3(.78,.62,.10); br=.2; a=mix(a,vec3(.10,.30,.14),ent(y,1.14,1.24)); }
    else if(m==38) { a=vec3(.055,.075,.24); br=.2; } else if(m==39) { a=vec3(.60,.05,.04); br=.3; }
    if(m>=36&&m<=39) em=a*.13*uHora;
    if(m==43) { if(vC.g<.03) discard; a=vec3(.1); em=mix(vec3(1.,.30,.05),vec3(.55,.55,1.),smoothstep(.72,.46,p.z))*7.*vC.g; }
  }
}`;

const acaso = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); }, macio = x => x * x * (3 - 2 * x), entre = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

/** O que muda a cada instante em quem esta passando: { bate: a batida das luzes, neon: a cor dele, empina: a moto, em radianos, chama: o escapamento }. */
export function anima(v, tipo) {
  // um saiu e outro entrou na mesma hora: por um instante a rua ja mostra o novo, e o som ainda e o do que foi embora
  const { qual, inicio } = v.daRua && EVENTOS.rua.sons[v.daRua.qual].tipo === tipo ? v.daRua : { qual: 2, inicio: v.tique - 600 }, t = (v.tique - inicio) * PASSO - EVENTOS.rua.antes, o = { bate: 1, neon: NEON[0], empina: 0, chama: 0 };
  if (tipo === 'funk') {
    const n = (t - BATIDA.fase[qual]) * BATIDA.bpm / 60, i = Math.floor(n / 8), k = macio(entre(n / 8 - i, .85, 1)), [a, b] = [NEON[(i % 3 + 3) % 3], NEON[((i + 1) % 3 + 3) % 3]];
    o.bate = t < 0 ? .15 : Math.exp(-(n - Math.floor(n)) * 4.2); o.neon = a.map((c, j) => c + (b[j] - c) * k);
  }
  if (tipo === 'amor') { const f = (t * 1.15 % 1 + 1) % 1; o.bate = Math.exp(-f * 9) + .7 * Math.exp(-Math.abs(f - .28) * 11); }
  if (tipo === 'pivete') {
    const f = ((t + 3) % EMPINA.cada + EMPINA.cada) % EMPINA.cada, q = Math.floor(t * 7); o.chama = acaso(q) > .62 ? Math.max(0, 1 - (t * 7 - q) * 1.3) : 0;
    o.empina = EMPINA.angulo * macio(entre(f, 0, .9)) * (1 - macio(entre(f, EMPINA.por, EMPINA.por + .7))) * (1 + .06 * Math.sin(t * 5.3) + .03 * Math.sin(t * 11));
  }
  return o;
}

export function criaPassantes() {
  let fuma = 0, agora = null; const pedidas = new Set();
  return {
    /** A malha so vem quando ele aparece, la longe. */
    pede(n, traz) { if (pedidas.has(n)) return; pedidas.add(n); traz(n).catch(() => pedidas.delete(n)); },
    /** Poe na rua quem esta passando. entra, sombra e solta sao os de rua.js. */
    poe(v, { entra, sombra, solta, dt }) {
      const k = v.rua.passa, { tipo } = k, { bate, neon, empina, chama } = agora = anima(v, tipo);
      entra(tipo, k.x, k.z, k.giro, tipo === 'amor' ? ROSA : tipo === 'funk' ? neon : tipo === 'pivete' ? [empina, chama, 0] : [1, 1, 1], bate); sombra(k.x, k.z - VEIC_PASSA[tipo].c * .45, VEIC_PASSA[tipo].l, 20);
      if (tipo !== 'pivete') return;
      for (fuma += dt * 26; fuma >= 1; fuma--) { const r = Math.random; solta({ o: 'fumaca', id: Math.floor(r() * 900) + 1, x: k.x - .2 + (r() - .5) * .1, y: .42, z: k.z - .85, vx: (r() - .5) * .8, vy: .35 + r() * .6, vz: k.v * .55, raio: .10 + r() * .08, cresce: .9 + r() * .7, freia: 1.1, dura: .7 + r() * .6, alfa: .34, cor: [.20, .19, .22] }); }
    },
    /** As luzes dele: farol, lanterna, e o que brilha em volta. luzes, halo e noChao sao os de rua.js. */
    acende(k, { luzes, halo, noChao, noite }) {
      const { bate, neon, empina, chama } = agora, x = (c, q) => c.map(w => w * q), { tipo } = k;
      if (tipo !== 'pivete' || empina < .1) luzes(k, tipo, k.giro);
      if (tipo === 'ovo') halo(k.x, 3.02, k.z - .62, 1.25, x([1, .60, .14], .10 + .30 * noite), 2, .2);
      if (tipo === 'amor') { halo(k.x, 2.15, k.z - .1, 1.5, x([1, .05, .18], (.12 + .55 * noite) * (.4 + .6 * bate)), 2, .2); noChao(k.x, k.z - 2.8, 3.4, 5.6, x([1, .08, .20], noite * .10 * (.5 + .5 * bate)), 5, 0); }
      if (tipo === 'funk') { noChao(k.x, k.z - 3.4, 4.6, 6.8, x(neon, (.10 + .30 * noite) * (.6 + .8 * bate)), 5, 0); halo(k.x, 1.0, k.z - 1.9, 1.1, x(neon, (.10 + .35 * noite) * (.3 + bate)), 2, .3); }
      if (tipo === 'pivete' && chama > .05) halo(k.x - .2, .40, k.z - .75, .55, x([1, .42, .10], 2.2 * chama), 2.2, .4);
    },
  };
}
