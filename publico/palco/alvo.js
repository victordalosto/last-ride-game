// A moldura em volta do que se tem de acertar: tracejada e apagada enquanto nao da para alcancar, quatro cantos firmes quando da.
import { programa } from './gl.js';
import { VERT } from './compositor.js';

const ALVO = `in vec2 vP; out vec4 o; uniform vec4 uCaixa; uniform vec3 uCor; uniform float uOpaco, uFirme, uEnche;
float beira(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main() {
  vec2 p=vP-uCaixa.xy, b=uCaixa.zw, a=b-abs(p); float d=beira(p,b,12.), L=min(b.x,b.y)*.62;
  float canto=smoothstep(L+1.,L-1.,max(a.x,a.y)), traco=smoothstep(.42,.50,abs(fract((abs(p.x)-abs(p.y))/19.)-.5)*2.);
  float quais=mix(traco,canto,uFirme), grosso=mix(1.7,3.6,uFirme), linha=smoothstep(grosso+.7,grosso-.7,abs(d))*quais, borda=smoothstep(grosso+4.2,grosso+2.2,abs(d))*quais;
  float dentro=smoothstep(1.,-1.,d)*uEnche;
  o=vec4((uCor*linha+uCor*dentro*(1.-borda))*uOpaco,1.-max(borda*.9,dentro*.5)*uOpaco);
}`;

export function criaAlvo(palco) {
  const p = programa(palco.gl, VERT, ALVO);
  /** firme: 0 tracejada, 1 os cantos. enche: quanto ela brilha por dentro. */
  return (x, y, l, a, { cor, opaco = 1, firme = 1, enche = 0 }) => {
    if (opaco > 0) palco.comp.com(p, [], [x - l - 12, y - a - 12, 2 * l + 24, 2 * a + 24], { uCaixa: [x, y, l, a], uCor: cor, uOpaco: opaco, uFirme: firme, uEnche: enche });
  };
}
