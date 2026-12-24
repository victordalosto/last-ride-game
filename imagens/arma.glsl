// A porta de tras aberta, a espingarda de dois canos e as maos de quem atira. Camera na origem, olhando para -z, com a lente de
// TELA_ARMA. A arma foi feita apontando para o meio da vista, (640, 330): o jogo leva ela para onde a mira estiver.
#define PORTAS 1
#define ARMA 2
#define CARTUCHO 4
#define MAO 8
#define DENTRO 16
uniform int uQuem, uPasso, uCheios;    // uPasso: 0 mirando, 1 aberta. uCheios: quantos cartuchos a mao ainda segura
const float BX=.62, BY=-.84;           // por onde passa o meio dos dois canos
const vec3 DOBRA=vec3(BX,BY-.20,-3.40);

float quadro(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float vao(vec3 p){ return quadro(p.xy-vec2(0.,-.130),vec2(2.40,1.325),.34); }
// da folha aberta: x da dobradica para a beira solta, y para cima, z para o lado de dentro
vec3 naFolha(vec3 p){ vec2 v=vec2(abs(p.x)-2.47,p.z+3.20); return vec3(dot(v,vec2(.515,-.857)),p.y+.130,dot(v,vec2(-.857,-.515))); }
vec2 portas(vec3 p) {
  vec2 r=vec2(1e3,0.); float v=vao(p);
  U(r,smax(abs(p.z+3.09)-.09,-v,.05),90.);
  U(r,length(vec2(v-.030,p.z+2.99))-.058,116.);
  // a soleira riscada, e o para-choque do lado de fora
  U(r,rbox(p-vec3(0.,-1.515,-2.95),vec3(2.7,.055,.20),.03)-.006*smoothstep(.5,.9,abs(sin(p.x*26.))),111.);
  vec3 f=naFolha(p);
  float b=rbox(f-vec3(1.13,0.,-.06),vec3(1.13,1.27,.075),.06);
  if(b<.3) {
    float j=rbox(f-vec3(1.13,.62,0.),vec3(.88,.46,.5),.16); b=smax(b,-j,.03);
    for(int i=0;i<2;i++) b=smin(b,rbox(f-vec3(1.13,-.30-.52*float(i),.02),vec3(.90,.14,.05),.05),.05);
    U(r,abs(rbox(f-vec3(1.13,.62,0.),vec3(.90,.48,.055),.17))-.028,116.);
    U(r,rc(f,vec3(2.06,-1.0,.10),vec3(2.06,.05,.10),.038,.038),119.);
  }
  U(r,b,91.);
  for(int i=0;i<2;i++) U(r,rc(vec3(abs(p.x),p.yz),vec3(2.45,i==0?.62:-.98,-3.19),vec3(2.45,i==0?.82:-.78,-3.19),.060,.060),111.);
  return r;
}

vec3 emArma(vec3 p){ if(uPasso==0) return p; vec3 q=p-vec3(.40,-1.06,-3.55); q.xy=rot(.12)*q.xy; q.yz=rot(-.04)*q.yz; return q+DOBRA; }
vec3 emCano(vec3 g){ if(uPasso==0) return g; vec3 q=g-DOBRA; q.yz=rot(-.78)*q.yz; return q+DOBRA; }
// os canos, a fita de cima com a massa de mira, e a telha de madeira
vec2 canos(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 q=p-vec3(BX,BY,0.),a=vec3(abs(q.x)-.101,q.yz);
  float R=length(a.xy),g=mix(.112,.096,smoothstep(3.0,3.8,-q.z))+.007*smoothstep(5.62,5.65,-q.z);
  float t=smax(R-g,abs(q.z+4.34)-1.36,.015);
  U(r,smax(t,-(R-.072),.012),60.);
  U(r,rbox(q-vec3(0.,.068,-4.32),vec3(.030,.034,1.31),.012)+.004*smoothstep(.2,.8,sin(q.z*60.)),60.);
  U(r,length(q-vec3(0.,.128,-5.62))-.030,61.);
  vec3 m=q-vec3(0.,-.075,-3.80);
  float w=rbox(m,vec3(.205,.110,.50),.10); w=smax(w,-(R-g-.004),.01);
  U(r,w,62.); U(r,rbox(q-vec3(0.,-.085,-3.27),vec3(.180,.105,.045),.03),63.);
  return r;
}
// a bascula, os dois caes, a chave de abrir e o punho
vec2 corpo(vec3 g) {
  vec2 r=vec2(1e3,0.); vec3 q=g-vec3(BX,BY,0.);
  // a caixa: reta em cima e dos lados, com as duas costas redondas dos canos, e a cauda que desce para a madeira
  float b=rbox(q-vec3(0.,-.110,-2.79),vec3(.186,.165,.190),.034);
  b=smin(b,smax(length(vec2(abs(q.x)-.098,q.y+.004))-.104,abs(q.z+2.885)-.095,.03),.022);
  { vec3 c=vec3(q.x,q.y+.105+.30*(q.z+2.62),q.z+2.46); b=smin(b,rbox(c,vec3(.118-.10*(c.z+.17),.060,.190),.045),.07); }
  // um filete gravado em volta da tampa e do lado; o risco que separa os dois, e o parafuso
  { float e=abs(rbox(vec3(q.x,0.,q.z+2.755),vec3(.150,1.,.125),.03)),l=abs(rbox(vec3(0.,q.y+.165,q.z+2.77),vec3(1.,.075,.125),.02)); b+=.007*exp(-pow((q.y>.045?e:l)/.007,2.))*smoothstep(-2.88,-2.86,q.z)*step(q.z,-2.60); }
  b+=.010*exp(-pow((q.y+.050)/.010,2.))*step(.15,abs(q.x))*smoothstep(-2.94,-2.92,q.z);
  U(r,b,63.);
  U(r,rbox(vec3(abs(q.x)-.188,q.y+.150,q.z+2.77),vec3(.010,.032,.032),.008),60.);
  { vec3 c=q-vec3(.012,0.,0.); U(r,smin(rc(c,vec3(0.,.076,-2.84),vec3(.02,.040,-2.54),.024,.028),ell(c-vec3(.028,.020,-2.48),vec3(.056,.024,.066)),.03),60.); }
  // guarda-mato
  { vec3 t=q-vec3(0.,-.33,-2.62); U(r,max(length(vec2(length(t.yz*vec2(1.,.80))-.150,t.x*.7))-.026,t.y-.08),60.); }
  // punho de madeira, com a fita enrolada
  vec3 h=vec3(q.x*1.12,q.yz); float w=rc(h,vec3(0.,-.34,-2.40),vec3(.02,-.98,-2.20),.128,.158);
  U(r,w,62.);
  return r;
}
// o cartucho: a base de latao em z 0, o corpo vermelho para -z
vec2 cartucho(vec3 p) {
  vec2 r=vec2(1e3,0.); float R=length(p.xy);
  U(r,smax(R-.086,abs(p.z+.060)-.060,.012),65.); U(r,smax(R-.100,abs(p.z+.010)-.014,.008),65.);
  U(r,smax(R-.081-.0018*sin(atan(p.y,p.x)*26.),abs(p.z+.29)-.19,.02),64.);
  return r;
}

// a mao que poe os cartuchos: os dedos por tras deles, deitados em cima do cano, e o polegar empurrando o latao
float maoPoe(vec3 l) {
  float d=smin(palma(l),nos(l),.05);
  float f=dedo(l,vec3(.23,.030,.150),vec3(.480,.050,.168),vec3(.720,.022,.178),vec3(.920,-.040,.182),.075);
  f=smin(f,dedo(l,vec3(.25,.035,.048),vec3(.515,.052,.056),vec3(.765,.020,.062),vec3(.965,-.048,.066),.074),.014);
  f=smin(f,dedo(l,vec3(.24,.025,-.060),vec3(.490,.042,-.056),vec3(.720,.014,-.050),vec3(.905,-.045,-.044),.071),.014);
  f=smin(f,dedo(l,vec3(.20,.005,-.158),vec3(.400,.018,-.164),vec3(.590,-.006,-.158),vec3(.745,-.050,-.150),.062),.014);
  d=smin(d,f,.030);
  return smin(d,dedo(l,vec3(-.07,-.04,.19),vec3(.165,-.085,.350),vec3(.420,-.140,.455),vec3(.640,-.165,.450),.090),.05);
}
// quem segura: a direita no punho, a esquerda na telha
const vec3 PD=vec3(BX+.01,BY-.52,-2.31), PE=vec3(BX,BY-.075,-3.86);
vec3 uDir(vec3 p){ return noCabo(p,PD,vec3(-.02,.69,-.22),vec3(-.34,.10,-.90),1.); }
vec3 uEsq(vec3 p){ return noCabo(p,PE,vec3(0.,0.,-1.),vec3(.86,.50,0.),-1.); }
void junta(inout vec2 r,vec2 b){ if(b.x<r.x) r=b; }

vec2 map(vec3 p) {
  vec2 r=vec2(1e3,0.);
  if(TEM(PORTAS)) r=portas(p);
  if(TEM(ARMA)) {
    vec3 g=emArma(p),c=emCano(g);
    float b=rbox(c-vec3(BX,BY,-4.32),vec3(.26,.24,1.40),.05); if(b>.4) U(r,b,60.); else junta(r,canos(c));
    b=length(g-vec3(BX,BY-.35,-2.5))-.75; if(b>.4) U(r,b,63.); else junta(r,corpo(g));
    vec3 u=uDir(g); b=length(u-vec3(0.,-.15,.1))-.72; if(b<.35) b=maoCabo(u,.128,false)*.92;
    junta(r,comBraco(uQuem,b,g,PD+vec3(.33,.06,.46),vec3(.86,-2.95,-1.15),false));
    if(uPasso==0) {
      u=uEsq(p); b=length(u-vec3(0.,-.15,.1))-.80; if(b<.35) b=maoCabo(u,.190,true)*.92;
      junta(r,comBraco(uQuem,b,p,PE+vec3(-.37,-.49,.07),vec3(-.50,-2.95,-1.85),true));
    }
  }
  if(TEM(MAO)) {
    // z 0 e a boca das camaras. Com um cartucho so, o da direita ja entrou
    vec3 c=emCano(emArma(p))-vec3(BX,BY,-2.98);
    for(int i=0;i<uCheios;i++) junta(r,cartucho(c-vec3(i==0?-.101:.101,0.,.36)));
    vec3 l=toMao(c,vec3(.30,.165,.20),vec3(.95,.02,.22),vec3(0.,1.,0.),1.,1.);
    float b=length(l-vec3(.25,0.,0.))-.95; if(b<.35) b=maoPoe(l)*.92;
    junta(r,comBraco(uQuem,b,c,vec3(-1.10,.10,-.14),vec3(-2.00,-2.95,.50),true));
  }
  // os que ja entraram: so o latao aparece, na boca de cada camara. O da direita entra primeiro
  if(TEM(DENTRO)) { vec3 c=emCano(emArma(p))-vec3(BX,BY,-2.98); for(int i=0;i<uCheios;i++) junta(r,cartucho(c-vec3(i==0?.101:-.101,0.,.006))); }
  // um cartucho solto, deitado, para cair girando
  if(TEM(CARTUCHO)) { vec3 q=p-vec3(0.,0.,-3.); junta(r,cartucho(vec3(q.y,q.z,q.x)+vec3(0.,0.,-.24))); }
  return r;
}

// 0 a lampada da maca, atras de quem atira. 1 e 2 brancas, la de fora, pela esquerda e pela direita: no jogo ganham a cor do giroflex,
// do farol de quem persegue e do poste. 3 a geral. 4 o clarao do tiro, na boca dos canos
vec4 LP(int i) {
  return i==0?vec4(-1.5,2.7,2.4,.7): i==1?vec4(-4.4,.5,-8.6,1.1): i==2?vec4(4.4,.5,-8.6,1.1): i==3?vec4(-.6,3.4,.6,1.6): vec4(BX,BY+.05,-6.10,.20);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.76,.50)*62.: i==1?vec3(118.): i==2?vec3(118.): i==3?vec3(.66,.52,.95)*40.: vec3(1.,.62,.26)*26.;
}
Mat material(vec3 p,vec3 n,int i) {
  Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.); float pint=fbm(p*3.1),fino=fbm(p*12.);
  if(i==60){ m.a=vec3(.30,.33,.44)*(.85+.3*fino); m.me=1.; m.ro=.29; }
  else if(i==61||i==65){ m.a=vec3(.86,.56,.20)*(.9+.2*fino); m.me=1.; m.ro=.30; }
  else if(i==62) {
    vec3 q=p-vec3(BX,BY,0.); float v=vn(vec3(q.x*16.+2.*vn(q*3.),q.y*16.,q.z*2.2));
    m.a=mix(vec3(.170,.062,.026),vec3(.360,.150,.060),v)*(.85+.3*pint); m.ro=.40; m.f0=.05;
  }
  // aco temperado: manchas quentes e frias
  else if(i==63){ m.a=mix(vec3(.62,.60,.62),vec3(.44,.50,.66),smoothstep(.40,.62,fbm(p*7.)))*(.9+.2*fino); m.me=1.; m.ro=.285; }
  else if(i==64){ m.a=vec3(.62,.030,.030)*(.9+.2*fino); m.ro=.36; m.f0=.05; }
  else if(i==90){ m.a=vec3(.135,.118,.250)*(.82+.36*pint); m.ro=.55; m.f0=.045; }
  else if(i==91){ m.a=mix(vec3(.105,.100,.215),vec3(.070,.120,.185),smoothstep(-1.2,1.2,p.y))*(.80+.4*pint); m.ro=.5; m.f0=.045; }
  else if(i==111){ m.a=vec3(.55,.58,.66); m.me=1.; m.ro=.34; }
  else if(i==116){ m.a=vec3(.030,.022,.040); m.ro=.55; }
  else if(i==119){ m.a=vec3(.66,.36,.075)*(.8+.4*fino); m.ro=.7; }
  else if(i==123) matMao(2,false,0,pint,m);
  else if(i>=130&&i<=132) matMao(uQuem,true,i-130,pint,m); else if(i>=120&&i<=122) matMao(uQuem,false,i-120,pint,m);
  return m;
}
#define LONGE 16.
#define ZERO_SEMPRE false
#define VAZIO 0.
#define FUNDO vec3(.045,.032,.070)
int grupo(int k) {
  return k==90||k==91||k==111||k==116||k==119?PORTAS: k==64||k==65?MAO|CARTUCHO|DENTRO: k>=120&&k<=123?ARMA|MAO: ARMA;
}
int luzDe(int id){ return 4; }
bool brilhaEReflete(int id){ return true; }
float realce(int id){ return id==60||id==63?.7:.4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd){ ro=vec3(0.); rd=normalize(vec3(uv.x*360.,uv.y*360.-30.,-760.)); }
