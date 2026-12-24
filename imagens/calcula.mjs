// Calcula as imagens de lista.mjs na placa de video e entrega cada uma ao empacota.py.
// uso: node calcula.mjs nome [nome...]     sem nome, todas as que ainda nao existem
//   --rapido          previa: um terco do tamanho e poucas amostras, em TEMP/uc-imagens/previa, sem mexer no jogo
//   prova             as imagens de prova/, em TEMP/uc-imagens/prova
//   --fora            em qualidade final, mas em TEMP/uc-imagens/final, para olhar antes de trocar a do jogo
//   --guarda          nao apaga os dados crus (230 MB por passada em 1920 x 1080)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { IMAGENS, passadas } from './lista.mjs'; import { pegaAVez } from './trava.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), TMP = path.join(os.tmpdir(), 'uc-imagens'), CRU = path.join(TMP, 'cru');
const DESTINO = path.join(AQUI, '../publico/imagens');
const op = new Set(process.argv.slice(2).filter(a => a.startsWith('--'))), pedidos = process.argv.slice(2).filter(a => !a.startsWith('--'));
const rapido = op.has('--rapido'), prova = pedidos.some(p => p.startsWith('prova')),
  saida = rapido ? path.join(TMP, 'previa') : prova ? path.join(TMP, 'prova') : op.has('--fora') ? path.join(TMP, 'final') : DESTINO;
fs.mkdirSync(CRU, { recursive: true }); fs.mkdirSync(saida, { recursive: true });

const manifesto = () => { try { return JSON.parse(fs.readFileSync(path.join(saida, 'manifesto.json'), 'utf8')); } catch { return {}; } };
const casa = (nome, p) =>
  nome === p || nome.startsWith(p + '/') || (p.includes('*') && new RegExp('^' + p.replaceAll('*', '.*') + '$').test(nome));
const escolhe = () =>
  Object.keys(IMAGENS).filter(n => pedidos.length ? pedidos.some(p => casa(n, p)) : !n.startsWith('prova') && !manifesto()[n]);
if (!escolhe().length) { console.log('nada a calcular'); process.exit(pedidos.length ? 1 : 0); }
await pegaAVez(pedidos.join(' ') || 'tudo o que falta');
const nomes = escolhe();

// uma fila por cena, para compilar cada cena uma vez so
const porCena = Map.groupBy(nomes, n => String(IMAGENS[n].cena));
const glsl = cena => ['base.glsl', ...cena.split(','), 'luz.glsl'].map(f => fs.readFileSync(path.join(AQUI, f), 'utf8')).join('\n');
const empacotando = [];
function empacota(nome) {
  const spec = path.join(CRU, nome.replaceAll('/', '_') + '.json'), lista = passadas(nome, rapido);
  fs.writeFileSync(spec, JSON.stringify({ nome, saida, cru: CRU, rapido, ...IMAGENS[nome], passadas: lista }));
  const p = spawn('python', [path.join(AQUI, 'empacota.py'), spec], { stdio: ['ignore', 'inherit', 'inherit'] });
  empacotando.push(new Promise(ok => p.on('exit', c => {
    if (c) { console.log('FALHOU empacotar ' + nome); process.exitCode = 1; }
    if (!op.has('--guarda'))
      for (const q of lista) for (let k = 0; k < 7; k++) fs.rmSync(path.join(CRU, `${q.id}.${k}.f16`), { force: true });
    if (!op.has('--guarda')) fs.rmSync(spec, { force: true });
    ok();
  })));
}

function assa(cena, nomes) {
  const fila = nomes.flatMap(nome => {
    const l = passadas(nome, rapido);
    return l.map((p, i) => ({ ...p, ultima: i === l.length - 1 ? nome : null }));
  });
  let atual = null, ok = false, chrome; const perfil = fs.mkdtempSync(path.join(TMP, 'chrome-'));
  return new Promise(fim => {
    const srv = http.createServer((q, s) => {
      if (q.url === '/') {
        s.setHeader('content-type', 'text/html');
        return s.end('<!doctype html><meta charset=utf8><script type=module src=/forno.js></script>');
      }
      if (q.url === '/forno.js') {
        s.setHeader('content-type', 'text/javascript');
        return s.end(fs.readFileSync(path.join(AQUI, 'forno.js')));
      }
      if (q.url === '/cena') return s.end(glsl(cena));
      if (q.url === '/limpa') return s.end(fs.readFileSync(path.join(AQUI, 'limpa.glsl')));
      if (q.url === '/proxima') { atual = fila.shift() ?? null; return s.end(JSON.stringify(atual)); }
      const b = []; q.on('data', d => b.push(d)); q.on('end', () => {
        const d = Buffer.concat(b);
        if (q.url.startsWith('/cru')) fs.writeFileSync(path.join(CRU, `${atual.id}.${q.url.split('=')[1]}.f16`), d);
        if (q.url === '/diz') console.log(d.toString());
        if (q.url === '/pronta') { console.log(d.toString()); if (atual.ultima) empacota(atual.ultima); }
        s.end('ok');
        if (q.url === '/fim') { ok = d.length > 0; chrome.kill(); srv.close(); srv.closeAllConnections(); }
      });
    }).listen(0, '127.0.0.1', () => {
      chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
        '--headless=new', '--no-first-run', '--user-data-dir=' + perfil, '--use-angle=gl', '--enable-gpu',
        '--ignore-gpu-blocklist', '--remote-debugging-port=0', `http://127.0.0.1:${srv.address().port}/`
      ], { stdio: 'ignore' });
      chrome.on('exit', () => {
        srv.close(); srv.closeAllConnections();
        setTimeout(() => { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); fim(ok); }, 300);
      });
    });
  });
}
for (const [cena, lista] of porCena) if (!await assa(cena, lista)) process.exitCode = 1;
await Promise.all(empacotando);

// junta o registro de cada imagem no manifesto
const partes = path.join(saida, '_partes'), tudo = manifesto();
if (fs.existsSync(partes)) {
  for (const f of fs.readdirSync(partes)) Object.assign(tudo, JSON.parse(fs.readFileSync(path.join(partes, f), 'utf8')));
  fs.rmSync(partes, { recursive: true });
}
fs.writeFileSync(
  path.join(saida, 'manifesto.json'),
  '{\n' + Object.keys(tudo).sort().map(k => JSON.stringify(k) + ': ' + JSON.stringify(tudo[k])).join(',\n') + '\n}\n'
);
