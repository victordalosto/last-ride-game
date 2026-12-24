// A voz de cada um, do jeito que chega no meu ouvido: inteira, esteja a pessoa onde estiver na van, e por cima do jogo.
// Cada microfone vem com um volume, às vezes 20 dB abaixo do outro, e sem o ajuste do navegador, que igualaria o cochicho ao grito. Por isso o ajuste é
// aqui, em quem ouve: mede a fala de cada pessoa, leva todas ao mesmo tamanho, e um aperto segura os picos. Quem abre espaço no resto do som é som.js.
import { junta, no } from './som.js';

// Volumes em dB. alvo: onde a fala de cada um fica, antes do aperto (−26 a −16). baixa, sobe: o máximo que se mexe em cada microfone. comeca: enquanto a
// pessoa ainda não falou. minimo, acima: para ser voz, tem de passar disto, e do silêncio dela por este tanto. longe: tão abaixo da fala dela, já é barulho
export const NIVEL = { alvo: -20, baixa: 12, sobe: 34, comeca: 12, minimo: -60, acima: 10, longe: 18 };
// Em segundos de fala. chega: até acertar com quem acabou de falar pela primeira vez, e aprende: por quanto tempo é assim. abaixa: quem fala mais alto do
// que antes. segura: a pausa entre uma palavra e outra
const TEMPO = { chega: 0.3, aprende: 1.2, abaixa: 3, cedo: 10, segura: 0.35 };
// Em dB por segundo. O volume de quem fala mais baixo do que antes sobe depressa nos primeiros segundos, até `cedo`: na sala, o jogo ouve primeiro o
// "segura!" gritado. Depois, devagar; e tão longe da fala dela que deve ser barulho, quase nada. silencio: um som contínuo, como um ventilador, vai
// virando o silêncio dela, e deixa de ser voz
const SOBE = { cedo: 3, depois: 1.5, longe: 0.3, silencio: 5 };
// o aperto deixa a fala com um volume só; claro: um pouco mais de consoante, que é o que o barulho come primeiro; saida: o volume final, sempre este
const APERTO = { threshold: -28, knee: 8, ratio: 6, attack: 0.002, release: 0.12 }, CLARO = { type: 'peaking', frequency: 2800, Q: 0.8, gain: 3 }, SAIDA = 0.52;

/** ouve(db, dt): db é o volume deste pedaço, como veio do microfone. Devolve { ganho, falando }: quanto aumentar, em dB, e se a pessoa está falando agora. */
export function criaNivelador() {
  let piso = NIVEL.minimo, media = null, falou = 0, calada = Infinity;
  return {
    ouve(db, dt) {
      piso = Math.max(-80, Math.min(db, piso + SOBE.silencio * dt));
      const fala = db > Math.max(NIVEL.minimo, piso + NIVEL.acima);
      if (fala) {
        media ??= db; const passa = db - media;
        if (falou < TEMPO.aprende) media += passa * (1 - Math.exp(-dt / TEMPO.chega));
        else if (passa > 0) media += passa * (1 - Math.exp(-dt / TEMPO.abaixa));
        else media = Math.max(db, media - SOBE[falou < TEMPO.cedo ? 'cedo' : passa < -NIVEL.longe ? 'longe' : 'depois'] * dt);
        falou += dt;
      }
      calada = fala && db > media - NIVEL.longe ? 0 : calada + dt;
      return { ganho: media === null ? NIVEL.comeca : Math.max(-NIVEL.baixa, Math.min(NIVEL.sobe, NIVEL.alvo - media)), falando: calada < TEMPO.segura };
    },
  };
}

/** Por onde passa a voz de uma pessoa. entra: ligue a voz aqui. mede(dt): umas 20 vezes por segundo; devolve se ela está falando. poe(vol, lado): 1, ou 0 para quem caiu da conexão. */
export function criaOuvido({ ctx, som }) {
  const entra = no(ctx, 'BiquadFilter', { type: 'highpass', frequency: 90, Q: 0.7 }), ouve = no(ctx, 'Analyser', { fftSize: 2048 }), ajusta = no(ctx, 'Gain', { gain: 10 ** (NIVEL.comeca / 20) }), aperta = no(ctx, 'DynamicsCompressor', APERTO),
    ganho = no(ctx, 'Gain', { gain: SAIDA }), lado = no(ctx, 'StereoPanner', {}), nivela = criaNivelador(), dados = new Float32Array(ouve.fftSize);
  entra.channelCount = 2; entra.channelCountMode = 'explicit'; // a voz direta vem em dois canais e a do servidor em um: assim chegam no mesmo volume
  entra.connect(ouve); junta(entra, ajusta, no(ctx, 'BiquadFilter', CLARO), aperta, ganho, lado, som.vozes);
  return {
    entra, sai: lado,
    mede(dt) {
      ouve.getFloatTimeDomainData(dados); let soma = 0; for (const x of dados) soma += x * x;
      const { ganho: g, falando } = nivela.ouve(10 * Math.log10(soma / dados.length + 1e-9), dt); ajusta.gain.setTargetAtTime(10 ** (g / 20), ctx.currentTime, 0.08); return falando;
    },
    poe(vol, onde = 0) { ganho.gain.setTargetAtTime(SAIDA * vol, ctx.currentTime, 0.05); lado.pan.setTargetAtTime(onde * 0.3, ctx.currentTime, 0.1); },
    fecha() { lado.disconnect(); },
  };
}
