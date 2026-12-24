import test from 'node:test';
import assert from 'node:assert/strict';
import { FOGO, GENTE, LUGARES, LUZ, TELA_FOGO, TRANCO } from '../../regras/numeros.js';
import { acende } from '../../regras/fogo.js';
import { daTranco } from '../../regras/comum.js';
import { jogo, partidaEm } from '../apoio/partida.js';

const calma = p => { p.van.v = 16; p.van.x = 0; p.ferida.perdido = 0; p.viaturas = []; };
/** Uma pancada destas no próximo passo. */
const pancada = (j, tipo, forca = .55) => { j.anda(1 / 60, calma); daTranco(j.p, tipo, forca, 1); const { trancos } = j.p; const era = j.p.rua.coisas; j.p.rua.coisas = era; bate(j, trancos); return j; };
import { passoFogo } from '../../regras/fogo.js';
const bate = (j, trancos) => { j.p.trancos = trancos; passoFogo(j.p); j.eventos.push(...j.p.eventos.filter(e => e.e === 'fogo')); };

test('acende depois de umas cinco pancadas, e depois com um pouco mais; batidas leves não contam', () => {
  const j = jogo(); for (let i = 0; i < 40; i++) pancada(j, 'lateral', TRANCO.cai - .02); assert.equal(j.p.fogo, null, 'de leve, nunca'); let n = 0; while (!j.p.fogo) { pancada(j, 'lateral'); n++; } assert.equal(n, FOGO.primeiro); assert.ok(j.tem('fogo'));
  for (const lugar of [0, 1, 2]) { const { fogo } = j.v(lugar); assert.equal(fogo.x, FOGO.onde[fogo.onde]); assert.ok(fogo.tamanho > .2 && fogo.tamanho < .5); }
  j.p.fogo = null; n = 0; while (!j.p.fogo) { pancada(j, 'camburao'); n++; } assert.equal(n, Math.ceil(FOGO.outros / FOGO.dano.camburao));
});

test('deixado sozinho, cresce até o máximo e queima a bateria: apaga o farol e a luz da maca, até alguém apagar', () => {
  const j = jogo(); acende(j.p, 'armario'); let t = 0; j.anda(60, p => { calma(p); t += 1 / 60; return !p.apagao; }); assert.ok(t > FOGO.cresce * (1 - FOGO.comeca) - 1 && t < FOGO.cresce, `${t.toFixed(1)} s`); assert.ok(j.eventos.some(e => e.e === 'apagao' && e.ligado));
  j.anda(1, calma); for (const l of [0, 1, 2]) { const v = j.v(l); assert.equal(v.apagao, true); assert.deepEqual(v.luz, { maca: 0, farol: 0 }); assert.ok(v.fumaca > .1, `a fumaça chega em ${l}`); } j.acao(0, 'farol').anda(.5, calma); assert.deepEqual(j.v(0).luz, { maca: 0, farol: 0 }, 'a chave não resolve');
  j.p.fogo.chamas = [0, 0, 0, 0, .01]; Object.assign(j.quem(2), { naMao: 'extintor', x: FOGO.onde.armario }); j.acao(2, 'usa').mao(2, { esq: true, mira: TELA_FOGO.labaredas[4] }).anda(.1, calma); assert.equal(j.p.fogo, null); assert.equal(j.p.apagao, false); assert.ok(j.tem('apagou')); j.anda(LUZ.apagao + LUZ.troca + .1, calma); assert.equal(j.v(0).luz.farol, 1, 'e a luz volta');
});

test('uma rodada: pega o extintor na parede, corre até o fogo, varre as cinco labaredas e apaga em poucos segundos', () => {
  for (const onde of Object.keys(FOGO.onde)) {
    const j = jogo(), g = j.quem(2), vai = x => { j.mao(2, { anda: Math.sign(x - g.x) }).anda(4, p => { calma(p); return Math.abs(x - g.x) > .2; }).mao(2, { anda: 0 }).anda(.15, calma); }; acende(j.p, onde);
    assert.ok(!j.v(2).lugares.some(l => l.nome === 'fogo'), 'sem extintor não há o que fazer'); assert.equal(j.v(2).lugares.find(l => l.nome === 'extintor').chama, true); vai(LUGARES.extintor); assert.equal(j.v(2).eu.frente.nome, 'extintor'); j.acao(2, 'usa').anda(.05, calma); assert.equal(j.v(2).eu.naMao, 'extintor');
    assert.ok(!j.v(1).lugares.some(l => l.nome === 'extintor'), 'só há um'); vai(FOGO.onde[onde]); assert.equal(j.v(2).eu.frente.nome, 'fogo', onde); j.acao(2, 'usa').anda(.05, calma); assert.deepEqual([j.v(2).eu.func, j.v(2).eu.pose], ['fogo', 'apagar']); assert.equal(j.v(2).chamas.length, FOGO.labaredas);
    let t = 0; j.p.fogo.chamas.fill(.7); j.anda(20, p => { calma(p); t += 1 / 60; const [x, y] = TELA_FOGO.labaredas[Math.floor(t / .6) % 5]; j.mao(2, { esq: true, mira: [x, y] }); return !!p.fogo; }); assert.ok(t > 2 && t < 9, `${onde}: ${t.toFixed(1)} s`); assert.deepEqual([j.quem(2).func, j.quem(2).naMao], [null, null], 'e o extintor volta para a parede');
  }
});

test('uma labareda alta reacende a do lado; quando todas estão baixas, a que apagou fica apagada', () => {
  const j = jogo(); acende(j.p, 'armario'); j.p.fogo.chamas = [0, .9, 0, 0, .3]; j.anda(1, calma); assert.ok(j.p.fogo.chamas[0] > 0 && j.p.fogo.chamas[2] > 0); assert.equal(j.p.fogo.chamas[3], 0);
});

test('parado num lugar só não apaga: as outras labaredas voltam a crescer', () => {
  const j = jogo(); acende(j.p, 'armario'); Object.assign(j.quem(2), { naMao: 'extintor', x: FOGO.onde.armario }); j.acao(2, 'usa').mao(2, { esq: true, mira: TELA_FOGO.labaredas[0] }).anda(5, calma); const c = j.p.fogo.chamas; assert.equal(c[0], 0); assert.ok(c[4] > FOGO.comeca + .3); assert.equal(j.v(2).jato.liga, true);
});

test('com o extintor na mão, entrar noutra função põe ele de volta na parede', () => {
  const j = jogo(); acende(j.p, 'armario'); j.acao(1, 'sai'); Object.assign(j.quem(2), { naMao: 'extintor', x: LUGARES.ferida }); j.acao(2, 'usa'); assert.equal(j.quem(2).func, 'cirurgia'); assert.equal(j.quem(2).naMao, null); assert.ok(j.v(1).lugares.some(l => l.nome === 'extintor'));
});

test('quem leva a caixinha e pega o extintor deixa ela no chão, apitando; de ponta a ponta da van, o E nunca some com ela', () => {
  const leva = (x, op) => { const j = partidaEm('bipe', op), g = j.quem(2); j.acao(1, 'sai'); Object.assign(j.p.rastreador, { estado: 'solto', chao: null }); Object.assign(g, { naMao: 'caixinha', x }); return { j, g }; };
  const { j, g } = leva(LUGARES.extintor); acende(j.p, 'armario'); j.acao(2, 'usa'); assert.deepEqual([g.naMao, j.p.rastreador.chao], ['extintor', LUGARES.extintor]); assert.equal(j.v(1).chao.x, LUGARES.extintor);
  for (const onde of [null, ...Object.keys(FOGO.onde)]) for (let x = GENTE.limites[0]; x <= GENTE.limites[1]; x += .05) { const k = leva(x); if (onde) acende(k.j.p, onde); k.j.acao(2, 'usa'); assert.ok(k.g.naMao === 'caixinha' || k.j.p.rastreador.chao !== null, `sumiu em ${x.toFixed(2)}, fogo: ${onde}`); }
});

test('a janelinha fechada segura a fumaça para quem dirige; e ela some depois que o fogo apaga', () => {
  const j = jogo(); acende(j.p, 'traseira'); j.p.fogo.chamas.fill(.9); j.anda(FOGO.espalha, calma); const aberta = j.v(0).fumaca; assert.ok(aberta > .4 && j.v(2).fumaca > aberta); j.acao(0, 'janela').anda(.05, calma); assert.ok(j.v(0).fumaca < aberta * .3);
  j.p.fogo = null; j.anda(FOGO.espalha + .1, calma); assert.equal(j.v(2).fumaca, 0);
});

test('no treino a van não pega fogo; e com dois ele cresce mais devagar', () => {
  const t = jogo({ modo: 'treino', gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }] }); for (let i = 0; i < 30; i++) pancada(t, 'batida', .85); assert.equal(t.p.fogo, null);
  const d = jogo({ gente: [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }] }); acende(d.p, 'armario'); d.anda(FOGO.cresce, calma); assert.equal(d.p.apagao, false);
});
