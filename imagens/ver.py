# Olha as imagens fora do navegador: soma as luzes, empilha as camadas e da a cor final, com as contas do compositor.
# uso: python ver.py saida.png [--previa | --final] [--pesos 1,1,1,1,1] [--larg 1280] camada[@quadro][+dx,dy] ...
import json, os, sys, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
AQUI = os.path.dirname(os.path.abspath(__file__))

def le(pasta, m, nome, quadro, esc):
    r = m[nome]; b = os.path.join(pasta, nome); W, H = [round(v * esc) for v in r['ret'][2:]]; col = r.get('col', 1); lin = -(-r.get('quadros', 1) // col)
    def abre(x, n=1):
        a = Image.open(f'{b}.{x}.webp').convert('RGB'); w, h = a.width // col, a.height // (lin * n)
        return [np.asarray(a.crop(((quadro % col) * w, ((quadro // col) + lin * j) * h, (quadro % col + 1) * w, ((quadro // col) + lin * j + 1) * h)).resize((W, H), Image.LANCZOS), np.float32) / 255 for j in range(n)]
    cor = [abre(i)[0] ** 2 * 4 for i in range(5)]; d = abre('d')[0]
    s = [x[..., 0] * 1.25 for x in abre('s', 5)] if r.get('sombra') else [np.ones((H, W))] * 5
    return r, cor, d, s

def compoe(camadas, pesos, pasta, larg=1280):
    m = json.load(open(os.path.join(pasta, 'manifesto.json'))); esc = larg / 1280; H = round(720 * esc); tela = np.zeros((H, larg, 3), np.float32)
    for c in camadas:
        dx = dy = 0; nome = c
        if '+' in nome: nome, d = nome.split('+'); dx, dy = [float(v) for v in d.split(',')]
        q = 0
        if '@' in nome: nome, q = nome.split('@'); q = int(q)
        r, cor, d, s = le(pasta, m, nome, q, esc); x0, y0 = round((r['ret'][0] + dx) * esc), round((r['ret'][1] + dy) * esc)
        soma = sum(p * k for p, k in zip(pesos, cor)); a = d[..., 0:1] if r['tipo'] == 'objeto' or r.get('recorte') else np.ones_like(d[..., :1])
        B = r.get('B', [1] * 5); pb = [p * b + 1e-6 for p, b in zip(pesos, B)]; som = (sum(w * x for w, x in zip(pb, s)) / sum(pb))[..., None]
        if r['tipo'] == 'objeto': som = som * d[..., 1:2]
        h, w = a.shape[:2]; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(larg, x0 + w), min(H, y0 + h); g = np.s_[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; t = np.s_[Y0:Y1, X0:X1]
        tela[t] = soma[g] * a[g] + tela[t] * som[g] * (1 - a[g])
    return tela

def final(c):                    # brilho, vinheta e curva de cor, iguais aos da imagem aprovada
    H, W = c.shape[:2]; q = H / 720; b = np.minimum(np.maximum(c - 1, 0), 6)
    c = c + sum(gaussian_filter(b, (s * q, s * q, 0)) * w for s, w in ((3, .30), (11, .22), (34, .20)))
    yy, xx = np.mgrid[0:H, 0:W]; u, v = xx / W - .5, yy / H - .5; return curva(c * (1 - .85 * np.clip(u * u * 1.05 + v * v * .9, 0, 1))[..., None])

def curva(c):                    # de luz linear para a cor da tela
    c = c * .82; c = np.clip((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0, 1); l = (c * [.3, .59, .11]).sum(-1, keepdims=True)
    c = l + (c - l) * 1.12; c = c + (1 - l) ** 3 * np.array([.030, .012, .052]) * .8
    return (np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)

if __name__ == '__main__':
    a = sys.argv[1:]; saida = a.pop(0); pesos, larg, pasta = [1.] * 5, 1280, os.path.join(AQUI, '../publico/imagens'); cam = []
    while a:
        x = a.pop(0)
        if x in ('--previa', '--final', '--mista'): pasta = os.path.join(tempfile.gettempdir(), 'uc-imagens', x[2:])
        elif x == '--pesos': pesos = [float(v) for v in a.pop(0).split(',')]
        elif x == '--larg': larg = int(a.pop(0))
        else: cam.append(x)
    Image.fromarray(final(compoe(cam, pesos, pasta, larg))).save(saida)
