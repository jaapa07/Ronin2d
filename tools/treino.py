"""Pinta a Sala de Treino (arte original, gerada por código): a parede do dojo, o tatame e o boneco de palha.

Uso: python3 tools/treino.py [--prova=arquivo.png]   (o boneco e o tatame entram no atlas5: python3 tools/torre.py pecas)
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
from cenarios import BAYER, cor, Tela, salva
from torre import cx, coluna, viga, tabuas, lanterna, abre, Peca, bayer, MAD, VERM, OSSO, PALHA, PRETO, OURO, BRANCO, FERRO, VERDE

CHAO = 159; MADEIRA_CLARA = ('#2a1810', '#54341c', '#8a5c34', '#bc8a54', '#e8bc84', '#ffe0ac')
M = ('#120a10', '#24141a', '#3e2326', '#5f3a34', '#86563f', '#b27c52'); E = ('#0d070d', '#1b1016', '#2d1b20', '#452b2b', '#5f4036')
CAL = ('#33283a', '#443440', '#574448', '#6e5850', '#8a705c', '#aa8c6a', '#caa97c')  # reboco à luz de lanterna


def reboco(t, x0, x1, y0, y1, luz):
    """Parede clara com manchas suaves; `luz` = lista de (x, y, raio) das lanternas."""
    g = np.random.default_rng(x0); n = g.uniform(-1, 1, (y1 - y0 + 9, x1 - x0 + 9))
    for _ in range(3): n = (n + np.roll(n, 1, 0) + np.roll(n, 1, 1) + np.roll(n, -1, 0) + np.roll(n, -1, 1)) / 5
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            v = .22 + n[y - y0, x - x0] * .10 - (y - y0) / (y1 - y0) * .08 + max([(1 - min(1, np.hypot(x - a, (y - b) * 1.1) / r)) ** 1.3 * .70 for a, b, r in luz] + [0]); t.ponto(x, y, cx(CAL, v + BAYER[y % 4, x % 4] * .12))


def shoji(t, x0, x1, y0, y1, aberto):
    """Janela com duas folhas de papel; `aberto` = fração do vão por onde se vê o jardim."""
    m = (x0 + x1) // 2; v = int((x1 - x0) / 2 * aberto); abre(t, (slice(y0, y1 + 1), slice(m - v, m + v + 1)))
    for a, b in ((x0, m - v), (m + v, x1)):
        for y in range(y0, y1 + 1):
            for x in range(a, b + 1): j = (x - a) % 9 == 0 or (y - y0) % 13 == 0 or x == b; t.ponto(x, y, M[2] if j else cx(('#4e5a92', '#7884ba', '#a4aedc', '#cdd6f4', '#eef4ff'), .86 - abs(x - m) / (x1 - x0) * .9 - (y - y0) / (y1 - y0) * .26 + BAYER[y % 4, x % 4] * .15))
    for y in range(y0, y1 + 1):
        for x in (m - v, m + v): t.ponto(x, y, M[4]); t.ponto(x + (1 if x > m else -1), y, M[1])


def pincel(t, P, c, n=1):
    """Traço de pincel: pontos (x, y, largura), com a borda meio seca."""
    g = np.random.default_rng(n)
    for (x0, y0, w0), (x1, y1, w1) in zip(P, P[1:]):
        k = int(max(abs(x1 - x0), abs(y1 - y0)) * 3) + 1
        for i in range(k + 1):
            u = i / k; x, y, w = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, w0 + (w1 - w0) * u
            for a in np.arange(-w, w + .3, .5):
                for b in np.arange(-w, w + .3, .5):
                    if a * a + b * b <= w * w and (a * a + b * b < w * w * .7 or g.random() < .8): t.ponto(x + a, y + b, c)


def sala():
    W, H = 450, 166; t = Tela(W, H)
    # tábuas baixas, reboco em cima
    luz = [(75, 47, 50), (150, 47, 50), (300, 47, 50), (375, 47, 50), (225, 40, 62)]
    reboco(t, 0, W - 1, 13, 118, luz); tabuas(t, 0, W - 1, 122, H - 1, E, 10, 3, .50); viga(t, 0, W - 1, 118, 123, M, 2)
    # duas janelas para o jardim
    for a in (81, 306): t.caixa(a, 32, a + 62, 117, M[1]); shoji(t, a + 2, a + 60, 34, 104, .50); viga(t, a - 1, a + 63, 30, 33, M, a); viga(t, a - 1, a + 63, 105, 109, M, a + 1); [t.caixa(a + q, 110, a + q + 1, 117, M[3]) for q in range(3, 62, 7)]
    # nicho central: pergaminho com "coração", arranjo e vela
    x0, x1 = 170, 280; t.caixa(x0 - 4, 24, x1 + 4, 121, M[1])
    for y in range(28, 114):
        for x in range(x0, x1 + 1): d = min(x - x0, x1 - x, 14) / 14; t.ponto(x, y, cx(('#1c1620', '#33262c', '#54403c', '#7c6250', '#a4866a'), .20 + d * .34 + max(0, 1 - np.hypot(x - 225, (y - 62) * .9) / 58) * .42 + BAYER[y % 4, x % 4] * .13))
    viga(t, x0 - 4, x1 + 4, 24, 28, M, 7); viga(t, x0 - 4, x1 + 4, 112, 118, MADEIRA_CLARA, 3); coluna(t, x0 - 3, 2, 28, 118, M, 1); coluna(t, x1 + 3, 2, 28, 118, M, 4)
    a, b = 201, 249; t.caixa(a - 3, 31, b + 3, 101, '#2a3a6a'); t.caixa(a - 3, 31, b + 3, 33, '#c89a4a'); t.caixa(a - 3, 99, b + 3, 101, '#c89a4a')
    for y in range(37, 96):
        for x in range(a, b + 1): t.ponto(x, y, cx(('#b8a07c', '#d8c49c', '#f0e2c0', '#fbf4de'), .80 - abs(x - 225) / 48 * .5 - (y - 37) / 120 + BAYER[y % 4, x % 4] * .2))
    t.caixa(a - 6, 29, b + 6, 31, M[4]); t.caixa(a - 6, 101, b + 6, 103, M[4]); [t.caixa(q, 28, q + 1, 104, '#e0b060') for q in (a - 7, b + 6)]; pincel(t, [(225, 24, .5), (225, 29, .5)], M[4])
    T = '#17101c'
    pincel(t, [(208, 66, 1.4), (206, 73, 2.6), (208, 78, 1.2)], T, 1); pincel(t, [(216, 56, 1.6), (216, 70, 2.3), (219, 78, 2.5), (227, 81, 2.4), (237, 79, 2.6), (239, 72, 1.4), (237, 69, .8)], T, 2)
    pincel(t, [(223, 52, 1.2), (227, 60, 2.6), (228, 63, 1.4)], T, 3); pincel(t, [(238, 55, 1.2), (243, 63, 2.7), (243, 66, 1.3)], T, 4); t.caixa(240, 87, 245, 92, '#c8362a'); t.caixa(242, 88, 243, 91, '#f0c0a0')
    # vaso com pinheiro torto e castiçal
    for k in range(20): pincel(t, [(262 + 3 * np.sin(k * .3), 104 - k, 1.1), (262 + 3 * np.sin(k * .3 + .3), 103 - k, 1)], '#5a3424')
    for (px, py, l) in ((254, 90, 8), (268, 84, 9), (260, 78, 7)):
        for j in range(4): [t.ponto(px + i, py - j, ('#1e4a34', '#2f6a42', '#58945a')[int(np.clip(j * .7 + (i % 3 == 0), 0, 2))]) for i in range(-int(l * np.sqrt(1 - (j / 4) ** 2)), int(l * np.sqrt(1 - (j / 4) ** 2)) + 1)]
    for j in range(7): t.faixa(262 - 7 + j // 3, 262 + 7 - j // 3, 105 + j, ('#6a8ac0', '#4a68a4', '#35508a', '#2a3f70')[j // 2])
    for j in range(16): t.caixa(186, 96 + j, 187, 96 + j, '#8a6a3a'); t.faixa(182, 191, 111, '#5a4024')
    t.caixa(184, 88, 189, 95, '#f0e4c8'); t.ponto(186, 86, '#ffd060'); t.ponto(187, 85, '#fff4c0'); t.ponto(186, 85, '#fff4c0'); t.ponto(187, 86, '#ff9a3a'); t.brilho(187, 86, 20, '#ffb050', .5)
    # suporte de armas à esquerda
    for x in (12, 62): coluna(t, x, 2, 48, 118, M, x); t.caixa(x - 5, 116, x + 5, 120, M[2])
    for i, (y, c, l) in enumerate(((58, '#c0905a', 0), (70, '#a87848', 1), (82, '#d0a066', 0), (94, '#8a5a3a', 1))):
        [t.caixa(x - 1, y + 1, x + 3, y + 3, M[4]) for x in (12, 60)]
        for x in range(5, 70): t.caixa(x, y - 1 - (abs(x - 37) // 16 == 2), x, y - (abs(x - 37) // 16 == 2), c); t.ponto(x, y - 2 - (abs(x - 37) // 16 == 2), '#f0d09a')
        q = 50 if l else 18; t.caixa(q, y - 3, q + 1, y + 1, '#2a1a1c'); [t.ponto(q + (4 if l else -4) + k * (2 if l else -2), y - 1, '#5a2a2c') for k in range(4)]
    # tambor à direita
    X, Y = 412, 84; [pincel(t, [(X + d * 16, Y + 14, 2.4), (X + d * 25, 119, 2.6)], M[3], 3 + d) for d in (-1, 1)]; pincel(t, [(X - 22, 108, 1.7), (X + 22, 108, 1.7)], M[4], 2)
    for y in range(Y - 31, Y + 32):
        for x in range(X - 31, X + 32):
            d = np.hypot(x - X, y - Y)
            if d > 30: continue
            if d > 25: c = cx(('#3a1014', '#6a1c1e', '#9c3028', '#c85038'), .66 - (y - Y) / 62 - (x - X) / 90 + BAYER[y % 4, x % 4] * .18)
            else: c = cx(('#a08058', '#c8a878', '#e4cc9c', '#f6e6c2'), .74 - (x - X) / 60 - (y - Y) / 60 + BAYER[y % 4, x % 4] * .15)
            t.ponto(x, y, c)
    for k in range(20): a = k * np.pi / 10; t.caixa(X + np.cos(a) * 27.4 - .5, Y + np.sin(a) * 27.4 - .5, X + np.cos(a) * 27.4 + .5, Y + np.sin(a) * 27.4 + .5, '#f0c060')
    for r0 in range(3):  # três vírgulas que giram
        for k in range(34): u = k / 33; a = r0 * 2.094 + u * 2.6 - .4; r = 6 + u * 9.5; w = 4.2 * (1 - u) ** .8 + .4; pincel(t, [(X + np.cos(a) * r, Y + np.sin(a) * r, w), (X + np.cos(a) * r, Y + np.sin(a) * r, w)], '#241820', k)
    # placas com os nomes dos alunos no alto
    for i in range(9): x = 178 + i * 11; t.caixa(x, 15, x + 6, 22, M[1]); t.caixa(x + 1, 15, x + 5, 21, ('#c89a5c', '#b48448', '#d8ae70')[i % 3]); [t.ponto(x + 3 + (j % 2), 16 + j * 2, '#2a1814') for j in range(3)]
    viga(t, 0, W - 1, 0, 13, M, 1); [(t.caixa(x, 9, x + 6, 15, E[1]), t.caixa(x + 1, 9, x + 5, 14, M[3]), t.faixa(x + 1, x + 5, 9, M[5])) for x in range(4, W, 18) if not 165 < x < 285]
    for x in (0, 75, 150, 300, 375): coluna(t, x, 4, 0, CHAO, M, x // 75); t.caixa(x - 5, CHAO - 7, x + 5, CHAO, '#2a2230'); t.faixa(x - 5, x + 5, CHAO - 7, '#6a5a70')
    for x in (75, 150, 300, 375): lanterna(t, x + (9 if x in (75, 300) else -9), 40, 11, 15, brilho='#ffb060', r=30); viga(t, min(x, x + (9 if x in (75, 300) else -9)), max(x, x + (9 if x in (75, 300) else -9)), 30, 32, M, 1)
    t.caixa(0, CHAO + 1, W - 1, H - 1, '#120a10'); salva('treino_sala', t.imagem(), 128)


def tatame():
    """Esteira de palha com barra de tecido, em perspectiva. 150 px, emenda com a parede."""
    W, H = 150, 58; t = Tela(W, H); P = ('#4a4a24', '#6e6a34', '#94894a', '#b8a864', '#d8ca8a'); B = ('#141a30', '#24305a', '#3a4c86', '#5a70b0')
    for x in range(W):
        for y in range(H):
            if y < 12: q = y / 11; X = (x - 75) / (1 + q * .22) + 75; j = abs((X + .5) % 75 - 37.5) > 35.6; v = .42 + q * .36 + (.10 if int(X * 1.0 + 1000) % 3 == 0 else -.05) - (.12 if y % 3 == 0 else 0); c = cx(B, .30 + q * .4 + (.25 if (int(X) + y) % 4 == 0 else 0)) if j else cx(P, v + BAYER[y % 4, x % 4] * .12)
            elif y < 15: c = cx(B, (.62, .40, .16)[y - 12] + BAYER[y % 4, x % 4] * .1)
            elif y < 25: q = (y - 15) / 9; c = cx(M, (.92 if y == 15 else .60 - q * .34 + .05 * np.sin(x * .21 + y)) + BAYER[y % 4, x % 4] * .12); c = M[0] if y == 24 else c
            else: q = (y - 25) / 32; v2 = (x + 6) % 50 < 12; v = (.40 if v2 else .12) - q * .40; c = cx(M, v + BAYER[y % 4, x % 4] * .10) if v > .02 else '#0c0818'
            t.ponto(x, y, c)
    for x in range(12, W, 25): t.caixa(x, 18, x + 2, 20, '#d8a04a'); t.ponto(x + 2, 20, M[0])
    return np.dstack([t.p, np.full((H, W), 255.0)])


def boneco():
    """Espantalho de treino: palha amarrada num poste, alvo no peito, chapéu e o rosto feito com letras."""
    W, H = 74, 92; X = 37; q = Peca(W, H); g = np.random.default_rng(3); CORDA = ('#4a2c14', '#7a4e24', '#ac7838', '#d8a858', '#f4d898')
    q.poli([(X - 17, 85), (X + 17, 85), (X + 20, 91), (X - 20, 91)], MAD, 2.4).capsula(X, 58, X, 88, 3.4, MAD)  # base e poste
    q.capsula(6, 44, 68, 44, 2.5, MAD)  # travessa dos braços
    for s in (-1, 1):  # mangas de palha com pontas soltas
        q.capsula(X + s * 13, 43, X + s * 25, 44, 6.4, PALHA, 5); [q.capsula(X + s * 25, 44 + d * .5, X + s * (31 + g.random() * 3), 44 + d * 1.3, 1.2, PALHA, .5, linha=False) for d in (-4, -2, 0, 2, 4)]; q.capsula(X + s * 23.5, 38.6, X + s * 23.5, 49.4, 1.3, CORDA)
    d = (np.abs(q.X - X) < 14.4 + 2.6 * np.sin((q.Y - 32) / 36 * np.pi)) & (q.Y > 33) & (q.Y < 71); q.parte(d, np.sqrt(np.clip(1 - ((q.X - X) / 18.5) ** 2, 0, 1)) * 16 + .8 * np.sin(q.X * 2.2 + np.sin(q.Y * .16) * 1.2), PALHA, amb=.24)
    for i in range(19): x = X - 16 + i * 1.8; q.capsula(x, 69, x + (x - X) * .16 + g.uniform(-1, 1), 75 + g.random() * 4, 1.1, PALHA, .4, linha=False)  # barra desfiada
    for i in range(40): x, y = X + g.uniform(-15, 15), g.uniform(36, 66); q.risco([(x, y), (x + g.uniform(-.8, .8), y + g.uniform(3, 6))], '#94682a' if i % 3 else '#fff0b8')
    for y in (37, 53.5, 67): q.capsula(X - 16, y, X + 16, y + .6, 1.7, CORDA); [q.risco([(X - 15 + k * 3, y - 1.4), (X - 14 + k * 3, y + 1.8)], '#7a4e24') for k in range(11)]
    # alvo pintado no peito
    r = np.hypot(q.X - X, (q.Y - 45.4) * 1.05); [q.pinta((r < a) & (r >= b), c) for a, b, c in ((7.4, 5.2, '#c4262e'), (5.2, 3.0, '#f4e6c8'), (3.0, 0, '#c4262e'))]
    # cabeça de pano, nó no pescoço e o rosto
    q.capsula(X - 6, 33, X + 6, 33, 2.4, VERM); q.poli([(X + 4, 33), (X + 13, 39), (X + 10, 42), (X + 3, 36)], VERM, 1.5)
    q.disco(X, 21, 12.4, ('#6a5242', '#a88c6c', '#d8c09a', '#f4e6c8', '#fffaf0'), 12, amb=.34)
    TT = '#1c1420'
    for s in (-1, 1):
        ex = X + s * 5; q.risco([(ex - 2.4, 17.4), (ex, 15.8), (ex + 2.6, 17.6)], TT); q.risco([(ex + s * .4 - 1.6, 21), (ex + s * .4 + 1.4, 20.6)], TT); q.risco([(ex + s * .4, 19.4), (ex + s * .4 - .6, 23), (ex + s * .4 + 1.8, 22)], TT)
    q.risco([(X - .4, 19.4), (X - 1.4, 25), (X + 1.6, 25.4)], TT); q.risco([(X - 3.4, 28.4), (X - .6, 27.6), (X + 3.2, 28.6)], TT); q.disco(X - 9.4, 25, 1.7, VERM, 1.1, linha=False).disco(X + 9.4, 25, 1.7, VERM, 1.1, linha=False)
    # chapéu cônico
    q.parte((q.Y > 1) & (q.Y < 17.4 - .008 * (q.X - X) ** 2 + 1) & (np.abs(q.X - X) < 1.4 + (q.Y - 1) * 1.62), 13 - np.abs(q.X - X) * .32 - (q.Y - 1) * .22, PALHA, amb=.34); [q.risco([(X, 2), (X + e, 15.6)], '#94682a') for e in (-20, -13, -6, 0, 6, 13, 20)]; q.risco([(X - 21, 14.6), (X - 10, 16.6), (X, 17), (X + 10, 16.6), (X + 21, 14.6)], '#5a3c18')
    return q.fim()


def espada():
    """Espada de bambu do boneco, na vertical; o eixo é o cabo."""
    q = Peca(15, 58); BAM = ('#5a4a1c', '#8e7a30', '#c4ae54', '#e8d888', '#fff8cc')
    q.capsula(7.5, 3, 7.5, 40, 2.5, BAM); [q.risco([(5, y), (10, y)], '#5a4a1c') for y in (13, 24, 34)]; q.risco([(7.5, 3), (7.5, 40)], '#8e7a30'); q.capsula(7.5, 44, 7.5, 54, 2.4, OSSO); [q.risco([(5, 45 + i * 3), (10, 47 + i * 3)], '#6a2a2a') for i in range(3)]; q.capsula(2.4, 41.6, 12.6, 41.6, 1.6, VERM)
    return q.fim()


if __name__ == '__main__':
    sala(); p = next((a[8:] for a in sys.argv if a.startswith('--prova=')), None)
    if p:
        o = Image.new('RGBA', (900, 720), (40, 46, 92, 255)); s = Image.open(Path(__file__).resolve().parents[1] / 'assets' / 'treino_sala.png').convert('RGBA'); o.alpha_composite(s.resize((900, s.height * 2), 0), (0, 0))
        f = Image.fromarray(np.clip(tatame(), 0, 255).astype(np.uint8)); [o.alpha_composite(f.convert('RGBA'), (x, 312)) for x in range(0, 900, 150)]
        for i, (im, k) in enumerate(((boneco(), 1), (boneco(), 3), (espada(), 3))): b = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); b = b.resize((b.width * k, b.height * k), 0); o.alpha_composite(b, ((430, 318 - b.height), (60, 400), (330, 420))[i])
        o.save(p)
