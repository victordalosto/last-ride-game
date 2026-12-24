// O coracao parou: as duas maos no peito, um aro que fecha no compasso, e as pas quando o fluxo enche.
import { CORACAO, COSTURA } from '../../regras/numeros.js';
import { mola } from '../palco/palco.js';
import { criaPele, entrePontos, IMAGENS_DA_PELE } from '../palco/pele.js';
import { criaMesa, IMAGENS_DA_MESA } from './mesa.js';
import { criaAbelha } from './abelha.js';

const PEITO = [630, 262], VERDE = [.35, 1.5, .70], CREME = [1.25, 1.12, .95], VERMELHO = [1.8, .16, .10], AMARELO = [1.6, 1.0, .22];

// como a barriga esta enquanto se bate no peito: em que parte da cirurgia ele parou
const DADOS = COSTURA.marcas.map(u => ({ u, w: COSTURA.w, feito: 1 })), LINHA = [[-.92, COSTURA.w], [.92, COSTURA.w]];
const VAO = { corte: () => 0, bala: () => 1, costura: () => .2, pronta: u => Math.max(.012, .03 * entrePontos(DADOS, u)) };
export const IMAGENS = () => [...IMAGENS_DA_MESA, ...IMAGENS_DA_PELE, 'cirurgia/gaze', 'massagem/maos', 'massagem/pas'];

export async function criaMassagem(palco) {
  const abelha = criaAbelha(palco.comp);
  const { comp } = palco;
  await comp.carrega(IMAGENS());
  const mesa = criaMesa(palco), pele = criaPele(palco), E = { baixo: 0, pas: 0, perto: 0, choque: 0, boa: 0, ruim: 0, visto: -1 };
  return {
    desenha(v, ev, vista, dt) {
      const M = v.massagem, u = M.ultima, s = v.tique / 60;
      for (const e of ev) if (e.e === 'choque') E.choque = e.ok ? 1 : .5;
      if (u && u.tique !== E.visto) { E.visto = u.tique; u.boa ? E.boa = 1 : E.ruim = 1; }
      for (const k of ['choque', 'boa', 'ruim']) E[k] = Math.max(0, E[k] - dt * (k === 'choque' ? 2.4 : 3.2));
      const { p, mundo, escuro } = mesa.comeca(v, ev, vista, dt);
      const parte = v.amigo.parte ?? 'pronta';
      pele.desenha({ pesos: p, s, linha: LINHA, vao: VAO[parte], tiro: parte === 'corte' ? 1 : 0, nivel: parte === 'bala' ? .06 : 0 });
      if (parte === 'pronta') pele.costura(DADOS, p); else if (parte !== 'corte') comp.camada('cirurgia/gaze', { pesos: p, mancha: [.45, .13], guarda: 6 });
      // a batida empurra na hora e volta devagar
      const passou = u ? (v.tique - u.tique) / 60 : 9;
      E.baixo = passou < CORACAO.empurra ? mola(E.baixo, 1, 60, dt) : mola(E.baixo, 0, 13, dt);
      E.pas = mola(E.pas, M.pas ? 1 : 0, 9, dt);
      E.perto = mola(E.perto, M.carga > 0 || E.choque > .2 ? 1 : 0, 10, dt);
      const cansa = M.cansada ? 2.2 * Math.sin(s * 43) + 1.4 * Math.sin(s * 57) : 0;
      if (E.pas < .98)
        comp.camada('massagem/maos', {
          pesos: p, pivo: PEITO,
          anda: [cansa, 13 * E.baixo - 260 * E.pas + 2 * Math.sin(s * 2)],
          escala: 1 - .018 * E.baixo + .10 * E.pas, opaco: 1 - E.pas,
          sombra: (.72 + .28 * E.baixo) * (1 - E.pas)
        });
      abelha.desenha(v, 'massagem', { pivo: PEITO, anda: [cansa, 13 * E.baixo - 34 * E.pas + 2 * Math.sin(s * 2)], escala: 1 - .018 * E.baixo }, p, mundo);
      if (E.pas > .02) {
        const alto = 1 - E.perto;
        comp.camada('massagem/pas', {
          pesos: p, pivo: PEITO,
          anda: [cansa + (M.carga > 0 ? Math.sin(s * 90) * 2.4 * M.carga : 0), -34 * alto + 300 * (1 - E.pas)],
          escala: 1 + .045 * alto, opaco: E.pas, sombra: .35 + .65 * E.perto
        });
      }

      // o aro grande fecha sobre as maos no instante de bater. O de dentro mostra quanto sangue ja corre
      const fase = ((v.tique - M.inicio) / M.periodo % 1 + 1) % 1, falta = 1 - fase,
        janela = M.janela * 60 / M.periodo, agora = Math.min(fase, falta) < janela;
      if (!M.pas) {
        comp.aro(...PEITO, 74, 62, { cor: agora ? VERDE : CREME, opaco: agora ? .95 : .40, grosso: agora ? 9 : 5 });
        const r = 74 + 118 * falta;
        comp.aro(...PEITO, r, r * .84, { cor: agora ? VERDE : CREME, opaco: .30 + .65 * fase, grosso: 6 });
        if (E.boa > 0) comp.aro(...PEITO, 74 + 46 * (1 - E.boa), (74 + 46 * (1 - E.boa)) * .84, { cor: VERDE, opaco: E.boa, grosso: 10 });
        if (E.ruim > 0) comp.aro(...PEITO, 74, 62, { cor: VERMELHO, opaco: E.ruim, grosso: 9 });
      }
      comp.aro(...PEITO, 218, 176, { cor: [.10, .08, .13], opaco: .5, grosso: 12 });
      comp.aro(...PEITO, 218, 176, M.carga > 0 ? { cor: [1.5, 1.7, 2.3], ate: M.carga, grosso: 13 } : {
        cor: M.pas ? AMARELO : VERDE, ate: M.fluxo, grosso: 10, opaco: M.pas ? .75 + .25 * Math.sin(s * 9) : .95
      });
      mesa.termina(v, dt, mundo);
      const fim = Math.max(0, 1 - M.falta / CORACAO.ultimos), c = E.choque ** 1.5;
      return { mundo, flash: c > .01 ? [c, c, c * 1.1] : [.7 * E.ruim * fim, .04 * fim, .05 * fim], escuro: Math.max(escuro, .85 * fim) };
    },
  };
}
