// Comeca aqui: abre o palco e decide que tela aparece, pelo que a rede diz.
import { criaPalco } from './palco/palco.js';
import { criaEntrada } from './cenas/entrada.js';
import { criaElenco } from './cenas/elenco.js';
import { lugarDaMissao } from './cenas/missoes.js';
import { criaTrilha, poeToques } from './trilha.js';

const caixa = document.getElementById('palco'), tela = document.getElementById('tela'),
  capa = document.getElementById('capa'), endereco = new URLSearchParams(location.search);
const ajusta = () => { capa.style.transform = `scale(${caixa.clientWidth / 1280})`; };
new ResizeObserver(ajusta).observe(caixa);
ajusta();

// um aviso por cima de tudo. botoes: { texto: o que faz }
function avisa(texto, botoes = {}) {
  capa.querySelector('.aviso')?.remove();
  if (!texto) return;
  const d = document.createElement('div');
  d.className = 'cartao aviso'; d.setAttribute('role', 'alert');
  d.innerHTML = '<p></p><div class="linha"></div>'; d.firstChild.textContent = texto;
  for (const [t, f] of Object.entries(botoes)) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = t;
    b.onclick = () => { avisa(null); f(); };
    d.lastChild.append(b);
  }
  capa.append(d);
}
// se o navegador nao tiver som ou voz
const MUDO = { liga() {}, quadro() {}, toca() {}, cala() {}, volume() {}, async prepara() {}, solta() {}, async abre() { return null; }, nomes: [] },
  CALADO = {
    nivel: 0, medidor: 0, quadro() {}, mudo() {}, caminho: () => null,
    microfone: async () => ({ ok: false, texto: 'Sem microfone você joga igual, só não fala.' })
  };

// so com toque nao da para jogar: avisa antes de baixar o jogo e de ocupar um lugar na sala. Com um mouse ligado, abre
function soToque() {
  const mouse = matchMedia('(any-pointer: fine)');
  if (!matchMedia('(pointer: coarse)').matches || mouse.matches) return false;
  mouse.addEventListener('change', () => location.reload());
  const d = document.createElement('main');
  d.className = 'celular';
  d.innerHTML = '<img src="/imagens/logo.svg" alt="Última Carona"><h1>Este jogo precisa de teclado e mouse.</h1><p>Abra o link num computador.</p>';
  document.body.replaceChildren(d);
  return true;
}

async function comeca() {
  if (soToque()) return;
  const qual = endereco.get('qualidade'), palco = criaPalco(tela, { qualidade: ['alta', 'baixa'].includes(qual) ? qual : null });
  if (!palco) return avisa('Seu navegador não consegue abrir o jogo. Tente o Chrome ou o Edge.');
  tela.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    avisa('O vídeo do computador reiniciou. Recarregue a página para voltar.');
  });
  const [{ teste = false }, { criaSom }, { criaVoz }, { criaRede }] = await Promise.all([
    fetch('/config.json').then(r => r.json()).catch(() => ({})),
    import('./som.js'), import('./voz.js'), import('./rede.js')
  ]);
  const som = criaSom?.() ?? MUDO, rede = criaRede(), voz = criaVoz?.({ rede, som }) ?? CALADO, elenco = criaElenco(palco), trilha = criaTrilha(som, capa); poeToques(som, capa);
  let atual = null, antes = performance.now(), entrada = null, quadros = 0, vez = 0, onde = 'fora', sozinho = null;

  async function vai(nova) { // a tela velha so sai quando a nova esta pronta; se pedirem outra no meio, vale a ultima
    const eu = ++vez;
    try {
      await nova.abre();
    } catch (e) {
      console.error(e); nova.fecha();
      if (eu === vez) avisa('Não deu para carregar o jogo. Confira a internet e recarregue a página.');
      return;
    }
    if (eu !== vez) return nova.fecha();
    atual?.fecha(); atual = nova; avisa(null); trilha.vai(nova.musica ?? null); if (nova.parte) som.toca('parte');
  }
  const maos = async () => entrada ??= (await import('./entrada.js')).criaEntrada(caixa), base = { palco, capa, som, voz, rede, elenco, trilha },
    semente = endereco.has('semente') ? +endereco.get('semente') : undefined;

  // ---------- as telas ----------
  // a sala, a fuga e o fim vem da rede, ou do jogo de uma pessoa so, que tem a mesma cara dela. b: a base; o: o que so uma tela usa
  const TELAS = {
    async sala(b, o) { return (await import('./cenas/sala.js')).criaTelaDaSala({ ...b, aoSair: sai, ...o }); },
    async partida(b, o) { return (await import('./cenas/partida.js')).criaTelaDaPartida({ ...b, entrada: await maos(), aoSair: sai, ...o }); },
    async fim(b, o) { return (await import('./cenas/fim.js')).criaTelaDoFim({ ...b, ...o }); },
  };
  // missoes: volta para a escolha, com esta marcada
  const inicio = (missoes = null) => vai(criaEntrada({ palco, capa, som, trilha, missoes, aoFazer: { criar: criaSala, treinar: treina, jogar: joga, abertura: () => abertura(inicio) } }));
  const criaSala = () => { som.liga(); avisa('Abrindo a van...'); rede.entra(); };
  function sai() { rede.sai(); history.replaceState(null, '', '/'); inicio(); }
  async function treina() {
    som.liga(); const { criaTelaDoTreino } = await import('./cenas/treino.js');
    await vai(criaTelaDoTreino({ palco, capa, entrada: await maos(), som, aoSair: () => inicio(), semente }));
  }
  // sozinho: as mesmas telas da fuga, com as regras rodando aqui e o computador nos outros dois lugares
  async function joga(escolha) {
    som.liga(); const { criaSolo } = await import('./solo.js'), solo = criaSolo({ ...escolha, semente }), b = { ...base, rede: solo, voz: CALADO }; sozinho = solo;
    let mostrando = 'partida';
    const denovo = (missao = escolha.missao) => joga({ ...escolha, missao, lugar: missao === escolha.missao ? solo.lugar : lugarDaMissao(missao) }), missoes = () => { solo.sai(); inicio(escolha.missao); };
    solo.aoMudar(async () => {
      if (solo.estado !== 'fim' || mostrando === 'fim') return;
      mostrando = 'fim'; await vai(await TELAS.fim(b, { solo: { ...escolha, aoRepetir: denovo, aoSair: missoes } }));
    });
    await vai(await TELAS.partida(b, { solo: { ...escolha, aoRepetir: denovo }, aoSair: missoes }));
  }
  // o assalto que deu errado: passa sozinha so na primeira vez
  async function abertura(depois) {
    let acabou = false;
    const segue = () => { if (acabou) return; acabou = true; try { localStorage.setItem('uc-abertura', '1'); } catch { /* sem guarda, passa de novo */ } depois(); };
    try {
      const { criaTelaDaAbertura } = await import('./cenas/intro.js');
      await vai(criaTelaDaAbertura({ palco, capa, som, aoAcabar: segue }));
    } catch (e) { console.error(e); segue(); }
  }

  rede.aoMudar(async () => {
    const { estado } = rede;
    if (rede.sala && endereco.get('sala') !== rede.sala.codigo) {
      endereco.set('sala', rede.sala.codigo); history.replaceState(null, '', '/?sala=' + rede.sala.codigo);
    }
    if (estado === 'cheia') { onde = estado; await inicio(); return avisa('Esta van está cheia.', { 'Jogar sozinho': () => inicio(true) }); }
    if (estado === 'naoexiste') {
      onde = estado; history.replaceState(null, '', '/'); await inicio();
      return avisa('Esta sala não existe mais.', { 'Criar uma sala': () => rede.entra() });
    }
    if (TELAS[estado] && onde !== estado) { onde = estado; await vai(await TELAS[estado](base)); } else if (estado === 'fora') onde = estado;
    atual?.muda?.();
  });

  function quadro(agora) {
    requestAnimationFrame(quadro);
    const ms = agora - antes, dt = Math.min(.05, Math.max(0, ms / 1000));
    antes = agora;
    if (palco.perdido) return;
    if (!document.hidden) palco.qualidade.mede(ms);
    quadros++;
    try { atual?.quadro(agora, dt); } catch (e) { if (quadros % 60 === 1 || teste) console.error(e); }
  }
  if (teste) window.__uc = {
    palco, som, voz, rede, elenco, trilha, treina, inicio, joga, abertura, vai,
    get entrada() { return entrada; },
    get treino() { return atual?.treino; },
    get tela() { return atual; },
    get solo() { return sozinho; },
    v: () => atual?.ultimo,
    quadros: () => quadros,
    // desenha uma tela com uma visao fixa, sem servidor: mostra('cirurgia', VISOES.cirurgia), mostra('sala', SALAS.pronta),
    // mostra('fim', FINS.ganhou). ev: eventos que chegam uma vez so
    async mostra(cena, dado, ev = [], solo = dado.missao?.solo ? {} : null) {
      const t0 = performance.now(), nada = () => {};
      const salas = {
        sala: { link: 'http://localhost/?sala=' + dado.codigo, soLocal: true, ...dado },
        fim: { fim: dado, denovo: [] },
      };
      const falsa = {
        estado: cena, lugar: 0, sala: salas[cena] ?? { pausa: null },
        acao: nada, prof: nada, pronto: nada, carga: nada, troca: nada, sai: nada, solo: !!solo,
        // os eventos chegam no primeiro quadro que aparece, e nao no que a tela usa para se preparar
        quadro: agora => {
          const e = atual === nova ? ev : [];
          if (atual === nova) ev = [];
          return { v: { ...dado, tique: dado.tique + (agora - t0) * .06 }, ev: e };
        },
      };
      const { [cena]: faz = TELAS.partida } = TELAS;
      let nova = null;
      nova = await faz({ ...base, rede: falsa }, solo ? { solo: { missao: 'fuga', dificil: false, aoRepetir: nada, aoSair: nada, ...solo } } : {}); await vai(nova);
      return atual;
    },
  };
  requestAnimationFrame(quadro); const codigo = endereco.get('sala');
  let viu = true; try { viu = localStorage.getItem('uc-abertura') !== null; } catch { /* sem guarda, vai direto */ }
  if (!viu && !codigo && !teste && !endereco.has('medir')) return abertura(inicio);
  await inicio();
  if (endereco.has('medir')) {
    const { criaTelaDeMedir } = await import('./cenas/medir.js');
    const ritmo = teste && +endereco.get('medir') || 1;
    return vai(criaTelaDeMedir({ palco, capa, ritmo, aoSair: () => { history.replaceState(null, '', '/'); inicio(); } }));
  }
  if (codigo) { avisa('Entrando na van...'); rede.entra(codigo.toUpperCase()); }
}
comeca();
