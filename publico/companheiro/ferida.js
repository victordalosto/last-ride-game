// Operar: cortar pela linha quando a van vai reta, pedir a manobra que traz a bala para o círculo, segurar contra o puxão, costurar.
// E a gaze: limpar quando o sangue cobre, na hora em que a outra mão não está ocupada.
import { ANEL, COSTURA, PINCA } from '../../regras/numeros.js';
import { feridaParaTela, naVista, noAnel } from '../../regras/bala.js';
import { pontoEm } from '../../regras/corte.js';
import { POR_SEGUNDO, limita } from './mente.js';

const naTela = (u, w) => feridaParaTela([u, w]).slice(0, 2);
// como cada manobra avisada empurra a ponta: quem ouviu já espera do outro lado
const EMPURRA = { vouFrear: [0, 0.15], vouAcelerar: [0, -0.15] };
const MEIO = [ANEL.u, ANEL.w];

export function criaFerida(m) {
  const { habilidade, erra, rnd, normal, nao, diz, deVez, levaMira, cabeca } = m, atraso = cabeca / POR_SEGUNDO;
  let previsto = null, pegueiEm = null, contra = [0, 0], desvio = [0, 0], erroMao = [0, 0], antes = null, calmaDesde = null, mexeAte = 0, suja = 0.34, limpando = false, clicou = null, desiste = 0.6;

  /** "Sumiu na esquerda! Vira pra direita!" Gente diz o lado e, no máximo, "um pouco" ou "bastante". E às vezes troca o lado. */
  function pede({ u, w }) {
    const du = MEIO[0] - u, dw = MEIO[1] - w;
    if (Math.abs(dw) > Math.abs(du)) return dw < 0 ? diz('acelera', { seg: limita(0.3 + 1.1 * -dw, 0.4, 1.3) }) : diz('freia', { seg: limita(0.12 + 0.75 * dw, 0.25, 0.8) });
    diz('vira', { lado: Math.sign(du) * (rnd() < 0.02 + 0.25 * erra ? -1 : 1), seg: limita(0.12 + 0.7 * Math.abs(du), 0.25, 0.85) });
  }

  /** A mão da gaze. Limpa quando já não se vê bem, e não no meio de um gesto. ocupada: a outra mão está cortando ou puxando. */
  function gaze(f, ocupada) {
    if (!limpando && f.sangue > (ocupada ? suja + 0.12 : suja)) limpando = true;
    if (limpando && f.sangue < 0.13) { limpando = false; suja = 0.27 + 0.1 * rnd(); }
    return limpando;
  }

  // ---------- cortar ----------

  /** Só corta com a van quieta. Sentiu a van virar, ou ouviu que vai, levanta a lâmina. */
  function corta(v, f, ajudam) {
    const k = f.corte, q = f.pinca, { t, teclas } = m, forca = Math.hypot(...v.van.forca);
    if (forca > 0.2 || v.van.balanco?.some?.(b => Math.abs(b) > 9)) calmaDesde = null; else calmaDesde ??= t;
    if (k.feito >= 1) return;
    const marca = pontoEm(k.linha, k.feito), espera = t < mexeAte || limpando || f.mao === 'aperta', quieta = calmaDesde !== null && t - calmaDesde > 0.15 + 0.6 * erra * rnd();
    if (deVez('erroDaMao', 0.45)) erroMao = [normal(0.01 + 0.03 * erra), normal(0.015 + 0.08 * erra)];
    if (k.cortando) {
      // a lâmina vai pela linha até onde o mouse estiver: ele fica um pouco adiante, contra o desvio que vê
      const adiante = pontoEm(k.linha, k.feito + 0.07 + 0.03 * habilidade), fora = [q.u - marca[0], q.w - marca[1]];
      levaMira(...naTela(adiante[0] + erroMao[0], adiante[1] + erroMao[1] - 0.8 * fora[1]), 700);
      if (espera || k.desvio > desiste || forca > 0.28) { desiste = 0.45 + 0.35 * rnd(); m.feito.set('levantou', t); return; } // levanta antes de riscar
      teclas.dirMao = true;
      return;
    }
    levaMira(...naTela(...marca), 1500);
    if (!espera && quieta && m.ha('levantou') > 0.35 && q.fora <= 0 && naVista(q.u - marca[0], q.w - marca[1]) < 0.1) { teclas.dirMao = true; if (deVez('cortando', 3)) diz('cortando', { seg: 5 }); }
    else if (!quieta && deVez('pedeReto', 5)) diz('reto', { seg: 4 });
  }

  // ---------- a bala ----------

  /**
   * A van arrasta a ponta, e a mão vai para o outro lado. Como gente: olha a ponta, com atraso, e leva o mouse contra o desvio até ela
   * voltar para o meio, mais depressa se ela está fugindo. Quando a van para de puxar, a ponta volta de uma vez, e é preciso desfazer.
   * Quem foi avisado já espera do outro lado.
   */
  function seguraNoMeio(q) {
    if (deVez('desvio', 0.6)) desvio = [normal(0.03 + 0.2 * erra), normal(0.03 + 0.15 * erra)]; // não acha o meio exato
    if (previsto && m.t > previsto.ate) previsto = null;
    const centro = MEIO.map((x, i) => x + desvio[i]), firme = 3 - 2 * erra, reflexo = 0.5 - erra; // quem joga há tempo responde à fuga, não só ao desvio
    if (previsto && ((q.u - centro[0]) * previsto.para[0] + (q.w - centro[1]) * previsto.para[1]) / Math.hypot(...previsto.para) > 0.15) { // a manobra começou
      contra = contra.map((c, i) => c - previsto.para[i]); previsto = null;
    }
    const meio = centro.map((x, i) => x - (previsto?.para[i] ?? 0)), fugiu = !previsto && m.t - pegueiEm > 0.5 ? [q.u - meio[0], q.w - meio[1]] : [0, 0]; // antes disso ela ainda vem do lado em que a bala estava
    contra = contra.map((c, i) => limita(c - firme / POR_SEGUNDO * fugiu[i], -1.5, 1.5));
    levaMira(...naTela(...meio.map((x, i) => x + contra[i] - reflexo * fugiu[i])), 500 + 300 * habilidade);
  }

  function tiraBala(v, f) {
    const b = f.bala, q = f.pinca, { t, teclas } = m;
    if (!b || nao('bala') || (t < m.pensaAte && !b.presa)) return;
    if (!b.presa) pegueiEm = null; else if (pegueiEm === null) { pegueiEm = t; contra = [0, 0]; }
    if (b.presa) { teclas.dirMao = true; seguraNoMeio(q); if (deVez('peguei', 2.5)) diz('reto', { seg: 3 }); return; }
    const vel = antes ? [(b.u - antes.u) * POR_SEGUNDO, (b.w - antes.w) * POR_SEGUNDO] : [0, 0], rola = Math.hypot(...vel); antes = b;
    const la = [b.u + vel[0] * atraso * habilidade, b.w + vel[1] * atraso * habilidade]; // onde ela já deve estar agora
    if (b.coberta || limpando || f.mao === 'aperta' || q.fora > 0) { levaMira(...naTela(...MEIO)); return; }
    if (!noAnel(la)) {
      levaMira(...naTela(...MEIO)); // espera no círculo, que é onde dá para pegar
      if (rola < 0.12 && deVez('pede', 2.2 + 1.2 * erra)) pede(b);
      return;
    }
    if (deVez('erroDaMao', 0.5)) erroMao = [normal(0.02 + 0.16 * erra), normal(0.03 + 0.2 * erra)];
    levaMira(...naTela(la[0] + erroMao[0], la[1] + erroMao[1]));
    if (naVista(q.u - la[0], q.w - la[1]) < PINCA.pega - 0.05 && rola < 1 && !q.fechada && deVez('fecha', 0.55)) { m.acoes.push({ a: 'fecha' }); m.feito.set('fechou', t); }
    if (m.ha('fechou') < 0.45) teclas.dirMao = true;
  }

  // ---------- costurar ----------

  function costura(v, f) {
    const q = f.pinca, { t, teclas } = m;
    if (m.ha('fechou') < 0.3) teclas.dirMao = true;
    const passando = f.pontos.some(p => p.feito > 0 && p.feito < 1), falta = f.pontos.findIndex((p, i) => p.feito <= 0 && !(clicou && clicou.i === i && t - clicou.t < 0.35 + atraso));
    if (falta < 0 || limpando || f.mao === 'aperta') return;
    if (deVez('erroDaMao', 0.5)) erroMao = [normal(0.015 + 0.09 * erra), normal(0.02 + 0.12 * erra)];
    const p = f.pontos[falta]; levaMira(...naTela(p.u + erroMao[0], p.w + erroMao[1]), 1100);
    if (passando || q.fora > 0 || Math.hypot(...v.van.forca) > 0.3) return;
    if (naVista(q.u - p.u, q.w - p.w) < COSTURA.acerta - 0.04 + 0.1 * erra && deVez('fecha', 0.5)) { m.acoes.push({ a: 'fecha' }); m.feito.set('fechou', t); clicou = { i: falta, t }; }
  }

  // ---------- quem faz o quê ----------

  function opera(v) {
    const f = v.ferida, { teclas } = m, ocupada = f.corte.cortando || !!f.bala?.presa;
    if (!v.eu.manda) { // só a gaze: espera a outra mão levantar, se der
      m.mira = naTela(0, 0.2); teclas.esq = gaze(f, ocupada) && !f.bala?.presa;
      return;
    }
    if (v.eu.manual) { teclas.esq = true; m.leitura.responde(v); return; }
    if (f.parte === 'pronta') return;
    if (f.ajuda) { limpando = false; if (f.sangue > 0.38 && !ocupada && deVez('limpa', 4)) diz('limpa'); if (f.mao === 'aperta' && f.sangue < 0.12 && deVez('tiraAMao', 4)) diz('tiraAMao'); }
    else teclas.esq = gaze(f, ocupada) && !f.bala?.presa;
    if (f.parte === 'corte') corta(v, f); else if (f.parte === 'bala') tiraBala(v, f); else costura(v, f);
  }

  return {
    faz: opera,
    acorda() { pegueiEm = previsto = antes = calmaDesde = clicou = null; contra = [0, 0]; limpando = false; },
    aconteceu() {},
    ouve(f) {
      if (f.o === 'naoDa') m.feito.set('pede', m.t - 1); // "não dá, tem ônibus!": espera um pouco e pede de novo
      if (EMPURRA[f.o]) previsto = { para: EMPURRA[f.o], ate: m.t + 1.6 };
      if (f.o === 'vou') previsto = { para: [0.45 * f.lado, 0], ate: m.t + 1.6 };
      if (EMPURRA[f.o] || f.o === 'vou') mexeAte = m.t + 1.5; // vai mexer: levanta a lâmina e espera
      if (f.o === 'limpa') limpando = true;
      if (f.o === 'tiraAMao') limpando = false;
    },
  };
}
