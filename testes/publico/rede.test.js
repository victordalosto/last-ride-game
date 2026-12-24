import test from 'node:test';
import assert from 'node:assert/strict';
import { criaRede, textoDaFalta } from '../../publico/rede.js';
import { internet, guardaDeMentira } from '../apoio/linha.js';
import { telaParaFerida, feridaParaTela } from '../../regras/bala.js';
import { CORACAO, PINCA, LAMINA, COSTURA, SANGUE } from '../../regras/numeros.js';
import { pontoEm } from '../../regras/corte.js';

const SOLTO = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] };
/** Turma de navegadores numa internet com atraso, já na fuga. */
function turma(n, op = {}) {
  const net = internet(op), redes = Array.from({ length: n }, () => { const guarda = guardaDeMentira(), r = criaRede({ Soquete: net.Soquete, guarda, relogio: net.relogio, agora: () => net.agora, endereco: { origin: 'http://jogo.test', hostname: 'jogo.test', host: 'jogo.test', protocol: 'http:' } }); return Object.assign(r, { guarda, teclas: { ...SOLTO }, evs: [] }); });
  const quadro = f => agora => { for (const r of redes) { const q = r.quadro(agora, r.teclas); if (q) { r.q = q.v; r.evs.push(...q.ev); } } f?.(agora); };
  redes[0].entra(); net.passa(.5); for (const r of redes.slice(1)) r.entra(redes[0].sala.codigo); net.passa(.5); for (const r of redes) r.pronto({ mic: false }); net.passa(.3); redes[0].comeca(); net.passa(.6, quadro());
  const de = func => redes.find(r => r.q.eu.func === func), p = () => net.salas.espia(redes[0].sala.codigo);
  return { net, redes, de, p, passa: (s, f) => net.passa(s, quadro(f)) };
}

test('entra, ganha link, e o estado acompanha a sala', () => {
  const { redes: [a, b] } = turma(2); assert.equal(a.estado, 'partida'); assert.equal(b.lugar, 1); assert.equal(a.sala.link, `http://jogo.test/?sala=${a.sala.codigo}`); assert.equal(a.sala.soLocal, false); assert.ok(a.q.eu && b.q.eu);
});

test('o que falta para começar, com as palavras certas', () => {
  const g = (falta, gente = [{ lugar: 0, prof: 'moto' }, { lugar: 1, prof: 'cir' }, { lugar: 2, prof: 'ati' }]) => textoDaFalta({ falta, gente }, 0);
  assert.equal(g(null), null); assert.equal(g({ gente: 1, grito: [0] }), 'Falta mais uma pessoa.'); assert.equal(g({ gente: 0, grito: [0, 1] }), 'Falta o seu grito.'); assert.equal(g({ gente: 0, grito: [1] }), 'Falta o Cirurgião gritar.'); assert.equal(g({ gente: 0, grito: [2] }), 'Falta a Atiradora gritar.'); assert.equal(g({ gente: 0, grito: [1, 2] }), 'Falta o Cirurgião e a Atiradora gritarem.');
  assert.equal(g({ gente: 0, grito: [1], carga: [0] }), 'Falta o Cirurgião gritar.', 'o grito vem antes'); assert.equal(g({ gente: 0, grito: [], carga: [1] }), 'O jogo ainda está carregando para o Cirurgião.'); assert.equal(g({ gente: 0, grito: [], carga: [1, 2] }), 'O jogo ainda está carregando para o Cirurgião e a Atiradora.'); assert.equal(g({ gente: 0, grito: [], carga: [0, 2] }), 'O jogo ainda está carregando aqui.');
});

test('quem dirige sente a tecla na hora, mesmo com 160 ms de ida e volta, e termina onde o servidor diz', () => {
  const { de, passa, p } = turma(2, { atraso: .08 }), m = de('volante'); p().rua.carros = []; passa(.5);
  const x0 = m.q.rua.x; m.teclas.dir = -1; passa(.05); assert.ok(m.q.rua.x < x0 - .01, 'mexeu em 3 quadros'); assert.ok(Math.abs(p().van.x - x0) < .05, 'o servidor ainda nem soube');
  passa(.35); m.teclas.dir = 0; passa(1); assert.ok(Math.abs(m.q.rua.x - p().van.x) < .06, `${m.q.rua.x} ${p().van.x}`); assert.ok(Math.abs(m.q.rua.v - p().van.v) < .1);
});

test('a rua anda lisa: sem saltos entre um quadro e outro, com a rede tremendo', () => {
  const { de, passa, p } = turma(2, { atraso: .05, varia: .06 }), m = de('volante'); p().rua.carros = []; passa(1); const dz = []; let z = m.q.rua.z;
  passa(3, () => { dz.push(m.q.rua.z - z); z = m.q.rua.z; }); const v = m.q.rua.v / 60; assert.ok(dz.every(d => d > v * .4 && d < v * 1.6), `de ${Math.min(...dz).toFixed(3)} a ${Math.max(...dz).toFixed(3)}, esperado ${v.toFixed(3)}`);
});

test('os carros à frente seguem lisos para quem dirige', () => {
  const { de, passa, p } = turma(2, { atraso: .05, varia: .04 }), m = de('volante'); const c = { id: 9999, tipo: 'carro', z: p().van.z + 80, x: -7.1, v: 12, cruzeiro: 12, faixa: 0, cor: .5, freia: false, troca: 99 }; p().rua.carros = [c]; p().rua.prox.transito = 1e9; passa(.5); const dz = []; let z = null;
  passa(2, () => { const o = m.q.rua.carros.find(k => k.id === 9999); if (z !== null) dz.push(o.z - z); z = o.z; }); assert.ok(dz.every(d => d > .05 && d < .4), `de ${Math.min(...dz).toFixed(3)} a ${Math.max(...dz).toFixed(3)}`);
});

test('a pinça segue o mouse na hora, e a bala dos outros aparece misturada, sem saltos', () => {
  const { de, passa, p } = turma(2, { atraso: .08 }), c = de('cirurgia'), m = de('volante'); naBala(p()); passa(.3);
  c.teclas.mira = feridaParaTela([.5, .4]).slice(0, 2); passa(.25); assert.ok(Math.hypot(c.q.ferida.pinca.u - .5, c.q.ferida.pinca.w - .4) < .12, 'chegou em 15 quadros');
  p().ferida.bala.w = 0; passa(.5); m.teclas.dir = 1; const du = []; let u = c.q.ferida.bala.u; passa(.8, () => { du.push(Math.abs(c.q.ferida.bala.u - u)); u = c.q.ferida.bala.u; }); assert.ok(Math.max(...du) < .05, String(Math.max(...du))); assert.ok(u > .3);
});

test('fechar a pinça vale pelo que a pessoa via, com 200 ms de atraso e a bala andando', () => {
  const { de, passa, p } = turma(2, { atraso: .06 }), c = de('cirurgia'); naBala(p()); Object.assign(p().ferida.bala, { u: -.4, w: .1 }); passa(.6);
  p().ferida.bala.vu = .9; let fechou = false;
  passa(.6, () => { const b = c.q.ferida.bala; c.teclas.mira = feridaParaTela([Math.min(b.u + .08, .8), b.w]).slice(0, 2); const q = c.q.ferida.pinca; if (!fechou && Math.hypot(q.u - b.u, q.w - b.w) < .1 && b.u > -.35) { fechou = true; c.teclas.dirMao = true; c.acao({ a: 'fecha' }); } });
  assert.ok(fechou); assert.ok(c.evs.some(e => e.e === 'pegou'), c.evs.map(e => e.e).join()); assert.ok(p().ferida.bala.presa);
});

const naBala = p => { Object.assign(p.ferida, { parte: 'bala', abre: 1, sangue: SANGUE.minimo }); p.ferida.corte.feito = 1; };
/** Uma dupla a 160 ms de ida e volta, sem trânsito, com a bala parada no meio e a ponta em cima dela. */
function mesaDeLonge(parte = 'bala', op = { atraso: .08 }) {
  const t = turma(2, op), c = t.de('cirurgia'), m = t.de('volante'); t.p().ferida.sangue = SANGUE.minimo; if (parte !== 'corte') naBala(t.p());
  if (parte === 'costura') { Object.assign(t.p().ferida, { parte, tiradas: 1, pontos: COSTURA.marcas.map(u => ({ u, w: COSTURA.w, feito: 0 })) }); t.p().ferida.bala.fora = true; } t.p().rua.carros = []; Object.assign(t.p().rua.prox, { transito: 1e9, curva: 1e9, lombada: 1e9, buraco: 1e9 }); t.p().rua.curvas = []; t.p().rua.coisas = [];
  const mouse = (u, w) => { c.teclas.mira = feridaParaTela([u, w]).slice(0, 2); }, foi = nome => c.evs.filter(e => e.e === nome).length;
  Object.assign(t.p().ferida.bala, { u: 0, w: .1, vu: 0, vw: 0 }); mouse(0, .1); t.passa(.8); c.evs.length = 0;
  return { ...t, c, m, mouse, foi, bala: () => c.q.ferida.bala, fecha() { c.teclas.dirMao = true; c.acao({ a: 'fecha' }); } };
}

test('pegar aparece no mesmo quadro, sem esperar os 160 ms, e o servidor só confirma', () => {
  const t = mesaDeLonge(); t.fecha(); t.passa(1 / 60); assert.ok(t.bala().presa, 'na tela já pegou'); assert.equal(t.foi('pegou'), 1); assert.equal(t.p().ferida.bala.presa, false, 'o servidor ainda nem soube');
  t.passa(.6); assert.ok(t.p().ferida.bala.presa); assert.equal(t.foi('pegou'), 1, 'e a confirmação não repete o som'); assert.ok(t.bala().sobe > .12);
});

test('a ponta encosta na borda, na tela, no mesmo quadro em que espeta; depois a bala rola sem salto', () => {
  const t = mesaDeLonge(); t.fecha(); t.passa(1); t.mouse(1.2, .1); let onde = null, antes = t.bala(), salto = 0;
  t.passa(1.2, () => { const f = t.c.q.ferida; if (onde === null && t.foi('espetada')) onde = Math.hypot(f.pinca.u, f.pinca.w); if (onde !== null) salto = Math.max(salto, Math.hypot(f.bala.u - antes.u, f.bala.w - antes.w)); antes = f.bala; });
  assert.ok(onde > .9 && onde < 1.05, `espetou com a ponta a ${onde}`); assert.equal(t.foi('espetada'), 1); assert.ok(salto < .12, `a bala pulou ${salto} num quadro`);
  assert.equal(t.p().ferida.bala.presa, false); const { u, w } = t.p().ferida.bala; assert.ok(Math.hypot(t.bala().u - u, t.bala().w - w) < .05, 'e acaba onde o servidor diz');
});

test('soltar também é na hora, e uma vez só', () => {
  const t = mesaDeLonge(); t.fecha(); t.passa(1); t.c.teclas.dirMao = false; t.passa(1 / 60); assert.equal(t.bala().presa, false); assert.deepEqual(t.c.evs.filter(e => e.e === 'escapou').map(e => e.por), ['mao']); t.passa(.6); assert.equal(t.foi('escapou'), 1); assert.equal(t.p().ferida.bala.presa, false);
});

test('a van puxa a mão quando o puxão aparece na tela: quem corrige ali não é espetado pelo servidor', () => {
  const t = mesaDeLonge(); t.fecha(); t.passa(1); let pior = 0; const puxou = [0, 0], viu = [], corrige = () => { viu.push(t.c.q.van.forca); (viu.at(-6) ?? [0, 0]).forEach((F, i) => { puxou[i] += (PINCA.puxa * (i ? PINCA.comprido : 1) * F - puxou[i]) / 60 / PINCA.cede; }); t.mouse(-puxou[0], .1 - puxou[1]); pior = Math.max(pior, Math.hypot(t.c.q.ferida.pinca.u, t.c.q.ferida.pinca.w)); };
  for (const tecla of [{ acel: -1 }, { acel: 0 }, { dir: 1 }, { dir: 0 }]) { Object.assign(t.m.teclas, tecla); t.passa(.45, corrige); }
  assert.ok(pior > .15 && pior < .6, `na tela a ponta foi até ${pior}`); assert.equal(t.foi('espetada'), 0); assert.ok(t.p().ferida.bala.presa);
});

test('no tranco vale a tela de quem opera: quem se segurou antes de sentir não leva', () => {
  for (const segura of [true, false]) {
    const t = mesaDeLonge(); t.fecha(); t.passa(1); t.p().rua.coisas = [{ id: 9999, tipo: 'lombada', z: t.p().van.z + .5, x: 0, largo: 20, comp: 1 }]; t.p().van.v = 20;
    t.passa(.1); assert.ok(t.p().rua.coisas[0].passou, 'no servidor a van já passou por cima'); assert.equal(t.foi('tranco'), 0, 'na tela, ainda não'); t.c.teclas.segura = segura; t.passa(.8);
    assert.equal(t.foi('tranco'), 1); assert.equal(t.foi('espetada'), segura ? 0 : 1, `${segura}`); assert.equal(t.foi('escapou'), segura ? 1 : 0);
  }
});

test('se o servidor discorda, vale o que ele diz', () => {
  const t = mesaDeLonge(); t.p().ferida.pinca.trava = 5; t.fecha(); t.passa(.05); assert.ok(t.bala().presa, 'aqui parecia que tinha pego'); t.passa(.6); assert.equal(t.bala().presa, false); assert.ok(Math.hypot(t.bala().u - t.p().ferida.bala.u, t.bala().w - t.p().ferida.bala.w) < .05);
  const s = mesaDeLonge(); s.fecha(); s.passa(1); Object.assign(s.p().ferida.bala, { presa: false, sobe: 0, vu: 0, vw: 0 }); s.passa(.4); assert.equal(s.bala().presa, false, 'caiu lá, cai aqui');
  const r = mesaDeLonge(); r.c.teclas.dirMao = true; r.passa(.3); Object.assign(r.p().ferida.bala, { presa: true, sobe: .3 }); r.passa(.3); assert.ok(r.bala().presa && r.bala().sobe > .3, 'pegou lá, pega aqui');
});

test('cortar de longe: a pele abre na hora, atrás da lâmina, e o servidor chega ao mesmo lugar sem riscar', () => {
  const t = mesaDeLonge('corte'), k = () => t.c.q.ferida.corte, segue = () => { t.mouse(...pontoEm(k().linha, k().feito + .06)); }; t.mouse(...k().linha[0]); t.passa(.5); t.fecha(); t.passa(1 / 30); assert.ok(k().cortando && k().feito > 0, 'na tela já corta'); assert.equal(t.p().ferida.corte.cortando, false, 'o servidor ainda nem soube');
  t.passa(2, segue); assert.ok(t.p().ferida.corte.cortando); const falta = k().feito - t.p().ferida.corte.feito; assert.ok(falta >= 0 && falta < .08, `o servidor está ${falta} atrás`);
  t.c.teclas.dirMao = false; t.passa(.5); assert.equal(k().cortando, false); assert.ok(Math.abs(k().feito - t.p().ferida.corte.feito) < 1e-3, 'parado, os dois concordam');
  t.passa(.4, () => t.mouse(...pontoEm(k().linha, k().feito))); t.fecha(); t.passa(6, () => { segue(); if (k().feito >= 1) t.c.teclas.dirMao = false; }); assert.deepEqual([t.foi('abriu'), t.foi('espetada'), t.foi('vazio')], [1, 0, 0]); assert.equal(t.p().ferida.parte, 'bala'); assert.equal(t.c.q.ferida.parte, 'bala');
});

test('a lâmina risca no quadro em que sai da linha na tela dele, uma vez só, e o risco fica igual para todos', () => {
  const t = mesaDeLonge('corte'), k = () => t.c.q.ferida.corte; t.mouse(...k().linha[0]); t.passa(.5); t.fecha(); t.passa(1, () => t.mouse(...pontoEm(k().linha, k().feito + .06))); let onde = null;
  t.passa(1, () => { t.mouse(k().linha[0][0] + .4, .8); if (onde === null && t.foi('espetada')) onde = k(); }); assert.equal(t.foi('espetada'), 1); assert.equal(onde.riscos.length, 1, 'o risco já está na pele'); assert.equal(onde.cortando, false);
  t.c.teclas.dirMao = false; t.passa(.5); assert.deepEqual(k().riscos, t.p().ferida.corte.riscos); assert.equal(t.foi('espetada'), 1);
});

test('costurar de longe: cada ponto passa na hora, e os cinco fecham dos dois lados', () => {
  const t = mesaDeLonge('costura'), q = i => t.c.q.ferida.pontos[i];
  for (const [i, u] of COSTURA.marcas.entries()) { t.mouse(u, COSTURA.w); t.passa(.5); t.fecha(); t.passa(1 / 60); assert.ok(q(i).feito > 0, 'a linha já está passando'); t.c.teclas.dirMao = false; t.passa(COSTURA.passa); assert.equal(t.foi('ponto'), i + 1); }
  t.passa(.4); assert.deepEqual([t.foi('ponto'), t.foi('curativo'), t.foi('espetada')], [5, 1, 0]); assert.equal(t.p().ferida.parte, 'pronta'); assert.equal(t.c.q.ferida.parte, 'pronta');
});

test('se o servidor não deixou cortar, a tela volta para o que ele diz', () => {
  const t = mesaDeLonge('corte'), k = () => t.c.q.ferida.corte; t.mouse(...k().linha[0]); t.passa(.5); t.p().ferida.pinca.trava = 5; t.fecha(); t.passa(.12, () => t.mouse(.5, 0)); assert.ok(k().feito > .01, 'aqui parecia que cortava'); t.c.teclas.dirMao = false; t.passa(.6); assert.equal(k().cortando, false); assert.equal(k().feito, 0);
});

test('a bala só sai quando o servidor diz', () => {
  const t = mesaDeLonge(); t.fecha(); let saiu = null; t.passa(PINCA.sobe + .6, () => { if (saiu === null && t.c.q.ferida.bala === null) saiu = t.p().ferida.bala.fora; }); assert.equal(saiu, true); assert.deepEqual([t.foi('salva'), t.foi('tlim')], [1, 1]);
});

test('a massagem no compasso da tela vale no servidor, mesmo com atraso', () => {
  const { de, passa, p } = turma(2, { atraso: .06 }); p().prazo = 0; p().etapa = 'respiro'; p().prazo = .9999; passa(CORACAO.bipesTortos + .8); const c = de('massagem'); assert.ok(c); let n = null;
  passa(6, () => { const m = c.q.massagem; if (!m || c.q.coracao.estado !== 'parou') return; const k = Math.floor((c.q.tique - m.inicio) / m.periodo); if (n !== null && k > n) c.acao({ a: 'massagem' }); n = k; });
  const b = c.evs.filter(e => e.e === 'massagem'); assert.ok(b.length >= 8, String(b.length)); assert.ok(b.every(e => e.boa), 'todas no tempo');
});

test('cada evento chega uma vez só, na hora em que aparece na tela', () => {
  const { redes, passa, de } = turma(3, { atraso: .05, varia: .05 }); redes.forEach(r => { r.evs.length = 0; }); const m = de('volante'); for (let i = 0; i < 5; i++) { m.acao({ a: 'sirene' }); passa(.4); } passa(.3);
  for (const r of redes) { assert.equal(r.evs.filter(e => e.e === 'sirene').length, 5); assert.ok(r.evs.every(e => e.k === undefined)); }
});

test('quem anda responde na hora', () => { const { redes, passa } = turma(3, { atraso: .08 }), e = redes.find(r => r.q.eu.func === null); const x = e.q.eu.x; e.teclas.anda = -1; passa(.1); assert.ok(e.q.eu.x < x - .1); assert.equal(e.q.eu.pose, 'andar'); passa(.6); e.teclas.anda = 0; passa(.6); const s = redes.find(r => r !== e).q.outros.find(o => o.lugar === e.lugar).x; assert.ok(Math.abs(e.q.eu.x - s) < .06, `${e.q.eu.x} ${s}`); });

test('a conexão cai: tenta em 0,5, 1, 2 e 4 s, volta para o mesmo lugar, e a tela não some', () => {
  const { net, redes: [a, b], passa } = turma(2); const lugar = b.lugar, prof = b.q.eu.prof; net.Soquete.foraDoAr = true; net.Soquete.abertos[1].cai(); passa(.3); assert.equal(b.estado, 'voltando'); assert.ok(b.quadro(net.agora, SOLTO)?.v, 'a última cena fica');
  passa(3); assert.equal(b.estado, 'voltando'); assert.ok(net.Soquete.abertos.length >= 4 && net.Soquete.abertos.length <= 5); assert.deepEqual(a.sala.pausa, [prof]);
  net.Soquete.foraDoAr = false; passa(4.5); assert.equal(b.estado, 'partida'); assert.equal(b.lugar, lugar); assert.equal(b.q.eu.prof, prof); assert.equal(a.sala.pausa, null);
});

test('aba escondida: a função continua com a pessoa, de mãos soltas', () => {
  const { net, redes: [a, b], p } = turma(2), dirige = a.q.eu.func === 'volante' ? a : b, outro = dirige === a ? b : a; dirige.teclas.dir = 1; net.passa(.3, t => { a.quadro(t, a.teclas); b.quadro(t, b.teclas); });
  net.passa(6, t => { outro.q = outro.quadro(t, outro.teclas).v; }); // sem quadros, como o navegador faz com a aba escondida
  assert.equal(p().gente.find(g => g.lugar === dirige.lugar).func, 'volante'); assert.equal(p().van.dir, 0); assert.equal(outro.q.outros[0].ligado, true); assert.equal(dirige.estado, 'partida');
});

test('conexão que emudeceu sem avisar: em 6 s liga de novo, no mesmo lugar', () => {
  const { net, redes: [, b], passa } = turma(3), velho = net.Soquete.abertos[1], { lugar } = b; velho.send = () => {}; velho.onmessage = null; const n = net.Soquete.abertos.length; passa(5); assert.equal(net.Soquete.abertos.length, n); passa(3.5); assert.equal(net.Soquete.abertos.length, n + 1); assert.deepEqual([b.estado, b.lugar], ['partida', lugar]);
});

test('na pausa o compasso da massagem também espera, e continua certo quando alguém volta', () => {
  const { redes, de, passa, p } = turma(2, { atraso: .06 }); p().etapa = 'respiro'; p().prazo = .9999; passa(CORACAO.bipesTortos + .8); const c = de('massagem'), outro = redes.find(r => r !== c), { guarda } = outro, codigo = c.sala.codigo;
  outro.sai(); passa(.5); assert.equal(c.sala.pausa.length, 1); const { tique } = c.q; passa(6); assert.ok(c.q.tique - tique < 5, `andou ${c.q.tique - tique} tiques parado`);
  outro.guarda = guarda; outro.entra(codigo); passa(1); assert.equal(c.sala.pausa, null); assert.ok(Math.abs(c.q.tique - p().tique) < 8, `${c.q.tique} ${p().tique}`);
  c.evs.length = 0; let n = null; passa(4, () => { const m = c.q.massagem; if (!m || c.q.coracao.estado !== 'parou') return; const k = Math.floor((c.q.tique - m.inicio) / m.periodo); if (n !== null && k > n) c.acao({ a: 'massagem' }); n = k; });
  const b = c.evs.filter(e => e.e === 'massagem'); assert.ok(b.length >= 5 && b.every(e => e.boa), JSON.stringify(b));
});

test('na pausa a tela fica parada; quando volta, tudo segue sem salto', () => {
  const { net, redes, passa, p } = turma(3, { atraso: .05 }), m = redes.find(r => r.q.eu.func === 'volante'), fora = redes.filter(r => r !== m); passa(.5);
  const guardas = fora.map(r => r.guarda), codigo = m.sala.codigo; fora.forEach(r => r.sai()); passa(.4); assert.equal(m.sala.pausa.length, 2); const { tique } = m.q, z = m.q.rua.z; passa(2); assert.ok(m.q.tique - tique < 8 && m.q.rua.z - z < 4);
  const c = criaRede({ Soquete: net.Soquete, guarda: guardas[0], relogio: net.relogio, agora: () => net.agora, endereco: { origin: 'http://jogo.test', hostname: 'jogo.test', host: 'jogo.test', protocol: 'http:' } }); c.entra(codigo); let zz = m.q.rua.z; const dz = [];
  passa(2, () => { dz.push(m.q.rua.z - zz); zz = m.q.rua.z; }); assert.equal(m.sala.pausa, null); assert.ok(Math.min(...dz) >= -.02 && Math.max(...dz) < .9, `${Math.min(...dz)} ${Math.max(...dz)}`); assert.ok(Math.abs(m.q.rua.x - p().van.x) < .1);
});

test('fechar a aba e abrir o mesmo link devolve o lugar; a chave fica guardada por sala', () => {
  const { net, redes: [a, b], passa } = turma(3); net.Soquete.abertos[1].cai(); b.sai();
  const c = criaRede({ Soquete: net.Soquete, guarda: b.guarda, relogio: net.relogio, agora: () => net.agora, endereco: { origin: 'http://jogo.test', hostname: 'jogo.test', host: 'jogo.test', protocol: 'http:' } }); c.entra(a.sala.codigo); passa(.5); assert.equal(c.lugar, 1); assert.equal(c.estado, 'partida');
});

test('sala cheia e código errado', () => { const { net, redes: [a], passa } = turma(3), nova = () => criaRede({ Soquete: net.Soquete, guarda: guardaDeMentira(), relogio: net.relogio, agora: () => net.agora, endereco: { origin: 'http://localhost:3000', hostname: 'localhost', host: 'localhost:3000', protocol: 'http:' } }), d = nova(), e = nova(); d.entra(a.sala.codigo); e.entra('ABC1D23'); passa(.4); assert.equal(d.estado, 'cheia'); assert.equal(e.estado, 'naoexiste'); passa(6); assert.equal(d.estado, 'cheia', 'não fica tentando'); const f = nova(); f.entra(); passa(.4); assert.equal(f.sala.soLocal, true); });

test('avisa quando algo muda, e o nível da voz vai junto com as teclas', () => { const { redes, passa } = turma(2); let n = 0; redes[0].aoMudar(() => { n++; }); redes[1].nivel = 3; passa(.4); assert.equal(redes[0].q.outros[0].nivel, 3); redes[1].sai(); passa(.3); assert.ok(n >= 1); assert.equal(redes[1].estado, 'fora'); assert.ok(telaParaFerida); });
