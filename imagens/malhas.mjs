// Tira malhas das formas de veiculos.glsl e grava em publico/malhas: nome.bin (perto) e nome.longe.bin (longe).
// uso: node malhas.mjs [nome...]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pegaAVez } from './trava.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), DESTINO = path.join(AQUI, '../publico/malhas'),
  TMP = path.join(os.tmpdir(), 'uc-imagens');
// nome: [numero em peca(), caixa, passo de perto, passo de longe]
const PECAS = {
  carro: [0, [-1.15, -.02, -2.12, 1.15, 1.62, 2.12], .065, .15], viatura: [1, [-1.15, -.02, -2.12, 1.15, 1.86, 2.12], .065, .15],
  caminhao: [2, [-1.45, -.02, -5.25, 1.45, 3.8, 5.25], .10, .24],
  onibus: [3, [-1.4, -.02, -4.75, 1.4, 3.3, 4.75], .10, .24],
  moto: [4, [-.5, -.02, -1.05, .5, 1.86, .95], .042, .085],
  palmeira: [5, [-2.4, -.02, -2.8, 3.4, 9.2, 3.0], .10, .20],
  poste: [6, [-2.2, -.02, -.35, 1.05, 8.8, .35], .065, .18],
  van: [7, [-1.25, -.02, -2.95, 1.25, 2.55, 2.95], .065, .16],
  'van-detalhe': [10, [-1.32, .75, -1.75, 1.32, 2.05, 2.82], .019, .05],
  lixo: [8, [-.7, -.02, -.5, .75, .85, .65], .045, .09],
  posto: [9, [-5.6, -.02, -4.8, 10.2, 5.6, 4.8], .13, .26],
  'van-aberta': [12, [-1.25, -.02, -2.95, 1.25, 2.55, 2.95], .065, .16],
  camburao: [11, [-1.3, -.02, -2.75, 1.3, 2.45, 2.55], .062, .15],
  // os que passam fazendo barulho, de passantes.glsl
  ovo: [20, [-1.15, -.02, -2.3, 1.15, 3.40, 2.3], .058, .14], amor: [21, [-1.15, -.02, -2.12, 1.15, 2.75, 2.12], .058, .14],
  funk: [22, [-1.15, .02, -2.12, 1.15, 2.2, 2.12], .050, .13], pivete: [23, [-.5, -.02, -1.05, .5, 1.92, 1.05], .034, .085],
};
const PAGINA = '<!doctype html><meta charset=utf8><script type=module src=/malhador.js></script>';
const base = fs.readFileSync(path.join(AQUI, 'base.glsl'), 'utf8'), recorta = (a, b) => base.slice(base.indexOf(a), base.indexOf(b));
const formas = recorta('// ---------- formas', '// ---------- pecas da mao') + fs.readFileSync(path.join(AQUI, 'veiculos.glsl'), 'utf8').replace('vec2 peca(', 'vec2 pecaDaRua(') + fs.readFileSync(path.join(AQUI, 'passantes.glsl'), 'utf8')
  + 'vec2 peca(vec3 p,int q){ return q==20?doOvo(p):q==21?doAmor(p,1.02,.80):q==22?doFunk(p):q==23?doPivete(p):pecaDaRua(p,q); }';
const quero = process.argv.slice(2),
  pecas = Object.entries(PECAS).filter(([n]) => !quero.length || quero.includes(n)).flatMap(([n, [q, cx, p, l]]) => [
    [n, q, cx, p, 0],
    [n + '.longe', q, cx, l, q === 5 ? l * .3 : q === 6 ? l * .45 : 0]
  ]);
for (const pasta of [DESTINO, TMP]) fs.mkdirSync(pasta, { recursive: true });
await pegaAVez('malhas ' + (quero.join(' ') || 'todas'));
const perfil = fs.mkdtempSync(path.join(TMP, 'malhas-')); let chrome;
const srv = http.createServer((q, s) => {
  if (q.url === '/') { s.setHeader('content-type', 'text/html'); return s.end(PAGINA); }
  if (q.url === '/malhador.js') {
    s.setHeader('content-type', 'text/javascript');
    return s.end(fs.readFileSync(path.join(AQUI, 'malhador.js')));
  }
  if (q.url === '/formas') return s.end(formas);
  if (q.url === '/pecas') return s.end(JSON.stringify(pecas));
  const b = [];
  q.on('data', d => b.push(d));
  q.on('end', () => {
    const d = Buffer.concat(b);
    s.end('ok');
    if (q.url === '/diz') console.log(d.toString());
    if (q.url.startsWith('/malha')) fs.writeFileSync(path.join(DESTINO, q.url.split('?')[1] + '.bin'), d);
    if (q.url === '/fim') { process.exitCode = d.length ? 0 : 1; chrome.kill(); } });
}).listen(0, '127.0.0.1', () => {
  chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--no-first-run', '--user-data-dir=' + perfil, '--use-angle=gl', '--enable-gpu',
    '--ignore-gpu-blocklist', '--remote-debugging-port=0', `http://127.0.0.1:${srv.address().port}/`
  ], { stdio: 'ignore' });
  chrome.on('exit', () => {
    srv.close(); srv.closeAllConnections();
    setTimeout(() => fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }), 300);
  });
});
