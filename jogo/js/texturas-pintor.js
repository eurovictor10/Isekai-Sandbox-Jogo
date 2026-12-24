// Isekai Sandbox — pintor de texturas: funções puras (sem página, sem canvas) que pintam as camadas de 128×128. Roda na página, no worker e no Node.
// Estilo: anime pintado à mão. Cada cor vira uma paleta de cinco tons (sombra azulada → base → luz quente) e tudo é desenhado com formas de borda macia.
// Alturas (H) são em pixels: viram o mapa de normais no fim. A tela é uma só, reaproveitada; pinta(nome) devolve cópias.
'use strict';
const Pintor = (() => {
  const S = 128, N = S * S, PI = Math.PI, PI2 = PI * 2;

  // ============================ ruídos que ladrilham ============================
  const tab = new Float32Array(65536); { const r = rngOf(4242); for (let i = 0; i < 65536; i++) tab[i] = r(); }
  const mod = (k, f) => (k % f + f) % f;
  // ruído de valor com frequências separadas em u e v
  const va = (u, v, fx, fy, s) => {
    const x = u * fx, y = v * fy; let i = x | 0, j = y | 0; if (x < i) i--; if (y < j) j--; let a = x - i, b = y - j; a = a * a * (3 - 2 * a);
      b = b * b * (3 - 2 * b);
    i %= fx; j %= fy; if (i < 0) i += fx; if (j < 0) j += fy; const i1 = i + 1 === fx ? 0 : i + 1, o = s * 7919 | 0, j0 = j * 251 + o | 0,
      j1 = (j + 1 === fy ? 0 : j + 1) * 251 + o | 0;
    const p = tab[i + j0 & 65535], q = tab[i1 + j0 & 65535], r = tab[i + j1 & 65535], t = tab[i1 + j1 & 65535];
    return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
  };
  const vn = (u, v, f, s) => va(u, v, f, f, s);
  const fb = (u, v, f, s) => vn(u, v, f, s) * .53 + vn(u, v, f * 2, s + 1) * .27 + vn(u, v, f * 4, s + 2) * .13 + vn(u, v, f * 8, s + 3) * .07;
  // células: celula(...) deixa o resultado em CL — [cd] distância à semente e [cb] à borda (px), [cnx],[cny] direção da borda, [cid],[cie] sorteios da célula,
  // [cox],[coy] posição em relação à semente. (Vetor tipado em vez de variáveis: evita alocar um número por pixel.)
  const CL = new Float64Array(8), cd = 0, cb = 1, cnx = 2, cny = 3, cid = 4, cie = 5, cox = 6, coy = 7;
  const celula = (u, v, fx, fy, s, jit = .8) => {
    const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), ex = S / fx, ey = S / fy, bx = i + .5 - x - .5 * jit, by = j + .5 - y - .5 * jit,
      h = s * 517; let a1 = 1e9, a2 = 1e9, x1 = 0, y1 = 0, x2 = 0, y2 = 0, k1 = 0;
    let q = (j - 1) % fy, p0 = (i - 1) % fx; if (q < 0) q += fy; if (p0 < 0) p0 += fx;
    for (let b = -1; b < 2; b++) {
      let p = p0; for (let a = -1; a < 2; a++) {
        const k = p * 71 + q * 1031 + h, dx = (bx + a + tab[k & 65535] * jit) * ex, dy = (by + b + tab[k + 333 & 65535] * jit) * ey, d = dx * dx + dy * dy;
        if (d < a1) { a2 = a1; x2 = x1; y2 = y1; a1 = d; x1 = dx; y1 = dy; k1 = k; } else if (d < a2) { a2 = d; x2 = dx; y2 = dy; }
        if (++p === fx) p = 0;
      }
      if (++q === fy) q = 0;
    }
    const qx = x2 - x1, qy = y2 - y1, w = Math.sqrt(qx * qx + qy * qy) || 1; CL[cd] = Math.sqrt(a1); CL[cb] = (a2 - a1) / (2 * w); CL[cnx] = qx / w;
      CL[cny] = qy / w; CL[cid] = tab[k1 + 777 & 65535]; CL[cie] = tab[k1 + 1555 & 65535]; CL[cox] = -x1; CL[coy] = -y1;
  };
  const sv = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  // escada de n degraus com passagem macia: é o que dá cara de guache
  const deg = (x, n, m = .3) => { const q = x * n, i = Math.floor(q); return (i + sv(.5 - m, .5 + m, q - i)) / n; };

  // ============================ cores ============================
  const sombra = (c, k) => [c[0] * (1 - .68 * k) + 8 * k, c[1] * (1 - .66 * k) + 6 * k, c[2] * (1 - .46 * k) + 24 * k];
  const QUENTE = [255, 250, 226], FRIA = [242, 252, 255], ROSA = [255, 240, 246];
  const claro = (c, k, l = QUENTE) => [c[0] + (l[0] - c[0]) * k, c[1] + (l[1] - c[1]) * k, c[2] + (l[2] - c[2]) * k];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
  // paleta de cinco tons a partir de uma cor; o = { s: força da sombra, l: força da luz, luz: cor da luz }
  const pal = (c, o = {}) => { const s = o.s ?? 1, l = o.l ?? 1; return lut([sombra(c, .95 * s), sombra(c, .46 * s), c, claro(c, .34 * l, o.luz),
    claro(c, .74 * l, o.luz)]); };
  const lut = L => { const P = new Float32Array(L.length * 3); L.forEach((c, i) => P.set(c, i * 3)); return P; };
  const COR = new Float64Array(3);             // cor na mão: tom() e cor() enchem, poe() e pinta() usam
  const tom = (P, t) => { const n = P.length / 3 - 1; t = t < 0 ? 0 : t > .9999 ? .9999 : t; const q = t * n, i = q | 0, k = q - i, a = i * 3;
    COR[0] = P[a] + (P[a + 3] - P[a]) * k; COR[1] = P[a + 1] + (P[a + 4] - P[a + 1]) * k; COR[2] = P[a + 2] + (P[a + 5] - P[a + 2]) * k; };
  const cor = c => { COR[0] = c[0]; COR[1] = c[1]; COR[2] = c[2]; };

  // ============================ tela ============================
  const novo = () => new Float32Array(N), R = novo(), G = novo(), B = novo(), A = novo(), H = novo(), L = novo(), E = novo();
  let REP = true, FORCA = 1, CORTE = false;    // REP: formas dão a volta na borda; FORCA: relevo; CORTE: tem recorte alfa
  const limpa = () => { REP = true; FORCA = 1; CORTE = false; R.fill(0); G.fill(0); B.fill(0); A.fill(1); H.fill(0); L.fill(.08); E.fill(0); };
  const recorte = c => { REP = false; CORTE = true; A.fill(0); R.fill(c[0]); G.fill(c[1]); B.fill(c[2]); };
  const poe = i => { R[i] = COR[0]; G[i] = COR[1]; B[i] = COR[2]; };
  const pinta = (i, k) => { if (k <= 0) return; if (A[i] < .02) { poe(i); A[i] = k; return; } if (k > 1) k = 1; R[i] += (COR[0] - R[i]) * k;
    G[i] += (COR[1] - G[i]) * k; B[i] += (COR[2] - B[i]) * k; A[i] += (1 - A[i]) * k; };
  const vezes = (i, k) => { R[i] *= k; G[i] *= k; B[i] *= k; };
  // escurece puxando para o azul (k>0) ou clareia puxando para o amarelo (k<0)
  const som = (i, k) => { if (k > 0) { R[i] *= 1 - k; G[i] *= 1 - k * .95; B[i] *= 1 - k * .66; } else { k = -k; R[i] += (255 - R[i]) * k;
    G[i] += (250 - G[i]) * k; B[i] += (228 - B[i]) * k * .9; } };
  const cada = f => { for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) f(i, (x + .5) / S, (y + .5) / S, x + .5, y + .5); };
  const caixa = (x0, y0, x1, y1, f) => {
    const a = Math.floor(x0), b = Math.ceil(x1), c = Math.floor(y0), d = Math.ceil(y1);
    for (let y = c; y < d; y++) { if (!REP && (y < 0 || y >= S)) continue; const j = (y & 127) << 7;
      for (let x = a; x < b; x++) { if (!REP && (x < 0 || x >= S)) continue; f(j | (x & 127), x + .5, y + .5); } }
  };

  // ============================ formas ============================
  // luz de quina: +1 na borda virada para cima/esquerda, −1 na virada para baixo/direita, sumindo em w pixels
  const quina = (nx, ny, d, w) => d >= w ? 0 : (1 - d / w) * -(nx * .42 + ny * .91);
  // elipse girada; f(i, cobertura, q, lx, ly) com q = 0 no centro e 1 na borda
  const elipse = (x, y, rx, ry, a, f) => { const c = Math.cos(a), s = Math.sin(a), m = Math.max(rx, ry) + 1, e = Math.min(rx, ry);
    caixa(x - m, y - m, x + m, y + m, (i, X, Y) => { const dx = X - x, dy = Y - y, p = (dx * c + dy * s) / rx, q = (dy * c - dx * s) / ry,
    d = Math.sqrt(p * p + q * q), k = .5 + (1 - d) * e; if (k > 0) f(i, k > 1 ? 1 : k, d, dx, dy); }); };
  // bolinha pintada com luz em cima
  const bola = (x, y, rx, ry, a, P, t = .5, o = {}) => elipse(x, y, rx, ry, a,
    (i, k, q, dx, dy) => { const m = Math.max(rx, ry), l = -(dx * .4 + dy * .85) / m; tom(P, t + (o.v ?? .34) * l - (o.b ?? .12) * sv(.6, 1, q));
    pinta(i, k * (o.k ?? 1)); if (o.h) H[i] += o.h * Math.sqrt(Math.max(0, 1 - q * q)) * k; if (o.g !== undefined) L[i] += (o.g - L[i]) * k;
    if (o.e) E[i] = Math.max(E[i], o.e * k); });
  // risco com largura variável e degradê; o = { h, g, e, k, luz: clareia um lado }
  const risco = (x0, y0, x1, y1, w0, w1, P, t0, t1 = t0, o = {}) => {
    const m = Math.max(w0, w1) + 1, dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy || 1, l = Math.sqrt(q), lz = o.luz ?? .1, s = dx < 0 ? 1 : -1;
    caixa(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, (i, X, Y) => {
      let t = ((X - x0) * dx + (Y - y0) * dy) / q; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = X - x0 - dx * t, ey = Y - y0 - dy * t, w = w0 + (w1 - w0) * t, d = Math.sqrt(ex * ex + ey * ey), k = .5 + w - d; if (k <= 0) return;
      tom(P, t0 + (t1 - t0) * t + lz * s * (dx * ey - dy * ex) / l / Math.max(w, 1)); const c = (k > 1 ? 1 : k) * (o.k ?? 1); pinta(i, c);
        if (o.h) H[i] = Math.max(H[i], o.h * Math.max(0, 1 - d / (w + .5))); if (o.g !== undefined) L[i] += (o.g - L[i]) * c;
        if (o.e) E[i] = Math.max(E[i] * (1 - c), o.e * c); });
  };
  // curva de Bézier quadrática com o risco acima
  const curva = (x0, y0, x1, y1, x2, y2, w0, w1, P, t0, t1 = t0, o = {}) => { const n = o.n || 7; let a = x0, b = y0;
    for (let j = 1; j <= n; j++) { const t = j / n, u = 1 - t, c = u * u * x0 + 2 * u * t * x1 + t * t * x2, d = u * u * y0 + 2 * u * t * y1 + t * t * y2,
    p = (j - 1) / n; risco(a, b, c, d, w0 + (w1 - w0) * p, w0 + (w1 - w0) * t, P, t0 + (t1 - t0) * p, t0 + (t1 - t0) * t, o); a = c; b = d; } };
  // folha com nervura: base em (x,y), ângulo a, comprimento c, meia largura w; o = { cur: curvatura, p: onde fica a barriga, h, nerv }
  const folha = (x, y, a, c, w, P, t, o = {}) => {
    const ca = Math.cos(a), sa = Math.sin(a), cur = (o.cur || 0) * c, p = o.p || .7, m = w + Math.abs(cur) + 1.5, ex = ca * c, ey = sa * c,
      lado = ca >= 0 ? -1 : 1, nv = o.nerv ?? .14;
    caixa(Math.min(x, x + ex) - m, Math.min(y, y + ey) - m, Math.max(x, x + ex) + m, Math.max(y, y + ey) + m, (i, X, Y) => {
      const dx = X - x, dy = Y - y, k = (dx * ca + dy * sa) / c; if (k <= 0 || k >= 1) return;
        const b = dy * ca - dx * sa - cur * k * k, lw = w * Math.sin(PI * Math.pow(k, p)), ab = b < 0 ? -b : b, d = .5 + lw - ab; if (d <= 0) return;
      const q = ab / Math.max(lw, .6), cima = b * lado > 0 ? 1 : -1; tom(P,
        t + .075 * cima + .16 * (k - .4) + (ab < .75 && w > 2.6 ? nv : 0) + (q > .74 ? .07 * cima : 0)); const cv = d > 1 ? 1 : d; pinta(i, cv);
        if (o.h !== undefined) H[i] = o.h + 1.4 * (1 - q * q); if (o.e) E[i] = Math.max(E[i] * (1 - cv), o.e * cv * (ab < 1.2 ? 1 : .45));
        if (o.g !== undefined) L[i] = o.g; });
  };
  // polígono convexo (sentido qualquer); f(i, cobertura, d) com d = distância à borda
  const poli = (pts, f) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ar = 0; const n = pts.length, Q = [];
    for (let j = 0; j < n; j++) { const [ax, ay] = pts[j], [bx, by] = pts[(j + 1) % n]; x0 = Math.min(x0, ax); x1 = Math.max(x1, ax); y0 = Math.min(y0, ay);
      y1 = Math.max(y1, ay); ar += ax * by - bx * ay; }
    const s = ar > 0 ? 1 : -1; for (let j = 0; j < n; j++) { const [ax, ay] = pts[j], [bx, by] = pts[(j + 1) % n], l = Math.hypot(bx - ax, by - ay) || 1;
      Q.push(-(by - ay) / l * s, (bx - ax) / l * s, ax, ay); }
    caixa(x0 - 1, y0 - 1, x1 + 1, y1 + 1, (i, X, Y) => { let d = 1e9; for (let j = 0; j < Q.length;
      j += 4) { const e = (X - Q[j + 2]) * Q[j] + (Y - Q[j + 3]) * Q[j + 1]; if (e < d) d = e; } const k = d + .5; if (k > 0) f(i, k > 1 ? 1 : k, d, X, Y); });
  };
  // retângulo de cantos redondos; f(i, cobertura, d, nx, ny, X, Y): d = distância à borda para dentro, (nx,ny) = para onde a borda olha
  const ret = (x0, y0, x1, y1, r, f) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r;
    caixa(x0 - 1, y0 - 1, x1 + 1, y1 + 1, (i, X, Y) => { const dx = X - cx, dy = Y - cy, ax = Math.abs(dx) - hx, ay = Math.abs(dy) - hy; let nx = 0, ny = 0, d;
      if (ax > 0 && ay > 0) { const q = Math.sqrt(ax * ax + ay * ay) || 1; d = r - q; nx = ax / q; ny = ay / q; } else if (ax > ay) { d = r - ax; nx = 1;
      } else { d = r - ay; ny = 1; } const k = d + .5; if (k > 0) f(i, k > 1 ? 1 : k, d, dx < 0 ? -nx : nx, dy < 0 ? -ny : ny, X, Y); });
  };
  // distância de um ponto a um segmento
  const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; let t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1);
    t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - dx * t, ey = y - ay - dy * t; return Math.sqrt(ex * ex + ey * ey); };

  // ============================ acabamentos ============================
  // manchas largas de aquarela por cima de tudo: muda um pouco o tom e a temperatura
  const aquarela = (k, s, f = 3) => cada((i, u, v) => { const n = deg(fb(u, v, f, s), 5, .34) - .5; R[i] *= 1 + n * k * 1.1; G[i] *= 1 + n * k;
    B[i] *= 1 + n * k * .62; });
  // pinceladas soltas numa direção
  const pinceladas = (n, a, da, c, w, k, s) => { const r = rngOf(s); for (let q = 0; q < n;
    q++) { const x = r() * S, y = r() * S, g = a + (r() - .5) * da, l = c * (.6 + .8 * r()), e = w * (.6 + .8 * r()),
    z = (r() < .5 ? -1 : 1) * k * (.5 + .5 * r()); elipse(x, y, l, e, g, (i, cv, d) => { if (A[i] > .5) som(i, z * cv * (1 - d * d * .55)); }); } };
  // bloco de pedra, tijolo ou madeira pintada: degradê de cima para baixo e quinas claras/escuras
  const bloco = (x0, y0, x1, y1, P, o = {}) => {
    const t = o.t ?? .5, w = o.w ?? 5, gr = o.grad ?? .1, q = o.q ?? .26, h = o.h ?? 3, al = y1 - y0, s = o.s || 0, rn = o.rn ?? .1;
    ret(x0, y0, x1, y1, o.r ?? 4, (i, k, d, nx, ny, X, Y) => { const n = rn ? deg(vn(X / S, Y / S, o.f || 9, s), 4) - .5 : 0, z = quina(nx, ny, d, w);
      tom(P, t + gr * (1 - 2 * (Y - y0) / al) + (z > 0 ? q * z : q * .9 * z) + rn * 2 * n); pinta(i, k);
      H[i] = Math.max(H[i], h * sv(-.5, w * .8, d) + n * .5); L[i] = o.g ?? .12; });
  };
  // fiadas = [[altura, deslocamento, [larguras...]], ...] somando 128 em cada direção
  const fiadas = (F, j, f) => { let y = 0, k = 0; for (const [h, dx, W] of F) { let x = dx;
    for (const w of W) { f(x + j, y + j, x + w - j, y + h - j, k++); x += w; } y += h; } };
  const regular = (nx, ny) => { const F = []; for (let j = 0; j < ny; j++) F.push([S / ny, j & 1 ? S / nx / 2 : 0, new Array(nx).fill(S / nx)]); return F; };
  const enche = (P, t = .5, f = 4, k = .12, s = 1) => cada((i, u, v) => { tom(P, t + k * 2 * (deg(fb(u, v, f, s), 5) - .5)); poe(i); });
  // assa a luz a partir do relevo já desenhado (entalhes): claro onde a face olha para cima/esquerda
  const assa = k => { const D = novo(); for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S;
    x++, i++) D[i] = ((H[i + S & N - 1] - H[i - S & N - 1]) * .9 + (H[y << 7 | (x + 1 & 127)] - H[y << 7 | (x - 1 & 127)]) * .42) * k;
    for (let i = 0; i < N; i++) { const d = clamp(D[i], -.5, .5); if (d) som(i, d > 0 ? -d * .75 : -d); } };
  // brilho em estrela de quatro pontas
  const estrela = (x, y, r, k = 1, c = [255, 255, 255], e = 0) => caixa(x - r, y - r, x + r, y + r,
    (i, X, Y) => { const a = Math.abs(X - x) / r, b = Math.abs(Y - y) / r, d = Math.sqrt(a) + Math.sqrt(b), q = sv(1, .55, d) * k;
    if (q > 0) { cor(c); pinta(i, q); if (e) E[i] = Math.max(E[i], e * q); } });

  const P = {}, AJ = {};                       // P: nome → função que pinta; AJ: nome → [força da correção de média, cor alvo] (padrão .7 e a cor do bloco)
  const dono = {}; for (const b of BLOCKS) if (b) b.texn.forEach((n, i) => { if (!dono[n] || i === 2) dono[n] = b; });
  const C = n => dono[n] ? dono[n].col : [200, 200, 200];
  // paredes e chãos que servem de fundo a outras texturas ficam guardados: base('rocha') pinta uma vez e depois só copia
  const TELA = [R, G, B, A, H, L, E], memo = new Map(), base = n => { const m = memo.get(n); if (m) { TELA.forEach((a, i) => a.set(m[i])); return; } P[n]();
    memo.set(n, TELA.map(a => a.slice())); };

  // ============================ pedras e chão ============================
  P.branco = () => { R.fill(255); G.fill(255); B.fill(255); L.fill(.04); };
  // limiar 0..255: a rachadura começa no centro (valor baixo) e se espalha em galhos até a borda
  P.rachadura = () => {
    R.fill(255); G.fill(255); B.fill(255); REP = false; const r = rngOf(77);
    const galho = (x, y, a, n, w, v) => { for (let j = 0; j < n; j++) { const l = 7 + 7 * r(), nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l,
      v2 = v + l * 2.5; caixa(Math.min(x, nx) - 4, Math.min(y, ny) - 4, Math.max(x, nx) + 4, Math.max(y, ny) + 4,
      (i, X, Y) => { const d = seg(X, Y, x, y, nx, ny); const q = v + d / w * 46; if (d < w * 1.5 && q < R[i]) R[i] = G[i] = B[i] = q; });
      if (r() < .5 && n - j > 2) galho(nx, ny, a + (r() < .5 ? -1 : 1) * (.6 + .6 * r()), n - j - 2, w * .72, v2 + 8); x = nx; y = ny; v = v2;
        a += (r() - .5) * 1.1; w *= .93; } };
    for (let q = 0; q < 6; q++) galho(64, 64, q / 6 * PI2 + r() * .6, 9, 2.3, 6);
  };
  // rocha talhada: dois jogos de planos cruzados; a quina aparece e some como numa pincelada, sem fechar "pedrinhas"
  const talhada = (p, s, o = {}) => {
    const fx = o.fx || 3, fy = o.fy || fx + 1, amp = o.amp ?? .34, w = o.w || 6, gx = S / fx, f2 = o.f2 || 6, jun = o.junta || 0;
    cada((i, u, v) => {
      const du = (vn(u, v, 4, s + 7) - .5) * .16 + (vn(u, v, 11, s + 6) - .5) * .02, dv = (vn(u, v, 4, s + 8) - .5) * .16;
        celula(u + du, v + dv, fx, fy, s, .74);
      const a = CL[cie] * PI2, inc = (Math.cos(a) * CL[cox] + Math.sin(a) * CL[coy]) / gx, som1 = CL[cid], vis = jun ? 1 : sv(.3, .62, vn(u, v, 6, s + 11));
        let t = (som1 - .5) * amp + inc * .3 + (o.q ?? .34) * vis * quina(CL[cnx], CL[cny], CL[cb], w), h = sv(0, w, CL[cb]) * 1.8 * vis + inc * 6;
      if (jun) t -= .3 * (1 - sv(0, jun, CL[cb]));
      celula(u - dv * 1.4 + .13, v + du * 1.4, f2, Math.round(f2 * fy / fx), s + 3, .74);
        const b = CL[cie] * PI2, in2 = (Math.cos(b) * CL[cox] + Math.sin(b) * CL[coy]) / (S / f2), v2 = sv(.45, .7, vn(u, v, 7, s + 12));
      t += (CL[cid] - .5) * amp * .5 + in2 * .14 + (o.q ?? .34) * .7 * v2 * quina(CL[cnx], CL[cny], CL[cb], w * .6);
        h += in2 * 1.6 + sv(0, 3, CL[cb]) * .7 * v2;
      tom(p, .5 + t); poe(i); H[i] = h * (o.h ?? .5); L[i] = o.g ?? .12;
    });
    aquarela(.1, s + 20); pinceladas(o.pin ?? 30, o.ang ?? -.5, 1.2, 12, 2.4, .08, s);
  };
  // mistura uma segunda cor em manchas (musgo na pedra, violeta na sombra)
  const manchas = (c, k, f, s, a = .5, b = .62) => cada((i, u, v) => { const q = sv(a, b, fb(u, v, f, s)) * k;
    if (q > 0) { const l = (R[i] + G[i] + B[i]) / 3 / 150; R[i] += (c[0] * l - R[i]) * q; G[i] += (c[1] * l - G[i]) * q; B[i] += (c[2] * l - B[i]) * q; } });
  P.rocha = () => { talhada(pal(C('rocha')), 3); manchas([168, 150, 190], .4, 3, 31); };
  P.pedra_ceu = () => { talhada(pal(C('pedra_ceu'), { luz: FRIA }), 5); manchas([170, 205, 225], .45, 3, 33);
    for (const [x, y, r] of [[24, 30, 7], [92, 74, 9], [54, 108, 6]]) estrela(x, y, r, .8); };
  P.pedra_astral = () => { talhada(pal(C('pedra_astral'), { luz: ROSA }), 9); manchas([150, 190, 235], .5, 3, 35); const r = rngOf(9);
    for (let q = 0; q < 9; q++) estrela(r() * S, r() * S, 3 + 5 * r(), .9, [255, 250, 255], .35); };
  P.rocha_rubra = () => { talhada(pal(C('rocha_rubra'), { luz: [255, 190, 150] }), 13, { amp: .4 }); manchas([120, 40, 90], .5, 3, 37); };
  P.obsidiana = () => { talhada(pal([52, 40, 84], { luz: [190, 170, 255], l: .9 }), 17, { fx: 3, fy: 3, amp: .6, q: .7, w: 4, g: .8, pin: 0 });
    manchas([90, 50, 130], .5, 4, 39); };
  P.basalto = () => { talhada(pal(C('basalto'), { luz: [200, 205, 255], l: .8 }), 21, { fx: 4, fy: 3, amp: .34, q: .4, junta: 3, h: .7 });
    manchas([92, 70, 110], .5, 3, 41); };
  P.alicerce = () => { talhada(pal([46, 40, 66], { luz: [150, 130, 230] }), 23, { fx: 4, fy: 4, amp: .4, q: .4, junta: 4, h: .8 });
    cada((i, u, v) => { celula(u + (vn(u, v, 5, 30) - .5) * .07, v + (vn(u, v, 5, 31) - .5) * .07, 4, 4, 23, .74);
    if (CL[cb] < 1.6 && CL[cid] + CL[cie] > 1.2) { cor([150, 90, 255]); pinta(i, .55 * (1 - CL[cb] / 1.6)); } }); };
  P.osso = () => { talhada(pal(C('osso')), 27, { fx: 2, fy: 3, amp: .16, q: .24, w: 6 }); const p = pal([190, 168, 150]); const r = rngOf(5);
    for (let q = 0; q < 16; q++) bola(r() * S, r() * S, 1.6 + 2.4 * r(), 1.2 + 1.6 * r(), r() * 3, p, .3, { v: -.3, h: -1.4 });
    for (let q = 0; q < 7; q++) { const x = r() * S, y = r() * S, a = .3 + r();
    curva(x, y, x + 12 * Math.cos(a), y + 9 * r(), x + 24 * Math.cos(a), y + 20 * Math.sin(a), 1.1, .3, p, .28, .42); } };
  P.marmore = () => { enche(pal(C('marmore'), { luz: FRIA }), .52, 3, .12, 5); L.fill(.35);
    veios(lut([[158, 164, 204], [190, 194, 222], [222, 222, 236]]), 6, 1, 1); veios(lut([[232, 208, 170], [240, 224, 196]]), 26, .8, 2); };
  // veios sinuosos (mármore)
  const veios = (p, s, k, f) => cada((i, u, v) => { const n = fb(u, v, 3, s) * 5 + (u + v) * f, q = Math.abs(n - Math.floor(n) - .5) * 2,
    w = .07 + .16 * vn(u, v, 4, s + 5); if (q < w) { tom(p, vn(u, v, 6, s + 3)); pinta(i, k * (1 - q / w) * vn(u, v, 3, s + 9) * 1.4); } });
  const talhadaLeve = s => cada((i, u, v) => { celula(u, v, 3, 3, s, .74); som(i, .05 * (CL[cid] - .5) - .12 * quina(CL[cnx], CL[cny], CL[cb], 3));
    H[i] = sv(0, 3, CL[cb]) * .8; });
  P.gelo_azul = () => { talhada(pal(C('gelo_azul'), { luz: FRIA }), 33, { fx: 3, fy: 3, amp: .4, q: .5, g: .75, pin: 8 }); riscosGelo(5, .5); };
  P.gelo = () => { const p = pal(C('gelo'), { luz: FRIA }); cada((i, u, v) => { const q = u * .8 + v + .06 * (vn(u, v, 4, 6) - .5);
    tom(p, .5 + .22 * (deg(va(q - Math.floor(q), 0, 5, 1, 7), 4, .2) - .5) + .12 * (fb(u, v, 3, 8) - .5)); poe(i); }); L.fill(.8); riscosGelo(9, .75); };
  // riscos claros e trincas finas de gelo
  const riscosGelo = (n, k) => { const w = lut([[255, 255, 255], [255, 255, 255]]), r = rngOf(n * 7);
    for (let q = 0; q < n; q++) { const x = r() * S, y = r() * S, l = 14 + 26 * r();
    risco(x, y, x + l * .72, y - l * .7, .4, 2.6 * r() + .6, w, .5, .5, { k: k * (.35 + .65 * r()) }); } for (let q = 0; q < n;
    q++) { let x = r() * S, y = r() * S, a = r() * PI2; for (let j = 0; j < 4; j++) { const X = x + 9 * Math.cos(a), Y = y + 9 * Math.sin(a);
    risco(x, y, X, Y, .7, .5, w, .5, .5, { k: k * .7, h: 1 }); x = X; y = Y; a += (r() - .5) * 1.6; } } };

  // terra: torrões pintados em pinceladas largas e pedrinhas redondas
  const terra = (c, s, o = {}) => {
    const p = pal(c), q = pal(o.pedra || mix(c, [214, 196, 190], .38)), r = rngOf(s);
      cada((i, u, v) => { const n = deg(fb(u, v, 4, s), 4, .22); tom(p, .3 + .34 * n); poe(i); H[i] = n * 2; });
    for (let j = 0; j < 95; j++) { const x = r() * S, y = r() * S, m = 5 + 8 * r(), a = (r() - .5) * .8,
      t = .3 + .36 * fb(x / S, y / S, 4, s) + .12 * (r() - .5); elipse(x, y, m, m * .46, a,
      (i, k, d, dx, dy) => { tom(p, t - .13 * dy / (m * .46)); pinta(i, k * .72); H[i] += .5 * k * (1 - d); }); }
    for (let j = 0; j < (o.n ?? 20); j++) { const x = r() * S, y = r() * S, m = 1.8 + 3.6 * r() * r();
      elipse(x + .8, y + 1.6, m + 1.6, m * .8 + 1.4, 0, (i, k) => som(i, .3 * k));
      bola(x, y, m * 1.15, m * .82, (r() - .5) * .8, r() < .6 ? q : p, .5 + .1 * r(), { h: 1.2, v: .28 }); }
  };
  P.terra = () => terra(C('terra'), 41);
  P.lama = () => { terra(C('lama'), 43, { n: 8 }); cada((i, u, v) => { const k = sv(.56, .66, fb(u, v, 3, 47)); L[i] = .1 + .75 * k; som(i, -.1 * k);
    H[i] *= 1 - k; }); };
  P.argila = () => { const p = pal(C('argila')); cada((i, u, v) => { const y = v * 5 + .4 * Math.sin(u * PI2 + 2) + fb(u, v, 3, 51) * 1.6,
    f = y - Math.floor(y), j = mod(Math.floor(y), 5); tom(p, .42 + .14 * tab[j * 7 + 52] + .2 * sv(.0, .16, f) * (1 - f) - .16 * sv(.86, 1, f)); poe(i);
    H[i] = 1.6 * sv(0, .1, f); }); pinceladas(40, .05, .3, 16, 2, .08, 53); };
  P.terra_umbral = () => { terra(C('terra_umbral'), 45, { pedra: [120, 88, 150] }); const g = lut([[190, 90, 255], [230, 160, 255]]), r = rngOf(8);
    for (let q = 0; q < 7; q++) { const x = r() * S, y = r() * S; curva(x, y, x + 8, y + 6 - 12 * r(), x + 18, y + 10 * r(), .9, .3, g, .2, .5, { k: .55 });
    } };
  P.cinza = () => { const p = pal(C('cinza')); cada((i, u, v) => { const n = deg(fb(u, v + .03 * Math.sin(u * PI2 * 2), 4, 55), 5, .34); tom(p, .28 + .46 * n);
    poe(i); H[i] = n * 1.6; }); const r = rngOf(56), b = lut([[255, 120, 50], [255, 210, 120]]);
    for (let q = 0; q < 24; q++) bola(r() * S, r() * S, 1.4 + 2 * r(), 1.2 + r(), 0, p, .34 + .5 * r(), { h: .8 });
    for (let q = 0; q < 5; q++) bola(r() * S, r() * S, 1.3, 1.1, 0, b, .7, { e: .5 }); };
  P.cascalho = () => { const p = pal(C('cascalho')), q = pal([170, 156, 186]), z = pal([190, 180, 168]); enche(p, .16, 5, .1, 57);
    seixos(6, [p, q, z, p], 58, 3.2); };
  // seixos arredondados encostados uns nos outros
  const seixos = (f, ps, s, w, o = {}) => cada((i, u, v) => { const du = (vn(u, v, 7, s) - .5) * .03; celula(u + du, v - du, f, f, s, .85);
    if (CL[cb] < .9) return; const m = S / f * .5, l = -(CL[cox] * .35 + CL[coy] * .85) / m;
    tom(ps[CL[cid] * ps.length | 0], .5 + (CL[cie] - .5) * .26 + .16 * l + .24 * quina(CL[cnx], CL[cny], CL[cb] - .9, w)); pinta(i, sv(.9, 1.9, CL[cb]));
    H[i] = (o.h ?? 3.4) * sv(.9, w + 3, CL[cb]) + .5; L[i] = o.g ?? .16; });
  P.areia = () => { const p = pal(C('areia')); cada((i, u, v) => { const n = fb(u, v, 3, 61), y = v * 6 + .5 * Math.sin(u * PI2) + n * 1.7,
    f = y - Math.floor(y), c = f < .72 ? f / .72 : (1 - f) / .28, k = .35 + .65 * vn(u, v, 3, 62); tom(p, .5 + (c - .55) * .26 * k + (deg(n, 4) - .5) * .12);
    poe(i); H[i] = c * 1.7 * k; }); L.fill(.14); const r = rngOf(63); for (let q = 0; q < 14; q++) estrela(r() * S, r() * S, 2.2, .7, [255, 255, 246]); };
  // arenito em camadas onduladas; cada camada com fio de luz em cima e sombra embaixo
  const camadas = (cs, s, n) => { const ps = cs.map(c => pal(c)), hs = []; const r = rngOf(s); let y = 0;
    for (let j = 0; j < n; j++) { hs.push(y); y += .6 + r(); } const tot = y; for (let j = 0; j < n; j++) hs[j] /= tot; hs.push(1);
    cada((i, u, v) => { let w = v + .025 * Math.sin(u * PI2 + s) + .03 * (fb(u, v, 4, s) - .5); w -= Math.floor(w); let j = 0; while (hs[j + 1] <= w) j++;
      const d = (w - hs[j]) * S, e = (hs[j + 1] - w) * S, p = ps[j % ps.length];
      tom(p, .5 + .22 * (deg(va(u, v, 3, 12, s + 2), 3) - .5) + .26 * (1 - sv(0, 3.4, d)) - .3 * (1 - sv(0, 4, e)) + .06 * Math.sin(j * 2.3)); poe(i);
      H[i] = 2.4 * sv(0, 3, d) * sv(0, 3.5, e); }); pinceladas(20, 0, .3, 16, 2, .07, s); };
  P.arenito_a = () => camadas([[222, 128, 82], [236, 150, 98], [206, 108, 76], [244, 170, 116]], 65, 6);
  P.arenito_b = () => camadas([[186, 86, 70], [202, 104, 78], [164, 70, 72], [214, 120, 92]], 67, 6);
  P.arenito_c = () => camadas([[244, 190, 138], [250, 208, 160], [232, 172, 124], [252, 220, 180]], 69, 5);
  P.neve = () => { const p = lut([[150, 182, 236], [200, 220, 250], [230, 241, 255], [248, 252, 255], [255, 255, 255]]);
    cada((i, u, v) => { const n = fb(u, v, 2, 71), y = v * 4 + .4 * Math.sin(u * PI2 + 1) + n * 2.4, f = y - Math.floor(y), c = f < .7 ? f / .7 : (1 - f) / .3,
      k = .25 + .75 * vn(u, v, 3, 70); tom(p, .5 + (c - .5) * .4 * k + .14 * (deg(fb(u, v, 4, 72), 4) - .5)); poe(i); H[i] = c * 1.5 * k; }); L.fill(.24);
    const r = rngOf(72); for (let q = 0; q < 12; q++) estrela(r() * S, r() * S, 2.4 + 2 * r(), .9); };
  P.nuvem = () => { const p = lut([[176, 186, 232], [212, 218, 248], [240, 242, 255], [252, 252, 255], [255, 255, 255]]), r = rngOf(73);
    enche(p, .42, 3, .1, 74); for (let q = 0; q < 46; q++) { const m = 25 - q * .36;
    bola(r() * S, r() * S, m, m * .82, 0, p, .52, { v: .3, b: 0, h: 2, k: .85 }); } L.fill(.05); };
  P.agua = () => { const p = pal(C('agua'), { luz: FRIA }); cada((i, u, v) => { const q = Math.abs(fb(u + .04 * Math.sin(v * PI2), v, 4, 75) - .5) * 9;
    tom(p, .5 + .1 * (fb(u, v, 3, 76) - .5) + .2 * Math.max(0, 1 - q)); poe(i); }); L.fill(.9); };
  P.lava = () => { const f = lut([[120, 14, 24], [206, 40, 22], [252, 100, 26], [255, 176, 52], [255, 240, 160]]),
    c = pal([104, 32, 42], { luz: [255, 130, 70] });
    cada((i, u, v) => { const du = (fb(u, v, 3, 77) - .5) * .26, dv = (fb(u, v, 3, 78) - .5) * .26; celula(u + du, v + dv, 3, 4, 79, .74);
      const w = .4 + 3.6 * sv(.4, .85, vn(u, v, 3, 80)), k = sv(w + .5, w + 6.5, CL[cb]), n = deg(fb(u + du, v + dv, 5, 81), 5);
      tom(f, .92 - .5 * sv(w * .4, w + 5, CL[cb]) + .24 * (n - .5)); const r = COR[0], g = COR[1], b = COR[2];
      tom(c, .34 + .5 * n + .5 * quina(CL[cnx], CL[cny], CL[cb] - w - 3, 6)); const z = k * (CL[cid] > .2 ? 1 : .6); R[i] = r + (COR[0] - r) * z;
        G[i] = g + (COR[1] - g) * z; B[i] = b + (COR[2] - b) * z; E[i] = .8 * (1 - z) + .08; H[i] = z * 2.4; }); };
  P.musgo = () => { relvaTopo(pal([212, 214, 208]), 83, { n: 0, alt: 1 }); const r = rngOf(84), p = pal([212, 214, 208], { s: 1.05 });
    for (let q = 0; q < 120; q++) { const m = 9 - q * .045; bola(r() * S, r() * S, m, m * .86, 0, p, .36 + q * .0022, { v: .2, h: 1.3 }); } };
  P.rocha_musgo = () => { talhada(pal([148, 156, 168]), 87); musgar(89, .5, [96, 160, 88]); };
  // tufos de musgo escorrendo de cima; k = quanto cobre
  const musgar = (s, k, c) => { const p = pal(c), r = rngOf(s); for (let q = 0; q < 70 * k * 2; q++) { const x = r() * S, y0 = r() * S;
    if (fb(x / S, y0 / S, 3, s) < .74 - k * .5) continue; for (let j = 0; j < 4; j++) { const m = 5.5 - j * .9;
    bola(x + (r() - .5) * 11, y0 + j * 2.6 + (r() - .5) * 5, m, m * .8, 0, p, .34 + .1 * j + .12 * r(), { v: .24, h: 1.6 }); } } };

  // ============================ relva ============================
  // topo visto de cima: manchas largas e lâminas curtas penteadas por um campo de direção
  const relvaTopo = (p, s, o = {}) => {
    const r = rngOf(s), n = o.n ?? 520, a = o.a ?? .1; cada((i, u, v) => { const q = deg(fb(u, v, 3, s), 4, .4); tom(p, .36 + a + .2 * (q - .5)); poe(i);
      H[i] = q; });
    for (let j = 0; j < n; j++) { const x = r() * S, y = r() * S, g = -1.3 + (vn(x / S, y / S, 3, s + 5) - .5) * 3.4 + (r() - .5) * .7, l = 7 + 8 * r(),
      m = fb(x / S, y / S, 3, s), t = .3 + a + .34 * (j / n) + .22 * (deg(m, 4, .4) - .5) + .08 * r(), z = (r() - .5) * 5;
      curva(x, y, x + Math.cos(g) * l * .5 - Math.sin(g) * z, y + Math.sin(g) * l * .5 + Math.cos(g) * z, x + Math.cos(g) * l, y + Math.sin(g) * l, 1.55, .3,
      p, t - .1, t + .14, { n: 2, h: 1.4 + j / n * 1.4, luz: .06 }); }
  };
  // lado: terra embaixo e franja de lâminas caídas em três camadas. neutra = deixa alfa 0 na relva (recebe a cor do bioma)
  const relvaLado = (chao, p, s, o = {}) => {
    chao(); const M = new Uint8Array(N), r = rngOf(s), a = o.a ?? 0; const antes = pinta;
    const faixa = o.faixa ?? 11; cada((i, u, v, x, y) => { const l = faixa + 3 * vn(u, .5, 8, s);
      if (y < l) { tom(p, .4 + a + .12 * (fb(u, v, 4, s) - .5)); poe(i); M[i] = 1; H[i] = 3; L[i] = .08; } });
    for (const [n, c0, c1, w, t] of [[19, 24, 46, 6, .24], [22, 16, 34, 5.4, .42], [26, 8, 22, 4.6, .58]]) for (let j = 0; j < n; j++) {
      const x = (j + r()) / n * S, l = (c0 + (c1 - c0) * r()) * (o.c ?? 1), z = (r() - .5) * 12, y0 = -3 + 4 * r(), tt = t + a + .1 * (r() - .5),
        wl = w * (.8 + .5 * r());
      caixa(x - Math.abs(z) - 5, 0, x + Math.abs(z) + 5, y0 + l + 1, (i, X, Y) => { const k = (Y - y0) / l; if (k < 0 || k > 1) return;
        const cx = x + z * k * k, lw = wl * Math.pow(1 - k * k, .8) + .25, d = lw - Math.abs(X - cx); if (d < 0) return; const q = (X - cx) / lw;
        tom(p, tt + .16 * (1 - k) - .14 * q - (d < .8 ? .12 : 0)); poe(i); M[i] = 1; H[i] = 3 + 1.4 * (1 - q * q) + t * 2; L[i] = .08;
        if (o.e && k > .55) E[i] = o.e * (k - .55) * 2; });
    }
    for (let y = S - 1; y >= 0; y--) for (let x = 0; x < S; x++) { const i = y << 7 | x;
      if (M[i]) { const f = y < S - 1 && !M[i + S] || !M[y << 7 | (x + 1 & 127)] || !M[y << 7 | (x - 1 & 127)]; if (f) vezes(i, .8); continue; } let d = 0;
      for (let k = 1; k < 8 && y - k >= 0; k++) if (M[i - k * S]) { d = 1 - k / 8; break; } if (d) som(i, .52 * d); }
    if (o.neutra) for (let i = 0; i < N; i++) A[i] = M[i] ? 0 : 1; else return M;
  };
  const NEUTRA = lut([[96, 116, 128], [150, 166, 164], [206, 210, 200], [236, 238, 218], [255, 255, 236]]);
  P.capim_topo = () => relvaTopo(NEUTRA, 101);
  P.capim_lado = () => relvaLado(() => base('terra'), NEUTRA, 103, { neutra: 1, a: .04 });
  const NEVE = lut([[150, 176, 226], [196, 216, 246], [236, 244, 255], [250, 252, 255], [255, 255, 255]]);
  // neve acumulada: beiral gordo com pingos arredondados
  const beiral = (p, s, o = {}) => { const r = rngOf(s), M = novo(); const alt = x => { const u = x / S;
    return (o.y ?? 17) + 9 * (vn(u, .5, 7, s) - .5) * 2 + 5 * Math.pow(vn(u, .2, 14, s + 1), 2); };
    cada((i, u, v, x, y) => { const h = alt(x), d = h - y; if (d > -.5) { tom(p, .62 + .2 * sv(h * .8, 0, y) - .5 * sv(7, 0, d)); pinta(i, d + .5); M[i] = 1;
    H[i] = 5 * sv(-.5, 7, d); L[i] = .2; } else if (d > -6) som(i, .42 * (1 + d / 6)); }); return M; };
  P.capim_neve_lado = () => { base('terra'); beiral(NEVE, 105, { y: 25 }); };
  const UMB = lut([[44, 26, 76], [78, 46, 116], [124, 78, 168], [168, 112, 214], [226, 170, 255]]);
  P.capim_umbral_topo = () => { relvaTopo(UMB, 107); const r = rngOf(108), g = lut([[214, 120, 255], [255, 210, 255]]);
    for (let q = 0; q < 12; q++) bola(r() * S, r() * S, 1.6, 1.6, 0, g, .5, { e: .5 }); };
  P.capim_umbral_lado = () => relvaLado(() => base('terra_umbral'), UMB, 109, { e: .25 });
  const AST = lut([[92, 116, 190], [112, 172, 214], [146, 216, 226], [196, 240, 236], [246, 255, 250]]);
  P.capim_astral_topo = () => { relvaTopo(AST, 111); const r = rngOf(112);
    for (let q = 0; q < 9; q++) estrela(r() * S, r() * S, 4 + 3 * r(), 1, [255, 255, 255], .5); };
  P.capim_astral_lado = () => relvaLado(() => base('pedra_astral'), AST, 113, { e: .3 });
  const RUB = lut([[92, 12, 44], [150, 24, 58], [208, 48, 70], [240, 92, 88], [255, 176, 140]]);
  P.capim_rubro_topo = () => { relvaTopo(RUB, 115); const r = rngOf(116);
    for (let q = 0; q < 14; q++) { const x = r() * S, y = r() * S, m = 3 + 3 * r(); bola(x, y, m, m * .9, 0, RUB, .6, { h: 2, v: .3 });
    bola(x - m * .3, y - m * .3, m * .3, m * .25, 0, RUB, .98, { v: 0 }); } };
  P.capim_rubro_lado = () => relvaLado(() => base('rocha_rubra'), RUB, 117, { c: 1.15 });
  const CEU = lut([[58, 142, 150], [86, 190, 156], [136, 228, 164], [194, 246, 184], [246, 255, 220]]);
  P.capim_ceu_topo = () => { relvaTopo(CEU, 119); const r = rngOf(120), w = pal([250, 250, 255], { luz: ROSA });
    for (let q = 0; q < 8; q++) florzinha(r() * S, r() * S, 3.4, r() * 6, w, [255, 214, 90]); };
  P.capim_ceu_lado = () => relvaLado(() => base('pedra_ceu'), CEU, 121);
  // flor miúda de cinco pétalas
  const florzinha = (x, y, m, a, p, miolo) => { for (let j = 0; j < 5; j++) { const g = a + j / 5 * PI2;
    bola(x + Math.cos(g) * m * .62, y + Math.sin(g) * m * .62, m * .52, m * .42, g, p, .6, { v: .16, h: 1 }); } cor(miolo);
    elipse(x, y, m * .3, m * .3, 0, (i, k) => pinta(i, k)); };

  // ============================ troncos ============================
  // n+1 valores que ondulam em volta de x0 e voltam ao começo (três senos)
  const onda = (x0, a, n, r) => { const f1 = r() * PI2, f2 = r() * PI2, f3 = r() * PI2, L_ = [];
    for (let j = 0; j <= n; j++) { const t = j / n * PI2; L_.push(x0 + a * (.55 * Math.sin(t + f1) + .4 * Math.sin(t * 2 + f2) + .32 * Math.sin(t * 3 + f3)));
    } return L_; };
  // casca: cristas em pé com fendas sinuosas que se abrem e se fecham; luz de um lado da fenda, sombra do outro
  const casca = (c, s, o = {}) => {
    const p = pal(c, o), nf = o.n || 7, r = rngOf(s), passo = S / nf; cada((i, u,
      v) => { const tu = u + .018 * Math.sin(v * PI2 + s) + (vn(u, v, 5, s + 3) - .5) * .05, g = va(tu, v, 14, 2, s + 5), f = va(tu, v, 34, 3, s + 6);
      tom(p, .46 + .3 * (deg(g, 4, .3) - .5) + .1 * (f - .5)); poe(i); H[i] = 2 + g * 2; });
    for (let q = 0; q < nf; q++) { const n = 14, X = onda((q + .25 + .5 * r()) * passo, passo * .42, n, r), w = onda(1.9, 1.5, n, r).map(z => Math.max(.4, z));
      for (const [dx, m, t, k] of [[2.4, 1.5, .8, .5], [-2.2, 1.6, .24, .45], [0, 1, .03, .95]]) for (let j = 0; j < n;
        j++) risco(X[j] + dx, j * S / n, X[j + 1] + dx, (j + 1) * S / n, w[j] * m * (dx ? .6 : 1) + .3, w[j + 1] * m * (dx ? .6 : 1) + .3, p, t, t,
        { k, luz: 0, h: 0 });
      for (let j = 0; j < n; j++) caixa(Math.min(X[j], X[j + 1]) - 5, j * S / n, Math.max(X[j], X[j + 1]) + 5, (j + 1) * S / n,
        (i, x, y) => { const e = Math.abs(x - X[j] - (X[j + 1] - X[j]) * (y * n / S - j)), l = w[j] + 2; if (e < l) H[i] = Math.min(H[i], H[i] * (e / l)); });
      for (let j = 0; j < 2; j++) { const y = r() * S, k = Math.floor(y / S * n), x = X[k] + (X[k + 1] - X[k]) * (y * n / S - k), z = r() < .5 ? -1 : 1;
        curva(x, y, x + z * passo * .3, y + 5, x + z * passo * (.5 + .4 * r()), y + 14 + 10 * r(), 1.5, .3, p, .06, .3, { luz: 0 }); } }
  };
  const aneis = (c, casc, s, o = {}) => {
    const p = pal(c), q = pal(casc); cada((i, u, v, x, y) => { const dx = x - 64, dy = y - 64, m = Math.max(Math.abs(dx), Math.abs(dy)),
      d0 = Math.hypot(dx, dy) * .72 + m * .28, d = d0 + 3.4 * (vn(u, v, 4, s) - .5) * 2, k = 57 - m - 2.4 * vn(u, v, 9, s + 2);
      if (k < 0) { tom(q, .5 + .2 * (vn(u, v, 12, s + 1) - .5) - .26 * (1 - sv(0, 3, -k)) + .1 * (y < 64 ? 1 : -1)); poe(i); H[i] = 3; return; }
      const a = d / (o.passo || 7.4), f = a - Math.floor(a), j = Math.floor(a);
        tom(p, .58 + .1 * (tab[j * 13 + s] - .5) * 2 - .2 * sv(.72, .96, f) + .08 * sv(.3, 0, f) - .24 * (1 - sv(0, 6, k)) - .1 * sv(12, 0, d)); poe(i);
        H[i] = 1.6 - .8 * sv(.72, .96, f); });
    const r = rngOf(s); for (let j = 0; j < 5; j++) { const a = r() * PI2, l = 16 + 26 * r();
      risco(64 + 9 * Math.cos(a), 64 + 9 * Math.sin(a), 64 + l * Math.cos(a), 64 + l * Math.sin(a), .9, .3, p, .2, .34); }
  };
  P.carvalho = () => casca([134, 94, 70], 121); P.carvalho_topo = () => aneis([222, 172, 118], [122, 86, 62], 122);
  P.cerejeira = () => { const p = pal([124, 80, 84], { luz: [255, 214, 206] });
    cada((i, u, v) => { const x = u + .025 * Math.sin(v * PI2), l = .5 + .5 * Math.sin(x * PI2 * 2), g = deg(va(u, v, 3, 14, 123), 3);
    tom(p, .4 + .2 * l + .14 * (g - .5)); poe(i); H[i] = l * 2 + g; L[i] = .3; }); const r = rngOf(124), e = pal([86, 52, 62]), c = pal([196, 140, 132]);
    for (let q = 0; q < 26; q++) { const x = r() * S, y = r() * S, l = 6 + 14 * r(); risco(x, y, x + l, y + (r() - .5) * 2, 1.3, .8, e, .3, .45, { h: 0 });
      risco(x + 1, y + 2, x + l - 1, y + 2, .8, .5, c, .5, .6, { k: .8 }); } };
  P.cerejeira_topo = () => aneis([240, 176, 152], [124, 80, 84], 125);
  P.pinheiro = () => { const p = pal([104, 74, 64]); cada((i, u, v) => { celula(u, v + (vn(u, v, 5, 126) - .5) * .06, 5, 8, 127, .7);
    tom(p, .46 + (CL[cid] - .5) * .26 + .34 * quina(CL[cnx], CL[cny], CL[cb], 4.5) - .3 * (1 - sv(.3, 2, CL[cb]))); poe(i); H[i] = 2.8 * sv(0, 4, CL[cb]); });
    aquarela(.12, 128); }; P.pinheiro_topo = () => aneis([214, 160, 110], [92, 68, 60], 129, { passo: 6 });
  P.betula = () => { const p = pal([236, 232, 230], { luz: FRIA, s: .8 }), e = pal([70, 62, 80]);
    cada((i, u, v) => { const g = deg(va(u, v, 2, 12, 131), 3, .3); tom(p, .48 + .16 * (g - .5) + .08 * Math.sin(u * PI2 * 2)); poe(i); H[i] = g; });
    const r = rngOf(132);
    for (let q = 0; q < 15; q++) { const x = r() * S, y = r() * S, l = 5 + 13 * r();
      elipse(x, y, l, 1.6 + 2.2 * r(), (r() - .5) * .16, (i, k, d) => { tom(e, .4 + .3 * d); pinta(i, k * .92); H[i] -= .8 * k; });
      } for (const [x, y] of [[36, 40], [98, 96]]) for (const [m, t] of [[11, .62], [7.5, .3]]) poli([[x - m, y], [x, y - m * .62], [x + m, y],
      [x, y + m * .8]], (i, k) => { tom(e, t); pinta(i, k); H[i] -= .5 * k; }); };
  P.betula_topo = () => aneis([250, 226, 180], [232, 228, 222], 133);
  P.arvore_lume = () => { casca([70, 106, 124], 135, { n: 5, luz: [190, 250, 255] }); veiosLuz([110, 255, 236], 136, .85); };
    P.lume_topo = () => { aneis([150, 226, 218], [72, 104, 120], 137); cada((i, u, v, x, y) => { const d = Math.hypot(x - 64, y - 64);
    E[i] = .5 * sv(26, 0, d); }); };
  // fios de luz subindo pela casca
  const veiosLuz = (c, s, e) => { const r = rngOf(s), p = lut([c, claro(c, .5, FRIA), [255, 255, 255]]), n = 14, h = S / n;
    for (let q = 0; q < 3; q++) { const X = onda((q + .3 + .4 * r()) * S / 3, 9, n, r);
    for (const [w, k] of [[3.4, .22], [1.1, 1]]) for (let j = 0; j < n;
    j++) risco(X[j], j * h, X[j + 1], (j + 1) * h, w, w, p, .3, .6, { k, e: e * k, luz: 0 });
    for (let j = 0; j < 3; j++) { const k = r() * n | 0, z = r() < .5 ? -1 : 1;
    curva(X[k], k * h, X[k] + z * 7, k * h - 4, X[k] + z * 9, k * h - 15, 1.1, .3, p, .3, .5, { e: e * .8, luz: 0 }); } } };
  P.palmeira = () => { const p = pal([196, 156, 114]); cada((i, u, v) => { const y = v * 6 + .16 * Math.sin(u * PI2) + .1 * vn(u, v, 8, 139),
    f = y - Math.floor(y), j = mod(Math.floor(y), 6); tom(p, .36 + .3 * f + .1 * (tab[j * 9 + 140] - .5) + .1 * (va(u, v, 24, 2, 141) - .5) - .34 * sv(.9, 1,
    f) + .16 * sv(.1, 0, f)); poe(i); H[i] = 3.4 * f * sv(1, .9, f); }); };
    P.palmeira_topo = () => { aneis([240, 206, 154], [190, 152, 112], 142, { passo: 30 }); const p = pal([196, 150, 104]), r = rngOf(3);
    for (let q = 0; q < 60; q++) { const a = r() * PI2, d = 50 * Math.sqrt(r());
    bola(64 + d * Math.cos(a), 64 + d * Math.sin(a), 1.5, 1.3, 0, p, .3, { v: -.2 }); } };
  P.tronco_umbral = () => { casca([68, 50, 86], 143, { n: 6, luz: [214, 170, 255] }); veiosLuz([170, 80, 240], 144, .3); };
    P.umbral_topo = () => aneis([128, 92, 164], [58, 44, 72], 145);
  P.talo_rubro = () => { const p = pal([232, 184, 172], { luz: [255, 236, 214] });
    cada((i, u, v) => { const x = u * 9 + .5 * Math.sin(v * PI2 + 1) + vn(u, v, 4, 146), f = x - Math.floor(x);
    tom(p, .34 + .32 * Math.sin(f * PI) + .1 * (va(u, v, 4, 5, 147) - .5)); poe(i); H[i] = 2.6 * Math.sin(f * PI); });
    pinceladas(18, PI / 2, .2, 14, 2, .1, 148); }; P.talo_topo = () => aneis([250, 216, 196], [226, 178, 168], 149, { passo: 11 });
  P.bambu = () => { const p = pal([146, 200, 88], { luz: [255, 255, 200] });
    cada((i, u, v, x, y) => { const m = (y + 32) % 64, k = clamp((x - 40) / 48, 0, 1),
    l = .4 + .42 * Math.sin(clamp(k * 1.05, 0, 1) * PI * .8 + .25) - .28 * k; tom(p, l + .06 * (va(u, v, 40, 1, 150) - .5)); poe(i); L[i] = .4;
    const d = Math.abs(m - 32); H[i] = 0; if (d < 4) { tom(p, l + (m < 32 ? .22 : -.3) * (1 - d / 4)); poe(i); H[i] = 1.8 * (1 - d / 4);
    } else if (m > 36 && m < 45) som(i, .2 * (1 - (m - 36) / 9)); }); };
    P.bambu_topo = () => { enche(pal([176, 214, 120]), .5, 4, .06, 151);
    elipse(64, 64, 23, 23, 0, (i, k, q) => { tom(pal([214, 232, 160]), .62 - .5 * sv(.7, 0, q)); pinta(i, k); });
    elipse(64, 64, 13, 13, 0, (i, k) => { cor([92, 112, 60]); pinta(i, k); }); };

  // ============================ copas ============================
  // espalha pontos num ramalhete redondo e irregular: cheio no meio, ralo e com buracos na borda. f(x, y, prof 0..1, direção para fora, r)
  const ramalhete = (n, s, f, o = {}) => {
    const r = rngOf(s), fase = r() * 6, R0 = o.raio || 57, m = o.margem || 8; let salto = Math.round(n * .618) | 1;
      const mdc = (a, b) => b ? mdc(b, a % b) : a; while (mdc(salto, n) > 1) salto += 2;
    for (let q = 0; q < n; q++) { const k = q / n, j = q * salto % n, g = (j + .5) / n, a = j * 2.39996 + fase + (r() - .5) * .5;
      if (g > .72 && r() < .2) { r(); continue; }
      const lob = 1 + .1 * Math.sin(a * 3 + fase) + .08 * Math.sin(a * 5 - fase * 2),
        sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4.6) + Math.pow(Math.abs(Math.sin(a)), 4.6), 1 / 4.6),
        d = R0 * lob * sq * (Math.sqrt(g) + (r() - .5) * .16) * (1.05 - .18 * k);
      const x = clamp(64 + Math.cos(a) * d, m, S - m), y = clamp(64 + Math.sin(a) * d, m, S - m); f(x, y, k, Math.atan2(y - 64, x - 64), r, q); }
  };
  // tom do ramalhete: mais claro nas folhas da frente; quase nada de cima para baixo, senão a copa vira uma pilha de faixas
  const luzCopa = (y, k) => .26 + .33 * k + .07 * (.5 - y / S);
  const graveto = (s, c) => { const p = pal(c), r = rngOf(s); for (let q = 0; q < 5; q++) { const a = q / 5 * PI2 + r(), l = 34 + 14 * r();
    curva(64, 74, 64 + l * .5 * Math.cos(a + .4), 74 + l * .5 * Math.sin(a + .4), 64 + l * Math.cos(a), 66 + l * Math.sin(a), 2.6, .8, p, .3, .45, { h: 1 });
    } };
  const copaFolhas = (c, p, s, o) => { recorte(c); graveto(s + 1, o.galho || [96, 70, 66]);
    ramalhete(o.n, s, (x, y, k, fora, r) => { const a = fora + (r() - .5) * 2.1 + (o.cai || 0) * Math.cos(fora), l = o.l * (.78 + .44 * r()),
    w = l * o.w * (.85 + .3 * r()); folha(clamp(x - Math.cos(a) * l * .5, 2, 126), clamp(y - Math.sin(a) * l * .5, 2, 126), a,
    l * clamp((1.16 - Math.max(Math.abs(x + Math.cos(a) * l * .5 - 64), Math.abs(y + Math.sin(a) * l * .5 - 64)) / 64) * 4, .45, 1), w, p,
    luzCopa(y, k) + .1 * (r() - .5), { cur: (r() - .5) * .4, p: o.p, nerv: o.nerv, h: k * 5, e: o.e ? o.e * (r() < .5 ? 1 : .3) * k : 0 }); }, o); };
  P.folha = () => copaFolhas([190, 200, 186], lut([[78, 112, 128], [130, 158, 152], [200, 208, 190], [240, 242, 208], [255, 255, 232]]), 161,
    { n: 190, l: 21, w: .34, p: .62, nerv: .1 });
  P.folha_betula = () => copaFolhas(C('folha_betula'), lut([[84, 124, 70], [134, 174, 72], [196, 220, 92], [236, 240, 130], [255, 255, 206]]), 163,
    { n: 250, l: 15, w: .38, p: .58 });
  P.folha_umbral = () => copaFolhas(C('folha_umbral'), lut([[40, 22, 80], [78, 38, 128], [128, 66, 178], [190, 104, 222], [255, 176, 250]]), 165,
    { n: 180, l: 25, w: .2, p: .6, nerv: .08, e: .18, cai: .5, galho: [58, 44, 72] });
  P.folha_lume = () => copaFolhas(C('folha_lume'), lut([[18, 92, 130], [32, 150, 168], [70, 220, 200], [150, 255, 222], [240, 255, 246]]), 167,
    { n: 180, l: 20, w: .36, p: .6, nerv: .1, e: .75, galho: [72, 104, 120] });
  // bordo: folha estrelada de cinco pontas
  const bordo = (x, y, a, l, p, t, h) => { for (const [g, k] of [[-2.05, .56], [2.05, .56], [-1.02, .84], [1.02, .84], [0, 1]]) folha(x, y, a + g, l * k,
    l * .2, p, t + (g < 0 ? .05 : -.03), { p: .62, h, nerv: .2 }); };
  const copaBordo = (c, p, s, n, l) => { recorte(c); graveto(s, [92, 62, 64]);
    ramalhete(n, s, (x, y, k, fora, r) => bordo(x, y, fora + (r() - .5) * 2, l * (.8 + .4 * r()), p, luzCopa(y, k) + .12 * (r() - .5), k * 5), { margem: 12 });
    };
  P.folha_rubra = () => copaBordo(C('folha_rubra'), lut([[96, 18, 52], [164, 34, 52], [226, 70, 54], [252, 130, 72], [255, 216, 140]]), 169, 110, 15);
  P.folha_dourada = () => copaBordo(C('folha_dourada'), lut([[150, 66, 40], [212, 112, 34], [250, 170, 48], [255, 212, 88], [255, 248, 190]]), 171, 110, 15);
  // pinho: ramos com agulhas dos dois lados
  const ramoPinho = (x, y, a, l, p, t, h, r, neve) => { const ca = Math.cos(a), sa = Math.sin(a), n = 9;
    risco(x, y, x + ca * l, y + sa * l, 1.6, .6, p, t - .16, t); for (let j = n - 1; j >= 0;
    j--) { const k = (j + .5) / n, X = x + ca * l * k, Y = y + sa * l * k, c = l * .42 * (1.1 - k * .55);
    for (const z of [-1, 1]) { const g = a + z * (.95 - .35 * k) + (r() - .5) * .2;
    risco(X, Y, X + Math.cos(g) * c, Y + Math.sin(g) * c, 1.9, .5, p, t - .06, t + .2 + (Math.sin(g) < 0 ? .08 : -.04), { h, luz: .05 });
    } } risco(x + ca * l * .8, y + sa * l * .8, x + ca * l * 1.2, y + sa * l * 1.2, 1.8, .5, p, t + .1, t + .3, { h });
    if (neve) for (let j = 0; j < 4; j++) { const k = .2 + j * .25; bola(x + ca * l * k, y + sa * l * k - 2, 5.6 - j * .7, 3.4, a, NEVE, .62 + t * .3,
    { v: .3, h: 2 }); } };
  const copaPinho = (c, p, s, neve) => { recorte(c); ramalhete(64, s, (x, y, k, fora, r) => ramoPinho(x - Math.cos(fora) * 11, y - Math.sin(fora) * 11,
    fora + (r() - .5) * 1.1, 19 * (.8 + .4 * r()), p, luzCopa(y, k), k * 4, r, neve && k > .35 && r() < .62), { margem: 13 }); };
  const PINHO = lut([[14, 52, 76], [26, 82, 92], [46, 118, 106], [96, 166, 124], [190, 226, 160]]);
  P.folha_pinho = () => copaPinho(C('folha_pinho'), PINHO, 173); P.folha_neve = () => copaPinho(C('folha_neve'),
    lut([[24, 66, 96], [54, 106, 126], [106, 158, 168], [176, 214, 220], [240, 250, 255]]), 175, 1);
  // flor de cerejeira: pétala com chanfro, miolo magenta, estames
  const sakura = (x, y, m, a, p, t, h, ach = 1, g = 0) => elipse(x, y, m, m * ach, g, (i, cv, q, dx, dy) => {
    const c = Math.cos(g), s = Math.sin(g), X = dx * c + dy * s, Y = (dy * c - dx * s) / ach, r = Math.sqrt(X * X + Y * Y) / m,
      an = (Math.atan2(Y, X) - a) / PI2 * 5, f = an - Math.floor(an) - .5, F = Math.abs(f) * 2, lim = 1 - .34 * Math.pow(F, 2.4) - .2 * Math.exp(-F * F * 46),
      d = (lim - r) * m; if (d <= -.5) return;
    if (r < .13) tom(p, .1); else { const petal = (Math.floor(an) + .5) / 5 * PI2 + a + g;
      tom(p, t + .34 * sv(.08, .8, r) - .1 - .17 * sv(.72, 1, F) * (1 - r * .3) - .07 * Math.sin(petal) + (d < 1.1 ? .1 : 0) + .05 * f);
      } pinta(i, d + .5 > 1 ? 1 : d + .5); H[i] = h + 1.5 * r;
    if (r > .18 && r < .42 && F < .3 && Math.abs(r - .32) < .1) { const e = Math.hypot((r - .33) * m, f * r * m * 1.2);
      if (e < .9) { cor([255, 226, 130]); pinta(i, .9); } } });
  const SAK = lut([[176, 58, 122], [226, 104, 160], [255, 162, 200], [255, 206, 226], [255, 246, 250]]);
  P.folha_cerejeira = () => { recorte([255, 178, 208]); const r = rngOf(177); graveto(178, [98, 58, 72]);
    ramalhete(104, 179, (x, y, k, fora, q) => { const t = luzCopa(y, k) + .08 * (q() - .5), m = 9.5 + 4.6 * q(), a = q() * 6, z = q();
      sakura(x, y, k < .35 ? m * 1.15 : m, a, SAK, k < .35 ? t - .05 : t, k * 6, .74 + .26 * z, fora); }, { margem: 10, raio: 56 });
    const v = lut([[120, 60, 66], [176, 96, 80], [226, 150, 104]]); for (let j = 0; j < 7; j++) { const a = r() * PI2, d = 34 + 12 * r();
      folha(64 + d * Math.cos(a), 64 + d * Math.sin(a), a + r() - .5, 12, 3, v, .6, { h: 5 }); }
    for (let j = 0; j < 12; j++) { const a = r() * PI2, d = 48 + 10 * r(), x = clamp(64 + d * Math.cos(a), 5, 123), y = clamp(64 + d * Math.sin(a), 5, 123);
      bola(x, y, 3.4, 2.4, r() * 3, SAK, .6, { v: .2 }); } };
  P.folha_astral = () => { recorte(C('folha_astral')); const p = lut([[88, 70, 180], [140, 112, 224], [196, 168, 255], [226, 210, 255], [255, 252, 255]]);
    copaFolhas(C('folha_astral'), p, 181, { n: 130, l: 20, w: .3, e: .16, galho: [146, 130, 200] });
    ramalhete(20, 183, (x, y, k, fora, r) => { const m = 8 + 4 * r(), a = r() * 2;
      for (let j = 0; j < 5; j++) folha(x, y, a + j / 5 * PI2, m, m * .32, p, .74 + .16 * k, { h: 7, e: .55, p: .8 });
      bola(x, y, 1.8, 1.8, 0, lut([[255, 226, 150], [255, 250, 220]]), .6, { e: .9 }); }, { margem: 13, raio: 48 }); };
  // palmeira: folhas compridas saindo do centro, com folíolos
  P.folha_palmeira = () => { const p = lut([[82, 116, 118], [136, 164, 146], [206, 212, 188], [242, 244, 208], [255, 255, 232]]), r = rngOf(185);
    recorte([200, 208, 186]); for (let q = 0; q < 13; q++) { const a = q * 2.4 + r() * .4, l = 50 + 10 * r(), t = .2 + .034 * q, X = 64 + Math.cos(a) * l,
    Y = clamp(64 + Math.sin(a) * l * .92 + 9, 6, 122), cx = 64 + Math.cos(a) * l * .5, cy = 64 + Math.sin(a) * l * .5 - 14;
    for (let j = 0; j < 15; j++) { const k = .1 + j / 15 * .9, u = 1 - k, x = u * u * 64 + 2 * u * k * cx + k * k * X,
      y = u * u * 62 + 2 * u * k * cy + k * k * Y, g = Math.atan2(2 * u * (cy - 62) + 2 * k * (Y - cy), 2 * u * (cx - 64) + 2 * k * (X - cx)),
      c = 19 * (1 - k * .66) * (.5 + 1.1 * Math.min(1, k * 2.4)); for (const z of [-1, 1]) folha(x, y, g + z * (.9 - .45 * k), c, 2.5, p,
      t + .1 * z * (Math.cos(g) > 0 ? -1 : 1) + .14 * k, { h: q * .4, nerv: 0, cur: z * -.12 });
      } curva(64, 62, cx, cy, X, Y, 1.7, .6, p, t + .16, t + .3, { h: q * .4 + 1 }); } };
  // chapéus de cogumelo gigantes
  P.chapeu_rubro = () => { const p = lut([[112, 10, 48], [168, 24, 56], [224, 48, 62], [250, 96, 84], [255, 190, 160]]), w = pal([255, 238, 224]);
    enche(p, .5, 3, .13, 187); pinceladas(26, .3, 1, 14, 3, .1, 188); L.fill(.34); const r = rngOf(189);
    for (const [x, y, m] of [[30, 28, 15], [92, 44, 11], [58, 88, 17], [112, 104, 9], [12, 82, 7], [74, 14, 6], [100, 76, 5], [28, 118, 8]]) {
    elipse(x + 1, y + 2.4, m + 2, m * .9 + 2, 0, (i, k) => som(i, .3 * k)); bola(x, y, m, m * .88, r(), w, .56, { v: .26, h: 3 }); } };
  P.chapeu_lume = () => { const p = lut([[20, 50, 150], [34, 104, 214], [70, 180, 250], [146, 226, 255], [238, 255, 255]]),
    w = lut([[120, 236, 255], [214, 255, 255], [255, 255, 255]]); cada((i, u, v) => { const n = deg(fb(u, v, 3, 191), 5); tom(p, .3 + .44 * n); poe(i);
    E[i] = .1 + .16 * n; H[i] = n * 2; }); L.fill(.4); for (const [x, y, m] of [[34, 34, 12], [92, 26, 8], [66, 78, 15], [108, 92, 10], [20, 100, 8],
    [118, 58, 5], [60, 118, 6], [8, 62, 5]]) { elipse(x, y, m * 1.7, m * 1.7, 0,
    (i, k, q) => { cor([120, 226, 255]); pinta(i, .4 * (1 - q)); E[i] = Math.max(E[i], .5 * (1 - q)); });
    bola(x, y, m, m * .9, 0, w, .5, { v: .3, h: 2.4, e: .85 }); } };

  // ============================ plantas em cruz (o chão fica em y = 128) ============================
  const HASTE = lut([[22, 74, 72], [40, 118, 74], [84, 168, 82], [156, 214, 104], [226, 246, 168]]);
  const PLANTA = lut([[70, 98, 112], [124, 150, 146], [198, 206, 186], [238, 242, 206], [255, 255, 232]]);   // neutra: recebe a cor do bioma
  // lâmina de capim em pé: nasce em (x, 128), chega a (x+dx, y)
  const lamina = (x, y, dx, w, p, t0, t1, o = {}) => curva(x, 129, x + dx * .15, y + (128 - y) * .42, x + dx, y, w, .5, p, t0, t1, { n: 8, luz: .13, ...o });
  // tufo de folhas na base das flores
  const tufoBase = (s, n, alt, p = HASTE) => { const r = rngOf(s); for (let q = 0; q < n; q++) { const x = 64 + (r() - .5) * 52, l = alt * (.6 + .6 * r());
    lamina(x, 128 - l, (x - 64) * .55 + (r() - .5) * 16, 3.2 + 1.4 * r(), p, .12, .4 + .3 * q / n); } };
  const haste = (x0, x, y, w = 1.7, p = HASTE) => curva(x0, 129, x0 + (x - x0) * .1, y + (128 - y) * .4, x, y, w, w * .7, p, .2, .55, { n: 8 });
  P.relva_alta = () => { recorte([200, 208, 188]); const r = rngOf(201), n = 30;
    for (let q = 0; q < n; q++) { const k = q / n, x = 14 + 100 * ((q * .618) % 1), l = (56 + 62 * r()) * (1 - .3 * k), z = (x - 64) * .35 + (r() - .5) * 34;
    lamina(x, 128 - l, z, 4.1 + 2 * r(), PLANTA, .04 + .1 * k, .5 + .36 * k);
    if (k < .4 && r() < .55) for (let j = 0; j < 5; j++) bola(x + z - j * z * .03, 128 - l + j * 4.4, 2.4, 3.4, .3, PLANTA, .74 - .04 * j, { v: .2 }); } };
  // samambaia: frondes arqueadas com folíolos que diminuem até a ponta
  P.samambaia = () => { recorte([192, 204, 180]); const r = rngOf(203);
    for (const [dx, y, t] of [[-56, 62, .2], [55, 58, .22], [-40, 26, .34], [44, 30, .36], [-8, 12, .44], [-54, 92, .5], [52, 94, .52], [18, 44, .6]]) {
    const X = 64 + dx, cx = 64 + dx * .28, cy = y - 16; for (let j = 0; j < 17;
    j++) { const k = .08 + j / 17 * .92, u = 1 - k, x = u * u * 64 + 2 * u * k * cx + k * k * X, yy = u * u * 126 + 2 * u * k * cy + k * k * y,
    g = Math.atan2(2 * u * (cy - 126) + 2 * k * (y - cy), 2 * u * (cx - 64) + 2 * k * (X - cx)), c = 19 * Math.sin(PI * Math.pow(1 - k, .62)) * .8 + 3;
    for (const z of [-1, 1]) folha(x, yy, g + z * (1.12 - .3 * k), c, 2.9, PLANTA, t + .12 * k - .05 * z * Math.sign(dx || 1), { nerv: 0, p: .6 });
    } curva(64, 127, cx, cy, X, y, 1.7, .5, PLANTA, t, t + .3); } };
  // campânula: sinos pendurados
  const sino = (x, y, m, p, t) => { const h = m * 1.5; caixa(x - m * 1.2, y - 1, x + m * 1.2, y + h + 4,
    (i, X, Y) => { const k = (Y - y) / h, w = m * (.34 + .5 * Math.sqrt(Math.max(0, k)) + .3 * k * k * k), dx = (X - x) / w,
    lim = 1 + .14 * Math.cos(dx * PI * 2.5), d = Math.min((1 - Math.abs(dx)) * w, (lim - k) * h, (k + .02) * h); if (d < -.5) return;
    tom(p, t + .24 * (.4 - k) - .16 * dx + (k > lim - .16 ? .26 : 0) - .1 * Math.pow(Math.abs(Math.sin(dx * PI * 1.5)), 6)); pinta(i, d + .5); }); };
  P.flor_azul = () => { const p = lut([[38, 40, 150], [58, 82, 214], [92, 136, 255], [160, 196, 255], [240, 248, 255]]); recorte([92, 136, 220]);
    tufoBase(205, 9, 40); for (const [x0, x, y, z] of [[58, 34, 34, -1], [66, 70, 14, 1], [72, 98, 42, 1], [62, 54, 58, -1]]) { haste(x0, x, y);
    for (let j = 0; j < 3; j++) { const X = x + z * (4 + j * 1) - (x - x0) * j * .2, Y = y + j * 15 + 2, q = z * (j & 1 ? -1 : 1);
    curva(X - z * 3, Y, X + q * 6, Y - 5, X + q * 9, Y + 2, 1.1, .8, HASTE, .5); sino(X + q * 9, Y + 2, 9.4 - j * .4, p, .5); } } };
  P.flor_amarela = () => { const p = lut([[196, 92, 16], [240, 150, 20], [255, 208, 48], [255, 236, 118], [255, 252, 214]]),
    m = lut([[74, 36, 34], [128, 68, 40], [190, 116, 56]]); recorte([236, 200, 70]); tufoBase(207, 8, 34);
    for (const [x0, x, y, t] of [[58, 34, 54, 15], [70, 97, 66, 13], [65, 68, 30, 20]]) { haste(x0, x, y, 2.4);
      folha(x0 + (x - x0) * .3, 128 - (128 - y) * .45, x < 64 ? -2.5 : -.6, 20, 6, HASTE, .5);
      for (const [n, l, tt] of [[13, 1, .42], [13, .86, .62]]) for (let j = 0; j < n;
      j++) folha(x, y, (j + (l < 1 ? .5 : 0)) / n * PI2, t * l, t * .19, p, tt, { nerv: 0, p: .8 });
      elipse(x, y, t * .42, t * .42, 0, (i, k, q, dx, dy) => { tom(m, .5 - .4 * dy / t - .3 * sv(.6, 1,
      q) + .3 * ((Math.floor(dx * .9) + Math.floor(dy * .9)) & 1)); pinta(i, k); }); } };
  P.flor_vermelha = () => { const p = lut([[120, 8, 44], [186, 24, 48], [240, 60, 66], [255, 124, 100], [255, 214, 184]]); recorte([226, 70, 70]);
    tufoBase(209, 10, 38);
    for (const [x0, x, y, m] of [[57, 32, 44, 17], [70, 96, 56, 15], [65, 66, 22, 21]]) { haste(x0, x, y);
      elipse(x, y - m * .16, m, m * .72, 0, (i, k, q, dx, dy) => { tom(p, .34 - .25 * dy / m); pinta(i, k); });
      for (const z of [-1, 1]) elipse(x + z * m * .44, y + m * .06, m * .66, m * .66, z * .3,
      (i, k, q, dx, dy) => { tom(p, .54 - .3 * dy / m + .12 * sv(.75, 1, q)); pinta(i, k); });
      elipse(x, y + m * .26, m * .62, m * .5, 0, (i, k, q, dx, dy) => { tom(p, .66 - .3 * dy / m + .14 * sv(.7, 1, q)); pinta(i, k); }); cor([52, 24, 50]);
      elipse(x, y - m * .2, m * .27, m * .2, 0, (i, k) => pinta(i, k)); cor([190, 214, 96]); elipse(x, y - m * .24, m * .12, m * .1, 0, (i, k) => pinta(i, k));
      }
    haste(50, 46, 74, 1.3); bola(46, 72, 4.6, 6.6, .2, HASTE, .5); };
  P.flor_branca = () => { const p = lut([[150, 160, 214], [206, 214, 244], [246, 248, 255], [255, 255, 255], [255, 255, 255]]),
    m = lut([[214, 120, 20], [255, 190, 40], [255, 238, 130]]); recorte([230, 236, 236]); tufoBase(211, 10, 34);
    for (const [x0, x, y, t] of [[54, 24, 58, 12], [60, 44, 26, 15], [68, 80, 16, 14], [72, 104, 48, 13], [66, 68, 54, 16]]) { haste(x0, x, y);
    for (let j = 0; j < 11; j++) { const a = j / 11 * PI2 + x; folha(x, y, a, t, t * .22, p, .52 - .1 * Math.sin(a), { nerv: 0, p: 1.1 });
    } bola(x, y, t * .33, t * .3, 0, m, .5); } };
  P.lavanda = () => { const p = lut([[70, 46, 150], [112, 80, 206], [166, 128, 244], [212, 184, 255], [250, 240, 255]]); recorte([160, 130, 220]);
    const r = rngOf(213); tufoBase(214, 12, 46, lut([[40, 92, 96], [82, 138, 112], [134, 184, 136], [190, 222, 168], [236, 250, 214]]));
    for (let q = 0; q < 9; q++) { const x0 = 52 + 24 * r(), x = 14 + q * 12.4 + 4 * r(), y = 12 + 26 * Math.abs(q - 4) / 4 + 16 * r();
    haste(x0, x, y + 6, 1.3); for (let j = 8; j >= 0; j--) { const k = j / 9, X = x + (x0 - x) * k * .2, Y = y + j * 5;
    for (const z of [-1, 1, 0]) bola(X + z * (1.4 + 2.6 * Math.sin(PI * (.2 + .7 * k))), Y + Math.abs(z) * 1.6, 3.1, 3.5, z * .5, p,
    .5 + .14 * r() - .1 * z + .1 * (1 - k), { v: .24 }); } } };
  P.lirio_lua = () => { const p = lut([[74, 104, 206], [130, 170, 244], [198, 224, 255], [236, 246, 255], [255, 255, 255]]); recorte([190, 214, 250]);
    tufoBase(215, 8, 50, lut([[20, 62, 92], [32, 104, 118], [70, 160, 150], [140, 214, 190], [220, 250, 232]]));
    for (const [x0, x, y, m, g] of [[58, 32, 52, 24, -.5], [70, 98, 62, 21, .5], [65, 66, 34, 31, 0]]) { haste(x0, x, y + 5, 2.1);
      for (const [a, l, t] of [[-2.75, .8, .3], [-.4, .8, .3], [-1.57, .9, .4], [-2.3, 1, .54], [-.84, 1, .54], [2.9, .66, .62], [.24, .66, .62]]) folha(x,
      y + 6, a + g * .5, m * l, m * .24, p, t - .14, { cur: Math.cos(a) * .3, p: .8, nerv: .12, e: .22 });
      for (const z of [-.4, 0, .4]) { const a = -1.57 + z + g * .5; curva(x, y + 4, x + Math.cos(a) * m * .3, y - m * .2, x + Math.cos(a) * m * .62,
      y + 4 + Math.sin(a) * m * .62, .9, .7, p, .9, .9, { e: .6 }); bola(x + Math.cos(a) * m * .62, y + 4 + Math.sin(a) * m * .62, 2, 1.6, a,
      lut([[255, 206, 90], [255, 244, 180]]), .6, { e: .8 }); } } };
  // cogumelo: chapéu em cúpula com manchas
  const cogu = (x, y, w, h, p, haste2, o = {}) => { const b = o.base ?? 129;
    risco(x + (o.dx || 0), b, x, y, w * .2, w * .15, haste2, .4, .62, { luz: .2, e: o.eh });
    elipse(x, y + 1, w * .62, h * .2, 0, (i, k) => { tom(haste2, .2); pinta(i, k); if (o.e) E[i] = o.e; });
    caixa(x - w, y - h, x + w, y + 3, (i, X, Y) => { const dx = (X - x) / w, k = (y + 2 - Y) / h,
    top = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(dx), 2.3))), d = Math.min((top - k) * h, (k + .06 * (1 - dx * dx) + .02) * h * 1.6,
    (1 - Math.abs(dx)) * w * 2); if (d < -.5) return; tom(p, .3 + .44 * k - .18 * dx - (k < .12 ? .12 : 0)); const c = Math.min(1, d + .5); pinta(i, c);
    if (o.e) E[i] = Math.max(E[i], o.e * c * (.5 + .5 * k)); }); for (const [px, py, m] of o.pintas || [[-.45, .4, .15], [.1, .68, .2], [.52, .36, .13],
    [-.08, .24, .11]]) { cor(o.cp || [255, 250, 240]); elipse(x + px * w, y - py * h, m * w, m * w * .74, px * .6,
    (i, k) => { pinta(i, k * .96); if (o.e) E[i] = .9 * k; }); } };
  const CREME = lut([[150, 116, 128], [206, 178, 170], [246, 230, 208], [255, 248, 232], [255, 255, 250]]);
  P.cogumelo = () => { const p = lut([[120, 14, 44], [184, 34, 48], [232, 66, 60], [255, 124, 90], [255, 206, 170]]); recorte([224, 90, 80]);
    tufoBase(217, 6, 22); cogu(30, 92, 19, 21, p, CREME, { dx: 4 }); cogu(100, 86, 17, 19, p, CREME, { dx: -3 }); cogu(64, 56, 34, 38, p, CREME); };
  P.cogumelo_lume = () => { const p = lut([[18, 70, 150], [28, 140, 190], [76, 226, 216], [170, 255, 236], [250, 255, 255]]),
    h = lut([[60, 110, 170], [120, 190, 214], [200, 246, 246], [240, 255, 255], [255, 255, 255]]), o = { e: .6, eh: .25, cp: [236, 255, 250] };
    recorte([90, 220, 214]); tufoBase(219, 6, 20, lut([[16, 62, 92], [26, 104, 118], [60, 160, 150], [120, 214, 190], [200, 250, 232]]));
    cogu(26, 82, 16, 22, p, h, { ...o, dx: 6 }); cogu(104, 74, 18, 24, p, h, { ...o, dx: -5 }); cogu(84, 104, 12, 14, p, h, o);
    cogu(60, 40, 26, 36, p, h, { ...o, dx: 3 }); };
  P.junco = () => { const p = lut([[54, 92, 66], [98, 140, 72], [150, 186, 90], [204, 220, 128], [246, 246, 190]]),
    m = lut([[74, 38, 36], [122, 68, 46], [170, 108, 68], [220, 164, 108]]), r = rngOf(221); recorte([150, 176, 96]);
    for (let q = 0; q < 17; q++) { const x = 20 + 88 * ((q * .618) % 1);
    lamina(x, 18 + 60 * r(), (x - 64) * .3 + (r() - .5) * 22, 3 + 1.4 * r(), p, .14, .5 + .3 * q / 17);
    } for (const [x0, x, y] of [[50, 40, 14], [66, 70, 4], [78, 94, 24]]) { haste(x0, x, y, 1.5, p);
    caixa(x - 5, y + 4, x + 5, y + 36, (i, X, Y) => { const d = 4.4 - seg(X, Y, x + (x0 - x) * .02, y + 11, x + (x0 - x) * .12, y + 29);
    if (d > -.5) { tom(m, .6 - .1 * (X - x) + .1 * tab[(X * 7 | 0) + (Y * 3 | 0) * 41 & 65535]); pinta(i, d + .5); } }); } };
  // galhos em ramificação; ponta(x, y, a, r) enfeita o fim
  const galhos = (x, y, a, l, w, n, p, r, o = {}) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
    risco(x, y, X, Y, w, w * .72, p, .3 + (o.n0 - n) * .06, .36 + (o.n0 - n) * .06, { luz: .2, e: o.e });
    if (n <= 0) { if (o.ponta) o.ponta(X, Y, a, r); return; } const q = r() < .3 && n < o.n0 ? 3 : 2;
    for (let j = 0; j < q; j++) galhos(X, Y, a + (j - (q - 1) / 2) * (o.ab || .8) + (r() - .5) * .4, l * (o.enc || .74) * (.85 + .3 * r()), w * .7, n - 1, p,
    r, o); };
  P.arbusto_seco = () => { const p = lut([[74, 44, 50], [122, 80, 62], [176, 128, 86], [222, 180, 124], [255, 232, 186]]),
    f = lut([[150, 90, 40], [206, 140, 60], [240, 190, 100]]); recorte([170, 126, 86]); const r = rngOf(226);
    for (const a of [-2.35, -1.95, -1.5, -1.12, -.75]) galhos(64 + (a + 1.57) * 7, 129, a, 25, 2.7, 4, p, r,
    { n0: 4, ab: .74, enc: .74, ponta: (x, y, b, q) => { if (q() < .3) folha(x, y, b + q() - .5, 9, 2.6, f, .5); } }); };
  P.broto_umbral = () => { const p = lut([[48, 20, 90], [92, 36, 146], [158, 66, 218], [214, 132, 255], [255, 226, 255]]); recorte([150, 80, 210]);
    tufoBase(225, 8, 34, p); for (const [x, y, m, z] of [[64, 34, 17, 1], [32, 66, 12, -1], [98, 72, 11, 1]]) {
    curva(64 + (x - 64) * .2, 129, x - z * 6, y + 46, x - z * m, y + 4, 3.8, 2.8, p, .26, .5, { n: 9, luz: .2 }); let X = x - z * m, Y = y + 4;
    for (let j = 1; j < 26; j++) { const a = PI - .2 + j * .33, q = m * (1 - j / 28), nx = x + z * Math.cos(a) * q, ny = y + Math.sin(a) * q;
    risco(X, Y, nx, ny, 2.9 - j * .06, 2.8 - j * .06, p, .48 + j * .012, .5 + j * .012, { luz: .2 }); X = nx; Y = ny;
    } for (const [k, w] of [[.4, 6.5], [1, 3.4]]) elipse(x, y, w, w, 0,
    (i, c, q) => { cor([255, 190, 255]); pinta(i, c * k * (1 - .4 * q)); E[i] = Math.max(E[i], .95 * c * (1 - q * .5)); }); } };
  P.coral_rosa = () => { const p = lut([[150, 30, 104], [214, 66, 138], [255, 118, 172], [255, 176, 204], [255, 238, 240]]); recorte([255, 124, 174]);
    const r = rngOf(227); for (const [x, a] of [[56, -2.1], [64, -1.57], [72, -1.05]]) galhos(x, 129, a, 29, 6.6, 4, p, r,
    { n0: 4, ab: .82, enc: .74, e: .12, ponta: (X, Y) => { bola(X, Y, 3.4, 3.4, 0, p, .88, { e: .4 }); } }); };
  P.coral_azul = () => { const p = lut([[30, 44, 150], [50, 92, 214], [92, 152, 255], [156, 206, 255], [236, 250, 255]]); recorte([92, 150, 250]);
    const r = rngOf(229); for (let q = 0; q < 13; q++) { const x = 16 + 96 * ((q * .618 + .2) % 1),
    h = (40 + 66 * r()) * (1 - .3 * q / 13) * (1 - Math.abs(x - 64) / 130), w = 6.5 + 3 * r(), X = 64 + (x - 64) * 1.05, Y = 128 - h;
    curva(64 + (x - 64) * .5, 130, x, 128 - h * .3, X, Y, w * .7, w, p, .18 + .02 * q, .5 + .016 * q, { n: 6, luz: .26 });
    elipse(X, Y - 1, w, w * .5, 0, (i, k, d) => { tom(p, d > .62 ? .94 : .1); pinta(i, k); E[i] = d > .62 ? .5 * k : 0; }); } };
  P.alga = () => { const p = lut([[14, 74, 84], [28, 118, 98], [58, 168, 110], [132, 214, 134], [220, 250, 190]]); recorte([60, 160, 110]);
    const r = rngOf(231); for (let q = 0; q < 10; q++) { const x = 18 + 92 * ((q * .618) % 1), h = 70 + 54 * r(), f = r() * 6, w = 5 + 2.6 * r(),
    t = .22 + .03 * q; caixa(x - 18, 128 - h, x + 18, 128, (i, X, Y) => { const k = clamp((128 - Y) / h, 0, 1), cx = x + 9 * Math.sin(k * 7 + f) * k,
    lw = w * (.55 + .45 * Math.sin(k * 16 + f)) * Math.pow(1 - k, .4) + .6, d = lw - Math.abs(X - cx); if (d < -.5) return;
    tom(p, t + .34 * k + .16 * Math.sin(k * 7 + f + 1.2) + (Math.abs(X - cx) < .8 ? .2 : 0)); pinta(i, d + .5); }); } };
  P.trigo = () => { const p = lut([[168, 100, 40], [214, 150, 52], [250, 204, 88], [255, 230, 140], [255, 250, 216]]),
    g = lut([[140, 128, 60], [190, 172, 70], [230, 206, 100], [250, 232, 150]]); recorte([244, 200, 96]); const r = rngOf(233);
    for (let q = 0; q < 12; q++) { const x = 12 + 104 * ((q * .618 + .1) % 1); lamina(x, 60 + 30 * r(), (r() - .5) * 40, 2.6, g, .1, .6); } for (let q = 0;
    q < 10; q++) { const x = 10 + 108 * ((q * .618 + .3) % 1), y = 14 + 26 * r() * (1 + q % 2), z = (r() - .5) * 18;
    curva(x, 129, x, 80, x + z, y + 22, 1.4, 1.1, g, .24, .7); for (let j = 5; j >= 0; j--) { const X = x + z + z * (5 - j) * .05, Y = y + j * 5.4;
    for (const s of [-1, 1]) { risco(X, Y, X + s * 7, Y - 15, .6, .3, p, .7, .9);
    bola(X + s * 2.6, Y, 2.8, 4.4, s * .42, p, .5 + .02 * q - .06 * s, { v: .3 }); } } bola(x + z + z * .3, y - 4, 2.4, 4.4, 0, p, .7); } };
  // lírio-aranha: pétalas finas enroladas para trás e estames compridos em arco
  P.flor_rubra = () => { const p = lut([[110, 6, 44], [182, 18, 52], [242, 44, 62], [255, 110, 92], [255, 208, 180]]); recorte([236, 50, 66]);
    tufoBase(235, 5, 24, lut([[16, 62, 66], [30, 98, 74], [66, 146, 84], [130, 196, 110], [214, 240, 170]]));
    for (const [x0, x, y, m] of [[56, 34, 66, 23], [72, 97, 72, 21], [64, 65, 38, 32]]) { haste(x0, x, y, 2);
      for (let j = 0; j < 9; j++) { const a = -PI + (j + .5) / 9 * PI * 1.0, c = Math.cos(a), s = Math.sin(a), X = x + c * m * 1.12, Y = y + s * m * .72 - 4;
      curva(x, y, x + c * m * .5, y + s * m * 1.1 - 3, X, Y + m * .1, .8, .6, p, .6, .92, { n: 8 });
      bola(X, Y + m * .1, 1.7, 1.7, 0, lut([[255, 190, 80], [255, 236, 170]]), .5); } for (let j = 0; j < 8;
      j++) { const a = -PI * 1.08 + (j + .5) / 8 * PI * 1.16, c = Math.cos(a), s = Math.sin(a);
      curva(x, y, x + c * m * .62, y + s * m * .7 - 5, x + c * m * .8, y + s * m * .32 + 1, 3, 1.1, p, .34 + .02 * j, .66, { n: 7, luz: .22 }); } } };
  P.espinhos = () => { const p = lut([[34, 22, 44], [62, 40, 64], [98, 66, 90], [150, 108, 128], [220, 186, 196]]); recorte([92, 64, 86]);
    const r = rngOf(237); for (const [x0, y0, x1, y1, x2, y2, w] of [[8, 128, 20, 40, 74, 58, 4.6], [120, 128, 116, 30, 50, 34, 4.6],
    [40, 129, 60, 70, 118, 78, 4], [92, 129, 70, 60, 12, 76, 4], [60, 129, 52, 60, 84, 14, 3.6]]) {
    curva(x0, y0, x1, y1, x2, y2, w, 1.4, p, .3, .55, { n: 12, luz: .24 });
    for (let j = 1; j < 8; j++) { const k = j / 8, u = 1 - k, x = u * u * x0 + 2 * u * k * x1 + k * k * x2, y = u * u * y0 + 2 * u * k * y1 + k * k * y2,
    g = Math.atan2(2 * u * (y1 - y0) + 2 * k * (y2 - y1), 2 * u * (x1 - x0) + 2 * k * (x2 - x1)) + (j & 1 ? 1.2 : -1.2);
    risco(x, y, x + Math.cos(g) * 11, y + Math.sin(g) * 11, 2.7, .3, p, .5, .98); } } };
  P.teia = () => { const p = lut([[196, 200, 226], [232, 234, 248], [255, 255, 255]]); recorte([226, 228, 242]); const n = 10, an = [], r = rngOf(239);
    for (let j = 0; j < n; j++) an.push((j + .3 * r()) / n * PI2); const raio = a => Math.min(90, 63 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
    for (const a of an) risco(64, 60, 64 + Math.cos(a) * raio(a), 60 + Math.sin(a) * raio(a), 1.1, 1.3, p, .6);
    for (let c = 1; c < 7; c++) for (let j = 0; j < n; j++) { const a = an[j], b = an[(j + 1) % n], d = 9 * c + 1.5 * r(), e = 9 * c + 1.5 * r(),
    x0 = 64 + Math.cos(a) * d, y0 = 60 + Math.sin(a) * d, x1 = 64 + Math.cos(b) * e, y1 = 60 + Math.sin(b) * e;
    curva(x0, y0, (x0 + x1) / 2 * .92 + 64 * .08, (y0 + y1) / 2 * .92 + 60 * .08, x1, y1, .95, .95, p, .5, .5, { n: 4 }); } for (let j = 0; j < 7;
    j++) estrela(20 + 88 * r(), 16 + 88 * r(), 4, 1); };

  // ============================ cacto, ninfeia e coisas no chão ============================
  P.cacto = () => { const p = pal([88, 166, 98]); cada((i, u, v, x, y) => { const f = ((x + 6.4) / 12.8) % 1, l = Math.sin(f * PI);
    tom(p, .2 + .46 * l - .14 * (f - .5) + .08 * (vn(u, v, 6, 241) - .5)); poe(i); H[i] = 3.4 * l; }); const w = pal([255, 246, 214]);
    for (let c = 0; c < 10; c++) for (let j = 0; j < 6; j++) { const x = c * 12.8, y = (j + (c & 1 ? .5 : 0)) * 21.33;
    for (const [dx, dy] of [[-4, -3], [4, -3], [0, -5.4], [-3, 3], [3, 3]]) risco(x, y, x + dx, y + dy, .9, .3, w, .6, .8); bola(x, y, 1.6, 1.4, 0, w, .4);
    } };
  P.cacto_topo = () => { const p = pal([98, 176, 104]); cada((i, u, v, x, y) => { const dx = x - 64, dy = y - 64, d = Math.hypot(dx, dy),
    l = .5 + .5 * Math.cos(Math.atan2(dy, dx) * 12); tom(p, .4 + .26 * l * sv(0, 30, d) - .2 * sv(26, 58, d)); poe(i); H[i] = l * 3 * sv(0, 30, d); });
    const w = pal([255, 246, 214]); for (let j = 0; j < 12; j++) { const a = j / 12 * PI2;
    for (const d of [18, 34]) bola(64 + d * Math.cos(a), 64 + d * Math.sin(a), 2, 2, 0, w, .6);
    } sakura(64, 64, 12, .3, lut([[190, 40, 100], [240, 90, 140], [255, 150, 180], [255, 206, 210], [255, 250, 240]]), .5, 4); };
  P.ninfeia = () => { const p = pal([82, 176, 102]); recorte([82, 176, 102]);
    const folhaN = (x, y, m, a, t) => elipse(x, y, m, m * .94, 0, (i, k, q, dx, dy) => { const g = Math.atan2(dy, dx) - a,
    h = Math.atan2(Math.sin(g), Math.cos(g)); if (Math.abs(h) < .2 && q > .1) return; const f = Math.abs(Math.sin(h * 5.5));
    tom(p, t + .16 * f - .12 * dy / m - .1 * sv(.2, 0, q) + (q > .9 ? .2 : 0) - (f < .16 ? .1 : 0)); pinta(i, k); }); folhaN(50, 74, 47, -.9, .46);
    folhaN(102, 28, 23, 2.4, .56); folhaN(106, 98, 17, .6, .4); const f = lut([[196, 60, 130], [240, 120, 176], [255, 180, 212], [255, 222, 234],
    [255, 252, 252]]); for (const [n, l, t] of [[10, 25, .3], [8, 20, .55], [6, 13, .8]]) for (let j = 0; j < n;
    j++) folha(74, 62, j / n * PI2 + l, l, l * .27, f, t, { p: .9, nerv: .06 });
    bola(74, 62, 5, 5, 0, lut([[240, 160, 40], [255, 214, 90], [255, 248, 190]]), .6); };
  P.petalas = () => { recorte([255, 186, 212]); const r = rngOf(243); for (let q = 0; q < 46;
    q++) { const x = 6 + 116 * r(), y = 6 + 116 * r(), a = r() * PI2, m = 5 + 3.4 * r();
    elipse(x, y, m, m * .62, a, (i, k, d, dx, dy) => { const X = (dx * Math.cos(a) + dy * Math.sin(a)) / m;
    if (X > .8 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < 1.4) return; tom(SAK, .56 + .16 * X - .1 * dy / m + .14 * ((q % 3) - 1) * .6); pinta(i, k);
    }); } for (const [x, y, m] of [[34, 40, 13], [90, 84, 14], [96, 28, 11]]) sakura(x, y, m, r() * 6, SAK, .5, 1); };
  P.folhas_caidas = () => { recorte(C('folhas_caidas')); const r = rngOf(245),
    ps = [lut([[132, 34, 44], [196, 62, 46], [238, 104, 56], [255, 168, 96], [255, 230, 170]]),
    lut([[158, 80, 36], [220, 128, 40], [252, 178, 60], [255, 220, 120], [255, 248, 200]]),
    lut([[110, 60, 50], [166, 96, 60], [212, 140, 84], [240, 190, 130], [255, 232, 190]])];
    for (let q = 0; q < 24; q++) bordo(14 + 100 * ((q * .7549 + .1) % 1), 14 + 100 * ((q * .5698 + .3) % 1), r() * PI2, 11 + 4 * r(), ps[q % 3],
    .42 + .2 * r(), 1); };

  // ============================ veios de minério e cristais ============================
  // gema lapidada: facetas com tom pela direção, mesa clara no meio e fio de luz nas arestas
  const gema = (x, y, rx, ry, a, n, p, o = {}) => {
    const V = []; for (let j = 0; j < n; j++) { const g = a + j / n * PI2; V.push([x + Math.cos(g) * rx, y + Math.sin(g) * ry]); }
    elipse(x + 1, y + 1.6, rx + 2.2, ry + 2.2, 0, (i, k) => som(i, .5 * k)); const st = PI2 / n;
    poli(V, (i, k, d, X, Y) => { const g = Math.atan2((Y - y) / ry, (X - x) / rx) - a, j = Math.floor(mod(g, PI2) / st), f = mod(g, PI2) / st - j,
      m = a + (j + .5) * st, q = Math.hypot((X - x) / rx, (Y - y) / ry); let t = .46 - .3 * (Math.cos(m) * .42 + Math.sin(m) * .9);
      if (q < .46) t = .7 + .12 * (x - X + y - Y) / (rx + ry); else if (Math.min(f, 1 - f) * q * rx * st < .6) t += .2;
      if (d < 1) t += Math.sin(m) < 0 ? .22 : -.12; tom(p, t); pinta(i, k); H[i] = 3 + Math.min(3, d); L[i] += ((o.g ?? .7) - L[i]) * k;
      if (o.e) E[i] = o.e * k * (.45 + .55 * t); });
    estrela(x - rx * .3, y - ry * .36, Math.min(rx, ry) * .62, .95, [255, 255, 255], (o.e || 0) * 1.1);
  };
  const JAZ = [[30, 30], [92, 40], [58, 78], [106, 98], [22, 104]];
  const veioG = (p, s, o = {}) => () => { base('rocha'); const r = rngOf(s);
    for (const [x, y] of JAZ) { const n = 2 + (r() * 2.4 | 0); if (o.e) elipse(x, y, 25, 22, 0,
    (i, k, q) => { tom(p, .55); pinta(i, .4 * (1 - q)); E[i] = Math.max(E[i], .26 * o.e * (1 - q)); });
    for (let j = 0; j < n; j++) { const a = j / n * PI2 + r() * 2, d = j ? 11 + 3 * r() : 3, m = (j ? 5.4 : 9) + 2.4 * r();
    if (o.pepita) { const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * .8; elipse(X + 1, Y + 1.8, m + 1.8, m * .8 + 1.8, 0, (i, k) => som(i, .5 * k));
    bola(X, Y, m, m * .78, r() * 2, p, .5, { v: .36, h: 3.4, g: o.g ?? .75 }); bola(X - m * .28, Y - m * .3, m * .34, m * .2, -.5, p, .96, { v: 0 });
    } else gema(x + Math.cos(a) * d, y + Math.sin(a) * d * .8, m * .8, m * (1.05 + .3 * r()), r() * 2, 6, p, o); } } };
  P.veio_carvao = veioG(lut([[14, 14, 28], [34, 34, 52], [62, 62, 84], [112, 114, 146], [190, 196, 226]]), 301, { g: .5 });
  P.veio_cobre = veioG(lut([[106, 40, 44], [170, 76, 58], [232, 132, 84], [255, 186, 128], [255, 236, 200]]), 303, { pepita: 1 });
  P.veio_ferro = veioG(lut([[92, 62, 78], [150, 104, 108], [212, 168, 156], [240, 212, 200], [255, 246, 240]]), 305, { pepita: 1, g: .55 });
  P.veio_prata = veioG(lut([[84, 98, 140], [146, 162, 196], [214, 226, 244], [242, 248, 255], [255, 255, 255]]), 307, { pepita: 1 });
  P.veio_ouro = veioG(lut([[150, 78, 24], [214, 140, 32], [255, 206, 74], [255, 236, 138], [255, 254, 220]]), 309, { pepita: 1, g: .85 });
  P.veio_mitril = veioG(lut([[20, 88, 140], [44, 158, 196], [116, 222, 242], [190, 248, 255], [250, 255, 255]]), 311, { e: .55 });
  P.veio_eter = veioG(lut([[62, 26, 140], [118, 62, 208], [188, 124, 255], [226, 184, 255], [255, 244, 255]]), 313, { e: .75 });
  P.veio_rubi = veioG(lut([[120, 8, 30], [196, 28, 40], [255, 76, 70], [255, 150, 110], [255, 232, 190]]), 315, { e: .7 });
  // cristal: feixe de prismas em pé, com planos de luz e arestas brancas
  const cristal = (cs, s, e) => () => { const p = lut(cs); cada((i, u, v) => { celula(u, v, 5, 2, s, .7);
    const a = CL[cox] / 13, div = (CL[cie] - .5) * .7 + CL[coy] * .006 * (CL[cid] - .5),
    t0 = .46 + (CL[cid] - .5) * .4 + .24 * (.5 - sv(div - .07, div + .07, a)) - .12 * CL[coy] / 32, k = 1 - sv(0, 1.9, CL[cb]),
    ar = 1 - sv(0, .06, Math.abs(a - div)); tom(p, t0 + .34 * k * (CL[cnx] * .5 + CL[cny] < 0 ? 1 : .35) + .14 * ar); poe(i);
    H[i] = sv(0, 4, CL[cb]) * 2.2 - Math.abs(a - div) * 3; L[i] = .85; E[i] = e * clamp(t0 * 1.1, .12, 1); }); const r = rngOf(s);
    for (let q = 0; q < 6; q++) { const x = r() * S, y = r() * S; risco(x, y, x + 9 * r() + 5, y - 22 - 14 * r(), .4, 2, p, .95, .98, { k: .45 });
    } for (const [x, y, m] of [[36, 40, 11], [96, 84, 14], [84, 20, 7]]) estrela(x, y, m, 1, [255, 255, 255], e * 1.2); };
  P.cristal_azul = cristal([[18, 48, 150], [40, 104, 222], [92, 176, 255], [164, 222, 255], [250, 255, 255]], 321, .5);
  P.cristal_rosa = cristal([[142, 40, 120], [214, 84, 170], [255, 148, 208], [255, 202, 230], [255, 252, 255]], 323, .5);
  P.cristal_verde = cristal([[12, 96, 92], [34, 168, 122], [112, 236, 164], [188, 255, 206], [250, 255, 246]], 325, .5);
  P.cristal_roxo = cristal([[52, 20, 140], [104, 54, 212], [174, 108, 255], [214, 170, 255], [252, 246, 255]], 327, .5);
  P.luz_cristal = cristal([[70, 120, 226], [124, 184, 250], [190, 226, 255], [232, 246, 255], [255, 255, 255]], 329, .8);

  // ============================ madeira de obra ============================
  // tábua: veio em curvas de nível finas, quina clara em cima e escura embaixo; vert = em pé
  const tabuaDe = (x0, y0, x1, y1, p, s, o = {}) => { const vert = o.vert, t0 = o.t ?? .5, w = o.w ?? 3;
    ret(x0, y0, x1, y1, o.r ?? 2, (i, k, d, nx, ny, X, Y) => {
    const u = X / S, v = Y / S, n = vert ? va(v, u, 2, 9, s) : va(u, v, 2, 9, s), q = n * 7, f = Math.abs(q - Math.floor(q) - .5) * 2,
      g = deg(vert ? va(v, u, 3, 14, s + 1) : va(u, v, 3, 14, s + 1), 3); const z = quina(nx, ny, d, w);
    tom(p, t0 + .16 * (g - .5) - .13 * sv(.7, 1, f) + (z > 0 ? .3 : .34) * z + (o.grad ?? .05) * (1 - 2 * (Y - y0) / (y1 - y0))); pinta(i, k);
      H[i] = Math.max(H[i], (o.h ?? 2.4) * sv(-.5, w, d) - .5 * sv(.7, 1, f)); L[i] = o.g ?? .16; }); };
  const prego = (x, y, p = pal([120, 116, 134])) => { elipse(x + .4, y + .9, 2.3, 2.3, 0, (i, k) => som(i, .4 * k));
    bola(x, y, 1.7, 1.7, 0, p, .56, { v: .4, g: .7 }); };
  const assoalho = (c, s, o = {}) => () => { const p = pal(c, o), r = rngOf(s); cor(sombra(c, .95)); cada(i => poe(i));
    for (let j = 0; j < 4; j++) { const y = j * 32, a = 20 + 88 * r(), t = .44 + .14 * r(), t2 = .44 + .14 * r();
    tabuaDe(a - S + .7, y + .6, a - .7, y + 31.4, p, s + j * 3, { t });
    if (o.meia) { tabuaDe(a - S + .7, y + .6, a - 64 - .7, y + 31.4, p, s + j * 5, { t: t2 });
    } for (const X of [a - 5, a + 5]) for (const Y of [8, 24]) prego(X, y + Y); } };
  P.tabua = assoalho([208, 154, 104], 341, { meia: 1 }); P.tabua_cerejeira = assoalho([228, 154, 144], 343, { luz: ROSA });
    P.tabua_escura = assoalho([108, 74, 64], 345, { meia: 1 }); P.tabua_clara = assoalho([240, 216, 172], 347, { s: .8 });
  // madeira laqueada de vermelho: lisa, brilhante, com reflexo largo
  P.laca = () => { const p = lut([[104, 12, 34], [164, 28, 36], [224, 56, 44], [250, 112, 76], [255, 214, 180]]);
    cada((i, u, v, x, y) => { const f = Math.exp(-Math.pow((mod(x + 3 * Math.sin(v * PI2), 64) - 20) / 9, 2));
    tom(p, .46 + .16 * f + .1 * (va(u, v, 10, 1, 351) - .5) + .06 * (vn(u, v, 3, 352) - .5)); poe(i); }); L.fill(.72);
    for (const x of [0, 64]) risco(x, -4, x, 132, .9, .9, p, .14, .14, { luz: 0 }); };

  // ============================ alvenaria ============================
  // parede de blocos: F = fiadas, j = meia junta, ps = paletas sorteadas por bloco
  const parede = (F, j, ps, junta, s, o = {}) => { const r = rngOf(s), pj = pal(junta);
    cada((i, u, v) => { tom(pj, .42 + .12 * (vn(u, v, 12, s) - .5)); poe(i); }); L.fill(o.gj ?? .06);
    fiadas(F, j, (x0, y0, x1, y1, k) => { const p = ps[r() * ps.length | 0], t = (o.t ?? .5) + (o.dt ?? .14) * (r() - .5);
    bloco(x0, y0, x1, y1, p, { ...o, t, s: s + k * 3 }); if (o.cada) o.cada(x0, y0, x1, y1, p, r, k); }); };
  const lascas = (n, s, p, k = .5) => { const r = rngOf(s); for (let q = 0; q < n; q++) { const x = r() * S, y = r() * S;
    risco(x, y, x + 5 * r() + 2, y + 4 * (r() - .5), 1.2 * r() + .4, .3, p, .2 + .1 * r(), .4, { k }); } };
  const CANT = [[34, 0, [46, 36, 46]], [30, 22, [54, 40, 34]], [34, 8, [38, 48, 42]], [30, -10, [44, 34, 50]]];
  const cantaria = (o = {}) => { const c = o.c || [154, 160, 180]; parede(CANT, .9,
    [pal(c), pal(mix(c, [170, 156, 196], .4)), pal(mix(c, [140, 168, 184], .5))], [104, 104, 134], 361, { r: 5, w: 5, rn: .1 }); lascas(26, 362, pal(c)); };
  P.cantaria = () => cantaria();
  P.cantaria_musgo = () => { cantaria({ c: [148, 158, 166] }); const m = lut([[30, 84, 72], [52, 122, 78], [96, 168, 88], [154, 208, 108], [222, 244, 160]]),
    r = rngOf(363); for (const [h, y] of [[0, 34], [34, 64], [64, 98], [98, 128]]) for (let q = 0; q < 26; q++) { const x = r() * S;
    if (vn(x / S, h / S, 6, 364) < .56 + .12 * r()) continue; for (let j = 0; j < 3; j++) { const k = 5.6 - j * 1.4;
    bola(x + (r() - .5) * 8, h + 2 + j * 3.6 + 2 * r(), k, k * .82, 0, m, .32 + .1 * j + .14 * r(), { v: .26, h: 2 }); } } };
  const fenda = (x, y, a, n, s) => { const r = rngOf(s), p = lut([[44, 40, 70], [80, 80, 112]]), q = pal([200, 204, 222]);
    for (let j = 0; j < n; j++) { const l = 5 + 5 * r(), X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, w = 1.5 * (1 - j / n) + .4;
    risco(x + .8, y + 1.6, X + .8, Y + 1.6, w, w * .8, q, .8, .8, { k: .6 }); risco(x, y, X, Y, w, w * .85, p, .2, .3);
    if (r() < .4) risco(X, Y, X + 7 * Math.cos(a + 1.1), Y + 7 * Math.sin(a + 1.1), w * .6, .3, p, .3, .5); x = X; y = Y; a += (r() - .5) * 1.3; } };
  P.cantaria_rachada = () => { cantaria({ c: [148, 152, 170] }); fenda(22, 6, 1.3, 5, 365); fenda(108, 70, 2, 5, 366); fenda(52, 92, .6, 4, 367);
    fenda(88, 12, 1.8, 3, 368); fenda(12, 66, .4, 3, 369); };
  P.tijolo = () => { const F = regular(3, 6); parede(F, 1.2, [pal([208, 106, 84]), pal([222, 124, 92]), pal([186, 88, 82]), pal([214, 110, 100])],
    [226, 206, 190], 371, { r: 3, w: 3.6, dt: .16, h: 2.4 }); lascas(18, 372, pal([204, 104, 82])); };
  P.tijolo_branco = () => { parede([[43, 0, [72, 56]], [42, 34, [58, 70]], [43, 14, [64, 64]]], .8,
    [pal([240, 240, 249], { luz: FRIA }), pal([246, 241, 240]), pal([230, 232, 248], { luz: FRIA })], [150, 152, 192], 373,
    { r: 3, w: 4.6, rn: .05, dt: .07, h: 3, g: .3, grad: .07, q: .3 }); aquarela(.035, 374); };
  P.pedra_lisa = () => { const p = pal(C('pedra_lisa')); cor([120, 120, 152]); cada(i => poe(i));
    bloco(.7, .7, 127.3, 127.3, p, { r: 4, w: 5, rn: .07, f: 5, grad: .05, g: .22, h: 2.6 }); pinceladas(34, -.5, .6, 15, 3, .06, 375); };
  P.marmore_polido = () => { const p = pal([250, 248, 253], { luz: FRIA }); cor([188, 186, 214]); cada(i => poe(i));
    bloco(.5, .5, 127.5, 127.5, p, { r: 3, w: 4, rn: .03, f: 4, grad: .03, g: .78, h: 2 });
    veios(lut([[176, 180, 214], [206, 208, 230], [234, 234, 246]]), 6, .85, 1); L.fill(.78); };
  P.coluna = () => { const p = pal([246, 242, 248], { luz: FRIA }); cada((i, u, v, x) => { const f = x / 21.333 % 1,
    k = f < .16 ? 1 : 1 - Math.sin((f - .16) / .84 * PI), l = f < .16 ? .62 : .5 + .26 * ((f - .16) / .84 - .5) * 2 - .16 * (1 - k);
    tom(p, l + .05 * (vn(u, v, 4, 377) - .5)); poe(i); H[i] = 3.4 * k; L[i] = .4; }); };
  P.coluna_topo = () => { const p = pal([246, 242, 248], { luz: FRIA }); cor([196, 192, 216]); cada(i => poe(i));
    bloco(1, 1, 127, 127, p, { r: 6, w: 5, rn: .04, g: .4, t: .4 }); for (const [m, h] of [[52, 1.6], [40, 3], [16, 4.4]]) elipse(64, 64, m, m, 0,
    (i, k, q) => { H[i] += h * sv(1.02, .9, q); }); assa(.2); };
  P.reboco = () => { const p = pal(C('reboco')); cada((i, u, v) => { const n = deg(fb(u, v, 3, 381), 5, .4); tom(p, .42 + .18 * n); poe(i); H[i] = n * 1.4; });
    pinceladas(58, -.6, 1.6, 16, 3.4, .05, 382); const r = rngOf(383); for (let q = 0; q < 6; q++) { const x = r() * S, y = r() * S, a = r() * 3;
    curva(x, y, x + 7 * Math.cos(a), y + 5, x + 15 * Math.cos(a), y + 13 * Math.sin(a), .7, .3, p, .16, .34, { k: .6 }); } };
  const VIGA = [126, 82, 66];
  P.enxaimel = () => { base('reboco'); const p = pal(VIGA); const sombraDe = (x0, y0, x1, y1) => ret(x0 + 1, y0 + 2, x1 + 3, y1 + 4, 3,
    (i, k) => som(i, .3 * k)); risco(16, 118, 114, 16, 10, 10, lut([[90, 76, 110], [90, 76, 110]]), .5, .5, { k: .34, luz: 0 });
    caixa(4, 4, 124, 124, (i, X, Y) => { const d = 8.4 - Math.abs((X - 64) * .7071 + (Y - 64) * .7071), l = ((X - 64) * .7071 - (Y - 64) * .7071);
      if (d < -.5) return; const u = l / S + .5, v = d / S, q = va(clamp(u, 0, .999), v, 2, 9, 385) * 7, f = Math.abs(q - Math.floor(q) - .5) * 2,
      top = ((X - 64) + (Y - 64)) < 0; tom(p, .5 - .12 * sv(.7, 1, f) + (d < 3 ? (top ? .3 : -.3) * (1 - d / 3) : 0)); pinta(i, d + .5);
      H[i] = Math.max(H[i], 2.6 * sv(-.5, 3, d)); });
    sombraDe(-9, -9, 137, 9); sombraDe(-9, -9, 8, 137); tabuaDe(-10, -10, 10, 138, p, 386, { vert: 1, r: 1, h: 3.4 });
      tabuaDe(118, -10, 138, 138, p, 386, { vert: 1, r: 1, h: 3.4 }); tabuaDe(-8, -9.5, 136, 9.5, p, 387, { r: 1, h: 4, t: .53 });
      tabuaDe(-8, 118.5, 136, 137.5, p, 387, { r: 1, h: 4, t: .53 }); for (const [x, y] of [[0, 0]]) for (const [a, b] of [[-4, -4], [4, 4], [4, -4],
      [-4, 4]]) prego(x + a, y + b); };
  P.arenito_liso = () => { parede([[64, 0, [74, 54]], [64, 40, [60, 68]]], .8, [pal([250, 214, 160]), pal([254, 222, 172]), pal([244, 204, 152])],
    [196, 142, 110], 389, { r: 4, w: 5, rn: .06, dt: .08, h: 2.6 }); pinceladas(26, 0, .3, 18, 2.2, .06, 390); };
  // friso entalhado: sol com raios entre duas faixas de losangos
  P.arenito_entalhado = () => { const p = pal([246, 206, 148]); enche(p, .52, 4, .07, 391);
    cada((i, u, v, x, y) => { let h = 4; const Y = Math.abs(y - 64); if (Y > 50 && Y < 53) h = 1; if (Y > 38 && Y < 41) h = 1;
    if (Y >= 41 && Y <= 50) { const a = Math.abs(mod(x, 16) - 8) + Math.abs(Y - 45.5); h = a < 3.4 ? 4.6 : a < 6.4 ? 1.6 : 3.4;
    } if (Y <= 38) { const dx = x - 64, d = Math.hypot(dx, y - 64), g = Math.atan2(y - 64, dx) / PI2 * 16, f = Math.abs(g - Math.round(g)) * 2,
    dc = Math.hypot(Math.min(x, 128 - x), y - 64); h = 1.6; if (d < 13) h = 5.4 - sv(9, 13, d) * 1.4; else if (d < 16) h = 1.2;
    else if (d < 35 && f < .72 - (d - 16) / 38) h = 4.4; if (dc < 10) h = 5; else if (dc < 13) h = 1.2; else if (dc < 20 && dc > 17) h = 4.2; } H[i] = h; });
    for (let q = 0; q < 1; q++) { const T_ = H.slice(); for (let i = 0; i < N;
      i++) H[i] = (T_[i] * 2 + T_[i + 1 & N - 1] + T_[i - 1 & N - 1] + T_[i + S & N - 1] + T_[i - S & N - 1]) / 6;
      } cada(i => { if (H[i] < 2.4) som(i, .2 * (2.4 - H[i])); }); assa(.13); };
  // estrela de oito pontas em esmalte, contorno dourado
  P.azulejo_safira = () => { const az = lut([[10, 44, 120], [20, 84, 176], [36, 138, 214], [104, 200, 240], [226, 250, 255]]),
    tq = lut([[10, 110, 130], [30, 168, 176], [90, 218, 210], [190, 250, 236]]), br = lut([[176, 196, 226], [232, 240, 250], [255, 255, 255]]),
    ou = lut([[176, 104, 40], [240, 184, 74], [255, 236, 158]]);
    const est = (dx, dy, m) => { const a = Math.max(Math.abs(dx), Math.abs(dy)), b = (Math.abs(dx) + Math.abs(dy)) * .7071; return m - Math.min(a, b); };
    cada((i, u, v, x, y) => { const dx = x - 64, dy = y - 64, cx = Math.min(x, 128 - x), cy = Math.min(y, 128 - y),
      n = .1 * (fb(u, v, 4, 393) - .5) - .1 * (v - .5), a = est(dx, dy, 44), b = est(cx, cy, 30), d2 = est(dx, dy, 24), e = Math.hypot(dx, dy);
      let p = az, t = .42 + n, d = 9; if (a > 0) { p = br; t = .5 + n; d = a;
      if (a > 6) { p = tq; t = .5 + n; d = a - 6; } if (d2 > 0) { p = az; t = .54 + n; d = d2; } if (e < 11) { p = br; t = .7; d = 11 - e;
      } if (e < 5) { p = ou; t = .6; d = 9; } } else if (b > 0) { p = tq; t = .46 + n; d = b;
      if (b > 8) { p = br; t = .6; d = b - 8; } if (b > 17) { p = az; t = .5; d = b - 17; } } else d = Math.min(-a, -b);
      if (d < 1.7) { p = ou; t = .5 + .3 * (.5 - v); } tom(p, t); poe(i); H[i] = 1.8 * sv(0, 3, d); L[i] = .8; }); const g = pal([20, 60, 120]);
      for (let k = -1; k < 2; k += 2) { risco(0, -2, 0, 130, .7, .7, g, .2); risco(-2, 0, 130, 0, .7, .7, g, .2); } };
  P.tijolo_gelo = () => { const c = [180, 224, 250]; parede(regular(2, 4), 1,
    [pal(c, { luz: FRIA }), pal([160, 212, 250], { luz: FRIA }), pal([200, 236, 252], { luz: FRIA })], [120, 170, 226], 395,
    { r: 5, w: 6, dt: .14, g: .75, h: 3, q: .34 }); riscosGelo(8, .55); };
  P.tijolo_umbral = () => { const c = [88, 72, 120]; parede([[43, 0, [64, 64]], [42, 32, [64, 64]], [43, 10, [58, 70]]], 1.2,
    [pal(c, { luz: [210, 180, 255] }), pal([76, 62, 104], { luz: [210, 180, 255] }), pal([100, 74, 128], { luz: [230, 180, 255] })], [34, 24, 58], 397,
    { r: 4, w: 5, dt: .16 }); lascas(14, 398, pal(c)); };
  P.tijolo_rubro = () => { const c = [138, 42, 52]; parede([[43, 0, [56, 72]], [42, 26, [70, 58]], [43, 44, [64, 64]]], 1.2,
    [pal(c, { luz: [255, 180, 140] }), pal([116, 32, 50], { luz: [255, 180, 140] }), pal([154, 54, 54], { luz: [255, 190, 140] })], [50, 14, 30], 399,
    { r: 3, w: 5, dt: .16, cada: (x0, y0, x1, y1, p, r, k) => { if (k % 3 === 1) { const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    for (const m of [8, 5]) poli([[x - m, y], [x, y - m], [x + m, y], [x, y + m]], (i, q) => { tom(p, m > 6 ? .18 : .7); pinta(i, q); }); } } }); };
  P.tijolo_astral = () => { const c = [206, 198, 246]; parede([[64, 0, [64, 64]], [64, 32, [64, 64]]], .9,
    [pal(c, { luz: ROSA }), pal([192, 200, 250], { luz: FRIA }), pal([220, 200, 246], { luz: ROSA })], [126, 112, 196], 401,
    { r: 6, w: 6, rn: .08, dt: .06, g: .4 }); const r = rngOf(402), p = lut([[255, 246, 210], [255, 255, 255]]);
    for (const [x, y] of [[22, 22], [84, 24], [54, 88], [112, 90]]) { let a = x, b = y;
    for (let j = 0; j < 4; j++) { const X = a + 7 + 6 * r(), Y = y + (r() - .4) * 26; if (j < 3) risco(a, b, X, Y, .5, .5, p, .5, .5, { k: .6, e: .16 });
    estrela(a, b, j === 1 ? 6 : 3.6, 1, [255, 252, 232], .5); a = X; b = Y; } } };
  P.calcamento = () => { cor([110, 104, 134]); cada(i => poe(i)); seixos(4,
    [pal([182, 180, 192]), pal([194, 184, 186]), pal([166, 168, 190]), pal([176, 184, 190])], 403, 6, { h: 2.6 }); pinceladas(30, 0, 3, 9, 2, .06, 404); };
  P.piso_xadrez = () => { const a = pal([236, 238, 250], { luz: FRIA }), b = pal([120, 128, 172], { luz: FRIA });
    for (let j = 0; j < 4; j++) { const x = (j & 1) * 64, y = (j >> 1) * 64;
    bloco(x + .4, y + .4, x + 63.6, y + 63.6, (j === 0 || j === 3) ? a : b, { t: .44, r: 2, w: 3, rn: .06, f: 5, g: .75, h: 1.6, s: 405 + j });
    } veios(lut([[180, 184, 220], [214, 216, 240]]), 406, .4, 1); L.fill(.72); };
  P.caminho = () => { terra([204, 168, 122], 407, { n: 10, pedra: [226, 208, 184] }); const p = pal([218, 200, 176]), q = pal([196, 180, 176]), r = rngOf(408);
    for (const [x, y, m] of [[24, 28, 15], [78, 18, 12], [110, 54, 14], [54, 62, 17], [18, 88, 13], [88, 98, 17], [48, 112, 10]]) { const a = r() * 3;
    elipse(x + .6, y + 1.8, m + 1.6, m * .72 + 1.8, a * .2, (i, k) => som(i, .3 * k));
    elipse(x, y, m, m * .72, a * .2, (i, k, d, dx, dy) => { tom(a > 1.5 ? p : q, .47 - .16 * dy / m + (d > .8 ? (dy < 0 ? .1 : -.14) : 0)); pinta(i, k * .9);
    H[i] = 2.2 * sv(1, .7, d); }); } };
  P.tatame = () => { const p = lut([[122, 134, 74], [168, 178, 100], [210, 216, 146], [234, 236, 180], [252, 250, 220]]);
    cada((i, u, v, x, y) => { const f = y / 4 % 1, c = x / 16 % 1, a = Math.abs(c - .5) < .06;
    tom(p, .46 + .22 * Math.sin(f * PI) - .08 + .1 * (va(u, v, 4, 32, 411) - .5) - (a ? .1 : 0)); poe(i); H[i] = .8 * Math.sin(f * PI) - (a ? .5 : 0); });
    const b = pal([44, 84, 74]), g = pal([232, 190, 96]); for (const x0 of [-9, 119]) ret(x0, -9, x0 + 18, 137, 0,
    (i, k, d, nx, ny, X, Y) => { tom(b, .5 + .1 * quina(nx, 0, d, 3)); pinta(i, k); H[i] = 1.8 * sv(0, 3, d);
    const a = Math.abs(mod(X + 64, 128) - 64) + Math.abs(mod(Y, 16) - 8); if (a < 4.4 && a > 2.4 || a < 1.2) { tom(g, .56); pinta(i, .9); } }); };
  P.azulejo_metro = () => { parede(regular(2, 4), .8, [pal([224, 240, 240], { luz: FRIA, s: .8 }), pal([214, 236, 238], { luz: FRIA, s: .8 }),
    pal([232, 242, 238], { luz: FRIA, s: .8 })], [160, 184, 196], 413, { r: 2, w: 4, rn: .03, dt: .05, g: .85, h: 2.2,
    cada: (x0, y0) => risco(x0 + 8, y0 + 7, x0 + 26, y0 + 7, 1.2, .5, lut([[255, 255, 255], [255, 255, 255]]), .5, .5, { k: .85 }) }); };
  // pedra esculpida: laço entrelaçado em relevo
  P.estatua = () => { const p = pal(C('estatua')); enche(p, .5, 4, .08, 415);
    cada((i, u, v, x, y) => { const m = Math.max(Math.abs(x - 64), Math.abs(y - 64)); let h = m > 58 ? 4 : m > 54 ? 1.4 : 2.4;
    if (m <= 54) { const dx = x - 64, dy = y - 64; for (const [a, b, r, z] of [[-17, 0, 25, 0], [17, 0, 25, 1], [0, -17, 25, 2], [0, 17, 25, 3]]) {
    const d = Math.abs(Math.hypot(dx - a, dy - b) - r), g = Math.atan2(dy - b, dx - a);
    if (d < 6) h = Math.max(h, 3.2 + 2.2 * Math.sqrt(1 - d * d / 36) + .8 * Math.sin(g * 4 + z * 1.57)); } if (Math.hypot(dx, dy) < 7) h = 6; } H[i] = h; });
    cada(i => { if (H[i] < 2.6) som(i, .22); }); assa(.16); };
  for (const k of ['carvao', 'cobre', 'ferro', 'prata', 'ouro', 'mitril', 'eter', 'rubi']) AJ['veio_' + k] = [0]; AJ.luz_cristal = [0];

  // ============================ metais e vapor ============================
  const LATAO = lut([[104, 56, 44], [168, 108, 52], [224, 172, 82], [250, 218, 130], [255, 250, 214]]),
    COBRE = lut([[104, 40, 48], [168, 78, 60], [226, 132, 92], [250, 182, 136], [255, 238, 214]]),
    FERRO = lut([[44, 48, 76], [84, 92, 122], [132, 142, 166], [184, 196, 216], [240, 248, 255]]),
    OURO = lut([[156, 82, 30], [218, 146, 42], [255, 210, 92], [255, 238, 156], [255, 255, 232]]),
    MITRIL = lut([[44, 104, 156], [92, 172, 206], [152, 230, 246], [204, 250, 255], [255, 255, 255]]);
  // chapa com brilho em faixas diagonais (dá a volta na borda)
  const chapa = (p, s, o = {}) => { cada((i, u, v) => { const q = u + v + .04 * Math.sin((u - v) * PI2), a = va(q - Math.floor(q), 0, 6, 1, s),
    f = .5 + .5 * Math.sin(q * PI2 + s); tom(p, (o.t ?? .44) + .16 * deg(a, 4, .3) + .1 * (f - .5) + .04 * (va(u, v, 2, 40, s + 1) - .5)); poe(i); });
    L.fill(o.g ?? .72); };
  const moldura = (p, m, w = 3, o = {}) => ret(m, m, S - m, S - m, o.r ?? 5,
    (i, k, d, nx, ny) => { if (d > w * 2) return; const z = quina(nx, ny, Math.abs(d - w), w); som(i, d < w ? -.34 * z : .3 * z);
    H[i] += (o.h ?? 1.6) * sv(0, w, d); });
  const rebite = (x, y, m, p) => { elipse(x + .6, y + 1.4, m + 1.2, m + 1.2, 0, (i, k) => som(i, .42 * k));
    bola(x, y, m, m, 0, p, .56, { v: .4, h: m * .7, g: .8 }); bola(x - m * .3, y - m * .34, m * .3, m * .24, 0, p, .99, { v: 0 }); };
  P.latao = () => { chapa(LATAO, 421); cor([92, 48, 42]); ret(0, 0, 128, 128, 0, (i, k, d) => { if (d < 1) pinta(i, .7); }); moldura(LATAO, 1); };
  P.latao_rebite = () => { chapa(LATAO, 423, { t: .4 }); moldura(LATAO, .5, 3); cada((i, u, v, x, y) => { if (y > 62 && y < 66) som(i, y < 64 ? .4 : -.22); });
    for (let j = 0; j < 4; j++) for (const y of [9, 55, 73, 119]) rebite(16 + j * 32, y, 4, LATAO); };
  P.cobre = () => { chapa(COBRE, 425); cada((i, u, v, x, y) => { const d = Math.abs(mod(x + 4, 64) - 4), e = Math.abs(mod(y + 4, 64) - 4);
    if (d < 1.2 && false) som(i, .3); if (e < 1.1) som(i, .3); else if (e < 2.4 && mod(y + 4, 64) > 4) som(i, -.16); }); };
  P.cobre_velho = () => { const v1 = lut([[36, 92, 104], [62, 142, 138], [106, 194, 170], [166, 230, 202], [238, 255, 240]]); chapa(v1, 427, { g: .35 });
    cada((i, u, v) => { const q = sv(.56, .66, fb(u, v + .1 * vn(u, .5, 9, 428), 4, 429));
    if (q > 0) { tom(COBRE, .34 + .2 * vn(u, v, 9, 430)); pinta(i, .8 * q); L[i] = .35 + .3 * q; } }); const r = rngOf(431);
    for (let q = 0; q < 16; q++) { const x = r() * S, y = r() * S; risco(x, y, x, y + 14 + 26 * r(), 2.4 * r() + .8, .4, v1, .72, .56, { k: .5 });
    } cada((i, u, v, x, y) => { const e = mod(y, 64); if (e < 1.6) som(i, .34); else if (e < 3) som(i, -.2); }); moldura(v1, 0, 2); };
  P.ferro_placa = () => { chapa(FERRO, 433, { g: .6 }); moldura(FERRO, .5, 3); for (const x of [11, 117]) for (const y of [11, 117]) rebite(x, y, 3.6, FERRO);
    };
  P.friso_dourado = () => { chapa(OURO, 435, { t: .5, g: .85 }); cada((i, u, v, x, y) => { const Y = Math.abs(y - 64); let h = 2;
    if (Y > 54) h = 3.4 - Math.abs(Y - 59) * .3; else if (Y > 48) h = .6;
    else { const a = x / 64 * PI2, w = 20 * Math.sin(a), d = Math.min(Math.abs(y - 64 - w), Math.abs(y - 64 + w));
    h = d < 5 ? 2 + 2 * Math.sqrt(1 - d * d / 25) : 1.6; const e = Math.hypot(mod(x, 32) - 16, y - 64); if (e < 7) h = 4 - e * e * .03; } H[i] = h; });
    assa(.16); };
  P.bloco_ouro = () => { cor([150, 82, 30]); cada(i => poe(i)); for (const [x0, y0, x1, y1] of [[0, 0, 64, 42.6], [64, 0, 128, 42.6], [-32, 42.6, 32, 85.3],
    [32, 42.6, 96, 85.3], [0, 85.3, 64, 128], [64, 85.3, 128, 128]]) { bloco(x0 + .8, y0 + .8, x1 - .8, y1 - .8, OURO,
    { r: 5, w: 7, t: .56, rn: .04, g: .88, h: 5, q: .4 }); risco(x0 + 14, y0 + 13, x0 + 40, y0 + 13, 2, .8, OURO, .98, .98, { k: .8 }); } };
  P.bloco_mitril = () => { cor([44, 92, 150]); cada(i => poe(i)); for (const [x0, y0, x1, y1] of [[0, 0, 64, 64], [64, 0, 128, 64], [0, 64, 64, 128],
    [64, 64, 128, 128]]) { bloco(x0 + .8, y0 + .8, x1 - .8, y1 - .8, MITRIL, { r: 6, w: 8, t: .5, rn: .05, g: .9, h: 5, q: .42 });
    const x = (x0 + x1) / 2, y = (y0 + y1) / 2; for (const [m, t] of [[13, .2], [10, .82]]) poli([[x - m, y], [x, y - m], [x + m, y], [x, y + m]],
    (i, k) => { tom(MITRIL, t); pinta(i, k); E[i] = .3 * k; }); estrela(x0 + 16, y0 + 16, 9, 1, [255, 255, 255], .5); } };
  // engrenagem: dentes, aro, raios vazados e cubo
  const engren = (x, y, m, dentes, a, p, o = {}) => { const h0 = o.h ?? 3, dt = m * .16;
    caixa(x - m - 3, y - m - 1, x + m + 3, y + m + 5, (i, X, Y) => { const dx = X - x, dy = Y - 2.6 - y, r = Math.hypot(dx, dy);
    if (r < m + 1) som(i, .4 * sv(m + 1, m - 4, r)); }); caixa(x - m - 1, y - m - 1, x + m + 1, y + m + 1, (i, X, Y) => {
    const dx = X - x, dy = Y - y, r = Math.hypot(dx, dy), g = Math.atan2(dy, dx), f = (g - a) / PI2 * dentes, z = Math.abs(f - Math.floor(f) - .5) * 2,
      borda = m - dt * sv(.42, .62, z); let d = borda - r; const aro = m * .7, cubo = m * .3,
      raio = Math.abs(mod((g - a) / PI2 * (o.raios || 5), 1) - .5) * PI2 / (o.raios || 5) * r; let buraco = 0;
      if (r < aro && r > cubo && raio > m * .1) { d = Math.min(aro - r, r - cubo, raio - m * .1); buraco = 1; } if (r < m * .13) { d = m * .13 - r; buraco = 1;
      } if (d < -.5) return; if (buraco) { if (d < 1.4) { tom(p, .16); pinta(i, .7); } return; }
    const s = r > aro ? Math.min(d, r - aro) : d, dentro = r > aro && r - aro < d ? -1 : 1, l = -(dx * .42 + dy * .91) / (r || 1);
      tom(p, (o.t ?? .5) + .1 * l + (s < 2.6 ? .3 * l * dentro * (1 - s / 2.6) : 0) + .06 * Math.sin(g * 2 + 1)); pinta(i, d + .5);
      H[i] = h0 + 2.4 * sv(-.5, 2.6, s); L[i] = .75; if (o.e) E[i] = 0; }); };
  P.engrenagem = () => { cada((i, u, v) => { tom(LATAO, .1 + .1 * fb(u, v, 4, 441)); poe(i); }); L.fill(.3);
    for (let j = 0; j < 3; j++) risco(-4, 22 + j * 42, 132, 22 + j * 42, 1.6, 1.6, LATAO, .2, .2, {}); engren(0, 0, 41, 12, .13, COBRE, { h: 2, t: .42 });
    engren(64, 64, 49, 14, 0, LATAO, { h: 4, t: .5 }); engren(104, 20, 17, 8, .2, FERRO, { h: 6, raios: 4, t: .56 });
    engren(20, 104, 15, 8, .5, OURO, { h: 6, raios: 4, t: .5 }); rebite(64, 64, 5, OURO); rebite(0, 0, 4.4, OURO); };
  // aro grosso
  const aro = (x, y, m, w, p, o = {}) => elipse(x, y, m + w / 2, m + w / 2, 0,
    (i, k, q, dx, dy) => { const r = q * (m + w / 2), d = w / 2 - Math.abs(r - m); if (d < -.5) return;
    const l = -(dx * .42 + dy * .91) / (r || 1) * (r > m ? 1 : -1) * Math.abs(r - m) / w * 2; tom(p, (o.t ?? .54) + .38 * l); pinta(i, d + .5);
    H[i] = (o.h ?? 4) + 1.6 * Math.sqrt(Math.max(0, 1 - Math.pow((r - m) / w * 2, 2))); L[i] = .8; if (o.e) E[i] = o.e; else E[i] *= 1 - Math.min(1, d + .5);
    });
  const FOGO = lut([[96, 12, 20], [206, 48, 22], [255, 124, 32], [255, 204, 78], [255, 252, 214]]);
  P.caldeira = () => { base('latao_rebite'); elipse(65, 67, 47, 47, 0, (i, k) => som(i, .4 * k));
    elipse(64, 64, 38, 38, 0, (i, k, q, dx, dy) => { const u = (dx + 64) / S, v = (dy + 64) / S;
    tom(FOGO, .4 + .5 * sv(-20, 30, dy) + .5 * (fb(u, v, 6, 443) - .5) - .3 * sv(.6, 1, q)); pinta(i, k); E[i] = (.3 + .7 * sv(-24, 24, dy)) * k; L[i] = .3;
    H[i] = 0; }); for (let j = -2; j <= 2; j++) risco(64 + j * 14, 26, 64 + j * 14, 102, 2.2, 2.2, FERRO, .2, .12, { luz: .2, e: .001 });
    risco(28, 64, 100, 64, 2.2, 2.2, FERRO, .2, .14, { e: .001 }); aro(64, 64, 41, 9, LATAO);
    for (let j = 0; j < 8; j++) rebite(64 + 41 * Math.cos(j * PI / 4 + .39), 64 + 41 * Math.sin(j * PI / 4 + .39), 2.6, OURO); };
  const ROSTO = lut([[176, 146, 130], [226, 206, 178], [252, 242, 220], [255, 252, 240], [255, 255, 255]]);
  const mostrador = (x, y, m, ang, s) => { elipse(x + 1, y + 2.4, m + 3, m + 3, 0, (i, k) => som(i, .4 * k));
    elipse(x, y, m, m, 0, (i, k, q, dx, dy) => { tom(ROSTO, .5 - .16 * dy / m - .3 * sv(.75, 1, q) * (dy < 0 ? 1 : .2)); pinta(i, k); L[i] = .8; H[i] = 2;
    E[i] = .22 * k; }); const t = lut([[50, 34, 46], [90, 60, 66]]), v = lut([[196, 30, 40], [244, 80, 60]]);
    for (let j = 0; j < 9; j++) { const a = -PI * 1.2 + j / 8 * PI * 1.4, z = j % 2 ? .74 : .64;
    risco(x + Math.cos(a) * m * z, y + Math.sin(a) * m * z, x + Math.cos(a) * m * .86, y + Math.sin(a) * m * .86, m > 20 ? 1.2 : .8, m > 20 ? 1.2 : .8,
    j > 6 ? v : t, .2); } risco(x - Math.cos(ang) * m * .2, y - Math.sin(ang) * m * .2, x + Math.cos(ang) * m * .7, y + Math.sin(ang) * m * .7, 1.8, .6, v, .4,
    .7); bola(x, y, m * .12 + 1, m * .12 + 1, 0, LATAO, .5); aro(x, y, m + 1.5, m * .2 + 3, s); };
  P.manometro = () => { base('latao'); risco(20, 118, 20, 60, 5, 5, COBRE, .5, .5, { luz: .3, h: 4 });
    risco(20, 60, 40, 48, 5, 5, COBRE, .5, .5, { luz: .3, h: 4 }); risco(108, 0, 108, 128, 5, 5, COBRE, .5, .5, { luz: .3, h: 4 });
    for (const y of [28, 104]) { ret(100, y - 4, 116, y + 4, 2, (i, k, d, nx, ny) => { tom(LATAO, .5 + .3 * quina(nx, ny, d, 3)); pinta(i, k); H[i] = 7; });
    } mostrador(56, 46, 31, -2.2, LATAO); mostrador(34, 101, 15, -.7, COBRE); mostrador(78, 101, 15, -1.9, COBRE); };
  P.motor_eter = () => { base('latao'); for (const a of [.785, 2.356, 3.927, 5.498]) {
    risco(64 + 38 * Math.cos(a), 64 + 38 * Math.sin(a), 64 + 82 * Math.cos(a), 64 + 82 * Math.sin(a), 7, 7, COBRE, .5, .5, { luz: .3, h: 4 });
    } elipse(65, 67, 50, 50, 0, (i, k) => som(i, .42 * k)); const p = lut([[14, 60, 130], [30, 140, 200], [96, 224, 244], [196, 252, 255], [255, 255, 255]]);
    elipse(64, 64, 42, 42, 0, (i, k, q, dx, dy) => { const g = Math.atan2(dy, dx), z = .5 + .5 * Math.sin(g * 3 + q * 9);
    tom(p, .2 + .3 * z * (1 - q * .4) + .7 * sv(.62, 0, q)); pinta(i, k); E[i] = (.35 + .65 * sv(.9, 0, q) + .2 * z) * k; L[i] = .7; });
    aro(64, 64, 26, 4, LATAO, { h: 5 }); aro(64, 64, 44, 11, LATAO); for (let j = 0; j < 6; j++) { const a = j * PI / 3 + .52;
    risco(64 + 26 * Math.cos(a), 64 + 26 * Math.sin(a), 64 + 40 * Math.cos(a), 64 + 40 * Math.sin(a), 2.4, 2.4, LATAO, .6, .6, { h: 5, e: .001 });
    rebite(64 + 44 * Math.cos(a), 64 + 44 * Math.sin(a), 3.4, OURO); } for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y << 7 | x;
    if (E[i] < .02) E[i] = 0; } };
  P.grade = () => { recorte([124, 128, 146]); REP = true; for (let j = 0; j < 4; j++) { const c = j * 32 + 16;
    for (const z of [0, 1]) { const a = z ? [c, -4, c, 132] : [-4, c, 132, c]; risco(...a, 3.4, 3.4, FERRO, .5, .5, { luz: .3, h: 3, g: .6 });
    } } for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) rebite(16 + j * 32, 16 + k * 32, 3.6, FERRO);
    for (const a of [[2, -4, 2, 132], [126, -4, 126, 132], [-4, 2, 132, 2], [-4, 126, 132, 126]]) risco(...a, 3, 3, FERRO, .42, .42, { luz: .3, h: 4, g: .6 });
    };

  // ============================ cidade do Eco ============================
  P.concreto = () => { const p = pal(C('concreto')); enche(p, .5, 3, .1, 451); pinceladas(30, PI / 2, .3, 20, 3, .05, 452);
    cada((i, u, v, x, y) => { const e = Math.min(mod(x, 128), 128 - x, mod(y, 64), 64 - mod(y, 64)); if (e < 1.2) som(i, .34);
    else if (e < 2.6 && (mod(y, 64) < 4 || x < 4)) som(i, -.16); H[i] = 1.6 * sv(0, 2, e); });
    for (const x of [18, 110]) for (const y of [16, 48, 80, 112]) bola(x, y, 3, 3, 0, p, .2, { v: -.5, h: -2 }); const r = rngOf(453);
    for (let q = 0; q < 6; q++) { const x = r() * S; risco(x, 64 * (q & 1) + 2, x + 2, 64 * (q & 1) + 20 + 20 * r(), 2 + 3 * r(), .6, p, .3, .4, { k: .35 });
    } };
  P.asfalto = () => { const p = pal([58, 60, 80], { luz: [150, 176, 255] });
    cada((i, u, v) => { tom(p, .4 + .12 * (deg(fb(u, v, 5, 455), 4) - .5) + .09 * (vn(u, v, 40, 456) - .5)); poe(i);
    const n = fb(u, v, 3, 457), k = sv(.53, .6, n); H[i] = (1 - k) * (.4 + .8 * vn(u, v, 40, 456)); L[i] = .34 + .6 * k;
    if (k > 0) { tom(p, .46 + .2 * (va(u, v, 1, 5, 458) - .4)); pinta(i, k * .7); } else if (n > .52) som(i, .1); }); };
  P.asfalto_faixa = () => { base('asfalto'); const w = pal([222, 226, 238], { luz: FRIA });
    ret(-6, 14, 134, 78, 0, (i, k, d, nx, ny, X, Y) => { const n = fb(mod(X, S) / S, Y / S, 9, 459), g = d - 3 * n; if (g < 0 || n > .8) return;
    tom(w, .42 + .2 * n - .1 * (Y - 46) / 32); pinta(i, k * .94); H[i] += .8; }); };
  const JAN = lut([[52, 56, 82], [92, 98, 126], [140, 148, 172], [192, 200, 218], [242, 248, 255]]);
  // janela de prédio: dois vidros com moldura; dentro(x,y,X0) pinta o que há em cada vidro
  const janelaPredio = (vidro) => { base('concreto'); H.fill(2); for (const X0 of [9, 67]) {
    ret(X0 - 2, 12, X0 + 54, 118, 3, (i, k) => { cor([58, 60, 86]); pinta(i, k); H[i] = 0; }); vidro(X0, 16, X0 + 52, 114, X0 < 40 ? 0 : 1);
    for (const a of [[X0 + 26, 16, X0 + 26, 114], [X0, 44, X0 + 52, 44]]) risco(...a, 1.7, 1.7, JAN, .5, .5, { luz: .3, h: 3, e: .001 });
    ret(X0 - 2, 12, X0 + 54, 118, 3, (i, k, d, nx, ny) => { if (d < 4) { tom(JAN, .5 + .34 * quina(nx, ny, Math.abs(d - 2), 3)); pinta(i, k); H[i] = 4;
    E[i] = 0; } }); ret(X0 - 5, 116, X0 + 57, 123, 1, (i, k, d, nx, ny) => { tom(JAN, .56 + .3 * quina(nx, ny, d, 3)); pinta(i, k); H[i] = 6; }); } };
  P.janela_acesa = () => { const p = lut([[176, 84, 60], [240, 156, 84], [255, 216, 138], [255, 238, 190], [255, 254, 236]]),
    c = lut([[190, 96, 90], [236, 150, 120], [255, 204, 160]]), n = lut([[74, 40, 64], [110, 62, 76]]);
    janelaPredio((x0, y0, x1, y1, q) => { ret(x0, y0, x1, y1, 0, (i, k, d, nx, ny, X, Y) => { const cx = (x0 + x1) / 2,
    z = Math.hypot((X - cx) / 40, (Y - 40) / 60); tom(p, .86 - .5 * z); pinta(i, k); E[i] = .78 - .3 * z; L[i] = .6;
    if (q === 0) { const w = 15 + 4 * Math.sin(Y * .06), e = Math.min(X - x0, x1 - X);
    if (e < w) { tom(c, .6 + .3 * Math.sin(e * 1.1) - .2 * (Y - y0) / 98); pinta(i, .9); E[i] = .42; } } else { const dy = (Y - y0) / 8,
    f = dy - Math.floor(dy); if (Y < 60) { tom(p, .74 - .34 * f); pinta(i, .9); E[i] = .5; } } });
    if (q === 1) { risco(x0 + 14, 114, x0 + 14, 96, 5, 6, n, .3, .5); for (const a of [-2.4, -1.9, -1.4, -.9, -.5]) folha(x0 + 14, 97, a, 22, 4,
    lut([[60, 70, 60], [96, 110, 70], [150, 150, 80]]), .4); } }); };
  P.janela_escura = () => { const p = lut([[20, 24, 56], [36, 46, 88], [58, 74, 122], [110, 140, 196], [206, 228, 255]]);
    janelaPredio((x0, y0, x1, y1, q) => ret(x0, y0, x1, y1, 0, (i, k, d, nx, ny, X, Y) => { const z = (X - x0) * .8 + (Y - y0), f = mod(z + q * 34, 130);
    tom(p, .5 - .34 * (Y - y0) / 98 + (f > 28 && f < 52 ? .2 : f > 58 && f < 64 ? .14 : 0)); pinta(i, k); L[i] = .9; })); };
  // caixa de luz: vidro leitoso aceso por dentro, com tubo em volta
  const neon = (p, s) => () => { cada((i, u, v, x, y) => { const d = Math.hypot(x - 64, y - 64) / 80;
    tom(p, .56 - .34 * d + .05 * fb(u, v, 3, s) + .05 * Math.sin(v * PI2 * 8)); poe(i); E[i] = .62 - .3 * d; }); L.fill(.7);
    ret(0, 0, 128, 128, 0, (i, k, d) => { if (d < 3.4) { tom(p, .04); pinta(i, k); E[i] = 0; H[i] = 2; } });
    ret(11, 11, 117, 117, 15, (i, c, d) => { const q = Math.min(d, 9 - d), z = d - 9;
      if (q > -.5) { tom(p, .6 + .4 * sv(0, 4, q)); pinta(i, Math.min(1, q + .5) * c); E[i] = 1; H[i] = 3 * sv(-.5, 4, q);
      } else if (z > 0 && z < 9) { som(i, .3 * (1 - z / 9)); } }); };
  P.neon_rosa = neon(lut([[56, 14, 70], [160, 24, 130], [255, 74, 196], [255, 166, 226], [255, 248, 255]]), 461);
    P.neon_ciano = neon(lut([[12, 34, 78], [16, 112, 160], [70, 234, 255], [178, 250, 255], [250, 255, 255]]), 463);
  // letras inventadas: traços soltos que lembram escrita, sem significar nada
  const LETRAS = [
    [[.12, .2, .5, .06, .9, .22], [.34, .2, .2, .5, .44, .56], [.44, .56, .9, .58, .74, .9], [.74, .9, .6, 1, .5, .8], [.12, .74, .2, .9, .32, .86]],
    [[.14, .12, .22, .3, .12, .5], [.12, .5, .5, .34, .86, .5], [.5, .1, .62, .5, .3, .94], [.66, .66, .9, .7, .84, .94], [.7, .12, .84, .16, .88, .28]],
    [[.1, .34, .5, .16, .92, .36], [.26, .1, .5, .5, .16, .9], [.6, .3, .5, .76, .9, .86], [.42, .66, .5, .6, .6, .7]],
    [[.5, .04, .4, .18, .58, .26], [.16, .4, .6, .24, .8, .5], [.8, .5, .8, .84, .46, .7], [.46, .7, .2, .56, .24, .9], [.24, .9, .5, 1, .88, .86]],
    [[.18, .1, .1, .6, .24, .92], [.18, .1, .7, .1, .64, .4], [.64, .4, .5, .54, .36, .44], [.5, .7, .7, .56, .9, .68], [.9, .68, .86, .9, .62, .92]],
    [[.08, .22, .3, .14, .34, .4], [.1, .56, .3, .5, .32, .7], [.14, .94, .5, .8, .56, .1], [.56, .1, .9, .14, .84, .44], [.7, .66, .78, .8, .94, .86]],
    [[.5, .06, .6, .3, .44, .48], [.44, .48, .1, .5, .2, .8], [.2, .8, .4, 1, .6, .74], [.6, .74, .7, .5, .92, .6], [.76, .2, .86, .24, .9, .36]],
    [[.14, .18, .5, .3, .86, .12], [.7, .14, .6, .46, .24, .5], [.24, .5, .6, .4, .7, .62], [.7, .62, .74, .9, .4, .92], [.86, .74, .9, .84, .84, .96]]];
  const letra = (q, x, y, w, h, m, p, t, o = {}) => { for (const [a, b, c, d, e, f] of LETRAS[q % LETRAS.length]) curva(x + a * w, y + b * h, x + c * w,
    y + d * h, x + e * w, y + f * h, m, m * .72, p, t, t, { n: 6, luz: 0, ...o }); };
  const letreiro = (p, fundo, s, qs) => () => { cada((i, u, v) => { tom(fundo, .4 + .14 * fb(u, v, 3, s) - .1 * (v - .5)); poe(i); }); L.fill(.6);
    ret(6, 6, 122, 122, 10, (i, k, d) => { const q = 3 - Math.abs(d - 3);
    if (q > -.5) { tom(p, .6 + .3 * sv(0, 3, q)); pinta(i, Math.min(1, q + .5) * k); E[i] = Math.max(E[i], .95 * Math.min(1, q + .5));
    } else if (d > 6 && d < 18) { tom(p, .4); pinta(i, .34 * (1 - (d - 6) / 12)); E[i] = Math.max(E[i], .3 * (1 - (d - 6) / 12)); } });
    const L4 = [[24, 20], [68, 20], [24, 66], [68, 66]]; L4.forEach(([x, y],
    j) => { for (const [m, t, k, e] of [[8, .4, .22, .3], [3.7, .66, 1, .9], [1.7, .98, 1, 1]]) letra(qs[j], x, y, 37, 40, m, p, t, { k, e }); }); };
  P.letreiro_a = letreiro(lut([[90, 16, 90], [196, 40, 140], [255, 104, 188], [255, 186, 226], [255, 252, 255]]), pal([66, 28, 84]), 465, [0, 4, 2, 5]);
    P.letreiro_b = letreiro(lut([[16, 50, 130], [36, 116, 220], [104, 188, 255], [184, 232, 255], [252, 255, 255]]), pal([28, 38, 92]), 467, [1, 6, 3, 7]);
  P.maquina = () => { const p = lut([[104, 14, 48], [170, 32, 58], [232, 66, 78], [255, 128, 116], [255, 220, 204]]), esc = pal([58, 58, 84]);
    cada((i, u, v, x) => { tom(p, .5 + .12 * Math.exp(-Math.pow((x - 14) / 7, 2)) - .1 * sv(100, 128, x)); poe(i); }); L.fill(.7); moldura(p, .5, 3);
    ret(12, 9, 116, 74, 5, (i, k, d, nx, ny, X, Y) => { tom(lut([[150, 196, 240], [214, 236, 255], [250, 254, 255]]), .9 - .5 * (Y - 9) / 65); pinta(i, k);
    E[i] = .5 * k; H[i] = 0; L[i] = .85; });
    const cs = [[240, 72, 84], [70, 160, 250], [255, 196, 60], [90, 208, 130], [178, 110, 240], [250, 140, 60]];
      for (const [y0, dz] of [[14, 0], [44, 2]]) { for (let j = 0; j < 6; j++) { const x = 17 + j * 16.4, q = pal(cs[(j + dz) % 6]);
      ret(x, y0 + 4, x + 11, y0 + 24, 3, (i, k, d, nx, ny, X) => { tom(q, .5 + .3 * Math.exp(-Math.pow((X - x - 3.4) / 1.8, 2)) - .22 * sv(6, 11, X - x));
      pinta(i, k); E[i] = .34; H[i] = 2; }); ret(x + 2.6, y0, x + 8.4, y0 + 5, 1.4, (i, k) => { tom(q, .78); pinta(i, k); E[i] = .34; }); cor([255, 255, 255]);
      elipse(x + 5.5, y0 + 14, 3.4, 3.4, 0, (i, k) => pinta(i, k * .85));
      } ret(13, y0 + 25, 115, y0 + 29, 0, (i, k) => { tom(esc, .4); pinta(i, k); E[i] = 0; }); }
    ret(12, 80, 74, 94, 3, (i, k, d) => { tom(p, d < 2 ? .2 : .92); pinta(i, k); if (d >= 2) E[i] = .5; });
      for (let j = 0; j < 3; j++) letra(j * 2 + 1, 17 + j * 18, 81.5, 13, 11, 1.3, p, .3, { e: .1 });
      ret(84, 80, 116, 112, 4, (i, k, d) => { tom(esc, d < 1.6 ? .7 : .42); pinta(i, k); });
      for (let j = 0; j < 4; j++) bola(92 + (j & 1) * 16, 88 + (j >> 1) * 11, 3.4, 3.4, 0, lut([[40, 160, 130], [100, 240, 190], [230, 255, 240]]), .6,
      { e: .8 }); ret(90, 104, 110, 107, 1, (i, k) => { cor([20, 20, 34]); pinta(i, k); });
      ret(14, 100, 76, 119, 4, (i, k, d, nx, ny, X, Y) => { tom(esc, d < 2 ? .62 : .1 + .2 * (Y - 100) / 19); pinta(i, k); H[i] = d < 2 ? 3 : 0; }); };

  // ============================ tecidos ============================
  // pano com dobras largas, trama fina e um motivo tecido no mesmo tom
  const pano = (c, s, o = {}) => () => { const p = pal(c, o); cada((i, u, v, x,
    y) => { const d = Math.sin(u * PI2 * 2 + .45 * Math.sin(v * PI2 + s) + s) * .5 + .5, a = Math.abs(mod(x, 32) - 16) + Math.abs(mod(y, 32) - 16),
    m = a < 6 ? 1 : a > 13 && a < 15.4 ? 1 : 0, t = ((x | 0) + (y | 0)) & 1 ? .012 : -.012; tom(p, .37 + .24 * deg(d, 4, .4) + .075 * m + t); poe(i);
    H[i] = d * 3 + m * .5; }); L.fill(o.g ?? .14); };
  P.pano_vermelho = pano([216, 50, 64], 471); P.pano_azul = pano([50, 98, 208], 472, { luz: [200, 226, 255] });
    P.pano_dourado = pano([246, 196, 82], 473, { g: .4 }); P.pano_branco = pano([248, 246, 250], 474, { luz: FRIA, s: .7 });
    P.pano_roxo = pano([124, 72, 192], 475, { luz: [240, 214, 255] }); P.pano_verde = pano([54, 152, 98], 476);
  P.tapete = () => { const p = pal([200, 40, 58]), e = pal([146, 22, 50]), g = OURO;
    cada((i, u, v, x, y) => { const dx = Math.abs(x - 64), dy = Math.abs(y - 64), a = dx + dy, b = 128 - a, cx = Math.hypot(64 - dx, 64 - dy),
    c = Math.hypot(dx, dy), n = .06 * (vn(u, v, 32, 477) - .5) * 2; let q = p, t = .5;
    if (Math.abs(a - 64) < 2.6) { q = g; t = .5; } else if (a > 64) { q = e; t = .52; } if (Math.abs(a - 52) < 1.2) { q = g; t = .42;
    } const fl = c - 24 - 10 * Math.cos(Math.atan2(y - 64, x - 64) * 8);
    if (Math.abs(fl) < 1.6) { q = g; t = .56; } else if (fl < 0) { q = e; t = .6; } if (c < 9) { q = g; t = .6 - c * .02;
    } const fc = cx - 18 - 7 * Math.cos(Math.atan2(64 - dy, 64 - dx) * 8);
    if (Math.abs(fc) < 1.5) { q = g; t = .5; } else if (fc < 0) { q = p; t = .56; } tom(q, t + n + (((x >> 1) + (y >> 1)) & 1 ? .02 : -.02)); poe(i);
    H[i] = q === g ? 1.6 : 1; }); L.fill(.08); };
  AJ.janela_acesa = AJ.janela_escura = AJ.letreiro_a = AJ.letreiro_b = AJ.manometro = AJ.engrenagem = AJ.motor_eter = AJ.caldeira = [.15];
    AJ.neon_rosa = AJ.neon_ciano = AJ.maquina = AJ.asfalto_faixa = [0];

  // ============================ vidros ============================
  const BRANCO = lut([[196, 214, 236], [226, 238, 250], [255, 255, 255]]);
  P.vidro = () => { recorte([226, 240, 250]); L.fill(.9); ret(0, 0, 128, 128, 2,
    (i, k, d, nx, ny) => { if (d > 6) return; tom(BRANCO, .55 + .4 * quina(nx, ny, Math.abs(d - 3), 3)); pinta(i, k * sv(6.5, 5.5, d)); H[i] = 2 * sv(0, 3, d);
    }); for (const [x, y, l, w] of [[22, 62, 44, 3.4], [33, 68, 30, 1.7], [84, 104, 26, 2.6]]) risco(x, y, x + l * .72, y - l, w * .6, w, BRANCO, .8, 1); };
  // rosácea: chumbo e gomos coloridos com luz por trás
  P.vitral = () => { const cs = [[64, 120, 240], [236, 72, 104], [255, 190, 70], [80, 196, 150], [170, 96, 236],
    [90, 210, 240]].map(c => lut([sombra(c, .7), sombra(c, .2), claro(c, .25), claro(c, .65), [255, 255, 246]]));
    const chumbo = lut([[36, 34, 58], [70, 72, 104], [150, 160, 196]]);
    cada((i, u, v, x, y) => { const dx = x - 64, dy = y - 64, r = Math.hypot(dx, dy), g = mod(Math.atan2(dy, dx) / PI2, 1),
      m = Math.max(Math.abs(dx), Math.abs(dy)); let q, d; if (r < 11) { q = 2; d = 11 - r;
      } else if (r < 34) { const f = g * 8, a = Math.abs(f - Math.floor(f) - .5) * 2, bo = 34 - 11 * a * a; q = r < bo ? (Math.floor(f) & 1 ? 1 : 4) : 0;
      d = Math.min(Math.abs(r - bo), r - 11, (1 - a) * r * .39); } else if (r < 54) { const f = g * 16, a = Math.abs(f - Math.floor(f) - .5) * 2;
      q = [0, 5, 3, 5][Math.floor(f) & 3]; d = Math.min(r - 34, 54 - r, (1 - a) * r * .196);
      const e = 6 - Math.hypot(r - 45, (f - Math.floor(f) - .5) * r * .39); if (e > 0) { q = 2; d = e; } else d = Math.min(d, -e);
      } else { q = dx * dy > 0 ? 4 : 1; d = Math.min(r - 54, 61 - m, Math.min(Math.abs(dx), Math.abs(dy))); if (m > 61) d = 0; }
      if (d < 1.7) { tom(chumbo, .3 + .5 * (1 - d / 1.7)); poe(i); H[i] = 2; E[i] = 0; L[i] = .6;
        } else { tom(cs[q], .5 + .3 * (.5 - v) + .16 * (vn(u, v, 12, 501) - .5) - .16 * sv(5, 1.7, d)); poe(i); E[i] = .42; L[i] = .8; } }); };
  // papel iluminado por trás em treliça de madeira
  P.shoji = () => { const p = lut([[214, 170, 122], [244, 214, 166], [255, 244, 218], [255, 252, 238], [255, 255, 250]]), m = pal([132, 84, 68]);
    cada((i, u, v, x, y) => { const d = Math.hypot((x - 64) / 90, (y - 58) / 100); tom(p, .7 - .28 * d + .07 * (fb(u, v, 9, 503) - .5)); poe(i);
    E[i] = .42 - .2 * d; }); const vara = (x0, y0, x1, y1, h) => { ret(x0 + 1, y0 + 1, x1 + 3, y1 + 3, 0, (i, k) => som(i, .2 * k));
    ret(x0, y0, x1, y1, .5, (i, k, d, nx, ny) => { tom(m, .5 + .34 * quina(nx, ny, d, 2.4)); pinta(i, k); H[i] = h * sv(-.5, 2, d); E[i] = 0; L[i] = .2; }); };
    for (const x of [32, 64, 96]) vara(x - 1.6, 0, x + 1.6, 128, 2); for (const y of [28, 52, 76]) vara(0, y - 1.6, 128, y + 1.6, 2);
    tabuaDe(0, 101, 128, 128, m, 504, { t: .5, h: 3 }); vara(0, 97, 128, 102, 4); for (const x of [0, 122]) vara(x, -2, x + 6, 130, 4); vara(0, 0, 128, 6, 4);
    for (let i = 101 * S; i < N; i++) E[i] = 0; };
  P.janela = () => { base('tabua'); const p = lut([[196, 100, 60], [246, 172, 92], [255, 224, 146], [255, 242, 196], [255, 255, 240]]), m = pal([150, 98, 74]);
    ret(13, 13, 115, 115, 4, (i, k, d, nx, ny, X, Y) => { const z = Math.hypot((X - 64) / 64, (Y - 74) / 64); tom(p, .84 - .4 * z); pinta(i, k);
    E[i] = (.7 - .3 * z) * k; H[i] = 0; L[i] = .8; const f = mod(X - Y, 200);
    if (f > 30 && f < 42 || f > 48 && f < 52) { cor([255, 255, 250]); pinta(i, .3); } });
    const vara = (a, h = 4) => ret(...a, 1.5, (i, k, d, nx, ny) => { tom(m, .52 + .34 * quina(nx, ny, d, 3)); pinta(i, k); H[i] = h * sv(-.5, 3, d);
    E[i] *= 1 - Math.min(1, k); L[i] = .2; }); vara([60.5, 12, 67.5, 116], 3); vara([12, 58.5, 116, 65.5], 3); vara([8, 8, 120, 16]); vara([8, 8, 16, 120]);
    vara([112, 8, 120, 120]); vara([4, 111, 124, 121], 6); };

  // ============================ luzes ============================
  P.lamp_vidro = () => { const p = lut([[214, 104, 40], [255, 170, 74], [255, 220, 138], [255, 246, 206], [255, 255, 250]]);
    cada((i, u, v, x, y) => { const d = Math.hypot((x - 64) / 50, (y - 80) / 62); tom(p, 1.02 - .62 * d); poe(i); E[i] = clamp(1.05 - .5 * d, .3, 1); });
    L.fill(.7); const ch = lut([[255, 190, 80], [255, 240, 170], [255, 255, 255]]); folha(64, 100, -PI / 2, 36, 9, ch, .7, { nerv: 0, p: .6 });
    for (const a of [[3, 0, 3, 128], [125, 0, 125, 128], [0, 3, 128, 3], [0, 125, 128, 125]]) { risco(...a, 5, 5, FERRO, .3, .3, { luz: .3, h: 3, e: .001 });
    } };
  const lanterna = (p, tinta, q, s) => () => { cada((i, u, v, x, y) => { const f = mod(y - 4, 12.8) / 12.8, dx = (x - 64) / 34, c = 1 - Math.min(1, dx * dx);
    tom(p, .34 + .34 * c + .12 * Math.sin(f * PI) - .22 * Math.abs(y - 64) / 64); poe(i); if (f < .1) som(i, .26); H[i] = 2 * Math.sin(f * PI);
    E[i] = .5 + .4 * c; }); L.fill(.12); if (q >= 0) letra(q, 47, 44, 34, 40, 3, tinta, .3, { e: .12 });
    for (const y0 of [24, 98]) ret(-4, y0, 132, y0 + 6, 0, (i, k) => { tom(tinta, .5); pinta(i, k); E[i] = .06; }); };
  P.lanterna_papel = lanterna(lut([[170, 24, 34], [232, 60, 40], [255, 122, 70], [255, 190, 120], [255, 244, 206]]),
    lut([[66, 16, 34], [104, 32, 44], [150, 60, 60]]), 0, 511);
  P.lanterna_azul = () => { lanterna(lut([[20, 74, 170], [40, 140, 226], [110, 210, 255], [186, 240, 255], [248, 255, 255]]),
    lut([[18, 40, 96], [34, 66, 130], [70, 110, 170]]), -1, 513)(); runaEm(1, 64, 64, 17, 2.6, lut([[18, 44, 110], [30, 66, 140]]), .4, { e: .12 }); };
  P.chama = () => { cada((i, u, v, x, y) => { const dx = x - 64, dy = y - 64, g = Math.atan2(dy, dx), r = Math.hypot(dx, dy), n = fb(u, v, 6, 515),
    z = r + 10 * Math.sin(g * 6 + r * .12) * sv(8, 40, r) - 16 * (n - .5); tom(FOGO, clamp(1.02 - z / 62, .12, 1)); poe(i);
    E[i] = clamp(1.05 - z / 110, .35, 1); }); L.fill(.05); };
  P.pocao = () => { const p = lut([[14, 92, 96], [30, 156, 126], [84, 214, 152], [168, 250, 186], [246, 255, 230]]);
    cada((i, u, v, x, y) => { const dx = x - 64, dy = y - 64, r = Math.hypot(dx, dy), g = Math.atan2(dy, dx),
    z = .5 + .5 * Math.sin(g * 2 + r * .16 + 1.5 * fb(u, v, 3, 517)); tom(p, .26 + .4 * deg(z, 3, .3) + .12 * sv(60, 0, r)); poe(i); E[i] = .3 + .3 * z; });
    L.fill(.9); for (const [x, y, m] of [[44, 46, 8], [84, 60, 11], [58, 88, 7], [96, 92, 5], [34, 74, 5], [72, 34, 5]]) {
    elipse(x, y, m, m, 0, (i, k, q) => { tom(p, .62 + .3 * sv(.6, 1, q)); pinta(i, k * (.35 + .6 * sv(.5, 1, q))); E[i] = .6;
    H[i] = 3 * Math.sqrt(1 - Math.min(1, q * q)); }); bola(x - m * .35, y - m * .38, m * .24, m * .18, 0, BRANCO, 1, { v: 0 }); } };

  // ============================ oficina e magia ============================
  P.bancada_topo = () => { const p = pal([210, 150, 96]); cor([110, 66, 52]); cada(i => poe(i));
    for (let j = 0; j < 4; j++) tabuaDe(-20 + .7, j * 32 + .7, 148, j * 32 + 31.3, p, 521 + j, { t: .48 + .05 * (j & 1) });
    ret(0, 0, 128, 128, 2, (i, k, d, nx, ny) => { if (d < 7) { tom(pal([146, 92, 66]), .5 + .34 * quina(nx, ny, Math.abs(d - 3.5), 3.5)); pinta(i, k);
    H[i] = 4; } });
    const papel = lut([[190, 170, 150], [234, 220, 196], [255, 250, 236]]);
      poli([[58, 20], [108, 28], [101, 74], [51, 66]].map(([x, y]) => [x + 2, y + 3]), (i, k) => som(i, .3 * k));
      poli([[58, 20], [108, 28], [101, 74], [51, 66]], (i, k, d) => { tom(papel, d < 1.5 ? .3 : .8); pinta(i, k); H[i] = 3; });
      const az = lut([[70, 110, 190], [110, 150, 220]]); aro(80, 47, 11, 1.4, az, { h: 3 }); risco(62, 32, 98, 38, .7, .7, az, .5);
      risco(58, 58, 94, 64, .7, .7, az, .5); L.fill(.16);
    risco(24, 104, 74, 92, 3.6, 3, pal([196, 130, 84]), .5, .56, { luz: .3, h: 5 });
      poli([[66, 84], [88, 79], [92, 97], [70, 102]], (i, k, d, X, Y) => { tom(FERRO, .56 - (Y - 90) * .02 + (d < 2 ? .16 : 0)); pinta(i, k); H[i] = 8;
      L[i] = .7; }); risco(18, 22, 40, 52, 2.6, 2.4, pal([200, 80, 70]), .5, .5, { luz: .3, h: 5 });
      risco(40, 52, 50, 66, 1.4, .8, FERRO, .7, .8, { h: 5, g: .7 }); };
  P.bancada_lado = () => { const p = pal([206, 146, 92]), e = pal([146, 92, 66]); cor([84, 50, 46]); cada(i => poe(i));
    for (let j = 0; j < 4; j++) tabuaDe(j * 32 + .5, 20, j * 32 + 31.5, 130, pal([176, 118, 80]), 525 + j, { vert: 1, t: .42 });
    for (const [x0, y0, x1, y1] of [[14, 30, 62, 70], [66, 30, 114, 70]]) { ret(x0 - 1, y0 - 1, x1 + 2, y1 + 3, 3, (i, k) => som(i, .4 * k));
    tabuaDe(x0, y0, x1, y1, p, 529 + x0, { r: 3, w: 4, h: 5 }); const x = (x0 + x1) / 2; bola(x, y0 + 21, 5, 4.4, 0, LATAO, .56, { v: .4, h: 4, g: .8 });
    } risco(26, 84, 26, 116, 2.2, 2.2, e, .5, .5, { luz: .3, h: 5 }); poli([[16, 78], [38, 78], [38, 88], [16, 88]],
    (i, k, d, X, Y) => { tom(FERRO, .7 - (Y - 78) * .035); pinta(i, k); H[i] = 7; });
    poli([[58, 80], [104, 80], [100, 96], [62, 90]], (i, k, d) => { tom(FERRO, d < 2 ? .8 : .56); pinta(i, k); H[i] = 5; });
    risco(58, 80, 50, 94, 4, 4, p, .5, .5, { luz: .3, h: 6 }); tabuaDe(-3, 0, 131, 19, p, 533, { h: 7, w: 4, t: .54 });
    for (const x of [0, 118]) tabuaDe(x, 17, x + 10, 131, e, 534, { vert: 1, h: 6 }); };
  P.forno_frente = () => { base('cantaria'); const arco = (m, y0) => (X, Y) => { const dx = Math.abs(X - 64), d = Y < 70 ? m - Math.hypot(dx, Y - 70) : m - dx;
    return Math.min(d, y0 - Y); }; const a1 = arco(46, 118), a2 = arco(33, 114);
    caixa(14, 20, 114, 122, (i, X, Y) => { const d = a1(X, Y); if (d < -.5 || a2(X, Y) > 0) return;
    const g = Math.atan2(Y - 70, X - 64), z = Y < 70 ? g * 5.1 : Y / 12, f = Math.abs(z - Math.floor(z) - .5) * 2, p = pal([214, 116, 88]);
    tom(p, .46 + .1 * (tab[(Math.floor(z) + 40) * 7 + (X > 64 ? 91 : 0)] - .5) * 2 + (d < 3 ? (Y < 70 ? .2 : 0) : 0) - (f > .86 ? .34 : 0)); pinta(i, d + .5);
    H[i] = f > .86 ? 3 : 5.4; });
    caixa(28, 34, 100, 116, (i, X, Y) => { const d = a2(X, Y); if (d < -.5) return;
      const u = X / S, v = Y / S, n = fb(u, v, 6, 537), h = (114 - Y) / 74 + .5 * (n - .5) + .5 * Math.abs(X - 64) / 40;
      tom(FOGO, clamp(1.08 - h * 1.05, .02, 1)); pinta(i, d + .5); if (d < 5) som(i, .5 * (1 - d / 5)); E[i] = clamp(1.1 - h, 0, 1) * sv(0, 6, d); H[i] = 0;
      L[i] = .05; }); for (const [x, y] of [[46, 108], [66, 111], [84, 107]]) {
      risco(x - 12, y + 2, x + 12, y - 2, 4.4, 4, lut([[60, 24, 30], [120, 46, 36], [220, 100, 50]]), .3, .6, { h: 4 });
      } for (const x of [40, 52, 64, 76, 88]) risco(x, 98, x, 116, 1.8, 1.8, FERRO, .16, .1, { luz: .1, h: 5, e: .001 });
      risco(32, 99, 96, 99, 2, 2, FERRO, .24, .2, { h: 5, e: .001 }); };
  // runas: traços retos e angulosos dentro de um quadrado [-1, 1]
  const RUNAS = [
    [[-.5, -1, -.5, .5], [-.5, .5, .1, 1], [-.5, -.4, .6, -.9], [.6, -.9, .6, -.1], [.2, .3, .7, .6]],
      [[.1, -1, .1, .2], [.1, .2, -.6, .8], [.1, -.5, .7, 0], [.7, 0, .7, .9], [-.7, -.6, -.3, -.2]],
    [[-.7, -.7, 0, -1], [0, -1, .2, .1], [.2, .1, -.6, .4], [-.6, .4, -.2, 1], [-.2, 1, .7, .7]],
      [[0, -1, .7, -.4], [.7, -.4, 0, .1], [0, .1, -.7, -.4], [0, .1, 0, 1], [-.5, .7, 0, 1]],
    [[-.6, -.9, .1, -.4], [.1, -.4, -.6, .2], [.1, -.4, .7, -.9], [.7, -.9, .7, .3], [-.1, .4, .3, 1], [.3, 1, .8, .7]],
      [[.6, -1, -.3, -.6], [-.3, -.6, .3, -.1], [.3, -.1, -.6, .3], [-.6, .3, .1, 1], [.7, .2, .7, .8]],
    [[-.7, 0, 0, -.9], [0, -.9, .7, 0], [-.3, .1, .3, .1], [0, .1, 0, .9], [0, .9, .6, .6]],
      [[-.6, -1, -.6, -.2], [-.6, -.2, .6, -.6], [.6, -.6, .2, .4], [.2, .4, -.7, .3], [.2, .4, .5, 1]]];
  const runaEm = (q, x, y, m, w, p, t, o = {}) => { for (const [a, b, c, d] of RUNAS[q % RUNAS.length]) risco(x + a * m, y + b * m, x + c * m, y + d * m, w, w,
    p, t, t, { luz: 0, ...o }); };
  const runaLuz = (q, x, y, m, w, p, e = 1) => { runaEm(q, x, y, m, w * 2.6, p, .3, { k: .28, e: e * .3 }); runaEm(q, x, y, m, w, p, .62, { e: e });
    runaEm(q, x, y, m, w * .45, p, .98, { e: e }); };
  const LUZ_AZUL = lut([[20, 66, 170], [40, 140, 240], [110, 214, 255], [196, 246, 255], [255, 255, 255]]),
    LUZ_ROXA = lut([[70, 30, 170], [120, 70, 240], [178, 130, 255], [222, 196, 255], [255, 255, 255]]),
    LUZ_RUBRA = lut([[140, 10, 30], [230, 40, 40], [255, 104, 70], [255, 190, 130], [255, 250, 226]]),
    LUZ_OURO = lut([[190, 100, 30], [244, 170, 50], [255, 222, 120], [255, 244, 190], [255, 255, 244]]);
  const anelLuz = (x, y, m, w, p, e = .9) => { elipse(x, y, m + w * 3, m + w * 3, 0,
    (i, k, q) => { const d = Math.abs(q * (m + w * 3) - m); if (d < w * 3) { tom(p, .4); pinta(i, .34 * (1 - d / w / 3));
    E[i] = Math.max(E[i], e * .4 * (1 - d / w / 3)); } if (d < w + .5) { tom(p, .66 + .3 * (1 - d / w)); pinta(i, Math.min(1, w + .5 - d));
    E[i] = Math.max(E[i], e); } }); };
  P.mesa_runas_topo = () => { const c = [92, 76, 128], p = pal(c, { luz: [210, 180, 255] }); cor([40, 30, 66]); cada(i => poe(i));
    bloco(.5, .5, 127.5, 127.5, p, { r: 6, w: 6, g: .4, h: 4, t: .44 }); anelLuz(64, 64, 50, 1.5, LUZ_ROXA); anelLuz(64, 64, 35, 1.1, LUZ_ROXA);
    for (let j = 0; j < 8; j++) { const a = j * PI / 4; runaLuz(j, 64 + 42.4 * Math.cos(a), 64 + 42.4 * Math.sin(a), 4.2, .9, LUZ_ROXA, .9); } for (let j = 0;
    j < 7; j++) { const a = j / 7 * PI2 - PI / 2, b = a + PI2 * 3 / 7; risco(64 + 34 * Math.cos(a), 64 + 34 * Math.sin(a), 64 + 34 * Math.cos(b),
    64 + 34 * Math.sin(b), 1, 1, LUZ_ROXA, .8, .8, { luz: 0, e: .8 }); } gema(64, 64, 9, 9, .39, 8, LUZ_AZUL, { e: .9 });
    for (const [x, y] of [[12, 12], [116, 12], [12, 116], [116, 116]]) rebite(x, y, 4, OURO); };
  P.mesa_runas_lado = () => { base('tijolo_umbral'); const p = pal([92, 76, 128], { luz: [210, 180, 255] });
    bloco(-6, 0, 134, 20, p, { r: 2, w: 5, h: 7, g: .4 }); bloco(-6, 110, 134, 128, p, { r: 2, w: 5, h: 7, g: .4 });
    ret(-4, 42, 132, 88, 0, (i, k, d) => { tom(p, d < 3 ? .7 : .26); pinta(i, k); H[i] = d < 3 ? 6 : 2; });
    for (let j = 0; j < 4; j++) runaLuz(j + 2, 16 + j * 32, 65, 11, 1.7, LUZ_ROXA, .95);
    risco(-4, 9, 132, 9, 1.6, 1.6, OURO, .6, .6, { h: 8, g: .8, luz: .3 }); };
  P.runa = () => { base('cantaria'); const p = pal([152, 160, 184]); ret(17, 13, 113, 115, 12, (i, k) => som(i, .4 * k));
    bloco(15, 11, 113, 113, p, { r: 12, w: 6, h: 6, s: 5 }); ret(24, 20, 104, 104, 9, (i, k, d) => { if (d < 2.6) { som(i, .3); H[i] -= 1; } });
    runaLuz(3, 64, 62, 27, 4, LUZ_AZUL); for (const [x, y] of [[33, 29], [95, 29], [33, 95], [95, 95]]) {
    poli([[x - 4, y], [x, y - 4], [x + 4, y], [x, y + 4]], (i, k) => { tom(LUZ_AZUL, .7); pinta(i, k); E[i] = .8 * k; }); } };
  P.runa_rubra = () => { base('tijolo_rubro'); const p = pal([112, 36, 48], { luz: [255, 180, 140] });
    poli([[64, 6], [120, 64], [64, 122], [8, 64]].map(([x, y]) => [x + 1, y + 3]), (i, k) => som(i, .4 * k));
    poli([[64, 6], [120, 64], [64, 122], [8, 64]], (i, k, d, X, Y) => {
    tom(p, .46 + (d < 5 ? (Y < 64 ? .3 : -.24) * (1 - d / 5) : 0) + (d > 9 && d < 11 ? -.24 : 0)); pinta(i, k); H[i] = 6 * sv(-.5, 5, d); });
    runaLuz(4, 64, 63, 24, 4, LUZ_RUBRA); };
  // emblema de viagem: gota-bússola com quatro pontas
  const emblema = (x, y, m, p, e) => { for (const [k, w] of [[1, .26], [.62, .22]]) for (let j = 0; j < 4;
    j++) { const a = j * PI / 2 + (k < 1 ? PI / 4 : 0) - PI / 2; const c = Math.cos(a), s = Math.sin(a);
    for (const z of [-1, 1]) poli([[x, y], [x + c * m * w * .8 - s * z * m * w * .6, y + s * m * w * .8 + c * z * m * w * .6], [x + c * m * k, y + s * m * k]],
    (i, q) => { tom(p, k < 1 ? .4 : z > 0 ? .95 : .62); pinta(i, q); E[i] = Math.max(E[i], e * q); }); } };
  P.pedra_viagem = () => { const p = pal([150, 162, 196], { luz: FRIA }); cor([72, 82, 130]); cada(i => poe(i));
    bloco(.5, .5, 127.5, 127.5, p, { r: 5, w: 6, h: 5, t: .48 }); ret(10, 10, 118, 118, 8,
    (i, k, d, nx, ny) => { tom(p, d < 3 ? .3 : .34 + .06 * ny); pinta(i, k); H[i] = 5 - 3 * sv(0, 3, d); }); anelLuz(64, 64, 43, 2.2, LUZ_AZUL);
    elipse(64, 64, 38, 38, 0, (i, k, q) => { tom(LUZ_AZUL, .1 + .3 * (1 - q)); pinta(i, .7 * k); E[i] = Math.max(E[i], .25 * (1 - q) + .1); });
    emblema(64, 64, 34, LUZ_AZUL, 1); for (const [x, y, q] of [[20, 20, 0], [108, 20, 1], [20, 108, 4], [108, 108, 5]]) runaLuz(q, x, y, 5, 1.1, LUZ_AZUL, .9);
    };
  // selo dos sete reinos: estrela de sete pontas em mármore e ouro
  const sete = (x, y, m, p, e) => { for (let j = 0; j < 7; j++) { const a = j / 7 * PI2 - PI / 2, b = a + PI / 7, c = a - PI / 7;
    for (const [g, t] of [[b, .95], [c, .56]]) poli([[x, y], [x + Math.cos(g) * m * .46, y + Math.sin(g) * m * .46],
    [x + Math.cos(a) * m, y + Math.sin(a) * m]], (i, q) => { tom(p, t); pinta(i, q); E[i] = Math.max(E[i], e * q); H[i] += 1; }); } };
  P.selo_topo = () => { const p = pal([250, 246, 250], { luz: FRIA }); cor([176, 150, 150]); cada(i => poe(i));
    bloco(.5, .5, 127.5, 127.5, p, { r: 5, w: 5, h: 4, g: .7, rn: .04 }); aro(64, 64, 54, 6, OURO, { h: 4 });
    elipse(64, 64, 50, 50, 0, (i, k, q) => { tom(pal([64, 76, 150]), .3 + .3 * (1 - q)); pinta(i, k); L[i] = .8; }); anelLuz(64, 64, 45, 1.2, LUZ_OURO, .8);
    sete(64, 64, 41, LUZ_OURO, .85); gema(64, 64, 11, 11, 0, 7, LUZ_AZUL, { e: .9 });
    for (const [x, y] of [[12, 12], [116, 12], [12, 116], [116, 116]]) rebite(x, y, 4.4, OURO); };
  P.selo_lado = () => { base('marmore_polido'); for (const y of [0, 112]) {
    ret(-4, y, 132, y + 16, 0, (i, k, d, nx, ny) => { tom(OURO, .54 + .34 * quina(0, ny, d, 5)); pinta(i, k); H[i] = 5 * sv(0, 4, d); L[i] = .85; });
    } ret(20, 26, 108, 102, 12, (i, k, d, nx, ny) => { if (d < 5) tom(OURO, .54 + .34 * quina(nx, ny, Math.abs(d - 2.5), 2.6));
    else tom(pal([58, 70, 142]), .46 + .06 * ny); pinta(i, k); H[i] = d < 5 ? 5 : 2; L[i] = .8; }); sete(64, 64, 29, LUZ_OURO, .8);
    for (const [x, y, q] of [[33, 39, 0], [95, 39, 2], [33, 89, 5], [95, 89, 6]]) runaLuz(q, x, y, 5, 1.1, LUZ_OURO, .8); };

  // ============================ móveis ============================
  const ferragem = (x0, y0, x1, y1, h = 7) => { ret(x0, y0 + 1, x1 + 1.5, y1 + 2, 1, (i, k) => som(i, .34 * k));
    ret(x0, y0, x1, y1, 1.5, (i, k, d, nx, ny) => { tom(LATAO, .52 + .36 * quina(nx, ny, d, 3)); pinta(i, k); H[i] = h * sv(-.5, 2.4, d); L[i] = .75; }); };
  P.bau_topo = () => { const p = pal([206, 134, 66]); cor([110, 62, 40]); cada(i => poe(i));
    for (let j = 0; j < 4; j++) tabuaDe(-10, j * 32 + .7, 138, j * 32 + 31.3, p, 541 + j, { t: .5 }); for (const x of [10, 102]) ferragem(x, -4, x + 16, 132);
    for (const x of [18, 110]) for (const y of [16, 48, 80, 112]) rebite(x, y, 3, OURO); };
  P.bau_lado = () => { const p = pal([206, 134, 66]); cor([110, 62, 40]); cada(i => poe(i));
    for (const [y0, y1] of [[0, 32], [32, 49], [56, 80], [80, 104], [104, 128]]) tabuaDe(-10, y0 + .7, 138, y1 - .7, p, 547 + y0, { t: .5 });
    for (const x of [8, 104]) { ferragem(x, -4, x + 16, 49); ferragem(x, 56, x + 16, 132); for (const y of [24, 40, 66, 92, 116]) rebite(x + 8, y, 3, OURO);
    } ferragem(-6, 56, 134, 62); ferragem(-6, 119, 134, 126); ferragem(-6, 44, 134, 49); };
  P.estante = () => { base('tabua_escura'); const cs = [[204, 62, 70], [64, 108, 206], [70, 156, 110], [232, 176, 74], [130, 80, 190], [236, 226, 206],
    [50, 130, 160], [216, 110, 60]].map(c => pal(c)), r = rngOf(551), m = pal([176, 116, 82]);
    for (const y0 of [6, 68]) { ret(5, y0, 123, y0 + 54, 1, (i, k, d, nx, ny, X, Y) => { cor([54, 32, 42]); pinta(i, k); H[i] = 0; }); let x = 7;
    while (x < 116) { const w = Math.min(7 + 7 * r() | 0, 121 - x), h = 34 + 15 * r(), p = cs[r() * 8 | 0], tomb = r() < .14 && x < 100, y1 = y0 + 53;
    if (w < 5) break; const t = .46 + .1 * r(), listra = r(); ret(x, y1 - h, x + w, y1, 1.6,
    (i, k, d, nx, ny, X, Y) => { const q = (X - x) / w, a = (Y - y1 + h) / h; tom(p, t + .26 * Math.sin(q * PI) - .1);
    if (listra < .7 && (Math.abs(a - .16) < .028 || Math.abs(a - .82) < .028)) tom(OURO, .6);
    else if (listra > .3 && a > .32 && a < .54 && q > .18 && q < .82) tom(OURO, .72 - .2 * q); pinta(i, k); H[i] = 3 + 2 * Math.sin(q * PI); L[i] = .2; });
    x += w + .6; } } for (const [a, b, c, d] of [[-2, 60, 130, 68], [-2, 122, 130, 131], [-2, -3, 130, 6]]) tabuaDe(a, b, c, d, m, 553, { h: 8 });
    for (const x of [-3, 123]) tabuaDe(x, -2, x + 8, 130, m, 554, { vert: 1, h: 9 }); };
  P.barril = () => { const p = pal([184, 126, 78]); for (let j = 0; j < 8;
    j++) tabuaDe(j * 16 + .4, -4, j * 16 + 15.6, 132, p, 561 + j * 2, { vert: 1, t: .44 + .1 * tab[j * 11 + 9], w: 2.4 });
    cada((i, u, v, x, y) => { som(i, .22 * Math.abs(y - 64) / 64); }); for (const y of [12, 50, 100]) {
    ret(-4, y - 1, 132, y + 15, 0, (i, k) => som(i, .34 * k)); ret(-4, y, 132, y + 12, 0,
    (i, k, d, nx, ny, X) => { tom(FERRO, .46 + .34 * quina(0, ny, d, 4) + .06 * Math.sin(X / S * PI2 * 2)); pinta(i, k); H[i] = 5 * sv(0, 3, d); L[i] = .6; });
    for (const x of [16, 80]) rebite(x, y + 6, 2.8, FERRO); } };
  P.barril_topo = () => { cor([72, 44, 48]); cada(i => poe(i)); const p = pal([196, 138, 88]);
    for (let j = 0; j < 5; j++) tabuaDe(j * 25.6 + .4, -4, j * 25.6 + 25.2, 132, p, 571 + j, { vert: 1, t: .46 });
    ret(0, 0, 128, 128, 2, (i, k, d, nx, ny) => { if (d < 13) { tom(d < 7 ? FERRO : pal([168, 112, 70]),
    .5 + .34 * quina(nx, ny, d < 7 ? Math.abs(d - 3.5) : d - 7, 3.6)); pinta(i, k); H[i] = 5; } else if (d < 19) som(i, .4 * (1 - (d - 13) / 6)); });
    bola(90, 40, 7, 7, 0, pal([120, 78, 58]), .4, { v: .3, h: 2 }); };
  P.caixote = () => { const p = pal([214, 168, 110]), q = pal([186, 132, 84]); cor([110, 70, 54]); cada(i => poe(i));
    for (let j = 0; j < 4; j++) tabuaDe(-6, j * 32 + .8, 134, j * 32 + 31.2, p, 581 + j, { t: .42 });
    caixa(6, 6, 122, 122, (i, X, Y) => { const e = Math.abs(X + Y - 128) * .7071, d = 9 - e, l = e; if (d < -4) return; const cima = X + Y < 128;
    if (d < -.5) { if (!cima) som(i, .3 * (1 + d / 4)); return; } const f = Math.abs(fb(X / S, Y / S, 4, 585) * 6 % 1 - .5) * 2;
    tom(q, .52 - .1 * sv(.7, 1, f) + (d < 3 ? (cima ? .3 : -.3) * (1 - d / 3) : 0)); pinta(i, d + .5); H[i] = 5 * sv(-.5, 3, d); });
    for (const [a, v] of [[[0, 0, 128, 17], 0], [[0, 111, 128, 128], 0], [[0, 0, 17, 128], 1], [[111, 0, 128, 128], 1]]) {
    ret(a[0] + 1, a[1] + 2, a[2] + 2, a[3] + 4, 1, (i, k) => som(i, .26 * k)); tabuaDe(...a, q, 587, { vert: v, h: 7, t: .55, w: 4 });
    } for (const x of [8.5, 119.5]) for (const y of [8.5, 119.5]) rebite(x, y, 3, FERRO); };
  P.cama_topo = () => { const p = pal([222, 82, 94]), w = pal([246, 244, 252], { luz: FRIA }), o = OURO;
    cada((i, u, v, x, y) => { const a = Math.abs(mod(x + y, 32) - 16), b = Math.abs(mod(x - y, 32) - 16), k = Math.min(a, b);
    tom(p, .4 + .2 * sv(0, 12, k) + .06 * (fb(u, v, 4, 591) - .5)); poe(i); H[i] = 3 * sv(0, 10, k); });
    for (let j = 0; j < 5; j++) for (let k = 0; k < 6; k++) bola(j * 32, k * 32 - 16, 1.8, 1.8, 0, o, .6, { v: .4 });
    ret(-4, 40, 132, 62, 0, (i, k, d, nx, ny, X, Y) => { tom(w, .5 + .2 * quina(0, ny, d, 6)); pinta(i, k); H[i] = 4 * sv(0, 6, d);
    if (Math.abs(Y - 54) < 1.4) { tom(p, .5); pinta(i, .9); } }); ret(0, 0, 128, 44, 0, (i, k) => { tom(w, .36); pinta(i, k); H[i] = 1; });
    ret(10, 7, 118, 41, 14, (i, k, d, nx, ny, X, Y) => { tom(w, .56 + .32 * quina(nx, ny, d, 13) - .07 * Math.exp(-Math.pow((X - 64 + Y * .4) / 18, 2)));
    pinta(i, k); H[i] = 6 * sv(0, 14, d); }); };
  P.cama_lado = () => { const p = pal([222, 82, 94]), w = pal([246, 244, 252]);
    cada((i, u, v) => { const d = .5 + .5 * Math.sin(u * PI2 * 4 + .6 * Math.sin(v * 9)); tom(p, .36 + .26 * d); poe(i); H[i] = 2.6 * d; });
    for (const y of [80, 85]) risco(-4, y, 132, y, 1.1, 1.1, OURO, .6, .6, { luz: 0 }); ret(-4, 60, 132, 66, 0, (i, k) => { tom(w, .5); pinta(i, k); }); };
  P.feno = () => { const p = lut([[156, 88, 40], [210, 146, 54], [246, 204, 96], [255, 232, 146], [255, 252, 220]]); enche(p, .34, 5, .1, 601);
    const r = rngOf(602); for (let q = 0; q < 330; q++) { const x = r() * S, y = r() * S, a = (r() - .5) * .7 + (r() < .5 ? 0 : PI), l = 12 + 16 * r();
    risco(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1.3, .7, p, .2 + .44 * q / 330 + .2 * r(), .3 + .5 * q / 330, { luz: .08, h: 1 + 2 * q / 330 });
    } const c = pal([196, 84, 66]); for (const x of [32, 96]) { ret(x - 5, -4, x + 8, 132, 0, (i, k) => som(i, .3 * k));
    ret(x - 5, -4, x + 5, 132, 0, (i, k, d, nx, ny, X, Y) => { const f = mod(Y + (X - x) * 1.2, 9) / 9;
    tom(c, .42 + .28 * Math.sin(f * PI) + .2 * quina(nx, 0, d, 4)); pinta(i, k); H[i] = 4; }); } };
  P.feno_topo = () => { const p = lut([[156, 88, 40], [210, 146, 54], [246, 204, 96], [255, 232, 146], [255, 252, 220]]); enche(p, .26, 5, .1, 603);
    const r = rngOf(604); for (let q = 0; q < 330; q++) { const x = r() * S, y = r() * S, t = .34 + .3 * q / 330, m = 3 + 1.8 * r();
    if (q % 5 === 0) { const a = r() * PI2; risco(x, y, x + Math.cos(a) * 13, y + Math.sin(a) * 13, 1.7, 1.1, p, t, t + .2, { luz: .1, h: 3 }); continue;
    } bola(x, y, m, m * .92, 0, p, t + .06, { v: .26, h: 2 }); bola(x + .3, y + .3, m * .46, m * .42, 0, p, t - .24, { v: -.16 }); } };
  const ABO = lut([[142, 50, 28], [206, 92, 30], [248, 146, 44], [255, 196, 88], [255, 242, 186]]);
  P.abobora_topo = () => { cada((i, u, v, x, y) => { const dx = x - 64, dy = y - 64, r = Math.hypot(dx, dy), l = Math.abs(Math.sin(Math.atan2(dy, dx) * 5));
    tom(ABO, .3 + .28 * Math.pow(l, .6) + .14 * sv(80, 10, r) - .2 * sv(24, 8, r)); poe(i); H[i] = 4 * Math.pow(l, .5) * sv(6, 40, r); }); L.fill(.3);
    const c = pal([112, 150, 84]); for (let j = 0; j < 6; j++) folha(64, 64, j / 6 * PI2 + .3, 24, 6, HASTE, .4, { h: 3 });
    bola(64, 64, 10, 9, 0, c, .4, { v: .3, h: 5 }); bola(66, 61, 6, 5.4, 0, c, .66, { v: .3, h: 3 }); };
  P.lanterna_abobora = () => { cada((i, u, v, x, y) => { const f = mod(x + 12.8, 25.6) / 25.6, l = Math.sin(f * PI);
    tom(ABO, .28 + .34 * Math.pow(l, .7) - .16 * Math.abs(y - 56) / 72); poe(i); H[i] = 4 * Math.pow(l, .6); }); L.fill(.3);
    const luzR = (i, k, Y) => { tom(LUZ_OURO, .5 + .4 * sv(30, 100, Y)); pinta(i, k); E[i] = .95 * k; H[i] = 0; };
    const V = [[[26, 40], [54, 50], [50, 62], [32, 58]], [[102, 40], [74, 50], [78, 62], [96, 58]], [[64, 62], [70, 73], [58, 73]]];
    for (const p of V) { const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length;
    poli(p.map(([x, y]) => [x + (x - cx) * .22, y + (y - cy) * .3 - 1]), (i, k) => { tom(ABO, .06); pinta(i, k); }); poli(p, (i, k, d, X, Y) => luzR(i, k, Y));
    }
    caixa(20, 70, 108, 114, (i, X, Y) => { const dx = Math.abs(X - 64), den = p => 7 * sv(.18, .3, p) * sv(.82, .7, p),
      d = Math.min(Y - 82 + dx * dx * .004 - den(mod(X + 2, 24) / 24), 104 - dx * dx * .013 - den(mod(X + 14, 24) / 24) - Y, (40 - dx) * .8);
      if (d > -3.4) { tom(ABO, .06); pinta(i, Math.min(1, d + 3.9)); } if (d > -.5) luzR(i, Math.min(1, d + .5), Y); }); };
  P.vaso = () => { const p = pal([92, 142, 214], { luz: FRIA }), w = pal([240, 244, 254], { luz: FRIA });
    cada((i, u, v, x, y) => { const c = 1 - Math.pow(Math.abs(x - 64) / 44, 2), l = .44 + .16 * c; let q = p, t = l;
    const o = y - 84 - 5 * Math.sin(x / S * PI2 * 4), o2 = y - 96 - 5 * Math.sin(x / S * PI2 * 4 + 1.6);
    if (y > 56 && y < 64) { q = w; t = l + .06; } if (Math.abs(y - 60) < 1.4) q = p;
    if (Math.abs(o) < 3.4) { q = w; t = l + .08; } if (Math.abs(o2) < 1.4) { q = w; t = l; } if (y > 112) { q = w; t = l - .06; } tom(q, t); poe(i); });
    for (let j = 0; j < 4; j++) florzinha(j * 32 + 16, 73, 5, j, w, [255, 206, 90]); L.fill(.85);
    risco(42, 66, 42, 78, 2.2, 1.6, w, .98, .98, { k: .6, luz: 0 }); risco(42, 86, 42, 104, 1.8, 1, w, .98, .98, { k: .4, luz: 0 }); };
  P.vaso_topo = () => { const p = pal([92, 142, 214], { luz: FRIA }); enche(p, .5, 3, .04, 611); L.fill(.8);
    for (const [m, t] of [[46, .86], [38, .3], [34, .04]]) elipse(64, 64, m, m, 0,
    (i, k, q, dx, dy) => { tom(p, t + .1 * dy / m); pinta(i, k); if (t < .1) H[i] = -3; }); };
  P.escada_mao = () => { recorte([196, 146, 98]); const p = pal([204, 150, 100]);
    for (let j = 0; j < 4; j++) { const y = j * 32 + 16; ret(16, y - 5, 112, y + 5, 3,
    (i, k, d, nx, ny) => { tom(p, .48 + .34 * quina(nx, ny, d, 4)); pinta(i, k); H[i] = 3; });
    } for (const x of [12, 100]) { tabuaDe(x, -3, x + 16, 131, p, 621, { vert: 1, h: 5, t: .54, w: 4 });
    for (let j = 0; j < 4; j++) rebite(x + 8, j * 32 + 16, 3, FERRO); } };
  P.quadro_missoes = () => { base('tabua_escura'); const pp = lut([[172, 134, 104], [224, 196, 154], [252, 238, 206], [255, 250, 232], [255, 255, 250]]),
    t2 = lut([[92, 66, 70], [130, 100, 96]]), cera = [[206, 40, 56], [54, 104, 204], [236, 178, 60]].map(c => pal(c));
    ret(8, 8, 120, 120, 3, (i, k, d, nx, ny, X, Y) => { tom(pal([196, 144, 98]), .42 + .12 * (vn(X / S, Y / S, 30, 631) - .5)); pinta(i, k);
    if (d < 5) som(i, .4 * (1 - d / 5)); H[i] = 1; });
    const folhaP = (x, y, w, h, a, q, sel) => { const c = Math.cos(a), s = Math.sin(a),
      R4 = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([p, r]) => [x + p * c - r * s, y + p * s + r * c]);
      poli(R4.map(([a2, b]) => [a2 + 2, b + 3]), (i, k) => som(i, .34 * k));
      poli(R4, (i, k, d, X, Y) => { tom(pp, .56 + .14 * (y - Y) / h - (d < 1.2 ? .2 : 0)); pinta(i, k); H[i] = 3; });
      const at = (p, r) => [x + p * c - r * s, y + p * s + r * c]; if (sel >= 0) { const [a1, b1] = at(0, -h * .3);
      if (sel === 0) emblema(a1, b1, w * .5, lut([[120, 60, 60], [180, 90, 80], [220, 140, 110]]), 0);
      else elipse(a1, b1, w * .42, w * .42, 0, (i, k, z) => { tom(t2, z < .7 ? .2 : .8); pinta(i, k * .7); }); } for (let j = 0; j < 4;
      j++) { const r = h * (.1 + j * .2), l = w * (.76 - (j === 3 ? .5 : .12 * (j % 2))), [a1, b1] = at(-w * .74, r), [a2, b2] = at(-w * .74 + l * 1.7, r);
      risco(a1, b1, a2, b2, .9, .9, t2, .5, .5, { k: .8, luz: 0 }); } const [px, py] = at(0, -h + 3); bola(px, py, 3.4, 3.4, 0, cera[q], .56, { v: .4, h: 4 });
      if (q === 0) { const [sx, sy] = at(w * .6, h * .72); bola(sx, sy, 5, 5, 0, cera[0], .5, { v: .34, h: 3 }); } };
    folhaP(36, 38, 18, 23, -.08, 1, 1); folhaP(88, 34, 22, 17, .06, 2, -1); folhaP(38, 90, 20, 20, .07, 2, -1); folhaP(86, 84, 20, 27, -.05, 0, 0);
      const m = pal([150, 98, 72]); for (const [a, v] of [[[-2, -2, 130, 10], 0], [[-2, 118, 130, 130], 0], [[-2, -2, 10, 130], 1],
      [[118, -2, 130, 130], 1]]) tabuaDe(...a, m, 633, { vert: v, h: 6, t: .54, w: 4 });
      for (const x of [5, 123]) for (const y of [5, 123]) rebite(x, y, 3.4, OURO); };
  AJ.vitral = AJ.shoji = AJ.janela = AJ.runa = AJ.runa_rubra = AJ.pedra_viagem = AJ.selo_topo = AJ.selo_lado = AJ.quadro_missoes = AJ.vaso = AJ.vaso_topo = AJ.lanterna_abobora = AJ.forno_frente = AJ.mesa_runas_topo = AJ.mesa_runas_lado = AJ.estante = AJ.bancada_topo = AJ.bancada_lado = AJ.cama_topo = AJ.cama_lado = AJ.barril = AJ.barril_topo = AJ.lamp_vidro = AJ.lanterna_papel = AJ.lanterna_azul = AJ.chama = AJ.pocao = AJ.vidro = AJ.abobora_topo = [0];

  // ============================ portais (o shader anima; aqui vai a base, que ladrilha) ============================
  const portal = (p, s, o = {}) => () => { cada((i, u, v, x, y) => { const a = fb(u, v, 2, s), b = fb(u + .11, v + .37, 2, s + 4), du = (a - .5) * .7,
    dv = (b - .5) * .7, n = vn(u + du, v + dv, 3, s + 8) * .7 + .3 * vn(u + dv, v - du, 5, s + 9), q = n * 4.5, f = Math.abs(q - Math.floor(q) - .5) * 2;
    let t = .2 + .4 * n + .42 * Math.pow(1 - f, 2.4); if (o.chuvisco) { const l = Math.floor(y / 4), z = tab[(x >> 3) * 13 + l * 211 + s & 65535],
    g = tab[l * 97 + s & 65535]; t = t * .8 + (g > .72 && z > .5 ? .34 : 0) - (y % 4 < 1 ? .16 : 0); } tom(p, t); poe(i); E[i] = clamp(.42 + .6 * t, 0, 1); });
    L.fill(.5); const r = rngOf(s); for (let j = 0; j < 7; j++) estrela(r() * S, r() * S, 4 + 6 * r(), 1, [255, 255, 255], 1); };
  P.portal_veu = portal(lut([[26, 30, 120], [40, 96, 214], [90, 186, 255], [180, 240, 255], [255, 255, 255]]), 641);
  P.portal_rubro = portal(lut([[70, 6, 34], [164, 18, 44], [246, 66, 54], [255, 160, 90], [255, 246, 200]]), 643);
  P.portal_neon = portal(lut([[44, 12, 96], [130, 30, 190], [236, 84, 250], [110, 232, 255], [250, 255, 255]]), 645, { chuvisco: 1 });

  // ============================ estandartes ============================
  // pano com barra dourada e pontas; corte: 0 = rabo de andorinha, 1 = três pontas, 2 = ponta única, 3 = arredondado
  const estandarte = (c, franja, corte, brasao, o = {}) => () => {
    const p = pal(c, o); recorte(c); const fim = x => { const a = Math.abs(x - 64) / 50;
      return corte === 0 ? 102 + 20 * a : corte === 1 ? 121 - 17 * Math.abs(mod((x - 14) / 33.34, 1) - .5) * 2 : corte === 2 ? 123 - 26 * a : 122 - 20 * a * a;
      };
    caixa(12, 6, 116, 126, (i, X, Y) => { const f = fim(X), d = Math.min(X - 14, 114 - X, f - Y); if (d < -.5) return;
      const w = .5 + .5 * Math.sin((X - 64) * .16 + 1.1 + .5 * Math.sin(Y * .04)); tom(p, .4 + .22 * w * (.4 + .6 * Y / S) - .1 * sv(24, 8, Y));
      let borda = d < 6.5; if (borda) tom(franja, .42 + .3 * w + (d < 1.5 ? .1 : 0)); else if (d < 8) tom(p, .14);
      else if (d > 10 && d < 11.4) tom(franja, .4 + .2 * w); pinta(i, d + .5); H[i] = 3 * w; L[i] = borda ? .5 : .14; });
    brasao(64, 56, 27); const m = pal([150, 98, 70]); ret(7, 3, 121, 11, 3.6,
      (i, k, d, nx, ny) => { tom(m, .52 + .36 * quina(nx, ny, d, 4)); pinta(i, k); H[i] = 6; });
      for (const x of [6, 122]) bola(x, 7, 5.4, 5.4, 0, OURO, .56, { v: .4, h: 6, g: .8 });
      for (const x of [30, 64, 98]) ret(x - 3, 2, x + 3, 14, 1, (i, k, d, nx) => { tom(franja, .5 + .3 * quina(nx, 0, d, 3)); pinta(i, k); H[i] = 7; });
  };
  // Solária: sol de raios alternados atravessado por uma espada
  P.estandarte_solaria = estandarte([50, 100, 212], OURO, 0, (x, y, m) => {
    for (let j = 0; j < 16; j++) { const a = j / 16 * PI2; folha(x + Math.cos(a) * m * .4, y + Math.sin(a) * m * .4, a, m * (j & 1 ? .42 : .66), m * .1, OURO,
    .6, { nerv: 0, p: .5 }); } bola(x, y, m * .5, m * .5, 0, OURO, .58, { v: .3 }); aro(x, y, m * .5, 2, OURO);
    const b = lut([[120, 140, 190], [200, 214, 240], [255, 255, 255]]);
    poli([[x - 3.4, y - 14], [x, y - 25], [x + 3.4, y - 14], [x + 3, y + 14], [x - 3, y + 14]], (i, k, d, X) => { tom(b, X < x ? .95 : .4); pinta(i, k); });
    risco(x - 10, y + 15, x + 10, y + 15, 2.2, 2.2, pal([200, 60, 70]), .5, .5, { luz: .3 }); risco(x, y + 16, x, y + 24, 1.8, 1.8, pal([200, 60, 70]), .5);
    bola(x, y + 26, 3, 3, 0, OURO, .6); }, { luz: [200, 226, 255] });
  // Sylvaren: árvore de copa em três folhas dentro de um anel de raízes
  P.estandarte_sylva = estandarte([50, 150, 98], lut([[120, 130, 70], [190, 200, 110], [236, 240, 170], [255, 255, 220]]), 3,
    (x, y, m) => { const p = lut([[180, 190, 110], [226, 236, 160], [250, 255, 214]]); curva(x, y + m * .9, x - 2, y + m * .3, x, y - m * .1, 3.4, 2, p, .5);
    for (const z of [-1, 1]) { curva(x, y + m * .5, x + z * m * .3, y + m * .3, x + z * m * .5, y - m * .02, 2, 1.2, p, .5);
    curva(x, y + m * .84, x + z * m * .5, y + m * .8, x + z * m * .9, y + m * .4, 1.8, .8, p, .4);
    folha(x + z * m * .26, y + m * .2, z > 0 ? -.75 : PI + .75, m * .95, m * .24, p, .6);
    folha(x + z * m * .14, y + m * .02, z > 0 ? -1.1 : PI + 1.1, m * 1.02, m * .2, p, .7); } folha(x, y + m * .06, -PI / 2, m * 1.12, m * .25, p, .8); });
  // Brasaforja: engrenagem com martelo
  P.estandarte_forja = estandarte([196, 112, 48], lut([[60, 44, 56], [96, 74, 80], [150, 120, 116], [220, 190, 170]]), 1,
    (x, y, m) => { engren(x, y, m, 10, .1, LATAO, { t: .62, raios: 6, h: 2 }); const c = lut([[60, 40, 52], [110, 80, 84], [180, 150, 140]]);
    risco(x - 14, y + 17, x + 8, y - 8, 3, 3, c, .3, .5, { luz: .3 }); poli([[x - 2, y - 14], [x + 9, y - 24], [x + 24, y - 8], [x + 13, y + 3]],
    (i, k, d) => { tom(FERRO, d < 2 ? .9 : .56); pinta(i, k); }); });
  // Nívea: floco de cristal
  P.estandarte_nivea = estandarte([140, 200, 246], lut([[120, 150, 200], [186, 214, 240], [240, 250, 255], [255, 255, 255]]), 2,
    (x, y, m) => { const p = lut([[90, 140, 220], [200, 228, 255], [255, 255, 255]]);
    for (let j = 0; j < 6; j++) { const a = j * PI / 3 + PI / 6, c = Math.cos(a), s = Math.sin(a); risco(x, y, x + c * m, y + s * m, 2.3, 1.8, p, .85);
    for (const [k, l] of [[.45, .36], [.7, .24]]) for (const z of [-1, 1]) risco(x + c * m * k, y + s * m * k, x + c * m * k + Math.cos(a + z * 1.05) * m * l,
    y + s * m * k + Math.sin(a + z * 1.05) * m * l, 1.7, 1.2, p, .85); poli([[x + c * m * 1.02 - s * 3.4, y + s * m * 1.02 + c * 3.4],
    [x + c * m * 1.24, y + s * m * 1.24], [x + c * m * 1.02 + s * 3.4, y + s * m * 1.02 - c * 3.4], [x + c * m * .86, y + s * m * .86]],
    (i, k) => { tom(p, .95); pinta(i, k); }); } gema(x, y, 7.5, 7.5, 0, 6, lut([[40, 90, 200], [90, 160, 240], [180, 226, 255], [255, 255, 255]]), {}); },
    { luz: FRIA });
  // Miragem: lua crescente com uma gota d'água sobre as dunas
  P.estandarte_miragem = estandarte([246, 188, 74], lut([[20, 90, 110], [34, 140, 156], [90, 206, 200], [200, 250, 236]]), 3,
    (x, y, m) => { const p = lut([[14, 82, 110], [26, 130, 150], [80, 196, 196]]);
    elipse(x, y - 2, m * .92, m * .92, 0, (i, k, q, dx, dy) => { const e = Math.hypot(dx - m * .3, dy + m * .2) - m * .72; if (e < -.5) return;
    tom(p, .4 - .24 * dy / m); pinta(i, k * Math.min(1, e + .5)); }); caixa(x, y - m, x + m, y + m * .3,
    (i, X, Y) => { const dx = X - x - m * .3, dy = Y - y + m * .06, g = clamp((dy + m * .52) / (m * .52), 0, 1),
    d = dy > 0 ? m * .22 - Math.hypot(dx, dy) : m * .22 * Math.sqrt(g) * g - Math.abs(dx); if (d < -.5 || dy < -m * .52) return;
    tom(p, .56 - dx * .02 - dy * .012); pinta(i, Math.min(1, d + .5)); });
    for (const [d, t] of [[0, .3], [7, .6]]) curva(x - m, y + m * 1.02 + d, x - m * .1, y + m * .66 + d, x + m, y + m * 1.08 + d, 2, 2, p, t); });
  // Hanamori: flor de cerejeira sobre círculo claro
  P.estandarte_hana = estandarte([214, 50, 64], lut([[60, 34, 48], [100, 60, 70], [170, 120, 116], [240, 200, 180]]), 0,
    (x, y, m) => { elipse(x, y, m, m, 0, (i, k, q, dx, dy) => { tom(CREME, .7 - .2 * dy / m); pinta(i, k); }); aro(x, y, m, 2.4, OURO);
    sakura(x, y, m * .84, -PI / 2 + PI / 5 * 0, SAK, .44, 3); });
  P.noren = () => { const p = pal([44, 66, 140], { luz: [200, 220, 255] }), w = lut([[190, 200, 230], [236, 240, 252], [255, 255, 255]]);
    recorte([44, 66, 140]); for (let j = 0; j < 3; j++) { const x0 = 4 + j * 40.4;
    caixa(x0, 8, x0 + 40, 118, (i, X, Y) => { const z = (j - 1) * .05 * (Y - 8),
    d = Math.min(X - x0 - 1 - .02 * Y, x0 + 39 - .02 * Y - X, 112 + 3 * Math.sin((X - x0) * .3 + j) - Y); if (d < -.5) return;
    const q = .5 + .5 * Math.sin((X - x0) * .3 + 1); tom(p, .38 + .2 * q * Y / S); if (Y > 98 && Y < 102) tom(w, .4 + .3 * q); pinta(i, d + .5); H[i] = 3 * q;
    }); letra([2, 6, 0][j], x0 + 7, 36, 26, 36, 2.6, w, .6); } ret(0, 4, 128, 11, 3,
    (i, k, d, nx, ny) => { tom(pal([170, 116, 80]), .52 + .34 * quina(nx, ny, d, 3.5)); pinta(i, k); H[i] = 6; }); };

  // ============================ telhados (v = 0 é a cumeeira; as telhas descem com v) ============================
  // telha em escama de ponta redonda, cada fiada por cima da de baixo
  const telhas = (ps, junta, s, o = {}) => { const nl = o.nl || 4, nc = o.nc || 4, hh = S / nl, w = S / nc; cor(junta); cada(i => poe(i)); L.fill(o.g ?? .3);
    const r = rngOf(s); for (let j = nl; j >= -1; j--) { for (let k = 0; k < nc;
    k++) { const jj = mod(j, nl), x0 = k * w + (jj & 1 ? w / 2 : 0), y0 = j * hh, q = tab[jj * 37 + k * 91 + s], p = ps[q * ps.length | 0],
    t = .44 + .16 * (tab[jj * 53 + k * 17 + s] - .5), y1 = y0 + hh + w * .3; if (y1 < 0 || y0 > S) continue;
      const forma = (X, Y, e) => { const dx = Math.abs(X - x0 - w / 2), m = w / 2 - .7 + e, yc = y1 - m * .62;
        return Y < yc ? m - dx : (1 - Math.hypot(dx / m, (Y - yc) / (m * .62))) * m * .8; };
      const pinte = (a, b, f) => { for (let y = Math.max(0, Math.floor(a)); y < Math.min(S, Math.ceil(b)); y++) for (let x = Math.floor(x0 - 2);
        x < x0 + w + 2; x++) f(y << 7 | (x & 127), x + .5, y + .5); };
      pinte(y0 + hh * .7, y1 + 5, (i, X, Y) => { const d = forma(X, Y - 3.4, 1); if (d > 0) som(i, .42 * Math.min(1, d / 3)); });
        pinte(y0 - 2, y1 + 1, (i, X, Y) => { const d = forma(X, Y, 0); if (d < -.5) return; const u = (X - x0) / w - .5, v = (Y - y0) / (y1 - y0);
        tom(p, t + .24 * (v - .5) + .15 * Math.cos(u * PI * 1.1) - .1 + (d < 2.6 && v > .5 ? .2 : 0) - .12 * u + (o.risca ? .05 * Math.sin(X * 1.7) : 0));
        pinta(i, d + .5); H[i] = 2 + 3 * v + 2 * Math.cos(u * PI) * .6; if (v < .34) som(i, .3 * (1 - v / .34)); }); } } };
  P.telha_azul = () => { const l = [206, 232, 255]; telhas([pal([66, 118, 216], { luz: l }), pal([80, 136, 228], { luz: l }), pal([54, 102, 200], { luz: l }),
    pal([84, 124, 210], { luz: l })], [24, 40, 104], 651, { g: .4 }); };
  P.telha_vermelha = () => telhas([pal([216, 90, 72]), pal([230, 110, 78]), pal([196, 74, 70]), pal([224, 98, 84])], [96, 28, 44], 653);
  P.telha_verde = () => telhas([pal([72, 158, 122]), pal([92, 176, 130]), pal([56, 138, 120]), pal([84, 164, 140])], [20, 66, 74], 655, { g: .4 });
  // telhado de casa japonesa: canais em meia-cana com capas redondas na ponta de cada fiada
  P.telha_preta = () => { const p = pal([82, 88, 116], { luz: [206, 220, 255] }), nl = 4, w = 32, hh = 32; L.fill(.5);
    cada((i, u, v, x, y) => { const c = mod(x, w) - w / 2, yy = mod(y, hh), cana = Math.abs(c) < 8; let t, h;
    if (cana) { t = .5 + .26 * Math.cos(c / 8 * PI * .5) - .02 * c; h = 5 * Math.sqrt(1 - c * c / 70); } else { const e = (Math.abs(c) - 8) / 8;
    t = .26 + .2 * e; h = 1 + e * .4; } const f = yy / hh; t += .12 * (f - .5); if (f > .9) t += .16; if (f < .1) t -= .26 * (1 - f / .1); tom(p, t); poe(i);
    H[i] = h + f * 2; }); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { const x = k * w + w / 2, y = j * hh + 27;
    elipse(x, y + 1.6, 8.6, 8.2, 0, (i, q) => som(i, .34 * q)); elipse(x, y, 7.6, 7.2, 0,
    (i, q, d, dx, dy) => { tom(p, d > .72 ? .72 - .02 * dy : d > .4 ? .4 : .6); pinta(i, q); H[i] = 7; }); } };
  P.telha_cobre = () => { const p = lut([[40, 104, 112], [66, 152, 146], [110, 198, 174], [172, 234, 206], [240, 255, 242]]);
    cada((i, u, v, x, y) => { const c = mod(x + 16, 32), k = Math.floor((x + 16) / 32) & 3, yo = k & 1 ? 32 : 0, f = mod(y + yo, 64);
    let t = .46 + .1 * (tab[k * 31 + (Math.floor((y + yo) / 64) & 1) * 7 + 657] - .5) + .12 * (fb(u, v, 4, 658) - .5) + .1 * (f / 64 - .5), h = 1;
    const e = Math.min(c, 32 - c); if (e < 4) { t = .5 + .34 * (c < 16 ? -(c / 4 - .2) : (32 - c) / 4) + .1; h = 1 + 4 * Math.sqrt(1 - e * e / 17);
    } else if (f < 2.4) t -= .3; else if (f > 61) t += .2; tom(p, t); poe(i); H[i] = h; }); L.fill(.45); const r = rngOf(659);
    for (let q = 0; q < 12; q++) { const x = r() * S, y = r() * S; risco(x, y, x, y + 14 + 18 * r(), 2, .4, q & 1 ? COBRE : p, .5, .6, { k: .4 }); } };
  P.telha_neve = () => { telhas([pal([92, 124, 176], { luz: FRIA }), pal([108, 140, 190], { luz: FRIA })], [40, 60, 116], 661); const r = rngOf(662);
    for (let j = 0; j < 4; j++) for (let q = 0; q < 15; q++) { const x = (q + r()) / 15 * S, y = j * 32 + 2 + 9 * r(), m = 9 + 6 * r();
    bola(x, y, m, m * .74, 0, NEVE, .56, { v: .26, h: 4, b: .2 }); } for (let q = 0; q < 26; q++) { const m = 6 + 8 * r();
    bola(r() * S, r() * S, m, m * .6, 0, NEVE, .62, { v: .2, h: 4 }); } };
  P.telha_palha = () => { const p = lut([[142, 86, 50], [192, 136, 68], [232, 188, 104], [252, 224, 152], [255, 250, 220]]); enche(p, .3, 4, .1, 663);
    const r = rngOf(664); for (let j = 3; j >= -1; j--) { for (let q = 0; q < 95;
    q++) { const x = r() * S, y0 = j * 32 - 4 + 5 * r(), l = 36 + 9 * r(), t = .34 + .26 * r();
    risco(x, y0, x + (r() - .5) * 7, y0 + l, 1.7, 1, p, t - .16, t + .2, { luz: .1, h: 2 + r() }); } for (let x = 0; x < S; x++) for (let k = 0; k < 6;
    k++) { const y = j * 32 + 32 + 34 - 32 + 4 + k + ((3 * tab[x * 3 + (j & 3) * 77]) | 0); if (y >= 0 && y < S && j < 3) som(y << 7 | x, .3 * (1 - k / 6));
    } } const c = pal([150, 92, 66]); for (const y of [30, 94]) { ret(-4, y, 132, y + 6, 0, (i, k) => som(i, .3 * k));
    risco(-4, y, 132, y, 2, 2, c, .5, .5, { luz: .3, h: 5 }); } };

  // ============================ outros ============================
  // ovo de dragão: escamas sobrepostas com brasa entre elas
  P.ovo_dragao = () => { const p = lut([[96, 12, 46], [160, 28, 56], [226, 72, 82], [255, 136, 110], [255, 224, 190]]); cor([255, 150, 60]);
    cada(i => { poe(i); E[i] = .8; }); L.fill(.6); for (let j = 8; j >= -1; j--) for (let k = 0; k < 8;
    k++) { const x = k * 16 + (mod(j, 8) & 1 ? 8 : 0) + 8, y = j * 16 + 6, t = .42 + .16 * (tab[mod(j, 8) * 19 + k * 7 + 671] - .5);
    caixa(x - 8.4, y - 8, x + 8.4, y + 14, (i, X, Y) => { const dx = (X - x) / 7.7, dy = (Y - y) / 13,
    d = Math.min((1 - dy) * 9 - 9 * Math.pow(Math.abs(dx), 3) * .8, (1 - Math.abs(dx)) * 8); if (d < -.5 || Math.abs(dx) > 1) return;
    tom(p, t + .26 * dy - .06 * dx + (d < 1.2 ? .22 : 0) + (Math.abs(dx) < .1 ? .1 : 0)); pinta(i, Math.min(1, d + .5)); E[i] = 0;
    H[i] = 2 + 3 * dy - dx * dx * 2; }); } };
  // pá de moinho: lona presa em treliça
  P.helice = () => { recorte([250, 240, 220]); const p = pal([250, 240, 220]), m = pal([178, 122, 84]);
    caixa(0, 0, 128, 128, (i, X, Y) => { const d = Math.min(X - 14, 114 - X, 126 - Y, Y - 2), w = .5 + .5 * Math.sin((Y - 8) / 28 * PI2 - 1.2),
    fio = 5 * w * Math.exp(-(X - 14) / 14); if (d < fio) return; tom(p, .42 + .2 * w + .05 * Math.sin(X * .2)); pinta(i, 1); H[i] = 3 * w;
    if (Math.abs(X - 86) < 6) { tom(pal([92, 160, 220]), .4 + .2 * w); pinta(i, .92); } });
    for (const y of [4, 32, 60, 88, 116]) risco(6, y, 122, y, 2.4, 2.4, m, .5, .5, { luz: .3, h: 5 });
    for (const x of [10, 64, 118]) risco(x, -4, x, 132, 3.4, 3.4, m, .54, .54, { luz: .3, h: 6 });
    for (const y of [32, 60, 88]) for (const x of [10, 64, 118]) rebite(x, y, 2.6, FERRO); };
  AJ.telha_neve = AJ.noren = AJ.helice = AJ.ovo_dragao = AJ.portal_veu = AJ.portal_rubro = AJ.portal_neon = [0];
    for (const k of ['solaria', 'sylva', 'forja', 'nivea', 'miragem', 'hana']) AJ['estandarte_' + k] = [0];
  AJ.telha_preta = AJ.friso_dourado = [.3]; for (const k of ['neve', 'umbral', 'astral', 'rubro', 'ceu']) AJ[`capim_${k}_lado`] = [0];

  // ============================ saída ============================
  // aproxima a média da textura da cor do bloco (o horizonte distante usa essa cor)
  const acerta = (c, k) => { let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < N; i++) { const a = A[i]; r += R[i] * a; g += G[i] * a; b += B[i] * a; n += a;
    } const f = (q, m) => clamp(1 + (q / Math.max(m / n, 1) - 1) * k, .72, 1.4), x = f(c[0], r), y = f(c[1], g), z = f(c[2], b);
    for (let i = 0; i < N; i++) { R[i] *= x; G[i] *= y; B[i] *= z; } };
  // tira as manchas do tamanho do ladrilho (divide cada canal pela média local, numa grade 8×8 suavizada): sem isto uma encosta inteira mostra a repetição
  const nivela = k => {
    const g = 8, c = S / g, W = new Float64Array(g * g), M = new Float64Array(g * g);
    for (const D of [R, G, B]) {
      M.fill(0); for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) M[(y / c | 0) * g + (x / c | 0)] += D[i] / (c * c);
      let m = 0; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { let q = 0;
        for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) q += M[(y + b & g - 1) * g + (x + a & g - 1)] * (a ? .25 : .5) * (b ? .25 : .5);
        W[y * g + x] = q; m += q / (g * g); }
      for (let y = 0, i = 0; y < S; y++) { const v = y / c - .5, b0 = Math.floor(v), fy = v - b0, r0 = (b0 & g - 1) * g, r1 = (b0 + 1 & g - 1) * g;
        for (let x = 0; x < S; x++, i++) { const u = x / c - .5, a0 = Math.floor(u), fx = u - a0, c0 = a0 & g - 1, c1 = a0 + 1 & g - 1,
        q = (W[r0 + c0] * (1 - fx) + W[r0 + c1] * fx) * (1 - fy) + (W[r1 + c0] * (1 - fx) + W[r1 + c1] * fx) * fy; D[i] *= 1 + (m / Math.max(q, 1) - 1) * k;
        } }
    }
  };
  const PLANAS = new Set(('rocha pedra_ceu pedra_astral rocha_rubra obsidiana basalto alicerce osso marmore gelo_azul gelo terra lama argila terra_umbral cinza cascalho areia neve nuvem musgo rocha_musgo reboco asfalto concreto '
    + 'caminho calcamento pedra_lisa arenito_liso capim_topo capim_umbral_topo capim_astral_topo capim_rubro_topo capim_ceu_topo feno_topo cobre_velho chapeu_rubro chapeu_lume').split(' '));
  const FUNDOS = new Set(['rocha', 'terra', 'cantaria', 'latao', 'latao_rebite', 'tabua_escura', 'concreto']);
  const LIVRE = new Set(['branco', 'rachadura', 'capim_lado']);      // sem correção de média
  // espalha a cor das folhas pelos buracos para a borda não ficar suja nos mipmaps
  const sangra = (Cc) => { let m = [0, 0, 0], n = 0; for (let i = 0; i < N; i++) if (A[i] > .5) { m[0] += R[i]; m[1] += G[i]; m[2] += B[i]; n++;
    } if (!n) return; m = m.map(q => q / n);
    let v = new Uint8Array(N); for (let i = 0; i < N; i++) v[i] = A[i] > .45 ? 1 : 0;
    for (let p = 0; p < 4; p++) { const w = v.slice(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; if (v[i]) continue;
      let r = 0, g = 0, b = 0, q = 0; for (let d = 0; d < 4; d++) { const X = x + (d === 0 ? 1 : d === 1 ? -1 : 0), Y = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
      if (X < 0 || Y < 0 || X >= S || Y >= S) continue; const j = Y * S + X;
      if (v[j]) { r += Cc[j * 4]; g += Cc[j * 4 + 1]; b += Cc[j * 4 + 2]; q++; } } if (q) { Cc[i * 4] = r / q; Cc[i * 4 + 1] = g / q; Cc[i * 4 + 2] = b / q;
      w[i] = 1; } } v = w; }
    for (let i = 0; i < N; i++) if (!v[i]) { Cc[i * 4] = m[0]; Cc[i * 4 + 1] = m[1]; Cc[i * 4 + 2] = m[2]; } };
  function pintaTextura(nome) {
    limpa(); const c = new Uint8ClampedArray(N * 4), m = new Uint8ClampedArray(N * 4), b = dono[nome];
    if (memo.has(nome) || FUNDOS.has(nome)) base(nome); else if (P[nome]) P[nome]();
      else { const q = pal(C(nome)); enche(q, .5, 4, .12, strSeed(nome) & 255); }
    if (PLANAS.has(nome)) nivela(.8);
    if (b && !LIVRE.has(nome)) acerta(b.tint && !nome.startsWith('terra') ? [212, 214, 208] : AJ[nome] ? AJ[nome][1] || b.col : b.col,
      AJ[nome] ? AJ[nome][0] : .7);
    const vr = R, vg = G, vb = B, va_ = A, h = H, l = L, e = E, rep = REP, f = .5 * FORCA;
    for (let y = 0, i = 0, j = 0; y < S; y++) {
      const cima = y ? -S : rep ? N - S : 0, baixo = y < S - 1 ? S : rep ? S - N : 0;
      for (let x = 0; x < S; x++, i++, j += 4) {
        const esq = x ? -1 : rep ? S - 1 : 0, dir = x < S - 1 ? 1 : rep ? 1 - S : 0, dx = (h[i + esq] - h[i + dir]) * f, dy = (h[i + baixo] - h[i + cima]) * f,
          k = 127 / Math.sqrt(dx * dx + dy * dy + 1);
        c[j] = vr[i]; c[j + 1] = vg[i]; c[j + 2] = vb[i]; c[j + 3] = va_[i] * 255; m[j] = 127.5 + dx * k; m[j + 1] = 127.5 + dy * k; m[j + 2] = l[i] * 255;
          m[j + 3] = e[i] * 255;
      }
    }
    if (CORTE) sangra(c); return { c, m };
  }
  return { S, vn, fb, pinta: pintaTextura, tem: n => !!P[n], solta: () => memo.clear() };
})();
