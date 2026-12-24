// A caixinha do rastreador no esconderijo, e as maos que apertam os botoes. 100 pixels valem 1, com o meio da tela em (0, 0).
#define LUGAR 1
#define CORPO 2          // a caixa, sem botoes nem trava
#define BOTAO 4          // um dos quatro botoes: uBotao diz qual
#define TRAVA 8          // a garra com os quatro dentes
#define MAO_E 16
#define MAO_D 32
uniform int uBotao, uQuem, uLugar;       // uLugar: 0 embaixo da maca, 1 armario, 2 porta de tras, 3 embaixo do banco, 4 atras do mapa

// Com fogo.glsl antes, o mesmo lugar pegando fogo, sem a caixinha. O chicote de fios passa na frente, e as chamas nascem em cinco pontos
// dele, que caem embaixo de TELA_FOGO.labaredas
#ifdef FOGO
const int uFogo=1;
#else
const int uFogo=0;
#endif
const float FZ=-.55, PASSO=1.642;
float fioY(float x){ return -1.443-.188*cos(3.14159*x/PASSO); }
const vec3 DEDO_E=vec3(-1.62,-.40,.66), DEDO_D=vec3(1.42,-1.72,.66);
vec3 maoEm(vec3 p,bool dir) {
  return dir?toMao(p,DEDO_D,vec3(-.80,.52,-.30),vec3(.25,.55,.80),2.15,1.):toMao(p,DEDO_E,vec3(.86,.42,-.30),vec3(-.25,.55,.80),2.15,-1.);
}
// material da mao: 120 mao, 121 punho ou manga, 122 pulseira
vec2 mao(vec3 p,bool dir) {
  vec2 r=vec2(1e3,0.);
  vec3 l=maoEm(p,dir);
  float k=2.15;
  if(length(l-vec3(.1,0,0))>1.9&&l.x>-.4) { return vec2((length(l-vec3(.1,0,0))-1.6)*k,120.); }
  bool nua=uQuem==2&&!dir; U(r,maoAponta(l,nua)*k*.92,120.);
  vec3 a=vec3(-.40,.0,-.01),b=vec3(-2.9,-.25,-.12);
  float br=rc(l,a,b,nua?.126:.150,nua?.185:.235);
  if(uQuem!=2) br+=.012*sin(l.x*15.+2.*vn(l*4.));
  U(r,br*k*.9,121.);
  if(nua) U(r,(rc(l,vec3(-.52,.0,-.01),vec3(-.60,-.005,-.012),.150,.152))*k,122.);
  if(uQuem==2&&dir) U(r,(rc(l,vec3(-.98,-.05,-.03),vec3(-1.06,-.06,-.035),.225,.232))*k,121.);
  return r; }

float cil2(vec3 q,float R,float h,float k){ vec2 d=vec2(length(q.xy)-R,abs(q.z)-h)+k; return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
vec2 maca(vec3 p){ vec2 r=vec2(1e3,0.); U(r,p.y+3.05,110.); U(r,p.z+4.6,112.);
  { float x=p.x+1.0; x-=2.2*floor(x/2.2+.5); U(r,rbox(vec3(x,p.y-.6,p.z+4.55),vec3(.95,1.75,.09),.08),112.); }
  // embaixo do colchao: lona, trilho e barra da frente
  { float c=rbox(p-vec3(0,3.72,-1.2),vec3(9.,.62,1.9),.16)+.03*sin(p.x*2.1)+.02*sin(p.x*5.3+p.z*3.); U(r,c*.9,114.); }
  U(r,rc(p,vec3(-9.,2.66,.18),vec3(9.,2.66,.18),.155,.155),111.);
  for(int i=0;i<2;i++) {
    vec3 q=p-vec3(i==0?-3.95:3.95,2.70,.20); U(r,rbox(q,vec3(.27,.30,.22),.07),115.);
    U(r,cil2(q-vec3(0,0,.20),.085,.05,.02),111.);
  }
  // pernas em X, a barra de baixo e os rodizios
  {
    vec3 a=vec3(abs(p.x),p.y,p.z); U(r,rc(a,vec3(5.9,2.7,-1.15),vec3(.0,-1.95,-1.15),.115,.115),111.);
    U(r,rc(a,vec3(5.9,2.7,-2.6),vec3(.0,-1.95,-2.6),.10,.10),111.);
    U(r,rbox(p-vec3(0,-1.98,-1.15),vec3(9.,.10,.10),.05),111.);
    vec3 c=a-vec3(4.45,-2.60,-1.05); U(r,cil2(c.zyx,.42,.13,.05),116.);
    U(r,cil2(c.zyx-vec3(0,0,.0),.15,.16,.03),111.); U(r,rbox(c-vec3(0,.34,0),vec3(.20,.24,.18),.05),115.);
  }
  // as pernas de quem opera, do outro lado
  for(int i=0;i<2;i++) {
    vec3 q=p-vec3(i==0?2.75:3.95,0.,-3.1);
    float c=rc(q,vec3(.05,4.,0),vec3(0,-2.45,0),.44,.36)+.02*sin(q.y*6.+q.x*4.); U(r,c*.9,117.);
    vec3 s=q-vec3(.18,-2.78,.25);
    U(r,smax(smin(ell(s,vec3(.44,.26,.30)),ell(s-vec3(.30,-.06,.05),vec3(.42,.20,.27)),.14),-(s.y+.24),.03),118.);
  }
  // uma correia solta, notas no piso
  { vec3 q=p-vec3(5.15,0.,.35); float w=.16*sin(q.y*2.3+.6); U(r,max(rbox(q-vec3(w,1.35,0),vec3(.13,1.35,.035),.02),-1.)*.75,119.); }
  for(int i=0;i<3;i++) {
    vec3 q=p-(i==0?vec3(-2.7,-3.0,1.2):i==1?vec3(-4.6,-3.0,.4):vec3(3.2,-3.0,1.6));
    q.xz=rot(i==0?.3:i==1?-.5:.8)*q.xz; q.y-=.05*q.x*q.x; U(r,rbox(q,vec3(.50,.018,.24),.01),123.);
  }
  return r; }

// ---------- os outros esconderijos ----------
// frasco com tampa verde, de pe na prateleira
void frasco(inout vec2 r,vec3 p,float alto) {
  U(r,rbox(p-vec3(0,alto*.5,0),vec3(.34,alto*.5,.24),.10),95.);
  U(r,cil2((p-vec3(0,alto+.13,0)).xzy,.20,.14,.04),96.);
}
// entre duas prateleiras; o elastico que segura as coisas passa por tras da caixinha
vec2 armario(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.y,p.z);
  U(r,p.z+1.75,112.); U(r,rbox(a-vec3(6.05,0.,-.35),vec3(.34,9.,1.45),.07),90.);
  U(r,rbox(p-vec3(0,3.05,-.45),vec3(6.,.16,1.35),.05),90.); U(r,rbox(p-vec3(0,-2.85,-.45),vec3(6.,.16,1.35),.05),90.);
  if(uFogo==0) { float cai=.16*cos(p.x*.26); U(r,rc(vec3(p.x,p.y+.95+cai,p.z),vec3(-6.,0.,-.62),vec3(6.,0.,-.62),.085,.085)*.9,119.); }
  for(int i=0;i<3;i++) { vec3 b=a-vec3(5.68,i==0?2.05:i==1?-.95:-2.05,1.02); U(r,cil2(b,.09,.05,.02),111.); }
  // galao vermelho com o rotulo da gota
  if(uFogo==0) { vec3 g=p-vec3(-4.15,-1.66,-.85); U(r,smax(rbox(g,vec3(.98,1.02,.55),.20),-rc(g,vec3(.30,.62,-1.),vec3(.30,.62,1.),.20,.20),.08),94.);
  U(r,rbox(g-vec3(-.45,1.12,0),vec3(.24,.16,.24),.06),116.); U(r,rbox(g-vec3(0,-.25,.55),vec3(.50,.46,.02),.02),97.); }
  float z=uFogo==1?-1.28:-.95; frasco(r,p-vec3(3.35,-2.68,z),1.25); frasco(r,p-vec3(4.25,-2.68,z+.15),1.05); frasco(r,p-vec3(5.05,-2.68,z-.05),1.35);
  if(uFogo==1) { frasco(r,p-vec3(-4.55,-2.68,z),1.30); frasco(r,p-vec3(-3.70,-2.68,z+.10),1.10); }
  // rolos de atadura na prateleira de cima
  for(int i=0;i<2;i++) { vec3 q=p-vec3(i==0?-3.7:4.3,3.21+.42,-.2); U(r,max(cil2(q.xzy,.44,.40,.05),-cil2(q.xzy,.13,.60,.02)),97.); }
  return r;
}
// a porta de tras por dentro: duas folhas com frisos, a borracha no meio, a barra de abrir e a beira das janelas com fita
vec2 traseira(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 q=vec3(p.x<3.05?p.x+.35:p.x-6.45,p.y,p.z); q.x=abs(q.x);
  float f=p.z+1.15; f=smax(f,-rbox(vec3(q.x,p.y+.55,p.z+1.15),vec3(2.55,2.05,.16),.22),.05); U(r,f,91.);
  for(int i=0;i<3;i++) U(r,rbox(vec3(q.x,p.y+.55-float(i-1)*1.25,p.z+1.30),vec3(2.15,.20,.12),.10),91.);
  U(r,rc(p,vec3(3.05,-6.,-1.05),vec3(3.05,6.,-1.05),.13,.13),116.);
  // janelas
  U(r,rbox(vec3(q.x,p.y-3.55,p.z+1.10),vec3(2.25,1.05,.05),.05),98.);
  {
    float m=rbox(vec3(q.x,p.y-3.55,p.z+1.05),vec3(2.50,1.30,.12),.10);
    m=smax(m,-rbox(vec3(q.x,p.y-3.55,p.z+1.0),vec3(2.20,1.00,.60),.10),.04); U(r,m,116.);
  }
  U(r,rbox((p-vec3(-2.35,2.42,-.90))*mat3(.82,.57,0.,-.57,.82,0.,0.,0.,1.),vec3(.62,.17,.012),.008),97.);
  // a barra laranja e o trinco
  if(uFogo==0) {
    U(r,rc(p,vec3(4.75,-1.75,-.45),vec3(4.75,1.15,-.45),.14,.14),119.);
    U(r,rbox(p-vec3(4.75,1.25,-.75),vec3(.24,.17,.45),.06),111.);
    U(r,rbox(p-vec3(4.75,-1.85,-.75),vec3(.24,.17,.45),.06),111.);
  }
  U(r,rbox(p-vec3(3.62,-.35,-.92),vec3(.30,.62,.16),.07),111.); U(r,rc(p,vec3(3.62,-.35,-.72),vec3(3.62,.55,-.55),.09,.07),111.);
  U(r,p.y+3.35,110.); return r;
}
// embaixo do banco da cabine: estofado em cima, molas, tubos e o piso
vec2 banco(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.y,p.z); U(r,p.y+3.05,110.); U(r,p.z+3.4,112.);
  float e=rbox(p-vec3(0,4.0,-.9),vec3(8.,1.05,2.1),.45); e=smin(e,rbox(p-vec3(0,3.35,.75),vec3(8.,.55,.45),.35),.25);
  e+=.035*smoothstep(.10,.0,abs(abs(mod(p.x+1.6,3.2)-1.6)-.02)); U(r,e*.85,93.);
  U(r,rc(p,vec3(-9.,2.60,-.35),vec3(9.,2.60,-.35),.13,.13),111.);
  for(int i=0;i<2;i++) {
    float z=i==0?-.35:-2.4; U(r,rc(a,vec3(5.1,2.6,z),vec3(4.6,-3.0,z),.13,.13),111.);
    U(r,rbox(a-vec3(4.6,-2.98,z),vec3(.42,.07,.30),.04),115.);
  }
  U(r,rc(a,vec3(4.75,-1.35,-.35),vec3(4.75,-1.35,-2.4),.10,.10),111.);
  {
    float x=mod(p.x+.45,.9)-.45;
    float m=length(vec2(length(vec2(x,p.z+1.5))-.24,mod(p.y,.20)-.10))-.035;
    U(r,max(m,abs(p.y-2.62)-.34)*.7,111.);
  }
  // extintor deitado no fundo e notas no piso
  { vec3 q=p-vec3(-3.4,-2.45,-1.9); U(r,cil2(q.zyx,.52,1.05,.22),94.); U(r,cil2((q-vec3(1.25,0,0)).zyx,.18,.22,.05),116.); }
  { vec3 q=p-vec3(3.5,-3.0,1.2); q.xz=rot(.5)*q.xz; q.y-=.05*q.x*q.x; U(r,rbox(q,vec3(.50,.018,.24),.01),123.); }
  return r;
}
// a caixa de fusiveis, aberta, com os fios que descem dela
void painel(inout vec2 r,vec3 p) {
  vec3 q=p-vec3(-2.35,1.95,-1.12); float c=rbox(q,vec3(1.45,.86,.24),.08); c=smax(c,-rbox(q-vec3(0.,0.,.22),vec3(1.30,.72,.20),.05),.03); U(r,c,115.);
  if(c<.6) {
    vec2 g=vec2(clamp(floor(q.x/.46+.5),-2.,2.)*.46,q.y>0.?.32:-.30); U(r,rbox(q-vec3(g,.06),vec3(.155,.20,.10),.04),86.);
    U(r,rbox(q-vec3(0.,.01,.04),vec3(1.24,.035,.03),.02),111.);
  }
  { vec3 t=q-vec3(1.47,0.,.24); t.xz=rot(.62)*t.xz; U(r,rbox(t-vec3(1.38,0.,0.),vec3(1.38,.84,.045),.04),115.); }
  for(int i=0;i<3;i++) {
    float k=float(i),b=-3.0+1.35*k,t=clamp((p.y-fioY(b))/(1.20-fioY(b)),0.,1.),w=t*t*(3.-2.*t);
    U(r,(length(p-vec3(mix(b,-2.75+.34*k,w),mix(fioY(b),1.20,t),mix(FZ-.10,-1.0,w)))-.062)*.75,i==0?119.:i==1?94.:116.);
  }
  { vec3 s=p-vec3(2.9,1.55,-1.32); for(int i=0;i<4;i++) U(r,rbox(s-vec3(0.,.45-.30*float(i),0.),vec3(.95,.060,.10),.04),116.); U(r,rbox(s,vec3(1.12,.72,.05),.05),115.); }
  U(r,p.y+3.7,110.);
}
// atras do mapa: a folha dobrada para cima, presa com fita, e os fios que passam no painel
vec2 atrasDoMapa(vec3 p) {
  vec2 r=vec2(1e3,0.); U(r,p.z+1.35,112.);
  { float x=p.x+2.1; x-=4.2*floor(x/4.2+.5); U(r,rbox(vec3(x,p.y+.2,p.z+1.30),vec3(1.95,3.1,.10),.10),112.); }
  if(uFogo==1) { painel(r,p); return r; }
  float dobra=smoothstep(2.35,1.35,p.y+.10*p.x*.2), z=-.98+1.05*dobra*dobra+.04*sin(p.x*1.1+1.)*(1.-dobra);
  { float d=max(abs(p.z-z)-.018,max(abs(p.x+.25)-4.75,max(1.42+.05*sin(p.x*1.7)-p.y,p.y-6.))); U(r,d*.55,92.); }
  U(r,rbox((p-vec3(-4.75,3.05,-.88))*mat3(.70,.71,0.,-.71,.70,0.,0.,0.,1.),vec3(.55,.16,.012),.008),97.);
  U(r,rbox((p-vec3(4.30,3.10,-.88))*mat3(.76,-.65,0.,.65,.76,0.,0.,0.,1.),vec3(.55,.16,.012),.008),97.);
  // fios
  for(int i=0;i<3;i++) {
    float k=float(i),y=-1.35-.34*k+.13*sin(p.x*(.7+.12*k)+k*2.);
    U(r,(length(vec2(p.y-y,p.z+1.12))-.065)*.8,i==0?119.:i==1?94.:116.);
  }
  for(int i=0;i<2;i++) U(r,rbox(p-vec3(i==0?-4.4:4.6,-1.68,-1.08),vec3(.13,.62,.10),.04),111.);
  U(r,p.y+3.7,110.); return r;
}
vec2 lugar(vec3 p){ return uLugar==1?armario(p): uLugar==2?traseira(p): uLugar==3?banco(p): uLugar==4?atrasDoMapa(p): maca(p); }

// o chicote: cinco fios torcidos, com uma fita e uma abracadeira nos pontos altos
void fiacao(inout vec2 r,vec3 p) {
  vec3 q=vec3(p.x,p.y-fioY(p.x),p.z-FZ); float b=length(q.yz)-.24; if(b>.3) { U(r,b*.9,87.); return; }
  for(int i=0;i<5;i++) { float a=float(i)*1.2566+p.x*1.15+.5*sin(p.x*2.3+float(i)); U(r,(length(q.yz-.125*vec2(cos(a),sin(a)))-.078)*.85,80.+float(i)); }
}
void presilhas(inout vec2 r,vec3 p) {
  float k=clamp(floor((p.x/PASSO+1.)*.5),-2.,1.)*2.+1.; vec3 q=p-vec3(k*PASSO,fioY(PASSO),FZ);
  U(r,smax(abs(length(q.yz)-.255)-.030,abs(q.x)-.13,.02),111.); U(r,rbox(q-vec3(0.,.12,-.75),vec3(.11,.085,.60),.03),111.); U(r,length(q-vec3(0.,.28,.05))-.055,116.);
}
// a fuligem que sobe de cada chama pela parede
float fuligem(vec3 p) {
  float s=0.;
  for(int i=0;i<5;i++) {
    float x=(float(i)-2.)*PASSO,y=p.y-fioY(x),w=.42+.26*max(y,0.);
    s=max(s,exp(-pow((p.x-x+.16*sin(y*1.7+float(i)*2.))/w,2.))*smoothstep(-.5,.3,y)*smoothstep(5.,1.4,y));
  }
  return s;
}

vec2 map(vec3 p){ vec2 r=vec2(1e3,0.);
  if(TEM(LUGAR)) r=lugar(p);
#ifdef FOGO
  fiacao(r,p); presilhas(r,p);
#endif
#ifndef FOGO
  { int k=(TEM(CORPO)?1:0)|(TEM(BOTAO)?2:0)|(TEM(TRAVA)?4:0); if(k>0){ vec2 b=caixa(p-vec3(0.,-.48,0.),k,uBotao); if(b.x<r.x) r=b; } }
  if(TEM(MAO_E)){ vec2 m=mao(p,false); if(m.x<r.x) r=m; }
  if(TEM(MAO_D)){ vec2 m=mao(p,true); if(m.x<r.x) r=vec2(m.x,m.y+10.); }
#endif
  return r; }

// 0 a lampada da maca, que chega por cima; 1 vermelho e 2 azul da policia; 3 a geral roxa; 4 a luz do bipe
vec4 LP(int i) {
  // com fogo, a luz 4 sao as cinco chamas: cada amostra pega uma
  if(i==4&&uFogo==1) { float x=(floor(rnd()*5.)-2.)*PASSO; return vec4(x,fioY(x)+.62,FZ+.20,.30); }
  return i==0?vec4(-2.6,5.6,5.4,.7): i==1?vec4(-7.5,1.5,1.8,.6): i==2?vec4(7.5,1.5,1.8,.6): i==3?vec4(2.5,3.2,8.5,1.3): vec4(-1.53,1.14,1.30,.12);
}
vec3 LC(int i) {
  if(i==4&&uFogo==1) return vec3(1.,.44,.13)*20.;
  return i==0?vec3(1.,.78,.54)*62.: i==1?vec3(1.,.12,.07)*26.: i==2?vec3(.10,.34,1.)*30.: i==3?vec3(.62,.48,.95)*62.: vec3(1.,.10,.05)*4.6;
}
Mat material(vec3 p,vec3 n,int i){ Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.); float pint=fbm(p*1.7),fino=fbm(p*6.);
#ifndef FOGO
  if(matCaixa(i,p,fino,m)) return m;
#endif
  if(i==110) {
    {
      float b=p.x*.95+.02*p.z;
      vec2 pl=vec2(floor(b),floor(p.z*.22+h31(vec3(floor(b),1.,2.))*3.));
      m.a=mix(vec3(.205,.095,.060),vec3(.270,.135,.085),h31(vec3(pl,4.)))*(.66+.6*vn(vec3(p.x*10.,1.,p.z*1.2)))*mix(.28,1.,smoothstep(.0,.035,.5-abs(fract(b)-.5)));
      m.ro=.55; m.f0=.045;
      float go=smoothstep(.26,.22,length((p.xz-vec2(-1.7,1.3))*vec2(1.,2.)))+smoothstep(.12,.09,length((p.xz-vec2(-1.2,1.9))*vec2(1.,1.8)));
      if(go>0.) { m.a=mix(m.a,vec3(.33,.02,.02),min(go,1.)); m.ro=.2; }
    }
  }
  else if(i==111){ m.a=vec3(.55,.58,.66); m.me=1.; m.ro=.30; }
  else if(i==112){ m.a=vec3(.075,.044,.100)*(.8+.4*pint); m.ro=.8; }
  else if(i==114){ m.a=vec3(.060,.125,.205)*(.80+.4*pint); m.ro=.7; }
  else if(i==115){ m.a=vec3(.155,.180,.240)*(.85+.3*fino); m.ro=.45; m.f0=.05; }
  else if(i==116){ m.a=vec3(.030,.022,.040); m.ro=.6; }
  else if(i==117){ m.a=vec3(.135,.115,.200)*(.8+.4*pint); m.ro=.9; }
  else if(i==118){ m.a=vec3(.62,.58,.55); m.ro=.7; }
  else if(i==90){ m.a=vec3(.150,.145,.330)*(.82+.36*pint); m.ro=.5; m.f0=.045; }
  else if(i==91){ m.a=mix(vec3(.105,.100,.215),vec3(.070,.120,.185),smoothstep(-3.,3.5,p.y))*(.80+.4*pint); m.ro=.55; m.f0=.045; }
  else if(i==92) { // o mapa: ruas claras, um parque, e o caminho da fuga tracejado
    vec2 q=p.xy*vec2(.62,.70)+vec2(.13*p.y,0.); m.a=vec3(.60,.53,.40)*(.88+.24*fino); vec2 g=abs(fract(q*1.15+.10*sin(q.yx*2.1))-.5);
    m.a=mix(m.a,vec3(.74,.70,.60),smoothstep(.055,.035,min(g.x,g.y)));
    m.a=mix(m.a,vec3(.33,.42,.22),smoothstep(.62,.55,length((q-vec2(-1.7,1.9))*vec2(.8,1.2)))*.8);
    float rota=abs(q.y-1.55-.42*sin(q.x*1.15+.4));
    m.a=mix(m.a,vec3(.56,.05,.04),smoothstep(.055,.040,rota)*step(.42,fract(q.x*2.1))); m.ro=.85;
  }
  else if(i==93){ m.a=vec3(.36,.045,.075)*(.78+.45*pint); m.ro=.55; m.f0=.045; }
  else if(i==94){ m.a=vec3(.46,.030,.035)*(.85+.3*fino); m.ro=.38; m.f0=.05; }
  else if(i==95){ m.a=vec3(.085,.075,.170)*(.85+.3*fino); m.ro=.25; m.f0=.05; }
  else if(i==96){ m.a=vec3(.10,.42,.21); m.ro=.4; }
  else if(i==97) { // pano, fita e o rotulo do galao, com a gota
    m.a=vec3(.60,.57,.55)*(.86+.28*fino); m.ro=.85; vec2 g=p.xy-vec2(-4.15,-1.98);
    if(uLugar==1&&abs(g.x)<.6&&abs(g.y)<.5) {
      g.y+=.03;
      float d=length(vec2(g.x,min(g.y,0.)+max(g.y,0.)*.55))-.17*(1.-smoothstep(0.,.42,g.y));
      if(d<0.&&g.y<.34) m.a=vec3(.45,.02,.03);
    }
  }
  // vidro tapado com papel
  else if(i==98){ m.a=mix(vec3(.30,.085,.060),vec3(.10,.045,.085),smoothstep(3.6,2.5,p.y))*(.85+.3*pint); m.ro=.6; }
  else if(i==119){ m.a=vec3(.66,.36,.075)*(.8+.4*fino); m.ro=.8; }
  else if(i==123){ m.a=vec3(.24,.44,.22)*(.8+.4*fino); if(abs(fract(p.x*3.)-.5)<.06) m.a=vec3(.7,.7,.55); m.ro=.85; }
  else if(i==86) { float c=h31(vec3(floor((p.x+2.35)/.46+.5),step(1.95,p.y),3.)); m.a=c<.3?vec3(.62,.06,.05):c<.6?vec3(.72,.46,.06):c<.85?vec3(.07,.24,.58):vec3(.10,.42,.21); m.ro=.35; m.f0=.05; }
  else if(i>=80&&i<=84) { // os fios: inteiros longe das chamas, carvao em brasa embaixo delas
    float d=abs(p.x/PASSO-floor(p.x/PASSO+.5))*PASSO,q=1.-smoothstep(.30,.72,d+.16*(vn(p*5.)-.5));
    m.a=i==80?vec3(.62,.40,.05):i==81?vec3(.50,.035,.035):i==82?vec3(.05,.14,.36):i==83?vec3(.055,.045,.070):vec3(.34,.33,.36);
    m.a=mix(m.a*(.85+.3*fino),vec3(.014,.011,.013),q); m.ro=mix(.38,.9,q); m.f0=.05; m.em=vec3(1.,.22,.035)*1.1*q*smoothstep(.56,.80,vn(p*vec3(5.,11.,11.)));
  }
#ifndef FOGO
  else if(i>=130) matMao(uQuem,true,i-130,pint,m); else if(i>=120&&i<=122) matMao(uQuem,false,i-120,pint,m);
#endif
  if(uFogo==1&&(i==90||i==91||i==112||i==115||i==116||i==98)) { float s=fuligem(p); m.a*=mix(1.,.20,s); m.ro=mix(m.ro,.9,s); }
  return m; }
#define LONGE 34.
#define ZERO_SEMPRE false
#define PULA(i,p,w) if(i==4&&length(p-vec3(-1.53,1.14,.50))<.30) continue;
int grupo(int k) {
  return k>=130?MAO_D: k>=120&&k<=122?MAO_E: k==103?BOTAO: k==104||k==105||k==109||k==124?TRAVA: k==100||k==101||k==102||k==107||k==108?CORPO: 0;
}
int luzDe(int id){ return 4; }
bool brilhaEReflete(int id){ return true; }
float realce(int id){ return .4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  ro=vec3(0.,.9,11.);
  vec3 f=normalize(vec3(0.,-.05,0.)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  rd=normalize(f*3.07+r*uv.x+u*uv.y);
}
