// A van na rua: direção, velocidade e a força que ela faz nas coisas soltas lá dentro.
// Roda também no navegador de quem dirige, para a resposta ser na hora.
import { PASSO, VAN, TREMOR } from './numeros.js';
import { limita, anda } from './comum.js';

export const criaVan = () => ({ x: 0, z: 0, v: VAN.vIni, dir: 0, giro: 0, a: 0 });

/** Quanto a van anda de lado, em m/s, com o volante todo virado. */
export const deLado = v => Math.min(VAN.ladoMax, VAN.lado * v);

/** Quanto a curva empurra a van para fora, em m/s. curva: força com sinal, positiva para a direita. */
export const deriva = (curva, v) => -curva * VAN.curvaDeriva * v / VAN.curvaDerivaV;

export const serpenteia = (tique, treme) => treme * TREMOR.volante * Math.sin(2 * Math.PI * tique * PASSO / TREMOR.volantePeriodo);

/**
 * Um passo da van. teclas: { dir, acel }.
 * curva: força da curva onde ela está · treme: 0..1 da mão de quem dirige · freiaSozinha: perda sem ninguém ao volante
 * cruzeiro: velocidade para onde ela volta sozinha, no treino.
 */
export function passoVan(van, { dir = 0, acel = 0 }, { tique = 0, curva = 0, treme = 0, perde = VAN.solta, cruzeiro = 0, recupera = 0 } = {}, dt = PASSO) {
  const inverte = dir !== 0 && van.dir !== 0 && Math.sign(dir) !== Math.sign(van.dir);
  van.dir = anda(van.dir, dir, (dir === 0 || inverte ? VAN.dirVolta : VAN.dirVai) * dt);
  van.giro = limita(van.dir + serpenteia(tique, treme), -1, 1);
  // só o que vem dos pedais vira força: batida, buraco e lombada entram como tranco, senão a conta explode
  const antes = van.v, a = acel > 0 ? VAN.acel : acel < 0 ? -VAN.freio : 0;
  van.v = limita(van.v + a * dt, VAN.vMin, VAN.vMax);
  van.a = (van.v - antes) / dt;
  if (acel === 0) van.v = van.v < cruzeiro ? Math.min(cruzeiro, van.v + recupera * dt) : Math.max(VAN.vMin, van.v - perde * dt);
  van.x += (van.giro * deLado(van.v) + deriva(curva, van.v)) * dt;
  van.z += van.v * dt;
}

/** Força nas coisas soltas: [para a direita, para perto] de quem opera. */
export const forca = van => [van.giro * van.v / VAN.curvaV, -van.a / VAN.freio];
