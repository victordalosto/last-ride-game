# Transforma os dados crus de uma imagem de lista.mjs em WebP para o jogo. Quem chama e o calcula.mjs.
# Sai, por imagem:  nome.0 a nome.4.webp  cor de cada luz, em raiz quadrada (ler: c*c*4)
#                   nome.d.webp           sem perda. objeto: opacidade, contorno, altura (ou profundidade). fundo: 1.8/z, z fino, altura
#                   nome.s.webp           so objeto: a sombra que ele faz em cada luz, cinco faixas empilhadas (1/1.25 = sem sombra)
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom
from ver import curva

EXPOSICAO, TETO_COR, TETO_SOMBRA = 1.05, 4.0, 1.25
ALTURA = (.28, .30)              # altura em que a ferida comeca, e quanto cabe na escala do mapa
CONTORNO = np.array([.26, .17, .30])

m = json.load(open(sys.argv[1], encoding='utf8'))
dest = os.path.join(m['saida'], m['nome']); os.makedirs(os.path.dirname(dest), exist_ok=True)
sorteio = np.random.default_rng(7)

def le(p):
    a = [np.fromfile(os.path.join(m['cru'], f"{p['id']}.{k}.f16"), np.float16).reshape(p['H'], p['W'], 4)[::-1].astype(np.float32) for k in range(7)]
    return dict(luz=[x[..., :3] for x in a[:5]], cob=a[0][..., 3], y=a[1][..., 3], x=a[2][..., 3], z3=a[3][..., 3], n=a[5][..., :3], z=a[5][..., 3], id=a[6][..., 3])

def desliza(a, dy, dx):          # vizinho; na beira, repete a propria beira
    H, W = a.shape[:2]; return a[np.clip(np.arange(H) - dy, 0, H - 1)][:, np.clip(np.arange(W) - dx, 0, W - 1)]

def contorno(n, z, alt):         # escurece de leve onde um objeto passa na frente de outro, como no pos.py da imagem aprovada
    k = max(1, round(alt / 720)); e = np.zeros(z.shape, np.float32)
    for s in range(1, k + 1):
        for dy, dx in ((0, s), (0, -s), (s, 0), (-s, 0)):
            zz, nn = desliza(z, dy, dx), desliza(n, dy, dx)
            e = np.maximum(e, np.clip((z - zz) / np.maximum(z, .1) - .012, 0, .05) / .05 * .85)
            e = np.maximum(e, np.clip(1 - (nn * n).sum(-1) - .45, 0, .5) / .5 * .45)
    return gaussian_filter(e, .45 * k)

def codifica(c):
    v = np.sqrt(np.clip(c * EXPOSICAO, 0, TETO_COR) / TETO_COR) * 255 + sorteio.random(c.shape) - .5
    return np.clip(v + .5, 0, 255).astype(np.uint8)

def oito(x): return np.clip(x * 255 + .5, 0, 255).astype(np.uint8)
def perfeita(arq, *canais): Image.fromarray(np.dstack([oito(c) for c in canais])).save(arq, lossless=True, method=6)

def sangra(cor, cob):            # estica a cor para fora do contorno, para a borda nao puxar preto
    vazio = cob < .02
    if not vazio.any(): return cor
    d, (iy, ix) = distance_transform_edt(vazio, return_indices=True)
    cheio = cor[iy, ix]; media = cheio[~vazio].mean(0) if (~vazio).any() else 0
    liso = np.dstack([gaussian_filter(cheio[..., i], 6) for i in range(3)])
    t = np.clip((d - 2) / 10, 0, 1)[..., None]; longe = np.clip((d - 40) / 60, 0, 1)[..., None]
    return cheio * (1 - t) + (liso * (1 - longe) + media * longe) * t

def estica(c, a, ate=4):         # a altura ou a distancia segue um pouco para fora do objeto, para a beira nao misturar com o vazio
    d, (iy, ix) = distance_transform_edt(a < 1 / 255, return_indices=True); return np.where(d <= ate, c[iy, ix], c)

def folha(quadros, col):         # junta os quadros numa folha so
    lin = -(-len(quadros) // col); h, w = quadros[0].shape[:2]; f = np.zeros((lin * h, col * w) + quadros[0].shape[2:], quadros[0].dtype)
    for i, q in enumerate(quadros): f[(i // col) * h:(i // col + 1) * h, (i % col) * w:(i % col + 1) * w] = q
    return f

def aperta(quadros, dados, larg):   # recorta cada quadro no que tem de gente e arruma todos numa folha, como livros em prateleiras
    caixas = []
    for i, d in enumerate(dados):
        yy, xx = np.nonzero(d[..., 0] > 0); x0, y0 = max(0, xx.min() - 3), max(0, yy.min() - 3); caixas.append((i, x0, y0, min(d.shape[1], xx.max() + 4) - x0, min(d.shape[0], yy.max() + 4) - y0))
    x = y = alt = 0; onde = [None] * len(dados)
    for i, x0, y0, w, h in sorted(caixas, key=lambda c: -c[4]):
        if x + w > larg: x, y, alt = 0, y + alt, 0
        onde[i] = [x, y, w, h, x0, y0]; x += w; alt = max(alt, h)
    folhas = []
    for grupo in [*quadros, dados]:
        f = np.zeros((y + alt, larg, 3), grupo[0].dtype)
        if grupo is dados: f[..., 1] = 255                 # nos vaos, sem contorno: zero ali vira um risco na beira do quadro
        for (X, Y, w, h, x0, y0), q in zip(onde, grupo): f[Y:Y + h, X:X + w] = q[y0:y0 + h, x0:x0 + w]
        folhas.append(f)
    return folhas[:-1], folhas[-1], onde

if m['tipo'] == 'prova':         # fundo x sombra + bala tem de dar a cena calculada de uma vez so
    q = {p['papel']: le(p) for p in m['passadas']}; a = q['cor']['cob'][..., None]; cinza = lambda c: c.mean(-1, keepdims=True) + .002
    soma = [c * a + (1 - a) * f * np.clip(cinza(s) / cinza(f), 0, TETO_SOMBRA) for c, f, s in zip(q['cor']['luz'], q['fundo']['luz'], q['sombra']['luz'])]
    tela = lambda luz: curva(sum(luz) * EXPOSICAO).astype(np.float32); d = np.abs(tela(soma) - tela(q['tudo']['luz'])); perto = d[a[..., 0] > .02].mean()
    for nome, luz in (('tudo', q['tudo']['luz']), ('partes', soma)): Image.fromarray(tela(luz).astype(np.uint8)).save(f'{dest}-{nome}.png')
    print(f"   as partes contra o todo: diferenca media {d.mean():.2f} em 255 (ate 1), em cima da bala {perto:.2f}"); sys.exit(0 if d.mean() <= 1 else 1)

altura = lambda y: (y - ALTURA[0]) / ALTURA[1]
reg = dict(ret=m['ret'], px=None)
if m['tipo'] == 'fundo':
    p = m['passadas'][0]; q = le(p); k = 1 - contorno(q['n'], np.where(q['cob'] > .5, q['z'], 12), p['alt'])[..., None] * (1 - CONTORNO) * .85
    cor = [sangra(c * k, q['cob']) for c in q['luz']]
    for i, c in enumerate(cor): Image.fromarray(codifica(c)).save(f'{dest}.{i}.webp', quality=m.get('q', 92), method=6)
    z0, dz = m.get('prof', [1.8, 3.4]); recorte = q['cob'].min() < .99
    perfeita(f'{dest}.d.webp', np.clip(1.8 / np.maximum(q['z'], 1.8), 0, 1) if not recorte else q['cob'], (q['z'] - z0) / dz, altura(q['y']))
    reg.update(tipo='fundo', px=[p['W'], p['H']], prof=[z0, dz], recorte=bool(recorte))
else:
    def circulo(i, c):           # 'so': guarda apenas o que esta em volta deste ponto da tela, com a beira macia
        if 'so' not in m: return 1
        x, y, raio = m['so'][i]; e = c['alt'] / 720; yy, xx = np.mgrid[0:c['H'], 0:c['W']]
        return np.clip((raio - np.hypot(xx / e + m['ret'][0] - x, yy / e + m['ret'][1] - y)) / (raio * .4), 0, 1).astype(np.float32)
    def desbota(c):
        if 'desbota' not in m: return 1
        return np.clip((c['W'] - 1 - np.arange(c['W'])) / (m['desbota'] * c['alt'] / 720), 0, 1).astype(np.float32)[None]
    por = {}
    for p in m['passadas']: por.setdefault(p['quadro'], {})[p['papel']] = p
    cores, dados, sombras, base, B, zs = [[] for _ in range(5)], [], [], None, None, []
    for i in sorted(por):
        g = por[i]; c = g['cor']; q = le(c); a = q['cob'] * circulo(i, c) * desbota(c); k = 1 - contorno(q['n'], np.where(a > .05, q['z'], 0), c['alt'])[..., None] * (1 - CONTORNO) * .85
        for j in range(5): cores[j].append(sangra(q['luz'][j] * k, a))
        zs.append(float((q['z'] * a).sum() / max(a.sum(), 1)))
        borda = np.zeros_like(a)
        if 'sombra' in g:
            if 'base' in g: base = le(g['base'])
            s = le(g['sombra']); esc = c['H'] / s['luz'][0].shape[0]; r = []
            for j in range(5):
                b0, s0 = (gaussian_filter(x['luz'][j].mean(-1), 1.2) for x in (base, s)); r.append(np.clip((s0 + .002) / (b0 + .002), 0, TETO_SOMBRA))
            H, W = r[0].shape; f = 16    # some antes da borda do recorte, senao aparece uma linha reta quando o objeto anda
            yy, xx = np.mgrid[0:H, 0:W]; t = np.clip(np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) / f, 0, 1)
            if m.get('sangraTela'): t = np.ones_like(t)
            r = [1 + (x - 1) * t for x in r]
            if B is None:
                onde = np.min(r, 0) < .8; B = [float(base['luz'][j].mean(-1)[onde].mean()) if onde.any() else 1. for j in range(5)]
            sombras.append(np.vstack([oito(x / TETO_SOMBRA) for x in r]))
            # contorno do lado de fora, contra o que esta atrás no lugar de origem
            zb = zoom(base['z'], (a.shape[0] / H, a.shape[1] / W), order=1); zo = np.where(a > .5, q['z'], 99); n = max(1, round(c['alt'] / 720))
            for d in range(1, n + 1):
                for dy, dx in ((0, d), (0, -d), (d, 0), (-d, 0)): borda = np.maximum(borda, np.clip((zb - desliza(zo, dy, dx)) / np.maximum(zb, .1) - .012, 0, .05) / .05 * .85)
            borda = gaussian_filter(borda * (a < .98), .45 * n)
        extra = {'altura': lambda: altura(q['y']), 'z': lambda: (q['z'] - m['prof'][0]) / m['prof'][1], 'mancha': lambda: mancha(q)}[m.get('terceiro', 'altura')]
        # o sangue entra por baixo e sobe, em ilhas
        mancha = lambda q: np.clip(1.05 - (q['y'] - .56) / .40 + .30 * (gaussian_filter(sorteio.random(q['x'].shape), 14 * c['alt'] / 1080) - .5) * 12, 0, 1)
        borda = borda * (desbota(c) >= 1)            # onde ele some por cima de outra imagem nao ha beira nenhuma
        dados.append(np.dstack([oito(a), oito(1 - .76 * .85 * borda), oito(estica(np.clip(extra(), 0, 1), a))]))
    col = m.get('col', 1); h, w = dados[0].shape[:2]
    celas = None
    if m.get('justo'): fc, fd, celas = aperta(cores, dados, m['justo'])
    else: fc, fd = [folha(c, col) for c in cores], folha(dados, col)
    if m.get('pronta'):          # para o HTML: as luzes ja somadas com estes pesos, uma imagem so, com transparencia
        tela = curva(sum(p * c for p, c in zip(m['pronta'], fc)) * EXPOSICAO); Image.fromarray(np.dstack([tela, fd[..., 0]])).save(f'{dest}.webp', quality=92, method=6); print('  ', m['nome'], f'{os.path.getsize(dest + ".webp") // 1024} KB'); sys.exit()
    for j in range(5): Image.fromarray(codifica(fc[j])).save(f'{dest}.{j}.webp', quality=m.get('q', 90), method=6)
    Image.fromarray(fd).save(f'{dest}.d.webp', lossless=True, method=6)
    if sombras:
        n5 = [folha([s.reshape(5, -1, s.shape[1])[j] for s in sombras], col) for j in range(5)]
        Image.fromarray(np.vstack(n5)).convert('RGB').save(f'{dest}.s.webp', quality=88, method=6)
    reg.update(tipo='objeto', px=[w, h], quadros=len(dados), col=col, z=round(float(np.mean(zs)), 4), B=[round(x, 4) for x in (B or [1] * 5)], sombra=bool(sombras), prof=m.get('prof'))
    if celas: reg.update(celas=[[int(v) for v in c] for c in celas], folha=[fd.shape[1], fd.shape[0]])
    for extra in ('nomes', 'pontos', 'esc'):
        if extra in m: reg[extra] = m[extra]

peso = sum(os.path.getsize(f'{dest}.{x}.webp') for x in ['0', '1', '2', '3', '4', 'd', 's'] if os.path.exists(f'{dest}.{x}.webp')); reg['kb'] = round(peso / 1024)
frag = os.path.join(m['saida'], '_partes'); os.makedirs(frag, exist_ok=True)
json.dump({m['nome']: reg}, open(os.path.join(frag, m['nome'].replace('/', '_') + '.json'), 'w'))
print('  ', m['nome'], reg['px'], f"{reg['kb']} KB")
