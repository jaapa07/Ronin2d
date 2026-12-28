// Fluidez: golpes e notas nascem num trabalhador separado, iguais aos do quadro; sem Worker tudo continua funcionando;
// as portas da passagem seguram a fase até os desenhos ficarem prontos; telas rápidas não redesenham quadro repetido; e o jogo
// funciona onde o navegador não deixa ler os pontos das imagens.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const ok = (c, m, x) => { if (!c) errs.push('FALHOU: ' + m + (x === undefined ? '' : ' ' + JSON.stringify(x))); else console.log('ok', m); };
  const abre = async (sem) => { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n')[1])); if (sem) await p.addInitScript(sem); await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.V2 && V2.ready()); await p.evaluate(() => { V2.save.heroes = V2.HEROES.map((h) => h.key); V2.save.tip = 99; }); return p; };
  const SEMW = () => { window.Worker = undefined; }, QUEBRA = () => { const W = window.Worker; window.Worker = function () { return new W(URL.createObjectURL(new Blob(['throw new Error("quebrou")'], { type: 'text/javascript' }))); }; };
  const T = [['fogo', 'arco', 61, 43, 2], ['gelo', 'giro', 52, 40, 0], ['raio', 'impacto', 30, 30, 1], ['sombra', 'estocada', 54, 8, 0], ['terra', 'queda', 60, 50, 3], ['luz', 'subida', 44, 66, 0]];
  const soma = (T) => { const px = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0; return c.width + 'x' + c.height + ':' + h; }; return T.map(([e, s, a, c, st]) => [0, 2, 5, 7].map((i) => px(RoninGolpes.make(e, s, i, a, c, st))).join()).join('|'); };
  const [p, q, r] = await Promise.all([abre(), abre(SEMW), abre(QUEBRA)]);

  // ---- golpes
  const g = await p.evaluate(async (T) => { const G = RoninGolpes; for (const t of T) G.pede(t[0], t[1], t[2], t[3], t[4]); const t0 = performance.now(); while (G.espera && performance.now() - t0 < 8000) await new Promise((f) => setTimeout(f, 10)); return { fora: G.fora, espera: G.espera, n: G.size() }; }, T);
  const A = await p.evaluate(soma, T), depois = await p.evaluate(() => RoninGolpes.size()), B = await q.evaluate(soma, T);
  ok(g.fora && !g.espera && depois === g.n, 'o trabalhador pinta os golpes antes da hora', [g, depois]); ok(A === B, 'golpe do trabalhador é idêntico ao do quadro');
  ok(await q.evaluate(() => RoninGolpes.pede('fogo', 'arco', 99, 99, 0) === false && !RoninGolpes.fora), 'sem Worker, o golpe nasce no quadro');
  ok(await p.evaluate(async () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 200; const cheio = () => x.getImageData(0, 0, 200, 200).data.some((v) => v); RoninGolpes.draw(x, 'vento', 'arco', 0.4, 100, 100, 70, 52); const antes = cheio(); const t0 = performance.now(); while (RoninGolpes.espera && performance.now() - t0 < 5000) await new Promise((f) => setTimeout(f, 10)); RoninGolpes.draw(x, 'vento', 'arco', 0.4, 100, 100, 70, 52); return !antes && cheio(); }), 'golpe que faltava aparece assim que chega, sem travar');

  // ---- notas: com trabalhador, sem, e com um que quebra
  for (const [w, n, fora] of [[p, 'com trabalhador', true], [q, 'sem Worker', false], [r, 'com trabalhador quebrado', false]]) {
    await w.keyboard.press('ArrowDown'); let m = null; try { await w.waitForFunction(() => V2.music() && V2.music().tocando && V2.music().notes > 8, null, { timeout: 9000 }); m = await w.evaluate(() => V2.music()); } catch (e) { m = await w.evaluate(() => V2.music()); }
    ok(m && m.tocando && m.notes > 8 && m.fora === fora && m.track === 'titulo', 'a música toca ' + n, m);
  }
  await p.waitForFunction(() => V2.music().espera === 0, null, { timeout: 9000 }).catch(() => {}); ok(await p.evaluate(() => V2.music().espera === 0), 'todas as notas pedidas chegam', await p.evaluate(() => V2.music()));

  // ---- portas: a fase só começa a andar depois do preparo, e ele tem hora para acabar
  for (const [w, n] of [[p, 'com trabalhador'], [r, 'sem ele']]) {
    const d = await w.evaluate(async () => { const t0 = performance.now(); let n = 0, q = 0; V2.J.passagem(() => { V2.start(3); n = V2.fila; q = performance.now(); }); let parado = true; await new Promise((f) => { const v = () => { if (V2.game && V2.scene === V2.scenes.stageScene && V2.game.frame > 3) return f(); if (performance.now() - t0 > 9000) return f(); setTimeout(v, 4); }; v(); }); return { fila: n, abre: V2.fila, segurou: Math.round(performance.now() - q) }; });
    ok(d.fila > 50 && d.abre < d.fila && d.segurou < 3000, 'as portas esperam o preparo ' + n, d);
  }
  // ---- ritmo, com um relógio simulado: um passo por quadro em 60 Hz mesmo com o relógio tremendo, um a cada dois em 120 Hz,
  // sem desenhar de novo o quadro repetido, e sem câmera rápida depois de um trecho pesado
  const k = await abre(() => { window.requestAnimationFrame = (f) => { window.__raf = f; return 1; }; });
  const v = await k.evaluate(() => {
    let t = performance.now() + 50, s = 7, desenhos = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, PASSO = 1000 / 60, r = {};
    const cv = document.getElementById('cv').getContext('2d'), f0 = cv.fillRect; cv.fillRect = function (...a) { if (a[0] === 0 && a[1] === 0 && this.fillStyle === '#07070f') desenhos++; return f0.apply(this, a); };
    const quadro = (d) => { t += d; const a = V2.game.frame, f = window.__raf; f(t); return V2.game.frame - a; };
    const mede = (d) => { const soma = {}; let q = 0; for (let f = 0; f < 6; f++) { V2.start(0); V2.game.team.forEach((h) => { h.hp = h.maxHp = 1e6; }); quadro(3 + f * 2.7); quadro(PASSO); desenhos = 0; for (let i = 0; i < 120; i++) { const n = quadro(d(i)); soma[n] = (soma[n] || 0) + 1; } q += desenhos; } return { soma, desenhos: q }; };
    r.treme = mede(() => PASSO + (rnd() - 0.5)); r.safari = mede((i) => Math.round((i + 1) * PASSO) - Math.round(i * PASSO)); r.rapida = mede(() => PASSO / 2 + (rnd() - 0.5) * 0.4); r.lenta = mede(() => PASSO * 2);
    V2.start(0); for (let i = 0; i < 60; i++) quadro(95); r.depois = []; for (let i = 0; i < 30; i++) r.depois.push(quadro(PASSO)); cv.fillRect = f0; return r;
  });
  const so = (q, ...n) => Object.keys(q.soma).every((x) => n.includes(+x));
  ok(so(v.treme, 1) && so(v.safari, 1), 'tela de 60 Hz: um passo por quadro, mesmo com o relógio tremendo', [v.treme, v.safari]);
  ok(v.rapida.soma[0] === 360 && v.rapida.soma[1] === 360 && v.rapida.desenhos === 360, 'tela de 120 Hz: mesma velocidade, sem redesenhar quadro repetido', v.rapida);
  ok(so(v.lenta, 2), 'tela de 30 quadros: dois passos por quadro', v.lenta); ok(v.depois.slice(2).every((n) => n === 1), 'depois de um trecho pesado o jogo não corre', v.depois);
  // ---- página aberta direto do disco ou num quadro isolado: o navegador não deixa ler os pontos das imagens, e nada pode sumir
  const z = await abre(() => { CanvasRenderingContext2D.prototype.getImageData = () => { throw new DOMException('imagem de outro site', 'SecurityError'); }; });
  const y = await z.evaluate(() => { window.__manual = true; const c = V2.CH3.vidro(V2.HEROES[0], 'cut', 3, 'veu'); let n = 0; for (const f of [7, 8, 9]) { V2.start(f); V2.game.team.forEach((h) => { h.hp = h.maxHp = 1e6; }); V2.K.ArrowRight = true; for (let i = 0; i < 8; i++) { V2.step(40); n++; } V2.K.ArrowRight = false; } return { vidro: c.width > 20, n, quadro: V2.game.frame }; });
  ok(y.vidro && y.n === 24 && y.quadro > 200, 'sem poder ler pixels, o Capítulo 3 é desenhado inteiro', y);
  await b.close(); console.log(errs.length ? errs.join('\n') : 'FLUIDEZ OK'); process.exit(errs.length ? 1 : 0);
})();
