import test from 'node:test';
import assert from 'node:assert/strict';
import { REDE } from '../../regras/numeros.js';
import { predio } from '../apoio/conexao.js';

test('quem cria a sala recebe um código com cara de placa, e quem abre o link entra na mesma', () => {
  const t = predio(), a = t.abre().entra(), b = t.abre().entra(a.sala);
  assert.match(a.sala, /^[A-Z]{3}\d[A-Z]\d\d$/); assert.equal(b.sala, a.sala); assert.deepEqual([a.lugar, b.lugar], [0, 1]); assert.match(a.chaves[0], /^[0-9a-f]{32}$/); assert.notEqual(a.chaves[0], b.chaves[0]);
  const s = a.ultima('sala'); assert.equal(s.codigo, a.sala); assert.equal(s.gente.length, 2); assert.ok(!JSON.stringify(s).includes(b.chaves[0]), 'a chave dos outros não sai');
  assert.notEqual(new Set(s.gente.map(g => g.prof)).size, 1, 'profissões diferentes');
});

test('a quarta pessoa vê a sala cheia; código errado é avisado', () => {
  const t = predio(), [a] = t.turma(3, false), d = t.abre().entra(a.sala); assert.ok(d.ultima('cheia')); assert.equal(d.lugar, undefined);
  assert.ok(t.abre().entra('ZZZ9Z99').ultima('naoexiste')); assert.ok(t.abre().entra('../../x').ultima('naoexiste'));
});

test('enquanto o jogo carrega no computador de alguém, a fuga não começa. Mas não espera para sempre', () => {
  const t = predio(), [a, b] = t.turma(2, false), falta = () => a.ultima('sala').falta; assert.equal(falta(), null); b.manda({ t: 'carga', pronta: false }); assert.deepEqual(falta(), { gente: 0, grito: [], carga: [1] });
  a.manda({ t: 'comeca' }); t.passa(.2); assert.equal(a.ultima('sala').jogando, false); b.manda({ t: 'carga', pronta: true }); assert.equal(falta(), null);
  b.manda({ t: 'carga', pronta: false }); t.passa(REDE.carrega - 1); assert.deepEqual(falta().carga, [1]); t.passa(2); assert.equal(falta(), null); a.manda({ t: 'comeca' }); t.passa(.2); assert.equal(a.ultima('sala').jogando, true);
  const [c, d] = t.turma(2, false); d.manda({ t: 'carga', pronta: false }); d.cai(); t.abre().entra(c.sala).pronto(); assert.equal(c.ultima('sala').falta, null, 'quem saiu não segura ninguém');
});

test('com um só, diz o que falta; com dois prontos, começa', () => {
  const t = predio(), a = t.abre().entra(); assert.deepEqual(a.ultima('sala').falta, { gente: 1, grito: [0], carga: [] }); a.pronto(); assert.deepEqual(a.ultima('sala').falta, { gente: 1, grito: [], carga: [] });
  a.manda({ t: 'comeca' }); t.passa(.2); assert.equal(a.ultima('f'), undefined);
  const b = t.abre().entra(a.sala); assert.deepEqual(a.ultima('sala').falta, { gente: 0, grito: [1], carga: [] }); a.manda({ t: 'comeca' }); assert.equal(a.ultima('sala').jogando, false);
  b.pronto(); assert.equal(a.ultima('sala').falta, null); b.manda({ t: 'comeca' }); t.passa(.2); assert.equal(a.ultima('sala').jogando, true); assert.ok(a.ultima('f') && b.ultima('f'));
});

test('o "segura!" fraco não vale, e sem microfone vale', () => {
  const t = predio(), a = t.abre().entra(); a.manda({ t: 'pronto', mic: true, piso: -40, grito: -30 }); assert.equal(a.ultima('sala').gente[0].pronto, false);
  a.manda({ t: 'pronto', mic: true, piso: -50, grito: -12 }); assert.deepEqual([a.ultima('sala').gente[0].pronto, a.ultima('sala').gente[0].mic], [true, true]);
  const b = t.abre().entra(a.sala).pronto(); assert.deepEqual([b.ultima('sala').gente[1].pronto, b.ultima('sala').gente[1].mic], [true, false]);
});

test('trocar de profissão: a livre, ou a de quem ainda não está pronto', () => {
  const t = predio(), a = t.abre().entra(), b = t.abre().entra(a.sala), de = (c, l) => c.ultima('sala').gente[l].prof;
  const livre = ['moto', 'cir', 'ati'].find(p => p !== de(a, 0) && p !== de(a, 1)); a.manda({ t: 'prof', p: livre }); assert.equal(de(b, 0), livre);
  const minha = de(a, 0), dela = de(a, 1); a.manda({ t: 'prof', p: dela }); assert.deepEqual([de(a, 0), de(a, 1)], [dela, minha], 'trocaram');
  b.pronto(); a.manda({ t: 'prof', p: minha }); assert.deepEqual([de(a, 0), de(a, 1)], [dela, minha], 'quem está pronto não perde a sua');
});

test('fotos: 20 por segundo, só com a visão de cada um, com os eventos uma vez só', () => {
  const t = predio(), [a, b, c] = t.turma(3); [a, b, c].forEach(x => x.limpa()); t.passa(1);
  const n = a.quais('f').length; assert.ok(n >= 19 && n <= 21, String(n));
  const moto = [a, b, c].find(x => x.v().eu.func === 'volante'), cir = [a, b, c].find(x => x.v().eu.func === 'cirurgia'); assert.ok(moto.v().rua && !moto.v().ferida); assert.ok(cir.v().ferida && !cir.v().rua);
  const k = a.quais('f').map(f => f.k); assert.ok(k.every((x, i) => !i || x > k[i - 1])); assert.ok(Math.abs(k.at(-1) - k[0] - 57) <= 4, 'o tempo da partida anda com o do relógio');
  moto.acao('sirene'); t.passa(.3); for (const x of [a, b, c]) assert.equal(x.quais('f').flatMap(f => f.ev).filter(e => e.e === 'sirene').length, 1);
});

test('as teclas chegam na van, e o último n volta na foto', () => {
  const t = predio(), todos = t.turma(2), moto = todos.find(x => x.v().eu.func === 'volante'); moto.maos.dir = 1; t.passa(.5);
  assert.ok(moto.v().rua.x > .5); assert.ok(moto.n - moto.ultima('f').n <= 3);
});

test('um clique mais curto que um passo não se perde', () => {
  const t = predio(), todos = t.turma(3), cir = todos.find(x => x.v().eu.func === 'cirurgia'); cir.fala = false;
  cir.manda({ t: 'e', ...cir.maos, dirMao: true, n: 9001 }); cir.manda({ t: 'a', a: 'fecha' }); cir.manda({ t: 'e', ...cir.maos, dirMao: false, n: 9002 }); t.passa(.1);
  assert.equal(cir.quais('f').flatMap(f => f.ev).filter(e => e.e === 'vazio' || e.e === 'pegou').length, 1);
});

test('quem cai larga a função, o jogo segue com os outros, e volta pelo mesmo link para o mesmo lugar', () => {
  const t = predio(), todos = t.turma(3), b = todos.find(x => x.v().eu.func === 'cirurgia'), [a, c] = todos.filter(x => x !== b), { prof } = b.v().eu; b.cai(); t.passa(.3);
  assert.equal(a.v().outros.find(o => o.lugar === b.lugar).ligado, false); assert.equal(a.ultima('sala').pausa, null);
  const volta = t.abre(); volta.entra(a.sala, b.chaves); t.passa(.2); assert.equal(volta.lugar, b.lugar); assert.equal(volta.v().eu.prof, prof); assert.equal(volta.v().eu.func, 'cirurgia', 'e retoma a função, que ninguém pegou'); assert.equal(a.v().outros.find(o => o.lugar === b.lugar).ligado, true); assert.ok(c.v());
});

test('com um só ligado a partida pausa e diz quem falta; quando alguém volta, segue', () => {
  const t = predio(), [a, b] = t.turma(2), prof = b.v().eu.prof; b.cai(); t.passa(.1); assert.deepEqual(a.ultima('sala').pausa, [prof]); assert.deepEqual(a.ultima('pausa').quem, [prof]);
  const k = a.ultima('f').k; t.passa(3); assert.equal(a.ultima('f').k, k, 'o tempo para');
  const volta = t.abre(); volta.entra(a.sala, b.chaves); t.passa(.5); assert.equal(a.ultima('sala').pausa, null); assert.ok(a.ultima('f').k > k);
});

test('chave de lugar vivo não toma o lugar: duas abas do mesmo navegador jogam juntas', () => {
  const t = predio(), a = t.abre().entra(), b = t.abre(); b.entra(a.sala, a.chaves); assert.equal(b.lugar, 1); assert.ok(!a.fechada);
  const c = t.abre(); c.entra(a.sala, ['0'.repeat(32)]); assert.equal(c.lugar, 2, 'chave errada vira lugar novo');
});

test('sem notícia por 2,5 s, a chave certa retoma o lugar, e a conexão velha é fechada', () => {
  const t = predio(), [a, b] = t.turma(3); b.fala = false; t.passa(1); const cedo = t.abre(); cedo.entra(a.sala, b.chaves); assert.ok(cedo.ultima('cheia'), 'ainda pode estar vivo');
  t.passa(1.7); const volta = t.abre(); volta.entra(a.sala, b.chaves); assert.equal(volta.lugar, b.lugar); assert.ok(b.fechada);
  t.salas.caiu(b.con); t.passa(.2); assert.equal(a.v().outros.find(o => o.lugar === b.lugar).ligado, true, 'a despedida da conexão velha não derruba quem voltou');
});

test('a mesma página que perdeu a conexão volta para o seu lugar sem esperar a velha morrer', () => {
  const t = predio(), [a, b] = t.turma(2), velha = b.con; const volta = t.abre(); volta.manda({ t: 'entra', sala: a.sala, chaves: b.chaves, minha: b.chaves[0] }); assert.equal(volta.ultima('entrou').lugar, b.lugar); assert.ok(b.fechada);
  t.salas.caiu(velha); t.passa(.1); assert.equal(a.v().outros[0].ligado, true); assert.equal(a.v().outros.length, 1);
  const outra = t.abre(); outra.manda({ t: 'entra', sala: a.sala, chaves: [], minha: 'f'.repeat(32) }); assert.equal(outra.ultima('entrou').lugar, 2, 'chave que não existe é só mais uma pessoa');
});

test('na sala e na pausa, o servidor ainda dá notícia de vez em quando', () => { const t = predio(), [a, b] = t.turma(2, false); a.limpa(); t.passa(10); const n = a.quais('oi').length; assert.ok(n >= 4 && n <= 6, String(n)); a.manda({ t: 'comeca' }); t.passa(1); b.cai(); a.limpa(); t.passa(5); assert.ok(a.quais('oi').length >= 2); });

test('quem fica mudo não segura o acelerador para sempre: sem notícia, as mãos soltam e a função fica livre', () => {
  const t = predio(), todos = t.turma(3), moto = todos.find(x => x.v().eu.func === 'volante'), outro = todos.find(x => x !== moto); moto.maos.dir = -1; t.passa(.1); moto.fala = false; t.passa(3);
  assert.equal(outro.v().outros.find(o => o.lugar === moto.lugar).ligado, false); assert.equal(outro.v().outros.find(o => o.lugar === moto.lugar).func, null);
  moto.fala = true; t.passa(.3); assert.equal(outro.v().outros.find(o => o.lugar === moto.lugar).ligado, true, 'voltou a dar notícia'); assert.equal(outro.v().outros.find(o => o.lugar === moto.lugar).func, 'volante', 'e está no volante de novo');
});

test('quem chega com a fuga andando espera na sala e entra na próxima', () => {
  const t = predio(), [a, b] = t.turma(2), c = t.abre().entra(a.sala); assert.equal(c.lugar, 2); assert.equal(c.ultima('sala').jogando, true); t.passa(.2); assert.equal(c.ultima('f'), undefined); c.acao('usa'); c.pronto();
  assert.ok(a.v().outros.length === 1); perde(t, a); a.manda({ t: 'denovo' }); b.manda({ t: 'denovo' }); c.manda({ t: 'denovo' }); t.passa(.2); assert.equal(a.v().outros.length, 2); assert.ok(c.v());
});

/** Ninguém toca em nada até o coração parar. */
function perde(t, a) { for (let i = 0; i < 40 && !a.ultima('fim'); i++) t.passa(10); assert.ok(a.ultima('fim'), 'acabou'); }

test('perder: a tela diz o motivo, o registro guarda, e recomeça na mesma sala quando todos os ligados apertam', () => {
  const t = predio(), todos = t.turma(2), [a, b] = todos; perde(t, a);
  const f = a.ultima('fim'); assert.equal(f.ganhou, false); assert.ok(['cerco', 'coracao'].includes(f.motivo)); assert.deepEqual(a.ultima('sala').fim.motivo, f.motivo); assert.equal(a.ultima('sala').jogando, false);
  assert.equal(t.registro.length, 1); assert.deepEqual(Object.keys(t.registro[0]).filter(k => /nome|ip|chave|sala|codigo/i.test(k)), []); assert.equal(t.registro[0].pessoas, 2);
  a.manda({ t: 'denovo' }); t.passa(.2); assert.deepEqual(a.ultima('sala').denovo, [a.lugar]); const n = a.quais('f').length; assert.equal(a.quais('f').length, n);
  b.manda({ t: 'denovo' }); t.passa(.3); assert.equal(a.ultima('sala').fim, null); assert.ok(a.ultima('f').k < 60, 'partida nova'); assert.equal(a.ultima('sala').codigo, a.sala);
});

test('voltar à sala leva todos', () => {
  const t = predio(), [a, b] = t.turma(2); perde(t, a); b.manda({ t: 'sala' }); assert.deepEqual([a.ultima('sala').fim, a.ultima('sala').jogando], [null, false]); a.manda({ t: 'comeca' }); t.passa(.2); assert.ok(a.ultima('f').k < 30);
});

test('no meio da fuga, ninguém recomeça nem volta à sala sozinho', () => { const t = predio(), [a] = t.turma(2); t.passa(2); const k = a.ultima('f').k; a.manda({ t: 'denovo' }); a.manda({ t: 'sala' }); a.manda({ t: 'comeca' }); t.passa(.2); assert.ok(a.ultima('f').k > k); });

test('na pausa, quem ficou pode voltar à sala', () => { const t = predio(), [a, b] = t.turma(2); b.cai(); t.passa(.1); a.manda({ t: 'sala' }); assert.deepEqual([a.ultima('sala').jogando, a.ultima('sala').pausa], [false, null]); });

test('fora da partida, quem saiu há 30 s deixa o lugar', () => {
  const t = predio(), [a, b] = t.turma(3, false); b.cai(); t.passa(5); assert.ok(t.abre().entra(a.sala).ultima('cheia'), 'ainda pode voltar'); t.passa(27); const d = t.abre().entra(a.sala); assert.equal(d.lugar, 1);
});

test('a sala some 10 minutos depois do último sair', () => {
  const t = predio(), [a, b] = t.turma(2); a.cai(); b.cai(); t.passa(590); assert.equal(t.salas.quantas(), 1); t.passa(15); assert.equal(t.salas.quantas(), 0); assert.ok(t.abre().entra(a.sala).ultima('naoexiste'));
});

test('no máximo 50 salas', () => { const t = predio(); for (let i = 0; i < 50; i++) assert.ok(t.abre().entra().sala); const x = t.abre().entra(); assert.ok(x.ultima('cheia')); assert.equal(t.salas.quantas(), 50); });

test('o acerto da voz vai só para quem é, e diz de quem veio; a voz pelo servidor leva o lugar no primeiro byte', () => {
  const t = predio(), [a, b, c] = t.turma(3, false); a.manda({ t: 'sinal', para: 1, d: { sdp: 'oi' } }); assert.deepEqual(b.ultima('sinal'), { t: 'sinal', de: 0, d: { sdp: 'oi' } }); assert.equal(c.ultima('sinal'), undefined);
  t.salas.voz(b.con, Buffer.from([9, 8, 7])); assert.deepEqual([...a.voz[0]], [1, 9, 8, 7]); assert.deepEqual([...c.voz[0]], [1, 9, 8, 7]); assert.equal(b.voz.length, 0);
});

test('mensagem fora de hora, de quem não entrou ou entrando duas vezes, é ignorada', () => {
  const t = predio(), x = t.abre(); for (const m of [{ t: 'e', ...x.maos, n: 1 }, { t: 'a', a: 'usa' }, { t: 'comeca' }, { t: 'prof', p: 'cir' }, { t: 'pronto', mic: false }, { t: 'denovo' }, { t: 'sala' }, { t: 'sinal', para: 0, d: {} }]) assert.doesNotThrow(() => x.manda(m)); assert.doesNotThrow(() => t.salas.voz(x.con, Buffer.from([1])));
  const a = t.abre().entra(), sala = a.sala; a.manda({ t: 'entra', chaves: [] }); assert.equal(a.quais('entrou').length, 1); assert.equal(t.salas.quantas(), 1); assert.ok(sala);
});

test('--ritmo 4 acelera o tempo da partida, e --semente repete a rua', () => {
  const t = predio({ ritmo: 4 }), [a] = t.turma(2); const k = a.ultima('f').k; t.passa(1); assert.ok(Math.abs(a.ultima('f').k - k - 240) <= 14, String(a.ultima('f').k - k));
  const rua = () => { const u = predio({ semente: 77 }), todos = u.turma(2); return JSON.stringify(todos.find(x => x.v().rua).v().rua.curvas); }; assert.equal(rua(), rua());
});

test('um servidor que engasgou não corre atrás de minutos perdidos', () => {
  const t = predio(), [a] = t.turma(2), k = a.ultima('f').k; t.pula(60); t.passa(.1); assert.ok(a.ultima('f').k - k < 30, String(a.ultima('f').k - k));
});
