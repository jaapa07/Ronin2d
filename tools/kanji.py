"""Gera assets/kanji.png: os ideogramas pintados a pincel das entradas de chefe e das aberturas de fase.
Cada um ocupa uma casa de 72x72, em branco; o jogo dá a cor. Assim não dependem de a fonte existir no aparelho.
A fonte é a Yuji Boku, de Kinuta Font Factory (licença SIL OFL 1.1):  npm pack @fontsource/yuji-boku
uso: python3 tools/kanji.py <pasta do pacote descompactado>"""
import base64, os, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import io
RAIZ = Path(__file__).resolve().parents[1]
# mesma ordem de KANJI em src/cinema.js
LETRAS = '浪影鬼岩将骸魔龍翼蛟鏡炉面鐘' + '灯門桜寺墓月湖雪火宮塔闘道' + '勝敗'
CASA, COL = 72, 6

def main():
    pasta = Path(sys.argv[1]); css = (pasta / '400.css').read_text() if (pasta / '400.css').exists() else (pasta / 'index.css').read_text()
    faces = []
    for bloco in re.findall(r'@font-face\s*\{.*?\}', css, re.S):
        faixa = re.search(r'unicode-range:\s*([^;]+);', bloco); arq = re.search(r'url\(\./files/([^)]+\.woff2)\)', bloco)
        if not faixa or not arq: continue
        def tem(c):
            for f in faixa.group(1).split(','):
                f = f.strip()[2:]; a, b = (f.split('-') + [f])[:2]
                if int(a, 16) <= ord(c) <= int(b, 16): return True
        if any(tem(c) for c in LETRAS):
            dado = base64.b64encode((pasta / 'files' / arq.group(1)).read_bytes()).decode()
            faces.append(f"@font-face{{font-family:Yuji;src:url(data:font/woff2;base64,{dado}) format('woff2');unicode-range:{faixa.group(1)}}}")
    linhas = -(-len(LETRAS) // COL)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('CHROME')); p = b.new_page()
        p.set_content('<style>' + ''.join(faces) + '</style><canvas></canvas>')
        url = p.evaluate("""async ([L, Q, C, N]) => { await Promise.all([...L].map((c) => document.fonts.load('64px Yuji', c))); const c = document.querySelector('canvas'); c.width = Q * C; c.height = Q * N; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '66px Yuji';
          [...L].forEach((t, i) => { const m = g.measureText(t), x = (i % C + 0.5) * Q, y = (Math.floor(i / C) + 0.5) * Q; g.fillText(t, x + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }); return c.toDataURL(); }""", [LETRAS, CASA, COL, linhas])
        ruins = p.evaluate("(L) => [...L].filter((c) => !document.fonts.check('64px Yuji', c))", LETRAS); b.close()
    assert not ruins, ruins
    im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 168 else 150 if v > 96 else 70 if v > 44 else 0)  # quatro níveis: borda de pincel seco, sem serrilha borrada
    im = Image.new('RGBA', im.size, (255, 255, 255, 0)); im.putalpha(a); im.quantize(8, method=Image.Quantize.FASTOCTREE).save(RAIZ / 'assets' / 'kanji.png', optimize=True); print(im.size, len(LETRAS), (RAIZ / 'assets' / 'kanji.png').stat().st_size, 'bytes')

if __name__ == '__main__': main()
