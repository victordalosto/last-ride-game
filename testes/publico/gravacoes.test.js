// As gravações: todo som e toda fala têm arquivo, nenhum arquivo sobra, e o que a regra conta é o que existe.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AMIGO, ARMA } from '../../regras/numeros.js';
import { SONS } from '../../publico/cenas/abertura/tempos.js';
import { DOS_ACASOS } from '../../publico/eventos.js';
import { BARULHOS, GRAVADOS, JEITO, LACOS_ARQ, MUSICA, TUDO_QUE_SE_DIZ, VOZ_DO_AMIGO, arquivosDe, criaGravacoes, daFala, doAmigo, vozesDe } from '../../publico/gravacoes.js';

const pasta = new URL('../../publico/sons/', import.meta.url), tem = fs.readdirSync(pasta, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4));
const daAbertura = SONS.flatMap(s => s.nome.includes('/') ? [s.nome] : arquivosDe(s.nome, s.op)), usados = new Set([MUSICA.arq, ...BARULHOS, ...LACOS_ARQ, ...VOZ_DO_AMIGO, ...['moto', 'cir', 'ati'].flatMap(vozesDe), ...daAbertura]);
for (const a of DOS_ACASOS) usados.add(a); // os acasos da fuga, em eventos.js
/** Quanto dura um MP3 de taxa fixa, pelo primeiro quadro. */
function dura(arq) {
  const b = fs.readFileSync(new URL(arq + '.mp3', pasta)); let i = 0; while (!(b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0)) i++;
  const v1 = (b[i + 1] >> 3 & 3) === 3, k = (v1 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80])[b[i + 2] >> 4]; return (b.length - i) * 8 / (k * 1000);
}

test('todo som, laço e fala do jogo tem arquivo, e nenhum arquivo sobra', () => {
  assert.deepEqual([...usados].filter(a => !tem.includes(a)), []); assert.deepEqual(tem.filter(a => !usados.has(a)), []); assert.ok(tem.every(a => /^[a-z]+\/[a-z0-9-]+$/.test(a)), 'minúsculas, sem acento e com hífen');
});

test('a regra do amigo conta as gravações que existem, e não corta nenhuma no meio', () => {
  for (const [o, n] of Object.entries(AMIGO.falas)) { assert.equal(doAmigo[o]?.length, n, o); for (const a of doAmigo[o]) assert.ok(dura(a) + (JEITO[o]?.quando ?? 0) <= AMIGO.dura[o], `${a}: ${dura(a).toFixed(2)} s`); }
  assert.deepEqual(Object.keys(doAmigo).sort(), Object.keys(AMIGO.falas).sort());
});

test('toda frase de balão vira voz para as três profissões; o desenho e o número são duas partes', () => {
  assert.ok(TUDO_QUE_SE_DIZ.length > 100); for (const prof of ['moto', 'cir', 'ati']) for (const e of TUDO_QUE_SE_DIZ) assert.ok(daFala(prof, e).length >= 1, JSON.stringify(e));
  assert.deepEqual(daFala('cir', { o: 'numero', des: 'polvoBravo', n: 3 }).map(([a]) => a), ['cirurgiao/polvo-bravo', 'cirurgiao/e-o-3']); assert.deepEqual(daFala('moto', { o: 'viatura', lado: -1 }), [['motorista/viatura-na-esquerda', 2]]); assert.deepEqual(daFala('moto', { o: 'inventada' }), []);
});

test('recarregar cabe no tempo de cada um, e a pancada é mais forte quanto maior a força', () => {
  for (const d of [ARMA.recarrega, ARMA.atiradora]) assert.ok(GRAVADOS.recarrega({ dura: d }).every(q => (q.t ?? 0) < d)); const v = forca => GRAVADOS.tranco({ forca })[0]; assert.ok(v(.5).vol < v(1).vol); assert.notEqual(v(.3).arq, v(.9).arq); assert.equal(GRAVADOS.massagem({ boa: false }), null);
});

test('a mesma gravação nunca toca duas vezes seguidas, e um arquivo que não vem não quebra nada', async () => {
  const pedidos = [], g = criaGravacoes({ busca: async a => { pedidos.push(a); return a === 'x/some' ? null : new ArrayBuffer(8); }, abre: async () => ({ sampleRate: 1000, getChannelData: () => Float32Array.from({ length: 100 }, (_, i) => i < 20 ? 0 : .5) }) });
  let antes; const vistas = new Set(); for (let i = 0; i < 60; i++) { const a = g.escolhe('a/b', 3); assert.notEqual(a, antes); vistas.add(antes = a); } assert.equal(vistas.size, 3); assert.equal(g.escolhe('a/so', 0), 'a/so');
  await g.traz(['a/b-1', 'x/some']); assert.ok(Math.abs(g.pronta('a/b-1').de - .018) < 1e-9, 'pula o silêncio da frente'); assert.equal(g.pronta('x/some'), undefined); assert.equal(await g.abre('x/some'), null);
  await g.traz(['v/oi'], false); await g.abre('v/oi'); await g.abre('v/oi'); assert.equal(pedidos.filter(a => a === 'v/oi').length, 1, 'a voz vem da rede uma vez só'); g.solta('a/'); assert.equal(g.pronta('a/b-1'), undefined);
});
