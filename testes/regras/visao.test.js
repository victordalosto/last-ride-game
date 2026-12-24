import test from 'node:test';
import assert from 'node:assert/strict';
import { LUGARES, BECO, CAMINHAO, TELA_CAIXA, COSTURA } from '../../regras/numeros.js';
import { chamaViatura } from '../../regras/policia.js';
import { saiCaminhao } from '../../regras/rastreador.js';
import { poePosto } from '../../regras/estrada.js';
import { acende } from '../../regras/fogo.js';
import { visao } from '../../regras/visao.js';
import { jogo, partidaEm, DOIS } from '../apoio/partida.js';
import { VISOES, FINS } from '../apoio/visoes.js';
import { resumo } from '../../regras/partida.js';
import { todos } from '../apoio/acaso.js';

// ---------- todo mundo em todas as funções, com a rua cheia ----------
const EXTRAS = ['rua', 'painel', 'ferida', 'caixa', 'manual', 'porta', 'massagem', 'arma', 'chamas', 'jato'];
const cheia = p => {
  const z = p.van.z; saiCaminhao(p, 5); chamaViatura(p, 30); chamaViatura(p, 41);
  p.rua.coisas.push({ id: 501, tipo: 'lombada', z: z + 50, x: 0, largo: 12, comp: 1 }, { id: 502, tipo: 'buraco', z: z + 60, x: 1, largo: 1.7, comp: 1.6 }, { id: 503, tipo: 'boca', z: z + 90, x: 3.6, largo: 4, comp: 16 });
  p.rua.curvas.push({ id: 504, z: z + 70, comp: 60, lado: 1, forca: .8 }); p.rua.placas.push({ id: 501, tipo: 'lombada', z: z + 10 });
  p.rua.carros.push({ id: 505, tipo: 'onibus', z: z + 40, x: -3.55, v: 10, cruzeiro: 10, faixa: 1, cor: .3, freia: false, troca: 9 }); poePosto(p, 300);
};
const naBala = j => { Object.assign(j.p.ferida, { parte: 'bala', abre: 1 }); j.p.ferida.corte.feito = 1; return j; };
const CENAS = {
  andando: () => partidaEm('bipe'),
  volante: () => partidaEm('bipe'),
  volanteManual: () => partidaEm('bipe').acao(0, 'manual'),
  corte: () => { const j = partidaEm('bipe'); j.p.ferida.corte.riscos.push([0, 0, .2, .1]); return j; },
  cirurgia: () => naBala(partidaEm('bipe')),
  costura: () => { const j = naBala(partidaEm('bipe')); Object.assign(j.p.ferida, { parte: 'costura', tiradas: 1, pontos: COSTURA.marcas.map(u => ({ u, w: COSTURA.w, feito: 0 })) }); j.p.ferida.bala.fora = true; return j; },
  cirurgiaManual: () => naBala(partidaEm('bipe')).acao(1, 'manual'),
  ajuda: () => { const j = naBala(partidaEm('bipe')); j.quem(2).x = LUGARES.ferida; return j.acao(2, 'usa'); },
  manual: () => partidaEm('bipe').acao(2, 'manual'),
  caixinha: () => { const j = partidaEm('bipe'); j.p.rastreador.estado = 'preso'; j.quem(2).x = LUGARES.maca; return j.acao(2, 'usa'); },
  porta: () => { const j = partidaEm('bipe'); Object.assign(j.p.rastreador, { estado: 'solto', dentes: 4 }); Object.assign(j.quem(2), { naMao: 'caixinha', x: LUGARES.porta }); return j.acao(2, 'usa'); },
  massagem: () => { const j = partidaEm('parada'); j.anda(1.7).acao(1, 'massagem'); return j; },
  arma: () => { const j = partidaEm('bipe'); j.quem(2).x = LUGARES.arma; return j.acao(2, 'usa'); },
  fogo: () => { const j = partidaEm('bipe'); acende(j.p, 'armario'); Object.assign(j.quem(2), { naMao: 'extintor', x: j.p.fogo.x }); return j.acao(2, 'usa'); },
};
const QUEM = { andando: 2, volante: 0, volanteManual: 0, corte: 1, costura: 1, cirurgia: 1, cirurgiaManual: 1, ajuda: 2, manual: 2, caixinha: 2, porta: 2, massagem: 1, arma: 2, fogo: 2 };
const RECEBE = { andando: [], volante: ['painel', 'rua'], volanteManual: ['painel', 'manual'], corte: ['ferida'], costura: ['ferida'], cirurgia: ['ferida'], cirurgiaManual: ['ferida', 'manual'], ajuda: ['ferida'], manual: ['manual'], caixinha: ['caixa'], porta: ['caixa', 'porta'], massagem: ['massagem'], arma: ['arma', 'rua'], fogo: ['chamas', 'jato'] };
const monta = nome => { const j = CENAS[nome](); cheia(j.p); return j; };
const chaves = (o, s = new Set()) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (!Array.isArray(o)) s.add(k); chaves(v, s); } return s; };

const jaGrudou = () => { const j = monta('porta'); j.p.rastreador.estado = 'foi'; j.quem(2).naMao = null; for (const c of j.p.viaturas) Object.assign(c, { embora: true, d: 1, x: j.p.van.x + 3 }); return j; };

for (const [nome, recebe] of Object.entries(RECEBE)) test(`${nome}: recebe só o que é seu`, () => {
  const v = monta(nome).v(QUEM[nome]);
  assert.deepEqual(EXTRAS.filter(k => k in v).sort(), [...recebe].sort());
  const tem = chaves({ ...v, fogo: null }); // onde é o fogo todos sabem
  if (!recebe.includes('rua')) for (const k of ['viaturas', 'carros', 'curvas', 'coisas', 'placas', 'posto', 'cerco', 'quatro']) assert.ok(!tem.has(k), `não pode saber de ${k}`);
  if (!recebe.includes('ferida')) for (const k of ['bala', 'pinca', 'sangue']) assert.ok(!tem.has(k), `não pode saber de ${k}`);
  if (!recebe.includes('manual')) assert.ok(!tem.has('n'), 'não pode saber os números');
  if (!recebe.includes('caixa')) for (const k of ['botoes', 'dentes', 'certo']) assert.ok(!tem.has(k), `não pode saber de ${k}`);
  assert.ok(!tem.has('onde') || recebe.includes('caixa'), 'onde está escondida não sai para ninguém');
});

test('quem dirige está de costas: não sabe do amigo nem da gaze', () => { const v = monta('volante').v(0); assert.equal(v.amigo, null); });

/** Muda um segredo e diz de quem a visão mudou. O barulho e a voz mudam com as viaturas: isso se ouve. */
function quemPercebe(nome, muda) {
  const semSom = v => JSON.stringify(v, (k, x) => k === 'barulho' || k === 'voz' ? undefined : x), j = monta(nome), antes = [0, 1, 2].map(l => semSom(visao(j.p, l)));
  muda(j.p); return [0, 1, 2].filter(l => semSom(visao(j.p, l)) !== antes[l]);
}
test('ninguém vê a tela do outro: cada segredo só muda a visão de quem pode saber', () => {
  for (const nome of ['andando', 'cirurgiaManual', 'manual', 'caixinha', 'porta', 'ajuda']) {
    assert.deepEqual(quemPercebe(nome, p => { p.rua.curvas = []; p.rua.coisas = []; p.rua.carros = []; p.rua.placas = []; p.rua.trincas = 3; }), [0], `${nome}: a rua é só de quem dirige`);
    assert.deepEqual(quemPercebe(nome, p => { chamaViatura(p, 50); chamaViatura(p, 55); p.policia.cerco = .5; }), [0], `${nome}: quantas viaturas, só quem dirige sabe`);
  }
  assert.deepEqual(quemPercebe('caixinha', p => { p.rastreador.botoes[0].des = 'outro'; p.rastreador.botoes[1].certo = true; }), [2], 'os botões são só de quem está com ela');
  assert.deepEqual(quemPercebe('caixinha', p => { p.rastreador.dentes = 2; }), [0, 1, 2], 'quantos dentes já soltaram todos ouvem, e aparece no que falta fazer');
  assert.deepEqual(quemPercebe('caixinha', p => { p.rastreador.manual[0].n = 99; }), [], 'quem está com a caixinha não vê a ordem');
  assert.deepEqual(quemPercebe('cirurgiaManual', p => { p.rastreador.botoes[0].des = 'outro'; }), [], 'quem lê não sabe quais estão nela');
  assert.deepEqual(quemPercebe('cirurgiaManual', p => { p.rastreador.manual[0].n = 99; }), [1]); assert.deepEqual(quemPercebe('volanteManual', p => { p.rastreador.manual[0].n = 99; }), [0]);
  assert.deepEqual(quemPercebe('volanteManual', p => { p.rua.curvas = []; p.rua.carros = []; chamaViatura(p, 52); p.policia.cerco = .9; }), [], 'com o tablet na frente, a estrada some da mensagem');
  assert.deepEqual(quemPercebe('andando', p => { p.ferida.bala.u = .9; p.ferida.pinca.u = -.5; p.ferida.mao = 'longe'; p.ferida.corte.feito = .3; p.ferida.rastro = []; }).filter(l => l !== 1), [], 'a ferida por dentro é de quem opera');
  assert.deepEqual(quemPercebe('andando', p => { p.rastreador.onde = 'banco'; }), [], 'o esconderijo não sai para ninguém');
  assert.deepEqual(quemPercebe('massagem', p => { p.coracao.precisa = 3; }), [], 'quantos choques faltam ninguém sabe');
  assert.deepEqual(quemPercebe('arma', p => { p.arma.canos = 1; }), [2], 'quantos cartuchos, só quem está com ela'); assert.deepEqual(quemPercebe('arma', p => { p.viaturas[0].x = 2; }), [0, 2], 'as viaturas, quem dirige e quem atira');
  assert.deepEqual(quemPercebe('fogo', p => { p.fogo.chamas = [.1, .6, .35, .35, .35]; }), [2], 'cada labareda, só quem está apagando; os outros sabem onde é e o tamanho');
});

test('quem atira só vê o que ficou para trás: nem o que vem pela frente, nem as placas, nem o cerco', () => {
  const j = monta('arma'), atras = j.v(2).rua; assert.equal(atras.viaturas.length, 2); assert.deepEqual([atras.coisas, atras.curvas, atras.carros, atras.placas, atras.posto, atras.cerco, atras.quatro], [[], [], [], [], null, 0, false]);
  assert.deepEqual(quemPercebe('arma', p => { p.rua.curvas = []; p.rua.coisas = []; p.rua.carros = []; p.rua.placas = []; p.policia.cerco = .5; p.rua.trincas = 3; }), [0]);
  j.p.rua.carros.push({ id: 900, tipo: 'carro', z: j.p.van.z - 40, x: 0, v: 9, cruzeiro: 9, faixa: 1, cor: .1, freia: false, troca: 9 }); assert.deepEqual(j.v(2).rua.carros.map(c => c.id), [900], 'o carro que já passou, sim');
});

test('os eventos: só chegam a quem vê ou ouve, e sem dizer para quem eram', () => {
  const j = jogo(); j.p.eventos = [{ e: 'tranco', forca: 1 }, { e: 'chegou', para: 'volante' }, { e: 'pegou', para: 'cirurgia' }, { e: 'x', para: 2 }];
  assert.deepEqual([0, 1, 2].map(l => j.ev(l)), [[{ e: 'tranco', forca: 1 }, { e: 'chegou' }], [{ e: 'tranco', forca: 1 }, { e: 'pegou' }], [{ e: 'tranco', forca: 1 }, { e: 'x' }]]);
});

test('no beco a avenida some, e quem anda só sabe que está num beco', () => {
  const j = monta('andando'); j.p.van.v = 15; j.p.rua.coisas.push({ id: 900, tipo: 'boca', z: j.p.van.z, x: 3.6, largo: 5, comp: BECO.janela }); j.p.caminhao = null; j.p.rua.carros = [];
  j.mao(0, { dir: 1 }).anda(.3); const r = j.v(0).rua; assert.ok(r.beco); assert.deepEqual([r.curvas, r.carros, r.placas, r.posto, r.caminhao], [[], [], [], null, null]); assert.deepEqual(r.pista, [-2.3, 2.3]); assert.ok(r.coisas.length > 3 && r.coisas.every(c => c.tipo !== 'lombada'));
  assert.equal(j.v(2).van.beco, true);
});

test('a visão cabe numa mensagem pequena e vira JSON sem buracos', () => {
  for (const nome of Object.keys(CENAS)) { const v = monta(nome).v(QUEM[nome]), t = JSON.stringify(v); assert.ok(t.length < 5000, `${nome}: ${t.length} letras`); assert.deepEqual(JSON.parse(t), JSON.parse(JSON.stringify(v))); assert.doesNotMatch(t, /null,null,null|NaN|undefined/); }
});

// ---------- os exemplos para as cenas ----------
/** caminho -> campos, juntando várias visões. Lista vira um elemento só. */
function forma(v, caminho = '', saida = new Map()) {
  if (Array.isArray(v)) { v.forEach(x => forma(x, caminho + '[]', saida)); return saida; }
  if (v === null || typeof v !== 'object') return saida;
  saida.set(caminho, new Set([...(saida.get(caminho) ?? []), ...Object.keys(v)]));
  for (const [k, x] of Object.entries(v)) forma(x, `${caminho}.${k}`, saida);
  return saida;
}
test('os exemplos de testes/apoio/visoes.js têm a mesma forma da visão de verdade', () => {
  const real = new Map(), junta = v => { for (const [k, c] of forma(v)) real.set(k, new Set([...(real.get(k) ?? []), ...c])); };
  for (const nome of Object.keys(CENAS)) junta(monta(nome).v(QUEM[nome]));
  junta(jaGrudou().v(2)); const beco = monta('andando'); beco.p.rua.beco = { t: 1, escuro: 0, coisas: [] }; junta(beco.v(0));
  const mala = jogo(); mala.quem(2).x = LUGARES.mala; mala.acao(2, 'usa').anda(.1); junta(mala.v(2)); mala.p.rastreador.chao = 1; mala.quem(2).fazendo = null; junta(mala.v(2));
  for (const nome of ['volante', 'arma', 'porta']) { const j = monta(nome); todos(j.p, QUEM[nome]); junta(j.v(QUEM[nome])); }
  for (const l of [0, 1]) junta(jogo({ gente: DOIS, modo: 'treino' }).v(l)); const fim = jogo(); fim.p.fim = { ganhou: true, motivo: 'posto' }; junta(fim.v(0));
  for (const [nome, ex] of Object.entries(VISOES)) for (const [caminho, campos] of forma(ex)) {
    if (caminho === '') { const extras = [...EXTRAS, 'treino']; assert.deepEqual([...campos].filter(k => !extras.includes(k)).sort(), [...real.get('')].filter(k => !extras.includes(k)).sort(), nome); continue; }
    assert.ok(real.has(caminho), `${nome}${caminho} não existe na visão de verdade`); assert.deepEqual([...campos].sort(), [...real.get(caminho)].sort(), nome + caminho);
  }
  for (const [nome, ex] of Object.entries(FINS)) assert.deepEqual(Object.keys(ex).sort(), Object.keys(resumo({ ...fim.p })).sort(), nome);
});

test('quem está na porta só vê viatura depois de grudar, e só as que passam ali perto, daquele lado', () => {
  const antes = monta('porta'); for (const c of antes.p.viaturas) Object.assign(c, { d: 1, x: antes.p.van.x + 3 }); assert.deepEqual(antes.v(2).porta.passam, []);
  const j = jaGrudou(), c = j.p.viaturas[0]; assert.ok(j.v(2).porta.passam.some(k => k.id === c.id)); c.x = j.p.van.x - 3; assert.ok(!j.v(2).porta.passam.some(k => k.id === c.id), 'do outro lado, não'); c.x = j.p.van.x + 3; c.d = 30; assert.ok(!j.v(2).porta.passam.some(k => k.id === c.id), 'longe, não');
});

test('na porta, a chapa aparece onde as regras conferem a mira, e cresce quando a van chega perto', () => {
  const j = monta('porta'); const olha = (folga, alinha) => { Object.assign(j.p.caminhao, { x: 0, z: j.p.van.z + alinha - CAMINHAO.chapaZ }); j.p.van.x = -(CAMINHAO.meiaL + 1 + folga); return j.v(2).porta.caminhao.chapa; };
  assert.ok(olha(.4, 0)[2] > olha(1.1, 0)[2]); assert.ok(olha(.8, 1)[0] < olha(.8, 0)[0], 'adiante fica à esquerda da tela'); assert.equal(TELA_CAIXA.botoes.length, 4);
});
