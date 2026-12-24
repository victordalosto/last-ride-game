// Uma fuga de quem joga sozinho, do jeito que chega no ouvido: a partida é simulada, e o som de verdade do jogo toca nela num contexto fora do tempo.
// Confere que as gravações tocam, que nada estoura e que as falas passam por cima do barulho. Guarda em saida/ouvido.wav, para ouvir.
// uso: node testes/navegador/ouvido.mjs [--seg=75] [--lugar=1] [--semente=503] [--de=0] [--missao=fuga] [--nome=ouvido] [--acaso=ovo]
// --acaso=ovo, amor, mandelao, tamborzao, moto, radio, abelha ou nenhum: faz esse acontecer logo no comeco da gravacao, e so ele. Confere que ensurdece: o jogo sobe 3 dB ou mais, e passa de -15
import fs from 'node:fs';
import path from 'node:path';
import { criaSolo } from '../../publico/solo.js';
import { criaPessoa } from '../apoio/pessoa.js';
import { ligaRadio, passaNaRua, pousa } from '../apoio/acaso.js';
import { EVENTOS } from '../../regras/numeros.js';
import { SAIDA, navegador, roteiro, servidor } from './apoio.mjs';

const op = (n, padrao) => { const a = process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3); return a === undefined ? padrao : +a || a; };
const acaso = op('acaso', null), NOME = op('nome', acaso ? 'ouvido-' + acaso : 'ouvido'), SEG = op('seg', 75), DE = +op('de', 0), semente = op('semente', 503), lugar = +op('lugar', 1), DA_RUA = ['ovo', 'amor', 'mandelao', 'tamborzao', 'moto'], FPS = 30, { confere, fim } = roteiro('ouvido');

// a partida, um quadro a cada 1/30 s: só o que o som lê
const solo = criaSolo({ missao: op('missao', 'fuga'), lugar, dificil: false, semente }), joga = criaPessoa(solo, { semente, habilidade: .85 }), quadros = [], ditas = []; let teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] }, ev = [];
/** So o acaso pedido, na hora certa, e nenhum outro. */
function apronta(p, comeca) {
  const a = p.acaso; a.abelha.veio = true; a.rua.falta = 1e9; a.radio.trava = 1e9; if (!comeca) return;
  if (DA_RUA.includes(acaso)) passaNaRua(p, DA_RUA.indexOf(acaso), EVENTOS.rua.vem, 0); else if (acaso === 'radio') ligaRadio(p, 1); else if (acaso === 'abelha') pousa(p, lugar);
}
for (let i = 0; solo.estado === 'partida' && quadros.length < SEG * FPS; i++) {
  if (acaso) apronta(solo.partida, i === Math.round((DE + 2) * 60));
  const q = solo.quadro((i + 1) * 1000 / 60, teclas); teclas = joga(q.v, q.ev); ev.push(...q.ev); if (i % 2 || i / 60 < DE) { if (i / 60 < DE) ev = []; continue; }
  const { v } = q, F = v.ferida; quadros.push({ v: { fim: v.fim, tique: v.tique, van: v.van, barulho: v.barulho, coracao: v.coracao, bipe: v.bipe, fogo: v.fogo, jato: v.jato, massagem: v.massagem, daRua: v.daRua, radio: v.radio, abelha: v.abelha, missao: { solo: true, metas: v.missao.metas }, eu: { func: v.eu.func, x: v.eu.x, prof: v.eu.prof, lugar: v.eu.lugar }, outros: v.outros.map(({ lugar, prof, x, pose }) => ({ lugar, prof, x, pose })), ferida: F && { mao: F.mao, corte: F.corte && { cortando: F.corte.cortando, desvio: F.corte.desvio }, anel: F.anel, bala: F.bala && { presa: F.bala.presa } } }, ev });
  for (const e of ev) if (e.e === 'amigo' || e.e === 'fala') ditas.push({ t: quadros.length / FPS, ...e }); ev = [];
}

const s = await servidor(), b = await navegador();
try {
  const page = await b.newPage(); page.on('pageerror', e => confere(false, `erro na página: ${e.message}`)); await page.goto(s.base + '/config.json');
  await page.evaluate(q => { window.quadros = q; }, []); for (let i = 0; i < quadros.length; i += 300) await page.evaluate(q => { window.quadros.push(...q); }, quadros.slice(i, i + 300));
  const r = await page.evaluate(async FPS => {
    // o relógio é o do som: para a cada quadro, deixa o jogo mandar tocar, espera o que está abrindo e segue
    const T = 44100, seg = quadros.length / FPS + 1, fora = new OfflineAudioContext(2, Math.ceil(seg * T), T), abre = OfflineAudioContext.prototype.decodeAudioData; let abrindo = 0, tocou = 0;
    OfflineAudioContext.prototype.decodeAudioData = function (x) { abrindo++; return abre.call(this, x).finally(() => { abrindo--; }); };
    const comeca = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop) tocou++; return comeca.apply(this, a); };
    const setT = window.setTimeout; window.setTimeout = (f, ms) => ms > 100 ? 0 : setT(f, ms); // nada se desliga pelo relógio de fora
    window.AudioContext = function () { return new Proxy(fora, { get: (o, k) => { if (k === 'state') return 'running'; if (k === 'resume') return async () => {}; const x = o[k]; return typeof x === 'function' ? x.bind(o) : x; } }); };
    const { criaSom } = await import('/som.js'), { BARULHOS, LACOS_ARQ, VOZ_DO_AMIGO, vozesDe } = await import('/gravacoes.js'), som = criaSom(), descanso = ms => new Promise(ok => setT(ok, ms)), quieto = async () => { do await descanso(0); while (abrindo); };
    await som.prepara([...BARULHOS, ...LACOS_ARQ]); await som.liga(); await descanso(60); await Promise.all([...VOZ_DO_AMIGO, ...['moto', 'cir', 'ati'].flatMap(vozesDe)].map(a => fetch(`/sons/${a}.mp3`))); await quieto();
    let k = 0; const passo = async () => { const { v, ev } = quadros[k]; som.quadro(v, ev); if (ev.length) await quieto(); if (++k < quadros.length) fora.suspend(k / FPS + .01).then(passo); fora.resume(); };
    fora.suspend(.01).then(passo); const a = await fora.startRendering(), E = a.getChannelData(0), D = a.getChannelData(1), o = new Int16Array(E.length * 2); let pico = 0;
    for (let i = 0; i < E.length; i++) { pico = Math.max(pico, Math.abs(E[i]), Math.abs(D[i])); o[2 * i] = Math.max(-1, Math.min(1, E[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, D[i])) * 32767; }
    // a forca de cada pedaco de 0,4 s, em dB
    const forca = []; for (let i = 0; i + 17640 <= E.length; i += 17640) { let e = 0; for (let k = i; k < i + 17640; k++) e += E[k] ** 2 + D[k] ** 2; forca.push(e / 35280); }
    const u = new Uint8Array(o.buffer), partes = []; for (let i = 0; i < u.length; i += 32768) partes.push(String.fromCharCode(...u.subarray(i, i + 32768))); return { pico, tocou, forca, som: btoa(partes.join('')) };
  }, FPS);
  const d = Buffer.from(r.som, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  fs.mkdirSync(SAIDA, { recursive: true }); fs.writeFileSync(path.join(SAIDA, NOME + '.wav'), Buffer.concat([h, d])); fs.writeFileSync(path.join(SAIDA, NOME + '.json'), JSON.stringify(ditas));
  // antes de chegar, e com ele do lado: da rua, leva uns nove segundos. O radio ja comeca alto
  if (acaso && acaso !== 'nenhum') {
    const media = (de, ate) => 10 * Math.log10(r.forca.slice(Math.round(de / .4), Math.round(ate / .4)).reduce((s, x, _, l) => s + x / l.length, 0)), [de, ate] = acaso === 'radio' ? [4, 18] : acaso === 'amor' ? [7, 12] : acaso === 'abelha' ? [2, 4] : [13, 36], antes = r.forca.slice(0, acaso === 'radio' || acaso === 'abelha' ? 5 : 12).sort((a, b) => a - b), calmo = 10 * Math.log10(antes[antes.length >> 1]), com = media(de, Math.min(ate, SEG - 1));
    confere(com - calmo > 3 && (com > -15 || acaso === 'abelha'), `${acaso}, do lugar ${lugar}: o jogo sobe ${(com - calmo).toFixed(1)} dB, de ${calmo.toFixed(1)} para ${com.toFixed(1)}`);
  }
  const quantas = o => ditas.filter(e => e.e === o).length;
  confere(r.pico < 1.05, `${(quadros.length / FPS).toFixed(0)} s de fuga, pico ${r.pico.toFixed(2)}`); confere(quantas('amigo') > 0, `o amigo falou ${quantas('amigo')} vezes, e os companheiros ${quantas('fala')}`);
  confere(r.tocou >= quantas('amigo') + quantas('fala'), `${r.tocou} gravações tocaram`);
} finally { await b.close(); await s.fecha(); }
process.exitCode = fim() ? 0 : 1;
