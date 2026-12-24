// A fuga: escolhe a cena pela visao, entra e sai de cada lugar com a camera, e poe por cima o que e igual em todas.
import { telaCheia } from '../palco/palco.js';
import { criaInterface } from './interface.js';
import { criaLicoes } from './licoes.js';
import { naVan } from './van.js';
import { criaAvisoDaAbelha } from './abelha.js';

const PASSA = .35, INTEIRO = telaCheia.mundo;                                       // quanto dura a passagem de um lugar para outro
const perto = ([x, y], l) => {
  const a = l * 9 / 16;
  return [Math.max(0, Math.min(1280 - l, x - l / 2)), Math.max(0, Math.min(720 - a, y - a / 2)), l, a];
};
const entre = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), macio = t => t * t * (3 - 2 * t);
export const lugarDe = v => v.eu.func ?? 'van';

// rede: a de verdade, o jogo de uma pessoa so, ou uma de mentira com a mesma cara (vitrine). solo: { missao, dificil, aoRepetir }, sozinho
export function criaTelaDaPartida({ palco, capa, entrada, som, voz, rede, elenco, aoSair, solo = null }) {
  let atual = null, passagem = null, ultimo = null, abriuTablet = false, quadros = 0, ligada = true, parada = false, quem = null, mouse = null, seta, faltando = 0;
  const troca = lugar => { if (!parada && ligada) rede.troca(lugar); },
    interfaces = criaInterface(capa, { voz, aoSair, solo: solo && { ...solo, aoTrocar: troca }, pausa: sim => { if (!solo) return; parada = sim; rede.pausa?.(sim); if (sim) som.cala(); } }), licoes = criaLicoes(capa);
  const aviso = criaAvisoDaAbelha(capa);
  // sozinho, 1, 2 e 3 trocam de personagem. As de pedir acendem enquanto estao apertadas
  const TROCA = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }, apertadas = new Set();
  const desce = e => { apertadas.add(e.code); if (solo && !e.repeat && TROCA[e.code] !== undefined) troca(TROCA[e.code]); }, sobe = e => apertadas.delete(e.code), larga = () => apertadas.clear();
  // sozinho, sair da janela para o jogo
  const escondeu = () => { if (solo && document.hidden && !parada && ligada && ultimo && !ultimo.fim) interfaces.menu(); };

  // o que desenhar agora: a cena do lugar, com o tablet por cima quando ele esta aberto
  function desenha(nome, v, ev, vista, dt) {
    const prof = v.eu.prof, cena = elenco.cena(nome, prof),
      tablet = v.eu.manual && nome === lugarDe(v) ? elenco.cena('manual', prof) : null;
    if (tablet && !abriuTablet) tablet.fecha();
    abriuTablet = !!tablet; const r = cena.desenha(v, ev, vista, dt);
    if (tablet) tablet.desenha(v, nome, { ...vista, mundo: nome === 'van' ? INTEIRO : r.mundo ?? vista.mundo }, dt, mouse);
    return r;
  }
  // a visao com que uma cena se desenha. Quem ja saiu de la (ou ainda nao pode aparecer) fica com a ultima que serviu
  const ultimas = {}, visaoDe = (qual, nome, v) => {
    if (qual === nome) return ultimas[nome] = v;
    if (qual === 'van' || !ultimas[qual]) return v;
    return { ...ultimas[qual], tique: v.tique, luz: v.luz, policia: v.policia, van: v.van };
  };
  function mostra(v, ev, dt) {
    elenco.segue(v); const nome = lugarDe(v), prof = v.eu.prof, eu = [naVan(v.eu.x)[0], 400];
    // trocou de personagem: busca o lugar dele. Enquanto nao chega, aparece a van em corte
    if (prof !== quem) { quem = prof; passagem = null; for (const n of [nome, ...(v.eu.manual ? ['manual'] : [])]) elenco.pede(n, prof).catch(e => console.error(e)); }
    // a rede falhou quando a tela dali foi buscada: pede de novo, de segundo em segundo. Se ela so esta a caminho, isto nao muda nada
    const falta = [nome, ...(v.eu.manual ? ['manual'] : [])].filter(n => !elenco.cena(n, prof)); faltando = falta.length ? faltando + dt : 0;
    if (faltando > 1) { faltando = 0; for (const n of falta) elenco.pede(n, prof).catch(e => console.error(e)); }
    if (nome !== atual) ultimas[nome] = v;
    if (atual === null || !elenco.cena(atual, prof)) atual = elenco.cena(nome, prof) ? nome : 'van';
    // a cena nova so entra quando ja pode aparecer
    // caiu num tranco, ou voltou para a arma: corte seco, sem escurecer. Acontece muito, e quem atira nao pode perder a rua de vista
    if (nome !== atual && !passagem && elenco.cena(nome, prof)) { const seco = nome === 'van' && v.eu.caido > 0 || nome === 'arma'; passagem = { de: atual, para: nome, t: seco ? PASSA * .55 : 0, seco }; }
    let qual = atual, mundo = INTEIRO, apaga = 0;
    if (passagem) {
      passagem.t += dt;
      const t = passagem.t / PASSA,
        chega = passagem.de === 'van' ? perto(eu, 560) : perto([640, 330], 1120),
        sai = passagem.para === 'van' ? perto(eu, 700) : perto([640, 360], 1160);
      if (t < .45) {
        const k = macio(t / .45);
        qual = passagem.de; mundo = entre(INTEIRO, chega, k); apaga = k * k;
      } else if (t < 1) {
        const k = macio((t - .45) / .55);
        atual = qual = passagem.para; mundo = entre(sai, INTEIRO, k); apaga = passagem.seco ? 0 : (1 - k) ** 2;
      } else { atual = qual = passagem.para; passagem = null; }
    }
    const vis = visaoDe(qual, nome, v), cena = { desenha: (x, e, vista, d) => ({ ...desenha(qual, x, e, vista, d), apaga }) };
    palco.quadro([{ cena, v: vis, ev: vis === v ? ev : ev.filter(e => e.e === 'tranco'), vista: { tela: telaCheia.tela, mundo, mouse: interfaces.livre ? seta : null } }], dt); // com um cartao aberto, quem aponta e a seta do sistema
    interfaces.quadro(v, ev, { rede, cena: qual === 'van' ? elenco.cena('van', prof) : null, nome: passagem ? null : atual, dt });
  }

  return {
    parte: true, get ultimo() { return ultimo; }, get quadros() { return quadros; }, get lugar() { return atual; }, mostra,
    async abre() {
      // o primeiro quadro diz a profissao e onde a pessoa comeca
      const q = await new Promise(ok => {
        const olha = () => {
          if (!ligada) return ok(null);
          const q = rede.quadro(performance.now(), entrada.le());
          q ? ok(q) : setTimeout(olha, 30);
        };
        olha();
      });
      if (!q) return;
      palco.comp.semPressa = false;
      await Promise.all(['van', lugarDe(q.v), ...(q.v.eu.manual ? ['manual'] : [])].map(n => elenco.pede(n, q.v.eu.prof)));
      capa.parentElement.classList.add('jogando');
      interfaces.abre(); entrada.ativa(true);
      // o tiro leva junto o que a pessoa via na mira: ali a rua tem curva
      entrada.aoAgir(a => { if (ligada && !parada) rede.acao(a.a === 'tiro' ? { ...a, ...elenco.cena('arma', ultimo?.eu.prof)?.naMira } : a); });
      entrada.aoTeclar(c => { if (ligada && c === 'Escape') interfaces.menu(); });
      addEventListener('keydown', desce); addEventListener('keyup', sobe); addEventListener('blur', larga); document.addEventListener('visibilitychange', escondeu);
    },
    quadro(agora, dt) {
      if (parada) return ultimo && mostra(ultimo, [], 0);
      const teclas = entrada.le(), q = rede.quadro(agora, teclas);
      if (!q) return;
      const { v, ev } = q; ultimo = v; quadros++; interfaces.pedindo(apertadas); seta = teclas.mira; if (solo) mouse = seta;
      entrada.segue(v); som.quadro(v, ev); voz.quadro(v);
      v.eu = { ...v.eu, nivel: voz.nivel ?? 0 };          // a minha voz quem mede e este navegador; a dos outros vem na visao
      mostra(v, ev, dt);
      aviso.quadro(v);
      licoes.quadro(v, ev, passagem ? null : atual, teclas, interfaces.livre, dt, interfaces.frase, interfaces.parando);
    },
    fecha() {
      ligada = false; removeEventListener('keydown', desce); removeEventListener('keyup', sobe); removeEventListener('blur', larga); document.removeEventListener('visibilitychange', escondeu);
      entrada.ativa(false); som.cala(); interfaces.fecha(); licoes.fecha(); aviso.fecha();
      elenco.recomeca(); capa.parentElement.classList.remove('jogando');
    },
  };
}
