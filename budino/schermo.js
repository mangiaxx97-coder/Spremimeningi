// Lo schermo (iPad): fisica, regole, disegno. E' l'unico che decide cosa succede.
const KY = .74, RP = 32, MAXP = 20, ROUND = 5, DASH = 1.4, TORTA = 3.5;
const ARENE = [
  { nome: 'Il Biscottone', nota: 'Butta tutti nel budino', col: '#f6c27a', lato: '#a8622c' },
  { nome: 'La Ciambella', nota: 'Occhio al buco!', col: '#b9f0da', lato: '#c98a45', buco: 105 },
  { nome: 'Il Ghiacciolo', nota: 'Si scivola', col: '#d8f3ff', lato: '#6db9e0', ghiaccio: true },
  { nome: 'Il Frullatore', nota: 'Attenti alla spatola', col: '#ffe9c4', lato: '#7a4526', spatola: true },
  { nome: 'Gran finale', nota: 'Ciambella ghiacciata con spatola', col: '#ffd0e4', lato: '#a8622c', buco: 80, ghiaccio: true, spatola: true }
];
const PREMI = ['gigante', 'peperoncino', 'bolla'], PREMIO_NOME = { gigante: 'Gigante!', peperoncino: 'Super scatto!', bolla: 'Salvagente!' };
const G = { ph: 'lobby', t: 0, rd: 0, P: new Map(), R: 400, R0: 400, premi: [], torte: [], fx: [], scritte: [], out: [], ang: 0, ar: ARENE[0], bot: 0, tot: 0, rete: false };
const caso = (a, b) => a + Math.random() * (b - a), vivi = () => [...G.P.values()].filter(p => p.st === 'vivo');

// ---------- giocatori ----------
function libero(c, io) { const usati = new Set([...G.P.values()].filter(p => p !== io).map(p => p.ch)); if (c >= 0 && c < N_CH && !usati.has(c)) return c; for (let i = 1; i <= N_CH; i++) { const k = (Math.max(0, c) + i) % N_CH; if (!usati.has(k)) return k; } return 0; }
function aggiungi(id, c, bot) {
  const p = { id, nome: '', ch: libero(c), x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, fx: 0, fy: 1, cd: 0, dash: 0, st: 'vivo', punti: 0, piu: 0, colpo: null, ix: 0, iy: 0, b: 0, k: 0, g: 0, bot, via: 0, sq: 0, passo: 0, a: caso(0, 6), eff: {}, visto: performance.now() };
  if (G.ph === 'lobby') rinasci(p); else p.st = 'fant';
  G.P.set(id, p); suona('entra'); return p;
}
function rinasci(p) { const a = caso(0, 6.28), d = G.ar.buco ? G.R * .65 : caso(0, G.R * .6); Object.assign(p, { x: Math.cos(a) * d, y: Math.sin(a) * d, vx: 0, vy: 0, z: 220, vz: 0, st: 'vivo', colpo: null, eff: {}, cd: 0, dash: 0 }); }
function daPad(id, s) { // tutto cio' che arriva dai telefoni va controllato
  if (!s || typeof s !== 'object') return; const num = v => Number.isFinite(+v) ? +v : 0;
  let p = G.P.get(id);
  if (!p) {
    if (G.P.size >= MAXP) { const b = [...G.P.values()].find(q => q.bot); if (b && G.ph === 'lobby') G.P.delete(b.id); else { G.pieno = true; return; } }
    p = aggiungi(id, Math.floor(num(s.c ?? -1)), false); p.b = num(s.b); p.k = num(s.k); p.g = num(s.g);
  }
  p.nome = String(s.n || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 10); p.via = 0; p.visto = performance.now();
  let x = num(s.x), y = num(s.y); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } p.ix = x; p.iy = y;
  if (num(s.b) !== p.b) { p.b = num(s.b); p.premuto = .25; }
  if (num(s.k) !== p.k) { p.k = num(s.k); if (G.ph === 'lobby') { p.ch = libero((p.ch + 1) % N_CH, p); p.sq = 1; } }
  if (num(s.g) !== p.g) { p.g = num(s.g); if (capo() === id) vai(); }
}
const nomeDi = p => p.nome || nomeCh(p.ch), umani = () => [...G.P.values()].filter(p => !p.bot && !p.via), capo = () => umani()[0]?.id;
function vai() { if (G.ph === 'lobby' && G.P.size >= 2) partita(); else if (G.ph === 'podio') { lobby(); if (G.P.size >= 2) partita(); } }

// ---------- fasi ----------
function lobby() { G.ph = 'lobby'; G.t = 0; G.ar = ARENE[0]; G.R0 = G.R = 400; G.premi = []; G.torte = []; for (const [id, p] of G.P) { if (p.via) G.P.delete(id); else { p.punti = p.piu = 0; rinasci(p); } } schermata(); }
function partita() { G.rd = 0; for (const p of G.P.values()) p.punti = 0; round(); }
function round() {
  G.rd++; G.ar = ARENE[G.rd - 1]; G.ph = 'intro'; G.t = 0; G.out = []; G.premi = []; G.torte = []; G.ang = 0; G.prossimo = 6;
  for (const [id, p] of G.P) if (p.via > 8) G.P.delete(id);
  const L = [...G.P.values()].sort(() => Math.random() - .5), n = G.tot = L.length;
  G.R0 = G.R = Math.max(310, Math.min(500, 260 + n * 14)) + (G.ar.buco || G.ar.ghiaccio ? 20 : 0); if (G.ar.buco) G.ar = { ...G.ar, buco: G.ar.buco * G.R0 / 520 };
  L.forEach((p, i) => { rinasci(p); const a = i / n * 6.283, d = G.R * (n > 10 && i % 2 ? .52 : .74); p.x = Math.cos(a) * d; p.y = Math.sin(a) * d; p.fx = -Math.cos(a); p.fy = -Math.sin(a); p.z = 300 + i * 18; p.piu = 0; });
  schermata(); suona('round');
}
function fineRound() {
  const v = vivi()[0]; if (v) G.out.push(v); const cl = G.out.slice().reverse(); G.vince = cl[0];
  cl.forEach((p, i) => { const k = [5, 3, 2, 1][i] || 0; p.punti += k; p.piu += k; });
  G.ph = 'fine'; G.t = 0; suona('vince'); if (G.vince) coriandoli(G.vince.x, G.vince.y, 60);
}
const classifica = () => [...G.P.values()].sort((a, b) => b.punti - a.punti || b.piu - a.piu);
const posto = p => 1 + [...G.P.values()].filter(q => q.punti > p.punti).length;

// ---------- fisica ----------
function raggio(p) { return RP * (p.eff.gigante > 0 ? 1.55 : 1); }
function segna(p, da) { if (da && da !== p) p.colpo = { p: da, t: 3.5 }; }
function passo(dt) {
  const A = G.ar, mosso = G.ph !== 'intro'; G.t += dt;
  if (G.ph === 'intro' && G.t > 3.6) { G.ph = 'play'; G.t = 0; suona('via'); }
  if (G.ph === 'play') {
    const t = G.t, fin = G.R0 * .42; G.R = t < 12 ? G.R0 : t < 60 ? G.R0 + (fin - G.R0) * (t - 12) / 48 : Math.max(A.buco ? A.buco - 20 : 20, fin * (1 - (t - 60) / 16));
    if (t > 12 && Math.random() < dt * 14) { const a = caso(0, 6.28); G.fx.push({ x: Math.cos(a) * G.R, y: Math.sin(a) * G.R, z: 0, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, vz: 60, r: caso(4, 9), c: A.lato, t: 1 }); }
    if ((G.prossimo -= dt) < 0 && G.premi.length < 3) { G.prossimo = caso(5, 8); const a = caso(0, 6.28), m = (A.buco || 0) + 45, d = m + Math.random() * Math.max(0, G.R * .8 - m); G.premi.push({ k: PREMI[Math.random() * 3 | 0], x: Math.cos(a) * d, y: Math.sin(a) * d, z: 260, t: 0 }); }
  }
  if (A.spatola && G.ph === 'play') G.ang += dt * Math.min(1.7, .7 + G.t * .02);
  const V = vivi();
  for (const p of G.P.values()) {
    if (p.bot) robot(p, V, dt);
    p.sq *= Math.exp(-dt * 7); p.cd = Math.max(0, p.cd - dt); p.dash = Math.max(0, p.dash - dt); p.premuto = Math.max(0, (p.premuto || 0) - dt);
    if (p.via) p.via += dt; if (p.colpo && (p.colpo.t -= dt) < 0) p.colpo = null;
    for (const k in p.eff) p.eff[k] = Math.max(0, p.eff[k] - dt);
    const m = Math.hypot(p.ix, p.iy); if (m > .2 && p.st === 'vivo') { p.fx += (p.ix / m - p.fx) * Math.min(1, dt * 14); p.fy += (p.iy / m - p.fy) * Math.min(1, dt * 14); }
    if (p.st === 'vivo') {
      if (p.z > 0) { p.vz -= 1500 * dt; p.z += p.vz * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; p.sq = 1; } }
      const acc = A.ghiaccio ? 850 : 1300, dr = A.ghiaccio ? 1.8 : 3.5;
      if (mosso && G.ph !== 'fine') { p.vx += p.ix * acc * dt; p.vy += p.iy * acc * dt; }
      const vm = Math.hypot(p.vx, p.vy); if (!(vm < 1e6)) { rinasci(p); continue; } if (vm > 1150) { p.vx *= 1150 / vm; p.vy *= 1150 / vm; } // nelle mischie le spinte si sommano: tetto alla velocita'
      p.vx -= p.vx * dr * dt; p.vy -= p.vy * dr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.passo += Math.hypot(p.vx, p.vy) * dt * .055;
      if (p.premuto && !p.cd && mosso && G.ph !== 'fine') {
        p.premuto = 0; const f = Math.hypot(p.fx, p.fy) || 1, sp = p.eff.peperoncino > 0; p.vx += p.fx / f * 560; p.vy += p.fy / f * 560; p.dash = .28; p.cd = sp ? .55 : DASH; p.sq = -.7; suona('scatto');
        for (let i = 0; i < 5; i++) G.fx.push({ x: p.x, y: p.y + 10, z: 4, vx: -p.fx * 80 + caso(-50, 50), vy: -p.fy * 80 + caso(-50, 50), vz: 50, r: caso(6, 11), c: sp ? '#ff7a2f' : '#fff', t: .45 });
      }
      const d = Math.hypot(p.x, p.y), giu = d > G.R + 6 || (A.buco && d < A.buco - 8);
      if (giu && p.z < 4 && G.ph !== 'fine') cade(p, d);
    } else if (p.st === 'cade') {
      p.vz -= 1300 * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.z < -95) { splash(p); if (G.ph === 'lobby') { rinasci(p); } else p.st = 'fant'; }
    } else if (p.st === 'fant') {
      if (m > .25) { const w = Math.atan2(p.iy, p.ix); let da = Math.atan2(Math.sin(w - p.a), Math.cos(w - p.a)); p.a += Math.max(-2.4 * dt, Math.min(2.4 * dt, da * 6 * dt)); }
      const RR = G.R + 82; p.x = Math.cos(p.a) * RR; p.y = Math.sin(p.a) * RR; p.fx = -Math.cos(p.a); p.fy = -Math.sin(p.a);
      if (p.premuto && !p.cd && G.ph === 'play') { p.premuto = 0; p.cd = TORTA; p.sq = -.6; G.torte.push({ p, x: p.x, y: p.y, vx: p.fx * 560, vy: p.fy * 560, t: 2.2, rot: 0 }); suona('lancio'); }
    }
  }
  // urti
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
    const a = V[i], b = V[j]; if (a.st !== 'vivo' || b.st !== 'vivo' || a.z > 40 || b.z > 40) continue;
    const ra = raggio(a), rb = raggio(b); let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= ra + rb) continue; if (!d) { dx = 1; d = 1; }
    const nx = dx / d, ny = dy / d, ma = a.eff.gigante > 0 ? 3 : 1, mb = b.eff.gigante > 0 ? 3 : 1, M = ma + mb, ov = ra + rb - d;
    a.x -= nx * ov * mb / M; a.y -= ny * ov * mb / M; b.x += nx * ov * ma / M; b.y += ny * ov * ma / M;
    const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) continue;
    const J = v * 1.75 + 60, ka = a.dash > 0 ? 1.45 : 1, kb = b.dash > 0 ? 1.45 : 1; // chi scatta spinge di piu'
    a.vx -= nx * J * mb / M * kb / (ka > 1 ? 1.5 : 1); a.vy -= ny * J * mb / M * kb / (ka > 1 ? 1.5 : 1); b.vx += nx * J * ma / M * ka / (kb > 1 ? 1.5 : 1); b.vy += ny * J * ma / M * ka / (kb > 1 ? 1.5 : 1);
    segna(a, b); segna(b, a); if (v > 130) { a.sq = b.sq = .8; suona('urto', v); stelle((a.x + b.x) / 2, (a.y + b.y) / 2, v > 380 ? 7 : 3); if (v > 420) G.scossa = .25; }
  }
  if (A.spatola && (G.ph === 'play')) { const L = G.R * .9, cx = Math.cos(G.ang), cy = Math.sin(G.ang), om = Math.min(1.7, .7 + G.t * .02);
    for (const p of V) if (p.st === 'vivo') { const s = Math.max(-L, Math.min(L, p.x * cx + p.y * cy)), qx = p.x - cx * s, qy = p.y - cy * s, d = Math.hypot(qx, qy) || 1, m = raggio(p) + 12; if (d < m) { const nx = qx / d, ny = qy / d; p.x += nx * (m - d); p.y += ny * (m - d); const vb = (-cy * nx + cx * ny) * om * s, vn = p.vx * nx + p.vy * ny; if (vn < vb + 40) { p.vx += nx * (vb * 1.25 + 40 - vn); p.vy += ny * (vb * 1.25 + 40 - vn); p.sq = Math.max(p.sq, .4); } } } }
  for (const q of G.premi) { q.t += dt; q.z = Math.max(0, q.z - 420 * dt); const d = Math.hypot(q.x, q.y); if (d > G.R) q.via = 1; for (const p of V) if (!q.via && q.z < 20 && p.st === 'vivo' && Math.hypot(p.x - q.x, p.y - q.y) < raggio(p) + 24) { q.via = 1; p.eff[q.k] = q.k === 'bolla' ? 14 : 7; p.sq = 1; scritta(p.x, p.y, PREMIO_NOME[q.k], '#fff'); suona('premio'); } }
  G.premi = G.premi.filter(q => !q.via);
  for (const q of G.torte) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += dt * 9; for (const p of V) if (q.t > 0 && p.st === 'vivo' && p.z < 30 && Math.hypot(p.x - q.x, p.y - q.y) < raggio(p) + 15) { q.t = 0; const k = p.eff.gigante > 0 ? .4 : 1; p.vx += q.vx * .85 * k; p.vy += q.vy * .85 * k; p.sq = 1; segna(p, q.p); suona('splat'); for (let i = 0; i < 9; i++) G.fx.push({ x: q.x, y: q.y, z: 25, vx: caso(-120, 120), vy: caso(-120, 120), vz: caso(40, 200), r: caso(4, 10), c: i % 3 ? '#fff8ea' : '#ff5a6e', t: .7 }); } }
  G.torte = G.torte.filter(q => q.t > 0);
  for (const f of G.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vz -= (f.g ?? 420) * dt; } G.fx = G.fx.filter(f => f.t > 0).slice(-260);
  for (const s of G.scritte) { s.t -= dt; s.z += 45 * dt; } G.scritte = G.scritte.filter(s => s.t > 0);
  G.scossa = Math.max(0, (G.scossa || 0) - dt);
  if (G.ph === 'play' && (vivi().length <= 1)) fineRound();
  if (G.ph === 'fine' && G.t > 1.8 && !G.tab) { G.tab = true; schermata(); }
  if (G.ph === 'fine' && G.t > 8.5) { G.tab = false; if (G.rd < ROUND) round(); else { G.ph = 'podio'; G.t = 0; schermata(); suona('podio'); } }
}
function cade(p, d) {
  if (p.eff.bolla > 0) { p.eff.bolla = 0; const s = (G.ar.buco && d < G.ar.buco ? 1 : -1); p.vx = p.x / (d || 1) * 420 * s; p.vy = p.y / (d || 1) * 420 * s; p.x += p.vx * .05; p.y += p.vy * .05; p.z = 5; p.vz = 420; scritta(p.x, p.y, 'Salvo!', '#fff'); suona('premio'); return; }
  p.st = 'cade'; p.vz = 160; p.vx *= .55; p.vy *= .55; p.dentro = d < G.R; if (G.ph !== 'play') return;
  p.a = Math.atan2(p.y, p.x); G.out.push(p); const k = p.colpo && p.colpo.p;
  if (k && G.P.has(k.id)) { k.punti++; k.piu++; scritta(k.x, k.y, '+1', '#ffe14d'); }
}
function robot(p, V, dt) {
  p.pensa = (p.pensa || 0) - dt; if (p.pensa > 0) return; p.pensa = caso(.12, .3);
  if (p.st === 'fant') { p.ix = Math.cos(p.a + caso(-1, 1)); p.iy = Math.sin(p.a + caso(-1, 1)); if (Math.random() < .06) p.premuto = .2; return; }
  const d = Math.hypot(p.x, p.y) || 1, b = G.ar.buco || 0, anello = b ? (b + G.R) / 2 : 0;
  let tx = 0, ty = 0, best = 1e9, n = null; for (const q of V) if (q !== p && q.st === 'vivo') { const e = Math.hypot(q.x - p.x, q.y - p.y); if (e < best) { best = e; n = q; } }
  if (n) { tx = (n.x - p.x) / (best || 1); ty = (n.y - p.y) / (best || 1); }
  const px = p.x + p.vx * .35, py = p.y + p.vy * .35, pd = Math.hypot(px, py) || 1;
  let w = pd > G.R * .78 ? 2.6 : pd > G.R * .6 ? .6 : 0, s = -1; if (b && pd < b + 60) { w = 2.6; s = 1; }
  tx += px / pd * w * s + caso(-.35, .35); ty += py / pd * w * s + caso(-.35, .35); const m = Math.hypot(tx, ty) || 1; p.ix = tx / m; p.iy = ty / m;
  if (n && best < 130 && w < 1 && Math.random() < .35 && G.ph !== 'lobby') p.premuto = .2;
  if (G.ph === 'lobby') { p.ix *= .6; p.iy *= .6; }
}

// ---------- effetti ----------
function scritta(x, y, s, c) { G.scritte.push({ x, y, z: 70, s, c, t: 1.1 }); }
function stelle(x, y, n) { for (let i = 0; i < n; i++) G.fx.push({ x, y, z: 30, vx: caso(-190, 190), vy: caso(-190, 190), vz: caso(20, 160), r: caso(5, 9), c: '#ffe14d', t: .4, stella: 1 }); }
function coriandoli(x, y, n) { for (let i = 0; i < n; i++) G.fx.push({ x, y, z: 30, vx: caso(-260, 260), vy: caso(-200, 200), vz: caso(200, 560), g: 380, r: caso(5, 9), c: ['#ffe14d', '#5bc0eb', '#5dc452', '#fff', '#ff8a3d'][i % 5], t: 2.2, cor: 1 }); }
function splash(p) { suona('splash'); if (G.ph === 'play') scritta(p.x, p.y, 'Splash!', '#fff'); for (let i = 0; i < 16; i++) G.fx.push({ x: p.x, y: p.y, z: -80, vx: caso(-130, 130), vy: caso(-90, 90), vz: caso(180, 420), g: 800, r: caso(6, 15), c: i % 3 ? '#ff7da6' : '#ffb3cb', t: .9 }); }
let AC = null, muto = false, ultU = 0;
function suona(k, v) {
  if (!AC || muto || AC.state !== 'running') return; const t = AC.currentTime;
  const n = (f, d, o = {}) => { const os = AC.createOscillator(), g = AC.createGain(), s = t + (o.a || 0); os.type = o.w || 'triangle'; os.frequency.setValueAtTime(f, s); if (o.f) os.frequency.exponentialRampToValueAtTime(o.f, s + d); g.gain.setValueAtTime(o.v || .16, s); g.gain.exponentialRampToValueAtTime(.001, s + d); os.connect(g).connect(AC.destination); os.start(s); os.stop(s + d); };
  if (k === 'urto') { if (t - ultU < .05) return; ultU = t; n(150 + Math.min(200, v * .3), .14, { f: 70, v: Math.min(.3, .08 + v / 2500) }); }
  if (k === 'scatto') n(300, .16, { f: 760, w: 'sine', v: .08 });
  if (k === 'splash') { n(420, .4, { f: 60, w: 'sine', v: .3 }); n(900, .22, { f: 200, a: .06, v: .08 }); }
  if (k === 'lancio') n(700, .22, { f: 260, w: 'sine', v: .09 });
  if (k === 'splat') n(220, .2, { f: 50, w: 'square', v: .1 });
  if (k === 'premio') [523, 659, 784].forEach((f, i) => n(f, .14, { a: i * .07, v: .13 }));
  if (k === 'entra') { n(392, .1); n(587, .16, { a: .09 }); }
  if (k === 'bip') n(440, .16, { w: 'square', v: .09 });
  if (k === 'via') n(880, .45, { w: 'square', v: .1 });
  if (k === 'round') [330, 392, 494].forEach((f, i) => n(f, .16, { a: i * .12 }));
  if (k === 'vince') [523, 523, 659, 784].forEach((f, i) => n(f, i === 3 ? .5 : .13, { a: i * .13 }));
  if (k === 'podio') [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => n(f, i === 6 ? .9 : .17, { a: i * .16, v: .18 }));
}

// ---------- disegno ----------
let cv, g, W, H, DPR, vista = { x: 0, y: 0, s: 1 };
const DECO = Array.from({ length: 70 }, (_, i) => ({ a: i * 2.399, d: Math.sqrt((i + .5) / 70), r: (i * 37 % 100) / 100, c: i % 5 }));
const F = 'Lilita, ui-rounded, system-ui, sans-serif';
function testo(s, x, y, px, col, bordo = px * .2) { g.font = `${px}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (bordo) { g.lineWidth = bordo; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
function misura() { DPR = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
function inquadra(dt) {
  let x = 0, y = 58, w = W, h = H - 58; if (G.ph === 'lobby') { const r = document.getElementById('lobby').getBoundingClientRect(); y = 0; h = H; if (W > H) { x = r.right; w = W - x; } else { y = r.bottom; h = H - y; } }
  const R = G.R0 + (G.ph === 'lobby' ? 30 : 118), s = Math.min(w / (2 * R), h / (2 * R * KY + 84)), t = { x: x + w / 2, y: y + h / 2 - 8 * s, s }, k = vista.ok ? Math.min(1, dt * 5) : 1;
  for (const q of ['x', 'y', 's']) vista[q] += (t[q] - vista[q]) * k; vista.ok = true;
}
const sx = x => vista.x + x * vista.s, sy = (y, z = 0) => vista.y + y * vista.s * KY - z * vista.s;
function bordoArena(R, dy) { g.beginPath(); const n = 144; for (let i = 0; i <= n; i++) { const a = i / n * 6.28319, r = G.ar.nome === 'Il Biscottone' ? R * (1 + .014 * Math.cos(a * 36)) : R; g.lineTo(sx(Math.cos(a) * r), sy(Math.sin(a) * r) + dy); } g.closePath(); }
function ell(x, y, a, b, f) { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); g.fillStyle = f; g.fill(); }
function mare(t) {
  g.fillStyle = '#e83f78'; g.fillRect(0, 0, W, H); const s = vista.s; g.lineWidth = 9 * s;
  for (let i = 0; i < 6; i++) { const k = (t * .12 + i / 6) % 1; g.strokeStyle = `rgba(255,150,185,${.5 * (1 - k)})`; g.beginPath(); g.ellipse(sx(0), sy(0) + 50 * s, (G.R + 20 + k * 520) * s, (G.R + 20 + k * 520) * s * KY, 0, 0, 7); g.stroke(); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + .5, d = G.R0 + 175 + (i * 83 % 90), x = sx(Math.cos(a) * d * 1.32), y = sy(Math.sin(a) * d) + Math.sin(t * 1.3 + i) * 5 * s, r = (26 + i * 13 % 22) * s;
    if (i % 3 === 0) { ell(x, y + r * .5, r * 1.1, r * .45, '#c42a60'); ell(x, y, r, r * .95, '#8f1741'); for (let k = 0; k < 7; k++) ell(x + Math.cos(k * .9) * r * .55, y + Math.sin(k * .9) * r * .5, r * .33, r * .33, k % 2 ? '#d2275f' : '#b81d50'); ell(x - r * .3, y - r * .4, r * .16, r * .12, '#ff9dbb'); }
    else { ell(x, y + r * .45, r * 1.5, r * .55, '#c42a60'); ell(x, y + r * .15, r * 1.35, r * .6, '#ffe9d6'); ell(x, y - r * .25, r * .95, r * .5, '#fff4e6'); ell(x + r * .05, y - r * .6, r * .5, r * .38, '#fffaf2'); } }
}
function arena(t) {
  const A = G.ar, s = vista.s, sp = 46 * s, R = G.R, scos = G.scossa ? Math.sin(t * 90) * 4 * s : 0; g.save(); g.translate(scos, 0);
  ell(sx(0), sy(0) + sp * 1.35, (R + 16) * s, (R + 16) * s * KY, 'rgba(130,15,60,.35)');
  g.fillStyle = A.lato; for (let i = 4; i >= 1; i--) { bordoArena(R, sp * i / 4); g.fill(); } g.lineWidth = 4 * s; g.strokeStyle = INK; bordoArena(R, sp); g.stroke(); g.fillStyle = A.lato; for (let i = 3; i >= 1; i--) { bordoArena(R, sp * i / 4); g.fill(); }
  bordoArena(R, 0); g.fillStyle = A.col; g.fill(); g.stroke(); g.save(); bordoArena(R, 0); g.clip();
  ell(sx(0), sy(0), R * .93 * s, R * .93 * s * KY, tinta(A.col, .28));
  const ice = A.ghiaccio, donut = A.buco;
  for (const d of DECO) { const x = sx(Math.cos(d.a) * d.d * 520), y = sy(Math.sin(d.a) * d.d * 520);
    if (ice) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4 * s; if (d.c < 3) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (20 + d.r * 40) * s, y - (12 + d.r * 22) * s); g.stroke(); } }
    if (donut) { g.save(); g.translate(x, y); g.rotate(d.r * 6); g.lineCap = 'round'; g.lineWidth = 8 * s; g.strokeStyle = ['#ff5a8a', '#ffd23f', '#fff', '#5b8def', '#ff8a3d'][d.c]; g.beginPath(); g.moveTo(-8 * s, 0); g.lineTo(8 * s, 0); g.stroke(); g.restore(); }
    else if (!ice && !A.spatola) ell(x, y, 5 * s, 4 * s, '#c98a45'); }
  if (A.spatola && !donut) { g.strokeStyle = 'rgba(200,140,80,.45)'; g.lineWidth = 10 * s; g.beginPath(); for (let a = 0; a < 26; a += .15) g.lineTo(sx(Math.cos(a + G.ang) * a * 20), sy(Math.sin(a + G.ang) * a * 20)); g.stroke(); }
  if (G.ph === 'play' && G.t > 10 && G.R > 60) { g.strokeStyle = `rgba(230,40,80,${.35 + .3 * Math.sin(t * 8)})`; g.lineWidth = 16 * s; g.beginPath(); g.ellipse(sx(0), sy(0), (R - 6) * s, (R - 6) * s * KY, 0, 0, 7); g.stroke(); }
  g.restore();
  if (donut) { const b = A.buco * s; g.save(); g.beginPath(); g.ellipse(sx(0), sy(0), b, b * KY, 0, 0, 7); g.fillStyle = A.lato; g.fill(); g.clip(); ell(sx(0), sy(0) + sp, b, b * KY, '#c42a60'); ell(sx(0), sy(0) + sp * 1.3, b * .8, b * KY * .7, '#e83f78'); g.restore(); g.strokeStyle = INK; g.lineWidth = 4 * s; g.beginPath(); g.ellipse(sx(0), sy(0), b, b * KY, 0, 0, 7); g.stroke(); }
  g.restore();
}
function spatola() { if (!G.ar.spatola || G.ph === 'lobby') return; const s = vista.s, L = G.R * .9, c = Math.cos(G.ang), n = Math.sin(G.ang); g.lineCap = 'round'; for (const [w, col, z] of [[30, 'rgba(90,30,30,.25)', 0], [32, INK, 14], [23, '#ff5a4f', 14], [7, '#ff9d8a', 20]]) { g.strokeStyle = col; g.lineWidth = w * s; g.beginPath(); g.moveTo(sx(-c * L), sy(-n * L, z)); g.lineTo(sx(c * L), sy(n * L, z)); g.stroke(); } ell(sx(0), sy(0, 16), 24 * s, 19 * s, INK); ell(sx(0), sy(0, 18), 18 * s, 14 * s, '#ffd23f'); }
function premio(q, t) {
  const s = vista.s, x = sx(q.x), y = sy(q.y, q.z + 14 + Math.sin(t * 4) * 4); ell(sx(q.x), sy(q.y), 20 * s, 12 * s, 'rgba(60,20,30,.25)'); g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 3.5; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round';
  if (q.k === 'gigante') { g.beginPath(); g.moveTo(-15, 2); g.lineTo(-11, 22); g.lineTo(11, 22); g.lineTo(15, 2); g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-20, 4); g.bezierCurveTo(-26, -24, 26, -24, 20, 4); g.closePath(); g.fillStyle = '#b9652b'; g.fill(); g.stroke(); for (const [a, b] of [[-8, -7], [4, -11], [9, -2], [-2, -1]]) ell(a, b, 2.6, 2.6, '#ffe9b8'); }
  if (q.k === 'peperoncino') { g.beginPath(); g.moveTo(-10, -12); g.bezierCurveTo(12, -20, 20, 6, -14, 24); g.bezierCurveTo(-2, 8, -10, 2, -10, -12); g.fillStyle = '#ff3b30'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-3, -14); g.quadraticCurveTo(-4, -24, 6, -26); g.lineWidth = 6; g.strokeStyle = '#2f9e44'; g.stroke(); }
  if (q.k === 'bolla') { g.beginPath(); g.arc(0, 0, 19, 0, 7); g.arc(0, 0, 8, 0, 7, true); g.fillStyle = '#fff'; g.fill('evenodd'); g.save(); g.clip('evenodd'); g.fillStyle = '#ff5a4f'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 22, i * 1.571, i * 1.571 + .78); g.fill(); } g.restore(); g.beginPath(); g.arc(0, 0, 19, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke(); }
  g.restore();
}
function figura(p, t) {
  const s = vista.s, r = raggio(p), sp = Math.hypot(p.vx, p.vy), x = sx(p.x), fant = p.st === 'fant', y = sy(p.y, p.z + r * .55 + (fant ? 16 + Math.sin(t * 3 + p.a * 4) * 6 : 0));
  if (p.st === 'vivo') ell(x, sy(p.y) + 3 * s, r * .95 * s, r * .5 * s, 'rgba(60,20,30,.28)');
  g.save(); g.translate(x, y); if (p.st === 'cade') g.rotate(p.vx * .002 * (160 - p.vz) * .01);
  if (fant) { for (const [a, b, c] of [[-.75, .75, .5], [.75, .75, .5], [0, .9, .65]]) ell(a * r * s, b * r * s, c * r * s, c * r * .75 * s, '#fff4f8'); g.globalAlpha = p.via ? .3 : .8; }
  if (p.via && !fant) g.globalAlpha = .45;
  if (p.eff.peperoncino > 0) for (let i = 0; i < 3; i++) ell(caso(-.5, .5) * r * s, (1 - i * .2) * r * s, r * .5 * s, r * .35 * s, ['#ff3b30', '#ff8a1f', '#ffd23f'][i]);
  critter(g, r * s * (fant ? .82 : 1), p.ch, { dx: p.fx, dy: p.fy, passo: p.passo, corre: p.st === 'vivo' && p.z < 2 ? Math.min(1, sp / 160) : 0, sq: p.sq, blink: (t + p.a * 3) % 3.7 < .13, grinta: p.dash > 0 || p.eff.gigante > 0, paura: p.st === 'cade', t });
  if (p.eff.bolla > 0) { g.lineWidth = 3 * s; g.strokeStyle = 'rgba(255,255,255,.95)'; g.fillStyle = 'rgba(180,235,255,.28)'; g.beginPath(); g.arc(0, 0, r * 1.45 * s, 0, 7); g.fill(); g.stroke(); }
  g.restore();
  if (p.st === 'cade' || (p.bot && fant)) return; const alto = [1.05, 2.05, 1.35, 1.35, 1.7, 1.75, 1.2, 1.5, 1.5, 1.55][p.ch % 10] + .3;
  testo(nomeDi(p), x, y - r * alto * s - 4, Math.max(13, (G.P.size > 12 ? 17 : 20) * s), '#fff');
}
function disegna(t) {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); mare(t); const P = [...G.P.values()], s = vista.s;
  const giu = P.filter(p => p.st === 'cade'); giu.filter(p => p.y < 0 && !p.dentro).forEach(p => figura(p, t)); P.filter(p => p.st === 'fant' && p.y < 0).forEach(p => figura(p, t));
  arena(t); spatola(); giu.filter(p => p.dentro && p.z > -30).forEach(p => figura(p, t));
  [...P.filter(p => p.st === 'vivo').map(p => [p.y, () => figura(p, t)]), ...G.premi.map(q => [q.y, () => premio(q, t)])].sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  giu.filter(p => p.y >= 0 && !p.dentro).forEach(p => figura(p, t)); P.filter(p => p.st === 'fant' && p.y >= 0).sort((a, b) => a.y - b.y).forEach(p => figura(p, t));
  for (const q of G.torte) { g.save(); g.translate(sx(q.x), sy(q.y, 34)); g.rotate(q.rot); ell(0, 0, 18 * s, 14 * s, INK); ell(0, 0, 15 * s, 11 * s, '#e0a050'); ell(0, -1 * s, 12 * s, 9 * s, '#fff8ea'); ell(0, -2 * s, 4 * s, 4 * s, '#ff3b50'); g.restore(); }
  for (const f of G.fx) { const x = sx(f.x), y = sy(f.y, f.z), r = f.r * s * Math.min(1, f.t * 3); if (f.stella) { g.save(); g.translate(x, y); g.rotate(f.t * 9); g.fillStyle = f.c; g.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * .5 : r * 1.3; g.lineTo(Math.cos(i * .628) * k, Math.sin(i * .628) * k); } g.fill(); g.restore(); } else if (f.cor) { g.save(); g.translate(x, y); g.rotate(f.t * 7 + f.r); g.fillStyle = f.c; g.fillRect(-r, -r * .5 * Math.abs(Math.sin(f.t * 8)), r * 2, r); g.restore(); } else ell(x, y, r, r, f.c); }
  for (const q of G.scritte) { g.globalAlpha = Math.min(1, q.t * 2); testo(q.s, sx(q.x), sy(q.y, q.z), Math.max(18, 30 * s), q.c); g.globalAlpha = 1; }
  if (G.ph !== 'lobby' && G.ph !== 'podio') barra();
  const cx = W / 2, cy = H / 2, u = Math.min(W, H) / 100;
  if (G.ph === 'intro') {
    const n = 3 - Math.floor(G.t - .6); if (n !== G.bip && n > 0 && n < 4) { G.bip = n; suona('bip'); }
    testo(`Round ${G.rd} di ${ROUND}`, cx, cy - 21 * u, 5 * u, '#ffe14d'); testo(G.ar.nome, cx, cy - 12 * u, 11 * u, '#fff'); testo(G.ar.nota, cx, cy - 3 * u, 4.6 * u, '#fff');
    if (n > 0 && n < 4) { const k = 1 + .5 * (1 - ((G.t - .6) % 1 + 1) % 1); testo(String(n), cx, cy + 15 * u, 17 * u * k, '#ffe14d'); }
  }
  if (G.ph === 'play' && G.t < .8) testo('Via!', cx, cy, 20 * u * (1 + G.t * .4), '#ffe14d');
  if (G.ph === 'fine' && G.t < 1.8 && G.vince) testo(`Vince ${nomeDi(G.vince)}!`, cx, cy - 20 * u, Math.min(12 * u, W / 9), '#ffe14d');
  if (G.ph === 'podio') { if (Math.random() < .12) coriandoli(caso(-500, 500), caso(-300, 0), 5); }
}
function barra() { // testine e punti in alto
  const L = classifica(), w = Math.min(74, (W - 150) / L.length), r = Math.min(15, w * .27), x0 = W / 2 - w * L.length / 2 + w / 2;
  L.forEach((p, i) => { const x = x0 + i * w; g.globalAlpha = p.st === 'vivo' ? 1 : .5; g.save(); g.translate(x - w * .14, 32); critter(g, r, p.ch, {}); g.restore(); g.globalAlpha = 1; testo(String(p.punti), x + w * .26, 36, Math.max(14, r * 1.35), '#fff'); });
}

// ---------- pannelli HTML ----------
const E = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
function riga(p, pos) { const li = E('li'), c = E('canvas'); li.style.setProperty('--c', coloreCh(p.ch)); li.append(E('b', 'pos', pos), c, E('span', 'nome', nomeDi(p)), E('span', 'piu', G.ph === 'fine' && p.piu ? `+${p.piu}` : ''), E('b', 'tot', p.punti)); requestAnimationFrame(() => ritratto(c, p.ch, { grinta: pos === 1 })); return li; }
function schermata() {
  const $ = i => document.getElementById(i); $('lobby').hidden = G.ph !== 'lobby'; document.body.classList.toggle('in-lobby', G.ph === 'lobby'); const tab = $('tabella'); tab.hidden = !(G.ph === 'fine' && G.tab || G.ph === 'podio');
  if (!tab.hidden) {
    const L = classifica(), fin = G.ph === 'podio'; $('tab-titolo').textContent = fin ? `Vince ${nomeDi(L[0])}!` : `Dopo il round ${G.rd} di ${ROUND}`; $('tab-nota').textContent = fin ? '' : `Prossima arena: ${G.rd < ROUND ? ARENE[G.rd].nome : 'il podio'}`; $('tab-nota').hidden = fin;
    const pod = $('podio'); pod.hidden = !fin; pod.replaceChildren(); if (fin) for (const i of [1, 0, 2]) if (L[i]) { const d = E('div', 'gr g' + (i + 1)), c = E('canvas'); d.style.setProperty('--c', coloreCh(L[i].ch)); d.append(c, E('span', 'nome', nomeDi(L[i])), E('b', 'blocco', `${L[i].punti}`)); pod.append(d); requestAnimationFrame(() => ritratto(c, L[i].ch, { grinta: i === 0, paura: i === 2 })); }
    const ol = $('lista'); ol.classList.toggle('due', L.length > 8); ol.replaceChildren(...(fin ? L.slice(3) : L).map(p => riga(p, posto(p)))); $('fine-tasti').hidden = !fin;
  }
  aggiornaLobby();
}
let vistoLobby = '';
function aggiornaLobby() {
  const $ = i => document.getElementById(i), n = G.P.size, um = umani().length, k = [n, um, G.pieno].join(); if (k === vistoLobby) return; vistoLobby = k;
  $('conta').textContent = um === 0 ? 'Nessun telefono collegato' : um === 1 ? '1 telefono collegato' : `${um} telefoni collegati`; $('inizia').disabled = n < 2; $('inizia').textContent = n < 2 ? 'Servono 2 giocatori' : 'Inizia la partita';
  $('nbot').textContent = [...G.P.values()].filter(p => p.bot).length;
}
function avviaSchermo(urlGioco, codice) {
  const $ = i => document.getElementById(i); cv = $('scena'); g = cv.getContext('2d'); cv.hidden = false; mostra(null); misura(); addEventListener('resize', misura);
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch { }
  addEventListener('pointerdown', () => AC && AC.state !== 'running' && AC.resume());
  const veglia = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => { }); } catch { } }; veglia(); document.addEventListener('visibilitychange', () => document.hidden || veglia());
  if (urlGioco) { disegnaQR($('qr'), urlGioco); $('indirizzo').textContent = codice || urlGioco.replace(/^https?:\/\//, ''); $('indirizzo').classList.toggle('codice', !!codice); } else $('invito').hidden = true;
  const rete = Rete.schermo({ pad: daPad, ferma: id => { const p = G.P.get(id); if (p) p.ix = p.iy = 0; }, via: id => { const p = G.P.get(id); if (!p) return; p.ix = p.iy = 0; p.via = p.via || .01; }, stato: s => { $('rete').textContent = s === 'ok' ? '' : s === 'attesa' ? 'Mi collego…' : s === 'doppio' ? 'Il gioco è stato aperto su un altro schermo.' : 'Qui i telefoni non possono collegarsi. Puoi provare il gioco con i bot.'; $('rete').hidden = s === 'ok'; } }, codice); window.RT = rete;
  $('inizia').onclick = vai; $('rivincita').onclick = vai; $('torna').onclick = lobby; $('piu').onclick = () => { if (G.P.size < MAXP) aggiungi('bot' + ++G.bot, Math.random() * N_CH | 0, true); }; $('meno').onclick = () => { const b = [...G.P.values()].filter(p => p.bot).pop(); if (b) G.P.delete(b.id); };
  $('audio').onclick = () => { muto = !muto; $('audio').textContent = muto ? 'Audio spento' : 'Audio acceso'; };
  $('esci').onclick = () => { if (G.ph !== 'lobby') { G.tab = false; lobby(); } }; const fs = document.documentElement.requestFullscreen; if (fs) $('pieno').onclick = () => document.fullscreenElement ? document.exitFullscreen() : fs.call(document.documentElement).catch(() => { $('pieno').hidden = true; }); else $('pieno').hidden = true;
  $('tasti').hidden = false; lobby();
  let prima = performance.now(), invio = 0, ultimo = '';
  const giro = ora => {
    let dt = Math.min(.1, (ora - prima) / 1000); prima = ora; const n = Math.max(1, Math.ceil(dt / .009)); for (let i = 0; i < n; i++) passo(dt / n);
    if (G.ph === 'lobby') for (const [id, p] of G.P) if (p.via > 4) G.P.delete(id);
    inquadra(dt); disegna(ora / 1000); aggiornaLobby(); $('esci').hidden = G.ph === 'lobby';
    if (ora - invio > 100) { const pp = {}; for (const p of G.P.values()) if (!p.bot) pp[p.id] = [p.st === 'vivo' ? 1 : p.st === 'cade' ? 3 : 2, p.punti, p.ch, posto(p), p.piu]; const s = { ph: G.ph, rd: G.rd, capo: capo() || '', ok: G.P.size > 1, p: pp }; if (G.pieno && G.P.size >= MAXP) s.pieno = 1; const j = JSON.stringify(s); if (j !== ultimo || ora - invio > 1500) { ultimo = j; invio = ora; rete.send(s); } }
    requestAnimationFrame(giro);
  }; requestAnimationFrame(giro);
}
function disegnaQR(c, url) { const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), k = Math.max(4, Math.ceil(480 / (n + 6))); c.width = c.height = (n + 6) * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = INK; for (let r = 0; r < n; r++) for (let j = 0; j < n; j++) if (q.isDark(r, j)) x.fillRect((j + 3) * k, (r + 3) * k, k, k); }
