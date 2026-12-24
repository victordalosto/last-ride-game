// Todos os números do jogo. Mexa aqui, e só aqui.
//
// Tempo em segundos, rua em metros, velocidade em m/s (× 3,6 = km/h). Entre parênteses, a faixa em que
// ainda faz sentido ajustar. "× M" quer dizer que dobra com duas pessoas.
// Depois de mexer: `npm test` e `npm run partidas -- 400`.

export const PASSO = 1 / 60; // tamanho de um passo do jogo. Não é ajuste: a física foi medida assim

export const GERAL = {
  doisJogadores: 1.65,   // (1,5 a 2,2) o M: com duas pessoas, tudo aguenta este tanto a mais. Em 2,2 a dupla quase não perde
  folgaPrimeira: 1.15,   // (1 a 1,3) a primeira partida da sala tem 15% de folga em tremer, gaze, bipe e parada
  calma: 75,             // (50 a 90) segundos antes de o bipe começar: cabe a cirurgia inteira. Maior: mais tempo só com ela
  calmaCom2: 1.2,        // com duas pessoas, a calma dura este tanto a mais
  sossego: 5,            // (2 a 10) fechada a ferida, a calma acaba depois disto, sem esperar o limite: ninguém fica sem ter o que fazer
  respiro: 20,           // (12 a 40) silêncio entre o caminhão levar a polícia e o coração parar
  parada: 60,            // × M (45 a 90) quanto tempo há para trazer o coração de volta
  corrida: 2850,         // (1.400 a 3.200) metros até o posto. É o que mais mexe na duração e na vitória
  postoSeguinte: 1250,   // (800 a 1.800) metros até o próximo, se faltou alguma coisa
  placasPosto: [500, 200], // a que distância do posto ficam as placas
  ceu: { comeca: 0.7, noite: 60 }, // já começa escurecendo, e nestes segundos é noite fechada, em 1. Sem farol e longe de poste não se vê a rua
  aviso: 5,              // quanto fica na tela o que falta, ao passar direto pelo posto
};

// As missões de quem joga sozinho. Online é sempre a fuga inteira, que não muda nada.
// etapa: onde ela começa, e onde fica · ferida: como ele está · posto: metros até ele · folga: quanto tudo aguenta a mais
// fogo: com quantas derrubadas a van pega fogo, a cada vez · postos: quem já abre no seu lugar · choques: quantos até o coração voltar
// policia: o que muda nas viaturas, em policia.js. comeca: a quantos metros já há viaturas quando ela abre · chega: quantas vezes mais depressa vêm · rua: os trechos com e sem poste · densidade: o trânsito
// ceu: 1 é noite fechada desde o começo, porque acontece mais tarde na mesma fuga · dificil: o que muda no Difícil de quem joga sozinho, além de DIFICIL
export const MISSAO = {
  primeira: { folga: 1.5, densidade: 0.7, policia: { patrulha: false }, postos: { ati: 'ferida' }, rua: { aceso: [220, 340], apagado: [90, 140] }, dificil: { folga: 0.45, densidade: 1.1, rua: {}, policia: { comeca: [30], ritmo: 'bipe', cada: 14, ataque: 1.2 } } }, // no Difícil a rua já não é calma
  apagao: { postos: { ati: 'arma' }, ceu: 1, etapa: 'corrida', posto: 2300, densidade: 0.6, policia: { comeca: [35], primeira: 14, onda: 2, cada: 15, ataque: 1.3, camburao: { desde: 5, chance: 0.4 } }, rua: { aceso: [50, 80], apagado: [200, 330] }, dificil: { policia: { cada: 13.5 } } }, // quatro quintos no escuro
  nacola: { postos: { ati: 'arma' }, ceu: 1, etapa: 'corrida', ferida: 'pronta', derruba: 12, fogo: [2, 4, 6, 9], densidade: 0.4, policia: { comeca: [22, 40], primeira: 8, onda: 2, cada: 15.5, de: 60, emenda: 2, ataque: 1, camburao: { desde: 4, chance: 0.5 } }, rua: { beco: false }, dificil: { policia: { cada: 12 } } }, // (cada: 11 a 20) menor: a próxima onda chega antes de a de agora cair · emenda: caiu a última, a próxima sai logo · (chance: 0,3 a 0,6) camburão a van não tira do lugar: é o que faz a arma ser necessária
  bipe: { ceu: 1, etapa: 'bipe', ferida: 'pronta', policia: { comeca: [65], onda: 2, cada: 22 }, dificil: { policia: { cada: 15 } } },
  coracao: { postos: { ati: 'arma' }, ceu: 1, etapa: 'parada', ferida: 'pronta', choques: 3, folga: 1.15, densidade: 0.5, policia: { comeca: [32, 50], ritmo: 'corrida', onda: 2, cada: 11, ataque: 1.5 }, dificil: { folga: 1.05 } },
  fuga: { dificil: { policia: { chega: 1.2 } } }, // (1 a 1,4) no bipe e na corrida. Maior: 1,45 já quase não se ganha
  treino: { policia: { ataque: 0.35 } }, // a dois no mesmo teclado, uma viatura só e sem pressa
};
// Difícil: a polícia vem mais, avisa por menos tempo e bate mais vezes, e tudo o mais aguenta menos
export const DIFICIL = { dureza: 1.15, folga: 0.92 }; // dureza (1,15 a 1,6) · folga (0,65 a 0,95)

// Quem joga sozinho, com dois companheiros do computador
export const SOLO = {
  habilidade: 0.85,      // (0,7 a 1) quão bem eles jogam. Maior: a pessoa faz menos falta
  atira: { mira: 1, entre: 0.6 }, // segundos que ele leva a mais para mirar numa viatura nova, e entre um tiro e outro. Menor: não sobra nenhuma para quem dirige
  ouve: [0.7, 0.25],     // segundos entre um falar e o outro começar a fazer, e quanto isso varia
  obedece: 0.15,         // o que a pessoa pede pelas teclas é feito depois disto
  segue: 2.5,            // ao trocar para quem está com a mão ocupada, o companheiro continua até a primeira tecla da pessoa, ou por este tempo
  puloDoMouse: 0.06,     // e a mão vai de onde ele estava até o mouse dela: esta parte do caminho a cada passo do jogo
  boca: 1.3,             // quanto a boca mexe a cada fala
  fim: 2,                // entre acabar a missão e a tela do fim, com a cena ainda andando
};

export const VAN = {
  vIni: 16, vMin: 4, vMax: 26,
  acel: 5,               // (4 a 6)
  freio: 9,              // (7 a 11) maior: a bala sai da costela com um toque mais curto
  solta: 0.25,           // sem tecla, quase mantém a velocidade
  semMotorista: 1.2,     // volante vazio: quanto perde por segundo
  dirVai: 6,             // (4 a 8) quão rápido o volante vai até a tecla
  dirVolta: 8,           // e volta ao meio
  lado: 0.30, ladoMax: 6, // andar de lado: dir × min(ladoMax, lado × v)
  curvaV: 20,            // (16 a 26) menor joga mais a bala
  curvaDeriva: 3.5,      // (2 a 5) quanto a curva da rua empurra a van para fora, a `curvaDerivaV`
  curvaDerivaV: 20,
  largura: 2.0, comprimento: 5.4, kmh: 3.6,
  trava: 12,             // trava de volante do motorista: quanto a van segue sozinha na faixa
  travaRearma: 40,       // e quanto demora para poder de novo
  travaMira: 0.45,       // quão firme a trava volta ao meio da faixa
  travaLonge: 14,        // com a trava, a van não encosta em quem vai à frente: esta é a distância
};

export const RUA = {
  faixas: [-7.1, -3.55, 0], // centro de cada faixa. x cresce para a direita
  larguraFaixa: 3.55,
  pista: [-8.9, 3.6],    // de meio-fio a meio-fio
  visao: 160,            // até onde quem dirige enxerga: de 3 a 5 segundos do que importa
  atras: 30,             // quanto do que já passou quem dirige ainda vê, no retrovisor
  tras: 130,             // e quem está na arma, olhando pela porta de trás
  primeiros: 90,         // nem curva, nem lombada, nem buraco nestes primeiros metros
  transitoDesde: 40,     // (30 a 70) carro, sim: já no primeiro segundo há trânsito, a partir desta distância
  lombadaPrimeira: 230,
  aceso: [150, 300], apagado: [120, 250], // metros com poste e metros sem. No apagado, sem farol, não se vê buraco nem lombada
  apagadoVisto: 320,     // de tão longe se vê onde a luz dos postes acaba
  placaAntes: 90,        // placa de lombada e de beco aparece com esta antecedência
  // de um acontecimento ao outro: [média, varia para mais ou para menos], dividido pela densidade
  transito: [165, 45], buraco: [260, 80], lombada: [400, 110], curva: [330, 100], beco: [850, 200], // beco (600 a 1200): cada um são uns 20 s sem polícia
  densidade: { calma: 0.9, bipe: 0.9, respiro: 0.7, parada: 0.6, corrida: 1.1 }, // (0,5 a 1,5) maior: rua mais cheia
  operando: { transito: 1.8, curva: 2, lombada: 1.6 }, // (1 a 3,5) na calma e no treino, cada um vem este tanto mais vezes: obriga a manobrar com a bala na pinça
  curvaComp: [45, 90], curvaForca: [0.5, 1], curvaEntra: 12, // nos primeiros e últimos metros a curva vai chegando
  lombadaLonge: 25,      // nenhuma lombada a menos disto de curva ou boca de beco
  buracoLargo: 1.775, buracoComp: 1.6, // meia faixa: dá para desviar
  veiculos: {            // sorte: quantos em cada 100 · v: do mais lento ao mais rápido · meia largura e meio comprimento
    carro: { sorte: 62, v: [11.1, 13.1], meiaL: 0.93, meioC: 1.95 },
    onibus: { sorte: 20, v: [10, 10], meiaL: 1.28, meioC: 4.6 },
    moto: { sorte: 18, v: [13.9, 13.9], meiaL: 0.35, meioC: 1.0 },
  },
  trocaMoto: [3, 7],     // de quanto em quanto tempo a moto troca de faixa
  trocaV: 2.6,           // quão rápido um veículo anda de lado
  livre: 24, livreFolga: 4, // (18 a 30) nunca três veículos lado a lado: o último freia a esta distância, com esta sobra. Menor: a rua às vezes tranca, e a van fica presa atrás de três ônibus
  freiaVeiculo: 6, cede: 2, // quanto o que cede anda a menos que os outros
  colado: 8,             // distância entre para-choques na mesma faixa
  cabe: 12,              // espaço para trocar de faixa
  rente: 1.0,            // passar a menos disto de um carro faz "vuum"
  sirene: 70,            // com a sirene roubada, os carros até aqui saem da faixa da van
  empurrado: 3,          // quem leva a batida sai este tanto mais rápido que a van
};

export const BECO = {
  janela: 16,            // tamanho da boca: é aqui que tem de estar virando para a direita
  vira: 0.5, faixa: -1.2, // quanto do volante conta como virar, e onde começa a faixa da direita
  vEntra: 16.1,          // 58 km/h. Mais rápido raspa na quina
  dura: 13, largura: 4.6,
  coisa: [3, 0.6],       // um buraco ou lixo a cada tanto
  coisaX: 1.2, coisaLargo: 1.2, // encostado num dos lados: pelo outro dá para passar
  poste: 18,             // metros entre um poste e outro
  escuro: 4,             // farol apagado por este tempo seguido tira a última viatura
  volta: 9, voltaCorrida: 8, voltaMais: 4, // × M (5 a 15) quando volta a primeira viatura, e mais tanto a cada uma
  livre: 60,             // ao sair, nada no caminho nestes metros
};

export const TRANCO = {
  lombadaV: 7, lombadaPor: 17, // força = (v − 7) / 17: a 43 km/h dá 0,29 e não machuca ninguém
  buraco: 0.45, batida: 0.85, empurrao: 0.55, beco: 0.5, caminhao: 0.8, meioFio: 0.35,
  batidaV: 0.6,          // a velocidade que sobra depois de uma batida
  cai: 0.3,              // acima disto, quem não se segura cai ou erra o que está fazendo
  forte: 0.8,            // a partir daqui, levanta mancando
  invulneravel: 1.5,     // depois de uma batida ou raspada, quanto tempo sem outra
  parBuraco: 0.8,        // meia largura do que a roda da van pega
};

export const BALA = {
  G: 4.6,                // (3,5 a 6) força geral. É o gosto da bala: não mexa para acertar a vitória
  atrito: 0.24,          // (0,15 a 0,32) o que não mexe. Idem
  arrasto: 2.4,          // (1,5 a 3,5) quão logo para
  quica: 0.25,
  parada: 0.02,          // abaixo desta velocidade, está parada
  inicio: [0.78, -0.50], // onde ela aparece quando a pele abre: inteira, num canto, longe do anel. O lado é sorteado
  cavidade: 1.36,        // (1,28 a 1,4) até onde rola por baixo da pele, em raios da abertura. Maior: some mais longe, a manobra que traz de volta é mais comprida, e se pede mais a quem dirige
  beira: 0.84, escorrega: 0.14, // (0,05 a 0,3) a ferida é funda no meio: parada longe dele, ela desce sozinha até `beira`, a esta velocidade, em raios por segundo. Dali para o círculo, só com a van. Zero: some debaixo da pele e fica lá até alguém virar
  chute: { lombada: 0.9, lombadaLado: 0.5, buraco: 0.9, batida: 1.6, empurrao: 0.9, lado: 0.9 }, // × força do tranco
  giro: 5,               // quanto rola sobre si ao andar
};

export const PINCA = {
  mola: 14,              // (10 a 20) maior: a mão responde mais seco
  amortece: 0.8,
  inercia: 0.13,         // (0,08 a 0,2) quanto a van empurra a mão
  puxa: 1.8,             // (1 a 2,2) e quanto arrasta com a bala presa, em raios da ferida. Uma troca de faixa é um susto que dá para salvar, mais fácil para quem foi avisado. Maior: vira derrota na hora
  comprido: 0.7,         // (0,5 a 1) de comprido, do fundo até perto, há menos espaço, e a van arrasta só esta parte: a freada assusta tanto quanto a curva, não mais
  cede: 0.35,            // (0,25 a 0,6) o braço cede aos poucos, neste tempo. Menor: não dá tempo de corrigir. Maior: a van quase não atrapalha
  comAjuda: 0.95,        // (0,7 a 0,95) com alguém na gaze, quem opera tem as duas mãos na pinça: a van arrasta só esta parte. Menor: com três, a bala sai mais cedo
  alcance: { u: 18, w: [-30, 4] }, // até onde a ponta vai, em raios da ferida: a tela inteira. Menor vira uma parede invisível
  pega: 0.24,            // (0,15 a 0,32) distância da ponta à bala para pegar, como se vê na tela
  velPega: 1.4,          // velocidade entre as duas para pegar
  sobe: 4.6,             // (3 a 5) segundos dentro do anel até sair. Maior: mais manobras cabem no meio
  funda: 1.25,           // a segunda bala está mais funda, e leva este tanto a mais
  borda: 0.92,           // (0,75 a 0,95) raio em que a ponta, subindo, machuca
  salva: 0.88,           // (0,8 a 0,95) passou desta parte da subida, ninguém tira mais
  leva: 1.2,             // a bala vai para a bandeja, e a mão volta com a agulha
  fora: 1.1,             // depois de espetar, quanto a pinça fica fora
  vazio: 0.25, vazioEmpurra: 0.5, vazioPerto: 0.34, // fechar no vazio: trava um instante e empurra a bala se ela estiver perto
};

// Primeira parte da cirurgia: o bisturi segue uma linha de caneta e a pele abre atrás dele
export const LAMINA = {
  v: 0.4,                // (0,3 a 0,6) raios da ferida por segundo: por mais que o mouse corra na frente, a lâmina abre a pele neste passo. Menor: mais retas de que quem opera precisa
  lado: 1.1,             // (0,6 a 2) e para cima e para baixo vai com a mira, a esta velocidade. Maior: qualquer escorregada do mouse já risca
  puxa: 0.5, cede: 0.4,  // quanto a van arrasta a lâmina, em raios, com força 1, e em quanto tempo. Dá para soltar o botão quando ela começa a virar
  risca: [0.22, 0.27],   // (0,09 a 0,35) escorregou para a frente este tanto, ou saiu da linha este tanto para cima ou para baixo, a lâmina risca a pele. É a faixa clara que se vê em volta da linha
  encosta: 0.22,         // (0,1 a 0,3) a que distância da marca dá para começar e recomeçar o corte, como se vê na tela
  fora: 0.8,             // depois de riscar, quanto a mão fica no ar
  chega: 0.98,           // (0,95 a 0,99) daqui em diante o corte se completa sozinho: ninguém precisa acertar o último pixel da linha
  abre: 0.8,             // no fim da linha, em quanto tempo a pele se abre
  risco: 0.3, riscos: 12, // o tamanho de cada risco na pele, e quantos ficam
  duvida: 1.8,           // pela rede, quem diz que riscou é a tela de quem opera, a não ser que a lâmina esteja este tanto fora da linha
  pontos: 17, ate: 0.92, onda: [0.20, 0.34], // a linha: em quantos pontos, até onde vai para os lados, e quanto ondula. Mais que a faixa: ir direto ao fim, sem seguir a linha, risca
};

// Segunda parte: o círculo de luz no meio da ferida. Só com a bala dentro dele dá para pegar, e é nele que ela sobe
export const ANEL = { u: 0, w: 0.05, r: 0.52 }; // r (0,4 a 0,6). Menor: menos tempo para o clique, e a van tira a mão dele mais fácil

// Terceira parte: cinco pontos fecham a ferida
export const COSTURA = {
  marcas: [-0.72, -0.36, 0, 0.36, 0.72], w: 0.05, // onde ficam, em raios da ferida
  acerta: 0.16,          // (0,1 a 0,22) a que distância da marca a agulha entra certo, como se vê na tela
  passa: 0.55,           // (0,3 a 0,9) a linha passando. Menor: costurar vira só clicar
  puxa: 0.32,            // (0,1 a 0,6) quanto a van balança a agulha
  fora: 0.7,             // depois de furar errado, quanto a mão fica no ar
  estoura: 0.4, sangra: 0.08, // tranco acima disto, sem espaço, estoura o último ponto, e sangra este tanto
  segura: 0.16,          // cada ponto dado tira esta parte do sangramento
};

export const SANGUE = {
  inicio: 0.15, minimo: 0.08,
  sobe: 0.046,           // (0,03 a 0,07) por segundo, sem ninguém apertando: de limpo a coberto em 8 s
  cobre: 0.45,           // acima disto não se vê mais a linha, nem a bala, nem as marcas
  limpa: 0.6,            // (0,3 a 1) segundos apertando, de cheio a limpo
  encharca: 0.45, gazeNova: 1.5, // quanto o chumaço fica vermelho a cada limpada, e em quanto tempo, no ar, vira um novo
  gaze: 45,              // × M (30 a 70) segundos que o chumaço deixado na ferida aguenta sozinho
  sujaGaze: 0.006, reabre: 0.35, fundaMais: 1.5, // com ele ali, quase não sobe. Depois da massagem já começa com este tanto, e encharca mais depressa
  espetada: 0.18, dor: 1.2,
  calmo: 3,              // o monitor acalma por este tempo quando a bala sai
  perde: { baixo: 0.004, alto: 0.012, espetada: 0.06 }, // ÷ M e ÷ folga: o sangue que não volta. Chegou a 1, o coração para de vez
  alto: 0.5,             // nível em que ele se perde depressa
  perdeTreino: 0.6,      // no treino o amigo nunca piora além disto
};

export const GENTE = {
  limites: [-4.5, 2.75], // até onde se anda
  anda: 4.4,             // (3,6 a 5,2) m/s: de uma ponta à outra da van em menos de 2 s
  arranca: 0.12,         // (0,05 a 0,25) segundos até correr, e até parar
  manca: 1.6, mancaPor: 11,
  caido: 1.2, caindo: 0.3, // no chão, e o começo da queda, para o desenho
  alcance: 0.55,         // a que distância de um lugar dá para usar
  passada: 2.1,          // comprimento de um ciclo de passos correndo, para o desenho
  aoLado: 0.6,           // onde fica quem segura junto
  treme: 70,             // × M (50 a 100) segundos na mesma função até a mão tremer
  cheio: 0.2,            // mais este tanto do tempo e o tremor chega ao máximo
  avisa: 0.85,           // a mão do boneco já dá uns tremidos, sem atrapalhar
  firma: 25,             // (15 a 40) segundos longe, do cheio ao zero
  cirurgiao: 1.8,        // a mão do cirurgião aguenta este tanto a mais na cirurgia
  massagemTreme: 12,     // × M
  massagemFirma: 10,
};

export const TREMOR = {
  volante: 0.22, volantePeriodo: 1.2, // a van serpenteia: quanto da direção, e a cada quanto
  pinca: [0.012, 0.075], pincaRitmos: [7.3, 9.1, 11.7], // (até 0,11) quanto a ponta vibra, do começo ao máximo
  caixinha: 90,          // pixels de erro no máximo. O botão tem 150
  porta: 40,
  dedoRitmos: [1.7, 2.9],
  mira: 34,              // e a espingarda e o extintor, em pixels: só a picada da abelha faz tremer
};

export const POLICIA = {
  maximo: 6,             // mais que isto não muda nada: quatro já cercam
  fila: 9,               // quando vêm em onda, a distância entre uma e outra
  patrulha: 60, patrulhaV: 17.5, patrulhaVira: 20, patrulhaAte: 26, // (50 a 150) na calma: segue a esta distância, chega se a van anda abaixo de 63 km/h, e a 20 m, ou depois de 26 s, vira perseguição
  bipe: { primeira: 7, cada: 16.5, de: 75 }, // × M (cada: 11 a 24) menor: mais viatura no rastreador
  corrida: { primeira: 5, cada: 8.8, de: 75 }, // × M (cada: 6 a 14) quem está na arma derruba umas quatro por minuto. Menor: não dá conta
  aperta: { desde: 180, dobra: 90 }, // depois deste tempo na mesma etapa vêm cada vez mais depressa: o dobro 90 s depois, o triplo com 180
  v: 25, vCom2: 25,      // (22 a 27) a van chega a 26. Menor: basta pisar fundo para elas nunca chegarem
  comRastreador: 1.2, naCorrida: 4, // (na corrida: 3 a 7) quanto correm a mais: ali alcançam mesmo quem pisa fundo
  tipos: {               // aguenta: tiros na lataria · joga: com que força empurra a van para o lado, em m/s · freia: a velocidade que sobra para a van
    viatura: { meiaL: 0.95, meioC: 2.0, aguenta: 3, joga: 9, tranco: 0.55, freia: 0.93 },
    camburao: { meiaL: 1.05, meioC: 2.6, aguenta: 8, joga: 13, tranco: 0.8, freia: 0.88, pesado: true }, // pesado: a van não tira do lugar
  },
  camburao: { desde: 3, chance: 0.25 }, // na corrida, depois de tantas viaturas, uma em cada quatro
  vagas: [[8.5, 0], [9.5, -1], [10.5, 1], [15, 0], [16.5, -1], [18, 1]], // onde cada uma fica: metros atrás, e em que faixa a partir da van
  acel: 6, freia: 9, puxa: 1.1, deLado: 3.4, arranque: 4, // como elas andam: m/s², e de lado em m/s
  enxerga: 22, rente: 0.25, nivela: 0.8, embala: 1.5, // a que distância desviam do trânsito, e com que sobra; quão certo tem de estar o lugar para ela vir; quanto a pancada por trás empurra a van para a frente
  // de quanto em quanto tempo uma ataca. mais: cada viatura perto apressa este tanto · deLado: a parte dos ataques que vem pelo lado · juntas: com tantas perto, duas atacam ao mesmo tempo
  ataque: { primeiro: 2.5, cada: 4.2, varia: 0.8, mais: 0.5, perto: 24, deLado: 0.8, juntas: 3 }, // (cada: 2,5 a 6) menor: apanha mais
  capo: -3.4, aoLado: 0.8, abre: 1.4, // onde ela emparelha: um pouco à frente, para quem dirige ver. Abre este tanto antes de vir. Mais à frente: frear salva mais fácil
  aviso: 0.85,           // (0,5 a 1) entre ela abrir e bater: o tempo de quem dirige responder. Menor: mais difícil
  teima: 0.8,            // no aviso ela quase não muda de velocidade: é o que faz ela passar reto quando a van freia
  pancada: 8, erra: 0.6, investida: 9, // de lado em m/s, e por quanto tempo tenta; por trás, quanto vem mais rápida
  respira: 0.9, insiste: 0.4, espera: 1.2, desiste: 5, tranca: 0.7, // depois da pancada, quanto fica ao lado e a chance de emendar outra; quanto cada uma espera para atacar de novo; quanto tenta emparelhar; quanto fica na frente
  empurraoAcaba: 5, folga: 0.9, // a van vai parar a joga ÷ 5 metros dali; e o tempo mínimo entre duas pancadas
  // revida: com quantos m/s de lado a van já empurra uma viatura · vence: e que parte da força dela precisa ter, se ela vinha batendo
  revida: 1.5, vence: 0.4, arremesso: 5, arrasto: 7, desgoverna: 0.8, atropela: 2.5,
  naPorta: 0.28, naTraseira: 0.45, naBlindagem: 0.4, // o tranco para quem está dentro da van: jogar uma longe, acertar uma por trás, dar de lado no camburão
  vira: 3, respeita: 6,  // a frente aponta para onde ela vai: a que velocidade gira, em rad/s, e abaixo de quantos m/s para de girar
  rodando: 1.5, paraEm: 11, ficou: 90, engaveta: 0.25, engavetaAte: 12, // como ela roda e fica para trás, e a chance de levar a de trás junto
  noPneu: 3, longe: 0.5, susto: 3, // tiro no pneu, tiro de longe, e quanto ela perde de velocidade quando leva um
  olha: 16,              // antes de emparelhar, olha se a faixa está livre até aqui. Menor: mais viatura se arrebenta no trânsito
  lado: 3,               // no retrovisor: atrás, à esquerda, à direita
  cerco: { quantas: 4, perto: 22, por: 6, devagar: 8, parada: 1 }, // por: × M (3 a 8) com quatro coladas, quanto tempo ainda há para escapar. Abaixo de `devagar`, em m/s, uma já basta
  perde: 130, perdeRastreador: 200, volta: 12, // abrir esta distância despista. Com o rastreador voltam em 12 s × M
  brilho: 90,            // a luz delas chega na van a partir desta distância
  emboraEm: 9, emboraV: 34, emboraLado: 3.6, fila: 1.6, rasante: 0.4, // a caixinha grudou: a que velocidade correm atrás do caminhão e vão para a direita, a que distância uma da outra, e quanto espaço deixam da van ao passar. Mais devagar: quem está na porta não vê elas passarem
  passam: [38, 50],      // pelo menos tantas passam pela porta. Se há menos na cola, as que faltam surgem a esta distância, atrás do sinal
};

// A espingarda, na porta de trás. O tamanho de uma viatura na mira está em TELA_ARMA
export const ARMA = {
  canos: 2,
  entre: 0.35,           // (0,2 a 0,6) entre um tiro e outro
  recarrega: 2.2,        // (1 a 2,5) segundos
  atiradora: 0.8,        // e nas mãos da Atiradora
  alcance: 45,           // (30 a 60) metros. Maior: derruba antes de ela chegar perto
  puxa: [170, 70], cede: 0.25, // em pixels, com força 1: quanto a van tira a mira do lugar, de lado e de altura, e em quanto tempo
  coice: 46, coiceSome: 0.3, // o cano sobe este tanto, e volta neste tempo
  perto: 25,             // até aqui o chumbo pega em cheio. Mais longe, amassa menos
  capo: 1.5, pneu: [0.22, 0.65], // quanto da viatura se acerta, do chão para cima, e o pneu: meia largura e altura
  confia: 1.6,           // a tela de quem atira pode discordar das regras por este tanto, em metros: ali a rua tem curva
};

// Pancada demais, e a fiação pega fogo num canto da van
export const FOGO = {
  dano: { lateral: 1, empurrao: 1, batida: 1.5, caminhao: 1.5, camburao: 2 }, // quanto cada pancada judia da van
  primeiro: 5, outros: 7, // (3 a 9) com este tanto de dano acende. Menor: fogo o tempo todo
  cresce: 22,            // × M (14 a 35) segundos até o máximo, quando queima a bateria
  onde: { painel: 2.2, armario: 1.06, traseira: -3.85 }, // onde ficar de pé para apagar
  labaredas: 5, comeca: 0.35, // de que tamanho cada uma nasce
  some: 0.7,             // (0,4 a 1,2) segundos embaixo do jato até uma labareda apagar
  volta: 0.1,            // (0,05 a 0,2) quanto as outras crescem por segundo
  pula: 0.75,            // (0,5 a 0,95) uma labareda deste tamanho reacende a do lado. Menor: ficar num canto só não adianta nada
  espalha: 4,            // segundos até a fumaça tomar a van, ou sair dela
  longe: 14, fechada: 0.2, // a esta distância do fogo, em metros, ela não chegaria mais; e o que passa com a janelinha fechada
};

export const RASTREADOR = {
  bipe: 1.1, acelera: 0.15, minimo: 0.5, // segundos entre bipes, e o que cada erro tira
  alcance: 4.5, piso: 0.05, expoente: 1.6, cortes: [800, 6000], // volume = max(piso, 1 − d/alcance)^expoente
  sirene: 0.15,          // com a sirene roubada ligada, sobra isto do bipe
  arcos: 4,
  procura: 0.8,          // segurando E
  botoes: 4, familias: 2, // de oito desenhos. Os quatro saem de duas famílias só: todo desenho tem um parecido ao lado. Maior: mais fácil de explicar
  erros: 2,              // (2 ou 3) neste erro tudo troca: os desenhos, os números e a ordem, que recomeça do zero. Maior: dá para resolver no chute
  vira: 0.9,             // enquanto os desenhos viram, nenhum botão vale
  erroTraz: 60,          // × M: a viatura do erro entra a esta distância
  escorrega: 0.4,        // tranco que faz a mão pular para o botão vizinho
  erroPor: 0.6,          // quanto a luz de erro fica acesa
  afunda: 0.08,          // quão rápido o botão desce
  ima: 2.5,              // segundos puxando para soltar da lataria
  olha: 4.5,               // grudou: quem está na porta fica este tempo vendo as viaturas irem atrás do caminhão, ou sai antes com E
};

export const CAMINHAO = {
  v: 14.5,               // 52 km/h
  parado: 50, acostamento: 2.3, acelera: 3, // sai do acostamento esta distância à frente
  fica: 38,              // (25 a 60) segundos ao lado. Menor: mais correria
  folga: 1.1,            // (0,9 a 1,25) até onde o braço alcança. No meio das duas faixas são 1,27: mais que isso e quem dirige não precisa encostar
  bate: 0.25, boa: 0.7,  // encosta mais que `bate` e a van bate nele. boa: a folga da vaga que se pinta no asfalto para quem dirige
  alinha: 1.2,           // (0,8 a 1,8) o quanto a chapa pode estar fora do vão da porta
  outro: 140, entre: 4,
  meiaL: 1.28, meioC: 5.1, chapaZ: 0.6,
  estica: 0.25, volta: 0.6, // o braço vai e, se não alcançou, volta
  desiste: 45,           // ficou este tanto para trás: vira, e sai outro
  vira: 2, viraX: 5, viraGiro: 0.7, // quanto leva para sumir na esquina, e quanto a frente aponta para ela, em radianos
  empurra: 0.5,          // encostou demais: a van é jogada este tanto para o lado
  foge: 8, arranca: 10,  // com a caixinha grudada, corre este tanto a mais, em m/s, e chega lá com esta pressa. Menor: o baú tapa a porta e ninguém vê as viaturas
};

export const CORACAO = {
  porMinuto: 110,
  tolerancia: 0.098, toleranciaCansada: 0.060, // segundos para cada lado
  boa: 0.034, boaCansada: 0.015, fora: 0.008, // quanto cada batida enche o fluxo
  parado: 0.9,           // sem batida por este tempo, o fluxo começa a cair
  cai: 0.05,             // ÷ M, por segundo
  carga: 1, reta: 0.3,   // o choque só pega com |dir| abaixo disto
  sacode: 0.25,          // e sem tranco neste instante
  falhou: 0.6,           // o fluxo que sobra depois de um choque
  choques: [0.35, 0.65], // sangue perdido até aqui: 1 choque, 2 choques; mais que isto, 3
  escuro: 2,             // o choque apaga farol e luz da maca
  ultimos: 15,           // nos últimos segundos a tela escurece
  atraso: 0.3,           // batida aceita até este tanto no passado, por causa da rede
  bipesTortos: 1.5,      // antes do som contínuo
  empurra: 0.18,         // quanto as mãos ficam embaixo a cada batida, para o desenho
};

export const BATIMENTO = { calmo: 72, perdido: 58, sangue: 26, dor: 22, tlim: -8, fraco: 0.35 }; // o número do monitor, e o sangue perdido que deixa o rosto fraco

// de quanto em quanto tempo ele geme. Perto do rastreador, a menos de `perto`, até uma vez a cada `cadaPerto`, e até `volPerto` vezes mais alto. Mais que isso cansa: na ferida dá para passar um minuto ouvindo
export const GEMIDO = { cada: [9, 16], perto: 2.2, cadaPerto: 6.5, volPerto: 1.8 };

// O que o amigo fala na maca. As gravações estão em publico/sons/amigo, e a lista delas, na mesma ordem, em publico/gravacoes.js
export const AMIGO = {
  // quantas há de cada tipo. Ele só repete uma depois de passar por todas
  falas: { gemido: 25, 'gemido-forte': 11, grito: 15, corte: 6, bala: 5, ponto: 10, alivio: 5, fechou: 3, abriu: 2, tranco: 11, tiro: 4, fogo: 4, apaga: 3, voltou: 4, drama: 24, mesa: 4, ganhou: 3, cercou: 2 },
  // quanto dura a mais comprida, em segundos: até lá, só interrompe o que pesa mais
  dura: { gemido: 4, 'gemido-forte': 3, grito: 3, corte: 5, bala: 5.5, ponto: 2.5, alivio: 5, fechou: 4.5, abriu: 3, tranco: 4, tiro: 3.5, fogo: 5, apaga: 4, voltou: 5.5, drama: 5.5, mesa: 5, ganhou: 6, cercou: 4.5 },
  peso: { gemido: 1, 'gemido-forte': 1, drama: 1, mesa: 1, corte: 2, bala: 2, ponto: 2, tranco: 2, tiro: 2, fogo: 3, alivio: 4, fechou: 4, abriu: 5, grito: 5, apaga: 6, voltou: 6, ganhou: 7, cercou: 7 },
  descansa: { corte: 12, bala: 12, ponto: 4, tranco: 24, tiro: 80, fogo: 15 }, // depois de reagir assim, quanto tempo sem reagir assim de novo
  drama: [18, 34], calmo: 2.5, // de quanto em quanto tempo ele exagera, e só depois deste tempo calado. Menos que isso atrapalha a conversa
  mesa: 0.4,             // com alguém operando, a chance de o exagero ser com quem opera
  tranco: 0.5,           // a partir desta força ele reclama de quem dirige
  forte: 1.25, fortes: 0.45, // gemido a partir deste volume pode sair dos fortes, e a chance disso
  espera: 4,             // um gemido alto que caiu no meio de outra fala ainda sai até este tempo depois. O fraco, se ele falou há menos que isso, nem sai
  quieto: 0.5,           // com o rastreador mais perto que isto de alguém, de 0 a 1, ele só geme
};

export const DINHEIRO = {
  total: 300000, maco: 15000,
  pega: 0.4, joga: 0.6,
  viaturas: 2, ate: 30, perdem: 35, // quantas, até que distância, e quantos metros ficam para trás
};

export const LUZ = { troca: 0.15, apagao: 0.5, // apagado o fogo, a luz volta depois deste tempo
  setaPisca: 0.4, vento: 0.5 };

// Como um som de dentro da van chega de longe: o bipe, o monitor, o amigo, os companheiros do computador. A voz de gente de verdade não passa por
// aqui: chega sempre inteira, e o volume dela está em publico/vozes.js
export const VOZ = {
  perto: 1.4, longe: 5.4, sobra: 0.22, cortes: [20000, 900], // dentro de `perto`, voz inteira; em `longe`, sobra 22% e abafada
  parede: { aberta: { vol: 0.8, corte: 3000 }, fechada: { vol: 0.35, corte: 600 } },
  grito: { vol: 1.585, corte: 2 }, // +4 dB e o dobro do corte
  abafa: 0.6,            // com o barulho no máximo, a voz cai este tanto
  teste: { silencio: 1, janela: 0.3, minimo: 18 }, // o "segura!": decibéis entre o silêncio e o grito
  niveis: { grito: -9, fala: -24, cochicho: 8, quieto: -42 }, // em relação ao grito de cada um; cochicho, em relação ao silêncio. Abaixo de `quieto`, nem cochicho
  segura: 0.25,          // o anel não some entre uma sílaba e outra
  desisteDireta: 6,      // sem conversa direta entre os navegadores neste tempo, a voz passa pelo servidor
};

export const BARULHO = {
  motor: [0.10, 0.35],   // da velocidade mínima à máxima
  sirene: 0.5, viatura: 0.10, viaturaAte: 60, porta: 0.25,
};

// Os três acasos da fuga, em eventos.js: a abelha na mão, o que passa fazendo barulho na rua, e o rádio que liga na batida. Têm sorte própria, e os
// relógios seguem de uma fuga para a outra, na mesma sala ou no mesmo navegador
export const EVENTOS = {
  abelha: {
    cada: 300, cedo: 20, // (120 a 600) uma vez a cada tanto tempo, em hora sorteada, e nunca antes de `cedo`. Menor: a pessoa vive parada
    chega: 2.1,          // ela ronda a mão antes de pousar: é o tamanho do zumbido
    fica: 10,            // (6 a 14) quanto tempo é preciso ficar parado. Maior: quem dirige sempre bate
    tolera: 1,           // (0,5 a 1,5) depois de pousar, o tempo de soltar as teclas e parar o mouse
    tecla: 0.35,         // (0,2 a 0,6) segurar uma tecla por este tempo já é se mexer. Um toque rápido ela perdoa: dá para corrigir a van de leve
    mouse: 90,           // (50 a 160) andar com o mouse este tanto, em pixels, também. Menor: até a respiração conta
    clique: 0.5, larga: 1, // que parte da paciência dela gasta um clique, ou um botão do painel; e sair do lugar gasta toda
    acalma: 3,           // (1,5 a 5) segundos parado para ela esquecer o susto inteiro. Menor: dá para continuar trabalhando com ela ali
    vai: 1.4,            // quanto leva para ir embora
    doi: 7, passa: 2,    // (4 a 12) segundos com a mão tremendo depois da picada, os últimos `passa` já melhorando
  },
  // dura: segundos de cada gravação, na ordem de DA_RUA, em publico/eventos.js. tipo: o veículo de onde ela vem
  rua: {
    cada: 45, cedo: 12,  // (30 a 120) de um começo ao outro. Menor: não se conversa mais
    toca: 39,            // (15 a 47) quanto se ouve de cada gravação, no máximo. As longas são cortadas aqui, com ele já indo embora, para caber em `cada`. Menor: mais silêncio entre uma e outra
    antes: 3,            // ele já vem lá atrás quando o som começa: dá tempo de o arquivo chegar
    sons: [{ tipo: 'ovo', dura: 39.2 }, { tipo: 'amor', dura: 9.6 }, { tipo: 'funk', dura: 44.1 }, { tipo: 'funk', dura: 44.8 }, { tipo: 'pivete', dura: 47.5 }],
    tipos: { ovo: { meiaL: 0.9, meioC: 2.15 }, amor: { meiaL: 0.93, meioC: 1.95 }, funk: { meiaL: 0.93, meioC: 1.95 }, pivete: { meiaL: 0.4, meioC: 1.1 } },
    vem: -120, some: 150, // de quantos metros atrás ele chega, e a quantos à frente some, onde já não se vê
    passeia: [-7, 7],    // enquanto toca, vai devagar de trás para a frente da van: quem está nos fundos vê, depois quem está na porta, depois quem dirige
    vao: 5.5, cruza: 4,  // com gente na porta de correr ele não para no vão, a menos de `vao` metros: cruza, a esta velocidade. Parado ali, pareceria o caminhão
    chega: 6, sai: 5, parte: 0.3, atrasa: 14, // segundos para chegar e para ir embora. No som curto, no máximo esta parte dele. Acabou o som e ele não saiu da vista: tem mais `atrasa`
    v: 23, acel: 16, chegou: 1.4, // quanto anda a mais ou a menos que a van, como acelera, e quanto freia ao chegar no lugar dele
    guia: 0.06, volta: 2.5, vira: 0.35, // anda a este tanto do meio-fio. Empurrado para a calçada, volta a esta velocidade, virando no máximo isto
    folga: 0.35, perto: 0.6, longe: 1.5, frente: 25, // o que sobra entre ele e a van, a partir de que distância dela, e entre ele e uma viatura ou o caminhão, que ele enxerga até tão à frente
    boca: [-7.5, 13], bocaVe: 40, // perto de um beco ele não fica neste pedaço: a van pode virar. E a que distância do beco ele sai dali
  },
  // dura: na ordem de DO_RADIO, em publico/eventos.js
  radio: {
    chance: 0.4,         // (0,1 a 0,6) de uma batida de quem dirige ligar o rádio
    trava: 120,          // (60 a 240) depois que a narração acaba, quanto tempo sem ligar de novo
    antes: 0.7,          // o chiado, procurando a estação
    dura: [19.4, 18, 17.8, 19.8, 18.9, 19.7, 18.8, 18.2],
    batida: ['batida', 'caminhao', 'beco'], // os trancos que são culpa de quem dirige, e raspar no muro do beco. Meio-fio, lombada e pancada da polícia, não
  },
};

// Lugares dentro da van: (pixel da tela 2 menos 640) / 100. A arma fica na porta de trás, e o extintor, na parede ao lado do armário
export const LUGARES = { traseira: -4.35, arma: -4.35, extintor: 1.62, porta: -3.40, mapa: -3.22, maca: -1.40, ferida: -0.14, mala: 1.06, parede: 1.96, banco: 2.2, volante: 2.62 };
export const ESCONDERIJOS = { maca: LUGARES.maca, armario: LUGARES.mala, porta: LUGARES.traseira, banco: LUGARES.banco, mapa: LUGARES.mapa };
// Os oito desenhos dos botões, por família de parentes. A ordem do tablet é fixa: o que muda são os números
export const DESENHOS = { polvos: ['polvoBravo', 'polvoTriste', 'polvoChapeu'], aranhas: ['aranha', 'aranhaChapeu'], chapeus: ['chapeu', 'disco', 'aguaViva'] };
export const TABLET = ['polvoBravo', 'polvoTriste', 'polvoChapeu', 'aguaViva', 'aranha', 'aranhaChapeu', 'chapeu', 'disco'];
export const ALCAS = [-3.6, -2.4, -0.2, 0.55, 1.5, 2.3]; // onde se agarra com espaço

export const TREINO = {
  v: 16.1, recupera: 1.2, // a van volta sozinha a 58 km/h, sem mexer na bala
  densidade: 1,          // (0,7 a 1,2) quanto a rua enche
  lombadaPrimeira: 150,  // (100 a 200) a primeira vem aqui, uns 10 s depois de começar: toda rodada tem um tranco
};

// Câmera da cirurgia: leva do mouse (1280 x 720) para a ferida (u, w) e de volta. É a mesma da imagem calculada
// `longe`: daqui para o fundo a mão levanta da mesa em vez de diminuir
export const CAMERA_FERIDA = { longe: 3.9, olho: [0, 2.35, 2.95], alvo: [0, 0.815, 0.40], foco: 2.02, rolo: 0.030, plano: 0.372, centro: [0.03, 0.82], raio: [0.65, 0.40], sobe: 0.9 };

export const TELA = { largura: 1280, altura: 720 };

// Onde ficam os quatro botões da caixinha na tela, e quanto ela balança
export const TELA_CAIXA = { botoes: [[540, 373], [740, 373], [540, 543], [740, 543]], meio: 75, balanco: 14 };

// Onde a chapa do caminhão aparece na porta. O tamanho cresce com `olho / (olho + folga)`
export const TELA_PORTA = { centro: [600, 300], desce: 222, porMetro: 174, meia: [122, 64], olho: 1.2, folgaRef: 1 };

// Quem atira olha para trás. Um ponto a `d` metros da van e em `x` na rua aparece em meio[0] - (x - van.x) * lente / d. No fim da reta, no horizonte, y = meio[1]
export const TELA_ARMA = { olho: 1.75, lente: 760, meio: [640, 330] };

// As cinco labaredas, e o raio do jato do extintor
export const TELA_FOGO = { labaredas: [[330, 430], [485, 395], [640, 430], [795, 395], [950, 430]], jato: 95 };

// O tablet na frente de cada cena: o meio do primeiro desenho, a distância até o do lado e até o de baixo, e meia largura e meia altura de cada um
export const TELA_TABLET = {
  van: { em: [371, 240], cada: [181, 185], meia: [88, 88] },
  cirurgia: { em: [195, 199], cada: [158, 163], meia: [76, 76] },
  volante: { em: [311, 213], cada: [197, 203], meia: [95, 95] },
};

export const REDE = {
  fotos: 20,             // por segundo
  entradas: 30, entradasMax: 50, // por segundo, e a cada mudança, até este tanto
  atraso: 0.1, atrasoMax: 0.25, // o que é dos outros aparece com este atraso, misturando duas fotos. Rede ruim pede mais
  corrige: 0.10,         // quanto da diferença para o servidor some a cada quadro
  salta: 4,              // diferença, em metros, em que é melhor pular de uma vez
  historico: 0.6,        // quanto da bala e da força da van o servidor guarda, para julgar quem opera pelo que ele via. Tem de caber a ida, a volta e o `atrasoMax`
  confia: 0.25, confiaVel: 2.5, // diferença aceita entre a ponta que o navegador diz, e a velocidade dela, e as que o servidor calculou
  confiaCorte: 0.08,     // e quanto o corte pode estar adiantado na tela de quem opera, em parte da linha
  salvaAntes: 0.02,      // na tela de quem opera, a bala está salva este tanto da subida antes: no último instante, a dúvida é a favor dele
  mudo: 2.5,             // sem notícia por este tempo: a função fica livre, e a chave certa retoma o lugar
  carrega: 60,           // na sala, quanto a fuga espera por quem ainda está baixando o jogo
  guarda: 30,            // fora da partida, quanto o lugar de quem saiu fica guardado
  salaVazia: 600,        // a sala some este tempo depois do último sair
  salas: 50,
  engasgo: 0.25,         // atraso máximo que o servidor recupera
  oi: 2, silencio: 6,    // o servidor dá notícia a cada tanto; sem nada por este tempo, o navegador liga de novo
  vozNaFila: 20000,      // bytes de voz esperando para sair: acima disto, pula em vez de atrasar
  voltas: [0.5, 1, 2, 4], // quando a conexão cai, tenta depois de cada um destes, e a cada 4 dali em diante
};
