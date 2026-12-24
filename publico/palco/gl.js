// O basico do WebGL2: abrir, compilar, criar alvo e desenhar a tela cheia.
export function abre(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'
  });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  gl.getExtension('OES_texture_float_linear');
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  gl.quadrado = vao;                                              // cantos de 0 a 1, em tira
  return gl;
}

export function programa(gl, vert, frag, atributos = {}) {
  const p = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, '#version 300 es\nprecision highp float; precision highp int; precision mediump sampler2DArray;\n' + fonte);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
      throw new Error('compilar: ' + gl.getShaderInfoLog(s) + '\n' + fonte.slice(0, 300));
    gl.attachShader(p, s);
  }
  for (const [nome, i] of Object.entries(atributos)) gl.bindAttribLocation(p, i, nome);
  if (!Object.keys(atributos).length) gl.bindAttribLocation(p, 0, 'aP');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('ligar: ' + gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const a = gl.getActiveUniform(p, i);
    u[a.name.replace('[0]', '')] = { tipo: a.type, onde: gl.getUniformLocation(p, a.name), n: a.size };
  }
  return { p, u };
}

// poe os botoes do programa: numero, vetor, matriz ou lista
export function poe(gl, prog, valores) {
  for (const nome in valores) {
    const u = prog.u[nome], v = valores[nome];
    if (!u || v === undefined) continue;
    if (u.tipo === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.onde, false, v);
    else if (u.tipo === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.onde, false, v);
    else if (u.tipo === gl.FLOAT_MAT2) gl.uniformMatrix2fv(u.onde, false, v);
    else if (u.tipo === gl.FLOAT) u.n > 1 ? gl.uniform1fv(u.onde, v) : gl.uniform1f(u.onde, v);
    else if (u.tipo === gl.FLOAT_VEC2) gl.uniform2fv(u.onde, v);
    else if (u.tipo === gl.FLOAT_VEC3) gl.uniform3fv(u.onde, v); else if (u.tipo === gl.FLOAT_VEC4) gl.uniform4fv(u.onde, v);
    else gl.uniform1i(u.onde, v);
  }
}

export function textura(gl, w, h, formato, { filtro = gl.LINEAR, camadas = 0 } = {}) {
  const t = gl.createTexture(), T = camadas ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t);
  camadas ? gl.texStorage3D(T, 1, formato, w, h, camadas) : gl.texStorage2D(T, 1, formato, w, h);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, filtro);
  gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

export function alvo(gl, w, h, { formato = gl.R11F_G11F_B10F, fundura = false } = {}) {
  const fb = gl.createFramebuffer(), tex = textura(gl, w, h, formato); let z = null; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (fundura) {
    z = textura(gl, w, h, gl.DEPTH_COMPONENT24, { filtro: gl.NEAREST });
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0);
  }
  return { fb, tex, z, w, h, some() { gl.deleteTexture(tex); if (z) gl.deleteTexture(z); gl.deleteFramebuffer(fb); } };
}

export function liga(gl, unidade, tex, tipo = gl.TEXTURE_2D) { gl.activeTexture(gl.TEXTURE0 + unidade); gl.bindTexture(tipo, tex); }
export function desenhaQuadrado(gl) { gl.bindVertexArray(gl.quadrado); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
export const TELA_CHEIA = 'in vec2 aP; out vec2 vUv; void main(){ vUv=aP; gl_Position=vec4(aP*2.-1.,0.,1.); }';
// uma imagem ou canvas que nao muda mais
export function texturaDe(gl, img) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
