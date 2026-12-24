// O rastreador: achar pelo bipe, soltar com o que o outro lê no manual, ler para o outro, e grudar no caminhão.
import { ESCONDERIJOS, GENTE, RASTREADOR, LUGARES, TELA_CAIXA, CAMINHAO, DESENHOS } from '../../regras/numeros.js';
import { limita, menor } from './mente.js';

const TODOS = Object.keys(ESCONDERIJOS);
const arcosEm = (k, x) => Math.round(Math.max(RASTREADOR.piso, 1 - Math.abs(ESCONDERIJOS[k] - x) / RASTREADOR.alcance) ** RASTREADOR.expoente * RASTREADOR.arcos);

export function criaCaixinha(m) {
  const { sabe, erra, rnd, normal, feito, diz, age, deVez, levaMira, vaiAte, usaEm } = m;
  let suspeitos = [...TODOS], pontos = {}, bipes = 0, melhor = null, toque = null; // onde pode estar
  let perguntei = null, palavras = null, perguntas = [], erroMao = [0, 0]; const numeros = new Map();

  function acha(v) {
    if (m.t < m.pensaAte) return;
    if (v.esconderijos) suspeitos = suspeitos.filter(k => !v.esconderijos.find(e => e.nome === k).visto); // o X já diz onde não está
    if (v.bipe && v.bipe.toque !== toque) { // cada bipe diz mais ou menos a que distância ele está; dois ou três juntos dizem melhor
      toque = v.bipe.toque;
      if (!suspeitos.length) { suspeitos = [...TODOS]; pontos = {}; }
      if (!v.bipe.chiado) for (const k of suspeitos) pontos[k] = (pontos[k] ?? 0) * 0.8 + Math.abs(arcosEm(k, v.eu.x) - v.bipe.arcos - (rnd() < 0.15 + erra ? Math.sign(rnd() - 0.5) : 0));
      if (++bipes >= 3) { const novo = menor(suspeitos, k => pontos[k] ?? 0); if (novo !== melhor) bipes = 1; melhor = novo; }
    }
    if (!melhor || !suspeitos.includes(melhor)) return vaiAte(LUGARES.maca);
    const x = limita(ESCONDERIJOS[melhor], ...GENTE.limites);
    if (Math.abs(m.x - x) >= 0.35) { if (feito.get('procurando')) { m.acoes.push({ a: 'procura', liga: false }); feito.delete('procurando'); } vaiAte(x, 0.1); return; }
    if (deVez('procurando', RASTREADOR.procura + 0.6)) m.acoes.push({ a: 'procura', liga: true });
  }

  function solta(v) {
    if (!v.eu.manda) return;
    const c = v.caixa, faltam = c.botoes.map((b, i) => ({ ...b, i })).filter(b => !b.certo), semNumero = faltam.filter(b => !numeros.has(b.des));
    if (semNumero.length) {
      // um desenho por vez: olha, acha as palavras, diz e espera a resposta. Se ela não vem, repete
      const espera = semNumero.some(b => b.des === perguntei) && m.ha('pergunta') < 8;
      if (espera) palavras = null; else palavras ??= m.t + (0.8 + 0.8 * rnd()) * (1 + 2 * erra);
      if (!espera && m.t > m.pensaAte && m.t > palavras) { palavras = null; perguntei = semNumero[0].des; feito.set('pergunta', m.t); diz('desenho', { des: perguntei }); }
      levaMira(640, 640); return;
    }
    const b = menor(faltam, k => numeros.get(k.des)), [bx, by] = TELA_CAIXA.botoes[b.i];
    if (levaMira(bx + c.balanco[0], by + c.balanco[1], 900) && deVez('aperto', 1.1 + erra)) m.acoes.push({ a: 'aperta', p: [m.mira[0] + normal(10 + 50 * erra), m.mira[1] + normal(10 + 50 * erra)] });
  }

  /** Lê no tablet o número de um desenho que o outro descreveu. Às vezes confunde com um parente. */
  function responde(v) {
    const p = perguntas[0];
    if (!p || !v.manual) return;
    p.leu ??= m.t + (v.painel ? 1.2 + 0.8 * rnd() : 1.8 + rnd()) * (1 + 2 * erra); // quem dirige só espia
    if (m.t < p.leu) return;
    perguntas.shift();
    const parentes = Object.values(DESENHOS).find(f => f.includes(p.des)).filter(d => d !== p.des);
    const des = rnd() < 0.02 + 0.3 * erra ? parentes[Math.floor(rnd() * parentes.length)] : p.des;
    diz('numero', { n: v.manual.find(q => q.des === des).n, des: p.des });
  }

  function gruda(v) {
    const { teclas } = m, { porta } = v, c = porta.caminhao;
    teclas.esq = true;
    if (porta.lataria) { teclas.dirMao = m.ha('soltei') > 0.4; return; }
    if (!c) return;
    if (deVez('erroNaPorta', 0.8)) erroMao = [normal(12 + 90 * erra), normal(8 + 50 * erra)];
    levaMira(c.chapa[0] + erroMao[0], c.chapa[1] + erroMao[1]);
    if (c.folga < CAMINHAO.folga - 0.12 && c.folga > 0.2 && Math.abs(c.alinha) < CAMINHAO.alinha - 0.3 && deVez('estica', 1.15)) feito.set('esticando', m.t);
    teclas.dirMao = m.ha('esticando') < 0.4;
    if (!teclas.dirMao) feito.set('soltei', m.t);
    if (c.folga > CAMINHAO.folga && deVez('encosta', 4)) diz('encosta');
  }

  m.leitura = { falta: () => perguntas.length > 0, responde };
  return {
    faz(v) {
      if (v.eu.func === 'caixinha') return solta(v);
      if (v.eu.func === 'porta') return v.eu.naMao === 'caixinha' ? gruda(v) : age('sai'); // grudou: volta ao trabalho, sem ficar olhando
      if (v.eu.func) return age('sai');
      if (v.eu.naMao === 'caixinha') return usaEm(v, LUGARES.porta, ['porta']);
      if (v.chao) return usaEm(v, v.chao.x, ['caixinha']);
      if (v.eu.frente?.nome === 'caixinha') return age('usa');
      acha(v);
    },
    aconteceu(e) {
      if (e.e === 'grudou') { sabe.foi = true; perguntas = []; numeros.clear(); if (m.ha('esticando') < 1.5) diz('grudei'); } // a caixinha foi embora: não há mais o que ler
      if (e.e === 'solta') { sabe.solta = true; if (e.lugar === m.lugar) diz('soltei'); }
      if (e.e === 'achou' && e.lugar === m.lugar) diz('achei');
      if (e.e === 'nada' && e.lugar === m.lugar) suspeitos = suspeitos.filter(k => Math.abs(ESCONDERIJOS[k] - e.x) > GENTE.alcance);
      if (e.e === 'embaralhou' || (e.e === 'erro' && !e.perdoado)) { numeros.clear(); perguntas = []; perguntei = null; }
    },
    ouve(f) {
      if (f.o === 'desenho') { perguntas = perguntas.filter(p => p.des !== f.des); perguntas.push({ des: f.des }); }
      if (f.o === 'numero') numeros.set(f.des, f.n);
    },
  };
}
