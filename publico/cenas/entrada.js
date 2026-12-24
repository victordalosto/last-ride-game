// A primeira tela: a van fugindo pela avenida, o letreiro e o que da para jogar. As missoes abrem por cima da mesma rua.
import { pisca, telaCheia } from '../palco/palco.js';
import { criaMissoes } from './missoes.js';
import { BOTAO } from '../trilha.js';

// de tempos em tempos a viatura que vem atras da van perde terreno pela direita, da a volta por tras de quem olha e passa rente:
// entra por um lado da tela e sai pelo outro, e a sirene vai junto, de um ouvido ao outro. [segundo, metros para a direita, metros para a frente]
const VOLTA = [[0, 2.6, 4.4], [9, 2.65, 4.3], [12.5, 3, -5], [15, -.6, -9], [17, -2.7, -6], [18.8, -2.55, 2.6], [20.6, .9, 4.9], [22.4, 2.7, 4.5], [24, 2.6, 4.4]], DURA = VOLTA.at(-1)[0];
export function naVolta(t) {
  const q = t % DURA, i = Math.max(1, VOLTA.findIndex(p => p[0] > q)), n = VOLTA.length - 1, P = k => VOLTA[((k % n) + n) % n], [a, b] = [VOLTA[i - 1], VOLTA[i]], u = (q - a[0]) / (b[0] - a[0]);
  // passa por todos os pontos sem quina: a inclinacao em cada um vem dos vizinhos
  const sobe = (k, c) => { const [v, d] = [P(k - 1), P(k + 1)], tempo = ((d[0] - v[0]) % DURA + DURA) % DURA || DURA; return (d[c] - v[c]) / tempo; };
  return [1, 2].map(c => { const h = b[0] - a[0], m0 = sobe(i - 1, c) * h, m1 = sobe(i, c) * h; return (2 * u ** 3 - 3 * u * u + 1) * a[c] + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * b[c] + (u ** 3 - u * u) * m1; });
}

// uma rua de mentira, so para o fundo: a mesma conta sempre da o mesmo transito
export function visaoDaRua(t) {
  const v = 15, z = 3000 + t * v, carros = [];
  for (let i = 0; i < 9; i++) {
    const w = 10.6, d = (((i * 47.3) - (v - w) * t) % 300 + 300) % 300 - 40; // todos na faixa da esquerda: a do meio e das viaturas
    carros.push({
      id: i,
      tipo: i % 4 === 1 ? 'onibus' : i % 4 === 3 ? 'moto' : 'carro',
      z: z + d + 20, x: -7.1, v: w, cor: (i * .37) % 1, freia: false
    });
  }
  // duas viaturas no encalco: uma tenta emparelhar pela esquerda, e e quando ela esta la na frente que a outra passa rente
  const cola = (id, x, d, m = {}) => ({ id, tipo: 'viatura', x, z: z + d, v, lado: 0, prepara: 0, giro: 0, fora: 0, vida: 1, embora: false, ...m });
  const gira = 2 * Math.PI / DURA, vai = .5 + .5 * Math.cos((t - 19.6) * gira), [dx, dz] = naVolta(t), [antes] = naVolta(t + DURA - .05), [depois] = naVolta(t + .05);
  const viaturas = [cola(91, -3.7 + .2 * Math.sin(t * 2 * gira), 5.4 + 5.5 * vai, { lado: -1, prepara: Math.max(0, vai - .55) * 1.6, giro: .05 * Math.sin((t - 19.6) * gira) }), cola(92, -2.1 + dx, dz, { giro: -Math.atan2((depois - antes) / .1, v) })];
  return {
    tique: t * 60, ceu: .96, luz: { farol: 0 }, policia: { brilho: .8 },
    rua: {
      z, x: -2.1, v, pista: [-8.9, 3.6],
      curvas: [{ id: 1, z: 3260, comp: 90, lado: 1, forca: .5 }, { id: 2, z: 3620, comp: 80, lado: -1, forca: .6 }],
      coisas: [], placas: [], apagados: [], carros, viaturas, caminhao: null, beco: null,
    van: { x: .15 + .5 * Math.sin(t * .23), z: z + 11.5 + 1.2 * Math.sin(t * .31), giro: -.03 * Math.cos(t * .23) } } };
}

const TELA = `<img class="logo" src="/imagens/logo.svg" alt="Última Carona"><div class="botoes">
  <button type="button" data-a="sozinho">Jogar sozinho</button><p>Seis missões, com os três personagens.</p>
  <button type="button" data-a="criar">Criar uma sala</button><p>Para 2 ou 3 pessoas, cada uma no seu computador.</p>
  <button type="button" class="escuro" data-a="treinar">Dois neste computador</button><p>Um dirige no teclado. O outro opera no mouse.</p>
</div><div class="pe"><button type="button" class="leve" data-a="abertura">Ver a abertura</button>${BOTAO}<span class="fone">Clique para ligar o som.</span></div>
<p class="credito">Música: trecho de <a href="https://incompetech.com/music/royalty-free/music.html" target="_blank" rel="noopener">“Chase Pulse”, de Kevin MacLeod</a> (incompetech.com), licença <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener">CC BY 4.0</a>.</p>`;

/**
 * aoFazer: { criar(), treinar(), abertura(), jogar({ missao, lugar, dificil }) }. missoes: abre ja nas missoes, com esta escolhida (true: a ultima).
 * avisoSala: texto que explica por que ainda nao da para criar sala; sem ele, o botao vale
 */
export function criaEntrada({ palco, capa, som, trilha, aoFazer, missoes = null, avisoSala = null }) {
  let rua = null, t = 0, painel = null; const dom = document.createElement('div'); dom.className = 'entrada'; dom.innerHTML = TELA;
  const botao = a => dom.querySelector(`[data-a=${a}]`);
  if (avisoSala) { botao('criar').disabled = true; botao('criar').nextElementSibling.textContent = avisoSala; }
  function abreMissoes(missao) {
    dom.remove(); painel = criaMissoes(capa, { missao, aoJogar: aoFazer.jogar, aoVoltar() { painel.fecha(); painel = null; capa.append(dom); trilha.vai('menu'); botao('sozinho').focus({ preventScroll: true }); } });
    painel.abre(); trilha.vai('missoes'); som.prepara(['abertura/arrancada']);
  }
  // o navegador so deixa tocar depois do primeiro clique. Quem veio da abertura, ou de uma fuga, ja clicou
  som.ligado?.then(() => { dom.querySelector('.fone').textContent = 'Jogue com fone de ouvido.'; });
  dom.onclick = e => {
    const b = e.target.closest('button'), a = b?.dataset.a;
    if (!a) return;
    if (a === 'sozinho') return abreMissoes(null);
    if (a !== 'criar') { b.disabled = true; b.textContent = 'Carregando...'; }
    aoFazer[a]();
  };
  const fundo = {
    desenha(v, ev, vista, dt) {
      const L = palco.hdr.w / 1280, s = v.tique / 60;
      rua.escala = palco.qualidade.rua;
      rua.desenha(v, {
        mundo: vista.mundo, espelho: null,
        corpo: { giro: 0, arfa: -.012, rola: 0, sobe: 1.15 + .05 * Math.sin(s * .7) },
        pisca: pisca(v.tique), dt
      }, 1280 * L, 720 * L);
      palco.comp.comeca(palco.hdr, vista); rua.cola();
      return {};
    },
  };
  return {
    get musica() { return painel ? 'missoes' : 'menu'; },
    async abre() { if (missoes) abreMissoes(missoes === true ? null : missoes); else capa.append(dom); rua = await palco.rua(); },
    quadro(agora, dt) {
      if (!rua) return;
      t += dt; const v = visaoDaRua(t), { x, z, viaturas } = v.rua; trilha.viaturas(viaturas.map(c => [c.x - x, c.z - z])); palco.quadro([{ cena: fundo, v, ev: [], vista: telaCheia }], dt);
    },
    fecha() { dom.remove(); painel?.fecha(); },
    pula(s) { t = s; }, // para fotografar um instante
  };
}
