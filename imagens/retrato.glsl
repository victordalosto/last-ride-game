// O rosto de cada um, de perto, para os retratos da interface. uQuem 3 e o amigo.
#define ROSTO 2
const vec3 HC=vec3(0.,4.20,0.); const float HS=1.12;
vec3 headL(vec3 p){ vec3 v=(p-HC)/HS; v.xz=rot(-.30)*v.xz; return v; }
vec3 meioDoRosto(){ return uQuem==3?HC+vec3(0.,-.02,0.):J[2]+vec3(uQuem==2?-.05:.0,uQuem==2?.06:uQuem==0?.03:.0,0.); }
vec2 map(vec3 p){ vec2 r=vec2(1e3,0.); if(!TEM(ROSTO)) return r;
  if(uQuem<3) return pessoa(p)*vec2(.92,1.);
  vec2 h=cabAmigo(headL(p)); h.x*=HS; if(h.x<r.x) r=h; vec3 q=p-HC;
  U(r,smin(rc(q,vec3(0.,-.40,-.06),vec3(0.,-.86,-.10),.20,.25),ell(q-vec3(0.,-1.30,-.12),vec3(.62,.46,.34)),.16),1.);
  {
    vec3 a=vec3(abs(q.x),q.yz);
    float c=ell(a-vec3(.42,-1.42,-.12),vec3(.62,.56,.44));
    c=smax(c,-(length((q-vec3(0.,-.86,.42)).xy*vec2(1.25,.62))-.26),.03); U(r,c+.012*sin(q.x*13.+q.y*9.),36.);
    U(r,rbox(vec3(rot(.55)*(a.xy-vec2(.34,-.86)),a.z-.20),vec3(.075,.20,.05),.04),36.);
  }
  return r; }
// 0 a lampada, de cima e da frente; 1 e 2 a policia, uma de cada lado; 3 a geral roxa; 4 nada
vec4 LP(int i) {
  return i==0?vec4(-2.0,7.2,4.2,.9): i==1?vec4(-3.4,4.2,-1.2,.5): i==2?vec4(3.4,4.4,-1.2,.5): i==3?vec4(2.4,5.6,6.,1.5): vec4(0.,2.,4.,.5);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.80,.58)*46.: i==1?vec3(1.,.14,.08)*24.: i==2?vec3(.12,.36,1.)*28.: i==3?vec3(.62,.50,.95)*46.: vec3(1.)*.01;
}
Mat material(vec3 p,vec3 n,int i){ Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.);
  if(uQuem<3) { matGente(i,p,m); return m; }
  if(i==36) { m.a=vec3(.150,.190,.050)*(.84+.32*fbm(p*3.)); m.ro=.9; return m; }
  matAmigo(i,p,headL(p),fbm(p*3.1),m);
  return m;
}
#define LONGE 20.
#define VAZIO 0.
#define ZERO_SEMPRE false
int grupo(int k){ return ROSTO; }
int luzDe(int id){ return 0; }
bool brilhaEReflete(int id){ return false; }
float realce(int id){ return .4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  vec3 c=meioDoRosto(); ro=c+vec3(0.,.10,9.);
  vec3 f=normalize(c-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f); rd=normalize(f*3.55+r*uv.x+u*uv.y);
}
