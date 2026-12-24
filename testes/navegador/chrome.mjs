// Apoio dos roteiros das telas: Chrome sem janela, com perfil proprio, e o jogo servido numa porta de 3200 a 3299.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { criaServidor } from '../../servidor/index.js';

export const JOGO = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), SAIDA = path.join(JOGO, 'testes/saida');
export const TMP = path.join(os.tmpdir(), 'uc-imagens');
fs.mkdirSync(SAIDA, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });

// notebook: o renderizador por software, que faz as vezes de um video integrado fraco
// UC_PLACA=1: usa a placa de video mesmo assim, que pesa menos no processador. So quem mede desempenho nao aceita (mede: true)
export async function abreChrome({ notebook = false, mede = false, largura = 1280, altura = 720, escala = 1, opcoes = [] } = {}) {
  if (process.env.UC_PLACA && !mede) notebook = false;
  const perfil = fs.mkdtempSync(path.join(TMP, 'teste-'));
  const nav = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true, userDataDir: perfil,
    defaultViewport: { width: largura, height: altura, deviceScaleFactor: escala },
    args: [
      notebook ? '--use-angle=d3d11-warp' : '--use-angle=gl',
      '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding', ...opcoes
    ]
  });
  const fecha = nav.close.bind(nav);
  nav.close = async () => { await fecha(); fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); };
  return nav;
}
export async function abreJogo({ teste = true, ...op } = {}) {
  for (let porta = 3200; porta < 3300; porta++) {
    const srv = criaServidor({ teste, registro: null, ...op }), ok = await new Promise(r => {
      srv.once('error', () => r(false)); srv.listen(porta, '127.0.0.1', () => r(true));
    });
    if (ok) return { url: `http://127.0.0.1:${porta}`, fecha: () => new Promise(r => {
      srv.fecha?.(); srv.close(r); srv.closeAllConnections();
    }) };
    srv.fecha?.(); // porta ocupada: o que nao abriu tambem tem relogio ligado, e o roteiro nunca terminaria
  }
  throw new Error('nenhuma porta livre de 3200 a 3299');
}
// junta o que a pagina reclamar. Todo roteiro termina conferindo que ficou vazio
export function vigia(pagina, lista = []) {
  pagina.on('console', m => { if (m.type() === 'error' || m.type() === 'warn') lista.push(m.text()); });
  pagina.on('pageerror', e => lista.push(String(e.stack ?? e)));
  return lista;
}
