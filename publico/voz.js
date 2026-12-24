// A voz: microfone, teste do "segura!", conversa direta entre os navegadores, plano B pelo servidor, distância e abafado.
/*
O QUE AS CENAS CHAMAM

  import { criaVoz } from './voz.js';

  const voz = criaVoz({ rede, som });
  await voz.microfone()          dentro de um clique. { ok, motivo: null | 'negado' | 'sem' | 'inseguro', texto }   texto: o aviso pronto
  await voz.testa(aoMedir)       o "segura!": 1 s de silêncio e depois o grito. aoMedir({ fase: 'silencio' | 'grito', nivel: 0..1 }) a cada quadro
                                 devolve { ok, piso, grito, texto }. ok false: texto diz "Mais alto!". Com ok, chame rede.pronto({ mic: true, piso, grito })
  voz.nivel                      o seu, agora: 0 calado, 1 cochicho, 2 fala, 3 grito
  voz.medidor                    0..1, para desenhar uma barra
  voz.quadro(v)                  uma vez por quadro, com a visão: aplica distância, parede e barulho em cada voz
  voz.mudo(true | false)
  voz.caminho(lugar)             'direta' | 'servidor' | null, por onde passa a voz com aquela pessoa

  Depois de microfone(), com ou sem microfone, a conversa começa sozinha com quem está na sala. Quem disse que joga sem
  (rede.pronto({ mic: false })) ouve os outros do mesmo jeito, sem precisar chamar nada. E quem recarrega a página volta falando.
*/
import { VOZ } from '../regras/numeros.js';
import { nivelDaVoz, testeDaVoz } from '../regras/voz.js';

const JOGA_IGUAL = 'Sem microfone você joga igual, só não fala.';
const AVISOS = {
  inseguro: `O navegador só libera o microfone em endereço com https. ${JOGA_IGUAL}`,
  negado: `O navegador não deixou usar o microfone. ${JOGA_IGUAL}`,
  sem: `Nenhum microfone encontrado. ${JOGA_IGUAL}`,
};
const SILENCIO = -90, MEDE = 30; // dB, e milissegundos entre uma medida e outra
const MEDIDA = 'uc-voz'; // o silêncio e o grito de quem usa este navegador, para quem volta não gritar de novo
const media = l => l.reduce((s, x) => s + x, 0) / l.length;
const quieta = l => media([...l].sort((a, b) => a - b).slice(0, Math.ceil(l.length / 2))); // a metade mais quieta: um resto de fala no começo não conta
const espera = ms => new Promise(ok => setTimeout(ok, ms));

/** Volume em decibéis de um pedaço de som. */
function decibeis(d) { let soma = 0; for (const x of d) soma += x * x; return Math.max(SILENCIO, 10 * Math.log10(soma / d.length || 1e-9)); }

export function criaVoz({ rede, som, stun = fetch('/config.json').then(r => r.json()).then(c => c.stun, () => '') }) {
  const pares = new Map(); // lugar -> a conversa com aquela pessoa
  let ctx = null, trilha = null, fluxo = null, analisa = null, dados = null, capta = null, calado = false;
  let conversa = false, voltando = false, aquecida = false; // conversa: já passou pelo microfone, com ou sem ele, e pode falar com os outros
  let medida = null, volumes = [], db = SILENCIO, falou = -Infinity;

  // ---------- o meu microfone ----------

  async function microfone() {
    ctx = await som.liga();
    let motivo = null;
    if (!navigator.mediaDevices?.getUserMedia) motivo = 'inseguro';
    else {
      // sem ganho automático: ele deixaria cochicho e grito do mesmo tamanho
      try { fluxo ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }); } catch (e) { motivo = e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'negado' : 'sem'; }
    }
    if (fluxo && !trilha) {
      [trilha] = fluxo.getAudioTracks();
      analisa = ctx.createAnalyser(); analisa.fftSize = 1024; dados = new Float32Array(analisa.fftSize);
      ctx.createMediaStreamSource(fluxo).connect(analisa);
      setInterval(mede, MEDE);
      for (const p of [...pares.values()]) fecha(p); // conversas abertas antes de haver microfone
    }
    conversa = true; acerta();
    return { ok: !motivo, motivo, texto: motivo && AVISOS[motivo] };
  }

  /** Já está pronto na sala, mas esta página ainda não ligou a voz: escolheu jogar sem microfone, ou recarregou. */
  async function retoma({ mic }) {
    voltando = true; ctx = await som.ligado;
    if (!mic) { conversa = true; return acerta(); }
    try { medida = JSON.parse(localStorage.getItem(MEDIDA)); } catch { /* sem guarda, só o anel dele fica apagado */ }
    if (!(await microfone()).ok) rede.pronto({ mic: false });
  }

  function mede() {
    analisa.getFloatTimeDomainData(dados);
    const agora = performance.now();
    db = calado ? SILENCIO : decibeis(dados);
    volumes = [...volumes.filter(v => agora - v.em < VOZ.segura * 1000), { em: agora, db }];
    // vale o mais alto do último quarto de segundo: o anel não pisca entre uma sílaba e outra
    rede.nivel = voz.nivel = medida ? nivelDaVoz(Math.max(...volumes.map(v => v.db)), medida) : 0;
    voz.medidor = Math.max(0, Math.min(1, medida ? (db - medida.piso) / (medida.grito - medida.piso) : (db + 60) / 60));
    if (voz.nivel > 0 || (!medida && db > -50)) falou = agora;
  }

  /** O "segura!": um segundo de silêncio, e depois os 300 ms mais fortes do grito. */
  async function testa(aoMedir = () => {}) {
    if (!trilha) return { ok: false, piso: SILENCIO, grito: SILENCIO, texto: AVISOS.sem };
    const { silencio, janela } = VOZ.teste;
    const ouve = async (fase, acaba) => {
      const lidas = [], desde = performance.now();
      while (!acaba(lidas, (performance.now() - desde) / 1000)) { await espera(MEDE); lidas.push(db); aoMedir({ fase, nivel: Math.max(0, Math.min(1, (db + 60) / 60)) }); }
      return lidas;
    };
    medida = null;
    const piso = quieta(await ouve('silencio', (_, t) => t >= silencio)), n = Math.round(janela * 1000 / MEDE);
    let grito = SILENCIO, em = 0;
    await ouve('grito', (l, t) => {
      const forte = l.length >= n ? media(l.slice(-n)) : SILENCIO;
      if (forte > grito) { grito = forte; em = t; }
      return t > 6 || (grito > piso + VOZ.niveis.cochicho && t - em > 0.5); // gritou e parou, ou não veio nada
    });
    const ok = testeDaVoz({ piso, grito });
    medida = ok ? { piso, grito } : null;
    if (ok) try { localStorage.setItem(MEDIDA, JSON.stringify(medida)); } catch { /* vale só até recarregar */ }
    return { ok, piso, grito, texto: ok ? null : 'Mais alto!' };
  }

  // ---------- cada um dos outros ----------

  /** Por onde a voz dele passa até o meu ouvido: abafado, volume, lado. */
  function criaOuvido() {
    const claro = ctx.sampleRate / 2.1, filtro = ctx.createBiquadFilter(), ganho = ctx.createGain(), lado = ctx.createStereoPanner();
    filtro.type = 'lowpass'; filtro.frequency.value = claro; filtro.Q.value = 0.3;
    filtro.channelCount = 2; filtro.channelCountMode = 'explicit'; // a voz direta vem em dois canais e a do servidor em um: assim chegam no mesmo volume
    filtro.connect(ganho).connect(lado).connect(som.saida);
    return {
      entra: filtro, sai: lado,
      poe({ vol, corte }, onde = 0) {
        const t = ctx.currentTime;
        ganho.gain.setTargetAtTime(vol, t, 0.05); filtro.frequency.setTargetAtTime(Math.min(corte, claro), t, 0.05); lado.pan.setTargetAtTime(onde * 0.3, t, 0.1);
      },
    };
  }

  /** direta: ouço esta pessoa sem passar pelo servidor. pedi: pedi a voz dela por lá. precisa: ela pediu a minha. */
  function criaPar(lugar) {
    const p = { lugar, ouvido: criaOuvido(), pc: null, vez: null, direta: false, pedi: false, precisa: false, fonte: null, fita: null, toca: null, gelo: [], chamou: 0, relogio: null };
    pares.set(lugar, p);
    rede.sinal(lugar, { oi: true }); // o que a outra mandou antes de eu ligar a voz se perdeu: ela manda de novo
    if (!globalThis.RTCPeerConnection) pede(p, true); else if (rede.lugar < lugar) chama(p); else aguarda(p); // quem tem o lugar menor chama
    return p;
  }

  function fecha(p) { clearTimeout(p.relogio); desliga(p); p.toca?.fecha(); p.ouvido.sai.disconnect(); pares.delete(p.lugar); }

  function desliga(p) {
    if (p.pc) { p.pc.onconnectionstatechange = p.pc.onicecandidate = p.pc.ontrack = null; p.pc.close(); }
    p.fonte?.disconnect(); if (p.fita) p.fita.srcObject = null;
    p.pc = p.fonte = p.fita = null; p.gelo = []; p.direta = false;
  }

  /** Se a conversa direta não vier logo, pede a voz pelo servidor. Se vier depois, dispensa. */
  function aguarda(p) { clearTimeout(p.relogio); p.relogio = setTimeout(() => { if (!p.direta) pede(p, true); }, VOZ.desisteDireta * 1000); }
  function pede(p, sim) {
    p.pedi = sim;
    if (sim) toca(p);
    rede.sinal(p.lugar, { servidor: sim });
  }

  function abre(p, vez, iceServers) {
    desliga(p); aguarda(p);
    const pc = p.pc = new RTCPeerConnection({ iceServers });
    p.vez = vez;
    if (trilha) pc.addTrack(trilha, fluxo); else pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.onicecandidate = e => { if (e.candidate) rede.sinal(p.lugar, { gelo: e.candidate.toJSON(), vez }); };
    pc.ontrack = e => {
      const s = e.streams[0] ?? new MediaStream([e.track]);
      p.fita = new Audio(); p.fita.muted = true; p.fita.srcObject = s; p.fita.play().catch(() => {}); // sem isto o Chrome não entrega o som ao WebAudio
      p.fonte?.disconnect(); p.fonte = ctx.createMediaStreamSource(s); p.fonte.connect(p.ouvido.entra);
    };
    pc.onconnectionstatechange = () => {
      const { connectionState: e } = pc, tinha = p.direta;
      p.direta = e === 'connected';
      if (p.direta) { p.chamou = 0; pede(p, false); } else if (tinha) pede(p, true);
      if (e === 'failed' && rede.lugar < p.lugar && p.chamou < 3) setTimeout(() => { if (pares.get(p.lugar) === p && !p.direta) chama(p); }, 5000);
    };
    return pc;
  }
  const iceServers = Promise.resolve(stun).then(url => url ? [{ urls: url }] : []);

  async function chama(p) {
    p.chamou++;
    const vez = Math.random().toString(36).slice(2), pc = abre(p, vez, await iceServers);
    await pc.setLocalDescription();
    if (p.pc === pc) rede.sinal(p.lugar, { oferta: pc.localDescription.sdp, vez });
  }

  async function sinal(de, d) {
    if (!conversa) return;
    const p = pares.get(de) ?? criaPar(de);
    if (d.servidor !== undefined) { p.precisa = d.servidor === true; if (p.precisa) grava(); return; }
    if (d.oi) { p.precisa = false; if (p.pedi) pede(p, true); }
    if (!globalThis.RTCPeerConnection) return;
    if (d.oi) { if (rede.lugar < de) await chama(p); return; }
    if (d.oferta) { // nova tentativa: até ela fechar, quem me ouvia pelo servidor continua ouvindo
      const pc = abre(p, d.vez, await iceServers);
      await pc.setRemoteDescription({ type: 'offer', sdp: d.oferta });
      await pc.setLocalDescription();
      if (p.pc === pc) rede.sinal(de, { resposta: pc.localDescription.sdp, vez: d.vez });
    } else if (!p.pc || d.vez !== p.vez) return; // sobra de uma chamada antiga
    else if (d.resposta) await p.pc.setRemoteDescription({ type: 'answer', sdp: d.resposta });
    else if (d.gelo) p.gelo.push(d.gelo);
    if (p.pc?.remoteDescription) for (const g of p.gelo.splice(0)) await p.pc.addIceCandidate(g);
  }

  // ---------- pelo servidor ----------

  let linha = null; // o código da linha de áudio, carregado uma vez
  const carrega = () => linha ??= ctx.audioWorklet ? ctx.audioWorklet.addModule(new URL('./capta.js', import.meta.url)).then(() => true, () => false) : Promise.resolve(false);

  async function toca(p) {
    const temLinha = await carrega();
    if (p.toca || pares.get(p.lugar) !== p) return;
    if (!temLinha) { p.toca = semLinha(p.ouvido.entra); return; }
    const no = new AudioWorkletNode(ctx, 'toca', { numberOfInputs: 0, outputChannelCount: [1] });
    no.connect(p.ouvido.entra);
    p.toca = { chega: bytes => no.port.postMessage(bytes), fecha: () => no.disconnect() };
  }
  /** Endereço sem https não tem linha de áudio nem microfone, mas ainda dá para ouvir: um pedaço depois do outro. */
  function semLinha(saida) {
    let proximo = 0;
    return {
      fecha() {},
      chega(bytes) {
        const t = ctx.currentTime, b = ctx.createBuffer(1, bytes.length, 16000), n = ctx.createBufferSource();
        b.getChannelData(0).set(Array.from(bytes, u => (u & 0x80 ? -1 : 1) * (256 ** ((u & 127) / 127) - 1) / 255));
        if (proximo > t + 0.2) return;
        if (proximo < t + 0.01) proximo = t + 0.06;
        n.buffer = b; n.connect(saida); n.start(proximo); proximo += b.duration;
      },
    };
  }
  async function grava() {
    if (!trilha || !await carrega() || capta) return;
    capta = new AudioWorkletNode(ctx, 'capta', { numberOfOutputs: 0 });
    ctx.createMediaStreamSource(fluxo).connect(capta);
    // só gasta rede quando fala, e só se alguém não me ouve direto
    capta.port.onmessage = ({ data }) => { if (!calado && performance.now() - falou < 400 && [...pares.values()].some(p => p.precisa)) rede.mandaVoz(data); };
  }

  // ---------- juntando ----------

  /** Quem entrou, quem saiu. Fora da fuga todos se ouvem de perto. */
  function acerta() {
    if (rede.estado === 'voltando') return; // a voz direta não depende do servidor: segue
    // a primeira conexão de voz trava a página por até um segundo: melhor agora, ao entrar na sala, que no meio de uma curva
    if (rede.sala && !aquecida && globalThis.RTCPeerConnection) { aquecida = true; new RTCPeerConnection().close(); }
    const eu = rede.sala?.gente.find(g => g.lugar === rede.lugar);
    if (!conversa) { if (eu?.pronto && !voltando) retoma(eu); return; }
    const gente = rede.sala?.gente.filter(g => g.lugar !== rede.lugar) ?? [];
    for (const p of [...pares.values()]) if (!gente.some(g => g.lugar === p.lugar)) fecha(p);
    for (const g of gente) if (g.ligado && !pares.has(g.lugar)) criaPar(g.lugar);
    if (rede.estado !== 'partida') for (const p of pares.values()) p.ouvido.poe({ vol: 1, corte: VOZ.cortes[0] });
  }

  rede.aoMudar(acerta);
  rede.aoSinal((de, d) => { sinal(de, d).catch(e => console.warn('Voz direta:', e.message)); });
  rede.aoVoz((lugar, bytes) => { const p = pares.get(lugar); if (p?.toca && !p.direta) p.toca.chega(bytes.slice()); });

  const voz = {
    nivel: 0, medidor: 0, microfone, testa,
    quadro(v) { for (const o of v.outros) pares.get(o.lugar)?.ouvido.poe(o.ligado ? o.voz : { ...o.voz, vol: 0 }, o.lado); },
    mudo(sim) { calado = sim; if (trilha) trilha.enabled = !sim; },
    caminho(lugar) { const p = pares.get(lugar); return !p ? null : p.direta ? 'direta' : p.toca ? 'servidor' : null; },
    /** O último nó da voz de alguém, antes da saída geral. Os testes medem aqui. */
    espia: lugar => pares.get(lugar)?.ouvido.sai ?? null,
  };
  return voz;
}
