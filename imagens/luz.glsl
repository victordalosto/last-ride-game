// Fim de toda cena: anda pelo desenho, soma cada luz em separado e grava. A cena tem de dar:
//   map, material, LP e LC (as cinco luzes), camera, grupo (que objeto e), luzDe (a que luz pertence o que brilha).
#ifndef LISO
#define LISO .3            // so superficie mais lisa que isto enxerga a bola da luz no rebote; mais aspera vira chuva de pontos
#endif
#ifndef ZERO_SEMPRE        // a luz 0 aparece no rebote ate em superficie fosca. Na cirurgia, sim, para bater com a aprovada
#define ZERO_SEMPRE true
#endif
#ifndef LONGE
#define LONGE 13.
#endif
#ifndef PULA
#define PULA(i,p,w)
#endif
#ifndef VAZIO              // o que a camera ve onde nao ha nada: 0 fica transparente
#define VAZIO 1.
#endif
#ifndef FURO               // materiais que sao buraco para quem olha: o vidro do retrovisor
#define FURO(id) false
#endif
#ifndef FUNDO
#define FUNDO vec3(.050,.034,.075)
#endif
#ifndef TETO               // quanto uma batida indireta pode somar
#define TETO 1.3
#endif

vec3 nor(vec3 p,float t){ float e=.0009*max(1.,t*.45); vec2 k=vec2(1,-1);
  return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x); }
vec2 march(vec3 ro,vec3 rd,float tmax) {
  float t=.01;
  for(int i=0;i<150;i++) {
    vec2 h=map(ro+rd*t);
    if(h.x<.0006*max(1.,t)) return vec2(t,h.y);
    t+=h.x*.88;
    if(t>tmax) break;
  }
  return vec2(-1.,0.);
}
float vis(vec3 ro,vec3 rd,float tmax) {
  float t=.012;
  for(int i=0;i<64;i++) {
    float h=map(ro+rd*t).x;
    if(h<.0007) return 0.;
    t+=max(h*.92,.004);
    if(t>tmax) return 1.;
  }
  return 1.;
}

vec3 cosd(vec3 n) {
  float a=6.2831853*rnd(),z=2.*rnd()-1.;
  vec3 v=vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z);
  return normalize(n+v*.999);
}
vec3 bolha(){ float a=6.2831853*rnd(),z=2.*rnd()-1.; return vec3(sqrt(max(0.,1.-z*z))*vec2(cos(a),sin(a)),z); }

void luz(vec3 p,vec3 n,Mat m,int so,vec3 fa,inout vec3 D[5]){
  for(int i=0;i<5;i++){ float w=1.; if(so>=0){ if(i!=so) continue; w=5.; }
    PULA(i,p,w)
    vec4 q=LP(i); vec3 v=q.xyz+bolha()*q.w-p; float d2=dot(v,v),d=sqrt(d2); v/=d; float nl=dot(n,v);
    vec3 k=vec3(max(nl,0.)); if(m.sss>0.) k+=m.sss*vec3(.34,.10,.06)*smoothstep(-.45,.35,nl)*(1.-max(nl,0.));
    if(k.x<=0.) continue; float s=vis(p+n*.006,v,d-.03); D[i]+=fa*(w*s*k*LC(i)/d2)/PI; } }

void main(){
  ivec2 ip=ivec2(gl_FragCoord.xy); S=uint(ip.x)*1973u+uint(ip.y)*9277u+uint(uFrame)*26699u+1u; rnd(); rnd();
  vec2 j=vec2(rnd(),rnd()); vec2 uv=(gl_FragCoord.xy-.5+j-.5*uRes+uCentro)/uAlt*2.;
  vec3 ro,rd; camera(uv,ro,rd);
  vec3 L[5];
  for(int i=0;i<5;i++) L[i]=vec3(0);
  vec3 T=vec3(1);
  bool esp=true,liso=true;
  vec3 N0=vec3(0),A0=vec3(1),P0=vec3(0);
  float Z0=12.,I0=0.;
  float cob=1.;
  for(int b=0;b<4;b++){
    MK=b==0?uVe:uTem;
    vec2 h=march(ro,rd,LONGE);
    if(b==0&&uAlvo!=0&&(h.x<0.||(grupo(int(h.y+.5))&uAlvo)==0)){ cob=0.; break; }
    if(b==0&&(h.x<0.&&VAZIO<.5||FURO(int(h.y+.5)))){ cob=0.; break; }
    MK=uTem;
    if(esp&&b>0) {
      for(int i=0;i<5;i++) {
        if((i>0||!ZERO_SEMPRE)&&!liso) continue;
        vec4 q=LP(i);
        vec3 oc=ro-q.xyz;
        float B=dot(oc,rd),C=dot(oc,oc)-q.w*q.w,D=B*B-C;
        if(D>0.) {
          float t=-B-sqrt(D);
          if(t>0.&&(h.x<0.||t<h.x)) { L[i]+=T*min(LC(i)/(PI*q.w*q.w),vec3(b==1?7.:2.5)); h.x=-2.; break; }
        }
      }
      if(h.x==-2.) break;
    }
    if(h.x<0.){ L[3]+=T*FUNDO; break; }
    vec3 p=ro+rd*h.x; if(b==0) MK=uVe; vec3 n=nor(p,h.x); MK=uTem; if(dot(n,rd)>0.) n=-n; int id=int(h.y+.5); Mat m=material(p,n,id);
    if(b==0){ N0=n; Z0=h.x; A0=m.a+min(m.em,vec3(1)); I0=h.y; P0=p; } vec3 an[5]; for(int i=0;i<5;i++) an[i]=L[i];
    if(dot(m.em,vec3(1))>0.) {
      int e=luzDe(id);
      if(b==0||esp) L[e]+=T*m.em;
      else if(m.em.g>m.em.b) L[e]+=T*m.em*.25;
      if(!brilhaEReflete(id)) break;
    }
    float c=clamp(dot(n,-rd),0.,1.); float F=m.f0+(1.-m.f0)*pow(1.-c,5.)*(1.-m.ro*.8); float ps=m.me>.5?1.:(m.ro>.75?0.:clamp(F,.0,1.));
    if(rnd()<ps) {
      vec3 rf=reflect(rd,n);
      vec3 g=normalize(rf+bolha()*m.ro*m.ro*.95);
      if(dot(g,n)<0.) g=rf;
      if(m.me>.5) T*=mix(m.a,vec3(1),pow(1.-c,5.));
      rd=g; esp=true; liso=m.ro<LISO;
      if(m.ro>.25){ luz(p,normalize(n+rf*.7),m,b==0?-1:int(rnd()*5.),T*realce(id),L); } }
    else { luz(p,n,m,b==0?-1:int(rnd()*5.),T*m.a*PI*.62,L); T*=m.a; rd=cosd(n); esp=false; }
    if(b>0) for(int i=0;i<5;i++) L[i]=an[i]+min(L[i]-an[i],vec3(TETO)); ro=p+n*.004; if(max(T.x,max(T.y,T.z))<.02) break;
  }
  for(int i=0;i<5;i++){ L[i]=min(L[i],vec3(14.)); if(any(isnan(L[i]))) L[i]=vec3(0); }
  // o alfa de o0 conta as amostras que acertaram; o de o1 a o3 guarda onde o ponto esta
  o0=vec4(L[0],1.)*cob; o1=vec4(L[1],P0.y)*cob; o2=vec4(L[2],P0.x)*cob; o3=vec4(L[3],P0.z)*cob;
  o4=vec4(L[4],cob); oNd=vec4(N0,Z0)*cob; oAl=vec4(A0,I0)*cob;
}
