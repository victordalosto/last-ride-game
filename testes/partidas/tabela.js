// npm run partidas -- 400 [--primeira] [--detalhe] [POLICIA.v=21 GERAL.corrida=2100 ...]
// Imprime vitória, duração, por que se perde, quando cada coisa acontece, como foi a cirurgia e quanto cada um fica livre.
import { jogaMuitas, resume, porJogo, corte, cai, mudancas, media, HABILIDADES, ETAPAS } from './muitas.js';

const quantas = Number(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 100), tem = a => process.argv.includes('--' + a), t0 = performance.now();
const relogio = s => s === null || s === undefined ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, pct = x => `${Math.round(x * 100)}%`, n = x => (x ?? 0).toFixed(1);
const combos = [3, 2].flatMap(pessoas => HABILIDADES.map(habilidade => ({ pessoas, habilidade })));
const pedidos = combos.flatMap(c => Array.from({ length: quantas }, (_, i) => ({ ...c, semente: i + 1, primeira: tem('primeira') })));
const muda = mudancas(process.argv.slice(2));
const rs = await jogaMuitas(pedidos, muda), levas = combos.map((c, i) => [`${c.pessoas} pessoas  ${String(c.habilidade).padEnd(4)}`, rs.slice(i * quantas, (i + 1) * quantas)]);

console.log(`${quantas} partidas por linha${tem('primeira') ? ', com a folga da primeira partida' : ''}${Object.keys(muda).length ? ', com ' + JSON.stringify(muda) : ''}\n`);
console.log('                 ganham  duração  perdem por              bala  curativo  bipe  achou  soltou  grudou  parada  voltou  livre em calma/bipe/respiro/parada/corrida');
for (const [nome, leva] of levas) {
  const r = resume(leva), m = r.marcos, porque = Object.entries(r.motivos).map(([k, q]) => `${k} ${pct(q / quantas)}`).join(', ') || '—';
  console.log([nome.padEnd(15), pct(r.vitoria).padEnd(6), relogio(r.tempo).padEnd(7), porque.padEnd(22), ...[['tlim', 4], ['curativo', 8], ['bipe', 4], ['achou', 5], ['solta', 6], ['grudou', 6], ['parada', 6], ['voltou', 6]].map(([k, q]) => relogio(m[k]).padEnd(q)), ETAPAS.map(e => pct(r.livre[e])).join(' / ')].join('  '));
  if (tem('detalhe')) console.log('   ', Object.entries(r.quantos).sort((a, b) => b[1] - a[1]).map(([k, q]) => `${k} ${n(q)}`).join(' · '), `· perdido ${r.perdido.toFixed(2)} · tremendo ${ETAPAS.map(e => pct(r.treme[e])).join(' / ')}`);
}
console.log('\nA cirurgia       bala fora: 10%, metade, 90%  pegou  espetou (van, mão, tranco)   pediu: freia, acelera, vira, reta   avisou   só quem dirige ocupado');
for (const [nome, leva] of levas) {
  const q = porJogo(leva), t = leva.map(r => r.marcos.tlim ?? Infinity);
  console.log(`${nome}  ${[0.1, 0.5, 0.9].map(x => relogio(corte(t, x)).padEnd(8)).join('')}     ${n(q.pegou)}    ${n(q.espetada)} (${n(q['espetada.puxou'])}, ${n(q['espetada.encostou'])}, ${n(q['espetada.tranco'])})             ${n(q['fala.freia'])}, ${n(q['fala.acelera'])}, ${n(q['fala.vira'])}, ${n(q['fala.reto'])}               ${n((q['fala.vou'] ?? 0) + (q['fala.vouFrear'] ?? 0) + (q['fala.vouAcelerar'] ?? 0))}      ${n(media(leva.map(r => r.naCalma.soDirige)))} s`);
  console.log(`                 cai ${cai(leva)} · uma manobra a cada ${n(leva.reduce((s, r) => s + (r.naCirurgia?.dura ?? 0), 0) / Math.max(1, leva.reduce((s, r) => s + (r.naCirurgia?.manobras ?? 0), 0)))} s`);
}
console.log(`\n${((performance.now() - t0) / 1000).toFixed(1)} s`);
