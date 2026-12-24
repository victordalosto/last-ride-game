// Quem cai e volta: fecha a aba de quem está em cada função, uma por vez, e volta pelo mesmo link. Depois corta a conexão sem fechar a aba.
import { LUGARES, GENTE } from '../../regras/numeros.js';
import { comecaEtapa } from '../../regras/partida.js';
import { saiCaminhao } from '../../regras/rastreador.js';
import { palco, PAGINA } from './turma.mjs';
import { roteiro, ate, espera } from './apoio.mjs';

const { confere, captura, fim } = roteiro('queda'), p = await palco();

/** O que esta pessoa vê agora. */
const eu = page => page.evaluate(() => { const { rede, v } = __uc, x = v(); return { estado: rede.estado, lugar: rede.lugar, tique: x?.tique, prof: x?.eu.prof, func: x?.eu.func ?? null, naMao: x?.eu.naMao, x: x?.eu.x, outros: x?.outros }; });
const acha = async (ps, func) => { for (const x of ps) if ((await eu(x)).func === func) return x; return null; };

/** Anda com o teclado de verdade até aparecer o nome do lugar, e aperta E. Como gente: se passou, volta um passo; se um tranco derrubou, tenta de novo. */
async function vaiEUsa(page, nome, x, func = nome) {
  await page.bringToFront(); const olha = () => page.evaluate(() => { const { eu } = __uc.v(); return { x: eu.x, aqui: eu.frente?.nome, func: eu.func, naMao: eu.naMao }; }), tem = e => func === 'naMao' ? e.naMao === 'caixinha' : e.func === func;
  for (let i = 0; i < 24; i++) {
    const e = await olha(); if (tem(e)) return true;
    if (e.aqui === nome) { await page.keyboard.press('KeyE'); await espera(450); continue; }
    const tecla = e.x < x ? 'KeyD' : 'KeyA'; await page.keyboard.down(tecla); await espera(Math.min(900, Math.max(60, Math.abs(x - e.x) / GENTE.anda * 800))); await page.keyboard.up(tecla); await espera(300);
  }
  return false;
}

/** Fecha a aba, e em 3 s volta pelo mesmo link, no mesmo navegador. */
async function fechaEVolta(ps, page) {
  const i = ps.indexOf(page), fica = ps[(i + 1) % ps.length], antes = await eu(page), { contexto } = page;
  await page.close(); await espera(1500); const meio = await eu(fica); await espera(1500);
  const volta = ps[i] = await p.abre(`?sala=${ps.sala}`, contexto); await ate(volta, () => __uc.rede.estado === 'partida' && __uc.v()); await espera(400);
  const depois = await eu(volta), viu = await eu(fica), dele = o => o.outros.find(k => k.lugar === antes.lugar);
  return { antes, depois, volta, mesmo: depois.lugar === antes.lugar && depois.prof === antes.prof, sumiu: dele(meio), voltou: dele(viu), andou: viu.tique - meio.tique };
}

/** Quem está nesta função cai e volta para o mesmo lugar. Como ninguém pegou a função, ela ainda é dele. Na porta, volta com a caixinha na mão e vai até lá. */
async function prova(ps, func, nome, ...naPorta) {
  const r = await fechaEVolta(ps, await acha(ps, func));
  confere(!r.sumiu.ligado && r.sumiu.func === null, `${nome} fecha a aba: os outros veem, e a função fica livre`); confere(r.andou > 100, 'a fuga não para');
  confere(r.mesmo && r.voltou.ligado, `volta pelo mesmo link para o lugar ${r.depois.lugar}, ${r.depois.prof}, e os outros veem`);
  if (naPorta.length) confere(r.depois.naMao === 'caixinha' && await vaiEUsa(r.volta, ...naPorta), 'volta com a caixinha na mão, e E abre a porta de novo'); else confere(r.depois.func === func, 'e retoma a função, que ninguém tinha pegado'); return r.volta;
}

let paz;
try {
  const ps = await p.turma(3); await p.comeca(ps); await espera(800); const partida = p.s.srv.espia(ps.sala), { rastreador } = partida, gente = async page => { const { lugar } = await eu(page); return partida.gente.find(k => k.lugar === lugar); };
  // sem trânsito nem lombada: um tranco no meio derrubaria quem anda, e aqui o que se prova é a queda da conexão
  Object.assign(partida.rua, { carros: [], curvas: [], coisas: [] }); for (const k in partida.rua.prox) partida.rua.prox[k] = Infinity;
  // e ninguém joga de verdade: sem polícia, sangue nem fogo, para a fuga não acabar no meio da prova
  paz = setInterval(() => { partida.ferida.perdido = 0; partida.viaturas.length = 0; partida.policia.proxima = Infinity; partida.fogo = null; }, 50);
  const m = await prova(ps, 'volante', 'quem dirige'); await m.bringToFront(); await m.keyboard.press('KeyE'); await ate(m, () => !__uc.v().eu.func, 3000); await m.keyboard.down('KeyA'); await espera(700); await m.keyboard.up('KeyA'); await espera(300); const longe = (await eu(m)).x;
  confere(longe < 2 && await vaiEUsa(m, 'volante', LUGARES.volante), `larga o volante com E, anda até ${longe.toFixed(1)}, volta e assume de novo, com o teclado`);
  await prova(ps, 'cirurgia', 'quem opera');

  // na trava do rastreador
  partida.prazo = 1; await espera(200); rastreador.estado = 'preso'; let solto = await acha(ps, null); (await gente(solto)).x = rastreador.x; await espera(400); await vaiEUsa(solto, 'caixinha', rastreador.x);
  await prova(ps, 'caixinha', 'quem solta o rastreador');

  // com a caixinha solta na mão, e depois com ela na porta
  solto = await acha(ps, 'caixinha'); const g = await gente(solto); Object.assign(rastreador, { estado: 'solto', dentes: 4 }); Object.assign(g, { func: null, naMao: 'caixinha', x: -1 }); confere(await ate(solto, () => __uc.v()?.eu.naMao === 'caixinha', 6000), 'alguém anda com a caixinha na mão');
  const c = await fechaEVolta(ps, solto); confere(rastreador.chao !== null && c.depois.naMao === null && c.mesmo, `cai com ela: a caixinha fica no chão, em ${rastreador.chao?.toFixed(1)}, e quem voltou está de mãos vazias`);
  confere(await vaiEUsa(c.volta, 'caixinha', rastreador.chao, 'naMao'), 'e pega ela de novo com E');
  saiCaminhao(partida); await vaiEUsa(c.volta, 'porta', LUGARES.porta); partida.ferida.perdido = 0;
  await prova(ps, 'porta', 'quem está na porta', 'porta', LUGARES.porta);

  // na parada: quem opera passa para a massagem
  solto = await acha(ps, 'porta'); Object.assign(await gente(solto), { func: null, naMao: null }); Object.assign(rastreador, { estado: 'foi', chao: null }); partida.ferida.perdido = 0; comecaEtapa(partida, 'respiro'); comecaEtapa(partida, 'parada'); await espera(600);
  await prova(ps, 'massagem', 'quem faz a massagem');

  // a conexão cai com a aba aberta
  const x = ps[0], antes = await eu(x); await x.evaluate(() => { window.__estados = []; __uc.rede.aoMudar(() => window.__estados.push(__uc.rede.estado)); }); p.s.srv.corta(ps.sala, antes.lugar);
  confere(await ate(x, () => __uc.rede.estado === 'voltando', 3000), 'a conexão cai: a página diz que está voltando'); await captura(x, 'queda-voltando.png'); confere((await eu(x)).tique > 0, 'e a última cena fica na tela');
  confere(await ate(x, () => __uc.rede.estado === 'partida', 5000), 'volta sozinha'); await espera(300); const depois = await eu(x); confere(depois.lugar === antes.lugar && depois.prof === antes.prof && depois.tique > antes.tique, 'no mesmo lugar, com a mesma profissão');

  // com um só, a fuga espera
  const [a, b, d] = ps, { contexto } = b; await b.close(); await d.close(); confere(await ate(a, () => __uc.rede.sala.pausa?.length === 2, 4000), `com um só, a fuga pausa e diz quem falta: ${await a.evaluate(() => __uc.rede.sala.pausa)}`);
  await espera(400); const t = (await eu(a)).tique; await espera(1500); confere((await eu(a)).tique - t < 1, 'o tempo fica parado'); await captura(a, 'queda-pausa.png');
  const volta = await p.abre(`?sala=${ps.sala}`, contexto); confere(await ate(volta, () => __uc.rede.estado === 'partida', 4000), 'um volta'); await espera(900); confere((await eu(a)).tique > t + 30 && await a.evaluate(() => __uc.rede.sala.pausa) === null, 'e a fuga segue de onde parou');
  confere(!p.erros.length, `nenhum erro no console ${p.erros.slice(0, 3).join(' | ')}`); confere(!p.segredos.length, `${p.fotos} fotos recebidas, nenhuma com o que não devia`);
} finally { clearInterval(paz); await p.fecha(); }
process.exitCode = fim() ? 0 : 1; if (PAGINA !== '/') console.log('  (página de testes, sem as cenas)');
