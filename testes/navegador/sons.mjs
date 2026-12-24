// Toca cada som num OfflineAudioContext, o feito por código e a gravação: não é silêncio, não estoura, dura o que deve e não se confunde com outro.
import fs from 'node:fs';
import path from 'node:path';
import { navegador, servidor, roteiro, SAIDA } from './apoio.mjs';

const { confere, fim } = roteiro('sons'), s = await servidor(), b = await navegador();
try {
  const page = await b.newPage(); await page.goto(s.base + '/config.json');
  const medidas = await page.evaluate(async () => {
    const m = await import('/som.js'), T = 24000, saida = [];
    const mede = async (nome, seg, monta, resto = {}) => {
      const ctx = new OfflineAudioContext(1, T * seg, T), dura = await monta(ctx), d = (await ctx.startRendering()).getChannelData(0);
      let pico = 0, soma = 0, ultima = 0; const banda = new Float32Array(24);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (!Number.isFinite(a)) pico = Infinity; if (a > pico) pico = a; soma += a * a; if (a > .004) ultima = i / T; }
      // assinatura: energia em 12 faixas de frequência (Goertzel) e em 12 pedaços do tempo
      for (let k = 0; k < 12; k++) { const f = 60 * 1.6 ** k, w = 2 * Math.cos(2 * Math.PI * f / T); let a = 0, c = 0; for (let i = 0; i < d.length; i++) { const x = d[i] + w * a - c; c = a; a = x; } banda[k] = Math.sqrt(Math.max(0, a * a + c * c - w * a * c)) * Math.min(1, (f / 700) ** 1.3); } // o ouvido liga menos para o grave
      for (let i = 0; i < d.length; i++) banda[12 + Math.min(11, Math.floor(i / T / 1.5 * 12))] += d[i] * d[i];
      saida.push({ nome, dura, pico, rms: Math.sqrt(soma / d.length), ultima, banda: [...banda], ...resto, som: [...d.subarray(0, Math.min(d.length, T * 1.5))].map(x => Math.round(x * 32767)) });
    };
    const variantes = { clac: [{ n: 1 }, { n: 4 }], choque: [{ ok: true }, { ok: false }], massagem: [{ boa: true }, { boa: false }], tranco: [{ forca: .3 }, { forca: 1 }], monitor: [{}, { torto: 1 }], encontrao: [{}, { pesado: true }], recarrega: [{ dura: 1.5 }, { dura: .8 }], arrebenta: [{ n: 1 }, { n: 4 }], fala: [{ texto: 'Viatura na esquerda!', f: 98, grita: true }, { texto: 'Aqui tem um polvo bravo.', f: 126 }, { texto: 'Menos uma!', f: 196 }], beco: [{}, { sai: true }] };
    for (const nome of m.NOMES) for (const op of variantes[nome] ?? [{}]) await mede(nome + (Object.keys(op).length ? ' ' + JSON.stringify(op) : ''), nome === 'trilha' ? 19 : nome === 'alarme' ? 3.4 : 2.2, ctx => m.tocaEm(ctx, nome, .01, op));
    const vol = { motor: .3, rua: .07, vento: .25, sirenes: .5, roubada: .5, linha: 1, lamina: 1, chamas: .7, jato: 1 };
    for (const nome of m.NOMES_DOS_LACOS) await mede('laço ' + nome, 2, ctx => { m.lacoEm(ctx, nome)(0, vol[nome], nome === 'lamina' ? .5 : 18); return 2; }, { laco: true });
    return saida;
  });
  const T = 24000, wav = d => { const h = Buffer.alloc(44 + d.length * 2); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(T, 24); h.writeUInt32LE(T * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length * 2, 40); d.forEach((x, i) => h.writeInt16LE(Math.max(-32768, Math.min(32767, x)), 44 + i * 2)); return h; };
  fs.mkdirSync(path.join(SAIDA, 'sons'), { recursive: true });
  for (const m of medidas) {
    fs.writeFileSync(path.join(SAIDA, 'sons', m.nome.replace(/[^\wç]+/g, '-') + '.wav'), wav(m.som));
    const erros = [m.pico < .03 && 'silêncio', !(m.pico < 1.9) && 'estoura', !m.laco && m.ultima > m.dura + .12 && `passa da hora (${m.ultima.toFixed(2)} s)`, !m.laco && m.ultima < m.dura * .3 && 'acaba cedo'].filter(Boolean);
    confere(!erros.length, `${m.nome.padEnd(26)} pico ${m.pico.toFixed(2)}  dura ${m.dura.toFixed(2)} s, ouve-se até ${m.ultima.toFixed(2)} s${m.laco ? `  média ${(20 * Math.log10(m.rms)).toFixed(0)} dB` : ''} ${erros.join(', ')}`);
  }
  // sons curtos têm de se distinguir: compara a forma, sem o volume. Os dos menus são os da van de propósito
  const DOS_MENUS = new Set(['escolhe', 'cartao', 'volta', 'chega', 'saiu', 'parte']);
  const forma = m => { const a = m.banda.slice(0, 12), t = m.banda.slice(12), n = v => { const s = Math.hypot(...v) || 1; return v.map(x => x / s); }; return [...n(a), ...n(t)]; };
  const parecidos = [];
  medidas.forEach((a, i) => medidas.slice(i + 1).forEach(c => { if (a.nome.split(' ')[0] === c.nome.split(' ')[0] || a.laco !== c.laco || DOS_MENUS.has(a.nome) || DOS_MENUS.has(c.nome)) return; const A = forma(a), C = forma(c), p = A.reduce((s, x, k) => s + x * C[k], 0) / 2; if (p > .985) parecidos.push(`${a.nome} e ${c.nome} (${p.toFixed(3)})`); }));
  // as gravações: abrem, começam logo, não estouram, e as variações de um mesmo som têm o mesmo volume
  const gravadas = await page.evaluate(async () => {
    const G = await import('/gravacoes.js'), m = await import('/som.js'), T = 48000, abre = x => new OfflineAudioContext(1, 1, T).decodeAudioData(x), g = G.criaGravacoes({ abre }), db = x => 10 * Math.log10(x + 1e-12);
    const vozes = [...G.VOZ_DO_AMIGO, ...['moto', 'cir', 'ati'].flatMap(G.vozesDe)]; await g.traz([...G.BARULHOS, ...G.LACOS_ARQ, ...G.arquivosDe('parte'), ...vozes], true, 12);
    /** O pedaço mais forte, em janelas de 0,4 s. */
    const forca = d => { const n = T * .4; let s = 0, alto = 0; for (let i = 0; i < d.length; i++) { s += d[i] * d[i]; if (i >= n) s -= d[i - n] * d[i - n]; alto = Math.max(alto, s); } return db(alto / n); };
    const arquivos = [...G.BARULHOS, ...G.LACOS_ARQ, ...vozes].map(nome => { const q = g.pronta(nome); if (!q) return { nome }; const d = q.b.getChannelData(0); let pico = 0; for (const x of d) pico = Math.max(pico, Math.abs(x)); return { nome, dura: q.b.duration, de: q.de, pico, forca: forca(d) }; });
    const pega = (arq, n) => g.pronta(g.escolhe(arq, n)), sons = [];
    for (const nome of Object.keys(G.GRAVADOS).filter(n => !['explosao', 'alarme', 'corre', 'arrancada', 'trilha'].includes(n))) { const op = {}, ctx = new OfflineAudioContext(1, T * 3, T), dura = m.gravadoEm(ctx, G.GRAVADOS[nome](op) ?? [], pega, .01, ctx.destination), d = (await ctx.startRendering()).getChannelData(0); let pico = 0; for (const x of d) pico = Math.max(pico, Math.abs(x)); sons.push({ nome, dura, pico, forca: forca(d) }); }
    const lacos = [], volume = { motor: .3, rua: .07, vento: .25, sirenes: .5, roubada: .5, chamas: .7, jato: 1, lamina: 1 };
    for (const arq of G.LACOS_ARQ) { const nome = arq.split('/')[1], ctx = new OfflineAudioContext(1, T * 20, T); m.lacoGravado(ctx, nome, g.pronta(arq), ctx.destination)(0, volume[nome], nome === 'lamina' ? 0 : 18); const d = (await ctx.startRendering()).getChannelData(0), P = T / 20, e = []; for (let i = T * 2; i + P <= d.length; i += P) { let s = 0; for (let k = i; k < i + P; k++) s += d[k] * d[k]; e.push(db(s / P)); } const o = [...e].sort((a, b) => a - b); lacos.push({ nome, forca: forca(d.subarray(T * 2)), buraco: o[o.length >> 1] - o[0], onde: e.map((x, i) => x < o[0] + 1 ? +(2 + i * .05).toFixed(2) : 0).filter(Boolean) }); }
    return { arquivos, sons, lacos };
  });
  const ruins = gravadas.arquivos.filter(a => !a.dura || a.pico < .08 || a.pico > 1.25 || a.de > .12 || a.forca < -42);
  confere(!ruins.length, `${gravadas.arquivos.length} gravações abrem, começam em até 0,12 s e não estouram ${ruins.map(r => JSON.stringify(r)).join(' ')}`);
  for (const q of gravadas.sons) confere(q.dura > .1 && q.pico > .03 && q.pico < 2.2, `gravação ${q.nome.padEnd(12)} pico ${q.pico.toFixed(2)}  dura ${q.dura.toFixed(2)} s  ${q.forca.toFixed(0)} dB`);
  for (const q of gravadas.lacos) confere(q.buraco < (['sirenes', 'roubada'].includes(q.nome) ? 14 : 9) && q.forca > -45 && q.forca < -8, `laço ${q.nome.padEnd(8)} ${q.forca.toFixed(0)} dB, sem falha na volta (o instante mais baixo, ${q.buraco.toFixed(0)} dB abaixo do normal${q.buraco > 9 ? ', aos ' + q.onde : ''})`);
  // a abertura inteira, como sai na caixa: nada estoura, nada some, a explosão é o ponto mais alto e dá para entender quem fala
  const abertura = await page.evaluate(async () => {
    const m = await import('/som.js'), G = await import('/gravacoes.js'), { SONS, GRAVACOES } = await import('/cenas/intro.js'), T = 48000, seg = 18.6, g = G.criaGravacoes({ abre: x => new OfflineAudioContext(1, 1, T).decodeAudioData(x) }); await g.traz(GRAVACOES, true, 8);
    const toca = async (quais, com) => { const ctx = new OfflineAudioContext(1, T * seg, T), mesa = ctx.createGain(); com ? m.fechaMesa(ctx, mesa) : mesa.connect(ctx.destination); mesa.gain.value = .8;
      for (const { t, nome, op } of SONS.filter(quais)) { const v = ctx.createGain(); v.gain.value = op.vol ?? 1; v.connect(mesa); const partes = nome.includes('/') ? [{ arq: nome, quantos: 0, db: 0, fixo: true }] : G.GRAVADOS[nome]?.(op); if (!(partes && m.gravadoEm(ctx, partes, (a, n) => g.pronta(g.escolhe(a, n, () => 0)), t + .01, v))) m.tocaEm(ctx, nome, t + .01, op, v); }
      return (await ctx.startRendering()).getChannelData(0); };
    const d = await toca(() => true, true), P = T / 4, passos = []; let pico = 0; for (let i = 0; i < d.length; i++) pico = Math.max(pico, Math.abs(d[i]));
    for (let i = 0; i + P <= d.length; i += P) { let e = 0; for (let k = i; k < i + P; k++) e += d[k] * d[k]; passos.push(10 * Math.log10(e / P + 1e-9)); }
    // quanto cada voz passa acima do resto, só nos agudos em que se entende a fala
    const agudo = async x => { const ctx = new OfflineAudioContext(1, x.length, T), b = ctx.createBuffer(1, x.length, T), n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); b.copyToChannel(x, 0); n.buffer = b; f.type = 'highpass'; f.frequency.value = 900; n.connect(f); f.connect(ctx.destination); n.start(); return (await ctx.startRendering()).getChannelData(0); };
    const vozes = [], resto = await agudo(await toca(s => !s.nome.includes('/'), false)); for (const s of SONS.filter(s => s.nome.includes('/'))) { const so = await agudo(await toca(q => q === s, false)), a = Math.floor(s.t * T), z = Math.min(so.length, a + T * 2); let v = 0, r = 0; for (let i = a; i < z; i++) { v += so[i] ** 2; r += resto[i] ** 2; } vozes.push({ nome: s.nome, acima: 10 * Math.log10(v / r) }); }
    return { pico, passos, vozes, falta: GRAVACOES.filter(a => !g.pronta(a)), som: [...d].filter((_, i) => i % 2 === 0).map(x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)), pede: SONS.map(s => s.nome).filter(n => !n.includes('/') && !m.NOMES.includes(n)) };
  });
  fs.writeFileSync(path.join(SAIDA, 'sons', 'abertura.wav'), wav(abertura.som)); const { passos } = abertura, alto = passos.indexOf(Math.max(...passos)) / 4, meio = passos.slice(2, 71); // de 0,5 a 17,75 s
  confere(!abertura.pede.length && !abertura.falta.length && abertura.pico < 1.05, `abertura: 18 s, pico ${abertura.pico.toFixed(2)} ${abertura.pede} ${abertura.falta}`); confere(alto >= 3.75 && alto <= 4.75, `abertura: o ponto mais alto é a explosão (aos ${alto} s, ${Math.max(...passos).toFixed(0)} dB)`);
  for (const q of abertura.vozes) confere(q.acima > (q.nome.endsWith('respira') ? -12 : -5.5), `abertura: ${q.nome.padEnd(28)} ${q.acima.toFixed(0)} dB em cima do resto`);
  confere(Math.min(...meio) > -52, `abertura: nenhum quarto de segundo mudo (o mais baixo, ${Math.min(...meio).toFixed(0)} dB, aos ${(meio.indexOf(Math.min(...meio)) + 2) / 4} s)`);
  confere(!parecidos.length, `nenhum par de sons quase igual ${parecidos.join('; ')}`);
  // a música dos menus dá a volta sem se notar: em volta do fim do laço e em volta do começo, o som é o mesmo
  const musica = await page.evaluate(async () => {
    const { MUSICA } = await import('/gravacoes.js'), T = 48000, b = await new OfflineAudioContext(1, 1, T).decodeAudioData(await (await fetch(`/sons/${MUSICA.arq}.mp3`)).arrayBuffer()), d = b.getChannelData(0), [de, ate] = MUSICA.volta, n = T * .1; let xy = 0, xx = 0, yy = 0;
    for (let i = -n; i < n; i++) { const x = d[Math.round(de * T) + i], y = d[Math.round(ate * T) + i]; xy += x * y; xx += x * x; yy += y * y; } const salto = Math.abs(d[Math.round(ate * T) - 1] - d[Math.round(de * T) - 1]); return { dura: b.duration, ate, igual: xy / Math.sqrt(xx * yy), salto };
  });
  confere(musica.dura > musica.ate + .1 && musica.igual > .97 && musica.salto < .03, `a música dos menus emenda sem se notar (${musica.igual.toFixed(3)} igual, salto de ${musica.salto.toFixed(4)})`);
} finally { await b.close(); await s.fecha(); }
process.exitCode = fim() ? 0 : 1;
