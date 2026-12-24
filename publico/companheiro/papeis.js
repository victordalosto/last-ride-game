// Quem faz o quê. Todos fazem a mesma conta com o que veem, então quase sempre concordam sem precisar conversar.
import { GENTE, LUGARES } from '../../regras/numeros.js';
import { POR_SEGUNDO, limita, menor } from './mente.js';

const MAO = { volante: 'volante', cirurgia: 'cirurgia', caixinha: 'caixinha', porta: 'caixinha', massagem: 'massagem' };
const FOGO_GRANDE = 0.6; // daqui em diante, quem não larga o que está fazendo larga
const COM_POLICIA = 60, DINHEIRO_CADA = 40; // a que distância vale ir para a arma, e de quanto em quanto tempo ele joga dinheiro, que é o placar
/** O que a pessoa que manda está fazendo. Isso é dela, e os companheiros ficam com o resto. */
const DELA = { volante: 'volante', cirurgia: 'cirurgia', massagem: 'massagem', caixinha: 'rastreador', porta: 'rastreador', arma: 'arma', fogo: 'fogo' }, NA_MAO = { caixinha: 'rastreador', maco: 'dinheiro', extintor: 'fogo' };
const GUARDA = 5, GUARDADOS = new Set(['arma', 'cirurgia', 'massagem', 'rastreador']); // ela caiu ou saiu dali: por estes segundos ninguém assume o lugar
const papelDela = g => g.func ? DELA[g.func] : NA_MAO[g.naMao] ?? (g.manual ? 'manual' : null);

/** chefe: diz o lugar da pessoa com quem ele joga, ou null se são todos companheiros. */
export function criaPapeis(m, chefe) {
  const cansaco = {}, { sabe, nao } = m; let era = null; // era: { lugar, papel, t }, onde a pessoa estava há pouco

  /** Quanto a mão de cada um já aguentou: todos veem quem está onde, e há quanto tempo. */
  function anota(v) {
    const dt = 1 / POR_SEGUNDO, M = v.outros.filter(o => o.ligado).length >= 2 ? 1 : 2;
    for (const g of [v.eu, ...v.outros]) {
      const c = cansaco[g.lugar] ??= { volante: 0, cirurgia: 0, caixinha: 0, massagem: 0 };
      if (v.missao.solo) continue;
      for (const mao in c) {
        const usa = g.func && MAO[g.func] === mao && g.manda, aguenta = mao === 'massagem' ? GENTE.massagemTreme : GENTE.treme * (mao === 'cirurgia' && g.prof === 'cir' ? GENTE.cirurgiao : 1);
        c[mao] = limita(c[mao] + (usa ? dt / (aguenta * M) : -dt * 1.2 / (mao === 'massagem' ? GENTE.massagemFirma : GENTE.firma)), 0, 1.2);
      }
    }
    if (v.eu.func && v.eu.manda) cansaco[m.lugar][MAO[v.eu.func]] = v.eu.cansaco;
  }

  function papel(v) {
    const todos = [v.eu, ...v.outros].filter(g => g.ligado !== false).sort((a, b) => a.lugar - b.lugar), manda = chefe(), ela = todos.find(g => g.lugar === manda), feito = ela && papelDela(ela);
    if (manda === m.lugar) return feito ?? 'livre'; // o lugar já é dela, e ele só termina o gesto que estava no meio
    if (GUARDADOS.has(feito)) era = { lugar: manda, papel: feito, t: m.t };
    const guardado = era?.lugar === manda && m.t - era.t < GUARDA ? era.papel : null, dela = papel => papel === feito || papel === guardado;
    let livres = todos.filter(g => g !== ela);
    const papeis = new Map(), dois = todos.length < 3, c = g => cansaco[g.lugar], comCaixa = g => g.naMao === 'caixinha' || g.func === 'caixinha' || g.func === 'porta';
    const da = (qual, nota) => { if (!livres.length || dela(qual)) return; const g = menor(livres, nota); papeis.set(g.lugar, qual); livres = livres.filter(o => o !== g); };
    const ferida = !sabe.fechada && !nao('ferida'), busca = v.etapa === 'bipe' && !sabe.foi && !nao('rastreador'), aBala = !sabe.balaFora && !nao('bala');
    da('volante', g => {
      const cansou = c(g).volante;
      if (g.func === 'volante' && g.manda) return cansou > 1.03 ? 4 : v.etapa === 'respiro' && cansou > 0.45 ? 3.4 : -5;
      return 1 + Math.abs(g.x - LUGARES.volante) / 4 + 4 * cansou + (busca && comCaixa(g) || g.naMao === 'extintor' ? 9 : 0) + (g.func === 'cirurgia' && aBala ? 2 : 0) + (g.func === 'volante' ? -1.5 : 0);
    });
    const perto = (x, func, mao) => g => Math.abs(g.x - x) / 6 + 3 * (c(g)[mao] ?? 0) - (g.func === func ? (g.manda ? 3 : 1) : 0);
    const opera = g => perto(LUGARES.ferida, 'cirurgia', 'cirurgia')(g) - (g.prof === 'cir' ? 1 : 0), procura = g => (comCaixa(g) ? -9 : 0) - (g.prof === 'ati' ? 1 : 0) + 3 * c(g).caixinha;
    // com polícia por perto, alguém na arma. Quem já está nela espera a próxima, se ninguém precisa dele na gaze
    const atiram = !nao('arma') && (v.policia.perto !== null && v.policia.perto < COM_POLICIA || v.etapa !== 'calma' && todos.some(g => g.func === 'arma') && (!ferida || dela('cirurgia'))), armada = () => dela('arma') || [...papeis.values()].includes('arma'), atira = () => { if (atiram) da('arma', g => perto(LUGARES.arma, 'arma')(g) - (g.prof === 'ati' ? 1 : 0)); };
    // o fogo é de quem estiver mais à toa. Se só sobrou um, ele larga o que faz quando o fogo cresce
    if (v.fogo && !nao('fogo') && (v.apagao || livres.length > 1 || v.fogo.tamanho > FOGO_GRANDE || todos.some(g => g.naMao === 'extintor'))) da('fogo', g => (g.naMao === 'extintor' ? -9 : Math.abs(g.x - LUGARES.extintor) / 6) + (comCaixa(g) ? 4 : g.func === 'massagem' ? 5 : g.func === 'cirurgia' && g.manda ? 3 : 0));
    if (v.etapa === 'parada') {
      if (!nao('massagem')) da('massagem', g => g.func === 'massagem' ? (c(g).massagem < 1 ? -5 : 1.2) : 3 * c(g).massagem + Math.abs(g.x - LUGARES.ferida) / 9);
      if (v.missao.solo) atira(); // sozinho ninguém cansa, e não precisa revezar
      da('reveza', () => 0);
    } else if (busca) {
      if (dois && ferida && aBala && v.etapaT < 25) da('cirurgia', opera);
      da('rastreador', procura);
      const achou = v.outros.some(o => o.func === 'caixinha');
      if (ferida) da('cirurgia', opera); else if (!achou) atira();
      da('manual', () => 0);
    } else {
      if (ferida && !(dois && v.etapa === 'corrida' && sabe.balaFora)) da('cirurgia', opera); // com dois, um só cuida da gaze e da arma
      atira();
      if (v.etapa === 'corrida' && m.ha('muitas') < 6 && m.ha('joguei') > DINHEIRO_CADA && armada() && !nao('dinheiro')) da('dinheiro', () => 0); // só quem sobra: a arma vale mais
      if (ferida && !dela('cirurgia') && !nao('ajuda')) da('ajuda', () => 0); // se quem opera é a pessoa, a gaze é dela: cortar e limpar é o jogo dela
    }
    return papeis.get(m.lugar) ?? 'livre';
  }
  return { anota, papel };
}
