// A mesma cirurgia, com cada pessoa na sua casa: dois robôs em navegadores de mentira, com o servidor e a rede de verdade no meio.
import { criaRede } from '../../publico/rede.js';
import { PINCA, COSTURA } from '../../regras/numeros.js';
import { naVista } from '../../regras/bala.js';
import { sorteio } from '../../regras/sorteio.js';
import { internet, guardaDeMentira } from './linha.js';
import { criaCompanheiro, POR_SEGUNDO } from '../../publico/companheiro/companheiro.js';

const SOLTAS = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 500] }, QUADROS = 60 / POR_SEGUNDO;
const endereco = { origin: 'http://jogo.test', hostname: 'jogo.test', host: 'jogo.test', protocol: 'http:' };

/** O que a tela de quem opera mostrava quando feriu explica a ferida? A lâmina fora da linha, a ponta na borda, a agulha longe da marca. */
function explica(por, F, ultimos) {
  const maior = k => Math.max(...ultimos.map(x => x[k]));
  if (por === 'riscou' || por === 'arrastou') return maior('desvio') > 0.65; // com a van virando, o desvio cresce até 0,35 entre um quadro e outro
  if (por === 'furou') return Math.min(...F.pontos.filter(q => !q.feito).map(q => naVista(F.pinca.u - q.u, F.pinca.w - q.w))) > COSTURA.acerta - 0.03;
  return maior('raio') > PINCA.borda - 0.03;
}

/** atraso: segundos para cada lado. varia: quanto a rede treme. mexe(partida): prepara a rua. Para quando a ferida fecha. */
export function operaDeLonge({ semente = 1, habilidade = 0.85, atraso = 0, varia = 0, ate = 150, mexe = () => {}, olha } = {}) {
  const net = internet({ atraso, varia, semente }), rnd = sorteio(semente + 7919);
  const redes = [0, 1].map(() => criaRede({ Soquete: net.Soquete, guarda: guardaDeMentira(), relogio: net.relogio, agora: () => net.agora, endereco }));
  redes[0].entra(); net.passa(0.5 + 4 * atraso); redes[1].entra(redes[0].sala.codigo); net.passa(0.5 + 4 * atraso);
  redes.forEach(r => r.pronto({ mic: false })); net.passa(0.2 + 2 * atraso); redes[0].comeca();
  const lados = redes.map((r, i) => ({ r, robo: criaCompanheiro({ lugar: i, habilidade, semente: semente * 31 + i + 1 }), teclas: { ...SOLTAS }, ev: [] })); let p = null, n = 0, ar = [], ultimos = [];
  const conta = { pegou: 0, salva: 0, caiu: 0, espetada: 0, riscou: 0, furou: 0, doNada: 0 };
  const quadro = agora => {
    p ??= net.salas.espia(redes[0].sala.codigo); if (!p) return; if (!n) mexe(p);
    const olhou = n++ % QUADROS === 0, t = agora / 1000;
    for (const f of ar.filter(x => x.em <= t)) { const outro = lados[1 - f.de]; if (rnd() < 0.95) outro.robo.ouve({ ...f.f, demorou: t - f.disse }); } ar = ar.filter(x => x.em > t);
    lados.forEach((l, i) => {
      const q = l.r.quadro(agora, l.teclas); if (!q) return;
      if (q.v.ferida && q.v.eu.manda) {
        const F = q.v.ferida; ultimos = [...ultimos.slice(-3), { desvio: F.corte.desvio, raio: Math.hypot(F.pinca.u, F.pinca.w) }];
        for (const e of q.ev) {
          if (e.e === 'escapou' || e.e === 'espetada' && ['puxou', 'encostou'].includes(e.por)) conta.caiu++; if (e.e in conta) conta[e.e]++;
          if (e.e === 'espetada') { const por = e.por === 'arrastou' ? 'riscou' : e.por; if (por in conta) conta[por]++; if (e.por !== 'tranco' && !explica(e.por, F, ultimos)) conta.doNada++; }
        }
      }
      l.ev.push(...q.ev); olha?.(p, i, q);
      if (!olhou) return;
      const d = l.robo.ve(q.v, l.ev); l.ev = []; l.teclas = d.teclas;
      for (const a of d.acoes) l.r.acao(a);
      for (const f of d.falas) ar.push({ de: i, disse: t, em: t + 1 + 0.35 * (2 * rnd() - 1) + 2 * atraso, f });
    });
  };
  while (p?.ferida.parte !== 'pronta' && n < ate * 60) net.passa(0.5, quadro);
  return { ...conta, fechou: p?.ferida.parte === 'pronta', tempo: n / 60 };
}
