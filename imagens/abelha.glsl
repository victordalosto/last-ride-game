// A abelha que pousa na mao de alguem, vista de cima e um pouco de lado, com a cabeca para a esquerda. O corpo e as asas saem em
// imagens separadas: as asas o jogo poe por cima, quase transparentes. 1 unidade e quase o comprimento dela, e vale 110 pixels
#define PELE 1
#define CORPO 2
#define ASAS 4
uniform int uPose;    // corpo: 0 pousada 1 voando 2 ferroando. asas: 0 fechadas 1 meio abertas 2 abertas 3 para cima
const float CHAO=-.235;
float pata(vec3 a,vec3 q,vec3 j,vec3 f){ return min(rc(a,q,j,.030,.022),rc(a,j,f,.022,.013)); }
// uma asa: raiz, para onde aponta no plano, quanto sobe, comprimento e largura
float asa(vec3 a,vec3 raiz,float abre,float sobe,float comp,float larg) {
  vec3 q=a-raiz; q.xz=mat2(cos(abre),-sin(abre),sin(abre),cos(abre))*q.xz; q.xy=mat2(cos(sobe),-sin(sobe),sin(sobe),cos(sobe))*q.xy;
  float t=clamp(q.x/comp,0.,1.),l=larg*mix(.30,1.,smoothstep(0.,.62,t))*sqrt(max(0.,1.-pow(t,6.)));
  return length(vec3(max(abs(q.x-comp*.5)-comp*.5,0.),max(abs(q.y)-.004,0.),max(abs(q.z)-l,0.)))-.006; }
vec2 map(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 a=vec3(p.x,p.y,abs(p.z));
  if(TEM(PELE)) U(r,p.y-CHAO,1.);
  if(TEM(CORPO)) {
    bool voa=uPose==1,pica=uPose==2; float g=length(p)-1.25; if(g>.3) { U(r,g,2.); return r; }
    // o abdome: um ovo comprido, que cai na ponta. Ferroando, ele se dobra para baixo
    vec3 q=p-vec3(.10,.03,0); float cai=(pica?.95:voa?.42:.20)*max(q.x,0.); q.xy=vec2(q.x*(1.+.12*cai),q.y+cai*q.x*(pica?.95:.55));
    float b=ell(q-vec3(.32,.02,0),vec3(.37,.205,.225)); b+=.008*sin(q.x*52.)*smoothstep(.0,.2,q.x); U(r,b*.80,3.);
    if(pica) U(r,rc(p,vec3(.60,-.20,0),vec3(.66,CHAO-.02,0),.020,.006),6.);
    float t=ell(p-vec3(-.13,.055,0),vec3(.205,.195,.215)); t-=.022*(vn(p*34.)-.35); U(r,t*.8,4.);
    U(r,ell(p-vec3(-.385,-.005,0),vec3(.120,.135,.165))-.006*vn(p*40.),5.); U(r,ell(a-vec3(-.425,.025,.110),vec3(.068,.098,.066)),7.);
    U(r,min(rc(a,vec3(-.475,.075,.045),vec3(-.590,.185,.085),.017,.013),rc(a,vec3(-.590,.185,.085),vec3(-.735,.105,.150),.013,.017)),6.);
    if(voa) { U(r,pata(a,vec3(-.22,-.08,.10),vec3(-.30,-.22,.20),vec3(-.20,-.34,.22)),6.); U(r,pata(a,vec3(-.10,-.10,.12),vec3(-.08,-.27,.24),vec3(.06,-.38,.25)),6.); U(r,pata(a,vec3(.02,-.08,.12),vec3(.16,-.24,.24),vec3(.34,-.36,.22)),6.); }
    else { U(r,pata(a,vec3(-.22,-.06,.11),vec3(-.34,.045,.30),vec3(-.45,CHAO+.01,.40)),6.); U(r,pata(a,vec3(-.10,-.08,.13),vec3(-.08,.070,.38),vec3(-.07,CHAO+.01,.55)),6.); U(r,pata(a,vec3(.02,-.06,.13),vec3(.17,.075,.34),vec3(.33,CHAO+.01,.50)),6.); }
  }
  if(TEM(ASAS)) {
    float A=uPose==0?.16:uPose==1?.72:1.42,S=uPose==0?.05:uPose==1?.30:uPose==2?.06:.72;
    U(r,asa(a,vec3(-.13,.215,.075),A,S,.92,.165)*.7,8.); U(r,asa(a,vec3(-.02,.190,.075),A*.62+.06,S*.8,.62,.135)*.7,8.);
  }
  return r; }
// 0 a lampada, 1 vermelho e 2 azul da policia, 3 a geral roxa, 4 o que brilha perto da mao
vec4 LP(int i) { return i==0?vec4(-1.6,4.6,1.2,.9): i==1?vec4(4.6,1.6,1.4,.7): i==2?vec4(4.4,2.4,-1.2,.7): i==3?vec4(-.8,4.4,4.6,2.0): vec4(-2.8,.8,2.2,.6); }
vec3 LC(int i) { return i==0?vec3(1.,.70,.44)*30.: i==1?vec3(1.,.12,.07)*15.: i==2?vec3(.10,.34,1.)*17.: i==3?vec3(.62,.50,.95)*28.: vec3(1.,.74,.46)*8.; }
Mat material(vec3 p,vec3 n,int i) {
  Mat m=Mat(vec3(.5),.5,.04,0.,vec3(0),0.); float fino=vn(p*60.);
  if(i==1) m.a=vec3(.42,.22,.14);
  else if(i==3) { // as listras: douradas e quase pretas, com a ponta escura
    float x=p.x+.10*p.y, f=fract((x-.115)/.148); float d=smoothstep(.42,.47,f)*smoothstep(1.,.95,f); if(x>.62||x<.115) d=1.; m.a=mix(vec3(.96,.50,.035),vec3(.040,.022,.018),d)*(.85+.3*fino); m.ro=.34; m.f0=.05; m.sss=.15*(1.-d);
  }
  else if(i==4) { m.a=vec3(.86,.47,.10)*(.62+.62*fino); m.ro=.95; m.sss=.3; }
  else if(i==5) { m.a=vec3(.070,.040,.030)*(.8+.5*fino); m.ro=.6; }
  else if(i==6) { m.a=vec3(.045,.026,.022); m.ro=.4; m.f0=.05; }
  else if(i==7) { m.a=vec3(.018,.012,.016); m.ro=.10; m.f0=.10; }
  else if(i==8) { // nervuras escuras na asa
    vec2 q=vec2(p.x+.13,abs(p.z)-.075); float d=length(q),an=atan(q.y,q.x),v=min(abs(fract(an/.17)-.5)*.17*d,min(abs(d-.40),abs(d-.62)));
    m.a=mix(vec3(.26,.18,.15),vec3(.86,.88,.95),smoothstep(.004,.013,v)); m.ro=.18; m.f0=.12; m.sss=.5; }
  return m; }
#define LONGE 12.
#define ZERO_SEMPRE false
#define VAZIO 0.
#define FUNDO vec3(.060,.040,.085)
int grupo(int k){ return k==1?PELE:k==8?ASAS:CORPO; }
int luzDe(int id){ return 3; }
bool brilhaEReflete(int id){ return true; }
float realce(int id){ return .5; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  vec3 alvo=vec3(.02,-.02,0.); ro=alvo+vec3(0.,.86,.52)*9.8;
  vec3 f=normalize(alvo-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  rd=normalize(f*3.01+r*uv.x+u*uv.y);
}
