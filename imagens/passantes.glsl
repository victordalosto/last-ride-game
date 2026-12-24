// Os que passam fazendo barulho do lado da van: a Kombi do ovo, o carro do amor, o do paredao de som e a moto sem escapamento.
// As mesmas medidas de veiculos.glsl, e os materiais de la, mais estes:
// 30 ovo 31 cartela 32 letreiro aceso 33 corneta 34 bagageiro 36 pele 37 regata 38 bermuda 39 bone 40 coracao aceso 41 caixa de som
// 42 neon 43 fogo do escapamento 44 balao
float corneta(vec3 q){ // a boca aponta para -z
  float d=rc(q,vec3(0,0,.16),vec3(0,0,-.14),.045,.20); d=max(d,-(q.z+.20)); return max(d,-rc(q-vec3(0,0,-.05),vec3(0,0,.12),vec3(0,0,-.16),.02,.185)); }
vec2 doOvo(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.yz), c=p-vec3(0,1.13,0);
  c.x*=1.+.09*smoothstep(.05,.80,c.y); c.z*=1.+.035*smoothstep(-.1,.80,c.y);
  float b=rbox(c,vec3(.88,.80,2.10),.30);
  b=smax(b,-(length(a.yz-vec2(.34,-1.25))-.42),.04); b=smax(b,-(length(a.yz-vec2(.34,1.25))-.42),.04); U(r,b*.88,1.);
  rodas(r,p,.78,-1.25,1.25,.34); vao(r,p,1.25,vec3(.56,.30,.48));
  U(r,rbox(vec3(p.x,p.y-.44,abs(p.z)-2.14),vec3(.84,.085,.07),.05),3.);
  U(r,ell(a-vec3(.60,.88,-2.07),vec3(.155,.155,.08)),6.); U(r,rbox(a-vec3(.72,.84,2.07),vec3(.06,.14,.05),.03),5.);
  U(r,rbox(p-vec3(0,.70,2.10),vec3(.26,.08,.02),.015),7.); U(r,rbox(a-vec3(1.00,1.46,-1.62),vec3(.10,.12,.035),.03),4.);
  // em cima: o bagageiro, as cartelas empilhadas e os ovos, grandes de proposito, para se ver de longe
  U(r,rbox(vec3(a.x-.68,p.y-2.00,p.z-.45),vec3(.035,.045,1.50),.025),34.); U(r,rbox(vec3(p.x,p.y-1.97,p.z-.45),vec3(.70,.03,1.45),.02),34.);
  vec3 q=vec3(p.x,p.y-2.12,p.z-.62); float s=clamp(floor(q.z/.92+.5),-1.,1.); q.z-=s*.92; float alto=s==0.?.16:.07;
  U(r,rbox(q-vec3(0,alto-.07,0),vec3(.62,alto+.03,.43),.03),31.);
  vec3 e=q-vec3(0,2.*alto+.06,0); vec2 g=clamp(floor(e.xz/.29+.5),vec2(-2.,-1.),vec2(2.,1.)); U(r,ell(e-vec3(g.x*.29,0.,g.y*.29),vec3(.122,.165,.122))*.9,30.);
  // o letreiro, atravessado por cima dos ovos, e as cornetas na frente: uma para cada lado
  U(r,rbox(p-vec3(0,3.02,.62),vec3(.80,.29,.09),.05),32.); U(r,rbox(vec3(a.x-.735,p.y-2.40,p.z-.62),vec3(.030,.42,.030),.02),34.);
  U(r,corneta(p-vec3(-.36,2.22,-1.36)),33.); U(r,corneta(vec3(p.x-.36,p.y-2.22,-(p.z+1.40))),33.);
  U(r,rbox(vec3(a.x-.36,p.y-2.06,p.z+1.38),vec3(.025,.10,.025),.02),34.);
  return r; }
float coracao(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355; vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y); }
float coracao3(vec3 q,float t,float g){ vec2 w=vec2(coracao(q.xy/t)*t+.05,abs(q.z)-g+.05); return length(max(w,0.))+min(max(w.x,w.y),0.)-.05; }
// dois coracoes cruzados: de qualquer lado se ve um de frente. f e l: o tamanho do que olha para a frente e do que olha para o lado
vec2 doAmor(vec3 p,float f,float l) {
  vec2 r=carro(p,false); vec3 a=vec3(abs(p.x),p.yz);
  vec3 q=p-vec3(0,1.62,.10); U(r,min(coracao3(q,f,.11),coracao3(q.zyx,l,.11))*.9,40.); U(r,rbox(p-vec3(0,1.57,.10),vec3(.30,.06,.30),.03),4.);
  U(r,corneta(p-vec3(-.48,1.74,-.42)),33.); U(r,corneta(vec3(p.x-.48,p.y-1.74,-(p.z-.62))),33.);
  U(r,rbox(p-vec3(-.48,1.58,-.40),vec3(.03,.10,.03),.02),4.); U(r,rbox(p-vec3(.48,1.58,.60),vec3(.03,.10,.03),.02),4.);
  // tres baloes presos na traseira
  for(int i=0;i<3;i++) { vec3 b=i==0?vec3(-.46,1.98,1.52):i==1?vec3(.02,2.30,1.72):vec3(.48,1.90,1.60); U(r,ell(p-b,vec3(.21,.25,.21)),44.); U(r,rc(p,b-vec3(0,.24,0),vec3(b.x*.5,1.00,1.66),.012,.012),4.); }
  return r; }
vec2 doFunk(vec3 p) {
  vec2 r=carro(p,false); vec3 a=vec3(abs(p.x),p.yz);
  // a traseira oca, com a parede de som, e a tampa erguida
  float oco=rbox(p-vec3(0,1.02,1.66),vec3(.74,.44,.52),.04); if(-oco>r.x) r=vec2(-oco,4.);
  U(r,rbox(p-vec3(0,1.00,1.60),vec3(.72,.42,.20),.03),41.);
  for(int i=0;i<2;i++) { vec2 c=i==0?vec2(.36,.88):vec2(.36,1.30); float R=i==0?.26:.105; vec3 q=vec3(a.x-c.x,p.y-c.y,p.z-1.81); U(r,ell(q,vec3(R*.42,R*.42,.055)),41.); }
  vec3 t=p-vec3(0,1.74,1.36); t.yz=vec2(.88*t.y-.47*t.z,.47*t.y+.88*t.z); U(r,rbox(t,vec3(.72,.030,.46),.025),1.); U(r,rc(a,vec3(.66,1.02,1.55),vec3(.66,1.80,1.55),.014,.014),3.);
  // rebaixado: saia ate perto do chao, com o neon embaixo
  U(r,rbox(vec3(a.x-.90,p.y-.25,p.z),vec3(.045,.085,.78),.03),4.); U(r,rbox(vec3(p.x,p.y-.25,abs(p.z)-1.93),vec3(.80,.085,.06),.04),4.);
  U(r,rbox(vec3(a.x-.93,p.y-.135,p.z),vec3(.030,.030,.80),.025),42.); U(r,rbox(vec3(p.x,p.y-.135,abs(p.z)-1.97),vec3(.74,.030,.030),.025),42.);
  return r; }
// as rodas ficam onde estao em moto(): e em volta do eixo de tras, (.32, .62), que ela empina
vec2 doPivete(vec3 p) {
  vec2 r=vec2(1e3,0.); vec3 a=vec3(abs(p.x),p.yz);
  for(int i=0;i<2;i++){ vec3 q=p-vec3(0,.32,i==0?-.68:.62); U(r,length(vec2(length(q.yz)-.262,q.x))-.058,2.); U(r,cil(q,.09,.06,.02),3.); U(r,max(abs(length(q.yz)-.13)-.10,max(abs(q.x)-.012,min(abs(q.y),min(abs(q.y*.5+q.z*.866),abs(q.y*.5-q.z*.866)))-.016)),3.); }
  U(r,rc(a,vec3(.075,.34,-.68),vec3(.075,1.00,-.42),.030,.030),3.); U(r,rbox(p-vec3(0,.66,-.60),vec3(.07,.015,.24),.012),1.);
  U(r,rc(p,vec3(0,.34,.60),vec3(0,.60,.06),.045,.06),4.); U(r,rbox(p-vec3(0,.46,-.02),vec3(.15,.17,.23),.07),3.); U(r,rc(p,vec3(0,.95,-.42),vec3(0,.42,-.28),.045,.05),4.);
  U(r,ell(p-vec3(0,.84,-.18),vec3(.15,.13,.29)),1.); U(r,rbox(p-vec3(0,.80,.36),vec3(.12,.055,.42),.05),4.); U(r,rbox(p-vec3(0,.86,.80),vec3(.09,.02,.12),.015),1.);
  U(r,rc(a,vec3(.0,1.04,-.42),vec3(.37,1.10,-.30),.026,.032),4.); U(r,ell(p-vec3(0,.88,-.60),vec3(.11,.11,.08)),6.); U(r,rbox(p-vec3(0,.80,.92),vec3(.08,.035,.02),.015),5.);
  // o escapamento cortado, com a chama na ponta
  U(r,rc(p,vec3(-.16,.40,-.10),vec3(-.21,.36,.40),.040,.055),3.); U(r,ell(p-vec3(-.22,.37,.60),vec3(.075,.075,.20)),43.);
  // o garoto: bone para tras, regata, bermuda e chinelo
  float c=rc(p,vec3(0,.94,.30),vec3(0,1.38,.12),.150,.165); U(r,c,37.); U(r,length(p-vec3(0,1.52,.09))-.065,36.);
  U(r,smin(rc(a,vec3(.18,1.40,.12),vec3(.36,1.22,-.08),.070,.055),rc(a,vec3(.36,1.22,-.08),vec3(.34,1.12,-.28),.052,.045),.03),36.);
  U(r,rc(a,vec3(.10,.93,.26),vec3(.25,.76,-.10),.115,.095),38.); U(r,rc(a,vec3(.25,.76,-.10),vec3(.20,.36,.10),.062,.048),36.); U(r,rbox(a-vec3(.20,.30,.04),vec3(.055,.025,.13),.02),4.);
  U(r,ell(p-vec3(0,1.68,.05),vec3(.125,.150,.140)),36.); U(r,max(ell(p-vec3(0,1.71,.055),vec3(.142,.145,.158)),1.70-p.y),39.); U(r,rbox(p-vec3(0,1.705,.235),vec3(.095,.012,.085),.010),39.);
  return r; }
