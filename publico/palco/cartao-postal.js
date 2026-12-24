// A van do bando por fora, na rua de verdade, vista de onde se quiser: e o fundo da sala e o do fim da fuga.
import { pisca } from './palco.js';

// quantos pixels vale um metro numa pessoa em tamanho natural
const ALTURA = 154;
export async function criaCartaoPostal(palco) {
  const rua = await palco.rua(), { comp } = palco;
  const RUA = {
    z: 3000, x: 0, v: 0, pista: [-8.9, 3.6], curvas: [], coisas: [], placas: [], carros: [], viaturas: [],
    caminhao: null, beco: null, posto: null
  };
  return {
    // o: { t, ceu, brilho, olho: [x, altura, z], giro, arfa, lente, rua: o que ha na rua, gente: [{ prof, x, z, vira,
    // quadro, luz: pesos }] }. z a partir da van
    desenha(vista, o, dt) {
      const L = palco.hdr.w / 1280, luz = pisca(o.t * 60), z0 = RUA.z,
        em = l => l?.map(k => ({ ...k, z: z0 + k.z })),
        v = {
          tique: o.t * 60, ceu: o.ceu, luz: { farol: 0 }, policia: { brilho: o.brilho },
          rua: {
            ...RUA, ...o.rua, van: o.rua.van && { ...o.rua.van, z: z0 + o.rua.van.z },
            viaturas: em(o.rua.viaturas) ?? [], carros: em(o.rua.carros) ?? [],
            posto: o.rua.posto && { z: z0 + o.rua.posto.z, falta: 0 }
          }
        };
      rua.escala = palco.qualidade.rua;
      rua.desenha(v, {
        mundo: vista.mundo, espelho: null, corpo: { giro: o.giro, arfa: o.arfa, rola: 0 },
        livre: { olho: [o.olho[0], o.olho[1], z0 + o.olho[2]], lente: o.lente },
        sombras: o.gente?.map(g => [g.x, z0 + g.z, 1.15, .75]), pisca: luz, dt
      }, vista.tela[2] * L, vista.tela[3] * L);
      comp.comeca(palco.hdr, vista); rua.cola();
      for (const g of o.gente ?? []) {
        const [x, y, k] = rua.naTela([g.x, 0, z0 + g.z]), e = k / ALTURA;
        g.tela = [x, y, e];
        const img = comp.imagem('van/' + g.prof);
        if (!img) continue;
        comp.camada('van/' + g.prof, {
          pesos: g.luz, quadro: Math.max(0, img.nomes.indexOf(g.quadro)), pivo: [640, 550],
          anda: [x - 640, y - 550], escala: e,
          m: [g.vira ?? 1, 0, 0, 1 + .005 * Math.sin(o.t * 2.3 + g.x)]
        });
      }
      return {};
    },
  };
}
