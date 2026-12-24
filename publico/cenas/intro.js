// A abertura: o assalto que deu certo e a saida que nao deu. Dezoito segundos de imagem e som, com tres frases e o letreiro. Qualquer
// tecla ou clique pula. Aqui ficam o relogio, as frases, os sons e o pular; cada parte se desenha num arquivo de cenas/abertura/.
import { telaCheia } from '../palco/palco.js';
import { criaCalcada } from './abertura/calcada.js';
import { criaCofre } from './abertura/cofre.js';
import { criaCorrida } from './abertura/corrida.js';
import { criaFuga } from './abertura/fuga.js';
import { criaOficina } from './abertura/oficina.js';
import { criaRosto } from './abertura/rosto.js';
import { CORRE, FIM, FOGE, FRASES, LETREIRO, ROSTO, RUA, SONS } from './abertura/tempos.js';
import { arquivosDe } from '../gravacoes.js';
export { SONS };

const IMAGENS = ['cofre', 'porta', 'carga', 'mao', 'corredor', 'bando', 'amigo', 'mala', 'rosto', 'rosto-fraco'].map(n => 'abertura/' + n);
/** As gravações que a abertura toca. Se a rede demora mais que isto, em segundos, ela começa assim mesmo. */
export const GRAVACOES = [...new Set(SONS.flatMap(s => s.nome.includes('/') ? [s.nome] : arquivosDe(s.nome, s.op)))];
const ESPERA_SOM = 4;
const NAO_PULAM = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'AudioVolumeUp', 'AudioVolumeDown', 'AudioVolumeMute']);
// o estilo pesa zero: qualquer regra de estilo.css manda por cima
const TELA = `<style>:where(.abertura){position:absolute;inset:0;overflow:hidden;color:#fff1da}
:where(.abertura .espera){position:absolute;inset:0;background:#0b0611;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
:where(.abertura .espera b){font-size:34px} :where(.abertura .espera span){font-size:18px;opacity:.7}
:where(.abertura .legenda){position:absolute;left:0;right:0;bottom:62px;margin:0;text-align:center;font-size:40px;font-weight:800;opacity:0;transition:opacity .22s;
text-shadow:0 4px 0 var(--tinta,#1a0d22),0 0 5px var(--tinta,#1a0d22),0 0 14px var(--tinta,#1a0d22)}
:where(.abertura .legenda.vem){opacity:1}
:where(.abertura .letreiro){position:absolute;left:50%;top:34px;width:560px;margin-left:-280px;opacity:0;transform:scale(1.12);transition:opacity .16s,transform .5s cubic-bezier(.2,.9,.3,1)}
:where(.abertura .letreiro.vem){opacity:1;transform:none}
:where(.abertura .pula){position:absolute;right:26px;bottom:20px;font-size:15px;opacity:.5}
:where(.abertura [hidden]){display:none}</style>
<p class="legenda" aria-live="polite"></p><img class="letreiro" src="/imagens/logo.svg" alt="Última Carona"><small class="pula">Qualquer tecla pula</small>
<div class="espera" role="status" hidden><b>Carregando...</b><span>Jogue com fone de ouvido.</span></div>`;

/**
 * aoAcabar(): chamada uma vez so, no fim ou quando pulam. Sem clique nenhum na pagina ainda, a tela espera um: antes disso o navegador
 * nao toca som.
 */
export function criaTelaDaAbertura({ palco, capa, som, aoAcabar }) {
  const dom = document.createElement('div'); dom.className = 'abertura'; dom.innerHTML = TELA;
  const [legenda, letreiro, pula, espera] = ['legenda', 'letreiro', 'pula', 'espera'].map(n => dom.querySelector('.' + n));
  let t = 0, antes = null, tocou = 0, oficina = null, partes = [], atual = null;
  let pronta = false, anda = false, parada = false, acabou = false, fechada = false, clicou = false;

  function comeca() { anda = true; espera.hidden = true; pula.hidden = false; som.liga(); }
  function acaba() { if (acabou) return; acabou = true; anda = false; dom.hidden = true; som.corta?.(); aoAcabar(); }
  // o primeiro clique ou tecla comeca, se a tela ainda esta esperando; o seguinte pula
  function mexeu(e) {
    if (acabou || e.repeat || e.ctrlKey || e.metaKey || e.altKey || NAO_PULAM.has(e.key) || /^F\d+$/.test(e.key)) return;
    if (e.type === 'keydown') e.preventDefault();
    if (anda) acaba(); else if (pronta) comeca(); else clicou = true;
  }
  // com a aba escondida a imagem para; o som para junto, senao a trilha acaba sozinha
  const escondeu = () => { if (anda && som.ctx) document.hidden ? som.ctx.suspend() : som.liga(); };

  function toca() {
    for (; tocou < SONS.length && SONS[tocou].t <= t; tocou++) if (t - SONS[tocou].t < .3) som.toca(SONS[tocou].nome, SONS[tocou].op);
  }
  function escreve() {
    const frase = FRASES.find(f => t >= f.de && t < f.ate); if (frase && legenda.textContent !== frase.texto) legenda.textContent = frase.texto;
    legenda.classList.toggle('vem', !!frase); letreiro.classList.toggle('vem', t >= LETREIRO.de && t < LETREIRO.ate);
  }
  function desenha(parte, dt, apaga) {
    const cena = { desenha: (v, ev, vista) => { const o = parte.desenha(t, vista, dt); return apaga ? { ...o, apaga: 1 } : o; } };
    palco.quadro([{ cena, v: null, ev: [], vista: telaCheia }], dt);
  }

  return {
    get tempo() { return t; },
    // para os testes: vai ate um segundo, passando pelos quadros do caminho, e para ali
    ate(x) { parada = false; if (!anda) comeca(); while (t < x && !acabou) this.quadro(null, 1 / 60); parada = true; },
    async abre() {
      if (!navigator.userActivation?.hasBeenActive) { espera.hidden = false; pula.hidden = true; capa.append(dom); }
      for (const g of ['keydown', 'pointerdown']) addEventListener(g, mexeu, true);
      document.addEventListener('visibilitychange', escondeu);
      const sons = Promise.race([som.prepara?.(GRAVACOES), new Promise(ok => setTimeout(ok, ESPERA_SOM * 1000))]);
      [oficina] = await Promise.all([criaOficina(palco), palco.comp.carrega(IMAGENS), sons]); await oficina.traz('van-aberta');
      if (fechada) return;
      const calcada = criaCalcada(oficina), fuga = criaFuga(oficina);
      partes = [[0, criaCofre(oficina)], [CORRE, criaCorrida(oficina)], [RUA, calcada], [FOGE, fuga], [ROSTO, criaRosto(oficina)]];
      // o primeiro quadro da rua e o mais caro: passa agora, no escuro
      for (const [em, parte] of [[RUA, calcada], [FOGE, fuga]]) { t = em; parte.comeca(); desenha(parte, 1 / 60, true); }
      t = 0; pronta = true; if (!dom.isConnected) capa.append(dom);
      if (espera.hidden || clicou) comeca(); else espera.firstElementChild.textContent = 'Clique para começar';
    },
    quadro(agora, dt) {
      if (!pronta) return;
      // o relogio e o de verdade, e nao o dos quadros: assim a imagem nao se atrasa do som
      const passou = parada ? 0 : agora && antes ? Math.min(.25, Math.max(0, (agora - antes) / 1000)) : dt; antes = agora;
      if (anda) { t += passou; toca(); escreve(); }
      const [, parte] = partes.findLast(([de]) => t >= de); if (parte !== atual) { atual = parte; parte.comeca(); }
      desenha(parte, Math.min(.05, passou), !anda || t >= FIM);
      if (anda && t >= FIM) acaba();
    },
    fecha() {
      fechada = true; for (const g of ['keydown', 'pointerdown']) removeEventListener(g, mexeu, true);
      document.removeEventListener('visibilitychange', escondeu); dom.remove(); if (!acabou) som.corta?.();
      palco.comp.solta('abertura/'); som.solta?.('abertura'); oficina?.fecha();
    }
  };
}
