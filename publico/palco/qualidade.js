// Decide o tamanho em que se desenha, conforme a placa, e afina a rua enquanto se joga.
const FRACA = /intel|uhd|iris|hd graphics|swiftshader|basic render|radeon\(tm\) graphics|vega \d+ graphics|mali|adreno|apple gpu|llvmpipe/i;
const NIVEIS = [1, .75, .6],
  QUADROS = 90,     // de quantos em quantos quadros decide
  LENTO = 18.5,     // ms entre um quadro e outro. Mais que isto em 10% deles, desce
  ADIANTOU = .88,   // descer adiantou se o tempo do meio caiu ao menos este tanto
  ESPERA = 90,      // segundos sem tentar de novo, quando descer nao adiantou
  FOLGAS = [4, 64]; // de quantas em quantas medidas folgadas tenta subir. Dobra cada vez que subir nao deu

export function criaQualidade(gl, forcada = null) {
  const e = gl.getExtension('WEBGL_debug_renderer_info'),
    placa = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
    fraca = forcada ? forcada === 'baixa' : FRACA.test(placa);
  let nivel = fraca ? 1 : 0, folga = 0, espera = FOLGAS[0], subiu = false, descanso = 0, antes = null, tempos = [];
  return {
    placa, fraca, maximo: fraca ? 1280 : 1920, texturas: fraca ? 1 : 1.5,          // imagens em 1280 ou em 1920 de largura
    get rua() { return NIVEIS[nivel]; },
    // o navegador segura os quadros, e nao a placa: economia de energia, tela de 30 por segundo, janela coberta
    get preso() { return descanso > 0; },
    // ms entre um quadro e outro, so com a pagina a vista. Desce ate parar de atrasar, e sobe depois de uns 6 s folgados.
    // Se nem no menor nivel o tempo melhorou, quem segura e o navegador: volta para onde estava e descansa
    mede(ms) {
      if (ms > 250 || forcada) return;
      if (descanso > 0) { descanso -= ms / 1000; return; }
      if (tempos.push(ms) < QUADROS) return;
      const meio = [...tempos].sort((a, b) => a - b)[QUADROS >> 1], lentos = tempos.filter(t => t > LENTO).length;
      tempos = [];
      if (lentos > QUADROS * .1) {
        folga = 0;
        if (subiu) { subiu = false; espera = Math.min(FOLGAS[1], espera * 2); }
        if (nivel < 2) { antes ??= { nivel, meio }; nivel++; return; }
        if (antes && meio > antes.meio * ADIANTOU) { nivel = antes.nivel; descanso = ESPERA; }
        antes = null;
      } else {
        antes = null; subiu = false;
        if (lentos <= 2 && nivel > 0 && ++folga >= espera) { nivel--; folga = 0; subiu = true; }
      }
    },
  };
}
