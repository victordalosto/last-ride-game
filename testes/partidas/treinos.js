// npm run treinos -- 200 [--rua] [PINCA.puxa=0.9 ...]
// Dois no mesmo computador: quanto leva cada parte da cirurgia, quantas vezes a bala é pega e cai, e o que se pede a quem dirige.
// --rua: ninguém opera. Diz de quanto em quanto tempo a rua obriga a manobrar.
import { jogaMuitas, porJogo, corte, cai, mudancas } from './muitas.js';

const argumentos = process.argv.slice(2), quantas = Number(argumentos.find(a => /^\d+$/.test(a)) ?? 100), muda = mudancas(argumentos), rua = argumentos.includes('--rua'), t0 = performance.now();
const QUEM = [['dois, primeira vez', { habilidade: 0.7 }], ['dois, já jogaram', { habilidade: 0.85 }], ['dois, afinados', { habilidade: 1 }], ['um só, uma mão em cada', { habilidade: 0.85, sozinho: true }]];
const linhas = QUEM.map(([nome, op]) => ({ nome, ...op, rodada: 1 })); // a rua é uma só: as rodadas são iguais
const rs = await jogaMuitas(linhas.flatMap(({ nome, ...op }) => Array.from({ length: quantas }, (_, i) => ({ treino: true, ...op, semente: i + 1, ...(rua && { manias: ['bala'], ate: 90 }) }))), muda);

console.log(`${quantas} rodadas por linha${Object.keys(muda).length ? ', com ' + JSON.stringify(muda) : ''}\n`);
const n = (x, casas = 1) => (x ?? 0).toFixed(casas), s = x => `${Math.round(x)} s`.padStart(5);
linhas.forEach((l, i) => {
  const leva = rs.slice(i * quantas, (i + 1) * quantas), q = porJogo(leva), t = leva.map(r => r.tempo), manobra = leva.reduce((s, r) => s + r.dura, 0) / Math.max(1, leva.reduce((s, r) => s + r.manobras, 0));
  const nome = `${l.nome.padEnd(24)}:`;
  if (rua) return console.log(`${nome} uma manobra a cada ${n(manobra)} s · ${n(q.tranco)} trancos em 90 s · ${n(q.trinca)} batidas`);
  const parte = k => s(corte(leva.map(r => r.partes[k] ?? Infinity), 0.5));
  console.log(`${nome} corte ${parte('corte')} · bala ${parte('bala')} · costura ${parte('costura')} | riscou ${n(q['espetada.riscou'])} · furou ${n(q['espetada.furou'])} · estourou ${n(q.estourou)} | 10% ${s(corte(t, 0.1))} · metade ${s(corte(t, 0.5))} · 90% ${s(corte(t, 0.9))} · não saiu ${leva.filter(r => !r.tirou).length}`
    + ` | pegou ${n(q.pegou)} · vazio ${n(q.vazio)} · espetou ${n(q.espetada)} (van ${n(q['espetada.puxou'])}, mão ${n(q['espetada.encostou'])}, tranco ${n(q['espetada.tranco'])}) · escapou ${n(q.escapou)}`
    + ` | pediu freia ${n(q['fala.freia'])} · acelera ${n(q['fala.acelera'])} · vira ${n(q['fala.vira'])} · reta ${n(q['fala.reto'])} | trancos ${n(q.tranco)} · uma manobra a cada ${n(manobra)} s · cai ${cai(leva)}`);
});
console.log(`\n${((performance.now() - t0) / 1000).toFixed(1)} s`);
