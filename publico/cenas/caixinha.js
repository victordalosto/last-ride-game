// Quem achou o rastreador: a caixinha presa no esconderijo, quatro botoes com desenho e o dedo que treme.
import { texturaDe } from '../palco/gl.js';
import { criaSacudida, criaTelinha, mola, pisca } from '../palco/palco.js';
import { criaAr } from '../palco/ar.js';
import { folhaDeDesenhos, ondeNaFolha } from '../desenhos.js';
import { RASTREADOR, TELA_CAIXA } from '../../regras/numeros.js';
import { criaAbelha } from './abelha.js';

const DEDO = { [-1]: [474, 398], 1: [791, 543] };                          // a ponta de cada dedo, nas imagens calculadas
const FORA = { [-1]: [-190, 130], 1: [230, 150] }, NOME = { [-1]: 'caixinha/mao-e-', 1: 'caixinha/mao-d-' };
const OUTROS = new Set(['armario', 'porta', 'banco', 'mapa']);
const ERROS = Array.from({ length: RASTREADOR.erros }, (_, i) => [734 - 54 * (RASTREADOR.erros - 1 - i), 239]), TROCA = .42;   // as marcas de erro, na frente da caixa, e quanto um desenho leva para virar
export const IMAGENS = prof => [
  'fundo', 'caixa', 'trava', 'botao0', 'botao1', 'botao2', 'botao3', 'mao-e-' + prof, 'mao-d-' + prof
].map(n => 'caixinha/' + n);

export async function criaCaixinha(palco, prof) {
  const { comp, gl } = palco,
    [folha] = await Promise.all([folhaDeDesenhos(), comp.carrega(IMAGENS(prof))]),
    tinta = texturaDe(gl, folha), ar = criaAr(gl), sacudida = criaSacudida(), xis = criaTelinha(gl, 96, 96);
  { const { x } = xis; x.strokeStyle = '#fff'; x.lineWidth = 17; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, 20); x.lineTo(76, 76); x.moveTo(76, 20); x.lineTo(20, 76); x.stroke(); xis.sobe(); }
  const abelha = criaAbelha(comp);
  const E = {
    fora: { [-1]: 1, 1: 1 }, onde: { [-1]: [...DEDO[-1]], 1: [...DEDO[1]] }, fundo: [0, 0, 0, 0], toque: null,
    bip: 0, erro: 0, clac: 0, cam: [0, 0], des: null, vira: [], dentes: 0, acesas: 0, apaga: 0
  };
  // dois erros: cada desenho vira de lado e volta outro, um depois do outro. Devolve o que se ve agora: [desenho, certo, largura]
  function comoEsta(botoes, i, dt) {
    const b = botoes[i], q = E.vira[i];
    if (!q || (q.t += dt / TROCA) >= 1) { E.vira[i] = null; return [b.des, b.certo, 1]; }
    const t = Math.max(0, q.t); return t < .5 ? [q.des, q.certo, Math.cos(Math.PI * t)] : [b.des, b.certo, -Math.cos(Math.PI * t)];
  }
  function trocou(botoes) {
    const agora = botoes.map(b => b.des).join();
    if (E.des && agora !== E.des.chave) E.des.botoes.forEach((b, i) => { E.vira[i] = { ...b, t: -.5 - i * .20 }; });
    E.des = { chave: agora, botoes: botoes.map(({ des, certo }) => ({ des, certo })) };
  }
  // na primeira fuga ele esta sempre embaixo da maca. Os outros lugares so sao baixados quando alguem acha
  function esconderijo(onde) {
    const nome = 'caixinha/fundo-' + onde;
    if (comp.tem(nome)) return nome;
    if (OUTROS.has(onde)) comp.carrega(nome).catch(e => console.error(e));
    return 'caixinha/fundo';
  }
  return {
    desenha(v, ev, vista, dt) {
      sacudida.leva(ev);
      const C = v.caixa, pis = pisca(v.tique), pol = v.policia.brilho, s = v.tique / 60, maca = v.luz.maca,
        mundo = sacudida.janela(vista.mundo, dt);
      if (v.bipe && v.bipe.toque !== E.toque) { E.toque = v.bipe.toque; E.bip = 1; }
      E.bip = Math.max(0, E.bip - dt * 4.5);
      for (const e of ev) { if (e.e === 'erro') { E.erro = 1; E.acesas = e.n ?? 1; E.apaga = E.acesas >= RASTREADOR.erros ? 1.5 : 0; } if (e.e === 'clac') E.clac = 1; }
      if ((E.apaga -= dt) <= 0) { E.apaga = 0; E.acesas = C.erros ?? 0; }
      trocou(C.botoes); E.dentes = C.dentes < E.dentes ? Math.max(C.dentes, E.dentes - dt * 9) : C.dentes;
      E.erro = Math.max(0, E.erro - dt * 1.8, C.erro * .9); E.clac = Math.max(0, E.clac - dt * 5);
      const [Fu, Fw] = v.van.forca; E.cam[0] = mola(E.cam[0], -Fw * 7, 6, dt); E.cam[1] = mola(E.cam[1], Math.abs(Fu) * 3, 6, dt);
      const p = [
        maca * 1.15 + ar.clarao(v), .42 + 1.05 * pol * pis, .42 + 1.05 * pol * (1 - pis), 1.42 - .22 * v.ceu + .15 * (1 - maca),
        .10 + 1.7 * E.bip + 2.6 * E.erro
      ];
      comp.comeca(palco.hdr, { ...vista, mundo }, E.cam); comp.fundo(esconderijo(C.onde), p);
      // a caixinha inteira balanca com a van, e estremece quando um dente abre
      const [bx, by] = C.balanco, treme = E.erro > 0 ? Math.sin(s * 70) * 3 * E.erro : 0, x = bx + treme,
        y = by + E.clac * 4, a = bx * .0016, m = [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)],
        o = { pesos: p, pivo: [640, 100], anda: [x, y], m },
        gira = ([px, py]) => [640 + x + m[0] * (px - 640) + m[2] * (py - 100), 100 + y + m[1] * (px - 640) + m[3] * (py - 100)];
      comp.camada('caixinha/caixa', { ...o, sombra: .9 });
      comp.camada('caixinha/trava', { ...o, quadro: Math.max(0, Math.min(4, Math.ceil(E.dentes))) });
      C.botoes.forEach((b, i) => {
        E.fundo[i] = mola(E.fundo[i], b.fundo, 30, dt);
        const f = E.fundo[i], [cx, cy] = TELA_CAIXA.botoes[i], [des, certo, largo] = comoEsta(C.botoes, i, dt);
        comp.camada('caixinha/botao' + i, { ...o, quadro: certo ? 2 : f > .5 ? 1 : 0 });
        const k = 74 - 3 * f, canto = (dx, dy) => [...gira([cx + dx * k * largo, cy - 2 + 3 * f + dy * k]), 1];
        comp.decalque(tinta, [canto(-1, -1), canto(1, -1), canto(-1, 1), canto(1, 1)], {
          uv: ondeNaFolha(des), cor: certo ? [.012, .035, .016] : [.016, .010, .024]
        });
      });
      // quantos erros ja foram: no ultimo, tudo troca. Apagadas, as marcas estao la desde o comeco, para se saber que ha um limite
      ERROS.forEach(([cx, cy], i) => {
        const acesa = i < E.acesas, [px, py] = gira([cx, cy]), k = 15, brilho = acesa ? .8 + .35 * Math.sin(s * (E.apaga > 0 ? 26 : 7)) : 0;
        comp.aro(px, py, 20, 20, { cor: acesa ? [1.5 * brilho, .16, .10] : [.028, .022, .042], opaco: .95, grosso: 6 });
        comp.decalque(xis.tex, [[-k, -k], [k, -k], [-k, k], [k, k]].map(([dx, dy]) => [...gira([cx + dx, cy + dy]), 1]), { cor: acesa ? [3.2 * brilho, .34 * brilho, .18 * brilho] : [.030, .024, .046] });
      });
      if (E.erro > .02)
        comp.aro(...gira([487, 239]), 30 + 50 * (1 - E.erro), 30 + 50 * (1 - E.erro), { cor: [2.2, .18, .10], opaco: E.erro, grosso: 7 });
      // a mao do lado do botao aponta; a outra espera na beira
      for (const e of [-1, 1]) {
        const ativa = C.mao === e;
        E.fora[e] = mola(E.fora[e], ativa ? 0 : 1, 12, dt);
        if (ativa) {
          E.onde[e][0] = C.dedo[0]; E.onde[e][1] = C.dedo[1];
        } else { E.onde[e][0] = mola(E.onde[e][0], DEDO[e][0], 6, dt); E.onde[e][1] = mola(E.onde[e][1], DEDO[e][1], 6, dt); }
        const f = E.fora[e], [dx, dy] = E.onde[e];
        comp.camada(NOME[e] + prof, {
          pesos: p, pivo: DEDO[e],
          anda: [dx - DEDO[e][0] + FORA[e][0] * f, dy - DEDO[e][1] + FORA[e][1] * f + 2 * Math.sin(s * 1.7 + e)],
          sombra: .8 * (1 - .6 * f)
        });
        if (ativa) abelha.desenha(v, e < 0 ? 'caixinhaE' : 'caixinhaD', { anda: [dx - DEDO[e][0] + FORA[e][0] * f, dy - DEDO[e][1] + FORA[e][1] * f] }, p, mundo);
      }
      ar.fumaca(v, mundo);
      return { mundo, flash: [.45 * E.erro, .035 * E.erro, .03 * E.erro], escuro: .2 + .4 * (1 - maca) };
    },
  };
}
