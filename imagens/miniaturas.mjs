// As fotos dos cartoes de missao, tiradas do proprio jogo: publico/imagens/missoes/<id>.webp. Refaca quando uma cena mudar de cara.
// uso, dentro de jogo/: node imagens/miniaturas.mjs [id ...]
import fs from 'node:fs';
import path from 'node:path';
import { abreChrome, abreJogo, vigia, JOGO } from '../testes/navegador/chrome.mjs';

// [tela, visao de exemplo, de onde a foto sai: x, y e largura na tela de 1280 x 720, outra visao de onde copiar viaturas e luz]. O cartao e 254 x 194
const FOTOS = {
  primeira: ['cirurgia', 'corte', [250, 60, 790]],
  apagao: ['volante', 'volanteFarol', [60, 170, 700], 'volanteAoLado'],
  nacola: ['arma', 'arma', [250, 60, 850]],
  bipe: ['caixinha', 'caixinha', [260, 60, 850]],
  coracao: ['massagem', 'massagem', [240, 50, 850]],
  fuga: null, // a van por fora, com a policia atras
};
// a van fugindo, vista de tras e de lado, com tres viaturas no encalco. Tudo anda junto com a camera
const PERSEGUE = `t => { const z = 17 * t, vi = (id, x, d, lado, prepara) => ({ id, tipo: 'viatura', x, z: z - d, v: 17, lado, prepara, giro: 0, fora: 0, vida: 1, embora: false });
  return { t, ceu: 1, brilho: .75, olho: [-7.2, 3.1, z - 13.5], giro: .47, arfa: -.13, lente: 900, rua: { van: { x: -.2, z, giro: .02 }, viaturas: [vi(1, -3.6, 5.2, -1, .4), vi(2, .3, 8.6, 0, 0), vi(3, -3.9, 12.5, 0, 0)] } }; }`;

const quais = process.argv.slice(2), ids = Object.keys(FOTOS).filter(id => !quais.length || quais.includes(id)), pasta = path.join(JOGO, 'publico/imagens/missoes');
fs.mkdirSync(pasta, { recursive: true });
const jogo = await abreJogo(), nav = await abreChrome({ notebook: true }), pg = await nav.newPage(), erros = vigia(pg);
// desenha por software, para nao disputar a placa com o calculo das imagens
await pg.goto(jogo.url + '/?qualidade=alta'); await pg.waitForFunction(() => window.__uc?.tela, { timeout: 30000 });
await pg.addStyleTag({ content: '#capa { visibility: hidden }' });
for (const id of ids) {
  let area = [270, 40, 860];
  if (FOTOS[id]) {
    const [tela, visao, de, junto = null] = FOTOS[id]; area = de;
    const abriu = await pg.evaluate(async (tela, visao, junto) => {
      const { VISOES } = await import('/testes/apoio/visoes.js'), v = VISOES[visao], o = VISOES[junto];
      const pronta = __uc.mostra(tela, o ? { ...v, policia: o.policia, rua: { ...v.rua, viaturas: o.rua.viaturas.map(c => ({ ...c, z: c.z - o.rua.z + v.rua.z })) } } : v).then(() => true);
      return Promise.race([pronta, new Promise(ok => setTimeout(() => ok(false), 15000))]);
    }, tela, visao, junto);
    if (!abriu) { console.log(id, 'nao abriu em 15 s'); process.exitCode = 1; continue; }
  } else await pg.evaluate(async fonte => {
    const [{ criaCartaoPostal }, { telaCheia }] = await Promise.all([import('/palco/cartao-postal.js'), import('/palco/palco.js')]), onde = eval(fonte); let im, t = 20;
    await __uc.vai({ async abre() { im = await criaCartaoPostal(__uc.palco); }, fecha() {},
      quadro(agora, dt) { t += dt; __uc.palco.quadro([{ cena: { desenha: (v, ev, vista, d) => im.desenha(vista, onde(t), d) }, v: null, ev: [], vista: telaCheia }], dt); } });
  }, PERSEGUE);
  await new Promise(ok => setTimeout(ok, 1400));
  const [x, y, l] = area;
  await pg.screenshot({ path: path.join(pasta, id + '.webp'), type: 'webp', quality: 84, clip: { x, y, width: l, height: l * 194 / 254, scale: 508 / l } });
  console.log(id);
}
if (erros.length) { console.log([...new Set(erros)].join('\n')); process.exitCode = 1; }
await nav.close(); await jogo.fecha();
