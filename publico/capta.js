// A voz pelo servidor, para quando os navegadores não conseguem conversar direto. Roda na linha de áudio (AudioWorklet).
// 16 mil amostras por segundo, em pacotes de 20 ms, com a lei mu, que guarda cada amostra em um byte.
const TAXA = 16000, PACOTE = 320, FILA = TAXA, FOLGA = TAXA * 0.06, DEMAIS = TAXA * 0.2;

const aperta = v => (v < 0 ? 0x80 : 0) | Math.round(127 * Math.log(1 + 255 * Math.min(1, Math.abs(v))) / Math.log(256));
const solta = u => (u & 0x80 ? -1 : 1) * (256 ** ((u & 127) / 127) - 1) / 255;

registerProcessor('capta', class extends AudioWorkletProcessor {
  pacote = new Uint8Array(PACOTE); cheio = 0; soma = 0; quantas = 0; resto = 0;
  process([entrada]) {
    const razao = sampleRate / TAXA;
    for (const v of entrada[0] ?? []) {
      this.soma += v; this.quantas++; this.resto++;
      if (this.resto < razao) continue;
      this.resto -= razao; // 44.100 não divide por 16.000: sem guardar a sobra, a voz sairia mais grossa
      this.pacote[this.cheio++] = aperta(this.soma / this.quantas);
      this.soma = this.quantas = 0;
      if (this.cheio === PACOTE) { this.port.postMessage(this.pacote.slice()); this.cheio = 0; }
    }
    return true;
  }
});

/** Toca o que chega com 60 ms de folga. Se a fila passa de 200 ms, pula para a frente em vez de falar atrasado. */
registerProcessor('toca', class extends AudioWorkletProcessor {
  fila = new Float32Array(FILA); escreve = 0; le = 0; tocando = false;
  constructor() {
    super();
    this.port.onmessage = ({ data }) => { for (const u of data) this.fila[this.escreve++ % FILA] = solta(u); };
  }
  process(_, [[sai]]) {
    const passo = TAXA / sampleRate, tem = this.escreve - this.le;
    if (!this.tocando && tem > FOLGA) this.tocando = true;
    if (tem > DEMAIS) this.le = this.escreve - FOLGA;
    for (let i = 0; i < sai.length; i++) {
      if (!this.tocando || this.escreve - this.le <= 2) { this.tocando = false; sai[i] = 0; continue; }
      const a = Math.floor(this.le), t = this.le - a;
      sai[i] = this.fila[a % FILA] * (1 - t) + this.fila[(a + 1) % FILA] * t;
      this.le += passo;
    }
    return true;
  }
});
