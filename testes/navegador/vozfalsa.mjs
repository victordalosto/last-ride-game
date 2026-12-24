// O microfone falso dos roteiros de voz.
import fs from 'node:fs';
import path from 'node:path';
import { SAIDA } from './apoio.mjs';

/** Um arquivo com alguém falando "aaa-aaa" em três volumes, com silêncio em volta. Dura 8 s e repete. */
function fazVoz(arquivo) {
  const T = 48000, d = new Float32Array(T * 8), trechos = [[1.6, 3.1, -6], [3.9, 5.4, -20], [6.2, 7.7, -32]];
  let semente = 7; const chiado = () => { semente = (semente * 16807) % 2147483647; return semente / 1073741823.5 - 1; };
  for (const [de, ate, db] of trechos) {
    const bruto = []; let soma = 0;
    for (let i = de * T; i < ate * T; i++) {
      const t = i / T, f0 = 130 + 18 * Math.sin(2 * Math.PI * 1.3 * t), silaba = 0.35 + 0.65 * Math.abs(Math.sin(2 * Math.PI * 2.1 * t)); let x = 0;
      for (let h = 1; h < 40; h++) { const f = h * f0, forma = 1 / (1 + ((f - 650) / 220) ** 2) + 0.6 / (1 + ((f - 1100) / 260) ** 2) + 0.35 / (1 + ((f - 2600) / 500) ** 2) + 0.12 / (1 + ((f - 3600) / 700) ** 2); x += forma * Math.sin(2 * Math.PI * f * t + h * h); }
      x = Math.tanh(1.4 * (x + 0.15 * chiado())) * silaba; bruto.push(x); soma += x * x;
    }
    const ganho = 10 ** (db / 20) / Math.sqrt(soma / bruto.length); bruto.forEach((x, i) => { d[Math.round(de * T) + i] = Math.max(-1, Math.min(1, x * ganho)); });
  }
  const b = Buffer.alloc(44 + d.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + d.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(T, 24); b.writeUInt32LE(T * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(d.length * 2, 40);
  d.forEach((x, i) => b.writeInt16LE(Math.round((x + chiado() * 2e-4) * 32767), 44 + i * 2));
  fs.mkdirSync(path.dirname(arquivo), { recursive: true }); fs.writeFileSync(arquivo, b);
}

const arquivo = path.join(SAIDA, 'voz-falsa.wav');
/** Com isto o Chrome usa o arquivo no lugar do microfone. libera: não pergunta se pode. */
export function microfoneFalso({ libera = true } = {}) {
  if (!fs.existsSync(arquivo)) fazVoz(arquivo);
  return ['--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${arquivo}`, ...(libera ? ['--use-fake-ui-for-media-stream'] : [])];
}
