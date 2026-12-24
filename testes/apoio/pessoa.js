// Alguém no lugar da pessoa que joga sozinha: por dentro é um companheiro, mas só faz o que ela pode fazer. O que ele diria a quem dirige vira
// a tecla do pedido, o desenho que ele descreveria vira o botão direito em cima dele, e o número que ele leria vira um clique no tablet.
// Serve sem tela e dentro do navegador.
import { criaCompanheiro, POR_SEGUNDO } from '../../publico/companheiro/companheiro.js';
import { TELA_CAIXA, TELA_TABLET, TABLET } from '../../regras/numeros.js';

const PEDE = { freia: 'freia', acelera: 'acelera', luz: 'luz' }, POR = 48, LER = 30; // por quantos passos a tecla fica apertada, e quanto ela leva para ler um balão
const QUANTO = { freia: 0.4, acelera: 0.7, vira: 0.5, reto: 3, cortando: 5 }; // o balão não diz por quantos segundos: ela chuta
const noTablet = (des, onde) => { const { em, cada } = TELA_TABLET[onde] ?? TELA_TABLET.van, i = TABLET.indexOf(des); return [em[0] + i % 4 * cada[0], em[1] + Math.floor(i / 4) * cada[1]]; };

/** Devolve joga(v, ev): as teclas deste instante. As ações vão direto para solo.acao. aoFalar(f): o que ela pediria em voz alta. */
export function criaPessoa(solo, { habilidade = .85, semente = 7, aoFalar = () => {} } = {}) {
  // sozinha, chegar na ferida é operar, porque o companheiro sai: por isso ela não vai só segurar a gaze
  const robo = criaCompanheiro({ lugar: solo.lugar, habilidade, semente, manias: ['ajuda'] }); let teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] }, evs = [], agenda = [], ouviu = [], ultimo = -1;
  function traduz(f, v) {
    aoFalar(f); const o = f.o === 'vira' ? f.lado < 0 ? 'esquerda' : 'direita' : PEDE[f.o], i = v.caixa?.botoes?.findIndex(b => b.des === f.des) ?? -1;
    if (o) { solo.acao({ a: 'pede', o, liga: true }); agenda.push({ em: v.tique + POR, a: 'pede', o, liga: false }); }
    else if (f.o === 'desenho' && i >= 0) solo.acao({ a: 'pergunta', p: TELA_CAIXA.botoes[i].map((x, k) => x + (v.caixa.balanco?.[k] ?? 0)) });
    else if (f.o === 'numero' && v.eu.manual) solo.acao({ a: 'responde', p: noTablet(f.des, v.eu.func ?? 'van') });
  }
  return (v, ev) => {
    evs.push(...ev); for (const f of ev) if (f.e === 'fala' && f.de !== solo.lugar) ouviu.push({ em: v.tique + LER, f }); // o que os companheiros dizem ela lê no balão
    ouviu = ouviu.filter(q => { if (q.em > v.tique) return true; robo.ouve({ seg: QUANTO[q.f.o], ...q.f, demorou: LER / 60 }); return false; });
    const vez = Math.floor(v.tique * POR_SEGUNDO / 60);
    if (vez !== ultimo) { ultimo = vez; const r = robo.ve(v, evs); evs = []; teclas = r.teclas; agenda.push(...r.acoes); for (const f of r.falas) traduz(f, v); }
    agenda = agenda.filter(a => { if ((a.em ?? 0) > v.tique) return true; const { em, k, ...d } = a; solo.acao(d); return false; });
    return teclas;
  };
}
