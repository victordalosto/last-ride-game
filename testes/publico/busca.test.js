// A rede engasga: quantas vezes o jogo tenta, e quando desiste.
import test from 'node:test';
import assert from 'node:assert/strict';
import { busca } from '../../publico/busca.js';

/** Uma rede que responde isto, uma coisa por vez: um número é a resposta, null é a conexão que caiu. */
const rede = respostas => { const pedidos = [], fila = [...respostas]; return { pedidos, pega: async url => { pedidos.push(url); const x = fila.shift(); if (x === null) throw new TypeError('Failed to fetch'); return { ok: x === 200, status: x }; } }; };
const pede = (r, op) => busca('/sons/x.mp3', { espera: 1, pega: r.pega, ...op });

test('veio de primeira: pede uma vez só', async () => { const r = rede([200]); assert.equal((await pede(r)).status, 200); assert.equal(r.pedidos.length, 1); });
test('a conexão caiu, ou o servidor engasgou: tenta até vir', async () => { const r = rede([null, 503, null, 200]); assert.equal((await pede(r)).status, 200); assert.equal(r.pedidos.length, 4); });
test('arquivo que não existe: não insiste', async () => { const r = rede([404, 200]); assert.equal((await pede(r)).status, 404); assert.equal(r.pedidos.length, 1); });
test('a rede não voltou: desiste depois de cinco, e diz por quê', async () => { const r = rede([null, null, null, null, null, 200]); await assert.rejects(pede(r), /Failed to fetch/); assert.equal(r.pedidos.length, 5); });
test('espera cada vez mais', async () => { const r = rede([null, null, null, 200]), t0 = performance.now(); await pede(r, { espera: 20 }); const ms = performance.now() - t0; assert.ok(ms >= 130 && ms < 600, `${ms.toFixed(0)} ms, para 20 + 40 + 80`); });
