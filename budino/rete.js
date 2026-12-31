// Collegamento schermo <-> telefoni. Tre strade, stessa interfaccia:
//  - sito web (GitHub Pages): canale diretto WebRTC; i server MQTT pubblici servono a trovarsi e fanno da riserva
//  - rete locale: WebSocket verso il programmino sul Mac
//  - pagina Claude: presenza condivisa ("room") fra chi ha la pagina aperta
// Si manda sempre lo stato intero, mai differenze: un messaggio perso non fa danni.
const LOCALE = /^(localhost|[\d.]+|.+\.local)$/.test(location.hostname);
const WEB = !LOCALE && !window.claude && !/claude/.test(location.hostname);
const Rete = {
  // cb: pad(id, stato), via(id), stato('ok'|'attesa'|'no'|'doppio')
  schermo(cb, codice) {
    if (WEB) return webSchermo(codice, cb);
    if (LOCALE) return ws({ role: 'host' }, m => m.kicked ? cb.stato('doppio') : m.gone ? cb.via(m.id) : cb.pad(m.id, m.s), cb.stato);
    return stanza(cb.stato, (room, manda) => {
      const t0 = Date.now(), idDi = p => typeof p.presence.id === 'string' ? p.presence.id.slice(0, 12) : null;
      room.onPeers(ch => {
        for (const p of [...ch.joined, ...ch.updated]) if (p.presence.role === 'pad' && idDi(p)) cb.pad(idDi(p), p.presence);
        for (const p of ch.left) if (idDi(p) && !ch.peers.some(q => idDi(q) === idDi(p))) cb.via(idDi(p));
      }, () => cb.stato('no'));
      manda.fn = s => room.presence({ role: 'host', t0, h: s });
    });
  },
  // cb: schermo(stato), stato(...)
  telefono(id, cb, codice) {
    if (WEB) return webTelefono(codice, id, cb);
    if (LOCALE) return ws({ role: 'pad', id }, m => cb.schermo(m), cb.stato);
    return stanza(cb.stato, (room, manda) => {
      room.onPeers(ch => {
        const h = ch.peers.filter(p => p.presence.role === 'host').sort((a, b) => a.presence.t0 - b.presence.t0)[0];
        cb.schermo(h ? h.presence.h : null);
      }, () => cb.stato('no'));
      manda.fn = s => room.presence({ role: 'pad', id, ...s });
    });
  }
};
function ws(ciao, onMsg, onStato) {
  let s, ultimo, chiuso = false, attesa;
  const apri = () => {
    clearTimeout(attesa); onStato('attesa');
    s = new WebSocket(`ws://${location.host}/ws`);
    s.onopen = () => { s.send(JSON.stringify(ciao)); if (ultimo) s.send(JSON.stringify(ultimo)); onStato('ok'); };
    s.onmessage = e => { const m = JSON.parse(e.data); if (m && m.kicked) chiuso = true; onMsg(m); };
    s.onclose = () => { if (!chiuso) { onStato('attesa'); attesa = setTimeout(apri, 800); } };
  };
  apri();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !chiuso && s.readyState > 1) apri(); });
  return { send(x) { ultimo = x; if (s.readyState === 1) s.send(JSON.stringify(x)); } };
}
function stanza(onStato, collega) {
  const manda = { fn: null }; let ultimo;
  onStato('attesa');
  (async () => {
    const room = window.claude && window.claude.use ? await window.claude.use('room') : null;
    if (!room) return onStato('no');
    collega(room, manda);
    room.onConnection(c => onStato(c ? 'ok' : 'attesa'), () => onStato('no'));
    if (ultimo) manda.fn(ultimo).catch(() => {});
  })().catch(() => onStato('no'));
  return { send(x) { ultimo = x; if (manda.fn) manda.fn(x).catch(() => {}); } };
}

// ---------- sito web ----------
// Mini client MQTT 3.1.1 su WebSocket, lo stesso di Spremimeningi: piu' server insieme, se uno manca si va avanti con gli altri.
const SERVER = window.__BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt'];
const mstr = s => { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const pacco = (h, b) => { const l = []; let n = b.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d); } while (n); return new Uint8Array([h, ...l, ...b]); };
class Filo {
  constructor(url, sub, onMsg, onUp) { Object.assign(this, { url, sub, onMsg, onUp, up: false, pausa: 800 }); this.apri(); }
  apri() {
    clearTimeout(this.re); let w; try { w = new WebSocket(this.url, 'mqtt'); } catch { return this.riprova(); }
    this.ws = w; w.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0); this.rx = Date.now();
    this.guardia = setTimeout(() => { if (this.ws === w && !this.up) this.molla(); }, 15000);
    w.onopen = () => w.send(pacco(0x10, [...mstr('MQTT'), 4, 2, 0, 40, ...mstr('br' + Math.random().toString(36).slice(2, 14))]));
    w.onmessage = e => { if (this.ws === w) { this.rx = Date.now(); this.mangia(new Uint8Array(e.data)); } };
    w.onclose = w.onerror = () => { if (this.ws === w) this.molla(); };
  }
  mangia(d) {
    const b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); let p = 0;
    while (b.length - p >= 2) { let n = 0, m = 1, i = p + 1, c; do { if (i >= b.length) { this.buf = b.slice(p); return; } c = b[i++]; n += (c & 127) * m; m *= 128; } while (c & 128); if (i + n > b.length) break; this.pkt(b[p], b.subarray(i, i + n)); p = i + n; }
    this.buf = b.slice(p);
  }
  pkt(h, b) {
    const t = h >> 4;
    if (t === 2) { if (b[1]) return this.molla(); this.ws.send(pacco(0x82, [0, 1, ...mstr(this.sub), 0])); }
    else if (t === 9) { clearTimeout(this.guardia); this.up = true; this.pausa = 800; clearInterval(this.ping); this.ping = setInterval(() => { if (Date.now() - this.rx > 26000) return this.molla(); try { this.ws.send(new Uint8Array([0xC0, 0])); } catch { } }, 9000); this.onUp(); }
    else if (t === 3) { const l = b[0] * 256 + b[1]; let m; try { m = JSON.parse(new TextDecoder().decode(b.subarray(2 + l + ((h >> 1 & 3) ? 2 : 0)))); } catch { return; } if (m && typeof m === 'object') this.onMsg(m); }
  }
  invia(topic, s) { if (this.up && this.ws.readyState === 1) try { this.ws.send(pacco(0x30, [...mstr(topic), ...new TextEncoder().encode(s)])); } catch { } }
  molla() { const w = this.ws; this.ws = null; clearTimeout(this.guardia); clearInterval(this.ping); if (w) { w.onclose = w.onerror = w.onmessage = null; try { w.close(); } catch { } } const era = this.up; this.up = false; if (era) this.onUp(); this.riprova(); }
  riprova() { clearTimeout(this.re); this.re = setTimeout(() => this.apri(), this.pausa); this.pausa = Math.min(this.pausa * 1.6, 6000); }
}
function posta(codice, io, onMsg, onUp) {
  const base = 'budino-royale-7k2m/' + codice + '/', altro = io === 'h' ? 'p' : 'h', visti = new Set(); let nasc = 0;
  const fili = SERVER.map(u => new Filo(u, base + altro, m => { if (typeof m.m !== 'string' || visti.has(m.m)) return; visti.add(m.m); if (visti.size > 4000) visti.clear(); onMsg(m); }, () => onUp(fili.some(f => f.up))));
  document.addEventListener('visibilitychange', () => { if (document.hidden) nasc = Date.now(); else if (nasc && Date.now() - nasc > 2500) fili.forEach(f => { f.pausa = 300; f.ws ? f.molla() : f.apri(); }); });
  return { su: () => fili.some(f => f.up), invia(o, quanti = 9) { o.m = Math.random().toString(36).slice(2, 12); const s = JSON.stringify(o); fili.filter(f => f.up).slice(0, quanti).forEach(f => f.invia(base + io, s)); } };
}
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
const pronti = pc => new Promise(r => { const ok = () => { clearTimeout(t); r(); }, t = setTimeout(ok, 1800); if (pc.iceGatheringState === 'complete') ok(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok()); });
let _n = 0; const numero = () => _n = Math.max(_n + 1, Date.now()); // cresce sempre, anche dopo un ricaricamento

function webSchermo(codice, cb) {
  const T = new Map(); let stato = null, ultimo = 0, sporco = false; cb.stato('attesa');
  const tel = id => { let t = T.get(id); if (!t) T.set(id, t = { n: 0, visto: 0 }); return t; };
  function arriva(m) {
    if (typeof m.id !== 'string' || !m.id || m.id.length > 12 || (!T.has(m.id) && T.size > 60)) return;
    if (m.k === 's') { const t = tel(m.id); if (!(m.n > t.n)) return; t.n = m.n; t.visto = performance.now(); t.fermo = false; if (t.fuori !== false) { t.fuori = false; sporco = true; } cb.pad(m.id, m.s); }
    else if (m.k === 'b') { const t = T.get(m.id); if (t && m.n > t.n) { t.n = m.n; t.fuori = true; cb.via(m.id); } }
    else if (m.k === 'o' && typeof m.d === 'string' && m.d.length < 9000) rispondi(m);
  }
  const P = posta(codice, 'h', arriva, su => { cb.stato(su ? 'ok' : 'attesa'); sporco = true; });
  async function rispondi(m) {
    const t = tel(m.id); if (t.sid === m.sid) return; t.sid = m.sid; try { t.pc && t.pc.close(); } catch { }
    try {
      const pc = t.pc = new RTCPeerConnection(ICE);
      pc.ondatachannel = e => { const c = e.channel; c.onopen = () => { t.dc = c; if (stato) c.send(JSON.stringify({ k: 'h', n: numero(), h: stato })); }; c.onclose = () => { if (t.dc === c) t.dc = null; }; c.onmessage = x => { let q; try { q = JSON.parse(x.data); } catch { return; } if (q && q.id === m.id) arriva(q); }; };
      await pc.setRemoteDescription({ type: 'offer', sdp: m.d }); await pc.setLocalDescription(await pc.createAnswer()); await pronti(pc);
      P.invia({ k: 'a', id: m.id, sid: m.sid, d: pc.localDescription.sdp });
    } catch { }
  }
  setInterval(() => {
    const ora = performance.now();
    for (const [id, t] of T) { if (t.fuori !== false) continue; const z = ora - t.visto; if (z > 1600 && !t.fermo) { t.fermo = true; cb.ferma && cb.ferma(id); } if (z > 6000) { t.fuori = true; cb.via(id); } }
    if (stato && (sporco && ora - ultimo > 250 || ora - ultimo > 1500)) { sporco = false; ultimo = ora; P.invia({ k: 'h', n: numero(), h: stato }); }
  }, 100);
  return { diretti: () => [...T.values()].filter(t => t.dc).length, send(s) { stato = s; sporco = true; const j = JSON.stringify({ k: 'h', n: numero(), h: s }); for (const t of T.values()) if (t.dc && t.dc.readyState === 'open') try { t.dc.send(j); } catch { } } };
}
function webTelefono(codice, id, cb) {
  let pc, dc = null, sid, nH = 0, vistoH = 0, provato = -1e9, giri = 0, s = null, invio = 0, sporco = false; cb.stato('attesa');
  function arriva(m) {
    if (m.k === 'h') { if (!(m.n > nH)) return; nH = m.n; vistoH = performance.now(); cb.schermo(m.h); if (!dc && vistoH - provato > Math.min(30000, 5000 * 1.6 ** giri)) chiama(); }
    else if (m.k === 'a' && m.id === id && m.sid === sid && pc && pc.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: String(m.d) }).catch(() => { });
  }
  const P = posta(codice, 'p', arriva, su => cb.stato(su || dc ? 'ok' : 'attesa'));
  async function chiama() {
    if (typeof RTCPeerConnection === 'undefined') return;
    provato = performance.now(); giri++; try { pc && pc.close(); } catch { } const mio = sid = Math.random().toString(36).slice(2, 10);
    try {
      const p = pc = new RTCPeerConnection(ICE), c = p.createDataChannel('leva', { ordered: false, maxRetransmits: 0 });
      c.onopen = () => { if (pc !== p) return; dc = c; giri = 0; cb.stato('ok'); if (s) manda(); };
      c.onclose = () => { if (dc === c) { dc = null; provato = -1e9; cb.stato(P.su() ? 'ok' : 'attesa'); } };
      c.onmessage = e => { try { arriva(JSON.parse(e.data)); } catch { } };
      p.onconnectionstatechange = () => { if (p.connectionState === 'failed') { try { p.close(); } catch { } if (dc === c) { dc = null; provato = -1e9; } } };
      await p.setLocalDescription(await p.createOffer()); await pronti(p); if (sid === mio) P.invia({ k: 'o', id, sid, d: p.localDescription.sdp });
    } catch { }
  }
  const manda = () => { const o = { k: 's', id, n: numero(), s }, ora = performance.now(); if (dc && dc.readyState === 'open') { try { dc.send(JSON.stringify(o)); } catch { } if (ora - invio > 2000) { invio = ora; P.invia(o, 2); } sporco = false; } else if (ora - invio > 75) { invio = ora; sporco = false; P.invia(o, 2); } };
  let battito = 0;
  setInterval(() => { if (!s) return; const ora = performance.now(); if (sporco && !dc || ora - battito > (s.x || s.y ? 350 : 900)) { battito = ora; manda(); } if (vistoH && ora - vistoH > 8000) { vistoH = 0; cb.schermo(null); } }, 40);
  addEventListener('pagehide', () => { const o = { k: 'b', id, n: numero() }; if (dc) try { dc.send(JSON.stringify(o)); } catch { } P.invia(o); });
  return { diretto: () => !!dc, send(x) { s = x; sporco = true; manda(); } };
}
