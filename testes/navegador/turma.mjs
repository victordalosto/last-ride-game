// Vários navegadores na mesma sala, com robôs jogando dentro de cada página e conversando por aqui.
import { navegador, servidor, ate } from './apoio.mjs';

/** O jogo de verdade. Com UC_SEM_CENAS=1, uma página com a mesma rede, as mesmas teclas e o mesmo som, sem desenhar nada. */
export const PAGINA = process.env.UC_SEM_CENAS ? '/testes/navegador/paginas/jogo.html' : '/';

/** O que cada função nunca pode receber. É a mesma lista dos testes de regras, agora no que passou pelo fio. */
export function proibido(v) {
  const { func, manual } = v.eu, tem = new Set(), olha = o => { if (o && typeof o === 'object') for (const [k, x] of Object.entries(o)) { if (!Array.isArray(o)) tem.add(k); olha(x); } }, achou = [];
  olha({ ...v, fogo: null }); // onde é o fogo todos sabem
  const nega = (quando, ...campos) => { if (quando) achou.push(...campos.filter(c => tem.has(c))); };
  nega(!(func === 'volante' && !manual || func === 'arma'), 'rua', 'viaturas', 'carros', 'curvas', 'coisas', 'placas', 'cerco', 'posto'); nega(func !== 'volante', 'painel');
  if (func === 'arma') { // só o que ficou para trás, e nada do que quem dirige sabe
    const { z, placas, posto, cerco, quatro, coisas, carros, viaturas } = v.rua; if (placas.length || posto || cerco || quatro) achou.push('o que vem pela frente');
    if ([...coisas, ...carros, ...viaturas].some(c => c.z >= z)) achou.push('a rua da frente');
  }
  nega(func !== 'arma', 'arma'); nega(func !== 'fogo', 'chamas', 'jato');
  nega(func !== 'cirurgia', 'ferida', 'bala', 'pinca', 'sangue', 'pontos'); if (!manual && v.manual) achou.push('manual'); // eu.manual todos têm: é só se o tablet está aberto
  nega(!['caixinha', 'porta'].includes(func), 'botoes', 'dentes', 'onde'); nega(func !== 'porta', 'chapa'); nega(func !== 'massagem', 'fluxo');
  if (func === 'volante' && v.amigo) achou.push('amigo');
  return [...new Set(achou)];
}

export async function palco(op = {}) {
  const s = await servidor(op), b = await navegador(), erros = [], segredos = []; let fotos = 0;
  const p = {
    s, b, erros, segredos, get fotos() { return fotos; },
    /** Abre uma página, como em outro computador. contexto: o de uma página que se fechou, para voltar como a mesma pessoa. */
    async abre(busca = '', contexto = null) {
      const c = contexto ?? await b.createBrowserContext(), page = await c.newPage(); page.contexto = c; await page.setViewport({ width: 1280, height: 720 });
      const curto = t => t.split('\n').slice(0, 6).map(l => l.trim()).join(' < '); // com o lugar onde aconteceu
      // com navegadores demais abertos, a máquina recusa uma conexão ou outra. O jogo pede de novo, e quem prova isso é engasgo.mjs
      page.on('pageerror', e => erros.push(curto(e.stack ?? e.message))); page.on('console', m => { if (['error', 'warn'].includes(m.type()) && !/favicon/.test(m.location().url ?? '') && !/ERR_NO_BUFFER_SPACE/.test(m.text())) erros.push(curto(m.args().map(a => a.remoteObject().description ?? a.remoteObject().value).join(' ') || m.text())); });
      const cdp = await page.createCDPSession(); page.cdp = cdp; await cdp.send('Network.enable');
      cdp.on('Network.webSocketFrameReceived', ({ response: { payloadData: d } }) => { if (!d.startsWith('{"t":"f"')) return; fotos++; const mal = proibido(JSON.parse(d).v); if (mal.length) segredos.push(mal.join()); });
      await page.goto(s.base + PAGINA + busca); await ate(page, () => !!window.__uc?.rede); return page;
    },
    async entra(sala, contexto) { const page = await p.abre('', contexto); await page.evaluate(x => { __uc.rede.entra(x); }, sala); await ate(page, () => !['fora', 'entrando'].includes(__uc.rede.estado)); return page; },
    /** n pessoas na mesma sala, prontas. */
    async turma(n) { const ps = [await p.entra()], sala = await ps[0].evaluate(() => __uc.rede.sala.codigo); for (let i = 1; i < n; i++) ps.push(await p.entra(sala)); await Promise.all(ps.map(x => x.evaluate(() => __uc.rede.pronto({ mic: false })))); await ate(ps[0], () => __uc.rede.sala.falta === null, 60000); ps.sala = sala; return ps; },
    /** Como gente: aperta quando o botão libera. Se uma página ainda começou a baixar imagem nesse instante, aperta de novo. */
    async comeca(ps) {
      for (let vez = 0; vez < 5; vez++) { await ate(ps[0], () => __uc.rede.sala.falta === null, 60000); await ps[0].evaluate(() => __uc.rede.comeca()); if (await ate(ps[0], () => __uc.rede.estado === 'partida', 2500)) break; }
      return Promise.all(ps.map(x => ate(x, () => __uc.rede.estado === 'partida' && __uc.v())));
    },
    async fecha() { await b.close(); await s.fecha(); },
  };
  return p;
}

/**
 * Um robô em cada página, no lugar das teclas. As falas passam por aqui, com atraso, e às vezes não são ouvidas.
 * Ele tem relógio próprio: sem placa de vídeo a página desenha poucos quadros por segundo, e isso não pode decidir a partida.
 */
export async function robos(ps, op = {}) {
  const { habilidade = 1, ritmo = 1, manias = [] } = op;
  for (const [i, page] of ps.entries()) {
    if (!page.comFala) { page.comFala = true; await page.exposeFunction('__diz', t => { const f = JSON.parse(t), demora = (700 + 500 * Math.random()) / ritmo; for (const o of ps) if (o !== page && !o.isClosed()) setTimeout(() => { o.evaluate((x, d) => window.__ouve?.({ ...x, demorou: d }), f, demora * ritmo / 1000).catch(() => {}); }, demora); }); }
    await page.evaluate(async op => {
      const { criaCompanheiro, POR_SEGUNDO } = await import('/companheiro/companheiro.js'), { rede } = __uc, quadro = window.__quadro ??= rede.quadro, robo = criaCompanheiro({ lugar: rede.lugar, ...op });
      let teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] }, evs = [], ultimo = -1, agenda = [], paraDesenhar = [];
      window.__ouve = f => robo.ouve(f);
      const joga = () => {
        const q = rede.estado === 'partida' ? quadro(performance.now(), teclas) : null; if (!q) return null;
        evs.push(...q.ev); paraDesenhar.push(...q.ev); const vez = Math.floor(q.v.tique * POR_SEGUNDO / 60);
        if (vez !== ultimo) { ultimo = vez; const r = robo.ve(q.v, evs); evs = []; teclas = r.teclas; agenda.push(...r.acoes); for (const f of r.falas) window.__diz(JSON.stringify(f)); }
        agenda = agenda.filter(a => { if ((a.em ?? 0) > q.v.tique) return true; const { em, k, ...d } = a; rede.acao(d); return false; });
        return q;
      };
      clearInterval(window.__relogio); window.__relogio = setInterval(joga, 20);
      rede.quadro = () => { const q = joga(), ev = paraDesenhar; if (!q) return null; paraDesenhar = []; return { ...q, ev }; };
    }, { habilidade, manias, semente: 100 + i });
  }
}
