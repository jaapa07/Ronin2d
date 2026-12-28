/* Ronin do Véu — contas pesadas fora do quadro do jogo.
   Abre um Web Worker com o código de uma função que se basta sozinha. Quando o navegador não deixa (ou o
   trabalhador quebra), `vivo` fica falso e quem chamou faz a mesma conta no próprio quadro, como sempre foi. */
window.RoninObreiro = (codigo, recebe, falhou) => {
  let w = null; const o = { vivo: false, manda(m) { if (o.vivo) w.postMessage(m); return o.vivo; } };
  const cai = () => { if (!o.vivo) return; o.vivo = false; try { w.terminate(); } catch (e) { /* já parou */ } if (falhou) falhou(); };
  try {
    const u = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' })); w = new Worker(u); o.vivo = true;
    w.onmessage = (e) => { if (e.data === 'pronto') { URL.revokeObjectURL(u); return; } recebe(e.data); };
    w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); cai(); }; w.onmessageerror = cai;
    w.postMessage('oi');
  } catch (e) { o.vivo = false; }
  return o;
};
