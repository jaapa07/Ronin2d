// Trilha autoral: cada cena, fase e chefe pede sua faixa; a luta sobe a camada de tambores e o estilo alto (ou o chefe ferido) liga o clímax;
// o botão Música desliga só a trilha, disparos soam pelo elemento, as partituras fecham, as notas saem afinadas e nenhuma faixa estoura.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const ok = (c, m, x) => { if (!c) errs.push('FALHOU: ' + m + (x === undefined ? '' : ' ' + JSON.stringify(x))); else console.log('ok', m); };
  const abre = async () => { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => errs.push(e.message)); await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.V2 && V2.ready()); return p; };

  const cenas = async () => {
    const p = await abre(); await p.keyboard.press('ArrowDown'); // gesto: cria o áudio e a trilha
    await p.waitForFunction(() => V2.audio().loaded === V2.audio().total, null, { timeout: 10000 });
    await p.evaluate(() => {
      window.__manual = true; window.S = V2.scenes; V2.save.heroes = V2.HEROES.map((h) => h.key); V2.save.tip = 99; V2.save.team = ['ren']; V2.step();
      window.faixa = () => V2.music().track; window.vazia = (i) => { V2.start(i); V2.game.talk = null; V2.game.enemies.length = 0; V2.game.waveDelay = 1e9; V2.step(); };
    });
    const f = await p.evaluate(() => {
      const o = { titulo: faixa() }; V2.setScene(S.village); V2.step(); o.vila = faixa(); V2.setScene(S.mapScene); V2.step(); o.mapa = faixa(); o.fases = V2.STAGES.map((s, i) => { vazia(i); return faixa(); }); vazia(99); o.arena = faixa();
      V2.setScene(V2.TREINO.entrada); V2.step(); o.treinoEntrada = [faixa(), V2.music().inten]; V2.setScene(V2.TR.entrada); V2.step(); o.torreEntrada = [faixa(), V2.music().inten]; V2.setScene(V2.C3.epilogo); V2.step(); o.epilogo = faixa(); V2.setScene(S.titleScene); V2.step(); return o;
    });
    ok(f.titulo === 'titulo' && f.vila === 'vila' && f.mapa === 'mapa' && f.epilogo === 'epilogo' && f.treinoEntrada.join() === 'treino,0.25' && f.torreEntrada.join() === 'torre,0.25', 'cada cena toca a sua faixa', f);
    ok(f.fases.join() === 'batalha1,batalha1,batalha1,batalha2,batalha2,batalha2,batalha2,neve,forja,palacio' && f.arena === 'batalha2', 'cada fase toca a sua faixa', f.fases);
    const c = await p.evaluate(() => {
      const o = {}, bosses = Object.keys(V2.ETYPES).filter((k) => V2.ETYPES[k].boss && k !== 'boneco'); vazia(0); o.calmo = V2.music().inten; o.temas = {};
      for (const k of bosses) { const e = new V2.Enemy(k, V2.game.hero.x + 200); e.spawnT = 0; e.maxHp = e.hp; V2.game.enemies = [e]; V2.game.bossRef = e; V2.step(); o.temas[k] = faixa(); if (k === 'omote') { o.antes = V2.music(); e.hp = e.maxHp * 0.4; V2.step(); o.ferido = V2.music().climax; } }
      V2.game.bossRef = null; const g = new V2.Enemy('goblin', V2.game.hero.x + 400); g.spawnT = 0; V2.game.enemies = [g]; V2.step(); o.baixo = V2.music().climax; V2.game.estilo.r = 3; V2.game.estilo.v = 70; V2.step(); o.alto = V2.music().climax; V2.game.estilo.r = 2; V2.game.estilo.v = 50; V2.step(); o.segura = V2.music().climax; V2.game.estilo.r = 0; V2.game.estilo.v = 0; V2.step(); o.volta = V2.music().climax;
      V2.setScene(S.overScene); V2.step(); o.derrota = faixa(); return o;
    });
    ok(c.temas.ronin_boss === 'chefe' && c.temas.ogre === 'chefe' && c.temas.shogun === 'chefe2' && c.temas.sineira === 'chefe2' && c.temas.omote === 'final' && c.derrota === 'derrota', 'cada chefe toca a sua faixa', c.temas);
    ok(c.calmo < 0.5 && c.antes.inten === 1 && !c.antes.climax && c.ferido === 1 && !c.baixo && c.alto === 1 && c.segura === 1 && !c.volta, 'tambores com inimigos; clímax com estilo alto ou chefe ferido', c);
    await p.evaluate(() => { vazia(0); const h = V2.game.hero; for (const el of ['fogo', 'gelo', 'raio', 'vento', 'sombra', 'luz', 'terra']) { new V2.Proj(h, 'v_bolt2', h.x, h.y - 40, 6, 0, { elem: el }); V2.step(6); } });
    const plays = await p.evaluate(() => V2.audio().plays), shots = ['fogo', 'gelo', 'raio', 'vento', 'sombra', 'luz', 'terra'].filter((k) => !plays['shot_' + k]); ok(!shots.length, 'disparos soam por elemento', shots);
    await p.evaluate(() => { V2.setScene(S.titleScene); V2.step(); document.querySelector('[data-id=prefs]').click(); document.querySelector('[data-id=music]').click(); V2.step(); });
    const st = await p.evaluate(() => ({ m: V2.music(), save: V2.save.music, mute: V2.save.mute, label: document.querySelector('[data-id=music] b').textContent }));
    ok(st.save === false && st.m.on === false && !st.mute && st.label === 'Desligada', 'botão Música desliga só a trilha');
    ok(await p.evaluate(() => { document.querySelector('[data-id=music]').click(); V2.step(); return V2.music().on && V2.save.music === true; }), 'botão Música religa');
    // a fase escolhida passa na frente da fila, e a memória tem teto
    const q = await p.evaluate(() => { const M = RoninMusica; V2.setScene(S.mapScene); S.mapScene.sel = 9; V2.step(); const a = M.state().espera; while (M.adianta(true)); const cheio = M.state().notes; vazia(9); const n = M.state().notes; V2.tick(200); const depois = M.state().notes; for (const k of Object.keys(M.TRACKS)) M.prepara(k); while (M.adianta(true)); return { a, cheio, n, depois, teto: M.state().notes }; });
    ok(q.a >= 0 && q.n === q.cheio && q.depois === q.n && q.teto <= 160, 'as notas da fase nascem antes dela, com teto na memória', q);
  };

  const partituras = async () => {
    const p = await abre();
    const r = await p.evaluate(() => { const T = RoninMusica.TRACKS, ruim = [], AC = ['pad', 'coro', 'sho']; for (const k in T) { const t = T[k], P = t.passos || 16; for (const q of t.parts) { if (q.p.length !== t.bars) ruim.push([k, q.i, q.p.length]); if (typeof q.p !== 'string') q.p.forEach((l, i) => { if (AC.includes(q.i) ? !/^[1-9a-f]*(\|[1-9a-f]+)*$/.test(l) || P % l.split('|').length : l.length !== P || /[^1-9a-f.\-Xxr]/.test(l)) ruim.push([k, q.i, i + 1, l]); }); } if (!t.once && !t.parts.some((q) => !q.layer)) ruim.push([k, 'sem base']); } return ruim; });
    ok(!r.length, 'todos os compassos fecham', r);
    // afinação: a nota pedida é a mais forte entre vizinhas de até meio semitom
    const af = await p.evaluate(async () => { const M = RoninMusica, ruim = []; for (const [i, L] of Object.entries({ koto: [45, 69, 86], shamisen: [57, 76], flute: [74], arco: [69], horagai: [57], vidro: [86], bass: [45] })) for (const m of L) { M.TRACKS.zz = { bpm: 60, root: m, scale: [0], bars: 1, parts: [{ i, v: 1, p: ['1---------------'] }] }; const B = await M.render('zz', 1.2, 22050), d = B.getChannelData(0), n = 11025, a = 8000; let best = [-1, 0]; for (let c = -48; c <= 48; c += 4) { let re = 0, im = 0; const w = 2 * Math.PI * 440 * 2 ** ((m - 69 + c / 100) / 12) / 22050; for (let k = 0; k < n; k++) { const x = d[a + k] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / n)); re += x * Math.cos(w * k); im += x * Math.sin(w * k); } if (re * re + im * im > best[0]) best = [re * re + im * im, c]; } if (Math.abs(best[1]) > 8) ruim.push([i, m, best[1]]); } delete M.TRACKS.zz; return ruim; });
    ok(!af.length, 'instrumentos afinados', af);
  };

  // cada faixa inteira de instrumentos: pico, volume e os dois lados do palco
  const volumes = async () => {
    const P = await Promise.all([abre(), abre(), abre()]), fila = await P[0].evaluate(() => Object.keys(RoninMusica.TRACKS));
    await Promise.all(P.map(async (p) => { let n; while ((n = fila.shift())) { const r = await p.evaluate(async (n) => { const T = RoninMusica.TRACKS[n], B = await RoninMusica.render(n, T.once ? 5 : 12, 22050, { de: T.bars > 16 ? 12 : 0 }), a = B.getChannelData(0), c = B.getChannelData(1); let pk = 0, ss = 0, dif = 0; for (let i = 0; i < a.length; i++) { pk = Math.max(pk, Math.abs(a[i]), Math.abs(c[i])); ss += a[i] * a[i]; dif += (a[i] - c[i]) ** 2; } return { pk, rms: Math.sqrt(ss / a.length), dif: Math.sqrt(dif / a.length) }; }, n); ok(r.pk < 0.99 && r.rms > 0.05 && r.rms < 0.24 && r.dif > 0.004, 'faixa ' + n + ' pico ' + r.pk.toFixed(2) + ' rms ' + r.rms.toFixed(3), r); } }));
  };
  await Promise.all([cenas(), partituras(), volumes()]);
  console.log(errs.length ? errs.join('\n') : 'sem erros — tudo OK');
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
