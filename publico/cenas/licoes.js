// O que cada funcao ensina na primeira vez: um mouse ao lado de cada mao, as teclas embaixo. Cada dica some depois de usada
// duas vezes. Quem obedecer tem de conseguir: se a acao nao vale naquele momento, a dica nao aparece.
import { ANEL, BALA, BECO, CAMINHAO, FOGO, GENTE, LUGARES, PASSO, PINCA, SANGUE, VAN } from '../../regras/numeros.js';
import { feridaParaTela } from '../../regras/bala.js';
import { ondeCaroco } from '../palco/pele.js';
import { criaDicas, juntoDaBala, LADOS, mouse, ou, porque, PORQUES, segure, seta, tecla } from '../dicas.js';
import { naVan } from './van.js';

const E = 'e', D = 'd',
  // junto do volante, embaixo do velocimetro. Em cima da rua taparia os carros de perto
  VOLANTE = [600, 678], TOPO = [640, 60], GAZE = [330, 652], EMBAIXO = [640, 676], SAIDA = [130, 684], PAINEL = [1030, 655];
const manda = v => v.eu.manda, so = v => !!v.missao?.solo, alguem = (v, func) => v.outros.some(o => o.func === func), usa = e => (v, t, ev) => ev.some(x => x.e === e),
  livre = v => !alguem(v, 'caixinha') && !alguem(v, 'porta'), daBala = v => v.ferida.bala,
  caixinhaNaMao = v => [v.eu, ...v.outros].some(p => p.naMao === 'caixinha') || !!v.chao;
// o manual so ajuda com alguem na caixinha, e basta um lendo. Sozinho, o companheiro le
const comPar = v => !so(v) && v.etapa === 'bipe' && alguem(v, 'caixinha') && !v.outros.some(o => o.manual);
const carroNaFrente = (v, m) => v.rua?.carros.some(c => Math.abs(c.x - v.rua.x) < 1.6 && c.z > v.rua.z && c.z - v.rua.z < m);
// a boca do beco, ate a van passar dela
const boca = (v, m) => v.rua?.coisas.find(k => k.tipo === 'boca' && k.z + k.comp > v.rua.z && k.z - v.rua.z < m);
// a viatura que vai bater agora, e se a rua aqui esta sem poste
const vem = v => v.rua?.viaturas.find(c => c.prepara > .05 && !c.fora), noEscuro = (v, m) => !!v.rua?.apagados?.some(a => a.z < v.rua.z + m && a.z + a.comp > v.rua.z + 15);
// ---------- grudar: de onde vem o caminhao, por que ainda nao da, e o que pedir a quem dirige ----------
const doLado = v => v.porta.caminhao, comEla = v => v.eu.naMao === 'caixinha' && !v.porta.lataria, noVaoDaPorta = v => !!doLado(v) && doLado(v).chapa[0] > 200 && doLado(v).chapa[0] < 1140;
const naChapa = v => { const [x, y, l, a] = doLado(v).chapa, [dx, dy] = v.porta.dedo; return Math.abs(dx - x) < l && Math.abs(dy - y) < a; };
const sobreAChapa = v => { const [x, y, , a] = doLado(v).chapa; return [Math.max(340, Math.min(940, x)), y - a - 48]; };
const peca = (v, letra, texto) => so(v) ? `${tecla(letra)} peça: ${texto}` : `grite: ${texto}!`;
const porQueNao = v => { const { folga, alinha } = doLado(v); return folga > CAMINHAO.folga ? `longe demais. ${peca(v, 'D', 'mais perto')}` : alinha > 0 ? `está na frente. ${peca(v, 'W', 'acelera')}` : `ficou para trás. ${peca(v, 'S', 'freia')}`; };
const deOndeVem = v => !doLado(v) ? 'outro caminhão já vem' : doLado(v).alinha > 0 ? `${seta('esquerda')} o caminhão está a ${Math.round(doLado(v).alinha)} m${so(v) && doLado(v).alinha > 9 ? ` ${tecla('W')} peça: acelera` : ''}` : `o caminhão ficou para trás ${seta('direita')}`;
// quem dirige leva a van para a vaga do lado dele
const grudando = v => manda(v) && !!v.rua?.caminhao && !v.rua.caminhao.grudado && caixinhaNaMao(v), encosta = v => {
  const { alinha, folga, alcanca } = v.rua.caminhao;
  return alcanca ? 'aí: fique do lado dele' : alinha > 9 ? `${tecla('↑')} alcance o caminhão: ${Math.round(alinha)} m` : alinha < -4 ? `${tecla('↓')} espere o caminhão`
    : folga > CAMINHAO.folga ? `${tecla('→')} encoste no caminhão` : alinha > 0 ? `${tecla('↑')} mais um pouco à frente` : `${tecla('↓')} mais um pouco para trás`;
};

// ---------- a ferida: cortar, tirar, costurar ----------
const parte = (v, qual) => v.ferida?.parte === qual, limpa = v => v.ferida.sangue < SANGUE.cobre && v.ferida.mao !== 'aperta', mao = v => v.ferida.pinca.fora <= 0 && !v.ferida.pinca.levantada,
  solta = v => manda(v) && !!daBala(v) && !daBala(v).presa, aVista = v => solta(v) && !daBala(v).embaixo && !daBala(v).coberta,
  naMao = v => manda(v) && !!daBala(v)?.presa && daBala(v).sobe < PINCA.salva, 
  // a bala andou porque a van mexeu com ela, e nao porque escorregou de volta sozinha
  andou = v => !!daBala(v) && (v.ferida.anel.dentro || Math.hypot(...v.van.forca) > BALA.atrito),
  noAnel = ({ u, w }) => Math.hypot(u - ANEL.u, w - ANEL.w) < ANEL.r;
const acima = ([x, y], quanto) => [x, y - quanto];
/** Onde o corte parou, que e onde a marca pulsa. */
const marca = ({ ferida: { corte: { linha, feito } } }) => {
  const k = Math.max(0, Math.min(1, feito)) * (linha.length - 1), i = Math.min(linha.length - 2, Math.floor(k)), [a, b] = [linha[i], linha[i + 1]];
  return feridaParaTela([a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)]);
};
const ponto = v => { const p = v.ferida.pontos.find(p => p.feito < 1) ?? v.ferida.pontos[0]; return feridaParaTela([p.u, p.w]); };
// de que lado do circulo ela esta: debaixo da pele, ou parada na abertura longe dele, de onde so a van tira. null: esta no circulo, ou ainda rola
const ladoDela = (() => {
  let antes = null, desde = 0;
  return v => {
    const b = daBala(v); if (!b || b.presa || v.ferida.anel.dentro) return antes = null;
    if (b.embaixo) return b.embaixo;
    if (!antes || v.tique < desde || Math.hypot(b.u - antes.u, b.w - antes.w) > .03) { antes = { u: b.u, w: b.w }; desde = v.tique; }
    if ((v.tique - desde) * PASSO < 1.2) return null;
    const u = b.u - ANEL.u, w = b.w - ANEL.w; return Math.abs(w) > Math.abs(u) ? w < 0 ? 'fundo' : 'perto' : u < 0 ? 'esquerda' : 'direita';
  };
})();
// ao lado dela, do lado de fora, para nao tapar a ferida
const noCaroco = v => {
  const { embaixo, u, w, giro } = daBala(v), [x, y] = embaixo ? ondeCaroco({ u, w, giro }) : feridaParaTela([u, w]); // onde esta desenhada
  return { fundo: [x, y - 66], perto: [x, Math.min(672, y + 58)], esquerda: [Math.max(304, x - 150), y - 50], direita: [x + 150, y - 50] }[ladoDela(v)];
};
const lados = Object.entries(LADOS);
// Sem folga de velocidade a bala nao anda: quase parada nao ha o que frear, e no maximo nao ha o que acelerar. Ai a dica pede antes
// o contrario, e so volta atras quando ja da para obedecer
const folga = (de, ate) => {
    let falta = false;
    return ({ van }) => (falta = de < ate ? van.v < (falta ? ate : de) : van.v > (falta ? ate : de));
  },
  semFolga = { fundo: folga(6, 13), perto: folga(VAN.vMax - 1, VAN.vMax - 7) }, aprendendo = (v, t, sabe) => !sabe('pega');
// A acelerada que leva a bala de volta para o fundo: sem saber disto, a dupla freia e acelera sem parar, e ela nunca chega. Nao
// conta no canto de onde ela parte, de onde nao ha para onde voltar, nem quando a propria dica pede para acelerar
const recua = v => solta(v) && v.van.forca[1] < -BALA.atrito && daBala(v).w > BALA.inicio[1] + .1 && daBala(v).w < .5
  && !semFolga.fundo(v);

// [id, quando aparece, onde, o que diz, quando conta como usada, jeito]. t: as teclas; ev: os eventos do quadro; sabe(id): ja
// aprendeu; nunca: ainda nao usou nenhuma vez. No mesmo lugar, vale a primeira da lista que couber.
// jeito: firme, segundos fazendo para contar; vezes; passa(v), conta quando deixa de valer com isto verdadeiro; solta, sem fundo;
// pisca e sempre, sim, nao ou uma conta
const DA_FERIDA = [
  ['corta', v => manda(v) && parte(v, 'corte') && !v.ferida.corte.cortando && mao(v) && limpa(v) && v.ferida.corte.feito < 1, v => acima(marca(v), 70), `${mouse(D)} ${segure('corte pela linha')}`, v => !!v.ferida?.corte?.cortando, { firme: 1 }],
  ['sobe', v => naMao(v) && noAnel(v.ferida.pinca), TOPO, 'fique no círculo até ela sair', usa('salva')],
  ['volta', v => naMao(v) && !noAnel(v.ferida.pinca), TOPO, 'a van puxa: volte para o círculo', null, { pisca: true, passa: v => !!daBala(v)?.presa && noAnel(v.ferida.pinca) }],
  // sem a luz da maca quase nao se ve a ferida. Quem dirige pode emprestar, e fica ele sem ver
  ['luz', v => manda(v) && v.luz.maca < .3 && !v.apagao && v.ferida.parte !== 'pronta' && !v.ferida.corte.cortando, TOPO, `${tecla('F')} peça a luz`, (v, t, ev) => ev.some(e => e.e === 'fala' && e.o === 'luz' && e.de === v.eu.lugar)],
  // em cima do lencol: na ferida, a dica taparia o circulo
  ['pega', v => aVista(v) && v.ferida.anel.dentro && mao(v), [640, 376], `${mouse(D)} ${segure('pegue agora!')}`, usa('pegou'), { pisca: true }],
  ['espera', v => aVista(v) && !v.ferida.anel.dentro && !ladoDela(v), [640, 640], 'espere ela rolar para dentro do círculo', usa('pegou')],
  ['costura', v => manda(v) && parte(v, 'costura') && mao(v) && limpa(v) && !v.ferida.pinca.fechada, v => acima(ponto(v), 66), `${mouse(D)} clique em cada marca`, usa('ponto'), { vezes: 3 }],
  // com alguem ajudando, a gaze e dessa pessoa: o botao esquerdo de quem opera nao faz nada
  ['gaze', v => ['corte', 'bala', 'costura'].includes(v.ferida.parte) && (manda(v) ? !v.ferida.ajuda && !limpa(v) || v.ferida.sangue > SANGUE.cobre * .8 && !v.ferida.ajuda : v.ferida.sangue > .2), GAZE,
    v => `${mouse(E)} ${segure('limpe o sangue')}`, (v, t) => t.esq, { firme: .5, pisca: v => v.ferida.sangue > SANGUE.cobre }],
  ['espaco', (v, sabe) => manda(v) && (parte(v, 'costura') && v.ferida.pontos.some(p => p.feito >= 1) || parte(v, 'bala') && sabe('pega')), EMBAIXO, `${tecla('Espaço')} segura no tranco`, (v, t) => t.segura]
];
// quem joga sozinho troca de personagem com 1, 2 e 3, de qualquer lugar. A dica fica embaixo dos retratos
const DE_QUEM_JOGA_SO = [
  ['troca', (v, sabe, t, m) => so(v) && v.missao.tempo > 12 && !v.eu.manual && !m && v.eu.naMao !== 'caixinha', v => v.bipe || v.eu.func === 'porta' ? [386, 176] : [226, 156], `${tecla('1')}${tecla('2')}${tecla('3')} troca de personagem`, null, { some: 14 }]
];
const LICOES = {
  volante: [
    // bateram: a resposta certa depende de quem vem e de que lado
    ['joga', v => manda(v) && !v.rua.beco && !!vem(v)?.lado && vem(v).tipo !== 'camburao', v => [vem(v).lado < 0 ? 330 : 950, 470], v => `${vem(v).lado < 0 ? tecla('←') : ''}<span>jogue a van nela</span>${vem(v).lado < 0 ? '' : tecla('→')}`, usa('jogou'), { pisca: true }],
    ['breca', v => manda(v) && !v.rua.beco && !!vem(v)?.lado && vem(v).tipo === 'camburao', v => [vem(v).lado < 0 ? 330 : 950, 470], `${tecla('↓')} freie: este não sai do lugar`, usa('desviou'), { pisca: true }],
    ['escapa', v => manda(v) && !v.rua.beco && !!vem(v) && !vem(v).lado, VOLANTE, `${ou(['←', '→'])} mude de faixa: vem por trás`, usa('desviou'), { pisca: true }],
    [
      'beco', v => manda(v) && v.rua.viaturas.length > 0 && !!boca(v, 60), VOLANTE,
      // rapido demais raspa na quina; da faixa do meio nao alcanca; e virar antes da hora sobe na calcada
      v => v.rua.v > BECO.vEntra
        ? `${tecla('↓')} freie: beco à direita`
        : v.rua.x < BECO.faixa
          ? `${tecla('→')} venha: beco à direita`
          : boca(v, 9) ? `${tecla('→')} entre no beco!` : 'beco à direita: prepare',
      (v, t, ev) => ev.some(e => e.e === 'beco' && e.entrou), { pisca: true }
    ],
    [
      'reta', v => manda(v) && v.painel.choque > 0, VOLANTE, 'mantenha a van reta',
      (v, t, ev) => ev.some(e => e.e === 'choque' && e.ok), { pisca: true }
    ],
    ['encosta', grudando, VOLANTE, encosta, v => !!v.rua?.caminhao?.alcanca, { sempre: true }],
    ['vira', manda, VOLANTE, (v, nunca) => `${nunca ? ou(['←', '→'], ['A', 'D']) : ou(['←', '→'])} vira`, (v, t) => t.dir !== 0],
    [
      'freia', (v, sabe) => manda(v) && sabe('vira'), VOLANTE,
      (v, nunca) => nunca
        ? `${ou('↓', 'S')} freia ${ou('↑', 'W')} acelera` : `${tecla('↓')} freia ${tecla('↑')} acelera`,
      (v, t) => t.acel !== 0
    ],
    ['junto', v => !manda(v), VOLANTE, 'se quem dirige sair, você assume', manda],
    // com tres, quem le e quem esta solto
    ['manual', v => manda(v) && comPar(v) && v.outros.length < 2, VOLANTE, `${tecla('M')} abre o manual`, v => v.eu.manual],
    // uma bateria so: no trecho sem poste o farol e de quem dirige; no aceso, a luz ajuda quem opera
    ['farol', v => manda(v) && !vem(v) && !v.apagao && !v.rua.beco && v.ceu > .5 && v.painel.bateria === 'maca' && noEscuro(v, 45), PAINEL, `${tecla('F')} acende o farol e apaga a maca`, usa('bateria'), { pisca: true }],
    ['devolve', v => manda(v) && !vem(v) && !v.apagao && !v.rua.beco && v.painel.bateria === 'farol' && !noEscuro(v, 90) && alguem(v, 'cirurgia'), PAINEL, `${tecla('F')} devolve a luz para a maca`, usa('bateria')],
    [
      'escuro', v => manda(v) && !!v.rua.beco && v.luz.farol > .5, PAINEL, `${tecla('F')} apague o farol`,
      v => v.rua?.beco?.escuro > .5, { pisca: true }
    ],
    ['seta', v => manda(v) && !vem(v) && !so(v) && !!boca(v, 95), PAINEL, `${tecla('Z')}${tecla('X')} seta: avisa lá atrás`, usa('seta')],
    [
      'sirene', (v, sabe) => manda(v) && !vem(v) && sabe('freia') && !v.painel.sirene && carroNaFrente(v, 26), PAINEL,
      `${tecla('G')} sirene: abre caminho`, usa('sirene')
    ],
    [
      'sai', (v, sabe) => manda(v) && sabe('freia') && v.eu.cansaco > .8, [192, 662],
      v => v.eu.junto === null ? 'mão cansada: peça para trocar' : `${tecla('E')} passa o volante`, v => v.eu.func !== 'volante'
    ],
  ],
  cirurgia: [
    // quem opera nao dirige: pede. A seta aponta para onde a bala vem. Sozinho, pede pela tecla
    ...lados.map(([lado, { teclas, pede, antes, so: tecladas, vai }]) => [
      'pede-' + lado, v => solta(v) && ladoDela(v) === lado && alguem(v, 'volante'), noCaroco,
      v => juntoDaBala(so(v) ? `${tecla(teclas[0])} ${tecladas}` : semFolga[lado]?.(v) ? antes : pede, vai), null, { solta: true, passa: andou }
    ]),
    ...DA_FERIDA,
    ['manual', comPar, TOPO, `${tecla('M')} abre o manual`, v => v.eu.manual],
    ['larga', v => v.ferida.fechada || parte(v, 'pronta'), SAIDA, `${tecla('E')} sai`, v => v.eu.func !== 'cirurgia', { sempre: v => v.etapaT > 3 }],
  ],
  // os dois lados numa tela so: a rua a esquerda, a ferida a direita. Quem joga sozinho dirige nas letras e opera no mouse
  treino: [
    ['traz-reto', v => !!v.ferida && (parte(v, 'corte') && v.ferida.corte.cortando || parte(v, 'costura')), VOLANTE, 'mantenha a van reta', null, { passa: v => parte(v, 'bala') || parte(v, 'pronta') }],
    [
      'traz-embalo', v => solta(v) && ladoDela(v) === 'fundo' && semFolga.fundo(v), VOLANTE,
      `${ou('W', '↑')} embale, depois freie`, null, { sempre: aprendendo }
    ],
    [
      'traz-folga', v => solta(v) && ladoDela(v) === 'perto' && semFolga.perto(v), VOLANTE,
      `${ou('S', '↓')} freie, depois acelere`, null, { sempre: aprendendo }
    ],
    ...lados.map(([lado, { teclas, faz }]) => [
      'traz-' + lado, v => solta(v) && ladoDela(v) === lado, VOLANTE, `${ou(...teclas)} ${faz}`, null,
      { pisca: true, passa: andou, sempre: aprendendo }
    ]),
    [
      'desvia', v => manda(v) && carroNaFrente(v, 55), VOLANTE, `${ou(['A', 'D'], ['←', '→'])} desvie`,
      (v, t, ev, vista) => vista && t.dir !== 0
    ],
    ...DA_FERIDA,
  ],
  van: [
    [
      'anda', v => v.eu.caido <= 0 && !v.eu.fazendo, v => [naVan(v.eu.x)[0], 655],
      `${tecla('A')}${tecla('D')} anda`, (v, t) => t.anda !== 0, { firme: .5 }
    ],
    ['segura', (v, sabe) => sabe('anda'), [640, 672], `${tecla('Espaço')} segura no tranco`, (v, t) => t.segura],
    ['extintor', v => !!v.fogo && v.eu.naMao !== 'extintor' && !v.outros.some(o => o.naMao === 'extintor' || o.func === 'fogo'), TOPO, 'fogo na van: pegue o extintor', v => v.eu.naMao === 'extintor', { pisca: true, sempre: true }],
    ['apaga', v => !!v.fogo && v.eu.naMao === 'extintor', TOPO, 'leve o extintor até o fogo', v => v.eu.func === 'fogo', { pisca: true }],
    ['manual', v => comPar(v) && v.eu.naMao !== 'caixinha', TOPO, `${tecla('M')} abre o manual`, v => v.eu.manual],
    ['cala', v => v.etapa === 'bipe' && !!v.bipe && livre(v) && !caixinhaNaMao(v), TOPO, 'siga o bipe: procure nas lupas', usa('achou')],
    ['leva', v => v.eu.naMao === 'caixinha', TOPO, v => Math.abs(v.eu.x - LUGARES.porta) < GENTE.alcance ? `${tecla('E')} abre a porta do lado` : v.eu.x > LUGARES.porta ? `${seta('esquerda')} leve até a porta do lado` : `leve até a porta do lado ${seta('direita')}`, v => v.eu.func === 'porta', { sempre: true }],
    [
      'janela', (v, sabe) => sabe('segura') && Math.abs(v.eu.x - LUGARES.parede) < GENTE.alcance && !v.eu.frente && v.barulho.total <= .5, [1000, 672],
      v => `${tecla('V')} ${v.van.janela ? 'fecha' : 'abre'} a janelinha`, usa('janela')
    ],
  ],
  arma: [
    ['atira', v => v.arma.canos > 0, [640, 664], `${mouse(E)} atira`, usa('tiro')],
    ['pneu', (v, sabe) => sabe('atira') && v.rua.viaturas.some(c => !c.fora), TOPO, 'no pneu, um tiro basta', (v, t, ev) => ev.some(e => e.e === 'acertou' && e.roda), { some: 8 }],
    ['espaco', (v, sabe) => sabe('atira'), [640, 676], `${tecla('Espaço')} segura no tranco`, (v, t) => t.segura, { some: 10 }],
    ['larga', v => !v.rua.viaturas.length, SAIDA, `${tecla('E')} sai`, v => v.eu.func !== 'arma'],
  ],
  fogo: [
    ['jato', () => true, [640, 664], `${mouse(E)} ${segure('varra as chamas')}`, (v, t) => t.esq, { firme: FOGO.some }],
  ],
  caixinha: [
    ['pergunta', v => so(v) && manda(v), [1060, 560], `${mouse(D)} pergunta o número`, (v, t, ev) => ev.some(e => e.e === 'fala' && e.o === 'numero')],
    ['descreve', v => !so(v) && v.caixa.dentes < 1, [1060, 262], 'descreva os desenhos', usa('clac')],
    ['aperta', manda, [1060, 640], v => `${mouse(E)} ${so(v) ? 'aperta, do menor para o maior' : 'aperta o botão'}`, usa('clac')],
    ['firma', (v, sabe) => manda(v) && sabe('aperta'), [640, 676], `${tecla('Espaço')} segura no tranco`, (v, t) => t.segura],
  ],
  manual: [
    ['responde', so, [640, 686], 'clique no desenho que ele disser', (v, t, ev) => ev.some(e => e.e === 'fala' && e.o === 'numero' && e.de === v.eu.lugar)],
    ['guarda', () => true, [1130, 672], `${tecla('M')} guarda`, v => !v.eu.manual],
    ['menor', v => !so(v) && v.eu.func === null, [640, 686], 'leia em voz alta', v => !v.eu.manual]
  ],
  porta: [
    ['alca', v => !v.porta.alca, [190, 662], `${mouse(E)} ${segure('segura na alça')}`, (v, t) => t.esq, { firme: .6 }],
    // enquanto nao alcanca, o texto diz o motivo; quando alcanca, o que fazer. Fica junto da chapa, que e para onde se olha
    ['espera', v => comEla(v) && !noVaoDaPorta(v), v => !doLado(v) ? TOPO : doLado(v).alinha > 0 ? [440, 330] : [940, 330], deOndeVem, () => false, { sempre: true }],
    ['longe', v => comEla(v) && noVaoDaPorta(v) && !doLado(v).alcanca, sobreAChapa, porQueNao, () => false, { sempre: true }],
    ['mira', v => manda(v) && comEla(v) && noVaoDaPorta(v) && doLado(v).alcanca && !naChapa(v), sobreAChapa, 'mire na chapa', usa('grudou'), { sempre: true }],
    ['estica', v => manda(v) && comEla(v) && noVaoDaPorta(v) && doLado(v).alcanca && naChapa(v), sobreAChapa, `${mouse(D)} ${segure('estique até grudar')}`, usa('grudou'), { sempre: true, pisca: true }],
    [
      'arranca', v => manda(v) && v.porta.lataria, [1010, 580], `${mouse(D)} ${segure('arranca da lataria')}`,
      usa('arrancou'), { sempre: true, pisca: true }
    ],
  ],
  massagem: [
    [
      'bate', v => !v.massagem.pas, [300, 652], `${mouse(E)} bata quando fechar`,
      (v, t, ev) => ev.some(e => e.e === 'massagem' && e.boa), { vezes: 6 }
    ],
    [
      'choque', v => v.massagem.pas && v.massagem.carga < 1, [960, 652],
      `${mouse(D)} ${segure('carrega o choque')}`, usa('choque'), { sempre: true }
    ],
    ['solta', v => v.massagem.pas && v.massagem.carga >= 1, [960, 652], `${mouse(D)} solte!`, usa('choque'), { sempre: true, pisca: true }],
    [
      'reveza', v => !so(v) && v.massagem.cansada && !v.massagem.pas && v.outros.some(o => !o.func), TOPO, 'peça para revezar',
      v => !v.massagem?.cansada
    ],
  ],
};
for (const lugar in LICOES) if (lugar !== 'treino') LICOES[lugar].push(...DE_QUEM_JOGA_SO);
// por que deu errado: uma dica por motivo, no alto, na frente das outras
for (const lugar of ['cirurgia', 'treino'])
  LICOES[lugar].unshift(...Object.entries(PORQUES).map(([qual, texto]) => [qual, (v, sabe, t, m) => m === qual, TOPO, texto]));
export { LICOES };

const vale = (x, ...a) => typeof x === 'function' ? x(...a) : x;
// para: leva um ponto da cena para a tela; no treino cada metade mostra um pedaco dela
export function criaLicoes(capa, { para = p => p } = {}) {
  const dicas = criaDicas(capa); let onde = null, contas = new Map(), motivo = null, recuava = false, era = null;
  // verdadeiro no instante em que a dica conta como usada: na hora, depois de `vezes`, ou depois de segurar por `firme` segundos.
  // Quem segue segurando ja entendeu: conta de novo 3 s depois
  function usou(c, sim, { firme, vezes = 1 }, dt) {
    if (firme) { const antes = c.t; c.t = sim ? c.t + dt : 0; return [firme, firme + 3].some(t => antes < t && c.t >= t); }
    const subiu = sim && !c.era; c.era = sim;
    if (subiu && ++c.n >= vezes) { c.n = 0; return true; }
    return false;
  }
  return {
    dicas,
    // lugar: que cena esta na tela, ou null na passagem de uma para outra. aberto: nenhum cartao por cima. frase: ate que altura
    // vai o que esta escrito no alto, ou 0. parando: ninguem dirige, e o aviso disso esta no alto
    quadro(v, ev, lugar, teclas, aberto, dt, frase = 0, parando = false) {
      const agora = lugar && v.eu.manual ? 'manual' : lugar, { sabe } = dicas;
      // trocou de personagem: conta a troca, e nada mais, que o resto e de outra pessoa
      if (era && era !== v.eu.prof && so(v) && contas.get('troca')?.vista) dicas.usou('troca');
      // sair do lugar conta para "troque de lugar" e as parecidas
      if (agora !== onde || era !== v.eu.prof) {
        if (era === v.eu.prof) for (const [id, , , , usada] of LICOES[onde] ?? []) if (contas.get(id)?.vista && usada?.(v, teclas, ev, true)) dicas.usou(id);
        dicas.limpa(); contas = new Map(); motivo = null; onde = agora; era = v.eu.prof;
      }
      if (!onde || lugar !== (v.eu.func ?? 'van')) return;
      const caiu = porque(ev), recuou = !!v.ferida && recua(v), postas = [];
      if (caiu || recuou && !recuava && !motivo) motivo = { qual: caiu ?? 'acelerou', t: 0 };
      else if (motivo && ((motivo.t += dt) > 2.6 || v.ferida?.bala?.presa)) motivo = null;
      recuava = recuou;
      for (const [id, quando, pos, texto, usada, op = {}] of LICOES[onde] ?? []) {
        let c = contas.get(id);
        if (!c) contas.set(id, c = { t: 0, n: 0, era: false, vista: 0, total: 0, y: 0, dizia: null });
        const ja = sabe(id), sim = aberto && !v.fim && !!quando(v, sabe, teclas, motivo?.qual),
          passou = (op.passa || PORQUES[id]) && c.vista > .6 && !sim && (op.passa?.(v) ?? true);
        if (passou || usada && usou(c, usada(v, teclas, ev, c.vista > 0), op, dt)) dicas.usou(id);
        const sempre = vale(op.sempre, v, teclas, sabe), cabe = sim && (sempre || !ja) && !(c.total > op.some); // some: depois destes segundos na tela, ja foi lida
        let [x, y] = sim ? para(vale(pos, v), onde, id) : [0, 0];
        // na van, a dica do alto espera o aviso sair: embaixo dele taparia as pessoas, e as marcas ja mostram a mesma coisa
        const espera = parando && onde === 'van' && y < 110;
        // a dica do alto nunca fica por cima da frase: desce, e fica ali ate sair
        if (cabe && !espera && y < 110 && id !== 'troca') { if (frase) c.y = frase + 44; y = Math.max(y, c.y); } else c.y = 0;
        // duas dicas nunca no mesmo lugar: vale a primeira
        const posta = cabe && !espera && (op.solta || !postas.some(([a, b]) => Math.abs(a - x) < 300 && Math.abs(b - y) < 50));
        if (posta && !op.solta) postas.push([x, y]);
        c.vista = posta ? c.vista + dt : 0; if (posta) { c.total += dt; if (c.total > op.some) dicas.usou(id); }
        const html = posta ? vale(texto, v, dicas.nunca(id)) : c.dizia;
        if (c.dizia !== html) { c.dizia = html; dicas.troca(id, html); }
        dicas.mostra(id, posta, x, y, html, { pisca: vale(op.pisca, v, teclas), solta: op.solta, sempre });
      }
    },
    fecha() { dicas.limpa(); },
  };
}
