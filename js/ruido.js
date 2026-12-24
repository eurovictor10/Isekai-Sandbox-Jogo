// Isekai Sandbox — números pseudoaleatórios e ruído simplex com semente.
'use strict';
function rngOf(a) { a |= 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash3(x, y, z, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; }
const h01 = (x, y, z, s) => hash3(x, y, z, s) / 4294967296;
function strSeed(s) { s = String(s).trim(); if (/^-?\d+$/.test(s)) return Number(s) | 0; let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h | 0; }
const smooth = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x;

class Simplex {
  constructor(seed) {
    const r = rngOf(seed), p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
    this.p = new Uint8Array(512); for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
    this.gx = new Float32Array(512); this.gy = new Float32Array(512);
    for (let i = 0; i < 512; i++) { const a = this.p[i] / 256 * Math.PI * 2; this.gx[i] = Math.cos(a); this.gy[i] = Math.sin(a); }
    const G = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
    this.g3 = new Float32Array(512 * 3); for (let i = 0; i < 512; i++) { const k = this.p[i] % 12 * 3; this.g3[i * 3] = G[k]; this.g3[i * 3 + 1] = G[k + 1]; this.g3[i * 3 + 2] = G[k + 2]; }
  }
  n2(x, y) {
    const s = (x + y) * 0.3660254037844386, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * 0.21132486540518713;
    const x0 = x - i + t, y0 = y - j + t, a = x0 > y0 ? 1 : 0, b = 1 - a;
    const x1 = x0 - a + 0.21132486540518713, y1 = y0 - b + 0.21132486540518713, x2 = x0 - 0.5773502691896257, y2 = y0 - 0.5773502691896257;
    const ii = i & 255, jj = j & 255, p = this.p; let n = 0, q, g;
    q = .5 - x0 * x0 - y0 * y0; if (q > 0) { g = ii + p[jj]; q *= q; n += q * q * (this.gx[g] * x0 + this.gy[g] * y0); }
    q = .5 - x1 * x1 - y1 * y1; if (q > 0) { g = ii + a + p[jj + b]; q *= q; n += q * q * (this.gx[g] * x1 + this.gy[g] * y1); }
    q = .5 - x2 * x2 - y2 * y2; if (q > 0) { g = ii + 1 + p[jj + 1]; q *= q; n += q * q * (this.gx[g] * x2 + this.gy[g] * y2); }
    return 99 * n;
  }
  n3(x, y, z) {
    const s = (x + y + z) / 3, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) / 6;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t; let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) { if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; } else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; } }
    else { if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; } else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; } else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; } }
    const p = this.p, G = this.g3, ii = i & 255, jj = j & 255, kk = k & 255; let n = 0;
    const c = (X, Y, Z, a, b, d) => { let q = .6 - X * X - Y * Y - Z * Z; if (q <= 0) return 0; const g = (ii + a + p[jj + b + p[kk + d]]) * 3; q *= q; return q * q * (G[g] * X + G[g + 1] * Y + G[g + 2] * Z); };
    n = c(x0, y0, z0, 0, 0, 0) + c(x0 - i1 + 1 / 6, y0 - j1 + 1 / 6, z0 - k1 + 1 / 6, i1, j1, k1) + c(x0 - i2 + 1 / 3, y0 - j2 + 1 / 3, z0 - k2 + 1 / 3, i2, j2, k2) + c(x0 - .5, y0 - .5, z0 - .5, 1, 1, 1);
    return 32 * n;
  }
  fbm(x, y, o) { let a = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * this.n2(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return s / n; }
}
