import test from 'node:test';
import assert from 'node:assert/strict';
import { RASTREADOR, ESCONDERIJOS, LUGARES, GENTE, CAMINHAO, TELA_CAIXA, TRANCO, PASSO, RUA, DESENHOS, GERAL, POLICIA, VAN } from '../../regras/numeros.js';
import { desliga, religa } from '../../regras/gente.js';
import { bipeEm, saiCaminhao } from '../../regras/rastreador.js';
import { chamaViatura } from '../../regras/policia.js';
import { partidaEm, jogo, DOIS, TRES } from '../apoio/partida.js';

const perto = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} longe de ${b}`);
const ELE = 2;
/** A atiradora (ou outro) já com a caixinha na frente. */
const naCaixinha = (op = {}, lugar = ELE) => { const j = partidaEm('bipe', op); j.p.policia.proxima = Infinity; j.acao(lugar, 'sai'); j.quem(lugar).x = ESCONDERIJOS[j.p.rastreador.onde]; j.acao(lugar, 'procura', { liga: true }).anda(RASTREADOR.procura + .05); return j; };
const ordem = j => { const n = Object.fromEntries(j.p.rastreador.manual.map(m => [m.des, m.n])); return j.p.rastreador.botoes.map((b, i) => [n[b.des], i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); };
const aperta = (j, i, lugar = ELE) => { j.acao(lugar, 'aperta', { p: TELA_CAIXA.botoes[i] }).anda(.1); return j; };
const naMao = (op, lugar = ELE) => { const j = naCaixinha(op, lugar); for (const i of ordem(j)) aperta(j, i, lugar); return j; };

test('o bipe: mais alto e mais claro quanto mais perto, e nunca some de todo', () => {
  const j = partidaEm('bipe'), x = ESCONDERIJOS.maca;
  const colado = bipeEm(j.p, x), meio = bipeEm(j.p, x + 2), longe = bipeEm(j.p, 2.7);
  assert.deepEqual([colado.vol, colado.corte, colado.arcos], [1, 6000, 4]);
  assert.ok(colado.vol > meio.vol && meio.vol > longe.vol); assert.ok(longe.vol > 0 && longe.arcos === 0); perto(meio.vol, (1 - 2 / 4.5) ** 1.6, .001); assert.ok(longe.corte >= 800);
});

test('o bipe toca a cada 1,1 s, só na etapa do bipe, e a sirene roubada cobre ele e a antena', () => {
  const j = jogo(); assert.equal(j.v(ELE).bipe, null);
  const b = partidaEm('bipe'); let toques = new Set(); b.anda(11, () => toques.add(b.v(ELE).bipe.toque)); perto(toques.size, 11, 1);
  const antes = b.v(ELE).bipe; b.acao(0, 'sirene').anda(.05); const depois = b.v(ELE).bipe; perto(depois.vol, antes.vol * RASTREADOR.sirene, 1e-6); assert.ok(depois.chiado && !antes.chiado);
});

test('procurar: segurar E por 0,8 s; no lugar errado, nada; no certo, a caixinha aparece', () => {
  const j = partidaEm('bipe'); j.quem(ELE).x = LUGARES.mala; j.acao(ELE, 'procura', { liga: true }).anda(.5); assert.equal(j.v(ELE).eu.fazendo.o, 'procura'); j.anda(.4);
  assert.ok(j.tem('nada', ELE)); assert.equal(j.quem(ELE).func, null);
  j.quem(ELE).x = LUGARES.maca; j.limpa().acao(ELE, 'procura', { liga: true }).anda(.4).acao(ELE, 'procura', { liga: false }).anda(1); assert.ok(!j.tem('achou'), 'soltou antes da hora');
  j.acao(ELE, 'procura', { liga: true }).anda(.85); assert.ok(j.tem('achou', ELE)); assert.deepEqual([j.quem(ELE).func, j.quem(ELE).manda], ['caixinha', true]);
});

test('antes do bipe não há o que procurar; andar interrompe a busca', () => {
  const j = jogo(); j.quem(ELE).x = LUGARES.maca; j.acao(ELE, 'procura', { liga: true }).anda(1); assert.ok(!j.tem('achou') && !j.tem('nada')); assert.equal(j.v(ELE).eu.frente, null);
  const b = partidaEm('bipe'); b.quem(ELE).x = LUGARES.maca; assert.equal(b.v(ELE).eu.frente.procura, true); b.acao(ELE, 'procura', { liga: true }).mao(ELE, { anda: 1 }).anda(.85); assert.ok(!b.tem('achou'));
});

test('na primeira partida da sala está embaixo da maca; depois, em qualquer um dos cinco cantos', () => {
  const onde = (primeira, semente) => jogo({ primeira, semente }).p.rastreador.onde, vistos = new Set();
  for (let s = 1; s <= 80; s++) { assert.equal(onde(true, s), 'maca'); vistos.add(onde(false, s)); }
  assert.deepEqual([...vistos].sort(), Object.keys(ESCONDERIJOS).sort());
});

test('quatro desenhos de oito, de duas famílias só, e a ordem muda a cada partida', () => {
  const ordens = new Set(), familia = d => Object.keys(DESENHOS).find(f => DESENHOS[f].includes(d));
  for (let s = 1; s <= 120; s++) {
    const r = jogo({ semente: s }).p.rastreador, des = r.botoes.map(b => b.des);
    assert.equal(new Set(des).size, 4); assert.deepEqual(r.manual.map(m => m.n).sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
    const vieram = new Set(des.map(familia)); assert.equal(vieram.size, RASTREADOR.familias); assert.ok(des.some(d => des.some(o => o !== d && familia(o) === familia(d))), 'sempre há um parecido para confundir');
    ordens.add(r.manual.map(m => m.n).join());
  }
  assert.ok(ordens.size > 110);
});

test('do menor para o maior: cada certo abre um dente, e no quarto a caixinha cai na mão', () => {
  const j = naCaixinha(), o = ordem(j);
  o.slice(0, 3).forEach((i, k) => { aperta(j, i); assert.equal(j.v(ELE).caixa.dentes, k + 1); assert.ok(j.v(ELE).caixa.botoes[i].certo); });
  aperta(j, o[3]); assert.ok(j.tem('solta', ELE)); assert.deepEqual([j.quem(ELE).func, j.quem(ELE).naMao], [null, 'caixinha']);
  assert.deepEqual(j.eventos.filter(e => e.e === 'clac').map(e => e.n), [1, 2, 3, 4]); assert.ok(j.v(ELE).bipe, 'continua apitando na mão');
});

test('um erro: bipe mais rápido, mais uma viatura, a marca acende, e os certos continuam certos', () => {
  const j = naCaixinha({ gente: DOIS }, 1), o = ordem(j), antes = j.p.viaturas.length;
  aperta(j, o[0], 1); aperta(j, o[2], 1);
  assert.ok(j.tem('erro')); perto(j.v(1).bipe.cada, 1.1 - .15, 1e-9); assert.equal(j.p.viaturas.length, antes + 1); perto(j.p.viaturas.at(-1).d, RASTREADOR.erroTraz * GERAL.doisJogadores, 2, '60 m × M');
  assert.equal(j.v(1).caixa.dentes, 1); assert.ok(j.v(1).caixa.botoes[o[0]].certo); assert.ok(j.v(1).caixa.erro > 0); assert.equal(j.v(1).caixa.erros, 1); assert.ok(!j.tem('embaralhou'));
  aperta(j, o[0], 1); assert.equal(j.eventos.filter(e => e.e === 'erro').length, 1, 'apertar um que já foi não é erro');
  aperta(j, o[1], 1); assert.equal(j.v(1).caixa.dentes, 2); assert.equal(j.v(1).caixa.erros, 1, 'acertar não apaga a marca');
});

test('dois erros: os desenhos, os números e a ordem trocam, e recomeça do zero', () => {
  const foto = j => ({ des: j.p.rastreador.botoes.map(b => b.des), n: j.p.rastreador.manual.map(m => m.n).join() }), ultimo = j => ordem(j).filter(i => !j.p.rastreador.botoes[i].certo).at(-1);
  for (let semente = 1; semente <= 30; semente++) {
    const j = naCaixinha({ semente }), antes = foto(j), cada = j.p.rastreador.cada; aperta(j, ordem(j)[0]); aperta(j, ordem(j)[1]); aperta(j, ultimo(j)); assert.deepEqual(foto(j), antes, 'no primeiro nada troca'); assert.equal(j.p.rastreador.dentes, 2);
    aperta(j, ultimo(j)); const depois = foto(j), e = j.eventos.find(e => e.e === 'embaralhou'); assert.equal(e?.porErro, true); assert.deepEqual(j.eventos.filter(e => e.e === 'erro').map(e => e.n), [1, 2]);
    assert.ok(depois.des.some(d => !antes.des.includes(d)), 'entra desenho novo: ' + antes.des + ' / ' + depois.des); assert.notEqual(depois.n, antes.n);
    const c = j.v(ELE).caixa; assert.deepEqual([c.dentes, c.erros, c.botoes.some(b => b.certo)], [0, 0, false]); assert.ok(c.vira > 0); assert.ok(Math.abs(j.p.rastreador.cada - (cada - 2 * RASTREADOR.acelera)) < 1e-9, 'o bipe não volta atrás');
    assert.equal(j.quem(ELE).func, 'caixinha', 'a pessoa continua ali');
  }
});

test('enquanto os desenhos viram, nenhum botão vale; depois, dá para resolver de novo', () => {
  const j = naCaixinha(), ultimo = () => ordem(j).at(-1); aperta(j, ultimo()); aperta(j, ultimo()); assert.ok(j.tem('embaralhou')); j.limpa();
  aperta(j, ordem(j)[0]); aperta(j, ultimo()); assert.ok(!j.tem('clac') && !j.tem('erro') && !j.tem('botao'), 'um clique a mais não vira erro'); j.anda(RASTREADOR.vira); assert.equal(j.v(ELE).caixa.vira, 0);
  for (const i of ordem(j)) aperta(j, i); assert.equal(j.quem(ELE).naMao, 'caixinha');
});

test('no chute não se resolve: a cada dois erros a conta recomeça', () => {
  let rodadas = 0, abriu = 0; const r = n => { let s = n; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  for (let semente = 1; semente <= 120; semente++) { const j = naCaixinha({ semente }), x = r(semente * 977); let erros = 0; while (!j.tem('embaralhou') && !j.tem('solta') && erros < 40) { const faltam = j.p.rastreador.botoes.map((b, i) => i).filter(i => !j.p.rastreador.botoes[i].certo); aperta(j, faltam[Math.floor(x() * faltam.length)]); erros++; } rodadas++; abriu += j.tem('solta') ? 1 : 0; }
  assert.ok(abriu / rodadas < .25, `abriu ${abriu} de ${rodadas}`);
});

test('apertar fora dos botões não faz nada, nem quem não está com a caixinha', () => {
  const j = naCaixinha(), antes = JSON.stringify(j.p.rastreador.botoes);
  j.acao(ELE, 'aperta', { p: [640, 100] }).acao(0, 'aperta', { p: TELA_CAIXA.botoes[0] }); for (const p of [null, 'x', [1], [NaN, 2], [Infinity, 0]]) j.acao(ELE, 'aperta', { p });
  j.anda(.05); assert.equal(JSON.stringify(j.p.rastreador.botoes), antes); assert.ok(!j.tem('erro'));
});

test('largar no meio embaralha desenhos e ordem; com outro segurando junto, não', () => {
  const j = naCaixinha(), foto = () => JSON.stringify([j.p.rastreador.botoes.map(b => b.des), j.p.rastreador.manual]); aperta(j, ordem(j)[0]); const antes = foto();
  j.acao(1, 'sai'); j.quem(1).x = LUGARES.maca + .3; j.acao(1, 'usa').acao(ELE, 'sai').anda(.1); assert.deepEqual([j.quem(1).func, j.quem(1).manda], ['caixinha', true]); assert.equal(foto(), antes); assert.equal(j.p.rastreador.dentes, 1);
  j.acao(1, 'sai').anda(.1); assert.ok(j.tem('embaralhou')); assert.notEqual(foto(), antes); assert.equal(j.p.rastreador.dentes, 0); assert.ok(j.p.rastreador.botoes.every(b => !b.certo));
  j.quem(ELE).x = LUGARES.maca; j.acao(ELE, 'usa'); assert.equal(j.quem(ELE).func, 'caixinha', 'já achada, basta usar');
});

test('tranco acima de 0,4 sem espaço: a mão pula para o botão vizinho e aperta', () => {
  const j = naCaixinha(); j.p.rastreador.botoes.forEach(b => { b.certo = false; });
  j.mao(ELE, { mira: TELA_CAIXA.botoes[0] }).anda(.1).tranco(.45); const e = j.eventos.find(e => e.e === 'escorregou'); assert.ok(e && [1, 2].includes(e.i), 'vizinho do lado ou de baixo'); assert.ok(j.tem('clac') || j.tem('erro'));
  const s = naCaixinha(); s.mao(ELE, { mira: TELA_CAIXA.botoes[0], segura: true }).anda(.1).tranco(.7); assert.ok(!s.tem('escorregou'));
  const f = naCaixinha(); f.mao(ELE, { mira: TELA_CAIXA.botoes[0] }).anda(.1).tranco(.35); assert.ok(!f.tem('escorregou'));
});

test('o manual vai embora com o rastreador: quem estava lendo volta a ver a cena, e M não faz mais nada', () => {
  const j = naPorta(); j.acao(0, 'manual').acao(1, 'manual'); assert.equal(j.v(0).rua, undefined); assert.ok(j.v(1).manual);
  j.mao(ELE, { mira: j.mira(), dirMao: true }); j.junto(.5); assert.equal(j.p.rastreador.estado, 'foi');
  for (const l of [0, 1, 2]) { assert.equal(j.quem(l).manual, false); assert.equal(j.v(l).manual, undefined); }
  assert.ok(j.v(0).rua, 'quem dirige volta a ver a rua'); for (const l of [0, 1, 2]) j.acao(l, 'manual'); j.anda(.1);
  assert.deepEqual([0, 1, 2].map(l => j.quem(l).manual), [false, false, false]); assert.ok(j.v(0).rua);
  const t = jogo({ gente: DOIS, modo: 'treino' }); t.acao(0, 'manual'); assert.ok(t.v(0).rua, 'no treino não há rastreador, nem manual');
});

test('quem tem a caixinha não abre o manual, e ninguém resolve sozinho', () => {
  const j = naCaixinha(); j.acao(ELE, 'manual'); assert.equal(j.quem(ELE).manual, false); assert.equal(j.v(ELE).manual, undefined);
  const m = naMao(); m.acao(ELE, 'manual'); assert.equal(m.quem(ELE).manual, false);
});

test('a mão tremendo erra o alvo em até 90 pixels, e a caixinha balança com a van', () => {
  const j = naCaixinha(); j.quem(ELE).cansaco.caixinha = 1.2; j.mao(ELE, { mira: [640, 450] }); let max = 0;
  j.anda(4, () => { const [x, y] = j.v(ELE).caixa.dedo; max = Math.max(max, Math.hypot(x - 640, y - 450)); }); assert.ok(max > 55 && max <= 92, String(max));
  j.mao(0, { dir: 1 }).anda(.3); assert.ok(Math.abs(j.v(ELE).caixa.balanco[0]) > 5 && Math.abs(j.v(ELE).caixa.balanco[0]) <= 14.1);
});

// ---------- grudar ----------
/** Quem está com a caixinha já na porta, com um caminhão ao lado nesta folga e neste alinhamento. */
function naPorta({ folga = .8, alinha = 0 } = {}, op, lugar = ELE) {
  const j = naMao(op, lugar); j.quem(lugar).x = LUGARES.porta; j.acao(lugar, 'usa').anda(.05); assert.equal(j.quem(lugar).func, 'porta');
  j.encosta = (f = folga, a = alinha) => { const p = j.p; saiCaminhao(p); Object.assign(p.caminhao, { t: 5, x: 0, v: CAMINHAO.v, z: p.van.z + a - CAMINHAO.chapaZ }); p.van.x = -(CAMINHAO.meiaL + 1 + f); p.van.v = CAMINHAO.v; };
  j.junto = (seg, cada) => j.anda(seg, p => { p.van.v = CAMINHAO.v; p.van.dir = 0; if (p.caminhao) p.van.x = -(CAMINHAO.meiaL + 1 + folga); return cada?.(p); });
  j.encosta(); j.mao(lugar, { esq: true }); j.junto(.05);
  j.mira = () => { const { chapa } = j.v(lugar).porta.caminhao; return [chapa[0], chapa[1]]; };
  return j;
}

test('solta, a caixinha chama um caminhão: sai do acostamento 50 m à frente e entra na direita a 52 km/h', () => {
  const j = naMao(); assert.ok(j.p.caminhao); perto(j.p.caminhao.z - j.p.van.z, CAMINHAO.parado, 2); assert.ok(j.p.caminhao.x > 1.5); assert.equal(j.v(0).rua.caminhao.seta, true);
  j.anda(CAMINHAO.acelera + 1); assert.equal(j.p.caminhao.x, RUA.faixas[2]); perto(j.p.caminhao.v * 3.6, 52, 1);
});

test('no meio das duas faixas a folga é 1,27 m: quem dirige tem de encostar', () => {
  const j = naPorta(); j.p.van.x = RUA.faixas[1]; j.anda(PASSO); perto(j.v(ELE).porta.caminhao.folga, 1.27, .01); assert.ok(j.v(ELE).porta.caminhao.folga > CAMINHAO.folga);
});

test('perto, alinhada e com a mira na chapa: gruda, e as viaturas vão embora', () => {
  const j = naPorta(); assert.equal(j.p.etapa, 'bipe');
  j.mao(ELE, { mira: j.mira(), dirMao: true }); j.junto(.5);
  assert.ok(j.tem('grudou')); assert.equal(j.quem(ELE).naMao, null); assert.equal(j.p.etapa, 'respiro'); assert.equal(j.v(ELE).bipe, null); assert.ok(j.p.viaturas.every(c => c.embora));
  assert.equal(j.quem(ELE).func, 'porta', 'fica olhando'); assert.equal(j.v(ELE).porta.grudou, true); j.junto(RASTREADOR.olha); assert.equal(j.quem(ELE).func, null); assert.ok(j.eventos.some(e => e.e === 'porta' && !e.aberta), 'e a porta fecha');
  j.junto(POLICIA.emboraEm - RASTREADOR.olha); assert.equal(j.p.viaturas.length, 0);
});

test('grudou: o caminhão arranca, e pelo menos duas viaturas passam pela porta atrás dele, sem encostar nele nem na van', () => {
  for (const [semente, d] of [[1, []], [2, [9]], [3, [14, 25, 40]], [4, [-1.5, 12]]]) {
    const j = naPorta({}, { semente }); j.p.viaturas = []; for (const x of d) { const c = chamaViatura(j.p, x); if (x < 0) c.x = j.p.van.x - 2.2; }
    j.mao(ELE, { mira: j.mira(), dirMao: true }); j.junto(.4); assert.ok(j.tem('grudou')); const passaram = new Set(); let adiante = 0;
    j.junto(RASTREADOR.olha - .3, p => {
      const P = j.v(ELE).porta, k = p.caminhao; for (const c of P.passam) { assert.equal(c.em.length, 2); if (c.em[0] > 200 && c.em[0] < 1100) passaram.add(c.id); if (Math.abs(c.alinha) < 3) assert.ok(c.folga > 0, 'não passa por dentro da van'); }
      if (k) { adiante = k.z - p.van.z; for (const c of p.viaturas) if (c.x > -1.5 && !c.saiu) assert.ok(p.van.z - c.d + 2 <= k.z - CAMINHAO.meioC + .05 || p.van.z - c.d - 2 >= k.z + CAMINHAO.meioC, 'não entra no caminhão'); }
    });
    assert.ok(adiante > 9, 'o baú sai da frente da porta'); assert.ok(passaram.size >= 2, `semente ${semente}: passaram ${passaram.size}`);
  }
});

test('quem não quer olhar sai antes, com E; e quem está ao volante vê as viaturas irem embora pela direita', () => {
  const j = naPorta(); j.mao(ELE, { mira: j.mira(), dirMao: true }); j.junto(.5); j.acao(ELE, 'sai').anda(.05); assert.equal(j.quem(ELE).func, null); assert.equal(j.v(0).van.porta, false);
  let viu = 0; j.junto(3.5, () => { viu = Math.max(viu, j.v(0).rua.viaturas.filter(c => c.embora && c.z > j.p.van.z + 3 && c.x > j.p.van.x + VAN.largura / 2).length); }); assert.ok(viu >= 1);
});

test('longe demais ou desalinhada: a mão estica e não alcança, e volta em 0,6 s', () => {
  for (const [folga, alinha] of [[CAMINHAO.folga + .15, 0], [.8, CAMINHAO.alinha + .3], [.8, -CAMINHAO.alinha - .3]]) {
    const j = naPorta({ folga, alinha }); j.mao(ELE, { mira: j.mira(), dirMao: true }); j.junto(.5);
    assert.ok(j.tem('curto'), `${folga} ${alinha}`); assert.ok(!j.tem('grudou')); assert.equal(j.quem(ELE).naMao, 'caixinha');
    j.limpa(); j.junto(.2); assert.ok(!j.tem('curto'), 'só estica de novo depois de voltar');
  }
});

test('mirou errado: gruda na lataria da própria van, e segurar o direito por 2,5 s arranca', () => {
  const j = naPorta(); j.mao(ELE, { mira: [1100, 200], dirMao: true }); j.junto(.5);
  assert.ok(j.tem('lataria')); assert.equal(j.v(ELE).porta.lataria, true);
  j.mao(ELE, { dirMao: false }); j.junto(.2); j.mao(ELE, { dirMao: true }); j.junto(2.3); assert.ok(!j.tem('arrancou')); assert.ok(j.v(ELE).porta.arranca > .8);
  j.junto(.4); assert.ok(j.tem('arrancou')); assert.equal(j.v(ELE).porta.lataria, false);
  j.mao(ELE, { dirMao: false }); j.junto(.7); j.mao(ELE, { dirMao: true, mira: j.mira() }); j.junto(.5); assert.ok(j.tem('grudou'), 'é tentar de novo');
});

test('perto demais bate: tranco de 0,8, e quem está na porta sem segurar cai para dentro', () => {
  const j = naPorta(); j.mao(ELE, { esq: false }); j.p.van.x = -(CAMINHAO.meiaL + 1 + .1); j.anda(PASSO);
  const t = j.eventos.find(e => e.e === 'tranco' && e.tipo === 'caminhao'); assert.equal(t.forca, TRANCO.caminhao); assert.ok(j.tem('caiu', ELE)); assert.equal(j.quem(ELE).func, null); assert.equal(j.quem(ELE).naMao, 'caixinha');
  assert.ok(-j.p.van.x - CAMINHAO.meiaL - 1 > .25, 'a van é jogada para o lado');
  const s = naPorta(); s.p.van.x = -(CAMINHAO.meiaL + 1 + .1); s.anda(PASSO); assert.equal(s.quem(ELE).func, 'porta', 'com a mão na alça, não cai');
});

test('o caminhão fica 38 s ao lado; depois vira, e outro sai uns 140 m adiante', () => {
  const j = naPorta(); j.p.caminhao.t = 0; const id = j.p.caminhao.id; j.junto(CAMINHAO.fica - .5); assert.equal(j.p.caminhao.id, id);
  j.anda(8, p => { p.van.v = CAMINHAO.v; return !(p.caminhao && p.caminhao.id !== id); }); assert.ok(j.p.caminhao.id !== id); perto(j.p.caminhao.z - j.p.van.z, CAMINHAO.outro, 2);
});

test('quem anda com a caixinha pode largar no chão, e qualquer um pega de novo', () => {
  const j = naMao(); j.quem(ELE).x = .6; j.acao(ELE, 'usa').anda(.05); assert.equal(j.quem(ELE).naMao, null, 'sem nada na frente, E põe no chão'); assert.deepEqual(j.v(1).chao, { x: .6 }); assert.ok(j.v(ELE).bipe);
  j.acao(1, 'sai'); j.quem(1).x = .5; j.acao(1, 'usa'); assert.equal(j.quem(1).naMao, 'caixinha'); assert.equal(j.v(1).chao, null);
  j.quem(1).x = LUGARES.volante; j.acao(0, 'sai').acao(1, 'usa'); assert.deepEqual([j.quem(1).func, j.quem(1).naMao], ['volante', null]); assert.ok(j.p.rastreador.chao !== null, 'pegou outra função: fica no chão');
});

test('quem cai da conexão com a caixinha: presa, embaralha; solta, fica no chão', () => {
  const j = naCaixinha(); aperta(j, ordem(j)[0]); desliga(j.p, ELE); assert.equal(j.p.rastreador.dentes, 0); assert.equal(j.p.rastreador.estado, 'preso'); religa(j.p, ELE); assert.equal(j.quem(ELE).func, 'caixinha', 'volta para a trava, já embaralhada');
  const m = naMao(); m.quem(ELE).x = -2; desliga(m.p, ELE); assert.equal(m.p.rastreador.chao, -2);
  const n = naPorta(); desliga(n.p, ELE); assert.equal(n.p.rastreador.chao, LUGARES.porta); assert.equal(n.v(1).van.porta, false); religa(n.p, ELE); assert.deepEqual([n.quem(ELE).naMao, n.p.rastreador.chao, n.quem(ELE).func], ['caixinha', null, null], 'volta e pega ela do chão');
});

test('com ela presa num esconderijo, quem para ali e aperta E pega ela, e não o que está ao lado', () => {
  for (const [onde, x] of Object.entries(ESCONDERIJOS)) for (const erro of [-.15, 0, .15]) {
    const j = partidaEm('bipe'); Object.assign(j.p.rastreador, { onde, x, estado: 'preso' }); j.acao(ELE, 'sai'); j.quem(ELE).x = Math.min(GENTE.limites[1], Math.max(GENTE.limites[0], x + erro));
    assert.equal(j.v(ELE).eu.frente.nome, 'caixinha', `${onde}, a ${erro} m`); j.acao(ELE, 'usa'); assert.equal(j.quem(ELE).func, 'caixinha', `${onde}, a ${erro} m`);
  }
});

test('com três ou com dois, a caixinha chega ao caminhão em qualquer esconderijo', () => {
  for (const [gente, lugar] of [[TRES, 2], [DOIS, 1]]) for (const onde of Object.keys(ESCONDERIJOS)) {
    const j = partidaEm('bipe', { gente }); Object.assign(j.p.rastreador, { onde, x: ESCONDERIJOS[onde] }); j.p.policia.proxima = Infinity;
    j.acao(lugar, 'sai'); j.quem(lugar).x = ESCONDERIJOS[onde]; j.acao(lugar, 'procura', { liga: true }).anda(.85); assert.equal(j.quem(lugar).func, 'caixinha', onde);
    for (const i of ordem(j)) aperta(j, i, lugar); assert.equal(j.quem(lugar).naMao, 'caixinha', onde);
  }
});
