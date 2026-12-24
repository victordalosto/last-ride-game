// Ensina sem manual: um mouse ao lado de cada mao e as teclas, ate cada uma ser usada duas vezes. O navegador lembra.
const GUARDA = 'uc-dicas', BASTA = 2;
const le = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) ?? {}; } catch { return {}; } };
const grava = u => { try { localStorage.setItem(GUARDA, JSON.stringify(u)); } catch { /* sem guarda, ensina de novo na proxima */ } };

export const tecla = t => `<span class="tecla">${t}</span>`;
// o mouse com o botao daquela mao aceso. lado: 'e' ou 'd'
export const mouse = (lado, cor = 'var(--cir)', a = 58) =>
  `<svg width="${a * .72}" height="${a}" viewBox="-21 -29 42 58" fill="none" stroke="#1d1626" stroke-width="4" stroke-linejoin="round"><rect x="-19" y="-27" width="38" height="54" rx="18" fill="#f5ead9"/><path d="${lado === 'e'
    ? 'M0 -27 H-1 Q-19 -27 -19 -9 V-4 H0 Z'
    : 'M0 -27 H1 Q19 -27 19 -9 V-4 H0 Z'}" fill="${cor}"/><path d="M-19 -4 H19 M0 -27 V-4"/><rect x="-3" y="-19" width="6" height="10" rx="3" fill="#f5ead9" stroke-width="2.6"/></svg>`;
// o botao tem de ficar apertado, e isso vai escrito em cima
export const segure = texto => `<span class="segure"><small>segure</small>${texto}</span>`;
// a letra vale o mesmo que a seta
export const ou = (...teclas) => `<span class="ou">${teclas.map(l => [l].flat().map(tecla).join('')).join('<small>ou</small>')}</span>`;
const risco = (d, largo, alto, vista, fora, dentro) => `<svg width="${largo}" height="${alto}" viewBox="${vista}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#1d1626" stroke-width="${fora}"/><path d="${d}" stroke="#f7a65a" stroke-width="${dentro}"/></svg>`;
// a seta curva que diz que a bala rola com a van
export const setaCurva = risco('M12 32 Q60 -4 104 26 M104 26 l-21 -3 M104 26 l-5 -20', 120, 46, '0 0 120 46', 13, 6);
export const seta = para => risco({
  baixo: 'M17 5 V32 M7 22 L17 33 L27 22', cima: 'M17 35 V8 M7 18 L17 7 L27 18',
  direita: 'M3 20 H30 M20 10 L31 20 L20 30', esquerda: 'M31 20 H4 M14 10 L3 20 L14 30'
}[para], 34, 40, '0 0 34 40', 12, 6);
export const pilha = (...x) => `<span class="pilhada">${x.join('')}</span>`;

// Para que lado a bala sumiu. teclas: as que trazem de volta. faz: o que dizer a quem dirige. pede: o que quem opera diz, e antes,
// se a van esta sem folga para isso. so: o que a tecla pede ao companheiro, para quem joga sozinho. vai: para onde a bala vem
export const LADOS = {
  fundo: { teclas: ['S', '↓'], faz: 'freia: a bala vem', pede: 'peça para frear', antes: 'peça para embalar e frear', so: 'peça: freia', vai: 'baixo' },
  perto: { teclas: ['W', '↑'], faz: 'acelera: ela volta', pede: 'peça para acelerar', antes: 'peça para frear e acelerar', so: 'peça: acelera', vai: 'cima' },
  esquerda: { teclas: ['D', '→'], faz: 'vira: ela rola', pede: 'peça: vira à direita', so: 'peça: direita', vai: 'direita' },
  direita: { teclas: ['A', '←'], faz: 'vira: ela rola', pede: 'peça: vira à esquerda', so: 'peça: esquerda', vai: 'esquerda' },
};
// um texto ao lado da bala escondida, com a seta do lado certo
export const juntoDaBala = (texto, para) => {
  const t = `<span>${texto}</span>`, s = seta(para);
  return para === 'baixo' ? pilha(t, s) : para === 'cima' ? pilha(s, t) : para === 'direita' ? t + s : s + t;
};
// o que deu errado na ferida, dito na hora para a pessoa entender
export const PORQUES = {
  riscou: 'saiu da faixa: leve a mira pela linha', arrastou: 'a van arrastou: solte na curva', furou: 'fora da marca: mire no ponto', vazio: 'só dentro do círculo',
  puxou: 'a van puxou: corrija com o mouse', encostou: 'encostou na borda: fique no círculo',
  tranco: `no tranco, segure com ${tecla('Espaço')}`, mao: 'soltou: segure o botão até sair', segurou: `${tecla('Espaço')} solta a bala`,
  acelerou: 'a van acelerou: ela volta para o fundo', estourou: `o ponto estourou: no tranco, ${tecla('Espaço')}`
};
export const porque = ev => {
  const e = ev.findLast(e => e.e === 'espetada' && e.por || e.e === 'escapou' || e.e === 'vazio' || e.e === 'estourou'), qual = e && (e.por ?? e.e);
  return PORQUES[qual] ? qual : null;
};

export function criaDicas(raiz) {
  let usos = le(); const caixas = new Map();
  return {
    sabe: id => (usos[id] ?? 0) >= BASTA, nunca: id => !usos[id],
    usou(id) { if ((usos[id] ?? 0) < BASTA) { usos[id] = (usos[id] ?? 0) + 1; grava(usos); } },
    esquece() { usos = {}; grava(usos); },
    // aparece em (x, y) da tela enquanto `quando` for verdade e a pessoa ainda nao souber
    mostra(id, quando, x, y, html, { pisca = false, solta = false, sempre = false } = {}) {
      let c = caixas.get(id);
      const sim = quando && (sempre || !this.sabe(id));
      if (!c) {
        if (!sim) return;
        c = document.createElement('div'); c.className = 'dica some'; c.innerHTML = html;
        c.dataset.dica = id; raiz.append(c); caixas.set(id, c); c.offsetWidth;
      }
      if (c.sim !== sim) { c.sim = sim; c.classList.toggle('some', !sim); }
      if (!sim) return;
      if (c.px !== x || c.py !== y) { c.px = x; c.py = y; c.style.left = x + 'px'; c.style.top = y + 'px'; }
      c.classList.toggle('pisca', pisca); c.classList.toggle('solta', solta);
    },
    troca(id, html) { const c = caixas.get(id); if (c) c.innerHTML = html; },
    limpa() { for (const c of caixas.values()) c.remove(); caixas.clear(); },
  };
}
