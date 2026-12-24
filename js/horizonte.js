// Isekai Sandbox — horizonte: o mundo inteiro visto de longe. Terreno em ladrilhos de níveis de detalhe, florestas, estradas, cidades de verdade
// reduzidas a blocos grandes, ilhas flutuantes, fumaça e luzes à noite. Este arquivo roda na página e também no worker (horizonte-trab.js).
'use strict';
(() => {
  /* Quadro = instância de 4 × uint32
     w0: x (7 bits, células) | z (7) | y (10, blocos) | face (3) | tipo (3: 0 chão, 1 água, 2 copa, 3 obra, 4 rocha, 5 cachoeira, 6 lava)
     w1: r g b (8 cada) | oclusão (4) | emissão (4)
     w2: comprimento (7) | altura da parede (10) | normal suave x (7), z (8)
     w3: largura em z do topo (7) */
  const N = 64, B = 2, M = N + 2 * B, MM = M * M, LISO = 16 | 16 << 7;

  // Mata de longe por bioma, na ordem de BIOMAS: cor da copa, altura, cobertura em que o gerador mistura a cor, emissão à noite
  const COPA = [[84, 164, 78, 9], [250, 176, 206, 10], [58, 168, 158, 16, 5], [230, 104, 50, 11], [240, 214, 156, 6], [214, 124, 82, 6], [168, 204, 214, 13],
    [214, 232, 246, 9], [84, 128, 84, 11], [78, 72, 88, 7], [96, 176, 92, 9], [104, 58, 152, 9, 2], [70, 156, 88, 9], [206, 178, 250, 10, 4]];
  const ROCHA = { dunas: [236, 196, 134], canion: [206, 112, 80], brasas: [84, 72, 88], umbral: [74, 58, 96], geleiras: [168, 202, 232],
    boreal: [160, 172, 194], costa: [214, 200, 176], cristal: [176, 164, 214], cerejeiras: [158, 150, 172] };
  // Formas do gerador vistas de longe: [altura, raio, base da copa, cor, emissão, 1 = pontuda, cor do tronco]
  const V_ = [92, 168, 72], R_ = [255, 178, 208], TM = [122, 86, 62], TC = [110, 74, 78], TP = [92, 68, 60], FORMAS = {
    carvalho: [10, 3.7, 5, V_, 0, 0, TM], carvalho_p: [7.5, 2.4, 4, V_, 0, 0, TM], carvalhao: [16.7, 6.6, 7, [84, 158, 66], 0, 0, TM],
      betula: [12.7, 2.4, 6, [196, 220, 96], 0, 0, [232, 228, 222]], arbusto: [2, 1.7, 0, V_], arbusto_r: [2, 1.7, 0, [238, 120, 54]],
    cerejeira: [9, 4.8, 4, R_, 0, 0, TC], cerejeirona: [14, 8, 5, [255, 172, 204], 0, 0, TC], bordo_r: [11, 3.7, 5, [226, 72, 56], 0, 0, TM],
      bordo_d: [11, 3.7, 5, [250, 170, 52], 0, 0, TM], bordao_r: [17.7, 6.8, 7, [226, 72, 56], 0, 0, TM], bordao_d: [17.7, 6.8, 7, [250, 170, 52], 0, 0, TM],
    pinheiro_v: [14.7, 2.7, 2, [44, 108, 98], 0, 1, TP], pinheiro_n: [14.3, 2.7, 2, [186, 214, 226], 0, 1, TP], pinheirao: [25, 4.8, 3, [150, 186, 200], 0, 1,
      TP], pinho: [12, 3.3, 4, [44, 108, 98], 0, 0, TP], alta: [17.7, 4.7, 9, [80, 170, 110], 0, 0, TM], lumezinha: [11.7, 3.8, 7, [84, 228, 206], 6, 0,
      [72, 104, 120]],
    lumezona: [36, 9, 15, [66, 188, 168], 5, 0, [72, 104, 120]], cogumelao: [13, 5.6, 8, [70, 180, 250], 9, 0, [226, 178, 168]],
      cogumelao_p: [7, 2.6, 4, [70, 180, 250], 8], fungo_p: [7, 2.6, 4, [222, 48, 60]], palmeira: [11, 4.2, 8, [116, 190, 84], 0, 0, [190, 152, 112]],
      cacto: [5, 1, 0, [92, 166, 96]], torta: [6, 3.6, 4, V_, 0, 0, TM],
    salgueiro: [9.5, 4.4, 1, [104, 178, 80], 0, 0, TM], mangue_p: [15.8, 5, 7, [74, 134, 92], 0, 0, TM], mangue: [21, 8.4, 11, [70, 126, 84], 2, 0, TM],
      umbral: [9.5, 5.6, 6, [120, 64, 170], 1, 0, [58, 44, 72]], morta: [7.8, 1.4, 0, [58, 44, 72]], astral: [10, 4.3, 4, [196, 170, 255], 5, 0,
      [232, 228, 222]], astralona: [15.7, 7.3, 5, [196, 170, 255], 5, 0, [232, 228, 222]],
    pedrao: [4, 2.6, 0, [142, 148, 168]], arco: [13.5, 5, 0, [240, 180, 126]], totem: [19, 3.2, 0, [240, 176, 122]], agulha: [22.7, 4.2, 0, [130, 200, 246],
      3, 1], agulhinha: [6, 1.4, 0, [130, 200, 246], 2, 1], pinaculo: [17.8, 4.4, 0, [150, 150, 250], 8, 1], cristalzinho: [4.3, 1.5, 0, [200, 130, 240], 8,
      1], presa: [19.5, 3.6, 0, [70, 62, 84], 0, 1], espinhao: [21.7, 4.6, 0, [66, 56, 84], 1, 1], espinhinho: [7, 1.6, 0, [70, 58, 88], 1, 1],
    anel: [17.8, 4, 0, [230, 220, 250]], ruina_astral: [6.8, 2, 0, [240, 236, 248]] };
  const quinto = v => v < 0 ? 0 : v > 255 ? 255 : v & 0xf8 | v >> 5, junta = (r, g, b) => quinto(r) | quinto(g) << 8 | quinto(b) << 16,
    tom = (c, k) => junta(c[0] * k, c[1] * k, c[2] * k);

  class Saida {
    constructor() { this.a = new Uint32Array(1 << 15); this.n = 0; this.lo = 999; this.hi = 0; }
    poe(w0, w1, w2, w3) { if (this.n + 4 > this.a.length) { const b = new Uint32Array(this.a.length * 2); b.set(this.a); this.a = b; } this.a[this.n++] = w0;
      this.a[this.n++] = w1; this.a[this.n++] = w2; this.a[this.n++] = w3; }
    // nn = normal suave: x em 7 bits e z em 8, com 16 = plano
    topo(x, z, y, tipo, cor, e4, len, lz, nn, face = 2) { if (y < this.lo) this.lo = y; if (y > this.hi) this.hi = y;
      this.poe(x | z << 7 | y << 14 | face << 24 | tipo << 27, cor | e4 << 24, len | nn << 17, lz); }
    parede(face, x, z, y, alt, tipo, cor, e4, len, nn) { if (alt < 1) return; if (y - alt < this.lo) this.lo = y - alt; if (y > this.hi) this.hi = y;
      this.poe(x | z << 7 | y << 14 | face << 24 | tipo << 27, cor | e4 << 24, len | Math.min(1023, alt) << 7 | nn << 17, 0); }
    fim() { return this.a.slice(0, this.n); } zera() { this.n = 0; this.lo = 999; this.hi = 0; return this; }
  }

  // ---------- quem calcula (no worker, ou na página em fatias) ----------
  class Nucleo {
    constructor(manda) { this.manda = manda; this.fila = []; this.s = new Saida(); this.H = new Int16Array(MM); this.C = new Uint32Array(MM);
      this.F = new Uint8Array(MM); this.D = new Uint8Array(MM); this.E = new Uint8Array(MM); this.T = new Int16Array(MM); this.U = new Int16Array(MM);
      this.K = new Uint32Array(MM); this.KE = new Uint8Array(MM); this.V = new Float32Array(MM); }
    msg(m) {
      if (m.t === 'init') { this.gen = new Gen(m.seed, m.dim); this.seed = m.seed; this.dim = m.dim; this.e = m.e; this.fila = []; this.it = null;
        this.o = this.gen.newCol(); this.o2 = this.gen.newCol(); this.ilhas = new Map(); }
      else if (m.t === 'faz' && m.e === this.e) this.fila.push(m.q);
    }
    // Um passo de trabalho; com `ms`, para no meio e continua no próximo quadro (plano B, sem worker). Devolve false quando a fila acaba
    passo(ms) {
      if (!this.it) { const q = this.q = this.fila.shift(), g = this.gen; if (!q) return false; if (g.memo && g.memo.size > 40000) g.memo.clear();
        if (g.fc && g.fc.size > 4000) g.fc.clear(); this.it = typeof q[0] === 'number' ? this.ladrilho(q[0], q[1], q[2]) : null;
        if (!this.it) { this.tenta(() => q[0] === 'o' ? this.cidade(q) : q[0] === 'v' ? this.vizinhas(q) : this.ilha(q)); return this.fila.length > 0; } }
      this.tenta(() => { const t = performance.now(); do if (this.it.next().done) { this.it = null; return; } while (!ms || performance.now() - t < ms); });
        return !!this.it || this.fila.length > 0;
    }
    tenta(fn) { try { fn(); } catch (e) { this.it = null; if (!this.av) { this.av = 1; console.error('horizonte', this.q.join(','), e);
      } this.manda({ t: 'nada', k: this.q.join(','), e: this.e }); } }
    envia(k, extra) { const a = this.s.fim();
      this.manda({ t: 'malha', k, e: this.e, a, n: a.length / 4, lo: this.s.lo, hi: this.s.hi, ...extra }, [a.buffer]); }

    // Um ladrilho de terreno: 64×64 células de 2, 4, 8 ou 16 blocos
    *ladrilho(nv, tx, tz) {
      const s = 2 << nv, X0 = tx * N * s, Z0 = tz * N * s, { H, C, F, D, E, T, V } = this, o = this.o, o2 = this.o2, g = this.gen, S = this.s.zera(),
        eco = this.dim === DIM.eco; T.fill(0); V.fill(0);
      for (let j = 0, i = 0; j < M; j++, yield) for (let k = 0; k < M; k++, i++) {
        const x = X0 + (k - B) * s + (s >> 1), z = Z0 + (j - B) * s + (s >> 1); E[i] = 0; F[i] = 0; D[i] = 0; if (eco) { this.predio(x, z, i); continue; }
        o.lava = o.vazio = false; o.copa = 0; g.longe(x, z, o); let r = o.r, G_ = o.g, b = o.b, h = Math.round(o.h) + 1; D[i] = o.d;
          F[i] = o.agua ? 1 : o.lava ? 6 : 0; if (o.lava) E[i] = 12; const c = COPA[o.d];
        if (o.copa > 0 && c) { const k = Math.min(.92, o.copa / (o.d === 2 ? 14 : 7)); V[i] = k; const q = nv < 2 ? k * .55 : k; r = (r - c[0] * q) / (1 - q);
          G_ = (G_ - c[1] * q) / (1 - q); b = (b - c[2] * q) / (1 - q); }   // tira a cor da copa: as árvores entram de verdade
        if (nv < 2 && !o.agua && g.tile && g.estTile) { const t = g.tile(x >> 6, z >> 6);
          if ((t.est || (t.est = g.estTile(t))).length || (t.ob && t.ob.length)) { g.col(x, z, o2); h = o2.h + 1;
          if (o2.rd < 1.4 + s * .6 && o2.pt !== 2 && o2.ob !== 2) { r = 206; G_ = 170; b = 124; if (o2.pt === 1) h = Math.round(o2.ry) + 1; } } }
        H[i] = o.vazio ? 0 : h; C[i] = junta(r, G_, b);
      }
      if (!eco && this.dim === 0) { if (nv < 2) yield* this.arvores(nv, s, X0, Z0, S); else this.massa(s, X0, Z0); }
      this.chao(S, nv, s, eco); this.copas(S, nv, s); this.envia([nv, tx, tz].join(','));
    }
    chao(S, nv, s, eco) {
      const { H, C, F, D, E } = this, nq = i => { const a = clamp((H[i - 2] - H[i + 2] + H[i - 1] - H[i + 1]) / (6 * s), -1, 1),
        b = clamp((H[i - 2 * M] - H[i + 2 * M] + H[i - M] - H[i + M]) / (6 * s), -1, 1); return Math.round(a * 15 + 16) | Math.round(b * 15 + 16) << 7; };
      const ao = i => { const h = H[i]; if (F[i] === 1) { let n = 0; for (const d of [1, -1, M, -M, 2, -2, 2 * M, -2 * M]) if (F[i + d] !== 1) n++;
        return Math.max(3, 15 - n * 2); } const q = (Math.max(0, H[i - 1] - h) + Math.max(0, H[i + 1] - h) + Math.max(0, H[i - M] - h) + Math.max(0,
        H[i + M] - h)) / (s * 2.2) + (this.T[i] ? .7 : 0); return 15 - Math.min(9, Math.round(q * 4)); };
      const tp = i => eco ? 3 : F[i];
      for (let j = 0; j < N; j++) for (let k = 0; k < N;) { const i = (j + B) * M + k + B, t = H[i];
        if (!t) { k++; continue; } const w = F[i], c = C[i], e4 = ao(i) | E[i] << 4, nn = w === 1 ? LISO : nq(i); let l = 1;
        while (k + l < N && H[i + l] === t && C[i + l] === c && F[i + l] === w && (ao(i + l) | E[i + l] << 4) === e4 && (w === 1 || nq(i + l) === nn)) l++;
        S.topo(k, j, t, tp(i), c, e4, l, 1, nn); k += l; }
      // paredes entre células vizinhas; nas bordas do ladrilho a parede desce mais, para tapar a emenda entre níveis
      const corP = (i, d) => eco || d <= 2 + s * .5 ? C[i] : this.rocha(D[i], C[i], d);
      for (const [face, di, vert] of [[0, 1, 1], [1, -1, 1], [4, M, 0], [5, -M, 0]]) for (let a = 0; a < N;
        a++) { const borda = face & 1 ? a === 0 : a === N - 1; for (let b = 0; b < N;) {
        const at = q => vert ? (q + B) * M + a + B : (a + B) * M + q + B, i = at(b), t = H[i], alvo = q => { let v = H[q + di];
          if (borda) v = Math.min(v, H[q] - s - 2); return Math.max(0, v); }, v = t ? alvo(i) : t; if (t <= v) { b++; continue; }
        const c = corP(i, t - v), e = E[i], fl = F[i]; let l = 1; while (b + l < N) { const q = at(b + l);
          if (H[q] !== t || F[q] !== fl || E[q] !== e || alvo(q) !== v || corP(q, t - v) !== c) break; l++; }
        S.parede(face, vert ? a : b, vert ? b : a, t, t - v, eco ? 3 : fl === 1 ? 0 : fl === 6 ? 6 : t - v > 2 + s * .5 ? 4 : 0, c, 12 | e << 4, l, LISO);
          b += l; } }
    }
    rocha(d, c, dif) { const r = ROCHA[(BIOMAS[d] || {}).key] || [150, 154, 174], k = Math.min(1, dif / 9);
      return junta(lerp(c & 255, r[0], k), lerp(c >> 8 & 255, r[1], k), lerp(c >> 16 & 255, r[2], k)); }

    // Perto: cada árvore do gerador vira copa e tronco. T = topo, U = parte de baixo da copa
    *arvores(nv, s, X0, Z0, S) {
      const g = this.gen, c0 = Math.floor((X0 - 10) / 16), c1 = Math.floor((X0 + N * s + 10) / 16), d0 = Math.floor((Z0 - 10) / 16),
        d1 = Math.floor((Z0 + N * s + 10) / 16); if (!g.coisas) { this.massa(s, X0, Z0); return; }
      for (let cz = d0; cz <= d1; cz++, yield) for (let cx = c0; cx <= c1;
        cx++) for (const f of g.coisas(cx, cz)) if (!f.ar) this.planta(f, nv, s, X0, Z0, S);
    }
    planta(f, nv, s, X0, Z0, S, B_ = B) {
      if (f.t === 'queda') { const x = Math.floor((f.x - X0) / s), z = Math.floor((f.z - Z0) / s); if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) return;
        S.parede(f.dx > 0 ? 0 : f.dx < 0 ? 1 : f.dz > 0 ? 4 : 5, x, z, f.y + 1, f.y - f.b + 2, 5, junta(196, 232, 255), 15, Math.max(1, 4 / s | 0), LISO);
        return; }
      const q = FORMAS[f.t]; if (!q || (s > 2 && q[0] < 4)) return;
        const { T, U, K, KE, H } = this, r = f.s >>> 0, va = .86 + (r & 63) / 230, h = q[0] * (.9 + (r >> 6 & 15) / 75), R = q[1], n = Math.ceil(R / s),
        cx = (f.x + .5 - X0) / s + B_, cz = (f.z + .5 - Z0) / s + B_, kx = Math.floor(cx), kz = Math.floor(cz), y = f.y + 1, ba = s > 2 ? q[2] * .4 : q[2];
      for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) {
        const a = kx + u, b = kz + v; if (a < 0 || b < 0 || a >= M || b >= M) continue; const d = Math.hypot(a + .5 - cx, b + .5 - cz) * s / R;
          if (d > 1.04 && (u || v)) continue; const e = Math.min(1, d), t = Math.round(y + (q[5] ? h * (1 - e) + ba * e : h - (h - q[2]) * .62 * e * e * e)),
          i = b * M + a, bx = Math.round(y + (q[2] ? ba + (q[5] ? 0 : .5 * e) : 0));
        if (!T[i]) { T[i] = t; U[i] = bx; } else { if (bx < U[i]) U[i] = bx; if (t <= T[i]) continue; T[i] = t;
          } K[i] = tom(q[3], va * (1.02 - .10 * e + ((a * 7 + b * 13 + r) % 5) * .018)); KE[i] = q[4] || 0; }
      if (q[6] && kx >= B_ && kz >= B_ && kx < N + B_ && kz < N + B_ && (s === 2 || R > 6)) { const alt = Math.round(ba + 1.5);
        for (const fa of [0, 1, 4, 5]) S.parede(fa, kx - B_, kz - B_, y + alt, alt + 1, 4, tom(q[6], .9), 8, 1, LISO); }
    }
    // Longe: massa de copas pela cobertura do bioma
    massa(s, X0, Z0) {
      const { H, T, U, K, KE, F, D, V, seed } = this; for (let j = 0, i = 0; j < M; j++) for (let k = 0; k < M; k++, i++) { if (F[i] || !V[i]) continue;
        const c = COPA[D[i]], r = hash3(X0 / s + k, 17, Z0 / s + j, seed), cob = V[i] * 1.08; if ((r & 1023) / 1023 > cob) continue;
        T[i] = H[i] + Math.round(c[3] * (.6 + (r >>> 18 & 15) / 32)); U[i] = H[i]; K[i] = tom(c, .84 + (r >>> 14 & 15) / 58); KE[i] = c[4] || 0; }
    }
    copas(S, nv, s) {
      const { T, U, K, KE } = this; for (let j = 0; j < N; j++) for (let k = 0; k < N;) { const i = (j + B) * M + k + B, t = T[i];
        if (!t) { k++; continue; } const c = K[i], e = KE[i]; let l = 1; while (k + l < N && T[i + l] === t && K[i + l] === c && KE[i + l] === e) l++;
        const nx = clamp((T[i - 1] ? T[i - 1] - t : -3) - (T[i + 1] ? T[i + 1] - t : -3), -6, 6),
        nz = clamp((T[i - M] ? T[i - M] - t : -3) - (T[i + M] ? T[i + M] - t : -3), -6, 6);
        S.topo(k, j, t, 2, c, 15 | e << 4, l, 1, Math.round(nx * 1.4 + 16) | Math.round(nz * 1.4 + 16) << 7); k += l; }
      for (const [face, di, vert] of [[0, 1, 1], [1, -1, 1], [4, M, 0], [5, -M, 0]]) for (let a = 0; a < N; a++) for (let b = 0; b < N;
        b++) { const i = vert ? (b + B) * M + a + B : (a + B) * M + b + B, t = T[i]; if (!t) continue;
        const v = T[i + di], u = U[i], corte = nv === 0 && (face & 1 ? (a & 7) === 0 : (a & 7) === 7), base = v && !corte ? Math.max(u, v) : u,
        e = 14 | KE[i] << 4, x = vert ? a : b, z = vert ? b : a; if (t > base) S.parede(face, x, z, t, t - base, 2, K[i], e, 1, LISO);
        if (v && !corte && U[i + di] > u) S.parede(face, x, z, Math.min(U[i + di], t), Math.min(U[i + di], t) - u, 2, K[i], e, 1, LISO); }
    }

    // Eco: os mesmos quarteirões do gerador, escuros e com janelas acesas
    predio(x, z, i) {
      const { H, C, E } = this, g = this.gen, piso = 61; H[i] = piso; C[i] = junta(50, 52, 72); if (!g.quadra) return;
        const gx = Math.floor((x - 7) / 48), gz = Math.floor((z - 7) / 48), q = g.quadra(gx, gz);
        if (q.tipo === 'parque') { if (x < q.x0 + 34 && z < q.z0 + 34) C[i] = junta(62, 120, 92); return; }
      for (const l of q.L) if (x >= l.x0 && x <= l.x1 + 1 && z >= l.z0 && z <= l.z1 + 1) { H[i] = piso + l.h + (l.sobe || 0);
        const t = [[70, 74, 104], [58, 66, 98], [92, 74, 100], [38, 36, 58], [84, 100, 118], [62, 68, 92]][l.est % 6]; C[i] = junta(...t);
        E[i] = l.est === 3 ? 3 : 5 + l.s % 8; return; }
    }

    // ---------- cidades: a obra verdadeira, reduzida a células de s blocos ----------
    cidade([, key, x, z, s]) {
      const g = this.gen, cx = Math.floor(x / 16), cz = Math.floor(z / 16), p = g.obrasPerto(cx, cz).find(q => q.id === key ||
        (q.lugar && q.lugar.key === key)), lug = (g.lug || []).find(q => q.key === key);
        let o = null, ar = this.dim === DIM.astral || !!(lug && lug.aereo) || !!(p && p.ar);
      if (p && Reg.obra[p.key] && !this.simples) o = g.obra(p); else if (lug && MARCOS[key]) { const y = lug.y ?? g.altura(lug.x, lug.z);
        o = new Obra(key, key, lug.x, y, lug.z, lug.r, g); MARCOS[key](o); }
      if (!o || !o.sec.size) { this.manda({ t: 'nada', k: ['o', key, x, z, s].join(','), e: this.e }); return; }
      const [ox, oz] = this.voxels(o, s, ar), fu = o.marcas.filter(m => m.t === 'luz_fx' && (m.tipo === 'vapor' || m.tipo === 'fogueira')).map(m => [m.x, m.y,
        m.z, m.tipo === 'vapor' ? 1 : 0]).sort((a, b) => b[1] - a[1]).slice(0, 7);
      this.envia(['o', key, x, z, s].join(','), { ox, oz, s: this.sv, fumo: fu }); if (p && !this.simples) g.obras.delete(p.id);
        if (g.pend) g.pend.length = 0;
    }
    // Reduz as seções 16³ de uma obra a células s³: cor média, altura exata do topo, luz das janelas
    voxels(o, s, aereo) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 999, y1 = 0; for (const k of o.sec.keys()) { const [a, b, c] = k.split(',').map(Number);
        x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); y0 = Math.min(y0, c); y1 = Math.max(y1, c); }
      const S = this.s.zera(), n = 16 / s, W = (x1 - x0 + 1) * n + 2, L = (z1 - z0 + 1) * n + 2, Hh = (y1 - y0 + 1) * n + 2, tam = W * L * Hh,
        sR = new Uint32Array(tam), sG = new Uint32Array(tam), sB = new Uint32Array(tam), ct = new Uint16Array(tam), em = new Uint8Array(tam),
        top = new Uint8Array(tam), piso = aereo ? -1 : o.y, CB = corDosBlocos(), X0 = x0 * 16, Z0 = z0 * 16, Y0 = y0 * 16, LW = L * W;
      if (Math.max(W, L) - 2 > 128) return this.voxels(o, s * 2, aereo);                 // não cabe em 7 bits: usa células maiores
      for (const [k, a] of o.sec) { const [cx, cz, cy] = k.split(',').map(Number), bx = (cx - x0) * 16, bz = (cz - z0) * 16, by = (cy - y0) * 16;
        for (let i = 0; i < 4096; i++) { const v = a[i]; if (v < 2) continue; const c = CB[v - 1]; if (!c || cy * 16 + (i >> 8) < piso) continue;
        const q = (((by + (i >> 8)) / s | 0) + 1) * LW + (((bz + (i >> 4 & 15)) / s | 0) + 1) * W + ((bx + (i & 15)) / s | 0) + 1, p = c[4];
        sR[q] += c[0] * p; sG[q] += c[1] * p; sB[q] += c[2] * p; ct[q] += p; if (c[3]) em[q] = Math.min(255, em[q] + c[3]); const ty = (i >> 8) % s + 1;
        if (ty > top[q]) top[q] = ty; } }
      const minimo = s === 2 ? 2 : s === 4 ? 9 : 40, cheio = new Uint8Array(tam), cor = new Uint32Array(tam);
        for (let i = 0; i < tam; i++) if (ct[i] >= minimo) { cheio[i] = 1; cor[i] = junta(sR[i] / ct[i], sG[i] / ct[i], sB[i] / ct[i]);
        em[i] = Math.min(15, em[i] * (s === 2 ? 2.4 : 1) | 0); }
      for (let y = 1; y < Hh - 1; y++) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        const i = y * LW + z * W + x; if (!cheio[i]) continue; const cima = cheio[i + LW], yb = Y0 + (y - 1) * s, yt = yb + (cima ? s : top[i]);
        if (!cima && !(cheio[i - 1] && !cheio[i - 1 + LW] && cor[i - 1] === cor[i] && top[i - 1] === top[i] && em[i - 1] === em[i])) { let l = 1;
          while (cheio[i + l] && !cheio[i + l + LW] && cor[i + l] === cor[i] && top[i + l] === top[i] && em[i + l] === em[i]) l++;
          S.topo(x - 1, z - 1, yt, 3, cor[i], 14 | em[i] << 4, l, 1, LISO); }
        if (aereo && !cheio[i - LW]) S.topo(x - 1, z - 1, yb, 3, cor[i], 6 | em[i] << 4, 1, 1, LISO, 3);
        for (const [f, d] of [[0, 1], [1, -1], [4, W], [5, -W]]) { if (cheio[i + d]) continue;
          if (cheio[i - LW] && !cheio[i - LW + d] && cor[i - LW] === cor[i] && em[i - LW] === em[i]) continue; let t = i, h = yt;
          while (cheio[t + LW] && !cheio[t + LW + d] && cor[t + LW] === cor[i] && em[t + LW] === em[i]) { t += LW; h += cheio[t + LW] ? s : top[t];
          } S.parede(f, x - 1, z - 1, h, h - yb, 3, cor[i], 12 | em[i] << 4, 1, LISO); }
      }
      this.sv = s; return [X0, Z0];
    }
    // Obras sorteadas e ilhas em volta de um ponto: só a lista
    vizinhas([, cx, cz, r, ri]) {
      const g = this.gen, V = new Map(), I = []; if (r) for (let z = cz - r; z <= cz + r; z += 1) for (let x = cx - r; x <= cx + r;
        x += 1) { if ((x - cx) ** 2 + (z - cz) ** 2 > r * r) continue;
        for (const p of g.obrasPerto(x, z)) if (!p.lugar && p.r >= 6) V.set(p.id, [p.id, p.x, p.z, p.r]); }
      if (g.ilhasPerto) for (const q of g.ilhasPerto(cx * 16, cz * 16, ri)) { const k = q.x + ',' + q.z; this.ilhas.set(k, q); I.push([q.x, q.z, q.r, q.y]);
        } this.manda({ t: 'obras', e: this.e, cx, cz, l: [...V.values()], i: I });
    }
    // Ilha flutuante: relva por cima, raiz de pedra por baixo, árvores e a cachoeira que despenca
    ilha([, x, z, s]) {
      const g = this.gen, q = this.ilhas.get(x + ',' + z) || g.ilhasPerto(x, z, 3).find(q => q.x === x && q.z === z), S = this.s.zera(),
        as = this.dim === DIM.astral, pf = as ? 'perfilAstral' : 'perfil'; if (!q) { this.manda({ t: 'nada', k: ['i', x, z, s].join(','), e: this.e });
        return; } const R = Math.ceil(q.r * 1.35 / s) + 2, n = R * 2, X0 = Math.floor(x / s) * s - R * s, Z0 = Math.floor(z / s) * s - R * s,
        T = new Int16Array(n * n), B_ = new Int16Array(n * n), P = new Int16Array(n * n), PC = new Uint32Array(n * n), PE = new Uint8Array(n * n),
        PU = new Int16Array(n * n);
      const relva = as ? [146, 214, 226] : [130, 224, 160], pedra = as ? [186, 176, 226] : [172, 180, 210], fundo = as ? [164, 150, 214] : [184, 190, 222];
      for (let j = 0; j < n; j++) for (let i = 0; i < n;
        i++) { const wx = X0 + i * s + (s >> 1), wz = Z0 + j * s + (s >> 1), e = g[pf] ? g[pf](q, wx, wz) : Math.hypot(wx - x, wz - z) / q.r;
        if (e >= 1) continue; const k = j * n + i; T[k] = (g[pf] ? g.iy : q.y) + 1; B_[k] = Math.max(1, g[pf] ? g.ib : q.y - q.r * (1 - e));
        if (T[k] <= B_[k]) B_[k] = T[k] - 1; }
      if (g.coisas) for (let cz = Math.floor((z - q.r) / 16); cz <= Math.floor((z + q.r) / 16); cz++) for (let cx = Math.floor((x - q.r) / 16);
        cx <= Math.floor((x + q.r) / 16); cx++) for (const f of g.coisas(cx, cz)) {
        if ((!f.ar && !as) || Math.hypot(f.x - x, f.z - z) > q.r * 1.1 || Math.abs(f.y - q.y) > q.r) continue; const m = FORMAS[f.t]; if (!m) continue;
        const r = f.s >>> 0, va = .88 + (r & 63) / 260, Rr = m[1], w = Math.ceil(Rr / s), a0 = Math.floor((f.x - X0) / s), b0 = Math.floor((f.z - Z0) / s);
        for (let v = -w; v <= w; v++) for (let u = -w; u <= w; u++) { const a = a0 + u, b = b0 + v; if (a < 1 || b < 1 || a >= n - 1 || b >= n - 1) continue;
        const d = Math.min(1.1, Math.hypot(u, v) * s / Rr); if (d > 1.02 && (u || v)) continue;
        const t = Math.round(f.y + 1 + (m[5] ? m[0] * (1 - d) + m[2] * d : m[0] - (m[0] - m[2]) * .62 * d ** 3)), k = b * n + a; if (t > P[k]) { P[k] = t;
        PU[k] = Math.round(f.y + 1 + m[2] * .6); PC[k] = tom(m[3], va); PE[k] = m[4] || 0; } } }
      const cR = junta(...relva), cP = junta(...pedra), cF = junta(...fundo), cT = junta(...(as ? [170, 158, 216] : [150, 116, 96]));
        const viz = [[0, 1], [1, -1], [4, n], [5, -n]];
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i, t = T[k], x_ = i, z_ = j; if (P[k]) { const e = 15 | PE[k] << 4;
        S.topo(x_, z_, P[k], 2, PC[k], e, 1, 1, LISO); for (const [f, d] of viz) { const b = Math.max(PU[k], P[k + d] ? P[k + d] : 0);
        if (P[k] > b) S.parede(f, x_, z_, P[k], P[k] - b, 2, PC[k], e, 1, LISO); } } if (!t) continue;
        if (!(T[k - 1] === t && i > 1)) { let l = 1; while (T[k + l] === t) l++; S.topo(x_, z_, t, 0, cR, 15, l, 1, LISO);
          } S.topo(x_, z_, B_[k], 3, cF, 13, 1, 1, LISO, 3);
        for (const [f, d] of viz) { const v = T[k + d]; if (!v) { S.parede(f, x_, z_, t, Math.min(2, t - B_[k]), 0, cR, 13, 1, LISO);
          if (t - 2 > B_[k]) { const m = Math.max(B_[k], t - 5); S.parede(f, x_, z_, t - 2, t - 2 - m, 4, cT, 11, 1, LISO);
          if (m > B_[k]) S.parede(f, x_, z_, m, m - B_[k], 4, cP, 10, 1, LISO); } } else { if (t > v) S.parede(f, x_, z_, t, t - v, 0, cR, 13, 1, LISO);
          const b = B_[k + d]; if (b > B_[k]) S.parede(f, x_, z_, b, b - B_[k], 4, b - B_[k] > 6 ? cF : cP, 9, 1, LISO); } } }
      if (q.agua && !as) { const fx = Math.floor((q.fx - X0) / s), fz = Math.floor((q.fz - Z0) / s);
        if (fx > 0 && fz > 0 && fx < n && fz < n) for (const f of [0, 1, 4, 5]) S.parede(f, fx, fz, q.y + 1, q.y + 1 - Math.max(1, q.fy), 5,
        junta(196, 232, 255), 15, 1, LISO); }
      this.envia(['i', x, z, s].join(','), { ox: X0, oz: Z0, s });
    }
  }
  let CBL = null; const corDosBlocos = () => CBL || (CBL = BLOCKS.map(b => { if (!b) return null; if (LIQ[b.id]) return [...b.col, b.id === 9 ? 5 : 0, 1];
    if (b.kind === K.CROSS && !b.light[0]) return null; const l = b.light[0] + b.light[1] + b.light[2], c = b.tint ? rampAt(7) : b.col;
    return [c[0], c[1], c[2], l > 26 ? 5 : l > 16 ? 4 : l > 8 ? 2 : 0, b.kind === K.FLAT || b.kind === K.BANNER ? 1 : 2]; }));

  // Marcos simples para o caso de a obra de um lugar ainda não existir. Mesmas ferramentas das obras.
  const torre = (o, x, z, r, h, par, tel, ch = r * 2) => { o.cilindro(x, z, 0, h, r, par); o.cone(x, z, h + 1, ch, r + 1.5, tel); };
  const MARCOS = {
    alvorada(o) { for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283;
      o.caixa(Math.cos(a) * 92 - 4, 0, Math.sin(a) * 92 - 4, Math.cos(a) * 92 + 4, 12, Math.sin(a) * 92 + 4, 'tijolo_branco');
      if (i % 6 === 0) torre(o, Math.cos(a) * 92, Math.sin(a) * 92, 7, 22, 'tijolo_branco', 'telha_azul');
      } o.caixa(-24, 0, -20, 24, 26, 20, 'tijolo_branco');
      for (const [x, z, h] of [[-24, -20, 44], [24, -20, 44], [-24, 20, 38], [24, 20, 38]]) torre(o, x, z, 7, h, 'tijolo_branco', 'telha_azul', 18);
      torre(o, 0, 0, 10, 62, 'tijolo_branco', 'telha_azul', 28); },
    folhalta(o) { for (let y = 0; y < 96; y++) o.disco(0, y, 0, 13 - y * .07 + (y < 14 ? (14 - y) * .7 : 0), 'arvore_lume');
      for (const [x, y, z, r] of [[0, 104, 0, 40], [34, 92, 10, 26], [-32, 96, -14, 28], [6, 88, 36, 24], [-10, 94, -36, 26]]) o.esfera(x, y, z, r,
      'folha_lume', false, r * .6); },
    engrena(o) { o.cilindro(0, 0, 0, 30, 30, 'latao_rebite'); for (let i = 0; i < 9; i++) { const a = i * .7, d = 30 + i * 6;
      o.cilindro(Math.cos(a) * d, Math.sin(a) * d, 0, 46 + i % 4 * 12, 5, 'tijolo');
      o.marca('luz_fx', Math.cos(a) * d, 48 + i % 4 * 12, Math.sin(a) * d, { tipo: 'vapor' });
      o.caixa(Math.cos(a) * d - 14, 0, Math.sin(a) * d - 10, Math.cos(a) * d + 14, 16, Math.sin(a) * d + 10, 'cobre'); } },
    safira(o) { o.disco(0, 0, 0, 80, 'arenito_liso');
      for (const [x, z, r, h] of [[0, 0, 24, 30], [44, 20, 13, 18], [-46, 10, 14, 20], [14, 50, 12, 16], [-20, -48, 13, 18]]) {
      o.cilindro(x, z, 0, h, r, 'arenito_liso'); o.esfera(x, h, z, r, 'azulejo_safira'); o.cone(x, z, h + r, 10, 2, 'bloco_ouro');
      } for (const [x, z] of [[34, -30], [-34, -30], [34, 34], [-34, 34]]) { o.cilindro(x, z, 0, 50, 3.5, 'arenito_liso');
      o.esfera(x, 52, z, 5, 'azulejo_safira'); } },
    hanamori(o) { for (let i = 0; i < 6; i++) { const r = 22 - i * 3, y = i * 11; o.caixa(-r + 4, y, -r + 4, r - 4, y + 8, r - 4, 'laca');
      o.caixa(-r, y + 8, -r, r, y + 10, r, 'telha_preta'); } o.cone(0, 0, 66, 18, 2, 'bloco_ouro');
      for (let i = 0; i < 20; i++) { const a = i * 2.4, d = 34 + i * 2.6;
      o.caixa(Math.cos(a) * d - 6, 0, Math.sin(a) * d - 5, Math.cos(a) * d + 6, 5, Math.sin(a) * d + 5, 'shoji');
      o.caixa(Math.cos(a) * d - 8, 6, Math.sin(a) * d - 7, Math.cos(a) * d + 8, 8, Math.sin(a) * d + 7, 'telha_preta'); } },
    cristalia(o) { for (let i = 0; i < 15; i++) { const a = i * 2.4, d = i ? 14 + i * 5 : 0, h = i ? 70 - i * 3.4 : 104;
      o.cone(Math.cos(a) * d, Math.sin(a) * d, 0, h, i ? 8 : 14, i % 3 ? 'tijolo_gelo' : 'cristal_azul'); } },
    zefira(o) { for (const [x, y, z, r] of [[0, 0, 0, 44], [62, 10, 20, 22], [-58, -8, 26, 24], [10, 16, -62, 20]]) { for (let q = 0; q < r * .8;
      q++) o.disco(x, y - q, z, r * Math.sqrt(1 - q / (r * .8)), q < 1 ? 'capim_ceu' : 'pedra_ceu'); torre(o, x, z, r * .16, 20, 'reboco', 'telha_vermelha');
      } },
    cidadela_umbral(o) { torre(o, 0, 0, 16, 96, 'tijolo_umbral', 'obsidiana', 50); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, d = 40 + i % 2 * 24;
      torre(o, Math.cos(a) * d, Math.sin(a) * d, 7, 50 + i % 3 * 14, 'tijolo_umbral', 'obsidiana', 26); } o.cilindro(0, 0, 60, 62, 18, 'cristal_roxo'); },
  };
  Reg.HorizonteNucleo = Nucleo; if (typeof document === 'undefined') return;

  // ---------- lado da página: escolhe, guarda e desenha os ladrilhos ----------
  const H = { ok: false, T: new Map(), O: new Map(), pedidos: new Set(), e: 0, falta: false }, NV = 3, LADO = nv => 128 << nv;
  let G = null, gl = null, nuc = null, masc, mascA = new Uint8Array(4096), chegou = [], ult = [1e9, 0, 0], cansa = 0, vis = [], planos = [];
  const VS = GL_HEAD + `layout(location=0) in uvec4 aI; uniform mat4 uVP; uniform vec3 uOrg; uniform float uCelH, uBaixa; out vec3 vP;
    flat out vec3 vCorH, vNg, vNs; out vec2 vK; flat out vec2 vE; flat out int vTipo; out vec2 vUV;
    void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); uint a=aI.x; float x=float(a&127u), z=float((a>>7)&127u), y=float((a>>14)&1023u);
      int f=int((a>>24)&7u); vTipo=int(a>>27); float len=float(aI.z&127u), alt=float((aI.z>>7)&1023u), lz=float(aI.w&127u); vec3 p;
      if(f==2){ p=vec3((x+len*q.x)*uCelH,y,(z+lz*(1.-q.y))*uCelH); vNg=vec3(0,1,0); vK=vec2(1.); } else if(f==3){
        p=vec3((x+len*q.x)*uCelH,y,(z+lz*q.y)*uCelH); vNg=vec3(0,-1,0); vK=vec2(0.); }
      else { float h=y-alt*(1.-q.y); vK=vec2(q.y,alt*(1.-q.y)); if(f==0){ p=vec3((x+1.)*uCelH,h,(z+len*(1.-q.x))*uCelH); vNg=vec3(1,0,0); } else if(f==1){
        p=vec3(x*uCelH,h,(z+len*q.x)*uCelH); vNg=vec3(-1,0,0); } else if(f==4){ p=vec3((x+len*q.x)*uCelH,h,(z+1.)*uCelH); vNg=vec3(0,0,1); } else {
        p=vec3((x+len*(1.-q.x))*uCelH,h,z*uCelH); vNg=vec3(0,0,-1); } }
      if(vTipo==1) p.y-=.13; p.y-=uBaixa; vUV=f==0||f==1?p.zy:p.xy; vec3 n=vec3(float((aI.z>>17)&127u)-16.,0.,float(aI.z>>24)-16.)/15.; n.y=1.;
        vNs=normalize(n);
      vCorH=vec3(aI.y&255u,(aI.y>>8)&255u,(aI.y>>16)&255u)/255.; vE=vec2(float((aI.y>>24)&15u)/15.,float(aI.y>>28)/15.); vP=p+uOrg;
        gl_Position=uVP*vec4(vP,1.); }`;
  const NUVEM = typeof GL_CLOUD !== 'undefined';
  const FS = GL_HEAD + `in vec3 vP; flat in vec3 vCorH, vNg, vNs; in vec2 vK; flat in vec2 vE; flat in int vTipo; in vec2 vUV; out vec4 o;
    uniform sampler2D uMasc; uniform float uRaioM, uEcoH;` + GL_ENV + GL_LIGHT + (NUVEM ? GL_CLOUD : '') + `
    float hz(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
    ${NUVEM ? 'vec3 nuvens(vec3 R){ vec4 k=clouds(normalize(R)); return mix(skyBase(R),k.rgb,k.a); }' : ''}
    void main(){ vec3 w=vP+uCam; vec2 c=w.xz-vNg.xz*.02; if(max(abs(vP.x),abs(vP.z))<uRaioM&&texelFetch(uMasc,ivec2(floor(c/16.))&63,0).r>.5) discard;
      float L=length(vP); vec3 alb=vCorH*vCorH*(.75+.25*vCorH), C;
      if(vTipo==1){ vec3 V=vP/L; float t=uTime*.018; vec2 q=w.xz*.011;
        vec2 a=texture(uNoise,q+vec2(t,t*.6)).ba-.5, b=texture(uNoise,q*2.9-vec2(t*1.3,-t)).ba-.5;
        vec3 N=normalize(vec3((a+b*.7)*.30/(1.+L*.0025),1.).xzy), R=reflect(V,N); R.y=abs(R.y);
        float F=.03+.97*pow(1.-max(dot(-V,N),0.),4.4); F=min(F,.72); float raso=1.-vE.x;
          vec3 fundo=mix(vCorH*vCorH*vec3(.30,.52,.72),vCorH*vCorH*1.15+vec3(.0,.05,.05),raso)*(uAmb*1.05+uSunCol*.62*shadowAt(vP,vec3(0.,1.,0.)));
        C=mix(fundo,REFLEXO,F); vec3 H=normalize(uSun-V); C+=uSunCol*pow(max(dot(N,H),0.),260.)*1.8;
          float l=min(texture(uNoise,w.xz*.0125+t*.4).r,texture(uNoise,w.xz*.0105-t*.5+.5).r); C+=(uSunCol*.3+uAmb*.3)*smoothstep(.55,.62,l)*.22; }
      else if(vTipo==5){ float f=texture(uNoise,vec2((w.x+w.z)*.09,w.y*.012+uTime*.16)).r, k=smoothstep(.34,.62,f);
        C=mix(vec3(.30,.62,.82),vec3(1.05),k)*(uAmb*.9+uSunCol*.55); }
      else if(vTipo==6){ float f=texture(uNoise,w.xz*.012+uTime*.006).r; C=mix(vec3(1.9,.34,.04),vec3(2.6,1.3,.30),smoothstep(.45,.7,f)); }
      else { float n1=texture(uNoise,w.xz*.0065+w.y*.004).r, n2=texture(uNoise,w.xz*.031+w.y*.02).g; if(vTipo==0){ VARIA } else alb*=.80+.26*n1+.18*n2;
        if(vTipo==2) alb*=mix(vec3(1.10,1.07,.98),vec3(.52,.55,.78),smoothstep(0.,7.,vK.y)*(1.-step(.5,vNg.y))); else if(vTipo==4){
        float f=.5+.5*sin(w.y*.55+n1*14.+n2*5.); alb*=mix(.90,1.05,f); } else if(vNg.y<.5) alb*=mix(.72,.98,vK.x);
        vec3 N=vNg.y>.5?normalize(mix(vNg,vNs,vTipo==3?0.:vTipo==2?.9:.72)):normalize(vNg+vNs*(vTipo==3?vec3(.0):vec3(.35,.25,.35))); if(vNg.y<-.5){
          N=normalize(vec3(-uSun.x,.25,-uSun.z)); alb*=1.18; } C=shade(alb,N,vNg,vP,vec4(0.,0.,0.,1.),vE.x,.0,vTipo==2?.45:0.);
        if(vE.y>0.){ float no=clamp(uNight*1.15+uEcoH,0.,1.); if(uEcoH>.5){
          vec2 g=floor(vec2(vUV.x*.5+uCam.x*0.,vUV.y*.42)), f=fract(vec2(vUV.x*.5,vUV.y*.42)); float r=hz(g+vNg.xz*17.+vCorH.xy*90.);
          float jan=step(.16,f.x)*step(f.x,.84)*step(.22,f.y)*step(f.y,.8)*step(r,vE.y*.62)*(1.-abs(vNg.y));
          vec3 cj=r<.08?vec3(1.,.22,.8):r<.16?vec3(.2,.9,1.):mix(vec3(1.,.78,.42),vec3(.75,.85,1.),step(.42,r)); C+=cj*jan*1.25; }
          else { vec3 e=alb/max(max(alb.r,max(alb.g,alb.b)),.02); e=mix(e*e,vec3(1.,.46,.14),.62*step(alb.b,alb.r*1.04));
            C+=(vTipo==2?alb*2.6:e*.95)*vE.y*no*.85; } } }
      o=vec4(fogged(C,vP),1.); }`.replace('REFLEXO', NUVEM ? 'nuvens(R)' : 'skyBase(R)').replace('VARIA',
        GL_ENV.includes('variaRelva') ? 'alb=variaRelva(alb,w.xz)*1.02;' : 'alb*=.80+.26*n1+.18*n2;');

  // Até 3 workers dividem o serviço. A página guarda a lista de prioridades e entrega um item de cada vez a quem está livre
  const TR = []; let lista = [];
  function abreTrab() {
    const n = clamp(Math.floor((navigator.hardwareConcurrency || 4) / 4), 1, 3);
    try { for (let i = 0; i < n; i++) { const t = { w: new Worker('js/horizonte-trab.js'), voo: 0 };
      t.w.onmessage = e => { if (e.data.e === H.e) t.voo = Math.max(0, t.voo - 1); recebe(e.data); despacha(); };
      t.w.onerror = e => { console.warn('horizonte sem worker:', e.message || e); e.preventDefault && e.preventDefault(); TR.length = 0; planoB(); };
      TR.push(t); } } catch (e) { TR.length = 0; planoB(); }
  }
  function planoB() { if (nuc) return; nuc = new Nucleo(recebe); nuc.simples = true; H.pedidos.clear(); if (H.ini) nuc.msg(H.ini); H.falta = true; }
  const inicia_ = () => { for (const t of TR) { t.voo = 0; t.w.postMessage(H.ini); } if (nuc) nuc.msg(H.ini); };
  function despacha() { while (lista.length) { let t = null; for (const q of TR) if (q.voo < 2 && (!t || q.voo < t.voo)) t = q;
    if (!t && !(nuc && !nuc.fila.length)) return; const q = lista.shift(); if (H.pedidos.has(q[2])) continue; H.pedidos.add(q[2]);
    const m = { t: 'faz', q: q[1], e: H.e }; if (t) { t.voo++; t.w.postMessage(m); } else nuc.msg(m); } }
  function recebe(m) { if (m.e !== H.e) return; if (m.t === 'nada') { H.pedidos.delete(m.k); (H.nada || (H.nada = new Set())).add(m.k); H.falta = true;
    return; } if (m.t === 'obras') { H.vz = m; H.pedidos.delete('v' + m.cx + ',' + m.cz); H.falta = true; return; } chegou.push(m); }
  function sobe(m) {
    H.pedidos.delete(m.k); const t = { n: m.n, lo: m.lo, hi: m.hi, uso: H.q, vao: null, fumo: m.fumo }; if (m.n) { t.vao = gl.createVertexArray();
      t.vb = gl.createBuffer(); gl.bindVertexArray(t.vao); gl.bindBuffer(gl.ARRAY_BUFFER, t.vb); gl.bufferData(gl.ARRAY_BUFFER, m.a, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 4, gl.UNSIGNED_INT, 16, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null); }
    if (m.k[0] === 'o' || m.k[0] === 'i') { t.x = m.ox; t.z = m.oz; t.s = m.s; t.lado = 128 * m.s; H.O.set(m.k, t);
      } else { const [nv, x, z] = m.k.split(',').map(Number); t.nv = nv; t.lado = LADO(nv); t.x = x * t.lado; t.z = z * t.lado; t.s = 2 << nv;
      H.T.set(m.k, t); }
  }
  const larga = t => { if (t.vao) { gl.deleteVertexArray(t.vao); gl.deleteBuffer(t.vb); } };
  function reinicia(g) { H.e++; for (const t of [...H.T.values(), ...H.O.values()]) larga(t); H.T.clear(); H.O.clear(); H.pedidos.clear(); lista = [];
    H.nada = new Set(); chegou.length = 0; vis.length = 0; ult[0] = 1e9; H.dim = g.dim; H.vz = null;
    H.ativo = Graf.v('horiz') !== 'nao' && (g.dim === DIM.auren || g.dim === DIM.astral || g.dim === DIM.eco); g.R.temHorizonte = false; if (!H.ativo) return;
    H.ini = { t: 'init', seed: g.world.seed, dim: g.dim, e: H.e }; if (!TR.length && !nuc) abreTrab(); inicia_(); H.lug = Atlas.lugares(g.world.seed, g.dim);
    }

  // Todos os chunks deste quadrado já chegaram?
  const cheia = (x0, z0, L) => { for (let z = Math.floor(z0 / 16); z * 16 < z0 + L; z++) for (let x = Math.floor(x0 / 16); x * 16 < x0 + L;
    x++) { const c = G.world.ch.get(x * 65536 + z); if (!c || !c.n) return false; } return true; };
  // Escolhe os ladrilhos por distância (árvore de quatro) e pede os que faltam, os grandes primeiro
  function escolhe(cam) {
    const q = { baixa: [.45, 900], media: [.65, 1300], alta: [.85, 1650], ultra: [1.15, 1750] }[Graf.v('horiz')] || [.85, 1650], K_ = q[0], ALC = q[1], ped = [],
      vistos = new Set(); vis.length = 0; H.q = (H.q || 0) + 1; const R1 = (G.R.q.r - 1) * 16;
    const dist = (nv, x, z) => { const L = LADO(nv), dx = Math.max(x * L - cam[0], 0, cam[0] - (x + 1) * L), dz = Math.max(z * L - cam[2], 0,
      cam[2] - (z + 1) * L); return Math.hypot(dx, dz); }, longeM = (nv, x, z) => { const L = LADO(nv);
      return Math.hypot(Math.max(Math.abs(x * L - cam[0]), Math.abs((x + 1) * L - cam[0])), Math.max(Math.abs(z * L - cam[2]),
      Math.abs((z + 1) * L - cam[2]))); };
    const semChao = G.dim === DIM.astral, pega = (nv, x, z, d) => { const k = nv + ',' + x + ',' + z, t = H.T.get(k); if (t) { t.uso = H.q; return t;
      } if (!H.nada.has(k) && !vistos.has(k)) { vistos.add(k); ped.push([(NV - nv) * 6e4 + d * (nv === NV ? .1 : 60), [nv, x, z], k]); } return null; };
    // cobre: dá para desenhar esta área inteira? · os ladrilhos de nível 1 que serão divididos nem são pedidos
    const fora = (nv, x, z) => dist(nv, x, z) > ALC || (longeM(nv, x, z) < R1 && cheia(x * LADO(nv), z * LADO(nv), LADO(nv))),
      divide = (nv, x, z) => nv > 0 && dist(nv, x, z) < K_ * LADO(nv);
    const cobre = (nv, x, z) => { if (fora(nv, x, z)) return true; if (divide(nv, x, z)) { let ok = true;
      for (let i = 0; i < 4; i++) if (!cobre(nv - 1, x * 2 + (i & 1), z * 2 + (i >> 1))) ok = false; if (ok) return true;
      if (nv > 1) return !!pega(nv, x, z, dist(nv, x, z)); return H.T.has(nv + ',' + x + ',' + z); } return !!pega(nv, x, z, dist(nv, x, z)); };
    const anda = (nv, x, z) => { if (fora(nv, x, z)) return; if (divide(nv, x, z)) { let ok = true;
      for (let i = 0; i < 4; i++) if (!cobre(nv - 1, x * 2 + (i & 1), z * 2 + (i >> 1))) ok = false;
      if (ok) { for (let i = 0; i < 4; i++) anda(nv - 1, x * 2 + (i & 1), z * 2 + (i >> 1)); return;
      } } const t = H.T.get(nv + ',' + x + ',' + z) || (nv !== 1 || !divide(nv, x, z) ? pega(nv, x, z, dist(nv, x, z)) : null);
      if (t) { t.uso = H.q; vis.push(t); } };
    const L = LADO(NV), a0 = Math.floor((cam[0] - ALC) / L), a1 = Math.floor((cam[0] + ALC) / L), b0 = Math.floor((cam[2] - ALC) / L),
      b1 = Math.floor((cam[2] + ALC) / L); let faltam = 0; if (!semChao) for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1;
      a++) { if (dist(NV, a, b) < ALC && !H.T.has(NV + ',' + a + ',' + b)) faltam++; anda(NV, a, b); }
    // cidades, vilas e ilhas flutuantes: objetos soltos, com células de 2 ou 4 blocos conforme a distância
    if (G.dim !== DIM.eco) {
      const poe = (t0, key, x, z, r, orc, max) => {
        const d = Math.max(0, Math.hypot(x - cam[0], z - cam[2]) - r); if (d > max) return;
          const s = d < orc ? 2 : 4, nome = q => (t0 === 'i' ? ['i', x, z, q] : ['o', key, x, z, q]), k = nome(s).join(','), k2 = nome(6 - s).join(',');
          let t = H.O.get(k);
        if (!t && !H.nada.has(k)) ped.push([(H.O.has(k2) ? 2.6e5 : t0 === 'i' ? 1.6e5 : r > 60 ? 4e4 : 1.9e5) + d, nome(s), k]); if (!t) t = H.O.get(k2);
          if (t) { t.uso = H.q; t.cid = t0; t.dentro = Math.hypot(x - cam[0], z - cam[2]) + r < R1 && cheia(x - r, z - r, r * 2); vis.push(t); } };
      for (const p of H.lug) poe('o', p.key, p.x, p.z, p.r, K_ * 470, ALC + 150);
        if (H.vz) { for (const [id, x, z, r] of H.vz.l) poe('o', id, x, z, r, 190 * K_, 540 * K_ + 60);
        for (const [x, z, r] of H.vz.i) poe('i', '', x, z, r, 330 * K_, semChao ? 760 : ALC * .92); }
      const cx = Math.round(cam[0] / 128) * 8, cz = Math.round(cam[2] / 128) * 8;
        if (!H.vz || H.vz.cx !== cx || H.vz.cz !== cz) ped.push([semChao ? 0 : 9e4, ['v', cx, cz, Math.round(34 * Math.min(1.1, K_ + .15)),
        semChao ? 900 : ALC], 'v' + cx + ',' + cz]);
    }
    ped.sort((a, b) => a[0] - b[0]); H.tinha = ped.length > 0; lista = ped; despacha(); vis.sort((a, b) => a.d0 - b.d0);
      if (!faltam && (!semChao || H.vz)) G.R.temHorizonte = true;
    if (H.T.size > 300) for (const [k, t] of H.T) if (H.q - t.uso > 12) { larga(t); H.T.delete(k); if (H.T.size < 220) break;
      } if (H.O.size > 220) for (const [k, t] of H.O) if (H.q - t.uso > 20) { larga(t); H.O.delete(k); }
  }
  function mascara(cam) { const W = G.world, R_ = G.R.q.r + 4, cx = Math.floor(cam[0] / 16), cz = Math.floor(cam[2] / 16); mascA.fill(0);
    for (let z = -R_; z <= R_; z++) for (let x = -R_; x <= R_; x++) { const c = W.ch.get((cx + x) * 65536 + cz + z);
    if (c && c.n) mascA[(cz + z & 63) << 6 | cx + x & 63] = 255; } G.R.bind(12, gl.TEXTURE_2D, masc); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RED, gl.UNSIGNED_BYTE, mascA); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); H.sujo = false; }
  const org = [0, 0, 0];
  function pinta(R, s, VP) {
    if (!H.ativo || !vis.length || !R.temHorizonte) return; const cam = s.cam; VP = VP || R.env.uVP; if (H.sujo) mascara(cam);
      for (let i = 0; i < 6; i++) { const r = i >> 1, g = i & 1 ? -1 : 1, p = planos[i] || (planos[i] = [0, 0, 0, 0]);
      for (let c = 0; c < 4; c++) p[c] = VP[c * 4 + 3] + g * VP[c * 4 + r]; }
    if (!R.P.horiz) R.P.horiz = R.prog(VS, FS); R.bind(12, gl.TEXTURE_2D, masc); R.use('horiz', { uMasc: 12, uRaioM: (R.q.r + 3) * 16, uBaixa: .55, uEcoH: G.dim === DIM.eco ? 1 : 0 });
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); const U = R.cur.u; let quads = 0;
    for (const t of vis) { if (!t.n || t.dentro) continue; const x = t.x - cam[0], z = t.z - cam[2], y0 = t.lo - cam[1], y1 = t.hi - cam[1], L = t.lado;
      let fora = false; for (const p of planos) if (p[0] * (p[0] > 0 ? x + L : x) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z + L : z) + p[3] < 0) {
      fora = true; break; } if (fora) continue; org[0] = x; org[1] = -cam[1]; org[2] = z; gl.uniform3fv(U.uOrg.l, org); gl.uniform1f(U.uCelH.l, t.s);
      gl.uniform1f(U.uBaixa.l, t.cid === 'o' ? .2 : t.cid ? .02 : .55); gl.bindVertexArray(t.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, t.n);
      quads += t.n; }
    gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); H.quads = quads; if (R.stats) R.stats.tri += quads * 2;
  }
  // fumaça das chaminés de longe: colunas de bolas grandes que engordam e somem
  function fumaca(dt, cam) {
    if (typeof Fx === 'undefined') return; for (const t of vis) { if (!t.fumo || !t.fumo.length) continue;
      const f0 = t.fumo[0], d = Math.hypot(f0[0] - cam[0], f0[2] - cam[2]); if (d > 1250) continue; const e = clamp(d / 420, .5, 1.7);
      t.ac = (t.ac || 0) + dt * t.fumo.length * .75; while (t.ac > 1) { t.ac--; t.fi = ((t.fi || 0) + 1) % t.fumo.length; const f = t.fumo[t.fi], v = f[3];
        if ((f[0] - cam[0]) ** 2 + (f[2] - cam[2]) ** 2 < 3000) continue;
        Fx.parte({ x: f[0], y: f[1] + e, z: f[2], vx: 0, vy: 2.1 * e, vz: 0, vida: 9, tam: 1.7 * e, tam2: (v ? 9 : 6.5) * e,
        cel: 'fumaca' + (Math.random() * 4 | 0), soma: 0, luz: 1, cor: v ? [.80, .82, .90] : [.54, .52, .60], alfa: v ? .8 : .6, vento: .16 * e, arrasto: .06,
        giro: Math.random() * 6, vgiro: .1, curva: 3 }); } }
  }

  let desligado = false; Reg.programas.push(() => Renderer.leve ? [] : [[VS, FS]]);
  Reg.sistema.push({ nome: 'horizonte', ordem: 20,
    inicia(g) { G = g; gl = g.R.gl; if (!Renderer.leve) g.R.P.horiz = g.R.prog(VS, FS); masc = gl.createTexture(); g.R.bind(12, gl.TEXTURE_2D, masc);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, null);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      g.R.ganchos.opaco.push(pinta); H.ok = true; const suja = () => { H.sujo = H.falta = true; }; Bus.on('chunk', suja); Bus.on('chunk-fora', suja);
      Bus.on('mundo', () => reinicia(g)); Bus.on('dimensao', () => reinicia(g)); },
    ajustes(g, k) { if (!H.ok) return; const quer = Graf.v('horiz') !== 'nao'; if (quer !== !desligado) { desligado = !quer; if (g.world.seed !== undefined && g.world.gen) reinicia(g); } if (!k || k === 'qual') { ult[0] = 1e9; H.sujo = true; } },
    desenha(g, R, cam) {
      if (!H.ok || !H.ativo) return; if (nuc) { nuc.passo(4); despacha(); } let n = 0; while (chegou.length && n < 3) { sobe(chegou.shift()); n++;
        H.falta = true; }
      cansa++; const an = Math.hypot(cam[0] - ult[0], cam[2] - ult[2]); if (an > 20 || (H.falta && cansa > 14)) { if (an > 20) { ult[0] = cam[0];
        ult[2] = cam[2]; } cansa = 0; H.falta = false;
        for (const t of [...H.T.values(), ...H.O.values()]) t.d0 = Math.hypot(t.x + t.lado / 2 - cam[0], t.z + t.lado / 2 - cam[2]); escolhe(cam);
        H.sujo = true; }
    },
    atualiza(g, dt) { if (H.ativo) fumaca(dt, g.cam0); } });
  Reg.horizonte = H;
})();
