// Traz um arquivo do jogo. Pela internet a rede engasga: tenta de novo, esperando mais a cada vez. Só desiste logo se o arquivo não existe.
const VEZES = 5, ESPERA = 300; // na quinta já se passaram uns 5 s

/** Como o fetch, mas teimoso. Devolve a resposta, mesmo que seja "não existe"; se a rede não voltou, falha. */
export async function busca(url, { vezes = VEZES, espera = ESPERA, pega = globalThis.fetch } = {}) {
  for (let n = 1; ; n++) {
    let r = null, erro = null; try { r = await pega(url); } catch (e) { erro = e; }
    if (r && (r.ok || r.status < 500)) return r;
    if (n >= vezes) { if (r) return r; throw erro; }
    await new Promise(ok => setTimeout(ok, espera * 2 ** (n - 1)));
  }
}
