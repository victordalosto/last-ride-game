import test from 'node:test';
import assert from 'node:assert/strict';
import { PASSO, PINCA, LAMINA, COSTURA, SANGUE, ANEL, BALA, TRANCO, REDE } from '../../regras/numeros.js';
import { reabre, balas, fechou } from '../../regras/cirurgia.js';
import { pontoEm, aoLado } from '../../regras/corte.js';
import { mesa, mira } from '../apoio/ferida.js';

const perto = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} longe de ${b}`);
const meio = { dirMao: true, mira: mira(0, .1) };

// ---------- cortar ----------

test('cortar uma rodada: encosta na marca, segura, puxa pela linha; a pele abre, e a bala aparece lá dentro', () => {
  const m = mesa({ parte: 'corte' }).vive(1, null).vive(.8, { mira: mira(...pontoEm(mesa({ parte: 'corte' }).f.corte.linha, 0)) }); let seg = 0;
  m.vive(12, () => m.corta(), {}, () => { seg += PASSO; return m.f.corte.feito < 1; });
  assert.deepEqual(m.nomes(), ['abriu']); assert.ok(seg > 4.2 && seg < 6.5, `${seg} s: a lâmina é pesada`); assert.deepEqual(m.f.corte.riscos, []);
  assert.equal(m.f.parte, 'corte'); m.vive(LAMINA.abre + .1, null); assert.deepEqual([m.f.parte, m.f.abre], ['bala', 1]); assert.equal(m.f.bala.presa, false);
});

test('de qualquer linha, quem segue até o fim abre a pele uma vez só, e a mão fica livre', () => {
  for (let semente = 1; semente <= 40; semente++) { const m = mesa({ parte: 'corte', semente }); m.vive(.8, () => m.naMarca()).vive(8, () => m.corta(semente % 2 ? .03 : .06), {}, () => m.f.parte === 'corte'); assert.deepEqual(m.nomes(), ['abriu'], `semente ${semente}`); assert.equal(m.f.corte.cortando, false); m.vive(.5, { mira: mira(0, .1) }); assert.ok(Math.abs(m.f.pinca.u) < .02, 'a ponta segue o mouse de novo'); }
});

test('o mouse anda de pixel em pixel: parado meio pixel antes do fim da linha, a pele abre do mesmo jeito', () => {
  for (let semente = 1; semente <= 12; semente++) {
    const m = mesa({ parte: 'corte', semente }).vive(.8, () => m1()), [x, y] = mira(...pontoEm(m.f.corte.linha, 1)); function m1() { return { mira: mira(...pontoEm(mesa({ parte: 'corte', semente }).f.corte.linha, 0)) }; }
    m.vive(9, () => { const q = m.corta(); return { ...q, mira: q.mira[0] > x - .5 ? [x - .5, y] : q.mira }; }, {}, () => m.f.corte.feito < 1);
    assert.equal(m.f.corte.feito, 1, `semente ${semente}: parou em ${m.f.corte.feito}`); assert.deepEqual(m.nomes(), ['abriu']);
  }
});

test('soltar no meio não fere: a marca fica onde parou, e se continua dali', () => {
  const m = mesa({ parte: 'corte' }).vive(.8, () => m0()); function m0() { return { mira: mira(-LAMINA.ate, 0) }; }
  m.vive(2, () => m.corta()); const { feito } = m.f.corte; assert.ok(m.f.corte.cortando && feito > .2 && feito < .6);
  m.vive(1, { mira: mira(.9, .8) }, { F: [.9, 0] }); assert.equal(m.f.corte.cortando, false); assert.equal(m.f.corte.feito, feito, 'nem anda sozinha'); assert.deepEqual(m.nomes(), []);
  m.vive(.8, () => m.naMarca()).vive(.5, () => m.corta()); assert.ok(m.f.corte.cortando && m.f.corte.feito > feito); assert.deepEqual(m.nomes(), []);
});

test('a van vira com a lâmina dentro: risca a pele, dói, sangra, e o risco fica. Quem levanta antes não risca', () => {
  const corta = () => { const m = mesa({ parte: 'corte' }); m.vive(.8, () => m.naMarca()).vive(1.5, () => m.corta()); return m; };
  const m = corta(), s = m.f.sangue; m.vive(1, () => m.corta(), { F: [.75, 0] }, () => !m.eventos.length);
  assert.deepEqual(m.eventos, [{ e: 'espetada', por: 'arrastou' }]); assert.equal(m.f.corte.riscos.length, 1); assert.equal(m.f.corte.riscos[0].length, 4); assert.equal(m.f.corte.cortando, false);
  assert.ok(m.f.dor > 0 && m.f.pinca.fora > 0 && m.f.sangue > s + SANGUE.espetada - .05);
  const calma = corta(); calma.vive(.2, () => calma.corta(), { F: [.75, 0] }).vive(1, { mira: mira(0, 0) }, { F: [.75, 0] }); assert.deepEqual(calma.nomes(), []);
  const seguro = corta(); seguro.vive(.05, () => ({ ...seguro.corta(), segura: true }), { trancos: [{ forca: .85, tipo: 'batida', lado: 1 }] }); assert.deepEqual(seguro.nomes(), [], 'espaço levanta tudo');
});

test('dá tempo de soltar: nem a freada mais forte risca antes de um quarto de segundo, e acertar a mão no volante não risca nunca', () => {
  const vive = (F, seg) => { const m = mesa({ parte: 'corte' }); m.vive(.8, () => m.naMarca()).vive(1.5, () => m.corta()); let t = 0; m.vive(seg, () => m.corta(), { F }, () => { t += PASSO; return !m.eventos.length; }); return [t, m]; };
  for (const F of [[1, 0], [0, 1], [0, -1]]) { const [t, m] = vive(F, 2); assert.equal(m.eventos[0]?.por, 'arrastou', String(F)); assert.ok(t > .22, `${F}: riscou em ${t.toFixed(2)} s`); }
  for (const F of [[.3, 0], [0, .5], [0, -.5], [-1, 0]]) { const [, m] = vive(F, 2); assert.deepEqual(m.nomes(), [], `${F}: para trás, ou de leve, não risca`); }
  const curto = mesa({ parte: 'corte' }); curto.vive(.8, () => curto.naMarca()).vive(1, () => curto.corta()).vive(.15, () => curto.corta(), { F: [.75, 0] }).vive(1, () => curto.corta()); assert.deepEqual(curto.nomes(), [], 'um toque de volante');
});

test('empurrada para trás, a lâmina passa por onde já abriu, e o corte espera', () => {
  const m = mesa({ parte: 'corte' }); m.vive(.8, () => m.naMarca()).vive(2, () => m.corta()); const { feito } = m.f.corte; m.vive(1, () => m.corta(), { F: [-.8, 0] });
  assert.ok(m.f.corte.cortando && m.f.corte.feito - feito < .06, `andou ${m.f.corte.feito - feito}`); const [u, w] = [m.f.pinca.u, m.f.pinca.w]; assert.ok(u < pontoEm(m.f.corte.linha, m.f.corte.feito)[0] - .2); perto(aoLado(m.f.corte.linha, [u, w]).fora, 0, .01, 'por cima do corte');
});

test('um tranco com a lâmina dentro também risca; um fraco, não', () => {
  for (const [forca, por] of [[.5, 'tranco'], [TRANCO.cai, null]]) {
    const m = mesa({ parte: 'corte' }); m.vive(.8, () => m.naMarca()).vive(1, () => m.corta()).vive(.1, () => m.corta(), { trancos: [{ forca, tipo: 'buraco', lado: 1 }] });
    assert.deepEqual(m.eventos, por ? [{ e: 'espetada', por }] : []);
  }
});

test('apressar o mouse não risca nem faz a lâmina correr: ela segue a linha no passo dela, até onde a mira está', () => {
  for (let semente = 1; semente <= 30; semente++) {
    const m = mesa({ parte: 'corte', semente }); m.vive(.8, () => m.naMarca()); const fim = mira(...pontoEm(m.f.corte.linha, 1)); m.vive(1, { dirMao: true, mira: fim }); // o mouse já no fim da linha
    perto(m.f.corte.feito * m.f.corte.longa, LAMINA.v, .03, 'no passo da lâmina'); perto(aoLado(m.f.corte.linha, [m.f.pinca.u, m.f.pinca.w]).fora, 0, .01, 'em cima da linha');
    m.vive(8, { dirMao: true, mira: [fim[0] + 60, fim[1]] }, {}, () => m.f.corte.feito < 1); assert.deepEqual(m.nomes(), ['abriu'], `semente ${semente}: passar do fim não risca`);
  }
  const m = mesa({ parte: 'corte' }); m.vive(.8, () => m.naMarca()); const parada = mira(...pontoEm(m.f.corte.linha, .2)); m.vive(3, { dirMao: true, mira: parada }); perto(m.f.corte.feito, .2, .01, 'a mira parou, a lâmina para');
});

test('para cima e para baixo a lâmina vai com a mira: dentro da faixa não risca, fora dela risca. Uma escorregada curta dá para corrigir', () => {
  const corta = (dw, seg) => { const m = mesa({ parte: 'corte' }); m.vive(.8, () => m.naMarca()).vive(1, () => m.corta()); const la = () => { const [u, w] = pontoEm(m.f.corte.linha, m.f.corte.feito + .06); return { dirMao: true, mira: mira(u, w + dw) }; }; return m.vive(seg, la); };
  for (const s of [-1, 1]) {
    assert.deepEqual(corta(s * LAMINA.risca[1] * .85, 1.5).nomes(), [], 'na beira da faixa'); assert.deepEqual(corta(s * LAMINA.risca[1] * 1.2, .6).eventos, [{ e: 'espetada', por: 'riscou' }]);
    const m = corta(s * .9, .15); m.vive(1, () => m.corta()); assert.deepEqual(m.nomes(), [], 'escorregou e voltou');
  }
});

test('bisturi fora da marca não corta: a marca pisca. Encostar com o botão já apertado começa a cortar', () => {
  const m = mesa({ parte: 'corte' }).vive(.8, { mira: mira(.5, .5) }); m.fecha(); assert.deepEqual(m.nomes(), ['vazio']);
  m.vive(.8, { dirMao: true, mira: mira(.5, .5) }); assert.equal(m.f.corte.cortando, false); assert.equal(m.f.corte.feito, 0);
  m.limpa().vive(.6, () => ({ ...m.naMarca(), dirMao: true })); assert.ok(m.f.corte.cortando); assert.deepEqual(m.nomes(), []);
});

test('os riscos guardados têm limite, e a ferida continua cabendo numa mensagem', () => {
  const m = mesa({ parte: 'corte' });
  for (let i = 0; i < LAMINA.riscos + 5; i++) m.vive(LAMINA.fora + .8, () => m.naMarca()).vive(.3, () => m.corta()).vive(.1, () => m.corta(), { trancos: [{ forca: .6, tipo: 'buraco', lado: 1 }] });
  assert.equal(m.f.corte.riscos.length, LAMINA.riscos); assert.ok(JSON.stringify(m.f).length < 6000, String(JSON.stringify(m.f).length));
});

// ---------- tirar a bala ----------

test('só pega com a bala dentro do círculo: fora dele a pinça fecha no vazio, mesmo em cima dela', () => {
  for (const [bala, pega] of [[[0, .1], true], [[.45, .05], true], [[-.6, .1], false], [[.1, -.6], false], [[0, .8], false], [BALA.inicio, false], [[1.05, .1], false], [[0, -1.2], false]]) {
    const m = mesa({ bala }); m.pega(); assert.equal(m.f.bala.presa, pega, String(bala)); assert.deepEqual(m.nomes(), [pega ? 'pegou' : 'vazio']); assert.equal(Math.hypot(m.f.bala.vu, m.f.bala.vw), 0, 'e a bala nem se mexe');
  }
});

test('segura dentro do círculo por uns quatro segundos e sai: "tlim", e a agulha é a próxima', () => {
  const m = mesa({ bala: [0, .1] }).pega(); assert.ok(m.f.bala.presa);
  m.vive(PINCA.sobe - .2, meio); assert.ok(!m.f.bala.fora); m.vive(.3, meio);
  assert.ok(m.f.bala.fora); assert.deepEqual(m.eventos, [{ e: 'pegou' }, { e: 'salva' }, { e: 'tlim', qual: 1 }]); assert.ok(m.f.calmo > 0, 'o monitor acalma');
  assert.equal(m.f.parte, 'costura'); assert.equal(m.f.pontos.length, COSTURA.marcas.length); assert.deepEqual(balas(m.f), [1, 1]);
});

test('fora do círculo ela para de subir, e continua de onde parou', () => {
  const m = mesa({ bala: [0, .1] }).pega().vive(1, meio), { sobe } = m.f.bala; const fora = { dirMao: true, mira: mira(ANEL.r + .2, .05) };
  m.vive(.5, fora); const aqui = m.f.bala.sobe; assert.ok(aqui < sobe + .06); m.vive(1, fora); assert.equal(m.f.bala.sobe, aqui); assert.ok(m.f.bala.presa, 'mas não cai');
  m.vive(1, meio); assert.ok(m.f.bala.sobe > aqui + .15);
});

test('longe da bala é um clique seco; bala correndo não se deixa pegar; e um clique logo depois do outro não conta', () => {
  const longe = mesa({ bala: [-.4, .1] }); longe.vive(.8, { mira: mira(.4, .1) }); longe.fecha(); assert.deepEqual(longe.nomes(), ['vazio']);
  longe.fecha(); assert.deepEqual(longe.nomes(), ['vazio'], 'travada um instante');
  const corre = mesa({ bala: [0, .1] }).vive(.8, { mira: mira(0, .1) }); corre.f.bala.vu = PINCA.velPega + .1; corre.fecha(); assert.equal(corre.f.bala.presa, false);
});

test('escapa sem ferir se a mão abre ou se a pessoa se segura', () => {
  for (const [por, maos] of [['mao', { ...meio, dirMao: false }], ['segurou', { ...meio, segura: true }]]) {
    const m = mesa({ bala: [0, .1] }).pega().limpa(), antes = { s: m.f.sangue, p: m.f.perdido }; m.vive(.05, maos);
    assert.equal(m.f.bala.presa, false, por); assert.deepEqual(m.eventos, [{ e: 'escapou', por }]); assert.ok(m.f.sangue - antes.s < .05 && m.f.perdido - antes.p < .01, 'não machuca');
  }
});

test('presa, a van arrasta a mão: quem corrige para o outro lado salva, quem não corrige espeta', () => {
  const F = [(PINCA.borda + .035) / PINCA.puxa / (1 - Math.exp(-1.9 / PINCA.cede)), 0], pegou = () => mesa({ bala: [0, .1] }).pega().vive(.5, meio).limpa(); // em 2 s, passa da borda por pouco
  const parada = pegou().vive(2, meio, { F }); assert.deepEqual(parada.eventos, [{ e: 'espetada', por: 'puxou' }]); assert.ok(parada.f.bala.u > .8, 'e a bala cai ali, do lado para onde a van puxou');
  const corrige = pegou().vive(.15, meio, { F }).vive(1, { ...meio, mira: mira(-.7, .1) }, { F }); assert.ok(corrige.f.bala.presa); assert.deepEqual(corrige.nomes(), []);
  const ajudada = pegou().vive(2, meio, { F, ajuda: {} }); assert.ok(ajudada.f.bala.presa, 'com alguém na gaze, a mesma curva não chega na borda');
});

test('acelerar puxa para o fundo, frear puxa para perto', () => {
  for (const [w, F, lado] of [[0, -.9, -1], [.4, 1.1, 1]]) {
    const maos = { dirMao: true, mira: mira(0, w) }, m = mesa({ bala: [0, w] }).pega().vive(.5, maos).limpa().vive(1.5, maos, { F: [0, F] });
    assert.deepEqual(m.eventos, [{ e: 'espetada', por: 'puxou' }]); assert.ok(m.f.bala.w * lado > .7, String(m.f.bala.w));
  }
});

test('espeta: na borda e num tranco. Dói, sangra, e a bala cai de novo', () => {
  const casos = { encostou: m => { while (m.f.bala.presa) m.vive(.02, { ...meio, mira: mira(1.1, .1) }); }, tranco: m => m.vive(.1, meio, { trancos: [{ forca: .45, tipo: 'buraco', lado: 1 }] }) };
  for (const [por, faz] of Object.entries(casos)) {
    const m = mesa({ bala: [0, .1] }).pega().vive(.5, meio).limpa(), s = m.f.sangue, p = m.f.perdido; faz(m);
    assert.deepEqual(m.eventos, [{ e: 'espetada', por }]); assert.equal(m.f.bala.presa, false, por); assert.equal(m.f.bala.sobe, 0); assert.ok(m.f.dor > 0 && m.f.pinca.fora > 0, por); assert.ok(m.f.sangue > s && m.f.perdido - p >= SANGUE.perde.espetada, por);
  }
});

test('depois de espetar, a pinça fica fora por 1,1 s', () => {
  const tranco = { trancos: [{ forca: .5, tipo: 'lombada', lado: 0 }] }, m = mesa({ bala: [0, .1] }).pega().vive(.3, meio).limpa().vive(.1, meio, tranco);
  assert.deepEqual(m.nomes(), ['espetada']); m.fecha(); assert.equal(m.nomes().length, 1, 'fora, não fecha');
  m.vive(PINCA.fora, { mira: mira(0, .1) }); assert.equal(m.f.pinca.fora, 0); assert.ok(m.f.pinca.dentro);
});

test('sem a bala na pinça, um tranco não fere; com ela, um tranco fraco também não', () => {
  const vazia = mesa({ bala: [-.5, .1] }).vive(.8, { mira: mira(0, .1) }).vive(.1, { mira: mira(0, .1) }, { trancos: [{ forca: .85, tipo: 'batida', lado: 0 }] }); assert.deepEqual(vazia.nomes(), []);
  const m = mesa({ bala: [0, .1] }).pega().vive(.3, meio).limpa().vive(.1, meio, { trancos: [{ forca: TRANCO.cai, tipo: 'batida', lado: 0 }] }); assert.deepEqual(m.nomes(), []); assert.ok(m.f.bala.presa);
});

test('no finzinho da subida ela está salva: nem tranco nem força tiram', () => {
  const m = mesa({ bala: [0, .1] }).pega().vive(PINCA.sobe * PINCA.salva + .05, meio).limpa(); m.vive(PINCA.sobe * (1 - PINCA.salva) + .1, { ...meio, mira: mira(1.2, .1) }, { F: [1, 0], trancos: [{ forca: 1, tipo: 'batida', lado: 0 }] });
  assert.deepEqual(m.nomes(), ['tlim']);
});

test('os trancos chutam a bala solta, e só ela', () => {
  const m = mesa({ bala: BALA.inicio }).vive(1, null, { trancos: [{ forca: .8, tipo: 'lombada', lado: 0 }] }); assert.ok(m.f.bala.w > BALA.inicio[1] + .05);
  const f = mesa({ parte: 'corte' }).vive(1, null, { trancos: [{ forca: .8, tipo: 'lombada', lado: 0 }], F: [1, 0] }).f.bala; assert.deepEqual([f.u, f.w], BALA.inicio, 'com a pele fechada ela espera no lugar');
});

// ---------- costurar ----------

test('costurar uma rodada: um clique em cada marca, a linha passa, a fenda fecha e o amigo para de sangrar', () => {
  const m = mesa({ parte: 'costura' }); [2, 0, 1, 4, 3].forEach((i, n) => { m.limpa().costura(i); assert.deepEqual(m.eventos, n < 4 ? [{ e: 'ponto', n: n + 1 }] : [{ e: 'ponto', n: 5 }, { e: 'curativo' }]); });
  assert.ok(fechou(m.f)); const p = m.f.perdido; m.vive(60, null); assert.equal(m.f.perdido, p, 'fechada, para de sangrar'); perto(m.f.sangue, SANGUE.minimo, .001); assert.equal(m.f.mao, 'longe');
});

test('agulha fora da marca fura a pele; fora da pele, nada; e a mesma marca não se costura duas vezes', () => {
  const m = mesa({ parte: 'costura' }).vive(.8, { mira: mira(.18, .6) }), s = m.f.sangue; m.fecha({}, { F: [0, 0], M: 1 });
  assert.deepEqual(m.eventos, [{ e: 'espetada', por: 'furou' }]); assert.ok(m.f.sangue > s && m.f.pinca.fora <= COSTURA.fora && m.f.dor > 0);
  m.limpa().vive(1, { mira: mira(2, 1) }); m.fecha(); assert.deepEqual(m.nomes(), ['vazio']);
  m.limpa().costura(2); assert.deepEqual(m.nomes(), ['ponto']); m.limpa().vive(.5, { mira: mira(0, .05) }); m.fecha({}, { F: [0, 0], M: 1 }); assert.deepEqual(m.eventos, [{ e: 'espetada', por: 'furou' }]);
});

test('enquanto a linha passa a agulha fica na pele, e a mão não começa outro ponto', () => {
  const m = mesa({ parte: 'costura' }).vive(.8, { mira: mira(0, .05) }); assert.equal(m.fecha(), true); m.vive(.2, { mira: mira(.72, .05) });
  assert.deepEqual([m.f.pinca.u, m.f.pinca.w], [0, .05]); assert.ok(m.f.pontos[2].feito > .3 && m.f.pontos[2].feito < .5); assert.equal(m.fecha(), false); m.vive(COSTURA.passa, { mira: mira(.72, .05) }); assert.deepEqual(m.nomes(), ['ponto']);
});

test('tranco sem espaço estoura o último ponto dado, e o que estava passando; com espaço, nenhum', () => {
  const dois = () => { const m = mesa({ parte: 'costura' }).costura(1).costura(3); m.vive(.8, { mira: mira(0, .05) }); m.fecha(); return m.vive(.1, { mira: mira(0, .05) }).limpa(); }, tranco = { trancos: [{ forca: .6, tipo: 'lateral', lado: 1 }] };
  const m = dois().vive(.1, { mira: mira(0, .05) }, tranco); assert.deepEqual(m.eventos, [{ e: 'estourou', n: 1 }]); assert.deepEqual(m.f.pontos.map(q => q.feito), [0, 1, 0, 0, 0]);
  const s = dois().vive(.1, { mira: mira(0, .05), segura: true }, tranco); assert.deepEqual(s.nomes(), []); assert.deepEqual(s.f.pontos.map(q => q.feito > 0), [false, true, true, true, false]);
  const leve = dois().vive(.1, { mira: mira(0, .05) }, { trancos: [{ forca: COSTURA.estoura, tipo: 'carro', lado: 1 }] }); assert.deepEqual(leve.nomes(), []);
});

test('cada ponto dado segura um pouco do sangue', () => {
  const sobe = n => { const m = mesa({ parte: 'costura' }); for (let i = 0; i < n; i++) { m.f.pontos[i].feito = 1; m.f.dados.push(i); } const s = m.f.sangue; m.vive(1, {}); return m.f.sangue - s; };
  assert.ok(sobe(4) < sobe(2) && sobe(2) < sobe(0)); assert.ok(sobe(4) > 0);
});

// ---------- a gaze ----------

test('o sangue cobre a ferida limpa em oito segundos, e a gaze limpa em pouco mais de meio', () => {
  const m = mesa({ sangue: SANGUE.minimo }); let t = 0; m.vive(20, {}, {}, () => { t += PASSO; return m.f.sangue <= SANGUE.cobre; }); assert.ok(t > 7 && t < 9, String(t));
  m.f.sangue = 1; t = 0; m.vive(5, { esq: true }, {}, () => { t += PASSO; return m.f.sangue > SANGUE.minimo; }); assert.ok(t < SANGUE.limpa && t > .4, String(t)); assert.equal(m.f.mao, 'aperta'); assert.ok(m.f.gaze > .3, 'e fica vermelha');
  m.vive(SANGUE.gazeNova + .1, {}); assert.equal(m.f.gaze, 0, 'fora dali, vira uma nova'); assert.equal(m.f.mao, 'longe');
});

test('enquanto aperta, tapa: não se pega, não se corta, e a bala presa não sobe', () => {
  const m = mesa({ bala: [0, .1] }).vive(.8, { mira: mira(0, .1), esq: true }); m.fecha(); assert.deepEqual(m.nomes(), ['vazio']);
  const presa = mesa({ bala: [0, .1] }).pega().vive(.5, meio), { sobe } = presa.f.bala; presa.vive(1, { ...meio, esq: true }); assert.equal(presa.f.bala.sobe, sobe); assert.ok(presa.f.bala.presa, 'mas não cai');
  const corta = mesa({ parte: 'corte' }); corta.vive(.8, () => corta.naMarca()).vive(1, () => corta.corta()); const { feito } = corta.f.corte; corta.vive(.5, () => ({ ...corta.corta(), esq: true })); assert.equal(corta.f.corte.cortando, false); assert.equal(corta.f.corte.feito, feito); assert.deepEqual(corta.nomes(), [], 'levantar a lâmina não fere');
});

test('com ajuda, a gaze é de quem ajuda: o botão esquerdo de quem opera não faz nada', () => {
  const m = mesa({ sangue: .6 }); m.vive(.3, { esq: true }, { ajuda: {} }); assert.equal(m.f.mao, 'longe'); assert.ok(m.f.sangue > .6); m.vive(.6, {}, { ajuda: { esq: true } }); assert.equal(m.f.mao, 'aperta'); perto(m.f.sangue, SANGUE.minimo, 1e-9);
  m.vive(.1, {}, { ajuda: { esq: true, segura: true } }); assert.equal(m.f.mao, 'longe', 'segurando na alça, ninguém aperta');
});

test('quem sai deixa o chumaço, que aguenta um tempo, o dobro com dois; depois o sangue sobe', () => {
  const m = mesa().vive(SANGUE.gaze - 1, null); assert.ok(m.f.gaze < 1); assert.equal(m.f.mao, 'gaze'); assert.ok(m.f.sangue < SANGUE.alto); m.vive(1.1, null); assert.equal(m.f.gaze, 1); const s = m.f.sangue; m.vive(3, null); assert.ok(m.f.sangue > s + .1);
  perto(mesa().vive(SANGUE.gaze, null, { M: 2 }).f.gaze, .5, .01); m.vive(.1, { esq: true }); assert.equal(m.f.mao, 'aperta');
});

test('com o manual aberto, qualquer botão aperta a gaze, e a pinça sai de cena', () => {
  const m = mesa({ bala: [0, .1] }).pega().limpa(); m.vive(.5, { dirMao: true, mira: mira(0, .1) }, { manual: true });
  assert.equal(m.f.bala.presa, false); assert.equal(m.f.mao, 'aperta'); assert.equal(m.f.pinca.dentro, false); m.vive(.5, {}, { manual: true }); assert.equal(m.f.mao, 'gaze', 'sem botão, fica a gaze');
});

test('largar a ferida do começo ao fim mata em pouco mais de dois minutos; com dois, demora mais', () => {
  const morre = (M, maos = null, ctx = {}) => { const m = mesa(); let t = 0; while (m.f.perdido < 1 && t < 900) { m.vive(1, maos, { M, ...ctx }); t++; } return t; };
  const um = morre(1), dois = morre(2); assert.ok(um > 100 && um < 170, String(um)); assert.ok(dois > um * 1.7, String(dois));
  const parado = morre(1, {}); assert.ok(parado < um, `parado na ferida, sem apertar: ${parado} s`);
});

test('no treino o amigo nunca morre', () => assert.ok(mesa().vive(400, null, { treino: true }).f.perdido <= SANGUE.perdeTreino));

// ---------- a segunda bala ----------

test('a massagem estoura os pontos e aparece outra bala, mais funda; tirar e costurar de novo', () => {
  const m = mesa({ parte: 'costura' }); [0, 1, 2, 3, 4].forEach(i => m.costura(i)); m.limpa(); reabre(m.f, e => m.eventos.push(e));
  assert.deepEqual(m.eventos, [{ e: 'estourou', n: 0 }]); assert.deepEqual([m.f.parte, m.f.qual, m.f.pontos, m.f.bala.fora, m.f.gaze], ['bala', 2, null, false, SANGUE.reabre]); assert.deepEqual(balas(m.f), [1, 2]);
  Object.assign(m.f.bala, { u: 0, w: .1 }); m.limpa().pega().vive(PINCA.sobe + .2, meio); assert.ok(!m.f.bala.fora, 'leva mais tempo'); m.vive(PINCA.sobe * (PINCA.funda - 1), meio); assert.deepEqual(m.eventos.at(-1), { e: 'tlim', qual: 2 }); assert.deepEqual(balas(m.f), [2, 2]);
  assert.equal(m.f.parte, 'costura'); m.vive(.2, {}); assert.equal(m.fecha(), false, 'a mão ainda leva a bala para a bandeja'); m.vive(PINCA.leva, {}); [0, 1, 2, 3, 4].forEach(i => m.costura(i)); assert.ok(fechou(m.f)); reabre(m.f, () => assert.fail('não há terceira')); assert.ok(fechou(m.f));
});

test('se a primeira ainda está lá, a segunda só aparece quando ela sair', () => {
  for (const parte of ['corte', 'bala']) {
    const m = mesa({ parte, bala: [0, .1] }), avisos = []; reabre(m.f, e => avisos.push(e)); assert.deepEqual([m.f.parte, m.f.qual, avisos.length], [parte, 1, 0]); assert.deepEqual(balas(m.f), [0, 2]);
    if (parte === 'corte') continue;
    m.pega().vive(PINCA.sobe + .1, meio); assert.deepEqual([m.f.parte, m.f.qual, m.f.bala.fora, m.f.tiradas], ['bala', 2, false, 1]); assert.equal(Math.sign(m.f.bala.u), -1, 'do outro lado');
  }
});

// ---------- pela rede ----------

test('a compensação da rede: vale a ponta e a bala do instante que a pessoa via', () => {
  const m = mesa({ bala: [0, .1] }); m.vive(.8, { mira: mira(0, .1) }); const viu = m.tique; Object.assign(m.f.bala, { u: 0, vu: 0 }); m.vive(.15, { mira: mira(0, .1) }, { F: [1.2, 0] }); m.f.bala.u = .5; // a bala andou depois do que ela viu
  assert.equal(m.fecha({ p: [0, .1], k: viu }), true); assert.ok(m.f.bala.presa);
});

test('ponta inventada pelo navegador é recusada: vale a do servidor', () => {
  const m = mesa({ bala: [-.4, .1] }); m.vive(.8, { mira: mira(.5, .1) }); m.fecha({ p: [-.4, .1], k: m.tique }); assert.equal(m.f.bala.presa, false); assert.deepEqual(m.nomes(), ['vazio']);
  for (const p of [[NaN, 0], ['a', 1], null, [1]]) { m.vive(.5, { mira: mira(.5, .1) }); assert.doesNotThrow(() => m.fecha({ p, k: 'x' })); assert.equal(m.f.bala.presa, false); }
});

test('a velocidade da ponta também vale como a pessoa via, até certo ponto', () => { // no servidor ela ainda corre, porque o mouse chega em pedaços; na tela dela já parou
  const correndo = vu => { const m = mesa({ bala: [0, .1] }); m.vive(1, { mira: mira(0, .1) }); Object.assign(m.f.pinca, { vu, vw: 0 }); return m; }, rapida = PINCA.velPega + .2;
  assert.equal(correndo(rapida).fecha({}), false); assert.equal(correndo(rapida).fecha({ v: [0, 0] }), true); assert.equal(correndo(3).fecha({ v: [0, 0] }), false, 'longe do que o servidor sabe'); assert.equal(correndo(rapida).fecha({ v: ['a', 0] }), false);
});

test('pela rede, a van puxa a mão quando aparece na tela de quem opera, e não antes', () => {
  const F = [1, 0], atraso = 24, m = mesa({ bala: [0, .1] }).pega().vive(.5, meio).limpa(), antes = m.f.pinca.u; // 0,4 s
  for (let i = 0; i < atraso; i++) m.vive(PASSO, { ...meio, visto: m.tique + 1 - atraso, doi: false }, { F }); assert.ok(Math.abs(m.f.pinca.u - antes) < .01, 'a curva ainda não chegou na tela');
  for (let i = 0; i < 12; i++) m.vive(PASSO, { ...meio, visto: m.tique + 1 - atraso, doi: false }, { F }); assert.ok(m.f.pinca.u - antes > .08, String(m.f.pinca.u));
});

test('pela rede, o tranco só espeta quando aparece na tela, e quem já se segurou ali não leva', () => {
  const vive = segura => {
    const m = mesa({ bala: [0, .1] }).pega().vive(.5, meio).limpa(), foi = m.tique + 1; m.vive(PASSO, { ...meio, visto: foi - 20, doi: false }, { trancos: [{ forca: .85, tipo: 'batida', lado: 1 }] });
    for (let i = 0; i < 15; i++) m.vive(PASSO, { ...meio, visto: foi - 19 + i, doi: false }); assert.deepEqual(m.nomes(), [], 'na tela dele, ainda não bateu');
    for (let i = 0; i < 10; i++) m.vive(PASSO, { ...meio, segura, visto: foi - 4 + i, doi: false }); return m.eventos;
  };
  assert.deepEqual(vive(false), [{ e: 'espetada', por: 'tranco' }]); assert.deepEqual(vive(true), [{ e: 'escapou', por: 'segurou' }]);
});

test('pela rede, quem diz se machucou e se está no círculo é a tela dele, até onde dá para acreditar', () => {
  const na = (u, mais, seg = .3) => mesa({ bala: [0, .1] }).pega().vive(.6, meio).limpa().vive(seg, { ...meio, mira: mira(u, .1), visto: 1e9, ...mais });
  assert.deepEqual(na(0, { doi: true }, PASSO).nomes(), ['espetada'], 'encostou lá'); assert.deepEqual(na(1, { doi: false }).nomes(), [], 'aqui passou um pouco, lá não: vale lá'); assert.deepEqual(na(1.5, { doi: false }).nomes(), ['espetada'], 'longe demais para ser verdade');
  const sobe = m => m.f.bala.sobe, beira = ANEL.r + .05; assert.ok(sobe(na(beira, { doi: false, faz: true }, 1)) > sobe(na(beira, { doi: false, faz: false }, 1)) + .15, 'na beira do círculo, vale a tela dela'); assert.ok(sobe(na(.9, { doi: false, faz: true }, 1)) < .3, 'longe dele, não');
});

test('pela rede, a lâmina corta e risca quando corta e risca na tela dele, e quem termina a linha lá termina aqui', () => {
  const corta = (mais, seg = 1) => { const m = mesa({ parte: 'corte' }); m.vive(.8, () => m.naMarca()).vive(1, () => ({ ...m.corta(), visto: 1e9, doi: false, faz: true })); return m.vive(seg, () => ({ ...m.corta(), visto: 1e9, doi: false, faz: true, ...mais })); };
  assert.deepEqual(corta({ doi: true }, PASSO).eventos, [{ e: 'espetada', por: 'riscou' }]); assert.equal(corta({ faz: false }).f.corte.cortando, false); assert.deepEqual(corta({}).nomes(), []);
  const passou = mesa({ parte: 'corte' }); passou.vive(.8, () => passou.naMarca()).vive(1, () => ({ ...passou.corta(), doi: false, faz: true })); const { mira: la } = passou.corta(0), [x, y] = la;
  passou.vive(.4, { dirMao: true, mira: [x, y + 72 * LAMINA.risca[1] * 1.3], doi: false, faz: true, visto: 1e9 }); assert.deepEqual(passou.nomes(), [], 'passou um pouco da linha só aqui');
  const fim = mesa({ parte: 'corte' }); fim.vive(.8, () => fim.naMarca()); fim.f.corte.feito = .95; fim.vive(.8, () => fim.naMarca()).vive(PASSO, () => ({ ...fim.corta(0), doi: false, faz: true })); fim.vive(PASSO, () => ({ ...fim.corta(0), doi: false, faz: true, feito: 1 })); assert.deepEqual(fim.nomes(), ['abriu']);
  const mente = mesa({ parte: 'corte' }); mente.vive(.8, () => mente.naMarca()).vive(.2, () => ({ ...mente.corta(), doi: false, faz: true, feito: 1 })); assert.ok(mente.f.corte.feito < .3, 'não dá para dizer que já cortou tudo');
});

test('tela atrasada demais: vale o mais antigo que o servidor guarda', () => {
  const m = mesa({ bala: [0, .1] }).pega().vive(1, meio).limpa(); m.vive(REDE.historico + .3, { ...meio, visto: 0, doi: false }, { F: [1, 0] }); assert.ok(m.f.pinca.u > .3, 'não fica livre da van para sempre');
});

test('mão tremendo faz a ponta vibrar', () => {
  const m = mesa({ bala: [0, .1] }); let max = 0; m.vive(1, { mira: mira(.2, .2) });
  for (let i = 0; i < 60; i++) { m.vive(1 / 60, { mira: mira(.2, .2) }, { treme: 1 }); max = Math.max(max, Math.hypot(m.f.pinca.u + m.f.pinca.tu - .2, m.f.pinca.w + m.f.pinca.tw - .2)); }
  assert.ok(max > .04, String(max));
});
