import test from 'node:test';
import assert from 'node:assert/strict';
import { criaEntrada } from '../../publico/entrada.js';

// um navegador de mentira: só o que entrada.js usa
function navegador() {
  const janela = new EventTarget(); janela.document = Object.assign(new EventTarget(), { hidden: false });
  const palco = { getBoundingClientRect: () => ({ left: 100, top: 50, width: 640, height: 360 }), contains: () => true };
  let relogio = 0; janela.performance = { now: () => relogio };
  const manda = (alvo, tipo, d) => { const e = Object.assign(new Event(tipo, { cancelable: true }), d); alvo.dispatchEvent(e); return e; };
  const e = criaEntrada(palco, janela), acoes = []; e.aoAgir(a => acoes.push(a)); e.ativa(true);
  return {
    e, acoes, janela, passa: ms => { relogio += ms; },
    baixa: (code, d) => manda(janela, 'keydown', { code, ...d }), sobe: code => manda(janela, 'keyup', { code }),
    aperta: (button, x = 420, y = 230) => manda(janela, 'mousedown', { button, clientX: x, clientY: y }), larga: button => manda(janela, 'mouseup', { button, clientX: 0, clientY: 0 }),
    move: (clientX, clientY) => manda(janela, 'mousemove', { clientX, clientY }), menu: () => manda(janela, 'contextmenu', {}), foco: () => manda(janela, 'blur', {}),
  };
}
const naFunc = (func, extra = {}) => ({ eu: { func, manual: false, frente: null, ...extra } });

test('setas e letras dirigem ao volante e andam na van, espaço segura, e o último sentido apertado vale', () => {
  const n = navegador(); n.e.segue(naFunc('volante')); n.baixa('ArrowLeft'); n.baixa('ArrowUp'); n.baixa('Space');
  assert.deepEqual(n.e.le(), { dir: -1, acel: 1, anda: 0, segura: true, esq: false, dirMao: false, mira: [640, 360] });
  n.baixa('ArrowRight'); assert.equal(n.e.le().dir, 1); n.sobe('ArrowRight'); assert.equal(n.e.le().dir, -1);
  n.e.segue(naFunc(null)); assert.deepEqual([n.e.le().dir, n.e.le().acel, n.e.le().anda], [0, 0, -1], 'levantou do volante: a mesma tecla anda'); n.baixa('KeyD'); assert.equal(n.e.le().anda, 1);
});

test('ao volante, W A S D dirigem como as setas; noutra função, pedem a quem dirige', () => {
  const n = navegador(); n.e.segue(naFunc('volante')); n.baixa('KeyA'); n.baixa('KeyW');
  assert.deepEqual(n.e.le(), { dir: -1, acel: 1, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] });
  n.baixa('KeyD'); n.baixa('KeyS'); assert.deepEqual([n.e.le().dir, n.e.le().acel], [1, -1], 'vale a última');
  n.baixa('ArrowLeft'); assert.equal(n.e.le().dir, -1, 'letra e seta são a mesma tecla'); n.sobe('ArrowLeft'); assert.equal(n.e.le().dir, 1);
  n.e.solta(); n.e.segue(naFunc('cirurgia')); for (const c of ['KeyA', 'KeyS']) n.baixa(c);
  assert.deepEqual([n.e.le().dir, n.e.le().acel, n.e.le().anda, n.e.le().dirMao], [0, 0, 0, false]); assert.deepEqual(n.acoes, [{ a: 'pede', o: 'esquerda', liga: true }, { a: 'pede', o: 'freia', liga: true }]);
  assert.ok(n.baixa('KeyS', { repeat: true }).defaultPrevented); assert.equal(n.acoes.length, 2);
});

test('pedir dura enquanto a tecla está apertada: letra e seta são o mesmo pedido, e sair do lugar acaba com ele', () => {
  const n = navegador(); n.e.segue(naFunc('arma')); n.baixa('KeyW'); n.baixa('ArrowUp'); n.sobe('KeyW'); assert.deepEqual(n.acoes, [{ a: 'pede', o: 'acelera', liga: true }]);
  n.sobe('ArrowUp'); assert.deepEqual(n.acoes.at(-1), { a: 'pede', o: 'acelera', liga: false });
  n.acoes.length = 0; n.baixa('KeyD'); n.e.segue(naFunc(null)); assert.deepEqual(n.acoes, [{ a: 'pede', o: 'direita', liga: true }, { a: 'pede', o: 'direita', liga: false }]); assert.equal(n.e.le().anda, 1);
  n.acoes.length = 0; n.sobe('KeyD'); n.baixa('KeyF'); n.foco(); assert.deepEqual(n.acoes, [{ a: 'pede', o: 'luz', liga: true }, { a: 'pede', o: 'luz', liga: false }], 'F pede luz também andando; perder o foco solta');
});

test('na arma, o botão esquerdo atira', () => { const n = navegador(); n.e.segue(naFunc('arma')); n.aperta(0); n.aperta(2); assert.deepEqual(n.acoes, [{ a: 'tiro' }]); });

test('sozinho, o botão direito na caixinha pergunta o número, e um clique no tablet responde', () => {
  const n = navegador(), so = (func, extra) => ({ ...naFunc(func, extra), missao: { solo: true } });
  n.e.segue(so('caixinha')); n.aperta(2); n.aperta(0); assert.deepEqual(n.acoes, [{ a: 'pergunta', p: [640, 360] }, { a: 'aperta', p: [640, 360] }]); n.larga(0); n.larga(2);
  n.acoes.length = 0; n.e.segue(so(null, { manual: true })); n.aperta(0); assert.deepEqual(n.acoes, [{ a: 'responde', p: [640, 360] }]);
  n.larga(0); n.acoes.length = 0; n.e.segue(naFunc(null, { manual: true })); n.aperta(0); assert.deepEqual(n.acoes, [], 'com gente de verdade, quem lê fala');
});

test('no treino, a mão esquerda dirige e a direita opera: W A S D são sempre a van, e só o mouse são as mãos', () => {
  const n = navegador(); n.e.treino(true); n.e.segue(naFunc('cirurgia')); for (const c of ['KeyQ', 'KeyW', 'KeyA']) n.baixa(c);
  assert.deepEqual(n.e.le(), { dir: -1, acel: 1, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] });
  assert.deepEqual(n.acoes, [], 'W não fecha a pinça'); n.aperta(2); assert.deepEqual(n.acoes, [{ a: 'fecha' }]); assert.equal(n.e.le().dirMao, true);
  n.e.ativa(false); n.e.ativa(true); n.e.segue(naFunc(null)); n.baixa('KeyQ'); n.baixa('KeyA'); assert.deepEqual([n.e.le().dir, n.e.le().anda, n.e.le().esq], [0, -1, true], 'saiu do treino: volta a ser como na fuga');
});

test('o mouse é lido em 1280 x 720 dentro do palco, e cada botão é uma mão; Q e R também', () => {
  const n = navegador(); n.move(420, 230); assert.deepEqual(n.e.le().mira, [640, 360]);
  n.move(100, 50); assert.deepEqual(n.e.le().mira, [0, 0]); n.move(0, 9999); assert.deepEqual(n.e.le().mira, [0, 720], 'fora do palco fica na beira');
  n.aperta(0); n.aperta(2); assert.deepEqual([n.e.le().esq, n.e.le().dirMao], [true, true]); n.larga(0); n.larga(2); assert.deepEqual([n.e.le().esq, n.e.le().dirMao], [false, false]);
  n.baixa('KeyQ'); n.baixa('KeyR'); assert.deepEqual([n.e.le().esq, n.e.le().dirMao], [true, true]);
});

test('perder o foco ou esconder a aba solta tudo', () => {
  const n = navegador(); n.e.segue(naFunc('volante')); n.baixa('ArrowLeft'); n.aperta(0); n.foco(); assert.deepEqual([n.e.le().dir, n.e.le().esq], [0, false]);
  n.baixa('Space'); n.janela.document.hidden = true; n.janela.document.dispatchEvent(new Event('visibilitychange')); assert.equal(n.e.le().segura, false);
});

test('espaço, setas e Tab não rolam a página durante a partida, e o botão direito não abre menu', () => {
  const n = navegador(); for (const c of ['Space', 'ArrowUp', 'Tab']) assert.ok(n.baixa(c).defaultPrevented, c);
  assert.ok(n.menu().defaultPrevented); assert.ok(!n.baixa('F5').defaultPrevented); assert.ok(!n.baixa('KeyR', { ctrlKey: true }).defaultPrevented);
  n.e.ativa(false); assert.ok(!n.baixa('Space').defaultPrevented); assert.ok(!n.menu().defaultPrevented); assert.equal(n.e.le().segura, false);
});

test('E usa e sai conforme a visão, uma vez por aperto', () => {
  const n = navegador(); n.e.segue(naFunc(null)); n.baixa('KeyE'); n.baixa('KeyE', { repeat: true }); assert.deepEqual(n.acoes, [{ a: 'usa' }]);
  n.sobe('KeyE'); n.e.segue(naFunc('volante')); n.baixa('KeyE'); assert.deepEqual(n.acoes[1], { a: 'sai' });
});

test('num lugar que pode ser esconderijo, segurar E procura, e um toque usa ao soltar', () => {
  const n = navegador(); n.e.segue(naFunc(null, { frente: { nome: 'mala', procura: true } }));
  n.baixa('KeyE'); n.passa(200); n.sobe('KeyE'); assert.deepEqual(n.acoes, [{ a: 'procura', liga: true }, { a: 'procura', liga: false }, { a: 'usa' }]);
  n.acoes.length = 0; n.baixa('KeyE'); n.passa(900); n.sobe('KeyE'); assert.deepEqual(n.acoes, [{ a: 'procura', liga: true }, { a: 'procura', liga: false }], 'segurou: era para procurar');
  n.acoes.length = 0; n.e.segue(naFunc(null, { frente: { nome: null, procura: true } })); n.baixa('KeyE'); n.sobe('KeyE'); assert.ok(!n.acoes.some(a => a.a === 'usa'));
});

test('as teclas do painel só valem ao volante', () => {
  const n = navegador(); n.e.segue(naFunc(null)); for (const c of ['KeyG', 'KeyZ', 'KeyX']) n.baixa(c); assert.deepEqual(n.acoes, []);
  for (const c of ['KeyF', 'KeyG', 'KeyZ', 'KeyX']) n.sobe(c);
  n.e.segue(naFunc('volante')); for (const c of ['KeyF', 'KeyG', 'KeyZ', 'KeyX', 'KeyV', 'KeyM']) n.baixa(c);
  assert.deepEqual(n.acoes, [{ a: 'farol' }, { a: 'sirene' }, { a: 'seta', lado: -1 }, { a: 'seta', lado: 1 }, { a: 'janela' }, { a: 'manual' }]);
});

test('os botões agem conforme a função: fecha a pinça, aperta o botão, faz a massagem', () => {
  const n = navegador(); n.e.segue(naFunc('cirurgia')); n.aperta(0); n.aperta(2); assert.deepEqual(n.acoes, [{ a: 'fecha' }]);
  n.larga(0); n.larga(2); n.acoes.length = 0; n.e.segue(naFunc('caixinha')); n.aperta(0); n.larga(0); n.aperta(2); assert.deepEqual(n.acoes, [{ a: 'aperta', p: [640, 360] }, { a: 'aperta', p: [640, 360] }]);
  n.larga(2); n.acoes.length = 0; n.e.segue(naFunc('massagem')); n.aperta(0); n.aperta(2); assert.deepEqual(n.acoes, [{ a: 'massagem' }]);
  n.larga(0); n.larga(2); n.acoes.length = 0; n.e.segue(naFunc('cirurgia', { manual: true })); n.aperta(2); assert.deepEqual(n.acoes, [], 'com o tablet na mão a pinça não fecha');
});

test('clicar num botão da interface não mexe as mãos', () => {
  const n = navegador(); const alvo = { closest: s => s.includes('button') ? {} : null };
  const e = Object.assign(new Event('mousedown'), { button: 0, clientX: 200, clientY: 200 }); Object.defineProperty(e, 'target', { value: alvo }); n.janela.dispatchEvent(e);
  assert.equal(n.e.le().esq, false);
});

test('aoTeclar avisa a interface mesmo fora da partida', () => {
  const n = navegador(), t = []; n.e.aoTeclar(c => t.push(c)); n.e.ativa(false); n.baixa('Enter'); assert.deepEqual(t, ['Enter']);
});
