#version 300 es
// Comeco de toda cena: saidas, sorteio, ruido, formas e a luva. A cena vem depois, e luz.glsl fecha.
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes, uCentro; uniform float uAlt; uniform int uFrame, uVe, uTem, uAlvo; uniform sampler2D uTela;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
layout(location=3) out vec4 o3;
layout(location=4) out vec4 o4;
layout(location=5) out vec4 oNd; layout(location=6) out vec4 oAl;
#define PI 3.14159265
int MK;                                 // o que existe na conta de agora: o que a camera ve, ou o que faz sombra
#define TEM(b) ((MK&(b))!=0)

uint S;
float rnd(){ S=S*747796405u+2891336453u; uint w=((S>>((S>>28u)+4u))^S)*277803737u; w=(w>>22u)^w; return float(w)*2.3283064365e-10; }

// ---------- ruido ----------
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .5*vn(p)+.27*vn(p*2.03+7.1)+.15*vn(p*4.1+3.7)+.08*vn(p*8.3+1.3); }
mat2 rot(float a){ float s=sin(a),c=cos(a); return mat2(c,-s,s,c); }

// ---------- formas ----------
float ell(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-5); }
float rbox(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2) {
  vec3 pa=p-a,ba=b-a;
  float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
  return length(pa-ba*h)-mix(r1,r2,h);
}
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
void U(inout vec2 r,float d,float m){ if(d<r.x) r=vec2(d,m); }

// ---------- pecas da mao: x ao longo dos dedos, y para fora do dorso, z para o polegar ----------
float dedo(vec3 l,vec3 a,vec3 b,vec3 c,vec3 e,float r){ return min(rc(l,a,b,r,r*.93),min(rc(l,b,c,r*.93,r*.86),rc(l,c,e,r*.86,r*.76))); }
float palma(vec3 l){
  float d=rbox(l-vec3(.02,.0,.0),vec3(.23,.085,.205),.082);
  d=smin(d,ell(l-vec3(-.19,-.005,.02),vec3(.18,.10,.155)),.10);
  d=smin(d,ell(l-vec3(-.03,-.035,.185),vec3(.21,.085,.105)),.09);
  return d; }
float nos(vec3 l) {
  float d=length(l-vec3(.225,.045,.155))-.062; d=min(d,length(l-vec3(.245,.055,.052))-.064);
  d=min(d,length(l-vec3(.235,.050,-.055))-.062);
  return min(d,length(l-vec3(.195,.035,-.155))-.056);
}
float punho(vec3 l){
  float d=rc(l,vec3(-.20,.0,.01),vec3(-.52,.02,.01),.135,.165);
  d+=.006*sin(l.x*70.+sin(l.z*14.)*1.4)*smoothstep(-.20,-.30,l.x)*smoothstep(-.52,-.45,l.x);
  float ar=length(vec2(length(l.yz-vec2(.02,.01))-.168,l.x+.52))-.024;
  return smin(d,ar,.02); }

struct Mat{ vec3 a; float ro; float f0; float me; vec3 em; float sss; };
