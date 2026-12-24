#version 300 es
// Limpeza de ruido, uma vez por luz, com a mesma conta do pos.py da imagem aprovada, mas na placa de video.
// ETAPA 0 separa a luz da cor da superficie; 1 corta pontos brancos; 2 borra sem passar de um objeto para outro; 3 devolve a cor.
precision highp float; precision highp sampler2D;
uniform sampler2D uL0,uL1,uL2,uL3,uL4,uNd,uAl; uniform int uNivel; uniform float uAmostras;
layout(location=0) out vec4 s0;
layout(location=1) out vec4 s1;
layout(location=2) out vec4 s2;
layout(location=3) out vec4 s3;
layout(location=4) out vec4 s4;
layout(location=5) out vec4 sNd; layout(location=6) out vec4 sAl;
float media(vec3 c){ return (c.r+c.g+c.b)/3.; }
void le(ivec2 p,out vec4 v[5]) {
  v[0]=texelFetch(uL0,p,0); v[1]=texelFetch(uL1,p,0); v[2]=texelFetch(uL2,p,0); v[3]=texelFetch(uL3,p,0);
  v[4]=texelFetch(uL4,p,0);
}
void grava(vec4 v[5]){ s0=v[0]; s1=v[1]; s2=v[2]; s3=v[3]; s4=v[4]; }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy), fim=textureSize(uNd,0)-1; vec4 v[5]; le(p,v); vec4 nd=texelFetch(uNd,p,0), al=texelFetch(uAl,p,0);
  sNd=nd; sAl=al;
#if ETAPA==0
  float n=v[0].a; float k=n>0.?1./n:0.; al*=k; nd*=k; vec3 a=clamp(al.rgb,.03,1.);
  for(int i=0;i<5;i++) v[i]*=k; for(int i=0;i<5;i++) v[i].rgb/=a;
  v[0].a=n/uAmostras; sNd=vec4(nd.xyz/max(length(nd.xyz),1e-4),nd.w); sAl=vec4(a,al.a);
#elif ETAPA==1
  float m1[5],m2[5]; for(int i=0;i<5;i++){ m1[i]=0.; m2[i]=0.; }
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; vec4 w[5]; le(clamp(p+ivec2(x,y),ivec2(0),fim),w);
    for(int i=0;i<5;i++){ float l=media(w[i].rgb); if(l>m1[i]){ m2[i]=m1[i]; m1[i]=l; } else m2[i]=max(m2[i],l); } }
  for(int i=0;i<5;i++){ float l=media(v[i].rgb); v[i].rgb*=min(1.,(m2[i]*1.25+.02)/max(l,1e-6)); }
#elif ETAPA==2
  float ker[3]=float[3](6./16.,4./16.,1./16.); vec3 soma[5]; float peso[5], l0[5];
  for(int i=0;i<5;i++){ soma[i]=vec3(0); peso[i]=0.; l0[i]=log(1.+media(v[i].rgb)); }
  int passo=1<<uNivel;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++) {
    ivec2 q=clamp(p+ivec2(x,y)*passo,ivec2(0),fim);
    vec4 w[5]; le(q,w);
    float cob=w[0].a;
    if(cob<=0.) continue;
    vec4 qn=texelFetch(uNd,q,0); float qi=texelFetch(uAl,q,0).a;
    float g=ker[abs(x)]*ker[abs(y)]*cob*pow(max(dot(qn.xyz,nd.xyz),0.),48.)*exp(-abs(qn.w-nd.w)/(nd.w*.012*float(passo)+.006))*exp(-abs(qi-al.a)*6.);
    for(int i=0;i<5;i++){ float k=g*exp(-abs(log(1.+media(w[i].rgb))-l0[i])/(.352/float(uNivel+1))); soma[i]+=w[i].rgb*k; peso[i]+=k; } }
  for(int i=0;i<5;i++) if(peso[i]>1e-6) v[i].rgb=soma[i]/peso[i];
#else
  for(int i=0;i<5;i++) v[i].rgb*=al.rgb;
#endif
  grava(v);
}
