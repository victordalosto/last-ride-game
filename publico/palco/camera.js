// As cameras das cenas calculadas antes: levam um ponto da cena para a tela de 1280 x 720 e de volta.
const soma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = a => { const l = Math.hypot(...a); return a.map(v => v / l); };

export function camera({ olho, alvo, lente, rolo = 0, centro = [640, 360] }) {
  const f = norma(soma(alvo, olho, -1)), r = norma(cruz(f, [0, 1, 0])), c = cruz(r, f), co = Math.cos(rolo), se = Math.sin(rolo);
  const dir = soma(r.map(v => v * co), c, se), cima = soma(c.map(v => v * co), r, -se);
  return {
    // devolve x e y na tela, e z, a distancia ao longo do olhar
    projeta(p) {
      const v = soma(p, olho, -1), z = esc(v, f);
      return [centro[0] + 360 * lente * esc(v, dir) / z, centro[1] - 360 * lente * esc(v, cima) / z, z];
    },
    // para achar, na placa, a que distancia um ponto de altura conhecida esta: [x, y, z do olhar na vertical, altura do olho]
    raio: [dir[1], cima[1], f[1] * lente, olho[1]], lente,
  };
}
