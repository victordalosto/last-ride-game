// A caixinha do rastreador: corpo (1), botoes (2) e trava (4), com o centro em q = 0. 1 unidade sao 100 pixels da tela 6.
uniform float uFundo, uCerto, uDentes;      // botao afundado, botao verde, dentes abertos
uniform float uAntena;                      // 1 esticada, na mao; 0 recolhida, para caber em qualquer esconderijo
vec2 caixa(vec3 q,int partes,int qual){ vec2 r=vec2(1e3,0.);
  if((partes&1)!=0) {
    float c=rbox(q,vec3(2.20,2.17,.55),.22); c=smax(c,-(rbox(q-vec3(0,0,.56),vec3(2.02,2.0,.05),.16)),.03);
    U(r,c,100.); U(r,rbox(q-vec3(.35,1.62,.52),vec3(1.30,.028,.03),.02),101.);
    for(int i=0;i<4;i++) {
      vec3 s=q-vec3((i&1)==0?-1.90:1.90,i<2?1.88:-1.88,.53);
      U(r,length(vec2(max(length(s.xy)-.085,0.),s.z))-.025,101.);
    }
    for(int i=0;i<4;i++) {
      vec3 b=q-vec3((i&1)==0?-.94:.94,i<2?.36:-1.24,.0);
      U(r,smax(rbox(b-vec3(0,0,.50),vec3(.80,.80,.10),.16),-rbox(b-vec3(0,0,.62),vec3(.765,.765,.10),.14),.02),102.);
    }
    U(r,length(q-vec3(-1.53,1.62,.50))-.20,107.); U(r,length(vec2(length(q.xy-vec2(-1.53,1.62))-.215,q.z-.55))-.035,101.);
    vec3 ponta=mix(vec3(1.855,2.74,-.1),vec3(2.02,3.55,-.1),uAntena);
    U(r,rc(q,vec3(1.72,2.1,-.1),ponta-vec3(.02,.10,0.),.05,.035),101.); U(r,length(q-ponta)-.14,108.); }
  if((partes&2)!=0) {
    for(int i=0;i<4;i++) if(qual<0||qual==i) {
      vec3 b=q-vec3((i&1)==0?-.94:.94,i<2?.36:-1.24,.0);
      U(r,rbox(b-vec3(0,0,.62-.10*uFundo),vec3(.735,.735,.17),.13),103.);
    }
  }
  if((partes&4)!=0) {
    vec3 g=q-vec3(-.20,2.60,-.02);
    float t=rbox(g,vec3(1.50,.50,.46),.16);
    for(int i=0;i<4;i++) t=smax(t,-rbox(g-vec3(-1.08+.72*float(i),-.10,.48),vec3(.26,.27,.22),.06),.03);
    U(r,t,104.);
    for(int i=0;i<4;i++) {
      vec3 d=g-vec3(-1.08+.72*float(i),-.10,.42);
      float ab=step(float(i)+.5,uDentes); d.xy-=vec2(.05,-.02)*ab; d.xy=rot(ab*-1.05)*d.xy;
      U(r,rbox(d-vec3(0,.10,.05),vec3(.105,.30,.09),.05),105.);
      U(r,length(d-vec3(0,-.02,.13))-.075,ab>.5?124.:109.);
    }
  }
  return r; }
bool matCaixa(int i,vec3 p,float fino,inout Mat m){
  if(i==100||i==102){ m.a=(i==100?vec3(.085,.105,.150):vec3(.040,.046,.070))*(.84+.32*fino); m.ro=.42; m.f0=.05; }
  else if(i==101||i==108||i==105){ m.a=i==105?vec3(.72,.75,.82):vec3(.55,.58,.66); m.me=1.; m.ro=.30; }
  else if(i==103){ m.a=mix(vec3(.80,.72,.60),vec3(.42,.74,.42),uCerto)*(.94+.12*fino); m.ro=.45; m.f0=.05; }
  else if(i==104){ m.a=vec3(.175,.205,.285)*(.84+.32*fino); m.ro=.40; m.f0=.06; }
  else if(i==107){ m.a=vec3(.70,.05,.035); m.em=vec3(1.,.13,.07)*1.6; m.ro=.2; }
  else if(i==109){ m.a=vec3(.75,.06,.04); m.ro=.25; m.f0=.06; }
  else if(i==124){ m.a=vec3(.12,.60,.24); m.ro=.25; m.f0=.06; }
  else return false; return true; }
