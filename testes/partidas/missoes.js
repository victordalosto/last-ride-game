// npm run missoes [-- N]   Joga N vezes cada missão de quem está sozinho, com cada personagem, em Normal e Difícil: uma vez com alguém que
// joga bem (.85) no lugar da pessoa, outra com alguém que não mexe em nada. Diz quanto ganham, em quantos segundos, e por que perdem.
// Sem número são 8, uns 35 s. O que se quer: ajudando, ganha; parado, perde.
//   --habilidade=.6   quem está aprendendo, no lugar de quem joga bem
//   --so=fuga,bipe    só estas missões, e só com quem joga: sobra tempo para mais partidas de cada
//   --parado          só com quem não mexe em nada
//   MISSAO.nacola.derruba=14   experimenta um número sem mexer no arquivo
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mudancas, poeNumeros } from './muitas.js';
if (isMainThread) {
  const muda = mudancas(process.argv.slice(2).filter(a => !a.startsWith('--'))), N = +process.argv.slice(2).find(a => +a) || 8, habilidade = +(process.argv.find(a => a.startsWith('--habilidade='))?.split('=')[1] ?? .85), fila = [], out = []; let k = 0; const t0 = Date.now(), so = process.argv.find(a => a.startsWith('--so='))?.slice(5).split(','), M = so ?? ['primeira', 'apagao', 'nacola', 'bipe', 'coracao', 'fuga'], PARADO = process.argv.includes('--parado') ? [true] : so ? [false] : [false, true];
  for (let i = 0; i < N; i++) for (const missao of M) for (const lugar of [0, 1, 2]) for (const dificil of [false, true]) for (const parado of PARADO) fila.push({ missao, lugar, dificil, parado, habilidade, semente: 300 + i });
  const fim = () => { const med = l => { const s = l.toSorted((a, b) => a - b); return s.length ? s[s.length >> 1].toFixed(0) : '-'; };
    for (const m of M) for (const parado of PARADO) console.log((m + (parado ? ' PARADO' : '')).padEnd(16), [false, true].map(d => (d ? 'difícil ' : 'normal ') + [0, 1, 2].map(l => { const L = out.filter(r => r.missao === m && r.lugar === l && r.dificil === d && r.parado === parado), g = L.filter(r => r.ganhou); return `${['mot', 'cir', 'ati'][l]} ${String(Math.round(100 * g.length / (L.length || 1))).padStart(3)}% ${med(g.map(r => r.t)).padStart(3)}s`; }).join('  ')).join('   |   '), parado ? '' : '   perde por ' + JSON.stringify(Object.fromEntries(Object.entries(Object.groupBy(out.filter(r => r.missao === m && !r.parado && !r.ganhou), r => r.motivo)).map(([a, b]) => [a, b.length]))));
    console.log(`${out.length} de ${fila.length} partidas em ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0); };
  setTimeout(() => { console.log('PAROU no limite de tempo: a conta é só do que coube'); fim(); }, 52000);
  await Promise.all(Array.from({ length: 12 }, () => new Promise(ok => { const w = new Worker(new URL(import.meta.url), { workerData: { muda } }); const m = () => k < fila.length ? w.postMessage(fila[k++]) : (w.terminate(), ok()); w.on('message', r => { out.push(r); m(); }); w.on('error', e => { console.log('ERRO', e.message); ok(); }); m(); })));
  fim();
} else {
  poeNumeros(workerData.muda);
  const { criaSolo } = await import('../../publico/solo.js'), { criaPessoa } = await import('../apoio/pessoa.js'), nada = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] };
  parentPort.on('message', op => { const s = criaSolo(op), joga = op.parado ? () => nada : criaPessoa(s, { semente: op.semente, habilidade: op.habilidade }); let teclas = nada;
    for (let t = 0; s.estado === 'partida' && t < 600e3;) { const { v, ev } = s.quadro(t += 1000 / 60, teclas); teclas = joga(v, ev); }
    parentPort.postMessage({ ...op, t: s.partida.tique / 60, ganhou: !!s.sala.fim?.ganhou, motivo: s.sala.fim?.motivo ?? 'não acabou em 10 min' }); });
}
