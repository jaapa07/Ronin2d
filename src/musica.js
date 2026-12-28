/* Ronin do Véu — trilha sonora autoral.
   Composição própria em escalas japonesas, tocada por síntese no navegador:
   cordas dedilhadas (koto, shamisen), friccionada (kokyū) e de vidro, shakuhachi, trompa de concha (horagai),
   baixo, coro, shō, sino de templo, bigorna e tambores (odaiko, okedo, shime, mokugyo).
   Nada é baixado: as notas são geradas uma vez e guardadas em cache.
   Três camadas acompanham o jogo: a base toca sempre, a de luta (1) sobe com os inimigos
   e a de clímax (2) entra quando o estilo está alto ou o chefe já perdeu metade da vida. */
window.RoninMusica = (() => {
  let AC = null, wet = null, cur = null, timer = null, vol = null, on = true, duck = 1, inten = 1, clima = 0, asked;
  const cache = new Map();
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ------------------------------------------------------------ instrumentos
  // contas puras, sem usar nada de fora: roda igual aqui e no trabalhador (obreiro.js), que gera as notas fora do quadro do jogo
  function Luthier() {
  let SR = 44100; const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function make(seconds, fill, div = 1) {
    const sr = SR / div, n = Math.ceil(seconds * sr), d = new Float32Array(n);
    fill(d, sr, n);
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
    const fade = Math.min(n, sr * 0.03 | 0);
    for (let i = 0; i < n; i++) { d[i] *= 0.9 / (pk || 1); if (i > n - fade) d[i] *= (n - i) / fade; }
    return { d, sr };
  }
  // corda dedilhada com atraso fracionário (afinação precisa em qualquer nota)
  // na meia taxa, o filtro que amortece a corda pesa menos (q): a perda dos agudos por segundo fica igual
  function string(f, seconds, bright, damp, buzz, div = 1) {
    const q = div === 2 ? 0.067 : 0.5;
    return make(seconds, (d, sr, n) => {
      let L = sr / f - q, N = Math.floor(L), fr = L - N;
      if (fr < 0.1) { N -= 1; fr += 1; }
      const C = (1 - fr) / (1 + fr), buf = new Float32Array(N), a = Math.exp(-2 * Math.PI * (1200 + 9000 * bright) / sr);
      let s = 0; for (let i = 0; i < N; i++) { s = (1 - a) * (Math.random() * 2 - 1) + a * s; buf[i] = s; }
      let idx = 0, last = 0, ax = 0, ay = 0;
      for (let i = 0; i < n; i++) {
        const x = buf[idx], avg = damp * ((1 - q) * x + q * last); last = x;
        const ap = C * avg + ax - C * ay; ax = avg; ay = ap;
        buf[idx] = ap; idx = (idx + 1) % N;
        d[i] = buzz ? Math.tanh(x * (1 + buzz)) : x;
      }
    }, div);
  }
  function flute(f) {
    return make(3, (d, sr, n) => {
      let ph = 0, low = 0, band = 0;
      const F = 2 * Math.sin(Math.PI * Math.min(5000, f * 2) / sr);
      for (let i = 0; i < n; i++) {
        const t = i / sr, vib = 1 + 0.006 * Math.min(1, Math.max(0, (t - 0.25) / 0.4)) * Math.sin(2 * Math.PI * 5.2 * t);
        ph += 2 * Math.PI * f * vib / sr;
        const nz = Math.random() * 2 - 1; low += F * band; const high = nz - low - 0.5 * band; band += F * high;
        const att = Math.min(1, t / 0.07), body = att * (0.78 + 0.22 * Math.exp(-t / 0.4)) * Math.exp(-t / 9);
        d[i] = body * (Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.07 * Math.sin(3 * ph)) + band * (0.05 + 0.3 * Math.exp(-t / 0.06)) * att;
      }
    }, 2);
  }
  // onda de um período com os harmônicos dados, lida com interpolação
  function tabela(H) { const T = new Float32Array(1025); for (let i = 0; i <= 1024; i++) { let v = 0; for (let k = 0; k < H.length; k++) v += H[k] * Math.sin(2 * Math.PI * (k + 1) * i / 1024); T[i] = v; } return T; }
  const le = (T, f) => { const x = (f - Math.floor(f)) * 1024, i = x | 0; return T[i] + (T[i + 1] - T[i]) * (x - i); };
  // kokyū: corda friccionada; o corpo realça três regiões e o vibrato chega depois do ataque
  function arco(f) {
    const H = [], pico = (q, c, l) => Math.exp(-(((q - c) / l) ** 2));
    for (let k = 1; k <= 20 && k * f < 9000; k++) { const q = k * f; H.push((0.55 + 1.5 * pico(q, 620, 260) + 1.1 * pico(q, 1500, 420) + 0.5 * pico(q, 2900, 700)) / Math.pow(k, 1.1)); }
    const T = tabela(H);
    return make(3, (d, sr, n) => {
      let ph = 0, lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, v = Math.min(1, Math.max(0, (t - 0.28) / 0.5));
        ph += f * (1 - 0.02 * Math.exp(-t / 0.045) + 0.0085 * v * Math.sin(2 * Math.PI * 5.7 * t)) / sr; lp += 0.3 * (Math.random() * 2 - 1 - lp);
        d[i] = Math.min(1, t / 0.08) * (0.82 + 0.18 * Math.exp(-t / 0.5)) * (le(T, ph) + 0.14 * lp * (0.35 + Math.exp(-t / 0.07)));
      }
    }, 2);
  }
  // horagai: trompa de concha; quanto mais forte o sopro, mais harmônicos
  function horagai(f) {
    const claro = [], escuro = tabela([1, 0.35, 0.1]); for (let k = 1; k <= 16 && k * f < 7000; k++) claro.push(Math.pow(k, 0.35) * Math.exp(-((k * f) / 1500)) * 1.6 / Math.sqrt(k));
    const T = tabela(claro);
    return make(3, (d, sr, n) => {
      let ph = 0, lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, e = Math.min(1, t / 0.13) * (0.8 + 0.2 * Math.exp(-t / 0.35)), br = e * e * (0.85 + 0.1 * Math.sin(2 * Math.PI * 4.6 * t));
        ph += f * (1 - 0.035 * Math.exp(-t / 0.06) + 0.004 * Math.min(1, t) * Math.sin(2 * Math.PI * 4.9 * t)) / sr; lp += 0.12 * (Math.random() * 2 - 1 - lp);
        d[i] = e * (le(escuro, ph) * (1 - br * 0.6) + le(T, ph) * br + 0.35 * lp * Math.exp(-t / 0.09));
      }
    }, 2);
  }
  // sino de templo: batimento lento entre parciais quase iguais
  function sino(f) {
    const P = [[0.5, 1, 5], [0.503, 0.6, 4.2], [1, 0.9, 3.2], [1.19, 0.55, 2.2], [1.5, 0.35, 1.6], [2, 0.5, 1.5], [2.007, 0.3, 1.2], [2.67, 0.25, 0.8], [3.01, 0.2, 0.6], [4.1, 0.14, 0.35]];
    return make(5, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (const [r, a, q] of P) v += a * Math.sin(2 * Math.PI * f * r * t) * Math.exp(-t / q); d[i] = v * Math.min(1, t / 0.004) + (Math.random() * 2 - 1) * 0.5 * Math.exp(-t / 0.006); } }, 4);
  }
  // vidro: caixinha de música, com um estalo metálico que some logo
  function vidro(f) {
    return make(1.9, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr, w = 2 * Math.PI * f * t; d[i] = Math.min(1, t / 0.002) * (Math.sin(w + 1.1 * Math.exp(-t / 0.09) * Math.sin(3.01 * w)) * Math.exp(-t / 0.55) + 0.28 * Math.sin(2.003 * w) * Math.exp(-t / 0.3)); } }, 2);
  }
  function bass(f) {
    return make(1.4, (d, sr, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / sr, e = Math.min(1, t / 0.004) * Math.exp(-t / 0.38), w = 2 * Math.PI * f * t;
        d[i] = e * (Math.sin(w) + 0.45 * Math.sin(2 * w) + 0.2 * Math.sin(3 * w) + 0.08 * Math.sin(4 * w));
      }
    }, 2);
  }
  const DRUM = {
    odaiko: () => make(1.3, (d, sr, n) => {
      let ph = 0, lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, f = 48 + 70 * Math.exp(-t / 0.045); ph += 2 * Math.PI * f / sr;
        lp += 0.08 * ((Math.random() * 2 - 1) - lp);
        d[i] = Math.sin(ph) * Math.exp(-t / 0.42) + 0.6 * Math.sin(2 * Math.PI * 205 * t) * Math.exp(-t / 0.08) + 0.3 * Math.sin(2 * Math.PI * 410 * t) * Math.exp(-t / 0.03) + 1.4 * lp * Math.exp(-t / 0.03);
      }
    }),
    okedo: () => make(0.6, (d, sr, n) => {
      let ph = 0, lp = 0;
      for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (98 + 75 * Math.exp(-t / 0.028)) / sr; lp += 0.2 * (Math.random() * 2 - 1 - lp);
        d[i] = Math.sin(ph) * Math.exp(-t / 0.16) + 0.35 * Math.sin(2 * Math.PI * 262 * t) * Math.exp(-t / 0.05) + 1.1 * lp * Math.exp(-t / 0.018); }
    }),
    mokugyo: () => make(0.22, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (318 + 60 * Math.exp(-t / 0.012)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.05) + 0.35 * Math.sin(2.47 * ph) * Math.exp(-t / 0.022) + 0.2 * (Math.random() * 2 - 1) * Math.exp(-t / 0.003); } }),
    bigorna: () => make(0.9, (d, sr, n) => {
      const P = [[1130, 1, 0.3], [1718, 0.7, 0.22], [2466, 0.8, 0.16], [3390, 0.5, 0.1], [4820, 0.45, 0.07], [6750, 0.3, 0.04]];
      for (let i = 0; i < n; i++) { const t = i / sr; let v = (Math.random() * 2 - 1) * 1.2 * Math.exp(-t / 0.003); for (const [f, a, q] of P) v += a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / q); d[i] = v; }
    }),
    suzu: () => make(0.4, (d, sr, n) => {
      const G = [0, 0.016, 0.031, 0.052, 0.078], F = [5230, 6110, 7040, 8230, 6620];
      for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (let k = 0; k < 5; k++) { const q = t - G[k]; if (q > 0) v += Math.sin(2 * Math.PI * F[k] * q) * Math.exp(-q / 0.06) * (1 - k * 0.12); } d[i] = v; }
    }),
    shime: () => make(0.35, (d, sr, n) => {
      let lo = 0, b = 0; const F = 2 * Math.sin(Math.PI * 1900 / sr);
      for (let i = 0; i < n; i++) {
        const t = i / sr, nz = Math.random() * 2 - 1; lo += F * b; b += F * (nz - lo - 0.6 * b);
        d[i] = Math.sin(2 * Math.PI * (370 + 60 * Math.exp(-t / 0.01)) * t) * Math.exp(-t / 0.08) + 0.6 * b * Math.exp(-t / 0.035);
      }
    }),
    kane: () => make(1.8, (d, sr, n) => {
      const R = [1, 2.41, 3.93, 5.32, 6.84], D = [0.9, 0.5, 0.35, 0.22, 0.15];
      for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (let k = 0; k < 5; k++) v += Math.sin(2 * Math.PI * 1180 * R[k] * t) * Math.exp(-t / D[k]) / (k + 1); d[i] = v; }
    }),
    chappa: () => make(0.4, (d, sr, n) => {
      let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, nz = Math.random() * 2 - 1; lp += 0.35 * (nz - lp);
        d[i] = (nz - lp) * Math.exp(-t / 0.11) + 0.25 * (Math.sin(2 * Math.PI * 3150 * t) + Math.sin(2 * Math.PI * 4720 * t) + Math.sin(2 * Math.PI * 6080 * t)) * Math.exp(-t / 0.07); }
    }),
    hyoshigi: () => make(0.16, (d, sr, n) => {
      for (let i = 0; i < n; i++) { const t = i / sr; d[i] = Math.sin(2 * Math.PI * 1650 * t) * Math.exp(-t / 0.025) + 0.6 * Math.sin(2 * Math.PI * 2380 * t) * Math.exp(-t / 0.014) + (Math.random() * 2 - 1) * Math.exp(-t / 0.004); }
    }),
  };
  const TOM = { koto: (f) => string(f, 2.4, 0.55, 0.9985, 0, 2), shamisen: (f) => string(f, 1.1, 0.95, 0.993, 0.8), flute, arco, horagai, sino, vidro, bass };
  return { DRUM, gera(inst, m, sr) { SR = sr; return DRUM[inst] ? DRUM[inst]() : TOM[inst](mtof(m)); } };
  }
  const oficina = Luthier(), DRUM = oficina.DRUM;
  const ACORDE = { pad: 1, coro: 1, sho: 1 }, SOPRO = { flute: 1, arco: 1, horagai: 1 }; // acordes contínuos; instrumentos que seguram a nota
  const CABE = 160; // notas na memória; passando disso, saem as que não tocam há mais tempo
  function guarda(k, q) {
    const b = AC.createBuffer(1, q.d.length, q.sr); if (b.copyToChannel) b.copyToChannel(q.d, 0); else b.getChannelData(0).set(q.d);
    cache.set(k, b); if (cache.size > CABE) cache.delete(cache.keys().next().value); return b;
  }
  function sample(inst, m) {
    const k = inst + m, b = cache.get(k); if (!b) return guarda(k, oficina.gera(inst, m, AC.sampleRate));
    cache.delete(k); cache.set(k, b); return b;
  }

  // ------------------------------------------------------------ fila de notas: três de cada vez no trabalhador, para a ordem poder mudar no caminho
  let espera = [], obreiro = null, agora = false; const voando = new Map(), chegou = new Map();
  const vivo = () => !!obreiro && obreiro.vivo;
  function contrata() {
    if (obreiro || !window.RoninObreiro) return;
    obreiro = RoninObreiro('const L=(' + Luthier + ')();onmessage=(e)=>{if(e.data==="oi"){postMessage("pronto");return}const[i,m,sr]=e.data,q=L.gera(i,m,sr);postMessage([i,m,q],[q.d.buffer])}', ([i, m, q]) => {
      const k = i + m, L = chegou.get(k); voando.delete(k); if (!cache.has(k)) guarda(k, q); if (L) { chegou.delete(k); for (const f of L) f(); } despacha();
    }, () => { espera = [...voando.values(), ...espera]; voando.clear(); chegou.clear(); }); // caiu: o que faltava volta para a fila e nasce no quadro
  }
  function despacha() {
    while (vivo() && voando.size < 3 && espera.length) { const e = espera.shift(), k = e[0] + e[1]; if (cache.has(k) || voando.has(k)) continue; voando.set(k, e); obreiro.manda([e[0], e[1], AC.sampleRate]); }
  }
  // a nota pronta; se ainda não nasceu, passa na frente e avisa quando chegar. Sem trabalhador, nasce na hora
  function pega(inst, m, depois) {
    const k = inst + m; if (agora || cache.has(k) || !vivo()) return sample(inst, m);
    if (!voando.has(k)) { espera = espera.filter((e) => e[0] + e[1] !== k); espera.unshift([inst, m]); }
    if (!chegou.has(k)) chegou.set(k, []); chegou.get(k).push(depois); despacha(); return null;
  }
  function reverb() {
    const sr = AC.sampleRate, n = sr * 2.2 | 0, b = AC.createBuffer(2, n, sr), cai = Math.exp(-1 / (0.55 * sr)), abre = 0.4 / sr, sobe = sr * 0.012 | 0;
    let z = 0x2545f491; // ruído por deslocamento de bits: bem mais leve que sortear 230 mil números
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0, e = 1, k = 0.85;
      for (let i = 0; i < n; i++) { z ^= z << 13; z ^= z >>> 17; z ^= z << 5; lp += k * (z / 2147483648 - lp); if (k > 0.05) k -= abre; e *= cai; d[i] = lp * e * (i < sobe ? i / sobe : 1); } }
    const cv = AC.createConvolver(); cv.buffer = b; return cv;
  }

  // ------------------------------------------------------------ composição
  // Cada parte: instrumento, volume, oitava (semitons), camada, envio para o reverb e compassos de 16 semicolcheias.
  // Notas: '1'..'9','a'..'f' = graus da escala (1 = tônica); '-' prolonga; '.' pausa. Tambores: 'X' forte, 'x' fraco, 'r' rufo.
  // Pad, coro e shō: um caractere por compasso (fundamental do acorde) ou uma lista de acordes, com '|' para dividir o compasso.
  // passos: semicolcheias por compasso (12 = valsa); ginga: atraso das semicolcheias fracas; alt: escala de um compasso só.
  const HIRA = [0, 2, 3, 7, 8], YO = [0, 2, 5, 7, 9], INSEN = [0, 1, 5, 7, 10], IN = [0, 1, 5, 7, 8], IWATO = [0, 1, 5, 6, 10];
  const RITSU = [0, 2, 5, 7, 10], MINYO = [0, 3, 5, 7, 10], MENOR = [0, 2, 3, 5, 7, 8, 10], HARM = [0, 2, 3, 5, 7, 8, 11];
  const R = (s, n) => Array(n).fill(s), E = '................', V = '............';
  const baixo = (d, g) => [...g].map((q, i) => (Array.isArray(d) ? d[i % d.length] : d).replace(/1/g, q)); // desenho rítmico na fundamental de cada compasso
  const arp = (d, A) => A.map((a, i) => (Array.isArray(d) ? d[i % d.length] : d).replace(/[1-9]/g, (q) => a[q - 1] || '.')); // dedilhado sobre as notas de cada acorde
  const nota1 = (g) => [...g].map((q) => q + E.slice(1));
  const NEVE = ['1469', '1469', '358a', '4689', '2479', '2479', '1469', '1469', '4689', '4689', '358a', '358a', '2479', '2479', '1469', '2479'];
  const FORJA = ['146', '146|56a', '146', '257', '146', '257|146', '368', '469', '146', '56a|257', '368', '257', '56a', '469', '257', '469'];
  const VALSA = ['135', '135', '68a', '68a', '468', '468', '579', '579', '135', '135', '357', '357', '468', '579', '135', '135', '68a', '68a', '357', '357', '468', '468', '579', '579'];
  const ROSTO = ['158', '158', '158', '468|579', '68a', '79b', '8ac', '579', '135', '357', '68a|79b', '158', '68a|79b', '468', '35a|79b', '158', '135', '135', '68a', '68a', '468', '135', '579', '579'];
  const PASSO = ['1469', '358a', '2479', '1469', '469b', '358a', '2479', '1469'];
  const FERRO = ['146', '146', '146', '469', '146', '146', '368', '257', '146', '146', '368', '469', '568', '469', '257', '469'];
  const SUBIDA = ['146', '257', '368', '479', '368', '479', '58a', '69b', '146', '58a', '368', '257', '146', '257', '368', '479'];
  const TRACKS = {
    // "Lua sobre o Véu" — menus
    titulo: { bpm: 72, root: 50, scale: HIRA, bars: 8, parts: [
      { i: 'koto', v: 0.42, o: 0, send: 0.5, p: ['1.4.6.4.8.6.4.6.', '1.4.6.4.9.8.6.4.', '3.5.8.5.a.8.5.8.', '2.4.7.4.9.7.4.7.', '4.6.9.6.b.9.6.9.', '3.6.8.6.a.8.6.8.', '2.4.7.4.9.7.6.4.', '1.4.6.9.b...6...'] },
      { i: 'flute', v: 0.36, o: 12, send: 0.6, p: ['6-------5---4---', '3-------4-------', '5---6---7-------', '6---------------', '8-------7---6---', '5-------6---4---', '3---4---5---7---', '6---------------'] },
      { i: 'pad', v: 0.09, o: 12, send: 0.7, p: '11324321' },
      { i: 'bass', v: 0.35, o: -12, send: 0.2, p: ['1' + E.slice(1), '1' + E.slice(1), '3' + E.slice(1), '2' + E.slice(1), '4' + E.slice(1), '3' + E.slice(1), '2' + E.slice(1), '1' + E.slice(1)] },
      { i: 'kane', v: 0.18, send: 0.8, p: ['x' + E.slice(1), E, E, E, 'x' + E.slice(1), E, E, E] },
    ] },
    // "Lanternas" — vilas
    vila: { bpm: 100, root: 55, scale: YO, bars: 8, parts: [
      { i: 'shamisen', v: 0.36, o: 0, send: 0.3, p: ['1.3.4.3.6.4.3.4.', '1.3.4.3.7.6.4.3.', '3.4.6.4.8.6.4.6.', '2.4.5.4.7.5.4.2.', '4.6.8.6.9.8.6.4.', '3.6.8.6.a.8.6.8.', '2.4.6.4.7.6.4.2.', '1.3.4.6.8...6...'] },
      { i: 'flute', v: 0.34, o: 12, send: 0.5, p: ['5-4-3---1-2-3---', '5-6-8---6-5-3---', '4-5-6---8-6-5---', '4-----3-2-------', '6-8-9---8-6-5---', '6-5-3---5-6-8---', '9-8-6---5-4-3---', '1---------------'] },
      { i: 'bass', v: 0.4, o: -12, send: 0.15, p: ['1.......4.......', '1.......4.......', '3.......4.......', '2.......4.......', '4.......6.......', '3.......6.......', '2.......4.......', '1.......1.......'] },
      { i: 'pad', v: 0.06, o: 12, send: 0.6, p: '11324321' },
      { i: 'hyoshigi', v: 0.22, send: 0.3, p: R('x.......x.......', 8) },
      { i: 'shime', v: 0.22, send: 0.3, p: R('....x.......x.x.', 8) },
    ] },
    // "Lâmina Rubra" — capítulo 1
    batalha1: { bpm: 138, root: 52, scale: INSEN, bars: 8, parts: [
      { i: 'shamisen', v: 0.4, o: 0, send: 0.2, p: ['1.1.3.1.4.1.5.4.', '1.1.3.1.4.3.2.1.', '1.1.3.1.4.1.6.5.', '4.4.3.4.5.4.3.2.', '6.6.5.6.8.6.5.4.', '6.6.5.6.9.8.6.5.', '4.4.3.4.6.5.4.3.', '2.2.1.2.3.2.1...'] },
      { i: 'bass', v: 0.38, o: -12, send: 0.1, p: ['1.....1.1.....1.', '1.....1.1.....1.', '1.....1.1.....1.', '4.....4.3.....2.', '6.....6.5.....4.', '6.....6.5.....4.', '4.....4.3.....3.', '2.....2.1.......'] },
      { i: 'odaiko', v: 0.6, send: 0.25, layer: 1, p: ['X.....x.X.....x.', 'X.....x.X.....x.', 'X.....x.X.....x.', 'X.....x.X.x.X.X.', 'X..x..x.X..x..x.', 'X..x..x.X..x..x.', 'X..x..x.X..x..x.', 'X.x.X.x.X.X.XX.X'] },
      { i: 'shime', v: 0.32, send: 0.2, layer: 1, p: [...R('..x...x...x.x.x.', 4), ...R('..x.x.x...x.xxx.', 4)] },
      { i: 'hyoshigi', v: 0.2, send: 0.3, p: R('....x.......x...', 8) },
      { i: 'chappa', v: 0.16, send: 0.3, layer: 1, p: [...R('..x...x...x...x.', 4), ...R('x.x.x.x.x.x.x.x.', 4)] },
      { i: 'flute', v: 0.34, o: 12, send: 0.45, layer: 1, p: [E, E, E, E, '6---5-4-6---8---', '9---8-6-5---4---', '6---8-9-a---9-8-', '6---------------'] },
      { i: 'kane', v: 0.2, send: 0.7, p: [E, E, E, E, 'X' + E.slice(1), E, E, E] },
      { i: 'arco', v: 0.17, o: 0, send: 0.45, layer: 2, p: ['6---------------', '6-------8-------', '9---------------', '8-------6-------', 'b---------------', 'b-------9-------', '8---------------', '7-------6-------'] },
      { i: 'okedo', v: 0.32, send: 0.25, layer: 2, p: R('..xx..xx..xx.xrr', 8) },
    ] },
    // "Universo do Véu" — capítulo 2 e Arena
    batalha2: { bpm: 124, root: 50, scale: IN, bars: 8, parts: [
      { i: 'koto', v: 0.36, o: 0, send: 0.45, p: ['1.6.4.6.5.6.4.6.', '1.6.4.6.7.6.5.4.', '3.8.6.8.9.8.6.8.', '2.7.5.7.6.7.5.4.', '4.9.8.9.a.9.8.6.', '3.8.6.8.9.8.6.5.', '2.7.5.7.8.7.5.4.', '1.6.4.6.5.4.2.1.'] },
      { i: 'bass', v: 0.36, o: -12, send: 0.1, p: ['1.......1...1...', '1.......1...1...', '3.......3...3...', '2.......2...2...', '4.......4...4...', '3.......3...3...', '2.......2...2...', '1.......1...1...'] },
      { i: 'pad', v: 0.08, o: 12, send: 0.7, p: '11324321' },
      { i: 'odaiko', v: 0.55, send: 0.3, layer: 1, p: [...R('X.......X..x....', 4), ...R('X...x...X..x.x..', 4)] },
      { i: 'shime', v: 0.28, send: 0.25, layer: 1, p: R('....x..x....x.xx', 8) },
      { i: 'chappa', v: 0.14, send: 0.35, layer: 1, p: R('......x.......x.', 8) },
      { i: 'kane', v: 0.16, send: 0.8, p: ['x' + E.slice(1), E, 'x' + E.slice(1), E, 'x' + E.slice(1), E, 'x' + E.slice(1), E] },
      { i: 'flute', v: 0.32, o: 12, send: 0.55, layer: 1, p: ['6-------5-4-----', '3-------4-------', '8-------6-5-----', '7---------------', '9-------8-6-----', '8---6---5-------', '7---5---4---2---', '1---------------'] },
      { i: 'arco', v: 0.17, o: 0, send: 0.5, layer: 2, p: ['6---------------', '6-------9-------', '8---------------', '7-------9-------', '9---------------', '8-------6-------', '7---------------', '6---------------'] },
      { i: 'okedo', v: 0.32, send: 0.3, layer: 2, p: R('..x..x..x.x.xxrr', 8) },
      { i: 'vidro', v: 0.1, o: 24, send: 0.7, layer: 2, p: arp('1.2.3.2.1.2.3.2.', ['146', '146', '368', '257', '469', '368', '257', '146']) },
    ] },
    // "Sombra do Shogun" — chefes
    chefe: { vol: 0.92, bpm: 152, root: 49, scale: IWATO, bars: 8, parts: [
      { i: 'shamisen', v: 0.42, o: 0, send: 0.2, p: ['1.1.2.1.1.1.4.3.', '1.1.2.1.6.5.4.3.', '1.1.2.1.1.1.4.3.', '4.4.3.4.2.2.1...', '6.6.7.6.6.6.9.8.', '6.6.7.6.b.a.9.8.', '4.4.5.4.4.4.7.6.', '2.2.3.2.1.1.1...'] },
      { i: 'bass', v: 0.4, o: -12, send: 0.1, p: ['1.1.1.1.1.1.4.3.', '1.1.1.1.1.1.4.3.', '1.1.1.1.1.1.4.3.', '4.4.4.4.2.2.1...', '1.1.1.1.1.1.4.3.', '1.1.1.1.1.1.4.3.', '4.4.4.4.4.4.6.5.', '2.2.2.2.1.1.1...'] },
      { i: 'odaiko', v: 0.65, send: 0.25, layer: 1, p: [...R('X.x.X.x.X.x.X.xx', 4), ...R('X.xXX.x.X.xXX.x.', 4)] },
      { i: 'shime', v: 0.34, send: 0.2, layer: 1, p: [...R('..x...x...x...xx', 4), ...R('xxx.xxx.xxx.x.x.', 4)] },
      { i: 'chappa', v: 0.15, send: 0.3, layer: 1, p: [...R('..x...x...x...x.', 4), ...R('x.x.x.x.x.x.x.x.', 4)] },
      { i: 'kane', v: 0.24, send: 0.7, layer: 1, p: ['X' + E.slice(1), E, E, E, 'X.......X.......', 'X.......X.......', 'X.......X.......', 'X.......X.......'] },
      { i: 'pad', v: 0.09, o: 0, send: 0.5, p: '11146642' },
      { i: 'flute', v: 0.34, o: 12, send: 0.45, layer: 1, p: [E, E, E, E, 'b---a---9---8---', '6-------7---6---', '8---9---a---9---', '6---------------'] },
      { i: 'coro', v: 0.09, o: 12, send: 0.5, layer: 2, p: ['136', '136', '136', '358', '136', '136', '358', '257'] },
      { i: 'horagai', v: 0.3, o: 0, send: 0.5, layer: 2, p: ['6---------------', '6-------8-------', '6---------------', '3---------------', '6---------------', '6-------8-------', '8---------------', '7-------6-------'] },
      { i: 'okedo', v: 0.34, send: 0.2, layer: 2, p: R('x.xx.xx.x.xx.xrr', 8) },
    ] },
    // "Estrada das Lanternas" — mapa e placar
    mapa: { vol: 1.3, bpm: 88, root: 52, scale: RITSU, bars: 16, parts: [
      { i: 'koto', v: 0.34, o: 0, send: 0.5, p: arp(['1...2.3.4.3.2.3.', '1...3.2.4.2.3.2.'], [...PASSO, ...PASSO]) },
      { i: 'flute', v: 0.24, o: 12, send: 0.6, p: [E, '........6-7-8---', '9-------8---7---', '6---------------', '........8-9-a---', 'b-------a---9---', '8---7---4---7---', '6---------------', '6---4---3---4---', '3-------5-------', '4-------7---9---', '8---7---6-------', 'b---a-9-8---9---', 'a-------8---5---', '4---7---9---7---', '6---------------'] },
      { i: 'bass', v: 0.34, o: -12, send: 0.15, p: baixo('1.......1...1...', '1541134115411341') },
      { i: 'sho', v: 0.035, o: 12, send: 0.7, p: [...PASSO, ...PASSO].map((q) => q.slice(1)) },
      { i: 'hyoshigi', v: 0.18, send: 0.4, p: R('x.......x.....x.', 16) },
      { i: 'suzu', v: 0.13, send: 0.5, p: R('....x.......x...', 16) },
    ] },
    // "Passo a Passo" — sala de treino
    treino: { vol: 1.35, bpm: 96, root: 55, scale: YO, bars: 8, ginga: 0.2, parts: [
      { i: 'shamisen', v: 0.36, o: 0, send: 0.25, p: ['1...3.4...3.1...', '2...3.5.4.3.2...', '1...3.4...6.5...', '4...3.2...1.....', '6...5.4...3.4...', '5...4.3...2.3...', '4.3.2.1.2.3.4.5.', '4...2...1.......'] },
      { i: 'koto', v: 0.36, o: 0, send: 0.5, p: ['........6.8.9...', '............8.7.', '........8.9.a...', '......6.8.9.6...', '....9...a.9.8...', '....8...9.8.7...', '6...............', '......4.6.8.6...'] },
      { i: 'bass', v: 0.38, o: -12, send: 0.1, p: baixo('1.....1.1.......', '12141341') },
      { i: 'mokugyo', v: 0.3, send: 0.25, p: R('x...x...x...x.x.', 8) },
      { i: 'hyoshigi', v: 0.18, send: 0.35, p: [E, E, E, '............x...', E, E, E, '........x...x...'] },
      { i: 'okedo', v: 0.34, send: 0.25, layer: 1, p: R('X..x..x...x.x...', 8) },
      { i: 'shime', v: 0.2, send: 0.2, layer: 1, p: R('x.x.xxx.x.x.xxx.', 8) },
      { i: 'flute', v: 0.22, o: 12, send: 0.5, layer: 2, p: ['6---8---9-------', '8---7-----------', '6---8---a-------', '9---------------', 'a---9---8---6---', '8---7---6---5---', '4---6---7---9---', '6---------------'] },
    ] },
    // "Neve no Passo" — fase 8
    neve: { bpm: 96, root: 50, scale: HIRA, bars: 16, parts: [
      { i: 'sho', v: 0.05, o: 12, send: 0.8, p: NEVE.map((q) => q.slice(0, 3)) },
      { i: 'koto', v: 0.34, o: 0, send: 0.5, p: arp(['1...2...3.2.4.2.', '1...2...4...3.2.'], NEVE) },
      { i: 'vidro', v: 0.13, o: 24, send: 0.8, p: arp(['....4.....3.....', '..3.......4...2.'], NEVE) },
      { i: 'bass', v: 0.36, o: -12, send: 0.15, p: baixo('1.......1.....1.', '1154441111554414') },
      { i: 'suzu', v: 0.14, send: 0.5, p: R('x...x...x...x...', 16) },
      { i: 'flute', v: 0.32, o: 12, send: 0.65, p: [E, '............6-7-', '8-------6---5---', '4---------------', '............4-6-', '7-------6---4---', '3-------4-------', E, '9-------8---7---', '6-------5---4---', '5---6---8-------', 'a-------9---8---', '7-------4---6---', '6---5---4-------', '6---------------', E] },
      { i: 'odaiko', v: 0.58, send: 0.3, layer: 1, p: [...R('X.......x.X.....', 8), ...R('X..x....X.x...x.', 8)] },
      { i: 'okedo', v: 0.34, send: 0.25, layer: 1, p: [...R('....x..x....x.x.', 7), '....x..x..x.xxrr', ...R('..x.x..x..x.x.xx', 7), '..x.x..x..xxxxrr'] },
      { i: 'shime', v: 0.2, send: 0.2, layer: 1, p: R('x.xxx.xxx.xxx.xx', 16) },
      { i: 'chappa', v: 0.16, send: 0.35, layer: 1, p: R('....x.......x...', 16) },
      { i: 'kane', v: 0.16, send: 0.8, layer: 1, p: ['x' + E.slice(1), E, E, E, E, E, E, E, 'X' + E.slice(1), E, E, E, 'x' + E.slice(1), E, E, E] },
      { i: 'arco', v: 0.2, o: 12, send: 0.5, layer: 2, p: ['4---------------', '4-------6-------', '5---------------', '1-------3-------', '4---------------', '4-------2-------', '1---------------', '1-------4-------', '6---------------', '4-------3-------', '3-------5-------', '8---------------', '4---------------', '4-------2-------', '1-------4-------', '4---------------'] },
    ] },
    // "Martelo sem Dono" — fase 9: a bigorna nunca para
    forja: { vol: 0.92, bpm: 132, root: 45, scale: IN, bars: 16, parts: [
      { i: 'bigorna', v: 0.22, send: 0.4, p: Array(4).fill([...R('X..x..x.X..x..x.', 3), 'X..x..x.X.x.x.xx']).flat() },
      { i: 'shamisen', v: 0.42, o: 0, send: 0.2, p: ['1.1.2.1.6.1.2.1.', '1.1.2.1.5.4.2.1.', '1.1.2.1.6.1.7.6.', '5.4.3.4.2.2.1...', '1.1.2.1.6.1.2.1.', '1.1.2.1.5.4.2.1.', '3.3.4.3.8.3.4.3.', '4.4.5.4.9.4.6.4.', '6.6.7.6.b.6.7.6.', '6.6.7.6.a.9.7.6.', '8.8.9.8.d.8.9.8.', 'a.9.8.7.6.5.4.2.', '5.5.6.5.a.5.6.5.', '4.4.5.4.9.4.5.4.', '2.2.3.2.7.2.3.2.', '4.4.4.5.4.2.1.2.'] },
      { i: 'bass', v: 0.42, o: -12, send: 0.1, p: baixo('1..1..1.1..1..1.', '1112113411325424').map((r, k) => (k === 5 ? '2..2..2.1..1..1.' : k === 9 ? '5..5..5.2..2..2.' : r)) },
      { i: 'pad', v: 0.05, o: 0, send: 0.6, p: FORJA },
      { i: 'odaiko', v: 0.62, send: 0.25, layer: 1, p: Array(4).fill([...R('X..x..x.X..x..x.', 3), 'X..x..X.x.X.XxXX']).flat() },
      { i: 'okedo', v: 0.34, send: 0.2, layer: 1, p: [...R('..x..x.x..x..xxx', 7), '..x..x.xx.xxxxrr', ...R('.xx.xx.x.xx.xxxx', 7), 'xxx.xxx.xxxxrrrr'] },
      { i: 'shime', v: 0.22, send: 0.2, layer: 1, p: R('x.xx.xx.x.xx.xx.', 16) },
      { i: 'chappa', v: 0.17, send: 0.3, layer: 1, p: [...R('........x.......', 8), ...R('x...x...x...x...', 8)] },
      { i: 'kane', v: 0.18, send: 0.7, layer: 1, p: Array(4).fill(['X' + E.slice(1), E, E, E]).flat() },
      { i: 'horagai', v: 0.36, o: 12, send: 0.5, layer: 1, p: [E, E, E, E, '1---------------', '2-------1-------', '3---------------', '4---------------', '1-------4-------', '5---4---2-------', '3-------6-------', '7-----6-5-------', '5-------6---8---', '4---------------', '2---3---5-------', '4---------------'] },
      { i: 'coro', v: 0.09, o: 12, send: 0.5, layer: 2, p: FORJA },
      { i: 'arco', v: 0.22, o: 24, send: 0.45, layer: 2, p: ['4---------------', '4-------5-------', '4---------------', '5-------2-------', '4---------------', '5-------4-------', '6---------------', '6-------4-------', '6-------9-------', 'a---9---7-------', '8-------b-------', 'a---------------', 'a-------8---6---', '9---------------', '7---5---2-------', '4---------------'] },
    ] },
    // "Valsa das Máscaras" — fase 10: compasso de três, com caixinha de música
    palacio: { bpm: 144, root: 50, scale: MENOR, alt: { 6: HARM, 7: HARM, 13: HARM, 22: HARM, 23: HARM }, passos: 12, bars: 24, parts: [
      { i: 'koto', v: 0.3, o: 0, send: 0.4, p: arp('1...2...2...', VALSA) },
      { i: 'koto', v: 0.26, o: 0, send: 0.4, lado: 0.3, p: arp('....3...3...', VALSA) },
      { i: 'bass', v: 0.4, o: -12, send: 0.15, p: baixo('1.......1...', '116644551133451166334455') },
      { i: 'vidro', v: 0.17, o: 24, send: 0.7, p: ['8-------9-a-', '9---8---5---', '6-----------', '........5-6-', '4-------6-8-', 'b---a---9---', '9-----------', '7---8---9---', '8-------9-a-', '9---8---5---', 'a-------c---', 'c---b---a---', 'b-------a-9-', '9---7---5---', '8-----------', V, 'd-------c-b-', 'a-------6---', 'c-------b-a-', '7-------5---', 'b-------a-9-', '8---6---4---', '5---7---9---', 'c---9---7---'] },
      { i: 'sino', v: 0.26, o: 0, send: 0.7, p: ['1...........', ...R(V, 15), '6...........', ...R(V, 7)] },
      { i: 'pad', v: 0.045, o: 12, send: 0.7, p: VALSA },
      { i: 'odaiko', v: 0.58, send: 0.3, layer: 1, p: R('X.....x.x...', 24) },
      { i: 'okedo', v: 0.32, send: 0.25, layer: 1, p: Array(6).fill(['....x...x...', '....x...x.x.', '....x...x...', '....x..xx.xx']).flat() },
      { i: 'shime', v: 0.18, send: 0.2, layer: 1, p: R('x.xxx.xxx.xx', 24) },
      { i: 'chappa', v: 0.15, send: 0.35, layer: 1, p: R('....x...x...', 24) },
      { i: 'arco', v: 0.26, o: 12, send: 0.5, layer: 1, p: ['8-------9-a-', '9---8---5---', '6-----------', '........5-6-', '4-------6-8-', 'b---a---9---', '9-----------', '7---8---9---', '8-------9-a-', '9---8---5---', 'a-------c---', 'c---b---a---', 'b-------a-9-', '9---7---5---', '8-----------', V, 'd-------c-b-', 'a-------6---', 'c-------b-a-', '7-------5---', 'b-------a-9-', '8---6---4---', '5---7---9---', 'c---9---7---'] },
      { i: 'coro', v: 0.08, o: 12, send: 0.6, layer: 2, p: VALSA },
      { i: 'shamisen', v: 0.26, o: 0, send: 0.25, layer: 2, p: arp('1.2.3.2.3.2.', VALSA) },
    ] },
    // "Mil Lâminas" — chefes dos capítulos 2 e 3
    chefe2: { vol: 0.8, bpm: 146, root: 52, scale: IN, bars: 16, parts: [
      { i: 'shamisen', v: 0.42, o: 0, send: 0.2, p: ['1..1..2..1..5.4.', '1..1..2..1..3.2.', '1..1..2..1..6.5.', '4..4..5..4..3.2.', '1..1..2..1..5.4.', '1..1..2..1..3.2.', '3..3..4..3..8.7.', '5..5..4..2..1.2.', '6..6..7..6..a.9.', '6..6..7..6..8.7.', '8..8..9..8..d.c.', '9..9..a..9..8.7.', '5..5..8..5..a.8.', '4..4..6..4..9.6.', '2..2..5..2..7.5.', '4.4.4.5.4.2.1.2.'] },
      { i: 'bass', v: 0.42, o: -12, send: 0.1, p: baixo('1..1..1..1..1.1.', '1114113211345424') },
      { i: 'pad', v: 0.06, o: 0, send: 0.5, p: FERRO },
      { i: 'odaiko', v: 0.65, send: 0.25, layer: 1, p: Array(4).fill([...R('X..X..X..X..X.X.', 3), 'X..X..X.xXxXXXXX']).flat() },
      { i: 'okedo', v: 0.34, send: 0.2, layer: 1, p: [...R('.xx.xx.xx.xx.x.x', 15), 'rrxxrrxxxxxxrrrr'] },
      { i: 'shime', v: 0.28, send: 0.2, layer: 1, p: R('x.xx.xx.xx.xx.xx', 16) },
      { i: 'chappa', v: 0.16, send: 0.3, layer: 1, p: [...R('x.....x.....x...', 8), ...R('x..x..x..x..x.x.', 8)] },
      { i: 'kane', v: 0.22, send: 0.7, layer: 1, p: Array(4).fill(['X' + E.slice(1), E, E, E]).flat() },
      { i: 'horagai', v: 0.36, o: 12, send: 0.5, layer: 1, p: [E, E, E, E, '1--------2--1---', '4---------------', '3--------4--3---', '2--------5------', '6--------5--4---', '6--------7--8---', '8--------7--6---', '9---------------', 'a--------9--8---', '9--------6------', '7--------8--7---', '9---------------'] },
      { i: 'coro', v: 0.1, o: 12, send: 0.5, layer: 2, p: FERRO },
      { i: 'arco', v: 0.24, o: 12, send: 0.4, layer: 2, p: ['6--4--6--4--9.8.', '6--4--6--4--3.2.', '6--4--6--4--a.9.', '9-----------8.7.', '6--4--6--4--9.8.', '6--4--6--4--3.2.', '8--6--8--6--d.c.', 'a--9--7--5--4.2.', 'b---------------', 'b--------c--d---', 'd---------------', 'b---------------', 'a-----------d---', 'b--------9------', 'c---------------', 'b--------a--9---'] },
    ] },
    // "O Rosto do Véu" — chefe final: o tema do título volta, em pé de guerra
    final: { vol: 0.95, bpm: 150, root: 50, scale: MENOR, alt: { 3: HARM, 7: HARM, 22: HARM, 23: HARM }, bars: 24, parts: [
      { i: 'shamisen', v: 0.42, o: 0, send: 0.2, p: ['1.1.5.1.6.1.5.3.', '1.1.5.1.8.7.6.5.', '1.1.5.1.6.1.5.3.', '4.4.6.4.5.5.7.9.', '6.6.a.6.b.6.a.8.', '7.7.b.7.c.7.b.9.', '8.8.c.8.d.8.c.a.', '5.5.9.5.7.5.9.5.', ...arp('1.3.2.3.1.3.2.3.', ['135', '357', '68a', '135', '68a', '468', '35a', '135']), E, E, E, E, ...arp('1.2.3.2.1.2.3.2.', ['468', '135']), '5.5.7.7.9.9.7.7.', '5679c9765679c9b9'] },
      { i: 'bass', v: 0.42, o: -12, send: 0.1, p: ['1.1.1.1.1.1.1.1.', '1.1.1.1.1.1.1.1.', '1.1.1.1.1.1.1.1.', '4.4.4.4.5.5.5.5.', '6.6.6.6.6.6.6.6.', '7.7.7.7.7.7.7.7.', '8.8.8.8.8.8.8.8.', '5.5.5.5.5.5.5.5.', '1.1.8.1.1.1.8.1.', '3.3.a.3.3.3.a.3.', '6.6.6.6.7.7.7.7.', '1.1.8.1.1.1.8.1.', '6.6.6.6.7.7.7.7.', '4.4.b.4.4.4.b.4.', '3.3.3.3.7.7.7.7.', '1.1.8.1.1...1...', '1...............', '1...............', '6...............', '6...............', '4.......4.......', '1.......1.......', '5...5...5...5...', '5.5.5.5.5.5.5.5.'] },
      { i: 'coro', v: 0.08, o: 0, send: 0.55, p: ROSTO },
      { i: 'sino', v: 0.3, o: 0, send: 0.7, p: ['1' + E.slice(1), ...R(E, 7), '1' + E.slice(1), ...R(E, 7), ...nota1('1166'), ...R(E, 4)] },
      { i: 'odaiko', v: 0.65, send: 0.25, layer: 1, p: [...R('X..xX...X..xX.x.', 3), 'X..xX...X.X.XxXX', ...R('X..xX...X..xX.x.', 3), 'X.X.XxXXX.X.XXXX', ...R('X...X..xX...X.xx', 7), 'X...X...XxXxXXXX', 'X...............', 'X...............', 'X.......X.......', 'X.......X.......', 'X...X...X...X...', 'X...X...X...X...', 'X.x.X.x.X.x.X.x.', 'XxXxXxXxXXXXXXXX'] },
      { i: 'okedo', v: 0.34, send: 0.2, layer: 1, p: [...R('..x...xx..x..xxx', 7), 'x.xxx.xxxxxxrrrr', ...R('.xx..xx..xx..xxx', 7), 'xxxxrrrrxxxxrrrr', E, E, '............x.xx', '............xxrr', ...R('..x...x...x.x.xx', 2), 'xxxxxxxxxxxxxxxx', 'rrrrrrrrrrrrrrrr'] },
      { i: 'shime', v: 0.28, send: 0.2, layer: 1, p: [...R('x.xxx.xxx.xxx.xx', 16), E, E, E, E, ...R('x...x...x...x...', 2), 'x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx'] },
      { i: 'chappa', v: 0.17, send: 0.3, layer: 1, p: ['X' + E.slice(1), ...R('....x.......x...', 7), 'X...x...x...x...', ...R('x...x...x...x...', 7), 'X' + E.slice(1), ...R(E, 7)] },
      { i: 'horagai', v: 0.4, o: 0, send: 0.5, layer: 1, p: ['8---------------', '8-------6---5---', '8---------------', 'b-------9-------', 'a---------------', 'b---------------', 'c---------------', '9---------------', '8-------6---5---', '3-------5-------', '6---8---9-------', '8---------------', 'a-------9---8---', '6-------8---5---', '3---5---6---9---', '8---------------', ...R(E, 8)] },
      { i: 'arco', v: 0.36, o: 12, send: 0.5, layer: 1, p: [...R(E, 8), '8-------6---5---', '3-------5-------', '6---8---9-------', '8---------------', 'a-------9---8---', '6-------8---5---', '3---5---6---9---', '8---------------', ...R(E, 6), '9-------7-------', '9---b---c---e---'] },
      { i: 'flute', v: 0.34, o: 12, send: 0.65, p: [...R(E, 16), 'c-------a---8---', 'a-------9---8---', 'd-------c---a---', '8---------------', 'b---a---9---8---', 'a---9---8---5---', E, E] },
      { i: 'vidro', v: 0.12, o: 12, send: 0.7, p: [...R(E, 16), ...arp('1.2.3.2.1.2.3.2.', ['8ac', '8ac', '68a', '68a', '68b', '8ac', '79c', '79c'])] },
      { i: 'koto', v: 0.26, o: 12, send: 0.35, layer: 2, p: [...arp('1232123212321232', ['135', '135', '135', '468', '68a', '79b', '8ac', '579', '135', '357', '68a', '135', '68a', '468', '357', '135']), ...R(E, 8)] },
      { i: 'coro', v: 0.08, o: 12, send: 0.55, layer: 2, p: ROSTO },
    ] },
    // "Escada sem Fim" — Torre do Véu: o dedilhado sobe um degrau por compasso
    torre: { bpm: 122, root: 52, scale: MINYO, bars: 16, parts: [
      { i: 'koto', v: 0.36, o: 0, send: 0.45, p: arp('1.2.3.1.2.3.1.2.', SUBIDA) },
      { i: 'bass', v: 0.38, o: -12, send: 0.1, p: baixo('1.....1...1.....', '1234345615321234') },
      { i: 'mokugyo', v: 0.32, send: 0.3, p: R('x..x..x.x..x..x.', 16) },
      { i: 'sho', v: 0.035, o: 12, send: 0.7, p: SUBIDA },
      { i: 'flute', v: 0.32, o: 12, send: 0.55, p: [E, E, E, E, E, E, '........a---9---', 'b---------------', '6-------7---9---', 'a-------9---7---', '8-------9---a---', '9---7-----------', 'b-------a---9---', '7---9---a-------', '8---a---9---8---', '9---------------'] },
      { i: 'odaiko', v: 0.6, send: 0.25, layer: 1, p: [...R('X.....x.X...x...', 8), ...R('X..x..x.X...x.x.', 7), 'X..x..x.X.X.XxXX'] },
      { i: 'okedo', v: 0.34, send: 0.25, layer: 1, p: Array(4).fill([...R('...x..x....x..xx', 3), '...x..x..x.xxxrr']).flat() },
      { i: 'shime', v: 0.24, send: 0.2, layer: 1, p: R('..x.x.xx..x.x.xx', 16) },
      { i: 'chappa', v: 0.16, send: 0.3, layer: 1, p: [...R('....x.......x...', 8), ...R('..x...x...x...x.', 8)] },
      { i: 'shamisen', v: 0.34, o: 0, send: 0.2, layer: 1, p: [...R(E, 8), '1.1.4.1.5.1.4.3.', '5.5.4.5.7.5.4.3.', '3.3.5.3.6.3.5.4.', '2.2.4.2.5.2.4.2.', '1.1.4.1.5.1.4.3.', '2.2.4.2.7.2.5.4.', '3.3.5.3.8.3.6.5.', '4.4.6.4.9.4.7.5.'] },
      { i: 'arco', v: 0.19, o: 12, send: 0.45, layer: 2, p: ['1---------------', '2---------------', '3---------------', '4---------------', '6---------------', '7---------------', '8---------------', '9---------------', '4-------6-------', '5---------------', '6-------8-------', '7-------4-------', '6---------------', '7---------------', '8---------------', '9-------7-------'] },
      { i: 'vidro', v: 0.1, o: 24, send: 0.7, layer: 2, p: arp('..1.2.3...1.2.3.', SUBIDA) },
    ] },
    // "Lanternas com Rosto" — epílogo: o tema do título em escala clara
    epilogo: { vol: 1.35, bpm: 66, root: 50, scale: YO, bars: 16, parts: [
      { i: 'koto', v: 0.38, o: 0, send: 0.55, p: Array(2).fill(['1.4.6.4.8.6.4.6.', '1.4.6.4.9.8.6.4.', '3.5.8.5.a.8.5.8.', '2.4.7.4.9.7.4.7.', '4.6.9.6.b.9.6.9.', '3.5.8.5.a.8.5.8.', '2.4.7.4.9.7.6.4.', '1.4.6.9.b...6...']).flat() },
      { i: 'flute', v: 0.27, o: 12, send: 0.65, p: ['6-------5---4---', '3-------4-------', '5---6---7-------', '6---------------', '8-------7---6---', '5-------6---4---', '3---4---5---7---', '6---------------', E, E, E, E, '8-------7---6---', '5-------6---4---', '3---4---5---7---', '6---------------'] },
      { i: 'arco', v: 0.26, o: 12, send: 0.6, p: [...R(E, 8), '6-------5---4---', '3-------4-------', '5---6---7-------', '6---------------', '6-------5---4---', '3-------4---2---', '1---2---3---5---', '4---------------'] },
      { i: 'vidro', v: 0.1, o: 24, send: 0.8, p: [...R(E, 8), ...arp('..1...2...3...2.', ['146', '146', '358', '247', '469', '358', '247', '146'])] },
      { i: 'sho', v: 0.045, o: 12, send: 0.8, p: Array(2).fill(['146', '146', '358', '247', '469', '358', '247', '146']).flat() },
      { i: 'bass', v: 0.34, o: -12, send: 0.2, p: nota1('1132432111324321') },
      { i: 'suzu', v: 0.12, send: 0.6, p: Array(4).fill(['x' + E.slice(1), E, '........x.......', E]).flat() },
    ] },
    // vinhetas (tocam uma vez)
    vitoria: { bpm: 112, root: 55, scale: YO, bars: 3, once: true, parts: [
      { i: 'koto', v: 0.45, o: 0, send: 0.5, p: ['1.3.4.6.8.9.b...', '9.b.c...........', E] },
      { i: 'flute', v: 0.38, o: 0, send: 0.6, p: ['........6-8-9---', 'b---------------', E] },
      { i: 'odaiko', v: 0.6, send: 0.4, p: ['X.......x.x.X...', 'X...............', E] },
      { i: 'kane', v: 0.3, send: 0.9, p: [E, 'X...............', E] },
    ] },
    derrota: { bpm: 70, root: 50, scale: IN, bars: 3, once: true, parts: [
      { i: 'flute', v: 0.36, o: 12, send: 0.7, p: ['6---5---4-------', '2---------------', E] },
      { i: 'koto', v: 0.32, o: 0, send: 0.6, p: ['b.....9.....8...', '1...............', E] },
      { i: 'odaiko', v: 0.7, send: 0.5, p: ['X...............', 'x...............', E] },
    ] },
  };
  // notas que uma faixa usa até certo compasso, sem repetir
  function notasDe(T, ate = T.bars) {
    const L = [], ja = new Set();
    for (const part of T.parts) if (!ACORDE[part.i]) part.p.slice(0, ate).forEach((row, bar) => { for (const ch of row || '') if (ch !== '.' && ch !== '-') { const m = DRUM[part.i] ? 0 : note(T, part, ch, bar), k = part.i + m; if (!ja.has(k)) { ja.add(k); L.push([part.i, m]); } } });
    return L;
  }
  // as que ainda não foram geradas entram na fila. já = passa na frente das outras
  function prepara(name, ja, ate) {
    const T = TRACKS[name]; if (!T || !AC) return; const tem = (L, e) => L.some((q) => q[0] === e[0] && q[1] === e[1]);
    const novas = notasDe(T, ate).filter((e) => !cache.has(e[0] + e[1]) && !voando.has(e[0] + e[1]));
    espera = ja ? novas.concat(espera.filter((e) => !tem(novas, e))) : espera.concat(novas.filter((e) => !tem(espera, e))); despacha();
  }
  const DEG = '123456789abcdef';
  const escala = (T, bar) => (T.alt && T.alt[bar]) || T.scale;
  function note(T, part, ch, bar) { const g = DEG.indexOf(ch), S = escala(T, bar), L = S.length; return T.root + (part.o || 0) + 12 * Math.floor(g / L) + S[g % L]; }

  // ------------------------------------------------------------ execução
  // cada instrumento tem seu lugar no palco, da esquerda (-1) para a direita (1)
  const LADO = { koto: -0.3, shamisen: 0.24, flute: 0.08, arco: -0.14, horagai: 0.12, vidro: 0.34, okedo: -0.2, shime: 0.34, chappa: -0.4, hyoshigi: 0.42, mokugyo: 0.3, bigorna: 0.36, kane: -0.24, suzu: -0.44 };
  const FORCA = [() => 1, () => 0.18 + 0.82 * inten, () => clima * inten];
  // uma execução da faixa: por camada, um caminho seco e um para o reverb (que recua menos: a luta distante soa distante)
  function execucao(name) {
    const T = TRACKS[name], c = { name, T, step: 0, next: 0, canais: new Map(), camadas: FORCA.map((f) => { const seco = AC.createGain(), mol = AC.createGain(); seco.gain.value = f(); mol.gain.value = Math.sqrt(f()); seco.connect(vol); mol.connect(wet); return { seco, mol, f }; }) };
    for (const part of T.parts) {
      const L = c.camadas[part.layer || 0], g = AC.createGain(), lado = part.lado ?? LADO[part.i] ?? 0; let fim = g; g.gain.value = part.v * (T.vol || 1);
      if (lado && AC.createStereoPanner) { fim = AC.createStereoPanner(); fim.pan.value = lado; g.gain.value *= 1.41; g.connect(fim); } // sair do meio custa 3 dB: compensa
      fim.connect(L.seco); if (part.send) { const s = AC.createGain(); s.gain.value = part.send; fim.connect(s); s.connect(L.mol); }
      if (part.i === 'coro') { // vogal "a": três regiões da voz
        const e = AC.createGain(); for (const [f, q, a] of [[720, 5, 1.5], [1180, 7, 1], [2700, 8, 0.4]]) { const b = AC.createBiquadFilter(), k = AC.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = a; e.connect(b); b.connect(k); k.connect(g); }
        c.canais.set(part, e);
      } else if (ACORDE[part.i]) { const b = AC.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = part.i === 'sho' ? 2600 : 1100; b.Q.value = 0.4; b.connect(g); c.canais.set(part, b); }
      else c.canais.set(part, g);
    }
    return c;
  }
  function voice(c, part, m, t, dur, vel) {
    const b = pega(part.i, m, () => { const q = cache.get(part.i + m); if (q && c === cur && AC.currentTime < t) toca(c, part, q, t, dur, vel); }); // chegou tarde: esta não toca
    if (b) toca(c, part, b, t, dur, vel);
  }
  function toca(c, part, b, t, dur, vel) {
    const src = AC.createBufferSource(), g = AC.createGain(), segura = SOPRO[part.i], fim = t + Math.min(2.6, dur);
    src.buffer = b; g.gain.value = vel; src.connect(g); g.connect(c.canais.get(part)); src.start(t);
    if (segura) { g.gain.setValueAtTime(vel, fim); g.gain.setTargetAtTime(0, fim, 0.07); src.stop(fim + 0.5); }
    if (part.i === 'flute' && dur > 0.35) { src.playbackRate.setValueAtTime(0.966, t); src.playbackRate.linearRampToValueAtTime(1, t + 0.09); } // o sopro entra um pouco abaixo e sobe
  }
  function chord(c, part, notas, t, dur) {
    const T = c.T, g = AC.createGain(), coro = part.i === 'coro', sho = part.i === 'sho', sobe = Math.min(sho ? dur * 0.45 : coro ? 0.35 : 0.6, dur / 2.2); g.connect(c.canais.get(part));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + sobe); g.gain.setValueAtTime(1, t + dur * 0.85); g.gain.linearRampToValueAtTime(0, t + dur + (sho ? 0.3 : 0.6));
    let vib = null; if (coro) { const o = AC.createOscillator(); vib = AC.createGain(); o.frequency.value = 5.1; vib.gain.value = 11; o.connect(vib); o.start(t); o.stop(t + dur + 0.7); }
    for (const m of notas) for (const det of [-7, 7]) {
      const o = AC.createOscillator(); o.type = sho && det > 0 ? 'triangle' : 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; if (vib) vib.connect(o.detune);
      o.connect(g); o.start(t); o.stop(t + dur + 0.7);
    }
  }
  const solta = (a) => 1 - a + 2 * a * Math.random(); // mão humana: força e tempo nunca iguais
  function schedule(c, step, t) {
    const T = c.T, P = T.passos || 16, bar = Math.floor(step / P) % T.bars, s = step % P, sd = 60 / T.bpm / 4; if (T.ginga && s % 2) t += T.ginga * sd;
    for (const part of T.parts) {
      if (part.layer === 2 && !clima) continue;
      const row = part.p[bar];
      if (ACORDE[part.i]) {
        if (typeof part.p === 'string') { if (s === 0 && row && row !== '.') chord(c, part, [0, 2, 4].map((k) => note(T, part, DEG[DEG.indexOf(row) + k], bar)), t, sd * P); continue; }
        const A = (row || '').split('|'), n = P / A.length; if (s % n === 0 && A[s / n]) chord(c, part, [...A[s / n]].map((q) => note(T, part, q, bar)), t, sd * n); continue;
      }
      const ch = row && row[s]; if (!ch || ch === '.' || ch === '-') continue;
      if (DRUM[part.i]) { if (ch === 'r') { voice(c, part, 0, t, 0, 0.42 * solta(0.1)); voice(c, part, 0, t + sd / 2, 0, 0.5 * solta(0.1)); } else voice(c, part, 0, t, 0, (ch === 'X' ? 1 : 0.62) * solta(0.06)); continue; }
      let len = 1; while (s + len < P && row[s + len] === '-') len++;
      voice(c, part, note(T, part, ch, bar), t + 0.007 * Math.random(), len * sd, solta(0.08));
    }
  }
  function tick() {
    if (!cur || !AC) return;
    const now = AC.currentTime, sd = 60 / cur.T.bpm / 4;
    if (cur.falta) { // começa quando as notas dos dois primeiros compassos chegaram, ou depois de um segundo e meio
      if (vivo() && now - cur.desde < 1.5 && cur.falta.some((e) => !cache.has(e[0] + e[1]))) return;
      cur.falta = null; cur.next = now + 0.06; for (const g of [cur.camadas[0].seco, cur.camadas[0].mol]) { g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + 0.8); }
    }
    if (cur.next < now - 0.1 || !on) { cur.next = now + 0.05; if (!on) return; } // aba em segundo plano ou música desligada: não acumula notas
    while (cur.next < now + 0.18) {
      if (cur.T.once && cur.step >= cur.T.bars * (cur.T.passos || 16)) { cur = null; return; }
      schedule(cur, cur.step, cur.next); cur.next += sd; cur.step++;
    }
  }
  function level() {
    if (!vol) return;
    vol.gain.setTargetAtTime(on ? 0.45 * duck : 0, AC.currentTime, 0.15);
    if (cur) for (const { seco, mol, f } of cur.camadas.slice(1)) { seco.gain.setTargetAtTime(f(), AC.currentTime, 0.6); mol.gain.setTargetAtTime(Math.sqrt(f()), AC.currentTime, 0.6); }
  }
  return {
    TRACKS,
    init(ctx, dest) {
      if (AC) return; AC = ctx;
      vol = AC.createGain(); vol.gain.value = 0; vol.connect(dest);
      wet = AC.createGain(); wet.gain.value = 0.32; const cv = reverb(); wet.connect(cv); cv.connect(vol);
      timer = setInterval(tick, 25);
      level(); contrata();
    },
    play(name) {
      if (!AC || name === asked) return; // a cena pede a mesma faixa a cada quadro; vinhetas não se repetem
      asked = name;
      if (cur) { const old = cur, nos = old.camadas.flatMap((q) => [q.seco, q.mol]); for (const g of nos) g.gain.setTargetAtTime(0, AC.currentTime, 0.35);
        setTimeout(() => { for (const g of nos) g.disconnect(); }, 2500); }
      cur = null; if (!name || !TRACKS[name]) return;
      const c = execucao(name); c.desde = AC.currentTime; c.falta = notasDe(TRACKS[name], 2); prepara(name, true); prepara(name, true, 2);
      cur = c; tick();
    },
    intensity(v) { if (Math.abs(v - inten) > 0.01) { inten = v; level(); } },
    // clímax: 1 = estilo alto ou chefe ferido. Ao sair, a camada some aos poucos antes de parar de tocar
    climax(v) { if (v === clima) return; clima = v; level(); },
    prepara, tem: (n) => !!TRACKS[n],
    // sem trabalhador, gera uma nota da fila no próprio quadro. Devolve quantas faltam
    adianta(ja) { if (vivo() && !ja) { despacha(); return espera.length + voando.size; } const e = espera.shift(); if (e && AC) sample(e[0], e[1]); return espera.length; },
    set(enabled, d = 1) { if (enabled !== on || d !== duck) { on = enabled; duck = d; level(); } },
    state() { return { track: cur ? cur.name : null, on, inten, climax: clima, notes: cache.size, espera: espera.length + voando.size, fora: vivo(), tocando: !!cur && !cur.falta }; },
    // grava uma faixa fora do tempo real (prévias e testes): devolve o AudioBuffer renderizado
    // so = lista de instrumentos (ou de partes) que tocam; de = compasso inicial
    render(name, seconds, sr = 44100, { so, de = 0, cheio = true } = {}) {
      const saved = [AC, wet, vol, inten, clima], off = new OfflineAudioContext(2, Math.ceil(sr * seconds), sr);
      AC = off; inten = 1; clima = cheio ? 1 : 0;
      const comp = off.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 8; comp.connect(off.destination);
      vol = off.createGain(); vol.gain.value = 0.45; vol.connect(comp);
      wet = off.createGain(); wet.gain.value = 0.32; const cv = reverb(); wet.connect(cv); cv.connect(vol);
      const c = execucao(name), sd = 60 / c.T.bpm / 4, P = c.T.passos || 16; if (so) c.T = Object.assign({}, c.T, { parts: c.T.parts.filter((q, k) => so.includes(q.i) || so.includes(k)) }); c.next = 0.05; c.step = de * P;
      agora = true; while (c.next < seconds - 0.3 && !(c.T.once && c.step >= c.T.bars * P)) { schedule(c, c.step, c.next); c.next += sd; c.step++; }
      [AC, wet, vol, inten, clima] = saved; agora = false;
      return off.startRendering();
    },
  };
})();
