// Entrega os arquivos do jogo: publico/ em / e regras/ em /regras/. Nada fora dessas pastas sai daqui.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const gzip = promisify(zlib.gzip);
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8',
  '.glsl': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon', '.bin': 'application/octet-stream', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
};
const COMPRIME = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.glsl', '.txt', '.bin']);
const FIXOS = {
  'x-content-type-options': 'nosniff',
  // o código da sala vai no endereço: não pode vazar para outro site
  'referrer-policy': 'no-referrer',
  'content-security-policy': "frame-ancestors 'none'",
  'cache-control': 'no-cache',
};

/** Do endereço pedido para o arquivo no disco, ou null se não pode. */
export function acha(url, pastas) {
  const pedido = url.split('?')[0].split('#')[0];
  if (/%(2e|2f|5c|00)/i.test(pedido)) return null;
  let limpo;
  try { limpo = decodeURIComponent(pedido); } catch { return null; }
  if (!limpo.startsWith('/') || /[\\\0:]|\/\//.test(limpo) || limpo.split('/').some(p => p.startsWith('.'))) return null;
  // a pasta com o prefixo mais longo ganha: /regras/ antes de /
  const prefixo = Object.keys(pastas).filter(p => limpo.startsWith(p)).sort((a, b) => b.length - a.length)[0];
  if (!prefixo) return null;
  const raiz = path.resolve(pastas[prefixo]), arq = path.resolve(raiz, limpo.slice(prefixo.length) || 'index.html');
  return arq.startsWith(raiz + path.sep) && TIPOS[path.extname(arq).toLowerCase()] ? arq : null;
}

/** pastas: { '/': caminho, '/regras/': caminho }. Devolve quem responde a um pedido http. */
export function criaEstaticos(pastas) {
  const zip = new Map(); // arquivo -> { etag, corpo comprimido }
  return async function entrega(req, res) {
    const manda = (codigo, cab = {}, corpo) => { res.writeHead(codigo, { ...FIXOS, ...cab }); res.end(req.method === 'HEAD' ? undefined : corpo); };
    if (req.method !== 'GET' && req.method !== 'HEAD') { req.resume(); return manda(405, { allow: 'GET, HEAD' }, 'Método não aceito'); }
    const arq = acha(req.url, pastas);
    const info = arq && await fs.stat(arq).catch(() => null);
    if (!info?.isFile()) return manda(404, { 'content-type': 'text/plain; charset=utf-8' }, 'Não encontrado');
    const ext = path.extname(arq).toLowerCase(), etag = `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`;
    const cab = { 'content-type': TIPOS[ext], etag, vary: 'accept-encoding' };
    if (req.headers['if-none-match'] === etag) return manda(304, cab);
    try {
      if (!COMPRIME.has(ext) || !/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return manda(200, cab, await fs.readFile(arq));
      let z = zip.get(arq);
      if (z?.etag !== etag) { z = { etag, corpo: await gzip(await fs.readFile(arq)) }; zip.set(arq, z); }
      return manda(200, { ...cab, 'content-encoding': 'gzip' }, z.corpo);
    } catch { return manda(404, { 'content-type': 'text/plain; charset=utf-8' }, 'Não encontrado'); }
  };
}
