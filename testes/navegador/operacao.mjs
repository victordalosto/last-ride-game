// A cirurgia online, com teclado e mouse de verdade: numa página alguém dirige, na outra alguém corta, tira a bala e costura. De perto e
// com a rede ruim. A rede não pode mudar o resultado: quem segue a linha não risca, quem corrige a mão salva, e quando machuca é porque na
// tela dele, naquele quadro, a ponta estava fora.
//   node testes/navegador/operacao.mjs               as três distâncias, uma depois da outra, uns 3 minutos
//   node testes/navegador/operacao.mjs --longe=90    só uma. Dá para rodar as três ao mesmo tempo
import { palco } from './turma.mjs';
import { roteiro, ate, espera } from './apoio.mjs';
import { feridaParaTela, naVista } from '../../regras/bala.js';
import { pontoEm, aoLado } from '../../regras/corte.js';
import { PINCA, ANEL, LAMINA, COSTURA } from '../../regras/numeros.js';

const { confere, captura, fim } = roteiro('operacao'), so = process.argv.find(a => a.startsWith('--longe='))?.split('=')[1];
const REACAO = 230, CORRIGE = [['ArrowLeft', 500], ['ArrowRight', 650], ['ArrowDown', 420], ['ArrowUp', 700], ['ArrowRight', 800], ['ArrowDown', 550]]; // ms: de ver a mão ir embora até corrigir, e quanto dura cada manobra
const PARADA = [['ArrowRight', 900], ['ArrowLeft', 900], ['ArrowRight', 1000]]; // sem corrigir

async function opera(longe) {
  const p = await palco({ longe, semente: 5 }), diz = `rede com ${longe * 2} ms de ida e volta`;
  try {
    const ps = await p.turma(2); for (const [i, prof] of ['moto', 'cir'].entries()) await ps[i].evaluate(x => { __uc.rede.prof(x); }, prof);
    await espera(400 + longe * 4); await ate(ps[0], () => __uc.rede.sala.falta === null, 60000); // trocar de profissão baixa outras imagens
    const quem = await Promise.all(ps.map(x => x.evaluate(() => __uc.rede.sala.gente.find(g => g.lugar === __uc.rede.lugar).prof))), volante = ps[Math.max(0, quem.indexOf('moto'))], mesa = ps.find(x => x !== volante);
    const antes = Date.now(), abriu = (await p.comeca(ps)).every(Boolean), demorou = (Date.now() - antes) / 1000; confere(abriu && demorou < 3 + longe / 40, `${diz}: a fuga só começa com as imagens baixadas, e abre nas duas telas em ${demorou.toFixed(1)} s`);
    // anota o que a tela de quem opera mostrou no quadro em que algo aconteceu
    await mesa.evaluate(() => {
      const { rede } = __uc, quadro = rede.quadro; window.__viu = [];
      rede.quadro = (...a) => { const q = quadro(...a), F = q?.v.ferida; if (F) for (const e of q.ev) window.__viu.push({ e: e.e, por: e.por, u: F.pinca.u, w: F.pinca.w, feito: F.corte.feito }); return q; };
    });
    await espera(500);
    const ve = () => mesa.evaluate(() => { const v = __uc.v(); return { func: v.eu.func, F: v.ferida, forca: v.van.forca }; }), mouse = ([u, w]) => { const [x, y] = feridaParaTela([u, w]); return mesa.mouse.move(x, y); }, viu = async nome => (await mesa.evaluate(() => __viu)).filter(x => x.e === nome);
    const tecla = async (t, ms) => { await volante.keyboard.down(t); await espera(ms); await volante.keyboard.up(t); }, direito = liga => mesa.mouse[liga ? 'down' : 'up']({ button: 'right' });
    if ((await ve()).func !== 'cirurgia') { confere(false, `${diz}: ninguém na ferida`); return null; }
    const partida = p.s.srv.espia(ps.sala), F0 = partida.ferida, b = F0.bala, t0 = partida.tique;
    // sem trânsito nem polícia: quem dirige aqui não olha a rua. E sem sangue: a gaze é outra prova
    const paz = setInterval(() => { F0.perdido = 0; F0.sangue = .1; partida.prazo = 0; partida.viaturas.length = 0; partida.policia.proxima = Infinity; partida.fogo = null; Object.assign(partida.rua, { carros: [], curvas: [], coisas: [] }); for (const k in partida.rua.prox) partida.rua.prox[k] = Infinity; }, 40);
    const naFaixa = x => Object.assign(partida.van, { x, v: 16, dir: 0 }); // longe do meio-fio: raspar nele é tranco
    try {
      // ---------- cortar ----------
      /** Leva a lâmina à marca e corta até esta parte da linha. manobra: o que quem dirige faz no meio, com a mão parada na linha. */
      const corta = async (ate, manobra = null) => {
        for (let k = 0; k < 200; k++) { const { F } = await ve(), m = pontoEm(F.corte.linha, F.corte.feito); await mouse(m); if (F.pinca.fora <= 0 && !F.pinca.levantada && naVista(F.pinca.u - m[0], F.pinca.w - m[1]) < LAMINA.encosta * .5) break; await espera(12); }
        await direito(true); let fez = null; const riscou = (await viu('espetada')).length;
        for (const limite = Date.now() + 14000; Date.now() < limite;) { const { F } = await ve(); if (F.parte !== 'corte' || F.corte.feito >= ate || (await viu('espetada')).length > riscou) break; if (manobra && !fez && F.corte.cortando) fez = tecla(...manobra); await mouse(pontoEm(F.corte.linha, F.corte.feito + .06)); await espera(8); }
        await fez; await direito(false); await espera(200 + longe * 2);
      };
      await corta(.35); let F = (await ve()).F; confere(F.corte.feito >= .3 && !(await viu('espetada')).length, `${diz}: quem segue a linha não risca (${Math.round(F.corte.feito * 100)}% aberto)`);
      naFaixa(-3.55); await corta(1, ['ArrowRight', 1000]); const risco = (await viu('espetada')).at(-1), fora = risco && Math.max((risco.u - pontoEm(F0.corte.linha, risco.feito)[0]) / LAMINA.risca[0], Math.abs(aoLado(F0.corte.linha, [risco.u, risco.w]).fora) / LAMINA.risca[1]);
      confere(risco?.por === 'arrastou' && fora > .9, `${diz}: a van vira, a mão não corrige, e risca com a lâmina fora da linha na tela (${fora?.toFixed(2)} do que risca)`);
      naFaixa(0); await espera(LAMINA.fora * 1000 + 200); for (let k = 0; k < 2 && F0.parte === 'corte'; k++) await corta(1); await ate(mesa, () => __uc.v().ferida.parte === 'bala', 4000);
      confere((await ve()).F.parte === 'bala', `${diz}: a pele abre aos ${((partida.tique - t0) / 60).toFixed(0)} s`); await captura(mesa, `operacao-${longe}.png`);

      // ---------- tirar ----------
      /** Leva a ponta até a bala e fecha. */
      const pega = async () => {
        for (let k = 0; k < 90; k++) { const { F } = await ve(); if (!F?.bala || F.bala.embaixo) return false; await mouse([F.bala.u, F.bala.w]); if (F.anel.dentro && F.pinca.fora <= 0 && Math.hypot(F.bala.u - F.pinca.u, F.bala.w - F.pinca.w) < .07) break; await espera(12); }
        await direito(true); await espera(50); return !!(await ve()).F?.bala?.presa;
      };
      /** Segura no círculo: vê a ponta ir embora, com o atraso de gente, e leva o mouse para o outro lado. manobra: o que quem dirige faz no meio. */
      const segura = async (manobra, corrige) => {
        const vista = []; let m = [ANEL.u, ANEL.w], fez = null; await mouse(m);
        for (const limite = Date.now() + 9000; Date.now() < limite;) {
          const { F } = await ve(); if (!F?.bala?.presa) break;
          if (!fez && F.bala.sobe > .2) fez = tecla(...manobra);
          vista.push({ t: Date.now(), u: F.pinca.u - m[0], w: F.pinca.w - m[1] }); while (vista.length > 1 && vista[1].t < Date.now() - REACAO) vista.shift();
          if (corrige) m = [ANEL.u - .85 * vista[0].u, ANEL.w - .85 * vista[0].w]; await mouse(m); await espera(8);
        }
        await fez; await espera(60 + longe * 2); await direito(false); await espera(120 + longe * 2);
      };
      let certas = 0, jogadas = 0, tentou = 0; const todas = [...CORRIGE.map(j => [j, true]), ...PARADA.map(j => [j, false])]; await mesa.evaluate(() => { __viu.length = 0; });
      for (let i = 0; i < todas.length * 2 && jogadas < todas.length; i++) {
        if (b.fora || F0.pinca.fora > 0) await espera(1000 * Math.max(PINCA.leva, F0.pinca.fora)); // a mão ainda leva a bala à bandeja, ou se recolhe do susto
        naFaixa(jogadas % 2 ? 0 : -3.55); Object.assign(b, { u: 0, w: .1, vu: 0, vw: 0, presa: false, sobe: 0, fora: false }); Object.assign(F0, { parte: 'bala', abre: 1, pontos: null, dados: [], tiradas: 0 }); partida.etapa = 'calma'; partida.sossego = 0;
        await espera(300 + longe * 2); tentou++; if (!await pega()) { await direito(false); await espera(300); continue; }
        const [manobra, corrige] = todas[jogadas++]; await segura(manobra, corrige); if (b.fora && corrige) certas++;
      }
      const espetou = (await viu('espetada')).filter(x => x.por !== 'tranco'), naBorda = espetou.filter(x => Math.hypot(x.u, x.w) > PINCA.borda - .03);
      confere(jogadas === todas.length && tentou <= jogadas + 2, `${diz}: com a bala no círculo, a pinça pega (${jogadas} de ${tentou})`); confere(certas >= CORRIGE.length - 2, `${diz}: quem corrige salvou ${certas} de ${CORRIGE.length}`);
      confere(espetou.length >= PARADA.length - 1 && naBorda.length === espetou.length, `${diz}: quando espeta, a ponta está na borda na tela, naquele quadro (${naBorda.length} de ${espetou.length})`);

      // ---------- costurar ----------
      Object.assign(F0, { parte: 'costura', dados: [], pontos: COSTURA.marcas.map(u => ({ u, w: COSTURA.w, feito: 0 })) }); b.fora = true; b.presa = false; await espera(300 + longe * 2); await mesa.evaluate(() => { __viu.length = 0; });
      for (let k = 0; k < 9 && F0.parte === 'costura'; k++) {
        const q = (await ve()).F.pontos?.find(q => q.feito <= 0); if (!q) { await espera(150); continue; }
        for (let i = 0; i < 90; i++) { const { F } = await ve(); await mouse([q.u, q.w]); if (F.pinca.fora <= 0 && naVista(F.pinca.u - q.u, F.pinca.w - q.w) < .05) break; await espera(12); }
        await direito(true); await espera(70); await direito(false); await espera(COSTURA.passa * 1000 + 120 + longe * 2);
      }
      confere(F0.parte === 'pronta' && !(await viu('espetada')).length, `${diz}: cinco cliques nas marcas, cinco pontos`); confere(!p.erros.length, `${diz}: nenhum erro no console ${p.erros.slice(0, 3).join(' | ')}`); return certas;
    } finally { clearInterval(paz); }
  } finally { await p.fecha(); }
}

const certas = []; for (const longe of so === undefined ? [0, 40, 90] : [+so]) certas.push(await opera(longe));
if (certas.length > 1) confere(certas.slice(1).every(n => n >= certas[0] - 1), `a distância não rouba: as mesmas ${CORRIGE.length} jogadas deram certo ${certas.join(', ')} vezes`);
process.exitCode = fim() ? 0 : 1;
