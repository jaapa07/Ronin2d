/* Ronin do Véu — Torre do Véu: uma subida andar por andar, com portas à escolha.
   A vida não volta entre os andares; bênçãos, relíquias e maldições valem até o fim da subida.
   A cada sala a subida fica guardada em save.torre.run e pode ser retomada pelo mapa.
   Carrega antes de game.js; recebe a ponte J (mais RX, TQ, CH3 e C3) e devolve o modo que aparece no mapa. */
window.RoninTorre = (J) => {
const { ctx, H, GROUND, ETYPES, HEROES, ELEM, META, BOONS, clamp, rnd, pick, play, burst, addFx, pop, halo, text, card, title, bar, shade, iconFit, wrapText, spr, showBanner, callout, toast, stat, statMax, persist, bl } = J;
const R = Math.round, PI = Math.PI, sen = Math.sin, abs = Math.abs;
const ANDARES = 25, LEN = 900, VAOS = [225, 525, 825], MEIO = [375, 675];
const g0 = () => J.game, rl = J.rl;

// ------------------------------------------------------------ dados
// cinco alas de cinco andares; depois do 25 elas se repetem, mais difíceis
const ALAS = [
  { nome: 'Ala dos Lampiões', c: '#ffb45a', brilho: '#e77c3022', pool: ['slime_g', 'ninja', 'goblin', 'imp', 'slime_b', 'skel_y', 'mush', 'ronin'], fortes: ['golem_y', 'golem_g'], chefes: ['ronin_boss', 'shadow', 'ogre'] },
  { nome: 'Ala do Jardim Suspenso', c: '#8fe39a', brilho: '#3aa06a22', pool: ['ghost', 'wolf', 'skel', 'oni_red', 'wisp', 'monk', 'kitsune', 'coelho', 'zombie', 'oni_purple', 'beast'], fortes: ['bat_g', 'dragon_s', 'gargoyle'], chefes: ['golem_boss', 'lich', 'wyvern_boss'] },
  { nome: 'Ala dos Sinos', c: '#e8b85a', brilho: '#c0802a22', pool: ['cult', 'fire', 'demon', 'skull_k', 'eye', 'oni_g', 'lobo_n', 'alma_n', 'slime_p', 'daruma_p'], fortes: ['eco', 'gargoyle', 'golem_g'], chefes: ['demon_boss', 'shogun'] },
  { nome: 'Ala das Nuvens', c: '#9fd0ff', brilho: '#6aa0ff1c', pool: ['wyvern', 'troll', 'knight_w', 'imp_p', 'eye_t', 'golem_d', 'oni_f', 'golem_n', 'espelho', 'turtle'], fortes: ['fubuki', 'kanago'], chefes: ['dragon_boss', 'serpent', 'daruma', 'reflexo'] },
  { nome: 'Ala do Véu', c: '#e0b8ff', brilho: '#a070ff2c', pool: ['knight_b', 'golem_w', 'mask_w', 'mask_r', 'espelho', 'imp_p', 'cult', 'knight_w', 'daruma_p'], fortes: ['eco', 'kanago', 'fubuki'], chefes: ['sineira', 'omote'] },
];
const iAla = (n) => Math.floor((n - 1) / 5) % 5, ala = (n) => ALAS[iAla(n)];

// relíquias: os efeitos de luta estão no motor (rl('nome')); os que valem por sala, aqui
const RELIQUIAS = {
  daruma: { nome: 'Olho de Daruma', c: '#ff7a5a', d: 'Uma vez por andar, um golpe mortal deixa você com 1 de vida.' },
  fio: { nome: 'Fio Vermelho', c: '#ff6a8a', d: 'Quem entra na troca recupera 5% de vida e 8 de SP.' },
  sino: { nome: 'Sino Rachado', c: '#e8b85a', d: 'Aparar um golpe congela quem estiver por perto.' },
  vela: { nome: 'Vela Preta', c: '#b08aff', d: 'Quanto menos vida você tem, mais dano causa: até +45%.' },
  moeda: { nome: 'Moeda Furada', c: '#ffd24a', d: 'Cada moeda vale duas.' },
  pena: { nome: 'Pena de Tengu', c: '#9fd0ff', d: 'Você ganha um terceiro pulo.' },
  cabaca: { nome: 'Cabaça Sem Fundo', c: '#8fe39a', d: 'A equipe começa cada andar com o SP cheio.' },
  tambor: { nome: 'Tambor de Guerra', c: '#ff9a4a', d: 'A ajuda volta na metade do tempo e bate quase o dobro.' },
  rosario: { nome: 'Rosário de Contas', c: '#ffc0e0', d: 'Meditar custa 24 de SP e cura 50.' },
  pavio: { nome: 'Pavio Longo', c: '#ff8a4a', d: 'Barris em todo andar. Explosões batem em dobro e não ferem você.' },
  mascara: { nome: 'Máscara Risonha', c: '#ffe0c0', d: 'Os inimigos já chegam marcados pelo elemento de quem está na reserva.' },
  pedra: { nome: 'Pedra de Amolar', c: '#c8d0e8', d: 'Todo quinto acerto é crítico.' },
  sombra: { nome: 'Sombra Emprestada', c: '#b06bff', d: 'A esquiva perfeita deixa uma sombra que explode.' },
  lotus: { nome: 'Semente de Lótus', c: '#ffb0d8', d: 'Limpar um andar cura 8% da equipe.' },
  chave: { nome: 'Chave de Osso', c: '#f0e6c8', d: 'Sempre três portas para escolher, e o mercador cobra 25% menos.' },
  bandeira: { nome: 'Estandarte Rasgado', c: '#ff5a5a', d: 'Apanhar não derruba mais o seu estilo.' },
  leque: { nome: 'Leque de Ferro', c: '#8fc8ff', d: 'Defender não tira vida e enche mais o SP.' },
};
const MALDICOES = {
  noite: { nome: 'Véu Escuro', c: '#8a7ac8', d: 'Você só enxerga perto de si.' },
  ferro: { nome: 'Casca de Ferro', c: '#a8b0c8', d: 'Inimigos com 30% mais vida.' },
  fome: { nome: 'Fome', c: '#c89a6a', d: 'Toda cura vale metade.' },
  brasas: { nome: 'Chuva de Brasas', c: '#ff7a3a', d: 'Brasas caem sobre você na luta.' },
  pressa: { nome: 'Relógio do Véu', c: '#ff6a7a', d: 'Os inimigos ficam mais rápidos.' },
  frio: { nome: 'Mãos Frias', c: '#7fd4ff', d: 'O SP enche na metade da velocidade.' },
};
const PREMIOS = {
  bencao: { nome: 'Bênção', c: '#ffe2ab', d: 'escolha 1 entre 3 bênçãos' },
  reliquia: { nome: 'Relíquia', c: '#ff9ad0', d: 'escolha 1 entre 2 relíquias' },
  ouro: { nome: 'Ouro', c: '#ffd24a', d: 'um punhado de moedas' },
  vida: { nome: 'Vida', c: '#7dff8a', d: 'cura 35% da equipe' },
  forca: { nome: 'Força', c: '#ff8a5a', d: '+5% de dano até o fim da subida' },
  vigor: { nome: 'Vigor', c: '#ff9ab0', d: '+8% de vida máxima até o fim da subida' },
};
const TIPOS = {
  luta: { nome: 'Combate', c: '#ff9a6a', d: 'Ondas de inimigos' },
  elite: { nome: 'Guardião', c: '#ff5a7a', d: 'Um inimigo raro e forte' },
  chefe: { nome: 'Chefe', c: '#ff3a4a', d: 'O dono desta ala espera no alto da escada' },
  tesouro: { nome: 'Tesouro', c: '#ffd24a', d: 'Dois baús, mas só um se abre' },
  mercador: { nome: 'Mercador', c: '#8fe39a', d: 'Troque moedas por ajuda' },
  descanso: { nome: 'Fogueira', c: '#ffb45a', d: 'Descanse, treine ou medite' },
  evento: { nome: 'Encontro', c: '#b8a0ff', d: 'Alguém, ou algo, espera por você' },
};
// trajes: um para cada ala vencida pela primeira vez
const TRAJE_ALA = ['lampiao', 'jardim', 'bronze', 'nuvem', 'veu'];

// ------------------------------------------------------------ sorte com semente: retomar a subida não muda as portas
const sorte = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const um = (r, l) => l[Math.floor(r() * l.length)];
function pesado(r, o) { let s = 0; for (const k in o) s += Math.max(0, o[k]); let q = r() * s; for (const k in o) { q -= Math.max(0, o[k]); if (q < 0) return k; } return Object.keys(o)[0]; }
const T = () => { const s = J.save.torre = J.save.torre && typeof J.save.torre === 'object' ? J.save.torre : {}; s.rec = s.rec && typeof s.rec === 'object' ? s.rec : {}; s.vit = s.vit || 0; s.subidas = s.subidas || 0; return s; };
const recorde = () => Math.max(0, ...Object.values(T().rec).filter((v) => typeof v === 'number'));

// ------------------------------------------------------------ dificuldade por andar: um lugar só para acertar a subida
const CURVA = { vida: 0.13, dano: 0.115, vidaChefe: 0.055, danoChefe: 0.05, junto: 8, ritmo: 0.014, preparo: 0.01, firme: 0.03, folego: 9, folegoMin: 4, peso: 3.6, pesoAndar: 0.4, teto: 40 };
function dificulta(g, n, chefe) { // chefes já nascem fortes: a conta deles cresce mais devagar
 
  const D = J.DIFFS[g.diff], C = CURVA, k = Math.min(n, C.teto) - 1; g.level = Math.floor(n * 0.2);
  g.dif = Object.assign({}, D, { hp: D.hp * (1 + (chefe ? C.vidaChefe : C.vida) * k), dmg: D.dmg * (1 + (chefe ? C.danoChefe : C.dano) * k), atk: D.atk + Math.floor(n / C.junto), cd: D.cd * Math.max(0.55, 1 - C.ritmo * k), wind: D.wind * Math.max(0.72, 1 - C.preparo * k), firme: clamp((D.firme || 0) + C.firme * (n - 2), 0, 0.7), folego: n < 3 ? 0 : Math.max(C.folegoMin, Math.round((D.folego || C.folego) - n / 3)) });
}
// ------------------------------------------------------------ composição das lutas
const peso = (t) => ETYPES[t].hp / 55 + ETYPES[t].dmg / 16;
function onda(r, pool, alvo, max) { const L = []; let s = 0; while (s < alvo && L.length < max) { const t = um(r, pool); if (s && s + peso(t) > alvo * 1.35) { if (r() < 0.6) break; continue; } L.push(t); s += peso(t); } return L.length ? L : [pool[0]]; }
function montaLuta(S, n, r) {
  const A = ala(n), alvo = CURVA.peso + Math.min(CURVA.teto, n) * CURVA.pesoAndar, pool = n < 3 ? A.pool.slice(0, 5) : A.pool;
  const q = n < 3 ? 'ondas' : pesado(r, { ondas: 42, enxame: 14, duelo: n > 4 ? 14 : 0, resistir: 10, selos: 10, proteger: 10 });
  S.jeito = q; S.elites = 0;
  if (q === 'enxame') { const leves = pool.slice().sort((a, b) => peso(a) - peso(b)).slice(0, 4); S.z = { waves: [0, 1, 2].map(() => onda(r, leves, alvo * 0.95, n > 10 ? 7 : 6)) }; }
  else if (q === 'duelo') { const fortes = pool.filter((t) => !ETYPES[t].bomb && !ETYPES[t].split).sort((a, b) => peso(b) - peso(a)).slice(0, 5); S.z = { waves: [[um(r, fortes), um(r, fortes)]] }; S.elites = 2; }
  else if (q === 'ondas') { S.z = { waves: Array.from({ length: n > 2 && r() < 0.4 ? 3 : 2 }, () => onda(r, pool, alvo, n > 12 ? 6 : 5)) }; S.elites = n > 2 && r() < 0.5 ? 1 : 0; }
  else S.z = { waves: [onda(r, pool, alvo * 0.7, 4), onda(r, pool, alvo * 0.8, 4)], obj: q };
}

// ------------------------------------------------------------ portas
function sorteiaPortas(g) {
  const n = g.andar + 1, r = sorte(g.semente + n * 7919), S = g.sala;
  if (n % 5 === 0) return [{ tipo: 'chefe', premio: 'reliquia' }];
  const calma = !['luta', 'elite', 'chefe'].includes(S.tipo), qtd = rl('chave') || r() < 0.4 ? 3 : 2, L = [];
  const premio = () => pesado(r, { bencao: 46, ouro: 14, vida: 14, forca: 13, vigor: 13 });
  // uma porta de luta sempre existe; sala calma nunca vem depois de outra sala calma
  L.push(r() < 0.24 && n > 2 ? { tipo: 'elite', premio: r() < 0.55 ? 'reliquia' : 'bencao' } : { tipo: 'luta', premio: premio() });
  while (L.length < qtd) {
    const vesp = n % 5 === 4, ja = L.some((p) => !['luta', 'elite'].includes(p.tipo));
    const tipo = calma || (ja && !vesp) ? (r() < 0.3 && n > 2 && !L.some((p) => p.tipo === 'elite') ? 'elite' : 'luta') : pesado(r, vesp ? { descanso: 60, mercador: 40 } : { luta: 34, elite: n > 2 ? 12 : 0, tesouro: 12, mercador: n > 2 ? 14 : 0, descanso: n > 2 ? 12 : 0, evento: 22 });
    if (L.some((p) => p.tipo === tipo && !['luta', 'elite'].includes(tipo))) continue;
    let p = { tipo }; if (tipo === 'luta') { do p.premio = premio(); while (L.some((q) => q.tipo === 'luta' && q.premio === p.premio)); } if (tipo === 'elite') p.premio = L.some((q) => q.premio === 'reliquia') ? 'bencao' : 'reliquia';
    L.push(p);
  }
  // porta maldita: o prêmio vem em dobro, junto com uma maldição por 3 andares
  if (n > 5 && r() < 0.3) { const c = L.filter((p) => p.tipo === 'luta' && ['bencao', 'forca', 'vigor', 'ouro'].includes(p.premio)); if (c.length) c[0].maldita = um(r, Object.keys(MALDICOES).filter((k) => !mal(k))) || undefined; }
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  return L;
}
const nomePorta = (p) => (p.maldita ? 'Porta Maldita' : TIPOS[p.tipo].nome) + (p.premio ? ' · ' + PREMIOS[p.premio].nome : '');
const descPorta = (p) => TIPOS[p.tipo].d + (p.premio ? '. Prêmio' + (p.maldita ? ' em dobro' : '') + ': ' + PREMIOS[p.premio].d : '') + '.' + (p.maldita ? ' Mas por 3 andares: ' + MALDICOES[p.maldita].nome + '.' : '');

// ------------------------------------------------------------ maldições e relíquias
const mal = (k) => { const g = g0(); return !!(g && g.maldicoes && g.maldicoes.some((m) => m.k === k)); };
function amaldicoa(k, n = 3) { const g = g0(), m = g.maldicoes.find((q) => q.k === k); if (m) m.n = Math.max(m.n, n); else g.maldicoes.push({ k, n }); callout(MALDICOES[k].nome, MALDICOES[k].d + ' Dura ' + n + ' andares.', MALDICOES[k].c); play('shot_sombra', 0.8, 0.7); }
const livres = () => Object.keys(RELIQUIAS).filter((k) => !g0().reliquias[k] && !(['fio', 'tambor', 'mascara'].includes(k) && g0().team.length < 2));
function ganha(k) {
  const g = g0(), Q = RELIQUIAS[k], hr = g.hero; g.reliquias[k] = 1; stat('reliquias'); play('ult', 0.6, 1.1); burst(hr.x, hr.y - 40, Q.c, 26, 4); addFx('v_aura1', hr.x, hr.y, { life: 36, sc: 1, anchorBottom: 1 });
  if (k === 'cabaca') for (const h of g.team) h.sp = 100;
  if (k === 'pavio') { J.addKeg(160); J.addKeg(740); }
  showBanner(Q.nome, Q.d, Q.c, 120);
}
function escolheReliquia(n = 2) {
  const L = livres(), c = []; while (c.length < n && L.length) c.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]);
  if (!c.length) { moedas(80); return; }
  J.openPick({ titulo: 'ESCOLHA UMA RELÍQUIA', sub: ['Vale até o fim da subida'], cartas: c.map((k) => ({ nome: RELIQUIAS[k].nome, icon: 'r_' + k, c: RELIQUIAS[k].c, desc: RELIQUIAS[k].d })), leva: (i) => ganha(c[i]) });
}

// ------------------------------------------------------------ prêmios
const vivos = () => g0().team.filter((h) => !h.dead);
function cura(f) { const g = g0(); for (const h of vivos()) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * f); const hr = g.hero; addFx('v_aura1', hr.x, hr.y + 4, { sc: 0.9, life: 40, anchorBottom: 1 }); addFx('v_plus', hr.x, hr.y - 70, { sc: 0.45, life: 36, vy: -0.6 }); pop(hr.x, hr.y - 86, '+' + R(f * 100) + '% de vida', '#7dff8a', true); play('ok', 0.8); }
function revive(f) { const g = g0(), m = g.team.filter((h) => h.dead); for (const h of m) { h.dead = false; h.hp = h.maxHp * f; h.state = 'idle'; h.inv = 60; h.air = false; h.y = GROUND; h.t = 0; } if (m.length) callout(m.map((h) => h.d.nome).join(' e ') + (m.length > 1 ? ' voltaram' : ' voltou'), 'De pé, com ' + R(f * 100) + '% da vida', '#ffe28a'); return m.length; }
function moedas(n) { const g = g0(), x = g.hero.x; for (let i = 0; i < Math.min(30, n / (1 + rl('moeda'))); i++) { const c = new J.Item('coin', x + rnd(-60, 60), 150 + rnd(-30, 30), rnd(-1.5, 1.5), rnd(-3, 0)); c.mag = 1; J.items.push(c); } const resto = Math.max(0, R(n - 30 * (1 + rl('moeda')))); g.gold += resto; pop(x, g.hero.y - 86, '+' + n + ' moedas', '#ffd24a', true); }
function forca(v) { g0().forca += v; const hr = g0().hero; pop(hr.x, hr.y - 86, '+' + R(v * 100) + '% de dano', '#ff9a6a', true); burst(hr.x, hr.y - 36, '#ff8a4a', 20, 4); play('charge', 0.8, 1.3); }
function vigor(v) { const g = g0(); g.vidaMais += v; for (const h of g.team) { const m = J.vidaTotal(h.d, h.lv); if (!h.dead) h.hp = clamp(h.hp + Math.max(0, m - h.maxHp), 1, m); h.maxHp = m; } const hr = g.hero; pop(hr.x, hr.y - 86, (v > 0 ? '+' : '−') + R(abs(v) * 100) + '% de vida máxima', v > 0 ? '#ff9ab0' : '#a8a0c0', true); if (v > 0) { burst(hr.x, hr.y - 36, '#ff9ab0', 20, 4); play('charge', 0.8, 1.1); } }
const DAR = {
  bencao() { J.openPick(); }, reliquia() { escolheReliquia(); }, ouro() { moedas(45 + 2 * g0().andar); }, vida() { cura(0.35); }, forca() { forca(0.05); }, vigor() { vigor(0.08); },
  chefe() { revive(0.5); cura(0.3); },
};

// ------------------------------------------------------------ mercador
const preco = (v) => R(v * (1 + 0.03 * g0().andar) * (rl('chave') ? 0.75 : 1));
const LOJA = {
  cura: { nome: 'Chá de Jade', icon: 'i_pot_r', c: '#7dff8a', d: 'Cura 40% da equipe.', p: 30, se: () => vivos().some((h) => h.hp < h.maxHp), faz: () => cura(0.4) },
  bencao: { nome: 'Bênção Engarrafada', icon: 'p_bencao', c: '#ffe2ab', d: 'Escolha 1 entre 3 bênçãos.', p: 55, faz: () => J.openPick() },
  reviver: { nome: 'Vela de Chamada', icon: 'v_vela', c: '#ffe28a', d: 'Traz de volta quem caiu, com metade da vida.', p: 60, se: () => g0().team.some((h) => h.dead), faz: () => revive(0.5) },
  sal: { nome: 'Sal Grosso', icon: 'v_sal', c: '#e6ecff', d: 'Desfaz todas as maldições.', p: 30, se: () => g0().maldicoes.length > 0, faz: () => { g0().maldicoes = []; callout('Maldições desfeitas', 'O ar fica leve de novo', '#e6ecff'); play('ok'); } },
  oleo: { nome: 'Óleo de Lâmina', icon: 'p_forca', c: '#ff8a5a', d: '+6% de dano até o fim da subida.', p: 45, faz: () => forca(0.06) },
  raiz: { nome: 'Raiz de Ginseng', icon: 'p_vigor', c: '#ff9ab0', d: '+8% de vida máxima até o fim da subida.', p: 45, faz: () => vigor(0.08) },
  pergaminho: { nome: 'Pergaminho de Fôlego', icon: 'i_scroll', c: '#7fb2ff', d: 'SP cheio para a equipe toda.', p: 20, faz: () => { for (const h of vivos()) h.sp = 100; pop(g0().hero.x, g0().hero.y - 86, 'SP cheio!', '#7fb2ff', true); play('ok'); } },
};
const banca = (x) => { bx('#1a0a12', x - 18, GROUND - 19, 36, 20); bx('#6a3a30', x - 17, GROUND - 18, 34, 18); bx('#c8543c', x - 19, GROUND - 21, 38, 5); bx('#f08a5a', x - 19, GROUND - 21, 38, 1); bx('#3a1a1c', x - 13, GROUND - 13, 26, 11); };
function montaLoja(S, g, r) {
  if (!S.loja) { const L = Object.keys(LOJA).filter((k) => !LOJA[k].se || LOJA[k].se()), q = []; for (const k of ['reviver', 'sal']) if (L.includes(k) && r() < 0.8) q.push(k); const rel = livres(); if (rel.length) q.unshift('*' + um(r, rel)); while (q.length < 3) { const k = um(r, L); if (!q.includes(k)) q.push(k); } S.loja = q.slice(0, 3).map((k) => ({ k, foi: 0 })); }
  S.loja.forEach((w, i) => { const rel = w.k[0] === '*' ? w.k.slice(1) : null, D = rel ? { nome: RELIQUIAS[rel].nome, icon: 'r_' + rel, c: RELIQUIAS[rel].c, d: RELIQUIAS[rel].d, p: 95, faz: () => ganha(rel) } : LOJA[w.k];
    S.pontos.push({ x: 286 + i * 52, w: 26, nome: D.nome, c: D.c, desc: D.d, acao: 'comprar', get some() { return w.foi; }, get preco() { return preco(D.p); }, desenha(x, t, perto) { banca(x); if (w.foi) return; if (perto) halo(x, GROUND - 34, 30, D.c, 0.5); iconFit(D.icon, x, GROUND - 34 + sen(t / 14 + i) * 1.4, 24); text(String(preco(D.p)), x + 5, GROUND - 7, 9, g0().gold >= preco(D.p) ? '#ffd24a' : '#ff8a7a', '#1a0a12'); iconFit('i_coin', x - 10, GROUND - 8, 9); },
      usa() { const v = preco(D.p); if (g0().gold < v) { play('deny') || J.sfx('deny'); pop(g0().hero.x, g0().hero.y - 80, 'Faltam ' + (v - g0().gold) + ' moedas', '#ffb09a'); return; } g0().gold -= v; w.foi = 1; J.sfx('coin'); D.faz(); guarda(); } }); });
}

// ------------------------------------------------------------ fogueira
function abreFogueira(S) {
  const g = g0(), tem = Object.keys(g.boons).filter((k) => bl(k) < J.BOON_MAX);
  J.openPick({ titulo: 'FOGUEIRA', sub: ['O fogo dá para uma coisa só'], cartas: [
    { nome: 'Dormir', icon: 'p_vida', c: '#7dff8a', desc: 'Cura 40% da equipe e levanta quem caiu com 40% da vida.' },
    { nome: 'Treinar', icon: 'p_forca', c: '#ff8a5a', desc: '+7% de dano até o fim da subida.' },
    { nome: 'Meditar', icon: 'p_bencao', c: '#ffe2ab', desc: 'Sobe um nível de uma bênção que você já tem.', no: tem.length ? '' : 'Nenhuma bênção para subir' }],
  leva(i) { S.usado = 1; if (i === 0) { revive(0.4); cura(0.4); } if (i === 1) forca(0.07); if (i === 2) { const L = tem.slice().sort(() => Math.random() - 0.5).slice(0, 3); J.openPick({ titulo: 'QUAL BÊNÇÃO?', cartas: L.map((k) => ({ nome: BOONS[k].nome, icon: BOONS[k].icon, c: BOONS[k].c, desc: BOONS[k].d(bl(k) + 1), nivel: bl(k) })), leva: (j) => { J.takeBoon(L[j]); guarda(); } }); } guarda(); } });
}

// ------------------------------------------------------------ encontros
const EVENTOS = {
  fio: { nome: 'A Fiandeira', acao: 'puxar conversa', c: '#ff8a9a', arte: 'ev_fiandeira', sub: ['Uma velha de olhos costurados puxa um fio vermelho.', 'O fio sai do seu peito.'], cartas: () => [
    { nome: 'Cortar o fio', icon: 'r_fio', c: '#ff6a8a', desc: 'Cada um perde 25% da vida que tem. Ela entrega uma relíquia.' }, { nome: 'Dar um nó', icon: 'p_vigor', c: '#ff9ab0', desc: '+8% de vida máxima até o fim da subida.' }, { nome: 'Ir embora', icon: 't_luta', c: '#c9c1e6', desc: 'O fio se solta sozinho. Nada acontece.' }],
  leva(i) { if (i === 0) { for (const h of vivos()) h.hp = Math.max(1, h.hp * 0.75); play('hurt'); burst(g0().hero.x, g0().hero.y - 36, '#ff4a5a', 24, 4); escolheReliquia(); } if (i === 1) vigor(0.08); } },
  poco: { nome: 'Poço das Moedas', acao: 'olhar o fundo', c: '#7fd4ff', arte: 'ev_poco', sub: ['Dá para ouvir as moedas caindo, mas não a água.', 'O poço devolve o que acha justo.'], cartas: (g) => [
    { nome: 'Jogar 25 moedas', icon: 'i_coin', c: '#ffd24a', desc: 'Metade das vezes, uma bênção sobe do fundo.', no: g.gold < 25 ? 'Você tem ' + g.gold : '' }, { nome: 'Jogar 70 moedas', icon: 'p_ouro', c: '#ffb04a', desc: 'Quase sempre, uma relíquia. Se não, cura 30% da equipe.', no: g.gold < 70 ? 'Você tem ' + g.gold : '' }, { nome: 'Beber a água', icon: 'i_pot_b', c: '#7fd4ff', desc: 'Cura 30% da equipe, com risco de maldição.' }],
  leva(i) { const g = g0(); if (i === 0) { g.gold -= 25; if (Math.random() < 0.5) J.openPick(); else pop(g.hero.x, g.hero.y - 86, 'Só o eco responde', '#a8b8d8'); } if (i === 1) { g.gold -= 70; if (Math.random() < 0.72) escolheReliquia(); else cura(0.3); } if (i === 2) { cura(0.3); if (Math.random() < 0.35) amaldicoa(pick(Object.keys(MALDICOES))); } } },
  jizo: { nome: 'Estátua sem Rosto', acao: 'ajoelhar', c: '#c8d0e8', arte: 'ev_jizo', sub: ['Alguém raspou o rosto da pedra com muito cuidado.'], cartas: () => [
    { nome: 'Emprestar o rosto', icon: 'c_noite', c: '#8a7ac8', desc: 'Véu Escuro por 3 andares. Em troca, duas bênçãos.' }, { nome: 'Acender incenso', icon: 'p_vida', c: '#7dff8a', desc: 'Cura 20% da equipe e desfaz as maldições.' }],
  leva(i) { if (i === 0) { amaldicoa('noite'); g0().sala.fila.push('bencao', 'bencao'); } else { g0().maldicoes = []; cura(0.2); } } },
  espelho: { nome: 'Espelho Rachado', acao: 'encarar', c: '#bfe6ff', arte: 'v_espelho', sub: ['O reflexo está um instante atrasado.'], cartas: (g) => [
    { nome: 'Trocar com ele', icon: 'v_circle', c: '#cfe8ff', desc: 'Perde um nível de uma bênção ao acaso e ganha dois em outras.', no: Object.keys(g.boons).length ? '' : 'Você não tem bênçãos' }, { nome: 'Quebrar o vidro', icon: 't_elite', c: '#ff5a7a', desc: 'O que está lá dentro sai para lutar. Prêmio: uma relíquia.' }],
  leva(i) { const g = g0(); if (i === 0) { const k = pick(Object.keys(g.boons)); if (--g.boons[k] <= 0) delete g.boons[k]; for (const h of g.team) h.maxHp = J.vidaTotal(h.d, h.lv), h.hp = Math.min(h.hp, h.maxHp); callout('Você perdeu ' + BOONS[k].nome, 'O reflexo sorri primeiro', '#cfe8ff'); g.sala.fila.push('bencao', 'bencao'); } else emboscada([], 'eco', 'reliquia'); } },
  dado: { nome: 'O Dado do Tanuki', acao: 'ouvir a proposta', c: '#e8b85a', arte: 'ev_tanuki', sub: ['“Um só lance. O dado não mente. Eu, às vezes.”'], cartas: () => [
    { nome: 'Rolar o dado', icon: 'ev_dado', c: '#e8b85a', desc: '1 ou 2: perde 30 moedas. 3 ou 4: ganha 45. 5: bênção. 6: relíquia.' }, { nome: 'Recusar', icon: 'i_coin', c: '#c9c1e6', desc: 'Ele ri e paga 12 moedas pela companhia.' }],
  leva(i) { const g = g0(); if (i) { moedas(12); return; } g.sala.dado = { t: 0, v: 1 + Math.floor(Math.random() * 6) }; play('toss', 1, 1.2); } },
  mascara: { nome: 'Máscara Caída', acao: 'pegar', c: '#e0b8ff', arte: 'v_rosto', sub: ['Ela é grande demais para qualquer rosto.', 'Mesmo assim, parece servir.'], cartas: () => [
    { nome: 'Vestir', icon: 'r_mascara', c: '#e0b8ff', desc: '+14% de dano e −10% de vida máxima até o fim da subida.' }, { nome: 'Virar para a parede', icon: 'p_vida', c: '#7dff8a', desc: 'Ela para de olhar. Cura 20% da equipe.' }],
  leva(i) { if (i === 0) { vigor(-0.1); forca(0.14); } else cura(0.2); } },
  sino: { nome: 'Sino Mudo', acao: 'soltar o badalo', c: '#e8b85a', arte: 'ev_sino', sub: ['O badalo está amarrado com papel.', 'Alguém não queria que ele fosse ouvido.'], cartas: () => [
    { nome: 'Tocar uma vez', icon: 'r_sino', c: '#e8b85a', desc: 'O próximo chefe começa a luta sem 15% da vida.' }, { nome: 'Tocar três vezes', icon: 'c_pressa', c: '#ff6a7a', desc: 'Relógio do Véu por 3 andares e uma relíquia.' }],
  leva(i) { for (let k = 0; k < (i ? 3 : 1); k++) J.later(1 + k * 24, () => play('sino', 1, 0.94 - k * 0.04)); addFx('v_ring_r', 375, GROUND - 60, { sc: 2, life: 40, grow: 1.6 }); if (i === 0) { g0().sinoChefe = 1; callout('O som sobe a torre', 'Lá em cima, alguém se encolhe', '#e8b85a'); } else { amaldicoa('pressa'); g0().sala.fila.push('reliquia'); } } },
  mesa: { nome: 'Mesa Posta', acao: 'sentar', c: '#ffb45a', arte: 'ev_mesa', sub: ['A sopa ainda solta fumaça. Não há ninguém no andar.'], cartas: () => [
    { nome: 'Comer', icon: 'i_heart', c: '#ff8a9a', desc: 'Cura 50% da equipe. Às vezes a comida cobra o preço.' }, { nome: 'Levar a prata', icon: 'p_ouro', c: '#ffd24a', desc: 'Ganha 45 moedas.' }],
  leva(i) { if (i) { moedas(45); return; } cura(0.5); if (Math.random() < 0.35) amaldicoa(pick(['frio', 'fome'])); } },
};

// ------------------------------------------------------------ salas
const LUTAS = ['luta', 'elite', 'chefe'];
function montaSala(g, p, volta) {
  J.limpaCena(); g.enemies = []; g.bossRef = null; g.obj = null; g.lamp = null; g.call = null; g.pick = null; g.wave = 0; g.salvo = 0; g.combo = 0; g.estiloSala = 0; g.dark = 0; J.escuro(0);
  const n = g.andar, r = sorte(g.semente + n * 104729 + 17), A = ala(n), S = g.sala = Object.assign({ t: 0, pontos: [], fila: [], portas: null, abre: 0 }, p);
  dificulta(g, n, S.tipo === 'chefe'); g.locked = true; g.minX = 0; g.maxX = LEN;
  FASE.chao = 'w' + (iAla(n) + 1) + '_wall'; FASE.brilho = A.brilho;
  const hr = g.hero; hr.x = 64; for (const h of g.team) { h.y = GROUND; h.vx = h.vy = 0; h.air = false; h.jumps = 0; h.face = 1; h.move = null; h.lento = 0; if (!h.dead) { h.state = 'idle'; h.inv = Math.max(30, 0); } h._hp = h.hp; h._sp = h.sp; }
  if (rl('cabaca')) for (const h of vivos()) h.sp = 100;
  // caixas quebráveis e barris: mais nas salas de luta
  if (LUTAS.includes(S.tipo)) { for (const x of [150 + r() * 60, 440 + r() * 50, 730 + r() * 60]) if (r() < (S.tipo === 'chefe' ? 0.9 : 0.6)) J.props.push({ name: r() < 0.5 ? 'crate1' : 'crate2', x, layer: 1, breakable: true }); if (r() < 0.45) J.addKeg(300 + r() * 340); if (rl('pavio')) { J.addKeg(180); J.addKeg(720); } }
  if (S.tipo === 'luta') montaLuta(S, n, r);
  if (S.tipo === 'elite') { S.z = { waves: [onda(r, A.pool, 3.4 + n * 0.2, 4)] }; S.chefao = um(r, A.fortes); }
  if (S.tipo === 'chefe') { const L = A.chefes.filter((k) => ETYPES[k]); S.z = { waves: [] }; S.chefao = n === ANDARES ? L[0] : um(r, L); }
  if (S.tipo === 'mercador') { montaLoja(S, g, r); }
  if (S.tipo === 'descanso') S.pontos.push({ x: MEIO[0], w: 64, nome: 'Fogueira', c: '#ffb45a', desc: 'Dormir, treinar ou meditar: o fogo dá para uma coisa só.', acao: 'sentar', get some() { return S.usado; }, usa: () => abreFogueira(S) });
  if (S.tipo === 'tesouro') [['Baú Simples', 'Moedas e um pouco de vida. Sem surpresas.', '#ffd24a', () => { moedas(40 + 2 * n); cura(0.12); }], ['Baú Lacrado', 'Uma relíquia. O selo avisa quem está por perto.', '#ff6a8a', () => emboscada(onda(sorte(g.semente + n), A.pool, 4 + n * 0.3, 5), null, 'reliquia')]].forEach(([nome, desc, c, faz], i) => S.pontos.push({ x: MEIO[i], w: 34, nome, c, desc, acao: 'abrir', bau: i, get some() { return S.usado != null; }, usa() { S.usado = i; play('smash') || J.sfx('big'); burst(MEIO[i], GROUND - 20, c, 24, 4); faz(); guarda(); } }));
  if (S.tipo === 'evento') { const L = Object.keys(EVENTOS); S.ev = S.ev && EVENTOS[S.ev] ? S.ev : um(r, L.filter((k) => !g.vistos.includes(k)).length ? L.filter((k) => !g.vistos.includes(k)) : L); if (!g.vistos.includes(S.ev)) g.vistos.push(S.ev); const E = EVENTOS[S.ev]; S.pontos.push({ x: MEIO[0], w: 66, nome: E.nome, c: E.c, desc: E.sub[0], acao: E.acao, get some() { return S.usado; }, usa() { J.openPick({ titulo: E.nome.toUpperCase(), sub: E.sub, cartas: E.cartas(g), leva: (i) => { S.usado = 1; E.leva(i); if (!g.pick) guarda(); } }); } }); }
  prepara(S);
  S.fase = LUTAS.includes(S.tipo) && !(volta && S.limpa) ? 'luta' : 'livre';
  if (S.fase === 'livre') { S.limpa = 1; abrePortas(g, 1); }
  if (n % 5 === 0 && S.fase === 'luta') showBanner('ANDAR ' + n, 'O dono da ' + A.nome, '#ff8a7a', 110);
  else showBanner('ANDAR ' + n, (n % 5 === 1 ? A.nome + ' · ' : '') + (S.maldita ? 'Porta Maldita' : TIPOS[S.tipo].nome) + (S.jeito === 'enxame' ? ': enxame' : S.jeito === 'duelo' ? ': duelo' : ''), A.c, 100);
  if (S.maldita && S.fase === 'luta' && !volta) amaldicoa(S.maldita, 3);
  statMax('torre', n); J.save.torre.rec[g.diff] = Math.max(T().rec[g.diff] || 0, n);
}
function prepara(S) { const t = new Set([].concat(...((S.z && S.z.waves) || []))); if (S.chefao) t.add(S.chefao); for (const k of t) J.preparaTipo(k); }
// uma luta que começa no meio de uma sala calma (baú lacrado, espelho quebrado)
function emboscada(lista, chefao, premio) { const S = g0().sala; S.fase = 'luta'; S.z = { waves: lista.length ? [lista] : [] }; S.chefao = chefao; S.chefaoFoi = 0; S.premio = premio; S.maldita = null; S.t = 0; S.limpa = 0; S.abre = 0; S.portasFechadas = 1; g0().wave = 0; prepara(S); showBanner('EMBOSCADA!', 'As portas se fecham', '#ff6a6a', 80); play('armor', 0.9, 0.7); }

function abrePortas(g, ja) {
  const S = g.sala; if (!S.portas) S.portas = sorteiaPortas(g); S.fase = 'livre'; S.limpa = 1; S.portasFechadas = 0; S.pontos = S.pontos.filter((p) => !p.porta);
  const L = S.portas.length === 1 ? [VAOS[1]] : S.portas.length === 2 ? [VAOS[1], VAOS[2]] : VAOS;
  S.portas.forEach((p, i) => S.pontos.push({ x: L[i], w: 44, porta: p, nome: nomePorta(p), c: p.maldita ? '#c07aff' : TIPOS[p.tipo].c, desc: descPorta(p), acao: 'entrar', usa: () => sobe(p) }));
  if (!ja) { play('ok', 0.8, 0.8); play('armor', 0.5, 0.6); if (!g.call) callout('As portas se abriram', S.portas.length > 1 ? 'Escolha por onde subir' : 'Só há um caminho', '#ffe2ab'); }
  guarda();
}
function sobe(p) {
  const g = g0(); if (g.sala.saiu) return; g.sala.saiu = 1; play('dash', 0.6, 0.8);
  J.passagem(() => { g.maldicoes = g.maldicoes.filter((m) => --m.n > 0); g.andar++; montaSala(g, { tipo: p.tipo, premio: p.premio, maldita: p.maldita }); guarda(); });
}

// ------------------------------------------------------------ ritmo da sala (chamado a cada quadro no lugar das áreas de uma fase)
function logica(g) {
  const S = g.sala, hr = g.hero; S.t++; g.minX = 0; g.maxX = LEN;
  if (S.abre < 1 && S.fase === 'livre') S.abre = Math.min(1, S.abre + 0.04); if (S.fase !== 'livre' && S.abre > 0) S.abre = Math.max(0, S.abre - 0.06);
  maldicoesVivas(g, S);
  if (S.dado && ++S.dado.t === 70) { const v = S.dado.v; pop(MEIO[0], GROUND - 90, 'Deu ' + v + '!', '#ffe2ab', true); if (v < 3) { g.gold = Math.max(0, g.gold - 30); play('hurt', 0.6); pop(hr.x, hr.y - 80, '−30 moedas', '#ff9a8a'); } else if (v < 5) moedas(45); else S.fila.push(v === 5 ? 'bencao' : 'reliquia'); }
  if (S.fase === 'luta') {
    if (S.t < 46) return;
    if (!S.comecou) { S.comecou = 1; g.wave = 0; if (S.z.waves.length) ondaNova(g, S.z.waves[0]); g.waveDelay = 40; if (S.z.obj) J.startObj(S.z); return; }
    if (g.obj && !g.obj.done && J.objTick(S.z)) return;
    if (g.enemies.some((e) => !e.dead) || g.waveDelay-- > 0) return;
    g.wave++; g.waveDelay = 40;
    if (g.wave < S.z.waves.length) { ondaNova(g, S.z.waves[g.wave]); return; }
    if (S.chefao && !S.chefaoFoi) { S.chefaoFoi = 1; g.wave = S.z.waves.length; J.onda([], S.chefao); const b = g.bossRef; if (b) { if (S.chefao === 'sineira') { g.talkIn = 72; g.talkKey = 'chefe'; b.cd = 110; } fortalece(b); if (g.sinoChefe && S.tipo === 'chefe') { g.sinoChefe = 0; b.hp = b.maxHp * 0.85; } } return; }
    if (g.obj && !g.obj.done) J.endObj(true);
    if (S.chefao === 'sineira' && !S.falou) { S.falou = 1; g.talkIn = 1; g.talkKey = 'fim'; g.waveDelay = 3; return; }
    limpou(g); return;
  }
  if (S.fase === 'premio') {
    if (g.pick || --S.espera > 0) return;
    if (S.fila.length) { S.espera = 34; DAR[S.fila.shift()](); return; }
    if (S.tipo === 'chefe' && g.andar === ANDARES && !g.venceu) { venceu(g); return; }
    abrePortas(g); return;
  }
  // sala livre: prêmios que um encontro deixou na fila e pontos onde dá para agir
  if (!g.pick && S.fila.length && !S.saiu) { if ((S.espera = (S.espera || 24) - 1) <= 0) { S.espera = 24; DAR[S.fila.shift()](); } return; }
  const antes = S.perto; S.perto = null; if (S.saiu || hr.dead || hr.air || g.pick) { S.perto = hr.air && !S.saiu ? antes : null; return; }
  let bd = 1e9; for (const p of S.pontos) { if (p.some) continue; const d = abs(p.x - hr.x); if (d < p.w && d < bd) { bd = d; S.perto = p; } }
  const p = S.perto; if (!p) return; J.calaAvisos();
  const q = J.toque(), c = S.rotulo, tocou = q && c && c.p === p && q.x > c.x && q.x < c.x + c.w && q.y > c.y && q.y < c.y + c.h;
  if ((J.KP.up || J.KP.ok || tocou) && (hr.state === 'idle' || hr.state === 'run')) { J.KP.up = J.KP.ok = false; p.usa(); }
}
function ondaNova(g, lista) {
  const a = g.enemies.length; J.onda(lista, null); const novos = g.enemies.slice(a), S = g.sala;
  for (const e of novos) fortalece(e);
  const c = novos.filter((e) => !e.T.elite && !e.T.bomb && !e.T.split); for (let i = 0; i < S.elites && c.length; i++) J.makeElite(c.splice(Math.floor(Math.random() * c.length), 1)[0]); if (S.elites < 2) S.elites = 0;
}
function fortalece(e) {
  if (mal('ferro')) e.hp = e.maxHp = R(e.maxHp * 1.3);
  if (rl('mascara')) { const h = g0().team.find((q) => q !== g0().hero && !q.dead); if (h) e.marca = { f: J.familia(h), t: 900, t0: 900, n: 0 }; }
}
function maldicoesVivas(g, S) {
  const luta = S.fase === 'luta';
  if (mal('noite')) J.escuro(luta ? 0.94 : 0.7); else if (S.escuro) J.escuro(0); S.escuro = mal('noite');
  if (mal('pressa')) for (const e of g.enemies) if (!e.dead && !e.T.boss) e.furia = Math.max(e.furia, 3);
  if (luta && mal('brasas') && S.t % 104 === 60 && !g.hero.dead) { const x = clamp(g.hero.x + g.hero.vx * 14 + rnd(-30, 30), 30, LEN - 30); J.hazard(x, 62, 54, () => { addFx('v_explo', x, GROUND + 4, { sc: 0.5, life: 24, anchorBottom: 1 }); burst(x, GROUND - 14, '#ff8a3a', 16, 4); play('shot_fogo', 0.7, 0.8); if (abs(g.hero.x - x) < 34 && g.hero.y > GROUND - 60) g.hero.hurt(12 * J.DIFF().dmg, g.hero.x < x ? -1 : 1); }, '#ff6a2a'); }
  const fome = mal('fome'), frio = mal('frio');
  for (const h of g.team) { if (fome && h._hp != null && h.hp > h._hp && !h.dead) h.hp = h._hp + (h.hp - h._hp) / 2; if (frio && h._sp != null && h.sp > h._sp) h.sp = h._sp + (h.sp - h._sp) / 2; h._hp = h.hp; h._sp = h.sp; }
}
function limpou(g) {
  const S = g.sala; S.fase = 'premio'; S.limpa = 1; S.espera = 56; S.fila = S.premio ? [S.premio] : []; if (S.maldita && S.premio) S.fila.push(S.premio); if (S.tipo === 'chefe') S.fila.unshift('chefe');
  for (const it of J.items) if (it.kind === 'coin') it.mag = 1; if (rl('lotus')) cura(0.08); stat('andares'); g.score += 400 + 60 * g.andar;
  if (S.tipo === 'chefe') { const k = TRAJE_ALA[iAla(g.andar)], L = J.save.trajes = Array.isArray(J.save.trajes) ? J.save.trajes : []; if (g.andar <= ANDARES && !L.includes(k)) { L.push(k); toast('NOVO TRAJE: ' + J.poses.TRAJES[k].nome.toUpperCase(), 'Escolha em Heróis', ala(g.andar).c); } }
  showBanner(S.tipo === 'chefe' ? 'ALA CONQUISTADA' : 'ANDAR LIMPO', '', '#ffe2ab', 60); persist();
}

// ------------------------------------------------------------ guardar e retomar
function guarda() {
  const g = g0(), S = g && g.sala; if (!S || !g.stage.torre || g.over) return;
  T().run = { v: 1, diff: g.diff, andar: g.andar, semente: g.semente, hero: g.heroIdx, ouro: g.gold, pontos: g.score, tempo: g.time, abates: g.kills, dano: g.dmgTaken, combo: g.maxCombo, forca: g.forca, vida: g.vidaMais, sinoChefe: g.sinoChefe || 0, venceu: g.venceu ? 1 : 0,
    time: g.team.map((h) => ({ k: h.d.key, hp: R(h.hp * 10) / 10, sp: R(h.sp), morto: h.dead ? 1 : 0 })), bencaos: Object.assign({}, g.boons), reliquias: Object.keys(g.reliquias), maldicoes: g.maldicoes.map((m) => ({ k: m.k, n: m.n })), vistos: g.vistos.slice(),
    sala: { tipo: S.tipo, premio: S.premio || '', maldita: S.maldita || '', limpa: S.limpa ? 1 : 0, usado: S.usado != null ? S.usado : -1, ev: S.ev || '', loja: S.loja ? S.loja.map((w) => ({ k: w.k, foi: w.foi })) : null, fila: S.fila.slice() } };
  persist();
}
const num = (v, a, b, d = a) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d);
// confere uma subida guardada (o progresso pode ter vindo de um código colado)
function subida() {
  const r = T().run; if (!r || typeof r !== 'object' || !Array.isArray(r.time) || !r.sala || !TIPOS[r.sala.tipo] || !J.DIFFS[r.diff]) return null;
  const time = r.time.filter((h) => h && HEROES.some((d) => d.key === h.k)); if (!time.length || !time.some((h) => !h.morto)) return null;
  return Object.assign({}, r, { time, andar: Math.floor(num(r.andar, 1, 999)) });
}
const FASE = {
  id: 98, nome: 'Torre do Véu', sub: 'Cada porta é uma escolha', tint: 'rgba(40,20,80,.25)', bg: 'pano_moon', len: LEN, endless: true, torre: 1, premio: 25, props: [], zones: [], chao: 't_wall', moita: null, brilho: '#e77c3022', sair: 'Sair (a subida fica guardada)',
  rotulo: () => 'Andar ' + g0().andar, logica, pinta, porCima: rotulo, noChao: (t, cam) => { const S = g0().sala; if (S) objetos(S, t, cam); }, tema: 'torre', temaChefe: 'chefe',
  pips: () => { const S = g0().sala; if (!S || S.fase !== 'luta' || !S.z) return null; const n = S.z.waves.length + (S.chefao ? 1 : 0); return n > 1 ? [S.comecou ? g0().wave : 0, n] : null; },
  placar: () => { const g = g0(); return 'Andar ' + g.andar + ' · Melhor subida: ' + recorde() + ' · ' + g.kills + ' inimigos · ' + g.gold + ' de ouro'; },
  perdeu(g) { if (g.contou) return; g.contou = 1; J.save.gold += g.gold; T().run = null; persist(); J.checkUnlocks(); },
  adeus(sel) { const g = g0(), k = g.team.map((h) => h.d.key), d = g.diff; J.passagem(() => { if (sel === 0) comeca(d, k); else J.setScene(J.cenas().mapScene); }); },
  notas() { const g = g0(), f = (T, k, p, x) => ({ icon: p + k, nome: T[k].nome + x, c: T[k].c, d: T[k].d }); return g.maldicoes.map((m) => f(MALDICOES, m.k, 'c_', ' · ' + m.n + (m.n > 1 ? ' andares' : ' andar'))).concat(Object.keys(g.reliquias).map((k) => f(RELIQUIAS, k, 'r_', ''))); },
};
function comeca(diff, chaves) {
  const defs = chaves ? chaves.map((k) => HEROES.find((h) => h.key === k)).filter(Boolean) : null;
  J.newGame(FASE, diff, defs); const g = g0(); Object.assign(g, { story: 1, andar: 1, semente: Math.floor(Math.random() * 1e9), maldicoes: [], vistos: [], sinoChefe: 0 }); T().subidas++;
  montaSala(g, { tipo: 'luta', premio: 'bencao' }); guarda(); J.setScene(J.cenas().stageScene);
}
function retoma() {
  const r = subida(); if (!r) return false;
  J.newGame(FASE, r.diff, r.time.map((h) => HEROES.find((d) => d.key === h.k))); const g = g0();
  Object.assign(g, { story: 1, andar: r.andar, semente: Math.floor(num(r.semente, 0, 1e9)), gold: Math.floor(num(r.ouro, 0, 99999)), score: num(r.pontos, 0, 1e9), time: num(r.tempo, 0, 1e8), kills: num(r.abates, 0, 1e6), dmgTaken: num(r.dano, 0, 1e8), maxCombo: num(r.combo, 0, 1e5), forca: num(r.forca, 0, 5), vidaMais: num(r.vida, -0.6, 5), sinoChefe: r.sinoChefe ? 1 : 0, venceu: !!r.venceu, maldicoes: (Array.isArray(r.maldicoes) ? r.maldicoes : []).filter((m) => m && MALDICOES[m.k]).map((m) => ({ k: m.k, n: Math.floor(num(m.n, 1, 9)) })), vistos: (Array.isArray(r.vistos) ? r.vistos : []).filter((k) => EVENTOS[k]) });
  for (const k in r.bencaos || {}) if (BOONS[k]) g.boons[k] = Math.floor(num(r.bencaos[k], 1, J.BOON_MAX)); for (const k of Array.isArray(r.reliquias) ? r.reliquias : []) if (RELIQUIAS[k]) g.reliquias[k] = 1;
  g.team.forEach((h, i) => { const q = r.time[i]; h.maxHp = J.vidaTotal(h.d, h.lv); h.hp = clamp(num(q.hp, 1, 1e5, h.maxHp), 1, h.maxHp); h.sp = num(q.sp, 0, 100, 0); if (q.morto) { h.dead = true; h.hp = 0; h.state = 'dead'; h.t = 99; } });
  g.heroIdx = Math.floor(num(r.hero, 0, g.team.length - 1)); if (g.team[g.heroIdx].dead) g.heroIdx = g.team.findIndex((h) => !h.dead); g.hero = g.team[g.heroIdx];
  const s = r.sala, p = { tipo: s.tipo, premio: PREMIOS[s.premio] ? s.premio : undefined, maldita: MALDICOES[s.maldita] ? s.maldita : undefined, limpa: s.limpa ? 1 : 0, ev: s.ev, loja: Array.isArray(s.loja) && s.loja.every((w) => w && typeof w.k === 'string' && (LOJA[w.k] || RELIQUIAS[w.k.slice(1)])) ? s.loja.map((w) => ({ k: w.k, foi: w.foi ? 1 : 0 })) : undefined };
  if (s.usado >= 0) p.usado = s.usado; if (Array.isArray(s.fila)) p.fila = s.fila.filter((k) => DAR[k]);
  montaSala(g, p, 1); J.setScene(J.cenas().stageScene); return true;
}
function venceu(g) {
  g.venceu = 1; T().vit++; stat('torres'); T().tempo = Math.min(T().tempo || 1e9, g.time); persist(); J.checkUnlocks(); play('ult', 1, 0.9);
  J.openPick({ titulo: 'O TOPO DA TORRE', sub: ['Daqui se vê o Véu inteiro. A escada, porém, continua.'], cartas: [
    { nome: 'Descer em glória', icon: 'p_ouro', c: '#ffd24a', desc: 'A subida termina aqui e o ouro que você carrega vale em dobro.' }, { nome: 'Continuar subindo', icon: 't_chefe', c: '#e0b8ff', desc: 'Andares sem fim, cada vez mais difíceis. O ouro fica como está.' }],
  leva(i) { if (i) { abrePortas(g); return; } g.gold *= 2; J.save.gold += g.gold; g.contou = 1; T().run = null; persist(); J.passagem(() => { const S = J.cenas().resultScene; S.data = { rank: g.dmgTaken < 900 ? 'S' : g.dmgTaken < 1600 ? 'A' : g.dmgTaken < 2600 ? 'B' : 'C', secs: g.time / 60, total: g.score + g.gold * 10, st: { nome: 'Torre do Véu · ' + ANDARES + ' andares' }, titulo: 'TORRE CONQUISTADA' }; J.setScene(S); }); } });
}

// ------------------------------------------------------------ desenho: céu que desce, parede da ala, portas e objetos
const IMGS = ['lampioes', 'jardim', 'sinos', 'nuvens', 'veu'];
let vAndar = 1;
function pinta(t, cam) {
  const g = g0(), n = g.andar || 1; vAndar += (Math.min(n, 27) - vAndar) * (Math.abs(n - vAndar) > 3 ? 1 : 0.03);
  const W = J.W, ceu = J.IMG.torre_ceu, wl = J.IMG['torre_' + IMGS[iAla(n)]], base = GROUND + 14;
  if (ceu) { const w = ceu.width * 2, h = ceu.height * 2, k = clamp((vAndar - 1) / (ANDARES - 1), 0, 1), y = -(h - base) * (1 - k); for (let x = -((((cam * 0.12 + 60) % w) + w) % w); x < W; x += w) ctx.drawImage(ceu, R(x), R(y), w, h); }
  else J.drawBackdrop(cam, null, 'pano_moon');
  if (wl) { const w = wl.width * 2, h = wl.height * 2; for (let x = -(((cam % w) + w) % w); x < W; x += w) ctx.drawImage(wl, R(x), base - h, w, h); }
  shade(0, 0, W, 60, '#07041a88', '#07041a00', true);
  const S = g.sala; if (!S) return;
  for (let i = 0; i < 3; i++) { const p = S.pontos.find((q) => q.porta && q.x === VAOS[i]); desenhaPorta(VAOS[i] - cam, t, p, S, i); }
}
const bx = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(R(x), R(y), R(w), R(h)); };
// porta corrediça: fechada é só parede; quando vale, a placa desce e as folhas correm para os lados
function desenhaPorta(x, t, p, S, i) {
  if (x < -90 || x > J.W + 90) return; const y = GROUND - 2, a = p ? S.abre : 0, C = p ? p.c : '#6a4a4a', w = 34, h = 88, perto = p && S.perto === p;
  if (p) halo(x, y - 44, 74, C, (0.22 + 0.06 * sen(t / 16 + i)) * a + (perto ? 0.16 : 0));
  bx('#0e0710', x - w - 8, y - h - 12, (w + 8) * 2, h + 12); bx('#3a1a20', x - w - 6, y - h - 10, 6, h + 10); bx('#3a1a20', x + w, y - h - 10, 6, h + 10); bx('#6a3230', x - w - 6, y - h - 10, 2, h + 10); bx('#6a3230', x + w, y - h - 10, 2, h + 10); // batentes
  // por dentro: a escada sobe para a luz
  ctx.save(); ctx.beginPath(); ctx.rect(R(x - w), R(y - h), w * 2, h); ctx.clip();
  if (a > 0.02) { bx('#0a0512', x - w, y - h, w * 2, h); ctx.globalAlpha = 0.8; shade(x - w, y - h, w * 2, h, C, C + '00', true); ctx.globalAlpha = 1; for (let k = 0; k < 7; k++) { const lw = w - k * 3.4, sy = y - k * 11; bx(k % 2 ? '#2a1420' : '#341a26', x - lw, sy - 11, lw * 2, 11); ctx.globalAlpha = 0.25 + k * 0.09; bx(C, x - lw, sy - 11, lw * 2, 2); ctx.globalAlpha = 1; } }
  const ab = a * a * (3 - 2 * a) * (w - 3);
  for (const s of [-1, 1]) { const fx = s < 0 ? x - w - ab : x + ab; bx('#e4cfa8', fx, y - h, w, h); bx('#c8a884', fx, y - h + 52, w, h - 52); bx('#8a5a4a', fx, y - 22, w, 22); bx('#6a3a34', fx, y - 22, w, 2); for (const q of [0, 11, 22, 32]) bx('#4a2424', fx + q, y - h, 2, h - 22); for (const q of [0, 22, 44, 64]) bx('#4a2424', fx, y - h + q, w, 2); bx('#4a2424', s < 0 ? fx + w - 3 : fx, y - h, 3, h); bx('#e0a850', s < 0 ? fx + w - 8 : fx + 5, y - 46, 3, 9); }
  ctx.restore();
  bx('#2a1018', x - w - 12, y - h - 16, (w + 12) * 2, 7); bx('#7a3a34', x - w - 12, y - h - 16, (w + 12) * 2, 2); // verga
  if (!p) { if (S.fase !== 'livre') { bx('#f4ead0', x - 6, y - 74, 12, 30); bx('#c23a34', x - 2, y - 70, 4, 22); bx('#c23a34', x - 5, y - 60, 10, 2); } return; } // selo de papel enquanto a luta não acaba
  // placa com o que há do outro lado
  const py = y - h - 40 - (1 - Math.min(1, a * 1.6)) * 40, dois = !!p.porta.premio, pw = dois ? 58 : 34; ctx.save(); ctx.globalAlpha = Math.min(1, a * 2);
  bx('#1a0a12', x - pw / 2 + 4, py - 14, 1, 14); bx('#1a0a12', x + pw / 2 - 5, py - 14, 1, 14); bx('#1a0a12', x - pw / 2 - 1, py - 1, pw + 2, 28); bx(p.porta.maldita ? '#2c1244' : '#4a2620', x - pw / 2, py, pw, 26); bx(p.porta.maldita ? '#5a2a86' : '#7a4434', x - pw / 2, py, pw, 2); ctx.strokeStyle = C; ctx.lineWidth = 1; ctx.strokeRect(R(x - pw / 2) + 1.5, R(py) + 1.5, pw - 3, 23);
  iconFit('t_' + p.porta.tipo, dois ? x - 14 : x, py + 13, 20); if (dois) { iconFit('p_' + p.porta.premio, x + 14, py + 13, 20); if (p.porta.maldita) { iconFit('p_' + p.porta.premio, x + 18, py + 9, 14); } }
  ctx.restore();
  if (p.porta.maldita) for (let k = 0; k < 5; k++) { const q = (t * 0.6 + k * 17) % 60; ctx.globalAlpha = 0.5 * (1 - q / 60) * a; bx('#b06bff', x - w + ((k * 29) % (w * 2)) + sen(t / 9 + k) * 4, y - 6 - q, 3, 3); ctx.globalAlpha = 1; }
  if (perto) J.seta(R(x), R(py - 20 - abs(sen(t / 10)) * 4), 2, 1, '#ffe2a0', 2);
}
function chama(x, y, k, t) { for (const [w, h, c, v] of [[13, 34, '#c8301a', 0], [9, 25, '#ff7a22', 1], [5, 15, '#ffe08a', 2]]) { ctx.fillStyle = c; ctx.beginPath(); for (let i = -4; i <= 4; i++) { const u = i / 4, px = x + u * w * k, py = y - h * k * (1 - u * u) * (0.78 + 0.22 * sen(t * 0.22 + i * 1.7 + v)); i === -4 ? ctx.moveTo(px, y) : ctx.lineTo(px, py); } ctx.lineTo(x + w * k, y); ctx.fill(); } }
function objetos(S, t, cam) {
  const x = MEIO[0] - cam, S_ = (n, px, o) => { if (META[n]) spr(n, px, GROUND, Object.assign({ screen: 1 }, o)); };
  if (S.tipo === 'descanso') { S_('ev_fogueira', x); if (!S.usado) { halo(x, GROUND - 26, 120, '#ff8a3a', 0.5 + 0.06 * sen(t / 5)); chama(x, GROUND - 9, 1, t); if (t % 5 === 0) J.parts.push({ x: MEIO[0] + rnd(-8, 8), y: GROUND - 34, vx: rnd(-0.3, 0.3), vy: -1.1, t: 0, life: 34, c: '#ffb45a', g: -0.01, sz: 2 }); } else { halo(x, GROUND - 10, 40, '#ff6a2a', 0.3); } }
  if (S.tipo === 'mercador') { const mx = 366 - cam; bx('#5a2230', mx - 110, GROUND - 2, 218, 9); bx('#8a3a40', mx - 110, GROUND - 2, 218, 2); for (let i = 0; i < 16; i++) bx('#e0a850', mx - 107 + i * 14, GROUND + 5, 6, 1); halo(444 - cam, GROUND - 40, 70, '#ffb45a', 0.25); S_('ev_tanuki', 444 - cam); }
  if (S.tipo === 'tesouro') S.pontos.filter((p) => p.bau != null).forEach((p) => { const bxx = p.x - cam, ab = S.usado === p.bau, outro = S.usado != null && !ab; ctx.save(); if (outro) ctx.globalAlpha = 0.35; if (!outro) halo(bxx, GROUND - 16, 44, p.c, ab ? 0.6 : 0.3 + 0.08 * sen(t / 12)); spr('i_chest', bxx, GROUND + 3 - (META.i_chest[3] - META.i_chest[5]) * 1.3, { screen: 1, sc: 1.3 }); if (p.bau && !ab) { bx('#f4ead0', bxx - 5, GROUND - 38, 10, 30); bx('#c23a34', bxx - 1, GROUND - 34, 3, 22); bx('#c23a34', bxx - 4, GROUND - 25, 9, 2); } ctx.restore(); });
  if (S.tipo === 'evento') { const E = EVENTOS[S.ev]; if (!S.usado) halo(x, GROUND - 40, 84, E.c, 0.3 + 0.06 * sen(t / 18)); S_(E.arte, x, { sc: S.ev === 'mascara' ? 0.8 : 1 }); if (S.ev === 'fio' && !S.usado) { const hr = g0().hero, hx = hr.x - cam; ctx.strokeStyle = '#ff3a4a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 8, GROUND - 26); ctx.quadraticCurveTo((x + hx) / 2, GROUND - 6 + sen(t / 14) * 5, hx, hr.y - 34); ctx.stroke(); }
    if (S.dado && S.dado.t < 130) { const d = S.dado, k = Math.min(1, d.t / 70), dx = x - 60 + k * 40, dy = GROUND - 12 - abs(sen(k * PI * 3)) * 46 * (1 - k); dadoArte(dx, dy, d.t < 70 ? 1 + (d.t >> 2) % 6 : d.v, d.t < 70 ? d.t * 0.3 : 0); } }
  for (const p of S.pontos) if (p.desenha) p.desenha(p.x - cam, t, S.perto === p);
}
function dadoArte(x, y, v, a) { ctx.save(); ctx.translate(R(x), R(y)); ctx.rotate(a); bx('#1a0a12', -11, -11, 22, 22); bx('#f6ecd6', -10, -10, 20, 20); bx('#d0b890', -10, 6, 20, 4); const P = { 1: [[0, 0]], 2: [[-5, -5], [5, 5]], 3: [[-5, -5], [0, 0], [5, 5]], 4: [[-5, -5], [5, -5], [-5, 5], [5, 5]], 5: [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]], 6: [[-5, -6], [5, -6], [-5, 0], [5, 0], [-5, 6], [5, 6]] }[v]; for (const [q, w] of P) bx(v === 1 ? '#d8342e' : '#2a1218', q - 1.5, w - 1.5, 4, 4); ctx.restore(); }
// rótulo do ponto mais próximo: nome, explicação e como agir (também vale tocar nele)
function rotulo(t, cam) {
  const S = g0().sala; if (!S) return; S.rotulo = null; const p = S.perto; if (!p || S.saiu || g0().pick) return;
  const k = J.PORT ? 1.35 : J.touchMode ? 1.12 : 1, W = J.W / k, w = 236; ctx.font = 'bold 10px "Trebuchet MS", Verdana, sans-serif'; const nl = quebras(p.desc, w - 24), h = 38 + nl * 13 + 18, x = clamp((p.x - cam) / k - w / 2, 6, W - w - 6), y = (J.PORT ? 44 : 92) / k;
  ctx.save(); ctx.scale(k, k);
  card(x, y, w, h, { border: p.c + 'cc', r: 9 }); text(p.nome, x + w / 2, y + 15, 13, p.c, null); wrapText(p.desc, x + 12, y + 28 + nl * 6.5, w - 24, 10, '#ece7ff', 13);
  const acao = J.touchMode ? 'Toque aqui para ' + p.acao : null, by = y + h - 13;
  if (p.preco != null) { const ok = g0().gold >= p.preco; iconFit('i_coin', x + 20, by, 13); text(p.preco + (ok ? '' : ' (faltam ' + (p.preco - g0().gold) + ')'), x + 31, by + 1, 10.5, ok ? '#ffd24a' : '#ff9a8a', null, 'left'); }
  if (acao) text(acao, p.preco != null ? x + w - 12 : x + w / 2, by + 1, 10, '#ffe2ab', null, p.preco != null ? 'right' : 'center');
  else { ctx.font = 'bold 9.5px "Trebuchet MS", Verdana, sans-serif'; const lw = ctx.measureText(p.acao).width, kx = p.preco != null ? x + w - lw - 34 : x + w / 2 - (lw + 22) / 2; J.keycap(kx, by, '↑'); text(p.acao, kx + 20, by, 9.5, '#ffe2ab', null, 'left'); }
  ctx.restore(); S.rotulo = { p, x: x * k, y: y * k, w: w * k, h: h * k };
}
function quebras(s, maxW) { let n = 1, l = ''; for (const w of String(s).split(' ')) { const q = l ? l + ' ' + w : w; if (ctx.measureText(q).width > maxW && l) { n++; l = w; } else l = q; } return n; }

// ------------------------------------------------------------ entrada da torre: continuar, subir de novo, recordes e trajes
const entrada = {
  menu: true, t: 0, sel: 0, diff: 'normal',
  bg() { return [this.t * 0.2, 'rgba(20,8,50,.35)', 'pano_moon']; },
  port() { return [J.HEAD, [[14, 44, 196, 300, 2.2]], [[222, 44, 404, 300, 1.7]]]; },
  enter() { this.t = 0; this.sel = 0; this.run = subida(); },
  botoes() { const L = []; if (this.run) L.push(['Continuar · andar ' + this.run.andar, () => J.passagem(() => { if (!retoma()) J.setScene(entrada); })]); L.push([this.run ? 'Começar outra subida' : 'Subir a torre', () => J.passagem(() => comeca(this.diff))]); L.push(['Dificuldade: ' + J.DIFFS[this.diff].nome, () => { const k = Object.keys(J.DIFFS); this.diff = k[(k.indexOf(this.diff) + 1) % k.length]; J.save.difficulty = this.diff; persist(); }]); L.push(['Voltar ao mapa', () => J.passagem(() => J.setScene(J.cenas().mapScene))]); return L; },
  by(i) { return 214 + i * 31; },
  update() {
    this.t++; const B = this.botoes(), KP = J.KP; if (KP.up) { this.sel = (this.sel + B.length - 1) % B.length; J.sfx('ui'); } if (KP.down) { this.sel = (this.sel + 1) % B.length; J.sfx('ui'); }
    if (KP.pause) { J.setScene(J.cenas().mapScene); return; }
    if (KP.tap) { const [x, y] = KP.tap; if (x < 100 && y < 44) { J.setScene(J.cenas().mapScene); return; } B.forEach((b, i) => { if (x > 236 && x < 612 && abs(y - this.by(i)) < 16) { this.sel = i; KP.ok = true; } }); }
    if ((KP.ok || KP.atk) && this.t > 8) { J.sfx('ui'); B[Math.min(this.sel, B.length - 1)][1](); }
  },
  draw() {
    J.drawBackdrop(this.t * 0.2, 'rgba(20,8,50,.35)', 'pano_moon'); J.veil('rgba(5,5,18,.6)'); J.menuHead('TORRE DO VÉU', '‹ Mapa');
    card(16, 48, 192, 294, { dim: true, border: '#a070ff66', r: 10 }); this.torre(112, 334);
    card(224, 48, 400, 294, { dim: true, border: '#ffd27c44', r: 10 });
    const rec = recorde(), s = T(); wrapText('Vinte e cinco andares e uma escolha em cada escada. A vida não volta sozinha: bênçãos, relíquias e maldições ficam com você até o fim.', 240, 78, 370, 10.5, '#d8d0ee', 15);
    [['Melhor subida', rec ? 'Andar ' + rec : '–', '#ffd24a'], ['Torres vencidas', String(s.vit), '#ff9ad0'], ['Subidas', String(s.subidas), '#9fd0ff']].forEach(([l, v, c], i) => { const x = 240 + i * 126; card(x, 108, 118, 36, { dim: true, border: c + '55', r: 7 }); text(v, x + 59, 120, 13, c, null); text(l, x + 59, 135, 8.5, '#b8b0d0', null); });
    // trajes ganhos em cada ala
    const L = J.save.trajes || []; text('Trajes', 240, 164, 9.5, '#c9c1e6', null, 'left'); TRAJE_ALA.forEach((k, i) => { const Tq = J.poses && J.poses.TRAJES[k], x = 288 + i * 65, on = L.includes(k); card(x, 152, 60, 24, { dim: true, border: on ? ALAS[i].c + 'aa' : '#ffffff22', r: 6 }); if (Tq && on) Tq.cores.forEach((c, j) => bx('#' + c, x + 7 + j * 12, 159, 10, 10)); else text('andar ' + (i + 1) * 5, x + 30, 165, 8.5, '#8a83a3', null); });
    const B = this.botoes(); B.forEach((b, i) => { const y = this.by(i), sel = i === this.sel && !J.touchMode; card(240, y - 13, 368, 27, { primary: i === 0, sel, r: 13 }); text(b[0], 424, y + 1, 12, sel || i === 0 ? '#fff4dc' : '#ddd', null); });
    if (this.run) text('Na torre: ' + this.run.time.map((h) => HEROES.find((d) => d.key === h.k).nome).join(', ') + ' · ' + Object.keys(this.run.bencaos || {}).length + ' bênçãos · ' + (this.run.reliquias || []).length + ' relíquias', 424, 188, 9.5, '#ffe2ab', null);
    else text('Sobe com você: ' + J.equipe().map((d) => d.nome).join(', '), 424, 188, 9.5, '#c9c1e6', null);
  },
  // a torre inteira: andares já alcançados ficam acesos
  torre(x, y) {
    const im = 't_torre', m = META[im], rec = recorde(), at = this.run ? this.run.andar : 0; if (!m) return;
    halo(x, y - 200, 130, '#b06bff', 0.28 + 0.04 * sen(this.t / 20)); spr(im, x, y, { screen: 1 });
    for (let i = 1; i <= ANDARES; i++) if (i > rec) { const [w, yy, h] = lugar(i, y); ctx.fillStyle = 'rgba(8,4,26,.62)'; ctx.fillRect(R(x - w), R(yy - h), w * 2, h); }
    for (let i = 5; i <= ANDARES; i += 5) { const [w, yy] = lugar(i, y); text(String(i), x - w - 12, yy - 5, 8.5, i <= rec ? ALAS[i / 5 - 1].c : '#6a6388', null, 'right'); }
    if (rec) { const [w, yy] = lugar(Math.min(rec, ANDARES), y); bx('#e8d8b0', x + w + 3, yy - 17, 1, 17); bx('#ff4a5a', x + w + 4, yy - 17, 10 + sen(this.t / 9) * 1.5, 6); text(String(rec), x + w + 22, yy - 12, 9, '#ffd24a', null, 'left'); }
    if (at) { const [w, yy] = lugar(Math.min(at, ANDARES), y), d = HEROES.find((q) => q.key === this.run.time[0].k); halo(x, yy - 6, 26, ELEM[d.elem], 0.7); J.seta(x - w - 24, yy - 5 + sen(this.t / 8), 1, 1, '#ffe2a0', 2); }
  },
};
// meia largura, base e altura do andar i no desenho da torre (de acordo com tools/torre.py)
const lugar = (i, y) => [44 - i * 1.06, y - 8 - (i - 1) * 10.4, 10.4];

const modo = {
  nome: 'Torre', c: '#6a2a8a', sinal: '塔', fase: () => FASE, icone: 'torii', best: () => (recorde() ? { rank: 'Andar ' + recorde(), score: 0 } : null),
  linhas: () => { const r = subida(), rec = recorde(); return [['Torre do Véu', 14, '#e0b8ff'], ['25 andares · portas à escolha · chefe a cada 5', 9, '#cfd8ff'], ['Relíquias, maldições, mercador e encontros', 9, '#ffb0d0'], [rec ? 'Melhor subida: andar ' + rec : 'Ainda sem subidas', 10, '#ffd24a'], [r ? '▶ Subida guardada no andar ' + r.andar : '★ Cada ala vencida dá um traje novo', 9, r ? '#8dfdb0' : '#ffd24a']]; },
  joga(diff) { entrada.diff = diff; J.passagem(() => J.setScene(entrada)); },
};
return { CURVA, modo, FASE, entrada, comeca, retoma, subida, guarda, montaSala, sorteiaPortas, sobe, abrePortas, amaldicoa, ganha, escolheReliquia, livres, limpou, venceu, emboscada, recorde, montaLuta, sorte, ALAS, RELIQUIAS, MALDICOES, EVENTOS, PREMIOS, TIPOS, LOJA, DAR, TRAJE_ALA, ANDARES, VAOS, MEIO, estado: T };
};
