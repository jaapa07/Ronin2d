// Torre do Véu: portas, salas, encontros, relíquias, maldições, subida guardada, o chefe do topo, vitória e derrota.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [];
  const ok = (c, m, x = '') => { if (!c) errs.push('FALHOU: ' + m + ' ' + JSON.stringify(x)); else console.log('ok', m); };
  const abre = async (o = {}) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 960, height: 540 } }, o)), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n')[1]));
    await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.V2 && V2.ready());
    await p.evaluate(() => { window.__manual = true; const S = V2.save; S.heroes = V2.HEROES.map((h) => h.key); S.tip = 99; S.team = ['ren', 'yuki', 'kuro'];
      window.sala = (n, p, volta) => { const g = V2.game; g.andar = n; V2.TR.montaSala(g, p, volta); return g.sala; };
      window.escolhe = (i = 0) => { const q = V2.game.pick; q.t = 99; q.sel = i; V2.KP.ok = true; V2.tick(1); V2.KP.ok = false; };
      window.passa = (max, f) => { let n = 0; while (n++ < max && !f()) V2.tick(1); return n <= max; }; });
    return p;
  };
  const [p, q, r, m] = await Promise.all([abre(), abre(), abre(), abre({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })]);

  // ---- regras das portas, em 40 subidas
  const regras = async () => {
    const e = await p.evaluate(() => {
      const T = V2.TR, ruins = [], vistos = {}; const calmo = (t) => !['luta', 'elite', 'chefe'].includes(t);
      for (let v = 0; v < 40; v++) { T.comeca('normal'); const g = V2.game; g.semente = v * 7919 + 13; let tipo = 'luta';
        for (let n = 1; n < 30; n++) { g.andar = n; g.sala = { tipo, pontos: [], fila: [] }; const a = JSON.stringify(T.sorteiaPortas(g)), L = T.sorteiaPortas(g); if (a !== JSON.stringify(L)) ruins.push('muda ' + n);
          if ((n + 1) % 5 === 0) { if (L.length !== 1 || L[0].tipo !== 'chefe') ruins.push('chefe ' + n); } else { if (L.length < 2 || L.length > 3) ruins.push('qtd ' + n); if (!L.some((d) => !calmo(d.tipo))) ruins.push('sem luta ' + n); if (calmo(tipo) && L.some((d) => calmo(d.tipo))) ruins.push('calma seguida ' + n); if ((n + 1) % 5 === 4 && !calmo(tipo) && !L.some((d) => ['descanso', 'mercador'].includes(d.tipo))) ruins.push('sem fôlego antes do chefe ' + n); }
          for (const d of L) { vistos[d.tipo] = 1; if (d.maldita) vistos.maldita = 1; } tipo = L[(v + n) % L.length].tipo; } }
      return { ruins: ruins.slice(0, 6), vistos: Object.keys(vistos).length };
    });
    ok(!e.ruins.length && e.vistos === 8, 'portas seguem as regras e são as mesmas ao retomar', e);

    // toda sala de todo andar monta, desenha e tem inimigos que existem
    const s = await p.evaluate(() => {
      const T = V2.TR, ruins = []; T.comeca('normal'); const g = V2.game;
      for (let n = 1; n <= 32; n++) for (const tipo of Object.keys(T.TIPOS)) { const S = sala(n, { tipo, premio: 'bencao' }); for (const k of [].concat(...(S.z ? S.z.waves : [])).concat(S.chefao || [])) if (!V2.ETYPES[k]) ruins.push(n + tipo + k); V2.step(2); if (!['luta', 'elite', 'chefe'].includes(tipo) && !S.portas) ruins.push('sem portas ' + n + tipo); }
      T.comeca('normal'); const D = JSON.stringify(V2.J.DIFFS); const vidas = [1, 10, 25].map((n) => { sala(n, { tipo: 'luta' }); return new V2.Enemy('ninja', 300).maxHp; }); V2.start(0); V2.tick(2); const fora = new V2.Enemy('ninja', 300).maxHp;
      return { ruins: ruins.slice(0, 5), vidas, fora, base: V2.ETYPES.ninja.hp, igual: D === JSON.stringify(V2.J.DIFFS) };
    });
    ok(!s.ruins.length, '32 andares × 7 tipos de sala montam e desenham', s.ruins); ok(s.vidas[0] < s.vidas[1] && s.vidas[1] < s.vidas[2] && s.fora === s.base && s.igual, 'a dificuldade cresce por andar e não vaza para as fases', s);

    // encontros: todas as escolhas de todos; relíquias e maldições: todas, com luta rodando
    const ev = await p.evaluate(() => {
      const T = V2.TR, ruins = []; let n = 0;
      for (const k of Object.keys(T.EVENTOS)) for (let i = 0; i < 3; i++) { T.comeca('normal'); const g = V2.game; g.boons.fogo = undefined; delete g.boons.fogo; g.boons[Object.keys(V2.BOONS)[0]] = 1; g.gold = 200; const S = sala(7, { tipo: 'evento', ev: k }); if (S.pontos[0].arte && !1) n += 0; S.pontos[0].usa(); if (!g.pick) { ruins.push(k); continue; } if (i >= g.pick.cartas.length) { g.pick = null; continue; } V2.step(1); escolhe(i); n++;
        for (let f = 0; f < 500; f++) { if (g.pick) escolhe(0); if (f % 40 === 0) V2.step(1); else V2.tick(1); if (S.fase === 'luta') { for (const e of g.enemies) if (!e.dead) e.die(1); } } if (V2.scene !== V2.scenes.stageScene || !S.usado) ruins.push(k + i); }
      T.comeca('normal'); const g = V2.game; for (const k of Object.keys(T.RELIQUIAS)) T.ganha(k); for (const k of Object.keys(T.MALDICOES)) T.amaldicoa(k, 3); sala(9, { tipo: 'luta', premio: 'ouro' }); for (let f = 0; f < 700; f++) { for (const h of g.team) h.hp = h.maxHp; if (f % 14 === 0) V2.KP.atk = true; if (f % 90 === 0) V2.KP.tag = true; if (f % 60 === 0) V2.step(1); else V2.tick(1); if (g.pick) escolhe(0); }
      return { n, ruins, rel: Object.keys(g.reliquias).length, total: Object.keys(T.RELIQUIAS).length, mal: g.maldicoes.length };
    });
    ok(!ev.ruins.length && ev.n >= 16 && ev.rel === ev.total, 'encontros, relíquias e maldições funcionam todos', ev);

    // compras: cobra o preço certo e não vende sem dinheiro
    const lj = await p.evaluate(() => { const T = V2.TR; T.comeca('normal'); const g = V2.game; g.gold = 0; const S = sala(8, { tipo: 'mercador' }), a = S.pontos[0]; a.usa(); const semOuro = !a.some; g.gold = 999; const v = a.preco; a.usa(); const pagou = g.gold === 999 - v; return { itens: S.pontos.filter((q) => q.preco != null).length, semOuro, pagou, foi: !!a.some }; });
    ok(lj.itens >= 3 && lj.semOuro && lj.pagou && lj.foi, 'mercador cobra e entrega', lj);

    // derrota: o ouro vai para o cofre uma vez só e a subida some
    const de = await p.evaluate(async () => { const T = V2.TR; T.comeca('normal'); const g = V2.game, S = V2.save; sala(6, { tipo: 'luta' }); g.gold = 77; const antes = S.gold; for (const h of g.team) { h.hp = 1; } for (let i = 0; i < 4; i++) { g.hero.inv = 0; g.hero.hurt(9999, 1); V2.tick(120); } await new Promise((r) => setTimeout(r, 60)); V2.step(3); return { cena: V2.scene === V2.scenes.overScene, ouro: S.gold - antes, tinha: g.gold, run: S.torre.run }; });
    ok(de.cena && de.tinha >= 77 && de.ouro === de.tinha && !de.run, // quem entra no lugar pode derrubar alguém e pegar moedas
       'derrota encerra a subida e guarda o ouro', de);
  };

  // ---- Kanehime: o vão do sino, as duas ondas, os sinetes e a décima segunda batida
  const chefe = async () => {
    const e = await q.evaluate(() => {
      const T = V2.TR, R = {}; const luta = (f = 1) => { T.comeca('normal'); const g = V2.game; g.story = 0; sala(25, { tipo: 'chefe' }); passa(400, () => g.bossRef); const b = g.bossRef, h = g.hero; b.spawnT = 0; V2.tick(90); b.cd = 1e6; b.form = f; b.phase2 = f > 1; for (const x of g.team) x.maxHp = x.hp = 9999; h.x = 450; b.x = 450; V2.props.length = 0; V2.tick(2); return { g, b, h, faz: (m) => { b.move = m; b.state = 'attack'; b.st = 0; b.atk(); } }; };
      let L = luta(); R.tipo = L.b.type;
      // queda: no meio não machuca e deixa o chefe tonto por mais tempo; na borda machuca
      L.faz('queda'); let v0 = L.h.hp; passa(120, () => { if (L.b.mira) L.h.x = L.b.mira.x; L.h.vx = 0; return L.b.state === 'down'; }); R.dentro = [L.h.hp === v0, L.b.dentro, L.b.st > 150];
      L = luta(); L.faz('queda'); v0 = L.h.hp; passa(120, () => { if (L.b.mira) L.h.x = L.b.mira.x + 52; return L.b.state === 'down'; }); R.borda = [L.h.hp < v0, L.b.dentro, L.b.st < 100];
      // cantos não são abrigo: parado encostado na parede leva a borda
      R.canto = [20, 880].map((x) => { const L = luta(); L.faz('queda'); const v = L.h.hp; passa(120, () => { L.h.x = x; L.h.vx = 0; return L.b.state === 'down'; }); return L.h.hp < v; });
      // onda baixa acerta parado e passa por baixo de quem pula; a alta passa por cima de quem fica no chão
      const ond = (alta, ar) => { const L = luta(); L.h.x = 560; L.b.x = 400; L.b.ondas.push({ x: 400, r: 100, v: 5, alta, k: 0.7, ja: 0 }); const v = L.h.hp; for (let i = 0; i < 40; i++) { if (ar) { L.h.y = 318 - 60; L.h.air = true; L.h.vy = 0; } V2.tick(1); } return L.h.hp < v; };
      R.ondas = [ond(0, 0), ond(0, 1), ond(1, 0), ond(1, 1)];
      // sinetes: calar todos deixa tonta; ignorar machuca
      L = luta(2); L.faz('sinos'); V2.tick(50); R.nSinos = L.b.sinetes.length; for (const s of L.b.sinetes) { L.b.toque = Object.assign([0, 0, 1, 1], { s }); L.b.T.bateu(L.b, L.h); } V2.tick(30); R.calou = L.b.state === 'down' && L.b.st > 100;
      L = luta(2); L.faz('sinos'); v0 = L.h.hp; passa(260, () => { const s = L.b.sinetes[0]; if (s) { L.h.x = s.x; } return L.b.state !== 'attack'; }); R.tocou = L.h.hp < v0;
      // doze badaladas: embaixo do sino sai ileso da última; fora dele, não
      const doze = (dentro) => { const L = luta(3); L.faz('sig'); passa(400, () => L.b.horas === 11); for (const x of L.g.team) x.hp = 9999; let v = L.h.hp; passa(200, () => { L.h.x = dentro ? L.b.x : L.b.x + 120; if (L.b.state === 'attack' && L.b.horas === 11) v = L.h.hp; return L.b.state === 'down'; }); return [L.h.hp < v, L.b.dentro]; };
      R.doze = [doze(1), doze(0)];
      // todos os golpes em todas as formas rodam até o fim
      R.presos = []; for (const f of [1, 2, 3]) for (const m of ['badalada', 'queda', 'pendulo', 'sinos', 'voz', 'sig']) { const L = luta(f); L.faz(m); V2.step(1); if (!passa(900, () => { if (L.h.hp < 5000) L.h.hp = 9999; return L.b.state === 'walk'; })) R.presos.push(f + m); V2.step(1); }
      return R;
    });
    ok(e.tipo === 'sineira', 'Kanehime espera no andar 25', e.tipo); ok(e.dentro.every(Boolean), 'debaixo do sino, no meio, não machuca e abre brecha maior', e.dentro); ok(e.borda[0] && !e.borda[1] && e.borda[2] && e.canto.every(Boolean), 'a borda machuca e o canto da sala não é abrigo', [e.borda, e.canto]);
    ok(e.ondas.join() === 'true,false,false,true', 'onda baixa se pula, onda alta se espera no chão', e.ondas); ok(e.nSinos === 3 && e.calou && e.tocou, 'calar os sinetes deixa o chefe sem voz', e); ok(!e.doze[0][0] && e.doze[0][1] && e.doze[1][0], 'na décima segunda batida, o abrigo é embaixo do sino', e.doze); ok(!e.presos.length, 'todos os golpes terminam nas três formas', e.presos);

    // vitória: conversa, traje, escolha do topo e tela de resultado; depois, subir além do 25
    const vi = await q.evaluate(() => {
      const T = V2.TR; const vence = (i) => { T.comeca('normal'); const g = V2.game; g.gold = 50; V2.save.hist = {}; sala(25, { tipo: 'chefe', premio: 'reliquia' }); let falas = 0; const vai = (n, f) => passa(n, () => { if (g.talk) { falas++; V2.KP.ok = true; V2.tick(1); V2.KP.ok = false; } return f(); }); vai(600, () => g.bossRef && g.bossRef.spawnT <= 0 && g.bossRef.t > 130); const f1 = falas; g.bossRef.hp = 1; g.bossRef.form = 3; g.bossRef.die(1); V2.step(1);
        vai(2500, () => { if (g.pick && g.pick.titulo === 'O TOPO DA TORRE') return true; if (g.pick) escolhe(0); return false; }); const topo = !!g.pick, f2 = falas - f1, ouro0 = V2.save.gold, g0 = g.gold; V2.step(1); if (topo) escolhe(i); V2.step(90); return { g, topo, f1, f2, ouro: V2.save.gold - ouro0, g0 }; };
      const a = vence(0), res = V2.scene === V2.scenes.resultScene; V2.step(60); const trajes = (V2.save.trajes || []).includes('veu'), vit = V2.save.torre.vit, run = V2.save.torre.run; const c = vence(1); const S = c.g.sala, segue = S.portas && S.portas.length; T.sobe(S.portas[0]); V2.tick(90); V2.step(1);
      return { a: { topo: a.topo, f1: a.f1, f2: a.f2, dobro: a.ouro === a.g0 * 2 }, res, trajes, vit, run, segue, andar: c.g.andar };
    });
    ok(vi.a.topo && vi.a.f1 > 0 && vi.a.f2 > 0 && vi.a.dobro && vi.res && vi.trajes && vi.vit >= 1 && !vi.run, 'vitória: conversa, traje, ouro em dobro e resultado', vi); ok(vi.segue && vi.andar === 26, 'dá para continuar subindo depois do topo', vi);
  };

  // ---- teclado de verdade: do mapa à porta; ↑ entra e não pula; sair e continuar
  const teclado = async () => {
    const tec = async (k, n = 2) => { await r.keyboard.down(k); await r.evaluate((n) => V2.step(n), n); await r.keyboard.up(k); await r.evaluate(() => V2.step(2)); };
    const cena = () => r.evaluate(() => Object.entries(V2.scenes).concat([['entrada', V2.TR.entrada]]).find(([, s]) => s === V2.scene)[0]);
    await r.evaluate(() => { const M = V2.scenes.mapScene; V2.setScene(M); V2.step(5); let n = 0; while (n++ < 40 && !(M.sel >= V2.STAGES.length && M.modo(M.sel) === V2.TR.modo)) { V2.KP.right = true; V2.step(2); } V2.step(20); });
    await tec('Enter'); await r.evaluate(() => V2.step(70)); let c = await cena(); if (c !== 'entrada') { await tec('Enter'); await r.evaluate(() => V2.step(70)); c = await cena(); } ok(c === 'entrada', 'o mapa leva à entrada da torre', c);
    await r.evaluate(() => V2.step(12)); await tec('Enter'); await r.evaluate(() => V2.step(70)); ok(await cena() === 'stageScene' && await r.evaluate(() => V2.game.andar === 1 && V2.game.sala.tipo === 'luta'), 'a subida começa no andar 1');
    await r.evaluate(() => { const g = V2.game, S = g.sala; S.fila = []; S.z = { waves: [] }; S.chefao = null; g.enemies.length = 0; V2.TR.abrePortas(g); const d = S.pontos.find((q) => q.porta); g.hero.x = d.x; V2.step(6); });
    const antes = await r.evaluate(() => [!!V2.game.sala.perto, V2.game.hero.air]); await r.keyboard.down('ArrowUp'); const pulou = await r.evaluate(() => { let a = false; for (let i = 0; i < 6; i++) { V2.step(1); a = a || V2.game.hero.air; } return a; }); await r.keyboard.up('ArrowUp'); await r.evaluate(() => V2.step(70));
    const d = await r.evaluate(() => [V2.game.andar, V2.scene === V2.scenes.stageScene]); ok(antes[0] && !pulou && d[0] === 2 && d[1], '↑ na porta sobe de andar sem pular', [antes, pulou, d]);
    // guardar, sair, recarregar a página e continuar no mesmo ponto
    const a = await r.evaluate(() => { const g = V2.game; g.gold = 61; g.team[1].hp = 33; V2.TR.ganha('pena'); V2.TR.amaldicoa('fome', 3); g.boons[Object.keys(V2.BOONS)[1]] = 2; sala(7, { tipo: 'mercador' }); V2.TR.guarda(); const S = g.sala; return { andar: g.andar, loja: S.loja.map((w) => w.k).join(), portas: JSON.stringify(S.portas), hp: g.team[1].hp }; });
    await r.reload(); await r.waitForFunction(() => window.V2 && V2.ready());
    const f = await r.evaluate(() => { window.__manual = true; const ok = V2.TR.retoma(), g = V2.game, S = g.sala; V2.step(3); return { ok, andar: g.andar, ouro: g.gold, loja: S.loja.map((w) => w.k).join(), portas: JSON.stringify(S.portas), hp: g.team[1].hp, pena: g.reliquias.pena, fome: g.maldicoes[0] && g.maldicoes[0].k, b: Object.values(g.boons).join() }; });
    ok(f.ok && f.andar === a.andar && f.ouro === 61 && f.loja === a.loja && f.portas === a.portas && Math.abs(f.hp - a.hp) < 1 && f.pena && f.fome === 'fome' && f.b === '2', 'a subida continua igual depois de fechar o jogo', [a, f]);
    // subida guardada estragada: some sem quebrar a entrada
    const est = await r.evaluate(() => { const T = V2.save.torre, L = [{ andar: 'x' }, { andar: 7 }, { andar: 7, time: [{ k: 'zz' }], sala: { tipo: 'luta' }, diff: 'normal' }, { andar: 7, time: [{ k: 'ren' }], sala: { tipo: 'nada' }, diff: 'normal' }, 5, 'a', []]; return L.map((x) => { T.run = x; let u = null; try { u = V2.TR.subida(); V2.setScene(V2.TR.entrada); V2.step(3); } catch (e) { return 'erro ' + e.message; } return u ? 'aceitou' : ''; }).filter(Boolean); });
    ok(!est.length, 'subida guardada estragada é ignorada', est);
  };

  // ---- celular em pé: tocar na placa da porta
  const celular = async () => {
    const pos = await m.evaluate(() => { V2.TR.comeca('normal'); const g = V2.game, S = g.sala; S.fila = []; S.z = { waves: [] }; g.enemies.length = 0; V2.TR.abrePortas(g); g.hero.x = S.pontos.find((q) => q.porta).x; return 1; }); await m.touchscreen.tap(5, 300); await m.evaluate(() => { const g = V2.game; g.hero.x = g.sala.pontos.find((q) => q.porta).x; V2.step(8); });
    const c = await m.evaluate(() => { const S = V2.game.sala, L = V2.layout(), q = S.rotulo, R = document.querySelector('canvas').getBoundingClientRect(), k = L.CW / (V2.J.W); return q ? [R.left + (q.x + q.w / 2) * k * R.width / L.CW, R.top + ((q.y + q.h - 12) * k + L.OY) * R.height / L.CH] : null; });
    ok(!!c, 'a placa da porta aparece no celular em pé', pos); if (c) { await m.touchscreen.tap(c[0], c[1]); await m.evaluate(() => V2.step(80)); ok(await m.evaluate(() => V2.game.andar) === 2, 'tocar na placa sobe de andar', c); }
  };
  await Promise.all([regras(), chefe(), teclado(), celular()]);
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('TORRE OK');
})();
