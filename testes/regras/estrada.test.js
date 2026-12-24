import test from 'node:test';
import assert from 'node:assert/strict';
import { RUA, BECO, TRANCO, VAN, PASSO, CAMINHAO } from '../../regras/numeros.js';
import { curvaEm, poePosto } from '../../regras/estrada.js';
import { criaPartida } from '../../regras/partida.js';
import { pista } from '../apoio/rua.js';

const METADE = RUA.larguraFaixa / 2;
const meiaL = c => c.tipo === 'caminhao' ? CAMINHAO.meiaL : RUA.veiculos[c.tipo].meiaL;
/** Que faixas estão tomadas por veículos entre z e z + 18. */
const tomadas = (p, z) => RUA.faixas.filter(f => p.rua.carros.some(c => c.z >= z && c.z < z + RUA.livre && Math.abs(c.x - f) < METADE + meiaL(c) - .5));

test('sempre sobra uma faixa livre em 5 km de rua, com 200 sementes', () => {
  let olhou = 0, veiculos = 0;
  for (let s = 1; s <= 200; s++) {
    const p = pista({ semente: s, etapa: 'corrida', v: 17 }), vistos = new Set();
    let i = 0;
    p.van.x = -100; // fora da pista: aqui só interessa o trânsito
    while (p.van.z < 5000) p.anda(PASSO * 12, {}, () => {
      p.van.v = 17; p.van.x = -100;
      if (++i % 12) return;
      for (const c of p.rua.carros) { vistos.add(c.id); olhou++; if (tomadas(p, c.z).length >= 3) assert.fail(`semente ${s}, z ${c.z.toFixed(0)}: três faixas tomadas`); }
    });
    veiculos += vistos.size;
  }
  assert.ok(olhou > 100000 && veiculos / 200 > 20 * RUA.densidade.corrida, `olhou ${olhou}, veículos por 5 km ${veiculos / 200}`);
});

test('já no primeiro segundo há trânsito à frente; curva e buraco só depois de 90 m, e lombada, de 230', () => {
  let carros = 0;
  for (let s = 1; s <= 200; s++) {
    const p = pista({ semente: s, etapa: 'corrida' }), lombadas = [];
    for (const c of [...p.rua.coisas, ...p.rua.curvas]) assert.ok(c.z >= RUA.primeiros, `semente ${s}: ${c.tipo} em ${c.z}`);
    for (const c of p.rua.carros) assert.ok(c.z >= RUA.transitoDesde, `semente ${s}: ${c.tipo} em ${c.z}`);
    carros += criaPartida({ semente: s }).rua.carros.filter(c => c.z < 120).length;
    p.van.x = -100;
    p.anda(30, {}, () => { p.van.x = -100; p.van.v = 20; for (const c of p.rua.coisas) if (c.tipo === 'lombada') lombadas.push(c.z); });
    assert.ok(Math.min(...lombadas, 9999) >= RUA.lombadaPrimeira);
  }
  assert.ok(carros / 200 > 1, `${carros / 200} carros nos primeiros 120 m`);
});

test('com a bala por tirar, a rua obriga a manobrar mais vezes: mais trânsito, curva e lombada', () => {
  const quantos = (etapa, conta) => { let n = 0; for (let s = 1; s <= 30; s++) { const p = pista({ semente: s, etapa }), v = new Set(); while (p.van.z < 3000) p.anda(1, {}, () => { p.van.x = -100; p.van.v = 25; for (const c of conta(p.rua)) v.add(c.id); }); n += v.size; } return n; };
  for (const [tipo, conta] of [['transito', r => r.carros], ['curva', r => r.curvas], ['lombada', r => r.coisas.filter(c => c.tipo === 'lombada')]])
    assert.ok(quantos('calma', conta) > quantos('bipe', conta) * 1.2, tipo);
});

function tudo(semente, metros = 5000) { // tudo o que nasce em alguns quilômetros
  const p = pista({ semente, etapa: 'corrida' }), v = { coisas: new Map(), curvas: new Map(), placas: new Map() };
  while (p.van.z < metros) p.anda(1, {}, () => { p.van.x = -100; p.van.v = 25; for (const k of Object.keys(v)) for (const c of p.rua[k]) v[k].set(`${c.id}${c.tipo}`, c); });
  return { coisas: [...v.coisas.values()], curvas: [...v.curvas.values()], placas: [...v.placas.values()] };
}

test('lombada longe de curva e de boca de beco, com placa 90 m antes', () => {
  let n = 0;
  for (let s = 1; s <= 60; s++) {
    const { coisas, curvas, placas } = tudo(s), bocas = coisas.filter(c => c.tipo === 'boca');
    for (const l of coisas.filter(c => c.tipo === 'lombada')) {
      n++;
      for (const c of curvas) assert.ok(l.z <= c.z - RUA.lombadaLonge || l.z >= c.z + c.comp + RUA.lombadaLonge, `semente ${s}: lombada ${l.z} na curva ${c.z}+${c.comp}`);
      for (const b of bocas) assert.ok(l.z <= b.z - RUA.lombadaLonge || l.z >= b.z + b.comp + RUA.lombadaLonge, `semente ${s}: lombada na boca`);
      assert.ok(placas.some(q => q.tipo === 'lombada' && Math.abs(q.z - (l.z - RUA.placaAntes)) < 1e-6));
    }
    for (const b of bocas) { assert.ok(placas.some(q => q.tipo === 'beco' && Math.abs(q.z - (b.z - RUA.placaAntes)) < 1e-6)); for (const c of curvas) assert.ok(b.z >= c.z + c.comp || b.z + b.comp <= c.z, 'boca de beco fora de curva'); }
    for (const c of curvas) assert.ok(c.comp >= 45 && c.comp <= 90 && c.forca >= .5 && c.forca <= 1 && Math.abs(c.lado) === 1);
  }
  assert.ok(n > 300, String(n));
});

test('as distâncias médias seguem a tabela e a densidade da etapa', () => {
  const conta = t => { let n = 0; for (let s = 1; s <= 40; s++) { const u = tudo(s); n += (t === 'curva' ? u.curvas : u.coisas.filter(c => c.tipo === t)).length; } return 40 * 5000 / n; };
  for (const [tipo, nome] of [['buraco', 'buraco'], ['lombada', 'lombada'], ['curva', 'curva'], ['boca', 'beco']]) {
    const media = conta(tipo), alvo = RUA[nome][0] / RUA.densidade.corrida;
    assert.ok(media > alvo * .85 && media < alvo * 1.4, `${nome}: um a cada ${media.toFixed(0)} m, alvo ${alvo.toFixed(0)}`);
  }
});

test('o buraco pega meia faixa: desviando para o outro lado, a van passa', () => {
  for (const x of [METADE / 2, -METADE / 2]) {
    const cai = pista({ vazia: true }), passa = pista({ vazia: true });
    for (const p of [cai, passa]) p.rua.coisas.push({ id: 1, tipo: 'buraco', z: 10, x, largo: RUA.buracoLargo, comp: 1.6 });
    passa.van.x = -Math.sign(x) * (METADE - VAN.largura / 2 + .05);
    let t = null; cai.anda(1, {}, p => { if (p.trancos.length) t = p.trancos[0]; });
    assert.deepEqual([t.tipo, t.forca, t.lado], ['buraco', TRANCO.buraco, Math.sign(x)]);
    passa.anda(1, {}, p => assert.equal(p.trancos.length, 0));
  }
});

test('lombada: força (v − 7) / 17, e devagar só range', () => {
  const passa = v => { const p = pista({ vazia: true, v }); p.rua.coisas.push({ id: 1, tipo: 'lombada', z: 5, x: 0, largo: 12.5, comp: 1.6 }); let t; p.anda(2, {}, () => { p.van.v = v; if (p.trancos[0]) t = p.trancos[0]; }); return { t, nomes: p.nomes() }; };
  const lenta = passa(11.9), rapida = passa(24);
  assert.ok(lenta.t.forca < TRANCO.cai); assert.ok(lenta.nomes.includes('range'));
  assert.ok(Math.abs(rapida.t.forca - 1) < .001); assert.ok(!rapida.nomes.includes('range'));
  assert.equal(passa(6).t, undefined);
});

test('bater num carro: tranco de 0,85, sobra 60% da velocidade, e não bate de novo em seguida', () => {
  const p = pista({ vazia: true, v: 20 });
  p.rua.carros.push({ id: 1, tipo: 'carro', z: 12, x: 0, v: 11, cruzeiro: 11, faixa: 2, cor: .5, freia: false, troca: Infinity });
  const batidas = []; let v;
  p.anda(1.7, {}, () => { if (p.trancos.length) { batidas.push(p.trancos[0]); v ??= p.van.v; } });
  assert.equal(batidas.length, 1); assert.deepEqual([batidas[0].tipo, batidas[0].forca], ['batida', TRANCO.batida]);
  assert.ok(Math.abs(v - 12) < .3, String(v));
  assert.ok(p.rua.carros[0].z > p.van.z + 4, 'o carro foi empurrado para a frente');
  assert.equal(p.rua.trincas, 1);
});

test('raspar de lado num carro empurra a van de volta para a faixa', () => {
  const p = pista({ vazia: true, v: 13 });
  p.rua.carros.push({ id: 1, tipo: 'carro', z: 0, x: -3.55, v: 13, cruzeiro: 13, faixa: 1, cor: .5, freia: false, troca: Infinity });
  p.anda(1.2, { dir: -1 }, () => { p.van.v = 13; });
  assert.ok(p.nomes().includes('trinca'));
  assert.ok(p.van.x - p.rua.carros[0].x >= 1.9, `van ${p.van.x}`);
});

test('passar rente a um carro faz vuum, do lado certo', () => {
  const p = pista({ vazia: true, v: 20 }); p.van.x = -1.2;
  p.rua.carros.push({ id: 1, tipo: 'carro', z: 15, x: -3.55, v: 11, cruzeiro: 11, faixa: 1, cor: .5, freia: false, troca: Infinity });
  p.anda(3);
  assert.deepEqual(p.eventos.filter(e => e.e === 'vuum').map(e => [e.lado, e.para]), [[-1, 'volante']]);
  assert.equal(p.trancos.length, 0);
});

test('o meio-fio segura a van, com um tranco de 0,35 por vez', () => {
  const p = pista({ vazia: true }); let n = 0;
  p.anda(2.5, { dir: 1 }, () => { n += p.trancos.length; assert.ok(p.van.x <= RUA.pista[1] - VAN.largura / 2 + 1e-9); });
  assert.equal(n, 2, 'um a cada 1,5 s encostada');
  assert.ok(p.eventos.some(e => e.e === 'raspou' && e.lado === 1));
});

test('a curva empurra a van para fora, e a tecla corrige', () => {
  const c = { id: 1, z: 0, comp: 90, lado: 1, forca: 1 };
  const solta = pista({ vazia: true, v: 20 }); solta.rua.curvas.push(c); solta.anda(2);
  assert.ok(solta.van.x < -2, String(solta.van.x));
  assert.equal(curvaEm(solta.rua, -5), 0); assert.ok(curvaEm(solta.rua, 45) > .99); assert.ok(curvaEm(solta.rua, 3) < .5);
  const firme = pista({ vazia: true, v: 20 }); firme.rua.curvas.push(c);
  for (let i = 0; i < 60; i++) firme.anda(2 / 60, { dir: firme.van.x < 0 ? 1 : 0 });
  assert.ok(Math.abs(firme.van.x) < 1);
});

test('a sirene roubada tira da frente os carros a até 70 m', () => {
  const p = pista({ vazia: true, v: 14 }), carro = (id, z) => ({ id, tipo: 'carro', z, x: 0, v: 12, cruzeiro: 12, faixa: 2, cor: .5, freia: false, troca: Infinity });
  p.rua.carros.push(carro(1, 50), carro(2, 110));
  p.luz.sirene = true; p.anda(2);
  const x = id => p.rua.carros.find(c => c.id === id).x;
  assert.ok(x(1) < -3, String(x(1)));
  assert.equal(x(2), 0, 'longe demais para ouvir');
});

// ---------- beco ----------
const naBoca = (v = 15, x = 0) => { const p = pista({ vazia: true, v }); p.van.x = x; p.rua.coisas.push({ id: 1, tipo: 'boca', z: 20, x: 3.6, largo: 5, comp: BECO.janela }); return p; };

test('entra no beco quem está na direita, vira na boca e vem a até 58 km/h', () => {
  const p = naBoca(); p.anda(3, {}, () => p.van.z < 24); p.anda(.4, { dir: 1 });
  assert.ok(p.rua.beco); assert.deepEqual(p.nomes(), ['beco']);
  const reto = naBoca(); reto.anda(3); assert.equal(reto.rua.beco, null, 'sem virar, passa reto');
  const meio = naBoca(15, -3.55); meio.anda(3, {}, () => meio.van.z < 24); meio.anda(.3, { dir: 1 }); assert.equal(meio.rua.beco, null, 'da faixa do meio não dá');
  const rapido = naBoca(20); rapido.anda(3, {}, () => rapido.van.z < 24); rapido.anda(.4, { dir: 1 });
  assert.equal(rapido.rua.beco, null); assert.ok(rapido.nomes().includes('trinca'), 'rápido demais raspa na quina');
});

test('o beco dura 13 s, é estreito, sacode, e não conta distância até o posto', () => {
  const p = naBoca(); poePosto(p, 900); p.rua.curvas.push({ id: 9, z: 300, comp: 60, lado: 1, forca: 1 });
  p.anda(3, {}, () => p.van.z < 24); p.anda(.3, { dir: 1 });
  assert.ok(p.rua.beco);
  const falta = p.rua.posto.z - p.van.z, curva = p.rua.curvas[0].z - p.van.z; let trancos = 0, t = 0;
  p.anda(20, {}, () => { p.van.v = 14; trancos += p.trancos.filter(x => x.tipo === 'beco').length; assert.ok(Math.abs(p.van.x) <= BECO.largura / 2 - VAN.largura / 2 + 1e-9); t += PASSO; return !!p.rua.beco; });
  assert.ok(Math.abs(t - BECO.dura) < .4, `durou ${t}`);
  assert.ok(trancos >= 2, `${trancos} trancos`);
  assert.ok(Math.abs(p.rua.posto.z - p.van.z - falta) < .5); assert.ok(Math.abs(p.rua.curvas[0].z - p.van.z - curva) < .5);
  assert.deepEqual(p.nomes().filter(e => e === 'beco').length, 2);
});

test('farol apagado por 4 s seguidos no beco: escuro; acender zera', () => {
  const p = naBoca(); p.anda(3, {}, () => p.van.z < 24); p.anda(.3, { dir: 1 });
  p.luz.bateria = 'maca'; p.anda(3.5); assert.ok(p.rua.beco.escuro < BECO.escuro);
  p.luz.bateria = 'farol'; p.anda(.1); assert.equal(p.rua.beco.escuro, 0);
  p.luz.bateria = 'maca'; p.anda(4.1); assert.ok(p.rua.beco.escuro >= BECO.escuro);
});

test('ao sair do beco, nada no caminho por 60 m', () => {
  for (let s = 1; s <= 40; s++) {
    const p = pista({ semente: s, etapa: 'corrida' }); p.van.x = 0;
    p.rua.coisas.push({ id: 900, tipo: 'boca', z: 5, x: 3.6, largo: 5, comp: BECO.janela });
    p.rua.carros = p.rua.carros.filter(c => c.z > 40);
    p.anda(3, {}, () => p.van.z < 6); p.van.v = 15; p.anda(.3, { dir: 1 }); assert.ok(p.rua.beco, `semente ${s}`);
    p.anda(20, {}, () => { p.van.v = 15; return !!p.rua.beco; });
    for (const c of [...p.rua.carros, ...p.rua.coisas]) assert.ok(c.z < p.van.z - 3 || c.z > p.van.z + BECO.livre - 1, `semente ${s}: ${c.tipo} a ${(c.z - p.van.z).toFixed(0)} m`);
  }
});

test('não nasce beco com caminhão por perto, e o trânsito deixa a faixa do meio livre', () => {
  const p = pista({ etapa: 'bipe' }); p.van.x = -100;
  p.caminhao = { z: 0, x: 0, v: CAMINHAO.v };
  p.anda(60, {}, () => { p.van.x = -100; p.van.v = 14.5; p.caminhao.z = p.van.z; });
  assert.equal(p.rua.coisas.filter(c => c.tipo === 'boca').length, 0);
  assert.ok(p.rua.carros.length > 0);
  for (const c of p.rua.carros) if (Math.abs(c.z - p.van.z) < 100) assert.ok(Math.abs(c.x - RUA.faixas[0]) < 1, `${c.tipo} em x ${c.x}`);
});

test('mesma semente, mesma rua', () => {
  const foto = s => { const p = pista({ semente: s, etapa: 'corrida' }); p.anda(20, { dir: 0 }); return JSON.stringify(p.rua); };
  assert.equal(foto(5), foto(5)); assert.notEqual(foto(5), foto(6));
});
