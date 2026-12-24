// A seta do mouse na ferida, por cima de tudo. A lamina pesa e a van arrasta a mao: a ponta da ferramenta nem sempre esta onde o
// mouse esta, e sem ver a seta quem opera mira as cegas.
import { programa } from './gl.js';
import { VERT } from './compositor.js';

// o desenho em pixels, a partir da ponta
const CANTOS = [[0, 0], [0, 27], [6.4, 21], [11, 31], [16, 28.8], [11.6, 19], [20, 19]], LINHA = 3.2;
const SETA = `in vec2 vP; out vec4 o; uniform vec2 uPonta; uniform vec3 uCor; uniform float uOpaco;
const vec2 C[${CANTOS.length}]=vec2[](${CANTOS.map(c => `vec2(${c.map(v => v.toFixed(2)).join()})`).join()});
// a distancia ate a beira do desenho. Negativa, dentro dele
float beira(vec2 p) {
  float d=1e5, s=1.;
  for(int i=0,j=${CANTOS.length - 1};i<${CANTOS.length};j=i,i++) {
    vec2 e=C[j]-C[i], w=p-C[i], b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b));
    bvec3 k=bvec3(p.y>=C[i].y,p.y<C[j].y,e.x*w.y>e.y*w.x); if(all(k)||all(not(k))) s=-s;
  }
  return s*sqrt(d);
}
void main() {
  vec2 p=vP-uPonta; float d=beira(p), dentro=smoothstep(.6,-.6,d), tudo=smoothstep(${LINHA.toFixed(1)}+.6,${LINHA.toFixed(1)}-.6,d), sombra=smoothstep(9.,-2.,beira(p-vec2(2.,4.)))*.5;
  o=vec4(mix(vec3(.012,.007,.020),uCor,dentro)*tudo*uOpaco,1.-max(tudo,sombra)*uOpaco);
}`;

export function criaSeta(palco) {
  const p = programa(palco.gl, VERT, SETA);
  return (x, y, cor, opaco = 1) => palco.comp.com(p, [], [x - 12, y - 12, 46, 58], { uPonta: [x, y], uCor: cor, uOpaco: opaco });
}
