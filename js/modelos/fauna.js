// Isekai Sandbox — fauna: bichos mansos e a baleia celeste. A primeira parte é o ateliê de formas orgânicas (Reg.feras), usado também por dragoes.js e veiculos.js.
'use strict';
(() => {
  // ============================== ateliê ==============================
  // Tudo aqui desenha numa Malha `m`, respeitando m.em, m.dupla, m.usa e m.cor. Diferenças para as formas de malha.js:
  // malhas sem emenda, cor pintada por vértice (degradês, listras, barriga clara) e um osso por anel, o que dá pele que dobra.
  const F = Reg.feras = {}, V = X34, PI = Math.PI, TAU = PI * 2;
  const rgb = F.rgb = c => Array.isArray(c) ? c : hexRgb(c);
  const mix = F.mix = (a, b, t) => { a = rgb(a); b = rgb(b); t = clamp(t, 0, 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const tom = F.tom = (c, k) => rgb(c).map(v => clamp(v * k, 0, 1));
  const ruido = F.ruido = new Simplex(77), sm = smooth;
  // Malha nova com o fecho rápido: mesmo formato de Malha.fim, mas solda as normais do traço por tabela numérica (dezenas de vezes menos lixo)
  F.nova = () => new Malha();
  // curva suave (Catmull-Rom) por pontos de qualquer dimensão; t de 0 a 1
  const curva = F.curva = (L, reto) => { const n = L.length - 1, D = L[0].length;
    return t => { const x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), k = x - i, b = L[i], c = L[i + 1], o = new Array(D);
      if (reto) { for (let j = 0; j < D; j++) o[j] = b[j] + (c[j] - b[j]) * k; return o; } const a = L[i - 1], d = L[i + 2];
      for (let j = 0; j < D; j++) { const p0 = a ? a[j] : 2 * b[j] - c[j], p3 = d ? d[j] : 2 * c[j] - b[j];
        o[j] = .5 * (2 * b[j] + (c[j] - p0) * k + (2 * p0 - 5 * b[j] + 4 * c[j] - p3) * k * k + (3 * b[j] - p0 - 3 * c[j] + p3) * k * k * k); } return o; };
    };
  // Despeja vértices e triângulos na malha. o: { cor(p,n,i) → [r,g,b,(emissão)], osso(p,i) → nome, nor }
  const emite = F.emite = (m, P, I, o = {}) => {
    const M = m.M, fl = m.fl, n = P.length, nT = I.length, W = M ? P.map(p => V.pt(M, p)) : P;
    const soma = (Q, s) => { const N = new Float64Array(n * 3);
      for (let i = 0; i < nT; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], A = Q[a], B = Q[b], C = Q[c], ux = B[0] - A[0], uy = B[1] - A[1],
        uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], x = (uy * vz - uz * vy) * s, y = (uz * vx - ux * vz) * s,
        z = (ux * vy - uy * vx) * s; for (const k of [a, b, c]) { N[k * 3] += x; N[k * 3 + 1] += y; N[k * 3 + 2] += z; } } const R = new Array(n);
      for (let i = 0; i < n; i++) { const x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2], l = Math.hypot(x, y, z) || 1; R[i] = [x / l, y / l, z / l];
        } return R; };
    const NW = o.nor && !M ? o.nor : soma(W, fl ? -1 : 1); if (o.fora) { const f = M ? V.dir(M, o.fora) : o.fora, k = o.liso ?? .7;
      for (const q of NW) { const x = q[0] * (1 - k) + f[0] * k, y = q[1] * (1 - k) + f[1] * k, z = q[2] * (1 - k) + f[2] * k, l = Math.hypot(x, y, z) || 1;
        q[0] = x / l; q[1] = y / l; q[2] = z / l; } }
    const NT = 0, NL = o.cor ? (M ? soma(P, 1) : NW) : null, C = o.cor ? P.map((p, i) => o.cor(p, NL[i], i)) : null,
        fo = typeof o.osso === 'string' ? () => o.osso : o.osso,
        B = fo ? P.map((p, i) => { const k = m.io[fo(p, i)]; if (k === undefined) throw new Error('osso não existe: ' + fo(p, i)); return k; }) : null;
    // com cor pintada, material, traço e emissão vêm de o (mat, traco), não do último m.cor
    const mt = o.cor || o.mat ? MAT[o.mat || 'pano'] : m.mt, ct = o.cor || o.mat ? o.traco ?? 1 : m.ct, em = o.cor ? 0 : m.e;
    for (let i = 0; i < nT; i += 3) for (const j of fl ? [0, 2, 1] : [0, 1, 2]) { const k = I[i + j], p = W[k], q = NW[k], c = C ? C[k] : m.c;
      m.P.push(p[0], p[1], p[2]); m.N.push(q[0], q[1], q[2]); m.UV.push(0, 0); m.CO.push(c[0], c[1], c[2], c.length > 3 ? c[3] : em);
      m.EX.push(B ? B[k] : m.o, m.sl, mt, ct); }
    return m;
  };
  // corpo lofteado: ctl = [[x, y, z, meia-largura, meia-altura p/ cima, meia-altura p/ baixo], ...] interpolado por curva suave.
  // o: { n anéis, seg lados, cima vetor de referência, cor(p,n,t,a), osso: 'nome' | [['a',.3],['b',1]] (até o t dado) | fn(t,p), bico:[k0,k1] (arredondamento
  // das pontas; 0 = corte reto), quad expoente (2 = elipse), forma(t,a) → multiplicador do raio, reto, anel (fecha em círculo) }
  const loft = F.loft = (m, ctl, o = {}) => {
    ctl = ctl.map(q => [q[0], q[1], q[2], q[3], q[4] ?? q[3], q[5] ?? q[4] ?? q[3]]); if (o.anel) ctl.push(ctl[0]);
    const seg = o.seg || 10, n = o.n || (ctl.length - 1) * 2, S = curva(ctl, o.reto), bico = o.bico || [1, 1], e2 = 2 / (o.quad || 2), A = [];
    let up = o.cima || [0, 1, 0];
    const C = []; for (let i = 0; i <= n; i++) C.push(S(i / n));
    for (let i = 0; i <= n; i++) { let a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)]; if (o.anel && (i === 0 || i === n)) { a = C[n - 1]; b = C[1]; }
      const d = V.un([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), k = V.dot(up, d); up = V.un([up[0] - d[0] * k, up[1] - d[1] * k, up[2] - d[2] * k]);
      A.push({ c: C[i], d, u: up, s: V.crz(up, d), t: i / n, w: Math.max(.0008, C[i][3]), h: Math.max(.0008, C[i][4]), g: Math.max(.0008, C[i][5]) }); }
    if (!o.anel) { const cupula = (r, s, k) => { const L = Math.min(r.w, (r.h + r.g) / 2) * k;
        return [.92, .62].map(q => { const f = Math.sqrt(1 - q * q);
            return { ...r, c: [r.c[0] + r.d[0] * L * q * s, r.c[1] + r.d[1] * L * q * s, r.c[2] + r.d[2] * L * q * s], w: r.w * f, h: r.h * f, g: r.g * f };
            }); }; const a = A[0], z = A[A.length - 1]; if (bico[0] > 0 && a.w > .003) A.unshift(...cupula(a, -1, bico[0]));
      if (bico[1] > 0 && z.w > .003) A.push(...cupula(z, 1, bico[1]).reverse()); }
    const P = [], I = [], T = [], G = [], N = A.length;
    for (const r of A) for (let j = 0; j < seg; j++) { const a = j / seg * TAU, ca = Math.cos(a), sa = Math.sin(a),
      x = Math.sign(ca) * Math.pow(Math.abs(ca), e2), y = Math.sign(sa) * Math.pow(Math.abs(sa), e2), f = o.forma ? o.forma(r.t, a) : 1, w = x * r.w * f,
      h = y * (sa > 0 ? r.h : r.g) * f; P.push([r.c[0] + r.s[0] * w + r.u[0] * h, r.c[1] + r.s[1] * w + r.u[1] * h, r.c[2] + r.s[2] * w + r.u[2] * h]);
      T.push(r.t); G.push(a); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg, a = i * seg + j, b = i * seg + k, c = a + seg, d = b + seg;
      I.push(a, b, d, a, d, c); }
    if (!o.anel) for (const [i, s] of [[0, 1], [N - 1, 0]]) { const r = A[i], q = P.length,
      L = (bico[s ? 0 : 1] > 0 ? Math.min(r.w, r.h) * .35 : 0) * (s ? -1 : 1); P.push([r.c[0] + r.d[0] * L, r.c[1] + r.d[1] * L, r.c[2] + r.d[2] * L]);
      T.push(r.t); G.push(PI / 2);
      for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; s ? I.push(q, i * seg + k, i * seg + j) : I.push(q, i * seg + j, i * seg + k); } }
    let vol = 0; for (let i = 0; i < I.length; i += 3) vol += V.dot(P[I[i]], V.crz(P[I[i + 1]], P[I[i + 2]]));
    if (vol < 0) for (let i = 0; i < I.length; i += 3) { const x = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = x; }
    const Q = o.osso, os = !Q ? null : typeof Q === 'string' ? () => Q : Array.isArray(Q) ? (p, i) => { for (const [k, t] of Q) if (T[i] <= t) return k;
      return Q[Q.length - 1][0]; } : (p, i) => Q(T[i], p);
    return emite(m, P, I, { cor: o.cor ? (p, q, i) => o.cor(p, q, T[i], G[i]) : null, osso: os, mat: o.mat, traco: o.traco, fora: o.fora, liso: o.liso });
  };
  // esferoide sem emenda. c centro, r [rx,ry,rz]
  F.bola = (m, c, r, o = {}) => { if (!Array.isArray(r)) r = [r, r, r]; const s = o.seg || 12, v = o.v || Math.max(4, Math.round(s * .6)),
    P = [[c[0], c[1] - r[1], c[2]]], I = [], N = [[0, -1, 0]];
    for (let j = 1; j < v; j++) for (let i = 0; i < s; i++) { const a = -i / s * TAU, b = j / v * PI, x = Math.sin(b) * Math.cos(a), y = -Math.cos(b),
      z = Math.sin(b) * Math.sin(a), f = o.forma ? o.forma(x, y, z) : 1; P.push([c[0] + x * r[0] * f, c[1] + y * r[1] * f, c[2] + z * r[2] * f]);
      N.push(V.un([x / r[0], y / r[1], z / r[2]])); } P.push([c[0], c[1] + r[1], c[2]]); N.push([0, 1, 0]); const T = P.length - 1;
    for (let i = 0; i < s; i++) { const k = (i + 1) % s; I.push(0, 1 + k, 1 + i);
      for (let j = 0; j < v - 2; j++) { const a = 1 + j * s + i, b = 1 + j * s + k; I.push(a, b, b + s, a, b + s, a + s); } const q = 1 + (v - 2) * s;
      I.push(q + i, q + k, T); } return emite(m, P, I, { cor: o.cor, osso: o.osso, mat: o.mat, traco: o.traco, nor: o.forma ? null : N }); };
  // torno em volta do eixo y local: perfil [[raio, y], ...]; ponto repetido = quina viva. o: { seg, achata:[x,z], p:[x,y,z], cor(p,n,k), dente(k,a) → multiplicador }
  F.torno = (m, L, o = {}) => { const s = o.seg || 14, [ax, az] = o.achata || [1, 1], [x, y, z] = o.p || [0, 0, 0], P = [], I = [], K_ = [];
    L.forEach(([r, h], k) => { for (let i = 0; i < s; i++) { const a = -i / s * TAU, f = r * (o.dente ? o.dente(k, a, i) : 1);
          P.push([x + Math.cos(a) * f * ax, y + h, z + Math.sin(a) * f * az]); K_.push(k); } });
    for (let j = 0; j < L.length - 1; j++) { if (L[j][0] === L[j + 1][0] && L[j][1] === L[j + 1][1]) continue;
      for (let i = 0; i < s; i++) { const k = (i + 1) % s, a = j * s + i, b = j * s + k; if (L[j][0] > 0) I.push(a, b, b + s);
        if (L[j + 1][0] > 0) I.push(a, L[j][0] > 0 ? b + s : b + s, a + s); } } return emite(m, P, I,
      { cor: o.cor ? (p, q, i) => o.cor(p, q, K_[i]) : null, osso: o.osso, mat: o.mat, traco: o.traco }); };
  // aro (toro) no plano xy local, raio R, espessura r. o: { seg, lados, arco:[a0,a1], achata }
  F.aro = (m, c, R, r, o = {}) => { const s = o.seg || 20, l = o.lados || 7, [a0, a1] = o.arco || [0, TAU], ch = !o.arco, P = [], I = [],
    w = Array.isArray(r) ? r : [r, r]; for (let i = 0; i < (ch ? s : s + 1); i++) { const a = a0 + (a1 - a0) * i / s;
      for (let j = 0; j < l; j++) { const b = j / l * TAU, q = R + Math.cos(b) * w[0];
        P.push([c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, c[2] + Math.sin(b) * w[1]]); } }
    for (let i = 0; i < s; i++) for (let j = 0; j < l; j++) { const k = (j + 1) % l, n = (i + 1) % (ch ? s : s + 1), a = i * l + j, b = i * l + k,
      d = n * l + j, e = n * l + k; I.push(a, d, e, a, e, b); } return emite(m, P, I, { cor: o.cor, osso: o.osso, mat: o.mat, traco: o.traco }); };
  // superfície livre de um lado só (o desenho vê os dois lados): f(u,v) → ponto
  F.folha = (m, nu, nv, f, o = {}) => { const P = [], I = [], U = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(f(i / nu, j / nv));
      U.push([i / nu, j / nv]); } const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i;
      I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
      } return emite(m, P, I, { cor: o.cor ? (p, n, i) => o.cor(p, n, U[i][0], U[i][1]) : null,
        osso: typeof o.osso === 'function' ? (p, i) => o.osso(U[i][0], U[i][1], p) : o.osso, mat: o.mat, traco: o.traco ?? 0 }); };
  // pena, folha, pétala ou escama: lâmina com nervura, fechada (ganha traço). a raiz, b ponta, larg, o: { cima normal, arco (barriga p/ cima), curva [x,y,z]
  // desvio do meio, c1, c2, c3 (raiz, meio, ponta), perfil(t), esp, n, emis }
  F.pena = (m, a, b, larg, o = {}) => {
    const n = o.n || 5, S = curva([a,
        [0, 1, 2].map(k => (a[k] + b[k]) / 2 + (o.curva ? o.curva[k] : 0) + (o.cima ? o.cima[k] : [0, 1, 0][k]) * (o.arco || 0)), b]),
    pf = o.perfil || (t => Math.pow(Math.sin(PI * Math.pow(clamp(t, 0, 1) * .96 + .04, .62)), .8)), L = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = S(t), w = Math.max(.001, larg * pf(t));
      L.push([...p, w, Math.max(.0008, (o.esp || larg * .16) * (1 - t * .6)), .0008]); } const c1 = rgb(o.c1 ?? m.c), c2 = rgb(o.c2 ?? c1),
    c3 = rgb(o.c3 ?? c2), em = o.emis || 0;
    return loft(m, L, { n, reto: 1, seg: o.seg || 4, fora: o.fora, liso: o.liso, cima: o.cima || [0, 1, 0], bico: [0, 0], osso: o.osso, mat: o.mat,
        traco: o.traco, cor: o.cor || ((p, q, t) => [...(t < .5 ? mix(c1, c2, t * 2) : mix(c2, c3, t * 2 - 1)), typeof em === 'function' ? em(t) : em]) }); };
  // tufo: mecha cônica curva de pelo. a raiz, b controle, c ponta, r raio [largura, espessura]
  F.tufo = (m, a, b, c, r, o = {}) => { const [w, e] = Array.isArray(r) ? r : [r, r * .7], n = o.n || 5, L = [];
    for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t,
      k = o.perfil ? o.perfil(t) : Math.pow(s, .8) * (.8 + .75 * Math.sin(Math.min(1, t * 1.7) * PI * .55));
      L.push([...[0, 1, 2].map(q => a[q] * s * s + 2 * b[q] * s * t + c[q] * t * t), Math.max(.001, w * k), Math.max(.001, e * k)]); }
    const c1 = rgb(o.c1 ?? m.c), c2 = rgb(o.c2 ?? c1), em = o.emis || 0, bj = [0, 1, 2].map(i => b[i] - (a[i] + c[i]) / 2), bl = Math.hypot(...bj),
    cl = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    return loft(m, L, { n, reto: 1, seg: o.seg || 5, fora: o.fora || (bl > cl * .12 ? bj.map(v => v / bl) : null), liso: o.liso, cima: o.cima || [0, 0, 1],
        bico: [0, 0], osso: o.osso, mat: o.mat, traco: o.traco, cor: o.cor || ((p, q, t) => [...mix(c1, c2, t), typeof em === 'function' ? em(t) : em]) }); };
  // olho de anime: calota com aro escuro, íris em degradê, pupila e brilhos. c centro, d para onde olha, r [largura, altura]
  // o: { iris (cor de baixo, clara), iris2 (cor de cima, escura), pupila:'redonda'|'fenda'|'nada', branco (cor da esclera, opcional), lado (1/-1 desloca o brilho), cima, bojo, emis }
  F.olho = (m, c, d, r, o = {}) => {
    const [w, h] = Array.isArray(r) ? r : [r, r], n = V.un(d), u0 = o.cima || [0, 1, 0], k0 = V.dot(u0, n),
        u = V.un([u0[0] - n[0] * k0, u0[1] - n[1] * k0, u0[2] - n[2] * k0]), s = V.crz(u, n), g = o.seg || 16, bj = (o.bojo ?? .35) * Math.min(w, h),
        pt = (R, a, e = 0) => { const x = Math.cos(a) * R * w, y = Math.sin(a) * R * h, z = bj * (1 - R * R) + e;
      return [0, 1, 2].map(i => c[i] + s[i] * x + u[i] * y + n[i] * z); };
    const c1 = rgb(o.iris ?? 0x59c8ff), c2 = rgb(o.iris2 ?? tom(c1, .35)), esc = rgb(o.aro ?? 0x17121f), em = o.emis ?? .22,
        br = o.branco ? rgb(o.branco) : null, fen = o.pupila === 'fenda', pu = o.pupila === 'nada' ? 0 : o.rp ?? (fen ? .2 : .42), ri = br ? .62 : .84;
    const aneis = [[0, 0]]; if (pu) aneis.push([pu, 0], [pu, 1]); aneis.push([(pu + ri) / 2, 1], [ri, 1], [ri, 2]);
    if (br) aneis.push([ri + .07, 2], [ri + .07, 3], [.9, 3], [.9, 2]); aneis.push([1, 2]);
    const P = [], K_ = [], I = [], Y = []; for (const [R, q] of aneis) for (let j = 0; j < g; j++) { const a = j / g * TAU, x = fen && R === pu ? .42 : 1,
      yy = fen && R === pu ? 3.4 : 1, p = pt(R, a); if (fen && R === pu) { const cx = Math.cos(a) * R * w * x, cy = Math.sin(a) * R * h * yy;
        for (let i = 0; i < 3; i++) p[i] = c[i] + s[i] * cx + u[i] * cy + n[i] * bj * (1 - .4 * Math.abs(Math.sin(a))); } P.push(p); K_.push(q);
      Y.push(Math.sin(a) * R); }
    for (let i = 0; i < aneis.length - 1; i++) { if (aneis[i][0] === aneis[i + 1][0]) continue;
      for (let j = 0; j < g; j++) { const k = (j + 1) % g, a = i * g + j, b = i * g + k; I.push(a, a + g, b + g); if (i) I.push(a, b + g, b); } }
    emite(m, P, I, { mat: 'olho', traco: 0,
        cor: (p, q, i) => K_[i] === 0 ? (pu ? [...tom(esc, .8), 0] : [...mix(c2, c1, .5), em]) : K_[i] === 1 ? [...mix(c1, c2, sm(-.35, .75, Y[i])),
          em] : K_[i] === 3 ? [...br, .1] : [...esc, 0] });
    if (o.brilho !== 0) { const L = (o.lado || 1), disco = (x, y, a, b) => { const Q = [], J = [], q = 7, C = pt(0, 0);
        const base = (X, Y_) => [0, 1, 2].map(i => c[i] + s[i] * X * w + u[i] * Y_ * h + n[i] * (bj * (1 - X * X - Y_ * Y_) + Math.min(w, h) * .05));
        Q.push(base(x, y)); for (let j = 0; j < q; j++) { const t = j / q * TAU; Q.push(base(x + Math.cos(t) * a, y + Math.sin(t) * b));
          J.push(0, 1 + j, 1 + (j + 1) % q); } emite(m, Q, J, { mat: 'chapado', traco: 0, cor: () => [1, 1, 1, 0] }); }; disco(-.34 * L, .38, .25, .27);
      disco(.36 * L, -.4, .12, .13); }
    return m;
  };
  // pedra lascada: faces planas. c centro, r raios, semente
  F.pedra = (m, c, r, sem, o = {}) => { const s = o.seg || 8, v = o.v || 5, R = rngOf(sem * 97 + 5), J = [], P = [], I = [];
    for (let j = 0; j <= v; j++) for (let i = 0; i < s; i++) { const b = clamp(j / v + (j && j < v ? (R() - .5) * .1 : 0), 0, 1) * PI,
      a = -(i + (j % 2) * .5 + (R() - .5) * .35) / s * TAU, k = .86 + R() * .24, x = Math.sin(b) * Math.cos(a), z = Math.sin(b) * Math.sin(a),
      y = -Math.cos(b), q = o.quad || .72, f = w => Math.sign(w) * Math.pow(Math.abs(w), q);
      J.push([c[0] + f(x) * r[0] * k, c[1] + f(y) * r[1] * (j && j < v ? k : .9), c[2] + f(z) * r[2] * k]); }
    const tri = (a, b, d) => { const n = P.length; P.push(J[a], J[b], J[d]); I.push(n, n + 1, n + 2); };
    for (let j = 0; j < v; j++) for (let i = 0; i < s; i++) { const k = (i + 1) % s, a = j * s + i, b = j * s + k;
      if (j) tri(a, b, (j + 1) * s + (j % 2 ? k : i));
      if (j < v - 1) { if (j % 2) tri(a, (j + 1) * s + k, (j + 1) * s + i); else tri(b, (j + 1) * s + k, (j + 1) * s + i); } } return emite(m, P, I,
      { cor: o.cor, osso: o.osso, mat: o.mat, traco: o.traco }); };
  // corpo de espírito: puxa as cores para a rampa a → b conforme o claro e o escuro, acende um pouco por dentro e vira energia no que já brilha. o: { a sombra, b luz, k mistura, em brilho }
  F.eterea = (m, o = {}) => { const a = rgb(o.a ?? 0x2a3a9a), b = rgb(o.b ?? 0xbfe6ff), k = o.k ?? .45, em = o.em ?? .16;
    for (let i = 0; i < m.P.length / 3; i++) { const j = i * 4, mt = m.EX[j + 2]; if (mt === MAT.chapado || mt === MAT.olho) continue;
      const L = clamp(m.CO[j] * .3 + m.CO[j + 1] * .55 + m.CO[j + 2] * .15, 0, 1), c = mix(a, b, L);
      for (let q = 0; q < 3; q++) m.CO[j + q] = clamp(lerp(m.CO[j + q], c[q], k), 0, 1); m.CO[j + 3] = Math.max(m.CO[j + 3], em); } return m; };
  // repinta os vértices criados desde i0 (use F.marca(m) antes): fn(p, n, cor) → cor
  F.marca = m => m.P.length / 3;
  F.pinta = (m, i0, fn) => {
    for (let i = i0; i < m.P.length / 3; i++) { const c = fn(m.P.slice(i * 3, i * 3 + 3), m.N.slice(i * 3, i * 3 + 3), m.CO.slice(i * 4, i * 4 + 3));
      if (c) { for (let k = 0; k < 3; k++) m.CO[i * 4 + k] = c[k]; if (c.length > 3) m.CO[i * 4 + 3] = c[3]; } } return m; };
  // cadeia de ossos por pontos: nomes base1, base2...; devolve a função t → osso para loft
  F.cadeia = (m, base, pai, pts) => { let p = pai; pts.forEach((q, i) => { m.osso(base + (i + 1), p, ...q); p = base + (i + 1); });
    return t => base + clamp(Math.floor(t * pts.length) + 1, 1, pts.length); };

  // ---- movimento ----
  // quanto a pose anda (0 parado, 1 andando, 2 correndo), suavizado por entidade
  F.ritmo = (e, vWalk) => { const v = Math.hypot(e.vx, e.vz),
    al = e.est === 'corre' ? 2 : e.est === 'anda' || e.est === 'nada' ? 1 : v > .3 && e.est !== 'ataque' ? (v > vWalk * 1.5 ? 2 : 1) : 0, t = e.idade || 0,
    d = clamp(t - (e._rt ?? t), 0, .1); e._rt = t; e._rk = e._rk === undefined ? al : e._rk + clamp(al - e._rk, -d * 4, d * 4); return e._rk; };
  // atraso: persegue um valor com mola simples (orelhas, caudas). Chame uma vez por quadro por chave
  F.mola = (e, k, alvo, rig = 60, am = 9) => { const s = e._ml || (e._ml = {}), q = s[k] || (s[k] = { x: alvo, v: 0, t: e.idade || 0 }),
    d = clamp((e.idade || 0) - q.t, 0, .05); q.t = e.idade || 0; q.v += ((alvo - q.x) * rig - q.v * am) * d; q.x += q.v * d; return q.x; };
  // golpe em três tempos a partir de def.golpes: { a: armação 0..1, i: impacto 0..1, r: recuperação 0..1 }
  F.golpe = e => { const g = e.est === 'ataque' && (e.def.golpes || []).find(q => q.nome === e.gn), k = e.gk || 0;
    if (!g) return { nome: '', a: 0, i: 0, r: 1, f: 0, arma: 0, dur: 0, k: 0 }; const T = g.prep + g.dur + g.rec, p = g.prep / T, d = (g.prep + g.dur) / T,
    a = sm(0, p, k), i = sm(p * .92, p + (d - p) * .5, k), r = sm(d, 1, k);
    return { nome: g.nome, a, i, r, k, f: i * (1 - r), arma: a * (1 - i), dur: k > p && k < d ? (k - p) / (d - p) : 0 }; };
  // piscada: 1 aberto, 0 fechado
  F.pisca = (e, t) => { const c = (t * .31 + e.ph) % 1; return c > .965 ? Math.abs(c - .9825) / .0175 : 1; };
  // partículas de um ponto do corpo (usar em def.extra): no máximo uma leva a cada `seg` segundos e só perto da câmera. fn(x,y,z) em coordenadas do mundo
  F.sopra = (e, k, seg, p, osso, pt, cam, lim, fn) => { if (typeof Fx === 'undefined') return; const a = e._fx || (e._fx = {}), t = e.idade || 0;
    if (t < (a[k] || 0)) return; a[k] = t + seg * (.7 + Math.random() * .6); const q = p.ponto(osso, pt);
    if (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] < lim * lim) fn(q[0] + cam[0], q[1] + cam[1], q[2] + cam[2]); };
  F.fagulha = (x, y, z, cor, tam, o) => Fx.parte({ x, y, z, vx: rnd(-.3, .3), vy: rnd(-.1, .5), vz: rnd(-.3, .3), vida: rnd(.5, 1.1), tam, tam2: 0,
      cel: 'brilho', cor, forca: 2, arrasto: 1, ...o });
  // chão luminoso, brilhos: atalho para G.pl sem alocar demais
  F.luz = (G, x, y, z, r, c) => { if (G.pl && G.pl.length < 24) G.pl.push({ x, y, z, r, c }); };
})();

(() => {
  // ============================== ferramentas de bicho ==============================
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos;
  // ossos em lista: [nome, pai, x, y, z]; '#' cria o par D (x>0) e E (x<0)
  const ossos = F.ossos = (m, L) => {
    for (const [n, pai, x, y, z] of L) if (n.includes('#')) for (const [s, q] of [['D', 1], ['E', -1]]) m.osso(n.replace('#', s), pai.replace('#', s), x * q,
      y, z); else m.osso(n, pai, x, y, z); };
  // ponto e normal na pele de um corpo feito com loft (mesmos ctl): t ao longo, a em volta (PI/2 = lombo)
  F.pele = (ctl, cima = [0, 1, 0], reto) => { ctl = ctl.map(q => [q[0], q[1], q[2], q[3], q[4] ?? q[3], q[5] ?? q[4] ?? q[3]]); const S = curva(ctl, reto);
    return (t, a, fora = 0) => { const q = S(t), b = S(Math.min(1, t + .01)), c = S(Math.max(0, t - .01)),
      d = X34.un([b[0] - c[0], b[1] - c[1], b[2] - c[2]]), k = X34.dot(cima, d), u = X34.un([cima[0] - d[0] * k, cima[1] - d[1] * k, cima[2] - d[2] * k]),
      s = X34.crz(u, d), w = q[3], h = sin(a) > 0 ? q[4] : q[5], x = cos(a), y = sin(a), n = X34.un([0, 1, 2].map(i => s[i] * x / w + u[i] * y / h));
      return { p: [0, 1, 2].map(i => q[i] + s[i] * x * w + u[i] * y * h + n[i] * fora), n, d, u, s }; }; };
  // ponto na pele, do lado +x, com o z e o y pedidos: { p, n }. Serve para pôr olho, bochecha, marca
  F.face = (ctl, z, y, fora = 0) => { const P = F.pele(ctl), S = curva(ctl.map(q => q.slice(0, 3))), s = S(0)[2] < S(1)[2] ? 1 : -1; let a = 0, b = 1;
    for (let i = 0; i < 20; i++) { const c = (a + b) / 2; (S(c)[2] - z) * s < 0 ? a = c : b = c; } const t = (a + b) / 2; let u = -1.4, v = 1.4;
    for (let i = 0; i < 20; i++) { const c = (u + v) / 2; P(t, c).p[1] < y ? u = c : v = c; } return P(t, (u + v) / 2, fora); };
  // Andar de quatro patas para quem usa os ossos corpo peito pescoco cabeca bF aF mF cT aT mT (com D/E).
  // o: { perna (comprimento), vel, amp, salto, balanco }. Devolve { r ritmo 0..2, f fase, g galope 0..1 }
  F.anda4 = (e, p, t, o) => {
    const r = F.ritmo(e, o.vel), ka = Math.min(r, 1), g = clamp(r - 1, 0, 1), A = lerp(o.amp || .42, (o.amp || .42) * 1.75, g),
        pas = 4 * o.perna * sin(A) * lerp(1, 1.55, g) * (e.escala || 1), an = e.andou || 0; e._f = (e._f || 0) + (an - (e._an ?? an)) / pas * TAU; e._an = an;
    const f = e._f, H = o.perna;
    for (const [s, dT, dF, gT, gF] of [['D', 0, .25, 0, .5], ['E', .5, .75, .1, .6]]) {
      const ft = f + lerp(dT, gT, g) * TAU, ff = f + lerp(dF, gF, g) * TAU, a = A * cos(ft) * ka, b = A * cos(ff) * ka, la = Math.max(0, -sin(ft)) * ka,
          lb = Math.max(0, -sin(ff)) * ka, sg = lerp(1, 1.35, g);
      p.soma('cT' + s, a + la * .22 * sg).soma('aT' + s, -la * .75 * sg + (1 - la) * a * .1).soma('mT' + s, la * .55 * sg - a * .45);
      p.soma('bF' + s, b + lb * .3 * sg).soma('aF' + s, -lb * 1.15 * sg).soma('mF' + s, -lb * .5 - b * .4); }
    const y = (cos(f * 2) * .018 * (1 - g) + (sin(f + .6) * .16 + .06) * g * (o.salto ?? 1)) * H * ka;
    p.t('corpo', 0, y, 0).soma('corpo', cos(f) * .13 * g * ka * (o.balanco ?? 1), 0, sin(f) * .025 * ka * (1 - g)).soma('peito', -cos(f + .5) * .14 * g * ka,
      sin(f) * .05 * ka * (1 - g)).soma('pescoco', cos(f * 2) * .04 * ka * (1 - g) - cos(f) * .08 * g).soma('cabeca',
      -cos(f * 2 + .5) * .04 * ka * (1 - g) + cos(f + .5) * .08 * g);
    return { r, f, g, ka };
  };
  // vida parada: respira, olha em volta, pisca. k = quanto (1 parado)
  F.vida = (e, p, t, k = 1, o = {}) => { const b = sin(t * (o.fol || 1.7) + e.ph); p.s('peito', 1 + b * .014 * k, 1 + b * .018 * k, 1);
    const ol = ruido.n2(t * .22, e.ph * 9) * .75 * k * (o.olha ?? 1), oy = ruido.n2(t * .19 + 40, e.ph * 9) * .22 * k * (o.olha ?? 1);
    p.soma('pescoco', oy * .5, ol * .45).soma('cabeca', oy * .5, ol * .6, ol * -.12);
    if (o.olhos !== 0) p.s('olhos', 1, Math.max(.08, e.est === 'dorme' ? 0 : F.pisca(e, t)), 1); return b; };
  const inclina = (e, p, k) => { const y = angDif(e.yaw, e._yw ?? e.yaw), d = Math.max(.008, (e.idade || 0) - (e._yt ?? 0)); e._yw = e.yaw;
    e._yt = e.idade || 0; const w = F.mola(e, 'curva', clamp(y / d, -3, 3), 40, 10);
    p.soma('corpo', 0, 0, w * k).soma('peito', 0, w * k * .8).soma('pescoco', 0, w * k * 1.2); return w; };
  F.inclina = inclina;

  // ============================== lebre-lume ==============================
  const LEBRE = { '': { a: 0xdfe5fb, b: 0x8f9fea, v: 0xeef1ff, luz: [.22, .86, 1], iris: 0x5fe4ff, iris2: 0x1c4fb0, orelha: 0xffc6de, galho: 0xd9d2ff },
    _alvor: { a: 0xf6dfc4, b: 0xe09a72, v: 0xfff3e4, luz: [1, .72, .18], iris: 0xffc84a, iris2: 0xa04a1a, orelha: 0xffb3b8, galho: 0xfff0d0 },
    _rosa: { a: 0xf6d6e6, b: 0xd07fb8, v: 0xffeef6, luz: [1, .38, .74], iris: 0xff8fc8, iris2: 0x8a2a7a, orelha: 0xff9fc4, galho: 0xffe6f4 } };
  for (const vk in LEBRE) Reg.modelo['lebre_lume' + vk] = () => {
    const C = LEBRE[vk], m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, .2, .16], ['peito', 'corpo', 0, .24, 0], ['pescoco', 'peito', 0, .32, -.1], ['cabeca', 'pescoco', 0, .37, -.13],
        ['olhos', 'cabeca', 0, .425, -.2], ['orA#', 'cabeca', .038, .5, -.12], ['orB#', 'orA#', .062, .66, -.06], ['bF#', 'peito', .062, .2, -.12],
        ['aF#', 'bF#', .064, .1, -.13], ['cT#', 'corpo', .1, .22, .16], ['aT#', 'cT#', .125, .09, .06], ['mT#', 'aT#', .125, .045, .17],
        ['rabo', 'corpo', 0, .25, .27]]);
    const pelo = (p, n) => mix(mix(C.a, C.b, sm(.1, .95, n[1]) * .85), C.v, sm(.15, -.5, n[1])),
        CO = [[0, .22, -.21, .05, .06], [0, .235, -.13, .098, .1, .1], [0, .245, 0, .116, .115, .12], [0, .25, .12, .135, .14, .14],
      [0, .235, .22, .11, .125, .13], [0, .2, .29, .05, .06]];
    m.usa('corpo'); loft(m, CO, { n: 11, seg: 12, osso: [['peito', .42], ['corpo', 1]], cor: pelo });
    m.usa('peito'); for (const [x, y, l] of [[-.05, .25, .1], [0, .27, .13], [.05, .25, .1], [-.028, .21, .1], [.028, .21, .1]]) tufo(m, [x, y + .05, -.17],
      [x * 1.2, y, -.25], [x * 1.3, y - l, -.215], [.042, .03], { c1: C.v, c2: mix(C.v, C.b, .3), n: 4 });
    // cabeça
    m.usa('cabeca'); const CB = [[0, .415, -.055, .06, .065], [0, .435, -.115, .104, .1, .092], [0, .43, -.19, .112, .097, .09],
      [0, .408, -.255, .083, .068, .068], [0, .395, -.292, .05, .045, .046]], ol = F.face(CB, -.215, .445, -.006);
    loft(m, CB, { n: 9, seg: 13, cor: (p, n) => mix(mix(C.a, C.b, sm(.25, 1, n[1]) * .75), C.v, Math.max(sm(.1, -.4, n[1]), sm(-.255, -.3, p[2]))) });
    m.cor(0xff8fae); bola(m, [0, .418, -.331], [.017, .012, .011], { seg: 7, v: 5 }); m.cor(0x6a4a7a, { contorno: 0 });
    for (const s of [-1, 1]) aro(m, [s * .013, .392, -.334], .013, .0026, { arco: [PI, TAU], seg: 6, lados: 4 });
    m.dupla((s, L) => {
      m.usa('olhos'); olho(m, ol.p, [ol.n[0], .1, ol.n[2] - .12], [.037, .046], { iris: C.iris, iris2: C.iris2, lado: s, seg: 14 });
      m.usa('cabeca'); for (const [y, a, l] of [[.4, -.02, .07], [.375, -.05, .06]]) tufo(m, [.075, y, -.17], [.12, y + a * .4, -.16],
        [.115 + l * .3, y + a, -.1], [.03, .018], { c1: C.a, c2: C.v, n: 3, cima: [0, 1, 0] });
      // orelhas longas com ponta acesa
      const O = [[.036, .485, -.125, .024, .016], [.05, .57, -.1, .042, .017], [.064, .68, -.045, .046, .015], [.08, .78, .03, .034, .012],
        [.092, .85, .1, .005, .004]], ou = t => t < .48 ? 'orA' + L : 'orB' + L;
      loft(m, O, { n: 9, seg: 8, cima: [0, 0, -1], osso: ou, cor: (p, n, t) => [...mix(mix(C.a, C.b, .5 + .3 * n[2]), C.luz, sm(.68, .95, t)),
            sm(.7, 1, t) * .8] });
      folha(m, 2, 6, (u, v) => { const q = curva(O)(.1 + v * .72), w = q[3] * .62 * sin(PI * Math.min(1, v * .9 + .1));
          return [q[0] + (u - .5) * 2 * w, q[1] + .006, q[2] - q[4] - .001]; },
        { osso: (u, v) => ou(.1 + v * .72), cor: (p, n, u, v) => mix(C.orelha, C.a, Math.abs(u - .5) * .6 + v * .2) });
      // galhada: haste e duas pontas
      const g = (a, b, c, r) => { m.usa('cabeca');
        tufo(m, a, b, c, [r, r], { n: 5, seg: 5, c1: C.galho, cor: (p, q, t) => [...mix(C.galho, C.luz, sm(.25, .8, t)), sm(.35, 1, t) * .9],
            perfil: t => 1 - t * .72 }); m.cor(C.luz, { emis: 1, contorno: 0 }); bola(m, c, .0125, { seg: 6, v: 4 }); };
      g([.028, .515, -.165], [.04, .63, -.22], [.125, .735, -.2], .014); g([.046, .605, -.2], [.05, .67, -.27], [.07, .72, -.31], .0105);
      g([.082, .68, -.212], [.085, .76, -.2], [.07, .82, -.18], .0095);
      // patas
      m.usa('bF' + L); loft(m, [[.062, .21, -.12, .036, .045], [.064, .13, -.13, .027, .03], [.064, .05, -.14, .022, .024], [.064, .022, -.155, .028, .022]],
        { n: 6, seg: 7, cima: [0, 0, -1], osso: [['bF' + L, .45], ['aF' + L, 1]], cor: (p, n, t) => mix(C.a, C.v, t) });
      m.usa('cT' + L); bola(m, [.098, .19, .13], [.058, .115, .125],
        { seg: 11, cor: (p, n) => mix(mix(C.a, C.b, sm(0, .9, n[1]) * .7), C.v, sm(0, -.7, n[1])) });
      loft(m, [[.122, .07, .19, .03, .03], [.126, .032, .13, .034, .028], [.126, .026, .03, .036, .026], [.126, .024, -.05, .03, .022]],
        { n: 5, seg: 8, osso: 'mT' + L, cor: (p, n) => mix(C.v, C.b, sm(.5, 1, n[1]) * .35) });
    });
    m.usa('rabo'); for (const [x, y, z, r] of [[0, .27, .315, .055], [.03, .29, .33, .036], [-.03, .285, .33, .036], [0, .31, .32, .035],
        [0, .265, .36, .036]]) bola(m, [x, y, z], r, { seg: 8, v: 6, cor: (p, n) => [...mix(C.v, C.luz, .35 + n[2] * .25), .22] });
    return m;
  };
  Reg.bicho.lebre_lume = { nome: 'Lebre-lume', modelo: e => 'lebre_lume' + (e.var || ''), w: .24, h: .62, escala: 1.15, hp: 8, dano: 0, vel: 3.4, def: 0,
    xp: 4, time: 'neutro', som: 'lebre', elem: 'luz', saque: [['pele_boreal', .25, 1, 1], ['po_estelar', .06, 1, 1]],
    comp: { tipo: 'passivo', visao: 9, medo: 1, foge: 7, salta: 1 }, golpes: [],
        nasce: { dims: ['auren'], biomas: ['campos', 'lume', 'cerejeiras', 'cristal', 'boreal'], dia: 1, noite: 1, peso: 10, grupo: [1, 3], max: 6 },
        longe: 90,
    inicia(e) { e.var = e.var ?? sorteia(['', '', '', '_rosa', '_alvor']); },
    anima(e, p, t) {
      const r = F.ritmo(e, 2.4), ka = Math.min(1, r), pas = lerp(.75, 1.7, clamp(r - 1, 0, 1)) * e.escala, an = e.andou || 0;
      e._f = (e._f || 0) + (an - (e._an ?? an)) / pas; e._an = an; const f = e._f % 1, ar = sin(PI * clamp((f - .18) / .7, 0, 1)) * ka,
          sobe = clamp(1 - f * 1.35, -1, 1) * ka;
      const est = sm(.1, .3, f) * (1 - sm(.62, .9, f)) * ka, enc = (1 - sm(0, .16, f)) * ka;
      p.t('corpo', 0, ar * .2 * lerp(.7, 1.25, r / 2) - enc * .03, 0).r('corpo', sobe * .42 * ar + enc * -.12).r('peito', est * .2 - enc * .25).r('cabeca',
        -sobe * .3 * ar + enc * .2);
      for (const s of ['D', 'E']) { const q = s === 'D' ? 0 : .04;
        p.r('cT' + s, -est * 1.25 + enc * .3 + sm(.7, 1, f) * .5 * ka).r('aT' + s, 0).r('mT' + s, est * -.9 - sm(.7, 1, f) * .3 * ka).r('bF' + s,
          est * .9 - sm(.75, .97, f + q) * .5 * ka - enc * .5).r('aF' + s, -est * .7); }
      const b = F.vida(e, p, t, 1 - ka, { fol: 3.4 }), or = F.mola(e, 'or', (e._ml && e._ml.y0 ? 0 : 0) - ar * .9 + sobe * .3, 90, 8),
          tr = Math.max(0, ruido.n2(t * 1.3, e.ph * 5) - .55) * 1.6;
      for (const [s, k] of [['D', 1], ['E', -1]]) {
        p.r('orA' + s, or * .7 - .06 + (k > 0 ? tr : 0), 0, k * -.05).r('orB' + s, or * .9 + b * .03 + (k > 0 ? tr * .6 : 0)); }
      p.r('rabo', sin(t * 9) * .12 * ka); if (e.est === 'dorme') p.r('cabeca', -.35).r('orA' + 'D', -.8).r('orAE', -.75).t('corpo', 0, -.035, 0);
      else if (!ka && ruido.n2(t * .1, e.ph) > .35) { p.soma('corpo', .42).soma('cabeca', -.36).t('corpo', 0, .05, 0);
        for (const s of ['D', 'E']) p.soma('cT' + s, -.42).soma('bF' + s, .55).soma('aF' + s, -1.1); } } };

  // ============================== cervo-lume ==============================
  Reg.modelo.cervo_lume = () => {
    const m = F.nova(), A = 0xdde3fa, B = 0x93a0ea, S = 0x6f7bd4, L_ = [.16, .8, 1], OURO = 0xffd98a;
    ossos(m, [['corpo', 'raiz', 0, 1.18, .3], ['peito', 'corpo', 0, 1.2, -.05], ['pescoco', 'peito', 0, 1.32, -.44], ['pesc2', 'pescoco', 0, 1.62, -.68],
        ['cabeca', 'pesc2', 0, 1.88, -.76], ['olhos', 'cabeca', 0, 1.965, -.86], ['boca', 'cabeca', 0, 1.88, -.84], ['orelha#', 'cabeca', .07, 1.99, -.74],
        ['bF#', 'peito', .12, 1.12, -.37], ['aF#', 'bF#', .12, .6, -.37], ['mF#', 'aF#', .12, .13, -.365], ['cT#', 'corpo', .12, 1.14, .38],
        ['aT#', 'cT#', .135, .8, .33], ['mT#', 'aT#', .13, .6, .48], ['uT#', 'mT#', .125, .12, .44], ['rabo', 'corpo', 0, 1.26, .56],
        ['lume1', 'cabeca', 0, 2.5, -.7], ['lume2', 'cabeca', 0, 2.5, -.7], ['lume3', 'cabeca', 0, 2.5, -.7]]);
    const CO = [[0, 1.21, -.6, .07, .1, .12], [0, 1.21, -.5, .15, .19, .22], [0, 1.2, -.32, .195, .225, .27], [0, 1.2, -.08, .2, .195, .235],
      [0, 1.21, .16, .185, .175, .185], [0, 1.22, .38, .185, .19, .19], [0, 1.2, .54, .13, .155, .17], [0, 1.17, .62, .05, .07]];
    const pelo = (p, n) => mix(mix(A, B, sm(-.15, -.85, n[1])), 0xf0f3ff, sm(.2, .9, n[1]) * .6), pele = F.pele(CO);
    m.usa('corpo'); loft(m, CO, { n: 15, seg: 14, osso: [['peito', .46], ['corpo', 1]], cor: pelo });
    // constelação no flanco: pintas de luz
    m.cor(L_, { emis: .95, contorno: 0 });
    m.dupla((s, L) => { for (const [t, a, r] of [[.24, .7, .022], [.3, .95, .014], [.36, .62, .018], [.44, .85, .024], [.52, 1.02, .014], [.58, .7, .02],
            [.66, .9, .026], [.72, .62, .015], [.78, .95, .02], [.84, .72, .014]]) { const q = pele(t, a, -.002); m.usa(t < .46 ? 'peito' : 'corpo');
          bola(m, q.p, [r * .5 + .004, r, r], { seg: 7, v: 5 }); } });
    // pescoço e juba
    loft(m, [[0, 1.24, -.4, .13, .17, .16], [0, 1.42, -.58, .098, .125, .13], [0, 1.64, -.7, .074, .092, .1], [0, 1.88, -.76, .066, .078, .085]],
      { n: 9, seg: 11, cima: [0, 0, -1], osso: [['pescoco', .5], ['pesc2', 1]], bico: [0, 0], cor: (p, n) => mix(A, B, sm(.2, .9, n[2]) * .5) });
    const juba = (o, a, b, c, r) => { m.usa(o); tufo(m, a, b, c, [r, r * .55], { n: 5, seg: 6, cima: [0, 0, -1], c1: 0xeef2ff, c2: mix(B, L_, .3) }); };
    for (const x of [-.09, -.045, 0, .045, .09]) { const k = 1 - Math.abs(x) * 5;
      juba('pescoco', [x, 1.36, -.63], [x * 1.4, 1.2, -.78], [x * 1.3, .98 - k * .07, -.63], .062);
      juba('pescoco', [x * 1.1, 1.24, -.62], [x * 1.3, 1.08, -.72], [x * 1.2, .87 - k * .06, -.54], .055);
      juba('pesc2', [x * .75, 1.6, -.745], [x * 1.1, 1.42, -.9], [x * 1.2, 1.24 - k * .05, -.76], .05); }
    for (const [y, z, c] of [[1.84, -.655, .2], [1.68, -.6, .24], [1.52, -.52, .25], [1.37, -.4, .24]]) for (const x of [-.035, .035]) {
      m.usa(y > 1.5 ? 'pesc2' : 'pescoco');
      tufo(m, [x, y, z], [x * 1.6, y - .01, z + .1], [x * 1.2, y - c, z + .07 + c * .35], [.05, .034], { n: 5, seg: 6, c1: 0xe8edff, c2: mix(B, L_, .3) }); }
    // cabeça
    const cab = [[0, 1.95, -.68, .055, .062], [0, 1.965, -.755, .088, .085, .09], [0, 1.95, -.85, .086, .076, .08], [0, 1.905, -.97, .058, .054, .055],
      [0, 1.87, -1.07, .043, .04, .04], [0, 1.855, -1.115, .036, .033, .032]];
    const oc = F.face(cab, -.868, 1.968, -.004); m.usa('cabeca');
    loft(m, cab, { n: 11, seg: 12, cor: (p, n) => mix(mix(A, B, sm(-.1, -.8, n[1]) * .8), 0xffffff, sm(.3, .9, n[1]) * .5) });
    m.cor(0x4a4a86, { mat: 'olho' }); bola(m, [0, 1.872, -1.138], [.026, .021, .018], { seg: 9, v: 6 });
    // losango de luz na testa
    m.cor(L_, { emis: 1, contorno: 0 });
    m.em({ p: [0, 2.022, -.875], r: [-.95, 0, 0] }, () => m.extruda([[0, .045], [.016, 0], [0, -.045], [-.016, 0]], .016));
    m.dupla((s, L) => {
      m.usa('olhos'); olho(m, oc.p, [oc.n[0], .08, oc.n[2] - .1], [.031, .04], { iris: 0x7af2ff, iris2: 0x2a52c8, lado: s, seg: 14 });
      m.usa('cabeca'); tufo(m, [oc.p[0] - .012, 2.004, -.905], [oc.p[0] + .02, 2.03, -.87], [oc.p[0] + .034, 1.995, -.815], [.006, .009],
        { n: 4, seg: 4, c1: 0x34345f });
      pena(m, [.065, 2.0, -.735], [.3, 2.07, -.66], .062, { cima: [-.2, .35, -.9], arco: .035, c1: A, c2: A, c3: B, osso: 'orelha' + L, n: 5, seg: 6,
          esp: .02 }); pena(m, [.085, 2.005, -.748], [.265, 2.06, -.682], .036, { cima: [-.2, .35, -.9], arco: .037, c1: 0xffc9e4, c2: 0xffb3d8, c3: 0xffe0f0,
          osso: 'orelha' + L, n: 4, esp: .012 });
      // galhada de luz
      const G = [[.042, 2.03, -.755, .024], [.12, 2.2, -.67, .025], [.28, 2.42, -.6, .023], [.42, 2.68, -.64, .019], [.45, 2.92, -.78, .013],
        [.38, 3.1, -.92, .003]], Sg = curva(G), cg = (p, n, t) => [...mix(mix(0xfff6e6, 0xcfe6ff, sm(0, .3, t)), L_, sm(.25, .85, t)), sm(.12, .8, t) * .88];
      m.usa('cabeca');
      loft(m, G, { n: 13, seg: 7, cima: [0, 0, 1], cor: cg, traco: .5 });
      for (const [t, d, l, r] of [[.1, [-.1, .35, -.95], .24, .014], [.3, [.35, .75, -.75], .3, .016], [.42, [.75, .75, .3], .22, .012],
          [.56, [.1, .7, -.95], .28, .014], [.68, [.85, .6, .1], .2, .011], [.82, [.55, .95, .1], .17, .009]]) { const q = Sg(t), D = X34.un(d),
        c = [0, 1, 2].map(i => q[i] + D[i] * l), md = [q[0] + D[0] * l * .6 + .02, q[1] + D[1] * l * .3, q[2] + D[2] * l * .6];
        tufo(m, q.slice(0, 3), md, c, [r, r], { n: 5, seg: 5, cor: (p, n, k) => [...mix(mix(0xcfe6ff, L_, t), L_, k), clamp(.3 + t * .4 + k * .5, 0, .95)],
            perfil: k => 1 - k * .8, traco: .4 }); m.cor(L_, { emis: 1, contorno: 0 }); bola(m, c, r * 1.1, { seg: 6, v: 4 }); }
      // folhinhas de luz penduradas
      for (const [t, q] of [[.36, .1], [.5, .13], [.62, .1], [.75, .12]]) { const a = Sg(t); m.cor(L_, { contorno: 0 });
        pena(m, [a[0], a[1] - .012, a[2]], [a[0] + .01, a[1] - q, a[2] + .015], .02, { cima: [0, 0, -1], c1: [.5, .95, 1], c2: [.2, .85, 1], c3: [.6, .6, 1],
            emis: .85, n: 3 }); }
      // pernas finas com casco dourado
      loft(m, [[.1, 1.2, -.36, .075, .13, .14], [.12, .98, -.36, .058, .085, .08], [.12, .76, -.365, .04, .05], [.12, .61, -.372, .041, .046],
          [.12, .44, -.365, .026, .031], [.12, .2, -.36, .024, .028], [.12, .12, -.368, .031, .036], [.12, .075, -.39, .032, .04]],
        { n: 14, seg: 8, cima: [0, 0, -1], bico: [1, .2], osso: [['bF' + L, .43], ['aF' + L, .84], ['mF' + L, 1]],
          cor: (p, n, t) => mix(A, S, sm(.35, 1, t) * .55) });
      loft(m, [[.1, 1.2, .38, .085, .2, .17], [.13, 1.0, .35, .085, .14, .13], [.137, .82, .335, .052, .072, .068], [.132, .68, .42, .036, .044, .046],
          [.13, .585, .485, .034, .038, .046], [.126, .38, .468, .025, .03], [.125, .17, .445, .024, .028], [.125, .115, .43, .031, .036],
          [.125, .075, .405, .032, .04]],
        { n: 16, seg: 8, cima: [0, 0, -1], bico: [1, .2], osso: [['cT' + L, .27], ['aT' + L, .47], ['mT' + L, .86], ['uT' + L, 1]],
          cor: (p, n, t) => mix(A, S, sm(.35, 1, t) * .55) });
      for (const [x, z, o] of [[.12, -.4, 'mF'], [.125, .395, 'uT']]) { m.usa(o + L);
        for (const k of [-1, 1]) loft(m, [[x + k * .014, .085, z + .012, .019, .03], [x + k * .017, .04, z - .008, .022, .036],
            [x + k * .018, .004, z - .02, .024, .042]], { n: 3, seg: 7, cima: [0, 0, -1], bico: [.4, 0], quad: 2.5, mat: 'metal',
            cor: (p, n, t) => mix(OURO, 0xc98a4a, t * .8) }); }
    });
    m.usa('rabo'); for (const [x, l] of [[0, .3], [-.04, .22], [.04, .22]]) tufo(m, [x * .5, 1.27, .57], [x, 1.32, .74], [x * 2, 1.27 - l, .76], [.055, .04],
      { c1: 0xeef2ff, c2: mix(B, L_, .4), emis: t => t * .2, cima: [0, 1, 0] });
    m.cor([.55, .95, 1], { emis: 1, contorno: 0 });
    for (const [k, a] of [[1, 0], [2, 2.1], [3, 4.2]]) { m.usa('lume' + k); bola(m, [cos(a) * .62, 2.5 + k * .12, -.7 + sin(a) * .5], .017, { seg: 6, v: 4 });
      bola(m, [cos(a + 1) * .5, 2.25 + k * .16, -.7 + sin(a + 1) * .62], .012, { seg: 6, v: 4 }); }
    return m;
  };
  Reg.bicho.cervo_lume = { nome: 'Cervo-lume', modelo: 'cervo_lume', w: .55, h: 1.9, hp: 60, dano: 9, vel: 4.6, def: 2, xp: 22, time: 'neutro', som: 'cervo',
    elem: 'luz', saque: [['couro', .7, 1, 2], ['po_estelar', .35, 1, 2], ['eter', .08, 1, 1]], longe: 130,
    comp: { tipo: 'manada', visao: 14, medo: .7, foge: 9, revida: 1 },
        golpes: [{ nome: 'chifrada', tipo: 'investida', alc: 3, dano: 9, prep: .5, dur: .35, rec: .6, cd: 3, elem: 'luz' }],
        nasce: { dims: ['auren'], biomas: ['lume', 'cristal', 'cerejeiras', 'campos'], dia: 1, noite: 1, peso: 4, grupo: [1, 3], max: 3 },
    anima(e, p, t, G) {
      const g = F.golpe(e), q = F.anda4(e, p, t, { perna: 1.05, vel: 3.2, amp: .36 }), k = 1 - q.ka, b = F.vida(e, p, t, k); inclina(e, p, .05);
      p.soma('pesc2', p.R[p.i('pescoco') * 3] * .3);
      for (const s of ['D', 'E']) { const j = s === 'D' ? 1 : -1, tr = Math.max(0, ruido.n2(t * 1.1, e.ph * 5 + j) - .5) * 1.4;
        p.soma('orelha' + s, 0, j * (tr * .7 + .1 * b), j * tr * .5); }
      p.r('rabo', .15 * sin(t * 1.2) * k - .5 * q.g + sin(t * 11) * Math.max(0, ruido.n2(t * .5, 3 + e.ph) - .5) * .6);
      const pasta = e.est === 'parado' ? sm(.15, .4, ruido.n2(t * .07, e.ph * 3 + 8)) * k : 0;
      p.soma('pescoco', -1.15 * pasta).soma('pesc2', -.75 * pasta).soma('cabeca', .55 * pasta + sin(t * 5) * .05 * pasta);
      p.soma('pescoco', g.arma * .25 - g.f * .85).soma('cabeca', g.arma * .1 - g.f * .7).soma('corpo', g.arma * .1 - g.f * .06).t('corpo', 0,
        p.D[p.i('corpo') * 3 + 1], g.arma * .18 - g.f * .4);
      for (const n of [1, 2, 3]) p.r('lume' + n, sin(t * .7 + n) * .12, t * .32 * (n % 2 ? 1 : -1) + n).t('lume' + n, 0, sin(t * 1.1 + n * 2) * .1, 0);
      if (e.est === 'dorme') { p.t('corpo', 0, -.72, 0);
        for (const s of ['D', 'E']) p.r('bF' + s, .5).r('aF' + s, -2.3).r('cT' + s, .7).r('aT' + s, -1.6).r('mT' + s, 1.5);
        p.r('pescoco', -.35, .7).r('cabeca', -.3); }
      if (G && G.sky && G.sky.night > .3) F.luz(G, e.x, e.y + 2.4, e.z, 9, [.25, .75, .95]); } };

  // ============================== raposa de várias caudas ==============================
  const RAPOSA = { '': { a: 0xff9a4a, b: 0xe0562e, v: 0xfff4e4, p: 0x5a2c3c, o: 0xffc9b0, iris: 0xffd24a, iris2: 0xc0481c, luz: 0 },
    _neve: { a: 0xdce6fb, b: 0x8aa4ea, v: 0xf0f4ff, p: 0x5f74c8, o: 0xffc4dc, iris: 0x7fe6ff, iris2: 0x2f5fd0, luz: [.35, .8, 1] },
    _noite: { a: 0x6a5bc4, b: 0x362c78, v: 0xe6dcff, p: 0x241c4c, o: 0xff9fd6, iris: 0xff8fe0, iris2: 0x7a2a9a, luz: [.85, .45, 1] } };
  for (const vk in RAPOSA) Reg.modelo['raposa' + vk] = () => {
    const C = RAPOSA[vk], m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, .5, .2], ['peito', 'corpo', 0, .5, -.05], ['pescoco', 'peito', 0, .55, -.26], ['cabeca', 'pescoco', 0, .72, -.36],
        ['olhos', 'cabeca', 0, .81, -.52], ['boca', 'cabeca', 0, .745, -.52], ['orelha#', 'cabeca', .1, .9, -.38], ['bF#', 'peito', .085, .46, -.21],
        ['aF#', 'bF#', .09, .26, -.19], ['mF#', 'aF#', .09, .07, -.21], ['cT#', 'corpo', .085, .48, .24], ['aT#', 'cT#', .1, .3, .19],
        ['mT#', 'aT#', .098, .17, .3]]);
    // caudas: três leques de quatro ossos
    const caudas = [[0, .12, 1.08], [.62, -.12, .95], [-.62, -.12, .95]].map(([yw, pt, k], c) => { const M = X34.rx(X34.ry(X34.at(0, .53, .36), yw), pt),
        L = [[0, 0, 0, .035], [0, .03, .13, .062], [0, .12, .3, .105], [0, .3, .44, .135], [0, .52, .5, .125], [0, .72, .47, .075],
          [0, .86, .4, .008]].map(q => [...X34.pt(M, [q[0], q[1] * k, q[2] * k]), q[3] * k]), S = curva(L), nm = 'rb' + c + '_';
        return { L, os: F.cadeia(m, nm, 'corpo', [0, .3, .52, .74].map(t => S(t).slice(0, 3))) }; });
    const pelo = (p, n) => mix(mix(C.a, C.b, sm(.15, .95, n[1]) * .8), C.v, sm(-.3, -.75, n[1]));
    m.usa('corpo'); loft(m, [[0, .53, -.36, .06, .075], [0, .52, -.27, .12, .125, .13], [0, .505, -.12, .128, .125, .14], [0, .5, .06, .108, .11, .105],
        [0, .51, .22, .115, .12, .11], [0, .52, .33, .085, .095, .09], [0, .52, .39, .035, .04]],
      { n: 13, seg: 12, osso: [['peito', .45], ['corpo', 1]], cor: pelo });
    loft(m, [[0, .53, -.24, .115, .13], [0, .63, -.31, .1, .105], [0, .75, -.36, .09, .095]],
      { n: 5, seg: 11, cima: [0, 0, -1], osso: 'pescoco', bico: [0, 0], cor: (p, n) => mix(mix(C.a, C.b, sm(0, .9, n[2]) * .6), C.v, sm(.05, -.4, n[2])) });
    // peitilho em mechas
    m.usa('pescoco'); for (const [x, y, w, l] of [[0, .64, .075, .24], [-.055, .63, .06, .2], [.055, .63, .06, .2], [-.03, .555, .06, .2],
        [.03, .555, .06, .2], [-.085, .58, .045, .15], [.085, .58, .045, .15]]) tufo(m, [x, y, -.385], [x * 1.3, y - .07, -.5], [x * 1.15, y - l, -.4],
      [w, w * .6], { c1: C.v, c2: mix(C.v, C.b, .18), n: 5, seg: 6, cima: [0, 0, -1] });
    // cabeça
    m.usa('cabeca'); const mascara = (p, n) => { const x = Math.abs(p[0]),
      lim = .765 + sm(.05, .17, x) * .055 + sm(-.5, -.6, p[2]) * .012 * (x > .02 ? 1 : 0);
      return mix(mix(C.a, C.b, sm(.35, 1, n[1]) * .55), C.v, sm(lim + .012, lim - .012, p[1])); };
    const CB = [[0, .82, -.235, .1, .1], [0, .845, -.32, .182, .165, .15], [0, .842, -.42, .2, .168, .155], [0, .81, -.5, .162, .128, .122],
      [0, .768, -.56, .083, .064, .066], [0, .752, -.625, .052, .044, .044], [0, .75, -.672, .03, .031, .03]], ol = F.face(CB, -.478, .846, -.008);
    loft(m, CB, { n: 18, seg: 16, cor: mascara });
    m.cor(0x2a1a28, { mat: 'olho' }); bola(m, [0, .772, -.688], [.024, .019, .018], { seg: 9, v: 6 }); m.usa('boca');
    loft(m, [[0, .716, -.53, .06, .012, .03], [0, .711, -.6, .038, .01, .022], [0, .718, -.65, .018, .008, .012]],
      { n: 4, seg: 8, cor: () => C.v && mix(C.v, C.p, .06) });
    m.dupla((s, L) => {
      m.usa('olhos'); olho(m, ol.p, [ol.n[0] - .1, .1, ol.n[2] - .35], [.046, .058], { iris: C.iris, iris2: C.iris2, pupila: 'fenda', lado: s });
      m.usa('cabeca'); tufo(m, [ol.p[0] - .05, .874, -.535], [ol.p[0] + .02, .925, -.515], [ol.p[0] + .055, .888, -.43], [.009, .013],
        { n: 5, seg: 4, c1: C.p });
      for (const [y, l, d] of [[.8, .13, .0], [.765, .12, -.045], [.73, .09, -.07]]) tufo(m, [.145, y, -.4], [.23, y + d * .4, -.41],
        [.215 + l * .4, y + d, -.34], [.055, .03], { c1: C.v, c2: C.v, n: 4, cima: [0, 1, 0] });
      const O = [[.108, .9, -.36, .092, .05], [.142, 1.03, -.36, .084, .038], [.18, 1.17, -.345, .05, .022], [.21, 1.28, -.33, .005, .004]];
      loft(m, O, { n: 8, seg: 9, cima: [0, 0, -1], osso: 'orelha' + L, cor: (p, n, t) => mix(mix(C.a, C.b, .4), C.p, sm(.58, .72, t)) });
      folha(m, 2, 5, (u, v) => { const q = curva(O)(.02 + v * .62), w = q[3] * .66 * (1 - v * .2);
          return [q[0] + (u - .5) * 2 * w, q[1], q[2] - q[4] * (1 - Math.abs(u - .5)) - .002]; },
        { osso: () => 'orelha' + L, cor: (p, n, u, v) => mix(C.o, tom(C.b, .55), v * .8) });
      m.usa('orelha' + L); tufo(m, [.075, .92, -.41], [.09, 1.0, -.44], [.13, 1.06, -.415], [.026, .014], { c1: C.v, c2: C.v, n: 4 });
      const meia = (p, y0) => mix(pelo(p, [0, 0, 0]), C.p, sm(y0 + .05, y0 - .03, p[1]));
      loft(m, [[.08, .5, -.21, .065, .09], [.09, .36, -.195, .05, .055], [.09, .24, -.19, .036, .038], [.09, .12, -.2, .031, .033],
          [.09, .05, -.215, .035, .036]], { n: 9, seg: 9, cima: [0, 0, -1], osso: [['bF' + L, .5], ['aF' + L, .9], ['mF' + L, 1]], cor: p => meia(p, .24) });
      loft(m, [[.075, .5, .23, .07, .12, .11], [.1, .39, .2, .07, .095, .085], [.103, .28, .19, .046, .055, .055], [.1, .175, .28, .032, .034, .04],
          [.098, .09, .285, .029, .031], [.098, .045, .265, .034, .036]],
        { n: 11, seg: 9, cima: [0, 0, -1], osso: [['cT' + L, .36], ['aT' + L, .6], ['mT' + L, 1]], cor: p => meia(p, .2) });
      for (const [z, o] of [[-.235, 'mF'], [.245, 'mT']]) { m.usa(o + L);
        bola(m, [.093, .034, z], [.041, .034, .056], { seg: 9, v: 6, cor: () => mix(C.p, C.p, 0) }); }
    });
    for (const { L, os } of caudas) {
      loft(m, L, { n: 14, seg: 9, osso: os, bico: [.5, 0], forma: (t, a) => 1 + .1 * sin(a * 3 + t * 9) * sm(.2, .5, t),
          cor: (p, n, t) => [...mix(mix(C.a, C.b, .25 + sm(.3, 1, n[1]) * .5), C.luz ? mix(C.v, C.luz, .5) : C.v,
              sm(.6, .72, t + sin(Math.atan2(n[0], n[2]) * 3) * .04)), C.luz ? sm(.6, .95, t) * .45 : 0] }) }
    return m;
  };
  Reg.bicho.raposa = { nome: 'Raposa de caudas', modelo: e => 'raposa' + (e.var || ''), w: .34, h: .95, escala: 1.05, hp: 26, dano: 5, vel: 4.2, def: 1,
    xp: 12, time: 'neutro', som: 'raposa', elem: 'fogo', saque: [['couro', .6, 1, 1], ['po_estelar', .15, 1, 1]], longe: 100,
    comp: { tipo: 'passivo', visao: 12, medo: .6, foge: 7, curiosa: 1 },
        golpes: [{ nome: 'mordida', tipo: 'salto', alc: 2.4, dano: 5, prep: .3, dur: .3, rec: .5, cd: 2 }],
        nasce: { dims: ['auren'], biomas: ['cerejeiras', 'outono', 'campos', 'boreal', 'lume'], dia: 1, noite: 1, peso: 6, grupo: [1, 2], max: 4 },
    inicia(e, G) { const b = G && G.bio;
      e.var = e.var ?? (b === BIO.boreal || b === BIO.geleiras ? '_neve' : b === BIO.lume || b === BIO.cristal ? sorteia(['_noite', '']) : sorteia(['', '',
            '', '_neve', '_noite'])); },
    anima(e, p, t) {
      const g = F.golpe(e), q = F.anda4(e, p, t, { perna: .44, vel: 2.8, amp: .45 }), k = 1 - q.ka; F.vida(e, p, t, k); inclina(e, p, .09);
      const y = p.D[p.i('corpo') * 3 + 1], mv = F.mola(e, 'rabo', -y * 3 - q.g * .35, 55, 7), tw = Math.max(0, ruido.n2(t * 1.4, e.ph * 7) - .5) * 1.2;
      for (const [s, j] of [['D', 1], ['E', -1]]) p.r('orelha' + s, -.12 * q.g - g.arma * .5, j * (j > 0 ? tw : tw * .3), j * -.08 * q.g);
      p.r('boca', -.45 * (g.arma * .6 + g.i * (1 - g.r)) - .06 * q.g);
      for (let c = 0; c < 3; c++) for (let i = 1; i < 5; i++) { const at = t * (1.5 + q.r * 1.6) + c * 1.1 - i * .75 + e.ph;
        p.r('rb' + c + '_' + i, (i < 3 ? -.2 * q.g : .12) + sin(at) * .09 * (1 + q.r * .4) + mv * (.35 + i * .12),
          sin(at * .8 + 1) * .13 * (1 + .3 * q.r) + (c === 1 ? -.1 : c === 2 ? .1 : 0) * q.g, 0); }
      p.soma('peito', -g.arma * .3 + g.f * .15).soma('cabeca', g.arma * .25).t('corpo', 0, y - g.arma * .1 + g.f * .3 * sin(PI * g.dur), -g.f * .35);
      for (const s of ['D', 'E']) p.soma('bF' + s, g.arma * .35 + g.f * .7).soma('cT' + s, g.arma * .4 - g.f * .8).soma('aT' + s, -g.arma * .5).soma('mT' + s,
        g.arma * .4);
      if (e.est === 'dorme') { p.t('corpo', 0, -.33, 0);
        for (const s of ['D', 'E']) p.r('bF' + s, .9).r('aF' + s, -1.7).r('cT' + s, 1).r('aT' + s, -1.5).r('mT' + s, .7);
        p.r('pescoco', -.7, .9).r('cabeca', -.2, .5); } } };

  // ============================== nuvelha ==============================
  const NUVEM = { '': { v: 0xeef2ff, m: 0xc6d2fb, s: 0x7f8fe2, cara: 0xf7dcd6, pe: 0x5f5690, ch: 0xffd27a },
    _tarde: { v: 0xffeadb, m: 0xf6b2b4, s: 0xb58ad8, cara: 0xfff0e0, pe: 0x6e4a86, ch: 0xffe09a },
    _trovao: { v: 0x9aa4d8, m: 0x5f68aa, s: 0x34356e, cara: 0xcfd6ff, pe: 0x2a2a52, ch: 0xffe25a } };
  for (const vk in NUVEM) Reg.modelo['nuvelha' + vk] = () => {
    const C = NUVEM[vk], m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, .62, .05], ['peito', 'corpo', 0, .62, -.05], ['pufo1', 'corpo', 0, .8, .25], ['pufo2', 'corpo', 0, .85, -.1],
        ['pescoco', 'peito', 0, .7, -.36], ['cabeca', 'pescoco', 0, .74, -.42], ['olhos', 'cabeca', 0, .75, -.66], ['orelha#', 'cabeca', .13, .82, -.5],
        ['bF#', 'peito', .15, .4, -.24], ['aF#', 'bF#', .15, .22, -.24], ['cT#', 'corpo', .15, .4, .26], ['aT#', 'cT#', .15, .22, .26],
        ['rabo', 'corpo', 0, .7, .5]]);
    const cn = (p, n) => { const k = n[1] * .65 + (p[1] - .62) * 1.1; return mix(mix(C.m, C.v, sm(-.05, .55, k)), C.s, sm(.05, -.85, k)); },
        lob = (x, y, z) => 1 + .045 * sin(x * 7 + y * 5) * cos(z * 6 - y * 4),
        P = (o, x, y, z, r, s = 13) => { m.usa(o); bola(m, [x, y, z], [r, r * .94, r], { seg: s, cor: cn, forma: lob }); };
    P('corpo', 0, .62, .05, .33, 16); P('peito', 0, .63, -.2, .27); P('corpo', 0, .64, .32, .25);
    for (const s of [1, -1]) { P('peito', s * .21, .6, -.14, .2); P('corpo', s * .25, .6, .12, .215); P('corpo', s * .17, .58, .34, .19);
      P('peito', s * .13, .8, -.2, .165, 11); P('pufo1', s * .14, .82, .17, .18, 11); P('peito', s * .13, .47, -.2, .16, 10);
      P('corpo', s * .14, .45, .2, .18, 10); } P('pufo2', 0, .9, -.04, .2); P('pufo1', 0, .88, .26, .17, 11); P('pufo2', .1, 1.0, .06, .1, 9);
    P('peito', 0, .75, -.34, .17, 11);
    m.usa('rabo'); bola(m, [0, .72, .57], .1, { seg: 10, cor: cn }); bola(m, [.03, .78, .62], .06, { seg: 8, cor: cn });
    const CB = [[0, .77, -.36, .1, .1], [0, .775, -.46, .145, .135, .13], [0, .755, -.57, .135, .115, .115], [0, .725, -.67, .1, .078, .08],
      [0, .712, -.72, .06, .05]], ol = F.face(CB, -.622, .772, -.004); m.usa('cabeca');
    loft(m, CB, { n: 9, seg: 13, cor: (p, n) => mix(C.cara, tom(C.cara, .82), sm(0, -.9, n[1])) });
    for (const [x, y, z, r] of [[0, .92, -.47, .105], [-.09, .9, -.43, .085], [.09, .9, -.43, .085], [0, .89, -.55, .068], [-.055, .945, -.4, .08],
        [.06, .955, -.41, .075]]) bola(m, [x, y, z], r, { seg: 9, cor: (p, n) => cn([0, p[1] - .25, 0], n) });
    m.cor(0xff9db4, { contorno: 0 }); bola(m, [0, .742, -.727], [.026, .015, .01], { seg: 8, v: 5 }); m.cor(0x5a3a5c, { contorno: 0 });
    for (const s of [-1, 1]) aro(m, [s * .016, .717, -.735], .016, .0035, { arco: [PI, TAU], seg: 6, lados: 4 });
    m.dupla((s, L) => {
      m.usa('olhos'); olho(m, ol.p, [ol.n[0] - .1, .04, ol.n[2] - .4], [.034, .044], { iris: 0xb09aff, iris2: 0x3a2a70, lado: s, seg: 14 }); m.usa('cabeca');
      m.cor([.2, .13, .26], { contorno: 0 });
      m.em({ p: [ol.p[0] + .008, ol.p[1] + .028, ol.p[2] - .012], r: [0, -.62, -.12] },
        () => aro(m, [0, -.012, 0], .037, .0056, { arco: [.35, PI - .35], seg: 7, lados: 4 }));
      m.cor(mix(C.cara, 0xff7a9a, .55), { contorno: 0 });
      m.em({ p: [.114, .728, -.628], r: [0, -.78, 0] }, () => bola(m, [0, 0, 0], [.022, .013, .006], { seg: 8, v: 5 }));
      pena(m, [.12, .81, -.49], [.27, .735, -.47], .046, { cima: [0, .5, -.86], arco: .03, c1: C.cara, c2: C.cara, c3: tom(C.cara, .85), osso: 'orelha' + L,
          n: 4, seg: 6, esp: .018 });
      // chifre enrolado
      const H = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 5.4, r = .082 * (1 - i / 12 * .6);
        H.push([.125 + i * .0062, .865 - .02 + sin(a + 1.7) * r, -.455 + cos(a + 1.7) * r * -1, .036 * (1 - i / 12 * .8)]); } m.usa('cabeca'); m.cor(C.ch);
      loft(m, H, { n: 18, seg: 7, bico: [0, 1], cor: (p, n, t) => mix(C.ch, tom(C.ch, .62), (Math.floor(t * 18) % 2) * .5) });
      for (const [z, a, b] of [[-.24, 'bF', 'aF'], [.26, 'cT', 'aT']]) {
        loft(m, [[.145, .44, z, .058, .058], [.15, .28, z, .044, .044], [.15, .14, z, .038, .038], [.15, .1, z - .005, .044, .046]],
          { n: 5, seg: 8, cima: [0, 0, -1], osso: [[a + L, .5], [b + L, 1]], bico: [0, 0], cor: (p, n, t) => mix(C.cara, tom(C.cara, .8), t) }); m.usa(b + L);
        m.cor(C.pe); loft(m, [[.15, .11, z - .004, .045, .048], [.15, .05, z - .012, .05, .056]], { n: 2, seg: 9, cima: [0, 0, -1], bico: [0, .5] }); }
    });
    // fita e guizo
    m.usa('pescoco'); m.cor(vk === '_trovao' ? 0xffd84a : 0xff6d8e);
    m.em({ p: [0, .655, -.44], r: [PI / 2 - .5, 0, 0] }, () => aro(m, [0, 0, 0], .15, [.012, .02], { seg: 16, lados: 6 })); m.cor(0xffd45e, { mat: 'metal' });
    bola(m, [0, .59, -.585], .036, { seg: 10 }); m.cor(0x6a4420); bola(m, [0, .573, -.607], [.02, .006, .012], { seg: 7, v: 4 });
    return m;
  };
  Reg.bicho.nuvelha = { nome: 'Nuvelha', modelo: e => 'nuvelha' + (e.var || ''), w: .45, h: 1.05, hp: 22, dano: 3, vel: 2.1, def: 1, xp: 8, time: 'neutro',
    som: 'nuvelha', elem: 'vento', saque: [['la_nuvem', 1, 1, 3]], longe: 110,
    comp: { tipo: 'manada', visao: 8, medo: .5, foge: 5 },
        golpes: [{ nome: 'cabecada', tipo: 'investida', alc: 2, dano: 3, prep: .5, dur: .3, rec: .6, cd: 3 }],
        nasce: { dims: ['auren'], biomas: ['campos', 'pilares', 'cerejeiras', 'boreal'], dia: 1, peso: 8, grupo: [2, 5], max: 7 },
    inicia(e) { e.var = e.var ?? sorteia(['', '', '', '', '_tarde', '_trovao']); },
    anima(e, p, t) {
      const g = F.golpe(e), r = F.ritmo(e, 1.6), ka = Math.min(1, r), an = e.andou || 0; e._f = (e._f || 0) + (an - (e._an ?? an)) / .62 * TAU; e._an = an;
      const f = e._f, bo = sin(t * 1.5 + e.ph), pulo = Math.abs(sin(f / 2)) * ka;
      p.t('corpo', 0, .06 + bo * .022 * (1 - ka) + pulo * .13 * (1 + .5 * clamp(r - 1, 0, 1)), 0).r('corpo', sin(f) * .06 * ka, 0, sin(f / 2) * .07 * ka);
      const q = F.mola(e, 'q', pulo, 120, 7); p.s('corpo', 1 + (.03 - q * .06) * ka + bo * .008, 1 - (.03 - q * .06) * ka - bo * .008, 1).s('pufo1',
        1 + sin(t * 1.9 + 1) * .035 + q * .06 * ka).s('pufo2', 1 + sin(t * 1.6 + 3) * .04 + q * .08 * ka).r('rabo', 0, sin(t * (3 + r * 6)) * .3);
      for (const [s, j] of [['D', 0], ['E', PI]]) {
        p.r('bF' + s, sin(f / 2 + j) * .6 * ka + sin(t * 1.3 + j) * .06).r('aF' + s, -Math.max(0, cos(f / 2 + j)) * .6 * ka).r('cT' + s,
          -sin(f / 2 + j) * .6 * ka + sin(t * 1.2 + j) * .06).r('aT' + s, -Math.max(0, -cos(f / 2 + j)) * .5 * ka); const k = s === 'D' ? 1 : -1;
        p.r('orelha' + s, 0, 0, k * (q * .5 * ka + Math.max(0, ruido.n2(t, e.ph + j) - .5))); }
      const b = F.vida(e, p, t, 1 - ka, { olhos: 0 });
      p.s('olhos', 1, e.est === 'dorme' ? .08 : Math.max(.08, F.pisca(e, t) * (r > 1.2 ? 1.1 : .85)), 1).s('cabeca', 1.22);
      p.soma('cabeca', -.1 * ka * sin(f) + g.arma * .3 - g.f * .7).soma('corpo', g.arma * .12 - g.f * .1);
      if (e.est === 'parado') { const c = sm(.2, .45, ruido.n2(t * .06, e.ph * 4));
        p.soma('pescoco', -.55 * c).soma('cabeca', -.35 * c + sin(t * 6) * .06 * c); }
      if (e.est === 'dorme') p.t('corpo', 0, -.2 + bo * .02, 0).soma('cabeca', -.3); } };

  // ============================== capivara ==============================
  Reg.modelo.capivara = () => {
    const m = F.nova(), A = 0xc98a5a, B = 0x9a5f45, C = 0xe3b07c, E = 0x5b3540;
    ossos(m, [['corpo', 'raiz', 0, .42, .2], ['peito', 'corpo', 0, .44, -.05], ['pescoco', 'peito', 0, .52, -.3], ['cabeca', 'pescoco', 0, .62, -.42],
        ['olhos', 'cabeca', 0, .735, -.57], ['orelha#', 'cabeca', .1, .81, -.43], ['bF#', 'peito', .14, .3, -.25], ['aF#', 'bF#', .145, .14, -.25],
        ['cT#', 'corpo', .15, .32, .33], ['aT#', 'cT#', .16, .15, .33], ['laranja', 'cabeca', 0, .845, -.47]]);
    const pelo = (p, n) => mix(mix(A, B, sm(.2, 1, n[1]) * .55), C, sm(-.1, -.8, n[1]) * .6);
    m.usa('corpo'); loft(m, [[0, .47, -.44, .1, .13], [0, .47, -.34, .19, .2, .19], [0, .465, -.14, .235, .22, .235], [0, .465, .1, .255, .235, .255],
        [0, .455, .33, .245, .235, .245], [0, .43, .5, .175, .18, .19], [0, .41, .58, .07, .08]],
      { n: 14, seg: 14, quad: 2.25, osso: [['peito', .42], ['corpo', 1]], cor: pelo });
    m.usa('cabeca'); loft(m, [[0, .6, -.32, .13, .15], [0, .67, -.42, .15, .145, .14], [0, .685, -.54, .148, .125, .13], [0, .665, -.66, .13, .108, .118],
        [0, .648, -.76, .118, .1, .108], [0, .642, -.83, .095, .082, .09]],
      { n: 13, seg: 14, quad: 2.7, cor: (p, n) => mix(pelo(p, n), mix(B, E, .5), sm(-.72, -.85, p[2]) * .75) });
    m.cor(E, { contorno: 0 });
    for (const s of [-1, 1]) m.em({ p: [s * .035, .685, -.861], r: [0, 0, s * .5] }, () => bola(m, [0, 0, 0], [.016, .009, .008], { seg: 7, v: 4 }));
    aro(m, [0, .628, -.862], .032, .0045, { arco: [PI * 1.12, PI * 1.88], seg: 7, lados: 4 });
    m.dupla((s, L) => {
      m.usa('olhos'); m.cor(0x33202c, { contorno: 0 });
      m.em({ p: [.1385, .75, -.585], r: [0, .32 - PI / 2, 0] }, () => aro(m, [0, .012, 0], .027, .006, { arco: [PI * 1.08, PI * 1.92], seg: 8, lados: 5 }));
      m.usa('cabeca'); m.cor(0xff9c86, { contorno: 0 });
      m.em({ p: [.136, .69, -.645], r: [0, -1.2, 0] }, () => bola(m, [0, 0, 0], [.028, .016, .006], { seg: 9, v: 5 }));
      m.usa('orelha' + L); bola(m, [.112, .832, -.42], [.03, .042, .018], { seg: 9, cor: (p, n) => mix(B, 0xe9a08a, sm(.2, -.8, n[2])) });
      loft(m, [[.12, .36, -.25, .085, .1], [.145, .22, -.255, .06, .07], [.148, .1, -.26, .047, .05], [.148, .04, -.275, .055, .055]],
        { n: 7, seg: 9, cima: [0, 0, -1], osso: [['bF' + L, .5], ['aF' + L, 1]], cor: (p, n, t) => mix(A, E, sm(.35, 1, t) * .75) });
      loft(m, [[.12, .36, .32, .1, .15], [.155, .22, .31, .07, .09], [.16, .1, .32, .048, .055], [.16, .04, .3, .055, .06]],
        { n: 7, seg: 9, cima: [0, 0, -1], osso: [['cT' + L, .5], ['aT' + L, 1]], cor: (p, n, t) => mix(A, E, sm(.35, 1, t) * .75) });
      for (const [z, o] of [[-.3, 'aF'], [.27, 'aT']]) { m.usa(o + L);
        for (const x of [-.03, 0, .03]) bola(m, [.152 + x, .022, z - .02 + Math.abs(x) * .4], [.02, .02, .036], { seg: 7, v: 5, cor: () => mix(E, B, .25) });
        }
    });
    m.usa('laranja'); bola(m, [0, .895, -.47], [.082, .074, .082],
      { seg: 14, cor: (p, n) => mix(mix(0xff9a1f, 0xffc34a, sm(0, .9, n[1])), 0xe86a1a, sm(0, -.9, n[1])) }); m.cor(0x5f8a3a);
    torno(m, [[.012, 0], [.007, .025]], { p: [0, .965, -.47], seg: 6 });
    pena(m, [0, .972, -.47], [.085, .995, -.5], .026, { arco: .018, c1: 0x3f9a4a, c2: 0x6cc24e, c3: 0x9ade62, n: 4 });
    m.usa('peito'); // toalhinha dobrada no lombo
    m.em({ p: [0, .692, .02], r: [-.02, .16, 0] }, () => { m.cor(0xffffff); m.caixa(0, .012, 0, .24, .035, .15, .014); m.cor(0xff7f9d);
        m.caixa(0, .0125, .045, .242, .036, .016, .004); m.caixa(0, .0125, -.045, .242, .036, .016, .004); });
    return m;
  };
  Reg.bicho.capivara = { nome: 'Capivara zen', modelo: 'capivara', w: .42, h: .9, escala: 1.1, hp: 40, dano: 0, vel: 1.5, def: 2, xp: 2, time: 'neutro',
    som: 'capivara', elem: 'agua', saque: [['couro', .4, 1, 1]], longe: 90,
    comp: { tipo: 'passivo', visao: 6, medo: 0, zen: 1, agua: 1 }, golpes: [],
        nasce: { dims: ['auren'], biomas: ['cerejeiras'], agua: 1, peso: 2, grupo: [2, 4], max: 5, so: 'termas' },
    anima(e, p, t) {
      const q = F.anda4(e, p, t, { perna: .3, vel: 1.4, amp: .5, salto: .7 }), k = 1 - q.ka, b = sin(t * 1.1 + e.ph);
      p.s('peito', 1 + b * .012 * k, 1 + b * .016 * k, 1); p.soma('cabeca', b * .025 * k, ruido.n2(t * .1, e.ph) * .3 * k, 0);
      const tw = Math.max(0, ruido.n2(t * 1.5, e.ph * 3) - .6) * 2; p.r('orelhaD', 0, 0, -tw * .5).r('orelhaE', 0, 0, tw * .35);
      const c = F.mola(e, 'lar', p.D[p.i('corpo') * 3 + 1] * 4, 80, 6);
      p.r('laranja', c * .4, 0, sin(q.f) * .05 * q.ka).t('laranja', 0, Math.abs(c) * .06, 0);
      if (e.swim || e.senta || e.est === 'senta') {
        p.t('corpo', 0, -.1 + b * .012, 0).r('corpo', .42).r('peito', .02).r('pescoco', -.2).r('cabeca', -.2 + b * .02);
        for (const s of ['D', 'E']) p.r('cT' + s, .75).r('aT' + s, .25).r('bF' + s, -.35).r('aF' + s, -.1); }
      if (e.est === 'dorme') { p.t('corpo', 0, -.18, 0); for (const s of ['D', 'E']) p.r('bF' + s, 1.2).r('aF' + s, -.3).r('cT' + s, 1.2).r('aT' + s, -.2);
        p.r('cabeca', -.2); } } };
})();

(() => {
  // ============================== o que voa e o que nada ==============================
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido, ossos } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos;
  // voo simples: vai suave para (tx,ty,tz) na velocidade v, virando no máximo `giro` rad/s; inclina nas curvas
  F.voaPara = (e, tx, ty, tz, v, giro, dt) => { const dx = tx - e.x, dy = ty - e.y, dz = tz - e.z, h = Math.hypot(dx, dz),
    al = angDif(Math.atan2(-dx, -dz), e.yaw), w = clamp(al * 2, -giro, giro); e.yaw += w * dt; e._w = lerp(e._w || 0, w, 1 - Math.exp(-dt * 3));
    const a = 1 - Math.exp(-dt * 2.2), pt = clamp(Math.atan2(dy, Math.max(h, 4)), -.7, .6); e._p = lerp(e._p || 0, pt, a); e.vx = -sin(e.yaw) * cos(e._p) * v;
    e.vz = -cos(e.yaw) * cos(e._p) * v; e.vy = sin(e._p) * v; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; return h; };
  const pertoDoJogador = (e, G, r) => { const P = G.player; return P && !P.fly && (P.x - e.x) ** 2 + (P.y - e.y) ** 2 + (P.z - e.z) ** 2 < r * r; };

  // ============================== passarinhos ==============================
  const PASSARO = { _azul: { a: 0x3f8df0, b: 0x2450c0, v: 0xfff2dc, p: 0xff9f6a, as: 0x1c3a9a, bi: 0xffb43a },
    _coral: { a: 0xff7f8e, b: 0xd63f74, v: 0xffe9dc, p: 0xffd1c2, as: 0x8a2a66, bi: 0xffc84a },
    _lima: { a: 0xa4d84a, b: 0x3fae7a, v: 0xfff6c4, p: 0xffe06a, as: 0x1f6f6a, bi: 0xff9a3a } };
  for (const vk in PASSARO) Reg.modelo['passaro' + vk] = () => {
    const C = PASSARO[vk], m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, .13, .02], ['cabeca', 'corpo', 0, .19, -.07], ['olhos', 'cabeca', 0, .225, -.12], ['asaA#', 'corpo', .055, .165, -.03],
        ['asaB#', 'asaA#', .16, .168, -.045], ['cauda', 'corpo', 0, .14, .12], ['pe#', 'corpo', .028, .08, .02]]);
    m.usa('corpo'); loft(m, [[0, .14, -.105, .04, .045], [0, .135, -.05, .076, .075, .075], [0, .13, .03, .072, .064, .068], [0, .135, .1, .044, .04, .042],
        [0, .142, .145, .02, .018]],
      { n: 7, seg: 9, cor: (p, n) => mix(mix(C.p, C.v, sm(-.09, .06, p[2])), mix(C.a, C.b, sm(.3, 1, n[1])), sm(-.12, .22, n[1])) });
    m.usa('cabeca'); bola(m, [0, .218, -.095], [.066, .062, .068],
      { seg: 10, cor: (p, n) => mix(C.p, mix(C.a, C.b, sm(.4, 1, n[1])), sm(-.35, -.02, n[1] + n[2] * .5)) });
    loft(m, [[0, .213, -.155, .02, .015], [0, .208, -.18, .012, .01], [0, .2, -.203, .002, .002]],
      { n: 3, seg: 7, bico: [0, 0], cor: () => mix(C.bi, C.bi, 0) });
    for (const [x, l] of [[0, .085], [-.014, .06], [.014, .06]]) tufo(m, [x, .268, -.11], [x * 1.5, .3, -.09], [x * 2, .29, -.11 + l * 1.5], [.014, .012],
      { c1: C.a, c2: C.b, n: 4 });
    m.dupla((s, L) => {
      m.usa('olhos'); olho(m, [.05, .227, -.128], [.8, .1, -.6], .0175, { iris: 0x6a4a3a, iris2: 0x20141c, lado: s, seg: 8, rp: .6 });
      loft(m, [[.03, .165, -.035, .036, .02], [.1, .17, -.045, .032, .014], [.165, .17, -.045, .024, .009], [.215, .168, -.025, .01, .004]],
        { n: 6, seg: 7, osso: t => t < .66 ? 'asaA' + L : 'asaB' + L, cor: (p, n) => mix(C.a, C.b, .3) });
      const W = [['asaA', .05, .085, .15, .03], ['asaA', .085, .11, .16, .03], ['asaA', .12, .15, .165, .03], ['asaB', .155, .2, .165, .028],
        ['asaB', .175, .255, .15, .026], ['asaB', .19, .305, .115, .024], ['asaB', .2, .335, .07, .021]];
      W.forEach(([o, x0, x1, z1, w], i) => pena(m, [x0, .166 - i * .0012, -.035], [x1, .16 - i * .001, z1 - .02], w,
          { arco: .012, c1: C.b, c2: C.b, c3: C.as, n: 3, seg: 3, osso: o + L, esp: .005 }));
      for (const [o, x] of [['asaA', .07], ['asaA', .11], ['asaB', .15]]) pena(m, [x, .177, -.05], [x + .03, .172, .055], .028,
        { arco: .01, c1: C.a, c2: C.a, c3: mix(C.a, C.v, .5), n: 3, seg: 3, osso: o + L, esp: .005 });
      m.usa('pe' + L); m.cor(C.bi, { contorno: 0 }); loft(m, [[.028, .085, .02, .006], [.028, .012, .012, .005]], { n: 1, seg: 5, cima: [0, 0, -1] });
      for (const a of [-.5, 0, .5]) loft(m, [[.028, .008, .012, .006], [.028 + sin(a) * .03, .005, .012 - cos(a) * .035, .003]], { n: 1, seg: 4 });
    });
    for (const x of [-.03, -.012, .012, .03]) pena(m, [x * .4, .144, .11], [x * 1.9, .13, .285 - Math.abs(x) * .5], .02,
      { c1: C.b, c2: C.b, c3: C.as, n: 3, seg: 3, osso: 'cauda', esp: .004 });
    return m;
  };
  Reg.bicho.passaro = { nome: 'Passarinho', modelo: e => 'passaro' + (e.var || '_azul'), w: .14, h: .28, hp: 3, dano: 0, vel: 6.5, def: 0, xp: 1,
    time: 'neutro', voa: 1, som: 'passaro', elem: 'vento', saque: [], longe: 130,
    comp: { tipo: 'passivo', visao: 7, medo: 1, bando: 1, voa: 1 }, golpes: [],
        nasce: { dims: ['auren'], biomas: ['campos', 'cerejeiras', 'lume', 'outono', 'costa', 'pilares', 'cristal'], dia: 1, peso: 9, grupo: [4, 8],
      max: 14 },
    inicia(e, G) { const L = G && G.ents ? G.ents.list.find(q => q.tipo === 'passaro' && q !== e && q.bando && (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < 260) : null;
      e.bando = L ? L.bando : { x: e.x, z: e.z, y: e.y, a: Math.random() * TAU, voo: 0, cor: sorteia(['_azul', '_coral', '_lima']) };
      e.var = e.var ?? e.bando.cor; e.est = 'parado'; e.tm = rnd(1, 6); e.lug = [rnd(-3, 3), rnd(-1.5, 1.5), rnd(-3, 3)]; },
    ia(e, dt, G) {
      const B = e.bando, W = G.world; if (!e.chao && e.est === 'parado') { const y = W.top(Math.floor(e.x), Math.floor(e.z), Math.floor(e.y) + 4);
        if (y > 0) { e.y = y + 1; e.chao = 1; } }
      if (e.est !== 'voa') { e.vx = e.vz = 0;
        if (pertoDoJogador(e, G, 7) || e.bravo > 0 || B.voo > G.t) { if (B.voo < G.t) { B.voo = G.t + rnd(9, 20); B.a = rnd(0, TAU); B.x = e.x; B.z = e.z;
            B.y = e.y; } if (e.foi === undefined) e.foi = G.t + rnd(0, .45);
          if (G.t > e.foi) { e.est = 'voa'; e.foi = undefined; e.vy = 5; } } else if (e.tm < 0) { e.tm = rnd(.4, 3);
          if (Math.random() < .6) { e.pulo = 1; e.dir = rnd(0, TAU); } }
        if (e.pulo > 0) { e.pulo = Math.max(0, e.pulo - dt * 4); e.yaw += angDif(e.dir, e.yaw) * dt * 10; const nx = e.x - sin(e.yaw) * dt * 1.6,
          nz = e.z - cos(e.yaw) * dt * 1.6, y = W.top(Math.floor(nx), Math.floor(nz), Math.floor(e.y) + 2);
          if (y > 0 && Math.abs(y + 1 - e.y) < 1.3) { e.x = nx; e.z = nz; e.y = y + 1; } } return; }
      const fim = B.voo < G.t, a = B.a + G.t * .5, R = 13, tx = B.x + (fim ? e.lug[0] * 1.6 : cos(a) * R + e.lug[0]),
          tz = B.z + (fim ? e.lug[2] * 1.6 : sin(a) * R + e.lug[2]), g = fim ? W.top(Math.floor(e.x), Math.floor(e.z), Math.floor(e.y)) : 0,
          h = F.voaPara(e, tx, fim ? B.y : B.y + 9 + e.lug[1] + sin(G.t * .7 + e.ph) * 1.5, tz,
        fim ? Math.max(2.4, Math.min(6.5, Math.hypot(tx - e.x, tz - e.z))) : 6.5 + sin(e.ph) * .6, fim ? 5 : 2.6, dt);
      if (fim && (h < 1.2 || e.y < g + 1.4) && g > 0) { e.est = 'parado'; e.y = g + 1; e._p = 0; e.tm = rnd(1, 5); }
      if (e.y < W.top(Math.floor(e.x), Math.floor(e.z), Math.floor(e.y) + 2) + 1.2) e.y += dt * 5; },
    anima(e, p, t) {
      const voa = e.est === 'voa', k = F.mola(e, 'voo', voa ? 1 : 0, 60, 14), q = t * 21 + e.ph * 5, pl = voa ? sm(.1, .35, ruido.n2(t * .5, e.ph * 3)) : 0,
          b = (1 - pl) * k, up = sin(q) * .95 * b + .16 * pl * k, kk = clamp(k, 0, 1);
      for (const [s, j] of [['D', 1], ['E', -1]]) {
        p.r('asaA' + s, -.1 * kk, j * lerp(-1.32, -.05 - .15 * sin(q) * b, kk), j * lerp(-.42, up, kk)).r('asaB' + s, 0, j * lerp(-.16, 0, kk),
          j * (sin(q - 1.1) * .75 * b)).r('pe' + s, 1.2 * kk); }
      p.r('corpo', lerp(.12 - (e.pulo || 0) * .2, (e._p || 0) + sin(q + .8) * .07 * b, kk), 0, clamp((e._w || 0) * .5, -.9, .9) * kk).t('corpo', 0,
        sin((e.pulo || 0) * PI) * .1 + -sin(q) * .012 * b, 0); const bic = voa ? 0 : sm(.25, .4, ruido.n2(t * .4, e.ph * 6));
      p.r('cauda', .15 * sin(t * 3 + e.ph) * (1 - kk) - .1 * kk).r('cabeca', -(e._p || 0) * .6 * kk - bic * (1.0 + .3 * sin(t * 16)),
        voa ? 0 : Math.round(ruido.n2(t * .5, e.ph) * 3) * .35, 0); p.soma('corpo', -bic * .35); p.s('olhos', 1, Math.max(.1, F.pisca(e, t)), 1); } };

  // ============================== borboletas ==============================
  const BORBO = { _azul: [0x7fe8ff, 0x3f7dff, 0x2a2a8a], _rosa: [0xffc4ea, 0xff6fb8, 0x8a2a7a], _ouro: [0xfff0a0, 0xffb03a, 0x9a4a1a],
    _lume: [0xd8ffe0, 0x5fe8b0, 0x1a6a6a] };
  for (const vk in BORBO) Reg.modelo['borboleta' + vk] = () => {
    const [c1, c2, c3] = BORBO[vk], m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, .1, 0], ['asaA#', 'corpo', .008, .105, -.01], ['asaB#', 'corpo', .008, .1, .02]]);
    m.usa('corpo'); loft(m, [[0, .1, -.05, .009], [0, .102, -.02, .014], [0, .098, .03, .009], [0, .09, .075, .004]],
      { n: 5, seg: 6, cor: () => tom(c3, .6) });
    m.dupla((s, L) => {
      const asa = (o, R, a0, a1, on, fz) => folha(m, 8, 4,
        (u, v) => { const a = lerp(a0, a1, u),
          r = R * v * (.62 + .38 * Math.pow(sin(PI * clamp(u * .9 + .05, 0, 1)), .6)) * (1 + on * sin(u * PI * 5) * v * .5);
          return [.008 + cos(a) * r, .104 + v * .006 - on * v * .02, fz + sin(a) * r]; },
        { osso: () => o + L, cor: (p, n, u, v) => { const ve = Math.abs(((u * 8) % 2) - 1);
            return v > .97 ? [...tom(c3, .75), 0] : [...mix(mix(c1, c2, sm(.15, .75, v)), c3, sm(.74, .95, v) + (1 - ve) * .18), .3 * (1 - sm(.7, .95, v))];
            } }); asa('asaA', .15, -1.15, .25, .02, -.012); asa('asaB', .115, .12, 1.35, .09, .014);
      m.cor(0xffffff, { emis: .8, contorno: 0 }); m.usa('asaA' + L);
      for (const [x, z] of [[.115, -.05], [.12, -.022], [.1, -.082]]) bola(m, [x, .112, z], [.0055, .003, .0055], { seg: 5, v: 3 }); m.usa('corpo');
      m.cor(tom(c3, .6), { contorno: 0 }); tufo(m, [.004, .108, -.048], [.012, .135, -.08], [.03, .14, -.1], [.002, .002], { n: 3, seg: 3, c1: tom(c3, .6) });
    }); return m;
  };
  Reg.bicho.borboleta = { nome: 'Borboleta', modelo: e => 'borboleta' + (e.var || '_azul'), w: .1, h: .2, escala: 1.25, hp: 1, dano: 0, vel: 1.4, def: 0,
    xp: 0, time: 'neutro', voa: 1, intocavel: 1, traco: 0, saque: [], longe: 48, comp: { tipo: 'passivo', visao: 3, medo: .3, voa: 1 }, golpes: [],
    nasce: { dims: ['auren'], biomas: ['campos', 'cerejeiras', 'lume', 'cristal', 'outono', 'costa'], dia: 1, peso: 8, grupo: [2, 5], max: 12 },
    inicia(e, G) { const b = G && G.bio;
      e.var = e.var ?? (b === BIO.lume || b === BIO.cristal ? sorteia(['_lume', '_azul']) : b === BIO.cerejeiras ? sorteia(['_rosa',
            '_ouro']) : sorteia(['_azul', '_ouro', '_rosa'])); e.casa = [e.x, e.y, e.z]; e.est = 'voa'; },
    ia(e, dt, G) { const c = e.casa, t = G.t * .35 + e.ph * 7, g = G.world.top(Math.floor(e.x), Math.floor(e.z), Math.floor(e.y) + 3),
      y0 = g > 0 ? g + 1 : c[1]; if (e.pousa > 0) { e.pousa -= dt; e.vx = e.vy = e.vz = 0; if (pertoDoJogador(e, G, 2.2)) e.pousa = 0; return;
        } F.voaPara(e, c[0] + ruido.n2(t, e.ph) * 5, y0 + 1.1 + ruido.n2(t * 1.7, e.ph + 20) * .8, c[2] + ruido.n2(t, e.ph + 50) * 5, 1.3, 4, dt);
      e.y += sin(G.t * 9 + e.ph) * dt * .8; e.y = Math.max(e.y, y0 + .1); if (Math.random() < dt * .05) e.pousa = rnd(1.5, 4); },
    anima(e, p, t) { const po = e.pousa > 0, a = po ? .75 + sin(t * 1.6 + e.ph) * .6 : .35 + sin(t * 15 + e.ph * 4) * 1.0;
      for (const [s, j] of [['D', 1], ['E', -1]]) p.r('asaA' + s, 0, 0, j * a).r('asaB' + s, 0, j * -.05,
        j * (po ? a * .92 : .3 + sin(t * 15 + e.ph * 4 - .5) * .85));
      p.r('corpo', po ? .1 : .3, 0, clamp((e._w || 0) * .3, -.6, .6)).t('corpo', 0, po ? 0 : -sin(t * 15 + e.ph * 4) * .02, 0); } };

  // ============================== peixes e carpas ==============================
  const PEIXE = { peixe_azul: { a: 0x4aa8f0, b: 0x2b58c8, v: 0xf0fbff, n: 0xffd45a, k: .42 },
    peixe_rosa: { a: 0xff8fa8, b: 0xd6487e, v: 0xfff0e6, n: 0xffc7a0, k: .38 }, peixe_ouro: { a: 0xffc23a, b: 0xf08a2a, v: 0xfff8d8, n: 0xff7a4a, k: .36 },
    carpa_kohaku: { a: 0xe6e2ea, b: 0xd6d2e8, v: 0xffffff, n: 0xffc0a4, k: .98, m1: 0xf0482a },
    carpa_showa: { a: 0xe4e0e8, b: 0xd2cee4, v: 0xffffff, n: 0xe8b8b4, k: .98, m1: 0xee4420, m2: 0x2a2438 },
    carpa_ogon: { a: 0xffd25a, b: 0xf0a72e, v: 0xfff3c4, n: 0xffe79a, k: .94, m1: 0xfff0b0 } };
  for (const k in PEIXE) Reg.modelo[k] = () => {
    const C = PEIXE[k], q = C.k, koi = k[0] === 'c', m = F.nova(), Q = l => l.map(v => v * q);
    ossos(m, [['corpo', 'raiz', ...Q([0, .16, 0])], ['meio', 'corpo', ...Q([0, .16, .12])], ['fim', 'meio', ...Q([0, .16, .32])],
        ['cauda', 'fim', ...Q([0, .16, .47])], ['nad#', 'corpo', ...Q([.1, .1, -.18])]]);
    const cor = (p, n) => { let c = mix(mix(C.a, C.b, sm(.2, .9, n[1])), C.v, sm(-.1, -.7, n[1]));
      if (C.m1) { const r = ruido.n3(p[0] * 5 / q + 3, p[1] * 3 / q, p[2] * 3.4 / q + (koi ? 7 : 0)); c = mix(c, C.m1, sm(.05, .16, r) * sm(-.35, .05, n[1]));
        if (C.m2) c = mix(c, C.m2, sm(.12, .22, ruido.n3(p[0] * 4 / q - 9, 2, p[2] * 4 / q + 30)) * sm(-.3, .1, n[1])); } return c; },
        os = [['corpo', .42], ['meio', .72], ['fim', 1]], S = t => t < .45 ? 'corpo' : t < .75 ? 'meio' : 'fim';
    loft(m, [[0, .155, -.47, .035, .03], [0, .16, -.4, .078, .07, .065], [0, .165, -.24, .112, .115, .11], [0, .165, -.05, .115, .13, .125],
        [0, .165, .14, .085, .1, .1], [0, .165, .32, .04, .06, .058], [0, .165, .46, .016, .045, .045]].map(Q), { n: 14, seg: 12, osso: os, cor });
    const nad = (pts, nu, nv, f, os, em) => folha(m, nu, nv, f,
      { osso: os, cor: (p, n, u, v) => { const r = Math.round(u * nu) % 2;
          return [...mix(mix(C.n, tom(C.n, .72), r * .7), mix(C.v, C.n, .25), v * .85), em || .06]; } });
    nad(0, 6, 3, (u, v) => { const z = lerp(-.16, .24, u), y = .165 + lerp(.115, .07, u) + v * (koi ? .13 : .1) * sin(PI * Math.min(1, u * .75 + .22));
        return Q([sin(u * 6) * .004, y, z + v * .12]); }, u => S((lerp(-.16, .24, u) + .47) / .93));
    nad(0, 3, 2, (u, v) => Q([0, .1 - v * .09 * (1 - u * .4), lerp(.14, .28, u) + v * .08]), () => 'meio');
    nad(0, 12, 4, (u, v) => { const a = lerp(-1.05, 1.05, u), r = v * (koi ? .34 : .24) * (.5 + .5 * Math.pow(Math.abs(u * 2 - 1), .8));
        return Q([sin(v * 5 + u * 4) * .012 * v, .165 + lerp(.04, .04, v) * sin(a) + sin(a) * r, .45 + cos(a) * r]); }, () => 'cauda');
    m.dupla((s, L) => { nad(0, 4, 3, (u, v) => { const a = lerp(.35, 1.45, u), r = v * (koi ? .2 : .14) * (.75 + .25 * sin(PI * u));
            return Q([.095 + cos(a) * r, .1 - v * .045, -.2 + sin(a) * r]); }, () => 'nad' + L); m.usa('corpo');
        olho(m, Q([.078, .185, -.355]), [.9, .15, -.4], .026 * q, { iris: koi ? 0xffd98a : 0xffffff, iris2: koi ? 0x6a3a2a : 0x4a6a9a, lado: s, seg: 10,
            rp: .55, bojo: .6 }); if (koi) tufo(m, Q([.045, .125, -.44]), Q([.09, .08, -.5]), Q([.1, .04, -.44]), Q([.007, .007]), { n: 4, seg: 4, c1: C.n });
        }); return m;
  };
  const nada = { ia(e, dt, G) {                                    // passeia dentro d'água; fora dela, se debate
      const W = G.world, agua = (x, y, z) => { const b = W.em(x, y, z); return b > 0 && LIQ[b] === 1; };
      if (!agua(e.x, e.y + .15, e.z)) { e.est = 'salta'; e.vy -= 20 * dt; W.move(e, dt);
        if (e.was && e.tm < 0) { e.tm = rnd(.3, .8); e.vy = 4; e.vx = rnd(-2, 2); e.vz = rnd(-2, 2); } return; }
      e.est = 'nada'; if (e.tm < 0 || !e.al) { e.tm = rnd(2, 6); const a = rnd(0, TAU), r = rnd(1.5, 6);
        e.al = [e.x + cos(a) * r, e.y + rnd(-1.2, 1), e.z + sin(a) * r]; e.vn = rnd(.35, 1) * e.def.vel; }
      if (pertoDoJogador(e, G, 3.5) && !(e.sus > 0)) { const P = G.player, a = Math.atan2(e.z - P.z, e.x - P.x); e.sus = 1.6;
        e.al = [e.x + cos(a) * 6, e.y - .3, e.z + sin(a) * 6]; e.tm = 1.6; } e.sus = (e.sus || 0) - dt; const v = e.sus > 0 ? e.def.vel * 2.4 : e.vn;
      e._vn = lerp(e._vn || 0, v, dt * 3);
      const ox = e.x, oy = e.y, oz = e.z; F.voaPara(e, ...e.al, e._vn, 3.2, dt);
      if (!agua(e.x - sin(e.yaw) * .4, e.y + .35, e.z - cos(e.yaw) * .4)) {
        if (agua(e.x, oy, e.z)) { e.y = oy - dt * .4; if (!agua(e.x, e.y + .1, e.z)) e.y = oy; } else { e.x = ox; e.y = oy; e.z = oz; e.tm = -1;
          e.yaw += dt * 3; } } },
    anima(e, p, t) { const v = Math.hypot(e.vx, e.vz), q = F.mola(e, 'v', e.est === 'salta' ? 4 : e.est === 'anda' ? 1 : v, 20, 9),
      f = e._f = (e._f || 0) + clamp((e.idade || 0) - (e._ft || 0), 0, .1) * (3 + q * 5); e._ft = e.idade || 0; const a = .14 + Math.min(.5, q * .14),
      w = (e._w || 0) * .22; p.r('corpo', (e._p || 0) * .8, sin(f) * a * .35 - w * .3, (e.est === 'salta' ? 1.35 : 0) + (e._w || 0) * .15).r('meio', 0,
        sin(f - .9) * a - w).r('fim', 0, sin(f - 1.9) * a * 1.3 - w).r('cauda', 0, sin(f - 2.9) * a * 1.8 - w);
      for (const [s, j] of [['D', 1], ['E', -1]]) p.r('nad' + s, 0, j * (-.2 + sin(t * 3 + j) * .25), j * (sin(t * 2.4 + e.ph) * .3 - .1)); } };
  Reg.bicho.peixe = { nome: 'Peixinho', modelo: e => 'peixe' + (e.var || '_azul'), w: .15, h: .15, hp: 3, dano: 0, vel: 1.4, def: 0, xp: 1, time: 'neutro',
    voa: 1, elem: 'agua', saque: [['peixe_assado', .2, 1, 1]], longe: 48, comp: { tipo: 'passivo', visao: 4, medo: 1, nada: 1 }, golpes: [],
    nasce: { dims: ['auren'], agua: 1, dia: 1, noite: 1, peso: 8, grupo: [3, 7], max: 14 }, inicia(e) { e.var = e.var ?? sorteia(['_azul', '_rosa', '_ouro']);
      }, ...nada };
  Reg.bicho.carpa = { nome: 'Carpa-celeste', modelo: e => 'carpa' + (e.var || '_kohaku'), w: .3, h: .3, hp: 10, dano: 0, vel: .9, def: 0, xp: 3,
    time: 'neutro', voa: 1, elem: 'agua', saque: [['peixe_assado', .5, 1, 1]], longe: 60, comp: { tipo: 'passivo', visao: 3, medo: .3, nada: 1 }, golpes: [],
    nasce: { dims: ['auren'], biomas: ['cerejeiras'], agua: 1, dia: 1, noite: 1, peso: 5, grupo: [2, 5], max: 8 },
    inicia(e) { e.var = e.var ?? sorteia(['_kohaku', '_kohaku', '_showa', '_ogon']); }, ...nada };

  // ============================== arraia celeste ==============================
  const ARRAIA = { '': { a: 0x3f6fe0, b: 0x7a55d8, v: 0xe4ecff, w: 0xb9c4fa, luz: [.35, .9, 1] },
    _aurora: { a: 0x1fa8a0, b: 0x6a4ad0, v: 0xe4fff4, w: 0xa8e6e0, luz: [.55, 1, .62] },
    _crepusculo: { a: 0xd8487a, b: 0x5230b0, v: 0xffe2d8, w: 0xf09ac0, luz: [1, .72, .4] } };
  for (const vk in ARRAIA) Reg.modelo['arraia_celeste' + vk] = () => {
    const C = ARRAIA[vk], m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, .3, 0], ['asa1#', 'corpo', .5, .3, .05], ['asa2#', 'asa1#', 1.05, .3, .15], ['asa3#', 'asa2#', 1.65, .3, .3],
        ['lobo#', 'corpo', .3, .28, -.95]]); const rabo = F.cadeia(m, 'rabo', 'corpo', [[0, .3, .95], [0, .3, 1.5], [0, .3, 2.1], [0, .3, 2.8]]);
    const meio = [[0, .3, -.02, 1.02, .24, .2], [.32, .3, 0, .98, .2, .17], [.62, .3, .06, .86, .13, .115], [1.0, .3, .13, .68, .075, .07],
      [1.45, .3, .24, .48, .045, .042], [1.9, .3, .42, .28, .024, .022], [2.25, .3, .66, .12, .012, .01], [2.42, .3, .86, .012, .004, .004]],
        L = meio.slice(1).reverse().map(q => [-q[0], ...q.slice(1)]).concat(meio);
    const os = p => { const x = Math.abs(p[0]), s = p[0] > 0 ? 'D' : 'E'; return x < .5 ? 'corpo' : (x < 1.05 ? 'asa1' : x < 1.65 ? 'asa2' : 'asa3') + s; },
        pinta = p => { const x = Math.abs(p[0]), r = ruido.n2(x * 5.5, p[2] * 5.5 + 9); return sm(.62, .74, r); };
    loft(m, L, { n: 34, seg: 16, bico: [0, 0], osso: (t, p) => os(p),
        cor: (p, n) => { const x = Math.abs(p[0]) / 2.4, c = mix(mix(C.a, C.b, sm(.1, .95, x)), C.w, sm(.75, 1, x) * .7);
          return n[1] > .02 ? [...mix(c, mix(C.w, C.luz, .4), pinta(p) * .55), pinta(p) * .16 + sm(.8, 1, x) * .25] : [...mix(C.v, C.w, sm(.3, .95, x)),
            sm(.85, 1, x) * .3]; } });
    // fio de luz na borda de trás, guelras e olhos
    m.dupla((s, B) => { const S = curva(meio), P = [];
        for (let i = 0; i <= 12; i++) { const q = S(.12 + i / 12 * .87); P.push([q[0], q[1], q[2] + q[3] * .985, .016]); }
        loft(m, P, { n: 16, seg: 4, osso: (t, p) => { const x = p[0]; return x < .5 ? 'corpo' : (x < 1.05 ? 'asa1' : x < 1.65 ? 'asa2' : 'asa3') + B; },
            traco: 0, cor: (p, n, t) => [...C.luz, .85] });
      m.usa('corpo'); m.cor(C.luz, { emis: .9, contorno: 0 });
      for (let i = 0; i < 5; i++) m.em({ p: [.2 + i * .012, .118 + i * .006, -.42 + i * .13], r: [0, .25, .12] },
        () => bola(m, [0, 0, 0], [.1 - i * .009, .008, .014], { seg: 7, v: 4 }));
      loft(m, [[.24, .29, -.85, .1, .075], [.31, .27, -1.05, .075, .05], [.33, .24, -1.25, .052, .034], [.27, .21, -1.4, .02, .014]],
        { n: 6, seg: 8, osso: 'lobo' + B, cor: (p, n, t) => [...mix(C.a, C.w, t), t * .15] });
      olho(m, [.425, .345, -.76], [.9, .35, -.35], .058, { iris: C.luz, iris2: 0x1a2a6a, lado: s, seg: 12 });
      pena(m, [.06, .32, .9], [.36, .36, 1.42], .1, { c1: C.a, c2: C.b, c3: C.w, arco: .02, osso: 'rabo1', n: 4, emis: t => t * .3 }); });
    const cb = [[0, .3, .85, .07, .055], [0, .3, 1.3, .034], [0, .3, 2, .022], [0, .3, 2.8, .014], [0, .3, 3.5, .006]];
    loft(m, cb, { n: 14, seg: 6, osso: t => rabo(clamp((t * 2.65 - .1) / 2.55, 0, .999)), cor: (p, n, t) => [...mix(C.a, C.luz, sm(.2, 1, t)), t * .8] });
    for (const j of [1, -1]) pena(m, [0, .3, 3.3], [j * .2, .3, 3.85], .06, { c1: C.luz, c2: C.luz, c3: [1, 1, 1], emis: .7, osso: 'rabo4', n: 4, traco: 0 });
    return m;
  };
  Reg.bicho.arraia_celeste = { nome: 'Arraia celeste', modelo: e => 'arraia_celeste' + (e.var || ''), w: 1.1, h: .6, escala: 1.35, hp: 45, dano: 0, vel: 5,
    def: 2, xp: 18, time: 'neutro', voa: 1, som: 'arraia', elem: 'vento', saque: [['po_estelar', .5, 1, 2], ['eter', .12, 1, 1]], longe: 420,
    comp: { tipo: 'passivo', visao: 10, medo: .2, bando: 1, voa: 1 }, golpes: [],
        nasce: { dims: ['auren', 'astral'], biomas: ['pilares', 'costa', 'astral', 'cristal'], ceu: 1, dia: 1, noite: 1, peso: 3, grupo: [4, 7], max: 9 },
    inicia(e, G) { const L = G && G.ents ? G.ents.list.find(q => q.tipo === 'arraia_celeste' && q !== e && q.bando && (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < 1600) : null;
      e.bando = L ? L.bando : { x: e.x, z: e.z, y: Math.max(e.y, 110), n: 0, r: rnd(38, 70), s: Math.random() < .5 ? 1 : -1,
        v: sorteia(['', '', '_aurora', '_crepusculo']), t0: Math.random() * 99 }; const i = e.bando.n++, l = Math.ceil(i / 2), j = i % 2 ? 1 : -1;
      e.lug = [j * l * 5.2 + rnd(-.8, .8), rnd(-1.6, 1.6), l * 4.4 + rnd(-.8, .8)]; e.var = e.var ?? e.bando.v; e.escala *= rnd(.75, 1.15) * (i ? 1 : 1.2);
      e.est = 'voa'; },
    ia(e, dt, G) { const B = e.bando, w = 4.6 / B.r * B.s, a = B.t0 + G.t * w, dir = Math.atan2(-(-sin(a)) * B.s, -(cos(a)) * B.s), X = e.lug[0],
      Z = e.lug[2], cx = B.x + cos(a) * B.r, cz = B.z + sin(a) * B.r, c = cos(dir), s = sin(dir), g = G.world.top(Math.floor(e.x), Math.floor(e.z));
      const tx = cx + X * c + Z * s, tz = cz - X * s + Z * c, d = Math.hypot(tx - e.x, tz - e.z),
      ty = Math.max(B.y + e.lug[1] + sin(G.t * .23 + B.t0) * 7, g + 9); F.voaPara(e, tx - s * 9, ty, tz - c * 9, clamp(4.6 + (d - 2) * .35, 3.4, 9), .9, dt);
      },
    anima(e, p, t) { const v = sm(.05, .4, ruido.n2(t * .16, e.ph * 4)), f = t * 2.1 + e.ph * 3, A = 1 - v * .72, w = clamp(e._w || 0, -.8, .8);
      for (const [s, j] of [['D', 1], ['E', -1]]) p.r('asa1' + s, 0, 0, j * (sin(f) * .3 * A + .1)).r('asa2' + s, 0, 0,
        j * (sin(f - .75) * .42 * A + .05)).r('asa3' + s, 0, 0, j * (sin(f - 1.5) * .55 * A + .1)).r('lobo' + s, sin(t * 1.3) * .1, j * sin(t + 1) * .1);
      p.t('corpo', 0, -sin(f - .3) * .13 * A, 0).r('corpo', (e._p || 0) * .7 + sin(f + .6) * .05 * A, 0, w * .55);
      for (let i = 1; i < 5; i++) p.r('rabo' + i, sin(f * .7 - i * .8) * .07, sin(t * .9 - i * .7) * .1 - w * .16); } };
})();

(() => {
  // ============================== baleia celeste ==============================
  // Corpo de ~52 blocos olhando para -z. O trecho z de -13 a 9 é rígido (osso 'corpo'): é o jardim onde se pousa. def.dorso(e,x,z) dá a altura ali.
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido, ossos } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos;
  const COSTA = [[0, 6.9, -26, .8, .55, .7], [0, 6.95, -24.4, 3.0, 1.5, 2.1], [0, 7, -20.5, 4.9, 2.7, 3.9], [0, 7, -15, 6.2, 3.8, 5.4],
    [0, 7, -8, 6.9, 4.5, 6.3], [0, 7.1, 0, 6.6, 4.6, 5.9], [0, 7.3, 8, 5.3, 4.1, 4.6], [0, 7.7, 15, 3.2, 3.0, 3.0], [0, 8.1, 20.5, 1.6, 1.8, 1.7],
    [0, 8.4, 25, .7, .8, .8]];
  const secao = z => { let i = 0; while (i < COSTA.length - 2 && COSTA[i + 1][2] < z) i++; const S = secao.S || (secao.S = curva(COSTA));
    let a = i / (COSTA.length - 1), b = (i + 1) / (COSTA.length - 1); for (let k = 0; k < 18; k++) { const c = (a + b) / 2; S(c)[2] < z ? a = c : b = c;
      } return S((a + b) / 2); };
  const TAB = []; for (let z = -26; z <= 25; z += .5) TAB.push(secao(z));
  const sec = z => { const k = clamp((z + 26) * 2, 0, TAB.length - 1.001), i = k | 0, f = k - i; return TAB[i].map((v, j) => v + (TAB[i + 1][j] - v) * f); };
  const pele = (x, z) => { const q = sec(z), u = x / q[3]; return Math.abs(u) < 1 ? q[1] + q[4] * Math.sqrt(1 - u * u) : null; };
  // o jardim: elipse irregular; altura do gramado em coordenadas do modelo
  const JX = 4.5, JZ0 = -11.5, JZ1 = 9.5, jr = (x, z) => { const c = (JZ0 + JZ1) / 2, h = (JZ1 - JZ0) / 2, a = Math.atan2(x / JX, (z - c) / h);
    return Math.hypot(x / JX, (z - c) / h) / (1 + .07 * sin(a * 3 + 1) + .05 * sin(a * 5)); };
  const gramado = (x, z) => { const q = sec(z), topo = q[1] + q[4];
    return topo + .42 - .042 * x * x + ruido.n2(x * .16,
      z * .16) * .22 + .5 * Math.exp(-((x + 1.2) ** 2 + (z - 4.4) ** 2) / 7) - .62 * Math.exp(-((x - 1.9) ** 2 + (z + 2) ** 2) / 1.6); };
  Reg.modelo.baleia = () => {
    const m = F.nova(), A = 0x2a46a4, B = 0x5a86e6, V = 0xdfe9ff, LZ = [.3, .88, 1], OURO = 0xffd27a, PEDRA = 0xe9e4f4, PEDRA2 = 0x9a96cc;
    ossos(m, [['corpo', 'raiz', 0, 7, 0], ['cabeca', 'corpo', 0, 7, -14], ['olhos', 'cabeca', 0, 6.3, -17.5], ['nad1#', 'corpo', 5.4, 4.6, -11],
        ['nad2#', 'nad1#', 10, 4.4, -9.2], ['nad3#', 'nad2#', 15, 4.1, -6], ['r1', 'corpo', 0, 7.3, 9.5], ['r2', 'r1', 0, 7.7, 14],
        ['r3', 'r2', 0, 8.1, 18.5], ['cauda', 'r3', 0, 8.35, 22.5], ['fl1#', 'cauda', 1.2, 8.4, 25], ['fl2#', 'fl1#', 4.2, 8.4, 27],
        ['copa', 'corpo', -1.2, 15.5, 4.4], ['luzes', 'corpo', 0, 13, 0], ['roda', 'corpo', 0, 13.4, -8]]);
    const os = z => z < -13.6 ? 'cabeca' : z < 9.6 ? 'corpo' : z < 14 ? 'r1' : z < 18.4 ? 'r2' : z < 22.3 ? 'r3' : 'cauda';
    const PT = F.pele(COSTA), tz = z => { let a = 0, b = 1; const S = curva(COSTA);
      for (let k = 0; k < 18; k++) { const c = (a + b) / 2; S(c)[2] < z ? a = c : b = c; } return a; };
    // corpo: índigo no dorso, azul nos lados, ventre de pérola
    loft(m, COSTA, { n: 36, seg: 26, bico: [.9, .6], osso: (t, p) => os(p[2]),
        cor: (p, n) => { const y = n[1] + ruido.n3(p[0] * .2, p[1] * .22, p[2] * .13) * .22; let c = mix(mix(B, A, sm(-.05, .75, y)), V, sm(-.16, -.5, y));
          const e = ruido.n3(p[0] * .5 + 5, p[1] * .5, p[2] * .5); return [...mix(c, [.62, .82, 1], sm(.42, .6, e) * sm(-.2, .1, y) * .55), 0]; } });
    // ventre estriado: sulcos de luz da garganta até o umbigo
    for (let k = 0; k < 13; k++) { const a = -PI / 2 + (k - 6) * .196, L = [], z1 = 3 - Math.abs(k - 6) * 1.35, t0 = tz(-24.6 + Math.abs(k - 6) * .36),
      t1 = tz(z1); for (let i = 0; i <= 15; i++) { const f = i / 15, q = PT(lerp(t0, t1, f), a, .035),
        w = .2 * Math.pow(sin(PI * clamp(f * .93 + .035, 0, 1)), .7); L.push([...q.p, w, .06]); }
      loft(m, L, { n: 15, reto: 1, seg: 4, cima: [0, -1, 0], bico: [0, 0], traco: 0, osso: (t, p) => os(p[2]),
          cor: (p, n, t) => [...mix(mix([.62, .55, 1], LZ, sm(0, .45, t)), [.7, 1, .95], sm(.55, 1, t)), .72] }); }
    // estrelas na pele dos lados
    { const r = rngOf(41); for (let i = 0; i < 84; i++) { const s = i % 2 ? 1 : -1, z = lerp(-23, 21, r()), a = lerp(-.12, .62, r() * r() + r() * .25),
        q = PT(tz(z), a, .01), k = .05 + r() * r() * .13; m.usa(os(q.p[2])); m.cor(r() < .3 ? [1, .86, .6] : [.6, .95, 1], { emis: .95, contorno: 0 });
        bola(m, [q.p[0] * s, q.p[1], q.p[2]], [k * .5, k, k], { seg: 5, v: 3 }); } }
    // boca, olho, marcas
    m.dupla((s, L) => {
      const bc = []; for (let i = 0; i <= 14; i++) { const f = i / 14, z = lerp(-25.7, -15.2, f),
        q = PT(tz(z), lerp(-.1, -.42, sm(0, .75, f)) + sm(.8, 1, f) * .2, .02); bc.push([...q.p, .07 * (1 - f * .5), .09 * (1 - f * .5)]); }
      loft(m, bc, { n: 14, reto: 1, seg: 5, bico: [0, 0], osso: (t, p) => os(p[2]), traco: 0, cor: () => tom(A, .5) });
      const o = PT(tz(-17.4), -.1); m.usa('cabeca');
      m.em({ p: o.p, r: [0, -PI / 2 + .22, 0] }, () => { bola(m, [0, 0, .1], [1.42, 1.16, .42], { seg: 16, cor: () => tom(B, .66) }); }); m.usa('olhos');
      olho(m, [o.p[0] + .27, o.p[1], o.p[2] - .06], [.97, .03, -.24], [.86, .82],
        { iris: [.55, .95, 1], iris2: 0x23308c, lado: s, seg: 20, emis: .4, bojo: .4 });
      m.usa('cabeca'); const pal = [];
      for (let i = 0; i <= 8; i++) { const a = lerp(2.75, .3, i / 8);
        pal.push([o.p[0] + .32 - Math.abs(i - 4) * .02, o.p[1] + .1 + sin(a) * 1.08, o.p[2] - .05 - cos(a) * 1.32, .19 * sin(PI * (i + 1) / 10) + .03, .13]);
        } loft(m, pal, { n: 8, seg: 6, cor: () => mix(A, B, .35) });
      // runas douradas no flanco da cabeça
      for (const [z, a, r] of [[-20.6, .42, .62], [-18.2, .56, .42], [-16.4, .62, .3]]) { const q = PT(tz(z), a, .05), n = q.n, yw = Math.atan2(n[0], n[2]),
        pt = -Math.asin(n[1]); m.cor(OURO, { emis: .55, contorno: 0 });
        m.em({ p: q.p, r: [pt, yw, 0] }, () => { aro(m, [0, 0, 0], r, [.055, .03], { seg: 18, lados: 5 });
            m.em({ r: [0, 0, PI / 4] },
              () => m.extruda([[r * .62, 0], [r * .16, r * .16], [0, r * .62], [-r * .16, r * .16], [-r * .62, 0], [-r * .16, -r * .16], [0, -r * .62],
                  [r * .16, -r * .16]], .04)); }); }
      // barbatana-asa: braço, pontas e penas de luz
      const N = [[4.6, 4.9, -11.4, 2.5, 1.0], [7.6, 4.7, -10.7, 2.45, .8], [11, 4.45, -9.0, 2.15, .56], [14.6, 4.2, -6.4, 1.6, .36], [18, 4.0, -3.0, .95, .2],
        [20.6, 3.95, .8, .12, .05]], Sn = curva(N), on = x => x < 10 ? 'nad1' + L : x < 15 ? 'nad2' + L : 'nad3' + L;
      loft(m, N, { n: 18, seg: 12, bico: [0, 0], osso: (t, p) => on(p[0]), forma: (t, a) => 1 + .05 * sin(t * 42) * sm(.4, .95, cos(a)) * (1 - t),
          cor: (p, n, t) => [...mix(n[1] > -.05 ? mix(A, B, sm(.05, .85, t)) : mix(V, B, .15), [.7, .97, 1], sm(.72, 1, t)), sm(.75, 1, t) * .5] });
      for (let i = 0; i < 9; i++) { const f = .2 + i * .088, q = Sn(f), l = lerp(5.6, 4.0, i / 8) * (i === 0 ? .8 : 1), a = lerp(1.22, .42, i / 8),
        b = [q[0] + cos(a) * l * .8, q[1] - .1, q[2] + q[3] * .45 + sin(a) * l];
        pena(m, [q[0], q[1] - .05, q[2] + q[3] * .35], b, .92 - i * .03, { c1: mix(A, B, .5), c2: B, c3: [.72, .97, 1], arco: .22, esp: .09, n: 5,
            emis: t => sm(.5, 1, t) * .5, osso: on(q[0] + .3) }); }
      for (let i = 0; i < 6; i++) { const f = .1 + i * .12, q = Sn(f), l = 3.1 - i * .16, a = lerp(1.35, .5, i / 5);
        pena(m, [q[0], q[1] + q[4] * .45, q[2] + q[3] * .1], [q[0] + cos(a) * l, q[1] + .12, q[2] + q[3] * .3 + sin(a) * l], .85,
          { c1: A, c2: mix(A, B, .5), c3: B, arco: .3, esp: .09, n: 4, osso: on(q[0] + .3) }); }
      // cauda em leque
      const T = [[.2, 8.4, 24.9, 1.2, .42], [2.2, 8.4, 25.4, 1.45, .38], [4.6, 8.45, 26.8, 1.3, .26], [7, 8.5, 29, .8, .14], [8.6, 8.5, 31.4, .08, .03]];
      loft(m, T, { n: 11, seg: 10, bico: [0, 0], osso: (t, p) => p[0] < 1.3 ? 'cauda' : p[0] < 4.4 ? 'fl1' + L : 'fl2' + L,
          cor: (p, n, t) => [...mix(n[1] > 0 ? mix(A, B, t) : V, [.7, .97, 1], sm(.65, 1, t)), sm(.7, 1, t) * .5] });
      for (let i = 0; i < 6; i++) { const f = .1 + i * .14, q = curva(T)(f), l = 3.6 - i * .3, a = lerp(1.45, .85, i / 5);
        pena(m, [q[0], q[1], q[2] + q[3] * .4], [q[0] + cos(a) * l * .7, q[1], q[2] + q[3] * .5 + sin(a) * l], .62,
          { c1: B, c2: B, c3: [.72, .97, 1], esp: .07, n: 4, emis: t => sm(.4, 1, t) * .55,
            osso: q[0] < 1.3 ? 'cauda' : q[0] < 4.4 ? 'fl1' + L : 'fl2' + L }); }
    });
    // cristas de cristal no queixo e no dorso de trás
    { const r = rngOf(9); for (const [z, a, n] of [[-22.8, -1.0, 4], [-21, -2.0, 4], [12.5, 1.3, 5], [16, 1.75, 4]]) for (let i = 0; i < n; i++) {
        const q = PT(tz(z + r() * 1.6), a + (r() - .5) * .3, -.1), h = .5 + r() * .9; m.usa(os(q.p[2]));
        const b = [0, 1, 2].map(k => q.p[k] + q.n[k] * h + (r() - .5) * .3);
        loft(m, [[...q.p, .17, .17], [...[0, 1, 2].map(k => lerp(q.p[k], b[k], .68)), .13, .13], [...b, .004, .004]],
          { n: 2, reto: 1, seg: 5, bico: [0, 0], cima: [.3, .2, 1], mat: 'metal', cor: (p, w, t) => [...mix(0x7a6af0, [.6, .98, 1], t), .25 + t * .35] }); } }
    // ------------------------------ jardim ------------------------------
    m.usa('corpo'); const NR = 13, NA = 30, cz = (JZ0 + JZ1) / 2, hz = (JZ1 - JZ0) / 2,
        noJ = (r, a) => { const k = 1 + .07 * sin(a * 3 + 1) + .05 * sin(a * 5); return [sin(a) * JX * r * k, cos(a) * hz * r * k + cz]; };
    { const P = [], I = [], X = []; P.push([0, gramado(0, cz), cz]); X.push(0);
      for (let i = 1; i <= NR; i++) for (let j = 0; j < NA; j++) { const a = j / NA * TAU, r = Math.min(1, i / (NR - 3)), [x, z] = noJ(r, a),
        g = gramado(x, z), k = i - (NR - 3); if (k <= 0) P.push([x, g - sm(.86, 1, r) * .12, z]);
        else { const e = 1 + k * .03 - (k === 3 ? .05 : 0), [x2, z2] = noJ(e, a), base = pele(x2, z2) ?? 6.5;
          P.push([x2, k === 1 ? g - .3 : k === 2 ? lerp(g, base, .55) : base - .35, z2]); } X.push(k > 0 ? 1 + k : r); }
      for (let j = 0; j < NA; j++) I.push(0, 1 + j, 1 + (j + 1) % NA);
      for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NA; j++) { const k = (j + 1) % NA, a = 1 + i * NA + j, b = 1 + i * NA + k;
        I.push(a, a + NA, b + NA, a, b + NA, b); }
      F.emite(m, P, I, { cor: (p, n, i) => { const w = ruido.n2(p[0] * .35, p[2] * .35), ca = Math.abs(p[0] - 1.1 * sin(p[2] * .33) - .2);
            return X[i] > 1.5 ? (X[i] > 2.5 ? mix(0x7a6a9a, 0x4a4a86, X[i] - 3) : mix(0x3f9a5a, 0x8a6a7a, .35)) : mix(mix(0x4fb45e, 0x9fdc5f,
                sm(-.35, .5, w)), 0xf2dcb0, sm(.75, .4, ca) * sm(1, .85, X[i])); } }); }
    // cipós e musgo caindo pelos lados
    { const r = rngOf(17); for (let j = 0; j < 40; j++) { const a = j / 40 * TAU + r() * .1, [x, z] = noJ(1.02, a), g = gramado(x, z) - .15,
        sx = Math.sign(x), c = .9 + r() * 2.6, L = []; if (Math.abs(x) < 1.6) continue;
        for (let i = 0; i <= 4; i++) { const y = g - c * i / 4; const q = sec(z), v = clamp((y - q[1]) / q[4], -1, 1), xx = q[3] * Math.sqrt(1 - v * v) + .12;
          L.push([sx * Math.max(Math.abs(x) * (i < 2 ? 1 : 0), xx), y, z + sin(i + j) * .1, .2 * (1 - i / 5), .1]); }
        loft(m, L, { n: 4, seg: 4, reto: 1, bico: [0, 0], cima: [0, 0, 1], cor: (p, n, t) => mix(0x57bb5c, 0x2f8a72, t) });
        if (j % 4 === 0) { const q = L[4]; m.cor([1, .72, .9], { contorno: 0, emis: .35 }); bola(m, [q[0], q[1], q[2]], .14, { seg: 6, v: 4 }); } } }
    // lago, com cascata que escorre pelo flanco e vira névoa
    m.cor(0x5fd8f2, { mat: 'olho', emis: .16, contorno: 0 }); m.em({ p: [1.9, gramado(1.9, -2) + .36, -2] }, () => m.tampa(0, 0, 0, 1.36, 20, 1));
    { const r = rngOf(3); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + r() * .2; if (Math.abs(a - .1) < .3) continue; const x = 1.9 + cos(a) * 1.5,
        z = -2 + sin(a) * 1.5; bola(m, [x, gramado(x, z) + .08, z], [.24 + r() * .14, .16 + r() * .12, .22 + r() * .1],
          { seg: 7, v: 5, cor: (p, n) => mix(PEDRA2, PEDRA, sm(-.3, .8, n[1])) }); }
      const L = [[3.2, gramado(3.2, -2) + .26, -2, .55, .06], [4.2, gramado(4.2, -2) + .16, -2, .52, .07]];
      for (const v of [.62, .4, .15, -.15, -.42]) { const q = sec(-2), xx = q[3] * Math.sqrt(1 - v * v) + .3;
        L.push([xx, q[1] + v * (v > 0 ? q[4] : q[5]), -2 + (1 - v) * .5, .5 + (1 - v) * .2, .07]); } L.push([6.7, 2.2, -.6, .8, .03]);
      loft(m, L, { n: 18, seg: 6, bico: [0, 0], cima: [0, 1, 0], traco: 0,
          cor: (p, n, t, a) => [...mix([.55, .9, 1], [.95, 1, 1], .5 + .5 * sin(a * 2 + t * 26)), .3 + .2 * t] }); }
    // cerejeira anciã
    const ARV = [-1.2, 4.4], gy = gramado(...ARV);
    loft(m, [[ARV[0], gy - .2, ARV[1], .75, .75], [ARV[0] + .05, gy + .8, ARV[1], .46, .5], [ARV[0] + .35, gy + 2.2, ARV[1] + .1, .36, .36],
        [ARV[0] + .1, gy + 3.6, ARV[1] - .2, .27, .27], [ARV[0] - .3, gy + 4.8, ARV[1], .12, .12]],
      { n: 10, seg: 9, cima: [0, 0, -1], bico: [0, .5], forma: (t, a) => 1 + .14 * sin(a * 4 + t * 3) * (1 - t),
        cor: (p, n) => mix(0x8a5a6a, 0x5a3a5a, sm(.3, -.8, n[1] + n[0] * .3)) });
    for (const [a, h, l] of [[.4, 2.3, 1.9], [2.6, 2.7, 1.8], [4.3, 3.1, 1.6], [5.4, 2.6, 1.7]]) tufo(m, [ARV[0] + .25, gy + h, ARV[1]],
      [ARV[0] + cos(a) * l * .6, gy + h + .3, ARV[1] + sin(a) * l * .6], [ARV[0] + cos(a) * l, gy + h + 1.2, ARV[1] + sin(a) * l], .17,
      { n: 4, seg: 6, c1: 0x7a4a62 });
    { const cop = (p, n) => { const y = n[1] * .6 + (p[1] - gy - 4.4) * .24; return mix(mix(0xf58ab8, 0xffd9ea, sm(-.1, .85, y)), 0xb85aa8, sm(.05, -.75, y));
        }, lob = (x, y, z) => 1 + .09 * sin(x * 6 + z * 3) * cos(y * 5 + z * 4); m.usa('copa');
      for (const [x, y, z, r] of [[0, 4.6, 0, 1.7], [1.75, 3.8, .5, 1.15], [-1.6, 4.1, .5, 1.2], [.5, 4.0, -1.55, 1.1], [-.7, 3.9, 1.65, 1.1],
          [.75, 5.65, .35, .95], [-.85, 5.5, -.6, .95], [1.5, 4.8, -.9, .85], [2.6, 3.4, -.35, .62], [-2.55, 3.65, -.35, .68], [1.25, 4.6, 1.3, .8],
          [-1.7, 4.9, .9, .7], [.1, 6.25, -.2, .62], [-1.6, 3.4, -1.2, .7], [1.6, 3.2, 1.5, .6], [.4, 3.3, 2.3, .5]]) bola(m,
        [ARV[0] + x, gy + y, ARV[1] + z], [r, r * .84, r], { seg: r > 1 ? 15 : 10, forma: lob, cor: cop }); const r = rngOf(31);
      for (let i = 0; i < 46; i++) { const a = r() * TAU, b = .15 + r() * 1.25, R = 1.9 + r() * .7,
        c = [ARV[0] + cos(a) * sin(b) * R * 1.12, gy + 4.35 + cos(b) * R * .95, ARV[1] + sin(a) * sin(b) * R];
        pena(m, c, [c[0] + cos(a) * .4, c[1] + .16, c[2] + sin(a) * .4], .17, { cima: [cos(a) * .4, 1, sin(a) * .4], n: 2, seg: 3, c1: 0xffa9cf, c2: 0xffe3f0,
            esp: .03, traco: .4 }); } }
    // pinheirinhos e arbustos
    m.usa('corpo'); for (const [x, z, h] of [[-3.0, -4.6, 2.6], [2.9, 6.3, 2.2], [-3.3, .4, 1.9], [3.4, 1.6, 1.7], [-2.2, -9.0, 1.8]]) {
      const g = gramado(x, z); m.cor(0x7a5266); torno(m, [[.14, -.1], [.1, h * .4]], { p: [x, g, z], seg: 6 });
      for (const [y, r] of [[.22, .42], [.45, .33], [.68, .22]]) torno(m, [[h * r * .45, h * (y + .03)], [h * r, h * y], [h * r * .55, h * (y + .16)],
          [.01, h * (y + .36)]], { p: [x, g, z], seg: 10, dente: (k, a, i) => k === 1 ? (i % 2 ? 1.12 : .9) : 1,
          cor: (p, n, k) => mix(k < 2 ? 0x2a7a6a : 0x3fa06a, 0x9be07a, sm(.1, .9, n[1]) * (k > 1 ? .8 : .1)) }); }
    { const r = rngOf(23); for (let i = 0; i < 16; i++) { const a = r() * TAU, k = .35 + r() * .58, [x, z] = noJ(k, a);
        if (Math.hypot(x - 1.9, z + 2) < 1.9 || Math.hypot(x - ARV[0], z - ARV[1]) < 1 || Math.abs(x - 1.1 * sin(z * .33) - .2) < .8) continue;
        const s = .22 + r() * .2, g = gramado(x, z);
        bola(m, [x, g + s * .5, z], [s * 1.2, s, s * 1.1], { seg: 8, v: 6, cor: (p, n) => mix(0x2f9a5a, 0x9ee36a, sm(-.2, .9, n[1])) }); }
      const F1 = [0xffffff, 0xff9ac8, 0xffe07a, 0xa8b8ff]; for (let i = 0; i < 300; i++) { const a = r() * TAU, k = Math.sqrt(r()) * .97, [x, z] = noJ(k, a),
        g = gramado(x, z); if (Math.hypot(x - 1.9, z + 2) < 1.7 || Math.abs(x - 1.1 * sin(z * .33) - .2) < .55) continue; const h = .18 + r() * .26,
        ang = r() * TAU, d = .055 + r() * .03;
        for (let q = 0; q < 2; q++) { const b = ang + q * 1.7;
          F.emite(m, [[x - cos(b) * d, g - .03, z - sin(b) * d], [x + cos(b) * d, g - .03, z + sin(b) * d],
              [x + cos(b + 1) * .12, g + h, z + sin(b + 1) * .12]], [0, 1, 2],
            { traco: 0, cor: (p, n, i2) => i2 < 2 ? mix(0x4fae5a, 0x4fae5a, 0) : mix(0xb4ec70, 0xb4ec70, 0) }); }
        if (i % 4 === 0) { m.cor(F1[(i >> 2) % 4], { contorno: 0, emis: .12 }); bola(m, [x + .03, g + h + .03, z], [.1, .06, .1], { seg: 6, v: 3 }); } } }
    // ruína: rotunda de colunas com arco e esfera armilar
    const RZ = -8, RY = gramado(0, RZ); m.em({ p: [0, RY - .12, RZ] }, () => {
      const pd = (p, n) => mix(PEDRA2, PEDRA, sm(-.7, .5, n[1] + p[1] * .1));
      torno(m, [[2.55, -.25], [2.55, .12], [2.55, .12], [2.2, .12], [2.2, .12], [2.2, .3], [2.2, .3], [0, .3]], { seg: 24, cor: pd });
      m.cor(OURO, { mat: 'metal' });
      m.em({ p: [0, .305, 0], r: [PI / 2, 0, 0] }, () => { aro(m, [0, 0, 0], 1.65, [.06, .03], { seg: 26, lados: 5 });
          aro(m, [0, 0, 0], .9, [.045, .03], { seg: 20, lados: 5 }); });
      [[0, 2.6], [1, 2.6], [2, 1.1], [3, 2.6], [4, 1.7], [5, .7], [6, 2.6]].forEach(([i, h]) => { const a = i / 7 * TAU + .45, x = cos(a) * 1.92,
          z = sin(a) * 1.92; torno(m, [[.3, .3], [.3, .42], [.3, .42], [.21, .5], [.2, h * .6], [.18, h + .3],
              ...(h > 2 ? [[.18, h + .3], [.3, h + .42], [.3, h + .42], [.3, h + .55], [.3, h + .55], [0, h + .55]] : [[.12, h + .42], [0, h + .36]])],
            { p: [x, 0, z], seg: 10, dente: (k, an, j) => k > 2 && k < 6 ? (j % 2 ? .93 : 1.04) : 1, cor: pd }); });
      const ar = (a, b) => { const L = [];
        for (let i = 0; i <= 8; i++) { const k = a + (b - a) * i / 8; L.push([cos(k) * 1.92, 3.3 + sin(PI * i / 8) * .35, sin(k) * 1.92, .24, .2]); }
        loft(m, L, { n: 8, seg: 6, quad: 5, bico: [0, 0], cor: pd }); }; ar(.45 + 6 / 7 * TAU - TAU, .45); ar(.45, .45 + 1 / 7 * TAU);
      bola(m, [-2.6, .3, 1.5], [.3, .3, .3], { seg: 8, forma: (x, y, z) => 1 + .2 * sin(x * 5 + y * 3), cor: pd });
      m.em({ p: [2.3, .12, 1.9], r: [.2, .6, 1.45] }, () => torno(m, [[.2, 0], [.18, 1.3], [.12, 1.4], [0, 1.36]], { seg: 9, cor: pd })); });
    m.usa('roda'); m.cor(OURO, { mat: 'metal' }); const rc = [0, 13.4, -8];
    for (const [r, x, y] of [[1.0, 0, 0], [.86, 1.1, .3], [.72, .5, 1.2]]) m.em({ p: rc, r: [x, y, 0] },
      () => aro(m, [0, 0, 0], r, [.045, .06], { seg: 26, lados: 5 })); m.cor([.5, .95, 1], { emis: 1, contorno: 0 }); bola(m, rc, .3, { seg: 12 });
    // lanternas do caminho e vaga-lumes
    m.usa('corpo'); for (const [x, z] of [[1.1, 7.6], [-1.0, 1.2], [1.5, -5], [-1.6, -5.3]]) { const g = gramado(x, z); m.cor(0x6a5a8a);
      torno(m, [[.1, 0], [.05, .1], [.04, 1.0]], { p: [x, g, z], seg: 6 });
      torno(m, [[.05, 1.34], [.27, 1.27], [.05, 1.52]], { p: [x, g, z], seg: 6, cor: () => tom(PEDRA2, .8) });
      m.cor([1, .78, .36], { emis: .95, contorno: 0 }); bola(m, [x, g + 1.12, z], [.17, .18, .17], { seg: 9, v: 6 }); }
    m.usa('luzes'); { const r = rngOf(5); for (let i = 0; i < 22; i++) { m.cor(i % 3 ? [1, .9, .5] : [1, .65, .85], { emis: 1, contorno: 0 });
        const [x, z] = noJ(.2 + r() * .9, r() * TAU); bola(m, [x, 12.4 + r() * 3.6, z], .045 + r() * .03, { seg: 4, v: 3 }); } }
    return m;
  };
  // balanço do corpo rígido: guardado em e._b para dorso() bater com o desenho
  const balanco = (e, t) => { const f = t * .55 + e.ph;
    return { dy: sin(f) * .45, rx: cos(f) * .018 + clamp(e._p || 0, -.3, .3) * .5, rz: clamp((e._w || 0) * 1.6, -.1, .1) + sin(t * .31 + e.ph) * .012 }; };
  Reg.bicho.baleia = { nome: 'Baleia celeste', modelo: 'baleia', w: 6, h: 11, hp: 99999, dano: 0, vel: 3.2, def: 99, xp: 0, peso: 0, time: 'neutro', voa: 1,
    intocavel: 1, som: 'baleia', elem: 'vento', saque: [], longe: 1200, traco: .8,
    comp: { tipo: 'passivo', visao: 0, medo: 0, voa: 1, rota: 1 }, golpes: [],
        nasce: { dims: ['auren', 'astral'], biomas: ['pilares', 'costa', 'campos', 'astral'], ceu: 1, dia: 1, noite: 1, peso: .3, grupo: [1, 1], max: 1 },
        extra(e, R, cam, G, p) { F.sopra(e, 'pet', .3, p, 'copa', [-1.2 + rnd(-2, 2), 14.6, 4.4 + rnd(-2, 2)], cam, 110,
        (x, y, z) => Fx.solta('petala', x, y, z, { n: .18, esc: 1.3 }));
      F.sopra(e, 'agua', .22, p, 'corpo', [6.8, 2.4, -.7], cam, 90,
        (x, y, z) => Fx.solta('vapor', x, y, z, { n: .3, esc: .8, dir: [0, -.8, 0], cor: [.8, .94, 1] })); },
    jardim: { x: 0, z: -1, y: gramado(0, -1), r: 4 }, assentoOsso: 'corpo',
    // altura (no mundo) do chão das costas em (x,z), ou null fora dela. Acompanha o balanço da última pose
    dorso(e, x, z) { const k = e.escala || 1, c = cos(e.yaw), s = sin(e.yaw), dx = (x - e.x) / k, dz = (z - e.z) / k, lx = dx * c - dz * s,
      lz = dx * s + dz * c; if (lz < -25 || lz > 20 || Math.abs(lx) > 7) return null; const h = jr(lx, lz) < 1 ? gramado(lx, lz) : pele(lx, lz);
      if (h === null) return null; const q = sec(lz); if (jr(lx, lz) >= 1 && Math.abs(lx) > q[3] * .8) return null; const b = e._b || { dy: 0, rx: 0, rz: 0 };
      return e.y + k * (7 + b.dy + (h - 7) * cos(b.rx) * cos(b.rz) - lz * sin(b.rx) + lx * sin(b.rz)); },
    inicia(e) { e.est = 'voa'; e.rota = e.rota || null; e.anc = [e.x, e.y, e.z]; e.raioRota = e.raioRota || 130; e.fase = e.fase ?? Math.random() * TAU;
      e._sent = 1; },
    // rota: lista [[x,y,z],...] fechada (e.rota) ou um grande círculo em volta de onde nasceu
    ia(e, dt, G) { const R = e.rota; let tx, ty, tz; if (R && R.length > 1) { const i = e.ri || 0, q = R[i % R.length]; [tx, ty, tz] = q;
        if (Math.hypot(tx - e.x, tz - e.z) < 26) e.ri = (i + 1) % R.length; } else { const a = Math.atan2(e.z - e.anc[2], e.x - e.anc[0]) + .5;
        tx = e.anc[0] + cos(a) * e.raioRota; tz = e.anc[2] + sin(a) * e.raioRota; ty = e.anc[1] + sin(G.t * .05 + e.fase) * 9; }
      if (e.parada > 0) { e.parada -= dt; e.vx = e.vy = e.vz = 0; return; } F.voaPara(e, tx, ty, tz, e.vel, .07, dt); },
    anima(e, p, t, G) {
      const b = e._b = balanco(e, t), f = t * .55 + e.ph, w = clamp(e._w || 0, -.2, .2);
      p.t('corpo', 0, b.dy, 0).r('corpo', b.rx, 0, b.rz).r('cabeca', cos(f + .7) * .025, w * .5, 0);
      [['r1', .055, .5], ['r2', .085, 1], ['r3', .12, 1.5], ['cauda', .2, 2.1]].forEach(([o, a, d]) => p.r(o, sin(f * 2 - d) * a, w * -.45));
      for (const [s, j] of [['D', 1], ['E', -1]]) { p.r('fl1' + s, 0, 0, j * sin(f * 2 - 2.9) * .16).r('fl2' + s, 0, 0, j * sin(f * 2 - 3.5) * .24);
        p.r('nad1' + s, sin(f + 1) * .05, 0, j * (sin(f) * .24 - .06)).r('nad2' + s, 0, 0, j * (sin(f - .7) * .22)).r('nad3' + s, 0, 0,
          j * (sin(f - 1.4) * .28 + .05)); }
      p.r('copa', sin(t * .8) * .015, 0, cos(t * .7) * .02).s('copa', 1 + sin(t * 1.1) * .008).r('roda', t * .3, t * .5, 0).r('luzes', 0,
        sin(t * .1) * .15).t('luzes', 0, sin(t * .5) * .35, 0).s('olhos', 1,
        Math.max(.12, ((t * .11 + e.ph) % 1) > .97 ? Math.abs((((t * .11 + e.ph) % 1) - .985) / .015) : 1), 1); } };
})();
