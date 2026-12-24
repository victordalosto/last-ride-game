// A conversa com o servidor, e o treino sem servidor. As cenas só recebem visões prontas daqui.
/*
O QUE AS CENAS CHAMAM

  import { criaRede, criaTreino, textoDaFalta } from './rede.js';

  const rede = criaRede();
  rede.entra(codigo)             conecta e entra na sala. Sem código, cria uma. Se a conexão cair, tenta voltar sozinha
  rede.sai()                     fecha e esquece
  rede.aoMudar(fn)               fn() quando muda rede.estado ou rede.sala
  rede.estado                    'fora' | 'entrando' | 'sala' | 'partida' | 'fim' | 'voltando' | 'cheia' | 'naoexiste'
                                   'voltando': mostre "Voltando para a van..." por cima da cena
  rede.lugar                     0, 1 ou 2
  rede.sala                      { codigo, link, soLocal, gente, falta, jogando, pausa, fim }
                                   gente: [{ lugar, prof, pronto, mic: true | false | null, ligado }]
                                   soLocal: o endereço é localhost, então o link só abre neste computador
                                   falta: null (pode começar) | { gente: quantas pessoas, grito: [lugares], carga: [lugares] }
                                   pausa: null | [profs de quem caiu]      fim: null | o resumo (exemplos em testes/apoio/visoes.js, FINS)
  textoDaFalta(sala, lugar)      "Falta mais uma pessoa." | "Falta o seu grito." | "Falta o Cirurgião gritar." |
                                 "O jogo ainda está carregando para o Cirurgião." | null
  rede.prof('moto')              troca de profissão, se o dono dela não estiver pronto
  rede.pronto({ mic, piso, grito })   depois do "segura!", ou { mic: false } sem microfone
  rede.carga(false)  rede.carga(true) esta página começou e acabou de baixar as imagens: a fuga espera por ela, até um minuto
  rede.comeca()  rede.denovo()  rede.voltaParaSala()

  rede.quadro(agora, teclas)     uma vez por quadro. agora: o do requestAnimationFrame. teclas: entrada.le()
                                   devolve null (não há partida) ou { v, ev }: a visão já misturada e adiantada, e os
                                   eventos desde o último quadro. Cada evento sai uma vez só
  rede.acao({ a: 'usa' })        ação única. Ligue direto: entrada.aoAgir(rede.acao)
                                   o que é da própria pessoa (a van de quem dirige, a pinça, os passos, o dedo) já vem
                                   como está agora, sem esperar o servidor. Quem faz isso é adianta.js

  Para voz.js: rede.nivel = 0..3 vai junto com as teclas · rede.sinal(para, d) e rede.aoSinal((de, d) => ...)
               rede.mandaVoz(bytes) e rede.aoVoz((lugar, bytes) => ...)

  const treino = criaTreino({ semente });      as mesmas regras, sem servidor. Mesmo jeito de usar
  treino.quadro(agora, teclas)   { volante: { v, ev }, ferida: { v, ev }, som: { v, ev } }     som: para som.quadro()
  treino.acao(acao)              entrada.aoAgir(treino.acao)
  treino.denovo()                outra vez, com outra rua
  treino.melhor                  melhor tempo em segundos, ou null. Fica guardado no navegador
*/
import { PASSO, REDE, LUGARES } from '../regras/numeros.js';
import { limita } from '../regras/comum.js';
import { criaPartida, passo, acao } from '../regras/partida.js';
import { visao, eventosDe } from '../regras/visao.js';
import { noCompasso } from '../regras/coracao.js';
import { criaAdianta, mostraBatida } from './adianta.js';

// ---------- misturar duas fotos ----------

// números que são nome, contagem ou lado: não existe meio-termo entre eles
const INTEIROS = new Set(['id', 'lugar', 'kmh', 'seta', 'bat', 'arcos', 'toque', 'nivel', 'lado', 'vira', 'junto', 'rodada', 'trincas', 'dentes', 'n', 'feitos', 'inicio', 'mao', 'cor', 'qual', 'ocupado', 'quanto', 'canos']);
const CHAVES_DE_LISTA = ['id', 'lugar', 'nome']; // por qual delas duas listas se casam

function mede(a, b, t, nome) {
  if (typeof b === 'number') {
    if (typeof a !== 'number' || INTEIROS.has(nome)) return b;
    if (nome === 'passo' && Math.abs(b - a) > 0.5) return (a + (b - a - Math.sign(b - a)) * t + 1) % 1; // a passada dá a volta
    return a + (b - a) * t;
  }
  if (b === null || typeof b !== 'object' || a === null || typeof a !== 'object') return b;
  if (Array.isArray(b)) {
    if (!Array.isArray(a)) return b;
    const chave = b[0] && CHAVES_DE_LISTA.find(c => b[0][c] !== undefined);
    return b.map((x, i) => mede(chave ? a.find(y => y[chave] === x[chave]) ?? null : a[i] ?? null, x, t, nome));
  }
  const o = {};
  for (const k in b) o[k] = mede(a[k] ?? null, b[k], t, k);
  return o;
}

/** A visão entre a foto a e a foto b. t: 0..1. */
export function mistura(a, b, t) {
  const m = mede(a, b, t);
  if (b.rua && a.rua && !a.rua.beco !== !b.rua.beco) m.rua = b.rua; // entrou ou saiu do beco: é outro lugar
  return m;
}

// ---------- a sala e a fuga ----------

const NOMES = { moto: 'o Motorista', cir: 'o Cirurgião', ati: 'a Atiradora' };

/** O que ainda falta para começar, ou null. lugar: o de quem lê. */
export function textoDaFalta({ falta, gente }, lugar) {
  if (!falta) return null;
  if (falta.gente) return 'Falta mais uma pessoa.';
  if (falta.grito.includes(lugar)) return 'Falta o seu grito.';
  const nomes = lugares => lugares.map(l => NOMES[gente.find(g => g.lugar === l).prof]).join(' e ');
  if (falta.grito.length) return `Falta ${nomes(falta.grito)} ${falta.grito.length > 1 ? 'gritarem' : 'gritar'}.`;
  return falta.carga.includes(lugar) ? 'O jogo ainda está carregando aqui.' : `O jogo ainda está carregando para ${nomes(falta.carga)}.`;
}

const CHAVES = 'uc-chaves', SALAS_GUARDADAS = 10, CHAVES_POR_SALA = 6;
const guardaDoNavegador = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** As chaves dos lugares que este navegador já teve em cada sala. São elas que devolvem o lugar a quem caiu. */
function criaChaveiro(guarda) {
  const le = () => { try { return JSON.parse(guarda.getItem(CHAVES)) ?? {}; } catch { return {}; } };
  return {
    de: sala => le()[sala] ?? [],
    poe(sala, chave) {
      const { [sala]: tinha = [], ...resto } = le(), todas = { ...resto, [sala]: [...new Set([...tinha, chave])].slice(-CHAVES_POR_SALA) };
      try { guarda.setItem(CHAVES, JSON.stringify(Object.fromEntries(Object.entries(todas).slice(-SALAS_GUARDADAS)))); } catch { /* sem guarda, só não volta para o mesmo lugar */ }
    },
  };
}

/** Que tique mostrar agora. As fotos chegam tremidas; daqui sai um relógio liso, um pouco atrasado, para sempre haver duas fotos em volta. */
function criaRelogio() {
  let amostras, tela;
  const r = {
    recomeca() { amostras = []; tela = null; },
    retoma() { amostras = []; }, // depois de uma pausa, a conta é outra, mas a tela nunca volta atrás
    chegou(k, em, porTique) { amostras = [...amostras.filter(a => em - a.em < 2000), { em, sobra: k * porTique - em }]; },
    /** O tique do servidor agora, para quem recebe com o menor atraso. */
    agora: (t, porTique) => amostras.length ? (t + Math.max(...amostras.map(a => a.sobra))) / porTique : tela,
    passa(t, dt, porTique, ultimo) {
      if (!amostras.length) return tela;
      const s = amostras.map(a => a.sobra), treme = Math.max(...s) - Math.min(...s);
      const atraso = limita(1000 / REDE.fotos + treme, REDE.atraso * 1000, REDE.atrasoMax * 1000), alvo = r.agora(t, porTique) - atraso / porTique, passou = dt * 1000 / porTique;
      if (tela === null || Math.abs(alvo - tela) * porTique > 500) tela = alvo;
      else tela += Math.max(0, passou + (alvo - tela - passou) * REDE.corrige);
      return tela = Math.min(tela, ultimo);
    },
  };
  r.recomeca();
  return r;
}

const TECLAS = ['dir', 'acel', 'anda', 'segura', 'esq', 'dirMao'];
const SOLTAS = { dir: 0, acel: 0, anda: 0, segura: false, esq: false, dirMao: false, mira: [640, 360] };
const NA_HORA = new Set(['volante', 'cirurgia', 'massagem']); // aqui a mão já está no presente, então o som também
const DA_VAN = new Set(['tranco', 'range']);                  // menos o que é da van, para quem só sente: vem junto com o balanço dela na tela
const DE_LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);

/** A conversa com o servidor. As opções existem para os testes: outro WebSocket, outra guarda, outro relógio. */
export function criaRede({ Soquete = globalThis.WebSocket, guarda = guardaDoNavegador(), agora = () => performance.now(), endereco = globalThis.location,
  relogio = { espera: (f, ms) => setTimeout(f, ms), cancela: r => clearTimeout(r) } } = {}) {
  const ouve = { mudar: [], sinal: [], voz: [] }, chaveiro = criaChaveiro(guarda), adianta = criaAdianta(), hora = criaRelogio();
  let soquete = null, codigo = null, minha = null, tentativa = 0, esperando = null, vigiando = null, ouvi = 0, ritmo = 1;
  let fotos = [], fila = [], mostrada = null, batida = null, antes = null;
  let n = 0, mandei = -Infinity, mandada = SOLTAS, ultimas = SOLTAS;

  const conta = (qual, ...a) => { for (const f of ouve[qual]) f(...a); };
  const manda = m => { if (soquete?.readyState === 1) soquete.send(JSON.stringify(m)); };
  const porTique = () => 1000 * PASSO / ritmo;
  function muda(estado) { if (rede.estado !== estado) { rede.estado = estado; conta('mudar'); } }
  function esquece() { fotos = []; fila = []; batida = null; hora.recomeca(); adianta.recomeca(); }

  // ---------- conexão ----------

  function conecta() {
    const s = soquete = new Soquete(`${endereco.protocol === 'https:' ? 'wss' : 'ws'}://${endereco.host}/ws`);
    s.binaryType = 'arraybuffer'; ouvi = agora();
    s.onopen = () => { if (s === soquete) manda({ t: 'entra', ...(codigo && { sala: codigo }), chaves: chaveiro.de(codigo), ...(minha && { minha }) }); };
    s.onmessage = ({ data }) => {
      if (s !== soquete) return;
      ouvi = agora();
      if (typeof data !== 'string') { const b = new Uint8Array(data); return conta('voz', b[0], b.subarray(1)); }
      const m = JSON.parse(data);
      TRATA[m.t]?.(m);
    };
    s.onclose = () => { if (s === soquete) caiu(); };
  }

  function larga() { const s = soquete; soquete = null; if (s) { s.onclose = null; s.close(); } }

  function caiu() {
    larga();
    muda(minha ? 'voltando' : 'entrando');
    esperando = relogio.espera(conecta, 1000 * REDE.voltas[Math.min(tentativa++, REDE.voltas.length - 1)]);
  }

  /** Conexão que emudeceu não avisa. E aba escondida não desenha, mas ainda está aqui: manda notícia com as mãos soltas. */
  function vigia() {
    vigiando = relogio.espera(vigia, 500);
    if (!soquete) return;
    if (agora() - ouvi > REDE.silencio * 1000) return caiu();
    if (rede.estado === 'partida' && agora() - mandei > 500) mandaTeclas(agora(), { ...SOLTAS, mira: ultimas.mira }, 0, true);
  }

  function desiste(estado) { larga(); relogio.cancela(vigiando); minha = null; muda(estado); }

  const TRATA = {
    entrou(m) {
      codigo = m.sala; minha = m.chave; rede.lugar = m.lugar; ritmo = m.ritmo ?? 1; tentativa = 0;
      chaveiro.poe(codigo, minha);
      esquece();
    },
    cheia: () => desiste('cheia'),
    naoexiste: () => desiste('naoexiste'),
    sala({ t, ...s }) {
      const eu = s.gente.find(g => g.lugar === rede.lugar), estado = s.jogando && eu?.joga ? 'partida' : s.fim && eu?.joga ? 'fim' : 'sala';
      if (estado === 'partida' && (rede.estado === 'sala' || rede.estado === 'fim')) { esquece(); mostrada = null; } // fuga nova
      else if (rede.sala?.pausa && !s.pausa) { hora.retoma(); adianta.retoma(); }
      if (estado === 'sala') { esquece(); mostrada = null; }
      rede.sala = { ...s, link: `${endereco.origin}/?sala=${s.codigo}`, soLocal: DE_LOCAL.has(endereco.hostname) };
      rede.estado = estado;
      conta('mudar');
    },
    f(m) {
      if (fotos.length && m.k < fotos.at(-1).k) esquece();
      hora.chegou(m.k, agora(), porTique());
      adianta.foto(m);
      fotos = [...fotos, { k: m.k, v: m.v }].slice(-REDE.fotos);
      fila = [...fila, ...m.ev.filter(e => !adianta.eco(e))].slice(-200);
    },
    sinal: m => conta('sinal', m.de, m.d),
  };

  // ---------- o que sai daqui ----------

  /** tem: vai agora, sem esperar a vez. doi: a ponta da pinça encostou na borda, nesta tela. */
  function mandaTeclas(t, teclas, ja, tem = false, doi = false) {
    const mudou = TECLAS.some(c => teclas[c] !== mandada[c]) || rede.nivel !== mandada.nivel;
    if (!tem && t - mandei < 1000 / (mudou ? REDE.entradasMax : REDE.entradas)) return;
    mandei = t; mandada = { ...teclas, nivel: rede.nivel };
    manda({ t: 'e', n: ++n, ...Object.fromEntries(TECLAS.map(c => [c, teclas[c]])), mira: teclas.mira.map(x => Math.round(x * 10) / 10), nivel: rede.nivel, visto: Math.max(0, mostrada?.tique ?? 0), doi, ...adianta.faz() });
    adianta.enviou(n, ja);
  }

  /** A batida soa e aparece na hora, julgada pela mesma conta do servidor. */
  function bate(m) {
    const { inicio, janela, carga } = m.massagem;
    if (!m.eu.manda || m.coracao.estado !== 'parou' || carga > 0 || ultimas.segura) return;
    const b = noCompasso(m.tique, inicio, janela);
    if (batida?.inicio === inicio && b.ciclo <= batida.ciclo) return;
    batida = { ...b, inicio, tique: m.tique };
    fila.push({ e: 'massagem', boa: b.boa, x: LUGARES.ferida, daqui: true });
  }

  const rede = {
    estado: 'fora', lugar: null, sala: null, nivel: 0,
    entra(sala = null) { rede.sai(); codigo = sala; muda('entrando'); conecta(); vigia(); },
    sai() {
      relogio.cancela(esperando); relogio.cancela(vigiando); larga(); esquece();
      codigo = minha = mostrada = antes = null; tentativa = 0; rede.lugar = rede.sala = null;
      muda('fora');
    },
    aoMudar(f) { ouve.mudar.push(f); },
    prof: p => manda({ t: 'prof', p }),
    pronto: ({ mic, piso, grito }) => manda(mic ? { t: 'pronto', mic, piso, grito } : { t: 'pronto', mic: false }),
    carga: pronta => manda({ t: 'carga', pronta }),
    comeca: () => manda({ t: 'comeca' }), denovo: () => manda({ t: 'denovo' }), voltaParaSala: () => manda({ t: 'sala' }),
    sinal: (para, d) => manda({ t: 'sinal', para, d }), aoSinal(f) { ouve.sinal.push(f); },
    mandaVoz(bytes) { if (soquete?.readyState === 1 && soquete.bufferedAmount < REDE.vozNaFila) soquete.send(bytes); }, aoVoz(f) { ouve.voz.push(f); },

    acao(a) {
      if (rede.estado !== 'partida' || rede.sala.pausa) return;
      const m = mostrada, d = { ...a };
      if (a.a === 'fecha' && m?.ferida) {
        const { u, w } = m.ferida.pinca;
        Object.assign(d, { p: [u, w], v: adianta.velocidade(), k: m.tique });
        mandaTeclas(agora(), { ...ultimas, dirMao: true }, 0, true); // o botão vai na frente: sem ele, a pinça abre no passo seguinte
        adianta.fecha(m);
      }
      if (a.a === 'aperta' && m) d.k = m.tique;
      if (a.a === 'massagem' && m?.massagem) { d.k = m.tique; bate(m); }
      manda({ t: 'a', ...d });
    },

    quadro(t, teclas) {
      const dt = limita((t - (antes ?? t)) / 1000, 0, 0.1); // aba que voltou não corre atrás do tempo perdido
      antes = t; ultimas = teclas;
      if (!fotos.length) return mostrada && { v: mostrada, ev: [] };
      if (rede.estado === 'partida' && !rede.sala.pausa) { const ja = adianta.anda(teclas, dt * ritmo, mostrada), doi = adianta.doeu(); mandaTeclas(t, teclas, ja, doi, doi); }
      fila.push(...adianta.eventos());

      const ultima = fotos.at(-1), tela = hora.passa(t, dt, porTique(), ultima.k), i = Math.max(0, fotos.findIndex(f => f.k >= tela)), b = fotos[i], a = fotos[Math.max(0, i - 1)];
      const m = adianta.aplica(mistura(a.v, b.v, a === b ? 1 : (tela - a.k) / (b.k - a.k)), teclas, dt * ritmo);
      if (m.massagem) { m.tique = rede.sala.pausa ? ultima.k : hora.agora(t, porTique()); if (batida?.inicio === m.massagem.inicio) mostraBatida(m, batida); } // o compasso não espera a rede
      m.tique = Math.max(m.tique, mostrada?.tique ?? 0);
      mostrada = m;

      const naHora = NA_HORA.has(m.eu.func), chegou = e => e.daqui || e.k <= (naHora && !(m.eu.func === 'cirurgia' && DA_VAN.has(e.e)) ? ultima.k : tela), eco = e => e.e === 'massagem' && !e.daqui && m.massagem && m.eu.manda;
      const ev = fila.filter(e => chegou(e) && !eco(e) && (e.daqui || tela - e.k < 60)).map(({ k, daqui, ...e }) => e);
      fila = fila.filter(e => !chegou(e));
      adianta.trancos(ev);
      return { v: m, ev };
    },
  };
  return rede;
}

// ---------- treino ----------

const VOLANTE = 0, FERIDA = 1, RECORDE = 'uc-melhor-treino';

/** As mesmas regras, no navegador. guarda: onde fica o melhor tempo. */
export function criaTreino({ semente = Math.floor(Math.random() * 2 ** 31), guarda = guardaDoNavegador() } = {}) {
  const nova = rodada => criaPartida({ semente: semente + rodada, modo: 'treino', rodada, gente: [{ lugar: VOLANTE, prof: 'moto' }, { lugar: FERIDA, prof: 'cir' }] });
  const ve = () => [visao(p, VOLANTE), visao(p, FERIDA)];
  let p = nova(1), sobra = 0, antes = null, fotos = [ve(), ve()];

  const t = {
    get partida() { return p; }, // para os testes
    melhor: Number(guarda?.getItem(RECORDE)) || null,
    acao(d) { acao(p, FERIDA, d); },
    denovo() { p = nova(p.treino.rodada + 1); fotos = [ve(), ve()]; },
    quadro(agora, teclas) {
      sobra += Math.min(0.1, Math.max(0, (agora - (antes ?? agora)) / 1000)); antes = agora; // aba escondida: não corre atrás do tempo perdido
      const { dir, acel, ...maos } = teclas, ev = [[], [], []];
      for (; sobra >= PASSO; sobra -= PASSO) {
        const jaTinha = p.treino.tirou;
        passo(p, { [VOLANTE]: { dir, acel }, [FERIDA]: maos });
        ev[0].push(...eventosDe(p, VOLANTE)); ev[1].push(...eventosDe(p, FERIDA)); ev[2].push(...p.eventos);
        fotos = [fotos[1], ve()];
        if (p.treino.tirou && !jaTinha && !(t.melhor <= p.treino.tempo && t.melhor)) { t.melhor = p.treino.tempo; try { guarda?.setItem(RECORDE, String(t.melhor)); } catch { /* sem guarda, vale só agora */ } }
      }
      const [volante, ferida] = [VOLANTE, FERIDA].map(i => mistura(fotos[0][i], fotos[1][i], sobra / PASSO));
      return { volante: { v: volante, ev: ev[0] }, ferida: { v: ferida, ev: ev[1] }, som: { v: ferida, ev: ev[2] } };
    },
  };
  return t;
}
