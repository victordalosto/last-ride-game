// Endereco com ?medir: 20 segundos de rua e 10 de cirurgia, para saber como o jogo roda neste computador. O resultado se
// copia com um botao. Mede duas coisas, porque sao causas diferentes: de quanto em quanto tempo o navegador pede um quadro, e
// quanto a placa leva para desenhar um
import { criaTreino } from '../rede.js';
import { criaVolante } from './volante.js';
import { criaCirurgia } from './cirurgia.js';
import { telaCheia } from '../palco/palco.js';

const PARTES = [['A rua', 20, 'volante'], ['A cirurgia', 10, 'ferida']], ESQUENTA = 1.5, AMOSTRA = 15,
  PARADO = { dir: 0, acel: 0, anda: 0, segura: false, esq: true, dirMao: false, mira: [640, 480] };
const br = n => n.toFixed(1).replace('.', ','), meio = L => [...L].sort((a, b) => a - b)[L.length >> 1] ?? 0;

// partes: [{ media, tipico, pior, custo }], em ms. custo: o que a placa leva por quadro. Devolve o que dizer
export function veredito(partes) {
  const mal = Math.max(...partes.map(p => p.media)), susto = Math.max(...partes.map(p => p.pior)), custo = Math.max(...partes.map(p => p.custo));
  // a placa sobra e mesmo assim os quadros demoram: quem segura e o navegador
  if (mal > 18 && custo < 12 && custo < mal * .55) return {
    titulo: `O navegador está segurando em ${Math.round(1000 / Math.max(...partes.map(p => p.tipico)))} quadros por segundo.`,
    texto: 'A placa de vídeo dá conta do jogo. Tire o computador e o navegador da economia de energia, ligue na tomada e meça de novo.'
  };
  if (mal < 18 && susto < 40) return { titulo: 'Roda liso.', texto: '' };
  if (mal < 28) return { titulo: 'Dá para jogar.', texto: 'Alguns quadros atrasam. Feche outros programas antes de jogar.' };
  return { titulo: 'Vai ficar pesado.', texto: 'A placa de vídeo não dá conta de desenhar no tempo.' };
}

// ritmo: menos de 1 encurta a medida, para o teste
export function criaTelaDeMedir({ palco, capa, aoSair, ritmo = 1 }) {
  const treino = criaTreino({ semente: 5 }), dom = document.createElement('div'), tempos = PARTES.map(() => []), custos = PARTES.map(() => []),
    { gl } = palco, px = new Uint8Array(4), acabou = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let cenas = null, i = 0, t = 0, antes = null, morno = 0, quadros = 0, pronto = false;
  dom.className = 'cartao medindo';
  const diz = texto => { if (dom.textContent !== texto) dom.textContent = texto; };
  function resultado() {
    const R = tempos.map((L, i) => {
      const o = [...L].sort((a, b) => a - b);
      return { media: L.reduce((s, x) => s + x, 0) / L.length, tipico: meio(L), pior: o[Math.floor(o.length * .99)], custo: meio(custos[i]) };
    }), { titulo, texto } = veredito(R);
    const linhas = [
      ...PARTES.map(([nome], i) => `${nome}: ${Math.round(1000 / R[i].media)} quadros por segundo, um a cada ${br(R[i].media)} ms (pior 1%: ${br(R[i].pior)}). A placa leva ${br(R[i].custo)} ms`),
      `Placa de vídeo: ${palco.qualidade.placa}`,
      `Resolução: ${palco.hdr.w} x ${palco.hdr.h}, rua a ${Math.round(palco.qualidade.rua * 100)}%`
    ];
    dom.className = 'cartao resultado medida';
    dom.innerHTML = '<h2></h2><p></p><pre></pre><div class="linha"><button type="button" data-a="copia">Copiar</button><button type="button" class="escuro" data-a="sai">Voltar</button></div>';
    dom.querySelector('h2').textContent = titulo; dom.querySelector('p').textContent = texto; dom.querySelector('pre').textContent = linhas.join('\n');
    dom.onclick = async e => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'sai') aoSair();
      if (a === 'copia') {
        await navigator.clipboard?.writeText(['Última Carona, teste de desempenho', titulo, ...linhas].join('\n')).catch(() => {});
        e.target.textContent = 'Copiado!';
      }
    };
  }
  // escondida ou coberta, a pagina nao conta: para o relogio, e ao voltar esquenta de novo
  const some = () => { antes = null; morno = 0; };
  return {
    get tempos() { return tempos; }, get custos() { return custos; },
    async abre() {
      cenas = { volante: await criaVolante(palco, 'moto'), ferida: await criaCirurgia(palco) };
      document.addEventListener('visibilitychange', some); capa.append(dom);
    },
    quadro(agora, dt) {
      const ms = antes === null ? 0 : agora - antes, [, segundos, qual] = PARTES[i], dura = segundos * ritmo;
      antes = agora;
      const s = agora / 1000, dir = Math.sin(s * .9) > .7 ? 1 : Math.sin(s * .9) < -.7 ? -1 : 0, q = treino.quadro(agora, { ...PARADO, dir })[qual],
        desenha = () => palco.quadro([{ cena: cenas[qual], v: q.v, ev: q.ev, vista: telaCheia }], dt);
      // de vez em quando, espera a placa acabar o que devia e cronometra um quadro do comeco ao fim
      const conta = !pronto && !document.hidden && morno > ESQUENTA, cronometra = conta && ++quadros % AMOSTRA === 0;
      if (cronometra) acabou();
      const inicio = performance.now();
      desenha();
      if (cronometra) { acabou(); custos[i].push(performance.now() - inicio); }
      if (pronto || document.hidden) return;
      morno += ms / 1000;
      if (!conta) return diz('Medindo. Deixe esta janela na frente.');
      tempos[i].push(ms); t += ms / 1000;
      diz(`Medindo. Faltam ${Math.ceil(PARTES.slice(i).reduce((s, p) => s + p[1] * ritmo, 0) - t)} segundos. Deixe esta janela na frente.`);
      if (t < dura) return;
      t = 0; morno = 0;
      if (++i === PARTES.length) { i--; pronto = true; resultado(); }
    },
    fecha() { document.removeEventListener('visibilitychange', some); dom.remove(); },
  };
}
