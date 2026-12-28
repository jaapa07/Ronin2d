/* Ronin do Véu — chefes do Capítulo 3: o Reflexo (luta com os movimentos do herói em campo), Tetsudaruma e Omote.
   Cada tipo usa os ganchos de Enemy (ver game.js): nasce, vive (todo quadro), anda (no lugar da caminhada comum),
   escolhe (próximo golpe), golpes[nome](e, c), muda (troca de forma), caixas (mais de uma área de acerto), bateu, desenha e morto. */
window.RoninChefes3 = (J) => {
'use strict';
const { ctx, GROUND, ETYPES, FORMAS, ELEM, META, SIG, clamp, rnd, pick, hazard, later, addFx, burst, pop, shake, play, zoomTo, callout, foeHit, grounded, warn, edges, enemySwing, overlap, spr, halo, shade, RX, TQ } = J;
const { sin, cos, abs, PI, round: R, min, max } = Math;
const { tiro, arco, pouso } = TQ, { anel } = RX;
const dif = () => J.DIFF().dmg, heroi = () => J.game.hero;
const virado = (e) => (heroi().x < e.x ? -1 : 1);
const topo = (e) => e.y - META[e.T.s][3] * e.sc;
const sorte = (o) => { let t = 0; for (const k in o) t += o[k]; let r = Math.random() * t; for (const k in o) if ((r -= o[k]) <= 0) return k; return Object.keys(o)[0]; };
// chefe tonto: para tudo e recebe 30% a mais de dano
function tonto(e, n, txt = 'TONTO: BATA AGORA!') { e.para(); e.state = 'down'; e.st = n; e.frag = n; e.tonto = n; e.move = null; e.vx = 0; pop(e.x, topo(e) - 14, txt, '#ffe28a', true); play('armor', 0.9, 0.6); }
function estrelas(e, alto) { const x = e.x - J.camX, y = e.y - alto; for (let i = 0; i < 5; i++) { const a = e.anim * 0.09 + i * 1.257, z = sin(a); ctx.fillStyle = z > 0 ? '#ffe28a' : '#b8883a'; const s = z > 0 ? 4 : 3; ctx.fillRect(R(x + cos(a) * 30 - s / 2), R(y + z * 7 - s / 2), s, s); } }
// peça do atlas girando em torno do próprio centro; x, y = pé da peça no mundo
function peca(nome, x, y, o = {}) {
  const m = META[nome], sc = o.sc || 1, h = m[3] * sc * (o.pivo ?? 0.5); ctx.save(); ctx.translate(R(x - J.camX), R(y - h)); if (o.rot) ctx.rotate(o.rot); if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);
  spr(nome, 0, h, { screen: 1, sc, flip: o.flip, alpha: o.alpha, tint: o.tint, flash: o.flash }); if (o.brilho > 0) spr(nome, 0, h, { screen: 1, sc, flip: o.flip, add: true, alpha: o.brilho, tint: o.cor }); ctx.restore();
}

// ============================================================ 1. o reflexo: um herói de gelo ou de vidro
// rampa de sombra a luz e cor do contorno
const VIDRO = { gelo: [[10, 24, 78], [28, 84, 172], [70, 166, 236], [168, 230, 255], [255, 255, 255], '#d6f4ff'], veu: [[30, 10, 64], [78, 38, 152], [150, 98, 230], [222, 188, 255], [255, 250, 255], '#ecd4ff'] };
const vidros = new Map();
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
// quando o navegador não deixa ler os pontos da imagem (página aberta direto do disco ou num quadro isolado), a mesma ideia só com misturas de cor
function tinge(g, c, P) {
  const w = c.width, h = c.height, banho = (modo, cor) => { g.globalCompositeOperation = modo; g.fillStyle = cor; g.fillRect(0, 0, w, h); };
  banho('color', rgb(P[2])); banho('screen', rgb(P[1], 0.7)); banho('lighten', rgb(P[0]));
  g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,.15)'; for (let y = 0; y < h; y++) for (let x = -Math.round(y * 1.4) % 46; x < w; x += 46) { g.fillRect(x, y, 5, 1); g.fillRect(x + 9, y, 1, 1); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over';
}
// a pose do herói repintada pela luz de cada ponto, com contorno claro e uma faixa de brilho na diagonal
function vidro(d, st, i, cor) {
  const c = J.poses.make(d, st, i, J.nivel(d), J.veste(d)), k = [d.key, st, i, cor, J.nivel(d) > 9, J.veste(d)].join(); let v = vidros.get(k); if (v) return v;
  if (vidros.size > 420) vidros.delete(vidros.keys().next().value); const P = VIDRO[cor], w = c.width, h = c.height, mk = () => { const q = document.createElement('canvas'); q.width = w; q.height = h; return [q, q.getContext('2d', { willReadFrequently: true })]; };
  const [t, g] = mk(), [o, b] = mk(), [s, z] = mk(); g.drawImage(c, 0, 0); let I = null; try { I = g.getImageData(0, 0, w, h); } catch (e) { tinge(g, c, P); }
  const D = I ? I.data : []; for (let n = 0; n < D.length; n += 4) {
    if (!D[n + 3]) continue; const x = n / 4 % w, y = n / 4 / w | 0, faixa = (x + y * 1.4) % 46; let l = (D[n] * 0.34 + D[n + 1] * 0.5 + D[n + 2] * 0.16) / 255; l = Math.pow(l, 0.72) + (faixa < 5 ? 0.16 : faixa > 8 && faixa < 10 ? 0.1 : 0);
    const u = min(3.999, max(0, l * 4)), q = u | 0, f = u - q; for (let m = 0; m < 3; m++) D[n + m] = P[q][m] + (P[q + 1][m] - P[q][m]) * f;
  }
  if (I) g.putImageData(I, 0, 0); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = P[5]; z.fillRect(0, 0, w, h); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.drawImage(s, x, y); b.drawImage(t, 0, 0); vidros.set(k, o); return o;
}
function figura(d, st, i, x, y, o = {}) { // x, y na tela
  const c = vidro(d, st, i, o.cor || 'gelo'), s = o.sc || 1; ctx.save(); ctx.translate(R(x), R(y)); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.face || 1) * s, s); ctx.globalAlpha = o.alpha ?? 1; ctx.drawImage(c, -J.poses.X, -J.poses.Y);
  if (o.racha) { // trincas que brilham, mais fortes a cada forma
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.globalAlpha = 0.55 * (o.alpha ?? 1); for (let k = 0; k < o.racha * 2; k++) { ctx.beginPath(); let px = -10 + k * 5 % 18, py = -58 + k * 13 % 30; ctx.moveTo(px, py); for (let j = 0; j < 4; j++) { px += ((k + j) % 3 - 1) * 4; py += 5; ctx.lineTo(px, py); } ctx.stroke(); } }
  if (o.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = min(1, o.flash * 1.6); ctx.drawImage(c, -J.poses.X, -J.poses.Y); if (o.flash > 0.3) ctx.drawImage(c, -J.poses.X, -J.poses.Y); } ctx.restore();
}
const INICIO = { combo: 'cut', investida: 'rush', especial: 'cast', salto: 'jump', aparar: 'guard', contra: 'finish', sig: 'charge' };
function poseRef(e) {
  const S = e.state; if (e.dead) return ['dead', clamp(((1 - e.fade) * 14) | 0, 0, 7)]; if (S === 'down') return ['hurt', 7]; if (e.stun > 0 || e.freeze > 0) return ['hurt', clamp(e.stun >> 2, 0, 7)]; if (e.air) return ['hurt', 3];
  if (e.pp && S === 'attack') return e.pp; if (S === 'wind') return [INICIO[e.move] || 'charge', clamp((1 - e.st / (e.wind0 || 24)) * 4 | 0, 0, 3)];
  if (e.moved > 0.3) return ['run', (e.walkT / 3 | 0) % 8]; return ['idle', (e.anim >> 3) % 8];
}
// especial conforme a força do herói copiado
const TIRO = { fogo: 'onda', dragao: 'onda', oni: 'onda', sangue: 'onda', gelo: 'leque', espirito: 'leque', vento: 'leque', luz: 'coluna', raio: 'coluna', terra: 'coluna', sombra: 'guia', fatuo: 'guia', petala: 'guia', alquimia: 'guia' };
const corRef = (e) => ELEM[e.d.elem];
const REF = {
  combo(e, { dmg }) {
    const S = [[1, 'cut', 0.7, 2, -1], [21, 'back', 0.7, 2, -1], [44, 'finish', 1.2, 6, -5]], hr = heroi(); e.atkDur = 74;
    e.atkUpdate = () => { for (const [t0, p, k, kb, up] of S) {
      const q = e.st - t0; if (q < 0 || q > (p === 'finish' ? 30 : 19)) continue; e.pp = [p, clamp(q / (p === 'finish' ? 3 : 2.5) | 0, 0, 7)]; if (q === 0 && t0 > 1) e.face = virado(e);
      if (q < 9) { e.x += e.face * (p === 'finish' ? 3.4 : 2.4); e.lim(); } if (q !== 10) continue;
      const b = [e.face > 0 ? e.x : e.x - 78, e.y - 66, 78, 66]; enemySwing(e, b, e.d.elem); play(p === 'finish' ? 'swingH' : 'swing', 0.8); if (overlap(b, hr.box())) hr.hurt(dmg * k, e.face, kb, up); } };
  },
  investida(e, { dmg, f }) { const hr = heroi(), v = clamp((abs(hr.x - e.x) + 80) / 17, 9, 21); let ja = 0; e.atkDur = 36; play('dash', 1, 0.9); e.atkUpdate = () => { if (e.st > 17) { e.pp = ['rush', 7]; return; } e.pp = ['rush', clamp(2 + e.st / 3 | 0, 0, 6)]; e.x += f * v; e.lim(); if (e.st % 2) e.ghost(12); if (!ja && overlap(e.box(), hr.box())) { ja = 1; hr.hurt(dmg * 1.1, f, 5, -4); } }; },
  salto(e) { const hr = heroi(), x0 = e.x, tx = clamp(hr.x + hr.vx * 10, x0 - 230, x0 + 230); e.atkDur = 56; warn({ kind: 'sombra', x: tx, r: 52, life: 32, c: corRef(e) }); play('jump', 0.9); e.atkUpdate = () => { e.pp = e.st < 20 ? ['jump', clamp(e.st / 3 | 0, 0, 7)] : ['dive', clamp((e.st - 20) / 2 | 0, 0, 7)]; if (e.st <= 32 && arco(e, e.st, 32, x0, tx, 116)) pouso(e, 62, 1.1); }; },
  especial(e, { dmg, f }) {
    const hr = heroi(), c = corRef(e), tipo = TIRO[e.d.elem] || 'leque'; e.atkDur = 52; play('charge', 0.6, 1.3); anel(e.x, e.y - 36, 46, c, 18);
    e.atkUpdate = () => {
      e.pp = ['cast', clamp(e.st / 5 | 0, 0, 7)]; if (e.st !== 14 && !(tipo === 'guia' && (e.st === 22 || e.st === 30))) return;
      if (tipo === 'onda') { for (const s of e.form > 1 ? [f, -f] : [f]) for (let i = 0; i < 2; i++) later(i * 24, () => { if (!e.dead) tiro(e, 'v_dflame', e.x + s * 30, GROUND + 2, s * 5, 0, { dmg: dmg * 0.8, sc: 0.46, life: 110, anchorBottom: 1, tint: c + 'a0', elem: e.d.elem }); }); }
      else if (tipo === 'leque') { const n = e.form > 1 ? 5 : 3; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.24; tiro(e, null, e.x + f * 26, e.y - 40, f * 4.6 * cos(a), 4.6 * sin(a), { dmg: dmg * 0.75, r: 8, color: c, elem: e.d.elem, silent: i ? 1 : 0 }); } }
      else if (tipo === 'coluna') { const n = e.form > 1 ? 6 : 4, s = virado(e); for (let i = 0; i < n; i++) { const x = e.x + s * (52 + i * 48); if (x < J.game.minX || x > J.game.maxX) continue; hazard(x, 40, 18 + i * 9, () => { addFx(J.EFX[e.d.elem].ground, x, GROUND + 4, { sc: 0.6, life: 24, anchorBottom: 1 }); play('shot_raio', 0.6, 0.9); if (abs(hr.x - x) < 24 && hr.y > GROUND - 90) foeHit(e, 0.9, 0, 3, -5); }, c); } }
      else tiro(e, null, e.x + f * 20, e.y - 56, f * 1.6, -1.8, { dmg: dmg * 0.75, r: 8, color: c, guia: 0.12, life: 170, elem: e.d.elem });
    };
  },
  // guarda: quem bate de frente recebe o contra-ataque; ↑, golpe carregado, costas ou espera abrem a defesa
  aparar(e) { e.atkDur = 70; play('armor', 0.6, 1.4); pop(e.x, topo(e) - 6, 'GUARDA', '#cfe8ff'); e.atkUpdate = () => { e.pp = ['guard', (e.st >> 2) % 8]; e.face = virado(e); if (e.st < 62) e.guarda = 2; }; },
  contra(e, { dmg }) { const hr = heroi(); e.atkDur = 34; e.face = virado(e); e.atkUpdate = () => { e.pp = ['finish', clamp(e.st / 3 | 0, 0, 7)]; if (e.st < 9) { e.x += e.face * 4; e.lim(); } if (e.st !== 9) return; const b = [e.face > 0 ? e.x : e.x - 84, e.y - 70, 84, 70]; enemySwing(e, b, e.d.elem); play('swingH', 1); if (overlap(b, hr.box())) hr.hurt(dmg * 1.1, e.face, 6, -5); }; },
};
const refBase = {
  s: 'e_ronin', bw: 46, vidro: 'gelo', golpes: REF,
  nasce(e) { e.d = heroi() ? heroi().d : J.HEROES[0]; e.quer = 90; },
  anda(e, hr, dx, adx, spd) { // mantém a distância que o golpe seguinte pede e às vezes sai da frente do ataque
    if (e.anim % 80 === 0) e.quer = pick([56, 80, 130, 190]); if (e.pula > 0) { e.pula--; e.x -= e.face * 6.5; if (e.pula % 2) e.ghost(10); return; }
    if (hr.state === 'atk' && adx < 84 && !e.T.elite && Math.random() < 0.018 * J.DIFF().atk) { e.pula = 11; play('dash', 0.5, 1.2); return; }
    if (adx > e.quer + 14) e.x += e.face * spd; else if (adx < e.quer - 20) e.x -= e.face * spd * 0.7;
  },
  escolhe: (e, adx) => { const m = adx < 105 ? sorte({ combo: 5, aparar: 2, salto: 1, especial: 1 }) : sorte({ investida: 3, especial: 3, salto: 2 }); return m === e.ult ? (e.ult = adx < 105 ? 'combo' : 'investida') : (e.ult = m); },
  aparou(e, hero) { if (e.move !== 'aparar' || e.state !== 'attack') return; play('parry', 1, 1.1); J.freio(8); anel(e.x + e.face * 20, e.y - 40, 60, '#ffffff', 16); pop(e.x, topo(e) - 14, 'APAROU!', '#ffffff', true); e.guarda = 0; e.state = 'wind'; e.st = 9; e.wind0 = 9; e.state0 = 'wind'; e.move = 'contra'; e.atkUpdate = null; void hero; },
  larga(e) { e.pp = null; e.guarda = 0; },
  fantasma(e, life) { const p = poseRef(e); addFx('', e.x, e.y, { life, flip: e.face < 0, add: false, ghost: 1 }).vidro = [e.d, ...p, e.T.vidro]; },
  prepara(fila) { const G = J.game; for (const h of G.team) for (const st of ['idle', 'run', 'cut', 'back', 'finish', 'rush', 'cast', 'guard', 'jump', 'dive', 'hurt', 'charge']) for (let i = 0; i < 8; i++) fila.push(() => vidro(h.d, st, i, this.vidro)); },
  desenha(e, o) {
    const [st, i] = poseRef(e), cor = e.T.vidro, x = e.x - J.camX, op = { cor, face: e.face, sc: e.sc, alpha: o.alpha * (e.T.elite ? 0.92 : 1), flash: o.flash, racha: e.form ? e.form - 1 : 0 };
    if (e.mil) { // cópias em fila: só a verdadeira pisca
      const M = e.mil, k = min(1, M.t / 16); M.xs.forEach((q, n) => { const eu = n === M.eu, pisca = eu && M.t > 20 && M.t % 34 < 9; figura(e.d, 'charge', (M.t >> 3) % 8, q - J.camX, GROUND, Object.assign({}, op, { face: q < heroi().x ? 1 : -1, alpha: 0.92 * k, flash: pisca ? 0.9 : eu ? o.flash : 0 })); if (pisca) { const s = 9 - abs(M.t % 34 - 4) * 1.6; ctx.fillStyle = '#ffe28a'; ctx.fillRect(R(q - J.camX - s), GROUND - 70, R(s * 2), 2); ctx.fillRect(R(q - J.camX) - 1, R(GROUND - 69 - s), 2, R(s * 2)); } }); return;
    }
    if (!e.dead && e.T.boss) halo(x, e.y - 34, 70, e.form === 3 ? '#ffffff' : corRef(e), 0.22 + (e.state === 'wind' ? 0.2 : 0)); if (e.trocaT > 0) { e.trocaT--; op.flash = e.trocaT / 14; }
    figura(e.d, st, i, x + o.ox, e.y, op); if (e.state === 'down' && !e.dead) estrelas(e, 74 * e.sc);
  },
};
ETYPES.reflexo = Object.assign({}, refBase, { sc: 1.12, hp: 1900, spd: 2.1, dmg: 21, range: 90, ranged: 330, wind: 22, cd: 40, score: 12000, gold: 180, armor: 3, boss: 'O Seu Reflexo',
  vive(e) { // quando você troca de herói, ele troca junto
    const h = heroi(); if (h.d === e.d || e.dead || e.mil) return; e.d = h.d; e.trocaT = 16; burst(e.x, e.y - 34, '#dff4ff', 22, 5); play('spark', 0.9, 1.4); pop(e.x, topo(e) - 14, 'TROCOU COM VOCÊ', '#cfe8ff');
  },
  bateu(e) { if (e.mil) e.achou = 1; },
  muda(e) { e.mil = null; e.pp = null; for (let i = 0; i < 26; i++) J.parts.push({ x: e.x + rnd(-20, 20), y: e.y - rnd(0, 64), vx: rnd(-4, 4), vy: rnd(-5, -1), t: 0, life: 40, c: i % 2 ? '#ffffff' : '#7fd4ff', g: 0.2, sz: 2 + i % 3 }); },
  fala: () => ({ d: heroi().d, vidro: 'gelo', nome: 'Seu Reflexo', c: '#9fe6ff', side: 1 }) });
FORMAS.reflexo = ['Gelo Trincado', '#9fe6ff', 6];
SIG.reflexo = { nome: 'Mil Reflexos', dica: 'Só um deles pisca: acerte esse', c: '#9fe6ff', go(e) {
  const n = 5, [L, Q] = edges(), w = (Q - L) / n, fim = e.form === 3 ? 100 : 124, hr = heroi(), xs = Array.from({ length: n }, (_, i) => L + (i + 0.5) * w), longe = [0, 1, 2, 3, 4].filter((i) => abs(xs[i] - hr.x) > 46);
  burst(e.x, e.y - 34, '#dff4ff', 26, 5); play('shot_gelo', 1, 0.7); e.achou = 0; e.mil = { xs, eu: pick(longe), t: 0 }; e.x = xs[e.mil.eu]; e.y = GROUND; e.atkDur = fim + 44;
  e.atkUpdate = () => {
    if (e.mil) e.mil.t++; if (e.mil && e.achou) { for (const x of e.mil.xs) burst(x, GROUND - 34, '#dff4ff', 14, 5); play('crit', 1, 1.2); play('shot_luz', 1, 1.3); J.freio(10); e.mil = null; tonto(e, 150, 'ACHOU! BATA AGORA!'); return; }
    if (e.st === fim - 28) { warn({ x: L, y: GROUND - 46, w: Q - L, h: 28, life: 28, c: '#9fe6ff', line: 1 }); play('charge', 0.7, 1.5); }
    if (e.st === fim) { for (const x of e.mil ? e.mil.xs : []) { burst(x, GROUND - 30, '#ffffff', 8, 4); enemySwing({ face: x < hr.x ? 1 : -1 }, [x - 60, GROUND - 60, 120, 60], e.d.elem); } e.mil = null; warn({ kind: 'corte', x: L, y: GROUND - 32, w: Q - L, life: 18, c: '#bfeaff' }); shake(6, 12); play('swingH', 1.2, 0.8); if (grounded(hr, 44)) foeHit(e, 1.3, 0, 5, -6); }
  };
} };
// ecos: os reflexos da equipe inteira, mais fracos, na fase 10
ETYPES.eco = Object.assign({}, refBase, { nome: 'Eco do Véu', vidro: 'veu', sc: 1, hp: 330, spd: 1.8, dmg: 16, range: 90, ranged: 280, wind: 26, cd: 80, score: 700, gold: 12, elite: 1, armor: 1,
  nasce(e) { const T = J.game.team, n = J.game.ecoN = (J.game.ecoN || 0) + 1; e.d = T[(n - 1) % T.length].d; e.quer = 60 + n % 3 * 60; } });

// ============================================================ 2. Tetsudaruma, a Fornalha Viva
const BOCA = -52; // altura da boca em relação ao chão
function lava(x, r = 40, life = 210) { RX.poca({ x, r, t: 0, life, inimigo: 1, dano: 5, c: ['#ff5a1a', '#ffc04a', '#6a1408'] }); }
const DAR = {
  rolar(e, { dmg }) {
    let n = e.form || 1, v = e.face * (5.6 + n * 0.9), ja = 0; const hr = heroi(); e.atkDur = 420; play('dash', 1.1, 0.5);
    e.atkUpdate = () => {
      const x = e.x + v; e.x = x; e.lim(); e.giro = (e.giro || 0) + v / 56; if (e.st % 3 === 0) J.parts.push({ x: e.x - Math.sign(v) * 40, y: GROUND - 2, vx: -v * 0.2, vy: -1.6, t: 0, life: 22, c: e.st % 2 ? '#ffb347' : '#7a5a5a', g: 0.08, sz: 3 }); if (e.st % 11 === 0) play('heavy', 0.32, 0.5);
      if (!ja && overlap([e.x - 40, e.y - 96, 80, 96], hr.box())) { ja = 1; hr.hurt(dmg * 1.05, Math.sign(v), 6, -6); }
      if (e.x === x) return; shake(6, 12); play('boom', 0.8, 0.8); burst(e.x + Math.sign(v) * 40, GROUND - 50, '#ffce8a', 22, 5);
      if (--n > 0) { v = -v * 1.08; ja = 0; e.face = Math.sign(v); return; } e.giro = 0; e.x -= Math.sign(v) * 10; tonto(e, 105);
    };
  },
  pulo(e) {
    const hr = heroi(), n = 2 + (e.form > 1), P = 60; let x0 = e.x, tx = e.x; e.atkDur = n * P + 14;
    e.atkUpdate = () => {
      const q = (e.st - 1) % P; if (e.st > n * P) { e.esq = 0; return; } if (q === 0) { x0 = e.x; tx = clamp(hr.x + hr.vx * 12, x0 - 250, x0 + 250); e.face = tx < x0 ? -1 : 1; warn({ kind: 'sombra', x: tx, r: 78, life: 38, c: '#ff9a3a' }); play('jump', 1.1, 0.5); }
      if (q > 0 && q <= 38 && arco(e, q, 38, x0, tx, 165)) { pouso(e, 80, 1.15, -7); shake(7, 14); play('boom', 0.8, 0.7); if (e.form > 1) for (const s of [-1, 1]) tiro(e, 'v_crys1', e.x + s * 56, GROUND + 2, s * 4.6, 0, { dmg: e.T.dmg * dif() * 0.65, sc: 0.34, life: 70, anchorBottom: 1, tint: '#ff8a3a', silent: 1 }); }
      e.esq = q > 38 ? 1 - (q - 38) / 14 : 0;
    };
  },
  fornalha(e, { f }) {
    const hr = heroi(); e.fogo = 0; e.atkDur = 104; play('shot_fogo', 1.2, 0.5);
    e.atkUpdate = () => {
      e.fogo = clamp(e.st < 78 ? e.fogo + 0.07 : e.fogo - 0.12, 0, 1); const l = 260 * e.fogo; if (e.st % 9 === 0 && e.st < 80) play('shot_fogo', 0.5, 0.6 + rnd(0, 0.2)); if (e.st % 2 === 0) shake(1, 3);
      if (e.st % 13 === 6 && e.fogo > 0.3 && overlap([f > 0 ? e.x + 30 : e.x - 30 - l, GROUND - 78, l, 78], hr.box())) foeHit(e, 0.5, f, 4, -2);
      if (e.st === 60 && e.form > 1) lava(clamp(e.x + f * 200, J.game.minX + 30, J.game.maxX - 30), 46);
    };
  },
  cuspe(e) {
    const hr = heroi(), n = 3 + (e.form || 1); e.atkDur = 34 + n * 13;
    e.atkUpdate = () => {
      if (e.st % 13 !== 6 || e.st > n * 13) return; const i = e.st / 13 | 0, T0 = 50, tx = clamp(hr.x + (i ? pick([-1, 1]) * rnd(30, 120) : 0), J.game.minX + 20, J.game.maxX - 20), y0 = GROUND + BOCA; e.recuo = 8; play('shot_fogo', 0.8, 0.7); warn({ kind: 'sombra', x: tx, r: 34, life: T0, c: '#ff8a3a' });
      tiro(e, null, e.x + e.face * 34, y0, (tx - e.x - e.face * 34) / T0, -6.4, { dmg: e.T.dmg * dif() * 0.6, grav: (6.4 * 2 + (GROUND - 10 - y0) * 2 / T0) / T0, life: 90, silent: 1, w: 18, arte: brasa, chao(p) { lava(p.x, 34, 170); burst(p.x, GROUND - 4, '#ffb347', 12, 4); play('boom', 0.35, 1.3); if (abs(hr.x - p.x) < 34 && grounded(hr, 30)) foeHit(e, 0.6, 0, 2, -4); } });
    };
  },
  bigornas(e) {
    const hr = heroi(), n = 4 + (e.form || 1); e.atkDur = 60 + n * 14; shake(4, 20); play('boom', 0.6, 0.5); e.esq = 0.6;
    for (let i = 0; i < n; i++) later(i * 14, () => {
      if (e.dead) return; const x = clamp(i % 2 ? hr.x + pick([-1, 1]) * rnd(50, 130) : hr.x + hr.vx * 14, J.game.minX + 20, J.game.maxX - 20); warn({ kind: 'sombra', x, r: 32, life: 46, c: '#ff9a3a' });
      later(32, () => { if (!e.dead) addFx('f_bigorna', x, -40, { life: 14, vy: (GROUND + 40) / 14, add: false, sc: 1.2 }); });
      later(46, () => { if (e.dead) return; shake(4, 7); play('armor', 1, 0.5); burst(x, GROUND - 6, '#ffce8a', 14, 5); addFx('f_bigorna', x, GROUND, { life: 34, add: false, sc: 1.2 }); if (abs(hr.x - x) < 32 && hr.y > GROUND - 60) foeHit(e, 0.9, 0, 3, -5); });
    });
    e.atkUpdate = () => { if (e.st === 14) e.esq = 0; };
  },
};
const brasa = (p) => { ctx.rotate(Math.atan2(p.vy, p.vx)); for (const [w, h, c] of [[15, 9, '#7a1a08'], [13, 7, '#ff6a1a'], [8, 5, '#ffc04a'], [4, 3, '#fff4c0']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0, 7); ctx.fill(); } };
const calor = (e) => (e.dead ? 0 : e.form === 3 ? 1 : e.form === 2 ? 0.55 : 0.18);
ETYPES.daruma = {
  s: 'b_daruma', sc: 1.08, bw: 118, hp: 2700, spd: 0.9, dmg: 24, range: 110, ranged: 420, wind: 30, cd: 52, score: 16000, gold: 230, armor: 5, boss: 'Tetsudaruma, a Fornalha Viva', golpes: DAR,
  fala: () => ({ b: 'b_daruma', nome: 'Tetsudaruma', c: '#ffb04a', side: 1, reto: 1, porCima(x, y, k) { const b = J.game.bossRef; if (!b || !b.olho) return; ctx.fillStyle = '#140a14'; ctx.beginPath(); ctx.arc(x - 15 * k, y - 77 * k, 6 * k, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(R(x - 18 * k), R(y - 81 * k), R(3 * k), R(3 * k)); } }),
  escolhe: (e, adx) => { const m = sorte(adx < 130 ? { pulo: 3, fornalha: 3, rolar: 2, bigornas: 1 } : { rolar: 4, cuspe: 3, pulo: 2, bigornas: 2, fornalha: adx < 250 ? 2 : 0.01 }); return m === e.ult ? (e.ult = pick(['pulo', 'cuspe', 'bigornas'].filter((k) => k !== m))) : (e.ult = m); },
  anda(e, hr, dx, adx, spd) { if (adx > 120) e.x += e.face * spd; e.passo = (e.passo || 0) + (adx > 120 ? 0.16 : 0.05); if (sin(e.passo) > 0.98 && adx > 120) play('heavy', 0.12, 0.5); },
  larga(e) { e.giro = 0; e.esq = 0; e.fogo = 0; e.y = GROUND; },
  fantasma(e) { for (let i = 0; i < 3; i++) J.parts.push({ x: e.x + rnd(-44, 44), y: e.y - rnd(4, 60), vx: 0, vy: 0.4, t: 0, life: 22, c: i ? '#ff8a3a' : '#ffd07a', g: 0, sz: 3 }); },
  muda(e) { e.giro = 0; e.esq = 0; e.fogo = 0; e.tombo = 44; shake(9, 26); play('boom', 1, 0.6); for (let i = 0; i < 3; i++) later(10 + i * 10, () => lava(clamp(e.x + (i - 1) * 150, J.game.minX + 30, J.game.maxX - 30), 34, 150)); },
  morto(e) { if (!e.fim) { e.fim = 1; e.y = GROUND; e.x = clamp(e.x, J.game.minX + 80, J.game.maxX - 80); shake(8, 40); for (let i = 0; i < 6; i++) later(i * 7, () => { burst(e.x + rnd(-50, 50), GROUND - rnd(10, 100), '#ffb347', 16, 5); play('boom', 0.5, 0.8 + i * 0.1); }); } e.fim++; e.fade = 1; e.vx = 0; e.y = GROUND; // esfria, para em pé e ganha o olho que faltava
    if (e.fim === 78) { play('ok', 1, 0.7); play('shot_luz', 0.8, 0.9); e.olho = 1; burst(e.x - 16, GROUND - 83, '#ffe28a', 26, 4); anel(e.x - 16, GROUND - 83, 70, '#ffe28a', 26); } },
  desenha(e, o) {
    const x = e.x, h = calor(e), sc = e.sc, down = e.state === 'down' && !e.dead; let rot = e.giro || 0, sx = 1, sy = 1;
    if (e.dead) rot = -0.5 * Math.exp(-e.fim / 22) * cos(e.fim * 0.22); // joão-bobo: balança até parar em pé
    else if (e.tombo > 0) { e.tombo--; const k = 1 - e.tombo / 44; rot = (k < 0.55 ? min(1, k / 0.3) * 1.45 : 1.45 * (1 - (k - 0.55) / 0.45)) * -e.face + (k > 0.8 ? sin(k * 40) * 0.08 : 0); }
    else if (!rot) { rot = down ? 0.3 * sin(e.anim * 0.12) : e.stun > 0 ? -e.face * 0.12 : e.state === 'wind' ? -e.face * 0.32 * (1 - e.st / (e.wind0 || 30)) + rnd(-0.02, 0.02) : e.state === 'walk' ? 0.15 * sin(e.passo || 0) : 0; if (e.queda) rot = e.queda; }
    if (e.esq > 0) { sx = 1 + 0.22 * e.esq; sy = 1 - 0.24 * e.esq; } if (e.recuo > 0) { e.recuo--; sx *= 0.94; sy *= 1.05; }
    if (h > 0) halo(x - J.camX, e.y - 62, 110 + 20 * h, '#ff5a1a', 0.2 + h * 0.3);
    const rola = e.giro ? 0 : rot * 58 * sc, baixo = (1 - sy) * 62 * sc, c0 = x - J.camX + o.ox + rola, y0 = e.y - 62 * sc + baixo, pt = (a, b) => [c0 + (a * cos(rot) - b * sin(rot)) * sc, y0 + (a * sin(rot) + b * cos(rot)) * sc]; // pt: ponto do rosto, já girado
    peca('b_daruma', x + o.ox + rola, e.y + baixo, { sc, rot, sx, sy, flash: o.flash, alpha: o.alpha, tint: e.dead ? 'rgba(60,40,70,.34)' : e.freeze > 0 ? o.tint : null, brilho: h * (0.16 + 0.08 * sin(e.anim * 0.1)), cor: 'rgba(255,90,20,.9)' });
    const [ox, oy] = pt(-15, -15), [bx, by] = pt(2, 9);
    if (e.olho) { const q = min(1, (e.fim - 78) / 14); ctx.fillStyle = '#140a14'; ctx.beginPath(); ctx.arc(ox, oy, 6.5 * q, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; if (q >= 1) ctx.fillRect(R(ox - 3), R(oy - 4), 3, 3); }
    if (!e.dead) { // boca: brasa constante, clarão antes do sopro e a língua de fogo
      const q = e.state === 'wind' && (e.move === 'fornalha' || e.move === 'cuspe') ? 1 - e.st / (e.wind0 || 30) : e.fogo || 0; halo(bx, by, 30 + 40 * q, '#ff8a2a', 0.35 + 0.5 * q);
      if (e.fogo > 0) { // língua de fogo em faixas, no mesmo traço das colunas de lava
        const f = e.face, l = 262 * e.fogo, t = e.anim; ctx.save(); halo(bx + f * l * 0.55, by + 14, 120 * e.fogo, '#ff6a1a', 0.5);
        for (const [w, c, fim] of [[1, '#8a1a10', 1], [0.8, '#e2481a', 0.97], [0.55, '#ff9a30', 0.86], [0.27, '#fff0b0', 0.62]]) { ctx.fillStyle = c; for (let x = 0; x < l * fim; x += 4) { const u = x / 262, p = x / l / fim, a = (7 + 34 * u) * w * Math.pow(1 - Math.pow(p, 5), 0.6) + sin(t * 0.8 - x * 0.09 + w * 5) * (1 + 4 * u) + sin(t * 0.37 - x * 0.21) * 2 * u; if (a > 0) ctx.fillRect(R(bx + f * (24 + x) - 2), R((by + 24 * u + sin(t * 0.5 - x * 0.05) * 5 * u - a) / 2) * 2, 4, R(a) * 2); } }
        ctx.restore(); if (t % 2) J.parts.push({ x: e.x + f * rnd(60, 40 + l), y: by + rnd(-10, 30), vx: f * rnd(1, 3), vy: rnd(-2, -0.5), t: 0, life: 24, c: t % 4 > 1 ? '#ffd07a' : '#ff7a2a', g: -0.02, sz: 3 });
      }
      if (h > 0.5 && e.anim % 4 === 0) J.parts.push({ x: x + rnd(-44, 44), y: e.y - rnd(40, 118), vx: rnd(-0.4, 0.4), vy: -1.3, t: 0, life: 26, c: e.anim % 8 ? '#ff9a3a' : '#ffe08a', g: -0.01, sz: 2 });
      if (down) estrelas(e, 140);
    }
  },
};
FORMAS.daruma = ['Ferro em Brasa', '#ff8a2a', 8];
SIG.daruma = { nome: 'Sete Quedas, Oito Levantadas', dica: 'Fique longe nos sete tombos e chegue perto no oitavo', c: '#ffb04a', go(e) {
  const T = [44], hr = heroi(), cx = clamp((edges()[0] + edges()[1]) / 2, J.game.minX + 100, J.game.maxX - 100), x0 = e.x, D = e.T.dmg * dif(); for (let i = 1; i < 7; i++) T.push(T[i - 1] + 36 - i * 2.4 | 0); const oito = T[6] + 74; e.atkDur = oito + 30; const R0 = 150; play('charge', 0.8, 0.6);
  e.atkUpdate = () => {
    if (e.st <= 26) { arco(e, e.st, 26, x0, cx, 90); if (e.st === 26) shake(5, 10); return; }
    for (let i = 0; i < 7; i++) { // tomba para um lado e para o outro, cada vez mais rápido
      const s = i % 2 ? -1 : 1, q = e.st - T[i], volta = (i ? T[i] - T[i - 1] : 18); if (q === -volta + 8) warn({ x: s > 0 ? cx : cx - R0, y: GROUND - 74, w: R0, h: 74, life: volta - 8, c: '#ff9a3a' });
      if (q <= 0 && q > -9) e.queda = s * 1.05 * (1 + q / 9); if (q > 0 && q < 9) e.queda = s * 1.05 * (1 - q / 9);
      if (q === 0) { pop(cx, GROUND - 150, String(i + 1), '#ffe08a', true); shake(6, 9); play('boom', 0.8, 0.7 + i * 0.05); burst(cx + s * 80, GROUND - 4, '#ffce8a', 16, 5); const d = (hr.x - cx) * s; if (d > -10 && d < R0 && grounded(hr, 72)) foeHit(e, 0.8, s, 5, -5); tiro(e, 'v_crys1', cx + s * 120, GROUND + 2, s * 4.4, 0, { dmg: D * 0.5, sc: 0.28, life: 60, anchorBottom: 1, tint: '#ff8a3a', silent: 1 }); }
    }
    if (e.st === T[6] + 14) { e.queda = 0; const [L, Q] = edges(); callout('A oitava!', 'Chegue perto dele', '#7dffb0'); warn({ x: cx - 104, y: GROUND - 80, w: 208, h: 80, life: oito - T[6] - 14, c: '#7dffb0', safe: 1 }); for (const [a, b] of [[L, cx - 104], [cx + 104, Q]]) for (let x = a + 26; x < b; x += 52) hazard(x, 48, oito - T[6] - 14, () => { if (e.dead) return; J.game.clima && J.game.clima.col ? J.game.clima.col.push({ x, t: 0 }) : addFx('v_explo', x, GROUND + 4, { sc: 0.8, life: 26, anchorBottom: 1 }); burst(x, GROUND - 10, '#ffb347', 8, 5); if (abs(hr.x - x) < 27 && hr.y > GROUND - 150) foeHit(e, 1.4, 0, 4, -8); }, '#ff7a2a'); }
    if (e.st > oito - 26 && e.st <= oito) { const k = (e.st - oito + 26) / 26; e.y = GROUND - sin(PI * k) * 60; } if (e.st === oito) { e.y = GROUND; e.esq = 1; shake(11, 26); play('boom', 1.3, 0.6); J.clarao(10, '#ffb347'); zoomTo(0.7); pop(cx, GROUND - 160, '8', '#ffffff', true); }
    if (e.st === oito + 14) { e.esq = 0; tonto(e, 140, 'CANSOU: BATA AGORA!'); }
  };
} };

// ============================================================ 3. Omote, o Rosto do Véu
const MAO = { aberta: 'b_mao', punho: 'b_punho', dedo: 'b_dedo' };
const DESCANSO = (e, m) => [e.x + m.l * (98 + 8 * sin(e.t * 0.03)), GROUND - 66 + sin(e.t * 0.045 + m.l) * 9];
const perto = (e) => { const h = heroi(); return abs(e.maos[0].x - h.x) < abs(e.maos[1].x - h.x) ? e.maos[0] : e.maos[1]; };
const solta = (m) => { m.livre = 1; m.baixa = 0; m.n = 'aberta'; m.rot = 0; m.k = 0.07; };
const vai = (m, x, y, k = 0.14) => { m.x += (x - m.x) * k; m.y += (y - m.y) * k; };
const caixaMao = (m) => { const q = META[MAO[m.n]]; return [m.x - q[2] * 0.42, m.y - q[3] * 0.92, q[2] * 0.84, q[3] * 0.92]; };
const OMO = {
  palma(e, { dmg }) { // a mão persegue o herói pelo alto e desaba; no chão, ela pode apanhar
    const hr = heroi(), n = e.form || 1, P = e.form > 1 ? 74 : 92; let m = perto(e); e.atkDur = n * P + 40;
    e.atkUpdate = () => {
      const q = (e.st - 1) % P, i = (e.st - 1) / P | 0; if (i >= n) return; if (q === 0) { if (i) m = e.maos[e.maos.indexOf(m) ^ 1]; m.livre = 0; m.baixa = 0; m.n = 'aberta'; m.tx = hr.x; const M = m; warn({ kind: 'sombra', get x() { return M.x; }, r: 48, life: 50, c: '#c9a8ff' }); play('shot_vento', 0.5, 0.6); }
      if (q < 38) { m.tx = clamp(hr.x + hr.vx * 5, J.game.minX + 30, J.game.maxX - 30); vai(m, m.tx, GROUND - 128 - sin(q * 0.1) * 12, 0.13); m.rot = m.l * 0.12; } else if (q < 44) { m.y -= 3; m.rot = 0; } else if (q < 50) m.y += (GROUND - m.y) / max(1, 50 - q);
      if (q === 50) { m.y = GROUND; m.baixa = 1; shake(8, 14); play('boom', 1, 0.75); burst(m.x, GROUND - 4, '#e6d0ff', 22, 5); anel(m.x, GROUND - 8, 74, '#c9a8ff', 18, 4); if (abs(hr.x - m.x) < 50 && grounded(hr, 70)) foeHit(e, 1.15, 0, 4, -6); if (e.form > 2) for (const s of [-1, 1]) tiro(e, 'v_crys1', m.x + s * 40, GROUND + 2, s * 4.4, 0, { dmg: dmg * 0.6, sc: 0.3, life: 60, anchorBottom: 1, tint: '#b07aff', silent: 1 }); }
      if (q === P - 1 && i < n - 1) solta(m); if (i === n - 1 && q > P - 6) solta(m);
    };
  },
  soco(e, { dmg }) { // o punho cruza a arena rente ao chão: pule ou atravesse com a esquiva
    const hr = heroi(), n = e.form > 1 ? 2 : 1, P = 96; let m, s, ja; e.atkDur = n * P + 20;
    e.atkUpdate = () => {
      const q = (e.st - 1) % P, i = (e.st - 1) / P | 0, [L, Q] = edges(); if (i >= n) return;
      if (q === 0) { m = e.maos[i % 2 ? (e.maos.indexOf(m) ^ 1) : hr.x > (L + Q) / 2 ? 0 : 1]; s = m.l < 0 ? 1 : -1; ja = 0; m.livre = 0; m.n = 'punho'; warn({ x: L, y: GROUND - 58, w: Q - L, h: 50, life: 44, c: '#ff9ac0', line: 1 }); play('charge', 0.6, 0.8); }
      if (q < 44) { vai(m, s > 0 ? L + 6 : Q - 6, GROUND - 2 + rnd(-1, 1), 0.12); m.rot = -s * PI / 2 * min(1, q / 20); } if (q === 44) { play('dash', 1.2, 0.6); play('swingH', 1); }
      if (q >= 44) { m.x += s * 11.5; if (q % 2) { const f = addFx('', m.x, m.y, { life: 12, add: false, ghost: 1 }); f.mao = [m.n, m.l, m.rot]; } if (q % 3 === 0) burst(m.x, GROUND - 2, '#d8c0ff', 3, 3); if (!ja && overlap([m.x - 30, GROUND - 58, 60, 58], hr.box())) { ja = 1; hr.hurt(dmg * 1.15, s, 7, -6); } if ((s > 0 && m.x > Q + 60) || (s < 0 && m.x < L - 60)) { m.x = e.x + m.l * 110; m.y = -90; solta(m); } }
    };
  },
  dedo(e, { dmg }) { // o dedo varre o chão com um feixe: pule quando ele passar
    const hr = heroi(), m = hr.x < e.x ? e.maos[0] : e.maos[1], s = hr.x < e.x ? -1 : 1, x0 = e.x + s * 84, x1 = clamp(hr.x + s * 170, J.game.minX, J.game.maxX), n = e.form > 1 ? 2 : 1, D = 62; let ja = 0; e.atkDur = 46 + n * D + 24; m.livre = 0; m.n = 'dedo'; m.rot = 0; m.s = s; play('charge', 0.8, 1.2); warn({ x: min(x0, x1), y: GROUND - 26, w: abs(x1 - x0), h: 24, life: 46, c: '#ffd8f0', line: 1 });
    e.atkUpdate = () => {
      const q = e.st - 46, mx = e.x + s * 74, my = GROUND - 124; vai(m, mx, my, 0.16); if (q < 0) { m.mira = [x0, 0]; m.rot += (s * 1.2 - m.rot) * 0.12; return; } const i = q / D | 0; if (i >= n) { m.mira = null; solta(m); return; } const u = (q % D) / D, k = i % 2 ? 1 - u : u, fx = x0 + (x1 - x0) * k; if (q % D === 0) { ja = 0; play('shot_luz', 1, 0.8); }
      m.mira = [fx, 1]; m.rot = Math.atan2(GROUND - my + 30, (fx - m.x) * s) * s; if (q % 3 === 0) { burst(fx, GROUND - 3, '#ffe8ff', 3, 3); J.parts.push({ x: fx, y: GROUND - 2, vx: 0, vy: -0.8, t: 0, life: 30, c: '#ff9ae0', g: 0, sz: 3 }); } if (!ja && abs(hr.x - fx) < 13 && grounded(hr, 34)) { ja = 1; foeHit(e, 0.95, s, 3, -5); }
    };
  },
  lagrimas(e, { dmg }) { // chuva em colunas alternadas: ande para onde já caiu
    const [L, Q] = edges(), c = 9, w = (Q - L) / c, n = 2 + (e.form > 2), hr = heroi(); e.atkDur = n * 46 + 40; play('shot_gelo', 0.9, 0.5); e.choro = n * 46 + 40;
    e.atkUpdate = () => { if (e.st % 46 !== 1 || e.st > n * 46) return; const k = e.st / 46 | 0; for (let i = 0; i < c; i++) if (i % 2 === k % 2) { const x = L + (i + 0.5) * w; hazard(x, w * 0.8, 44, () => { play('shot_gelo', 0.25, 1.2); burst(x, GROUND - 6, '#a8d8ff', 9, 4); anel(x, GROUND - 4, 34, '#a8d8ff', 14, 2); if (abs(hr.x - x) < w * 0.42 && hr.y > GROUND - 110) foeHit(e, 0.85, 0, 2, -4); }, '#7fc4ff'); later(20, () => { if (!e.dead) addFx('', x, -20, { life: 24, vy: (GROUND + 10) / 24, add: false }).gota = 1; }); } void dmg; };
  },
  aplauso(e, { dmg }) { // as duas mãos se fecham sobre o herói
    const hr = heroi(), [a, b] = e.maos; let cx = hr.x, ja = 0; e.atkDur = 110; a.livre = b.livre = 0; a.n = b.n = 'aberta'; play('charge', 0.7, 0.9);
    e.atkUpdate = () => {
      const q = e.st; if (q < 46) { cx = hr.x; vai(a, cx - 150, GROUND - 8, 0.15); vai(b, cx + 150, GROUND - 8, 0.15); a.rot = -0.25; b.rot = 0.25; if (q === 24) warn({ x: cx - 40, y: GROUND - 100, w: 80, h: 100, life: 32, c: '#ff9ac0' }); return; }
      if (q < 56) { a.x -= 2; b.x += 2; return; } if (q <= 64) { const k = (q - 56) / 8; a.x = cx - 170 + (170 - 24) * k * k; b.x = cx + 170 - (170 - 24) * k * k; if (!ja && (overlap(caixaMao(a), hr.box()) || overlap(caixaMao(b), hr.box()))) { ja = 1; hr.hurt(dmg * 1.2, hr.x < cx ? -1 : 1, 3, -8); } }
      if (q === 64) { shake(9, 16); play('boom', 1.1, 1); J.clarao(5, '#ffffff'); anel(cx, GROUND - 50, 120, '#ffffff', 20, 5); burst(cx, GROUND - 50, '#ffe0f4', 28, 6); a.baixa = b.baixa = 1; } if (q === 102) { solta(a); solta(b); }
    };
  },
  grito(e) { // três anéis correm pelo chão: defenda, pule ou esquive através deles
    const hr = heroi(); e.atkDur = 128; e.boca = 128; const O = [];
    e.atkUpdate = () => {
      if (e.st % 34 === 6 && O.length < 3) { O.push({ r: 20, ja: 0 }); shake(6, 16); play('shot_sombra', 1.3, 0.4 + O.length * 0.08); play('boom', 0.6, 1.2); } e.aneis = O; for (const o of O) { const r0 = o.r; o.r += 6; const d = abs(hr.x - e.x); if (!o.ja && d > r0 - 6 && d <= o.r + 6 && grounded(hr, 40)) { o.ja = 1; if (hr.state !== 'guard') foeHit(e, 0.8, hr.x < e.x ? -1 : 1, 8, -4); else { hr.vx = (hr.x < e.x ? -1 : 1) * 3; play('armor', 0.7); } } }
      for (const p of J.projs) if (!p.enemy && !p.dead && O.some((o) => abs(abs(p.x - e.x) - o.r) < 14)) { p.dead = true; burst(p.x, p.y, '#ffd0d8', 6, 2); } if (e.st >= 126) e.aneis = null;
    };
  },
};
const OLHOS = [null, [22, -76], [22, -75], [23, -75]];
ETYPES.omote = {
  s: 'b_omote1', sc: 1.2, bw: 100, hp: 4300, spd: 1.2, dmg: 25, range: 640, ranged: 900, wind: 24, cd: 44, score: 24000, gold: 320, armor: 6, fly: 1, boss: 'Omote, o Rosto do Véu', golpes: OMO, semPulso: 1, fala: () => ({ b: 'b_omote1', nome: 'Omote', c: '#e6c8ff', side: 1, reto: 1 }),
  nasce(e) { e.y = e.baseY = GROUND - 26; e.maos = [-1, 1].map((l) => ({ l, x: e.x + l * 100, y: -80, rot: 0, n: 'aberta', baixa: 0, k: 0.05, livre: 1 })); e.lado = 1; },
  escolhe: (e) => { const f = e.form || 1, m = sorte(f === 1 ? { palma: 4, soco: 3, dedo: 3 } : f === 2 ? { palma: 3, soco: 2, dedo: 2, lagrimas: 3, aplauso: 3 } : { palma: 3, soco: 3, dedo: 2, lagrimas: 1, aplauso: 3, grito: 3 }); if (m !== e.ult) return (e.ult = m); const o = { palma: 'soco', soco: 'palma', dedo: 'palma', lagrimas: 'aplauso', aplauso: 'soco', grito: 'aplauso' }; return (e.ult = o[m]); },
  anda(e, hr) { // flutua para o lado mais livre da arena, sempre ao alcance dos golpes
    if (e.t % 260 === 0) e.lado *= -1; const [L, Q] = edges(), alvo = clamp(hr.x + e.lado * 150, L + 130, Q - 130); e.x += clamp((alvo - e.x) * 0.02, -1.6, 1.6); e.y = e.baseY + sin(e.t * 0.035) * 7;
  },
  vive(e) {
    for (const m of e.maos) if (m.livre) { const [x, y] = DESCANSO(e, m); m.x += (x - m.x) * m.k; m.y += (y - m.y) * m.k; m.rot += (m.l * 0.1 + sin(e.t * 0.03) * 0.05 - m.rot) * 0.1; m.k = min(0.12, m.k + 0.001); } if (e.state !== 'walk' && !e.sumiu && e.state !== 'down') e.y = e.baseY + sin(e.t * 0.035) * 7; if (e.choro > 0) e.choro--; if (e.boca > 0) e.boca--;
  },
  // a máscara e as mãos que estiverem no chão podem ser atingidas
  caixas(e) { if (e.rostos) { const q = e.rostos.L[e.rostos.eu]; return [[q.x - 22, q.y - 48, 44, 52]]; } const m = META.b_omote1, w = m[2] * e.sc * 0.74, h = m[3] * e.sc * 0.9, L = [[e.x - w / 2, e.y - h, w, h]]; for (const q of e.maos) if (q.baixa) L.push(caixaMao(q)); return L; },
  bateu(e) { if (e.rostos) e.achou = 1; },
  larga(e) { for (const m of e.maos) if (!m.livre) { m.mira = null; solta(m); } e.aneis = null; e.corda = null; e.rostos = null; e.olhar = 0; e.sumiu = 0; e.y = e.baseY; },
  muda(e, f) { ETYPES.omote.larga(e); J.clarao(16, '#ffffff'); zoomTo(0.8); for (let i = 0; i < 40; i++) J.parts.push({ x: e.x + rnd(-50, 50), y: e.y - rnd(0, 160), vx: rnd(-5, 5), vy: rnd(-6, 0), t: 0, life: 46, c: f === 2 ? '#a8d8ff' : i % 2 ? '#ff5a6a' : '#ffd27c', g: 0.16, sz: 2 + i % 3 }); play('shot_sombra', 1.3, 0.5); if (f === 3) later(20, () => { play('boom', 1.2, 0.5); shake(10, 30); }); },
  morto(e) { // a máscara racha, a luz sai e as mãos descansam
    if (!e.fim) { e.fim = 0; ETYPES.omote.larga(e); for (const m of e.maos) { m.livre = 0; m.n = 'aberta'; } e.x = clamp(e.x, J.game.minX + 150, J.game.maxX - 150); } e.fim++; e.vx = 0; e.fade = 1; e.y += (GROUND - 40 - e.y) * 0.05;
    for (const m of e.maos) { vai(m, e.x + m.l * 78, GROUND + 2, 0.06); m.rot *= 0.9; } if (e.fim < 90 && e.fim % 9 === 1) { shake(3, 8); play('armor', 0.7, 0.6 + e.fim / 140); burst(e.x + rnd(-40, 40), e.y - rnd(20, 140), '#fff4d8', 9, 4); }
    if (e.fim === 96) { J.clarao(26, '#fff8e8'); play('ult', 1, 0.8); shake(9, 26); anel(e.x, e.y - 80, 230, '#ffe2ab', 40, 6); burst(e.x, e.y - 80, '#ffffff', 40, 7); }
  },
  desenha: desenhaOmote, porCima: maosOmote,
};
FORMAS.omote = ['O Luto', '#9fc8ff', 7, 'A Fúria'];
function fios(x, y, t, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#d8b8ff'; ctx.lineWidth = 1; for (let i = -1; i < 2; i++) { ctx.globalAlpha = a * (0.4 + 0.16 * sin(t * 0.06 + i)); ctx.beginPath(); ctx.moveTo(x + i * 9, y); ctx.quadraticCurveTo(x + i * 20 + sin(t * 0.02 + i) * 14, y * 0.45, x + i * 34, -10); ctx.stroke(); } ctx.restore(); }
function mao(m, cam, o = {}) {
  const n = MAO[m.n], q = META[n], x = m.x - cam, flip = m.n === 'dedo' ? m.s < 0 : m.l > 0; if (m.n === 'dedo') { ctx.save(); ctx.translate(R(x), R(m.y - 30)); ctx.rotate(m.rot); spr(n, 0, 30, { screen: 1, flip, flash: o.flash, alpha: o.alpha, tint: o.tint }); ctx.restore(); }
  else { const h = q[3] * (m.n === 'punho' ? 0.5 : 1); ctx.save(); ctx.translate(R(x), R(m.y - h)); ctx.rotate(m.rot); spr(n, 0, h, { screen: 1, flip, flash: m.baixa ? o.flash : 0, alpha: o.alpha, tint: o.tint }); ctx.restore(); } if (m.baixa && !o.quieta && (J.game.frame >> 3) % 2) J.seta(x, m.y - q[3] - 14, 2, 1, '#ffe28a', 1);
}
function desenhaOmote(e, o) {
  const f = e.form || 1, cam = J.camX, t = e.anim, x = e.x - cam + (o.ox || 0), sc = e.sc, morte = e.dead ? e.fim || 0 : 0, claro = morte > 96, y = e.y, a = e.sumiu ? 0 : 1, cor = ['', '#e6d0ff', '#8fc4ff', '#ff6a7a'][f];
  if (e.rostos) { rostos(e, o); return; } if (!claro) { fios(x, y - 150 * sc, t, a); for (const m of e.maos) if (m.y > -60) fios(m.x - cam, m.y - META[MAO[m.n]][3] + 6, t + 40, 0.9); }
  if (a) { // auréola do tear, com agulhas que giram
    halo(x, y - 84, 150, cor, 0.26 + (e.state === 'wind' ? 0.14 : 0)); ctx.save(); ctx.translate(x, y - 88); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.globalAlpha = claro ? 0.2 : 0.5; ctx.beginPath(); ctx.arc(0, 0, 100, 0, 7); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 92, 0, 7); ctx.stroke();
    const n = 12 + f * 4; for (let i = 0; i < n; i++) { const b = i * PI * 2 / n + t * 0.006 * f, l = i % 2 ? 10 : 20 + 6 * sin(t * 0.05 + i); ctx.beginPath(); ctx.moveTo(cos(b) * 100, sin(b) * 100); ctx.lineTo(cos(b) * (100 + l), sin(b) * (100 + l)); ctx.stroke(); } ctx.restore();
    const n1 = claro ? 'b_omote1' : 'b_omote' + f, tr = e.change > 0 ? rnd(-3, 3) : morte && !claro ? rnd(-2, 2) : 0; peca(n1, e.x + (o.ox || 0) + tr, y, { sc, rot: sin(t * 0.02) * 0.035 + (e.state === 'down' ? 0.14 * sin(t * 0.1) : 0), flash: e.change > 30 ? 0.9 : o.flash, tint: e.freeze > 0 ? o.tint : claro ? 'rgba(255,226,171,.18)' : null, pivo: 0.55 });
    const [ex, ey] = OLHOS[claro ? 1 : f];
    if (e.olhar > 0) { const k = e.olhar, L = heroi().x < e.x ? -1 : 1; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#e8ccff'; ctx.globalAlpha = 0.1 + 0.34 * k * k; for (const s of [-1, 1]) { const x0 = x + s * ex * sc, y0 = y + ey * sc, a = 20 + 130 * k; ctx.beginPath(); ctx.moveTo(x0, y0 - 2); ctx.lineTo(x0 + L * 640, GROUND - 40 - a); ctx.lineTo(x0 + L * 640, GROUND - 40 + a); ctx.lineTo(x0, y0 + 2); ctx.fill(); } ctx.restore(); for (const s of [-1, 1]) { halo(x + s * ex * sc, y + ey * sc, 16 + 60 * k, '#fff2ff', 0.8 * k); ctx.fillStyle = '#ffffff'; const w = 12 * sc, h = 2 + 15 * k; ctx.beginPath(); ctx.ellipse(x + s * ex * sc, y + ey * sc, w, h / 2, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#1a0a30'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#7a3ae0'; ctx.beginPath(); ctx.arc(x + s * ex * sc, y + ey * sc, 5 * k, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; if (k > 0.5) ctx.fillRect(R(x + s * ex * sc) - 2, R(y + ey * sc) - 3, 2, 2); } }
    if ((f === 2 || e.choro > 0) && !claro) { ctx.fillStyle = '#a8d8ff'; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = ((t * 0.9 + i * 22 + (s > 0 ? 11 : 0)) % 88) / 88; ctx.globalAlpha = 1 - u * u; ctx.fillRect(R(x + s * ex * sc + s * u * 6) - 2, R(y + (ey + 8 + u * 62) * sc), 4, 8); } ctx.globalAlpha = 1; }
    if (f === 3 && !e.dead) { for (const s of [-1, 1]) halo(x + s * ex * sc, y + ey * sc, 26 + 4 * sin(t * 0.2), '#ff3a3a', 0.4); if (e.boca > 0) halo(x, y - 36 * sc, 60 + 12 * sin(t * 0.6), '#ff5a6a', 0.7); if (t % 3 === 0) J.parts.push({ x: e.x + rnd(-54, 54), y: y - rnd(90, 170), vx: rnd(-0.3, 0.3), vy: -1.5, t: 0, life: 28, c: t % 2 ? '#ff5a4a' : '#ffb04a', g: -0.01, sz: 3 }); }
    if (morte > 0) { // rachaduras de luz
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = claro ? 1 : 2; const p = min(1, morte / 90); for (let k = 0; k < 7; k++) { ctx.globalAlpha = claro ? max(0.25, 1 - (morte - 96) / 60) : 0.9; ctx.beginPath(); let px = x + (k - 3) * 5, py = y - 90; ctx.moveTo(px, py); const d = k * 0.9 + 0.3; for (let j = 0; j < 7 * p; j++) { px += cos(d) * 11 + sin(j * 3 + k) * 6; py += sin(d) * 12 + cos(j * 2 + k) * 5; ctx.lineTo(px, py); } ctx.stroke(); } if (!claro) for (let k = 0; k < 9; k++) { const b = k * 0.7 + morte * 0.012, l = 240 * p; ctx.globalAlpha = 0.12 * p; ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.moveTo(x, y - 90); ctx.lineTo(x + cos(b) * l, y - 90 + sin(b) * l); ctx.lineTo(x + cos(b + 0.16) * l, y - 90 + sin(b + 0.16) * l); ctx.fill(); } ctx.restore();
    }
    if (e.state === 'down' && !e.dead) estrelas(e, 178 * sc);
  }
  if (e.aneis) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const q of e.aneis) { if (q.r > 760) continue; ctx.strokeStyle = '#ff8a9a'; ctx.globalAlpha = 0.85; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, GROUND - 14, q.r, 30, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); for (const s of [-1, 1]) { shade(x + s * q.r - 8, GROUND - 56, 16, 58, '#ff8a9a00', '#ff8a9acc', true); } } ctx.restore(); }
  if (e.corda) corda(e, cam, false);
}
function maosOmote(e) {
  const cam = J.camX, claro = e.dead && e.fim > 96, flash = e.flash / 13; for (const m of e.maos) { if (m.mira) { const px = m.x - cam, tx = px + cos(m.rot) * 48 * m.s, ty = m.y - 34 + sin(m.rot) * m.s * 48, gx = m.mira[0] - cam; if (m.mira[1]) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [w, c, q] of [[16, '#ff6ad8', 0.3], [8, '#ffb0f0', 0.6], [3, '#ffffff', 1]]) { ctx.strokeStyle = c; ctx.lineWidth = w + rnd(-1, 1); ctx.globalAlpha = q; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(gx, GROUND); ctx.stroke(); } ctx.restore(); halo(gx, GROUND - 2, 34, '#ff9ae0', 0.8); } else halo(tx, ty, 10 + 26 * (1 - max(0, 46 - e.st) / 46), '#ffd0f4', 0.9); }
    mao(m, cam, { flash, quieta: e.dead, tint: claro ? 'rgba(255,226,171,.2)' : null }); }
  if (e.corda) corda(e, cam, true);
}
// a corda de luz: frente e fundo desenhados em momentos diferentes
function corda(e, cam, frente) {
  const C = e.corda, s = cos(C.a), na = sin(C.a) > 0; if (na !== frente) return; const [A, B] = e.maos, x0 = A.x - cam, x1 = B.x - cam, y0 = A.y - 26, y1 = B.y - 26, my = GROUND - 78 + s * 76, cy = 2 * my - (y0 + y1) / 2, k = 0.5 + 0.5 * s;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [w, c, a] of [[9, '#ff9ae0', 0.35], [4, '#ffd8f4', 0.8], [2, '#ffffff', 1]]) { ctx.strokeStyle = c; ctx.lineWidth = w * (0.7 + 0.5 * k); ctx.globalAlpha = a * (0.55 + 0.45 * k); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, cy, x1, y1); ctx.stroke(); } ctx.restore();
}
function rostos(e, o) {
  const Q = e.rostos, k = min(1, Q.t / 18), t = Q.t; Q.L.forEach((q, i) => { const eu = i === Q.eu, y = q.y + sin(t * 0.05 + i) * 4, x = q.x; if (q.fora) return; halo(x - J.camX, y - 24, 40, eu ? '#8fc4ff' : '#ff5a6a', 0.3 * k); spr(eu ? 'm_mask_w' : 'm_mask_r', x, y, { sc: 1.05, alpha: k, flash: eu ? o.flash : 0 }); if (!eu) return; ctx.fillStyle = '#a8d8ff'; for (const s of [-8, 8]) for (let j = 0; j < 4; j++) { const u = ((t * 1.2 + j * 14 + s) % 56 + 56) % 56 / 56; ctx.globalAlpha = k * (1 - u); ctx.fillRect(R(x - J.camX + s) - 1, R(y - 24 + u * 44), 2, 5); } ctx.globalAlpha = 1; });
}
// a assinatura muda com a forma: olhar, corda e mil rostos
const GRANDES = {
  1: { nome: 'Olhar do Véu', dica: 'Vire de costas para ela antes que os olhos abram', c: '#f0dcff', go(e) {
    const hr = heroi(), P = 108; e.atkDur = P * 2 + 20; e.atkUpdate = () => {
      const q = (e.st - 1) % P, i = (e.st - 1) / P | 0; if (i > 1) { e.olhar = 0; return; } if (q === 0) play('charge', 0.8, 1.3); if (q < 70) e.olhar = q / 70 * 0.3; if (q === 46) pop(hr.x, hr.y - 96, 'DE COSTAS!', '#f0dcff', true);
      if (q === 72) { e.olhar = 1; J.clarao(7, '#f6e8ff'); play('shot_luz', 1.3, 0.5); shake(5, 12); if (Math.sign(e.x - hr.x) === hr.face && !hr.dead && hr.state !== 'dash') { if (hr.hurt(e.T.dmg * dif() * 1.35, hr.x < e.x ? -1 : 1, 1, 0) && hr.state === 'hurt') { hr.lento = 120; pop(hr.x, hr.y - 100, 'PETRIFICADO', '#c9a8ff', true); } } else pop(hr.x, hr.y - 100, 'NÃO OLHOU', '#b8f0c8', true); } if (q > 78) e.olhar = max(0, 1 - (q - 78) / 26);
    }; } },
  2: { nome: 'Pular Corda', dica: 'Pule toda vez que o fio tocar o chão', c: '#ffc8f0', go(e) {
    const hr = heroi(), [L, Q] = edges(), n = 6, a = e.maos; e.corda = { a: PI, n: 0 }; for (const m of a) { m.livre = 0; m.n = 'punho'; } e.atkDur = 520; e.atkUpdate = () => {
      const C = e.corda; if (!C) return; vai(a[0], L + 34, GROUND - 34, 0.09); vai(a[1], Q - 34, GROUND - 34, 0.09); for (const m of a) m.rot = sin(C.a) * 0.18; if (e.st < 50) return; const v = PI * 2 / (74 - C.n * 4), a0 = C.a; C.a += v; // a corda toca o chão quando o ângulo passa por 2π
      if (Math.floor(C.a / (PI * 2)) > Math.floor(a0 / (PI * 2))) { C.n++; play('swing', 0.9, 0.8 + C.n * 0.05); burst(hr.x, GROUND - 1, '#ffd8f4', 6, 2); if (grounded(hr, 20)) foeHit(e, 0.85, 0, 1, -7); else if (!hr.dead) { pop(hr.x, hr.y - 74, ['UM', 'DOIS', 'TRÊS', 'QUATRO', 'CINCO', 'SEIS!'][C.n - 1] || '', '#ffe28a', C.n === n); hr.sp = min(100, hr.sp + 5); C.ok = (C.ok || 0) + 1; } if (C.n >= n) { const ok = C.ok >= n; e.corda = null; for (const m of a) solta(m); if (ok) { play('ok', 1); tonto(e, 130, 'ELA RIU!'); } else e.st = e.atkDur; } }
    }; } },
  3: { nome: 'Mil Rostos', dica: 'Ache o rosto que chora', c: '#ff9aa8', go(e) {
    const hr = heroi(), [L, Q] = edges(), n = 7, fim = 150, xs = Array.from({ length: n }, (_, i) => ({ x: L + (Q - L) * (i + 0.5) / n, y: GROUND - 20 - (i % 2) * 62 })); burst(e.x, e.y - 80, '#ffd0d8', 30, 6); play('shot_sombra', 1.2, 0.6); e.achou = 0; e.sumiu = 1; e.rostos = { L: xs, eu: pick([0, 1, 2, 3, 4, 5, 6].filter((i) => abs(xs[i].x - hr.x) > 60)), t: 0 }; const x0 = e.x; for (const m of e.maos) { m.livre = 0; } e.atkDur = fim + 90; const D = e.T.dmg * dif();
    e.atkUpdate = () => {
      const q = e.rostos; if (!q) return; q.t++; e.x = q.L[q.eu].x; for (const m of e.maos) vai(m, m.x, -120, 0.1); if (e.achou) { for (const r of q.L) burst(r.x, r.y - 24, '#ffffff', 12, 5); play('crit', 1.1, 1.1); J.freio(12); J.clarao(10, '#ffffff'); e.x = clamp(q.L[q.eu].x, L + 110, Q - 110); tonto(e, 170, 'VOCÊ ME ACHOU'); return; }
      if (q.t >= fim) { const i = q.t - fim, k = i / 9 | 0; if (i % 9 === 0 && k < n) { const r = q.L[k]; if (k !== q.eu) { r.fora = 1; const dx = hr.x - r.x, dy = hr.y - 26 - r.y, l = Math.hypot(dx, dy) || 1; burst(r.x, r.y - 20, '#ff9aa8', 10, 4); tiro(e, 'm_mask_r', r.x, r.y - 20, dx / l * 6.4, dy / l * 6.4, { dmg: D * 0.7, sc: 0.8, life: 90, solido: 1, w: 24, silent: 1 }); play('shot_fogo', 0.7, 0.8); } } if (i === 80) { e.rostos = null; e.sumiu = 0; e.x = x0; burst(e.x, e.y - 80, '#ffd0d8', 26, 5); for (const m of e.maos) { m.y = -80; solta(m); } } }
    }; } },
};
SIG.omote = { get nome() { return G1().nome; }, get dica() { return G1().dica; }, get c() { return G1().c; }, go: (e) => GRANDES[e.form || 1].go(e) };
const G1 = () => { const b = J.game.bossRef; return GRANDES[(b && b.type === 'omote' && b.form) || 1]; };
// ============================================================ 4. Kanehime, a Voz do Sino (topo da Torre do Véu)
// Um sino oco na ponta de uma corrente. A luta ensina uma regra só: quando ele cai, o meio é o único lugar seguro.
const OCO = 28, ABA = 78, SOM = ['#ffc85a', '#9fd8ff']; // raio do vão, raio da borda, cores da onda baixa (pule) e da alta (fique no chão)
const suave = (k) => k * k * (3 - 2 * k);
function badala(e, alta = 0, vol = 1) { if (!play(alta ? 'sinete' : 'sino', vol, alta ? 0.8 : [1, 1.04, 0.94, 0.84][e.form || 1])) play('armor', vol, alta ? 1.5 : 0.5); e.som = 16; e.vang += (e.ang > 0 ? -1 : 1) * 0.012; }
const onda = (e, x, alta, o) => e.ondas.push(Object.assign({ x, r: 22, v: 4.5 + 0.3 * (e.form || 1), alta, k: 0.7, ja: 0 }, o));
function coluna(e, x, w, espera, k) {
  hazard(x, w, espera, () => { if (e.dead) return; const hr = heroi(); addFx('v_spark2', x, GROUND, { life: 20 }).som = w; burst(x, GROUND - 6, '#ffe2a0', 6, 4); if (abs(hr.x - x) < w / 2 && !hr.dead) foeHit(e, k, 0, 2, -5); }, SOM[0]);
}
function cai(e, fim, k = 1.2, vao = OCO) {
  const hr = heroi(), d = abs(hr.x - e.x), dentro = d < vao && !hr.dead; e.y = GROUND; e.mira = null; e.esq = 1; e.ang = e.vang = 0; shake(11, 24); play('boom', 1, 0.7); badala(e); J.freio(4);
  for (const s of [-1, 1]) burst(e.x + s * 56, GROUND - 4, '#ffce8a', 16, 5); anel(e.x, GROUND - 30, 130, '#ffd27c', 22, 4); later(10, () => { if (!e.dead) onda(e, e.x, 0, { r: 50 }); });
  if (dentro) hr.inv = max(hr.inv || 0, 24); else if (d < ABA && grounded(hr, 90)) foeHit(e, k, hr.x < e.x ? -1 : 1, 9, -6);
  if (fim) { tonto(e, dentro ? 175 : 90, dentro ? 'DENTRO DO SINO: BATA!' : 'PRESA NO CHÃO: BATA!'); e.dentro = dentro ? 1 : 0; }
}
const SINO = {
  // ondas baixas e altas, cada uma com a sua cor, a sua seta e a sua nota
  badalada(e) {
    const f = e.form || 1, n = 2 + f, P = [0, 44, 38, 31][f], S = []; for (let i = 0; i < n; i++) S.push(i && Math.random() < 0.5 && !(S[i - 1] && S[i - 2]) ? 1 : 0); if (!S.includes(1)) S[n - 1] = 1;
    e.atkDur = 14 + n * P; e.pre = 1;
    e.atkUpdate = () => { const q = e.st - 14, i = q / P; if (q >= 0 && q % P === 0 && i < n) { badala(e, S[i]); onda(e, e.x, S[i]); shake(S[i] ? 2 : 5, 9); anel(e.x, e.y - 70, 96, SOM[S[i]], 20); e.boca = 16; e.pre = i + 1 < n ? S[i + 1] + 1 : 0; } };
  },
  // sobe pela corrente, mira e despenca: a borda esmaga, o meio é oco
  queda(e) {
    const n = e.form || 1, P = 94, G = J.game; let x = e.x, lado = 0; e.atkDur = n * P + 4;
    e.atkUpdate = () => {
      const hr = heroi(), k = (e.st - 1) / P | 0, q = (e.st - 1) % P; if (k >= n) return;
      if (q === 0) { play('dash', 0.7, 0.5); e.y1 = e.y; lado = pick([-1, 1]) * rnd(40, 58); if (hr.x < G.minX + 130) lado = abs(lado); if (hr.x > G.maxX - 130) lado = -abs(lado); }
      if (q < 22) { e.y = e.y1 - (q / 21) ** 2 * (e.y1 + 60); return; }
      if (q < 67) { if (q === 22) x = hr.x + lado * 2.4; if (q < 46) x += clamp(hr.x + lado - x, -6, 6); e.x = x = clamp(x, G.minX + 86, G.maxX - 86); e.y = -60; e.mira = { x, k: (q - 22) / 45, trava: q >= 46 }; if (q === 46) play('spark', 0.8, 0.7); return; }
      if (q < 75) e.y = -60 + (GROUND + 60) * ((q - 66) / 9) ** 2; else if (q === 75) cai(e, k === n - 1);
    };
  },
  // vira um pêndulo: baixo no meio, alto nas pontas
  pendulo(e) {
    const f = e.form || 1, n = 2 + f, P = [0, 58, 51, 45][f], hr = heroi(), G = J.game, px = clamp(hr.x, G.minX + 170, G.maxX - 170), Y = -46, C = GROUND - 6 - Y, A = 0.66, s = e.x < px ? -1 : 1, M = 42, x0 = e.x, y0 = e.y; let ja = -1, toque = -1;
    const em = (a) => [px + sin(a) * C, Y + cos(a) * C]; e.atkDur = M + n * P + 4; play('charge', 0.6, 0.8); warn({ kind: 'rota', path: (u) => { const [x, y] = em(s * A * (1 - 2 * u)); return [x, y - 40]; }, life: M + 16, c: SOM[0] });
    e.atkUpdate = () => {
      e.preso = 1; if (e.st <= M) { const k = suave(e.st / M), [x, y] = em(s * A); e.x = x0 + (x - x0) * k; e.y = y0 + (y - y0) * k; e.ang = s * A * k; return; }
      const q = min(n, (e.st - M) / P), i = min(n - 1, q | 0), a = s * A * cos(q * PI), vai = i % 2 ? s : -s; [e.x, e.y] = em(a); e.ang = a; e.vang = 0; if (q >= n) return;
      if (toque !== i && q - i > 0.47) { toque = i; badala(e, 0, 0.8); shake(5, 9); for (let j = 0; j < 3; j++) burst(e.x + (j - 1) * 30, GROUND - 3, j % 2 ? '#fff0b0' : '#ffb04a', 7, 5); }
      const mx = e.x - sin(a) * 54, my = e.y - cos(a) * 54, b = hr.box(), cx = clamp(mx, b[0], b[0] + b[2]), cy = clamp(my, b[1], b[1] + b[3]); if (ja !== i && Math.hypot(cx - mx, cy - my) < 54) { ja = i; foeHit(e, 1.05, vai, 9, -6); }
      if (e.st % 3 === 0) J.parts.push({ x: e.x + rnd(-30, 30), y: e.y - rnd(0, 20), vx: vai * -1.5, vy: rnd(-1, 0.5), t: 0, life: 20, c: e.st % 2 ? '#ffd27c' : '#8a6a3a', g: 0.06, sz: 2 });
    };
  },
  // sinetes na linha vermelha: calar todos antes do toque deixa o sino grande sem voz
  sinos(e) {
    const f = e.form || 1, n = 1 + f, T0 = 190 - f * 10, [L, Q] = edges(), hr = heroi(), D = min((Q - L - 60) / n, 128), c = clamp(hr.x, L + 30 + D * n / 2, Q - 30 - D * n / 2); e.calada = 0; e.atkDur = T0 + 26;
    e.sinetes = Array.from({ length: n }, (_, i) => ({ x: c + D * (i - (n - 1) / 2) + rnd(-12, 12), y: -30, yf: GROUND - (i % 2 ? 96 : 40), t: -i * 6, v: 1, vy: -3, rot: 0 })); callout('Cale os sinetes', 'Antes que toquem juntos', '#ff8a8a');
    e.atkUpdate = () => {
      for (const s of e.sinetes) { s.t++; if (s.v) s.y = s.t < 0 ? -30 : s.t < 24 ? -30 + (s.yf + 30) * suave(s.t / 24) : s.yf + sin(s.t * 0.08) * 2; else { s.vy += 0.4; s.y += s.vy; s.rot += 0.22; } }
      if (e.calada && ++e.calada > 12) { e.calada = 0; e.sinetes = []; badala(e, 1); tonto(e, 150, 'SILÊNCIO: BATA AGORA!'); return; }
      if (f > 2 && e.st % 60 === 40 && e.st < T0 - 20) { badala(e, 0, 0.7); onda(e, e.x, 0); }
      if (e.st === T0) { for (const s of e.sinetes) if (s.v) { s.v = 0; anel(s.x, s.y, 92, '#ff6a6a', 22, 5); anel(s.x, s.y, 60, '#ffffff', 16); burst(s.x, s.y, '#ff9a8a', 14, 5); if (Math.hypot(hr.x - s.x, hr.y - 28 - s.y) < 88) foeHit(e, 0.9, hr.x < s.x ? -1 : 1, 6, -5); } badala(e, 1, 1.2); shake(6, 14); e.boca = 20; }
    };
  },
  // colunas de som alternadas, no compasso
  voz(e) {
    const f = e.form || 1, n = 3 + f, P = [0, 48, 43, 37][f], [L, Q] = edges(), C = 60, s0 = pick([0, 1]); e.atkDur = 8 + n * P + 30;
    e.atkUpdate = () => { const q = e.st - 8; e.boca = 8; if (q >= 0 && q % P === 0 && q / P < n) { play('sinete', 0.6, 0.55 + 0.07 * (q / P)); for (let i = (q / P + s0) % 2; L + C * i < Q; i += 2) coluna(e, L + C * (i + 0.5), C - 8, P, 0.75); } if (q > 0 && q % P === 0 && q / P <= n) { badala(e, 0, 0.5); shake(3, 6); } };
  },
};
const IRMA = { queda: 'badalada', badalada: 'pendulo', pendulo: 'queda', sinos: 'voz', voz: 'sinos' };
ETYPES.sineira = {
  s: 'b_sino1', sc: 1.1, bw: 112, hp: 3300, spd: 1.1, dmg: 24, range: 700, ranged: 900, wind: 26, cd: 46, score: 26000, gold: 360, armor: 6, fly: 1, boss: 'Kanehime, a Voz do Sino', golpes: SINO, semPulso: 1,
  fala: () => { const b = J.game.bossRef; return b && b.dead ? { b: 'b_kane', nome: 'Kane', c: '#cfe0ff', side: 1, reto: 1 } : { b: 'b_sino1', nome: 'Kanehime', c: '#ffd27c', side: 1, reto: 1 }; },
  nasce(e) { e.baseY = GROUND - 22; e.y = -30; e.ang = 0.12; e.vang = 0; e.ondas = []; e.sinetes = []; e.lado = 1; e.esq = e.som = e.boca = e.pre = 0; },
  cinema(e, t, C) { // desce presa à corrente e o tranco faz o sino falar
    const k = C.pulou ? 1 : clamp((t - 8) / (C.rugido - 8), 0, 1), q = t - C.rugido; e.y = -30 + (e.baseY + 30) * k * k + (q > 0 && q < 24 ? -10 * abs(sin(q * 0.26)) * (1 - q / 24) : 0); e.vang = (e.vang - e.ang * 0.012) * 0.97; e.ang += e.vang; if (e.som > 0) e.som--; if (q === 0 && !C.pulou) { badala(e, 0, 0.8); e.vang += 0.02; } },
  escolhe: (e) => { const m = sorte([, { badalada: 4, queda: 3, pendulo: 3 }, { badalada: 3, queda: 3, pendulo: 2, sinos: 3, voz: 3 }, { badalada: 3, queda: 2, pendulo: 3, sinos: 2, voz: 3 }][e.form || 1]); return (e.ult = m === e.ult ? IRMA[m] : m); },
  anda(e, hr) { if (e.t % 240 === 0) e.lado *= -1; const [L, Q] = edges(), alvo = clamp(hr.x + e.lado * 130, L + 90, Q - 90), v = clamp((alvo - e.x) * 0.02, -1.6, 1.6); e.x += v; e.vang -= v * 0.0006; },
  vive(e, hr) {
    if (!e.preso) { e.vang = (e.vang - e.ang * 0.012) * 0.965; e.ang += e.vang; } if (e.som > 0) e.som--; if (e.boca > 0) e.boca--; if (e.esq > 0) e.esq = max(0, e.esq - 0.08);
    if (e.state === 'walk' || e.state === 'wind' || e.change > 0) e.y += (e.baseY + sin(e.t * 0.035) * 4 - e.y) * 0.1; if (e.state === 'down') e.y += (GROUND - e.y) * 0.3; else e.dentro = 0;
    for (const o of e.ondas) { const r0 = o.r, d = abs(hr.x - o.x); o.r += o.v; if (!o.ja && d > r0 - 5 && d <= o.r + 5 && !hr.dead && (o.alta ? hr.y < GROUND - 10 : hr.y > GROUND - 26)) { o.ja = 1; foeHit(e, o.k, hr.x < o.x ? -1 : 1, 6, -4); } } e.ondas = e.ondas.filter((o) => o.r < 540);
  },
  caixas(e) { const L = e.sinetes.filter((s) => s.v && s.t > 14).map((s) => Object.assign([s.x - 17, s.y - 26, 34, 44], { s })), q = 78 * e.sc; L.push([e.x - sin(e.ang) * q - 46, e.y - cos(e.ang) * q - 66, 92, 136]); return L; },
  bateu(e, h) { const s = e.toque && e.toque.s; if (!s || !s.v) { e.vang += (h.x < e.x ? 1 : -1) * 0.003; return; } s.v = 0; play('sinete', 1, 1.25); burst(s.x, s.y, '#ffe2a0', 12, 4); pop(s.x, s.y - 26, 'TLIM', '#ffe2a0', true); if (e.sinetes.every((q) => !q.v)) e.calada = 1; },
  larga(e) { e.mira = null; e.sinetes = []; e.horas = null; e.preso = 0; e.pre = 0; e.dentro = 0; },
  muda(e, f) { ETYPES.sineira.larga(e); J.clarao(14, '#ffffff'); badala(e); play('boom', 1, 0.8); shake(9, 26); zoomTo(0.7); for (let i = 0; i < 34; i++) J.parts.push({ x: e.x + rnd(-44, 44), y: e.y - rnd(20, 150), vx: rnd(-5, 5), vy: rnd(-6, 0), t: 0, life: 50, c: ['#ffe6a4', '#a0682e', '#54a088', '#e8fbff'][i % 4], g: 0.2, sz: 2 + i % 3 }); },
  morto(e) { // o bronze racha, parte ao meio, e quem estava dentro sai
    const G = J.game; if (!e.fim) { e.fim = 0; ETYPES.sineira.larga(e); e.ondas = []; e.x = clamp(e.x, G.minX + 130, G.maxX - 130); G.waveDelay = max(G.waveDelay || 0, 250); } const t = ++e.fim; e.vx = 0; e.fade = 1; e.ang *= 0.9; if (e.som > 0) e.som--; e.y += (GROUND - e.y) * 0.12;
    if (t < 96 && t % 13 === 1) { badala(e, 0, 0.45); shake(3, 8); burst(e.x + rnd(-46, 46), e.y - rnd(20, 150), '#e8fbff', 9, 4); }
    if (t === 96) { e.y = GROUND; J.clarao(26, '#fff8e8'); play('ult', 0.9, 0.8); badala(e); shake(10, 28); anel(e.x, GROUND - 80, 230, '#ffe2ab', 40, 6); burst(e.x, GROUND - 80, '#ffffff', 40, 7); }
    if (t >= 130 && t < 226 && (t - 130) % 16 === 0) play('sinete', 0.55, [0.75, 0.84, 1, 1.12, 1.26, 1.5][(t - 130) / 16]);
  },
  desenha: desenhaSino, porCima: frenteSino,
};
FORMAS.sineira = ['O Despertar', '#8fd8ff', 6, 'Meia-noite sem Fim'];
SIG.sineira = { nome: 'As Doze Badaladas', dica: 'Fuja de onze. Na última, fique embaixo do sino', c: '#ffe2ab', go(e) {
  const G = J.game, [L, Q] = edges(), cx = clamp((L + Q) / 2, G.minX + 110, G.maxX - 110), x0 = e.x, y0 = e.y, C = 58, T = [66]; for (let i = 1; i < 11; i++) T.push(T[i - 1] + max(17, 28 - i)); const oit = T[10] + 14, fim = oit + 118; e.atkDur = fim + 6; e.horas = 0;
  e.atkUpdate = () => {
    const t = e.st, hr = heroi(); if (t <= 34) { const k = suave(t / 34); e.x = x0 + (cx - x0) * k; e.y = y0 + (GROUND - 84 - y0) * k; return; }
    for (let i = 0; i < 11; i++) { if (t === T[i] - 28) for (let c = i % 3; L + C * c < Q; c += 3) coluna(e, L + C * (c + 0.5), C - 8, 28, 0.7); if (t === T[i]) { e.horas = i + 1; badala(e, 0, 0.5 + i * 0.04); shake(2, 5); e.boca = 12; } }
    if (t === oit) { callout('A décima segunda!', 'Fique embaixo do sino', '#7dffb0'); warn({ x: cx - OCO - 8, y: GROUND - 120, w: OCO * 2 + 16, h: 120, life: fim - t, c: '#7dffb0', safe: 1 }); play('charge', 0.8, 0.6); for (let x = cx + 70; x < Q + 26; x += 52) hazard(x, 48, fim - t, () => {}, '#ff6a4a'); for (let x = cx - 70; x > L - 26; x -= 52) hazard(x, 48, fim - t, () => {}, '#ff6a4a'); }
    if (t > oit) { const q = t - oit; e.y = t > fim - 10 ? -70 + (GROUND + 70) * ((t - fim + 10) / 10) ** 2 : GROUND - 84 - suave(min(1, q / 44)) * (GROUND - 14); }
    if (t === fim) { e.horas = 12; const fora = abs(hr.x - cx) > OCO + 9; for (let x = cx + 70; x < Q + 26; x += 52) addFx('v_spark2', x, GROUND, { life: 26 }).som = 48; for (let x = cx - 70; x > L - 26; x -= 52) addFx('v_spark2', x, GROUND, { life: 26 }).som = 48; J.clarao(9, '#ffe2ab'); zoomTo(0.7); if (fora) foeHit(e, 1.5, hr.x < cx ? -1 : 1, 9, -7); cai(e, 1, 0, OCO + 9); }
  };
} };
function corrente(x, y, a) { // elos da alça até o teto, seguindo a inclinação do sino
  const n = min(34, Math.ceil((y + 16) / (cos(a) * 11))); for (let i = 0; i < n; i++) { const d = i * 11 + 4; ctx.save(); ctx.translate(R(x - sin(a) * d), R(y - cos(a) * d)); ctx.rotate(-a);
    if (i % 2) { ctx.fillStyle = '#0c0616'; ctx.fillRect(-3, -8, 6, 16); ctx.fillStyle = '#7484a4'; ctx.fillRect(-2, -7, 4, 14); ctx.fillStyle = '#d4deee'; ctx.fillRect(-1, -6, 1, 11); }
    else for (const [w, c] of [[6, '#0c0616'], [3, '#5a6684']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(0, 0, 5, 7, 0, 0, 7); ctx.stroke(); } ctx.restore(); }
}
function corpoSino(e, o, alpha) {
  const f = e.dead ? 3 : e.form || 1, sc = e.sc, a = e.ang, t = e.anim, down = e.state === 'down' && !e.dead, treme = e.change > 0 || (e.dead && e.fim < 96) ? 3 : e.som > 4 ? e.som * 0.12 : 0, x = e.x + (o.ox || 0) + rnd(-treme, treme);
  peca('b_sino' + f, x, e.y, { sc, pivo: 0, rot: -a + (down ? 0.025 * sin(t * 0.16) : 0), sx: 1 + 0.12 * e.esq, sy: 1 - 0.14 * e.esq, flash: e.change > 30 ? 0.9 : o.flash, alpha, tint: e.freeze > 0 ? o.tint : null });
  const p = (h) => [x - J.camX - sin(a) * h * sc, e.y - cos(a) * h * sc], [bx, by] = p(f > 2 ? 48 : 46); if (e.boca > 0 && f > 1) halo(bx, by, 34 + 8 * sin(t * 0.7), '#bfe8ff', 0.7 * min(1, e.boca / 6)); if (f > 1) { const [ox, oy] = p(f > 2 ? 60 : 63); halo(ox, oy, 46, f > 2 ? '#b0a0ff' : '#8fd0ff', 0.26 + 0.1 * sin(t * 0.1)); }
  if (f > 2 && !e.dead && t % 5 === 0) J.parts.push({ x: e.x + rnd(-46, 46), y: e.y - rnd(10, 140), vx: rnd(-0.3, 0.3), vy: -1, t: 0, life: 28, c: t % 2 ? '#bfe8ff' : '#ffe6a4', g: -0.01, sz: 2 });
}
function metade(e, s, th, a) { const m = META.b_sino4, sc = e.sc, w = m[2] * sc / 2, h = m[3] * sc; ctx.save(); ctx.translate(R(e.x - J.camX + s * w * 0.86), GROUND); ctx.rotate(s * th); ctx.translate(-s * w * 0.86, 0); ctx.beginPath(); ctx.rect(s < 0 ? -w - 3 : 0, -h - 3, w + 3, h + 6); ctx.clip(); spr('b_sino4', 0, 0, { screen: 1, sc, alpha: a }); ctx.restore(); }
function desenhaSino(e, o) {
  const sc = e.sc, x = e.x - J.camX, t = e.anim, m = e.dead ? e.fim || 0 : 0, f = e.form || 1; e.o = o;
  if (m > 96) { // as duas metades tombam e ela aparece no meio
    const k = min(1, (m - 96) / 34), a = clamp((260 - m) / 50, 0, 1), th = k * k * 1.42 - (m > 130 && m < 142 ? 0.06 * sin((m - 130) / 12 * PI) : 0); if (m === 131) { shake(6, 12); play('boom', 0.7, 0.9); } if (a > 0) for (const s of [-1, 1]) metade(e, s, th, a);
    const y = GROUND - 4 - 24 * suave(min(1, (m - 96) / 90)) + sin(m * 0.05) * 3; halo(x, y - 44, 120, '#cfe0ff', 0.5); halo(x, y - 40, 60, '#ffe2ab', 0.35); spr('b_kane', x, y, { screen: 1, sc: 1.1, alpha: min(1, (m - 96) / 20) }); if (m % 6 === 0) J.parts.push({ x: e.x + rnd(-40, 40), y: y - rnd(0, 90), vx: rnd(-0.2, 0.2), vy: -0.8, t: 0, life: 44, c: m % 4 ? '#ffe6a4' : '#e8f0ff', g: -0.005, sz: 2 }); return;
  }
  if (e.horas != null) for (let i = 0; i < 12; i++) { // doze chamas em volta dela: uma acende a cada batida
    const b = -PI / 2 + (i + 1) * PI / 6, px = x + cos(b) * 122, py = clamp(e.y, 120, GROUND) - 78 * sc + sin(b) * 112, on = i < e.horas; halo(px, py, on ? 26 : 12, on ? '#ffb04a' : '#5a5aa0', on ? 0.7 : 0.35); ctx.fillStyle = on ? '#ffe08a' : '#6a6ab0'; const h = on ? 9 + 2 * sin(t * 0.4 + i) : 5; ctx.beginPath(); ctx.moveTo(px, py - h); ctx.quadraticCurveTo(px + 6, py + 1, px, py + 5); ctx.quadraticCurveTo(px - 6, py + 1, px, py - h); ctx.fill(); }
  corrente(x + (o.ox || 0) - sin(e.ang) * 149 * sc, e.y - cos(e.ang) * 149 * sc, e.ang);
  halo(x - sin(e.ang) * 80 * sc, e.y - cos(e.ang) * 80 * sc, 128, e.pre ? SOM[e.pre - 1] : ['', '#ffd27c', '#8fd8ff', '#b8a0ff'][f], (e.pre ? 0.4 : 0.2) + 0.02 * e.som);
  if (m) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#e8fbff'; for (let i = 0; i < 9; i++) { const b = i * 0.7 + m * 0.012, l = 60 + 180 * m / 96; ctx.globalAlpha = 0.16 * m / 96; ctx.beginPath(); ctx.moveTo(x, e.y - 80); ctx.lineTo(x + cos(b) * l, e.y - 80 + sin(b) * l); ctx.lineTo(x + cos(b + 0.12) * l, e.y - 80 + sin(b + 0.12) * l); ctx.fill(); } ctx.restore(); }
  if (!e.dentro) corpoSino(e, o, o.alpha); if (e.state === 'down' && !e.dead && !e.dentro) estrelas(e, 170 * sc);
}
function frenteSino(e) {
  if (e.dead) return; const cam = J.camX, t = e.anim; if (e.dentro) { corpoSino(e, e.o || {}, 0.62); halo(e.x - cam, GROUND - 40, 80, '#7dffb0', 0.25 + 0.1 * sin(t * 0.2)); estrelas(e, 170 * e.sc); }
  if (e.mira) { // sombra da queda: vermelho na borda, verde no vão
    const { x, k, trava } = e.mira, X = x - cam, el = (r, h) => { ctx.beginPath(); ctx.ellipse(X, GROUND + 1, r, h, 0, 0, 7); }; ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#05030c'; el(ABA * (0.5 + 0.5 * k), 11); ctx.fill(); ctx.globalAlpha = trava ? ((t >> 1) % 2 ? 1 : 0.5) : 0.85; ctx.strokeStyle = trava ? '#ff4a4a' : '#ffb04a'; ctx.lineWidth = 3; el(ABA, 12); ctx.stroke();
    ctx.globalAlpha = 0.16 + 0.12 * k; ctx.fillStyle = trava ? '#ff4a4a' : '#ffb04a'; ctx.fillRect(R(X - ABA), 0, ABA - OCO, GROUND); ctx.fillRect(R(X + OCO), 0, ABA - OCO, GROUND); ctx.globalAlpha = 0.5; ctx.fillStyle = '#7dffb0'; el(OCO, 5); ctx.fill(); ctx.restore(); J.seta(X, GROUND - 76 + sin(t * 0.25) * 4, 2, 1, '#7dffb0', 2);
  }
  for (const s of e.sinetes) { if (s.t < 0) continue; const X = R(s.x - cam), q = e.st > 130 && s.v ? sin(t * 0.9) * 0.3 : sin(s.t * 0.08) * 0.1; if (s.v) { ctx.fillStyle = '#c8283c'; ctx.fillRect(X - 1, 0, 2, max(0, R(s.y - 16))); halo(X, s.y, 26, '#ff6a6a', e.st > 130 ? 0.6 : 0.3); } ctx.save(); ctx.translate(X, R(s.y - 16)); ctx.rotate(s.v ? q : s.rot); spr('b_sinete', 0, 34, { screen: 1, sc: 1.1, alpha: s.v ? 1 : 0.8 }); ctx.restore(); }
  for (const o of e.ondas) for (const s of [-1, 1]) { // crista da onda, com a seta do que fazer
    const X = o.x + s * o.r - cam; if (X < -30 || X > J.W + 30) continue; const a = min(1, (540 - o.r) / 120), y0 = o.alta ? GROUND - 132 : GROUND - 34, h = o.alta ? 66 : 36, c = SOM[o.alta]; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 3; i >= 0; i--) { const x = X - s * i * 6; ctx.globalAlpha = a * [1, 0.6, 0.35, 0.18][i]; ctx.fillStyle = i ? c : '#ffffff'; ctx.beginPath(); ctx.moveTo(x - s * 6, y0); ctx.quadraticCurveTo(x + s * 13, y0 + h * 0.5, x - s * 6, y0 + h); ctx.quadraticCurveTo(x + s * 3, y0 + h * 0.5, x - s * 6, y0); ctx.fill(); } ctx.restore(); if (!o.ja) J.seta(X, o.alta ? GROUND - 54 : GROUND - 48, o.alta ? 2 : 0, a, c, 1); }
}
// fx próprios (chamado por drawFx quando o efeito tem um destes campos)
function efeito(f, k) {
  if (f.vidro) { const [d, st, i, cor] = f.vidro; figura(d, st, i, f.x - J.camX, f.y, { cor, face: f.flip ? -1 : 1, alpha: 0.4 * (1 - k) }); return true; }
  if (f.mao) { mao({ n: f.mao[0], l: f.mao[1], rot: f.mao[2], x: f.x, y: f.y }, J.camX, { alpha: 0.35 * (1 - k), tint: 'rgba(200,140,255,.7)', quieta: 1 }); return true; }
  if (f.gota) { const x = R(f.x - J.camX), y = R(f.y); halo(x, y, 20, '#8fc4ff', 0.5); ctx.fillStyle = '#6aa8f0'; ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.quadraticCurveTo(x + 9, y + 2, x, y + 7); ctx.quadraticCurveTo(x - 9, y + 2, x, y - 16); ctx.fill(); ctx.fillStyle = '#e8f6ff'; ctx.fillRect(x - 3, y - 3, 2, 5); return true; }
  if (f.som) { const x = R(f.x - J.camX), w = f.som * (1 - k * k * 0.7); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [m, c, a] of [[1, '#8a4a14', 0.6], [0.62, '#ffb84a', 0.6], [0.26, '#fff4c8', 1]]) { ctx.fillStyle = c; ctx.globalAlpha = a * (1 - k); ctx.fillRect(R(x - w * m / 2), 0, R(w * m), GROUND); } ctx.strokeStyle = '#fff4c8'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.globalAlpha = 0.7 * (1 - k); ctx.beginPath(); ctx.ellipse(x, GROUND - ((i * 56 + k * 120) % 330), w * 0.6, 5, 0, 0, 7); ctx.stroke(); } ctx.restore(); return true; }
  return false;
}
return { efeito, figura, vidro, tonto, lava };
};
