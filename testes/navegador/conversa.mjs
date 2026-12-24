// A voz no jogo de verdade, pelos botões da sala: dois ligam o microfone, um joga sem. Começa a fuga, todos se ouvem,
// e aí um fecha a aba e volta pelo link, e outro recarrega a página. Aqui o som só toca depois de um clique, como no navegador de qualquer um.
import { navegador, servidor, roteiro, ate, espera } from './apoio.mjs';
import { microfoneFalso } from './vozfalsa.mjs';

const { confere, captura, fim } = roteiro('conversa'), s = await servidor(), b = await navegador(microfoneFalso(), { comoGente: true }), erros = [];

async function nova(contexto = null) {
  const c = contexto ?? await b.createBrowserContext(), page = await c.newPage(); page.contexto = c; await page.setViewport({ width: 1280, height: 720 });
  page.on('pageerror', e => erros.push(e.message)); page.on('console', m => { if ((m.type() === 'warn' || m.type() === 'error') && !m.location().url?.endsWith('favicon.ico')) erros.push(m.text()); }); return page;
}
async function abre(busca = '') {
  const page = await nova(); await page.goto(`${s.base}/${busca}`); await ate(page, () => !!window.__uc?.rede && !!document.querySelector('[data-a=criar], .sala')); return page;
}
/** Olha a página sem encostar nela: para o Chrome, o evaluate do puppeteer vale como um clique da pessoa. */
async function espia(page, conta) { const c = await page.createCDPSession(), { result } = await c.send('Runtime.evaluate', { expression: conta, userGesture: false, returnByValue: true }); await c.detach(); return result.value; }
const clica = async (page, a) => { await page.waitForSelector(`[data-a=${a}]:not([disabled])`, { visible: true, timeout: 15000 }); await page.click(`[data-a=${a}]`); };
/** Grita como gente: espera um silêncio, aperta o botão, e se vier "Mais alto!" tenta de novo. */
async function grita(page) {
  for (let vez = 1; vez <= 8; vez++) {
    await clica(page, 'microfone'); await ate(page, () => ['pronto', 'fraco', 'sem'].includes(document.querySelector('.voz')?.dataset.estado), 12000);
    const estado = await page.evaluate(() => document.querySelector('.voz').dataset.estado); if (estado !== 'fraco') return { estado, vez };
    await page.evaluate(async () => { for (let quieto = 0; quieto < 850;) { await new Promise(ok => setTimeout(ok, 40)); quieto = __uc.voz.medidor < .12 ? quieto + 40 : 0; } });
  }
  return { estado: 'fraco', vez: 8 };
}
/** O volume mais alto com que a voz de cada um chega aqui, em 8 s. */
const escuta = (page, lugares) => page.evaluate(async l => { const { criaMedidor } = await import('/testes/navegador/paginas/mede.js'); return Object.values(await criaMedidor(__uc)(l, 8.1)).map(m => Math.round(m.teto)); }, lugares);
/** Que níveis de voz esta página viu numa pessoa, em 8 s: 0 calado, 1 cochicho, 2 fala, 3 grito. */
const aneis = (page, lugar) => page.evaluate(async l => { const vistos = new Set(), ate = performance.now() + 8200; while (performance.now() < ate) { vistos.add(__uc.v()?.outros.find(o => o.lugar === l)?.nivel); await new Promise(ok => setTimeout(ok, 40)); } return [...vistos].sort().join(); }, lugar);
const direta = (page, lugares) => ate(page, l => l.every(x => __uc.voz.caminho(x) === 'direta'), 12000, lugares);

let paz;
try {
  const ana = await abre(); await clica(ana, 'criar'); await ate(ana, () => __uc.rede.sala && document.querySelector('.sala')); const sala = await ana.evaluate(() => __uc.rede.sala.codigo);
  let bia = await abre('?sala=' + sala); const caio = await abre('?sala=' + sala); for (const x of [bia, caio]) await ate(x, () => __uc.rede.sala && document.querySelector('.sala'), 15000);
  const [ga, gb] = await Promise.all([grita(ana), grita(bia)]); confere(ga.estado === 'pronto' && gb.estado === 'pronto', `dois ligam o microfone e gritam (${ga.vez} e ${gb.vez} tentativas)`); await clica(caio, 'sem');
  confere(await ate(ana, () => __uc.rede.sala.falta === null, 60000), 'o terceiro joga sem microfone, e a sala fica pronta'); await captura(bia, 'conversa-sala.png');
  confere((await Promise.all([direta(ana, [1, 2]), direta(bia, [0, 2]), direta(caio, [0, 1])])).every(Boolean), 'os três conversam direto');
  const naSala = await escuta(caio, [0, 1]); confere(naSala.every(x => x > -25), `quem está sem microfone ouve os dois na sala (${naSala.join(' e ')} dB)`);

  await clica(ana, 'comeca'); confere((await Promise.all([ana, bia, caio].map(x => ate(x, () => __uc.rede.estado === 'partida' && __uc.v()?.tique > 30, 20000)))).every(Boolean), 'a fuga começa');
  // ninguém joga de verdade aqui: sem polícia, sangue nem fogo, para a fuga não acabar no meio da conversa
  paz = setInterval(() => { const x = s.srv.espia(sala); if (x) { x.ferida.perdido = 0; x.viaturas.length = 0; x.policia.proxima = Infinity; x.fogo = null; } }, 50);
  const [dela, dele, anel, vazio] = await Promise.all([escuta(bia, [0]), escuta(caio, [0, 1]), aneis(bia, 0), aneis(ana, 2)]);
  confere(dela[0] > -45 && dele.every(x => x > -45), `na fuga todos se ouvem, cada um de onde está (${[...dela, ...dele].join(', ')} dB)`); confere(/2,3$/.test(anel), `o anel de quem fala mostra a fala e o grito (${anel})`); // o cochicho depende de ter havido silêncio no teste: quem prova é voz.mjs
  confere(vazio === '0', 'e o de quem está sem microfone fica apagado');

  // volta no meio da fuga, sem passar pela sala
  const { contexto } = bia; await bia.close(); await espera(1500); bia = await nova(contexto); await bia.goto(`${s.base}/?sala=${sala}`);
  for (let i = 0; i < 100 && !await espia(bia, '!!window.__uc && __uc.rede.estado === "partida" && !!__uc.v()'); i++) await espera(200); await espera(700); confere(await espia(bia, '__uc.som.ctx?.state') !== 'running', 'fecha a aba e volta pelo link: antes de qualquer tecla o navegador não deixa tocar'); await bia.bringToFront(); await bia.keyboard.press('KeyD'); await espera(300);
  confere(await espia(bia, '__uc.som.ctx?.state') === 'running', 'a primeira tecla liga o som'); confere(await direta(bia, [0, 2]) && await direta(ana, [1]), 'e a voz volta sozinha');
  const [ouve, ouvida, deNovo] = await Promise.all([escuta(bia, [0]), escuta(ana, [1]), aneis(ana, 1)]); confere(ouve[0] > -45 && ouvida[0] > -45, `os dois se ouvem de novo (${ouve[0]} e ${ouvida[0]} dB)`); confere(/2,3$/.test(deNovo), `sem gritar outra vez, o anel ainda distingue a fala do grito (${deNovo})`);
  await caio.reload(); await ate(caio, () => window.__uc?.rede?.estado === 'partida' && __uc.v(), 20000); await caio.bringToFront(); await caio.mouse.click(640, 300); await direta(caio, [0, 1]); const [volta] = await escuta(caio, [0]); confere(volta > -45, `quem está sem microfone recarrega e volta a ouvir (${volta} dB)`);
  await captura(caio, 'conversa-fuga.png'); confere(!erros.length, `nenhum erro no console ${[...new Set(erros)].slice(0, 3).join(' | ')}`);
} finally { clearInterval(paz); await b.close(); await s.fecha(); }
process.exitCode = fim() ? 0 : 1;
