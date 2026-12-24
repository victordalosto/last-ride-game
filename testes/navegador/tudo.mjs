// npm run navegador [-- entrada queda ...]     roda os roteiros, vários ao mesmo tempo, cada um com o seu servidor e os seus navegadores.
// Quantos cabem juntos depende de quantas páginas cada um abre: desenhar sem placa pesa, e com a máquina cheia os que contam tempo erram.
// `medir`, que mede desempenho, roda no fim, sozinho. Mostra só o que falhou e o resumo.
//   --um          um de cada vez, com tudo o que cada um escreve
//   --paginas=6   quantas páginas ao mesmo tempo, no máximo
//   --placa       desenha com a placa de vídeo, e não pelo processador: bem mais leve, se ela estiver livre
// `partida`, `operacao`, `acasos` e `ouvido` rodam em partes que não dependem uma da outra, ao mesmo tempo.
// O que cada um escreveu fica em testes/saida/roteiro-<nome>.txt. Sai com erro se algum falhar.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), SAIDA = path.join(AQUI, '..', 'saida');
// quantas páginas cada um abre ao mesmo tempo
const PAGINAS = { partida: 3, queda: 3, conversa: 3, voz: 3, entrada: 4, telas: 4, dicas: 4, aoAcaso: 3, semNinguem: 2, vozNoJogo: 3, 'acasos --so=juntos': 3, operacao: 2, 'partida --so=2': 2 }, CABEM = +(process.argv.find(a => a.startsWith('--paginas='))?.split('=')[1] ?? 6), pesa = n => Math.min(CABEM, PAGINAS[n] ?? PAGINAS[n.split(' ')[0]] ?? 1);
const PARTES = { partida: ['--so=3', '--so=2'], operacao: ['--longe=0', '--longe=40', '--longe=90'], acasos: ['--so=abelha', '--so=rua', '--so=juntos'], ouvido: ['--lugar=1', '--acaso=mandelao', '--acaso=radio'] }, emPartes = n => PARTES[n]?.map(x => `${n} ${x}`) ?? [n];
// os mais demorados primeiro, para a fila acabar junto
const TODOS = ['partida', 'operacao', 'queda', 'conversa', 'telas', 'dicas', 'treino', 'voz', 'vozNoJogo', 'aoAcaso', 'acasos', 'engasgo', 'semNinguem', 'missoes', 'abertura', 'sozinho', 'entrada', 'sons', 'ouvido', 'medir'], SOZINHOS = new Set(['medir']);
const um = process.argv.includes('--um'), pedidos = process.argv.slice(2).filter(a => !a.startsWith('--')), existe = n => fs.existsSync(path.join(AQUI, n + '.mjs'));
for (const n of pedidos) if (!existe(n)) { console.log(`não existe o roteiro "${n}". Os que existem: ${TODOS.join(', ')}`); process.exit(1); }
const quais = (pedidos.length ? pedidos : TODOS.filter(existe)).flatMap(emPartes); fs.mkdirSync(SAIDA, { recursive: true });

const roda = n => new Promise(ok => {
  const [qual, ...parte] = n.split(' '), t = Date.now(), p = spawn(process.execPath, [path.join(AQUI, qual + '.mjs'), ...parte], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...(process.argv.includes('--placa') && !SOZINHOS.has(n) && { UC_PLACA: '1' }) } }); let texto = '';
  for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', d => { texto += d; if (um) process.stdout.write(d); }); }
  p.on('close', codigo => {
    const seg = Math.round((Date.now() - t) / 1000), certo = codigo === 0; fs.writeFileSync(path.join(SAIDA, `roteiro-${n.replace(/ --\w+=/, '-')}.txt`), texto);
    if (!um) console.log(`${certo ? 'certo ' : 'FALHOU'}  ${n.padEnd(19)} ${seg} s${certo ? '' : '\n' + texto.split('\n').filter(l => l.trim() && !/^\s*ok\b|node_modules/.test(l)).slice(-14).map(l => '        ' + l.slice(0, 260)).join('\n')}`);
    ok({ n, certo, seg });
  });
});

const juntos = um ? [] : quais.filter(n => !SOZINHOS.has(n)), fila = [...juntos], saldo = [], t0 = Date.now(); let abertas = 0;
// começa o primeiro da fila que ainda cabe; quando um acaba, tenta de novo
await new Promise(ok => {
  const enche = () => {
    for (let i; (i = fila.findIndex(n => abertas + pesa(n) <= CABEM)) >= 0;) { const [n] = fila.splice(i, 1); abertas += pesa(n); roda(n).then(r => { saldo.push(r); abertas -= pesa(n); enche(); }); }
    if (!fila.length && !abertas) ok();
  };
  enche();
});
for (const n of quais.filter(n => !juntos.includes(n))) saldo.push(await roda(n));
const ruins = saldo.filter(s => !s.certo); console.log(`\n${saldo.length - ruins.length} de ${saldo.length} roteiros certos, em ${Math.round((Date.now() - t0) / 1000)} s${ruins.length ? '. Falharam: ' + ruins.map(s => s.n).join(', ') : ''}`);
process.exitCode = saldo.length && !ruins.length ? 0 : 1;
