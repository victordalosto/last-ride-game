// Põe um acaso em cena já, sem esperar a hora dele.
import { EVENTOS, PASSO } from '../../regras/numeros.js';

/** A abelha já pousada na mão deste lugar, há tantos segundos. */
export function pousa(p, lugar, ha = 0) {
  Object.assign(p.acaso.abelha, { veio: true, fase: 'pousada', inicio: p.tique - Math.round(ha / PASSO), lugar, agita: 0, gesto: 0, mira: null, esq: false, dirMao: false });
}
/** Este som, com o veículo dele a dz metros à frente da van. t: segundos desde que ele apareceu. */
export function passaNaRua(p, qual, dz = 0, t = EVENTOS.rua.antes + EVENTOS.rua.chega) {
  p.acaso.rua.passa = { qual, inicio: p.tique - Math.round(t / PASSO), t, dz, x: 2.6, v: 0, vx: 0 };
}
export const ligaRadio = (p, qual = 0) => { p.acaso.radio.toca = { qual, inicio: p.tique }; };
export const todos = (p, lugar) => { pousa(p, lugar); passaNaRua(p, 0); ligaRadio(p); };
