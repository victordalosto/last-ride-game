// Os três acasos no navegador: as gravações, de onde cada som vem, quem joga sozinho de uma missão para a outra, e o que o companheiro faz com uma abelha na mão.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DA_ABELHA, DA_RUA, DO_RADIO, criaSonsDosAcasos, daCabine, deFora, forcaDaRua } from '../../publico/eventos.js';
import { criaSolo } from '../../publico/solo.js';
import { criaCompanheiro } from '../../publico/companheiro/companheiro.js';
import { anima } from '../../publico/palco/passantes.js';
import { PASSOS } from '../../publico/companheiro/mente.js';
import { EVENTOS, LUGARES, PASSO } from '../../regras/numeros.js';
import { visao, eventosDe } from '../../regras/visao.js';
import { partidaEm } from '../apoio/partida.js';
import { pousa, passaNaRua, ligaRadio } from '../apoio/acaso.js';
import { VISOES } from '../apoio/visoes.js';

const { rua: RUA, radio: RADIO, abelha: ABELHA } = EVENTOS, SOLTO = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] };

// ---------- as gravações ----------

/** Quantos segundos tem um MP3, contando os quadros. */
function dura(arq) {
  const b = fs.readFileSync(new URL(`../../publico/sons/${arq}.mp3`, import.meta.url)); let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0, seg = 0;
  while (i + 4 < b.length) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) { i++; continue; }
    const um = (b[i + 1] >> 3 & 3) === 3, k = b[i + 2] >> 4, hz = [44100, 48000, 32000][b[i + 2] >> 2 & 3] / (um ? 1 : 2), kb = (um ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[k], n = um ? 1152 : 576;
    if (!kb || !hz) { i++; continue; }
    assert.equal(b[i + 3] >> 6, 3, `${arq} é mono`); i += Math.floor(n / 8 * kb * 1000 / hz) + (b[i + 2] >> 1 & 1); seg += n / hz;
  }
  return seg;
}

test('a duração de cada gravação é a que está nos números, e cada som da rua sai do veículo dele', () => {
  assert.equal(DA_RUA.length, RUA.sons.length); assert.equal(DO_RADIO.length, RADIO.dura.length);
  DA_RUA.forEach((a, i) => { const seg = dura(a), { tipo, dura: diz } = RUA.sons[i]; assert.ok(seg >= diz && seg - diz < .4, `${a}: ${seg.toFixed(2)} s, e lá diz ${diz}`); assert.equal(tipo, { 'carro-do-ovo': 'ovo', 'carro-do-amor': 'amor', 'moto-sem-escapamento': 'pivete' }[a.slice(4)] ?? 'funk'); });
  DO_RADIO.forEach((a, i) => { const seg = dura(a); assert.ok(seg >= RADIO.dura[i] && seg - RADIO.dura[i] < .4, `${a}: ${seg.toFixed(2)} s, e lá diz ${RADIO.dura[i]}`); });
  assert.ok(dura(DA_ABELHA.zumbido) >= ABELHA.chega + ABELHA.vai * .7, 'o zumbido cobre a chegada e a partida');
});

// ---------- de onde vem ----------

const como = (nome, frente, direita = 2.6, m = {}) => { const v = structuredClone(VISOES[nome]); v.daRua = { qual: 0, inicio: v.tique - Math.round(20 / PASSO), frente, direita }; Object.assign(v.van, m); return deFora(v); };

test('o som da rua vem do lado certo para cada um, e ensurdece esteja onde estiver: preso atrás de uma viatura, não fica baixo', () => {
  assert.ok(como('volante', 0).lado > .15 && como('volante', 60).lado < como('porta', -60).lado, 'quem dirige ouve à direita'); assert.ok(como('arma', -8).lado < 0, 'quem olha para trás ouve do outro lado'); assert.ok(como('porta', 20).lado < -.3 && como('porta', -20).lado > .3, 'da porta de correr, a frente da van fica à esquerda');
  for (const nome of ['volante', 'arma', 'porta', 'cirurgia']) { const perto = como(nome, 0), longe = como(nome, -60); assert.ok(perto.vol > .95 && longe.vol > .95, `${nome}: ensurdece`); assert.ok(perto.corte > longe.corte && Math.abs(perto.lado) < .35, `${nome}: do lado, enche os dois ouvidos`); }
});

test('ele chega em dois segundos, fica no máximo enquanto toca, e some no fim', () => {
  RUA.sons.forEach(({ tipo, dura }, qual) => {
    const forca = seg => forcaDaRua({ tique: Math.round(seg / PASSO), daRua: { qual, inicio: 0 } }), ouve = Math.min(dura, RUA.toca), cheio = Array.from({ length: Math.round(ouve * 10) }, (_, i) => forca(RUA.antes + i / 10)).filter(x => x >= .95).length / 10;
    assert.equal(forca(RUA.antes - .1), 0); assert.ok(forca(RUA.antes + .1) > .2); assert.equal(forca(RUA.antes + ouve / 2), 1, tipo); assert.ok(cheio > ouve * .55, `${tipo}: ${cheio} de ${ouve} s no máximo`); assert.ok(forca(RUA.antes + ouve - .1) < .1 && forca(RUA.antes + ouve + 5) === 0);
  });
});

test('com a van fechada ele perde os agudos; abriu uma porta, entra inteiro. A sirene roubada não o cobre', () => {
  const fechada = como('cirurgia', 0, 2.6, { porta: false, fundos: false }), aberta = como('cirurgia', 0, 2.6, { porta: true, fundos: false }); assert.ok(aberta.corte > fechada.corte * 2 && aberta.vol >= fechada.vol && fechada.vol > .95);
  const v = structuredClone(VISOES.cirurgia); v.daRua = { qual: 0, inicio: v.tique - Math.round(20 / PASSO), frente: 0, direita: 2.6 }; v.barulho.roubada = .5; assert.ok(deFora(v).vol > .95);
});

test('o rádio sai da cabine: forte para quem dirige, e abafado pela divisória lá atrás, a não ser que a janelinha esteja aberta', () => {
  const v = structuredClone(VISOES.cirurgia); v.barulho.roubada = 0; v.van.janela = false; const fechada = daCabine(v); v.van.janela = true; const aberta = daCabine(v); v.eu.x = LUGARES.volante; const la = daCabine(v);
  assert.ok(la.vol > aberta.vol && aberta.vol >= fechada.vol && la.corte >= aberta.corte && aberta.corte > fechada.corte);
});

// ---------- tocar ----------

/** Um AudioContext de mentira, que só anota. */
function mesa() {
  const no = m => ({ connect() {}, disconnect() {}, ...m }), param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }), fontes = [], pedidos = [];
  const ctx = { currentTime: 0, sampleRate: 48000, createBiquadFilter: () => no({ frequency: param(), Q: param() }), createGain: () => no({ gain: param() }), createStereoPanner: () => no({ pan: param() }), createDynamicsCompressor: () => no({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createBufferSource: () => { const f = no({ playbackRate: param(), start(em, de = 0, seg) { Object.assign(f, { em, de, seg }); }, stop() { f.parou = true; } }); fontes.push(f); return f; } };
  const gravadas = { demora: 0, abre: arq => { pedidos.push(arq); return { then: f => { if (gravadas.demora) gravadas.guarda = () => f({ b: { nome: arq, duration: 40 }, de: .02 }); else f({ b: { nome: arq, duration: 40 }, de: .02 }); } }; } };
  const cedeu = [], som = criaSonsDosAcasos({ ctx, saida: no({}), gravadas, chiado: { nome: 'chiado' }, cede: x => cedeu.push(x) }), v = structuredClone(VISOES.cirurgia); v.tique = 1000;
  return { ctx, som, v, fontes, pedidos, gravadas, cedeu, passa(seg, ev = []) { for (let i = 0; i < Math.max(1, Math.round(seg * 60)); i++) { ctx.currentTime += 1 / 60; v.tique++; som.quadro(v, i ? [] : ev); } }, tocando: () => fontes.filter(f => !f.parou && f.em !== undefined).map(f => f.buffer.nome) };
}

test('nada é buscado antes da hora, e cada gravação começa do ponto em que os outros já estão', () => {
  const t = mesa(); t.passa(1); assert.deepEqual(t.pedidos, []);
  t.v.daRua = { qual: 0, inicio: t.v.tique, frente: -100, direita: 2.6 }; t.passa(.1); assert.deepEqual(t.pedidos, [DA_RUA[0]]); const [f] = t.fontes; assert.ok(Math.abs(f.em - t.ctx.currentTime - RUA.antes) < .2 && f.de < .1, 'só daqui a pouco, e do começo');
  t.passa(5); assert.equal(t.fontes.length, 1, 'uma vez só'); t.v.daRua = null; t.passa(.1); assert.ok(f.parou);
  const u = mesa(); u.v.daRua = { qual: 3, inicio: u.v.tique - 13 / PASSO, frente: 0, direita: 2.6 }; u.passa(.1); assert.ok(Math.abs(u.fontes[0].de - (13 - RUA.antes)) < .1, 'quem chega no meio, ou recarrega a página, pega o som andando');
  const w = mesa(); w.gravadas.demora = 1; w.v.daRua = { qual: 1, inicio: w.v.tique - RUA.antes / PASSO, frente: 0, direita: 2.6 }; w.passa(2); w.gravadas.guarda(); assert.ok(Math.abs(w.fontes[0].de - 2) < .15, 'o arquivo demorou 2 s: entra 2 s adiante');
});

test('enquanto ele toca, os outros sons do jogo cedem; antes, e quando acaba, voltam', () => {
  const t = mesa(), agora = () => t.cedeu.at(-1); t.passa(.1); assert.equal(agora(), 1); t.v.daRua = { qual: 2, inicio: t.v.tique, frente: -100, direita: 2.6 }; t.passa(.1); assert.equal(agora(), 1, 'ainda não começou'); t.passa(RUA.antes + 3); assert.ok(agora() < .25, `ensurdecendo: ${agora()}`);
  t.v.daRua = null; t.passa(.1); assert.equal(agora(), 1); t.v.radio = { qual: 1, inicio: t.v.tique }; t.v.eu.x = LUGARES.volante; t.passa(RADIO.antes - .1); assert.equal(agora(), 1, 'ainda procura a estação'); t.passa(.3); assert.ok(agora() <= .5, 'na cabine, com o rádio no máximo'); t.som.cala(); assert.equal(agora(), 1);
});

test('a partida parou: os sons param. Voltou: seguem de onde estavam', () => {
  const t = mesa(); t.v.radio = { qual: 2, inicio: t.v.tique }; t.passa(3); assert.ok(t.tocando().includes(DO_RADIO[2])); for (let i = 0; i < 40; i++) { t.ctx.currentTime += 1 / 60; t.som.quadro(t.v, []); } assert.deepEqual(t.tocando(), []);
  t.passa(.2); assert.deepEqual(t.tocando(), [DO_RADIO[2]]); assert.ok(Math.abs(t.fontes.at(-1).de - (3 - RADIO.antes)) < .25); t.som.cala(); assert.deepEqual(t.tocando(), []);
});

test('um saiu e outro entrou na mesma hora: a rua que se vê é a do novo, o som ainda é o do outro, e nada quebra', () => {
  for (const { tipo } of RUA.sons) for (const daRua of [null, ...RUA.sons.map((_, qual) => ({ qual, inicio: 1000 }))]) assert.ok(Object.values(anima({ tique: 1500, daRua }, tipo)).flat().every(Number.isFinite), `${tipo}, com o som ${daRua?.qual}`);
});
test('o rádio acha a estação antes de falar', () => { const t = mesa(); t.v.radio = { qual: 0, inicio: t.v.tique }; t.passa(.05); assert.deepEqual(t.fontes.map(f => f.buffer.nome).sort(), ['chiado', DO_RADIO[0]]); const fala = t.fontes.find(f => f.buffer.nome !== 'chiado'); assert.ok(Math.abs(fala.em - t.ctx.currentTime - RADIO.antes) < .1); });

test('a abelha: o zumbido chega, cala quando ela pousa, volta quando ela se irrita, e a picada toca', () => {
  const t = mesa(), vol = () => t.fontes.at(-1); t.v.abelha = { fase: 'chega', inicio: t.v.tique, agita: 0 }; t.passa(1); assert.deepEqual(t.tocando(), [DA_ABELHA.zumbido]); const chega = vol();
  t.v.abelha = { fase: 'pousada', inicio: t.v.tique, agita: 0 }; t.passa(1); assert.ok(chega.parou); assert.equal(vol().loop, true); assert.equal(vol().playbackRate.value, 1); t.v.abelha = { ...t.v.abelha, agita: .8 }; t.passa(.1); assert.ok(vol().playbackRate.value > 1.2, 'mais fino quando ela está brava');
  t.v.abelha = { fase: 'picou', inicio: t.v.tique, agita: 1 }; t.passa(.1, [{ e: 'picou', lugar: 1, x: t.v.eu.x }]); assert.deepEqual(t.tocando(), [DA_ABELHA.ferroada]);
});

// ---------- sozinho ----------

/** Um navegador com guarda, para quem joga sozinho sem semente. */
function comGuarda(f, tem = {}) { const g = { ...tem }; globalThis.localStorage = { getItem: k => g[k] ?? null, setItem: (k, x) => { g[k] = String(x); } }; try { return f(g); } finally { delete globalThis.localStorage; } }

test('sozinho, a fila segue de uma missão para a outra, e o que se guarda é só isso', () => comGuarda(g => {
  const tocou = [];
  for (let vez = 0; vez < 5; vez++) { const solo = criaSolo({ missao: vez % 2 ? 'fuga' : 'primeira', lugar: 1 }), { rua } = solo.partida.acaso; rua.falta = .01; solo.quadro(0, SOLTO); solo.quadro(100, SOLTO); tocou.push(rua.passa.qual); solo.sai(); }
  assert.equal(new Set(tocou).size, RUA.sons.length, `cinco missões, cinco sons: ${tocou}`); assert.deepEqual(Object.keys(g), ['uc-acaso']); assert.deepEqual(Object.keys(JSON.parse(g['uc-acaso'])).sort(), ['abelha', 'radio', 'rua']);
}));

test('com semente, nada é lembrado nem guardado: a mesma fuga se repete', () => comGuarda(g => {
  const roda = () => { const s = criaSolo({ missao: 'fuga', lugar: 0, semente: 21 }); for (let i = 0; i < 700; i++) s.quadro(i * 100 / 6, SOLTO); s.sai(); return JSON.stringify(s.partida.acaso); }; assert.equal(roda(), roda()); assert.deepEqual(g, {});
}));

test('trocar de personagem com ela na mão conta como se mexer', () => {
  const s = criaSolo({ missao: 'bipe', lugar: 2, semente: 5 }); pousa(s.partida, 2); s.quadro(0, SOLTO); s.quadro(100, SOLTO); s.troca(1); const ev = [s.quadro(200, SOLTO), s.quadro(300, SOLTO)].flatMap(q => q.ev);
  assert.ok(ev.some(e => e.e === 'picou' && e.lugar === 2), 'pica a mão que ficou'); assert.ok(s.partida.gente[2].picada > 0 && !s.partida.gente[1].picada);
});

// ---------- o companheiro ----------

/** Um companheiro neste lugar, com a abelha já pousada, jogando de verdade. Devolve 'vai' ou 'picou'. */
function companheiroComEla(etapa, lugar, habilidade, semente) {
  const j = partidaEm(etapa, { semente }), eles = [0, 1, 2].map(l => criaCompanheiro({ lugar: l, habilidade, semente: semente * 7 + l })); let acoes = [], fim = null; const evs = [[], [], []];
  const roda = (seg, cada) => j.anda(seg, p => { if (p.tique % PASSOS === 0) eles.forEach((c, l) => { const q = c.ve(visao(p, l), evs[l]); evs[l] = []; j.maos[l] = q.teclas; acoes.push(...q.acoes.map(({ em = 0, ...a }) => ({ l, em, a }))); }); acoes = acoes.filter(x => { if (x.em > p.tique) return true; j.acao(x.l, x.a.a, x.a); return false; }); evs.forEach((e, l) => e.push(...eventosDe(p, l))); return cada?.(p); });
  roda(4); Object.assign(j.p.acaso.abelha, { veio: true, fase: 'chega', inicio: j.p.tique, lugar }); roda(ABELHA.chega + ABELHA.fica + .5, p => { const { fase } = p.acaso.abelha; if (fase === 'vai' || fase === 'picou' || !fase) { fim = fase; return false; } });
  return fim;
}
const quantas = (etapa, lugar, habilidade) => Array.from({ length: 10 }, (_, i) => companheiroComEla(etapa, lugar, habilidade, i + 1)).filter(x => x === 'picou').length;

test('com a abelha na mão, o companheiro que joga bem fica quieto; o que está aprendendo às vezes esquece', () => {
  const bom = quantas('bala', 1, 1), novo = quantas('bala', 1, .4); assert.ok(bom <= 2, `o bom levou ${bom} de 10`); assert.ok(novo > bom, `o novo levou ${novo} de 10`);
  assert.ok(quantas('bala', 0, 1) <= 6, 'quem dirige se vira com toquinhos, quase sempre');
});
