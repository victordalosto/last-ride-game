// Os que passam fazendo barulho, vistos da porta de correr: a mesma camera, a mesma luz e o mesmo plano do bau de porta.glsl, onde 1 metro
// vale 1,98. A frente aponta para a esquerda, que e para onde a van anda. As formas sao as da rua, de passantes.glsl.
// O que acende com o som fica na luz 4, em branco: a cor e a batida o jogo poe na hora
#define OVO 1
#define AMOR 2
#define FUNK 4
#define PIVETE 8
vec3 noCarro(vec3 p,float meia){ vec3 d=(p-vec3(0.,-2.91,-1.6-meia*1.98))/1.98; return vec3(-d.z,d.y,d.x); }
vec2 map(vec3 p){ vec2 r=vec2(1e3,0.);
  if(TEM(OVO)) r=doOvo(noCarro(p,.90)); else if(TEM(AMOR)) r=doAmor(noCarro(p,.93),.80,1.02); else if(TEM(FUNK)) r=doFunk(noCarro(p,.93));
  else if(TEM(PIVETE)) r=doPivete(noCarro(p,.40));
  r.x*=1.98*.86; return r; }

vec4 LP(int i) {
  return i==0?vec4(-5.5,6.2,7.6,1.4): i==1?vec4(8.8,-1.5,1.9,.6): i==2?vec4(8.8,1.9,.9,.6): i==3?vec4(2.0,-.6,9.8,1.8): vec4(-1.,-2.6,.6,.8);
}
vec3 LC(int i) {
  return i==0?vec3(1.,.66,.46)*96.: i==1?vec3(1.,.12,.07)*30.: i==2?vec3(.10,.34,1.)*36.: i==3?vec3(.62,.50,.95)*88.: vec3(.5);
}
// as letras, de traco: a distancia ate cada pedaco. A altura vai de 0 a 1
float tr(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float ar(vec2 p,float r){ return abs(length(p)-r); }
float letraO(vec2 p){ p=abs(p-vec2(.36,.5)); return p.y<.14?abs(p.x-.36):ar(p-vec2(0,.14),.36); }
float letraS(vec2 p) {
  vec2 a=p-vec2(.29,.725),b=p-vec2(.29,.275); float c=a.x>0.&&a.y<.12?length(a-vec2(.2475,.12)):ar(a,.275), e=b.x<0.&&b.y>-.12?length(b-vec2(-.2475,-.12)):ar(b,.275);
  if(a.y<0.&&a.x>0.) c=1e3; if(b.y>0.&&b.x<0.) e=1e3; return min(min(c,e),tr(p,vec2(.27,.45),vec2(.31,.55))); }
float ovos(vec2 p){ return min(min(letraO(p),min(tr(p,vec2(.92,1.),vec2(1.24,0.)),tr(p,vec2(1.24,0.),vec2(1.56,1.)))),min(letraO(p-vec2(1.76,0.)),letraS(p-vec2(2.72,0.)))); }
float teAmo(vec2 p) {
  float d=min(tr(p,vec2(0,1),vec2(.66,1)),tr(p,vec2(.33,0),vec2(.33,1))); vec2 e=p-vec2(1.02,.27);
  d=min(d,min(e.x>0.&&e.y<0.&&e.y>-.16?1e3:ar(e,.27),tr(p,vec2(.75,.27),vec2(1.29,.27))));
  d=min(d,min(ar(p-vec2(2.02,.27),.27),tr(p,vec2(2.30,0),vec2(2.30,.54)))); d=min(d,min(tr(p,vec2(2.56,0),vec2(2.56,.54)),min(tr(p,vec2(2.86,0),vec2(2.86,.36)),tr(p,vec2(3.16,0),vec2(3.16,.36)))));
  for(int i=0;i<2;i++) { vec2 m=p-vec2(2.71+.30*float(i),.38); d=min(d,m.y<0.?1e3:ar(m,.15)); }
  return min(d,ar(p-vec2(3.68,.27),.27)); }
float janela(float y,float z,float y0,float y1,float z0,float z1){ return max(max(y0-y,y-y1),max(z0-z,z-z1)); }
Mat material(vec3 p,vec3 n,int i) {
  Mat m=Mat(vec3(.5),.5,.04,0.,vec3(0),0.); bool ovo=TEM(OVO),amor=TEM(AMOR),funk=TEM(FUNK); vec3 q=noCarro(p,ovo?.90:TEM(PIVETE)?.40:.93); float fino=fbm(p*6.),pint=fbm(p*1.7),y=q.y,z=q.z; bool lado=abs(n.z)>.45;
  if(i==1) {
    m.ro=.28; m.f0=.06; float v=1.;
    if(ovo) { // vermelha embaixo, creme em cima, o friso cromado e quatro janelas
      m.a=mix(vec3(.54,.050,.036),vec3(.82,.74,.60),smoothstep(1.165,1.175,y)); if(abs(y-1.17)<.022) { m.a=vec3(.62,.60,.62); m.me=1.; }
      if(lado) {
        float l=ovos(vec2((z+.86)/.50,(y-.66)/.42)); m.a=mix(m.a,vec3(.86,.78,.60),smoothstep(.150,.130,l)); m.a=mix(m.a,vec3(.40,.030,.022),smoothstep(.02,.0,abs(l-.165)));
        for(int k=0;k<5;k++) v=min(v,janela(y,z,1.32,1.66,-1.80+.74*float(k),-1.14+.74*float(k)));
        float porta=min(abs(z+1.14)+step(1.75,y),abs(z+.42)+step(1.75,y)); m.a*=1.-.6*smoothstep(.014,.006,porta)*step(.50,y);
      }
      if(y<.52) m.a*=.5;
    } else if(!TEM(PIVETE)) {
      m.a=amor?vec3(.62,.15,.25):vec3(.050,.032,.115); if(funk) { m.ro=.16; m.f0=.09; m.a+=vec3(.10,.03,.16)*step(.80,vn(p*46.))*.5; }
      if(lado) {
        float e=(y-.93)*.42; v=min(janela(y,z,.93,1.40,-.74+e,-.03),janela(y,z,.93,1.40,.06,1.02-e*1.3));
        float porta=min(abs(z+.80)+step(.93,y),min(abs(z-.02),abs(z-.92)+step(.93,y))); m.a*=1.-.65*smoothstep(.013,.005,porta)*step(.30,y)*step(y,1.42);
        if(amor) {
          float c=coracao(vec2(z+.42,y-.46)/.36)*.36; m.a=mix(m.a,vec3(.88,.82,.82),smoothstep(.006,-.006,c)); c=coracao(vec2(z+.64,y-.70)/.13)*.13; m.a=mix(m.a,vec3(.88,.82,.82),smoothstep(.005,-.005,c));
          float l=teAmo(vec2((z-.06)/.165,(y-.60)/.20)); m.a=mix(m.a,vec3(.88,.82,.82),smoothstep(.125,.090,l));
        }
        if(funk&&abs(y-.53)<.028&&z>-1.5&&z<1.5) { m.a=vec3(.05); m.em=vec3(.55); }
      }
      if(y<.475) m.a*=.45;
    } else { m.a=vec3(.64,.045,.035); m.ro=.22; }
    if(v<0.) {
      m.a=vec3(.030,.024,.055); m.ro=.20; m.f0=.10; if(v>-.022) { m.a=vec3(.020,.016,.026); m.ro=.7; }
      // no vidro de tras do paredao, as barras do som
      else if(funk&&z>.10) { float c=floor((z-.10)/.078),h=.95+.40*(.25+.75*h31(vec3(c,3.,7.))); if(fract((z-.10)/.078)<.72&&y<h&&fract(y*26.)<.74) m.em=vec3(.80); }
      else if(funk) m.em=vec3(.05);
    }
    m.a*=.90+.20*fino;
  }
  else if(i==2){ m.a=vec3(.050,.040,.062)*(.8+.4*fino); m.ro=.7; }
  else if(i==3){ m.a=vec3(.58,.60,.68); m.me=1.; m.ro=.26; }
  else if(i==4){ m.a=vec3(.045,.040,.060); m.ro=.5; }
  else if(i==5){ m.a=vec3(.60,.03,.02); m.em=vec3(1.,.08,.04)*1.6; m.ro=.2; }
  else if(i==6){ m.a=vec3(.80); m.em=vec3(1.,.86,.62)*3.4; m.ro=.2; }
  else if(i==7) m.a=vec3(.70);
  else if(i==30){ float e=z-.62,k=clamp(floor(e/.92+.5),-1.,1.),t=step(.55,h31(vec3(floor(q.x/.29+.5),floor((e-k*.92)/.29+.5)+3.*k,2.))); m.a=mix(vec3(.86,.78,.68),vec3(.74,.44,.27),t)*(.92+.16*fino); m.ro=.42; m.f0=.04; m.sss=.25; }
  else if(i==31){ m.a=vec3(.40,.34,.35)*(.78+.3*step(.5,fract(y*17.)))*(.8+.4*fino); m.ro=.9; }
  else if(i==32){ m.a=vec3(.52,.045,.032); m.ro=.4; }
  else if(i==33){ m.a=vec3(.66,.64,.66); m.ro=.34; m.f0=.10; }
  else if(i==34){ m.a=vec3(.14,.085,.065)*(.8+.4*fino); m.ro=.7; }
  else if(i==36){ m.a=vec3(.36,.17,.105)*(.92+.16*pint); m.ro=.55; m.sss=.3; }
  else if(i==37){ m.a=mix(vec3(.80,.62,.10),vec3(.09,.30,.14),step(1.14,y)*step(y,1.24))*(.88+.24*fino); m.ro=.85; }
  else if(i==38){ m.a=vec3(.060,.085,.27)*(.85+.3*fino); m.ro=.85; }
  else if(i==39){ m.a=vec3(.62,.05,.04)*(.88+.24*fino); m.ro=.7; }
  else if(i==40){ m.a=vec3(.55,.012,.06); m.em=vec3(1.05); m.ro=.25; m.f0=.06; }
  else if(i==41){ m.a=vec3(.055,.048,.066); m.ro=.7; }
  else if(i==42){ m.a=vec3(.1); m.em=vec3(4.2); }
  else if(i==43){ m.a=vec3(.1); m.em=mix(vec3(1.,.30,.05),vec3(.6,.6,1.),smoothstep(.72,.46,z))*5.; }
  else if(i==44){ m.a=q.x<-.2?vec3(.74,.03,.08):q.x<.25?vec3(.84,.66,.68):vec3(.80,.22,.36); m.ro=.16; m.f0=.07; m.sss=.4; }
  return m; }
#define LONGE 34.
#define ZERO_SEMPRE false
#define VAZIO 0.
#define FUNDO vec3(.060,.040,.085)
int grupo(int k){ return uAlvo; }
int luzDe(int id){ return id==1||id==40||id==42||id==43?4:3; }
bool brilhaEReflete(int id){ return id!=42&&id!=43; }
float realce(int id){ return .4; }
void camera(vec2 uv,out vec3 ro,out vec3 rd) {
  ro=vec3(0.,.9,11.);
  vec3 f=normalize(vec3(0.,-.05,0.)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  rd=normalize(f*3.07+r*uv.x+u*uv.y);
}
