// Isekai Sandbox — núcleo do mundo: chunks, luz RGB + céu por inundação e malha. Roda no worker (ou na página, se não houver worker).
'use strict';
const DX = [1, -1, 0, 0, 0, 0], DY = [0, 0, 1, -1, 0, 0], DZ = [0, 0, 0, 0, 1, -1];
const PS = 18, PL = PS * PS;                       // malha usa uma cópia com 1 célula de borda
const pidx = (x, y, z) => (y + 1) * PL + (z + 1) * PS + x + 1;
// Faces: normal N, direção U e V (V = "para cima" na textura). A face 6 é a rampa (direção nos bits extras).
const FN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const FU = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [-1, 0, 0]];
const FV = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, 1, 0]];
const UV4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
const off = v => v[1] * PL + v[2] * PS + v[0];
const F_OFF = FN.map(off), F_V = [];
for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
  const [a, b] = UV4[v], n = FN[f], u = FU[f], w = FV[f], su = a ? 1 : -1, sv = b ? 1 : -1, o = [0, 1, 2].map(i => (n[i] > 0 ? 1 : 0) + (u[i] < 0 ? 1 : 0) + (w[i] < 0 ? 1 : 0) + a * u[i] + b * w[i]);
  F_V.push({ s1: off(n) + su * off(u), s2: off(n) + sv * off(w), c: off(n) + su * off(u) + sv * off(w), x: o[0] * 16, y: o[1] * 16, z: o[2] * 16, u: a * 16, v: 16 - b * 16 });
}
/* Vértice = 3 × uint32
   w0: x·16+64 (9 bits) | y·16+16 (12) | z·16+64 (9) | ao (2)      → posição dentro do chunk, com folga de −4 a +28 blocos em x/z
   w1: face (3) | u (5) | v (5) | camada (8) | balanço (2) | tinta (4) | tipo de tinta (2) | folhagem (1) | extra (2)
       extra: rampa → direção; folhagem → 1 = tufo solto; recorte → 2 = portal; opaco → 1 = lava
   w2: luz R G B céu (8 bits cada)
   A malha tem 4 trechos, nesta ordem: O opaco, C recortado, F tufos de folhagem (dispensável longe), W água */
const VP0 = (x, y, z, ao) => (x + 64) | (y + 16) << 9 | (z + 64) << 21 | ao << 30;
const VP1 = (f, u, v, lay, sway, tint, tk, fol, ext) => f | u << 3 | v << 8 | lay << 13 | sway << 21 | tint << 23 | tk << 27 | fol << 29 | ext << 30;
class Buf { constructor(n) { this.a = new Uint32Array(n); this.n = 0; } need(k) { if (this.n + k > this.a.length) { const b = new Uint32Array(this.a.length * 2); b.set(this.a); this.a = b; } } }
const FACE_DIR = [0, 4, 1, 5];                     // face lateral depois de girar 0,1,2,3 quartos de volta (+x → +z → -x → -z)
const G_DIR = [0, 2, 1, 3];                        // dir da rampa → quartos de volta
const TJ = n => T[n] === undefined ? 0 : T[n];

class Core {
  constructor(post) { this.post = post; this.ch = new Map(); this.edits = new Map(); this.gen = null; this.view = null; this.qc = []; this.qi = new Int32Array(1 << 20); this.dirty = null; this.pb = new Uint8Array(PL * (CH + 2)); this.pl = new Uint16Array(PL * (CH + 2)); this.pn = new Uint8Array(PL * (CH + 2)); this.O = new Buf(1 << 17); this.C = new Buf(1 << 16); this.F = new Buf(1 << 16); this.W = new Buf(1 << 15); }
  key(x, z) { return x * 65536 + z; }
  at(x, z) { return this.ch.get(this.key(x, z)); }

  msg(m) {
    if (m.t === 'init') { this.ch.clear(); this.view = null; this.gen = new Gen(m.seed, m.dim); this.edits = new Map(m.edits.map(([k, l]) => [k, new Map(l)])); this.e = m.e; this.post({ t: 'spawn', p: this.gen.spawn(), e: m.e }); }
    else if (m.t === 'view') { this.view = m; this.build(); }
    else if (m.t === 'set') this.setMany(m.l);
  }
  build() {                                         // ordem de carga em espiral
    const { cx, cz, r } = this.view, L = []; for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { const d = x * x + z * z; if (d <= (r + .5) ** 2) L.push([d, cx + x, cz + z]); }
    L.sort((a, b) => a[0] - b[0]); this.todo = L; this.ti = 0; const far = (r + 3.5) ** 2, gone = [];
    for (const [k, c] of this.ch) if ((c.cx - cx) ** 2 + (c.cz - cz) ** 2 > far) { this.ch.delete(k); for (let i = 0; i < 4; i++) if (c.nb[i]) { c.nb[i].nb[i ^ 1] = null; } gone.push([c.cx, c.cz]); }
    if (gone.length) this.post({ t: 'drop', l: gone, e: this.e });
  }
  tick() {                                          // uma unidade de trabalho; devolve false quando não há nada a fazer
    if (!this.view) return false;
    while (this.ti < this.todo.length) {
      const [, x, z] = this.todo[this.ti], c = this.at(x, z); if (c && c.meshed) { this.ti++; continue; }
      for (let i = 0; i < 9; i++) { const a = x + i % 3 - 1, b = z + (i / 3 | 0) - 1, n = this.at(a, b); if (n && n.lit) continue; for (let j = 0; j < 9; j++) { const p = a + j % 3 - 1, q = b + (j / 3 | 0) - 1; if (!this.at(p, q)) { this.make(p, q); return true; } } this.lightChunk(this.at(a, b)); return true; }
      this.mesh(c, true); this.ti++; return true;
    }
    return false;
  }
  make(cx, cz) {
    const g = this.gen.chunk(cx, cz), ed = this.edits.get(cx + ',' + cz), velha = []; let nv = null; if (ed) for (const [i, b] of ed) { if (b === 8) { const o = g.B[i]; if (!LIQ[o] && !(o && BLOCKS[o].agua)) velha.push(i); } else if (b > 255 && b >> 8 < 10) (nv || (nv = new Map())).set(i, b >> 8); g.B[i] = b; }     // velha: água que escorreu antes de guardar a origem
    for (const o of this.gen.pend.splice(0)) this.post({ t: 'obra', o, e: this.e });
    const c = { cx, cz, b: g.B, tint: g.tint, l: new Uint16Array(256 * CH), nb: [null, null, null, null], lit: false, meshed: false, surf: new Uint16Array(256), top: 0, nv, velha };
    const link = (i, o) => { if (o) { c.nb[i] = o; o.nb[i ^ 1] = c; } }; link(0, this.at(cx + 1, cz)); link(1, this.at(cx - 1, cz)); link(2, this.at(cx, cz + 1)); link(3, this.at(cx, cz - 1));
    let t = CH - 1; for (; t > 0; t--) { let any = false; for (let i = t << 8, e = i + 256; i < e; i++) if (g.B[i]) { any = true; break; } if (any) break; } c.top = t; this.ch.set(this.key(cx, cz), c);
  }

  // ---------- luz: 4 bits céu | 4 R | 4 G | 4 B ----------
  push(c, i) { if (this.qt >= this.qi.length) { const n = new Int32Array(this.qi.length * 2); n.set(this.qi); this.qi = n; } this.qc[this.qt] = c; this.qi[this.qt++] = i; }
  step(c, i, d) {                                   // vizinho na direção d → define nc, ni
    switch (d) {
      case 0: if ((i & 15) < 15) { this.nc = c; this.ni = i + 1; } else { this.nc = c.nb[0]; this.ni = i - 15; } break;
      case 1: if (i & 15) { this.nc = c; this.ni = i - 1; } else { this.nc = c.nb[1]; this.ni = i + 15; } break;
      case 2: if (i < (CH - 1) << 8) { this.nc = c; this.ni = i + 256; } else this.nc = null; break;
      case 3: if (i > 255) { this.nc = c; this.ni = i - 256; } else this.nc = null; break;
      case 4: if ((i >> 4 & 15) < 15) { this.nc = c; this.ni = i + 16; } else { this.nc = c.nb[2]; this.ni = i - 240; } break;
      default: if (i >> 4 & 15) { this.nc = c; this.ni = i - 16; } else { this.nc = c.nb[3]; this.ni = i + 240; }
    }
  }
  flood(sh) {
    const M = ~(15 << sh) & 65535;
    while (this.qh < this.qt) {
      const c = this.qc[this.qh], i = this.qi[this.qh++], lv = c.l[i] >> sh & 15; if (lv < 2) continue;
      for (let d = 0; d < 6; d++) {
        this.step(c, i, d); const n = this.nc; if (!n || !n.lit) continue; const j = this.ni, b = n.b[j]; if (OPQ[b]) continue;
        const a = ATT[b], v = sh === 12 && d === 3 && lv === 15 && a === 0 ? 15 : lv - (a > 1 ? a : 1); if (v > (n.l[j] >> sh & 15)) { n.l[j] = n.l[j] & M | v << sh; if (this.dirty) this.mark(n, j); this.push(n, j); }
      }
    }
    this.qh = this.qt = 0; this.qc.length = 0;
  }
  lightChunk(c) {
    const { b, l, surf } = c; c.lit = true; let mx = 0; this.qh = this.qt = 0; const fechado = DIMS[this.gen.dim].fechado;
    if (fechado) surf.fill(CH); else for (let k = 0; k < 256; k++) {
      let y = CH - 1, v = 15; for (; y >= 0; y--) { const i = y << 8 | k, q = b[i]; if (OPQ[q] || ATT[q]) break; l[i] = 15 << 12; } surf[k] = y + 1; if (y + 1 > mx) mx = y + 1;
      for (; y >= 0; y--) { const i = y << 8 | k, q = b[i]; if (OPQ[q]) break; v -= Math.max(1, ATT[q]); if (v < 1) break; l[i] = v << 12; }
    }
    const lights = []; for (let i = 0, e = c.top + 1 << 8; i < e; i++) if (LUM[b[i]]) lights.push(i);
    // bordas já iluminadas dos vizinhos entram na fila junto com as fontes deste chunk
    let ny = fechado ? CH - 1 : mx; if (!fechado) for (const n of c.nb) if (n && n.lit) for (let k = 0; k < 256; k++) if (n.surf[k] > ny) ny = n.surf[k];
    const edge = []; for (let s = 0; s < 4; s++) { const n = c.nb[s]; if (!n || !n.lit) continue; for (let y = 0; y <= Math.min(ny, CH - 1); y++) for (let k = 0; k < 16; k++) { const i = y << 8 | (s === 0 ? k << 4 : s === 1 ? k << 4 | 15 : s === 2 ? k : 240 | k); if (n.l[i]) edge.push(n, i); } }
    if (!fechado) { for (let y = 0; y <= Math.min(ny, CH - 1); y++) for (let k = 0; k < 256; k++) { const i = y << 8 | k; if (l[i] >> 12 > 1) { if (y > surf[k]) { const x = k & 15, z = k >> 4; if (x && x < 15 && z && z < 15 && surf[k - 1] <= y && surf[k + 1] <= y && surf[k - 16] <= y && surf[k + 16] <= y) continue; } this.push(c, i); } }
      for (let e = 0; e < edge.length; e += 2) if (edge[e].l[edge[e + 1]] >> 12 > 1) this.push(edge[e], edge[e + 1]); this.flood(12); }
    for (const i of lights) l[i] |= LUM[b[i]];
    for (const sh of [8, 4, 0]) { for (const i of lights) if (l[i] >> sh & 15) this.push(c, i); for (let e = 0; e < edge.length; e += 2) if ((edge[e].l[edge[e + 1]] >> sh & 15) > 1) this.push(edge[e], edge[e + 1]); this.flood(sh); }
  }
  mark(c, i) { const x = i & 15, z = i >> 4 & 15, D = this.dirty; D.add(c); if (x === 0 && c.nb[1]) D.add(c.nb[1]); if (x === 15 && c.nb[0]) D.add(c.nb[0]); if (z === 0 && c.nb[3]) D.add(c.nb[3]); if (z === 15 && c.nb[2]) D.add(c.nb[2]); if ((x === 0 || x === 15) && (z === 0 || z === 15)) { const d = this.at(c.cx + (x ? 1 : -1), c.cz + (z ? 1 : -1)); if (d) D.add(d); } }
  setMany(list) {
    this.dirty = new Set(); for (const [x, y, z, id] of list) this.set(x, y, z, id); const D = [...this.dirty].filter(c => c.meshed); this.dirty = null; for (const c of D) this.mesh(c, false);
  }
  set(x, y, z, v) {                                 // v: número do bloco; na água, com a origem acima dos 8 bits
    const id = v & 255;
    const cx = x >> 4, cz = z >> 4, i = y << 8 | (z & 15) << 4 | x & 15, k = cx + ',' + cz; let ed = this.edits.get(k); if (!ed) this.edits.set(k, ed = new Map()); ed.set(i, v);
    const c = this.at(cx, cz); if (!c) return; const old = c.b[i], n1 = v >> 8 < 10 ? v >> 8 : 0, n0 = c.nv && c.nv.get(i) || 0; if (n1) (c.nv || (c.nv = new Map())).set(i, n1); else if (n0) c.nv.delete(i); if (old === id) { if (n0 !== n1) this.mark(c, i); return; } c.b[i] = id; if (y > c.top) c.top = y; this.mark(c, i); if (!c.lit) return; const fechado = DIMS[this.gen.dim].fechado;
    for (const sh of [12, 8, 4, 0]) {
      const M = ~(15 << sh) & 65535, add = [], rq = [[c, i, c.l[i] >> sh & 15]]; c.l[i] &= M;
      for (let h = 0; h < rq.length; h++) { const [a, p, lv] = rq[h]; for (let d = 0; d < 6; d++) { this.step(a, p, d); const n = this.nc; if (!n || !n.lit) continue; const j = this.ni, v = n.l[j] >> sh & 15; if (!v) continue; if (v < lv || (sh === 12 && d === 3 && lv === 15 && v === 15)) { n.l[j] &= M; this.mark(n, j); rq.push([n, j, v]); if (sh < 12 && LUM[n.b[j]] >> sh & 15) { n.l[j] |= LUM[n.b[j]] & 15 << sh; add.push(n, j); } } else add.push(n, j); } }
      if (sh < 12) { const e = LUM[id] >> sh & 15; if (e) { c.l[i] |= e << sh; add.push(c, i); } } else if (y === CH - 1 && !OPQ[id] && !fechado) { c.l[i] |= 15 << 12; add.push(c, i); }
      this.qh = this.qt = 0; for (let q = 0; q < add.length; q += 2) this.push(add[q], add[q + 1]); this.flood(sh);
    }
  }

  // ---------- malha ----------
  mesh(c, first) {
    c.meshed = true; const pb = this.pb, pl = this.pl, N = []; for (let z = -1; z < 2; z++) for (let x = -1; x < 2; x++) N.push(this.at(c.cx + x, c.cz + z));
    if (N.some(n => !n)) { c.meshed = false; return; }       // perdeu um vizinho: volta para a fila até ele reaparecer
    let top = 0; for (const n of N) if (n && n.top > top) top = n.top; const Y1 = Math.min(CH - 1, top + 1), ceu = DIMS[this.gen.dim].fechado ? 0 : 15 << 12;
    this.viz = N; pb.fill(25, 0, PL); pl.fill(0, 0, PL);
    for (let y = 0; y <= Y1; y++) for (let z = -1; z < 17; z++) { const zi = z < 0 ? 0 : z > 15 ? 2 : 1, zz = (z & 15) << 4 | y << 8; let p = pidx(-1, y, z); const a = N[zi * 3], m = N[zi * 3 + 1], e = N[zi * 3 + 2]; pb[p] = a.b[zz | 15]; pl[p++] = a.l[zz | 15]; for (let x = 0; x < 16; x++, p++) { pb[p] = m.b[zz | x]; pl[p] = m.l[zz | x]; } pb[p] = e.b[zz]; pl[p] = e.l[zz]; }
    const s = pidx(-1, Y1 + 1, -1); if (s < pb.length) { pb.fill(0, s, s + PL); pl.fill(ceu, s, s + PL); }
    let NV = null; for (let k = 0; k < 9; k++) { const q = N[k].nv; if (!q || !q.size) continue; if (!NV) (NV = this.pn).fill(0); const dx = (k % 3 - 1) * 16, dz = ((k / 3 | 0) - 1) * 16; for (const [i, n] of q) { const x = (i & 15) + dx, z = (i >> 4 & 15) + dz; if (x > -2 && x < 17 && z > -2 && z < 17) NV[pidx(x, i >> 8, z)] = n; } }
    const O = this.O, C = this.C, F = this.F, W = this.W; O.n = C.n = F.n = W.n = 0; let lo = CH, hi = 0; const AO = [0, 0, 0, 0], LT = [0, 0, 0, 0], X0 = c.cx * 16, Z0 = c.cz * 16;
    for (let y = 0; y <= Math.min(c.top, CH - 2); y++) for (let z = 0; z < 16; z++) for (let x = 0, p = pidx(0, y, z); x < 16; x++, p++) {
      const id = pb[p]; if (!id) continue; const k = KIND[id], B = BLOCKS[id]; if (!B) continue; const tn = c.tint[z << 4 | x];
      if (k === K.CUBE) {
        const T3 = B.tex, sw = B.sway, cut = CUT[id], out = cut ? C : O, tt = B.tint ? 1 : 0, t4 = (tn & 15) << 23; let expo = false;
        for (let f = 0; f < 6; f++) {
          const q = p + F_OFF[f], nb = pb[q]; if (OPQ[nb]) continue; if (sw === 1 && !FOFO[nb]) expo = true; if (nb === id && (!cut ? !B.opaque : sw !== 1 || f & 1)) continue;
          const lay = f === 2 ? T3[0] : f === 3 ? T3[1] : T3[2]; let tk = tt; if (id === 3) tk = f === 2 ? 1 : f === 3 ? 0 : 2;       // relva: lado mistura terra e capim
          out.need(12); const l0 = pl[q];
          for (let v = 0; v < 4; v++) {
            const V = F_V[f * 4 + v], a = p + V.s1, b = p + V.s2, e = p + V.c, A = AOC[pb[a]], Bb = AOC[pb[b]], E = AOC[pb[e]]; AO[v] = A && Bb ? 0 : 3 - A - Bb - E;
            let n = 1, L = l0, r = L >> 8 & 15, g = L >> 4 & 15, bl = L & 15, sk = L >> 12; const oa = OPQ[pb[a]], ob = OPQ[pb[b]];
            if (!oa) { L = pl[a]; r += L >> 8 & 15; g += L >> 4 & 15; bl += L & 15; sk += L >> 12; n++; } if (!ob) { L = pl[b]; r += L >> 8 & 15; g += L >> 4 & 15; bl += L & 15; sk += L >> 12; n++; } if (!(oa && ob) && !OPQ[pb[e]]) { L = pl[e]; r += L >> 8 & 15; g += L >> 4 & 15; bl += L & 15; sk += L >> 12; n++; }
            const m = 17 / n; LT[v] = (r * m | 0) | (g * m | 0) << 8 | (bl * m | 0) << 16 | (sk * m | 0) << 24;
          }
          const sft = AO[0] + AO[2] < AO[1] + AO[3] ? 1 : 0, w1 = f | lay << 13 | sw << 21 | t4 | tk << 27, a = out.a; let n = out.n;
          for (let i = 0; i < 4; i++) { const v = i + sft & 3, V = F_V[f * 4 + v]; a[n++] = VP0(x * 16 + V.x, y * 16 + V.y, z * 16 + V.z, AO[v]); a[n++] = w1 | V.u << 3 | V.v << 8; a[n++] = LT[v]; } out.n = n;
        }
        if (expo && FOFO[id]) this.tufo(F, X0, Z0, x, y, z, B, tn & 15, this.lt(pl[p]));
      } else if (id === 8 && NV && this.corre(NV, pb, p)) this.corrente(W, NV, pb, pl, p, x, y, z, B.tex[0], tn >> 4);
      else if (k === K.WATER) {
        const lava = id === 9, buf = lava ? O : W, up = pb[p + PL], full = LIQ[up] || OPQ[up], H = full ? 16 : 14;
        for (let f = 0; f < 6; f++) { const nb = pb[p + F_OFF[f]]; if (LIQ[nb] || OPQ[nb] || (nb && BLOCKS[nb].agua) || (f === 2 && full && up !== 0)) continue; const l = this.lt(pl[p + F_OFF[f]] || pl[p]); buf.need(12); for (let v = 0; v < 4; v++) { const V = F_V[f * 4 + v]; buf.a[buf.n++] = VP0(x * 16 + V.x, y * 16 + (V.y ? H : 0), z * 16 + V.z, 3); buf.a[buf.n++] = VP1(f, V.u, V.v, B.tex[0], V.y && !full ? 3 : 0, tn >> 4, 0, 0, lava ? 1 : 0); buf.a[buf.n++] = l; } }
      } else if (k === K.CROSS) {
        const l = this.lt(pl[p]), r = hash3(X0 + x, y, Z0 + z, 1), ox = r % 7 - 3, oz = (r >> 4) % 7 - 3, tall = B.tint || id === 70 || id === 64 ? 18 - (r >> 9) % 6 : 14, w1 = VP1(2, 0, 0, B.tex[2], 0, tn & 15, B.tint, 1, 0);
        C.need(24); for (let q = 0; q < 2; q++) for (let v = 0; v < 4; v++) { const a = UV4[v][0], b = UV4[v][1], xx = (a ? 15 : 1) + ox, zz = ((a ^ q) ? 15 : 1) + oz; C.a[C.n++] = VP0(x * 16 + xx, y * 16 + b * tall, z * 16 + zz, b ? 3 : 1); C.a[C.n++] = w1 | a * 16 << 3 | (16 - b * 16) << 8 | (b ? B.sway : 0) << 21; C.a[C.n++] = l; }
      } else if (k === K.FLAT) {
        const l = this.lt(pl[p]), r = B.cut ? hash3(X0 + x, y, Z0 + z, 2) & 3 : 0; C.need(12); for (let v = 0; v < 4; v++) { const V = F_V[8 + v], t = UV4[v + r & 3]; C.a[C.n++] = VP0(x * 16 + V.x, y * 16 + (id === 72 ? -1 : 1), z * 16 + V.z, 3); C.a[C.n++] = VP1(2, t[0] * 16, t[1] * 16, B.tex[0], 0, 0, 0, 0, 0); C.a[C.n++] = l; }
      } else this.forma(k, B, id, p, x, y, z, X0, Z0);
      if (y < lo) lo = y; if (y > hi) hi = y;
    }
    const buf = new Uint32Array(O.n + C.n + F.n + W.n); buf.set(O.a.subarray(0, O.n)); buf.set(C.a.subarray(0, C.n), O.n); buf.set(F.a.subarray(0, F.n), O.n + C.n); buf.set(W.a.subarray(0, W.n), O.n + C.n + F.n);
    const m = { t: 'mesh', e: this.e, cx: c.cx, cz: c.cz, buf, n: [O.n / 12, C.n / 12, F.n / 12, W.n / 12], lo, hi: hi + 1, l: c.l.slice() }, tr = [buf.buffer, m.l.buffer]; if (first) { if (c.velha.length) m.velha = c.velha; m.b = c.b.slice(); m.tint = c.tint; tr.push(m.b.buffer); } this.post(m, tr);
  }
  // Água que corre: a superfície desce conforme se afasta da nascente, e os cantos são os mesmos para os quatro blocos que se encontram neles
  corre(NV, pb, p) { for (let j = -18; j < 19; j += 18) for (let i = -1; i < 2; i++) if (NV[p + i + j] && pb[p + i + j] === 8) return true; return false; }
  canto(NV, pb, q0) {
    let fonte = 0, s = 0, n = 0; for (let j = 0; j < 19; j += 18) for (let i = 0; i < 2; i++) { const q = q0 + i + j, b = pb[q]; if (b !== 8) { if (!SOLID[b] && !OPQ[b]) n += .5; continue; } const up = pb[q + PL], k = NV[q]; if (up === 8) return 16; if (!k || k === 8) fonte = Math.max(fonte, !k && OPQ[up] ? 16 : 14); else { s += ALT_AGUA[k]; n++; } }
    return fonte || Math.max(2, Math.round(s / n));
  }
  corrente(W, NV, pb, pl, p, x, y, z, lay, tn) {
    const H = [this.canto(NV, pb, p - 19), this.canto(NV, pb, p - 18), this.canto(NV, pb, p - 1), this.canto(NV, pb, p)], cheio = H[0] + H[1] + H[2] + H[3] > 63;
    for (let f = 0; f < 6; f++) { const nb = pb[p + F_OFF[f]]; if (LIQ[nb] || OPQ[nb] && (f !== 2 || cheio) || nb && BLOCKS[nb].agua) continue; const l = this.lt(pl[p + F_OFF[f]] || pl[p]); W.need(12);
      for (let v = 0; v < 4; v++) { const V = F_V[f * 4 + v], h = V.y ? H[(V.z ? 2 : 0) + (V.x ? 1 : 0)] : 0; W.a[W.n++] = VP0(x * 16 + V.x, y * 16 + h, z * 16 + V.z, 3); W.a[W.n++] = VP1(f, V.u, V.v, lay, V.y && h < 16 ? 3 : 0, tn, 0, 0, 0); W.a[W.n++] = l; } }
  }
  lt(L) { return (L >> 8 & 15) * 17 | (L >> 4 & 15) * 17 << 8 | (L & 15) * 17 << 16 | (L >> 12) * 17 << 24; }

  // Tufos soltos que deixam as copas fofas: três quadros por bloco, cada um com lugar, giro, inclinação e tamanho próprios, para a grade sumir
  tufo(F, X0, Z0, x, y, z, B, tn, l) {
    const w1 = VP1(2, 0, 0, B.tex[2], 1, tn, B.tint ? 1 : 0, 1, 1); let r = hash3(X0 + x, y, Z0 + z, 3); const sai = () => { r = Math.imul(r ^ r >>> 15, 2246822519) + 7 | 0; return ((r >>> 8) & 1023) / 1023; }; const a0 = sai() * 3.1416; F.need(36);
    for (let q = 0; q < 3; q++) { const a = a0 + q * 1.0472 + (sai() - .5) * .5, tam = 11.5 + sai() * 5, inc = (sai() - .5) * 1.5, ci = Math.cos(inc), si = Math.sin(inc), ux = Math.cos(a), uz = Math.sin(a), vx = -uz * si, vz = ux * si, mx = x * 16 + 8 + (sai() - .5) * 11, my = y * 16 + 8 + (sai() - .5) * 11, mz = z * 16 + 8 + (sai() - .5) * 11;
      for (let v = 0; v < 4; v++) { const u = UV4[v][0], h = UV4[v][1], s = (u ? 1 : -1) * tam, t = (h ? 1 : -1) * tam * .92; F.a[F.n++] = VP0(Math.round(mx + ux * s + vx * t), Math.max(-15, Math.round(my + ci * t)), Math.round(mz + uz * s + vz * t), h ? 3 : 2); F.a[F.n++] = w1 | u * 16 << 3 | (16 - h * 16) << 8; F.a[F.n++] = l; } }
  }
  // Quadro livre: pts = 4 pontos [x,y,z] em 1/16 de bloco, anti-horário visto de fora
  quad(buf, x, y, z, pts, uv, f, lay, l, ext = 0, sway = 0, fol = 0, ao = 3) { buf.need(12); for (let v = 0; v < 4; v++) { const P = pts[v]; buf.a[buf.n++] = VP0(Math.round(x * 16 + P[0]), Math.round(y * 16 + P[1]), Math.round(z * 16 + P[2]), ao); buf.a[buf.n++] = VP1(f, uv[v][0], uv[v][1], lay, sway, 0, 0, fol, ext); buf.a[buf.n++] = l; } }
  // Caixa em 1/16 de bloco
  box(O, x, y, z, x0, y0, z0, x1, y1, z1, t, l, ext = 0) {
    for (let f = 0; f < 6; f++) { O.need(12); for (let v = 0; v < 4; v++) { const V = F_V[f * 4 + v], a = V.x ? x1 : x0, b = V.y ? y1 : y0, c = V.z ? z1 : z0; const u = f < 2 ? (f ? c : 16 - c) : f < 4 ? a : f === 4 ? a : 16 - a, w = f < 2 ? 16 - b : f === 2 ? c : f === 3 ? 16 - c : 16 - b; O.a[O.n++] = VP0(x * 16 + a, y * 16 + b, z * 16 + c, 3); O.a[O.n++] = VP1(f, clamp(u, 0, 16), clamp(w, 0, 16), f === 2 ? t[0] : f === 3 ? t[1] : t[2], 0, 0, 0, 0, ext); O.a[O.n++] = l; } }
  }
  /* Cama: a cabeceira fica na ponta que encosta na parede, com pés do outro lado. Duas em fila viram uma comprida (ver rumoCama em blocos.js).
     Desenhada com a cabeceira ao norte (-z) e girada depois */
  cama(x, y, z, t, l) {
    const O = this.O, N = this.viz, r = rumoCama((a, b, c) => { const n = N[((c >> 4) + 1) * 3 + (a >> 4) + 1]; return n && n.b ? n.b[b << 8 | (c & 15) << 4 | a & 15] : 0; }, x, y, z), g = r.hz < 0 ? 0 : r.hx > 0 ? 1 : r.hz > 0 ? 2 : 3;
    const R = ([a, b, c]) => { for (let i = 0; i < g; i++) [a, c] = [16 - c, a]; return [a, b, c]; }, q = (p, uv, f, lay) => this.quad(O, x, y, z, p.map(R), uv, f, lay, l), M = [t[1], t[1], t[1]];
    const cx = (x0, y0, z0, x1, y1, z1) => { const a = R([x0, y0, z0]), b = R([x1, y1, z1]); this.box(O, x, y, z, Math.min(a[0], b[0]), y0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), y1, Math.max(a[2], b[2]), M, l); };
    cx(0, 0, 0, 16, 5, 16); if (r.parte !== 'pe') cx(0, 5, 0, 16, 13, 2); if (r.parte === 'pe') cx(0, 5, 14, 16, 10, 16); const z0 = r.parte === 'pe' ? 0 : 2, z1 = r.parte === 'pe' ? 14 : 16, topo = (a, b, u, v) => q([[0, 8, b], [16, 8, b], [16, 8, a], [0, 8, a]], [[0, v], [16, v], [16, u], [0, u]], 2, t[0]);
    if (r.parte === 'pe') { topo(0, 7, 8, 15); topo(7, 14, 8, 15); } else topo(2, 16, 0, 15);
    q([[16, 5, z1], [16, 5, z0], [16, 8, z0], [16, 8, z1]], [[16 - z1, 11], [16 - z0, 11], [16 - z0, 8], [16 - z1, 8]], FACE_DIR[g], t[2]); q([[0, 5, z0], [0, 5, z1], [0, 8, z1], [0, 8, z0]], [[z0, 11], [z1, 11], [z1, 8], [z0, 8]], FACE_DIR[g + 2 & 3], t[2]);
    if (r.parte === 'so') q([[0, 5, 16], [16, 5, 16], [16, 8, 16], [0, 8, 16]], [[0, 11], [16, 11], [16, 8], [0, 8]], FACE_DIR[g + 1 & 3], t[2]);
  }
  // Blocos que não são cubo
  forma(k, B, id, p, x, y, z, X0, Z0) {
    const O = this.O, C = this.C, pb = this.pb, pl = this.pl, t = B.tex; let L = pl[p]; const D4 = [1, -1, PS, -PS], nb = d => pb[p + D4[d]];
    const l = this.lt(L), bx = (a, b, c, d, e, f, tt = t) => this.box(O, x, y, z, a, b, c, d, e, f, tt, l);
    switch (k) {
      case K.SLAB: bx(0, 0, 0, 16, 8, 16); break;
      case K.SLOPE: { const g = G_DIR[B.dir], R = ([a, b, c]) => { for (let i = 0; i < g; i++) [a, c] = [16 - c, a]; return [a, b, c]; }, q = (pts, uv, f, e = 0) => this.quad(O, x, y, z, pts.map(R), uv, f, t[2], l, e), sideA = [2, 1, 3, 0][g], sideB = [3, 0, 2, 1][g];
        q([[0, 0, 0], [0, 0, 16], [16, 16, 16], [16, 16, 0]], [[0, 16], [16, 16], [16, 0], [0, 0]], 6, B.dir);
        if (!OPQ[nb(B.dir)]) q([[16, 0, 16], [16, 0, 0], [16, 16, 0], [16, 16, 16]], [[0, 16], [16, 16], [16, 0], [0, 0]], FACE_DIR[g]);
        if (!OPQ[pb[p - PL]]) q([[0, 0, 16], [0, 0, 0], [16, 0, 0], [16, 0, 16]], [[0, 16], [0, 0], [16, 0], [16, 16]], 3);
        if (!OPQ[nb(sideA)] && nb(sideA) !== id) q([[0, 0, 16], [16, 0, 16], [16, 16, 16], [16, 16, 16]], [[0, 16], [16, 16], [16, 0], [16, 0]], FACE_DIR[g + 1 & 3]);
        if (!OPQ[nb(sideB)] && nb(sideB) !== id) q([[16, 0, 0], [0, 0, 0], [16, 16, 0], [16, 16, 0]], [[0, 16], [16, 16], [0, 0], [0, 0]], FACE_DIR[g + 3 & 3]); break; }
      case K.STAIR: { bx(0, 0, 0, 16, 8, 16); const d = B.dir; if (d === 0) bx(8, 8, 0, 16, 16, 16); else if (d === 1) bx(0, 8, 0, 8, 16, 16); else if (d === 2) bx(0, 8, 8, 16, 16, 16); else bx(0, 8, 0, 16, 16, 8); break; }
      case K.FENCE: { const f = B.fino, a = f ? 7 : 6, b = f ? 9 : 10; bx(a, 0, a, b, 16, b); const liga = d => { const n = nb(d); return KIND[n] === K.FENCE || OPQ[n]; }; for (let d = 0; d < 4; d++) { if (!liga(d)) continue; const s = d < 2, hi = !(d & 1), e0 = hi ? b : 0, e1 = hi ? 16 : a; const arm = (y0, y1) => s ? bx(e0, y0, 7, e1, y1, 9) : bx(7, y0, e0, 9, y1, e1); if (f) { arm(1, 3); arm(13, 15); const m = hi ? 12 : 4; s ? bx(m - 1, 3, 7, m, 13, 9) : bx(7, 3, m - 1, 9, 13, m); } else { arm(5, 8); arm(11, 14); } } break; }
      case K.POLE: B.fino ? bx(7, 0, 7, 9, 16, 9) : bx(5, 0, 5, 11, 16, 11); break;
      case K.PIPE: { const con = q => KIND[q] === K.PIPE || q === 123 || q === 117 || q === 250; let any = 0; bx(4, 4, 4, 12, 12, 12); const V6 = [[1, 0], [-1, 1], [PL, 2], [-PL, 3], [PS, 4], [-PS, 5]]; for (const [o, d] of V6) { const q = pb[p + o]; if (!con(q) && !(d > 1 && d < 4 && OPQ[q])) continue; any++; if (d === 0) bx(12, 5, 5, 16, 11, 11); else if (d === 1) bx(0, 5, 5, 4, 11, 11); else if (d === 2) bx(5, 12, 5, 11, 16, 11); else if (d === 3) bx(5, 0, 5, 11, 4, 11); else if (d === 4) bx(5, 5, 12, 11, 11, 16); else bx(5, 5, 0, 11, 11, 4); } if (!any) bx(5, 0, 5, 11, 16, 11); break; }
      case K.TORCH: { let s = -1; if (!OPQ[pb[p - PL]]) for (let d = 0; d < 4; d++) if (OPQ[nb(d)]) { s = d; break; } const ox = s < 0 ? 0 : DIR4[s][0] * 6, oz = s < 0 ? 0 : DIR4[s][1] * 6, oy = s < 0 ? 0 : 4; bx(7 + ox, oy, 7 + oz, 9 + ox, oy + 8, 9 + oz, [t[2], t[2], t[2]]); bx(6 + ox, oy + 8, 6 + oz, 10 + ox, oy + 12, 10 + oz, [t[0], t[0], t[0]]); break; }
      case K.CHEST: bx(1, 0, 1, 15, 9, 15); bx(1, 10, 1, 15, 14, 15); bx(2, 9, 2, 14, 10, 14, [TJ('tabua_escura'), TJ('tabua_escura'), TJ('tabua_escura')]); { const g = TJ('friso_dourado'), G = [g, g, g]; bx(7, 7, 0, 9, 11, 16, G); bx(0, 7, 7, 16, 11, 9, G); } break;
      case K.BANNER: { let s = -1; for (let d = 0; d < 4; d++) if (SOLID[nb(d)]) { s = d; break; } const q = (pts, f) => this.quad(C, x, y, z, pts, [[0, 16], [16, 16], [16, 0], [0, 0]], f, t[2], l); if (s === 0) q([[15, 0, 0], [15, 0, 16], [15, 16, 16], [15, 16, 0]], 1); else if (s === 1) q([[1, 0, 16], [1, 0, 0], [1, 16, 0], [1, 16, 16]], 0); else if (s === 2) q([[16, 0, 15], [0, 0, 15], [0, 16, 15], [16, 16, 15]], 5); else q([[0, 0, s < 0 ? 8 : 1], [16, 0, s < 0 ? 8 : 1], [16, 16, s < 0 ? 8 : 1], [0, 16, s < 0 ? 8 : 1]], 4); break; }
      case K.LADDER: { let s = 3; for (let d = 0; d < 4; d++) if (OPQ[nb(d)]) { s = d; break; } const u = [[0, 16], [16, 16], [16, 0], [0, 0]]; if (s === 0) this.quad(C, x, y, z, [[14, 0, 0], [14, 0, 16], [14, 16, 16], [14, 16, 0]], u, 1, t[2], l); else if (s === 1) this.quad(C, x, y, z, [[2, 0, 16], [2, 0, 0], [2, 16, 0], [2, 16, 16]], u, 0, t[2], l); else if (s === 2) this.quad(C, x, y, z, [[16, 0, 14], [0, 0, 14], [0, 16, 14], [16, 16, 14]], u, 5, t[2], l); else this.quad(C, x, y, z, [[0, 0, 2], [16, 0, 2], [16, 16, 2], [0, 16, 2]], u, 4, t[2], l); break; }
      case K.PANE: { const ao = d => { const n = nb(d); return n === id || SOLID[n]; }, emX = ao(0) || ao(1), u = [[0, 16], [16, 16], [16, 0], [0, 0]]; if (emX) this.quad(C, x, y, z, [[0, 0, 8], [16, 0, 8], [16, 16, 8], [0, 16, 8]], u, 4, t[2], l, 2); else this.quad(C, x, y, z, [[8, 0, 16], [8, 0, 0], [8, 16, 0], [8, 16, 16]], u, 0, t[2], l, 2); break; }
      case K.CLUSTER: { const r = rngOf(hash3(X0 + x, y, Z0 + z, 5)), n = 3 + (r() * 3 | 0); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r(), d = i ? 3 + r() * 2 : 0, cx = 8 + Math.cos(a) * d, cz = 8 + Math.sin(a) * d, h = (i ? 6 + r() * 6 : 13 + r() * 6), w = i ? 1.6 + r() : 2.6, tx = cx + Math.cos(a) * d * .9, tz = cz + Math.sin(a) * d * .9; const S = [[w, 0], [0, w], [-w, 0], [0, -w]], fc = [0, 4, 1, 5], m = h * .72; for (let j = 0; j < 4; j++) { const A = S[j], E = S[j + 1 & 3], u = [[0, 16], [8, 16], [8, 4], [0, 4]]; const lx = cx + (tx - cx) * .72, lz = cz + (tz - cz) * .72; this.quad(O, x, y, z, [[cx + E[0], 0, cz + E[1]], [cx + A[0], 0, cz + A[1]], [lx + A[0], m, lz + A[1]], [lx + E[0], m, lz + E[1]]], u, fc[j], t[2], l); this.quad(O, x, y, z, [[lx + E[0], m, lz + E[1]], [lx + A[0], m, lz + A[1]], [tx, h, tz], [tx, h, tz]], u, fc[j], t[2], l); } } break; }
      case K.HANG: bx(4, 3, 4, 12, 13, 12, [t[2], t[2], t[2]]); bx(5, 2, 5, 11, 3, 11, [t[0], t[0], t[0]]); bx(5, 13, 5, 11, 14, 11, [t[0], t[0], t[0]]); bx(7, 14, 7, 9, 16, 9, [t[0], t[0], t[0]]); break;
      case K.BED: this.cama(x, y, z, t, l); break;
      case K.CACTUS: { const same = d => nb(d) === id; bx(3, 0, 3, 13, 16, 13); if (same(0)) bx(13, 4, 4, 16, 12, 12); if (same(1)) bx(0, 4, 4, 3, 12, 12); if (same(2)) bx(4, 4, 13, 12, 12, 16); if (same(3)) bx(4, 4, 0, 12, 12, 3); break; }
      case K.POT: bx(5, 0, 5, 11, 1, 11, [t[2], t[1], t[2]]); bx(3, 1, 3, 13, 10, 13, [t[0], t[1], t[2]]); if (id === 176) { bx(5, 10, 5, 11, 12, 11, [t[2], t[2], t[2]]); bx(4, 12, 4, 12, 13, 12); } else if (id === 238) { bx(4, 10, 4, 12, 13, 12); bx(6, 13, 6, 10, 15, 10); } break;
      case K.LAMP: { const m = [t[0], t[0], t[0]], g = [t[2], t[2], t[2]]; bx(4, 0, 4, 12, 2, 12, m); bx(5, 2, 5, 11, 9, 11, g); bx(4, 9, 4, 12, 11, 12, m); bx(6, 11, 6, 10, 13, 10, m); break; }
    }
  }
}
