// O que chega no ouvido, medido no último ponto antes da saída geral.
export function criaMedidor({ som, voz }) {
  const medidores = {};
  /** O maior silêncio na voz de alguém durante `seg` segundos. */
  async function maiorSilencio(lugar, seg) {
    const a = som.ctx.createAnalyser(), d = new Float32Array(2048), fim = performance.now() + seg * 1000; a.fftSize = 2048; voz.espia(lugar).connect(a);
    let maior = 0, desde = performance.now();
    while (performance.now() < fim) { a.getFloatTimeDomainData(d); const agora = performance.now(); if (d.some(x => Math.abs(x) > 0.004)) desde = agora; maior = Math.max(maior, agora - desde); await new Promise(ok => setTimeout(ok, 30)); }
    return maior / 1000;
  }
  /** Mede a voz de cada um dos outros durante `seg`: o volume médio e o dos agudos, em decibéis. */
  async function mede(lugares, seg) {
    const { ctx } = som, soma = {};
    for (const l of lugares) {
      if (!medidores[l]) {
        const tudo = ctx.createAnalyser(), alto = ctx.createAnalyser(), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; tudo.fftSize = alto.fftSize = 2048;
        voz.espia(l).connect(tudo); voz.espia(l).connect(f).connect(alto); medidores[l] = { tudo, alto };
      }
      soma[l] = { tudo: 0, alto: 0, n: 0, teto: 0 };
    }
    const d = new Float32Array(2048), fim = performance.now() + seg * 1000;
    while (performance.now() < fim) {
      for (const l of lugares) for (const k of ['tudo', 'alto']) { medidores[l][k].getFloatTimeDomainData(d); let s = 0; for (const x of d) s += x * x; soma[l][k] += s / d.length; if (k === 'tudo') { soma[l].n++; soma[l].teto = Math.max(soma[l].teto, s / d.length); } }
      await new Promise(ok => setTimeout(ok, 21));
    }
    const db = x => 10 * Math.log10(x || 1e-12);
    return Object.fromEntries(lugares.map(l => [l, { tudo: db(soma[l].tudo / soma[l].n), alto: db(soma[l].alto / soma[l].n), teto: db(soma[l].teto) }]));
  }
  return Object.assign(mede, { maiorSilencio });
}
