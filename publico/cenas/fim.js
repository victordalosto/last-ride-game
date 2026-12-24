// O fim: a van no posto, cercada, indo embora na noite, ou o amigo que nao voltou, e a placa com o que chegou.
// Sozinho, a placa e da missao: o tempo, o que ficou faltando, e a proxima.
import { criaCartaoPostal } from '../palco/cartao-postal.js';
import { criaDespedida } from './despedida.js';
import { telaCheia } from '../palco/palco.js';
import { amigo, ORDEM, retrato } from './interface.js';
import { guardaTempo, melhorTempo, nomeDaMissao, proximaMissao, relogio } from './missoes.js';
import { METAS } from '../falas.js';
import { tecla } from '../dicas.js';

const reais = n => 'R$ ' + n.toLocaleString('pt-BR'), tempo = s => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
const viatura = ([x, z, giro], id) => ({ id, tipo: 'viatura', x, z, giro, v: 0, lado: 0, prepara: 0, fora: 0, vida: 1, embora: false });
// cada fundo recebe o tempo: na `meta`, a van segue pela avenida e a camera vai junto
const FUNDOS = {
  posto: () => ({
    ceu: 1, brilho: 0, olho: [-5.2, 2.3, -7.6], giro: 1.42, arfa: .075, lente: 640,
    rua: { van: { x: 9.6, z: .3, alto: .18 }, posto: { z: 0 } }
  }),
  cerco: () => ({
    ceu: .9, brilho: .7, olho: [-7.4, 4.6, -11.5], giro: .86, arfa: -.25, lente: 760,
    rua: {
      van: { x: -.6, z: 0, giro: .12, freia: true },
      viaturas: [[-3.9, -4.6, -.62], [.9, -7, .1], [-5.2, 2.4, -1.5], [-3.6, 7.4, 3.7], [1.2, 8, 2.8]].map(viatura)
    }
  }),
  meta: t => {
    const z = 15 * t;
    return { ceu: 1, brilho: 0, olho: [-6.6 + .2 * Math.sin(t * .4), 2.1, z + 8.2], giro: 2.62, arfa: -.03, lente: 820, rua: { van: { x: -.3 + .25 * Math.sin(t * .5), z, giro: 0 } } };
  },
};
const AMIGO = { posto: 3, meta: 3, cerco: 0, coracao: 2 };      // o rosto dele na placa: aliviado, com medo, de olhos fechados
const MOTIVO = { cerco: 'As viaturas cercaram a van.', coracao: 'O coração dele parou e não voltou.' };
const linha = (nome, valor) => `<div><dt>${nome}</dt><dd>${valor}</dd></div>`;

function daFuga(F) {
  return `<div class="placa ${F.ganhou ? 'ganhou' : ''}"><h2>${F.ganhou ? 'POSTO' : 'FIM DA FUGA'}</h2>${F.ganhou
    ? `<p class="grana">${reais(F.dinheiro.chegou)}</p><p>chegaram ao posto</p>`
    : `<p class="motivo">${MOTIVO[F.motivo]}</p><p>Nada chegou ao posto.</p>`}
    <dl>${linha('Saiu do assalto', reais(F.dinheiro.saiu))}${linha('Jogado na rua', F.dinheiro.jogado ? '– ' + reais(F.dinheiro.jogado) : reais(0))}${linha('A fuga durou', tempo(F.tempo))}</dl><div class="bando">${F.gente.map(g => `<span data-lugar="${g.lugar}">${retrato(g.prof, 0, 70)}</span>`).join('')}<span>${amigo(AMIGO[F.motivo], 70)}</span></div></div>
    <div class="linha"><button type="button" data-a="denovo">Jogar de novo</button><button type="button" class="escuro" data-a="sala">Voltar à sala</button></div><p class="espera"></p>`;
}
function daMissao(F, { missao, dificil }, lugar) {
  const antes = melhorTempo(missao, dificil), recorde = F.ganhou && guardaTempo(missao, dificil, F.tempo), proxima = F.ganhou ? proximaMissao(missao) : null;
  const derrubou = F.derrubadas ? linha('Viaturas derrubadas', F.derrubadas) : '', chegou = F.motivo === 'posto' ? linha('Chegou ao posto', reais(F.dinheiro.chegou)) : '';
  const corpo = F.ganhou
    ? `<p class="grana">${relogio(F.tempo)}</p><p>${antes === null ? 'Missão cumprida.' : recorde ? `Novo melhor tempo. Antes: ${relogio(antes)}.` : `O seu melhor tempo é ${relogio(antes)}.`}</p><dl>${chegou}${derrubou}</dl>`
    : `<p class="motivo">${MOTIVO[F.motivo]}</p><ul>${(F.metas ?? []).map(m => `<li class="${m.feita ? 'feita' : ''}">${METAS[m.id]?.[0] ?? ''}${m.quanto?.[1] > 1 ? ` <b>${m.quanto[0]} de ${m.quanto[1]}</b>` : ''}</li>`).join('')}</ul>`;
  return `<div class="placa ${F.ganhou ? 'ganhou' : ''}"><h2>${nomeDaMissao(missao)}</h2>${corpo}<div class="bando">${retrato(ORDEM[lugar] ?? 'moto', 0, 70)}${amigo(AMIGO[F.motivo], 70)}</div></div>
    <div class="linha ${proxima ? 'tres' : ''}">${proxima ? `<button type="button" class="vai" data-a="proxima">Próxima: ${nomeDaMissao(proxima)} ${tecla('Enter')}</button>` : ''}<button type="button" data-a="denovo" class="${proxima ? '' : 'vai'}">${F.ganhou ? 'De novo' : 'Tentar de novo'}${proxima ? '' : ' ' + tecla('Enter')}</button><button type="button" class="escuro" data-a="missoes">Missões</button></div>`;
}

/** solo: null, ou { missao, dificil, aoRepetir(outra?), aoSair() } de quem jogou sozinho. */
export function criaTelaDoFim({ palco, capa, rede, solo = null }) {
  const F = rede.sala.fim, fundo = FUNDOS[F.motivo], dom = document.createElement('div');
  let imagem = null, t = 0;
  dom.className = 'fim' + (solo ? ' da-missao' : ''); dom.innerHTML = solo ? daMissao(F, solo, rede.lugar) : daFuga(F);
  const $ = s => dom.querySelector(s), proxima = solo && F.ganhou ? proximaMissao(solo.missao) : null;
  const FAZ = solo
    ? { denovo: () => solo.aoRepetir(), proxima: () => solo.aoRepetir(proxima), missoes: () => solo.aoSair() }
    : { denovo: () => rede.denovo(), sala: () => rede.voltaParaSala() };
  const faz = b => { if (!b || b.disabled) return; if (solo) for (const o of dom.querySelectorAll('button')) o.disabled = true; FAZ[b.dataset.a]?.(); };
  dom.onclick = e => faz(e.target.closest('button'));
  const teclou = e => { if (solo && t > .5 && !e.repeat) { if (e.code === 'Enter') { e.preventDefault(); $('.vai')?.click(); } else if (e.code === 'Escape') $('[data-a=missoes]').click(); } };
  function atualiza() { // quem ja quer de novo ganha um certo no retrato
    const S = rede.sala;
    if (!S || solo) return;
    const quer = S.denovo ?? [], eu = quer.includes(rede.lugar);
    for (const s of dom.querySelectorAll('[data-lugar]')) s.classList.toggle('quer', quer.includes(+s.dataset.lugar));
    $('[data-a=denovo]').disabled = eu;
    $('.espera').textContent = eu ? 'Esperando os outros apertarem.' : quer.length ? 'Já querem de novo.' : '';
  }
  const cena = { desenha(v, ev, vista, dt) { const f = fundo?.(t); return imagem.desenha(vista, f ? { ...f, t, giro: f.giro + .03 * Math.sin(t * .22) } : { t }, dt); } };
  return {
    async abre() { imagem = await (fundo ? criaCartaoPostal : criaDespedida)(palco); capa.append(dom); atualiza(); addEventListener('keydown', teclou); }, muda: atualiza,
    quadro(agora, dt) { t += dt; palco.quadro([{ cena, v: null, ev: [], vista: telaCheia }], dt); },
    fecha() { dom.remove(); removeEventListener('keydown', teclou); },
  };
}
