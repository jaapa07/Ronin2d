/* Ronin do Véu — cinema: entrada dos chefes, golpe final, abertura de fase, avisos pintados a pincel e o placar da fase.
   Na entrada a luta espera (qualquer botão pula); no golpe final ela segue em câmera lenta.
   Carrega antes de game.js; recebe a ponte J. */
window.RoninCinema = (J) => {
const { ctx, H, GROUND, ETYPES, ELEM, META, clamp, rnd, play, sfx, burst, addFx, halo, text, title, card, bar, shake } = J;
const R = Math.round, abs = Math.abs, sen = Math.sin, suave = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, vai = (a, b, k) => a + (b - a) * k;

// mesma ordem de tools/kanji.py; casas de 72x72, seis por linha
const KANJI = '浪影鬼岩将骸魔龍翼蛟鏡炉面鐘灯門桜寺墓月湖雪火宮塔闘道勝敗';
// chefe: [ideograma, nome, título, frase]
const APRES = {
  ronin_boss: ['浪', 'Kagero', 'o Ronin Errante', 'Trinta anos de ronda. Nenhum obrigado.'],
  shadow: ['影', 'Umbra', 'a Sombra Faminta', 'O que sobra quando uma luz se apaga.'],
  ogre: ['鬼', 'Gorramu', 'o Ogro do Véu', 'Quem pisa na raiz, paga.'],
  golem_boss: ['岩', 'Colosso', 'a Pedra Ancestral', 'Mil anos de silêncio, quebrados hoje.'],
  shogun: ['将', 'Kurogane', 'o Shogun sem Derrota', 'Morreu dormindo, e isso ele não perdoou.'],
  lich: ['骸', 'Lich', 'o Escrivão dos Mortos', 'Anota os nomes antes da hora.'],
  demon_boss: ['魔', 'Asmor', 'o Demônio Alado', 'Chega antes do próprio trovão.'],
  dragon_boss: ['龍', 'Dragão Lunar', 'o Sono da Lua', 'Cada corte no Véu é um corte nele.'],
  wyvern_boss: ['翼', 'Wyvern Escarlate', 'a Fome dos Céus', 'Onde ela pousa, a terra demora a esfriar.'],
  serpent: ['蛟', 'Mizuchi', 'a Serpente do Lago', 'Nunca tinha visto as próprias escamas.'],
  reflexo: ['鏡', 'O Seu Reflexo', 'quem sempre chegou junto', 'Hoje é ele quem começa.'],
  daruma: ['炉', 'Tetsudaruma', 'a Fornalha Viva', 'Um olho. Uma promessa. Mil anos de martelo.'],
  omote: ['面', 'Omote', 'o Rosto do Véu', 'Deu o próprio rosto para fechar o último ponto.'],
  sineira: ['鐘', 'Kanehime', 'a Voz do Sino', 'Conta as batidas da noite. Faltam doze.'],
};
const FASES = { 1: '灯', 2: '門', 3: '桜', 4: '寺', 5: '墓', 6: '月', 7: '湖', 8: '雪', 9: '火', 10: '宮', 97: '道', 98: '塔', 99: '闘' };

// ------------------------------------------------------------ pincel
const guarda = new Map(), lembra = (k, faz) => { let c = guarda.get(k); if (c) return c; if (guarda.size > 40) guarda.delete(guarda.keys().next().value); c = faz(); guarda.set(k, c); return c; };
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, R(w)); c.height = Math.max(1, R(h)); return c; };
// uma pincelada: cada linha é um grupo de cerdas, que começa e acaba num ponto diferente e falha no fim, quando a tinta seca
const pincelada = (w, h, cor, sem) => lembra(['p', w, h, cor, sem].join(), () => {
  const c = tela(w, h), g = c.getContext('2d'); let s = sem * 7919 + 101; const q = () => (s = (s * 9301 + 49297) % 233280) / 233280; g.fillStyle = cor; let da = 0, db = 0;
  for (let y = 0; y < h; y++) {
    const u = abs((y + 0.5) / h - 0.5) * 2, borda = Math.pow(u, 4); if (y % 2 === 0) { da = q(); db = q(); }
    const a = 2 + da * 7 + borda * (6 + q() * w * 0.1), b = w - 3 - db * w * 0.07 - borda * (4 + q() * w * 0.16); if (b <= a) continue; g.fillRect(R(a), y, R(b - a), 1);
    for (let i = 0; i < 3 + borda * 5; i++) { const x = w * (0.5 + 0.5 * Math.sqrt(q())), l = 2 + q() * w * 0.06; if (q() < 0.35 + borda * 0.5) g.clearRect(R(x), y, R(l), 1); }
  }
  return c;
});
// desenha a pincelada em tamanho dobrado, abrindo da esquerda (ou da direita) para a outra ponta
function faixa(x, y, w, h, cor, k = 1, sem = 1, espelho) {
  const im = pincelada(Math.ceil(w / 2 / 20) * 20, R(h / 2), cor, sem); if (k <= 0) return;
  ctx.save(); if (espelho) { ctx.translate(2 * x + w, 0); ctx.scale(-1, 1); }
  if (k < 1) { const f = x + (w + 40) * k; ctx.beginPath(); ctx.moveTo(x - 2, y - 2); for (let i = 0; i <= 8; i++) ctx.lineTo(f - ((i * 37 + sem * 11) % 34), y - 2 + (h + 4) * i / 8); ctx.lineTo(x - 2, y + h + 2); ctx.clip(); } // a frente da pincelada avança desfiada
  ctx.drawImage(im, R(x), R(y), w, h); ctx.restore();
}
function kanji(c, x, y, sz, cor, a = 1) {
  const i = KANJI.indexOf(c), F = J.IMG.kanji; if (i < 0 || !F || a <= 0) return;
  const im = lembra('k' + c + cor, () => { const q = tela(72, 72), g = q.getContext('2d'); g.drawImage(F, -(i % 6) * 72, -Math.floor(i / 6) * 72); g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, 72, 72); return q; });
  ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(im, R(x - sz / 2), R(y - sz / 2), R(sz), R(sz)); ctx.restore();
}
const GEO = (s) => 'bold ' + s + 'px Georgia, "Times New Roman", serif';
const cabe = (t, s, w) => { ctx.font = GEO(s); return Math.min(s, s * w / Math.max(1, ctx.measureText(t).width)); };
// letra por letra, cada uma cai no lugar
function letreiro(t, x, y, s, cor, k, al = 'left', sombra = '#3a0d1c') {
  ctx.save(); ctx.font = GEO(s); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round'; let px = al === 'center' ? x - ctx.measureText(t).width / 2 : x; const a0 = ctx.globalAlpha;
  [...t].forEach((l, i) => { const q = clamp(k - i * 1.5, 0, 9) / 9; if (q > 0) { const yy = y - (1 - q) * (1 - q) * 14; ctx.globalAlpha = a0 * q; ctx.strokeStyle = '#0a0614'; ctx.lineWidth = Math.max(2.5, s / 8); ctx.strokeText(l, px, yy); ctx.fillStyle = sombra; ctx.fillText(l, px, yy + Math.max(1.5, s / 14)); ctx.fillStyle = cor; ctx.fillText(l, px, yy); } px += ctx.measureText(l).width; });
  ctx.restore();
}

// ------------------------------------------------------------ cenas
let cena = null;
const ligado = () => !window.__manual || window.__cinema; // nos testes a luta não para, a não ser que o teste peça
const TECLAS = ['atk', 'jump', 'sp', 'ult', 'dash', 'tag', 'tech', 'ok', 'tap', 'tapC'];
const ROUCO = { ronin_boss: 1.5, shadow: 0.8, reflexo: 1.9, omote: 1.7, sineira: 0.62, serpent: 1.25, lich: 0.7, wyvern_boss: 1.45, ogre: 0.85, golem_boss: 0.6, daruma: 0.75 }; // o mesmo rugido, mais grosso ou mais fino
const altura = (b) => (b.sc || 1) * ((META[b.T.s] || [0, 0, 0, 90])[3]);

function entra(b) {
  const g = J.game; if (!ligado() || g.hero.dead) return false;
  const vi = ((J.save.journey || {}).bosses || []).includes(b.type); // quem já venceu este chefe vê a versão curta
  cena = { k: 'entra', b, g, A: APRES[b.type] || [null, b.T.boss, '', ''], t: 0, q: 0, sai: vi ? 96 : 158, rugido: vi ? 26 : 40, cam0: J.camX, pan0: J.pan, lado: b.x >= g.hero.x ? 1 : -1 };
  play('pincel', 0.7, 0.6); return true;
}
function fim(b) {
  if (!ligado()) return; const g = J.game, c = b.T.caster || '#ffd27c', alto = Math.min(130, altura(b));
  const proprio = !!b.T.morto; cena = { k: 'fim', b, g, t: 0, q: 0, x: b.x, y: Math.min(b.y, GROUND) - alto * 0.45, c, dura: proprio ? 172 : 104 };
  J.lento(proprio ? 40 : 76); g.hero.inv = Math.max(g.hero.inv, cena.dura + 26);
  if (proprio) return; // Tetsudaruma, Omote e Kanehime têm o próprio desfecho: aqui só a câmera e a luz
  const larg = clamp(alto * 0.5, 24, 60), C = cena;
  for (let i = 0; i < 7; i++) J.later(14 + i * 8, () => { if (J.game !== g) return; const x = b.x + rnd(-larg, larg), y = Math.min(b.y, GROUND) - rnd(8, alto * 0.9); burst(x, y, i % 2 ? '#fff2c0' : '#ff9a4a', 9, 3.4); addFx('v_burst_f', x, y, { sc: 0.35 + rnd(0, 0.25), life: 14 }); play('boom', 0.35 + i * 0.05, 1.35 - i * 0.07); shake(2 + i * 0.4, 6); });
  J.later(74, () => { if (J.game !== g) return; C.estouro = C.t; const x = b.x, y = C.y; J.clarao(12, '#fff2c0'); shake(8, 22); play('ult', 0.9, 0.8); play('boom', 1, 0.7); burst(x, y, '#ffffff', 30, 6); burst(x, y, '#ffd24a', 26, 5); addFx('v_ring_r', x, y, { sc: 1.5, life: 30, grow: 1.6 }); addFx('v_burst_b', x, y, { sc: 1.1, life: 20 }); });
}
const solta = () => { cena = null; };

// avança a cena; devolve true enquanto ela segura a luta
function tick(g) {
  const C = cena; if (!C) return false; if (C.g !== g) { cena = null; return false; } C.t++;
  if (C.k === 'fim') { C.q = C.t < C.dura ? suave(C.t / 12) : 1 - suave((C.t - C.dura) / 26); if (C.t > C.dura + 26) cena = null; else if (!C.b.dead || C.b.fade > 0) C.x = vai(C.x, C.b.x, 0.2); return false; }
  const b = C.b, KP = J.KP, K = J.K;
  if (C.t > 12 && C.t < C.sai && TECLAS.some((k) => KP[k])) { C.pulou = 1; C.t = C.sai; b.spawnT = 0; sfx('ui'); }
  C.q = C.t < C.sai ? suave(C.t / 30) : 1 - suave((C.t - C.sai) / 22);
  // o herói termina o golpe ou o pulo em que estava, sem ouvir os botões
  const k0 = Object.assign({}, K), p0 = Object.assign({}, KP); for (const k in K) K[k] = false; for (const k in KP) delete KP[k];
  g.hero.inv = Math.max(g.hero.inv, 8); g.hero.update(); Object.assign(K, k0); Object.assign(KP, p0);
  b.anim++; b.t++; if (b.spawnT > 0 && C.t > 10) b.spawnT--; if (b.T.cinema) b.T.cinema(b, C.t, C);
  const r = C.t - C.rugido; b.posa = r >= -8 && r < 34 && !C.pulou ? ['wind', Math.min(3, (r + 8) >> 3)] : null;
  if (r === 4 && !C.pulou) play('pincel', 1, 0.8);
  if (r === 0 && !C.pulou) { const y = Math.min(b.y, GROUND) - altura(b) * 0.4; shake(6, 26); play('taiko', 1); play('rugido', 1, ROUCO[b.type] || 1); addFx('v_ring_r', b.x, y, { sc: 1.3, life: 26, grow: 1.8 }); if (b.y > GROUND - 30) burst(b.x, GROUND - 4, '#d8c8b0', 22, 4); if (navigator.vibrate && J.touchMode && J.save.vib !== false) try { navigator.vibrate(60); } catch (e) { /* sem vibração */ } }
  // câmera: o chefe fica a dois terços da tela, e o nome do outro lado
  const alvo = clamp(b.x - 320 - C.lado * 96, g.minX - 100, Math.max(g.minX, g.maxX - 640) + 100); J.camX = vai(C.cam0, alvo, C.q);
  if (J.PORT) J.pan = vai(C.pan0, clamp(b.x - alvo - J.VP * (0.5 + C.lado * 0.14), 0, 640 - J.VP), C.q);
  if (C.t < C.sai + 22) return true;
  b.posa = null; b.spawnT = 0; b.cd = Math.max(b.cd || 0, 55); if (g.talkIn > 0) g.talkIn = 6; cena = null; for (const k in KP) delete KP[k]; return false;
}
// para onde a câmera olha no golpe final: { x, q }
const foco = () => (cena && cena.k === 'fim' ? cena : null);
// aproximação: [escala, x, y] na tela da luta
function lente() {
  const C = cena; if (!C || J.save.calm) return null; const b = C.b, y = C.k === 'fim' ? C.y : Math.min(b.y, GROUND) - altura(b) * 0.4, x = (C.k === 'fim' ? C.x : b.x) - J.camX;
  return [1 + (C.k === 'fim' ? 0.22 : 0.17) * C.q + (C.estouro ? 0.06 * Math.max(0, 1 - (C.t - C.estouro) / 10) : 0), clamp(x, 0, J.W), clamp(y, 90, GROUND)];
}
// atrás dos lutadores: o ideograma do chefe e, na queda, os raios de luz
function atras(cam) {
  const C = cena; if (!C) return; const b = C.b;
  if (C.k === 'entra') {
    const k = clamp((C.t - C.rugido + 6) / 16, 0, 1) * C.q, x = b.x - cam, y = Math.min(b.y, GROUND) - Math.max(70, altura(b) * 0.62);
    ctx.save(); ctx.globalAlpha = 0.45 * C.q; ctx.fillStyle = '#05020c'; ctx.fillRect(0, 0, J.W, GROUND + 4); ctx.restore();
    if (k > 0) { const s = 230 + (1 - k) * 90; kanji(C.A[0], x + 3, y + 4, s, '#1a0410', 0.7 * k); kanji(C.A[0], x, y, s, '#c22a34', 0.62 * k); }
    return;
  }
  const e = C.estouro ? Math.max(0, 1 - (C.t - C.estouro) / 34) : clamp(C.t / 70, 0, 1) * C.q, x = C.x - cam, y = C.y; if (e <= 0) return;
  ctx.save(); ctx.globalAlpha = 0.4 * C.q; ctx.fillStyle = '#05020c'; ctx.fillRect(0, 0, J.W, GROUND + 4); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 11; i++) { const a = i * 2.399 + C.t * (i % 2 ? 0.006 : -0.004), l = (90 + (i * 53) % 150) * (0.4 + e) + (C.estouro ? 160 * (1 - e) : 0), w = 0.05 + ((i * 7) % 5) * 0.016; const g = ctx.createRadialGradient(x, y, 4, x, y, l); g.addColorStop(0, '#fff6d0'); g.addColorStop(1, 'rgba(255,190,80,0)'); ctx.fillStyle = g; ctx.globalAlpha = 0.5 * e * (i / 11 < clamp(C.t / 60, 0.15, 1) ? 1 : 0); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - w) * l, y + sen(a - w) * l); ctx.lineTo(x + Math.cos(a + w) * l, y + sen(a + w) * l); ctx.fill(); }
  ctx.restore(); halo(x, y, 90 * e + 30, '#ffe6a0', 0.5 * e);
}
// por cima de tudo: tarjas de cinema e o nome
function frente() {
  const C = cena, W = J.W; if (!C) return; const h = R((C.k === 'fim' ? 20 : 30) * C.q); ctx.fillStyle = '#030108'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h + 1);
  if (C.k !== 'entra') return; const t0 = C.rugido + 2, k = C.t - t0, some = C.t > C.sai ? 1 - clamp((C.t - C.sai) / 12, 0, 1) : 1; if (k <= 0 || C.pulou && C.t > C.sai + 12) return;
  const [, nome, tit, frase] = C.A, cw = Math.min(W * 0.66, 430), esq = C.lado > 0, x0 = esq ? -14 : W - cw + 14, tx = esq ? 26 : W - cw + 44, y = 232, s = cabe(nome, 34, cw - 84);
  ctx.save(); ctx.globalAlpha = some; ctx.translate((esq ? -1 : 1) * (1 - some) * 40, 0);
  faixa(x0, y - 7, cw, 66, '#0b0512', suave(k / 13), 3, !esq); faixa(x0, y + 55, cw * 0.8, 9, '#a81f2b', suave((k - 6) / 14), 5, !esq);
  const a = clamp((k - 4) / 8, 0, 1); ctx.globalAlpha = some * a; ctx.fillStyle = '#c22a34'; ctx.fillRect(tx, y + 3, 44, 13); text('CHEFE', tx + 22, y + 10, 9, '#fff1dc', null); ctx.globalAlpha = some;
  letreiro(nome, tx, y + 31, s, '#fff1cf', k - 6); ctx.globalAlpha = some * clamp((k - 22) / 10, 0, 1); text(tit, tx + 52, y + 10, 11, '#ffd9a0', null, 'left');
  ctx.globalAlpha = some * clamp((k - 32) / 12, 0, 1); text(frase, tx, y + 76, 11.5, '#f4ecff', '#0a0614', 'left'); ctx.restore();
  if (C.t > 24 && C.t < C.sai && some === 1) { ctx.globalAlpha = 0.45 + 0.2 * sen(C.t / 9); text(J.touchMode ? 'Toque para pular' : J.kn('Z pular'), W - 14, H - 14, 9, '#d8d0ee', null, 'right'); ctx.globalAlpha = 1; }
}

// ------------------------------------------------------------ avisos: faixa a pincel no lugar da tarja; a abertura da fase ganha o ideograma
function aviso(B) {
  if (B.t === 1 && !B.som) { B.som = 1; play('pincel', B.fase ? 0.9 : 0.5, B.fase ? 0.75 : 1.1); }
  const W = J.W, k = B.t, fim_ = B.life - B.t, some = clamp(fim_ / (B.life * 0.18), 0, 1), abre = suave(k / 11); ctx.save(); ctx.globalAlpha = some;
  if (B.fase && FASES[B.fase]) {
    const w = Math.min(W * 0.9, 470), x = W / 2 - w / 2, y = 122, meio = W / 2 + 34; kanji(FASES[B.fase], x + 62, y + 32, 124 + (1 - abre) * 50, '#c22a34', 0.95 * abre); faixa(x + 60, y, w - 62, 62, 'rgba(9,5,18,.9)', suave(k / 15), 7);
    kanji(FASES[B.fase], x + 62, y + 32, 124 + (1 - abre) * 50, '#d8323c', 0.95 * abre); const s = cabe(B.txt, 26, w - 170); letreiro(B.txt, x + 128, y + 22, s, '#fff1cf', k - 6); ctx.globalAlpha = some * clamp((k - 24) / 12, 0, 1); if (B.sub) text(B.sub, x + 130, y + 46, 11.5, '#ffd9a0', null, 'left'); ctx.restore(); return;
  }
  const s = cabe(B.txt, 23, W - 90); ctx.font = GEO(s); const tw = ctx.measureText(B.txt).width; ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif'; const sw = B.sub ? ctx.measureText(B.sub).width : 0, w = Math.min(W - 6, Math.max(tw + 130, sw + 120, 220)), h = B.sub ? 56 : 42, y = B.sub ? 114 : 117;
  faixa(W / 2 - w / 2, y, w, h, 'rgba(9,5,18,.84)', abre, 2 + (B.txt.length % 4)); faixa(W / 2 - w * 0.36, y + h - 5, w * 0.72, 6, B.c, suave((k - 4) / 12) , 9);
  ctx.globalAlpha = some * clamp(k / 7, 0, 1); ctx.font = GEO(s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const yy = 136, z = 1 + 0.25 * Math.pow(1 - clamp(k / 9, 0, 1), 2); ctx.translate(W / 2, yy); ctx.scale(z, z); ctx.strokeStyle = '#0a0614'; ctx.lineWidth = 4; ctx.strokeText(B.txt, 0, 0); ctx.fillStyle = B.c; ctx.fillText(B.txt, 0, 0); ctx.scale(1 / z, 1 / z); ctx.translate(-W / 2, -yy);
  if (B.sub) { ctx.globalAlpha = some * clamp((k - 6) / 9, 0, 1); text(B.sub, W / 2, 157, 11, '#ece6fa', null); } ctx.restore();
}

// ------------------------------------------------------------ placar da fase: números que contam, carimbo da nota, três marcas e o XP da equipe
const COR = { S: '#ffd24a', A: '#7dff8a', B: '#7fd4ff', C: '#d8d8e0' }, hora = (s) => (s / 60 | 0) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function estrela(x, y, r, cor, giro = 0) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + giro + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; ctx.lineTo(x + Math.cos(a) * q, y + sen(a) * q); } ctx.closePath(); ctx.fillStyle = cor; ctx.fill(); }
// quadrado vermelho de carimbo, com a tinta falhada
const selo = () => lembra('selo', () => { const c = tela(60, 60), g = c.getContext('2d'); let s = 77; const q = () => (s = (s * 9301 + 49297) % 233280) / 233280; g.fillStyle = '#c4222e'; for (let y = 0; y < 60; y++) { const b = y < 4 || y > 55 ? 4 - Math.min(y, 59 - y) : 0; g.fillRect(b + R(q() * 1.4), y, 60 - 2 * b - R(q() * 2.4), 1); } g.clearRect(5, 5, 50, 1); g.clearRect(5, 54, 50, 1); g.clearRect(5, 5, 1, 50); g.clearRect(54, 5, 1, 50); for (let i = 0; i < 74; i++) g.clearRect(R(q() * 60), R(q() * 60), 1 + R(q() * 1.4), 1); return c; });
function carimba(l, x, y, sz, t) { // t: quadros desde a batida
  if (t < -9) return; const k = t < 0 ? 1 + (-t / 9) * 1.7 : 1 + 0.06 * Math.max(0, 1 - t / 6); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.12); ctx.scale(k, k); ctx.globalAlpha = t < 0 ? 1 + t / 10 : 1;
  ctx.drawImage(selo(), -sz / 2, -sz / 2, sz, sz); ctx.font = GEO(R(sz * 0.72)); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; const m = ctx.measureText(l), by = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; ctx.fillStyle = '#5a0a14'; ctx.fillText(l, 0, by + 3); ctx.fillStyle = l === 'S' ? '#ffe9a0' : '#fff4e0'; ctx.fillText(l, 0, by); ctx.restore();
}
const CONTA = 26, PASSO = 8, BATE = 96, MARCA = 116, CHEIO = 168;
const placar = {
  t: 0, data: null, menu: true, sel: 0,
  bg() { return [this.t * 0.3, null, this.data && this.data.st.bg]; },
  port() { const d = this.data || {}; return [[[0, 0, 320, 66, 2]], [[0, 66, 320, 150, 2]], [[0, 216, 320, 146, 2]], d.marcas && [[0, 362, 320, 100, 2]], [[0, 462, 320, 88, 2]], [[0, 550, 320, 44, 2]]]; },
  enter() { this.t = 0; this.sel = 0; this.i = -1; const d = this.data, E = J.game.estilo; this.n = [['Tempo', d.secs, hora], ['Maior combo', J.game.maxCombo], ['Melhor estilo', null, () => J.notas[E.best][0], J.notas[E.best][1]], ['Dano sofrido', J.game.dmgTaken], ['Inimigos', J.game.kills], ['Ouro', J.game.gold], ['Pontuação', d.total]]; play('pincel', 0.9, 0.75); },
  // posições: deitado (640x360) ou em pé (uma coluna de 320, que drawPort amplia por partes)
  L() {
    return J.PORT ? { tx: 160, ty: 24, hx: 80, hy: 206, hs: 1.3, sx: 232, sy: 132, sz: 104, rx: 22, ry: 230, rw: 276, rh: 18.6, m: (i) => [10, 368 + i * 31, 300, 28], x: (i) => [10, 466 + i * 28, 300, 25], b: [[164, 556, 146, 32], [10, 556, 146, 32]] }
      : { tx: 320, ty: 30, hx: 104, hy: 262, hs: 1.55, sx: 540, sy: 140, sz: 104, rx: 222, ry: 92, rw: 194, rh: 18.6, m: (i) => [208 + i * 139, 224, 135, 36], x: (i, n) => [320 - n * 101 + i * 202, 272, 198, 32], b: this.data.repete ? [[326, 316, 150, 30], [164, 316, 150, 30]] : [[240, 316, 160, 30]] };
  },
  update() {
    const KP = J.KP, d = this.data; this.t++; const t = this.t, calmo = J.save.calm;
    for (let i = 0; i < this.n.length; i++) { const q = t - 14 - i * PASSO; if (q === 0) play('conta', 0.5, 0.8 + i * 0.05); else if (q > 0 && q < CONTA && q % 4 === 0 && this.n[i][1]) play('conta', 0.22, 1 + q / CONTA); }
    if (t === BATE) { play('carimbo', 1); play('taiko', d.rank === 'S' ? 1 : 0.6, d.rank === 'S' ? 1 : 1.3); if (!calmo) this.treme = 12; if (d.rank === 'S') play('ult', 0.7, 1.2); }
    if (this.treme > 0) this.treme--;
    if (d.marcas) d.marcas.forEach((m, i) => { if (t === MARCA + i * 12 && m.ok) play('sinete', m.nova ? 1 : 0.55, [0.84, 1, 1.26][i]); });
    const L = this.L(); if (d.repete && (KP.left || KP.right)) { this.sel ^= 1; sfx('ui'); }
    let vai_ = KP.ok || KP.atk; if (KP.tap) { const [x, y] = KP.tap, i = L.b.slice(0, d.repete ? 2 : 1).findIndex(([a, b, c, h]) => x >= a - 4 && x < a + c + 4 && y >= b - 6 && y < b + h + 8); if (i >= 0) { this.sel = i; vai_ = true; } else if (t < CHEIO) this.t = CHEIO; }
    if (!vai_ || t < 24) return; if (t < BATE) { this.t = CHEIO; play('carimbo', 0.8); return; } // o primeiro toque só termina a contagem
    sfx('ok'); if (this.sel === 1 && d.repete) return d.repete(); J.passagem(() => J.setScene(J.cenas().mapScene));
  },
  draw() {
    const d = this.data, t = this.t, L = this.L(), g = J.game, P = J.PORT; if (!P) { J.fundo(t * 0.3, d.st.tint || null, d.st.bg); J.veil('rgba(5,4,16,.78)'); }
    ctx.save(); if (this.treme > 0) ctx.translate(rnd(-this.treme, this.treme) * 0.35, rnd(-this.treme, this.treme) * 0.35);
    if (!P) kanji('勝', L.hx, 172, 210, '#8c1a28', 0.5 * suave(t / 20));
    // título
    faixa(L.tx - 156, L.ty - 20, 312, 38, 'rgba(9,5,18,.92)', suave(t / 16), 4); faixa(L.tx - 118, L.ty + 16, 236, 6, '#c22a34', suave((t - 6) / 16), 9); letreiro(d.titulo || 'FASE CONCLUÍDA', L.tx, L.ty, cabe(d.titulo || 'FASE CONCLUÍDA', 24, 270), '#ffe2ab', t - 4, 'center'); ctx.globalAlpha = clamp((t - 20) / 12, 0, 1); text(d.st.nome + (d.dif ? '  ·  ' + d.dif : ''), L.tx, L.ty + 32, 11, '#cfd8ff', null); ctx.globalAlpha = 1;
    // herói e carimbo
    if (P) kanji('勝', L.hx, 140, 150, '#8c1a28', 0.45 * suave(t / 20)); halo(L.hx, L.hy - 62 * L.hs / 1.5, 92, ELEM[g.hero.d.elem], 0.35); J.paintHero(g.hero.d, 'power', Math.floor(t / 8) % 8, L.hx, L.hy, L.hs);
    if (d.rank === 'S' && t > BATE) { ctx.save(); ctx.translate(L.sx, L.sy); ctx.globalCompositeOperation = 'lighter'; const e = suave((t - BATE) / 20); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.006, l = 92 * e, w = i % 2 ? 0.05 : 0.1; const G = ctx.createRadialGradient(0, 0, 30, 0, 0, l + 1); G.addColorStop(0, '#ffd24a'); G.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = G; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * l, sen(a - w) * l); ctx.lineTo(Math.cos(a + w) * l, sen(a + w) * l); ctx.fill(); } ctx.restore(); }
    carimba(d.rank, L.sx, L.sy, L.sz, t - BATE); const f = t - BATE; if (f >= 0 && f < 16) { ctx.fillStyle = '#c4222e'; for (let i = 0; i < 16; i++) { const a = i * 0.393 + 0.2, r = 56 + f * (2.4 + (i * 7) % 5 * 0.5), z = Math.max(1, 4 - f / 4); ctx.globalAlpha = 1 - f / 16; ctx.fillRect(L.sx + Math.cos(a) * r - z / 2, L.sy + sen(a) * r - z / 2, z, z); } ctx.globalAlpha = 1; }
    if (t > BATE + 14) { const novo = d.recorde; text(novo ? 'NOVO RECORDE' : d.antes ? 'Melhor nota: ' + d.antes : 'Primeira vitória', L.sx, L.sy + 72, novo ? 11.5 : 10, novo ? (t >> 3) % 2 ? '#ffd24a' : '#fff4c8' : '#c9c1e6', null); }
    // números
    if (!P) card(L.rx - 14, L.ry - 14, L.rw + 28, 140, { dim: true, border: '#ffd27c44', r: 9 });
    this.n.forEach(([nome, v, fmt, cor], i) => { const q = clamp((t - 14 - i * PASSO) / CONTA, 0, 1), y = L.ry + i * L.rh, ult = i === this.n.length - 1; if (q <= 0) return; if (ult) { ctx.fillStyle = '#ffd27c55'; ctx.fillRect(L.rx, y - L.rh / 2 - 0.5, L.rw, 1); } const k = 1 - (1 - q) * (1 - q), val = v == null ? q > 0.6 ? fmt() : '…' : fmt ? fmt(v * k) : String(R(v * k)); text(nome, L.rx, y + (ult ? 2 : 0), ult ? 12.5 : 11.5, ult ? '#ffe2ab' : '#b9b3d4', null, 'left'); text(val, L.rx + L.rw, y + (ult ? 2 : 0), ult ? 15 : 12.5, cor || (ult ? '#ffd24a' : '#fff'), null, 'right'); });
    // três marcas
    if (d.marcas) d.marcas.forEach((m, i) => { const [x, y, w, h] = L.m(i), q = t - MARCA - i * 12, on = m.ok && q >= 0, z = on ? 1 + 0.9 * Math.max(0, 1 - q / 10) : 1; card(x, y, w, h, { dim: true, border: on ? '#ffd27caa' : m.tinha ? '#ffd27c55' : '#ffffff1c', r: 8 }); estrela(x + 17, y + h / 2 + 1.5, 10.5, '#07040e'); estrela(x + 17, y + h / 2, 9 * z, on ? '#ffd24a' : m.tinha ? '#8a7440' : '#3a3450', on ? Math.max(0, 1 - q / 14) * 2 : 0); text(m.nome, x + 33, y + h / 2 - 6, 10.5, on ? '#ffe9b0' : m.tinha ? '#c8b68a' : '#9a93b5', null, 'left'); text(m.d, x + 33, y + h / 2 + 7, 9, on ? '#d8d0ee' : '#8f88ab', null, 'left'); if (on && m.nova) { const b = clamp(q / 10, 0, 1); ctx.globalAlpha = b; text('+' + m.ouro, x + w - 8, y + h / 2 + (P ? 0 : 7), 10.5, '#ffd24a', null, 'right'); ctx.globalAlpha = 1; } });
    // XP da equipe: a barra enche do que era até o que ficou
    const T = g.team, k = suave((t - 104) / 56); T.forEach((h, i) => { const [x, y, w, hh] = L.x(i, T.length), fim_ = J.nivelDe((J.save.xp || {})[h.d.key] || 0), a = J.nivelDe(fim_.total - h.gained * (1 - k)), subiu = a.lv > J.nivelDe(fim_.total - h.gained).lv, s = hh - 6; card(x, y, w, hh, { dim: true, border: ELEM[h.d.elem] + '66', r: 7 }); ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 3, s, s); ctx.clip(); J.rosto(h.d, x + 4, y + 3, s); ctx.restore();
      text(h.d.nome, x + s + 10, y + hh * 0.3, 10.5, '#fff', null, 'left'); text('Nv. ' + a.lv, x + w - 8, y + hh * 0.3, 10.5, subiu ? (t >> 3) % 2 ? '#8dfdb0' : '#ffffff' : '#ffe2ab', null, 'right'); bar(x + s + 10, y + hh * 0.62, w - s - 66, 4, a.frac, subiu ? '#8dfdb0' : '#7fb0ff'); text(subiu ? 'SUBIU!' : '+' + R(h.gained * k) + ' XP', x + w - 8, y + hh * 0.68, 9, subiu ? '#8dfdb0' : '#b9b3d4', null, 'right'); });
    if (t > 22) { const N = J.touchMode ? ['Continuar', 'Repetir a fase'] : [J.kn('Continuar  ·  Enter'), 'Repetir a fase']; L.b.slice(0, d.repete ? 2 : 1).forEach(([x, y, w, h], i) => { card(x, y, w, h, { primary: i === 0, sel: this.sel === i && !!d.repete, r: h / 2 }); text(N[i], x + w / 2, y + h / 2 + 1, 12, i === this.sel || !i ? '#fff4dc' : '#d8d0ee', null); }); }
    ctx.restore();
  },
};
// derrota: o ideograma atrás do título e quanto faltava para o chefe cair
function derrota(t, y) {
  const g = J.game, W = 640, b = g.bossRef, k = suave(t / 22); kanji('敗', W / 2, y - 12, 200 + (1 - k) * 60, '#a01826', 0.42 * k); faixa(W / 2 - 170, y - 24, 340, 46, 'rgba(9,5,18,.86)', suave(t / 16), 4); faixa(W / 2 - 120, y + 20, 240, 6, '#a81f2b', suave((t - 6) / 16), 9);
  if (b && !b.dead && b.T.boss && t > 30 && !g.stage.torre && !g.stage.endless) { const f = clamp(b.hp / b.maxHp, 0.01, 1), nome = (APRES[b.type] || [0, b.T.boss.split(',')[0]])[1]; ctx.globalAlpha = clamp((t - 30) / 12, 0, 1); text(f < 0.35 ? 'Foi por pouco: ' + nome + ' tinha só ' + Math.ceil(f * 100) + '% da vida' : nome + ' ainda tinha ' + Math.ceil(f * 100) + '% da vida', W / 2, y + 36, 11, f < 0.35 ? '#ffd9a0' : '#d8d0ee'); bar(W / 2 - 70, y + 48, 140, 4, f, '#d04060'); ctx.globalAlpha = 1; }
}
// traje novo: guarda e avisa
function daTraje(k) { const L = J.save.trajes = Array.isArray(J.save.trajes) ? J.save.trajes : [], T = J.poses.TRAJES[k]; if (!T || L.includes(k)) return; L.push(k); J.toast('NOVO TRAJE: ' + T.nome.toUpperCase(), 'Escolha em Heróis', '#' + T.cores[2]); J.persist(); }

return { placar, derrota, estrela, daTraje, APRES, FASES, KANJI, entra, fim, tick, foco, lente, atras, frente, aviso, faixa, kanji, letreiro, solta, get cena() { return cena; }, suave, vai };
};
