// Isekai Sandbox — construtor de modelos 3D com ossos, e poses. Tudo que tem corpo (gente, bicho, arma, veículo) nasce aqui.
// Convenções: unidade = 1 bloco; o modelo olha para -z; y para cima; pés em y = 0. Ângulos em radianos.
'use strict';
const MAT = { pano: 0, pele: 1, cabelo: 2, metal: 3, rosto: 4, olho: 5, energia: 6, chapado: 7 };
const hexRgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

class Malha {
  constructor() { this.P = []; this.N = []; this.UV = []; this.CO = []; this.EX = []; this.ossos = [{ nome: 'raiz', pai: -1, p: [0, 0, 0] }]; this.io = { raiz: 0 }; this.o = 0; this.c = [1, 1, 1]; this.e = 0; this.sl = 0; this.mt = 0; this.ct = 1; this.M = null; this.fl = false; }
  // ---- ossos: pivô (x,y,z) em coordenadas do modelo ----
  osso(nome, pai, x, y, z) { if (this.io[nome] !== undefined) throw new Error('osso repetido ' + nome); const q = this.io[pai || 'raiz']; if (q === undefined) throw new Error('osso pai não existe: ' + pai); this.io[nome] = this.ossos.length; this.ossos.push({ nome, pai: q, p: [x, y, z] }); return this; }
  usa(nome) { if (this.io[nome] === undefined) throw new Error('osso não existe: ' + nome); this.o = this.io[nome]; return this; }
  // cor: 0xRRGGBB ou [r,g,b] 0..1. o: { mat:'pele', emis:0..1, slot:0..7 (cor trocada pela paleta da instância), contorno:0..2 (espessura do traço; 0 = sem) }
  cor(c, o = {}) { this.c = Array.isArray(c) ? c : hexRgb(c); this.mt = MAT[o.mat || 'pano']; if (this.mt === undefined) throw new Error('material ' + o.mat); this.e = o.emis || 0; this.sl = o.slot || 0; this.ct = o.contorno ?? 1; return this; }
  // ---- transformação local: tudo que for desenhado dentro de fn sai movido, girado e escalado ----
  em(t, fn) { const a = this.M, f = this.fl; let m = a || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; if (t.p) m = X34.tr(m, ...t.p); if (t.r) m = X34.rz(X34.rx(X34.ry(m, t.r[1] || 0), t.r[0] || 0), t.r[2] || 0); if (t.s !== undefined) { const s = Array.isArray(t.s) ? t.s : [t.s, t.s, t.s]; m = X34.sc(m, ...s); if (s[0] * s[1] * s[2] < 0) this.fl = !this.fl; } this.M = m; fn(this); this.M = a; this.fl = f; return this; }
  // repete espelhado: fn(lado, sufixo) com lado = 1 e -1; o x do lado -1 já sai espelhado. Use o sufixo para o osso: 'D' (x>0) e 'E' (x<0)
  dupla(fn) { fn(1, 'D'); this.em({ s: [-1, 1, 1] }, () => fn(-1, 'E')); return this; }
  // ---- base: remendo indexado; normais suaves por vértice, ou duras com o.duro ----
  remendo(pts, tris, o = {}) {
    const m = this.M, W = m ? pts.map(p => X34.pt(m, p)) : pts, no = o.nor ? (m ? o.nor.map(n => X34.dir(m, n)) : o.nor) : null, fl = this.fl; let S = null;
    if (!no && !o.duro) { S = pts.map(() => [0, 0, 0]); for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]], n = X34.nor(W[a], W[b], W[c], false); for (const k of [a, b, c]) { S[k][0] += n[0]; S[k][1] += n[1]; S[k][2] += n[2]; } } S = S.map(v => { const l = Math.hypot(...v) || 1, s = fl ? -1 : 1; return [v[0] / l * s, v[1] / l * s, v[2] / l * s]; }); }
    for (let i = 0; i < tris.length; i += 3) { let [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]]; if (fl) [b, c] = [c, b]; const d = !no && o.duro ? X34.nor(W[a], W[b], W[c], true) : null; if (!d || d[0] === d[0]) for (const k of [a, b, c]) { this.P.push(...W[k]); this.N.push(...(d || (no ? no[k] : S[k]))); const u = o.uv ? o.uv[k] : null; this.UV.push(u ? u[0] : 0, u ? u[1] : 0); const q = o.cores ? o.cores[k] : this.c; this.CO.push(q[0], q[1], q[2], this.e); this.EX.push(this.o, this.sl, this.mt, this.ct); } }
    return this;
  }
  grade(nu, nv, f, o = {}) { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(f(i / nu, j / nv)); U.push([i / nu, j / nv]); } const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } return this.remendo(P, I, { uv: U, ...o }); }
  // ---- formas. Posição = centro, salvo aviso ----
  // caixa w×h×d; r arredonda as quinas; afina: [fx, fz] multiplica a largura/profundidade no topo
  caixa(x, y, z, w, h, d, r = 0, o = {}) {
    const H = [w / 2, h / 2, d / 2], a = o.afina || [1, 1], f = ([X, Y, Z]) => { const k = (Y + H[1]) / h; return [x + X * (1 + (a[0] - 1) * k), y + Y, z + Z * (1 + (a[1] - 1) * k)]; }; r = Math.min(r, H[0], H[1], H[2]);
    const AX = [[0, 1, 2], [1, 2, 0], [2, 0, 1]]; for (const [n, u, v] of AX) for (const s of [1, -1]) { const ln = q => r > 0 ? (o.seg ? [-q, -q + r * .3, -q + r, q - r, q - r * .3, q] : [-q, -q + r, q - r, q]) : [-q, q], A = ln(H[u]), B = ln(H[v]), P = [], N = [], I = [];
      for (const b of B) for (const c of A) { const q = [0, 0, 0]; q[n] = s * H[n]; q[u] = c; q[v] = b; if (r > 0) { const i = q.map((t, k) => clamp(t, -(H[k] - r), H[k] - r)), e = q.map((t, k) => t - i[k]), l = Math.hypot(...e) || 1; N.push(e.map(t => t / l)); P.push(f(i.map((t, k) => t + e[k] / l * r))); } else P.push(f(q)); }
      const W = A.length; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < W - 1; i++) { const p = j * W + i; s > 0 ? I.push(p, p + 1, p + W + 1, p, p + W + 1, p + W) : I.push(p, p + W + 1, p + 1, p, p + W, p + W + 1); } this.remendo(P, I, r > 0 ? { nor: N } : { duro: 1 }); }
    return this;
  }
  esfera(x, y, z, rx, ry = rx, rz = rx, seg = 14, o = {}) { const t0 = o.t0 ?? 0, t1 = o.t1 ?? 1; return this.grade(seg, Math.max(4, Math.round(seg * .6)), (u, v) => { const a = -u * 6.28319, b = (t0 + (t1 - t0) * v) * Math.PI, s = Math.sin(b); return [x + rx * s * Math.cos(a), y - ry * Math.cos(b), z + rz * s * Math.sin(a)]; }, o); }   // t0..t1: faixa de baixo (0) a cima (1)
  // cone/cilindro em pé: base em y, altura h, raios r0 (base) e r1 (topo)
  cone(x, y, z, r0, r1, h, seg = 12, o = {}) { this.torno([[r0, 0], [r1, h]], x, y, z, seg, o); if (!o.aberto) { if (r0 > 0) this.tampa(x, y, z, r0, seg, -1); if (r1 > 0) this.tampa(x, y + h, z, r1, seg, 1); } return this; }
  tampa(x, y, z, r, seg, s) { const P = [[x, y, z]], I = []; for (let i = 0; i < seg; i++) { const a = i / seg * 6.28319; P.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); s > 0 ? I.push(0, (i + 1) % seg + 1, i + 1) : I.push(0, i + 1, (i + 1) % seg + 1); } return this.remendo(P, I, { duro: 1 }); }
  // torno: perfil [[raio, y], ...] de baixo para cima, girado em volta de y. o.achata = [fx, fz]
  torno(perfil, x, y, z, seg = 14, o = {}) { const n = perfil.length - 1, [ax, az] = o.achata || [1, 1]; return this.grade(seg, n, (u, v) => { const [r, h] = perfil[Math.round(v * n)], a = -u * 6.28319; return [x + Math.cos(a) * r * ax, y + h, z + Math.sin(a) * r * az]; }, o); }
  // tubo por uma lista de pontos; raios: número, lista de números ou de [largura, espessura]. o.fecha: tampa as pontas; o.cima: vetor de referência
  tubo(pts, raios, o = {}) {
    const n = pts.length - 1, seg = o.seg || 8, R = i => { const r = Array.isArray(raios) ? raios[i] : raios; return Array.isArray(r) ? r : [r, r]; }, P = [], I = []; let up = o.cima || [0, 0, 1];
    for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; let d = X34.un([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); if (Math.abs(X34.dot(d, up)) > .98) up = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; const s = X34.un(X34.crz(d, up)), q = X34.crz(s, d), [w, e] = R(i); for (let k = 0; k <= seg; k++) { const t = k / seg * 6.28319, c = Math.cos(t) * w, f = Math.sin(t) * e; P.push([pts[i][0] + s[0] * c + q[0] * f, pts[i][1] + s[1] * c + q[1] * f, pts[i][2] + s[2] * c + q[2] * f]); } }
    const w = seg + 1; for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * w + k; I.push(a, a + w + 1, a + 1, a, a + w, a + w + 1); }
    if (o.fecha !== false) { for (const [i, s] of [[0, 1], [n, -1]]) { const c = P.length; P.push(pts[i].slice()); for (let k = 0; k < seg; k++) { const a = i * w + k; s > 0 ? I.push(c, a, a + 1) : I.push(c, a + 1, a); } } } return this.remendo(P, I, o);
  }
  capsula(a, b, ra, rb = ra, seg = 9) { const d = X34.un([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), P = [], R = [], add = (c, r, s) => { for (const t of s < 0 ? [1, .8, .45, 0] : [0, .45, .8, 1]) { const k = s * r * t; P.push([c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k]); R.push(Math.max(.001, r * Math.sqrt(Math.max(0, 1 - t * t)))); } }; add(a, ra, -1); add(b, rb, 1); return this.tubo(P, R, { seg, fecha: false }); }
  // mecha: ponta curva e achatada (cabelo, chifre, garra, pena). p0 raiz, p1 controle, p2 ponta
  mecha(p0, p1, p2, larg, esp = larg * .45, o = {}) { const n = o.n || 6, P = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; P.push([0, 1, 2].map(k => p0[k] * a + p1[k] * b + p2[k] * c)); const w = o.perfil ? o.perfil(t) : Math.pow(1 - t, .7) * (.72 + .56 * Math.sin(Math.min(1, t * 1.6) * Math.PI * .5)); R.push([Math.max(.002, larg * w), Math.max(.0015, esp * w)]); } return this.tubo(P, R, { seg: o.seg || 6, cima: o.cima, ...o }); }
  // extruda: contorno 2D [[x,y],...] no plano xy, espessura e em z, centrado em z. o.chanfro afina a borda (lâminas)
  extruda(c, e, x = 0, y = 0, z = 0, o = {}) {
    let A = 0; for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length]; A += p[0] * q[1] - q[0] * p[1]; } if (A < 0) c = c.slice().reverse(); const n = c.length, T_ = X34.orelha(c), P = [], I = [], h = e / 2, ch = o.chanfro || 0; let cx = 0, cy = 0; for (const p of c) { cx += p[0] / n; cy += p[1] / n; }
    const an = c.map((p, i) => { if (!ch) return p; const a = c[(i + n - 1) % n], b = c[(i + 1) % n], u = X34.un([p[1] - a[1], a[0] - p[0], 0]), v = X34.un([b[1] - p[1], p[0] - b[0], 0]), m = X34.un([u[0] + v[0], u[1] + v[1], 0]); return [p[0] - m[0] * ch, p[1] - m[1] * ch]; });
    for (const p of an) P.push([x + p[0], y + p[1], z + h]); for (const p of an) P.push([x + p[0], y + p[1], z - h]); for (const t of T_) I.push(...t, t[0] + n, t[2] + n, t[1] + n); this.remendo(P, I, { duro: 1 });
    const Q = [], J = []; if (ch) { for (let i = 0; i < n; i++) { const k = (i + 1) % n, b = Q.length; Q.push([x + an[i][0], y + an[i][1], z + h], [x + c[i][0], y + c[i][1], z], [x + c[k][0], y + c[k][1], z], [x + an[k][0], y + an[k][1], z + h], [x + an[i][0], y + an[i][1], z - h], [x + an[k][0], y + an[k][1], z - h]); J.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 1, b + 4, b + 5, b + 1, b + 5, b + 2); } }
    else for (let i = 0; i < n; i++) { const k = (i + 1) % n, b = Q.length; Q.push([x + c[i][0], y + c[i][1], z + h], [x + c[i][0], y + c[i][1], z - h], [x + c[k][0], y + c[k][1], z - h], [x + c[k][0], y + c[k][1], z + h]); J.push(b, b + 1, b + 2, b, b + 2, b + 3); } return this.remendo(Q, J, { duro: 1 });
  }
  // pano: superfície fina de dois lados; f(u,v) → [x,y,z]. Capas, saias, bandeiras, asas
  pano(nu, nv, f, o = {}) { const g = (u, v) => f(1 - u, v); this.grade(nu, nv, f, o); return this.grade(nu, nv, g, { ...o, uv: null }); }
  // ---- fecha e empacota: 32 bytes por vértice ----
  fim() {
    const { P, N, UV, CO, EX } = this, n = P.length / 3, buf = new ArrayBuffer(n * 32), fl = new Float32Array(buf), B = new Int8Array(buf),
        U = new Uint8Array(buf), H = new Uint16Array(buf), bb = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9];
    if (this.ossos.length > 48) throw new Error('mais de 48 ossos');
    let T = 64; while (T < n * 2) T *= 2; const tab = new Int32Array(T).fill(-1), dono = new Int32Array(n), Q = new Int32Array(n * 3),
        S = new Float32Array(n * 3), by = v => v < -127 ? -127 : v > 127 ? 127 : Math.round(v), ub = v => v < 0 ? 0 : v > 255 ? 255 : v;
    for (let i = 0; i < n; i++) { const a = i * 3, x = Q[a] = Math.round(P[a] * 500), y = Q[a + 1] = Math.round(P[a + 1] * 500),
      z = Q[a + 2] = Math.round(P[a + 2] * 500), o = EX[i * 4];
      let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(o + 1, 2654435)) & T - 1, d;
      while ((d = tab[h]) >= 0 && !(Q[d * 3] === x && Q[d * 3 + 1] === y && Q[d * 3 + 2] === z && EX[d * 4] === o)) h = h + 1 & T - 1;
      if (d < 0) tab[h] = d = i; dono[i] = d; for (let k = 0; k < 3; k++) S[d * 3 + k] += N[a + k]; }
    for (let i = 0; i < n; i++) { const o = i * 32, d = dono[i] * 3, l = Math.hypot(S[d], S[d + 1], S[d + 2]) || 1;
      for (let a = 0; a < 3; a++) { const p = P[i * 3 + a]; fl[i * 8 + a] = p; if (p < bb[a]) bb[a] = p; if (p > bb[a + 3]) bb[a + 3] = p;
        B[o + 12 + a] = by(N[i * 3 + a] * 127); B[o + 16 + a] = by(S[d + a] / l * 127); U[o + 20 + a] = ub(Math.round(CO[i * 4 + a] * 255));
        } U[o + 23] = ub(CO[i * 4 + 3] * 255); U[o + 24] = EX[i * 4]; U[o + 25] = EX[i * 4 + 1]; U[o + 26] = EX[i * 4 + 2];
      U[o + 27] = ub(EX[i * 4 + 3] * 100); H[(o + 28) / 2] = clamp(UV[i * 2], 0, 1) * 65535; H[(o + 30) / 2] = clamp(UV[i * 2 + 1], 0, 1) * 65535; }
    return { buf, n, ossos: this.ossos, io: this.io, bb };
  }
}

// Matrizes 3×4 em lista de 12, linha a linha
const X34 = {
  at: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z],
  tr: (m, x, y, z) => { const o = m.slice(); for (let r = 0; r < 12; r += 4) o[r + 3] = m[r] * x + m[r + 1] * y + m[r + 2] * z + m[r + 3]; return o; },
  sc: (m, x, y, z) => { const o = m.slice(); for (let r = 0; r < 12; r += 4) { o[r] *= x; o[r + 1] *= y; o[r + 2] *= z; } return o; },
  ry: (m, a) => { const c = Math.cos(a), s = Math.sin(a), o = m.slice(); for (let r = 0; r < 12; r += 4) { o[r] = m[r] * c - m[r + 2] * s; o[r + 2] = m[r] * s + m[r + 2] * c; } return o; },   // + vira para a esquerda
  rx: (m, a) => { const c = Math.cos(a), s = Math.sin(a), o = m.slice(); for (let r = 0; r < 12; r += 4) { o[r + 1] = m[r + 1] * c + m[r + 2] * s; o[r + 2] = -m[r + 1] * s + m[r + 2] * c; } return o; },  // + olha para cima; membro pendurado vai para a frente
  rz: (m, a) => { const c = Math.cos(a), s = Math.sin(a), o = m.slice(); for (let r = 0; r < 12; r += 4) { o[r] = m[r] * c + m[r + 1] * s; o[r + 1] = -m[r] * s + m[r + 1] * c; } return o; },   // + ergue o lado direito (+x)
  pt: (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]],
  dir: (m, p) => X34.un([m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]]),
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un: v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; },
  nor(a, b, c, u) { const n = X34.crz([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); return u ? X34.un(n) : n; },
  orelha(c) { const I = c.map((_, i) => i), R = [], ar = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); let g = 0; while (I.length > 3 && g++ < 2000) { let ok = false; for (let i = 0; i < I.length; i++) { const p = I[(i + I.length - 1) % I.length], q = I[i], r = I[(i + 1) % I.length], A = c[p], B = c[q], D = c[r]; if (ar(A, B, D) <= 1e-9) continue; if (I.some(k => k !== p && k !== q && k !== r && ar(A, B, c[k]) > 0 && ar(B, D, c[k]) > 0 && ar(D, A, c[k]) > 0)) continue; R.push([p, q, r]); I.splice(i, 1); ok = true; break; } if (!ok) break; } if (I.length === 3) R.push(I); return R; },
};

// Pose: rotação, posição e escala por osso; monta() calcula as matrizes finais
class Pose {
  constructor(m) { this.m = m; const n = this.n = m.ossos.length; this.R = new Float32Array(n * 3); this.D = new Float32Array(n * 3); this.S = new Float32Array(n * 3).fill(1); this.mats = new Float32Array(n * 12); this.raiz = null; }
  zera() { this.R.fill(0); this.D.fill(0); this.S.fill(1); return this; }
  i(o) { const i = this.m.io[o]; return i === undefined ? -1 : i; }
  r(o, x = 0, y = 0, z = 0) { const i = this.i(o) * 3; if (i >= 0) { this.R[i] = x; this.R[i + 1] = y; this.R[i + 2] = z; } return this; }     // define a rotação (y, depois x, depois z)
  soma(o, x = 0, y = 0, z = 0) { const i = this.i(o) * 3; if (i >= 0) { this.R[i] += x; this.R[i + 1] += y; this.R[i + 2] += z; } return this; }
  t(o, x = 0, y = 0, z = 0) { const i = this.i(o) * 3; if (i >= 0) { this.D[i] = x; this.D[i + 1] = y; this.D[i + 2] = z; } return this; }
  s(o, x = 1, y = x, z = x) { const i = this.i(o) * 3; if (i >= 0) { this.S[i] = x; this.S[i + 1] = y; this.S[i + 2] = z; } return this; }
  mistura(p, k) { for (let i = 0; i < this.R.length; i++) { this.R[i] += (p.R[i] - this.R[i]) * k; this.D[i] += (p.D[i] - this.D[i]) * k; this.S[i] += (p.S[i] - this.S[i]) * k; } return this; }
  // x,y,z já relativos à câmera
  monta(x, y, z, yaw = 0, esc = 1, pitch = 0, roll = 0) { let b = X34.ry(X34.at(x, y, z), yaw); if (pitch) b = X34.rx(b, pitch); if (roll) b = X34.rz(b, roll); if (esc !== 1) b = Array.isArray(esc) ? X34.sc(b, ...esc) : X34.sc(b, esc, esc, esc); return this.montaM(b); }
  montaM(b) {                                     // sem criar listas: as matrizes dos ossos são reaproveitadas a cada quadro
    const L = this.m.ossos, n = this.n, R = this.R, D = this.D, S = this.S, M = this.mats; let W = this.W; if (!W) { W = this.W = []; for (let i = 0; i < n; i++) W.push(new Array(12).fill(0)); } this.base = b;
    for (let i = 0; i < n; i++) {
      const o = L[i], p = o.p, k = i * 3, a = o.pai < 0 ? b : W[o.pai], m = W[i], p0 = p[0], p1 = p[1], p2 = p[2], tx = p0 + D[k], ty = p1 + D[k + 1], tz = p2 + D[k + 2], rx = R[k], ry = R[k + 1], rz = R[k + 2], sx = S[k], sy = S[k + 1], sz = S[k + 2];
      const cy = ry ? Math.cos(ry) : 1, sny = ry ? Math.sin(ry) : 0, cx = rx ? Math.cos(rx) : 1, snx = rx ? Math.sin(rx) : 0, cz = rz ? Math.cos(rz) : 1, snz = rz ? Math.sin(rz) : 0;
      for (let r = 0; r < 12; r += 4) {
        let x = a[r], y = a[r + 1], z = a[r + 2], t = x; const w = x * tx + y * ty + z * tz + a[r + 3]; if (ry) { x = t * cy - z * sny; z = t * sny + z * cy; } if (rx) { t = y; y = t * cx + z * snx; z = -t * snx + z * cx; } if (rz) { t = x; x = t * cz + y * snz; y = -t * snz + y * cz; }
        x *= sx; y *= sy; z *= sz; m[r] = x; m[r + 1] = y; m[r + 2] = z; m[r + 3] = w - x * p0 - y * p1 - z * p2;
      }
      M.set(m, i * 12);
    } return this; }
  ponto(o, p) { const i = Math.max(0, this.i(o)); return X34.pt(this.W[i], p); }           // posição (relativa à câmera) de um ponto do modelo preso ao osso
  matriz(o) { return this.W[Math.max(0, this.i(o))]; }                                    // para prender outro modelo (arma na mão): outraPose.montaM(X34.tr(m, ...pivo))
}
