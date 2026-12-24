// As tres pessoas do bando, por juntas. 100 pixels do desenho em 2D valem 1; o chao fica em y = 0 e o corpo olha para onde uGiro manda.
uniform int uQuem;          // 0 motorista, 1 cirurgiao, 2 atiradora, 3 o amigo (so com bando.glsl)
uniform vec3 J[16];         // quadril, pescoco, cabeca, ombro cotovelo mao (perto, longe), quadril joelho pe (perto, longe)
uniform vec4 uGiro;         // para onde o corpo olha (x, z), giro e inclinacao da cabeca
uniform float uFala;        // boca aberta, de 0 a 1
uniform vec2 uOlhar;        // para onde os olhos vao
uniform vec2 uPe;           // quanto cada pe inclina (perto, longe), em radianos: mais que zero levanta a ponta
uniform vec2 uVento;        // correndo ou na porta aberta: quanto o pano solto voa para tras, e em que ponto do balanco
uniform int uPeca;          // na mao: 0 nada, 1 a espingarda, 2 ela aberta para recarregar, 3 o extintor com a mangueira, 4 a mala fechada
uniform vec3 uArma[3];      // coronha, dobradica e boca do cano. No extintor: a alca, o bico e a ponta dele
vec3 naCabeca(vec3 p){ vec3 h=(p-J[2])/1.10; h.xz=rot(uGiro.z)*h.xz; h.xy=rot(uGiro.w)*h.xy; return h; }
float seg(vec3 p,vec3 a,vec3 b,vec3 c,vec3 r,float k){ return smin(rc(p,a,b,r.x,r.y),rc(p,b,c,r.y,r.z),k); }
float dobra(vec3 p,vec3 c,float f){ return .012*sin(dot(p-c,vec3(17.,31.,13.))*f)*exp(-dot(p-c,p-c)*18.); }
float maoP(vec3 p,vec3 a,vec3 b,float k) {
  vec3 D=normalize(b-a);
  vec3 S=normalize(cross(D,vec3(.15,1.,.2))),V=cross(S,D);
  vec3 v=(p-b)/k;
  vec3 l=vec3(dot(v,D),dot(v,V),dot(v,S));
  float d=rbox(l-vec3(.10,0,0),vec3(.135,.075,.115),.065);
  for(int i=0;i<4;i++) {
    float z=(float(i)-1.5)*.062;
    d=smin(d,min(rc(l,vec3(.20,.03,z),vec3(.30,.0,z),.036,.034),rc(l,vec3(.30,.0,z),vec3(.24,-.075,z*.95),.034,.030)),.016);
  }
  d=smin(d,min(rc(l,vec3(.04,-.02,.10),vec3(.17,-.07,.125),.044,.038),rc(l,vec3(.17,-.07,.125),vec3(.25,-.085,.06),.038,.032)),.03);
  return d*k;
}
void olhos(inout vec2 r,vec3 q,float s,float topo,float baixo,float mp) {
  vec3 a=vec3(abs(q.x),q.yz);
  vec3 ec=vec3(.158,.035,.300); U(r,length(a-ec)-.108,3.);
  U(r,smax(length(a-ec)-.122,-(dot(a-ec,normalize(vec3(s,1.,.30)))-topo),.012),mp);
  U(r,smax(length(a-ec)-.119,-(dot(a-ec,normalize(vec3(.05,-1.,.28)))-baixo),.012),mp);
}
float cranio(vec3 q,vec3 qr,vec3 qp,vec3 qrr,float queixo) {
  vec3 a=vec3(abs(q.x),q.yz);
  float d=smin(ell(q-vec3(0,.10,-.02),qr),ell(q-qp,qrr),.20); d=smin(d,length(q-vec3(0,queixo,.20))-.066,.13);
  d=smin(d,length(a-vec3(.205,-.100,.235))-.102,.12); d=smax(d,-(length(a-vec3(.158,.035,.445))-.108),.085);
  float o=ell(a-vec3(.395,-.03,-.03),vec3(.045,.105,.072));
  o=smax(o,-(length(a-vec3(.447,-.02,.015))-.055),.03);
  return smin(d,o,.03);
}
vec2 cabCir(vec3 q){ vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(q.x),q.yz);
  float d=cranio(q,vec3(.365,.43,.395),vec3(0,-.25,.06),vec3(.235,.315,.285),-.540);
  float no=rc(q,vec3(0,.085,.375),vec3(0,-.105,.520),.032,.058); no=smin(no,length(a-vec3(.050,-.125,.445))-.036,.035); d=smin(d,no,.045);
  float f=uFala;
  float mo=ell(q-vec3(0,-.300-.030*f,.375),vec3(.105,.016+.074*f,.12+.06*f)); d=smax(d,-mo,.012);
  if(f>.3) U(r,rbox(q-vec3(0,-.248,.335),vec3(.080,.022,.03),.018),4.);
  d=smax(d,-(rc(a,vec3(.110,-.135,.415),vec3(.150,-.270,.345),.010,.008)),.022); U(r,d,50.);
  U(r,rc(a,vec3(.0,-.335-.095*f,.352),vec3(.070,-.325-.070*f,.335),.020,.010),52.);
  olhos(r,q,-.05,.040,.062,50.); U(r,ell(a-vec3(.165,-.068,.392),vec3(.075,.020,.02)),51.);
  U(r,smin(rc(a,vec3(.052,.150,.434),vec3(.165,.180,.420),.030,.033),rc(a,vec3(.165,.180,.420),vec3(.278,.138,.348),.033,.013),.02),53.);
  float ca=ell(q-vec3(0,.06,-.06),vec3(.400,.40,.40));
  ca=smax(ca,-(ell(q-vec3(0,-.10,.34),vec3(.345,.60,.42))),.04); ca=smax(ca,-(q.y+.16),.05);
  ca=smax(ca,q.y-.20,.05); U(r,ca+.004*sin(q.y*60.+q.z*40.),53.);
  // touca de pano com o no atras
  float to=smin(ell(q-vec3(0,.265,-.05),vec3(.455,.325,.475)),ell(q-vec3(0,.205,-.02),vec3(.432,.115,.455)),.05);
  to=smax(to,-(q.y-.205-.10*q.z),.03);
  if(to<.06) to+=.010*sin(atan(q.x,q.z+.02)*9.+q.y*6.)*smoothstep(.62,.25,q.y)+.006*(vn(q*9.)-.5);
  U(r,to*.9,54.);
  U(r,length(q-vec3(.0,.155,-.500))-.060,54.);
  U(r,rc(q,vec3(.0,.14,-.52),mix(vec3(.10,-.10,-.62),vec3(.08,.12+.12*sin(uVento.y),-.96),uVento.x),.045,.075)*.9,54.);
  U(r,rc(q,vec3(.0,.14,-.52),mix(vec3(-.10,-.02,-.66),vec3(-.06,.24+.12*sin(uVento.y+1.4),-.98),uVento.x),.045,.070)*.9,54.);
  // mascara abaixada no pescoco
  vec3 k=q-vec3(0,-.545,.10);
  float ma=smax(ell(k,vec3(.285,.145,.300)),-ell(k-vec3(0,.13,.02),vec3(.26,.13,.27)),.03);
  if(ma<.05) ma+=.008*sin(k.y*70.);
  U(r,ma*.9,55.); U(r,rc(a,vec3(.275,-.50,.10),vec3(.400,-.05,-.02),.010,.010),55.);
  return r;
}
vec2 cabEle(vec3 q){ vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(q.x),q.yz);
  float d=cranio(q,vec3(.385,.42,.40),vec3(0,-.185,.07),vec3(.285,.275,.30),-.410);
  float no=rc(q,vec3(0,.05,.365),vec3(0,-.075,.462),.026,.050); no=smin(no,length(a-vec3(.052,-.092,.415))-.034,.035); d=smin(d,no,.05);
  float f=uFala;
  d=smax(d,-ell(vec3(q.x,q.y-.9*q.x*q.x,q.z)-vec3(.01,-.262-.022*f,.385),vec3(.115,.014+.066*f,.14+.05*f)),.012);
  if(f>.3) U(r,rbox(q-vec3(0,-.215,.345),vec3(.085,.022,.03),.018),4.);
  U(r,d,60.);
  U(r,rc(a,vec3(0,-.232+.012*f,.378),vec3(.075,-.228,.352),.020,.010),62.);
  U(r,rc(a,vec3(0,-.292-.075*f,.366),vec3(.060,-.280-.050*f,.348),.024,.012),62.);
  olhos(r,q,.05,.074,.074,60.);
  U(r,smin(rc(a,vec3(.062,.158,.424),vec3(.165,.182,.420),.021,.024),rc(a,vec3(.165,.182,.420),vec3(.268,.130,.360),.024,.009),.02),63.);
  U(r,rc(a,vec3(.248,.070,.362),vec3(.292,.098,.330),.009,.003),63.);
  // cabelo crespo: base, franja e coque de bolinhas
  float h=smax(ell(q-vec3(0,.165,-.07),vec3(.440,.440,.440)),-ell(q-vec3(0,-.16,.30),vec3(.355,.52,.44)),.05);
  h=smax(h,-(q.y+.13-.2*(q.z+.1)),.06);
  float cq=1e3;
  for(int i=0;i<13;i++) {
    float f=float(i);
    float z=1.-2.*(f+.5)/13.;
    float an=f*2.39996;
    vec3 c=vec3(sqrt(1.-z*z)*cos(an),z,sqrt(1.-z*z)*sin(an));
    cq=smin(cq,length(q-vec3(0,.690,-.20)-c*vec3(.235,.185,.225))-.128,.05);
  }
  float fr=1e3; for(int i=0;i<8;i++){ float t=float(i)/7.*2.-1.; fr=smin(fr,length(q-vec3(t*.30,.445-.07*t*t,.205-.17*t*t))-.082,.045); }
  h=smin(min(h,fr),cq,.05); if(h<.07) h+=.016*(vn(q*24.)-.5)+.009*(vn(q*48.)-.5); U(r,h*.85,63.);
  // faixa e no
  float fa=length(vec2(max(abs(ell(q-vec3(0,.165,-.045),vec3(.452,.452,.460)))-.016,0.),max(abs(q.y-.300+.10*q.z)-.060,0.)))-.014;
  if(fa<.04) fa+=.004*sin(q.y*90.+q.x*8.);
  U(r,fa*.8,64.);
  U(r,length(q-vec3(-.34,.315,-.330))-.058,64.);
  // correndo, as pontas da faixa voam, com uma dobra no meio
  if(uVento.x>.01) {
    for(int i=0;i<2;i++) {
      float f=uVento.y+float(i)*1.5; vec3 k=vec3(-.35,.30,-.35), m=k+vec3(-.05,.05+.10*sin(f)-.07*float(i),-.34), e=m+vec3(.02,.07+.20*sin(f-1.1)-.09*float(i),-.36);
      U(r,smin(rc(q,k,m,.034,.055),rc(q,m,e,.055,.075),.03)*.85,64.);
    }
  }
  else {
    U(r,rc(q,vec3(-.35,.30,-.35),vec3(-.60,.21,-.50),.034,.072)*.9,64.);
    U(r,rc(q,vec3(-.35,.30,-.35),vec3(-.52,.08,-.56),.034,.066)*.9,64.);
  }
  { vec3 k=a-vec3(.418,-.205,.0); U(r,length(vec2(length(k.yz)-.062,k.x))-.012,11.); } return r; }
vec2 cabMoto(vec3 q){ vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(q.x),q.yz); float f=uFala;
  float d=smin(ell(q-vec3(0,.10,-.02),vec3(.385,.42,.40)),ell(q-vec3(0,-.20,.07),vec3(.300,.285,.31)),.20);
  d=smin(d,length(a-vec3(.215,-.09,.235))-.110,.12);
  d=smax(d,-(length(a-vec3(.158,.035,.445))-.108),.085);
  float no=rc(q,vec3(0,.06,.365),vec3(0,-.080,.470),.038,.070); no=smin(no,length(a-vec3(.066,-.098,.420))-.042,.035); d=smin(d,no,.05);
  d=smin(d,ell(a-vec3(.395,-.03,-.03),vec3(.045,.105,.072)),.03);
  float mo=ell(q-vec3(0,-.272-.013*f,.40),vec3(.095+.045*f,.012+.103*f,.16+.04*f)); d=smax(d,-mo,.014); U(r,d,40.);
  if(f>.3){ U(r,rbox(q-vec3(0,-.215,.375),vec3(.115,.028,.05),.02),4.); U(r,ell(q-vec3(0,-.375,.330),vec3(.085,.045,.10)),5.); }
  U(r,rc(a,vec3(0,-.300-.085*f,.398-.02*f),vec3(.070+.02*f,-.288-.060*f,.372),.019,.010),5.);
  vec3 ec=vec3(.158,.035,.300); U(r,length(a-ec)-.108,3.);
  U(r,smax(length(a-ec)-.121,-(dot(a-ec,normalize(vec3(-.34,1.,.30)))-.040),.012),40.);
  U(r,smax(length(a-ec)-.118,-(dot(a-ec,normalize(vec3(.05,-1.,.28)))-.066),.012),40.);
  U(r,smin(rc(a,vec3(.050,.128,.430),vec3(.165,.185,.415),.036,.038),rc(a,vec3(.165,.185,.415),vec3(.275,.190,.335),.038,.015),.02),41.);
  float be=ell(q-vec3(0,-.255,.085),vec3(.352,.335,.350)); be=smax(be,q.y+.085-.55*max(a.x-.20,0.)-.10*q.z,.05);
  be=smax(be,-ell(q-vec3(0,-.275,.42),vec3(.118+.047*f,.044+.091*f,.22)),.03);
  be=smin(be,rc(a,vec3(.025,-.160,.462),vec3(.165,-.235,.392),.040,.030),.03);
  if(be<.05) be+=.010*(vn(q*26.)-.5)+.006*(vn(q*52.)-.5);
  U(r,be*.9,41.);
  float ca=smin(ell(q-vec3(0,.345,-.05),vec3(.485,.225,.505)),ell(q-vec3(0,.245,-.03),vec3(.425,.115,.445)),.05);
  if(ca<.05) ca+=.004*abs(sin(atan(q.x,q.z+.05)*4.)); U(r,ca*.9,42.);
  vec3 v=q-vec3(0,.225,.430); v.yz=rot(.34)*v.yz; v.y+=.9*v.x*v.x; U(r,ell(v,vec3(.335,.032,.225))*.8,42.);
  U(r,ell(q-vec3(0,.572,-.05),vec3(.045,.025,.045)),42.);
  return r; }
// t: x lado do corpo, y ao longo do tronco, z frente do peito
vec2 pessoa(vec3 p) {
  vec2 r=vec2(1e3,0.);
  vec3 q0=J[0],pe=J[1],cb=J[2];
  vec3 ax=normalize(pe-q0);
  vec3 lz=normalize(vec3(uGiro.x,0.,uGiro.y));
  vec3 fr=normalize(cross(ax,lz)); lz=cross(fr,ax);
  vec3 v=p-q0;
  vec3 t=vec3(dot(v,lz),dot(v,ax),dot(v,fr));
  float cor=uQuem==0?40.:uQuem==1?50.:uQuem==3?101.:60.;
  // tronco
  float d;
  if(uQuem==0) {
    d=smin(ell(t-vec3(0,1.18,.0),vec3(.64,.46,.40)),ell(t-vec3(0,.42,.04),vec3(.60,.62,.42)),.25);
    d=smin(d,rbox(t-vec3(0,.10,.0),vec3(.55,.16,.36),.14),.12);
    float ba=rbox(t-vec3(0,-.02,.0),vec3(.56,.085,.38),.07);
    if(ba<.04) ba+=.010*sin(atan(t.x,t.z)*42.);
    d+=.012*sin(t.y*9.+t.x*5.+2.*vn(t*3.))*smoothstep(.9,.2,t.y); U(r,d*.9,70.); U(r,ba*.9,71.);
    float go=length(vec2(length(t.xz-vec2(0,.02))-.245,(t.y-1.60)*.8))-.085; U(r,go,71.);
    U(r,max(abs(t.x-.02)-.014,max(abs(t.y-.72)-.80,abs(d)-.012)),72.);
  }
  if(uQuem==1) {
    d=smin(ell(t-vec3(0,1.22,.0),vec3(.49,.42,.31)),ell(t-vec3(0,.50,.0),vec3(.43,.70,.31)),.25);
    d=smin(d,rc(t,vec3(0,.6,0),vec3(0,-.14,0),.39,.47)-.0,.12); d=smax(d,-(t.y+.24),.03);
    d+=.010*sin(t.y*8.+t.x*7.+2.*vn(t*3.));
    float vg=max(abs(t.x)*1.3+(t.y-1.28)*.9-.30,0.); U(r,d*.9,73.);
    U(r,rbox(t-vec3(.20,.92,.285),vec3(.11,.12,.02),.015),73.);
  }
  if(uQuem==2) {
    d=smin(ell(t-vec3(0,1.20,.0),vec3(.45,.42,.31)),ell(t-vec3(0,.46,.02),vec3(.41,.60,.32)),.22); U(r,d,74.);
    float ma=ell(t-vec3(0,.40,.03),vec3(.440,.66,.350)); ma=smax(ma,t.y-.62,.03);
    float pe2=smax(d-.026,max(abs(t.x)-.235,max(t.y-1.13,-t.z)),.03); ma=smin(ma,pe2,.05);
    ma+=.006*sin(t.y*11.+t.x*6.); U(r,ma*.9,75.);
    vec3 a=vec3(abs(t.x),t.yz);
    U(r,smin(rc(a,vec3(.205,1.10,.335),vec3(.265,1.47,.235),.052,.050),rc(a,vec3(.265,1.47,.235),vec3(.27,1.52,-.10),.050,.050),.04),75.);
    U(r,length(a-vec3(.205,1.085,.372))-.040,11.); U(r,rbox(t-vec3(0,.86,.362),vec3(.13,.11,.02),.015),75.);
    U(r,rc(t,vec3(.05,.95,.385),vec3(.05,1.06,.385),.024,.020),64.);
    float ci=length(vec2(max(abs(ell(t-vec3(0,.20,.02),vec3(.455,.62,.385)))-.018,0.),max(abs(t.y-.17)-.062,0.)))-.012;
    U(r,ci*.85,76.); U(r,rbox(t-vec3(0.04,.17,.405),vec3(.085,.085,.02),.02),11.);
    U(r,rbox(t-vec3(.36,.02,.18),vec3(.075,.16,.075),.03),76.);
  }
#ifdef TEM_AMIGO
  if(uQuem==3) {
    d=smin(ell(t-vec3(0,1.21,.0),vec3(.48,.42,.31)),ell(t-vec3(0,.50,.0),vec3(.42,.68,.31)),.25);
    d=smin(d,rbox(t-vec3(0,.02,.0),vec3(.42,.13,.29),.12),.10); d+=.010*sin(t.y*8.+t.x*7.+2.*vn(t*3.)); U(r,d*.9,91.);
    vec3 a=vec3(abs(t.x),t.yz); U(r,rc(a,vec3(.05,1.50,.27),vec3(.21,1.60,.10),.050,.060),91.);
  }
#endif
  // pescoco e cabeca
  U(r,rc(p,pe+ax*.02,cb-vec3(0,.34,0),uQuem==0?.21:.155,uQuem==0?.20:.15),cor);
  {
    vec3 h=naCabeca(p);
    float b=length(h-vec3(0,.1,0))-.95;
    if(b>.25) U(r,b*1.1,cor);
#ifdef TEM_AMIGO
    else if(uQuem==3) { vec2 k=cabAmigo(h); U(r,k.x,k.y+100.); }
#endif
    else { vec2 k=uQuem==0?cabMoto(h):uQuem==1?cabCir(h):cabEle(h); U(r,k.x*1.0,k.y); }
  }
  // bracos e pernas
  vec3 RB=uQuem==0?vec3(.215,.185,.150):uQuem==1||uQuem==3?vec3(.175,.148,.120):vec3(.165,.140,.112);
  vec3 RP=uQuem==0?vec3(.29,.225,.185):uQuem==3?vec3(.215,.185,.165):uQuem==1?vec3(.185,.170,.150):vec3(.25,.205,.185);
  for(int s=0;s<2;s++){ vec3 a=J[3+s*3],b=J[4+s*3],c=J[5+s*3]; vec3 m=mix(a,b,.62);
    if(uQuem==2) {
      U(r,seg(p,a,b,c,RB*.92,.05),60.); U(r,rc(p,a,m,RB.x+.012,RB.x+.004)+dobra(p,m,1.),74.);
      if(s==1) { vec3 g=mix(c,b,.52); U(r,rc(p,g,c,RB.z+.062,RB.z+.022),64.); U(r,maoP(p,b,c,1.05),64.); }
      else { U(r,maoP(p,b,c,1.),60.); U(r,rc(p,mix(c,b,.10),mix(c,b,.17),RB.z+.012,RB.z+.012),76.); }
    }
    else {
      float e=smin(seg(p,a,b,c,RB,.07),d,.13)+dobra(p,b,1.)+dobra(p,mix(b,c,.55),1.1)*.8;
      U(r,e*.9,uQuem==0?70.:uQuem==3?91.:73.);
      vec3 g=mix(c,b,uQuem==0?.10:.26);
      U(r,rc(p,g,c,RB.z+(uQuem==0?.022:.016),RB.z+(uQuem==0?.012:.004)),uQuem==0?71.:uQuem==3?91.:77.);
      U(r,maoP(p,b,c,uQuem==0?1.22:1.05),uQuem==0?78.:uQuem==3?101.:77.);
    }
    vec3 j0=J[9+s*3],j1=J[10+s*3],j2=J[11+s*3];
    float l=seg(p,j0,j1,j2+vec3(0,.12,0),RP,.08)+dobra(p,j1,1.)+dobra(p,j2+vec3(0,.3,0),1.2);
    U(r,l*.9,uQuem==0?80.:uQuem==1?81.:uQuem==3?92.:75.);
    if(uQuem==2) U(r,rc(p,j2+vec3(0,.33,0),j2+vec3(0,.14,0),RP.z+.030,RP.z+.030),82.);
    // sapato: aponta para a frente do corpo
    vec3 f=normalize(vec3(fr.x,0.,fr.z)+vec3(.0001));
    vec3 k=p-j2;
    vec3 u=vec3(dot(k,f),k.y,dot(k,cross(f,vec3(0,1,0))));
    { float g=s==0?uPe.x:uPe.y; if(g!=0.) { u.y-=.10; u.xy=mat2(cos(g),-sin(g),sin(g),cos(g))*u.xy; u.y+=.10; } }
    float sa=smin(ell(u-vec3(.02,.05,0),vec3(.20,.15,.135)),ell(u-vec3(.22,.0,0),vec3(.24,.115,.145)),.12);
    sa=smax(sa,-(u.y+.055),.02); U(r,sa,uQuem==0?83.:uQuem==1?84.:85.);
    U(r,smax(rbox(u-vec3(.13,-.045,0),vec3(.34,.035,.155),.035),-1.,.01),uQuem==0?86.:uQuem==1?84.:87.);
  }
  if(uPeca==1||uPeca==2) {
    // espingarda de dois canos: coronha de madeira, a dobradica, e os canos, que caem quando ela abre
    vec3 B=uArma[0],H=uArma[1],M=uArma[2],D=normalize(M-H),S=normalize(cross(D,vec3(.0001,1.,0.))),C=normalize(B-H);
    vec3 g=H+C*.26;
    U(r,smin(rc(p,g,H,.082,.090),rc(p,g-vec3(0,.02,0),B,.070,.135),.05),89.);
    U(r,rc(p,B,B-C*.02+vec3(0,-.08,0),.138,.128)*.95,87.);
    U(r,rc(p,H+C*.12,H+D*.14,.098,.094),88.);
    U(r,rc(p,H+C*.14-vec3(0,.11,0),H+C*.02-vec3(0,.13,0),.036,.036),88.);
    U(r,min(rc(p,H+D*.08+S*.064,M+S*.064,.070,.066),rc(p,H+D*.08-S*.064,M-S*.064,.070,.066)),88.);
    U(r,rc(p,H+D*.24-vec3(0,.08,0),H+D*.78-vec3(0,.07,0),.082,.066),89.);
  }
  if(uPeca==3) {
    // extintor: pendurado pela alca, com a mangueira ate a outra mao
    vec3 A=uArma[0],N=uArma[1],T=uArma[2]; vec3 q=p-A;
    U(r,rc(q,vec3(.02,-.36,0),vec3(.05,-.98,0),.205,.205),90.); U(r,rc(q,vec3(.01,-.10,0),vec3(.015,-.20,0),.075,.075),88.);
    U(r,min(rc(q,vec3(-.16,.02,0),vec3(.17,-.02,0),.034,.034),rc(q,vec3(-.10,-.10,0),vec3(.16,-.07,0),.030,.030)),87.);
    vec3 m0=A+vec3(.18,-.10,.05), m3=N-normalize(T-N)*.10, m1=m0+vec3(.42,-.28,.10), m2=m3+vec3(-.40,-.34,.10), a=m0;
    for(int i=1;i<=6;i++) { float t=float(i)/6., u=1.-t; vec3 b=u*u*u*m0+3.*u*u*t*m1+3.*u*t*t*m2+t*t*t*m3; U(r,rc(p,a,b,.040,.040),87.); a=b; }
    U(r,rc(p,m3,T,.045,.095),87.);
  }
  if(uPeca==4) {
    // a mala do dinheiro, fechada, pendurada na mao
    vec3 q=p-uArma[0]-vec3(.02,-.50,.0); float b=rbox(q,vec3(.60,.36,.17),.07);
    U(r,smax(b,.012-abs(q.y-.06),.01),93.); U(r,min(rc(q,vec3(-.17,.36,0),vec3(-.13,.47,0),.034,.034),min(rc(q,vec3(.17,.36,0),vec3(.13,.47,0),.034,.034),rc(q,vec3(-.13,.47,0),vec3(.13,.47,0),.036,.036))),87.);
    U(r,rbox(vec3(abs(q.x)-.33,q.y-.05,q.z-.17),vec3(.055,.085,.02),.012),11.);
  }
  return r; }

// cor de cada parte. h: o ponto no sistema da cabeca
bool matGente(int i,vec3 p,inout Mat m){ vec3 h=naCabeca(p), a=vec3(abs(h.x),h.yz); float pint=fbm(p*3.1), fino=fbm(p*11.);
  if(i==3) {
    vec3 v=normalize(h-vec3(sign(h.x)*.158,.035,.300)), g=normalize(vec3(uOlhar,1.));
    float k=acos(clamp(dot(v,g),-1.,1.));
    vec3 ir=uQuem==1?mix(vec3(.10,.17,.24),vec3(.20,.30,.38),smoothstep(.17,.36,k)):mix(vec3(.16,.07,.025),vec3(.09,.035,.014),smoothstep(.17,.36,k));
    m.a=mix(ir,vec3(.86,.82,.80),smoothstep(.375,.410,k)); m.a=mix(vec3(.012),m.a,smoothstep(.165,.195,k)); m.ro=.06; m.f0=.05; }
  else if(i==4){ m.a=vec3(.90,.86,.76)*mix(.42,1.,smoothstep(.0,.005,abs(fract(h.x/.047+.5)-.5)*.047)); m.ro=.18; m.f0=.05; }
  else if(i==5||i==52){ m.a=vec3(.55,.24,.19); m.ro=.45; m.sss=1.; }
  else if(i==11){ m.a=vec3(.95,.66,.25); m.me=1.; m.ro=.24; }
  else if(i==40||i==50||i==60) {
    m.a=(i==40?vec3(.285,.140,.080):i==50?vec3(.76,.465,.300):vec3(.480,.225,.125))*(.9+.2*pint); m.ro=.50;
    m.sss=i==40?.6:1.;
    if(dot(h,h)<.6) {
      vec3 b=i==40?vec3(.30,.10,.055):i==50?vec3(.78,.33,.23):vec3(.52,.17,.09);
      m.a=mix(m.a,b,.42*exp(-22.*dot(a-vec3(.215,-.10,.32),a-vec3(.215,-.10,.32)))+.40*exp(-80.*dot(h-vec3(0,-.08,.47),h-vec3(0,-.08,.47))));
      if(i==60) for(int k=0;k<5;k++) {
        vec2 s=vec2(.135+.034*float(k%3),-.075-.034*float(k/3)-.012*float(k%2));
        m.a=mix(m.a,vec3(.24,.085,.040),.75*smoothstep(.011,.006,length(a.xy-s))*step(.2,h.z));
      }
      if(uFala>.05) m.a=mix(m.a,vec3(.085,.014,.018),smoothstep(.012,.002,ell(h-vec3(0,-.285,.36),vec3(.10,.085*uFala,.16)))); } }
  else if(i==41) { m.a=vec3(.030,.022,.024)*(.7+.6*vn(p*40.)); m.ro=.6; }
  else if(i==42) { m.a=vec3(.56,.44,.27)*(.85+.3*fino); m.ro=.9; }
  else if(i==51) { m.a=vec3(.50,.24,.22); m.ro=.6; m.sss=.6; }
  else if(i==53) { m.a=vec3(.20,.21,.26)*(.8+.4*vn(p*40.)); m.ro=.5; }
  else if(i==54) { m.a=vec3(.135,.360,.440)*(.86+.28*pint); m.ro=.9; }
  else if(i==55) { m.a=vec3(.58,.72,.77)*(.9+.2*pint); m.ro=.9; }
  else if(i==61) { m.a=vec3(.40,.13,.10); m.ro=.45; }
  else if(i==62) { m.a=vec3(.40,.13,.10); m.ro=.45; m.sss=.6; }
  else if(i==63) { m.a=vec3(.040,.018,.048)*(.7+.6*vn(p*40.)); m.ro=.6; }
  else if(i==64) { m.a=vec3(.80,.155,.055)*(.86+.28*pint); m.ro=.6; }
  else if(i==70) { m.a=vec3(.70,.385,.055)*(.86+.28*pint); m.ro=.85; }
  else if(i==71) { m.a=vec3(.135,.055,.024)*(.85+.3*fino); m.ro=.9; }
  else if(i==72) { m.a=vec3(.08,.035,.015); m.ro=.4; }
  else if(i==73) { m.a=vec3(.42,.60,.67)*(.88+.24*pint); m.ro=.9; }
  else if(i==74) { m.a=vec3(.050,.030,.075)*(.88+.24*pint); m.ro=.9; }
  else if(i==75) { m.a=vec3(.145,.215,.470)*(.84+.32*pint)*(.94+.12*fino); m.ro=.9; }
  else if(i==76) { m.a=vec3(.115,.050,.028)*(.85+.3*fino); m.ro=.6; }
  else if(i==77) { m.a=vec3(.60,.67,.75)*(.92+.16*pint); m.ro=.46; m.f0=.045; m.sss=.5; }
  else if(i==78) { m.a=vec3(.105,.050,.030)*(.85+.3*fino); m.ro=.5; m.f0=.045; }
  else if(i==80) { m.a=vec3(.058,.076,.145)*(.86+.28*pint); m.ro=.9; }
  else if(i==81) { m.a=vec3(.135,.115,.200)*(.86+.28*pint); m.ro=.9; }
  else if(i==82) { m.a=vec3(.075,.115,.29); m.ro=.9; }
  else if(i==83) { m.a=vec3(.74,.68,.58); m.ro=.7; }
  else if(i==84) { m.a=vec3(.62,.58,.55); m.ro=.7; }
  else if(i==85) { m.a=vec3(.17,.070,.036)*(.85+.3*fino); m.ro=.55; m.f0=.045; }
  else if(i==86) { m.a=vec3(.50,.035,.02); m.ro=.6; }
  else if(i==87) { m.a=vec3(.030,.020,.025); m.ro=.7; }
  else if(i==88) { m.a=vec3(.30,.32,.38); m.me=1.; m.ro=.34; }
  else if(i==89) { m.a=vec3(.34,.130,.050)*(.80+.4*vn(p*vec3(3.,22.,22.))); m.ro=.42; m.f0=.05; }
  else if(i==91) {
    m.a=vec3(.300,.345,.130)*(.84+.32*pint); m.ro=.95;
#ifdef TEM_AMIGO
    if(uMancha>0.) {
      vec3 ax=normalize(J[1]-J[0]), v=p-J[0]-ax*.78; v-=ax*dot(v,ax)*.25;
      float s=smoothstep(1.,.72,length(v-vec3(.10,0,.30))/uMancha+.35*(vn(p*7.)-.5)); m.a=mix(m.a,vec3(.33,.018,.026),s); m.ro=mix(m.ro,.45,s);
    }
#endif
  }
  else if(i==92) { m.a=vec3(.125,.080,.075)*(.84+.3*pint); m.ro=.9; }
  else if(i==93) { m.a=vec3(.215,.085,.042)*(.78+.42*fino); m.ro=.5; m.f0=.045; }
  else if(i==90) { m.a=vec3(.62,.045,.030)*(.88+.24*pint); if(abs(dot(p-uArma[0],vec3(0,1,0))+.66)<.10) m.a=vec3(.80,.72,.62); m.ro=.26; m.f0=.05; }
  else return false; return true; }
