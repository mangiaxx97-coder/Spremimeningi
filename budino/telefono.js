// Il telefono: levetta + un tasto.
function avviaTelefono(codice) {
  const $ = i => document.getElementById(i), mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  let id = mem('br-id'); if (!id) { id = Math.random().toString(36).slice(2, 10); mem('br-id', id); }
  const s = { n: '', c: +(mem('br-ch') ?? -1), k: 0, x: 0, y: 0, b: 0, g: 0 };
  let rete, io = null, host = null, sporco = true, ultimoInvio = 0, collegato = 'attesa';
  const campo = $('nome'); campo.value = mem('br-nome') || '';
  mostra('ingresso');
  $('entra').onsubmit = e => {
    e.preventDefault(); s.n = campo.value.trim().slice(0, 10); mem('br-nome', s.n); campo.blur(); mostra('pad');
    rete = rete || Rete.telefono(id, { stato: x => { collegato = x; dipingi(); }, schermo: h => { host = h; io = h && h.p && h.p[id] || null; dipingi(); } }, codice);
    window.RT = rete; sporco = true; dipingi(); setTimeout(centra, 50);
  };
  // levetta: nasce dove appoggi il pollice
  const zona = $('zona'), base = $('base'), pomo = $('pomo'); let dito = null, ox = 0, oy = 0; const RAG = 58;
  const metti = (el, x, y) => el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  function centra() { const r = zona.getBoundingClientRect(); metti(base, r.width / 2, r.height / 2); metti(pomo, r.width / 2, r.height / 2); }
  function muovi(e) {
    const r = zona.getBoundingClientRect(); let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy; const d = Math.hypot(dx, dy);
    if (d > RAG) { dx *= RAG / d; dy *= RAG / d; }
    metti(pomo, ox + dx, oy + dy); const m = Math.min(1, d / RAG), k = m < .15 ? 0 : 1;
    s.x = +(dx / RAG * k).toFixed(2); s.y = +(dy / RAG * k).toFixed(2); sporco = true;
  }
  zona.addEventListener('pointerdown', e => {
    if (dito !== null) return; dito = e.pointerId; zona.setPointerCapture(dito); const r = zona.getBoundingClientRect();
    ox = Math.max(70, Math.min(r.width - 70, e.clientX - r.left)); oy = Math.max(70, Math.min(r.height - 70, e.clientY - r.top)); metti(base, ox, oy); muovi(e);
  });
  zona.addEventListener('pointermove', e => e.pointerId === dito && muovi(e));
  const su = e => { if (e.pointerId !== dito) return; dito = null; s.x = s.y = 0; sporco = true; centra(); };
  zona.addEventListener('pointerup', su); zona.addEventListener('pointercancel', su);
  addEventListener('resize', () => { if (dito === null) centra(); dipingi(true); });
  // tasto
  const tasto = $('tasto'); let pronto = 0;
  tasto.addEventListener('pointerdown', e => {
    e.preventDefault(); s.b++; sporco = true; const ora = performance.now(), dur = io && io[0] === 2 ? 3500 : 1400;
    if (ora >= pronto) { pronto = ora + dur; const a = $('ric'); a.getAnimations().forEach(x => x.cancel()); a.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: dur }); navigator.vibrate && navigator.vibrate(25); }
  });
  $('cambia').onclick = () => { s.k++; sporco = true; };
  $('via').onclick = () => { s.g++; sporco = true; };
  $('rinomina').onclick = () => { mostra('ingresso'); campo.focus(); };
  for (const ev of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) $('pad').addEventListener(ev, e => e.preventDefault(), { passive: false });
  setInterval(() => { const o = performance.now(); if (rete && (sporco && o - ultimoInvio > 30 || o - ultimoInvio > 1500)) { ultimoInvio = o; sporco = false; rete.send({ ...s }); } }, 16);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { s.x = s.y = 0; sporco = true; } });
  let visto = '';
  function dipingi(forza) {
    const pad = $('pad'), ph = host && host.ph, st = io ? io[0] : -1;
    let msg;
    if (collegato === 'no') msg = 'Da qui non riesco a collegarmi. Accedi a Claude con l’account invitato e riapri la pagina.';
    else if (collegato === 'attesa') msg = 'Mi collego…';
    else if (!host) msg = codice ? `Aspetto lo schermo con il codice ${codice}…` : 'Aspetto lo schermo: apri la pagina sull’iPad.';
    else if (!io) msg = host.pieno ? 'Siamo già in 20: posto finito!' : 'Entro in gioco…';
    else if (ph === 'lobby') msg = 'Sei in pista: prova a muoverti!';
    else if (ph === 'intro') msg = 'Pronti…';
    else if (ph === 'podio') msg = io[3] === 1 ? 'Hai vinto la partita!' : `${io[3]}º posto`;
    else if (ph === 'fine') msg = io[4] ? `+${io[4]} punti in questo round` : 'Al prossimo round ti rifai';
    else msg = st === 2 ? 'Sei nel budino: gira attorno e lancia torte!' : st === 3 ? 'Splash!' : 'Butta giù gli altri!';
    $('msg').textContent = msg;
    const c = io ? io[2] : s.c >= 0 ? s.c : 0; if (io) { s.c = c; }
    const chiave = [c, st, ph, io && io[1], s.n, host && host.capo, host && host.ok].join(); if (chiave === visto && !forza) return; visto = chiave;
    if (io) mem('br-ch', c);
    pad.style.setProperty('--c', coloreCh(c)); pad.classList.toggle('fant', st === 2 && ph === 'play');
    $('chi').textContent = s.n || nomeCh(c); $('punti').textContent = io && ph !== 'lobby' ? `${io[1]} punti` : '';
    $('scritta').textContent = st === 2 && ph === 'play' ? 'Torta!' : 'Spinta!';
    const lobby = ph === 'lobby' || ph === 'podio'; $('cambia').hidden = $('rinomina').hidden = ph !== 'lobby' || !io; $('via').hidden = !(lobby && host.capo === id && host.ok);
    $('via').textContent = ph === 'podio' ? 'Rivincita' : 'Inizia la partita';
    ritratto($('faccia'), c, { paura: st === 3, grinta: ph === 'play' && st === 1 });
  }
}
