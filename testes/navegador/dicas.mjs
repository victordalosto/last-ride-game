// Passa por todas as cenas, com e sem a frase da etapa na tela, e confere as dicas: cada uma aparece onde deve, inteira, e nada se
// cruza: dica, frase, retrato, antena, o que a tecla E faz. No fim, cobra as que nunca apareceram.
// uso: node testes/navegador/dicas.mjs [parte do nome ...]     Sem nada, cobra as que nunca apareceram. Desenha por software. Capturas do que falhar em testes/saida/dicas-*.png
import path from 'node:path';
import { abreChrome, abreJogo, vigia, SAIDA } from './chrome.mjs';

const DE_PE = { pose: 'parado', fazendo: null }, NA_CAIXINHA = { func: 'caixinha', pose: 'ajoelhado' }, COM_ELA = { naMao: 'caixinha' }, SO = { missao: { solo: true } }, BIPANDO = { etapa: 'bipe', bipe: { vol: .6, corte: 4200, arcos: 3, chiado: false, cada: 1, toque: 1190 } },
  presa = (u, w, forca) => ({ van: { forca }, ferida: { parte: 'bala', sangue: .1, bala: { u, w, embaixo: false, coberta: false, presa: true, sobe: .4 }, pinca: { u, w, fechada: true } } }),
  lado = (u, w, embaixo) => ({ ferida: { parte: 'bala', sangue: .1, mao: 'longe', anel: { dentro: false }, bala: { u, w, embaixo, coberta: false, presa: false, sobe: 0, giro: 0 }, pinca: { fora: 0, levantada: false } } }), ACELERA = { v: 16, forca: [0, -.55] },
  viatura = m => ({ id: 91, tipo: 'viatura', z: 466, x: 0, v: 18, lado: 0, prepara: 0, giro: 0, fora: 0, vida: 1, embora: false, ...m }), beco = (z, v, x = 0) => ({
    eu: {}, rua: { v, x, coisas: [{ id: 90, tipo: 'boca', z: 480 + z, x: 4, largo: 8, comp: 16 }], viaturas: [viatura()] }
  });
// [dicas que tem de aparecer (com !, as que nao podem), cena, visao, o que muda nela, o que a pessoa ja sabe, eventos]
const CASOS = [
  ['vira', 'volante', 'volante'],
  ['freia', 'volante', 'volante', {}, ['vira']],
  // a viatura que vem bater: de cada lado, por tras, e o camburao, que nao sai do lugar
  ['joga', 'volante', 'volanteAoLado'], ['joga', 'volante', 'volante', { rua: { viaturas: [viatura({ z: 483, x: 3.4, lado: 1, prepara: .6 })] } }],
  ['breca !joga', 'volante', 'volanteCamburao'], ['escapa !joga', 'volante', 'volante', { rua: { viaturas: [viatura({ z: 472, prepara: .5 })] } }],
  // com uma viatura vindo bater, a dica do farol espera
  ['escapa !farol', 'volante', 'volanteApagado', { rua: { viaturas: [viatura({ z: 472, prepara: .5 })] } }, ['vira', 'freia']],
  // a luz: no trecho sem poste e de quem dirige, no aceso ajuda quem opera
  ['farol', 'volante', 'volanteApagado', {}, ['vira', 'freia']], ['!farol', 'volante', 'volante', {}, ['vira', 'freia']],
  ['devolve', 'volante', 'volante', { ceu: 1, painel: { bateria: 'farol' }, luz: { maca: 0, farol: 1 }, rua: { apagados: [] } }, ['vira', 'freia']],
  ['escuro', 'volante', 'volanteBeco', { luz: { farol: 1, maca: 0 }, painel: { bateria: 'farol' } }, ['vira', 'freia']],
  ['beco', 'volante', 'volante', beco(45, 20)], ['beco', 'volante', 'volante', beco(45, 15, -3.55)],
  ['beco', 'volante', 'volante', beco(45, 15)], ['beco', 'volante', 'volante', beco(5, 15)],
  ['seta', 'volante', 'volante', { rua: { coisas: beco(80, 15).rua.coisas } }, ['vira', 'freia']],
  ['sirene', 'volante', 'volante', { rua: { carros: [{ id: 6, tipo: 'onibus', z: 498, x: 0, v: 10, cor: .2, freia: false }] } }, ['vira', 'freia']],
  // levar a van para a vaga: so quando alguem esta com a caixinha na mao. Longe, atras, afastada e no lugar
  ...[{ alinha: 26, folga: 1.9 }, { alinha: -7, folga: .6 }, { alinha: 1, folga: 2 }, { alinha: 3, folga: .6 }, { alinha: .2, folga: .6, alcanca: true }].map(c => ['encosta', 'volante', 'volanteCaminhao', { outros: [COM_ELA], rua: { caminhao: { alcanca: false, ...c }, viaturas: [] } }]),
  ['!encosta', 'volante', 'volanteCaminhao', { rua: { viaturas: [] } }], ['!encosta', 'volante', 'volanteCaminhao', { outros: [COM_ELA], rua: { caminhao: { grudado: true }, viaturas: [] } }],
  ['reta', 'volante', 'volanteChoque', { painel: { choque: .6 } }],
  ['junto', 'volante', 'volante', { eu: { manda: false, junto: 1 } }],
  ['sai', 'volante', 'volante', { eu: { cansaco: 1 } }, ['vira', 'freia']],
  ['sai', 'volante', 'volante', { eu: { cansaco: 1, junto: 1 } }, ['vira', 'freia']],
  ['manual', 'volante', 'volante', { ...BIPANDO, outros: [NA_CAIXINHA] }, ['vira', 'freia']],
  ['vira troca', 'volante', 'volanteAoLado', { ...SO, rua: { viaturas: [] } }], ['joga', 'volante', 'volanteAoLado', SO, ['troca']],
  // cortar, tirar, costurar
  ['corta', 'cirurgia', 'corte'], ['corta', 'cirurgia', 'corteParado'], ['corta', 'cirurgia', 'corte', SO],
  ...['fundo Escondida', 'perto Perto', 'esquerda Esquerda', 'direita Direita'].flatMap(x => { const [l, V] = x.split(' '); return [['pede-' + l, 'cirurgia', 'cirurgia' + V], ['pede-' + l, 'cirurgia', 'cirurgia' + V, SO]]; }),
  ['pede-fundo', 'cirurgia', 'cirurgiaEscondida', { van: { v: 4.5 } }], ['pede-perto', 'cirurgia', 'cirurgiaPerto', { van: { v: 25.8 } }],
  ['espera !pega', 'cirurgia', 'cirurgia'], ['pega !espera', 'cirurgia', 'cirurgiaAnel'], ['pega', 'cirurgia', 'cirurgiaAnel', SO], ['sobe !volta', 'cirurgia', 'cirurgiaPresa'], ['volta !sobe', 'cirurgia', 'cirurgiaPuxada'],
  ['gaze', 'cirurgia', 'cirurgiaCoberta'], ['gaze', 'cirurgia', 'cirurgiaAjuda', { ferida: { sangue: .4 } }], ['costura', 'cirurgia', 'costura'], ['costura', 'cirurgia', 'costura', SO],
  ['espaco', 'cirurgia', 'costuraPassando'], ['espaco', 'cirurgia', 'cirurgia', {}, ['pega', 'espera']],
  ['luz', 'cirurgia', 'cirurgiaEscura'], ['luz', 'cirurgia', 'cirurgiaEscura', SO], ['!luz', 'cirurgia', 'cirurgiaApagao'],
  ['riscou', 'cirurgia', 'corteParado', {}, [], [{ e: 'espetada', x: 0, por: 'riscou' }]], ['arrastou', 'cirurgia', 'corteParado', {}, [], [{ e: 'espetada', x: 0, por: 'arrastou' }]], ['furou', 'cirurgia', 'costura', {}, [], [{ e: 'espetada', x: 0, por: 'furou' }]],
  ['estourou', 'cirurgia', 'costura', {}, [], [{ e: 'estourou', x: 0, n: 1 }]], ['vazio', 'cirurgia', 'cirurgia', {}, [], [{ e: 'vazio' }]],
  ...['puxou', 'encostou', 'tranco'].map(por => [por, 'cirurgia', 'cirurgia', {}, [], [{ e: 'espetada', x: 0, por }]]),
  ...['mao', 'segurou'].map(por => [por, 'cirurgia', 'cirurgia', {}, [], [{ e: 'escapou', x: 0, por }]]),
  // acelerar leva a bala de volta. Nao no canto de onde ela parte, nem quando foi a dica que pediu; e quem dirige nao fica sabendo
  ['acelerou', 'cirurgia', 'cirurgia', { ...lado(.1, -.3, false), van: ACELERA }],
  ['acelerou', 'cirurgia', 'cirurgia', { ...lado(.1, .2, false), van: ACELERA }],
  ['!acelerou', 'cirurgia', 'cirurgia', { ...lado(.78, -.5, false), van: ACELERA }],
  ['!acelerou pede-perto', 'cirurgia', 'cirurgia', { ...lado(.1, 1.2, 'perto'), van: ACELERA }],
  ['!acelerou pede-fundo', 'cirurgia', 'cirurgia', { ...lado(.1, -1.1, 'fundo'), van: { ...ACELERA, v: 5 } }],
  ['!acelerou', 'volante', 'volante', { van: ACELERA }],
  ['larga', 'cirurgia', 'costuraPronta'],
  ['manual', 'cirurgia', 'cirurgia', { ...BIPANDO, outros: [{}, NA_CAIXINHA] }],
  ['anda', 'van', 'van'], ['segura', 'van', 'van', {}, ['anda']], ['extintor', 'van', 'vanFogo'], ['apaga', 'van', 'vanExtintor'],
  ['manual', 'van', 'vanBipe', { outros: [NA_CAIXINHA] }], ['cala', 'van', 'vanBipe'], ['cala', 'van', 'vanBipe', SO],
  ...[-4.6, -3.4, 1].map(x => ['leva', 'van', 'vanBipe', { eu: { naMao: 'caixinha', x } }]), ['leva !troca', 'van', 'vanBipe', { ...SO, eu: { naMao: 'caixinha' } }], ['janela', 'van', 'van', { eu: { x: 1.9 } }, ['anda', 'segura']],
  ['', 'van', 'vanAndando'], ['', 'van', 'vanFalando'], ['', 'van', 'vanCaido'], ['', 'van', 'vanNoite'], ['', 'van', 'vanChama'], ['', 'van', 'vanTodos'],
  ['guarda menor', 'van', 'manual'], ['guarda', 'cirurgia', 'cirurgiaManual'], ['guarda', 'volante', 'volanteManual'], ['guarda responde !menor', 'van', 'manual', SO],
  ['descreve aperta', 'caixinha', 'caixinha', { caixa: { dentes: 0 } }], ['firma', 'caixinha', 'caixinha', {}, ['aperta']], ['pergunta aperta !descreve', 'caixinha', 'caixinha', { ...SO, caixa: { dentes: 0 } }],
  // na porta: de onde vem o caminhao, por que ainda nao da, e o que fazer quando da. Depois de grudar, nada: e so olhar
  ...[{}, SO].flatMap(m => [
    ['mira !estica !longe !espera', 'porta', 'porta', m], ['estica !mira', 'porta', 'portaMirando', m], ['longe !mira !estica', 'porta', 'portaLonge', m], ['espera !longe !mira', 'porta', 'portaVindo', m], ['espera !longe !mira', 'porta', 'portaPassou', m],
    ['espera', 'porta', 'porta', { ...m, porta: { caminhao: null } }], ['arranca !mira !estica', 'porta', 'portaLataria', m], ...['portaGrudou', 'portaPassam'].map(e => ['!mira !estica !longe !espera !arranca !alca', 'porta', e, m])
  ]), ['alca', 'porta', 'porta', { porta: { alca: false } }],
  ['bate', 'massagem', 'massagem'], ['bate', 'massagem', 'massagem', SO], ['reveza', 'massagem', 'massagem', { massagem: { cansada: true, pas: false }, outros: [{}, { func: null }] }, ['bate']],
  ['choque', 'massagem', 'massagemChoque', { massagem: { carga: .4 } }], ['solta', 'massagem', 'massagemChoque', { massagem: { carga: 1 } }],
  ['atira', 'arma', 'arma'], ['atira', 'arma', 'arma', SO], ['pneu espaco', 'arma', 'arma', {}, ['atira']], ['larga', 'arma', 'arma', { rua: { viaturas: [] } }], ['jato', 'fogo', 'fogo'], ['jato', 'fogo', 'fogo', SO],
  // o volante sem ninguém: o aviso no alto, e embaixo dele a frase, a dica e o que dizem. Na van em corte, a dica do alto espera o aviso vermelho sair.
  // Online; sozinho, que tem os três retratos no canto; e com a trava segurando, que é calmo
  ...[
    ['cala', 'van', 'vanBipe'], ...[-4.6, 1].flatMap(x => [{}, DE_PE].map(eu => ['leva', 'van', 'vanBipe', { eu: { naMao: 'caixinha', x, ...eu } }])), ['extintor', 'van', 'vanFogo'], ['', 'van', 'vanFalando'], ['', 'van', 'vanTodos'], ['guarda menor', 'van', 'manual'],
    ['corta', 'cirurgia', 'corte'], ['luz', 'cirurgia', 'cirurgiaEscura'], ['sobe', 'cirurgia', 'cirurgiaPresa'], ['volta', 'cirurgia', 'cirurgiaPuxada'], ['guarda', 'cirurgia', 'cirurgiaManual'], ['descreve aperta', 'caixinha', 'caixinha', { caixa: { dentes: 0 } }],
    ['espera', 'porta', 'porta', { porta: { caminhao: null } }], ['mira', 'porta', 'porta'], ['bate', 'massagem', 'massagem'], ['atira', 'arma', 'arma'], ['larga', 'arma', 'arma', { rua: { viaturas: [] } }], ['jato', 'fogo', 'fogo'],
  ].flatMap(([ids, cena, visao, muda = {}]) => [[cena === 'van' && ids && visao !== 'manual' ? '!' + ids : ids, cena, visao, { ...muda, semNinguem: true }], ['', cena, visao, { ...muda, ...SO, semNinguem: true }], [ids, cena, visao, { ...muda, semNinguem: true }, [], [{ e: 'trava', agindo: true }]]]),
];
const CARRO = { rua: { carros: [{ id: 6, tipo: 'carro', z: 515, x: 0, v: 10, cor: .2, freia: true }] } }, CORTANDO = { ferida: { parte: 'corte', bala: null, mao: 'longe', sangue: .1, pinca: { fora: 0, levantada: false } } };
const TREINO = [
  ['corta', { ferida: { ...CORTANDO.ferida, corte: { feito: 0, cortando: false } } }], ['traz-reto', { ferida: { ...CORTANDO.ferida, corte: { feito: .4, cortando: true } } }],
  ['traz-fundo', lado(.25, -1.1, 'fundo')], ['traz-perto', lado(.1, 1.2, 'perto')], ['traz-esquerda', lado(-1.22, .1, 'esquerda')], ['traz-direita', lado(1.22, .1, 'direita')],
  // sem folga de velocidade, obedecer a dica do lado nao adianta: primeiro embala, ou alivia
  ['traz-embalo !traz-fundo', { ...lado(.25, -1.1, 'fundo'), van: { v: 4.5, forca: [0, 0] } }],
  ['traz-folga !traz-perto', { ...lado(.1, 1.2, 'perto'), van: { v: 25.8, forca: [0, 0] } }],
  // nesta ordem: a frase fica uns 2,6 s na tela, e entraria no caso seguinte
  ['!acelerou traz-perto', { ...lado(.1, 1.2, 'perto'), van: ACELERA }], ['acelerou', { ...lado(.1, -.3, false), van: ACELERA }],
  ['desvia', { ...lado(.1, .1, false), ...CARRO }], ['gaze', { ferida: { parte: 'bala', sangue: .5, mao: 'longe', bala: { u: .1, w: .1, embaixo: false, coberta: true, presa: false, sobe: 0, giro: 0 } } }],
  ['espera', lado(.7, .2, false)], ['volta', presa(.6, .1, [.8, 0])], ['sobe', presa(0, .1, [0, 0])],
  ...['puxou', 'encostou', 'tranco'].map(por => [por, lado(.1, .1, false), [{ e: 'espetada', x: 0, por }]]),
  ...['mao', 'segurou'].map(por => [por, lado(.1, .1, false), [{ e: 'escapou', x: 0, por }]]),
];

// ---------- na pagina ----------
const prepara = () => {
  const junta = (a, b) => {
    for (const k in b) if (b[k] && typeof b[k] === 'object' && !(Array.isArray(b[k]) && !b[k].length) && a[k] && typeof a[k] === 'object') junta(a[k], b[k]); else a[k] = b[k]; // lista vazia esvazia
    return a;
  };
  window.__junta = junta;
  window.__mostra = async (cena, visao, muda, sabe, ev, frase) => {
    localStorage.setItem('uc-dicas', JSON.stringify(Object.fromEntries(sabe.map(id => [id, 9]))));
    const { VISOES } = await import('/testes/apoio/visoes.js');
    const v = junta(structuredClone(VISOES[visao]), muda);
    v.outros = (muda.outros ?? v.outros).map(o => ({ ...VISOES.van.outros[0], ...o })); v.etapaT = frase ? .5 : 20;
    if (muda.semNinguem) v.outros = v.outros.map(o => o.func === 'volante' ? { ...o, func: null, manda: false, pose: 'parado', x: 1.4 } : o);
    window.__v = v;
    await window.__uc.mostra(cena, v, ev);
  };
  // o que esta escrito na tela agora, com a caixa de cada um, em pixels de 1280 x 720
  window.__escrito = () => {
    const R = document.getElementById('capa').getBoundingClientRect(), k = 1280 / R.width,
      vivo = e => { for (let n = e; n && n.id !== 'capa'; n = n.parentElement) if (n.classList.contains('some')) return false; return e.getClientRects().length > 0; };
    const caixa = (e, nome) => { const r = e.getBoundingClientRect(); return { nome, x: (r.x - R.x) * k, y: (r.y - R.y) * k, l: r.width * k, a: r.height * k }; };
    return ['.dica', '.frase', '.balao', '.retrato', '.antena', '.um', '.meta', '.pede', '.voce', '.marca.perto', '.placar', '.marcas', '.sair', '.vazio'].flatMap(s =>
      [...document.querySelectorAll('#capa ' + s)].filter(vivo).map(e => caixa(e, e.dataset.dica ? 'dica ' + e.dataset.dica : s.slice(1))));
  };
};
const dorme = ms => new Promise(ok => setTimeout(ok, ms));
const jogo = await abreJogo(), nav = await abreChrome({ notebook: true }), erros = [], pedidos = process.argv.slice(2);
let falhou = 0, vistos = new Set(), casos = 0;

async function confere(pg, nome, esperadas, frase, denovo = false, vazio = false) {
  const L = await pg.evaluate(() => window.__escrito()), ids = L.filter(c => c.nome.startsWith('dica ')).map(c => c.nome.slice(5)), males = [];
  for (const id of ids) vistos.add(id);
  for (const id of esperadas) if (id[0] === '!' ? ids.includes(id.slice(1)) : !ids.includes(id)) males.push(`${id[0] === '!' ? 'sobra' : 'falta'} a dica "${id}" (na tela: ${ids.join(', ') || 'nenhuma'})`);
  if (frase && !L.some(c => c.nome === 'frase')) males.push('falta a frase');
  if (vazio && !L.some(c => c.nome === 'vazio')) males.push('falta o aviso do volante');
  // com a maquina cheia, o primeiro quadro atrasa: o que falta ganha uma segunda olhada
  if (!denovo && males.some(m => m.startsWith('falta'))) { await dorme(800); return confere(pg, nome, esperadas, frase, true, vazio); }
  for (const [i, a] of L.entries()) {
    if (a.x < -1 || a.y < -1 || a.x + a.l > 1281 || a.y + a.a > 721) males.push(`${a.nome} sai da tela`);
    // o rotulo "voce" acompanha a pessoa pela van, e uma dica sem fundo acompanha a bala: entre si podem encostar
    for (const b of L.slice(i + 1)) {
      const x = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x), y = Math.min(a.y + a.a, b.y + b.a) - Math.max(a.y, b.y);
      if (x > 2 && y > 2) males.push(`${a.nome} cruza com ${b.nome} (${Math.round(x)} x ${Math.round(y)})`);
    }
  }
  casos++;
  if (!males.length) return;
  falhou++; console.log(`  FALHA ${nome}: ${males.join('; ')}`);
  await pg.screenshot({ path: path.join(SAIDA, `dicas-${nome.replace(/\W+/g, '-')}.png`) });
}

// um toque curto no pedal basta para ler a frase inteira, e depois de duas vezes ela nao volta
async function acelerada(pg) {
  await pg.evaluate((...a) => window.__mostra(...a), 'cirurgia', 'cirurgia', { ...lado(.1, -.3, false), van: { v: 16, forca: [0, 0] } }, [], [], false);
  const forca = f => pg.evaluate(f => { window.__v.van.forca = [0, f]; }, f), viu = [],
    esta = () => pg.evaluate(() => !!document.querySelector('.dica[data-dica=acelerou]:not(.some)'));
  for (let vez = 0; vez < 3; vez++) {
    await forca(-.55); await dorme(250); await forca(0); await dorme(1700); viu.push(await esta()); await dorme(1300); viu.push(await esta());
  }
  casos++;
  if (viu.join() !== 'true,false,true,false,false,false') { falhou++; console.log('  FALHA a licao da acelerada:', viu.join()); }
}

/** Uma página só dela: em abas da mesma janela, a que fica atrás não desenha. */
async function pagina() {
  const pg = await (await nav.createBrowserContext()).newPage(); await pg.setViewport({ width: 1280, height: 720 }); vigia(pg, erros);
  await pg.goto(jogo.url + '/?qualidade=baixa'); await pg.waitForFunction(() => window.__uc && document.querySelector('.entrada'), { timeout: 30000 }); await pg.evaluate(prepara); return pg;
}
async function treino(pg) {
  // o treino roda as regras ali mesmo: a visao que sai delas e trocada antes de a tela desenhar
  await pg.evaluate(() => { localStorage.clear(); return window.__uc.treina(); }); await pg.waitForSelector('.placar');
  await pg.evaluate(() => {
    const T = window.__uc.treino, quadro = T.quadro;
    T.quadro = (...a) => {
      const q = quadro.apply(T, a), M = window.__muda;
      if (!M) return q;
      q.ferida.v = window.__junta(structuredClone(q.ferida.v), { van: M.van, ferida: M.ferida, treino: { rodada: 12 } }); q.ferida.ev = M.ev; M.ev = [];
      q.volante.v = structuredClone(q.volante.v); const { z } = q.volante.v.rua, rua = structuredClone(M.rua ?? { carros: [], coisas: [] });
      for (const L of ['carros', 'coisas']) rua[L] = (rua[L] ?? []).map(c => ({ ...c, z: c.z - 480 + z }));
      Object.assign(q.volante.v.rua, rua, { x: 0 });
      return q;
    };
  });
  await pg.evaluate(() => { window.__uc.treino.melhor = 65; }); // o mais largo que o canto do alto fica
  for (const [ids, muda, ev = []] of TREINO) for (const frase of [true, false]) {
    await pg.evaluate((M, ev, frase) => {
      window.__uc.tela.esquece();
      window.__muda = { ...M, van: M.van ?? { v: 15, forca: [0, 0] }, ev };
      document.querySelector('.treinando .frase').classList.toggle('some', !frase);
    }, muda, ev, frase); await dorme(420);
    await confere(pg, `treino ${ids}${frase ? ' com frase' : ''}`, ids.split(' '), false);
  }
}

try {
  // cada pagina pega o proximo caso da fila. As que mais demoram entram primeiro
  const fila = CASOS.flatMap(([ids, cena, visao, muda = {}, sabe = [], ev = []]) => [false, true].map(frase => {
    const vazio = muda.semNinguem, nome = `${cena} ${ids || visao}${vazio ? ` volante vazio${ev.length ? ', com a trava' : ''}${muda.missao ? ', sozinho' : ''}` : ''}${frase ? ' com frase' : ''}`;
    return { nome, faz: async pg => { await pg.evaluate((...a) => window.__mostra(...a), cena, visao, muda, sabe, ev, frase); if (vazio) await pg.waitForSelector('.vazio:not(.some)', { timeout: 8000 }).catch(() => {}); await dorme(vazio && cena === 'van' ? 1300 : 420); /* na van, a câmera ainda está chegando perto */
     await confere(pg, nome, ids.split(' ').filter(Boolean), frase, false, vazio); } };
  })).filter(c => !pedidos.length || pedidos.some(p => c.nome.includes(p)));
  if (!pedidos.length || pedidos.some(p => p.includes('treino'))) fila.unshift({ nome: 'treino', faz: treino, fecha: true });
  await Promise.all(Array.from({ length: Math.min(4, fila.length) }, async () => {
    let pg = await pagina();
    while (fila.length) { const c = fila.shift(); await c.faz(pg); if (c.fecha) { await pg.close(); if (fila.length) pg = await pagina(); } }
    await pg.close().catch(() => {});
  }));
  // esta conta o tempo: roda no fim, sem ninguem ao lado
  if (!pedidos.length || pedidos.some(p => 'acelerou'.includes(p))) await acelerada(await pagina());
  if (!pedidos.length) {
    const pg = await pagina(), todas = await pg.evaluate(async () => Object.entries((await import('/cenas/licoes.js')).LICOES).flatMap(([c, L]) => L.map(l => `${c} ${l[0]}`)));
    const nunca = todas.filter(t => !vistos.has(t.split(' ')[1]));
    if (nunca.length) { falhou++; console.log('  nunca apareceram:', nunca.join(', ')); }
  }
  if (erros.length) { falhou++; console.log('  no console:', erros.slice(0, 4)); }
} catch (e) { falhou++; console.error(e.message, erros.slice(0, 4)); } finally { await nav.close(); await jogo.fecha(); }
console.log(falhou ? `\n${falhou} para olhar, em ${casos} telas` : `\ndicas: ${casos} telas, ${vistos.size} dicas, nada se cruza`);
process.exitCode = falhou ? 1 : 0;
