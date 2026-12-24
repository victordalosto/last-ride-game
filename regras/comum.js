// Ferramentas pequenas que todas as regras usam.

export const limita = (x, a, b) => Math.max(a, Math.min(b, x));
/** Leva um número na direção de outro, no máximo `passo` por vez. */
export const anda = (de, ate, passo) => de + limita(ate - de, -passo, passo);
export const desce = (x, passo) => Math.max(0, x - passo);

/** Anota um evento. para: quem recebe. Sem nada, todos; um número, aquele lugar; um texto, quem está naquela função. */
export function avisa(p, evento, para) {
  p.eventos.push(para === undefined ? evento : { ...evento, para });
}

/** lado: −1 ou 1, para onde as coisas são jogadas, nos trancos de lado. */
export function daTranco(p, tipo, forca, lado = 0) {
  if (forca <= 0) return;
  p.trancos.push({ tipo, forca, lado });
  avisa(p, { e: 'tranco', forca, tipo, ...lado && { lado } });
}
export const maiorTranco = p => p.trancos.reduce((m, t) => Math.max(m, t.forca), 0);

export const quem = (p, lugar) => p.gente.find(g => g.lugar === lugar);
/** Quem comanda uma função, e quem segura junto. */
export const dono = (p, func) => p.gente.find(g => g.func === func && g.manda);
export const ajuda = (p, func) => p.gente.find(g => g.func === func && !g.manda);
