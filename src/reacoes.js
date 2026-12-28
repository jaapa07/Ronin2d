/* Ronin do Véu — marcas, reações entre elementos e medidor de estilo.
   Todo golpe elemental deixa uma marca no inimigo por 5 segundos. Quando um herói de OUTRA família acerta
   o inimigo marcado, as duas forças se juntam numa reação própria (21 pares). Trocar de herói (Q) e chamar
   ajuda no meio do golpe são o caminho natural. J é a ponte com o motor (ver game.js). */
window.RoninReacoes = (J) => {
'use strict';
const { ctx, GROUND, clamp, rnd, pick, hazard, later, addFx, burst, pop, shake, play, overlap } = J;

// ------------------------------------------------------------ famílias
const FAM = {
  fogo: { nome: 'Fogo', c: '#ff7a2a', els: ['fogo', 'dragao', 'oni'], g: '...#...|..##...|..##.#.|.#####.|##.####|##..###|.#####.' },
  gelo: { nome: 'Gelo', c: '#7fd4ff', els: ['gelo', 'espirito'], g: '#..#..#|.#.#.#.|..###..|#######|..###..|.#.#.#.|#..#..#' },
  sombra: { nome: 'Sombra', c: '#c07dff', els: ['sombra', 'sangue', 'fatuo', 'alquimia'], g: '..####.|.###...|###....|###....|###....|.###...|..####.' },
  vento: { nome: 'Vento', c: '#9ff0c0', els: ['vento', 'petala'], g: '.####..|#....#.|...###.|######.|.......|#####.#|....##.' },
  raio: { nome: 'Raio', c: '#ffe86a', els: ['raio'], g: '...###.|..###..|.###...|#######|...###.|..##...|.#.....' },
  luz: { nome: 'Luz', c: '#fff6c0', els: ['luz'], g: '...#...|.#.#.#.|..###..|#######|..###..|.#.#.#.|...#...' },
  terra: { nome: 'Terra', c: '#e0ac74', els: ['terra'], g: '...#...|..###..|.##.##.|##.#.##|#######|.#####.|...#...' },
};
const DE = {}; for (const f in FAM) for (const e of FAM[f].els) DE[e] = f;
const familia = (el) => DE[el] || 'fogo';
const chave = (a, b) => (a < b ? a + '+' + b : b + '+' + a);
// símbolo de cada família em pixel art, com contorno escuro
const selos = {};
for (const f in FAM) {
  const c = document.createElement('canvas'); c.width = c.height = 9; const g = c.getContext('2d'), L = FAM[f].g.split('|');
  const cada = (fn) => L.forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') fn(x + 1, y + 1); }));
  g.fillStyle = '#0a0614'; cada((x, y) => g.fillRect(x - 1, y - 1, 3, 3)); g.fillStyle = FAM[f].c; cada((x, y) => g.fillRect(x, y, 1, 1));
  selos[f] = c;
}
function simbolo(f, x, y, s = 1) { const c = selos[f]; ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(x - 4.5 * s), Math.round(y - 4.5 * s), 9 * s, 9 * s); }

// ------------------------------------------------------------ peças dos efeitos
let aneis = [], raios = [], pocas = [];
const anel = (x, y, r, c, life = 20, w = 3) => aneis.push({ x, y, r, c, life, w, t: 0 });
const raio = (x0, y0, x1, y1, c) => raios.push({ p: [x0, y0, x1, y1], c, t: 0, s: Math.random() * 99 });
const vivos = () => J.game.enemies.filter((e) => !e.dead && !e.hide && !(e.spawnT > 10));
const perto = (x, r) => vivos().filter((e) => Math.abs(e.x - x) < r);
const meio = (e) => e.y - Math.min(60, J.META[e.T.s][3] * e.sc * 0.5);
const chefe = (e) => e.T.boss || e.T.elite;
let forca = 1;
const acerta = (h, box, m, x) => J.hitEnemies(box, h, Object.assign({ kb: 2, up: -3, big: 1 }, m, { rx: 1, dmg: (m.dmg || 0) * forca }), m.set || new Set(), m.dir || 0, x ?? h.x);
const roda = (h, x, y, r, m) => acerta(h, [x - r, y - r, r * 2, r * 2], m, x);
const so = (h, e, m) => { if (!e.dead) J.damageEnemy(e, h, Object.assign({ kb: 2, up: -3, big: 1 }, m, { rx: 1, dmg: m.dmg * forca }), e.x >= h.x ? 1 : -1); };
const chao = (nome, x, sc, o = {}) => addFx(nome, x, GROUND + 4, Object.assign({ sc, life: 26, anchorBottom: 1 }, o));

// ------------------------------------------------------------ as 21 reações
// c = cor do nome · d = explicação curta · go(e, h, x, y): e = inimigo marcado, h = herói que completou o par
const TAB = {
  'fogo+gelo': { nome: 'Choque Térmico', c: '#ffd9c2', d: 'Explosão de vapor que lança quem está perto.', go(e, h, x, y) {
    so(h, e, { dmg: 24, up: -6.5 }); roda(h, x, y, 74, { dmg: 17, up: -6, set: new Set([e]) });
    for (let i = 0; i < 26; i++) J.parts.push({ x: x + rnd(-20, 20), y: y + rnd(-10, 20), vx: rnd(-2.6, 2.6), vy: rnd(-3.4, -0.6), t: 0, life: 34, c: i % 3 ? '#f4f0ff' : '#ffc9a8', g: -0.02, sz: 4 });
    anel(x, y, 84, '#ffffff'); anel(x, y, 60, '#ff9a5a'); play('boom', 0.8, 1.2); } },
  'fogo+sombra': { nome: 'Fogo Faminto', c: '#ff5a9a', d: 'O fogo salta para todos em volta e queima por mais tempo.', go(e, h, x, y) {
    so(h, e, { dmg: 14 }); for (const q of perto(x, 150)) { q.burn = Math.max(q.burn, 200); if (q !== e) { raio(x, y, q.x, meio(q), '#ff5a9a'); so(h, q, { dmg: 9, up: -2 }); } chao('v_dflame', q.x, 0.42, { tint: 'rgba(255,70,130,.6)' }); }
    anel(x, y, 120, '#ff3a7a', 26); play('shot_fogo', 1.1, 0.8); } },
  'fogo+vento': { nome: 'Redemoinho de Brasas', c: '#ffb45a', d: 'Um tornado em chamas corre para a frente e acerta várias vezes.', go(e, h, x) {
    const f = h.face; so(h, e, { dmg: 10, up: -5 });
    J.projs.push(new J.Proj(h, 'v_tornado', x - f * 14, GROUND + 4, f * 2.5, 0, { dmg: 7 * forca, sc: 2.1, life: 78, pierce: 1, multi: 13, anchorBottom: 1, kb: 1, up: -3.4, tint: 'rgba(255,110,30,.75)', rx: 1, silent: 1 }));
    anel(x, GROUND - 30, 60, '#ffb45a'); play('shot_vento', 1.1, 0.8); } },
  'fogo+raio': { nome: 'Sobrecarga', c: '#ffd04a', d: 'Estouro que empurra todo mundo para longe.', go(e, h, x, y) {
    roda(h, x, y, 112, { dmg: 25, kb: 10, up: -5.5 }); addFx('v_burst_f', x, y, { sc: 1.25, life: 20 }); chao('v_explo', x, 0.9);
    anel(x, y, 118, '#ffe06a', 18, 5); anel(x, y, 84, '#ff7a2a', 22); shake(7, 14); play('boom', 1.1); } },
  'fogo+luz': { nome: 'Alvorada', c: '#ffe9a0', d: 'Clarão que fere os inimigos e cura a equipe.', go(e, h, x, y) {
    roda(h, x, y, 120, { dmg: 17, up: -4 }); for (const q of perto(x, 120)) if (!chefe(q)) q.stun = Math.max(q.stun, 34);
    for (const m of J.game.team) if (!m.dead) { const n = Math.round(m.maxHp * (m === J.game.hero ? 0.07 : 0.04)); m.hp = Math.min(m.maxHp, m.hp + n); if (m === J.game.hero) pop(m.x, m.y - 78, '+' + n, '#7dff8a'); }
    chao('v_aura2', x, 0.9); anel(x, y, 130, '#fff2a8', 28, 4); play('shot_luz', 1.2); } },
  'fogo+terra': { nome: 'Poça de Magma', c: '#ff8a3a', d: 'O chão derrete e queima quem pisar por 3 s.', go(e, h, x, y) {
    so(h, e, { dmg: 16, up: -5 }); pocas.push({ x, r: 66, t: 0, life: 190, h, c: ['#ff5a1a', '#ffb03a', '#7a1a0a'], dmg: 6 }); burst(x, GROUND - 4, '#ff8a3a', 20, 5); chao('v_explo', x, 0.6); play('boom', 0.7, 0.8); } },
  'gelo+sombra': { nome: 'Geada Negra', c: '#a8b4ff', d: 'Congela e deixa frágil: +30% de dano por 5 s.', go(e, h, x, y) {
    for (const q of perto(x, 84)) { if (!chefe(q)) q.freeze = Math.max(q.freeze, 90); q.frag = 300; so(h, q, { dmg: q === e ? 16 : 9, up: 0, kb: 0 }); pop(q.x, q.y - 74, 'FRÁGIL', '#a8b4ff'); addFx('v_crys1', q.x, GROUND + 2, { sc: 0.5, life: 40, anchorBottom: 1, tint: 'rgba(70,40,150,.6)' }); }
    anel(x, y, 92, '#8a8aff', 26); play('shot_gelo', 1.1, 0.7); } },
  'gelo+vento': { nome: 'Nevasca', c: '#d6f6ff', d: 'Vento gelado que congela todos em volta.', go(e, h, x, y) {
    for (const q of perto(x, 170)) { if (chefe(q)) q.cd += 40; else q.freeze = Math.max(q.freeze, 78); so(h, q, { dmg: 11, up: 0, kb: 0 }); }
    for (let i = 0; i < 46; i++) J.parts.push({ x: x + rnd(-170, 170), y: GROUND - rnd(0, 130), vx: (i % 2 ? 1 : -1) * rnd(2, 5), vy: rnd(-1, 1), t: 0, life: 42, c: i % 3 ? '#eafaff' : '#9fe0ff', g: 0.02, sz: 2 + i % 2 });
    anel(x, y, 175, '#d6f6ff', 30, 4); play('shot_vento', 1.2, 1.2); play('shot_gelo', 0.8); } },
  'gelo+raio': { nome: 'Corrente Gélida', c: '#8ff0ff', d: 'O choque salta por até 5 inimigos e os atordoa.', go(e, h) {
    let q = e; const ja = new Set(); for (let i = 0; i < 5 && q; i++) { const a = q; ja.add(a); later(1 + i * 5, () => { so(h, a, { dmg: 16, up: -2, kb: 1 }); if (!chefe(a)) a.stun = Math.max(a.stun, 44); burst(a.x, meio(a), '#8ff0ff', 8, 3); play('shot_raio', 0.8, 1 + i * 0.08); });
      const n = vivos().filter((o) => !ja.has(o) && Math.abs(o.x - a.x) < 210).sort((s, t) => Math.abs(s.x - a.x) - Math.abs(t.x - a.x))[0]; if (n) later(1 + i * 5, () => raio(a.x, meio(a), n.x, meio(n), '#8ff0ff')); q = n; } } },
  'gelo+luz': { nome: 'Prisma', c: '#ffd6ff', d: 'Cinco feixes de luz abrem em leque e atravessam tudo.', go(e, h, x, y) {
    so(h, e, { dmg: 12 }); const f = h.face, C = ['rgba(255,110,140,.8)', 'rgba(255,200,90,.8)', 'rgba(140,255,150,.8)', 'rgba(100,200,255,.8)', 'rgba(200,130,255,.8)'];
    C.forEach((tint, i) => { const a = (i - 2) * 0.2; J.projs.push(new J.Proj(h, 'v_beam_i', x + f * 10, y - 4, f * 8.5 * Math.cos(a), 8.5 * Math.sin(a), { dmg: 11 * forca, sc: 0.36, life: 40, pierce: 1, rot: f * a, tint, rx: 1, kb: 2, up: -2, silent: 1 })); });
    addFx('v_crys2', x, y, { sc: 0.6, life: 22 }); anel(x, y, 60, '#ffffff'); play('shot_luz', 1.1, 1.2); } },
  'gelo+terra': { nome: 'Estalagmites', c: '#b8e4ff', d: 'Pontas de gelo brotam do chão para os dois lados.', go(e, h, x) {
    so(h, e, { dmg: 13, up: -7 }); for (const d of [-1, 1]) for (let i = 1; i <= 3; i++) later(i * 6, () => { const px = x + d * i * 44; chao('v_crys1', px, 0.5 + i * 0.12, { life: 34 }); acerta(h, [px - 26, GROUND - 90, 52, 90], { dmg: 15, up: -7.5, kb: 1 }, px); shake(2, 5); play('shot_gelo', 0.6, 0.8 + i * 0.1); }); chao('v_crys1', x, 0.8, { life: 34 }); } },
  'sombra+vento': { nome: 'Vórtice', c: '#c9a8ff', d: 'Suga os inimigos para um ponto só e estoura.', go(e, h, x, y) {
    so(h, e, { dmg: 8, up: -2 }); for (let i = 0; i < 8; i++) later(i * 5, () => { for (const q of perto(x, 210)) if (!q.T.boss && !q.T.fixo) { q.x += (x - q.x) * (q.T.elite ? 0.1 : 0.24); q.stun = Math.max(q.stun, 10); } anel(x, y, 30 + (7 - i) * 18, i % 2 ? '#c9a8ff' : '#9ff0c0', 12, 2); });
    later(42, () => { roda(h, x, y, 82, { dmg: 19, up: -6 }); addFx('v_summon', x, y, { sc: 0.8, life: 20 }); anel(x, y, 96, '#c9a8ff', 20, 4); play('impact', 1); shake(4, 8); }); play('charge', 0.7, 1.2); } },
  'raio+sombra': { nome: 'Colapso', c: '#e08aff', d: 'Quanto mais ferido o alvo, maior o dano.', go(e, h, x, y) {
    const falta = Math.min(chefe(e) ? 90 : 70, (e.maxHp - e.hp) * (chefe(e) ? 0.05 : 0.3)) / Math.max(0.5, h.power()); anel(x, y, 14, '#ffffff', 10); aneis.push({ x, y, r: 90, c: '#e08aff', life: 16, w: 4, t: 0, dentro: 1 });
    later(12, () => { so(h, e, { dmg: 20 + falta, up: -5 }); addFx('v_burst_b', x, y, { sc: 1, life: 18, tint: 'rgba(160,40,255,.6)' }); shake(6, 12); play('boom', 0.9, 0.7); }); play('shot_sombra', 1.1); } },
  'luz+sombra': { nome: 'Eclipse', c: '#ffe0ff', d: 'Quebra escudos, fere em volta e devolve 15 de SP.', go(e, h, x, y) {
    for (const q of perto(x, 100)) if (q.shield > 0) { q.shield = 0; q.stun = 60; pop(q.x, q.y - 96, 'ESCUDO QUEBRADO!', '#9fd8ff', true); }
    roda(h, x, y, 100, { dmg: 23, up: -4.5 }); J.game.hero.sp = Math.min(100, J.game.hero.sp + 15); aneis.push({ x, y, r: 46, c: '#fff2a8', life: 32, w: 6, t: 0, sol: 1 }); anel(x, y, 108, '#c07dff', 26); play('shot_luz', 0.9, 0.7); play('impact', 0.8, 0.8); } },
  'sombra+terra': { nome: 'Raízes Negras', c: '#9be07a', d: 'Prende os inimigos no chão e envenena.', go(e, h, x) {
    for (const q of perto(x, 130)) { so(h, q, { dmg: 11, up: 0, kb: 0 }); q.poison = Math.max(q.poison, 170); if (!q.T.boss) q.raiz = q.T.elite ? 60 : 130; chao('v_pillars', q.x, 0.36, { life: 40, tint: 'rgba(60,150,50,.6)' }); }
    anel(x, GROUND - 6, 130, '#8ad06a', 26); play('shot_terra', 1.1); } },
  'raio+vento': { nome: 'Tempestade', c: '#fff07a', d: 'Cinco raios caem sobre os inimigos próximos.', go(e, h, x) {
    for (let i = 0; i < 5; i++) later(4 + i * 11, () => { const L = perto(x, 260), q = i ? pick(L) : L.includes(e) ? e : pick(L); const px = q ? q.x : x + rnd(-120, 120); raio(px + rnd(-30, 30), -10, px, GROUND - 4, '#fff07a'); chao('v_pillar_b', px, 0.62, { life: 16 }); acerta(h, [px - 30, 0, 60, GROUND], { dmg: 14, up: -4, kb: 1 }, px); burst(px, GROUND - 6, '#fff7b0', 8, 4); shake(3, 5); play('shot_raio', 0.9, 0.9 + Math.random() * 0.2); }); } },
  'luz+vento': { nome: 'Brisa Sagrada', c: '#d8ffe0', d: 'Cura, e um escudo anula o próximo golpe.', go(e, h, x, y) {
    const a = J.game.hero, n = Math.round(a.maxHp * 0.05); roda(h, x, y, 90, { dmg: 13, kb: 6, up: -3 }); a.hp = Math.min(a.maxHp, a.hp + n); a.ward = true; pop(a.x, a.y - 78, '+' + n + '  ◆', '#8dfdd9'); addFx('v_aura1', a.x, a.y + 4, { sc: 0.6, life: 26, anchorBottom: 1 }); anel(a.x, a.y - 34, 50, '#d8ffe0', 26); play('shot_vento', 0.9, 1.3); } },
  'terra+vento': { nome: 'Tempestade de Areia', c: '#f0d090', d: 'Interrompe ataques e desmancha os disparos inimigos.', go(e, h, x, y) {
    for (const q of perto(x, 190)) { so(h, q, { dmg: 12, up: -2, kb: 3 }); if (!q.T.boss) { q.cd += 80; q.stun = Math.max(q.stun, 26); } } for (const p of J.projs) if (p.enemy && !p.sig) { p.dead = true; burst(p.x, p.y, '#f0d090', 6, 2); }
    for (let i = 0; i < 50; i++) J.parts.push({ x: x + rnd(-190, 190), y: GROUND - rnd(0, 120), vx: rnd(3, 7) * (i % 2 ? 1 : -1), vy: rnd(-0.6, 0.6), t: 0, life: 36, c: i % 2 ? '#e0b46a' : '#a87a40', g: 0, sz: 2 + i % 3 }); anel(x, y, 190, '#f0d090', 26, 5); play('shot_vento', 1.1, 0.7); play('shot_terra', 0.8); } },
  'luz+raio': { nome: 'Juízo', c: '#fffbe0', d: 'Uma coluna de luz cai sobre o alvo com força total.', go(e, h, x) {
    aneis.push({ x, y: GROUND, r: 34, c: '#fffbe0', life: 30, w: 0, t: 0, coluna: 1 }); later(8, () => { so(h, e, { dmg: 46, up: -6 }); acerta(h, [x - 34, 0, 68, GROUND], { dmg: 16, up: -5, set: new Set([e]) }, x); chao('v_pillar_b', x, 1); shake(6, 12); play('boom', 0.8, 1.4); }); play('shot_luz', 1.2, 0.8); } },
  'raio+terra': { nome: 'Ímã de Ferro', c: '#ffcf9a', d: 'Puxa os inimigos e racha armaduras e escudos.', go(e, h, x, y) {
    for (const q of perto(x, 180)) { if (!q.T.boss && !q.T.fixo) { q.x += (x - q.x) * (q.T.elite ? 0.3 : 0.7); q.stun = Math.max(q.stun, 24); } q.frag = 240; if (q.shield > 0) q.shield = Math.max(1, q.shield * 0.5); raio(q.x, meio(q), x, y, '#ffcf9a'); so(h, q, { dmg: 14, up: -3, kb: 0 }); } anel(x, y, 60, '#ffcf9a', 20, 5); play('armor', 1, 0.7); play('shot_raio', 0.7, 0.8); } },
  'luz+terra': { nome: 'Flor de Cristal', c: '#c8ffe8', d: 'Um cristal brota e solta moedas, SP e fragmentos.', go(e, h, x, y) {
    roda(h, x, y, 70, { dmg: 15, up: -5 }); chao('v_crys2', x, 0.8, { life: 34 }); for (let i = 0; i < 3; i++) J.items.push(new J.Item('coin', x, y, rnd(-2, 2), rnd(-6, -4))); if (Math.random() < 0.3) J.items.push(new J.Item(pick(['heart', 'pot_b', 'gem_b']), x, y, 0, -6));
    J.game.hero.sp = Math.min(100, J.game.hero.sp + 8); anel(x, y, 80, '#c8ffe8', 24); play('shot_luz', 1, 1.1); play('coin', 0.6); } },
};
const NOMES = Object.keys(TAB);

// ------------------------------------------------------------ marca e disparo
const DURA = 300;
// chamada por damageEnemy a cada acerto elemental
function toque(e, h, m) {
  if (m.rx || e.dead || e.T.fixo) return;
  const f = familia(h.d.elem), M = e.marca;
  if (!M || M.f === f || M.t <= 0) { e.marca = { f, t: DURA + 60 * J.bl('semente'), t0: DURA + 60 * J.bl('semente'), n: 0 }; return; }
  if (e.rxT > J.game.time) return;
  e.marca = null; e.rxT = J.game.time + (chefe(e) ? 150 : 70);
  reage(chave(M.f, f), e, h);
}
function reage(k, e, h) {
  const R = TAB[k], x = e.x, y = meio(e), S = J.save; forca = 1 + 0.3 * J.bl('harmonia');
  R.go(e, h, x, y); forca = 1; J.freio(8); J.zoomTo(0.55);
  J.nome(x, e.y - J.META[e.T.s][3] * e.sc - 26, R.nome.toUpperCase(), R.c); play('impact', 0.6, 1.15);
  if (J.bl('semente')) J.game.hero.sp = Math.min(100, J.game.hero.sp + 4 * J.bl('semente')); J.game.rxN = (J.game.rxN || 0) + 1; J.stat('reacoes'); estiloDe('rx' + k, 9);
  S.rx = S.rx || []; if (!S.rx.includes(k)) { S.rx.push(k); J.toast('REAÇÃO DESCOBERTA  ' + S.rx.length + '/' + NOMES.length, R.nome + ': ' + R.d, R.c); J.persist(); }
}
// reação que o herói h faria agora no marcado mais próximo do herói em campo (acende o rosto dele no painel)
function pronta(h) {
  const a = J.game.hero, f = familia(h.d.elem); let best = null, bd = 150;
  for (const e of J.game.enemies) if (!e.dead && e.marca && e.marca.f !== f && !(e.rxT > J.game.time)) { const d = Math.abs(e.x - a.x); if (d < bd) { bd = d; best = TAB[chave(e.marca.f, f)]; } }
  return best;
}
// pares possíveis de uma lista de heróis
function pares(defs) {
  const out = []; for (let i = 0; i < defs.length; i++) for (let j = i + 1; j < defs.length; j++) { const a = familia(defs[i].elem), b = familia(defs[j].elem); out.push({ a, b, da: defs[i], db: defs[j], r: a === b ? null : TAB[chave(a, b)] }); }
  return out;
}

// ------------------------------------------------------------ estilo
const NOTAS = [['D', '#9a93b5'], ['C', '#8fc8ff'], ['B', '#7dff8a'], ['A', '#ffd24a'], ['S', '#ff9a3a'], ['SS', '#ff5a9a']], LIM = [0, 16, 34, 54, 76, 98];
const novoEstilo = () => ({ v: 0, r: 0, best: 0, hist: [], parado: 0, sobe: 0 });
const nota = (v) => { let r = 0; while (r < 5 && v >= LIM[r + 1]) r++; return r; };
// variar aumenta; repetir o mesmo golpe quase não conta
function estiloDe(id, base = 2.8) {
  const E = J.game.estilo; if (!E) return; const n = E.hist.filter((q) => q === id).length, novo = E.hist[E.hist.length - 1] !== id;
  if (novo) { E.hist.push(id); if (E.hist.length > 6) E.hist.shift(); }
  if (E.q === J.game.frame) base *= 0.35; E.q = J.game.frame; // vários inimigos no mesmo golpe contam menos
  E.v = Math.min(118, E.v + base * [1.7, 1, 0.45, 0.14][Math.min(3, n)] * (1 + 0.35 * J.bl('palco'))); E.parado = 0;
  const r = nota(E.v); if (r > E.r) { E.sobe = 24; if (r > 2) play('spark', 0.7, 0.9 + r * 0.1); if (r > E.best) { E.best = r; J.statMax('estilo', r); } } E.r = r;
}
// levar dano derruba um nível inteiro
function estiloCai() { const E = J.game.estilo; if (!E || J.rl('bandeira')) return; E.v = E.r ? LIM[E.r - 1] + 4 : 0; E.r = nota(E.v); }
// bônus: SP por acerto e moedas
const estiloSP = () => 1 + 0.12 * (J.game.estilo ? J.game.estilo.r : 0);

// ------------------------------------------------------------ atualização e desenho
function update() {
  const G = J.game;
  for (const e of G.enemies) if (e.marca && --e.marca.t <= 0) e.marca = null;
  for (const a of aneis) a.t++; aneis = aneis.filter((a) => a.t < a.life);
  for (const a of raios) a.t++; raios = raios.filter((a) => a.t < 13);
  for (const p of pocas) {
    p.t++; if (p.gelo) { const h = G.hero; if (Math.abs(h.x - p.x) < p.r && h.y > GROUND - 6) h.lento = 8; }
    else if (p.inimigo) { const h = G.hero; if (p.t > 12 && p.t % 34 === 0 && Math.abs(h.x - p.x) < p.r && h.y > GROUND - 6) h.hurt(p.dano * J.DIFF().dmg, h.x < p.x ? -1 : 1, 1, -3); }
    else if (p.t % 18 === 0) acerta(p.h, [p.x - p.r, GROUND - 26, p.r * 2, 30], { dmg: p.dmg, up: 0, kb: 0, big: 0 }, p.x);
    if (p.t % 4 === 0) J.parts.push({ x: p.x + rnd(-p.r, p.r) * 0.9, y: GROUND, vx: 0, vy: rnd(-1.6, -0.6), t: 0, life: 24, c: p.c[1], g: -0.01, sz: 2 });
  }
  pocas = pocas.filter((p) => p.t < p.life);
  const E = G.estilo; if (E) { if (E.sobe > 0) E.sobe--; if (G.enemies.length && !G.talk) { if (++E.parado > 150) E.v = Math.max(0, E.v - 0.16); else E.v -= [0, 0, 0.02, 0.04, 0.06, 0.09][E.r]; } // quanto mais alta a nota, mais variedade ela pede; entre ondas ela descansa
    E.r = nota(E.v); }
}
const limpa = () => { aneis = []; raios = []; pocas = []; };
// poças ficam sob os lutadores
function drawChao() {
  for (const p of pocas) {
    const x = p.x - J.camX, k = Math.min(1, p.t / 10, (p.life - p.t) / 24), r = p.r * k; if (r < 2) continue;
    ctx.fillStyle = p.c[2]; ctx.beginPath(); ctx.ellipse(x, GROUND + 3, r + 3, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = p.c[0]; ctx.beginPath(); ctx.ellipse(x, GROUND + 3, r, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = p.c[1]; for (let i = 0; i < 7; i++) { const a = Math.sin(i * 12.9) * r * 0.75, w = 6 + 5 * Math.sin(p.t * 0.09 + i * 2); ctx.fillRect(Math.round(x + a - w / 2), GROUND + (i % 3) * 3 - 1, w, 2); }
    J.halo(x, GROUND, r * 1.2, p.c[0], 0.32 * k);
  }
}
function draw() {
  const cam = J.camX; if (!aneis.length && !raios.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const a of aneis) {
    const k = a.t / a.life, e = 1 - Math.pow(1 - k, 3), x = a.x - cam;
    if (a.coluna) { const w = a.r * (k < 0.25 ? 0.15 : k < 0.4 ? 1.3 : 1.2 * (1 - k)); for (const [m, c, al] of [[1.7, '#ffe49a', 0.25], [1, '#fff2c0', 0.6], [0.45, '#ffffff', 1]]) { ctx.globalAlpha = al * (1 - k * 0.5); ctx.fillStyle = c; ctx.fillRect(x - w * m, 0, w * m * 2, GROUND + 4); } continue; }
    if (a.sol) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.fillStyle = '#12041f'; ctx.beginPath(); ctx.arc(x, a.y, a.r * Math.min(1, k * 5), 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = a.c; ctx.lineWidth = a.w; ctx.beginPath(); ctx.arc(x, a.y, a.r * Math.min(1, k * 5) + 3, 0, 7); ctx.stroke(); continue; }
    const r = a.r * (a.dentro ? 1 - e : e); ctx.globalAlpha = a.dentro ? k : 1 - k; ctx.strokeStyle = a.c; ctx.lineWidth = Math.max(1, a.w * (a.dentro ? 1 : 1 - k * 0.7) * 1.4); ctx.beginPath(); ctx.ellipse(x, a.y, r, r * 0.82, 0, 0, 7); ctx.stroke();
    ctx.globalAlpha *= 0.12; ctx.fillStyle = a.c; ctx.fill();
  }
  for (const b of raios) {
    const [x0, y0, x1, y1] = b.p, n = 8; if (b.t > 3 && b.t % 4 === 0) b.s += 7; ctx.lineJoin = 'round';
    for (const [w, c, al] of [[6, b.c, 0.35], [2, '#ffffff', 1]]) { ctx.globalAlpha = al * (1 - b.t / 13); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? Math.sin(i * 37.7 + b.s) * 9 : 0; ctx.lineTo(x0 + (x1 - x0) * u - cam + j, y0 + (y1 - y0) * u + j * 0.7); } ctx.stroke(); }
  }
  ctx.restore();
}
// símbolo da marca sobre o inimigo, com o tempo que resta
function marca(e) {
  const M = e.marca; if (!M || e.dead || (M.t < 70 && (M.t >> 3) % 2)) return;
  const x = Math.round(e.x - J.camX), y = Math.round(e.y - J.META[e.T.s][3] * e.sc - (e.af ? 29 : 19)), pulo = M.t0 - M.t < 10 ? 1 - (M.t0 - M.t) / 10 : 0;
  simbolo(M.f, x, y - pulo * 6, 1 + (pulo > 0.4 ? 1 : 0));
  ctx.fillStyle = '#0a0614'; ctx.fillRect(x - 6, y + 6, 12, 3); ctx.fillStyle = FAM[M.f].c; ctx.fillRect(x - 5, y + 7, Math.round(10 * M.t / M.t0), 1);
}
function hud(x, y) {
  const E = J.game.estilo; if (!E || E.v < 3) return; const [l, c] = NOTAS[E.r], a = E.r < 5 ? LIM[E.r + 1] : 118, b = LIM[E.r], s = 24 + E.r * 1.5 + E.sobe * 0.7;
  ctx.save(); ctx.globalAlpha = Math.min(1, E.v / 8); if (E.r > 3) J.halo(x - 14, y, 30, c, 0.35);
  J.text(l, x, y, s, c, '#1a0616', 'right'); J.text('ESTILO', x - 44, y - 5, 8, '#d8d0ee', '#0a0614', 'right'); J.bar(x - 86, y + 3, 42, 3, (E.v - b) / (a - b), c); ctx.restore();
}
return { FAM, TAB, NOMES, NOTAS, familia, chave, pares, toque, reage, pronta, simbolo, novoEstilo, estiloDe, estiloCai, estiloSP, update, limpa, drawChao, draw, marca, hud, anel, raio, poca: (o) => pocas.push(o), get pocas() { return pocas; } };
};
