// O que cada um diz no balao. As regras mandam so o codigo da fala: aqui ele vira frase.
const LADO = { '-1': 'esquerda', 1: 'direita' };
const DESENHO = {
  polvoBravo: 'um polvo bravo', polvoTriste: 'um polvo triste', polvoChapeu: 'um polvo de chapéu', aranha: 'uma aranha',
  aranhaChapeu: 'uma aranha de chapéu', chapeu: 'um chapéu', disco: 'um disco voador', aguaViva: 'uma água-viva'
};
const semArtigo = des => { const t = DESENHO[des].replace(/^uma? /, ''); return t[0].toUpperCase() + t.slice(1); };
export const ONDE = { painel: 'no painel', armario: 'no armário', traseira: 'aqui atrás' };
export const ASSUME = {
  volante: 'Eu dirijo!', cirurgia: 'Eu opero!', arma: 'Eu atiro!', fogo: 'Eu apago!', extintor: 'Vou pegar o extintor!', massagem: 'Eu faço a massagem!',
  caixinha: 'Eu cuido da caixinha!', porta: 'Eu grudo no caminhão!', manual: 'Peguei o manual!', procura: 'Vou procurar!'
};
export const FALAS = {
  // a quem dirige
  freia: 'Freia!', acelera: 'Acelera!', vira: e => `Vira pra ${LADO[e.lado]}!`, reto: 'Vai reto!', luz: 'Luz aqui!', encosta: 'Encosta no caminhão!',
  // quem dirige
  vou: e => `Vou pra ${LADO[e.lado]}!`, vouFrear: 'Vou frear!', vouAcelerar: 'Vou acelerar!', tranco: 'Segura!',
  viatura: e => e.lado ? `Viatura na ${LADO[e.lado]}!` : 'Viatura colada atrás!', naoDa: 'Agora não dá!', abre: 'Peraí, vou abrir!', espera: 'Espera o poste!', daLuz: 'Toma a luz!', empresta: 'Toma, mas é rápido!', tiraLuz: 'Preciso do farol!',
  // da ferida
  cortando: 'Tô cortando, vai reto!', limpa: 'Limpa o sangue!', tiraAMao: 'Tira a mão!', saiu: 'Saiu!',
  // do rastreador
  achei: 'Achei!', desenho: e => `Aqui tem ${DESENHO[e.des]}.`, numero: e => `${semArtigo(e.des)}: ${e.n}.`, soltei: 'Soltei!', grudei: 'Grudou!',
  // de resto
  fogo: e => `Fogo ${ONDE[e.onde] ?? 'na van'}!`, apaguei: 'Apaguei!', derrubei: 'Menos uma!', parou: 'O coração parou!', voltou: 'Voltou!',
  assumo: e => ASSUME[e.onde] ?? 'Deixa comigo!', ok: 'Tá!'
};
/** A frase de um evento `fala`, ou null se o codigo e novo e ninguem escreveu. */
export function textoDaFala(e) {
  const f = FALAS[e.o];
  return typeof f === 'function' ? f(e) : f ?? null;
}
/** Estas nao podem passar batido: o balao fica com a cor de alerta. */
export const URGENTE = new Set(['tranco', 'viatura', 'fogo', 'parou']);

/** O que fazer agora, e o que dizer quando acaba. */
export const METAS = {
  corte: ['Corte pela linha', 'Aberto'], bala: ['Tire a bala', 'A bala saiu'], costura: ['Costure', 'Fechado'], achar: ['Ache o rastreador', 'Achou'],
  soltar: ['Solte o rastreador', 'Solto'], grudar: ['Grude num caminhão', 'Foi embora com o caminhão'], coracao: ['Traga ele de volta', 'O coração voltou'],
  derruba: ['Derrube as viaturas', 'Todas fora'], posto: ['Chegue ao posto', 'Chegaram']
};
