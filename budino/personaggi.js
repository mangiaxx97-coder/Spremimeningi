// Personaggi: 10 specie x 2 colori. critter() disegna su un canvas 2D attorno a (0,0) = centro del corpo.
const INK = '#3b1524';
const SPECIE = ['Gattone', 'Coniglio', 'Ranocchia', 'Torello', 'Marziano', 'Narvalo', 'Orsotto', 'Pulcino', 'Dinosauro', 'Elichetto'];
const COLORI = ['#ff8a3d', '#fff6ee', '#5dc452', '#d8452f', '#c2e63e', '#3e8ede', '#a8673a', '#ffd93b', '#1fa56a', '#ff7ab8',
                '#8672e0', '#6fcdf2', '#f25f9c', '#4a5ac7', '#2fc4b2', '#f9b3cf', '#93a0ae', '#ff5a4f', '#b04fd0', '#474d70'];
const N_CH = 20;
const nomeCh = c => SPECIE[c % 10], coloreCh = c => COLORI[c];
function tinta(hex, k) { // k<0 scurisce, k>0 schiarisce
  const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}
function critter(g, r, c, o = {}) {
  const { dx = 0, dy = .4, passo = 0, corre = 0, sq = 0, blink = false, grinta = false, paura = false, t = 0 } = o;
  const col = COLORI[c], sp = c % 10, sc = tinta(col, -.22), ch = tinta(col, .35);
  g.save(); g.lineJoin = g.lineCap = 'round'; g.lineWidth = r * .1; g.strokeStyle = INK;
  const el = (x, y, a, b, f, rot = 0, st = true) => { g.beginPath(); g.ellipse(x * r, y * r, a * r, b * r, rot, 0, 7); g.fillStyle = f; g.fill(); st && g.stroke(); };
  const poly = (p, f) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r)); g.closePath(); g.fillStyle = f; g.fill(); g.stroke(); };
  const sw = Math.sin(passo) * corre;
  el(-.42, .86 + Math.max(0, sw) * -.2, .3, .19, sc); el(.42, .86 + Math.max(0, -sw) * -.2, .3, .19, sc); // piedi
  g.translate(0, r * .9); g.scale(1 + sq * .35, 1 - sq * .35); g.rotate(sw * .07 + dx * .1 * corre); g.translate(0, -r * .9);
  const lx = dx * .22, ly = dy * .12;
  // dietro il corpo
  if (sp === 0) for (const s of [-1, 1]) { poly([[s * .82, -.35], [s * .78, -1.28], [s * .16, -.8]], col); poly([[s * .68, -.62], [s * .67, -1.0], [s * .38, -.78]], tinta(col, .5)); }
  if (sp === 1) for (const s of [-1, 1]) { el(s * .38, -1.3, .22, .62, col, s * .16 + sw * .1); el(s * .39, -1.28, .1, .42, '#ff9db5', s * .16 + sw * .1, false); }
  if (sp === 3) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .5 * r, -.62 * r); g.quadraticCurveTo(s * 1.3 * r, -.6 * r, s * 1.12 * r, -1.3 * r); g.quadraticCurveTo(s * .95 * r, -.92 * r, s * .3 * r, -.86 * r); g.closePath(); g.fillStyle = '#fff1d0'; g.fill(); g.stroke(); }
  if (sp === 4) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .3 * r, -.8 * r); g.quadraticCurveTo(s * .35 * r, -1.2 * r, (s * .62 + sw * .1) * r, -1.38 * r); g.stroke(); el(s * .62 + sw * .1, -1.42, .17, .17, '#ff5a8a'); }
  if (sp === 6) for (const s of [-1, 1]) { el(s * .68, -.78, .32, .32, col); el(s * .68, -.76, .16, .16, tinta(col, .45), 0, false); }
  if (sp === 7) for (const a of [-.45, 0, .45]) el(a * .5, -1.08 + Math.abs(a) * .25, .13, .3, tinta(col, -.1), a);
  if (sp === 8) for (const [x, y, k] of [[-.72, -.72, .75], [-.28, -1.02, 1], [.28, -1.02, 1], [.72, -.72, .75]]) poly([[x - .24 * k, y + .22], [x * 1.25, y - .42 * k], [x + .24 * k, y + .22]], '#ffd23f');
  // corpo
  const corpo = new Path2D(); corpo.moveTo(-.92 * r, .25 * r);
  corpo.bezierCurveTo(-.98 * r, -.62 * r, -.55 * r, -.98 * r, 0, -.98 * r); corpo.bezierCurveTo(.55 * r, -.98 * r, .98 * r, -.62 * r, .92 * r, .25 * r);
  corpo.bezierCurveTo(.9 * r, .78 * r, .5 * r, .92 * r, 0, .92 * r); corpo.bezierCurveTo(-.5 * r, .92 * r, -.9 * r, .78 * r, -.92 * r, .25 * r);
  g.fillStyle = col; g.fill(corpo); g.save(); g.clip(corpo);
  g.fillStyle = sc; g.beginPath(); g.ellipse(0, 1.05 * r, 1.1 * r, .42 * r, 0, 0, 7); g.fill();
  g.fillStyle = ch; g.beginPath(); g.ellipse(-.42 * r, -.62 * r, .26 * r, .15 * r, -.6, 0, 7); g.fill();
  g.restore(); g.stroke(corpo);
  if (sp === 5) { poly([[lx - .15, -.82], [lx + .1, -1.62], [lx + .2, -.8]], '#fff1d0'); }
  if (sp === 9) { g.beginPath(); g.moveTo(0, -.95 * r); g.lineTo(0, -1.28 * r); g.stroke(); const w = Math.cos(t * (corre ? 26 : 9)); el(-.42 * w, -1.32, Math.abs(.42 * w) + .05, .1, '#ffd23f'); el(.42 * w, -1.32, Math.abs(.42 * w) + .05, .1, '#ff5a4f'); el(0, -1.3, .1, .1, '#fff'); }
  // muso
  const oy = (sp === 2 ? -.72 : -.18) + ly, od = sp === 2 ? .46 : .33, or = sp === 2 ? .34 : .29;
  for (const s of [-1, 1]) {
    if (sp === 2) el(s * od + lx * .5, oy, or + .09, or + .09, col);
    if (blink) { g.beginPath(); g.arc((s * od + lx) * r, oy * r, or * .7 * r, .2, 2.94); g.stroke(); continue; }
    g.lineWidth = r * .07; el(s * od + lx, oy, or, or * 1.12, '#fff'); g.lineWidth = r * .1;
    const k = paura ? .07 : .15; el(s * od + lx + dx * .1, oy + dy * .1, k, k * 1.15, INK, 0, false);
    if (!paura) el(s * od + lx + dx * .1 - .05, oy + dy * .1 - .06, .05, .05, '#fff', 0, false);
    if (grinta) { g.beginPath(); g.moveTo((s * (od + .3) + lx) * r, (oy - .5) * r); g.lineTo((s * (od - .22) + lx) * r, (oy - .28) * r); g.stroke(); }
  }
  const my = .32 + ly;
  if (sp === 7) poly([[lx - .24, my - .1], [lx + .24, my - .1], [lx, my + .2]], '#ff8a1f');
  else if (paura) el(lx, my + .12, .17, .23, '#7a1b35');
  else if (grinta) { g.beginPath(); g.rect((lx - .27) * r, (my - .02) * r, .54 * r, .2 * r); g.fillStyle = '#fff'; g.fill(); g.stroke(); }
  else { g.beginPath(); g.moveTo((lx - .26) * r, my * r); g.quadraticCurveTo(lx * r, (my + .3) * r, (lx + .26) * r, my * r); g.stroke(); if (sp === 1) { g.beginPath(); g.rect((lx - .11) * r, (my + .13) * r, .22 * r, .2 * r); g.fillStyle = '#fff'; g.fill(); g.stroke(); } }
  for (const s of [-1, 1]) el(s * .64 + lx * .6, .2 + ly, .13, .08, 'rgba(255,70,110,.4)', 0, false);
  g.restore();
}
function ritratto(cv, c, o) { // riempie un canvas con il personaggio
  const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth || 48, h = cv.clientHeight || 48;
  cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, w / 2, h * .67);
  critter(g, Math.min(w, h) * .315, c, o);
}
