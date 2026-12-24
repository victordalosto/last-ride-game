// Quem joga sozinho: escolhe missao, personagem e dificuldade, troca com 1, 2 e 3, pausa, pede coisas a quem dirige, e chega ao fim.
// uso: node testes/navegador/sozinho.mjs     Sem a placa de video: o que se confere aqui e a interface, e nao o desenho
import { abreChrome, abreJogo, vigia } from './chrome.mjs';
import { ate, espera, roteiro } from './apoio.mjs';

const { confere, captura, fim } = roteiro('jogar sozinho'), jogo = await abreJogo(), nav = await abreChrome({ notebook: true });
const pg = await nav.newPage(), erros = vigia(pg), clica = s => pg.click(s), le = f => pg.evaluate(f);
await pg.goto(jogo.url); await ate(pg, () => window.__uc?.tela, 30000);

// ---------- escolher ----------
confere(await le(() => document.querySelector('.entrada .botoes button').textContent === 'Jogar sozinho'), 'o primeiro botao da entrada e jogar sozinho');
await clica('[data-a=sozinho]'); await ate(pg, () => document.querySelectorAll('.missao').length === 6);
const cartoes = await le(() => [...document.querySelectorAll('.missao')].map(b => ({ id: b.dataset.id, livre: !b.disabled, jeito: b.querySelector('small').textContent })));
confere(cartoes.length === 6 && cartoes.every(c => c.livre), 'as seis missoes estao abertas desde o comeco');
confere(new Set(cartoes.map(c => c.jeito)).size === 6, 'cada uma diz o que tem de diferente');
confere(await le(() => document.querySelectorAll('.quem button').length === 3 && document.querySelectorAll('.nivel button').length === 2), 'tres personagens e duas dificuldades');
const vem = {};
for (const { id } of cartoes) { await clica(`[data-id=${id}]`); vem[id] = await le(() => document.querySelector('.quem .escolhido').dataset.prof); }
confere(vem.primeira === 'cir' && vem.apagao === 'moto' && vem.nacola === 'ati', 'cada missao ja vem com o personagem dela');
await captura(pg, 'sozinho-1-missoes.png');
await clica('[data-id=apagao]'); await clica('[data-prof=ati]'); await clica('[data-nivel=dificil]');

// ---------- jogar ----------
await pg.keyboard.press('Enter'); confere(await ate(pg, () => __uc.v()?.missao?.solo, 30000), 'Enter comeca');
const v = await le(() => { const { eu, missao, outros } = __uc.v(); return { prof: eu.prof, id: missao.id, dificil: missao.dificil, outros: outros.length }; });
confere(v.id === 'apagao' && v.dificil && v.prof === 'ati' && v.outros === 2, 'comeca na missao, na dificuldade e com o personagem escolhidos, e dois companheiros');
await ate(pg, () => document.querySelector('.trio .um.eu'));
confere(await le(() => { const t = [...document.querySelectorAll('.trio .um')]; return t.length === 3 && t.every((b, i) => b.querySelector('.tecla').textContent === String(i + 1)); }), 'os tres retratos, com 1, 2 e 3');
confere(await ate(pg, () => !document.querySelector('.meta').classList.contains('some') && document.querySelector('.meta span').textContent), 'o que falta fazer esta escrito');
for (const [tecla, prof] of [['1', 'moto'], ['2', 'cir'], ['3', 'ati']]) { await pg.keyboard.press(tecla); confere(await ate(pg, p => __uc.v().eu.prof === p && document.querySelector('.um.eu').dataset.prof === p, 4000, prof), `${tecla} vira ${prof}`); }

// ---------- a van, as marcas e a pausa ----------
if (await le(() => __uc.v().eu.func)) { await pg.keyboard.press('e'); await ate(pg, () => !__uc.v().eu.func, 4000); }
await ate(pg, () => __uc.tela.lugar === 'van', 15000); await espera(300);
const marcas = await le(() => ({ na: document.querySelectorAll('.marca:not([hidden])').length, lugares: __uc.v().lugares.filter(l => l.nome !== 'janela').length }));
confere(marcas.lugares > 0 && marcas.na >= marcas.lugares, `cada lugar que da para usar tem marca (${marcas.na} marcas, ${marcas.lugares} lugares)`);
await captura(pg, 'sozinho-2-van.png');
await pg.keyboard.press('Escape'); await ate(pg, () => document.querySelector('.resultado'));
const t0 = await le(() => __uc.v().tique); await espera(700);
confere(await le(t => __uc.v().tique === t, t0).catch(() => false) || await pg.evaluate(t => __uc.v().tique === t, t0), 'Esc para o jogo'); await captura(pg, 'sozinho-3-pausa.png');
await pg.keyboard.press('Escape'); confere(await ate(pg, t => __uc.v().tique > t, 4000, t0) && !await le(() => document.querySelector('.resultado')), 'Esc de novo continua');

// ---------- pedir ----------
await pg.keyboard.press('2'); await ate(pg, () => __uc.v().eu.prof === 'cir');
if (await ate(pg, () => __uc.v().eu.func === 'cirurgia' && __uc.tela.lugar === 'cirurgia', 20000)) {
  confere(await ate(pg, () => !document.querySelector('.pede').classList.contains('some'), 4000), 'na ferida aparece o que da para pedir a quem dirige');
  await pg.keyboard.down('s'); confere(await ate(pg, () => document.querySelector('.pede p[data-c=KeyS].sim'), 2000), 'a tecla apertada acende'); confere(await ate(pg, () => document.querySelector('.balao'), 6000), 'o pedido, ou a resposta, vira balao'); await pg.keyboard.up('s');
  await captura(pg, 'sozinho-4-pedido.png');
} else confere(false, 'o cirurgiao chegou na ferida');

// ---------- o fim: acaba a partida por dentro, para nao esperar ----------
await le(() => { const s = __uc.solo; s.partida.fim = { ganhou: false, motivo: 'cerco' }; });
confere(await ate(pg, () => document.querySelector('.fim.da-missao'), 20000), 'a tela do fim e a da missao'); await espera(600); await captura(pg, 'sozinho-5-fim.png');
await clica('[data-a=missoes]'); confere(await ate(pg, () => document.querySelector('.missao.escolhida')?.dataset.id === 'apagao', 15000), 'Missoes volta para a escolha, na mesma missao');
confere(erros.length === 0, 'nenhum erro na pagina' + (erros.length ? ': ' + [...new Set(erros)].slice(0, 5).join(' | ') : ''));
fim(); await nav.close(); await jogo.fecha();
