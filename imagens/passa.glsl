// A viatura vista de lado, da porta de correr: passa atras do caminhao que levou a caixinha. A mesma camera de porta.glsl. No plano do
// bau, 1 metro vale 1,98. A frente aponta para a esquerda, que e para onde a van anda
#define CARRO 1
vec3 noCarro(vec3 p){ vec3 d=(p-vec3(0.,-2.91,-3.44))/1.98; return vec3(-d.z,d.y,d.x); }
vec2 map(vec3 p){ vec2 r=vec2(1e3,0.); if(TEM(CARRO)) { r=carro(noCarro(p),true); r.x*=1.98*.9; } return r; }

// 0 o ceu, 1 vermelho e 2 azul do giroflex dela mesma, que voltam da lateral da van, 3 a geral roxa, 4 os farois
vec4 LP(int i) {
  return i==0?vec4(-5.5,6.2,7.6,1.4): i==1?vec4(1.6,1.9,.6,.5): i==2?vec4(-1.4,1.9,.6,.5): i==3?vec4(2.0,1.6,9.8,1.8): vec4(-5.6,-1.4,-2.2,.5);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.66,.46)*110.: i==1?vec3(1.,.12,.07)*13.: i==2?vec3(.10,.34,1.)*15.: i==3?vec3(.62,.50,.95)*88.: vec3(1.,.86,.62)*2.6;
}
Mat material(vec3 p,vec3 n,int i) {
  Mat m=Mat(vec3(.5),.5,.04,0.,vec3(0),0.); vec3 q=noCarro(p); float fino=fbm(p*6.),y=q.y;
  if(i==1) { // branca em cima, azul embaixo, com a faixa e as listras. Vidros nas portas
    m.a=mix(vec3(.030,.055,.21),vec3(.80,.78,.76),step(.71,y)); if(y>.71&&y<.745) m.a=vec3(.62,.44,.08);
    if(y>.48&&y<.66&&q.z>-.62&&q.z<.98&&fract((q.z+y)*2.7)<.5) m.a=vec3(.80,.78,.76);
    m.a*=.88+.24*fino; m.ro=.28; m.f0=.06;
    if(y>.93&&y<1.40&&abs(n.z)>.35) { float e=(y-.93)*.42; if((q.z>-.74+e&&q.z<-.03)||(q.z>.06&&q.z<1.02-e*1.3)) { m.a=vec3(.030,.024,.055); m.ro=.34; m.f0=.08; } }
    if(y>.93&&y<1.42&&abs(n.x)>.55&&abs(q.x)<.66) { m.a=vec3(.030,.024,.055); m.ro=.34; m.f0=.08; }
  }
  else if(i==2){ m.a=vec3(.050,.040,.062)*(.8+.4*fino); m.ro=.7; }
  else if(i==3){ m.a=vec3(.55,.58,.66); m.me=1.; m.ro=.30; }
  else if(i==4){ m.a=vec3(.045,.040,.060); m.ro=.5; }
  else if(i==5){ m.a=vec3(.60,.03,.02); m.em=vec3(1.,.08,.04)*1.6; m.ro=.2; }
  else if(i==6){ m.a=vec3(.80); m.em=vec3(1.,.86,.62)*4.; m.ro=.2; }
  else if(i==7) m.a=vec3(.70);
  else if(i==8){ m.a=vec3(.60,.02,.02); m.em=vec3(1.,.10,.06)*7.; m.ro=.2; }
  else if(i==9){ m.a=vec3(.02,.08,.60); m.em=vec3(.10,.34,1.)*7.; m.ro=.2; }
  return m; }
#define LONGE 34.
#define ZERO_SEMPRE false
#define VAZIO 0.
#define FUNDO vec3(.060,.040,.085)
int grupo(int k){ return CARRO; }
int luzDe(int id){ return id==8?1:id==9?2:4; }
bool brilhaEReflete(int id){ return true; }
float realce(int id){ return .4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  ro=vec3(0.,.9,11.);
  vec3 f=normalize(vec3(0.,-.05,0.)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  rd=normalize(f*3.07+r*uv.x+u*uv.y);
}
