// A van cortada ao meio, vista de lado, com tudo o que tem dentro. x = (pixel da tela 2 - 640) / 100, y para cima a partir do piso,
// z para a camera. O corte passa em z .86. Fora da van e na janela da cabine fica transparente: a cidade passa ao vivo atras.
#define VAN 1
#define VIDRO 2            // a janelinha fechada
#define ALCA 4             // uma alca de segurar, sozinha: no jogo ela pende com a van
#define CAIXA 16
#define MACO 32
#define MALA 8             // o dinheiro na mala
#define FUNDOS 64          // a porta de tras, com o fim da casca: fechada ou aberta
#define EXTINTOR 128       // pendurado na parede, e o mesmo na mao de quem leva
uniform int uAbertos;      // 1: as folhas da porta de tras viradas para fora
uniform float uMacos;      // quantos macos ainda ha nela, ate 8
uniform float uEncharca;   // 0 a gaze do amigo limpa, 1 encharcada, com o sangue descendo pelo lado de ca
const vec2 CASCO[18]=vec2[18](
  vec2(-4.90,-.42),vec2(-5.00,-.04),vec2(-5.02,3.36),vec2(-4.98,3.66),vec2(-4.86,3.88),vec2(-4.64,4.00),
  vec2(2.40,4.12),vec2(2.72,4.09),vec2(3.00,3.92),vec2(4.30,2.40),vec2(5.32,2.18),vec2(5.72,1.98),
  vec2(5.96,1.50),vec2(6.06,.62),vec2(6.14,.38),vec2(6.14,-.08),vec2(6.10,-.28),vec2(5.98,-.42));
const vec2 VAOT[6]=vec2[6](vec2(-4.82,0.),vec2(-4.82,3.34),vec2(-4.72,3.62),vec2(-4.48,3.72),vec2(1.80,3.76),vec2(1.80,0.));
const vec2 VAOC[9]=vec2[9](
  vec2(2.10,0.),vec2(2.10,3.78),vec2(2.38,3.80),vec2(2.62,3.76),vec2(2.78,3.64),vec2(4.04,2.18),
  vec2(4.16,2.00),vec2(4.20,1.78),vec2(4.24,0.));
const vec2 JANELA[6]=vec2[6](vec2(2.30,2.30),vec2(2.30,3.42),vec2(2.40,3.54),vec2(2.64,3.52),vec2(2.76,3.42),vec2(3.72,2.30));
#define POLI(NOME,V,N) float NOME(vec2 p){ float d=dot(p-V[0],p-V[0]),s=1.; for(int i=0,j=N-1;i<N;j=i,i++){ vec2 e=V[j]-V[i],w=p-V[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b)); bvec3 c=bvec3(p.y>=V[i].y,p.y<V[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) s=-s; } return s*sqrt(d); }
POLI(casco,CASCO,18)
POLI(vaoT,VAOT,6)
POLI(vaoC,VAOC,9)
POLI(janela,JANELA,6)
vec3 rgb(int h){ vec3 c=vec3(h>>16,(h>>8)&255,h&255)/255.; return pow(c,vec3(2.2)); }

const vec3 HC=vec3(-2.70,1.66,.04); const float HS=.60;     // a cabeca do amigo, deitada, com o rosto um pouco para a camera
vec3 headL(vec3 p){ vec3 v=(p-HC)/HS; vec3 h=vec3(-v.z,-v.x,v.y); h.xz=rot(.86)*h.xz; h.yz=rot(-.20)*h.yz; return h; }
const vec3 MONI=vec3(-2.16,2.36,-1.36), SETA=vec3(-.30,3.02,-.60);

float cap(vec3 p,vec3 a,vec3 b,float r){ return rc(p,a,b,r,r); }
float disco(vec3 q,float R,float h,float k){ vec2 d=vec2(length(q.xy)-R,abs(q.z)-h)+k; return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
vec2 roda(vec3 q) {
  vec2 r=vec2(1e3,0.);
  float R=length(q.xy);
  vec2 d=vec2(abs(R-.45)-.05,abs(q.z)-.07); U(r,length(max(d,0.))+min(max(d.x,d.y),0.)-.095,20.);
  float a=atan(q.y,q.x);
  float c=max(R-.33,abs(q.z-.12)-.05)-.02;
  c+=.035*smoothstep(-.25,.25,sin(a*5.+1.))*smoothstep(.09,.13,R)*smoothstep(.31,.26,R); U(r,c*.8,21.);
  U(r,length(q-vec3(0,0,.17))-.075,22.);
  return r;
}

vec2 maca(vec3 p){ vec2 r=vec2(1e3,0.); vec3 q=p-vec3(-1.40,0.,0.); vec3 a=vec3(q.xy,abs(q.z));
  float col=rbox(q-vec3(0,1.19,0),vec3(1.70,.115,.50),.09); col+=.010*sin(q.x*3.7)*sin(q.z*5.); U(r,col,30.);
  U(r,rbox(a-vec3(0,1.045,.50),vec3(1.74,.045,.035),.02),9.);
  U(r,min(rbox(q-vec3(1.72,1.045,0),vec3(.03,.045,.50),.02),rbox(q-vec3(-1.72,1.045,0),vec3(.03,.045,.50),.02)),9.);
  U(r,min(cap(a,vec3(-1.38,1.0,.43),vec3(.94,.20,.43),.038),cap(a,vec3(1.38,1.0,.43),vec3(-.94,.20,.43),.038)),9.);
  U(r,length(a-vec3(0,.60,.45))-.075,22.);
  U(r,rbox(a-vec3(0,.19,.43),vec3(1.48,.038,.035),.02),9.);
  {
    vec3 b=vec3(abs(q.x)-1.26,q.y-.085,a.z-.43); U(r,disco(b,.085,.035,.02),20.);
    U(r,cap(b,vec3(0,.02,0),vec3(0,.10,0),.022),9.);
  }
  // grade da beirada, na frente do corpo
  {
    float g=min(cap(q,vec3(-1.62,1.02,.56),vec3(-1.62,1.42,.56),.024),cap(q,vec3(-.42,1.02,.56),vec3(-.42,1.42,.56),.024));
    g=min(g,cap(q,vec3(-1.62,1.42,.56),vec3(-.42,1.42,.56),.026));
    g=min(g,cap(q,vec3(-1.02,1.02,.56),vec3(-1.02,1.42,.56),.020)); U(r,g,9.);
  }
  return r; }
vec2 amigo(vec3 p){ vec2 r=vec2(1e3,0.);
  U(r,ell(p-vec3(-2.80,1.40,0.),vec3(.42,.17,.44))+.012*sin(p.x*9.+p.z*4.),33.);
  float t=smin(ell(p-vec3(-1.98,1.52,0),vec3(.60,.31,.44)),ell(p-vec3(-1.32,1.50,0),vec3(.66,.28,.42)),.16);
  t+=.010*sin(p.x*13.+p.z*7.+2.*vn(p*3.)); U(r,t*.9,34.);
  U(r,cap(p,vec3(-2.44,1.58,.02),vec3(-2.20,1.56,.02),.13),1.);
  float l=smin(ell(p-vec3(-.55,1.46,0),vec3(.66,.27,.45)),ell(p-vec3(.06,1.46,0),vec3(.46,.24,.42)),.2);
  l=smin(l,ell(p-vec3(.24,1.56,.05),vec3(.17,.25,.26)),.14);
  l=smin(l,rbox(p-vec3(-.32,1.22,0),vec3(.66,.155,.555),.08),.10);
  l+=.022*sin(p.x*11.+2.*vn(p*2.))*smoothstep(1.55,1.10,p.y)+.010*sin(p.x*5.+p.z*8.);
  l=smax(l,-(p.x+1.00+.04*sin(p.z*9.)),.05); U(r,l*.8,35.);
  { vec3 g=p-vec3(-1.44,1.775,.10); g.xy=rot(.05)*g.xy; U(r,rbox(g,vec3(.23,.045,.17),.03)+.006*sin(g.x*30.),36.); }
  // o braco de ca segura a grade
  float b=smin(rc(p,vec3(-2.22,1.58,.36),vec3(-2.02,1.40,.58),.150,.125),rc(p,vec3(-2.02,1.40,.58),vec3(-1.92,1.36,.61),.125,.115),.05)+.008*sin(p.x*24.+p.y*18.);
  U(r,b*.9,34.);
  float m=rc(p,vec3(-1.95,1.36,.60),vec3(-1.66,1.42,.60),.078,.062);
  m=smin(m,ell(p-vec3(-1.58,1.43,.60),vec3(.10,.085,.075)),.05);
  for(int i=0;i<4;i++) {
    float x=-1.62+.042*float(i); m=smin(m,rc(p,vec3(x,1.49,.60),vec3(x+.012,1.40,.665),.027,.024),.018);
  }
  U(r,m,1.);
  { float d=length(p-HC); if(d>.95) U(r,d-.80,2.); else { vec2 h=cabAmigo(headL(p)); h.x*=HS; if(h.x<r.x) r=h; } }
  return r; }
vec2 armario(vec3 p) {
  vec2 r=vec2(1e3,0.);
  vec3 q=p-vec3(1.07,2.08,-1.16);
  float c=rbox(q,vec3(.63,1.18,.41),.03); c=smax(c,-rbox(q-vec3(0,0,.14),vec3(.53,1.08,.40),.02),.015);
  U(r,c,40.);
  for(int i=0;i<3;i++) {
    float y=.40-.705*float(i); U(r,rbox(q-vec3(0,y,.02),vec3(.55,.035,.36),.012),41.);
    U(r,cap(vec3(q.x,q.y+.05*q.x*q.x*4.-.012,q.z),vec3(-.53,y+.26,.37),vec3(.53,y+.26,.37),.018),42.);
  }
  { vec3 b=q-vec3(0.,.70,.02); U(r,rbox(b,vec3(.185,.235,.075),.06),43.); U(r,rbox(b-vec3(0,.26,0),vec3(.06,.035,.03),.01),9.); }
  for(int i=0;i<2;i++) {
    vec3 b=q-vec3(i==0?-.19:.17,-.075,.04); b.xz=rot(i==0?.12:-.10)*b.xz;
    U(r,rbox(b,vec3(.115,.195,.075),.035),44.); U(r,cap(b,vec3(.06,.19,0),vec3(.06,.36,0),.017),45.);
    U(r,rbox(b-vec3(0,.08,.075),vec3(.075,.05,.01),.01),46.);
  }
  // a prateleira de baixo: caixa de curativos e um rolo
  {
    vec3 b=q-vec3(-.14,-.86,.04);
    U(r,rbox(b,vec3(.24,.135,.17),.03),44.); U(r,rbox(b-vec3(0,.02,.175),vec3(.075,.028,.01),.006),41.); U(r,rbox(b-vec3(0,.02,.175),vec3(.028,.075,.01),.006),41.);
    vec3 g=q-vec3(.32,-.90,.08); U(r,disco(vec3(g.x,g.z,g.y),.105,.075,.03),33.);
  }
  return r; }
vec2 mala(vec3 p) {
  vec2 r=vec2(1e3,0.);
  vec3 q=p-vec3(1.06,0.,-.52);
  U(r,smax(rbox(q-vec3(0,.165,0),vec3(.56,.165,.34),.05),-rbox(q-vec3(0,.30,0),vec3(.50,.12,.28),.03),.02),48.);
  {
    vec3 l=q-vec3(0,.34,-.34); l.yz=rot(-.22)*l.yz;
    U(r,smax(rbox(l-vec3(0,.24,0),vec3(.56,.25,.07),.05),-rbox(l-vec3(0,.24,.07),vec3(.50,.20,.06),.03),.02),48.);
  }
  {
    vec3 a=vec3(abs(q.x)-.30,q.y-.20,q.z-.345); U(r,rbox(a,vec3(.05,.07,.012),.01),11.);
    U(r,cap(q,vec3(-.12,.15,.38),vec3(.12,.15,.38),.024),49.);
  }
  return r; }
vec2 dinheiro(vec3 p) {
  vec2 r=vec2(1e3,0.);
  vec3 q=p-vec3(1.06,0.,-.52);
  if(uMacos>.5) for(int i=0;i<8;i++) {
    float f=float(i);
    if(f>uMacos-.5) break;
    vec3 b=q-vec3(-.36+.24*mod(f,4.),.30+.045*step(4.,f)+.02*sin(f*2.4),i<4?.13:-.12);
    b.xz=rot(.35*sin(f*3.1))*b.xz; b.xy=rot(.10*sin(f*5.))*b.xy;
    U(r,rbox(b,vec3(.135,.045,.085),.012),50.+step(abs(b.x),.035));
  }
  return r;
}

vec2 map(vec3 p){ vec2 r=vec2(1e3,0.);
  if(TEM(VAN)){
    float ca=casco(p.xy), oco=min(vaoT(p.xy),vaoC(p.xy));
    {
      float c=max(max(ca,-oco)+.02,abs(p.z+.36)-1.27)-.02;
      for(int i=0;i<2;i++) c=smax(c,-max(length(p.xy-vec2(i==0?-3.48:4.56,-.52))-.72,.25-p.z),.03);
      c=smax(c,-rbox(p-vec3(1.95,2.56,.55),vec3(.40,.43,.62),.05),.02);
      c=max(c,-max(max(p.x+4.60,-(p.x+5.40)),max(p.y-3.46,-p.y+.02))); U(r,c,60.);
      float w=max(max(ca+.06,abs(p.z+1.66)-.08),-janela(p.xy)+.0); w=max(w,-max(p.x+4.86,p.y-3.46)); U(r,w,61.);
      U(r,max(abs(janela(p.xy)-.035)-.035,abs(p.z+1.56)-.045)-.012,62.);
    }
    // relevo das paredes
    if(p.z<-1.2&&p.x<1.9) {
      float x=p.x+4.14; x-=1.28*clamp(floor(x/1.28+.5),0.,4.);
      U(r,min(rbox(vec3(x,p.y-2.70,p.z+1.57),vec3(.52,.78,.045),.04),rbox(vec3(x,p.y-1.10,p.z+1.57),vec3(.52,.62,.045),.04)),61.);
    }
    if(p.z<-1.2&&p.x>1.9) {
      U(r,rbox(p-vec3(3.05,1.10,-1.56),vec3(.80,.86,.05),.05),61.);
      U(r,rbox(p-vec3(3.30,1.74,-1.49),vec3(.16,.04,.03),.02),9.);
    }
    // divisoria com a janelinha. A porta de tras esta em FUNDOS
    {
      vec3 q=p-vec3(1.96,1.88,-.38);
      float d=rbox(q,vec3(.13,1.90,1.20),.03); d=smax(d,-rbox(q-vec3(0,.68,.62),vec3(.4,.43,.80),.05),.02);
      U(r,d,63.);
      vec3 j=q-vec3(0,.68,.62);
      U(r,min(rbox(j-vec3(0,.45,.02),vec3(.21,.035,.72),.02),rbox(j-vec3(0,-.45,.02),vec3(.21,.035,.72),.02)),9.);
      U(r,rbox(vec3(abs(q.x)-.155,q.y+.57,q.z-1.0),vec3(.03,.15,.05),.02),11.);
    }
    // teto: barra, lampada, painel da seta
    U(r,cap(p,vec3(-4.55,3.44,-.35),vec3(1.70,3.44,-.35),.042),9.);
    {
      float x=p.x+4.24; x-=2.80*clamp(floor(x/2.80+.5),0.,2.);
      U(r,rbox(vec3(x,p.y-3.60,p.z+.35),vec3(.045,.14,.045),.01),22.);
    }
    {
      vec3 q=p-vec3(-1.40,3.02,-.35);
      float R=length(q.xz);
      float s=abs(ell(q,vec3(.40,.30,.40)))-.018; s=smax(s,-q.y,.012); U(r,s*.8,64.);
      U(r,max(length(q-vec3(0,.02,0))-.19,q.y-.06),65.); U(r,cap(q,vec3(0,.28,0),vec3(0,.42,0),.03),22.);
    }
    { vec3 q=p-SETA; U(r,rbox(q,vec3(.50,.185,.07),.05),66.); U(r,cap(vec3(abs(q.x)-.34,q.yz),vec3(0,.16,0),vec3(0,.45,.20),.018),22.); }
    // mapa, monitor
    { vec3 q=p-vec3(-3.22,2.68,-1.505); q.xy=rot(-.06)*q.xy; U(r,rbox(q,vec3(.37,.35,.012),.008)+.010*sin(q.x*7.)*sin(q.y*5.),67.); }
    {
      vec3 q=p-MONI;
      U(r,smax(rbox(q,vec3(.46,.31,.13),.06),-rbox(q-vec3(0,.02,.13),vec3(.385,.225,.03),.03),.01),68.);
      U(r,rbox(q-vec3(0,.02,.09),vec3(.39,.23,.02),.01),26.);
      U(r,cap(p,vec3(-1.80,2.10,-1.40),vec3(-1.55,1.80,-1.10),.020),45.);
      U(r,length(vec3(abs(q.x+.24)-.055,q.y+.255,q.z-.13))-.018,q.x<-.24?27.:28.);
    }
    { vec2 a=armario(p); if(a.x<r.x) r=a; a=mala(p); if(a.x<r.x) r=a; }
    if(p.x<.75&&p.y<2.5){ vec2 a=maca(p); if(a.x<r.x) r=a; a=amigo(p); if(a.x<r.x) r=a; }
    // cabine: banco, volante, painel
    {
      vec3 q=p-vec3(2.34,1.36,-.10); q.xy=rot(-.10)*q.xy;
      float b=rbox(q,vec3(.13,.66,.44),.10); b=smin(b,rbox(q-vec3(-.02,.80,0),vec3(.09,.15,.24),.07),.06);
      b=smin(b,rbox(p-vec3(2.80,.58,-.10),vec3(.52,.135,.46),.10),.08); U(r,b,70.);
      U(r,rbox(p-vec3(2.78,.22,-.10),vec3(.36,.24,.30),.04),22.);
    }
    {
      float d=rbox(p-vec3(4.10,.86,-.36),vec3(.30,.96,1.16),.12);
      d=smin(d,rbox(p-vec3(3.92,1.70,-.36),vec3(.34,.13,1.16),.10),.08); U(r,d,71.);
      U(r,length(p-vec3(3.72,1.84,.66))-.035,27.); U(r,length(p-vec3(3.86,1.86,.66))-.035,28.);
      U(r,rbox(p-vec3(3.86,.10,-.30),vec3(.36,.12,.70),.06),71.); }
    {
      vec3 q=p-vec3(3.50,1.60,-.02); q.xy=rot(.50)*q.xy;
      float R=length(q.yz); U(r,length(vec2(R-.43,q.x))-.040,72.);
      U(r,cap(q,vec3(0.),vec3(.62,-.04,0),.05),22.);
      U(r,min(cap(q,vec3(0,-.40,0),vec3(0,.40,0),.028),length(q)-.085),72.);
    }
    // por fora: rodas, farol, para-choques, estribo, luz de tras, para-brisa
    { vec2 a=roda(p-vec3(-3.48,-.52,.82)); if(a.x<r.x) r=a; a=roda(p-vec3(4.56,-.52,.82)); if(a.x<r.x) r=a; }
    U(r,rbox(p-vec3(5.98,-.08,.20),vec3(.27,.20,.80),.07),73.);
    U(r,rbox(p-vec3(-4.98,-.19,.20),vec3(.25,.16,.80),.07),73.);
    U(r,rbox(p-vec3(.50,-.40,.80),vec3(2.70,.075,.16),.04),73.);
    { vec3 q=p-vec3(5.90,1.30,.70); q.xy=rot(-.13)*q.xy; U(r,rbox(q,vec3(.13,.27,.28),.08),74.); }
    { vec3 q=p-vec3(3.56,3.02,-.35); q.xy=rot(-.873)*q.xy; U(r,rbox(q,vec3(.97,.145,1.31),.05),76.); }
    U(r,rbox(p-vec3(4.10,2.62,1.10),vec3(.13,.27,.07),.06),71.); U(r,cap(p,vec3(4.08,2.42,1.05),vec3(3.92,2.20,.92),.035),71.);
  }
  if(TEM(FUNDOS)) {
    if(uAbertos==0) {
      // o fim da casca e a porta fechada, com a janela
      float ca=casco(p.xy), oco=vaoT(p.xy);
      float c=max(max(max(ca,-oco)+.02,abs(p.z+.36)-1.27)-.02,max(max(p.x+4.60,-(p.x+5.40)),max(p.y-3.46,-p.y+.02))); U(r,c,60.);
      vec3 q=p-vec3(-4.72,1.83,-.35);
      float d=rbox(q,vec3(.075,1.66,1.18),.04); d=smax(d,-rbox(q-vec3(0,.70,.10),vec3(.2,.48,.62),.08),.02);
      U(r,d,63.); U(r,rbox(q-vec3(.10,-.42,.75),vec3(.035,.17,.05),.02),11.);
      U(r,rbox(p-vec3(-5.03,.92,.74),vec3(.065,.31,.17),.04),75.);
    }
    else {
      // as duas folhas viradas para fora, na linha da lateral. A de ca foi cortada com a lateral: sobra a beira dela
      vec3 q=p-vec3(-5.02,1.76,-1.58); q.xz=rot(-.16)*q.xz; q.x+=.60;
      float d=rbox(q,vec3(.60,1.66,.055),.04); d=smax(d,-rbox(q-vec3(-.02,.76,0),vec3(.36,.46,.2),.08),.02);
      U(r,d,60.); U(r,rbox(q-vec3(.0,-.52,.075),vec3(.44,.52,.02),.05),63.);
      U(r,rbox(q-vec3(-.46,-.02,.09),vec3(.035,.15,.04),.02),11.); U(r,rbox(q-vec3(-.02,.76,0),vec3(.37,.47,.012),.02),62.);
      // o batente que fica
      U(r,rbox(p-vec3(-4.93,1.76,-1.56),vec3(.07,1.70,.08),.02),60.);
      U(r,rbox(p-vec3(-5.00,.92,-1.50),vec3(.05,.31,.12),.04),75.);
    }
  }
  if(TEM(EXTINTOR)) {
    vec3 q=p-vec3(1.64,1.42,.05);
    U(r,cap(q,vec3(0,-.46,0),vec3(0,-.14,0),.122),47.);
    U(r,cap(q,vec3(0,-.02,0),vec3(0,.04,0),.044),9.); U(r,min(cap(q,vec3(-.10,.10,0),vec3(.11,.075,0),.021),cap(q,vec3(-.06,.045,0),vec3(.10,.05,0),.018)),45.);
    U(r,cap(q,vec3(.05,.05,.03),vec3(.15,-.06,.08),.022),45.); U(r,cap(q,vec3(.15,-.06,.08),vec3(.135,-.34,.09),.022),45.);
    U(r,rc(q,vec3(.135,-.34,.09),vec3(.13,-.46,.09),.024,.045),45.);
  }
  if(TEM(VIDRO)) U(r,rbox(p-vec3(1.96,2.56,.20),vec3(.045,.42,.62),.02),77.);
  if(TEM(ALCA)) {
    vec3 q=p-vec3(-1.40,3.40,.10); U(r,rbox(q-vec3(0,-.16,0),vec3(.045,.20,.018),.012),42.);
    vec3 t=q-vec3(0,-.52,0);
    float tri=max(abs(t.x)*.90+t.y*.44-.16*1.,-t.y-.15); U(r,length(vec2(tri,t.z))-.030,78.);
    U(r,cap(q,vec3(0,.04,-.02),vec3(0,.04,.02),.075),42.);
  }
  if(TEM(CAIXA)) {
    vec3 q=p-vec3(-1.40,1.02,.60); q.xz=rot(-.35)*q.xz; q.yz=rot(.10)*q.yz;
    U(r,rbox(q,vec3(.17,.17,.055),.03),80.); U(r,rbox(q-vec3(0,.205,0),vec3(.115,.04,.045),.015),80.);
    for(int i=0;i<4;i++) U(r,rbox(q-vec3((i&1)==0?-.070:.070,i<2?.045:-.095,.055),vec3(.055,.055,.018),.014),81.);
    U(r,length(q-vec3(-.115,.135,.055))-.026,82.); U(r,cap(q,vec3(.13,.17,0),vec3(.155,.36,0),.010),83.);
  }
  if(TEM(MACO)) {
    vec3 q=p-vec3(-1.40,1.02,.60); q.xz=rot(-.5)*q.xz; q.xy=rot(.25)*q.xy;
    U(r,rbox(q,vec3(.15,.075,.045),.012),50.+step(abs(q.x),.04));
  }
  if(TEM(MALA)){ vec2 a=dinheiro(p); if(a.x<r.x) r=a; }
  return r; }

// 0 lampada da maca, 1 vermelho e 2 azul da policia pela porta de tras, 3 a geral roxa, pelo corte, 4 o ceu pela cabine
vec4 LP(int i) {
  return i==0?vec4(-1.4,2.74,-.10,.16): i==1?vec4(-4.35,1.95,.45,.16): i==2?vec4(-4.35,2.65,-.35,.16): i==3?vec4(2.2,5.2,7.8,1.7): vec4(4.4,3.3,1.9,.5);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.78,.50)*10.: i==1?vec3(1.,.12,.07)*5.2: i==2?vec3(.10,.34,1.)*6.4: i==3?vec3(.58,.43,.94)*74.: vec3(1.,.52,.27)*17.;
}

// um fio de sangue descendo: engrossa na ponta, como gota
float fio(float x,float y,float ate,float w){ return length(vec2(x,max(0.,y-ate+w)))-w*(.72+.55*smoothstep(ate-.20,ate-.03,y)); }
// ate onde o sangue que passou da gaze desceu pelo lado de ca: 0 fora, 1 dentro
float escorre(vec3 p) {
  float x=p.x+1.44+.022*(vn(p*7.)-.5), y=1.79-p.y;
  float d=max(abs(x)-.29,y-.15-.05*sin(x*9.+1.));
  d=smin(d,fio(x+.18,y,.60,.040),.07); d=smin(d,fio(x-.01,y,.80,.050),.07);
  d=smin(d,fio(x-.12,y,.40,.030),.06); d=smin(d,fio(x-.23,y,.69,.038),.07);
  return uEncharca*smoothstep(.010,-.010,d)*step(-.12,p.z);
}
Mat material(vec3 p,vec3 n,int i) {
  Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.);
  float pint=fbm(p*3.1),fino=fbm(p*11.);
  if(i<7||i==31||i==39) { if(matAmigo(i,p,headL(p),pint,m)) return m; }
  if(i==9||i==83){ m.a=vec3(.60,.62,.68); m.me=1.; m.ro=.30; }
  else if(i==11){ m.a=vec3(.95,.66,.25); m.me=1.; m.ro=.26; }
  else if(i==20){ m.a=vec3(.040,.029,.052)*(.8+.4*fino); m.ro=.7; }
  else if(i==21){ m.a=vec3(.40,.43,.50); m.ro=.36; m.f0=.10; }
  else if(i==22){ m.a=rgb(0x4a5162)*(.8+.4*pint); m.ro=.45; m.f0=.05; }
  else if(i==26){ m.a=vec3(.010,.010,.016); m.ro=.14; m.f0=.05; }
  else if(i==27){ m.em=vec3(.2,1.,.45)*1.2; }
  else if(i==28){ m.em=vec3(1.,.72,.2)*1.2; }
  else if(i==30){ m.a=mix(rgb(0x4d6f8a)*(.8+.4*pint),vec3(.36,.018,.026),escorre(p)); m.ro=.6; }
  else if(i==33){ m.a=vec3(.70,.60,.53)*(.85+.3*pint); m.ro=.95; }
  else if(i==34) {
    bool pele=p.x>-2.36&&p.x<-1.02&&abs(p.z-.10-.05*sin(p.x*6.))<.19+.04*sin(p.x*4.)&&p.y>1.60;
    m.a=pele?vec3(.83,.535,.400):vec3(.300,.340,.130); m.a*=.84+.32*pint;
    if(pele) {
      m.sss=1.; m.ro=.55;
      float s=length((p.xz-vec2(-1.44,.10))*vec2(1.,1.3));
      m.a=mix(m.a,vec3(.33,.02,.022),.8*smoothstep(.34,.20,s+.10*(vn(p*9.)-.5)));
    }
    else m.ro=.95;
    m.a=mix(m.a,vec3(.40,.020,.028),escorre(p)); m.ro=mix(m.ro,.35,escorre(p));
  }
  else if(i==35) {
    m.a=vec3(.115,.345,.390)*(.80+.40*pint); m.ro=.92;
    float s=smoothstep(.30,.0,length((p.xy-vec2(-.92,1.62))*vec2(1.,1.6))+.16*(vn(p*7.)-.5));
    m.a=mix(m.a,vec3(.33,.020,.022),.8*s);
  }
  else if(i==36) {
    float s=smoothstep(.17,.10,length(p.xz-vec2(-1.44,.10))+.08*(vn(p*14.)-.5));
    s=max(s,uEncharca*(.86+.14*vn(p*21.))); m.a=mix(vec3(.84,.79,.71),vec3(.40,.020,.028),s); m.ro=.9;
  }
  else if(i==40){ m.a=rgb(0x6b7590)*(.84+.32*pint); if(p.z<-.80&&abs(p.x-1.07)<.54) m.a=rgb(0x2b2338); m.ro=.5; m.f0=.05; }
  else if(i==41){ m.a=rgb(0x8791ad); m.ro=.45; m.f0=.05; }
  else if(i==42){ m.a=rgb(0xd9a24b)*(.85+.3*fino); m.ro=.8; }
  else if(i==43) {
    m.a=mix(vec3(.42,.010,.014),vec3(.74,.60,.62),smoothstep(2.83,2.86,p.y));
    vec2 e=(p.xy-vec2(1.07,2.71))*7.4;
    if(max(abs(e.x),abs(e.y))<.62) {
      float gt=min(length(e+vec2(0.,.12))-.26,max(abs(e.x)*1.7+e.y-.42,-e.y-.12));
      m.a=gt<0.?vec3(.55,.03,.03):vec3(.84,.79,.71);
    }
    m.ro=.14; m.f0=.05;
  }
  else if(i==44){ m.a=rgb(0x55506e)*(.85+.3*pint); m.ro=.5; m.f0=.05; }
  else if(i==45){ m.a=vec3(.024,.018,.034); m.ro=.5; }
  else if(i==46){ m.em=vec3(.16,.60,.30)*.55; }
  else if(i==47){ m.a=rgb(0xe14b3b)*(.85+.3*pint); if(abs(p.y-1.42+.30)<.060) m.a=rgb(0xf5ead9); m.ro=.28; m.f0=.05; }
  else if(i==48){ m.a=rgb(0x7a4d33)*(.80+.4*fino); if(n.z<.5&&p.z<-.6) m.a=rgb(0x5a3826); m.ro=.55; m.f0=.045; }
  else if(i==49){ m.a=rgb(0x3a2318); m.ro=.5; }
  else if(i==50){ m.a=vec3(.24,.44,.22)*(.85+.3*fino); m.ro=.85; }
  else if(i==51){ m.a=vec3(.80,.74,.62); m.ro=.85; }
  else if(i==60){ // a casca: piso de madeira, teto e a lataria no corte
    if(n.y>.6&&p.y<.05&&p.y>-.05&&p.z<.80) {
      float b=p.x*1.36;
      m.a=mix(rgb(0x7b5644),rgb(0x97705a),h31(vec3(floor(b),2.,3.)))*(.72+.5*vn(vec3(p.x*2.,p.z*16.,1.)))*mix(.30,1.,smoothstep(.0,.03,abs(fract(b)-.5)<.5?.5-abs(fract(b)-.5):1.));
      m.ro=.7;
      float poca=uEncharca*smoothstep(1.,.86,length((p.xz-vec2(-1.40,.40))/vec2(.40,.26))+.22*(vn(p*6.)-.5));
      m.a=mix(m.a,vec3(.36,.016,.024),poca); m.ro=mix(m.ro,.16,poca); m.f0=.05;
    }
    else if(p.z<.80&&(n.y<-.3||abs(n.x)>.5)&&p.x>-4.9&&p.x<4.2){ m.a=rgb(0x362842)*(.8+.4*pint); m.ro=.8; }
    else if(p.x>1.78&&p.x<2.12&&p.y>.0&&p.y<3.77){ m.a=rgb(0x6d7fa6)*(.82+.36*pint); m.ro=.5; m.f0=.05; }
    else {
      m.a=vec3(.062,.360,.275); m.a=mix(m.a,vec3(.035,.200,.165),smoothstep(-.03,-.05,p.y));
      m.a=mix(m.a,vec3(.040,.225,.185),.8*smoothstep(4.24,4.30,p.x)*smoothstep(1.98,1.90,p.y+.18*(p.x-4.3)));
      m.a*=.86+.26*pint; m.ro=.42; m.f0=.05;
      if(p.y>3.80&&n.z<.5) m.a*=1.15;
    }
  }
  else if(i==61){ m.a=p.x<1.9?mix(rgb(0x43324f),rgb(0x523f61),smoothstep(-1.545,-1.53,p.z)):rgb(0x4a3656); m.a*=.80+.4*pint; m.ro=.75; }
  else if(i==62){ m.a=vec3(.030,.020,.042); m.ro=.5; }
  else if(i==63){ m.a=rgb(0x57678a)*(.82+.36*pint); m.ro=.5; m.f0=.05; }
  else if(i==64) {
    if(p.y<3.0||length((p-vec3(-1.40,3.02,-.35))/vec3(.40,.30,.40))<1.) m.a=vec3(.85,.80,.70);
    else m.a=rgb(0x8b93a5);
    m.ro=.35; m.f0=.05;
  }
  else if(i==65){ m.a=vec3(.9); m.em=vec3(1.,.80,.52)*3.4; }
  else if(i==66){ m.a=vec3(.020,.014,.030); m.ro=.4; m.f0=.05; }
  else if(i==67) {
    vec2 q=(p.xy-vec2(-3.22,2.68)); m.a=rgb(0xd8c5a4)*(.82+.34*fino);
    float l=min(abs(q.y-.42*q.x-.02),min(abs(q.x+.10-.25*q.y),abs(q.x-.17+.12*q.y)));
    m.a=mix(m.a,rgb(0x8d9a5b),.8*smoothstep(.016,.008,l));
    float t=abs(q.y+.16-.20*sin(q.x*6.+.6));
    m.a=mix(m.a,rgb(0xc2371f),smoothstep(.020,.012,t)*step(.35,fract(q.x*9.)));
    m.a*=mix(.7,1.,smoothstep(.0,.02,abs(q.x-.03))); m.ro=.9;
  }
  else if(i==68){ m.a=rgb(0x5a5370)*(.85+.3*pint); m.ro=.45; m.f0=.05; }
  else if(i==70){ m.a=rgb(0x8a4353)*(.78+.44*pint)*mix(.6,1.,smoothstep(.0,.02,abs(abs(p.z+.10)-.24))); m.ro=.6; m.f0=.045; }
  else if(i==71){ m.a=rgb(0x33263f)*(.8+.4*pint); m.ro=.6; }
  else if(i==72){ m.a=rgb(0x54495f); m.ro=.4; m.f0=.05; }
  else if(i==73){ m.a=rgb(0x4a5162)*(.8+.4*pint); m.ro=.5; m.f0=.05; }
  else if(i==74){ m.a=rgb(0xffe9b0); m.ro=.14; m.f0=.06; }
  else if(i==75){ m.a=rgb(0xe14b3b); m.ro=.2; m.f0=.06; }
  else if(i==76) {
    m.a=vec3(.135,.250,.300)*(.80+.7*smoothstep(.46,.50,fract(p.x*.8+p.y*.5))*smoothstep(.62,.58,fract(p.x*.8+p.y*.5)));
    m.ro=.12; m.f0=.10;
  }
  else if(i==77){ m.a=vec3(.36,.62,.72); m.ro=.08; m.f0=.10; }
  else if(i==80){ m.a=vec3(.085,.105,.150); m.ro=.4; m.f0=.05; }
  else if(i==81){ m.a=vec3(.80,.72,.60); m.ro=.5; }
  else if(i==82){ m.em=vec3(1.,.10,.06)*3.; }
  else if(i==78){ m.a=rgb(0xdccbb8); m.ro=.6; }
  return m; }
#define LONGE 26.
#define ZERO_SEMPRE false
#define VAZIO 0.
#define FUNDO vec3(.060,.040,.085)
int grupo(int k) {
  return TEM(EXTINTOR)&&(k==47||k==9||k==45)?EXTINTOR: TEM(FUNDOS)&&(k==60||k==63||k==11||k==62||k==75)?FUNDOS: k==77?VIDRO: k>=80?CAIXA: k==50||k==51?(TEM(MACO)?MACO:MALA): (TEM(ALCA)&&(k==42||k==78))?ALCA: 0;
}
int luzDe(int id){ return id==65?0:4; }
bool brilhaEReflete(int id){ return false; }
float realce(int id){ return .35; }
void camera(vec2 uv,out vec3 ro,out vec3 rd){ ro=vec3(.58,1.95,15.); rd=normalize(vec3(uv,-4.06)); }
