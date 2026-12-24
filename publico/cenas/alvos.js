// O que a mira encontra la fora, e o que o tiro faz: de quem e o pneu embaixo dela, a faisca, o vidro, o capo que fumega.
import { ARMA, EVENTOS, POLICIA, TELA_ARMA } from '../../regras/numeros.js';

// de cada viatura: quanto a roda da frente fica do meio, para o lado e para a frente, e o raio dela. Como em imagens/veiculos.glsl
const RODA = { viatura: [.80, 1.22, .34], camburao: [.88, 1.52, .42] };
const PASSA = { ovo: 2.2, amor: 1.5, funk: 1.5, pivete: 1.2 }; // de quem passa fazendo barulho: quanto o chumbo pega, do chao para cima
const FOGO = [3.4, 1.9, .6], PANCADA = .16; // s que dura a luz de onde o chumbo pegou
const passou = (x, folga) => Math.max(0, Math.abs(x) - folga), acaso = (a, b) => a + (b - a) * Math.random();

// um ponto do carro, com x para o lado e d para a frente, na rua
function noCarro(c, x, d) {
  const se = Math.sin(c.giro ?? 0), co = Math.cos(c.giro ?? 0);
  return [c.x + co * x - se * d, c.z + se * x + co * d];
}

export function criaAlvos(rua, clima) {
  const fuma = new Map(); // quanto falta para o proximo sopro de fumaca de cada carro
  let batidas = [];

  // onde o pneu da frente de um lado (-1 ou 1) aparece na tela
  function pneu(c, e) {
    const [lado, longe, raio] = RODA[c.tipo], [x, z] = noCarro(c, e * lado, longe + raio), [px, py, k] = rua.naTela([x, raio * .75, z]);
    return { x: px, y: py, k, rx: Math.max(6, .20 * k), ry: Math.max(8, raio * .82 * k) };
  }

  return {
    // o que esta embaixo da mira, do carro mais perto para o mais longe, e os pneus que se veem. Um carro tapa os de tras
    procura(R, [mx, my]) {
      const pneus = [], tapam = [];
      let naMira = null;
      for (const c of [...R.viaturas, ...(R.passa ? [R.passa] : [])].sort((a, b) => b.z - a.z)) {
        const passa = c === R.passa, { meioC, meiaL } = (passa ? EVENTOS.rua : POLICIA).tipos[c.tipo], d = R.z - c.z, [px, py, k] = rua.naTela([c.x, 0, c.z + meioC]);
        if (k <= 0 || d < 1) continue;
        const vale = !passa && !c.embora && c.fora <= 0 && d >= meioC + 1 && d <= ARMA.alcance;
        if (vale) for (const e of [-1, 1]) {
          const q = pneu(c, e);
          if (q.k <= 0 || tapam.some(em => em(q.x, q.y))) continue;
          const longe = Math.hypot(passou(mx - q.x, Math.max(10, 1.25 * q.rx)), passou(my - q.y, Math.max(10, 1.15 * q.ry)));
          const dentro = longe <= 0 && !naMira;
          if (dentro) naMira = { alvo: c.id, roda: true };
          pneus.push({ ...q, dentro, perto: Math.max(0, 1 - longe / 130) });
        }
        const corpo = (x, y) => Math.abs(x - px) < meiaL * k && y > py - (passa ? PASSA[c.tipo] : ARMA.capo) * k && y < py + 4;
        if (!naMira && corpo(mx, my)) naMira = { alvo: vale ? c.id : null, roda: false, ...(passa ? { passa } : {}) };
        tapam.push(corpo);
      }
      return { pneus, naMira: naMira ?? { alvo: null, roda: false } };
    },
    // o chumbo batendo: faisca e vidro na lataria; no pneu, um estouro, borracha e a roda riscando o asfalto
    bate({ id, roda }, R, [mx]) {
      const c = R.viaturas.find(k => k.id === id);
      if (!c) return;
      const longeDe = e => Math.abs(pneu(c, e).x - mx), lado = !roda ? 0 : longeDe(-1) <= longeDe(1) ? -1 : 1;
      const [larg, longe] = RODA[c.tipo], [x, z] = noCarro(c, lado * larg, longe + .7), y = roda ? .35 : acaso(.8, 1.2);
      batidas.push({ x, y, z, v: c.v, t: 0, forte: roda ? 1.5 : 1 });
      for (let i = 0; i < (roda ? 51 : 34); i++) rua.solta({
        o: 'faisca', x: x + acaso(-.3, .3), y, z, raio: acaso(1.4, 3.4), cor: [5, acaso(1.6, 3.6), .7], dura: acaso(.25, .8),
        cai: 9.5, freia: .5, vx: acaso(-4, 4), vy: acaso(1, 5.6), vz: c.v * acaso(.5, 1.1) + 3
      });
      if (roda) for (let i = 0; i < 9; i++) rua.solta({
        o: 'fumaca', id: i + 1, x, y: .3, z, vx: acaso(-1.6, 1.6), vy: acaso(.6, 2), vz: c.v * .4, raio: .35, cresce: 1.7, freia: 1.3,
        dura: acaso(.8, 1.6), alfa: .7
      });
      else for (let i = 0; i < 26; i++) rua.solta({
        o: 'faisca', x: x + acaso(-.7, .7), y: y + .25, z, raio: 1.4, cor: [1.5, 2.1, 2.6], dura: acaso(.4, 1), cai: 9.5, freia: .3,
        vx: acaso(-3, 3), vy: acaso(1, 4), vz: c.v * acaso(.6, 1)
      });
    },
    // em quem passa fazendo barulho, so faisca, onde a mira estava. Da moto, sempre do motor
    raspa(R, [mx, my]) {
      const c = R.passa; if (!c) return;
      const z = c.z + EVENTOS.rua.tipos[c.tipo].meioC, [px, py, k] = rua.naTela([c.x, 0, z]), largo = rua.naTela([c.x + 1, 0, z])[0] - px; if (k <= 0) return;
      const x = c.x + (mx - px) / largo, y = Math.max(.3, Math.min(c.tipo === 'pivete' ? .6 : PASSA[c.tipo], (py - my) / k));
      batidas.push({ x, y, z, v: c.v, t: 0, forte: .8 });
      for (let i = 0; i < 22; i++) rua.solta({
        o: 'faisca', x: x + acaso(-.15, .15), y, z, raio: acaso(1.2, 2.8), cor: [5, acaso(1.6, 3.6), .7], dura: acaso(.2, .6),
        cai: 9.5, freia: .5, vx: acaso(-3, 3), vy: acaso(.5, 4), vz: c.v * acaso(.6, 1.1) + 2
      });
    },
    // o capo fumega conforme o carro aguenta menos
    fumega(R, dt) {
      for (const c of R.viaturas) {
        const fraca = 1 - (c.vida ?? 1), sai = (fuma.get(c.id) ?? 0) + (c.fora > 0 ? 0 : dt * 16 * fraca);
        fuma.set(c.id, sai % 1);
        if (sai < 1) continue;
        const [x, z] = noCarro(c, acaso(-.5, .5), RODA[c.tipo][1] + .3);
        rua.solta({
          o: 'fumaca', de: c.id, id: Math.floor(acaso(1, 900)), x, y: 1, z, vx: acaso(-.3, .3), vy: acaso(.8, 1.6), vz: c.v * .8,
          raio: .22, cresce: 1.1, freia: .5, dura: acaso(.6, 1.1), alfa: .35 + .3 * fraca
        });
      }
    },
    // a fumaca do cano nasce num ponto da tela, a tantos metros da porta, e a van a deixa para tras
    sopra(R, [px, py], metros, quanto) {
      const { lente, olho, meio } = TELA_ARMA;
      for (let i = 0; i < quanto; i++) {
        const d = metros * acaso(.8, 1.4), k = d / lente;
        rua.solta({
          o: 'fumaca', id: i + 1, x: R.x - (px - meio[0]) * k, y: olho - (py - meio[1]) * k, z: R.z - d,
          vx: acaso(-.5, .5), vy: acaso(.1, .7), vz: R.v * .72, raio: .07, cresce: .8, freia: .6, dura: acaso(.5, 1.2), alfa: .5
        });
      }
    },
    // a pancada de luz onde o chumbo pegou
    pancadas(dt, mundo) {
      for (const b of batidas) {
        b.t += dt; b.z += b.v * dt;
        const [x, y, k] = rua.naTela([b.x, b.y, b.z]), f = (1 - b.t / PANCADA) ** 2, raio = (34 + .75 * k) * b.forte * (.8 + b.t * 3);
        if (k > 0 && b.t < PANCADA) clima.clarao(x, y, raio, FOGO.map(q => q * f), { mundo, pontas: 7, vira: b.x });
      }
      batidas = batidas.filter(b => b.t < PANCADA);
    },
  };
}
