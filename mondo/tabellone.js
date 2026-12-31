// L'iPad: tabellone, tempi, dadi, bot. E' l'unico che decide.
const PROVA = window.__TEST || {}, VEL = PROVA.speed || 1;
const H = { S: null, P: new Map(), bot: new Set(), min: 90, com: null, giroCom: {}, blocco: false, pausa: false, tt: 0, log: [], ev: null, evn: Date.now(), mem: {}, oltre: null, su: false };
const $ = i => document.getElementById(i), sq = i => SQUADRE[i];
const inSq = i => [...H.P.values()].filter(p => p.sq === i), online = p => !p.via, dopo = (ms, f) => setTimeout(f, ms / VEL);
const pianta = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } }, cogli = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const salva = () => H.S && pianta('mc-partita-2', { t: Date.now(), S: H.S, P: [...H.P.values()].map(p => ({ ...p, via: 1 })), min: H.min, resta: H.resta, com: H.com, giroCom: H.giroCom, tt: H.tt, log: H.log });

// ---------- suoni ----------
let AC = null, muto = false;
function suona(k) {
  if (!AC || muto || AC.state !== 'running') return; const t = AC.currentTime, n = (f, d, a = 0, w = 'triangle', v = .15, f2) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = w; o.frequency.setValueAtTime(f, t + a); f2 && o.frequency.exponentialRampToValueAtTime(f2, t + a + d); g.gain.setValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.001, t + a + d); o.connect(g).connect(AC.destination); o.start(t + a); o.stop(t + a + d); };
  if (k === 'dadi') for (let i = 0; i < 7; i++) n(500 + Math.random() * 900, .04, i * .07, 'square', .05);
  if (k === 'colpo') n(130, .3, 0, 'sawtooth', .14, 45); if (k === 'preso') [392, 523, 659, 784].forEach((f, i) => n(f, .16, i * .08)); if (k === 'turno') { n(196, .28, 0, 'square', .07); n(294, .4, .2, 'square', .07); } if (k === 'metti') n(620, .07, 0, 'sine', .1);
  if (k === 'tris') [523, 659, 784, 1047].forEach((f, i) => n(f, .12, i * .07)); if (k === 'fuori') [330, 262, 208, 165].forEach((f, i) => n(f, .3, i * .2, 'sawtooth', .08)); if (k === 'fine') [523, 523, 523, 698, 880, 784, 698, 784, 1047].forEach((f, i) => n(f, i > 7 ? .9 : .17, i * .16, 'square', .09)); if (k === 'tic') n(900, .05, 0, 'square', .05);
}
// ---------- coriandoli ----------
const Fx = { p: [], on: false, via(n = 160, fuoco) { const x0 = innerWidth * (.15 + Math.random() * .7), y0 = innerHeight * (.15 + Math.random() * .35); for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = 2 + Math.random() * 7; this.p.push(fuoco ? { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1.3 } : { x: Math.random() * innerWidth, y: -20 - Math.random() * 300, vx: Math.random() * 3 - 1.5, vy: 2 + Math.random() * 3, l: 4 }); const q = this.p.at(-1); q.c = SQUADRE[i % 5].c; q.r = Math.random() * 6; } this.p = this.p.slice(-900); if (!this.on) { this.on = true; this.giro(); } }, giro() { const c = $('fx'), g = c.getContext('2d'); if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; } g.clearRect(0, 0, c.width, c.height); this.p = this.p.filter(q => (q.l -= .016) > 0 && q.y < innerHeight + 30); for (const q of this.p) { q.x += q.vx; q.y += q.vy; q.vy += .05; q.vx *= .985; q.r += .1; g.save(); g.globalAlpha = Math.min(1, q.l * 1.5); g.translate(q.x, q.y); g.rotate(q.r); g.fillStyle = q.c; g.fillRect(-6, -4, 12, 8); g.restore(); } if (this.p.length) requestAnimationFrame(() => this.giro()); else this.on = false; } };

// ---------- telefoni ----------
function daTelefono(id, s) {
  if (!s || typeof s !== 'object') return; let p = H.P.get(id), nuovo = false;
  if (!p) { if (H.P.size >= 30) return; p = { id, n: '', sq: null, ack: 0 }; H.P.set(id, p); nuovo = true; const vive = H.S ? H.S.ord.filter(i => H.S.sq[i].vivo) : SQUADRE.map((_, i) => i).filter(i => !H.S); const conta = i => inSq(i).length; p.sq = H.S ? vive.sort((a, b) => conta(a) - conta(b))[0] : (H.P.size <= 6 ? SQUADRE.findIndex((_, i) => !conta(i)) : vive.filter(conta).sort((a, b) => conta(a) - conta(b))[0]); if (H.S && H.S.sq[p.sq].bot) H.S.sq[p.sq].bot = false; }
  const n = String(s.n || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 12) || 'Senza nome', cambiato = nuovo || p.via || p.n !== n; p.n = n; p.via = 0;
  const sel = s.sel && typeof s.sel === 'object' && TERR[s.sel.da] ? { da: s.sel.da, a: TERR[s.sel.a] ? s.sel.a : null } : null, sk = JSON.stringify(sel); if (p.selk !== sk) { p.selk = sk; p.sel = sel; if (H.com === id) disegna(); }
  if (Array.isArray(s.az)) for (const a of s.az.slice(0, 20).filter(a => a && a.i > p.ack).sort((a, b) => a.i - b.i)) { p.ack = a.i; azione(p, a); H.sporco = true; }
  if (cambiato) { if (nuovo) suona('metti'); if (H.S && !H.com && p.sq === R.att(H.S)) comando(p.sq); disegna(); manda(); }
}
function azione(p, a) {
  if (a.k === 'sq') { const i = a.s | 0; if (!H.S && SQUADRE[i]) { p.sq = i; H.bot.delete(i); disegna(); } return; }
  if (!H.S || H.pausa || p.sq == null) return;
  if (a.k === 'comando') { if (H.S.ph === 'turno' && p.sq === R.att(H.S)) { H.com = p.id; disegna(); } return; }
  if (H.blocco || a.tu !== H.S.turno) return; if (H.S.ph === 'turno' && (p.id !== H.com || a.fa !== H.S.fase)) return;
  if (H.S.ph === 'schiera' || p.sq === R.att(H.S)) mossa(p.sq, a);
}
const seg = (S, i) => ({ c: S.sq[i].carte, o: R.obTesto(S, i), p: R.obStato(S, i), t: S.ph === 'turno' && (S.tris && i === R.att(S)) ? 0 : (R.tris(S, i) || {}).v || 0, r: R.rinforzi(S, i) });
function manda() {
  if (!H.rete) return; const S = H.S, o = { ph: S ? S.ph : 'lobby', pl: [...H.P.values()].map(p => [p.id, p.n, p.sq, p.via ? 0 : 1]), ack: Object.fromEntries([...H.P.values()].map(p => [p.id, p.ack])), pa: H.pausa ? 1 : 0 };
  if (S) Object.assign(o, { t: IDS.map(i => (H.nasc || S.t)[i]), ord: S.ord, sq: Object.fromEntries(S.ord.map(i => [i, [S.sq[i].vivo ? 1 : 0, S.sq[i].bot ? 1 : 0, S.sq[i].carte.length]])), tu: S.turno, at: R.att(S), fa: S.fase, rin: S.rin, occ: H.nasc ? null : S.occ, sch: S.sch, ris: S.ris, pro: IDS.filter(t => S.ph === 'turno' && R.protetto(S, t)), com: H.com, left: Math.round(H.tt), giro: S.giro, bl: H.blocco ? 1 : 0, ev: H.ev, seg: Object.fromEntries(S.ord.map(i => [i, seg(S, i)])), vince: S.vince, perche: S.perche });
  H.rete.send(o); H.sporco = false; H.ultimo = performance.now();
}

// ---------- svolgimento ----------
const durata = () => { const n = H.S.ord.filter(i => H.S.sq[i].vivo).length; return (n <= 3 ? 150 : n === 4 ? 130 : 110) * 1000; };
function comincia() {
  const att = SQUADRE.map((_, i) => i).filter(i => inSq(i).length || H.bot.has(i)); if (att.length < 2) return;
  H.S = R.nuova(att.map(i => ({ i, bot: !inSq(i).length }))); H.resta = (H.min || 6000) * 60000; H.tt = 60000; H.log = []; H.com = null; H.giroCom = {}; H.mem = {}; H.blocco = false; H.oltre = null; H.avvisato = false; H.pausa = false;
  annuncia('Schierate le armate!', 'Tre alla volta, tutti insieme', null); suona('turno'); schermo(); salva(); manda();
}
function comando(i) { const l = inSq(i).filter(online); H.com = l.length ? l[H.giroCom[i] = ((H.giroCom[i] ?? -1) + 1) % l.length].id : null; }
function mossa(i, m) {
  const ev = R.fai(H.S, i, m); if (!ev) return false; const d = ev.find(e => e.k === 'dadi');
  if (d) { H.primo = !H.oltre; H.oltre = m.tutto ? { da: m.da, a: m.a } : null; dadi(d, () => dopoMossa(ev)); } else dopoMossa(ev); return true;
}
function dopoMossa(ev) {
  const S = H.S;
  for (const e of ev) {
    if (e.k === 'dadi') { nota(e.preso ? `${sq(e.s).n}: preso ${TERR[e.a].n}` : `${TERR[e.da].n} → ${TERR[e.a].n}: perse ${e.pa}, tolte ${e.pd}`, e.s); H.ev = { n: ++H.evn, k: 'dadi', da: e.da, a: e.a, s: e.s, d: e.d, A: e.A, D: e.D, pa: e.pa, pd: e.pd, x: e.preso ? 1 : 0 }; suona(e.preso ? 'preso' : 'colpo'); }
    if (e.k === 'turno') { comando(e.s); H.tt = durata(); H.oltre = null; annuncia(`Tocca ai ${sq(e.s).n}`, `${e.n} ${e.n === 1 ? 'armata' : 'armate'} di rinforzo${H.com ? ` · comanda ${H.P.get(H.com).n}` : ''}`, e.s); suona('turno'); }
    if (e.k === 'ondata') { H.tt = 40000; suona('turno'); }
    if (e.k === 'tris') { nota(`${sq(e.s).n}: tris, +${e.n} armate`, e.s); suona('tris'); }
    if (e.k === 'sposta') nota(`${sq(e.s).n}: ${e.n} ${e.n === 1 ? 'armata' : 'armate'} in ${TERR[e.a].n}`, e.s); if (e.k === 'metti') suona('metti');
    if (e.k === 'eliminati') { const l = inSq(e.d); l.forEach(p => p.sq = e.s); annuncia(`${sq(e.d).n} eliminati!`, l.length ? `I giocatori passano ai ${sq(e.s).n}` : `Li hanno fatti fuori i ${sq(e.s).n}`, e.d); suona('fuori'); }
    if (e.k === 'fine') { suona('fine'); H.com = null; Fx.via(250); }
  }
  if (S.ph === 'fine') { schermo(); pianta('mc-partita-2'); } else salva(); disegna(); manda();
  const o = H.oltre; if (o && S.ph === 'turno' && !S.occ && S.fase === 'attacco') { const i = R.att(S); if (S.t[o.da][0] === i && S.t[o.a][0] !== i && S.t[o.da][1] > 3 && H.tt > 0) { H.blocco = true; dopo(260, () => { H.blocco = false; if (H.S !== S || H.pausa) return; mossa(i, { k: 'attacca', da: o.da, a: o.a, tutto: 1 }); }); } else H.oltre = null; } else H.oltre = null;
}
const faccia = n => `<i class="dado f${n}">${'<u></u>'.repeat(n)}</i>`;
function dadi(e, fatto) {
  const S = H.S, b = $('dadi'), veloce = !!H.oltre && !H.primo; H.blocco = true; H.arco = { da: e.da, a: e.a }; const primaA = S.t[e.da][1] + e.pa, primaD = e.preso ? e.pd : S.t[e.a][1] + e.pd;
  b.classList.toggle('alto', Math.max(TERR[e.da].y, TERR[e.a].y) > 330); b.hidden = false; b.innerHTML = `<div class="lato" style="--q:${sq(e.s).c}"><b>${esc(TERR[e.da].n)}</b><span class="ar">${primaA}</span><div class="riga">${e.A.map(() => faccia(1 + rnd(6))).join('')}</div></div><b class="vs">contro</b><div class="lato" style="--q:${sq(e.d).c}"><b>${esc(TERR[e.a].n)}</b><span class="ar">${primaD}</span><div class="riga">${e.D.map(() => faccia(1 + rnd(6))).join('')}</div></div>`;
  b.classList.add('gira'); suona('dadi'); const el = [...b.querySelectorAll('.riga')]; const giro = setInterval(() => el.forEach((r, k) => r.innerHTML = (k ? e.D : e.A).map(() => faccia(1 + rnd(6))).join('')), 70);
  H.nasc = H.vista; disegna(H.vista); manda(); H.primo = false;
  dopo(veloce ? 330 : 750, () => {
    clearInterval(giro); b.classList.remove('gira'); [e.A, e.D].forEach((d, k) => { el[k].innerHTML = d.map(faccia).join(''); d.forEach((v, j) => { const altro = (k ? e.A : e.D)[j]; if (altro === undefined) el[k].children[j].classList.add('fuori'); else el[k].children[j].classList.add((k ? v >= altro : v > altro) ? 'vince' : 'perde'); }); });
    b.querySelectorAll('.ar').forEach((x, k) => { const c = k ? e.pd : e.pa; x.innerHTML = `${(k ? primaD : primaA) - c}${c ? ` <em>−${c}</em>` : ''}`; }); H.chiudiDadi = performance.now() + 2600 / VEL; H.nasc = null;
    H.blocco = true; dopo(veloce ? 260 : 650, () => { H.blocco = false; if (H.S === S) fatto(); }); disegna();
  });
}
function giraSvelto(i) { const S = H.S, m = R.svelto(S, i); m && mossa(i, m); }
let primaT = performance.now(), botT = 0;
function tic() {
  const ora = performance.now(), dt = Math.min(2000, ora - primaT) * VEL; primaT = ora; mezzanotte(); const S = H.S;
  if (H.chiudiDadi && ora > H.chiudiDadi && !H.blocco) { H.chiudiDadi = 0; $('dadi').hidden = true; H.arco = null; disegna(); }
  if (S && S.ph !== 'fine' && !H.pausa) {
    H.resta -= dt; if (H.resta <= 0 && !S.ultimo && S.ph === 'turno') { S.ultimo = true; annuncia('Ultimo giro!', 'Poi si contano territori e continenti', null); }
    if (!H.blocco) { const pt = H.tt; H.tt -= dt; if (S.ph === 'turno' && !S.sq[R.att(S)].bot && Math.ceil(pt / 1000) !== Math.ceil(H.tt / 1000) && H.tt < 10500 && H.tt > 0) suona('tic'); }
    if (S.ph === 'schiera' && !H.blocco) { for (const i of S.ord) { if (S.sch[i] > 0 && (S.sq[i].bot || H.tt <= 0 || (!inSq(i).some(online) && H.tt < 25000))) { if (S.sq[i].bot && ora - botT < 260 / VEL) continue; botT = ora; mossa(i, S.sq[i].bot ? R.bot(S, i, {}) : R.svelto(S, i)); if (H.S.ph !== 'schiera') break; } } }
    else if (S.ph === 'turno' && !H.blocco) {
      const i = R.att(S), c = H.com && H.P.get(H.com), soli = !inSq(i).some(online); H.soli = soli && !S.sq[i].bot ? (H.soli || ora) : 0;
      if (c && !online(c) && (H.assente ??= ora) && ora - H.assente > 12000 / VEL && !soli) { H.assente = null; comando(i); disegna(); manda(); } else if (!c || online(c)) H.assente = null;
      const auto = S.sq[i].bot || (H.soli && ora - H.soli > 20000 / VEL);
      if (H.tt <= 0) { if (ora - botT > 130 / VEL) { botT = ora; giraSvelto(i); } } else if (auto && ora - botT > (S.fase === 'attacco' ? 620 : 480) / VEL) { botT = ora; mossa(i, R.bot(S, i, H.mem[i] ??= {})); }
    }
    orologi();
  }
  if (H.sporco || ora - (H.ultimo || 0) > 1000) manda();
}
function mezzanotte() { // il 31 dicembre il gioco si ferma per il brindisi
  const d = PROVA.mezz ? new Date(PROVA.mezz) : new Date(new Date().getFullYear() + 1, 0, 1), man = d - Date.now(), b = $('brindisi');
  if (!H.festa && man > 0 && man < 15000) { H.festa = 1; H.eraPausa = H.pausa; H.pausa = true; H.anno = d.getFullYear(); b.hidden = false; manda(); disegna(); H.a = +d; }
  if (H.festa === 1) { const s = Math.ceil((H.a - Date.now()) / 1000); if (s > 0) { if ($('conta').textContent !== String(s)) { $('conta').textContent = s; suona('tic'); } } else { H.festa = 2; $('conta').textContent = `Buon ${H.anno}!`; document.querySelector('#brindisi h2').textContent = 'Auguri a tutti!'; $('ripr').hidden = false; suona('fine'); let n = 0; const f = setInterval(() => { Fx.via(90, true); if (++n > 24) clearInterval(f); }, 420); } }
}
function nota(t, s) { H.log.unshift([t, s]); H.log.length = Math.min(3, H.log.length); }
let annT; function annuncia(a, b, s) { const e = $('annuncio'); e.style.setProperty('--q', s == null ? '#0d5a75' : sq(s).c); e.style.setProperty('--qt', s == null ? '#fff' : sq(s).t); e.innerHTML = `<b>${esc(a)}</b><span>${esc(b)}</span>`; e.hidden = false; e.getAnimations().forEach(x => x.cancel()); clearTimeout(annT); annT = dopo(2300, () => e.hidden = true); }

// ---------- schermate ----------
function schermo() { const S = H.S; $('casa').hidden = true; $('sala').hidden = !!S; $('tavolo').hidden = !S; $('fine').hidden = !(S && S.ph === 'fine'); if (S && !H.M) H.M = new Mappa($('mappa')); if (S && S.ph === 'fine') finale(); disegna(); }
function orologi() { $('ct').textContent = oro(H.tt); $('ct').classList.toggle('poco', H.tt < 15000); $('cr').textContent = H.S.ultimo ? 'Ultimo giro' : H.min ? oro(H.resta) : ''; }
function disegna(foto) {
  const S = H.S; if (!S) return sala(); if ($('tavolo').hidden) return;
  if (!foto) H.vista = JSON.parse(JSON.stringify(S.t)); const c = H.com && H.P.get(H.com), se = H.arco || (S.occ && { da: S.occ.da, a: S.occ.a }) || (c && c.sel) || {}; H.M.mostra(foto || H.vista, { sel: se.da, a: se.a });
  const i = R.att(S), t = $('testa'), sch = S.ph === 'schiera'; t.style.setProperty('--q', sch ? '#0d5a75' : sq(i).c); t.style.setProperty('--qt', sch ? '#fff' : sq(i).t);
  $('chi').textContent = sch ? 'Schieramento' : sq(i).n; const fasi = { rinforzi: `Rinforzi: ${S.rin} da piazzare`, attacco: 'Attacchi', sposta: 'Spostamento finale' };
  $('cosa').textContent = H.pausa ? 'In pausa' : sch ? 'Tutti insieme, 3 armate alla volta' : (c ? `Comanda ${c.n} · ` : S.sq[i].bot ? 'Gioca il bot · ' : 'Nessun telefono · ') + (S.occ ? `sposta armate in ${TERR[S.occ.a].n}` : fasi[S.fase]); $('giro').textContent = sch ? '' : `Giro ${S.giro}`; orologi(); $('pausa').textContent = H.pausa ? 'Riprendi' : 'Pausa';
  $('squadre').innerHTML = S.ord.map(j => { const q = S.sq[j], l = inSq(j); return `<li class="${q.vivo ? '' : 'morta'} ${!sch && j === i ? 'ora' : ''}" style="--q:${sq(j).c};--qt:${sq(j).t}"><b>${sq(j).n}</b><span>${q.vivo ? esc(l.length ? l.map(p => p.n).join(', ') : q.bot ? 'Bot' : 'nessuno') : 'Eliminati'}</span>${q.vivo ? `<p><i style="font-style:normal"><strong>${R.miei(S, j).length}</strong>territori</i><i style="font-style:normal"><strong>${R.arm(S, j)}</strong>armate</i><i style="font-style:normal"><strong>${sch ? S.sch[j] + S.ris[j] : q.carte.length}</strong>${sch ? 'da mettere' : 'carte'}</i></p>` : ''}</li>`; }).join('');
  $('log').innerHTML = H.log.map(([t, s]) => `<li style="--q:${sq(s).c}">${esc(t)}</li>`).join('');
}
function sala() {
  $('posti').innerHTML = SQUADRE.map((q, i) => { const l = inSq(i).filter(online); return `<button data-b="${i}" style="--q:${q.c};--qt:${q.t}" class="${l.length || H.bot.has(i) ? 'pieno' : ''}"><b>${q.n}</b><span>${l.length ? esc(l.map(p => p.n).join(', ')) : H.bot.has(i) ? 'Bot (tocca per togliere)' : 'Tocca per un bot'}</span></button>`; }).join('');
  const n = SQUADRE.filter((_, i) => inSq(i).filter(online).length || H.bot.has(i)).length; $('via').disabled = n < 2; $('via').textContent = n < 2 ? 'Servono 2 squadre' : `Inizia con ${n} squadre`; document.querySelectorAll('[data-min]').forEach(b => b.classList.toggle('si', +b.dataset.min === H.min));
}
function finale() { const S = H.S, v = S.vince, l = inSq(v); $('fine').style.setProperty('--q', sq(v).c); $('fine').style.setProperty('--qt', sq(v).t); $('fv').textContent = `Vincono i ${sq(v).n}!`; $('fp').textContent = `${l.length ? l.map(p => p.n).join(', ') + ' · ' : ''}${S.perche}`; $('fl').innerHTML = S.ord.slice().sort((a, b) => (b === v) - (a === v) || R.punti(S, b) - R.punti(S, a)).map(i => `<li style="--q:${sq(i).c};--qt:${sq(i).t}"><b>${sq(i).n}</b><span>${esc(R.obTesto(S, i))}</span><strong>${R.punti(S, i)} ${R.punti(S, i) === 1 ? 'punto' : 'punti'}</strong></li>`).join(''); }
function avviaTabellone(riprendi) {
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch { } addEventListener('pointerdown', () => AC && AC.state !== 'running' && AC.resume());
  const veglia = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => { }); } catch { } }; veglia(); document.addEventListener('visibilitychange', () => document.hidden ? salva() : veglia());
  if (riprendi) { Object.assign(H, { S: riprendi.S, min: riprendi.min, resta: riprendi.resta, com: riprendi.com, giroCom: riprendi.giroCom, tt: Math.max(30000, riprendi.tt), log: riprendi.log || [] }); for (const p of riprendi.P) H.P.set(p.id, { ...p, selk: '' }); }
  let c = cogli('mc-codice'); if (!c || Date.now() - c.t > 8 * 36e5) { c = { c: Array.from({ length: 4 }, () => 'BCDFGLMNPRSTVZ'[rnd(14)]).join(''), t: Date.now() }; pianta('mc-codice', c); }
  const url = location.href.split('#')[0] + '#' + c.c, q = qrcode(0, 'M'); q.addData(url); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 2, cellSize: 4 }); $('cod').textContent = $('cod2').textContent = c.c;
  H.rete = webSchermo(c.c, { pad: daTelefono, ferma() { }, via: id => { const p = H.P.get(id); if (!p) return; p.via = 1; if (!H.S) H.P.delete(id); disegna(); manda(); }, stato: s => { H.su = s === 'ok'; $('rete').textContent = H.su ? '' : 'Mi collego… serve Internet'; $('rete').hidden = H.su; } });
  $('posti').onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; const i = +b.dataset.b; if (inSq(i).length) return; H.bot.has(i) ? H.bot.delete(i) : H.bot.add(i); sala(); }; $('durate').onclick = e => { const b = e.target.closest('[data-min]'); if (b) { H.min = +b.dataset.min; sala(); } };
  $('via').onclick = comincia; $('pausa').onclick = () => { H.pausa = !H.pausa; disegna(); manda(); }; $('audio').onclick = () => { muto = !muto; $('audio').textContent = muto ? 'Audio no' : 'Audio sì'; };
  const chiudi = () => { H.S = null; pianta('mc-partita-2'); for (const [id, p] of H.P) if (p.via) H.P.delete(id); H.bot.clear(); $('esci2').hidden = $('tasti').hidden = true; $('dadi').hidden = true; H.arco = H.nasc = null; H.blocco = false; schermo(); manda(); }; $('ancora').onclick = chiudi; $('menu').onclick = () => { $('tasti').hidden = !$('tasti').hidden; $('esci2').hidden = true; }; $('esci').onclick = () => { $('esci2').hidden = !$('esci2').hidden; }; $('esci2').onclick = chiudi;
  $('ripr').onclick = () => { H.pausa = !!H.eraPausa; $('brindisi').hidden = true; if (H.S) disegna(); manda(); }; const fs = document.documentElement.requestFullscreen; if (fs) $('pieno').onclick = () => document.fullscreenElement ? document.exitFullscreen() : fs.call(document.documentElement).catch(() => { }); else $('pieno').hidden = true;
  schermo(); setInterval(tic, 100 / Math.min(VEL, 8));
}
