// O acabamento da imagem aprovada, na placa: brilho em volta das luzes, vinheta e curva de cor. Mesmas contas do pos.py.
import { programa, poe, alvo, liga, desenhaQuadrado, TELA_CHEIA } from './gl.js';

const REDUZ = `in vec2 vUv; uniform sampler2D uT; uniform vec2 uPx; uniform float uCorte; out vec4 o;
void main() {
  vec3 c=vec3(0.);
  for(int i=0;i<4;i++) {
    vec3 k=texture(uT,vUv+(vec2(i&1,i>>1)-.5)*uPx*2.).rgb; c+=uCorte>0.?clamp(k-1.,0.,6.):k;
  }
  o=vec4(c*.25,1.);
}`;
const BORRA = `in vec2 vUv; uniform sampler2D uT; uniform vec2 uPasso; uniform float uS; uniform int uR; out vec4 o;
void main() {
  vec3 c=vec3(0.);
  float t=0.;
  for(int i=-uR;i<=uR;i++) {
    float w=exp(-float(i*i)/(2.*uS*uS)); c+=texture(uT,vUv+uPasso*float(i)).rgb*w; t+=w;
  }
  o=vec4(c/t,1.);
}`;
const JUNTA = 'in vec2 vUv; uniform sampler2D uT, uB; uniform vec2 uPesos; out vec4 o; void main(){ o=vec4(texture(uT,vUv).rgb*uPesos.x+texture(uB,vUv).rgb*uPesos.y,1.); }';
const COR = `in vec2 vUv; uniform sampler2D uT,uA; uniform vec4 uTela,uMundo; uniform vec3 uFlash; uniform float uEscuro, uApaga; out vec4 o;
void main() {
  vec2 k=vec2(vUv.x,1.-vUv.y), t=(uTela.xy+k*uTela.zw)/vec2(1280.,720.), v=(uMundo.xy+k*uMundo.zw)/vec2(1280.,720.)-.5;
  t.y=1.-t.y;
  vec3 c=texture(uT,t).rgb+texture(uA,t).rgb; c*=.82-.697*min(v.x*v.x*1.05+v.y*v.y*.9,1.);
  c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  float l=dot(c,vec3(.3,.59,.11)),e=1.-l; c=l+(c-l)*1.12+e*e*e*vec3(.024,.0096,.0416); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float b=smoothstep(.12,.75,dot(v,v)*2.2); c=mix(c,c*vec3(.30,.18,.34),uEscuro*b);
  vec2 q=vUv-.5;
  float f=max(uFlash.r,max(uFlash.g,uFlash.b));
  c=mix(c,uFlash/max(f,.001)*.62,f*(.10+.80*smoothstep(.05,.42,dot(q,q))));
  c*=1.-uApaga; c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; o=vec4(c,1.); }`;

export function criaFinal(gl) {
  const P = {
    reduz: programa(gl, TELA_CHEIA, REDUZ), borra: programa(gl, TELA_CHEIA, BORRA),
    junta: programa(gl, TELA_CHEIA, JUNTA), cor: programa(gl, TELA_CHEIA, COR)
  };
  let N = null, tam = 0;
  const passa = (pr, de, para, u, outra) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, para.fb); gl.viewport(0, 0, para.w, para.h); gl.useProgram(pr.p);
    liga(gl, 0, de.tex);
    if (outra) liga(gl, 1, outra.tex);
    poe(gl, pr, { uT: 0, uB: 1, ...u }); desenhaQuadrado(gl);
  };
  function monta(w, h) {
    N?.flat().forEach(a => a.some()); tam = w;
    N = [4, 8, 16].map(d => [0, 1].map(() => alvo(gl, Math.ceil(w / d), Math.ceil(h / d))));
  }
  return {
    // cena: alvo com as vistas ja desenhadas. vistas: [{ tela, mundo, flash:[r,g,b], escuro (as beiras), apaga (tudo) }]
    desenha(cena, vistas, largura, altura) {
      if (tam !== cena.w) monta(cena.w, cena.h);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
      // tres borroes do que passa de 1, cada um na metade do tamanho do anterior: 3, 11 e 34 pixels
      let de = cena; N.forEach(([a, b], i) => {
        passa(P.reduz, de, a, { uPx: [1 / de.w, 1 / de.h], uCorte: i ? 0 : 1 });
        const s = [.75, 1.4, 2.1][i] * cena.w / 1280, r = [1, 2, 3][i] + (cena.w > 1500 ? 1 : 0);
        passa(P.borra, a, b, { uPasso: [1 / a.w, 0], uS: s, uR: r }); passa(P.borra, b, a, { uPasso: [0, 1 / a.h], uS: s, uR: r }); de = a;
      });
      passa(P.junta, N[1][0], N[1][1], { uPesos: [.22, .20] }, N[2][0]); passa(P.junta, N[0][0], N[0][1], { uPesos: [.30, 1] }, N[1][1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(P.cor.p); liga(gl, 0, cena.tex);
      liga(gl, 1, N[0][1].tex);
      const k = largura / 1280;
      for (const v of vistas) {
        const [x, y, w, h] = v.tela.map(n => Math.round(n * k));
        gl.viewport(x, altura - y - h, w, h);
        poe(gl, P.cor, {
          uT: 0, uA: 1, uTela: v.tela, uMundo: v.mundo, uFlash: v.flash ?? [0, 0, 0], uEscuro: v.escuro ?? 0,
          uApaga: v.apaga ?? 0
        });
        desenhaQuadrado(gl);
      }
    },
  };
}
