// As maos dos tres, vistas de perto. Eixos da mao: x ao longo dos dedos, y para fora do dorso, z para o polegar.
// nua: sem o punho da luva
float maoAponta(vec3 l,bool nua){ float d=palma(l); d=smin(d,nos(l),.05);
  float f=dedo(l,vec3(.23,.030,.150),vec3(.500,.062,.170),vec3(.735,.040,.180),vec3(.930,.004,.184),.075);
  f=smin(f,dedo(l,vec3(.25,.035,.048),vec3(.445,.030,.052),vec3(.430,-.140,.060),vec3(.255,-.165,.062),.074),.014);
  f=smin(f,dedo(l,vec3(.24,.025,-.060),vec3(.415,.010,-.070),vec3(.395,-.150,-.060),vec3(.235,-.170,-.050),.071),.014);
  f=smin(f,dedo(l,vec3(.20,.005,-.158),vec3(.345,-.015,-.182),vec3(.325,-.150,-.170),vec3(.190,-.165,-.150),.062),.014);
  d=smin(d,f,.030); d=smin(d,dedo(l,vec3(-.07,-.04,.19),vec3(.130,-.110,.320),vec3(.310,-.150,.270),vec3(.430,-.165,.170),.086),.05);
  d+=.0036*sin(l.x*118.+l.z*14.)*(exp(-pow((l.x-.50)/.040,2.))+.8*exp(-pow((l.x-.735)/.030,2.)))*smoothstep(-.02,.03,l.y);
  d+=.0065*sin((l.x*.7+l.z)*58.)*exp(-dot(l-vec3(.06,-.01,.23),l-vec3(.06,-.01,.23))*42.);
  d+=.0045*sin(l.x*84.+l.z*26.)*exp(-dot(l-vec3(-.10,.06,.02),l-vec3(-.10,.06,.02))*26.);
  return nua?smin(d,rc(l,vec3(-.16,.0,.01),vec3(-.60,-.005,-.01),.140,.128),.08):smin(d,punho(l),.05);
}
// ponta do dedo em T, mao vindo da direcao -D. S: lado do polegar
vec3 toMao(vec3 p,vec3 T,vec3 D,vec3 U0,float k,float e) {
  D=normalize(D);
  vec3 Sd=normalize(cross(D,U0));
  vec3 Up=cross(Sd,D);
  vec3 v=(p-T)/k;
  return vec3(dot(v,D)+.99,dot(v,Up)+.004,dot(v,Sd)*e+.184);
}
// a mao no aro: u.x ao longo dele, u.y para fora, u.z para quem olha
float maoAro(vec3 u) {
  float d=1e3;
  for(int i=0;i<4;i++) {
    float t=(float(i)-1.5)*.150;
    float k=1.-.10*abs(float(i)-1.2);
    vec3 a=vec3(t*.92,-.10,.20),b=vec3(t,.13*k,.185),c=vec3(t*1.02,.215*k,.015),e=vec3(t,.13,-.15);
    float f=min(rc(u,a,b,.088,.086),min(rc(u,b,c,.086,.078),rc(u,c,e,.078,.066)));
    f+=.004*sin(dot(u,vec3(0.,70.,55.)))*exp(-dot(u-b,u-b)*60.); d=smin(d,f,.020);
  }
  float pa=rbox(u-vec3(-.01,-.27,.155),vec3(.275,.215,.105),.095);
  pa=smin(pa,ell(u-vec3(-.02,-.45,.17),vec3(.23,.20,.13)),.12); d=smin(d,pa,.055);
  float no=1e3;
  for(int i=0;i<4;i++) { float t=(float(i)-1.5)*.145; no=min(no,length(u-vec3(t*.92,-.095,.245))-.062); }
  d=smin(d,no,.05);
  float po=smin(rc(u,vec3(.20,-.36,.17),vec3(.36,-.14,.15),.098,.088),rc(u,vec3(.36,-.14,.15),vec3(.33,.075,.13),.088,.072),.03);
  d=smin(d,po,.05); d+=.006*sin(u.x*40.+u.y*22.)*exp(-dot(u-vec3(.16,-.30,.25),u-vec3(.16,-.30,.25))*30.);
  return d;
}
// a mao fechada num cabo de raio R. u.x ao longo dele, para o lado do polegar; u.y para longe do braco; u.z do lado da palma
vec3 noCabo(vec3 p,vec3 A,vec3 X,vec3 Y,float e) {
  X=normalize(X); Y=normalize(Y-dot(Y,X)*X); vec3 Z=cross(X,Y)*-e,v=p-A; return vec3(dot(v,X),dot(v,Y),dot(v,Z));
}
float maoCabo(vec3 u,float R,bool apoia) {
  float d=1e3,C=R+.084,g=.275/C;
  for(int i=0;i<4;i++) {
    float t=(float(i)-1.5)*.150,k=g*(1.-.06*abs(float(i)-1.2));
    vec3 j=vec3(-.42)+vec3(.92,1.66,2.34)*k;
    vec3 a=vec3(t*.92,C*sin(-.42),C*cos(-.42)),b=vec3(t,C*sin(j.x),C*cos(j.x)),c=vec3(t*1.02,C*sin(j.y),C*cos(j.y)),e=vec3(t,C*sin(j.z),C*cos(j.z));
    float f=min(rc(u,a,b,.088,.086),min(rc(u,b,c,.086,.078),rc(u,c,e,.078,.068)));
    f+=.004*sin(dot(u,vec3(0.,70.,55.)))*exp(-dot(u-b,u-b)*60.); d=smin(d,f,.020);
    d=smin(d,length(u-a-vec3(0.,0.,.045))-.060,.05);
  }
  float pa=rbox(u-vec3(-.01,-.27,R+.020),vec3(.275,.215,.105),.095);
  pa=smin(pa,ell(u-vec3(-.02,-.45,R+.035),vec3(.23,.20,.13)),.12); d=smin(d,pa,.055);
  float po;
  // na telha, o polegar deita para a frente; no punho, passa por cima e desce do outro lado
  if(apoia) po=smin(rc(u,vec3(.10,-.36,R),vec3(.33,-R-.125,.06),.098,.088),rc(u,vec3(.33,-R-.125,.06),vec3(.58,-R-.070,-.03),.088,.066),.03);
  else po=smin(rc(u,vec3(.17,-.37,R-.05),vec3(.31,-.25,-R*.55),.105,.092),rc(u,vec3(.31,-.25,-R*.55),vec3(.25,.05,-R-.080),.092,.070),.04);
  d=smin(d,po,.05); return d;
}
// a mao h com o antebraco dela, do pulso A ate sumir da tela em E. Manga com punho, ou nu: a pulseira na esquerda, a luva na direita
vec2 comBraco(int quem,float h,vec3 p,vec3 A,vec3 E,bool esq) {
  float n=esq?120.:130.,L=length(E-A); vec3 d=(E-A)/L; float t=dot(p-A,d),R=length(p-A-d*t); vec2 r;
  if(quem==2) {
    float f=rc(p,A,A+d*.55*L,.138,.225); f=smin(f,rc(p,A+d*.55*L,E,.225,.21),.10)*.9;
    r=vec2(smin(h,f,.10),esq||t<.20?n:123.);
    if(esq) U(r,length(vec2(R-.166,t-.18))-.034,122.); else U(r,length(vec2(R-.176-.05*(t-.12),max(abs(t-.15)-.05,0.)))-.016,130.);
    return r;
  }
  r=vec2(smin(h,rc(p,A-d*.06,A+d*.12,.142,.165)*.9,.09),n);
  float f=rc(p,A+d*.10,E,.205,.33); f+=.016*sin(t*13.+2.*vn(p*5.))*smoothstep(.14,.32,t)+.010*sin(p.x*17.+t*9.);
  float c=rc(p,A,A+d*.17,.218,.232); c=smax(c,-(t+.02),.04);
  U(r,min(smax(f,-(t-.05),.04),c)*.9,n+1.); return r;
}
// cor da mao de cada um. quem: 0 motorista, 1 cirurgiao, 2 atiradora. direita: a da atiradora tem a luva laranja.
// parte: 0 mao, 1 manga, 2 pulseira
void matMao(int quem,bool direita,int parte,float pint,inout Mat m){
  if(parte==2){ m.a=vec3(.115,.050,.028); m.ro=.55; }
  else if(quem==2){ m.a=direita?vec3(.80,.155,.055):vec3(.480,.225,.125); m.sss=direita?.2:1.; m.ro=.52; m.f0=.045; }
  else if(quem==0){ m.a=parte==0?vec3(.150,.066,.032):vec3(.70,.385,.055); m.ro=parte==0?.5:.85; }
  else { m.a=parte==0?vec3(.60,.67,.75):vec3(.42,.60,.67); m.ro=parte==0?.46:.9; m.sss=parte==0?.5:0.; m.f0=.045; }
  m.a*=.88+.24*pint; }
