// O extintor nas maos de quem apaga: o cilindro pendurado na esquerda, que aperta a alavanca, e a mangueira na direita, com o bico para a
// frente. A mesma camera da caixinha: 100 pixels valem 1, com o meio da tela em (0, 0).
#define CORPO 1
#define BICO 2
uniform int uQuem;
uniform float uAperta;                 // a alavanca: 0 solta, 1 apertada
const vec3 PONTA=vec3(1.90,-1.50,.60), PUNHO=vec3(3.00,-2.25,2.60);      // a boca do bico e a mao que segura

// ---------- a mangueira na mao direita ----------
vec2 bico(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 d=normalize(PONTA-PUNHO); float L=length(PONTA-PUNHO),t=dot(p-PUNHO,d),R=length(p-PUNHO-d*t);
  // o cone preto, oco, com o aro na boca
  float s=smoothstep(.95,L,t),c=max(R-mix(.21,.52,s),abs(t-(L+.95)*.5)-(L-.95)*.5); c=smax(c,-max(R-mix(.13,.45,s),1.25-t),.02);
  U(r,c*.9,49.); U(r,length(vec2(R-.505,t-L+.02))-.055,49.);
  // a luva vermelha onde ele entra na mangueira, e o cabo por dentro da mao
  U(r,smax(R-.235,abs(t-.84)-.13,.03),48.); U(r,length(vec2(R-.225,t-.98))-.040,9.);
  U(r,rc(p,PUNHO+d*.75,PUNHO-d*.62,.150,.140),45.);
  // a mangueira desce e some embaixo da tela
  vec3 a=PUNHO-d*.62,b=a+vec3(.02,-.75,.55),e=b+vec3(-.75,-2.6,.35);
  float m=rc(p,a,b,.140,.130); m=smin(m,rc(p,b,e,.130,.130),.10); m+=.010*sin((p.y+p.z*.4)*34.);
  U(r,m*.9,45.);
  return r;
}
// a mao fechada na mangueira, com o polegar para o lado do bico
vec2 maoDoBico(vec3 p) {
  const float K=1.95; vec3 d=normalize(PONTA-PUNHO);
  vec3 u=noCabo(p,PUNHO,d,vec3(-.62,.50,.60),1.)/K;
  float b=length(u-vec3(0.,-.15,.1))-.72; if(b<.35) b=maoCabo(u,.085,false)*.92;
  // o antebraco vai embora pelo canto de baixo
  vec2 r=comBraco(uQuem,b,(p-PUNHO)/K,vec3(.36,-.30,.20),vec3(1.05,-2.6,1.05),false); r.x*=K; return r;
}

// ---------- o cilindro ----------
const vec3 TOPO=vec3(-4.45,-1.30,1.70);
vec3 noCorpo(vec3 p){ vec3 q=p-TOPO; q.xy=rot(.46)*q.xy; q.yz=rot(.12)*q.yz; return q; }
vec2 corpo(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 q=noCorpo(p); float R=length(q.xz);
  // o cilindro com o ombro redondo, e a faixa clara
  float c=smax(R-.92,abs(q.y+3.05)-2.30,.42); U(r,c,47.);
  U(r,smax(R-.26,abs(q.y+.62)-.22,.05),9.); U(r,smax(R-.32,abs(q.y+.50)-.05,.02),9.);
  // o corpo da valvula, a alca de carregar e a alavanca
  U(r,rbox(q-vec3(0.,-.22,0.),vec3(.23,.24,.21),.07),9.);
  U(r,rbox(q-vec3(.70,-.12,0.),vec3(1.06,.055,.17),.05),45.);
  { vec3 v=q-vec3(-.10,.06,0.); v.xy=rot(.24-.20*uAperta)*v.xy; U(r,rbox(v-vec3(.82,.05,0.),vec3(1.04,.050,.15),.045),48.); }
  // o relogio de pressao, com o ponteiro no verde
  { vec3 g=q-vec3(-.02,-.30,.30); U(r,smax(length(g.xy)-.17,abs(g.z)-.06,.03),9.); U(r,smax(length(g.xy)-.135,abs(g.z-.05)-.02,.01),46.); }
  // de onde sai a mangueira
  U(r,rc(q,vec3(.10,-.36,.10),vec3(.32,-.52,.32),.10,.13),9.);
  { vec3 a=vec3(.30,-.50,.30),b=vec3(.86,-1.10,.72),e=vec3(1.10,-4.6,.62); float m=smin(rc(q,a,b,.140,.130),rc(q,b,e,.130,.130),.25); U(r,(m+.010*sin(q.y*34.))*.9,45.); }
  return r;
}
vec2 maoDoCorpo(vec3 p) {
  const float K=1.95; vec3 q=noCorpo(p),A=vec3(.46,.02+.05*(1.-uAperta),0.);
  vec3 u=noCabo(q,A,vec3(1.,0.,0.),vec3(.25,.30,-.90),-1.)/K;
  float b=length(u-vec3(0.,-.15,.1))-.72; if(b<.35) b=maoCabo(u,.085+.022*(1.-uAperta),false)*.92;
  vec2 r=comBraco(uQuem,b,(q-A)/K,vec3(-.14,-.18,.60),vec3(-1.55,-1.9,1.75),true); r.x*=K; return r;
}

vec2 map(vec3 p) {
  vec2 r=vec2(1e3,0.);
  if(TEM(BICO)) { r=bico(p); vec2 m=maoDoBico(p); if(m.x<r.x) r=m; }
  if(TEM(CORPO)) { vec2 c=corpo(p); if(c.x<r.x) r=c; c=maoDoCorpo(p); if(c.x<r.x) r=c; }
  return r;
}

// 0 a lampada da maca, 1 vermelho e 2 azul da policia, 3 a geral roxa, 4 o fogo, na frente de quem apaga
vec4 LP(int i) {
  return i==0?vec4(-2.6,5.6,7.4,.7): i==1?vec4(-8.5,1.5,3.8,.6): i==2?vec4(8.5,1.5,3.8,.6): i==3?vec4(2.5,3.6,10.5,1.3): vec4(-.2,.4,-.4,.9);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.78,.54)*62.: i==1?vec3(1.,.12,.07)*26.: i==2?vec3(.10,.34,1.)*30.: i==3?vec3(.62,.48,.95)*62.: vec3(1.,.46,.15)*30.;
}
Mat material(vec3 p,vec3 n,int i) {
  Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.); float pint=fbm(p*1.7),fino=fbm(p*6.);
  if(i==9){ m.a=vec3(.55,.58,.66); m.me=1.; m.ro=.28; }
  else if(i==45){ m.a=vec3(.032,.026,.044)*(.8+.4*fino); m.ro=.45; m.f0=.05; }
  else if(i==46) {
    vec2 g=(noCorpo(p)-vec3(-.02,-.30,.30)).xy; m.a=vec3(.70,.66,.58); m.ro=.4; float a=atan(g.x,g.y),R=length(g);
    if(R>.075&&R<.118) m.a=a>-.5&&a<1.1?vec3(.10,.50,.20):vec3(.62,.05,.04);
    if(abs(dot(g,vec2(.96,-.28)))<.012&&dot(g,vec2(.28,.96))>-.02) m.a=vec3(.02);
  }
  else if(i==47) {
    vec3 q=noCorpo(p); m.a=vec3(.60,.040,.034)*(.86+.28*fino); m.ro=.30; m.f0=.05;
    if(p.x<0.&&abs(q.y+2.35)<.40) m.a=vec3(.70,.64,.54)*(.9+.2*fino);
  }
  else if(i==49){ m.a=vec3(.085,.080,.115)*(.8+.4*fino); m.ro=.36; m.f0=.06; }
  else if(i==48){ m.a=vec3(.60,.040,.034)*(.86+.28*fino); m.ro=.34; m.f0=.05; }
  else if(i==123) matMao(2,false,0,pint,m);
  else if(i>=130&&i<=132) matMao(uQuem,true,i-130,pint,m); else if(i>=120&&i<=122) matMao(uQuem,false,i-120,pint,m);
  return m;
}
#define LONGE 34.
#define ZERO_SEMPRE false
#define VAZIO 0.
int grupo(int k){ return CORPO|BICO; }
int luzDe(int id){ return 4; }
bool brilhaEReflete(int id){ return true; }
float realce(int id){ return .4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  ro=vec3(0.,.9,11.);
  vec3 f=normalize(vec3(0.,-.05,0.)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  rd=normalize(f*3.07+r*uv.x+u*uv.y);
}
