"""Pinta os fundos do Capítulo 3 (arte original, gerada por código).

Cada fase tem duas camadas que se repetem na horizontal: `ceu` (céu, astros e relevo distante) e
`meio` (construções e vegetação, com transparência). Tudo é desenhado em baixa resolução e reduzido a uma
paleta curta com pontilhado, para combinar com os panoramas já usados no jogo.
Uso: python3 tools/cenarios.py [neve|forja|palacio]
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

SAIDA = Path(__file__).resolve().parents[1] / 'assets'
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.47


def cor(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def rampa(*hs):
    return np.array([cor(h) for h in hs])


def tom(r, v, forca=0.9):
    """Escolhe a cor da rampa r para v em 0..1, com pontilhado ordenado."""
    H, W = v.shape; b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    i = np.clip(np.round(v * (len(r) - 1) + b * forca), 0, len(r) - 1).astype(int)
    return r[i]


def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ------------------------------------------------------------ ruído
def perlin(x, y, semente, px=None):
    """Ruído de gradiente. px = período inteiro no eixo x (para emendar)."""
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - x0, y - y0
    def g(ix, iy):
        if px: ix = np.mod(ix, px)
        h = (ix * 374761393 + iy * 668265263 + semente * 974634777) & 0xffffffff
        h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; a = (h ^ (h >> 16)) % 4096 / 4096 * 2 * np.pi
        return np.cos(a), np.sin(a)
    def d(ix, iy, dx, dy): c, s = g(ix, iy); return c * dx + s * dy
    u, v = fx ** 3 * (fx * (fx * 6 - 15) + 10), fy ** 3 * (fy * (fy * 6 - 15) + 10)
    a = d(x0, y0, fx, fy) * (1 - u) + d(x0 + 1, y0, fx - 1, fy) * u
    b = d(x0, y0 + 1, fx, fy - 1) * (1 - u) + d(x0 + 1, y0 + 1, fx - 1, fy - 1) * u
    return (a * (1 - v) + b * v) * 1.5


def fractal(x, y, s, n=5, px=None, crista=False, ganho=0.5):
    t, a, f, soma = 0, 1.0, 1, 0
    for k in range(n):
        q = perlin(x * f, y * f, s + k * 17, px * f if px else None)
        q = (1 - np.abs(q) * 1.6) ** 2 if crista else q
        t = t + q * a; soma += a; a *= ganho; f *= 2
    return t / soma


def linha(W, s, freqs=(2, 3, 5, 9, 17, 31), queda=0.85):
    """Curva 1D que emenda nas pontas, em -1..1."""
    g = np.random.default_rng(s); x = np.arange(W) / W * 2 * np.pi; y = np.zeros(W)
    for f in freqs: y += np.sin(x * f + g.uniform(0, 7)) * g.uniform(0.6, 1) / f ** queda
    return y / np.abs(y).max()


# ------------------------------------------------------------ relevo por lançamento de raios (panorama de 360°)
def relevo(W, H, horizonte, altura, foco, passos=420, r0=1.2, r1=30.0, olho=0.35):
    """altura(x, z, r, teta) -> metros. Devolve profundidade, normais no referencial de quem olha e máscara."""
    te = np.arange(W) / W * 2 * np.pi; c, s = np.cos(te), np.sin(te)
    prof = np.full((H, W), np.inf); luz = np.zeros((H, W, 3)); alt = np.zeros((H, W)); topo = np.full(W, H)
    rs = r0 * (r1 / r0) ** np.linspace(0, 1, passos); linhas = np.arange(H)[:, None]
    for r in rs:
        e = 0.012 * r; h = altura(r * c, r * s, r, te)
        y = np.clip(np.round(horizonte - (h - olho) / r * foco), 0, H).astype(int)
        novo = y < topo
        if not novo.any(): continue
        hd = altura((r + e) * c, (r + e) * s, r + e, te); hl = altura(r * c - e * s, r * s + e * c, r, te)
        nz, nx = -(hd - h) / e, -(hl - h) / e; n = np.stack([nx, np.ones(W), nz], 1); n /= np.linalg.norm(n, axis=1)[:, None]
        m = (linhas >= y[None, :]) & (linhas < topo[None, :]) & novo[None, :]
        prof[m] = r; ix = np.where(m)[1]; luz[m] = n[ix]; alt[m] = h[ix]
        topo = np.where(novo, y, topo)
    return prof, luz, alt, np.isfinite(prof)


def limpa_isolados(img, vezes=1):
    """Troca pixels sem nenhum vizinho igual pela cor do vizinho de cima: deixa manchas limpas, como pintura à mão."""
    for _ in range(vezes):
        a = img.astype(int); k = a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2]
        iguais = sum((np.roll(k, d, e) == k).astype(int) for d in (1, -1) for e in (0, 1)); so = iguais == 0
        so[0] = so[-1] = False; img = np.where(so[..., None], np.roll(img, 1, 0), img)
    return img


# ------------------------------------------------------------ peças
class Tela:
    def __init__(s, W, H): s.W, s.H, s.p, s.a = W, H, np.zeros((H, W, 3)), np.zeros((H, W))

    def ponto(s, x, y, c, a=1.0):
        x, y = int(round(x)) % s.W, int(round(y))
        if 0 <= y < s.H: s.p[y, x] = s.p[y, x] * (1 - a) + cor(c) * a if a < 1 else cor(c); s.a[y, x] = max(s.a[y, x], a)

    def faixa(s, x0, x1, y, c, a=1.0):
        for x in range(int(round(x0)), int(round(x1)) + 1): s.ponto(x, y, c, a)

    def caixa(s, x0, y0, x1, y1, c, a=1.0):
        for y in range(int(round(y0)), int(round(y1)) + 1): s.faixa(x0, x1, y, c, a)

    def cola(s, spr, x, y, inverte=False):
        """spr = RGBA (H, W, 4); x, y = centro da base."""
        if inverte: spr = spr[:, ::-1]
        h, w = spr.shape[:2]; x0, y0 = int(round(x - w / 2)), int(round(y - h + 1))
        for j in range(h):
            yy = y0 + j
            if not 0 <= yy < s.H: continue
            xs = (np.arange(w) + x0) % s.W; al = spr[j, :, 3:4] / 255.0
            s.p[yy, xs] = s.p[yy, xs] * (1 - al) + spr[j, :, :3] * al; s.a[yy, xs] = np.maximum(s.a[yy, xs], al[:, 0])

    def brilho(s, x, y, r, c, a=0.6, so_opaco=True):
        c = cor(c); r = int(r)
        for j in range(-r, r + 1):
            yy = int(y) + j
            if not 0 <= yy < s.H: continue
            for i in range(-r, r + 1):
                d = (i * i + j * j) ** 0.5 / r
                if d >= 1: continue
                xx = (int(x) + i) % s.W; k = a * (1 - d) ** 2 + BAYER[yy % 4, xx % 4] * 0.06
                if k <= 0 or (so_opaco and s.a[yy, xx] == 0): continue
                s.p[yy, xx] = np.minimum(255, s.p[yy, xx] + c * k)

    def imagem(s): return np.dstack([np.clip(s.p, 0, 255), s.a * 255]).astype(np.uint8)


def pinheiro(h, s, neve=True, tons=('#0a1036', '#121c52', '#1e2f74', '#2f489c'), brancos=('#5f7ed8', '#a8c6ff', '#eef6ff')):
    """Pinheiro em camadas, com neve do lado esquerdo e em cima de cada galho."""
    g = np.random.default_rng(s); w = int(h * 0.62) | 1; cx = w // 2; im = np.zeros((h, w, 4)); T = [cor(c) for c in tons]; B = [cor(c) for c in brancos]
    def p(x, y, c):
        if 0 <= x < w and 0 <= y < h: im[y, x, :3] = c; im[y, x, 3] = 255
    for y in range(int(h * 0.86), h):
        for x in range(cx - max(1, h // 26), cx + max(1, h // 26) + 1): p(x, y, cor('#1c1230') if x > cx - 1 else cor('#33204a'))
    n = max(3, h // 9); topo = 0
    for k in range(n):
        y0 = int(h * 0.92 * (k / n) ** 0.92); y1 = int(h * 0.92 * ((k + 1.45) / n) ** 0.92); y1 = min(y1, int(h * 0.94)); L = (w / 2 - 0.5) * (0.3 + 0.7 * ((k + 1) / n))
        for y in range(y0, y1 + 1):
            t = (y - y0) / max(1, y1 - y0); m = L * (0.12 + 0.88 * t ** 1.15); dente = 1.4 if (y + k) % 3 == 0 else 0
            for x in range(int(cx - m - dente + g.uniform(-.6, .6)), int(cx + m + dente + g.uniform(-.6, .6)) + 1):
                u = (x - cx) / max(1, m); v = 1.9 - u * 1.2 - t * 1.5 + g.uniform(-.55, .55); p(x, y, T[int(np.clip(v, 0, 3))])
                if neve:
                    q = 1 - t * 1.7 - u * 0.55 + g.uniform(-.35, .35)
                    if q > 0.12: p(x, y, B[int(np.clip(q * 3.1, 0, 2))])
            if neve and t > 0.9:
                for x in range(int(cx - m), int(cx + m) + 1):
                    if g.random() < 0.34: p(x, y, B[1 if x < cx else 0])
    return im


def pagode(larg, andares, s=0, neve=True, telha=('#0b0f3a', '#1a2260', '#2c3a8e', '#4a5fc4'), branco=('#6d8ae0', '#b7d2ff', '#f2f8ff'), parede=('#1a0f2a', '#341a38', '#5a2c3c'), janela=('#ff8a2c', '#ffc65a', '#fff0b4'), alto=10, passo=13):
    """Torre de telhados curvos. larg = meia largura do beiral do andar de baixo."""
    g = np.random.default_rng(s); H = andares * (alto + passo) + 22; W = larg * 2 + 14; cx = W // 2; im = np.zeros((H, W, 4))
    def p(x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H: im[y, x, :3] = cor(c) if isinstance(c, str) else c; im[y, x, 3] = 255
    base = H - 1
    for a in range(andares):
        k = 1 - a * 0.62 / max(1, andares); L = larg * k; yb = base - a * (alto + passo); mw = L * 0.66
        for y in range(yb - alto + 1, yb + 1):  # parede com pilares e janelas acesas
            for x in range(int(cx - mw), int(cx + mw) + 1):
                d = x - (cx - mw); pil = int(d) % 9 < 1 or x >= int(cx + mw); c = parede[2] if pil else parede[1 if (y + x) % 5 else 0]
                j = yb - y
                if not pil and 2 <= j <= alto - 4 and int(d) % 9 in (3, 4, 5, 6, 7) and (int(d) // 9 + a) % 3 != 1: c = janela[1] if int(d) % 9 != 5 else janela[0]; c = janela[2] if j == alto - 5 and int(d) % 9 in (4, 6) else c
                p(x, y, c)
        yt = yb - alto - passo + 1; tw = L * 0.42 if a < andares - 1 else L * 0.3
        for j in range(passo):  # telhado: abre em curva até o beiral
            t = j / (passo - 1); m = tw + (L - tw) * t ** 1.7
            for x in range(int(cx - m), int(cx + m) + 1):
                u = (x - cx) / max(1, m); f = (x - cx) % 3 == 0; v = 2.6 - t * 1.5 - u * 0.9 - (0.9 if f else 0); c = telha[int(np.clip(v, 0, 3))]
                if neve and (t < 0.62 - 0.25 * u + 0.12 * np.sin(x * 1.3 + a) or (t > 0.88 and g.random() < 0.55)): q = 2.7 - t * 2.4 - u * 0.8 - (0.5 if f else 0); c = branco[int(np.clip(q, 0, 2))]
                p(x, yt + j, c)
        for d in (-1, 1):  # pontas viradas para cima
            for i in range(5): p(cx + d * (L + i), yt + passo - 1 - (i * i) // 5, telha[3 if d < 0 else 1]); p(cx + d * (L + i), yt + passo - (i * i) // 5, telha[0])
            if neve:
                for i in range(4): p(cx + d * (L + i), yt + passo - 2 - (i * i) // 5, branco[2 if d < 0 else 1])
        for x in range(int(cx - L), int(cx + L) + 1): p(x, yt + passo, telha[0])
        if neve:
            for x in range(int(cx - L), int(cx + L), 4):
                if g.random() < 0.6:
                    for q in range(int(g.integers(1, 4))): p(x, yt + passo + 1 + q, branco[1])
    yt = base - andares * (alto + passo) + 1
    for j in range(9): p(cx, yt - j, '#c89a4a' if j % 3 else '#ffe2a0')
    for j in (2, 5): p(cx - 1, yt - j, '#c89a4a'); p(cx + 1, yt - j, '#7a4f2a')
    return im


def nuvens(tela, s, tons, y0, y1, corte=0.12, fx=7, fy=5.5, luz=(-3, -4), alfa=1.0):
    """Faixa de nuvens por ruído: a luz vem de comparar a densidade com a de um ponto deslocado na direção do astro."""
    W, H = tela.W, tela.H; yy, xx = np.mgrid[0:H, 0:W].astype(float)
    def dens(x, y): return fractal(np.mod(x, W) / W * fx, y / H * fy, s, 5, px=fx, ganho=0.52) - 0.55 * np.abs((y - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 2.4
    d = dens(xx, yy); l = d - dens(xx + luz[0], yy + luz[1]); m = d > corte
    v = np.clip(0.30 + l * 3.4 + (d - corte) * 0.35, 0, 1); C = tom(rampa(*tons), v, 0.9); borda = np.clip((d - corte) / 0.05, 0, 1)
    b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W] + 0.47; m = m & (b < borda * alfa + 0.02)
    tela.p[m] = C[m]; tela.a[m] = 1


def lua(tela, cx, cy, r, tons, s=3, halo='#5c6cff'):
    T = rampa(*tons); yy, xx = np.mgrid[-r - 1:r + 2, -r - 1:r + 2]; d = np.sqrt(xx ** 2 + yy ** 2)
    n = fractal(xx / r * 1.9 + 9, yy / r * 1.9 + 4, s, 4); v = np.clip(0.93 - np.clip(n * 1.5, 0, 1) * 0.75 - suave(0.55, 1.05, (xx * 0.75 + yy * 0.75) / r) * 0.45, 0, 1); C = tom(T, v, 0.5)
    for j in range(-r * 3, r * 3 + 1):
        for i in range(-r * 3, r * 3 + 1):
            q = (i * i + j * j) ** 0.5 / r; Y, X = cy + j, (cx + i) % tela.W
            if 0 <= Y < tela.H and 1 <= q < 3:
                a = (1 - (q - 1) / 2) ** 2.2 * 0.5; a = np.floor(a * 9 + BAYER[Y % 4, X % 4] + 0.47) / 9
                if a > 0: tela.p[Y, X] = tela.p[Y, X] * (1 - a) + cor(halo) * a
    for j in range(2 * r + 3):
        for i in range(2 * r + 3):
            if d[j, i] <= r + 0.3 and 0 <= cy + j - r - 1 < tela.H: tela.p[cy + j - r - 1, (cx + i - r - 1) % tela.W] = C[j, i]


def ceu(W, H, tons, ate, forca=1.0, curva=1.0):
    y = np.linspace(0, 1, H)[:, None] * np.ones((1, W)); v = np.clip(y * H / ate, 0, 1) ** curva; t = Tela(W, H); t.p = tom(rampa(*tons), v, forca); t.a[:] = 1; return t


def estrelas(tela, n, ate, s, cores=('#ffffff', '#bcd0ff', '#8c9cf0')):
    g = np.random.default_rng(s)
    for _ in range(n):
        x, y = int(g.integers(0, tela.W)), int(ate * g.random() ** 1.4); c = cores[int(g.integers(0, len(cores)))]; tela.ponto(x, y, c)
        if g.random() < 0.07:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): tela.ponto(x + dx, y + dy, cores[2])


def salva(nome, arr, cores=0):
    im = Image.fromarray(arr if arr.dtype == np.uint8 else np.clip(arr, 0, 255).astype(np.uint8))
    if cores: im = im.quantize(cores, dither=0) if im.mode == 'RGB' else im.quantize(cores, method=2, dither=0)
    im.save(SAIDA / (nome + '.png'), optimize=True); print(nome, im.size, (SAIDA / (nome + '.png')).stat().st_size // 1024, 'KB')


# ------------------------------------------------------------ fase 8: Passo da Neve
def neve():
    W, H = 720, 166
    t = ceu(W, H, ('#080a2c', '#0d1144', '#151b62', '#212b86', '#3340ac', '#4f5cca', '#7a7ee2'), 128, 1.0, 1.15)
    estrelas(t, 190, 96, 4)
    lua(t, 214, 40, 25, ('#5a6ad8', '#8fa4f4', '#c3d4ff', '#eef4ff', '#ffffff'), 5, '#6f86ff')
    nuvens(t, 33, ('#141a5e', '#222a80', '#3b3fa6', '#6654c8', '#9a72e0', '#d6a6f4'), 34, 112, 0.10, 6, 7)
    def alt(x, z, r, te):
        c = fractal(x * 0.105 + 3.1, z * 0.105 + 7.7, 21, 6, crista=True, ganho=0.44); b = fractal(x * 0.05, z * 0.05, 5, 2)
        return suave(5.5, 12, r) * (np.maximum(0, c - 0.15) ** 1.05 * 11.5 + b * 2.4 - 0.3) + suave(2, 5, r) * 0.15 - 0.1
    d, n, h, m = relevo(W, H, 128, alt, 88, 520, 1.6, 34)
    L = np.array([-0.70, 0.42, -0.58]); L /= np.linalg.norm(L); s = np.clip((n * L).sum(2), 0, 1)
    rug = fractal(np.arange(W)[None, :] / W * 48 + np.zeros((H, 1)), np.arange(H)[:, None] / 9 + np.zeros((1, W)), 9, 3, px=48)
    rocha = (n[..., 1] < 0.20 + rug * 0.17 + suave(5.5, 1.0, h) * 0.10) & (h > 0.6)
    nv = tom(rampa('#161e62', '#232f86', '#3b4eb2', '#6a86e2', '#aac8ff', '#f3f9ff'), s ** 0.8 * 1.3 - 0.02, 0.6); rc = tom(rampa('#0a0d38', '#121850', '#1f2870', '#33419a'), s * 1.25 + rug * 0.22, 0.7)
    c = np.where(rocha[..., None], rc, nv); f = suave(6, 27, np.where(m, d, 0))[..., None] * 0.80; b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W, None]
    f = np.clip(np.floor(f * 6 + b + 0.47) / 6, 0, 1); c = c * (1 - f) + cor('#3a47b2') * f
    img = np.where(m[..., None], c, t.p); img = limpa_isolados(img)
    salva('c8_ceu', img, 64)

    W, H = 880, 128; t = Tela(W, H); g = np.random.default_rng(8); base = 104 + linha(W, 3, (2, 3, 5, 8)) * 9
    B = rampa('#26358c', '#3f55b8', '#6f8ce6', '#aecbff', '#eaf4ff')
    # mata ao fundo, mais azulada
    for x in range(0, W, 7):
        hh = int(g.integers(15, 34)); t.cola(pinheiro(hh, x, True, ('#141c5c', '#1c2872', '#28378c', '#3a4ca6'), ('#4258b4', '#6b86d8', '#9dbaf4')), x + g.uniform(-3, 3), base[x % W] + 2)
    for x, a, l in ((150, 3, 27), (505, 2, 24), (548, 4, 31), (770, 3, 25)): t.cola(pagode(l, a, x), x, base[x] + 5); t.brilho(x, base[x] - 4, 30, '#ff8a3c', 0.42)
    for x in range(W):  # colina de neve
        for y in range(int(base[x]), H):
            q = (y - base[x]); v = 1 - q / 30 + 0.22 * np.sin(x * 0.07 + y * 0.16) + (base[(x + 3) % W] - base[x - 3]) * 0.06; t.p[y, x] = B[int(np.clip(np.round(v * 4 + BAYER[y % 4, x % 4] * 0.9), 0, 4))]; t.a[y, x] = 1
    for i in range(46):
        x = int(g.integers(0, W)); hh = int(g.integers(26, 58)); y = base[x] + g.integers(3, 15)
        if min(abs(x - q) for q in (150, 505, 548, 770)) < 34: hh = int(hh * 0.55); y += 5
        t.cola(pinheiro(hh, 100 + i), x, y)
    for x in (92, 222, 300, 440, 640, 704, 838):  # lanternas de pedra acesas
        y = int(base[x] + 12)
        for (a, b2, c0, c1) in ((3, 0, '#1b2257', 0), (1, 5, '#2c367c', 1), (3, 7, '#1b2257', 7), (2, 12, '#2c367c', 8)): t.caixa(x - a, y - b2, x + a, y - c1, c0)
        t.caixa(x - 1, y - 11, x + 1, y - 9, '#ffd27c'); t.faixa(x - 4, x + 4, y - 13, '#1b2257'); t.faixa(x - 4, x + 4, y - 14, '#eaf4ff'); t.faixa(x - 2, x + 2, y - 15, '#ffffff'); t.brilho(x, y - 10, 15, '#ffa040', 0.75)
    salva('c8_meio', t.imagem(), 96)


# ------------------------------------------------------------ fase 9: Forja do Vulcão
def tijolo(w, h, s, topo=0.72, tons=('#160a1a', '#2c1424', '#4a2030', '#6e3240', '#98504c'), boca=True, brasa=('#a81e22', '#f0561e', '#ffb03a', '#fff0b0')):
    """Forno de tijolos com boca acesa e cintas de ferro."""
    g = np.random.default_rng(s); W = w + 4; im = np.zeros((h, W, 4)); cx = W / 2 - 0.5; T = [cor(c) for c in tons]; F = [cor(c) for c in brasa]; bw, bh = w * 0.21, min(h * 0.42, w * 0.55)
    for y in range(h):
        t = y / (h - 1); m = w / 2 * (topo + (1 - topo) * t ** 1.4)
        for x in range(int(np.ceil(cx - m)), int(cx + m) + 1):
            u = (x - cx) / m; junta = y % 4 == 3 or (x + (y // 4 % 2) * 3) % 6 == 0; v = 2.9 - (u + 0.35) ** 2 * 2.2 - (1.1 if junta else 0) + g.uniform(-.4, .4); c = T[int(np.clip(v, 0, 4))]
            if y < 3: c = T[4] if u < 0 else T[3]
            if h > 40 and y in (int(h * .3), int(h * .3) + 1, int(h * .3) + 2): c = cor('#43405e') if y == int(h * .3) else cor('#1c1830'); c = cor('#9a94c0') if x % 6 == 0 and y == int(h * .3) + 1 else c
            if boca:
                dx, dy = (x - cx) / bw, (h - 1 - y) / bh; r = dx * dx + max(0, dy - .45) ** 2 / .3
                if r < 1 and dy < 1.05: c = F[int(np.clip(3.4 - r * 2.2 - dy * 1.5 + g.uniform(-.4, .4), 0, 3))]
                elif r < 1.75 and dy < 1.25: c = T[4] if int(np.arctan2(max(0, dy - .3), dx) * 5.5) % 2 or (dy < .3 and y % 5 < 2) else cor('#c86a40')
            im[y, x, :3] = c; im[y, x, 3] = 255
    return im


def basalto(tela, x, y, n, s, tons=('#0e0716', '#1e1026', '#341c36', '#54304a', '#7e4c58'), alto=(14, 40)):
    """Colunas de basalto: topo claro, aresta esquerda iluminada."""
    g = np.random.default_rng(s); px = x
    for i in range(n):
        w = int(g.integers(4, 8)); k = 1 - abs(i - n / 2) / (n / 2 + .6); h = int(alto[0] + (alto[1] - alto[0]) * k * g.uniform(.6, 1))
        for q in range(w):
            c = tons[3] if q == 0 else tons[1] if q < w - 2 else tons[0]
            for j in range(h): tela.ponto(px + q, y - j, tons[2] if q and q < w - 2 and (j * 7 + q * 3 + i) % 11 == 0 else c)
        tela.faixa(px, px + w - 1, y - h, tons[4]); tela.faixa(px + 1, px + w - 2, y - h - 1, tons[3]); px += w


def corrente(tela, x, y0, y1, c=('#120a1c', '#4a4468', '#8f88b4')):
    for y in range(int(y0), int(y1)):
        k = (y - int(y0)) % 6
        if k < 4: tela.ponto(x - 1, y, c[1]); tela.ponto(x + 1, y, c[0]); (k in (0, 3)) and tela.ponto(x, y, c[2])
        else: tela.ponto(x, y, c[1])


def mascarinha(tela, x, y, c=('#f4ecdc', '#c9b8b0', '#1a0c18', '#c83a3a')):
    """Máscara pequena, de 7x9."""
    for j, r in enumerate((2, 3, 3, 3, 3, 3, 2, 2, 1)):
        for i in range(-r, r + 1): tela.ponto(x + i, y + j, c[0] if i < 2 else c[1])
    for i in (-2, 2): tela.ponto(x + i, y + 3, c[2]); tela.ponto(x + (i // 2), y + 3, c[2])
    tela.ponto(x - 1, y + 7, c[3]); tela.ponto(x, y + 7, c[3]); tela.ponto(x + 1, y + 7, c[3])


def forja():
    W, H = 720, 166; X0, R0, AC, HC = int(W * 0.34), 15.0, 1.05, 12.2
    t = ceu(W, H, ('#0b0616', '#160922', '#260c2c', '#401236', '#661a3a', '#962c38', '#cc4c30', '#f2843a'), 134, 1.0, 1.35)
    estrelas(t, 60, 46, 14, ('#ffd9b0', '#e08a7a', '#a05070'))
    nuvens(t, 71, ('#1a0a20', '#34102e', '#58183a', '#8e2a3a', '#d2562e', '#ffa04a'), 12, 108, 0.05, 6, 6, luz=(1, 4))
    te0 = X0 / W * 2 * np.pi; xc, zc = R0 * np.cos(te0), R0 * np.sin(te0)
    def dist(x, z): return np.hypot(x - xc, z - zc)
    def alt(x, z, r, te):
        c = fractal(x * 0.13 + 1.1, z * 0.13 + 2.7, 41, 6, crista=True, ganho=0.46); q = dist(x, z); cone = HC - q * AC + c * 1.1 * suave(0.6, 5, q); cone = np.where(q < 1.5, np.minimum(cone, HC - 2.0 + (1.5 - q) * -1.2), cone)
        morro = suave(5, 11, r) * (np.maximum(0, c - 0.2) * 7.4 - 0.2); return np.maximum(morro, cone) + suave(2, 5, r) * 0.1 - 0.1
    d, n, h, m = relevo(W, H, 130, alt, 92, 560, 1.6, 34)
    col = np.arange(W)[None, :] / W * 2 * np.pi; D = np.where(m, d, 1); x, z = D * np.cos(col), D * np.sin(col); q = dist(x, z); fi = np.arctan2(z - zc, x - xc)
    L = np.array([-0.55, 0.30, -0.62]); L /= np.linalg.norm(L); s = np.clip((n * L).sum(2), 0, 1); g = fractal(x * 0.9, z * 0.9, 3, 3)
    c = tom(rampa('#0d0716', '#1a0d22', '#2d1630', '#472340', '#6b3650', '#96525c'), s * 0.98 + g * 0.16, 0.8)
    quente = np.clip((n * np.array([0.35, -0.55, -0.75])).sum(2), 0, 1) * suave(0.5, 3.4, 4.2 - h) * 0.9; c = c + quente[..., None] * cor('#ff5a1e') * 0.55
    rio = np.abs(np.sin(fi * 3.2 + 0.5 + fractal(q * 0.42, fi * 0.7, 6, 3) * 3.4)); ate = 10.1 + 1.1 * np.sin(fi * 5 + 1.3); lava = m & (q < ate) & (rio < 0.035 + 0.17 * suave(11, 4, q)); borda = m & (q < ate + 0.3) & (rio < 0.10 + 0.26 * suave(11, 4, q))
    c = np.where(borda[..., None], c * 0.55 + cor('#d8381c') * 0.45, c); c = np.where(lava[..., None], tom(rampa('#e8481a', '#ff8a26', '#ffcf52', '#fff3b8'), np.clip(1.45 - q / 9 + g * 0.5 - rio * 2.2, 0, 1), 0.9), c)
    f = suave(8, 30, np.where(m, d, 0))[..., None] * 0.7 * (1 - np.where(lava | borda, 1, 0)[..., None]); c = c * (1 - f) + cor('#6a1f38') * f
    img = np.where(m[..., None], c, t.p); t.p = limpa_isolados(img)
    ys = np.where(m[:, X0])[0][0]; yy, xx = np.mgrid[0:H, 0:W].astype(float); up = np.clip((ys + 3 - yy) / ys, 0, 1)
    cx = X0 + 26 * up ** 1.4 + linha(H, 2, (1, 2, 4))[:, None] * 5 * up; lar = 7 + 46 * up ** 0.9; dn = lambda a, b: fractal(np.mod(a, W) / W * 26, (b + 40) / 20, 12, 5, px=26) * 1.15 - ((a - cx) / lar) ** 2 * 0.75 + 0.36  # coluna de fumaça
    e = dn(xx, yy); l = e - dn(xx + 1, yy + 4); mm = (e > 0) & (yy < ys + 3); v = np.clip(0.26 + l * 1.7 + (1 - up) ** 3 * 0.62, 0, 1); cc = tom(rampa('#140a1a', '#2a1026', '#4c1a30', '#7e2c34', '#c8502a', '#ff9a3c', '#ffe08a'), v, 0.9); t.p[mm] = cc[mm]
    g = np.random.default_rng(5)
    for _ in range(90): a, r = g.uniform(-2.5, -.6), g.uniform(4, 40); t.ponto(X0 + np.cos(a) * r * .75, ys + 2 + np.sin(a) * r + r * r * .010, ('#ffe9a0', '#ffae42', '#f2602a')[int(g.integers(0, 3))])
    t.brilho(X0, ys, 46, '#ff6a22', 0.55); salva('c9_ceu', t.p, 72)

    W, H = 880, 128; t = Tela(W, H); g = np.random.default_rng(18); base = 106 + linha(W, 13, (2, 3, 5, 8, 21)) * 7; TL = ('#170a1a', '#341328', '#5a2034', '#8c3a40')
    for x in range(0, W, 5):  # rocha recortada ao fundo
        hh = int(12 + 20 * (0.5 + 0.5 * np.sin(x * 0.021 + 1)) * g.uniform(.6, 1.1)); basalto(t, x, base[x] + 6, 1, x, ('#1c0c20', '#2a1228', '#3a1830', '#4e2238', '#743848'), (hh, hh + 1))
    for x, l, a in ((210, 30, 2), (655, 34, 3)): t.cola(pagode(l, a, x, False, TL, parede=('#150812', '#2a1018', '#52222a'), janela=('#ff6a22', '#ffa436', '#ffe08a')), x, base[x] + 6)
    for x in range(W):  # chão de rocha com fendas em brasa
        for y in range(int(base[x]), H):
            q = y - base[x]; f = abs(perlin(np.array([x / 26.0]), np.array([y / 9.0]), 4)[0]); v = 2.7 - q / 9 + g.uniform(-.7, .7); t.p[y, x] = cor(('#0d0614', '#1b0d1e', '#301628', '#4c2434')[int(np.clip(v, 0, 3))]); t.a[y, x] = 1
            if f < 0.035 and q > 3: t.p[y, x] = cor('#ff9a30' if f < 0.014 else '#c83a1a')
    for x, w, h in ((60, 34, 62), (118, 24, 44), (330, 40, 74), (384, 26, 48), (505, 30, 56), (760, 42, 78), (816, 26, 50)):
        y = int(base[x] + 8); t.cola(tijolo(w, h, x), x, y); t.brilho(x, y - 6, int(w * 1.1), '#ff7a26', 0.8); t.brilho(x, y - h, int(w * .6), '#ff5a1e', 0.35)
        for i in range(-int(w * .3), int(w * .3) + 1): t.ponto(x + i, y - h, '#ffb347' if g.random() < .6 else '#f0561e')
        for _ in range(16): t.ponto(x + g.uniform(-w * .4, w * .4), y - h - g.exponential(9), ('#ffd873', '#ff8a2a', '#d8421e')[int(g.integers(0, 3))])
    for x, w, h in ((150, 9, 78), (352, 10, 92), (532, 8, 70), (790, 10, 96)): t.cola(tijolo(w, h, x, 0.8, boca=False), x, base[x] + 7); [t.ponto(x + i, base[x] + 7 - h, '#ff9a3a') for i in range(-2, 3)]
    for x0, x1 in ((262, 306), (430, 480), (580, 622)):  # varais de máscaras recém-forjadas
        y = int(base[(x0 + x1) // 2]) - 24
        for x in (x0, x1): t.caixa(x - 1, y, x + 1, base[x] + 7, '#241018'); t.caixa(x - 1, y, x - 1, base[x] + 7, '#6a3440')
        t.faixa(x0 - 4, x1 + 4, y, '#7e4044'); t.faixa(x0 - 4, x1 + 4, y + 1, '#241018')
        for i, x in enumerate(range(x0 + 7, x1 - 3, 10)): t.ponto(x, y + 2, '#c8a888'); mascarinha(t, x, y + 3 + i % 2 * 2, ('#f4ecdc', '#c9a8a0', '#1a0c18', '#c83a3a') if i % 3 else ('#e04a3a', '#a02a30', '#1a0c18', '#ffd27c'))
    for x, k in ((18, 7), (176, 6), (276, 5), (452, 8), (598, 6), (708, 7), (850, 6)): basalto(t, x, base[x] + 14, k, x, alto=(8, 22))
    salva('c9_meio', t.imagem(), 110)


# ------------------------------------------------------------ fase 10: Palácio do Véu
def ilha(w, h, s, tons=('#120824', '#22103e', '#3a1c62', '#5a3090', '#8656c4'), relva=('#4a2a86', '#8e6cd8', '#d8c6ff')):
    """Ilha solta no ar: topo plano e rocha afinando para baixo."""
    g = np.random.default_rng(s); im = np.zeros((h, w, 4)); cx = w / 2; T = [cor(c) for c in tons]; R = [cor(c) for c in relva]; n = linha(w, s, (3, 5, 9, 15))
    for x in range(w):
        u = (x + .5 - cx) / cx; f = max(0, 1 - abs(u) ** 1.6); fim = 3 + (h - 4) * f ** 1.5 * (0.72 + 0.28 * n[x])
        for y in range(int(2 * abs(u) ** 3), int(min(h, fim))):
            v = 3.2 - u * 1.5 - y / h * 2.4 + 0.9 * np.sin(x * 0.9 + y * 0.35 + n[x] * 3) + g.uniform(-.4, .4); c = T[int(np.clip(v, 0, 4))]
            if y < 3: c = R[2 if y == 0 and u < .3 else 1 if y < 2 else 0]
            im[y, x, :3] = c; im[y, x, 3] = 255
    return im


def palacio():
    W, H = 720, 166; t = ceu(W, H, ('#05030f', '#0b0620', '#150a36', '#23104e', '#381a6e', '#55278c'), 150, 1.0, 1.1); yy, xx = np.mgrid[0:H, 0:W].astype(float)
    n = fractal(xx / W * 9 + 0.6 * fractal(xx / W * 6, yy / 60, 3, 3, px=6), yy / H * 3.2, 55, 5, px=9); v = np.clip(0.42 + n * 1.25, 0, 1) * suave(1.15, 0.2, yy / H); neb = v > 0.40
    C = tom(rampa('#1a0b40', '#2c125e', '#4a1c86', '#7a2ca4', '#b44cc0'), np.clip((v - 0.4) * 2.5, 0, 1), 1.0); t.p[neb] = C[neb]
    estrelas(t, 240, 150, 24, ('#ffffff', '#d8c6ff', '#ff9ae8'))
    X0, Y0, R = 236, 58, 38  # astro eclipsado: disco escuro com anel de luz
    d = np.hypot(np.minimum(np.abs(xx - X0), W - np.abs(xx - X0)), yy - Y0); a = np.clip((1 - (d - R) / 44), 0, 1) ** 2 * 0.62 * (d >= R); b = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]; a = np.floor(a * 8 + b + 0.47) / 8
    t.p = t.p * (1 - a[..., None]) + cor('#e86ad8') * a[..., None]; t.p[d < R] = cor('#08040f'); an = (d > R - 2.2) & (d < R + 1.2); ang = np.arctan2(yy - Y0, xx - X0); f = 0.5 + 0.5 * np.cos(ang + 2.3)
    t.p[an] = tom(rampa('#7a2ca4', '#e86ad8', '#ffd0f4', '#ffffff'), f, 0.8)[an]; dentro = d < R - 2.2; g2 = fractal(xx / 14, yy / 14, 8, 3); t.p[dentro & (g2 > 0.2) & (f > .45)] = cor('#160a2c')
    # o Véu: cortina rasgada que desce do alto
    dob = xx / W * 2 * np.pi; on = 1.9 * np.sin(dob * 9 + yy * 0.012) + 1.2 * np.sin(dob * 23 + 1 + yy * 0.02) + 0.7 * np.sin(dob * 51 + yy * 0.03); lv = np.cos(on * 1.35 + yy * 0.006)
    fim = 62 + linha(W, 31, (1, 2, 3, 5)) * 34 + linha(W, 6, (13, 29, 47, 83)) * 13; k = np.clip((fim[None, :] - yy) / 26, 0, 1); furo = fractal(xx / W * 14, yy / 26, 77, 3, px=14) > 0.36; ver = (k * 0.92 > b + 0.47) & ~furo & (d > R + 5)
    V = tom(rampa('#24104c', '#3c1f7a', '#5f38ac', '#8c62d8', '#c0a0f4', '#efe4ff'), np.clip(0.44 + lv * 0.34 + (1 - yy / 90) * 0.12, 0, 1), 0.9); t.p[ver] = V[ver] * 0.86 + t.p[ver] * 0.14
    bor = ver & ~np.roll(ver, -1, 0); t.p[bor] = cor('#ffd6ff')
    PT = dict(telha=('#1a0c36', '#341a62', '#54309a', '#8258cc'), parede=('#170a2c', '#2c1650', '#4c2a7c'), janela=('#ff7ad8', '#ffc0f0', '#ffffff'), neve=False)
    for x, y, w, h, an2 in ((96, 104, 74, 40, 2), (398, 92, 92, 50, 3), (560, 112, 60, 34, 1), (660, 78, 40, 24, 1), (310, 126, 48, 26, 0)):
        t.cola(ilha(w, h, x), x, y + h - 1)
        if an2: t.cola(pagode(int(w * .27), an2, x, **PT), x + w * .06, y + 1); t.brilho(x, y - 8, int(w * .4), '#ff6ad0', 0.4)
        for i in range(5): t.ponto(x + (i * 13) % w - w / 2, y + h + 4 + (i * 7) % 12, '#5a3090')
    t.p = limpa_isolados(t.p); salva('c10_ceu', t.p, 80)

    W, H = 880, 150; t = Tela(W, H); g = np.random.default_rng(28); Y = 124; LAC = ('#2a0a24', '#5a1234', '#94203e', '#d04a4a', '#ff9a7a'); OU = ('#7a4a2a', '#d89a4a', '#ffe6a0')
    for x in range(W):  # piso de laca com reflexo
        for y in range(Y, H):
            q = (y - Y) / (H - Y); v = 3.0 - q * 2.6 + 0.5 * np.sin(x * 0.045 + y * 0.6) + g.uniform(-.4, .4); jun = (x + (y - Y) * 2 * (1 if (x // 440) % 2 else -1)) % 44 == 0 or y in (Y + 7, Y + 16); t.p[y, x] = cor(('#0c0620', '#190c36', '#2a154e', '#42246e', '#6a40a0')[int(np.clip(v - (1.2 if jun else 0), 0, 4))]); t.a[y, x] = 1
    t.faixa(0, W - 1, Y, '#c8a0ff'); t.faixa(0, W - 1, Y + 1, '#7a50b8')
    pil = list(range(44, W, 88))
    for i, x in enumerate(pil):  # pilares de laca, alguns partidos
        topo = -1 if i % 5 != 2 else int(g.integers(46, 70)); L = 6
        for y in range(max(0, topo), Y + 1):
            for q in range(-L, L + 1):
                if topo > 0 and y < topo + abs((q * 5 + 3) % 7) - 1: continue
                u = q / L; v = 2.5 - (u + .35) ** 2 * 2.6 + (0.5 if (y * 3 + q) % 17 == 0 else 0); c = LAC[int(np.clip(v + 0.5, 0, 4))]
                if (y - Y) in (-1, -2, -3, -4) or 22 <= y <= 25: c = OU[2 if q < -2 and q > -5 else 1 if q < 3 else 0]
                t.ponto(x + q, y, c)
        t.caixa(x - 8, Y - 3, x + 8, Y + 1, '#2a154e'); t.faixa(x - 8, x + 8, Y - 4, '#b48af0')
        for q in range(0, H - Y): (q % 2 == 0) and [t.ponto(x + e, Y + 1 + q, '#5a1840') for e in range(-L + 1, L) if g.random() < .8 - q / 30]
        if topo > 0:
            for j in range(7): bx, by = x + g.uniform(-20, 20), topo - g.uniform(6, 34); t.caixa(bx, by, bx + g.integers(1, 5), by + g.integers(1, 4), LAC[int(g.integers(1, 4))])
    for a0, a1 in zip(pil, pil[1:] + [pil[0] + W]):  # vigas e cortinas presas
        i = pil.index(a0) if a0 in pil else 0; quebra = i % 5 == 2 or (i + 1) % 5 == 2
        if not quebra:
            t.caixa(a0, 8, a1, 13, LAC[1]); t.faixa(a0, a1, 8, LAC[3]); t.faixa(a0, a1, 13, LAC[0]); t.faixa(a0, a1, 14, OU[0]); t.caixa(a0, 0, a1, 3, LAC[1]); t.faixa(a0, a1, 4, LAC[0])
            for z in range(a0 + 9, a1 - 6, 11): t.caixa(z, 4, z + 2, 8, LAC[2])
            lado = 1 if i % 2 else -1
            for y in range(14, 92):
                u = (y - 14) / 78; larg = 30 * (1 - u) ** 1.5 + 5
                for q in range(int(larg)):
                    x = (a0 + 7 + q) if lado > 0 else (a1 - 7 - q); v = 2.6 + 1.6 * np.sin(q * 0.75 + y * 0.03) - q / larg; t.ponto(x, y, ('#24104c', '#46268a', '#7448c0', '#b088ec', '#ecdcff')[int(np.clip(v, 0, 4))])
                if y == 64: t.caixa(a0 + 7 if lado > 0 else a1 - 14, y, a0 + 14 if lado > 0 else a1 - 7, y + 2, OU[1])
        m = (a0 + a1) // 2  # lanterna de chama fria
        if not quebra:
            for y in range(14, 32): (y % 2) and t.ponto(m, y, OU[0])
            for j, r in enumerate((3, 5, 6, 6, 6, 6, 6, 5, 3)):
                for q in range(-r, r + 1): t.ponto(m + q, 33 + j, ('#ff8ae0', '#ffd0f4', '#ffffff')[int(np.clip(2.6 - abs(q) * .45 - abs(j - 4) * .3, 0, 2))] if 0 < j < 8 else OU[1])
            t.brilho(m, 37, 26, '#ff5ad0', 0.5); t.ponto(m, 42, OU[2]); t.ponto(m, 43, OU[1])
    def rosto(x, y, w, h, vira=0):  # grande máscara de pedra tombada
        for j in range(h):
            for i in range(w):
                u, v = (i + .5) / w * 2 - 1, (j + .5) / h * 2 - 1; r = u * u + (v * (1.0 if v < 0 else .92)) ** 2 + (u * u * v * .35)
                if r > 1: continue
                z = np.sqrt(max(0, 1 - r)); nar = np.exp(-(u / .13) ** 2) * np.exp(-((v - .12) / .3) ** 2); lz = np.clip(0.30 - u * .5 - v * .38 + z * .45 + nar * .22, 0, 1); ol = abs(v + .08 - .07 * np.cos((abs(u) - .40) * 6)) < .06 and .17 < abs(u) < .62; bo = abs(v - .55) < .045 + .03 * (1 - abs(u) / .26) and abs(u) < .26; so2 = (u * u * 14 - 2.2) ** 2 + ((v + .52) * 11) ** 2 < 1.1
                c = ('#2a184e', '#4c3480', '#7a5cb4', '#ac92dc', '#dccdf8', '#ffffff')[int(np.clip(np.round(lz * 5 + BAYER[(y + j) % 4, (x + i) % 4]), 0, 5))]
                if ol: c = '#0c0620'
                if so2: c = '#6a4a9a'
                if bo: c = '#b8325e'
                if abs(u - .25 * np.sin(v * 7) - .3) < .025 and v > -.4: c = '#ffd27c'
                t.ponto(x + i, y + j + int(vira * (i - w / 2)), c)
    rosto(300, Y - 50, 40, 54, 0.12); rosto(716, Y - 36, 30, 40, -0.16); t.faixa(296, 344, Y, '#c8a0ff'); t.faixa(712, 750, Y, '#c8a0ff')
    for x0, rx in ((320, 17), (731, 13)):
        for y in range(Y + 2, Y + 13):
            for x in range(x0 - rx, x0 + rx + 1):
                if ((x - x0) / rx) ** 2 + ((y - Y - 2) / 11) ** 2 < 1 and (x + y) % 2: t.ponto(x, y, '#5a3c94')
    salva('c10_meio', t.imagem(), 110)


if __name__ == '__main__':
    quais = sys.argv[1:] or ['neve', 'forja', 'palacio']
    for q in quais: globals()[q]()
