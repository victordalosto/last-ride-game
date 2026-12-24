// As marcas da van em corte: um desenho em cada coisa que da para usar, uma lupa em cada esconderijo, e o que a tecla E faz na mais perto.
import { GENTE } from '../../regras/numeros.js';
import { naVan } from './van.js';
import { tecla } from '../dicas.js';

const D = (...d) => d.map(d => `<path d="${d}"/>`).join('');
export const ICONES = {
  volante: '<circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="3.5"/>' + D('M6.5 17 L16.5 19 M33.5 17 L23.5 19 M20 23.5 V34'),
  ferida: D('M13 34 V17 C13 10 17 6 20 5 C23 6 27 10 27 17 V34 Z M13 27.5 H27'),
  massagem: D('M20 33 C5 23 6 9 14 9 C18 9 20 12 20 14 C20 12 22 9 26 9 C34 9 35 23 20 33 Z'),
  arma: '<circle cx="20" cy="20" r="11"/>' + D('M20 4 V13 M20 27 V36 M4 20 H13 M27 20 H36'),
  extintor: '<rect x="14" y="14" width="13" height="21" rx="4.5"/>' + D('M17 14 V9 H25 M20 9 L12 7 C8 9 8 14 9 20'),
  fogo: D('M20 5 C23 12 31 15 31 24 A11 11 0 0 1 9 24 C9 19 12 17 13 13 C16 15 17 17 17 19 C20 16 21 11 20 5 Z'),
  caixinha: '<rect x="7" y="17" width="19" height="16" rx="3"/><circle cx="13" cy="25" r="1.6"/>' + D('M22 17 V9 M27 5.5 A7 7 0 0 1 27 13 M31.5 2.5 A12 12 0 0 1 31.5 16'),
  porta: D('M4 27 V11 H22 V27 M22 17 H30 L36 23 V27 H4') + '<circle cx="11" cy="29" r="3.6"/><circle cx="29" cy="29" r="3.6"/>',
  mala: '<rect x="5" y="11" width="30" height="18" rx="2.5"/><circle cx="20" cy="20" r="4.6"/>', jogar: D('M33 20 H9 M18 11 L9 20 L18 29'),
  janela: '<rect x="7" y="8" width="26" height="24" rx="3"/>' + D('M20 8 V32'), lupa: '<circle cx="17" cy="17" r="10"/>' + D('M25 25 L34 34'),
  visto: D('M11 11 L29 29 M29 11 L11 29'), manual: '<rect x="8" y="5" width="24" height="30" rx="3"/>' + D('M14 13 H26 M14 20 H26 M14 27 H21'), anda: '<circle cx="21" cy="8" r="4"/>' + D('M21 13 L19 23 L25 28 V36 M19 23 L14 29 L8 33 M21 15 L28 20 M20 15 L12 19')
};
export const icone = (nome, tam = 30) => `<svg class="icone" width="${tam}" height="${tam}" viewBox="0 0 40 40">${ICONES[nome] ?? ''}</svg>`;

// o que a tecla E faz em cada lugar, sozinho e com alguem la
const FAZ = {
  volante: ['dirige', 'segura junto'], ferida: ['opera', 'ajuda com a gaze'], massagem: ['faz a massagem', 'reveza'], arma: ['atira', 'espere sair'], extintor: ['pega o extintor'],
  fogo: ['apaga o fogo', 'ajuda a apagar'], caixinha: ['cuida da caixinha', 'espere sair'], porta: ['gruda no caminhão', 'espere sair'], mala: ['pega dinheiro'], jogar: ['joga na rua']
};
// a que altura da van fica a marca de cada um
const ALTO = { volante: 2.72, ferida: 1.72, massagem: 1.9, arma: 2.3, extintor: 1.75, fogo: 1.35, caixinha: .85, porta: 2.35, mala: .52, jogar: 2.3, janela: 2.62 };
const LUPA = { maca: .62, armario: 1.42, porta: 1.1, banco: .5, mapa: 2.15 };

export function criaMarcas(raiz) {
  const casa = document.createElement('div'), feitas = new Map();
  casa.className = 'marcas-van'; raiz.append(casa);
  function marca(chave, desenho) {
    let m = feitas.get(chave);
    if (!m) {
      const d = document.createElement('div'); d.className = 'marca'; d.innerHTML = `<i>${icone(desenho)}</i><span></span>`; casa.append(d);
      feitas.set(chave, m = { d, i: d.firstChild, texto: d.lastChild, desenho, dito: '' });
    }
    if (m.desenho !== desenho) { m.desenho = desenho; m.i.innerHTML = icone(desenho); }
    return m;
  }
  return {
    /** cena: a van em corte, ou null quando a pessoa esta em outro lugar. parando: ninguem dirige, e a marca do volante fica vermelha. */
    quadro(v, cena, parando = false) {
      casa.classList.toggle('some', !cena || v.eu.manual);
      if (!cena || v.eu.manual) return;
      const [mx, my, ml] = cena.mundo, k = 1280 / ml, usadas = new Set(), { eu } = v, livre = !eu.fazendo && eu.caido <= 0, f = livre ? eu.frente : null;
      // [chave, desenho, x, altura, jeito, o que dizer]
      const poe = (chave, desenho, x, alto, { perto = false, chama = false, perigo = false, apagada = false, p = null, texto = '' }) => {
        const m = marca(chave, desenho), [px, py] = naVan(x, alto, .5); usadas.add(chave);
        m.d.style.transform = `translate(${((px - mx) * k).toFixed(1)}px, ${((py - my) * k).toFixed(1)}px) translate(-50%, -50%)`;
        m.d.className = 'marca' + (perto ? ' perto' : '') + (chama ? ' chama' : '') + (perigo ? ' perigo' : '') + (apagada ? ' apagada' : '') + (p === null ? '' : ' enche');
        if (p !== null) m.d.style.setProperty('--p', p.toFixed(3));
        if (m.dito !== texto) { m.dito = texto; m.texto.innerHTML = texto; }
      };
      for (const l of v.lugares ?? []) {
        const { nome, x, ocupado, chama } = l, perto = !!f && f.nome === nome && Math.abs(f.x - x) < .3, de = ocupado !== null && ocupado !== eu.lugar;
        const p = eu.fazendo && { pega: ['mala', 'extintor'], joga: ['jogar'] }[eu.fazendo.o]?.includes(nome) && Math.abs(eu.x - x) < GENTE.alcance ? eu.fazendo.p : null;
        if (nome === 'janela') { // a unica que nao e com E
          const aqui = livre && Math.abs(eu.x - x) < GENTE.alcance;
          if (aqui && !f || v.barulho.total > .5 && v.van.janela) poe(nome, nome, x, ALTO.janela, { perto: aqui && !f, texto: aqui && !f ? `${tecla('V')} ${v.van.janela ? 'fecha' : 'abre'} a janelinha` : '' });
          continue;
        }
        poe(nome, nome, x, ALTO[nome] ?? 1.5, { perto, chama, perigo: parando && nome === 'volante', p, apagada: de && !perto, texto: perto ? `${tecla('E')} ${FAZ[nome]?.[de ? 1 : 0] ?? FAZ[nome]?.[0] ?? ''}` : nome === 'porta' && chama ? 'leve para cá' : '' });
      }
      for (const { nome, x, visto } of v.esconderijos ?? []) {
        const aqui = Math.abs(eu.x - x) < GENTE.alcance, perto = !!f?.procura && aqui, p = eu.fazendo?.o === 'procura' && aqui ? eu.fazendo.p : null;
        poe('lupa-' + nome, visto ? 'visto' : 'lupa', x, LUPA[nome], { perto: perto || p !== null, apagada: visto, chama: !visto && !perto && p === null, p, texto: perto && !visto ? `<small>segure</small>${tecla('E')} procura` : '' });
      }
      for (const [chave, m] of feitas) if (!usadas.has(chave)) { m.d.remove(); feitas.delete(chave); }
    },
  };
}
