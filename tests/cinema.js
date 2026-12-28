// Apresentação: entrada e queda dos chefes, placar da fase, marcas, mapa e trajes.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [];
  const ok = (c, m, x = '') => { if (!c) errs.push('FALHOU: ' + m + ' ' + JSON.stringify(x)); else console.log('ok', m); };
  const abre = async (o = {}) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 960, height: 540 } }, o)), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n')[1]));
    await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.V2 && V2.ready());
    await p.evaluate(() => {
      window.__manual = true; const S = V2.save; S.heroes = V2.HEROES.map((h) => h.key); S.tip = 99; S.team = ['ren', 'yuki', 'kuro'];
      // chefe em campo, com a cena ligada
      window.chefe = (tipo, visto) => { V2.save.journey = Object.assign(V2.save.journey || {}, { bosses: visto ? [tipo] : [] }); V2.start(99); const g = V2.game; g.enemies.length = 0; g.waveDelay = 1e9; V2.tick(30); window.__cinema = 1; V2.J.onda(['goblin'], tipo); return g; };
      // termina a fase com os números dados
      window.termina = (fase, o = {}) => { window.__cinema = 0; V2.start(fase); const g = V2.game; Object.assign(g, { story: false, maxCombo: 40, dmgTaken: 10, time: 60 * 50, score: 5000, gold: 30, quedas: 0 }, o, { estilo: g.estilo }); g.estilo.best = o.estilo ?? 4; g.done = true; g.endT = 160; V2.tick(1); return V2.scene === V2.scenes.resultScene; };
    });
    return p;
  };
  const cel = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const [p, q, r, m, l] = await Promise.all([abre(), abre(), abre(), abre(cel(390, 844)), abre(cel(844, 390))]);

  const entrada = async () => {
    const e = await p.evaluate(() => {
      const L = Object.keys(V2.CINE.APRES), ruins = [], tipos = Object.keys(V2.ETYPES).filter((k) => V2.ETYPES[k].boss && k !== 'boneco'), dur = {};
      for (const k of L) for (const visto of [0, 1]) {
        const g = chefe(k, visto), h = g.hero, bo = g.bossRef, go = g.enemies.find((e) => e.type === 'goblin'), x = go.x, hp = h.hp, tm = g.time; let n = 0, andou = 0, bateu = 0;
        V2.tick(1); while (V2.CINE.cena && n++ < 400) { V2.tick(1); if (!V2.CINE.cena) break; if (go.x !== x) andou = 1; if (bo.state === 'attack' || bo.state === 'wind') bateu = 1; if (n % 40 === 0) V2.step(1); }
        dur[k + visto] = n; if (n < 60 || n > 200 || andou || bateu || h.hp < hp || g.time > tm + 2 || bo.posa || bo.spawnT > 0 || bo.cd < 40) ruins.push([k, visto, n, andou, bateu, bo.cd]);
        const y = bo.y; V2.tick(200); if (bo.hide === undefined && !bo.t) ruins.push([k, 'parado']);
      }
      return { ruins, tipos, L, dur, kanji: L.every((k) => V2.CINE.KANJI.includes(V2.CINE.APRES[k][0])), fases: V2.STAGES.concat(V2.ENDLESS).every((s) => V2.CINE.FASES[s.id]) };
    });
    ok(!e.ruins.length, 'na entrada de cada chefe a luta espera, e depois segue', e); ok(e.tipos.every((k) => e.L.includes(k)), 'todo chefe tem apresentação', e.tipos.filter((k) => !e.L.includes(k)));
    ok(e.kanji && e.fases, 'todos os ideogramas existem na folha', e); ok(e.L.every((k) => e.dur[k + 1] < e.dur[k + 0] - 40), 'chefe já vencido tem entrada curta', e.dur);
    const s = await p.evaluate(() => {
      const g = chefe('shogun'), h = g.hero; V2.tick(20); V2.KP.atk = true; V2.tick(1); const bateu = h.state === 'atk'; let n = 0; while (V2.CINE.cena && n++ < 300) V2.tick(1); const cam = V2.J.camX, dentro = h.x > cam && h.x < cam + 640; V2.KP.atk = true; V2.tick(2);
      const t = chefe('ogre'); t.talkIn = 66; t.talkKey = 'x'; V2.tick(5); V2.scene.paused = true; const c0 = V2.CINE.cena.t; V2.tick(30); const parada = V2.CINE.cena.t === c0; V2.scene.paused = false; n = n; let k = 0; while (V2.CINE.cena && k++ < 300) V2.tick(1); const fala = t.talkIn; V2.scene.paused = false;
      window.__cinema = 0; V2.J.onda([], 'lich'); const sem = V2.CINE.cena; V2.start(0); const limpa = V2.CINE.cena; return { bateu, n, dentro, ataca: h.state === 'atk', parada, fala, sem, limpa };
    });
    ok(!s.bateu && s.n < 40 && s.dentro && s.ataca, 'qualquer botão pula a entrada, sem soltar golpe', s); ok(s.parada && s.fala <= 6, 'a pausa segura a cena, e a conversa vem logo depois', s); ok(!s.sem && !s.limpa, 'cena não sobra entre fases', s);
    const c = await p.evaluate(() => { const S = V2.scenes.stageScene; V2.save.hist = {}; V2.start(0); const g = V2.game; g.story = true; g.zone = g.stage.zones.length - 1; g.enemies.length = 0; g.hero.x = g.stage.len - 400; window.__cinema = 1; let n = 0, viu = 0, fala = 0; g.hero.inv = 1e9; while (n++ < 4000 && !fala) { V2.K.right = true; for (const e of g.enemies) if (!e.T.boss && !e.dead) { e.hp = 0; e.credit = g.hero; e.die(); } V2.tick(1); if (V2.CINE.cena) viu++; if (g.talk && viu) fala = g.talk.key; } V2.K.right = false; window.__cinema = 0; return { viu, fala, n }; });
    ok(c.viu > 100 && /chefe/.test(c.fala), 'na história a entrada vem antes da conversa', c);
  };

  const queda = async () => {
    const e = await q.evaluate(() => {
      const ruins = []; for (const k of Object.keys(V2.CINE.APRES)) { const g = chefe(k, 1), bo = g.bossRef, h = g.hero; while (V2.CINE.cena) V2.tick(1); g.enemies = g.enemies.filter((e) => e === bo); bo.hide = false; bo.credit = h; bo.hp = 0; bo.die(); const cam = V2.J.camX; let n = 0, foco = 0, hp = h.hp; while ((V2.CINE.cena || !n) && n++ < 500) { V2.tick(1); if (V2.CINE.cena) foco++; if (n % 50 === 0) V2.step(1); } if (n > 330 || foco < 100 || h.hp < hp || !bo.dead) ruins.push([k, n, foco, h.hp, hp]); }
      // em pé, na fase de verdade: chega ao placar
      window.__cinema = 1; V2.save.journey.bosses = []; V2.start(6); const g = V2.game, limpa = () => { for (const e of g.enemies) if (!e.dead) { e.hide = false; e.hp = 0; e.credit = g.hero; e.die(); } }; g.zone = g.stage.zones.length - 1; g.hero.inv = 1e9; g.hero.x = g.stage.len - 500; let n = 0; while (V2.scene === V2.scenes.stageScene && n++ < 6000) { V2.K.right = !g.locked; if (!V2.CINE.cena && !g.talk && n % 60 === 0) limpa(); if (g.talk || g.pick) V2.KP.ok = true; V2.tick(1); } V2.K.right = false; return { ruins, n, res: V2.scene === V2.scenes.resultScene };
    });
    ok(!e.ruins.length, 'na queda de cada chefe a câmera vai até ele e volta', e.ruins); ok(e.res, 'depois da queda vem o placar', e);
  };

  const placar = async () => {
    const e = await r.evaluate(() => {
      const S = V2.save, R = V2.scenes.resultScene, M = V2.scenes.mapScene; S.marcas = {}; S.best = {}; S.unlocked = 1; S.gold = 0; S.claimed = V2.CHALLENGES.map((c, i) => i); const o = {};
      o.foi = termina(0); o.m1 = S.marcas[1]; o.ouro = S.gold; o.sel = M.sel; V2.step(30); V2.KP.ok = true; V2.tick(1); o.espera = V2.scene === R && R.t > 150; V2.step(1); V2.KP.ok = true; V2.tick(1); o.mapa = V2.scene === M; V2.step(5); o.abriu = M.abriu; for (let i = 0; i < 90; i++) V2.step(1); o.anda = Math.hypot(M.pe.x - M.trilha(1)[0], M.pe.y - M.trilha(1)[1]) < 2;
      const g0 = S.gold; termina(0); o.repete = [S.marcas[1], S.gold - g0]; V2.tick(200); V2.KP.right = true; V2.tick(1); V2.KP.ok = true; V2.tick(1); o.denovo = V2.scene === V2.scenes.stageScene && V2.game.stage.id === 1 && V2.game.time < 5;
      termina(1, { quedas: 1, estilo: 1, time: 60 * 60 }); o.m2 = S.marcas[2]; termina(1, { quedas: 0, estilo: 3, time: 60 * 600 }); o.m2b = S.marcas[2]; termina(1, { quedas: 3, estilo: 0, time: 60 * 900 }); o.m2c = S.marcas[2]; V2.step(200);
      S.trajes = []; for (let i = 1; i <= 10; i++) S.marcas[i] = 7; S.marcas[2] = 6; const semA = S.trajes.length; termina(1); o.aurora = [semA, S.trajes.join()];
      // cair em combate conta como queda
      window.__cinema = 0; V2.start(0); const g = V2.game; g.hero.hp = 1; g.hero.inv = 0; g.hero.hurt(50, 1, 1, 1); o.queda = g.quedas; V2.tick(80);
      // código de progresso limpa valores ruins
      const cod = V2.saveCode(), lido = V2.readCode(cod); o.cod = lido && lido.marcas[1]; S.marcas[1] = 99; S.marcas.x = 'a'; o.ruim = V2.readCode(V2.saveCode()).marcas; S.marcas = 5; o.ruim2 = 'marcas' in V2.readCode(V2.saveCode()); S.marcas = {};
      // placar da Torre: sem marcas e sem repetir
      R.data = { rank: 'A', secs: 900, total: 5000, st: { nome: 'Torre do Véu · 25 andares' }, titulo: 'TORRE CONQUISTADA' }; V2.setScene(R); V2.step(200); V2.KP.right = true; V2.tick(1); V2.KP.ok = true; V2.tick(1); o.torre = V2.scene === M; return o;
    });
    ok(e.foi && e.m1 === 7 && e.ouro === 180, 'três marcas na primeira vitória, 50 de ouro cada', e); ok(e.espera && e.mapa, 'o primeiro toque termina a contagem, o segundo segue', e); ok(e.sel === 1 && e.abriu === 1 && e.anda, 'no mapa o herói caminha até a fase nova', e);
    ok(e.repete[0] === 7 && e.repete[1] === 30, 'marca já ganha não paga de novo', e.repete); ok(e.denovo, 'Repetir a fase recomeça a mesma fase', e); ok(e.m2 === 4 && e.m2b === 7 && e.m2c === 7, 'marcas se somam entre tentativas', [e.m2, e.m2b, e.m2c]);
    ok(e.aurora[0] === 0 && e.aurora[1] === 'aurora', 'trinta marcas dão o traje Aurora', e.aurora); ok(e.queda === 1, 'cair em combate conta como queda', e.queda); ok(e.cod === 7 && e.ruim[1] === 7 && e.ruim.x === 0 && !e.ruim2, 'código de progresso valida as marcas', [e.cod, e.ruim, e.ruim2]); ok(e.torre, 'placar da Torre sem marcas', e.torre);
    const t = await r.evaluate(() => {
      const S = V2.save, L = V2.scenes.lodge, P = V2.poses; S.trajes = ['lampiao', 'veu']; S.team = ['ren']; L.open(0); const o = { ini: L.traje() }, passa = () => { V2.KP.tech = true; V2.tick(1); V2.step(1); return L.traje(); }, vest = () => (S.journey.builds.ren || {}).traje || '';
      o.a = [passa(), vest()]; o.b = [passa(), vest()]; const todos = [o.a[0], o.b[0]]; for (let i = 0; i < 6; i++) todos.push(passa()); o.todos = todos; o.volta = passa(); o.vazio = vest(); passa(); o.antes = vest(); L.open(0); o.reabre = L.traje(); V2.start(0); V2.step(10);
      o.cor = (() => { const a = P.make(V2.HEROES[0], 'idle', 0, 5, [-1, -1, -1, 'lampiao']).getContext('2d').getImageData(0, 0, 176, 144).data, c = P.make(V2.HEROES[0], 'idle', 0, 5, [-1, -1, -1]).getContext('2d').getImageData(0, 0, 176, 144).data; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) n++; return n; })();
      o.dicas = P.TRAJES && Object.keys(P.TRAJES).every((k) => todos.includes(k)); return o;
    });
    ok(t.ini === '' && t.a[0] === 'lampiao' && t.a[1] === 'lampiao' && t.b[0] === 'jardim' && t.b[1] === 'lampiao', 'traje ganho veste; o que falta só aparece na prova', t); ok(t.dicas && t.volta === '' && t.vazio === '' && t.antes === 'lampiao' && t.reabre === 'lampiao', 'a lista passa por todos os trajes e volta ao original', t); ok(t.cor > 200, 'o traje muda as cores do herói', t.cor);
  };

  const toque = async (pg, nome) => {
    const em = async (x, y) => { const c = await pg.evaluate(([x, y]) => { V2.step(1); const [a, b] = V2.toCanvas(x, y), L = V2.layout(), r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + a / L.CW * r.width, r.top + b / L.CH * r.height]; }, [x, y]); await pg.touchscreen.tap(...c); await pg.evaluate(() => V2.tick(1)); };
    const L = await pg.evaluate(() => { V2.save.best = {}; termina(0); V2.step(200); return V2.scene.L().b; }); const meio = ([x, y, w, h]) => [x + w / 2, y + h / 2];
    await em(...meio(L[1])); const de = await pg.evaluate(() => V2.scene === V2.scenes.stageScene && V2.game.time < 9); await pg.evaluate(() => { termina(0); V2.step(200); }); await em(...meio(L[0])); const mapa = await pg.evaluate(() => V2.scene === V2.scenes.mapScene);
    ok(de && mapa, nome + ': botões do placar por toque', { de, mapa, L });
    await pg.evaluate(() => { V2.save.trajes = ['lampiao']; V2.save.team = ['ren']; V2.scenes.lodge.open(0); V2.step(5); }); await em(150, 229); const t1 = await pg.evaluate(() => V2.scene.traje()); await em(30, 229); const t2 = await pg.evaluate(() => V2.scene.traje()); ok(t1 === 'lampiao' && t2 === '', nome + ': troca de traje por toque', { t1, t2 });
    await pg.evaluate(() => { chefe('ogre'); V2.step(30); }); await em(320, 150); const pulou = await pg.evaluate(() => { let n = 0; while (V2.CINE.cena && n++ < 300) V2.step(1); window.__cinema = 0; return n; }); ok(pulou < 40, nome + ': toque pula a entrada', pulou);
  };
  await Promise.all([entrada(), queda(), placar(), toque(m, 'em pé'), toque(l, 'deitado')]);
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('CINEMA OK');
})();
