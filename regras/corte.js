// A linha de caneta por onde o bisturi passa, da esquerda para a direita de quem opera.
import { LAMINA } from './numeros.js';
import { faixa } from './sorteio.js';

// três desenhos: uma onda, uma onda e meia, e uma curva só. t: de 0 a 1, de uma ponta à outra
const DESENHOS = [t => Math.sin(2 * Math.PI * t), t => Math.sin(3 * Math.PI * t), t => Math.sin(Math.PI * t)];
const mede = pontos => pontos.slice(1).map(([u, w], i) => Math.hypot(u - pontos[i][0], w - pontos[i][1]));
const milesimos = x => Math.round(x * 1000) / 1000;

/** Uma linha sorteada: LAMINA.pontos lugares [u, w], a distâncias iguais entre si. */
export function criaLinha(r) {
  const { ate, onda, pontos } = LAMINA, desenho = DESENHOS[Math.floor(r() * DESENHOS.length)], alta = faixa(r, ...onda) * (r() < 0.5 ? -1 : 1), fino = 1000;
  const cheia = Array.from({ length: fino + 1 }, (_, i) => { const t = i / fino; return [ate * (2 * t - 1), alta * desenho(t)]; }), partes = mede(cheia), total = partes.reduce((s, x) => s + x, 0);
  const linha = [cheia[0]]; let andou = 0;
  partes.forEach((x, i) => { andou += x; if (andou >= linha.length * total / (pontos - 1) && linha.length < pontos - 1) linha.push(cheia[i + 1]); });
  return [...linha, cheia[fino]].map(q => q.map(milesimos));
}

export const comprimento = linha => mede(linha).reduce((s, x) => s + x, 0);

/** O ponto da linha nesta fração dela, de 0 a 1. */
export function pontoEm(linha, feito) {
  const k = Math.max(0, Math.min(1, feito)) * (linha.length - 1), i = Math.min(linha.length - 2, Math.floor(k)), [a, b] = [linha[i], linha[i + 1]];
  return a.map((x, j) => x + (b[j] - x) * (k - i));
}

/** Na altura de u, que fração da linha é ali, e quanto w está acima ou abaixo dela. Antes do começo e depois do fim, vale a ponta. */
export function aoLado(linha, [u, w]) {
  const n = linha.length - 1, x = Math.max(linha[0][0], Math.min(linha[n][0], u)); let i = 0;
  while (i < n - 1 && linha[i + 1][0] < x) i++;
  const [a, b] = [linha[i], linha[i + 1]], k = (x - a[0]) / (b[0] - a[0]);
  return { em: (i + k) / n, fora: w - a[1] - (b[1] - a[1]) * k };
}
