// As pinturas da rua (GLSL): chao, predio, toldo, veiculo, lombada, placa, sombra, fio e ceu.
// Coordenadas: x da rua, y para cima, z = -(distancia ao longo da rua - uBase). A curva entorta so na hora de por na tela.
import { LUZ, CURVA } from './luz.js';
import { EMPINA_V, PINTA_PASSA } from './passantes.js';

const PORTELA = `uniform mat4 uVP; ${CURVA} vec4 naTela(vec3 p){ p.x+=curva(uOlho.z-p.z); return uVP*vec4(p-uOlho,1.); }`;
const OLHO = 'uniform vec3 uOlho;';
const PULSO = `// listra repetida, ja borrada pela largura do pixel: nao cintila de longe
float pulso(float x,float per,float larg,float w){ x/=per; w=max(w/per,1e-4); float d=larg/per,a=x+w*.5,b=x-w*.5; return clamp((floor(a)*d+min(fract(a),d)-floor(b)*d-min(fract(b),d))/w,0.,1.); }
float faixa(float x,float meio,float meia,float w){ return smoothstep(meia+w*.6,meia-w*.6,abs(x-meio)); }`;

export const CHAO_V = `${OLHO} ${PORTELA} uniform vec2 uCol[8]; uniform float uDe; out vec3 vP; flat out float vC;
void main() {
  int q=gl_VertexID/6,k=gl_VertexID%6;
  int c=q%7,l=q/7;
  ivec2 d=k==0?ivec2(0):k==1?ivec2(1,0):k==2?ivec2(0,1):k==3?ivec2(1,0):k==4?ivec2(1,1):ivec2(0,1);
  vec3 p=vec3(uCol[c+d.x].x,uCol[c+d.x].y,uDe-6.*float(l+d.y)); vP=p; vC=float(c); gl_Position=naTela(p); }`;
export const CHAO_F = `in vec3 vP; flat in float vC; uniform float uBloco, uBeco; ${LUZ} ${PULSO} out vec4 o;
void main(){ float x=vP.x,z=vP.z; vec2 w=fwidth(vP.xz); vec3 a,n=vec3(0,1,0); float br=.5, ao=1.; vec2 s=vec2(x,z-uBloco*54.);
  bool rua=uBeco>.5?abs(x)<2.3:(x>-8.9&&x<3.6), guia=vC==1.||vC==5.; float perto=1./(1.+w.y*2.);
  if(guia) n=vec3(vC==1.?.9701:-.9701,.2425,0.);
  else if(rua) ao=uBeco<.5?mix(.55,1.,smoothstep(0.,.5,min(x+8.9,3.6-x))):mix(.4,1.,smoothstep(0.,.9,2.3-abs(x)));
  else ao=mix(.5,1.,smoothstep(0.,1.3,uBeco>.5?9.:(x<0.?x+13.:6.5-x)));
  // a luz vem antes da pintura: onde ela nao chega, o granulado do asfalto nao aparece, e nao precisa de conta
  vec3 L,E; iluminaPartes(vP,n,ao,L,E); bool ve=L.r+L.g+L.b>.05;
  if(guia){ a=vec3(.40,.27,.29); br=.2; }
  else if(rua&&uBeco<.5) {
    a=vec3(.072,.058,.092); if(ve) a*=.84+.32*mix(.5,v2(s*vec2(1.1,.33)),perto)+.16*mix(.5,v2(s*vec2(9.,5.)),perto); else a*=1.08;
    // a borracha dos pneus alisa duas trilhas por faixa
    if(ve) {
      float f=mod(x+1.775,3.55)-1.775; f=(abs(f)-.78)/.26; a*=1.-.13*exp(-f*f);
      // remendos do asfalto
      float t=step(.86,h21(floor(vec2((x+8.9)/3.55,s.y/9.))+uBloco*.01))*faixa(mod(x+8.9,3.55),1.8,1.15,w.x); a*=1.-.22*t;
    }
    float tr=(faixa(x,-5.325,.085,w.x)+faixa(x,-1.775,.085,w.x))*pulso(-z,5.4,2.9,w.y)+faixa(x,1.83,.075,w.x)+faixa(x,-8.62,.07,w.x);
    float gasto=ve&&tr>0.?.62+.38*smoothstep(.25,.62,mix(.6,v2(s*vec2(7.,2.3)),perto)):.95;
    a=mix(a,vec3(.72,.66,.56),clamp(tr*gasto,0.,1.)); br=.62-.3*tr; }
  // beco: paralelepipedo
  else if(rua) {
    vec2 q=s*vec2(1.9,1.35); q.x+=.5*mod(floor(q.y),2.);
    vec2 e=abs(fract(q)-.5);
    float j=smoothstep(.5,.40-w.y,max(e.x,e.y)); a=vec3(.105,.075,.12)*(.62+.38*j)*(.8+.4*h21(floor(q)));
    br=.8*j;
  }
  else {
    vec2 q=s/1.25;
    vec2 e=abs(fract(q)-.5);
    float junta=smoothstep(.5-.03-w.y*.8,.5,max(e.x,e.y))*perto;
    a=vec3(.34,.215,.245)*(.88+.24*h21(floor(q)))*(1.-.35*junta); br=.18;
  }
  o=vec4(nevoa(a*L+E*br,vP),1.); }`;

export const PREDIO_V = `${OLHO} ${PORTELA} in vec4 aA, aB; out vec3 vP; out vec2 vUv; flat out vec4 vB; flat out vec3 vN; flat out vec2 vT;
void main() {
  int f=gl_VertexID/6,k=gl_VertexID%6;
  vec2 c=k==0?vec2(0):k==1?vec2(1,0):k==2?vec2(0,1):k==3?vec2(1,0):k==4?vec2(1,1):vec2(0,1);
  float L=aB.x;
  vec3 p;
  if(f==0) { p=vec3(aA.x,c.y*aA.w,aA.y-c.x*aA.z); vN=vec3(-L,0,0); vUv=vec2(c.x*aA.z,p.y); vT=vec2(aA.z,aA.w); }
  else {
    bool tras=f==2; p=vec3(aA.x+L*c.x*aB.z,c.y*aA.w,tras?aA.y-aA.z:aA.y); vN=vec3(0,0,tras?-1.:1.);
    vUv=vec2(c.x*aB.z,p.y); vT=vec2(aB.z,aA.w);
  }
  vP=p; vB=aB; gl_Position=naTela(p); }`;
export const PREDIO_F = `in vec3 vP; in vec2 vUv; flat in vec4 vB; flat in vec3 vN; flat in vec2 vT; ${LUZ} ${PULSO} out vec4 o;
void main() {
  float s=vB.y;
  vec2 w=fwidth(vUv)+1e-4;
  vec3 par=mix(mix(vec3(.40,.20,.25),vec3(.30,.17,.33),h11(s)),mix(vec3(.46,.28,.22),vec3(.24,.19,.33),h11(s+3.)),h11(s+7.));
  float br=.12, ao=mix(.55,1.,smoothstep(0.,1.6,vUv.y));
  // como no chao: sem luz, so conta o que esta aceso
  vec3 L,E; iluminaPartes(vP,vN,ao,L,E); bool ve=L.r+L.g+L.b>.05;
  if(ve) par*=.9+.16*v2(vUv*vec2(.5,.22)+s);
  vec3 a=par,em=vec3(0);
  float bord=min(vUv.x,vT.x-vUv.x); bool rua=abs(vN.x)>.5;
  if(vB.w>.5&&ve) {
    vec2 q=vUv/vec2(.62,.24); q.x+=.5*mod(floor(q.y),2.);
    vec2 e=abs(fract(q)-.5);
    float j=smoothstep(.5,.42,max(e.x,e.y-.02));
    a=mix(vec3(.16,.09,.12),vec3(.30,.13,.12)*(.75+.5*h21(floor(q)+s)),mix(.8,j,1./(1.+w.y*20.)));
  }
  if(vUv.y>4.3&&vUv.y<vT.y-1.1) {
    vec2 cel=vec2(2.5,3.),q=vec2(vUv.x-(vT.x-floor(vT.x/2.5)*2.5)*.5,vUv.y-4.3)/cel;
    vec2 i=floor(q),f=(fract(q)-.5)*cel;
    vec2 m=vec2(.66,.80);
    float dentro=smoothstep(m.x+w.x,m.x-w.x,abs(f.x))*smoothstep(m.y+w.y,m.y-w.y,abs(f.y))*step(0.,q.x)*step(q.x*2.5,vT.x-1.);
    // de noite quase todo mundo dorme, e no trecho sem luz so resta uma vela aqui e ali
    float h=h21(i+s*7.3), rede=min(1.,abs(lampada(vP.z+f.x*step(.5,abs(vN.x)))));
    float ac=step(h,mix(vB.w>.5?.16:.20,mix(.010,.085,rede),uHora));
    if(ve||ac*dentro>0.) {
    float caix=smoothstep(m.x+.10+w.x,m.x+.10-w.x,abs(f.x))*smoothstep(m.y+.10+w.y,m.y+.10-w.y,abs(f.y));
    a=mix(a,par*1.28,caix); a=mix(a,par*.55,smoothstep(.05,.0,abs(f.y+m.y+.17)-.04)*step(abs(f.x),m.x+.2)*.7);
    float cruz=min(smoothstep(.02,.05+w.x,abs(f.x)),smoothstep(.02,.05+w.y,abs(f.y-.22)));
    a=mix(a,vec3(.045,.032,.065),dentro); br=mix(br,1.6,dentro*(1.-ac));
    float qual=h21(i+s);
    em=(qual<.14?vec3(.34,.50,1.):mix(vec3(1.,.50,.18),vec3(1.,.72,.38),qual))*(1.25+.65*h11(h*91.))*ac*dentro*mix(.35,1.,cruz)*mix(1.,.50,uHora)*(.75+.25*smoothstep(-.8,.6,f.y));
    }
  }
  else if(vUv.y<3.05&&rua) {
    float n=max(1.,floor(vT.x/3.6));
    float q=vUv.x/vT.x*n, i=floor(q), f=(fract(q)-.5)*vT.x/n;
    float h=h21(vec2(i,s*3.1));
    float dentro=smoothstep(1.42+w.x,1.42-w.x,abs(f))*smoothstep(2.72+w.y,2.72-w.y,vUv.y)*smoothstep(.0,.12,vUv.y);
    float rede=min(1.,abs(lampada(vP.z+f)));
    if(h<mix(.46,.13*rede,uHora)) {
      float vit=smoothstep(.45,.62,vUv.y)*(1.-smoothstep(.03,.0,abs(abs(f)-.48)));
      vec3 luz=mix(vec3(1.,.55,.22),vec3(1.,.78,.44),h11(h*57.));
      // tres prateleiras de coisas contra o fundo claro, ou dois manequins
      float coisas=1.;
      if(h11(h*31.)>.34) {
        float y=(vUv.y-.62)/.62, pr=floor(y), cx=f*4.2+pr*1.7+i*3., k=floor(cx), alt=.30+.45*h21(vec2(k,pr+i*7.+s));
        coisas=1.-.62*step(fract(y),alt)*step(abs(fract(cx)-.5),.30+.14*h21(vec2(k,pr+s)))*step(pr,2.5);
        coisas*=1.-.70*step(fract(y),.07)*step(pr,3.5); coisas*=mix(vec3(1.),vec3(.7,.9,1.1),h21(vec2(k+3.,pr))).g;
      }
      else {
        vec2 q=vec2(abs(abs(f)-.62),vUv.y);
        float m=min(length(q-vec2(0.,2.06))-.13,min(length(vec2(max(q.x-.10,0.),max(abs(q.y-1.55)-.30,0.)))-.10,length(vec2(max(q.x-.03,0.),max(abs(q.y-.90)-.42,0.)))-.10));
        coisas=mix(.24,1.,smoothstep(-.01,.03+w.x,m));
      }
      em=luz*dentro*vit*(.62+.75*smoothstep(.4,2.6,vUv.y))*mix(1.05,.62,uHora)*mix(1.,coisas,1./(1.+w.y*9.));
      a=mix(a,vec3(.07,.045,.07),dentro);
    }
    else if(ve) {
      float r=pulso(vUv.y,.16,.05,w.y);
      a=mix(a,mix(vec3(.20,.17,.25),vec3(.27,.20,.24),h11(h*9.))*(1.-.45*r),dentro); br=mix(br,.35,dentro);
    }
  }
  a=mix(a,par*1.45,smoothstep(.32,.26,abs(vUv.y-3.95))*.8); a=mix(a,par*1.5,smoothstep(vT.y-.55,vT.y-.5,vUv.y));
  a*=mix(.72,1.,smoothstep(0.,.22,bord));
  o=vec4(nevoa(a*L+E*br+em,vP),1.); }`;

export const TOLDO_V = `${OLHO} ${PORTELA} in vec4 aA, aB; out vec3 vP; out vec3 vCor; flat out vec3 vN; out vec2 vUv;
void main() {
  int f=gl_VertexID/6,k=gl_VertexID%6;
  vec2 c=k==0?vec2(0):k==1?vec2(1,0):k==2?vec2(0,1):k==3?vec2(1,0):k==4?vec2(1,1):vec2(0,1);
  float L=aB.w;
  vec3 p=vec3(aA.x-L*1.15*(f==0?c.y:1.),f==0?3.45-.72*c.y:2.73-.24*c.y,aA.y-c.x*aA.z);
  vN=f==0?normalize(vec3(-L*.53,.85,0)):vec3(-L,0,0); vCor=aB.rgb; vUv=vec2(c.x*aA.z,c.y); vP=p; gl_Position=naTela(p); }`;
export const TOLDO_F = `in vec3 vP;
in vec3 vCor;
flat in vec3 vN;
in vec2 vUv;
${LUZ} ${PULSO} out vec4 o;
void main() {
  vec3 a=mix(vCor,vec3(.62,.54,.46),.55*pulso(vUv.x,.72,.36,fwidth(vUv.x)));
  o=vec4(nevoa(ilumina(vP,vN,a,gl_FrontFacing?1.:.8,.1),vP),1.);
}`;

export const VEICULO_V = `${LUZ} ${PORTELA} layout(location=0) in vec3 aP;
layout(location=1) in float aMat;
layout(location=2) in vec3 aN;
layout(location=3) in float aAo;
layout(location=4) in vec4 aI;
layout(location=5) in vec4 aC;
uniform vec3 uMin, uTam, uPosto;      // uPosto: o meio da cobertura (x, z) e quanto a luz dela vale agora
out vec3 vL, vE, vPo, vW, vNo; flat out float vM; flat out vec4 vC; flat out float vTipo;
void main() {
  vec3 q=uMin+aP*uTam, N=aN; vPo=q;
  ${EMPINA_V}
  float s=sin(aI.z),c=cos(aI.z);
  // a parte quebrada do tipo e quanto ele esta acima da rua
  vec3 p=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z)+vec3(aI.x,fract(aI.w),aI.y);
  vec3 n=normalize(vec3(c*N.x+s*N.z,N.y,-s*N.x+c*N.z)); iluminaPartes(p,n,aAo,vL,vE); vNo=aN; vM=aMat;
  if(uPosto.z>0.&&p.y<4.5) {
    vec2 d=max(abs(p.xz-uPosto.xy)-vec2(4.6,3.6),0.);
    vL+=vec3(1.,.88,.68)*uPosto.z*exp(-dot(d,d)*.10)*(max(n.y,0.)*.62+.38)*(.6+.4*aAo);
  }
  vC=aC; vTipo=aI.w; vW=p; gl_Position=naTela(p);
}`;
export const VEICULO_F = `in vec3 vL, vE, vPo, vW, vNo;
flat in float vM;
flat in vec4 vC;
flat in float vTipo;
${LUZ} uniform sampler2D uPlacas;
uniform float uLe;             // para que lado se le o que esta escrito: 1 no espelho, -1 de frente
// de cada copia, vC: a cor e o estado (1 freia). Na viatura: o vermelho, o azul, os farois vivos, e 2 mais o farol alto. No poste, a luz
out vec4 o;
float ent(float x,float a,float b){ return step(a,x)*step(x,b); }
${PINTA_PASSA}
void main() {
  int m=int(vM*.5+.25);
  vec3 a=vec3(.3),em=vec3(0);
  float br=.3;
  vec3 p=vPo,n=normalize(vNo);
  float ax=abs(p.x);
  int t=int(vTipo),quem=t; if(t==11||t==12) t=0; // estes dois sao carros por baixo
  // a malha e grossa: roda, lanterna e placa tem o contorno refeito aqui, senao aparecem dentes de serra de perto
  float raio=9.;
  if(t!=4&&t<6||t==8) {
    float R=t<=1?.34:t==2?.50:t==3?.45:t==8?.42:.37, zc=t==8?1.52*sign(p.z):t<=1?1.22*sign(p.z):t==2?(p.z<0.?-3.9:p.z<2.8?2.2:3.4):t==3?(p.z<0.?-2.9:2.7):1.62*sign(p.z);
    vec2 q=p.yz-vec2(R,zc); raio=length(q)/R;
    if(raio<1.02&&(m==2||m==3)) {
      float b=abs(fract(atan(q.x,q.y)*.7958+.5)-.5); m=n.x*sign(p.x)>.3&&raio<.58&&!(raio>.22&&raio<.47&&b>.26)?3:2;
    }
  }
  if((m==1||m==6)&&(t!=4&&t<6||t==8)) {        // farol: meio e onde comeca a frente
    vec3 f=t==8?vec3(.80,.95,-2.10):t<=1?vec3(.64,.66,-1.72):t==2?vec3(.86,.86,-4.8):t==3?vec3(.92,.82,-4.4):vec3(.72,.86,-2.5);
    if(p.z<f.z) m=length((vec2(ax,p.y)-f.xy)/(vec2(.165,.125)*(t<=1?1.:1.1)))<1.?6:1;
  }
  if(t==5&&(m==1||m==5)&&p.z>2.45) m=ent(ax,.815,1.2)*ent(p.y,.80,1.28)>.5?5:1;
  if(t==5&&(m==7||m==1)&&p.z>2.6&&ax<.42&&abs(p.y-.74)<.14) m=ax<.295&&abs(p.y-.74)<.080?7:1;
  if(t==1&&p.y>1.50) m=p.y>1.635?(p.x<0.?8:9):p.y>1.556?4:1;
  if(t==8&&p.y>2.13) m=p.y>2.235?(p.x<0.?8:9):4;
  if(t==8&&(m==1||m==7)&&p.z>2.2&&ax<.42&&abs(p.y-.86)<.13) m=ax<.275&&abs(p.y-.86)<.075?7:1;
  if(t<=1&&(m==1||m==4||m==7)&&abs(p.z)>1.72&&p.y<.68) m=p.z>1.86&&ax<.265&&abs(p.y-.56)<.070?7:p.y<.475||t==1&&p.z<-1.8&&ax<.44&&p.y<.625?4:1;
  if(t<=1&&(m==1||m==5)&&p.z>1.80&&p.y>.475) m=ent(ax,.53,.90)*ent(p.y,.61,.80)>.5?5:1;
  if(m==1&&t!=2&&raio<1.28) m=2;
  if(m==1){ a=vC.rgb; br=t==2||t>5&&t!=8?1.:smoothstep(1.28,1.8,raio)*smoothstep(.28,.44,p.y);
    // o camburao: azul-escuro, com a faixa branca e as janelas de grade
    if(t==8) {
      float y=p.y, g=0.;
      a=mix(vec3(.040,.055,.130),vec3(.80,.78,.76),ent(y,1.00,1.34)); a=mix(a,vec3(.62,.44,.08),ent(y,.945,1.00));
      if(y>1.34) a=vec3(.055,.070,.150);
      vec2 u=n.z<-.5?vec2(p.x*uLe/.95+.5,(y-1.06)/.22):abs(n.x)>.5?vec2(p.z*(n.x>0.?-1.:1.)/1.75+.62,(y-1.02)/.30):n.z>.5?vec2(-p.x*uLe/1.1+.5,(y-1.05)/.24):vec2(-1.);
      if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) a=mix(a,vec3(.030,.055,.21),texture(uPlacas,vec2(.5+u.x*.25,1.-u.y*.125)).r);
      float v=0.;
      if(n.z<-.25&&p.z<.2) v=ent(y,1.44,2.00)*step(ax,.80-(y-1.44)*.10);
      else if(abs(n.x)>.35) { v=ent(y,1.46,1.96)*ent(p.z,-.92+(y-1.46)*.62,.12); g=ent(y,1.50,1.94)*ent(p.z,.34,2.02); }
      else if(n.z>.5) g=ent(y,1.48,1.96)*step(ax,.66);
      if(v>.5) { a=vec3(.030,.024,.055); br=2.2; }
      if(g>.5) { a=vec3(.020,.016,.030)+vec3(.13,.13,.16)*step(.70,abs(fract((n.z>.5?p.x:p.z)*7.)*2.-1.)); br=.4; }
    }
    if(t<=1) {
      float v=0.;
      float y=p.y;
      if(y>.93&&y<1.40) {
        if(n.z>.35||n.z<-.35) v=step(ax,.66-(y-.93)*.28);
        else if(abs(n.x)>.35) { float e=(y-.93)*.42; v=max(ent(p.z,-.74+e,-.03),ent(p.z,.06,1.02-e*1.3)); }
      }
      if(t==1) {
        a=vec3(.80,.78,.76); a=mix(a,vec3(.030,.055,.21),step(y,.71));
        if(abs(n.x)>.5) a=mix(a,vec3(.62,.44,.08),ent(y,.71,.745));
        // no capo, a palavra se le direito no retrovisor e tambem por quem olha de frente
        vec2 u=n.z<-.5?vec2(p.x*uLe/.84+.5,(y-.71)/.16):abs(n.x)>.5?vec2(p.z*(n.x>0.?-1.:1.)/1.25+.42,(y-.46)/.20):vec2(-1.);
        if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) a=mix(a,n.z<-.5?vec3(.030,.055,.21):vec3(.80,.78,.76),texture(uPlacas,vec2(.5+u.x*.25,1.-u.y*.125)).r);
      }
      if(v>.5){ a=vec3(.045,.032,.070); br=2.2; if(t==1) a=vec3(.02); } }
    if(t==3) {
      float y=p.y; a=mix(vec3(.115,.36,.36),vec3(.74,.62,.46),step(y,1.28));
      a=mix(a,vec3(.60,.13,.17),ent(y,1.28,1.40));
      float v=0.;
      if(abs(n.x)>.5) v=ent(y,1.62,2.52)*step(.10,abs(fract(p.z/1.15)-.5));
      else v=ent(y,1.55,2.50)*step(ax,1.02);
      if(v>.5) { a=vec3(.050,.036,.075); br=2.; em=vec3(1.,.62,.30)*.16*uHora; }
    }
    // vidro da van: borracha em volta, mais claro em cima, dois riscos de reflexo
    if(t==5) {
      a=mix(a,a*.62,step(p.y,.66)); a=mix(a,a*1.25,ent(p.y,1.16,1.21));
      // as emendas das portas da frente e, na direita, da porta de correr
      if(abs(n.x)>.5&&p.y>.50) {
        float e=min(abs(p.z+.70),abs(p.y-2.10)+step(-.70,p.z)); if(p.x>0.) e=min(e,abs(p.z-.62)+step(2.10,p.y));
        a*=1.-.72*smoothstep(.007+fwidth(e)*1.3,.005,e)*step(-1.80,p.z);
      }
      float v=0.;
      if(n.z>.5) {
        v=ent(p.y,1.34,1.98)*ent(ax,.12,.78);
        if(v>.5) {
          a=vec3(.30,.185,.120)*(.85+.3*step(.5,fract(p.y*13.))); br=.1;
          if(ent(abs(p.y-1.66),.25,.29)>.5||ent(abs(ax-.45),.27,.31)>.5) a=vec3(.40,.41,.46);
        }
      }
      else if(n.z<-.3) v=ent(p.y,1.36,2.05)*step(ax,.84);
      else v=ent(p.y,1.42,1.98)*ent(p.z,-1.75+(p.y-1.42)*.5,-.80);
      if(v>.5&&n.z<=.5) {
        bool f=n.z<-.3;
        float y=(p.y-1.42)/.56, d=f?min(min(p.y-1.36,2.05-p.y),.84-ax):min(min(p.y-1.42,1.98-p.y),min(p.z+1.75-(p.y-1.42)*.5,-.80-p.z)), s=f?p.x*.55+p.y*.62-.95:p.z+p.y*.62+.36;
        a=mix(vec3(.028,.020,.048),vec3(.085,.062,.130),y); br=mix(.5,2.,y);
        em=vec3(.34,.20,.30)*.30*(1.-.55*uHora)*max(ent(s,0.,.17),ent(s,.23,.27))*(.35+.65*y);
        if(d<.030) { a=vec3(.016,.012,.024); br=.25; em=vec3(0); }
      }
    }
    if(t==2) {
      float v=0.;
      if(abs(n.z)>.5) v=ent(p.y,1.42,2.20)*step(ax,1.02);
      else v=ent(p.y,1.45,2.15)*ent(p.z,-4.75,-3.9);
      if(v>.5) { a=vec3(.045,.032,.070); br=2.; }
    }
  }
  else if(m==2) { a=vec3(.022,.018,.028); br=.25; }
  else if(m==3) { a=vec3(.42,.40,.46); br=1.4; }
  else if(m==4) { a=vec3(.030,.024,.040); br=.35; }
  else if(m==5){ a=vec3(.42,.02,.02); br=1.; em=vec3(1.,.055,.028)*(vC.a>.5&&vC.a<1.5?4.2:mix(.30,1.15,uHora)); }
  else if(m==6){ a=vec3(.75,.70,.62); br=1.5; em=vec3(1.,.86,.62)*(vC.a>=2.?(3.*(vC.a-1.)+.4)*vC.b:mix(.10,2.6,uHora)); }
  else if(m==7) {
    a=vec3(.66,.62,.56);
    a*=1.-.55*step(.45,fract(p.x*13.))*ent(p.y-.56+(t==3?-.24:t==4?.01:t==5?-.18:0.),-.035,.035)*step(ax,.2);
  }
  else if(m==8||m==9) {
    bool v=m==8;
    float l=v?vC.r:vC.g; a=v?vec3(.35,.01,.01):vec3(.01,.05,.35);
    em=(v?vec3(1.,.06,.03):vec3(.05,.24,1.))*(.16+5.6*l); br=1.;
  }
  else if(m==10) {
    a=vec3(.02);
    vec2 u=vec2(p.x/.86*.5*(n.z>0.?1.:-1.)+.5,(p.y-2.67)/.38);
    if(abs(n.z)>.5&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) em=vec3(1.,.62,.16)*texture(uPlacas,vec2(u.x*.5,1.-u.y*.25)).r*1.8;
  }
  else if(m==11) { a=vec3(.060,.055,.115); }
  else if(m==12) { a=vec3(.52,.55,.62); br=1.6; if(n.z<-.2&&ent(p.y,1.56,1.68)>.5) a=vec3(.02); }
  else if(m==13) {
    a=vec3(.80,.25,.045); br=.5; a=mix(a,vec3(.75,.68,.55),ent(p.y,1.05,1.11));
    if(t!=4) { a=vec3(.36,.225,.145); br=.1; }
  }
  else if(m==14) { a=vec3(.135,.085,.095)*(.8+.3*sin(p.y*16.)); br=.05; }
  else if(m==15) {
    a=vec3(.50,.43,.53); br=.35;
    if(abs(n.x)>.5) {
      float f=ent(p.y,1.55,3.25)*ent(p.z,-2.3,4.5);
      float g=ent(p.y,1.66,3.14)*ent(p.z,-2.19,4.39); a=mix(a,vec3(.55,.09,.10),f*(1.-g));
    }
  }
  else if(m==16) { a=mix(vec3(.72,.66,.60),vec3(.60,.06,.05),step(.5,fract(p.x*1.9+.25))); br=.9; }
  else if(m==17) { a=vec3(.36,.38,.44); br=1.4; }
  else if(m==18) {                       // os foliolos em espinha, que somem na ponta da folha e de longe
    vec2 l=p.xz-vec2(.55,.12);
    float an=atan(l.y,l.x), i=floor(an/.698+.5), l1=length(l), c=l1*(3.6-1.9*abs(an-i*.698-.2*sin(mod(i,9.)*3.)));
    a=vec3(.062,.105,.060)*mix(mix(.66,1.2,smoothstep(.05,.45,fract(c))),.95,max(smoothstep(.2,.55,fwidth(c)),smoothstep(1.6,2.1,l1))); br=.12;
  }
  else if(m==19){ a=vec3(.12,.095,.13); br=.15; } else if(m==20){ a=vec3(.30,.28,.30); em=vec3(1.,.66,.32)*vC.a; }
  else if(m==21) {
    float y=p.y; a=mix(vec3(.72,.68,.64),vec3(.60,.07,.05),ent(y,4.63,4.86)); br=.7; em=a*mix(.05,.55,uHora);
    vec2 u=vec2((n.x<-.5?p.z:p.x)/3.4*.5+.5,(y-4.90)/.56);
    if((n.z>.5||n.x<-.5)&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) {
      float k=texture(uPlacas,vec2(.75+u.x*.25,1.-u.y*.125)).r; a=mix(a,vec3(.55,.05,.04),k);
      em=mix(em,vec3(1.,.10,.06)*mix(.2,1.4,uHora),k);
    }
  }
  else if(m==22) {
    vec2 q=abs(fract(vec2(p.x/3.4+.5,p.z/2.7+.5))-.5); a=vec3(.62,.60,.62);
    em=vec3(1.,.90,.74)*mix(.5,5.5,uHora)*step(q.x,.30)*step(q.y,.12)+vec3(.30,.26,.24)*uHora;
  }
  else if(m==23) {
    a=mix(vec3(.60,.06,.05),vec3(.74,.70,.66),step(p.y,.98)); br=.9;
    if(ent(p.y,1.36,1.70)*step(ax,.30)>.5&&abs(n.z)>.4) { a=vec3(.02); em=vec3(.25,.95,.55)*.35; }
    em+=a*.30*uHora;
  }
  else if(m==24) {
    a=vec3(.40,.24,.33); br=.3;
    if(ent(p.y,.5,2.35)*step(.06,abs(fract(p.z/1.5)-.5))>.5&&n.x<-.5) {
      a=vec3(.07,.045,.07);
      em=vec3(1.,.74,.42)*mix(.8,1.25,uHora)*(.7+.3*step(.4,h11(floor(p.y*3.2)+floor(p.z*5.))));
    }
    if(p.y>2.7) { a=vec3(.60,.07,.05); em=a*.45*uHora; }
  }
  // o espelho da van: um pedaco de ceu em cima da rua, com um risco de reflexo
  // por dentro da van, na abertura do jogo: a luz da maca acesa
  else if(m==26){ a=vec3(.20,.16,.24); br=.2; em=vec3(1.,.55,.22)*(.07+.26*smoothstep(.4,2.1,p.y))*(1.2-.42*abs(p.z-.3)); }
  else if(m==27){ a=vec3(.5); em=vec3(1.,.80,.52)*3.4; }
  else if(m==28){ a=vec3(.40,.44,.50); em=a*vec3(1.,.70,.42)*.55; }
  else if(m==25) {
    float y=smoothstep(1.38,1.64,p.y);
    a=vec3(.03,.025,.045); br=1.2;
    em=mix(vec3(.16,.07,.15),mix(vec3(1.,.58,.36),vec3(.20,.14,.36),uHora),y)*.62*(1.+.5*ent(p.y-ax*1.1,.30,.345));
  }
  if(quem>9) passante(quem,m,p,n,a,em,br);
  o=vec4(nevoa(a*vL+vE*br+em,vW),1.); }`;

export const LOMBADA_V = `${OLHO} ${PORTELA} in vec4 aA;
out vec3 vP;
out vec3 vN;
out float vT;
void main() {
  int q=gl_VertexID/6,k=gl_VertexID%6;
  vec2 c=k==0?vec2(0):k==1?vec2(1,0):k==2?vec2(0,1):k==3?vec2(1,0):k==4?vec2(1,1):vec2(0,1);
  float t=(float(q)+c.y)/6.,x=mix(aA.x-aA.z*.5,aA.x+aA.z*.5,c.x),an=t*3.14159;
  vec3 p=vec3(x,.15*sin(an)+.004,aA.y+aA.w*(.5-t)); vN=normalize(vec3(0.,1.,.30*cos(an))); vT=t; vP=p; gl_Position=naTela(p); }`;
export const LOMBADA_F = `in vec3 vP;
in vec3 vN;
in float vT;
${LUZ} ${PULSO} out vec4 o;
void main() {
  float f=pulso(vP.x+abs(vT-.5)*1.3,1.3,.65,fwidth(vP.x)+.004);
  vec3 a=mix(vec3(.070,.055,.085),vec3(.80,.52,.07),f);
  o=vec4(nevoa(ilumina(vP,normalize(vN),a,1.,.5)+a*f*.10*(1.-uHora),vP),1.);
}`;

// retangulos chapados: placa (com desenho), haste, sombra, buraco, lixo. aB: canto e tamanho na folha de placas, e o tipo
export const CARTAZ_V = `${OLHO} ${PORTELA} in vec4 aA, aB;
in vec4 aC;
out vec3 vP;
out vec2 vUv, vQ;
flat out float vK;
void main() {
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vQ=c*2.-1.; vK=aB.w;
  vec3 p=aC.w>.5?vec3(aA.x+vQ.x*aA.z*.5,aC.x,aA.y+vQ.y*aA.w*.5):vec3(aA.x+vQ.x*aA.z*.5,aC.x+c.y*aA.w,aA.y);
  vUv=vec2(aB.x+c.x*aB.z,aB.y+(1.-c.y)*aC.y); vP=p; gl_Position=naTela(p);
}`;
export const CARTAZ_F = `in vec3 vP; in vec2 vUv, vQ; flat in float vK; ${LUZ} uniform sampler2D uPlacas; out vec4 o;
void main() {
  int k=int(vK+.5);
  if(k==1) {
    vec4 t=texture(uPlacas,vUv);
    if(t.a<.5) discard;
    // a tinta da placa devolve o farol para quem o acendeu: ela se le de longe, mas so com ele ligado
    vec3 a=t.rgb*t.rgb; float f=max(uVan.y-vP.z,0.);
    o=vec4(nevoa(ilumina(vP,vec3(0,0,1),a,1.,.3)+a*(.22*(1.-uHora)+uFarol*uHora*3.2*(1.-smoothstep(60.,105.,f))/(1.+f*.03)),vP),1.);
    return;
  }
  // sombra embaixo do veiculo
  if(k==2) {
    float d=dot(vQ,vQ);
    float al=.72*(1.-smoothstep(.25,1.,d));
    if(al<=.01) discard;
    o=vec4(vec3(.010,.006,.016)*al,1.-al);
    return;
  }
  if(k==3) {
    float an=atan(vQ.y,vQ.x),r=length(vQ)*(1.+.16*sin(an*3.+vK)+.09*sin(an*7.+1.));
    float al=1.-smoothstep(.93,.99,r);
    if(al<=.01) discard;
    // a parede do lado de la olha para quem vem: e ela que o farol acende, com o fundo preto na frente
    float beira=smoothstep(.62,.80,r), la=smoothstep(.15,-.75,vQ.y)*smoothstep(.45,.66,r)*(1.-smoothstep(.86,.97,r));
    vec3 a=mix(vec3(.012,.009,.016),vec3(.13,.10,.14),beira);
    a=mix(a,vec3(.30,.24,.27),la);
    vec3 n=normalize(vec3(-vQ.x*.7,1.,-vQ.y*.8)); if(la>.05) n=normalize(vec3(-vQ.x*.5,.35,1.));
    o=vec4(nevoa(ilumina(vP,max(beira,la)>.05?n:vec3(0,1,0),a,mix(.22,1.,max(beira,la)),beira*.5),vP)*al,1.-al);
    return;
  }
  // o que esta na frente do farol tapa a luz: a sombra se abre para longe da van
  if(k==8) {
    float t=(1.-vQ.y)*.5, e=abs(vQ.x)/mix(.52,1.,t), al=vUv.x*(1.-smoothstep(.70,1.,e))*smoothstep(0.,.03,t)*(1.-smoothstep(.35,1.,t));
    if(al<=.01) discard;
    o=vec4(0.,0.,0.,1.-al);
    return;
  }
  if(k==4||k==5) {
    vec2 q=vP.xz*vec2(1.9,1.35); q.x+=.5*mod(floor(q.y),2.);
    vec2 e=abs(fract(q)-.5);
    vec3 a=k==4?vec3(.105,.075,.12)*(.62+.38*smoothstep(.5,.40,max(e.x,e.y))):vec3(.150,.110,.200)*(.94+.12*fract(sin(dot(floor(vP.xz*.5),vec2(12.9,78.2)))*43758.5));
    vec3 luz=k==5?vec3(1.,.86,.66)*uHora*.55*(1.-smoothstep(.3,1.,length(vQ))):vec3(0.);
    o=vec4(nevoa(ilumina(vP,vec3(0,1,0),a*1.7,1.,.04)+a*luz*4.6,vP),0.);
    return;
  }
  // nota de dinheiro
  if(k==7) {
    vec3 a=mix(vec3(.24,.44,.22),vec3(.70,.70,.55),step(abs(vQ.x),.10));
    o=vec4(nevoa(ilumina(vP,vec3(0,.5,-.87),a,1.,.2)+a*.12,vP),1.);
    return;
  }
  // letreiro aceso
  if(k==6) {
    vec4 t=texture(uPlacas,vUv);
    if(t.a<.5) discard;
    vec3 a=t.rgb*t.rgb; o=vec4(nevoa(ilumina(vP,vec3(0,0,1),a,1.,.2)+a*mix(.35,1.9,uHora),vP),1.);
    return;
  }
  vec3 a=vec3(.16,.13,.19); o=vec4(nevoa(ilumina(vP,vec3(0,0,1),a,1.,.3),vP),1.); }`;
export const FIO_V = `${OLHO} ${PORTELA} uniform float uDe;
out vec3 vP;
void main() {
  int v=gl_VertexID;
  int i=(v+1)/2;
  int f=gl_InstanceID%6,s=gl_InstanceID/6;
  float t=float(i)/6.;
  float dx=f==0?-.9:f==1?-.35:f==2?.35:f==3?.9:f==4?-.6:.6, y=(f<4?8.05:7.25)-1.9*t*(1.-t);
  vec3 p=vec3(4.3+dx,y,uDe-18.*(float(s)+t)); vP=p; gl_Position=naTela(p);
}`;
export const FIO_F = `in vec3 vP; ${LUZ} out vec4 o; void main(){ o=vec4(nevoa(vec3(.030,.018,.040)*mix(1.,.5,uHora),vP),1.); }`;

export const CEU_V = 'in vec2 aP; uniform mat3 uRaio; out vec3 vD; void main(){ vec2 p=aP*2.-1.; vD=uRaio*vec3(p,1.); gl_Position=vec4(p,1.,1.); }';
export const CEU_F = `in vec3 vD; ${LUZ} uniform float uAnda; out vec4 o;
// uFrente: 1 olhando para a frente, -1 para tras. O angulo se conta a partir do meio do quadro: a emenda dele fica nas costas de quem olha
uniform float uFrente;
void main(){ vec3 d=normalize(vD); vec3 c=ceuCor(d); float az=atan(d.x*uFrente,-d.z*uFrente), h=d.y/max(length(d.xz),.05);
  float disco=smoothstep(.0935,.0895,acos(clamp(dot(d,uSol),-1.,1.))); c=mix(c,vec3(2.9,2.05,1.05),disco*(1.-smoothstep(.55,.9,uHora)));
  vec2 q=vec2(az*3.2+uAnda,h*13.);
  float nu=smoothstep(.56,.80,v2(q*vec2(1.,1.6))*.65+v2(q*vec2(2.7,3.4)+5.)*.35)*smoothstep(.10,.24,h)*(1.-smoothstep(.75,1.3,h));
  c=mix(c,mix(vec3(1.10,.42,.27),vec3(.055,.035,.085),uHora),nu*.55);
  float e=smoothstep(.45,.95,uHora)*step(.10,h);
  if(e>0.) {
    vec2 g=vec2(az*46.,h*46.);
    vec2 i=floor(g);
    float r=h21(i);
    vec2 f=fract(g)-.5-(vec2(h21(i+3.),h21(i+9.))-.5)*.6;
    c+=vec3(.75,.70,.95)*e*step(.955,r)*smoothstep(.11,.02,length(f))*(r-.95)*22.;
  }
  // de noite, o clarao da cidade la no fim: e contra ele que os predios se recortam
  c+=vec3(.052,.021,.050)*uHora*exp(-max(h,0.)*9.);
  float serra=.050+.030*v2(vec2(az*5.+2.,1.))+.022*v2(vec2(az*13.,3.));
  c=mix(c,mix(vec3(.62,.20,.24),vec3(.030,.016,.048),uHora),smoothstep(serra+.003,serra-.003,h)*.88);
  float b=floor(az*34.), pr=.020+.060*h11(b)*step(.25,h11(b+7.))*exp(-abs(az)*.9);
  float mp=smoothstep(pr+.002,pr-.002,h); c=mix(c,mix(vec3(.44,.145,.24),vec3(.014,.008,.026),uHora),mp);
  vec2 jn=vec2(az*34.*5.,h*210.);
  float ac=step(.80,h21(floor(jn)))*step(.3,fract(jn.x))*step(.35,fract(jn.y))*mp;
  c+=vec3(1.,.55,.22)*ac*mix(.25,.55,uHora);
  if(h<-.0) c=mix(ceuCor(vec3(d.x,.015,d.z))*.8,vec3(.0075,.0045,.0155),uHora); o=vec4(c,1.); }`;

// O que brilha ou flutua no ar, somado por cima de tudo: halo de lampada, luz no chao, facho de poste, faisca e fumaca.
// aA: onde, e o raio. aB: a cor, e a forma. aC: conforme a forma
export const BRILHO_V = `${OLHO} ${PORTELA} in vec4 aA, aB, aC;
uniform vec3 uLente;   // quanto vale um metro na tela, nos dois sentidos, e a lente em pixels
out vec2 vQ; out vec3 vCor; flat out float vK; flat out int vF;
void main() {
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vQ=c; vCor=aB.rgb; vK=aC.w; vF=int(aB.w+.5);
  if(vF==1||vF==5) {   // deitado no chao, a partir de aA, na direcao de aC.z. aC.xy: largura e comprimento
    float t=(1.-c.y)*.5, s=sin(aC.z), k=cos(aC.z); vec2 v=vec2(c.x*aC.x*.5,-t*aC.y);
    gl_Position=naTela(vec3(aA.x+k*v.x+s*v.y,aA.y,aA.z-s*v.x+k*v.y));
    return;
  }
  if(vF==2) {          // em pe, de aA.y ate o chao. aC.x: meia largura
    gl_Position=naTela(vec3(aA.x+c.x*aC.x,aA.y*(.5+.5*c.y),aA.z));
    return;
  }
  vec4 q=naTela(aA.xyz);
  if(vF==3) {          // um risco de aA ate aC, com aA.w pixels de grossura
    vec4 b=naTela(aC.xyz);
    if(q.w<.3||b.w<.3) { gl_Position=vec4(2.,2.,2.,1.); return; }
    vec2 d=normalize((b.xy/b.w-q.xy/q.w)/uLente.xy+1e-6); if(c.y<0.) q=b;
    q.xy+=vec2(-d.y,d.x)*c.x*aA.w*q.w/uLente.z*uLente.xy; gl_Position=q;
    return;
  }
  if(q.w<.25) { gl_Position=vec4(2.,2.,2.,1.); return; }
  float r=max(aA.w,aC.x*q.w/uLente.z);   // de longe, nunca menor que aC.x pixels
  q.xy+=c*r*uLente.xy; q.z-=.6*aC.y/q.w; gl_Position=q;
}`;
export const BRILHO_F = `in vec2 vQ; in vec3 vCor; flat in float vK; flat in int vF; out vec4 o;
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float v2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main() {
  float r2=dot(vQ,vQ), a;
  if(vF==0) {          // halo: o miolo e a nuvem em volta
    a=max(1.-r2,0.); if(a<=0.) discard;
    a=a*a*(.10+.90*exp(-r2*22.));
  }
  else if(vF==1) {     // a luz de um farol no asfalto, abrindo para longe do carro
    float t=(1.-vQ.y)*.5, e=abs(vQ.x)/mix(.42,1.,t);
    a=(1.-smoothstep(.35,1.,e))*smoothstep(0.,.10,t)*pow(1.-t,1.6);
  }
  else if(vF==5) { a=max(1.-r2,0.); a*=a; }
  else if(vF==2) {     // o facho embaixo do poste
    float t=(1.-vQ.y)*.5, e=abs(vQ.x)/mix(.05,1.,t);
    a=max(1.-e*e,0.); a=a*a*pow(1.-t,1.3)/(.22+t);
  }
  else if(vF==3) a=max(1.-abs(vQ.x),0.)*(.5+.5*vQ.y);
  else {               // fumaca: tapa o que esta atras
    vec2 p=vQ*1.5+floor(vK)*1.7; float n=v2(p)*.52+v2(p*2.3+9.)*.31+v2(p*5.3+4.)*.17;
    // cada tufo e uma bola comida pelo ruido, clara em cima e escura embaixo
    a=smoothstep(.10,.60,1.-sqrt(r2)+(n-.52)*1.15)*smoothstep(1.,.70,r2)*fract(vK); if(a<=.004) discard;
    o=vec4(vCor*a*max(.42+.62*n+.42*vQ.y,.1)*1.25,1.-a); return;
  }
  o=vec4(vCor*a,1.);
}`;
