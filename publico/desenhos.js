// Os oito desenhos dos botoes e do tablet, em tracos num quadro de 80 x 80. Polvos parecem polvos, aranhas parecem aranhas: e de proposito.
const t = d => `<path d="${d}"/>`;
const POLVO = t('M20 42 V32 a20 20 0 0 1 40 0 V42') + t('M20 42 q-9 9 -5 22 M31 44 q-6 11 -1 23 M49 44 q6 11 1 23 M60 42 q9 9 5 22') + t('M20 42 q5 5 11 2 q9 5 18 0 q6 3 11 -2') + '<circle cx="33" cy="33" r="1.8"/><circle cx="47" cy="33" r="1.8"/>';
const ARANHA = '<circle cx="40" cy="46" r="13"/><circle cx="40" cy="26" r="7"/>' + t('M28 40 L14 30 L8 38 M27 46 L10 46 L5 56 M29 53 L16 62 L14 72') + t('M52 40 L66 30 L72 38 M53 46 L70 46 L75 56 M51 53 L64 62 L66 72');
export const DESENHOS = {
  polvoBravo: POLVO + t('M28 24 l8 4 M52 24 l-8 4'),
  polvoTriste: POLVO + t('M28 28 l8 -4 M52 28 l-8 -4 M36 41 q4 -4 8 0'),
  polvoChapeu: `<g transform="translate(0 9)">${POLVO}</g>` + t('M20 22 H60 M29 22 V8 H51 V22'),
  aranha: ARANHA,
  aranhaChapeu: `<g transform="translate(0 3)">${ARANHA}</g>` + t('M26 20 H54 M32 20 V8 H48 V20'),
  chapeu: '<ellipse cx="40" cy="56" rx="32" ry="7"/>' + t('M22 54 V36 a18 16 0 0 1 36 0 V54') + t('M22 46 q18 7 36 0'),
  disco: '<ellipse cx="40" cy="42" rx="32" ry="10"/>' + t('M25 34 a15 15 0 0 1 30 0') + t('M26 56 l-6 14 M40 57 v14 M54 56 l6 14'),
  aguaViva: t('M16 38 a24 24 0 0 1 48 0 q-6 6 -12 0 q-6 6 -12 0 q-6 6 -12 0 q-6 6 -12 0') + t('M24 46 q-5 7 0 13 t0 13 M40 46 q-5 7 0 13 t0 13 M56 46 q-5 7 0 13 t0 13'),
};
const NOMES = Object.keys(DESENHOS), LADO = 192;
let folha = null;

/** Uma folha de 4 x 2 com todos, para a placa de video. */
export function folhaDeDesenhos() {
  return folha ??= Promise.all(NOMES.map(n => new Promise((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i); i.onerror = mal;
    i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${LADO}" height="${LADO}" viewBox="-8 -8 96 96" fill="none" stroke="#1d1626" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">${DESENHOS[n]}</svg>`);
  })))
    .then(L => {
      const c = document.createElement('canvas');
      c.width = LADO * 4; c.height = LADO * 2;
      const x = c.getContext('2d');
      L.forEach((im, i) => x.drawImage(im, (i % 4) * LADO, (i >> 2) * LADO));
      return c;
    });
}
/** Onde esta cada um na folha: [x, y, largura, altura], de 0 a 1. */
export const ondeNaFolha = nome => { const i = NOMES.indexOf(nome); return [(i % 4) / 4, (i >> 2) / 2, 1 / 4, 1 / 2]; };
export const LADO_DO_DESENHO = LADO;
