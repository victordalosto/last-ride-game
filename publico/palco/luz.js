// A luz da rua, igual para chao, predio e veiculo: ceu do fim de tarde a noite, postes, farol da van e giroflex.
// De noite tudo o que se ve foi alguem que acendeu: fora da luz e quase preto. E o que faz o farol valer alguma coisa.
export const PASSO_POSTE = 18, POSTES = 24;      // metros entre um poste e o outro, e quantos cabem na conta de cada vez
export const LAMPADA = { dir: 2.6, esq: -8.03, alto: 7.25 };    // onde fica a luz do poste: um de cada lado, alternados
export const LUZ = `
uniform vec3 uOlho, uSol; uniform float uHora, uFarol;
uniform vec4 uVan;                          // a frente da van: x, z, e para onde ela aponta (seno, cosseno)
uniform float uLamp[${POSTES}], uLampDe;    // quanto acende cada poste. Positivo, o da direita; negativo, o da esquerda; 0, apagado
uniform vec4 uGiros[3];                     // giroflex por perto: x, z, forca, para onde o vermelho aponta agora
vec3 ceuCor(vec3 d){ float h=clamp(d.y,-.05,1.);
  vec3 n=mix(vec3(.036,.019,.070),vec3(.013,.009,.036),smoothstep(0.,.30,h));
  if(uHora>=1.) return n;
  float s=max(dot(d,uSol),0.);
  vec3 t=mix(vec3(1.05,.43,.20),vec3(.62,.16,.23),smoothstep(0.,.16,h));
  t=mix(t,vec3(.25,.085,.24),smoothstep(.12,.42,h)); t=mix(t,vec3(.085,.04,.15),smoothstep(.35,.95,h));
  float s2=s*s,s4=s2*s2,s8=s4*s4; t+=vec3(1.5,.62,.20)*(s8*s4*s2*.55)+vec3(1.2,.42,.16)*(s2*s*.20);
  return mix(t,n,uHora);
}
vec3 nevoa(vec3 c,vec3 p) {
  vec3 v=p-uOlho;
  float d=length(v);
  float k=1.-exp(-pow(d*mix(.0085,.0062,uHora),1.25));
  // de noite o longe some no escuro, e nao numa claridade
  if(uHora>=1.) return mix(c,vec3(.0075,.0045,.0155),k);
  vec3 dir=v/d;
  vec3 f=mix(ceuCor(normalize(vec3(dir.x,max(dir.y,.015),dir.z)))*.80,vec3(.0075,.0045,.0155),uHora);
  return mix(c,f,k);
}
float h11(float x){ return fract(sin(x*127.1)*43758.5453); } float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float v2(vec2 p) {
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);
}
// quanto acende o poste que manda neste pedaco da rua
float lampada(float z){ return uLamp[int(clamp(round(-z/${PASSO_POSTE}.)-uLampDe,0.,${POSTES - 1}.))]; }
// o facho do farol: 0 a 1. Abre com a distancia, tem a borda marcada, alcanca uns 50 m e acaba perto dos 70
float facho(vec3 p) {
  vec2 v=p.xz-uVan.xy;
  float f=v.x*uVan.z-v.y*uVan.w, s=v.x*uVan.w+v.y*uVan.z;
  if(f<=0.||f>72.) return 0.;
  // mais forte no meio, com um degrau na beira
  float a=max((p.y-.80)/(.40+f*.085),0.), e=abs(s)/(1.35+f*.205);
  return ((1.-smoothstep(.70,1.05,e))*.62+.38*exp(-e*e*3.2))*exp(-a*a*1.1)*smoothstep(.3,4.,f)*(1.-smoothstep(38.,72.,f))/(1.+f*f*.00062);
}
// o que chega de luz (dif) e o que a superficie devolve de brilho (esp)
void iluminaPartes(vec3 p,vec3 n,float ao,out vec3 L,out vec3 E){
  vec3 v=normalize(uOlho-p);
  float dia=1.-uHora, nv=1.-max(dot(n,v),0.), f=nv*nv; f*=f;
  L=mix(vec3(.0085,.0055,.0135),vec3(.013,.0095,.030),n.y*.5+.5)*(1.-dia);
  E=vec3(0.);
  if(dia>0.) {
    L+=mix(vec3(.22,.10,.13),vec3(.34,.17,.42),n.y*.5+.5)*dia;
    float fr=max(dot(n,vec3(0.,.2425,-.9701))*.5+.5,0.);
    L+=(vec3(1.10,.42,.25)*fr*fr*.85+vec3(.30,.20,.42)*max(dot(n,vec3(-.3904,.4880,.7807)),0.)+vec3(2.6,1.05,.42)*max(dot(n,uSol),0.))*dia;
    vec3 hs=normalize(uSol+v); E+=vec3(3.,1.3,.5)*dia*pow(max(dot(n,hs),0.),60.)*.8;
    L+=vec3(1.25,.50,.24)*dia*nv*nv*nv*max(dot(-v,uSol)*.5+.5,0.)*.50*(n.y*.35+.65);
  }
  if(dia>0.) { vec3 r=reflect(-v,n); E+=ceuCor(normalize(vec3(r.x,abs(r.y)+.02,r.z)))*(f*.55+.035)*ao; }
  else E=vec3(.032,.017,.062)*(f*.55+.035)*ao;
  L*=ao;
  // o poste mais perto. Cada um faz a sua poca, com escuro entre uma e outra
  float a=lampada(p.z);
  if(a!=0.) {
    vec3 q=vec3(a>0.?${LAMPADA.dir}:${LAMPADA.esq},${LAMPADA.alto},round(p.z/${PASSO_POSTE}.)*${PASSO_POSTE}.)-p;
    float d2=dot(q,q); vec3 l=q*inversesqrt(d2);
    float c=max(l.y,0.), beira=1.-smoothstep(5.5,9.,abs(q.z));
    L+=vec3(1.,.57,.24)*abs(a)*beira*ao*((smoothstep(.58,.97,c)*.96+.04*c)*(max(dot(n,l),0.)*.85+.15)/(d2+4.)+.00022);
  }
  // farol da van: na parede e na placa bate de frente; no chao, de raspao
  if(uFarol>0.) L+=vec3(1.,.84,.56)*uFarol*mix(1.6,4.3,uHora)*facho(p)*(max(dot(n,vec3(-uVan.z,.12,uVan.w)),0.)*.95+max(n.y,0.)*.70)*ao;
  // giroflex: o vermelho gira para um lado e o azul para o outro, varrendo a rua
  for(int i=0;i<3;i++) {
    vec4 g=uGiros[i];
    if(g.z<=0.) break;
    vec3 q=vec3(g.x,1.75,g.y)-p;
    float d2=dot(q,q); vec3 l=q*inversesqrt(d2);
    float k=dot(l.xz,vec2(-sin(g.w),cos(g.w))), b=k*k; b*=b;
    L+=(k>0.?vec3(1.,.05,.03):vec3(.04,.17,1.))*g.z*(b+.05)*(max(dot(n,l),0.)*.72+.28)/(d2+58.)*ao;
  }
}
vec3 ilumina(vec3 p,vec3 n,vec3 a,float ao,float brilho){ vec3 L,E; iluminaPartes(p,n,ao,L,E); return a*L+E*brilho; }
`;
// a rua entorta conforme as curvas que vem: desvio de lado a cada 6 m. uCurvaDe: quantos pedacos destes ficam para tras
export const CURVA = `uniform float uCurva[43], uCurvaDe;
float curva(float d) {
  float t=clamp(d/6.+uCurvaDe,0.,41.999);
  int i=int(t);
  return mix(uCurva[i],uCurva[i+1],t-float(i));
}`;
