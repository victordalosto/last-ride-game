// O treino num computador so: a rua a esquerda, no teclado; a ferida a direita, no mouse. As regras rodam aqui mesmo.
import { criaTreino } from '../rede.js';
import { criaVolante } from './volante.js';
import { criaCirurgia } from './cirurgia.js';
import { criaLicoes } from './licoes.js';
import { tecla } from '../dicas.js';

const RUA = { tela: [0, 0, 640, 720], mundo: [290, 0, 640, 720] }, FERIDA = { tela: [640, 0, 640, 720], mundo: [320, 0, 640, 720] };
const tempo = s => s < 60 ? `${Math.floor(s)} s` : `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
// de um ponto da cena para a tela dividida. As dicas de quem dirige sao da metade da rua
export const daRua = id => id.startsWith('traz-') || id === 'desvia',
  para = ([x, y], onde, id) => { const { tela, mundo } = daRua(id) ? RUA : FERIDA; return [Math.max(tela[0] + 150, Math.min(tela[0] + 490, x - mundo[0] + tela[0])), y]; };

export function criaTelaDoTreino({ palco, capa, entrada, som, aoSair, semente }) {
  const treino = criaTreino(semente === undefined ? {} : { semente }), licoes = criaLicoes(capa, { para });
  let volante = null, ferida = null, ultimo = null, quadros = 0, ligado = true;
  const cria = (classe, html = '') => { const d = document.createElement('div'); d.className = classe; d.innerHTML = html; return d; };
  const meio = cria('meio'), placar = cria('placar', '<b></b>'),
    marcas = cria('marcas', '<span></span><span></span>'), frase = cria('frase some'), sair = cria('');
  sair.innerHTML = '<button type="button" class="escuro sair">Sair</button>';
  const [relogio] = placar.children, [rodada, melhor] = marcas.children;
  let cartao = null, fase = 0, feitas = 1, acabou = 0;

  function resultado(t) {
    const recorde = treino.melhor === null || t <= treino.melhor + 1e-6;
    cartao = cria('cartao resultado', `<h2>Operado em ${tempo(t)}</h2><p>${recorde
      ? 'É o seu melhor tempo.'
      : `O seu melhor tempo é ${tempo(treino.melhor)}.`}</p><div class="linha"><button type="button" data-a="denovo">De novo ${tecla('Enter')}</button><button type="button" class="leve" data-a="dicas">Mostrar as dicas</button></div>`);
    cartao.querySelector('[data-a=denovo]').onclick = denovo;
    cartao.querySelector('[data-a=dicas]').onclick = e => {
      licoes.dicas.esquece(); e.target.textContent = 'Dicas ligadas'; e.target.disabled = true;
    };
    capa.append(cartao); capa.parentElement.classList.remove('jogando');
  }
  function denovo() {
    cartao?.remove(); cartao = null; treino.denovo(); entrada.solta(); abreRodada(++feitas);
    capa.parentElement.classList.add('jogando');
  }
  const FRASES = { 1: 'Corte, tire a bala, costure.', 2: 'Agora tem lombada.', 3: 'Agora a polícia bate.' };
  function abreRodada(n) { fase = 0; frase.textContent = FRASES[n] ?? FRASES[1]; frase.classList.remove('some'); }
  const aoTeclar = c => { if (!ligado) return; if (c === 'Enter') cartao?.querySelector('[data-a=denovo]').click(); if (c === 'Escape') sair.firstChild.click(); };

  return {
    parte: true, treino, get quadros() { return quadros; }, get ultimo() { return ultimo; }, esquece: () => licoes.dicas.esquece(),
    async abre() {
      [volante, ferida] = await Promise.all([criaVolante(palco, 'moto', { treino: true }), criaCirurgia(palco)]);
      capa.append(meio, placar, marcas, frase, sair); capa.classList.add('treinando'); capa.parentElement.classList.add('jogando');
      sair.firstChild.onclick = aoSair; entrada.ativa(true); entrada.treino?.(true);
      entrada.aoAgir(a => ligado && a.a === 'fecha' && treino.acao(a)); // aqui ninguem sai do lugar nem abre o manual: so o clique da pinca vale
      entrada.aoTeclar(aoTeclar); abreRodada(1);
    },
    quadro(agora, dt) {
      const teclas = entrada.le();
      teclas.mira = [teclas.mira[0] - FERIDA.tela[0] + FERIDA.mundo[0], teclas.mira[1]];
      if (cartao) Object.assign(teclas, { esq: true, dirMao: false });
      const q = treino.quadro(agora, teclas); entrada.segue(q.ferida.v); som.quadro(q.som.v, q.som.ev); ultimo = q; quadros++;
      palco.quadro([{ cena: volante, ...q.volante, vista: RUA }, { cena: ferida, ...q.ferida, vista: { ...FERIDA, mouse: cartao ? null : teclas.mira } }], dt);
      const T = q.ferida.v.treino;
      fase += dt;
      if (fase > 3.2) frase.classList.add('some');
      const s = Math.floor(T.tempo), txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (relogio.textContent !== txt) relogio.textContent = txt;
      const r = `Rodada ${T.rodada}`, m = treino.melhor ? `Melhor: ${tempo(treino.melhor)}` : '';
      if (rodada.textContent !== r) rodada.textContent = r;
      if (melhor.textContent !== m) melhor.textContent = m;
      const { v, ev } = q.ferida, juntas = { ...v, rua: q.volante.v.rua, eu: { ...v.eu, func: 'treino' } };
      licoes.quadro(juntas, ev, 'treino', teclas, !cartao && !T.tirou, dt);
      if (T.tirou && !cartao && (acabou += dt) > 1.4) { acabou = 0; resultado(T.tempo); }
    },
    fecha() {
      ligado = false; entrada.ativa(false); licoes.fecha(); som.cala();
      for (const d of [meio, placar, marcas, frase, sair, cartao]) d?.remove();
      capa.classList.remove('treinando'); capa.parentElement.classList.remove('jogando');
    },
  };
}
