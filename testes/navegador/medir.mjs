// Mede se cabe num notebook, sem ter um: o renderizador por software faz as vezes da placa fraca, e o processador roda 4 vezes mais lento.
// uso: node testes/navegador/medir.mjs [cena ...]      Orcamento: cena ate 12 ms, rua a 768 x 432 ate 6 ms, JavaScript ate
// 5 ms, tudo ate 30 MB
import fs from 'node:fs'; import path from 'node:path';
import { abreChrome, abreJogo, vigia, JOGO, SAIDA } from './chrome.mjs';
import { VISOES } from '../apoio/visoes.js';

const CENAS = {
  treino: ['treinoVolante', 'treinoFerida'], volante: ['volanteNoite'], corte: ['corteAndando'], cirurgia: ['cirurgiaPuxada'],
  van: ['vanFalando'], caixinha: ['caixinha'], porta: ['porta'], massagem: ['massagem'],
  manual: ['cirurgiaManual'], arma: ['arma'], fogo: ['fogoGrande'], fumaca: ['cirurgiaFumaca'],
  // com os acasos: quem passa na rua, de cada janela, e a abelha
  volante_ovo: ['volante_ovo'], arma_ovo: ['arma_ovo'], porta_ovo: ['porta_ovo'], volante_radio: ['volante_radio'], cirurgia_abelha: ['cirurgia_abelha']
},
  COM_RUA = new Set(['treino', 'volante', 'arma', 'volante_ovo', 'arma_ovo', 'volante_radio']),
  TELAS = [['sala', 'pronta'], ['fim', 'cerco'], ['fim', 'ganhou'], ['fim', 'coracao']];
const quais = process.argv.slice(2).filter(a => !a.startsWith('--')),
  quer = n => !quais.length || quais.includes(n), jogo = await abreJogo();
let falhou = 0;
const linha = (nome, valor, limite, un, obs = '') => {
  const mal = valor > limite;
  if (mal) falhou++;
  console.log(`  ${mal ? 'PASSA' : 'ok   '} ${nome.padEnd(34)} ${valor.toFixed(2).padStart(7)} ${un}   (ate ${limite})${obs}`);
};

// Vai para a pagina. O renderizador por software divide o processador com o que mais estiver aberto, entao cada rodada e cercada
// por uma regua, uma conta que custa sempre o mesmo: so vale a rodada em que a regua diz que o processador estava livre.
// Com placa de video a regua dura uma fracao de milissegundo e nao serve de criterio: valem todas
const instrumentos = () => {
  const gl = document.createElement('canvas').getContext('webgl2'), px = new Uint8Array(4), P = gl.createProgram();
  gl.canvas.width = 640; gl.canvas.height = 360;
  for (const [t, s] of [
    [gl.VERTEX_SHADER, 'void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.); }'],
    [
      gl.FRAGMENT_SHADER,
      'precision highp float; out vec4 o; void main(){ vec3 p=gl_FragCoord.xyx*.01; for(int i=0;i<60;i++) p=sin(p.yzx*1.7+p); o=vec4(p,1.); }'
    ]
  ]) {
    const S = gl.createShader(t);
    gl.shaderSource(S, '#version 300 es\n' + s); gl.compileShader(S); gl.attachShader(P, S);
  }
  gl.linkProgram(P);
  const regua = () => {
    gl.viewport(0, 0, 640, 360); gl.useProgram(P);
    const t = performance.now();
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return performance.now() - t;
  };
  window.__livre = 1e9; window.__regua = regua;
  // quadro: desenha um. espera: so volta quando a placa acabou. A melhor de 8 rodadas com o processador livre, ou a melhor
  // de todas depois de 14 s
  window.__mede = async (quadro, espera) => {
    for (let i = 0; i < 12; i++) quadro();
    espera(); let livre = 1e9, todas = 1e9, boas = 0;
    for (const fim = performance.now() + 14000; performance.now() < fim && boas < 8;) {
      const a = regua(), t = performance.now();
      for (let i = 0; i < 6; i++) quadro();
      espera();
      const ms = (performance.now() - t) / 6, r = Math.max(a, regua());
      window.__livre = Math.min(window.__livre, r); todas = Math.min(todas, ms);
      if (window.__livre < 1 || r < window.__livre * 1.2) { boas++; livre = Math.min(livre, ms); }
      await new Promise(ok => setTimeout(ok, 30));
    }
    return { ms: boas ? livre : todas, ocupado: boas < 3 };
  };
};
const calibra = async () => {
  for (const fim = performance.now() + 4000; performance.now() < fim; await new Promise(ok => setTimeout(ok, 10)))
    window.__livre = Math.min(window.__livre, window.__regua());
  return window.__livre;
};

const medePlaca = async (nome, visoes, escala) => {
  const [{ criaPalco }, { criaVolante }, { criaCirurgia }, { criaElenco }] = await Promise.all([
    import('/palco/palco.js'), import('/cenas/volante.js'), import('/cenas/cirurgia.js'),
    import('/cenas/elenco.js')
  ]);
  const cv = document.createElement('canvas');
  cv.style.cssText = 'width:1280px;height:720px;display:block'; document.body.replaceChildren(cv);
  const palco = criaPalco(cv, { qualidade: 'baixa' }), gl = palco.gl;
  Object.defineProperty(palco.qualidade, 'rua', { value: escala });
  const elenco = criaElenco(palco), daFuga = async v => {
    const c = await elenco.pede(v.eu.func ?? 'van', v.eu.prof), t = v.eu.manual && await elenco.pede('manual', v.eu.prof);
    if (v.eu.func === 'fogo') await palco.comp.carrega('fogo/' + v.fogo.onde);
    return { desenha(v, ev, vista, dt) {
      const r = c.desenha(v, ev, vista, dt);
      if (t) t.desenha(v, v.eu.func ?? 'van', vista, dt);
      return r;
    } };
  };
  const inteira = { tela: [0, 0, 1280, 720], mundo: [0, 0, 1280, 720] }, V = visoes.map(v => structuredClone(v));
  const partes = nome === 'treino' ? [
    {
      cena: await criaVolante(palco, 'moto', { treino: true }), v: V[0], ev: [],
      vista: { tela: [0, 0, 640, 720], mundo: [290, 0, 640, 720] }
    },
    { cena: await criaCirurgia(palco), v: V[1], ev: [], vista: { tela: [640, 0, 640, 720], mundo: [320, 0, 640, 720] } }
  ]
    : [{ cena: await daFuga(V[0]), v: V[0], ev: [], vista: inteira }];
  const px = new Uint8Array(4), quadro = () => {
    for (const v of V) { v.tique++; if (v.rua) { v.rua.z += .3; for (const c of [...v.rua.carros, ...v.rua.viaturas, ...(v.rua.passa ? [v.rua.passa] : [])]) c.z += .3; } }
    palco.quadro(partes, 1 / 60);
  };
  // o que e dos acasos so desce quando aparece: espera chegar, para nao medir a cena sem ele
  if (nome.includes('_')) for (let i = 0; i < 40; i++) { quadro(); await new Promise(ok => setTimeout(ok, 50)); }
  return {
    ...await window.__mede(quadro, () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)),
    erro: gl.getError(), mb: palco.comp.memoria(), placa: palco.qualidade.placa
  };
};
// sala e fim sao telas inteiras: mede do jeito que o jogo as abre
const medeTela = async (tela, visao) => {
  const m = await import('/testes/apoio/visoes.js');
  await window.__uc.mostra(tela, (tela === 'sala' ? m.SALAS : m.FINS)[visao]);
  const { tela: T, palco: { gl } } = window.__uc, px = new Uint8Array(4);
  let agora = performance.now();
  return window.__mede(() => T.quadro(agora += 16.7, 1 / 60), () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px));
};
const medeRua = async (v, w, h) => {
  const [{ abre }, { criaRua }] = await Promise.all([import('/palco/gl.js'), import('/palco/rua.js')]);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h; document.body.replaceChildren(cv);
  const gl = abre(cv), rua = await criaRua(gl, { perto: 11 }), px = new Uint8Array(4);
  v = structuredClone(v);
  const quadro = () => {
    v.tique++; v.rua.z += .3;
    for (const c of [...v.rua.carros, ...v.rua.viaturas]) c.z += .3;
    rua.escala = 1;
    rua.desenha(v, { mundo: [0, 0, 1280, 720], espelho: null, corpo: { giro: 0, arfa: 0, rola: 0, sobe: 0 }, pisca: 1, dt: 1 / 60 }, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); rua.cola();
  };
  return window.__mede(quadro, () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px));
};

// roda na pagina: faz de conta que o tempo entre quadros vem da placa ou do navegador, e ve o que o jogo decide
const testaQualidade = async () => {
  const { criaQualidade } = await import('/palco/qualidade.js'), { veredito } = await import('/cenas/medir.js');
  const joga = (ms, segundos, placa = 'NVIDIA de mentira') => {
    const q = criaQualidade({ getExtension: () => null, getParameter: () => placa, RENDERER: 1 }), niveis = [];
    for (let t = 0; t < segundos * 1000;) { const m = ms(q.rua); q.mede(m); t += m; if (niveis.at(-1) !== q.rua) niveis.push(q.rua); }
    return { rua: q.rua, preso: q.preso, trocas: niveis.length };
  };
  const tela = c => Math.ceil(c / 16.7) * 16.7, parte = (media, custo) => [{ media, tipico: media, pior: media * 1.05, custo }];                  // a tela so troca de 16,7 em 16,7 ms
  return {
    presoEm30: joga(() => 33.3, 60), presoNaFraca: joga(() => 33.3, 60, 'Intel UHD'), sobra: joga(() => 16.7, 60),
    placaLenta: joga(rua => tela(4 + 22 * rua * rua), 60), placaNoFim: joga(rua => tela(9 + 14 * rua * rua), 240),
    diz: [veredito(parte(33.3, 2)), veredito(parte(16.7, 2)), veredito(parte(22, 19)), veredito(parte(50, 44))].map(v => v.titulo)
  };
};
// roda antes da pagina: um navegador que so entrega um quadro sim, outro nao
const seguraQuadros = () => { const pede = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => pede(() => pede(f)); };

try {
  if (quer('limite')) {
    const nav = await abreChrome(), pg = await nav.newPage(), erros = vigia(pg);
    await pg.goto(jogo.url); await pg.waitForSelector('.entrada');
    const q = await pg.evaluate(testaQualidade), certo = (nome, sim, obs) => { if (!sim) falhou++; console.log(`  ${sim ? 'ok   ' : 'FALHA'} ${nome}${sim ? '' : '  ' + JSON.stringify(obs)}`); };
    console.log('\nquem segura os quadros, a placa ou o navegador');
    certo('navegador preso em 30: a rua volta ao tamanho de antes', q.presoEm30.rua === 1 && q.presoEm30.preso, q.presoEm30);
    certo('o mesmo numa placa fraca', q.presoNaFraca.rua === .75 && q.presoNaFraca.preso, q.presoNaFraca);
    certo('com folga, nada muda', q.sobra.rua === 1 && q.sobra.trocas === 1, q.sobra);
    certo('placa lenta: a rua diminui e fica', q.placaLenta.rua < 1 && !q.placaLenta.preso, q.placaLenta);
    certo('placa no limite: nao fica subindo e descendo', q.placaNoFim.rua < 1 && q.placaNoFim.trocas < 14, q.placaNoFim);
    certo('o que a tela diz', /segurando em 30 quadros/.test(q.diz[0]) && q.diz[1] === 'Roda liso.' && q.diz[2] === 'Dá para jogar.' && q.diz[3] === 'Vai ficar pesado.', q.diz);
    await pg.evaluateOnNewDocument(seguraQuadros); await pg.goto(jogo.url + '/?medir=.3'); await pg.waitForSelector('.medida', { timeout: 40000 });
    const texto = await pg.$eval('.medida', e => e.innerText), rua = await pg.evaluate(() => window.__uc.palco.qualidade.rua);
    certo('?medir num navegador que segura os quadros', /segurando em \d+ quadros por segundo/.test(texto) && rua === 1, { rua, texto });
    await new Promise(ok => setTimeout(ok, 600)); await pg.screenshot({ path: path.join(SAIDA, 'medir-navegador-segurando.png') });
    if (erros.length) { falhou++; console.log('  console:', erros.slice(0, 3)); }
    await nav.close();
  }
  for (const notebook of [true, false]) {
    const nav = await abreChrome({ notebook, mede: true }), pg = await nav.newPage(), erros = vigia(pg);
    await pg.goto(jogo.url); await pg.waitForSelector('.entrada'); await pg.evaluate(instrumentos);
    const livre = await pg.evaluate(calibra), diz = r => r.ocupado ? '  computador ocupado: medida incerta' : '';
    let placa = '', mb = 0;
    console.log(notebook
      ? `\nnotebook, estimado pelo renderizador por software (ms por quadro, 1280 x 720). Regua: ${livre.toFixed(2)} ms`
      : '\nesta maquina');
    for (const [tela, visao] of TELAS.filter(([t]) => quer(t))) {
      const r = await pg.evaluate(medeTela, tela, visao);
      linha(`${tela} (${visao})`, r.ms, 12, 'ms', diz(r));
    }
    for (const nome of Object.keys(CENAS).filter(quer)) for (const escala of notebook && COM_RUA.has(nome) ? [1, .75, .6] : [1]) {
      const r = await pg.evaluate(medePlaca, nome, CENAS[nome].map(n => VISOES[n]), escala);
      placa = r.placa;
      if (r.erro) { falhou++; console.log('  erro da placa em', nome, r.erro); }
      linha(
        nome + (COM_RUA.has(nome) ? `, rua a ${Math.round(escala * 100)}%` : ''),
        r.ms, notebook && escala > .75 && COM_RUA.has(nome) ? 16 : 12, 'ms', diz(r)
      );
      mb = Math.max(mb, r.mb);
    }
    if (notebook) {
      const r = await pg.evaluate(medeRua, VISOES.volanteNoite, 768, 432);
      linha('so a rua, a 768 x 432', r.ms, 6, 'ms', diz(r));
    }
    console.log(`  placa: ${placa}. Imagens da cena mais pesada: ${Math.round(mb)} MB na placa`);
    if (erros.length) { falhou++; console.log('  console:', erros.slice(0, 3)); }
    await nav.close();
  }

  // JavaScript por quadro no treino de verdade, com o processador 4 vezes mais lento, e o peso do que desce
  const nav = await abreChrome(), pg = await nav.newPage(), cdp = await pg.createCDPSession();
  let bytes = 0;
  await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
  await pg.goto(jogo.url + '/?semente=3&qualidade=baixa'); await pg.waitForSelector('.entrada');
  await new Promise(r => setTimeout(r, 1500));
  const entrada = bytes / 1048576;
  await pg.click('[data-a=treinar]'); await pg.waitForSelector('.placar');
  await new Promise(r => setTimeout(r, 800));
  const treino = bytes / 1048576;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  // o mesmo codigo da de 3 a 10 ms conforme o processador esteja acordado ou poupando energia. Vale o melhor, como na placa
  const js = await pg.evaluate(async () => {
    const t = window.__uc.tela, f = t.quadro, media = L => L.reduce((s, x) => s + x, 0) / L.length, segundos = [];
    let L = [];
    t.quadro = (...a) => { const i = performance.now(); f.apply(t, a); L.push(performance.now() - i); };
    for (let k = 0; k < 12; k++) { L = []; await new Promise(r => setTimeout(r, 1000)); segundos.push(L); }
    t.quadro = f; segundos.sort((a, b) => media(a) - media(b));
    const boas = segundos.slice(0, 3).flat().sort((a, b) => a - b);
    return { media: media(boas), p99: boas[Math.floor(boas.length * .99)], pior: media(segundos.at(-1)) };
  });
  console.log(`\nno treino, processador 4 vezes mais lento (os 3 melhores segundos de 12. O pior deu ${js.pior.toFixed(1)} ms)`);
  linha('JavaScript por quadro, media', js.media, 5, 'ms'); linha('JavaScript, 1% pior', js.p99, 12, 'ms');
  const tudo = (function soma(d) {
    return fs.readdirSync(d, { withFileTypes: true }).reduce((s, f) =>
      s + (f.isDirectory() ? soma(path.join(d, f.name)) : fs.statSync(path.join(d, f.name)).size), 0);
  })(path.join(JOGO, 'publico')) / 1048576;
  console.log('\no que desce'); linha('ate a entrada', entrada, 3, 'MB');
  linha('ate jogar o treino', treino, 25, 'MB'); linha('o jogo inteiro, sem compactar', tudo, 30, 'MB');
  await nav.close();
} catch (e) { falhou++; console.error(e); } finally { await jogo.fecha(); }
console.log(falhou ? `\n${falhou} acima do orcamento` : '\ntudo dentro do orcamento'); process.exitCode = falhou ? 1 : 0;
