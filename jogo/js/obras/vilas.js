// Isekai Sandbox — vilas de cada cultura e pousos de estrada (sorteados pelo mundo).
// Também guarda em Obra.kit as ferramentas que ruinas.js, arenas.js e outros-mundos.js reaproveitam.
'use strict';
(() => {
  // ============================================================ ferramentas ============================================================
  // sorteio fixo por célula, 0..1. Faz o mesmo que h01, mas por tabela: aqui é chamado centenas de milhares de vezes
  const DADO = (() => { const r = rngOf(9173), t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = r(); return t; })();
  const h01 = (x, y, z, s) => { const h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(s | 0, 25165843);
    return DADO[(h ^ h >>> 13) & 4095]; };
  const kit = Obra.kit = {
    h01, mistura: (...l) => (x, y, z) => l[h01(x, y, z, 12) * l.length | 0],
    um: (rng, l) => l[rng() * l.length | 0],
    // como Obra.disco, mas função que devolve null deixa a célula como estava
    disco(o, cx, y, cz, r, id, r0 = 0) { const R = Math.ceil(r), f = typeof id === 'function', a = r * r + 1e-6, b = r0 > 0 ? r0 * r0 - 1e-6 : -1;
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const q = x * x + z * z; if (q > a || q < b) continue;
      const v = f ? id(x, y, z, Math.sqrt(q)) : id; if (v !== null && v !== undefined) o.poe(cx + x, y, cz + z, v); } },
    int: (rng, a, b) => a + (rng() * (b - a + 1) | 0),
    // altura local do terreno, com memória (o gerador pode ser caro)
    alt(o, x, z) { const p = o.gira(Math.round(x), Math.round(z), 0), X = p[0] + o.x, Z = p[2] + o.z, k = (X + 40000) * 80000 + Z + 40000,
      c = o.alts || (o.alts = new Map()); let h = c.get(k); if (h === undefined) c.set(k, h = o.gen.altura(X, Z)); return h - p[1] - o.y; },
    // enche do terreno até y (alicerce que nunca flutua)
    base(o, x0, z0, x1, z1, y, id, max = 24) { const f = typeof id === 'function';
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const c = Math.max(kit.alt(o, x, z), y - max);
      for (let q = y; q > c; q--) o.poe(x, q, z, f ? id(x, q, z) : id); if (c >= y) o.poe(x, y, z, f ? id(x, y, z) : id); } },
    baseDisco(o, cx, cz, r, y, id, max = 24) { const R = Math.ceil(r), f = typeof id === 'function';
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z); if (d > r) continue;
      const c = Math.max(kit.alt(o, cx + x, cz + z), y - max); for (let q = y; q >= Math.min(c + 1, y); q--) o.poe(cx + x, q, cz + z, f ? id(x, q, z, d) : id);
      } },
    // tira o que houver acima de y (morro, árvore) numa área
    lote(o, x0, z0, x1, z1, h, y = 0) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const t = Math.max(y + h, kit.alt(o, x, z) + 1);
      for (let q = y + 1; q <= t; q++) o.poe(x, q, z, 0); } },
    loteDisco(o, cx, cz, r, h, y = 0) { const R = Math.ceil(r); for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (Math.hypot(x, z) <= r) {
      const t = Math.max(y + h, kit.alt(o, cx + x, cz + z) + 1); for (let q = y + 1; q <= t; q++) o.poe(cx + x, q, cz + z, 0); } },
    // caminho que acompanha o terreno; sobre água vira passarela
    trilha(o, pts, larg, id, rng, borda = .7, degrau = 'laje_pedra') {
      const r0 = larg / 2, vis = new Set(), nivel = o.gen.dim === 0 ? SEA - o.y : -999, f = Array.isArray(id) ? () => id[rng() * id.length | 0] : () => id;
      for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1],
        n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) * 1.5));
        for (let s = 0; s <= n; s++) { const px = ax + (bx - ax) * s / n, pz = az + (bz - az) * s / n, R = Math.ceil(larg / 2 + borda);
        for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
        const X = Math.round(px + x), Z = Math.round(pz + z), k = X * 4096 + Z; if (vis.has(k)) continue; const d = Math.hypot(X - px, Z - pz);
          if (d > r0 + borda || (d > r0 - borda && d > r0 + (h01(X, 5, Z, 77) - .5) * 2 * borda)) continue; vis.add(k); const c = kit.alt(o, X, Z);
        if (c < nivel) { if (o.pega(X, nivel + 1, Z) <= 0 && o.pega(X, nivel, Z) < 0) { o.poe(X, nivel, Z, 'tabua'); o.poe(X, nivel + 1, Z, 0);
          o.poe(X, nivel + 2, Z, 0); } continue; }
        if (o.pega(X, c, Z) >= 0 || o.pega(X, c + 1, Z) > 0) continue; o.poe(X, c, Z, f()); for (let q = 1; q < 4; q++) o.se(X, c + q, Z, 0);
          if (degrau && d < r0 && (alt(o, X + 1, Z) === c + 1 || alt(o, X - 1, Z) === c + 1 || alt(o, X, Z + 1) === c + 1 || alt(o, X,
          Z - 1) === c + 1)) o.poe(X, c + 1, Z, degrau); } } }
    },
    // planta solta no terreno, só onde ninguém construiu
    planta(o, x, z, id) { const c = kit.alt(o, x, z); if (o.gen.dim === 0 && c < SEA - o.y) return false;
      if (o.pega(x, c, z) >= 0 || o.pega(x, c + 1, z) >= 0) return false; o.poe(x, c + 1, z, id); return true; },
    espalha(o, rng, r0, r1, n, ids, dentro) { for (let i = 0; i < n; i++) { const a = rng() * 6.283, d = r0 + Math.sqrt(rng()) * (r1 - r0),
      x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d); if (!dentro || dentro(x, z)) kit.planta(o, x, z, kit.um(rng, ids)); } },
    // rota de soldado: pontos locais viram deslocamentos do mundo em relação à marca
    ronda(o, x, y, z, pts, reino) { const b = o.gira(x, z, 0);
      o.marca('soldado', x, y, z, { reino, posto: pts ? 'ronda' : 'parado', ...(pts ? { rota: pts.map(p => { const q = o.gira(p[0], p[1], 0);
      return [q[0] - b[0], q[2] - b[2]]; }) } : {}) }); },
    bau(o, x, y, z, saque) { o.poe(x, y, z, 'bau'); o.marca('bau', x, y, z, { saque }); },
    viagem(o, x, y, z, lugar) { o.poe(x, y, z, 'pedra_viagem'); o.marca('viagem', x, y, z, { lugar }); },
    // ---- telhados que o Obra base não tem ----
    // duas águas íngreme: sobe 2 a cada fiada
    telhadoAlto(o, x0, z0, x1, z1, y, telha, eixo = 'z', beiral = 1, empena = null) {
      const ex = eixo === 'x', a0 = (ex ? z0 : x0) - beiral, a1 = (ex ? z1 : x1) + beiral, b0 = ex ? x0 : z0, b1 = ex ? x1 : z1,
        S = ID['telha_' + telha + '_0'], F = ID['telha_' + telha], p = (a, yy, b, id) => ex ? o.poe(b, yy, a, id) : o.poe(a, yy, b, id);
      for (let i = 0; a0 + i <= a1 - i; i++) for (let b = b0 - beiral; b <= b1 + beiral; b++) { const l = a0 + i, r = a1 - i, Y = y + i * 2 - (beiral - 1);
        if (l === r) { p(l, Y, b, F); p(l, Y + 1, b, F); } else { p(l, Y, b, i ? F : S + (ex ? 2 : 0)); p(r, Y, b, i ? F : S + (ex ? 3 : 1));
        if (i) { p(l, Y + 1, b, S + (ex ? 2 : 0)); p(r, Y + 1, b, S + (ex ? 3 : 1)); } }
        if ((b === b0 || b === b1) && empena) for (let a = l + 1; a < r; a++) { p(a, Y, b, empena); p(a, Y + 1, b, empena); } }
    },
    // quatro águas com as quinas também em rampa (o do Obra deixa cubos na quina). plano = fiadas antes do topo reto
    quatro(o, x0, z0, x1, z1, y, telha, beiral = 1, plano = 0) {
      x0 -= beiral; z0 -= beiral; x1 += beiral; z1 += beiral; const S = ID['telha_' + telha + '_0'], F = ID['telha_' + telha];
      for (let i = 0; ; i++) { const a = x0 + i, b = x1 - i, c = z0 + i, d = z1 - i, Y = y + i; if (a > b || c > d) return Y;
        if (a === b || c === d || (plano && i === plano)) { o.caixa(a, Y, c, b, Y, d, F); return Y; } for (let x = a; x <= b; x++) { o.poe(x, Y, c, S + 2);
        o.poe(x, Y, d, S + 3); } for (let z = c + 1; z < d; z++) { o.poe(a, Y, z, S); o.poe(b, Y, z, S + 1); } }
    },
    // cone com bordas em rampa. curva > 1 deixa a ponta fina e a aba larga (chapéu)
    cone(o, cx, y, cz, r, h, telha, curva = 1, torto = null) {
      const F = ID['telha_' + telha], S = ID['telha_' + telha + '_0'], raio = i => i > h ? -1 : r * Math.pow(1 - i / (h + .6), curva);
      for (let i = 0; i <= h; i++) { const q = raio(i), n = raio(i + 1), R = Math.ceil(q), [dx, dz] = torto ? torto(i / h) : [0, 0];
        for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z);
        if (d > q + .3 && !(R === 0 || i === h && !x && !z)) continue; if (d < n - 1.6) continue;
        const ax = Math.abs(x) >= Math.abs(z), s = ax ? Math.sign(x) : Math.sign(z), fora = Math.hypot(x + (ax ? s : 0), z + (ax ? 0 : s)) > q + .3;
        o.poe(cx + x + dx, y + i, cz + z + dz, fora && d > n + .3 && i < h && !torto ? S + (ax ? (s > 0 ? 1 : 0) : (s > 0 ? 3 : 2)) : F); } }
    },
    // meia esfera oca
    cupula(o, cx, y, cz, r, id, ry = r) { const R = Math.ceil(r), H = Math.ceil(ry), f = typeof id === 'function';
      for (let q = 0; q <= H; q++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
      const d = Math.sqrt((x * x + z * z) / (r * r) + q * q / (ry * ry));
      if (d <= 1) o.poe(cx + x, y + q, cz + z, d > 1 - 1.35 / Math.min(r, ry) ? (f ? id(x, q, z) : id) : 0); } },
    // telhado japonês: saia de quatro águas e, por cima, duas águas com empena. y = altura do beiral
    irimoya(o, x0, z0, x1, z1, y, telha = 'preta', eixo = 'x', aba = 2, empena = 'reboco') {
      kit.quatro(o, x0, z0, x1, z1, y, telha, aba, aba); const Y = y + aba, F = 'telha_' + telha; o.telhado(x0, z0, x1, z1, Y, telha, eixo, 0, empena);
        const m = (eixo === 'x' ? z1 - z0 : x1 - x0) >> 1, c = eixo === 'x' ? (z0 + z1) >> 1 : (x0 + x1) >> 1;
      for (const b of eixo === 'x' ? [x0, x1] : [z0, z1]) { const X = eixo === 'x' ? b : c, Z = eixo === 'x' ? c : b; o.poe(X, Y + m, Z, F);
        o.poe(X, Y + m + 1, Z, 'friso_dourado'); }
      return Y + m;
    },
    torii(o, x, y, z, L, h, id = 'laca') { for (const s of [-L, L]) { for (let q = y; q > kit.alt(o, x + s, z); q--) o.poe(x + s, q, z, 'cantaria');
      o.poe(x + s, y + 1, z, 'tabua_escura'); o.caixa(x + s, y + 2, z, x + s, y + h, z, id); } o.caixa(x - L - 1, y + h - 2, z, x + L + 1, y + h - 2, z, id);
      o.caixa(x - L - 2, y + h, z, x + L + 2, y + h, z, id); o.caixa(x - L - 2, y + h + 1, z, x + L + 2, y + h + 1, z, 'laje_escura');
      for (const s of [-1, 1]) { o.poe(x + s * (L + 3), y + h + 1, z, id); o.poe(x + s * (L + 3), y + h + 2, z, 'laje_escura'); }
      o.poe(x, y + h - 1, z, 'friso_dourado'); },
    // rampa em caracol feita de lajes e cubos (meio bloco por passo). passo = altura por volta
    caracol(o, cx, cz, y0, y1, r0, r1, passo, laje, cheio, ang0 = 0) {
      const R = Math.ceil(r1); for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z); if (d < r0 || d > r1) continue;
        let a = (Math.atan2(z, x) - ang0) / 6.28319; a -= Math.floor(a); for (let v = 0; ; v++) { const h = Math.round((v + a) * passo * 2) / 2;
        if (y0 + h > y1) break; const Y = y0 + Math.floor(h);
        for (let q = 1; q < 4; q++) if (o.pega(cx + x, Y + q, cz + z) > 0 && h > 0) o.poe(cx + x, Y + q, cz + z, 0);
        if (h % 1) o.poe(cx + x, Y + 1, cz + z, laje); else o.poe(cx + x, Y, cz + z, cheio); } }
    },
    // ---- formas livres ----
    // ruído suave 0..1 em duas dimensões, com células de tamanho e
    ruido(x, z, e, s = 1) { x /= e; z /= e; const i = Math.floor(x), j = Math.floor(z); let a = x - i, b = z - j; a = a * a * (3 - 2 * a);
      b = b * b * (3 - 2 * b); return lerp(lerp(h01(i, s, j, 31), h01(i + 1, s, j, 31), a), lerp(h01(i, s, j + 1, 31), h01(i + 1, s, j + 1, 31), a), b); },
    // objeto inclinado: percorre a caixa que o contém e pergunta a fn(u, v, w), nas coordenadas do objeto, qual bloco pôr (null = nada)
    // ang = [x, y, z] em radianos (gira z, depois x, depois y); lim = [u0, v0, w0, u1, v1, w1]
    girado(o, cx, cy, cz, [ax, ay, az], [u0, v0, w0, u1, v1, w1], fn) {
      const sx = Math.sin(ax), kx = Math.cos(ax), sy = Math.sin(ay), ky = Math.cos(ay), sz = Math.sin(az), kz = Math.cos(az);
      const A = [ky * kz + sy * sx * sz, -ky * sz + sy * sx * kz, sy * kx, kx * sz, kx * kz, -sx, -sy * kz + ky * sx * sz, sy * sz + ky * sx * kz, ky * kx],
        mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (const u of [u0, u1]) for (const v of [v0, v1]) for (const w of [w0, w1]) for (let i = 0; i < 3; i++) {
        const q = A[i * 3] * u + A[i * 3 + 1] * v + A[i * 3 + 2] * w; if (q < mn[i]) mn[i] = q; if (q > mx[i]) mx[i] = q; }
      for (let y = Math.floor(mn[1]); y <= Math.ceil(mx[1]); y++) for (let z = Math.floor(mn[2]); z <= Math.ceil(mx[2]); z++) for (let x = Math.floor(mn[0]); x <= Math.ceil(mx[0]); x++) {
        const u = A[0] * x + A[3] * y + A[6] * z, v = A[1] * x + A[4] * y + A[7] * z, w = A[2] * x + A[5] * y + A[8] * z;
        if (u < u0 - .5 || u > u1 + .5 || v < v0 - .5 || v > v1 + .5 || w < w0 - .5 || w > w1 + .5) continue; const b = fn(u, v, w);
        if (b !== null && b !== undefined) o.poe(cx + x, cy + y, cz + z, b); }
      return (u, v, w) => [cx + Math.round(A[0] * u + A[1] * v + A[2] * w), cy + Math.round(A[3] * u + A[4] * v + A[5] * w),
        cz + Math.round(A[6] * u + A[7] * v + A[8] * w)];
    },
    // tubo curvo por uma lista de pontos [x,y,z]; r = número ou k => raio (k de 0 a 1)
    tubo(o, P, r, id) {
      const n = P.length - 1, f = typeof r === 'function' ? r : () => r, g = i => P[clamp(i, 0, n)]; let ult = '';
      for (let i = 0; i < n; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1],
        c[2] - b[2]) * 1.4 / Math.max(1, Math.min(f(i / n), f((i + 1) / n)) * .7)));
        for (let s = 0; s <= m; s++) {
        const t = s / m, q = [0, 1,
        2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)),
        R = f((i + t) / n), k = q.map(Math.round), kk = k.join() + ',' + R.toFixed(1); if (kk === ult) continue; ult = kk;
        if (R < .8) o.poe(k[0], k[1], k[2], typeof id === 'function' ? id(k[0], k[1], k[2], (i + t) / n) : id); else { const M = Math.ceil(R), R2 = R * R;
        for (let y = -M; y <= M; y++) for (let z = -M; z <= M; z++) for (let x = -M; x <= M; x++) if (x * x + y * y + z * z <= R2) o.poe(k[0] + x, k[1] + y,
        k[2] + z, typeof id === 'function' ? id(k[0] + x, k[1] + y, k[2] + z, (i + t) / n) : id); } } }
    },
    // ilha flutuante: topo quase plano em y, barriga de pedra em gotas. Devolve altura do topo em (x,z) ou null
    ilha(o, cx, y, cz, R, prof, topo, miolo, s = 1, relevo = 1.4) {
      const dentro = (x, z) => { const d = Math.hypot(x, z), b = R * (.78 + .34 * kit.ruido(x + 500, z + 500, Math.max(3, R * .5), s));
        return d <= b ? d / b : -1; }, alto = (x, z) => { const f = dentro(x, z);
        return f < 0 ? null : y + Math.round((kit.ruido(x + 300, z + 300, Math.max(3, R * .45), s + 7) - .5) * 2 * relevo * smooth(.2, .7, f));
        }, M = Math.ceil(R * 1.12), fm = typeof miolo === 'function' ? miolo : () => miolo, ft = typeof topo === 'function' ? topo : () => topo;
      for (let z = -M; z <= M; z++) for (let x = -M; x <= M; x++) { const f = dentro(x, z); if (f < 0) continue;
        const t = alto(x, z), p = Math.max(1, prof * (1 - Math.pow(f, 1.6)) * (.45 + .9 * kit.ruido(x + 90, z + 90, 3.2, s + 3)) + 1.5 * (1 - f));
        for (let q = 0; q <= p; q++) o.poe(cx + x, t - q, cz + z, q === 0 ? ft(x, z, f) : fm(x, t - q, z, q)); } return (x, z) => alto(x - cx, z - cz);
    },
    // ---- natureza ----
    bola(o, cx, cy, cz, r, ry, id, rng, falha = .28) { const R = Math.ceil(r), H = Math.ceil(ry);
      for (let y = -H; y <= H; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = (x * x + z * z) / (r * r) + y * y / (ry * ry);
      if (d <= 1 - rng() * falha) o.se(cx + x, cy + y, cz + z, Array.isArray(id) ? id[rng() * id.length | 0] : id); } },
    arvore(o, x, y, z, tipo, rng, k = 1) {
      const A = { carvalho: ['carvalho', 'folha', 'copa'], betula: ['betula', 'folha_betula', 'copa'], cerejeira: ['cerejeira', 'folha_cerejeira', 'larga',
        'petalas'], rubro: ['cerejeira', 'folha_rubra', 'larga', 'folhas_caidas'], dourado: ['carvalho', 'folha_dourada', 'larga', 'folhas_caidas'],
        pinheiro: ['pinheiro', 'folha_pinho', 'cone'], nevado: ['pinheiro', ['folha_neve', 'folha_neve', 'folha_pinho'], 'cone'],
        lume: ['arvore_lume', 'folha_lume', 'larga'], astral: ['betula', 'folha_astral', 'larga'], palmeira: ['palmeira', 'folha_palmeira', 'palma'],
        umbral: ['tronco_umbral', 'folha_umbral', 'seca'], morta: ['carvalho', null, 'seca'], salgueiro: ['carvalho', 'folha', 'chora'] }[tipo],
        [T_, F, forma, caido] = A;
      if (forma === 'copa') { const h = Math.round((4 + rng() * 2.5) * k); for (let q = 1; q <= h + 1; q++) o.poe(x, y + q, z, T_);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (rng() < .5) o.se(x + a, y + 1, z + b, T_);
        kit.bola(o, x, y + h + 2, z, 3 * k, 2.5 * k, F, rng); for (let i = 0; i < 3; i++) { const a = rng() * 6.28;
        kit.bola(o, x + Math.round(Math.cos(a) * 2 * k), y + h + (rng() * 2 | 0), z + Math.round(Math.sin(a) * 2 * k), 2.3 * k, 1.8 * k, F, rng); } }
      else if (forma === 'larga') { const h = Math.round((4 + rng() * 2) * k), a0 = rng() * 6.28, lx = Math.cos(a0) * k, lz = Math.sin(a0) * k;
        o.linha(x, y + 1, z, x + lx, y + h, z + lz, T_); if (k > 1.2) o.linha(x + 1, y + 1, z, x + lx, y + h - 1, z + lz, T_); const n = 4 + (rng() * 2 | 0);
        for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28 + rng() * .6, d = (2 + rng() * 1.6) * k, X = x + lx + Math.cos(a) * d,
        Z = z + lz + Math.sin(a) * d, Y = y + h + (rng() * 2.2 - .4) * k; o.linha(x + lx, y + h - 1, z + lz, X, Y, Z, T_);
        kit.bola(o, Math.round(X), Math.round(Y + 1), Math.round(Z), 2.5 * k, 1.5 * k, F, rng); }
        kit.bola(o, Math.round(x + lx), y + h + Math.round(2 * k), Math.round(z + lz), 2.7 * k, 1.7 * k, F, rng);
        if (caido) for (let i = 0; i < 14 * k; i++) { const X = x + Math.round((rng() - .5) * 9 * k), Z = z + Math.round((rng() - .5) * 9 * k);
        if (Math.abs(alt(o, X, Z) - y) < 4) kit.planta(o, X, Z, caido); } }
      else if (forma === 'cone') { const h = Math.round((8 + rng() * 5) * k); for (let q = 1; q < h; q++) o.poe(x, y + q, z, T_); let r = 2.9 * k;
        for (let q = 3; q <= h + 1; q++) { const f = (q - 3) / (h - 2), s = (q % 2 ? 1 : .55) * r * (1 - f * .88);
        kit.bola(o, x, y + q, z, Math.max(.8, s), .9, F, rng, .15); } }
      else if (forma === 'chora') { const h = Math.round((5 + rng() * 2) * k); for (let q = 1; q <= h; q++) { o.poe(x, y + q, z, T_);
        if (q < h - 1) o.poe(x + 1, y + q, z, T_); } kit.bola(o, x, y + h + 1, z, 4.6 * k, 2.4 * k, F, rng, .2);
        for (let i = 0; i < 26 * k; i++) { const a = rng() * 6.28, d = (3 + rng() * 1.8) * k, X = Math.round(x + Math.cos(a) * d),
        Z = Math.round(z + Math.sin(a) * d), n = 2 + rng() * 4; for (let q = 0; q < n && y + h - q > y + 2; q++) o.se(X, y + h - q, Z, F); } }
      else if (forma === 'palma') { const h = Math.round((6 + rng() * 4) * k), a = rng() * 6.28, L = 1 + rng() * 2; let px = x, pz = z;
        for (let q = 1; q <= h; q++) { const f = q / h, X = Math.round(x + Math.cos(a) * L * f * f), Z = Math.round(z + Math.sin(a) * L * f * f);
        if (X !== px || Z !== pz) o.poe(px, y + q, pz, T_); o.poe(X, y + q, Z, T_); px = X; pz = Z; } const Y = y + h + 1; o.poe(px, Y, pz, F);
        const n = 6 + (rng() * 2 | 0), g = rng() * 6; for (let i = 0; i < n; i++) { const b = g + i / n * 6.28, m = 4 + rng() * 1.6;
        for (let s = 1; s <= m; s++) o.se(px + Math.cos(b) * s, Y + (s < 1.5 ? 0 : s < 2.6 ? 1 : s < 3.6 ? 0 : s < 4.6 ? -1 : -2), pz + Math.sin(b) * s, F); } }
      else { const h = Math.round((5 + rng() * 4) * k); let px = x, pz = z; for (let q = 1; q <= h; q++) { o.poe(px, y + q, pz, T_);
        if (q > 2 && rng() < .45) { px += rng() * 3 - 1 | 0; pz += rng() * 3 - 1 | 0; o.poe(px, y + q, pz, T_); }
        if (q > h * .4 && rng() < .6) { const a = rng() * 6.28, d = (2 + rng() * 2) * k, X = px + Math.cos(a) * d, Z = pz + Math.sin(a) * d,
        Y = y + q + 1 + rng() * 2; o.linha(px, y + q, pz, X, Y, Z, T_);
        if (F) kit.bola(o, Math.round(X), Math.round(Y), Math.round(Z), 1.7 * k, 1.1 * k, F, rng); } } }
    },
    // cogumelo gigante decorativo
    cogumelo(o, x, y, z, h, r, chapeu, rng, talo = 'talo_rubro') { const a = rng() * 6.28, L = rng() * 1.6;
      for (let q = 0; q <= h; q++) { const f = (q / h) ** 2;
      kit.disco(o, x + Math.round(Math.cos(a) * L * f), y + q, z + Math.round(Math.sin(a) * L * f), r > 4 ? 1.2 : .5, talo); }
      const X = x + Math.round(Math.cos(a) * L), Z = z + Math.round(Math.sin(a) * L); kit.chapeu(o, X, y + h, Z, r, r * .62, chapeu, rng); },
    chapeu(o, cx, y, cz, r, ry, id, rng, pinta = null) { const R = Math.ceil(r), H = Math.ceil(ry);
      for (let q = -1; q <= H; q++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
      const d2 = x * x + z * z, d = Math.sqrt(d2 / (r * r) + Math.max(0, q) ** 2 / (ry * ry)),
      aba = q === -1 ? Math.abs(Math.sqrt(d2) - r + .3) < .75 : d <= 1 && (d > 1 - 1.5 / Math.min(r, ry) || q === 0 && d2 > (r - 2.2) ** 2);
      if (aba) o.poe(cx + x, y + q, cz + z, pinta && q > 0 && h01(x + 50 >> 1, q >> 1, z + 50 >> 1, 9) < .16 ? pinta : id); } },
    pedra(o, x, z, r, ids, rng) { const y = kit.alt(o, x, z); const R = Math.ceil(r);
      for (let q = -1; q <= R; q++) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (Math.hypot(a, q * 1.2, b) < r - rng() * .7) o.poe(x + a,
      y + q, z + b, kit.um(rng, ids)); },
    // poste de luz de cada cultura
    poste(o, x, z, estilo, y = null) {
      y = y ?? kit.alt(o, x, z); const L = (q, id) => o.poe(x, y + q, z, id);
      if (estilo === 'hana') { L(1, 'laje_pedra'); o.poe(x, y + 1, z, 'estatua'); L(2, 'lampiao'); } else if (estilo === 'neve') { L(1, 'cerca');
        L(2, 'cerca'); L(3, 'cerca'); L(4, 'lampiao'); }
      else if (estilo === 'deserto') { L(1, 'arenito_entalhado'); L(2, 'arenito_entalhado'); L(3, 'braseiro');
        } else if (estilo === 'lume') { L(1, 'talo_rubro'); L(2, 'talo_rubro'); L(3, 'chapeu_lume'); }
      else if (estilo === 'pantano') { L(1, 'cerca'); L(2, 'cerca'); L(3, 'cerca'); L(4, 'tabua_escura'); o.poe(x + 1, y + 4, z, 'tabua_escura');
        o.poe(x + 1, y + 3, z, 'lanterna_azul'); }
      else if (estilo === 'canion') { L(1, 'ferro_placa'); L(2, 'grade_ferro'); L(3, 'grade_ferro'); L(4, 'poste_luz'); L(5, 'laje_escura');
        } else { L(1, 'cerca'); L(2, 'cerca'); L(3, 'cerca'); L(4, 'lampiao'); }
    },
  };
  const { um, int, alt } = kit;

  // ============================================================ peças de vila ============================================================
  const vaso = (o, x, y, z, flor) => { o.poe(x, y, z, 'caixote'); o.poe(x, y + 1, z, flor || 'vaso'); };
  // mesa com banquinhos
  const mesa = (o, x, y, z, enfeite = 'vaso') => { o.poe(x, y, z, 'tabua'); o.poe(x, y + 1, z, enfeite); };
  // chaminé com fumaça: do chão até y1
  const chamine = (o, x, y0, y1, z, id) => { o.caixa(x, y0, z, x, y1, z, id); o.poe(x, y1 + 1, z, 'laje_pedra');
    o.marca('luz_fx', x, y1 + 2, z, { tipo: 'vapor' }); };
  function barraca(o, rng, c1, c2, papel, reino) {                // 5×4, balcão virado para -z
    for (const x of [-2, 2]) { o.caixa(x, 1, 2, x, 3, 2, 'cerca'); o.caixa(x, 1, -1, x, 2, -1, 'cerca'); }
    for (let x = -2; x <= 2; x++) { const p = x & 1 ? c1 : c2; o.poe(x, 4, 2, p); o.poe(x, 4, 1, p); o.poe(x, 3, 0, p); o.poe(x, 3, -1, p); }
    for (let x = -1; x <= 1; x++) o.poe(x, 1, -1, x ? 'caixote' : 'tabua'); o.poe(-1, 2, -1, um(rng, ['vaso', 'lanterna_abobora', 'cogumelo']));
      o.poe(1, 2, -1, 'lampiao'); o.poe(2, 1, 1, 'barril'); o.poe(-2, 1, 1, 'caixote'); if (rng() < .6) o.poe(-2, 2, 1, 'caixote');
    o.marca('npc', 0, 1, 0, { papel, reino });
  }
  // plantação w×d com valas d'água, cerca e espantalho
  function horta(o, rng, w, d, cultura, cercaId = 'cerca') {
    for (let z = -d; z <= d; z++) for (let x = -w; x <= w; x++) { const b = Math.abs(x) === w || Math.abs(z) === d, vala = x % 4 === 0 && !b;
      if (b) { if (z === -d && x === 0) o.poe(x, 0, z, 'caminho'); else o.poe(x, 1, z, cercaId); continue; } o.poe(x, -1, z, 'terra');
      o.poe(x, 0, z, vala && cultura !== 'cogumelo_lume' ? 'agua' : cultura === 'cogumelo_lume' ? 'musgo' : 'caminho');
      if (!vala || cultura === 'cogumelo_lume') { if (rng() < .9) o.poe(x, 1, z, typeof cultura === 'string' ? cultura : um(rng, cultura));
      } else o.poe(x, 1, z, 0); }
    const X = 2, Z = 0; o.poe(X, 1, Z, 'cerca'); o.poe(X, 2, Z, 'feno'); o.poe(X + 1, 2, Z, 'cerca'); o.poe(X - 1, 2, Z, 'cerca');
      o.poe(X, 3, Z, 'lanterna_abobora');
  }
  const monteFeno = (o, rng) => { o.poe(0, 1, 0, 'feno'); o.poe(1, 1, 0, 'feno'); o.poe(0, 1, 1, 'feno'); o.poe(1, 1, 1, 'feno');
    o.poe(rng() * 2 | 0, 2, rng() * 2 | 0, 'feno'); };
  const lenha = (o, x, y, z, n, id) => { for (let i = 0; i < n; i++) { o.poe(x + i, y, z, id); if (i < n - 1) o.poe(x + i, y + 1, z, id); } };
  // carroça coberta (lona) virada para x
  function carroca(o, lona, rng) {
    for (const x of [-2, 2]) for (const z of [-2, 2]) { o.poe(x, 1, z, 'barril'); } o.caixa(-3, 2, -1, 3, 2, 1, 'tabua');
      for (const x of [-3, 3]) o.poe(x, 3, 0, 'cerca');
    for (let x = -2; x <= 2; x++) { o.poe(x, 3, -1, x & 1 ? lona : 'pano_branco'); o.poe(x, 3, 1, x & 1 ? lona : 'pano_branco');
      o.poe(x, 4, -1, x & 1 ? lona : 'pano_branco'); o.poe(x, 4, 1, x & 1 ? lona : 'pano_branco'); o.poe(x, 5, 0, x & 1 ? lona : 'pano_branco'); }
      o.poe(-1, 3, 0, 'caixote'); o.poe(0, 3, 0, 'barril'); o.poe(4, 2, 0, 'cerca'); o.poe(5, 1, 0, 'cerca'); o.poe(3, 4, 0, 'lampiao'); }
  // barraca de acampamento em A, aberta para -z. L = meio comprimento
  function tenda(o, pano, listra, L = 2, forro = 'tapete') { for (let z = -L; z <= L; z++) { const p = z & 1 ? listra : pano;
    for (const s of [-1, 1]) { o.poe(3 * s, 1, z, p); o.poe(2 * s, 2, z, p); o.poe(1 * s, 3, z, p); } o.poe(0, 4, z, p);
    for (let x = -2; x <= 2; x++) if (z > -L) o.se(x, 1, z, z === L ? p : Math.abs(x) < 2 && forro ? forro : 0); if (z === L) { o.caixa(-1, 1, z, 1, 2, z, p);
    o.poe(0, 3, z, p); } } o.poe(0, 4, -L - 1, 'laje_escura'); }
  function fogueira(o, x, y, z) { kit.disco(o, x, y, z, 1.6, 'cascalho'); o.poe(x, y + 1, z, 'braseiro'); o.marca('luz_fx', x, y + 2, z, { tipo: 'fogueira' });
    }

  // ============================================================ casas ============================================================
  // Todas olham para -z, chão em y=0. W e D são meias medidas.
  function casaCampos(o, rng, { W, D, sob, telha, asa, tipo }) {
    const H = sob ? 7 : 3, f = sob ? 1 : 0, topo = H + W + 1, pilar = 'carvalho'; kit.lote(o, -W - 2, -D - 3, W + 2, D + 2, topo + 2);
      kit.base(o, -W, -D, W, D, 0, 'cantaria');
    o.oca(-W, 0, -D, W, 3, D, (x, y, z) => y < 2 ? (h01(x, y, z, 4) < .25 ? 'pedra_lisa' : 'cantaria') : 'reboco', 'tabua');
    for (const x of [-W, W]) for (const z of [-D, D]) o.caixa(x, 1, z, x, 3, z, pilar);
      for (const z of [-D, D]) for (const x of [-2, 2]) if (W > 3) o.poe(x, 2, z, 'janela');
      for (const x of [-W, W]) for (const z of [-D + 2, D - 2]) o.poe(x, 2, z, 'janela');
    if (sob) { o.caixa(-W, 4, -D - f, W, 4, D, 'tabua_escura'); o.caixa(-W + 1, 4, -D + 1, W - 1, 4, D - 1, 'tabua');
      o.oca(-W, 5, -D - f, W, H, D, 'enxaimel'); for (const x of [-W, W]) for (const z of [-D - f, D]) o.caixa(x, 5, z, x, H, z, pilar);
      for (const x of [-W + 2, 0, W - 2]) { o.poe(x, 6, -D - f, 'janela'); o.poe(x, 6, D, 'janela'); }
      for (const x of [-W, W]) for (const z of [-1, 2]) o.poe(x, 6, z, 'janela');
      for (let i = 0; i < 4; i++) { o.poe(W - 1, 1 + i, -D + 2 + i, 'escada_madeira_2'); if (i < 3) o.poe(W - 1, 4, -D + 2 + i, 0); }
        o.poe(-W + 1, 5, D - 1, 'cama'); o.poe(-W + 1, 5, D - 2, 'cama'); o.poe(-W + 2, 5, D - 1, 'estante'); o.poe(0, 5, D - 1, 'estante');
        o.poe(-W + 1, 5, -D, 'bau'); o.caixa(-1, 5, 0, 1, 5, 1, 'tapete'); o.poe(W - 1, 5, D - 1, 'lampiao');
        for (const x of [-W + 1, W - 1]) o.poe(x, 3, -D - 1, 'lanterna_papel'); }
    o.telhado(-W, -D - f, W, D, H, telha, 'z', 1, 'enxaimel'); o.poe(0, H + 2, -D - f, 'janela'); if (W > 4) { o.poe(-1, H + 2, -D - f, 'janela');
      o.poe(1, H + 2, -D - f, 'janela'); } o.poe(0, H + 2, D, 'janela');
    // porta com varandinha
    o.limpa(0, 1, -D, 0, 2, -D); for (const x of [-1, 1]) o.caixa(x, 1, -D, x, 3, -D, pilar); o.poe(0, 3, -D, 'tabua_escura'); o.poe(0, 0, -D, 'tabua');
      o.poe(0, 0, -D - 1, 'pedra_lisa'); o.poe(0, 0, -D - 2, 'pedra_lisa');
    if (!sob) { for (const x of [-1, 1]) { o.poe(x, 1, -D - 2, 'cerca'); o.poe(x, 2, -D - 2, 'cerca'); }
      o.telhado(-1, -D - 2, 1, -D - 1, 3, telha, 'z', 1, null); o.poe(0, 4, -D - 2, 'lanterna_papel'); o.poe(0, 5, -D - 2, 'telha_' + telha); }
    // jardineiras e arbustos
    for (const x of [-W + 1, -2, 2, W - 1]) if (rng() < .75) { o.poe(x, 1, -D - 1, 'folha');
      if (rng() < .5) o.poe(x, 2, -D - 1, um(rng, ['flor_vermelha', 'flor_azul', 'flor_amarela'])); }
    // cômodo
    o.poe(-W + 1, 1, D - 1, 'forno'); chamine(o, -W + 1, 2, H + 6, D - 1, 'tijolo'); o.caixa(-1, 1, -1, 1, 1, 0, 'tapete'); mesa(o, 0, 1, 1);
      o.poe(-1, 1, 1, 'laje_madeira'); o.poe(1, 1, 1, 'laje_madeira'); o.poe(0, 1, D - 1, 'estante'); o.poe(1, 1, D - 1, 'estante');
      o.poe(1, 2, D - 1, 'estante'); o.poe(-W + 1, 1, -D + 1, 'barril'); o.poe(-W + 1, 1, 0, 'bancada'); o.poe(-W + 1, 2, 0, 'lampiao');
      if (!sob) { o.poe(W - 1, 1, D - 1, 'cama'); o.poe(W - 1, 1, D - 2, 'cama'); o.poe(0, 4, 0, 'lanterna_papel'); o.poe(0, 5, 0, 'tabua_escura');
      o.linha(-W, 5, 0, W, 5, 0, 'tabua_escura'); }
    if (asa) { const X = W + 1; kit.lote(o, X, -2, X + 5, 3, 7); kit.base(o, X, -1, X + 3, 2, 0, 'cantaria');
      o.oca(X, 0, -1, X + 3, 2, 2, (x, y) => y < 2 ? 'cantaria' : 'reboco', 'tabua'); o.poe(X + 3, 2, 0, 'janela');
      o.telhado(X, -1, X + 3, 2, 2, telha, 'x', 1, 'enxaimel'); for (let q = 1; q < 3; q++) o.poe(W, q, 1, 0), o.poe(X, q, 1, 0); o.poe(X + 2, 1, 1, 'barril');
      o.poe(X + 2, 1, 0, 'caixote'); o.poe(X + 1, 1, 0, 'lampiao'); lenha(o, X, 1, -2, 3, 'carvalho'); }
    else if (rng() < .6) lenha(o, W + 1, 1, -1, 1, 'carvalho');
    npcCasa(o, tipo, D, 'solaria');
  }
  // o que muda conforme o ofício: placa, bancada na frente e quem mora
  function npcCasa(o, tipo, D, reino) {
    if (tipo === 'ferreiro') { o.poe(2, 1, -D - 2, 'bigorna'); o.poe(3, 1, -D - 1, 'forno'); o.poe(3, 2, -D - 1, 'laje_pedra'); o.poe(1, 1, -D - 3, 'barril');
      o.marca('luz_fx', 3, 2, -D - 1, { tipo: 'fagulha' }); o.marca('npc', 2, 1, -D - 3, { papel: 'ferreiro', reino }); }
    else if (tipo === 'alquimista') { o.poe(2, 1, -D - 2, 'caldeirao'); o.poe(-2, 1, -D - 2, 'vaso'); o.marca('luz_fx', 2, 2, -D - 2, { tipo: 'magia' });
      o.marca('npc', 1, 1, -D - 3, { papel: 'alquimista', reino }); }
    else if (tipo === 'guilda') { o.poe(2, 1, -D - 2, 'quadro_missoes'); o.poe(3, 1, -D - 2, 'quadro_missoes'); o.poe(2, 2, -D - 2, 'laje_madeira');
      o.poe(3, 2, -D - 2, 'laje_madeira'); o.marca('npc', 1, 1, -D - 3, { papel: 'guilda', reino }); }
    else o.marca('npc', 0, 1, -D - 2, { papel: tipo || 'aldeao', reino });
  }
  function casaHana(o, rng, { W, D, sob, eixo, tipo, telha = 'preta' }) {
    kit.lote(o, -W - 3, -D - 4, W + 3, D + 3, 14); kit.base(o, -W - 1, -D - 1, W + 1, D + 1, 0, 'cantaria');
      o.caixa(-W - 1, 1, -D - 1, W + 1, 1, D + 1, 'laje_escura'); const T_ = 'tabua_escura';
    o.oca(-W, 1, -D, W, 4, D, (x, y, z) => { const f = Math.abs(z) === D, q = f ? x + W : z + D; if (y === 1 || y === 4) return T_;
      if (q % 3 === 0 || (Math.abs(x) === W && f)) return T_; return f ? 'shoji' : y === 2 ? 'tabua_escura' : (q % 3 === 1 && y === 3 ? 'shoji' : 'reboco');
      }, 'tatame'); o.caixa(-W + 1, 1, -D + 1, W - 1, 1, D - 1, 'tatame');
    o.limpa(-1, 2, -D, 0, 3, -D); o.poe(-1, 1, -D, 'tatame'); o.poe(0, 1, -D, 'tatame'); o.poe(-2, 2, -D, T_); o.poe(-2, 3, -D, T_); o.poe(1, 2, -D, T_);
      o.poe(1, 3, -D, T_); for (const x of [-1, 0]) o.poe(x, 4, -D - 1, 'noren'); o.poe(-1, 0, -D - 2, 'pedra_lisa'); o.poe(0, 0, -D - 2, 'pedra_lisa');
      o.poe(0, 0, -D - 3, 'pedra_lisa');
    if (sob) { kit.quatro(o, -W, -D, W, D, 3, telha, 2, 2);
      o.oca(-W + 1, 5, -D + 1, W - 1, 8, D - 1, (x, y, z) => { const f = Math.abs(z) === D - 1, q = f ? x + W : z + D;
      return y === 5 || y === 8 || (Math.abs(x) === W - 1 && f) ? T_ : q % 2 ? 'shoji' : 'reboco'; }, T_);
      kit.irimoya(o, -W + 1, -D + 1, W - 1, D - 1, 7, telha, eixo, 2, 'reboco');
      for (let i = 0; i < 4; i++) { o.poe(W - 1, 2 + i, -D + 2 + i, 'escada_madeira_2'); if (i < 3) o.poe(W - 1, 5, -D + 2 + i, 0); }
      o.limpa(W - 1, 6, D - 2, W - 1, 7, D - 2); o.poe(-W + 2, 6, D - 2, 'cama'); o.poe(0, 6, D - 2, 'estante'); o.poe(0, 6, -D + 2, 'lampiao'); }
    else kit.irimoya(o, -W, -D, W, D, 3, telha, eixo, 2, 'reboco');
    for (const x of [-W - 1, W + 1]) for (const z of [-D - 1, D + 1]) { o.poe(x, 2, z, 'cerca'); o.poe(x, 3, z, 'cerca'); }
      for (const x of [-3, 2]) { if (Math.abs(x) <= W) o.poe(x, 3, -D - 1, 'lanterna_papel'); }
    o.poe(-1, 2, 0, 'laje_madeira'); o.poe(0, 2, 0, 'laje_madeira'); o.poe(-W + 1, 2, D - 1, 'estante'); o.poe(-W + 2, 2, D - 1, 'vaso');
      o.poe(-W + 1, 2, -D + 1, 'barril'); if (!sob) { o.poe(W - 1, 2, D - 1, 'cama'); o.poe(W - 1, 2, D - 2, 'cama'); } o.poe(0, 4, 0, 'lanterna_papel');
      if (!sob) o.poe(-W + 1, 2, 0, 'lampiao'); o.marca('npc', 0, 1, -D - 3, { papel: tipo || 'aldeao', reino: 'hana' });
    if (tipo === 'ferreiro') { o.poe(3, 1, -D - 3, 'bigorna'); o.poe(4, 1, -D - 2, 'forno'); o.marca('luz_fx', 4, 2, -D - 2, { tipo: 'fagulha' });
      } else if (tipo === 'alquimista') { o.poe(3, 1, -D - 3, 'caldeirao'); o.marca('luz_fx', 3, 2, -D - 3, { tipo: 'magia' }); }
  }
  function casaNeve(o, rng, { W, D, alta, tipo }) {
    const H = alta ? 3 : 2; kit.lote(o, -W - 3, -D - 4, W + 3, D + 3, H + W * 2 + 6); kit.base(o, -W, -D, W, D, 0, 'cantaria');
      o.oca(-W, 0, -D, W, H + 1, D, (x, y, z) => y < 2 ? 'cantaria' : (y & 1 ? 'pinheiro' : 'tabua_escura'), 'tabua_escura');
    for (const x of [-W, W]) for (const z of [-D, D]) o.caixa(x, 1, z, x, H + 1, z, 'pinheiro');
      for (const x of [-W, W]) for (const z of [-D + 2, 0, D - 2]) o.poe(x, 2, z, 'janela');
    kit.telhadoAlto(o, -W, -D, W, D, H + 1, 'neve', 'z', 1, 'tabua'); for (const z of [-D, D]) { o.poe(-1, H + 3, z, 'janela'); o.poe(1, H + 3, z, 'janela');
      o.poe(0, H + 3, z, 'pinheiro'); o.poe(0, H + 5, z, 'janela'); o.linha(-W, H + 2, z, W, H + 2, z, 'pinheiro'); }
    // alpendre com cumeeira cruzada em proa
    const top = H + 1 + (W + 1) * 2; for (const s of [-1, 1]) { o.poe(0, top + 1, s * (D + 1), 'cerca'); o.poe(0, top + 1, s * D, 'laje_escura');
      o.poe(0, top + 2, s * (D + 1), 'laje_escura'); o.poe(0, top - 1, s * (D + 2), 'tabua_escura'); o.poe(0, top - 2, s * (D + 2), 'lanterna_papel'); }
    o.limpa(0, 1, -D, 0, 2, -D); o.poe(0, 0, -D, 'tabua_escura'); for (const x of [-1, 1]) o.caixa(x, 1, -D, x, 3, -D, 'pinheiro');
      o.poe(0, 3, -D, 'pinheiro'); for (const x of [-2, 2]) { o.poe(x, 1, -D - 2, 'cerca'); o.poe(x, 2, -D - 2, 'cerca'); o.poe(x, 3, -D - 2, 'tabua_escura');
      o.poe(x, 3, -D - 1, 'tabua_escura'); } for (let x = -3; x <= 3; x++) { o.poe(x, 4, -D - 2, 'laje_escura'); o.poe(x, 4, -D - 3, 'laje_escura'); }
      o.poe(-1, 3, -D - 2, 'lanterna_papel'); o.poe(1, 3, -D - 2, 'lanterna_papel'); o.poe(-1, 4, -D - 2, 'tabua_escura'); o.poe(1, 4, -D - 2, 'tabua_escura');
    // chaminé grossa de pedra
    const cx = W + 1; kit.base(o, cx, -1, cx, 1, 1, 'cantaria'); o.caixa(cx, 1, -1, cx, 3, 1, 'cantaria'); o.caixa(cx, 4, 0, cx, top - 1, 1, 'cantaria');
      o.caixa(cx, top, 0, cx, top, 1, 'laje_pedra'); o.marca('luz_fx', cx, top + 1, 0, { tipo: 'vapor' }); o.poe(W, 1, 0, 'forno');
      lenha(o, -W - 1, 1, -1, 1, 'pinheiro'); lenha(o, -W - 1, 1, 0, 1, 'pinheiro'); o.poe(-W - 1, 1, 1, 'pinheiro');
    o.caixa(-1, 1, -1, 1, 1, 1, 'tapete'); mesa(o, -W + 1, 1, 0, 'lampiao'); o.poe(-W + 1, 1, D - 1, 'cama'); o.poe(-W + 2, 1, D - 1, 'cama');
      o.poe(W - 1, 1, D - 1, 'estante'); o.poe(W - 1, 2, D - 1, 'estante'); o.poe(-W + 1, 1, -D + 1, 'barril'); o.poe(W - 1, 1, -D + 1, 'caixote');
      o.linha(-W + 1, H + 2, 0, W - 1, H + 2, 0, 'pinheiro'); o.poe(0, H + 1, 0, 'lanterna_papel');
    npcCasa(o, tipo, D + 1, 'nivea'); if (tipo !== 'guilda' && tipo !== 'ferreiro') { o.poe(3, 1, -D - 3, 'neve'); }
  }
  function casaDeserto(o, rng, { W, D, sob, cor, tipo }) {
    const cb = (x, y, z) => h01(x, y, z, 6) < .12 ? 'arenito_entalhado' : 'arenito_liso'; kit.lote(o, -W - 3, -D - 4, W + 3, D + 2, 13);
      kit.base(o, -W, -D, W, D, 0, 'arenito_liso');
      o.oca(-W, 0, -D, W, 4, D, (x, y, z) => y === 4 ? 'arenito_entalhado' : cb(x, y, z), 'arenito_liso', 'arenito_liso');
    for (let x = -W; x <= W; x++) for (let z = -D; z <= D; z++) if (Math.abs(x) === W || Math.abs(z) === D) { if ((x + z) & 1) o.poe(x, 5, z, 'laje_branca');
      else o.poe(x, 5, z, 'arenito_liso'); }
    for (const x of [-W, W]) for (const z of [-D, D]) { o.poe(x, 5, z, 'arenito_entalhado'); o.poe(x, 6, z, 'laje_branca'); }
      for (let x = -W + 1; x < W; x += 2) o.poe(x, 4, -D - 1, 'laje_escura');
      for (const x of [-W, W]) for (const z of [-D + 2, D - 2]) o.poe(x, 2, z, 'janela'); for (const x of [-W + 2, W - 2]) { o.poe(x, 2, -D, 'vitral');
      o.poe(x, 1, -D, 'azulejo_safira'); o.poe(x, 3, -D, 'azulejo_safira'); }
    o.limpa(0, 1, -D, 0, 2, -D); for (const x of [-1, 1]) o.caixa(x, 1, -D, x, 2, -D, 'azulejo_safira');
      for (const x of [-1, 0, 1]) o.poe(x, 3, -D, 'azulejo_safira'); o.poe(0, 4, -D, 'friso_dourado');
    // toldo listrado na frente
    for (let x = -W + 1; x < W; x++) { const p = x & 1 ? cor : 'pano_branco'; if (x === 0 && !sob) { } o.poe(x, 3, -D - 2, p); o.poe(x, 3, -D - 1, p); }
      for (const x of [-W + 1, W - 1]) { o.poe(x, 1, -D - 2, 'cerca'); o.poe(x, 2, -D - 2, 'cerca'); } o.poe(-2, 1, -D - 1, 'vaso');
      o.poe(W - 1, 1, -D - 1, 'vaso');
    // escada por fora até o terraço
    for (let i = 0; i < 4; i++) { kit.base(o, W + 1, -D + 1 + i, W + 1, -D + 1 + i, 1 + i, 'arenito_liso'); o.poe(W + 1, 1 + i, -D + 1 + i, 'escada_pedra_2');
      } if (D > 3) { kit.base(o, W + 1, -D + 5, W + 1, -D + 5, 4, 'arenito_liso'); o.poe(W, 5, -D + 5, 0); o.poe(W + 1, 5, -D + 5, 0); }
    if (sob) { o.oca(-W, 5, 0, 1, 8, D, (x, y, z) => y === 8 ? 'arenito_entalhado' : cb(x, y, z), undefined, 'arenito_liso'); o.limpa(0, 5, 0, 0, 6, 0);
      o.poe(-W + 2, 6, 0, 'vitral'); o.poe(-W, 6, D - 2, 'janela'); o.poe(1, 6, D - 1, 'janela'); const cx = (-W + 1) / 2 | 0, cz = D >> 1;
      kit.cupula(o, cx, 9, cz + 0, Math.min(W - 1, 3.4), (x, y) => y === 0 ? 'friso_dourado' : 'azulejo_safira'); o.poe(cx, 13, cz, 'friso_dourado');
      o.poe(cx, 14, cz, 'laje_branca'); o.poe(-W + 1, 5, D - 1, 'cama'); o.poe(-W + 2, 5, D - 1, 'cama'); o.poe(-1, 5, D - 1, 'lampiao'); }
    else { for (const [x, z] of [[-W + 1, 0], [W - 1, 0], [-W + 1, D - 1], [W - 1, D - 1]]) { o.poe(x, 5, z, 'cerca'); o.poe(x, 6, z, 'cerca'); }
      for (let z = 0; z < D; z++) for (let x = -W + 1; x < W; x++) o.poe(x, 7, z, (x + z) & 1 ? cor : 'pano_branco'); o.poe(0, 5, 1, 'tapete');
      o.poe(1, 5, 1, 'tapete'); o.poe(-1, 5, D - 1, 'laje_madeira'); o.poe(0, 5, D - 1, 'laje_madeira'); o.poe(-W + 1, 5, 1, 'vaso'); }
    o.caixa(-1, 1, 0, 1, 1, 1, 'tapete'); o.poe(-W + 1, 1, D - 1, 'estante'); o.poe(-W + 2, 1, D - 1, 'vaso'); o.poe(W - 1, 1, D - 1, 'cama');
      o.poe(W - 2, 1, D - 1, 'cama'); mesa(o, -W + 1, 1, 0, 'lampiao'); o.poe(W - 1, 1, 0, 'caixote'); o.poe(0, 3, 0, 'lanterna_papel');
      npcCasa(o, tipo, D + 1, 'miragem');
  }
  function casaLume(o, rng, { r, h, chapeu, alta, tipo }) {
    const talo = chapeu === 'chapeu_rubro' ? 'reboco' : 'betula', R = Math.ceil(r); kit.loteDisco(o, 0, 0, r + 4, h + 9);
      kit.baseDisco(o, 0, 0, r, 0, 'musgo'); kit.disco(o, 0, 0, 0, r - 1, 'tabua_clara');
      for (let y = 1; y <= h; y++) kit.disco(o, 0, y, 0, r + (y === 1 ? .7 : 0), (x, q, z, d) => d > r - 1 ? talo : 0);
    kit.chapeu(o, 0, h, 0, r + 3.4, (r + 3) * .72, chapeu, rng, chapeu === 'chapeu_rubro' ? 'reboco' : 'folha_lume');
      kit.disco(o, 0, h, 0, r + 1.2, alta ? 'tabua_clara' : 'talo_rubro', r - 1); o.limpa(0, 1, -R - 1, 0, 2, -R + 1); o.poe(0, 0, -R, 'tabua_clara');
      o.poe(0, 0, -R - 1, 'musgo'); for (const x of [-1, 1]) { o.caixa(x, 1, -R, x, 3, -R, 'arvore_lume'); } o.poe(0, 3, -R, 'arvore_lume');
      o.poe(0, 3, -R - 1, 'lanterna_azul'); o.poe(0, 4, -R - 1, 'folha_lume'); o.poe(0, 4, -R, talo);
    for (const [x, z] of [[R, 0], [-R, 0], [0, R]]) { o.poe(x === 0 ? 0 : Math.sign(x) * Math.round(r - .4), 2, z === 0 ? 0 : Math.round(r - .4), 'janela'); }
      o.poe(-1, 1, R - 2, 'cama'); o.poe(0, 1, R - 2, 'cama'); o.poe(R - 2, 1, 1, 'estante'); o.poe(-R + 2, 1, 0, 'mesa_runas');
      o.poe(R - 2, 1, -1, 'lampiao'); o.poe(0, 1, 0, 'tapete'); if (r > 4) o.poe(-R + 2, 1, 1, 'caldeirao');
    if (alta) { for (let y = 1; y <= h; y++) o.poe(1, y, R - 2, 'escada_mao'); o.poe(1, h, R - 2, 'escada_mao');
      kit.disco(o, 0, h, 0, r - .9, (x, y, z) => x === 1 && z === R - 2 ? 'escada_mao' : 'tabua_clara'); o.poe(-1, h + 1, -1, 'cama');
      o.poe(2, h + 1, 0, 'estante'); o.poe(-2, h + 1, 1, 'lampiao'); }
    for (let i = 0; i < 5; i++) { const a = rng() * 6.28, x = Math.round(Math.cos(a) * (r + 1.5)), z = Math.round(Math.sin(a) * (r + 1.5));
      if (z > -r) o.se(x, 1, z, um(rng, ['cogumelo_lume', 'samambaia', 'cogumelo'])); } o.marca('luz_fx', 0, h + 4, 0, { tipo: 'magia' });
      o.marca('npc', 1, 1, -R - 2, { papel: tipo || 'aldeao', reino: 'sylva' });
  }
  function casaPantano(o, rng, { W, D, y, tipo }) {               // palafita: chão em y, palha até embaixo
    kit.lote(o, -W - 2, -D - 2, W + 2, D + 2, y + 12);
      for (const x of [-W, 0, W]) for (const z of [-D - 1, D]) for (let q = y - 1; q > alt(o, x, z) - 2; q--) o.poe(x, q, z, 'carvalho');
      o.caixa(-W - 1, y, -D - 2, W + 1, y, D + 1, 'tabua_escura');
    o.oca(-W, y, -D, W, y + 3, D, (x, q,
      z) => (x + z + 20) % 3 === 0 || Math.abs(x) === W && Math.abs(z) === D ? 'carvalho' : q === y ? 'tabua_escura' : 'tabua', 'tabua_clara');
      for (const x of [-W, W]) o.poe(x, y + 2, 0, 'janela'); for (const x of [-W + 1, W - 1]) o.poe(x, y + 2, D, 'janela'); o.limpa(0, y + 1, -D, 0, y + 2, -D);
    for (let x = -W - 1; x <= W + 1; x++) if (Math.abs(x) > 1) o.poe(x, y + 1, -D - 2, 'cerca');
      for (const s of [-1, 1]) for (let z = -D - 2; z <= D + 1; z++) if (z < -D + 0 || z > D) o.poe(s * (W + 1), y + 1, z, 'cerca');
      kit.telhadoAlto(o, -W, -D, W, D, y + 3, 'palha', W >= D ? 'x' : 'z', 1, 'tabua_escura');
    for (const x of [-W - 1, W + 1]) { o.poe(x, y + 2, -D - 2, 'cerca'); o.poe(x, y + 3, -D - 2, 'lampiao'); } o.poe(-W + 1, y + 1, D - 1, 'cama');
      o.poe(W - 1, y + 1, D - 1, 'barril'); o.poe(W - 1, y + 1, 0, 'caixote'); o.poe(0, y + 1, 0, 'tapete'); o.poe(-W + 1, y + 1, 0, 'lampiao');
      o.poe(W - 1, y + 1, -D + 1, 'vaso'); o.marca('npc', 1, y + 1, -D - 1, { papel: tipo || 'aldeao', reino: 'sylva' });
    if (tipo === 'alquimista') { o.poe(-W, y + 1, -D - 1, 'caldeirao'); o.marca('luz_fx', -W, y + 2, -D - 1, { tipo: 'magia' }); }
      if (tipo === 'ferreiro') { o.poe(W, y + 1, -D - 1, 'bigorna'); }
  }
  function casaCanion(o, rng, { W, D, sob, tipo }) {              // fachada falsa de velho oeste + encanamento de cobre
    const H = sob ? 7 : 4, fr = um(rng, ['tabua', 'tabua_cerejeira', 'tabua_escura']); kit.lote(o, -W - 3, -D - 5, W + 3, D + 2, H + 8);
      kit.base(o, -W, -D, W, D, 0, 'cantaria');
      o.oca(-W, 0, -D, W, H, D, (x, y, z) => y < 1 ? 'cantaria' : z === -D ? fr : y === 4 && sob ? 'latao_rebite' : 'tijolo', 'tabua', undefined);
    for (const x of [-W, W]) o.caixa(x, 1, -D, x, H + 2, -D, 'latao_rebite'); o.caixa(-W + 1, H + 1, -D, W - 1, H + 1, -D, fr);
      o.caixa(-W + 1, H + 2, -D, W - 1, H + 2, -D, 'cobre'); o.caixa(-W + 2, H + 3, -D, W - 2, H + 3, -D, fr); o.poe(0, H + 2, -D, 'engrenagem');
      o.poe(0, H + 3, -D, 'manometro'); o.caixa(-1, H + 4, -D, 1, H + 4, -D, 'laje_escura'); for (const x of [-W, W]) o.poe(x, H + 3, -D, 'laje_escura');
    o.telhado(-W, -D + 1, W, D, H, 'cobre', 'x', 1, 'tijolo'); for (const x of [-W + 1, W - 1]) { o.poe(x, 2, -D, 'janela');
      if (sob) { o.poe(x, 6, -D, 'janela'); o.poe(0, 6, -D, 'janela'); } } for (const x of [-W, W]) for (const z of [0, 2]) { o.poe(x, 2, z, 'janela');
      if (sob) o.poe(x, 6, z, 'janela'); }
    o.limpa(0, 1, -D, 0, 2, -D); if (sob) { o.caixa(-W + 1, 4, -D + 1, W - 1, 4, D - 1, 'tabua');
      for (let i = 0; i < 4; i++) { o.poe(W - 1, 1 + i, -D + 2 + i, 'escada_madeira_2'); if (i < 3) o.poe(W - 1, 4, -D + 2 + i, 0); }
      o.poe(-W + 1, 5, D - 1, 'cama'); o.poe(-W + 2, 5, D - 1, 'cama'); o.poe(0, 5, D - 1, 'lampiao'); }
    // calçada de madeira coberta
    for (let x = -W; x <= W; x++) { o.poe(x, 0, -D - 1, 'tabua'); o.poe(x, 0, -D - 2, 'tabua');
      for (let q = 1; q > 0; q--) if (alt(o, x, -D - 2) < 0) kit.base(o, x, -D - 2, x, -D - 1, 0, 'tabua'); o.poe(x, 4, -D - 1, 'laje_escura');
      o.poe(x, 3, -D - 2, 'telha_cobre_2'); } for (const x of [-W, W]) { o.poe(x, 1, -D - 2, 'grade_ferro'); o.poe(x, 2, -D - 2, 'grade_ferro'); }
      o.poe(-W + 1, 1, -D - 1, 'barril'); o.poe(-W + 1, 3, -D - 1, 'lanterna_papel'); o.poe(W - 1, 3, -D - 1, 'lanterna_papel');
    // caldeira nos fundos com cano subindo
    const cx = W + 1; kit.base(o, cx, 1, cx, 3, 0, 'cantaria'); o.poe(cx, 1, 1, 'caldeira'); o.poe(cx, 1, 2, 'cano'); o.poe(cx, 1, 3, 'caldeira');
      for (let q = 2; q <= H + 4; q++) o.poe(cx, q, 1, 'cano'); o.marca('luz_fx', cx, H + 5, 1, { tipo: 'vapor' }); o.poe(cx, 2, 3, 'laje_escura');
      o.poe(-W + 1, 1, D - 1, 'forno'); o.poe(0, 1, D - 1, 'estante'); o.poe(1, 1, D - 1, 'manometro'); mesa(o, -W + 1, 1, 0, 'lampiao');
      if (!sob) { o.poe(W - 1, 1, D - 1, 'cama'); } o.poe(W - 2, 1, D - 1, 'caixote'); o.poe(0, 1, 0, 'tapete'); npcCasa(o, tipo, D + 2, 'forja');
  }

  // ============================================================ traçado das vilas ============================================================
  // E = { casas:[(tipo)=>({W,D,faz})], marco:{W,D,faz}, centro(o,rng), piso, rua, poste, arvores, flores, reino, extras:[{W,D,faz}], rPraca }
  function vila(o, ctx, E) {
    const { rng } = ctx, oc = [], R = E.R || 38, P = E.rPraca || 8, giro = E.fixo ? 0 : int(rng, 0, 3), n = int(rng, E.min || 7, E.max || 12);
    o.em(0, 0, 0, giro, () => {
      const cabe = (x0, z0, x1, z1) => !oc.some(q => x0 <= q[2] && x1 >= q[0] && z0 <= q[3] && z1 >= q[1]),
        curva = z => Math.round(Math.sin(z * .09 + E.fase0) * 2.2 * Math.min(1, Math.max(0, Math.abs(z) - P) / 8)); E.fase0 = rng() * 6;
      // achata e reserva a praça e a rua principal
      kit.loteDisco(o, 0, 0, P + 1, 5); kit.baseDisco(o, 0, 0, P + .4, 0, E.piso); E.centro(o, rng, P); oc.push([-P, -P, P, P]); oc.push([-3, -R, 3, R]);
        const poe = (q, x, z, rot, fn) => { const s = rot & 1, hw = s ? q.D : q.W, hd = s ? q.W : q.D; oc.push([x - hw, z - hd, x + hw, z + hd]);
        const y = clamp(alt(o, x, z), -4, 4); o.em(x, y, z, rot, () => q.faz(o, rng, fn)); return y; };
      const acha = (q, livre) => { let best = null; for (let t = 0; t < 90; t++) { const a = rng() * 6.283, d = P + q.D + rng() * (R - P - q.D * 2),
        x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d),
        rot = Math.abs(z) > P + 2 && Math.abs(x) < 18 || Math.abs(x) > Math.abs(z) ? (x < 0 ? 1 : 3) : (z < 0 ? 2 : 0), s = rot & 1, hw = s ? q.D : q.W,
        hd = s ? q.W : q.D; if (Math.hypot(Math.abs(x) + hw, Math.abs(z) + hd) > R + 4 || Math.max(Math.abs(x) + hw, Math.abs(z) + hd) > R || !cabe(x - hw - 1,
        z - hd - 1, x + hw + 1, z + hd + 1)) continue; const nota = d + rng() * 7 + (livre ? -d * 1.6 : 0);
        if (!best || nota < best[0]) best = [nota, x, z, rot]; } return best; };
      const portas = [], ruas = [];
      if (E.marco) { const q = E.marco, x = -(P + q.D + 1); poe(q, x, 0, 1); }
      const oficios = ['ferreiro', 'alquimista', 'guilda', 'mercador'];
        for (let i = 0; i < n; i++) { const q = E.casas[i % E.casas.length](i < 4 ? oficios[i] : rng() < .25 ? 'crianca' : 'aldeao', rng), b = acha(q);
        if (!b) continue; const [, x, z, rot] = b; poe(q, x, z, rot); portas.push([x, z, rot, q.D]); }
      for (const q of E.extras(rng)) { const b = acha(q, q.longe); if (b) poe(q, b[1], b[2], b[3]); }
      // ruas
      const eixo = []; for (let z = -R - 2; z <= R + 2; z += 3) eixo.push([curva(z), z]); const f = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        kit.trilha(o, eixo, 3.6, E.rua, rng); for (const [x, z, rot, D] of portas) { const px = x + f[rot][0] * (D - 1), pz = z + f[rot][1] * (D - 1),
        alvo = rot & 1 ? [curva(pz), pz] : [px * .35, pz * .35]; kit.trilha(o, [[px, pz], alvo], 1.6, E.rua, rng, .5); }
      // postes, árvores, flores
      for (let z = -R + 4; z <= R - 4; z += 9) if (Math.abs(z) > P) { const x = curva(z) + (z / 9 & 1 ? 3 : -3);
        if (o.pega(x, alt(o, x, z) + 1, z) <= 0) kit.poste(o, x, z, E.poste); }
      let t = 0; for (let i = 0; i < 70 && t < E.nArv; i++) { const a = rng() * 6.28, d = P + 4 + rng() * (R - P - 2), x = Math.round(Math.cos(a) * d),
        z = Math.round(Math.sin(a) * d); if (!cabe(x - 2, z - 2, x + 2, z + 2)) continue; oc.push([x - 2, z - 2, x + 2, z + 2]);
        E.arvore(o, x, alt(o, x, z), z, rng); t++; }
      kit.espalha(o, rng, P + 1, R, E.nFlor || 160, E.flores, x => Math.abs(x) > 4); const ro = [[P, P], [-P, P], [-P, -P], [P, -P]];
        kit.ronda(o, P, 1, -P, ro, E.reino); kit.ronda(o, 2, alt(o, 2, -R + 3) + 1, -R + 3, null, E.reino);
        kit.ronda(o, -2, alt(o, -2, R - 3) + 1, R - 3, null, E.reino); o.marca('npc', 3, 1, P - 2, { papel: 'crianca', reino: E.reino });
        o.marca('npc', 4, 1, P - 3, { papel: 'crianca', reino: E.reino }); if (E.fim) E.fim(o, rng, { cabe, R, P, curva });
    });
  }
  const nasceVila = (biomas) => ({ dims: ['auren'], biomas, grade: 420, chance: .75, plano: 36 });

  // ---- 1. Campos: enxaimel, capela de telhado azul ----
  function capela(o, rng) {
    kit.lote(o, -6, -9, 6, 9, 24); kit.base(o, -4, -7, 4, 7, 0, 'cantaria');
      o.oca(-4, 0, -7, 4, 6, 7, (x, y,
      z) => y === 1 ? 'cantaria' : Math.abs(x) === 4 && z % 3 === 0 && y > 1 && y < 5 && Math.abs(z) < 7 ? 'vitral' : 'tijolo_branco', 'piso_xadrez');
      o.telhado(-4, -7, 4, 7, 6, 'azul', 'z', 1, 'tijolo_branco');
      for (const x of [-5, 5]) for (const z of [-5, -1, 3, 7]) { kit.base(o, x, z - 0, x, z, 1, 'cantaria'); o.caixa(x, 1, z, x, 3, z, 'pedra_lisa');
      o.poe(x, 4, z, x < 0 ? 'escada_pedra_0' : 'escada_pedra_1'); }
    // torre do sino sobre a entrada
    kit.base(o, -2, -9, 2, -6, 0, 'cantaria');
      o.oca(-2, 0, -10, 2, 14, -6, (x, y, z) => y < 2 ? 'cantaria' : Math.abs(x) === 2 && Math.abs(z + 8) === 2 ? 'pedra_lisa' : 'tijolo_branco', 'pedra_lisa',
      'pedra_lisa'); o.limpa(-1, 1, -10, 1, 3, -10); o.poe(-1, 3, -10, 'pedra_lisa'); o.poe(1, 3, -10, 'pedra_lisa'); o.limpa(-1, 1, -7, 1, 3, -6);
      for (const [x, z] of [[0, -10], [-2, -8], [2, -8], [0, -6]]) { o.limpa(x - (z === -8 ? 0 : 1), 11, z - (z === -8 ? 1 : 0), x + (z === -8 ? 0 : 1), 13,
      z + (z === -8 ? 1 : 0)); } o.caixa(-3, 10, -11, 3, 10, -5, 'laje_pedra'); o.caixa(-2, 10, -10, 2, 10, -6, 'pedra_lisa'); o.poe(0, 13, -8, 'bloco_ouro');
      o.poe(0, 12, -8, 'bloco_ouro'); kit.telhadoAlto(o, -2, -10, 2, -6, 14, 'azul', 'z', 1, 'tijolo_branco');
      for (let i = 0; i < 3; i++) o.poe(0, 21 + i, -8, 'friso_dourado'); o.poe(0, 17, -10, 'vitral'); o.poe(0, 17, -6, 'vitral');
      for (const s of [-1, 1]) o.poe(s, 22, -8, 'laje_branca'); o.poe(0, 6, -10, 'vitral'); o.poe(0, 7, -10, 'vitral'); o.poe(0, 8, -10, 'friso_dourado');
    for (let z = -4; z <= 3; z += 2) for (const x of [-3, -2, 2, 3]) o.poe(x, 1, z, 'laje_madeira'); o.caixa(0, 1, -6, 0, 1, 4, 'tapete');
      o.caixa(-3, 1, 5, 3, 1, 6, 'laje_branca'); o.poe(0, 1, 6, 'altar'); for (const x of [-2, 2]) { o.poe(x, 1, 6, 'coluna'); o.poe(x, 2, 6, 'lampiao'); }
      o.caixa(-1, 3, 7, 1, 5, 7, 'vitral'); o.poe(0, 8, 0, 'lanterna_papel'); o.poe(0, 9, 0, 'tabua_escura'); o.linha(-3, 9, 0, 3, 9, 0, 'tabua_escura');
      o.marca('npc', 1, 1, 4, { papel: 'curandeiro', reino: 'solaria' }); o.marca('npc', -2, 1, -11, { papel: 'sabio', reino: 'solaria' });
      o.poe(-3, 3, -10, 'estandarte_solaria'); o.poe(3, 3, -10, 'estandarte_solaria');
  }
  function poco(o) { kit.disco(o, 0, 0, 0, 3.4, 'pedra_lisa');
    for (let y = -4; y <= 0; y++) o.caixa(-1, y, -1, 1, y, 1, y < 0 && y > -4 ? 'agua' : 'cantaria'); o.caixa(-1, 0, -1, 1, 0, 1, 'agua');
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 2 && Math.abs(x) + Math.abs(z) < 4) {
    o.poe(x, 1, z, 'cantaria'); o.poe(x, 0, z, 'cantaria'); } for (const x of [-2, 2]) { o.caixa(x, 1, 0, x, 4, 0, 'carvalho'); }
    o.telhado(-2, -1, 2, 1, 5, 'azul', 'x', 1, 'tabua'); o.poe(0, 4, 0, 'corrente'); o.poe(0, 3, 0, 'corrente'); o.poe(0, 5, 0, 'tabua_escura');
    o.linha(-2, 5, 0, 2, 5, 0, 'tabua_escura'); o.poe(0, 2, 0, 'barril'); }
  const casasCampos = [
    (tipo, rng) => ({ W: 7, D: 8, faz: o => casaCampos(o, rng, { W: 4, D: 5, sob: true, telha: um(rng, ['azul', 'azul', 'vermelha']), tipo }) }),
    (tipo, rng) => ({ W: 9, D: 7, faz: o => casaCampos(o, rng, { W: 4, D: 4, telha: um(rng, ['azul', 'palha', 'vermelha']), asa: true, tipo }) }),
    (tipo, rng) => ({ W: 6, D: 7, faz: o => casaCampos(o, rng, { W: 4, D: 4, telha: um(rng, ['palha', 'azul', 'vermelha']), tipo }) }),
    (tipo, rng) => ({ W: 8, D: 8, faz: o => casaCampos(o, rng, { W: 5, D: 5, sob: true, telha: um(rng, ['azul', 'vermelha']), tipo }) })];
  Reg.obra.vila_campos = { r: 46, nasce: nasceVila(['campos', 'costa']), faz(o, ctx) {
    vila(o, ctx, { min: 7, max: 11, piso: (x, y, z) => h01(x + o.x, y, z + o.z, 3) < .2 ? 'pedra_lisa' : 'calcamento', rua: ['caminho', 'caminho', 'caminho',
      'cascalho'], poste: 'campos', reino: 'solaria', nArv: 9, casas: casasCampos, marco: { W: 7, D: 12, faz: capela }, centro(o, rng, P) { poco(o);
      for (const [x, z, r] of [[5, 5, 0], [-5, 5, 0]]) { o.poe(x, 1, z, 'laje_madeira'); o.poe(x + (x > 0 ? -1 : 1), 1, z, 'laje_madeira'); }
      for (const [x, z] of [[6, 0], [0, 6], [4, -5]]) kit.poste(o, x, z, 'campos', 0); o.marca('npc', 3, 1, 3, { papel: 'aldeao', reino: 'solaria' }); },
      flores: ['relva_alta', 'relva_alta', 'flor_azul', 'flor_amarela', 'flor_branca', 'flor_vermelha'], arvore: (o, x, y, z, rng) => kit.arvore(o, x, y, z,
        rng() < .7 ? 'carvalho' : 'betula', rng, .9 + rng() * .4),
      extras: rng => [{ W: 4, D: 4, faz: o => barraca(o, rng, 'pano_vermelho', 'pano_branco', 'mercador', 'solaria') }, { W: 4, D: 4,
        faz: o => barraca(o, rng, 'pano_azul', 'pano_dourado', 'mercador', 'solaria') }, { W: 8, D: 6, longe: 1, faz: o => horta(o, rng, 7, 5, 'trigo') },
        { W: 7, D: 5, longe: 1, faz: o => horta(o, rng, 6, 4, ['trigo', 'flor_amarela']) }, { W: 2, D: 2, faz: o => monteFeno(o, rng) }, { W: 7, D: 7,
        longe: 1, faz: o => moinho(o, rng, 12) }], fim(o, rng, { R }) { for (const s of [-1, 1]) { const z = s * (R - 1), y = alt(o, 0, z);
        for (const x of [-3, 3]) { o.caixa(x, y + 1, z, x, y + 5, z, 'carvalho'); o.poe(x, y + 1, z, 'cantaria');
        o.poe(x, y + 3, z - s * 1, 'estandarte_solaria'); } o.telhado(-3, z - 0, 3, z, y + 6, 'azul', 'x', 1, null); } kit.bau(o, 6, 1, 6, 'comum'); } }); } };
  // moinho de torre branca com quatro pás inclinadas. H = altura do cubo
  function moinho(o, rng, H = 14, telha = 'azul') {
    kit.loteDisco(o, 0, 0, 8, H + 12); kit.baseDisco(o, 0, 0, 5, 0, 'cantaria'); const raio = y => 4.6 - y / H * 1.3;
      for (let y = 1; y <= H; y++) { const r = raio(y); kit.disco(o, 0, y, 0, r, (x, q, z, d) => d > r - 1.1 ? (y < 4 ? 'cantaria' : 'reboco') : 0); }
      kit.disco(o, 0, 0, 0, 3.4, 'tabua'); kit.disco(o, 0, 5, 0, 3.2, (x, y, z) => x === 2 && z === 0 ? 0 : 'tabua');
      for (let y = 1; y < 6; y++) { o.poe(2, y, 0, 'escada_mao'); o.poe(3, y, 0, 'cantaria'); }
    kit.disco(o, 0, H + 1, 0, 4.6, 'tabua_escura'); kit.cone(o, 0, H + 2, 0, 4.8, 6, telha); o.poe(0, H + 9, 0, 'friso_dourado'); o.limpa(0, 1, -5, 0, 2, -3);
      for (const x of [-1, 1]) o.caixa(x, 1, -4, x, 3, -4, 'carvalho'); o.poe(0, 3, -4, 'tabua_escura');
      for (const [x, y, z] of [[0, 7, -4], [4, 3, 0], [-4, 3, 0], [-3, 8, 0], [0, 8, 4]]) o.poe(x, y, z, 'janela'); o.poe(-2, 1, 1, 'feno');
      o.poe(-1, 1, 2, 'barril'); o.poe(1, 1, 2, 'caixote'); o.poe(0, 1, 2, 'lampiao'); o.poe(-2, 1, 0, 'caixote');
    const hy = H - 1, hz = -5; o.caixa(0, hy, -4, 0, hy, hz, 'tabua_escura'); const a0 = .3 + rng() * .5;
      for (let p = 0; p < 4; p++) { const a = a0 + p * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      for (let k = 1; k <= 8.4; k += .5) { const x = c * k, y = s * k; o.poe(x, hy + y, hz - 1, 'tabua_escura');
      if (k > 2) for (const w of [1, 2]) { const X = Math.round(x - s * w), Y = Math.round(hy + y + c * w);
      if (o.pega(X, Y, hz - 1) <= 0) o.poe(X, Y, hz - 1, 'helice'); } } } o.poe(0, hy, hz - 1, 'friso_dourado');
      o.marca('npc', 1, 1, -6, { papel: 'aldeao', reino: 'solaria' });
  }

  // ---- 2. Hanamori: casas de papel, pagode, torii e jardim ----
  function pagode(o, rng, andares = 3) {
    const R = 5; kit.lote(o, -R - 3, -R - 4, R + 3, R + 3, 30); kit.base(o, -R - 1, -R - 1, R + 1, R + 1, 0, 'cantaria');
      o.caixa(-R - 1, 1, -R - 1, R + 1, 1, R + 1, 'laje_pedra'); let y = 1; for (let i = 0; i < andares; i++) { const r = R - 1 - i;
      o.oca(-r, y, -r, r, y + 4, r, (x, q, z) => { const c = Math.abs(x) === r && Math.abs(z) === r, m = (Math.abs(x) === r ? z : x) + r;
      return c || m % 3 === 0 && i < 2 ? 'laca' : q === y || q === y + 4 ? 'tabua_escura' : 'shoji'; }, 'tabua_escura');
      if (i) { for (let x = -r - 1; x <= r + 1; x++) for (const z of [-r - 1, r + 1]) o.poe(x, y + 1, z, 'cerca');
      for (let z = -r; z <= r; z++) for (const x of [-r - 1, r + 1]) o.poe(x, y + 1, z, 'cerca'); }
      const Y = kit.quatro(o, -r, -r, r, r, y + 3, 'preta', 2, i < andares - 1 ? 2 : 0); for (const x of [-r - 2, r + 2]) for (const z of [-r - 2, r + 2]) {
      o.poe(x, y + 2, z, 'lanterna_papel'); } y = Y;
      if (i < andares - 1) o.caixa(-r + 0, Y, -r + 0, r, Y, r, 'telha_preta'); }
    for (let q = 0; q < 4; q++) o.poe(0, y + q, 0, q === 3 ? 'luz_cristal' : 'friso_dourado'); o.limpa(-1, 2, -R + 1, 1, 3, -R + 1);
      o.poe(-1, 1, -R + 1, 'tabua_escura'); o.poe(0, 1, -R + 1, 'tabua_escura'); o.poe(1, 1, -R + 1, 'tabua_escura');
      o.caixa(-1, 0, -R - 3, 1, 0, -R - 2, 'pedra_lisa'); o.poe(0, 2, 2, 'altar'); for (const x of [-2, 2]) o.poe(x, 2, 2, 'lampiao');
      o.caixa(0, 2, -2, 0, 2, 1, 'tapete'); kit.bau(o, 2, 2, 3, 'raro'); o.marca('npc', -1, 2, 0, { papel: 'monge', reino: 'hana' });
  }
  const casasHana = [
    (tipo, rng) => ({ W: 8, D: 7, faz: o => casaHana(o, rng, { W: 5, D: 4, eixo: 'x', tipo }) }), (tipo, rng) => ({ W: 7, D: 8,
      faz: o => casaHana(o, rng, { W: 4, D: 5, eixo: 'z', tipo }) }),
    (tipo, rng) => ({ W: 8, D: 8, faz: o => casaHana(o, rng, { W: 5, D: 5, sob: true, eixo: um(rng, ['x', 'z']), tipo }) }), (tipo, rng) => ({ W: 7, D: 7,
      faz: o => casaHana(o, rng, { W: 4, D: 4, eixo: 'x', tipo }) })];
  Reg.obra.vila_hana = { r: 46, nasce: nasceVila(['cerejeiras', 'outono']), faz(o, ctx) {
    const bio = ctx.lugar && ctx.lugar.bioma || (typeof ctx.gen.col === 'function' ? (BIOMAS[ctx.gen.col(ctx.x, ctx.z, ctx.gen.newCol()).d] || {}).key : ''),
      arv = bio === 'outono' ? ['rubro', 'dourado'] : ['cerejeira', 'cerejeira', 'cerejeira', 'rubro'];
    vila(o, ctx, { min: 6, max: 10, piso: (x, y, z) => h01(x, y, z, 2) < .3 ? 'calcamento' : 'cascalho', rua: ['cascalho', 'cascalho', 'calcamento'],
      poste: 'hana', reino: 'hana', nArv: 14, casas: casasHana, marco: { W: 8, D: 9, faz: (o, rng) => pagode(o, rng, 3) },
      centro(o, rng, P) { for (let z = -4; z <= 5; z++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x * .8 + Math.sin(z) * .3, z);
        if (d < 4.2) { o.poe(x, -2, z, 'argila'); o.poe(x, -1, z, 'agua'); o.poe(x, 0, z, 'agua'); if (rng() < .1) o.poe(x, 1, z, 'ninfeia');
        } else if (d < 5.1) { o.poe(x, 0, z, 'pedra_lisa'); if (rng() < .22) o.poe(x, 1, z, 'rocha_musgo'); } }
        for (let x = -6; x <= 6; x++) { const s = Math.abs(x), y = s > 5 ? 1 : s > 3 ? 1 : 2;
        for (const z of [0, 1]) { o.poe(x, y, z, s === 6 ? 'laje_madeira' : s === 5 ? 'laca' : s === 4 ? 'laje_madeira' : 'laje_madeira');
        if (s === 5) o.poe(x, 1, z, 'tabua_cerejeira'); if (s === 4) { o.poe(x, 1, z, 'tabua_cerejeira'); o.poe(x, 2, z, 'laje_madeira'); }
        if (s < 4) { o.poe(x, 1, z, 0); o.poe(x, 2, z, 'tabua_cerejeira'); } } if (s < 5) for (const z of [-1, 2]) { o.poe(x, s === 4 ? 2 : 3, z, 'cerca');
        o.poe(x, s === 4 ? 1 : 2, z, 'laca'); } } kit.arvore(o, 5, 0, -5, 'cerejeira', rng, 1.1);
        for (const [x, z] of [[-6, 4], [6, 4], [-5, -5]]) kit.poste(o, x, z, 'hana', 0); o.marca('luz_fx', 4, 6, -4, { tipo: 'petala' }); },
      flores: ['relva_alta', 'petalas', 'petalas', 'flor_branca', 'lavanda', 'flor_rubra'], arvore: (o, x, y, z, rng) => kit.arvore(o, x, y, z, um(rng, arv),
        rng, .85 + rng() * .5),
      extras: rng => [{ W: 4, D: 4, faz: o => barraca(o, rng, 'pano_vermelho', 'pano_branco', 'mercador', 'hana') }, { W: 8, D: 6, longe: 1, faz(o) {
        for (let z = -5; z <= 5; z++) for (let x = -7; x <= 7; x++) { const b = Math.abs(x) === 7 || Math.abs(z) === 5 || x === 0; o.poe(x, -1, z, 'argila');
        o.poe(x, 0, z, b ? 'terra' : 'agua'); if (!b && rng() < .8) o.poe(x, 1, z, 'junco'); } }
        }, { W: 4, D: 4, longe: 1, faz(o) { for (let i = 0; i < 34; i++) { const x = int(rng, -4, 4), z = int(rng, -4, 4), h = int(rng, 6, 11);
        for (let q = 1; q <= h; q++) o.poe(x, q, z, 'bambu'); if (rng() < .6) o.se(x + 1, h, z, 'folha_betula'); o.poe(x, h + 1, z, 'folha_betula'); } } }],
      fim(o, rng, { R }) { for (const s of [-1, 1]) { const z = s * (R - 2); kit.torii(o, 0, alt(o, 0, z), z, 3, 7); } kit.bau(o, -6, 1, 6, 'comum'); } }); } };

  // ---- 3. Neve: troncos, telhado íngreme e salão com fogueira ----
  function salaoNeve(o, rng) {
    const W = 5, D = 9; kit.lote(o, -W - 3, -D - 4, W + 3, D + 3, 24); kit.base(o, -W, -D, W, D, 0, 'cantaria');
      o.oca(-W, 0, -D, W, 4, D, (x, y,
      z) => y < 2 ? 'cantaria' : z % 3 === 0 || Math.abs(x) === W && Math.abs(z) === D ? 'pinheiro' : y === 3 && Math.abs(x) === W ? 'janela' : 'tabua_escura',
      'tabua'); kit.telhadoAlto(o, -W, -D, W, D, 4, 'neve', 'z', 1, 'tabua'); const top = 4 + (W + 1) * 2;
    for (const z of [-D - 1, D + 1]) { const s = Math.sign(z); for (let i = 0; i < 4; i++) { o.poe(0, top + 1 + i, z + s * (i > 1 ? 1 : 0), 'laca'); }
      o.poe(0, top + 4, z + s * 2, 'laca'); o.poe(0, top + 5, z + s * 1, 'friso_dourado'); } for (const z of [-D, D]) { o.linha(-W, 5, z, W, 5, z, 'pinheiro');
      o.caixa(-1, 7, z, 1, 8, z, 'vitral'); o.caixa(0, 5, z, 0, 12, z, 'pinheiro'); o.poe(0, 9, z, 'estatua'); }
    o.limpa(-1, 1, -D, 1, 3, -D); for (const x of [-2, 2]) { o.caixa(x, 1, -D - 2, x, 3, -D - 2, 'pinheiro'); o.poe(x, 1, -D - 3, 'braseiro');
      o.caixa(x, 1, -D, x, 4, -D, 'pinheiro'); } o.caixa(-3, 4, -D - 3, 3, 4, -D - 1, 'telha_neve'); o.caixa(-2, 5, -D - 3, 2, 5, -D - 1, 'laje_branca');
      for (const x of [-3, 3]) o.poe(x, 3, -D - 1, 'estandarte_nivea'); for (const x of [-1, 1]) o.poe(x, 3, -D - 2, 'lanterna_papel');
      for (let z = -D + 3; z < D - 3; z += 5) { o.linha(-W + 1, 6, z, W - 1, 6, z, 'pinheiro'); o.poe(0, 5, z, 'lanterna_papel'); }
    o.caixa(0, 1, -D + 1, 0, 1, D - 4, 'tapete'); fogueira(o, 0, 0, 0); for (const x of [-3, 3]) for (let z = -5; z <= 4; z++) if (z % 5) {
      o.poe(x, 1, z, 'tabua'); if (rng() < .4) o.poe(x, 2, z, um(rng, ['vaso', 'lampiao'])); o.poe(x + Math.sign(x), 1, z, 'laje_escura'); }
      o.caixa(-2, 1, D - 3, 2, 1, D - 1, 'laje_escura'); o.poe(0, 1, D - 2, 'tabua_escura'); o.poe(0, 2, D - 1, 'tabua_escura');
      o.poe(0, 1, D - 1, 'tabua_escura'); o.poe(0, 2, D - 2, 'laje_escura'); kit.bau(o, 3, 1, D - 1, 'raro'); o.poe(-3, 1, D - 1, 'barril');
      o.marca('npc', 1, 1, D - 4, { papel: 'nobre', reino: 'nivea' }); o.marca('npc', -2, 1, 5, { papel: 'estalajadeiro', reino: 'nivea' });
  }
  const casasNeve = [(tipo, rng) => ({ W: 6, D: 8, faz: o => casaNeve(o, rng, { W: 3, D: 4, tipo }) }), (tipo, rng) => ({ W: 7, D: 9,
    faz: o => casaNeve(o, rng, { W: 4, D: 5, alta: true, tipo }) }), (tipo, rng) => ({ W: 7, D: 8, faz: o => casaNeve(o, rng, { W: 4, D: 4, tipo }) })];
  Reg.obra.vila_neve = { r: 46, nasce: nasceVila(['boreal', 'geleiras']), faz(o, ctx) {
    vila(o, ctx, { min: 6, max: 10, piso: (x, y, z) => h01(x, y, z, 2) < .35 ? 'neve' : 'cantaria', rua: ['cascalho', 'cascalho', 'neve', 'calcamento'],
      poste: 'neve', reino: 'nivea', nArv: 14, casas: casasNeve, marco: { W: 8, D: 12, faz: salaoNeve },
      centro(o, rng, P) { fogueira(o, 0, 0, 0); kit.disco(o, 0, 1, 0, 2.4, 'laje_pedra', 1.6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28;
        if (i % 2) { const x = Math.round(Math.cos(a) * 4.4), z = Math.round(Math.sin(a) * 4.4); o.poe(x, 1, z, 'pinheiro');
        o.poe(x + (Math.abs(x) > 2 ? 0 : 1), 1, z, 'pinheiro'); } } for (const [x, z] of [[6, 4], [-6, 5], [5, -6]]) kit.poste(o, x, z, 'neve', 0);
        o.poe(6, 1, -2, 'ponta_azul'); o.caixa(-6, 1, -5, -5, 1, -4, 'caixote'); },
      flores: ['relva_alta', 'neve', 'flor_branca', 'flor_azul'], arvore: (o, x, y, z, rng) => kit.arvore(o, x, y, z, rng() < .75 ? 'nevado' : 'pinheiro', rng,
        .8 + rng() * .4),
      extras: rng => [{ W: 4, D: 4, faz: o => barraca(o, rng, 'pano_azul', 'pano_branco', 'mercador', 'nivea') }, { W: 4, D: 4, faz(o) {
        lenha(o, -2, 1, 0, 4, 'pinheiro'); lenha(o, -2, 1, 1, 4, 'pinheiro'); lenha(o, -1, 2, 0, 3, 'pinheiro'); o.poe(3, 1, 0, 'bigorna'); }
        }, { W: 6, D: 5, longe: 1, faz(o) { for (let z = -4; z <= 4; z++) for (let x = -5; x <= 5; x++) { if (Math.hypot(x, z * 1.2) < 5) {
        o.poe(x, -1, z, 'gelo_azul'); o.poe(x, 0, z, 'gelo'); } } o.poe(0, 0, 0, 'agua'); o.poe(1, 1, 1, 'barril'); o.poe(-1, 1, 1, 'laje_madeira'); } }],
      fim(o) { kit.bau(o, 6, 1, 6, 'comum'); } }); } };

  // ---- 4. Deserto: cubos de arenito, cúpula azul e oásis ----
  function banhos(o, rng) {
    kit.loteDisco(o, 0, 0, 11, 24); const R = 8; kit.baseDisco(o, 0, 0, R + .4, 0, 'arenito_liso');
      for (let y = 1; y <= 6; y++) kit.disco(o, 0, y, 0, R, (x, q, z, d) => d > R - 1.1 ? (y === 1 || y === 6 ? 'arenito_entalhado' : (Math.round(Math.atan2(z,
      x) * 5) & 1) && y > 1 && y < 5 ? 'vitral' : 'arenito_liso') : 0); kit.disco(o, 0, 7, 0, R + .8, 'friso_dourado', R - 1.4);
      kit.cupula(o, 0, 7, 0, R - .2, (x, y, z) => (Math.round(Math.atan2(z, x) * 4) + 40) % 5 === 0 ? 'friso_dourado' : 'azulejo_safira', 7.4);
      for (let q = 0; q < 4; q++) o.poe(0, 15 + q, 0, 'friso_dourado');
    kit.disco(o, 0, 0, 0, 5.4, 'azulejo_safira'); kit.disco(o, 0, 0, 0, 4.2, 'agua'); kit.disco(o, 0, -1, 0, 4.2, 'azulejo_safira');
      o.poe(0, 0, 0, 'marmore_polido'); o.poe(0, 1, 0, 'coluna'); o.poe(0, 2, 0, 'luz_cristal'); o.marca('luz_fx', 0, 3, 0, { tipo: 'fonte' });
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .5; const x = Math.round(Math.cos(a) * 6), z = Math.round(Math.sin(a) * 6);
      o.caixa(x, 1, z, x, 6, z, 'coluna'); }
    o.caixa(-2, 0, -R - 3, 2, 0, -R + 1, 'arenito_liso'); o.caixa(-2, 1, -R - 2, 2, 7, -R, 'arenito_liso'); o.caixa(-1, 1, -R - 2, 1, 4, -R + 1, 0);
      o.caixa(-3, 7, -R - 3, 3, 7, -R, 'arenito_entalhado'); o.caixa(-2, 8, -R - 2, 2, 8, -R, 'friso_dourado');
      for (const x of [-2, 2]) { o.caixa(x, 1, -R - 2, x, 5, -R - 2, 'azulejo_safira'); } o.poe(-1, 4, -R - 2, 'azulejo_safira');
      o.poe(1, 4, -R - 2, 'azulejo_safira'); o.poe(0, 5, -R - 2, 'friso_dourado'); for (const s of [-1, 1]) { const x = s * 7;
      kit.baseDisco(o, x, -7, 1.6, 0, 'arenito_liso');
      for (let y = 1; y < 15; y++) kit.disco(o, x, y, -7, 1.4, y % 5 === 0 ? 'azulejo_safira' : 'arenito_liso');
      kit.disco(o, x, 12, -7, 2.4, 'arenito_entalhado'); kit.cupula(o, x, 15, -7, 2, 'azulejo_safira'); o.poe(x, 17, -7, 'azulejo_safira');
      o.poe(x, 18, -7, 'friso_dourado'); }
    for (const s of [-1, 1]) o.poe(s * 5, 1, 1, 'lampiao'); o.marca('npc', 4, 1, -5, { papel: 'curandeiro', reino: 'miragem' });
      o.marca('npc', -3, 1, -R - 3, { papel: 'nobre', reino: 'miragem' });
  }
  const corD = rng => um(rng, ['pano_vermelho', 'pano_azul', 'pano_dourado', 'pano_roxo']);
  const casasDeserto = [(tipo, rng) => ({ W: 7, D: 8, faz: o => casaDeserto(o, rng, { W: 4, D: 4, sob: true, cor: corD(rng), tipo }) }), (tipo,
    rng) => ({ W: 7, D: 8, faz: o => casaDeserto(o, rng, { W: 4, D: 4, cor: corD(rng), tipo }) }), (tipo, rng) => ({ W: 8, D: 9,
    faz: o => casaDeserto(o, rng, { W: 5, D: 5, sob: true, cor: corD(rng), tipo }) })];
  Reg.obra.vila_deserto = { r: 46, nasce: nasceVila(['dunas']), faz(o, ctx) {
    vila(o, ctx, { min: 7, max: 12, piso: (x, y, z) => (x + z) % 4 === 0 ? 'arenito_entalhado' : 'arenito_liso', rua: ['arenito_liso', 'areia', 'arenito_liso',
      'arenito_c'], poste: 'deserto', reino: 'miragem', nArv: 12, casas: casasDeserto, marco: { W: 11, D: 12, faz: banhos },
      centro(o, rng, P) { for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, z); if (d < 4.6) { o.poe(x, -2, z, 'areia');
        o.poe(x, -1, z, 'agua'); o.poe(x, 0, z, 'agua'); if (rng() < .09) o.poe(x, 1, z, 'ninfeia'); } else if (d < 5.8) { o.poe(x, 0, z, 'capim');
        if (rng() < .5) o.poe(x, 1, z, um(rng, ['junco', 'relva_alta', 'flor_vermelha'])); } } kit.arvore(o, 5, 0, 3, 'palmeira', rng);
        kit.arvore(o, -5, 0, 2, 'palmeira', rng, .9); kit.arvore(o, 1, 0, -6, 'palmeira', rng, 1.1);
        for (const [x, z] of [[-6, -4], [6, -4], [0, 7]]) kit.poste(o, x, z, 'deserto', 0); },
      flores: ['arbusto_seco', 'arbusto_seco', 'relva_alta', 'cacto'], nFlor: 70, arvore: (o, x, y, z, rng) => kit.arvore(o, x, y, z, 'palmeira', rng,
        .8 + rng() * .5),
      extras: rng => [0, 1, 2, 3].map(i => ({ W: 4, D: 4, faz: o => barraca(o, rng, ['pano_vermelho', 'pano_azul', 'pano_roxo', 'pano_verde'][i], um(rng,
        ['pano_dourado', 'pano_branco']), i ? 'mercador' : 'alquimista', 'miragem') })).concat([{ W: 7, D: 5, longe: 1,
        faz: o => horta(o, rng, 6, 4, ['trigo', 'flor_vermelha']) }]),
      fim(o, rng, { R }) { for (const s of [-1, 1]) { const z = s * (R - 2), y = alt(o, 0, z);
        for (const x of [-4, 4]) { kit.base(o, x - 1, z - 1, x + 1, z + 1, y + 1, 'arenito_liso');
        o.caixa(x - 1, y + 1, z - 1, x + 1, y + 6, z + 1, 'arenito_liso'); o.caixa(x - 1, y + 4, z - 1, x + 1, y + 4, z + 1, 'azulejo_safira');
        kit.cupula(o, x, y + 7, z, 1.5, 'azulejo_safira'); o.poe(x, y + 9, z, 'friso_dourado'); } o.caixa(-3, y + 6, z, 3, y + 6, z, 'arenito_entalhado');
        for (const x of [-2, 0, 2]) o.poe(x, y + 5, z, 'lanterna_papel'); } kit.bau(o, -7, 1, 5, 'comum'); } }); } };

  // ---- 5. Floresta-Lume: casas-cogumelo ligadas por pontes de corda ----
  function arvoreMae(o, rng) {                                     // cogumelo mestre com mirante e lojinha
    kit.loteDisco(o, 0, 0, 12, 34); kit.baseDisco(o, 0, 0, 5, 0, 'musgo');
      for (let y = 0; y <= 15; y++) { const r = 4.6 - Math.min(y, 12) * .12 + (y < 3 ? (3 - y) * .5 : 0);
      kit.disco(o, 0, y, 0, r, (x, q, z, d) => d > r - 1.2 ? (h01(x, y, z, 3) < .1 ? 'arvore_lume' : 'betula') : y === 0 ? 'tabua_clara' : 0); }
      kit.disco(o, 0, 15, 0, 7.6, 'tabua_clara', 3.4); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283;
      o.poe(Math.cos(a) * 7.6, 16, Math.sin(a) * 7.6, 'cerca'); } kit.caracol(o, 0, 0, 0, 15, 5, 7.2, 7, 'laje_madeira', 'tabua_clara', -Math.PI / 2 + .5);
    kit.chapeu(o, 0, 20, 0, 11.4, 7, 'chapeu_lume', rng, 'folha_lume'); kit.disco(o, 0, 20, 0, 9.4, 'talo_rubro', 2.5);
      for (let y = 16; y <= 20; y++) kit.disco(o, 0, y, 0, 3, 'betula', y < 20 ? 1.8 : 0); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28;
      o.poe(Math.round(Math.cos(a) * 9), 19, Math.round(Math.sin(a) * 9), 'lanterna_azul');
      o.poe(Math.round(Math.cos(a) * 9), 20, Math.round(Math.sin(a) * 9), 'folha_lume'); } o.limpa(0, 1, -6, 0, 3, -2); o.limpa(-1, 1, -6, 1, 2, -3);
      o.poe(-2, 1, 0, 'mesa_runas'); o.poe(2, 1, 1, 'estante'); o.poe(2, 2, 1, 'estante'); o.poe(0, 1, 2, 'lampiao'); kit.bau(o, -1, 1, 2, 'raro');
      o.marca('npc', 0, 1, 0, { papel: 'sabio', reino: 'sylva' }); o.marca('luz_fx', 0, 24, 0, { tipo: 'magia' }); o.marca('segredo', 6, 16, 0);
  }
  const casasLume = [(tipo, rng) => ({ W: 8, D: 8, faz: o => casaLume(o, rng, { r: 4.3, h: 5, chapeu: 'chapeu_lume', tipo }) }), (tipo, rng) => ({ W: 7, D: 7,
    faz: o => casaLume(o, rng, { r: 3.6, h: 4, chapeu: 'chapeu_rubro', tipo }) }), (tipo, rng) => ({ W: 9, D: 9, faz: o => casaLume(o, rng, { r: 5, h: 6,
    chapeu: um(rng, ['chapeu_lume', 'chapeu_rubro']), tipo }) }), (tipo, rng) => ({ W: 7, D: 7, faz: o => casaLume(o, rng, { r: 3.6, h: 7,
    chapeu: 'chapeu_lume', tipo }) })];
  Reg.obra.vila_lume = { r: 46, nasce: nasceVila(['lume', 'cristal']), faz(o, ctx) {
    vila(o, ctx, { min: 7, max: 11, piso: (x, y, z, d) => h01(x, y, z, 2) < .4 ? 'musgo' : 'cantaria_musgo', rua: ['caminho', 'musgo', 'caminho'],
      poste: 'lume', reino: 'sylva', nArv: 14, casas: casasLume, marco: { W: 12, D: 12, faz: arvoreMae },
      centro(o, rng) { kit.disco(o, 0, 0, 0, 4, 'cantaria_musgo'); kit.disco(o, 0, 0, 0, 3, 'agua'); kit.disco(o, 0, -1, 0, 3, 'luz_cristal');
        o.poe(0, 0, 0, 'cantaria_musgo'); o.poe(0, 1, 0, 'cristal_azul'); o.poe(0, 2, 0, 'cristal_azul'); o.poe(0, 3, 0, 'ponta_azul');
        kit.disco(o, 0, 1, 0, 4.4, 'laje_pedra', 3.3); o.marca('luz_fx', 0, 3, 0, { tipo: 'magia' });
        for (const [x, z] of [[6, 3], [-6, 4], [3, -6]]) kit.cogumelo(o, x, 1, z, 3, 2.4, um(rng, ['chapeu_lume', 'chapeu_rubro']), rng); },
      flores: ['cogumelo_lume', 'cogumelo_lume', 'samambaia', 'samambaia', 'lirio_lua', 'relva_alta', 'cogumelo'], nFlor: 240,
        arvore: (o, x, y, z, rng) => rng() < .5 ? kit.cogumelo(o, x, y + 1, z, 4 + rng() * 6 | 0, 2.6 + rng() * 2, um(rng, ['chapeu_lume', 'chapeu_lume',
        'chapeu_rubro']), rng) : kit.arvore(o, x, y, z, 'lume', rng, .9 + rng() * .5),
      extras: rng => [{ W: 4, D: 4, faz: o => barraca(o, rng, 'pano_verde', 'pano_dourado', 'mercador', 'sylva') }, { W: 7, D: 5, longe: 1,
        faz: o => horta(o, rng, 6, 4, ['cogumelo_lume', 'cogumelo', 'lirio_lua']) }], fim(o) { kit.bau(o, 5, 1, 6, 'comum'); } }); } };

  // ---- 6. Pântano: palafitas em volta de uma laguna com farol de lanternas ----
  Reg.obra.vila_pantano = { r: 42, nasce: { ...nasceVila(['pantano']), plano: 34 }, faz(o, ctx) {
    const { rng } = ctx, Y = 2, R = 30, giro = int(rng, 0, 3); o.em(0, 0, 0, giro, () => {
      // laguna rasa de contorno irregular
      const fase = rng() * 6, raio = a => R + Math.sin(a * 3 + fase) * 3.2 + Math.sin(a * 7 + fase * 2) * 1.5;
        for (let z = -R - 5; z <= R + 5; z++) for (let x = -R - 5; x <= R + 5; x++) { const d = Math.hypot(x, z), q = raio(Math.atan2(z, x));
        if (d > q + 1) continue; const c = alt(o, x, z); for (let y = 1; y <= Math.max(4, c); y++) o.poe(x, y, z, 0);
        if (d < q) { const f = d < q - 5 ? 3 : d < q - 2 ? 2 : 1; for (let y = 0; y > -f; y--) o.poe(x, y, z, 'agua'); o.poe(x, -f, z, 'lama');
        if (rng() < (d > q - 5 ? .16 : .035)) o.poe(x, 1, z, 'ninfeia'); } else { o.poe(x, 0, z, rng() < .5 ? 'lama' : 'musgo');
        if (rng() < .5) o.poe(x, 1, z, 'junco'); } }
      // torre central: farol de lanternas
      const deck = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { if (o.pega(x, Y, z) > 0) continue;
        o.poe(x, Y, z, 'tabua'); for (let q = 1; q < 4; q++) o.se(x, Y + q, z, 0); }
        for (const x of [x0, x1]) for (const z of [z0, z1]) for (let q = Y - 1; q > -4; q--) o.poe(x, q, z, 'carvalho'); };
      deck(-6, -6, 6, 6); for (const x of [-3, 3]) for (const z of [-3, 3]) o.caixa(x, Y + 1, z, x, Y + 13, z, 'carvalho');
        for (const y of [Y + 5, Y + 9]) { o.caixa(-4, y, -4, 4, y, 4, 'tabua_escura');
        for (let i = -4; i <= 4; i++) for (const s of [-4, 4]) { o.poe(i, y + 1, s, 'cerca'); o.poe(s, y + 1, i, 'cerca'); }
        for (const x of [-4, 4]) for (const z of [-4, 4]) o.poe(x, y - 1, z, y === Y + 5 ? 'lanterna_papel' : 'lanterna_azul'); }
        for (let y = Y + 1; y <= Y + 9; y++) { o.poe(2, y, 3, 'escada_mao'); o.poe(2, y, 4, y < Y + 9 ? 'tabua_escura' : 0); }
        o.poe(2, Y + 5, 3, 'escada_mao'); o.poe(2, Y + 9, 3, 'escada_mao'); o.poe(2, Y + 10, 4, 'cerca'); o.oca(-1, Y + 10, -1, 1, Y + 12, 1, 'luz_cristal');
        kit.telhadoAlto(o, -3, -3, 3, 3, Y + 13, 'palha', 'x', 1, 'tabua_escura'); o.poe(0, Y + 1, 0, 'altar');
        o.marca('luz_fx', 0, Y + 11, 0, { tipo: 'magia' }); o.marca('npc', 1, Y + 1, -2, { papel: 'sabio', reino: 'sylva' });
      // braços de passarela com casas
      const n = int(rng, 6, 9), braco = [[1, 0], [0, 1], [-1, 0], [0, -1]], of = ['mercador', 'alquimista', 'ferreiro', 'estalajadeiro']; let k = 0;
        braco.forEach(([bx, bz], i) => { const L = Math.round(raio(Math.atan2(bz, bx))) + 1;
        for (let s = 6; s <= L; s++) for (const w of [-1, 0, 1]) { const x = bx * s + bz * w, z = bz * s + bx * w; if (s > L - 3) { const y = L - s;
        o.poe(x, 0, z, 'lama'); o.poe(x, 1, z, y >= 1 ? 'tabua' : 'laje_madeira'); if (y === 2) o.poe(x, 2, z, 'laje_madeira');
        if (y > 0) for (let q = 2 + (y === 2 ? 1 : 0); q < 5; q++) o.poe(x, q, z, 0); } else o.poe(x, Y, z, w ? 'tabua_escura' : 'tabua');
        if (Math.abs(w) === 1 && s % 5 === 0) { for (let q = Y - 1; q > -4; q--) o.poe(x, q, z, 'carvalho'); } }
        for (let s = 9; s < L - 4; s += 6) { const w = 2, x = bx * s + bz * w, z = bz * s + bx * w; o.poe(x, Y, z, 'tabua_escura');
          kit.poste(o, x, z, 'pantano', Y); for (let q = Y - 1; q > -4; q--) o.poe(x, q, z, 'carvalho'); }
        for (const s of [-1, 1]) { if (k >= n || (i > 1 && rng() < .15 && n < 8)) continue;
          const q = 15 + (s > 0 ? 3 : 0) + int(rng, 0, 2), D = 3, dist = 7, x = bx * q + bz * s * dist, z = bz * q + bx * s * dist, fx = -bz * s, fz = -bx * s,
          rot = fz < 0 ? 0 : fx > 0 ? 1 : fz > 0 ? 2 : 3, tp = k < 4 ? of[k] : rng() < .3 ? 'crianca' : 'aldeao';
          o.em(x, 0, z, rot, () => casaPantano(o, rng, { W: int(rng, 3, 4), D, y: Y, tipo: tp })); k++;
          for (let u = 2; u <= dist - 5 + 0; u++) for (const w of [-1, 0, 1]) { const X = bx * (q + w) + bz * s * u, Z = bz * (q + w) + bx * s * u;
          if (o.pega(X, Y, Z) <= 0) o.poe(X, Y, Z, 'tabua'); } } });
      // canoas, varal de peixe, ninhos de luz
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + .8, x = Math.round(Math.cos(a) * 13), z = Math.round(Math.sin(a) * 13);
        if (o.pega(x, Y, z) > 0) continue; o.em(x, 0, z, i & 1, () => { for (let u = -3; u <= 3; u++) { const p = Math.abs(u) === 3;
        o.poe(u, 1, 0, p ? 'tabua_escura' : 'laje_escura'); if (!p) { o.poe(u, 1, -1, 'cerca'); o.poe(u, 1, 1, 'cerca'); } } o.poe(2, 1, 0, 'barril');
        o.poe(3, 2, 0, 'lampiao'); }); } for (let i = 0; i < 6; i++) { const a = rng() * 6.28;
        o.marca('luz_fx', Math.round(Math.cos(a) * 18), 3, Math.round(Math.sin(a) * 18), { tipo: 'magia' }); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + rng() * .3, d = raio(a) + 4, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
        if (Math.abs(x) < 4 || Math.abs(z) < 4) continue;
        if (o.pega(x, alt(o, x, z) + 1, z) <= 0) kit.arvore(o, x, alt(o, x, z), z, i % 3 ? 'salgueiro' : 'morta', rng, .8 + rng() * .3); }
        kit.bau(o, 5, Y + 1, 5, 'comum'); kit.bau(o, 0, Y + 10, 3, 'raro'); kit.ronda(o, 5, Y + 1, -5, [[5, -5], [5, 5], [-5, 5], [-5, -5]], 'sylva');
        kit.ronda(o, 0, Y + 1, 11, null, 'sylva'); kit.espalha(o, rng, R + 4, 40, 120, ['samambaia', 'junco', 'cogumelo_lume', 'relva_alta']);
    }); } };

  // ---- 7. Cânion: vila mineira a vapor ----
  function castelete(o, rng) {                                     // torre do poço da mina com roda de engrenagens
    kit.lote(o, -8, -9, 8, 9, 26); for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) { const b = Math.max(Math.abs(x), Math.abs(z)) === 2;
      for (let y = 0; y > -13; y--) o.poe(x, y, z, b ? (y % 4 === 0 ? 'carvalho' : 'rocha') : y === -12 ? 'cascalho' : 0); }
      for (let y = -11; y <= 0; y++) o.poe(-1, y, -1, 'escada_mao');
      o.caixa(-3, 0, -3, 3, 0, 3, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) > 1 ? 'latao_rebite' : null);
      for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) o.linha(x * 1.4, 1, z * 1.4, x * .5, 16, z * .5, 'carvalho');
      for (const y of [5, 10]) { const e = Math.round(4.2 - y / 16 * 2.7);
      for (let i = -e; i <= e; i++) for (const s of [-e, e]) { o.poe(i, y, s, 'tabua_escura'); o.poe(s, y, i, 'tabua_escura'); } }
    o.caixa(-2, 16, -2, 2, 16, 2, 'latao_rebite'); for (let a = 0; a < 40; a++) { const t = a / 40 * 6.283;
      o.poe(0, 20 + Math.round(Math.sin(t) * 3), Math.round(Math.cos(t) * 3), 'engrenagem'); } o.caixa(0, 18, 0, 0, 22, 0, 'ferro_placa');
      o.caixa(0, 20, -2, 0, 20, 2, 'ferro_placa'); for (const x of [-1, 1]) { o.caixa(x, 17, 0, x, 20, 0, 'tabua_escura'); } o.poe(0, 20, 0, 'friso_dourado');
      for (let y = 17; y > 1; y--) o.poe(0, y, 0, 'corrente'); o.poe(0, 1, 0, 'corrente'); o.poe(0, 0, 0, 'grade');
    // galeria lá embaixo
    o.oca(-3, -12, 2, 3, -8, 13, (x, y, z) => h01(x, y, z, 3) < .12 ? um(rng, ['veio_cobre', 'veio_ferro', 'veio_carvao']) : 'rocha', 'cascalho', 'rocha');
      o.limpa(-1, -11, 1, 1, -9, 3); for (let z = 4; z < 12; z += 3) { for (const x of [-2, 2]) o.caixa(x, -11, z, x, -9, z, 'carvalho');
      o.caixa(-2, -8, z, 2, -8, z, 'tabua'); o.poe(1, -9, z, 'lanterna_papel'); }
      for (let i = 0; i < 9; i++) o.poe(um(rng, [-3, 3]), int(rng, -11, -9), int(rng, 4, 11), um(rng, ['veio_cobre', 'veio_ouro', 'veio_prata',
      'veio_mitril'])); kit.bau(o, 0, -11, 11, 'raro'); o.marca('ninho', 0, -11, 9, { bicho: 'aranha', n: 2, r: 4 });
    // casa de máquinas
    kit.base(o, -7, 4, -4, 8, 0, 'cantaria'); o.oca(-8, 0, 4, -4, 4, 8, 'tijolo', 'tabua', 'cobre'); o.limpa(-4, 1, 6, -4, 2, 6); o.poe(-7, 1, 7, 'caldeira');
      o.poe(-7, 1, 5, 'caldeira'); o.poe(-8, 2, 6, 'janela'); o.caixa(-7, 5, 7, -7, 10, 7, 'tijolo'); o.poe(-7, 11, 7, 'laje_pedra');
      o.marca('luz_fx', -7, 12, 7, { tipo: 'vapor' }); o.marca('npc', 4, 1, -5, { papel: 'engenheiro', reino: 'forja' });
  }
  function caixaDagua(o) { kit.lote(o, -4, -4, 4, 4, 16);
    for (const x of [-2, 2]) for (const z of [-2, 2]) { for (let q = 7; q > alt(o, x, z); q--) o.poe(x, q, z, 'carvalho'); }
    for (let i = -2; i <= 2; i++) for (const s of [-2, 2]) { o.poe(i, 4, s, 'tabua_escura'); o.poe(s, 4, i, 'tabua_escura'); }
    kit.disco(o, 0, 8, 0, 3.4, 'tabua_escura'); for (let y = 9; y < 13; y++) kit.disco(o, 0, y, 0, 3, y === 10 || y === 12 ? 'latao_rebite' : 'tabua', 0);
    kit.cone(o, 0, 13, 0, 3.6, 3, 'cobre'); for (let y = 1; y < 8; y++) o.poe(0, y, 0, 'cano'); o.poe(1, 1, 0, 'barril'); }
  const casasCanion = [(tipo, rng) => ({ W: 7, D: 8, faz: o => casaCanion(o, rng, { W: 4, D: 4, sob: true, tipo }) }), (tipo, rng) => ({ W: 7, D: 8,
    faz: o => casaCanion(o, rng, { W: 4, D: 4, tipo }) }), (tipo, rng) => ({ W: 8, D: 9, faz: o => casaCanion(o, rng, { W: 5, D: 5, sob: true, tipo }) })];
  Reg.obra.vila_canion = { r: 46, nasce: nasceVila(['canion', 'brasas']), faz(o, ctx) {
    vila(o, ctx, { min: 7, max: 11, rPraca: 7, piso: (x, y, z) => h01(x, y, z, 2) < .3 ? 'cascalho' : 'calcamento', rua: ['caminho', 'cascalho', 'caminho'],
      poste: 'canion', reino: 'forja', nArv: 6, casas: casasCanion, marco: { W: 9, D: 10, faz: castelete },
      centro(o, rng) { kit.disco(o, 0, 1, 0, 2.6, 'laje_pedra'); kit.disco(o, 0, 1, 0, 1.6, 'latao_rebite'); o.caixa(0, 2, 0, 0, 5, 0, 'latao');
        o.poe(0, 6, 0, 'manometro'); o.poe(0, 7, 0, 'manometro'); o.poe(0, 8, 0, 'telha_cobre'); o.poe(0, 9, 0, 'friso_dourado');
        for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { o.poe(x, 2, z, 'engrenagem'); o.poe(x, 6, z, 'laje_escura'); }
        o.marca('luz_fx', 0, 10, 0, { tipo: 'vapor' }); for (const [x, z] of [[5, 4], [-5, 5], [4, -5]]) kit.poste(o, x, z, 'canion', 0);
        o.caixa(-5, 1, -4, -4, 1, -4, 'caixote'); o.poe(-5, 2, -4, 'barril'); },
      flores: ['arbusto_seco', 'arbusto_seco', 'relva_alta', 'cacto'], nFlor: 60, arvore: (o, x, y, z, rng) => {
        if (rng() < .6) kit.pedra(o, x, z, 1.6 + rng() * 1.6, ['arenito_a', 'arenito_b', 'arenito_c'], rng);
        else for (const [a, h] of [[0, 3], [1, 2], [-1, 1]]) for (let q = 1; q <= h; q++) o.poe(x + a, alt(o, x + a, z) + q, z, 'cacto'); },
      extras: rng => [{ W: 5, D: 5, faz: caixaDagua }, { W: 5, D: 5, longe: 1, faz: caixaDagua }, { W: 4, D: 4, faz: o => barraca(o, rng, 'pano_dourado',
        'pano_vermelho', 'mercador', 'forja') }, { W: 6, D: 4, longe: 1, faz(o) { for (let i = 0; i < 3; i++) { const x = -4 + i * 4;
        o.poe(x, 1, 0, 'ferro_placa'); o.poe(x + 1, 1, 0, 'ferro_placa'); o.poe(x, 2, 0, um(rng, ['veio_cobre', 'veio_ferro', 'veio_carvao']));
        o.poe(x + 1, 2, 0, um(rng, ['veio_cobre', 'veio_ouro'])); o.poe(x + 2, 1, 0, 'grade_ferro'); } } }], fim(o) { kit.bau(o, 5, 1, 5, 'comum'); } }); } };

  // ============================================================ pousos de estrada ============================================================
  const nasce = (biomas, grade, chance, plano) => ({ dims: ['auren'], biomas, grade, chance, plano });
  Reg.obra.moinho_solitario = { r: 18, nasce: nasce(['campos', 'costa', 'cerejeiras', 'pilares'], 360, .4, 12), faz(o, ctx) { const { rng } = ctx;
    o.em(0, 0, 0, int(rng, 0, 3), () => { moinho(o, rng, 15, um(rng, ['azul', 'vermelha'])); o.em(11, alt(o, 11, 4), 4, 0, () => horta(o, rng, 5, 5, 'trigo'));
    o.em(-10, alt(o, -10, 5), 5, 0, () => horta(o, rng, 4, 4, ['trigo', 'flor_amarela']));
    kit.trilha(o, [[0, -5], [1, -10], [-1, -17]], 2, ['caminho', 'caminho', 'cascalho'], rng); o.em(-7, alt(o, -7, -4), -4, 0, () => monteFeno(o, rng));
    o.poe(3, alt(o, 3, -6) + 1, -6, 'barril'); kit.poste(o, 3, -9, 'campos'); kit.arvore(o, -12, alt(o, -12, -8), -8, 'carvalho', rng, 1.3);
    kit.arvore(o, 12, alt(o, 12, -9), -9, 'betula', rng); kit.bau(o, -2, 6, -1, 'comum');
    kit.espalha(o, rng, 6, 17, 70, ['relva_alta', 'flor_amarela', 'flor_vermelha', 'flor_azul', 'relva_alta']); }); } };

  Reg.obra.estalagem = { r: 24, nasce: nasce(['campos', 'cerejeiras', 'outono', 'costa', 'boreal', 'pilares'], 380, .5, 18), faz(o, ctx) {
    const { rng } = ctx; o.em(0, 0, 0, int(rng, 0, 3), () => {
      const W = 8, D = 5; kit.lote(o, -W - 3, -D - 5, W + 7, D + 12, 22); kit.base(o, -W, -D, W, D, 0, 'cantaria');
        o.oca(-W, 0, -D, W, 4, D, (x, y,
        z) => y < 2 ? 'cantaria' : (x % 4 === 0 && Math.abs(z) === D) || Math.abs(x) === W && Math.abs(z) === D ? 'carvalho' : y === 2 && ((x + 40) % 4 === 2 || z === 0) ? 'janela' : 'reboco',
        'tabua');
      o.caixa(-W, 5, -D - 1, W, 5, D + 1, 'tabua_escura'); o.caixa(-W + 1, 5, -D + 1, W - 1, 5, D - 1, 'tabua');
        o.oca(-W, 6, -D - 1, W, 8, D + 1, (x, y,
        z) => Math.abs(z) === D + 1 && (x + 40) % 4 === 2 && y === 7 ? 'janela' : (x % 4 === 0 && Math.abs(z) === D + 1) || Math.abs(x) === W && Math.abs(z) > D ? 'carvalho' : 'enxaimel');
        o.telhado(-W, -D - 1, W, D + 1, 8, 'vermelha', 'x', 1, 'enxaimel');
      // ala dos fundos, com telhado cruzado
      kit.base(o, 2, D + 1, W, D + 8, 0, 'cantaria');
        o.oca(2, 0, D, W, 4, D + 8, (x, y, z) => y < 2 ? 'cantaria' : z === D + 8 || x === W ? (y === 3 && (x + z) % 3 === 0 ? 'janela' : 'reboco') : 'reboco',
        'tabua'); o.limpa(4, 1, D, 5, 3, D); o.telhado(2, D + 1, W, D + 8, 4, 'vermelha', 'z', 1, 'enxaimel'); o.caixa(3, 5, D + 1, W - 1, 5, D + 1, 0);
      // águas-furtadas na frente
      for (const x of [-5, 0, 5]) { o.caixa(x - 1, 9, -D, x + 1, 11, -D + 3, 'enxaimel'); o.poe(x, 10, -D, 'janela'); o.caixa(x, 9, -D + 1, x, 10, -D + 3, 0);
        o.telhado(x - 1, -D, x + 1, -D + 4, 11, 'vermelha', 'z', 1, null); }
      // porta, varanda e placa
      o.limpa(-1, 1, -D, 1, 3, -D); for (const x of [-2, 2]) o.caixa(x, 1, -D, x, 4, -D, 'carvalho');
        for (let x = -W; x <= W; x++) for (let z = -D - 3; z < -D; z++) { kit.base(o, x, z, x, z, 0, 'tabua'); }
        for (const x of [-W, -4, 4, W]) { o.caixa(x, 1, -D - 3, x, 3, -D - 3, 'cerca'); }
        for (let x = -W; x <= W; x++) { o.poe(x, 4, -D - 3, 'telha_vermelha_2'); o.poe(x, 5, -D - 2, 'telha_vermelha_2');
        if (Math.abs(x) > 2 && x % 4) o.poe(x, 1, -D - 3, 'cerca'); } for (const x of [-6, -2, 2, 6]) { o.poe(x, 5, -D - 1, 'tabua_escura');
        o.poe(x, 4, -D - 1, 'lanterna_papel'); } o.poe(3, 1, -D - 1, 'quadro_missoes'); o.poe(4, 1, -D - 1, 'quadro_missoes');
        o.poe(-4, 1, -D - 1, 'laje_madeira'); o.poe(-5, 1, -D - 1, 'laje_madeira'); o.poe(-6, 1, -D - 1, 'barril');
      // taverna: balcão, mesas, lareira
      o.caixa(-W + 3, 1, 2, -W + 3, 1, D - 1, 'tabua_escura'); o.poe(-W + 3, 1, 1, 'tabua_escura'); o.poe(-W + 3, 2, 3, 'lampiao');
        for (let z = 2; z < D; z++) { o.poe(-W + 1, 1, z, 'barril'); o.poe(-W + 1, 2, z, 'estante'); }
        o.marca('npc', -W + 2, 1, 3, { papel: 'estalajadeiro', reino: 'solaria' });
        for (const [x, z] of [[-3, -2], [1, 1], [-2, 2]]) { o.poe(x, 1, z, 'tabua'); o.poe(x + 1, 1, z, 'tabua'); o.poe(x, 2, z, 'lampiao');
        o.poe(x - 1, 1, z, 'laje_madeira'); o.poe(x + 2, 1, z, 'laje_madeira'); } o.caixa(W, 1, -1, W, 3, 1, 'cantaria'); o.poe(W, 1, 0, 'forno');
        o.caixa(W + 1, 0, -1, W + 1, 4, 1, 'cantaria'); kit.base(o, W + 1, -1, W + 1, 1, 0, 'cantaria'); o.caixa(W + 1, 5, 0, W + 1, 17, 0, 'cantaria');
        o.poe(W + 1, 18, 0, 'laje_pedra'); o.marca('luz_fx', W + 1, 19, 0, { tipo: 'vapor' }); o.poe(W - 2, 1, -1, 'laje_madeira');
        o.poe(W - 2, 1, 1, 'laje_madeira'); o.caixa(-1, 1, -3, 2, 1, -1, 'tapete'); for (const x of [-4, 3]) o.poe(x, 4, 0, 'lanterna_papel');
      for (let i = 0; i < 5; i++) { o.poe(W - 1 - i - 1, 1 + i, D - 1, 'escada_madeira_1');
        if (i && i < 5) o.caixa(W - 2 - i, 1, D - 1, W - 2 - i, i, D - 1, 'tabua'); } o.caixa(W - 6, 5, D - 1, W - 2, 5, D - 1, 0);
        o.poe(W - 6, 5, D - 1, 'escada_madeira_1');
      for (let i = 0; i < 4; i++) { const x = -W + 2 + i * 4 - (i > 2 ? 1 : 0); if (i < 2) o.caixa(x + 2, 6, 1, x + 2, 8, D, 'tabua_clara');
        if (i < 2) { o.poe(x, 6, D, 'cama'); o.poe(x, 6, D - 1, 'cama'); o.marca('cama', x, 6, D, {}); o.poe(x - 1, 6, D, 'lampiao'); }
        o.poe(x, 6, -D, 'cama'); o.poe(x + 1, 6, -D, 'caixote'); o.marca('cama', x, 6, -D, {}); } o.caixa(-W + 2, 6, -1, W - 2, 6, -1, 'tapete');
        o.poe(0, 8, 0, 'lanterna_papel'); o.linha(-W + 1, 9, 0, W - 1, 9, 0, 'tabua_escura');
      for (const [x, z] of [[4, D + 5], [6, D + 5], [4, D + 7]]) o.poe(x, 1, z, 'barril'); o.poe(W - 1, 1, D + 7, 'forno'); o.poe(3, 1, D + 7, 'caldeirao');
        o.poe(5, 4, D + 4, 'lanterna_papel'); o.poe(5, 5, D + 4, 'tabua'); kit.bau(o, W - 1, 1, D + 2, 'comum');
      // estábulo
      const sx = -W - 1, sz = D + 4; o.em(-3, 0, D + 8, 0, () => { kit.base(o, -5, -3, 3, 3, 0, 'caminho');
        for (const x of [-5, -1, 3]) for (const z of [-3, 3]) o.caixa(x, 1, z, x, 3, z, 'carvalho'); o.telhado(-5, -3, 3, 3, 3, 'palha', 'x', 1, 'tabua');
        for (let z = -2; z <= 3; z++) o.poe(-1, 1, z, 'cerca'); o.caixa(-4, 1, 3, 2, 2, 3, 'tabua'); o.poe(-4, 1, 2, 'feno'); o.poe(-3, 1, 2, 'feno');
        o.poe(1, 1, 2, 'feno'); o.poe(2, 1, 2, 'barril'); });
      kit.trilha(o, [[0, -D - 4], [0, -D - 9], [-14, -D - 11], [-23, -D - 9]], 3, ['caminho', 'caminho', 'cascalho'], rng);
        kit.trilha(o, [[0, -D - 9], [14, -D - 12], [23, -D - 11]], 3, ['caminho', 'cascalho'], rng);
        for (const x of [-12, 5, 16]) kit.poste(o, x, -D - 7, 'campos'); o.em(12, alt(o, 12, -4), -4, 1, () => carroca(o, 'pano_verde', rng));
        kit.arvore(o, -14, alt(o, -14, 3), 3, 'carvalho', rng, 1.4); kit.arvore(o, 15, alt(o, 15, 10), 10, 'carvalho', rng, 1.2);
        o.marca('npc', 3, 1, -D - 2, { papel: 'mercador', reino: 'solaria' }); o.marca('npc', -3, 1, -1, { papel: 'aldeao', reino: 'solaria' });
        kit.ronda(o, 2, 1, -D - 6, null, 'solaria'); kit.espalha(o, rng, 12, 23, 90, ['relva_alta', 'flor_amarela', 'flor_azul']);
    }); } };

  Reg.obra.torre_vigia = { r: 12, nasce: nasce(null, 340, .4, 8), faz(o, ctx) {
    const { rng } = ctx, H = 15; o.em(0, 0, 0, int(rng, 0, 3), () => {
      kit.loteDisco(o, 0, 0, 8, 30); kit.baseDisco(o, 0, 0, 5, 0, 'cantaria'); for (let y = 1; y <= H; y++) { const r = 4.6 - Math.min(y, 6) * .1;
        kit.disco(o, 0, y, 0, r, (x, q, z, d) => d > r - 1.1 ? (h01(x, y, z, 5) < .2 ? 'cantaria_rachada' : y % 6 === 0 ? 'pedra_lisa' : 'cantaria') : 0); }
        o.caixa(0, 1, 0, 0, H - 1, 0, 'cantaria'); o.limpa(0, 1, -5, 0, 2, -3); o.poe(0, 3, -4, 'pedra_lisa');
        for (const x of [-1, 1]) o.caixa(x, 1, -5, x, 2, -5, 'pedra_lisa'); o.poe(0, 3, -5, 'pedra_lisa');
      for (const y of [5, 9, 13]) for (const [x, z] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (h01(x, y, z, 1) < .7) o.poe(x, y, z, 'janela');
      // plataforma de madeira em balanço
      const T_ = H + 1;
        o.caixa(-6, T_ - 1, -6, 6, T_ - 1, 6, (x, y, z) => Math.max(Math.abs(x),
        Math.abs(z)) > 4 && (Math.abs(x) === Math.abs(z) || x === 0 || z === 0) ? 'carvalho' : null); o.caixa(-6, T_, -6, 6, T_, 6, 'tabua');
        kit.caracol(o, 0, 0, 0, T_, .8, 3.4, 6, 'laje_pedra', 'cantaria', -.4);
        for (let i = -6; i <= 6; i++) for (const s of [-6, 6]) { const b = i % 3 === 0 ? 'cerca' : 'tabua_escura'; o.poe(i, T_ + 1, s, b);
        o.poe(s, T_ + 1, i, b); } for (const x of [-6, 6]) for (const z of [-6, 6]) o.caixa(x, T_ + 1, z, x, T_ + 4, z, 'carvalho');
        kit.quatro(o, -6, -6, 6, 6, T_ + 4, 'azul', 1); o.poe(0, T_ + 12, 0, 'friso_dourado');
        for (const [x, z] of [[-6, 0], [6, 0]]) o.poe(x + Math.sign(x), T_ - 1, z, 'estandarte_solaria');
      for (const [x, z] of [[-5, -5], [5, -5]]) o.poe(x, T_ + 4, z, 'lanterna_papel'); o.poe(5, T_ + 1, 5, 'braseiro'); kit.bau(o, -5, T_ + 1, 5, 'raro');
        o.poe(-4, T_ + 1, 5, 'barril'); o.poe(5, T_ + 1, 4, 'caixote'); kit.ronda(o, 4, T_ + 1, -5, [[4, -5], [-5, -5], [-5, 4], [-5, -5]], 'solaria');
        kit.ronda(o, 2, 1, -6, null, 'solaria'); kit.ronda(o, -2, 1, -6, [[-2, -6], [-8, -6], [-8, 6], [8, 6], [8, -6]], 'solaria');
      o.em(8, alt(o, 8, 2), 2, 3, () => tenda(o, 'pano_azul', 'pano_branco', 2)); { const x = 6, z = -5; fogueira(o, x, alt(o, x, z), z); }
        kit.trilha(o, [[0, -6], [0, -11]], 2, ['caminho', 'cascalho'], rng); }); } };

  Reg.obra.acampamento = { r: 14, nasce: nasce(null, 300, .45, 11), faz(o, ctx) {
    const { rng } = ctx, G = [['pano_vermelho', 'pano_branco'], ['pano_azul', 'pano_dourado'], ['pano_verde', 'pano_branco'], ['pano_roxo', 'pano_dourado']],
      n = int(rng, 3, 4), a0 = int(rng, 0, 3); kit.loteDisco(o, 0, 0, 11, 6);
      for (let z = -10; z <= 10; z++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x, z) + (h01(x, 1, z, o.x) - .5) * 3;
      if (d < 5.5) { kit.base(o, x, z, x, z, 0, d < 3 ? 'cascalho' : 'caminho'); } else kit.base(o, x, z, x, z, 0, 'capim', 6); }
    fogueira(o, 0, 0, 0); o.poe(0, 1, 0, 'braseiro');
      for (const [x, z, k] of [[-3, -1, 1], [3, 0, 1], [0, 3, 0]]) for (let i = 0; i < 3; i++) o.poe(x + (k ? 0 : i - 1), 1, z + (k ? i - 1 : 0),
      'laje_madeira'); [[0, -7, 2], [7, 0, 3], [0, 7, 0], [-7, 0, 1]].forEach(([x, z, r], i) => { if (i === a0 && n < 4) { o.em(x, 0, z, r, () => {
      o.poe(0, 1, 0, 'cerca'); o.poe(0, 2, 0, 'feno'); o.poe(-1, 2, 0, 'cerca'); o.poe(1, 2, 0, 'cerca'); o.poe(0, 3, 0, 'lanterna_abobora');
      o.poe(3, 1, 0, 'quadro_missoes'); o.poe(3, 1, 1, 'barril'); o.poe(-3, 1, 0, 'bancada'); o.poe(-3, 1, 1, 'caixote'); }); return; }
      const [p, q] = G[(i + a0) % 4]; o.em(x, 0, z, r, () => { tenda(o, p, q, 2); o.poe(-1, 1, 1, 'cama'); o.marca('cama', -1, 1, 1, {});
      o.poe(1, 1, 1, i ? 'caixote' : 'barril'); o.poe(3, 1, -3, 'barril'); }); });
    for (const [x, z] of [[-6, -6], [6, 6], [-6, 6]]) { o.poe(x, 1, z, 'cerca'); o.poe(x, 2, z, 'cerca'); o.poe(x, 3, z, 'lampiao'); }
      kit.bau(o, 5, 1, -5, 'comum'); o.poe(6, 1, -5, 'caixote'); o.poe(6, 2, -5, 'caixote'); o.poe(2, 1, 1, 'caldeirao');
      o.marca('npc', -2, 1, 2, { papel: um(rng, ['guilda', 'curandeiro']), reino: 'solaria' });
      o.marca('npc', 2, 1, -2, { papel: 'mercador', reino: 'solaria' }); o.marca('npc', -2, 1, -2, { papel: 'aldeao', reino: 'solaria' });
      kit.ronda(o, 5, 1, 5, [[5, 5], [-5, 5], [-5, -5], [5, -4]], 'solaria'); kit.espalha(o, rng, 10, 13, 24, ['relva_alta', 'flor_branca']); } };

  Reg.obra.caravana = { r: 15, nasce: nasce(['campos', 'dunas', 'canion', 'cerejeiras', 'pilares', 'costa'], 340, .4, 11), faz(o, ctx) {
    const { rng } = ctx; o.em(0, 0, 0, int(rng, 0, 3), () => { kit.loteDisco(o, 0, 0, 13, 7);
      const P = [[-7, -5, 0, 'pano_vermelho'], [6, -6, 0, 'pano_azul'], [-8, 4, 1, 'pano_roxo'], [8, 4, 1, 'pano_verde']];
      for (const [x, z, r, c] of P) { const y = alt(o, x, z); o.em(x, y, z, r, () => { kit.base(o, -4, -2, 5, 2, 0, 'caminho', 5); carroca(o, c, rng); }); }
      fogueira(o, 0, alt(o, 0, 1), 1); const y = alt(o, 0, 7); o.em(0, y, 7, 0, () => { kit.base(o, -3, -2, 3, 3, 0, 'caminho', 5);
      barraca(o, rng, 'pano_dourado', 'pano_vermelho', 'mercador', 'miragem'); });
      for (const [x, z] of [[-2, -1], [2, 0], [0, -2]]) o.poe(x, alt(o, x, z) + 1, z, 'laje_madeira'); o.caixa(-1, y + 1, 4, 1, y + 1, 4, 'tapete');
      for (const [x, z, b] of [[3, 5, 'vaso'], [4, 6, 'caixote'], [4, 5, 'barril'], [-4, 6, 'vaso'], [-4, 7, 'caixote']]) o.poe(x, alt(o, x, z) + 1, z, b);
      kit.bau(o, -3, alt(o, -3, 6) + 1, 6, 'raro'); o.marca('npc', 2, alt(o, 2, 2) + 1, 2, { papel: 'mercador', reino: 'miragem' });
      o.marca('npc', -2, alt(o, -2, 1) + 1, 1, { papel: 'aldeao', reino: 'miragem' });
      kit.ronda(o, 0, alt(o, 0, -9) + 1, -9, [[0, -9], [-11, -9], [-11, 9], [11, 9], [11, -9]], 'miragem');
      kit.trilha(o, [[-14, -10], [0, -10], [14, -9]], 3, ['caminho', 'cascalho', 'caminho'], rng); }); } };

  Reg.obra.santuario = { r: 13, nasce: nasce(null, 260, .6, 9), faz(o, ctx) {
    const { rng } = ctx; kit.loteDisco(o, 0, 0, 9, 14);
      kit.baseDisco(o, 0, 0, 7.4, 0, (x, y, z, d) => d > 6.4 ? 'cantaria_musgo' : h01(x, y, z, 1) < .15 ? 'cantaria_rachada' : 'pedra_lisa');
      kit.disco(o, 0, 1, 0, 4.4, 'laje_branca'); kit.disco(o, 0, 1, 0, 3.3, 'marmore_polido');
      kit.disco(o, 0, 1, 0, 2.2, (x, y, z) => x === 0 || z === 0 ? 'friso_dourado' : 'marmore_polido');
      kit.viagem(o, 0, 2, 0, ctx.lugar ? ctx.lugar.key || o.id : o.id);
      for (const [x, z] of [[-3, 0], [3, 0], [0, 3], [0, -3]]) o.poe(x, 1, z, 'laje_branca'), o.poe(x + Math.sign(x), 1, z + Math.sign(z), 0);
    // meia coroa de menires rúnicos com verga e cristal suspenso
    const N = 7; for (let i = 0; i < N; i++) { const a = Math.PI * (.08 + .84 * i / (N - 1)), x = Math.round(Math.cos(a) * 6.4),
      z = Math.round(Math.sin(a) * 6.4), h = 5 + (i === 3 ? 4 : i === 2 || i === 4 ? 2 : i % 2);
      for (let q = 1; q <= h; q++) o.poe(x, q, z, q === 3 || q === h - 1 ? 'runa' : h01(x, q, z, 2) < .3 ? 'cantaria_musgo' : 'cantaria');
      o.poe(x, h + 1, z, i === 3 ? 'cristal_azul' : 'laje_pedra'); if (i === 3) o.poe(x, h + 2, z, 'ponta_azul'); } o.poe(0, 6, 0, 'cristal_azul');
      o.poe(0, 7, 0, 'ponta_azul'); o.poe(0, 5, 0, 'friso_dourado'); o.marca('luz_fx', 0, 4, 0, { tipo: 'magia' });
    for (const [x, z] of [[-4, -5], [4, -5]]) { o.poe(x, 1, z, 'coluna'); o.poe(x, 2, z, 'braseiro'); } o.caixa(-1, 0, -9, 1, 0, -7, 'pedra_lisa');
      kit.bau(o, 0, 1, 5, 'comum'); kit.trilha(o, [[0, -8], [1, -12]], 2.4, ['cantaria_musgo', 'cascalho'], rng);
      kit.espalha(o, rng, 7, 12, 50, ['relva_alta', 'lirio_lua', 'flor_branca', 'flor_azul']); o.marca('npc', 3, 1, -5, { papel: 'monge', reino: 'solaria' });
      } };

  Reg.obra.ponte_coberta = { r: 22, nasce: nasce(['campos', 'cerejeiras', 'outono', 'boreal', 'pilares'], 420, .35, 17), faz(o, ctx) {
    const { rng } = ctx, giro = int(rng, 0, 1), L = 21, f = rng() * 6; o.em(0, 0, 0, giro, () => {
      // riacho próprio, que nasce e some entre pedras
      for (let z = -L; z <= L; z++) { const c = Math.round(Math.sin(z * .16 + f) * 2.4), w = 5.4 * Math.sqrt(Math.max(0, 1 - (z / L) ** 2)) + .6;
        for (let x = -9; x <= 9; x++) { const d = Math.abs(x - c), X = x, t = alt(o, X, z); if (d > w + 1.4) continue;
        for (let y = Math.max(t, 1); y > -1; y--) if (y > 0 || d < w) o.poe(X, y, z, 0); if (d < w) { const p = d < w - 2.4 ? 4 : d < w - 1 ? 3 : 2;
        for (let y = 0; y >= -p; y--) o.poe(X, y, z, y === -p ? 'cascalho' : y > -1 ? 0 : 'agua'); o.poe(X, -p - 1, z, 'cascalho');
        if (rng() < .05) o.poe(X, -1, z, 'rocha_musgo'); else if (rng() < .05) o.poe(X, 0, z, 'ninfeia');
        } else { o.poe(X, 0, z, rng() < .5 ? 'rocha_musgo' : 'cascalho'); if (rng() < .3) o.poe(X, 1, z, rng() < .5 ? 'junco' : 'samambaia'); } } }
      const T0 = 11, W = 2; for (let x = -T0 - 3; x <= T0 + 3; x++) for (let z = -W - 1; z <= W + 1; z++) { for (let y = 1; y < 11; y++) o.poe(x, y, z, 0);
        if (Math.abs(x) > T0) { kit.base(o, x, z, x, z, 0, 'cantaria', 5); if (Math.abs(x) === T0 + 1 && Math.abs(z) <= W) o.poe(x, 1, z, 'laje_pedra');
        } else { o.poe(x, 0, z, 'tabua_escura'); if (Math.abs(z) <= W) { o.poe(x, 1, z, 'tabua'); } else o.poe(x, 1, z, 'tabua_escura');
        if (Math.abs(x) > T0 - 3) for (let y = -1; y > -6; y--) o.poe(x, y, z, 'cantaria'); } }
      for (const s of [-W - 1, W + 1]) { for (let x = -T0; x <= T0; x++) { const p = x % 4 === 1 || Math.abs(x) === T0;
        if (p) o.caixa(x, 2, s, x, 5, s, 'carvalho'); else { o.poe(x, 2, s, 'cerca'); o.poe(x, 5, s, 'tabua_escura'); }
        if (x % 4 === 3 || x % 4 === -1) o.poe(x, 4, s, 'lanterna_papel'); } } o.telhado(-T0, -W - 1, T0, W + 1, 5, 'vermelha', 'x', 1, 'tabua_escura');
        for (const x of [-T0, T0]) { o.caixa(x, 2, -W, x, 5, W, 0); o.caixa(x, 6, -W, x, 6, W, 'tabua_escura'); }
        for (const x of [0]) { o.telhado(x - 2, -W - 1, x + 2, W + 1, 7, 'vermelha', 'z', 1, 'tabua_escura'); }
        for (let x = -T0 + 3; x < T0; x += 4) { o.linha(x, 6, -W, x, 6, W, 'tabua_escura'); } o.poe(-3, 2, 2, 'laje_madeira'); o.poe(-4, 2, 2, 'laje_madeira');
        kit.bau(o, -5, 2, 2, 'comum');
      kit.trilha(o, [[T0 + 3, 0], [T0 + 10, 1]], 3, ['caminho', 'cascalho'], rng);
        kit.trilha(o, [[-T0 - 3, 0], [-T0 - 10, -1]], 3, ['caminho', 'cascalho'], rng); for (const x of [-T0 - 4, T0 + 4]) kit.poste(o, x, 4, 'campos');
        o.marca('npc', 3, 2, 1, { papel: um(rng, ['marinheiro', 'sabio', 'aldeao']), reino: 'solaria' }); o.marca('segredo', 0, -2, 8);
        kit.bau(o, 0, -4, -8, 'raro'); for (let i = 0; i < 4; i++) { const x = (i & 1 ? 1 : -1) * int(rng, 12, 17), z = (i & 2 ? 1 : -1) * int(rng, 9, 14);
        kit.arvore(o, x, alt(o, x, z), z, um(rng, ['betula', 'carvalho', 'dourado']), rng); }
    }); } };

  Reg.obra.farol = { r: 22, nasce: nasce(['costa'], 360, .6, 12), faz(o, ctx) {
    const { rng } = ctx, B = Math.max(1, SEA + 3 - o.y), H = 26; o.em(0, B, 0, int(rng, 0, 3), () => {
      // promontório de pedra
      for (let z = -13; z <= 13; z++) for (let x = -13; x <= 13; x++) { const d = Math.hypot(x, z) + (h01(x >> 1, 3, z >> 1, 8) - .5) * 3;
        if (d > 13) continue; const t = d < 9 ? 0 : -Math.round((d - 9) * 1.3), c = alt(o, x, z);
        for (let y = t; y > Math.max(c, -16); y--) o.poe(x, y, z, y === t && d < 9 ? 'capim' : h01(x, y, z, 6) < .3 ? 'rocha_musgo' : 'rocha');
        if (d < 9) for (let y = t + 1; y <= Math.max(c, 1); y++) o.poe(x, y, z, 0); } kit.loteDisco(o, 0, 0, 9, 8);
      const raio = y => 4.9 - y / H * 1.1; kit.disco(o, 0, 0, 0, 6, 'pedra_lisa'); for (let y = 1; y <= H; y++) { const r = raio(y);
        kit.disco(o, 0, y, 0, r, (x, q, z, d) => d > r - 1.1 ? (Math.floor((y - 1) / 4) & 1 ? 'telha_vermelha' : 'tijolo_branco') : 0); }
        o.caixa(0, 1, 0, 0, H, 0, 'carvalho'); for (const y of [4, 11, 18]) for (const [x, z] of [[1, 0], [-1, 0], [0, 1]]) {
        const r = Math.round(raio(y) - .5); o.poe(x * r, y, z * r, 'janela'); }
      kit.disco(o, 0, H, 0, 6, 'pedra_lisa'); kit.disco(o, 0, H + 1, 0, 6, 'grade_ferro', 5.2);
        for (let y = H + 1; y <= H + 4; y++) kit.disco(o, 0, y, 0, 3.7, (x, q, z,
        d) => d > 2.65 ? (Math.abs(x) === Math.abs(z) ? 'ferro_placa' : 'vidro') : 0); o.limpa(0, H + 1, -4, 0, H + 2, -2);
        kit.caracol(o, 0, 0, 0, H, .8, 2.7, 5, 'laje_madeira', 'tabua', -.6); o.poe(0, H + 1, 0, 'latao'); o.poe(0, H + 2, 0, 'luz_cristal');
        o.poe(0, H + 3, 0, 'luz_cristal'); kit.disco(o, 0, H + 5, 0, 4.3, 'latao_rebite'); kit.cone(o, 0, H + 6, 0, 4.3, 4, 'vermelha');
        o.poe(0, H + 11, 0, 'friso_dourado'); o.marca('luz_fx', 0, H + 3, 0, { tipo: 'magia' });
      o.limpa(0, 1, -5, 0, 2, -3); for (const x of [-1, 1]) o.caixa(x, 1, -5, x, 2, -5, 'pedra_lisa'); o.caixa(-1, 3, -5, 1, 3, -5, 'pedra_lisa');
        kit.bau(o, 4, H + 1, 2, 'raro');
      // casinha do faroleiro
      o.em(7, 0, 3, 3, () => { o.oca(-3, 0, -2, 3, 3, 2, (x, y) => y < 2 ? 'cantaria' : 'reboco', 'tabua');
        o.telhado(-3, -2, 3, 2, 3, 'vermelha', 'x', 1, 'tabua'); o.limpa(0, 1, -2, 0, 2, -2); o.poe(-2, 2, -2, 'janela'); o.poe(2, 2, -2, 'janela');
        o.poe(3, 2, 0, 'janela'); o.poe(-2, 1, 1, 'cama'); o.poe(-1, 1, 1, 'cama'); o.poe(2, 1, 1, 'forno'); o.poe(1, 1, 1, 'lampiao');
        chamine(o, 2, 2, 7, 1, 'tijolo'); });
      o.marca('npc', 1, 1, -7, { papel: 'marinheiro', reino: 'solaria' }); o.poe(-5, 1, 3, 'barril'); o.poe(-5, 1, 4, 'caixote');
        kit.poste(o, -4, -6, 'campos', 0); kit.espalha(o, rng, 5, 9, 30, ['relva_alta', 'flor_branca', 'flor_azul']);
      // degraus até o terreno: rampa de lajes
      let y = 0; for (let i = 0; i < 40 && y > alt(o, 0, -10 - i) + .4; i++) { const z = -10 - i; y -= .5;
        for (const x of [-1, 0, 1]) { const f = Math.floor(y); for (let q = f; q > Math.max(alt(o, x, z), -18); q--) o.poe(x, q, z, 'cantaria');
        if (y % 1) o.poe(x, f + 1, z, 'laje_pedra'); for (let q = f + (y % 1 ? 2 : 1); q < f + 5; q++) o.poe(x, q, z, 0); } if (z < -20) break; }
        o.caixa(-1, 0, -9, 1, 0, -5, 'pedra_lisa');
    }); } };

  Reg.obra.casa_bruxa = { r: 15, nasce: nasce(['pantano', 'lume', 'outono', 'umbral'], 340, .5, 10), faz(o, ctx) {
    const { rng } = ctx; o.em(0, 0, 0, int(rng, 0, 3), () => {
      kit.loteDisco(o, 0, 0, 11, 26); const W = 3, D = 3; kit.base(o, -W - 1, -D - 1, W + 1, D + 1, 0, 'cantaria_musgo');
      // três andares que vão entortando
      const v = [[0, 0], [1, 0], [0, 1]]; for (let i = 0; i < 3; i++) { const [dx, dz] = v[i], w = W + (i === 1 ? 1 : 0) - (i === 2 ? 1 : 0), y = i * 4;
        o.caixa(dx - w - (i ? 1 : 0), y, dz - w - (i ? 1 : 0), dx + w + (i ? 1 : 0), y, dz + w + (i ? 1 : 0), 'tabua_escura');
        o.oca(dx - w, y + (i ? 1 : 0), dz - w, dx + w, y + 3, dz + w, (x, q, z) => { const X = x - dx, Z = z - dz;
        return Math.abs(X) === w && Math.abs(Z) === w ? 'tronco_umbral' : i === 0 && q < 2 ? 'cantaria_musgo' : q - y === 2 && (X === 0 || Z === 0) ? (i === 1 ? 'vitral' : 'janela') : i === 1 ? 'pano_roxo' : 'enxaimel';
        }, 'tabua_escura'); }
      for (let y = 1; y <= 9; y++) { o.poe(-1, y, 2, 'escada_mao'); } o.poe(-1, 4, 2, 'escada_mao'); o.poe(-1, 8, 2, 'escada_mao');
      // chapéu de bruxa: cone fino que dobra
      kit.cone(o, 0, 12, 1, 5.6, 13, 'preta', 1.7, k => { const q = k * k * 4.4; return [Math.round(q), Math.round(-k * k * 1.5)]; });
        kit.disco(o, 0, 12, 1, 5.8, 'telha_preta', 2.2); kit.disco(o, 0, 13, 1, 3.6, 'pano_roxo', 2.6); o.poe(5, 25, 0, 'friso_dourado');
        o.poe(5, 24, 0, 'telha_preta'); o.poe(5, 23, 0, 'lanterna_azul');
      o.limpa(0, 1, -W, 0, 2, -W); o.poe(0, 3, -W, 'tronco_umbral'); o.poe(1, 2, -W, 'tronco_umbral'); o.poe(-1, 2, -W, 'tronco_umbral');
        o.poe(0, 3, -W - 1, 'lanterna_azul'); o.poe(1, 1, -W - 1, 'lanterna_abobora'); o.poe(-2, 1, -W - 1, 'lanterna_abobora'); o.poe(2, 1, 0, 'caldeirao');
        o.poe(2, 1, 2, 'estante'); o.poe(1, 1, 2, 'estante'); o.poe(2, 2, 2, 'estante'); o.poe(-2, 1, 0, 'mesa_runas'); o.poe(0, 1, 0, 'tapete');
        o.poe(-2, 1, -2, 'lampiao'); o.poe(3, 5, 2, 'cama'); o.poe(3, 5, 1, 'cama'); o.poe(-1, 5, -2, 'estante'); o.poe(0, 5, -2, 'lampiao');
        kit.bau(o, 1, 9, 2, 'raro'); o.poe(0, 9, 0, 'lampiao'); o.poe(-1, 9, 0, 'teia');
        for (let q = 1; q < 13; q++) o.poe(-W - 1, q, 1, q < 9 ? 'cantaria_musgo' : 'cantaria'); o.poe(-W - 1, 13, 1, 'laje_pedra');
        o.marca('luz_fx', -W - 1, 14, 1, { tipo: 'vapor' });
      // quintal torto
      for (let i = -9; i <= 9; i++) for (const [x, z] of [[i, -9], [i, 9], [-9, i], [9, i]]) if ((Math.abs(x) > 1 || z > 0) && rng() < .85) {
        const y = alt(o, x, z); o.poe(x, y + 1, z, 'cerca'); if (rng() < .1) o.poe(x, y + 2, z, 'lanterna_abobora'); } fogueira(o, 5, alt(o, 5, -5), -5);
        o.poe(5, alt(o, 5, -5) + 1, -5, 'caldeirao'); o.marca('luz_fx', 5, alt(o, 5, -5) + 2, -5, { tipo: 'magia' });
        for (let z = -7; z <= -4; z++) for (let x = -7; x <= -4; x++) { const y = alt(o, x, z); o.poe(x, y, z, 'terra');
        o.poe(x, y + 1, z, um(rng, ['cogumelo', 'cogumelo_lume', 'lavanda', 'lanterna_abobora', 'broto_umbral'])); }
      kit.arvore(o, 7, alt(o, 7, 5), 5, 'umbral', rng, 1.2); kit.arvore(o, -7, alt(o, -7, 6), 6, 'morta', rng, 1);
        kit.cogumelo(o, 6, alt(o, 6, 1) + 1, 1, 4, 2.6, 'chapeu_rubro', rng);
        kit.trilha(o, [[0, -W - 1], [1, -7], [0, -14]], 1.6, ['cantaria_musgo', 'caminho'], rng);
        o.marca('npc', 2, 1, -W - 2, { papel: 'alquimista', reino: 'sylva' });
        kit.espalha(o, rng, 5, 14, 60, ['samambaia', 'cogumelo', 'cogumelo_lume', 'relva_alta']);
    }); } };

  Reg.obra.termas = { r: 20, nasce: nasce(['cerejeiras', 'outono', 'boreal'], 380, .45, 16), faz(o, ctx) {
    const { rng } = ctx; o.em(0, 0, 0, int(rng, 0, 3), () => {
      kit.loteDisco(o, 0, 0, 17, 9);
        for (let z = -16; z <= 16; z++) for (let x = -16; x <= 16; x++) if (Math.hypot(x, z) < 16.5) kit.base(o, x, z, x, z, 0, 'capim', 8);
      // três tanques encadeados, cada um meio degrau mais baixo que a pedra em volta
      const T0 = [[-4, 2, 5.6, 4.6], [5, 5, 4.4, 3.8], [3, -4, 3.6, 3]];
        for (const [cx, cz, rx, rz] of T0) for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) {
        const d = Math.hypot(x / rx, z / rz) + (h01(cx + x, 2, cz + z, 5) - .5) * .16; if (d < 1) { o.poe(cx + x, 0, cz + z, 'agua');
        o.poe(cx + x, -1, cz + z, d < .7 ? 'agua' : 'pedra_lisa'); o.poe(cx + x, -2, cz + z, 'rocha'); o.poe(cx + x, 1, cz + z, 0);
        } else if (d < 1.32 && o.pega(cx + x, 0, cz + z) !== ID.agua) { const g = h01(cx + x, 7, cz + z, 5); o.poe(cx + x, 0, cz + z, 'pedra_lisa');
        if (g < .34) o.poe(cx + x, 1, cz + z, g < .12 ? 'rocha_musgo' : 'laje_pedra'); } }
      // pedra da cascata
      for (let z = 5; z <= 11; z++) for (let x = -11; x <= -2; x++) { const h = 6.5 - Math.hypot(x + 6.5, (z - 9) * 1.5) + h01(x, 4, z, 3) * 1.4;
        for (let y = 0; y <= h; y++) o.poe(x, y, z, h01(x, y, z, 5) < .35 ? 'rocha_musgo' : 'rocha'); } for (let y = 5; y >= 0; y--) { const z = 6 + (y >> 1);
        o.poe(-6, y, z, 'agua'); o.poe(-5, y, z, 'agua'); if (y > 0) for (let q = 5; q < z; q++) { o.poe(-6, y, q, 0); o.poe(-5, y, q, 0); } }
        kit.arvore(o, -9, 3, 10, 'rubro', rng, .8); o.marca('luz_fx', -5, 1, 5, { tipo: 'vapor' });
        for (const [x, z] of [[-6, 1], [-2, 3], [5, 5], [3, -4]]) o.marca('luz_fx', x, 1, z, { tipo: 'vapor' });
      // vestiário
      o.em(12, 0, -5, 3, () => { const W = 4, D = 3; kit.base(o, -W, -D, W, D, 0, 'tabua_escura'); o.caixa(-W - 1, 0, -D - 1, W + 1, 0, D + 1, 'tabua_escura');
        o.oca(-W, 0, -D, W, 3, D, (x, y, z) => (x + 40) % 4 === 0 || Math.abs(x) === W && Math.abs(z) === D ? 'tabua_escura' : y === 1 ? 'tabua' : 'shoji',
        'tatame'); kit.irimoya(o, -W, -D, W, D, 2, 'preta', 'x', 2); o.limpa(-1, 1, -D, 1, 2, -D); for (const x of [-1, 0, 1]) o.poe(x, 3, -D - 1, 'noren');
        o.poe(-3, 1, 2, 'estante'); o.poe(-2, 1, 2, 'vaso'); o.poe(3, 1, 2, 'lampiao'); o.poe(3, 1, 1, 'barril');
        o.marca('npc', 2, 1, 0, { papel: 'estalajadeiro', reino: 'hana' }); });
      // cerca de bambu e torii de entrada
      for (let a = 0; a < 200; a++) { const t = a / 200 * 6.283, x = Math.round(Math.cos(t) * 15.5), z = Math.round(Math.sin(t) * 15.5);
        if (Math.abs(x) < 4 && z < 0) continue; const y = Math.max(0, alt(o, x, z)); for (let q = 1; q <= 3; q++) o.poe(x, y + q, z, 'bambu'); }
        kit.torii(o, 0, 0, -15, 3, 6); kit.trilha(o, [[0, -19], [0, -14], [0, -8], [8, -7]], 2.2, ['cascalho', 'calcamento'], rng);
        for (let z = -19; z <= -8; z++) if (o.pega(0, 0, z) < 0) o.poe(0, 0, z, 'calcamento');
        for (const [x, z] of [[-3, -12], [3, -12], [-12, -2], [11, 9], [0, 0]]) if (o.pega(x, 0, z) !== ID.agua) { o.poe(x, 0, z, 'pedra_lisa');
        kit.poste(o, x, z, 'hana', 0); }
      kit.arvore(o, -11, 0, -7, 'cerejeira', rng, 1.2); kit.arvore(o, 11, 0, 11, 'cerejeira', rng, 1.1); kit.arvore(o, 1, 0, 13, 'rubro', rng);
        o.poe(-1, 1, -2, 'laje_madeira'); o.poe(-2, 1, -3, 'laje_madeira'); o.poe(-1, 1, -3, 'barril'); o.marca('luz_fx', -10, 6, -6, { tipo: 'petala' });
        o.marca('ninho', -4, 1, 1, { bicho: 'capivara', n: 4, r: 5, manso: 1 }); o.marca('ninho', 5, 1, 4, { bicho: 'capivara', n: 2, r: 3, manso: 1 });
        o.marca('npc', 1, 1, -6, { papel: 'monge', reino: 'hana' }); kit.bau(o, -8, 1, -4, 'comum');
        kit.espalha(o, rng, 4, 15, 50, ['relva_alta', 'petalas', 'petalas', 'lavanda', 'samambaia']);
    }); } };
})();
