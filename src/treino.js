/* Ronin do Véu — Sala de Treino: boneco de palha, fundamentos e provas de combo de cada herói.
   A demonstração aperta os mesmos botões que o jogador apertaria; os testes usam a mesma mão para conferir que toda prova tem jeito.
   Carrega antes de game.js; recebe a ponte J e devolve a fase, a entrada e os dados. */
window.RoninTreino = (J) => {
const { ctx, H, GROUND, ETYPES, HEROES, ELEM, META, clamp, rnd, play, sfx, burst, addFx, halo, text, card, wrapText, spr, showBanner, toast, stat, persist, keycap } = J;
const R = Math.round, abs = Math.abs, sen = Math.sin, LEN = 900, CASA = 480, JANELA = 110;
const g0 = () => J.game, seq = (s) => s.split(' ');

// ------------------------------------------------------------ os golpes: [seta, botão, nome, como fazer]
// setas: ↑ ↓, F = para a frente, T = para trás
const GOLPES = {
  z1: ['', 'Z', 'Corte', 'Aperte Z'], z2: ['', 'Z', 'Retorno', 'Aperte Z de novo'], z3: ['', 'Z', 'Estocada', 'Aperte Z de novo'], z4: ['', 'Z', 'Arremate', 'Aperte Z para o arremate'],
  up: ['↑', 'Z', 'Lançador', 'Segure ↑ e aperte Z'], fwd: ['F', 'Z', 'Avanço', 'Toque F e aperte Z logo depois'], back: ['T', 'Z', 'Recuo cortante', 'No meio do combo, segure T e aperte Z'], down: ['↓', 'Z', 'Rasteira', 'Segure ↓ e aperte Z'],
  a1: ['', 'Z', 'Golpe no ar', 'No ar, aperte Z'], a2: ['', 'Z', 'Golpe no ar', 'Ainda no ar, Z de novo'], a3: ['', 'Z', 'Cravada', 'Z mais uma vez para cravar no chão'],
  aup: ['↑', 'Z', 'Lua crescente', 'No ar, segure ↑ e aperte Z'], afwd: ['F', 'Z', 'Corte rasante', 'No ar, segure F e aperte Z'], dive: ['↓', 'Z', 'Mergulho', 'No ar, segure ↓ e aperte Z'],
  rush: ['FF', 'Z', 'Investida', 'Toque F duas vezes para correr e aperte Z'], car2: ['', 'Z…', 'Carga máxima', 'Segure Z até a barra ficar dourada e solte'],
  x: ['', 'X', 'Especial', 'Aperte X'], xup: ['↑', 'X', 'Pilar', 'Segure ↑ e aperte X'], xar: ['', 'X', 'Rajada aérea', 'No ar, aperte X'], e: ['', 'E', 'Técnica', 'Aperte E'], c: ['', 'C', 'Golpe máximo', 'Aperte C'],
  q: ['', 'Q', 'Troca', 'Fora de um golpe, aperte Q'], ajuda: ['', 'Z Q', 'Ajuda', 'No meio de um golpe, aperte Q'], med: ['↓', 'X', 'Meditar', 'Segure ↓ e aperte X'],
  aparo: ['↓', '', 'Aparar', 'Aperte ↓ quando a espada descer'], esquiva: ['', 'Shift', 'Esquiva perfeita', 'Aperte Shift quando a espada descer'], reacao: ['', '', 'Reação', 'Marque com um arremate e troque com Q'],
};
const CHAO = { z1: 1, z2: 1, z3: 1, z4: 1, up: 1, fwd: 1, back: 1, down: 1 }, AR = { a1: 1, a2: 1, a3: 1, aup: 1, afwd: 1, dive: 1, xar: 1 };

// ------------------------------------------------------------ as provas
// seq = nesta ordem, sem deixar o boneco descansar · todos = em qualquer ordem · conta = tantas vezes
const FUND = [
  { nome: 'Quatro cortes', d: 'O combo básico: Z quatro vezes, no ritmo dos golpes. O quarto é o arremate do herói.', seq: 'z1 z2 z3 z4' },
  { nome: 'Golpes com seta', d: 'Cada direção junto com Z é um golpe. O recuo só sai no meio de um combo.', todos: 'up fwd down back', mostra: 'up . down . z1 fwd . z1 back' },
  { nome: 'Para o alto', d: 'O lançador joga para cima. Pule atrás e continue batendo no ar.', seq: 'up a1 a2 a3' },
  { nome: 'Corrida e mergulho', d: 'Dois toques na mesma direção fazem correr. No ar, ↓ com Z mergulha no alvo.', todos: 'rush dive', mostra: 'rush . dive' },
  { nome: 'Carga máxima', d: 'Segure Z: a barra enche em dois tempos, e o golpe cheio quebra qualquer defesa.', todos: 'car2' },
  { nome: 'Energia', d: 'X usa o especial, ↓X medita e recupera vida, C solta o golpe máximo com a energia cheia.', todos: 'x med c', mostra: 'x . med c', ferido: 1 },
  { nome: 'Aparar', d: 'O boneco ataca. Defenda no instante em que a espada desce: o golpe volta contra ele.', conta: ['aparo', 3], ataca: 1 },
  { nome: 'Esquiva perfeita', d: 'Esquive no último instante: o tempo desacelera e o próximo golpe sai mais forte.', conta: ['esquiva', 2], ataca: 1 },
  { nome: 'Trabalho em equipe', d: 'Q troca de herói. Q no meio de um golpe chama um companheiro para ajudar.', todos: 'q ajuda', mostra: 'q z1 ajuda', dupla: 1 },
  { nome: 'Reação', d: 'Arremates, X, E e C marcam com o elemento. Acerte o marcado com outro herói e os dois reagem.', conta: ['reacao', 1], mostra: 'z1 z2 z3 z4 q', dupla: 1 },
];
const OURO_F = 15, OURO = [10, 15, 20, 25, 35, 60];
const PROVAS = {
  ren: [['Trilha de Brasas', 'z1 z2 z3 z4'], ['Passo do sol', 'z1 fwd z4 x'], ['Faísca no céu', 'z1 z2 up a1 a2 a3'], ['Meia-volta em chamas', 'z1 z2 back z4 xup'], ['Sol nascente', 'up aup afwd a3 e'], ['Lâmina Rubra', 'z1 z2 fwd z4 x up aup a2 a3 c']],
  yuki: [['Pico de Gelo', 'z1 z2 z3 z4'], ['Distância segura', 'z1 back z4 x'], ['Geada que sobe', 'up aup afwd a3'], ['Rasteira polar', 'down z4 xup'], ['Prisão polar', 'z1 z2 z3 z4 e'], ['Maga da Geada', 'z1 z2 back z4 x e up aup afwd a3 c']],
  kuro: [['Bote da Víbora', 'z1 z2 z3 z4'], ['Sombra rasteira', 'z1 down z4 x'], ['Presas no ar', 'z1 z2 up a1 afwd a3'], ['Pilar do vazio', 'z1 z2 fwd z4 xup'], ['Corte fantasma', 'up aup a2 a3 e'], ['Víbora Sombria', 'z1 z2 back z4 e up a1 a2 a3 c']],
  akira: [['Cruz Carmesim', 'z1 z2 z3 z4'], ['Brasa que volta', 'z1 back z4 x'], ['Asa de fogo', 'z1 fwd z4 up a1 a2 a3'], ['Investida dupla', 'rush z1 z2 z3 z4'], ['Passo da fênix', 'up aup afwd a3 e'], ['Samurai Carmesim', 'z1 z2 fwd z4 x up aup a2 a3 e c']],
  hotaru: [['Estilhaços de Neve', 'z1 z2 z3 z4'], ['Neve à distância', 'z1 z2 back z4'], ['Floco que sobe', 'up aup afwd a3'], ['Lua Congelante', 'z1 z2 z3 z4 x'], ['Estrela de neve', 'down z4 e xup'], ['Orbe da Nevasca', 'z1 z2 z3 back z4 x up aup afwd a3 c']],
  nami: [['Maré Negra', 'z1 z2 z3 z4'], ['Passo Sombrio', 'z1 z2 z3 z4 x'], ['Lua baixa', 'down z4 up a1 a2 a3'], ['Véu noturno', 'z1 back z4 e'], ['Eclipse parcial', 'up aup afwd a3 xup'], ['Lâmina do Eclipse', 'z1 z2 fwd z4 e up aup a2 a3 x c']],
  hayate: [['Roda do Vendaval', 'z1 z2 z3 z4'], ['Tiro em retirada', 'z1 z2 back z4'], ['Flecha ao céu', 'up aup afwd a3'], ['Tornado', 'z1 z2 z3 z4 x'], ['Vento que sobe', 'z1 fwd e xup'], ['Arqueiro do Vendaval', 'z1 z2 z3 back z4 x up aup afwd a3 e c']],
  raiden: [['Corrente de Raios', 'z1 z2 z3 z4'], ['Raio Cortante', 'z1 fwd z4 x'], ['Trovão que sobe', 'z1 z2 up a1 a2 a3'], ['Arco celeste', 'z1 z2 z3 z4 e'], ['Para-raios', 'up aup afwd a3 xup'], ['Espada do Trovão', 'z1 z2 back z4 x up aup a2 a3 e c']],
  hana: [['Flor da Aurora', 'z1 z2 z3 z4'], ['Pétala em recuo', 'z1 back z4 xup'], ['Luz que sobe', 'up aup afwd a3'], ['Orvalho', 'z1 down z4 fwd z4'], ['Rajada da manhã', 'z1 z2 fwd z4 up aup afwd a3'], ['Sacerdotisa da Aurora', 'z1 z2 z3 back z4 xup e up aup afwd a3 c']],
  tsubaki: [['Almas Gêmeas', 'z1 z2 z3 z4'], ['Almas Guardiãs', 'z1 z2 back z4 x'], ['Chamado do alto', 'up aup afwd a3'], ['Pacto das almas', 'z1 z2 z3 z4 e'], ['Procissão', 'down z4 x xup'], ['Invocadora de Almas', 'z1 z2 z3 back z4 x e up aup afwd a3 c']],
  shiro: [['Três Chamas', 'z1 z2 z3 z4'], ['Fogos-fátuos', 'z1 fwd z4 x'], ['Chama que sobe', 'z1 z2 up a1 afwd a3'], ['Pira errante', 'z1 z2 z3 z4 e'], ['Fogo de guia', 'up aup a2 a3 xup'], ['Chama Fantasma', 'z1 z2 back z4 x up aup afwd a3 e c']],
  sakura: [['Ciranda de Pétalas', 'z1 z2 z3 z4'], ['Leque de Pétalas', 'z1 back z4 x'], ['Flor no vento', 'z1 z2 up aup a2 a3'], ['Dança das flores', 'z1 z2 fwd z4 e'], ['Chuva de primavera', 'up a1 afwd a3 xup'], ['Dança das Pétalas', 'z1 fwd z4 z1 up aup afwd a3 x e c']],
  daichi: [['Fenda da Montanha', 'z1 z2 z3 z4'], ['Pedra que rola', 'z1 z2 down'], ['Montanha suspensa', 'z1 up a1 a2 a3'], ['Muralha de Pedra', 'z1 z2 z3 z4 x'], ['Falha sísmica', 'down z4 e xup'], ['Punho da Montanha', 'z1 z2 fwd z4 x up a1 a2 a3 e c']],
  rin: [['Cruz de Sangue', 'z1 z2 z3 z4'], ['Corte Lunar', 'z1 z2 z3 z4 x'], ['Lua vermelha', 'z1 back z4 up a1 a2 a3'], ['Lua voraz', 'z1 fwd z4 e'], ['Quarto minguante', 'up aup afwd a3 xup'], ['Lua de Sangue', 'z1 z2 fwd z4 e up aup a2 a3 x c']],
  jun: [['Dragão Ascendente', 'z1 z2 z3 z4'], ['Punho do Dragão', 'z1 z2 fwd x'], ['Garra no céu', 'z1 z2 z3 z4 a1 a2 a3'], ['Rugido do dragão', 'down z4 e'], ['Cauda e voo', 'z1 up aup a2 a3 xup'], ['Monge do Dragão', 'z1 z2 back z4 e up a1 afwd a3 x c']],
  touya: [['Reação inicial', 'z1 z2 z3 z4'], ['Bomba de recuo', 'z1 z2 back z4'], ['Fogos de artifício', 'up aup afwd a3'], ['Saraivada de Bombas', 'z1 z2 z3 z4 x'], ['Reação em cadeia', 'down z4 e xup'], ['Alquimista Explosivo', 'z1 z2 back z4 x up aup afwd a3 e c']],
  goro: [['Punho do oni', 'z1 z2 z3 z4'], ['Pisão de ferro', 'z1 z2 down'], ['Oni no céu', 'z1 up a1 a2 a3'], ['Fúria Oni', 'x z1 z2 z3 z4'], ['Ritual oni', 'z1 fwd z4 e xup'], ['Berserker Oni', 'x z1 z2 fwd z4 up a1 a2 a3 e c']],
};
for (const k in PROVAS) PROVAS[k] = PROVAS[k].map(([nome, s]) => ({ nome, seq: s }));
const lista = (k) => (k === 'f' ? FUND : PROVAS[k]), ouroDe = (k, n) => (k === 'f' ? OURO_F : OURO[n]);
const MAX = FUND.length + HEROES.length * OURO.length;
// faixas do dojo: [nome, cor, provas vencidas]
const FAIXAS = [['branca', '#f4efe6', 0], ['amarela', '#ffd24a', 8], ['laranja', '#ff9a3a', 18], ['verde', '#5fbf6a', 32], ['azul', '#5a9aff', 48], ['roxa', '#a878ec', 66], ['marrom', '#a06a3c', 86], ['preta', '#4a4260', MAX]];

// ------------------------------------------------------------ o que já foi vencido (save.treino: um bit por prova)
const obj = (q) => q && typeof q === 'object' && !Array.isArray(q);
const T = () => { const s = J.save; if (!obj(s.treino)) s.treino = {}; const t = s.treino; t.f = t.f | 0; if (!obj(t.h)) t.h = {}; return t; };
const bits = (k) => (k === 'f' ? T().f : T().h[k] | 0) & ((1 << lista(k).length) - 1), feita = (k, n) => (bits(k) >> n) & 1, soma = (v) => { let n = 0; for (; v; v >>= 1) n += v & 1; return n; };
const total = () => soma(bits('f')) + HEROES.reduce((a, d) => a + soma(bits(d.key)), 0);
const faixa = (n = total()) => FAIXAS.filter((f) => n >= f[2]).length - 1;
function marca(k, n) { if (k === 'f') T().f |= 1 << n; else T().h[k] = bits(k) | (1 << n); }

// ------------------------------------------------------------ o boneco
ETYPES.boneco = {
  nome: 'Boneco de Palha', s: 'b_boneco', hp: 1e6, spd: 0, dmg: 5, range: 62, wind: 46, cd: 62, score: 0, gold: 0, prepara() {},
  nasce(e) { e.w = e.wv = 0; e.cd = 60; e.maxHp = e.hp = 1e6; },
  vive(e, hr) {
    const S = g0().sala, d = e.maxHp - e.hp; e.hp = e.maxHp; if (S && d > 0) dano(S, d);
    e.wv += -0.075 * e.w - 0.09 * e.wv; e.w += e.wv; e.brio = 0;
    if (e.state === 'down' && e.st === 1) { e.w = -e.face * 1.1; e.wv = 0; play('spark', 0.3, 0.7); }
    if (!S || !S.ataca || S.fim) e.cd = Math.max(e.cd, 40);
    if (e.pulo > 0 && !e.air) { e.pulo--; e.x += e.pvx; e.w += e.pvx * 0.004; if (!e.pulo) { e.w += e.pvx * 0.03; play('light', 0.25, 0.6); } }
  },
  // parado, volta aos pulinhos para o meio da sala; no treino de defesa, chega perto do herói
  anda(e, hr, dx, adx) {
    const S = g0().sala; if (e.pulo > 0 || !S) return; const ir = (d) => { e.pulo = 16; e.pvx = clamp(d / 16, -3.4, 3.4); };
    if (S.ataca) { if (adx > 58 && e.cd < 46) ir(dx - Math.sign(dx) * 46); return; }
    e.quieto = S.i > 0 || S.demo && S.demo.i > 0 ? 0 : (e.quieto || 0) + 1; if (e.quieto > 50 && abs(e.x - CASA) > 34) { e.quieto = 38; ir(CASA - e.x); }
  },
  escolhe: () => 'espada',
  golpes: { espada(e, { melee }) { e.atkDur = 26; play('swingH', 0.8); melee(84, 86, undefined, 3, -2); } },
  bateu(e, h, m) { const s = e.x < h.x ? -1 : 1; e.wv += s * (m.big ? 0.12 : 0.07); e.quieto = 0; if (g0().time % 2 === 0) J.parts.push({ x: e.x + rnd(-12, 12), y: e.y - rnd(20, 60), vx: s * rnd(0.5, 2.5), vy: rnd(-2.5, -0.5), t: 0, life: 34, c: Math.random() < 0.5 ? '#f0cc78' : '#cc9c46', g: 0.14, sz: 2 }); acertou(h, m); },
  desenha(e, o) {
    const caido = e.state === 'down' ? Math.min(1, e.st / 9) : 0, solto = e.air || e.state === 'down'; let rot = solto ? o.rot * (e.air ? 1 : caido) : e.w, x = e.x + o.ox, y = e.y; if (e.pulo > 0) y -= sen(e.pulo / 16 * Math.PI) * 13;
    if (e.air) { x -= sen(rot) * 46; y += Math.cos(rot) * 46 - 46; } else if (caido) { x -= sen(rot) * 40; y -= abs(sen(rot)) * 12; }
    const S = g0().sala, arma = S && S.ataca && !solto, op = { sc: o.sc, sy: o.sy, rot, alpha: o.alpha, flash: Math.min(1, o.flash * 1.6), tint: o.tint };
    // espada de bambu: sobe devagar e desce de uma vez
    const braco = () => { const f = e.face, k = e.state === 'wind' ? 1 - e.st / (e.wind0 || 46) : 0, a = e.state === 'wind' ? -0.35 * f - k * 0.75 * f : e.state === 'attack' ? f * (e.st < 5 ? 1.7 : 1.7 - Math.min(1, (e.st - 5) / 20) * 1.5) : 0.2 * f + sen(e.anim / 24) * 0.05; spr('b_espada', x + f * (26 - k * 6), y - 48 - (e.state === 'wind' ? Math.min(1, k * 2.5) * 16 : 0), { rot: a + rot, flash: e.state === 'wind' && k > 0.72 ? 0.9 : 0, sc: 1.05 }); if (e.state === 'attack' && e.st < 6) halo(x + f * 58 - J.camX, y - 40, 40, '#fff2c0', 0.35); };
    spr('b_boneco', x, y, op); if (arma) braco();
  },
};

// ------------------------------------------------------------ reconhecer os golpes
const golpeDe = (d, id) => ({ z1: d.combo[0], z2: d.combo[1], z3: d.combo[2], z4: d.combo[3], up: d.launcher, down: d.sweep, fwd: J.ARROW.fwd, back: J.ARROW.back, a1: d.airCombo[0], a2: d.airCombo[1], a3: d.airCombo[2], aup: J.ARROW.airUp, afwd: J.ARROW.airFwd, dive: J.DIVE, rush: J.RUSH, car1: J.CHARGED[0], car2: J.CHARGED[1] })[id];
const IDS = ['z1', 'z2', 'z3', 'z4', 'up', 'down', 'fwd', 'back', 'a1', 'a2', 'a3', 'aup', 'afwd', 'dive', 'rush', 'car1', 'car2'], idDe = (d, m) => IDS.find((id) => golpeDe(d, id) === m);
const casa = (p, id) => p === id || ((p === 'a1' || p === 'a2') && ['a1', 'a2', 'aup', 'afwd'].includes(id)); // no ar, a seta é bem-vinda
const semAlvo = (d, id) => (id === 'x' && ['heal', 'fury'].includes(d.special.kind)) || (id === 'e' && d.key === 'hana') || ['med', 'q', 'ajuda', 'dash'].includes(id); // valem ao sair, sem precisar acertar
const solto = (d, id) => ['x', 'xup', 'xar', 'e', 'c', 'dive'].includes(id) || !!(golpeDe(d, id) || {}).shot; // acertam um pouco depois: o próximo já pode sair
const nomeDe = (d, id) => (id === 'x' ? d.special.nome : id === 'e' ? J.techniques[d.key][0] : id === 'c' ? d.ult.nome : id === 'z4' ? d.combo[3].fin.nome : (GOLPES[id] || ['', '', id])[2]);
const setas = (t, lado) => t.replace(/F/g, lado > 0 ? '→' : '←').replace(/T(?=[ ,]|$)/g, lado > 0 ? '←' : '→');

// ------------------------------------------------------------ acompanhar a prova
function zera(S) { S.i = 0; S.ocioso = 0; S.feito = S.passos.map(() => 0); S.n = 0; }
function perdeu(S, txt) { zera(S); S.erro = { t: 0, txt }; if (!S.demo) { S.falhas++; play('armor', 0.35, 0.6); } else S.demo.ruim = txt; }
function lance(h, id, m) {
  const g = g0(), S = g.sala; if (!S) return; if (m) id = idDe(h.d, m); if (!id) return;
  const D = S.demo; if (D && D.passos[D.i] && casa(D.passos[D.i], id)) { D.i++; D.espera = 0; D.tomou = D.q = 0; }
  if (S.modo !== 'prova' || S.fim) return; const P = S.P;
  if (P.conta) { if (P.conta[0] === id) { S.n++; play('spark', 0.7, 1 + S.n * 0.12); if (S.n >= P.conta[1]) venceu(g, S); } return; }
  if (P.todos) { const i = S.passos.findIndex((p, k) => casa(p, id) && S.feito[k] < 2); if (i >= 0) { S.feito[i] = 1; if (semAlvo(h.d, id)) feito(S, i); } return; }
  if (['dash', 'aparo', 'esquiva', 'med', 'reacao', 'ajuda'].includes(id)) return; // não atrapalham
  const i = S.i, q = S.passos[i], pode = !i || S.feito[i - 1] === 2 || solto(h.d, S.passos[i - 1]);
  if (q && pode && casa(q, id)) { S.feito[i] = 1; S.i++; S.ocioso = 0; if (semAlvo(h.d, id)) feito(S, i); return; }
  if (i) perdeu(S, !pode ? 'O golpe anterior não acertou' : q === 'a3' && AR[id] ? 'A cravada é o 3º golpe do mesmo pulo' : q ? 'Saiu ' + nomeDe(h.d, id) + ', era ' + nomeDe(h.d, q) : 'Espere o último golpe acertar');
  if (casa(S.passos[0], id)) { S.feito[0] = 1; S.i = 1; if (semAlvo(h.d, id)) feito(S, 0); }
}
// o golpe pegou no boneco: qual passo ele cumpre?
function acertou(h, m) {
  const S = g0().sala; if (!S || S.modo !== 'prova' || S.fim || S.P.conta) return; const id = idDe(h.d, m); let i = -1;
  if (id) for (let k = S.passos.length - 1; k >= 0; k--) if (S.feito[k] === 1 && casa(S.passos[k], id)) { i = k; break; }
  if (i < 0) i = S.passos.findIndex((p, k) => S.feito[k] === 1 && solto(h.d, p));
  if (i >= 0) feito(S, i);
}
function feito(S, i) { S.feito[i] = 2; S.ocioso = 0; S.brilho = { i, t: 0 }; play('spark', 0.45, 0.9 + i * 0.07); if (S.feito.every((v) => v === 2)) venceu(g0(), S); }
function dano(S, d) { const D = S.dano; if (D.fechado) { D.soma = 0; D.fechado = 0; } D.ult = d; D.soma += d; D.n = g0().combo; if (D.soma > D.rec) D.rec = D.soma; }
function venceu(g, S) {
  if (S.demo) { S.demo.ok = 1; S.demo.passos.length = S.demo.i; S.demo.espera = 0; return; }
  const h = g.hero, ouro = ouroDe(S.k, S.idx), nova = !feita(S.k, S.idx), antes = faixa(); S.fim = 1; S.espera = 150; S.passos.forEach((p, i) => { S.feito[i] = 2; });
  play('ult', 0.7, 1.25); burst(h.x, h.y - 40, '#ffd24a', 34, 6); addFx('v_ring_r', h.x, h.y - 34, { sc: 1, life: 26, grow: 1.4 }); J.zoomTo(0.5);
  if (nova) {
    marca(S.k, S.idx); J.save.gold += ouro; stat('provas'); const L = lista(S.k), todas = L.every((p, i) => feita(S.k, i)); let sub = '+' + ouro + ' de ouro';
    if (todas) { const extra = S.k === 'f' ? 100 : 60; J.save.gold += extra; sub = (S.k === 'f' ? 'Fundamentos completos' : 'Todas as provas de ' + S.d.nome) + '  ·  +' + (ouro + extra) + ' de ouro'; if (S.k === 'f') daTraje('dogi'); }
    showBanner('PROVA VENCIDA', sub, '#ffd24a', 110); for (let i = 0; i < 9; i++) J.parts.push({ x: h.x + rnd(-14, 14), y: h.y - 50, vx: rnd(-2.6, 2.6), vy: rnd(-6, -3), t: 0, life: 60, c: '#ffd24a', g: 0.24, sz: 3 }); play('coin', 0.8);
    const f = faixa(); if (f > antes) { toast('FAIXA ' + FAIXAS[f][0].toUpperCase(), 'Você venceu ' + total() + ' provas', FAIXAS[f][1]); if (f === FAIXAS.length - 1) daTraje('mestre'); }
    persist(); J.checkUnlocks();
  } else showBanner('PROVA VENCIDA', 'Você já tinha o prêmio desta', '#8dfdb0', 90);
}
function daTraje(k) { const L = J.save.trajes = Array.isArray(J.save.trajes) ? J.save.trajes : []; if (!L.includes(k) && J.poses.TRAJES[k]) { L.push(k); toast('NOVO TRAJE: ' + J.poses.TRAJES[k].nome.toUpperCase(), 'Escolha em Heróis', '#ffe2ab'); } }

// ------------------------------------------------------------ a sala
function arruma(g, k, idx) { // k = 'f', herói ou null (treino livre)
  const P = k ? lista(k)[idx] : null, h = g.hero; J.K.atk = false;
  g.sala = { modo: P ? 'prova' : 'livre', P, k, idx, d: h.d, passos: P ? seq(P.seq || P.todos || '').filter(Boolean) : [], feito: [], i: 0, n: 0, ocioso: 0, falhas: 0, t: 0, fim: 0, espera: 0, erro: null, demo: null, brilho: null, ataca: P ? !!P.ataca : !!(g.sala && g.sala.ataca), rx: g.rxN || 0, dano: { ult: 0, soma: 0, n: 0, rec: 0 } };
  zera(g.sala); if (!g.enemies.some((e) => e.type === 'boneco' && !e.dead)) { const e = new J.Enemy('boneco', CASA); e.spawnT = 12; e.state = 'walk'; g.enemies.push(e); }
  g.sala.boneco = g.enemies.find((e) => e.type === 'boneco'); g.sala.boneco.guarda = 0;
}
function logica(g) {
  const S = g.sala, h = g.hero, D = S.dano; if (!S) return; S.t++;
  for (const q of g.team) { q.sp = 100; if (q.state !== 'cast') q.techCd = 0; q.lv = Math.max(3, q.lv); if (S.P && S.P.ferido && !S.fim && q === h) { if (h.state !== 'cast' && h.hp > h.maxHp * 0.6) h.hp = h.maxHp * 0.6; } else if (q.hp < q.maxHp) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.02); }
  g.tagCd = Math.min(g.tagCd, 24); g.assistCd = Math.min(g.assistCd, 50); if (!g.combo) D.fechado = 1;
  if ((g.rxN || 0) > S.rx) { S.rx = g.rxN; lance(h, 'reacao'); }
  if (S.erro && ++S.erro.t > 110) S.erro = null; if (S.brilho && ++S.brilho.t > 24) S.brilho = null;
  if (S.modo === 'prova' && S.P.seq && S.i && !S.fim) {
    if (S.i >= S.passos.length) S.ocioso++; else if (!h.air && (h.state === 'idle' || h.state === 'run')) S.ocioso += h.state === 'run' ? 1 : 2; // correr atrás do boneco gasta menos tempo que ficar parado
    if (S.ocioso > (S.i >= S.passos.length ? 130 : JANELA)) perdeu(S, S.i >= S.passos.length ? 'Um dos golpes não acertou' : 'Demorou: o combo caiu');
  }
  if (S.fim && --S.espera <= 0) { if (S.volta) return; const L = lista(S.k), n = L.findIndex((p, i) => i > S.idx && !feita(S.k, i)), q = n >= 0 ? n : L.findIndex((p, i) => !feita(S.k, i)); if (q >= 0) monta(g, S.k, q); else { S.volta = 1; J.passagem(() => abre(S.k)); } }
}
// provas em dupla precisam de dois heróis de famílias diferentes; as outras, só do herói da vez
function elenco(k, idx) {
  const eq = J.equipe(), livre = HEROES.filter((d) => (J.save.heroes || []).includes(d.key));
  if (k && k !== 'f') { const d = HEROES.find((q) => q.key === k); return [d, ...eq.filter((q) => q !== d)].slice(0, 3); }
  if (k === 'f' && FUND[idx].dupla && !eq.some((q) => J.RX.familia(q.elem) !== J.RX.familia(eq[0].elem))) { const o = livre.find((q) => J.RX.familia(q.elem) !== J.RX.familia(eq[0].elem)); if (o) return [eq[0], o]; }
  if (k === 'f' && FUND[idx].dupla) { const o = eq.find((q) => J.RX.familia(q.elem) !== J.RX.familia(eq[0].elem)); return [eq[0], o, ...eq.filter((q) => q !== eq[0] && q !== o)]; }
  return eq;
}
function comeca(k, idx = 0) { J.newGame(FASE, 'normal', elenco(k, idx)); const g = g0(); g.locked = true; g.minX = 0; g.maxX = LEN; g.hero.x = CASA - 120; arruma(g, k, idx); J.setScene(J.cenas().stageScene); }
// troca de prova sem sair da sala; quando muda o elenco, a sala recomeça
function monta(g, k, idx) { const E = elenco(k, idx); if (E[0] !== g.team[0].d || (E[1] && g.team[1] && E[1] !== g.team[1].d) || g.hero !== g.team[0]) { J.passagem(() => comeca(k, idx)); g.sala.fim = 1; g.sala.volta = 1; return; } arruma(g, k, idx); }

// ------------------------------------------------------------ demonstração: uma mão que aperta os botões
const LONGE = { x: { proj: 90, ground: 70, spirits: 90, bombs: 70, dash: 80 }, e: { hotaru: 80, tsubaki: 110, raiden: 90, ren: 60, daichi: 60 } };
function mostra(g) { const S = g.sala, P = S.P, L = P.mostra ? seq(P.mostra) : P.conta ? Array(P.conta[1]).fill(P.conta[0]) : S.passos.slice(); zera(S); S.erro = null; S.demo = { passos: L, i: 0, t: 0, espera: 0, ok: 0 }; }
function paraDemo(S, jogador) { const D = S.demo; S.demo = null; S.demos = (S.demos || 0) + 1; S.demoOk = D.ok; S.demoErro = D.ruim || (D.ok ? '' : 'parou em ' + D.passos[D.i]); for (const k of ['left', 'right', 'up', 'down', 'atk']) J.K[k] = false; zera(S); S.erro = null; if (!jogador) S.vez = 100; }
const alcance = (mv) => (mv.shot ? (/pillar|bomb/.test(mv.shot) ? 74 : 130) : mv.box[0] + mv.box[2] + 14 + Math.max(0, mv.lunge || 0) * 3);
// o golpe aéreo vai pegar? prevê os dois corpos no quadro em que ele acerta
function pega(h, e, mv) {
  const n = mv.act[0] + 2, vy = mv.hop || Math.min(h.vy, mv.push ? -1 : h.state === 'atk' ? -1.8 : 2), hy = Math.min(GROUND, h.y + vy * n + 0.11 * n * n), hx = h.x + (mv.push ? h.face * mv.push * n * 0.8 : h.vx * n * 0.5);
  const ey = e.air ? Math.min(GROUND, e.y + e.vy * n + 0.15 * n * n) : e.y, ex = e.x + e.vx * n * (e.air ? 0.9 : 0.3), alto = META[e.T.s][3] * e.sc * 0.85, b = mv.box, fx = (ex - hx) * h.face;
  return hy + b[1] < ey - 9 && hy + b[1] + b[3] > ey - alto + 9 && fx > b[0] - 12 && fx < b[0] + b[2] + 12;
}
function mao(g, S) {
  const h = g.hero, e = S.boneco, K = J.K, KP = J.KP, D = S.demo, m = h.move; D.t++; if (J.travado) return;
  for (const k of ['left', 'right', 'up', 'down', 'atk']) K[k] = false;
  const dx = e.x - h.x, ad = abs(dx), lado = dx < 0 ? -1 : 1, dir = (s) => (s > 0 ? 'right' : 'left'), anda = (s) => { K[dir(s)] = true; }, aperta = (k) => { KP[k] = true; };
  const livre = ['idle', 'run', 'jump'].includes(h.state), atk = h.state === 'atk' && m, pronto = !e.air && e.state === 'walk' && e.stun <= 0 && !(e.pulo > 0);
  if (D.passos[D.i] === '.') { if (pronto && livre) D.i++; return; }
  const id = D.passos[D.i]; if (!id) { if (++D.espera > (D.ok || !S.P.seq ? 60 : 140)) paraDemo(S); return; } if (++D.espera > 420) { paraDemo(S); return; }
  if (!D.i && !S.P.conta && (!pronto || D.t < 24)) return; // começa com o boneco em pé
  const perto = (a, b) => { if (ad < a) D.folga = a + 16; if (ad > b) { D.folga = 0; anda(lado); return false; } if (D.folga && ad < D.folga) { const q = h.x + lado * -40; anda(q < 30 || q > LEN - 30 ? lado : -lado); return false; } D.folga = 0; if (h.face !== lado) { anda(lado); return false; } return true; };
  const frente = () => { const f = h.face; if (h.fwdD !== f || g.time - (h.fwdT ?? -99) > 9) { K[dir(f)] = true; KP[dir(f)] = true; return false; } K[dir(f)] = true; return true; };
  const seta = () => { if (id === 'up' || id === 'aup') K.up = true; if (id === 'down') K.down = true; if (id === 'back') anda(-h.face); if (id === 'afwd') anda(h.face); };
  if (CHAO[id]) {
    if (h.air) return;
    const mv = golpeDe(h.d, id), sozinho = ['z1', 'up', 'down', 'fwd'].includes(id);
    if (atk) { if (!(m.chain || h.d.combo.includes(m)) || h.t < m.dur * 0.5 - 2) return; if (sozinho && (ad > alcance(mv) || h.face !== lado || (e.air && GROUND - e.y > 40))) return; if (id === 'fwd' && !frente()) return; seta(); if (h.t > m.dur * 0.5) aperta('atk'); return; }
    if (!livre) return; const al = mv.shot ? 60 : clamp(mv.box[0] + mv.box[2] - 12, 30, 52); if (!perto(12, id === 'fwd' ? 74 : al) || (e.air && GROUND - e.y > 34)) return;
    if (id === 'fwd' && !frente()) return; seta(); aperta('atk'); return;
  }
  if (AR[id]) {
    if (!h.air) { if (atk) { if (h.t > m.dur * (m.lift ? 0.45 : 0.6) && h.jumps < 2 && ad < 120) aperta('jump'); return; } if (livre && perto(0, 46)) aperta('jump'); return; }
    if (id === 'dive') { if (!livre) return; if (ad > 12) anda(lado); if (h.vy > -1.5 && ad < 34) { K.down = true; aperta('atk'); } return; }
    if (id === 'xar') { if (atk) { if (h.t > m.act[1]) aperta('sp'); } else if (livre) { if (h.face !== lado) anda(lado); else aperta('sp'); } return; }
    if (atk ? !m.airborne || h.t <= m.dur * 0.55 || h.airN > 2 : !livre) { if (h.face !== lado && ad > 14) anda(lado); return; }
    const mv = golpeDe(h.d, id); if (h.face !== lado && ad > 8) { anda(lado); return; }
    if ((h.airN || (h.vy > -3.2 && (ad < 28 || h.vy > 0.6))) && (mv.shot ? e.y - h.y < 90 && ad < 120 : pega(h, e, mv))) { seta(); aperta('atk'); return; }
    if (!atk && h.vy > 2.4 && h.jumps < 2 && e.air && h.y - e.y > -20) aperta('jump'); // o boneco ainda está no alto: pulo duplo
    if (!atk && ad > (id === 'afwd' ? 60 : 24)) anda(lado); // chega mais perto e espera o boneco passar na altura certa
    return;
  }
  if (id === 'rush') {
    if (h.air || !livre) return; if (h.sprint) { anda(h.face); if (ad < 92 && h.face === lado) aperta('atk'); return; }
    if (ad < 130 && !D.tomou) { const q = h.x - lado * 60; anda(q < 20 || q > LEN - 20 ? lado : -lado); return; } D.tomou = 1; const q = D.q = (D.q || 0) + 1; if (q === 1) { KP[dir(lado)] = true; anda(lado); } else if (q >= 6) { if (q === 6) KP[dir(lado)] = true; anda(lado); } return;
  }
  if (id === 'car2') { if (h.air || (!livre && h.state !== 'charge')) return; if (h.state !== 'charge' && !perto(20, 70)) return; K.atk = !(h.state === 'charge' && h.chargeT >= 74); return; }
  if (id === 'q') { if (!atk && livre && !g.tagCd && (D.i || D.t > 40)) aperta('tag'); return; }
  if (id === 'ajuda') { if (atk) aperta('tag'); return; }
  if (id === 'aparo') { if (livre || h.state === 'guard') { if ((e.state === 'wind' && e.st <= 6) || (e.state === 'attack' && e.st < 4)) K.down = true; else if (h.state !== 'guard') perto(20, 64); } return; }
  if (id === 'esquiva') { if (livre) { if (e.state === 'wind' && e.st <= 4 && h.dashCd === 0) aperta('dash'); else if (e.state !== 'wind' || e.st > 12) perto(20, 60); } return; }
  // especial, técnica e máximo: emendam no golpe ou saem parados, de frente
  if (h.air) return; const T2 = { x: 'sp', xup: 'sp', med: 'sp', e: 'tech', c: 'ult' }[id], bota = () => { if (id === 'xup') K.up = true; if (id === 'med') K.down = true; aperta(T2); };
  const L = id === 'x' ? LONGE.x[h.d.special.kind] || 80 : id === 'e' ? LONGE.e[h.d.key] || 52 : id === 'xup' ? 62 : 80;
  if (atk) { if (id !== 'med' && h.t >= m.act[1] && h.face === lado && (semAlvo(h.d, id) || abs(dx + e.vx * 9) < L + 12)) bota(); return; } if (h.state === 'guard') { bota(); return; } if (!livre) return;
  if (semAlvo(h.d, id) || perto(id === 'xup' ? 26 : 16, L)) bota();
}
const TECLAS = ['atk', 'jump', 'sp', 'ult', 'dash', 'tag', 'tech', 'left', 'right', 'up', 'down', 'ok'];
function entradas(g) {
  const S = g.sala, KP = J.KP; if (!S) return; const q = J.toque(), em = (b) => q && b && q.x > b.x && q.x < b.x + b.w && q.y > b.y && q.y < b.y + b.h;
  if (S.vez > 0) S.vez--;
  if (S.demo) { if (TECLAS.some((k) => KP[k]) || em(S.bt)) { paraDemo(S, 1); for (const k of TECLAS) delete KP[k]; } else mao(g, S); return; }
  if (S.fim) return;
  if (KP.ok || em(S.bt)) { KP.ok = false; S.vez = 0; if (S.modo === 'prova') mostra(g); else { S.ataca = !S.ataca; sfx('ui'); } }
}

// ------------------------------------------------------------ painel da prova, por cima da luta
function fichas(S, lado) { // desenho de cada passo: seta, botão e, antes do primeiro golpe no ar, o pulo
  const L = []; let ar = false; S.passos.forEach((id, i) => { const [st, bt] = GOLPES[id], noAr = !!AR[id]; if (noAr && !ar) L.push({ pulo: 1, i, w: 20 }); ar = noAr; const s = setas(st, lado), n = s.length, k = J.kn(bt); ctx.font = 'bold 10px "Trebuchet MS", Verdana, sans-serif'; const bw = Math.max(14, ctx.measureText(k).width + 6); L.push({ id, i, s, k, bw, w: n * 13 + bw + 8 }); }); return L;
}
const PX = 1; // espaço entre fichas
function painel(t, cam) {
  const g = g0(), S = g.sala; if (!S || g.pick) return; const h = g.hero, e = S.boneco, k = J.PORT ? 1.3 : J.touchMode ? 1.08 : 1, W = J.W / k, C = ELEM[S.d.elem];
  if (!S.i || !S.lado) S.lado = e.x < h.x ? -1 : 1; ctx.save(); ctx.scale(k, k); S.bt = null; const P = S.P;
  // deitado, o painel cabe entre a vida e o ouro, no alto, e deixa o ar livre para a luta
  const esq = J.PORT ? 0 : 262 / k, dir = J.PORT ? W : W - (J.touchMode ? 172 : 116) / k, meio = R((esq + dir) / 2), cabe = R(dir - esq - 12), y0 = R((J.PORT ? 14 : 5) / k);
  if (S.modo === 'livre') {
    const w = Math.min(292, cabe), x = R(meio - w / 2), D = S.dano, cw = (w - 98) / 4; card(x, y0, w, 44, { dim: true, border: '#ffd27c55', r: 9 });
    [['Último', D.ult, '#ffffff'], ['Combo', D.fechado ? 0 : D.soma, '#ffd24a'], ['Golpes', g.combo, '#9fd0ff'], ['Recorde', D.rec, '#8dfdb0']].forEach(([l, v, c], i) => { text(String(v), x + 7 + (i + 0.5) * cw, y0 + 16, 14, c, null); text(l, x + 7 + (i + 0.5) * cw, y0 + 32, 8.5, '#b8b0d0', null); });
    botao(S, x + w - 90, y0 + 8, 82, 28, tecla() ? (S.ataca ? 'Ataca' : 'Parado') + tecla() : S.ataca ? 'Boneco ataca' : 'Boneco parado', k); ctx.restore(); return;
  }
  const L = P.conta ? [] : fichas(S, S.lado), maxW = Math.min(cabe, 470), linhas = [[]]; let lw = 0; for (const q of L) { if (lw + q.w + PX > maxW - 20 && linhas[linhas.length - 1].length) { linhas.push([]); lw = 0; } linhas[linhas.length - 1].push(q); lw += q.w + PX; }
  const larg = Math.max(Math.min(316, cabe), ...linhas.map((l) => l.reduce((a, q) => a + q.w + PX, 0) + 20)), x = R(meio - larg / 2), trem = S.erro && S.erro.t < 14 ? R(sen(S.erro.t * 2.2) * 3) : 0;
  const id = P.conta ? P.conta[0] : P.seq ? S.passos[S.i] : S.passos.find((p, i) => S.feito[i] < 2), ant = S.passos[S.i - 1], pula = id && AR[id] && !(ant && AR[ant]) && P.seq && !h.air;
  const como = id ? (pula ? (J.touchMode ? 'Pule (▲) e, no ar, ' : 'Pule (Espaço) e, no ar, ') + GOLPES[id][3].replace(/^No ar, /, '').replace(/^./, (c) => c.toLowerCase()) : GOLPES[id][3]) : '', t1 = S.fim ? 'Muito bem!' : S.erro ? S.erro.txt : S.demo ? 'Demonstração: ' + (id ? nomeDe(h.d, id) : 'pronto') : S.vez > 0 ? 'Agora é a sua vez' : id ? nomeDe(h.d, id) + ': ' + como : 'Espere acertar';
  const dica = J.kn(setas(J.touchMode && !J.padMode ? t1.replace('Shift', '»').replace(/\bQ\b/g, '⇄') : t1, S.lado)), nl = J.quebras(dica, larg - 20, 10), alt = 30 + linhas.length * 25 + nl * 13 + 8;
  card(x + trem, y0, larg, alt, { dim: true, border: S.fim ? '#8dfdb0cc' : S.erro ? '#ff7a6acc' : S.demo ? '#9fd0ffcc' : C + '99', r: 9 });
  text((S.idx + 1) + '. ' + P.nome, x + 12 + trem, y0 + 14, 12.5, '#ffe2ab', null, 'left');
  if (feita(S.k, S.idx)) text('✓ vencida', x + 18 + trem + larguraDe((S.idx + 1) + '. ' + P.nome, 12.5), y0 + 14, 9, '#8dfdb0', null, 'left');
  botao(S, x + larg - 84 + trem, y0 + 5, 77, 19, (S.demo ? 'Parar' : J.touchMode && !J.padMode ? 'Ver como' : 'Ver') + tecla(), k);
  linhas.forEach((l, j) => {
    let px = x + trem + (larg - l.reduce((a, q) => a + q.w + PX, 0)) / 2; const y = y0 + 27 + j * 25;
    for (const q of l) {
      const est = S.feito[q.i], agora = P.seq ? S.i === q.i && !S.fim : est < 2, br = S.brilho && S.brilho.i === q.i ? 1 - S.brilho.t / 24 : 0, up = agora && P.seq ? R(abs(sen(t / 9)) * 2) : 0;
      const cor = est === 2 ? '#8dfdb0' : est === 1 ? '#ffffff' : agora ? '#ffd24a' : '#8a83a8', yy = y - up;
      if (q.pulo) { ctx.globalAlpha = est === 2 ? 0.55 : 1; ctx.fillStyle = est ? '#8dfdb0' : agora ? '#9fe3ff' : '#6f8aa8'; ctx.beginPath(); ctx.moveTo(px + 10, yy + 5); ctx.lineTo(px + 16, yy + 15); ctx.lineTo(px + 4, yy + 15); ctx.fill(); ctx.globalAlpha = 1; px += q.w + PX; continue; }
      card(px, yy, q.w - 1, 21, { dim: est !== 2, done: est === 2, border: cor + (agora || est ? 'ee' : '55'), r: 5 }); if (br) { ctx.globalAlpha = br * 0.7; ctx.fillStyle = '#ffffff'; ctx.fillRect(px, yy, q.w - 1, 21); ctx.globalAlpha = 1; }
      let ax = px + 4; for (const s of q.s) { J.seta(R(ax + 6), yy + 10, '↑→↓←'.indexOf(s), 1, cor); ax += 13; } text(q.k, ax + q.bw / 2, yy + 11.5, 10.5, est === 2 ? '#8dfdb0' : agora || est ? '#ffffff' : '#a59fc0', null); px += q.w + PX;
    }
  });
  if (P.conta) { const n = P.conta[1]; for (let i = 0; i < n; i++) { const cx = meio + (i - (n - 1) / 2) * 24 + trem; ctx.fillStyle = i < S.n || S.fim ? '#8dfdb0' : '#2c2546'; ctx.beginPath(); ctx.arc(cx, y0 + 37, 7, 0, 7); ctx.fill(); ctx.strokeStyle = i < S.n || S.fim ? '#e8fff2' : '#8a83a8'; ctx.lineWidth = 1.5; ctx.stroke(); } }
  // o que fazer agora, ou o que deu errado
  centrado(dica, meio + trem, y0 + alt - 8 - nl * 6.5, larg - 20, 10, S.fim ? '#8dfdb0' : S.erro ? '#ffb0a0' : S.demo ? '#9fd0ff' : '#ece7ff', 13);
  if (P.seq && S.i && S.i < S.passos.length && !S.fim) { ctx.fillStyle = '#ffffff18'; ctx.fillRect(x + 12, y0 + alt - 4, larg - 24, 2); ctx.fillStyle = S.ocioso > JANELA * 0.6 ? '#ff8a6a' : C; ctx.fillRect(x + 12, y0 + alt - 4, (larg - 24) * (1 - S.ocioso / JANELA), 2); }
  if (S.demo && (t >> 4) % 2) text('DEMONSTRAÇÃO', meio, y0 + alt + 14, 11, '#9fd0ff', '#0a0818');
  else if (!S.i && !S.demo && !S.fim && !S.erro && S.t < 420) { const d = P.d || 'Faça os golpes na ordem, sem deixar o boneco descansar.', w = Math.min(cabe, 380); ctx.globalAlpha = clamp((420 - S.t) / 40, 0, 1); const m = J.quebras(d, w - 20, 10); card(meio - w / 2, y0 + alt + 5, w, 12 + m * 13, { dim: true, r: 7 }); centrado(d, meio, y0 + alt + 11 + m * 6.5, w - 20, 10, '#cfc8e4', 13); ctx.globalAlpha = 1; }
  ctx.restore();
}
function centrado(t, x, y, w, s, c, lh) { const L = ['']; ctx.font = 'bold ' + s + 'px "Trebuchet MS", Verdana, sans-serif'; for (const p of String(t).split(' ')) { const q = L[L.length - 1] ? L[L.length - 1] + ' ' + p : p; if (ctx.measureText(q).width > w && L[L.length - 1]) L.push(p); else L[L.length - 1] = q; } L.forEach((l, i) => text(l, x, y + (i - (L.length - 1) / 2) * lh, s, c, null)); }
const larguraDe = (t, s) => { ctx.font = 'bold ' + s + 'px "Trebuchet MS", Verdana, sans-serif'; return ctx.measureText(t).width; };
const encurta = (t, w, s) => { ctx.font = 'bold ' + s + 'px "Trebuchet MS", Verdana, sans-serif'; if (ctx.measureText(t).width <= w) return t; while (t.length > 4 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
const tecla = () => (J.padMode ? ' · Select' : J.touchMode ? '' : ' · Enter'); // no meio da luta o A do controle é o pulo; o exercício usa o Select
function botao(S, x, y, w, h, l, k) { card(x, y, w, h, { border: '#ffd27c88', r: h / 2 }); text(l, x + w / 2, y + h / 2 + 1, 9.5, '#ffe2ab', null); S.bt = { x: x * k - 6, y: y * k - 6, w: w * k + 12, h: h * k + 12 }; }

function pinta(t, cam) {
  const W = J.W, im = J.IMG.treino_sala; J.drawBackdrop(cam * 0.6 + 200, null, 'pano_lake');
  if (im) { const w = im.width * 2; for (let x = -(((cam % w) + w) % w); x < W; x += w) ctx.drawImage(im, R(x), GROUND + 14 - im.height * 2, w, im.height * 2); }
  for (const [x, y] of [[168, 95], [282, 95], [618, 95], [732, 95]]) halo(x - cam, y, 46 + sen(t / 13 + x) * 3, '#ffb060', 0.24); halo(374 - cam, 172, 26 + sen(t / 5) * 2, '#ffb050', 0.3);
  J.shade(0, 170, W, 150, '#07041a00', '#07041a77', true);
}
const FASE = {
  id: 97, nome: 'Sala de Treino', sub: '', tint: null, bg: 'pano_lake', len: LEN, endless: true, treino: 1, props: [], zones: [], chao: 'tatame_wall', moita: null, brilho: '#c8a05018', sair: 'Sair do treino', tema: 'treino',
  rotulo: () => 'Treino', logica, lance, entradas, pinta, porCima: painel, pips: () => null, saida: () => { const S = g0().sala; J.passagem(() => abre(S && S.k)); },
  menu: () => { const S = g0().sala; return [[S && S.modo === 'prova' ? 'Escolher outra prova' : 'Escolher uma prova', () => J.passagem(() => abre(S && S.k))], ['Boneco  ·  ' + (S && S.ataca ? 'Ataca' : 'Parado'), () => { if (S) S.ataca = !S.ataca; }]]; },
};

// ------------------------------------------------------------ entrada: faixa, herói e lista de provas
function desenhaFaixa(x, y, c, s = 1) { // nó de faixa com as duas pontas
  const b = (cor, a, d, w, h) => { ctx.fillStyle = cor; ctx.fillRect(R(x + a * s), R(y + d * s), R(w * s), R(h * s)); }; const e = '#0a0818', som = 'rgba(0,0,0,.28)', luz = 'rgba(255,255,255,.35)';
  b(e, -34, -6, 68, 12); b(c, -33, -5, 66, 10); b(som, -33, 1, 66, 4); b(luz, -33, -5, 66, 1); b(e, -13, 4, 9, 20); b(c, -12, 4, 7, 19); b(som, -7, 4, 2, 19); b(e, 5, 4, 9, 17); b(c, 6, 4, 7, 16); b(som, 11, 4, 2, 16); b(e, -9, -8, 18, 16); b(c, -8, -7, 16, 14); b(luz, -8, -7, 16, 2); b(som, -8, 3, 16, 4); b(som, -1, -7, 2, 14);
}
const entrada = {
  menu: true, t: 0, sel: 0, pg: 0,
  bg() { return [this.t * 0.2, 'rgba(40,20,20,.3)', 'pano_lake']; },
  port() { return [J.HEAD, [[14, 44, 172, 300, 2.1]], [[190, 44, 436, 300, 1.7]]]; },
  paginas: () => ['f', ...HEROES.filter((d) => (J.save.heroes || []).includes(d.key)).map((d) => d.key)],
  enter() { this.t = 0; },
  k() { return this.paginas()[this.pg] || 'f'; },
  ry(i, n) { return n > 6 ? 103 + i * 20.6 : 110 + i * 34; },
  vai(d) { const n = this.paginas().length; this.pg = (this.pg + d + n) % n; this.primeira(); sfx('ui'); },
  primeira() { const L = lista(this.k()), i = L.findIndex((p, j) => !feita(this.k(), j)); this.sel = i < 0 ? 0 : i; },
  update() {
    this.t++; const KP = J.KP, k = this.k(), n = lista(k).length;
    if (KP.up) { this.sel = (this.sel + n) % (n + 1); sfx('ui'); } if (KP.down) { this.sel = (this.sel + 1) % (n + 1); sfx('ui'); } if (KP.left) this.vai(-1); if (KP.right) this.vai(1);
    if (KP.pause) { J.setScene(J.cenas().dojoScene); return; }
    if (KP.tap) {
      const [x, y] = KP.tap; if (x < 100 && y < 44) { J.setScene(J.cenas().dojoScene); return; }
      if (y > 50 && y < 84) { if (x > 196 && x < 246) this.vai(-1); else if (x > 576) this.vai(1); }
      else if (x > 196 && x < 624 && y > 306 && y < 342) { this.sel = n; KP.ok = true; }
      else if (x > 196 && x < 624) for (let i = 0; i < n; i++) if (abs(y - this.ry(i, n)) < (n > 6 ? 10.3 : 17)) { if (this.sel === i || J.touchMode) KP.ok = true; this.sel = i; }
    }
    if ((KP.ok || KP.atk) && this.t > 8) { sfx('ui'); const s = this.sel, kk = this.k(); J.passagem(() => comeca(s < lista(kk).length ? kk : null, s)); }
  },
  draw() {
    J.drawBackdrop(this.t * 0.2, 'rgba(40,20,20,.3)', 'pano_lake'); J.veil('rgba(5,5,18,.62)'); J.menuHead('SALA DE TREINO', '‹ Dojo');
    const k = this.k(), d = HEROES.find((q) => q.key === k) || J.equipe()[0], L = lista(k), n = L.length, v = soma(bits(k)), tot = total(), f = faixa(tot), F = FAIXAS[f], prox = FAIXAS[f + 1], C = ELEM[d.elem];
    card(16, 48, 168, 294, { dim: true, border: '#ffd27c44', r: 10 }); desenhaFaixa(100, 76, F[1]); text('Faixa ' + F[0], 100, 111, 12, F[1] === '#4a4260' ? '#c8b8ff' : F[1], null);
    J.bar(34, 122, 132, 5, prox ? (tot - F[2]) / (prox[2] - F[2]) : 1, F[1]); text(prox ? tot + ' provas · ' + prox[0] + ' com ' + prox[2] : tot + ' provas: todas vencidas', 100, 137, 9, '#cfc8e4', null);
    halo(100, 250, 84, C, 0.4); const ps = ['cut', 'back', 'rush', 'finish', 'idle', 'lift', 'air', 'cast'], a = this.t % (ps.length * 40), key = ps[Math.floor(a / 40)]; J.paintHero(d, key, Math.min(7, Math.floor((a % 40) / 5)), 100, 304, 2);
    text(d.nome, 100, 318, 13, '#fff', null); text(d.titulo, 100, 332, 9.5, '#b4accf', null);
    card(196, 48, 428, 294, { dim: true, border: '#ffd27c44', r: 10 });
    for (const [x, q] of [[202, 3], [586, 1]]) { card(x, 54, 32, 28, { r: 9 }); J.seta(x + 16, 68, q, 1, '#ffe2ab', 1.6); }
    text(k === 'f' ? 'FUNDAMENTOS' : 'PROVAS DE ' + d.nome.toUpperCase(), 410, 63, 14, '#ffe2ab', null); text(v + ' de ' + n + (v === n ? ' · completas' : ' vencidas') + '   ·   página ' + (this.pg + 1) + ' de ' + this.paginas().length, 410, 78, 9, v === n ? '#8dfdb0' : '#b8b0d0', null);
    L.forEach((p, i) => {
      const y = this.ry(i, n), s = i === this.sel, ok = feita(k, i), h = n > 6 ? 19 : 31; card(204, y - h / 2, 412, h, { sel: s && !J.touchMode, done: ok, dim: !ok, r: 7 });
      text(ok ? '✓' : String(i + 1), 219, y + 1, 11, ok ? '#8dfdb0' : '#ffd24a', null); text(p.nome, 234, n > 6 ? y + 1 : y - 6, n > 6 ? 11 : 11.5, '#fff', null, 'left'); text(ok ? 'vencida' : '+' + ouroDe(k, i) + ' ouro', 606, n > 6 ? y + 1 : y - 6, 9.5, ok ? '#8dfdb0' : '#ffd24a', null, 'right');
      if (n > 6) { const t = p.conta ? p.conta[1] + '× ' + GOLPES[p.conta[0]][2].toLowerCase() : seq(p.seq || p.todos).map((id) => nomeDe(d, id)).filter((q, j, A) => A.indexOf(q) === j).slice(0, 3).join(', '); text(encurta(t, 210, 9), 538, y + 1, 9, '#a9a2c4', null, 'right'); }
      else mini(234, y + 7, seq(p.seq));
    });
    const s = this.sel === n; card(290, 311, 240, 25, { primary: true, sel: s, r: 12 }); text('Treino livre', 410, 324, 12, '#fff4dc', null);
    if (!J.PORT) J.hint(J.touchMode ? 'Toque numa prova para começar' : '↑↓ escolher · ← → trocar de herói · Z/Enter começar · Esc voltar', 410, 350);
  },
};
// a sequência em miniatura, na lista
function mini(x, y, L) { let ar = false; for (const id of L) { const [s, b] = GOLPES[id]; if (AR[id] && !ar) { ctx.fillStyle = '#7fc4e8'; ctx.beginPath(); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x + 8, y + 3); ctx.lineTo(x, y + 3); ctx.fill(); x += 12; } ar = !!AR[id]; for (const q of setas(s, 1)) { J.seta(R(x + 5), R(y), '↑→↓←'.indexOf(q), 0.9, '#ffe2ab'); x += 12; } const t = J.kn(b), w = larguraDe(t, 9); text(t, x + w / 2, y, 9, '#d8d0ee', null); x += w + 9; } }
function abre(k) { const i = entrada.paginas().indexOf(k); if (i >= 0) entrada.pg = i; entrada.primeira(); J.setScene(entrada); }

return { FASE, entrada, abre, comeca, monta, mostra, lista, FUND, PROVAS, FAIXAS, GOLPES, OURO, MAX, total, faixa, feita, marca, bits, estado: T, desenhaFaixa, perdeu, venceu };
};
