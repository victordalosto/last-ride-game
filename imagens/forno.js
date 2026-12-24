// Roda dentro do Chrome sem janela: compila a cena uma vez, calcula cada passada, limpa e manda de volta.
const diz = t => fetch('/diz', { method: 'POST', body: String(t) });
const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
const texto = async u => (await fetch(u)).text();

function programa(gl, frag) {
  const p = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error('compilar: ' + gl.getShaderInfoLog(s) + ' contexto perdido: ' + gl.isContextLost());
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('ligar: ' + gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const a = gl.getActiveUniform(p, i);
    u[a.name.replace('[0]', '')] = { tipo: a.type, varios: a.size > 1, onde: gl.getUniformLocation(p, a.name) };
  }
  return { p, u };
}
function poe(gl, prog, nome, v) {
  const u = prog.u[nome];
  if (!u) return;
  const inteiro = u.tipo === gl.INT || u.tipo === gl.SAMPLER_2D, a = Array.isArray(v) ? v : [v];
  if (u.varios) return gl.uniform3fv(u.onde, a);                                // lista de pontos: as juntas de uma pessoa
  gl[`uniform${a.length}${inteiro ? 'i' : 'f'}v`](u.onde, a);
}
function alvo(gl, W, H, formatos) {
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.activeTexture(gl.TEXTURE15);
  const tex = formatos.map((f, i) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, W, H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
    return t; });
  gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('alvo incompleto');
  return { fb, tex, some: () => { tex.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(fb); } };
}

try {
  const cv = document.createElement('canvas'); cv.width = cv.height = 4;
  const gl = cv.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  for (const e of ['EXT_color_buffer_float', 'EXT_float_blend']) if (!gl.getExtension(e)) throw new Error('falta ' + e);
  const ri = gl.getExtension('WEBGL_debug_renderer_info'); await diz('placa: ' + gl.getParameter(ri.UNMASKED_RENDERER_WEBGL));
  const t0 = performance.now(), cena = programa(gl, await texto('/cena'));
  await diz('cena pronta em ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s');
  const fl = await texto('/limpa'),
    limpa = [0, 1, 2, 3].map(e => programa(gl, fl.replace('#version 300 es', '#version 300 es\n#define ETAPA ' + e)));
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // a tela do monitor: quase preta. O tracado entra ao vivo no jogo
  const mon = gl.createTexture();
  gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, mon);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([7, 7, 12, 255]));

  for (;;) {
    const P = await (await fetch('/proxima')).json();
    if (!P) break;
    const { W, H, n, alt, centro, u, niveis = 4 } = P, t1 = performance.now();
    const cru = alvo(gl, W, H, Array(7).fill(gl.RGBA32F));
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(cena.p); poe(gl, cena, 'uRes', [W, H]); poe(gl, cena, 'uCentro', centro);
    poe(gl, cena, 'uAlt', alt); poe(gl, cena, 'uTela', 8);
    for (const k in u) poe(gl, cena, k, u[k]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
    const px = new Float32Array(4), T = Math.max(1, Math.ceil(Math.sqrt(W * H / 130000)));
    for (let i = 0; i < n; i++) {
      poe(gl, cena, 'uFrame', i + (P.desloca || 0));
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const a = Math.floor(W * x / T), c = Math.floor(H * y / T);
        gl.scissor(a, c, Math.floor(W * (x + 1) / T) - a, Math.floor(H * (y + 1) / T) - c);
        gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush();
      }
      if (i % 4 === 3 || i === n - 1) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
    }
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    const t2 = performance.now(); let de = cru;
    const etapa = (k, nivel) => {
      const para = alvo(gl, W, H, [...Array(5).fill(gl.RGBA16F), gl.RGBA32F, gl.RGBA32F]), pr = limpa[k]; gl.useProgram(pr.p);
      ['uL0', 'uL1', 'uL2', 'uL3', 'uL4', 'uNd', 'uAl'].forEach((s, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, de.tex[i]); poe(gl, pr, s, i);
      });
      poe(gl, pr, 'uNivel', nivel); poe(gl, pr, 'uAmostras', n); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); de.some(); de = para;
    };
    etapa(0, 0);
    if (!P.cruo) { etapa(1, 0); for (let i = 0; i < niveis; i++) etapa(2, i); }
    etapa(3, 0);
    for (let k = 0; k < 7; k++) {
      gl.readBuffer(gl.COLOR_ATTACHMENT0 + k);
      const f = new Float32Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, f);
      await fetch('/cru?k=' + k, { method: 'POST', body: new Float16Array(f) });
    }
    de.some(); const e = gl.getError();
    if (e || gl.isContextLost()) throw new Error('erro gl ' + e + ' em ' + P.id);
    await fetch('/pronta', {
      method: 'POST',
      body: `${P.id} ${W}x${H} ${n} amostras: ${((t2 - t1) / 1000).toFixed(1)} s, limpeza ${((performance.now() - t2) / 1000).toFixed(1)} s`
    });
  }
  await fetch('/fim', { method: 'POST', body: 'ok' });
} catch (e) { await diz('ERRO ' + String(e.stack || e).slice(0, 2500)); await fetch('/fim', { method: 'POST', body: '' }); }
