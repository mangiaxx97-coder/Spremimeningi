// Regole del RisiKo! classico (mappa e grafica sono originali), senza schermo: uno stato S e le mosse che lo cambiano. Decide tutto l'iPad.
const SQUADRE = [{ n: 'Rossi', c: '#e5352c', t: '#fff' }, { n: 'Blu', c: '#2f62e0', t: '#fff' }, { n: 'Gialli', c: '#ffc61a', t: '#1c1430' }, { n: 'Verdi', c: '#1fa04b', t: '#fff' }, { n: 'Viola', c: '#9340d6', t: '#fff' }, { n: 'Neri', c: '#3b3647', t: '#fff' }];
const SIMB = ['carro', 'nave', 'aereo'], SIMB_N = { carro: 'Carro', nave: 'Nave', aereo: 'Aereo', jolly: 'Jolly' };
const simb = c => c[0] === '*' ? 'jolly' : SIMB[IDS.indexOf(c) % 3];
const rnd = n => Math.floor(Math.random() * n), mesc = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const R = {
  nuova(attive) { // attive: [{i, bot}]
    const n = attive.length, ord = mesc(attive), S = { v: 1, ph: 'schiera', sq: {}, ord: ord.map(a => a.i), t: {}, tu: 0, giro: 1, fase: '', rin: 0, occ: null, conq: false, mazzo: mesc([...IDS, '*1', '*2']), scarti: [], sch: {}, ris: {}, tris: false, vince: null, perche: '', turno: 0 };
    for (const a of ord) S.sq[a.i] = { bot: !!a.bot, vivo: true, carte: [], ob: null };
    mesc(IDS).forEach((id, k) => S.t[id] = [S.ord[k % n], 1]);
    // armate iniziali: 1 per territorio, poi 3 alla volta finche' finiscono (tutte le squadre insieme, per fare prima)
    const tot = [0, 0, 40, 35, 30, 25, 20][n];
    for (const i of S.ord) S.ris[i] = Math.max(0, tot - R.miei(S, i).length); R.ondata(S);
    // i 14 obiettivi: 2 di territori, 6 di continenti, 6 armate da distruggere. Se il colore non c'e' o e' il proprio: 24 territori
    const ob = mesc([{ k: 'num', n: 24 }, { k: 'due', n: 18 }, ...[['NA', 'AF'], ['NA', 'OC'], ['AS', 'OC'], ['AS', 'AF']].map(c => ({ k: 'cont', c })), ...[['EU', 'SA'], ['EU', 'OC']].map(c => ({ k: 'cont', c, terzo: 1 })), ...SQUADRE.map((_, s) => ({ k: 'via', s, n: 24 }))]);
    for (const i of S.ord) { const o = ob.pop(); S.sq[i].ob = o.k === 'via' && (o.s === i || !S.sq[o.s]) ? { k: 'num', n: 24 } : o; if (n === 2 && S.sq[i].ob.n) S.sq[i].ob.n += 6; } // in due (non previsto dal regolamento) servono piu' territori
    return S;
  },
  ondata(S) { let q = 0; for (const i of S.ord) { const k = Math.min(3, S.ris[i]); S.sch[i] = k; S.ris[i] -= k; q += k; } S.ond = (S.ond || 0) + 1; return q; },
  // nessuno puo' essere eliminato prima della fine del quarto giro
  protetto: (S, t) => S.giro <= 4 && R.miei(S, S.t[t][0]).length === 1,
  miei: (S, i) => IDS.filter(t => S.t[t][0] === i),
  tutto: (S, i, c) => DI[c].every(t => S.t[t][0] === i),
  arm: (S, i) => R.miei(S, i).reduce((a, t) => a + S.t[t][1], 0),
  att: S => S.ord[S.tu],
  punti: (S, i) => R.miei(S, i).length + Object.keys(CONT).reduce((a, c) => a + (R.tutto(S, i, c) ? CONT[c].b : 0), 0),
  rinforzi: (S, i) => Math.floor(R.miei(S, i).length / 3) + Object.keys(CONT).reduce((a, c) => a + (R.tutto(S, i, c) ? CONT[c].b : 0), 0),
  // continenti da prendere: per "e un terzo a scelta" conta quello piu' vicino
  meta(S, i) { const o = S.sq[i].ob; if (!o.terzo) return o.c; const manca = c => DI[c].filter(t => S.t[t][0] !== i).length; return [...o.c, Object.keys(CONT).filter(c => !o.c.includes(c)).sort((a, b) => manca(a) - manca(b))[0]]; },
  obTesto(S, i) { const o = S.sq[i].ob; return o.k === 'cont' ? 'Conquistate ' + (o.terzo ? o.c.map(c => CONT[c].n).join(', ') + ' e un terzo continente a scelta' : o.c.map(c => CONT[c].n).join(' e ')) : o.k === 'num' ? `Conquistate ${o.n} territori` : o.k === 'due' ? `Conquistate ${o.n} territori e presidiateli con almeno 2 armate ciascuno` : `Distruggete le armate dei ${SQUADRE[o.s].n}. Se le distrugge un altro, conquistate ${o.n} territori`; },
  obStato(S, i) { // [fatto, totale]
    const o = S.sq[i].ob, m = R.miei(S, i); if (o.k === 'cont') { const l = R.meta(S, i).flatMap(c => DI[c]); return [l.filter(t => S.t[t][0] === i).length, l.length]; }
    if (o.k === 'num') return [Math.min(o.n, m.length), o.n]; if (o.k === 'due') return [Math.min(o.n, m.filter(t => S.t[t][1] > 1).length), o.n];
    if (o.fatto) return [1, 1]; if (!S.sq[o.s].vivo) return [Math.min(o.n, m.length), o.n]; const r = R.miei(S, o.s).length; return [IDS.length - r, IDS.length, `Ai ${SQUADRE[o.s].n} restano ${r} territori`];
  },
  verifica(S, i, ev) { const [a, b] = R.obStato(S, i); if (a >= b && S.sq[i].vivo) { S.ph = 'fine'; S.vince = i; S.perche = R.obTesto(S, i); ev.push({ k: 'fine' }); return true; } const v = S.ord.filter(j => S.sq[j].vivo); if (v.length === 1) { S.ph = 'fine'; S.vince = v[0]; S.perche = 'Tutto il mondo ai loro piedi'; ev.push({ k: 'fine' }); return true; } return false; },
  valore(S, i, tre) { const s = tre.map(simb), j = s.filter(x => x === 'jolly').length, r = s.filter(x => x !== 'jolly'), u = new Set(r).size; let v = 0; if (tre.length !== 3 || j > 1) return 0; if (j) v = u === 1 ? 12 : 0; else if (u === 3) v = 10; else if (u === 1) v = { carro: 4, nave: 6, aereo: 8 }[r[0]]; return v && v + 2 * tre.filter(c => c[0] !== '*' && S.t[c][0] === i).length; },
  tris(S, i) { const c = S.sq[i].carte; let b = null, bv = 0; for (let x = 0; x < c.length; x++) for (let y = x + 1; y < c.length; y++) for (let z = y + 1; z < c.length; z++) { const v = R.valore(S, i, [c[x], c[y], c[z]]); if (v > bv) { bv = v; b = [c[x], c[y], c[z]]; } } return b && { c: b, v: bv }; },
  inizia(S, ev) { const i = R.att(S); S.ph = 'turno'; S.rin = R.rinforzi(S, i); S.tris = false; S.fase = S.rin || R.tris(S, i) ? 'rinforzi' : 'attacco'; S.conq = false; S.occ = null; S.turno++; ev.push({ k: 'turno', s: i, n: S.rin }); R.verifica(S, i, ev); },
  chiudi(S, ev) { // fine turno
    const i = R.att(S), q = S.sq[i]; if (S.conq) { if (!S.mazzo.length) { S.mazzo = mesc(S.scarti); S.scarti = []; } if (S.mazzo.length) { q.carte.push(S.mazzo.pop()); ev.push({ k: 'carta', s: i }); } }
    if (R.verifica(S, i, ev)) return; do { S.tu++; if (S.tu >= S.ord.length) { S.tu = 0; S.giro++; if (S.ultimo) return R.aPunti(S, ev); } } while (!S.sq[R.att(S)].vivo); R.inizia(S, ev);
  },
  aPunti(S, ev) { const v = S.ord.filter(j => S.sq[j].vivo).sort((a, b) => R.punti(S, b) - R.punti(S, a) || R.arm(S, b) - R.arm(S, a)); S.ph = 'fine'; S.vince = v[0]; S.perche = `Tempo scaduto: vincono con ${R.punti(S, v[0])} punti`; ev.push({ k: 'fine' }); },
  // esegue una mossa della squadra i; torna gli eventi, o null se non e' valida
  fai(S, i, m) {
    const ev = [], T = S.t, int = v => Math.floor(+v) || 0, mio = t => T[t] && T[t][0] === i;
    if (S.ph === 'schiera') { if (m.k !== 'metti' || !mio(m.t)) return null; const n = Math.min(int(m.n), S.sch[i] || 0); if (n < 1) return null; T[m.t][1] += n; S.sch[i] -= n; ev.push({ k: 'metti', s: i, t: m.t, n }); if (Object.values(S.sch).every(x => !x)) { if (R.ondata(S)) ev.push({ k: 'ondata' }); else R.inizia(S, ev); } return ev; }
    if (S.ph !== 'turno' || i !== R.att(S)) return null;
    if (S.occ) { if (m.k !== 'occupa') return null; const o = S.occ, n = Math.max(o.min, Math.min(o.max, int(m.n))); T[o.da][1] -= n; T[o.a][1] += n; S.occ = null; ev.push({ k: 'occupa', s: i, da: o.da, a: o.a, n }); R.verifica(S, i, ev); return ev; }
    if (S.fase === 'rinforzi') {
      if (m.k === 'basta' && !S.rin) { S.fase = 'attacco'; ev.push({ k: 'fase' }); return ev; }
      if (m.k === 'tris') { const b = !S.tris && R.tris(S, i); if (!b) return null; S.tris = true; const q = S.sq[i]; q.carte = q.carte.filter(c => !b.c.includes(c)); S.scarti.push(...b.c); S.rin += b.v; ev.push({ k: 'tris', s: i, n: b.v }); return ev; }
      if (m.k !== 'metti' || !mio(m.t)) return null; const n = Math.min(int(m.n), S.rin); if (n < 1) return null; T[m.t][1] += n; S.rin -= n; ev.push({ k: 'metti', s: i, t: m.t, n }); if (!S.rin && (S.tris || !R.tris(S, i))) { S.fase = 'attacco'; R.verifica(S, i, ev); } return ev;
    }
    if (S.fase === 'attacco') {
      if (m.k === 'basta') { S.fase = 'sposta'; ev.push({ k: 'fase' }); return ev; }
      if (m.k !== 'attacca' || !mio(m.da) || !T[m.a] || mio(m.a) || !VIC[m.da].includes(m.a) || T[m.da][1] < 2 || R.protetto(S, m.a)) return null;
      const na = Math.min(3, T[m.da][1] - 1), nd = Math.min(3, T[m.a][1]), tira = n => Array.from({ length: n }, () => 1 + rnd(6)).sort((a, b) => b - a), A = tira(na), D = tira(nd), chi = T[m.a][0]; let pa = 0, pd = 0;
      for (let k = 0; k < Math.min(na, nd); k++) A[k] > D[k] ? pd++ : pa++;
      T[m.da][1] -= pa; T[m.a][1] -= pd; const e = { k: 'dadi', s: i, d: chi, da: m.da, a: m.a, A, D, pa, pd, preso: false }; ev.push(e);
      if (T[m.a][1] < 1) {
        e.preso = true; S.conq = true; T[m.a] = [i, 0]; const max = T[m.da][1] - 1, min = Math.min(na, max); S.occ = { da: m.da, a: m.a, min, max };
        if (!R.miei(S, chi).length) { S.sq[chi].vivo = false; const q = S.sq[i]; q.carte.push(...S.sq[chi].carte); S.sq[chi].carte = []; if (q.ob.k === 'via' && q.ob.s === chi) q.ob.fatto = true; ev.push({ k: 'eliminati', s: i, d: chi }); }
        if (min >= max) { T[m.da][1] -= max; T[m.a][1] = max; S.occ = null; R.verifica(S, i, ev); }
      }
      return ev;
    }
    if (S.fase === 'sposta') {
      if (m.k === 'passa') { R.chiudi(S, ev); return ev; }
      if (m.k !== 'sposta' || !mio(m.da) || !mio(m.a) || !VIC[m.da].includes(m.a)) return null; const n = Math.min(int(m.n), T[m.da][1] - 1); if (n < 1) return null; T[m.da][1] -= n; T[m.a][1] += n; ev.push({ k: 'sposta', s: i, da: m.da, a: m.a, n }); R.chiudi(S, ev); return ev;
    }
    return null;
  },
  // tempo scaduto (o squadra senza telefoni): la mossa piu' prudente per arrivare in fondo al turno
  svelto(S, i) { const m = R.miei(S, i), fr = m.filter(t => VIC[t].some(v => S.t[v][0] !== i)), l = fr.length ? fr : m; if (S.ph === 'schiera') return { k: 'metti', t: l[rnd(l.length)], n: 1 }; if (S.occ) return { k: 'occupa', n: S.occ.min }; if (S.fase === 'rinforzi') return S.rin ? { k: 'metti', t: l[rnd(l.length)], n: Math.ceil(S.rin / 2) } : { k: 'basta' }; return { k: S.fase === 'attacco' ? 'basta' : 'passa' }; },
  bot(S, i, mem) {
    const T = S.t, m = R.miei(S, i), nem = t => VIC[t].filter(v => T[v][0] !== i), fr = m.filter(t => nem(t).length), pro = t => R.protetto(S, t), o = S.sq[i].ob;
    const vale = t => { const c = TERR[t].c, q = DI[c], h = q.filter(x => T[x][0] === i).length / q.length; return h * 3 + (o.k === 'cont' && R.meta(S, i).includes(c) ? 2 : 0) + (o.k === 'via' && T[t][0] === o.s ? 3 : 0) + (S.ph === 'turno' && R.tutto(S, T[t][0], c) ? 2.5 : 0); };
    if (S.ph === 'schiera' || S.fase === 'rinforzi') { if (S.ph !== 'schiera' && !S.tris && R.tris(S, i) && (S.sq[i].carte.length > 3 || !S.rin)) return { k: 'tris' }; if (S.ph !== 'schiera' && !S.rin) return { k: 'basta' }; let b = fr[0] || m[0], bs = -99; for (const t of fr) for (const v of nem(t)) { const s = vale(v) + Math.min(6, T[t][1] - T[v][1]) * .35 + Math.random() * 1.2; if (s > bs) { bs = s; b = t; } } return { k: 'metti', t: b, n: S.ph === 'schiera' ? 2 : Math.max(2, Math.ceil(S.rin * .7)) }; }
    if (S.occ) { const { da, a, max, min } = S.occ, d = nem(da).length, e = nem(a).length; return { k: 'occupa', n: !d ? max : !e ? min : Math.max(min, Math.round(max * .75)) }; }
    if (S.fase === 'attacco') { let b = null, bs = 0; if ((mem.att = mem.turno === S.turno ? mem.att : 0) < 9) for (const t of fr) for (const v of nem(t)) { if (pro(v)) continue; const d = T[t][1] - T[v][1]; if (d < 2 && !(T[t][1] > 9 && d > -2)) continue; const s = vale(v) + Math.min(8, d) * .5 - (S.conq ? 1.2 : -1) + Math.random(); if (s > bs) { bs = s; b = { k: 'attacca', da: t, a: v, tutto: 1 }; } } mem.turno = S.turno; if (b) { mem.att++; return b; } return { k: 'basta' }; }
    let b = null, bs = 1; for (const t of m) if (!nem(t).length && T[t][1] > bs) { const v = VIC[t].slice().sort((x, y) => nem(y).length - nem(x).length)[0]; if (v) { bs = T[t][1]; b = { k: 'sposta', da: t, a: v, n: T[t][1] - 1 }; } } return b || { k: 'passa' };
  }
};
