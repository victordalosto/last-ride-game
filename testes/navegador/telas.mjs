// Fotografa todas as telas com as visoes de exemplo, e confere se a cor e a da imagem aprovada, se o circulo da bala se ve e se o
// caroco dela aparece embaixo da pele. Tres paginas ao mesmo tempo, sem a placa de video.
// uso: node testes/navegador/telas.mjs [parte do nome ...] [--placa] [--grande]     --placa: desenha com ela. --grande: tambem em 1920 x 1080
// Sai em testes/saida/telas/ e, todas juntas, em testes/saida/telas.jpg
import fs from 'node:fs';
import path from 'node:path';
import { KnownDevices } from 'puppeteer-core';
import { abreChrome, abreJogo, vigia, JOGO, SAIDA } from './chrome.mjs';
import { ANEL, BALA } from '../../regras/numeros.js';
import { feridaParaTela } from '../../regras/bala.js';

// nome do arquivo, tela, visao de exemplo, { ev: o que acontece na hora, muda: o que trocar na visao }
const TELAS = [
  ['sala-esperando', 'sala', 'esperando'], ['sala-pronta', 'sala', 'pronta'],
  ['van', 'van', 'vanFalando'], ['van-andando', 'van', 'vanAndando'], ['van-caido', 'van', 'vanCaido', { ev: ['tranco'] }], ['van-todos', 'van', 'vanTodos'],
  ['van-bipe', 'van', 'vanBipe'], ['van-chama', 'van', 'vanChama'], ['van-fogo', 'van', 'vanFogo'], ['van-extintor', 'van', 'vanExtintor'], ['van-apagao', 'van', 'vanApagao'], ['van-noite', 'van', 'vanNoite'], ['van-manual', 'van', 'manual'],
  ['volante', 'volante', 'volante'], ['volante-apagado', 'volante', 'volanteApagado'], ['volante-farol', 'volante', 'volanteFarol'], ['volante-ao-lado', 'volante', 'volanteAoLado'], ['volante-camburao', 'volante', 'volanteCamburao'],
  ['volante-rodou', 'volante', 'volanteRodou'], ['volante-fumaca', 'volante', 'volanteFumaca'], ['volante-apagao', 'volante', 'volanteApagao'], ['volante-beco', 'volante', 'volanteBeco'], ['volante-caminhao', 'volante', 'volanteCaminhao'],
  ['volante-choque', 'volante', 'volanteChoque'], ['volante-manual', 'volante', 'volanteManual'], ['volante-sirene', 'volante', 'volante', { muda: { painel: { sirene: true }, van: { sirene: true } } }],
  ['corte', 'cirurgia', 'corte'], ['corte-andando', 'cirurgia', 'corteAndando'], ['corte-quase', 'cirurgia', 'corteQuaseRisca'], ['corte-riscou', 'cirurgia', 'corteRiscou', { ev: ['espetada'] }], ['corte-abrindo', 'cirurgia', 'corteAbrindo'],
  ['bala', 'cirurgia', 'cirurgia'], ['bala-no-circulo', 'cirurgia', 'cirurgiaAnel'], ['bala-vazio', 'cirurgia', 'cirurgiaVazio', { ev: ['vazio'] }], ['bala-fundo', 'cirurgia', 'cirurgiaEscondida'], ['bala-perto', 'cirurgia', 'cirurgiaPerto'],
  ['bala-esquerda', 'cirurgia', 'cirurgiaEsquerda'], ['bala-direita', 'cirurgia', 'cirurgiaDireita'], ['bala-gaze', 'cirurgia', 'cirurgiaGaze'], ['bala-coberta', 'cirurgia', 'cirurgiaCoberta'], ['bala-presa', 'cirurgia', 'cirurgiaPresa'],
  ['bala-puxada', 'cirurgia', 'cirurgiaPuxada'], ['bala-saindo', 'cirurgia', 'cirurgiaSaindo'], ['bala-dor', 'cirurgia', 'cirurgiaDor', { ev: ['espetada'] }], ['bala-escura', 'cirurgia', 'cirurgiaEscura'], ['bala-ajuda', 'cirurgia', 'cirurgiaAjuda'],
  ['bala-segunda', 'cirurgia', 'cirurgiaSegunda'], ['bala-fumaca', 'cirurgia', 'cirurgiaFumaca'], ['bala-manual', 'cirurgia', 'cirurgiaManual'],
  ['costura', 'cirurgia', 'costura'], ['costura-passando', 'cirurgia', 'costuraPassando'], ['costura-furou', 'cirurgia', 'costuraFurou', { ev: ['espetada'] }], ['costura-pronta', 'cirurgia', 'costuraPronta'],
  ['arma', 'arma', 'arma'], ['arma-tiro', 'arma', 'armaTiro', { ev: ['tiro'] }], ['arma-recarrega', 'arma', 'armaRecarrega'], ['arma-puxada', 'arma', 'armaPuxada'], ['arma-camburao', 'arma', 'armaCamburao'],
  ['fogo-comeco', 'fogo', 'fogoComeco'], ['fogo', 'fogo', 'fogo'], ['fogo-grande', 'fogo', 'fogoGrande'],
  ['caixinha', 'caixinha', 'caixinha'], ...['armario', 'porta', 'banco', 'mapa'].map(onde => ['caixinha-' + onde, 'caixinha', 'caixinha', { muda: { caixa: { onde } } }]), ['caixinha-erro', 'caixinha', 'caixinhaErro'],
  ['porta', 'porta', 'porta'], ...['Longe', 'Mirando', 'Lataria', 'Grudou', 'Passam'].map(o => ['porta-' + o.toLowerCase(), 'porta', 'porta' + o]), ['massagem', 'massagem', 'massagem'], ['massagem-choque', 'massagem', 'massagemChoque'],
  ['fim-ganhou', 'fim', 'ganhou'], ['fim-missao', 'fim', 'missao'], ['fim-cerco', 'fim', 'cerco'], ['fim-coracao', 'fim', 'coracao'],
];
// clarao vermelho, luz apagada e tablet na frente fogem da faixa de proposito
const DE_PROPOSITO = [
  [/dor|erro|riscou|furou/, 'clarao'], [/escura|apagao|segunda/, 'sem a luz da maca'], [/manual/, 'o tablet cobre a tela'], [/fumaca|fogo|extintor|chama/, 'fogo e fumaca'],
  [/^sala/, 'a calcada, de noite'], [/^volante|^arma|noite|^porta|^van-(todos|bipe|caido)/, 'e noite na rua'], // de noite a rua e quase preta: foi o que o dono pediu
];
const pedidos = process.argv.slice(2).filter(a => !a.startsWith('--')), PLACA = process.argv.includes('--placa'), GRANDE = process.argv.includes('--grande');
const quais = TELAS.filter(([nome]) => !pedidos.length || pedidos.some(p => nome.includes(p)));
const pasta = path.join(SAIDA, 'telas');
fs.mkdirSync(pasta, { recursive: true });
const dorme = ms => new Promise(ok => setTimeout(ok, ms));

// roda na pagina: reduz para 640 x 360 e mede o ponto 5% mais escuro, a cor media do quarto mais escuro e a saturacao media
const mede = async b64 => {
  const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
  const x = new OffscreenCanvas(640, 360).getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, 640, 360);
  const d = x.getImageData(0, 0, 640, 360).data, P = [];
  let sat = 0;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], maior = Math.max(r, g, b);
    P.push([.3 * r + .59 * g + .11 * b, r, g, b]);
    sat += maior ? (maior - Math.min(r, g, b)) / maior : 0;
  }
  P.sort((a, b) => a[0] - b[0]);
  const quarto = P.slice(0, P.length / 4), media = k => quarto.reduce((s, p) => s + p[k], 0) / quarto.length;
  return { escuro: P[Math.floor(P.length * .05)][0], sombra: [media(1), media(2), media(3)], sat: sat / P.length };
};
// a faixa que o plano tirou da imagem aprovada
const foge = m => [
  (m.escuro < .13 || m.escuro > .21) && 'escuro',
  m.sombra.some((v, i) => Math.abs(v - [.22, .14, .27][i]) > .06) && 'sombra',
  (m.sat < .36 || m.sat > .58) && 'saturacao',
].filter(Boolean);
const conta = m => `${m.escuro.toFixed(2)}  ${m.sombra.map(v => v.toFixed(2)).join(' ')}  ${m.sat.toFixed(2)}`;

// roda na pagina: abre a tela pedida com a visao de exemplo
const abreTela = async (tela, visao, { ev = [], muda = {} }) => {
  const m = await import('/testes/apoio/visoes.js');
  const v = structuredClone((tela === 'sala' ? m.SALAS : tela === 'fim' ? m.FINS : m.VISOES)[visao]);
  for (const [parte, novo] of Object.entries(muda)) if (typeof novo === 'object') Object.assign(v[parte], novo); else v[parte] = novo;
  await window.__uc.mostra(tela, v, ev.map(e => ({ e, forca: .8, x: 0, por: /costura/i.test(visao) ? 'furou' : /corte/i.test(visao) ? 'riscou' : 'encostou' })));
};
// roda na pagina: todas lado a lado
const junta = async fotos => {
  const COL = 4, L = 640, A = 360, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = COL * L;
  c.height = Math.ceil(fotos.length / COL) * A;
  x.imageSmoothingQuality = 'high';
  x.font = "700 20px 'Segoe UI'";
  for (const [i, [nome, b64]] of fotos.entries()) {
    const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    const px = i % COL * L, py = Math.floor(i / COL) * A;
    x.drawImage(im, px, py, L, A);
    x.fillStyle = 'rgba(20,12,28,.8)';
    x.fillRect(px, py + A - 30, x.measureText(nome).width + 20, 30);
    x.fillStyle = '#fff';
    x.fillText(nome, px + 10, py + A - 9);
  }
  return c.toDataURL('image/jpeg', .88).split(',')[1];
};

// As malhas da rua: de longe, o mesmo tamanho que de perto (um numero invalido na malha de longe apagava o caminhao inteiro), e
// palmeira e poste numa peca so (o que fica fino demais se parte em pontinhos soltos no ar)
function malhas() {
  const pasta = path.join(JOGO, 'publico/malhas'), errado = [];
  const le = nome => {
    const b = fs.readFileSync(path.join(pasta, nome + '.bin'));
    return { b, nv: b.readUInt32LE(0), ni: b.readUInt32LE(4), caixa: [0, 1, 2, 3, 4, 5].map(i => b.readFloatLE(12 + 4 * i)) };
  };
  const soltas = ({ b, nv, ni }) => { // quantas pecas, sem contar vertice que nenhum triangulo usa
    const pai = Array.from({ length: nv }, (_, i) => i), usado = new Set(), indice = k => b.readUInt16LE(40 + nv * 12 + k * 2);
    const raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
    for (let k = 0; k < ni; k++) { usado.add(indice(k)); if (k % 3) pai[raiz(indice(k))] = raiz(indice(k - k % 3)); }
    return new Set([...usado].map(raiz)).size;
  };
  const nomes = fs.readdirSync(pasta).filter(f => f.endsWith('.longe.bin')).map(f => f.slice(0, -10));
  for (const nome of nomes) {
    const perto = le(nome), longe = le(nome + '.longe'), dif = Math.max(...perto.caixa.map((x, i) => Math.abs(x - longe.caixa[i])));
    if (!(dif < .35)) errado.push(`${nome}: de longe difere ${dif.toFixed(2)} m`);
    if (nome === 'palmeira' || nome === 'poste') for (const [onde, m] of [['perto', perto], ['longe', longe]])
      if (soltas(m) > 1) errado.push(`${nome} de ${onde}: ${soltas(m)} pecas soltas`);
  }
  console.log('malhas da rua'.padEnd(23) + (errado.join('; ') || `${nomes.length} inteiras, de perto e de longe`));
  return errado.length;
}

// num celular o link mostra so um aviso: nada de botao, nem de baixar o jogo, nem de ocupar um lugar na sala
async function noCelular(aparelho, nome) {
  const pg = await (await nav.createBrowserContext()).newPage(), pedidos = [], errado = [], cdp = await pg.createCDPSession();
  let ligou = false;
  await cdp.send('Network.enable');
  cdp.on('Network.webSocketCreated', () => { ligou = true; });
  pg.on('request', r => pedidos.push(new URL(r.url()).pathname));
  await pg.emulate(KnownDevices[aparelho]);
  await pg.goto(jogo.url + '/?sala=VAN2C47');
  await dorme(1200);
  const { texto, botoes } = await pg.evaluate(() => ({ texto: document.body.innerText, botoes: document.querySelectorAll('button').length }));
  if (!/teclado e mouse/.test(texto)) errado.push('sem o aviso');
  if (botoes) errado.push('tem botao');
  if (ligou) errado.push('entrou na sala');
  const pesado = pedidos.filter(p => /^\/malhas\/|\.webp$/.test(p));
  if (pesado.length) errado.push('baixou ' + pesado.join(' '));
  await pg.screenshot({ path: path.join(pasta, nome + '.png') });
  await pg.close();
  console.log(nome.padEnd(23) + (errado.join(', ') || `so o aviso, com ${pedidos.length} pedidos`));
  return errado.length;
}

// ---------- o que mais confundiu quem jogou: onde da para pegar, e onde a bala esta ----------
// roda na pagina: a diferenca media de claridade entre as duas fotos, dentro da elipse e em volta dela
const difere = async (a, b, area, [cx, cy, lx, ly]) => {
  const [A, B] = await Promise.all([a, b].map(async b64 => {
    const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), x = new OffscreenCanvas(im.width, im.height).getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data;
  }));
  let dentro = 0, nd = 0, fora = 0, nf = 0;
  for (let i = 0; i < A.length; i += 4) {
    const px = area.x + i / 4 % area.width, py = area.y + Math.floor(i / 4 / area.width), r = Math.hypot((px - cx) / lx, (py - cy) / ly), d = Math.abs(.3 * (A[i] - B[i]) + .59 * (A[i + 1] - B[i + 1]) + .11 * (A[i + 2] - B[i + 2]));
    if (r <= 1) { dentro += d; nd++; } else if (r > 1.6 && r < 2.2) { fora += d; nf++; }
  }
  return [dentro / nd, fora / nf];
};
const AREA = { x: 380, y: 370, width: 520, height: 300 };
/** O circulo aceso, com a bala dentro, tem de se destacar do apagado. E a bala por baixo da pele tem de se ver nos 16 lados. */
async function circuloECaroco(pg) {
  await pg.evaluate(async () => { const v = structuredClone((await import('/testes/apoio/visoes.js')).VISOES.cirurgia); Object.assign(v.ferida, { mao: 'longe', sangue: .08 }); Object.assign(v.ferida.pinca, { u: 1.6, w: -1.6 }); window.__v = v; await window.__uc.mostra('cirurgia', v); });
  await interfaceEm(pg, 'hidden');
  const foto = async (muda, ms = 700) => { await pg.evaluate(m => { for (const [k, x] of Object.entries(m)) Object.assign(window.__v.ferida[k], x); }, muda); await dorme(ms); return pg.screenshot({ encoding: 'base64', clip: AREA }); }, errado = [];
  const [cx, cy] = feridaParaTela([ANEL.u, ANEL.w]), [lx] = feridaParaTela([ANEL.u + ANEL.r, ANEL.w]), [, ly] = feridaParaTela([ANEL.u, ANEL.w + ANEL.r]), longe = { u: -1.36, w: 0, embaixo: 'esquerda' };
  const apagado = await foto({ bala: longe, anel: { dentro: false } }), aceso = await foto({ bala: longe, anel: { dentro: true } }), [dentro] = await pg.evaluate(difere, apagado, aceso, AREA, [cx, cy, lx - cx, ly - cy]);
  if (dentro < 9) errado.push(`o circulo aceso quase nao difere do apagado (${dentro.toFixed(1)} de 255)`);
  const vistos = [];
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, [u, w] = [Math.cos(a) * BALA.cavidade, Math.sin(a) * BALA.cavidade], embaixo = Math.abs(w) > Math.abs(u) ? (w < 0 ? 'fundo' : 'perto') : u < 0 ? 'esquerda' : 'direita', la = Math.cos(a) < 0 ? { u: 1.36, w: 0, embaixo: 'direita' } : longe;
    const [x, y] = feridaParaTela([u, w]), sem = await foto({ bala: la, anel: { dentro: false } }, 350), com = await foto({ bala: { u, w, embaixo } }, 350), [d] = await pg.evaluate(difere, sem, com, AREA, [Math.max(AREA.x + 20, Math.min(AREA.x + AREA.width - 20, x)), y, 34, 24]);
    vistos.push(d); if (d < 4) errado.push(`a ${i * 22.5} graus o caroco quase nao aparece (${d.toFixed(1)})`);
  }
  await interfaceEm(pg, ''); console.log('circulo e caroco'.padEnd(23) + (errado.join('; ') || `aceso muda ${dentro.toFixed(0)} de 255 dentro do circulo. O caroco muda de ${Math.min(...vistos).toFixed(0)} a ${Math.max(...vistos).toFixed(0)}, nos 16 lados`));
  return errado.length;
}

const jogo = await abreJogo(), nav = await abreChrome({ notebook: !PLACA }), todosErros = [], APROVADA = path.join(JOGO, '../comparar-estilo/cirurgia-3d.png'), fotos = new Map([['aprovada', fs.readFileSync(APROVADA).toString('base64')]]);
const interfaceEm = (pg, v) => pg.evaluate(v => { document.getElementById('capa').style.visibility = v; }, v), pediu = nome => !pedidos.length || pedidos.some(p => nome.includes(p));
let falhou = 0; const linhas = new Map(), fila = [...quais];

async function abrePagina() {
  // cada uma na sua janela: aba que fica atras nao desenha
  const pg = await (await nav.createBrowserContext()).newPage(), erros = vigia(pg); await pg.setViewport({ width: 1280, height: 720 }); pg.erros = erros; await pg.goto(jogo.url + `/?qualidade=${PLACA ? 'alta' : 'baixa'}`); await pg.waitForFunction(() => window.__uc && document.querySelector('.entrada'), { timeout: 20000 }); return pg;
}
async function trabalha() {
  const pg = await abrePagina();
  for (let x; (x = fila.shift());) {
    const [nome, tela, visao, op = {}] = x;
    try {
      await pg.evaluate(abreTela, tela, visao, op); await dorme(op.ev ? 260 : 900);
      const inteira = await pg.screenshot({ encoding: 'base64' }); fs.writeFileSync(path.join(pasta, nome + '.png'), Buffer.from(inteira, 'base64')); fotos.set(nome, inteira);
      await interfaceEm(pg, 'hidden'); const m = await pg.evaluate(mede, await pg.screenshot({ encoding: 'base64' })), f = foge(m), porque = DE_PROPOSITO.find(([r]) => r.test(nome))?.[1]; await interfaceEm(pg, '');
      if (f.length && !porque) falhou++;
      linhas.set(nome, conta(m) + (!f.length ? '' : porque ? `   de proposito: ${porque}` : `   FOGE em ${f.join(', ')}`));
      if (GRANDE) { await pg.setViewport({ width: 1920, height: 1080 }); await dorme(300); await pg.screenshot({ path: path.join(pasta, nome + '-1080.jpg'), type: 'jpeg', quality: 90 }); await pg.setViewport({ width: 1280, height: 720 }); await dorme(100); }
    } catch (e) { falhou++; linhas.set(nome, 'NAO ABRIU: ' + e.message.slice(0, 120)); }
  }
  todosErros.push(...pg.erros); await pg.close();
}
try {
  const outros = async () => { const pg = await abrePagina(); if (pediu('circulo') && await circuloECaroco(pg)) falhou++; for (const [aparelho, nome] of [['iPhone 13', 'celular'], ['Galaxy S9+ landscape', 'celular-deitado']]) if (pediu(nome) && await noCelular(aparelho, nome)) falhou++; todosErros.push(...pg.erros); await pg.close(); };
  await Promise.all([trabalha(), trabalha(), trabalha(), outros()]);
  if (pediu('malhas') && malhas()) falhou++;
  const pg = await abrePagina(); console.log('tela                   escuro  sombra          satur.\n' + 'imagem aprovada'.padEnd(23) + conta(await pg.evaluate(mede, fotos.get('aprovada'))));
  for (const [nome] of quais) console.log(nome.padEnd(23) + linhas.get(nome));
  if (quais.length) fs.writeFileSync(path.join(SAIDA, 'telas.jpg'), Buffer.from(await pg.evaluate(junta, [...fotos].sort(([a], [b]) => quais.findIndex(q => q[0] === a) - quais.findIndex(q => q[0] === b))), 'base64'));
  if (todosErros.length) { falhou++; console.log('no console:', [...new Set(todosErros)].slice(0, 5)); }
} catch (e) { falhou++; console.error(e.message, todosErros.slice(0, 5)); } finally { await nav.close(); await jogo.fecha(); }
console.log(falhou ? `\n${falhou} para olhar` : `\n${quais.length} telas dentro da cor aprovada. Folha em testes/saida/telas.jpg`);
process.exitCode = falhou ? 1 : 0;
