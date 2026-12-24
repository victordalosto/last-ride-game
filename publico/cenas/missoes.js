// Jogar sozinho: as seis missoes, com quem voce joga e a dificuldade. Tudo aberto desde o comeco.
import { MISSOES } from '../../regras/missoes.js';
import { ORDEM, PROFS, retrato } from './interface.js';
import { tecla } from '../dicas.js';
import { BOTAO } from '../trilha.js';

/** A ordem em que aparecem. jeito: o que muda nesta. conta: o que esta acontecendo. noDificil: quando ali acontece outra coisa. */
export const LISTA = [
  { id: 'primeira', nome: 'Primeira bala', jeito: 'Operar', conta: 'Ele levou um tiro na barriga. Corte, tire a bala e costure. A polícia ainda não achou vocês.', noDificil: 'Ele levou um tiro na barriga. Corte, tire a bala e costure. A polícia já achou vocês.' },
  { id: 'apagao', nome: 'Apagão', jeito: 'Dirigir no escuro', conta: 'A avenida está sem luz e a van tem uma bateria só: ou acende o farol, ou a luz de quem opera.' },
  { id: 'nacola', nome: 'Na cola', jeito: 'Derrubar doze viaturas', conta: 'Elas vêm em ondas e batem. Derrube doze: no tiro, na van ou no trânsito.' },
  { id: 'bipe', nome: 'O bipe', jeito: 'Livrar-se do rastreador', conta: 'Tem um rastreador escondido na van. Ache pelo som, solte e grude num caminhão.' },
  { id: 'coracao', nome: 'Coração parado', jeito: 'Trazer ele de volta', conta: 'O coração dele parou no meio da perseguição. Massagem, choque, e não deixe a van parar.' },
  { id: 'fuga', nome: 'A fuga inteira', jeito: 'Tudo, até o posto', conta: 'Do assalto até o posto: a bala, o rastreador, o coração e a polícia. Uns seis minutos.' },
];
const FAZ = {
  moto: 'Dirige, joga as viaturas para fora e decide para onde vai a luz.',
  cir: 'Corta, tira a bala, costura e cuida do coração.',
  ati: 'Atira pela porta de trás, apaga o fogo e procura o rastreador.',
};
export const relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- o que o navegador lembra: o melhor tempo de cada uma, e a ultima escolha ----------
const GUARDA = 'uc-missoes', le = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) ?? {}; } catch { return {}; } };
const grava = o => { try { localStorage.setItem(GUARDA, JSON.stringify(o)); } catch { /* sem guarda, so nao lembra */ } };
const nivel = dificil => dificil ? 'dificil' : 'normal';
export const melhorTempo = (id, dificil) => le().tempos?.[id]?.[nivel(dificil)] ?? null;
/** Guarda se foi o melhor. Devolve se foi. */
export function guardaTempo(id, dificil, tempo) {
  const antes = melhorTempo(id, dificil);
  if (antes !== null && antes <= tempo) return false;
  const o = le(); o.tempos = { ...o.tempos, [id]: { ...o.tempos?.[id], [nivel(dificil)]: tempo } }; grava(o);
  return true;
}
export const nomeDaMissao = id => LISTA.find(m => m.id === id)?.nome ?? '';
export const proximaMissao = id => LISTA[LISTA.findIndex(m => m.id === id) + 1]?.id ?? null;

/** Quem ja vem escolhido: o personagem da missao, ou o ultimo que a pessoa usou. */
const quemJoga = id => MISSOES[id]?.quem ?? le().quem ?? 'moto';
export const lugarDaMissao = id => ORDEM.indexOf(quemJoga(id));

/** aoJogar({ missao, lugar, dificil }) · aoVoltar() */
export function criaMissoes(capa, { aoJogar, aoVoltar, missao = null }) {
  const antes = le(), dom = document.createElement('div');
  let qual = LISTA.some(m => m.id === (missao ?? antes.ultima)) ? missao ?? antes.ultima : 'primeira', quem = null, dificil = antes.dificil === true, ligado = true;
  dom.className = 'missoes';
  dom.innerHTML = `<header><button type="button" class="escuro volta">Voltar</button><h2>Escolha a missão</h2></header>${BOTAO}
    <div class="grade" role="radiogroup" aria-label="Missões">${LISTA.map(m =>
    `<button type="button" role="radio" class="missao" data-id="${m.id}"><span class="foto" style="background-image:url(/imagens/missoes/${m.id}.webp)"><i></i></span><b>${m.nome}</b><small>${m.jeito}</small></button>`).join('')}</div>
    <aside><h3></h3><p class="conta"></p>
      <h4>Você joga com</h4><div class="quem" role="radiogroup" aria-label="Personagem">${ORDEM.map(p =>
    `<button type="button" role="radio" data-prof="${p}" style="--cor:var(--${p})">${retrato(p, 0, 84)}<b>${PROFS[p]}</b></button>`).join('')}</div>
      <p class="faz"></p><p class="troca">O computador joga com os outros dois. Troque quando quiser: ${tecla('1')}${tecla('2')}${tecla('3')}</p>
      <div class="nivel" role="radiogroup" aria-label="Dificuldade"><button type="button" role="radio" data-nivel="normal">Normal<small></small></button><button type="button" role="radio" data-nivel="dificil">Difícil<small></small></button></div>
      <button type="button" class="joga">Começar ${tecla('Enter')}</button></aside>`;
  const $ = s => dom.querySelector(s), todos = s => [...dom.querySelectorAll(s)];

  quem = quemJoga(qual);
  function mostra() {
    const m = LISTA.find(m => m.id === qual);
    for (const b of todos('.missao')) {
      const { id } = b.dataset, feitas = [false, true].filter(d => melhorTempo(id, d) !== null).length;
      b.classList.toggle('escolhida', id === qual); b.setAttribute('aria-checked', id === qual); b.querySelector('i').textContent = '✓'.repeat(feitas);
    }
    $('h3').textContent = m.nome; $('.conta').textContent = dificil && m.noDificil || m.conta; $('.faz').textContent = FAZ[quem];
    for (const b of todos('.quem button')) { b.classList.toggle('escolhido', b.dataset.prof === quem); b.setAttribute('aria-checked', b.dataset.prof === quem); }
    for (const b of todos('.nivel button')) {
      const d = b.dataset.nivel === 'dificil', t = melhorTempo(qual, d);
      b.classList.toggle('escolhido', d === dificil); b.setAttribute('aria-checked', d === dificil); b.querySelector('small').textContent = t === null ? 'ainda não fez' : `melhor: ${relogio(t)}`;
    }
  }
  function escolhe(id) { if (id === qual) return; qual = id; quem = quemJoga(id); mostra(); }
  function joga() {
    if (!ligado) return;
    ligado = false; grava({ ...le(), ultima: qual, quem, dificil }); $('.joga').disabled = true; $('.joga').textContent = 'Carregando...';
    aoJogar({ missao: qual, lugar: ORDEM.indexOf(quem), dificil });
  }
  dom.onclick = e => {
    const b = e.target.closest('button');
    if (!b || !ligado) return;
    if (b.dataset.id) escolhe(b.dataset.id); else if (b.dataset.prof) { quem = b.dataset.prof; mostra(); } else if (b.dataset.nivel) { dificil = b.dataset.nivel === 'dificil'; mostra(); } else if (b.classList.contains('joga')) joga(); else aoVoltar();
  };
  dom.ondblclick = e => { if (e.target.closest('.missao')) joga(); };
  function teclou(e) {
    if (!ligado || e.repeat) return;
    const i = LISTA.findIndex(m => m.id === qual), vai = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - 3, ArrowDown: i + 3 }[e.code], prof = ORDEM[{ Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]];
    // a tecla aperta o botao: assim faz a mesma coisa que o mouse, e o mesmo som
    const botao = LISTA[vai] ? `[data-id=${LISTA[vai].id}]` : prof ? `[data-prof=${prof}]` : e.code === 'Escape' ? '.volta' : e.code === 'Enter' && !e.target.closest?.('.volta, .musica') ? '.joga' : null;
    if (botao) { e.preventDefault(); $(botao).click(); }
  }
  return {
    abre() { capa.append(dom); mostra(); addEventListener('keydown', teclou); $('.joga').focus({ preventScroll: true }); },
    fecha() { ligado = false; dom.remove(); removeEventListener('keydown', teclou); },
  };
}
