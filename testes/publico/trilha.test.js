// A trilha dos menus e o som dos botões, com um contexto de áudio de mentira que anota o que lhe pedem.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRAVADOS, MESAS, MUSICA, SIRENE } from '../../publico/gravacoes.js';
import { NOMES } from '../../publico/som.js';

const guardado = new Map(), ouvintes = {}; let escondida = false;
globalThis.localStorage = { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)) };
globalThis.document = { get hidden() { return escondida; }, addEventListener: (q, f) => { (ouvintes[q] ??= []).push(f); } };
const { criaTrilha, deOnde, montaTrilha, poeToques, somDoBotao } = await import('../../publico/trilha.js');

const param = v => ({ value: v, alvo: v, setValueAtTime(x) { this.alvo = x; }, setTargetAtTime(x, t, k) { assert.ok(Number.isFinite(x) && Number.isFinite(t) && k > 0, 'número de verdade'); this.alvo = x; } });
function contexto() {
  const nos = [], cria = tipo => () => { const n = { tipo, gain: param(1), pan: param(0), frequency: param(350), Q: param(1), playbackRate: param(1), liga: [], connect(b) { this.liga.push(b); return b; }, start(...a) { this.comecou = a; }, stop(t) { this.parou = t; } }; nos.push(n); return n; };
  const buffer = (canais, n, T) => ({ length: n, sampleRate: T, duration: n / T, getChannelData: () => new Float32Array(n).fill(.2) });
  return { nos, state: 'running', currentTime: 1, sampleRate: 1000, createBuffer: buffer, createGain: cria('ganho'), createBiquadFilter: cria('filtro'), createBufferSource: cria('fita'), createStereoPanner: cria('lado') };
}
const gravada = (ctx, s) => ({ b: ctx.createBuffer(1, s * 1000, 1000), de: 0 }), fitas = ctx => ctx.nos.filter(n => n.tipo === 'fita'), espera = () => new Promise(ok => setTimeout(ok, 5));
const capaDe = botoes => { const q = {}; return { q, addEventListener: (nome, f) => { (q[nome] ??= []).push(f); }, querySelectorAll: () => botoes, manda(nome, alvo, mais = {}) { let parou = false; for (const f of q[nome] ?? []) f({ target: alvo, stopPropagation() { parou = true; }, ...mais }); return parou; } }; };
/** Um botão de mentira: combina com os seletores da lista. dentro: em que tela está. */
const botao = (seletores = [], dentro = '.entrada', o = {}) => { const b = { classes: new Set(), classList: { toggle(c, sim) { sim ? b.classes.add(c) : b.classes.delete(c); } }, attr: {}, setAttribute(k, v) { b.attr[k] = v; }, lastChild: { textContent: 'Música' }, matches: s => s.split(', ').some(x => seletores.includes(x)), closest: s => s === 'button' || s.split(', ').some(x => seletores.includes(x) || x === dentro) ? b : null, ...o }; return b; };
const somDe = ctx => ({ ctx, saida: ctx.createGain(), ligado: Promise.resolve(ctx), tocou: [], toca(n) { this.tocou.push(n); }, abre: async arq => gravada(ctx, arq === MUSICA.arq ? 61 : 8) });

test('a música: o arquivo existe, cabe no que se baixa, e o trecho que se repete fica dentro dele', () => {
  const arq = new URL(`../../publico/sons/${MUSICA.arq}.mp3`, import.meta.url), { size } = fs.statSync(arq), dura = size * 8 / 64000;
  assert.ok(size < 600e3, size); const [de, ate] = MUSICA.volta; assert.ok(de > 0 && ate < dura - .1, 'sobra um pouco de cada lado, que cada navegador corta diferente'); assert.ok(Math.abs((ate - de) / (3 + 1 / 3) - 18) < 1e-6, '18 voltas inteiras do tema: a emenda cai no mesmo ponto');
});

test('a viatura longe é baixa, abafada e quase no meio; rente, cheia, aberta e de um lado só', () => {
  const m = MESAS.menu, longe = deOnde([-1.6, 10], m), rente = deOnde([-2.4, 0], m), direita = deOnde([2.6, .3], m);
  assert.ok(longe.vol < .1 * rente.vol && longe.corte < .2 * rente.corte); assert.ok(Math.abs(longe.lado) < .2 && rente.lado < -.9 && direita.lado > .8);
  assert.ok(deOnde([-2, -1.6], m).corte < deOnde([-2, 1.6], m).corte, 'atrás de quem ouve, mais abafada'); assert.ok(deOnde([1, 9], MESAS.missoes).vol > longe.vol, 'na escolha da missão elas estão mais perto');
  for (let x = -6; x <= 6; x += .5) for (let z = -12; z <= 12; z += .5) { const o = deOnde([x, z], m); assert.ok(Math.abs(o.lado) <= 1 && o.vol >= m.sirene - 1e-9 && o.vol <= SIRENE.cheia + 1e-9 && o.corte > 300 && o.corte <= SIRENE.corte + 1e-9); }
});

test('quem passa no menu vai de um ouvido ao outro, e nunca por dentro da outra viatura nem da van', async () => {
  const { visaoDaRua, naVolta } = await import('../../publico/cenas/entrada.js'); let esquerda = 0, direita = 0; const lados = [];
  for (let t = 0; t < 48; t += .05) {
    const { rua } = visaoDaRua(t), [a, b] = rua.viaturas, o = deOnde([b.x - rua.x, b.z - rua.z], MESAS.menu); if (t < 24 && t > 16.5) lados.push(o.lado); if (t < 24) { esquerda = Math.min(esquerda, o.lado); direita = Math.max(direita, o.lado); }
    for (const [p, q, larg, comp] of [[a, b, 1.9, 4.4], [a, rua.van, 1.95, 4.9], [b, rua.van, 1.95, 4.9]]) assert.ok(Math.abs(p.x - q.x) > larg || Math.abs(p.z - q.z) > comp, `aos ${t.toFixed(2)} s`);
    for (const c of rua.carros) for (const p of rua.viaturas) assert.ok(Math.abs(p.x - c.x) > 1.85 || Math.abs(p.z - c.z) > (c.tipo === 'onibus' ? 8 : 4.4), `no trânsito aos ${t.toFixed(2)} s`);
  }
  assert.ok(esquerda < -.8 && direita > .8, `${esquerda} a ${direita}`); assert.ok(Math.min(...lados) < -.8 && lados.at(-1) > .2, 'passa pela esquerda e acaba na direita'); const [x0, z0] = naVolta(0), [x1, z1] = naVolta(24 - 1e-6); assert.ok(Math.hypot(x0 - x1, z0 - z1) < .01, 'a volta fecha');
});

test('cada tela tem a sua mesa, e na partida a trilha para de vez', () => {
  const ctx = contexto(), sai = ctx.createGain(), m = montaTrilha(ctx, { musica: gravada(ctx, 61), sirene: gravada(ctx, 8) }, sai), [mesa] = ctx.nos.filter(n => n.liga.includes(sai)), [fita, ...carros] = fitas(ctx);
  assert.deepEqual([fita.loop, fita.loopStart, fita.loopEnd], [true, ...MUSICA.volta]); assert.equal(carros.length, 2); const abafa = fita.liga[0], alto = abafa.liga[0];
  m.vai('menu', 1); assert.equal(mesa.gain.alvo, 1); const cheia = alto.gain.alvo; m.vai('sala', 2); assert.ok(alto.gain.alvo < .5 * cheia && abafa.frequency.alvo < 3000, 'na sala, baixa e abafada, para se conversar'); assert.ok(carros.every(c => c.liga[0].liga[0].gain.alvo === 0), 'e sem sirene');
  m.vai('teste', 3); assert.equal(alto.gain.alvo, 0, 'no teste de voz, silêncio'); m.viaturas([[1, 5], [2, 5]], 'teste', 3, .016); assert.ok(carros.every(c => c.liga[0].liga[0].gain.alvo === 0));
  m.vai('missoes', 4); m.viaturas([[-2, 5], [2, 5]], 'missoes', 4, .016); m.viaturas([[-2, 4], [2, 6]], 'missoes', 4.1, .1); assert.ok(carros[0].playbackRate.alvo > SIRENE.tons[0], 'chegando, sobe de tom'); assert.ok(carros[1].playbackRate.alvo < SIRENE.tons[1], 'indo embora, desce');
  m.vai(null, 5); assert.equal(mesa.gain.alvo, 0); m.para(6); assert.ok(fitas(ctx).every(f => f.parou === 6));
});

test('o botão desliga, o navegador lembra, e outra aba na frente cala', async () => {
  guardado.clear(); const ctx = contexto(), som = somDe(ctx), b = botao(['.musica']), capa = capaDe([b]), t = criaTrilha(som, capa); assert.equal(t.ligada, true);
  t.vai('menu'); await espera(); assert.equal(t.tocando, true); assert.equal(capa.manda('click', b), true, 'a tela não recebe este clique'); assert.equal(t.tocando, false); assert.equal(b.lastChild.textContent, 'Sem música'); assert.ok(b.classes.has('desligada')); assert.equal(b.attr['aria-pressed'], false); assert.equal(guardado.get('uc-musica'), 'nao');
  t.vai('missoes'); await espera(); assert.equal(t.tocando, false); assert.equal(criaTrilha(som, capaDe([])).ligada, false, 'recarregou: continua desligada');
  t.troca(); await espera(); assert.equal(t.tocando, true); assert.equal(fitas(ctx).filter(f => !f.parou).length, 3, 'uma música só, e duas sirenes'); escondida = true; for (const f of ouvintes.visibilitychange) f(); assert.equal(t.tocando, false); escondida = false; for (const f of ouvintes.visibilitychange) f(); await espera(); assert.equal(t.tocando, true);
  t.vai(null); assert.equal(t.tocando, false); assert.equal(t.onde, null); t.viaturas([[1, 1]]); t.vai('nao-existe'); assert.equal(t.onde, null); assert.equal(capa.manda('click', botao([])), false, 'os outros botões passam');
});

test('trocar de tela enquanto a música ainda vem não deixa duas tocando; sem som no navegador, nada quebra', async () => {
  guardado.clear(); const ctx = contexto(), som = somDe(ctx), t = criaTrilha(som, capaDe([])); t.vai('menu'); t.vai('missoes'); t.vai('sala'); t.vai('menu'); await espera(); assert.equal(fitas(ctx).filter(f => !f.parou).length, 3);
  const outro = contexto(), fugiu = criaTrilha(somDe(outro), capaDe([])); fugiu.vai('menu'); fugiu.vai(null); await espera(); assert.equal(fitas(outro).filter(f => !f.parou).length, 0, 'começou a partida antes de a música chegar');
  const mudo = criaTrilha({ toca() {}, abre: async () => null }, capaDe([])); mudo.vai('menu'); mudo.viaturas([[1, 1]]); await espera(); assert.equal(mudo.tocando, false); const semArquivo = somDe(contexto()); semArquivo.abre = async () => null; const s = criaTrilha(semArquivo, capaDe([])); s.vai('menu'); await espera(); assert.equal(s.tocando, false);
});

test('todo botão tem som, menos onde o silêncio importa', () => {
  assert.equal(somDoBotao(botao()), 'toque'); assert.equal(somDoBotao(botao(['.missao'])), 'cartao'); assert.equal(somDoBotao(botao(['[data-prof]'])), 'escolhe'); assert.equal(somDoBotao(botao(['.volta'])), 'volta'); assert.equal(somDoBotao(botao(['[data-a=microfone]'])), null);
  for (const n of ['passa', 'toque', 'escolhe', 'cartao', 'volta', 'chega', 'saiu', 'feito', 'parte']) assert.ok(NOMES.includes(n), n); for (const n of ['toque', 'escolhe', 'cartao', 'volta', 'chega', 'saiu', 'parte']) assert.ok(GRAVADOS[n]().length, n);
  const ctx = contexto(), som = somDe(ctx), capa = capaDe([]), a = botao(), fora = botao([], '.trio'); poeToques(som, capa); capa.manda('pointerover', a); capa.manda('pointerover', a); capa.manda('pointerover', fora); capa.manda('pointerover', botao([], '.missoes', { disabled: true })); assert.deepEqual(som.tocou, ['passa'], 'uma vez por botão, e só nos menus');
  capa.manda('click', a); capa.manda('click', botao(['[data-a=microfone]'])); capa.manda('click', botao([], '.sala', { disabled: true })); capa.manda('click', { closest: () => null }); capa.manda('toque', null, { detail: 'volta' }); assert.deepEqual(som.tocou, ['passa', 'toque', 'volta']);
});
