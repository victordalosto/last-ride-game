// Alguém que nunca jogou, com teclado e mouse de verdade: aperta tudo, clica em tudo, abre e fecha o menu, muda o tamanho da janela, sai da
// missão e entra em outra. Nada pode dar erro, e o jogo tem de continuar vivo. Três ao mesmo tempo, cada um no seu navegador.
//   node testes/navegador/aoAcaso.mjs [--segundos=40] [--semente=1]
import { abreChrome, abreJogo, vigia, SAIDA } from './chrome.mjs';
import { roteiro, espera } from './apoio.mjs';
import path from 'node:path';

const op = (nome, falta) => +(process.argv.find(a => a.startsWith(`--${nome}=`))?.split('=')[1] ?? falta), SEGUNDOS = op('segundos', 40), SEMENTE = op('semente', 1);
const TECLAS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyE', 'KeyE', 'KeyE', 'KeyF', 'KeyG', 'KeyZ', 'KeyX', 'KeyV', 'KeyM', 'Space', 'Digit1', 'Digit2', 'Digit3', 'Enter', 'Tab', 'KeyQ', 'KeyP', 'F2'];
const acaso = a => () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const { confere, fim } = roteiro('ao acaso'), jogo = await abreJogo(), nav = await abreChrome({ notebook: true });

async function joga([missao, lugar], n) {
  const pg = await (await nav.createBrowserContext()).newPage(), erros = vigia(pg), r = acaso(SEMENTE * 101 + n), um = L => L[Math.floor(r() * L.length)], ponto = () => [r() * 1280, r() * 720], presas = new Set(), vistas = new Set(); await pg.setViewport({ width: 1280, height: 720 });
  let quem = `${missao}, com ${['o Motorista', 'o Cirurgião', 'a Atiradora'][lugar]}`; pg.on('dialog', d => d.dismiss());
  await pg.goto(`${jogo.url}/?qualidade=baixa&semente=${SEMENTE + n}`); await pg.waitForFunction(() => window.__uc?.tela, { timeout: 30000 }); await pg.evaluate((missao, lugar) => { __uc.joga({ missao, lugar, dificil: lugar === 1 }); }, missao, lugar); await pg.waitForFunction(() => __uc.v()?.tique > 3, { timeout: 30000 });
  let feitos = 0;
  for (const limite = Date.now() + SEGUNDOS * 1000; Date.now() < limite; feitos++) {
    const q = r();
    if (q < .42) { const t = um(TECLAS); if (presas.has(t)) { presas.delete(t); await pg.keyboard.up(t); } else { presas.add(t); await pg.keyboard.down(t); if (r() < .5) { presas.delete(t); await pg.keyboard.up(t); } } }
    else if (q < .72) await pg.mouse.move(...ponto());
    else if (q < .95) { await pg.mouse.move(...ponto()); const button = r() < .6 ? 'left' : 'right'; await pg.mouse.down({ button }); if (r() < .7) await espera(r() * 260); await pg.mouse.up({ button }); }
    else if (q < .975) await pg.keyboard.press('Escape');
    else if (q < .985) await pg.setViewport(um([{ width: 1280, height: 720 }, { width: 900, height: 700 }, { width: 1600, height: 640 }]));
    else if (q < .992) await pg.evaluate(() => dispatchEvent(new Event('blur')));
    if (feitos % 12 === 0) { const onde = await pg.evaluate(() => { const v = __uc.v(); return document.querySelector('.abertura') ? 'abertura' : v?.eu ? (v.missao?.id ?? 'treino') + ' ' + (v.eu.func ?? 'van') : 'fora da missão'; }); vistas.add(onde); }
    await espera(20 + r() * 60);
  }
  for (const t of presas) await pg.keyboard.up(t); await pg.setViewport({ width: 1280, height: 720 });
  const antes = await pg.evaluate(() => __uc.quadros()); await espera(900); const depois = await pg.evaluate(() => __uc.quadros()); await pg.screenshot({ path: path.join(SAIDA, `ao-acaso-${n}.png`) });
  confere(depois > antes, `${quem}: ${feitos} gestos em ${SEGUNDOS} s, e o jogo segue vivo. Passou por ${[...vistas].join(', ')}`); confere(!erros.length, `${quem}: nenhum erro no console ${[...new Set(erros)].slice(0, 4).join(' | ')}`);
}
try { await Promise.all([['fuga', 0], ['nacola', 2], ['bipe', 1]].map(joga)); } finally { await nav.close(); await jogo.fecha(); }
process.exitCode = fim() ? 0 : 1;
