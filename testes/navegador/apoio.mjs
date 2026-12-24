// O que os roteiros com navegador têm em comum: servidor de teste, Chrome sem janela com perfil próprio, conferências e capturas.
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { criaServidor } from '../../servidor/index.js';
import { abre } from '../apoio/portas.js';

export const SAIDA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'saida');
const CHROME = process.env.UC_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TEMP = path.join(os.tmpdir(), 'uc-regras');

/** Uma porta no meio do caminho, que segura tudo por `ms` em cada sentido, com um tremor. É a outra casa, sem sair deste computador. */
async function criaLonge(porta, ms) {
  const srv = net.createServer(a => {
    const b = net.connect(porta, '127.0.0.1');
    for (const [de, para] of [[a, b], [b, a]]) {
      const fila = []; let relogio = null;
      const passa = () => { relogio = null; while (fila.length && fila[0].em <= Date.now()) para.write(fila.shift().dados); if (fila.length) relogio = setTimeout(passa, fila[0].em - Date.now()); };
      de.on('data', dados => { fila.push({ dados, em: Math.max(fila.at(-1)?.em ?? 0, Date.now() + ms * (1 + 0.3 * Math.random())) }); relogio ??= setTimeout(passa, fila[0].em - Date.now()); });
      de.on('close', () => { clearTimeout(relogio); para.destroy(); }); de.on('error', () => {});
    }
  });
  return { porta: await abre(srv), fecha: () => srv.close() };
}

/** Servidor na porta livre, com `--teste` ligado. longe: atraso da rede em milissegundos, para cada lado. Também vale UC_LONGE=80. */
export async function servidor({ longe = +process.env.UC_LONGE || 0, ...op } = {}) {
  const srv = criaServidor({ teste: true, registro: null, ...op }), porta = await abre(srv), meio = longe ? await criaLonge(porta, longe) : null;
  return { srv, base: `http://127.0.0.1:${meio?.porta ?? porta}`, async fecha() { srv.fecha?.(); meio?.fecha(); srv.closeAllConnections(); await new Promise(ok => srv.close(ok)); } };
}

const DESENHA = process.env.UC_PLACA ? ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=d3d11-warp'];

/** Sem a placa de vídeo, para não disputar com o cálculo das imagens. Com UC_PLACA=1, usa. comoGente: o som só toca depois de um clique. */
export async function navegador(args = [], { comoGente = false } = {}) {
  fs.mkdirSync(TEMP, { recursive: true });
  const perfil = fs.mkdtempSync(path.join(TEMP, 'perfil-'));
  const b = await puppeteer.launch({
    executablePath: CHROME, headless: true, userDataDir: perfil, protocolTimeout: 120000,
    args: ['--no-first-run', ...DESENHA, `--autoplay-policy=${comoGente ? 'document-user-activation-required' : 'no-user-gesture-required'}`, '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--mute-audio', ...args],
  });
  const fecha = b.close.bind(b);
  b.close = async () => { await fecha(); await fs.promises.rm(perfil, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }).catch(() => {}); };
  return b;
}

/** Junta as conferências, imprime cada uma e termina com erro se alguma falhou. */
export function roteiro(nome) {
  let erros = 0, n = 0;
  console.log(`\n== ${nome}`);
  return {
    confere(certo, texto) { n++; if (!certo) { erros++; process.exitCode = 1; } console.log(`  ${certo ? 'ok ' : 'ERRO'} ${texto}`); return !!certo; },
    async captura(page, arq) { fs.mkdirSync(SAIDA, { recursive: true }); await page.screenshot({ path: path.join(SAIDA, arq) }); },
    fim() { console.log(`  ${n - erros} de ${n} conferências certas`); return erros === 0; },
  };
}
export const espera = ms => new Promise(ok => setTimeout(ok, ms));
/** Espera até a condição valer dentro da página, e diz se valeu. */
export const ate = (page, f, ms = 8000, ...a) => page.waitForFunction(f, { timeout: ms, polling: 50 }, ...a).then(() => true, () => false);
