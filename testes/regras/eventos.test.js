// Os três acasos: a abelha na mão, o que passa na rua e o rádio da batida.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PASSO, EVENTOS, VAN, POLICIA, CAMINHAO, RUA, SOLO, LUGARES } from '../../regras/numeros.js';
import { criaPartida, passo, desliga, resumo } from '../../regras/partida.js';
import { criaAcaso, lembraAcaso, passoAcaso, dorDaPicada } from '../../regras/eventos.js';
import { chamaViatura } from '../../regras/policia.js';
import { saiCaminhao } from '../../regras/rastreador.js';
import { visao, eventosDe } from '../../regras/visao.js';
import { jogo, partidaEm, TRES, DOIS } from '../apoio/partida.js';
import { pousa, passaNaRua, ligaRadio } from '../apoio/acaso.js';

const { abelha: AB, rua: RU, radio: RA } = EVENTOS, NADA = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] };
/** Só os acasos, sem o resto da partida: o que o relógio faz em muitos minutos. maos: o que cada um segura. */
function soAcasos(op = {}) {
  const { p } = jogo(op), ev = []; let maos = () => NADA;
  const j = { p, ev, faz(f) { maos = f; return j; }, anda(seg, cada) { for (let i = 0; i < Math.round(seg / PASSO); i++) { p.tique++; p.eventos = []; p.trancos = []; cada?.(p, i); passoAcaso(p, maos); ev.push(...p.eventos.map(e => ({ ...e, t: p.tique * PASSO }))); } return j; }, so: nome => ev.filter(e => e.e === nome) };
  return j;
}
const media = l => l.reduce((a, b) => a + b, 0) / l.length;

// ---------- a abelha ----------

test('a abelha vem uma vez a cada cinco minutos, em hora sorteada', () => {
  const horas = [];
  for (let s = 1; s <= 24; s++) {
    const j = soAcasos({ semente: s }).anda(AB.cada * 3); const v = j.so('abelha').map(e => e.t);
    assert.equal(v.length, 3, `semente ${s}`); v.forEach((t, i) => { assert.ok(t >= i * AB.cada + AB.cedo - .1 && t < (i + 1) * AB.cada, `${t.toFixed(0)} s na janela ${i}`); horas.push(t - i * AB.cada); });
  }
  assert.ok(Math.min(...horas) < 70 && Math.max(...horas) > 230, 'espalhadas pela janela toda'); assert.ok(Math.abs(media(horas) - AB.cada / 2) < 40);
});

test('pousa em qualquer um que esteja ligado; sozinho, sempre em quem a pessoa está jogando', () => {
  const conta = [0, 0, 0]; for (let s = 1; s <= 90; s++) for (const e of soAcasos({ semente: s }).anda(AB.cada).so('abelha')) conta[e.para]++;
  assert.ok(conta.every(n => n > 15), conta.join(' '));
  for (let s = 1; s <= 12; s++) { const j = soAcasos({ semente: s }); j.p.gente[1].ligado = false; assert.ok(j.anda(AB.cada).so('abelha').every(e => e.para !== 1)); }
  for (let s = 1; s <= 12; s++) assert.deepEqual(soAcasos({ semente: s, solo: true, pessoa: 2 }).anda(AB.cada).so('abelha').map(e => e.para), [2]);
});

test('só quem está com ela sabe: os outros não recebem nem a visita nem o aviso', () => {
  const { p } = jogo(); pousa(p, 1); assert.equal(visao(p, 1).abelha.fase, 'pousada'); assert.equal(visao(p, 0).abelha, null); assert.equal(visao(p, 2).abelha, null);
  p.eventos = [{ e: 'abelha', para: 1 }]; assert.deepEqual([0, 1, 2].map(l => eventosDe(p, l).length), [0, 1, 0]);
});

/** Pousa na mão deste lugar e joga assim por `seg` segundos. Devolve como acabou. */
function comEla(j, lugar, maos, seg = AB.fica + 1) {
  pousa(j.p, lugar); let fim = null;
  for (let i = 0; i < seg / PASSO && !fim; i++) { passo(j.p, { [lugar]: { ...NADA, ...(typeof maos === 'function' ? maos(i * PASSO, i) : maos) } }); const f = j.p.acaso.abelha.fase; if (f !== 'pousada') fim = f === 'picou' ? i * PASSO : f; }
  return fim;
}

test('quem fica parado os dez segundos não leva nada: ela vai embora', () => {
  const j = partidaEm('bipe'); assert.equal(comEla(j, 2, {}), 'vai'); assert.equal(j.quem(2).picada, 0); assert.ok(Math.abs((j.p.acaso.abelha.inicio) * PASSO - AB.fica) < .1); j.anda(AB.vai + .1); assert.equal(j.p.acaso.abelha.fase, null);
});

test('quem anda leva a picada, e a mão treme por uns segundos', () => {
  const j = partidaEm('bipe'), t = comEla(j, 2, { anda: 1 }); assert.ok(t > AB.tolera && t < AB.tolera + AB.tecla + .3, `picou aos ${t}`);
  const g = j.quem(2); assert.equal(dorDaPicada(g), 1); assert.equal(j.v(2).eu.treme, 1); assert.equal(j.v(0).outros.find(o => o.lugar === 2).treme, 1, 'os outros veem a mão dela tremer');
  j.maos = {}; j.anda(AB.doi - AB.passa / 2); assert.ok(dorDaPicada(g) > .3 && dorDaPicada(g) < .7, 'vai passando'); j.anda(AB.passa); assert.equal(dorDaPicada(g), 0);
});

test('todos ouvem a picada, com o lugar de onde ela veio', () => { const j = partidaEm('bipe'); let q; pousa(j.p, 1); j.quem(1).func = null; for (let i = 0; i < 200 && !q; i++) { passo(j.p, { 1: { ...NADA, anda: 1 } }); q = eventosDe(j.p, 0).find(e => e.e === 'picou'); } assert.equal(q.lugar, 1); assert.equal(q.x, j.quem(1).x); });

test('depois que ela pousa há um instante para soltar as teclas', () => {
  assert.equal(comEla(partidaEm('bipe'), 2, t => ({ anda: t < AB.tolera - .05 ? 1 : 0 })), 'vai'); assert.notEqual(comEla(partidaEm('bipe'), 2, t => ({ anda: t < AB.tolera + AB.tecla + .3 ? 1 : 0 })), 'vai');
});

test('quem dirige: segurar a seta ou o freio irrita; um toque curto ela perdoa; espaço pode', () => {
  for (const maos of [{ dir: 1 }, { dir: -1 }, { acel: 1 }, { acel: -1 }]) assert.equal(typeof comEla(partidaEm('calma'), 0, maos), 'number', JSON.stringify(maos));
  assert.equal(comEla(partidaEm('calma'), 0, t => ({ dir: t > 2 && t < 2.2 ? 1 : t > 5 && t < 5.2 ? -1 : 0 })), 'vai'); assert.equal(comEla(partidaEm('calma'), 0, { segura: true }), 'vai');
  assert.equal(comEla(partidaEm('calma'), 0, (t, i) => ({ mira: [640 + 5 * i % 600, 200] })), 'vai', 'no volante o mouse não serve para nada');
});

test('com o mouse: o tremidinho da mão não conta, mexer de verdade conta, e segurar o botão que já estava apertado também não', () => {
  const opera = () => { const j = partidaEm('bipe'); Object.assign(j.p.ferida, { parte: 'bala', abre: 1 }); return j; };
  assert.equal(comEla(opera(), 1, (t, i) => ({ mira: [640 + 1.5 * Math.sin(i / 9), 360 + Math.cos(i / 13)] })), 'vai'); assert.equal(typeof comEla(opera(), 1, t => ({ mira: [640 + 120 * t, 360] })), 'number');
  assert.equal(comEla(opera(), 1, { dirMao: true }), 'vai'); assert.equal(typeof comEla(opera(), 1, (t, i) => ({ esq: i % 20 < 10 })), 'number', 'clicando sem parar');
  assert.equal(comEla(partidaEm('bipe'), 2, (t, i) => ({ mira: [5 * i % 1200, 300] })), 'vai', 'andando pela van o mouse não é a mão');
});

test('usar, largar e procurar são se mexer; pedir em voz alta, não', () => {
  const fica = a => { const j = partidaEm('bipe'); pousa(j.p, 2, AB.tolera + .1); j.quem(2).x = -1.4; j.acao(2, a, { liga: true, o: 'freia' }).anda(.1); return j.p.acaso.abelha.fase; };
  assert.equal(fica('usa'), 'picou'); assert.equal(fica('procura'), 'picou'); assert.equal(fica('pede'), 'pousada'); assert.equal(fica('manual'), 'pousada', 'um botão do painel é meio susto');
});

test('um tombo a espanta, e quem cai da conexão também', () => {
  const j = partidaEm('bipe'); pousa(j.p, 2, 2); j.quem(2).caido = 1; j.anda(.05); assert.equal(j.p.acaso.abelha.fase, 'vai'); const k = partidaEm('bipe'); pousa(k.p, 2, 2); desliga(k.p, 2); k.anda(.05); assert.equal(k.p.acaso.abelha.fase, 'vai');
});

test('sozinho, virar outra pessoa com ela na mão é se mexer; se ela ainda está no ar, vai atrás', () => {
  const j = jogo({ solo: true, pessoa: 0 }); pousa(j.p, 0); j.p.pessoa = 2; j.anda(.05); assert.equal(j.p.acaso.abelha.fase, 'picou'); assert.ok(j.quem(0).picada > 0); assert.equal(j.quem(2).picada, 0);
  const k = jogo({ solo: true, pessoa: 0 }); Object.assign(k.p.acaso.abelha, { veio: true, fase: 'chega', inicio: k.p.tique, lugar: 0 }); k.p.pessoa = 2; k.anda(.1); assert.equal(k.p.acaso.abelha.lugar, 2); assert.equal(k.v(2).abelha.fase, 'chega'); assert.equal(k.v(0).abelha, null);
});

test('a picada faz tremer a van, a ponta da pinça e a mira da espingarda, e mais nada', () => {
  const vive = (func, picada) => { const j = partidaEm('calma'); if (func === 'arma') { j.quem(2).x = -4.35; j.acao(2, 'usa'); } const g = j.p.gente.find(q => q.func === func), ve = []; j.anda(3, () => { g.picada = picada; ve.push(func === 'volante' ? j.p.van.giro : func === 'arma' ? j.v(2).arma.mira[0] : j.p.ferida.pinca.tu ?? 0); }); return Math.max(...ve) - Math.min(...ve); };
  for (const [f, minimo] of [['volante', .2], ['arma', 20]]) { assert.ok(vive(f, AB.doi) > vive(f, 0) + minimo, f); }
  const j = partidaEm('bipe'); comEla(j, 2, { anda: 1 }); assert.equal(j.quem(2).caido, 0); assert.equal(j.p.dinheiro.jogado, 0);
});

// ---------- o que passa na rua ----------

test('um som a cada 45 segundos, e nenhum repete antes de tocarem todos, nem na virada da fila', () => {
  assert.equal(RU.cada, 45);
  for (let s = 1; s <= 30; s++) {
    const j = soAcasos({ semente: s }).anda(RU.cada * 16 + 1), sons = j.so('passa'), n = RU.sons.length; assert.equal(sons.length, 16);
    sons.forEach((e, i) => { assert.ok(Math.abs(e.t - RU.cada * (i + 1)) < .1, `de 45 em 45: ${e.t}`); if (i) assert.notEqual(e.qual, sons[i - 1].qual); });
    for (let v = 0; v < 3; v++) assert.equal(new Set(sons.slice(v * n, (v + 1) * n).map(e => e.qual)).size, n, 'todos antes de repetir');
  }
});

test('quem passou já foi embora quando chega o próximo, mesmo o de gravação mais longa', () => {
  RU.sons.forEach(({ tipo, dura }, qual) => { const { onde } = comPassa(qual), fim = onde.at(-1); assert.ok(fim.t > Math.min(dura, RU.toca), `${tipo} toca ${Math.min(dura, RU.toca)} s`); assert.ok(fim.t <= RU.cada + .1, `${tipo} sumiu aos ${fim.t.toFixed(1)} s`); });
});

test('a fila e os relógios seguem de uma missão para a outra, mesmo passando pelo navegador', () => {
  for (let s = 1; s <= 20; s++) {
    let guardado = null; const sons = [], radios = [];
    for (let m = 0; sons.length < 15; m++) { const { p } = soAcasos({ semente: s * 100 + m, acaso: guardado }), j = { p }; for (let i = 0; i < 95 / PASSO; i++) { p.tique++; p.eventos = []; p.trancos = i % 300 ? [] : [{ tipo: 'batida' }]; passoAcaso(p, () => NADA); for (const e of p.eventos) { if (e.e === 'passa') sons.push(e.qual); if (e.e === 'radio') radios.push(e.qual); } } guardado = JSON.parse(JSON.stringify(lembraAcaso(j.p))); }
    for (let v = 0; v < 3; v++) assert.equal(new Set(sons.slice(v * 5, v * 5 + 5)).size, 5, `semente ${s}: ${sons}`); assert.ok(radios.every((q, i) => !i || q !== radios[i - 1])); assert.equal(new Set(radios.slice(0, RA.dura.length)).size, Math.min(radios.length, RA.dura.length), `rádio: ${radios}`);
  }
});

test('uma lembrança estragada não quebra nada: começa do zero', () => {
  for (const ruim of [{}, { rua: { fila: [9, 'x'], falta: 'a' } }, { abelha: { relogio: 1e9, hora: NaN }, radio: { fila: [1, 1], trava: -5 } }, { rua: null, radio: 3, abelha: [] }, { rua: { fila: [0, 2], ultimo: 77, falta: 1e9 } }, { abelha: { relogio: 299, hora: 1, veio: false } }]) {
    const a = criaAcaso(3, ruim); assert.ok(a.rua.falta >= RU.cedo && a.rua.falta <= RU.cada, JSON.stringify(ruim)); assert.ok(a.radio.trava >= 0 && a.radio.trava <= RA.trava); assert.ok(a.abelha.hora >= 0 && a.abelha.relogio <= AB.cada && Number.isFinite(a.abelha.hora));
    const j = soAcasos({ acaso: ruim }).anda(130); assert.ok(j.so('passa').length >= 2);
  }
  assert.ok(criaAcaso(3, { rua: { fila: [1], ultimo: 0, falta: 2 } }).rua.falta >= RU.cedo, 'não começa a fuga já com barulho');
});

/** A fuga inteira com este som, e o que acontece com o veículo a cada passo. */
function comPassa(qual, { cada, seg = 60, maos = {}, op = {} } = {}) { const j = jogo({ ...op }); Object.assign(j.p.acaso.rua, { falta: 1e9 }); passaNaRua(j.p, qual, RU.vem, 0); j.maos = { 0: maos }; const onde = []; j.anda(seg, (p, i) => { p.viaturas.length = 0; cada?.(j, i); const q = p.acaso.rua.passa; if (q) onde.push({ dz: q.dz, x: q.x, van: p.van.x, z: p.van.z, t: q.t }); }); return { j, onde }; }
const encosta = (o, m) => Math.abs(o.dz) < m.meioC + VAN.comprimento / 2 && o.x - o.van < VAN.largura / 2 + m.meiaL;

test('o veículo vem de trás, fica do lado enquanto o som toca, e vai embora pela frente', () => {
  RU.sons.forEach(({ tipo, dura }, qual) => {
    const { onde } = comPassa(qual), m = RU.tipos[tipo], junto = onde.filter(o => Math.abs(o.dz) < 9); assert.ok(onde[0].dz < -100, tipo); assert.ok(onde.at(-1).dz > 100, `${tipo} foi embora: ${onde.at(-1).dz.toFixed(0)}`);
    assert.ok(junto.length * PASSO > (dura > 20 ? dura * .6 : 3), `${tipo} ficou ${(junto.length * PASSO).toFixed(1)} s ao lado`); assert.ok(junto.some(o => o.dz < -4) && junto.some(o => Math.abs(o.dz) < 1.5) && junto.some(o => o.dz > 4), 'passa pelas três janelas');
    assert.ok(!onde.some(o => encosta(o, m)), 'sem encostar na van'); assert.ok(onde.every((o, i) => !i || Math.abs(o.x - onde[i - 1].x) < .05 + Math.abs(o.van - onde[i - 1].van) && Math.abs(o.dz - onde[i - 1].dz) < .6), 'sem saltar');
  });
});

test('com gente na porta de correr ele só cruza o vão, de passagem: parado ali, pareceria o caminhão', () => {
  const abre = j => { const g = j.quem(2); if (g.func !== 'porta') { Object.assign(j.p.rastreador, { estado: 'solto', dentes: 4 }); Object.assign(g, { naMao: 'caixinha', x: LUGARES.porta, caido: 0 }); j.acao(2, 'usa'); } Object.assign(j.p, { caminhao: null }); j.p.rastreador.proximo = 1e9; };
  RU.sons.forEach(({ tipo, dura }, qual) => {
    const { onde } = comPassa(qual, { cada: abre }), noVao = onde.filter(o => Math.abs(o.dz) < 3).length * PASSO; assert.ok(noVao > .8 && noVao < 3.5, `${tipo} no vão por ${noVao.toFixed(1)} s`); assert.ok(onde.at(-1).dz > 100);
    if (dura > 20) assert.ok(onde.filter(o => o.dz > -8 && o.dz < -4).length * PASSO > 8 && onde.filter(o => o.dz < 8 && o.dz > 4).length * PASSO > 8, 'antes fica atrás, depois na frente'); assert.ok(onde.every((o, i) => !i || Math.abs(o.dz - onde[i - 1].dz) < .6), 'sem saltar');
  });
  const { onde } = comPassa(0, { cada: (j, i) => { if (i > 20 / PASSO) abre(j); } }); assert.ok(onde.filter(o => o.t > 24 && Math.abs(o.dz) < 3).length * PASSO < 3.5, 'abriu a porta com ele ali: ele sai do vão');
});

test('ele abre espaço: a van encosta no meio-fio e não o atravessa', () => { for (const qual of [0, 4]) { const { onde } = comPassa(qual, { maos: { dir: 1 }, seg: 45 }), m = RU.tipos[RU.sons[qual].tipo]; assert.ok(onde.some(o => o.van > 1.5), 'a van foi para a direita'); assert.ok(!onde.some(o => encosta(o, m))); } });

test('ele sai da frente da polícia e do caminhão, sem atravessar ninguém', () => {
  const bate = (o, c, T, m) => Math.abs(o.dz + o.z - c.z) < T.meioC + m.meioC && Math.abs(o.x - c.x) < T.meiaL + m.meiaL; let vistas = 0, junto = 0;
  for (let s = 1; s <= 14; s++) for (const qual of [0, 4]) {
    const j = jogo({ semente: s, modo: 'fase' }), m = RU.tipos[RU.sons[qual].tipo]; j.p.acaso.rua.falta = 1e9; passaNaRua(j.p, qual, RU.vem, 0); let i = 0;
    j.anda(50, p => { if (i++ % 480 === 200) { chamaViatura(p, 14); const c = p.viaturas.at(-1); c.x = 1.2; } if (i === 900 && s % 2) saiCaminhao(p, 2); const q = p.acaso.rua.passa; if (!q || p.rua.beco) return; const o = { dz: q.dz, x: q.x, z: p.van.z };
      for (const c of p.viaturas) { vistas++; if (bate(o, { z: p.van.z - c.d, x: c.x }, POLICIA.tipos[c.tipo], m)) junto++; } if (p.caminhao) { vistas++; if (bate(o, p.caminhao, CAMINHAO, m)) junto++; } });
  }
  assert.ok(vistas > 5000); assert.ok(junto / vistas < .004, `${junto} de ${vistas}`);
});

test('dentro do beco não se vê ninguém, mas o som ainda chega de longe', () => { const { p, v } = jogo(); passaNaRua(p, 2); p.rua.beco = { t: 1, escuro: 0, z: p.van.z, comp: 60, coisas: [] }; passoAcaso(p, () => NADA); assert.equal(v(0).rua.passa, null); assert.ok(v(0).daRua.frente <= RU.vem); });

test('é só enfeite: com ou sem ele, a fuga é a mesma', () => {
  const vive = tira => { const p = criaPartida({ semente: 21, gente: TRES }); const linha = []; for (let i = 0; i < 80 / PASSO; i++) { if (tira) { p.acaso.rua.falta = 1e9; p.acaso.abelha.veio = true; p.acaso.radio.trava = 1e9; } passo(p, { 0: { ...NADA, acel: 1, dir: i % 400 < 40 ? 1 : i % 400 < 80 ? -1 : 0 } }); linha.push([p.van.x, p.van.v, p.viaturas.length, p.rua.carros.length, p.dado, p.ferida.gaze]); } return JSON.stringify(linha); };
  assert.equal(vive(false), vive(true));
});

test('atirar em quem passa só solta faísca: ele não some, não roda, e só quem atirou sabe', () => {
  const j = jogo({ onde: 'maca' }), g = j.quem(2); passaNaRua(j.p, 0); Object.assign(j.p.acaso.rua.passa, { dz: -8 }); g.x = LUGARES.arma; j.acao(2, 'usa').anda(.1); assert.equal(g.func, 'arma'); assert.equal(j.v(2).rua.passa.tipo, 'ovo');
  j.p.viaturas = []; j.limpa(); j.acao(2, 'tiro', { alvo: null, roda: false, passa: true }).anda(PASSO); assert.deepEqual(j.eventos.filter(e => e.e === 'acertou').map(e => [e.id, e.roda]), [[null, false]]); assert.ok(j.p.acaso.rua.passa); assert.equal(j.p.arma.canos, 1);
  j.anda(1); j.p.acaso.rua.passa.dz = 9; j.limpa(); j.acao(2, 'tiro', { alvo: null, roda: false, passa: true }).anda(PASSO); assert.ok(!j.tem('acertou'), 'já está lá na frente'); assert.ok(j.tem('tiro'));
});

test('a mesma semente dá a mesma coisa', () => { const vive = () => JSON.stringify(soAcasos({ semente: 77 }).anda(700, (p, i) => { if (i % 900 === 0) p.trancos = [{ tipo: 'batida' }]; }).ev); assert.equal(vive(), vive()); assert.notEqual(vive(), JSON.stringify(soAcasos({ semente: 78 }).anda(700).ev)); });

// ---------- o rádio ----------

test('quatro em cada dez batidas ligam o rádio', () => {
  assert.equal(RA.chance, .4);
  let n = 0; const total = 4000, j = soAcasos({ semente: 9 }), q = j.p.acaso.radio;
  for (let i = 0; i < total; i++) { j.anda(PASSO, p => { p.trancos = [{ tipo: ['batida', 'caminhao', 'beco'][i % 3] }]; }); if (q.toca) n++; q.toca = null; q.trava = 0; }
  assert.ok(Math.abs(n / total - RA.chance) < .025, `${(n / total * 100).toFixed(1)}%`);
});

test('meio-fio, lombada e pancada da polícia não ligam. O muro do beco liga', () => {
  const liga = (tipo, beco) => { let n = 0; for (let s = 1; s <= 60; s++) { const j = soAcasos({ semente: s }); if (beco) j.p.rua.beco = { t: 1, escuro: 0, coisas: [] }; j.anda(PASSO, p => { p.trancos = [{ tipo }]; }); n += !!j.p.acaso.radio.toca; } return n; };
  for (const t of ['meioFio', 'lombada', 'buraco', 'lateral', 'camburao', 'empurrao']) assert.equal(liga(t), 0, t); assert.ok(liga('meioFio', true) > 5); assert.ok(liga('batida') > 5);
});

test('sem ninguém no volante não foi o motorista que bateu', () => { let n = 0; for (let s = 1; s <= 60; s++) { const j = soAcasos({ semente: s }); j.p.gente[0].func = null; j.anda(PASSO, p => { p.trancos = [{ tipo: 'batida' }]; }); n += !!j.p.acaso.radio.toca; } assert.equal(n, 0); });

test('toca uma narração inteira, e só dois minutos depois dela pode ligar de novo', () => {
  const j = soAcasos({ semente: 4 }).anda(900, p => { p.trancos = [{ tipo: 'batida' }]; }), r = j.so('radio'); assert.ok(r.length >= 5);
  r.forEach((e, i) => { if (!i) return; const vao = e.t - r[i - 1].t, som = RA.antes + RA.dura[r[i - 1].qual]; assert.ok(vao >= som + RA.trava - .1, `${vao.toFixed(1)} s depois`); assert.ok(vao < som + RA.trava + 1.5, 'batendo sem parar, liga logo que destrava'); assert.notEqual(e.qual, r[i - 1].qual); });
});

test('todos ouvem o mesmo rádio, que sai da cabine', () => { const j = jogo(); ligaRadio(j.p, 3); for (const l of [0, 1, 2]) assert.deepEqual(j.v(l).radio, { qual: 3, inicio: j.p.tique }); });

// ---------- todos ----------

test('dois no mesmo computador ficam sem os acasos: a rodada dura um minuto', () => { const p = criaPartida({ semente: 3, modo: 'treino', gente: DOIS }); let n = 0; for (let i = 0; i < 90 / PASSO; i++) { passo(p, {}); n += p.eventos.filter(e => ['abelha', 'passa', 'radio', 'picou'].includes(e.e)).length; } assert.equal(n, 0); assert.equal(visao(p, 0).daRua, null); });

test('acabou a fuga: nada de novo começa', () => { const j = jogo({ solo: true, pessoa: 0 }); j.p.acaso.rua.falta = .5; j.p.acaso.abelha.hora = .5; j.p.fim = { ganhou: true, motivo: 'posto', gente: [], t: 0 }; j.anda(SOLO.fim); assert.ok(!j.tem('passa') && !j.tem('abelha')); });
