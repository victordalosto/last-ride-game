import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { criaServidor } from '../../servidor/index.js';
import { abre } from '../apoio/portas.js';

const srv = criaServidor({ teste: true, registro: null, origem: 'https://tunel.exemplo.test' });
let porta;
test.before(async () => { porta = await abre(srv); });
test.after(() => srv.fecha());

const liga = (op = {}) => new Promise((ok, erro) => {
  const w = new WebSocket(`ws://127.0.0.1:${porta}/ws`, { origin: `http://127.0.0.1:${porta}`, ...op }), c = { w, msgs: [], voz: [], fechou: new Promise(f => w.on('close', codigo => f(codigo))) };
  w.on('message', (d, binario) => binario ? c.voz.push([...d]) : c.msgs.push(JSON.parse(d))); w.on('open', () => ok(c)); w.on('error', erro);
  c.manda = m => w.send(typeof m === 'string' ? m : JSON.stringify(m)); c.espera = async (t, f = () => true) => { for (let i = 0; i < 300; i++) { const m = c.msgs.find(x => x.t === t && f(x)); if (m) return m; await new Promise(r => setTimeout(r, 10)); } throw new Error('não veio ' + t); };
});
const E = { t: 'e', n: 1, dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [1, 2], nivel: 0, visto: 0 };

test('dois navegadores entram pela rede e recebem fotos com números curtos', async () => {
  const a = await liga(); a.manda({ t: 'entra', chaves: [] }); const { sala } = await a.espera('entrou'), b = await liga(); b.manda({ t: 'entra', sala, chaves: [] }); await b.espera('entrou');
  a.manda({ t: 'pronto', mic: false }); b.manda({ t: 'pronto', mic: false }); await a.espera('sala', m => m.falta === null); a.manda({ t: 'comeca' });
  const f = await a.espera('f', m => m.k > 20); assert.ok(f.v.eu.func); assert.doesNotMatch(JSON.stringify(f), /\d\.\d{5,}/); a.w.close(); b.w.close();
});

test('página de outro endereço não conecta; a do túnel autorizado, sim', async () => {
  await assert.rejects(liga({ origin: 'http://outro.exemplo.test' }), /403/); await assert.rejects(liga({ origin: 'lixo' }), /403/);
  const t = await liga({ origin: 'https://tunel.exemplo.test' }); t.w.close();
});

test('só /ws aceita conversa', async () => { await assert.rejects(new Promise((ok, erro) => { const w = new WebSocket(`ws://127.0.0.1:${porta}/outro`); w.on('open', ok); w.on('error', erro); }), /404/); });

test('mensagem grande demais, binária grande demais ou enxurrada derruba a conexão', async () => {
  const g = await liga(); g.manda('x'.repeat(3000)); assert.equal(await g.fechou, 1008); const v = await liga(); v.w.send(Buffer.alloc(1500)); assert.equal(await v.fechou, 1008);
  const e = await liga(); e.manda({ t: 'entra', chaves: [] }); for (let i = 0; i < 400; i++) e.manda(E); assert.equal(await e.fechou, 1008);
  const lixo = await liga(); for (const x of ['', '{', '[]', 'null', '{"t":"x"}']) lixo.manda(x); lixo.manda({ t: 'entra', chaves: [] }); assert.ok(await lixo.espera('entrou'), 'lixo pequeno só é ignorado'); lixo.w.close();
});

test('a voz passa pelo servidor com o lugar na frente', async () => {
  const a = await liga(); a.manda({ t: 'entra', chaves: [] }); const { sala } = await a.espera('entrou'), b = await liga(); b.manda({ t: 'entra', sala, chaves: [] }); await b.espera('entrou');
  a.w.send(Buffer.from([5, 6, 7])); for (let i = 0; i < 100 && !b.voz.length; i++) await new Promise(r => setTimeout(r, 10)); assert.deepEqual(b.voz[0], [0, 5, 6, 7]); assert.equal(a.voz.length, 0); a.w.close(); b.w.close();
});

test('config.json diz só o que o navegador precisa', async () => { const c = await (await fetch(`http://127.0.0.1:${porta}/config.json`)).json(); assert.deepEqual(Object.keys(c).sort(), ['stun', 'teste']); });
