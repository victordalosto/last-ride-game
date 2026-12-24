// Os companheiros do computador: andar pela van, saber o que é de quem, avisar. O que eles jogam bem ou mal se mede em testes/partidas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criaMente, PASSOS, POR_SEGUNDO } from '../../publico/companheiro/mente.js';
import { criaCompanheiro } from '../../publico/companheiro/companheiro.js';
import { caminha } from '../../regras/gente.js';
import { costurada } from '../../regras/cirurgia.js';
import { acende } from '../../regras/fogo.js';
import { visao, eventosDe } from '../../regras/visao.js';
import { chamaViatura } from '../../regras/policia.js';
import { noAnel } from '../../regras/bala.js';
import { BALA, GENTE, LUGARES, PASSO, RUA, TELA, VAN } from '../../regras/numeros.js';
import { criaSolo } from '../../publico/solo.js';
import { partidaEm, DOIS } from '../apoio/partida.js';
import { criaPessoa } from '../apoio/pessoa.js';

/** De `de` até o lugar em `alvo`, vendo com atraso: em quantos segundos ele para ali e aperta E, ou null se ficou indo e voltando. */
function vai(habilidade, de, alvo, manca) {
  const m = criaMente({ lugar: 0, habilidade, semente: 1, manias: [] }), g = { x: de, vx: 0, andou: 0, manca, fazendo: null, seguro: false }, vistas = [];
  for (let k = 0; k < 10 * POR_SEGUNDO; k++) {
    vistas.push({ x: g.x, vx: g.vx, manca, func: null, frente: Math.abs(g.x - alvo) <= GENTE.alcance / 2 ? { nome: 'ali' } : null }); m.abre(k / POR_SEGUNDO); // meio alcance: o que está ao lado também se oferece
    if (vistas.length > m.cabeca) { const eu = vistas.shift(); m.acheMe(eu); m.usaEm({ eu }, alvo, ['ali']); if (m.acoes.length) { assert.ok(Math.abs(g.x - alvo) <= GENTE.alcance / 2, 'o E pega o que ele quer'); return k / POR_SEGUNDO; } }
    m.lembra(m.teclas); for (let i = 0; i < PASSOS; i++) caminha(g, m.teclas);
  }
  return null;
}

test('de qualquer canto da van a qualquer lugar: corre, para em cima e aperta E, sem ficar indo e voltando', () => {
  for (const habilidade of [.7, .85, 1]) for (const [nome, alvo] of Object.entries(LUGARES).filter(([n]) => n !== 'parede')) for (let de = GENTE.limites[0]; de <= GENTE.limites[1]; de += .17) for (const manca of [0, 9]) {
    const seg = vai(habilidade, de, alvo, manca), corre = Math.abs(alvo - de) / (manca ? GENTE.manca : GENTE.anda);
    assert.ok(seg !== null, `${nome}: saiu de ${de.toFixed(2)} e não chegou (habilidade ${habilidade}${manca ? ', mancando' : ''})`); assert.ok(seg < corre + 1.6, `${nome}, de ${de.toFixed(2)}: ${seg.toFixed(1)} s para ${corre.toFixed(1)} s de corrida`);
  }
});

/** Os companheiros jogam a partida j até ate() ser verdade. Devolve em quantos segundos, ou null se passou do limite. */
function jogam(j, robos, limite, ate) {
  const evs = robos.map(() => []);
  for (let k = 0; k < limite * POR_SEGUNDO; k++) {
    if (ate()) return k / POR_SEGUNDO;
    robos.forEach((r, i) => { const q = r.ve(visao(j.p, r.lugar), evs[i]), [x, y] = q.teclas.mira; assert.ok(x >= 0 && x <= TELA.largura && y >= 0 && y <= TELA.altura, `a mão saiu da tela: ${x.toFixed(0)}, ${y.toFixed(0)}`); evs[i] = []; j.mao(r.lugar, q.teclas); for (const a of q.acoes) j.acao(r.lugar, a.a, a); });
    for (let i = 0; i < PASSOS; i++) { j.anda(PASSO); robos.forEach((r, n) => evs[n].push(...eventosDe(j.p, r.lugar))); }
  }
  return null;
}

test('na arma, com viaturas coladas dos dois lados, a mira não sai da tela: a pessoa pode trocar para ele nessa hora', () => {
  for (const habilidade of [.7, 1]) {
    const j = partidaEm('corrida'), g = j.quem(2), robo = criaCompanheiro({ lugar: 2, habilidade, semente: 4 }); costurada(j.p.ferida); g.x = LUGARES.arma; j.acao(2, 'usa');
    jogam(j, [robo], 25, () => { if (j.p.viaturas.length < 2) [-2.1, 2.1].forEach((x, i) => { chamaViatura(j.p, 5 + i); j.p.viaturas.at(-1).x = j.p.van.x + x; }); j.p.policia.cerco = 0; j.p.ferida.perdido = 0; return false; });
    assert.ok(j.eventos.some(e => e.e === 'tiro'), 'e mesmo assim ele atira');
  }
});

test('na porta com a caixinha na mão, e a van em chamas: larga ela, apaga o fogo e volta para pegar', () => {
  for (const onde of ['painel', 'armario', 'traseira']) for (const semente of [1, 2, 3]) {
    const j = partidaEm('bipe', { gente: DOIS }), g = j.quem(1), robos = [0, 1].map(lugar => criaCompanheiro({ lugar, habilidade: 1, semente: semente * 10 + lugar })); costurada(j.p.ferida); j.acao(1, 'sai');
    Object.assign(j.p.rastreador, { estado: 'solto', chao: null }); Object.assign(g, { naMao: 'caixinha', x: LUGARES.porta }); acende(j.p, onde); j.p.fogo.chamas.fill(.9);
    const apagou = jogam(j, robos, 30, () => !j.p.fogo); assert.ok(apagou !== null, `${onde}, ${semente}: o fogo continua, e ele está em ${g.func ?? 'pé'} com ${g.naMao}`);
    assert.ok(jogam(j, robos, 10, () => g.naMao === 'caixinha') !== null, `${onde}, ${semente}: esqueceu a caixinha no chão`);
  }
});

test('pedem uma curva para onde não há rua: ele abre devagar, sem mexer na bala, e aí vira', () => {
  for (const [o, lado] of [['direita', 1], ['esquerda', -1]]) for (const semente of [3, 4, 5]) {
    // alguém corta, e a bala aparece. Daí em diante a rua fica vazia, a van encostada, e a bala do lado de onde só essa curva tira
    const s = criaSolo({ missao: 'primeira', lugar: 1, semente }), p = s.partida, pessoa = criaPessoa(s, { semente }), falas = []; let t = 0, teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] };
    const passa = seg => { for (const fim = t + seg * 1000; t < fim;) { const { v, ev } = s.quadro(t += 1000 / 60, teclas); for (const e of ev) if (e.e === 'fala') falas.push(e.o); if (pessoa.para) continue; teclas = pessoa(v, ev); } };
    while (p.ferida.parte !== 'bala' && t < 60e3) passa(.1);
    pessoa.para = true; teclas = { ...teclas, esq: false, dirMao: false, mira: [100, 100] }; Object.assign(p.rua, { carros: [], coisas: [], curvas: [] }); for (const k in p.rua.prox) p.rua.prox[k] = Infinity;
    const b = p.ferida.bala, beira = lado > 0 ? RUA.pista[1] - VAN.largura / 2 - .3 : RUA.pista[0] + VAN.largura / 2 + .3; passa(1.5); Object.assign(p.van, { x: beira, dir: 0, v: 15 }); passa(.4); /* ele vê com atraso */ Object.assign(p.van, { x: beira, dir: 0 }); Object.assign(b, { u: -lado * BALA.beira, w: 0, vu: 0, vw: 0, presa: false }); falas.length = 0;
    s.acao({ a: 'pede', o, liga: true }); passa(.4); s.acao({ a: 'pede', o, liga: false }); let longe = 0, abriu = 0, veio = null;
    for (let i = 0; i < 80 && veio === null; i++) { passa(.1); abriu = Math.max(abriu, (beira - p.van.x) * lado); if (!falas.includes('vou')) longe = Math.max(longe, Math.hypot(b.u + lado * BALA.beira, b.w)); if (noAnel([b.u, b.w])) veio = .4 + i / 10; }
    assert.ok(falas.includes('abre'), `${o}, ${semente}: avisa que vai abrir (${falas})`); assert.ok(abriu > 2, `${o}, ${semente}: abre ${abriu.toFixed(1)} m`); assert.ok(longe < .12, `${o}, ${semente}: sem mexer na bala (${longe.toFixed(2)} raio)`);
    assert.ok(veio !== null && veio < 7, `${o}, ${semente}: e a bala entra no círculo (${veio} s, ${b.u.toFixed(2)})`); s.sai?.();
  }
});

test('pedem a luz onde não há poste: ele empresta por uns segundos, anda devagar, pega de volta, e não empresta outra vez logo', () => {
  const s = criaSolo({ missao: 'primeira', lugar: 1, semente: 7 }), p = s.partida, falas = []; let t = 0;
  const passa = seg => { for (const fim = t + seg * 1000; t < fim;) { const { ev } = s.quadro(t += 1000 / 60, { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 200] }); for (const e of ev) if (e.e === 'fala' && e.de !== 1) falas.push(e.o); p.ferida.perdido = 0; Object.assign(p.rua, { carros: [], coisas: [], curvas: [] }); for (const k in p.rua.prox) if (k !== 'apagado') p.rua.prox[k] = Infinity; } };
  const pede = () => { s.acao({ a: 'pede', o: 'luz', liga: true }); passa(.3); s.acao({ a: 'pede', o: 'luz', liga: false }); };
  passa(3); p.rua.apagados = [{ id: 900, z: p.van.z - 20, comp: 900 }]; passa(3); assert.equal(p.luz.bateria, 'farol', 'no escuro, o farol é dele'); falas.length = 0;
  pede(); passa(.7); assert.equal(p.luz.bateria, 'maca'); assert.ok(falas.includes('empresta') && !falas.includes('espera'), String(falas)); passa(2.5); assert.ok(p.van.v < 13, `a ${(p.van.v * 3.6).toFixed(0)} km/h`);
  passa(2.5); assert.equal(p.luz.bateria, 'farol', 'pegou de volta'); falas.length = 0; pede(); passa(.7); assert.equal(p.luz.bateria, 'farol'); assert.ok(falas.includes('espera'), String(falas)); passa(7); pede(); passa(.7); assert.equal(p.luz.bateria, 'maca', 'e depois empresta de novo');
  passa(12); p.apagao = true; passa(1); falas.length = 0; pede(); passa(.7); assert.ok(falas.includes('naoDa') && !falas.includes('empresta'), `com a bateria queimada não há o que emprestar: ${falas}`);
});

test('grudou no caminhão: o motorista segura a faixa até a polícia passar, e não joga a van nele nem derruba quem está na porta', () => {
  let grudou = 0;
  for (let semente = 1; semente <= 12; semente++) {
    const solo = criaSolo({ missao: 'bipe', lugar: 2, semente }), joga = criaPessoa(solo, { semente, habilidade: .85 }); let teclas = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] }, desde = null;
    for (let i = 0; solo.estado === 'partida' && i < 60 * 150; i++) {
      const q = solo.quadro((i + 1) * 1000 / 60, teclas), { van, caminhao } = solo.partida; teclas = joga(q.v, q.ev); if (q.ev.some(e => e.e === 'grudou')) { desde = i; grudou++; }
      if (desde === null) continue; assert.ok(!q.ev.some(e => e.e === 'tranco' && e.tipo === 'caminhao'), `semente ${semente}, ${((i - desde) / 60).toFixed(1)} s depois`);
      if (i - desde > 20 && caminhao && !caminhao.vira && Math.abs(caminhao.z - van.z) < 6) assert.ok(van.x < caminhao.x - 2, 'na faixa dela');
    }
  }
  assert.ok(grudou >= 7, grudou);
});
