// O que aparece por cima de qualquer cena da fuga: a frase da etapa e as falas, os retratos, o que falta fazer, a antena do bipe, as marcas da van.
import { boca } from '../palco/palco.js';
import { tecla } from '../dicas.js';
import { METAS, textoDaFala, URGENTE } from '../falas.js';
import { criaVolanteVazio } from '../volanteVazio.js';
import { criaMarcas, icone } from './marcas.js';

export const PROFS = { moto: 'Motorista', cir: 'Cirurgião', ati: 'Atiradora' }, ORDEM = ['moto', 'cir', 'ati'];
const DE = { moto: 'do Motorista', cir: 'do Cirurgião', ati: 'da Atiradora' };
const ETAPAS = {
  calma: 'Ele levou um tiro.', bipe: 'Tem alguma coisa apitando.', respiro: 'Ninguém atrás. Respira.',
  parada: 'O coração parou!', corrida: 'Eles voltaram. Até o posto!'
};
// cada missao abre com a sua, que a da etapa conta a fuga inteira
const ABRE = {
  primeira: 'Ele levou um tiro.', apagao: 'A avenida está sem luz.', nacola: 'Elas estão chegando.', bipe: 'Tem alguma coisa apitando.',
  coracao: 'O coração parou!'
};
// a frase da etapa fica 4 segundos
const FALTA = { bala: 'Ainda falta tirar a bala.', rastreador: 'O rastreador ainda está na van.' }, FRASE = 4;
// onde ficam a antena e os retratos em cada tela. Sozinho, os tres retratos ficam sempre no alto, a esquerda
const ANTENA = { porta: [960, 26] },
  AO_LADO_DO_MANUAL = [960, 26], RETRATOS = { porta: 96, van: 292 };
// a altura das frases. Ao volante, embaixo do retrovisor. Com o aviso de que ninguem dirige, mais em cima: na caixinha ele taparia as luzes
const ALTURA = { volante: 196 }, COM_AVISO = 14;
// o que cada funcao e, para o desenho ao lado do retrato
const FUNCAO = { volante: 'volante', cirurgia: 'ferida', caixinha: 'caixinha', porta: 'porta', massagem: 'massagem', arma: 'arma', fogo: 'fogo' };
const PEDE = [['KeyW', 'W', 'acelera'], ['KeyS', 'S', 'freia'], ['KeyA', 'A', 'esquerda'], ['KeyD', 'D', 'direita'], ['KeyF', 'F', 'luz']];
const PEDEM = new Set(['cirurgia', 'arma', 'porta', 'massagem']); // de onde faz sentido pedir a quem dirige

const cria = (classe, html = '') => { const d = document.createElement('div'); d.className = classe; d.innerHTML = html; return d; };
const poe = (no, campo, valor) => { if (no[campo] !== valor) no[campo] = valor; };
const arco = (r, a = .62) => `<path d="M${r * Math.cos(a)} ${-r * Math.sin(a)} A${r} ${r} 0 0 1 ${r * Math.cos(a)} ${r * Math.sin(a)}"/>`;
const ONDAS = `<g class="ondas">${[1, 2, 3].map(i => `<g>${arco(34 + 17 * i)}</g>`).join('')}</g>`;
/** Um rosto num circulo da cor da pessoa. cara: 0 calado, 1 falando, 2 gritando. */
export const retrato = (prof, cara = 0, tam = 88) =>
  `<i class="rosto" style="--cor:var(--${prof});width:${tam}px;height:${tam}px;background-position:${cara * 50}% ${ORDEM.indexOf(prof) * 50}%"></i>`;
export const amigo = (cara = 0, tam = 88) =>
  `<i class="rosto amigo" style="width:${tam}px;height:${tam}px;background-position:${cara * 100 / 3}% 0"></i>`;
const mudaCara = (i, prof, cara) => { i.style.backgroundPosition = `${cara * 50}% ${ORDEM.indexOf(prof) * 50}%`; };

/** solo: null, ou { aoTrocar(lugar), aoRepetir(), missao } de quem joga sozinho. pausa(sim): so sozinho o jogo para no Esc. */
export function criaInterface(capa, { voz, aoSair, solo = null, pausa = () => {} }) {
  const raiz = cria(
    'jogo' + (solo ? ' solo' : ''),
    `<div class="lado e"></div><div class="lado d"></div><svg class="vozes" width="1280" height="720"></svg>
    <div class="canto"><div class="trio">${solo ? ORDEM.map((p, i) => `<button type="button" class="um" data-prof="${p}" style="--cor:var(--${p})">${retrato(p, 0, 60)}${tecla(i + 1)}<em></em></button>`).join('') : ''}</div><div class="meta some"><i></i><span></span><b></b></div></div>
    <div class="antena some"><svg width="112" height="84" viewBox="-14 -42 112 84">${[1, 2, 3, 4].map(i => `<g>${arco(12 + 15 * i, .72)}</g>`).join('')}<circle r="9"/><path d="M0 9 V38"/></svg></div>
    <div class="pede some"><h5>Peça</h5>${PEDE.map(([c, t, o]) => `<p data-c="${c}">${tecla(t)}${o}</p>`).join('')}</div>
    <div class="voce some">você</div><div class="alto"><div class="vazio some">${icone('volante', 40)}<span></span><i></i></div><div class="frase some"></div></div><div class="recado cartao some"></div>`
  );
  const $ = s => raiz.querySelector(s), [esq, dir, vozes] = raiz.children, canto = $('.canto'), trio = [...raiz.querySelectorAll('.um')], meta = $('.meta'), antena = $('.antena'),
    voce = $('.voce'), alto = $('.alto'), frase = $('.frase'), recado = $('.recado'), pede = $('.pede'), vazio = $('.vazio'), caras = new Map(), ondas = new Map(), marcas = criaMarcas(raiz), volante = criaVolanteVazio();
  let cartao = null, ditos = [], etapaVista = null, batida = 0, toque = null, relogio = 0, pose = '', falas = [], feitas = null, comemora = null, resposta = null, parando = false;
  for (const b of trio) b.onclick = () => solo.aoTrocar(ORDEM.indexOf(b.dataset.prof));

  // ---------- quem fala ----------
  function rosto(g) {
    let c = caras.get(g.prof);
    if (!c) {
      const d = cria('retrato', `${retrato(g.prof)}<svg width="100" height="140" viewBox="-6 -70 100 140">${ONDAS}</svg>`);
      caras.set(g.prof, c = { d, i: d.firstChild, ondas: d.querySelector('.ondas') });
    }
    return c;
  }
  function mostraNivel(o, nivel, vol, s) { // 1 fino, 2, 3 grossos que tremem
    poe(o.dataset, 'nivel', String(vol > .04 ? nivel : 0));
    const op = String(Math.round((.30 + .70 * Math.min(1, vol * 1.15)) * 20) / 20);
    if (o.style.opacity !== op) o.style.opacity = op;
    return nivel === 3 ? `translate(${(Math.sin(s * 71) * 2.6).toFixed(1)} ${(Math.cos(s * 57) * 2.6).toFixed(1)})` : '';
  }
  function pessoas(v, nome, s) {
    const naVan = nome === 'van' || !!solo, y = RETRATOS[nome] ?? 292;
    for (const l of [esq, dir]) if (l.style.top !== y + 'px') l.style.top = y + 'px';
    for (const [prof, c] of caras) if (naVan || !v.outros.some(o => o.prof === prof)) c.d.remove();
    if (!naVan) for (const o of v.outros) {
      const c = rosto(o), casa = o.lado < 0 ? esq : dir;
      if (c.d.parentNode !== casa) casa.append(c.d);
      const cara = boca(o.nivel, s);
      if (c.cara !== cara) { c.cara = cara; mudaCara(c.i, o.prof, cara); }
      c.d.classList.toggle('fora', !o.ligado); c.ondas.setAttribute('transform', mostraNivel(c.ondas, o.nivel, 1, s));
    }
    // sozinho: os tres, sempre na mesma ordem, com a tecla de cada um e o que esta fazendo
    for (const b of trio) {
      const g = v.eu.prof === b.dataset.prof ? v.eu : v.outros.find(o => o.prof === b.dataset.prof), eu = g === v.eu;
      if (!g) { b.classList.add('fora'); continue; }
      const faz = g.manual ? 'manual' : FUNCAO[g.func] ?? (g.naMao === 'extintor' ? 'extintor' : g.naMao === 'caixinha' ? 'caixinha' : 'anda'), fala = falas.some(f => f.de === g.lugar && f.t > .4);
      b.classList.toggle('eu', eu); b.classList.remove('fora');
      if (b.faz !== faz) { b.faz = faz; b.lastChild.innerHTML = icone(faz, 22); }
      if (b.fala !== fala) { b.fala = fala; mudaCara(b.firstChild, g.prof, fala ? 1 : 0); }
    }
  }
  function vozesNaVan(v, cena, s) { // na van em corte, a voz sai da boca
    const gente = cena ? [{ ...v.eu, voz: { vol: 1 } }, ...v.outros] : [],
      [mx, my, ml] = cena?.mundo ?? [0, 0, 1280], k = 1280 / ml;
    for (const prof of ORDEM) {
      let o = ondas.get(prof);
      const g = gente.find(g => g.prof === prof), c = g && cena.corpos.get(prof);
      if (!g || !c?.boca || !g.nivel) { if (o) poe(o.style, 'display', 'none'); continue; }
      if (!o) { vozes.insertAdjacentHTML('beforeend', `<g>${ONDAS}</g>`); ondas.set(prof, o = vozes.lastChild); }
      poe(o.style, 'display', '');
      const treme = mostraNivel(o.firstChild, g.nivel, solo ? g.voz.vol : 1, s); // a voz de gente chega sempre inteira; a dos companheiros, conforme a distancia
      o.setAttribute(
        'transform',
        `translate(${((c.boca[0] - mx) * k).toFixed(1)} ${((c.boca[1] - my) * k).toFixed(1)}) scale(${g.vira * .8 * k} ${.8 * k}) ${treme}`
      );
    }
  }

  // ---------- o que cada um diz: na van, um balao em cima da cabeca; de outro lugar, uma linha no alto com o rosto ----------
  function ouve(v, ev) {
    for (const e of ev) if (e.e === 'fala') {
      const texto = textoDaFala(e), g = e.de === v.eu.lugar ? v.eu : v.outros.find(o => o.lugar === e.de);
      if (!texto || !g) continue;
      if (g.func === 'volante' && g !== v.eu) resposta = { nao: e.o === 'naoDa', t: 1.1 };
      if (falas.some(f => f.de === e.de && f.texto === texto && f.t > .6)) { falas.find(f => f.de === e.de).t = 2; continue; }
      const d = cria('balao' + (URGENTE.has(e.o) ? ' urgente' : ''), `${retrato(g.prof, 1, 44)}<span></span>`);
      d.style.setProperty('--cor', `var(--${g.prof})`); d.lastChild.textContent = texto;
      for (const f of falas) if (f.de === e.de) f.t = Math.min(f.t, .12); // uma fala por pessoa: a nova vale
      falas.push({ de: e.de, prof: g.prof, texto, d, t: 1.5 + texto.length * .05 });
    }
  }
  function falam(v, cena, dt) {
    const [mx, my, ml] = cena?.mundo ?? [0, 0, 1280], k = 1280 / ml;
    falas = falas.filter(f => { if ((f.t -= dt) > 0) return true; f.d.remove(); return false; });
    const noAlto = falas.filter(f => !cena || !cena.corpos.get(f.prof)?.alto).slice(-2);
    for (const f of falas) {
      const naCabeca = !noAlto.includes(f), casa = naCabeca ? raiz : alto;
      if (naCabeca && !cena) { f.d.remove(); continue; }
      if (f.d.parentNode !== casa) { casa.append(f.d); f.d.classList.toggle('cabeca', naCabeca); f.d.style.transform = ''; }
      f.d.classList.toggle('sai', f.t < .15);
      if (!naCabeca) continue;
      const [x, y] = cena.corpos.get(f.prof).alto, px = Math.max(110, Math.min(1170, (x - mx) * k)), py = Math.max(64, (y - my) * k - (f.de === v.eu.lugar ? 26 : 2));
      f.d.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // ---------- o que falta fazer ----------
  const DA_ETAPA = { calma: ['corte', 'bala', 'costura'], bipe: ['achar', 'soltar', 'grudar', 'corte', 'bala', 'costura'], respiro: ['corte', 'bala', 'costura'], parada: ['coracao'], corrida: ['bala', 'costura', 'posto'] };
  function objetivo(v, dt) {
    const M = v.missao?.metas ?? [], agora = new Set(M.filter(m => m.feita).map(m => m.id));
    if (feitas) for (const id of agora) if (!feitas.has(id) && METAS[id]) comemora = { id, t: 1.8 };
    feitas = agora;
    if (comemora && (comemora.t -= dt) <= 0) comemora = null;
    const falta = M.filter(m => !m.feita), vez = DA_ETAPA[v.etapa]?.map(id => falta.find(m => m.id === id)).find(Boolean) ?? falta[0],
      qual = comemora ? { id: comemora.id } : vez;
    meta.classList.toggle('some', !qual || !!v.fim || v.modo === 'treino'); meta.classList.toggle('feita', !!comemora);
    if (!qual) return;
    poe(meta.children[1], 'textContent', METAS[qual.id]?.[comemora ? 1 : 0] ?? ''); poe(meta.lastChild, 'textContent', qual.quanto && qual.quanto[1] > 1 ? `${qual.quanto[0]} de ${qual.quanto[1]}` : '');
  }
  // ---------- quem sou eu, a antena, a frase da etapa, o que da para pedir ----------
  // ate que altura vai o que esta escrito no alto, no meio da tela, ou 0
  const tem = no => !no.classList.contains('some') && !no.classList.contains('lateral'), escrito = () => tem(vazio) || tem(frase) || falas.some(f => f.d.parentNode === alto) ? alto.offsetTop + alto.offsetHeight : 0;
  function euNaCena(v, cena) {
    const [mx, my, ml] = cena?.mundo ?? [0, 0, 1280], k = 1280 / ml, eu = cena?.corpos.get(v.eu.prof);
    if (!eu?.alto || v.eu.manual) return voce.classList.add('some');
    // com a camera perto, a cabeca de quem esta de pe chega no alto da tela. O rotulo da a vez ao que esta escrito la: o aviso do volante, a frase e a
    // dica que vem embaixo dela, e, sozinho, o que falta fazer, embaixo dos retratos
    const x = (eu.alto[0] - mx) * k, y = (eu.alto[1] - my) * k - 7, ate = escrito();
    voce.classList.toggle('some', ate > 0 && y - 35 < ate + (parando ? 0 : 64) || !!solo && x < 240 && y - 35 < 128);
    voce.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  function bipe(v, nome, dt) {
    const B = v.bipe;
    antena.classList.toggle('some', !B);
    if (!B) return;
    if (B.toque !== toque) { toque = B.toque; batida = 1; }
    batida = Math.max(0, batida - dt * 3.2);
    const [x, y] = v.eu.manual && (nome === 'cirurgia' || nome === 'massagem') ? AO_LADO_DO_MANUAL : ANTENA[nome] ?? (solo ? [20, 134] : [26, 66]), onde = `${x},${y}`;
    if (pose !== onde) { pose = onde; antena.style.left = x + 'px'; antena.style.top = y + 'px'; }
    poe(antena.dataset, 'arcos', String(B.arcos)); antena.classList.toggle('chiado', B.chiado);
    antena.style.setProperty('--b', (B.chiado ? .3 + .7 * Math.random() : batida).toFixed(2));
  }
  // ninguem dirigindo. Com a trava do Motorista segurando, o aviso e calmo e a barra mostra quanto falta; sem ela, a van esta parando
  function semNinguem(v, ev, cena, dt, espera) {
    const q = volante.quadro(v, ev, dt), mostra = !!q && !espera; parando = mostra && q.trava <= 0;
    vazio.classList.toggle('some', !mostra); if (!mostra) return;
    // na van em corte, o calmo vai para o canto, do lado do volante: no meio empurraria a dica para cima das pessoas
    vazio.classList.toggle('trava', !parando); vazio.classList.toggle('lateral', !parando && !!cena); vazio.lastChild.style.transform = `scaleX(${q.trava.toFixed(3)})`;
    const html = parando ? `Ninguém no volante!${v.eu.manual ? '' : `<small>a van está parando: ${v.van.kmh} km/h</small>`}` : 'A trava segura o volante';
    if (vazio.html !== html) vazio.children[1].innerHTML = vazio.html = html;
  }
  // uma frase de cada vez: o que acabou de acontecer comigo vale mais que a etapa
  // As frases do alto, uma de cada vez, na ordem em que as coisas aconteceram. ja: a resposta a algo que a pessoa acabou de fazer passa na frente
  const dizNoAlto = (texto, t, ja = false) => { if (!ditos.some(d => d.texto === texto)) ditos[ja ? 'unshift' : 'push']({ texto, t }); };
  function anuncia(v, ev, dt) {
    const houve = o => ev.find(e => e.e === o);
    if (ev.some(e => e.e === 'nada' && e.lugar === v.eu.lugar)) dizNoAlto('Nada aqui.', 1.4, true);
    if (houve('voltou')) dizNoAlto('Voltou!', 1.8);
    // sem isto, a segunda bala parece a primeira que voltou
    if (houve('estourou')?.n === 0 && v.missao?.metas.some(m => m.id === 'bala' && !m.feita)) dizNoAlto('Os pontos abriram. Tem outra bala.', 3.2);
    if (houve('apagao')?.ligado) dizNoAlto('Queimou a bateria!', 2.6, true);
    // o limite de erros se ve nas marcas da caixa; o texto diz o que acontece nele
    const naCaixa = v.eu.func === 'caixinha', trocou = houve('embaralhou')?.porErro, quantos = ['', 'Um erro', 'Dois erros', 'Três erros'][houve('erro')?.n ?? 0];
    if (trocou && (naCaixa || v.eu.manual)) dizNoAlto(naCaixa ? `${quantos}: os desenhos trocaram.` : `${quantos}: a ordem trocou.`, 3, true);
    else if (naCaixa && quantos) dizNoAlto(`${quantos}. No próximo, tudo troca.`, 2.8, true);
    // a caixinha solta parece o fim, e nao e: enquanto apita, a policia sabe onde a van esta
    if (houve('solta')) dizNoAlto('Ainda apita! Grude num caminhão.', 4.2, true);
    if (houve('grudou')) dizNoAlto('A polícia foi atrás do caminhão.', 4, true);
    if (v.etapa !== etapaVista) {
      etapaVista = v.etapa; const texto = v.modo === 'fase' ? v.missao?.tempo < FRASE + .5 && ABRE[v.missao.id] || ETAPAS[v.etapa] : null;
      if (texto && v.etapaT < FRASE) dizNoAlto(texto, FRASE - v.etapaT);
    }
    if (ditos.length && (ditos[0].t -= dt) <= 0) ditos.shift();
    const texto = v.aviso ? v.aviso.map(a => FALTA[a]).join(' ') : ditos[0]?.texto ?? null;
    if (texto && frase.textContent !== texto) frase.textContent = texto;
    frase.classList.toggle('some', !texto);
  }
  // sozinho, ou para quem entrou sem microfone
  function pedidos(v, nome, rede, dt) {
    const semVoz = !!solo || rede.sala?.gente?.find(g => g.lugar === v.eu.lugar)?.mic === false,
      mostra = nome !== null && PEDEM.has(nome) && !v.eu.manual && !v.porta?.grudou && semVoz && v.outros.some(o => o.func === 'volante');
    pede.classList.toggle('some', !mostra); pede.dataset.nome = nome ?? '';
    if (resposta && (resposta.t -= dt) <= 0) resposta = null;
    pede.classList.toggle('nao', !!resposta?.nao);
  }

  return {
    get livre() { return !cartao; },
    get frase() { return escrito(); },
    // ninguem dirige, e o aviso vermelho esta no alto
    get parando() { return parando; },
    abre() { capa.append(raiz); },
    /** As teclas de pedir que estao apertadas agora, para acender. */
    pedindo(teclas) { for (const p of pede.querySelectorAll('p')) p.classList.toggle('sim', teclas.has(p.dataset.c)); },
    quadro(v, ev, { rede, cena, nome, dt }) {
      relogio += dt;
      const s = relogio;
      const daVan = v.eu.manual ? null : cena; // com o tablet aberto, o que dizem vai para o alto: em cima dele taparia um desenho
      const caiu = solo ? null : rede.sala?.pausa;
      ouve(v, ev); pessoas(v, cena ? 'van' : nome, s); vozesNaVan(v, daVan, s); falam(v, daVan, dt); semNinguem(v, ev, daVan, dt, !!caiu); marcas.quadro(v, cena, parando); euNaCena(v, cena); bipe(v, nome, dt); objetivo(v, dt);
      anuncia(v, ev, dt); pedidos(v, nome, rede, dt);
      if (nome) poe(alto.style, 'top', (v.eu.manual ? 8 : vazio.classList.contains('some') || vazio.classList.contains('lateral') ? ALTURA[nome] ?? 30 : COM_AVISO) + 'px');
      const t = rede.estado === 'voltando'
          ? 'Voltando para a van...'
          : caiu ? `A conexão ${caiu.map(p => DE[p]).join(' e ')} caiu. A fuga espera.` : null;
      if (t) poe(recado, 'textContent', t);
      recado.classList.toggle('some', !t);
    },
    menu() { // Esc. Com mais gente a fuga nao para, so aparece a saida; sozinho, o jogo espera
      capa.dispatchEvent(new CustomEvent('toque', { detail: cartao ? 'volta' : 'escolhe' }));
      if (cartao) { cartao.remove(); cartao = null; capa.parentElement.classList.add('jogando'); pausa(false); return; }
      capa.parentElement.classList.remove('jogando'); pausa(true);
      cartao = cria('cartao resultado', solo
        ? `<h2>Pausa</h2><div class="pilha"><button type="button" data-a="volta">Continuar ${tecla('Esc')}</button><button type="button" data-a="repete">Recomeçar a missão</button><button type="button" class="escuro" data-a="sai">Escolher outra missão</button></div>`
        : `<h2>A fuga continua</h2><div class="pilha"><button type="button" data-a="volta">Voltar ${tecla('Esc')}</button><button type="button" data-a="mudo">${voz.calado ? 'Ligar o microfone' : 'Desligar o microfone'}</button><button type="button" class="escuro" data-a="sai">Sair da sala</button></div>`
      );
      capa.append(cartao);
      cartao.onclick = e => {
        const a = e.target.closest('button')?.dataset.a;
        if (a === 'volta') this.menu();
        if (a === 'mudo') { voz.calado = !voz.calado; voz.mudo(voz.calado); this.menu(); }
        if (a === 'repete') solo.aoRepetir();
        if (a === 'sai') aoSair();
      };
    },
    fecha() { raiz.remove(); cartao?.remove(); },
  };
}
