// Jogo instalado no aparelho: manifesto, ícones, cópia sem internet, pedido de instalação e ajuste dos botões de toque.
// Sobe um servidor próprio para poder desligá-lo no meio do teste: é o jeito mais fiel de "ficar sem internet".
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json' };
(async () => {
  const errs = [], ok = (c, m, x = '') => { if (!c) errs.push('FALHOU: ' + m + ' ' + JSON.stringify(x)); else console.log('ok', m); };
  let extra = '', lento = 0; const pedidos = {}, vivos = new Set();
  const liga = (porta) => new Promise((pronto) => { const s = http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(RAIZ, u.endsWith('/') ? u + 'index.html' : u); pedidos[u] = (pedidos[u] || 0) + 1;
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    let c = fs.readFileSync(f); if (u.endsWith('src/historia.js')) c = Buffer.concat([c, Buffer.from('\n' + extra)]);
    setTimeout(() => { r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); r.end(c); }, lento);
  }); s.on('connection', (k) => { vivos.add(k); k.on('close', () => vivos.delete(k)); }); s.listen(porta, '127.0.0.1', () => pronto(s)); });
  const desliga = (s) => new Promise((f) => { for (const k of vivos) k.destroy(); s.close(f); });
  let srv = await liga(0); const porta = srv.address().port, URLB = `http://127.0.0.1:${porta}/`;
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  const cel = (width, height, o = {}) => Object.assign({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, o);
  const abre = async (o, app) => { const c = await b.newContext(o); if (app) await c.addInitScript(() => { window.__app = 1; }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message + (e.stack || '').split('\n')[1])); await p.goto(URLB); await p.waitForFunction(() => window.V2 && V2.ready()); return p; };
  const toque = (p, tipo, id, x, y) => p.evaluate(([t, id, x, y]) => { const cv = document.getElementById('cv'), r = cv.getBoundingClientRect(), L = V2.layout(); cv.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + x * r.width / L.CW, clientY: r.top + y * r.height / L.CH, bubbles: true })); }, [tipo, id, x, y]);
  const lugar = (p) => p.evaluate(() => { const L = V2.layout(), o = { CW: L.CW, CH: L.CH, stick: { x: L.STICK.x, y: L.STICK.y, r: L.STICK.r } }; for (const b of L.TB) o[b.a] = { x: b.x, y: b.y, r: b.r }; return o; });

  // ------------------------------------------------ manifesto e ícones
  const p = await abre(cel(844, 390), true);
  const m = await p.evaluate(async () => {
    const l = document.querySelector('link[rel=manifest]').href, m = await (await fetch(l)).json(), tam = [];
    const med = (u) => new Promise((f) => { const i = new Image(); i.onload = () => f(i.width + 'x' + i.height); i.onerror = () => f('erro'); i.src = new URL(u, l).href; });
    for (const i of m.icons) tam.push([i.sizes, await med(i.src), i.purpose]);
    return { m, tam, apple: await med(document.querySelector('link[rel=apple-touch-icon]').href), escopo: new URL(m.start_url, l).href.startsWith(new URL(m.scope, l).href), nome: m.name.length && m.short_name.length <= 12 };
  });
  ok(m.tam.length === 3 && m.tam.every(([a, c]) => a === c) && m.apple === '180x180', 'ícones no tamanho declarado', [m.tam, m.apple]);
  ok(['192x192', '512x512'].every((t) => m.tam.some((q) => q[0] === t && q[2] === 'any')) && m.tam.some((q) => q[2] === 'maskable') && m.escopo && m.nome && /standalone|fullscreen/.test(m.m.display), 'manifesto completo', m.m);

  // ------------------------------------------------ sem internet
  const guardou = await p.evaluate(() => V2.APA.guarda()), cdp = await p.context().newCDPSession(p), outroDia = () => cdp.send('Network.clearBrowserCache'); // esquece a memória do navegador, mas não a cópia do jogo
  const caixa = await p.evaluate(async () => { const n = await caches.keys(), c = await caches.open(n[0]), k = (await c.keys()).map((q) => new URL(q.url).pathname); return { n, total: k.length, k, faltam: V2.J.arquivos().filter((a) => !k.includes('/' + a)) }; });
  ok(guardou && caixa.n.length === 1 && !caixa.faltam.length && ['/', '/manifest.webmanifest', '/src/game.js', '/src/aparelho.js', '/assets/icone-192.png'].every((q) => caixa.k.includes(q)), 'guarda o jogo inteiro no aparelho', { guardou, n: caixa.n, total: caixa.total, faltam: caixa.faltam });
  // com internet, vale o que está no site, mesmo com cópia guardada
  extra = 'window.__novidade = 7;'; await outroDia(); await p.goto(URLB); await p.waitForFunction(() => window.V2 && V2.ready());
  ok(await p.evaluate(() => window.__novidade) === 7, 'atualização do site aparece na primeira visita');
  const sup = await p.evaluate(() => !!navigator.serviceWorker.controller); ok(sup, 'a página abre pela cópia');
  await outroDia(); await desliga(srv);
  const foraDoAr = await p.evaluate(() => fetch('naoexiste.txt').then(() => 'respondeu', () => 'fora'));
  await p.goto(URLB + '?ir=treino'); await p.waitForFunction(() => window.V2 && V2.ready());
  const off = await p.evaluate(async () => {
    window.__manual = true; const som = await fetch('assets/sfx/taiko.wav').then((r) => r.ok && r.arrayBuffer()).then((a) => a && a.byteLength, () => 0);
    await new Promise((f) => setTimeout(f, 200)); const treino = V2.scene === V2.TREINO.entrada; V2.start(8); V2.tick(60); V2.step(2); return { som, treino, novo: window.__novidade, fase: V2.game.stage.id, vivo: V2.game.hero.hp > 0 };
  });
  ok(foraDoAr === 'fora' && off.vivo && off.fase === 9 && off.novo === 7 && off.som > 1000, 'sem internet o jogo abre, com som e a última versão', { foraDoAr, off });
  ok(off.treino, 'atalho do ícone leva direto ao treino');
  srv = await liga(porta); extra = 'window.__novidade = 8;'; await outroDia(); await p.goto(URLB); await p.waitForFunction(() => window.V2 && V2.ready());
  ok(await p.evaluate(() => window.__novidade) === 8, 'quando a internet volta, volta a versão do site');

  lento = 9000; extra = 'window.__novidade = 9;'; await outroDia(); const t0 = Date.now(); await p.goto(URLB); await p.waitForFunction(() => window.V2 && V2.ready(), null, { timeout: 30000 }); const levou = Date.now() - t0; lento = 0;
  ok(await p.evaluate(() => window.__novidade) === 8 && levou > 4500 && levou < 8500, 'internet lenta demais: espera uma vez só e abre com a cópia', levou);

  // ------------------------------------------------ pedido de instalação
  const q = await abre(cel(390, 844));
  const inst = await q.evaluate(async () => {
    const T = V2.scenes.titleScene, vis = () => T.linhas().flat(), antes = vis(); T.modal(true); T.refresh(); const semPedido = vis().includes('instala');
    const e = new Event('beforeinstallprompt', { cancelable: true }); let abriu = 0; e.prompt = () => { abriu++; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e);
    const comPedido = vis().includes('instala'); T.activate('instala'); await e.userChoice; await 0; T.refresh(); return { semPedido, comPedido, abriu, preso: e.defaultPrevented, depois: vis().includes('instala'), antes };
  });
  ok(!inst.semPedido && inst.comPedido && inst.abriu === 1 && inst.preso && !inst.depois, 'opção de instalar aparece só quando o navegador oferece', inst);
  const i = await abre(cel(390, 844, { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }));
  const ios = await i.evaluate(() => { const T = V2.scenes.titleScene; T.modal(true); T.refresh(); T.activate('instala'); const s = [...document.querySelectorAll('.sheet section')].map((q) => !q.hidden), t = document.querySelectorAll('.sheet section')[2].textContent; T.activate('appback'); return { s, t: /Tela de Início/.test(t), volta: [...document.querySelectorAll('.sheet section')].map((q) => !q.hidden) }; });
  ok(ios.s.join() === 'false,false,true' && ios.t && ios.volta.join() === 'true,false,false', 'iPhone mostra o passo a passo', ios);

  // ------------------------------------------------ botões de toque
  for (const [nome, w, h] of [['deitado', 844, 390], ['em pé', 390, 844]]) {
    const t = await abre(cel(w, h)); await t.evaluate(() => { window.__manual = true; V2.save.tip = 99; const e = new PointerEvent('pointerdown', { pointerId: 9, pointerType: 'touch', clientX: 1, clientY: 1, bubbles: true }); document.getElementById('cv').dispatchEvent(e); document.getElementById('cv').dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', bubbles: true })); });
    const A = await lugar(t), dentro = (L) => Object.entries(L).every(([k, q]) => typeof q !== 'object' || (q.x - q.r >= 0 && q.x + q.r <= L.CW && q.y - q.r >= 0 && q.y + q.r <= L.CH));
    await t.evaluate(() => { V2.APA.ajuste.abre(V2.scenes.titleScene); V2.step(5); V2.APA.ajuste.mexe('canhoto'); V2.step(1); });
    const C = await lugar(t); ok(['atk', 'jump', 'ult', 'stick'].every((k) => Math.abs(A.CW - A[k].x - C[k].x) < 1.5 && Math.abs(A[k].y - C[k].y) < 1), nome + ': canhoto espelha os botões', [A.atk, C.atk]);
    const tam = await t.evaluate(() => { for (let i = 0; i < 20; i++) V2.APA.ajuste.mexe('esc+'); const g = V2.APA.cfg().esc; V2.step(1); return g; }), G = await lugar(t);
    const min = await t.evaluate(() => { for (let i = 0; i < 40; i++) V2.APA.ajuste.mexe('esc-'); return V2.APA.cfg().esc; }), P = await lugar(t);
    ok(tam === 1.35 && min === 0.7 && Math.abs(G.atk.r / A.atk.r - 1.35) < 0.01 && Math.abs(P.atk.r / A.atk.r - 0.7) < 0.01 && dentro(G) && dentro(P), nome + ': tamanho vai de 70% a 135% sem sair da tela', { tam, min, G: G.atk, P: P.atk });
    // arrasta o Golpe com o dedo de verdade
    await t.evaluate(() => { V2.APA.ajuste.mexe('volta'); V2.step(1); }); const D0 = await lugar(t), alvo = nome === 'deitado' ? [430, 320] : [330, 940];
    await toque(t, 'pointerdown', 3, D0.atk.x + 4, D0.atk.y - 3); await toque(t, 'pointermove', 3, alvo[0] + 40, alvo[1] + 10); await toque(t, 'pointermove', 3, alvo[0] + 4, alvo[1] - 3); await t.evaluate(() => V2.step(1)); await toque(t, 'pointerup', 3, alvo[0], alvo[1]);
    const D = await lugar(t); ok(Math.hypot(D.atk.x - alvo[0], D.atk.y - alvo[1]) < 2 && D.jump.x === D0.jump.x, nome + ': arrastar muda o botão de lugar', [D.atk, alvo]);
    // fecha pelo botão Pronto, recarrega e o lugar continua
    const pr = await t.evaluate(() => { const A = V2.APA.ajuste, p = A.painel(), q = A.itens().find((q) => q[0] === 'pronto'); return [p.x + (q[1] + q[3] / 2) * p.k, p.y + (q[2] + q[4] / 2) * p.k]; });
    await toque(t, 'pointerdown', 4, ...pr); await t.evaluate(() => V2.step(1)); await toque(t, 'pointerup', 4, ...pr); const saiu = await t.evaluate(() => V2.scene === V2.scenes.titleScene);
    await t.reload(); await t.waitForFunction(() => window.V2 && V2.ready()); const E = await lugar(t); ok(saiu && Math.hypot(E.atk.x - alvo[0], E.atk.y - alvo[1]) < 2, nome + ': o lugar fica salvo', [saiu, E.atk]);
    // luta com o botão no lugar novo, canhoto e direcional solto
    await t.evaluate(() => { window.__manual = true; V2.save.tip = 99; V2.save.toque.canhoto = 1; V2.save.toque.solto = 1; V2.save.toque.l = {}; V2.save.toque.p = {}; V2.J.arrumaToque(); V2.start(99); V2.game.enemies.length = 0; V2.game.waveDelay = 1e9; V2.tick(30); });
    await toque(t, 'pointerdown', 9, 2, 2); await toque(t, 'pointerup', 9, 2, 2);
    const L = await lugar(t), x0 = await t.evaluate(() => V2.game.hero.x), sx = L.CW * 0.72, sy = nome === 'deitado' ? 230 : L.CH * 0.8;
    await toque(t, 'pointerdown', 5, sx, sy); await toque(t, 'pointermove', 5, sx + L.stick.r * 0.7, sy); const N = await lugar(t); await t.evaluate(() => V2.tick(40)); const x1 = await t.evaluate(() => V2.game.hero.x);
    await toque(t, 'pointerdown', 6, L.atk.x, L.atk.y); const golpe = await t.evaluate(() => { const v = new Set(); for (let i = 0; i < 12; i++) { V2.tick(1); v.add(V2.game.hero.state); } return [...v]; }); await toque(t, 'pointerup', 6, L.atk.x, L.atk.y); await toque(t, 'pointerup', 5, sx, sy); const F = await lugar(t);
    ok(L.stick.x > L.CW / 2 && L.atk.x < L.CW / 2 && Math.hypot(N.stick.x - sx, N.stick.y - sy) < 2 && x1 - x0 > 40 && golpe.some((s) => /atk|charge/.test(s)) && F.stick.x === L.stick.x, nome + ': canhoto com direcional solto anda e bate', { L: [L.stick, L.atk], N: N.stick, andou: x1 - x0, golpe });
    // o ajuste é do aparelho: não vai no código do progresso, e código de outro aparelho não mexe nele
    const cod = await t.evaluate(() => { const c = V2.saveCode(), o = V2.readCode(c); V2.save.toque.esc = 1.2; V2.useCode(V2.readCode(c)); return { leva: 'toque' in o || 'guardado' in o, esc: V2.save.toque.esc }; });
    ok(!cod.leva && cod.esc === 1.2, nome + ': o ajuste não viaja no código', cod);
    // dados estragados não derrubam o jogo
    const ruim = await t.evaluate(() => { const r = []; for (const v of ['x', 5, [], null, { esc: 'a', alfa: NaN, l: 3, p: { atk: 'z', jump: [1e9, null] }, canhoto: 'sim' }]) { V2.save.toque = v; V2.J.arrumaToque(); V2.step(1); r.push(V2.layout().TB.concat(V2.layout().STICK).every((b) => isFinite(b.x) && isFinite(b.y) && isFinite(b.r))); } return r; });
    ok(ruim.every(Boolean), nome + ': ajuste estragado volta ao padrão', ruim);
    // o atalho na pausa abre o ajuste e volta para a pausa
    const at = await t.evaluate(() => { V2.save.toque = undefined; V2.J.arrumaToque(); V2.start(0); V2.game.talk = null; V2.tick(5); V2.game.talk = null; V2.scenes.stageScene.paused = true; V2.step(1); return V2.layout().PORT ? null : V2.toCanvas(430, 42); });
    if (at) { await toque(t, 'pointerdown', 7, ...at); const r = await t.evaluate(() => { V2.step(1); const a = V2.scene === V2.APA.ajuste; V2.APA.ajuste.fecha(); V2.step(2); return [a, V2.scene === V2.scenes.stageScene && V2.scenes.stageScene.paused]; }); ok(r[0] && r[1], nome + ': atalho na pausa', r); }
    await t.close();
  }

  // ------------------------------------------------ arquivo único: sem manifesto, sem cópia, com ícone embutido
  const arq = path.join(RAIZ, 'Ronin-do-Veu.html');
  if (fs.existsSync(arq)) {
    const c = await b.newContext(cel(844, 390)); await c.addInitScript(() => { window.__app = 1; }); const f = await c.newPage(); f.on('pageerror', (e) => errs.push('arquivo único: ' + e.message)); await f.goto('file://' + arq); await f.waitForFunction(() => window.V2 && V2.ready());
    const r = await f.evaluate(async () => ({ man: !!document.querySelector('link[rel=manifest]'), ic: document.querySelector('link[rel=icon]').href.startsWith('data:image/png'), g: await V2.APA.guarda(), inst: V2.APA.podeInstalar() })); ok(!r.man && r.ic && r.g === false && !r.inst, 'arquivo único não tenta instalar nem guardar', r);
  }
  await b.close(); await desliga(srv);
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('CELULAR OK');
})();
