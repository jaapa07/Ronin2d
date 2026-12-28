/* Ronin do Véu — Capítulo 3, "O Rosto do Véu": fases 8 a 10, com clima, monstros e objetivos próprios.
   Só acrescenta ao jogo, pela ponte J (ver game.js): fases em STAGES, tipos em ETYPES, truques em TQ.T, objetivos em OBJ.
   Os chefes ficam em chefes3.js. Ganchos de uma fase: inicia(g), vive(g), fundo(t, cam), frente(t, cam).
   Um prop com toca(p) reage a golpe em vez de quebrar; com desenha(p, x) tem desenho próprio. */
window.RoninCapitulo3 = (J) => {
'use strict';
const { ctx, H, GROUND, ETYPES, HEROES, STAGES, OBJ, ELEM, META, clamp, rnd, pick, later, addFx, burst, pop, shake, play, callout, foeHit, warn, overlap, spr, halo, shade, text, RX, TQ } = J;
const { sin, cos, abs, PI, round: R } = Math;
const wrap = (v, n) => ((v % n) + n) % n;
const dif = () => J.DIFF().dmg;
const vivos = () => J.game.enemies.filter((e) => !e.dead);
const chefeVivo = () => { const b = J.game.bossRef; return b && !b.dead && b.T.boss ? b : null; };
const emLuta = () => J.game.locked && vivos().length > 0;
const tiro = TQ.tiro, arco = TQ.arco, pouso = TQ.pouso;
const topo = (e) => e.y - META[e.T.s][3] * e.sc;

// ------------------------------------------------------------ clima de cada lugar
const novoClima = (g) => { g.clima = { t: 0, vento: 0, alvo: 0, lado: 1, ciclo: 0, dx: 0, col: [], prox: 260 }; };
function neve(t, cam, perto) {
  const c = J.game.clima, W = J.W + 40, n = R((J.save.calm ? 18 : perto ? 30 : 64) * J.W / 640);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const z = perto ? 2 + i % 2 : 1 + (i % 3 === 0), k = perto ? 1.15 : 0.35 + z * 0.12, v = (perto ? 1.5 : 0.7) + i % 5 * 0.13;
    const x = wrap(i * 173.3 + c.dx * (perto ? 1.5 : 0.8) * (1 + i % 4 * 0.1) + sin(t * 0.02 + i) * 10 - cam * k, W) - 20, y = wrap(i * 97.7 + t * v, H + 10) - 8;
    ctx.globalAlpha = perto ? 0.72 : 0.45 + i % 3 * 0.15; ctx.fillStyle = i % 4 ? '#f4faff' : '#bcd6ff'; ctx.fillRect(R(x), R(y), z, z);
  }
  const f = abs(c.vento);
  if (perto && f > 0.2) { // riscos da ventania
    ctx.fillStyle = '#eaf4ff'; for (let i = 0; i < 26; i++) { const l = 30 + i * 23 % 60, x = wrap(i * 211 + t * 14 * Math.sign(c.vento) * (1 + i % 3 * 0.2), W + 120) - 80; ctx.globalAlpha = f * (0.16 + i % 4 * 0.08); ctx.fillRect(R(x), 40 + i * 67 % 276, l, 1 + (i % 5 === 0)); }
    ctx.globalAlpha = f * 0.35; const L = c.vento > 0; shade(L ? 0 : J.W - 120, 0, 120, H, L ? '#dcecff' : '#dcecff00', L ? '#dcecff00' : '#dcecff');
  }
  ctx.restore();
}
// ventania: avisa por pouco mais de um segundo, depois empurra todo mundo; defender finca os pés
function sopra(g) {
  const c = g.clima, hr = g.hero; c.t++;
  if (emLuta() && !chefeVivo()) c.ciclo++; const q = c.ciclo % 900;
  if (q === 600 && emLuta() && !chefeVivo()) { c.ciclo++; c.lado = Math.random() < 0.5 ? -1 : 1; callout(c.lado > 0 ? 'Ventania  →' : '←  Ventania', J.touchMode ? 'Defenda para não ser arrastado' : 'Segure ↓ para não ser arrastado', '#cfe8ff'); play('shot_vento', 0.7, 0.6); }
  c.alvo = q > 680 && q < 850 && !chefeVivo() ? c.lado : 0; c.vento += (c.alvo - c.vento) * 0.06; c.dx += 0.35 + c.vento * 7;
  const f = c.vento; if (abs(f) < 0.25) return;
  if (q % 40 === 0) play('shot_vento', 0.25, 0.8);
  if (!hr.dead && hr.state !== 'guard' && hr.state !== 'dash') { hr.x += f * (hr.air ? 1.7 : 1.15); hr.clampX(); }
  for (const e of g.enemies) if (!e.dead && !e.T.boss && !e.T.fixo && !e.T.elite) { e.x += f * (e.T.armor ? 0.35 : e.T.fly ? 1.5 : 0.9); e.lim(); }
  for (const p of J.projs) if (!p.anchorBottom && !p.volta) p.x += f * 1.1;
}
function brasas(t, cam) {
  const W = J.W + 40, n = R((J.save.calm ? 14 : 46) * J.W / 640);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const z = 1 + i % 3, y = 340 - wrap(i * 71.3 + t * (0.5 + z * 0.35), 350), x = wrap(i * 137.7 + sin(t * 0.018 + i * 1.7) * 18 - cam * (0.5 + z * 0.25), W) - 20;
    ctx.globalAlpha = clamp(y / 260, 0.1, 1) * (0.55 + 0.4 * sin(t * 0.14 + i * 3)); ctx.fillStyle = i % 3 ? '#ff7a2a' : '#ffd07a'; ctx.fillRect(R(x), R(y), z, z);
  }
  ctx.restore();
}
// jorro de lava: bolhas avisam, a coluna sobe e fere os dois lados
function jorro(x) {
  warn({ kind: 'bolhas', x, r: 28, life: 64, c: '#ff8a3a' }); play('spark', 0.4, 0.5);
  later(64, () => {
    const g = J.game, ja = new Set(); g.clima.col.push({ x, t: 0 }); shake(4, 10); play('boom', 0.7, 0.7); burst(x, GROUND - 6, '#ffb347', 18, 6);
    for (let i = 0; i < 4; i++) later(2 + i * 6, () => {
      const hr = g.hero; if (!ja.has(hr) && abs(hr.x - x) < 26 && hr.y > GROUND - 150) { ja.add(hr); hr.hurt(15 * dif(), hr.x < x ? -1 : 1, 3, -7); }
      for (const e of g.enemies) if (!e.dead && !ja.has(e) && !e.T.fixo && !e.hide && abs(e.x - x) < 34) { ja.add(e); e.tick(e.T.boss ? 12 : 28, '#ffb04a'); if (!e.dead && !e.T.boss && !e.T.elite) { if (e.state === 'wind' || e.state === 'attack') e.para(); e.air = true; e.bounced = false; e.juggle = 1; e.vy = -7; e.vx = 0; } }
    });
  });
}
function colunas(cam) {
  const g = J.game; for (const q of g.clima.col) {
    const k = q.t / 36, h = 172 * Math.min(1, q.t / 7) * (k > 0.7 ? 1 - (k - 0.7) * 2.4 : 1), x = q.x - cam; if (h < 4) continue;
    halo(x, GROUND - h * 0.4, 90, '#ff6a1a', 0.55);
    for (const [w, c] of [[21, '#8a1a10'], [17, '#e2481a'], [11, '#ff9a30'], [5, '#fff0b0']]) { ctx.fillStyle = c; for (let y = 0; y < h; y += 4) { const u = y / h, a = w * (0.75 + 0.55 * u) * (1 - Math.pow(u, 6)) + sin(q.t * 0.7 + y * 0.12 + w) * 2.5; ctx.fillRect(R(x - a), R(GROUND - y - 4), R(a * 2), 4); } }
    ctx.fillStyle = '#ffd07a'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + q.t * 0.05, r = 12 + q.t * 1.3; ctx.fillRect(R(x + cos(a) * r), R(GROUND - h + sin(a) * 14 + q.t * 0.8), 4, 4); }
  }
}
function tecido(t, cam) { // fios do Véu pendurados do céu, com um brilho que desce por eles
  const W = J.W; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 11; i++) {
    const x0 = wrap(i * 97 - cam * 0.42, W + 120) - 60, l = 150 + i * 53 % 130, a = 0.1 + 0.05 * sin(t * 0.02 + i); ctx.strokeStyle = i % 3 ? '#b48cff' : '#ffd8a0'; ctx.lineWidth = 1; ctx.globalAlpha = a * 1.6;
    ctx.beginPath(); for (let y = 0; y <= l; y += 10) ctx.lineTo(x0 + sin(y * 0.02 + t * 0.012 + i) * y * 0.09, y); ctx.stroke();
    const y = wrap(t * (0.7 + i % 3 * 0.3) + i * 60, l); ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffffff'; ctx.fillRect(R(x0 + sin(y * 0.02 + t * 0.012 + i) * y * 0.09) - 1, R(y), 2, 4);
  }
  ctx.restore();
}
function papeis(t, cam) { // tiras de papel que sobem devagar e giram
  const W = J.W + 40, n = J.save.calm ? 8 : R(24 * J.W / 640); ctx.save();
  for (let i = 0; i < n; i++) {
    const x = wrap(i * 191.3 + sin(t * 0.013 + i) * 22 - cam * (0.9 + i % 3 * 0.2), W) - 20, y = 350 - wrap(i * 83.1 + t * (0.35 + i % 4 * 0.1), 370), g = cos(t * 0.05 + i * 2);
    ctx.globalAlpha = 0.7; ctx.fillStyle = g > 0 ? '#f6ecff' : '#b99ae0'; ctx.fillRect(R(x - abs(g) * 3), R(y), Math.max(1, R(abs(g) * 6)), 9); if (abs(g) > 0.6) { ctx.fillStyle = '#d8405a'; ctx.fillRect(R(x) - 1, R(y) + 2, 2, 5); }
  }
  ctx.restore();
}

// ------------------------------------------------------------ espelhos de luz da fase 10: bata neles e o feixe atravessa a arena
const lamina = (p) => { ctx.globalCompositeOperation = 'lighter'; const d = Math.sign(p.vx) || 1; for (const [w, h, c, a] of [[54, 26, '#8a6aff', 0.45], [42, 16, '#d8c8ff', 0.8], [30, 7, '#ffffff', 1]]) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(d * w * 0.5, 0); ctx.lineTo(-d * w * 0.5, -h / 2); ctx.lineTo(-d * w * 0.25, 0); ctx.lineTo(-d * w * 0.5, h / 2); ctx.fill(); } };
function refletor(x) {
  return { name: 'v_espelho', x, layer: 1, breakable: true, cd: 0,
    toca(p) {
      const g = J.game, hr = g.hero; let alvo = null, d = 1e9; for (const e of vivos()) { const q = abs(e.x - p.x); if (q < d && !e.hide) { d = q; alvo = e; } }
      const f = alvo ? (alvo.x < p.x ? -1 : 1) : hr.face; p.cd = 420; p.breakable = false; play('shot_luz', 1, 1.1); RX.anel(p.x, GROUND - 46, 60, '#d8c8ff', 20); burst(p.x, GROUND - 46, '#ffffff', 14, 4);
      for (const s of [f, -f]) J.projs.push(new J.Proj(hr, null, p.x + s * 20, GROUND - 42, s * (s === f ? 11 : 9), 0, { dmg: s === f ? 24 : 14, pierce: 1, life: 70, kb: 4, up: -4, big: 1, arte: lamina, w: 34, silent: 1 }));
    },
    desenha(p, x) {
      spr('v_espelho', x, GROUND, { screen: 1, sc: 0.95, tint: p.cd > 0 ? 'rgba(16,6,40,.5)' : null });
      if (p.cd > 0) { p.cd--; if (p.cd === 0) { p.breakable = true; play('spark', 0.4, 1.5); burst(p.x, GROUND - 46, '#e8dcff', 8, 2); } J.bar(x - 14, GROUND - 88, 28, 2, 1 - p.cd / 420, '#b9a8ff'); return; }
      const t = J.game.frame; halo(x, GROUND - 44, 46, '#b9a8ff', 0.4 + 0.12 * sin(t / 14)); const q = (t + p.x) % 110; if (q < 16) { const s = 5 * (1 - abs(q - 8) / 8); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 6 - s, GROUND - 62, s * 2 + 1, 1); ctx.fillRect(x + 6, GROUND - 62 - s, 1, s * 2 + 1); }
    } };
}

// ------------------------------------------------------------ monstros
const GELO = 'rgba(150,215,255,.46)', BRASA = 'rgba(255,90,30,.32)';
Object.assign(ETYPES, {
  coelho: { nome: 'Coelho de Neve', s: 'm_coelho', sc: 1.05, hp: 55, spd: 1.8, dmg: 11, range: 32, wind: 14, cd: 50, score: 120, gold: 2, hop: 1 },
  lobo_n: { nome: 'Lobo da Nevasca', s: 'm_wolf', sc: 1.15, hp: 75, spd: 2.5, dmg: 13, range: 40, wind: 14, cd: 55, score: 180, gold: 3, charge: 1, tint: GELO },
  alma_n: { nome: 'Alma do Frio', s: 'e_ghost', hp: 60, spd: 1.3, dmg: 11, range: 30, wind: 20, cd: 65, score: 170, gold: 3, fly: 1, phase: 1, tint: GELO },
  golem_n: { nome: 'Golem de Neve', s: 'm_golem_w', sc: 1.15, hp: 230, spd: 0.75, dmg: 21, range: 62, wind: 32, cd: 85, score: 380, gold: 7, armor: 3, tint: GELO },
  fubuki: { nome: 'Fubuki, Dragonete da Nevasca', s: 'm_dragon_s', sc: 1.15, hp: 620, spd: 1.4, dmg: 20, range: 70, wind: 24, cd: 65, score: 1500, gold: 25, fly: 1, elite: 1, armor: 2, ranged: 300, caster: '#a8e6ff', tint: 'rgba(150,222,255,.66)', sopro: 'rgba(150,225,255,.8)', moves: { breath: 2, volley: 2, dash: 2 } },
  daruma_p: { nome: 'Daruma de Ferro', s: 'm_daruma', sc: 1.15, hp: 120, spd: 0.95, dmg: 16, range: 42, wind: 20, cd: 65, score: 260, gold: 4, armor: 2 },
  oni_f: { nome: 'Oni da Fornalha', s: 'm_oni_g', sc: 1.3, hp: 170, spd: 1.1, dmg: 20, range: 56, wind: 24, cd: 72, score: 340, gold: 6, armor: 1, tint: 'rgba(255,70,20,.36)' },
  kanago: { nome: 'Kanago, Golem de Escória', s: 'b_golem', sc: 0.82, hp: 820, spd: 0.9, dmg: 24, range: 84, wind: 28, cd: 65, score: 1900, gold: 30, elite: 1, armor: 4, ranged: 300, rock: 1, tint: BRASA, moves: { smash: 3, stomp: 3, meteor: 2 } },
  mask_w: { nome: 'Máscara Serena', s: 'm_mask_w', sc: 1.05, hp: 90, spd: 1.0, dmg: 13, range: 210, wind: 26, cd: 85, score: 280, gold: 5, fly: 1, caster: '#e6c8ff' },
  mask_r: { nome: 'Máscara Furiosa', s: 'm_mask_r', sc: 1.05, hp: 120, spd: 1.5, dmg: 17, range: 48, wind: 22, cd: 65, score: 320, gold: 6, fly: 1, charge: 1 },
  espelho: { nome: 'Caco de Espelho', s: 'm_espelho', sc: 1.0, hp: 80, spd: 1.1, dmg: 13, range: 220, wind: 26, cd: 85, score: 280, gold: 5, fly: 1, caster: '#bfe6ff', espelha: 1 },
});
// bola de neve do coelho, crescendo enquanto rola
const bola = (x, y, r, a) => { for (const [k, c, d] of [[r + 2, '#1c2a66', 0], [r, '#9cbcf4', 0], [r * 0.86, '#dcebff', 1], [r * 0.55, '#ffffff', 3]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - d, y - d, k, 0, 7); ctx.fill(); } ctx.fillStyle = '#7fa0e6'; for (let i = 0; i < 4; i++) { const b = a + i * 1.6; ctx.fillRect(R(x + cos(b) * r * 0.6) - 1, R(y + sin(b) * r * 0.6) - 1, 3, 2); } };
ETYPES.coelho.desenha = (e, o) => {
  if (e.bola) { const r = e.bola; bola(e.x - J.camX, GROUND - r, r, e.x / 14); if (e.flash > 0) halo(e.x - J.camX, GROUND - r, r * 1.6, '#ffffff', 0.7); return; }
  J.beast('m_coelho', ...e.pose(), e.x + o.ox, e.y - o.lift, o);
};
Object.assign(TQ.T, {
  coelho: { nome: 'Avalanche', dica: 'Vira uma bola de neve que cresce rolando: pule ou quebre com golpe pesado.', n: 3, longe: 280, wind: 10, go(e, { dmg, f, hr }) {
    e.atkDur = 90; let ja = 0; play('dash', 0.8, 0.7); e.bola = 10; e.atkUpdate = () => {
      if (!e.bola) return; const x = e.x + f * (3 + e.st * 0.045); e.x = x; e.lim(); e.bola = Math.min(27, 10 + e.st * 0.24); if (e.st % 4 === 0) J.parts.push({ x: e.x - f * e.bola, y: GROUND - 2, vx: -f, vy: -1.4, t: 0, life: 20, c: '#e8f2ff', g: 0.08, sz: 3 });
      const r = e.bola; if (!ja && overlap([e.x - r, GROUND - r * 2, r * 2, r * 2], hr.box())) { ja = 1; if (hr.hurt(dmg * (0.8 + r / 30), f, 5, -4)) hr.lento = 70; e.st = 88; }
      if (e.x !== x || e.st >= 88) { burst(e.x, GROUND - r, '#f0f7ff', 22, 5); play('heavy', 0.6, 1.2); shake(2, 5); e.bola = 0; e.st = Math.max(e.st, 60); }
    }; }, fim(e) { e.bola = 0; } },
  lobo_n: TQ.T.wolf, alma_n: TQ.T.ghost, golem_n: TQ.T.golem_w, fubuki: TQ.T.dragon_s, oni_f: TQ.T.demon, kanago: TQ.T.golem_g,
  daruma_p: { nome: 'Volta por Cima', dica: 'Derrubado, ele levanta pulando em você. Saia de baixo ou continue o combo no ar.', n: 3, longe: 200, wind: 6, go(e, { hr }) {
    const x0 = e.x, tx = clamp(hr.x + hr.vx * 6, x0 - 200, x0 + 200); e.atkDur = 58; warn({ kind: 'sombra', x: tx, r: 44, life: 28, c: '#ff8a3a' }); play('jump', 0.8, 0.6); e.atkUpdate = () => { if (e.st <= 28) { e.giro = e.st / 28 * PI * 2 * e.face; if (arco(e, e.st, 28, x0, tx, 96)) { e.giro = 0; pouso(e, 50, 1.05); } } }; }, fim(e) { e.giro = 0; } },
  mask_w: { nome: 'Olhar Fixo', dica: 'Fique de costas quando os olhos abrirem.', n: 3, longe: 270, wind: 26, avisa(e, w) { e.olhar = w; pop(J.game.hero.x, J.game.hero.y - 96, 'VIRE DE COSTAS!', '#e6c8ff', true); play('charge', 0.6, 1.5); }, go(e, { dmg, hr }) {
    e.atkDur = 34; e.olhar = 0; e.abre = 26; const viu = Math.sign(e.x - hr.x) === hr.face && abs(e.x - hr.x) < 340; play('shot_luz', 0.9, 0.6); J.clarao(6, '#f0dcff');
    if (viu && !hr.dead) { if (hr.hurt(dmg * 1.15, hr.x < e.x ? -1 : 1, 1, 0) && hr.state === 'hurt') { hr.lento = 110; hr.sp = Math.max(0, hr.sp - 20); pop(hr.x, hr.y - 100, 'PETRIFICADO', '#c9a8ff', true); burst(hr.x, hr.y - 34, '#c9a8ff', 18, 2); } } else pop(e.x, topo(e) - 10, 'NÃO VIU', '#b8f0c8'); }, fim(e) { e.olhar = 0; } },
  mask_r: { nome: 'Grito', dica: 'O grito empurra e apaga projéteis: defenda ou fique longe.', n: 2, longe: 150, wind: 12, go(e, { dmg, hr }) {
    e.atkDur = 44; play('shot_sombra', 1.1, 0.5); play('boom', 0.5, 1.4); shake(4, 14); const y = e.y - 26; let ja = 0; e.atkUpdate = () => {
      if (e.st < 24 && e.st % 6 === 1) RX.anel(e.x, y, 130, '#ff8a9a', 18, 4); const r = e.st * 6.5; if (r > 140) return; for (const p of J.projs) if (!p.enemy && !p.dead && Math.hypot(p.x - e.x, p.y - y) < r) { p.dead = true; burst(p.x, p.y, '#ffd0d8', 5, 2); }
      if (!ja && Math.hypot(hr.x - e.x, hr.y - 30 - y) < r) { ja = 1; hr.hurt(dmg * 0.8, hr.x < e.x ? -1 : 1, 9, -4); } }; } },
  espelho: { nome: 'Golpe Copiado', dica: 'Devolve o seu elemento em lâmina. Ele também rebate projéteis: chegue perto.', n: 2, longe: 320, wind: 12, go(e, { dmg, f, hr }) {
    e.atkDur = 44; const c = ELEM[hr.d.elem]; play('shot_luz', 0.8, 1.2); burst(e.x, e.y - 34, c, 14, 3); e.atkUpdate = () => { if (e.st === 4 || (e.st === 20 && e.af)) tiro(e, null, e.x + f * 20, GROUND - 36, f * 4.6, 0, { dmg: dmg * 1.1, cor: c, life: 130, w: 34, elem: hr.d.elem, arte: copia }); }; } },
});
// lâmina crescente na cor do herói copiado
const copia = (p) => { const d = Math.sign(p.vx) || 1; ctx.scale(d, 1); ctx.globalCompositeOperation = 'lighter'; for (const [r, w, c, a] of [[24, 13, p.cor, 0.5], [22, 8, p.cor, 0.9], [20, 3, '#ffffff', 1]]) { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(-10, 0, r, -1.15, 1.15); ctx.stroke(); } };
ETYPES.daruma_p.vive = (e) => { if (e.state === 'down' && !e.dead && e.st < 26 && J.game.hero.state !== 'dead') { e.state = 'attack'; e.st = 0; e.move = 'truque'; e.face = J.game.hero.x < e.x ? -1 : 1; TQ.T.daruma_p.go(e, { hr: J.game.hero, dmg: e.T.dmg * dif(), f: e.face }); pop(e.x, topo(e) - 8, 'LEVANTOU!', '#ffc070'); } };
ETYPES.daruma_p.desenha = (e, o) => { // boneco sem pernas: balança, tomba e sempre volta
  const m = META.m_daruma, anda = e.state === 'walk' && e.moved > 0.25, r = e.giro || (e.dead || e.air ? o.rot : e.stun > 0 ? -e.face * 0.35 : sin(e.anim * (anda ? 0.22 : 0.09)) * (anda ? 0.2 : 0.08) + (e.state === 'wind' ? -e.face * 0.3 : 0)), h = m[3] * e.sc;
  ctx.save(); ctx.translate(R(e.x - J.camX + o.ox), R(e.y - h / 2)); ctx.rotate(r); J.beast('m_daruma', 'idle', 0, 0, h / 2, Object.assign({}, o, { screen: 1, rot: 0, flip: false })); ctx.restore();
};
for (const k of ['mask_w', 'mask_r']) ETYPES[k].desenha = (e, o) => { // máscara que paira e se inclina; os olhos acendem antes do olhar
  const y = e.y - o.lift, inc = e.dead || e.air ? o.rot : sin(e.anim * 0.05) * 0.08 + e.face * 0.06 * (e.state === 'attack' ? 3 : 1); if (!e.dead && e.t % 5 === 0) J.parts.push({ x: e.x + rnd(-10, 10), y: e.y - 6, vx: 0, vy: 0.7, t: 0, life: 20, c: k === 'mask_w' ? '#c9a8ff' : '#ff7a8a', g: 0, sz: 2 });
  J.beast(e.T.s, 'idle', 0, e.x + o.ox, y, Object.assign({}, o, { rot: inc }));
  if (k === 'mask_w' && (e.olhar > 0 || e.abre > 0) && !e.dead) { const q = e.abre > 0 ? 1 : 1 - e.st / Math.max(1, e.olhar); if (e.abre > 0) e.abre--; const x = e.x - J.camX, ey = y - 27 * e.sc; for (const s of [-8, 8]) { halo(x + s, ey, 10 + 34 * q, '#f4e4ff', 0.7 * q); ctx.fillStyle = '#ffffff'; ctx.fillRect(R(x + s) - 3, R(ey) - 1, 6, 1 + R(3 * q)); } }
};
ETYPES.espelho.desenha = (e, o) => {
  const y = e.y - o.lift; J.beast('m_espelho', 'idle', 0, e.x + o.ox, y, Object.assign({}, o, { rot: e.dead || e.air ? o.rot : sin(e.anim * 0.04) * 0.12 }));
  if (!e.dead && e.stun <= 0) { const q = (e.anim * 0.8 + e.x) % 60; if (q < 12) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffffff'; ctx.fillRect(R(e.x - J.camX - 8 + q), R(y - 52 + q * 3), 3, 9); ctx.restore(); } }
};
// projétil do herói que bate num caco de espelho volta contra quem lançou (chamado por Proj.update)
function rebate(p, box) {
  if (p.ult || p.rebatido || p.arte === lamina) return false; const e = J.game.enemies.find((q) => !q.dead && q.T.espelha && q.stun <= 0 && !q.air && q.freeze <= 0 && q.spawnT <= 0 && overlap(box, q.box())); if (!e) return false;
  p.enemy = true; p.rebatido = 1; p.owner = e; p.vx = -p.vx * 0.8; p.vy *= -0.4; p.t = 0; p.life = 90; p.homing = 0; p.pierce = 0; p.multi = 0; p.dmg = clamp((p.dmg || 8) * 0.7, 6, 15) * dif(); e.flash = 8; e.guarda = 6;
  pop(e.x, topo(e) - 8, 'REFLETIU', '#cfe8ff'); play('parry', 0.6, 1.3); burst(p.x, p.y, '#e8f4ff', 10, 3); return true;
}

// ------------------------------------------------------------ objetivos
const reforcos = (O, z, cada, max) => { const n = vivos().filter((e) => !e.T.fixo).length; if (O.t % cada === 0 && n < 2 + J.DIFF().atk && O.extra < max) { O.extra++; J.reforco(z, 1); } };
Object.assign(OBJ, {
  lanternas: { nome: 'Acenda as 3 lanternas', dica: 'Bata nelas até a chama pegar. Fogo e raio são mais rápidos', c: '#ffb648', pontos: 3,
    inicia(O, z, L) {
      O.n = 0; for (let i = 0; i < 3; i++) J.props.push({ name: 'n_pedra', x: L + 128 + i * 192, layer: 1, breakable: true, calor: 0, f: 0,
        toca(p) {
          if (p.acesa || O.done) return; const el = RX.familia(J.game.hero.d.elem), q = el === 'fogo' ? 4 : el === 'raio' || el === 'luz' ? 2 : 1; p.calor += q; p.f = 8; p.frio = 0; burst(p.x, GROUND - 34, '#ffb648', 5 + q * 3, 3); play('spark', 0.6, 0.8 + p.calor * 0.12);
          if (p.calor < 5) return; p.acesa = 1; p.breakable = false; O.n++; play('ok', 1, 0.8); play('shot_fogo', 0.8, 0.8); pop(p.x, GROUND - 82, 'ACESA!', '#ffe28a', true); burst(p.x, GROUND - 40, '#ffb648', 26, 5); RX.anel(p.x, GROUND - 36, 90, '#ffb648', 24); const hr = J.game.hero; hr.hp = Math.min(hr.maxHp, hr.hp + hr.maxHp * 0.06);
        },
        desenha(p, x) {
          const t = J.game.frame; if (p.f > 0) p.f--; if (!p.acesa && p.calor > 0 && ++p.frio > 260) { p.frio = 0; p.calor--; }
          if (p.acesa) halo(x, GROUND - 38, 96 + sin(t / 9) * 6, '#ffa040', 0.6);
          spr('n_pedra', x + (p.f ? rnd(-1.5, 1.5) : 0), GROUND, { screen: 1, tint: p.acesa ? null : 'rgba(10,14,56,.62)', flash: p.f / 12 });
          if (p.acesa) { for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#ff8a2a', '#ffc25a', '#fff2c0'][i]; const h = 9 - i * 2 + sin(t / 4 + i) * 2; ctx.fillRect(x - 4 + i, GROUND - 31 - h, 8 - i * 2, h); } return; }
          if (O.done) return; ctx.save(); ctx.strokeStyle = '#ffb648'; ctx.globalAlpha = 0.5 + 0.25 * sin(t / 8); ctx.setLineDash([4, 5]); ctx.lineDashOffset = -t / 3; ctx.beginPath(); ctx.ellipse(x, GROUND + 1, 28, 5, 0, 0, 7); ctx.stroke(); ctx.restore();
          for (let i = 0; i < 5; i++) { ctx.fillStyle = i < p.calor ? '#ffb648' : '#0a0a2acc'; ctx.fillRect(x - 15 + i * 6, GROUND - 76, 5, 4); }
        } });
    },
    tick(O, z) { J.game.darkTo = O.n >= 3 ? 0 : 0.42 - O.n * 0.13; reforcos(O, z, 185, 7); return O.n < 3; }, fim() { J.game.darkTo = 0; } },
  forja: { nome: 'Forje a lâmina', dica: 'Bata na bigorna quando o anel ficar dourado', c: '#ffb347', pontos: 5,
    inicia(O, z, L) {
      O.n = 0; O.q = -50; O.x = L + 320; J.props.push({ name: 'f_bigorna', x: O.x, layer: 1, breakable: true, toca() {
        if (O.done || O.ja || O.q < 0) return; O.ja = 1; const bom = O.q >= 66 && O.q <= 92;
        if (!bom) { pop(O.x, GROUND - 70, O.q < 66 ? 'CEDO' : 'TARDE', '#b9a8c8'); play('armor', 0.6, 0.7); burst(O.x, GROUND - 32, '#9a8aa8', 6, 2); return; }
        O.n++; O.brilho = 20; pop(O.x, GROUND - 74, ['BOM!', 'ISSO!', 'QUENTE!', 'QUASE!', 'PRONTA!'][O.n - 1] || 'BOM!', '#ffe08a', true); play('parry', 1, 0.7 + O.n * 0.08); play('heavy', 0.7, 1.2); shake(3, 7); burst(O.x, GROUND - 34, '#ffd07a', 24, 6); RX.anel(O.x, GROUND - 34, 70, '#ffb347', 20);
      }, desenha(p, x) { if (O.brilho > 0) O.brilho--; halo(x, GROUND - 30, 40 + (O.brilho || 0) * 2, '#ff7a22', 0.5 + (O.brilho || 0) * 0.02); spr('f_bigorna', x, GROUND, { screen: 1, sc: 1.25 }); ctx.fillStyle = '#ffe08a'; const w = 12 + O.n * 4; ctx.fillRect(x - w / 2 + 4, GROUND - 47, w, 3); ctx.fillStyle = '#ff7a22'; ctx.fillRect(x - w / 2 + 4, GROUND - 44, w, 1); } });
    },
    desenha(O) { // anel que se fecha sobre a bigorna; dourado = hora de bater
      if (O.q < 0) return; const x = O.x - J.camX, y = GROUND - 36, k = clamp(O.q / 79, 0, 1.2), r = 74 - 52 * Math.min(1.12, k), ouro = O.q >= 66 && O.q <= 92 && !O.ja; ctx.save();
      ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = O.ja ? 0.2 : 0.95; ctx.strokeStyle = ouro ? '#ffd24a' : '#c86a4a'; ctx.lineWidth = ouro ? 5 : 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); if (ouro) halo(x, y, 60, '#ffd24a', 0.5); ctx.restore();
    },
    tick(O, z) { if (++O.q >= 104) { O.q = 0; O.ja = 0; } if (O.q === 66 && !O.ja) play('spark', 0.45, 1.3); reforcos(O, z, 190, 7); return O.n < 5; },
    fim(O, ok) { if (!ok) return; J.game.forja = 1; toasta('LÂMINA FORJADA', '+20% de dano até o fim da fase', '#ffb347'); } },
  espelhos: { nome: 'Ache o seu reflexo', dica: 'Só um espelho mostra você de verdade. Bata nele', c: '#cbb8ff', pontos: 3,
    inicia(O, z, L) {
      O.n = 0; O.fila = []; O.nevoa = 50; O.certo = -1; O.e = []; const outros = HEROES.filter((h) => !J.game.team.some((q) => q.d === h));
      O.mistura = () => { let c; do c = (Math.random() * 3) | 0; while (c === O.certo); O.certo = c; O.tipo = [['outro', 'outro'], ['costas', 'outro'], ['atraso', 'costas']][Math.min(2, O.n)].slice().sort(() => Math.random() - 0.5); O.outro = [pick(outros), pick(outros)]; O.nevoa = 46; };
      O.mistura();
      for (let i = 0; i < 3; i++) { const p = { name: 'v_espelho', x: L + 118 + i * 202, layer: 1, breakable: true, toca: () => bate(i), desenha: (q, x) => vidraca(O, i, x) }; O.e.push(p); J.props.push(p); }
      const bate = (i) => {
        if (O.done || O.nevoa > 0) return; const x = O.e[i].x;
        if (i === O.certo) { O.n++; play('ok', 1, 0.9 + O.n * 0.1); play('crit', 0.8, 1.2); pop(x, GROUND - 138, O.n < 3 ? 'É VOCÊ!' : 'INTEIRO DE NOVO!', '#ffe28a', true); burst(x, GROUND - 66, '#ffffff', 30, 6); RX.anel(x, GROUND - 66, 110, '#cbb8ff', 26); }
        else { pop(x, GROUND - 138, 'REFLEXO FALSO', '#ff9ab0', true); play('deny', 1); play('shot_sombra', 0.7, 0.7); burst(x, GROUND - 66, '#a05ae0', 20, 4); if (vivos().length < 5) J.reforco(z, 1); }
        O.mistura();
      };
    },
    tick(O, z) { const h = J.game.hero; O.fila.push([h.d, ...J.quadro(h), h.face, GROUND - h.y]); if (O.fila.length > 34) O.fila.shift(); if (O.nevoa > 0) O.nevoa--; reforcos(O, z, 200, 7); return O.n < 3; } },
});
const toasta = (t, s, c) => J.toast(t, s, c);
// espelho grande: o vidro mostra o herói de verdade, outro rosto, alguém de costas ou um reflexo atrasado
function vidraca(O, i, x) {
  const k = 1.5, y = GROUND - 46 * k, rx = 18 * k, ry = 32 * k, h = J.game.hero, on = !O.done; spr('v_espelho', x, GROUND, { screen: 1, sc: k });
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.clip(); ctx.fillStyle = '#150a38'; ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2); shade(x - rx, y - ry, rx * 2, ry * 2, '#2a1a68', '#7a68d0', true);
  if (on && O.nevoa < 30) {
    const t = i === O.certo ? 'certo' : O.tipo[(i - (i > O.certo ? 1 : 0)) % 2], agora = O.fila[O.fila.length - 1] || [h.d, 'idle', 0, h.face, 0], q = t === 'atraso' ? O.fila[0] || agora : agora;
    // o verdadeiro repete tudo na mesma hora e olha para o mesmo lado que você
    J.paintHero(t === 'outro' ? O.outro[i % 2] : q[0], q[1], q[2], x, GROUND - 22 - q[4] * 0.5, 1, t === 'costas' ? -q[3] : q[3], 0.95);
  }
  ctx.globalAlpha = 0.16; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x - rx, y + 6); ctx.lineTo(x + 6, y - ry); ctx.lineTo(x + 18, y - ry); ctx.lineTo(x - rx, y + 24); ctx.fill();
  if (O.nevoa > 0) { ctx.globalAlpha = Math.min(1, O.nevoa / 26); ctx.fillStyle = '#d8ccff'; ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2); }
  ctx.restore(); if (on) halo(x, y, 60, '#a88aff', 0.22 + 0.06 * sin(J.game.frame / 15 + i));
}

// ------------------------------------------------------------ fases
STAGES.push(
  { id: 8, nome: 'Passo da Neve', sub: 'Os reflexos subiram a montanha', tint: null, tema: 'neve', len: 3500, bg: 'c8', nitido: 1, chao: 'n_wall', moita: 'n_moita',
    props: ['n_pinho1', 'n_house1', 'n_pinho2', 'n_torii', 'n_pinho1', 'n_lantern', 'n_pinho2', 'n_house2', 'n_banner', 'n_pinho1'], caixas: ['n_crate1', 'n_crate2'], perto: ['n_fence', 'n_bench', 'n_t_rocks', 'n_t_sign', 'n_jizo'],
    inicia: novoClima, vive: sopra, fundo: (t, cam) => neve(t, cam, false), frente: (t, cam) => neve(t, cam, true),
    zones: [
      { x: 650, waves: [['coelho', 'coelho', 'lobo_n'], ['lobo_n', 'lobo_n', 'coelho', 'alma_n']] },
      { obj: 'lanternas', x: 1400, waves: [['coelho', 'alma_n', 'slime_b'], ['golem_n', 'coelho', 'lobo_n']] },
      { x: 2150, boss: 'fubuki', waves: [['knight_w', 'coelho', 'coelho'], ['golem_n', 'alma_n', 'lobo_n']] },
      { x: 2850, waves: [['skel', 'alma_n', 'coelho', 'lobo_n'], ['golem_n', 'knight_w', 'coelho', 'coelho']] },
      { x: 3500, boss: 'reflexo', waves: [['alma_n', 'alma_n']] },
    ] },
  { id: 9, nome: 'Forja do Vulcão', sub: 'Alguém bate o martelo sem parar', tint: null, tema: 'forja', len: 3600, bg: 'c9', nitido: 1, chao: 'f_wall', moita: 'f_moita',
    props: ['f_forno', 'f_house1', 'f_varal', 'f_torii', 'f_lantern', 'f_forno', 'f_house2', 'f_banner', 'f_tacho', 'f_varal'], caixas: ['f_crate1', 'f_crate2'], perto: ['f_fence', 'f_bench', 'f_t_rocks', 'f_t_sign', 'f_bigorna'],
    inicia: novoClima,
    vive(g) { const c = g.clima; c.t++; for (const q of c.col) q.t++; c.col = c.col.filter((q) => q.t < 36); if (!emLuta() || chefeVivo()) return; if (--c.prox <= 0) { c.prox = rnd(250, 380) | 0; const a = pick(vivos()), n = J.game.diff === 'facil' ? 1 : 2; for (let i = 0; i < n; i++) later(i * 24, () => jorro(clamp(i ? a.x : g.hero.x + g.hero.vx * 20, g.minX + 24, g.maxX - 24))); } },
    fundo() { shade(0, 250, J.W, 80, '#ff5a1a00', '#ff5a1a55', true); },
    frente(t, cam) { colunas(cam); brasas(J.save.calm ? t * 0.4 : t, cam); ctx.save(); ctx.globalAlpha = 0.7 + 0.3 * sin(t / 26); shade(0, 322, J.W, 38, '#ff4a1000', '#ff6a1a66', true); ctx.restore(); },
    zones: [
      { x: 650, waves: [['daruma_p', 'fire', 'fire'], ['oni_f', 'daruma_p', 'imp', 'imp']] },
      { x: 1350, waves: [['demon', 'daruma_p', 'daruma_p'], ['golem_d', 'fire', 'oni_f']] },
      { obj: 'forja', x: 2100, waves: [['daruma_p', 'imp', 'fire'], ['knight_b', 'daruma_p', 'oni_f']] },
      { x: 2850, boss: 'kanago', waves: [['oni_f', 'demon', 'daruma_p'], ['knight_b', 'fire', 'daruma_p']] },
      { x: 3600, boss: 'daruma', waves: [['daruma_p', 'daruma_p', 'daruma_p']] },
    ] },
  { id: 10, nome: 'Palácio do Véu', sub: 'Do outro lado, tudo tem rosto', tint: null, tema: 'palacio', len: 4200, bg: 'c10', nitido: 1, chao: 'v_wall', moita: 'v_moita',
    props: ['v_pilar1', 'v_house1', 'v_fria', 'v_torii', 'v_sakura', 'v_pilar2', 'v_rosto', 'v_house2', 'v_lantern', 'v_pilar1', 'v_sakura', 'v_banner'], caixas: ['v_crate1', 'v_crate2'], perto: ['v_fence', 'v_bench', 'v_t_rocks', 'v_t_sign', 'v_fria'],
    inicia(g) { novoClima(g); for (const x of [380, 1080, 2360, 3060, 3180]) J.props.push(refletor(x)); }, fundo: tecido, frente: papeis,
    zones: [
      { x: 650, waves: [['mask_w', 'mask_w', 'cult'], ['mask_r', 'espelho', 'mask_w']] },
      { x: 1350, waves: [['kitsune', 'espelho', 'mask_r'], ['mask_r', 'mask_r', 'eye_t', 'espelho']] },
      { obj: 'espelhos', x: 2050, waves: [['mask_w', 'espelho', 'wisp'], ['knight_w', 'mask_r', 'mask_w']] },
      { x: 2750, waves: [['mask_r', 'cult', 'espelho'], ['gargoyle', 'mask_w', 'mask_r']] },
      { x: 3450, waves: [['mask_w', 'mask_r'], ['eco', 'eco', 'eco']] },
      { x: 4200, boss: 'omote', waves: [['mask_w', 'espelho', 'mask_r']] },
    ] },
);

// ------------------------------------------------------------ epílogo: as lanternas com rosto (depois da fase 10)
const VERSOS = [
  ['Naquela noite, a vila acendeu uma lanterna com um rosto desenhado.', 1],
  ['Na noite seguinte, duas. Mei fez um sorriso torto e disse que era de propósito.', 3],
  ['Kagero desenhou um bigode. Gorramu desenhou com o pé.', 6],
  ['Tetsudaruma só pediu uma coisa: que todas tivessem os dois olhos.', 10],
  ['E o Véu, que era feito de silêncio, aprendeu a rir baixinho.', 18],
];
// lugar de cada lanterna: x e y na tela, tamanho
const LUGAR = [[0.5, 0.86, 1.6], [0.27, 0.8, 1.15], [0.74, 0.79, 1.15], [0.12, 0.88, 1.35], [0.88, 0.89, 1.35], [0.61, 0.77, 0.9], [0.38, 0.76, 0.9], [0.32, 0.92, 1.3], [0.69, 0.93, 1.3], [0.06, 0.77, 0.9], [0.94, 0.77, 0.9], [0.44, 0.56, 0.85], [0.63, 0.5, 0.8], [0.22, 0.52, 0.8], [0.8, 0.55, 0.85], [0.34, 0.38, 0.65], [0.54, 0.33, 0.6], [0.72, 0.36, 0.65]];
// rosto de cada lanterna: olhos, boca e enfeite variam com o número
function rosto(x, y, s, i, a) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s); halo(0, 0, 34, '#ffb04a', 0.55);
  for (const [w, h, c] of [[11, 28, '#7a2a1a'], [10, 26, '#ffc46a'], [8, 26, '#ffe2a0']]) { ctx.fillStyle = c; ctx.fillRect(-w, -h / 2, w * 2, h); } ctx.fillStyle = '#6a2418'; ctx.fillRect(-7, -16, 14, 3); ctx.fillRect(-7, 13, 14, 3); ctx.fillStyle = '#e8a44a'; for (const q of [-7, 0, 7]) ctx.fillRect(-10, q, 20, 1);
  ctx.fillStyle = ctx.strokeStyle = '#4a1a1a'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const d of [-1, 1]) { ctx.beginPath(); if (i % 4 === 0) ctx.arc(d * 4, -3, 2.2, PI, 0); else if (i % 4 === 1) ctx.rect(d * 4 - 1, -5, 2, 3); else if (i % 4 === 2) { ctx.moveTo(d * 4 - 2, -4); ctx.lineTo(d * 4 + 2, -4 + d); } else ctx.arc(d * 4, -4, 1.4, 0, 7); ctx.stroke(); if (i === 0 || i % 5 === 3) { ctx.fillStyle = '#ff8a7a'; ctx.fillRect(d * 7 - 1, 0, 3, 2); ctx.fillStyle = '#4a1a1a'; } }
  ctx.beginPath(); if (i % 3 === 0) ctx.arc(0, 3, 3.4, 0.2, PI - 0.2); else if (i % 3 === 1) { ctx.moveTo(-3, 5); ctx.quadraticCurveTo(1, 8, 4, 3); } else ctx.arc(0, 5, 1.8, 0, 7); ctx.stroke(); if (i === 4) { ctx.beginPath(); ctx.moveTo(-6, 2); ctx.quadraticCurveTo(-3, -1, 0, 2); ctx.quadraticCurveTo(3, -1, 6, 2); ctx.stroke(); }
  ctx.restore();
}
const epilogo = {
  full: true, depois: null,
  enter() { this.t = 0; this.i = 0; },
  update() {
    this.t++; const K = J.KP, passo = K.ok || K.atk || K.jump || K.tap || K.tapC;
    if (K.pause) return this.sai(); if (this.i >= VERSOS.length) { if (this.t > 60 && passo) this.sai(); return; }
    if ((passo && this.t > 24) || this.t > 300) { this.i++; this.t = 0; play('ui', 0.5); }
  },
  sai() { const f = this.depois; this.depois = null; if (f) f(); },
  draw() {
    const cw = J.CW, ch = J.CH, s = Math.max(cw / 640, ch / 360), t = this.tt = (this.tt || 0) + 1, fim = this.i >= VERSOS.length, n = VERSOS[Math.min(this.i, VERSOS.length - 1)][1];
    ctx.save(); ctx.translate((cw - 640 * s) / 2, ch - 360 * s); ctx.scale(s, s); J.fundo(t * 0.12, null, 'pano_lake'); ctx.fillStyle = '#0a1238'; ctx.fillRect(0, 262, 640, 98); shade(0, 262, 640, 98, '#2a3a86', '#060818', true);
    for (let i = 0; i < 30; i++) { ctx.fillStyle = '#ffc87a'; ctx.globalAlpha = 0.12 + 0.1 * sin(t * 0.04 + i); ctx.fillRect(R(wrap(i * 83 + sin(t * 0.01 + i) * 12, 640)), 268 + i * 31 % 88, 10 + i % 5 * 5, 1); } ctx.globalAlpha = 1; ctx.restore();
    // lanternas soltas no lago, cada vez mais: as primeiras boiam, as outras já subiram
    const k = PORTA() ? 1.6 : 1; for (let i = n - 1; i >= 0; i--) {
      const [u, v, z] = LUGAR[i], novo = i >= (VERSOS[this.i - 1] || [0, 0])[1] && !fim ? Math.min(1, this.t / 50) : 1, x = cw * u + sin(t * 0.012 + i * 2) * 9 * k, y = ch * v + sin(t * 0.03 + i) * 4 - (v < 0.7 ? (1 - novo) * -50 : 0);
      if (v > 0.7) { ctx.save(); ctx.globalAlpha = 0.5 * novo; for (let j = 0; j < 5; j++) { ctx.fillStyle = '#ffb858'; const w = (26 - j * 4) * z * k; ctx.fillRect(R(x - w / 2 + sin(t * 0.06 + j + i) * 3), R(y + (17 + j * 5) * z * k), w, 2); } ctx.restore(); }
      rosto(x, y, k * z, i, novo);
    }
    shade(0, 0, cw, ch * 0.42, '#050514e0', '#05051400', true); const a = fim ? Math.min(1, this.t / 40) : Math.min(1, this.t / 30, (310 - this.t) / 20); ctx.save(); ctx.globalAlpha = Math.max(0, a);
    if (fim) { J.title('O ROSTO DO VÉU', cw / 2, ch * 0.13, 26 * k, '#ffe2ab'); text('Fim do Capítulo 3. Obrigado por jogar.', cw / 2, ch * 0.13 + 30 * k, 12 * k, '#e8dcff'); if (this.t > 60 && (t >> 5) % 2) text(J.touchMode ? 'Toque para continuar' : 'Enter para continuar', cw / 2, ch * 0.13 + 52 * k, 10 * k, '#b9a8d8'); }
    else { ctx.font = `bold ${15 * k}px "Trebuchet MS", Verdana, sans-serif`; const L = ['']; for (const q of VERSOS[this.i][0].split(' ')) { const l = L[L.length - 1]; if (l && ctx.measureText(l + ' ' + q).width > Math.min(cw - 60, 440 * k)) L.push(q); else L[L.length - 1] = l ? l + ' ' + q : q; } L.forEach((l, i) => text(l, cw / 2, ch * 0.13 + i * 22 * k, 15 * k, '#fff2d8')); }
    ctx.restore();
  },
};
const PORTA = () => J.PORT;
return { rebate, epilogo, refletor, jorro, neve, brasas, papeis };
};
