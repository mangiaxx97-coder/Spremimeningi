// Il telefono: il quartier generale segreto della squadra.
function avviaTelefono(codice) {
  const $ = i => document.getElementById(i), mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  let id = mem('mc-id'); if (!id) { id = Math.random().toString(36).slice(2, 10); mem('mc-id', id); }
  const s = { n: '', az: [], sel: null }; let rete, h = null, io = null, M = null, T = null, da = null, a = null, q = 1, qk = '', chiave = '', cont = null, su = 'attesa', tEv = 0, primo = true, arrivo = 0, sheet = false;
  $('nome').value = mem('mc-nome') || ''; vedi('ingresso');
  $('entra').onsubmit = e => { e.preventDefault(); s.n = $('nome').value.trim().slice(0, 12); mem('mc-nome', s.n); $('nome').blur(); vedi('tel'); rete = rete || webTelefono(codice, id, { stato: x => { su = x; dipingi(); }, schermo: ricevi }); window.RT = rete; invia(); dipingi(true); };
  const invia = () => rete && rete.send({ n: s.n, az: s.az, sel: s.sel }), ago = () => { s.sel = da ? { da, a } : null; invia(); };
  let ult = 0; const fai = (k, o = {}) => { ult = Math.max(ult + 1, Date.now()); s.az.push({ i: ult, k, tu: h && h.tu, fa: h && h.fa, ...o }); s.az = s.az.slice(-12); invia(); };
  function ricevi(x) {
    h = x; arrivo = performance.now(); if (h) { const p = h.pl.find(p => p[0] === id); io = p ? { sq: p[2] } : null; const ack = h.ack && h.ack[id]; if (ack && s.az.length) { const n = s.az.filter(z => z.i > ack); if (n.length !== s.az.length) { s.az = n; invia(); } } T = h.t ? Object.fromEntries(IDS.map((t, k) => [t, h.t[k]])) : null; if (h.ev && h.ev.n !== tEv) { const nuovo = tEv; tEv = h.ev.n; if (nuovo && io && h.ev.d === io.sq) { document.body.classList.remove('botta'); void document.body.offsetWidth; document.body.classList.add('botta'); navigator.vibrate && navigator.vibrate(h.ev.x ? [80, 60, 80] : 40); } } }
    dipingi();
  }
  const mia = t => T && T[t][0] === io.sq, nem = t => VIC[t].filter(v => T[v][0] !== io.sq), att = t => nem(t).filter(v => !(h.pro || []).includes(v)), nomeP = i => { const p = h.pl.find(p => p[0] === i); return p ? p[1] : ''; };
  const inTurno = () => h.ph === 'turno' && h.at === io.sq, comando = () => inTurno() && h.com === id;
  function accese() { if (h.pa) return null; if (h.ph === 'schiera') return new Set(IDS.filter(mia)); if (!comando() || h.occ) return null; if (h.fa === 'rinforzi') return new Set(IDS.filter(mia)); if (h.fa === 'attacco') return new Set(da ? att(da) : IDS.filter(t => mia(t) && T[t][1] > 1 && att(t).length)); return new Set(da ? VIC[da].filter(mia) : IDS.filter(t => mia(t) && T[t][1] > 1 && VIC[t].some(mia))); }
  function tocca(t) {
    const ok = accese(); if (!ok) return; const sch = h.ph === 'schiera' || h.fa === 'rinforzi';
    if (sch) { if (mia(t)) da = t, a = null; } else if (da && ok.has(t)) a = t === a ? null : t; else if (t === da) da = a = null; else if (mia(t) && T[t][1] > 1) { da = t; a = null; if (!accese().size) da = null; }
    ago(); dipingi(true);
  }
  function quadro() { if (!M) return; const z = !sch() && da ? [da, ...(h.fa === 'attacco' ? nem(da) : VIC[da].filter(mia))] : da ? [da, ...VIC[da]] : h.occ && comando() ? [h.occ.da, h.occ.a] : cont ? DI[cont] : null; M.zoom(z); $('mondo').hidden = !z; }
  const sch = () => h.ph === 'schiera' || h.fa === 'rinforzi';
  const lista = (l, on) => `<div class="lista">${l.map(t => { const [o, n] = T[t], c = SQUADRE[o]; return `<button data-t="${t}" class="${t === on ? 'on' : ''}" style="--q:${c.c};--qt:${c.t}"><b>${n}</b>${TERR[t].n}</button>`; }).join('')}</div>`;
  const passi = (min, max, testo, az) => { if (q < min || q > max) q = Math.max(min, Math.min(max, q)); return `<div class="passi"><button data-q="${min}">min</button><button data-q="${q - 1}" ${q <= min ? 'disabled' : ''} aria-label="Meno">−</button><strong>${q}</strong><button data-q="${q + 1}" ${q >= max ? 'disabled' : ''} aria-label="Più">+</button><button data-q="${max}">max</button></div><button class="gr" data-az="${az}">${testo}</button>`; };
  const conta = (l) => l.sort((x, y) => nem(y).reduce((s, v) => s + T[v][1], 0) - T[y][1] - (nem(x).reduce((s, v) => s + T[v][1], 0) - T[x][1]));
  function pannello() {
    if (su === 'attesa' && !h) return '<p class="gn">Mi collego…</p>'; if (!h) return `<p class="gn">Aspetto l’iPad con il codice ${codice}…</p>`; if (!io) return '<p class="gn">Entro in partita…</p>'; if (h.pa) return '<p class="gn">Partita in pausa</p>';
    if (h.ph === 'lobby') return `<p class="gn">Scegli la squadra</p><div class="sq6">${SQUADRE.map((c, i) => `<button data-s="${i}" class="${io.sq === i ? 'on' : ''}" style="--q:${c.c};--qt:${c.t}"><b>${c.n}</b><span>${esc(h.pl.filter(p => p[2] === i).map(p => p[1]).join(', ')) || 'libera'}</span></button>`).join('')}</div><p class="pc">Si parte dall’iPad.</p>`;
    if (h.ph === 'fine') return `<p class="gn">${h.vince === io.sq ? 'Avete vinto!' : `Vincono i ${SQUADRE[h.vince].n}`}</p><p class="pc">${esc(h.perche)}</p>`;
    const S = SQUADRE[h.at];
    if (h.ph === 'schiera' || (comando() && h.fa === 'rinforzi')) {
      const n = h.ph === 'schiera' ? h.sch[io.sq] : h.rin, tr = h.seg[io.sq].t; if (!n && h.ph === 'schiera') return '<p class="gn">Fatto!</p><p class="pc">Aspettate le altre squadre.</p>'; if (!n) return `<p class="gn">Giocate un tris?</p><button class="gr oro" data-az="tris">Gioca il tris: +${tr} armate</button><button class="gr li" data-az="basta">Tienilo e attacca</button>`;
      return `<p class="gn">${n} ${n === 1 ? 'armata' : 'armate'} da piazzare</p>${h.ph === 'schiera' && h.ris[io.sq] ? `<p class="pc">Poi ve ne restano altre ${h.ris[io.sq]}, tre alla volta.</p>` : ''}${h.ph !== 'schiera' && tr ? `<button class="gr oro" data-az="tris">Gioca il tris: +${tr} armate</button>` : ''}${da && mia(da) ? `<div class="az3"><span>${TERR[da].n}: <b>${T[da][1]}</b></span><button data-m="1">+1</button>${n > 3 ? '<button data-m="3">+3</button>' : ''}<button data-m="${n}">Tutte</button></div>` : '<p class="pc">Tocca un tuo territorio, sulla mappa o qui sotto.</p>'}${lista(conta(IDS.filter(mia)), da)}`;
    }
    if (!inTurno()) { const e = h.ev, l = e ? `${SQUADRE[e.s].n}: ${TERR[e.da].n} → ${TERR[e.a].n}${e.x ? ', conquistato' : ''}` : ''; return `<p class="gn" style="--q:${S.c}"><i class="pl"></i>Tocca ai ${S.n}</p><p class="pc">${h.com ? 'Comanda ' + esc(nomeP(h.com)) : 'Gioca il bot'}</p>${l ? `<p class="ult">${l}</p>` : ''}<p class="pc">Prossimi rinforzi della tua squadra: <b>${h.seg[io.sq].r}</b></p>`; }
    if (!comando()) return `<p class="gn">Tocca a voi!</p><p class="pc">${h.com ? `Comanda ${esc(nomeP(h.com))}: consigliate bene.` : 'Nessuno al comando.'}</p><button class="gr" data-az="comando">Prendi il comando</button>`;
    if (h.occ) { const o = h.occ; if (qk !== o.a) { qk = o.a; q = o.max; } return `<p class="gn">Conquistato: ${TERR[o.a].n}</p><p class="pc">Quante armate ci spostate?</p>${passi(o.min, o.max, `Sposta ${q}`, 'occupa')}`; }
    if (h.fa === 'attacco') {
      const e = h.ev && h.ev.s === io.sq && h.ev, u = e && !e.x && e.da === da ? `<p class="ult">Avete tirato ${e.A.join(' ')}, loro ${e.D.join(' ')}: perse ${e.pa}, tolte ${e.pd}</p>` : '';
      if (!da) return `<p class="gn">Da dove attaccate?</p>${lista(conta(IDS.filter(t => mia(t) && T[t][1] > 1 && att(t).length)))}<button class="gr li" data-az="basta">Fine attacchi</button>`;
      if (!a) return `<p class="gn">Da ${TERR[da].n}, contro chi?</p>${u}${lista(att(da))}${att(da).length < nem(da).length ? '<p class="pc">Chi ha un solo territorio non si può eliminare prima della fine del 4º giro.</p>' : ''}<button class="gr li" data-az="indietro">Cambia partenza</button><button class="gr li" data-az="basta">Fine attacchi</button>`;
      const x = Math.min(3, T[da][1] - 1), y = Math.min(3, T[a][1]); return `<p class="gn">${TERR[da].n} (${T[da][1]}) → ${TERR[a].n} (${T[a][1]})</p>${u}<button class="gr ro" data-az="attacca" ${h.bl ? 'disabled' : ''}>Attacca: ${x} ${x === 1 ? 'dado' : 'dadi'} contro ${y}</button>${T[da][1] > 4 ? `<button class="gr" data-az="oltranza" ${h.bl ? 'disabled' : ''}>A oltranza, finché ne restano 3</button>` : ''}<button class="gr li" data-az="indietro">Cambia bersaglio</button>`;
    }
    if (!da) return `<p class="gn">Un ultimo spostamento?</p>${lista(IDS.filter(t => mia(t) && T[t][1] > 1 && VIC[t].some(mia)).sort((x, y) => T[y][1] - T[x][1]))}<button class="gr" data-az="passa">Finisci il turno</button>`;
    if (!a) return `<p class="gn">Da ${TERR[da].n}, verso dove?</p>${lista(VIC[da].filter(mia))}<button class="gr li" data-az="indietro">Cambia partenza</button><button class="gr" data-az="passa">Finisci il turno</button>`;
    if (qk !== da + a) { qk = da + a; q = T[da][1] - 1; } return `<p class="gn">${TERR[da].n} → ${TERR[a].n}</p>${passi(1, T[da][1] - 1, `Sposta ${q} e finisci il turno`, 'sposta')}<button class="gr li" data-az="indietro">Cambia</button>`;
  }
  function dipingi(forza) {
    if ($('tel').hidden) return; const S = h && io && SQUADRE[io.sq]; if (S) { $('tel').style.setProperty('--q', S.c); $('tel').style.setProperty('--qt', S.t); }
    if (h && T && io) { if (h.tu !== primo) { primo = h.tu; da = a = null; s.sel = null; qk = ''; } if (da && (!mia(da) || (!sch() && T[da][1] < 2))) { da = a = null; ago(); } if (a && h.ph === 'turno' && ((h.fa === 'attacco') === mia(a))) { a = null; ago(); } if (inTurno() && !comando()) da = a = null; }
    $('tsq').textContent = S ? S.n : 'Mondo Conteso'; const gioca = h && T && io && (h.ph === 'schiera' || h.ph === 'turno'); $('mwrap').hidden = !gioca; $('fondo').hidden = !gioca;
    if (gioca) { if (!M) { M = new Mappa($('mt'), true); $('mt').addEventListener('click', tapMappa); } const se = da ? { sel: da, a } : h.occ && inTurno() ? { sel: h.occ.da, a: h.occ.a } : {}; M.mostra(T, { ...se, accese: accese() }); const zk = [da, h.fa, h.tu, cont, h.occ && h.occ.a, h.ph, innerWidth > innerHeight].join(); if (zk !== M.zk) { M.zk = zk; requestAnimationFrame(quadro); } $('bseg').textContent = `Obiettivo e carte (${h.seg[io.sq].c.length})`; if (sheet) foglio(); }
    const html = pannello(); if (html !== chiave) { chiave = html; const top = $('pan').scrollTop; $('pan').innerHTML = html; $('pan').scrollTop = top; }
  }
  function foglio() { const g = h.seg[io.sq], [x, y] = g.p; $('fob').textContent = g.o; $('fpr').style.width = Math.round(x / y * 100) + '%'; $('fpt').textContent = g.p[2] || `${x} su ${y}`; const html = g.c.map(c => `<li class="${c[0] !== '*' && mia(c) ? 'mia' : ''}">${icona(simb(c))}<b>${SIMB_N[simb(c)]}</b><span>${c[0] === '*' ? 'vale tutto' : TERR[c].n}</span></li>`).join('') || '<p class="pc">Nessuna carta. Ne arriva una alla fine di ogni turno in cui conquistate almeno un territorio.</p>'; if ($('fcarte').dataset.k !== html) { $('fcarte').dataset.k = html; $('fcarte').innerHTML = html; } }
  function tapMappa(e) {
    const p = $('mt').createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const m = $('mt').getScreenCTM(); if (!m) return; const z = p.matrixTransform(m.inverse()); let t = e.target.closest && e.target.closest('[data-t]'), v = t && t.dataset.t; if (!v) { let b = 60; for (const i of IDS) { const d = Math.hypot(TERR[i].x - z.x, TERR[i].y - z.y); if (d < b) { b = d; v = i; } } } if (!v) return;
    if (!da && !cont) { cont = TERR[v].c; dipingi(true); } else if (accese()) tocca(v);
  }
  $('mondo').onclick = () => { cont = null; if (!sch()) a = null; da = null; ago(); dipingi(true); };
  $('pan').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.s) return fai('sq', { s: +d.s }); if (d.t) return tocca(d.t); if (d.q) { q = +d.q; return dipingi(true); } if (d.m) { if (da) fai('metti', { t: da, n: +d.m }); return; }
    if (d.az === 'indietro') { a ? a = null : da = null; ago(); return dipingi(true); } if (d.az === 'attacca' || d.az === 'oltranza') { if (!h.bl) fai('attacca', { da, a, tutto: d.az === 'oltranza' ? 1 : 0 }); return; } if (d.az === 'occupa') { const o = h.occ; if (o) { fai('occupa', { n: q }); da = q > 1 ? o.a : null; a = null; ago(); } return; }
    if (d.az === 'sposta') { fai('sposta', { da, a, n: q }); return; } if (d.az === 'basta') { da = a = null; ago(); } if (d.az) fai(d.az);
  });
  $('bseg').onclick = () => { sheet = true; $('foglio').hidden = false; foglio(); }; $('fchiudi').onclick = () => { sheet = false; $('foglio').hidden = true; }; const ob = $('fobw'), copri = v => ob.classList.toggle('aperto', v); ob.addEventListener('pointerdown', () => copri(true)); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) ob.addEventListener(e, () => copri(false)); ob.addEventListener('contextmenu', e => e.preventDefault());
  setInterval(() => { if (h && h.ph === 'turno' && !h.pa) { const l = h.left - (h.bl ? 0 : performance.now() - arrivo); $('tor').textContent = oro(l); $('tor').classList.toggle('poco', inTurno() && l < 15000); } else $('tor').textContent = h && h.ph === 'schiera' ? oro(h.left - (performance.now() - arrivo)) : ''; }, 250); addEventListener('resize', () => dipingi(true));
  try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => { }); document.addEventListener('visibilitychange', () => !document.hidden && navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => { })); } catch { }
}
