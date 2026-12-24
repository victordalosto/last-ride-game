// O rosto do amigo na maca, de perto, para a abertura. Entra duas vezes na lista: antes de cena.glsl, tira a camera dela da frente; depois,
// poe a sua. Assim a mesa da cirurgia continua uma so.
#ifndef ROSTO_JA_VEIO
#define ROSTO_JA_VEIO
#define camera cameraDaMesa
#else
#undef camera
void camera(vec2 uv,out vec3 ro,out vec3 rd){
  ro=vec3(-1.18,1.92,.42); vec3 ta=vec3(.06,.96,-1.32); vec3 f=normalize(ta-ro),rr=normalize(cross(f,vec3(0,1,0))),up=cross(rr,f);
  float rolo=-.10; vec3 r2=rr*cos(rolo)+up*sin(rolo),u2=up*cos(rolo)-rr*sin(rolo);
  rd=normalize(f*2.35+r2*uv.x+u2*uv.y);
  vec3 pf=ro+rd*2.05/dot(rd,f);
  float la=6.2831853*rnd(),lr=.014*sqrt(rnd());
  vec3 lo=(r2*cos(la)+u2*sin(la))*lr; ro+=lo; rd=normalize(pf-ro);
}
#endif
