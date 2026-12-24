// O que as cinco partes da abertura usam: contas de tempo, a janela da camera, gente em pe, a lanterna e a rua ao vivo.
import { criaClima } from '../../palco/clima.js';
import { criaNotas } from '../../palco/notas.js';
import { pisca } from '../../palco/palco.js';
import { programa, poe, desenhaQuadrado } from '../../palco/gl.js';

export const prende = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), macio = x => { x = prende(x); return x * x * (3 - 2 * x); };
export const entre = (t, a, b) => prende((t - a) / (b - a)), vai = (t, a, b) => macio(entre(t, a, b));      // de 0 a 1 enquanto t vai de a ate b
export const mistura = (a, b, k) => a + (b - a) * k, vezes = (cor, k) => cor.map(q => q * k);
export const depois = (lista, t, dura) => lista.reduce((m, q) => t >= q ? Math.max(m, 1 - (t - q) / dura) : m, 0);  // 1 em cada instante da lista, e some
export const RUBRO = [1, .07, .035];
export const PASSADA = 2.6, METRO = 154;                                    // metros de um ciclo de corrida, e pixels por metro na imagem das pessoas
export const passo = (metros, fase = 0) => 1 + ((Math.floor(metros / PASSADA * 8 + fase) % 8) + 8) % 8;     // de 1 a 8

// so escurece o que ja esta desenhado. A lanterna deixa claro um redondo e apaga o resto; a sombra apaga um redondo
const TELA_V = `in vec2 aP; uniform vec4 uMundo; out vec2 vP;
void main(){ vP=uMundo.xy+aP*uMundo.zw; gl_Position=vec4((aP*2.-1.)*vec2(1.,-1.),0.,1.); }`;
const ESCURO_F = `in vec2 vP; uniform vec4 uOnde; uniform vec3 uQuanto; out vec4 o;
void main(){ float d=length((vP-uOnde.xy)/uOnde.zw); o=vec4(0.,0.,0.,mix(uQuanto.y,uQuanto.x,smoothstep(uQuanto.z,1.,d))); }`;
// um risco aceso de um ponto a outro: a brasa que voa
const RISCO_V = `in vec2 aP; uniform vec4 uMundo, uPontas; uniform float uLargo; out vec2 vP;
void main(){
  vP=aP*2.-1.; vec2 d=uPontas.zw-uPontas.xy, n=normalize(vec2(-d.y,d.x)+1e-5), p=mix(uPontas.xy,uPontas.zw,aP.x)+n*uLargo*vP.y;
  gl_Position=vec4(((p-uMundo.xy)/uMundo.zw*2.-1.)*vec2(1.,-1.),0.,1.);
}`;
const RISCO_F = `in vec2 vP; uniform vec3 uCor; out vec4 o;
void main(){ float a=(1.-vP.y*vP.y)*smoothstep(-1.,.7,vP.x)*smoothstep(1.,.86,vP.x); o=vec4(uCor*a*a,1.); }`;

const Z = 3000;                                                             // onde a rua da abertura fica. As partes contam a partir daqui
const VAZIA = {
  z: Z, x: 0, v: 0, pista: [-8.9, 3.6], curvas: [], coisas: [], placas: [], apagados: [], carros: [], viaturas: [],
  caminhao: null, beco: null, posto: null
};
/** Uma viatura em (x, z), na rua da abertura. */
export const viatura = (id, x, z, giro = 0, mais = {}) => ({
  id, tipo: 'viatura', x, z: Z + z, giro, v: 0, lado: 0, prepara: 0, fora: 0, vida: 1, embora: false, ...mais
});

export async function criaOficina(palco) {
  const { gl, comp } = palco, escuro = programa(gl, TELA_V, ESCURO_F), risco = programa(gl, RISCO_V, RISCO_F), rua = await palco.rua();
  const pinta = (p, valores) => {
    gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); poe(gl, p, valores); desenhaQuadrado(gl);
  };
  return {
    comp, clima: criaClima(gl), notas: criaNotas(palco),
    comeca(vista, mundo) { comp.comeca(palco.hdr, { ...vista, mundo }); },
    // redondo: [x, y, raio de lado, raio de alto]. fora e dentro: quanto fica da luz. cheio: ate que parte do raio vale o de dentro
    escurece(redondo, fora, dentro, cheio, mundo) { pinta(escuro, { uMundo: mundo, uOnde: redondo, uQuanto: [fora, dentro, cheio] }); },
    risca(de, ate, largo, cor, mundo) { pinta(risco, { uMundo: mundo, uPontas: [...de, ...ate], uLargo: largo, uCor: cor }); },
    // o pedaco da cena de 1280 x 720 em volta de (x, y). perto: 1 mostra tudo, 2 a metade. treme: em pixels. s: segundos
    janela(x, y, perto, treme, s) {
      const w = 1280 / perto, h = 720 / perto;
      return [
        prende(x - w / 2 + treme * Math.sin(s * 37.8), 0, 1280 - w), prende(y - h / 2 + treme * Math.cos(s * 47.4), 0, 720 - h), w, h
      ];
    },
    // alguem com os pes em (x, y). escala: 1 e o tamanho natural. luz: lampada, da esquerda, da direita, geral, quente. vira: -1 olha para a esquerda
    pessoa(folha, pose, x, y, escala, luz, { vira = 1, opaco = 1 } = {}) {
      const nome = 'abertura/' + folha, [a, esquerda, direita, d, e] = luz;
      comp.camada(nome, {
        pesos: vira < 0 ? [a, direita, esquerda, d, e] : luz, quadro: Math.max(0, comp.imagem(nome).nomes.indexOf(pose)),
        pivo: [640, 550], anda: [x - 640, y - 550], escala, m: [vira, 0, 0, 1], opaco
      });
    },
    // ate que ponto da tela se desenha, contando da esquerda e de cima, em pixels da cena. Sem nada, a tela toda
    recorta(direita, alto, mundo) {
      const { w, h } = palco.hdr, px = direita === undefined ? w : Math.round((direita - mundo[0]) / mundo[2] * w),
        py = alto === undefined ? h : Math.round(h * (1 - (alto - mundo[1]) / mundo[3]));
      gl.scissor(0, 0, Math.max(0, px), Math.max(0, py));
    },

    // ---------- a rua de verdade, de noite. x, altura e z em metros, a partir de Z ----------
    // sombras: [[x, z]] de quem esta em pe. brilhos: [{ x, y, z, raio, cor }]
    rua(vista, mundo, s, dt, { olho, giro, arfa, lente, van, viaturas, sombras = [], brilhos = [] }) {
      const L = palco.hdr.w / 1280, { qualidade } = palco;
      rua.escala = qualidade.rua * (qualidade.fraca ? .92 : 1);
      rua.desenha({
        tique: s * 60, ceu: 1, luz: { farol: 1, maca: 1 }, policia: { brilho: 1 }, rua: { ...VAZIA, van: { ...van, z: Z + van.z }, viaturas }
      }, {
        mundo, espelho: null, corpo: { giro, arfa, rola: 0 }, livre: { olho: [olho[0], olho[1], Z + olho[2]], lente }, pisca: pisca(s * 60), dt,
        sombras: sombras.map(([x, z]) => [x, Z + z, 1.15, .8]), brilhos: brilhos.map(b => ({ ...b, z: Z + b.z }))
      }, vista.tela[2] * L, vista.tela[3] * L);
      comp.comeca(palco.hdr, { ...vista, mundo }); rua.cola();
    },
    naTela: ([x, y, z]) => rua.naTela([x, y, Z + z]),
    solta(o) { rua.solta({ ...o, z: Z + o.z }); },
    traz: nome => rua.traz(nome),
    fecha() { for (const p of [escuro, risco]) gl.deleteProgram(p.p); }
  };
}
