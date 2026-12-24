// Ninguém no volante: quem está atrás fica sabendo. Duas pessoas online, cada uma no seu navegador e com o teclado: o Motorista larga, a trava dele segura
// e o aviso é calmo; ela acaba, e ele fica vermelho; alguém senta, e ele some. Depois, sozinho: o companheiro assume, e o aviso some sem ninguém mexer.
// uso: node testes/navegador/semNinguem.mjs
import { palco } from './turma.mjs';
import { roteiro, ate, espera } from './apoio.mjs';

const { confere, captura, fim } = roteiro('ninguém no volante'), p = await palco(); let paz;
const olha = page => page.evaluate(() => {
  const a = document.querySelector('.vazio'), v = __uc.v(), some = a.classList.contains('some');
  return { aviso: some ? null : a.classList.contains('trava') ? 'trava' : 'parando', texto: some ? '' : a.children[1].innerText, barra: +(a.lastChild.style.transform.match(/[\d.]+/)?.[0] ?? NaN), marca: !!document.querySelector('.marca.perigo'), kmh: v.van.kmh, func: v.eu.func };
});
const diz = (page, qual, ms) => ate(page, q => { const a = document.querySelector('.vazio'); return q === null ? a.classList.contains('some') : !a.classList.contains('some') && a.classList.contains('trava') === (q === 'trava'); }, ms, qual);
const osDois = async (ps, qual, ms) => (await Promise.all(ps.map(x => diz(x, qual, ms)))).every(Boolean), larga = async page => { await page.bringToFront(); await page.keyboard.press('KeyE'); return ate(page, () => !__uc.v().eu.func, 3000); }, senta = async page => { await page.keyboard.press('KeyE'); return ate(page, () => __uc.v().eu.func === 'volante', 3000); };

try {
  // a sala sorteia as profissões, e só o Motorista tem a trava. Duas voltas: a primeira troca é recusada se o outro, já pronto, tem a que se pede
  const ps = await p.turma(2); for (let vez = 0; vez < 2; vez++) for (const [i, prof] of ['moto', 'cir'].entries()) { await ps[i].evaluate(x => { __uc.rede.prof(x); }, prof); await espera(120); }
  await p.comeca(ps); await espera(900); const partida = p.s.srv.espia(ps.sala), funcs = await Promise.all(ps.map(async x => (await olha(x)).func)), moto = ps[funcs.indexOf('volante')], cir = ps[funcs.indexOf('cirurgia')];
  // rua vazia e nenhuma polícia: aqui a fuga não pode acabar, nem a rua soltar a trava antes da hora
  Object.assign(partida.rua, { carros: [], curvas: [], coisas: [] }); for (const k in partida.rua.prox) partida.rua.prox[k] = Infinity;
  paz = setInterval(() => { partida.ferida.perdido = 0; partida.viaturas.length = 0; partida.policia.proxima = Infinity; partida.fogo = null; }, 50);
  confere(moto && cir && await osDois(ps, null, 500), 'com alguém dirigindo, nenhum aviso');

  confere(await larga(moto), 'o Motorista larga o volante com E'); const t0 = Date.now(); confere(await osDois(ps, null, 100), 'na hora, nada pisca');
  confere(await osDois(ps, 'trava', 2500), 'logo depois, os dois leem que a trava segura o volante'); const a = await olha(cir); await espera(1500); const b = await olha(cir);
  confere(/A trava segura o volante/.test(a.texto) && b.barra < a.barra - .08 && a.barra < 1, `e a barra desce: ${a.barra.toFixed(2)}, ${b.barra.toFixed(2)}`); confere(!(await olha(moto)).marca, 'a marca do volante ainda não está vermelha'); await captura(cir, 'semNinguem-1-trava.png');
  confere(await osDois(ps, 'parando', 14000), `a trava acaba, e os dois leem que não há ninguém no volante (${((Date.now() - t0) / 1000).toFixed(1)} s depois)`); await espera(1200);
  const c = await olha(cir), m = await olha(moto); confere(/Ninguém no volante!\s+a van está parando: \d+ km\/h/.test(c.texto), `quem opera lê: ${c.texto.replace(/\s+/g, ' ')}`); confere(Math.abs(+c.texto.match(/\d+/)[0] - c.kmh) <= 1 && c.kmh < b.kmh, `é a velocidade de verdade, e ela cai: ${b.kmh}, ${c.kmh} km/h`);
  confere(m.marca && m.func === null, 'para quem está de pé, a marca do volante fica vermelha'); await captura(cir, 'semNinguem-2-cirurgia.png'); await captura(moto, 'semNinguem-3-van.png');
  confere(await senta(moto) && await osDois(ps, null, 1500) && !(await olha(moto)).marca, 'ele senta, e o aviso some para os dois');

  await espera(400); await Promise.all(ps.map(x => x.evaluate(() => { window.__viu = 0; window.__olho = setInterval(() => { if (!document.querySelector('.vazio').classList.contains('some')) window.__viu++; }, 15); })));
  await moto.keyboard.press('KeyE'); await ate(moto, () => !__uc.v().eu.func, 2000); await senta(moto); await espera(1500); confere((await Promise.all(ps.map(x => x.evaluate(() => { clearInterval(window.__olho); return window.__viu; })))).every(n => n === 0), 'larga e senta em seguida: o aviso nem aparece');

  // a rua faz uma curva: a trava acaba antes, e quem está atrás só pode notar pela van
  Object.assign(partida.trava, { rearma: 0, resta: 0 }); partida.van.v = 17; await espera(200); partida.rua.curvas = [{ id: 9001, z: partida.van.z + 45, comp: 30, lado: 1, forca: .8 }];
  await larga(moto); const t1 = Date.now(); let acabou = null; const espia = setInterval(() => { if (acabou === null && partida.trava.resta <= 0) acabou = Date.now(); }, 10);
  confere(await osDois(ps, 'trava', 2500), 'largou de novo, com a trava pronta'); const notou = await diz(cir, 'parando', 11000), demora = acabou === null ? NaN : (Date.now() - acabou) / 1000; clearInterval(espia);
  confere(notou && acabou - t1 < 9000 && demora < 1.6, `uma curva acaba a trava em ${((acabou - t1) / 1000).toFixed(1)} s, e o aviso muda ${demora.toFixed(1)} s depois`);

  // quem dirige não é o Motorista: não há trava, e o aviso já vem vermelho
  await senta(moto); await osDois(ps, null, 1500); const g = partida.gente.find(x => x.func === 'volante'); g.prof = 'ati'; partida.trava.rearma = 0;
  await Promise.all(ps.map(x => x.evaluate(() => { window.__calmo = false; window.__olho = setInterval(() => { if (document.querySelector('.vazio.trava:not(.some)')) window.__calmo = true; }, 15); }))); await larga(moto); const veio = await osDois(ps, 'parando', 2500);
  confere(veio && !(await Promise.all(ps.map(x => x.evaluate(() => { clearInterval(window.__olho); return window.__calmo; })))).some(Boolean), 'com outra pessoa dirigindo não há trava: o aviso já vem vermelho'); g.prof = 'moto';

  // a conexão de um cai, e a fuga dos dois espera: com tudo parado, não há o que avisar
  await cir.close(); confere(await ate(moto, () => /A fuga espera/.test(document.querySelector('.recado:not(.some)')?.textContent ?? ''), 8000) && await diz(moto, null, 1000), 'a conexão do outro cai, a fuga espera, e o aviso sai da frente');
  clearInterval(paz); await moto.close();

  // sozinho
  const so = await p.abre(); await so.evaluate(() => { __uc.joga({ missao: 'fuga', lugar: 0, dificil: false }); }); confere(await ate(so, () => __uc.v()?.eu.func === 'volante' && __uc.tela.lugar === 'volante', 60000), 'sozinho, a fuga começa'); await espera(1500);
  await larga(so); confere(await diz(so, 'trava', 2500), 'larga o volante: a trava segura'); confere(await ate(so, () => __uc.v().outros.some(o => o.func === 'volante'), 12000) && await diz(so, null, 1000), 'um companheiro assume, e o aviso some sozinho');
  confere(!p.erros.length, `nenhum erro nas páginas ${[...new Set(p.erros)].slice(0, 3).join(' | ')}`); confere(!p.segredos.length, 'ninguém recebeu o que não devia');
} catch (e) { confere(false, e.stack.slice(0, 300)); } finally { clearInterval(paz); await p.fecha(); }
process.exit(fim() ? 0 : 1);
