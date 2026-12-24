// As pecas da rua que viram malha: formas com distancia, frente em -z, chao em y = 0, medidas em metros.
// Materiais: 1 pintura (cor de cada carro) 2 borracha 3 metal 4 preto 5 lanterna 6 farol 7 placa 8 giroflex vermelho 9 giroflex azul
//            10 letreiro aceso 11 roupa 12 capacete 13 bau laranja 14 tronco 15 bau do caminhao 16 faixa refletiva 17 chapa
// 18 folha 19 poste 20 lampada 21 pele 25 espelho 26 por dentro da van, de luz acesa 27 a lampada dela 28 a maca
uniform float uGordo;   // na malha de longe, engrossa o que e fino: folha, braco do poste, retrovisor
float cil(vec3 p,float r,float h,float k){ vec2 d=vec2(length(p.yz)-r+k,abs(p.x)-h+k); return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
void rodas(inout vec2 r,vec3 p,float x,float z1,float z2,float R) {
  vec3 a=vec3(abs(p.x),p.yz);
  for(int i=0;i<2;i++) {
    vec3 q=a-vec3(x,R,i==0?z1:z2); U(r,cil(q,R,.12,.05),2.); U(r,cil(q-vec3(.03,0,0),R*.58,.11,.03),3.);
  }
}
// fecha por dentro o vao das rodas: sem isto se ve a calcada do outro lado
void vao(inout vec2 r,vec3 p,float z,vec3 b){ U(r,rbox(vec3(p.x,p.y-b.y-.26,abs(p.z)-z),b,.03),2.); }
vec2 carro(vec3 p,bool pol){ vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.yz);
  float b=rbox(p-vec3(0,.56,0),vec3(.90,.34,1.95),.20); b=smin(b,rbox(p-vec3(0,.62,.05),vec3(.93,.20,1.80),.18),.10);
  vec3 c=p-vec3(0,1.12,.18);
  float in1=.30*smoothstep(-.25,.45,c.y);
  float cab=rbox(vec3(c.x*(1.+in1*.55),c.y,c.z*(1.+in1*.75)),vec3(.80,.42,1.12),.22); b=smin(b,cab,.12);
  b=smax(b,-(length(a.yz-vec2(.34,-1.22))-.42),.05); b=smax(b,-(length(a.yz-vec2(.34,1.22))-.42),.05); U(r,b*.85,1.);
  rodas(r,p,.80,-1.22,1.22,.34); vao(r,p,1.22,vec3(.56,.28,.46));
  U(r,rbox(p-vec3(0,.36,1.93),vec3(.88,.11,.09),.06),4.); U(r,rbox(p-vec3(0,.36,-1.93),vec3(.88,.11,.09),.06),4.);
  U(r,rbox(a-vec3(.70,.70,1.90),vec3(.17,.10,.06),.04),5.); U(r,ell(a-vec3(.64,.66,-1.90),vec3(.17,.13,.08)),6.);
  U(r,rbox(p-vec3(0,.56,1.95),vec3(.27,.075,.02),.015),7.); U(r,rbox(a-vec3(.98,.98,-.55),vec3(.10,.07,.06),.04),1.);
  if(pol) {
    U(r,rbox(p-vec3(0,.52,-1.99),vec3(.46,.12,.05),.03),4.);
    U(r,rbox(p-vec3(0,1.60,.15),vec3(.62,.035,.16),.03),4.);
    U(r,rbox(p-vec3(-.33,1.70,.15),vec3(.28,.08,.13),.05),8.);
    U(r,rbox(p-vec3(.33,1.70,.15),vec3(.28,.08,.13),.05),9.);
  }
  return r; }
// o camburao: alto, quadrado e pesado, com quebra-mato na frente e a carroceria fechada atras
vec2 camburao(vec3 p){ vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.yz);
  float b=rbox(p-vec3(0,.92,.04),vec3(1.00,.42,2.32),.15);
  b=smin(b,rbox(p-vec3(0,1.10,-1.50),vec3(.95,.30,.80),.16),.08);
  vec3 c=p-vec3(0,1.60,.66); c.x*=1.+.09*smoothstep(-.3,.5,c.y);
  float cab=rbox(c,vec3(.95,.56,1.66),.15);
  cab=smax(cab,dot(p-vec3(0,1.36,-.96),normalize(vec3(0,.52,-.85))),.09); b=smin(b,cab,.08);
  b=smax(b,-(length(a.yz-vec2(.42,-1.52))-.54),.03); b=smax(b,-(length(a.yz-vec2(.42,1.52))-.54),.03); U(r,b*.88,1.);
  rodas(r,p,.88,-1.52,1.52,.42); vao(r,p,1.52,vec3(.66,.40,.58));
  U(r,rbox(p-vec3(0,.60,2.36),vec3(1.00,.13,.11),.05),4.); U(r,rbox(p-vec3(0,.62,-2.38),vec3(1.00,.16,.13),.05),4.);
  {
    vec3 q=vec3(a.x,p.y,p.z+2.60);
    float g=min(rc(q,vec3(0,1.24,.02),vec3(.60,1.24,.02),.050,.050),rc(q,vec3(0,.93,0),vec3(.66,.93,0),.045,.045));
    g=min(g,min(rc(q,vec3(.60,1.24,.02),vec3(.66,.50,.04),.052,.052),rc(q,vec3(.22,1.24,.02),vec3(.22,.55,.02),.045,.045))); U(r,g,4.);
  }
  U(r,rbox(a-vec3(.90,1.12,2.34),vec3(.075,.24,.05),.03),5.); U(r,ell(a-vec3(.80,.95,-2.32),vec3(.17,.15,.09)),6.);
  U(r,rbox(p-vec3(0,.86,2.37),vec3(.28,.08,.02),.015),7.); U(r,rbox(a-vec3(1.10,1.44,-.84),vec3(.10,.13,.07),.04),4.);
  U(r,rbox(p-vec3(0,2.19,-.35),vec3(.82,.045,.18),.03),4.);
  U(r,rbox(p-vec3(-.42,2.30,-.35),vec3(.38,.10,.15),.05),8.); U(r,rbox(p-vec3(.42,2.30,-.35),vec3(.38,.10,.15),.05),9.);
  return r; }
vec2 caminhao(vec3 p) {
  vec2 r=vec2(1e3,0.);
  vec3 a=vec3(abs(p.x),p.yz);
  U(r,rbox(p-vec3(0,2.35,1.1),vec3(1.28,1.35,4.0),.08)+.018*smoothstep(-.4,.4,sin(p.z*11.))*step(1.2,a.x),15.);
  U(r,rbox(p-vec3(0,.86,.6),vec3(.55,.12,4.6),.05),4.);
  U(r,rbox(p-vec3(0,1.45,-4.15),vec3(1.22,1.05,.95),.24),1.); rodas(r,p,1.05,-3.9,2.2,.50);
  rodas(r,p,1.05,3.4,3.4,.50);
  U(r,rbox(p-vec3(0,1.08,5.12),vec3(1.26,.09,.04),.02),16.);
  U(r,rbox(a-vec3(1.06,.80,5.05),vec3(.13,.12,.05),.04),5.);
  U(r,rbox(p-vec3(0,.62,5.02),vec3(1.2,.07,.07),.04),4.);
  U(r,rbox(a-vec3(1.22,.62,-.6),vec3(.14,.28,.70),.05),17.);
  U(r,ell(a-vec3(.86,.86,-5.08),vec3(.20,.15,.08)),6.);
  return r;
}
vec2 onibus(vec3 p){ vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.yz); float b=rbox(p-vec3(0,1.78,0),vec3(1.28,1.42,4.6),.22);
  b=smax(b,-(length(a.yz-vec2(.45,-2.9))-.56),.05); b=smax(b,-(length(a.yz-vec2(.45,2.7))-.56),.05); U(r,b,1.);
  rodas(r,p,1.12,-2.9,2.7,.45);
  U(r,rbox(p-vec3(0,2.86,4.58),vec3(.86,.19,.06),.05),10.);
  U(r,rbox(p-vec3(0,2.86,-4.58),vec3(.86,.19,.06),.05),10.);
  U(r,rbox(p-vec3(0,.52,4.60),vec3(1.24,.13,.07),.05),4.);
  U(r,rbox(p-vec3(0,.52,-4.60),vec3(1.24,.13,.07),.05),4.);
  U(r,rbox(a-vec3(1.08,.98,4.60),vec3(.11,.24,.05),.04),5.);
  U(r,ell(a-vec3(.92,.82,-4.58),vec3(.19,.15,.07)),6.); U(r,rbox(p-vec3(0,.80,4.62),vec3(.30,.09,.03),.02),7.);
  return r;
}
vec2 moto(vec3 p){ vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.yz);
  for(int i=0;i<2;i++){ vec3 q=p-vec3(0,.32,i==0?-.68:.62); U(r,length(vec2(length(q.yz)-.255,q.x))-.068,2.); U(r,cil(q,.09,.07,.02),3.); }
  U(r,rc(p,vec3(0,.34,-.66),vec3(0,.98,-.40),.050,.045),3.);
  U(r,rc(p,vec3(0,.36,.60),vec3(0,.62,.05),.055,.09),4.); U(r,rbox(p-vec3(0,.46,.0),vec3(.14,.17,.26),.09),4.);
  U(r,ell(p-vec3(0,.80,-.18),vec3(.16,.15,.30)),1.); U(r,rbox(p-vec3(0,.77,.34),vec3(.13,.06,.38),.05),4.);
  U(r,rc(a,vec3(.0,1.02,-.40),vec3(.36,1.05,-.30),.028,.034),4.);
  U(r,rbox(p-vec3(0,.70,.74),vec3(.10,.05,.03),.02),5.);
  U(r,rbox(p-vec3(0,.55,.76),vec3(.09,.065,.015),.01),7.); U(r,ell(p-vec3(0,.86,-.58),vec3(.10,.10,.08)),6.);
  float c=rc(p,vec3(0,.86,.22),vec3(0,1.34,.02),.17,.19);
  c=smin(c,rc(a,vec3(.17,1.38,.02),vec3(.33,1.16,-.16),.085,.07),.06);
  c=smin(c,rc(a,vec3(.33,1.16,-.16),vec3(.34,1.06,-.32),.066,.055),.03); U(r,c,11.);
  U(r,smin(rc(a,vec3(.11,.86,.16),vec3(.21,.66,-.22),.10,.085),rc(a,vec3(.21,.66,-.22),vec3(.19,.26,.02),.085,.065),.04),11.5);
  U(r,length(p-vec3(0,1.62,-.04))-.175,12.); U(r,rbox(p-vec3(0,1.24,.40),vec3(.26,.28,.18),.04),13.);
  return r;
}
vec2 palmeira(vec3 p) {
  vec2 r=vec2(1e3,0.);
  float y=clamp(p.y,0.,8.);
  vec2 c=vec2(.55,.12)*(y/8.)*(y/8.);
  float d=length(p.xz-c)-mix(.21,.105,y/8.)-uGordo*.6-.018*sin(p.y*16.); U(r,max(d,max(-p.y,p.y-8.))*.8,14.);
  vec3 q=p-vec3(.55,7.95,.12); U(r,length(q)-.24,14.);
  for(int i=0;i<9;i++) {
    float an=float(i)*.698+.2*sin(float(i)*3.);
    vec3 v=vec3(cos(an)*q.x+sin(an)*q.z,q.y,-sin(an)*q.x+cos(an)*q.z);
    // acaba em .88, antes de a folha virar um fio
    float t=clamp(v.x/2.8,0.,.88), cai=.8+.2*sin(float(i)*2.);
    float h=.62*sin(t*2.2)-1.35*t*t*cai, desce=(1.364*cos(t*2.2)-2.7*t*cai)/2.8;
    float larg=.31*sin((t*.94+.13)*3.1416);
    // desconta a inclinacao: a ponta desce quase a pique, e medida na vertical ficava mais fina que a malha e se partia
    vec3 k=vec3(v.x-t*2.8,(v.y-h+abs(v.z)*.55)/sqrt(1.3+desce*desce),max(abs(v.z)-larg,0.)); U(r,(length(k)-.062-uGordo)*.8,18.);
  }
  return r; }
vec2 poste(vec3 p) {
  vec2 r=vec2(1e3,0.);
  float g=uGordo*.5; U(r,rc(p,vec3(0,0,0),vec3(0,8.6,0),.135,.095),19.);
  U(r,rbox(p-vec3(0,8.1,0),vec3(.95,.06,.06)+g,.02),19.);
  U(r,rbox(p-vec3(0,7.3,0),vec3(.70,.055,.055)+g,.02),19.); U(r,cil((p-vec3(.32,7.62,.0)).yxz,.17,.36,.04),19.);
  U(r,rc(p,vec3(0,7.05,0),vec3(-1.62,7.42,0),.060+g*1.4,.056+g*1.4),19.);
  U(r,rbox(p-vec3(-1.72,7.38,0),vec3(.30,.07,.12),.05),19.);
  U(r,rbox(p-vec3(-1.74,7.31,0),vec3(.20,.035,.085),.02),20.);
  return r;
}
// a van do bando, por fora: aparece na entrada e no fim
// aberta: so na abertura do jogo, com a porta de correr corrida para tras e a luz de dentro acesa (26 e 27)
vec2 van(vec3 p,bool aberta) {
  vec2 r=vec2(1e3,0.);
  vec3 a=vec3(abs(p.x),p.yz);
  float b=rbox(p-vec3(0,1.30,.30),vec3(.98,1.02,2.40),.20);
  b=smax(b,dot(p-vec3(0,1.62,-1.95),normalize(vec3(0,.60,-.80))),.12);
  b=smin(b,rbox(p-vec3(0,.86,-2.10),vec3(.94,.46,.62),.22),.12);
  b=smax(b,-(length(a.yz-vec2(.37,-1.62))-.46),.012); b=smax(b,-(length(a.yz-vec2(.37,1.62))-.46),.012);
  b=smax(b,-(max(abs(p.x)-.012,max(abs(p.y-1.35)-.86,2.66-p.z))),.02);
  float oco=min(rbox(p-vec3(0,1.24,.70),vec3(.84,.78,1.66),.08),rbox(p-vec3(.98,1.22,.24),vec3(.40,.76,.62),.07));
  if(aberta&&-oco>b) U(r,max(b,-oco)*.88,abs(p.x)<.90?26.:4.); else U(r,b*.88,1.);
  rodas(r,p,.86,-1.62,1.62,.37); vao(r,p,1.62,vec3(.62,.34,.52));
  U(r,rbox(p-vec3(0,.44,2.72),vec3(.98,.11,.10),.05),4.);
  U(r,rbox(p-vec3(0,.44,-2.72),vec3(.96,.13,.10),.05),4.);
  U(r,rbox(a-vec3(.89,1.04,2.68),vec3(.065,.22,.05),.03),5.);
  U(r,rbox(p-vec3(0,.74,2.70),vec3(.30,.085,.025),.015),7.);
  U(r,ell(a-vec3(.72,.86,-2.70),vec3(.19,.15,.08)),6.);
  U(r,rbox(a-vec3(.62,2.36,.5),vec3(.03,.03,1.6),.02),4.);
  if(aberta) {
    U(r,rbox(p-vec3(1.055,1.24,1.56),vec3(.035,.80,.66),.03),1.); U(r,rbox(p-vec3(-.05,1.86,.30),vec3(.20,.05,.52),.04),27.);
    U(r,rbox(p-vec3(-.38,1.14,.75),vec3(.34,.09,.98),.08),28.); U(r,rbox(p-vec3(0,.62,1.62),vec3(.77,.37,.55),.05),26.);
  }
  return r;
}
// o que e fino na van. Vai em malha propria, mais cerrada que a da lataria: a van inteira nessa finura pesaria doze vezes mais
vec2 detalhe(vec3 p) {
  vec2 r=vec2(1e3,0.);
  vec3 a=vec3(abs(p.x),p.yz);
  // retrovisor: dois bracos, a concha na cor da van e o espelho virado para tras
  for(int i=0;i<2;i++) { float y=i==0?1.40:1.58; U(r,rc(a,vec3(.95,y,-1.66),vec3(1.12,y+.01,-1.60),.022,.018),4.); }
  vec3 q=a-vec3(1.17,1.50,-1.585);
  U(r,smax(rbox(q,vec3(.105,.185,.075),.060),-rbox(q-vec3(0,0,.075),vec3(.082,.160,.018),.03),.01),1.);
  U(r,rbox(q-vec3(0,0,.048),vec3(.088,.166,.016),.012),25.);
  // portas de tras: dois puxadores em pe, com a base escura, e as dobradicas
  q=a-vec3(.105,1.13,2.70);
  U(r,rbox(q,vec3(.036,.215,.012),.010),4.);
  U(r,rc(q,vec3(0,-.150,.060),vec3(0,.150,.060),.019,.019),3.);
  for(int i=0;i<2;i++) { float y=i==0?-.150:.150; U(r,rc(q,vec3(0,y,0),vec3(0,y,.060),.017,.017),3.); }
  U(r,rbox(vec3(a.x-.900,abs(p.y-1.33)-.63,p.z-2.685),vec3(.050,.060,.026),.018),4.);
  // de lado: o puxador das portas da frente e, na direita, a porta de correr com o trilho
  q=a-vec3(.985,1.27,-.92);
  U(r,rbox(q,vec3(.010,.050,.115),.008),4.); U(r,rc(q,vec3(.030,0,-.080),vec3(.030,0,.080),.015,.015),3.);
  q=p-vec3(.985,1.13,-.46);
  U(r,rbox(q,vec3(.010,.125,.046),.008),4.); U(r,rc(q,vec3(.030,-.090,0),vec3(.030,.090,0),.015,.015),3.);
  U(r,rbox(p-vec3(.982,1.36,1.58),vec3(.014,.026,.92),.010),4.);
  return r;
}
vec2 lixo(vec3 p) {
  vec2 r=vec2(1e3,0.);
  float d=ell(p-vec3(-.22,.27,.05),vec3(.36,.32,.34));
  d=smin(d,ell(p-vec3(-.20,.60,.05),vec3(.08,.12,.08)),.10); d+=.03*sin(p.x*17.+p.y*9.)*sin(p.z*15.);
  U(r,d*.8,4.);
  float e=ell(p-vec3(.34,.21,-.16),vec3(.30,.25,.28)); e+=.025*sin(p.x*21.+p.y*11.)*sin(p.z*19.); U(r,e*.8,4.);
  U(r,rbox(p-vec3(.28,.22,.34),vec3(.24,.22,.20),.02),13.5);
  return r;
}
// o posto: cobertura com luz embaixo, quatro colunas, duas bombas numa ilha e a lojinha no fundo. O meio e o da cobertura
vec2 posto(vec3 p) {
  vec2 r=vec2(1e3,0.);
  vec3 a=vec3(abs(p.x),p.y,abs(p.z)); U(r,rbox(p-vec3(0,5.05,0),vec3(5.4,.42,4.4),.08),21.);
  U(r,rbox(p-vec3(0,4.60,0),vec3(5.1,.05,4.1),.03),22.);
  U(r,rbox(a-vec3(4.4,2.3,3.4),vec3(.17,2.3,.17),.04),15.);
  U(r,rbox(p-vec3(0,.09,0),vec3(1.0,.10,3.0),.06),12.);
  for(int i=0;i<2;i++) {
    vec3 q=p-vec3(0,1.02,i==0?-1.5:1.5); U(r,rbox(q,vec3(.42,.86,.30),.10),23.);
    U(r,rc(q,vec3(.46,.30,0),vec3(.62,-.10,.10),.05,.05),4.);
    U(r,rc(q,vec3(.62,-.10,.10),vec3(.48,-.50,.05),.04,.04),4.);
  }
  U(r,rbox(p-vec3(8.2,1.7,0),vec3(1.8,1.7,4.6),.08),24.); return r; }
vec2 peca(vec3 p,int q) {
  if(q==9) return posto(p);
  if(q==10) return detalhe(p);
  if(q==11) return camburao(p);
  if(q==12) return van(p,true);
  return q==0?carro(p,false):q==1?carro(p,true):q==2?caminhao(p):q==3?onibus(p):q==4?moto(p):q==5?palmeira(p):q==6?poste(p):q==7?van(p,false):lixo(p);
}
