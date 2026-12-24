// Dirigir: escolher a faixa, desviar, frear na lombada, revidar viatura, atender pedido e avisar antes de mexer.
import { RUA, BECO, VAN, CAMINHAO, POLICIA } from '../../regras/numeros.js';
import { passoVan, deLado } from '../../regras/van.js';
import { curvaEm, apagadoEm } from '../../regras/estrada.js';
import { POR_SEGUNDO, PASSOS, limita, menor } from './mente.js';

// pediram uma curva e não há rua daquele lado: com menos de `pouco` metros, abre primeiro; faz a curva quando houver `basta`, por `curva` segundos; ou `desiste`
const ABRE = { pouco: 2.2, basta: 4, curva: 0.9, desiste: 7 };
// pediram a luz onde não há poste: empresta por tantos segundos, sem passar desta velocidade, porque ele também fica sem ver. Depois descansa antes de emprestar de novo
const EMPRESTA = { por: 5, descansa: 6, v: 11 };
const ONDE_DIRIGIR = RUA.faixas.flatMap(x => [x, x - 0.85, x + 0.85]);
// até onde dá para ver, em metros: a lanterna de um carro, o que está embaixo de um poste, na luz do farol, e no escuro
const VISTA = { carro: 130, poste: 80, farol: 50, escuro: 8, boca: 90 };

export function criaVolante(m) {
  const { sabe, habilidade, erra, rnd, normal, nao, diz, age, deVez, feito } = m, atraso = m.cabeca / POR_SEGUNDO;
  const notou = new Map(), avisei = new Map(); // de quão longe reparou em cada coisa, e o que já avisou
  let alvoX = 0, reta = 0, respiraAte = 0, soltoAte = 0, freadas = [], virar = null, acelerar = null, preso = null, saindo = false, abre = false, duelo = null;
  let manso = false; // estão atrás da bala e ninguém colado: dirige sem mexer nela. Muda de faixa e acelera aos toquinhos, e fica perto do meio da rua, para caber a próxima curva
  let fez = 0, abrindo = null; // para que lado já virou neste aperto da tecla · { lado, desde, ate }, a curva que espera a van abrir espaço
  let pediuLuz = false, emprestada = -99; // até quando a luz é de quem opera, mesmo no trecho sem poste
  const toquinho = (sim, de) => Math.floor(m.t * POR_SEGUNDO + 0.5) % de < sim;
  const ordem = { freia: false, acelera: false, esquerda: false, direita: false, luz: false }; // o que a pessoa está pedindo agora, pelas teclas

  /** A van daqui a pouco: o que ele viu mais o que as mãos dele já fizeram desde então. */
  function minhaVan(v) {
    const r = v.rua, van = { x: r.x, z: r.z, v: r.v, dir: r.dir, giro: r.dir, a: 0 };
    for (const q of m.minhas) for (let i = 0; i < PASSOS; i++) passoVan(van, q, { curva: curvaEm(r, van.z) });
    return van;
  }
  const nota = id => { if (!notou.has(id)) notou.set(id, 1 - 1.5 * erra * rnd()); return notou.get(id); };
  /** O que ele enxerga agora: de noite, buraco e lombada só com luz em cima. */
  const olhos = v => c => c.z - v.rua.z < nota(c.id) * (c.tipo in RUA.veiculos ? VISTA.carro : c.tipo === 'boca' ? VISTA.boca : v.rua.beco || !apagadoEm(v.rua, c.z) ? VISTA.poste : v.luz.farol > 0.5 ? VISTA.farol : VISTA.escuro);

  /** O custo de cada lugar da pista para ele agora. quero: a velocidade em que gostaria de ir. */
  function notaDaRua(v, van, ve, quero, conforto = true) {
    const r = v.rua, lat = deLado(van.v), calmo = !sabe.balaFora || v.etapa === 'parada', ataque = r.viaturas.some(c => c.prepara > 0);
    return x => {
      const T = Math.abs(x - van.x) / lat + 0.3; let s = conforto ? Math.abs(x - van.x) * (calmo ? 0.8 : 0.3) + (x === alvoX ? 0 : m.t < reta ? 3 : 0.7) : 0; // "segura reto!": só sai da faixa se precisar
      if (conforto && manso) s += 5 * Math.max(0, Math.abs(x - (r.pista[0] + r.pista[1]) / 2) - 1.8);
      for (const c of r.carros.filter(ve)) {
        const k = RUA.veiculos[c.tipo], z = c.z + c.v * atraso, gap = z - van.z - k.meioC - VAN.comprimento / 2, lx = k.meiaL + VAN.largura / 2 + 0.35, fecha = van.v - c.v;
        if (c.x < Math.min(x, van.x) - lx || c.x > Math.max(x, van.x) + lx || gap < -2 * k.meioC - VAN.comprimento - 1) continue;
        if (gap < 0) { if ((x - van.x) * (c.x - van.x) > 0 && Math.abs(c.x - van.x) > k.meiaL + VAN.largura / 2 - 0.1) s += 100; continue; } // está ao lado: para lá, não
        if (Math.abs(c.x - x) < lx) s += Math.max(0, quero - c.v) * Math.max(0, 1 - gap / 70) + (fecha > 0.3 ? 6 / (gap / fecha + 0.3) : 0); // vai ficar atrás dele
        else if (fecha > 0.3 && gap / fecha < T) s += 60; // bate antes de acabar de passar
      }
      for (const c of r.coisas.filter(ve)) if (c.tipo === 'buraco' && c.z > van.z && c.z - van.z < 50 && Math.abs(c.x - x) < c.largo / 2 + 0.9) s += 5;
      if (ataque && Math.abs(x - van.x) < 1.75) s += 4;
      return s;
    };
  }
  const naPista = (r, x) => limita(x, r.pista[0] + VAN.largura / 2 + 0.7, r.pista[1] - VAN.largura / 2 - 0.7);
  const ondeIr = (...a) => menor([naPista(a[0].rua, alvoX), ...ONDE_DIRIGIR], notaDaRua(...a));

  /** Preso atrás de um, com outro do lado: tira o pé, deixa o do lado ir embora e entra atrás dele, até a faixa livre. Devolve até que velocidade ir. */
  function sai(v, van, ve) {
    const { carros } = v.rua, livre = x => Math.min(60, ...carros.filter(c => ve(c) && Math.abs(c.x - x) < 2.2 && c.z > van.z + 3).map(c => c.z - van.z));
    if (livre(van.x) > (saindo ? 40 : 16) || van.v > 13.5 || saindo && m.t - preso > 15) { preso = null; saindo = false; return Infinity; }
    preso ??= m.t;
    const x = RUA.faixas.reduce((a, f) => livre(f) > livre(a) ? f : a, RUA.faixas[1]), perto = RUA.faixas.reduce((a, f) => Math.abs(f - van.x) < Math.abs(a - van.x) ? f : a), lado = Math.sign(x - (sabe.balaFora ? van.x : perto));
    if (m.t - preso < 2 || !lado || livre(x) < livre(van.x) + 12) { saindo = false; return Infinity; }
    saindo = !sabe.balaFora; // com a bala lá dentro vale esperar a brecha. Fugindo, não
    const vizinho = carros.find(c => (c.x - van.x) * lado > 0 && Math.abs(c.x - van.x) < 4.5 && Math.abs(c.z - van.z) < RUA.veiculos[c.tipo].meioC + VAN.comprimento / 2 + 2);
    if (vizinho) { abre = true; return vizinho.v - 3.5; }
    alvoX = saindo ? perto + lado * RUA.larguraFaixa : x; return Infinity;
  }

  /** Pediram para virar. Só vira se couber na rua; encostado no meio-fio, primeiro abre espaço do outro lado. Devolve se está virando. */
  function viraSeDer(v, van, ve, vel) {
    if (!virar) return false;
    const { lado, seg } = virar, anda = deLado(van.v) * seg, [a, b] = v.rua.pista, espaco = lado > 0 ? b - VAN.largura / 2 - van.x : van.x - a - VAN.largura / 2, livre = x => notaDaRua(v, van, ve, vel, false)(x) < 9;
    if (virar.comecou === undefined) {
      if (m.t - virar.desde > (manso ? 6 : 3.5)) { virar = null; return false; }
      if (espaco > Math.min(1.2, anda) && livre(van.x + lado * Math.min(anda, espaco))) virar.comecou = m.t;
      else {
        if (!virar.disse) { virar.disse = true; diz('naoDa', { lado }); }
        const x = van.x - lado * RUA.larguraFaixa;
        if (espaco < 1.2 && livre(x)) alvoX = naPista(v.rua, x);
        return false;
      }
    }
    if (m.t >= virar.comecou + seg) { virar = null; return false; }
    m.teclas.dir = lado; alvoX = naPista(v.rua, van.x + lado * deLado(van.v) * 0.1);
    return true;
  }

  /** A pessoa pede segurando a tecla: faz enquanto ela segura, se couber na rua. Devolve o que ficou por conta dela. */
  function obedece(v, van, ve, vel, limite) {
    const acel = ordem.freia ? -1 : ordem.acelera ? 1 : 0, lado = (ordem.direita ? 1 : 0) - (ordem.esquerda ? 1 : 0), feitas = { acel: false, dir: false };
    if (acel && (acel < 0 ? van.v > VAN.vMin + 1 : van.v <= limite)) { m.teclas.acel = acel; feitas.acel = true; soltoAte = respiraAte = m.t + 5; }
    const [a, b] = v.rua.pista, espaco = l => l > 0 ? b - VAN.largura / 2 - van.x : van.x - a - VAN.largura / 2, nota = notaDaRua(v, van, ve, vel, false);
    const cabe = (l, minimo = 0.4) => espaco(l) > minimo && nota(van.x + l * Math.min(1.5, espaco(l))) < 60, vira = l => { m.teclas.dir = l; alvoX = naPista(v.rua, van.x + l * 0.6); feitas.dir = true; fez = l; };
    if (abrindo && (lado === -abrindo.lado || m.t - abrindo.desde > ABRE.desiste)) abrindo = null;
    if (abrindo) { // vai para o outro lado, devagar, até caber. Aí faz a curva que pediram, mesmo que já tenham soltado a tecla
      const l = abrindo.lado, sai = cabe(-l);
      if (abrindo.ate === undefined && (espaco(l) > ABRE.basta || !sai && espaco(l) > ABRE.pouco)) { abrindo.ate = m.t + ABRE.curva; diz('vou', { lado: l }); }
      if (abrindo.ate === undefined) { if (sai) { m.teclas.dir = manso && !toquinho(2, 4) ? 0 : -l; alvoX = naPista(v.rua, van.x - l * 0.6); feitas.dir = true; } } // sem ter para onde abrir, segue dirigindo e tenta de novo
      else if (m.t < abrindo.ate && cabe(l)) vira(l); else { abrindo = null; fez = l; }
      return feitas;
    }
    if (!lado) return feitas;
    if (cabe(lado, fez === lado ? 0.4 : ABRE.pouco)) vira(lado);
    else if (fez !== lado) { abrindo = { lado, desde: m.t }; diz('abre', { lado }); }
    return feitas;
  }

  /** A viatura ao lado abriu para bater: joga a van em cima dela. O camburão não sai do lugar, então freia. Por trás, sai da frente. */
  function revida(v) {
    const vem = v.rua.viaturas.find(c => c.prepara > 0 && !c.fora), chega = v.rua.viaturas.find(c => c.lado && !c.fora && !c.embora && !notou.has('ao lado' + c.id + c.lado));
    if (chega && !vem) { notou.set('ao lado' + chega.id + chega.lado, 1); diz('viatura', { lado: chega.lado }); } // encostou: quem está lá atrás já sabe de que lado vem
    if (vem && (duelo?.id !== vem.id || m.t - duelo.t > 2.5)) {
      duelo = { id: vem.id, t: m.t, lado: vem.lado, pesado: vem.tipo === 'camburao', sim: rnd() < 0.8 * habilidade - 0.8 * erra };
      // "Segura!" se vai apanhar. Se vai jogar a van em cima dela, diz para que lado
      if (duelo.sim && !duelo.pesado && duelo.lado) diz('vou', { lado: duelo.lado }); else diz('tranco', { falta: (1 - vem.prepara) * POLICIA.aviso });
    }
    if (!duelo?.sim || m.t - duelo.t > 1.1) return false;
    if (duelo.pesado && duelo.lado) m.teclas.acel = -1; else m.teclas.dir = duelo.lado || (v.rua.x > -3.5 ? -1 : 1);
    return true;
  }

  /** "Lombada!" "Buraco!" */
  function gritaTranco(c, falta) {
    if (falta > 3 || notou.has('aviso' + c.id)) return;
    notou.set('aviso' + c.id, 1); if (rnd() < 0.7 + 0.3 * habilidade) diz('tranco', { falta });
  }
  /** "Vou frear!" "Vou pra esquerda!" Espera um instante para o outro se preparar, se der tempo. Às vezes esquece de avisar. Devolve se já pode. */
  function avisa(o, lado, ja) {
    const chave = o + (lado ?? ''); let a = avisei.get(chave);
    if (!a || m.t - a.t > 3) { avisei.set(chave, a = { t: m.t, disse: rnd() < habilidade }); if (a.disse) diz(o, lado ? { lado } : {}); }
    return ja || !a.disse || m.t - a.t >= 0.8;
  }

  function dirige(v) {
    if (!v.rua.beco && revida(v)) return;
    const { teclas, t } = m, r = v.rua, van = minhaVan(v), ve = olhos(v);
    const corrida = v.etapa === 'corrida', seguem = r.viaturas.filter(c => !c.embora && r.z - c.z < 60).length, comBala = !sabe.balaFora && !nao('bala'), longeDela = v.policia.perto > 20 ? v.policia.perto : Infinity; // a patrulha, lá atrás. Colada, correr não adianta
    const cortam = v.missao.metas.some(q => q.id === 'corte' && !q.feita) && v.outros.some(o => o.func === 'cirurgia'); // com a lâmina na pele, só se mexe se precisar
    let vel = corrida ? 17 + 6 * habilidade : v.etapa === 'bipe' ? 19.5 : v.etapa === 'parada' ? 15 : comBala ? (longeDela > 75 ? 16.3 : longeDela > 50 ? 18.5 : 20.5) : 18, zona = 0.3 + 0.3 * erra;
    manso = comBala && !cortam && !r.beco && !r.caminhao && (v.policia.perto ?? Infinity) > 45 && v.missao.metas.some(q => q.id === 'corte' && q.feita) && v.outros.some(o => o.func === 'cirurgia');
    // grudou: segura a faixa e não corre, até o caminhão sair dali e a polícia passar atrás dele
    const passando = !r.beco && (r.caminhao?.grudado && r.caminhao.z - CAMINHAO.meioC < van.z + 8 || r.viaturas.some(c => c.embora && !c.fora && c.z < van.z + 8));
    let x = null, limite = Infinity, daFrente = null; abre = false; // limite: acima disto, tem de frear já. abre: freia de propósito, para abrir espaço

    if (r.beco) {
      const c = r.coisas.filter(k => k.tipo !== 'poste' && k.z > van.z - 1).sort((a, b) => a.z - b.z)[0];
      x = c ? -Math.sign(c.x) * 0.75 : 0; vel = 13;
    } else {
      const boca = r.coisas.filter(c => c.tipo === 'boca' && c.z + c.comp > van.z + 4 && ve(c))[0], quer = seguem >= (corrida ? 2 : 3) && !r.caminhao && boca;
      if (r.caminhao && !r.caminhao.grudado && (sabe.solta || v.outros.some(o => o.naMao === 'caixinha')) && !sabe.foi) {
        const z = r.caminhao.z + r.caminhao.v * atraso, alinha = z + CAMINHAO.chapaZ - van.z;
        x = r.caminhao.x - CAMINHAO.meiaL - VAN.largura / 2 - CAMINHAO.boa; vel = r.caminhao.v + limita(alinha * 0.55, -6, 9); zona = 0.15 + 0.2 * erra;
        if (r.carros.some(c => ve(c) && Math.abs(c.x - x) < 2.6 && c.z - van.z > 0 && c.z - van.z < 14)) vel = Math.min(vel, r.caminhao.v - 2);
      } else if (passando) {
        x = alvoX = Math.min(van.x, RUA.faixas.at(-1) - CAMINHAO.meiaL - VAN.largura / 2 - CAMINHAO.boa); vel = CAMINHAO.v; zona = 0.15;
      } else {
        x = alvoX = ondeIr(v, van, ve, vel);
        if (quer && boca.z - van.z < 90) {
          x = alvoX = 0; vel = Math.min(vel, Math.sqrt(15.3 ** 2 + 9 * Math.max(0, boca.z - van.z - 6)));
          if (van.z > boca.z - van.v * 0.1 && van.x > BECO.faixa && van.v < BECO.vEntra) { teclas.dir = 1; if (van.v > 15.6) teclas.acel = -1; return; }
        }
      }
      for (const c of r.coisas) if (c.tipo === 'lombada' && c.z > van.z && ve(c)) {
        const d = c.z - van.z, passa = corrida ? 16.5 : 10.8;
        vel = Math.min(vel, Math.sqrt(passa ** 2 + 11 * Math.max(0, d - 2))); limite = Math.min(limite, 1 + Math.sqrt(passa ** 2 + 15 * Math.max(0, d - 1)));
        if (passa > 12 || van.v > Math.sqrt(12 ** 2 + 15 * d)) gritaTranco(c, d / van.v); // não vai dar para passar devagar
      }
      for (const c of r.coisas) if (c.tipo === 'buraco' && c.z > van.z && ve(c) && Math.abs(c.x - van.x) < c.largo / 2 + 0.7 && (c.z - van.z) / van.v < 1.5) gritaTranco(c, (c.z - van.z) / van.v);
      for (const c of r.carros.filter(ve)) {
        const k = RUA.veiculos[c.tipo], gap = c.z + c.v * atraso - van.z - k.meioC - VAN.comprimento / 2, fora = Math.abs(c.x - van.x) - k.meiaL - VAN.largura / 2;
        if (gap > -8 && gap < 45 && fora < 0.6 && fora > -0.6) zona = 0.1; // quase na lateral dele: acerta a mão
        if (gap > -1 && fora < 0.15) { vel = Math.min(vel, c.v + Math.sqrt(9 * Math.max(0, gap - 3)) - (gap < 3 ? 2 : 0)); limite = Math.min(limite, c.v + Math.sqrt(14 * Math.max(0, gap - 2))); if (!daFrente || gap < daFrente.gap) daFrente = { gap, v: c.v }; }
      }
    }

    const coladas = r.viaturas.filter(c => !c.embora && !c.fora && Math.abs(r.z - c.z) < 24).length; if (coladas >= 3 && deVez('muitas', 12)) diz('viatura', { lado: 0, quantas: coladas });
    if ((v.van.janela ? v.fumaca > 0.25 : !v.fogo) && deVez('janela', 3)) m.acoes.push({ a: 'janela' }); // a fumaça vem de trás: fecha a janelinha
    if (v.apagao) vel = Math.min(vel, 15); // sem farol, devagar
    if (m.t < emprestada) vel = Math.min(vel, EMPRESTA.v);
    if (corrida && !r.beco && vel < 14 && !r.coisas.some(c => c.tipo === 'lombada' && c.z > van.z && c.z < van.z + 60)) feito.set('preso', t);
    if (v.painel.sirene !== (corrida && m.ha('preso') < 4) && deVez('sirene', 2)) m.acoes.push({ a: 'sirene' });
    const dela = r.beco ? { acel: false, dir: false } : obedece(v, van, ve, vel, limite);

    // o pedido de quem opera vem antes do conforto, mas não antes de bater
    if (!r.beco && !r.caminhao) vel = Math.min(vel, sai(v, van, ve));
    if (acelerar && acelerar.comecou === undefined) { // com carro na frente, primeiro freia, para ter onde acelerar
      const chega = van.v + VAN.acel * acelerar.seg;
      if (!saindo && (!daFrente || daFrente.gap > 2.5 * (chega - daFrente.v) + 4)) acelerar.comecou = t;
      else if (t - acelerar.desde > (saindo ? 9 : 4)) acelerar = null;
      else { if (!acelerar.disse) { acelerar.disse = true; diz('naoDa'); } if (daFrente) vel = Math.min(vel, daFrente.v - 3.5); abre = true; }
    }
    if (acelerar && (t > acelerar.comecou + acelerar.seg || van.v > limite)) { acelerar = null; soltoAte = t + 6; }
    const freada = freadas.some(q => t >= q.de && t < q.ate), pedido = acelerar?.comecou !== undefined ? 1 : freada ? -1 : 0, firme = t < reta || v.painel.choque > 0 || cortam;
    freadas = freadas.filter(q => t < q.ate);
    const perigo = vel < van.v - 3, segura = firme && comBala && !r.beco, pode = (o, lado, ja) => !segura || avisa(o, lado, ja); // com a bala na pinça, avisa antes de mexer
    if (!dela.acel) {
      if (pedido) teclas.acel = pedido;
      else if (comBala && t < soltoAte && van.v <= limite && !abre) teclas.acel = vel < van.v - 1.2 && t * POR_SEGUNDO % 6 < 2 ? -1 : 0; // "agora não freia!": só uns toquinhos, que quase não mexem a bala
      else if (segura ? vel < van.v - 1.2 && pode('vouFrear', undefined, van.v > limite) : perigo || vel < van.v - 1.2 && !firme) teclas.acel = -1;
      else if (segura ? longeDela < 50 && vel > van.v + 1.2 && pode('vouAcelerar') : vel > van.v + 1.2 && !firme && !(comBala && t < respiraAte && van.v > 9 && longeDela > 50)) teclas.acel = manso && !toquinho(1, 3) ? 0 : 1;
    }
    if (dela.dir || !r.beco && !r.caminhao && !passando && viraSeDer(v, van, ve, vel)) return;
    x = r.beco || r.caminhao ? x : alvoX;
    const fim = van.x + van.dir * deLado(van.v) * Math.abs(van.dir) / VAN.dirVolta / 2, e = x - fim;
    // "segura reto!": deixa a van escorrer um pouco, mas não até o meio-fio nem até quem está do lado. Curva não se escolhe: vai fazendo
    const beira = Math.min(van.x - r.pista[0], r.pista[1] - van.x) - VAN.largura / 2, naCurva = curvaEm(r, van.z) !== 0;
    if (Math.abs(e) > (firme && !perigo ? limita(beira - 0.35, 0.25, 0.7) : zona) && (naCurva && Math.abs(e) < 1.5 || pode('vou', Math.sign(e), van.v > limite || beira < 0.5))) teclas.dir = manso && !perigo && van.v <= limite && !toquinho(2, 4) ? 0 : Math.sign(e);

    aLuz(v, van);
    if (Math.abs(e) < 0.5 && !firme) podeLer(v, van);
  }

  /** Uma bateria só: no trecho aceso, a luz é de quem opera; no apagado, do farol. Pede de volta um pouco antes de a rua sumir. Se pedirem, empresta. */
  function aLuz(v, van) {
    const r = v.rua, livre = r.beco || v.etapa === 'parada' || ![0, 1.6].some(s => apagadoEm(r, van.z + van.v * s)); let empresta = false;
    if (pediuLuz && v.apagao) diz('naoDa'); // a bateria queimou: não há luz para emprestar
    else if (pediuLuz && !livre && m.t >= emprestada) {
      if (m.t < emprestada + EMPRESTA.descansa || r.viaturas.some(c => c.prepara > 0)) diz('espera'); else { emprestada = m.t + EMPRESTA.por; empresta = true; diz('empresta'); }
    }
    pediuLuz = false; const quero = livre || m.t < emprestada ? 'maca' : 'farol';
    if (v.painel.bateria === quero) return;
    if (empresta) feito.set('chave', m.t); else if (!deVez('chave', 1)) return; // espera ver a luz mudar antes de mexer de novo
    m.acoes.push({ a: 'farol' });
    if (!empresta && v.outros.some(o => o.func === 'cirurgia') && deVez('falaDaLuz', 5)) diz(quero === 'maca' ? 'daLuz' : 'tiraLuz');
  }

  /** Com dois, quem dirige também lê o manual, só quando a rua deixa. Com três, não: outro lê. */
  function podeLer(v, van) {
    const r = v.rua;
    if (!m.leitura.falta() || r.beco || v.outros.filter(o => o.ligado !== false).length >= 2) return;
    const livre = van.z + van.v * 2.8, limpo = !r.carros.some(c => Math.abs(c.x - van.x) < 2.4 && c.z > van.z && c.z - van.z - (van.v - c.v) * 3 < 9) && !r.coisas.some(c => c.z > van.z && c.z < livre && c.tipo !== 'boca') && !r.curvas.some(c => c.z < livre && c.z + c.comp > van.z);
    if (limpo && !r.viaturas.some(c => c.prepara > 0) && !r.caminhao) { age('manual'); feito.set('abriu', m.t); }
  }

  return {
    get alvo() { return alvoX; },
    /** A pessoa largou o volante com ele: segue de onde a van está. */
    acorda(v) { if (v.rua) alvoX = naPista(v.rua, v.rua.x); virar = acelerar = duelo = abrindo = null; freadas = []; reta = 0; },
    faz(v) {
      if (!v.eu.manda) return;
      if (!v.eu.manual && v.rua) return dirige(v);
      if (v.manual) m.leitura.responde(v);
      if (v.eu.manual && (!m.leitura.falta() || m.t - (feito.get('abriu') ?? m.t) > 3)) age('manual');
    },
    aconteceu(e) { if (['tlim', 'voltou', 'escapou', 'espetada', 'choque'].includes(e.e)) reta = 0; },
    ouve(f) {
      // "freia!" não diz quanto: ele chuta. E às vezes volta a acelerar cedo demais, e a bala volta para o fundo
      if (f.o === 'freia') { freadas.push({ de: m.t, ate: m.t + limita(f.seg + normal(0.08 + 0.3 * erra), 0.15, 1.2) }); respiraAte = m.t + (rnd() < habilidade - 0.1 ? 7 : 1.5); }
      if (f.o === 'acelera') { acelerar = { seg: limita(f.seg + normal(0.1 + 0.4 * erra), 0.3, 1.6), desde: m.t }; soltoAte = m.t + 6; }
      if (f.o === 'vira') virar = { lado: f.lado, seg: limita(f.seg + normal(0.08 + 0.25 * erra), 0.2, 1.1), desde: m.t };
      if (f.o === 'reto' || f.o === 'cortando') reta = m.t + f.seg;
      if (f.o === 'pede') { ordem[f.que] = f.liga; if (f.que === 'luz' && f.liga) pediuLuz = true; if (f.liga) { virar = acelerar = null; if (f.que === 'esquerda' || f.que === 'direita') fez = 0; } }
    },
  };
}
