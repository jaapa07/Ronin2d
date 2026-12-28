/* Ronin do Véu — aparelho: instalar como app, jogar sem internet, tela cheia, tela acesa e o ajuste dos botões de toque.
   Nada daqui é preciso para jogar: se o navegador não oferece um recurso, a opção some.
   Carrega antes de game.js; recebe a ponte J. */
window.RoninAparelho = (J) => {
const { ctx, clamp, text, card, title } = J;
const hipot = Math.hypot, num = (v, a, b, p) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : p);

// ------------------------------------------------------------ botões de toque: tamanho, destaque, mão e lugar de cada um
// save.toque = { esc, alfa, canhoto, solto, l: { botão: [dx, dy] }, p: {...} }   l = deitado, p = em pé
const PADRAO = () => ({ esc: 1, alfa: 1, canhoto: 0, solto: 0, l: {}, p: {} }), obj = (q) => q && typeof q === 'object' && !Array.isArray(q);
function cfg() {
  const c = J.save.toque; if (!obj(c)) return PADRAO();
  c.esc = num(c.esc, 0.7, 1.35, 1); c.alfa = num(c.alfa, 0.4, 2, 1); c.canhoto = c.canhoto ? 1 : 0; c.solto = c.solto ? 1 : 0; for (const k of ['l', 'p']) if (!obj(c[k])) c[k] = {}; return c;
}
// recebe os lugares padrão da tela atual e devolve com as escolhas de quem joga
function arruma(TB, ST) {
  const c = cfg(), P = J.PORT, CW = J.CW, CH = J.CH, lugar = P ? c.p : c.l, topo = P ? J.ZT : 28, eixo = P ? (J.ZT + CH) / 2 + 2 : CH;
  const poe = (b, k) => {
    if (k !== 'pause') { const lado = b.x > CW / 2 ? CW : 0; b.x = lado + (b.x - lado) * c.esc; b.y = eixo + (b.y - eixo) * c.esc; b.r *= c.esc; if (c.canhoto) b.x = CW - b.x; }
    const d = lugar[k]; if (Array.isArray(d)) { b.x += num(d[0], -2e3, 2e3, 0); b.y += num(d[1], -2e3, 2e3, 0); }
    b.x = clamp(b.x, b.r + 2, CW - b.r - 2); b.y = clamp(b.y, (k === 'pause' && !P ? 0 : topo) + b.r + 2, CH - b.r - 2);
  };
  for (const b of TB) poe(b, b.a); poe(ST, 'stick');
}
// área em que o dedo vira direcional
const zona = (x, y, ST) => { const e = ST.x < J.CW / 2; return (e ? x : J.CW - x) < J.CW * 0.42 && y > (J.PORT ? J.ZT : J.OY + 130); };

const NOME = { atk: 'Golpe', jump: 'Pulo', sp: 'Especial', tech: 'Técnica', ult: 'Golpe máximo', dash: 'Esquiva', tag: 'Troca', pause: 'Pausa', stick: 'Direcional' };
const ajuste = {
  full: true, t: 0, volta: null, pega: new Map(),
  abre(volta, depois) { this.volta = volta; this.depois = depois; this.t = 0; this.pega.clear(); if (!obj(J.save.toque)) J.save.toque = PADRAO(); cfg(); J.sfx('ui'); J.setScene(this); J.arrumaToque(); },
  fecha() { this.pega.clear(); J.persist(); J.sfx('ok'); J.setScene(this.volta); if (this.depois) this.depois(); },
  pecas: () => J.TB.map((b) => [b.a, b]).concat([['stick', J.STICK]]),
  // painel: 300 x 190 no meio (deitado) ou no alto (em pé), ampliado por k
  painel() { const k = J.PORT ? 1.9 : 1, w = 300 * k; return { k, x: (J.CW - w) / 2, y: J.PORT ? Math.max(60, (J.ZT - 200 * k) / 2) : 34 }; },
  itens() { const c = cfg(); return [['esc-', 116, 58, 34, 26, '−'], ['esc+', 254, 58, 34, 26, '+'], ['alfa-', 116, 90, 34, 26, '−'], ['alfa+', 254, 90, 34, 26, '+'], ['canhoto', 12, 122, 134, 26, c.canhoto ? 'Canhoto' : 'Destro'], ['solto', 154, 122, 134, 26, c.solto ? 'Direcional solto' : 'Direcional fixo'], ['volta', 12, 156, 134, 28, 'Restaurar'], ['pronto', 154, 156, 134, 28, 'Pronto']]; },
  mexe(id) {
    const c = cfg(); if (id === 'pronto') return this.fecha();
    if (id === 'volta') J.save.toque = PADRAO(); else if (id === 'canhoto' || id === 'solto') { c[id] ^= 1; if (id === 'canhoto') c.l = {}, c.p = {}; } else { const k = id.slice(0, -1), s = id.endsWith('+') ? 1 : -1; c[k] = k === 'esc' ? clamp(Math.round((c.esc + s * 0.05) * 100) / 100, 0.7, 1.35) : clamp(Math.round((c.alfa + s * 0.2) * 10) / 10, 0.4, 2); }
    J.arrumaToque(); J.persist(); J.sfx('ui');
  },
  update() {
    this.t++; const KP = J.KP; if (KP.pause || KP.ok) return this.fecha(); if (!KP.tapC || this.pega.size) return;
    const p = this.painel(), x = (KP.tapC[0] - p.x) / p.k, y = (KP.tapC[1] - p.y) / p.k, q = this.itens().find(([, a, b, w, h]) => x >= a - 3 && x < a + w + 3 && y >= b - 3 && y < b + h + 3); if (q) this.mexe(q[0]);
  },
  // arrastar: fase 0 encosta, 1 move, 2 solta
  dedo(fase, id, x, y) {
    if (fase === 0) { let m = null, md = 1e9; for (const [k, b] of this.pecas()) { const d = hipot(x - b.x, y - b.y) / (b.r + 8); if (d < 1 && d < md && ![...this.pega.values()].some((q) => q.k === k)) { md = d; m = { k, dx: x - b.x, dy: y - b.y }; } } if (m) { this.pega.set(id, m); this.ult = m.k; } return; }
    const m = this.pega.get(id); if (!m) return; if (fase === 2) { this.pega.delete(id); J.persist(); return; }
    const b = this.pecas().find(([k]) => k === m.k)[1], c = cfg(), L = J.PORT ? c.p : c.l, topo = J.PORT ? J.ZT : m.k === 'pause' ? 0 : 28, nx = clamp(x - m.dx, b.r + 2, J.CW - b.r - 2), ny = clamp(y - m.dy, topo + b.r + 2, J.CH - b.r - 2), a = L[m.k] || [0, 0];
    L[m.k] = [Math.round(a[0] + nx - b.x), Math.round(a[1] + ny - b.y)]; J.arrumaToque();
  },
  draw() {
    J.capa([this.t * 0.25, null, 'pano_lake'], 'rgba(7,6,20,.6)'); const p = this.painel(), c = cfg(), P = this.pecas(), pega = new Set([...this.pega.values()].map((q) => q.k));
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.k, p.k); card(0, 0, 300, 194, { dim: true, border: '#ffd27c66', r: 12 }); title('Botões de toque', 150, 21, 17); text('Arraste cada botão para onde preferir.', 150, 42, 9.5, '#c9c1e6', null);
    for (const [r, y, v, a, b, t] of [['Tamanho', 71, c.esc, 0.7, 1.35, Math.round(c.esc * 100) + '%'], ['Destaque', 103, c.alfa, 0.4, 2, Math.round(c.alfa * 100) + '%']]) { text(r, 16, y, 11.5, '#fff', null, 'left'); ctx.fillStyle = '#0a0818'; ctx.fillRect(158, y + 4, 88, 5); ctx.fillStyle = '#ffd27c'; ctx.fillRect(158, y + 4, 88 * (v - a) / (b - a), 5); text(t, 202, y - 5, 10.5, '#ffe2ab', null); }
    for (const [id, x, y, w, h, l] of this.itens()) { card(x, y, w, h, { primary: id === 'pronto', r: h / 2 }); text(l, x + w / 2, y + h / 2 + 1, w < 40 ? 16 : 11, '#fff4dc', null); } ctx.restore();
    J.desenhaToque();
    // botões em cima um do outro ganham aro vermelho; o que está na mão, dourado e com o nome
    for (const [k, b] of P) { const bate = P.some(([k2, q]) => k2 !== k && hipot(q.x - b.x, q.y - b.y) < (q.r + b.r) * 0.82), on = pega.has(k); if (!bate && !on) continue; ctx.strokeStyle = on ? '#ffd24a' : '#ff5a5a'; ctx.lineWidth = on ? 3 : 2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, 7); ctx.stroke(); if (on) text(NOME[k], clamp(b.x, 50, J.CW - 50), b.y - b.r - 14 * p.k, 12 * p.k, '#ffe2ab', '#0a0614'); }
  },
};

// ------------------------------------------------------------ instalar, tela cheia e tela acesa
let pedido = null, avisa = () => {}; const dentro = window.top === window, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), seguro = dentro && (location.protocol === 'https:' || (local && location.protocol === 'http:'));
const app = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; avisa(); });
addEventListener('appinstalled', () => { pedido = null; J.toast('INSTALADO', 'O jogo já tem um ícone no aparelho', '#8dfdb0'); avisa(); });
const podeInstalar = () => !app() && seguro && (!!pedido || ios);
// devolve 'ajuda' quando é preciso mostrar o caminho (iPhone e iPad não deixam o jogo abrir o pedido)
function instala() { if (!pedido) return 'ajuda'; const q = pedido; pedido = null; try { q.prompt(); if (q.userChoice) q.userChoice.then((r) => { if (r && r.outcome !== 'accepted') pedido = q; avisa(); }, () => {}); } catch (e) { return 'ajuda'; } return 'pediu'; }
const cheia = () => document.fullscreenElement || document.webkitFullscreenElement, podeCheia = () => !app() && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function telaCheia() { const d = document, r = d.documentElement; try { const p = cheia() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (r.requestFullscreen || r.webkitRequestFullscreen).call(r, { navigationUI: 'hide' }); if (p && p.then) p.then(avisa, () => {}); } catch (e) { /* navegador não deixou */ } }
document.addEventListener('fullscreenchange', () => avisa()); document.addEventListener('webkitfullscreenchange', () => avisa());
// com controle de videogame ninguém encosta na tela: sem isto ela apagaria no meio da luta
let trava = null; async function acesa(sim) { try { if (sim && !trava && navigator.wakeLock && !document.hidden) { const t = trava = await navigator.wakeLock.request('screen'); t.addEventListener('release', () => { if (trava === t) trava = null; }); } else if (!sim && trava) { const t = trava; trava = null; await t.release(); } } catch (e) { trava = null; } }

// ------------------------------------------------------------ sem internet: sw.js guarda uma cópia de tudo o que o jogo usa
function guarda() {
  if (!seguro || !('serviceWorker' in navigator) || (navigator.webdriver && !window.__app)) return Promise.resolve(false);
  return navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((r) => new Promise((ok) => {
    const L = new Set([location.origin + location.pathname, ...J.arquivos(), ...[...document.querySelectorAll('script[src],link[rel=manifest],link[rel=icon],link[rel=apple-touch-icon]')].map((q) => q.src || q.href)].map((u) => new URL(u, location.href).href).filter((u) => u.startsWith(location.origin)));
    const c = new MessageChannel(); c.port1.onmessage = (e) => { const tudo = e.data && e.data.faltam === 0; if (tudo && !J.save.guardado) { J.save.guardado = 1; J.persist(); J.toast('PRONTO PARA JOGAR SEM INTERNET', 'O jogo ficou guardado neste aparelho', '#8fd8ff'); } avisa(); ok(tudo); };
    r.active.postMessage({ guarda: [...L] }, [c.port2]);
  })).catch(() => false);
}
// atalhos do ícone instalado: ?ir=torre ou ?ir=treino
const destino = () => { try { return new URLSearchParams(location.search).get('ir'); } catch (e) { return null; } };

return { PADRAO, cfg, arruma, zona, ajuste, app, ios, podeInstalar, instala, podeCheia, cheia, telaCheia, acesa, guarda, destino, aoMudar(f) { avisa = f; }, get temToque() { return J.touchMode || navigator.maxTouchPoints > 0; } };
};
