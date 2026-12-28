// Ronin do Véu: guarda uma cópia do jogo no aparelho para abrir sem internet.
// Com internet vale sempre o que está no site; a cópia só entra quando a rede falha ou demora demais.
const CAIXA = 'ronin:' + self.registration.scope, ESPERA = 5000;
let lenta = 0; // até quando a rede conta como lenta: a cópia sai na hora e a rede só atualiza por trás
const chave = (u) => { const q = new URL(u); return q.origin + q.pathname.replace(/index\.html$/, ''); }; // sem ?parâmetros
const segura = (e, p) => { try { e.waitUntil(p.catch(() => {})); } catch (x) { /* a resposta já saiu */ } };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope) || q.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(CAIXA), k = chave(q.url), copia = await c.match(k);
    const rede = fetch(q.url, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => {
      if (r.redirected && q.mode === 'navigate') return Response.redirect(r.url);
      if (r.ok) segura(e, c.put(k, r.clone())); return r;
    });
    if (!copia) return rede;
    segura(e, rede); if (Date.now() < lenta) return copia;
    let veio = false;
    const demora = new Promise((ok) => setTimeout(() => { if (!veio) lenta = Date.now() + 60000; ok(copia); }, ESPERA));
    return Promise.race([rede.then((r) => { veio = true; return r.status >= 500 ? copia : r; }, () => { veio = true; return copia; }), demora]);
  })());
});
// a página manda a lista do que usa; o que ainda não foi guardado é buscado agora
self.addEventListener('message', (e) => {
  const L = e.data && e.data.guarda; if (!Array.isArray(L)) return;
  e.waitUntil((async () => {
    const c = await caches.open(CAIXA), fila = L.map(String).filter((u) => u.startsWith(self.registration.scope)); let faltam = 0;
    await Promise.all([0, 1, 2, 3].map(async () => {
      let u; while ((u = fila.shift())) { const k = chave(u); if (await c.match(k)) continue; try { const r = await fetch(u, { cache: 'force-cache' }); if (r.ok) await c.put(k, r); else faltam++; } catch (x) { faltam++; } }
    }));
    if (e.ports[0]) e.ports[0].postMessage({ faltam });
  })());
});
