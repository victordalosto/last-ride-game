#!/usr/bin/env bash
# Refaz imagens do jogo na placa de video, uma por vez.   bash imagens/gerar.sh cirurgia/fundo [mais nomes] [--rapido]
# Nomes em lista.mjs. Com --rapido sai uma previa pequena na pasta temporaria. As malhas da rua: bash imagens/gerar.sh malhas [carro ...]
set -e; cd "$(dirname "$0")"
[ $# -gt 0 ] || { echo "diga o nome. Existem:"; node -e "import('./lista.mjs').then(m => console.log(Object.keys(m.IMAGENS).join('\n')))"; exit 1; }
if [ "$1" = malhas ]; then shift; node malhas.mjs "$@"; else node calcula.mjs "$@"; fi
