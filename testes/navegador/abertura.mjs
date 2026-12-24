// A abertura como a pessoa vê, sem o modo de teste e com o navegador que só toca som depois de um clique: na primeira visita espera um
// clique, qualquer tecla pula, na segunda visita não passa de novo, pelo botão passa inteira, e quem chega por um convite vai direto à sala.
import { servidor, navegador, roteiro, ate, espera } from './apoio.mjs';

const { confere, captura, fim } = roteiro('abertura'), s = await servidor({ teste: false }), b = await navegador([], { comoGente: true }), erros = [];
const abre = async (contexto, busca = '') => {
  const page = await contexto.newPage(); await page.setViewport({ width: 1280, height: 720 });
  page.on('pageerror', e => erros.push(String(e.message ?? e))); page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  // anota cada frase que aparece, na ordem
  await page.evaluateOnNewDocument(() => { window.__frases = []; setInterval(() => { const t = document.querySelector('.abertura .legenda.vem')?.textContent; if (t && window.__frases.at(-1) !== t) window.__frases.push(t); }, 40); });
  await page.goto(s.base + '/' + busca); return page;
};
/** Espera sem mexer na página: para o navegador, o `evaluate` do Puppeteer vale como um clique, e aí a abertura não esperaria ninguém. */
const ateSemGesto = async (page, expression, ms) => {
  const c = await page.createCDPSession(), limite = Date.now() + ms;
  while (Date.now() < limite) { const r = await c.send('Runtime.evaluate', { expression, returnByValue: true, userGesture: false }); if (r.result.value) return r.result.value; await espera(100); }
  return null;
};
const naTela = () => !!document.querySelector('.abertura'), noInicio = () => !!document.querySelector('[data-a=criar]') && !document.querySelector('.abertura');
try {
  const gente = await b.createBrowserContext(), page = await abre(gente);
  const espera1 = await ateSemGesto(page, `(t => t?.includes('Clique para começar') && t)(document.querySelector('.abertura .espera:not([hidden])')?.innerText)`, 30000);
  confere(espera1, 'na primeira visita, espera um clique: "Clique para começar"'); confere(espera1?.includes('fone de ouvido'), 'e pede o fone de ouvido'); await captura(page, 'abertura-0-espera.png');
  await page.mouse.click(640, 360); confere(await ate(page, () => document.querySelector('.abertura .espera').hidden && document.querySelector('.abertura .pula')?.offsetWidth > 0), 'o clique começa, e avisa que qualquer tecla pula');
  confere(await ate(page, () => window.__frases[0] === 'O assalto deu certo.', 9000), 'o cofre explode: "O assalto deu certo."'); await captura(page, 'abertura-1-cofre.png');
  await page.keyboard.press('Space'); confere(await ate(page, noInicio, 15000), 'uma tecla pula, e a tela inicial abre'); await captura(page, 'abertura-2-inicio.png');
  await page.reload(); confere(await ate(page, noInicio, 15000), 'na segunda visita, abre direto na tela inicial'); await espera(600); confere(!await page.evaluate(naTela), 'e a abertura não volta sozinha');
  await page.evaluate(() => { window.__frases.length = 0; }); await page.click('[data-a=abertura]'); const t0 = Date.now(); await ate(page, () => document.querySelector('.abertura .pula')?.offsetWidth > 0, 15000);
  const acabou = await ate(page, noInicio, 40000), frases = await page.evaluate(() => window.__frases);
  confere(acabou && Date.now() - t0 > 16000, `"Ver a abertura" passa inteira, e volta sozinha para a tela inicial (${((Date.now() - t0) / 1000).toFixed(0)} s)`); confere(frases.length === 3, `as frases, na ordem: ${frases.join(' ')}`);
  const convidado = await b.createBrowserContext(), outra = await abre(convidado, '?sala=ZZZ9Z99'); confere(await ate(outra, () => document.body.innerText.includes('Esta sala não existe mais.'), 15000) && !await outra.evaluate(naTela), 'quem chega por um convite não espera a abertura');
  confere(!erros.length, `nenhum erro no console ${erros.slice(0, 3).join(' | ')}`);
} finally { await b.close(); await s.fecha(); }
process.exitCode = fim() ? 0 : 1;
