// A cabine de quem dirige: painel, colunas, para-sol, retrovisor (furado, para a rua ao vivo), volante, maos e mangas.
// Camera na origem, olhando para -z. O meio da vista fica no pixel (600, 300), o mesmo da rua.
#define CABINE 1
#define ARO 2
#define MAOS 4
#define MANGA_E 8
#define MANGA_D 16
#define ALAVANCA 32
uniform vec3 uEspelho;   // desloca o retrovisor em x e y, e o tamanho dele
uniform int uQuem;       // 0 motorista, 1 cirurgiao, 2 atiradora
uniform float uChave;    // alavanca da bateria: -1 farol, 1 maca

const vec3 VO=vec3(0.,-1.888,-3.0);                       // meio do volante
const float AE=2.545, AD=.597;                            // onde estao as maos no aro
vec3 naTela(float x,float y,float z){ return vec3((x-600.)/640.*z,(300.-y)/640.*z,-z); }

vec3 toAro(vec3 q,float an,float e) {
  float s=sin(an),c=cos(an);
  vec3 v=q-vec3(c,s,0.);
  vec3 r=vec3(dot(v.xy,vec2(-s,c))*e,dot(v.xy,vec2(c,s)),v.z);
  // os dedos seguem o aro, mas o pulso dobra para baixo
  float k=.66*smoothstep(-.02,-.62,r.y); r.xy-=vec2(0,-.12); r.xy=rot(-k)*r.xy; r.xy+=vec2(0,-.12); return r; }
// punho da luva: do pulso para baixo
float cano(vec3 u) {
  float d=rc(u,vec3(-.02,-.50,.19),vec3(-.03,-.63,.21),.178,.192);
  d+=.006*sin(u.y*60.)*smoothstep(-.55,-.62,u.y);
  return d;
}
// a manga nasce no pulso e vai para fora da tela. e: -1 esquerda, 1 direita
vec3 pulso(float e){ return vec3(e*.672,.085,.20); }
float manga(vec3 q,float e) {
  vec3 a=pulso(e),b=vec3(e*.92,-2.35,1.05);
  float L=length(b-a);
  vec3 d=(b-a)/L;
  float t=dot(q-a,d);
  float f=rc(q,a+d*.06,b,.215,.33); f+=.016*sin(t*13.+2.*vn(q*5.))*smoothstep(.12,.3,t)+.010*sin(q.x*17.+t*9.);
  float barra=rc(q,a-d*.02,a+d*.10,.232,.240)+.007*sin(atan(dot(q-a,normalize(cross(d,vec3(0,0,1)))),dot(q-a,cross(normalize(cross(d,vec3(0,0,1))),d)))*26.);
  barra=smax(barra,-(t+.05),.04);
  return min(smax(f,-(t+.0),.04),barra);
}
bool naBarra(vec3 q,float e){ vec3 a=pulso(e),b=vec3(e*.92,-2.35,1.05); return dot(q-a,normalize(b-a))<.115; }

float quadra(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec2 map(vec3 p){ vec2 r=vec2(1e3,0.);
  if(TEM(CABINE)){
    // painel: tampo acolchoado, frente e a capela dos relogios
    vec3 q=p; q.y+=.012*q.x*q.x+.010*abs(q.x)*step(q.x,0.);
    float t=rbox(q-vec3(.1,-2.62,-4.35),vec3(5.,1.32,.72),.17);
    t=smin(t,rc(vec3(0.,q.yz),vec3(0,-1.43,-3.72),vec3(0,-1.43,-3.72)+vec3(0.,.001,0.),.135,.135),.10);
    U(r,t,40.);
    U(r,rbox(q-vec3(.1,-3.1,-3.86),vec3(5.,1.32,.42),.12),41.);
    {
      vec3 c=p-vec3(0.,-1.755,-3.52);
      float R=length(c.xy*vec2(1.,1.02));
      float cap=smax(abs(R-.545)-.045,abs(c.z-.02)-.20,.03); cap=smax(cap,-(c.y+.10),.05); U(r,cap,40.);
      U(r,smax(R-.52,abs(c.z+.10)-.05,.02),42.); U(r,length(vec2(R-.505,c.z+.03))-.022,9.);
    }
    // seta, chave FAROL e MACA, sirene
    {
      vec3 c=p-naTela(886.,548.,3.55); U(r,length(vec2(length(c.xy)-.128,c.z-.04))-.026,43.);
      U(r,smax(length(c.xy)-.125,abs(c.z)-.035,.01),44.);
    }
    {
      vec3 c=p-naTela(990.,552.,3.55);
      float cx=rbox(c,vec3(.335,.140,.07),.05);
      cx=smax(cx,-rbox(c-vec3(0,0,.075),vec3(.285,.092,.05),.03),.015); U(r,cx,43.);
    }
    {
      vec3 c=p-naTela(1146.,552.,3.55); U(r,length(vec2(length(c.xy)-.140,c.z-.03))-.034,43.);
      U(r,smax(ell(c-vec3(0,0,.03),vec3(.112,.105,.085)),-c.z-.02,.01),45.);
    }
    // radio e saidas de ar, para o painel nao ficar vazio
    {
      vec3 c=q-vec3(-1.78,-1.83,-3.44);
      float a=rbox(c,vec3(.44,.17,.06),.05); a=smax(a,-rbox(c-vec3(0,0,.07),vec3(.39,.125,.06),.03),.01);
      U(r,a,43.);
      if(a<.2) {
        float l=rbox(vec3(c.x,mod(c.y+.04,.08)-.04,c.z-.01),vec3(.38,.012,.045),.008);
        U(r,max(l,abs(c.y)-.12),43.);
      }
    }
    // colunas, teto e para-sol
    U(r,rc(p,naTela(28.,-60.,3.4)+vec3(-.04,0,0),naTela(-34.,600.,3.75),.30,.27),46.);
    U(r,rc(p,naTela(1262.,-60.,3.4),naTela(1300.,600.,3.75),.25,.24),46.);
    U(r,rbox(p-vec3(0.2,1.93,-3.1),vec3(5.,.42,.60),.16)+.03*p.x*p.x*.05,46.);
    {
      vec3 c=p-vec3(-1.34,1.235,-2.86); c.yz=rot(-.32)*c.yz; U(r,rbox(c,vec3(.80,.115,.045),.04),47.);
      U(r,rc(p,vec3(-2.03,1.345,-2.95),vec3(-.60,1.345,-2.95),.028,.028),9.);
    }
    U(r,rbox(p-vec3(-3.9,-.4,-2.3),vec3(.55,3.2,1.25),.1),46.); U(r,rbox(p-vec3(4.05,-.4,-2.3),vec3(.55,3.2,1.25),.1),46.);
    // retrovisor: a moldura; o vidro e furo
    {
      vec3 c=(p-vec3(1.171+uEspelho.x,.945+uEspelho.y,-2.96))/uEspelho.z;
      float m=smax(quadra(c.xy,vec2(.968,.372),.20),abs(c.z)-.09,.07), v=quadra(c.xy,vec2(.900,.302),.15);
      m=smax(m,-max(v,.045-c.z),.025); U(r,m*uEspelho.z,48.); U(r,max(v-.02,abs(c.z-.050)-.012)*uEspelho.z,49.);
      U(r,rc(p,vec3(1.22+uEspelho.x,1.20+uEspelho.y,-3.02),vec3(1.20+uEspelho.x,1.75,-3.2),.050,.062),48.); }
  }
  vec3 w=p-VO;
  if(TEM(ARO)){ // aro com costura, raios e o miolo
    float R=length(w.xy);
    float a=length(vec2(R-1.,w.z))-.078;
    float an=atan(w.y,w.x); a+=.0045*smoothstep(.75,.95,abs(sin(an*30.)))*smoothstep(.0,.05,w.z); U(r,a,50.);
    float s=1e3;
    for(int i=0;i<3;i++) {
      float k=i==0?-.10:i==1?3.2416:-1.5708;
      vec2 d=vec2(cos(k),sin(k)); s=min(s,rc(w,vec3(d*.20,-.07),vec3(d*.95,-.01),.115,.070));
    }
    s=smax(s,abs(w.z+.03)-.05,.03); U(r,s,51.);
    float m=smax(length(w.xy*vec2(1.,1.08))-.315,abs(w.z+.02)-.085,.06); U(r,m,50.);
    U(r,length(vec2(length(w.xy*vec2(1.,1.08))-.215,w.z-.066))-.012,51.);
  }
  if(TEM(MAOS)) for(int i=0;i<2;i++) {
    float e=i==0?-1.:1.;
    vec3 u=toAro(w,i==0?AE:AD,e);
    float b=length(u-vec3(0,-.3,.1));
    if(b>1.1) U(r,b-.9,52.);
    else { U(r,maoAro(u),52.); U(r,cano(u),53.); }
  }
  if(TEM(MANGA_E)) U(r,manga(w,-1.)*.85,54.);
  if(TEM(MANGA_D)) U(r,manga(w,1.)*.85,55.);
  if(TEM(ALAVANCA)) {
    vec3 c=p-naTela(990.,552.,3.55)-vec3(.142*uChave,.018,.11);
    U(r,rbox(c,vec3(.078,.150,.075),.035)+.006*smoothstep(.3,.7,abs(sin(c.y*46.))),56.);
  }
  return r; }

// luzes: 0 pelo para-brisa (o ceu, e de noite o poste), 1 e 2 brancas, pela janela da esquerda e pela da direita: no jogo ganham a cor
// do giroflex de quem esta daquele lado. 3 a geral, 4 os reloginhos do painel
vec4 LP(int i) {
  return i==0?vec4(-.2,2.,-7.4,1.5): i==1?vec4(-2.9,1.25,.1,.45): i==2?vec4(3.1,1.25,.1,.45): i==3?vec4(-.8,2.2,1.,1.1): vec4(1.34,-1.08,-2.75,.10);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.60,.36)*62.: i==1?vec3(26.): i==2?vec3(28.): i==3?vec3(.74,.56,.92)*30.: vec3(1.,.62,.26)*.30;
}

Mat material(vec3 p,vec3 n,int i){ Mat m=Mat(vec3(.07,.046,.10),.6,.04,0.,vec3(0),0.); float pint=fbm(p*3.1),fino=fbm(p*14.);
  if(i==40){ m.a=vec3(.075,.050,.108)*(.86+.28*pint)*(.93+.14*fino); m.ro=.62; }
  else if(i==41){ m.a=vec3(.052,.036,.078)*(.86+.28*pint); m.ro=.55; }
  else if(i==42){ m.a=vec3(.016,.012,.024); m.ro=.30; }
  else if(i==43){ m.a=vec3(.030,.022,.045); m.ro=.35; m.f0=.05; }
  else if(i==44){ m.a=vec3(.050,.036,.030); m.ro=.28; m.f0=.05; }
  else if(i==45){ m.a=vec3(.40,.030,.028); m.ro=.22; m.f0=.06; }
  else if(i==46){ m.a=vec3(.062,.042,.090)*(.86+.28*pint); m.ro=.80; }
  else if(i==47){ m.a=vec3(.074,.052,.100)*(.88+.24*pint); m.ro=.85; }
  else if(i==48){ m.a=vec3(.017,.013,.026); m.ro=.36; m.f0=.05; }
  else if(i==49){ m.a=vec3(.02); m.ro=.2; }
  else if(i==9){ m.a=vec3(.62,.60,.66); m.me=1.; m.ro=.26; }
  else if(i==50){ m.a=vec3(.062,.045,.082)*(.84+.32*fino); m.ro=.46; m.f0=.05; }
  else if(i==51){ m.a=vec3(.060,.050,.085); m.ro=.34; m.f0=.06; }
  else if(i==52){ vec3 q=p-VO; vec3 e=q.x<0.?toAro(q,AE,-1.):toAro(q,AD,1.); 
    if(uQuem==0) {
      m.a=mix(vec3(.165,.072,.034),vec3(.046,.025,.027),smoothstep(-.02,-.13,e.y)*.9)*(.82+.36*pint);
      vec2 f=(e.xy-vec2(-.01,-.255))*vec2(1.,1.25);
      float cos1=smoothstep(.014,.005,abs(length(f)-.090));
      m.a=mix(m.a,vec3(.165,.072,.034),smoothstep(.090,.083,length(f))*step(.2,e.z));
      m.a=mix(m.a,vec3(.024,.012,.010),cos1*step(.2,e.z)); m.ro=.50; m.f0=.045;
    }
    else if(uQuem==1){ m.a=vec3(.60,.67,.75)*(.90+.20*pint); m.ro=.5; m.f0=.045; m.sss=.5; }
    else { bool luva=q.x>0.; m.a=luva?vec3(.80,.155,.055):vec3(.480,.225,.125); m.a*=.90+.2*pint; m.ro=.55; m.sss=luva?.2:1.; } }
  else if(i==53) {
    m.a=uQuem==0?vec3(.165,.075,.034):uQuem==1?vec3(.60,.67,.75):p.x>0.?vec3(.80,.155,.055):vec3(.480,.225,.125);
    m.a*=.84+.32*pint; m.ro=.55;
    if(uQuem==2&&p.x<0.) m.sss=1.;
  }
  else if(i==54||i==55) {
    bool b=naBarra(p-VO,i==54?-1.:1.);
    if(uQuem==0) m.a=b?vec3(.135,.055,.024):vec3(.70,.385,.055);
    else if(uQuem==1) m.a=vec3(.42,.60,.67);
    else m.a=i==54?vec3(.480,.225,.125):b?vec3(.80,.155,.055):vec3(.480,.225,.125);
    m.a*=.86+.28*pint; m.ro=.9;
  }
  else if(i==56){ m.a=vec3(.58,.56,.60); m.ro=.30; m.f0=.06; }
  return m; }

#define LONGE 16.
#define ZERO_SEMPRE false
#define VAZIO 0.
#define FURO(id) (id==49)
int grupo(int k){ return k==50||k==51?ARO: k==52||k==53?MAOS: k==54?MANGA_E: k==55?MANGA_D: k==56?ALAVANCA: 0; }
int luzDe(int id){ return 4; }
bool brilhaEReflete(int id){ return false; }
float realce(int id){ return .35; }
void camera(vec2 uv,out vec3 ro,out vec3 rd){ uv+=vec2(40.,-60.)/360.; ro=vec3(0); rd=normalize(vec3(uv,-640./360.)); }
