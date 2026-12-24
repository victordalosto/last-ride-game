// O som dos três acasos da fuga: o que passa fazendo barulho na rua, o rádio que liga na batida, e a abelha. O que toca, e desde quando, vem na
// visão: todos ouvem a mesma coisa na mesma hora. As gravações só chegam quando vão tocar.
import { EVENTOS, LUGARES, PASSO } from '../regras/numeros.js';
import { caminho } from '../regras/voz.js';

const lista = (pasta, nomes) => nomes.split(' ').map(n => `${pasta}/${n}`);
/** Na ordem de EVENTOS.rua.sons e de EVENTOS.radio.dura. Para trocar uma, ponha outro MP3 com o mesmo nome e acerte a duração lá, em numeros.js. */
export const DA_RUA = lista('rua', 'carro-do-ovo carro-do-amor funk-mandelao funk-tamborzao moto-sem-escapamento');
export const DO_RADIO = lista('radio', 'cachorro chute chuteira comentarista lanterna lateral padeiro penalti');
export const DA_ABELHA = { zumbido: 'abelha/no-ouvido', ferroada: 'abelha/ferroada' };
export const DOS_ACASOS = [...DA_RUA, ...DO_RADIO, ...Object.values(DA_ABELHA)];

// em decibéis, quanto cada um sobe ou desce depois do aperto. rua, na ordem de DA_RUA, e radio são para ensurdecer: maior que isto só distorce
const MESA = { rua: [-.8, .8, 1.8, 1.2, -.4], radio: -.2, chega: -4, brava: 4, vai: 2, ferroada: 1 };
// cada gravação é apertada sozinha antes de tocar: fica cheia o tempo todo, e o que a distância tira dela ninguém devolve
const APERTO = { threshold: -26, knee: 8, ratio: 12, attack: .003, release: .14 };
const CEDE = .8; // (0 a 0,9) quanto os outros sons do jogo descem com um destes no máximo. Vozes de gente não descem
// [volume, corte] de quem está com uma porta aberta, de quem dirige, e de quem está lá atrás com tudo fechado. longe: a esta distância, em metros, sobra metade dos agudos
const FORA = { aberto: [1, 16000], vidro: [1, 14000], lata: [1, 7000], longe: 90 };
// o que passa na rua não depende da distância: preso atrás de uma viatura, ou com a van no beco, ele ficaria baixo. Começa neste volume, em tantos segundos está no máximo, e some nestes últimos
const CHEGA = [.25, 2], SOME = 3;
// o rádio, no último volume, passa pela divisória bem mais do que uma voz: [volume, corte], e a que distância, em unidades de x, chega pela metade
const CABINE = { aberta: [.95, 9000], fechada: [.8, 4000], longe: 14 };
const LARGURA = [.3, .75, 40], MEIO = -.86, METROS = .77; // quanto o som abre para os lados: junto da van, enche os dois ouvidos; a esta distância, em metros, vem de um só · o meio da van em x, e quantos metros da rua vale cada unidade de x
// do zumbido: o pedaço que fica rodando enquanto ela está brava, e onde ela já vai embora, os dois mais baixos na gravação do que a passada no ouvido,
// que fica entre eles. De longe, na chegada, ele sobe este tanto a mais, até este segundo
const RODA = [.25, 1.4], VOLTA = 2.35, DE_LONGE = [1.8, 1.3];

const db = x => 10 ** (x / 20), limita = (x, a, b) => Math.max(a, Math.min(b, x));

/** De 0 a 1, conforme o ponto da gravação. */
export function forcaDaRua({ tique, daRua: q }) {
  const { antes, toca, sons } = EVENTOS.rua, dura = Math.min(sons[q.qual].dura, toca), t = (tique - q.inicio) * PASSO - antes, [de, em] = CHEGA;
  return t < 0 ? 0 : limita(Math.min(de + (1 - de) * t / Math.min(em, dura / 5), (dura - t) / Math.min(SOME, dura / 5)), 0, 1);
}
/** Como o que passa na rua chega em quem ouve: { vol, corte, lado }. Quem dirige olha para a frente, quem atira, para trás, e quem está na porta, para a direita. */
export function deFora(v) {
  const { daRua: q, eu, van } = v;
  const z = q.frente - (eu.x - MEIO) * METROS, d = Math.hypot(z, q.direita, 1), aberta = eu.func === 'arma' || eu.func === 'porta' || van.porta || van.fundos;
  const [vol, corte] = eu.func === 'volante' ? FORA.vidro : aberta ? FORA.aberto : FORA.lata;
  const lado = eu.func === 'volante' ? q.direita : eu.func === 'arma' ? -q.direita : eu.func === 'porta' ? -z : z;
  const [junto, longe, ate] = LARGURA; return { vol: vol * forcaDaRua(v), corte: corte / (1 + d / FORA.longe), lado: limita(lado / d, -1, 1) * (junto + (longe - junto) * Math.min(1, d / ate)) };
}
/** E o rádio, que sai do painel. */
export function daCabine({ eu, van }) {
  const [vol, corte] = eu.x > LUGARES.parede ? [1, 20000] : CABINE[van.janela ? 'aberta' : 'fechada'];
  return { vol: vol / (1 + (Math.abs(eu.x - LUGARES.volante) / CABINE.longe) ** 2), corte, lado: 0 };
}

/** gravadas: de gravacoes.js. chiado: um AudioBuffer de ruído, para o rádio achar a estação. cede(x): deixa os outros sons do jogo em x, de 0 a 1. */
export function criaSonsDosAcasos({ ctx, saida, gravadas, chiado, cede = () => {} }) {
  let rua = null, radio = null, abelha = null, tique = -1, andou = 0, em = 0; // rua, radio e abelha: { chave, para(), poe() }, o que está tocando

  /** Uma gravação. desde(): em que segundo dela os outros já estão; negativo, ainda falta. roda: [de, até], para repetir um pedaço. */
  function faixa(arq, desde, { ganho = 0, roda = null, ate = Infinity } = {}) {
    const a = ctx.createDynamicsCompressor(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); let fonte = null, parou = false, pos = false;
    for (const k in APERTO) a[k].value = APERTO[k];
    f.type = 'lowpass'; f.Q.value = .3; g.gain.value = 0; a.connect(f); f.connect(g); g.connect(p); p.connect(saida);
    const solta = seg => setTimeout(() => p.disconnect(), seg * 1000);
    gravadas.abre(arq).then(x => {
      const t = desde(); if (!x || parou || t >= x.b.duration - x.de) return;
      fonte = ctx.createBufferSource(); fonte.buffer = x.b; fonte.connect(a);
      if (roda) { fonte.loop = true; [fonte.loopStart, fonte.loopEnd] = roda; }
      fonte.start(ctx.currentTime + Math.max(0, -t), x.de + Math.max(0, t), ...(roda || ate === Infinity ? [] : [Math.max(.05, ate - t)]));
    });
    return {
      entrada: f,
      poe({ vol, corte = 20000, lado = 0, afina = 1 }) {
        const t = ctx.currentTime, k = pos ? .07 : .004; pos = true;
        g.gain.setTargetAtTime(vol * db(ganho), t, k); f.frequency.setTargetAtTime(Math.min(corte, ctx.sampleRate / 2.1), t, k); p.pan.setTargetAtTime(lado, t, k);
        if (fonte) fonte.playbackRate.value = afina;
      },
      para(seg = .25) { if (parou) return; parou = true; const t = ctx.currentTime; g.gain.setTargetAtTime(0, t, seg / 4); fonte?.stop(t + seg * 1.5); solta(seg * 1.5 + .1); },
    };
  }
  /** Procurando a estação: chiado que sobe e desce de tom, e firma. */
  function procura(faixa, dura) {
    const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
    n.buffer = chiado; n.loop = true; b.type = 'bandpass'; b.Q.value = 1.6; n.connect(b); b.connect(g); g.connect(faixa.entrada);
    b.frequency.setValueAtTime(700, t); b.frequency.exponentialRampToValueAtTime(3200, t + dura * .55); b.frequency.exponentialRampToValueAtTime(1500, t + dura);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + .03); g.gain.setValueAtTime(.12, t + dura * .3); g.gain.linearRampToValueAtTime(.5, t + dura * .5); g.gain.setTargetAtTime(0, t + dura, .05);
    n.start(t); n.stop(t + dura + .4);
  }

  const cala = (seg = .25) => { for (const x of [rua, radio, abelha]) x?.para(seg); rua = radio = abelha = null; cede(1); };
  /** Troca o que toca quando muda a chave. Devolve o que está tocando, ou null. */
  const troca = (atual, chave, cria, seg) => { if (atual?.chave === chave) return atual; atual?.para(seg); return chave === null ? null : Object.assign(cria(), { chave }); };

  return {
    cala,
    quadro(v, ev) {
      const agora = ctx.currentTime, abafado = 1 - v.barulho.roubada;
      if (v.tique !== tique) { tique = v.tique; em = agora; andou = agora; }
      if (v.fim || agora - andou > .4) return cala(v.fim ? .8 : .1); // acabou, ou a partida está parada esperando alguém
      const ha = inicio => (tique - inicio) * PASSO + ctx.currentTime - em; // há quantos segundos, já contando o que o arquivo demorou

      const { daRua: q, radio: r, abelha: b } = v;
      rua = troca(rua, q ? q.inicio : null, () => faixa(DA_RUA[q.qual], () => ha(q.inicio) - EVENTOS.rua.antes, { ganho: MESA.rua[q.qual] }));
      let forte = 0; if (rua) { const c = deFora(v); forte = c.vol; rua.poe(c); }

      const { antes } = EVENTOS.radio;
      radio = troca(radio, r ? r.inicio : null, () => { const x = faixa(DO_RADIO[r.qual], () => ha(r.inicio) - antes, { ganho: MESA.radio }); if (ha(r.inicio) < antes / 2) procura(x, antes); return x; });
      if (radio) { const c = daCabine(v); if (ha(r.inicio) > antes) forte = Math.max(forte, c.vol); radio.poe(c); }
      if (b) forte = Math.max(forte, b.fase === 'pousada' ? .7 * b.agita : .7);
      cede(1 - CEDE * Math.min(1, forte));

      // ela chega zumbindo e se cala ao pousar. Quanto mais brava, mais alto e mais fino. Depois vai embora
      abelha = troca(abelha, b && b.fase !== 'picou' ? b.fase + b.inicio : null, () => {
        const { zumbido } = DA_ABELHA;
        if (b.fase === 'pousada') return faixa(zumbido, () => RODA[0], { ganho: MESA.brava, roda: RODA });
        return faixa(zumbido, () => ha(b.inicio) + (b.fase === 'vai' ? VOLTA : 0), { ganho: MESA[b.fase] });
      }, .12);
      if (abelha) abelha.poe(b.fase === 'pousada' ? { vol: abafado * b.agita, afina: 1 + .4 * b.agita } : { vol: abafado * (b.fase === 'chega' ? 1 + DE_LONGE[0] * Math.max(0, 1 - ha(b.inicio) / DE_LONGE[1]) : 1) });
      for (const e of ev) if (e.e === 'picou') { const c = caminho(e.x, v.eu.x, v.van.janela), t0 = ctx.currentTime; faixa(DA_ABELHA.ferroada, () => ctx.currentTime - t0 > .6 ? Infinity : 0, { ganho: MESA.ferroada }).poe({ vol: c.vol * abafado, corte: c.corte }); }
    },
  };
}
