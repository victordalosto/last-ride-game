// A sala: um cria, dois entram pelo link, o quarto é recusado, código errado é avisado, e um só não começa.
import { palco, PAGINA } from './turma.mjs';
import { roteiro, ate } from './apoio.mjs';

const { confere, captura, fim } = roteiro('entrada'), p = await palco();
/** No jogo de verdade, confere o que a pessoa lê na tela. */
const le = async (page, texto) => { if (PAGINA === '/') confere(await ate(page, t => document.body.innerText.includes(t), 9000, texto), `na tela: "${texto}"`); };
try {
  const a = await p.entra(), sala = await a.evaluate(() => ({ ...__uc.rede.sala })), falta = page => page.evaluate(async () => (await import('/rede.js')).textoDaFalta(__uc.rede.sala, __uc.rede.lugar));
  confere(/^[A-Z]{3}\d[A-Z]\d\d$/.test(sala.codigo) && sala.link === `${p.s.base}/?sala=${sala.codigo}`, `sala ${sala.codigo}, link ${sala.link}`); confere(sala.soLocal === true, 'avisa que o link só abre neste computador');
  confere(await falta(a) === 'Falta mais uma pessoa.', `sozinho: "${await falta(a)}"`); await le(a, 'Falta mais uma pessoa.'); await le(a, sala.codigo); await le(a, 'Este link só abre neste computador.'); await a.evaluate(() => { __uc.rede.pronto({ mic: false }); __uc.rede.comeca(); }); await new Promise(ok => setTimeout(ok, 300)); confere(await a.evaluate(() => __uc.rede.estado) === 'sala', 'um só não começa');
  const busca = `?sala=${sala.codigo}`, b = await p.abre(busca), c = await p.abre(busca); confere(await ate(b, () => __uc.rede.estado === 'sala') && await ate(c, () => __uc.rede.sala?.gente.length === 3), 'dois entram pelo link');
  const profs = await c.evaluate(() => __uc.rede.sala.gente.map(g => g.prof)); confere(new Set(profs).size === 3, `cada um com a sua profissão: ${profs}`);
  confere(await falta(b) === 'Falta o seu grito.', `quem ainda não gritou lê "${await falta(b)}"`); await le(b, 'Falta o seu grito.'); await b.evaluate(() => __uc.rede.pronto({ mic: false })); await ate(a, () => __uc.rede.sala.falta.grito.length === 1); const quem = await falta(a); confere(/^Falta (o Motorista|o Cirurgião|a Atiradora) gritar\.$/.test(quem), `quem já gritou lê "${quem}"`);
  const minha = await c.evaluate(() => __uc.rede.sala.gente[2].prof), dele = await c.evaluate(() => __uc.rede.sala.gente[1].prof); await c.evaluate(x => __uc.rede.prof(x), dele); await new Promise(ok => setTimeout(ok, 200)); confere(await c.evaluate(() => __uc.rede.sala.gente[2].prof) === minha, 'não dá para tomar a profissão de quem está pronto');
  await captura(b, 'entrada-sala.png');
  const d = await p.abre(busca); confere(await ate(d, () => __uc.rede.estado === 'cheia'), 'o quarto é recusado: a van está cheia'); await le(d, 'Esta van está cheia.'); const e = await p.abre('?sala=ZZZ9Z99'); confere(await ate(e, () => __uc.rede.estado === 'naoexiste'), 'código errado é avisado'); await le(e, 'Esta sala não existe mais.');
  await c.evaluate(() => __uc.rede.pronto({ mic: false })); await ate(a, () => __uc.rede.sala.falta === null, 60000); confere(await falta(a) === null, 'com todos prontos, não falta nada'); await p.comeca([b, a, c]);
  const comecou = await Promise.all([a, b, c].map(x => ate(x, () => __uc.rede.estado === 'partida' && __uc.v()?.tique > 30))); confere(comecou.every(Boolean), 'a fuga começa para os três');
  const outraAba = await p.abre(busca, a.contexto); confere(await ate(outraAba, () => __uc.rede.estado === 'cheia'), 'uma segunda aba do mesmo navegador não toma o lugar da primeira'); confere(await a.evaluate(() => __uc.rede.estado) === 'partida', 'e a primeira segue jogando');
  confere(!p.segredos.length && p.fotos > 20, `${p.fotos} fotos recebidas, nenhuma com o que não devia ${[...new Set(p.segredos)]}`); confere(!p.erros.length, `nenhum erro no console ${p.erros.slice(0, 3).join(' | ')}`);
} finally { await p.fecha(); }
process.exitCode = fim() ? 0 : 1; if (PAGINA !== '/') console.log('  (página de testes, sem as cenas)');
