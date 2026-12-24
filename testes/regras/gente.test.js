import test from 'node:test';
import assert from 'node:assert/strict';
import { GENTE, GERAL, LUGARES, VAN, TREMOR, DINHEIRO } from '../../regras/numeros.js';
import { desliga, religa, frente } from '../../regras/gente.js';
import { costurada } from '../../regras/cirurgia.js';
import { jogo, DOIS } from '../apoio/partida.js';

const semPolicia = p => { p.viaturas = []; p.ferida.perdido = 0; }; // ninguém dirige nestes testes, e van parada é cercada
const perto = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} longe de ${b}`);
const solta = (j, lugar, x) => { j.acao(lugar, 'sai'); j.quem(lugar).x = x; return j; };

test('o começo: motorista no volante, cirurgião na ferida, atiradora em pé no meio', () => {
  const j = jogo();
  assert.deepEqual([0, 1, 2].map(l => j.quem(l).func), ['volante', 'cirurgia', null]);
  assert.ok(Math.abs(j.quem(2).x) < 2);
});

test('com dois, sempre há um em cada, seja qual for a dupla', () => {
  const funcs = (...profs) => jogo({ gente: profs.map((prof, lugar) => ({ lugar, prof })) }).p.gente.map(g => g.func);
  assert.deepEqual(funcs('moto', 'cir'), ['volante', 'cirurgia']);
  assert.deepEqual(funcs('ati', 'cir'), ['volante', 'cirurgia'], 'sem motorista, dirige a atiradora');
  assert.deepEqual(funcs('ati', 'moto'), ['cirurgia', 'volante'], 'sem cirurgião, ele opera');
});

test('anda, não atravessa a van, e segurar para os pés', () => {
  const j = jogo(); j.quem(2).x = -4; j.mao(2, { anda: 1 }).anda(1); const { x } = j.quem(2); perto(x, GENTE.anda - 4, GENTE.anda * GENTE.arranca); assert.equal(j.quem(2).vira, 1);
  j.mao(2, { segura: true }).anda(1); assert.ok(j.quem(2).x - x < GENTE.anda * GENTE.arranca, 'para em um instante'); assert.equal(j.v(2).eu.vx, 0);
  j.mao(2, { segura: false }).anda(5); assert.equal(j.quem(2).x, GENTE.limites[1]); j.mao(2, { anda: -1 }).anda(5); assert.equal(j.quem(2).x, GENTE.limites[0]); assert.equal(j.quem(2).vira, -1);
});

test('corre de uma ponta à outra da van em menos de dois segundos, arrancando e parando com o corpo', () => {
  const j = jogo(); j.quem(2).x = GENTE.limites[0]; let t = 0; j.mao(2, { anda: 1 }).anda(5, () => { t += 1 / 60; return j.quem(2).x < GENTE.limites[1]; }); assert.ok(t < 2, `${t.toFixed(2)} s`);
  const a = jogo(); a.quem(2).x = -3; a.mao(2, { anda: 1 }).anda(1 / 60); assert.ok(a.v(2).eu.vx > 0 && a.v(2).eu.vx < 1, 'ainda arrancando'); a.anda(GENTE.arranca); perto(a.v(0).outros.find(o => o.lugar === 2).vx, GENTE.anda, .01, 'os outros veem');
  a.mao(2, { anda: 0 }).anda(1 / 60); const { vx, pose } = a.v(2).eu; assert.ok(vx > 1 && vx < GENTE.anda); assert.equal(pose, 'parado'); a.anda(GENTE.arranca); assert.equal(a.v(2).eu.vx, 0);
});

test('tranco sem se segurar derruba; a partir de 0,8, levanta mancando', () => {
  const j = jogo(); j.quem(2).x = -2;
  j.tranco(.3); assert.equal(j.quem(2).caido, 0, 'até 0,3 só balança');
  j.tranco(.5); assert.ok(j.quem(2).caido > 0); assert.ok(j.tem('caiu', 2));
  const x = j.quem(2).x; j.mao(2, { anda: 1 }).anda(1); assert.equal(j.quem(2).x, x, 'no chão não anda');
  j.anda(.3); assert.equal(j.quem(2).caido, 0); assert.equal(j.quem(2).manca, 0);
  j.mao(2, { anda: 0 }).tranco(.85); j.anda(GENTE.caido + .05);
  const y = j.quem(2).x; j.mao(2, { anda: 1 }).anda(1); perto(j.quem(2).x - y, GENTE.manca, .1, 'manca');
  j.mao(2, { anda: 0 }).anda(GENTE.mancaPor); assert.equal(j.quem(2).manca, 0);
});

test('quem se segura não sofre nada, e quem dirige está de cinto', () => {
  const j = jogo(); j.quem(2).x = -2; j.mao(2, { segura: true }).anda(.1);
  j.tranco(.85);
  assert.deepEqual([0, 2].map(l => [j.quem(l).caido, j.quem(l).manca]), [[0, 0], [0, 0]]);
  assert.ok(!j.tem('caiu'));
  assert.ok(j.quem(1).manca > 0, 'na ferida, sem segurar, sai mancando');
});

test('E usa o que está na frente, e só ao alcance', () => {
  const j = jogo(); solta(j, 1, 1.9);
  assert.equal(frente(j.p, j.quem(1)), null, 'entre a mala e o volante não há nada');
  j.acao(1, 'usa'); assert.equal(j.quem(1).func, null);
  j.quem(1).x = LUGARES.ferida + .5; assert.equal(frente(j.p, j.quem(1)).nome, 'ferida');
  j.acao(1, 'usa'); assert.equal(j.quem(1).func, 'cirurgia'); assert.equal(j.quem(1).x, LUGARES.ferida);
  j.acao(1, 'usa'); assert.equal(j.quem(1).func, 'cirurgia', 'E repetido por causa da rede não derruba ninguém da função');
  j.acao(1, 'sai'); assert.equal(j.quem(1).func, null);
});

test('usar uma função ocupada é segurar junto; o segundo assume sem deixar buraco', () => {
  const j = jogo(); j.quem(2).x = 2.5; j.acao(2, 'usa');
  assert.deepEqual([j.quem(2).func, j.quem(2).manda], ['volante', false]); assert.equal(j.quem(0).manda, true);
  j.mao(2, { dir: 1 }).anda(.3); assert.equal(j.p.van.dir, 0, 'quem segura junto não vira o volante');
  j.acao(0, 'sai'); assert.deepEqual([j.quem(2).manda, j.quem(0).func], [true, null]);
  j.anda(.1); assert.ok(j.p.van.dir > 0, 'no passo seguinte já está no comando'); assert.ok(!j.tem('trava'));
});

test('não cabem três na mesma função', () => {
  const j = jogo(); solta(j, 1, 2.5); j.acao(1, 'usa'); j.quem(2).x = 2.5; j.acao(2, 'usa');
  assert.equal(j.quem(2).func, null);
});

test('a mão cansa: aguenta um tempo sem tremer, mais 20% até o máximo, e bem mais com dois', () => {
  const calmo = p => { p.viaturas = []; p.etapaT = 0; p.ferida.perdido = 0; }, j = jogo(); j.anda(GENTE.treme - 1, calmo); assert.equal(j.v(0).eu.treme, 0); assert.ok(j.v(0).eu.cansaco > GENTE.avisa);
  j.anda(2, calmo); assert.ok(j.v(0).eu.treme > 0); j.anda(GENTE.treme * GENTE.cheio, calmo); perto(j.v(0).eu.treme, 1, 1e-6);
  const d = jogo({ gente: DOIS }); d.anda(GENTE.treme, calmo); perto(d.v(0).eu.cansaco, 1 / GERAL.doisJogadores, .01);
  const f = jogo({ primeira: true }); f.anda(GENTE.treme * GERAL.folgaPrimeira, calmo); perto(f.v(0).eu.cansaco, 1, .01, 'folga da primeira partida');
});

test('a mão do cirurgião demora 1,8 vez mais, só na cirurgia', () => {
  const j = jogo(); j.anda(GENTE.treme, semPolicia); perto(j.v(1).eu.cansaco, 1 / GENTE.cirurgiao, .01);
  const k = jogo({ gente: [{ lugar: 0, prof: 'cir' }, { lugar: 1, prof: 'ati' }] });
  k.acao(0, 'sai').acao(1, 'sai'); k.quem(0).x = LUGARES.volante; k.quem(1).x = LUGARES.ferida; k.acao(0, 'usa').acao(1, 'usa');
  const antes = [k.v(0).eu.cansaco, k.v(1).eu.cansaco]; k.anda(GENTE.treme * .2, semPolicia); // com dois, a mão aguenta M vezes mais
  for (const l of [0, 1]) perto(k.v(l).eu.cansaco - antes[l], .2 / GERAL.doisJogadores, .005);
});

test('sair e voltar não firma a mão: só passa longe, 25 s do cheio ao zero', () => {
  const j = jogo({ gente: DOIS }); j.quem(0).cansaco.volante = 1.2; j.p.viaturas = [];
  j.acao(0, 'sai').anda(1).acao(0, 'usa').anda(.1); assert.ok(j.v(0).eu.treme > .6, String(j.v(0).eu.treme));
  j.acao(0, 'sai').anda(GENTE.firma + .1); assert.equal(j.quem(0).cansaco.volante, 0);
});

test('quem segura junto não cansa nem descansa', () => {
  const j = jogo(); j.quem(2).cansaco.volante = .5; j.quem(2).x = 2.5; j.acao(2, 'usa').anda(20);
  assert.equal(j.quem(2).cansaco.volante, .5);
});

test('M muda no meio sem salto: a fração gasta fica', () => {
  const j = jogo(); j.anda(GENTE.treme / 2, semPolicia); const c = j.quem(0).cansaco.volante; perto(c, .5, .01);
  desliga(j.p, 2); assert.equal(j.p.M, GERAL.doisJogadores); assert.equal(j.quem(0).cansaco.volante, c);
  j.anda(GENTE.treme * .2, semPolicia); perto(j.quem(0).cansaco.volante - c, .2 / GERAL.doisJogadores, .005);
  religa(j.p, 2); assert.equal(j.p.M, 1);
});

test('a mão que treme faz a van serpentear', () => {
  const j = jogo(); j.quem(0).cansaco.volante = 1.2; let max = 0;
  j.anda(2.4, p => { max = Math.max(max, Math.abs(p.van.giro)); });
  perto(max, TREMOR.volante, .01);
});

test('volante vazio: segue reto, perde velocidade, e na curva raspa no meio-fio', () => {
  const j = jogo({ gente: [{ lugar: 0, prof: 'ati' }, { lugar: 1, prof: 'cir' }] }); j.acao(0, 'sai').anda(5);
  perto(j.p.van.v, VAN.vIni - 5 * VAN.semMotorista, .05); assert.equal(j.p.van.x, 0);
  j.p.van.v = 20; j.p.rua.curvas.push({ id: 1, z: j.p.van.z, comp: 90, lado: -1, forca: 1 }); j.anda(4);
  assert.ok(j.eventos.some(e => e.e === 'tranco' && e.tipo === 'meioFio'));
});

test('a trava do motorista: a van segue na faixa por 12 s ou uma curva, e rearma em 40 s', () => {
  const j = jogo(); j.p.van.x = -.6; j.acao(0, 'sai').anda(3);
  assert.ok(j.tem('trava')); perto(j.p.van.x, 0, .1, 'volta ao meio da faixa'); assert.ok(j.p.van.v > VAN.vIni - 1.5);
  j.anda(9.5); assert.equal(j.p.trava.resta, 0); const v = j.p.van.v; j.anda(1); assert.ok(v - j.p.van.v > 1, 'acabou: volante vazio');
  j.quem(0).x = 2.6; j.acao(0, 'usa').limpa().acao(0, 'sai').anda(.1); assert.ok(!j.tem('trava'), 'ainda não rearmou');
  j.acao(0, 'usa').anda(VAN.travaRearma, semPolicia).limpa().acao(0, 'sai').anda(.1); assert.ok(j.tem('trava'));
  const c = jogo(); c.p.van.v = 20; c.p.rua.curvas.push({ id: 1, z: 30, comp: 60, lado: 1, forca: 1 }); c.acao(0, 'sai').anda(4);
  assert.ok(Math.abs(c.p.van.x) < 1, `na curva ficou em ${c.p.van.x}`); c.anda(1.5); assert.equal(c.p.trava.resta, 0, 'uma curva só');
});

test('só o motorista tem trava', () => {
  const j = jogo({ gente: [{ lugar: 0, prof: 'ati' }, { lugar: 1, prof: 'cir' }] });
  j.acao(0, 'sai').anda(.1); assert.ok(!j.tem('trava')); assert.equal(j.v(1).painel, undefined);
});

test('o manual: M abre e fecha, andar fecha, cair fecha', () => {
  const j = jogo(); j.quem(2).x = 0;
  j.acao(2, 'manual'); assert.ok(j.quem(2).manual); j.acao(2, 'manual'); assert.ok(!j.quem(2).manual);
  j.acao(2, 'manual').mao(2, { anda: 1 }).anda(.1); assert.ok(!j.quem(2).manual);
  j.mao(2, { anda: 0 }).acao(2, 'manual').tranco(.5); assert.ok(!j.quem(2).manual);
  j.acao(0, 'manual'); assert.ok(j.quem(0).manual, 'quem dirige também pode ler');
});

test('dinheiro: pega na mala em 0,4 s, joga na porta de trás em 0,6 s, e o placar desce', () => {
  const j = jogo(); j.quem(2).x = LUGARES.mala; j.acao(2, 'usa').anda(.3); assert.equal(j.quem(2).naMao, null);
  j.anda(.2); assert.equal(j.quem(2).naMao, 'maco'); assert.ok(j.tem('maco', 2));
  j.quem(2).x = LUGARES.traseira; j.acao(2, 'usa').anda(.7);
  assert.equal(j.quem(2).naMao, null); assert.equal(j.p.dinheiro.jogado, DINHEIRO.maco); assert.ok(j.tem('notas'));
  assert.ok(j.v(2).mala < 1);
});

test('quem pega uma função com o maço na mão devolve ele à mala', () => {
  const j = jogo(); j.quem(2).naMao = 'maco'; j.quem(2).x = LUGARES.volante; j.acao(2, 'usa');
  assert.equal(j.quem(2).naMao, null); assert.equal(j.p.dinheiro.jogado, 0);
});

test('a mala acaba', () => {
  const j = jogo(); j.p.dinheiro.jogado = DINHEIRO.total; j.quem(2).x = LUGARES.mala;
  assert.equal(frente(j.p, j.quem(2)), null); j.acao(2, 'usa').anda(1); assert.equal(j.quem(2).naMao, null);
});

test('quem cai da conexão larga a função', () => {
  const j = jogo(); desliga(j.p, 0); assert.equal(j.quem(0).func, null); assert.equal(j.quem(0).ligado, false);
  j.mao(0, { anda: -1, dir: 1 }).anda(1); assert.equal(j.p.van.dir, 0);
  j.acao(0, 'usa'); assert.equal(j.quem(0).func, null, 'desligado não age');
});

test('quem volta da queda retoma a função, se ninguém pegou', () => {
  const j = jogo(); desliga(j.p, 0); religa(j.p, 0); assert.deepEqual([j.quem(0).func, j.quem(0).manda, j.p.trava.resta], ['volante', true, 0]);
  desliga(j.p, 0); j.quem(2).x = LUGARES.volante; j.acao(2, 'usa'); religa(j.p, 0); assert.deepEqual([j.quem(0).func, j.quem(2).func], [null, 'volante'], 'alguém pegou: volta em pé');
  j.quem(2).ligado = true; religa(j.p, 2); assert.equal(j.quem(2).func, 'volante', 'religar quem está ligado não faz nada');
  const k = jogo(); k.acao(0, 'sai'); desliga(k.p, 0); religa(k.p, 0); assert.equal(k.quem(0).func, null, 'quem andava volta andando');
  const m = jogo(); desliga(m.p, 1); costurada(m.p.ferida); religa(m.p, 1); assert.equal(m.quem(1).func, null, 'a ferida fechou enquanto isso');
});

test('ação de quem não existe, desconhecida ou torta é ignorada', () => {
  const j = jogo(); const antes = JSON.stringify(j.p);
  for (const a of [undefined, null, 'x', '__proto__', 'constructor', 'toString', 7, {}]) j.acao(2, a);
  j.acao(9, 'usa'); assert.equal(JSON.stringify(j.p), antes);
});
