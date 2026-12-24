// O que toca fora da partida: a música e, em volta dela, as sirenes das duas viaturas do menu. Na partida ela cala: ali quem toca é a fuga.
/*
  const trilha = criaTrilha(som, capa);
  trilha.vai('menu')           a tela em que se está: menu, missoes, sala, teste (o da voz, que precisa de silêncio), ou null, na partida
  trilha.viaturas([[x, z]])    a cada quadro, onde está cada viatura, em metros de quem olha: para a direita, e para a frente
  trilha.troca()               liga ou desliga, e o navegador lembra. trilha.ligada diz como está
  BOTAO                        o botão, igual em todos os menus. Quem o usa só põe na tela
*/
import { MESAS, MUSICA, SIRENE } from './gravacoes.js';
import { emenda, junta, no } from './som.js';

const GUARDA = 'uc-musica', limita = x => Math.max(0, Math.min(1, x));
const le = () => { try { return localStorage.getItem(GUARDA) !== 'nao'; } catch { return true; } };
const grava = sim => { try { localStorage.setItem(GUARDA, sim ? 'sim' : 'nao'); } catch { /* sem guarda, so nao lembra */ } };
const NOTA = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M8 16.5V4.5l10-2v11.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="5.4" cy="16.6" rx="3.4" ry="2.7" fill="currentColor"/><ellipse cx="15.4" cy="14.4" rx="3.4" ry="2.7" fill="currentColor"/><path class="risco" d="M2 2.5L20.5 20" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';
export const BOTAO = `<button type="button" class="leve musica">${NOTA}<span>Música</span></button>`;

/** Como se ouve uma viatura em [x, z]: perto é cheia, aberta e de um lado só; longe, baixa, abafada e quase no meio. mesa: a da tela. */
export function deOnde([x, z], mesa) {
  const d = Math.hypot(x, z), perto = limita((SIRENE.longe - d) / (SIRENE.longe - SIRENE.rente)) ** 1.5, atras = z < 0 ? 0.6 : 1;
  return {
    perto, vol: mesa.sirene + (SIRENE.cheia - mesa.sirene) * perto, lado: x / Math.max(d, 1) * (0.55 + 0.45 * perto),
    corte: (mesa.corte + (SIRENE.corte - mesa.corte) * perto) * (perto > 0 ? atras + (1 - atras) * (1 - perto) : 1),
  };
}

/** Liga os nós num contexto qualquer, inclusive OfflineAudioContext: é assim que se mede sem ouvir. musica e sirene: { b, de }, como vêm das gravações. */
export function montaTrilha(ctx, { musica, sirene }, sai, t0 = ctx.currentTime) {
  const fontes = [], mesa = no(ctx, 'Gain', { gain: 0 }), [de, ate] = MUSICA.volta; mesa.connect(sai);
  const abafa = no(ctx, 'BiquadFilter', { type: 'lowpass', frequency: 20000, Q: 0.5 }), alto = no(ctx, 'Gain', { gain: 0 }), fita = no(ctx, 'BufferSource', { buffer: musica.b, loop: true, loopStart: de, loopEnd: ate });
  junta(fita, abafa, alto, mesa); fita.start(t0, de); fontes.push(fita);
  const laco = sirene && emenda(ctx, sirene, 0.05), carros = !laco ? [] : SIRENE.tons.map((tom, i) => {
    const n = no(ctx, 'BufferSource', { buffer: laco, loop: true, playbackRate: tom }), f = no(ctx, 'BiquadFilter', { type: 'lowpass', frequency: 900, Q: 0.4 }), g = no(ctx, 'Gain', { gain: 0 }), p = no(ctx, 'StereoPanner', {});
    junta(n, f, g, p, mesa); n.start(t0, i * laco.duration / 2.6); fontes.push(n); return { n, f, g, p, tom, antes: null };
  });
  return {
    /** Muda de tela. demora: em segundos, até quase lá. */
    vai(onde, t, demora = 0.6) {
      const m = MESAS[onde]; mesa.gain.setTargetAtTime(m ? 1 : 0, t, demora / 3); if (!m) return;
      alto.gain.setTargetAtTime(m.musica * MUSICA.ganho, t, demora / 3); abafa.frequency.setTargetAtTime(Math.min(m.abafa, ctx.sampleRate / 2.1), t, demora / 3);
      if (!m.sirene) for (const c of carros) c.g.gain.setTargetAtTime(0, t, demora / 3);
    },
    viaturas(lista, onde, t, dt) {
      const m = MESAS[onde]; if (!m?.sirene) return;
      carros.forEach((c, i) => {
        if (!lista[i]) return; const { vol, lado, corte } = deOnde(lista[i], m), d = Math.hypot(...lista[i]), vem = c.antes === null || dt <= 0 ? 0 : (c.antes - d) / dt; c.antes = d;
        c.g.gain.setTargetAtTime(vol, t, 0.08); c.p.pan.setTargetAtTime(lado, t, 0.05); c.f.frequency.setTargetAtTime(corte, t, 0.08); c.n.playbackRate.setTargetAtTime(c.tom * (1 + SIRENE.dobra * Math.max(-9, Math.min(9, vem))), t, 0.1);
      });
    },
    para(t) { for (const n of fontes) n.stop(t); },
  };
}

export function criaTrilha(som, capa) {
  let ligada = le(), onde = null, toca = null, pedindo = false, antes = 0;
  const pode = () => ligada && onde && !document.hidden;
  function cala(demora) { if (!toca) return; const velha = toca, t = som.ctx.currentTime; toca = null; velha.vai(null, t, demora); velha.para(t + 3 * demora + 0.1); }
  /** Faz tocar o que esta tela pede. entra: quanto demora para chegar. */
  async function acerta(entra) {
    if (!pode()) return cala(onde ? 0.25 : 0.7);
    if (!som.ctx || som.ctx.state !== 'running' || pedindo) return;
    if (!toca) {
      pedindo = true; const [musica, sirene] = await Promise.all([som.abre(MUSICA.arq), som.abre('lacos/sirenes')]); pedindo = false;
      if (!musica || !pode()) return;
      toca = montaTrilha(som.ctx, { musica, sirene }, som.saida); entra = 1.2; antes = som.ctx.currentTime;
    }
    toca.vai(onde, som.ctx.currentTime, entra ?? (onde === 'teste' ? 0.12 : 0.6));
  }
  function pinta() { for (const b of capa.querySelectorAll('.musica')) { b.classList.toggle('desligada', !ligada); b.setAttribute('aria-pressed', ligada); b.lastChild.textContent = ligada ? 'Música' : 'Sem música'; } }
  const trilha = {
    get ligada() { return ligada; }, get onde() { return onde; }, get tocando() { return !!toca; },
    vai(tela) { onde = MESAS[tela] ? tela : null; pinta(); acerta(); },
    viaturas(lista) { if (!toca) return; const t = som.ctx.currentTime; toca.viaturas(lista, onde, t, t - antes); antes = t; },
    troca() { ligada = !ligada; grava(ligada); pinta(); acerta(); return ligada; },
  };
  som.ligado?.then(() => acerta()); document.addEventListener('visibilitychange', () => acerta());
  // antes de a tela receber o clique: para ela, este botão não existe
  capa.addEventListener('click', e => { if (!e.target.closest?.('.musica')) return; e.stopPropagation(); trilha.troca(); }, true);
  return trilha;
}

// ---------- os botões ----------

/** O som de cada botão, num lugar só, para qualquer tela. null: sem som, porque a tela precisa de silêncio ou já toca o dela. */
const DOS_BOTOES = [
  ['[data-a=microfone], .resultado [data-a=volta], .resultado [data-a=mudo]', null], ['.missao', 'cartao'], ['[data-prof], [data-nivel]', 'escolhe'], ['.volta, .sair, [data-a=sai], [data-a=missoes], [data-a=sala]', 'volta'],
];
export const somDoBotao = b => { const [, qual] = DOS_BOTOES.find(([s]) => b.matches(s)) ?? []; return qual === undefined ? 'toque' : qual; };
/** Passar o mouse e apertar. Uma tela também pode pedir um som: capa.dispatchEvent(new CustomEvent('toque', { detail: 'volta' })). */
export function poeToques(som, capa) {
  let em = null; const botao = e => { const b = e.target.closest?.('button'); return b && !b.disabled ? b : null; };
  capa.addEventListener('pointerover', e => { const b = botao(e); if (b !== em && b?.closest('.entrada, .missoes, .sala, .fim, .cartao')) som.toca('passa'); em = b; });
  capa.addEventListener('click', e => { const b = botao(e), qual = b && somDoBotao(b); if (qual) som.toca(qual); }, true);
  capa.addEventListener('toque', e => som.toca(e.detail));
}
