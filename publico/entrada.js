// Teclado e mouse viram comandos. As teclas são lidas pela posição (event.code), e o mouse, em 1280 x 720.
/*
O QUE AS CENAS CHAMAM

  import { criaEntrada } from './entrada.js';

  const entrada = criaEntrada(palco);     palco: o elemento 16:9 onde o jogo é desenhado
  entrada.ativa(true)                     durante a partida ou o treino: espaço, setas e Tab não rolam a página, e o
                                          botão direito não abre menu. Com false, as teclas voltam a ser do navegador
  entrada.treino(true)                    uma pessoa faz tudo: a mão esquerda dirige no teclado e a direita opera no mouse.
                                          Acaba com ativa(false)
  entrada.segue(v)                        uma vez por quadro, com a visão: é ela que diz o que E, V e os botões fazem agora
  entrada.le()                            { dir: -1|0|1, acel: -1|0|1, anda: -1|0|1, segura, esq, dirMao, mira: [x, y] }
  entrada.aoAgir(fn)                      fn(acao) a cada ação única, no formato de rede.acao()
  entrada.aoTeclar(fn)                    fn(code) para a interface: 'Enter', 'Escape', 'KeyM'...
  entrada.solta()                         solta tudo. Já acontece sozinho quando a janela perde o foco

  Teclas: W A S D e setas dirigem, ao volante e no treino · andando, A e D andam · noutra função, pedem a quem dirige: acelera,
          esquerda, freia, direita · F farol ou maca, e, longe do volante, pede luz · E usa e sai · M manual · V janelinha
          G sirene · Z e X seta · espaço segura
          botões do mouse, ou Q e R longe do volante, são as mãos esquerda e direita
          1, 2 e 3 trocam de personagem, sozinho: chegam por aoTeclar, e quem chama solo.troca é a tela
*/
import { TELA, RASTREADOR } from '../regras/numeros.js';

const DO_JOGO = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyM', 'KeyV', 'KeyF', 'KeyG', 'KeyZ', 'KeyX', 'KeyQ', 'KeyW', 'KeyR']);
const NO_VOLANTE = { KeyF: { a: 'farol' }, KeyG: { a: 'sirene' }, KeyZ: { a: 'seta', lado: -1 }, KeyX: { a: 'seta', lado: 1 } };
const PEDE = { KeyW: 'acelera', ArrowUp: 'acelera', KeyS: 'freia', ArrowDown: 'freia', KeyA: 'esquerda', ArrowLeft: 'esquerda', KeyD: 'direita', ArrowRight: 'direita', KeyF: 'luz' };

export function criaEntrada(palco, janela = window) {
  const teclas = [], agir = [], teclar = [], mouse = { esq: false, dir: false, mira: [TELA.largura / 2, TELA.altura / 2] };
  let ligada = false, treino = false, v = null, procurando = null;
  const pedindo = new Map(); // tecla: o que ela está pedindo

  const tem = code => teclas.includes(code);
  const dirige = () => treino || v?.eu?.func === 'volante'; // aqui as letras são a van, e não as pernas e as mãos
  const pede = code => PEDE[code] && !dirige() && (v?.eu?.func || code === 'KeyF') ? PEDE[code] : null;
  /** Das teclas opostas, vale a que foi apertada por último. */
  const ultima = codes => Math.max(...codes.map(c => teclas.lastIndexOf(c)));
  const eixo = (menos, mais) => Math.sign(ultima(mais) - ultima(menos));
  const age = a => { for (const f of agir) f(a); };
  const agora = () => janela.performance.now() / 1000;

  function soltaE() {
    if (!procurando) return;
    const { desde, nome } = procurando; procurando = null;
    age({ a: 'procura', liga: false });
    if (nome && agora() - desde < RASTREADOR.procura) age({ a: 'usa' }); // foi um toque, não uma busca
  }
  /** Soltou a tecla, ou saiu do lugar de onde pedia. */
  function paraDePedir(code) {
    const o = pedindo.get(code); if (!o) return;
    pedindo.delete(code);
    if (![...pedindo.values()].includes(o)) age({ a: 'pede', o, liga: false });
  }
  function solta() { for (const c of [...pedindo.keys()]) paraDePedir(c); teclas.length = 0; mouse.esq = mouse.dir = false; if (procurando) { procurando = null; age({ a: 'procura', liga: false }); } }

  /** O que a mão que acabou de fechar faz na função em que a pessoa está. */
  function mao(lado) {
    const { func, manual } = v?.eu ?? {}, solo = !!v?.missao?.solo, p = [...mouse.mira];
    if (manual && solo && lado === 'esq') age({ a: 'responde', p });
    if (func === 'caixinha') age({ a: solo && lado === 'dir' ? 'pergunta' : 'aperta', p });
    else if (func === 'cirurgia' && !manual && lado === 'dir') age({ a: 'fecha' });
    else if (func === 'massagem' && lado === 'esq') age({ a: 'massagem' });
    else if (func === 'arma' && lado === 'esq') age({ a: 'tiro' });
  }

  function tecla(code) {
    const eu = v?.eu;
    if (code === 'KeyQ' || code === 'KeyR') return dirige() ? undefined : mao(code === 'KeyQ' ? 'esq' : 'dir');
    const o = pede(code);
    if (o) { const ja = [...pedindo.values()].includes(o); pedindo.set(code, o); return ja ? undefined : age({ a: 'pede', o, liga: true }); }
    if (code === 'KeyM') return age({ a: 'manual' });
    if (code === 'KeyV') return age({ a: 'janela' });
    if (NO_VOLANTE[code]) { if (eu?.func === 'volante') age({ ...NO_VOLANTE[code] }); return; }
    if (code !== 'KeyE') return;
    if (eu?.func) return age({ a: 'sai' });
    if (!eu?.frente?.procura) return age({ a: 'usa' });
    procurando = { desde: agora(), nome: eu.frente.nome };
    age({ a: 'procura', liga: true });
  }

  function leMouse(e) {
    const r = palco.getBoundingClientRect(), dentro = (x, t) => Math.max(0, Math.min(t, x * t));
    if (r.width && r.height) mouse.mira = [dentro((e.clientX - r.left) / r.width, TELA.largura), dentro((e.clientY - r.top) / r.height, TELA.altura)];
  }

  janela.addEventListener('keydown', e => {
    if (!e.repeat) for (const f of teclar) f(e.code);
    if (!ligada || e.ctrlKey || e.altKey || e.metaKey || !DO_JOGO.has(e.code)) return;
    e.preventDefault();
    if (e.repeat || tem(e.code)) return;
    teclas.push(e.code);
    tecla(e.code);
  });
  janela.addEventListener('keyup', e => {
    const i = teclas.indexOf(e.code);
    if (i >= 0) teclas.splice(i, 1);
    if (e.code === 'KeyE') soltaE();
    paraDePedir(e.code);
  });
  // mousedown, e não pointerdown: com um botão já apertado, o pointerdown do segundo não vem
  janela.addEventListener('mousemove', leMouse);
  janela.addEventListener('mousedown', e => {
    leMouse(e);
    if (!ligada || e.target?.closest?.('button, a, input')) return; // clique da interface não é mão
    const lado = e.button === 0 ? 'esq' : e.button === 2 ? 'dir' : null;
    if (!lado || mouse[lado]) return;
    mouse[lado] = true;
    mao(lado);
  });
  janela.addEventListener('mouseup', e => { if (e.button === 0) mouse.esq = false; if (e.button === 2) mouse.dir = false; });
  janela.addEventListener('contextmenu', e => { if (ligada) e.preventDefault(); });
  janela.addEventListener('blur', solta);
  janela.document.addEventListener('visibilitychange', () => { if (janela.document.hidden) solta(); });

  return {
    ativa(sim) { ligada = sim; if (!sim) { solta(); treino = false; } },
    treino(sim) { treino = sim; },
    segue(visao) { v = visao; for (const c of [...pedindo.keys()]) if (!pede(c)) paraDePedir(c); },
    le() {
      const d = dirige(), lado = eixo(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']);
      return {
        dir: d ? lado : 0, acel: d ? eixo(['ArrowDown', 'KeyS'], ['ArrowUp', 'KeyW']) : 0, anda: d || v?.eu?.func ? 0 : lado,
        segura: tem('Space'), esq: mouse.esq || (!d && tem('KeyQ')), dirMao: mouse.dir || (!d && tem('KeyR')), mira: mouse.mira,
      };
    },
    aoAgir(f) { agir.push(f); }, aoTeclar(f) { teclar.push(f); }, solta,
  };
}
