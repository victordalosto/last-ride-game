// Abre cada cena da fuga quando ela vai ser precisa e solta as imagens das que ja passaram: a placa de video guarda so o que usa.
import { FOGO } from '../../regras/numeros.js';
import { lugarDoFogo } from './fogo.js';

const CENAS = {
  van: [() => import('./van.js'), 'criaVan'], volante: [() => import('./volante.js'), 'criaVolante'],
  cirurgia: [() => import('./cirurgia.js'), 'criaCirurgia'], caixinha: [() => import('./caixinha.js'), 'criaCaixinha'],
  porta: [() => import('./porta.js'), 'criaPorta'], massagem: [() => import('./massagem.js'), 'criaMassagem'],
  arma: [() => import('./arma.js'), 'criaArma'], fogo: [() => import('./fogo.js'), 'criaFogo'],
  manual: [() => import('../palco/tablet.js'), 'criaTablet'],
};
// o que se usa a fuga inteira, o que so se usa em parte dela, e o que cada etapa vai pedir
const SEMPRE = ['van', 'cirurgia', 'volante', 'arma', 'fogo'], AS_VEZES = ['caixinha', 'porta', 'massagem', 'manual'];
const VEM = {
  calma: ['manual', 'caixinha'], bipe: ['manual', 'caixinha', 'porta'], respiro: ['massagem'], parada: ['massagem'], corrida: []
};
const DEPOIS = 1500; // ms. So solta depois da passagem de uma cena para a outra, que ainda desenha com a que saiu

// a van em corte e a mesma para os tres: quem troca de personagem sempre tem o que ver enquanto o lugar novo carrega
const chaveDe = (nome, prof) => nome === 'van' ? 'van' : nome + ' ' + prof;
// sozinho, a pessoa troca de personagem quando quiser: conta tambem a cena em que cada um dos outros esta
const dosOutros = v => v.missao?.solo ? v.outros.filter(o => CENAS[o.func]) : [];
const queixa = e => console.error(e);

export function criaElenco(palco) {
  const feitas = new Map(), pedidos = new Map(), nomes = new Map(), pedidas = new Set();
  let agora = null, visto = null, relogio = 0, fila = Promise.resolve();

  function pede(nome, prof) {
    const chave = chaveDe(nome, prof);
    pedidas.add(nome);
    if (pedidos.has(chave)) return pedidos.get(chave);
    const [abre, cria] = CENAS[nome];
    const p = abre().then(async m => {
      nomes.set(chave, m.IMAGENS(prof));
      if (feitas.has(chave)) await palco.comp.carrega(m.IMAGENS(prof)); else feitas.set(chave, await m[cria](palco, prof));
      return feitas.get(chave);
    });
    p.catch(() => pedidos.delete(chave)); pedidos.set(chave, p);
    return p;
  }
  // solta o que ninguem usa agora nem pediu desde que a etapa mudou
  function solta() {
    const v = visto, usa = new Set([v.eu.func, ...VEM[v.etapa] ?? [], ...dosOutros(v).map(o => o.func), ...pedidas]);
    for (const n of AS_VEZES) if (!usa.has(n)) {
      palco.comp.solta(n + '/');
      for (const k of [...pedidos.keys()]) if (k.startsWith(n + ' ')) pedidos.delete(k);
    }
    for (const onde of Object.keys(FOGO.onde)) if (v.fogo?.onde !== onde) palco.comp.solta(lugarDoFogo(onde));
  }

  return {
    pede,
    // a cena, se ja da para desenhar com ela
    cena(nome, prof) {
      const chave = chaveDe(nome, prof);
      return feitas.has(chave) && palco.comp.tem(nomes.get(chave)) ? feitas.get(chave) : null;
    },
    // na sala: o que a fuga usa desde o comeco, sem pressa
    async prepara(prof) { palco.comp.semPressa = true; for (const n of SEMPRE) await pede(n, prof); },
    // quando algo muda, busca o que vem, uma cena de cada vez, para nao engasgar
    segue(v) {
      const outros = dosOutros(v), isto = [v.etapa, v.eu.prof, v.fogo?.onde, ...outros.map(o => o.func + o.prof)].join();
      visto = v;
      if (isto === agora) return;
      agora = isto; palco.comp.semPressa = true;
      pedidas.clear(); clearTimeout(relogio); relogio = setTimeout(solta, DEPOIS);
      // o canto que pegou fogo primeiro: a imagem dele chega antes de alguem chegar com o extintor
      if (v.fogo) fila = fila.then(() => palco.comp.carrega(lugarDoFogo(v.fogo.onde))).catch(queixa);
      // depois onde os outros estao, o que a etapa pede, e o resto: uma missao pode comecar no meio da fuga
      const vem = [...outros.map(o => [o.func, o.prof]), ...[...VEM[v.etapa] ?? [], ...SEMPRE].map(n => [n, v.eu.prof])];
      for (const [n, prof] of vem) fila = fila.then(() => pede(n, prof)).catch(queixa);
    },
    recomeca() { agora = null; clearTimeout(relogio); },
  };
}
