"""Pinta a Torre do Véu (arte original, gerada por código): o céu vertical que passa por fora, as cinco alas
por dentro, os pisos, os ícones de portas, prêmios, relíquias e maldições e os personagens dos encontros.

Uso: python3 tools/torre.py [ceu|alas|pecas|nome da ala ...] [--prova=arquivo.png]
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from cenarios import BAYER, cor, rampa, tom, suave, fractal, linha, pinheiro, pagode, nuvens, lua, ceu, estrelas, salva, Tela, limpa_isolados

A = Path(__file__).resolve().parents[1] / 'assets'
HX = lambda c: '#%02x%02x%02x' % tuple(int(np.clip(q, 0, 255)) for q in c)


def bayer(H, W): return np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]


# ------------------------------------------------------------ o céu por fora: vila embaixo, Véu no alto
def ceu_torre():
    W, H = 480, 800
    t = ceu(W, H, ('#06030f', '#0b0622', '#120a38', '#180f50', '#1d1866', '#27267c', '#393690', '#5a43a0', '#8450a4', '#b45f9c', '#de7888', '#f89c72', '#ffc47a'), 748, 1.0, 1.12)
    yy, xx = np.mgrid[0:H, 0:W].astype(float); b = bayer(H, W) + .47; g = np.random.default_rng(12)
    # via láctea e estrelas nos andares altos
    n = fractal(xx / W * 8 + .5 * fractal(xx / W * 5, yy / 70, 3, 3, px=5), yy / 64, 55, 5, px=8); faixa = np.exp(-((yy - 205 - 34 * np.sin(xx / W * 2 * np.pi + 1)) / 78) ** 2); v = np.clip(.36 + n * .95, 0, 1) * faixa; neb = v > .28
    C = tom(rampa('#1a1258', '#2c1c7a', '#4b2f9e', '#7a4cc0', '#b488e0'), np.clip((v - .28) * 1.8, 0, 1), 1.0); t.p[neb] = C[neb]
    estrelas(t, 420, 400, 5, ('#ffffff', '#cfd8ff', '#ffc8f0', '#9aa4ff'))
    # astro no topo, atrás do Véu
    lua(t, 336, 92, 40, ('#8a5ac0', '#c08ae0', '#ecc4f4', '#fff0ff', '#ffffff'), 7, '#c070ff')
    dob = xx / W * 2 * np.pi; on = 1.9 * np.sin(dob * 6 + yy * .014) + 1.2 * np.sin(dob * 15 + 1 + yy * .02) + .7 * np.sin(dob * 34 + yy * .03); lv = np.cos(on * 1.35 + yy * .006)
    fim = 118 + linha(W, 31, (1, 2, 3, 5)) * 58 + linha(W, 6, (13, 29, 47)) * 16; k = np.clip((fim[None, :] - yy) / 60, 0, 1); furo = fractal(xx / W * 10, yy / 30, 77, 3, px=10) > .47; ver = (k * .80 > b) & ~furo
    V = tom(rampa('#2a1258', '#44248a', '#6a3fbc', '#9a70e4', '#ccaef8', '#f4eaff'), np.clip(.44 + lv * .34 + (1 - yy / 170) * .14, 0, 1), .9); t.p[ver] = V[ver] * .80 + t.p[ver] * .20
    for i in range(5):  # estrelas cadentes
        x, y, l = int(g.integers(0, W)), int(g.integers(170, 330)), int(g.integers(10, 22))
        for q in range(l): t.ponto(x + q * 1.6, y + q * .7, '#ffffff' if q > l - 4 else '#b8c4ff' if q > l * .4 else '#6a70d0')
    # mar de nuvens no meio da subida, claro por cima
    nuvens(t, 41, ('#2c2a86', '#403a9e', '#5f55bc', '#8a78d8', '#c0a8ee', '#f2dcfa'), 330, 520, .02, 5, 13, (-2, -5))
    nuvens(t, 52, ('#4a3a9c', '#6a4cae', '#9464c0', '#c684cc', '#f0acd2', '#ffe0e4'), 452, 588, .10, 6, 16, (-2, -5))
    # a montanha: o cume passa pela janela por volta do oitavo andar
    cx, topo, pe = 116, 566, 752
    for y in range(topo, pe):
        u = (y - topo) / (pe - topo); m = 9 + 150 * u ** 1.32
        for x in range(int(cx - m), int(cx + m) + 1):
            q = (x - cx) / m; r = fractal(np.array([x / 13.]), np.array([y / 19.]), 8, 4)[0]; neve = u < .30 + .16 * r + .05 * np.sin(x * .9); lado = .62 - q * .5 + r * .5
            c = (('#5a58b8', '#8d8ae0', '#c8c4fa', '#fff4fc') if neve else ('#2c2468', '#3f2f7e', '#5b3f94', '#7a50a4'))[int(np.clip(lado * 4 + BAYER[y % 4, x % 4], 0, 3))]; f = suave(.35, 1.05, u) * .62; t.p[y, x % W] = cor(c) * (1 - f) + t.p[y, x % W] * f
    for f, (y0, amp, s, c) in enumerate(((724, 15, 3, '#6a478f'), (738, 13, 9, '#4d3479'), (752, 11, 15, '#36255f'))):  # serras
        l = y0 + linha(W, s, (2, 3, 5, 9, 17)) * amp
        for x in range(W):
            for y in range(int(l[x]), H): t.p[y, x] = cor(c) * (1 - .10 * ((y - l[x]) / 40)) + (np.array([12, 6, 8]) if y - l[x] < 1.2 else 0)
    # bosque e vila: telhados com janelas acesas
    chao = 772 + linha(W, 21, (1, 2, 4)) * 5
    for i in range(64): x = int(g.integers(0, W)); t.cola(pinheiro(int(g.integers(15, 34)), 300 + i, False, ('#1c1440', '#261a50', '#342362', '#4a2f78')), x, chao[x] + 2)
    for x in range(W):
        for y in range(int(chao[x]), H): t.p[y, x] = cor(('#1a1236', '#221742', '#2e1d50')[int(np.clip(2 - (y - chao[x]) / 9 + BAYER[y % 4, x % 4], 0, 2))])
    for x, l, a in ((34, 14, 1), (78, 17, 2), (146, 15, 1), (196, 20, 3), (238, 13, 1), (292, 16, 2), (352, 15, 1), (398, 21, 3), (446, 14, 1)):
        t.cola(pagode(l, a, x, False, ('#150d30', '#241648', '#3a2464', '#5a3888'), parede=('#1a0f2a', '#341a38', '#5a2c3c'), alto=8, passo=8), x, chao[x] + 6); t.brilho(x, chao[x] - 1, 20, '#ff9a4a', .42)
    for i in range(26):  # lanternas que sobem da vila
        x, y = int(g.integers(0, W)), int(600 + 170 * g.random() ** .8); r = 1 if y < 690 else 2
        for j in range(-r, r + 1): t.faixa(x - max(0, r - abs(j) // 2) + (r > 1), x + max(0, r - abs(j) // 2) - (r > 1), y + j, '#fff0b0' if j == 0 else '#ffb04a' if j < r else '#e0602a')
        t.brilho(x, y, 7 if r > 1 else 4, '#ff9a40', .5)
    for i in range(14):  # bando de pássaros
        x, y = 262 + (i * 17) % 90 + (i // 5) * 8, 628 + (i * 11) % 34
        for q, w in ((-2, -1), (-1, 0), (0, 1), (1, 0), (2, -1)): t.ponto(x + q, y + w, '#3a2466')
    t.p = limpa_isolados(t.p); salva('torre_ceu', t.p, 96)


# ------------------------------------------------------------ peças de carpintaria
def cx(r, v): return r[int(np.clip(np.round(v * (len(r) - 1)), 0, len(r) - 1))]


def coluna(t, x, L, y0, y1, r, s=0, veio=.10):
    """Pilar redondo com veio vertical, luz vinda da esquerda."""
    for q in range(-L, L + 1):
        u = q / (L + .5); base = .74 - (u + .38) ** 2 * .72 - (.16 if q == L else 0)
        for y in range(y0, y1 + 1): t.ponto(x + q, y, cx(r, base + veio * np.sin(q * 2.3 + s + .9 * np.sin(y * .045 + s)) + BAYER[y % 4, (x + q) % 4] * .13))


def viga(t, x0, x1, y0, y1, r, s=0):
    for y in range(y0, y1 + 1):
        k = (y - y0) / max(1, y1 - y0); base = .80 if y == y0 else .20 if y == y1 else .58 - k * .28
        for x in range(x0, x1 + 1): t.ponto(x, y, cx(r, base + .07 * np.sin(y * 2.1 + s + .8 * np.sin(x * .05 + s)) + BAYER[y % 4, x % 4] * .12))


def tabuas(t, x0, x1, y0, y1, r, larg=9, s=0, base=.42):
    g = np.random.default_rng(s + x0 * 7); d = [g.uniform(-.10, .10) for _ in range(40)]
    for x in range(x0, x1 + 1):
        k = (x - x0) // larg; j = (x - x0) % larg
        for y in range(y0, y1 + 1): t.ponto(x, y, cx(r, base + d[k % 40] - (.24 if j == 0 else -.12 if j == 1 else 0) - (y - y0) / max(1, y1 - y0) * .16 + .06 * np.sin(y * .22 + k * 3 + np.sin(x * .8)) + BAYER[y % 4, x % 4] * .13))


def lanterna(t, x, y, w, h, c=('#7a1a14', '#c83a1c', '#ff7a2a', '#ffb84a', '#fff0b0'), fio=8, brilho='#ff8a3a', r=24):
    for j in range(fio): t.ponto(x, y - j, '#1a0a12')
    t.faixa(x - w // 2 + 1, x + w // 2 - 1, y, '#1a0a12'); t.faixa(x - w // 2 + 1, x + w // 2 - 1, y + h, '#1a0a12')
    for j in range(1, h):
        m = w * (.5 + .5 * np.sin(np.pi * j / h) ** .6) * .62
        for q in range(-int(m), int(m) + 1): v = 1 - (q / (m + .6)) ** 2 * .75 - (.20 if j % 3 == 0 else 0) - abs(j / h - .55) * .5; t.ponto(x + q, y + j, cx(c, v))
    t.ponto(x, y + h + 1, '#e0a850'); t.ponto(x, y + h + 2, '#c83a1c'); t.ponto(x, y + h + 3, '#c83a1c'); t.brilho(x, y + h // 2, r, brilho, .55)


def abre(t, dentro):
    """Recorta uma abertura: por ela se vê o céu."""
    t.a[dentro] = 0


def painel(t, x0, x1, y0, y1, tema, s=0):
    """Folha de ouro pintada: pinheiro, garça ou ondas."""
    O = ('#5a3418', '#8a5a26', '#b88436', '#d8a84e', '#f0cc7a'); g = np.random.default_rng(s); W, H = x1 - x0, y1 - y0
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): q = ((x - x0) // 11 + (y - y0) // 11) % 2; j = (x - x0) % 11 == 0 or (y - y0) % 11 == 0; t.ponto(x, y, cx(O, .50 + q * .07 - (.12 if j else 0) - (y - y0) / H * .22 + BAYER[y % 4, x % 4] * .16))
    esc, cl = '#1c1a20', '#2e4a3a'
    if tema == 0:  # pinheiro com sol
        for j in range(-9, 10):
            for i in range(-9, 10): (i * i + j * j < 78) and t.ponto(x0 + W * .74 + i, y0 + H * .34 + j, '#c8362a' if i + j < 5 else '#9c2428')
        x, y = x0 + W * .12, y1
        for k in range(46): x += .62 + .5 * np.sin(k * .3); y -= .95; t.caixa(x - 1.6 + k * .02, y, x + 1.2 - k * .02, y, '#3a2420'); (k % 2) and t.ponto(x - 1.5, y, '#6a4030')
        for (px, py, l) in ((.20, .62, 9), (.42, .46, 12), (.60, .60, 10), (.30, .28, 10), (.56, .20, 11), (.78, .74, 9)):
            for j in range(5):
                m = l * np.sqrt(1 - (j / 5) ** 2)
                for i in range(int(-m), int(m) + 1): t.ponto(x0 + W * px + i, y0 + H * py - j, cl if (i * 3 + j * 5) % 4 else '#4a7850' if j > 2 else esc)
    elif tema == 1:  # garça voando
        X, Y = x0 + W * .52, y0 + H * .46
        for k in range(26):
            l = 5.5 * np.sin(np.pi * min(1, k / 25 * 1.05)) + .8
            for j in range(int(l)): t.ponto(X - 4 - k * .72, Y - k * .52 + j, '#fffaf0' if j < l * .55 else '#c8c0c8' if j < l - 1 else esc); t.ponto(X + 3 + k * .62, Y - k * .60 + j, '#f4ecec' if j < l * .55 else '#b8b0c0' if j < l - 1 else esc)
        for k in range(24): t.caixa(X - 6 + k * .9, Y + 3 - k * .16, X - 6 + k * .9, Y + 6 - k * .16 + (k < 14), '#fffaf0' if k < 20 else '#c8362a')
        for k in range(12): t.ponto(X - 7 - k, Y + 7 + k * .3, esc); t.ponto(X - 7 - k, Y + 9 + k * .2, esc)
        t.faixa(X + 15, X + 20, Y - 1, esc)
    else:  # ondas
        for f in range(5):
            y = y0 + H * (.42 + f * .13)
            for x in range(x0, x1 + 1):
                a = np.sin((x - x0) * .30 + f * 1.9); h = y - a * 3.6
                for j in range(int(H * .16)): (h + j <= y1) and t.ponto(x, h + j, '#fff4e0' if j == 0 else '#8ab8d8' if j == 1 else ('#24407a', '#2e5290', '#3c68a8')[(j // 2 + f) % 3])
        for j in range(-6, 7):
            for i in range(-6, 7): (i * i + j * j < 36) and (i - 3) ** 2 + (j + 2) ** 2 > 26 and t.ponto(x0 + W * .3 + i, y0 + H * .2 + j, '#fffaf0')
    for x in range(x0, x1 + 1): t.ponto(x, y0, '#2a1014'); t.ponto(x, y1, '#2a1014')
    for y in range(y0, y1 + 1): t.ponto(x0, y, '#2a1014'); t.ponto(x1, y, '#2a1014')


V, P = 75, 150  # largura do vão e do par janela + porta, em meia resolução
CHAO = 159


def ala_lampioes():
    W, H = 450, 166; t = Tela(W, H); M = ('#12070f', '#241019', '#3c1a22', '#5a2a2c', '#7e4038', '#a8604a'); E = ('#0d050b', '#1b0b13', '#2c131a', '#441f24', '#5e2e2e')
    for b in range(3):
        x0 = b * P
        # janela: abertura larga com meia folha de papel, treliça em cima e guarda-corpo
        tabuas(t, x0, x0 + V - 1, 0, H - 1, E, 9, b)
        viga(t, x0, x0 + V - 1, 122, 126, M, b); viga(t, x0, x0 + V - 1, 25, 29, M, b + 2)
        for y in range(13, 25):  # treliça vazada
            for x in range(x0 + 5, x0 + V - 5): (not ((x + y) % 8 < 2 or (x - y) % 8 < 2)) and t.a.__setitem__((y, x), 0)
        abre(t, (slice(30, 122), slice(x0 + 6, x0 + V - 6)))
        lado = x0 + 6 if b % 2 == 0 else x0 + V - 26
        for y in range(30, 122):
            for x in range(lado, lado + 20): j = (x - lado) % 10 == 0 or (y - 30) % 15 == 0 or x == lado + 19; t.ponto(x, y, M[3 if x == lado else 2] if j else cx(('#9a5a3c', '#c88a54', '#e8b878', '#f8dca0'), .75 - (y - 30) / 92 * .55 + BAYER[y % 4, x % 4] * .2))
        for q in range(x0 + 6, x0 + V - 6, 8): t.caixa(q, 109, q + 1, 121, M[2]); t.ponto(q, 110, M[4])
        viga(t, x0 + 6, x0 + V - 7, 105, 108, M, 4)
        for q in ((20, 58) if b % 2 else (40, 60)): lanterna(t, x0 + q, 36, 10, 14)
        # porta: painel pintado acima do lugar da porta
        x1 = x0 + V; tabuas(t, x1, x1 + V - 1, 0, H - 1, E, 9, b + 9); viga(t, x1, x1 + V - 1, 25, 29, M, b + 5); painel(t, x1 + 9, x1 + V - 10, 34, 84, b, b)
        for q in range(x1 + 6, x1 + V - 4, 9): t.caixa(q, 13, q + 4, 24, E[1]); t.caixa(q + 1, 14, q + 3, 23, '#c86a34'); t.caixa(q + 1, 16, q + 3, 20, '#f0a050')
    viga(t, 0, W - 1, 0, 12, M, 1)
    for x in range(4, W, 15): t.caixa(x, 9, x + 5, 14, E[1]); t.caixa(x + 1, 9, x + 4, 13, M[3]); t.faixa(x + 1, x + 4, 9, M[5])
    for i in range(6):
        x = i * V; coluna(t, x, 5, 0, CHAO, M, i); viga(t, x - 7, x + 7, 27, 31, M, 2)
        for y in (33, 116): t.caixa(x - 5, y, x + 5, y + 3, '#6a4420'); t.faixa(x - 5, x + 2, y, '#e0a850'); t.ponto(x - 2, y + 2, '#ffe0a0')
        t.caixa(x - 7, CHAO - 8, x + 7, CHAO, '#241a2c'); t.faixa(x - 7, x + 7, CHAO - 8, '#5a4a68'); t.faixa(x - 7, x + 7, CHAO, '#0d050b')
    t.caixa(0, CHAO + 1, W - 1, H - 1, '#12070f'); salva('torre_lampioes', t.imagem(), 128)


def folhas(t, x, y, n, r, c, s, larg=1.0):
    """Tufo de folhas: manchas pequenas, claras em cima."""
    g = np.random.default_rng(s)
    for _ in range(n):
        a, q = g.uniform(0, 7), r * g.random() ** .6; u, v = np.cos(a) * q * larg, np.sin(a) * q; k = .62 - v / r * .42 - u / (r * larg) * .16 + g.uniform(-.18, .18)
        t.ponto(x + u, y + v, cx(c, k)); t.ponto(x + u + 1, y + v, cx(c, k - .12)); (g.random() < .5) and t.ponto(x + u, y + v + 1, cx(c, k - .3))


def ala_jardim():
    W, H = 450, 166; t = Tela(W, H); M = ('#0d0f12', '#1b1d1c', '#2e3027', '#4a4a34', '#6e6c48', '#9c9864'); R = ('#0e181c', '#152526', '#1f3632', '#2f4c42', '#456656', '#67876a'); F = ('#10281e', '#1c4428', '#2e6632', '#4c8c3c', '#82b852', '#c2e07a'); yy, xx = np.mgrid[0:H, 0:W].astype(float)
    man = fractal(xx / W * 24, yy / 20, 6, 4, px=24)
    for b in range(3):
        x0 = b * P; cxj, cyj, RJ = x0 + 37, 73, 32
        for x in range(x0, x0 + P):  # reboco esverdeado, manchado de umidade
            for y in range(H): t.ponto(x, y, cx(R, .50 - (y - 60) / 260 + man[y, x] * .34 + BAYER[y % 4, x % 4] * .13))
        d = np.hypot(xx - cxj, yy - cyj); abre(t, d < RJ)
        for y in range(cyj - RJ - 4, cyj + RJ + 5):  # aro de madeira da janela redonda
            for x in range(cxj - RJ - 4, cxj + RJ + 5):
                q = d[y, x]
                if RJ <= q < RJ + 4: a = np.arctan2(y - cyj, x - cxj); t.ponto(x, y, cx(M, .52 + .34 * np.cos(a + 2.3) - (.22 if q > RJ + 3 else 0) + (.12 if q < RJ + 1 else 0)))
        # galho que atravessa a janela
        x, y = cxj - RJ, cyj - 13 + b * 4
        for k in range(48): x += 1; y += .20 + .55 * np.sin(k * .22 + b * 2); t.caixa(x, y - 1.6 + k * .02, x, y + 1.2 - k * .025, '#2a1a1c'); (k % 3 == 0) and t.ponto(x, y - 1.6, '#5a3a34'); (k % 7 == 3) and folhas(t, x, y - 5 - (k % 2) * 3, 20, 5, ('#5a1a4a', '#983a72', '#d46a9c', '#f8a4c0', '#ffe0ea') if b != 1 else F, b * 50 + k, 1.4)
        for x, n in ((x0 + 8, 46), (x0 + 64, 60), (x0 + 24, 30)): folhas(t, x, CHAO - 5, n, 9, F, x, 1.5)
        for x, r in ((x0 + 16, 7), (x0 + 55, 9)):  # pedras com musgo
            for j in range(-r, 1):
                for i in range(-r - 3, r + 4):
                    e = (i / (r + 3.)) ** 2 + (j / r) ** 2
                    if e < 1: t.ponto(x + i, CHAO + j, cx(('#14161e', '#262a34', '#3e4450', '#5e6670', '#8a9294'), .62 - i / r * .3 + -j / r * .2 + BAYER[(CHAO + j) % 4, (x + i) % 4] * .2) if j > -r * .55 else cx(F, .5 - i / r * .3))
        # sobre a porta: treliça de bambu com glicínias, vazada para o céu
        x1 = x0 + V; abre(t, (slice(30, 96), slice(x1 + 6, x1 + V - 6)))
        for q in range(x1 + 6, x1 + V - 5, 12): t.caixa(q, 28, q + 1, 96, '#4a4a34'); t.ponto(q, 40, '#9c9864'); t.ponto(q, 70, '#9c9864')
        viga(t, x1 + 5, x1 + V - 6, 94, 98, M, b); viga(t, x1 + 5, x1 + V - 6, 30, 32, M, b); g = np.random.default_rng(b + 40)
        for q in range(x1 + 7, x1 + V - 6, 5):
            l = int(g.integers(14, 46))
            for j in range(l):
                m = 2.6 * (1 - j / l) ** .7 + .4
                for i in range(int(-m), int(m) + 1): v = .72 - i * .13 - j / l * .30 + g.uniform(-.2, .2); (g.random() < .9) and t.ponto(q + i + np.sin(j * .3 + q) * .6, 34 + j, cx(('#3a1e6a', '#5c38a0', '#8a62cc', '#bc98ea', '#f0dcff'), v))
            folhas(t, q, 32, 9, 5, F, q, 1.2)
    viga(t, 0, W - 1, 0, 12, M, 1); viga(t, 0, W - 1, 23, 27, M, 3); g = np.random.default_rng(9)
    for x in range(0, W, 5): folhas(t, x, 12 + 2 * np.sin(x * .13), 12, 5, F, 700 + x, 1.3)
    for _ in range(34):  # heras pendentes
        x, l = int(g.integers(0, W)), int(g.integers(8, 34))
        for j in range(l): t.ponto(x + np.sin(j * .35) * 1.3, 14 + j, F[1]); (j % 3 == 0) and t.ponto(x + np.sin(j * .35) * 1.3 + (1 if j % 2 else -1), 14 + j, F[3 if j % 2 else 4])
    for i in range(6):
        x = i * V; coluna(t, x, 5, 0, CHAO, M, i)
        for j in range(20): y = 20 + j * 7; folhas(t, x + 4.5 * np.sin(j * .9 + i), y, 6, 3, F, i * 100 + j)
        t.caixa(x - 7, CHAO - 7, x + 7, CHAO, '#1e222c'); t.faixa(x - 7, x + 7, CHAO - 7, '#5e6670'); folhas(t, x, CHAO - 7, 14, 6, F, 900 + i, 1.4)
    for x in range(0, W, 3): h = 3 + 3 * abs(np.sin(x * 1.7)); [t.ponto(x + (j * np.sin(x)) * .3, CHAO - j, F[2 if j < h * .6 else 4]) for j in range(int(h))]
    t.caixa(0, CHAO + 1, W - 1, H - 1, '#0c1418'); salva('torre_jardim', t.imagem(), 128)


def sino(t, x, y, w, h, c=('#1c0f0c', '#3a2014', '#64391c', '#96602c', '#cc9040', '#f8d480')):
    """Sino de bronze: ombro redondo, faixas e boca alargada."""
    for j in range(h):
        k = j / (h - 1); m = w / 2 * (np.sqrt(np.clip(1 - (1 - k * 3.4) ** 2, 0, 1)) * .80 if k < .294 else .80 + .20 * ((k - .294) / .706) ** 2.4)
        for i in range(int(-m), int(m) + 1): u = i / (m + .5); v = .80 - (u + .36) ** 2 * .78 - (.24 if j in (int(h * .34), int(h * .70), h - 1) else 0) + (.18 if j in (int(h * .34) + 1, int(h * .70) + 1, h - 3) else 0) + (.14 if .40 < k < .64 and (i + 40) % 4 == 0 and (j % 3 == 0) else 0); t.ponto(x + i, y + j, cx(c, v + BAYER[(y + j) % 4, (x + i) % 4] * .12))
    for j in range(3): t.faixa(x - 2 + j // 2, x + 2 - j // 2, y - 1 - j, c[3 if j != 1 else 1])


def engrenagem(t, x, y, r, n, c, a0=0.0):
    for j in range(-r - 4, r + 5):
        for i in range(-r - 4, r + 5):
            d, a = np.hypot(i, j), np.arctan2(j, i) + a0; R2 = r + (3.0 if np.cos(a * n) > .1 else 0)
            if d > R2 or d < r * .18: continue
            raio = r * .34 < d < r * .74 and abs(np.sin(a * 2.5)) > .34
            if raio: continue
            t.ponto(x + i, y + j, cx(c, .58 - (i + j) / (r * 3.2) - (.26 if d > R2 - 1 else 0) + (.12 if abs(d - r * .82) < .8 else 0) + BAYER[(y + j) % 4, (x + i) % 4] * .14))


def ala_sinos():
    W, H = 450, 166; t = Tela(W, H); B = ('#090c14', '#121a26', '#1d2a38', '#2e424e', '#4a646a', '#7a9690'); Z = ('#1c0f0c', '#3a2014', '#64391c', '#96602c', '#cc9040', '#f8d480'); yy, xx = np.mgrid[0:H, 0:W].astype(float); man = fractal(xx / W * 30, yy / 15, 16, 4, px=30)
    for b in range(3):
        x0 = b * P
        for x in range(x0, x0 + P):  # chapas de metal com rebites e azinhavre
            for y in range(H):
                i, j = (x - x0) % 25, (y + (12 if ((x - x0) // 25) % 2 else 0)) % 33; v = .44 + man[y, x] * .30 - (y / H) * .12 + (.20 if i == 1 or j == 1 else 0) - (.26 if i == 0 or j == 0 else 0); c = cx(B, v + BAYER[y % 4, x % 4] * .12)
                if (i, j) in ((4, 4), (21, 4), (4, 29), (21, 29)): c = '#8aa49c'
                if (i, j) in ((5, 5), (22, 5), (5, 30), (22, 30)): c = B[0]
                if man[y, x] > .30 and i > 1: c = cx(('#1a4a48', '#2c7468', '#5aa88a'), (man[y, x] - .3) * 4)
                t.ponto(x, y, c)
        def meia(y): return 0 if y < 34 else 29 * np.sin(min(1, (y - 34) / 21) * np.pi / 2) ** .62 * (.86 if y < 42 else 1) if y < 55 else 29 + (y - 55) / 62 * 3
        X = x0 + 37
        for y in range(30, 122):  # janela em forma de sino
            m = meia(y); mo = max(meia(y + 3), m) + 3.2
            for x in range(int(X - mo), int(X + mo) + 1):
                if abs(x - X) <= m and y < 118: t.a[y, x % W] = 0
                else: t.ponto(x, y, cx(Z, .52 - (x - X) / 90 + (.24 if abs(x - X) < m + 1 else 0) - (.3 if abs(x - X) > mo - 1 else 0)))
        for j in range(22): (j % 3 < 2) and t.ponto(X, 34 + j - 6, '#5a5a6a')
        sino(t, X, 52, 25, 33); t.ponto(X, 86, Z[4]); t.ponto(X, 87, Z[3])
        viga(t, x0 + 4, x0 + V - 5, 118, 122, Z, b); tabuas(t, x0 + 4, x0 + V - 5, 124, CHAO - 1, ('#0c0a10', '#1a1218', '#2c1c1e', '#442a24', '#64402e'), 8, b)
        x1 = x0 + V  # relógio de engrenagens sobre a porta
        t.caixa(x1 + 8, 31, x1 + V - 9, 88, '#0a0a12'); t.faixa(x1 + 8, x1 + V - 9, 31, B[0])
        engrenagem(t, x1 + 27, 57, 17, 12, B, .1 + b); engrenagem(t, x1 + 53, 47, 11, 8, Z, .2 + b); engrenagem(t, x1 + 50, 74, 12, 9, ('#1a0c12', '#38181c', '#602a24', '#8e4630', '#c47444'), .5 + b)
        for q in (x1 + 8, x1 + V - 9): t.caixa(q - 1, 30, q + 1, 89, Z[2]); t.ponto(q - 1, 40, Z[5]); t.ponto(q - 1, 70, Z[5])
        t.caixa(x1 + 7, 29, x1 + V - 8, 31, Z[3]); t.faixa(x1 + 7, x1 + V - 8, 29, Z[5]); t.caixa(x1 + 7, 88, x1 + V - 8, 90, Z[2])
    viga(t, 0, W - 1, 0, 11, ('#12070f', '#241019', '#3c1a22', '#5a2a2c', '#7e4038', '#a8604a'), 1); viga(t, 0, W - 1, 24, 28, Z, 3)
    for x in range(9, W, 15):  # fileira de sinos pequenos
        if x % 75 in (0, 9, 69, 74): continue
        t.ponto(x, 12, '#1a0a12'); sino(t, x, 14, 7, 9); t.ponto(x, 24, '#ffe0a0')
    for i in range(6):
        x = i * V; coluna(t, x, 5, 0, CHAO, B, i, .05)
        for y in (30, 60, 90, 120): t.caixa(x - 6, y, x + 6, y + 3, Z[2]); t.faixa(x - 6, x + 3, y, Z[5]); t.ponto(x - 3, y + 2, Z[4]); t.ponto(x + 3, y + 2, Z[1])
        t.caixa(x - 7, CHAO - 8, x + 7, CHAO, B[1]); t.faixa(x - 7, x + 7, CHAO - 8, B[4])
    for x in range(20, W, P): t.brilho(x + 17, 68, 34, '#ffb050', .20)
    t.caixa(0, CHAO + 1, W - 1, H - 1, '#0a0c14'); salva('torre_sinos', t.imagem(), 128)


def fumo(t, x, y, rs, c, s):
    """Nuvem de contorno redondo, clara em cima."""
    g = np.random.default_rng(s); B2 = [(g.uniform(-1, 1) * rs * 1.9, g.uniform(-.35, .25) * rs, rs * g.uniform(.45, 1)) for _ in range(7)]
    for j in range(int(-rs * 1.5), int(rs * .5) + 1):
        for i in range(int(-rs * 3), int(rs * 3) + 1):
            q = max((1 - ((i - a) ** 2 + (j - b) ** 2) / (r * r) for a, b, r in B2))
            if q > 0 and 0 <= y + j < t.H: e = min((((i - a) / r + (j - b) / r * 1.3) for a, b, r in B2 if (i - a) ** 2 + (j - b) ** 2 < r * r), default=0); t.ponto(x + i, y + j, cx(c, .55 - e * .42 + BAYER[int(y + j) % 4, int(x + i) % 4] * .16))


def ala_nuvens():
    W, H = 450, 166; t = Tela(W, H); N = ('#2c3468', '#465292', '#6c7abc', '#98a8de', '#c6d4f8', '#f2f6ff'); L = ('#260a1a', '#521226', '#8a1e30', '#c23c38', '#ee7450', '#ffb88a'); T2 = ('#0c1438', '#16245c', '#24408a', '#3c62b8', '#6c96e6', '#b4d2ff'); O = ('#6a4420', '#e0a850', '#ffe6a0'); C = ('#5a5cae', '#8488d2', '#b0b4ee', '#dce0ff', '#ffffff')
    for b in range(3):
        x0 = b * P
        for i, x in enumerate(range(x0 + 5, x0 + V - 5)):  # guarda-corpo laqueado
            for y, h in ((117, 3), (127, 2), (138, 3)):
                for j in range(h): t.ponto(x, y + j, cx(L, .74 - j * .20 + BAYER[(y + j) % 4, x % 4] * .1))
        for q in range(x0 + 14, x0 + V - 6, 12): t.caixa(q, 119, q + 2, 139, L[2]); t.caixa(q, 119, q, 139, L[4])
        for x in range(x0, x0 + V):
            for y in range(141, CHAO + 1): t.ponto(x, y, cx(N, .60 - (y - 141) / 40 + (.2 if y == 141 else 0) + .10 * np.sin(x * .5 + 2.2 * np.sin(y * .4 + x * .1)) + BAYER[y % 4, x % 4] * .12))
        for q in (18, 56):  # sinos de vento com tira de papel
            x, l = x0 + q, 6 + (q + b * 5) % 9; [t.ponto(x, 24 + j, '#3a3a6a') for j in range(l)]; y = 24 + l
            for j, m in enumerate((1, 2, 3, 3, 3)): t.faixa(x - m, x + m, y + j, '#a8ecff' if j < 2 else '#68b8ea'); t.ponto(x - m + 1, y + j, '#ffffff')
            for j in range(5, 9): t.ponto(x, y + j, '#3a3a6a')
            for j in range(9, 21): k = np.sin(j * .5 + q) * 1.3; t.faixa(x - 1 + k, x + 1 + k, y + j, '#fff4e0' if j % 4 else '#f0b0a0')
        x1 = x0 + V
        for x in range(x1, x1 + V):  # pavilhão branco com friso azul
            for y in range(22, CHAO + 1): t.ponto(x, y, cx(N, .70 - (y - 22) / 260 - (.10 if (x - x1) % 25 == 0 else 0) + BAYER[y % 4, x % 4] * .10))
        for y in (28, 90): t.caixa(x1 + 5, y, x1 + V - 6, y + 3, T2[2]); t.faixa(x1 + 5, x1 + V - 6, y, T2[4]); [t.caixa(q, y + 1, q + 1, y + 2, O[1]) for q in range(x1 + 8, x1 + V - 8, 7)]
        X, Y = x1 + 37, 60  # medalhão: grou, lua ou vento
        for j in range(-23, 24):
            for i in range(-23, 24):
                d = np.hypot(i, j)
                if d < 23: t.ponto(X + i, Y + j, O[1] if d > 20.5 and i + j < 4 else O[0] if d > 20.5 else cx(T2, .60 - j / 70 + BAYER[(Y + j) % 4, (X + i) % 4] * .2))
        if b == 0: lua_c = [(i, j) for i in range(-13, 14) for j in range(-13, 14) if i * i + j * j < 160 and (i - 6) ** 2 + (j + 4) ** 2 > 110]; [t.ponto(X + i, Y + j, '#ffffff' if i < -6 else '#c6d4f8') for i, j in lua_c]
        elif b == 1:
            for k in range(3):
                for a in np.arange(0, 2 * np.pi * .86, .03): r = 13 - a * 1.7; q = a + k * 2.094; t.caixa(X + np.cos(q) * r, Y + np.sin(q) * r, X + np.cos(q) * r + 1, Y + np.sin(q) * r + 1, '#f2f6ff' if a < 3 else '#98a8de')
        else: [fumo(t, X + a, Y + c2, r, C, 60 + r) for a, c2, r in ((-6, 8, 6), (6, 0, 5))]; [t.ponto(X + a, Y + c2, '#ffffff') for a, c2 in ((-8, -12), (3, -14), (10, -9), (-13, -4))]
        t.caixa(x1 + 5, 150, x1 + V - 6, CHAO, T2[1]); t.faixa(x1 + 5, x1 + V - 6, 150, T2[4])
    for y in range(0, 20):  # beiral de telhas azuis
        for x in range(W): q = (x % 9) - 4; v = .70 - abs(q + 1) * .13 - (.26 if (y + 2) % 7 == 0 else 0) - y / 60; t.ponto(x, y, cx(T2, v + BAYER[y % 4, x % 4] * .1))
    for x in range(4, W, 9):
        for j in range(-3, 4):
            for i in range(-3, 4): (i * i + j * j < 13) and t.ponto(x + i, 19 + j, T2[4] if i * i + j * j > 6 and i + j < 1 else T2[1] if i * i + j * j > 6 else O[1] if i * i + j * j < 3 else T2[2])
    for i in range(6):
        x = i * V; coluna(t, x, 4, 20, CHAO, L, i, .05)
        for y in (26, 112): t.caixa(x - 5, y, x + 5, y + 3, O[1]); t.faixa(x - 5, x + 5, y, O[2]); t.faixa(x - 5, x + 5, y + 3, O[0])
        t.caixa(x - 6, CHAO - 9, x + 6, CHAO, N[2]); t.faixa(x - 6, x + 6, CHAO - 9, N[5])
    g = np.random.default_rng(3)
    for i in range(15): fumo(t, int(i * 30 + g.integers(-8, 8)), CHAO + 2, int(g.integers(5, 11)), C, 100 + i)
    t.caixa(0, CHAO + 3, W - 1, H - 1, '#2c3468'); salva('torre_nuvens', t.imagem(), 128)


def ala_veu():
    from pecas_c3 import omote
    W, H = 450, 166; t = Tela(W, H); Q = ('#08040f', '#120822', '#1f0f3a', '#341a5a', '#532c86', '#8450bc'); O = ('#5a3420', '#b87c3a', '#f0c060', '#fff0b8'); S2 = ('#2a1258', '#482a8c', '#7448c0', '#ac84e8', '#ead8ff'); yy, xx = np.mgrid[0:H, 0:W].astype(float); g = np.random.default_rng(5); man = fractal(xx / W * 18, yy / 26, 26, 4, px=18)
    for b in range(3):
        x0 = b * P; X, Y = x0 + 37, 73
        for x in range(x0, x0 + P):  # laca escura com veios de ouro
            for y in range(H): v = .46 + man[y, x] * .26 - y / H * .10 - (.18 if (x - x0) % 25 == 0 else 0); t.ponto(x, y, cx(Q, v + BAYER[y % 4, x % 4] * .13))
        for q in range(4):  # rachaduras emendadas com ouro
            px, py, an = x0 + V + (8 if q % 2 else 66), 92 + q * 15, (0.5 if q % 2 else 2.7)
            for _ in range(int(g.integers(22, 40))): an += g.uniform(-.5, .5); px += np.cos(an); py += np.sin(an) * .8; (x0 + V + 5 < px < x0 + P - 5 and py < CHAO) and (t.ponto(px, py, O[2] if g.random() < .5 else O[1]), t.ponto(px, py + 1, Q[0]))
        a = np.arctan2(yy - Y, xx - X); d = np.hypot(xx - X, yy - Y); k = np.floor((a + np.pi) / (2 * np.pi) * 13).astype(int) % 13; base = np.array([31, 27, 33, 29, 34, 26, 32, 30, 34, 28, 31, 34, 27])[(k + b * 4) % 13]; u = ((a + np.pi) / (2 * np.pi) * 13) % 1; borda = base - 4.5 * np.abs(u - .5) * 2
        abre(t, d < borda)
        for y in range(Y - 40, Y + 41):  # espelho quebrado: aro de ouro e cacos presos na moldura
            for x in range(X - 40, X + 41):
                if 0 <= x < W and d[y, x] >= borda[y, x]:
                    if 35 <= d[y, x] < 38: t.ponto(x, y, cx(O, .60 - (x - X + y - Y) / 90))
                    elif d[y, x] < 35: t.ponto(x, y, '#ffffff' if d[y, x] < borda[y, x] + 1 else cx(('#5a3a9c', '#9a7cd8', '#d0bcf8', '#f4ecff'), .5 + .3 * np.sin(k[y, x] * 2.4) + BAYER[y % 4, x % 4] * .2))
        for lado in (-1, 1):  # cortina rasgada
            for y in range(26, 26 + 78):
                q2 = (y - 26) / 78; m = 15 * (1 - q2) ** 1.4 + 3 + 1.2 * np.sin(y * .3)
                for i in range(int(m)): x = X + lado * (36 - i); (g.random() > max(0, q2 - .8) * 4) and t.ponto(x, y, cx(S2, .50 + .34 * np.sin(i * .95 + y * .035) - q2 * .2 + BAYER[y % 4, x % 4] * .1))
        tabuas(t, x0 + 5, x0 + V - 6, 124, CHAO, Q, 9, b, .38); t.faixa(x0 + 5, x0 + V - 6, 123, O[2]); t.faixa(x0 + 5, x0 + V - 6, 124, O[0])
        x1 = x0 + V; m = omote(40, 54, b + 1, ('#1c1038', '#3c2668', '#6c4c9c', '#a484c8', '#d8c4ee', '#fff8ff'), False)  # as três máscaras vigiam as portas
        for r2, al in ((31, .20), (25, .16)):
            for j in range(-r2, r2 + 1):
                for i in range(-r2, r2 + 1): (i * i + j * j < r2 * r2 and BAYER[(60 + j) % 4, (x1 + 37 + i) % 4] + .47 < al * 2) and t.ponto(x1 + 37 + i, 60 + j, ('#8a4ad0', '#c04a9a', '#d0405a')[b], .55)
        t.cola(np.clip(m, 0, 255), x1 + 37, 88); [t.ponto(x1 + 37, y, O[1]) for y in range(26, 34)]
        for q in (10, 64):  # tiras de papel com selo
            l = 24 + (q * 3 + b * 7) % 16
            for y in range(28, 28 + l): k2 = np.sin(y * .22 + q) * 1.2; t.faixa(x1 + q - 2 + k2, x1 + q + 2 + k2, y, '#efe4d4' if y % 9 else '#b8a8b8'); (y % 9 in (3, 4, 5)) and t.ponto(x1 + q + k2, y, '#c8324a')
    viga(t, 0, W - 1, 0, 11, Q, 1); t.faixa(0, W - 1, 11, O[1]); viga(t, 0, W - 1, 22, 25, Q, 3); t.faixa(0, W - 1, 22, O[2])
    for x in range(6, W, 12): t.caixa(x, 14, x + 4, 19, Q[3]); t.ponto(x + 2, 16, '#ff7ad8'); t.ponto(x + 2, 17, '#ffd0f4')
    for i in range(6):
        x = i * V; coluna(t, x, 5, 0, CHAO, ('#0e0620', '#1f0f3e', '#381c66', '#5a3296', '#8a5cd0', '#c8a0ff'), i, .04)
        for y in (28, 32, 108, 112): t.caixa(x - 6, y, x + 6, y + 1, O[1]); t.faixa(x - 6, x + 2, y, O[3])
        t.caixa(x - 7, CHAO - 8, x + 7, CHAO, Q[2]); t.faixa(x - 7, x + 7, CHAO - 8, O[2])
    t.caixa(0, CHAO + 1, W - 1, H - 1, '#0a0514'); salva('torre_veu', t.imagem(), 128)


ALAS = {'lampioes': ala_lampioes, 'jardim': ala_jardim, 'sinos': ala_sinos, 'nuvens': ala_nuvens, 'veu': ala_veu}


# ------------------------------------------------------------ peças soltas: relevo pequeno, luz do alto à esquerda, contorno escuro
class Peca:
    """Monta um desenho por partes; cada parte tem altura própria, e a luz sai dela."""
    def __init__(s, W, H): s.W, s.H = W, H; s.Y, s.X = np.mgrid[0:H, 0:W].astype(float) + .5; s.p = np.zeros((H, W, 3)); s.m = np.zeros((H, W), bool)

    def parte(s, d, z, r, amb=.22, esp=.35, linha=True, ganho=1.0):
        """d = onde existe, z = altura, r = cores do escuro ao claro. `linha` risca a borda que cai sobre outra parte."""
        d = d & np.isfinite(z)
        if not d.any(): return s
        zz = np.where(d, z, np.nan); G = []
        for ax in (1, 0):
            a, b = np.roll(zz, -1, ax), np.roll(zz, 1, ax); G.append(np.nan_to_num(np.where(np.isnan(a) & np.isnan(b), 0, np.where(np.isnan(a), z - b, np.where(np.isnan(b), a - z, (a - b) / 2)))))
        n = np.stack([-G[0], -G[1], np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1)[..., None]; l = np.array([-.52, -.62, .60]); l /= np.linalg.norm(l); h = l + np.array([0, 0, 1]); h /= np.linalg.norm(h)
        v = np.clip(amb + (1 - amb) * np.clip((n * l).sum(-1), 0, 1) * ganho + esp * np.clip((n * h).sum(-1), 0, 1) ** 24, 0, 1); C = tom(rampa(*r), v, .55)
        if linha: viz = s.m & ~d; e = d & (np.roll(viz, 1, 0) | np.roll(viz, -1, 0) | np.roll(viz, 1, 1) | np.roll(viz, -1, 1)); C[e] = cor(r[0]) * .6
        s.p[d] = C[d]; s.m |= d; return s

    def disco(s, x, y, a, r, b=None, k=1.0, **o): b = b or a; q = ((s.X - x) / a) ** 2 + ((s.Y - y) / b) ** 2; return s.parte(q < 1, np.sqrt(np.clip(1 - q, 0, 1)) * min(a, b) * k, r, **o)

    def capsula(s, x0, y0, x1, y1, a, r, b=None, k=1.0, **o):
        b = a if b is None else b; dx, dy = x1 - x0, y1 - y0; u = np.clip(((s.X - x0) * dx + (s.Y - y0) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1); d = np.hypot(s.X - x0 - u * dx, s.Y - y0 - u * dy); w = a + (b - a) * u; return s.parte(d < w, np.sqrt(np.clip(w * w - d * d, 0, None)) * k, r, **o)

    def anel(s, x, y, R, w, r, arco=None, k=1.0, **o):
        d = np.abs(np.hypot(s.X - x, s.Y - y) - R); m = d < w
        if arco: a = (np.arctan2(s.Y - y, s.X - x) - arco[0]) % (2 * np.pi); m = m & (a < arco[1] - arco[0])
        return s.parte(m, np.sqrt(np.clip(w * w - d * d, 0, None)) * k, r, **o)

    def poli(s, P, r, chanfro=3.0, k=1.0, **o):
        dentro = np.zeros((s.H, s.W), bool); dist = np.full((s.H, s.W), 1e9); n = len(P)
        for i in range(n):
            (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]; dx, dy = x1 - x0, y1 - y0; c = ((y0 > s.Y) != (y1 > s.Y)); xi = x0 + (s.Y - y0) / (dy if abs(dy) > 1e-9 else 1e-9) * dx; dentro ^= c & (s.X < xi); u = np.clip(((s.X - x0) * dx + (s.Y - y0) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1); dist = np.minimum(dist, np.hypot(s.X - x0 - u * dx, s.Y - y0 - u * dy))
        return s.parte(dentro, np.minimum(dist, chanfro) * k, r, **o)

    def pinta(s, d, c): d = d & s.m; s.p[d] = cor(c); return s

    def risco(s, P, c, so_dentro=True):
        for (x0, y0), (x1, y1) in zip(P, P[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
            for i in range(n + 1):
                x, y = int(x0 + (x1 - x0) * i / n), int(y0 + (y1 - y0) * i / n)
                if 0 <= x < s.W and 0 <= y < s.H and (s.m[y, x] or not so_dentro): s.p[y, x] = cor(c); s.m[y, x] = True
        return s

    def solto(s, L, c):
        for x, y in L: s.p[int(y), int(x)] = cor(c); s.m[int(y), int(x)] = True
        return s

    def fim(s, c='#0c0616'):
        im = np.zeros((s.H + 2, s.W + 2, 4)); d = np.zeros((s.H + 2, s.W + 2), bool); d[1:-1, 1:-1] = s.m; v = d | np.roll(d, 1, 0) | np.roll(d, -1, 0) | np.roll(d, 1, 1) | np.roll(d, -1, 1)
        im[v, :3] = cor(c); im[v, 3] = 255; q = np.zeros((s.H + 2, s.W + 2, 3)); q[1:-1, 1:-1] = s.p; im[d, :3] = q[d]; return im


OURO = ('#5a2a14', '#9a5a1e', '#d8962c', '#ffd05a', '#fff6c0'); BRONZE = ('#2c140e', '#5e3018', '#9a6028', '#d29a44', '#ffe098'); VERM = ('#3a0614', '#7c1020', '#c4262e', '#f2584a', '#ffb096'); BRANCO = ('#6a5a88', '#a89cc0', '#dcd4e8', '#f8f4ff', '#ffffff'); FERRO = ('#141828', '#2c3450', '#56628a', '#94a2c8', '#e8f0ff')
VERDE = ('#0e2c22', '#1e5434', '#3a8a48', '#7cc060', '#d4f4a0'); ROXO = ('#170a30', '#3a1c6c', '#6a3cb0', '#a878ec', '#ecd8ff'); MAD = ('#24100e', '#4a2418', '#7c4628', '#b27a44', '#e8bc80'); AZUL = ('#0a1840', '#1c3c80', '#3a70c4', '#7cb4f4', '#e0f4ff'); ROSA = ('#5a1440', '#a03070', '#e0609c', '#ffa4c8', '#ffe8f2'); PRETO = ('#07050e', '#15101f', '#2a2338', '#4a4060', '#8a80a8'); PELE = ('#5a2c24', '#94543c', '#cc8a60', '#f0bc8c', '#ffe8c8'); OSSO = ('#5a4634', '#948060', '#ccb890', '#f0e4c4', '#fffcf0'); FOGO = ('#8a1410', '#d83a16', '#ff8a24', '#ffce54', '#fff6c8')
N = 26  # lado dos ícones


def icones():
    I = {}; pi = np.pi
    def novo(): return Peca(N, N)
    # ---- relíquias
    q = novo().disco(13, 14, 10.5, VERM, 11).disco(13, 11.5, 7.2, BRANCO, 5.6, k=.5); q.disco(9.8, 11.5, 2.4, BRANCO, k=.4).disco(16.2, 11.5, 2.4, BRANCO, k=.4); q.pinta(np.hypot(q.X - 9.8, q.Y - 11.5) < 1.4, '#160a14'); q.risco([(6, 7.5), (9, 8.6), (12, 9)], '#160a14').risco([(20, 7.5), (17, 8.6), (14, 9)], '#160a14').risco([(10, 15.6), (13, 16.6), (16, 15.6)], '#160a14').risco([(7, 20), (9, 22), (13, 22.6), (17, 22), (19, 20)], '#ffd05a'); I['r_daruma'] = q
    q = novo().capsula(5, 5.5, 21, 5.5, 2.4, MAD).capsula(5, 21, 21, 21, 2.4, MAD); [q.capsula(7 + (i % 2) * .6, 9 + i * 1.7, 19 - (i % 2) * .6, 9.6 + i * 1.7, 1.25, VERM, amb=.3) for i in range(6)]; q.risco([(19, 16), (22, 17), (22.5, 20), (24, 23), (23, 25)], '#f2584a', False); I['r_fio'] = q
    q = novo().anel(13, 4, 2.6, 1.3, BRONZE); q.parte((np.abs(q.X - 13) < 8.4 * np.clip(np.sqrt(np.clip((q.Y - 5) / 17, 0, 1)), 0, 1) ** .72 * (1 + .22 * np.clip((q.Y - 17) / 5, 0, 1))) & (q.Y > 5) & (q.Y < 22), np.sqrt(np.clip(1 - ((q.X - 13) / 9.8) ** 2, 0, 1)) * 9, BRONZE).disco(13, 22.6, 2.4, OURO); q.risco([(6, 18.5), (20, 18.5)], '#5e3018').risco([(8, 11), (18, 11)], '#5e3018').risco([(15, 21), (14, 18), (16, 16), (14.5, 13), (16, 11)], '#160a14'); I['r_sino'] = q
    q = novo().capsula(13, 14, 13, 22, 4.6, PRETO, ganho=1.5).disco(13, 22.5, 8, BRONZE, 2.6).disco(9, 16, 1.7, PRETO, 3.2); q.parte((((q.X - 13) / (3.6 * np.clip((q.Y - 1) / 6, 0, 1) ** .9 + .01)) ** 2 + (np.clip(q.Y - 7.5, 0, 9) / 3) ** 2 < 1) & (q.Y > 1) & (q.Y < 11), 4 - np.abs(q.X - 13), ROXO, amb=.5); q.disco(13, 8, 1.3, BRANCO, 2); I['r_vela'] = q
    q = novo().disco(13, 13, 10.6, OURO, k=.35).anel(13, 13, 9.4, 1.5, OURO); q.poli([(9.5, 9.5), (16.5, 9.5), (16.5, 16.5), (9.5, 16.5)], OURO, 1.2); q.m &= ~((np.abs(q.X - 13) < 2.6) & (np.abs(q.Y - 13) < 2.6)); [q.risco(L, '#9a5a1e') for L in ([(12, 5.5), (14, 5.5)], [(13, 5), (13, 7.5)], [(12, 20), (14, 20)], [(13, 18.6), (13, 21)], [(5.5, 12), (5.5, 14)], [(20, 12), (20, 14)])]; I['r_moeda'] = q
    q = novo(); q.parte((np.abs((q.X - 13) * .78 + (q.Y - 13) * .62 - 1.6 * np.sin((q.Y - q.X) * .1)) < 4.7 * np.sqrt(np.clip(1 - (((q.X - 13) * .62 - (q.Y - 13) * .78 - 1) / 12) ** 2, 0, 1))), 5 - np.abs((q.X - 13) * .78 + (q.Y - 13) * .62), AZUL); q.risco([(21, 3), (13, 13), (5, 23), (3, 25)], '#e0f4ff', False); [q.risco([(13 - i * 1.7, 13 + i * 2.2), (13 - i * 1.7 + 4, 13 + i * 2.2 + 1.6)], '#0a1840') for i in (-3, -1, 1, 3)]; I['r_pena'] = q
    q = novo().disco(13, 18, 7.4, VERDE, 6.6).disco(13, 9, 4.6, VERDE, 4.4).capsula(13, 4.5, 15, 2.5, 1.5, MAD).capsula(8, 12.8, 18, 12.8, 1.2, VERM); q.risco([(18, 13), (21, 16), (20, 19)], '#f2584a', False); I['r_cabaca'] = q
    q = novo().disco(13, 13.5, 11, VERM, 10.6).disco(13, 13.5, 8.6, OSSO, 8.2, k=.25); [q.disco(13 + 11 * np.cos(a), 13.5 + 10.4 * np.sin(a), 1.1, OURO) for a in np.arange(0, 2 * pi, pi / 5)]
    for i in range(3): a = i * 2.094 + .4; q.disco(13 + 3.2 * np.cos(a), 13.5 + 3.2 * np.sin(a), 2.2, PRETO, k=.3, linha=False); q.risco([(13 + 4.6 * np.cos(a + .4), 13.5 + 4.6 * np.sin(a + .4)), (13 + 5.8 * np.cos(a + 1.1), 13.5 + 5.8 * np.sin(a + 1.1))], '#15101f')
    I['r_tambor'] = q
    q = novo(); [q.disco(13 + 8.6 * np.cos(a), 11.5 + 8.2 * np.sin(a), 2.35, ROXO if i % 4 else OURO) for i, a in enumerate(np.arange(0, 2 * pi, pi / 6) + pi / 2)]; q.capsula(13, 21, 13, 24, 1.3, VERM); I['r_rosario'] = q
    q = novo().disco(12, 16, 8.6, PRETO, 8.4, ganho=1.6).capsula(17, 9.5, 19, 7.5, 2, FERRO).risco([(19.5, 7), (21, 4), (22, 3)], '#e8bc80', False).disco(22.4, 3.4, 2.4, FOGO, amb=.6); q.solto([(24, 6), (19, 1), (25, 1)], '#ffce54'); I['r_pavio'] = q
    q = novo().disco(13, 13, 9.4, BRANCO, 11); q.risco([(6.5, 10), (8.5, 8), (11, 10)], '#160a14').risco([(15, 10), (17.5, 8), (19.5, 10)], '#160a14').risco([(6, 15), (8.5, 19), (13, 20.6), (17.5, 19), (20, 15)], '#7c1020').risco([(8, 16.6), (10, 18.6), (13, 19.4), (16, 18.6), (18, 16.6)], '#c4262e'); q.pinta(np.hypot(q.X - 7.5, q.Y - 13.6) < 1.7, '#ffa4c8').pinta(np.hypot(q.X - 18.5, q.Y - 13.6) < 1.7, '#ffa4c8'); I['r_mascara'] = q
    q = novo().poli([(3, 15), (17, 11), (23, 14), (23, 20), (9, 24.5), (3, 21)], FERRO, 2.6).capsula(5, 11, 21, 3.5, 1.7, BRANCO, .5); q.risco([(3.5, 15.4), (9, 18), (22.5, 14.6)], '#e8f0ff').risco([(9, 18), (9, 24)], '#2c3450'); q.solto([(20, 7), (22, 6), (21, 8)], '#ffce54'); I['r_pedra'] = q
    q = novo().disco(13, 9, 5.6, ROXO).poli([(13, 12), (22, 24.5), (17.5, 22.5), (13, 25), (8.5, 22.5), (4, 24.5)], ROXO, 4); q.pinta((np.hypot(q.X - 10.8, q.Y - 9) < 1.3) | (np.hypot(q.X - 15.2, q.Y - 9) < 1.3), '#fff6c8'); I['r_sombra'] = q
    q = novo(); [q.capsula(13, 19, 13 + 9.6 * np.sin(a), 19 - 10.5 * np.cos(a) * l, 3.4, ROSA, 1.1) for a, l in ((-1.35, .8), (1.35, .8), (-.8, 1), (.8, 1), (-.36, 1.12), (.36, 1.12), (0, 1.2))]; q.capsula(6, 22, 20, 22, 1.9, VERDE).disco(13, 17.4, 2.6, OURO, 1.8); I['r_lotus'] = q
    q = novo().anel(8, 8, 4.4, 2.1, OSSO).capsula(11, 11, 21.5, 21.5, 1.9, OSSO).capsula(17.6, 18, 21, 14.8, 1.6, OSSO).capsula(20.8, 21.2, 24, 18, 1.6, OSSO).disco(4, 5, 1.8, OSSO).disco(5.4, 3.6, 1.8, OSSO); I['r_chave'] = q
    q = novo().capsula(6, 3, 6, 24, 1.3, MAD).poli([(7, 4), (22, 5.5), (19.5, 9), (23, 12), (18.5, 13.5), (20.5, 18), (15.5, 16), (12, 19.5), (10.5, 16.5), (7, 18)], VERM, 2.2).disco(6, 2.8, 1.8, OURO).disco(13, 10.4, 3, OURO, k=.4); I['r_bandeira'] = q
    q = novo(); [q.poli([(13, 22), (13 + 17 * np.sin(a), 22 - 17 * np.cos(a)), (13 + 17 * np.sin(a + .30), 22 - 17 * np.cos(a + .30))], AZUL if i % 2 else FERRO, 1.6) for i, a in enumerate(np.arange(-1.05, 1.0, .30))]; q.anel(13, 22, 15.6, 1.0, OURO, (-pi / 2 - 1.05, -pi / 2 + 1.05)).disco(13, 21.6, 2.1, OURO); I['r_leque'] = q
    # ---- maldições
    q = novo().disco(13, 13, 9.8, ROXO, k=.6); q.m &= np.hypot(q.X - 17.5, q.Y - 10) > 8; q.capsula(9, 16, 21, 16, .9, PRETO); [q.risco([(x, 16.5), (x + d, 19.4)], '#a878ec', False) for x, d in ((11, -1), (15, 0), (19, 1))]; I['c_noite'] = q
    q = novo().poli([(13, 2), (22.5, 5.5), (21, 16), (13, 24.5), (5, 16), (3.5, 5.5)], FERRO, 4).poli([(13, 6), (18.5, 8), (17.6, 14.6), (13, 19.6), (8.4, 14.6), (7.5, 8)], FERRO, 1.6); [q.disco(x, y, 1, BRANCO) for x, y in ((6.4, 7.6), (19.6, 7.6), (13, 22))]; I['c_ferro'] = q
    q = novo(); q.parte((q.Y > 13) & (((q.X - 13) / 10.4) ** 2 + ((q.Y - 13) / 9.6) ** 2 < 1), np.sqrt(np.clip(1 - ((q.X - 13) / 10.4) ** 2 - ((q.Y - 13) / 9.6) ** 2, 0, 1)) * 8, VERM).disco(13, 13, 10.4, PRETO, 2.6, k=.3).capsula(8, 22.8, 18, 22.8, 1.5, VERM); q.capsula(9, 12, 22, 3, 1, MAD, .7).capsula(12, 12.6, 24, 5, 1, MAD, .7); I['c_fome'] = q
    q = novo(); [q.capsula(x, y, x + 3.4, y - 7, 2.9, FOGO, .6, amb=.4) for x, y in ((6.5, 12), (13, 20.5), (19, 13.5))]; [q.disco(x, y, 1.5, BRANCO, k=.3, linha=False) for x, y in ((6.3, 12.4), (12.8, 21), (18.8, 14))]; I['c_brasas'] = q
    q = novo().capsula(6, 3.4, 20, 3.4, 1.9, MAD).capsula(6, 22.6, 20, 22.6, 1.9, MAD); q.poli([(7, 5), (19, 5), (14.4, 13), (19, 21), (7, 21), (11.6, 13)], AZUL, 3); q.poli([(9.4, 8), (16.6, 8), (13, 13)], VERM, 2, amb=.4).poli([(13, 15), (17.4, 20.6), (8.6, 20.6)], VERM, 2, amb=.4); I['c_pressa'] = q
    q = novo(); [q.capsula(13 - 10 * np.cos(a), 13 - 10 * np.sin(a), 13 + 10 * np.cos(a), 13 + 10 * np.sin(a), 1.35, AZUL, amb=.45) for a in (pi / 2, pi / 6, -pi / 6)]
    for i in range(6): a = i * pi / 3 + pi / 6; [q.capsula(13 + 6 * np.cos(a), 13 + 6 * np.sin(a), 13 + 6 * np.cos(a) + 3.6 * np.cos(a + e), 13 + 6 * np.sin(a) + 3.6 * np.sin(a + e), 1.0, AZUL, amb=.5) for e in (-.8, .8)]
    q.disco(13, 13, 2.6, BRANCO); I['c_frio'] = q
    # ---- prêmios
    q = novo().poli([(7, 3), (19, 3), (19, 23), (7, 23)], OSSO, 1.5).capsula(5, 3.4, 21, 3.4, 1.9, MAD).capsula(5, 22.6, 21, 22.6, 1.9, MAD); q.disco(13, 12, 3.4, VERM, k=.3).risco([(13, 16), (13, 20)], '#160a14').risco([(10.5, 17.6), (15.5, 17.6)], '#160a14'); I['p_bencao'] = q
    q = novo().poli([(4, 10), (22, 10), (20.5, 23), (5.5, 23)], ROXO, 3).poli([(3, 6.5), (23, 6.5), (23, 11), (3, 11)], ROXO, 1.8).capsula(13, 5, 13, 23, 1.5, OURO).anel(10.4, 4, 2, 1, OURO).anel(15.6, 4, 2, 1, OURO); q.solto([(4, 3), (22, 2), (24, 15), (2, 17)], '#fff6c8'); I['p_reliquia'] = q
    q = novo(); [q.disco(x, y, 5.6, OURO, 2.6) for x, y in ((8, 22), (18, 22), (13, 20), (8, 18), (18, 17.4), (13, 15.4), (13, 11.6))]; q.disco(13, 7, 5, OURO, 5, k=.4); q.m &= ~((np.abs(q.X - 13) < 1.3) & (np.abs(q.Y - 7) < 1.3)); I['p_ouro'] = q
    q = novo(); u, w = (q.X - 13) / 10.6, -(q.Y - 14) / 10.6; f = (u * u + w * w - .62) ** 3 - u * u * w ** 3; q.parte(f < 0, np.clip(-f, 0, 1) ** .30 * 7, ('#0e4a2a', '#1e8a48', '#4ad06a', '#a0ffa0', '#f0fff0')); q.capsula(13, 9.6, 13, 18, 1.5, BRANCO, linha=False).capsula(8.8, 13.6, 17.2, 13.6, 1.5, BRANCO, linha=False); I['p_vida'] = q
    q = novo().capsula(9, 17, 21.6, 3.8, 2.7, BRANCO, .6).capsula(4.6, 12.4, 13.2, 21, 1.7, OURO).capsula(3.6, 22.4, 8, 18, 1.9, VERM).disco(3.4, 22.8, 2, OURO); q.risco([(10, 16.4), (21, 4.4)], '#6a5a88'); I['p_forca'] = q
    q = novo(); u, w = (q.X - 13) / 10.6, -(q.Y - 14) / 10.6; f = (u * u + w * w - .62) ** 3 - u * u * w ** 3; q.parte(f < 0, np.clip(-f, 0, 1) ** .30 * 7, ROSA); q.poli([(13, 7.4), (18, 13), (15, 13), (15, 18.4), (11, 18.4), (11, 13), (8, 13)], BRANCO, 1.4, linha=False); I['p_vigor'] = q
    # ---- portas
    q = novo().capsula(20, 4, 7, 18.6, 1.9, BRANCO, 1.4).capsula(6, 4, 19, 18.6, 1.9, BRANCO, 1.4); [q.capsula(*c, 1.5, OURO) for c in ((4, 15.4, 9.6, 20.6), (22, 15.4, 16.4, 20.6))]; q.capsula(5.8, 19.4, 3, 23, 1.6, VERM).capsula(20.2, 19.4, 23, 23, 1.6, VERM); I['t_luta'] = q
    def oni(q, r, ch): q.capsula(6.6, 9, 3.4, 2.4, 2.6, ch, .5).capsula(19.4, 9, 22.6, 2.4, 2.6, ch, .5).disco(13, 14, 9.4, r, 9.6); q.capsula(7, 11.2, 11, 13, 1.3, PRETO).capsula(19, 11.2, 15, 13, 1.3, PRETO); q.disco(9.4, 14.4, 1.7, FOGO, amb=.7).disco(16.6, 14.4, 1.7, FOGO, amb=.7).capsula(8.6, 19, 17.4, 19, 1.7, PRETO); q.poli([(9, 18), (10.8, 18), (9.9, 14.8)], BRANCO, 1, linha=False).poli([(15.2, 18), (17, 18), (16.1, 14.8)], BRANCO, 1, linha=False); return q
    I['t_elite'] = oni(novo(), ('#2a1a50', '#4a2f88', '#7a56c4', '#b494f0', '#f0e2ff'), OSSO); q = oni(novo(), VERM, OURO); q.poli([(8, 5.6), (10, 1), (13, 4), (16, 1), (18, 5.6)], OURO, 1.6); I['t_chefe'] = q
    q = novo().poli([(3.5, 12), (22.5, 12), (22.5, 23), (3.5, 23)], MAD, 2.6); q.parte((q.Y < 12.4) & (((q.X - 13) / 10) ** 2 + ((q.Y - 12.4) / 8) ** 2 < 1), np.sqrt(np.clip(1 - ((q.Y - 12.4) / 8) ** 2, 0, 1)) * 5, MAD); [q.capsula(x, 6.4, x, 22.6, 1.3, OURO) for x in (6.4, 19.6)]; q.capsula(3.6, 12.4, 22.4, 12.4, 1.2, OURO).disco(13, 14, 2.7, OURO); q.pinta(np.hypot(q.X - 13, q.Y - 14.4) < 1, '#160a14'); I['t_tesouro'] = q
    q = novo().disco(13, 16.4, 9, MAD, 8).capsula(9, 8.4, 17, 8.4, 1.8, VERM).poli([(8, 7.4), (6.4, 2.6), (10.4, 4.6), (13, 2), (15.6, 4.6), (19.6, 2.6), (18, 7.4)], MAD, 2.2).disco(13, 16.4, 4.4, OURO, k=.5); q.pinta((np.abs(q.X - 13) < 1.2) & (np.abs(q.Y - 16.4) < 1.2), '#5a2a14'); I['t_mercador'] = q
    q = novo().capsula(4, 23, 21, 19, 1.9, MAD).capsula(22, 23, 5, 19, 1.9, MAD); w2 = lambda a, b, c: (np.abs(q.X - 13 - 1.2 * np.sin(q.Y * .6)) < a * np.sqrt(np.clip((q.Y - b) / (19.6 - b), 0, 1)) * np.clip((21.6 - q.Y) / 4, 0, 1) ** .4) & (q.Y > b); q.parte(w2(7.6, 1.5, 0), 6 - np.abs(q.X - 13), FOGO[:4], amb=.25).parte(w2(4.4, 8, 0), 5 - np.abs(q.X - 13), FOGO[2:] + ('#ffffff',), amb=.5, linha=False); I['t_descanso'] = q
    q = novo().disco(13, 13, 10.8, ROXO, k=.8); q.anel(13, 9.6, 3.9, 1.35, BRANCO, (-pi, pi / 2), amb=.6, linha=False).capsula(13, 13.4, 13, 15.8, 1.35, BRANCO, amb=.6, linha=False).disco(13, 19.6, 1.6, BRANCO, amb=.6, linha=False); I['t_evento'] = q
    # ---- mercadorias e dado
    q = novo().capsula(13, 10, 13, 21, 4.2, OSSO).disco(13, 22.4, 7.4, BRONZE, 2.4).capsula(13, 6.6, 13, 3.4, 2.6, FOGO, .6, amb=.5); q.risco([(13, 8), (13, 10)], '#160a14'); q.risco([(12, 13), (14, 13)], '#c4262e').risco([(13, 12), (13, 18)], '#c4262e'); I['v_vela'] = q
    q = novo().disco(13, 17, 8.8, OSSO, 7.4).capsula(9.6, 9.8, 16.4, 9.8, 1.6, AZUL).poli([(9, 9), (7, 4), (11, 5.6), (13, 3), (15, 5.6), (19, 4), (17, 9)], OSSO, 2); q.risco([(10, 16), (16, 16)], '#3a70c4').risco([(13, 13.6), (13, 20.6)], '#3a70c4').risco([(10.6, 19), (15.4, 19)], '#3a70c4'); I['v_sal'] = q
    q = novo().poli([(13, 2), (23, 7), (13, 12), (3, 7)], BRANCO, 1.2, amb=.5).poli([(3, 7), (13, 12), (13, 24), (3, 18.6)], OSSO, 1.2).poli([(23, 7), (13, 12), (13, 24), (23, 18.6)], ('#3a2a30', '#6a5450', '#9c8878', '#c8b8a0', '#e8dcc4'), 1.2); q.disco(13, 7, 2, VERM, 1.3, linha=False); [q.disco(x, y, 1.15, PRETO, 1.4, linha=False) for x, y in ((6, 11), (10, 19.4), (8, 15.2), (16, 14.6), (20, 12.4), (16, 20), (20, 17.6))]; I['ev_dado'] = q
    return {k: v.fim() for k, v in I.items()}

PEDRA2 = ('#1c2030', '#39405a', '#626c8c', '#97a2be', '#d4dcee'); PELO = ('#2a1612', '#54301f', '#85532f', '#b98350', '#e8c08a'); CREME = ('#7a5c48', '#b89878', '#e4d0ac', '#fbf0d6', '#ffffff'); PALHA = ('#5a3c18', '#94682a', '#cc9c46', '#f0cc78', '#fff0b8'); UVA = ('#170c20', '#34193e', '#5a2c5e', '#8a4a80', '#c088ac')


def tanuki():
    q = Peca(66, 74); pi = np.pi
    q.disco(45, 38, 15, MAD, 17).capsula(34, 24, 58, 24, 4, OSSO).capsula(36, 18, 56, 18, 3.2, VERM); [q.capsula(x, 26, x, 52, 1.4, VERM) for x in (39, 51)]  # trouxa nas costas
    q.capsula(50, 60, 60, 52, 6, PELO, 4).disco(61, 50, 4.4, PRETO, ganho=1.6)  # rabo
    q.disco(31, 50, 17.5, PELO, 18).disco(27.5, 53, 12, CREME, 13.4, k=.8); q.disco(20, 70, 7, PELO, 3.6).disco(40, 70, 7, PELO, 3.6)
    q.capsula(16, 42, 9, 53, 4.6, PELO, 4).capsula(43, 43, 47, 55, 4.6, PELO, 4)
    q.capsula(18, 37, 44, 38, 3.2, VERDE).capsula(20, 39, 15, 45, 2, VERDE)  # cachecol
    q.disco(13.6, 12.6, 5, PELO).disco(42.5, 12.6, 5, PELO).disco(28, 23.6, 16, PELO, 13.4); q.disco(19.6, 23.6, 6.4, PRETO, 4.6, k=.5, ganho=1.5, linha=False).disco(35.6, 23.6, 6.4, PRETO, 4.6, k=.5, ganho=1.5, linha=False).disco(27, 28.6, 7.6, CREME, 5.8, linha=False)
    q.disco(20, 23.4, 1.9, BRANCO, linha=False).disco(34.6, 23.4, 1.9, BRANCO, linha=False); q.pinta(np.hypot(q.X - 19.4, q.Y - 23.8) < 1.2, '#07050e').pinta(np.hypot(q.X - 34, q.Y - 23.8) < 1.2, '#07050e'); q.disco(26.4, 26, 2.2, PRETO, 1.6, ganho=1.8, linha=False); q.risco([(22, 30.6), (24.4, 32.4), (26.6, 31), (29, 32.4), (31.6, 30.4)], '#54301f')
    q.parte((q.Y > 3) & (q.Y < 17) & (np.abs(q.X - 28) < 1.5 + (q.Y - 3) * 1.75) & (q.Y < 15.6 - .006 * (q.X - 28) ** 2 + 3), 12 - np.abs(q.X - 28) * .30 - (q.Y - 3) * .2, PALHA, amb=.34); [q.risco([(28, 4), (28 + d, 16)], '#94682a') for d in (-18, -11, -4, 4, 11, 18)]
    q.capsula(3, 54, 15, 51, 1.3, MAD); [q.disco(4 + i * 3.4, 55.6 - i * .8 + (i % 2), 1.6, OURO if i % 2 else VERM) for i in range(4)]; q.disco(29, 45.6, 2.6, OURO)
    return q.fim()


def fiandeira():
    q = Peca(62, 66)
    q.poli([(24, 26), (44, 24), (58, 62), (10, 63)], UVA, 9, k=1.1).capsula(33, 34, 30, 62, 5, ('#2a0c18', '#5a1a2c', '#8c2c40', '#bc5460', '#e89a94')); q.poli([(12, 60), (58, 59), (60, 65), (8, 65)], UVA, 3)
    [q.disco(x, y, 1.7, ROSA, k=.4, linha=False) for x, y in ((47, 44), (50, 53), (44, 57), (20, 56), (40, 34))]
    q.capsula(27, 34, 13, 44, 5.4, UVA, 4.4).capsula(15, 43, 9, 43, 2.2, PELE)  # braço que puxa o fio
    q.disco(29, 17, 9.4, PELE, 10); q.parte((((q.X - 31) / 12) ** 2 + ((q.Y - 13) / 11) ** 2 < 1) & ~((((q.X - 25.6) / 7.6) ** 2 + ((q.Y - 19) / 9) ** 2) < 1), np.sqrt(np.clip(1 - ((q.X - 31) / 12) ** 2 - ((q.Y - 13) / 11) ** 2, 0, 1)) * 10, BRANCO); q.disco(39, 6.4, 5.4, BRANCO).capsula(33, 3, 45, 10, 1, VERM)
    for x in (22.4, 29): q.risco([(x - 2, 17.6), (x + 2.4, 17.6)], '#2a1014'); [q.risco([(x + d, 16.2), (x + d, 19.4)], '#c4262e') for d in (-1.4, .4, 2)]
    q.risco([(22, 23.6), (26, 24.4), (28.6, 23.4)], '#5a2c24').risco([(20, 13.4), (22.6, 14.4)], '#94543c').risco([(27.6, 14.4), (30, 13.4)], '#94543c').risco([(24.6, 19), (24, 21.4), (26, 21.6)], '#94543c')
    q.capsula(9, 36, 9, 57, 1.2, MAD).disco(9, 46, 4.4, VERM, 5.4).disco(9, 54.6, 4.6, MAD, 1.6); [q.risco([(5, 43 + i * 2), (13, 44 + i * 2)], '#7c1020') for i in range(4)]
    return q.fim()


def poco():
    q = Peca(74, 84); g = np.random.default_rng(4)
    for x in (13, 61): q.capsula(x, 22, x, 60, 2.6, MAD)
    q.capsula(10, 32, 64, 32, 2.2, MAD).capsula(37, 34, 37, 46, .8, PALHA).disco(37, 50, 5, MAD, 4.6); q.risco([(32, 48), (42, 48)], '#24100e')
    q.poli([(37, 2), (72, 22), (68, 27), (37, 11), (6, 27), (2, 22)], ('#0c1430', '#1c2c5c', '#345090', '#5c80c4', '#a4c4f4'), 3); [q.risco([(37 + d * 5, 4 + abs(d) * 2.8), (37 + d * 5, 11 + abs(d) * 2.4)], '#0c1430') for d in range(-6, 7)]
    q.disco(37, 57, 29, PEDRA2, 6.4, k=.6).disco(37, 57, 23.6, PRETO, 4.2, k=.2); q.disco(37, 58.4, 16, AZUL, 2, k=.3, amb=.3, linha=False)
    q.parte((q.Y > 58) & (np.abs(q.X - 37) < 28.6) & (q.Y > 57 + 6.4 * np.sqrt(np.clip(1 - ((q.X - 37) / 29) ** 2, 0, 1))) & (q.Y < 75 + 6.4 * np.sqrt(np.clip(1 - ((q.X - 37) / 29) ** 2, 0, 1))), np.sqrt(np.clip(1 - ((q.X - 37) / 29) ** 2, 0, 1)) * 22, PEDRA2)
    for r in range(4):
        y = lambda x, r=r: 63.4 + r * 5 + 6.4 * np.sqrt(np.clip(1 - ((x - 37) / 29) ** 2, 0, 1)) - 4
        for x in range(9, 66): (0 <= int(y(x)) < 84) and q.m[int(y(x)), x] and q.risco([(x, y(x)), (x + .4, y(x + .4))], '#39405a')
        for k in range(8): x = 12 + k * 7.6 + (r % 2) * 3.6; q.risco([(x, y(x)), (x, y(x) + 5)], '#39405a')
    [q.disco(37 + d, 63.4 + 5 * np.sqrt(max(0, 1 - (d / 29) ** 2)), 2.4, VERDE, 1.6, linha=False) for d in (-24, -20, 17, 22, -4)]
    return q.fim()


def jizo_raspado():
    q = Peca(40, 60); q.poli([(3, 52), (37, 52), (39, 59), (1, 59)], PEDRA2, 2.4)
    q.parte((((q.X - 20) / 14) ** 4 + ((q.Y - 38) / 16) ** 4) < 1, (np.clip(1 - ((q.X - 20) / 14) ** 4 - ((q.Y - 38) / 16) ** 4, 0, 1)) ** .5 * 10, PEDRA2).disco(20, 15, 12, PEDRA2, 12.6)
    q.parte((q.Y > 25.4) & (q.Y < 39 - ((q.X - 20) / 6) ** 2 * .9) & (np.abs(q.X - 20) < 12), 6 - np.abs(q.X - 20) * .2, VERM); q.risco([(8, 26), (20, 28), (32, 26)], '#ffd05a')
    q.disco(20, 16, 7.6, ('#141828', '#2c3450', '#48527a', '#6a76a0', '#97a2be'), 7.4, k=-.5, amb=.3, linha=False); [q.risco([(14 + a, 11 + b), (18 + a, 20 + b)], '#97a2be') for a, b in ((0, 0), (3, -1), (6, 1), (2, 3))]
    q.capsula(14, 44, 26, 44, 2.4, PEDRA2); [q.disco(x, y, 2.4, VERDE, 1.6, linha=False) for x, y in ((8, 50), (12, 51), (31, 50))]; q.capsula(33, 51, 33, 45, 1, MAD).disco(33, 43.6, 1.6, FOGO, amb=.6)
    return q.fim()


def sino_mudo():
    q = Peca(86, 100); q.capsula(10, 16, 6, 96, 3.6, VERM, 4.4).capsula(76, 16, 80, 96, 3.6, VERM, 4.4).capsula(2, 14, 84, 14, 4, VERM).capsula(8, 25, 78, 25, 2.4, VERM); q.poli([(0, 4), (86, 4), (80, 10), (6, 10)], PRETO, 3, ganho=1.7); [q.capsula(x, 91, x, 98, 6, PEDRA2) for x in (6, 80)]
    q.anel(43, 26, 4.6, 2, BRONZE); q.parte((q.Y > 29) & (q.Y < 80) & (np.abs(q.X - 43) < 22 * (np.sqrt(np.clip(1 - (1 - (q.Y - 29) / 15) ** 2, 0, 1)) * (q.Y < 44) + (q.Y >= 44)) * (.84 + .16 * np.clip((q.Y - 44) / 36, 0, 1) ** 2)), np.sqrt(np.clip(1 - ((q.X - 43) / 23) ** 2, 0, 1)) * 22, BRONZE, esp=.5)
    for y in (45, 61, 75): q.risco([(20, y), (66, y)], '#5e3018'); q.risco([(20, y + 1), (66, y + 1)], '#ffe098')
    for i in range(5): [q.disco(27 + i * 8, 50 + j * 5, 1.5, BRONZE, linha=False) for j in range(2)]
    q.disco(43, 68, 5, BRONZE, k=.5); q.capsula(43, 80, 43, 85, 2.6, FERRO)
    for a, b, l in ((36, 36, 40), (46, 33, 46)): q.poli([(a, b), (a + 8, b + 1), (a + 7, b + l), (a - 1, b + l - 1)], OSSO, 1, linha=True, amb=.5); q.risco([(a + 3.4, b + 5), (a + 3, b + l - 6)], '#c4262e'); [q.risco([(a + 1, b + k), (a + 6, b + k)], '#c4262e') for k in (9, 17, 25)]
    [q.risco([(20, y), (66, y + 3)], '#cc9c46') for y in (55, 56)]
    return q.fim()


def mesa():
    q = Peca(88, 46); [q.capsula(x, 34, x + d, 44, 2.4, VERM) for x, d in ((14, -3), (74, 3))]; q.poli([(4, 28), (84, 28), (86, 35), (2, 35)], VERM, 2.6).poli([(8, 23), (80, 23), (85, 29), (3, 29)], ('#4a0a18', '#8a1c28', '#c8343a', '#f06a5a', '#ffb8a0'), 3)
    q.risco([(3, 32), (85, 32)], '#ffd05a'); q.disco(23, 19, 9, AZUL, 6).disco(23, 15, 9, OSSO, 2.8, k=.4); q.disco(20, 14.6, 2.4, VERM, 1.4, linha=False).disco(26, 15, 2.6, VERDE, 1.4, linha=False)
    q.disco(46, 24, 14, BRANCO, 3.4, k=.4).capsula(37, 21, 54, 20, 3.8, FOGO, 2.4).poli([(53, 20), (60, 15), (59, 25)], FOGO, 1.5); q.solto([(38, 20)], '#160a14'); q.risco([(43, 18.6), (43, 23)], '#d83a16').risco([(48, 18.4), (48, 22.6)], '#d83a16')
    q.disco(70, 18, 7, PRETO, 6.4, ganho=1.7).disco(70, 11.4, 3, PRETO, 1.7, ganho=1.7).capsula(63.6, 17, 59.6, 12.6, 1.4, PRETO, ganho=1.7).anel(70, 11, 6.6, .9, MAD, (-np.pi, 0)); q.disco(33, 25, 3.4, VERDE, 2.6)
    return q.fim()


def fogueira():
    q = Peca(56, 24); [q.capsula(*c, 2.7, MAD) for c in ((13, 19, 42, 10), (43, 19, 14, 10), (18, 14, 38, 14))]; [q.disco(28 + 24 * np.cos(a), 17 + 5 * np.sin(a), 4.6, PEDRA2, 3.6) for a in np.arange(.15, np.pi, .42)]; [q.disco(x, 15 + abs(x - 28) * .06, 2, FOGO, 1.3, amb=.6, linha=False) for x in (21, 27, 33, 37)]; return q.fim()


BRZ = ('#1a0c0c', '#3a1e16', '#6a3c20', '#a0682e', '#d8a04a', '#ffe6a4'); AZN = ('#0c2422', '#184442', '#2c6e64', '#54a088', '#a0dcc0'); LUAR = ('#5a6ac0', '#9ab0f0', '#d8e8ff', '#ffffff', '#ffffff')


def kanehime(forma):
    """Sino gigante com um rosto em relevo. Forma 1: inteiro e adormecido; 2: rachado, de olhos abertos; 3: quebrado, mostra quem está dentro; 4: vazio."""
    W, H, X = 136, 156, 68; q = Peca(W, H); g = np.random.default_rng(7)
    # alça: dois dragões que se encontram
    q.anel(X, 17, 11, 3.6, BRZ, amb=.26); q.disco(X, 5, 5, BRZ, 4.4); [q.disco(X + d * 13, 24, 5.4, BRZ, 4) for d in (-1, 1)]; [q.capsula(X + d * 14, 21, X + d * 19, 15, 1.7, BRZ, .7) for d in (-1, 1)]
    y0, y1 = 25, 150; t = np.clip((q.Y - y0) / (y1 - y0), 0, 1); r = np.where(t < .20, 43 * np.sqrt(np.clip(1 - (1 - t / .20) ** 2, 0, 1)), 43 + 12 * np.clip((t - .20) / .80, 0, 1) ** 2.4); r = np.where(t > .945, r + 3, r)
    faixa = np.zeros_like(t)
    for a, e in ((.27, .010), (.30, .010), (.735, .011), (.77, .011), (.935, .010)): faixa += np.exp(-((t - a) / e) ** 2)
    corpo = (np.abs(q.X - X) < r) & (q.Y > y0) & (q.Y < y1); z = np.sqrt(np.clip(r * r - (q.X - X) ** 2, 0, None)) * .82 + faixa * 1.5; q.parte(corpo, z, BRZ, amb=.10, esp=.40, ganho=.84)
    # azinhavre: escorre das faixas e junta embaixo
    n = fractal(q.X / W * 9, q.Y / 26, 12, 5); lum = q.p.mean(-1) / 150; az = corpo & (n + .22 * t - .10 * faixa > .30); C = tom(rampa(*AZN), np.clip(lum * .9 + .08, 0, 1), .8); q.p[az] = C[az]
    for i in range(9):  # botões do ombro, dos dois lados do rosto
        for j in range(2):
            u = -1.12 + i * .28; bx, by = X + np.sin(u) * 40, 68 + j * 9 + abs(np.sin(u)) * 1.5
            if abs(bx - X) > 21: q.disco(bx, by, 2.6 * max(.5, np.cos(u) + .25), BRZ, 2.6, linha=False)
    for i in range(12): u = -1.25 + i * .227; q.disco(X + np.sin(u) * 50, 129 - 0 * i, 2.2 * max(.4, np.cos(u)), BRZ, 3.4, linha=False)
    rx, ry = X, 91
    if forma < 3:  # rosto em relevo
        q.disco(rx, ry, 20, BRZ, 25, k=.62, amb=.24, esp=.5); q.capsula(rx, ry - 6, rx - .5, ry + 4, 2.4, BRZ, 3, linha=False, amb=.3); q.disco(rx, ry + 5, 3.6, BRZ, 2.2, linha=False, amb=.3)
        for d in (-1, 1):
            ex = rx + d * 8.6; q.disco(ex, ry - 3, 5.6, BRZ, 3.4, linha=False, k=.7)
            if forma == 1: q.risco([(ex - 5, ry - 3), (ex - 2, ry - 1), (ex + 2, ry - 1), (ex + 5, ry - 3)], '#1a0c0c'); q.risco([(ex - 3, ry), (ex + 3, ry)], '#6a3c20')
            else: q.disco(ex, ry - 2.4, 5, LUAR, 2.9, linha=False, amb=.8, esp=0); q.disco(ex, ry - 2.4, 1.5, ('#0a1030',) * 2 + ('#1c2c6c',), 2.6, linha=False); q.risco([(ex - 5, ry - 4.4), (ex - 2, ry - 6), (ex + 2, ry - 6), (ex + 5, ry - 4.4)], '#1a0c0c')
            q.disco(rx + d * 8, ry - 14, 2.9, ('#1a0c0c', '#2c1814', '#4a2a1e'), 1.7, linha=False)
        if forma == 1: q.capsula(rx - 3.4, ry + 13.4, rx + 3.4, ry + 13.4, 1.8, VERM, linha=False); q.risco([(rx - 5, ry + 13), (rx + 5, ry + 13)], '#3a0614')
        else: q.disco(rx, ry + 14.4, 4.2, ('#0a0510', '#1a0a20', '#2a1430'), 3.6, linha=False); q.anel(rx, ry + 14.4, 4.4, 1.0, VERM, linha=False)
    else:  # a frente caiu: escuro por dentro e o rosto dela
        a = np.arctan2(q.Y - ry - 4, q.X - rx); d = np.hypot((q.X - rx) * 1.08, (q.Y - ry - 4) * .80); k = np.floor((a + np.pi) / (2 * np.pi) * 15).astype(int) % 15; base = np.array([33, 28, 34, 30, 35, 27, 33, 30, 36, 29, 32, 35, 28, 34, 30])[k]; u = ((a + np.pi) / (2 * np.pi) * 15) % 1; bd = base - 6 * np.abs(u - .5) * 2; furo = (d < bd) & corpo; ab = furo & (d > bd - 2.4)
        q.p[furo] = cor('#0c0618'); q.p[ab & (q.X < rx)] = cor('#2a1614'); q.p[ab & (q.X >= rx)] = cor('#ffe6a4'); esc = Peca(W, H)
        CAB = ('#05030a', '#100a1c', '#231838', '#443466'); PELE2 = ('#5a5aa0', '#9a9cd8', '#d4d8fa', '#f8f8ff', '#ffffff')
        for d2 in (-1, 1): esc.capsula(rx + d2 * 13, ry - 14, rx + d2 * 18, ry + 34, 7.5, CAB, 5, ganho=1.4)
        esc.disco(rx, ry - 9, 19, CAB, 17, ganho=1.4).disco(rx, ry + 2, 14.6, PELE2, 19.4, k=.7, amb=.34)
        esc.parte((np.abs(esc.X - rx) < 15) & (esc.Y < ry - 7 + np.abs(esc.X - rx) * .34) & (esc.Y > ry - 24) & (((esc.X - rx) / 16) ** 2 + ((esc.Y - ry + 6) / 17) ** 2 < 1), 12 - np.abs(esc.X - rx) * .4, CAB, ganho=1.4); esc.risco([(rx, ry - 22), (rx, ry - 8)], '#443466')
        for d2 in (-1, 1):
            ex = rx + d2 * 6.4; esc.disco(ex, ry + 1, 4, ('#1a1440', '#2a2060', '#3c2c80'), 2.8, linha=False); esc.disco(ex, ry + 1.2, 1.6, LUAR, 1.6, linha=False, amb=1, esp=0); esc.risco([(ex, ry + 4), (ex + d2 * .4, ry + 13)], '#7a9cf0'); esc.risco([(ex + 1, ry + 5), (ex + 1 + d2 * .4, ry + 10)], '#c8dcff'); esc.disco(rx + d2 * 5.6, ry - 6, 1.9, ('#3c3470', '#5a5296'), 1.2, linha=False)
        esc.disco(rx, ry + 13.6, 3.4, ('#1a0a24', '#3a0e2c'), 4.6, linha=False); esc.risco([(rx - 2, ry + 9.4), (rx + 2, ry + 9.4)], '#d83a5a'); m = furo & esc.m & (forma < 4); q.p[m] = esc.p[m]
    # corda sagrada com papéis: inteira, depois arrebentada
    lados = ((-1.2, 1.2),) if forma == 1 else ((-1.25, -.62), (.70, 1.25)) if forma == 2 else ((.86, 1.25),)
    for a, b in lados:
        L = np.arange(a, b, .085)
        for i, u in enumerate(L): q.capsula(X + np.sin(u) * 44, 58 + np.cos(u) * 6 - 1.6, X + np.sin(u + .06) * 44, 58 + np.cos(u) * 6 + 1.8, 2.9, OSSO, amb=.3)
    for u in ((-1.08, -.68, .68, 1.08) if forma == 1 else (-.95, 1.0) if forma == 2 else (1.05,)):
        px, py = X + np.sin(u) * 43, 65 + np.cos(u) * 6
        for j in range(3): q.poli([(px - 3 + (j % 2) * 3, py + j * 5), (px + 2 + (j % 2) * 3, py + j * 5 - 1), (px + 2 + (j % 2) * 3, py + 5 + j * 5), (px - 3 + (j % 2) * 3, py + 6 + j * 5)], BRANCO, 1, amb=.55)
    # rachaduras com luz por dentro
    if forma > 1:
        for (x, y, an, n) in (((40, 40, 1.3, 40), (98, 146, -1.9, 44), (30, 146, -1.2, 26)) if forma == 2 else ((40, 40, 1.3, 26), (100, 146, -1.8, 26), (30, 146, -1.2, 34), (92, 42, 1.9, 22), (66, 146, -1.5, 12))):
            for i in range(n):
                an += g.uniform(-.62, .62); an = an * .86 + .14 * (1.3 if y < 90 and n != 44 else -1.6); x += np.cos(an); y += np.sin(an); a2, b2 = int(x), int(y)
                if 0 <= a2 < W - 1 and 0 <= b2 < H - 1 and q.m[b2, a2]: q.p[b2, a2] = cor('#e8fbff' if i % 5 else '#ffffff'); q.p[b2, min(W - 1, a2 + 1)] = cor('#6ac8ff' if i < n * .7 else '#3a1e16'); q.p[min(H - 1, b2 + 1), a2] = cor('#1a0c0c')
    return q.fim('#0a0510')


def badalo():
    q = Peca(34, 72); q.anel(17, 6, 4, 1.8, FERRO).capsula(17, 11, 17, 46, 3, FERRO, 3.8).disco(17, 54, 14, FERRO, 14, esp=.6).capsula(17, 66, 17, 69, 3, FERRO); q.anel(17, 54, 13.4, 1.4, FERRO, (0, np.pi)); return q.fim()


def sinete():
    q = Peca(28, 32); q.anel(14, 4, 2.8, 1.3, VERM); q.parte((q.Y > 6) & (q.Y < 27) & (np.abs(q.X - 14) < 9.4 * np.clip(np.sqrt(np.clip((q.Y - 6) / 20, 0, 1)), 0, 1) ** .55 * (1 + .30 * np.clip((q.Y - 21) / 6, 0, 1))), np.sqrt(np.clip(1 - ((q.X - 14) / 12.4) ** 2, 0, 1)) * 11, BRZ, esp=.6); q.risco([(6, 13), (22, 13)], '#3a1e16').risco([(4, 22), (24, 22)], '#3a1e16').risco([(5, 23), (23, 23)], '#ffe6a4').disco(14, 28, 2.2, FERRO); return q.fim()


def kane():
    """Quem estava dentro do sino, enfim em paz: aparece quando ele se parte."""
    q = Peca(52, 86); X = 26; CAB = ('#0c0818', '#1c1434', '#342658', '#5a4488'); PELE2 = ('#8a86c8', '#c4c4f0', '#e8e8ff', '#ffffff'); ROUPA = ('#3a3f7a', '#6a78b8', '#a4b6e8', '#dce8ff', '#ffffff')
    for d in (-1, 1): q.capsula(X + d * 8, 18, X + d * 12, 54, 5, CAB, 3, ganho=1.4)
    q.poli([(X - 9, 31), (X + 9, 31), (X + 12, 56), (X + 17, 84), (X - 17, 84), (X - 12, 56)], ROUPA, 9, k=.8, amb=.34); [q.risco([(X + d * 3, 58), (X + d * 6, 83)], '#a4b6e8') for d in (-1, 1)]
    q.poli([(X - 10, 45), (X + 10, 45), (X + 11, 54), (X - 11, 54)], OURO, 4, amb=.4); q.disco(X, 49.5, 3, VERM, linha=False)
    q.risco([(X - 6, 31), (X, 39), (X + 6, 31)], '#7a86c4')
    for d in (-1, 1): q.poli([(X + d * 9, 32), (X + d * 15, 40), (X + d * 16, 58), (X + d * 7, 61), (X + d * 3, 50)], ROUPA, 6, k=.8, amb=.36); q.capsula(X + d * 6, 50, X + d * 2, 47, 2.4, PELE2, 2, linha=False)
    q.disco(X, 43.5, 4, OURO, 4.6).disco(X, 47.6, 1.4, FERRO, linha=False)
    q.disco(X, 14, 12.6, CAB, 12, ganho=1.4).disco(X, 19, 9.2, PELE2, 10.4, k=.7, amb=.42)
    q.parte((np.abs(q.X - X) < 9.6) & (q.Y < 13.4 + np.abs(q.X - X) * .42) & (np.hypot(q.X - X, q.Y - 14) < 12.2), 9 - np.abs(q.X - X) * .4, CAB, ganho=1.4)
    for d in (-1, 1): ex = X + d * 4.3; q.risco([(ex - 2, 19.6), (ex - .5, 20.8), (ex + 1, 20.8), (ex + 2, 19.6)], '#241a48'); q.solto([(ex + d * 1.6, 23.6), (ex + d * 2.6, 23.6)], '#ff9ab0')
    q.risco([(X - 2, 25), (X - .5, 26), (X + 1.5, 25)], '#d8486a'); q.disco(X + 10.6, 11, 2.6, OURO).disco(X + 11.4, 15.4, 1.6, VERM)
    im = q.fim('#141036'); h = im.shape[0]
    for y in range(h - 22, h): im[y, [x for x in range(im.shape[1]) if (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])[y % 4, x % 4] + .5) / 16 < (y - h + 22) / 22], 3] = 0  # a barra some no ar
    return im


def torre_inteira():
    """A torre vista de longe: 25 andares, um telhado maior a cada ala (medidas usadas por lugar(), em src/torre.js)."""
    W, H = 128, 300; t = Tela(W, H); X = 64; T3 = [(('#3a0c18', '#6e1c26', '#a83a34', '#dc6a4a'), ('#1c0c14', '#3a1a20', '#5e2e2e')), (('#0c2a22', '#1c4c34', '#38784a', '#74b064'), ('#12181a', '#22322c', '#3a4c3e')), (('#10222e', '#22404c', '#3f6a70', '#7aa49c'), ('#1c1210', '#3a2418', '#6a4426')), (('#10205a', '#22408c', '#4068c0', '#80a8f0'), ('#3a4478', '#7c8cc8', '#c4d2f4')), (('#1c0c3c', '#381c6c', '#6038a8', '#a070e4'), ('#120824', '#2a164c', '#482a7c'))]
    t.caixa(X - 52, H - 8, X + 52, H - 1, '#241a2c'); t.faixa(X - 52, X + 52, H - 8, '#5a4a68'); [t.caixa(X - 10 - k * 3, H - 8 + k * 3, X + 10 + k * 3, H - 6 + k * 3, '#6a5a78' if k % 2 else '#4a3c58') for k in range(3)]
    for i in range(1, 26):
        r, p = T3[(i - 1) // 5]; yb = H - 9 - (i - 1) * 10.4; m = 44 - i * 1.06; corpo = m * .74; grande = i % 5 == 0
        for y in range(int(round(yb - 5)), int(round(yb)) + 1):
            for x in range(int(X - corpo), int(X + corpo) + 1): d = x - int(X - corpo); jan = d % 7 in (2, 3, 4) and int(yb - 4) <= y <= int(yb - 1); t.ponto(x, y, ('#ffb648' if (d // 7 + i) % 4 else '#5a2c2c') if jan and i < 21 else ('#ff8ae0' if (d // 7 + i) % 3 else '#482a7c') if jan else p[2 if d % 7 == 0 else 1 if x < X + corpo * .5 else 0])
        larg = m + (7 if grande else 3); yt = yb - 10.4
        for j in range(6):
            u = j / 5; l = corpo * .92 + (larg - corpo * .92) * u ** 1.6
            for x in range(int(X - l), int(X + l) + 1): v = 2.7 - u * 1.3 - (x - X) / l * .9 - (.8 if (x - X) % 4 == 0 else 0); t.ponto(x, yt + j, r[int(np.clip(v, 0, 3))])
        for d in (-1, 1): [t.ponto(X + d * (larg + k), yt + 5 - (k * k) // 4, r[3 if d < 0 else 1]) for k in range(4)]
        if grande: t.faixa(X - larg, X + larg, yt + 6, '#e0a850'); [t.ponto(X + d * (larg + 3), yt + 5, '#ffe6a0') for d in (-1, 1)]
    yt = H - 9 - 25 * 10.4
    for j in range(24): t.caixa(X - (1 if j < 16 else 0), yt - j, X + (1 if j < 16 else 0), yt - j, '#e0a850' if j % 4 else '#fff0b0')
    for j in (4, 8, 12): t.faixa(X - 4 + j // 5, X + 4 - j // 5, yt - j, '#c07a30')
    return _fecha(t)


def _fecha(t, c='#0a0514'):
    H, W = t.a.shape; d = t.a > 0; q = np.pad(d, 1); v = (q | np.roll(q, 1, 0) | np.roll(q, -1, 0) | np.roll(q, 1, 1) | np.roll(q, -1, 1))[1:-1, 1:-1]; im = np.zeros((H, W, 4)); im[v, :3] = cor(c); im[v, 3] = 255; im[d, :3] = t.p[d]; return im


def piso(a):
    """Assoalho de cada ala: tampo em perspectiva, borda e o que há embaixo. 150 px, emenda com a parede."""
    W, H = 150, 58; t = Tela(W, H); g = np.random.default_rng(a)
    T1 = (('#2a1218', '#4a2226', '#743a34', '#a05c44', '#d08a5c'), ('#18241c', '#2c3c26', '#48582e', '#70803e', '#a4b45c'), ('#161e2a', '#28384a', '#425a6c', '#6a8894', '#a8c4c0'), ('#4a5698', '#7886c8', '#a8b6ea', '#d8e2ff', '#ffffff'), ('#180a30', '#2c1454', '#482680', '#6e42b4', '#a47ae6'))[a - 1]
    B2 = (('#0e060c', '#1e0e14', '#381a1e', '#5c2e2a', '#8a4c3c'), ('#0c1012', '#1a2018', '#2e3620', '#4c5630', '#768048'), ('#1c100c', '#3a2214', '#64401e', '#a06a2e', '#e8b85c'), ('#2a0c1a', '#5a1626', '#962632', '#d04a40', '#ff9474'), ('#0c0518', '#1c0c34', '#341a5c', '#5a3496', '#e0a850'))[a - 1]
    for x in range(W):
        for y in range(H):
            if y < 11:  # tampo: tábuas ou lajes fugindo para o fundo
                q = y / 10; tab = int((x - 75) / (1 + q * .22) + 75 + 1000) % 25; v = .40 + q * .42 - (.30 if tab == 0 else 0) + g.uniform(-.05, .05) - (.10 if (int(((x - 75) / (1 + q * .22) + 75) // 25) % 2) else 0); c = cx(T1, v + BAYER[y % 4, x % 4] * .12)
            elif y < 21: q = (y - 11) / 9; c = cx(B2, (1.0 if y == 11 else .62 - q * .34 + .05 * np.sin(x * .21 + y)) + BAYER[y % 4, x % 4] * .12); c = B2[0] if y == 20 else c
            else: q = (y - 21) / 36; viga2 = (x + 6) % 50 < 12; v = (.46 if viga2 else .16) - q * .42 - (.16 if viga2 and (x + 6) % 50 > 9 else 0); c = cx(B2, v + BAYER[y % 4, x % 4] * .10) if v > .02 else '#0c0818'
            t.ponto(x, y, c)
    for x in range(12, W, 25): t.caixa(x, 14, x + 2, 16, {1: '#e0a850', 2: '#c2e07a', 3: '#ffe098', 4: '#ffe6a0', 5: '#fff0b8'}[a]); t.ponto(x + 2, 16, B2[0])
    if a == 2: [t.caixa(x, 10 + (x * 7) % 3, x, 12 + (x * 13) % 6, ('#2e6632', '#4c8c3c', '#82b852')[(x * 5) % 3]) for x in range(0, W, 2)]
    if a == 4:
        for i in range(6): fumo(t, 12 + i * 25, 50, 9 + i % 3, ('#5a5cae', '#8488d2', '#b0b4ee', '#dce0ff', '#ffffff'), 300 + i)
    if a == 5: [t.ponto(x, 24 + (x * 11) % 26, '#b87c3a') for x in range(3, W, 9)]
    im = np.dstack([t.p, np.full((H, W), 255.0)]); return im


def pecas(prova=None):
    P = {}
    def guarda(n, im, ax=None, ay=None): a = im[..., 3] > 0; ys, xs = np.where(a); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = im.shape[:2]; P[n] = (np.clip(im, 0, 255).astype(np.uint8), w // 2 if ax is None else ax, h if ay is None else ay)
    for n, im in icones().items(): guarda(n, im)
    for n, im in (('ev_tanuki', tanuki()), ('ev_fiandeira', fiandeira()), ('ev_poco', poco()), ('ev_jizo', jizo_raspado()), ('ev_sino', sino_mudo()), ('ev_mesa', mesa()), ('ev_fogueira', fogueira()), ('t_torre', torre_inteira()), ('b_sino1', kanehime(1)), ('b_sino2', kanehime(2)), ('b_sino3', kanehime(3)), ('b_sino4', kanehime(4)), ('b_badalo', badalo()), ('b_kane', kane()), ('b_sinete', sinete())): guarda(n, im)
    for a in range(1, 6): guarda(f'w{a}_wall', piso(a), 75, 58)
    import treino; guarda('b_boneco', treino.boneco()); guarda('b_espada', treino.espada(), None, 50); guarda('tatame_wall', treino.tatame(), 75, 58)  # Sala de Treino
    L = sorted(P.items(), key=lambda q: -q[1][0].shape[0]); larg = 768; x = y = 1; rh = 0; pos = {}
    for n, (im, ax, ay) in L:
        h, w = im.shape[:2]
        if x + w + 1 > larg: x = 1; y += rh + 1; rh = 0
        pos[n] = (x, y); x += w + 1; rh = max(rh, h)
    o = np.zeros((y + rh + 1, larg, 4), np.uint8); META = {}
    for n, (im, ax, ay) in L: x, y = pos[n]; h, w = im.shape[:2]; o[y:y + h, x:x + w] = im; META[n] = [x, y, w, h, ax, ay]
    Image.fromarray(o).save(A / 'atlas5.png', optimize=True); (A / 'atlas5.js').write_text('window.ATLAS5_META=' + json.dumps(META, separators=(',', ':')) + ';\n'); print('atlas5', o.shape[1::-1], len(META), 'peças', (A / 'atlas5.png').stat().st_size // 1024, 'KB')
    if prova:
        k = 3; o = Image.new('RGBA', (1380, 1500), (58, 46, 84, 255)); x = y = 8; rh = 0
        for n in P:
            if n[:2] in ('r_', 'c_', 'p_') or n in ('t_luta', 't_elite', 't_chefe', 't_tesouro', 't_mercador', 't_descanso', 't_evento', 'v_vela', 'v_sal', 'ev_dado'): continue
            q = Image.fromarray(P[n][0]); q = q.resize((q.width * k, q.height * k), 0)
            if x + q.width > 1380: x = 8; y += rh + 10; rh = 0
            o.alpha_composite(q, (x, y)); x += q.width + 14; rh = max(rh, q.height)
        o.crop((0, 0, 1380, min(1500, y + rh + 8))).save(prova)


if __name__ == '__main__':
    q = [a for a in sys.argv[1:] if not a.startswith('--')] or ['ceu', 'alas', 'pecas']
    if 'ceu' in q: ceu_torre()
    for k in ALAS: ('alas' in q or k in q) and ALAS[k]()
    if 'pecas' in q: pecas(next((a[8:] for a in sys.argv if a.startswith('--prova=')), None))
