// As notas do assalto no ar: cada uma gira solta, com o ar segurando a queda, e some depois de um tempo.
import { criaTelinha } from './palco.js';

function pintaNota({ x, sobe }) {
  x.fillStyle = '#4c8a4c'; x.fillRect(0, 0, 128, 64);
  x.strokeStyle = '#cfe6b8'; x.lineWidth = 4; x.strokeRect(5, 5, 118, 54);
  x.fillStyle = '#cfe6b8'; x.beginPath(); x.ellipse(64, 32, 17, 20, 0, 0, 7); x.fill();
  x.fillStyle = '#3c7440'; x.beginPath(); x.arc(64, 27, 7, 0, 7); x.ellipse(64, 45, 11, 9, 0, 0, 7); x.fill();
  x.fillStyle = '#a9cf95'; for (const q of [17, 97]) x.fillRect(q, 15, 14, 34);
  sobe();
}

export function criaNotas(palco) {
  const face = criaTelinha(palco.gl, 128, 64); pintaNota(face);
  const acaso = () => Math.random() * 2 - 1; let voando = [];
  return {
    limpa() { voando = []; },
    // de onde saem, para onde vao (a velocidade media) e quanto cada uma se espalha em volta dela. dura: segundos no ar
    solta(quantas, de, vai, espalha, dura = 4) {
      for (let i = 0; i < quantas; i++) voando.push({
        p: de.map((q, k) => q + acaso() * (k === 1 ? .11 : .18)), v: vai.map((q, k) => q * (.55 + .8 * Math.random()) + acaso() * espalha[k]),
        giro: [acaso() * 3, acaso() * 3, acaso() * 3], roda: [acaso() * 7, acaso() * 5, acaso() * 7], t: 0, dura: dura * (.7 + .5 * Math.random())
      });
    },
    // chao: a altura em que elas pousam e ficam
    anda(dt, chao = -Infinity) {
      const ar = Math.exp(-1.9 * dt);
      for (const n of voando) {
        n.t += dt; if (n.p[1] <= chao) continue;
        for (let k = 0; k < 3; k++) { n.v[k] *= ar; n.giro[k] += n.roda[k] * dt; }
        n.v[1] -= 2.6 * dt; n.v[0] += Math.sin(n.t * 3.1 + n.roda[0]) * .9 * dt;
        n.p = n.p.map((q, k) => q + n.v[k] * dt);
        if (n.p[1] <= chao) { n.p[1] = chao; n.giro = [Math.PI / 2, n.giro[1], 0]; }
      }
      voando = voando.filter(n => n.t < n.dura);
    },
    // projeta: de um ponto da cena para [px, py, pixels por unidade], negativo se esta atras de quem ve. luz: a cor que bate nelas.
    // larg: meia largura da nota. Com a janela do compositor aberta
    desenha(projeta, luz, larg) {
      for (const n of voando) {
        const [sa, sb, sc] = n.giro.map(Math.sin), [ca, cb, cc] = n.giro.map(Math.cos),
          comprido = [cb * cc, cb * sc, -sb], alto = [sa * sb * cc - ca * sc, sa * sb * sc + ca * cc, sa * cb],
          frente = Math.abs(comprido[0] * alto[1] - comprido[1] * alto[0]),
          cantos = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([i, j]) => projeta(n.p.map((q, k) => q + larg * (comprido[k] * i + .5 * alto[k] * j))));
        if (cantos.some(c => !(c[2] > 0))) continue;
        palco.comp.decalque(face.tex, cantos.map(([x, y]) => [x, y, 1]), {
          pagina: true, cor: luz.map(q => q * (.35 + .75 * frente)), opaco: Math.min(1, (n.dura - n.t) * 3)
        });
      }
    }
  };
}
