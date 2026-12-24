<p align="center">
  <img src="publico/imagens/logo.svg" alt="Última Carona" width="440">
</p>

O assalto deu certo até a saída, quando balearam um amigo de vocês. Hospital não dá: a polícia está em todos. O jeito é operar na van, em movimento, e chegar ao posto antes que fechem o cerco.

**Última Carona** é um jogo cooperativo para 2 ou 3 pessoas, que abre no navegador por um link. Ninguém vê a tela do outro, e a voz faz parte do jogo: de longe ela chega baixa e abafada, e a sirene e o motor cobrem tudo.

<p align="center">
  <img src="prints/entrada.webp" alt="A tela de entrada: a van foge pela avenida, à noite, com a polícia atrás">
</p>

## Como é

São mais funções do que pessoas, e cada uma aguenta só um pouco sozinha. O jogo é escolher o que largar e voltar a tempo.

<table>
  <tr>
    <td width="50%"><img src="prints/volante.webp" alt="No volante, de noite, com uma viatura emparelhando pela esquerda"><br><b>Volante.</b> Só você vê a estrada. A bateria acende o farol ou a luz de quem opera, nunca os dois.</td>
    <td width="50%"><img src="prints/cirurgia.webp" alt="Na maca, a pinça pega a bala dentro de um círculo de luz"><br><b>Cirurgia.</b> Corte, tire a bala e costure. Ela rola lá dentro a cada curva, e só dá para pegar dentro do círculo de luz.</td>
  </tr>
  <tr>
    <td><img src="prints/arma.webp" alt="Pela porta de trás da van, a espingarda aponta para as viaturas"><br><b>Arma.</b> Derrube as viaturas pela porta de trás. A van puxa a mira: peça uma reta.</td>
    <td><img src="prints/van.webp" alt="A van em corte, com fogo no armário e três pessoas dentro"><br><b>Dentro da van.</b> Corra de uma ponta à outra, apague o fogo e procure o rastreador, que mostra à polícia onde vocês estão.</td>
  </tr>
  <tr>
    <td><img src="prints/rastreador.webp" alt="A caixinha do rastreador, com quatro botões de desenhos parecidos"><br><b>Rastreador.</b> Quem achou a caixinha vê os botões, mas não sabe a ordem.</td>
    <td><img src="prints/manual.webp" alt="O manual, com oito desenhos numerados"><br><b>Manual.</b> Quem está com ele sabe a ordem, mas não vê os botões. O jeito é explicar aos gritos.</td>
  </tr>
</table>

## Jeitos de jogar

<table>
  <tr>
    <td width="50%"><img src="prints/sala.webp" alt="A sala, com os três personagens na frente da van e o código numa placa de carro"><br><b>Com amigos.</b> Crie uma sala e mande o link. São 2 ou 3 pessoas, cada uma no seu computador, com voz.</td>
    <td width="50%"><img src="prints/missoes.webp" alt="A escolha das seis missões e do personagem"><br><b>Sozinho.</b> Seis missões, com os três personagens. O computador joga nos outros dois lugares.</td>
  </tr>
</table>

Também dá para jogar em dois no mesmo computador: a tela se divide, um dirige no teclado e o outro opera no mouse.

## Rodar

Precisa do [Node 22](https://nodejs.org) ou mais novo, e do Chrome ou do Edge num computador com teclado e mouse.

```bash
git clone https://github.com/victordalosto/last-ride-game.git
cd last-ride-game
npm install
npm start
```

Depois, abra http://localhost:3000.

O [LEIA-ME.md](LEIA-ME.md) explica as teclas, como chamar gente de outra casa e como mudar os números do jogo.

## Créditos

A música do menu é um trecho de [“Chase Pulse”](https://incompetech.com/music/royalty-free/music.html), de Kevin MacLeod (incompetech.com), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br), emendado em laço e com os médios um pouco mais altos.
