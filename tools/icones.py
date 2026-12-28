"""Ícones do jogo instalado (assets/icone-*.png): Ren diante do sol vermelho, desenhado pelo próprio jogo.
uso: python3 -m http.server 8765 &   e depois   python3 tools/icones.py"""
import base64, io, os
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ASSETS = Path(__file__).resolve().parents[1] / 'assets'
# a cena tem 128 px; a folga em volta serve ao ícone recortado pelo Android, que come até 20% da borda
JS = """(folga) => {
 const N = 128 + 2 * folga, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(folga, folga);
 const ceu = [['#120a2a', -folga], ['#1d0f3c', 26], ['#331548', 50], ['#571b48', 74], ['#7d2444', 94]], cor = (y) => ceu.filter((q) => y >= q[1]).pop()[0];
 ceu.forEach(([k, y], i) => { g.fillStyle = k; g.fillRect(-folga, y, N, N); if (i) for (let x = -folga; x < N; x += 2) { g.fillRect(x, y - 1, 1, 1); if (x % 4 === 0) g.fillRect(x + 1, y - 2, 1, 1); } });
 const X = 66, Y = 57, meia = (r, y) => (Math.abs(y) > r ? -1 : Math.floor(Math.sqrt(r * r - y * y) - 0.3)), disco = (r, k) => { g.fillStyle = k; for (let y = -r; y <= r; y++) { const w = meia(r, y); if (w > 0) g.fillRect(X - w, Y + y, 2 * w + 1, 1); } };
 disco(45, '#8c1a2e'); disco(43, '#d23a35'); disco(38, '#e4523a');
 for (let y = 70, h = 1; y < 104; y += 6, h = Math.min(4, h + 1)) for (let k = 0; k < h; k++) { const w = meia(45, y + k - Y); if (w > 0) { g.fillStyle = cor(y + k); g.fillRect(X - w, y + k, 2 * w + 1, 1); } }
 g.fillStyle = '#1a0c28'; for (let x = -folga; x < N; x++) { const h = 9 + 7 * Math.sin(x * 0.05 + 1) + 4 * Math.sin(x * 0.13); g.fillRect(x, Math.round(108 - h), 1, 40); }
 g.fillStyle = '#0d0819'; g.fillRect(-folga, 107, N, N);
 const P = V2.poses, s = P.make(V2.HEROES[0], 'idle', 0, 6, [-1, -1, -1]);
 for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { const m = document.createElement('canvas'); m.width = s.width; m.height = s.height; const q = m.getContext('2d'); q.drawImage(s, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#12071c'; q.fillRect(0, 0, m.width, m.height); g.drawImage(m, 61 - P.X + dx, 115 - P.Y + dy); }
 g.drawImage(s, 61 - P.X, 115 - P.Y); return c.toDataURL();
}"""
def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('CHROME')); p = b.new_page()
        p.goto('http://localhost:8765/index.html'); p.wait_for_function('window.V2 && V2.ready()')
        cena, larga = [Image.open(io.BytesIO(base64.b64decode(p.evaluate(JS, f).split(',')[1]))).convert('RGBA') for f in (0, 16)]; b.close()
    base = cena.resize((512, 512), Image.NEAREST)
    m = Image.new('L', (2048, 2048), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 2047, 2047), 430, fill=255)
    redondo = base.copy(); redondo.putalpha(m.resize((512, 512), Image.LANCZOS))
    redondo.save(ASSETS / 'icone-512.png', optimize=True)
    redondo.resize((192, 192), Image.LANCZOS).save(ASSETS / 'icone-192.png', optimize=True)
    base.convert('RGB').resize((180, 180), Image.LANCZOS).save(ASSETS / 'icone-180.png', optimize=True)
    larga.convert('RGB').resize((640, 640), Image.NEAREST).resize((512, 512), Image.LANCZOS).quantize(128).save(ASSETS / 'icone-mascara.png', optimize=True)
    for f in sorted(ASSETS.glob('icone-*.png')): print(f.name, Image.open(f).size, f.stat().st_size)
if __name__ == '__main__': main()
