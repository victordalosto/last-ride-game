// A voz de gente de verdade dentro de uma fuga, do jeito que chega no ouvido: a partida é simulada, e o som do jogo e o caminho da voz tocam nela num
// contexto fora do tempo. Confere que a voz passa por cima do jogo e do que ensurdece, com microfone bom ou fraco, e que o jogo volta quando ela se cala.
// uso: node testes/navegador/vozNoJogo.mjs [--guarda]     --guarda: deixa cada mistura em saida/voz-no-jogo-*.wav, para ouvir
import fs from 'node:fs';
import path from 'node:path';
import { criaSolo } from '../../publico/solo.js';
import { criaPessoa } from '../apoio/pessoa.js';
import { passaNaRua } from '../apoio/acaso.js';
import { EVENTOS } from '../../regras/numeros.js';
import { SAIDA, navegador, roteiro, servidor } from './apoio.mjs';

const { confere, fim } = roteiro('a voz no jogo'), FPS = 30, SEG = 17, DE = 30, QUEM = ['Motorista', 'Cirurgião', 'Atiradora'], guarda = process.argv.includes('--guarda');
// [quem ouve, o que passa na rua, volume médio da fala no microfone do outro em dB: −24 é bom, −40 é o de muito notebook]
const CASOS = [[1, 'nada', -24], [0, 'nada', -40], [1, 'nada', -40], [2, 'nada', -40], [0, 'o carro do ovo', -40], [1, 'o carro do ovo', -40]];

/** Um pedaço de fuga, quadro a quadro, só com o que o som lê. O carro do ovo já vem no volume cheio. */
function fuga(lugar, passa) {
  const solo = criaSolo({ missao: 'fuga', lugar, dificil: false, semente: 7 }), joga = criaPessoa(solo, { semente: 7, habilidade: .85 }), quadros = []; let teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] }, ev = [];
  for (let i = 0; solo.estado === 'partida' && quadros.length < SEG * FPS; i++) {
    const p = solo.partida; p.acaso.abelha.veio = true; p.acaso.rua.falta = p.acaso.radio.trava = 1e9; if (passa !== 'nada' && i === Math.round((DE - 9) * 60)) passaNaRua(p, 0, EVENTOS.rua.vem, 0);
    const q = solo.quadro((i + 1) * 1000 / 60, teclas); teclas = joga(q.v, q.ev); ev.push(...q.ev); if (i % 2 || i / 60 < DE) { if (i / 60 < DE) ev = []; continue; }
    const { v } = q, F = v.ferida, tira = (o, ...c) => Object.fromEntries(c.map(k => [k, o[k]]));
    quadros.push({ ev, v: { ...tira(v, 'fim', 'tique', 'van', 'barulho', 'coracao', 'bipe', 'fogo', 'jato', 'massagem', 'daRua', 'radio', 'abelha'), missao: { solo: false, metas: v.missao.metas }, eu: tira(v.eu, 'lugar', 'prof', 'x', 'func', 'naMao'), outros: v.outros.map(o => tira(o, 'lugar', 'prof', 'x', 'pose')), ferida: F && { corte: F.corte && tira(F.corte, 'cortando', 'desvio'), anel: F.anel, bala: F.bala, mao: F.mao } } }); ev = [];
  }
  return quadros;
}

/** Na página: toca a fuga com a voz por cima. faixa: 'tudo', 'voz' ou 'resto'. A fala para por 5 segundos no meio. Devolve a força de cada 0,1 s, já no peso do ouvido, e o pico. */
const toca = async (FPS, mic, faixa) => {
  let semente = 5; Math.random = () => (semente = semente * 16807 % 2147483647) / 2147483647; Date.now = () => 1234567; // as três faixas têm de sair iguais
  const T = 44100, seg = quadros.length / FPS, fora = new OfflineAudioContext(2, Math.ceil(seg * T), T), abre = OfflineAudioContext.prototype.decodeAudioData; let abrindo = 0;
  OfflineAudioContext.prototype.decodeAudioData = function (x) { abrindo++; return abre.call(this, x).finally(() => { abrindo--; }); };
  const setT = window.setTimeout; window.setTimeout = (f, ms) => ms > 100 ? 0 : setT(f, ms); // nada se desliga pelo relógio de fora
  window.AudioContext = function () { return new Proxy(fora, { get: (o, k) => { if (k === 'state') return 'running'; if (k === 'resume') return async () => {}; const x = o[k]; return typeof x === 'function' ? x.bind(o) : x; } }); };
  const { criaSom } = await import('/som.js'), { criaOuvido } = await import('/vozes.js'), { BARULHOS, LACOS_ARQ, vozesDe } = await import('/gravacoes.js'), som = criaSom(), quieto = async () => { do await new Promise(ok => setT(ok, 0)); while (abrindo); };
  await som.prepara([...BARULHOS, ...LACOS_ARQ]); await som.liga(); await new Promise(ok => setT(ok, 60)); await quieto();
  // a fala: frases gravadas, uma atrás da outra, com o volume médio pedido onde há voz
  const frases = await Promise.all([...vozesDe('moto').slice(4, 11), ...vozesDe('ati').slice(4, 11)].map(async a => (await new OfflineAudioContext(1, 1, T).decodeAudioData(await (await fetch(`/sons/${a}.mp3`)).arrayBuffer())).getChannelData(0))), fala = new Float32Array(Math.ceil(seg * T));
  for (let i = .3 * T | 0, n = 0; i < fala.length; n++) { if (i > 7 * T && i < 12 * T) { i = 12 * T; continue; } const f = frases[n % frases.length]; fala.set(f.subarray(0, Math.min(f.length, fala.length - i, i < 7 * T ? 7 * T - i : Infinity)), i); i += f.length + .12 * T | 0; }
  const P = T / 20, e = Array.from({ length: Math.floor(fala.length / P) }, (_, i) => fala.subarray(i * P, i * P + P).reduce((s, x) => s + x * x, 0) / P), teto = Math.max(...e), ativo = e.filter(x => x > teto / 1000), ganho = 10 ** (mic / 20) / Math.sqrt(ativo.reduce((s, x) => s + x, 0) / ativo.length);
  const b = fora.createBuffer(1, fala.length, T); b.copyToChannel(fala.map(x => x * ganho + (Math.random() - .5) * 2e-4), 0); const n = fora.createBufferSource(), o = criaOuvido({ ctx: fora, som }); n.buffer = b; n.connect(o.entra); n.start();
  if (faixa === 'voz') som.volume(0); if (faixa === 'resto') som.vozes.disconnect();
  let k = 0; const passo = async () => { const { v, ev } = quadros[k]; som.quadro(v, ev); som.conversa(o.mede(1 / FPS)); if (ev.length) await quieto(); if (++k < quadros.length) fora.suspend(k / FPS + .01).then(passo); fora.resume(); };
  fora.suspend(.01).then(passo); const a = await fora.startRendering(), D = [a.getChannelData(0), a.getChannelData(1)]; let pico = 0; for (const d of D) for (const x of d) pico = Math.max(pico, Math.abs(x));
  // o peso do ouvido: os dois filtros da medida de volume das rádios (BS.1770)
  const c = new OfflineAudioContext(2, a.length, T), m = c.createBufferSource(), agudo = c.createBiquadFilter(), grave = c.createBiquadFilter(); m.buffer = a; Object.assign(agudo, { type: 'highshelf' }).frequency.value = 1682; agudo.gain.value = 4; Object.assign(grave, { type: 'highpass' }).frequency.value = 38; grave.Q.value = -6;
  m.connect(agudo).connect(grave).connect(c.destination); m.start(); const y = await c.startRendering(), X = [y.getChannelData(0), y.getChannelData(1)], J = T / 10, forca = Array.from({ length: Math.floor(y.length / J) }, (_, i) => { let s = 0; for (const d of X) for (let q = i * J; q < i * J + J; q++) s += d[q] ** 2; return s / J; });
  let som64 = null; if (faixa === 'tudo') { const s16 = new Int16Array(a.length * 2); for (let i = 0; i < a.length; i++) { s16[2 * i] = Math.max(-1, Math.min(1, D[0][i])) * 32767; s16[2 * i + 1] = Math.max(-1, Math.min(1, D[1][i])) * 32767; } const u = new Uint8Array(s16.buffer), partes = []; for (let i = 0; i < u.length; i += 32768) partes.push(String.fromCharCode(...u.subarray(i, i + 32768))); som64 = btoa(partes.join('')); }
  return { forca, pico, som64 };
};
const media = (l, sim = () => true) => { const x = l.filter((_, i) => sim(i)); return -.7 + 10 * Math.log10(x.reduce((s, q) => s + q, 0) / x.length + 1e-12); };

const s = await servidor(), b = await navegador(), volumes = [];
try {
  const fila = CASOS.flatMap((c, i) => ['tudo', 'voz', 'resto'].map(faixa => ({ i, faixa }))), feito = CASOS.map(() => ({})), fugas = new Map();
  await Promise.all(Array.from({ length: 4 }, async () => { for (let q; (q = fila.shift());) {
    const [lugar, passa, mic] = CASOS[q.i], chave = lugar + passa; if (!fugas.has(chave)) fugas.set(chave, fuga(lugar, passa));
    const page = await b.newPage(); page.on('pageerror', e => confere(false, `erro na página: ${e.message}`)); await page.goto(s.base + '/config.json'); await page.evaluate(x => { window.quadros = x; }, fugas.get(chave)); feito[q.i][q.faixa] = await page.evaluate(toca, FPS, mic, q.faixa); await page.close();
  } }));
  for (const [i, [lugar, passa, mic]] of CASOS.entries()) {
    const { tudo, voz, resto } = feito[i], nome = `${QUEM[lugar]} ouvindo um microfone de ${mic} dB${passa === 'nada' ? '' : `, com ${passa} do lado`}`;
    // só onde há voz, e depois do primeiro segundo, em que o jogo ainda está conhecendo a pessoa. O silêncio vai de 7 a 12 s
    const teto = Math.max(...voz.forca), fala = k => k > 15 && voz.forca[k] > teto / 25, V = media(voz.forca, fala), R = media(resto.forca, fala), folga = passa === 'nada' ? 6 : 2.5;
    confere(V - R > folga, `${nome}: a voz passa por cima do resto em ${(V - R).toFixed(1)} dB (${V.toFixed(1)} contra ${R.toFixed(1)})`); confere(tudo.pico <= 1, `e nada estoura: pico ${tudo.pico.toFixed(2)}`); if (passa === 'nada') volumes.push(V);
    // calou: o que ensurdece volta a ensurdecer
    if (passa !== 'nada') { const calado = media(resto.forca, k => k > 90 && k < 118); confere(calado - R > 8 && calado > -8, `quando a pessoa se cala, ${passa} volta: ${R.toFixed(1)} para ${calado.toFixed(1)}`); }
    if (guarda) { const d = Buffer.from(tudo.som64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.mkdirSync(SAIDA, { recursive: true }); fs.writeFileSync(path.join(SAIDA, `voz-no-jogo-${i}.wav`), Buffer.concat([h, d])); }
  }
  confere(Math.max(...volumes) - Math.min(...volumes) < 2, `microfone bom e fraco, em qualquer lugar da van, chegam do mesmo tamanho: ${volumes.map(x => x.toFixed(1)).join(', ')} dB`);
} catch (e) { confere(false, e.stack.slice(0, 400)); } finally { await b.close(); await s.fecha(); }
process.exit(fim() ? 0 : 1);
