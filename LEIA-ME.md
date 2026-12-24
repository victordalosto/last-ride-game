# Última Carona, fase 1

Jogo para 2 ou 3 pessoas, cada uma no seu navegador, com voz. Dá para jogar sozinho também. Precisa do [Node 22](https://nodejs.org) em um computador só, o de quem hospeda, e de Chrome ou Edge em todos.

## Ligar

No terminal, dentro desta pasta:

```bash
npm install        # só na primeira vez
npm start          # e abra http://localhost:3000
```

- **Jogar sozinho:** seis missões, todas abertas, com o Motorista, o Cirurgião ou a Atiradora. O computador joga com os outros dois, e 1, 2 e 3 trocam de personagem a qualquer hora. Esc pausa.
- **Dois neste computador:** a tela se divide. Um dirige com W A S D ou com as setas, o outro opera com o mouse.
- **Jogar no mesmo computador:** crie a sala, copie o link e abra em outra janela. Deixe o som ligado em uma só.
- **Vai rodar bem aqui?** Abra `http://localhost:3000/?medir`: em 30 segundos ele diz, com um botão de copiar.

## As teclas

O jogo ensina cada uma na hora. Aqui está tudo junto:

| Onde | Teclas |
|---|---|
| Na van | A e D correm, E usa o que está na frente, segurar E procura, V abre a janelinha, M abre o manual |
| No volante | Setas ou W A S D, F passa a luz do farol para a maca, G liga a sirene, Z e X dão seta |
| Na ferida | O mouse leva a ferramenta, o botão direito usa, o esquerdo aperta a gaze. Espaço segura no tranco |
| Na arma e no fogo | O mouse mira, o botão esquerdo atira ou solta o jato. Espaço segura no tranco |
| Sozinho | 1, 2 e 3 trocam de personagem. Na ferida e na arma, W A S D e F pedem a quem dirige |

## Chamar gente

**Na mesma casa.** `npm start -- --rede`, e os outros abrem `http://` + o endereço deste computador na rede + `:3000`. O Windows pergunta na primeira vez se libera o acesso: só rede privada. Por esse caminho o navegador deles não libera o microfone, porque falta o `https`: eles ouvem, mas não falam.

**De outra casa, com voz.** Um túnel dá um endereço com `https`. O `cloudflared` é gratuito e não pede conta para isso. Com o jogo ligado, em outro terminal:

```powershell
winget install Cloudflare.cloudflared            # só na primeira vez. Depois, abra o terminal de novo
cloudflared tunnel --url http://127.0.0.1:3000
```

Ele mostra um endereço que termina em `trycloudflare.com`. **Confira antes de chamar os outros:** abra por ele e crie uma sala. Se a página abrir e a sala não, o túnel está trocando o endereço no caminho: feche o jogo e ligue de novo dizendo qual é.

```powershell
$env:UC_ORIGEM = 'https://o-endereco-do-tunel'; npm start
```

Quem tiver o link entra. Feche o túnel quando acabar.

## Se a voz não vier

- Use fone. Sem ele, a voz dos outros volta pelo seu microfone.
- Clicou em "Bloquear" sem querer? O cadeado ao lado do endereço libera o microfone. Depois recarregue: você volta para o mesmo lugar.
- "Mais alto!" no teste quer dizer que o grito saiu perto demais do silêncio. Chegue perto do microfone, ou desligue o ventilador.
- Entre casas diferentes a voz passa pelo computador de quem hospeda, com um atraso pequeno. Para tentar a conversa direta, ligue com `$env:UC_STUN = 'stun:servidor:porta'`. Quem cuida desse servidor passa a ver o endereço de internet dos jogadores, por isso vem desligado.

## Caiu?

Abra o mesmo link no mesmo navegador: o lugar e a profissão são seus, e a função também, se ninguém pegou. O som volta na primeira tecla. Enquanto isso a fuga segue com quem ficou. Se ficou um só, ela espera.

## Mudar os números

Tudo em `regras/numeros.js`: quanto a bala rola, quanto a mão aguenta, quando a polícia chega. Os de cada missão estão juntos, em `MISSAO`. Cada um diz o que muda e até onde faz sentido ir. Depois:

```bash
npm test                                   # as regras, o servidor e centenas de partidas de robôs
npm run missoes -- 24                      # sozinho: quanto se ganha em cada missão, com cada personagem, jogando e parado
npm run missoes -- 60 --so=fuga            # só uma, com mais partidas
npm run partidas -- 400                    # online: quanto ganham, em quanto tempo e por que perdem
npm run partidas -- 200 GERAL.corrida=2000 # experimenta um número sem mexer no arquivo
npm run treinos -- 200                     # dois neste computador: quanto leva cada parte da cirurgia
npm run navegador                          # joga em navegadores de verdade, sem janela
```

O jogo guarda um resumo de cada partida em `registro/partidas.jsonl`: quanto durou, como acabou, quando a bala saiu. Nada pessoal.

## Trocar um som

Cada som é um MP3 em `publico/sons/`. `amigo/` são os gemidos, os gritos e os exageros dele; `motorista/`, `cirurgiao/` e `atiradora/`, o que os companheiros dizem; `rua/`, `radio/` e `abelha/`, os acasos da fuga; o resto são os barulhos.

- **Trocar:** ponha outro MP3 no lugar, com o mesmo nome, e recarregue a página. O volume de cada um está em `publico/gravacoes.js`.
- **Mais uma fala do amigo:** ponha o arquivo em `amigo/`, acrescente o nome na lista do tipo dele em `publico/gravacoes.js`, e some um na conta de `AMIGO.falas`, em `regras/numeros.js`. É lá também que se muda de quanto em quanto tempo ele exagera.
- **Trocar um som da rua ou do rádio:** além do arquivo, acerte a duração dele em `EVENTOS`, em `regras/numeros.js`. Para pôr mais um, acrescente também o nome na lista, em `publico/eventos.js`. Cada um só toca de novo depois de todos os outros.
- **Trocar a música dos menus:** é `menu/perseguicao.mp3`. O trecho que se repete e o volume estão em `MUSICA`, e quanto se ouve em cada tela, em `MESAS`, tudo em `publico/gravacoes.js`. Trocou a música, troque o crédito em `publico/cenas/entrada.js`.
- **A voz de vocês alta ou baixa demais:** `SAIDA`, em `publico/vozes.js`. Todo microfone chega do mesmo tamanho, então vale para todos. `CONVERSA`, em `publico/som.js`, é quanto o jogo e os acasos abaixam enquanto alguém fala.
- **Acasos altos ou baixos demais:** `MESA`, no começo de `publico/eventos.js`, em decibéis. `CEDE`, ao lado, é quanto o resto do jogo abaixa enquanto eles tocam. `AMBIENTE`, em `publico/som.js`, é o volume do resto o tempo todo.
- **Conferir:** `npm test` avisa se falta ou sobra algum arquivo. `node testes/navegador/ouvido.mjs` grava em `testes/saida/ouvido.wav` como soa um minuto de fuga. Com `--acaso=moto`, já com a moto passando.

## Créditos

A música dos menus é um trecho de "Chase Pulse", com os médios um pouco mais altos e emendado em laço. A licença pede que o crédito apareça no jogo: ele está no canto do menu. O texto dela:

> "Chase Pulse" Kevin MacLeod (incompetech.com)
> Licensed under Creative Commons: By Attribution 4.0
> http://creativecommons.org/licenses/by/4.0/
