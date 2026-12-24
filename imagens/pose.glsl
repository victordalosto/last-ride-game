// Uma pessoa sozinha num pedaco de van: piso, parede e as luzes de la. A camera e a da van em corte, com a pessoa no meio.
#define CHAO 1
#define PESSOA 2
const float K=.60;       // o desenho das pessoas e maior que o da van
vec2 map(vec3 p){ vec2 r=vec2(1e3,0.);
  if(TEM(CHAO)){ U(r,p.y+.035,1.); U(r,p.z+1.57,2.); }
  if(TEM(PESSOA)) {
    vec3 q=p/K; q.y-=.02;
    float b=length((q-vec3(.3,2.2,.1))*vec3(.8,.62,1.))-2.1;
    if(b>.3) U(r,b*K,70.);
    else { vec2 d=pessoa(q); U(r,d.x*K*.92,d.y); }
  }
  return r; }
// 0 a lampada do teto, 1 e 2 brancas, uma de cada lado: no jogo ganham a cor da policia; 3 a geral roxa, 4 o fim de tarde pela cabine
vec4 LP(int i) {
  return i==0?vec4(-.5,3.0,1.1,.20): i==1?vec4(-3.4,2.1,.9,.35): i==2?vec4(3.4,2.1,.9,.35): i==3?vec4(1.2,4.6,7.,1.5): vec4(3.2,2.6,1.9,.5);
}
vec3 LC(int i){ return i==0?vec3(1.,.78,.50)*13.: i==1||i==2?vec3(1.)*13.: i==3?vec3(.60,.46,.95)*62.: vec3(1.,.56,.30)*17.; }
Mat material(vec3 p,vec3 n,int i){ Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.); vec3 q=p/K; q.y-=.02;
#ifdef TEM_AMIGO
  if(i>=100) { matAmigo(i-100,q,naCabeca(q),fbm(q*3.1),m); return m; }
#endif
  if(i==1){ m.a=vec3(.20,.095,.058); m.ro=.8; } else if(i==2){ m.a=vec3(.060,.034,.082); m.ro=.8; } else matGente(i,q,m); return m; }
#define LONGE 30.
#define ZERO_SEMPRE false
int grupo(int k){ return k>2?PESSOA:0; }
int luzDe(int id){ return 0; }
bool brilhaEReflete(int id){ return false; }
float realce(int id){ return .35; }
void camera(vec2 uv,out vec3 ro,out vec3 rd){ ro=vec3(0.,1.95,15.); rd=normalize(vec3(uv,-4.06)); }
