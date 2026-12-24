// Os três acasos num navegador de verdade, com teclado e mouse: a abelha pousa, espera, se irrita, pica ou vai embora; o que passa na rua se ouve e se
// vê; e o rádio liga na batida. Sozinho, e com três pessoas em três navegadores. A hora de cada um é adiantada por aqui; o resto é o jogo.
// uso: node testes/navegador/acasos.mjs [--so=abelha | --so=rua | --so=juntos]     As partes não dependem uma da outra, e rodam ao mesmo tempo
import { EVENTOS, PASSO } from '../../regras/numeros.js';
import { ate, espera, roteiro } from './apoio.mjs';
import { palco } from './turma.mjs';

const so = process.argv.find(a => a.startsWith('--so='))?.slice(5), { confere, captura, fim } = roteiro('os acasos'), { abelha: ABELHA, rua: RUA, radio: RADIO } = EVENTOS;

/** O aviso da abelha, se está mesmo na tela, e quantas outras dicas aparecem junto. */
const aviso = page => page.evaluate(() => { const d = document.querySelector('.dica.bicho'); return d?.checkVisibility() ? { texto: d.textContent, brava: d.classList.contains('brava'), outras: [...document.querySelectorAll('.dica:not(.bicho)')].filter(x => x.checkVisibility() && +getComputedStyle(x).opacity > .05).length } : null; });
const vejo = page => page.evaluate(() => { const { abelha, daRua, radio, eu, tique } = __uc.v(); return { abelha, daRua, radio, treme: eu.treme, tique, func: eu.func }; });
const daVezEm = (page, fase, ms = 9000) => ate(page, f => __uc.v()?.abelha?.fase === f, ms, fase);
/** Segura a polícia, o trânsito e o amigo onde estão: aqui se provam os acasos, e não a fuga. */
const acalma = p => { p.policia.cerco = 0; p.coracao.gasto = 0; p.ferida.perdido = 0; p.viaturas.length = 0; p.rua.carros.length = 0; p.rua.coisas.length = 0; };

/** Uma página com o jogo de quem joga sozinho. Anota cada gravação que começa a tocar: quanto dura, de que ponto começa, e daqui a quanto. */
async function paginaSozinho(t) {
  const page = await (await t.b.createBrowserContext()).newPage(), { erros } = t, buscou = []; await page.setViewport({ width: 1280, height: 720 });
  page.on('request', q => buscou.push(new URL(q.url()).pathname)); page.on('pageerror', e => erros.push(e.message)); page.on('console', m => { if (['error', 'warn'].includes(m.type()) && !/favicon/.test(m.location().url ?? '')) erros.push(m.text()); });
  await page.evaluateOnNewDocument(() => {
    window.__tocou = []; const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (em = 0, de = 0, ...r) { window.__tocou.push({ dura: this.buffer.duration, de, falta: em - this.context.currentTime }); return start.call(this, em, de, ...r); };
  });
  await page.goto(t.s.base + '/?qualidade=baixa'); await ate(page, () => window.__uc?.tela, 30000);
  return {
    page, buscou,
    async comeca(missao, lugar) {
      await page.evaluate((m, l) => { __uc.joga({ missao: m, lugar: l, dificil: false }); }, missao, lugar);
      await ate(page, (m, l) => { const v = __uc.v(); return v?.missao?.id === m && v.eu.lugar === l && v.tique > 20 && __uc.solo.partida.tique > 20 && __uc.tela?.lugar; }, 30000, missao, lugar);
      await page.evaluate(f => { const { acaso } = __uc.solo.partida, acalma = eval(f); Object.assign(acaso.rua, { falta: 1e9, passa: null }); acaso.abelha.veio = true; clearInterval(window.__calma); window.__calma = setInterval(() => acalma(__uc.solo.partida), 30); }, acalma.toString());
    },
    vem: () => page.evaluate(() => { Object.assign(__uc.solo.partida.acaso.abelha, { hora: 0, veio: false, fase: null }); }),
    toca: async seg => (await page.evaluate(() => __tocou)).findLast(x => Math.abs(x.dura - seg) < .5),
  };
}

async function abelha() {
  const t = await palco(); try {
    const { page, buscou, comeca, vem } = await paginaSozinho(t), solta = async () => { await daVezEm(page, 'pousada'); await espera(ABELHA.tolera * 1000 + 200); };
    await comeca('fuga', 0); confere(!buscou.some(u => /(imagens|sons)\/abelha|sons\/(rua|radio)\/|porta\/(ovo|amor|funk|pivete)|malhas\/(ovo|amor|funk|pivete)/.test(u)), 'nada dos acasos é baixado antes da hora'); confere(!await aviso(page), 'sem abelha não há aviso');
    await vem(); confere(await daVezEm(page, 'chega'), 'ela chega'); await espera(900); const a1 = await aviso(page); confere(a1?.texto === 'uma abelha!', `o aviso: ${a1?.texto}`);
    confere(await daVezEm(page, 'pousada'), 'e pousa'); await espera(300); const a2 = await aviso(page); confere(a2?.texto === 'não se mexa' && !a2.brava && a2.outras === 0, `o aviso: ${a2?.texto}, sem outra dica na frente`); await captura(page, 'acaso-1-pousada.png');
    confere(await daVezEm(page, 'vai', ABELHA.fica * 1000 + 4000) && !(await vejo(page)).treme && !await aviso(page), 'parado os dez segundos: ela vai embora, o aviso some, e a mão não treme');
    await espera(1600); await vem(); await solta(); await page.keyboard.press('ArrowRight', { delay: 120 }); await espera(150); const toque = await vejo(page); confere(toque.abelha?.fase === 'pousada' && toque.abelha.agita > .1, `um toque curto ela perdoa, mas se agita (${toque.abelha?.agita.toFixed(2)})`);
    await page.keyboard.down('Space'); await espera(700); await page.keyboard.up('Space'); const espaco = await vejo(page); confere(espaco.abelha?.fase === 'pousada' && espaco.abelha.agita < toque.abelha.agita, 'a barra de espaço não conta');
    await page.keyboard.down('ArrowRight'); const avisou = await ate(page, () => document.querySelector('.dica.bicho')?.classList.contains('brava'), 2000); await captura(page, 'acaso-2-brava.png'); const picou = await ate(page, () => { const v = __uc.v(); if (v?.abelha?.fase === 'picou') window.__dor = Math.max(window.__dor ?? 0, v.eu.treme); return window.__dor > .9; }, 3000); await page.keyboard.up('ArrowRight'); const dor = await page.evaluate(() => window.__dor); // lida na hora, porque depois passa; no primeiro quadro ainda está subindo
    confere(avisou && picou && dor > .9, `segurou a seta: ela se agita, pica, e a mão treme (${dor})`); await espera(500); confere(!await aviso(page), 'picou, e o aviso some'); await captura(page, 'acaso-3-picou.png');
    // com o mouse, na cirurgia
    await comeca('fuga', 1); await ate(page, () => __uc.v().eu.func === 'cirurgia', 15000); await page.mouse.move(640, 420); await vem(); await solta();
    for (let i = 0; i < 20; i++) { await page.mouse.move(640 + i % 2, 420); await espera(40); } const tremidinho = await vejo(page); confere(tremidinho.abelha?.fase === 'pousada' && tremidinho.abelha.agita < .35, `o tremidinho do mouse não conta (${tremidinho.abelha?.agita.toFixed(2)})`);
    await page.mouse.move(820, 500, { steps: 6 }); confere(await daVezEm(page, 'picou', 2000), 'mexeu o mouse de verdade: pica');
    await espera(1600); await vem(); await daVezEm(page, 'pousada'); await espera(300); await page.keyboard.press('Digit1'); confere(await ate(page, () => __uc.solo.partida.gente[1].picada > 0 && __uc.v().eu.lugar === 0, 3000), 'virar outra pessoa com ela na mão é se mexer: pica a que ficou');
    confere(!t.erros.length, `sem erro na página ${t.erros.slice(0, 3).join(' | ')}`);
  } finally { await t.fecha(); }
}

async function rua() {
  const t = await palco(); try {
    const { page, comeca, toca } = await paginaSozinho(t); await comeca('fuga', 0);
    /** Pula para este ponto do som, com o veículo já no lugar em que estaria. */
    const pula = (seg, dz) => page.evaluate((s, dz) => { const q = __uc.solo.partida.acaso.rua.passa; q.inicio -= Math.round((s - q.t) * 60); q.t = s; q.dz = dz; }, seg, dz);
    for (const [qual, { tipo, dura }] of RUA.sons.entries()) {
      if (qual === 3) continue; // o outro funk é o mesmo carro
      await page.evaluate(q => { __tocou.length = 0; Object.assign(__uc.solo.partida.acaso.rua, { passa: null, fila: [q], falta: 0 }); }, qual); await ate(page, () => __uc.v().daRua, 3000); await espera(1500); const marcada = await toca(dura);
      const meio = RUA.antes + dura * .6; await pula(meio, 4); const viu = await ate(page, t => { const { passa, z } = __uc.v().rua; return passa?.tipo === t && passa.z > z + 3; }, 12000, tipo); await espera(1200); const nova = await toca(dura);
      confere(viu && marcada?.falta > .5 && nova && Math.abs(nova.de - dura * .6) < 1, `${tipo}: a gravação espera ele chegar (${marcada?.falta.toFixed(1)} s), e quem pega no meio entra no segundo ${nova?.de.toFixed(1)}`);
      if (!qual) {
        await page.keyboard.press('Escape'); await espera(900); await page.evaluate(() => { __tocou.length = 0; }); await espera(400); const calado = !await toca(dura); await page.keyboard.press('Escape'); await ate(page, d => __tocou.some(x => Math.abs(x.dura - d) < .5), 3000, dura); const volta = await toca(dura), v = await vejo(page);
        confere(calado && !!volta && Math.abs(volta.de - ((v.tique - v.daRua.inicio) * PASSO - RUA.antes)) < 1, `na pausa o som para, e na volta segue de onde estava (segundo ${volta?.de.toFixed(1)})`);
      }
      // adiantado o bastante para quem dirige ver
      await pula(RUA.antes + dura * .8, 6); await espera(500); const onde = await page.evaluate(() => { const { passa, z } = __uc.v().rua; return passa ? passa.z - z : null; }); confere(onde > 3.5 && onde < 40, `${tipo}: quem dirige vê ele ${onde?.toFixed(1)} m à frente`); await captura(page, `acaso-4-${tipo}.png`);
    }
    // o rádio: bate num carro parado, com a sorte da batida já escolhida
    await comeca('fuga', 0); await page.evaluate(async chance => {
      const { dado } = await import('/regras/sorteio.js'); let boa = 1; while (dado({ dado: boa }) >= chance) boa++;
      const p = __uc.solo.partida, { radio } = p.acaso; Object.assign(radio, { trava: 0, fila: [4], toca: null }); __tocou.length = 0; clearInterval(window.__calma);
      window.__calma = setInterval(() => { p.acaso.dado = boa; p.policia.cerco = 0; p.coracao.gasto = 0; p.ferida.perdido = 0; p.viaturas.length = 0; p.rua.coisas.length = 0; p.rua.carros = radio.toca ? [] : p.rua.carros.filter(c => c.id >= 1e4 && c.z > p.van.z - 2); if (!radio.toca && !p.rua.carros.length) p.rua.carros.push({ id: 1e4 + p.tique, tipo: 'carro', z: p.van.z + 16, x: -3.55, v: 6, cruzeiro: 6, faixa: 1, cor: .5, freia: false, troca: Infinity }); p.van.x = -3.55; }, 30);
    }, RADIO.chance);
    await page.keyboard.down('ArrowUp'); const ligou = await ate(page, () => __uc.v().radio, 40000); await page.keyboard.up('ArrowUp'); await espera(1500); const r = await toca(RADIO.dura[4]);
    confere(ligou && !!r, `bateu num carro parado, e o rádio liga${r ? `, e fala depois de ${r.falta.toFixed(1)} s de chiado` : ''}`); await captura(page, 'acaso-5-radio.png');
    confere(!t.erros.length, `sem erro na página ${t.erros.slice(0, 3).join(' | ')}`);
  } finally { await t.fecha(); }
}

async function juntos() {
  const t = await palco(); try {
    const ps = await t.turma(3); await t.comeca(ps); const p = t.s.srv.espia(ps.sala), { acaso } = p; acaso.rua.falta = 1e9; const calma = setInterval(() => acalma(p), 30); await espera(1500);
    try {
      Object.assign(acaso.abelha, { hora: 0, veio: false }); for (let i = 0; i < 60 && acaso.abelha.fase !== 'pousada'; i++) await espera(100); const { lugar } = acaso.abelha; await espera(500);
      const vs = await Promise.all(ps.map(vejo)), av = await Promise.all(ps.map(aviso)); confere(vs.filter(v => v.abelha).length === 1 && !!vs[lugar].abelha && av.filter(Boolean).length === 1 && !!av[lugar], `só quem está com ela (lugar ${lugar}) vê a abelha e o aviso`); await captura(ps[lugar], 'acaso-6-online.png');
      const { func } = vs[lugar], dela = ps[lugar], tecla = func === 'volante' ? 'ArrowLeft' : 'KeyA'; await espera(900); await dela.bringToFront(); if (func && func !== 'volante') { await dela.mouse.move(300, 300); await dela.mouse.move(900, 560, { steps: 8 }); } else await dela.keyboard.down(tecla);
      let picou = false; for (let i = 0; i < 30 && !picou; i++) { await espera(60); picou = p.gente[lugar].picada > 0; } await dela.keyboard.up(tecla); await espera(300);
      const outros = await Promise.all(ps.map(x => x.evaluate(l => __uc.v().outros.find(o => o.lugar === l)?.treme ?? null, lugar))); confere(picou && outros.filter(x => x !== null).every(x => x > .9), 'mexeu: pica, e os outros veem a mão dessa pessoa tremer');
      Object.assign(acaso.rua, { passa: null, fila: [2], falta: 0 }); acaso.radio.toca = { qual: 1, inicio: p.tique }; await espera(2500); const q = await Promise.all(ps.map(vejo)), ts = q.map(v => v.tique);
      confere(q.every(v => v.daRua?.qual === 2 && v.daRua.inicio === q[0].daRua.inicio && v.radio?.qual === 1 && v.radio.inicio === q[0].radio.inicio), 'os três recebem o mesmo som da rua e o mesmo rádio, com a mesma hora de começo'); confere(Math.max(...ts) - Math.min(...ts) < 20, `e estão no mesmo ponto (${((Math.max(...ts) - Math.min(...ts)) * PASSO).toFixed(2)} s entre o primeiro e o último)`);
      // um demora a ir embora, e o próximo entra na mesma hora: por um instante a rua que se vê já é a do novo, e o som que se ouve ainda é o do outro
      for (const [sai, entra] of [[0, 2], [4, 3], [1, 2]]) {
        Object.assign(acaso.rua, { passa: { qual: sai, inicio: p.tique - 600, t: 10, dz: -90, x: 2.6, v: 0, vx: 0 }, fila: [entra], falta: 1e9 }); await espera(500); acaso.rua.falta = 0; acaso.rua.passa.t = 1e3; await espera(700);
        confere((await Promise.all(ps.map(vejo))).every(v => v.daRua?.qual === entra), `saiu o ${RUA.sons[sai].tipo}, entrou o ${RUA.sons[entra].tipo}, e os três seguem jogando`);
      }
      confere(!t.segredos.length, `ninguém recebeu o que não devia ${t.segredos.slice(0, 2).join(' | ')}`); confere(!t.erros.length, `sem erro nas páginas ${t.erros.slice(0, 3).join(' | ')}`);
    } finally { clearInterval(calma); }
  } finally { await t.fecha(); }
}

const PARTES = { abelha, rua, juntos };
await Promise.all(Object.entries(PARTES).filter(([n]) => !so || n === so).map(([n, f]) => f().catch(e => confere(false, `${n}: ${e.stack}`))));
process.exitCode = fim() ? 0 : 1;
