// Disegno della mappa, uguale per iPad e telefoni.
const NS = 'http://www.w3.org/2000/svg';
const nodo = (t, a = {}, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.append(e); return e; };
class Mappa {
  constructor(svg, piccola) {
    this.svg = svg; this.piccola = piccola; this.b = {}; this.p = {}; svg.replaceChildren(); svg.setAttribute('viewBox', '0 0 1180 640');
    const mare = nodo('g', { class: 'onde' }, svg); for (let i = 0; i < 46; i++) { const x = (i * 263) % 1180, y = 20 + (i * 137) % 610; nodo('path', { d: `M${x} ${y}q6-6 12 0t12 0t12 0` }, mare); }
    if (!piccola) nodo('g', {}, svg).innerHTML = '<g transform="translate(118 520)"><path d="M0 0q34-34 78-12 14 6 26-4-4 18-14 20 2 6 12 12-18 4-30-6Q40 34 0 0Z" fill="#0d5a75"/><circle cx="20" cy="-3" r="2.500" fill="#fff"/><path d="M34-22q-2-12-12-14M34-22q2-12 12-12" stroke="#d8f3fb" stroke-width="3" fill="none" stroke-linecap="round"/></g><g transform="translate(742 520)"><path d="M0 0h62l-11 17H11Z" fill="#b5422c"/><path d="M29-3v-44q28 14 27 41Z" fill="#fff"/><path d="M24-3v-36Q4-22 5-5Z" fill="#ffe08a"/><path d="M26 0v-52" stroke="#5a2a1c" stroke-width="3"/></g>';
    const rotte = nodo('g', { class: 'rotte' }, svg);
    for (const k of MARE) { const [a, b] = k.split('-').map(i => TERR[i]); if (k === 'ala-kam') { nodo('path', { d: `M${a.x} ${a.y}Q${20} ${a.y + 26} -10 ${a.y + 14}` }, rotte); nodo('path', { d: `M${b.x} ${b.y}Q1160 ${b.y + 30} 1190 ${b.y + 12}` }, rotte); } else { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y; nodo('path', { d: `M${a.x} ${a.y}Q${mx - dy * .12} ${my + dx * .12} ${b.x} ${b.y}` }, rotte); } }
    const alone = nodo('g', { class: 'alone' }, svg), terre = nodo('g', { class: 'terre' }, svg);
    for (const i of IDS) { const t = TERR[i]; nodo('path', { d: t.d, stroke: CONT[t.c].c }, alone); this.p[i] = nodo('path', { d: t.d, 'data-t': i }, terre); }
    if (!piccola) for (const c in CONT) { const q = CONT[c], g = nodo('g', { class: 'cont', transform: `translate(${q.x} ${q.y})` }, svg), w = q.n.length * 9.2 + 48; nodo('rect', { x: -w / 2, y: -14, width: w, height: 28, rx: 14, fill: q.c }, g); nodo('text', { y: 6 }, g).textContent = `${q.n}  +${q.b}`; }
    this.arc = nodo('path', { class: 'freccia' }, svg);
    const bg = nodo('g', { class: 'segni' }, svg);
    for (const i of IDS) { const t = TERR[i], g = nodo('g', { 'data-t': i, class: 'segno' }, bg); g.style.setProperty('--x', t.x + 'px'); g.style.setProperty('--y', t.y + 'px'); nodo('circle', { r: 13 }, g); const n = nodo('text', { y: 5.500 }, g), nome = nodo('text', { y: 26, class: 'nt' }, g); nome.textContent = t.n; this.b[i] = [g, n]; }
  }
  // T: {id:[squadra, armate]}, o: {sel, a, accese:Set|null}
  mostra(T, o = {}) {
    for (const i of IDS) {
      const [s, n] = T[i], q = SQUADRE[s], [g, tx] = this.b[i], p = this.p[i], sp = o.accese && !o.accese.has(i) && i !== o.sel && i !== o.a;
      p.style.fill = q.c; p.classList.toggle('spento', !!sp); g.classList.toggle('spento', !!sp); p.classList.toggle('sel', i === o.sel); p.classList.toggle('mira', i === o.a); if ((i === o.sel || i === o.a) && p.nextSibling) p.parentNode.append(p);
      const v = String(n); if (tx.textContent !== v) { if (tx.textContent && !this.piccola) { g.classList.remove('salta'); void g.getBoundingClientRect(); g.classList.add('salta'); } tx.textContent = v; } g.style.setProperty('--q', q.c);
    }
    if (o.sel && o.a) { const a = TERR[o.sel], b = TERR[o.a]; let bx = b.x, ax = a.x; if (Math.abs(ax - bx) > 700) ax < bx ? bx = -20 : bx = 1200; const dx = bx - ax, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = Math.max(.3, 1 - 17 / d); this.arc.setAttribute('d', `M${ax} ${a.y}Q${ax + dx * .5 - dy * .22} ${a.y + dy * .5 + dx * .22 * (dx < 0 ? 1 : -1)} ${ax + dx * k} ${a.y + dy * k}`); this.arc.style.stroke = '#fff'; this.arc.style.display = ''; } else this.arc.style.display = 'none';
  }
  zoom(ids, el) { // inquadra i territori indicati; senza argomenti tutto il mondo
    let v = [0, 0, 1180, 640]; if (ids && ids.length) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const i of ids) { const t = TERR[i]; x0 = Math.min(x0, t.x); x1 = Math.max(x1, t.x); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y); } if (x1 - x0 < 720) { const m = 42; v = [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m]; const w = Math.max(v[2], 190), h = Math.max(v[3], 150); v[0] -= (w - v[2]) / 2; v[1] -= (h - v[3]) / 2; v[2] = w; v[3] = h; } }
    const r = this.svg.getBoundingClientRect(); if (!r.width) return; const s = Math.min(r.width / v[2], r.height / v[3]); this.svg.style.setProperty('--k', Math.max(.55, Math.min(2.2, 1.02 / s))); this.svg.classList.toggle('vicino', s > .9);
    const da = this.vb || v, t0 = performance.now(); this.vb = v; cancelAnimationFrame(this.raf); const f = t => { const k = Math.min(1, (t - t0) / 320), e = 1 - (1 - k) ** 3; this.svg.setAttribute('viewBox', v.map((q, j) => (da[j] + (q - da[j]) * e).toFixed(1)).join(' ')); if (k < 1) this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f);
  }
}
const ICONE = { carro: '<path d="M3 15h26l-3 7H6Z"/><path d="M9 8h12l2 7H7ZM21 10h10v2H22Z"/>', nave: '<path d="M2 16h28l-4 8H7Z"/><path d="M9 10h11v6H9ZM12 5h4v5h-4Z"/>', aereo: '<path d="M16 2q3 3 3 9l11 7v3l-11-3v5l4 3v2l-7-2-7 2v-2l4-3v-5L2 21v-3l11-7q0-6 3-9Z"/>', jolly: '<path d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z"/>' };
const icona = k => `<svg viewBox="0 0 32 32" class="ic">${ICONE[k]}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const oro = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = n => String(n).padStart(2, '0'); return h ? `${h}:${z(m)}:${z(s % 60)}` : `${m}:${z(s % 60)}`; };
