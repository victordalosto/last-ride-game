// Uma manobra e o que ela faz com a bala: segura a tecla por um tempo, solta, e espera a bala parar. longe: até onde ela foi, de cada lado,
// porque depois ela escorrega de volta até a beira.
import { PASSO } from '../../regras/numeros.js';
import { criaVan, passoVan, forca } from '../../regras/van.js';
import { criaBala, passoBala } from '../../regras/bala.js';

const TECLAS = { direita: { dir: 1, acel: 0 }, esquerda: { dir: -1, acel: 0 }, freio: { dir: 0, acel: -1 }, acelerador: { dir: 0, acel: 1 } };
const SOLTA = { dir: 0, acel: 0 };

export function manobra(tecla, segundos, kmh = 58, { u = 0, w = 0 } = {}) {
  const van = { ...criaVan(), v: kmh / 3.6 }, bala = { ...criaBala(), u, w }, longe = { u: 0, w: 0 };
  for (let i = 0; i < 6 / PASSO; i++) {
    passoVan(van, i < Math.round(segundos / PASSO) ? TECLAS[tecla] : SOLTA);
    passoBala(bala, forca(van)); longe.u = Math.max(longe.u, Math.abs(bala.u - u)); longe.w = Math.max(longe.w, Math.abs(bala.w - w));
  }
  return { u: bala.u - u, w: bala.w - w, van, bala, longe };
}
