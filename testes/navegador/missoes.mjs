// Abre as seis missoes com cada um dos tres personagens e joga alguns segundos de cada uma, com o companheiro nas maos da pessoa.
// Confere que a cena certa abre, que nada da erro e que o tempo anda. Fotografa todas em testes/saida/missao-*.png.
// uso: node testes/navegador/missoes.mjs [missao ...] [--segundos=4]     Sem a placa de video, tres paginas ao mesmo tempo
import { abreChrome, abreJogo, vigia } from './chrome.mjs';
import { ate, espera, roteiro } from './apoio.mjs';

const TODAS = ['primeira', 'apagao', 'nacola', 'bipe', 'coracao', 'fuga'], PROFS = ['moto', 'cir', 'ati'], pedidas = process.argv.slice(2).filter(a => TODAS.includes(a));
const segundos = +(process.argv.find(a => a.startsWith('--segundos='))?.split('=')[1] ?? 4), { confere, captura, fim } = roteiro('as missoes, com cada personagem');
const jogo = await abreJogo(), nav = await abreChrome({ notebook: true }), fila = (pedidas.length ? pedidas : TODAS).flatMap(m => PROFS.map((prof, lugar) => ({ m, prof, lugar }))), visto = [];

/** Alguem joga no lugar da pessoa, com as mesmas teclas que ela teria. */
const poeRobo = async () => {
  const { criaPessoa } = await import('/testes/apoio/pessoa.js'), solo = __uc.solo, quadro = solo.quadro, joga = criaPessoa(solo); let teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] };
  solo.quadro = (agora, dela) => { const q = quadro.call(solo, agora, teclas); if (q) teclas = joga(q.v, q.ev); return Object.assign(dela, teclas) && q; }; // a seta do mouse vai aonde ele mira
};

async function pagina() {
  // cada uma na sua janela: aba que fica atras nao desenha
  const pg = await (await nav.createBrowserContext()).newPage(), erros = vigia(pg); await pg.setViewport({ width: 1280, height: 720 }); await pg.goto(jogo.url + '/?qualidade=baixa'); await ate(pg, () => window.__uc?.tela, 30000);
  for (let x; (x = fila.shift());) {
    erros.length = 0; const { m, prof, lugar } = x;
    await pg.evaluate((m, lugar) => { __uc.joga({ missao: m, lugar, dificil: false }); }, m, lugar);
    let abriu = false; // se a pagina deu erro, nao adianta esperar
    for (const limite = Date.now() + 20000; !abriu && !erros.length && Date.now() < limite;) abriu = await ate(pg, m => __uc.v()?.missao?.id === m && __uc.v().tique > 5 && !!__uc.tela?.lugar, 400, m);
    if (abriu) { await pg.evaluate(poeRobo); await espera(segundos * 1000); await captura(pg, `missao-${m}-${prof}.png`); }
    const v = abriu && await pg.evaluate(() => { const v = __uc.v(); return { prof: v.eu.prof, func: v.eu.func, tique: v.tique, lugar: __uc.tela.lugar, meta: document.querySelector('.meta span')?.textContent, metas: v.missao.metas?.map(q => q.o ?? q.nome ?? q) }; });
    confere(abriu && v.prof === prof && v.tique > segundos * 30 && !erros.length, `${m} com ${prof}: ${abriu ? `${v.func ?? 'andando'}, tela ${v.lugar}, "${v.meta}"` : 'nao abriu'}${erros.length ? '  ' + erros.slice(0, 2).join(' | ').slice(0, 200) : ''}`);
    if (v) visto.push({ m, ...v });
  }
  await pg.close();
}
try {
  await Promise.all([pagina(), pagina(), pagina()]);
  if (!pedidas.length) confere(new Set(TODAS.map(m => JSON.stringify(visto.filter(x => x.m === m).map(x => x.metas)))).size === 6, 'cada missao pede uma coisa diferente');
} finally { await nav.close(); await jogo.fecha(); }
process.exitCode = fim() ? 0 : 1;
