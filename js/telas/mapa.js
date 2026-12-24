// Isekai Sandbox — mapa: pergaminho ilustrado do mundo. O relevo vem de Gen.longe, amostrado aos poucos; costa e curvas são linhas de tinta;
// árvores, montanhas e cidades são desenhos; o que não foi explorado fica sob um mar de nuvens.
'use strict';
(() => {
const T = Telas, { el, limpa, icone, som, milhar } = T, TAU = Math.PI * 2, FT = '"Reggae One","M PLUS Rounded 1c",sans-serif',
    FN = '"M PLUS Rounded 1c",system-ui,sans-serif';
let G = null, c = null, A = null, V = null, U = null;                  // A: atlas amostrado · V: visão · U: interface aberta

// ---------- temas: Auren em pergaminho, os outros mundos no clima deles ----------
const TEMA = [
  {
    papel: '#f3e3bd', tinta: '#5b3a46', tinta2: 'rgba(91,58,70,.42)', mar: [[126, 190, 206], [70, 138, 178]], banda: 'rgba(238,250,246,',
        mistura: [248, 230, 190, .33], nuvem: ['#fffaf0', '#e4d8ea', 'rgba(128,104,150,.55)'], neblina: 'rgba(240,230,240,.97)', rot: '#4a2c3c',
        fora: 'rgba(250,240,214,.92)', R: 1920, passo: 8
  },
  {
    papel: '#3a141c', tinta: '#ffb48a', tinta2: 'rgba(255,170,120,.35)', mar: [[255, 132, 48], [214, 60, 30]], banda: 'rgba(255,220,130,',
        mistura: [92, 26, 36, .35], nuvem: ['#6d2a38', '#401422', 'rgba(255,150,110,.35)'], neblina: 'rgba(52,16,28,.97)', rot: '#ffe0c0', fora:
        'rgba(48,12,22,.9)', R: 720, passo: 6
  },
  {
    papel: '#2a2460', tinta: '#d8e4ff', tinta2: 'rgba(200,214,255,.35)', mar: [[52, 44, 120], [30, 26, 84]], banda: 'rgba(170,200,255,', mistura: [
      120, 130, 220, .3], nuvem: ['#a7a4ec', '#6a5fc0', 'rgba(230,236,255,.4)'], neblina: 'rgba(62,52,138,.97)', rot: '#f4f6ff', fora:
        'rgba(36,28,92,.9)', R: 720, passo: 6
  },
  {
    papel: '#120c2c', tinta: '#7fe6ff', tinta2: 'rgba(127,230,255,.28)', mar: [[22, 26, 60], [14, 16, 44]], banda: 'rgba(255,90,200,', mistura: [
      20, 16, 48, .6], nuvem: ['#3a2c66', '#1e163e', 'rgba(255,90,200,.45)'], neblina: 'rgba(30,20,62,.97)', rot: '#eafcff', fora:
        'rgba(16,10,40,.92)', R: 640, passo: 8
  },
];

// ---------- amostragem em fatias ----------
function novoAtlas(seed, dim) {
  const t = TEMA[dim] || TEMA[0], n = Math.floor(t.R * 2 / t.passo) + 1, a = { seed, dim, t, n, R: t.R, p: t.passo,
    H: new Float32Array(n * n).fill(-1), B: new Uint8Array(n * n), M: new Uint8Array(n * n), C: new Uint8Array(n * n * 3),
    K: new Uint8Array(n * n), gen: null, o: null, fila: [], feito: 0, linhas: null, terra: null, mar: null, v: 0 };
  const lado = 30, P = VEU.player, m = Math.ceil(n / lado);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) a.fila.push([i * lado, j * lado]);
  const d = q => Math.hypot(q[0] * a.p - a.R + 120 - P.x, q[1] * a.p - a.R + 120 - P.z);
  a.fila.sort((x, y) => d(x) - d(y)); a.lado = lado; a.total = a.fila.length; a.grosso = 0; return a;
}
const garante = () => {
  const W = VEU.world, d = VEU.dim; if (!TEMA[d]) return null;
  if (!A || A.seed !== W.seed || A.dim !== d) { A = novoAtlas(W.seed, d); }
  return A;
};
function amostra(a, i, j, bl) {                                      // uma amostra, copiada para um bloco bl × bl
  const o = a.o, x = i * a.p - a.R, z = j * a.p - a.R; o.lq = o.sl = 0; a.gen.longe(x, z, o);
  const h = a.dim === 0 ? (o.lava ? 90 : o.f) : a.dim === 2 ? (o.vazio ? 0 : 128) : a.dim === 1 ? (o.lava ? 20 : 128) : 128, m = o.agua ? 1 :
      o.lava ? 2 : o.vazio ? 1 : (a.dim === 0 && o.f < SEA) ? 3 : 0; // 0 terra, 1 água ou vazio, 2 lava, 3 gelo
  for (let y = 0; y < bl; y++) for (let q = 0; q < bl; q++) {
    const u = i + q, v = j + y; if (u >= a.n || v >= a.n) continue; const k = v * a.n + u; a.H[k] = h; a.M[k] = m;
    a.B[k] = o.d; a.C[k * 3] = o.r; a.C[k * 3 + 1] = o.g; a.C[k * 3 + 2] = o.b;
    a.K[k] = Math.min(255, (o.copa || 0) * 18);
  }
}
function trabalha(ms) {                                              // → true enquanto houver serviço
  const a = garante(); if (!a) return false; const t0 = performance.now();
  if (!a.gen) { a.gen = new Gen(a.seed, a.dim); a.o = a.gen.newCol(); return true; }
  while (a.grosso >= 0 && performance.now() - t0 < ms) {
    const b = 5, n = Math.ceil(a.n / b); for (let i = 0; i < n; i++) amostra(a, i * b, a.grosso * b, b);
    if (++a.grosso >= n) { a.grosso = -1; monta(a, true); return true; }
  }
  if (a.grosso >= 0) return true;
  while (a.fila.length && performance.now() - t0 < ms) {
    let q = a.fila[0]; const j0 = q[2] || 0;
    for (let i = 0; i < a.lado; i++) if (q[0] + i < a.n && q[1] + j0 < a.n) amostra(a, q[0] + i, q[1] + j0, 1);
    q[2] = j0 + 1; if (q[2] >= a.lado) a.fila.shift();
  }
  a.feito = 1 - a.fila.length / a.total;
  if (a.fila.length) { if (U && performance.now() - (a.tm || 0) > 900) { a.tm = performance.now(); monta(a, true); } return true; }
  if (!a.pronto) { a.pronto = true; monta(a, false); return true; }
  return false;
}

// Do relevo amostrado para tinta: terra e mar em aquarela, costa e curvas de nível em traço
function monta(a, rascunho) {
  // nos outros mundos a borda é sim ou não: um borrão leve arredonda ilhas e lagos
  a.Hs = a.H;
  if (a.dim === 1 || a.dim === 2) {
    let H = a.H; const n = a.n;
    for (let v = 0; v < 2; v++) {
      const N = new Float32Array(H);
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
        const k = j * n + i;
        N[k] = (H[k] * 4 + (H[k - 1] + H[k + 1] + H[k - n] + H[k + n]) * 2 + H[k - n - 1] + H[k - n + 1] + H[k + n - 1] + H[k + n + 1]) / 16;
      }
      H = N;
    }
    a.Hs = H;
  }
  const n = a.n, t = a.t, TE = document.createElement('canvas'); TE.width = TE.height = n;
  const MA = document.createElement('canvas'); MA.width = MA.height = n;
  const g = TE.getContext('2d'), gm = MA.getContext('2d'), I = g.createImageData(n, n), J = gm.createImageData(n, n), D = I.data, E = J.data,
      H = a.H, M = a.M, C = a.C, mi = t.mistura;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, q = k * 4, m = M[k], h = H[k], hl = i ? H[k - 1] : h, hu = j ?
      H[k - n] : h, B = a.B[k], borda = (i && a.B[k - 1] !== B) || (j && a.B[k - n] !== B), rg = h01(i, 3, j, 7) - .5;
  let s = 1;
    if (m === 0 || m === 3) { s = clamp(1 + (h - hl + h - hu) * (B === 12 ? .006 : .021), .66, 1.24); if (borda) s *= .93; }
    s += rg * .05;
    const L = s < 1 ? [.93 * s + .02, .9 * s, s * .96 + .06] : [s, s * .995, s * .97], x = mi[3];
    for (let c0 = 0; c0 < 3; c0++) D[q + c0] = clamp(lerp(C[k * 3 + c0], mi[c0], x) * L[c0], 0, 255);
    D[q + 3] = a.Hs !== a.H ? a.Hs[k] > 60 ? 255 : 0 : m === 1 || m === 2 ? 0 : 255;
    const fundo = a.dim === 0 ? smooth(63, 46, h) : .5 + .5 * rg, w = m === 2 ? [[255, 150, 60], [226, 76, 34]] : t.mar;
    for (let c0 = 0; c0 < 3; c0++) E[q + c0] = lerp(w[0][c0], w[1][c0], fundo) * (1 + rg * .04);
    E[q + 3] = 255; }
  // a cor da terra vaza um pouco para a água, senão a borda sai com halo escuro
  for (let v = 0; v < 2; v++) {
    const cp = new Uint8Array(n * n); for (let k = 0; k < n * n; k++) cp[k] = D[k * 4 + 3];
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = j * n + i; if (cp[k]) continue;
      for (const d of [1, -1, n, -n]) if (cp[k + d]) {
        for (let c0 = 0; c0 < 3; c0++) D[k * 4 + c0] = D[(k + d) * 4 + c0];
        if (v === 0) D[k * 4 + 3] = 90; break;
      }
    }
  }
  g.putImageData(I, 0, 0); gm.putImageData(J, 0, 0); a.terra = TE; a.mar = MA;
  a.linhas = { costa: iso(a, a.dim === 0 ? SEA - .3 : 64), niveis: a.dim === 0 && !rascunho ? [82, 98, 116, 136, 160].map(v => iso(a, v)) : [] };
  a.v++; if (U) U.suja = true;
}
function iso(a, v) {                                                 // quadrados que marcham, em coordenadas do mundo
  const p = new Path2D(), n = a.n, H = a.Hs, s = a.p, R = a.R;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i, h0 = H[k], h1 = H[k + 1], h2 = H[k + n + 1],
      h3 = H[k + n], c0 = (h0 > v) | (h1 > v) << 1 | (h2 > v) << 2 | (h3 > v) << 3;
  if (!c0 || c0 === 15) continue;
    const x = i * s - R, z = j * s - R, f = (p0, p1) => clamp((v - p0) / (p1 - p0 || 1), 0, 1) * s, N = [x + f(h0, h1), z],
        L = [x + s, z + f(h1, h2)], S = [x + f(h3, h2), z + s], O = [x, z + f(h0, h3)], li = (A1, B1) => {
      p.moveTo(A1[0], A1[1]); p.lineTo(B1[0], B1[1]);
    };
    if (c0 === 1 || c0 === 14) li(O, N); else if (c0 === 2 || c0 === 13) li(N, L);
    else if (c0 === 4 || c0 === 11) li(L, S); else if (c0 === 8 || c0 === 7) li(S, O);
    else if (c0 === 3 || c0 === 12) li(O, L); else if (c0 === 6 || c0 === 9) li(N, S);
    else { li(O, N); li(L, S); } } return p;
}
const lido = (a, x, z) => {
  const i = Math.round((x + a.R) / a.p), j = Math.round((z + a.R) / a.p);
  return i < 0 || j < 0 || i >= a.n || j >= a.n ? -1 : j * a.n + i;
};

// ---------- desenhos a tinta ----------
const TI = '#5b3a46'; let gg = null;
const cheio = (d, cor, o = {}) => {
  const q = new Path2D(d); gg.fillStyle = cor; gg.fill(q);
  if (o.s !== 0) {
    gg.save(); gg.clip(q); const w = new Path2D(); w.rect(-300, -300, 800, 800);
    w.addPath(q, new DOMMatrix([1, 0, 0, 1, o.dx ?? -5, o.dy ?? -4]));
    gg.fillStyle = o.s || 'rgba(70,40,96,.26)'; gg.fill(w, 'evenodd'); gg.restore();
  }
  if (o.t !== 0) { gg.lineWidth = o.t || 1.8; gg.strokeStyle = o.c || TI; gg.stroke(q); }
};
const fio = (d, w = 1.6, cor = TI) => { gg.lineWidth = w; gg.strokeStyle = cor; gg.stroke(new Path2D(d)); }, bola = (x, y, r, cor, t = 0) => {
  gg.beginPath(); gg.arc(x, y, r, 0, TAU); gg.fillStyle = cor; gg.fill();
  if (t) { gg.lineWidth = t; gg.strokeStyle = TI; gg.stroke(); }
};
const copa = (cor, tr = '#8a5a44') => {
  cheio('M29 44h6v15h-6z', tr);
  cheio('M13 36a10 10 0 0 1 5-18 14 14 0 0 1 27-1 10 10 0 0 1 6 18 9 9 0 0 1-8 10H21a9 9 0 0 1-8-9z', cor);
  fio('M22 26q4-5 9-4M37 34q5 0 7-4', 1.2, 'rgba(255,255,255,.55)');
};
const pinho = (cor, neve) => {
  cheio('M29 50h6v10h-6z', '#7a5248');
  for (const [y, w] of [[51, 17], [38, 14], [26, 10]]) {
    cheio(`M32 ${y - 19}L${32 + w} ${y}H${32 - w}Z`, cor);
    if (neve) cheio(`M32 ${y - 19}l${w * .5} 9.500-4-1-3 4-4-3-5 1z`, '#fff', { s: 0, t: 0 });
  }
};
const monte = (cor, neve, cor2) => {
  cheio('M26 58L46 24l7 8 9 26z', cor2 || cor); cheio('M2 58L25 12l9 13 6-4 12 37z', cor);
  if (neve) { cheio('M25 12l9 13 4-3 3 9-6-3-4 6-5-7-7 6-3-3z', '#fffdf8', { s: 0, t: 1.2 }); }
  fio('M25 26l-3 10 4 7M36 34l3 9', 1.3);
};
const pred = (x, y, w, h, cor) => cheio(`M${x} ${y}h${w}v${h}h${-w}z`, cor), teto = (x, y, w, h, cor) =>
    cheio(`M${x - 2} ${y}L${x + w / 2} ${y - h}L${x + w + 2} ${y}z`, cor), torre = (x, y, w, h, c1, c2, ht = 14) => {
  pred(x, y, w, h, c1); teto(x, y, w, ht, c2);
};
const cristal = (x, y, w, h, cor, inc = 0) => {
  cheio(`M${x} ${y}l${-w} ${-h * .3} ${w * .4 + inc} ${-h * .7} ${w * 1.2} ${h * .22} ${w * .4 - inc} ${h * .55}z`, cor);
  fio(`M${x} ${y}l${w * .1 + inc} ${-h * .75}`, 1, 'rgba(255,255,255,.7)');
};
const DES = {
  arvore: () => copa('#7cc06a'), arvore2: () => copa('#9ccf62'), cerejeira: () => {
    copa('#ffb6d0', '#6e4450');
    for (const [x, y] of [[10, 50], [50, 53], [44, 46]]) bola(x, y, 1.6, '#ff9ec0');
  }, bordo: () => copa('#ee7748', '#6e4038'), bordo2: () => copa('#f5ab3e', '#6e4038'),
  lume: () => { copa('#49cdb8', '#4b6a74'); for (const [x, y] of [[22, 30], [34, 22], [42, 32], [28, 38]]) bola(x, y, 2, '#d8fff4'); }, cogumelo: () => {
    cheio('M28 40h8l2 19h-12z', '#e8f0f4'); cheio('M10 40a22 20 0 0 1 44 0z', '#4fa8e8');
    for (const [x, y, r] of [[24, 32, 3], [36, 27, 3.5], [45, 35, 2.4]]) bola(x, y, r, '#e4faff');
  },
  pinho: () => pinho('#4d8f7c', 0), pinhoNeve: () => pinho('#6aa3a4', 1), palmeira: () => {
    cheio('M29 59q-2-18 5-32l4 2q-6 14-3 30z', '#c79a68');
    for (const d of ['M36 28q-14-10-24 2 12-4 24-2z', 'M36 28q-8-16-22-14 12 4 22 14z', 'M36 28q4-14 18-14-10 5-18 14z',
      'M36 28q14-6 20 8-9-7-20-8z']) cheio(d, '#74bd6c');
  }, cacto: () => { cheio('M27 59V18a5 5 0 0 1 10 0v41z', '#74b27c'); cheio('M27 40h-9V28h5v7h4zM37 34h9V22h-5v7h-4z', '#74b27c'); },
  monte: () => monte('#b9b3b6', 1, '#a49eaa'), montePasto: () => monte('#a9bc8e', 0, '#94aa84'), pico: () => monte('#d4e6f4', 1, '#b6d2ea'),
      espinho: () => { cheio('M6 58L20 20l8 22 8-32 10 34 6-14 8 28z', '#7a5a9a'); fio('M20 32l2 14M36 24l2 20', 1.2, 'rgba(230,190,255,.6)'); },
      colina: () => {
    cheio('M2 58c8-20 18-27 28-27s22 9 32 27z', '#b6cc80', { t: 0 });
    fio('M2 58c8-20 18-27 28-27s22 9 32 27', 1.7); fio('M18 48q5-6 11-7M38 45q6 2 9 7', 1.1);
  },
  duna: () => {
    cheio('M0 56q16-24 32-22 18 2 32 22z', '#f7dba0', { t: 0 });
    fio('M0 56q16-24 32-22 18 2 32 22M32 34q-4 12 4 22', 1.6, '#b98452');
    fio('M8 56q6-6 12-7M44 50q6 1 9 5', 1, '#b98452');
  }, mesa: () => { cheio('M4 58l5-26h16l4-14h18l3 14h6l5 26z', '#e08a5c'); fio('M8 44h49M7 51h52M26 29h23', 1.3, '#a8503c'); }, vulcao: () => {
    cheio('M2 58L22 20h20l20 38z', '#6c5c70');
    cheio('M22 20h20l3 6-4 10-4-8-4 14-4-12-6 6-3-8z', '#ff7a3a', { s: 0, t: 0 });
    cheio('M26 16q-8-4-3-10 7 1 7-4 9-1 8 7 7 2 1 8z', '#d8cbd6');
  },
  junco: () => {
    fio('M20 58q0-18-6-28M28 58q1-20 0-34M36 58q0-16 6-26M44 58q2-10 8-16', 1.8, '#5d7a52');
    for (const [x, y] of [[14, 28], [28, 22], [42, 30]]) cheio(`M${x - 2.5} ${y}q2.500-9 5 0l-1 10h-3z`, '#a87848', { t: 1.2 });
  }, lanterna: () => {
    fio('M22 59V22q0-8 10-8h6', 2.4);
    cheio('M34 18h9v14h-9z', '#ffc65c', { t: 1.6 });
    bola(38.5, 25, 9, 'rgba(255,214,110,.35)');
  },
  seco: () => {
    fio('M32 59V34M32 44L20 32M32 38l10-12M20 32l-1-9M20 32l-9-3M42 26l8 1M42 26l-2-9M32 34l-3-14', 3, '#6a4a86');
    bola(50, 27, 2.2, '#d884ff'); bola(11, 29, 2, '#d884ff');
  }, pilar: () => {
    cheio('M20 59l3-40h19l4 40z', '#c0b8bc'); cheio('M17 20q4-10 16-10t15 10q-8 5-15 4-9 1-16-4z', '#8cc878');
    fio('M30 26v14M37 32v18', 1.3);
  }, cristais: () => { cristal(22, 58, 7, 34, '#ff9ed2', -2); cristal(38, 58, 9, 46, '#b69aff'); cristal(52, 58, 6, 26, '#9adcff', 2); },
  onda: () => fio('M8 34q6-8 12 0t12 0 12 0 12 0M20 46q5-6 10 0t10 0', 1.7, 'rgba(255,255,255,.65)'), baleia: () => {
    cheio('M6 40q6-18 28-16 18 2 20-10 4 4 2 10 6-2 8 0-4 8-12 8-6 18-26 16-14 0-20-8z', '#5a8cc8');
    bola(18, 36, 1.6, '#fff'); fio('M12 44q8 4 18 3', 1.2, '#d8ecff');
    fio('M24 22q-4-8-10-8M24 22q2-9 8-10', 1.6, 'rgba(255,255,255,.85)');
  }, navio: () => {
    cheio('M10 44h44l-7 13H18z', '#a8683e'); fio('M32 44V12', 2); cheio('M34 14q16 8 14 26H34z', '#fff6e0');
    cheio('M30 18q-12 8-12 22h12z', '#fff6e0');
    cheio('M32 12h10l-3 3 3 3H32z', '#d8483c', { t: 1 });
  }, serpente: () => {
    for (const [x, r] of [[14, 9], [32, 8], [48, 6]]) cheio(
      `M${x - r} 46a${r} ${r * 1.5} 0 0 1 ${r * 2} 0h-4a${r - 4} ${r * 1.1} 0 0 0 ${-(r * 2 - 8)} 0z`, '#4aa88c');
    cheio('M4 40q-2-18 8-20 9 0 10 6l-9 2 1 12z', '#4aa88c'); bola(11, 26, 1.5, '#fff');
  },
  fungo: () => {
    cheio('M28 36h8l3 23h-14z', '#e8b8ae'); cheio('M8 38q4-24 24-24t24 24q-12 5-24 5T8 38z', '#e0405a');
    bola(24, 28, 3, '#ffd0c8'); bola(40, 26, 3.6, '#ffd0c8');
  }, ossos: () => {
    fio('M8 56q2-34 22-38M22 58q0-24 14-28M38 58q0-14 10-18', 4, '#eadfcb');
    fio('M8 56q2-34 22-38M22 58q0-24 14-28M38 58q0-14 10-18', 1, TI);
  }, estrela: () => { cheio('M32 14l4 14 14 4-14 4-4 14-4-14-14-4 14-4z', '#fff0c0', { t: 0, s: 0 }); },
  casas: () => {
    pred(8, 38, 20, 20, '#fbeed2'); teto(8, 38, 20, 16, '#d8604a'); pred(32, 32, 22, 26, '#fbeed2');
    teto(32, 32, 22, 18, '#4a80d0'); pred(40, 46, 7, 12, '#7a4a3a'); pred(14, 46, 6, 7, '#ffd670');
  }, torre: () => { pred(23, 22, 18, 36, '#e4dede'); cheio('M20 22v-8h5v4h4v-4h6v4h4v-4h5v8z', '#cfc8cc'); pred(29, 44, 6, 14, '#6a4a5a'); },
      tenda: () => { cheio('M6 58L32 18l26 40z', '#f0c070'); cheio('M26 58l6-24 6 24z', '#8a4a3a'); fio('M32 18v-8', 2); }, ruina: () => {
    for (const [x, h] of [[10, 26], [27, 36], [45, 20]]) pred(x, 58 - h, 9, h, '#dcd6dc');
    cheio('M22 22l26-6 2 6-26 6z', '#cdc6d0');
  }, moinho: () => {
    cheio('M22 58l4-30h12l4 30z', '#f6e6c8'); teto(25, 28, 14, 10, '#c85a44');
    fio('M32 26L14 12M32 26L50 12M32 26L16 42M32 26L48 42', 3.4, '#fff6e0');
    fio('M32 26L14 12M32 26L50 12M32 26L16 42M32 26L48 42', 1.2);
  }, pedra: () => { cristal(32, 56, 9, 46, '#7fd8ff'); }, brasa: () => {
    cheio('M10 58l8-26 7 14 9-34 8 30 6-12 8 28z', '#5c4e62'); fio('M26 46l5 10M42 42l-3 14', 1.6, '#ff8a4a');
  },
};
// Cidades e lugares fixos: caixa de 128
const CID = {
  alvorada: () => {
    pred(18, 74, 92, 36, '#fbf6ee');
    for (const x of [10, 44, 72, 104]) torre(x, 62, 14, 48, '#fffaf2', '#3f74d8', 20);
    torre(52, 34, 24, 76, '#fffdf6', '#3f74d8', 28);
    cheio('M64 6v-6l12 4-12 4', '#ffd24a', { t: 1.2 });
    pred(56, 88, 16, 22, '#7a4a3a'); for (const x of [30, 92]) bola(x, 88, 4, '#ffd670', 1.4);
  },
  hanamori: () => {
    for (const [y, w] of [[92, 48], [72, 38], [54, 29], [38, 20]]) {
      pred(64 - w * .62, y, w * 1.24, 18, '#fff4e6');
      cheio(`M${64 - w} ${y}q${w * .4}-4 ${w * .62}-14h${w * .76}q${w * .22} 10 ${w * .62} 14z`, '#4a4866');
    }
    fio('M64 24V8', 3, '#d8a53c'); cheio('M4 74h34l2 6H2z', '#e0443c'); pred(9, 80, 5, 30, '#e0443c');
    pred(28, 80, 5, 30, '#e0443c'); fio('M8 88h26', 3.4, '#e0443c'); bola(108, 88, 16, '#ffb6d0', 1.8);
    bola(96, 98, 10, '#ffc8dc', 1.8);
  },
  folhalta: () => {
    cheio('M52 112q8-26 2-52h20q-6 28 4 52l16 0q-8-4-14-14M52 112l-20 0q12-4 18-16', '#7a5a4c');
    cheio('M14 60a20 20 0 0 1 12-34 30 26 0 0 1 56-10 24 24 0 0 1 32 34 18 18 0 0 1-14 26H30a18 18 0 0 1-16-16z', '#58c49a', { dx: -9, dy: -7 });
    for (const [x, y] of [[34, 44], [54, 26], [76, 40], [94, 56], [60, 60], [42, 66], [86, 26]]) bola(x, y, 3.4, '#e6fff0');
    pred(58, 92, 12, 18, '#ffd670');
  },
  cristalia: () => {
    cristal(24, 110, 13, 60, '#a8dcfa', -3); cristal(104, 110, 13, 56, '#a8dcfa', 3);
    cristal(46, 112, 16, 84, '#cdeeff', -2); cristal(84, 112, 15, 76, '#bfe4fb', 2);
    cristal(65, 114, 18, 108, '#eaf9ff'); cheio('M4 112q60-12 120 0v4H4z', '#fff');
  },
  engrena: () => {
    pred(12, 74, 26, 36, '#c8895a'); pred(90, 66, 28, 44, '#b87a50'); pred(16, 44, 8, 30, '#8a5a48');
    pred(100, 36, 8, 30, '#8a5a48');
    cheio('M14 40q-6-10 4-14 0-10 10-8 8 4 2 14-6 8-16 8z', '#e8dfe4');
    pred(46, 30, 36, 80, '#e0b064'); teto(46, 30, 36, 20, '#5a9a8c'); bola(64, 52, 13, '#fff6dc', 2.4);
    fio('M64 52v-8M64 52l6 4', 2.2); bola(38, 96, 13, '#dba24a', 2.4); bola(38, 96, 5, '#8a5a38', 1.6);
  },
  safira: () => {
    pred(24, 66, 80, 44, '#fbe8c4');
    for (const x of [10, 104]) { pred(x, 40, 12, 70, '#fff2d8'); cheio(`M${x - 2} 40q8-22 16 0z`, '#2f9ac8'); }
    cheio('M30 66q-2-34 34-52 36 18 34 52z', '#2f9ac8', { dx: -10, dy: -5 });
    fio('M64 14V2', 2.4, '#d8a53c'); bola(64, 4, 3, '#ffd24a', 1.2); cheio('M54 110V88q10-14 20 0v22z', '#4a5a9a');
    fio('M36 62h56', 2.4, '#ffd24a');
  },
  zefira: () => {
    const il = (x, y, r) => {
      cheio(`M${x - r} ${y}q${r * .3} ${r * .9} ${r} ${r * 1.3} ${r * .8}-${r * .4} ${r}-${r * 1.3}z`, '#c4b4bc');
      cheio(`M${x - r} ${y}q${r} -${r * .5} ${r * 2} 0 -${r} ${r * .4} -${r * 2} 0z`, '#9ad88a');
    };
    il(28, 78, 22); il(102, 60, 20); il(64, 66, 32); pred(50, 42, 14, 22, '#fff6e4'); teto(50, 42, 14, 12, '#4a90d8');
    pred(68, 34, 12, 30, '#fff6e4'); teto(68, 34, 12, 14, '#4a90d8');
    fio('M102 52V34M102 36l-12-8M102 36l12-8M102 36l-9 11M102 36l9 11', 2.6, '#fff6e4');
    fio('M102 52V34M102 36l-12-8M102 36l12-8M102 36l-9 11M102 36l9 11', 1);
    fio('M50 74q-6 6-14 4M80 68q8 2 12-4', 1.6);
  },
  cidadela_umbral: () => {
    cheio('M8 112l10-44 10 14 8-40 14 26 14-66 14 66 14-26 8 40 10-14 10 44z', '#5a4278', { dx: -8, dy: -4 });
    bola(64, 62, 8, '#e07aff', 2); bola(64, 62, 15, 'rgba(224,122,255,.25)');
    fio('M30 96v10M98 96v10M50 90v18M78 90v18', 2, '#e07aff');
  },
  portal: () => {
    cheio('M22 112V60a42 46 0 0 1 84 0v52H86V62a22 28 0 0 0-44 0v50z', '#cfc4d8');
    cheio('M42 112V62a22 28 0 0 1 44 0v50z', '#8fd4ff', { s: 'rgba(120,80,220,.4)', dx: -8 });
    bola(64, 76, 7, '#fff');
  },
  arena: () => {
    cheio('M10 96q54-34 108 0-54 30-108 0z', '#e2d6cc'); fio('M28 96q36-18 72 0', 1.6);
    for (const [x, h] of [[14, 40], [34, 54], [84, 54], [104, 40]]) pred(x, 98 - h, 10, h, '#d8ccd0');
  }, torreNeon: () => {
    cheio('M44 114l8-104h24l8 104z', '#2c2458', { c: '#ff5ac8' });
    for (let i = 0; i < 9; i++) fio(`M${52 - i * .6} ${22 + i * 10}h${24 + i * 1.2}`, 1.6, i % 2 ? '#7fe6ff' : '#ff5ac8');
  }, estacao: () => {
    cheio('M8 104q10-46 56-46t56 46z', '#2c2458', { c: '#7fe6ff' });
    fio('M24 104q8-30 40-30t40 30', 1.8, '#ff5ac8'); pred(40, 92, 48, 14, '#7fe6ff');
  },
};
const DE_LUGAR = k => CID[k] || (/^portao|^chegada_abismo|^chegada_astral/.test(k) ? CID.portal : /^arena/.test(k) ? CID.arena :
    k === 'torre_eco' ? CID.torreNeon : k === 'chegada_eco' ? CID.estacao : k === 'fortaleza_carmesim' ? CID.cidadela_umbral :
    k === 'santuario_astral' ? CID.cristalia : CID.portal);
const OBRA_ICO = { vila: 'casas', moinho: 'moinho', estalagem: 'casas', torre: 'torre', farol: 'torre', acampamento: 'tenda', caravana: 'tenda',
  santuario: 'pedra', ilha: 'pedra', circulo: 'pedra' }, icoObra = k => OBRA_ICO[k.split('_')[0]] || 'ruina';
const spr = new Map(), desenho = (nome, f, lado) => {
  let s = spr.get(nome); if (s) return s; const e = lado > 64 ? 2 : 2.2, m = 10; s = document.createElement('canvas');
  s.width = s.height = (lado + m * 2) * e | 0; gg = s.getContext('2d'); gg.scale(e, e); gg.translate(m, m);
  gg.lineJoin = gg.lineCap = 'round';
  try { f(); } catch (x) { console.error('desenho do mapa ' + nome, x); }
  s.lado = lado; s.m = m; spr.set(nome, s); return s;
};
const pde = n => desenho(n, DES[n], 64), pcid = k => desenho('c:' + k, DE_LUGAR(k), 128), poeS = (g, s, x, y, t) => {
  const w = t * (s.lado + s.m * 2) / s.lado;
  g.drawImage(s, x - w / 2, y - w * (s.lado + s.m - 4) / (s.lado + s.m * 2), w, w);
}; // t: tamanho da caixa; y: chão

// Que desenho nasce aqui? k: índice da amostra, r: sorteio 0..1, rel: relevo em volta
const FLORA = { 0: ['arvore', 'arvore2', 'arvore'], 1: ['cerejeira'], 2: ['lume', 'lume', 'cogumelo'], 3: ['bordo', 'bordo2', 'bordo'],
  4: ['duna', 'duna', 'palmeira', 'cacto'], 5: ['mesa', 'mesa', 'cacto'], 6: ['pinhoNeve'], 7: ['cristais', 'pinhoNeve'],
  8: ['junco', 'junco', 'lanterna'], 9: ['brasa', 'brasa'], 10: ['palmeira'], 11: ['seco', 'espinho', 'seco'], 12: ['pilar', 'pilar', 'arvore'],
  13: ['cristais', 'cristais', 'arvore'], [BIO.abismo]: ['espinho', 'brasa'], [BIO.floresta_rubra]: ['fungo'], [BIO.ossario]: ['ossos'],
  [BIO.astral]: ['cristais', 'lume'] }, CHANCE = { 0: .2, 4: .42, 5: .5, 6: .4, 7: .3, 8: .5, 9: .4, 10: .3, 11: .5, 12: .6, 13: .5 };
function escolhe(a, k, r, rel, alto) { const m = a.M[k], b = a.B[k];
if (m === 1) {
  if (a.dim !== 0) return a.dim === 2 && r < .16 ? 'estrela' : null;
  return a.H[k] < 57 ? r < .05 ? 'onda' : r > .9935 ? 'navio' : r > .988 ? 'baleia' : r > .984 ? 'serpente' : null : null;
}
if (m) return null;
if (a.dim === 0) {
  if (b === 9 && alto > 128) return 'vulcao';
  if (rel > 27 && b !== 5 && b !== 12 && b !== 4 && b !== 11) return b === 7 ? 'pico' : alto > 98 ? 'monte' : 'montePasto';
  if (rel > 15 && r < .5 && (b === 0 || b === 1 || b === 3)) return 'colina';
}
  const L = FLORA[b]; if (!L) return null; const p = Math.max(CHANCE[b] || .25, a.K[k] / 255 * 1.6);
  if (r > p) return null; return L[Math.floor(r / p * 97) % L.length]; }

// ---------- pintura parada: refeita só quando a visão muda bastante ----------
function pintaFundo() {
  const a = A, t = a.t, { w, h, d } = V, mg = 1.36, W = Math.ceil(w * mg), H = Math.ceil(h * mg);
    const K = U.fundo || (U.fundo = document.createElement('canvas')), Q = U.rotulos || (U.rotulos = document.createElement('canvas'));
       // Q: nomes das regiões
  for (const k of [K, Q]) if (k.width !== Math.ceil(W * d) || k.height !== Math.ceil(H * d)) { k.width = Math.ceil(W * d); k.height = Math.ceil(H * d); }
  const g = K.getContext('2d'), e = V.e, x0 = V.x - W / 2 / e, z0 = V.z - H / 2 / e;
  U.f = { x: V.x, z: V.z, e, W, H, v: a.v };
  U.suja = false; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = t.papel; g.fillRect(0, 0, W, H);
  if (!a.terra) return;
  const mundo = () => g.setTransform(e * d, 0, 0, e * d, -x0 * e * d, -z0 * e * d), tela = () => g.setTransform(d, 0, 0, d, 0, 0), L = a.R * 2 +
      a.p, o0 = -a.R - a.p / 2;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; mundo(); g.save(); g.beginPath();
  g.rect(-a.R, -a.R, a.R * 2, a.R * 2); g.clip();
  g.drawImage(a.mar, o0, o0, L, L); g.lineJoin = g.lineCap = 'round';
  if (a.dim < 2) for (const [q, al] of [[30, .13], [19, .17], [10, .26]]) {
    g.lineWidth = q / Math.sqrt(e) * .9; g.strokeStyle = t.banda + al + ')'; g.stroke(a.linhas.costa);
  }
  g.drawImage(a.terra, o0, o0, L, L);
  g.strokeStyle = t.tinta2; g.lineWidth = .9 / e;
  a.linhas.niveis.forEach((p, i) => { if (e > .28 || i > 1) g.stroke(p); });
  g.strokeStyle = t.tinta; g.lineWidth = 2.1 / e; g.stroke(a.linhas.costa);
  if (a.dim === 3) eco(g, a, x0, z0, W / e, H / e, e);
  // estradas: duas tintas, pontilhadas ao longe
  const est = a.dim === 0 && VEU.world.gen && VEU.world.gen.est;
  if (est) {
    const p = new Path2D(); let u = null;
    for (const s of est.l) { if (!u || u.id !== s.id || u.i !== s.i - 1) p.moveTo(s.x, s.z); p.lineTo(s.x + s.dx, s.z + s.dz); u = s; }
    g.strokeStyle = 'rgba(255,244,214,.9)'; g.lineWidth = Math.max(4.6 / e, 5); g.stroke(p);
    g.strokeStyle = '#a8623c'; g.lineWidth = Math.max(1.9 / e, 1.5); g.setLineDash([7 / e, 6 / e]); g.stroke(p);
    g.setLineDash([]);
  }
  g.restore(); tela();
  // flora, montanhas e bichos do mar: grade que se adensa com a aproximação
  let S = 34; while (S * e < 25) S *= 2;
  const q = Math.max(2, Math.round(S * .42 / a.p)), lug = Atlas.lugares(a.seed, a.dim);
  for (let j = Math.floor(z0 / S) - 1; j <= (z0 + H / e) / S + 1; j++) { const linha = [];
  for (let i = Math.floor(x0 / S) - 1; i <= (x0 + W / e) / S + 1; i++) { const x = (i + .18 + .64 * h01(i, 1, j, S)) * S,
      z = (j + .18 + .64 * h01(i, 2, j, S)) * S, k = lido(a, x, z);
  if (k < 0 || Math.abs(x) > a.R - 30 || Math.abs(z) > a.R - 30) continue;
  let mn = 1e9, mx = -1e9; const n = a.n;
  if (a.dim === 0) for (const u of [k - q, k + q, k - q * n, k + q * n, k]) {
    const v = a.H[u]; if (v === undefined) continue; if (v < mn) mn = v; if (v > mx) mx = v;
  }
    const nm = escolhe(a, k, h01(i, 3, j, S), mx - mn, mx);
    if (!nm || lug.some(p => Math.hypot(p.x - x, p.z - z) < p.r * .9 + 16 / e) || (est && VEU.world.gen.distEstrada && nm !== 'onda' &&
        VEU.world.gen.distEstrada(x, z) < 9 / e)) continue;
    const gr = /^(monte|pico|vulcao|mesa|montePasto|navio|baleia|serpente)/.test(nm) ? 1.55 : /^(colina|duna|espinho)/.test(nm) ? 1.2 : .92;
    linha.push([(z - z0) * e, (x - x0) * e, nm, S * e * gr * (.86 + .28 * h01(i, 4, j, S))]);
    } linha.sort((x, y) => x[0] - y[0]); g.globalAlpha = .96;
    for (const [y, x, nm, t0] of linha) poeS(g, pde(nm), x, y, clamp(t0, 20, 72));
    } g.globalAlpha = 1;
  // nomes das regiões, numa camada que vai por cima das nuvens
  const gq = Q.getContext('2d'); gq.setTransform(1, 0, 0, 1, 0, 0); gq.clearRect(0, 0, Q.width, Q.height);
  if (a.dim === 0 && e > .16) {
    const fx = a.gen && a.gen.fix || [], usa = []; gq.setTransform(d, 0, 0, d, 0, 0);
    for (const s of fx) {
      if (s.p && s.p.key !== 'alvorada' && s.R < 190) continue;
      const px = clamp(20 * Math.sqrt(e) * 1.5, 14, 27), nm = BIOMAS[s.b].nome, x = (s.x - x0) * e, y = (s.z - z0) * e + (s.p ? (s.p.r + 70) * e +
          62 : 0), wz = y / e + z0, mw = nm.length * px * .4 / e;
      if (x < -200 || y < -60 || x > W + 200 || y > H + 60 || [-.45, 0, .45].some(q => !T.explorado(s.x + q * mw, wz, a.dim))) continue;
      const larg = mw * e, bate = u => u[2] === s.b && Math.hypot(u[0] - x, u[1] - y) < 700 * e + 200 ||
        (Math.abs(u[0] - x) < u[3] + larg + 14 && Math.abs(u[1] - y) < 52);
      if (usa.some(bate) || lug.some(l => T.mem.lug[l.key] && l !== s.p && Math.abs(l.x - s.x) * e < larg + 84 &&
        Math.abs((l.z - wz) * e + 10) < 92)) continue;
      usa.push([x, y, s.b, larg]); espacado(gq, nm, x, y, px, t);
    }
  }
  // papel: fibras e manchas por cima de tudo
  g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(papel(), 'repeat');
  g.globalAlpha = a.dim ? .25 : .55; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
let pap = null;
const papel = () => {
  if (pap) return pap; pap = document.createElement('canvas'); pap.width = pap.height = 256;
  const g = pap.getContext('2d'), r = rngOf(3); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, y = r() * 256, R = 20 + r() * 60;
    for (const [a, b] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
      const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, R);
      q.addColorStop(0, `rgba(214,184,140,${.05 + r() * .07})`); q.addColorStop(1, 'rgba(214,184,140,0)');
      g.fillStyle = q; g.fillRect(0, 0, 256, 256);
    }
  }
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = `rgba(150,110,80,${.03 + r() * .09})`; g.lineWidth = .5 + r() * .6;
    const x = r() * 256, y = r() * 256, a = r() * 6.3, l = 2 + r() * 7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return pap;
};
function espacado(g, s, x, y, px, t) {
  g.save(); g.letterSpacing = '.3px'; g.font = `400 ${px}px ${FT}`; g.globalAlpha = .8;
  const e = px * .16, L = [...s], w = L.map(q => g.measureText(q).width + e), tot = w.reduce((a, b) => a + b, 0) - e;
  let u = x - tot / 2; g.textAlign = 'left'; g.lineJoin = 'round'; g.lineWidth = px * .26; g.strokeStyle = t.fora;
  const R = tot * 1.6, pos = L.map((q, i) => { const m = u + w[i] / 2 - x, r = [u, y + m * m / R / 2 * 1.0, m / R]; u += w[i]; return r; });
  for (const f of [0, 1]) L.forEach((q, i) => {
    g.save(); g.translate(pos[i][0], pos[i][1]); g.rotate(pos[i][2]);
    if (f) { g.fillStyle = t.tinta; g.fillText(q, 0, 0); } else g.strokeText(q, 0, 0);
    g.restore();
  });
  g.restore();
}
function eco(g, a, x0, z0, w, h, e) {                                // a cidade do Eco: quadras de verdade em linha de neon
  const G0 = a.gen; if (!G0.quadra) return; g.fillStyle = '#0c0a22'; g.fillRect(x0, z0, w, h);
  for (let j = Math.max(-14, Math.floor(z0 / 48)); j <= Math.min(13, (z0 + h) / 48); j++) for (let i = Math.max(-14, Math.floor(x0 / 48)); i <= Math.min(
    13, (x0 + w) / 48); i++) { const q = G0.quadra(i, j);
  g.fillStyle = q.tipo === 'parque' ? '#1c4a4a' : '#1a1440'; g.fillRect(q.x0, q.z0, 34, 34);
  if (q.tipo === 'parque') {
    g.fillStyle = '#ff9ec8';
    for (let u = 0; u < 7; u++) {
      g.beginPath();
      g.arc(q.x0 + 4 + 26 * h01(i, u, j, 21), q.z0 + 4 + 26 * h01(i, u, j, 22), 2.4 + 2.2 * h01(i, u, j, 23), 0, TAU);
      g.fill();
    }
  }
    for (const l of q.L) {
      const k = clamp(l.h / 120, .15, 1), dy = -k * 9;
      g.fillStyle = `rgb(${40 + 40 * k},${30 + 34 * k},${92 + 80 * k})`;
      g.fillRect(l.x0, l.z0 + dy, l.x1 - l.x0, l.z1 - l.z0); g.fillStyle = '#0f0b28';
      g.fillRect(l.x0, l.z1 + dy, l.x1 - l.x0, -dy); g.strokeStyle = l.neon === ID.neon_rosa ? '#ff5ac8' : '#5adcff';
      g.lineWidth = 1.2 / Math.sqrt(e); g.strokeRect(l.x0, l.z0 + dy, l.x1 - l.x0, l.z1 - l.z0);
    } } g.strokeStyle = 'rgba(255,220,130,.5)';
    g.lineWidth = 1 / e; g.setLineDash([5, 6]);
    for (let i = -13; i < 14; i++) {
      g.beginPath(); g.moveTo(i * 48, -640); g.lineTo(i * 48, 640); g.moveTo(-640, i * 48); g.lineTo(640, i * 48);
      g.stroke();
    }
    g.setLineDash([]);
}

// ---------- mar de nuvens sobre o inexplorado ----------
const nuvens = new Map(), nuvem = (t, i) => {
  const k = t.nuvem[0] + i; let s = nuvens.get(k); if (s) return s; s = document.createElement('canvas');
  s.width = 260; s.height = 190; const g = s.getContext('2d'), r = rngOf(40 + i), B = []; g.translate(130, 108);
  for (let q = 0; q < 9; q++) {
    const a = q / 9 * TAU + r() * .4;
    B.push([Math.cos(a) * (58 + r() * 22), Math.sin(a) * (26 + r() * 12), 28 + r() * 16]);
  }
  B.push([0, -10, 52], [-34, -6, 40], [36, -4, 42]);
  const pinta = (cor, dy, k) => {
    g.fillStyle = cor; g.beginPath();
    for (const [x, y, R] of B) { g.moveTo(x + R * k, y + dy); g.arc(x, y + dy, R * k, 0, TAU); }
    g.fill();
  };
  g.globalAlpha = 1; pinta(t.nuvem[2], 0, 1.05); pinta(t.nuvem[1], 0, 1); g.save(); g.beginPath();
  for (const [x, y, R] of B) { g.moveTo(x + R, y); g.arc(x, y, R, 0, TAU); }
  g.clip(); pinta(t.nuvem[0], -11, .93); g.restore(); nuvens.set(k, s); return s;
};
function pintaNuvens(g, s) {
  const a = A, t = a.t, C = T.CEL, N = T.LADO, gr = T.grade(a.dim), { w, h, e } = V;
  if (!U.mk || U.mv !== T.mapaMudou || U.md !== a.dim) {
    U.mv = T.mapaMudou; U.md = a.dim; const m = U.mk = document.createElement('canvas'); m.width = m.height = N;
    const q = m.getContext('2d'), I = q.createImageData(N, N), [r, v, b, al] = t.neblina.match(/[\d.]+/g).map(Number);
    for (let i = 0; i < N * N; i++) { I.data[i * 4] = r; I.data[i * 4 + 1] = v; I.data[i * 4 + 2] = b; I.data[i * 4 + 3] = gr[i] ? 0 : al * 255; }
    q.putImageData(I, 0, 0); U.som = {};
  }
  const X = x => (x - V.x) * e + w / 2, Z = z => (z - V.z) * e + h / 2, L = N * C;
  g.imageSmoothingEnabled = true; g.drawImage(U.mk, X(-L / 2), Z(-L / 2), L * e, L * e);
  let P = 1; while (C * P * e < 34) P *= 2;
  const pas = C * P, i0 = Math.floor((V.x - w / 2 / e) / pas) - 1, i1 = Math.ceil((V.x + w / 2 / e) / pas) + 1,
      j0 = Math.floor((V.z - h / 2 / e) / pas) - 1, j1 = Math.ceil((V.z + h / 2 / e) / pas) + 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = i + ',' + j + ',' + P; let v = U.som[k];
    if (v === undefined) {
      let n = 0, tot = 0, viz = 0;
      for (let b = -1; b <= P; b++) for (let q = -1; q <= P; q++) {
        const u = i * P + q + N / 2, z = j * P + b + N / 2, f = u >= 0 && z >= 0 && u < N && z < N && gr[z * N + u];
        if (q >= 0 && b >= 0 && q < P && b < P) { tot++; if (f) n++; } else if (f) viz++;
      }
      const fr = n / tot;
      v = U.som[k] = fr > .55 ? 0 : fr > 0 ? (1 - fr) * .8 : viz ? 1 : h01(i, 9, j, P) < .42 ? .92 : 0;
    }
    if (!v) continue;
    const f = h01(i, 5, j, 3), dx = Math.sin(s * .22 + f * 9) * 5, dy = Math.sin(s * .5 + f * 20) * 2.2, im = nuvem(t, f * 5 | 0),
        lw = pas * e * (1.9 + f * .7) * v, lh = lw * .73, x = X((i + .5 + (f - .5) * .85) * pas) + dx,
        y = Z((j + .5 + (h01(i, 6, j, 3) - .5) * .95) * pas) + dy;
    g.drawImage(im, x - lw / 2, y - lh / 2, lw, lh);
  }
}

// ---------- marcadores ----------
const evs = [];
Bus.on('evento-mundo',
  e => {
    if (e && e.x !== undefined) {
      evs.push({ ...e, dim: VEU.dim, ate: VEU.t + (e.dur || 240) });
      if (evs.length > 6) evs.shift();
    }
  });
Bus.on('mundo', () => { evs.length = 0; });
Bus.on('evento-fim', e => { const i = evs.findIndex(q => e && q.tipo === e.tipo); if (i >= 0) evs.splice(i, 1); });
const nome = (g, s, x, y, px, t, o = {}) => {
  g.letterSpacing = o.f ? '.3px' : '0px';                                        // com espaço entre as letras a fonte de título não funde "fi" e "fl"
  g.font = `${o.p || 700} ${px}px ${o.f || FN}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = px * .32;
  g.strokeStyle = o.fora || t.fora; g.strokeText(s, x, y); g.fillStyle = o.cor || t.rot; g.fillText(s, x, y);
};
function selo(g, x, y, r, cor, gl, o = {}) {
  const q = new Path2D(); q.moveTo(x, y - r); q.lineTo(x + r, y); q.lineTo(x, y + r); q.lineTo(x - r, y);
  q.closePath(); g.save(); g.shadowColor = 'rgba(40,16,40,.45)'; g.shadowBlur = 7; g.shadowOffsetY = 3;
  g.fillStyle = cor; g.fill(q); g.restore(); g.lineWidth = o.sel ? 3.4 : 2.2; g.strokeStyle = o.fio || '#fff8e4';
  g.stroke(q); const e = r * 1.06 / 24; g.save(); g.translate(x - 12 * e, y - 12 * e); g.scale(e, e);
  g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = o.cg || '#fff'; g.stroke(glifo(gl));
  g.restore();
}
const gls = {}, glifo = n => gls[n] || (gls[n] = new Path2D([...(T.GLIFO[n] || T.GLIFO.especial).matchAll(/<path d="([^"]+)"/g)].map(m => m[1]).join('')));
function pontos() {                                                  // tudo que se pode tocar, do fundo para a frente
  const a = A, M = T.mem, L = [];
  for (const o of Object.values(M.obras)) if (o.dim === a.dim) L.push({
    t: 'obra', x: o.x, z: o.z, nome: o.n || T.NOME_OBRA[o.k] || 'Ruínas', k: o.k, sub: 'Lugar descoberto'
  });
  for (const l of Atlas.lugares(a.seed, a.dim)) {
    const sabe = !!M.lug[l.key], cap = !!l.reino; if (!sabe && !cap && !/^chegada/.test(l.key)) continue;
    L.push({
      t: 'lugar', x: l.x, z: l.z, nome: l.nome, k: l.key, sabe, cap, l, sub: sabe ? l.sub || (/^arena/.test(l.key) ? 'Guarda um selo' :
          'Passagem entre mundos') : 'Ainda não visitada'
    });
  }
  for (const id in M.via) {
    const v = M.via[id];
    if (v.dim === a.dim) L.push({ t: 'via', id, x: v.x, z: v.z, nome: v.nome, sub: 'Pedra de viagem', v });
  }
  for (const e of evs) if (e.dim === a.dim && VEU.t < e.ate) L.push({
    t: 'evento', x: e.x, z: e.z, nome: e.nome || 'Acontecimento', sub: e.texto || 'Está acontecendo agora', ev: e
  });
  const H = typeof Historia !== 'undefined' ? Historia : null, r = H && H.rastreada && H.rastreada();
  L.push(...outrasMissoes(H, r && r.chave));
  if (r && r.alvo && (r.alvo.dim === undefined || r.alvo.dim === a.dim)) L.push({
    t: 'missao', x: r.alvo.x, z: r.alvo.z, nome: r.nome, sub: r.texto, r: r.alvo.r, chave: r.chave
  });
  const mc = VEU.marcador;
  if (mc && mc.dim === a.dim) L.push({ t: 'marca', x: mc.x, z: mc.z, nome: 'Seu marcador', sub: 'Clique para tirar' });
  return L.filter(p => ver[p.t] !== false);
}
// O que os botões de baixo escondem ou mostram. Cidades e o seu marcador ficam sempre
const VER = [['via', 'Pedras de viagem', 'viagem'], ['missao', 'Missões', 'missao'], ['obra', 'Lugares', 'cidade'],
    ['evento', 'Acontecimentos', 'especial']], ver = {};
// Missões ativas fora a rastreada
let om = { t: -9, k: '', L: [] };
function outrasMissoes(H, rk) {
  if (!H || !H.ativas) return []; const ag = performance.now(), k = A.dim + '|' + rk; if (ag - om.t < 2500 && om.k === k) return om.L;
  const L = [];
  for (const q of H.ativas()) {
    if (q === rk || L.length > 23) continue; const al = T.alvoDe(q);
    if (!al || al.portal || al.dim !== undefined && al.dim !== A.dim) continue;            // em outro mundo todas apontariam o mesmo portal
    const d = Reg.missao[q], p = H.passo(q);
    L.push({ t: 'missao', leve: 1, x: al.x, z: al.z, nome: H.texto(d.nome), sub: p && p.texto || '', chave: q, tipo: d.tipo });
  }
  om = { t: ag, k, L }; return L;
}
const COR_EV = { invasao: '#d8483c', chuva_estrelas: '#6a7af0', caravana: '#d89a3c', festival: '#f07ab0', rasgo: '#8a4ae0',
  lua_rubra: '#b8324c', dragao: '#e0603a' };
function pintaPontos(g, s) {
  const { w, h, e } = V, t = A.t, X = x => (x - V.x) * e + w / 2, Z = z => (z - V.z) * e + h / 2;
  U.pts = U.pts && performance.now() - U.tp < 400 ? U.pts : (U.tp = performance.now(), pontos());
  for (const p of U.pts) {
    const x = p.sx = X(p.x), y = p.sy = Z(p.z), sb = U.sobre && U.sobre.t === p.t && U.sobre.nome === p.nome && U.sobre.x === p.x, se = U.sel &&
        U.sel.t === p.t && U.sel.x === p.x && U.sel.z === p.z;
    p.r = 20;
    if (x < -140 || y < -140 || x > w + 140 || y > h + 140) { p.fora = 1; continue; }
    p.fora = 0; const lev = sb || se ? 1.14 : 1;
    if (p.t === 'obra') {
      const q = clamp(74 * e + 8, 20, 46) * lev;
      if (e < .2 && !sb) { p.r = 8; g.fillStyle = t.tinta; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); continue; }
      poeS(g, pde(icoObra(p.k)), x, y + q * .3, q); p.r = q * .55;
      if (e > .85 || sb || se) nome(g, p.nome, x, y + q * .3 + 15, 12.5, t);
    }
    else if (p.t === 'lugar') {
      const cap = p.cap || p.k === 'cidadela_umbral', q = clamp((cap ? 190 : 120) * e + (cap ? 44 : 26), cap ? 58 : 38, cap ? 168 : 120) * lev,
          fl = p.sabe ? 0 : Math.sin(s * 1.3 + p.x) * 3;
      g.save();
      if (!p.sabe) { g.globalAlpha = sb ? .85 : .62; g.filter = 'saturate(.3) brightness(1.12)'; }
      poeS(g, pcid(p.k), x, y + q * .36 + fl, q); g.restore(); p.r = q * .46; p.dy = 0;
      const px = cap ? clamp(13 + 15 * e, 15, 25) : clamp(10 + 10 * e, 12, 18), yn = y + q * .36 + px * 1.05 + fl;
      if (cap || e > .3 || sb || se) {
        nome(g, p.nome, x, yn, px, t, { f: FT, p: 400 });
        if (p.sabe && p.l.sub && (e > .5 || sb)) nome(g, p.l.sub, x, yn + px * .85, Math.max(11, px * .56), t, { p: 700 });
      }
    }
  }
  // por cima dos desenhos, os selos pequenos. Missões que apontam o mesmo canto se abrem em leque
  const posto = [], livre = (x, y) => !posto.some(q => Math.hypot(q[0] - x, q[1] - y) < 23); let rotulo = null;
  for (const p of U.pts) { if (p.fora) continue;
  const x = p.sx, y = p.sy, sb = U.sobre === p || (U.sel && U.sel.t === p.t && U.sel.x === p.x && U.sel.z === p.z), k = sb ? 1.2 : 1;
  if (p.t === 'via') {
    const perto = U.pts.find(q => q.t === 'lugar' && !q.fora && Math.hypot(q.sx - x, q.sy - y) < q.r), X1 = p.sx = perto ? perto.sx +
        perto.r * .92 : x, Y1 = p.sy = perto ? perto.sy - perto.r * .35 : y;
    if (U.viagem) {
      const q = (s * .7) % 1; g.strokeStyle = `rgba(60,170,230,${1 - q})`; g.lineWidth = 3; g.beginPath();
      g.arc(X1, Y1, 15 + q * 20, 0, TAU); g.stroke();
    }
    selo(g, X1, Y1, (U.viagem ? 17 : 13.5) * k, '#2f8fd0', 'viagem', { sel: sb });
    p.r = 18;
    if (!perto && (e > .6 || sb)) nome(g, p.nome, X1, Y1 + 32, 12.5, t);
  }
    else if (p.t === 'evento') {
      const q = (s * .8) % 1, cr = COR_EV[p.ev.tipo] || '#d8483c'; g.strokeStyle = cr; g.globalAlpha = 1 - q;
      g.lineWidth = 3; g.beginPath(); g.arc(x, y, 16 + q * 26, 0, TAU); g.stroke(); g.globalAlpha = 1;
      selo(g, x, y, 17 * k, cr,
        p.ev.tipo === 'dragao' ? 'raio' : p.ev.tipo === 'caravana' ? 'saco' : p.ev.tipo === 'invasao' ? 'caveira' : 'especial');
      nome(g, p.nome, x, y + 35, 13, t);
    }
    else if (p.t === 'missao' && p.leve) {
      const o = LEQUE.find(([a, b]) => livre(x + a * 24, y - 20 - b * 23)) || LEQUE[0], X1 = p.sx = x + o[0] * 24, Y1 = p.sy = y - 20 - o[1] * 23;
      posto.push([X1, Y1]);
      g.strokeStyle = 'rgba(90,50,30,.65)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X1, Y1 + 11); g.lineTo(x, y); g.stroke();
      selo(g, X1, Y1, 12 * k, '#fbe9b8', 'missao', { cg: '#7a4a18', fio: '#a8702c', sel: sb }); p.r = 13; if (sb) rotulo = [p.nome, X1, Y1 - 20];
    }
    else if (p.t === 'missao') {
      const by = Math.abs(Math.sin(s * 2.6)) * 7, q = (s * .6) % 1;
      g.strokeStyle = `rgba(232,150,30,${.9 * (1 - q)})`; g.lineWidth = 2.6; g.beginPath();
      g.ellipse(x, y, 10 + q * 26, (10 + q * 26) * .5, 0, 0, TAU); g.stroke();
      if (p.r > 12 && e * p.r > 30) { g.fillStyle = 'rgba(250,190,60,.22)'; g.beginPath(); g.arc(x, y, p.r * e, 0, TAU); g.fill(); }
      p.sy = y - 26 - by;
      selo(g, x, p.sy, 18 * k, '#f0a52c', 'missao', { cg: '#4a2410', fio: '#fff6d8' });
      g.fillStyle = '#f0a52c'; g.beginPath(); g.moveTo(x - 5, p.sy + 15); g.lineTo(x + 5, p.sy + 15); g.lineTo(x, y);
      g.fill(); p.r = 20; if (sb) nome(g, p.nome, x, y + 18, 13.5, t);
    }
    else if (p.t === 'marca') { selo(g, x, y - 16, 14 * k, '#d8487a', 'bandeira'); p.sy = y - 16; } }
  eu(g, s, X, Z); if (rotulo) nome(g, ...rotulo, 13.5, t);
}
const LEQUE = [[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [2, 0], [-2, 0], [2, 1], [-2, 1], [0, 2], [1, 2], [-1, 2], [3, 0], [-3, 0]];
function eu(g, s, X, Z) {                                            // o jogador: seta dourada com o rosto por perto
  const P = VEU.player, x = X(P.x), y = Z(P.z), { w, h } = V;
  for (const m of typeof Grupo !== 'undefined' && Grupo.membros || []) {
    g.beginPath(); g.arc(X(m.x), Z(m.z), 5, 0, TAU); g.fillStyle = '#7fe08a'; g.fill(); g.lineWidth = 2;
    g.strokeStyle = '#fff'; g.stroke();
  }
  for (const m of Juntos.corpos()) {                               // amigos na sala: ponto azul com o nome
    g.beginPath(); g.arc(X(m.x), Z(m.z), 7, 0, TAU); g.fillStyle = m.corNome; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
    nome(g, m.nome, X(m.x), Z(m.z) - 13, 13, A.t);
  }
  const q = (s * .5) % 1; g.strokeStyle = `rgba(216,72,60,${.7 * (1 - q)})`; g.lineWidth = 3; g.beginPath();
  g.arc(x, y, 12 + q * 24, 0, TAU); g.stroke();
  g.save(); g.translate(clamp(x, 24, w - 24), clamp(y, 24, h - 24)); g.rotate(-P.yaw);
  g.shadowColor = 'rgba(40,16,40,.5)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.beginPath(); g.moveTo(0, -19);
  g.lineTo(13, 13); g.lineTo(0, 6); g.lineTo(-13, 13); g.closePath(); g.fillStyle = '#e8463c'; g.fill();
  g.shadowBlur = 0; g.shadowOffsetY = 0; g.lineWidth = 2.6; g.strokeStyle = '#fffaf0'; g.stroke(); g.restore();
}
// Moldura, rosa dos ventos e escala: pintadas uma vez por tamanho
function moldura() {
  const { w, h, d } = V, t = A.t, k = document.createElement('canvas');
  k.width = w * d; k.height = h * d;
  const g = k.getContext('2d'), fino = Math.min(w, h) < 420, m = fino ? 7 : 14;
  g.scale(d, d);
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .42, w / 2, h / 2, Math.hypot(w, h) * .56);
  v.addColorStop(0, 'rgba(60,24,40,0)');
  v.addColorStop(1, A.dim ? 'rgba(8,4,24,.7)' : 'rgba(92,44,38,.52)');
  g.fillStyle = v; g.fillRect(0, 0, w, h); g.strokeStyle = t.tinta; g.lineWidth = 2.6;
  g.strokeRect(m, m, w - m * 2, h - m * 2); g.lineWidth = 1;
  g.strokeRect(m + 6, m + 6, w - m * 2 - 12, h - m * 2 - 12);
  for (const [a, b, r] of [[m, m, 0], [w - m, m, 1], [w - m, h - m, 2], [m, h - m, 3]]) {
    g.save(); g.translate(a, b); g.rotate(r * Math.PI / 2); g.fillStyle = t.papel; g.fillRect(-3, -3, 34, 34);
    g.lineWidth = 2; g.strokeRect(0, 0, 28, 28); g.save(); g.translate(14, 14); g.rotate(Math.PI / 4);
    g.fillStyle = A.dim ? t.tinta : '#c8503c'; g.fillRect(-6, -6, 12, 12); g.restore(); g.beginPath();
    g.moveTo(28, 6); g.quadraticCurveTo(70, 6, 78, 22); g.moveTo(6, 28); g.quadraticCurveTo(6, 70, 22, 78);
    g.stroke(); g.restore();
  }
  if (!fino && (!U.lat || w > 1500)) {
    const r = 46, x = w - 84 - (U.lat || 0), y = h - 84; g.save(); g.translate(x, y); g.strokeStyle = t.tinta;
    g.fillStyle = t.papel; g.globalAlpha = .9; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.lineWidth = 2; g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r - 6, 0, TAU); g.stroke();
    for (let i = 0; i < 8; i++) {
      g.save(); g.rotate(i * Math.PI / 4); const l = i % 2 ? r * .52 : r * 1.16;
      for (const f of [1, -1]) {
        g.beginPath(); g.moveTo(0, -l); g.lineTo(f * 7, -8); g.lineTo(0, 0); g.closePath();
        g.fillStyle = f > 0 ? (i === 0 ? '#c8503c' : t.tinta) : t.papel; g.fill(); g.stroke();
      }
      g.restore();
    }
    nome(g, 'N', 0, -r * 1.16 - 5, 17, t, { f: FT, p: 400 });
    g.restore();
  }
  U.mol = k; U.mw = w + ',' + h + ',' + A.dim + ',' + (U.lat || 0);
}

// ---------- laço e entradas ----------
function quadro(tq) {
  if (!U) return; requestAnimationFrame(quadro); const a = garante(); if (!a) return;
  if (a !== U.a) { U.a = a; U.f = null; U.mk = null; }
  const s = tq / 1000, dt = Math.min(.05, (tq - (U.ult || tq)) / 1000);
  U.ult = tq;
  if (trabalha(U.mexendo ? 3 : 8)) U.info.textContent = a.pronto ? '' :
      `Desenhando o mapa… ${Math.round((a.grosso >= 0 ? a.grosso / a.n * 5 * .1 : .1 + a.feito * .9) * 100)}%`;
  else if (U.info.textContent) U.info.textContent = '';
  if (V.al) {
    const k = 1 - Math.exp(-dt * 8); V.x += (V.al.x - V.x) * k; V.z += (V.al.z - V.z) * k; V.e *= (V.al.e / V.e) ** k;
    if (Math.abs(V.al.e / V.e - 1) < .002 && Math.hypot(V.al.x - V.x, V.al.z - V.z) * V.e < .3) V.al = null;
  } else if (!U.pont.size && (Math.abs(V.vx) > 1 || Math.abs(V.vz) > 1)) {
    V.x += V.vx * dt; V.z += V.vz * dt; const q = Math.exp(-dt * 4.5); V.vx *= q; V.vz *= q;
  }
  prende();
  const { w, h, e, d } = V, f = U.f, longe = !f || U.suja || f.v !== a.v || Math.abs(f.x - V.x) * e > w * .15 ||
      Math.abs(f.z - V.z) * e > h * .15 || e / f.e > 1.12 || e / f.e < .92 || (!V.al && !U.pont.size && e !== f.e);
  if (longe && (!f || tq - (U.tf || 0) > (U.pont.size || V.al ? 110 : 40))) {
    const t0 = performance.now(); pintaFundo(); U.tf = tq; U.custo = performance.now() - t0;
  }
  const g = U.g; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = a.t.papel; g.fillRect(0, 0, w, h);
  const F = U.f, k = e / F.e;
  g.drawImage(U.fundo, w / 2 - F.W * k / 2 + (F.x - V.x) * e, h / 2 - F.H * k / 2 + (F.z - V.z) * e, F.W * k, F.H * k);
  if (a.terra) {
    pintaNuvens(g, s);
    g.drawImage(U.rotulos, w / 2 - F.W * k / 2 + (F.x - V.x) * e, h / 2 - F.H * k / 2 + (F.z - V.z) * e, F.W * k, F.H * k);
  }
  pintaPontos(g, s);
  if (U.mw !== w + ',' + h + ',' + a.dim + ',' + (U.lat || 0)) moldura();
  g.drawImage(U.mol, 0, 0, w, h);
}
const eMin = () => Math.max(V.w, V.h * 1.2) / (A.R * 2.1), prende = () => {
  V.e = clamp(V.e, eMin(), 3); const L = A.R * .98; V.x = clamp(V.x, -L, L); V.z = clamp(V.z, -L, L);
};
// A ficha cobre um lado do mapa (embaixo, no celular em pé): o meio do que se vê fica deslocado
const sobra = () => {
  const q = U.lado; if (!q.offsetParent) return [0, 0];
  return q.offsetWidth > V.w * .8 ? [0, -(q.offsetHeight + 12) / 2] : [-(q.offsetWidth + 30) / 2, 0];
};
const vai = (x, z, e, cru) => {
  const [a, b] = cru ? [0, 0] : sobra(); e = clamp(e || V.e, eMin(), 3); V.vx = V.vz = 0; V.al = { x: x - a / e, z: z - b / e, e };
};
const zoom = (f, px = V.w / 2, py = V.h / 2) => {
  const b = V.al || V, e = clamp(b.e * f, eMin(), 3), k = 1 / V.e, wx = V.x + (px - V.w / 2) * k, wz = V.z + (py - V.h / 2) * k;
  V.al = { e, x: wx - (px - V.w / 2) / e, z: wz - (py - V.h / 2) / e };
  V.vx = V.vz = 0;
};
const toca = (x, y) => {
  let m = null, md = 1e9;
  for (const p of U.pts || []) {
    if (p.fora) continue; const d = Math.hypot(p.sx - x, p.sy - y);
    if (d > (p.r || 18) + (T.toque() ? 9 : 3)) continue;
    const q = d + (p.t === 'lugar' ? 24 : p.t === 'obra' ? 12 : 0);
    if (q < md) { md = q; m = p; }
  }
  return m;
};
function entradas(cv) {
  let ini = null, ut = 0; const l = () => [...U.pont.values()]; cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown',
    e => {
      if (e.button === 2) { marcar(e.offsetX, e.offsetY); return; }
      cv.setPointerCapture(e.pointerId);
      U.pont.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      const p = l(); V.al = null; V.vx = V.vz = 0;
      ini = { x: e.offsetX, y: e.offsetY, vx: V.x, vz: V.z, e: V.e, and: false,
        d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0, t: performance.now() };
    });
  cv.addEventListener('pointermove',
    e => {
      const p = U.pont.get(e.pointerId);
      if (!p) {
        const q = toca(e.offsetX, e.offsetY);
        if (q !== U.sobre) { if (q && (!U.sobre || U.sobre.nome !== q.nome)) som('passa'); U.sobre = q; }
        cv.style.cursor = q ? 'pointer' : 'grab'; debaixo(e.offsetX, e.offsetY); return;
      }
      const ag = performance.now(), dt = Math.max(8, ag - (ut || ag)) / 1000;
      ut = ag; const ox = p.x, oy = p.y; p.x = e.offsetX; p.y = e.offsetY; const q = l();
      if (q.length > 1 && ini.d) { V.e = clamp(ini.e * Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) / ini.d, eMin(), 3); ini.and = true; return; }
      if (!ini.and && Math.hypot(p.x - ini.x, p.y - ini.y) < 6) return;
      ini.and = true; U.mexendo = true; cv.style.cursor = 'grabbing'; V.x = ini.vx - (p.x - ini.x) / V.e;
      V.z = ini.vz - (p.y - ini.y) / V.e; V.vx = lerp(V.vx, -(p.x - ox) / V.e / dt, .4);
      V.vz = lerp(V.vz, -(p.y - oy) / V.e / dt, .4);
    });
  const sai = e => {
    const era = U.pont.delete(e.pointerId); U.mexendo = false; cv.style.cursor = 'grab'; if (!era || !ini) return;
    if (performance.now() - ut > 80) V.vx = V.vz = 0;
    if (!ini.and && e.type === 'pointerup') escolheP(toca(e.offsetX, e.offsetY) || ponto(e.offsetX, e.offsetY));
  };
  cv.addEventListener('pointerup', sai); cv.addEventListener('pointercancel', sai);
  cv.addEventListener('dblclick', e => { if (!toca(e.offsetX, e.offsetY)) zoom(1.8, e.offsetX, e.offsetY); });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0017), e.offsetX, e.offsetY); }, { passive: false });
  cv.addEventListener('pointerleave', () => { U.sobre = null; });
}
// Ponto do mapa que o controle aponta: o cursor, quando está na tela, ou a mira do meio
const mirado = () => { const p = Controle.ponteiro, r = p && U.cv.getBoundingClientRect(); if (p && p[0] > r.left && p[0] < r.right && p[1] > r.top && p[1] < r.bottom) return [p[0] - r.left, p[1] - r.top]; const [a, b] = sobra(); return [V.w / 2 + a, V.h / 2 + b]; };
const noMundo = (x, y) => [V.x + (x - V.w / 2) / V.e, V.z + (y - V.h / 2) / V.e];
function debaixo(x, y) {
  const [a, b] = noMundo(x, y), k = lido(A, a, b), ex = T.explorado(a, b, A.dim);
  U.coord.textContent = `${ex && k >= 0 && BIOMAS[A.B[k]] ? BIOMAS[A.B[k]].nome : 'Terra desconhecida'}  ·  ${Math.round(a)}, ${Math.round(b)}`;
}
function marcar(x, y) {
  const [a, b] = noMundo(x, y), m = VEU.marcador, p = toca(x, y); if (p && p.t === 'marca') VEU.marcador = null;
  else VEU.marcador = { x: Math.round(p ? p.x : a), z: Math.round(p ? p.z : b), dim: A.dim };
  som('carimbo'); Bus.emit('marcador', VEU.marcador, m); U.tp = 0; if (U.sel && U.sel.t === 'ponto') U.sel = null; lateral();
}

// ---------- ficha lateral ----------
// no criativo, qualquer ponto do mapa serve de destino
const ponto = (x, y) => { if (!Criativo.on) return null; const [a, b] = noMundo(x, y); return { t: 'ponto', x: Math.round(a), z: Math.round(b), nome: 'Este ponto', sub: `${Math.round(a)}, ${Math.round(b)}` }; };
function escolheP(p) {
  if (p && p.t === 'marca') { VEU.marcador = null; Bus.emit('marcador', null); som('click'); U.tp = 0; lateral(); return; }
  U.sel = p; if (p) som('click'); lateral();
}
const RUMO = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
const distancia = p => {
  const P = G.player, x = p.x - P.x, z = p.z - P.z, d = Math.hypot(x, z), r = RUMO[(Math.round(Math.atan2(x, -z) / (Math.PI / 4)) + 8) % 8];
  return d < 40 ? 'Você está aqui' : `${milhar(d)} blocos ao ${r}`;
};
function lateral() {
  if (!U) return;
  const S = U.lado, p = U.sel, M = T.mem, vias = Object.entries(M.via).filter(([, v]) => v.dim === A.dim).map(([id, v]) => ({
    t: 'via', id, x: v.x, z: v.z, nome: v.nome, sub: 'Pedra de viagem', v
  })).sort((a, b) => Math.hypot(a.x - G.player.x, a.z - G.player.z) - Math.hypot(b.x - G.player.x, b.z - G.player.z)), aqui = v =>
      Math.hypot(v.x - G.player.x, v.z - G.player.z) < 12, outras = Object.entries(M.via).filter(([, v]) => v.dim !== A.dim);
  S.classList.toggle('on', !!p); S.classList.toggle('viaja', !!U.viagem);
  const via = p && (p.t === 'via' ? p : p.t === 'lugar' ? vias.find(v => v.v.lugar === p.k) : null), R = p && p.l && p.l.reino &&
      REINOS[p.l.reino], ilu = p && p.t === 'lugar' ? (() => {
    const k = el('canvas.mp-ilu', { width: 280, height: 160 }), g = k.getContext('2d');
    if (!p.sabe) g.filter = 'saturate(.2) brightness(1.1) opacity(.6)';
    poeS(g, pcid(p.k), 140, 148, 144); return k;
  })() : null;
  limpa(S, p ? [el('button.mo-ff.mp-x', { onclick: () => escolheP(null), 'aria-label': 'Fechar' }, icone('fechar')), ilu, el('div.mp-f', R &&
      el('p.mp-r', { st: `--rc:${T.cor(R.cor)}` }, R.nome), el('h2', p.nome), el('p', p.sub), el('p.mp-d', icone('alvo'), distancia(p)), R &&
      p.sabe && Reg.npc[R.governa] && el('p.mp-d', icone('cidade'), `Governa: ${Reg.npc[R.governa].nome}`),
    el('div.mp-b',
      Criativo.on && el('button.botao.pri', { onclick: () => Criativo.vai({ x: p.x, z: p.z, dim: A.dim, nome: p.nome, lugar: p.t === 'lugar' ? p.l : undefined }) }, 'Ir para cá'),
      via && !Criativo.on && el('button.botao.pri', { disabled: aqui(via) || !!G.chefe, onclick: () => T.viaja(G, via.id) },
        aqui(via) ? 'Você está aqui' : 'Viajar'),
            p.leve && el('button.botao.pri', { onclick: () => { Historia.rastreia(p.chave); som('carimbo'); om.t = U.tp = -9; U.sel = null; lateral(); } },
          'Rastrear'),
      p.t === 'missao' && el('button.botao.fantasma', { onclick: () => G.abre('diario', { missao: p.chave }) }, 'Diário'),
      p.t !== 'missao' && el('button.botao.fantasma',
        {
          onclick: () => {
            VEU.marcador = { x: Math.round(p.x), z: Math.round(p.z), dim: A.dim };
            Bus.emit('marcador', VEU.marcador); som('carimbo'); U.tp = 0; T.recado('Marcador posto', 'bom');
          }
        }, 'Marcar')), p.t === 'lugar' && !via && !Criativo.on && el('p.tl-fraco',
      p.sabe ? 'A pedra de viagem daqui ainda dorme.' : 'Siga a estrada e descubra.'))]
    : [el('h3', U.viagem ? 'Para onde?' : 'Viagem rápida'),
      vias.length ? el('div.mp-l.rola',
        vias.map(v => el('button.mp-v' + (aqui(v) ? '.aqui' : ''),
          {
            onclick: () => { U.sel = v; som('click'); lateral(); vai(v.x, v.z, Math.max(V.e, .5)); }, ondblclick: () => !aqui(v) &&
                T.viaja(G, v.id)
          }, icone('viagem'), el('span', el('b', v.nome), el('small', distancia(v))))),
        outras.length ? [el('h4', 'Em outros mundos'),
          outras.map(([id, v]) => el('button.mp-v', { onclick: () => T.viaja(G, id) }, icone('portal'),
            el('span', el('b', v.nome), el('small', DIMS[v.dim].nome))))] : null) : el('p.tl-fraco',
        'Toque numa pedra de viagem para despertá-la. Ela aparece aqui e você pode voltar quando quiser.')]);
  U.lat = S.offsetParent && S.offsetHeight > V.h - 210 ? S.offsetWidth + 26 : 0;     // ficha comprida empurra a rosa dos ventos
  if (via && U.viagem && !T.toque()) { const b = S.querySelector('.botao.pri'); if (b) b.focus(); }
  if (vias.length && U.viagem && !p) { const b = S.querySelector('.mp-v:not(.aqui)'); if (b && !T.toque()) b.focus(); }
}

const noLado = () => { const f = document.activeElement; return !!(f && f.closest && f.closest('.mp-lado,.mp-z,.mp-ver,.tl-topo')); };
const tela = k => ({
  abre(g, arg) {
    G = g;
    const a = garante(), viagem = k === 'viagem', titulo = viagem ? 'Viajar' : 'Mapa';
    c = T.casca(G, k,
      {
                titulo, sub: a ? `${DIMS[G.dim].nome}, ${explorado(G.dim)}% explorado` : 'Sem mapa', semNav: viagem,
          pe: viagem ? [['↑ ↓', 'escolher'], ['Enter', 'ver'], ['Esc', 'voltar']] : [
          ['Arraste', 'mover'], ['Roda', 'aproximar'], ['C', 'onde estou'], ['V', 'pedras de viagem'], ['Botão direito', 'pôr marcador']]
      });
    if (!a) { c.append(el('div.painel.mp-sem', el('div.mo-nada', icone('mapa'), el('p', 'Este lugar não cabe em mapa nenhum.')))); return; }
    const cv = el('canvas.mp-cv', { tabindex: '0', 'aria-label': 'Mapa do mundo' }), caixa = el('div.mp-caixa', cv),
        lado = el('aside.painel.mp-lado');
    U = { cv, g: cv.getContext('2d'), a, pont: new Map(), sel: null, sobre: null, viagem, lado, suja: true, info: el('p.mp-info'),
      coord: el('p.mp-coord'), mira: el('i.mp-mira') };
    T.mapaMudou = T.mapaMudou || 0;
    caixa.append(U.info, U.coord, U.mira,
      el('div.mp-z', el('button.botao.icone', { onclick: () => zoom(1.5), 'aria-label': 'Aproximar' }, icone('mais')),
        el('button.botao.icone', { onclick: () => zoom(1 / 1.5), 'aria-label': 'Afastar' }, icone('menos')),
        el('button.botao.icone', { onclick: centro, 'aria-label': 'Onde estou' }, icone('alvo')),
        el('button.botao.icone.mp-abre',
          { onclick: () => { U.sel = null; lateral(); lado.classList.toggle('aberta'); som('click'); }, 'aria-label': 'Pedras de viagem' },
          icone('viagem'))),
      el('div.mp-ver', { role: 'group', 'aria-label': 'O que mostrar' }, VER.map(([q, n, gl]) => el('button.mp-vb' + (ver[q] === false ? '' : '.on'), {
        title: n, 'aria-label': n, 'aria-pressed': String(ver[q] !== false), onclick: e => {
          ver[q] = ver[q] === false; const b = e.currentTarget; b.classList.toggle('on', ver[q]); b.setAttribute('aria-pressed', String(ver[q]));
          U.tp = -9; U.sel = null; lateral(); som('click');
        },
      }, icone(gl), el('span', n)))), lado);
    c.append(caixa);
    const v0 = V && V.dim === a.dim ? V.e : 0;
    V = { x: G.player.x, z: G.player.z, e: .5, w: 100, h: 100, d: 1, al: null, vx: 0, vz: 0, dim: a.dim };
    const mede = () => {
      const r = caixa.getBoundingClientRect(); V.w = Math.max(50, r.width | 0); V.h = Math.max(50, r.height | 0);
      V.d = Math.min(1.5, devicePixelRatio || 1); cv.width = V.w * V.d; cv.height = V.h * V.d; U.suja = true;
    };
    mede(); U.obs = new ResizeObserver(mede); U.obs.observe(caixa); entradas(cv);
    lateral(); const e1 = v0 || (viagem ? .42 : .62); V.e = clamp(e1 * .72, eMin(), 3);
    if (arg && arg.ver) {
      V.x = lerp(G.player.x, arg.ver.x, .4); V.z = lerp(G.player.z, arg.ver.z, .4);
      vai(arg.ver.x, arg.ver.z, Math.max(.7, e1));
    } else vai(G.player.x, G.player.z, e1);
    requestAnimationFrame(quadro);
  },
  fecha() { if (U) { U.obs.disconnect(); U = null; } T.fechaCasca(); },
  // controle: o manche move, os gatilhos aproximam, a mira do meio escolhe; o direcional anda pela lista ao lado
  // com o cursor do analógico, ele escolhe como um mouse: o manche direito move o mapa, e a beirada também
  cursor() { if (!U || noLado()) return null; const r = U.cv.getBoundingClientRect(), [a, b] = sobra(); return [r.left + V.w / 2 + a, r.top + V.h / 2 + b]; },
  controle(m, dt) {
    if (!U) return 0; const cu = Controle.cursor, k = 640 * dt / V.e, q = V.al || V;
    if (cu) {
      const p = Controle.ponteiro, r = U.cv.getBoundingClientRect(), em = p && (document.elementFromPoint(p[0], p[1]) === U.cv || (p[0] < r.left || p[0] > r.right || p[1] > r.bottom) && p[1] > r.top), B = 46; let dx = m.rx, dz = m.ry;
      if (em) { if (p[0] < r.left + B && m.lx < 0 || p[0] > Math.min(r.right, innerWidth) - B && m.lx > 0) dx += m.lx; if (p[1] < r.top + B && m.ly < 0 || p[1] > Math.min(r.bottom, innerHeight) - B && m.ly > 0) dz += m.ly; }
      if (Math.hypot(dx, dz) > .05) { V.vx = V.vz = 0; q.x += dx * k; q.z += dz * k; if (V.al) { V.x += dx * k; V.z += dz * k; } }
    }
    const [x, y] = mirado(), z = m.rt - m.lt - (cu ? 0 : m.ry);
    if (!cu && Math.hypot(m.lx, m.ly) > .05) { V.vx = V.vz = 0; q.x += m.lx * k; q.z += m.ly * k; if (V.al) { V.x += m.lx * k; V.z += m.ly * k; } if (noLado()) Controle.foca(U.cv, true); }
    if (Math.abs(z) > .08) zoom(Math.exp(z * 1.8 * dt), x, y);
    if (Controle.ponteiro) return 2;
    U.mira.style.transform = `translate(${x}px,${y}px)`; const s = toca(x, y); if (s !== U.sobre) { if (s && (!U.sobre || U.sobre.nome !== s.nome)) som('passa'); U.sobre = s; }
    U.mira.classList.toggle('tem', !!s); debaixo(x, y); return cu ? 2 : 3;
  },
  direcao() { if (!U || noLado()) return false; const b = U.lado.querySelector('.botao.pri:not([disabled]),.mp-v:not(.aqui),.mp-v,.botao') || U.cv.parentElement.querySelector('.mp-z button'); if (b) Controle.foca(b); return true; },
  botao(b) {
    if (!U) return false; const [x, y] = mirado();
    if (b === 'LT' || b === 'RT') return true; if (b === 'X') { marcar(x, y); return true; } if (b === 'Y') { centro(); return true; }
    if (b === 'ok' && !noLado()) { const p = toca(x, y) || ponto(x, y); escolheP(p); const q = p && U.sel && U.lado.querySelector('.botao.pri:not([disabled]),.mp-b .botao:not([disabled])'); if (q) Controle.foca(q); return true; }
    if (b === 'volta' && noLado() && k === 'mapa') { if (U.sel) escolheP(null); Controle.foca(U.cv, true); return true; }
    return false;
  },
  tecla(g, t, e) {
    if (!U) return T.teclas(G, t, e);
    const foco = document.activeElement, no = foco && foco.closest && foco.closest('.mp-lado,.tl-topo'), s = { ArrowLeft: [-1, 0],
      ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[t];
    if (s && !no) { const b = V.al || V; vai(b.x + s[0] * 130 / V.e, b.z + s[1] * 130 / V.e, b.e, true); return true; }
    if (t === 'KeyC') { centro(); return true; }
    if (t === 'Equal' || t === 'NumpadAdd') { zoom(1.5); return true; }
    if (t === 'Minus' || t === 'NumpadSubtract') { zoom(1 / 1.5); return true; }
    if (t === 'KeyV') { const b = U.lado.querySelector('.mp-v,.botao'); if (b) b.focus(); return true; }
    return T.teclas(G, t, e, { semAbas: k === 'viagem', volta: () => { if (U.sel) { escolheP(null); return true; } return false; } });
  },
});
// Quanto do mundo já saiu de baixo das nuvens
const explorado = d => {
  const g = T.grade(d), m = Math.floor(TEMA[d].R / T.CEL), c0 = T.LADO / 2; let n = 0, tot = 0;
  for (let j = -m; j < m; j++) for (let i = -m; i < m; i++) { tot++; if (g[(j + c0) * T.LADO + i + c0]) n++; }
  return n ? Math.max(1, Math.round(n / tot * 100)) : 0;
};
const centro = () => { som('click'); vai(G.player.x, G.player.z, Math.max(V.e, .6)); };
Reg.tela.mapa = tela('mapa'); Reg.tela.viagem = tela('viagem');
// Com o jogo correndo, o mapa vai sendo amostrado de mansinho para já abrir pronto
Reg.sistema.push({
  nome: 'mapa', ordem: 95, atualiza(g) {
    if (g.state !== 'jogo' || !g.ready || U || (g.fps && g.fps < 40) ) return;
    this.t0 = this.t0 ?? g.t; if (g.t - this.t0 < 8) return;
    if (A && A.pronto && A.seed === g.world.seed && A.dim === g.dim) return;
    if (TEMA[g.dim]) trabalha(1);
  }, novo() { this.t0 = undefined; }, entraDim() { this.t0 = undefined; }
});
// Um pedaço do pergaminho para outras telas, com um selo no alvo. null enquanto o relevo não foi amostrado (chame trabalha(ms) até lá)
function recorte(x, z, w, h, e, alvo) {
  const a = garante(); if (!a || !a.terra || U) return null; const V0 = V, k = document.createElement('canvas'), d = Math.min(1.5, devicePixelRatio || 1);
  k.width = w * d; k.height = h * d; const g = k.getContext('2d');
  try {
    V = { x, z, e, w: w / 1.36, h: h / 1.36, d };
        U = { tp: performance.now(), pts: pontos().filter(p => p.t === 'lugar' || p.t === 'via') };
    if (alvo) U.pts.push({ t: 'missao', x: alvo.x, z: alvo.z, nome: '' });
    pintaFundo(); V.w = w; V.h = h;
    g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(U.fundo, 0, 0, w, h); pintaNuvens(g, 0); g.drawImage(U.rotulos, 0, 0, w, h); pintaPontos(g, .3);
  } catch (x1) { console.error('recorte do mapa', x1); } finally { U = null; V = V0; }
  return k;
}
// Desenho a tinta de uma cidade, lugar ou coisa do mapa, solto num canvas
const ilustra = (n, w, h = w) => {
    const k = el('canvas', { width: w, height: h }), s = DES[n] ? pde(n) : pcid(n), t = Math.min(w, h) * .82;
  poeS(k.getContext('2d'), s, w / 2, h * .93, t); return k;
};
T.mapa = { get atlas() { return A; }, trabalha, get visao() { return V; }, get aberta() { return U; }, recorte, ilustra };
})();
