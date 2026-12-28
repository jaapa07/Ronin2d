// Sala de Treino: toda prova tem solução, a prova só conta quando é o jogador que faz, faixas, prêmios, pausa e emendas do combo.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [];
  const ok = (c, m, x = '') => { if (!c) errs.push('FALHOU: ' + m + ' ' + JSON.stringify(x)); else console.log('ok', m); };
  const abre = async (o = {}) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 960, height: 540 } }, o)), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n')[1]));
    await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.V2 && V2.ready());
    await p.evaluate(() => { window.__manual = true; const S = V2.save; S.heroes = V2.HEROES.map((h) => h.key); S.tip = 99; S.team = ['ren', 'yuki', 'kuro'];
      window.solta = () => { for (const k of ['left', 'right', 'up', 'down', 'atk']) V2.K[k] = false; };
      window.aperta = (k, seta) => { solta(); if (seta) V2.K[seta] = true; V2.KP[k] = true; V2.tick(1); delete V2.KP[k]; solta(); };
      window.ate = (max, f) => { let n = 0; while (n++ < max && !f()) V2.tick(1); return n <= max; };
      // o combo de quatro golpes, apertado como um jogador
      window.quatro = () => { const g = V2.game, h = g.hero; h.x = g.sala.boneco.x - 40; h.face = 1; ate(200, () => g.sala.boneco.state === 'walk' && !g.sala.boneco.air); for (let i = 0; i < 4; i++) { const n = h.moveN || 0; ate(40, () => { aperta('atk'); return (h.moveN || 0) > n; }); V2.tick(2); } }; });
    return p;
  };
  const cel = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const [p, q, r, m, l] = await Promise.all([abre(), abre(), abre(), abre(cel(390, 844)), abre(cel(844, 390))]);

  // ---- a demonstração aperta os botões de verdade: se ela vence, a prova tem solução
  const solucao = async (pg, parte) => {
    const e = await pg.evaluate((parte) => {
      const T = V2.TREINO, ks = ['f', ...V2.HEROES.map((h) => h.key)].filter((k, i) => i % 2 === parte), ruins = []; let n = 0;
      for (const k of ks) T.lista(k).forEach((P, i) => { for (const lado of [0, 1]) { T.comeca(k, i); const g = V2.game, S = g.sala; V2.tick(20); if (lado) g.hero.x = 610; T.mostra(g); let t = 0; while (S.demo && t++ < 1500) V2.tick(1); n++; if (!S.demoOk) ruins.push([k, i + 1, lado, S.demoErro]); if (S.fim || T.feita(k, i)) ruins.push([k, i + 1, 'a demonstração não pode valer prêmio']); } });
      return { n, ruins, gold: V2.save.gold };
    }, parte);
    ok(e.n >= 100 && !e.ruins.length, 'toda prova tem solução, dos dois lados (' + e.n + ' demonstrações)', e);
  };

  // ---- o jogador vence, erra, repete; prêmio uma vez só
  const prova = async () => {
    const e = await r.evaluate(() => {
      const T = V2.TREINO, S = V2.save, o = {}; S.gold = 100; const kills = JSON.stringify(S.stats); T.comeca('ren', 0); V2.tick(30); const g = V2.game;
      quatro(); ate(160, () => g.sala.fim); o.venceu = g.sala.fim; o.gold = S.gold; o.feita = T.feita('ren', 0); o.total = T.total(); o.stat = S.stats.provas; o.ban = 1;
      ate(260, () => g.sala.idx === 1); o.proxima = [g.sala.k, g.sala.idx, g.sala.fim];
      // golpe errado zera e explica
      g.hero.x = g.sala.boneco.x - 40; g.hero.face = 1; ate(200, () => g.sala.boneco.state === 'walk'); aperta('atk'); V2.tick(14); o.andou = g.sala.i; aperta('atk', 'up'); V2.tick(2); o.erro = [g.sala.i, g.sala.erro && g.sala.erro.txt];
      // esperar demais também derruba o combo
      ate(300, () => g.hero.state === 'idle' && g.sala.boneco.state === 'walk' && !g.sala.boneco.air && !g.sala.erro); g.hero.x = g.sala.boneco.x - 40; g.hero.face = 1; aperta('atk'); V2.tick(6); const i0 = g.sala.i; ate(200, () => !g.sala.i); o.demora = [i0, g.sala.i, g.sala.erro && g.sala.erro.txt];
      // repetir uma prova vencida não paga de novo
      T.comeca('ren', 0); V2.tick(30); quatro(); ate(160, () => V2.game.sala.fim); o.repete = [V2.game.sala.fim, S.gold, S.stats.provas];
      const st = Object.assign({}, S.stats); delete st.provas; o.stats = JSON.stringify(st) === kills; o.xp = JSON.stringify(S.journey && S.journey.roster && S.journey.roster.ren); o.vida = V2.game.hero.hp === V2.game.hero.maxHp; return o;
    });
    ok(e.venceu === 1 && e.feita && e.gold === 110 && e.stat === 1, 'vencer marca a prova e paga o ouro', e); ok(e.proxima[1] === 1 && !e.proxima[2], 'passa sozinho para a próxima prova', e.proxima);
    ok(e.andou === 1 && /Saiu Lançador, era Avanço/.test(e.erro[1]), 'golpe errado zera e diz qual era', e.erro); ok(e.demora[0] === 1 && !e.demora[1] && /Demorou/.test(e.demora[2]), 'esperar demais derruba o combo', e.demora);
    ok(e.repete[0] === 1 && e.repete[1] === 110 && e.repete[2] === 1, 'repetir não paga de novo', e.repete); ok(e.stats && e.vida, 'treino não mexe nas estatísticas da jornada', e);

    // completar os fundamentos: bônus, faixa e traje
    const f = await r.evaluate(() => {
      const T = V2.TREINO, S = V2.save; for (let i = 0; i < 9; i++) T.marca('f', i); S.gold = 0; delete S.trajes; T.comeca('f', 9); V2.tick(20); T.venceu(V2.game, V2.game.sala); const a = { gold: S.gold, trajes: S.trajes, faixa: T.FAIXAS[T.faixa()][0], total: T.total() };
      ate(300, () => V2.scene !== V2.scenes.stage && V2.scene === T.entrada); a.voltou = V2.scene === T.entrada; for (const h of V2.HEROES) for (let i = 0; i < 6; i++) T.marca(h.key, i); a.preta = [T.total(), T.MAX, T.FAIXAS[T.faixa()][0]]; return a;
    });
    ok(f.gold === 115 && f.trajes && f.trajes[0] === 'dogi' && f.faixa === 'amarela', 'fundamentos completos dão bônus e traje', f); ok(f.voltou, 'com tudo vencido, volta para a lista'); ok(f.preta[0] === 112 && f.preta[1] === 112 && f.preta[2] === 'preta', 'faixa preta com as 112 provas', f.preta);

    // progresso guardado: o código leva as provas e recusa tipo errado
    const c = await r.evaluate(() => { const S = V2.save, cod = V2.saveCode(), o = V2.readCode(cod); const ruim = JSON.parse(JSON.stringify(S)); ruim.treino = 5; const guarda = S.treino; S.treino = 5; const c2 = V2.saveCode(); S.treino = guarda; const v = V2.readCode(c2); return { tem: !!(o && o.treino && o.treino.h.ren), ruim: v && 'treino' in v && typeof v.treino !== 'object' }; });
    ok(c.tem && !c.ruim, 'o código de progresso leva as provas', c);

    // sala de defesa: aparar três vezes, como jogador
    const d = await r.evaluate(() => { const T = V2.TREINO; T.comeca('f', 6); V2.tick(20); const g = V2.game, e = g.sala.boneco, h = g.hero; V2.save.treino.f = 0; let n = 0; while (!g.sala.fim && n++ < 1500) { const na = (e.state === 'wind' && e.st <= 6) || (e.state === 'attack' && e.st < 4); V2.K.down = na; h.face = e.x < h.x ? -1 : 1; V2.tick(1); } V2.K.down = false; return { fim: g.sala.fim, n: g.sala.n, q: n }; });
    ok(d.fim === 1 && d.n === 3, 'aparar três vezes vence a lição', d);
  };

  // ---- pausa, combos emendados e Arena
  const resto = async () => {
    const e = await p.evaluate(async () => {
      const o = {}, st = () => V2.scenes.stage || V2.J.cenas().stageScene, nomes = () => st().opcoes().map((l) => l[0]);
      V2.TREINO.comeca(null, 0); V2.tick(20); o.treino = nomes(); const S = V2.game.sala, at = S.ataca; st().opcoes().find((l) => /Boneco/.test(l[0]))[1](); o.ataca = [at, V2.game.sala.ataca];
      V2.start(0, 'normal'); V2.tick(30); o.fase = nomes(); V2.game.score = 999; st().opcoes().find((l) => /Recomeçar/.test(l[0]))[1](); V2.tick(5); o.recomecou = [V2.game.score, V2.game.stage.id, V2.scene === st()];
      V2.save.gold = 10; V2.save.best = V2.save.best || {}; V2.start(99, 'normal'); V2.tick(30); o.arena = nomes(); V2.game.gold = 77; V2.game.waveN = 6; const L = st().opcoes(); L[L.length - 1][1](); o.ouro = V2.save.gold; await new Promise((k) => setTimeout(k, 30));
      // X, E e C apertados no começo do golpe saem assim que o corte passa
      const emenda = (k, campo) => { V2.start(0, 'normal'); V2.tick(60); const g = V2.game, h = g.hero; g.enemies.length = 0; h.sp = 100; h.lv = Math.max(3, h.lv); h.techCd = 0; h.air = false; h.y = 318; h.state = 'idle'; aperta('atk'); V2.tick(1); const m = h.move; aperta(k); const cedo = h.state; let n = 0; while (h.state !== 'cast' && n++ < 40) V2.tick(1); return [!!m, cedo, h.state, n]; };
      o.x = emenda('sp'); o.e = emenda('tech'); o.c = emenda('ult'); return o;
    });
    ok(e.treino.some((l) => /Escolher/.test(l)) && e.treino.some((l) => /Boneco/.test(l)) && !e.treino.some((l) => /Recomeçar/.test(l)), 'pausa do treino', e.treino); ok(!e.ataca[0] && e.ataca[1], 'boneco passa a atacar pela pausa', e.ataca);
    ok(e.fase.includes('Recomeçar a fase') && e.recomecou[0] === 0 && e.recomecou[1] === 1 && e.recomecou[2], 'recomeçar a fase pela pausa', e); ok(e.arena.includes('Recomeçar a Arena') && e.ouro === 87, 'sair da Arena pela pausa guarda o ouro', e.ouro);
    for (const k of ['x', 'e', 'c']) ok(e[k][0] && e[k][1] === 'atk' && e[k][2] === 'cast' && e[k][3] < 14, k.toUpperCase() + ' emenda no golpe em andamento', e[k]);
  };

  // ---- telas: entrada, toque no botão, dupla com equipe curta
  const telas = async () => {
    const e = await m.evaluate(() => {
      const T = V2.TREINO, o = {}; T.abre('ren'); V2.tick(20); V2.step(1); o.pag = T.entrada.pg; V2.KP.tap = [600, 68]; V2.tick(1); o.prox = T.entrada.pg; V2.KP.tap = [400, 110]; V2.tick(10); V2.KP.tap = [400, 110]; V2.tick(1); V2.tick(2); o.abriu = [V2.scene !== T.entrada, V2.game.sala && V2.game.sala.k, V2.game.sala && V2.game.sala.idx];
      V2.step(20); const S = V2.game.sala, bt = S.bt; o.bt = !!bt; const t = V2.J.toque; o.sw = [document.documentElement.scrollWidth, innerWidth]; return o;
    });
    ok(e.prox === e.pag + 1 && e.abriu[0] && e.abriu[1] !== 'f' && e.bt, 'entrada responde ao toque', e); ok(e.sw[0] <= e.sw[1], 'sem rolagem lateral', e.sw);
    // toque de verdade no botão "Ver como", em pé e deitado
    for (const [nome, pg] of [['em pé', m], ['deitado', l]]) {
      const alvo = await pg.evaluate(() => { V2.TREINO.comeca('ren', 1); V2.step(30); const q = V2.game.sala.bt, L = V2.layout(), R = document.querySelector('canvas').getBoundingClientRect(), k = L.PORT ? L.CW / L.VP : 1; return [R.left + (q.x + q.w / 2) * k * R.width / L.CW, R.top + ((q.y + q.h / 2) * k + (L.PORT ? L.OY : 0)) * R.height / L.CH]; });
      await pg.touchscreen.tap(alvo[0], alvo[1]); const v = await pg.evaluate(() => { V2.tick(2); const d = !!V2.game.sala.demo; V2.KP.atk = true; V2.tick(1); return [d, !!V2.game.sala.demo]; });
      ok(v[0] && !v[1], 'tocar em "Ver como" mostra e apertar um botão interrompe (' + nome + ')', [v, alvo]);
    }
    const d = await q.evaluate(() => { const T = V2.TREINO; V2.save.heroes = ['ren', 'yuki', 'kuro']; V2.save.team = ['ren']; T.comeca('f', 9); const a = V2.game.team.map((h) => h.d.key); V2.save.team = ['ren', 'yuki', 'kuro']; T.comeca('kuro', 2); const b = V2.game.team.map((h) => h.d.key); T.comeca('f', 0); T.monta(V2.game, 'f', 9); V2.tick(3); return { a, b, c: V2.game.team.map((h) => h.d.key), pags: T.entrada.paginas().length }; });
    ok(d.a.length >= 2 && d.b[0] === 'kuro' && d.pags === 4, 'equipe da prova se ajusta ao herói e à dupla', d);
  };
  await Promise.all([solucao(p, 0).then(resto), solucao(q, 1), prova(), telas()]);
  const limpo = errs.filter((e) => !/google/.test(e)); console.log(limpo.length ? limpo.join('\n') : 'TREINO OK'); await b.close(); process.exit(limpo.length ? 1 : 0);
})();
