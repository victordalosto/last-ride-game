// Joga o modo de dois com teclado e mouse de verdade: corta pela linha, risca de proposito, tenta pegar a bala fora do circulo,
// traz ela para dentro com o volante, puxa segurando a mao contra a van, costura, e joga de novo. Sai com erro se algo falhar.
// uso: node testes/navegador/treino.mjs [--placa] [--semente=11]     --placa: desenha com a placa de video. Capturas em testes/saida/treino-*.png
import path from 'node:path'; import assert from 'node:assert/strict';
import { abreChrome, abreJogo, vigia, SAIDA } from './chrome.mjs';
import { feridaParaTela, noAnel, naVista } from '../../regras/bala.js';
import { pontoEm } from '../../regras/corte.js';
import { PINCA, RUA, LAMINA, ANEL, COSTURA, SANGUE } from '../../regras/numeros.js';

const notebook = !process.argv.includes('--placa'), semente = +(process.argv.find(a => a.startsWith('--semente='))?.split('=')[1] ?? 11);
const jogo = await abreJogo(), nav = await abreChrome({ notebook }), pg = await nav.newPage(), erros = vigia(pg);
const dorme = ms => new Promise(r => setTimeout(r, ms)), foto = n => pg.screenshot({ path: path.join(SAIDA, `treino-${n}.png`) });
const ve = () => pg.evaluate(() => {
  const q = window.__uc.v();
  if (!q) return null;
  const { ferida: F, treino: T, amigo, van } = q.ferida.v, { x, z, v, dir, carros } = q.volante.v.rua;
  return { F, T, forca: van.forca, rosto: amigo.rosto, R: { x, z, v, dir, carros: carros.map(c => ({ x: c.x, z: c.z, v: c.v })) } };
});
/** Espera isto aparecer. Se a pagina deu erro, desiste na hora. */
async function aparece(sel, ms) { for (const fim = Date.now() + ms; !await pg.$(sel); await dorme(100)) if (erros.length || Date.now() > fim) throw new Error('nao apareceu: ' + sel); }
const dicas = () => pg.$$eval('.dica:not(.some)', L => L.map(d => d.dataset.dica));

// quanto de latao aparece perto de onde a bala esta. O numero pode estar certo e o desenho nao
async function dourado() {
  const { bala } = (await ve()).F, [x, y] = feridaParaTela([bala.u, bala.w]), png = await pg.screenshot({ encoding: 'base64', clip: { x: x + 320 - 60, y: y - 60, width: 120, height: 120 } });
  return pg.evaluate(async b => {
    const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(im.width, im.height).getContext('2d'); c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, im.width, im.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 85 && d[i + 2] < .58 * d[i] && d[i + 1] - d[i + 2] > .46 * (d[i] - d[i + 2])) n++; // latao, e nao pele: o verde fica perto do vermelho, e quase nao ha azul
    return n;
  }, png);
}

// ---------- a mao esquerda: dirige nas letras ----------
const apertadas = new Set(), TECLA = { dir: { '-1': 'KeyA', 1: 'KeyD' }, acel: { '-1': 'KeyS', 1: 'KeyW' } };
async function teclas(quero) {
  const novas = new Set(Object.entries(quero).filter(([, v]) => v).map(([eixo, v]) => TECLA[eixo][v]));
  for (const t of [...apertadas]) if (!novas.has(t)) { apertadas.delete(t); await pg.keyboard.up(t); }
  for (const t of novas) if (!apertadas.has(t)) { apertadas.add(t); await pg.keyboard.down(t); }
}
let faixa = 0;
// Vira seco so quando a bala pede. Para desviar e voltar a faixa, vai de toque em toque, e so freia no aperto: assim nao joga a bala
// de volta. quero: o que a bala pede
function volante({ R }, quero = {}) {
  const naFaixa = (x, folga) => R.carros.filter(c => Math.abs(c.x - x) < folga), livre = x => !naFaixa(x, 2.3).some(c => c.z - R.z > -11 && c.z - R.z < 30),
    espacoEm = x => Math.min(90, ...naFaixa(x, 2.3).filter(c => c.z > R.z).map(c => c.z - R.z)) - 7 * Math.abs(x - R.x),
    maisLivre = L => L.filter(livre).sort((a, b) => espacoEm(b) - espacoEm(a))[0],
    frente = naFaixa(R.x, 2.1).filter(c => c.z > R.z).map(c => ({ m: c.z - R.z, chega: R.v - c.v })),
    bate = frente.some(({ m, chega }) => m < 13 || m - 8 < 2.2 * chega), aperto = frente.some(({ m, chega }) => m < 8 || m - 6.5 < chega),
    acel = aperto ? -1 : bate ? 0 : quero.acel ?? 0, espaco = quero.dir > 0 ? RUA.pista[1] - 1.2 - R.x : R.x - RUA.pista[0] - 1.2;
  if (quero.dir && espaco > .4 && livre(R.x + quero.dir * Math.min(2.4, espaco))) {
    faixa = [...RUA.faixas].sort((a, b) => Math.abs(a - R.x) - Math.abs(b - R.x))[0];
    return teclas({ dir: quero.dir, acel: aperto ? -1 : 0 });
  }
  if (Math.abs(R.x - faixa) < .6) { // na ponta da rua, abre para o outro lado, para depois ter onde virar
    if (quero.dir) faixa = maisLivre(RUA.faixas.filter(f => (R.x - f) * quero.dir > 1.2)) ?? faixa;
    else if (bate) faixa = maisLivre(RUA.faixas) ?? faixa;
  }
  const falta = faixa - R.x, cabe = Math.abs(R.dir) < (bate ? 1 : 4 / R.v) || R.dir * falta < 0;
  return teclas({ dir: Math.abs(falta) > .4 && cabe ? Math.sign(falta) : 0, acel });
}
// ---------- a mao direita, no mouse ----------
const mouseEm = (u, w) => { const [x, y] = feridaParaTela([u, w]); return pg.mouse.move(x + 320, y); };
const botoes = {}, botao = button => async liga => { if (!!botoes[button] !== liga) { botoes[button] = liga; await pg.mouse[liga ? 'down' : 'up']({ button }); } }, direito = botao('right'), esquerdo = botao('left');
// com a bala presa: aponta para o outro lado da forca, e corrige o que ainda sobrou
const segura = ({ F, forca: [Fu, Fw] }) => mouseEm(ANEL.u - .75 * PINCA.puxa * Fu - .5 * (F.pinca.u - ANEL.u), ANEL.w - .75 * PINCA.puxa * PINCA.comprido * Fw - .5 * (F.pinca.w - ANEL.w));
// a lamina: um pouco adiante na linha, contra o empurrao da van
const naLinha = ({ F: { corte: C }, forca: [, Fw] }) => { const [u, w] = pontoEm(C.linha, C.feito + (C.cortando ? .05 : 0)); return mouseEm(u, w - (C.cortando ? LAMINA.puxa * Fw : 0)); };
// freia de verdade: espera a van embalar, porque quase parada ela nao empurra mais nada
let freando = false;
const freia = R => { if (R.v > 14) freando = true; if (R.v < 5) freando = false; return freando ? { acel: -1 } : {}; };
// o que quem opera pediria a quem dirige agora, para a bala vir para o circulo
const pede = (B, R) => noAnel([B.u, B.w]) ? null : Math.abs(B.u) > .42 ? { dir: -Math.sign(B.u) } : B.w < 0 ? freia(R) : { acel: 1 };

// joga ate acontecer. pensa(v) faz a mao direita e devolve o que pedir ao volante
async function joga(o, quando, pensa = () => ({}), limite = 40000) {
  for (const fim = Date.now() + limite; Date.now() < fim;) {
    const v = await ve();
    if (!v) { await dorme(12); continue; }
    if (quando(v)) return v;
    await volante(v, await pensa(v) ?? {});
  }
  throw new Error('nao aconteceu: ' + o + ' ' + JSON.stringify(await ve()));
}
const espera = ms => { const fim = Date.now() + ms; return joga('esperar', () => Date.now() > fim); };
/** Aperta a gaze ate o sangue baixar. */
async function limpa() { await direito(false); await esquerdo(true); const v = await joga('a gaze baixar o sangue', v => v.F.sangue < .14); await esquerdo(false); return v; }

/** Corta ate esta parte da linha, limpando quando o sangue tapa. */
async function corta(ate) {
  for (;;) {
    let v = await joga('encostar na marca', v => v.F.sangue > SANGUE.cobre - .05 || v.F.pinca.fora <= 0 && !v.F.pinca.levantada && Math.hypot(...naMarca(v.F)) < LAMINA.encosta * .6, naLinha);
    if (v.F.sangue > SANGUE.cobre - .05) { await limpa(); continue; }
    await direito(true);
    v = await joga('cortar', v => v.F.parte !== 'corte' || v.F.corte.feito >= ate || v.F.sangue > SANGUE.cobre - .05 || v.F.dor > .9, naLinha);
    if (v.F.parte !== 'corte' || v.F.corte.feito >= ate) return v;
    await direito(false); if (v.F.dor > .9) await espera(LAMINA.fora * 1000);
  }
}
const naMarca = F => { const [u, w] = pontoEm(F.corte.linha, F.corte.feito), d = naVista(F.pinca.u - u, F.pinca.w - w); return [d, 0]; };

/** Espera a bala entrar no circulo e fecha a pinca nela. */
async function pega() {
  for (const fim = Date.now() + 60000; Date.now() < fim;) {
    let v = await ve(); if (v.F.sangue > .3) await limpa();
    v = await joga('a bala entrar no circulo', ({ F }) => F.anel.dentro && F.pinca.fora <= 0 && naVista(F.bala.u - F.pinca.u, F.bala.w - F.pinca.w) < .1, async ({ F, R }) => { await mouseEm(F.bala.u, F.bala.w); return pede(F.bala, R) ?? {}; }, 60000);
    await direito(true); await dorme(60); const d = await ve(); if (d.F.bala?.presa) return d;
    await direito(false); await espera(300);
  }
  throw new Error('nao pegou a bala em 60 segundos');
}

try {
  await pg.goto(`${jogo.url}/?semente=${semente}&qualidade=${notebook ? 'baixa' : 'alta'}`);
  await pg.waitForSelector('[data-a=treinar]'); await dorme(1000); await foto('0-entrada');
  await pg.click('[data-a=treinar]'); await aparece('.placar', 30000); await mouseEm(.5, .9);

  // cortar
  let v = await joga('comecar cortando', v => v.F.parte === 'corte'); await dorme(500); await foto('1-corte');
  assert.equal(v.T.rodada, 1); assert.equal(v.F.bala, null, 'com a pele fechada, nao se sabe da bala'); assert.ok((await dicas()).includes('corta'), 'a dica manda cortar pela linha');
  // as teclas da fuga nao fazem nada aqui: ninguem sai da ferida, nem abre o manual
  for (const t of ['KeyE', 'KeyM', 'KeyV', 'KeyF', 'KeyG', 'KeyE']) { await pg.keyboard.press(t); await dorme(60); } v = await ve(); assert.ok(v.F && v.F.parte === 'corte', 'apertar E nao tira ninguem do lugar');
  v = await corta(.4); await foto('2-cortando'); assert.ok(v.F.corte.feito >= .4 && v.F.dor === 0, 'a pele abre atras da lamina');
  assert.ok((await dicas()).includes('traz-reto'), 'quem dirige le que agora quer reta');
  const [mu, mw] = pontoEm(v.F.corte.linha, v.F.corte.feito); v = await joga('riscar a pele', v => v.F.dor > .5, () => mouseEm(mu, mw + .9), 6000); await dorme(120); await foto('3-riscou');
  assert.equal(v.rosto, 'dor'); assert.ok(v.F.corte.riscos.length, 'o risco fica na pele'); assert.ok((await dicas()).includes('riscou'), 'a dica diz o que houve');
  await direito(false); v = await limpa(); assert.ok(v.F.sangue < .15, 'a gaze limpa'); await espera(300);
  await corta(1); await direito(false); v = await joga('a pele abrir', v => v.F.parte === 'bala', () => mouseEm(.9, 1.2)); await dorme(200); await foto('4-abriu');

  // tirar: fora do circulo nao pega, e a dica diz
  await limpa(); await espera(400); const vista = await dourado(); // a mao com a gaze leva um instante para sair da frente
  assert.ok(vista > 200, `a bala aparece inteira (${vista} pontos)`);
  await joga('chegar nela, ainda fora do circulo', ({ F }) => F.anel.dentro || naVista(F.bala.u - F.pinca.u, F.bala.w - F.pinca.w) < .1, ({ F }) => mouseEm(F.bala.u, F.bala.w), 5000); v = await ve();
  if (!v.F.anel.dentro) { await direito(true); await dorme(150); await foto('5-fora-do-circulo'); assert.ok(!(await ve()).F.bala.presa, 'fora do circulo a pinca nao pega'); assert.ok((await dicas()).includes('vazio'), 'e a dica diz por que'); await direito(false); }
  let pior = 0, salvou = 0, tirou = false;
  for (let i = 0; !tirou; i++) {
    assert.ok(i < 14, 'a bala escapou 14 vezes'); await pega(); if (i === 0) await foto('6-presa');
    if (pior < .3 || !salvou) { // a van puxa a mao; levando o mouse para o outro lado, ela volta. Escapou: tenta de novo, como gente
      const { x } = (await ve()).R, lado = RUA.pista[1] - x > x - RUA.pista[0] ? 1 : -1; // vira para onde ha rua: encostada no meio-fio, a van nao puxa nada
      await mouseEm(ANEL.u, ANEL.w); v = await joga('a van puxar', v => !v.F.bala?.presa || Math.abs(v.F.pinca.u) > .4 || v.F.bala.sobe > .5, () => ({ dir: lado }), 9000);
      if (v.F.bala?.presa && Math.abs(v.F.pinca.u) > pior) { pior = Math.abs(v.F.pinca.u); await foto('7-puxada'); }
      if (v.F.bala?.presa && pior < .3) { await direito(false); await espera(700); continue; } // havia carro do lado e a curva nao coube: solta e tenta de novo
      v = await joga('segurar a mao', v => !v.F.bala?.presa || noAnel([v.F.pinca.u, v.F.pinca.w], -.2), segura, 6000); if (v.F.bala?.presa) salvou++;
    }
    v = await joga('sair ou escapar', v => v.F.parte === 'costura' || !v.F.bala?.presa, segura, 9000); tirou = v.F.parte === 'costura';
    if (!tirou) { await direito(false); await espera(700); }
  }
  assert.ok(pior > .3 && salvou, `a van arrasta a mao (${pior.toFixed(2)} do raio), e com o mouse da para trazer de volta`); await foto('8-tirou');

  // costurar
  await limpa(); await joga('a agulha chegar', v => !v.F.pinca.levantada && v.F.pinca.fora <= 0, () => mouseEm(COSTURA.marcas[0], COSTURA.w)); let fotografou = false;
  for (const fim = Date.now() + 40000; Date.now() < fim;) {
    v = await ve(); if (v.T.tirou) break; if (v.F.sangue > SANGUE.cobre - .05) { await limpa(); continue; }
    const q = v.F.pontos.find(q => q.feito <= 0); if (!q) { await espera(200); continue; }
    v = await joga('chegar na marca', v => v.T.tirou || v.F.pinca.fora <= 0 && naVista(v.F.pinca.u - q.u, v.F.pinca.w - q.w) < COSTURA.acerta * .6, ({ forca: [Fu, Fw] }) => mouseEm(q.u - COSTURA.puxa * Fu, q.w - COSTURA.puxa * Fw));
    await direito(true); await dorme(90); await direito(false); if (!fotografou) { fotografou = true; await foto('9-costura'); } await joga('a linha passar', v => v.T.tirou || !v.F.pontos.some(q => q.feito > 0 && q.feito < 1), () => ({}), 3000);
  }
  assert.ok(v.T.tirou || (await ve()).T.tirou, 'cinco pontos fecham a ferida'); v = await ve(); await teclas({});
  await aparece('.resultado', 5000); await dorme(400); await foto('10-resultado'); assert.match(await pg.$eval('.resultado h2', e => e.textContent), /^Operado em \d+/);
  const melhor = await pg.evaluate(() => window.__uc.treino.melhor); assert.ok(Math.abs(melhor - v.T.tempo) < .1);

  await pg.keyboard.press('Enter'); v = await joga('comecar a rodada 2', v => v.T.rodada === 2 && !v.T.tirou); assert.equal(v.F.parte, 'corte'); await dorme(400); await foto('11-de-novo');
  await teclas({}); await pg.evaluate(() => document.querySelector('.sair').click()); await pg.waitForSelector('[data-a=treinar]'); assert.deepEqual(erros, [], 'nada no console');
  console.log(`treino: cortou, riscou, abriu, tirou e costurou em ${melhor.toFixed(1)} s. A bala tem ${vista} pontos dourados, a van arrastou a mao a ${pior.toFixed(2)} do raio e o mouse trouxe de volta. Jogou de novo e saiu.`);
} catch (e) { await foto('erro'); console.error(e.message.slice(0, 900), erros.slice(0, 3)); process.exitCode = 1; } finally {
  await nav.close(); await jogo.fecha();
}
