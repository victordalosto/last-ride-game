import test from 'node:test';
import assert from 'node:assert/strict';
import { manobra } from '../apoio/manobra.js';
import { PASSO, PINCA, BALA, COSTURA, TELA } from '../../regras/numeros.js';
import { criaBala, passoBala, chuta, sumiu, noAnel, naVista, criaPinca, passoPinca, quantoPuxa, telaParaFerida, feridaParaTela, tremorPinca } from '../../regras/bala.js';
import { criaVan, passoVan, forca } from '../../regras/van.js';
import { sorteio } from '../../regras/sorteio.js';

test('o sentido das quatro manobras: seta leva a bala para o mesmo lado de quem opera, freio traz, acelerador afasta', () => {
  const d = manobra('direita', .5), e = manobra('esquerda', .5), f = manobra('freio', .5), a = manobra('acelerador', .5);
  assert.ok(d.u > .1 && Math.abs(d.w) < 1e-9, 'seta para a direita leva para a direita de quem opera');
  assert.ok(e.u < -.1 && Math.abs(e.w) < 1e-9, 'seta para a esquerda, para a esquerda');
  assert.ok(Math.abs(d.u + e.u) < 1e-9, 'os dois lados iguais');
  assert.ok(f.w > .1 && Math.abs(f.u) < 1e-9, 'frear traz para perto');
  assert.ok(a.w < -.05 && Math.abs(a.u) < 1e-9, 'acelerar manda para o fundo');
});

// A tabela de 4.3 do plano. É o gosto da bala: se este teste quebrar, a bala mudou.
const TEMPOS = [.15, .25, .4, .6, .9], ENCOSTA = 'encosta';
const TABELA = [
  ['direita', 43, 'u', [.01, .06, .13, .24, .43]],
  ['direita', 58, 'u', [.03, .11, .23, .41, .71]],
  ['direita', 72, 'u', [.05, .17, .35, .59, ENCOSTA]],
  ['direita', 90, 'u', [.07, .25, .50, .82, ENCOSTA]],
  ['freio', 58, 'w', [.09, .21, .40, .64, ENCOSTA]],
  ['acelerador', 58, 'w', [-.03, -.07, -.14, -.23, -.40]],
];
for (const [tecla, kmh, eixo, valores] of TABELA) test(`quanto a bala anda: ${tecla} a ${kmh} km/h`, () => {
  valores.forEach((esperado, i) => {
    const r = manobra(tecla, TEMPOS[i], kmh);
    if (esperado === ENCOSTA) assert.ok(r.longe[eixo] >= .96, `${TEMPOS[i]} s: ${r.longe[eixo].toFixed(3)} não encostou`);
    else assert.ok(Math.abs(r[eixo] - esperado) <= .04, `${TEMPOS[i]} s: ${r[eixo].toFixed(3)}, esperado ${esperado}`);
  });
});

test('um toque de 0,1 s a 43 km/h não mexe a bala', () => {
  const r = manobra('direita', .1, 43);
  assert.ok(Math.abs(r.u) < .005, String(r.u));
});

test('quando a pele abre ela está à vista, num canto sorteado e longe do círculo: quem opera precisa de quem dirige', () => {
  for (const lado of [1, -1]) {
    const { u, w } = criaBala(lado); assert.equal(sumiu(u, w), false); assert.equal(noAnel([u, w]), false); assert.equal(Math.sign(u), lado);
    const { bala } = manobra(lado > 0 ? 'esquerda' : 'direita', .5, 58, manobra('freio', .4, 58, { u, w }).bala); assert.ok(noAnel([bala.u, bala.w]), `freou, virou, e ela entrou: ${bala.u.toFixed(2)}, ${bala.w.toFixed(2)}`);
  }
});

test('por dentro a ferida é mais larga que a abertura: a bala passa da borda, some, e só lá no fim quica', () => {
  const b = { ...criaBala(), u: .9, w: 0, vu: 3, vw: 0 };
  let bateu = false, longe = 0;
  for (let i = 0; i < 120; i++) { passoBala(b, [0, 0]); if (b.vu < 0) bateu = true; longe = Math.max(longe, Math.hypot(b.u, b.w)); }
  assert.ok(bateu); assert.ok(Math.abs(longe - BALA.cavidade) < 1e-9, String(longe)); assert.ok(BALA.cavidade >= 1.1);
});

test('parada debaixo da pele, ela escorrega de volta sozinha até a beira da abertura; dali para o círculo, só com a van', () => {
  for (let a = 0; a < 6.28; a += .4) {
    const b = Object.assign(criaBala(1), { u: BALA.cavidade * Math.cos(a), w: BALA.cavidade * Math.sin(a) }); let some = 0;
    for (let i = 0; i < 6 / PASSO; i++) { passoBala(b, [0, 0]); if (sumiu(b.u, b.w)) some += PASSO; }
    assert.ok(some > 1.5 && some < 4, `volta à vista em ${some.toFixed(1)} s: dá para esperar, mas virar é bem mais rápido`);
    assert.ok(Math.abs(Math.hypot(b.u, b.w) - BALA.beira) < 1e-6 && !noAnel([b.u, b.w]), 'e para na beira, fora do círculo'); assert.ok(Math.abs(Math.atan2(b.w, b.u) - Math.atan2(Math.sin(a), Math.cos(a))) < 1e-6, 'do lado em que estava');
  }
  const p = Object.assign(criaBala(1), { u: .6, w: .3 }); for (let i = 0; i < 300; i++) passoBala(p, [0, 0]); assert.deepEqual([p.u, p.w], [.6, .3], 'mais para dentro que a beira, fica onde está');
});

test('para que lado ela sumiu: do ponto de vista de quem opera', () => {
  const casos = [[[0, 0], false], [[.6, .7], false], [[-.9, .3], false], [[.25, -.75], false], [[-.8, -.4], false], [[.2, -1.2], 'fundo'], [[-.8, -1], 'fundo'], [[.1, 1.1], 'perto'], [[-.7, .8], 'perto'], [[-1.1, .1], 'esquerda'], [[-1.1, -.4], 'esquerda'], [[1.05, .3], 'direita'], [[1.2, -.2], 'direita']];
  for (const [[u, w], lado] of casos) assert.equal(sumiu(u, w), lado, `${u}, ${w}`);
});

test('de onde quer que ela tenha sumido, a manobra contrária traz de volta, seguindo só o lado que a tela diz', () => {
  const DEVOLVE = { fundo: 'freio', perto: 'acelerador', esquerda: 'direita', direita: 'esquerda' };
  for (let a = 0; a < 24; a++) for (const r of [1.02, 1.15, BALA.cavidade]) {
    let [u, w] = [r * Math.cos(a / 24 * 2 * Math.PI), r * Math.sin(a / 24 * 2 * Math.PI)], n = 0;
    while (sumiu(u, w) && n++ < 12) { const { bala } = manobra(DEVOLVE[sumiu(u, w)], .4, 58, { u, w }); u = bala.u; w = bala.w; }
    assert.ok(n <= 6 && !sumiu(u, w), `de ${a * 15} graus, raio ${r}: ${n} manobras`);
  }
});

test('tranco dá um chute: lombada e batida para perto, buraco para o lado', () => {
  const r = sorteio(1);
  for (let i = 0; i < 50; i++) {
    const l = criaBala(), b = criaBala(), t = criaBala();
    chuta(l, 'lombada', .6, 0, r); chuta(b, 'buraco', .45, 1, r); chuta(t, 'batida', .85, 0, r);
    assert.ok(Math.abs(l.vw - .54) < 1e-9 && Math.abs(l.vu) <= .5);
    assert.ok(Math.abs(b.vu - .405) < 1e-9 && b.vw === 0);
    assert.ok(Math.abs(t.vw - 1.36) < 1e-9);
  }
  const p = criaBala(), m = criaBala();
  chuta(p, 'empurrao', .5, 0, r); assert.ok(p.vw < 0, 'empurrado por trás, vai para o fundo');
  chuta(m, 'meioFio', .5, -1, r); assert.ok(m.vu < 0);
});

test('batida não gera força: a velocidade cai e a bala só sente o tranco', () => {
  const van = { ...criaVan(), v: 20 };
  passoVan(van, { dir: 0, acel: 0 });
  van.v *= .6;
  passoVan(van, { dir: 0, acel: 0 });
  assert.deepEqual(forca(van).map(Math.abs), [0, 0]);
});

test('a ponta da pinça persegue o mouse como mola: chega logo, quase sem passar do ponto', () => {
  const p = criaPinca(); let maior = 0;
  p.u = p.w = 0; const tempo = 7 / PINCA.mola; // com mola 14, meio segundo
  for (let i = 0; i < tempo / PASSO; i++) { passoPinca(p, [.5, 0], [0, 0]); maior = Math.max(maior, p.u); }
  assert.ok(Math.abs(p.u - .5) < .03, String(p.u));
  assert.ok(maior < .53, String(maior));
});

test('não há beco sem saída: colado atrás de um ônibus, frear bastante e então acelerar traz a bala de volta', () => {
  const van = { ...criaVan(), v: 10 }, b = { ...criaBala(), u: 0, w: BALA.cavidade }; let folga = 5, menor = folga, fase = 'freia', viu = null;
  for (let t = 0; t < 12; t += PASSO) {
    if (fase === 'freia' && van.v <= 5) fase = 'acelera'; else if (fase === 'acelera' && van.v >= 13) fase = 'toques';
    passoVan(van, { dir: 0, acel: fase === 'freia' ? -1 : fase === 'acelera' ? 1 : van.v > 10 && t % .3 < .1 ? -1 : 0 }); passoBala(b, forca(van));
    folga += (10 - van.v) * PASSO; menor = Math.min(menor, folga); if (!sumiu(b.u, b.w)) viu ??= t;
  }
  assert.ok(viu < 2, `aparece aos ${viu} s`); assert.equal(sumiu(b.u, b.w), false, 'e fica à vista'); assert.ok(menor > 3, `sem encostar no ônibus: ${menor.toFixed(1)} m`);
});

test('a van empurra a mão de leve; com a bala presa, arrasta de verdade; com alguém na gaze, menos', () => {
  const fica = (...a) => { const p = criaPinca(); p.u = p.w = 0; for (let i = 0; i < 480; i++) passoPinca(p, [0, 0], [.6, -.1], quantoPuxa(...a)); return [p.u, p.w]; };
  const solta = fica('bala', false, false), presa = fica('bala', true, false), comAjuda = fica('bala', true, true), agulha = fica('costura', false, false);
  for (const [[u, w], puxa] of [[solta, PINCA.inercia], [agulha, COSTURA.puxa], [presa, PINCA.puxa], [comAjuda, PINCA.puxa * PINCA.comAjuda]]) assert.ok(Math.abs(u - .6 * puxa) < .005 && Math.abs(w + .1 * puxa * PINCA.comprido) < .005, `${u}, ${w}: de comprido puxa menos`);
  assert.deepEqual(fica('bala', false, true), solta, 'sem a bala, ajuda não muda a mão'); assert.ok(presa[0] > 3 * solta[0] && comAjuda[0] < presa[0]);
});

test('do mouse para a ferida e de volta, nos pontos conferidos da imagem', () => {
  const pontos = [[[0, 0], [643, 512]], [[-1, 0], [477, 508]], [[1, 0], [809, 517]], [[0, 1], [642, 593]], [[0, -1], [644, 449]]]; // a borda da abertura na imagem calculada
  for (const [uw, xy] of pontos) {
    const [x, y] = feridaParaTela(uw);
    assert.ok(Math.hypot(x - xy[0], y - xy[1]) < 1.5, `${uw} caiu em ${x.toFixed(1)}, ${y.toFixed(1)}`);
    const [u, w] = telaParaFerida([x, y]);
    assert.ok(Math.hypot(u - uw[0], w - uw[1]) < 1e-6);
  }
  assert.ok(feridaParaTela([0, 0], 1)[1] < feridaParaTela([0, 0])[1], 'subindo, a ponta sobe na tela');
});

test('a ponta vai onde o mouse vai, na tela inteira: não há parede invisível', () => {
  const p = criaPinca(), M = TELA.largura - 1, L = TELA.altura - 1;
  // só acima da mesa, onde não há mais chão para a ferramenta, ela para: ali a mão já está longe da ferida
  for (const mira of [[0, 150], [0, L], [M, 150], [M, L], [640, 150], [640, L], [300, 400], [1000, 400], [477, 300]]) {
    for (let i = 0; i < 90; i++) passoPinca(p, telaParaFerida(mira), [0, 0]);
    const [x, y] = feridaParaTela([p.u, p.w]); assert.ok(Math.hypot(x - mira[0], y - mira[1]) < 6, `mouse em ${mira}, ponta em ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }
  assert.ok(telaParaFerida([640, -50]).every(Number.isFinite), 'acima da tela a conta não quebra');
});

test('distância como se vê: de comprido, a mesma medida ocupa menos da metade da tela', () => { assert.ok(Math.abs(naVista(1, 0) - 1) < 1e-9); assert.ok(naVista(0, 1) > .4 && naVista(0, 1) < .47); });

test('o tremor da pinça vai de quase nada ao máximo, e é igual no servidor e no navegador', () => {
  const alcance = t => { let m = 0; for (let k = 0; k < 600; k++) m = Math.max(m, Math.hypot(...tremorPinca(k, t))); return m; };
  assert.equal(alcance(0), 0);
  assert.ok(alcance(.01) < .02);
  assert.ok(alcance(1) > .05 && alcance(1) < .11, String(alcance(1)));
  assert.deepEqual(tremorPinca(100, .5), tremorPinca(100, .5));
});
