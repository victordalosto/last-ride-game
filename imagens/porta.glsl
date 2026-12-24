// A porta de correr aberta, com o caminhao do lado: o batente, a mao na alca, a caixinha com o ima e a lateral do bau.
// A mesma camera e a mesma escala da caixinha: 100 pixels valem 1.
#define BATENTE 1
#define MAO_E 2
#define CAIXA 4
#define MAO_D 8
#define CAMINHAO 16
uniform int uQuem;
// A caixinha de costas para quem segura: o ima aponta para fora da van e a mao vai na alca de tras. Nenhum botao aparece, que essa
// parte ja acabou: o que falta e grudar. AX vai do ima para a alca
const float CK=.62,PUNHO_K=1.75; const vec3 CX=vec3(1.55,-1.05,2.2),AX=normalize(vec3(.62,-.22,.75)),AY=normalize(vec3(.10,.97,.20)-dot(vec3(.10,.97,.20),AX)*AX),
  ALCA=CX+CK*(2.92*AX-.05*AY),LUZ=CX+CK*(2.02*AX+3.62*AY);
vec3 naCaixa(vec3 p){ vec3 d=p-CX; return vec3(dot(d,AX),dot(d,AY),-dot(d,cross(AX,AY)))/CK; }
vec3 maoE(vec3 p){ vec3 v=(p-vec3(-4.50,-.35,.80))/1.72; return vec3(v.y,v.x+.02,v.z); }

vec2 map(vec3 p){ vec2 r=vec2(1e3,0.);
  if(TEM(BATENTE)){
    U(r,rbox(p-vec3(-6.42,0.,.25),vec3(1.22,5.4,.62),.14),140.);
    U(r,rbox(p-vec3(6.62,0.,.25),vec3(1.02,5.4,.62),.14),140.);
    U(r,rbox(p-vec3(0.,4.35,.25),vec3(8.,.98,.62),.14),140.);
    U(r,rbox(p-vec3(-6.55,.6,.86),vec3(.72,2.2,.08),.10),141.); U(r,rbox(p-vec3(0.,3.27,.58),vec3(8.,.10,.16),.04),111.);
    U(r,rbox(p-vec3(0.,-4.02,2.7),vec3(8.,.74,3.05),.05),142.); U(r,rbox(p-vec3(0.,-3.27,-.30),vec3(8.,.075,.17),.04),111.);
    U(r,rc(p,vec3(-4.50,-2.0,.80),vec3(-4.50,1.75,.80),.115,.115),143.);
    for(int i=0;i<2;i++) U(r,rbox(p-vec3(-4.83,i==0?-1.95:1.70,.72),vec3(.42,.16,.15),.06),111.);
  }
  if(TEM(MAO_E)){ vec3 u=maoE(p); float b=length(u-vec3(0,-.25,.1)); if(b>1.5) U(r,(b-1.3)*1.72,120.); else U(r,maoAro(u)*1.72*.9,120.);
    vec3 a=vec3(-5.42,-.52,1.12),c=vec3(-7.7,-3.3,2.9);
    float br=rc(p,a,c,uQuem==2?.40:.46,uQuem==2?.52:.66);
    if(uQuem!=2) br+=.03*sin(p.y*9.+3.*vn(p*2.));
    U(r,br*.9,121.);
    if(uQuem==2) U(r,rc(p,vec3(-5.74,-.91,1.37),vec3(-5.92,-1.13,1.51),.445,.450),122.);
  }
  if(TEM(CAIXA)) {
    vec3 q=naCaixa(p);
    float b=length(q-vec3(-.8,.4,0.))-5.2;
    if(b>.5) U(r,b*.6,100.);
    else {
      vec2 c=caixa(q,5,-1); if(c.x<1e2) U(r,c.x*CK,c.y);
      // as costas: a tampa, quatro parafusos e a grade por onde sai o bipe
      U(r,rbox(q-vec3(.05,-.10,-.58),vec3(1.62,1.55,.05),.12)*CK,104.);
      for(int i=0;i<4;i++) { vec3 s=q-vec3((i&1)==0?-1.36:1.46,i<2?1.22:-1.42,-.63); U(r,(length(vec2(max(length(s.xy)-.09,0.),s.z))-.03)*CK,101.); }
      for(int i=0;i<4;i++) U(r,rbox(q-vec3(.05,.42-.36*float(i),-.635),vec3(.95,.075,.03),.03)*CK,102.);
      // a luz do bipe, na ponta da antena: e o que diz que ela ainda chama a policia
      U(r,(length(q-vec3(2.02,3.62,-.1))-.24)*CK,107.);
      // o ima em ferradura, virado para fora
      vec3 v=(q-vec3(-3.10,.05,-.02))/1.18;
      float f=max(rbox(vec3(length(v.xy)-1.02,0.,v.z),vec3(.36,1.,.36),.12),-v.x-.02);
      f=min(f,rbox(vec3(v.x+.40,abs(v.y)-1.02,v.z),vec3(.42,.36,.36),.12)); f=max(f,-v.x-.80); U(r,f*CK*1.18,125.);
      U(r,rbox(vec3(v.x+1.06,abs(v.y)-1.02,v.z),vec3(.30,.365,.365),.09)*CK*1.18,126.);
      U(r,rbox(q-vec3(-2.08,.05,-.02),vec3(.24,.66,.32),.08)*CK,104.);
      // a alca, do lado de quem segura
      float al=rc(q,vec3(2.92,-1.20,0.),vec3(2.92,1.10,0.),.24,.24);
      for(int i=0;i<2;i++) al=smin(al,rc(q,vec3(2.10,i==0?-1.20:1.10,0.),vec3(2.92,i==0?-1.20:1.10,0.),.20,.24),.10);
      U(r,al*CK,143.);
    }
  }
  if(TEM(MAO_D)) {
    vec3 u=noCabo(p,ALCA,AY,-AX,1.)/PUNHO_K; float b=length(u-vec3(0.,-.15,.1))-.72; if(b<.35) b=maoCabo(u,.24*CK/PUNHO_K,false)*.92;
    vec2 m=comBraco(uQuem,b,(p-ALCA)/PUNHO_K,vec3(.50,-.13,.37),vec3(1.80,-1.75,1.95),false); U(r,m.x*PUNHO_K,m.y);
  }
  if(TEM(CAMINHAO)){ // bau ondulado com filete, faixa, chapa, rodas, chassi
    vec3 q=p-vec3(.60,.0,-1.6);
    float o=.035*smoothstep(-.35,.35,sin(q.x*6.1));
    U(r,rbox(q-vec3(-.9,1.35,-1.2),vec3(5.2,1.85,1.2),.10)-o*step(-1.0,q.y)*step(q.y,2.7),144.);
    U(r,rbox(q-vec3(-.9,-.62,-.02),vec3(5.2,.15,.06),.03),145.);
    U(r,rbox(q-vec3(-.9,3.15,-1.2),vec3(5.28,.12,1.28),.05),146.);
    {
      vec2 a=abs(q.xy-vec2(-.9,1.30))-vec2(4.35,1.18);
      float f=length(max(a,0.))+min(max(a.x,a.y),0.)-.25; U(r,max(abs(f)-.055,abs(q.z-.02)-.075)-.01,147.);
      U(r,max(abs(f+.16)-.018,abs(q.z-.02)-.075)-.01,148.);
      vec2 e=vec2(abs(q.x+.9)-3.55,abs(q.y-1.30)-.62);
      float an=length(e);
      float esp=length(vec2(an-.30-.10*atan(e.y,e.x)/3.14159,q.z-.03))-.045;
      U(r,max(esp,max(-e.x-.05,-e.y-.05)),147.);
    }
    U(r,rbox(q-vec3(-.9,-1.22,-.6),vec3(5.0,.24,.3),.05),102.);
    U(r,rbox(q-vec3(-1.42,-1.62,-.02),vec3(1.22,.64,.20),.07),149.);
    for(int i=0;i<4;i++) {
      vec3 b=q-vec3(-1.42,-1.62,.20)-vec3((i&1)==0?-1.05:1.05,i<2?.48:-.48,0.);
      U(r,length(vec2(max(length(b.xy)-.055,0.),b.z))-.025,108.);
    }
    for(int i=0;i<3;i++) {
      vec3 w=q-vec3(i==0?-4.35:i==1?.85:2.55,-2.12,-.25);
      float R=length(w.xy);
      vec2 d=vec2(R-.72,abs(w.z)-.26); U(r,length(max(d,0.))+min(max(d.x,d.y),0.)-.07,115.);
      float an=atan(w.y,w.x);
      U(r,max(R-.42,abs(w.z-.20)-.12)-.02+.05*smoothstep(-.3,.3,sin(an*5.))*smoothstep(.12,.2,R)*smoothstep(.42,.34,R),150.);
      U(r,length(w-vec3(0,0,.32))-.10,115.);
    }
    U(r,rbox(q-vec3(4.15,.05,-.4),vec3(.16,.28,.12),.05),138.);
  }
  return r; }

// 0 o ceu la fora, 1 vermelho e 2 azul da policia, que vem de tras (a direita de quem olha pela porta), 3 a geral roxa, 4 a luz do bipe
vec4 LP(int i) {
  return i==0?vec4(-5.5,6.2,7.6,1.4): i==1?vec4(8.8,-1.5,1.9,.6): i==2?vec4(8.8,1.9,.9,.6): i==3?vec4(2.0,-.6,9.8,1.8): vec4(LUZ,.12);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.66,.46)*92.: i==1?vec3(1.,.12,.07)*30.: i==2?vec3(.10,.34,1.)*36.: i==3?vec3(.62,.50,.95)*84.: vec3(1.,.10,.05)*2.6;
}
Mat material(vec3 p,vec3 n,int i) {
  Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.);
  float pint=fbm(p*1.7),fino=fbm(p*6.);
  if(matCaixa(i,p,fino,m)) return m;
  if(i==111){ m.a=vec3(.55,.58,.66); m.me=1.; m.ro=.30; }
  else if(i==115){ m.a=vec3(.075,.056,.092)*(.8+.4*fino); m.ro=.7; }
  else if(i==123) matMao(2,false,0,pint,m);
  else if(i>=130&&i<=132) matMao(uQuem,true,i-130,pint,m); else if(i>=120&&i<=122) matMao(uQuem,false,i-120,pint,m);
  else if(i==125){ m.a=vec3(.66,.045,.035)*(.88+.24*fino); m.ro=.32; m.f0=.05; }
  else if(i==126||i==150){ m.a=vec3(.58,.61,.68); m.ro=.32; m.f0=.10; }
  else if(i==138){ m.a=vec3(.70,.05,.035); m.em=vec3(1.,.13,.07)*.5; m.ro=.2; }
  else if(i==140){ m.a=vec3(.085,.052,.115)*(.8+.4*pint); m.ro=.7; }
  else if(i==141){ m.a=vec3(.110,.070,.145)*(.8+.4*pint); m.ro=.7; }
  else if(i==142) {
    float b=p.x*.95;
    m.a=mix(vec3(.205,.095,.060),vec3(.270,.135,.085),h31(vec3(floor(b),2.,4.)))*(.66+.6*vn(vec3(p.x*10.,1.,p.z*1.2)))*mix(.28,1.,smoothstep(.0,.035,.5-abs(fract(b)-.5)));
    m.ro=.55; m.f0=.045;
  }
  else if(i==143){ m.a=vec3(.66,.36,.075)*(.85+.3*fino); m.ro=.45; m.f0=.05; }
  else if(i==144) {
    m.a=vec3(.52,.37,.44)*(.84+.32*pint)*(.92+.10*sin(p.x*6.1)); m.a*=mix(1.,.72,smoothstep(.0,-1.,p.y+.4)*.5);
    m.ro=.55; m.f0=.05;
  }
  else if(i==145){ float s=step(.5,fract((p.x+p.y*.6)*.78)); m.a=mix(vec3(.72,.66,.58),vec3(.52,.045,.035),s); m.ro=.4; m.f0=.05; }
  else if(i==146){ m.a=vec3(.34,.24,.30); m.ro=.5; }
  else if(i==147){ m.a=vec3(.72,.44,.10); m.ro=.4; m.f0=.06; }
  else if(i==148){ m.a=vec3(.38,.045,.06); m.ro=.5; }
  else if(i==149) {
    m.a=vec3(.40,.44,.52)*(.84+.32*fino); m.ro=.34; m.f0=.09;
    vec2 e=abs(p.xy-vec2(-.82,-1.62));
    float f=max(e.x-1.02,e.y-.46);
    if(abs(f)<.022&&fract((p.x+p.y)*2.6)<.6) m.a=vec3(.85,.80,.70);
  }
  return m; }
#define LONGE 34.
#define ZERO_SEMPRE false
#define VAZIO 0.
#define FUNDO vec3(.060,.040,.085)
#define PULA(i,p,w) if(i==4&&length(p-LUZ)<.24) continue;
int grupo(int k) {
  return k>=130&&k<=132||k==123?MAO_D: k>=120&&k<=122?MAO_E: k>=144||k==138||k==115?CAMINHAO: k==125||k==126||(k>=100&&k<110)||k==124||(k==143&&uAlvo==CAIXA)?CAIXA: 0;
}
int luzDe(int id){ return 4; }
bool brilhaEReflete(int id){ return true; }
float realce(int id){ return .4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  ro=vec3(0.,.9,11.);
  vec3 f=normalize(vec3(0.,-.05,0.)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  rd=normalize(f*3.07+r*uv.x+u*uv.y);
}
