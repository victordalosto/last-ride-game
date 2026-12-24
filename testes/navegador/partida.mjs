// Partidas inteiras em navegadores de verdade, com três e com dois, jogadas por robôs dentro das páginas.
//   node testes/navegador/partida.mjs            etapas encolhidas e relógio acelerado, uns 4 minutos
//   node testes/navegador/partida.mjs --inteira  com os números de verdade e em tempo real, de 6 minutos para mais
//   ... --so=2                                   só com dois
import * as numeros from '../../regras/numeros.js';
import { palco, robos, PAGINA } from './turma.mjs';
import { roteiro, ate, espera } from './apoio.mjs';

const inteira = process.argv.includes('--inteira'), ritmo = inteira ? 1 : 2, turmas = process.argv.find(a => a.startsWith('--so='))?.slice(5).split(',').map(Number) ?? [3, 2];
if (!inteira) { // aqui o que se prova é o caminho todo, com fogo no meio, e não a dificuldade: assim os robôs ganham sempre
  Object.assign(numeros.GERAL, { calma: 24, respiro: 12, corrida: 700, postoSeguinte: 500 }); numeros.POLICIA.cerco.por = 40; Object.assign(numeros.FOGO, { primeiro: 2, outros: 4 }); Object.assign(numeros.SANGUE.perde, { baixo: 0.001, alto: 0.003, espetada: 0.02 });
}
const { confere, captura, fim } = roteiro(`partida${inteira ? ' inteira' : ''}`), p = await palco({ ritmo }), FUNCOES = ['volante', 'cirurgia', 'caixinha', 'porta', 'massagem', 'arma', 'fogo'];

const estado = page => page.evaluate(() => { const { rede, v, quadros } = __uc, x = v(); return { estado: rede.estado, fim: rede.sala?.fim, etapa: x?.etapa, func: x?.eu.func, quadros: quadros() }; });
/** Joga até acabar. Devolve o resumo, as etapas que se viu e as funções por onde cada um passou. */
async function joga(ps, limite) {
  const etapas = new Set(), funcoes = ps.map(() => new Set()), t0 = Date.now(), antes = await estado(ps[0]); let e;
  do {
    await espera(400); e = await Promise.all(ps.map(estado)); const q = p.s.srv.espia(ps.sala);
    if (!inteira && q && !q.incendio.acendeu && q.tique * numeros.PASSO > 50) q.incendio.dano = numeros.FOGO.primeiro; // numa fuga limpa demais a van não pegaria fogo, e ninguém passaria pelo extintor
    e.forEach((x, i) => { if (x.etapa) etapas.add(x.etapa); if (x.func) funcoes[i].add(x.func); });
  } while (e[0].estado === 'partida' && Date.now() - t0 < limite * 1000);
  return { fim: e[0].fim, todos: e.every(x => x.fim && JSON.stringify(x.fim) === JSON.stringify(e[0].fim)), etapas, funcoes, porSegundo: Math.round((e[0].quadros - antes.quadros) / (Date.now() - t0) * 1000) };
}
async function denovo(ps, op) { await robos(ps, { ritmo, ...op }); await Promise.all(ps.map(x => x.evaluate(() => __uc.rede.denovo()))); return ate(ps[0], () => __uc.rede.estado === 'partida'); }

async function ateGanhar(ps) {
  const n = ps.length, vistas = new Set(), feitas = new Set(); let r, vezes = 0;
  await robos(ps, { ritmo }); confere((await p.comeca(ps)).every(Boolean), `${n} navegadores: a fuga começa`);
  do {
    if (vezes) confere(await denovo(ps), `${n} navegadores: "Jogar de novo" recomeça na mesma sala`);
    r = await joga(ps, inteira ? 660 : 240); vezes++; r.etapas.forEach(x => vistas.add(x)); r.funcoes.forEach(f => f.forEach(x => feitas.add(x)));
    console.log(`       partida ${vezes}: ${r.fim ? `${r.fim.ganhou ? 'ganharam' : 'perderam'} (${r.fim.motivo}) em ${r.fim.tempo} s` : 'não acabou'}, ${r.porSegundo} quadros por segundo · ${r.funcoes.map(f => [...f].join('+')).join(' | ')}`);
  } while (r.fim && !r.fim.ganhou && vezes < 4);
  const m = p.s.srv.espia(ps.sala)?.marcos; if (m) console.log(`       bala fora aos ${m.tlim} s, rastreador no caminhão aos ${m.grudou}, coração de volta aos ${m.voltou}`);
  confere(r.fim?.ganhou && r.fim.motivo === 'posto', `${n} navegadores ganham (partida ${vezes})`); confere(r.todos, `${n} navegadores: todos leem o mesmo fim, com ${r.fim?.dinheiro.chegou} de dinheiro`);
  confere(['calma', 'bipe', 'respiro', 'parada', 'corrida'].every(e => vistas.has(e)), `${n} navegadores: as cinco etapas aconteceram`); const faltou = FUNCOES.filter(f => !feitas.has(f)); confere(!faltou.length, `${n} navegadores: alguém passou por cada função ${faltou}`);
  await espera(600); await captura(ps[0], `partida-${n}-fim.png`);
}
/** Ninguém faz a massagem: tem de acabar em derrota, e dá para voltar à sala. */
async function perde(ps) {
  await denovo(ps, { manias: ['massagem'] }); const r = await joga(ps, 240);
  confere(r.fim && !r.fim.ganhou && r.fim.dinheiro.chegou === 0, `sem massagem, perdem: ${r.fim?.motivo}`); confere(r.todos, 'e todos leem o mesmo motivo'); await espera(600); await captura(ps[0], 'partida-perdeu.png');
  await ps[1].evaluate(() => __uc.rede.voltaParaSala()); confere((await Promise.all(ps.map(x => ate(x, () => __uc.rede.estado === 'sala')))).every(Boolean), '"Voltar à sala" leva todos');
}

try {
  for (const n of turmas) { const ps = await p.turma(n); await ateGanhar(ps); if (n === 3 && !inteira) await perde(ps); await Promise.all(ps.map(x => x.close())); }
  confere(!p.segredos.length && p.fotos > 500, `${p.fotos} fotos recebidas, nenhuma com o que não devia ${[...new Set(p.segredos)]}`); confere(!p.erros.length, `nenhum erro no console ${p.erros.length ? `(${p.erros.length}) ${[...new Set(p.erros)].slice(0, 3).join(' | ')}` : ''}`);
} finally { await p.fecha(); }
process.exitCode = fim() ? 0 : 1; if (PAGINA !== '/') console.log('  (página de testes, sem as cenas)');
