// O coração do amigo: a parada, a massagem no compasso, o choque que puxa a bateria. E os gemidos.
import { PASSO, CORACAO, TRANCO, GERAL, GEMIDO, LUGARES } from './numeros.js';
import { limita, desce, avisa, dono, maiorTranco } from './comum.js';
import { dado, faixa as entre } from './sorteio.js';
import { reabre } from './cirurgia.js';
import { entraNaMassagem, voltaParaFerida } from './gente.js';
import { ondeEsta } from './rastreador.js';

export const PERIODO = 60 / CORACAO.porMinuto / PASSO; // tiques entre uma batida e outra
const ATRASO = Math.round(CORACAO.atraso / PASSO);

export function criaCoracao(p) {
  p.coracao = { estado: 'bate', t: 0, gasto: 0, fluxo: 0, inicio: 0, ciclo: -1, ultima: null, pas: false, carga: 0, sacode: 0, feitos: 0, precisa: 0 };
  p.gemido = { cada: 0, falta: 0 };
  proximoGemido(p);
}

/** O sangue que o amigo já perdeu decide quantos choques vão ser precisos. */
export function comecaParada(p) {
  const { perdido } = p.ferida, [um, dois] = CORACAO.choques;
  Object.assign(p.coracao, { estado: 'torto', t: 0, precisa: p.regra.choques ?? (perdido <= um ? 1 : perdido <= dois ? 2 : 3) });
  entraNaMassagem(p);
  avisa(p, { e: 'parou' });
}

const cansada = g => g.cansaco.massagem >= 1;
export const janela = g => cansada(g) ? CORACAO.toleranciaCansada : CORACAO.tolerancia;

/** Em que batida do compasso o tique k cai, e se caiu a tempo. Roda também no navegador de quem massageia. */
export function noCompasso(k, inicio, tolera) {
  const t = (k - inicio) / PERIODO, ciclo = Math.round(t);
  return { ciclo, boa: Math.abs(t - ciclo) * PERIODO * PASSO <= tolera };
}

/** Uma batida. d.k: o tique que a pessoa estava vendo, aceito até 300 ms no passado. */
export function massagem(p, g, d) {
  const c = p.coracao;
  if (g.func !== 'massagem' || !g.manda || g.seguro || c.estado !== 'parou' || c.carga > 0) return;
  const k = Number.isFinite(d.k) ? limita(d.k, p.tique - ATRASO, p.tique + 1) : p.tique;
  const { ciclo, boa } = noCompasso(k, c.inicio, janela(g));
  if (ciclo <= c.ciclo) return; // uma por compasso: metralhar o botão não adianta
  c.ciclo = ciclo; c.ultima = { tique: k, boa };
  c.fluxo = Math.min(1, c.fluxo + (!boa ? CORACAO.fora : cansada(g) ? CORACAO.boaCansada : CORACAO.boa));
  if (c.fluxo >= 1) c.pas = true;
  avisa(p, { e: 'massagem', boa, x: LUGARES.ferida });
}

function choque(p) {
  const c = p.coracao, ok = Math.abs(p.van.giro) <= CORACAO.reta && c.sacode <= 0;
  p.luz.escuro = CORACAO.escuro; // o choque puxa a bateria inteira
  Object.assign(c, { fluxo: CORACAO.falhou, pas: false, carga: 0, feitos: c.feitos + (ok ? 1 : 0) });
  avisa(p, { e: 'choque', ok, x: LUGARES.ferida });
  if (c.feitos < c.precisa) return;
  c.estado = 'bate';
  reabre(p.ferida, e => avisa(p, { ...e, x: LUGARES.ferida }));
  voltaParaFerida(p);
  avisa(p, { e: 'voltou' });
}

function passoParada(p, maos) {
  const c = p.coracao, g = dono(p, 'massagem'), e = g && maos(g);
  c.t += PASSO;
  if (c.estado === 'torto') { if (c.t >= CORACAO.bipesTortos) Object.assign(c, { estado: 'parou', inicio: p.tique }); return; }
  c.gasto += PASSO / (GERAL.parada * p.M * p.folga);
  c.sacode = maiorTranco(p) > TRANCO.cai ? CORACAO.sacode : desce(c.sacode, PASSO);
  if (!g || !c.pas) c.carga = 0;
  else if (e.dirMao && !g.seguro) {
    if (c.carga === 0) avisa(p, { e: 'carga', x: LUGARES.ferida });
    c.carga = Math.min(1, c.carga + PASSO / CORACAO.carga);
    return;
  } else if (c.carga >= 1) return choque(p);
  else c.carga = 0;
  if ((p.tique - (c.ultima?.tique ?? c.inicio)) * PASSO > CORACAO.parado) c.fluxo = desce(c.fluxo, CORACAO.cai / p.M * PASSO);
  if (c.fluxo < CORACAO.falhou) c.pas = false;
}

export const tempoDaParada = p => { const total = GERAL.parada * p.M * p.folga; return { total, falta: Math.max(0, (1 - p.coracao.gasto) * total) }; };

// ---------- gemido ----------

function proximoGemido(p) { p.gemido.cada = p.gemido.falta = entre(() => dado(p), ...GEMIDO.cada); }

/** 0..1: quão perto do rastreador está quem está mais perto. 0 a partir de `perto`, e depois que ele foi embora. */
export const colados = p => p.rastreador.estado === 'foi' ? 0 : Math.max(0, 1 - Math.min(...p.gente.filter(g => g.ligado).map(g => Math.abs(g.x - ondeEsta(p)))) / GEMIDO.perto);

function passoGemido(p) {
  const s = p.gemido, perto = colados(p);
  s.falta -= PASSO * (1 + perto * (s.cada / GEMIDO.cadaPerto - 1));
  if (s.falta > 0) return;
  proximoGemido(p);
  avisa(p, { e: 'gemido', x: LUGARES.maca, vol: 1 + perto * (GEMIDO.volPerto - 1) });
}

export function passoCoracao(p, maos) {
  if (p.coracao.estado === 'bate') passoGemido(p); else passoParada(p, maos);
}
