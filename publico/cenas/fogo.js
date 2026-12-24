// Quem apaga: cinco labaredas na fiacao de um canto da van, e o extintor nas maos. A que esta embaixo do jato encolhe na hora; as outras
// crescem.
import { TELA_FOGO } from '../../regras/numeros.js';
import { criaClima, tremula } from '../palco/clima.js';
import { criaSacudida, mola, pisca } from '../palco/palco.js';
import { criaAbelha } from './abelha.js';

// na imagem do bico: a mao, a boca dele e para onde ele aponta
const PUNHO = [1024, 669], BOCA = [839, 516], RETO = Math.atan2(BOCA[1] - PUNHO[1], BOCA[0] - PUNHO[0]);
const RAIO = TELA_FOGO.jato, PO = [.62, .60, .66], CREME = [1.25, 1.12, .95], BRASA = [2.6, 1.1, .25];
const fica = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sorteio = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }; // sempre o mesmo para o mesmo i

export const IMAGENS = prof => ['fogo/bico-' + prof, 'fogo/corpo-' + prof];
/** O fundo do lugar que pegou fogo. Quem busca antes e o elenco, assim que o fogo aparece. */
export const lugarDoFogo = onde => 'fogo/' + onde;

export async function criaFogo(palco, prof) {
  const { comp, gl } = palco, clima = criaClima(gl), sacudida = criaSacudida();
  const abelha = criaAbelha(comp);
  await comp.carrega(IMAGENS(prof));
  // molha: quanto o jato pega em cada chama. forca: a de cada chama. abre: quanto o jato ja saiu. cam: a van jogando o corpo
  const E = { molha: [0, 0, 0, 0, 0], forca: null, onde: null, abre: 0, cam: [0, 0] };

  function fundo(onde, pesos) {
    const nome = lugarDoFogo(onde);
    if (comp.tem(nome)) comp.fundo(nome, pesos);
    else { comp.tapa(.02, .012, .025); if (onde) comp.carrega(nome).catch(e => console.error(e)); }
  }
  // uma moita de fogo em cima do fio. Embaixo do jato ela se deita e some; solta, sobe e se estica
  function labareda(c, i, s, mundo) {
    const f = E.forca[i], m = E.molha[i];
    if (f < .015) return;
    const larg = (118 + 130 * f) * (1 + .35 * m), alto = (92 + 300 * f) * (1 - .48 * m) * (1 + .05 * Math.sin(s * 9 + i * 2));
    clima.labareda([c.x - larg / 2, c.y + 80 - alto, larg, alto], fica(.25 + f) * (1 - .3 * m), s, i * 1.7, mundo);
    if (f > .5) clima.labareda([c.x - larg * .72, c.y + 84 - alto * .6, larg * .8, alto * .6], f - .2, s, i * 1.7 + 4, mundo);
  }
  function chamas(L, s, mundo) {
    L.forEach((c, i) => {
      const k = E.forca[i] * tremula(s, i * 2);
      if (k > .02) clima.clarao(c.x, c.y - 10, 230 + 120 * k, [.42 * k, .15 * k, .032 * k], { mundo });
    });
    for (const i of [1, 3, 0, 2, 4]) labareda(L[i], i, s, mundo);
    // fagulhas subindo das que ardem
    for (let i = 0; i < 18; i++) {
      const c = L[i % 5], sobe = (s * (.35 + .4 * sorteio(i)) + sorteio(i + 9)) % 1;
      const x = c.x + 90 * (sorteio(i + 3) - .5) + 26 * Math.sin(s * 3 + i);
      if (c.f > .1) comp.aro(x, c.y - 40 - 330 * sobe, 1, 1, { cor: BRASA, opaco: (1 - sobe) * c.f, grosso: 3 });
    }
    // e o fio de fumaca de cada uma que apagou
    L.forEach((c, i) => {
      for (let k = 0; k < 5 && E.forca[i] < .05; k++) {
        const sobe = (s * .45 + k / 5 + sorteio(i)) % 1, x = c.x + 22 * sobe * Math.sin(s * 1.6 + i + k);
        clima.clarao(x, c.y + 60 - 170 * sobe, 26 + 44 * sobe, [.055, .05, .06].map(q => q * Math.sin(Math.PI * sobe)), { mundo });
      }
    });
  }
  // o po, da boca do bico ate onde a mira esta, e se espalhando la
  function jato([bx, by], J, cor, s, mundo) {
    const a = Math.atan2(J.y - by, J.x - bx), longe = Math.hypot(J.x - bx, J.y - by), comp1 = 14 + longe * (.25 + .9 * E.abre);
    clima.jato([bx - 14 * Math.cos(a), by - 14 * Math.sin(a)], a, comp1, 2.1 * RAIO * E.abre, cor, s, mundo);
    for (let i = 0; i < 7; i++) {
      const g = i * .9 + s * (1 + sorteio(i)), r = RAIO * (.35 + .5 * sorteio(i + 2)), x = J.x + Math.cos(g) * r;
      clima.clarao(x, J.y + 12 + Math.sin(g) * r * .6, 74 + 26 * Math.sin(s * 5 + i), cor.map(q => q * .34 * E.abre), { mundo });
    }
  }

  return {
    desenha(v, ev, vista, dt) {
      sacudida.leva(ev);
      const J = v.jato, onde = v.fogo?.onde, s = v.tique / 60, [Fu, Fw] = v.van.forca, mundo = sacudida.janela(vista.mundo, dt);
      if (!E.forca || E.onde !== onde) { E.onde = onde; E.forca = v.chamas.map(c => c.f); }
      E.abre = mola(E.abre, J.liga ? 1 : 0, J.liga ? 26 : 10, dt);
      E.cam[0] = mola(E.cam[0], -Fw * 9, 6, dt); E.cam[1] = mola(E.cam[1], Math.abs(Fu) * 4, 6, dt);
      v.chamas.forEach((c, i) => {
        const pega = J.liga && c.f > 0 && Math.hypot(J.x - c.x, J.y - c.y) <= RAIO;
        E.molha[i] = mola(E.molha[i], pega ? 1 : 0, 18, dt); E.forca[i] = mola(E.forca[i], c.f, 20, dt);
      });

      // a luz: a lampada da maca, a policia dos dois lados, a de fora e o proprio fogo
      const arde = v.chamas.reduce((t, c) => t + c.f, 0) / v.chamas.length * tremula(s), maca = v.apagao ? 0 : v.luz.maca;
      const pol = v.policia.brilho, pis = pisca(v.tique);
      const pesos = [.85 * maca, .42 + 1.05 * pol * pis, .42 + 1.05 * pol * (1 - pis), 1.05 - .35 * v.ceu, .10 + 1.7 * arde];
      comp.comeca(palco.hdr, { ...vista, mundo }, E.cam); fundo(onde, pesos);
      // a fumaca vai atras e na frente das chamas: elas continuam se vendo, mesmo com a van tomada
      const fumaca = v.fumaca ?? 0, ar = {
        mundo, luz: [.05 + .05 * maca, .04 + .035 * maca, .06 + .05 * maca], foco: [.8 * arde, .30 * arde, .07 * arde], onde: [640, 420]
      };
      clima.fumaca(fumaca * .8, s, ar); chamas(v.chamas, s, mundo);

      // a mao acompanha a mira sem sair da tela, e o bico aponta para onde o jato vai bater
      const mx = Math.min(1215, PUNHO[0] + (J.x - 640) * (J.x > 640 ? .58 : .30)),
        my = PUNHO[1] + (J.y - 410) * .20 + 3 * Math.sin(s * 2) + 2 * E.abre * Math.sin(s * 83),
        gira = fica(Math.atan2(J.y - my, J.x - mx) - RETO, -.8, 1.05), c = Math.cos(gira), z = Math.sin(gira),
        vx = BOCA[0] - PUNHO[0], vy = BOCA[1] - PUNHO[1], boca = [mx + c * vx - z * vy, my + z * vx + c * vy];
      if (E.abre > .03) jato(boca, J, PO.map((q, i) => q * (.35 + .5 * maca + .8 * arde * [1, .6, .35][i])), s, mundo);
      // sem jato, um aro mostra onde ele vai bater
      if (E.abre < .5) comp.aro(J.x, J.y, RAIO, RAIO * .8, { cor: CREME, opaco: .45 * (1 - E.abre), grosso: 3 });
      comp.camada('fogo/bico-' + prof, { pesos, pivo: PUNHO, anda: [mx - PUNHO[0], my - PUNHO[1]], m: [c, z, -z, c] });
      const corpo = [(J.x - 640) * .03 + .45 * E.cam[0] - 30, 16 + 4 * Math.sin(s * 1.6) + 1.5 * E.abre * Math.sin(s * 71)];
      comp.camada('fogo/corpo-' + prof, { pesos, quadro: J.liga ? 1 : 0, anda: corpo });
      abelha.desenha(v, 'fogo', { anda: corpo }, pesos, mundo);
      clima.fumaca(fumaca * .45, s + 40, ar);
      return { mundo, escuro: .2 + .3 * (1 - maca) };
    },
  };
}
