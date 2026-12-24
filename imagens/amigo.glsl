// A cabeca do amigo ferido, igual na mesa e na van. q: o ponto no sistema da cabeca (y para o alto dela, z para a frente do rosto).
uniform int uCara;             // 0 medo, 1 dor, 2 fraco, 3 olhos fechados, 4 em paz, 5 aliviado
float mecha(vec3 q,vec3 a,vec3 b,vec3 c,float r){ return smin(rc(q,a,b,r,r*.82),rc(q,b,c,r*.82,.010),.03); }
// raios e altura
vec4 boca() {
  return uCara==0?vec4(.160,.066,.17,-.255):uCara==1?vec4(.135,.125,.20,-.285):uCara==2?vec4(.140,.030,.17,-.262):uCara==3?vec4(.135,.022,.17,-.262):vec4(.112,.006,.17,-.262);
}
float cantos(){ return uCara==5?-.85:.75; }   // para que lado a boca fechada se curva
vec2 cabAmigo(vec3 q){
  vec3 a=vec3(abs(q.x),q.yz);
  float d=smin(ell(q-vec3(0,.10,-.02),vec3(.385,.42,.40)),ell(q-vec3(0,-.215,.07),vec3(.258,.295,.30)),.20);
  d=smin(d,length(q-vec3(0,-.470,.215))-.062,.13); d=smin(d,length(a-vec3(.205,-.275,.06))-.075,.12);
  d=smin(d,length(a-vec3(.205,-.105,.235))-.105,.12);
  d=smax(d,-(length(a-vec3(.158,.035,.445))-.108),.085);
  float no=rc(q,vec3(0,.07,.375),vec3(0,-.080,.482),.030,.044);
  no=smin(no,length(a-vec3(.043,-.096,.432))-.030,.030);
  d=smin(d,no,.05);
  float ear=ell(a-vec3(.395,-.03,-.03),vec3(.045,.105,.072)); ear=smax(ear,-(length(a-vec3(.447,-.02,.015))-.055),.03);
  d=smin(d,ear,.03);
  vec3 qm=vec3(q.x,q.y+1.15*q.x*q.x,q.z);
  vec4 bo=boca(); float mo=ell(qm-vec3(0,bo.w,.38),bo.xyz);
  if(uCara<4) d=smax(d,-mo,.010);
  vec2 r=vec2(d,1.);
  float zs=.392-.95*q.x*q.x;
  vec2 lq=(qm.xy-vec2(0,bo.w))/(bo.xy+.002); float lr=(length(lq)-1.)*mix(bo.y+.002,bo.x-.010,smoothstep(.5,1.,abs(lq.x)));
  if(uCara>=4) {                        // fechada: dois labios, com uma linha entre eles
    float y=q.y+cantos()*q.x*q.x-bo.w,k=sqrt(max(0.,1.-q.x*q.x/.0150));
    U(r,(length(vec2(abs(y)-.012*k,q.z-zs+.016))-.0155*k-.001+max(0.,abs(q.x)-.122))*.7,5.);
  }
  else U(r,(length(vec2(lr,q.z-zs+.010))-(q.y<bo.w-.007?.0125:.0085))*.8,5.);
  if(uCara==0){ vec3 t=qm-vec3(0,-.255,.322); t.z+=1.0*t.x*t.x; U(r,rbox(t,vec3(.142,.052,.034),.024),4.); }
  if(uCara==1) {
    vec3 t=qm-vec3(0,bo.w+.086,.325); t.z+=1.1*t.x*t.x; U(r,rbox(t,vec3(.110,.030,.030),.020),4.);
    t=qm-vec3(0,bo.w-.092,.300); t.z+=1.2*t.x*t.x; U(r,rbox(t,vec3(.085,.022,.030),.018),4.);
    U(r,ell(qm-vec3(0,bo.w-.070,.27),vec3(.090,.045,.12)),39.);
  }
  vec3 ec=vec3(.158,.035,.300);
  U(r,length(a-ec)-.110,3.);
  float ul=smax(length(a-ec)-.123,-(dot(a-ec,normalize(vec3(.30,1.,.30)))-(uCara==0?.080:uCara==1?-.060:uCara==2?.018:uCara==5?.044:-.030)),.012);
  U(r,ul,1.);
  float ll=smax(length(a-ec)-.120,-(dot(a-ec,normalize(vec3(.05,-1.,.28)))-(uCara==0?.076:uCara==1?.028:uCara==2?.062:uCara==5?.058:.040)),.012);
  U(r,ll,1.);
  // cilios onde as palpebras se encontram
  if(uCara==1||uCara==3||uCara==4){ vec3 v=a-ec; float c=uCara==1?-.060:-.030; vec3 nu=normalize(vec3(.30,1.,.30));
    U(r,length(vec2(length(v)-.123,dot(v,nu)-c+.004))-.0075,6.);
    if(uCara==1) U(r,rc(a,vec3(.262,.030,.345),vec3(.318,.052,.290),.006,.003),6.);
  }
  vec3 s0=vec3(.052,.236,.412),s1=vec3(.160,.212,.416),s2=vec3(.278,.128,.350);   // sobrancelha: medo; na dor, franzida; fraco, solta
  if(uCara==1) { s0=vec3(.050,.172,.432); s1=vec3(.160,.182,.424); s2=vec3(.280,.140,.350); }
  if(uCara>=2) { s0=vec3(.056,.214,.418); s1=vec3(.160,.204,.418); s2=vec3(.278,.130,.350); }
  if(uCara>=4) { s0=vec3(.060,.196,.420); s1=vec3(.168,.216,.414); s2=vec3(.284,.150,.350); }
  if(uCara==5) { s0.y+=.022; s1.y+=.026; s2.y+=.020; }
  float b=smin(rc(a,s0,s1,.027,.029),rc(a,s1,s2,.029,.011),.02); U(r,b,6.);
  float h=ell(q-vec3(0,.175,-.08),vec3(.432,.440,.435));
  h=smax(h,-ell(q-vec3(0,-.16,.30),vec3(.352,.50,.44)),.05);
  h=smax(h,-(q.y+.10-.25*(q.z+.1)),.06);
  float m1=1e3;
  for(int i=0;i<11;i++){ float t=(float(i)/10.)*2.-1.; float j1=sin(float(i)*2.4+.6),j2=sin(float(i)*4.1+1.9); float t2=t*t;
    vec3 a0=vec3(t*.22+.03,.50-.10*t2,.02), a1=vec3(t*.36+.035+.02*j1,.440-.13*t2+.02*j2,.335-.13*t2), a2=vec3(t*.385-.050+.026*j1,.292-.17*t2+.034*j2,.440-.165*t2);
    m1=smin(m1,mecha(q,a0,a1,a2,.080+.008*j2),.016); }
  for(int i=0;i<6;i++){ float t=(float(i)/5.)*2.-1.; float j1=sin(float(i)*3.7+.3); float t2=t*t;
    m1=smin(m1,mecha(q,vec3(t*.20,.47,-.08),vec3(t*.29+.03,.590-.12*t2,.03+.04*j1),vec3(t*.43+.08,.615-.20*t2+.05*j1,.13+.05*j1),.084),.022);
  }
  h=smin(h,m1,.045);
  if(h<.05) h+=.0032*sin(q.x*74.+q.y*22.+q.z*31.+3.*vn(q*9.));
  U(r,h,2.);
  // suor
  float su=min(ell(q-vec3(.335,.085,.235),vec3(.017,.030,.013)),ell(q-vec3(-.318,-.055,.262),vec3(.015,.027,.012)));
  if(uCara<4) U(r,su,31.);
  return vec2(r.x*.92,r.y);
}
bool matAmigo(int i,vec3 p,vec3 q,float pint,inout Mat m){
  if(i==1){ m.a=vec3(.83,.535,.400); m.sss=1.; m.ro=.55;
    if(dot(q,q)<.672){ vec3 a=vec3(abs(q.x),q.yz); vec4 bo=boca(); float mi=ell(vec3(q.x,q.y+1.15*q.x*q.x,q.z)-vec3(0,bo.w,.38),bo.xyz);
      m.a=mix(m.a,vec3(.82,.30,.20),.38*exp(-22.*dot(a-vec3(.215,-.10,.32),a-vec3(.215,-.10,.32)))+.30*exp(-90.*dot(q-vec3(0,-.09,.50),q-vec3(0,-.09,.50)))+.5*smoothstep(.36,.41,a.x)*smoothstep(-.2,-.1,q.y));
      m.a=mix(m.a,vec3(.50,.28,.32),.30*exp(-70.*dot(a-vec3(.158,-.085,.385),a-vec3(.158,-.085,.385))));
      m.a=mix(m.a,vec3(.60,.40,.33),.38*smoothstep(-.18,-.36,q.y)); if(uCara<4) m.a=mix(m.a,vec3(.085,.014,.018),smoothstep(.010,.001,mi));
      float sa=smoothstep(.62,.70,vn(q*38.))*exp(-30.*pow(a.y+.06,2.))*smoothstep(.05,.12,a.x)*smoothstep(.36,.25,a.x);  }
    m.a*=.90+.20*pint; }
  else if(i==2||i==6) {
    float f=vn(vec3(atan(q.x,q.y+.12)*34.,q.z*3.,1.)); m.a=mix(vec3(.20,.046,.020),vec3(.47,.140,.050),f);
    if(i==6) m.a=vec3(.23,.060,.026);
    m.ro=.42; m.f0=.05;
  }
  else if(i==3) {
    float s=sign(q.x);
    vec3 c=vec3(s*.158,.035,.300);
    vec3 v=normalize(q-c);
    vec3 g=normalize(vec3(-.10,-.20,1.));
    float a=acos(clamp(dot(v,g),-1.,1.));
    m.a=vec3(.86,.82,.80); m.a=mix(m.a,vec3(.80,.50,.46),.35*smoothstep(.75,1.25,a));
    vec3 ir=mix(vec3(.30,.19,.07),vec3(.12,.17,.07),smoothstep(.17,.36,a));
    m.a=mix(ir,m.a,smoothstep(.355,.390,a)); m.a=mix(vec3(.05,.03,.02),m.a,smoothstep(.0,.05,abs(a-.37)+.01));
    m.a=mix(vec3(.012),m.a,smoothstep(.140,.168,a)); m.ro=.06; m.f0=.05;
  }
  else if(i==4) {
    m.a=vec3(.90,.86,.76);
    float vx=abs(fract(q.x/.047+.5)-.5)*.047;
    float hy=abs(q.y+1.15*q.x*q.x+.255); m.a*=mix(.38,1.,smoothstep(.0,.005,vx));
    if(uCara==0) m.a*=mix(.22,1.,smoothstep(.001,.008,hy));
    m.ro=.18; m.f0=.05;
  }
  else if(i==5){ m.a=vec3(.62,.285,.235); m.ro=.45; m.sss=1.; if(uCara>=4) m.a*=mix(.22,1.,smoothstep(.001,.008,abs(q.y+cantos()*q.x*q.x+.262))); }
  else if(i==31){ m.a=vec3(.62,.72,.80); m.ro=.05; m.f0=.09; }
  else return false; return true; }
