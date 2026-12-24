// O tablet do manual e a mao esquerda que segura. A pagina e desenhada na hora. Mesma camera e escala da caixinha: 100 pixels valem 1.
#define FUNDO_PRETO 1
#define TABLET 2
#define MAO 4
uniform int uQuem;
const vec3 C=vec3(0.,.42,0.);
float cap(vec3 p,vec3 a,vec3 b,float r){ return rc(p,a,b,r,r); }
vec2 map(vec3 p){ vec2 r=vec2(1e3,0.); vec3 q=p-C;
  if(TEM(FUNDO_PRETO)) U(r,p.z+6.,1.);
  if(TEM(TABLET)) {
    float d=rbox(q,vec3(3.95,2.42,.17),.15); d=smax(d,-rbox(q-vec3(.05,0.,.18),vec3(3.52,2.04,.06),.05),.015);
    U(r,d,160.); U(r,rbox(q-vec3(.05,0.,.10),vec3(3.54,2.06,.03),.02),161.);
    U(r,length(q-vec3(3.74,.0,.165))-.045,162.);
    U(r,rbox(q-vec3(1.9,2.43,.0),vec3(.42,.05,.06),.03),163.);
    // fita num canto trincado
    { vec3 t=q-vec3(3.55,2.10,.19); t.xy=rot(.72)*t.xy; U(r,(rbox(t,vec3(.78,.19,.012),.01)-.005*sin(t.x*17.))*.8,164.); } }
  if(TEM(MAO)){ float k=2.05; vec3 u=(q-vec3(-3.98,-.55,.02))/k; float b=length(u-vec3(-.15,-.1,0.)); if(b>1.3) U(r,(b-1.1)*k,120.); else {
      float d=rbox(u-vec3(-.30,-.06,-.05),vec3(.25,.40,.150),.145); d=smin(d,ell(u-vec3(-.34,-.40,-.02),vec3(.22,.24,.16)),.12);
      float po=smin(rc(u,vec3(-.36,-.36,.06),vec3(-.12,-.20,.215),.130,.112),rc(u,vec3(-.12,-.20,.215),vec3(.165,.035,.215),.112,.086),.05);
      d=smin(d,po,.07); d+=.0055*sin((u.x+u.y)*34.)*exp(-dot(u-vec3(-.16,-.24,.24),u-vec3(-.16,-.24,.24))*32.);
      // as pontas dos dedos, por tras, aparecem na beira de cima da mao
      for(int i=0;i<3;i++) d=smin(d,rc(u,vec3(-.42,.08+.135*float(i),-.10),vec3(-.12,.12+.135*float(i),-.20),.075,.070),.03);
      U(r,d*k*.9,120.);
    }
    vec3 a=vec3(-.44,-.62,.0),c=vec3(-1.75,-2.7,.75);
    bool nua=uQuem==2;
    float br=rc(u,a,c,nua?.165:.195,nua?.235:.300);
    if(!nua) br+=.005*sin((u.x+u.y)*21.+3.*vn(u*4.));
    if(nua) U(r,smin(br,rc(u,vec3(-.36,-.42,0.),a,.17,.165),.05)*k*.9,120.);
    else { U(r,br*k*.9,121.); U(r,rc(u,vec3(-.36,-.40,0.),vec3(-.50,-.70,.03),.175,.185)*k,120.); }
    if(nua) U(r,rc(u,vec3(-.56,-.80,.045),vec3(-.63,-.91,.085),.206,.210)*k,122.);
  }
  return r; }
vec4 LP(int i) {
  return i==0?vec4(-1.5,6.4,6.2,1.): i==1?vec4(-8.,1.5,2.5,.7): i==2?vec4(8.,1.8,2.5,.7): i==3?vec4(2.5,3.2,9.,1.5): vec4(.0,.4,2.6,.9);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.78,.54)*70.: i==1?vec3(1.,.12,.07)*30.: i==2?vec3(.10,.34,1.)*36.: i==3?vec3(.62,.48,.95)*66.: vec3(1.,.88,.72)*3.0;
}
Mat material(vec3 p,vec3 n,int i){ Mat m=Mat(vec3(.02),.7,.035,0.,vec3(0),0.); float pint=fbm(p*1.7),fino=fbm(p*6.);
  if(i>=120&&i<=122) matMao(uQuem,false,i-120,pint,m);
  else if(i==160){ m.a=vec3(.066,.050,.092)*(.85+.3*fino); m.ro=.34; m.f0=.05; }
  else if(i==161){ m.a=vec3(.020,.015,.026); m.ro=.6; }
  else if(i==162){ m.a=vec3(.01); m.ro=.1; m.f0=.08; }
  else if(i==163){ m.a=vec3(.075,.058,.10); m.ro=.4; }
  else if(i==164){ m.a=vec3(.66,.62,.60)*(.90+.2*fino); m.ro=.5; m.f0=.045; }
  return m; }
#define LONGE 34.
#define ZERO_SEMPRE false
int grupo(int k){ return k>=160?TABLET: k>=120?MAO: 0; }
int luzDe(int id){ return 4; }
bool brilhaEReflete(int id){ return false; }
float realce(int id){ return .4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  ro=vec3(0.,.9,11.);
  vec3 f=normalize(vec3(0.,-.05,0.)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  rd=normalize(f*3.07+r*uv.x+u*uv.y);
}
