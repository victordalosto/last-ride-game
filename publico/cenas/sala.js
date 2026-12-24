// A sala: os tres na frente da van, a placa com o codigo, o link, o teste de voz e o botao de comecar.
import { criaCartaoPostal } from '../palco/cartao-postal.js';
import { telaCheia } from '../palco/palco.js';
import { textoDaFalta } from '../rede.js';
import { ORDEM, PROFS } from './interface.js';
import { BOTAO } from '../trilha.js';

const JEITO = {
  moto: ['Trava de volante', 'A van faz uma curva sozinha.'], cir: ['Pinça fina', 'A mão demora a tremer.'],
  ati: ['Dedo rápido', 'Recarrega na metade do tempo.']
};
// a tantos metros do olho, e tantos para o lado
const VIRA = -1.08, OLHO = [.6, 1.55, 0], PASSO = 316,
  em = (d, s) => [OLHO[0] + d * Math.sin(VIRA) + s * Math.cos(VIRA), OLHO[2] + d * Math.cos(VIRA) - s * Math.sin(VIRA)];
const [VX, VZ] = em(8.8, -1.0), LUGAR = i => em(5.2, (170 + PASSO * i - 640) / 193),
  certo = '<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#3f9a6b"/><path d="M8 15.5 l5 5 l9 -10" fill="none" stroke="#f5ead9" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  voz_ = '<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#c2371f"/><rect x="11.5" y="6.5" width="7" height="11" rx="3.5" fill="#f5ead9"/><path d="M8.5 14.5 a6.5 6.5 0 0 0 13 0 M15 21 v3" fill="none" stroke="#f5ead9" stroke-width="2.4" stroke-linecap="round"/></svg>';

export function criaTelaDaSala({ palco, capa, rede, voz, som, elenco, trilha, aoSair }) {
  const dom = document.createElement('div');
  let postal = null, t = 0, minha = null, teste = 'nada', recado = '', nivel = 0, ligada = true, copiado = 0, falou = { n: 0, t: 0 }, antes = null;
  dom.className = 'sala';
  dom.innerHTML = `<img class="logo" src="/imagens/logo.svg" alt="Última Carona"><div class="cartas">${ORDEM.map(p =>
    `<button type="button" class="carta" data-prof="${p}" style="--cor:var(--${p})"><b>${PROFS[p]}</b><span class="jeito">${JEITO[p][0]}</span><small></small><i></i></button>`).join('')}</div><div class="vozinha some">você</div>
    <aside><h3>Chame os amigos</h3><div class="chapa"><span>BRASIL</span><b></b></div><p class="link"></p><button type="button" data-a="copia">Copiar link</button><p class="local"></p><div class="voz cartao"></div><p class="falta"></p><button type="button" data-a="comeca">Começar a fuga</button><div class="baixo">${BOTAO}<button type="button" class="leve" data-a="sai">Sair</button></div></aside>`;
  const $ = s => dom.querySelector(s), cartas = [...dom.querySelectorAll('.carta')], cx = $('.voz'),
    eu = () => rede.sala?.gente.find(g => g.lugar === rede.lugar);

  // ---------- o teste de voz ----------
  const VOZ = {
    nada: () =>
      '<h4>Teste de voz</h4><p>Grite <b>“segura!”</b> uma vez, bem alto.</p><button type="button" data-a="microfone">Ligar o microfone</button><button type="button" class="leve" data-a="sem">Jogar sem microfone</button>',
    silencio: () => '<h4>Fique em silêncio</h4><p>Medindo o barulho da sala.</p><meter min="0" max="1"></meter>',
    grito: () => '<h4>Grite agora:</h4><p class="brado">SEGURA!</p><meter min="0" max="1"></meter>',
    fraco: () =>
      `<h4>${recado}</h4><p>Grite <b>“segura!”</b> como se a van fosse bater.</p><button type="button" data-a="microfone">Tentar de novo</button><button type="button" class="leve" data-a="sem">Jogar sem microfone</button>`,
    // pronta, a pessoa experimenta: cochicho, fala e grito aparecem na van, nas ondas em volta do rosto dela
    pronto: () => `<h4>Voz pronta</h4><div class="niveis">${['cochicho', 'fala', 'grito'].map(n => `<span>${n}</span>`).join('')}</div><meter min="0" max="1"></meter><p>Experimente. Na van, todos se ouvem de qualquer lugar.</p>`,
    sem: () => `<h4>Sem microfone</h4><p>${recado}</p>`,
  };
  function poeVoz(estado) { teste = estado; cx.innerHTML = VOZ[estado](); cx.dataset.estado = estado; }
  async function testa() {
    som.liga(); trilha.vai('teste'); // o teste mede o silencio da sala: a musica para
    try { await mede(); } finally { if (ligada) trilha.vai('sala'); }
  }
  async function mede() {
    const m = await voz.microfone();
    if (!ligada) return;
    if (!m.ok) { recado = m.texto; poeVoz('sem'); return rede.pronto({ mic: false }); }
    poeVoz('silencio');
    const r = await voz.testa(q => { nivel = q.nivel; if (q.fase !== teste) poeVoz(q.fase); });
    if (!ligada) return;
    if (!r.ok) { recado = r.texto; return poeVoz('fraco'); }
    poeVoz('pronto'); rede.pronto({ mic: true, piso: r.piso, grito: r.grito });
  }
  const FAZ = {
    microfone: testa, sem: () => {
      som.liga(); recado = 'Você joga igual, só não fala.'; poeVoz('sem'); rede.pronto({ mic: false });
    }, comeca: () => { som.liga(); rede.comeca(); }, sai: aoSair,
    copia: async () => {
      try {
        await navigator.clipboard.writeText(rede.sala.link);
      } catch {
        const a = document.createElement('textarea');
        a.value = rede.sala.link; dom.append(a); a.select(); document.execCommand('copy'); a.remove();
      }
      copiado = 1.6; $('[data-a=copia]').textContent = 'Copiado!';
    },
  };
  dom.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.prof) { if (b.dataset.prof !== eu()?.prof) rede.prof(b.dataset.prof); } else FAZ[b.dataset.a]?.();
  };

  // quem entra, quem sai e quem ficou pronto tambem se ouve. No teste de voz, nao
  function avisaQuem(gente) {
    const agora = { aqui: gente.filter(g => g.ligado).length, prontos: gente.filter(g => g.pronto).length }, velho = antes; antes = agora;
    if (!velho || ['silencio', 'grito'].includes(teste)) return;
    if (agora.aqui !== velho.aqui) som.toca(agora.aqui > velho.aqui ? 'chega' : 'saiu'); else if (agora.prontos > velho.prontos) som.toca('feito');
  }
  function atualiza() {
    const S = rede.sala;
    if (!S) return;
    avisaQuem(S.gente);
    const p = eu()?.prof;
    // enquanto se espera, as imagens da fuga vao chegando. A sala so deixa comecar quando todos acabaram
    if (p && p !== minha) {
      minha = p; rede.carga(false);
      elenco.prepara(p).catch(e => console.error(e)).then(() => { if (minha === p) rede.carga(true); });
    }
    $('.chapa b').textContent = S.codigo; $('.link').textContent = S.link.replace(/^https?:\/\//, '');
    $('.local').textContent = S.soLocal ? 'Este link só abre neste computador.' : '';
    for (const c of cartas) {
      const g = S.gente.find(g => g.prof === c.dataset.prof);
      c.classList.toggle('livre', !g); c.classList.toggle('eu', g?.lugar === rede.lugar);
      c.classList.toggle('fora', g?.ligado === false);
      c.querySelector('small').textContent = !g
        ? 'Livre. Clique para trocar.'
        : g.ligado === false ? 'Caiu da conexão.' : JEITO[c.dataset.prof][1];
      c.querySelector('i').innerHTML = !g ? '' : g.pronto ? certo : voz_;
      c.disabled = !!g && (g.lugar === rede.lugar || g.pronto);
    }
    if (eu()?.pronto && !['pronto', 'sem'].includes(teste)) {
      recado = 'Você joga igual, só não fala.'; poeVoz(eu().mic ? 'pronto' : 'sem');
    }
    const espera = S.jogando && !eu()?.joga;
    $('.falta').textContent = espera ? 'A fuga já começou. Você entra na próxima.' : textoDaFalta(S, rede.lugar) ?? '';
    $('[data-a=comeca]').disabled = espera || !!S.falta;
  }
  const cena = {
    desenha(v, ev, vista, dt) {
      const gente = (rede.sala?.gente ?? []).filter(g => g.ligado).map(g => {
        const i = ORDEM.indexOf(g.prof), [x, z] = LUGAR(i);
        return { prof: g.prof, x, z, quadro: g.pronto ? 'segurar' : 'parado', luz: [.42, .20, .20, .95, .90], eu: g.lugar === rede.lugar };
      });
      const r = postal.desenha(vista, {
        t, ceu: .30, brilho: 0, olho: OLHO, giro: VIRA, arfa: -.085, lente: 1000, rua: { van: { x: VX, z: VZ } },
        gente
      }, dt),
        g = gente.find(g => g.eu), aqui = $('.vozinha');
      aqui.classList.toggle('some', !g);
      if (g)
        aqui.style.transform = `translate(${g.tela[0].toFixed(1)}px, ${(g.tela[1] - 300 * g.tela[2]).toFixed(1)}px) translate(-50%, -100%)`;
      return { ...r, escuro: .55 };
    },
  };
  return {
    musica: 'sala',
    async abre() {
      som.prepara(['abertura/arrancada']); await palco.comp.carrega(ORDEM.map(p => 'van/' + p)); postal = await criaCartaoPostal(palco);
      capa.append(dom); poeVoz('nada'); atualiza();
    },
    muda: atualiza,
    quadro(agora, dt) {
      t += dt; palco.quadro([{ cena, v: null, ev: [], vista: telaCheia }], dt);
      const m = cx.querySelector('meter'), quanto = cx.querySelector('.niveis');
      if (quanto) { // o mais alto dos ultimos instantes, para dar tempo de ler
        nivel = voz.medidor;
        if (voz.nivel >= falou.n || (falou.t -= dt) <= 0) falou = { n: voz.nivel, t: .7 };
        quanto.dataset.nivel = falou.n;
      }
      if (m) m.value = nivel;
      if (copiado > 0 && (copiado -= dt) <= 0) $('[data-a=copia]').textContent = 'Copiar link';
    },
    fecha() { ligada = false; dom.remove(); },
  };
}
