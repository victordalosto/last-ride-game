// Três navegadores com microfone falso conversam: direto e pelo servidor. Mede o que chega em cada ouvido: a voz vem inteira de qualquer canto da van.
import { navegador, servidor, roteiro, ate, espera } from './apoio.mjs';
import { microfoneFalso } from './vozfalsa.mjs';
import { caminho, comGrito, abafa, barulho } from '../../regras/voz.js';
import { LUGARES } from '../../regras/numeros.js';

const { confere, fim } = roteiro('voz'), s = await servidor(), outroNome = '--host-resolver-rules=MAP sem-https.exemplo.test 127.0.0.1';
const b = await navegador([...microfoneFalso(), outroNome]), semLicenca = await navegador([...microfoneFalso({ libera: false }), outroNome]); // o segundo é onde a pessoa nega o microfone
const erros = [];

async function abre({ base = s.base, busca = '', negado = false } = {}) {
  const c = await (negado ? semLicenca : b).createBrowserContext(); if (negado) await c.overridePermissions(s.base, []);
  const p = await c.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if ((m.type() === 'warn' || m.type() === 'error') && !m.location().url?.endsWith('favicon.ico')) erros.push(m.text()); });
  await p.goto(`${base}/testes/navegador/paginas/voz.html${busca}`); await ate(p, () => !!window.__p); return p;
}
/** Três pessoas na mesma sala, com o microfone ligado. */
async function turma(busca = '', n = 3) {
  const ps = []; let sala = null;
  for (let i = 0; i < n; i++) { const p = await abre({ busca }); await p.evaluate(x => { __p.rede.entra(x); }, sala); await ate(p, () => __p.rede.sala); sala ??= await p.evaluate(() => __p.rede.sala.codigo); ps.push(p); }
  const mic = await Promise.all(ps.map(p => p.evaluate(() => __p.voz.microfone()))); confere(mic.every(m => m.ok), `microfone ligado nos ${n} ${JSON.stringify(mic.map(m => m.motivo))}`);
  return { ps };
}

// ---------- o que cada ouvido recebe ----------
const van = (o = {}) => barulho({ v: 4, sirene: false, viaturas: [], porta: false, janela: true, x: 0, ...o }).total, base = abafa(van());
// o que o servidor manda sobre a voz de cada um ainda cai com a distância, a parede e o barulho: é por isso que os casos continuam aqui, e o ouvido não pode ligar
const CASOS = {
  'perto': [0, .8, {}], 'longe, na mesma parte da van': [-4.4, 1.0, {}], 'da cabine para a ferida, janelinha aberta': [LUGARES.volante, LUGARES.ferida, {}], 'da cabine para a ferida, janelinha fechada': [LUGARES.volante, LUGARES.ferida, { janela: false }],
  'perto, com a sirene roubada': [0, .8, { sirene: true }], 'longe, gritando': [-4.4, 1.0, { nivel: 3 }],
};
const conta = ([de, para, { janela = true, sirene = false, nivel = 2 }]) => { const c = comGrito(caminho(de, para, janela), nivel); return { vol: c.vol * abafa(van({ sirene, janela, x: para })) / base, corte: c.corte }; };
const LACO = 8.1, OUVIDOS = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]]; // [quem ouve, quem fala]

async function mede(ps, casos) {
  await Promise.all(ps.map((p, i) => p.evaluate(vs => __p.voz.quadro({ outros: vs }), OUVIDOS.map(([o, f], k) => ({ o, f, k })).filter(x => x.o === i).map(x => ({ lugar: x.f, ligado: true, lado: 1, voz: conta(CASOS[casos[x.k]]) }))))); await espera(500);
  const r = await Promise.all(ps.map((p, i) => p.evaluate((l, seg) => __p.mede(l, seg), OUVIDOS.filter(x => x[0] === i).map(x => x[1]), LACO)));
  return OUVIDOS.map(([o, f]) => r[o][f]);
}

async function confereCaminho(ps, nome) {
  const nomes = Object.keys(CASOS), perto = await mede(ps, OUVIDOS.map(() => 'perto')), cada = await mede(ps, nomes);
  confere(perto.every(p => p.tudo > -32), `${nome}: todos se ouvem de perto (${perto.map(p => p.tudo.toFixed(0)).join(', ')} dB)`);
  nomes.forEach((n, i) => {
    const deu = cada[i].tudo - perto[i].tudo, agudo = cada[i].alto - perto[i].alto;
    confere(Math.abs(deu) < 2 && agudo > -2.5, `${nome}: ${n.padEnd(42)} chega igual: ${deu.toFixed(1)} dB, agudos ${agudo.toFixed(1)}`);
  });
  // quem caiu da conexão fica mudo, e volta
  await ps[0].evaluate(() => __p.voz.quadro({ outros: [{ lugar: 1, ligado: false, lado: 1 }] })); await espera(700); const caiu = await ps[0].evaluate(async l => (await __p.mede([1], l))[1].teto, LACO); confere(caiu < -55, `${nome}: quem caiu da conexão fica mudo (${caiu.toFixed(0)} dB)`);
  await ps[0].evaluate(() => __p.voz.quadro({ outros: [{ lugar: 1, ligado: true, lado: 1 }] }));
}

try {
  const { ps } = await turma(), t0 = Date.now();
  const direto = await Promise.all(ps.map((p, i) => ate(p, eu => [0, 1, 2].filter(l => l !== eu).every(l => __p.voz.caminho(l) === 'direta'), 9000, i))); confere(direto.every(Boolean), `voz direta entre os três em ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  // o "segura!": espera o silêncio do arquivo, e aí testa
  const provas = await Promise.all(ps.map(p => p.evaluate(async () => {
    const silencio = async ms => { for (let quieto = 0; quieto < ms;) { await new Promise(ok => setTimeout(ok, 40)); quieto = __p.voz.medidor < .12 ? quieto + 40 : 0; } };
    // o único silêncio que passa de um segundo é o que vem antes do grito
    await silencio(900); const fases = new Set(), r = await __p.voz.testa(x => fases.add(x.fase)); const niveis = {}, fim = performance.now() + 8200;
    while (performance.now() < fim) { await new Promise(ok => setTimeout(ok, 30)); niveis[__p.voz.nivel] = (niveis[__p.voz.nivel] ?? 0) + 1; }
    return { ...r, fases: [...fases], niveis };
  })));
  for (const [i, r] of provas.entries()) { confere(r.ok && r.grito - r.piso > 18, `teste do "segura!" ${i}: piso ${r.piso.toFixed(0)}, grito ${r.grito.toFixed(0)} dB, ${r.fases.join(' e ')}`); const total = Object.values(r.niveis).reduce((a, x) => a + x, 0), parte = n => (r.niveis[n] ?? 0) / total; confere([1, 2, 3].every(n => parte(n) > .08), `cochicho, fala e grito reconhecidos: ${[0, 1, 2, 3].map(n => Math.round(parte(n) * 100) + '%').join(' / ')}`); }

  await confereCaminho(ps, 'direta');
  const panico = await ps[0].evaluate(async () => { const { tudo } = (await __p.mede([1], .3))[1]; return tudo; }); confere(Number.isFinite(panico), 'nenhum número quebrado no caminho do som');
  await ps[1].evaluate(() => __p.voz.mudo(true)); await espera(600); const calado = await ps[0].evaluate(async () => (await __p.mede([1], 8.1))[1].teto); confere(calado < -55, `mudo: chega ${calado.toFixed(0)} dB`);

  await Promise.all(ps.map(p => p.close()));

  // quem não tem microfone também ouve
  await Promise.all([['microfone negado', { negado: true }, 'negado', /não deixou/], ['endereço sem https', { base: s.base.replace('127.0.0.1', 'sem-https.exemplo.test') }, 'inseguro', /https/]].map(async ([nome, op, motivo, diz]) => {
    const fala = await abre(); await fala.evaluate(() => { __p.rede.entra(); }); await ate(fala, () => __p.rede.sala); const sala = await fala.evaluate(async () => { await __p.voz.microfone(); return __p.rede.sala.codigo; });
    const p = await abre(op); await p.evaluate(x => { __p.rede.entra(x); }, sala); await ate(p, () => __p.rede.sala); const m = await p.evaluate(() => __p.voz.microfone());
    confere(!m.ok && m.motivo === motivo && diz.test(m.texto) && /joga igual/.test(m.texto), `${nome}: "${m.texto}"`);
    await ate(p, () => __p.voz.caminho(0), 9000); const por = await p.evaluate(() => __p.voz.caminho(0)), ouve = por && await p.evaluate(() => __p.mede([0], 8.1)); confere(ouve && ouve[0].tudo > -32, `${nome}: não fala, mas ouve o outro (${por}, ${ouve ? ouve[0].tudo.toFixed(0) : '—'} dB)`);
    await p.evaluate(() => __p.rede.pronto({ mic: false })); confere(await ate(p, () => __p.rede.sala.gente[1].pronto && __p.rede.sala.gente[1].mic === false, 2000), `${nome}: o lugar conta como pronto`);
    await fala.close(); await p.close();
  }));

  // ---------- cada um na sua casa: a conversa direta não fecha, e a voz passa pelo servidor ----------
  const longe = await turma('?outraCasa', 2), t0b = Date.now(), chegou = await Promise.all(longe.ps.map((p, i) => ate(p, l => __p.voz.caminho(l) === 'servidor', 12000, 1 - i))), demorou = (Date.now() - t0b) / 1000;
  confere(chegou.every(Boolean) && demorou < 8, `casas diferentes: a direta não fecha, e a voz passa pelo servidor em ${demorou.toFixed(1)} s`);
  const furos = await Promise.all(longe.ps.map((p, i) => p.evaluate((l, seg) => __p.mede.maiorSilencio(l, seg), 1 - i, 55))); confere(furos.every(f => f < 3), `e não some enquanto a direta tenta de novo: o maior silêncio em 55 s foi de ${furos.map(f => f.toFixed(1)).join(' e ')} s (o do arquivo é de 2)`);
  await Promise.all(longe.ps.map(p => p.close()));

  // ---------- o plano B: tudo pelo servidor ----------
  const t = await turma('?semDireta'), t1 = Date.now();
  const servidorOk = await Promise.all(t.ps.map((p, i) => ate(p, eu => [0, 1, 2].filter(l => l !== eu).every(l => __p.voz.caminho(l) === 'servidor'), 9000, i))); confere(servidorOk.every(Boolean), `sem voz direta, passa pelo servidor em ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  await espera(LACO * 1000); await confereCaminho(t.ps, 'servidor'); // uma volta do arquivo, para o jogo conhecer o volume de cada um
  confere(!erros.length, `nenhum erro no console ${erros.slice(0, 3).join(' | ')}`);
} finally { await Promise.all([b.close(), semLicenca.close()]); await s.fecha(); }
process.exitCode = fim() ? 0 : 1;
