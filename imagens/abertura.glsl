// A abertura. uLugar 0: a porta do cofre, de frente, antes e depois da carga. uLugar 1: o corredor do banco, de lado, com a camera das
// pessoas, para elas correrem na frente. A porta e a carga sao pecas soltas: no jogo a explosao joga as duas em cima de quem ve.
#define LUGAR 1
#define PORTA 2
#define CARGA 4
#define MAO 8
#define MALA 16
uniform int uLugar, uMala;      // uMala: 0 fechada, 1 caida e aberta
float disco(vec3 q,float R,float h,float k){ vec2 d=vec2(length(q.xy)-R,abs(q.z)-h)+k; return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
float anel(vec3 q,float R,float l,float h,float k){ vec2 d=vec2(abs(length(q.xy)-R)-l,abs(q.z)-h)+k; return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
// repete em volta do eixo z: devolve o ponto no gomo mais perto
vec3 volta(vec3 q,float n,float f){ float g=6.2831853/n,a=atan(q.y,q.x)+f; a=mod(a+g*.5,g)-g*.5; return vec3(length(q.xy)*vec2(cos(a),sin(a)),q.z); }

// os macos empilhados numa prateleira que vai de -l a l
vec2 macos(vec3 q,float l,float s) {
  vec2 r=vec2(1e3,0.); float b=rbox(q-vec3(0,.30,0),vec3(l,.34,.30),.02); if(b>.4) { U(r,b,40.); return r; }
  for(int k=-1;k<=1;k++) {
    float c=clamp(floor(q.x/.36+.5)+float(k),-floor(l/.36),floor(l/.36)), h=1.+floor(3.9*h31(vec3(c,s,2.)));
    for(int i=0;i<4;i++) {
      float f=float(i); if(f>=h) break;
      vec3 v=q-vec3(c*.36+.02*sin(c*7.+f*3.),.075+.135*f,.02*sin(f*5.+c)); v.xz=rot(.08*sin(f*3.+c*5.))*v.xz;
      U(r,rbox(v,vec3(.155,.060,.20),.016),40.+step(abs(v.x),.045));
    }
  }
  return r;
}
vec2 cofre(vec3 p) { vec2 r=vec2(1e3,0.);
  float R=length(p.xy);
  // a parede de aco em volta, em chapas, e a boca
  vec2 g=vec2(mod(p.x+8.,3.2)-1.6,mod(p.y+9.,2.5)-1.25);
  float par=p.z+.030*(1.-smoothstep(.0,.055,min(1.6-abs(g.x),1.25-abs(g.y)))); par=max(par,-(p.z+.9)); par=max(par,2.02-R); U(r,par,20.);
  { vec3 b=vec3(abs(g)-vec2(1.44,1.10),p.z-.01); U(r,max(length(b*vec3(1.,1.,1.6))-.065,2.7-R),21.); }
  U(r,anel(p-vec3(0,0,.06),2.24,.24,.16,.06),22.); { vec3 v=volta(p,24.,0.); U(r,rc(v,vec3(2.26,0,.20),vec3(2.26,0,.30),.062,.050),21.); }
  U(r,anel(p-vec3(0,0,-.46),2.10,.09,.48,.02),23.);
  // as dobradicas ficam na parede
  for(int i=0;i<2;i++) { vec3 q=p-vec3(-2.62,i==0?.86:-.86,.26); U(r,rc(q,vec3(0,-.26,0),vec3(0,.26,0),.15,.15),22.); U(r,rbox(q-vec3(.22,0,-.08),vec3(.26,.17,.09),.04),22.); }
  U(r,p.y+2.62,24.);
  // la dentro: prateleiras cheias dos dois lados e no fundo, e a lampada
  if(p.z<-.85) U(r,-rbox(p-vec3(0,.10,-2.05),vec3(3.1,2.55,4.05),.05),25.);
  if(p.z<.10) {
    for(int i=0;i<4;i++) {
      float y=-1.72+1.02*float(i); vec3 q=p-vec3(0,y,-5.45);
      U(r,rbox(q,vec3(2.9,.035,.42),.012),26.); vec2 m=macos(q-vec3(0,.035,.05),2.5,float(i)); if(m.x<r.x) r=m;
      vec3 e=vec3(abs(p.x)-2.62,p.y-y,p.z+3.6); U(r,rbox(e,vec3(.42,.035,1.5),.012),26.);
      vec2 n=macos(vec3(e.z,e.y-.035,e.x),1.3,float(i)+9.*step(0.,p.x)); if(n.x<r.x) r=n;
    }
    U(r,length(p-vec3(0,2.30,-3.2))-.20,27.);
  }
  if(r.y>20.5&&r.y<23.5) r.y+=40.;        // o aro e da parede, e nao da porta que voa
  return r; }
vec2 porta(vec3 p) { vec2 r=vec2(1e3,0.); float R=length(p.xy);
  float d=disco(p-vec3(0,0,-.10),1.93,.34,.07);
  d=smax(d,-anel(p-vec3(0,0,.25),1.42,.045,.05,.01),.03); d=smax(d,-anel(p-vec3(0,0,.25),.92,.030,.05,.01),.03); U(r,d,22.);
  U(r,anel(p-vec3(0,0,.24),1.17,.19,.07,.03),23.);
  { vec3 v=volta(p,16.,.2); U(r,rc(v,vec3(1.67,0,.22),vec3(1.67,0,.34),.095,.080),21.); U(r,rbox(v-vec3(1.90,0,-.10),vec3(.14,.085,.085),.03),21.); }
  // o volante de cinco bracos e o disco do segredo
  U(r,disco(p-vec3(0,0,.38),.30,.16,.06),21.); U(r,length(vec2(R-.64,p.z-.62))-.052,21.);
  { vec3 v=volta(p,5.,.31); U(r,rc(v,vec3(.10,0,.52),vec3(.86,0,.64),.060,.046),21.); U(r,length(v-vec3(.90,0,.645))-.092,28.); }
  U(r,length(p-vec3(0,0,.56))-.15,21.);
  return r; }
vec2 carga(vec3 p) { vec2 r=vec2(1e3,0.); vec3 q=p-vec3(1.38,.10,.40); q.xy=rot(.10)*q.xy;
  // dois tijolos presos com fita, o relogio por cima e a luz
  float t=smin(rbox(q-vec3(0,.125,0),vec3(.33,.115,.13),.045),rbox(q+vec3(0,.125,0),vec3(.33,.115,.13),.045),.02)+.006*(vn(q*16.)-.5); U(r,t*.95,30.);
  U(r,rbox(vec3(abs(q.x)-.20,q.yz),vec3(.048,.262,.150),.03),31.);
  U(r,rbox(q-vec3(.0,.02,.17),vec3(.150,.150,.055),.022),32.); U(r,rbox(q-vec3(-.02,.065,.222),vec3(.100,.042,.010),.006),33.);
  U(r,length(q-vec3(.0,-.070,.228))-.036,34.);
  for(int i=0;i<2;i++) { float s=i==0?1.:-1.; vec3 a=q-vec3(s*.15,.02,.17);
    U(r,length(vec2(length(a.xy-vec2(s*.07,.10))-.12,a.z-.02+.05*s*a.y))-.014,i==0?35.:36.); }
  return r; }
// a mao direita da Atiradora, de luva, aberta em cima da carga: y para o dorso, que e o que se ve
vec3 naMao(vec3 p){ return toMao(p,vec3(.80,.56,.80),vec3(-.80,.60,-.10),vec3(.06,.10,1.),1.34,-1.); }
vec2 mao(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 l=naMao(p); float k=1.34;
  if(length(l-vec3(.2,0,0))>1.9&&l.x>-.4) return vec2((length(l-vec3(.2,0,0))-1.6)*k,37.);
  float d=palma(l); d=smin(d,nos(l),.05);
  float f=dedo(l,vec3(.23,.030,.150),vec3(.495,.050,.200),vec3(.725,.018,.228),vec3(.900,-.045,.240),.075);
  f=smin(f,dedo(l,vec3(.24,.035,.048),vec3(.530,.056,.062),vec3(.780,.022,.070),vec3(.970,-.045,.072),.077),.014);
  f=smin(f,dedo(l,vec3(.24,.025,-.060),vec3(.510,.044,-.082),vec3(.740,.010,-.098),vec3(.915,-.050,-.106),.073),.014);
  f=smin(f,dedo(l,vec3(.20,.005,-.158),vec3(.420,.020,-.214),vec3(.590,-.012,-.252),vec3(.725,-.058,-.272),.062),.014);
  d=smin(d,f,.030); d=smin(d,dedo(l,vec3(-.07,-.04,.19),vec3(.100,-.055,.350),vec3(.255,-.072,.470),vec3(.370,-.085,.545),.086),.05);
  d=smin(d,rc(l,vec3(-.16,.0,.01),vec3(-1.05,.05,.02),.150,.215),.09);
  d+=.007*sin(l.x*46.+2.*vn(l*5.))*smoothstep(-.18,-.36,l.x)*smoothstep(-1.05,-.85,l.x);
  d=min(d,length(vec2(length(l.yz-vec2(.05,.02))-.215,l.x+1.05))-.030); U(r,d*k*.9,37.);
  U(r,rc(l,vec3(-.90,.045,.02),vec3(-3.4,.22,.06),.172,.250)*k*.9,38.);
  return r; }
// a mala do dinheiro, a mesma que ele leva na mao: solta no ar, e aberta no chao
vec2 mala(vec3 p) {
  vec2 r=vec2(1e3,0.);
  if(uMala==0) {
    vec3 q=p-vec3(0,1.2,0); U(r,smax(rbox(q,vec3(.60,.36,.17),.07),.012-abs(q.y-.06),.01),46.);
    U(r,min(rc(q,vec3(-.17,.36,0),vec3(-.13,.47,0),.034,.034),min(rc(q,vec3(.17,.36,0),vec3(.13,.47,0),.034,.034),rc(q,vec3(-.13,.47,0),vec3(.13,.47,0),.036,.036))),47.);
    U(r,rbox(vec3(abs(q.x)-.33,q.y-.05,q.z-.17),vec3(.055,.085,.02),.012),48.);
  } else {
    vec3 q=p-vec3(0,.13,.10); q.xz=rot(-.16)*q.xz; float c=smax(rbox(q,vec3(.60,.12,.36),.05),-rbox(q-vec3(0,.10,0),vec3(.55,.16,.31),.03),.02); U(r,c,46.);
    vec3 t=q-vec3(0,.12,-.36); t.yz=rot(.36)*t.yz; float g=smax(rbox(t-vec3(0,.33,-.05),vec3(.60,.35,.075),.05),-rbox(t-vec3(0,.33,.06),vec3(.55,.30,.09),.03),.02); U(r,g,46.);
    vec2 m=macos(vec3(q.x*1.35,(q.y+.05)*1.35,(q.z-.10)*1.35),.56,3.); m.x/=1.35; if(m.x<r.x) r=m;
    m=macos(vec3(q.x*1.35+.2,(q.y+.05)*1.35,(q.z+.16)*1.35),.40,5.); m.x/=1.35; if(m.x<r.x) r=m;
    for(int i=0;i<5;i++) { float f=float(i); vec3 v=p-vec3(-.95+.47*f,.03,.62+.16*sin(f*2.6)); v.xz=rot(f*1.3)*v.xz; v.y-=.05*sin(v.x*7.+f); U(r,rbox(v,vec3(.17,.010,.085),.008)*.8,40.); }
  }
  return r; }
vec2 corredor(vec3 p) { vec2 r=vec2(1e3,0.);
  // parede em paineis, com rodape e friso, e a boca do cofre, ja sem a porta, na esquerda
  float x=mod(p.x+1.2,2.4)-1.2, boca=length(p.xy-vec2(-5.35,1.62))-1.50;
  float w=p.z+1.57; w=smax(w,-rbox(vec3(x,p.y-2.55,p.z+1.55),vec3(1.02,.95,.05),.04),.02); w=smax(w,-boca,.03); U(r,w,50.);
  U(r,smax(rbox(vec3(p.x,p.y-.62,p.z+1.50),vec3(40.,.62,.06),.03),-boca,.03),51.); U(r,smax(rbox(vec3(p.x,p.y-1.27,p.z+1.47),vec3(40.,.045,.09),.02),-boca,.03),52.);
  U(r,smax(rbox(vec3(p.x,p.y-.10,p.z+1.46),vec3(40.,.10,.09),.02),-boca,.03),53.);
  { vec3 q=p-vec3(-5.35,1.62,-1.44); U(r,anel(q,1.62,.17,.13,.05),22.); vec3 v=volta(q,20.,0.); U(r,rc(v,vec3(1.64,0,.10),vec3(1.64,0,.17),.045,.036),21.); }
  // pilares, a sirene do alarme e a faixa da saida
  { float k=p.x-clamp(floor((p.x+1.9)/4.8+.5),0.,1.)*4.8+1.9; U(r,rbox(vec3(k,p.y-2.,p.z+1.42),vec3(.20,3.6,.20),.05),54.); }
  U(r,max(length((p-vec3(.50,3.30,-1.42))*vec3(1.,.9,1.))-.20,-(p.z+1.50)),55.); U(r,rbox(p-vec3(.50,3.30,-1.52),vec3(.27,.27,.06),.04),53.);
  U(r,rbox(p-vec3(5.30,3.32,-1.40),vec3(.62,.22,.09),.03),56.);
  U(r,p.y,57.);
  // cacos da porta e da parede
  for(int i=0;i<9;i++) { float f=float(i); vec3 q=p-vec3(-4.9+.62*f+.3*sin(f*4.),.07,-.9+.7*sin(f*2.3)); q.xz=rot(f)*q.xz; q.xy=rot(.3*sin(f*7.))*q.xy; U(r,rbox(q,vec3(.16-.012*f,.05,.11),.03),50.); }
  // atras do buraco, a luz do cofre
  if(p.x<-3.) U(r,p.z+4.4,58.);
  // o teto, com a sanca
  U(r,rbox(p-vec3(0,5.35,.6),vec3(40.,.75,2.4),.04),53.); U(r,rbox(p-vec3(0,4.50,-1.42),vec3(40.,.12,.18),.03),54.);
  U(r,rbox(p-vec3(1.2,4.58,.4),vec3(1.1,.05,.22),.02),59.);
  return r; }
vec2 map(vec3 p){ vec2 r=vec2(1e3,0.);
  if(TEM(LUGAR)){ vec2 a=uLugar==0?cofre(p):corredor(p); if(a.x<r.x) r=a; }
  if(TEM(PORTA)){ vec2 a=porta(p); if(a.x<r.x) r=a; }
  if(TEM(CARGA)){ vec2 a=carga(p); if(a.x<r.x) r=a; }
  if(TEM(MAO)){ vec2 a=mao(p); if(a.x<r.x) r=a; }
  if(TEM(MALA)){ vec2 a=mala(p); if(a.x<r.x) r=a; }
  return r; }
// cofre: 0 a lanterna de quem chega, 1 a luzinha da carga, 2 a lampada de dentro, 3 a geral roxa, 4 a explosao
// corredor: 0 a lampada fraca do teto, 1 e 2 brancas, uma de cada lado (o vermelho do alarme), 3 a geral, 4 a luz e o fogo do cofre
vec4 LP(int i) {
  if(uLugar==0) return i==0?vec4(2.6,1.1,6.3,.22): i==1?vec4(1.39,.03,.92,.05): i==2?vec4(0.,2.05,-2.7,.25): i==3?vec4(-3.6,4.6,6.6,1.6): vec4(2.7,.9,1.7,.40);
  return i==0?vec4(1.2,4.3,1.6,.35): i==1?vec4(-3.6,3.0,1.0,.30): i==2?vec4(3.8,3.1,1.0,.30): i==3?vec4(1.2,5.0,7.,1.6): vec4(-5.2,1.7,-1.9,.45);
}
vec3 LC(int i) {
  if(uLugar==0) return i==0?vec3(1.,.84,.60)*150.: i==1?vec3(1.,.07,.04)*1.5: i==2?vec3(1.,.80,.50)*30.: i==3?vec3(.52,.42,.95)*46.: vec3(1.,.56,.22)*34.;
  return i==0?vec3(1.,.84,.62)*13.: i==1||i==2?vec3(1.)*15.: i==3?vec3(.60,.46,.95)*56.: vec3(1.,.60,.26)*26.;
}
Mat material(vec3 p,vec3 n,int i){ if(i>60&&i<64) i-=40; Mat m=Mat(vec3(.5),.7,.035,0.,vec3(0),0.); float pint=fbm(p*2.3), fino=fbm(p*9.);
  if(i==20){ m.a=vec3(.185,.180,.250)*(.74+.5*pint); m.ro=.50; m.f0=.06; }
  else if(i==21){ m.a=vec3(.62,.58,.56)*(.85+.3*fino); m.me=1.; m.ro=.34; }
  else if(i==22){ m.a=vec3(.40,.42,.50)*(.80+.4*pint)*(.94+.12*vn(vec3(length(uLugar==0?p.xy:p.xy-vec2(-5.35,1.62))*46.,1.,2.))); m.me=1.; m.ro=.40; }
  else if(i==23){ m.a=vec3(.20,.21,.28)*(.8+.4*pint); m.me=1.; m.ro=.46; }
  else if(i==24||i==57) {
    vec2 q=p.xz/1.15; float b=mod(floor(q.x)+floor(q.y),2.); m.a=mix(vec3(.17,.105,.135),vec3(.285,.20,.215),b)*(.8+.4*pint); m.ro=i==57?.44:.36; m.f0=.05;
  }
  else if(i==25){ m.a=vec3(.24,.19,.27)*(.8+.4*pint); m.ro=.7; }
  else if(i==26){ m.a=vec3(.30,.30,.38); m.ro=.45; m.f0=.05; }
  else if(i==27){ m.a=vec3(.9); m.em=vec3(1.,.82,.55)*3.; }
  else if(i==28){ m.a=vec3(.33,.035,.030); m.ro=.25; m.f0=.05; }
  else if(i==30){ m.a=vec3(.62,.47,.26)*(.84+.3*fino); m.ro=.75; }
  else if(i==31){ m.a=vec3(.035,.028,.045); m.ro=.4; }
  else if(i==32){ m.a=vec3(.075,.080,.105); m.ro=.4; m.f0=.05; }
  else if(i==33){ m.a=vec3(.02); m.em=vec3(1.,.10,.05)*1.1; }
  else if(i==34){ m.a=vec3(.30,.02,.02); m.em=vec3(1.,.10,.06)*5.; }
  else if(i==35){ m.a=vec3(.55,.05,.04); m.ro=.5; }
  else if(i==36){ m.a=vec3(.06,.16,.42); m.ro=.5; }
  else if(i==37){ matMao(2,true,0,pint,m); m.a*=.80; }
  else if(i==38) matMao(2,false,0,pint,m);
  else if(i==46){ m.a=vec3(.215,.085,.042)*(.78+.42*fino); m.ro=.5; m.f0=.045; }
  else if(i==47){ m.a=vec3(.030,.020,.025); m.ro=.7; }
  else if(i==48){ m.a=vec3(.95,.66,.25); m.me=1.; m.ro=.24; }
  else if(i==40){ m.a=vec3(.24,.44,.22)*(.82+.36*fino); m.ro=.85; }
  else if(i==41){ m.a=vec3(.80,.74,.62); m.ro=.85; }
  else if(i==50){ m.a=vec3(.205,.225,.300)*(.80+.4*pint); if(p.z<-1.62&&p.x<-3.) m.a=vec3(.30,.20,.16)*(.7+.6*fino); m.ro=.8; }
  else if(i==51){ m.a=vec3(.215,.085,.045)*(.72+.55*vn(p*vec3(14.,1.6,3.))); m.ro=.45; m.f0=.05; }
  else if(i==52){ m.a=vec3(.86,.60,.24); m.me=1.; m.ro=.30; }
  else if(i==53){ m.a=vec3(.060,.045,.075); m.ro=.5; }
  else if(i==54){ m.a=vec3(.40,.345,.365)*(.84+.3*pint); m.ro=.6; }
  else if(i==55){ m.a=vec3(.70,.02,.015); m.em=vec3(1.,.07,.04)*2.2; }
  else if(i==56){ m.a=vec3(.02,.16,.08); m.ro=.4; }
  else if(i==59){ m.a=vec3(.5); m.em=vec3(1.,.86,.66)*.8; }
  else if(i==58){ m.a=vec3(.62,.44,.28)*(.8+.4*pint); m.ro=.9; }
  return m; }
#define LONGE 30.
#define ZERO_SEMPRE false
int grupo(int k){ return k>=30&&k<=36?CARGA:k==37||k==38?MAO:uLugar==1&&(k==40||k==41||k>=46&&k<=48)?MALA:(k>=21&&k<=23||k==28)?PORTA:LUGAR; }
// o vermelho do alarme acende com as luzes 1 e 2: aqui ele vai na 1
int luzDe(int id){ return id==27?2:id==59?0:1; }
bool brilhaEReflete(int id){ return id==33||id==34||id==55; }
float realce(int id){ return .35; }
void camera(vec2 uv,out vec3 ro,out vec3 rd){ if(uLugar==0){ ro=vec3(.0,.05,7.4); rd=normalize(vec3(uv,-2.62)); } else { ro=vec3(0.,1.95,15.); rd=normalize(vec3(uv,-4.06)); } }
