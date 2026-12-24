// A rede engasga, como pode acontecer com quem entra pela internet: cada imagem, malha e som falha na primeira vez, desde a entrada. E no meio
// da fuga o lugar para onde a pessoa vai falha muitas vezes seguidas. O jogo tem de abrir, e cada tela tem de aparecer.
// uso: node testes/navegador/engasgo.mjs
import { abreChrome, abreJogo } from './chrome.mjs';
import { ate, espera, roteiro } from './apoio.mjs';
import { LUGARES } from '../../regras/numeros.js';

const { confere, captura, fim } = roteiro('a rede engasga'), jogo = await abreJogo(), nav = await abreChrome({ notebook: true });
try {
  const pg = await nav.newPage(), vezes = new Map(), estouros = []; let mudo = null, falhou = 0; pg.on('pageerror', e => estouros.push(e.message));
  await pg.setRequestInterception(true);
  pg.on('request', q => {
    const { pathname: p } = new URL(q.url()), n = (vezes.get(p) ?? 0) + 1; vezes.set(p, n);
    if (/^\/(imagens|malhas|sons)\//.test(p) && (n === 1 || mudo?.test(p))) { falhou++; return q.abort('connectionreset'); }
    q.continue();
  });
  await pg.goto(jogo.url + '/?qualidade=baixa'); const abriu = await ate(pg, () => window.__uc?.tela && document.querySelector('.entrada .botoes'), 30000); confere(abriu, 'a entrada abre'); if (!abriu) throw new Error('nem a entrada abriu');
  await pg.evaluate(() => { __uc.joga({ missao: 'fuga', lugar: 0, dificil: false }); }); confere(await ate(pg, () => __uc.v()?.eu.func === 'volante' && __uc.tela.lugar === 'volante', 60000), `a fuga começa, com ${falhou} arquivos que falharam na primeira vez`);
  confere(!await pg.evaluate(() => /Não deu para carregar/.test(document.body.innerText)), 'sem o aviso de que não carregou'); await captura(pg, 'engasgo-1-volante.png');
  // cada lugar, trocando de personagem: o que cada um está fazendo aparece
  for (const [tecla, lugar] of [['2', 1], ['3', 2], ['1', 0]]) { await pg.keyboard.press(tecla); confere(await ate(pg, l => { const v = __uc.v(); return v.eu.lugar === l && __uc.tela.lugar === (v.eu.func ?? 'van'); }, 20000, lugar), `troca para o ${tecla}: a tela dele aparece`); }
  // a rede some bem quando a pessoa vai para a porta: a tela não vem, ela vê a van. Voltou a rede, a tela vem sozinha
  mudo = /\/imagens\/porta\//; await pg.evaluate(x => {
    const p = __uc.solo.partida, g = p.gente[0]; Object.assign(p.rastreador, { estado: 'solto', dentes: 4 }); Object.assign(g, { func: null, naMao: 'caixinha', x, vx: 0, caido: 0 }); __uc.solo.acao({ a: 'usa' });
    window.__calma = setInterval(() => { p.policia.cerco = 0; p.coracao.gasto = 0; p.ferida.perdido = 0; p.viaturas.length = 0; p.rua.carros.length = 0; p.rua.coisas.length = 0; g.caido = 0; }, 30);
  }, LUGARES.porta);
  await espera(9000); const antes = await pg.evaluate(() => ({ func: __uc.v().eu.func, tela: __uc.tela.lugar })); confere(antes.func === 'porta' && antes.tela !== 'porta', `sem rede por 9 segundos, ele está na porta e a tela mostra ${antes.tela}`);
  mudo = null; confere(await ate(pg, () => __uc.v().eu.func !== 'porta' || __uc.tela.lugar === 'porta', 9000) && await pg.evaluate(() => __uc.tela.lugar === 'porta'), 'a rede voltou, e a porta aparece sozinha'); await captura(pg, 'engasgo-2-porta.png');
  confere(!estouros.length, `nada estourou na página ${estouros.slice(0, 3).join(' | ')}`);
} catch (e) { confere(false, e.message); } finally { await nav.close(); await jogo.fecha?.(); }
process.exit(fim() ? 0 : 1);
