"""Esculpe as criaturas, os chefes e os objetos do Capítulo 3 (arte original, gerada por código) em assets/atlas4.png.

Cada figura nasce de um relevo (altura por pixel): a luz sai das normais, o tom é preso a uma paleta curta com
pontilhado e o contorno escuro fecha a silhueta, no mesmo estilo dos outros atlas do jogo.
Uso: python3 tools/pecas_c3.py [arquivo-de-prova.png]
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from cenarios import BAYER, cor, rampa, tom, suave, fractal, pinheiro, tijolo, Tela, mascarinha, basalto

A = Path(__file__).resolve().parents[1] / 'assets'
PECAS = {}  # nome -> (RGBA, ancora x, ancora y)


def bayer(H, W): return np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]


def grade(W, H, ss=1): y, x = np.mgrid[0:H, 0:W].astype(float); return (x + .5) / W * 2 - 1, (y + .5) / H * 2 - 1


def luz(z, dentro, L=(-0.52, -0.62, 0.60), amb=0.20, esp=0.0):
    """Sombreamento de um relevo z (em pixels)."""
    zz = np.where(dentro, z, np.nan); gx = np.zeros_like(z); gy = np.zeros_like(z)
    for d, g, ax in ((1, gx, 1), (1, gy, 0)):
        a, b = np.roll(zz, -1, ax), np.roll(zz, 1, ax); v = np.where(np.isnan(a) & np.isnan(b), 0, np.where(np.isnan(a), z - b, np.where(np.isnan(b), a - z, (a - b) / 2))); g[...] = np.nan_to_num(v)
    n = np.stack([-gx, -gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1)[..., None]; l = np.array(L) / np.linalg.norm(L); d = (n * l).sum(-1); h = l + np.array([0, 0, 1]); h /= np.linalg.norm(h)
    return np.clip(amb + (1 - amb) * np.clip(d, 0, 1) + esp * np.clip((n * h).sum(-1), 0, 1) ** 26, 0, 1.2)


def fecha(rgb, dentro, c='#0a0514', dentro_tambem=False):
    """Monta RGBA com contorno escuro de 1 px por fora."""
    H, W = dentro.shape; im = np.zeros((H + 2, W + 2, 4)); d = np.zeros((H + 2, W + 2), bool); d[1:-1, 1:-1] = dentro
    v = d | np.roll(d, 1, 0) | np.roll(d, -1, 0) | np.roll(d, 1, 1) | np.roll(d, -1, 1); im[v, :3] = cor(c); im[v, 3] = 255; q = np.zeros((H + 2, W + 2, 3)); q[1:-1, 1:-1] = rgb; im[d, :3] = q[d]; return im


def guarda(nome, im, ax=None, ay=None):
    a = im[..., 3] > 0; ys, xs = np.where(a); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    ax = (x0 + x1) / 2 if ax is None else ax; ay = y1 if ay is None else ay; PECAS[nome] = (np.clip(im[y0:y1, x0:x1], 0, 255).astype(np.uint8), int(round(ax - x0)), int(round(ay - y0)))


# ------------------------------------------------------------ Omote: a máscara gigante, em três expressões
OSSO = ('#2a1740', '#5b3f78', '#9a7ca8', '#d3bccb', '#f4e6e2', '#fffdf6')


def omote(w, h, fase, ramp=OSSO, detalhe=True):
    u, v = grade(w, h); g = lambda x, y, sx, sy: np.exp(-((u - x) / sx) ** 2 - ((v - y) / sy) ** 2); par = lambda x, y, sx, sy: g(x, y, sx, sy) + g(-x, y, sx, sy); au = np.abs(u)
    meia = np.where(v < -0.1, np.clip(1 - np.abs((v + .1) / .9) ** 2.5, 0, 1) ** .5, np.clip(1 - (np.maximum(0, v + .1) / 1.1) ** 2.7, 0, 1) ** .56); meia = meia * (1 - 0.07 * suave(.1, .9, v)) * .985
    if fase == 3: meia = meia * (1 + 0.07 * np.exp(-((v - .1) / .16) ** 2)) * (1 - .10 * suave(.5, 1, v))
    dentro = au < meia; q = np.clip(1 - (u / np.maximum(meia, 1e-3)) ** 2, 0, 1); z = (q ** .55) * w * .30 + (1 - v * v) * h * .05
    if fase == 1:
        z += w * (.055 * g(0, .13, .11, .10) + .040 * np.exp(-(u / .075) ** 2) * suave(-.42, -.1, v) * suave(.27, .10, v) - .052 * par(.40, -.09, .22, .10) + .034 * par(.50, .25, .26, .20) + .030 * g(0, .47, .19, .045) + .034 * g(0, .575, .15, .05) - .02 * g(0, .68, .2, .05) + .045 * g(0, .83, .20, .11) + .02 * par(.40, -.24, .24, .06))
    elif fase == 2:
        z += w * (.07 * g(0, .14, .12, .09) + .055 * np.exp(-(u / .08) ** 2) * suave(-.42, -.1, v) * suave(.27, .10, v) - .075 * par(.40, -.07, .24, .11) + .055 * par(.56, .22, .2, .16) + .065 * np.exp(-((v + .30 - .30 * (au - .1)) / .055) ** 2) * suave(.75, .5, au) + .03 * g(0, .44, .3, .05) + .035 * g(0, .66, .26, .05) - .05 * par(.40, .50, .07, .16) + .045 * g(0, .85, .22, .1))
    else:
        z += w * (.10 * g(0, .10, .15, .09) + .06 * np.exp(-(u / .09) ** 2) * suave(-.42, -.1, v) * suave(.2, .06, v) - .10 * par(.42, -.10, .25, .12) + .10 * par(.62, .16, .2, .13) + .12 * np.exp(-((v + .19 + .40 * (au - .08)) / .07) ** 2) * suave(.8, .55, au) + .04 * np.exp(-((np.hypot(u / .62, (v - .52) / .27) - 1) / .16) ** 2) + .05 * g(0, .92, .3, .08) + .03 * np.sin(v * 46) * g(0, -.5, .5, .16))
    s = luz(z, dentro, amb=.12, esp=.10); C = tom(rampa(*ramp), s * 1.02 - .03, .8); b = bayer(h, w)
    def pinta(m, c, a=1.0): C[m] = C[m] * (1 - a) + cor(c) * a
    # rubor, testa e cabelo
    rub = par(.56, .28, .22, .16) * (1.0 if fase < 3 else .5); pinta((rub > .45 + b * .5) & dentro, '#e8899a', .42)
    if fase == 3: pinta((v > .02 + b * .16) & dentro, '#c2324a', .34); pinta((v > .40 + b * .2) & dentro, '#8a1838', .30)
    cab = (v < -.80 + .10 * au ** 2 + .02 * np.cos(u * 40)) | ((au > meia - .085 - .02 * np.sin(v * 9)) & (v < .06)); pinta(cab & dentro, '#120a22'); fio = cab & dentro & (np.sin(u * 60 + v * 8) > .75); pinta(fio, '#3a2a5a')
    pinta(dentro & (au < .018) & (v < -.52), '#120a22', .85) if fase < 3 else None
    for lado in (-1, 1):
        x = u * lado
        if fase == 1:  # sobrancelhas pintadas no alto, olhos quase fechados
            pinta(dentro & (((x - .36) / .20) ** 2 + ((v + .56 + .10 * (x - .36)) / .062) ** 2 < 1 + b * .7), '#35264a', .85); ey = v + .085 - .075 * np.sqrt(np.clip(1 - ((x - .42) / .25) ** 2, 0, 1)) + .0; pinta(dentro & (np.abs(x - .42) < .25) & (np.abs(ey + .02) < .032), '#0c0618'); pinta(dentro & (np.abs(x - .42) < .25) & (np.abs(ey + .062) < .014), '#7a5a88', .8)
            pinta(dentro & (((x - .42) / .085) ** 2 + ((v + .035) / .035) ** 2 < 1), '#0c0618')
        elif fase == 2:  # olhar dourado, cenho franzido
            pinta(dentro & (x > .10) & (x < .70) & (np.abs(v + .36 - .34 * (x - .12)) < .045 - .03 * np.abs(x - .4)), '#2a1a3c'); m = ((x - .41) / .235) ** 2 + ((v + .075 - .10 * (x - .41)) / .085) ** 2; pinta(dentro & (m < 1.35), '#0c0618'); pinta(dentro & (m < .86), '#e8b23c'); pinta(dentro & (m < .86) & (v < -.10), '#fff0a8'); pinta(dentro & (((x - .39) / .062) ** 2 + ((v + .075) / .07) ** 2 < 1), '#0c0618')
        else:  # arregalados, metal polido
            m = ((x - .42) / .225) ** 2 + ((v + .075 + .20 * (x - .42)) / .115) ** 2; m = np.where(v < -.125 - .42 * (x - .30), 9, m); pinta(dentro & (m < 1.45), '#0c0618'); pinta(dentro & (m < .96), '#d8901e'); pinta(dentro & (m < .8), '#ffd24a'); pinta(dentro & (m < .8) & (v < -.09) & (x < .46), '#fffbd0'); pinta(dentro & (((x - .39) / .046) ** 2 + ((v + .055) / .05) ** 2 < 1), '#1a0410')
            pinta(dentro & (np.abs(v + .185 + .42 * (x - .10)) < .040 - .03 * np.abs(x - .32)) & (x > .06) & (x < .72), '#1c0e2c', .95)
        pinta(dentro & (((x - .055) / .034) ** 2 + ((v - (.205 if fase < 3 else .165)) / .022) ** 2 < 1), '#4a2440')
    if fase == 1:
        pinta(dentro & (np.abs(v - .475 + .018 * np.cos(u * 17)) < .032 * np.sqrt(np.clip(1 - (u / .25) ** 2, 0, 1)) + .004) & (au < .25), '#c8324a'); pinta(dentro & (((u) / .19) ** 2 + ((v - .575) / .038) ** 2 < 1), '#e0485a'); pinta(dentro & (np.abs(v - .523) < .017) & (au < .215), '#14081c')
    elif fase == 2:
        bo = (u / .33) ** 2 + ((v - .555 + .10 * u * u) / .105) ** 2; pinta(dentro & (bo < 1.35), '#b0243e'); pinta(dentro & (bo < .86), '#14081c'); den = dentro & (bo < .80) & ((v < .505) | (v > .605)); pinta(den, '#e6c060'); pinta(den & (np.mod(u * w / 2, 4) < 1), '#6a4020')
    else:
        bo = (u / .56) ** 2 + ((v - .50 - .10 * u * u * 3) / .235) ** 2; pinta(dentro & (bo < 1.22), '#a01834'); pinta(dentro & (bo < .92), '#16061a'); pinta(dentro & (bo < .5) & (v > .50), '#7a1430')
        den = dentro & (bo < .86) & ((v < .375 + .05 * au) | (v > .625 + .04 * au)); pinta(den, '#f0d070'); pinta(den & (np.mod(u * w / 2 + .5, 5) < 1.1), '#7a4a1c')
        for lado in (-1, 1): x = u * lado; pinta(dentro & (np.abs(x - .34) < .062 * suave(.62, .33, v)) & (v > .33) & (v < .62), '#fff6c8'); pinta(dentro & (np.abs(x - .25) < .055 * suave(.40, .66, v)) & (v > .42) & (v < .68), '#f6e2a0')
    if detalhe and fase > 1:  # rachaduras coladas com ouro
        gr = np.random.default_rng(5); ramos = [(.62, -.55, 2.4)] + ([(-.52, -.66, 1.1), (-.3, .86, -1.2)] if fase == 3 else [])
        for (x, y, a) in ramos:
            for k in range(int(h * (.52 if fase == 3 else .42))):
                a += gr.uniform(-.5, .5) * .8; a = np.clip(a, -.4, 2.9) if y < .5 else a; x += np.cos(a) * 1.2 / w * 2 * .8; y += np.sin(a) * 1.0 / h * 2; i, j = int((x + 1) / 2 * w), int((y + 1) / 2 * h)
                if 0 <= i < w and 0 <= j < h and dentro[j, i]: C[j, i] = cor('#ffe28a' if k % 5 else '#ffffff'); (i + 1 < w and dentro[j, i + 1]) and C.__setitem__((j, i + 1), cor('#7a3a5a'))
    im = fecha(C, dentro)
    if fase == 3:  # chifres
        topo = int(h * .30); IM = np.zeros((h + 2 + topo, w + 2, 4)); IM[topo:] = im; H2 = IM.shape[0]
        for lado in (-1, 1):
            pts = [(w / 2 + 1 + lado * w * (.20 + .15 * t - .10 * t ** 3 * .6 + .06 * np.sin(t * 3)), topo + h * .13 - t * (h * .40), (1 - t) ** .8 * w * .070 + .7) for t in np.linspace(0, 1, 90)]; idf = np.full((H2, w + 2), -1e9); tt = np.zeros((H2, w + 2)); Y, X = np.mgrid[0:H2, 0:w + 2]
            for k, (x, y, r) in enumerate(pts): d2 = (X - x) ** 2 + (Y - y) ** 2; zz = np.sqrt(np.clip(r * r - d2, 0, None)); m = (d2 < r * r) & (zz > idf); idf[m] = zz[m]; tt[m] = k / 90
            d = idf > -1e8; s = luz(np.where(d, idf, 0), d, amb=.2, esp=.2); c = tom(rampa('#3a1a20', '#7a4424', '#c08a34', '#f0cc68', '#fff6c8'), s * .9 + tt * .22 - .1 * (np.sin(tt * 60) > .5), .7); peca = fecha(c, d)[1:-1, 1:-1]; o = peca[..., 3] > 0; tr = o & ((IM[..., 3] == 0) | (Y < topo + h * .10)); IM[tr] = peca[tr]
        im = IM
    return im


# ------------------------------------------------------------ mãos: dedos e palma como cápsulas
def capsulas(W, H, L, ramp, amb=.16, extra=None):
    """L = lista de (x0, y0, r0, x1, y1, r1, altura, grupo). Dedos vizinhos ganham uma linha escura entre eles."""
    Y, X = np.mgrid[0:H, 0:W].astype(float); Z = np.full((H, W), -1e9); G = np.full((H, W), -1)
    for (x0, y0, r0, x1, y1, r1, alt, gr) in L:
        dx, dy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * dx + (Y - y0) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1); r = r0 + (r1 - r0) * t; d2 = (X - x0 - dx * t) ** 2 + (Y - y0 - dy * t) ** 2; z = np.where(d2 < r * r, np.sqrt(np.clip(r * r - d2, 0, None)) + alt, -1e9); m = z > Z; Z[m] = z[m]; G[m] = gr
    d = Z > -1e8; s = luz(np.where(d, Z, 0), d, amb=amb, esp=.12); C = tom(rampa(*ramp), s * 1.02 - .02, .8)
    lin = d & (((np.roll(G, 1, 1) != G) & np.roll(d, 1, 1)) | ((np.roll(G, 1, 0) != G) & np.roll(d, 1, 0))); C[lin] = C[lin] * .35 + cor(ramp[0]) * .65
    if extra: extra(C, d, X, Y, G)
    return fecha(C, d), d


def unhas(L, c='#c8324a', claro='#ff8a92'):
    def f(C, d, X, Y, G):
        for (x, y, a, b, r) in L:
            u, v = (X - x) * np.cos(r) + (Y - y) * np.sin(r), -(X - x) * np.sin(r) + (Y - y) * np.cos(r); m = d & ((u / a) ** 2 + (v / b) ** 2 < 1); C[m] = cor(c); C[m & (u + v < -1)] = cor(claro)
    return f


def pulso(C, d, X, Y, x0, x1, y0, y1):
    m = d & (X >= x0) & (X <= x1) & (Y >= y0) & (Y <= y1); f = (X - x0) / (x1 - x0); C[m] = tom(rampa('#5a2a1a', '#b8782c', '#f0c454', '#fff3b8'), np.clip(1.05 - np.abs(f - .3) * 1.5, 0, 1), .6)[m]; C[d & (np.abs(Y - y0) < .6) & (X >= x0) & (X <= x1)] = cor('#4a2014'); C[d & (np.abs(Y - y1) < .6) & (X >= x0) & (X <= x1)] = cor('#4a2014')


def mao_aberta():
    """Mão vista de cima, dedos para baixo: cai sobre o herói."""
    W, H = 86, 104; L = [(43, 30, 13, 43, 6, 11, 0, 0), (43, 44, 22, 43, 52, 21, 1, 1)]; un = []
    for i, (x, a, c, r) in enumerate(((24, .30, 30, 6.4), (36, .08, 37, 6.9), (49, -.06, 36, 6.8), (61, -.26, 29, 6.0))):
        x0, y0 = x, 60 - abs(i - 1.5) * 2.4; x1, y1 = x0 - np.sin(a) * c * .55, y0 + np.cos(a) * c * .55; x2, y2 = x1 - np.sin(a * .3) * c * .5, y1 + np.cos(a * .3) * c * .5; L += [(x0, y0, r + .8, x1, y1, r, 2, 2 + i), (x1, y1, r, x2, y2, r * .74, 1.5, 2 + i)]; un.append((x2, y2 + r * .2, r * .46, r * .62, 0))
    L += [(28, 42, 9, 11, 54, 7.4, 2.4, 7), (11, 54, 7.4, 6.5, 69, 5.4, 2, 7)]; un.append((6.5, 70.5, 2.6, 3.8, .2)); f = unhas(un)
    def e(C, d, X, Y, G): f(C, d, X, Y, G); pulso(C, d, X, Y, 26, 60, 13, 20); m = d & (Y < 12); C[m] = tom(rampa('#170a2c', '#3a1f70', '#7448c0', '#c9a6f6'), np.clip(.5 + .4 * np.sin(X * .55) - (X - 43) / 60, 0, 1), .8)[m]
    return capsulas(W, H, L, OSSO, extra=e)[0]


def punho():
    """Punho fechado de frente, com o polegar por cima."""
    W, H = 88, 80; L = [(44, 34, 21, 44, 6, 13, -7, 0), (32, 44, 24, 57, 44, 23, -3, 1)]
    for i, x in enumerate((19, 35, 51, 66)): L += [(x, 35 + abs(i - 1.4) * 1.8, 10.0, x, 58 - abs(i - 1.4) * 2.6, 8.8, 17, 2 + i)]
    L += [(74, 54, 8, 58, 66, 7.8, 22, 7), (58, 66, 7.8, 37, 65, 6.6, 23, 7)]; f = unhas([(34, 64.4, 4.2, 3.2, 0)])
    def e(C, d, X, Y, G): f(C, d, X, Y, G); pulso(C, d, X, Y, 26, 62, 10, 17); m = d & (Y < 9); C[m] = tom(rampa('#170a2c', '#3a1f70', '#7448c0', '#c9a6f6'), np.clip(.5 + .4 * np.sin(X * .55) - (X - 43) / 60, 0, 1), .8)[m]
    return capsulas(W, H, L, OSSO, extra=e)[0]


def dedo():
    """Mão apontando para a direita: de onde sai o fio de luz."""
    W, H = 104, 70; L = [(24, 30, 14, 4, 26, 12, -4, 0), (40, 33, 20, 48, 34, 17, 0, 1), (54, 24, 8.4, 76, 23, 7.2, 4, 2), (76, 23, 7.2, 96, 25, 5.0, 4, 2)]
    for i, (y, x) in enumerate(((36, 58), (46, 55), (54, 49))): L += [(44, y - 3, 8.6, x, y, 8.0, 3 + i, 3 + i), (x, y, 8, x - 13, y + 5, 7, 4 + i, 3 + i)]
    L += [(36, 20, 8, 52, 13, 7, 6, 7), (52, 13, 7, 65, 14, 5.4, 7, 7)]; f = unhas([(98, 24.6, 4, 2.5, .1), (67, 13.4, 3.4, 2.4, .1)])
    def e(C, d, X, Y, G):
        f(C, d, X, Y, G); m = d & (X > 12) & (X < 20); C[m] = tom(rampa('#5a2a1a', '#b8782c', '#f0c454', '#fff3b8'), np.clip(1 - np.abs((Y - 20) / 26) * 1.2, 0, 1), .6)[m]; m = d & (X <= 11); C[m] = tom(rampa('#170a2c', '#3a1f70', '#7448c0', '#c9a6f6'), np.clip(.6 + .4 * np.sin(Y * .55) - (Y - 14) / 50, 0, 1), .8)[m]
    return capsulas(W, H, L, OSSO, extra=e)[0]


# ------------------------------------------------------------ Darumas de ferro
def daruma(w, h, grande=True, quente=0):
    u, v = grade(w, h); au = np.abs(u); g = lambda x, y, sx, sy: np.exp(-((u - x) / sx) ** 2 - ((v - y) / sy) ** 2)
    meia = np.clip(1 - np.abs(v) ** 2.5, 0, 1) ** .48 * (1 + .05 * v) * .975; d = au < meia; q = np.clip(1 - (u / np.maximum(meia, 1e-3)) ** 2 - .55 * np.abs(v) ** 3, 0, 1); z = q ** .5 * w * .42
    rosto = ((u - .04) / .66) ** 2 + ((v + .16) / .52) ** 2; z = z - np.where(rosto < 1, w * .035 * np.clip(1 - rosto, 0, 1) ** .3, 0) + w * .02 * np.exp(-((rosto - 1.08) / .10) ** 2)
    if grande: z += w * .012 * (np.sin(v * 21 + u * u * 5) > .72) * (rosto > 1.25)
    s = luz(z, d, amb=.10, esp=.30); b = bayer(h, w); fer = tom(rampa('#1c0612', '#48101e', '#86202a', '#c43c34', '#f07a54', '#ffd2a8'), s * .98 - .02, .8); lat = tom(rampa('#2a1c34', '#5c4664', '#9c8294', '#d8c4bc', '#fff4e2'), s * 1.04, .8); C = np.where((rosto < 1)[..., None], lat, fer)
    def pinta(m, c, a=1.0): C[m & d] = C[m & d] * (1 - a) + cor(c) * a
    anel = np.abs(rosto - 1.1) < (.10 if grande else .16); C[anel & d] = tom(rampa('#4a2414', '#a8662a', '#ecc058', '#fff2b4'), s, .7)[anel & d]
    for lado in (-1, 1):
        x = (u - .04) * lado; ex, er = .27, (.155 if grande else .19); m = ((x - ex) / er) ** 2 + ((v + .24) / (er * w / h)) ** 2; pinta(m < 1.5, '#1a0a14'); pinta(m < 1, '#fff8ea'); pinta((m < 1) & (v > -.18), '#d8c4c8')
        if lado > 0 or not grande: pinta(((x - ex + .03) / (er * .46)) ** 2 + ((v + .225) / (er * .5)) ** 2 < 1, '#14060e'); pinta(((x - ex + .07) / (er * .14)) ** 2 + ((v + .28) / (er * .15)) ** 2 < 1, '#ffffff')  # só um olho foi pintado
        cur = -.505 + .24 * np.abs(x - .30) ** 1.4 + (.10 if x is None else 0); pinta((np.abs(v - cur + .16 * (x - .25)) < (.062 if grande else .085) * (1 - np.abs(x - .30) / .36)) & (np.abs(x - .30) < .33), '#160a12')
        if grande: pinta((np.abs(v + .02 - .34 * (x - .30) + .05 * np.sin(x * 26)) < .035) & (x > .30) & (x < .64) & (rosto < .98), '#160a12')
    bo = ((u - .04) / .33) ** 2 + ((v - .145) / (.165 if grande else .15)) ** 2; pinta(bo < 1.25, '#160810'); F = tom(rampa('#b02418', '#f0601e', '#ffb43c', '#fff4c0'), np.clip(1.05 - bo * .75 + (v - .1) * 1.4, 0, 1), .9); m = d & (bo < .92); C[m] = F[m]
    if grande:
        gr = d & (bo < .95) & (np.mod(u * w / 2 + 2, 9) < 2.2); C[gr] = cor('#2a1420'); gr2 = d & (bo < .95) & (np.abs(v - .15) < .012); C[gr2] = cor('#2a1420')
        for k in range(9):
            a = np.pi * (.12 + .76 * k / 8); x, y = np.cos(a) * .80, .10 + np.sin(a) * .74; m = d & ((((u - x) * w) ** 2 + ((v - y) * h) ** 2) < 26); C[m] = cor('#e8b45a'); C[d & ((((u - x + .015) * w) ** 2 + ((v - y + .02) * h) ** 2) < 5)] = cor('#fff2b4')
        pinta((np.abs(u - .04) < .30) & (np.abs(v - .60) < .17) & (np.abs(np.abs(u - .04) - .30) < .03) | ((np.abs(u - .04) < .32) & (np.abs(np.abs(v - .60) - .16) < .022)), '#f0c454')  # selo de ouro na barriga
        for (x0, y0, x1, y1) in ((-.10, .50, .18, .50), (.04, .46, .04, .74), (-.12, .60, .20, .60), (-.10, .72, .18, .72)): t = np.clip(((u - x0) * (x1 - x0) + (v - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); pinta(np.hypot((u - x0 - t * (x1 - x0)) * w / h, v - y0 - t * (y1 - y0)) < .024, '#ffe9a0')
    fundo = np.clip((v - .62) / .38, 0, 1) * (1 + quente); m = d & (fundo > b + .55); C[m] = C[m] * .5 + cor('#ff6a22') * .5
    return fecha(C, d)


def coelho():
    """Coelho de neve: um montinho branco com orelhas de folha e olhos de fruta."""
    W, H = 38, 34; u, v = grade(W, H); y = (v - .12) / .86; meia = np.clip(1 - np.abs(np.where(y < .55, (y - .55) / 1.42, 0)) ** 2.3, 0, 1) ** .5 * .96; meia = np.where(y > .82, meia * (1 - (y - .82) * 1.1), meia); d = (np.abs(u) < meia) & (v > -.76); q = np.clip(1 - (u / np.maximum(meia, .01)) ** 2, 0, 1); z = q ** .5 * 15 * np.clip(1.15 - y * .3, 0, 2); s = luz(z, d, amb=.30, esp=.05); C = tom(rampa('#3f55b8', '#7f9cec', '#bcd6ff', '#f0f7ff', '#ffffff'), s * 1.1, .7)
    def p(m, c): C[m & d] = cor(c)
    for x in (.22, .74): m = ((u - x) / .10) ** 2 + ((v + .06) / .12) ** 2 < 1; p(m, '#c81e3a'); p(((u - x + .03) / .045) ** 2 + ((v + .10) / .05) ** 2 < 1, '#ffb0b8')
    for x in (.08, .88): p(((u - x) / .10) ** 2 + ((v - .16) / .07) ** 2 < 1, '#ffb8cc')
    p((np.abs(u - .48) < .035) & (np.abs(v - .10) < .05), '#7a5a8a'); im = fecha(C, d); O = np.zeros((H + 14, W + 2, 4)); O[12:12 + im.shape[0]] = im[:H + 2]
    for (x0, y0, a, n) in ((17, 17, -2.05, 15), (25, 17, -1.45, 15)):
        for k in range(n):
            t = k / (n - 1); larg = np.sin(np.pi * min(1, t * .9 + .08)) * 3.3; cx, cy = x0 + np.cos(a) * k, y0 + np.sin(a) * k
            for q2 in np.arange(-larg - 1, larg + 1.01, .5):
                x, y = int(round(cx - np.sin(a) * q2)), int(round(cy + np.cos(a) * q2))
                if 0 <= x < W + 2 and 0 <= y < H + 14: c = '#0a1420' if abs(q2) > larg else '#c8f08a' if abs(q2) < .4 else '#58a83c' if q2 < 0 else '#2c6a3a'; O[y, x, :3] = cor(c); O[y, x, 3] = 255
    return O


def espelho():
    """Estilhaço de espelho com um olho preso dentro."""
    W, H = 40, 62; P = [(20, 0), (33, 12), (38, 33), (25, 61), (12, 50), (2, 27), (9, 8)]; Y, X = np.mgrid[0:H, 0:W].astype(float); c0 = (21, 29); R = rampa('#241050', '#4a2c94', '#7c62d0', '#b4a8f4', '#e8e4ff', '#ffffff'); C = np.zeros((H, W, 3)); d = np.zeros((H, W), bool)
    for i in range(len(P)):
        (x1, y1), (x2, y2) = P[i], P[(i + 1) % len(P)]; s1 = (x1 - c0[0]) * (Y - c0[1]) - (y1 - c0[1]) * (X - c0[0]); s2 = (x2 - x1) * (Y - y1) - (y2 - y1) * (X - x1); s3 = (c0[0] - x2) * (Y - y2) - (c0[1] - y2) * (X - x2); m = (s1 >= 0) & (s2 >= 0) & (s3 >= 0); nx, ny = (x1 + x2) / 2 - c0[0], (y1 + y2) / 2 - c0[1]; b = .46 - (nx * .55 + ny * .7) / np.hypot(nx, ny) * .42; C[m] = tom(R, np.clip(b + .10 * np.sin((X + Y) * .22), 0, 1), .8)[m]; d |= m
    ris = d & (np.mod(X * .9 + Y * 1.1, 31) < 3); C[ris] = C[ris] * .4 + 255 * .6; e = ((X - 21) / 11.5) ** 2 + ((Y - 29) / 6.6) ** 2; C[d & (e < 1.25)] = cor('#150828'); C[d & (e < .95)] = cor('#fbeefc'); i2 = np.hypot(X - 21, Y - 29); C[d & (i2 < 5.6) & (e < .95)] = cor('#d8328a'); C[d & (i2 < 4.2) & (e < .95) & (Y > 28)] = cor('#ff7ac4'); C[d & (i2 < 2.5)] = cor('#1a0416'); C[d & (np.hypot(X - 19, Y - 27) < 1.3)] = 255
    return fecha(C, d)


# ------------------------------------------------------------ peças do jogo repintadas para cada lugar
def meta():
    M = {}; dec = json.JSONDecoder()
    for i, n in enumerate(['atlas', 'atlas2', 'atlas3']):
        t = (A / (n + '.js')).read_text(encoding='utf8'); p = t.find('{')
        while p >= 0:
            try: j, e = dec.raw_decode(t, p)
            except ValueError: p = t.find('{', p + 1); continue
            M.update({k: (i, v[:6]) for k, v in j.items() if isinstance(v, list) and len(v) >= 6 and not isinstance(v[0], str)}); p = t.find('{', e)
    return M


M = meta(); AT = [np.array(Image.open(A / (n + '.png')).convert('RGBA')).astype(float) for n in ('atlas', 'atlas2', 'atlas3')]


def peca(k): i, (x, y, w, h, ax, ay) = M[k]; return AT[i][y:y + h, x:x + w].copy(), ax, ay


def lum(im): return (im[..., :3] * [.3, .59, .11]).sum(-1) / 255


def neva(im, grosso=3, s=1, telhado=True):
    """Neve em toda aresta de cima, telhado branco e um pouco de frio no resto."""
    g = np.random.default_rng(s); H, W = im.shape[:2]; o = np.zeros((H + grosso, W, 4)); o[grosso:] = im; a = o[..., 3] > 90; L = lum(o); azul = a & (o[..., 2] > o[..., 0] * 1.12)
    fr = a & ~(o[..., 0] > 150); o[fr, :3] = o[fr, :3] * .86 + cor('#4a66d8') * .14
    if telhado: C = tom(rampa('#243078', '#4a62c4', '#86a4f0', '#c8deff', '#f6fbff'), np.clip(L * 2.3 - .04, 0, 1), .7); m = azul & (np.arange(H + grosso)[:, None] < H * .62); o[m, :3] = C[m]
    for x in range(W):
        for y in np.where(a[:, x] & ~np.roll(a[:, x], 1))[0]:
            if y < grosso or (~a[max(0, y - 7):y, x]).sum() < min(7, y): continue
            viz = sum(1 for d in (-2, -1, 1, 2) if 0 <= x + d < W and a[max(0, y - 2):y + 3, x + d].any())
            if viz < 3: continue
            t = grosso - (g.random() < .35)
            for j in range(-t, 2 + (g.random() < .4)): (0 <= y + j < H + grosso) and o.__setitem__((y + j, x), np.append(cor('#ffffff' if j <= -t + 1 else '#cfe2ff' if j < 1 else '#8aa8ee'), 255))
    return o


def repinta(im, r, ganho=1.0, base=0.0, quente=None, manter=0.0):
    """Troca as cores pela rampa r conforme a luz; `quente` guarda janelas e lanternas acesas."""
    L = np.clip(lum(im) * ganho + base, 0, 1); C = tom(rampa(*r), L, .8); o = im.copy(); q = (im[..., 0] > 170) & (im[..., 0] > im[..., 2] * 1.5); m = im[..., 3] > 0; o[m, :3] = C[m] * (1 - manter) + im[m, :3] * manter
    if quente is not None: K = tom(rampa(*quente), np.clip(L * 1.15 - .12, 0, 1), .7); o[m & q, :3] = K[m & q]
    return o


def tela(w, h): return Tela(w, h)


def fora(t, c='#0a0514'):
    im = np.dstack([t.p, (t.a > 0) * 255.0]); return fecha(im[..., :3], im[..., 3] > 0, c)


def bloco(t, x0, y0, x1, y1, r, s=0):
    """Pedra com luz do alto à esquerda."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): v = .62 - (x - x0) / max(1, x1 - x0) * .42 - (y - y0) / max(1, y1 - y0) * .16 + (.30 if y == y0 or x == x0 else 0) - (.22 if y == y1 or x == x1 else 0) + fractal(np.array([x / 6.]), np.array([y / 6. + s]), s + 2, 2)[0] * .3; t.ponto(x, y, '#%02x%02x%02x' % tuple(int(q) for q in rampa(*r)[int(np.clip(np.round(v * (len(r) - 1)), 0, len(r) - 1))]))


PEDRA = ('#141a4a', '#28327a', '#4a58a8', '#7c8cd4', '#b4c4f4')
LACA = ('#2a0a24', '#5a1234', '#94203e', '#d04a4a', '#ff9a7a')
BASALTO = ('#0e0716', '#20101f', '#3a1c32', '#5e2f46', '#8a4e5c')


def lanterna_pedra():
    t = tela(40, 66); bloco(t, 12, 58, 27, 65, PEDRA, 1); bloco(t, 16, 38, 23, 58, PEDRA, 2); bloco(t, 10, 33, 29, 38, PEDRA, 3); bloco(t, 12, 20, 27, 33, PEDRA, 4); t.caixa(15, 23, 24, 31, '#ffb648'); t.caixa(17, 24, 22, 30, '#ffe39a'); t.caixa(19, 23, 20, 31, '#5a3a3a'); t.faixa(15, 24, 27, '#5a3a3a')
    for j in range(9): bloco(t, 19 - j * 2 - (j > 6), 11 + j, 20 + j * 2 + (j > 6), 11 + j, PEDRA, 5)
    bloco(t, 17, 6, 22, 11, PEDRA, 6); t.brilho(20, 27, 15, '#ff9a3a', .5); return neva(fora(t), 4, 3, False)


def jizo():
    """Estátua de pedra com babador vermelho e gorro de neve."""
    W, H = 30, 46; u, v = grade(W, H); cab = (u / .62) ** 2 + ((v + .52) / .42) ** 2; cor2 = (u / (.62 + .30 * suave(-.1, 1, v))) ** 6 + ((v - .46) / .56) ** 4; z = np.maximum(np.sqrt(np.clip(1 - cab, 0, 1)) * 11, np.sqrt(np.clip(1 - cor2, 0, 1)) * 9); d = (cab < 1) | (cor2 < 1); s = luz(z, d, amb=.18); C = tom(rampa(*PEDRA, '#e4ecff'), s, .8); bab = d & (v > -.12) & (v < .34 - u * u * .5) & (np.abs(u) < .74); C[bab] = tom(rampa('#5a0a20', '#a01c34', '#e03c48', '#ff8a7a'), s, .7)[bab]
    for x in (-.24, .24): m = (np.abs(u - x) < .16) & (np.abs(v + .50 - .05 * np.cos((u - x) * 9)) < .024); C[m & d] = cor('#1a1c44')
    C[d & (np.abs(u) < .10) & (np.abs(v + .30) < .022)] = cor('#4a2a4a'); C[d & (np.abs(v - .52) < .05) & (np.abs(u) < .3)] = cor('#a4b4ec'); return neva(fecha(C, d), 3, 5, False)


def pinheiro_neve(h, s): p = pinheiro(h // 2, s).repeat(2, 0).repeat(2, 1); return fecha(p[..., :3], p[..., 3] > 0, '#070b28')


def bigorna():
    t = tela(56, 40); T = ('#1a0e1e', '#36202e', '#5c3a40', '#8a5c50'); bloco(t, 15, 24, 41, 39, T, 1); [t.faixa(15, 41, y, '#140a18') for y in (29, 35)]; F = ('#12101e', '#2c2a42', '#58567a', '#9a98c0', '#e8e6ff'); bloco(t, 21, 17, 36, 24, F, 2); bloco(t, 12, 8, 44, 16, F, 3)
    for j in range(8): t.faixa(3 + j * 1.3, 12, 8 + j * .9, F[3 if j < 2 else 1])
    t.faixa(5, 44, 8, F[4]); t.caixa(24, 5, 36, 7, '#ff7a22'); t.faixa(24, 36, 5, '#ffe08a'); t.brilho(30, 6, 14, '#ff7a22', .7); return fora(t)


def tacho():
    """Tacho de metal derretido num tripé."""
    t = tela(66, 70); F = ('#140a18', '#2a1a2a', '#4e3444', '#7e5a62', '#c89a8a')
    for x0, x1 in ((8, 26), (58, 40)):
        for k in range(66): x = x0 + (x1 - x0) * (1 - k / 66); t.caixa(x, 2 + k, x + 2, 2 + k, F[1]); t.ponto(x, 2 + k, F[3])
    t.caixa(24, 0, 44, 3, F[2]); [t.ponto(33 + i % 2, 4 + i, F[4 if i % 3 == 0 else 2]) for i in range(16)]
    for j in range(26):
        m = 21 * (1 - (max(0, j - 4) / 22) ** 2.4) ** .5
        for x in range(int(33 - m), int(33 + m) + 1): v = 3.2 - ((x - 33) / m + .4) ** 2 * 2.1 - j * .035; t.ponto(x, 24 + j, F[int(np.clip(v, 0, 4))])
    for j in range(5): m = 20 * (1 - ((j - 2) / 2.9) ** 2) ** .5; t.faixa(33 - m, 33 + m, 22 + j, ('#ffb43c', '#fff0b0', '#ffe08a', '#ffb43c', '#f0601e')[j])
    for x, l in ((20, 9), (30, 15), (43, 7)): t.caixa(x, 26, x + 1, 26 + l, '#ff9a30'); t.ponto(x, 27 + l, '#ffe08a')
    t.brilho(33, 26, 28, '#ff7a22', .55); return fora(t)


def varal():
    t = tela(86, 72); T = ('#1c0e18', '#3e2028', '#6e3a3c', '#a05c4c')
    for x in (6, 78): bloco(t, x - 2, 6, x + 2, 71, T, x)
    bloco(t, 0, 4, 85, 8, T, 3); o = fora(t)
    for i, x in enumerate((24, 43, 62)):
        m = (omote(19, 25, 1, detalhe=False), omote(20, 25, 3, detalhe=False), omote(19, 25, 2, ('#4a1008', '#8a2a14', '#d0682a', '#f2b04a', '#ffe49a', '#fffbe0'), False))[i]; h, w = m.shape[:2]; y0, x0 = 18 - (h - 27), x - w // 2; a = m[..., 3] > 0; o[8:y0 + 6 if y0 + 6 > 8 else 9, x] = np.append(cor('#d8b48a'), 255); o[y0:y0 + h, x0:x0 + w][a] = m[a]
    return o


def forno_peca():
    t = tijolo(84, 122, 7); return fecha(t[..., :3], t[..., 3] > 0)


def pilar(quebrado):
    t = tela(40, 176); OU = ('#7a4a2a', '#d89a4a', '#ffe6a0'); g = np.random.default_rng(3); topo = 62 if quebrado else 0
    for y in range(topo, 168):
        for q in range(-10, 11):
            if quebrado and y < topo + abs((q * 7 + 3) % 11) - 1: continue
            u = q / 10; v = 3.1 - (u + .35) ** 2 * 2.5 + (.6 if (y * 3 + q) % 19 == 0 else 0) + g.uniform(-.25, .25); c = LACA[int(np.clip(v, 0, 4))]; c = OU[2 if -8 < q < -3 else 1 if q < 5 else 0] if y > 160 or 18 <= y <= 24 or 70 <= y <= 72 else c; t.ponto(20 + q, y, c)
    bloco(t, 4, 167, 35, 175, ('#160a2e', '#34206a', '#6a48b0', '#a884ec', '#e4d4ff'), 2)
    if quebrado:
        for k in range(7): x, y = int(g.integers(4, 34)), int(g.integers(18, 56)); s = int(g.integers(2, 6)); bloco(t, x, y, x + s, y + s, LACA, k)
    return fora(t)


def lanterna_fria():
    t = tela(34, 74); OU = ('#3a1c5a', '#6a3a96', '#a874d8', '#e0c0ff'); bloco(t, 8, 68, 25, 73, OU, 1); bloco(t, 15, 30, 18, 68, OU, 2)
    for j, r in enumerate((4, 7, 9, 10, 11, 11, 11, 11, 11, 11, 11, 10, 9, 7, 4)):
        for q in range(-r, r + 1): t.ponto(16 + q, 12 + j, ('#c03aa8', '#ff8ae0', '#ffd0f4', '#ffffff')[int(np.clip(3.4 - abs(q) * .32 - abs(j - 7) * .22, 0, 3))] if (j % 4 or abs(q) > r - 2) else '#d85ac0')
    bloco(t, 11, 9, 21, 12, OU, 3); bloco(t, 11, 27, 21, 30, OU, 4); t.caixa(15, 2, 17, 9, '#a874d8'); return fora(t)


def espelho_pe():
    """Espelho de corpo inteiro, moldura de laca."""
    W, H = 50, 84; u, v = grade(W, H); y = v + .10; o = (u / .92) ** 2 + (y / .86) ** 2; i = (u / .72) ** 2 + (y / .74) ** 2; d = o < 1; s = luz(np.sqrt(np.clip(1 - o, 0, 1)) * 6 - np.where(i < 1, 3, 0), d, amb=.25); C = tom(rampa(*LACA), s, .8); X, Y = np.meshgrid(np.arange(W), np.arange(H)); m = i < 1; C[m] = tom(rampa('#1a0e40', '#38247c', '#6a58c0', '#aeb0f4', '#eef0ff'), np.clip(.45 - v * .3 + .4 * (np.mod(X + Y * .8, 34) < 5) + .15 * np.sin(Y * .2), 0, 1), .9)[m]; C[d & (np.abs(i - 1.05) < .07)] = cor('#ffd27c'); t = fecha(C, d); O = np.zeros((H + 2, W + 2, 4)); O[:] = t
    for y2 in range(H - 8, H + 1):
        for x in range(W // 2 - 14, W // 2 + 15): O[y2, x] = np.append(cor(LACA[3] if y2 == H - 8 else LACA[1 if x < W // 2 + 6 else 0]), 255)
    return O


def chao(tipo):
    im, ax, ay = peca('t_wall'); L = lum(im); H, W = L.shape; a = im[..., 3] > 0; g = np.random.default_rng(4); o = im.copy()
    if tipo == 'n':
        o[a, :3] = tom(rampa('#0b1036', '#16205e', '#2a3a92', '#4d64c6', '#86a2ee', '#c4d8ff'), np.clip(L * 1.35, 0, 1), .8)[a]; n = 7 + 2.2 * np.sin(np.arange(W) / W * 2 * np.pi * 5) + 1.6 * np.sin(np.arange(W) / W * 2 * np.pi * 17 + 1)
        for x in range(W):
            k = int(n[x] + (g.random() < .3)); b = int(2.4 + 2 * np.sin(x / W * 2 * np.pi * 3 + 2) * .5)
            for y in range(b, b + k + 3): q = (y - b) / (k + 2); o[y, x] = np.append(cor('#ffffff' if q < .28 else '#e4f0ff' if q < .55 else '#aac6fa' if q < .82 else '#6c8ae0'), 255)
            o[:b, x, 3] = 0
    elif tipo == 'f':
        o[a, :3] = tom(rampa('#0a0510', '#1a0c1a', '#321826', '#542a36', '#824848', '#c07a5c'), np.clip(L * 1.32 - .02, 0, 1), .8)[a]; X, Y = np.meshgrid(np.arange(W), np.arange(H)); fenda = a & (L < .150) & (Y > 14); k = np.clip((fractal(X / W * 12, Y / 22, 5, 3, px=12) + .25) * 1.8, 0, 1); q = fenda & (k > bayer(H, W) + .22); o[q, :3] = tom(rampa('#a81e1a', '#f0561e', '#ffa436', '#ffe08a'), k, .9)[q]
        for x in range(W): (g.random() < .10) and a[4:7, x].any() and o.__setitem__((int(np.argmax(a[:, x])), x), np.append(cor('#ffb347'), 255))
    else:
        o[a, :3] = tom(rampa('#0c0620', '#1e0e40', '#3c2072', '#6a44aa', '#a484dc', '#e4d2ff', '#ffffff'), np.clip(L * 1.45, 0, 1), .8)[a]; X, Y = np.meshgrid(np.arange(W), np.arange(H)); v = np.abs(fractal(X / W * 5, Y / 30, 15, 2, px=5)); q = a & (v < .010) & (Y > 5) & (Y < 40); o[q, :3] = cor('#ffd27c')
        q = a & (L < .13) & (Y > 26); o[q, :3] = cor('#d83ab0') * .35 + o[q, :3] * .65
    return o, ax, ay


def frente(tipo):
    """Tufos do primeiro plano."""
    im, ax, ay = peca('grass3'); im = im[:20]; L = lum(im); a = im[..., 3] > 0; r = {'n': ('#2c3c94', '#6c8ae0', '#b8d2ff', '#f4faff', '#ffffff'), 'f': ('#12081a', '#2a1222', '#5a2430', '#c8481e', '#ffb043'), 'v': ('#240e4c', '#5a2c9c', '#a05ae0', '#e89af4', '#fff0ff')}[tipo]; o = im.copy(); o[a, :3] = tom(rampa(*r), np.clip(L * (1.75 if tipo == 'n' else 1.12 if tipo == 'f' else 1.3) - .05, 0, 1), .8)[a]; return o


def tudo():
    guarda('b_omote1', omote(104, 138, 1)); guarda('b_omote2', omote(104, 138, 2)); guarda('b_omote3', omote(108, 138, 3)); guarda('b_mao', mao_aberta()); guarda('b_punho', punho()); guarda('b_dedo', dedo())
    guarda('b_daruma', daruma(126, 122)); guarda('m_daruma', daruma(38, 38, False)); guarda('m_coelho', coelho()); guarda('m_espelho', espelho()); guarda('m_mask_w', omote(34, 44, 1, detalhe=False)); guarda('m_mask_r', omote(38, 44, 3, detalhe=False))
    for k in ('house1', 'house2', 'torii', 'banner', 'lantern', 'crate1', 'crate2', 'fence', 'bench', 't_rocks', 't_sign'): im, ax, ay = peca(k); guarda('n_' + k, neva(im, 3, len(k)))
    guarda('n_pinho1', pinheiro_neve(134, 4)); guarda('n_pinho2', pinheiro_neve(98, 9)); guarda('n_pedra', lanterna_pedra()); guarda('n_jizo', jizo())
    V = ('#b8261a', '#f0601e', '#ffb43c', '#fff0b0'); R = ('#0c0614', '#200e1c', '#421a2c', '#6e2c38', '#a4524a', '#e89a70')
    for k, b in (('house1', 0), ('house2', 0), ('torii', 0), ('banner', 0), ('lantern', 0), ('crate1', .3), ('crate2', .3), ('fence', .3), ('bench', 0), ('t_rocks', 0), ('t_sign', .3)): guarda('f_' + k, repinta(peca(k)[0], R, 1.5, 0, V, b))
    guarda('f_forno', forno_peca()); guarda('f_bigorna', bigorna()); guarda('f_tacho', tacho()); guarda('f_varal', varal())
    R = ('#0c0620', '#200e44', '#42247c', '#7a52bc', '#b894ec', '#f2e4ff'); V = ('#8a1c7a', '#e04ac0', '#ffa8ec', '#ffffff')
    for k, b in (('house1', 0), ('house2', 0), ('torii', 0), ('banner', 0), ('lantern', 0), ('crate1', 0), ('crate2', 0), ('fence', 0), ('bench', 0), ('t_rocks', 0), ('t_sign', 0), ('sakura', 0)): guarda('v_' + k, repinta(peca(k)[0], R, 1.5 if k != 'sakura' else 1.05, 0, V, b))
    guarda('v_pilar1', pilar(False)); guarda('v_pilar2', pilar(True)); guarda('v_fria', lanterna_fria()); guarda('v_espelho', espelho_pe()); r = omote(70, 92, 1, ('#1a0e38', '#40286c', '#7656a8', '#b094d8', '#e2d2f8', '#ffffff'), False); guarda('v_rosto', r[:-12], ay=None)
    for t in 'nfv': im, ax, ay = chao(t); PECAS[t + '_wall'] = (np.clip(im, 0, 255).astype(np.uint8), ax, ay); f = frente(t); PECAS[t + '_moita'] = (np.clip(f, 0, 255).astype(np.uint8), f.shape[1] // 2, f.shape[0])


def empacota(largura=1024):
    L = sorted(PECAS.items(), key=lambda q: -q[1][0].shape[0]); x = y = 1; rh = 0; pos = {}
    for n, (im, ax, ay) in L:
        h, w = im.shape[:2]
        if x + w + 1 > largura: x = 1; y += rh + 1; rh = 0
        pos[n] = (x, y); x += w + 1; rh = max(rh, h)
    o = np.zeros((y + rh + 1, largura, 4), np.uint8); META = {}
    for n, (im, ax, ay) in L: x, y = pos[n]; h, w = im.shape[:2]; o[y:y + h, x:x + w] = im; META[n] = [x, y, w, h, ax, ay]
    Image.fromarray(o).save(A / 'atlas4.png', optimize=True); (A / 'atlas4.js').write_text('window.ATLAS4_META=' + json.dumps(META, separators=(',', ':')) + ';\n'); print('atlas4', o.shape[1::-1], len(META), 'peças', (A / 'atlas4.png').stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    tudo(); empacota(); prova = sys.argv[1] if len(sys.argv) > 1 else None
    if prova:
        k = 2; W = 1560; x = y = 8; rh = 0; o = Image.new('RGBA', (W, 4000), (44, 38, 84, 255))
        for n, (im, ax, ay) in PECAS.items():
            p = Image.fromarray(im); p = p.resize((p.width * k, p.height * k), 0)
            if x + p.width > W: x = 8; y += rh + 10; rh = 0
            o.alpha_composite(p, (x, y)); x += p.width + 12; rh = max(rh, p.height)
        o.crop((0, 0, W, y + rh + 8)).save(prova); print(prova, y + rh)
