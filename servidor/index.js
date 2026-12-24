// Liga tudo: entrega os arquivos e manda nas partidas.
// node servidor/index.js [--porta 3000] [--rede] [--teste] [--ritmo 4] [--semente 7]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { WebSocketServer } from 'ws';
import { criaEstaticos } from './estaticos.js';
import { criaSalas } from './sala.js';
import { le, criaLimite, LIMITES } from './mensagens.js';
import { REDE } from '../regras/numeros.js';

const JOGO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const RELOGIO = 8, PING = 5000, SEM_RESPOSTA = 2; // ms, ms, pings perdidos até dar a conexão por morta
const FILA_DAS_FOTOS = 200000; // bytes esperando para sair: acima disto, pula em vez de atrasar
const CONTRA_AS_REGRAS = 1008;

const agora = () => performance.now() / 1000;
/** Quatro casas bastam para desenhar, e a foto fica com metade do tamanho. */
const enxuga = (_, x) => typeof x === 'number' && !Number.isInteger(x) ? Math.round(x * 1e4) / 1e4 : x;

/** Só a própria página conversa com o servidor. origem: um endereço a mais, para túneis que trocam o Host. */
function deCasa(req, origem) {
  const { origin, host } = req.headers;
  if (origin === undefined) return true; // não é navegador, então não há página de terceiro por trás
  if (origem && origin === origem) return true;
  try { return new URL(origin).host === host; } catch { return false; }
}

/**
 * Monta o servidor sem abrir a porta. Os testes usam isto direto.
 * registro: arquivo onde fica o resumo de cada partida, sem nada pessoal, ou null.
 */
export function criaServidor({ teste = false, stun = '', origem = '', ritmo = 1, semente, registro = path.join(JOGO, 'registro', 'partidas.jsonl') } = {}) {
  const pastas = { '/': path.join(JOGO, 'publico'), '/regras/': path.join(JOGO, 'regras') };
  // os robôs jogam dentro da página, com os mesmos caminhos que usam fora dela
  if (teste) { pastas['/publico/'] = path.join(JOGO, 'publico'); for (const p of ['apoio', 'navegador/paginas']) pastas[`/testes/${p}/`] = path.join(JOGO, 'testes', p); }
  const entrega = criaEstaticos(pastas), config = JSON.stringify({ teste, stun });
  const srv = http.createServer((req, res) => {
    if (req.url === '/config.json') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(config); }
    return entrega(req, res);
  });

  const registra = r => { // quando: na hora deste computador, como 2026-12-23 14:13. É o formato da Suécia
    if (!registro) return;
    fs.promises.mkdir(path.dirname(registro), { recursive: true }).then(() => fs.promises.appendFile(registro, JSON.stringify({ quando: new Date().toLocaleString('sv').slice(0, 16), ...r }) + '\n')).catch(erro => console.error('Não deu para guardar o registro da partida:', erro.message));
  };
  const salas = criaSalas({ agora, ritmo, semente, registra });
  const wss = new WebSocketServer({ noServer: true, maxPayload: LIMITES.sinal * 2, perMessageDeflate: false });

  srv.on('upgrade', (req, soquete, cabeca) => {
    const recusa = motivo => { soquete.write(`HTTP/1.1 ${motivo}\r\nConnection: close\r\n\r\n`); soquete.destroy(); };
    soquete.on('error', () => {});
    if (req.url.split('?')[0] !== '/ws') return recusa('404 Not Found');
    if (!deCasa(req, origem)) return recusa('403 Forbidden');
    wss.handleUpgrade(req, soquete, cabeca, w => conversa(w));
  });

  function conversa(w) {
    const pode = criaLimite(agora), con = {
      lugar: null, sala: null,
      manda(m) { if (w.readyState === w.OPEN && !(m.t === 'f' && w.bufferedAmount > FILA_DAS_FOTOS)) w.send(JSON.stringify(m, enxuga)); },
      mandaVoz(b) { if (w.readyState === w.OPEN && w.bufferedAmount < REDE.vozNaFila) w.send(b); },
      fecha() { w.close(1000); },
    };
    w.perdidos = 0;
    w.on('pong', () => { w.perdidos = 0; });
    w.on('error', () => {});
    w.on('close', () => salas.caiu(con));
    w.on('message', (dados, binaria) => {
      if (w.readyState !== w.OPEN) return;
      if (binaria) { if (dados.length > LIMITES.voz || !pode('voz')) return w.close(CONTRA_AS_REGRAS); return salas.voz(con, dados); }
      const m = le(dados.toString());
      if (m === 'grande' || !pode(m?.t ?? 'torta')) return w.close(CONTRA_AS_REGRAS);
      if (m) salas.recebe(con, m);
    });
  }

  // no Windows o relógio atrasa até 15 ms; salas.passa() conta quantos passos cabem no tempo que passou
  const relogio = setInterval(() => salas.passa(), RELOGIO);
  const pings = setInterval(() => { for (const w of wss.clients) { if (w.perdidos >= SEM_RESPOSTA) w.terminate(); else { w.perdidos++; w.ping(); } } }, PING);
  if (teste) Object.assign(srv, { espia: salas.espia, corta: salas.corta });
  srv.fecha = () => { clearInterval(relogio); clearInterval(pings); for (const w of wss.clients) w.terminate(); wss.close(); srv.close(); srv.closeAllConnections(); };
  return srv;
}

function opcoes() {
  const { values: v } = parseArgs({ options: { porta: { type: 'string', default: '3000' }, rede: { type: 'boolean', default: false }, teste: { type: 'boolean', default: false }, ritmo: { type: 'string', default: '1' }, semente: { type: 'string' } } });
  return { ...v, porta: +v.porta, ritmo: +v.ritmo, semente: v.semente === undefined ? undefined : +v.semente };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { porta, rede, teste, ritmo, semente } = opcoes(), host = rede ? '0.0.0.0' : '127.0.0.1'; // só esta máquina, até alguém pedir a rede
  // ritmo e semente são para teste: sem --teste, não valem
  const srv = criaServidor({ teste, stun: process.env.UC_STUN || '', origem: process.env.UC_ORIGEM || '', ...(teste ? { ritmo, semente } : {}) });
  srv.on('error', erro => { console.error(erro.code === 'EADDRINUSE' ? `A porta ${porta} já está em uso. Tente: npm start -- --porta ${porta + 1}` : erro.message); process.exit(1); });
  srv.listen(porta, host, () => console.log(`Última Carona em http://localhost:${porta}${rede ? ', e pelo endereço desta máquina na rede da casa' : ''}`));
}
