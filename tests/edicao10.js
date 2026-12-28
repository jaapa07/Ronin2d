// Edição 10: reações entre elementos, truques dos monstros, Capítulo 3 (clima, objetivos, chefes, epílogo) e o mapa que rola.
const { chromium } = require('playwright');
const OUT = __dirname + '/out/';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [];
  const ok = (c, m, x = '') => { if (!c) errs.push('FALHOU: ' + m + ' ' + JSON.stringify(x)); else console.log('ok', m); };
  const abre = async (o = {}, antes) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 960, height: 540 } }, o)), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n')[1]));
    if (antes) await p.addInitScript(antes); await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.V2 && V2.ready());
    await p.evaluate(() => {
      window.__manual = true; V2.save.heroes = V2.HEROES.map((h) => h.key); V2.save.tip = 99;
      window.arena = (st, eq) => { if (eq) V2.save.team = eq; V2.start(st); const g = V2.game; V2.tick(5); g.enemies.length = 0; V2.props.length = 0; g.locked = true; g.waveDelay = 1e9; g.minX = 0; g.maxX = 640; g.hero.x = 250; return g; };
      window.bicho = (k, x) => { const e = new V2.Enemy(k, x); e.spawnT = 0; V2.game.enemies.push(e); if (e.T.boss) V2.game.bossRef = e; return e; };
      window.golpe = (e, mv, max = 700) => { const o = e.pickAttack; e.pickAttack = function () { this.move = mv; }; e.cd = 0; let n = 0; while (e.state !== 'attack' && n++ < 400) { V2.game.hero.hp = V2.game.hero.maxHp; V2.tick(1); } e.pickAttack = o; e.cd = 9999; return n; };
    });
    return p;
  };
  const [p, q, m, t] = await Promise.all([abre(), abre(), abre({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), abre({}, () => localStorage.setItem('ronin2d_v1', JSON.stringify({ unlocked: 7, gold: 5, heroes: ['ren', 'yuki', 'kuro'], team: ['ren', 'yuki', 'kuro'], best: { 7: { rank: 'A', score: 10 } } })))]);

  const combate = async () => {
    // ---- as 21 reações entre os 7 grupos de elementos acontecem e ferem
    const rx = await p.evaluate(() => {
      const R = V2.RX, porFam = {}; for (const h of V2.HEROES) (porFam[R.familia(h.elem)] = porFam[R.familia(h.elem)] || h); const F = Object.keys(porFam), semEfeito = []; let n = 0;
      for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
        const g = arena(0, [porFam[F[i]].key, porFam[F[j]].key]), e = bicho('ogre', 320), alvo = R.chave(F[i], F[j]); e.hp = e.maxHp = 1e5; e.cd = 9999; V2.save.rx = [];
        const [a, c] = g.team; for (const h of [a, c]) V2.J.damageEnemy(e, h, { dmg: 10, kb: 0, up: 0, elem: 1 }, 1); V2.tick(90);
        if (!V2.save.rx.includes(alvo) || e.hp > 1e5 - 21) semEfeito.push([alvo, V2.save.rx.join(), e.hp]); else n++;
      }
      return { n, semEfeito, tab: Object.keys(R.TAB).length };
    });
    ok(rx.tab === 21 && rx.n === 21, 'as 21 reações entre elementos acontecem', rx);
    // ---- cada tipo comum tem um truque próprio, que sai e termina
    const tq = await p.evaluate(() => { const ruim = []; let n = 0; for (const k of Object.keys(V2.TQ.T).filter((k) => V2.TQ.T[k].go)) { const g = arena(1), e = bicho(k, 360); e.hp = e.maxHp * 0.6; e.trk = 99; e.cd = 0; if (k === 'cult' || k === 'wolf' || k === 'lobo_n') { const o = bicho('goblin', 420); o.cd = 9999; } let i = 0; while (!(e.state === 'attack' && e.move === 'truque') && i++ < 500) { g.hero.hp = g.hero.maxHp; V2.tick(1); } let j = 0; while (e.state === 'attack' && j++ < 400) V2.tick(1); V2.tick(3); n++; if (i > 490 || j > 390 || e.hide) ruim.push([k, i, j, e.hide]); } return { n, ruim, sem: Object.keys(V2.ETYPES).filter((k) => !V2.ETYPES[k].boss && !V2.ETYPES[k].fixo && !V2.ETYPES[k].golpes && !V2.TQ.T[k]) }; });
    ok(tq.n >= 40 && !tq.ruim.length && !tq.sem.length, tq.n + ' tipos com truque próprio', tq);
    // caco de espelho devolve projétil, mas não o golpe supremo; atordoado, não devolve
    const reb = await p.evaluate(() => { const r = []; for (const [ult, stun] of [[0, 0], [1, 0], [0, 30]]) { const g = arena(9), e = bicho('espelho', 330); e.cd = 9999; e.stun = stun; const pr = new V2.Proj(g.hero, 'v_beam_i', 300, e.y - 30, 6, 0, { dmg: 10, sc: 0.4, life: 60, ult }); V2.projs.push(pr); V2.tick(6); r.push(!!pr.rebatido); } return r; });
    ok(reb[0] && !reb[1] && !reb[2], 'caco de espelho rebate projétil', reb);
  };

  const capitulo = async () => {
    // ---- golpes de cada chefe novo, nas três formas: começam, terminam e deixam tudo limpo
    const ch = await q.evaluate(() => {
      const ruim = []; let n = 0;
      for (const [k, st] of [['reflexo', 7], ['daruma', 8], ['omote', 9], ['eco', 9]]) for (const f of k === 'eco' ? [0] : [1, 2, 3]) for (const mv of Object.keys(V2.ETYPES[k].golpes)) {
        const g = arena(st), e = bicho(k, 430); if (f) { e.form = f; e.phase2 = f > 1; } e.sigN = 0; const w = golpe(e, mv); let j = 0; while (e.state === 'attack' && j++ < 900) { g.hero.hp = g.hero.maxHp; V2.tick(1); if (j % 40 === 0) V2.step(1); } V2.tick(3); n++;
        const mao = (e.maos || []).some((m) => !m.livre || m.baixa || m.mira); if (w > 390 || j > 890 || mao || e.giro || e.fogo || e.guarda > 2 || Math.abs(e.y - (e.T.fly ? e.baseY : 318)) > 12) ruim.push([k, f, mv, w, j, e.state, mao, Math.round(e.y)]);
      } return { n, ruim };
    });
    ok(ch.n >= 50 && !ch.ruim.length, ch.n + ' combinações de golpe e forma dos chefes do Capítulo 3', ch.ruim);
    // ---- respostas certas: achar o verdadeiro, dar as costas, pular a corda, ficar perto no oitavo tombo
    const resp = await q.evaluate(() => {
      const o = {}; let g = arena(7), e = bicho('reflexo', 430), h = g.hero; e.form = 1; golpe(e, 'sig'); V2.tick(30); V2.J.damageEnemy(e, h, { dmg: 5, kb: 0, up: 0 }, 1); V2.tick(24); o.achou = e.state;
      g = arena(7, ['ren', 'yuki', 'kuro']); e = bicho('reflexo', 400); h = g.hero; o.copia = e.d.key; g.tagCd = 0; V2.KP.tag = true; V2.tick(30); o.troca = e.d === V2.game.hero.d;
      g = arena(7); e = bicho('reflexo', 300); h = g.hero; e.form = 1; golpe(e, 'aparar'); e.x = h.x + 46; V2.tick(6); h.face = 1; const hp0 = e.hp; V2.J.damageEnemy(e, h, { dmg: 30, kb: 0, up: 0 }, 1); o.aparou = e.hp === hp0 && e.move === 'contra';
      g = arena(9); e = bicho('omote', 430); h = g.hero; e.form = 1; golpe(e, 'sig'); let d = g.dmgTaken; for (let i = 0; i < 230; i++) { h.face = e.x > h.x ? -1 : 1; V2.tick(1); } o.costas = g.dmgTaken === d;
      g = arena(9); e = bicho('omote', 430); h = g.hero; e.form = 2; golpe(e, 'sig'); d = g.dmgTaken; let i = 0; while (e.state === 'attack' && i++ < 520) { const C = e.corda; if (C && !h.air) { const v = Math.PI * 2 / (74 - C.n * 4), falta = (Math.PI * 2 - C.a % (Math.PI * 2)) / v; if (e.st >= 50 && falta < 16 && falta > 8) V2.KP.jump = true; } V2.tick(1); } o.corda = [g.dmgTaken - d, e.state];
      g = arena(9); e = bicho('omote', 430); h = g.hero; e.form = 3; golpe(e, 'sig'); V2.tick(30); const c = e.T.caixas(e)[0]; o.rosto = e.T.caixas(e).length; V2.J.hitEnemies([c[0], c[1], c[2], c[3]], h, { dmg: 5, kb: 0, up: 0 }, new Set(), 1); V2.tick(24); o.chorou = e.state;
      g = arena(8); e = bicho('daruma', 430); h = g.hero; e.form = 1; h.x = 60; golpe(e, 'sig'); let k = 0; while (e.state === 'attack' && k++ < 330) { if (e.st > 236) h.x = e.x - 60; else h.x = 60; h.hp = h.maxHp; if (e.st === 236) d = g.dmgTaken; V2.tick(1); } o.oitavo = [g.dmgTaken - d, e.state];
      return o;
    });
    ok(resp.achou === 'down' && resp.troca && resp.aparou, 'o Reflexo: achar o verdadeiro, troca junto e apara', resp); ok(resp.costas && resp.corda[0] === 0 && resp.corda[1] === 'down' && resp.rosto === 1 && resp.chorou === 'down', 'Omote: costas, corda e rosto que chora', resp); ok(resp.oitavo[0] === 0 && resp.oitavo[1] === 'down', 'Tetsudaruma: perto dele no oitavo tombo não fere', resp.oitavo);
    // ---- objetivos do capítulo: terminam pela regra certa e pagam
    const obj = await q.evaluate(() => {
      const r = {}; for (const [st, z, k] of [[7, 1, 'lanternas'], [8, 2, 'forja'], [9, 2, 'espelhos']]) {
        V2.start(st); const g = V2.game, Z = g.stage.zones[z]; V2.tick(5); g.zone = z; let n = 0; while (!g.locked && n++ < 400) { g.hero.x = Z.x - 330; V2.tick(1); } g.hero.inv = 1e9; const O = g.obj; let i = 0, erro = 0;
        while (O && !O.done && i++ < 3000) { V2.tick(1); for (const e of g.enemies) if (!e.dead && i % 50 === 0) { e.hp = 0; e.die(1); } const P = V2.props.filter((q) => q.toca && q.breakable); if (k === 'lanternas' && i % 9 === 0 && P[0]) P.filter((q) => q.name === 'n_pedra')[0].toca(P.filter((q) => q.name === 'n_pedra')[0]); if (k === 'forja') { if (i === 60) { O.q = 10; O.ja = 0; P.find((q) => q.name === 'f_bigorna' && q.x === O.x).toca(); erro = O.n; } if (O.q === 78 && !O.ja) P.find((q) => q.name === 'f_bigorna' && q.x === O.x).toca(); } if (k === 'espelhos' && O.nevoa <= 0 && i % 20 === 0) { if (!erro) { O.e[(O.certo + 1) % 3].toca(); erro = O.n === 0 ? 1 : 9; } else O.e[O.certo].toca(); } }
        const z0 = g.zone; let j = 0; while (g.zone === z0 && j++ < 2500) { V2.tick(1); for (const e of g.enemies) if (!e.dead && j % 30 === 0) { e.hp = 0; e.die(1); } } r[k] = [O && O.k === k, O && O.ok, i, erro, g.zone > z0, !!g.forja];
      } return r;
    });
    ok(obj.lanternas[0] && obj.lanternas[1] && obj.lanternas[4], 'objetivo lanternas', obj); ok(obj.forja[1] && obj.forja[3] === 0 && obj.forja[4] && obj.forja[5], 'objetivo forja: fora de hora não conta e o prêmio vale', obj); ok(obj.espelhos[1] && obj.espelhos[3] === 1 && obj.espelhos[4], 'objetivo espelhos: o falso não conta', obj);
    // ---- clima: a ventania empurra e a defesa segura
    const vento = await q.evaluate(() => { const r = []; for (const guarda of [0, 1]) { const g = arena(7), e = bicho('selo', 600); void e; g.clima.vento = 1; g.clima.ciclo = 700; g.clima.lado = 1; const x = g.hero.x; for (let i = 0; i < 60; i++) { V2.K.down = !!guarda; g.hero.hp = 99; V2.tick(1); } V2.K.down = false; r.push(Math.round(g.hero.x - x)); } return r; });
    ok(vento[0] > 30 && vento[1] < 12, 'ventania empurra; defender segura', vento);
    // ---- fim da fase 10: epílogo, depois o resultado
    const ep = await q.evaluate(() => { V2.save.best = {}; V2.start(9); const g = V2.game; g.story = true; V2.save.hist = { '10ini': 1, '10chefe': 1, '10fim': 1 }; V2.tick(5); g.zone = 5; let n = 0; g.hero.inv = 1e9; while (!(g.bossRef && g.bossRef.type === 'omote') && n++ < 3000) { g.hero.x = Math.min(4000, g.hero.x + 9); for (const e of g.enemies) if (!e.dead && !e.T.boss && n % 20 === 0) { e.hp = 0; e.die(1); } V2.tick(1); } g.bossRef.hp = 0; g.bossRef.die(1); let k = 0; while (V2.scene === V2.scenes.stageScene && k++ < 700) V2.tick(1); const cena = V2.scene === V2.C3.epilogo; for (let i = 0; i < 700 && V2.scene === V2.C3.epilogo; i++) { if (i % 40 === 0) V2.KP.ok = true; V2.step(1); } return { n, k, cena, fim: V2.scene === V2.scenes.resultScene, best: V2.save.best[10], reflexo: V2.C3.epilogo.depois }; });
    ok(ep.cena && ep.fim && ep.best && ep.k > 120, 'epílogo depois do chefe final', ep);
  };

  const mapa = async () => {
    // ---- mapa: a fase escolhida fica sempre à vista, deitado e em pé; o progresso antigo abre o Capítulo 3
    for (const [nome, pg] of [['deitado', t], ['em pé', m]]) {
      const r = await pg.evaluate(() => { V2.save.unlocked = 10; const M = V2.scenes.mapScene, fora = []; V2.setScene(M); for (let i = 0; i < M.n(); i++) { M.sel = i; V2.step(60); const L = M.L(), [x, y] = L.nodes[i], [ax, ay, aw, ah] = L.area; if (x < ax + 20 || x > ax + aw - 20 || y < ay || y > ay + ah) fora.push([i, Math.round(x), Math.round(y)]); } return { n: M.n(), fora }; });
      ok(r.n >= 11 && !r.fora.length, 'mapa ' + nome + ': ' + r.n + ' pontos sempre à vista', r);
    }
    ok(await t.evaluate(() => V2.STAGES.length === 10 && JSON.parse(localStorage.getItem('ronin2d_v1')).best[7].rank === 'A'), 'progresso antigo continua valendo');
  };
  const un = await t.evaluate(() => V2.save.unlocked); ok(un === 8, 'quem terminou o Capítulo 2 abre a fase 8', un);
  await Promise.all([combate(), capitulo(), mapa()]);
  console.log(errs.length ? errs.join('\n') : 'EDIÇÃO 10 OK'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
