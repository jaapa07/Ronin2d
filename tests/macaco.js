// Teste do macaco: teclas e toques sorteados em todas as telas e modos, com semente fixa. Nada pode dar erro,
// nenhum número pode virar NaN, o progresso tem de continuar válido e a cena tem de seguir desenhando.
// uso: node tests/macaco.js [semente] [voltas]
const { chromium } = require('playwright');
const SEMENTE = +(process.argv[2] || 7), VOLTAS = +(process.argv[3] || 1);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), errs = [];
  const cel = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const roda = async (nome, o, k) => {
    const c = await b.newContext(o), p = await c.newPage(); let passos = 'abertura'; p.on('pageerror', (e) => errs.push(nome + ': ' + e.message + (e.stack || '').split('\n').slice(1, 3).join(' ')));
    await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.V2 && V2.ready());
    const r = await p.evaluate(async ({ k, toque, VOLTAS }) => {
      window.__manual = true; let s = k * 7919 + 13; const R = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, ri = (n) => (R() * n) | 0, um = (L) => L[ri(L.length)];
      Math.random = R; // tudo o que o jogo sorteia também segue a semente
      const S = V2.save, C = V2.scenes, cv = document.getElementById('cv'), ruins = [], fez = [], visto = new Set(), T = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyX', 'KeyC', 'KeyE', 'KeyQ', 'Space', 'ShiftLeft', 'Enter', 'Escape'], baixas = new Set();
      const tecla = (t, code) => dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })), solta = () => { for (const q of baixas) tecla('keyup', q); baixas.clear(); };
      const dedo = (t, x, y, id) => { const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: toque ? 'touch' : 'mouse', clientX: r.left + x * r.width, clientY: r.top + y * r.height, bubbles: true, cancelable: true })); };
      const cena = () => Object.keys(C).find((q) => C[q] === V2.scene) || (V2.scene === V2.TR.entrada ? 'torre' : V2.scene === V2.TREINO.entrada ? 'treino' : V2.scene === V2.APA.ajuste ? 'ajuste' : V2.scene === V2.C3.epilogo ? 'epilogo' : 'outra');
      const fin = (v) => typeof v === 'number' && isFinite(v);
      const confere = () => {
        const g = V2.game, r = []; if (g && V2.scene === C.stageScene) { const h = g.hero; for (const q of ['x', 'y', 'vx', 'vy', 'hp', 'sp']) if (!fin(h[q])) r.push('herói.' + q + '=' + h[q]); if (h.hp > h.maxHp + 0.01) r.push('vida acima do máximo'); if (h.x < -60 || h.x > g.stage.len + 60 || h.y > 420 || h.y < -900) r.push('herói fora da fase ' + [h.x | 0, h.y | 0]); for (const e of g.enemies) if (!fin(e.x) || !fin(e.y) || !fin(e.hp)) r.push(e.type + ' com NaN'); if (g.enemies.length > 90 || V2.projs.length > 600 || V2.hazards.length > 400) r.push('acúmulo ' + [g.enemies.length, V2.projs.length, V2.hazards.length]); if (!fin(g.gold) || !fin(g.score) || g.gold < 0) r.push('ouro ' + g.gold + ' pontos ' + g.score); }
        if (!fin(S.gold) || S.gold < 0) r.push('ouro guardado ' + S.gold); return r;
      };
      const nota = (m) => { ruins.push(m + ' | ' + cena() + ' | ' + fez.slice(-8).join(' ')); };
      const passo = (n, desenha) => { for (let i = 0; i < n; i++) { if (desenha && i === n - 1) V2.step(1); else V2.tick(1); } };
      // um ato: aperta, segura, solta, toca, arrasta; na luta, mais golpes que pausas
      const ato = () => {
        const luta = V2.scene === C.stageScene && !C.stageScene.paused, q = R();
        if (V2.scene === C.titleScene) { const L = [...document.querySelectorAll('#home button')].filter((x) => !x.hidden && x.offsetParent).map((x) => x.dataset.id).filter((x) => !['codeuse', 'codecopy', 'tela', 'instala'].includes(x)), id = um(L); fez.push('#' + id); if (id) C.titleScene.activate(id); }
        else if (toque ? q < 0.75 : q < 0.1) { const L = V2.layout(); let x = R(), y = R(); if (luta && q < 0.6) { const B = um(L.TB.filter((t) => t.a !== 'pause' || R() < 0.03).concat([L.STICK])); x = (B.x + (R() - 0.5) * B.r * 2) / L.CW; y = (B.y + (R() - 0.5) * B.r * 2) / L.CH; } const id = 1 + ri(3); fez.push('t' + x.toFixed(2) + ',' + y.toFixed(2)); dedo('pointerdown', x, y, id); passo(1 + ri(luta ? 14 : 3)); if (R() < 0.4) { dedo('pointermove', R(), R(), id); passo(1 + ri(6)); } dedo('pointerup', x, y, id); }
        else { const t = luta ? um(R() < 0.985 ? T.slice(0, 11) : T) : um(T); fez.push(t); if (baixas.has(t)) { tecla('keyup', t); baixas.delete(t); } else { tecla('keydown', t); baixas.add(t); if (!luta || R() < 0.6) { passo(1 + ri(3)); tecla('keyup', t); baixas.delete(t); } } }
        if (baixas.size > 3) solta();
      };
      const tudo = () => { S.heroes = V2.HEROES.map((h) => h.key); S.unlocked = V2.STAGES.length; S.tip = 99; S.gold = 60000; S.team = [um(S.heroes), um(S.heroes), um(S.heroes)].filter((q, i, a) => a.indexOf(q) === i); S.marcas = { 1: 7, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 7, 8: 7, 9: 7, 10: 7 }; };
      const sala = (tipo) => { V2.TR.comeca(um(['facil', 'normal', 'dificil'])); const g = V2.game; g.gold = 400; g.andar = tipo === 'chefe' ? 5 * (1 + ri(5)) : 1 + ri(30); V2.TR.montaSala(g, { tipo, premio: um(Object.keys(V2.TR.PREMIOS)) }); };
      const partidas = [...V2.STAGES.map((x, i) => ['fase' + (i + 1), () => V2.start(i, um(['facil', 'normal', 'dificil'])), 240, 1]), ['arena', () => { V2.start(99); V2.game.wave = ri(30); }, 240, 1], ['torre', () => V2.setScene(V2.TR.entrada), 40], ['subida', () => sala('luta'), 150, 1], ['subida2', () => sala(um(['chefe', 'elite'])), 150, 1], ['tesouro', () => sala('tesouro'), 40, 1], ['mercador', () => sala('mercador'), 60, 1], ['descanso', () => sala('descanso'), 40, 1], ['encontro', () => sala('evento'), 60, 1], ['retoma', () => { if (!V2.TR.retoma()) V2.setScene(V2.TR.entrada); }, 60, 1], ['provas', () => V2.setScene(V2.TREINO.entrada), 50], ['treino', () => V2.TREINO.comeca(um(S.heroes), ri(6)), 150, 1], ['mapa', () => V2.setScene(C.mapScene), 60], ['equipe', () => V2.setScene(C.teamScene), 60], ['dojo', () => V2.setScene(C.dojoScene), 60], ['vila', () => V2.setScene(C.village), 90], ['desafios', () => V2.setScene(C.chalScene), 40], ['evolução', () => V2.setScene(C.evolutionScene), 60], ['posto', () => C.lodge.open(ri(4)), 90], ['título', () => V2.setScene(C.titleScene), 60]];
      if (toque) partidas.push(['ajuste', () => V2.APA.ajuste.abre(C.titleScene), 60]);
      let quadros = 0; const t0 = performance.now();
      for (let v = 0; v < VOLTAS; v++) for (const [n, abre, atos, luta] of partidas) {
        tudo(); window.__cinema = R() < 0.5 ? 1 : 0; window.__passagem = R() < 0.5 ? 1 : 0; fez.length = 0; fez.push(n);
        try {
          abre(); passo(3, 1); const g0 = V2.game;
          for (let i = 0; i < atos; i++) {
            ato(); passo(1 + ri(luta ? 9 : 4), i % 3 === 0); visto.add(cena()); quadros += 6; const h = V2.game && V2.game.hero;
            if (luta && h && R() < 0.5) h.hp = h.maxHp; if (luta && V2.scene === C.stageScene && i % 40 === 39) { if (R() < 0.5) { for (const e of V2.game.enemies) if (!e.dead && !e.spawnT && R() < 0.8) { e.hp = 1; } } if (!V2.game.stage.endless) h.x = Math.min(V2.game.maxX - 20, h.x + 500); }
            const r = confere(); if (r.length) { nota(r.join('; ')); break; }
            if (i % 60 === 0) await new Promise((f) => setTimeout(f, 0));
          }
          solta(); for (let id = 1; id < 4; id++) dedo('pointerup', 0, 0, id);
          const cod = V2.saveCode(); if (!V2.readCode(cod)) nota('código do progresso inválido');
        } catch (e) { nota('ERRO ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).map((q) => q.trim().replace(/http:\S*\/src\//, '')).join(' < ')); solta(); try { V2.setScene(C.titleScene); } catch (x) {} }
      }
      return { ruins, visto: [...visto], ms: Math.round(performance.now() - t0) };
    }, { k, toque: !!o.hasTouch, VOLTAS });
    for (const x of r.ruins.slice(0, 8)) errs.push(nome + ' (semente ' + k + '): ' + x); console.log(r.ruins.length ? 'RUIM' : 'ok', nome, 'semente', k, r.ms + ' ms, telas:', r.visto.length); await c.close();
  };
  await Promise.all([roda('computador', { viewport: { width: 1280, height: 720 } }, SEMENTE), roda('deitado', cel(844, 390), SEMENTE + 1), roda('em pé', cel(390, 844), SEMENTE + 2)]);
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('MACACO OK');
})();
