import test from 'node:test';
import assert from 'node:assert/strict';
import { PASSO, POLICIA, BECO, TRANCO, DINHEIRO, VAN, RUA, MISSAO, GERAL, DIFICIL } from '../../regras/numeros.js';
import { chamaViatura, atrasaViaturas, vaoEmbora, acerta } from '../../regras/policia.js';
import { comecaEtapa } from '../../regras/partida.js';
import { partidaEm, jogo, DOIS } from '../apoio/partida.js';

const perto = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} longe de ${b}`);
const firme = (j, v) => p => { p.van.v = v; p.ferida.perdido = 0; }; // mantém a velocidade
/** Viaturas atrás da van, e mais nenhuma chegando. */
const coladas = (j, n, d = 9, tipo) => { j.p.viaturas = []; j.p.policia.proxima = Infinity; for (let i = 0; i < n; i++) chamaViatura(j.p, d + i * 1.5, tipo); return j; };
const paraSempre = j => { j.p.policia.ataque = Infinity; return j; }; // nenhuma ataca
/** Uma viatura atrás da van, que anda na faixa do meio, até ela avisar que vem pelo lado. */
function ateAvisar(op = {}, v = 17) {
  const j = coladas(partidaEm(op.etapa ?? 'bipe', op), 1, 10, op.tipo); j.p.van.x = op.x ?? RUA.faixas[1]; j.p.van.v = v;
  j.anda(60, p => { p.van.v = v; p.van.x += (RUA.faixas[1] - p.van.x) * .03; p.ferida.perdido = 0; return !p.eventos.some(e => e.e === 'prepara' && e.lado); });
  assert.ok(j.eventos.at(-1).lado, 'ela tem de avisar'); return j;
}
const forte = e => e.e === 'tranco' && e.forca > TRANCO.cai, pancadas = j => j.eventos.filter(forte);

test('na calma, uma patrulha segue de longe; andar devagar deixa ela chegar, e a 20 m vira perseguição', () => {
  const j = jogo(); assert.equal(j.p.viaturas.length, 1); assert.equal(j.p.viaturas[0].d, POLICIA.patrulha);
  const { patrulha, patrulhaV, patrulhaAte } = POLICIA;
  j.anda(5, firme(j, patrulhaV + .5)); assert.equal(j.p.viaturas[0].d, patrulha, 'nesse passo ela não chega');
  j.anda(3, firme(j, 10)); perto(j.p.viaturas[0].d, patrulha - 3 * (patrulhaV - 10), 1); assert.ok(j.p.viaturas[0].patrulha);
  j.p.viaturas[0].d = 26; j.anda(2, firme(j, 8)); assert.equal(j.p.viaturas[0].patrulha, false); assert.ok(j.tem('chegou'));
  const k = jogo(); k.anda(patrulhaAte - 1, firme(k, 20)); assert.ok(k.p.viaturas[0].patrulha); k.anda(1.5, firme(k, 20)); assert.equal(k.p.viaturas[0].patrulha, false, 'ninguém escapa dela para sempre');
});

test('chegam uma de cada vez, sempre da mesma distância; com dois, mais espaçadas', () => {
  const chegadas = (etapa, gente) => { const j = partidaEm(etapa, { gente }), t = []; let n = 0; if (etapa === 'corrida') j.p.rastreador.estado = 'foi'; paraSempre(j).anda(66, p => { p.van.v = 22; p.policia.cerco = 0; p.ferida.perdido = 0; if (p.policia.id > n) t.push(p.etapaT); n = p.policia.id; }); return t.filter(x => x > 1).map(Math.round); };
  const de = ({ primeira, cada }, M, p1 = primeira) => { const l = []; for (let t = p1; t < 66; t += cada * M) l.push(Math.round(t)); return l; };
  const iguais = (vieram, certas) => vieram.forEach((t, i) => perto(t, certas[i], 1.01)), tres = chegadas('bipe'); iguais(tres, de(POLICIA.bipe, 1)); assert.ok(tres.length >= 3);
  const dois = chegadas('bipe', DOIS); iguais(dois, de(POLICIA.bipe, GERAL.doisJogadores)); assert.ok(dois.length >= 1);
  const corrida = chegadas('corrida'); iguais(corrida, de(POLICIA.corrida, 1)); assert.ok(corrida.length >= 4);
  const j = partidaEm('bipe'); let d; j.anda(12, p => { d ??= p.viaturas[0]?.d; }); perto(d, POLICIA.bipe.de, 1);
});

test('atrás da van, cada uma toma a sua vaga: na faixa dela e nas duas do lado', () => {
  const j = paraSempre(coladas(partidaEm('bipe'), 3, 40)); j.p.van.x = RUA.faixas[1]; j.anda(14, firme(j, 17));
  const L = j.p.viaturas.toSorted((a, b) => a.d - b.d); L.forEach((c, i) => perto(c.d, POLICIA.vagas[i][0], 1.2)); assert.equal(new Set(L.map(c => Math.round(c.x))).size, 3);
});

test('emparelha, abre, avisa e bate: a van é jogada para o outro lado e perde velocidade', () => {
  const j = ateAvisar(), c = j.p.viaturas[0], { lado } = c, x = j.p.van.x;
  assert.ok(lado === 1 || lado === -1); perto(c.d, POLICIA.capo, 1); assert.ok(lado * (c.x - x) > 1.95, 'fora da faixa da van');
  const v = j.v(0).rua.viaturas[0]; assert.deepEqual([v.lado, v.tipo, v.fora], [lado, 'viatura', 0]); assert.ok(v.z > j.p.van.z, 'quem dirige vê o capô');
  assert.ok(j.eventos.some(e => e.e === 'prepara' && e.para === 'volante' && e.lado === lado)); assert.ok(j.tem('ataque'));
  j.limpa().anda(POLICIA.aviso - .15); assert.equal(pancadas(j).length, 0); assert.ok(j.p.viaturas[0].prepara > .7);
  j.anda(1.2); const [t] = pancadas(j); assert.deepEqual([t.tipo, t.forca], ['lateral', POLICIA.tipos.viatura.tranco]);
  assert.ok(-lado * (j.p.van.x - x) > 1.2, 'jogada para o outro lado'); assert.ok(j.p.van.v < 17);
});

test('jogar a van em cima dela na hora ganha: ela é que sai, e no meio-fio roda', () => {
  const j = ateAvisar(), { lado, id } = j.p.viaturas[0];
  j.limpa().anda(.3); j.mao(0, { dir: lado }).anda(1.6, p => !p.eventos.some(e => e.e === 'rodou'));
  assert.ok(j.tem('jogou')); assert.equal(pancadas(j).length, 0, 'quem ganha não leva tranco forte'); assert.deepEqual(j.eventos.find(e => e.e === 'rodou'), { e: 'rodou', id, por: 'van' });
  assert.equal(j.p.policia.derrubadas, 1); const c = j.p.viaturas[0]; j.mao(0, { dir: 0 }).anda(1.4, firme(j, 17)); assert.ok(c.fora > .8 && c.d > 5 && Math.abs(c.giro) > 1, 'roda e fica para trás');
  assert.ok(!j.p.viaturas.some(k => k.o !== 'roda')); j.anda(8, firme(j, 17)); assert.equal(j.p.viaturas.length, 0);
});

test('dá para jogar a que só emparelhou, antes de ela vir; sem força, só encosta', () => {
  const j = coladas(partidaEm('bipe'), 1, 10); j.p.van.x = RUA.faixas[1]; j.anda(14, p => { p.van.v = 17; const c = p.viaturas[0]; return !(c.o === 'emparelha' && c.d < 0); });
  const { lado } = j.p.viaturas[0]; j.limpa().mao(0, { dir: lado }).anda(.7); assert.ok(j.tem('jogou')); assert.ok(!j.tem('prepara'));
});

test('frear no aviso faz ela passar reto e ficar na frente', () => {
  const j = ateAvisar(); j.limpa().anda(.35); j.mao(0, { acel: -1 }).anda(.8); j.mao(0, { acel: 0 }).anda(.5);
  assert.equal(pancadas(j).length, 0); assert.ok(j.tem('desviou')); assert.ok(j.p.viaturas[0].d < 0);
  j.anda(6, firme(j, 14)); assert.ok(j.p.viaturas[0].d > 0, 'e volta para trás');
});

test('acertar por trás quem brecou na frente derruba ela, mas sacode a van', () => {
  const j = coladas(partidaEm('bipe'), 1); Object.assign(j.p.viaturas[0], { d: -9, x: j.p.van.x, v: 10, o: 'passou' }); j.anda(1, p => { if (p.tique < 5) p.van.v = 20; });
  assert.ok(j.eventos.some(e => e.e === 'rodou' && e.por === 'van')); perto(pancadas(j)[0].forca, POLICIA.naTraseira, 1e-9);
});

test('camburão: bate mais forte, e com a van não sai do lugar', () => {
  const j = ateAvisar({ tipo: 'camburao' }), { lado } = j.p.viaturas[0]; j.limpa().anda(2);
  assert.deepEqual([pancadas(j)[0].tipo, pancadas(j)[0].forca], ['camburao', POLICIA.tipos.camburao.tranco]);
  const k = ateAvisar({ tipo: 'camburao' }), l = k.p.viaturas[0].lado; k.limpa().anda(.3); k.mao(0, { dir: l }).anda(1.5); assert.ok(!k.tem('jogou') && !k.tem('rodou')); assert.ok(pancadas(k).length > 0);
  assert.ok(lado); assert.ok(k.p.viaturas[0].vida === 1);
});

test('sem lugar do lado ela vem por trás, e empurra para a frente; mudar de faixa faz errar', () => {
  const j = coladas(partidaEm('bipe'), 1, 10), cerca = p => { p.van.v = 15; p.rua.carros = [-1, 1].map((l, i) => ({ id: 900 + i, tipo: 'carro', faixa: 1 + l, x: RUA.faixas[1] + l * RUA.larguraFaixa, z: p.van.z, v: 15, cruzeiro: 15, cor: 0, troca: 9 })); };
  j.p.van.x = RUA.faixas[1]; j.anda(12, p => { cerca(p); return !p.eventos.some(e => e.e === 'prepara'); }); assert.equal(j.eventos.find(e => e.e === 'prepara').lado, 0);
  j.limpa().anda(3, cerca); const t = pancadas(j)[0]; assert.deepEqual([t.tipo, t.lado], ['empurrao', undefined]);
  const k = coladas(partidaEm('bipe'), 1, 10); k.p.van.x = 0; Object.assign(k.p.viaturas[0], { o: 'mira', t: 0, x: 0, d: 8, v: 17 }); k.p.van.v = 17; k.mao(0, { dir: -1 }).anda(1); k.mao(0, { dir: 0 }).anda(3, firme(k, 17)); assert.equal(pancadas(k).length, 0);
});

test('viatura do lado não desvia de ônibus: roda. De moto, ninguém encosta', () => {
  const comVeiculo = tipo => { const j = ateAvisar(), c = j.p.viaturas[0]; j.limpa(); j.p.rua.carros = [{ id: 950, tipo, faixa: 0, x: c.x, z: j.p.van.z - c.d + 9, v: 8, cruzeiro: 8, cor: 0, troca: 9 }]; j.anda(.75, firme(j, 17)); return j; };
  assert.ok(comVeiculo('onibus').eventos.some(e => e.e === 'rodou' && e.por === 'transito')); assert.ok(!comVeiculo('moto').tem('rodou'));
});

test('tiro: três na lataria, um no pneu; de longe amassa metade; e o susto estraga o ataque', () => {
  const j = paraSempre(coladas(partidaEm('bipe'), 3, 12)), [a, b, c] = j.p.viaturas; j.anda(PASSO);
  assert.equal(acerta(j.p, a.id, { roda: true }), true); assert.equal(a.o, 'roda'); assert.equal(j.p.eventos.at(-1).por, 'tiro');
  assert.deepEqual([acerta(j.p, b.id), acerta(j.p, b.id), acerta(j.p, b.id)], [false, false, true]);
  for (let i = 0; i < 5; i++) assert.equal(acerta(j.p, c.id, { longe: true }), false); perto(j.v(0).rua.viaturas.find(k => k.id === c.id).vida, 1 / 6, 1e-6);
  assert.equal(acerta(j.p, a.id), false, 'quem já rodou não conta de novo'); assert.equal(acerta(j.p, 999), false);
  const k = ateAvisar(); acerta(k.p, k.p.viaturas[0].id); k.limpa().anda(1.5, firme(k, 17)); assert.equal(pancadas(k).length, 0);
  const p = coladas(partidaEm('bipe'), 1, 12, 'camburao'), pesado = p.p.viaturas[0]; assert.equal(acerta(p.p, pesado.id, { roda: true }), false); perto(pesado.vida, 5 / 8, 1e-6);
});

test('ninguém fica muito tempo sem apanhar: com uma viatura colada, um ataque a cada 4 a 7 s; com três, bem mais', () => {
  const ritmo = n => { const j = coladas(partidaEm('bipe'), n); j.p.van.x = RUA.faixas[1]; j.anda(60, p => { p.van.v = 17; p.van.x += (RUA.faixas[1] - p.van.x) * .02; p.policia.cerco = 0; p.ferida.perdido = 0; }); return 60 / j.eventos.filter(e => e.e === 'prepara').length; };
  const uma = ritmo(1), tres = ritmo(3); assert.ok(uma > 4 && uma < 7.5, `uma: a cada ${uma.toFixed(1)} s`); assert.ok(tres < uma * .7, `três: a cada ${tres.toFixed(1)} s`);
});

test('quatro a menos de 22 m por 6 s: cercaram a van. Com dois, há mais tempo. Quem rodou não conta', () => {
  const { por, quantas } = POLICIA.cerco, j = paraSempre(coladas(partidaEm('bipe'), quantas)); j.anda(por - .2, firme(j, 16)); assert.equal(j.p.fim, null); assert.ok(j.v(0).rua.cerco > .9);
  j.anda(.4, firme(j, 16)); assert.deepEqual([j.p.fim.ganhou, j.p.fim.motivo], [false, 'cerco']); assert.ok(j.tem('fim'));
  const d = paraSempre(coladas(partidaEm('bipe', { gente: DOIS }), quantas)); d.anda(GERAL.doisJogadores * por - .5, firme(d, 16)); assert.equal(d.p.fim, null); d.anda(1, firme(d, 16)); assert.ok(d.p.fim);
  const r = paraSempre(coladas(partidaEm('bipe'), quantas)); acerta(r.p, r.p.viaturas.at(-1).id, { roda: true }); r.anda(por + 1, firme(r, 16)); assert.equal(r.p.fim, null);
});

test('faltando uma não cerca, mas quem dirige vê a borda pulsar; abrir distância zera o cerco', () => {
  const { quantas } = POLICIA.cerco, j = paraSempre(coladas(partidaEm('bipe'), quantas - 1)); j.anda(8, firme(j, 16)); assert.equal(j.p.fim, null); assert.equal(j.v(0).rua.quatro, true);
  const c = paraSempre(coladas(partidaEm('bipe'), quantas)); c.anda(3, firme(c, 16)); atrasaViaturas(c.p); c.anda(4, firme(c, 26)); assert.equal(c.v(0).rua.cerco, 0);
});

test('com a van quase parada, uma só já cerca, e parado o cerco não se desfaz: só se escapa andando', () => {
  const { por, devagar } = POLICIA.cerco, j = paraSempre(coladas(partidaEm('bipe'), 1)); j.anda(.1, firme(j, 3)); assert.equal(j.v(0).rua.quatro, true, 'e a borda pulsa');
  j.anda(por / 2, firme(j, 3)); const { cerco } = j.p.policia; assert.ok(cerco > .4, String(cerco)); j.p.viaturas = []; j.anda(1, firme(j, 3)); assert.equal(j.p.policia.cerco, cerco, 'sumiu, mas a van continua ali');
  j.anda(1.5, firme(j, devagar + 2)); assert.equal(j.p.policia.cerco, 0); const v = jogo(); v.p.viaturas = []; v.anda(.1, firme(v, 3)); assert.equal(v.v(0).rua.quatro, false, 'sem ninguém por perto, não');
});

test('a missão pode pedir que elas venham mais depressa', () => {
  const { chega } = MISSAO.fuga.dificil.policia, entre = op => { const j = partidaEm('bipe', op); let antes = Infinity; j.anda(20, p => { p.van.v = 25; const veio = p.policia.proxima > antes; antes = p.policia.proxima; return !veio; }); return j.p.policia.proxima; };
  perto(entre({ dificil: true, solo: true }), POLICIA.bipe.cada / DIFICIL.dureza / chega, .1); perto(entre({ dificil: true }), POLICIA.bipe.cada / DIFICIL.dureza, .1, 'online');
});

test('em onda, várias de uma vez, uma atrás da outra; e a missão diz quando vem a primeira', () => {
  const { onda, primeira, comeca } = MISSAO.nacola.policia, j = jogo({ missao: 'nacola', solo: true }); const { id } = j.p.policia; let em = null; assert.equal(j.p.viaturas.length, comeca.length);
  j.anda(primeira + 1, p => { p.van.v = 26; p.policia.cerco = 0; if (em === null && p.policia.id >= id + onda) em = p.etapaT; }); perto(em, primeira, .1); const novas = j.p.viaturas.filter(c => c.id > id); assert.equal(novas.length, onda);
  const d = novas.map(c => c.d).sort((a, b) => a - b); perto(d[1] - d[0], POLICIA.fila, 3);
});

test('em Na cola, caiu a última e a próxima onda sai logo; com alguma ainda atrás, vem no seu tempo', () => {
  const { emenda, cada, de, onda } = MISSAO.nacola.policia, quando = sobra => {
    const j = jogo({ missao: 'nacola', solo: true }); j.p.viaturas = []; j.p.policia.proxima = cada; if (sobra) chamaViatura(j.p, 80);
    const { id } = j.p.policia, t0 = j.p.tique; let em = null, longe = null;
    j.anda(cada + 1, p => { p.van.v = 26; p.ferida.perdido = 0; p.policia.cerco = 0; if (sobra) p.viaturas.filter(c => c.id === id).forEach(c => { c.d = 80; }); if (em === null && p.policia.id >= id + onda) { em = (p.tique - t0) * PASSO; longe = p.viaturas.at(-onda).d; } });
    return [em, longe];
  };
  const [so, longe] = quando(false), [comUma] = quando(true); perto(so, emenda, .1); perto(longe, de, 1); perto(comUma, cada, .1);
});

test('abrir 130 m despista; com o rastreador são 200, e ela volta em 12 s', () => {
  const j = partidaEm('corrida'); j.p.rastreador.estado = 'foi'; coladas(j, 1, 131); j.anda(.1); assert.equal(j.p.viaturas.length, 0); assert.ok(j.tem('sumiram'));
  const r = coladas(partidaEm('bipe'), 1, 150); r.anda(.1, firme(r, 26)); assert.equal(r.p.viaturas.length, 1);
  r.p.viaturas[0].d = 201; r.anda(.1, firme(r, 26)); assert.equal(r.p.viaturas.length, 0);
  r.anda(11.5, firme(r, 26)); assert.equal(r.p.viaturas.length, 0); r.anda(1, firme(r, 26)); assert.equal(r.p.viaturas.length, 1);
});

const entra = j => { j.p.van.v = 15; j.p.van.x = 0; j.p.rua.coisas.push({ id: 77, tipo: 'boca', z: j.p.van.z, x: 3.6, largo: 5, comp: BECO.janela }); j.mao(0, { dir: 1 }).anda(.3); assert.ok(j.p.rua.beco); return j.mao(0, { dir: 0 }); };

test('beco: com o farol aceso sobra uma, que só bate por trás; apagado por 4 s, nenhuma', () => {
  const j = coladas(partidaEm('bipe'), 3); j.p.luz.bateria = 'farol'; entra(j); assert.equal(j.p.viaturas.length, 1);
  j.anda(8, p => { p.van.v = 14; p.van.x = 0; }); assert.equal(j.p.viaturas.length, 1); assert.ok(j.eventos.filter(e => e.e === 'prepara').every(e => e.lado === 0));
  j.p.luz.bateria = 'maca'; j.anda(4.2, p => { p.van.v = 14; p.van.x = 0; }); assert.equal(j.p.viaturas.length, 0); assert.ok(j.tem('sumiram'));
});

test('com o rastreador na van elas voltam 11 s depois do beco, e mais uma a cada 4 s; na corrida, 15 s', () => {
  for (const [etapa, primeira] of [['bipe', BECO.volta], ['corrida', BECO.voltaCorrida]]) {
    const j = coladas(partidaEm(etapa), 3); if (etapa === 'corrida') j.p.rastreador.estado = 'foi';
    entra(j); j.anda(14, p => { p.van.v = 14; p.van.x = 0; return !!p.rua.beco; }); assert.equal(j.p.viaturas.length, 0);
    const t = []; let n = j.p.policia.id, s = 0; paraSempre(j).anda(26, p => { p.van.v = 26; p.van.x = 0; s += PASSO; if (p.policia.id > n) t.push(s); n = p.policia.id; });
    assert.deepEqual(t.map(Math.round), [primeira, primeira + 4, primeira + 8], etapa);
  }
});

test('dinheiro na rua: as duas mais perto, até 30 m, perdem 35 m', () => {
  const j = coladas(partidaEm('corrida'), 3); atrasaViaturas(j.p);
  assert.deepEqual(j.p.viaturas.map(c => c.d).sort((a, b) => a - b), [12, 9 + DINHEIRO.perdem, 10.5 + DINHEIRO.perdem]);
  const l = coladas(partidaEm('corrida'), 1, 31); atrasaViaturas(l.p); assert.equal(l.p.viaturas[0].d, 31);
});

test('quando a caixinha gruda, todas vão embora em 4 s, e no respiro ninguém chega', () => {
  const j = coladas(partidaEm('bipe'), 4); vaoEmbora(j.p); j.p.rastreador.estado = 'foi'; j.p.etapa = 'respiro';
  assert.ok(j.v(0).rua.viaturas.every(c => c.embora)); j.anda(POLICIA.emboraEm + .1, firme(j, 15)); assert.equal(j.p.viaturas.length, 0);
  j.anda(20, firme(j, 15)); assert.equal(j.p.viaturas.length, 0); assert.equal(pancadas(j).length, 0);
});

test('na corrida, do meio em diante, algumas vêm de camburão; no rastreador, não', () => {
  const tipos = etapa => { const t = new Set(); for (let s = 1; s < 5; s++) { const j = partidaEm(etapa, { semente: s }); if (etapa === 'corrida') j.p.rastreador.estado = 'foi'; paraSempre(j).anda(100, p => { p.van.v = 22; p.policia.cerco = 0; p.ferida.perdido = 0; p.viaturas.forEach(c => t.add(c.tipo)); p.viaturas = p.viaturas.filter(c => c.d > 30); }); } return [...t].sort(); };
  assert.deepEqual(tipos('corrida'), ['camburao', 'viatura']); assert.deepEqual(tipos('bipe'), ['viatura']);
});

test('no treino há sempre uma viatura atrás, que nunca cerca', () => {
  const j = jogo({ gente: DOIS, modo: 'treino' }); j.anda(40, p => { p.ferida.perdido = 0; }); assert.ok(j.p.viaturas.length >= 1); assert.ok(j.tem('ataque')); assert.equal(j.p.fim, null);
});

test('nunca há mais que o máximo', () => { const j = partidaEm('bipe'); for (let i = 0; i < 12; i++) chamaViatura(j.p, 60 + i); assert.equal(j.p.viaturas.length, POLICIA.maximo); });

test('a missão muda o ritmo, o máximo e a patrulha; o Difícil avisa menos', () => {
  const sem = jogo({ regra: { policia: { patrulha: false } } }); if (sem.p.regra) assert.equal(sem.p.viaturas.length, 0);
  const j = partidaEm('bipe'); j.p.regra = { policia: { maximo: 2, cada: 5 } }; paraSempre(j).anda(30, firme(j, 22)); assert.equal(j.p.viaturas.length, 2);
  const aviso = dureza => { const k = coladas(partidaEm('bipe'), 1, 10); k.p.dureza = dureza; k.p.van.x = RUA.faixas[1]; let a, b; k.anda(20, p => { p.van.v = 17; for (const e of p.eventos) { if (e.e === 'prepara') a ??= p.tique; if (a && forte(e)) b ??= p.tique; } return !b; }); return (b - a) * PASSO; };
  assert.ok(aviso(1.35) < aviso(1) - .1);
});

test('a missão pode abrir já com viaturas no encalço, e em qualquer etapa', () => {
  const nacola = jogo({ missao: 'nacola', solo: true }), d = nacola.p.viaturas.map(c => c.d).sort((a, b) => a - b); assert.deepEqual(d, MISSAO.nacola.policia.comeca); assert.ok(nacola.p.viaturas.every(c => !c.patrulha));
  let t = 0; nacola.p.van.x = RUA.faixas[1]; nacola.anda(20, p => { p.van.v = 17; p.ferida.perdido = 0; if (!t && p.eventos.some(e => e.e === 'prepara')) t = p.tique * PASSO; }); assert.ok(t > 1 && t < 9, `o primeiro ataque veio aos ${t.toFixed(1)} s`);
  const coracao = jogo({ missao: 'coracao', solo: true }); assert.equal(coracao.p.etapa, 'parada'); coracao.anda(15, firme(coracao, 17)); assert.ok(coracao.tem('ataque'), 'a polícia bate enquanto o coração está parado');
});

test('quem empaca numa etapa vê elas virem cada vez mais depressa', () => {
  const em = de => { const j = paraSempre(partidaEm('bipe')); j.p.etapaT = de; let n = 0; j.anda(60, p => { p.van.v = 22; p.policia.cerco = 0; p.ferida.perdido = 0; n = p.policia.id; p.viaturas = []; }); return n; };
  const { desde, dobra } = POLICIA.aperta, logo = em(1), tarde = em(desde + 2 * dobra); assert.ok(tarde >= 2 * logo, `${logo} no começo, ${tarde} depois`);
});

test('com trânsito de verdade, viatura não salta nem atravessa a van, um carro ou outra viatura', () => {
  let ruins = 0;
  for (let s = 0; s < 6; s++) {
    const j = jogo({ semente: 900 + s, vazia: false }), antes = new Map(); let beco = false; comecaEtapa(j.p, s % 2 ? 'corrida' : 'bipe'); if (s % 2) j.p.rastreador.estado = 'foi'; j.p.van.x = RUA.faixas[1];
    j.anda(45, p => {
      p.ferida.perdido = 0; p.policia.cerco = 0; const vem = p.viaturas.find(c => c.prepara > .4 && c.lado), e = RUA.faixas[1] - p.van.x; j.maos[0] = vem ? { dir: vem.lado } : { dir: Math.abs(e) > .5 ? Math.sign(e) : 0, acel: p.van.v < 17 ? 1 : 0 };
      const mudou = beco !== !!p.rua.beco; beco = !!p.rua.beco;
      for (const c of p.viaturas) {
        const a = antes.get(c.id), t = POLICIA.tipos[c.tipo]; if (a && !mudou && (Math.abs(c.d - a.d) > .8 || Math.abs(c.x - a.x) > .35)) ruins++;
        antes.set(c.id, { d: c.d, x: c.x }); if (c.o === 'roda') continue;
        if (Math.abs(c.d) < t.meioC + VAN.comprimento / 2 - .3 && Math.abs(c.x - p.van.x) < t.meiaL + VAN.largura / 2 - .3) ruins++;
        if (!beco) for (const k of p.rua.carros) { const m = RUA.veiculos[k.tipo]; if (k.tipo !== 'moto' && Math.abs(k.x - c.x) < m.meiaL + t.meiaL - .3 && Math.abs(k.z - p.van.z + c.d) < m.meioC + t.meioC - .5) ruins++; }
      }
    });
  }
  assert.ok(ruins <= 3, `${ruins} vezes`);
});
