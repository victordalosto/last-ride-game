// Le as malhas de publico/malhas (feitas por imagens/malhas.mjs) e desenha muitas copias de uma vez.
import { busca } from '../busca.js';
const CAB = 40;
export async function carregaMalha(gl, nome) {
  const r = await busca(`/malhas/${nome}.bin`);
  if (!r.ok) throw new Error('falta a malha ' + nome);
  const buf = await r.arrayBuffer(), d = new DataView(buf);
  const nv = d.getUint32(0, true), ni = d.getUint32(4, true), t = d.getUint32(8, true),
    f = o => [0, 4, 8].map(k => d.getFloat32(o + k, true));
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), inst = gl.createBuffer(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, CAB, nv * 12), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, CAB + nv * 12), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.UNSIGNED_SHORT, false, 12, 6);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 12, 8);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, 12, 11);
  // de cada copia: x, z, giro, tipo  e  cor rgb, estado (freio, giroflex, farol alto)
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  for (const [i, n, o] of [[4, 4, 0], [5, 4, 16]]) {
    gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  return { min: f(12), tam: f(24), desenha(copias) {
    if (!copias.length) return;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(copias.flat()), gl.DYNAMIC_DRAW);
    gl.drawElementsInstanced(gl.TRIANGLES, ni, t === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, copias.length);
  }, triangulos: ni / 3 };
}
