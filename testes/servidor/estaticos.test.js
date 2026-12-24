import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { criaEstaticos } from '../../servidor/estaticos.js';
import { abre } from '../apoio/portas.js';

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-regras-'));
fs.mkdirSync(path.join(raiz, 'publico', 'cenas'), { recursive: true });
fs.mkdirSync(path.join(raiz, 'regras'));
fs.writeFileSync(path.join(raiz, 'publico', 'index.html'), '<!doctype html><title>Última Carona</title>');
fs.writeFileSync(path.join(raiz, 'publico', 'cenas', 'van.js'), 'export const van = 1;\n'.repeat(200));
fs.writeFileSync(path.join(raiz, 'publico', 'foto.webp'), Buffer.from([1, 2, 3, 4]));
fs.writeFileSync(path.join(raiz, 'publico', '.oculto'), 'x');
fs.writeFileSync(path.join(raiz, 'regras', 'numeros.js'), 'export const VAN = {};');
fs.writeFileSync(path.join(raiz, 'segredo.txt'), 'não pode sair');

const entrega = criaEstaticos({ '/': path.join(raiz, 'publico'), '/regras/': path.join(raiz, 'regras') });
const srv = http.createServer((q, r) => entrega(q, r));
let base;
test.before(async () => { base = `http://127.0.0.1:${await abre(srv)}`; });
test.after(() => { srv.close(); srv.closeAllConnections(); fs.rmSync(raiz, { recursive: true, force: true }); });

// fetch arruma o endereço antes de mandar; para testar endereço torto, manda na mão
const cru = (linha) => new Promise((ok, erro) => {
  const s = net.connect(+new URL(base).port, '127.0.0.1', () => s.write(`${linha} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`));
  let t = ''; s.on('data', d => t += d); s.on('end', () => ok(+t.split(' ')[1])); s.on('error', erro);
});

test('entrega publico/ na raiz e regras/ em /regras/, com o tipo certo', async () => {
  const casos = [['/', 'text/html; charset=utf-8'], ['/?sala=VAN2C47', 'text/html; charset=utf-8'], ['/cenas/van.js', 'text/javascript; charset=utf-8'], ['/foto.webp', 'image/webp'], ['/regras/numeros.js', 'text/javascript; charset=utf-8']];
  for (const [url, tipo] of casos) {
    const r = await fetch(base + url);
    assert.equal(r.status, 200, url);
    assert.equal(r.headers.get('content-type'), tipo, url);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
    await r.arrayBuffer();
  }
});

test('404 para o que não existe, para pasta e para arquivo escondido', async () => {
  for (const url of ['/nada.js', '/cenas', '/cenas/', '/regras/', '/.oculto', '/regras/nada.js']) {
    const r = await fetch(base + url);
    assert.equal(r.status, 404, url);
    await r.arrayBuffer();
  }
});

test('404 para qualquer caminho que tente sair da pasta', async () => {
  const tortos = ['/../segredo.txt', '/..%2fsegredo.txt', '/%2e%2e/segredo.txt', '/..\\segredo.txt', '/%2e%2e%5csegredo.txt', '/regras/../../segredo.txt', '/regras/..%5c..%5csegredo.txt', '/cenas/%00.js', '/%', '//segredo.txt', '/C:/Windows/win.ini', '/foto.webp::$DATA'];
  for (const url of tortos) assert.equal(await cru('GET ' + url), 404, url);
});

test('só aceita GET e HEAD', async () => {
  assert.equal((await fetch(base + '/', { method: 'POST', body: 'x' })).status, 405);
  const h = await fetch(base + '/cenas/van.js', { method: 'HEAD' });
  assert.equal(h.status, 200);
  assert.equal((await h.arrayBuffer()).byteLength, 0);
});

test('comprime texto e responde 304 quando nada mudou', async () => {
  const corpo = await new Promise((ok, erro) => http.get(base + '/cenas/van.js', { headers: { 'accept-encoding': 'gzip' } }, r => {
    const p = []; r.on('data', d => p.push(d)); r.on('end', () => ok({ h: r.headers, b: Buffer.concat(p) })); }).on('error', erro));
  assert.equal(corpo.h['content-encoding'], 'gzip');
  assert.match(zlib.gunzipSync(corpo.b).toString(), /export const van/);
  assert.ok(corpo.b.length < 400);
  const r = await fetch(base + '/cenas/van.js', { headers: { 'if-none-match': corpo.h.etag } });
  assert.equal(r.status, 304);
});
