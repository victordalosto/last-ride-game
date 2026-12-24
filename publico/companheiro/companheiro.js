// Um companheiro: joga qualquer função, avisa o que vai fazer e obedece quem manda. É quem completa a van de quem joga sozinho,
// e é também quem joga as partidas simuladas dos testes. Só recebe o que um jogador de verdade recebe: a visão e os eventos do lugar dele.
import { PASSO, LUGARES, PINCA } from '../../regras/numeros.js';
import { criaMente, POR_SEGUNDO } from './mente.js';
import { criaPapeis } from './papeis.js';
import { criaVolante } from './volante.js';
import { criaFerida } from './ferida.js';
import { criaCaixinha } from './caixinha.js';
import { criaCoracao } from './coracao.js';
import { criaArma } from './arma.js';
import { criaFogo } from './fogo.js';
import { criaAbelha } from './abelha.js';

export { POR_SEGUNDO };
const FUNCAO = { volante: 'volante', cirurgia: 'cirurgia', ajuda: 'cirurgia', massagem: 'massagem', arma: 'arma', fogo: 'fogo' };
const DIZ_QUE_ASSUME = { volante: 'volante', cirurgia: 'cirurgia', massagem: 'massagem', arma: 'arma', fogo: 'extintor', rastreador: 'procura', manual: 'manual' };

/** chefe: diz o lugar da pessoa com quem ele joga, ou null se não há ninguém mandando. Ele fica com o que ela não está fazendo. */
export function criaCompanheiro({ lugar, habilidade = 0.85, semente = 1, manias = [], chefe = () => null }) {
  const m = criaMente({ lugar, habilidade, semente, manias }), { sabe, rnd, erra, age, vaiAte, usaEm } = m, vendo = [];
  const caixinha = criaCaixinha(m), volante = criaVolante(m), ferida = criaFerida(m), coracao = criaCoracao(m), arma = criaArma(m), fogo = criaFogo(m), papeis = criaPapeis(m, chefe), abelha = criaAbelha(m), oficios = [caixinha, volante, ferida, coracao, arma, fogo];
  let avisos = [], func = null, dormia = false, fazia = null;

  function anota(v, ev) {
    for (const e of ev) {
      for (const o of oficios) o.aconteceu(e);
      if (e.e === 'etapa') m.pensaAte = m.t + (1.5 + rnd()) * (1 + 2 * erra); // ler a frase, entender, combinar
      if (e.e === 'ataque' && rnd() < habilidade) avisos.push(m.t + 1 - m.cabeca / POR_SEGUNDO); // a sirene sobe: quem ouviu se segura
    }
    if (v.eu.func !== func) { func = v.eu.func; if (func) m.pensaAte = Math.max(m.pensaAte, m.t + (0.4 + 0.6 * rnd()) * (1 + 2 * erra)); } // outra tela
    // olhando a van já se sabe muita coisa: se a ferida ainda pede gente, e o que falta fazer
    if (v.coracao.estado === 'bate') sabe.fechada = !v.lugares.some(l => l.nome === 'ferida');
    const meta = id => v.missao.metas.find(q => q.id === id)?.feita;
    sabe.balaFora = v.ferida ? !v.ferida.bala : !!(meta('bala') ?? sabe.fechada); sabe.foi ||= !!meta('grudar');
    papeis.anota(v);
  }

  function faz(v, papel) {
    const { eu } = v, func = FUNCAO[papel];
    if (eu.caido > 0) return;
    if (papel === 'rastreador') return caixinha.faz(v);
    // "Eu atiro!" "Vou pegar o extintor!" Só quando muda, e não no começo
    if (papel !== fazia) { if (fazia !== null && m.t > 4 && DIZ_QUE_ASSUME[papel] && !eu.func && m.deVez('assumo', 5)) m.diz('assumo', { onde: DIZ_QUE_ASSUME[papel] }); fazia = papel; }
    // quem dirige só larga o volante com outra pessoa segurando junto
    if (eu.func === 'volante' && papel !== 'volante') { if (eu.manda && eu.junto === null) return volante.faz(v); return age('sai'); }
    if (eu.func && eu.func !== func) return age('sai');
    if (eu.naMao === 'caixinha') return eu.frente?.nome === 'porta' ? vaiAte(LUGARES.maca, 0.2) : age('usa'); // larga no chão. Em frente à porta, o E abriria a porta de novo
    if (papel === 'volante') return eu.func ? volante.faz(v) : usaEm(v, LUGARES.volante, ['volante']);
    if (papel === 'cirurgia' || papel === 'ajuda') {
      if (!eu.func) return usaEm(v, LUGARES.ferida, ['ferida']);
      const le = m.leitura.falta() && papel === 'cirurgia';
      if (eu.manda && le !== eu.manual && (le || m.ha('manual') > 1)) age('manual');
      return ferida.faz(v);
    }
    if (papel === 'massagem') return eu.func ? coracao.massageia(v) : usaEm(v, LUGARES.ferida, ['massagem']);
    if (papel === 'reveza') { if (vaiAte(LUGARES.ferida, 0.3)) m.agarra(); return; }
    if (papel === 'manual') { const quer = v.outros.some(o => o.func === 'caixinha'); if (quer !== eu.manual) age('manual'); if (eu.manual) { m.agarra(); m.leitura.responde(v); } return; }
    if (papel === 'dinheiro') return coracao.jogaDinheiro(v);
    if (papel === 'arma') return arma.atira(v);
    if (papel === 'fogo') return fogo.apaga(v);
    if (eu.manual) age('manual');
    if (vaiAte(LUGARES.maca, 0.5)) m.agarra(); // sem função, fica de pé perto do amigo
  }

  return {
    lugar, papel: null, get alvo() { return volante.alvo; },
    /**
     * Olha uma vez. Devolve { teclas, acoes: [{ a, em? }], falas: [{ o, ... }] }. em: o tique em que a ação acontece, se não for já.
     * dela: quando é a pessoa que está neste lugar, as teclas dela. Ele só acompanha, para continuar de onde ela parar.
     */
    ve(v, ev, dela = null) {
      vendo.push({ v, ev });
      m.abre(v.tique * PASSO);
      if (vendo.length > m.cabeca) {
        const q = vendo.shift();
        anota(q.v, q.ev);
        m.acheMe(q.v.eu);
        if (!dela && dormia) for (const o of oficios) o.acorda?.(q.v);
        dormia = !!dela;
        if (!dela) {
          const papel = this.papel = papeis.papel(q.v);
          if (!abelha.para(q.v)) { faz(q.v, papel); m.teclas.mira = m.mira; abelha.alivia(q.v); }
          // quem ouviu "lombada!" se segura na hora, menos quem dirige ou já está com a bala quase fora
          avisos = avisos.filter(a => a > m.t - 0.45);
          if (avisos.some(a => a < m.t + 0.35) && q.v.eu.func !== 'volante' && !(q.v.ferida?.bala?.sobe > PINCA.salva)) { m.teclas.segura = true; m.teclas.anda = 0; }
        }
      }
      if (dela) { m.mira = dela.mira; m.falas = []; }
      m.lembra(dela ?? m.teclas);
      return { teclas: m.teclas, acoes: m.acoes, falas: m.falas };
    },
    /** Uma fala que chegou no ouvido dele: { o, ... }, com `demorou`, os segundos entre ela ser dita e ele poder agir. */
    ouve(f) {
      if (f.o === 'tranco') avisos.push(m.t + (f.falta ?? 0.8) - (f.demorou ?? 0));
      for (const o of oficios) o.ouve(f);
    },
  };
}
