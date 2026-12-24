import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CORACAO, GENTE, GERAL, LUGARES, PASSO, SANGUE, GEMIDO } from '../../regras/numeros.js';
import { costurada } from '../../regras/cirurgia.js';
import { partidaEm, jogo, DOIS } from '../apoio/partida.js';

const perto = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} longe de ${b}`);
const PERIODO = 60 / CORACAO.porMinuto / PASSO; // em tiques

/** Na massagem, com o coração já parado. Quem opera vira quem massageia. */
function parada({ perdido = 0, bala = true, ...op } = {}) {
  const j = partidaEm('respiro', op); if (bala) costurada(j.p.ferida); j.p.ferida.perdido = perdido; j.p.rastreador.estado = 'foi';
  j.p.van.v = 12; j.p.prazo = 1; j.anda(CORACAO.bipesTortos + .1); assert.equal(j.p.coracao.estado, 'parou');
  /** Uma batida por ciclo, `erro` segundos fora do tempo. */
  j.bombeia = (lugar, seg, erro = 0) => { let n = -1; return j.anda(seg, p => { p.van.v = 12; const t = (p.tique - p.coracao.inicio - erro / PASSO) / PERIODO, k = Math.round(t); if (k > n && Math.abs(t - k) * PERIODO <= .5) { n = k; j.acao(lugar, 'massagem', { k: p.tique }); } }); };
  j.enche = lugar => { j.p.coracao.fluxo = .97; let i = 0; while (!j.p.coracao.pas && i++ < 5) j.bombeia(lugar, .6); assert.ok(j.p.coracao.pas); return j; };
  j.choca = (lugar, fim = () => {}) => { j.mao(lugar, { dirMao: true }).anda(1.05); fim(); return j.mao(lugar, { dirMao: false }).anda(.05); };
  return j;
}

test('depois do respiro o coração sempre para: três bipes tortos, linha contínua, e quem operava já está na massagem', () => {
  const j = partidaEm('respiro'); j.anda(GERAL.respiro + .1); assert.equal(j.p.etapa, 'parada'); assert.ok(j.tem('parou')); assert.equal(j.v(0).coracao.estado, 'torto'); assert.equal(j.quem(1).func, 'massagem');
  j.anda(CORACAO.bipesTortos); assert.deepEqual([j.v(0).coracao.estado, j.v(0).coracao.bat], ['parou', 0]); assert.equal(j.v(1).amigo.rosto, 'apagado');
});

test('no tempo, o fluxo enche em uns 16 s', () => {
  const j = parada({ gente: DOIS }); j.quem(1).cansaco.massagem = 0; let t = 0; while (!j.p.coracao.pas && t < 40) { j.quem(1).cansaco.massagem = 0; j.bombeia(1, .5); t += .5; } perto(t, 16, 1.5);
  assert.ok(j.eventos.filter(e => e.e === 'massagem').every(e => e.boa)); assert.equal(j.v(1).massagem.pas, true);
});

test('±98 ms vale; fora disso soma pouco e range; cansado, só ±60 ms, e vale menos', () => {
  const uma = (erro, cansada) => { // espera a quinta batida do compasso e clica `erro` segundos fora dela
    const j = parada(), alvo = Math.round(j.p.coracao.inicio + 5 * PERIODO + erro / PASSO);
    j.anda((alvo - j.p.tique) * PASSO); j.quem(1).cansaco.massagem = cansada ? 1.1 : 0; const f = j.p.coracao.fluxo;
    j.acao(1, 'massagem'); return j.p.coracao.fluxo - f;
  };
  perto(uma(0), CORACAO.boa, 1e-9); perto(uma(.083), CORACAO.boa, 1e-9); perto(uma(-.083), CORACAO.boa, 1e-9); perto(uma(.125), CORACAO.fora, 1e-9);
  perto(uma(.04, true), CORACAO.boaCansada, 1e-9); perto(uma(.083, true), CORACAO.fora, 1e-9);
});

test('metralhar o botão não adianta: uma batida por compasso', () => {
  const j = parada(); j.anda(8, () => { j.acao(1, 'massagem'); }); assert.ok(j.p.coracao.fluxo < .55, String(j.p.coracao.fluxo));
  const b = parada(); b.bombeia(1, 8); assert.ok(b.p.coracao.fluxo > j.p.coracao.fluxo * .9);
});

test('parado, o fluxo desce 0,05 por segundo; mais devagar com dois', () => {
  for (const [gente, r] of [[undefined, .05], [DOIS, .05 / GERAL.doisJogadores]]) { const j = parada({ gente }); j.p.coracao.fluxo = .5; j.anda(1); const f = j.p.coracao.fluxo; j.anda(4); perto(f - j.p.coracao.fluxo, 4 * r, .002); }
});

test('batida de até 300 ms atrás vale, por causa da rede; mais velha ou do futuro, não', () => {
  const c = d => { const j = parada(); j.anda(3); const batida = Math.round(j.p.coracao.inicio + Math.floor((j.p.tique - j.p.coracao.inicio) / PERIODO) * PERIODO); while (j.p.tique < batida + d) j.anda(PASSO); j.acao(1, 'massagem', { k: batida }); j.anda(PASSO); return j.p.coracao.ultima?.boa; };
  assert.equal(c(15), true); assert.equal(c(30), false);
  const f = parada(); f.acao(1, 'massagem', { k: f.p.tique + 5000 }).acao(1, 'massagem', { k: 'x' }); assert.ok((f.p.coracao.ultima?.tique ?? 0) <= f.p.tique + 3);
});

test('com o fluxo cheio, segurar o direito carrega em 1 s e soltar dá o choque: o coração volta', () => {
  const j = parada().enche(1); j.mao(1, { dirMao: true }).anda(.5); perto(j.v(1).massagem.carga, .5, .03); perto(j.v(0).painel.choque, .5, .03, 'quem dirige vê CHOQUE'); assert.ok(j.tem('carga'));
  j.anda(.6).mao(1, { dirMao: false }).anda(.05); assert.deepEqual(j.eventos.filter(e => e.e === 'choque').map(e => e.ok), [true]); assert.ok(j.tem('voltou')); assert.equal(j.p.etapa, 'corrida'); assert.equal(j.p.coracao.estado, 'bate');
  assert.equal(j.quem(1).func, 'cirurgia', 'as mãos voltam para a ferida');
});

test('soltar antes de carregar não dá choque; sem fluxo cheio não há pás', () => {
  const j = parada().enche(1); j.mao(1, { dirMao: true }).anda(.6).mao(1, { dirMao: false }).anda(.1); assert.ok(!j.tem('choque')); assert.equal(j.p.coracao.carga, 0);
  const k = parada(); k.p.coracao.fluxo = .6; k.choca(1); assert.ok(!k.tem('choque') && !k.tem('carga'));
});

test('van virando ou tranco na hora: a pá escorrega e o fluxo cai para 0,6', () => {
  const curva = parada().enche(1); curva.choca(1, () => curva.mao(0, { dir: 1 }).anda(.15)); assert.deepEqual(curva.eventos.filter(e => e.e === 'choque').map(e => e.ok), [false]); perto(curva.p.coracao.fluxo, CORACAO.falhou, .01); assert.equal(curva.p.etapa, 'parada');
  const tranco = parada().enche(1); tranco.mao(1, { dirMao: true }).anda(1.05).tranco(.5).mao(1, { dirMao: false }).anda(.05); assert.deepEqual(tranco.eventos.filter(e => e.e === 'choque').map(e => e.ok), [false]);
});

test('o choque apaga farol e luz da maca por 2 s', () => {
  for (const bateria of ['farol', 'maca']) {
    const j = parada().enche(1); j.p.luz.bateria = bateria; j.choca(1); j.anda(.3); assert.deepEqual(j.v(0).luz, { maca: 0, farol: 0 }); j.anda(1.3); assert.deepEqual(j.v(0).luz, { maca: 0, farol: 0 });
    j.anda(.7); assert.deepEqual(j.v(0).luz, { maca: +(bateria === 'maca'), farol: +(bateria === 'farol') });
  }
});

test('quantos choques: 1, 2 ou 3, conforme o sangue perdido', () => {
  const [um, dois] = CORACAO.choques; for (const [perdido, quantos] of [[um - .1, 1], [um + .1, 2], [dois + .1, 3]]) { const j = parada({ perdido }); let n = 0; while (j.p.etapa === 'parada' && n < 5) { j.quem(1).cansaco.massagem = 0; j.enche(1).choca(1); n++; } assert.equal(n, quantos, `perdido ${perdido}`); }
});

test('cansa em 12 s, e quem chega com E assume sem perder o fluxo', () => {
  const j = parada(); j.anda(GENTE.massagemTreme + .2 - CORACAO.bipesTortos); assert.equal(j.v(1).massagem.cansada, true); j.p.coracao.fluxo = .5;
  j.quem(2).x = LUGARES.ferida; assert.equal(j.v(2).eu.frente.nome, 'massagem'); assert.equal(j.v(2).eu.frente.ocupada, true); j.acao(2, 'usa').anda(PASSO);
  assert.deepEqual([j.quem(2).func, j.quem(2).manda, j.quem(1).func], ['massagem', true, null]); perto(j.p.coracao.fluxo, .5, .01); assert.equal(j.v(2).massagem.cansada, false);
  j.anda(GENTE.massagemFirma); assert.ok(j.quem(1).cansaco.massagem < .25, 'a mão firma em 10 s');
});

test('tempo demais sem trazer de volta: "O coração dele parou e não voltou". Com dois, há mais tempo', () => {
  const j = parada(); j.anda(GERAL.parada - 2); assert.equal(j.p.fim, null); perto(j.v(1).massagem.falta, 2, .3); j.anda(3); assert.deepEqual([j.p.fim.ganhou, j.p.fim.motivo], [false, 'coracao']);
  const d = parada({ gente: DOIS }); d.anda(GERAL.parada * GERAL.doisJogadores - 2); assert.equal(d.p.fim, null); d.anda(3); assert.equal(d.p.fim.motivo, 'coracao');
});

test('voltou: os pontos estouram, e aparece outra bala', () => {
  const j = parada(); assert.equal(j.p.ferida.parte, 'pronta'); j.enche(1).limpa().choca(1); assert.deepEqual([j.p.ferida.parte, j.p.ferida.qual, j.p.ferida.bala.fora], ['bala', 2, false]); perto(j.p.ferida.gaze, SANGUE.reabre, .05);
  for (const lugar of [0, 1, 2]) { assert.deepEqual(j.eventos.find(e => e.e === 'estourou'), { e: 'estourou', n: 0, x: LUGARES.ferida }); assert.deepEqual(j.v(lugar).missao.metas.find(m => m.id === 'bala').quanto, [1, 2]); }
});

test('nenhum outro jogador na ferida consegue operar durante a parada', () => {
  const j = parada({ bala: false }); assert.equal(j.v(1).ferida, undefined); assert.ok(j.v(1).massagem); j.acao(1, 'fecha').anda(.1); assert.ok(!j.tem('vazio'));
});

// ---------- gemido ----------
test('o amigo geme a cada 9 a 16 s; perto do rastreador, mais vezes e mais alto', () => {
  const ouve = (x, estado, seg = 240) => { const j = jogo({ onde: 'banco' }); j.p.rastreador.estado = estado; j.p.prazo = -99; j.p.sossego = -1e9; [0, 1, 2].forEach(l => { j.acao(l, 'sai'); j.quem(l).x = l === 2 ? x : -4.4; }); costurada(j.p.ferida); j.anda(seg, p => { p.van.v = 16; p.van.x = 0; p.trava.resta = 0; }); return j.eventos.filter(e => e.e === 'gemido'); };
  const longe = ouve(-3, 'escondido'), colado = ouve(LUGARES.banco, 'escondido'), foi = ouve(LUGARES.banco, 'foi');
  assert.ok(longe.length >= 14 && longe.length <= 27, String(longe.length)); assert.ok(longe.every(e => e.vol === 1));
  assert.ok(colado.length >= 240 / GEMIDO.cadaPerto - 5 && colado.length > longe.length * 1.4, String(colado.length)); assert.ok(colado.every(e => Math.abs(e.vol - GEMIDO.volPerto) < 1e-9));
  assert.ok(foi.length < 28 && foi.every(e => e.vol === 1), 'foi embora, passou');
});

test('com o coração parado ele não geme', () => { const j = parada(); j.limpa().anda(30); assert.ok(!j.tem('gemido')); });

test('nenhum texto do jogo comenta o gemido', () => {
  const pasta = new URL('../../publico/', import.meta.url), textos = [];
  for (const arq of fs.readdirSync(pasta, { recursive: true }).map(String).filter(a => /\.(js|html|css)$/.test(a))) {
    const t = fs.readFileSync(new URL(arq.replaceAll('\\', '/'), pasta), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const m of t.matchAll(/(['"`>])([^'"`<>\n]*\b(?:gem[eiou]\w*)[^'"`<>\n]*)/gi)) if (/\s/.test(m[2].trim())) textos.push(`${arq}: ${m[2]}`);
  }
  assert.deepEqual(textos, []);
});
