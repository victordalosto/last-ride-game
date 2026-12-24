// A cena da cirurgia: a mesa, o amigo, a ferida e as maos. Copia da imagem aprovada, repartida em camadas.
#define MAO_E 1
#define GAZE 2
#define MAO_D 4
#define PINCA 8
#define BALA 16
#define CABECA 32
#define MASSAGEM 64        // as duas maos no peito
#define PAS 128            // as pas do choque, uma em cada mao
#define BRACO_E 256        // os antebracos, separados: compridos, para a mao ir a qualquer canto da tela
#define BRACO_D 512
#define ADEUS 1024         // o fim, quando o coracao nao volta: a mao dele no peito, e a de quem operou por cima
#define BISTURI 2048
#define AGULHA 4096        // so a agulha curva; quem segura e a pinca fechada
uniform vec4 uBala;            // x, z, giro, altura
uniform vec3 uPin, uMaoE;      // desloca a mao direita com a pinca, e a mao esquerda
uniform float uAbre;           // meia distancia entre as pontas da pinca
uniform float uAberta, uTiro;  // a barriga: 1 com a abertura de raio 1; 1 com o buraco por onde a bala entrou
uniform float uRamo;           // da pinca: 0 inteira, 1 so o braco de la, 2 so o de ca
uniform float uSangue, uSuja;  // sobe o sangue; gaze limpa 0, encharcada 1
uniform float uAdeus;          // 1 so no fim: o pano cobre a ferida, a cabeca descansa, o monitor e a camera chegam perto

// a cabeca vem de amigo.glsl
#define HC vec3(.03,.93-.07*uAdeus,-1.42-.05*uAdeus)
const float HS=1.22;
vec3 headL(vec3 p){ vec3 v=(p-HC)/HS; v.xz=rot(.07)*v.xz; float a=.50+.34*uAdeus; float s=sin(a),c=cos(a);
  vec3 q=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c); q.xy=rot(-.07)*q.xy; return q; }
// ---------- corpo ----------
float corpo(vec3 p){
  float d=smin(ell(p-vec3(0,.02,-.42),vec3(1.00,.54,.92)),ell(p-vec3(0,.02,.95),vec3(1.12,.58,1.45)),.30);
  return d;
}
// A abertura vista por quem opera: a borda da pele cai no raio 1 de CAMERA_FERIDA (regras/numeros.js) em qualquer altura. Assim o
// que se ve aberto e onde a bala aparece sao a mesma coisa. x e y: em raios; z: quanto o plano da conta fica atras do ponto
const vec3 OLHO=vec3(0.,2.35,2.95); const vec2 MEIO=vec2(.03,.82), RAIO=vec2(.65,.40);
vec3 naFerida(vec3 p){ float t=(OLHO.y-.372)/max(OLHO.y-p.y,.3); vec3 q=OLHO+(p-OLHO)*t; return vec3((q.xz-MEIO)/RAIO,t); }
float borda(vec3 p) {
  vec3 f=naFerida(p); float r=length(f.xy), a=atan(f.y,f.x);
  // nunca menor que 1, e a beira nao e lisa
  float R=1.022+.030*exp(-f.y*f.y*14.)+.013*sin(a*5.+.6)+.012*sin(a*8.+2.);
  return (r/R-1.)*r/max(length(f.xy/RAIO),.3)/f.z*.85;
}
// uma bacia que passa um pouco por baixo da pele: dali para o fundo a borda faz sombra
float corte(vec3 p) {
  if(uAberta<.5) return 9.;
  vec3 f=naFerida(p); float b=ell(vec3(f.x*RAIO.x,p.y-.565,f.y*RAIO.y),vec3(.735,.285,.415))*.62;
  return smin(max(b,corpo(p)+.060),max(borda(p),.37-p.y),.05);
}
// o que diz que isto e uma barriga: o arco das costelas, a linha do meio, o umbigo e uma ondulacao
float relevo(vec3 p) {
  float x=abs(p.x), k=exp(-p.x*p.x*300.)*smoothstep(.46,.60,p.z)*smoothstep(1.64,1.46,p.z);
  float c=p.z-(.47+.62*pow(x,1.35));
  return .024*exp(-c*c*90.)*smoothstep(.02,.30,x)-.012*k+.016*(vn(p*2.3+3.)-.5);
}
const vec3 UMBIGO=vec3(.0,.536,1.610);       // longe da abertura: a bala passa por baixo da pele ate 1,4 raio
// sardas, porque ele e ruivo, e o antisseptico pincelado em volta de onde se corta
void pintaBarriga(vec3 p,inout Mat m) {
  vec2 g=p.xz*7.+vec2(0.,p.y*4.), c=floor(g), f=fract(g)-.5; float s=h31(vec3(c,3.)), q=h31(vec3(c,7.));
  float d=length(f-.62*(vec2(h31(vec3(c,1.)),h31(vec3(c,2.)))-.5));
  m.a=mix(m.a,m.a*vec3(.80,.62,.54),smoothstep(.055+.055*q*q,.02,d)*step(.80,s)*step(p.z,1.42)*(.35+.5*q));
  vec2 k=(p.xz-vec2(.02,1.03))/vec2(.80,.50); float a=atan(k.y,k.x), r=length(k)+.10*sin(a*3.+.8)+.16*(vn(p*3.1+8.)-.5)+.05*(vn(vec3(p.x*4.,p.y,p.z*22.))-.5);
  m.a=mix(m.a,m.a*vec3(.92,.66,.44),smoothstep(1.03,.86,r)*(.42+.40*vn(vec3(p.x*2.5+.6*p.z,1.,p.z*17.))));
}
const vec3 TIRO=vec3(.027,.600,1.064);       // onde a bala entrou, no meio da abertura
vec3 toBul(vec3 p){ vec3 b=p-uBala.xwy; b.xz=rot(uBala.z)*b.xz; b.xy=rot(.07)*b.xy; return b; }

const vec3 GAZE_C=vec3(-.01,.715,1.05), PR0=vec3(.70,.99,1.22);        // o meio do chumaco; por onde a pinca passa entre os dedos
void baseL(out vec3 D,out vec3 Up,out vec3 Sd) {
  D=normalize(vec3(.60,-.30,-.74)); Up=normalize(vec3(.06,1.,.16)); Sd=normalize(cross(D,Up)); Up=cross(Sd,D);
}
void baseR(out vec3 D,out vec3 Up,out vec3 Sd) {
  D=normalize(vec3(-.62,-.06,-.78)); Up=normalize(vec3(-.10,1.,.20)); Sd=normalize(cross(Up,D)); Up=cross(D,Sd);
}
vec3 toL(vec3 p){ vec3 D,Up,Sd; baseL(D,Up,Sd); vec3 v=p-GAZE_C-uMaoE; return vec3(dot(v,D)+.60,dot(v,Up)-.225,dot(v,Sd)+.150); }
vec3 toR(vec3 p) {
  vec3 D,Up,Sd; baseR(D,Up,Sd);
  vec3 c=PR0-(D*.60-Up*.200+Sd*.265);
  vec3 v=p-c-uPin;
  return vec3(dot(v,D),dot(v,Up),dot(v,Sd));
}

float maoL(vec3 l){
  float d=palma(l); d=smin(d,nos(l),.05);
  // os dedos fecham por cima do chumaco e descem na frente dele; o polegar abraca pelo lado
  float f=dedo(l,vec3(.23,.025,.155),vec3(.470,.060,.200),vec3(.655,-.035,.215),vec3(.715,-.165,.205),.072);
  f=smin(f,dedo(l,vec3(.25,.035,.052),vec3(.515,.075,.066),vec3(.715,-.030,.070),vec3(.775,-.175,.062),.074),.016);
  f=smin(f,dedo(l,vec3(.24,.030,-.055),vec3(.490,.065,-.076),vec3(.680,-.035,-.084),vec3(.735,-.175,-.080),.071),.016);
  f=smin(f,dedo(l,vec3(.20,.015,-.155),vec3(.395,.040,-.210),vec3(.545,-.045,-.232),vec3(.590,-.160,-.222),.062),.016);
  d=smin(d,f,.030);
  d=smin(d,dedo(l,vec3(-.09,-.02,.19),vec3(.08,-.065,.345),vec3(.255,-.130,.405),vec3(.400,-.195,.385),.088),.06);
  d+=.0036*sin(l.x*118.+l.z*14.)*(exp(-pow((l.x-.47)/.040,2.))+.8*exp(-pow((l.x-.655)/.030,2.)))*smoothstep(-.02,.03,l.y);
  d+=.0065*sin((l.x*.8+l.z)*60.)*exp(-dot(l-vec3(.02,-.02,.25),l-vec3(.02,-.02,.25))*55.);
  d+=.0040*sin(l.x*80.-l.z*24.)*exp(-dot(l-vec3(-.12,.07,.0),l-vec3(-.12,.07,.0))*26.);
  return max(smin(d,punho(l),.05),-.540-l.x); }
float maoR(vec3 l){
  float d=palma(l); d=smin(d,nos(l),.05);
  float f=dedo(l,vec3(.23,.030,.155),vec3(.455,.105,.200),vec3(.600,-.020,.235),vec3(.625,-.170,.250),.073);
  f=smin(f,dedo(l,vec3(.25,.035,.050),vec3(.465,.075,.055),vec3(.575,-.075,.085),vec3(.535,-.215,.130),.074),.014);
  f=smin(f,dedo(l,vec3(.24,.025,-.058),vec3(.430,.035,-.070),vec3(.500,-.115,-.055),vec3(.410,-.225,-.020),.071),.014);
  f=smin(f,dedo(l,vec3(.20,.005,-.158),vec3(.355,.0,-.185),vec3(.405,-.125,-.170),vec3(.320,-.210,-.130),.062),.014);
  d=smin(d,f,.030);
  d=smin(d,dedo(l,vec3(-.07,-.04,.19),vec3(.150,-.110,.345),vec3(.365,-.165,.355),vec3(.555,-.205,.300),.088),.06);
  d+=.0075*sin((l.x*.7+l.z)*58.)*exp(-dot(l-vec3(.10,-.01,.23),l-vec3(.10,-.01,.23))*42.);
  d+=.0045*sin(l.x*84.+l.z*26.)*exp(-dot(l-vec3(-.10,.06,.02),l-vec3(-.10,.06,.02))*26.);
  d+=.0036*sin(l.x*110.+l.z*10.)*exp(-pow((l.x-.46)/.045,2.))*smoothstep(.02,.07,l.y);
  return max(smin(d,punho(l),.05),-.540-l.x); }

const vec3 TIP=vec3(.205,.420,1.06), TB=vec3(1.24,1.60,1.40);
float pinca(vec3 p){ p-=uPin;
  vec3 P=PR0+vec3(0,.0,.0); vec3 ax=normalize(TIP-TB); vec3 o=normalize(cross(ax,vec3(0,1,0))+vec3(0,.25,0));
  float d=uRamo>1.5?9.:min(rc(p,TB,P+o*.036,.026,.030),rc(p,P+o*.036,TIP+o*uAbre,.030,.011));
  if(uRamo<.5||uRamo>1.5) d=min(d,min(rc(p,TB,P-o*.036,.026,.030),rc(p,P-o*.036,TIP-o*uAbre,.030,.011)));
  return smin(d,length(p-TB)-.036,.03); }
// o bisturi vai pelo mesmo caminho da pinca. x: ao longo do cabo, a partir da ponta; y: para o fio; z: a espessura, de frente para quem olha
vec3 noBisturi(vec3 p) {
  vec3 a=normalize(TB-TIP), c=normalize(OLHO-TIP), b=normalize(cross(a,c)); c=cross(b,a); vec3 v=p-uPin-TIP;
  return vec3(dot(v,a),dot(v,b),dot(v,c));
}
float bisturi(vec3 p) {
  vec3 q=noBisturi(p);
  // a lamina: reta em cima, barriga embaixo, e afina ate a ponta
  float fio=.060*sqrt(clamp(q.x/.21,0.,1.))*(1.-.30*smoothstep(.12,.23,q.x));
  float l=max(max(-q.x,q.x-.235),max(q.y-fio,-.010-q.y-.02*q.x)); l=max(l*.8,abs(q.z)-mix(.0065,.0015,smoothstep(.02,.0,fio-q.y)));
  // o cabo, chato e mais largo que o encaixe da lamina
  float w=.020+.014*smoothstep(.205,.26,q.x);
  float k=rbox(q-vec3(.915,.012,0.),vec3(.715,w,.0145),.010);
  return min(l,k);
}
// a agulha curva, com a ponta no lugar da ponta da pinca. x para a esquerda da tela, y para cima
const float AG=.120;
vec3 naAgulha(vec3 p){ vec3 c=normalize(OLHO-TIP), a=normalize(cross(c,vec3(0.,1.,0.))), b=cross(a,c); vec3 v=p-uPin-TIP; return vec3(-dot(v,a),dot(v,b),dot(v,c)); }
float agulha(vec3 p) {
  vec3 q=naAgulha(p)-vec3(AG*.62,AG*.55,0.); float a=atan(q.y,q.x), t=clamp((a+2.45)/4.1,0.,1.); a=mix(-2.45,1.65,t);
  return length(q-vec3(cos(a),sin(a),0.)*AG)-mix(.0035,.0120,smoothstep(0.,.30,t));
}
// ---------- o chumaco de gaze ----------
float crista(vec3 p){ return 1.-abs(2.*vn(p)-1.); }
float chumaco(vec3 p) {
  vec3 q=p-GAZE_C-uMaoE; float longe=length(q/vec3(.43,.32,.38));
  if(longe>1.35) return (longe-1.)*.31;
  vec3 w=q+.085*(vec3(vn(q*4.6+1.),vn(q*4.6+7.),vn(q*4.6+13.))-.5);
  float d=ell(w,vec3(.330,.190,.265))-.085*(crista(w*3.9+2.3)-.60)-.040*(crista(w*8.5+5.)-.55)-.010*(crista(w*21.)-.5);
  // pontas do pano que sobram, e fiapos
  for(int i=0;i<4;i++) {
    float a=float(i)*1.7+.9; vec3 k=q-vec3(.315*cos(a),.02+.06*sin(a*3.),.245*sin(a)); k.xz=rot(a)*k.xz; k.xy=rot(.75-.6*float(i&1))*k.xy;
    k.y+=.022*sin(k.x*30.+a)+.016*sin(k.z*34.); d=smin(d,rbox(k,vec3(.105,.007,.085),.006),.022);
  }
  for(int i=0;i<6;i++) {
    float a=float(i)*1.09+.3; vec3 o=vec3(.27*cos(a),.02+.08*sin(a*2.7),.215*sin(a)), g=vec3(.42*cos(a+.2),.05+.09*sin(a*4.),.35*sin(a+.2));
    vec3 pa=q-o, ba=g-o; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); d=min(d,length(pa-ba*h-vec3(0.,.05*sin(h*3.1),.016*sin(h*9.+a)))-.0058);
  }
  return d*.55;
}

// ---------- pano ----------
float buraco(vec3 p){ return uAdeus>.5?9.: (length((p.xz-vec2(0.,1.00))/vec2(1.05,.690))-1.)*.68; }
float pano(vec3 p,float bd){
  float d=smin(bd-.055-.045*uAdeus,p.y+.04+.06*smoothstep(1.,2.2,abs(p.x)),.42);
  if(d<.14){
    float an=atan(p.z-.98,p.x);
    float e=buraco(p);
    d+=.016*sin(an*17.+3.*vn(p*2.))*smoothstep(.85,.05,e)*smoothstep(-.02,.10,e);
    d-=.055*(vn(vec3(p.x*1.7,0.,p.z*1.2)+4.)-.5);
    d-=.020*(vn(vec3(p.x*5.+p.z*2.,p.y*2.,p.z*4.)+9.)-.5);
  }
  float beira=p.z+.16+.46*uAdeus+.05*sin(p.x*2.6)+.10*p.x*p.x;
  if(uAdeus>.5) d=smin(d,rc(vec3(abs(p.x),p.yz),vec3(1.08,.06,-.55),vec3(1.24,-.02,.60),.36,.29)-.02*vn(p*5.),.20);
  d=smax(d,-beira,.07);
  if(uAdeus>.5) d=smin(d,length(vec2(bd-.115,beira-.060))-.040,.05);
  return smax(d,-buraco(p),.075); }

// ---------- monitor, bolsa, bandeja ----------
const vec3 MONI_FIM=vec3(1.35,1.06,-2.86);     // no fim ele fica atras do travesseiro, menor
vec3 toMon(vec3 p){
  if(uAdeus>.5) { vec3 k=p-MONI_FIM; k.xz=rot(-.22)*k.xz; k.yz=rot(-.18)*k.yz; k.xy=rot(.04)*k.xy; return k/.75; }
  vec3 q=p-vec3(2.36,1.55,-.75); q.xz=rot(-.46)*q.xz; q.yz=rot(-.22)*q.yz; q.xy=rot(.05)*q.xy; return q; }
vec3 toBag(vec3 p){ vec3 q=p-vec3(-2.30,1.66,-.75); q.xy=rot(-.13)*q.xy; q.xz=rot(.30)*q.xz; return q; }
vec3 toTray(vec3 p){ vec3 q=p-vec3(1.52,.30,1.16); q.xz=rot(.20)*q.xz; q.xy=rot(.06)*q.xy; return q; }

// as maos no peito. k: 0 a de baixo, 1 a de cima
vec3 noPeito(vec3 p,int k) {
  vec3 P=k==0?vec3(.13,1.02,.60):vec3(-.10,1.15,.58), D=normalize(k==0?vec3(-.42,-.20,-.85):vec3(.40,-.18,-.88));
  float e=k==0?-1.:1.;
  vec3 Sd=normalize(cross(D,vec3(0.,1.,.10)))*e, Up=cross(Sd*e,D);
  vec3 v=p-P;
  return vec3(dot(v,D),dot(v,Up),dot(v,Sd));
}
vec2 massagem(vec3 p) {
  vec2 r=vec2(1e3,0.);
  for(int k=0;k<2;k++) {
    vec3 l=noPeito(p,k);
    float b=length(l-vec3(.1,0.,.05))-.95; U(r,b>.2?b:maoL(l),40.);
    U(r,rc(l,vec3(-.46,.01,.01),vec3(-2.4,-.10,-.30),.135,.20),41.);
  }
  return r;
}
vec2 pas(vec3 p) {
  vec2 r=vec2(1e3,0.);
  for(int k=0;k<2;k++) {
    float e=k==0?-1.:1.;
    vec3 q=p-(k==0?vec3(-.44,.94,.16):vec3(.46,.90,.50)); q.xz=rot(.16*e)*q.xz;
    U(r,rbox(q,vec3(.25,.075,.31),.055),42.); U(r,rbox(q+vec3(0,.085,0),vec3(.265,.028,.325),.02),43.);
    U(r,rc(q,vec3(0,.235,-.20),vec3(0,.235,.22),.062,.062),44.);
    for(int i=0;i<2;i++) U(r,rc(q,vec3(0,.06,i==0?-.20:.22),vec3(0,.235,i==0?-.20:.22),.058,.058),44.);
    vec3 u=vec3(-(q.z-.01),-e*q.x,q.y-.235)/.86;
    float b=length(u-vec3(0,-.25,.1)); U(r,b>1.4?(b-1.2)*.86:maoAro(vec3(u.x,u.y,u.z))*.86*.92,40.);
    vec3 a=vec3(e*.44,.37,.03),c=vec3(e*.95,.74,2.6); U(r,rc(q,a,a+(c-a)*.10,.145,.165),40.);
    U(r,rc(q,a+(c-a)*.09,c,.125,.20),41.);
    {
      float t=clamp((q.z-.28)/2.2,0.,1.);
      vec2 c2=vec2(e*(.20+1.30*t*t),.02-.10*sin(t*3.1)); U(r,max(length(q.xy-c2)-.021,.28-q.z)*.6,45.);
    }
  }
  return r;
}
// a mao dele descansa no peito, vinda do lado do monitor. A de quem operou vem de quem olha e se fecha em cima dela
vec2 adeus(vec3 p) {
  vec2 r=vec2(1e3,0.);
  const float K=.80;
  vec3 D=normalize(vec3(-1.,-.02,-.16)), Sd=normalize(cross(D,vec3(.04,1.,.12))), Up=cross(Sd,D), v=(p-vec3(.24,.790,.18))/K;
  vec3 l=vec3(dot(v,D),dot(v,Up),dot(v,Sd));
  float b=length(l-vec3(.1,0.,.05))-.95;
  if(b>.2) U(r,b*K,1.);
  else {
    float d=palma(l); d=smin(d,nos(l),.05);
    float f=dedo(l,vec3(.23,.025,.155),vec3(.440,.030,.185),vec3(.600,-.012,.200),vec3(.715,-.062,.205),.070);
    f=smin(f,dedo(l,vec3(.25,.035,.052),vec3(.480,.042,.058),vec3(.660,-.004,.062),vec3(.785,-.060,.062),.072),.016);
    f=smin(f,dedo(l,vec3(.24,.030,-.055),vec3(.450,.034,-.066),vec3(.620,-.012,-.076),vec3(.735,-.066,-.082),.069),.016);
    f=smin(f,dedo(l,vec3(.20,.015,-.155),vec3(.350,.014,-.190),vec3(.475,-.026,-.212),vec3(.565,-.070,-.222),.060),.016);
    d=smin(d,f,.030); d=smin(d,dedo(l,vec3(-.09,-.02,.19),vec3(.08,-.035,.320),vec3(.230,-.060,.365),vec3(.345,-.080,.360),.084),.06);
    d=smin(d,rc(l,vec3(-.16,.0,.01),vec3(-.60,-.005,-.01),.140,.132),.08); U(r,d*K,1.);
  }
  vec3 pu=vec3(.66,.785,.25), co=vec3(1.34,.44,.46);
  float ma=rc(p,pu,co,.165,.24); ma+=.012*sin(dot(p-pu,normalize(co-pu))*34.+3.*vn(p*5.))-.02*(vn(p*4.)-.5); U(r,ma*.9,10.);
  D=normalize(vec3(.20,-.20,-.94)); Sd=normalize(cross(vec3(0.,1.,-.05),D)); Up=cross(D,Sd); v=(p-vec3(.035,.965,.435))/K;
  l=vec3(dot(v,D),dot(v,Up),dot(v,Sd));
  b=length(l-vec3(.1,0.,.05))-.95; U(r,(b>.2?b:maoR(l))*K,40.);
  U(r,rc(p,vec3(-.035,1.035,.780),vec3(-.24,1.03,1.80),.108,.150),41.);
  return r;
}

// a manga do avental, com pregas perto do punho da luva
float manga(vec3 l,vec3 a,vec3 b) {
  vec3 pa=l-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.), x=h*5.5, r=.150+.070*smoothstep(0.,2.2,x);
  return length(pa-ba*h)-r-.014*sin(x*21.+2.5*sin(atan(pa.y,pa.z)*2.))*exp(-x*1.3)-.040*(crista(l*vec3(1.6,3.2,3.2))-.5)*smoothstep(.1,.6,x);
}

vec2 map(vec3 p){
  vec2 r=vec2(1e3,0.);
  // van
  U(r,p.z+3.35,20.); U(r,3.25-p.x,20.); U(r,p.x+3.25,20.); U(r,3.75-p.y,20.); U(r,p.y+1.7,30.);
  { vec3 q=p; q.z=mod(p.z+.55,1.1)-.55; q.x=abs(p.x)-3.2; U(r,rbox(q-vec3(0,1.,0),vec3(.10,3.,.13),.05),20.); }
  if(p.z<-2.4){
    vec3 q=vec3(abs(p.x)-.98,p.y,p.z+3.25);
    U(r,rbox(q-vec3(0,1.15,0),vec3(.93,2.4,.07),.05),32.);
    vec3 w=q-vec3(0,1.56,.10);
    float fr=smax(rbox(w,vec3(.74,.52,.07),.07),-rbox(w,vec3(.63,.41,.2),.05),.02); U(r,fr,20.);
    U(r,rbox(w-vec3(0,0,-.015),vec3(.64,.42,.02),.02),p.x<0.?23.:24.);
    vec3 cb=w-vec3(0.,-.005,.055); cb.xy=rot(p.x<0.?.035:-.03)*cb.xy; U(r,rbox(cb,vec3(.598,.378,.012),.01),21.);
    vec3 tp=vec3(abs(cb.x)-.59,abs(cb.y)-.365,cb.z-.02); tp.xy=rot(sign(cb.x*cb.y)*-.75)*tp.xy; U(r,rbox(tp,vec3(.15,.045,.008),.006),22.);
    U(r,rbox(vec3(abs(p.x)-.10,p.y-.80,p.z+3.12),vec3(.045,.16,.04),.03),9.);
  }
  // maca
  U(r,rbox(p-vec3(0,-.25,-.2),vec3(1.38,.20,3.0),.10),8.);
  {
    vec3 q=vec3(abs(p.x)-1.52,p.y-.10,p.z); U(r,rc(q,vec3(0,0,-2.7),vec3(0,0,3.),.048,.048),9.);
    q.z=mod(p.z+.6,1.2)-.6; U(r,rc(q,vec3(0,0,0),vec3(0,-.5,0),.034,.034),9.);
  }
  {
    vec3 q=p-vec3(0,.20,-1.92);
    float d=rbox(q,vec3(1.04,.20,.60),.19); d-=.05*(1.-smoothstep(0.,1.,length(q.xz/vec2(1.,.6))));
    d+=.012*sin(q.x*9.+2.*vn(q*4.))*smoothstep(.2,.9,abs(q.x)); U(r,d*.9,7.);
  }
  // cabeca
  if(TEM(CABECA)) {
    float b=length(p-HC-vec3(0,.06,0))-1.02;
    if(b>.25) U(r,b,1.);
    else { vec2 h=cabAmigo(headL(p)); h.x*=HS; if(h.x<r.x) r=h; }
  }
  // corpo
  float bd=corpo(p), ct=corte(p);
  {
    float pesc=rc(p,HC+mix(vec3(0,-.40,.06),vec3(0,-.31,.20),uAdeus),vec3(0,.30,-.72),.20,.27);
    float pele=smin(bd,pesc,.22);
    pele=smin(pele,rc(vec3(abs(p.x),p.yz),vec3(.10,.515,-.70),vec3(.52,.44,-.86),.035,.030),.09);
    if(p.z>.2) pele-=relevo(p);
    if(p.z>1.3) {
      vec3 k=p-UMBIGO; pele=smin(pele,length(vec2(length(k.xz*vec2(.8,1.))-.058,bd))-.012,.045);
      pele=smax(pele,-ell(k,vec3(.050,.060,.034)),.030);
      pele=smin(pele,ell(k+vec3(-.004,.050,.004),vec3(.026,.022,.016)),.018);
    }
    float bo=uAberta>.5&&p.z>.4?borda(p):9.;
    if(uTiro>.5&&p.z>.4) {
      vec3 k=p-TIRO; float a=atan(k.z,k.x), l=length(k*vec3(1.,.55,1.));
      pele=smin(pele,length(vec2(length(k.xz)-.064-.008*sin(a*3.+1.),bd+.002))-.016,.06);
      pele=smax(pele,-(l-.044-.008*sin(a*5.)),.022);
    }
    float dc=smax(pele,-ct,.030);
    bool dentro=p.z>.4&&(uAberta>.5?ct<.020&&bd<-.030:uTiro>.5&&length(p-TIRO)<.058&&bd<-.012);
    // a carne: feixes de um lado a outro, com brilho de coisa molhada
    if(dentro) dc+=(.022*(vn(p*6.)-.5)+.011*sin(p.y*30.+p.z*26.+4.*vn(p*vec3(2.,5.,5.)))*(.4+vn(p*4.+2.)))*(uAberta>.5?smoothstep(.020,-.02,ct)*smoothstep(-.030,-.075,bd):1.);
    // a borda enrola para fora, grossa e rosada
    if(bo<.2) { float ro=length(vec2(pele+.002,bo-.020))-.026-.004*sin(p.x*13.+p.z*9.); if(ro<dc) dentro=false; dc=smin(dc,ro,.026); }
    U(r,dc*(dentro?.8:1.),dentro?14.:bo<.060?13.:1.);
    // camisa
    float ab=.17+.30*smoothstep(-1.05,-.20,p.z);
    float om=smin(ell(vec3(abs(p.x),p.yz)-vec3(.93,.06,-.72),vec3(.44,.40,.42)),rc(vec3(abs(p.x),p.yz),vec3(1.08,.06,-.62),vec3(1.24,-.02,.60),.31,.25),.18);
    float ca=smin(bd-.040,om,.12);
    if(ca<.10) ca-=.030*(vn(vec3(p.x*3.,p.y*3.,p.z*2.2))-.5)+.010*sin((abs(p.x)+p.z*.7)*17.);
    ca=smax(ca,ab-abs(p.x)+.02*sin(p.z*9.),.05); ca=smax(ca,-(p.z+1.16),.05); ca=smax(ca,p.z-.02,.04);
    U(r,ca,10.);
    {
      vec3 g=vec3(abs(p.x),p.yz)-vec3(.375,.588,-.70);
      vec3 u=normalize(vec3(.27,.0,.72));
      vec3 w=normalize(vec3(.72,.34,-.27));
      vec3 v=normalize(cross(w,u));
      vec3 k=vec3(dot(g,u),dot(g,v),dot(g,w)); k.z-=.05*k.x;
      float go=rbox(k,vec3(.40,.020,.105-.05*smoothstep(.0,.42,k.x)),.019); if(uAdeus>.5) go=max(go,p.z+.66); U(r,go*.9,10.);
    }
    if(p.y>.3&&p.z<.1&&p.z>-1.3) {
      vec2 g=p.xz;
      vec2 pa=g-vec2(-.215,-1.00),ba=vec2(-.055,-.36)-vec2(-.215,-1.00);
      vec2 pb=g-vec2(.225,-1.00),bb=vec2(-.055,-.36)-vec2(.225,-1.00);
      float h1=clamp(dot(pa,ba)/dot(ba,ba),0.,1.),h2=clamp(dot(pb,bb)/dot(bb,bb),0.,1.);
      float s1=length(pa-ba*h1+vec2(-.05,.02)*sin(h1*3.14)),s2=length(pb-bb*h2+vec2(.06,.02)*sin(h2*3.14));
      float cz=s1<s2?length(vec2(s1,pele-.012))-.0135-.0035*sin(h1*95.):length(vec2(s2,pele-.012))-.0135-.0035*sin(h2*95.); U(r,cz*.8,11.);
      float an=length(vec2(length(g-vec2(-.055,-.300))-.048,pele-.016))-.014; U(r,an*.9,11.); }
  }
  // pano
  U(r,pano(p,bd)*.85,12.);
  // dentro da ferida
  if(ct<.35){
    float wv=length(p.xz-vec2(-.13,.92));
    if(uSangue>0.) U(r,max(p.y-(.302+uSangue+.003*sin(p.x*15.+p.z*8.)+.0055*sin(wv*52.)*exp(-wv*5.)),ct),33.);
  }
  if(TEM(BALA)){ vec3 b=toBul(p); float q=length(b); if(q>.45) U(r,q-.30,16.); else {
    float bl=max(length(b.yz)-.080,abs(b.x+.075)-.105); bl=smax(bl,abs(b.x+.075)-.105,.012);
    bl=smin(bl,ell(b-vec3(.026,0,0),vec3(.185,.080,.080)),.012);
    bl=smax(bl,-(length(vec2(b.x+.120,length(b.yz)-.086))-.013),.008);
    U(r,bl,16.); } }
  if(TEM(GAZE)) U(r,chumaco(p),18.);
  // maos
  if(TEM(MAO_E)) {
    vec3 l=toL(p);
    float b=length(l-vec3(.1,0,.05))-.95;
    if(b>.2) U(r,b,17.);
    else U(r,maoL(l),17.);
  }
  if(TEM(BRACO_E)){ vec3 l=toL(p); U(r,manga(l,vec3(-.66,.01,.01),vec3(-6.,.10,-.30)),19.); }
  if(TEM(MAO_D)) {
    vec3 l=toR(p);
    float b=length(l-vec3(.1,0,.05))-.95;
    if(b>.2) U(r,b,36.);
    else U(r,maoR(l),36.);
  }
  if(TEM(BRACO_D)){ vec3 l=toR(p); U(r,manga(l,vec3(-.66,.01,.01),vec3(-6.,.20,-.30)),37.); }
  if(TEM(BISTURI)) U(r,bisturi(p),48.);
  if(TEM(AGULHA)) U(r,agulha(p),49.);
  if(TEM(PINCA)) U(r,pinca(p),38.);
  if(TEM(MASSAGEM)){ vec2 h=massagem(p); if(h.x<r.x) r=h; }
  if(TEM(PAS)){ vec2 h=pas(p); if(h.x<r.x) r=h; }
  if(TEM(ADEUS)){ vec2 h=adeus(p); if(h.x<r.x) r=h; }
  // monitor
  { vec3 q=toMon(p); float km=uAdeus>.5?.75:1.,b=length(q)-1.0; if(b>.2) U(r,b*km,25.); else {
    float d=rbox(q,vec3(.66,.50,.20),.09); d=smax(d,-rbox(q-vec3(-.03,.05,.20),vec3(.52,.35,.05),.04),.03); U(r,d*km,25.);
    U(r,rbox(q-vec3(-.03,.05,.145),vec3(.52,.35,.02),.02)*km,26.);
    U(r,(length(q-vec3(-.44,-.40,.20))-.030)*km,34.); U(r,(length(q-vec3(-.34,-.40,.20))-.030)*km,35.); }
    if(uAdeus>.5) U(r,rc(p,vec3(1.37,1.3,-3.02),vec3(1.42,3.4,-3.05),.04,.04),9.);
    else U(r,rc(p,vec3(2.5,1.8,-1.05),vec3(2.95,3.4,-1.5),.05,.05),9.); }
  // bolsa de sangue
  { vec3 q=toBag(p); float b=length(q)-.75; if(b>.2) U(r,b,27.); else {
    float d=rbox(q,vec3(.25,.37,.085-.03*smoothstep(.0,.36,q.y)),.075); d-=.014*sin(q.y*9.+1.); U(r,d*.9,27.);
    U(r,rbox(q-vec3(0,.41,0),vec3(.075,.05,.03),.02),9.); }
    U(r,rc(p,vec3(-2.24,2.11,-.75),vec3(-2.18,3.6,-.75),.020,.020),9.);
    float tb=rc(p,vec3(-2.345,1.28,-.74),vec3(-2.32,.92,-.62),.026,.024);
    tb=smin(tb,rc(p,vec3(-2.32,.92,-.62),vec3(-2.08,.52,-.36),.024,.024),.02);
    tb=smin(tb,rc(p,vec3(-2.08,.52,-.36),vec3(-1.55,.26,-.05),.024,.024),.02);
    tb=smin(tb,rc(p,vec3(-1.55,.26,-.05),vec3(-1.18,.24,.10),.024,.024),.02); U(r,tb,28.);
  }
  // bandeja
  { vec3 q=toTray(p); float b=length(q*vec3(1.,1.,1.))-.85; if(b>.2) U(r,b,29.); else {
    float d=smax(rbox(q,vec3(.52,.07,.42),.05),-rbox(q-vec3(0,.06,0),vec3(.47,.07,.37),.04),.02); U(r,d,29.);
    vec3 s=q-vec3(-.05,.035,.02);
    float te=min(rc(s,vec3(-.32,0,-.22),vec3(.10,0,.10),.016,.020),rc(s,vec3(-.38,0,-.12),vec3(.12,0,-.02),.016,.020));
    te=min(te,length(vec2(length(s.xz-vec2(.18,.15))-.07,s.y))-.018);
    te=min(te,length(vec2(length(s.xz-vec2(.21,-.03))-.07,s.y))-.018); U(r,te,9.);
    vec3 c=q-vec3(.30,.10,-.18); float cu=max(abs(length(c)-.13)-.012,c.y-.03); U(r,cu,9.); }
    }
  return r;
}


// ---------- luzes: 0 lampada da maca, 1 vermelho e 2 azul da policia, 3 a geral, 4 monitor ----------
vec4 LP(int i) {
  return i==0?vec4(.40,3.45,.55,.40): i==1?vec4(-1.02,1.62,-2.62,.30): i==2?vec4(1.02,1.62,-2.62,.30): i==3?vec4(-2.35,2.9,3.4,.85): uAdeus>.5?vec4(1.00,1.52,-2.48,.20): vec4(2.05,1.52,-.30,.20);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.80,.58)*11.5: i==1?vec3(1.,.12,.07)*7.6: i==2?vec3(.10,.34,1.)*9.2: i==3?vec3(.50,.42,.95)*5.2: vec3(.16,1.,.45)*.22;
}

Mat material(vec3 p,vec3 n,int i){
  Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.); if(i==36) i=17; if(i==37) i=19; if(i==38||i==49) i=9;
  float pint=fbm(p*3.1), fino=fbm(p*11.);
  if(matAmigo(i,p,headL(p),pint,m)) {
    if(i==1&&p.z>.2&&uAdeus<.5) pintaBarriga(p,m);
    // em volta do tiro a pele arroxeia, e um fio de sangue ja escorreu
    if(i==1&&p.z>.4&&uTiro>.5) {
      vec2 k=p.xz-TIRO.xz; float l=length(k*vec2(1.,1.15))+.06*(vn(p*9.)-.5);
      m.a=mix(m.a,vec3(.40,.115,.200),.70*smoothstep(.250,.075,l)); m.a=mix(m.a,vec3(.30,.020,.028),smoothstep(.088,.052,l));
      float f=length(vec2(k.x+.055*sin(k.y*13.)+.02,max(0.,-k.y)))-.018-.012*vn(p*14.);
      float s=smoothstep(.006,-.004,f)*smoothstep(.27,.20,k.y); m.a=mix(m.a,vec3(.30,.014,.020),s); m.ro=mix(m.ro,.22,s);
    }
    return m;
  }
  if(i==7){ m.a=vec3(.70,.60,.53)*(.88+.24*pint); m.ro=.95; }
  else if(i==8){ m.a=vec3(.115,.205,.315)*(.85+.3*pint); m.ro=.45; }
  else if(i==9){ m.a=vec3(.70,.72,.78); m.me=1.; m.ro=.22+.12*fino; }
  // a lamina e o cabo do bisturi: aco claro, que se le em qualquer luz
  else if(i==48){ m.a=vec3(.60,.63,.68); m.f0=.38; m.ro=.24+.10*fino; }
  else if(i==10){ m.a=vec3(.300,.340,.130)*(.80+.40*pint)*(.93+.14*step(.5,fract((p.x+p.z)*46.))*step(.5,fract((p.x-p.z)*46.))); m.ro=.95; }
  else if(i==11){ m.a=vec3(.95,.66,.25); m.me=1.; m.ro=.22; }
  else if(i==12) {
    m.a=vec3(.115,.345,.390)*(.80+.42*pint); m.a*=.95+.10*fino;
    float e=buraco(p);
    float s=smoothstep(.20,.02,e+.22*(vn(p*6.)-.5));
    m.a=mix(m.a,vec3(.33,.020,.022),.78*s*smoothstep(.42,.60,vn(p*5.+2.)));
    m.a=mix(m.a,m.a*1.30,smoothstep(.10,.02,e)*.4);
    float go=0.;
    vec2 gq=p.xz+.035*(vec2(vn(p*13.),vn(p*13.+5.))-.5);
    go=max(go,smoothstep(.052,.044,length(gq-vec2(1.13,1.42))));
    go=max(go,smoothstep(.030,.024,length(gq-vec2(1.22,1.27))));
    go=max(go,smoothstep(.045,.037,length(gq-vec2(-.42,1.86))));
    go=max(go,smoothstep(.024,.018,length(gq-vec2(-.30,1.93))));
    go=max(go,smoothstep(.032,.026,length(gq-vec2(.62,.10)))); m.a=mix(m.a,vec3(.36,.018,.020),go); m.ro=.92;
  }
  else if(i==13) {
    // da pele para dentro: rosa de inchaco, uma linha clara e a carne
    matAmigo(1,p,headL(p),pint,m); pintaBarriga(p,m);
    float b=borda(p)+.010*(vn(p*7.)-.5), f=smoothstep(-.012,-.045,corpo(p));
    m.a=mix(m.a,vec3(.80,.38,.31),smoothstep(.060,.036,b)*.80);
    m.a=mix(m.a,vec3(.56,.066,.066),smoothstep(.040,.016,b+.030*(vn(p*5.)-.5))); m.a=mix(m.a,vec3(.50,.050,.052),f);
    m.a=mix(m.a,vec3(.40,.030,.034),.75*smoothstep(.026,-.006,b)*smoothstep(.25,.75,vn(p*6.5+4.)));
    m.ro=mix(m.ro,.38,smoothstep(.045,.0,b)); m.sss=1.; m.f0=.045;
  }
  else if(i==14) {
    float fi=sin(p.y*30.+p.z*26.+4.*vn(p*vec3(2.,5.,5.)));
    m.a=mix(vec3(.34,.026,.034),vec3(.66,.088,.080),fbm(p*5.)); m.a=mix(m.a,vec3(.80,.27,.22),.45*smoothstep(.50,.95,fi)*vn(p*7.));
    m.ro=.44; m.f0=.06;
  }
  else if(i==16) {
    vec3 b=toBul(p); m.a=mix(vec3(1.,.74,.30),vec3(1.,.60,.36),smoothstep(.026,.034,b.x));
    m.a*=mix(.35,1.,smoothstep(.0,.012,abs(b.x+.120)));
    m.a=mix(m.a,vec3(.40,.035,.025),.75*smoothstep(-.01,-.06,b.y+.04*(vn(p*14.)-.5))); m.me=1.; m.ro=.33;
  }
  else if(i==17){ m.a=vec3(.47,.530,.625)*(.90+.20*pint); m.ro=.50; m.f0=.045; m.sss=.5; vec3 l=toL(p); vec3 k=toR(p);
    float s=0.;
    if(length(l)<1.1) {
      s=smoothstep(.60,.74,l.x-.5*l.y+.20*(vn(p*9.)-.5));
      vec2 u=l.xz-vec2(-.20,.03)+.09*(vec2(vn(p*8.),vn(p*8.+3.))-.5);
      s=max(s,.85*smoothstep(.062,.050,length(u*vec2(1.,1.5)))*step(0.,l.y));
    }
    m.a=mix(m.a,vec3(.40,.024,.030),s); m.ro=mix(m.ro,.20,s);
  }
  else if(i==18) {
    // a trama aberta da gaze; molhada, escurece e brilha
    vec3 q=p-GAZE_C-uMaoE; vec2 g=vec2(q.x+.5*q.y,q.z-.6*q.y)*64.; float f=step(.42,fract(g.x))*step(.42,fract(g.y));
    m.a=mix(vec3(.88,.84,.77),vec3(.34,.018,.026),uSuja)*(.84+.22*f)*(.93+.14*pint);
    m.ro=mix(.95,.42,uSuja); m.sss=.35*(1.-uSuja);
  }
  else if(i==40) {
    m.a=vec3(.47,.530,.625)*(.90+.20*pint); m.ro=.50; m.f0=.045; m.sss=.5;
    m.a=mix(m.a,vec3(.40,.024,.030),.85*smoothstep(.70,.76,vn(p*5.1+2.)));
  }
  else if(i==41){ m.a=vec3(.70,.43,.31)*(.92+.16*pint); m.ro=.55; m.sss=1.; }
  else if(i==42){ m.a=vec3(.80,.46,.06)*(.92+.16*pint); m.ro=.35; m.f0=.05; }
  else if(i==43){ m.a=vec3(.50,.52,.58); m.me=1.; m.ro=.34; }
  else if(i==44||i==45){ m.a=vec3(.035,.026,.048); m.ro=.45; m.f0=.05; }
  else if(i==19){ m.a=vec3(.300,.420,.560)*(.86+.24*pint)*(.95+.08*fino); m.ro=.9; }
  else if(i==20){ m.a=vec3(.125,.090,.165)*(.85+.3*pint); m.ro=.55; }
  else if(i==32){ m.a=vec3(.185,.125,.225)*(.85+.3*pint); m.ro=.50; }
  else if(i==21){ m.a=vec3(.36,.225,.145)*(.80+.4*pint)*(.95+.1*step(.5,fract(p.y*26.))); m.ro=.95; }
  else if(i==22){ m.a=vec3(.52,.53,.58); m.ro=.40; }
  else if(i==23){ m.a=vec3(0); m.em=vec3(1.,.11,.07)*2.3; }
  else if(i==24){ m.a=vec3(0); m.em=vec3(.10,.34,1.)*2.7; }
  else if(i==25){ m.a=vec3(.175,.150,.215); m.ro=.40; }
  else if(i==26) {
    vec3 q=toMon(p);
    vec2 uv=vec2((q.x+.03)/.52*.5+.5,(q.y-.05)/.35*.5+.5);
    vec3 t=texture(uTela,uv).rgb; m.a=vec3(.012); m.em=t*t*1.55; m.ro=.10; m.f0=.05;
  }
  else if(i==27) {
    vec3 q=toBag(p);
    float nv=.10+.015*sin(q.x*12.);
    m.a=mix(vec3(.42,.010,.014),vec3(.74,.60,.62),smoothstep(nv-.012,nv+.012,q.y));
    m.a=mix(m.a,vec3(.62,.05,.05),smoothstep(.018,.0,abs(q.y-nv))*.6);
    vec2 e=abs(q.xy-vec2(0.,-.085));
    if(e.x<.135&&e.y<.10&&q.z>.0) {
      m.a=vec3(.86,.80,.72);
      vec2 g=q.xy-vec2(0.,-.103);
      if(length(vec2(g.x,g.y))<.046||(g.y>0.&&abs(g.x)<.046*(1.-g.y/.092)*(1.+.35*g.y/.092))) m.a=vec3(.60,.05,.04);
    }
    m.ro=.12; m.f0=.05; m.sss=.7;
  }
  else if(i==28){ m.a=vec3(.46,.015,.018); m.ro=.14; m.f0=.05; }
  else if(i==29){ m.a=vec3(.50,.52,.58); m.me=1.; m.ro=.34; }
  else if(i==30){ m.a=vec3(.07,.05,.09); }
  else if(i==33){ m.a=vec3(.165,.010,.020); m.ro=.21; m.f0=.05; }
  else if(i==34){ m.em=vec3(.2,1.,.45)*1.6; }
  else if(i==39){ m.a=vec3(.50,.16,.14); m.ro=.35; m.sss=1.; }
  else if(i==35){ m.em=vec3(1.,.72,.2)*1.6; }
  return m; }

// ---------- o que luz.glsl precisa saber ----------
#define LISO 9.
#define PULA(i,p,w) if((i==1||i==2)&&p.z<-2.9) w*=.07; if(i==4&&length(p-(uAdeus>.5?MONI_FIM:vec3(2.36,1.55,-.75)))<(uAdeus>.5?.70:.95)) continue;
int grupo(int k) {
  return k==17?MAO_E: k==19?BRACO_E: k==18?GAZE: k==36?MAO_D: k==37?BRACO_D: k==38?PINCA: k==48?BISTURI: k==49?AGULHA: k==16?BALA: k==40||k==41?(TEM(PAS)?PAS:MASSAGEM): k>=42&&k<=45?PAS: 0;
}
int luzDe(int id){ return id==23?1:id==24?2:4; }
bool brilhaEReflete(int id){ return id==26; }
float realce(int id){ return id==16?.85:.35; }
void camera(vec2 uv,out vec3 ro,out vec3 rd){
  bool fim=uAdeus>.5;
  if(fim) uv.x=-uv.x;                  // espelhada: o rosto e o monitor ficam a esquerda, longe da placa do fim
  ro=fim?vec3(.10,2.20,2.30):vec3(0.,2.35,2.95); vec3 ta=fim?vec3(-.108,1.773,1.42):vec3(0.,.815,.40); vec3 f=normalize(ta-ro),rr=normalize(cross(f,vec3(0,1,0))),up=cross(rr,f);
  float rolo=fim?0.:.030; vec3 r2=rr*cos(rolo)+up*sin(rolo),u2=up*cos(rolo)-rr*sin(rolo);
  rd=normalize(f*(fim?2.85:2.02)+r2*uv.x+u2*uv.y);
  float foco=fim?3.60:2.70;
  vec3 pf=ro+rd*foco/dot(rd,f);
  float la=6.2831853*rnd(),lr=(fim?.006:.010)*sqrt(rnd());
  vec3 lo=(r2*cos(la)+u2*sin(la))*lr; ro+=lo; rd=normalize(pf-ro);
}
