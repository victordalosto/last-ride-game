// A rua: gera o que vem pela frente, move o trânsito e diz no que a van bateu. Avenida de mão única, três faixas.
import { PASSO, RUA, BECO, TRANCO, VAN, TREINO, CAMINHAO } from './numeros.js';
import { dado, faixa as entre, escolhe } from './sorteio.js';
import { limita, anda, avisa, daTranco } from './comum.js';

/** Quanto há de avenida com poste e sem, nesta missão. */
const postes = p => ({ ...RUA, ...p.regra?.rua });
const METADE = RUA.larguraFaixa / 2, DIREITA = RUA.faixas.length - 1;
const medida = c => c.tipo === 'caminhao' ? CAMINHAO : RUA.veiculos[c.tipo];

export function criaRua(p) {
  const rnd = () => dado(p), comeco = tipo => RUA.primeiros + entre(rnd, 0, RUA[tipo][0]);
  p.rua = {
    id: 0, curvas: [], coisas: [], placas: [], carros: [], apagados: [],
    postes: { dado: p.semente | 0 }, // a luz da rua tem o seu próprio sorteio
    prox: { apagado: postes(p).aceso[1], curva: comeco('curva'), beco: comeco('beco'), lombada: p.treino ? TREINO.lombadaPrimeira : Math.max(RUA.lombadaPrimeira, comeco('lombada')), buraco: comeco('buraco'), transito: RUA.transitoDesde },
    beco: null, posto: null, protegida: 0, raspa: 0, trincas: 0,
  };
  gera(p, 1 - vDoTransito() / VAN.vIni);
  return p.rua;
}
const vDoTransito = () => { const t = Object.values(RUA.veiculos); return t.reduce((s, k) => s + k.sorte * (k.v[0] + k.v[1]) / 2, 0) / t.reduce((s, k) => s + k.sorte, 0); };

/** Força da curva neste ponto, com sinal: positiva para a direita. Vai chegando aos poucos. */
export function curvaEm(rua, z) {
  if (rua.beco) return 0;
  const c = rua.curvas.find(k => z >= k.z && z <= k.z + k.comp);
  return c ? c.lado * c.forca * Math.min(1, (z - c.z) / RUA.curvaEntra, (c.z + c.comp - z) / RUA.curvaEntra) : 0;
}

export const farolAceso = luz => luz.bateria === 'farol' && luz.escuro <= 0;

export function poePosto(p, distancia) {
  const z = p.van.z + distancia, r = p.rua;
  r.posto = { z };
  r.placas = r.placas.filter(q => !q.tipo.startsWith('posto'));
}

// ---------- o que vem pela frente ----------

function densidade(p, tipo) {
  const d = p.modo === 'treino' ? TREINO.densidade : p.regra?.densidade ?? RUA.densidade[p.etapa];
  return p.etapa === 'calma' ? d * (RUA.operando[tipo] ?? 1) : d; // o treino é uma calma que não acaba
}

/** Empurra um trecho para a frente até não encostar em nenhum dos outros. */
function ondeCabe(r, z, comp, folgas) {
  const outros = [...r.curvas.map(c => ({ ...c, tipo: 'curva' })), ...r.coisas].filter(c => folgas[c.tipo] !== undefined).sort((a, b) => a.z - b.z);
  for (const c of outros) if (z < c.z + c.comp + folgas[c.tipo] && z + comp > c.z - folgas[c.tipo]) z = c.z + c.comp + folgas[c.tipo] + 1;
  return z;
}

const poe = (r, lista, coisa) => r[lista].push({ id: ++r.id, ...coisa });

const NASCE = {
  curva(p, z, rnd) {
    const comp = entre(rnd, ...RUA.curvaComp);
    poe(p.rua, 'curvas', { z: ondeCabe(p.rua, z, comp, { curva: RUA.curvaEntra, lombada: RUA.lombadaLonge, boca: 0 }), comp, lado: rnd() < 0.5 ? -1 : 1, forca: entre(rnd, ...RUA.curvaForca) });
  },
  beco(p, z) {
    if (p.regra?.rua?.beco === false) return; // nesta missão não há onde se esconder
    if (p.caminhao || p.modo === 'treino') return;
    z = ondeCabe(p.rua, z, BECO.janela, { curva: 1, lombada: RUA.lombadaLonge, boca: RUA.visao });
    poe(p.rua, 'coisas', { tipo: 'boca', z, x: RUA.pista[1], largo: BECO.largura, comp: BECO.janela });
    p.rua.placas.push({ id: p.rua.id, tipo: 'beco', z: z - RUA.placaAntes });
  },
  lombada(p, z) {
    z = ondeCabe(p.rua, z, 0, { curva: RUA.lombadaLonge, boca: RUA.lombadaLonge, lombada: RUA.lombadaLonge });
    poe(p.rua, 'coisas', { tipo: 'lombada', z, x: (RUA.pista[0] + RUA.pista[1]) / 2, largo: RUA.pista[1] - RUA.pista[0], comp: RUA.buracoComp });
    p.rua.placas.push({ id: p.rua.id, tipo: 'lombada', z: z - RUA.placaAntes });
  },
  buraco(p, z, rnd) {
    z = ondeCabe(p.rua, z, RUA.buracoComp, { lombada: RUA.colado, buraco: RUA.livre });
    poe(p.rua, 'coisas', { tipo: 'buraco', z, x: escolhe(rnd, RUA.faixas) + (rnd() < 0.5 ? -1 : 1) * METADE / 2, largo: RUA.buracoLargo, comp: RUA.buracoComp });
  },
  transito(p, z, rnd) {
    const tipos = Object.entries(RUA.veiculos); let n = rnd() * tipos.reduce((s, [, t]) => s + t.sorte, 0);
    const [tipo, t] = tipos.find(([, k]) => (n -= k.sorte) < 0) ?? tipos[0], v = entre(rnd, ...t.v);
    const cabe = RUA.faixas.map((_, i) => i).filter(i => podeEstar(p, null, [i], z));
    if (!cabe.length) return;
    const faixa = p.caminhao ? cabe[0] : escolhe(rnd, cabe);
    poe(p.rua, 'carros', { tipo, z, x: RUA.faixas[faixa], faixa, v, cruzeiro: v, cor: rnd(), freia: false, troca: entre(rnd, ...RUA.trocaMoto) });
  },
};

/** junto: na partida, a rua nasce como se vocês já viessem andando. A van alcança os carros, então quem está à vista já ficou mais perto um do outro. */
function gera(p, junto = 1) {
  const r = p.rua, rnd = () => dado(p), horizonte = p.van.z + RUA.visao;
  for (const tipo of Object.keys(NASCE)) while (r.prox[tipo] < horizonte) {
    NASCE[tipo](p, r.prox[tipo], rnd);
    const [media, varia] = RUA[tipo];
    r.prox[tipo] += entre(rnd, media - varia, media + varia) / densidade(p, tipo) * (tipo === 'transito' ? junto : 1);
  }
  if (!p.treino) while (r.prox.apagado < p.van.z + RUA.apagadoVisto) {
    const { aceso, apagado } = postes(p), comp = entre(() => dado(r.postes), ...apagado);
    poe(r, 'apagados', { z: r.prox.apagado, comp });
    r.prox.apagado += comp + entre(() => dado(r.postes), ...aceso);
  }
  for (const [tipo, d] of [['posto500', 500], ['posto200', 200]]) if (r.posto && r.posto.z - d > p.van.z && r.posto.z - d < horizonte && !r.placas.some(q => q.tipo === tipo)) poe(r, 'placas', { tipo, z: r.posto.z - d });
  const fim = p.van.z - RUA.tras;
  r.apagados = r.apagados.filter(c => c.z + c.comp > fim);
  r.curvas = r.curvas.filter(c => c.z + c.comp > fim); r.placas = r.placas.filter(c => c.z > fim); r.coisas = r.coisas.filter(c => c.z + c.comp > fim);
  r.carros = r.carros.filter(c => c.z > fim && c.z < horizonte + RUA.visao);
}

/** Esta altura da avenida está sem poste? */
export const apagadoEm = (rua, z) => rua.apagados.some(c => z >= c.z && z <= c.z + c.comp);

// ---------- trânsito ----------

const comCaminhao = p => p.caminhao ? [...p.rua.carros, { ...p.caminhao, tipo: 'caminhao', faixa: DIREITA }] : p.rua.carros;
/** Faixas que um veículo ocupa: onde está e para onde vai. */
const ocupa = c => RUA.faixas.map((_, i) => i).filter(i => i === c.faixa || Math.abs(c.x - RUA.faixas[i]) < METADE + medida(c).meiaL - RUA.rente / 2);

/** Dá para um veículo ocupar estas faixas neste z sem encostar em ninguém nem fechar a rua? */
function podeEstar(p, eu, faixas, z) {
  const janela = RUA.livre + RUA.livreFolga, tomadas = new Set(faixas);
  for (const c of comCaminhao(p)) {
    if (c.id === eu?.id || Math.abs(c.z - z) > janela) continue;
    const dele = ocupa(c);
    if (Math.abs(c.z - z) < RUA.cabe && dele.some(i => faixas.includes(i) && i !== eu?.faixa)) return false;
    dele.forEach(i => tomadas.add(i));
  }
  return tomadas.size < RUA.faixas.length;
}

function trocaFaixa(p, c, para) {
  const perto = Math.abs(c.z - p.van.z) < RUA.cabe && Math.abs(RUA.faixas[para] - p.van.x) < RUA.larguraFaixa;
  if (perto || !podeEstar(p, c, [c.faixa, para], c.z)) return false;
  c.faixa = para;
  return true;
}

function escolheFaixa(p, c, rnd) {
  const vizinhas = [c.faixa - 1, c.faixa + 1].filter(i => i in RUA.faixas), naFaixa = Math.abs(c.x - RUA.faixas[c.faixa]) < 1;
  if (!naFaixa) return;
  // com caminhão na rua, o trânsito vai para a esquerda: a faixa do meio é da van
  if (p.caminhao && c.faixa > 0) { c.cede = !trocaFaixa(p, c, c.faixa - 1); return; }
  c.cede = false;
  const naFrente = c.z > p.van.z && c.z - p.van.z < RUA.sirene && Math.abs(c.x - p.van.x) < METADE + medida(c).meiaL;
  if (p.luz.sirene && naFrente) { vizinhas.some(i => trocaFaixa(p, c, i)); return; }
  if (c.tipo !== 'moto') return;
  c.troca -= PASSO;
  if (c.troca <= 0) { c.troca = entre(rnd, ...RUA.trocaMoto); trocaFaixa(p, c, escolhe(rnd, vizinhas)); }
}

function passoCarros(p) {
  const rnd = () => dado(p), carros = p.rua.carros.sort((a, b) => b.z - a.z), van = p.van;
  for (const c of carros) {
    escolheFaixa(p, c, rnd);
    const minhas = ocupa(c), tomadas = new Set(minhas), m = medida(c);
    let alvo = c.cede ? c.cruzeiro - RUA.cede : c.cruzeiro, lento = Infinity;
    for (const o of comCaminhao(p)) {
      const d = o.z - c.z;
      if (o.id === c.id || d <= 0 || d > RUA.livre + RUA.livreFolga) continue;
      const dele = ocupa(o);
      if (d - m.meioC - medida(o).meioC < RUA.colado && dele.some(i => minhas.includes(i))) alvo = Math.min(alvo, o.v - (d - m.meioC - medida(o).meioC < RUA.colado / 2 ? RUA.cede : 0));
      dele.forEach(i => tomadas.add(i)); lento = Math.min(lento, o.v);
    }
    if (tomadas.size === RUA.faixas.length) alvo = Math.min(alvo, lento - RUA.cede);
    const atrasDaVan = van.z - c.z;
    if (atrasDaVan > 0 && atrasDaVan - m.meioC - VAN.comprimento / 2 < RUA.colado && Math.abs(c.x - van.x) < m.meiaL + VAN.largura / 2) alvo = Math.min(alvo, van.v - 1);
    c.freia = alvo < c.v - 1;
    c.v = Math.max(0, anda(c.v, alvo, RUA.freiaVeiculo * PASSO));
    c.z += c.v * PASSO; c.x = anda(c.x, RUA.faixas[c.faixa], RUA.trocaV * PASSO);
  }
}

// ---------- no que a van bate ----------

export function bate(p, lado) {
  const r = p.rua;
  if (r.protegida > 0) return;
  r.protegida = TRANCO.invulneravel; r.trincas++;
  p.van.v = Math.max(VAN.vMin, p.van.v * TRANCO.batidaV);
  daTranco(p, 'batida', TRANCO.batida, lado);
  avisa(p, { e: 'trinca' }, 'volante');
}

function passoBatidas(p) {
  const { van, rua: r } = p;
  for (const c of r.carros) {
    const m = medida(c), lx = m.meiaL + VAN.largura / 2, lz = m.meioC + VAN.comprimento / 2, dx = c.x - van.x, dz = c.z - van.z, lado = Math.sign(dx) || 1;
    if (Math.abs(dx) < lx && Math.abs(dz) < lz) {
      const deLado = lx - Math.abs(dx) < lz - Math.abs(dz);
      if (deLado || dz > 0) bate(p, lado);
      if (deLado) { van.x = c.x - lado * lx; van.dir = 0; }
      else if (dz > 0) { c.z = van.z + lz; c.v = Math.max(c.v, van.v + RUA.empurrado); }
      else { c.z = van.z - lz; c.v = Math.min(c.v, van.v); }
    } else if (c.dz > 0 && dz <= 0 && Math.abs(dx) - lx < RUA.rente) avisa(p, { e: 'vuum', lado, v: van.v - c.v }, 'volante');
    c.dz = dz;
  }
}

function passoBordas(p, pista) {
  const { van, rua: r } = p, [a, b] = [pista[0] + VAN.largura / 2, pista[1] - VAN.largura / 2], lado = van.x < a ? -1 : van.x > b ? 1 : 0;
  if (!lado) return;
  van.x = limita(van.x, a, b);
  if (r.raspa > 0) return;
  r.raspa = TRANCO.invulneravel;
  daTranco(p, 'meioFio', TRANCO.meioFio, lado);
  avisa(p, { e: 'raspou', lado }, 'volante');
}

/** Lombada, buraco e lixo: valem no instante em que a van passa por cima. */
function passoChao(p, coisas) {
  const { van } = p;
  for (const c of coisas) {
    if (c.passou || van.z < c.z || c.tipo === 'boca' || c.tipo === 'poste') continue;
    c.passou = true;
    if (c.tipo === 'lombada') {
      const forca = (van.v - TRANCO.lombadaV) / TRANCO.lombadaPor;
      daTranco(p, 'lombada', forca);
      if (forca <= TRANCO.cai) avisa(p, { e: 'range' });
    } else if (Math.abs(van.x - c.x) < c.largo / 2 + TRANCO.parBuraco) {
      daTranco(p, p.rua.beco ? 'beco' : 'buraco', p.rua.beco ? TRANCO.beco : TRANCO.buraco, Math.sign(c.x - van.x) || 1);
    }
  }
}

// ---------- beco ----------

function passoBocas(p) {
  const { van, rua: r } = p;
  const b = r.coisas.find(c => c.tipo === 'boca' && !c.passou && van.z >= c.z && van.z <= c.z + c.comp);
  if (!b || van.dir < BECO.vira || van.x < BECO.faixa) return;
  b.passou = true;
  if (van.v > BECO.vEntra) return bate(p, 1);
  const rnd = () => dado(p), coisas = [], espaco = () => entre(rnd, BECO.coisa[0] - BECO.coisa[1], BECO.coisa[0] + BECO.coisa[1]);
  // de um lado, depois do outro: sempre há por onde passar, e sempre é preciso desviar
  let lado = rnd() < 0.5 ? -1 : 1;
  for (let t = espaco(); t < BECO.dura - 1; t += espaco(), lado = -lado) coisas.push({ id: ++r.id, tipo: rnd() < 0.5 ? 'buraco' : 'lixo', z: van.z + van.v * t, x: lado * BECO.coisaX, largo: BECO.coisaLargo, comp: 1 });
  for (let d = BECO.poste / 2; d < van.v * BECO.dura + RUA.visao; d += BECO.poste) coisas.push({ id: ++r.id, tipo: 'poste', z: van.z + d, x: BECO.largura / 2, largo: 0, comp: 0 });
  r.beco = { t: 0, escuro: 0, coisas };
  p.caminhao = null;
  van.x = 0; van.dir = 0;
  avisa(p, { e: 'beco', entrou: true }, 'volante');
}

function passoBeco(p) {
  const { van, rua: r } = p, b = r.beco, dz = van.v * PASSO;
  // a avenida anda junto: o beco não conta distância até o posto, e lá fora tudo espera
  for (const c of [...r.curvas, ...r.coisas, ...r.placas, ...r.carros, ...r.apagados]) c.z += dz;
  for (const k of Object.keys(r.prox)) r.prox[k] += dz;
  if (r.posto) r.posto.z += dz;
  b.t += PASSO;
  b.escuro = farolAceso(p.luz) ? 0 : b.escuro + PASSO;
  passoChao(p, b.coisas);
  passoBordas(p, [-BECO.largura / 2, BECO.largura / 2]);
  if (b.t < BECO.dura) return;
  const some = c => c.z + (c.comp ?? 0) < van.z - VAN.comprimento || c.z > van.z + BECO.livre, sobra = new Set(r.coisas.filter(some).map(c => c.id));
  r.beco = null; van.x = 0; van.dir = 0;
  r.placas = r.placas.filter(q => q.tipo.startsWith('posto') || sobra.has(q.id));
  for (const lista of ['coisas', 'carros', 'curvas']) r[lista] = r[lista].filter(some);
  avisa(p, { e: 'beco', entrou: false }, 'volante');
}

export function passoRua(p) {
  const r = p.rua;
  r.protegida = Math.max(0, r.protegida - PASSO); r.raspa = Math.max(0, r.raspa - PASSO);
  if (r.beco) return passoBeco(p);
  gera(p);
  passoCarros(p);
  passoBatidas(p);
  passoChao(p, r.coisas);
  passoBordas(p, RUA.pista);
  passoBocas(p);
}
