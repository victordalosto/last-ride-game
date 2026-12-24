// O manual: um tablet com a tela trincada, na mao esquerda, por cima da cena em que a pessoa esta.
import { TELA_TABLET } from '../../regras/numeros.js';
import { criaTelinha, mola, pisca } from './palco.js';
import { folhaDeDesenhos, ondeNaFolha } from '../desenhos.js';
import { criaAbelha } from '../cenas/abelha.js';

const L = 1120, A = 650, FONTE = "'Segoe UI', Arial, sans-serif";
// onde ele fica em cada cena: [x do meio, y do meio, tamanho, inclinacao]
const LUGAR = { cirurgia: [430, 268, .93, -.045], volante: [606, 300, 1.16, .012], van: [640, 318, 1.06, -.018] };

export const IMAGENS = prof => ['manual/tablet', 'manual/mao-' + prof];

// qual dos desenhos esta embaixo do mouse, ou -1
function embaixo([x, y], onde) {
  const { em, cada, meia } = TELA_TABLET[onde] ?? TELA_TABLET.van, i = Math.round((x - em[0]) / cada[0]), j = Math.round((y - em[1]) / cada[1]);
  const dentro = Math.abs(x - em[0] - i * cada[0]) <= meia[0] && Math.abs(y - em[1] - j * cada[1]) <= meia[1];
  return dentro && i >= 0 && i < 4 && j >= 0 && j < 2 ? j * 4 + i : -1;
}

export async function criaTablet(palco, prof) {
  const { comp, gl } = palco,
    [folha] = await Promise.all([folhaDeDesenhos(), comp.carrega(IMAGENS(prof))]),
    pagina = criaTelinha(gl, L, A), cantos = comp.imagem('manual/tablet').pontos;
  let escrita = '', sobe = 1, numeros = null, troca = 0;
  const abelha = criaAbelha(comp);
  function escreve(lista, aceso) {
    const chave = lista.map(i => i.des + i.n).join() + aceso;
    if (chave === escrita) return;
    escrita = chave;
    const { x } = pagina, col = 266, x0 = 161;
    x.fillStyle = '#f5ead9'; x.fillRect(0, 0, L, A); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath();
    x.moveTo(330, 0); x.lineTo(520, 0); x.lineTo(250, A); x.lineTo(60, A); x.fill();
    x.fillStyle = '#1d1626'; x.font = `700 46px ${FONTE}`; x.textAlign = 'center';
    x.textBaseline = 'alphabetic'; x.fillText('Aperte do menor para o maior', L / 2, 66);
    x.strokeStyle = '#dccbb8'; x.lineWidth = 3; x.beginPath();
    for (let i = 1; i < 4; i++) { x.moveTo(x0 + col * (i - .5), 96); x.lineTo(x0 + col * (i - .5), A - 24); }
    x.moveTo(30, 368); x.lineTo(L - 30, 368); x.stroke();
    lista.forEach(({ des, n }, i) => {
      const cx = x0 + (i % 4) * col, cy = i < 4 ? 100 : 374, [u, v, w, h] = ondeNaFolha(des);
      if (i === aceso) { x.fillStyle = '#ffd873'; x.beginPath(); x.roundRect(cx - 122, cy - 2, 244, 262, 26); x.fill(); }
      x.drawImage(folha, u * folha.width, v * folha.height, w * folha.width, h * folha.height, cx - 92, cy, 184, 184);
      x.fillStyle = '#c2371f'; x.font = `800 74px ${FONTE}`; x.fillText(String(n), cx, cy + 246);
    });
    // as trincas da tela, por cima
    x.strokeStyle = 'rgba(90,70,104,.55)'; x.lineWidth = 2.4; x.beginPath();
    for (const [a, b, ...r] of [[L, 60, 990, 92, 930, 44, 872, 0], [990, 92, 1012, 176, L, 214], [990, 92, 960, 150]]) {
      x.moveTo(a, b);
      for (let i = 0; i < r.length; i += 2) x.lineTo(r[i], r[i + 1]);
    }
    x.stroke(); pagina.sobe();
  }
  return {
    fecha() { sobe = 1; },
    // com a cena de baixo ja desenhada. mouse: so para quem joga sozinho, que responde clicando. O desenho embaixo dele acende
    desenha(v, onde, vista, dt, mouse) {
      // a ordem trocou: a tela apaga e volta duas vezes, com os numeros novos
      const agora = v.manual?.map(m => m.n).join(); if (numeros && agora && agora !== numeros) troca = 1; numeros = agora ?? numeros; troca = Math.max(0, troca - dt / .7);
      escreve(v.manual ?? [], mouse ? embaixo(mouse, onde) : -1); sobe = mola(sobe, 0, 11, dt);
      const tela = troca > 0 ? .30 + .62 * Math.abs(Math.cos(troca * Math.PI * 2)) ** 2 : 1;
      const s = v.tique / 60, pis = pisca(v.tique), pol = v.policia.brilho, [Fu, Fw] = v.van.forca,
        [cx, cy, k, inc] = LUGAR[onde] ?? LUGAR.van, a = inc + .05 * sobe + .012 * Fu,
        x = cx - 644 + Fw * 6 + 2 * Math.sin(s * 1.3), y = cy - 318 + 520 * sobe + 2 * Math.sin(s * 1.9),
        p = [.30 + .5 * v.luz.maca, .15 + .8 * pol * pis, .15 + .8 * pol * (1 - pis), .85 - .3 * v.ceu, 1];
      comp.comeca(palco.hdr, vista);
      const o = { pesos: p, pivo: [644, 318], anda: [x, y], escala: k, m: [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)] },
        leva = ([px, py]) => {
        const u = (px - 644) * k, w = (py - 318) * k;
        return [644 + x + Math.cos(a) * u - Math.sin(a) * w, 318 + y + Math.sin(a) * u + Math.cos(a) * w, 1];
      };
      // quem dirige apoia o tablet no volante
      comp.camada('manual/tablet', o);
      comp.decalque(pagina.tex, cantos.map(leva), { pagina: true, cor: [.92 * tela, .90 * tela, .88 * tela] });
      if (onde !== 'volante') comp.camada('manual/mao-' + prof, o);
      if (onde !== 'volante') abelha.desenha(v, 'manual', o, p, vista.mundo);
    },
  };
}
