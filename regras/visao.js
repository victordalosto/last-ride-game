// O que cada jogador pode saber. Tudo o que sai do servidor para um jogador passa por aqui.
/*
O CONTRATO ENTRE AS REGRAS E AS CENAS

visao(partida, lugar) devolve um objeto simples, que vira JSON, só com o que aquele jogador vê e ouve agora.
As cenas desenham só a partir dele. Há um exemplo de cada tela em testes/apoio/visoes.js, e um teste confere
que os exemplos têm a mesma forma da visão de verdade. Pode acrescentar campo; não mude nem tire os que existem.

Unidades: segundos, metros, m/s. "0..1" é número quebrado. `x` dentro da van vai de −4,8 (traseira) a 4,2
(para-brisa): x = (pixel da tela 2 − 640) / 100. Na rua, z cresce para a frente e x para a direita, com x = 0 no
meio da faixa da direita. Na ferida, u vai de −1 (esquerda de quem opera) a 1, e w de −1 (fundo, embaixo da
costela) a 1 (perto): a abertura é o círculo de raio 1, e por baixo da pele ela é mais larga. Tela em 1280 x 720. Pessoas: lugar 0, 1 ou 2; prof 'moto', 'cir' ou 'ati'.

SEMPRE, em qualquer função
  tique     60 por segundo. No navegador vem quebrado, porque a foto é misturada. Desenhe e pisque por ele
  modo      'fase' | 'treino'
  missao    { id, dificil, metas: [{ id, feita, quanto: [feito, total] | null }], tempo, solo }
              id: 'fuga' (é sempre ela online) 'primeira' 'apagao' 'nacola' 'bipe' 'coracao', e 'treino' na tela dividida. São as de regras/missoes.js
              metas, na ordem em que aparecem: 'corte' 'bala' 'costura' 'achar' 'soltar' 'grudar' 'coracao' 'derruba' 'posto'
              tempo: segundos desde o começo. solo: uma pessoa só, com companheiros do computador
  etapa     'calma' | 'bipe' | 'respiro' | 'parada' | 'corrida'
  etapaT    há quanto tempo a etapa abriu. A frase dela fica na tela enquanto etapaT < 4
  ceu       0..1, do fim de tarde à noite fechada. A fuga começa em 0,7 e em um minuto é 1; quatro das missões já começam em 1
  aviso     null | ['bala']      passou direto pelo posto; diz o que falta. Some sozinho em 5 s
  fim       null | { ganhou, motivo: 'posto' | 'cerco' | 'coracao' | 'meta' }      'meta': fez o que a missão pedia
  van       { v, kmh, forca: [Fu, Fw], beco, janela, porta, fundos, seta, sirene }
              kmh inteiro. forca: de −1,3 a 1,3, a força do momento nas coisas soltas. Fu > 0 empurra para a direita
              de quem opera (a van vira para a direita, e o corpo de quem anda pende); Fw > 0 traz para perto de quem
              opera (a van freia; quem anda pende para a cabine). beco: true dentro do beco. janela: a janelinha está
              aberta. porta: a de correr está aberta. fundos: a de trás está aberta, com alguém na arma. seta: −1 | 0 | 1.
              sirene: a roubada está ligada
  luz       { maca: 0..1, farol: 0..1 }       o que está aceso de verdade agora (o choque e o apagão apagam os dois)
  apagao    true enquanto a bateria está queimada pelo fogo: nem farol, nem luz da maca, até alguém apagar
  fogo      null | { onde: 'painel' | 'armario' | 'traseira', x, tamanho: 0..1 }     x: onde ficar de pé para apagar
  fumaca    0..1, no ponto onde você está
  lugares   [{ nome, x, ocupado: lugar | null, chama }]      tudo o que você pode usar agora, perto ou longe: uma marca em cada
              nome: 'volante' 'ferida' 'massagem' 'arma' 'extintor' 'fogo' 'caixinha' 'porta' 'mala' 'jogar' 'janela'
              ocupado: quem está lá. chama: está precisando de gente. 'fogo' só aparece para quem está com o extintor na mão;
              'porta' para quem está com a caixinha; 'jogar' para quem está com o maço. 'janela' é a tecla V, as outras são E
  esconderijos   null | [{ nome, x, visto }]      enquanto o rastreador está escondido e o bipe toca. nome: 'maca' 'armario' 'porta' 'banco' 'mapa'
              visto: alguém já procurou ali e não achou
  policia   { perto, brilho }    perto: metros até a viatura mais perto, null se não há. brilho 0..1. Nunca quantas são
  coracao   { bat, estado: 'bate' | 'torto' | 'parou', calmo }   bat: o número do monitor. 'torto' são os três bipes antes da linha
  bipe      null | { vol: 0..1, corte: Hz, arcos: 0..4, chiado, cada, toque }
              do ponto onde você está. toque: tique do último bipe (mudou, tocou). chiado: a sirene roubada cobre
  barulho   { motor, sirenes, roubada, vento, total }   0..1 cada um, já do ponto onde você está
  amigo     null | { rosto: 'medo' | 'dor' | 'fraco' | 'apagado', palidez: 0..1, gaze: 0..1, mao, parte: 'corte' | 'bala' | 'costura' | 'pronta' }
              gaze: quanto está encharcada. mao: alguém está apertando. parte: como a barriga dele está. null para quem dirige, que está de costas
  daRua     null | { qual, inicio, frente, direita }      o que passa fazendo barulho lá fora, para o som. qual: a posição em EVENTOS.rua.sons. inicio: tique em
              que ele apareceu; o som começa EVENTOS.rua.antes depois. frente e direita: metros, a partir da van. O desenho dele está em `rua.passa` e `porta.passa`
  radio     null | { qual, inicio }      o rádio da cabine ligou sozinho. qual: a posição em EVENTOS.radio.dura. A narração começa EVENTOS.radio.antes depois
  abelha    null | { fase, inicio, agita }      só para quem está com ela na mão. fase: 'chega' (ronda) 'pousada' 'picou' 'vai'. inicio: tique em que a fase
              começou. agita: 0..1, quanto ela já se irritou; em 1, pica
  mala      0..1, quanto dinheiro ainda tem
  chao      null | { x }         a caixinha solta, caída no chão, apitando
  eu        { lugar, prof, x, vx, vira, pose, passo, func, manda, junto, manual, cansaco, treme, caido, manca, seguro, naMao, frente, fazendo }
              vx: m/s, com sinal: correndo, até 4,4. vira: −1 olha para a traseira, 1 para a cabine
              pose: 'parado' 'andar' 'segurar' 'cair' 'caido' 'ajoelhado' 'manual' 'porta' 'operar' 'massagem1' 'massagem2' 'choque' 'jogar' 'pegar' 'dirigir'
                    'atirar' 'recarregar' 'apagar'
              passo: 0..1, a fase da passada, para escolher andar1 a andar4
              func: null (andando) | 'volante' | 'cirurgia' | 'caixinha' | 'porta' | 'massagem' | 'arma' | 'fogo'     É ISTO QUE ESCOLHE A CENA
              manda: true é quem comanda; false segura junto (na ferida, fica com a gaze). junto: o lugar do outro, ou null
              manual: o tablet está aberto. Com func null ou 'cirurgia' ou 'volante', a cena é a do manual
              cansaco: 0..1,2 na função em que está. Acima de 0,85 a mão do boneco dá uns tremidos. treme: 0..1, o que atrapalha
              caido, manca: segundos que faltam. seguro: segurando com espaço
              naMao: null | 'caixinha' | 'maco' | 'extintor'
              frente: null | { nome, x, ocupada, procura }   o que a tecla E faz aqui
                nome: como em `lugares`, menos 'janela', ou null se aqui só dá para procurar
                procura: segurar E procura o rastreador neste lugar
              fazendo: null | { o: 'procura' | 'pega' | 'joga', p: 0..1 }
  outros    [{ lugar, prof, x, vx, vira, pose, passo, func, manda, manual, treme, naMao, ligado, nivel, voz: { vol, corte }, lado }]
              treme: 0..1, só para o desenho da mão. ligado: false se caiu da conexão. nivel: 0 calado, 1 cochicho, 2 fala, 3 grito
              voz: volume e corte de agudos com que a voz de um
              companheiro do computador chega em você. A de gente chega sempre inteira. lado: −1 | 1, em que lado da tela vai o retrato

NO VOLANTE, com func 'volante'
  painel    { kmh, seta, bateria: 'farol' | 'maca', sirene, choque, trava, trincas }
              choque: 0..1, a carga das pás (acende CHOQUE no painel). trincas: quantas no vidro
              trava: null se quem está no volante não é o motorista | { estado: 'pronta' | 'agindo' | 'rearma', p: 0..1 }
  rua       não existe com o manual aberto. É só daqui que sai qualquer coisa da estrada
    z, x, v, dir       onde a van está. dir: −1..1, já com o tremor. O volante gira 0,9 rad × dir
    pista              [−8,9, 3,6] na avenida; [−2,3, 2,3] no beco
    curvas             [{ id, z, comp, lado, forca }]   z do começo; lado 1 é para a direita; forca 0,5..1
    coisas             [{ id, tipo, z, x, largo, comp }]   tipo: 'lombada' (pista toda) 'buraco' 'lixo' 'boca' (do beco, z do começo, comp 16) 'poste' (no beco)
    placas             [{ id, tipo: 'lombada' | 'beco' | 'posto500' | 'posto200', z }]
    carros             [{ id, tipo: 'carro' | 'onibus' | 'moto', z, x, v, cor: 0..1, freia }]
    apagados           [{ id, z, comp }]     trechos sem poste: sem farol, ali não se vê nada
    viaturas           [{ id, tipo: 'viatura' | 'camburao', z, x, v, lado: −1 | 0 | 1, prepara: 0..1, giro, fora: 0..1, vida: 0..1, embora }]
                         de todos os lados da van. lado: de onde ela ataca, 0 é por trás. prepara: vai bater, 1 é na hora. giro: radianos.
                         fora: 0..1, perdeu o controle, está rodando e saindo. vida: quanto ainda aguenta. embora: indo atrás do caminhão
    caminhao           null | { z, x, v, giro, seta, folga, alinha, alcanca, grudado }   folga, alinha e alcanca como na porta
    beco               null | { t, dura, saida, escuro }   saida: metros até sair, na velocidade de agora. escuro: 0..1, quanto falta para despistar
    posto              null | { z, falta }     falta: metros
    passa              null | { tipo: 'ovo' | 'amor' | 'funk' | 'pivete', z, x, v, giro }   só enfeite: não bate em nada, e nada bate nele
    cerco              0..1, quanto falta para cercarem. quatro: true se falta uma para isso: quatro coladas, ou uma com a van quase parada (a borda do retrovisor pulsa)

NA FERIDA, com func 'cirurgia'. Botão direito usa a ferramenta, esquerdo aperta a gaze, espaço levanta tudo
  ferida
    parte              'corte' | 'bala' | 'costura' | 'pronta'     escolhe a ferramenta: bisturi, pinça, agulha, nenhuma
    qual               1 | 2, que bala. A segunda aparece quando a massagem estoura os pontos, e é mais funda
    abre               0..1, a pele se abrindo no fim do corte. 1 daí em diante
    pinca              { u, w, fechada, dentro, fora, levantada }     a ponta da ferramenta desta parte, já com o tremor. Ela vai aonde o mouse
                         vai, na tela inteira: não há parede. fechada: em uso (lâmina na pele, pinça fechada, agulha passando). dentro: em cima
                         da abertura. fora: segundos que faltam depois de machucar, com a mão no ar. levantada: espaço, ou lendo o manual
                         Em uso, a van (van.forca) arrasta a ponta de verdade, e quem opera corrige com o mouse
    corte              { linha: [[u, w] x 17], feito: 0..1, cortando, desvio: 0..1, riscos: [[u, w, du, dw]] }
                         linha: a de caneta, com os pontos a distâncias iguais; o começo é linha[0]. feito: até onde a pele já abriu, e é ali
                         que a marca pulsa quando ninguém está cortando. desvio: quanto a lâmina já saiu da linha; em 1, risca a pele
                         riscos: onde cada um começa e para onde vai. Ficam até o fim
    anel               { u, w, r, dentro }      o círculo de luz. dentro: a bala está nele, e só assim dá para pegar
    bala               null antes do corte e depois que saiu | { u, w, giro, presa, sobe, embaixo, coberta }
                         u e w vão até BALA.cavidade: passou de 1, está por baixo da pele, e só se vê um caroço
                         embaixo: false, ou para que lado ela sumiu: 'fundo' 'perto' 'esquerda' 'direita', de quem opera. Só quem dirige traz de
                         volta, e a bala vai para onde a seta aponta: fundo ↓ freia · perto ↑ acelera · esquerda → vira à direita · direita ← vira
                         à esquerda. sobe: 0..1, com a bala presa: só enche com a ponta dentro do anel, e passou da borda da ferida a bala cai
                         coberta: some no sangue, ou embaixo da gaze
    pontos             null antes da costura | [{ u, w, feito: 0..1 } x 5]      feito: a linha passando; em 1, o ponto está dado
    mao                'aperta' (o chumaço tapa a ferida: não dá para ver nem pegar) | 'longe' | 'gaze' (deixado ali por quem saiu)
    gaze               0..1 quanto o chumaço encharcou
    sangue             0..1. Acima de SANGUE.cobre some a linha, a bala, as marcas
    ajuda              null | { lugar, u, w, aperta }     a mão de quem segura junto: com ajuda, o chumaço é dela
    dor                0..1 caindo, depois que ele grita

NA CAIXINHA, com func 'caixinha' (e na 'porta', com os quatro certos)
  caixa
    onde               'maca' | 'armario' | 'porta' | 'banco' | 'mapa' | 'mao'
    botoes             4 x { des, certo, fundo: 0..1 }   em cima à esquerda, em cima à direita, embaixo à esquerda, embaixo à direita
                         des: 'polvoBravo' 'polvoTriste' 'polvoChapeu' 'aranha' 'aranhaChapeu' 'chapeu' 'disco' 'aguaViva'
    dentes             0..4 abertos
    balanco            [dx, dy] em pixels, a caixinha inteira
    dedo               [x, y] em pixels: onde o dedo está, já com o tremor. mao: −1 esquerda, 1 direita
    erro               0..1 caindo, a luz vermelha de erro
    erros              quantos já foram com estes desenhos. No RASTREADOR.erros, eles trocam
    vira               0..1 caindo, os desenhos trocando: nenhum botão vale

COM O MANUAL ABERTO (eu.manual)
  manual               8 x { des, n }     na ordem do tablet. "Aperte do menor para o maior". Nunca diz quais estão na caixinha

NA PORTA, com func 'porta'
  porta
    caminhao           null | { folga, alinha, alcanca, chapa: [x, y, meiaL, meiaA] }   alcanca: dali o braço chega na chapa
                         folga: metros entre as laterais (até 1,1 alcança, abaixo de 0,25 bate). alinha: metros, > 0 se a chapa está
                         adiante do vão (à esquerda da tela). chapa: onde ela aparece, em pixels: desenhe o caminhão para cair aí
    grudou             a caixinha já foi: por uns segundos a pessoa fica olhando
    passam             [{ id, tipo, folga, alinha, em: [x, tamanho] }]   as viaturas que passam atrás do caminhão, depois de grudar. em: onde aparecem no vão
    passa              null | { tipo, folga, alinha }      o que passa fazendo barulho. folga e alinha como no caminhão
    braco              0..1 quanto a mão direita esticou
    lataria            o ímã grudou na própria van. arranca: 0..1 segurando o direito
    alca               a mão esquerda está na alça
    dedo               [x, y] em pixels: para onde a caixinha aponta, já com o tremor

NA MASSAGEM, com func 'massagem'
  massagem
    fluxo              0..1
    inicio, periodo    em tiques: o aro fecha em inicio + n × periodo. Sorteie nada: é só conta com `tique`
    janela             segundos para cada lado em que a batida vale. cansada: a janela estreitou
    pas                true: as pás aparecem (fluxo cheio). carga: 0..1 segurando o direito
    feitos             quantos choques já pegaram
    falta, total       segundos até parar de vez
    ultima             null | { tique, boa }

NA ARMA, com func 'arma'. Botão esquerdo atira
  arma                 { mira: [x, y], canos: 0..2, recarrega: 0..1 | null, coice: 0..1 }     mira: em pixels, já com a van puxando
  rua                  a mesma do volante, só com o que ficou para trás. Onde cada coisa cai na tela: TELA_ARMA
  A cena diz o que está na mira naquele quadro, e isso vai com o tiro: { a: 'tiro', alvo: id | null, roda }. Sem `alvo`, as regras calculam por
  uma rua reta. Elas também desconfiam: longe demais, sem cano carregado ou fora da mira, não vale.

NO FOGO, com func 'fogo', extintor na mão. Botão esquerdo abre o jato
  chamas               [{ x, y, f: 0..1 } x 5] em pixels
  jato                 { x, y, liga }

NO TREINO, os dois lados na mesma tela
  treino               { rodada, tempo, tirou }     tempo congela em `tirou`: a ferida fechou
  O lugar 0 está sempre no volante e o 1 sempre na ferida.

EVENTOS, que chegam junto com a visão: [{ e, ... }]. `x` é onde aconteceu dentro da van, para o som.
  Todos:      tranco { forca, tipo, lado } · lado: de onde veio, −1 | 1, quando veio de um lado
                tipo: 'lombada' | 'buraco' | 'batida' | 'beco' | 'caminhao' | 'meioFio' · da polícia: 'lateral' | 'camburao' | 'empurrao' (por trás)
              range (lombada devagar) · rodou { id, por: 'van' | 'transito' | 'tiro' } (uma viatura saiu da perseguição: ouve-se de qualquer lugar)
              caiu { lugar, x } · etapa { etapa } · ataque (a viatura sobe a sirene) · posto { falta } · fim { ganhou, motivo }
              espetada { x, por } · tlim { x } · curativo { x } · gemido { x, vol }
              amigo { o, n, x, vol }    o que o amigo diz, geme ou grita. o: o tipo; n: qual das gravações. Os tipos estão em AMIGO, em numeros.js
                por só chega em quem está na ferida: 'puxou' (a van arrastou a ponta até a borda) 'encostou' (foi a mão) 'tranco'
              achou { lugar, x } · nada { lugar, x } · clac { n, x } · erro { x } · solta { lugar, x } · embaralhou { x }
              porta { aberta } · grudou { x } · lataria { x } · arrancou { x }
              massagem { boa, x } · carga { x } · choque { ok, x } · voltou · parou
              maco { lugar, x } · notas { x } · bateria { para } · janela { aberta } · sirene { ligada } · seta { lado } · trava { agindo }
              abriu { x } (acabou o corte, a pele abre) · ponto { n, x } (n pontos dados) · estourou { n, x } (sobraram n) · tlim { x, qual }
                curativo { x }: a ferida fechou
              fogo { onde, x } (acendeu) · apagou { x } · apagao { ligado } · tiro { x }
              passa { qual } · radio { qual, x } · picou { lugar, x } (a abelha) · abelha (chegou; só para quem ela escolheu)
              fala { de, o, lado, des, n, onde }    alguém disse alguma coisa: vira balão. de: o lugar. Só `de` e `o` vêm sempre
                pede a quem dirige     'freia' 'acelera' 'vira' { lado } 'reto' 'luz' 'encosta' (no caminhão)
                quem dirige diz        'vou' { lado } 'vouFrear' 'vouAcelerar' 'tranco' (segura!) 'viatura' { lado: −1 | 0 | 1 } 'naoDa' 'espera' (o poste)
                                       'daLuz' (toma a luz) 'tiraLuz' (preciso do farol)
                da ferida              'cortando' (vai reto) 'limpa' 'tiraAMao' 'saiu'
                do rastreador          'achei' 'desenho' { des } 'numero' { des, n } 'soltei' 'grudei'
                de resto               'fogo' { onde } 'apaguei' 'derrubei' 'parou' 'voltou' 'assumo' { onde: uma função } 'ok'
  Volante:    vuum { lado, v } · trinca · desviou · chegou · sumiram · beco { entrou } · raspou { lado }
              prepara { id, lado } (abriu, pisca o farol alto, e vem) · jogou { id, lado } (a van empurrou ela de volta)
  Ferida:     pegou · escapou { por: 'mao' | 'segurou' } · vazio (fora do lugar: a marca ou o anel pisca) · salva
                espetada.por ganha 'riscou' (a mão tirou a lâmina da linha), 'arrastou' (foi a van) e 'furou' (a agulha entrou fora da marca)
                pela rede, quem opera vê pegou, escapou, vazio e a própria espetada na hora, e o tranco junto com a van da tela
  Arma:       acertou { id, roda }, com id null se foi em quem passa fazendo barulho · recarrega · seco (clicou sem cano carregado)
  Caixinha:   botao { i } · escorregou { i }
  Porta:      curto (esticou e não alcançou)

O QUE VAI PARA AS REGRAS: rede.acao({ a, ... }), quase tudo por entrada.js
  'usa' 'sai' 'procura' { liga } 'manual' 'janela' 'farol' 'sirene' 'seta' { lado } 'aperta' { p } 'massagem' 'fecha' 'tiro' { alvo, roda }
  'pede' { o: 'freia' | 'acelera' | 'esquerda' | 'direita' | 'luz', liga }     de quem não está dirigindo: vira balão. Sozinho, quem dirige obedece
                                                                              enquanto está ligado
  Só sozinho: 'pergunta' { p }, o botão direito num botão da caixinha: que número é este?  'responde' { p }, um clique num desenho do tablet:
  é este que você tem. Os lugares dos desenhos no tablet estão em TELA_TABLET
*/
import { PASSO, GERAL, BATIMENTO, SANGUE, GENTE, RUA, BECO, DINHEIRO, POLICIA, RASTREADOR, CAMINHAO, CORACAO, TREMOR, TELA, VAN, ANEL, LUGARES, ESCONDERIJOS } from './numeros.js';
import { limita, dono, ajuda, quem } from './comum.js';
import { forca } from './van.js';
import { frente, usaveis, donoDo, cansacoDe, treme, DEMORA } from './gente.js';
import { podeProcurar, bipando, bipeEm, balanco, tremorDedo, distancias, chapaNaTela, alcanca, noVao } from './rastreador.js';
import { telaParaFerida, sumiu, noAnel } from './bala.js';
import { PERIODO, janela, tempoDaParada } from './coracao.js';
import { quantasPerto, bastam } from './policia.js';
import { caminho, comGrito, abafa, barulho } from './voz.js';
import { metasDe } from './missoes.js';
import { verArma } from './arma.js';
import { verFogo, verChamas, jato, fumacaEm } from './fogo.js';
import { dorDaPicada, verAbelha, verDaRua, verPassa, verPassaNaPorta, verRadio } from './eventos.js';

const conta = x => limita(x, 0, 1);
/** Do fim de tarde, onde a fuga começa, à noite fechada. */
const ceu = p => { const { comeca, noite } = GERAL.ceu, de = p.regra.ceu ?? comeca; return conta(de + (1 - de) * p.tique * PASSO / noite); };
const so = (o, ...campos) => Object.fromEntries(campos.map(c => [c, o[c]]));

// ---------- pessoas ----------

function pose(p, g) {
  if (g.caido > 0) return g.caido > GENTE.caido - GENTE.caindo ? 'cair' : 'caido';
  if (g.seguro) return 'segurar';
  if (g.func === 'volante') return g.manda ? 'dirigir' : 'segurar';
  if (g.manual) return 'manual';
  if (g.func === 'cirurgia') return 'operar';
  if (g.func === 'porta') return 'porta';
  if (g.func === 'caixinha') return ['mapa', 'armario'].includes(p.rastreador.onde) ? 'operar' : 'ajoelhado';
  if (g.func === 'arma') return p.arma.recarrega > 0 ? 'recarregar' : 'atirar';
  if (g.func === 'fogo') return 'apagar';
  if (g.func === 'massagem') return p.coracao.carga > 0 ? 'choque' : p.coracao.ultima && (p.tique - p.coracao.ultima.tique) * PASSO < CORACAO.empurra ? 'massagem2' : 'massagem1';
  if (g.fazendo) return { procura: 'ajoelhado', pega: 'pegar', joga: 'jogar' }[g.fazendo.o];
  return g.andando ? 'andar' : 'parado';
}

const corpo = (p, g) => ({ ...so(g, 'lugar', 'prof', 'x', 'vx', 'vira', 'func', 'manda', 'manual', 'naMao'), pose: pose(p, g), passo: g.andou / GENTE.passada % 1 });

/** As marcas da van: tudo o que dá para usar, perto ou longe. */
const verLugares = (p, g) => [...usaveis(p, g), { nome: 'janela', x: LUGARES.parede, chama: false }].map(({ nome, x, chama }) => ({ nome, x, ocupado: donoDo(p, nome)?.lugar ?? null, chama }));
const verEsconderijos = p => bipando(p) && p.rastreador.estado === 'escondido' ? Object.entries(ESCONDERIJOS).map(([nome, x]) => ({ nome, x, visto: p.rastreador.vistos.includes(nome) })) : null;

function verEu(p, g) {
  const f = frente(p, g), esconde = podeProcurar(p, g), outro = g.func && p.gente.find(o => o !== g && o.func === g.func);
  return {
    ...corpo(p, g), ...so(g, 'caido', 'manca', 'seguro'), junto: outro?.lugar ?? null,
    cansaco: cansacoDe(g), treme: treme(g),
    frente: f || esconde ? { nome: f?.nome ?? null, x: f?.x ?? g.x, ocupada: !!f && !!donoDo(p, f.nome), procura: !!esconde } : null,
    fazendo: g.fazendo && { o: g.fazendo.o, p: conta(g.fazendo.t / DEMORA[g.fazendo.o]) },
  };
}

/** Em que lado da tela a pessoa está, de onde eu olho. */
function ladoDaTela(g, o) {
  if (g.func === 'volante') return 1; // todos atrás: o retrato fica à direita, como na tela 3
  const adiante = Math.sign(o.x - g.x) || 1;
  return g.func === 'cirurgia' || g.func === 'massagem' || g.func === 'porta' ? -adiante : adiante;
}

function verOutro(p, g, o, ruido) {
  const c = comGrito(caminho(o.x, g.x, p.luz.janela), o.nivel);
  return { ...corpo(p, o), treme: Math.max(dorDaPicada(o), conta((cansacoDe(o) - GENTE.avisa) / (1 + GENTE.cheio - GENTE.avisa))), ligado: o.ligado, nivel: o.nivel, voz: { vol: c.vol * abafa(ruido), corte: c.corte }, lado: ladoDaTela(g, o) };
}

// ---------- o que cada função vê ----------

function verPainel(p, g) {
  const { van, luz, trava, rua } = p, prazo = trava.resta > 0 ? ['agindo', trava.resta / VAN.trava] : trava.rearma > 0 ? ['rearma', 1 - trava.rearma / VAN.travaRearma] : ['pronta', 1];
  return { kmh: Math.round(van.v * VAN.kmh), seta: luz.seta, bateria: luz.bateria, sirene: luz.sirene, choque: p.coracao.carga, trava: g.prof === 'moto' ? { estado: prazo[0], p: prazo[1] } : null, trincas: rua.trincas };
}

/** tras: só o que já ficou para trás, para quem está na porta dos fundos. */
function verRua(p, tras = false) {
  const { van, rua: r } = p, perto = tras ? c => c.z + (c.comp ?? 0) > van.z - RUA.tras && c.z < van.z : c => c.z + (c.comp ?? 0) > van.z - RUA.atras && c.z < van.z + RUA.visao, b = r.beco, falta = r.posto ? r.posto.z - van.z : Infinity;
  return {
    z: van.z, x: van.x, v: van.v, dir: van.giro, pista: b ? [-BECO.largura / 2, BECO.largura / 2] : RUA.pista,
    curvas: b ? [] : r.curvas.filter(perto).map(c => so(c, 'id', 'z', 'comp', 'lado', 'forca')),
    coisas: (b ? b.coisas : r.coisas).filter(perto).map(c => so(c, 'id', 'tipo', 'z', 'x', 'largo', 'comp')),
    placas: b || tras ? [] : r.placas.filter(perto).map(c => so(c, 'id', 'tipo', 'z')),
    carros: b ? [] : r.carros.filter(perto).map(c => so(c, 'id', 'tipo', 'z', 'x', 'v', 'cor', 'freia')),
    apagados: b ? [] : r.apagados.filter(tras ? perto : c => c.z + c.comp > van.z - RUA.atras).map(c => so(c, 'id', 'z', 'comp')),
    viaturas: p.viaturas.filter(c => !tras || c.d > 0).map(c => ({ ...so(c, 'id', 'tipo', 'x', 'v', 'lado', 'prepara', 'giro', 'fora', 'embora'), vida: Math.max(0, c.vida), z: van.z - c.d })),
    caminhao: b ? null : verCaminhao(p),
    passa: verPassa(p, tras),
    beco: b && { t: b.t, dura: BECO.dura, saida: (BECO.dura - b.t) * van.v, escuro: conta(b.escuro / BECO.escuro) },
    posto: !b && !tras && falta <= GERAL.placasPosto[0] ? { z: r.posto.z, falta } : null,
    cerco: tras ? 0 : conta(p.policia.cerco), quatro: !tras && quantasPerto(p) >= Math.max(1, bastam(p) - 1),
  };
}

function verFerida(p) {
  const f = p.ferida, b = f.bala, q = f.pinca, a = ajuda(p, 'cirurgia');
  return {
    ...so(f, 'parte', 'qual', 'abre'), corte: { ...so(f.corte, 'linha', 'feito', 'cortando', 'riscos'), desvio: conta(f.corte.desvio) },
    anel: { ...ANEL, dentro: f.parte === 'bala' && !b.fora && noAnel([b.u, b.w]) }, pontos: f.pontos && f.pontos.map(q => ({ ...q })),
    bala: b.fora || f.abre <= 0 ? null : { ...so(b, 'u', 'w', 'giro', 'presa', 'sobe'), embaixo: !b.presa && sumiu(b.u, b.w), coberta: !b.presa && (f.sangue > SANGUE.cobre || f.mao === 'aperta') },
    pinca: { u: q.u + q.tu, w: q.w + q.tw, ...so(q, 'fechada', 'dentro', 'fora', 'levantada') },
    ...so(f, 'mao', 'gaze', 'sangue'), dor: conta(f.dor / SANGUE.dor),
    ajuda: a ? { lugar: a.lugar, u: telaParaFerida(a.mira)[0], w: telaParaFerida(a.mira)[1], aperta: f.mao === 'aperta' } : null,
  };
}

const dedo = (p, g, max) => { const t = tremorDedo(p.tique, treme(g), max); return [g.mira[0] + t[0], g.mira[1] + t[1]]; };

function verCaixa(p, g) {
  const r = p.rastreador;
  return { onde: r.estado === 'solto' ? 'mao' : r.onde, botoes: r.botoes.map(b => ({ ...b })), dentes: r.dentes, balanco: balanco(p), dedo: dedo(p, g, TREMOR.caixinha), mao: g.mira[0] < TELA.largura / 2 ? -1 : 1, erro: conta(r.erro / RASTREADOR.erroPor), erros: r.erros, vira: conta(r.vira / RASTREADOR.vira) };
}

function verPorta(p, g) {
  const r = p.rastreador, d = p.caminhao && distancias(p), passa = c => { const d = { folga: c.x - POLICIA.tipos[c.tipo].meiaL - p.van.x - VAN.largura / 2, alinha: -c.d }; return { id: c.id, tipo: c.tipo, ...d, em: noVao(d) }; };
  return { caminhao: d ? { ...d, alcanca: alcanca(d), chapa: chapaNaTela(d) } : null, grudou: r.estado === 'foi', passam: p.viaturas.filter(c => c.embora && Math.abs(c.d) < 10 && c.x > p.van.x).map(passa), braco: conta(r.braco), lataria: r.lataria, arranca: conta(r.arranca), alca: g.alca, dedo: dedo(p, g, TREMOR.porta) };
}

function verMassagem(p, g) {
  const c = p.coracao;
  return { ...so(c, 'fluxo', 'inicio', 'pas', 'carga', 'feitos', 'ultima'), periodo: PERIODO, janela: janela(g), cansada: g.cansaco.massagem >= 1, ...tempoDaParada(p) };
}

const verCaminhao = p => p.caminhao && { ...so(p.caminhao, 'z', 'x', 'v', 'grudado'), ...distancias(p), alcanca: alcanca(distancias(p)), giro: -Math.min(1, p.caminhao.vira / CAMINHAO.vira) * CAMINHAO.viraGiro, seta: p.caminhao.t < CAMINHAO.acelera || !!p.caminhao.vira };

const verAmigo = p => ({
  rosto: p.coracao.estado === 'parou' ? 'apagado' : p.ferida.dor > 0 ? 'dor' : p.ferida.perdido > BATIMENTO.fraco ? 'fraco' : 'medo',
  palidez: conta(p.ferida.perdido), gaze: p.ferida.gaze, mao: p.ferida.mao === 'aperta', parte: p.ferida.parte,
});

function batimento(p) {
  const { ferida: f, coracao } = p, B = BATIMENTO;
  return coracao.estado === 'parou' ? 0 : Math.round(B.calmo + B.perdido * f.perdido + B.sangue * Math.max(0, f.sangue - SANGUE.inicio) + (f.dor > 0 ? B.dor : 0) + (f.calmo > 0 ? B.tlim : 0));
}

/** Só o que o jogador deste lugar pode ver e ouvir agora. */
export function visao(p, lugar) {
  const g = quem(p, lugar), { van, luz } = p, longe = p.viaturas.map(c => Math.abs(c.d)), perto = longe.length ? Math.min(...longe) : null;
  const ruido = barulho({ v: van.v, sirene: luz.sirene, viaturas: longe, porta: !!dono(p, 'porta') || !!dono(p, 'arma'), janela: luz.janela, x: g.x });
  const v = {
    tique: p.tique, modo: p.modo, missao: { ...so(p.missao, 'id', 'dificil', 'solo'), metas: metasDe(p), tempo: p.tique * PASSO }, etapa: p.etapa, etapaT: p.etapaT, ceu: ceu(p),
    aviso: p.aviso ? p.aviso.falta : null, fim: p.fim ? so(p.fim, 'ganhou', 'motivo') : null,
    van: { v: van.v, kmh: Math.round(van.v * VAN.kmh), forca: forca(van), beco: !!p.rua.beco, janela: luz.janela, porta: !!dono(p, 'porta'), fundos: !!dono(p, 'arma'), seta: luz.seta, sirene: luz.sirene },
    luz: { maca: luz.maca, farol: luz.farol }, apagao: p.apagao, fogo: verFogo(p), fumaca: fumacaEm(p, g.x), lugares: verLugares(p, g), esconderijos: verEsconderijos(p),
    policia: { perto, brilho: perto === null ? 0 : conta(1 - perto / POLICIA.brilho) },
    coracao: { bat: batimento(p), estado: p.coracao.estado, calmo: p.ferida.calmo > 0 },
    bipe: bipando(p) ? bipeEm(p, g.x) : null, barulho: ruido, amigo: g.func === 'volante' ? null : verAmigo(p),
    mala: conta(1 - p.dinheiro.jogado / DINHEIRO.total), chao: p.rastreador.chao === null ? null : { x: p.rastreador.chao },
    eu: verEu(p, g), outros: p.gente.filter(o => o !== g).map(o => verOutro(p, g, o, ruido.total)),
  };
  Object.assign(v, { daRua: verDaRua(p), radio: verRadio(p), abelha: verAbelha(p, g) });
  if (p.treino) v.treino = { ...p.treino };
  if (g.func === 'volante') { v.painel = verPainel(p, g); if (!g.manual) v.rua = verRua(p); }
  if (g.func === 'arma') { v.arma = verArma(p, g); v.rua = verRua(p, true); }
  if (g.func === 'fogo') { v.chamas = verChamas(p); v.jato = jato(p, g); }
  if (g.func === 'cirurgia') v.ferida = verFerida(p);
  if (g.func === 'caixinha' || g.func === 'porta') v.caixa = verCaixa(p, g);
  if (g.func === 'porta') { v.porta = verPorta(p, g); v.porta.passa = verPassaNaPorta(p); }
  if (g.func === 'massagem') v.massagem = verMassagem(p, g);
  if (g.manual) v.manual = p.rastreador.manual.map(m => ({ ...m }));
  return v;
}

/** Os eventos do último passo que este jogador pode ver ou ouvir. */
export function eventosDe(p, lugar) {
  const g = quem(p, lugar);
  const seus = p.eventos.filter(e => e.para === undefined || e.para === lugar || e.para === g.func).map(({ para, ...e }) => e);
  // o grito todos ouvem; o porquê, só quem está na ferida
  return seus.map(e => e.e === 'espetada' && g.func !== 'cirurgia' ? { e: e.e, x: e.x } : e);
}
