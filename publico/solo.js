// Uma pessoa só na van, com dois companheiros do computador. As mesmas regras de sempre, rodando aqui mesmo.
/*
O QUE AS CENAS CHAMAM. Tem a mesma cara de criaRede, para a tela da partida não saber a diferença

  import { criaSolo } from './solo.js';

  const solo = criaSolo({ missao: 'fuga', lugar: 1, dificil: false })     missao: uma de regras/missoes.js. lugar: 0 Motorista, 1 Cirurgião,
                                 2 Atiradora. Sem `lugar`, quem a missão pede. semente: para repetir a mesma rua
  solo.estado                    'partida' | 'fim'
  solo.lugar                     quem a pessoa é agora
  solo.sala                      { gente: [{ lugar, prof, ligado: true, companheiro }], pausa: null | true, fim: null | o resumo (FINS.missao nos exemplos) }
  solo.quadro(agora, teclas)     { v, ev }, uma vez por quadro. Os companheiros falam por eventos `fala`
  solo.acao(a)                   as mesmas de rede.acao, e mais: 'pergunta' { p }, na caixinha: que número é este?   'responde' { p }, com o tablet:
                                 é este desenho que você tem
  solo.troca(lugar)              vira outra pessoa, na hora. Quem fica para trás segue com o computador. Se ela estava com a mão ocupada, o
                                 companheiro termina o gesto até a primeira tecla
  solo.pausa(sim)                para o tempo, com o menu aberto
  solo.denovo()                  a mesma missão outra vez, noutra rua
  solo.aoMudar(fn)               fn() quando muda estado, lugar ou sala
  solo.sai()                     acabou: não chama mais ninguém
  solo.solo                      true
*/
import { PASSO, SOLO, TELA_CAIXA, TELA_TABLET, TABLET } from '../regras/numeros.js';
import { limita, quem, ajuda } from '../regras/comum.js';
import { criaPartida, passo, acao, resumo } from '../regras/partida.js';
import { MISSOES } from '../regras/missoes.js';
import { visao, eventosDe } from '../regras/visao.js';
import { frente, donoDo } from '../regras/gente.js';
import { balanco } from '../regras/rastreador.js';
import { sorteio } from '../regras/sorteio.js';
import { lembraAcaso } from '../regras/eventos.js';
import { mistura } from './rede.js';
import { criaCompanheiro } from './companheiro/companheiro.js';
import { PASSOS } from './companheiro/mente.js';

const PROFS = ['moto', 'cir', 'ati'], NO_BALAO = ['lado', 'des', 'n', 'onde'], GRITA = new Set(['tranco', 'freia', 'fogo', 'viatura', 'naoDa']);
// com a mão ocupada, quem chega só assume quando mexe em alguma coisa
const OCUPADO = {
  volante: () => true, massagem: () => true,
  cirurgia: v => !!v.ferida.bala?.presa || v.ferida.corte.cortando,
};
// o que passa na rua, a abelha e o rádio seguem de uma missão para a outra, e quando a pessoa volta outro dia
const GUARDA = 'uc-acaso', GUARDA_A_CADA = 5 / PASSO; let memoria;
const lembra = () => { try { memoria ??= JSON.parse(localStorage.getItem(GUARDA)); } catch { /* sem guarda, começa do zero */ } return memoria ?? null; };
const guarda = p => { memoria = lembraAcaso(p); try { localStorage.setItem(GUARDA, JSON.stringify(memoria)); } catch { /* vale até recarregar */ } };
const mexeu = q => !!(q.dir || q.acel || q.segura || q.esq || q.dirMao);

/** Que desenho do tablet está neste ponto da tela, ou −1. onde: a cena de baixo, 'van', 'cirurgia' ou 'volante'. */
export function desenhoEm([x, y], onde) {
  const { em, cada, meia } = TELA_TABLET[onde] ?? TELA_TABLET.van;
  return TABLET.findIndex((_, i) => Math.abs(x - em[0] - i % 4 * cada[0]) <= meia[0] && Math.abs(y - em[1] - Math.floor(i / 4) * cada[1]) <= meia[1]);
}

export function criaSolo({ missao = 'fuga', lugar = PROFS.indexOf(MISSOES[missao].quem ?? 'moto'), dificil = false, semente = Math.floor(Math.random() * 2 ** 31) } = {}) {
  const ouve = []; let p, eles, maos, evs, fotos, ar, agenda, bocas, daqui, rnd, partidas = 0;
  let sobra = 0, antes = null, acabou = 0, passagem = null, pulo = [0, 0], ultima = [640, 360], perguntado = null, vivo = true; // ultima: onde está o mouse dela
  const muda = () => { if (vivo) for (const f of ouve) f(); };
  const continua = arguments[0]?.semente === undefined; // com semente, tudo se repete: não lembra nem guarda

  function comeca() {
    const s = semente + 7919 * partidas++;
    p = criaPartida({ semente: s, gente: PROFS.map((prof, l) => ({ lugar: l, prof })), missao, dificil, solo: true, pessoa: solo.lugar, acaso: continua ? lembra() : null }); rnd = sorteio(s + 1);
    eles = PROFS.map((_, l) => criaCompanheiro({ lugar: l, habilidade: SOLO.habilidade, semente: s * 31 + l + 1, chefe: () => solo.lugar }));
    maos = PROFS.map(() => ({})); evs = PROFS.map(() => []); bocas = PROFS.map(() => ({ ate: 0, nivel: 0 })); ar = []; agenda = []; daqui = [];
    sobra = 0; antes = null; acabou = 0; passagem = null; pulo = [0, 0]; perguntado = null;
    const v = visao(p, solo.lugar); fotos = [v, v];
    solo.estado = 'partida'; solo.sala = { gente: gente(), pausa: null, fim: null };
  }
  const gente = () => PROFS.map((prof, l) => ({ lugar: l, prof, ligado: true, companheiro: l !== solo.lugar }));
  const agora = () => p.tique * PASSO;

  // ---------- o que se diz na van ----------

  /** Uma fala: vira balão na hora, e chega ao ouvido dos companheiros um pouco depois. */
  function diz(de, f, demora) {
    if (f.o === 'desenho' && de !== solo.lugar) perguntado = f.des;
    daqui.push({ e: 'fala', de, o: f.o, ...Object.fromEntries(NO_BALAO.filter(c => f[c] !== undefined).map(c => [c, f[c]])) });
    if (de !== solo.lugar) bocas[de] = { ate: agora() + SOLO.boca, nivel: GRITA.has(f.o) ? 3 : 2 };
    ar.push({ de, f, disse: agora(), em: agora() + demora });
  }
  function chegam() {
    const t = agora();
    for (const x of ar.filter(x => x.em <= t)) eles.forEach((c, l) => { if (l !== x.de && l !== solo.lugar) c.ouve({ ...x.f, demorou: t - x.disse }); });
    ar = ar.filter(x => x.em > t);
  }

  // ---------- quem está com as mãos em quê ----------

  /** A mão passa a ser dela. O mouse sai de onde o companheiro estava e chega aos poucos no dela: nada salta na tela. */
  function pegaNaMao() { if (passagem) { passagem = null; pulo = (maos[solo.lugar].mira ?? ultima).map((x, i) => x - ultima[i]); } }
  /** As mãos da pessoa, ou null enquanto o companheiro ainda termina o gesto. */
  function minhas(teclas) {
    ultima = teclas.mira;
    if (passagem && (mexeu(teclas) || agora() > passagem.ate || !OCUPADO[fotos[1].eu.func]?.(fotos[1]))) pegaNaMao();
    return passagem ? null : { ...teclas, mira: teclas.mira.map((x, i) => x + pulo[i]) };
  }

  function olham(teclas) {
    chegam();
    const dela = minhas(teclas);
    eles.forEach((c, l) => {
      const q = c.ve(l === solo.lugar ? fotos[1] : visao(p, l), evs[l], l === solo.lugar ? dela : null); evs[l] = [];
      if (l === solo.lugar && dela) return;
      const { ate, nivel } = bocas[l];
      maos[l] = { ...q.teclas, nivel: agora() < ate ? nivel : 0 };
      for (const { em = 0, ...a } of q.acoes) agenda.push({ lugar: l, em, a });
      for (const f of q.falas) diz(l, f, SOLO.ouve[0] + SOLO.ouve[1] * (2 * rnd() - 1));
    });
  }

  function umPasso(teclas, ev) {
    if (p.tique % PASSOS === 0) olham(teclas);
    if (!passagem) maos[solo.lugar] = minhas(teclas) ?? maos[solo.lugar];
    pulo = pulo.map(x => x * (1 - SOLO.puloDoMouse));
    agenda = agenda.filter(x => { if (x.em > p.tique) return true; if (x.lugar !== solo.lugar || passagem) acao(p, x.lugar, x.a); return false; });
    passo(p, maos);
    if (continua && p.tique % GUARDA_A_CADA === 0) guarda(p);
    evs.forEach((e, l) => e.push(...eventosDe(p, l)));
    ev.push(...eventosDe(p, solo.lugar), ...daqui.splice(0));
    fotos = [fotos[1], visao(p, solo.lugar)];
  }

  // ---------- o que a pessoa faz ----------

  /** Onde há um companheiro, ele sai e ela fica com o lugar. */
  function assume(g) {
    const f = frente(p, g), dele = f && donoDo(p, f.nome);
    if (!dele || dele === g) return acao(p, g.lugar, { a: 'usa' });
    const junto = ajuda(p, dele.func);
    if (junto) acao(p, junto.lugar, { a: 'sai' });
    acao(p, g.lugar, { a: 'usa' }); acao(p, dele.lugar, { a: 'sai' }); // ela entra ao lado, e quem estava sai: nada cai no chão nem embaralha
    if (!g.func) acao(p, g.lugar, { a: 'usa' });                        // onde só cabe um, ela entra quando ele sai
  }

  const FAZ = {
    usa: g => assume(g),
    pede(g, a) {
      acao(p, g.lugar, a);
      ar.push({ de: g.lugar, f: { o: 'pede', que: a.o, liga: a.liga }, disse: agora(), em: agora() + SOLO.obedece });
    },
    pergunta(g, { p: ponto }) {
      if (g.func !== 'caixinha' || !ponto) return;
      const b = balanco(p), i = TELA_CAIXA.botoes.findIndex(([x, y]) => Math.abs(ponto[0] - b[0] - x) <= TELA_CAIXA.meio && Math.abs(ponto[1] - b[1] - y) <= TELA_CAIXA.meio);
      if (i >= 0 && !p.rastreador.botoes[i].certo) diz(g.lugar, { o: 'desenho', des: p.rastreador.botoes[i].des }, SOLO.obedece);
    },
    responde(g, { p: ponto }) {
      const i = g.manual && ponto ? desenhoEm(ponto, g.func ?? 'van') : -1;
      if (i < 0) return;
      const { des, n } = p.rastreador.manual[i];
      diz(g.lugar, { o: 'numero', des, n }, SOLO.obedece);
      if (perguntado && perguntado !== des) ar.push({ de: g.lugar, f: { o: 'numero', des: perguntado, n }, disse: agora(), em: agora() + SOLO.obedece }); // clicou num parente: ele acredita
    },
  };

  const solo = {
    solo: true, estado: 'partida', lugar, sala: null, nivel: 0, missao, dificil,
    aoMudar(f) { ouve.push(f); }, sai() { vivo = false; ouve.length = 0; if (continua) guarda(p); },
    acao(a) {
      const g = quem(p, solo.lugar);
      if (solo.estado !== 'partida' || solo.sala.pausa || p.fim) return;
      pegaNaMao();
      if (FAZ[a.a]) FAZ[a.a](g, a); else acao(p, solo.lugar, a);
    },
    troca(l) {
      if (l === solo.lugar || !PROFS[l] || solo.estado !== 'partida' || p.fim) return;
      for (const que of ['freia', 'acelera', 'esquerda', 'direita', 'luz']) for (const c of eles) c.ouve({ o: 'pede', que, liga: false });
      solo.lugar = p.pessoa = l; passagem = { ate: agora() + SOLO.segue };
      const v = visao(p, l); fotos = [v, v];
      solo.sala = { ...solo.sala, gente: gente() }; muda();
    },
    pausa(sim) { if (!solo.sala.fim && !!solo.sala.pausa !== !!sim) { solo.sala = { ...solo.sala, pausa: sim ? true : null }; muda(); } },
    denovo() { if (continua) guarda(p); comeca(); muda(); },
    quadro(em, teclas) {
      const dt = limita((em - (antes ?? em)) / 1000, 0, 0.1), ev = []; antes = em; // aba escondida: não corre atrás do tempo perdido
      if (solo.estado === 'partida' && !solo.sala.pausa) for (sobra += dt; sobra >= PASSO; sobra -= PASSO) {
        umPasso(teclas, ev);
        if (p.fim && (acabou += PASSO) >= SOLO.fim && !(p.rastreador.olha > 0)) { // grudou agora: dá tempo de ver as viaturas irem
          solo.estado = 'fim'; solo.sala = { ...solo.sala, fim: resumo(p) }; muda(); break; }
      }
      return { v: mistura(fotos[0], fotos[1], limita(sobra / PASSO, 0, 1)), ev };
    },
    /** Só para os testes: a partida por dentro. */
    get partida() { return p; }, companheiros: () => eles,
  };
  comeca();
  return solo;
}
