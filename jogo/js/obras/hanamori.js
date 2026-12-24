// Isekai Sandbox — Hanamori, capital das cerejeiras: cidade em socalcos, túnel de torii, castelo-pagode, lago, fontes termais.
'use strict';
(() => {
  const L = 0, O = 1, S = 2, N = 3, REINO = 'hana';                                             // lado ALTO das rampas: +x −x +z −z
  const FR = [[0, 1], [-1, 0], [0, -1], [1, 0]], LA = [[1, 0], [0, 1], [-1, 0], [0, -1]];       // frente e lado de uma casa girada r quartos de volta
  const FLORES = ['lavanda', 'flor_branca', 'flor_azul', 'flor_rubra', 'flor_branca'];
  // Socalcos: distância ao centro do castelo → altura. O lado norte cai mais depressa.
  const CZ = -42, NIV = [[27, 24], [46, 16], [62, 10], [76, 5]];

  function acelera(o) {                              // mesma escrita de Obra.poe/pega, com chave numérica (ver solaria.js)
    const C = new Map(), { x: X0, y: Y0, z: Z0 } = o; let lk = -1, ls = null;
    const acha = (t, x, y, z, cria) => { const r = t[3], X = t[0] + X0 + (r === 0 ? x : r === 1 ? -z : r === 2 ? -x : z),
          Z = t[2] + Z0 + (r === 0 ? z : r === 1 ? x : r === 2 ? -z : -x), Y = y + t[1] + Y0; if (Y < 1 || Y > 250) return -1;
      const a = X >> 4, b = Z >> 4, c = Y >> 4, k = ((a + 4096) * 8192 + b + 4096) * 16 + c; if (k !== lk) { let s = C.get(k);
          if (!s) { const q = a + ',' + b + ',' + c; s = o.sec.get(q); if (!s) { if (!cria) return -1; o.sec.set(q, s = new Uint16Array(4096));
              } C.set(k, s); } lk = k; ls = s; } return (Y & 15) << 8 | (Z & 15) << 4 | X & 15; };
    o.poe = function (x, y, z, id) { if (id === null || id === undefined) return; if (typeof id === 'string') { const n = ID[id];
          if (n === undefined) throw new Error(`obra ${this.key}: bloco "${id}" não existe`); id = n;
          } const i = acha(this.t, Math.round(x), Math.round(y), Math.round(z), true); if (i < 0) return; ls[i] = GIRA[this.t[3]][id] + 1; this.n++; };
    o.pega = function (x, y, z) { const i = acha(this.t, Math.round(x), Math.round(y), Math.round(z), false); return i < 0 ? -1 : ls[i] - 1; };
    o.novo = function (x, y, z, id) { if (this.pega(x, y, z) === -1) this.poe(x, y, z, id); };      // só onde a obra ainda não escreveu nada (nem ar)
    // coluna de um bloco só, sem giro: enche patamares e abre espaço bem mais rápido
    o.col = function (x, z, y0, y1, id) { const X = x + X0, Z = z + Z0, v = id + 1, a = X >> 4, b = Z >> 4, j = (Z & 15) << 4 | X & 15;
        let Y = Math.max(1, y0 + Y0); const F = Math.min(250, y1 + Y0); this.n += Math.max(0, F - Y + 1);
        while (Y <= F) { const c = Y >> 4, k = ((a + 4096) * 8192 + b + 4096) * 16 + c; let s = C.get(k); if (!s) { const q = a + ',' + b + ',' + c;
            s = this.sec.get(q); if (!s) this.sec.set(q, s = new Uint16Array(4096)); C.set(k, s);
            } for (const e = Math.min(F, c << 4 | 15); Y <= e; Y++) s[(Y & 15) << 8 | j] = v; } };
  }
  const varia = (a, b, p, c, q = 0) => { a = ID[a]; b = ID[b]; c = c ? ID[c] : b; return (x, y, z) => { const h = h01(x, y, z, 77);
        return h < p ? b : h < p + q ? c : a; }; };

  // cabe alguém de pé aqui? e a casa livre mais próxima, para ninguém nascer dentro de um poste
  const cabeGente = (o, x, y, z) => o.pega(x, y, z) <= 0 && o.pega(x, y + 1, z) <= 0 && SOLID[Math.max(0, o.pega(x, y - 1, z))] === 1;
  function vaga(o, x, y, z) { for (let r = 0; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a),
        Math.abs(b)) === r && cabeGente(o, x + a, y, z + b)) return [x + a, z + b]; return [x, z]; }
  // última passada: quem ficou dentro de um bloco vai para a casa livre mais próxima
  function ajeita(o) { for (const m of o.marcas) { if (m.t !== 'npc' && m.t !== 'soldado') continue;
        const x = Math.floor(m.x) - o.x, y = Math.round(m.y) - o.y, z = Math.floor(m.z) - o.z, b = o.pega(x, y, z), c = o.pega(x, y + 1, z);
        if ((b > 0 && SOLID[b]) || (c > 0 && SOLID[c])) { const [X, Z] = vaga(o, x, y, z); m.x += X - x; m.z += Z - z; } } }

  // ---------- natureza ----------
  function copa(o, cx, cy, cz, r, ry, id) { const R = Math.ceil(r), H = Math.ceil(ry); id = ID[id]; const e = Math.max(.12, .5 / r);
      for (let y = -H; y <= H; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
        const d = Math.sqrt((x * x + z * z) / (r * r) + (y < 0 ? y * y * 1.7 : y * y) / (ry * ry)) + (h01(cx + x, cy + y, cz + z, 5) - .5) * e * 1.6;
        if (d <= 1 && d > 1 - 2.2 / r) o.novo(cx + x, cy + y, cz + z, id); } }
  // cerejeira de qualquer porte: k 1 = jardim (≈9 de altura), 2 = grande, 3.4 = ancestral
  function sakura(o, x, y, z, rd, k = 1, folha = 'folha_cerejeira') {
    const h = Math.round(4.2 * k + rd() * k), T = ID.cerejeira, r0 = k < 1.5 ? 0 : k * .72;
      for (let i = 0; i <= h; i++) { const r = r0 * (1 - i / h * .45) + (i < 2 * k ? r0 * .5 * (1 - i / (2 * k)) : 0); if (r < .8) o.poe(x, y + i, z, T);
        else o.disco(x + Math.round(Math.sin(i * .35) * k * .4), y + i, z, r, T); }
    if (k > 1.5) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rd() * .5;
        o.linha(x + Math.cos(a) * r0, y + 1, z + Math.sin(a) * r0, x + Math.cos(a) * k * 2.3, y - 1, z + Math.sin(a) * k * 2.3, T); }
    const n = Math.round(4 + k * 1.6), a0 = rd() * 6; for (let i = 0; i < n; i++) {
        const a = a0 + i / n * 6.283 + rd() * .5, q = k * (2.5 + rd() * 1.5), t = h + k * (.6 + rd() * 1.5), ex = Math.round(x + Math.cos(a) * q),
          ez = Math.round(z + Math.sin(a) * q), ey = Math.round(y + t); o.linha(x, y + h * .72, z, ex, ey, ez, T, k > 2.4 ? .9 : 0);
        copa(o, ex, ey + 1, ez, k * (1.7 + rd() * .5), k * (1.05 + rd() * .3), folha); }
    copa(o, x, Math.round(y + h + k * 1.7), z, k * 2.5, k * 1.6, folha); o.sombra.push([x, z, k * 5.2]);
  }
  function bambuzal(o, x, y, z, rd) { const h = 7 + (rd() * 6 | 0); for (let i = 0; i < h; i++) o.poe(x, y + i, z, 'bambu');
      for (let i = 0; i < 3; i++) { const [a, b] = DIR4[rd() * 4 | 0], q = h - 1 - i * 2 + (rd() * 2 | 0); o.novo(x + a, y + q, z + b, 'folha_betula');
        } o.novo(x, y + h, z, 'folha_betula'); }

  // ---------- peças ----------
  function lanternaPedra(o, x, y, z) { o.poe(x, y, z, 'cantaria_musgo'); o.poe(x, y + 1, z, 'poste_luz'); o.poe(x, y + 2, z, 'laje_pedra'); }
  // torii: vão livre 2l−1, altura h; g = pilares grossos
  function torii(o, x, y, z, l, h, g = 0) {
    const c = ID.laca, p = ID.tabua_escura; for (const s of [-1,
        1]) for (let a = 0; a <= g; a++) for (let b = 0; b <= g; b++) for (let i = 0; i <= h; i++) o.poe(x + s * (l + a), y + i, z + b, i < 1 + g ?
        'basalto' : c);
    for (let b = 0; b <= g; b++) { for (let a = -l - g - 1; a <= l + g + 1; a++) { o.poe(x + a, y + h - 2 - g, z + b, c); o.poe(x + a, y + h, z + b, c);
          } for (let a = -l - g - 2; a <= l + g + 2; a++) o.poe(x + a, y + h + 1, z + b, p);
        for (const s of [-1, 1]) { o.poe(x + s * (l + g + 2), y + h + 1, z + b, c); o.poe(x + s * (l + g + 3), y + h + 2, z + b, p);
          o.poe(x + s * (l + g + 2), y + h + 2, z + b, p); } }
    if (g) for (let i = h - 1 - g; i < h; i++) for (let b = 0; b <= g; b++) o.poe(x, y + i, z + b, 'friso_dourado');
      else o.poe(x, y + h - 1, z, 'friso_dourado');
  }
  // varal de lanternas entre dois postes (mesma linha x ou z)
  function varal(o, x0, z0, x1, z1, y, h = 5) { const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), dx = Math.sign(x1 - x0), dz = Math.sign(z1 - z0);
      for (const [x, z] of [[x0, z0], [x1, z1]]) { for (let i = 0; i < h; i++) o.poe(x, y + i, z, i ? 'cerca' : 'tabua_escura');
        o.poe(x, y + h, z, 'tabua_escura'); } for (let i = 1; i < n; i++) { o.poe(x0 + dx * i, y + h, z0 + dz * i, 'grade_ferro');
        if (i % 2 === 1 || n < 5) o.poe(x0 + dx * i, y + h - 1, z0 + dz * i, 'lanterna_papel'); } }
  function futon(o, x, y, z) { o.poe(x, y, z, 'cama'); o.marca('cama', x, y, z); }

  // ---------- casas de shoji ----------
  // Origem no centro da fachada (z=0), frente +z, y=0 = bloco da rua. O piso fica um degrau acima, com varanda de madeira.
  function casa(o, rd, c) {
    const { w, d, n = 1, telha = 'preta', tipo = 'casa' } = c, h = w >> 1, f = 1 - d, E = 'tabua_escura', p = n > 1 ? 5 : 0, T = 5 + p; const parede = 'reboco';
    for (let z = f; z <= 0; z++) for (let x = -h; x <= h; x++) { const lx = Math.abs(x) === h, lz = z === f || z === 0; o.poe(x, 0, z, 'cantaria');
        o.poe(x, 1, z, lx || lz ? E : (x + (z >> 1)) % 4 === 3 ? 'tatame' : 'tatame');
      for (let k = 0; k <= (n > 1 ? 1 : 0); k++) { const b = 1 + k * 5;
          for (let y = 1; y <= 3; y++) { const poste = (lx && (lz || (z - f) % 3 === 0)) || (lz && (x + h) % 3 === 0 && Math.abs(x) > 1) || (lz && lx);
            o.poe(x, b + y, z, !lx && !lz ? 0 : poste ? E : c.escura && y === 1 && z !== 0 ? 'tabua_escura' : z === 0 ? (y === 1 && k ? parede : 'shoji') :
              lx && y === 2 && (z - f) % 3 === 1 ? 'shoji' : lz && y === 2 && x % 3 === 0 ? 'shoji' : parede);
            } o.poe(x, b + 4, z, lx || lz ? E : k === 0 && n > 1 ? 'tabua_cerejeira' : (z - f) % 4 === 2 ? E : 0);
          } if (n > 1) { o.poe(x, 6, z, lx || lz ? E : 'tatame'); o.poe(x, 5, z, lx || lz ? E : 'tabua_cerejeira'); } }
    for (let x = -1; x <= 1; x++) { o.poe(x, 2, 0, 0); o.poe(x, 3, 0, 0); o.poe(x, 4, 0, E); }
    // varanda
    for (let x = -h; x <= h; x++) { o.poe(x, 1, 1, 'laje_escura'); if (Math.abs(x) > 1) {
          if (Math.abs(x) === h) for (let y = 2; y < 5; y++) o.poe(x, y, 2, y === 2 ? 'cerca' : 'cerca'); } } for (const x of [-h, h]) { o.poe(x, 1, 2, E); }
    for (let x = -h; x <= h; x++) o.poe(x, 1, 2, Math.abs(x) === h ? E : 'laje_escura');
    // beiral da frente e telhado
    if (n > 1) { for (let x = -h - 1; x <= h + 1; x++) { o.poe(x, 5, 2, `telha_${telha}_${N}`); o.poe(x, 6, 1, `telha_${telha}_${N}`); o.poe(x, 5, 1, E);
          } o.telhado(-h, f, h, 0, T + 1, telha, 'x', 1, parede); for (const s of [-1, 1]) for (const y of [T + 2 + (d >> 1)]) {
          o.poe(s * (h + 1), y, f + (d >> 1), 'friso_dourado'); } }
    else { o.telhado(-h, f, h, 1, T, telha, 'x', 1, parede);
        for (const s of [-1, 1]) o.poe(s * (h + 1), T + 1 + ((d + 1) >> 1), f + (d >> 1), 'friso_dourado'); }
    for (const x of [-2, 2]) o.poe(x, 4, 1, 'lanterna_papel'); if (tipo !== 'casa') { for (let x = -1; x <= 1; x++) o.poe(x, 4, 1, 'noren'); }
    // por dentro
    const x0 = -h + 1, x1 = h - 1, z0 = f + 1, mz = Math.round(f / 2);
    if (n > 1) { for (let i = 0; i < 5; i++) { o.poe(x1 - 5 + i, 2 + i, z0, 'escada_madeira_' + L);
          for (let y = 2; y < 2 + i; y++) o.poe(x1 - 5 + i, y, z0, y === 1 + i ? 'tabua' : 'caixote');
          if (i) { o.poe(x1 - 5 + i, 6, z0, i === 4 ? 'escada_madeira_' + L : 0);
            o.poe(x1 - 5 + i, 5, z0, i === 4 ? 'tabua' : i === 3 ? 'escada_madeira_' + L : 0);
            } } for (let i = 1; i < 4; i++) o.poe(x1 - 5 + i, 7, z0 + 1, 'cerca'); futon(o, x0, 7, z0 + 1); futon(o, x0 + 2, 7, z0 + 1);
        o.poe(x0, 7, -1, 'estante'); o.poe(x1, 7, -1, 'vaso'); o.poe(0, 9, mz, 'lanterna_papel'); o.caixa(-h, 10, mz, h, 10, mz, E); }
    o.poe(0, 4, mz, 'lanterna_papel'); if (n < 2) { o.caixa(-h, 5, mz, h, 5, mz, E); futon(o, x0, 2, z0); if (tipo !== 'armas') futon(o, x0 + 2, 2, z0); }
    if (tipo === 'casa') { o.poe(x0 + 1, 2, mz, 'laje_madeira'); o.poe(x0 + 2, 2, mz, 'laje_madeira');
        for (const [a, b] of [[0, 0], [1, 1], [2, -1]]) o.poe(x0 + a, 2, mz + b, a ? 'tapete' : 'tapete'); o.poe(x1, 2, -1, 'estante');
        o.poe(x1, 3, -1, 'vaso'); o.poe(x1, 2, mz, 'barril'); }
    else { for (let x = x0 + 1; x <= x1 - 1; x++) o.poe(x, 2, mz, x === x0 + 1 ? 0 : 'tabua_clara');
        const bens = { cha: ['vaso', 'lampiao', 'vaso'], doces: ['pano_branco', 'vaso', 'pano_vermelho'], sedas: ['pano_vermelho', 'pano_branco',
            'pano_roxo'], pocoes: ['cristal_rosa', 'vaso', 'cogumelo_lume'], armas: ['grade_ferro', 'lampiao', 'grade_ferro'] }[tipo] || ['vaso', 0, 'vaso'];
        bens.forEach((b, i) => b && b !== 'cogumelo_lume' && o.poe(-1 + i, 3, mz, b)); o.poe(x1, 2, -1, 'estante'); o.poe(x1, 3, -1, 'estante');
        if (tipo === 'armas') { o.poe(x1, 2, mz - 1, 'bigorna'); o.poe(x1, 2, mz - 2, 'forno'); o.poe(x1, 2, -1, 'bancada'); o.poe(x1, 3, -1, 'lampiao'); } if (tipo === 'pocoes') o.poe(x1, 2, mz - 1, 'caldeirao');
      o.marca('npc', 0, 2, mz - 1, { papel: { armas: 'ferreiro', pocoes: 'alquimista' }[tipo] || 'mercador', reino: REINO });
        o.marca('loja', 0, 2, mz + 1, { tipo: { cha: 'comida', doces: 'comida', sedas: 'roupas' }[tipo] || tipo }); }
  }

  // ---------- castelo-pagode: 5 andares; origem no centro, y=0 = topo do embasamento ----------
  function saia(o, a, b, y, fora, telha) {           // aba de telhado côncava: `fora` além da parede (a,b), subindo 3 até 2 para dentro
    const s0 = ID['telha_' + telha + '_0'], F = ID['telha_' + telha], G = ID.friso_dourado; const anel = (k, yy, rampa) => { const X = a + k, Z = b + k;
        for (let x = -X; x <= X; x++) for (const s of [-1, 1]) o.poe(x, yy, Z * s, !rampa || Math.abs(x) === X ? F : s0 + (s < 0 ? S : N));
        for (let z = -Z + 1; z < Z; z++) for (const s of [-1, 1]) o.poe(X * s, yy, z, !rampa ? F : s0 + (s < 0 ? L : O)); };
    anel(fora, y, 1); for (let k = fora - 1; k > 0; k--) anel(k, y, k === fora - 1 ? 0 : 0); anel(1, y + 1, 1); anel(0, y + 1, 0); anel(-1, y + 2, 1);
      const X = a + fora, Z = b + fora;
    for (const p of [-1, 1]) for (const q of [-1, 1]) { o.poe(X * p, y + 1, Z * q, F); o.poe((X - 1) * p, y + 1, Z * q, s0 + (p > 0 ? L : O));
        o.poe(X * p, y + 1, (Z - 1) * q, s0 + (q > 0 ? S : N)); o.poe(X * p, y + 2, Z * q, G); o.poe((X - 1) * p, y - 1, (Z - 1) * q, 'lanterna_papel'); }
    for (let x = -X + 2; x <= X - 2; x += 2) for (const s of [-1, 1]) o.poe(x, y - 1, (b + 1) * s, 'laca');
      for (let z = -Z + 2; z <= Z - 2; z += 2) for (const s of [-1, 1]) o.poe((a + 1) * s, y - 1, z, 'laca');
  }
  function pagode(o, rd) {
    const A = [12, 10, 8, 6, 4], B = [11, 9, 7, 5, 4], E = 'tabua_escura', G = 'friso_dourado',
        PED = varia('cantaria', 'pedra_lisa', .3, 'cantaria_rachada', .2);
    for (let i = 0; i <= 5; i++) { const q = 2 + (i >> 1);
        for (let z = -B[0] - q; z <= B[0] + q; z++) for (let x = -A[0] - q; x <= A[0] + q; x++) o.poe(x, -i, z, i === 0 ? (Math.abs(x) > A[0] ||
          Math.abs(z) > B[0] ? 'tabua' : E) : PED(x, i, z)); }
    for (let k = 0; k < 5; k++) { const a = A[k], b = B[k], y = k * 6;
      for (let z = -b; z <= b; z++) for (let x = -a; x <= a; x++) { const lx = Math.abs(x) === a, lz = Math.abs(z) === b;
          if (!lx && !lz) { o.poe(x, y, z, Math.abs(x) % 4 === 3 || Math.abs(z) % 6 === 5 ? E : 'tatame'); for (let q = 1; q < 6; q++) o.poe(x, y + q, z, 0);
            continue; } const pil = (lx && lz) || (lz ? Math.abs(x) % 4 === 0 && (k < 3 || x) : Math.abs(z) % 4 === 0 && (k < 3 || z)); o.poe(x, y, z, E);
          for (let q = 1; q < 6; q++) o.poe(x, y + q, z, q === 5 ? G : q === 4 ? (pil ? 'laca' : 'reboco') : pil ? 'laca' : q === 1 ? (k < 2 ? E :
            'reboco') : (lz ? Math.abs(x) % 4 === 2 || Math.abs(x) % 4 === 1 && k < 2 : Math.abs(z) % 4 === 2) ? 'shoji' : 'reboco'); }
      // varanda com guarda-corpo laqueado
      if (k) for (let x = -a - 1; x <= a + 1; x++) for (let z = -b - 1; z <= b + 1; z++) if (Math.abs(x) === a + 1 || Math.abs(z) === b + 1) if (o.pega(x, y,
          z) <= 0) o.poe(x, y, z, 'laca');
      if (k < 4) saia(o, a, b, y + 4, 3, 'preta');
      if (k < 4) { const s = k & 1 ? 1 : -1, xs = [s * (a - 3), s * (a - 4)]; o.escadas.push([xs, y]); }
    }
    // furos e degraus entre andares (depois das lajes)
    for (const [xs, y] of o.escadas) for (const x of xs) for (let i = 0; i < 6; i++) { const z = 3 - i; o.poe(x, y + 1 + i, z, 'escada_madeira_' + N);
        for (let q = Math.max(1, i - 1); q <= i; q++) o.poe(x, y + q, z, 'tabua_escura'); if (i > 1 && i < 5) o.poe(x, y + 6, z, 0);
        if (i > 2 && i < 5) o.poe(x, y + 5, z, i === 4 ? 'escada_madeira_' + N : 0); if (i === 5) { o.poe(x, y + 7, z, 0); } }
    for (const [xs, y] of o.escadas) { const m = Math.abs(xs[0]) > Math.abs(xs[1]) ? xs[1] : xs[0], g = m - Math.sign(m);
        for (let z = -1; z <= 2; z++) o.poe(g, y + 7, z, 'cerca'); }
    // cobertura: aba + duas águas com cumeeira dourada
    saia(o, 4, 4, 28, 3, 'preta'); o.telhado(-4, -3, 4, 3, 30, 'preta', 'x', 0, 'reboco'); for (let x = -4; x <= 4; x++) o.poe(x, 34, 0, 'telha_preta');
      for (const s of [-1, 1]) { o.poe(5 * s, 34, 0, G); o.poe(5 * s, 35, 0, G); o.poe(4 * s, 35, 0, G); o.poe(5 * s, 36, 0, 'bloco_ouro');
        o.poe(5 * s, 32, 0, G); } o.poe(0, 35, 0, 'laca'); for (let y = 36; y < 41; y++) o.poe(0, y, 0, y % 2 ? G : 'grade_ferro');
      o.poe(0, 41, 0, 'bloco_ouro');
    // empenas decorativas na frente e atrás
    for (const s of [-1, 1]) for (const [k, l] of [[0, 4], [2, 3]]) { const b = B[k], y = k * 6 + 5;
        for (let i = 0; i <= l + 1; i++) for (let z = b - 1; z <= b + 3; z++) for (const p of [-1, 1]) { const x = (l + 1 - i) * p;
          if (z < b + 3 || 1) { if (z === b + 2 && i <= l) for (let q = 0; q < i; q++) o.poe((l + 1 - i) * p, y + q, z * s, q === 0 && Math.abs(x) < 2 ? G :
              'reboco'); o.poe(x, y + i, z * s, i === l + 1 ? 'telha_preta' : 'telha_preta_' + (p < 0 ? L : O)); } } o.poe(0, y + l + 2, (b + 3) * s, G);
        o.poe(0, y + 1, (b + 3) * s, 'bloco_ouro'); o.poe(0, y + 2, (b + 3) * s, G); }
    // portas (sul no térreo; varanda no alto)
    for (let x = -2; x <= 2; x++) for (let y = 1; y < 4; y++) { o.poe(x, y, 11, 0); if (Math.abs(x) < 2) { o.poe(x, y, -11, 0);
          } } for (const x of [-3, 3]) for (let y = 1; y < 5; y++) o.poe(x, y, 11, 'laca'); for (let x = -2; x <= 2; x++) { o.poe(x, 4, 12, 'noren');
        } for (const [x, z] of [[0, 4], [0, -4], [4, 0], [-4, 0]]) for (let y = 25; y < 27; y++) o.poe(x, y, z, 0);
      for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.abs(x) === 5 || Math.abs(z) === 5) o.poe(x, 25, z, 'cerca');
    // térreo: salão do daimyo com biombo dourado e o selo
    for (let z = -2; z <= 14; z++) for (let x = -1; x <= 1; x++) if (z < 11 || z > 11) o.poe(x, 1, z, z > 13 ? null : 'tapete');
      o.caixa(-6, 1, -9, 6, 1, -6, 'laje_escura'); o.caixa(-5, 1, -9, 5, 1, -7, E);
      for (let x = -5; x <= 5; x++) for (let y = 2; y < 5; y++) o.poe(x, y, -9, Math.abs(x) === 5 ? 'laca' : Math.hypot(x, y - 3) < 1.6 ? 'pano_vermelho' :
        'pano_dourado'); o.poe(0, 2, -7, 'tapete'); for (const s of [-1, 1]) {
        for (let z = -8; z <= -4; z++) for (let y = 1; y < 4; y++) if (z % 4 || y < 3) o.poe(11 * s, y, z, (z + y) % 5 === 0 ? 'pano_vermelho' :
          'pano_dourado'); for (const z of [-2, 6]) { o.poe(8 * s, 1, z, 'laje_escura'); o.poe(8 * s, 1, z + 1, 'tapete'); o.poe(8 * s, 1, z - 1, 'tapete');
          } for (const z of [4, -4, 8]) o.poe(s * (z === 8 ? 5 : 7), 4, z === 8 ? 10 : z === 4 ? -10 : -10, z === 8 ? 'estandarte_hana' : null);
        for (const x of [6, 9]) { o.poe(x * s, 3, -10, 'estandarte_hana'); } o.poe(10 * s, 1, 9, 'vaso'); o.poe(10 * s, 1, 7, 'cerca');
        o.poe(10 * s, 2, 7, 'lampiao'); } for (const x of [-4, 4]) { o.poe(x, 2, -8, 'vaso'); o.poe(x * 2, 1, -9, 'poste_luz');
        o.poe(x * 2, 2, -9, 'laje_escura'); } o.disco(0, 0, 2, 3.4, (x, y, z, d) => d > 2.5 ? ID.friso_dourado : ID.laca);
      for (let z = 0; z <= 4; z++) for (let x = -1; x <= 1; x++) o.poe(x, 1, z, 0); o.poe(0, 1, 2, 'selo'); o.marca('selo', 0, 1, 2, { reino: REINO });
      for (const [x, z] of [[3, 5], [-3, 5], [3, -1], [-3, -1]]) { o.poe(x, 1, z, 'cerca'); o.poe(x, 2, z, 'lampiao'); }
    o.marca('npc', 0, 2, -7, { quem: 'daimyo_ren', reino: REINO }); for (const s of [-1, 1]) { o.marca('soldado', 4 * s, 1, -4, {
          reino: REINO, posto: 'parado' }); o.marca('soldado', 4 * s, 1, 13, { reino: REINO, posto: 'parado' });
        o.marca('npc', 5 * s, 1, 3, { papel: s < 0 ? 'nobre' : 'sabio', reino: REINO }); for (const z of [-3, 5]) { o.poe(5 * s, 5, z, 'lanterna_papel'); } }
    // andares de cima: armaria, biblioteca, capela, mirante
    for (let z = -7; z <= 7; z += 2) { o.poe(-9, 7, z, 'grade_ferro'); o.poe(-9, 8, z, 'grade_ferro'); } for (const x of [-3, 1]) { o.poe(x, 7, -6, 'cerca');
        o.poe(x, 8, -6, 'feno'); o.poe(x, 9, -6, 'bambu'); } o.poe(0, 11, 0, 'lanterna_papel'); o.poe(0, 10, 6, 'lanterna_papel'); o.poe(0, 11, 6, E);
      o.marca('npc', 2, 7, 4, { papel: 'nobre', reino: REINO }); o.poe(8, 7, 7, 'bau'); o.marca('bau', 8, 7, 7, { saque: 'comum' });
    for (let x = -6; x <= 6; x += 2) for (let y = 13; y < 16; y++) o.poe(x, y, -6, 'estante'); o.poe(3, 13, 4, 'laje_madeira');
      o.poe(2, 13, 4, 'laje_madeira'); o.poe(0, 17, 0, 'lanterna_papel'); o.poe(0, 19, -4, 'altar'); for (const x of [-2, 2]) o.poe(x, 19, -4, 'vaso');
      o.poe(0, 23, 0, 'lanterna_papel'); o.marca('luz_fx', 0, 20, -4, { tipo: 'magia' }); o.marca('npc', 1, 19, -1, { papel: 'monge', reino: REINO });
    o.poe(-3, 25, 3, 'bau'); o.marca('bau', -3, 25, 3, { saque: 'epico' }); o.marca('segredo', 0, 25, 2); o.poe(0, 29, 0, 'lanterna_papel');
      o.caixa(-3, 30, 0, 3, 30, 0, E);
  }

  // ---------- a cidade ----------
  Reg.obra.hanamori = { r: 100, faz(o, ctx) {
    acelera(o); o.sombra = []; o.escadas = []; const rd = ctx.rng, D = 201, ix = (x, z) => (x + 100) * D + z + 100, oc = new Uint8Array(D * D),
        nv = new Int8Array(D * D).fill(-1), ru = ctx.gen.a, CAPIM = ID.capim, TERRA = ID.terra;
    const MURO = varia('cantaria', 'cantaria_musgo', .3, 'pedra_lisa', .16), TRILHA = varia('calcamento', 'cantaria', .2, 'cantaria_musgo', .12),
        DG = new Float32Array(D * D);
    for (let x = -100; x <= 100; x++) for (let z = -100; z <= 100; z++) { const n = CZ - z, q = n > 20 ? 26 + (n - 20) * 2.1 : n > 0 ? n * 1.3 : n;
        DG[ix(x, z)] = Math.sqrt(x * x + q * q) + ru.n2(x * .035 + 7, z * .035) * 5 * smooth(9, 26, Math.abs(x)); }
    const dist = (x, z) => DG[ix(x, z)], nivel = d => d <= 27 ? 24 : d <= 46 ? 16 : d <= 62 ? 10 : d <= 76 ? 5 : 0,
        lago = (x, z) => ((x - 3) / 33) ** 2 + ((z - 67) / 11.5) ** 2 + ru.n2(x * .07, z * .07 + 30) * .16;
    const marca = (x0, z0, x1, z1, v) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let z = Math.min(z0, z1); z <= Math.max(z0,
          z1); z++) oc[ix(x, z)] = v; };
    // --- socalcos e lago ---
    for (let x = -92; x <= 92; x++) for (let z = -90; z <= 92; z++) {
      const R = Math.hypot(x, z); if (R > 92) continue; const d = dist(x, z), y = nivel(d), i = ix(x, z); if (y === 0 && R > 84) continue; nv[i] = y;
      if (y === 0) { const l = lago(x, z); if (l < 1) { oc[i] = 3; const f = l < .55 ? -4 : l < .8 ? -3 : -2; o.poe(x, f, z, l < .6 ? 'areia' : 'cascalho');
            o.col(x, z, f + 1, 0, 8); o.col(x, z, 1, 3, 0); if (h01(x, 1, z, 3) < .07 && Math.abs(x) > 4) o.poe(x, 1, z, 'ninfeia');
            else if (l > .9 && h01(x, 2, z, 3) < .22) o.poe(x, 0, z, 'rocha_musgo'); continue; } if (l < 1.22) { oc[i] = 3;
            if (h01(x, 4, z, 3) < .3) o.poe(x, 1, z, h01(x, 5, z, 3) < .5 ? 'junco' : 'relva_alta'); } }
      let borda = 99; for (const [r, a] of NIV) if (a <= y && r >= d) { borda = r - d; break;
          } const viz = y && (nivel(dist(x + 1, z)) < y || nivel(dist(x - 1, z)) < y || nivel(dist(x, z + 1)) < y || nivel(dist(x, z - 1)) < y ||
          nivel(dist(x + 1, z + 1)) < y || nivel(dist(x - 1, z + 1)) < y);
      if (viz || borda < 1.8) for (let q = 1; q < y; q++) o.poe(x, q, z, MURO(x, q, z)); else if (y) o.col(x, z, 1, y - 1, TERRA);
        o.poe(x, y, z, viz ? 'cantaria' : CAPIM); o.col(x, z, y + 1, y + 3, 0); if (viz) { oc[i] = 3; if ((x + z) % 7 === 0) o.poe(x, y + 1, z, 'cantaria');
          else if (z > -60) o.poe(x, y + 1, z, 'cerca'); }
      // ruas de cada socalco
      if (!oc[i] && z > -62 && ((y === 5 && borda < 5.2) || (y === 10 && borda < 5.2) || (y === 16 && borda < 5.2 && z > -28))) oc[i] = 1;
        if (y === 0 && !oc[i] && d < 81.5 && z > -40) oc[i] = 1;
    }
    // --- riacho: nasce no jardim do castelo e desce em quedas até o lago ---
    { let ant = -1; for (let z = -26; z <= 60; z++) { const xc = Math.round(24 + Math.sin(z * .13) * 2.4), y = nivel(dist(xc, z));
          for (let a = -2; a <= 2; a++) { const x = xc + a, i = ix(x, z); if (lago(x, z) < 1) continue; const b = Math.abs(a) === 2; oc[i] = 3;
            if (b) { o.poe(x, y, z, h01(x, 1, z, 6) < .5 ? 'rocha_musgo' : 'capim'); if (o.pega(x, y + 1, z) === ID.cerca) o.poe(x, y + 1, z, 0);
              if (h01(x, 8, z, 6) < .3) o.poe(x, y + 1, z, 'samambaia'); continue; } o.poe(x, y - 1, z, 'cascalho'); o.poe(x, y, z, 8);
            for (let q = 1; q < 4; q++) o.poe(x, y + q, z, 0); if (ant > y) { for (let q = y; q <= ant; q++) o.poe(x, q, z, 8);
              } } if (ant > y) o.marca('luz_fx', xc, y + 1, z + 1, { tipo: 'vapor' }); ant = y; }
      // pontes das ruas sobre o riacho
      for (const [z0, y] of [[1, 16], [17, 10], [31, 5], [37, 0]]) for (let x = 19; x <= 29; x++) for (let z = z0 - 1; z <= z0 + 1; z++) {
          const c = Math.abs(x - 24), al = c < 3 ? 1 : c < 4 ? .5 : 0; if (nivel(dist(x, z)) !== y) continue;
          if (al === 1) { o.poe(x, y + 1, z, 'tabua_cerejeira'); if (z !== z0) o.poe(x, y + 2, z, c === 2 ? 'laca' : 'cerca');
            } else if (al) { o.poe(x, y + 1, z, 'laje_madeira'); } if (al) for (let q = 2; q < 5; q++) if (z === z0) o.poe(x, y + q, z, 0); } }
    // --- caminho de entrada, ponte arqueada, escadaria com o túnel de torii ---
    const passo = (z, y, meio) => { for (let x = -4; x <= 4; x++) { const b = Math.abs(x) === 4;
          for (let q = Math.max(0, y - 6); q <= y; q++) o.poe(x, q, z, b ? MURO(x, q, z) : TRILHA(x, q, z));
          if (meio && !b) o.poe(x, y + 1, z, 'laje_pedra'); else if (b) o.poe(x, y + 1, z, meio ? 'laje_pedra' : 0);
          for (let q = 2; q < 9; q++) o.poe(x, y + q, z, 0); if (!meio && !b) o.poe(x, y + 1, z, 0); oc[ix(x, z)] = 3;
          } for (const x of [-5, 5]) oc[ix(x, z)] = 3; };
    { let y = 0, z = 45, k = 0; for (const [sobe, patamar] of [[5, 4], [5, 4], [6, 4], [8, 0]]) { for (let i = 0; i < sobe * 2; i++, z--) {
            passo(z, y + (i >> 1) + (i & 1), !(i & 1)); if (k++ % 3 === 1) torii(o, 0, y + (i >> 1) + 1, z, 4, 7); } y += sobe;
          for (let i = 0; i < patamar; i++, z--) { passo(z, y, 0); for (const x of [-4, 4]) o.poe(x, y + 1, z, 0);
            } if (patamar) for (const x of [-6, 6]) if (nv[ix(x, z + 2)] === y) lanternaPedra(o, x, y + 1, z + 2); } }
    for (let z = 46; z <= 99; z++) for (let x = -4; x <= 4; x++) { if (lago(x, z) < 1 || (z > 55 && z < 79)) continue; const y = z > 84 ? o.chao(x, z) : 0;
        if (y < -6 || y > 9) continue; o.poe(x, y, z, Math.abs(x) === 4 ? 'cantaria' : TRILHA(x, y, z)); for (let q = 1; q < 6; q++) o.poe(x, y + q, z, 0);
        if (z <= 84) oc[ix(x, z)] = 1; }
    { const c = 67, H = 3.2, R = 12; for (let z = c - R; z <= c + R; z++) {
          const t = (z - c) / R, q = Math.round(H * (1 - t * t) * 2) / 2, y = Math.floor(q); for (let x = -3; x <= 3; x++) { const b = Math.abs(x) === 3;
            oc[ix(x, z)] = 3; for (let e = 1; e < 8; e++) o.poe(x, e, z, 0); if (b) { o.poe(x, y, z, 'laca'); o.poe(x, y + 1, z, 'laca');
              if ((z - c) % 4 === 0) { o.poe(x, y + 2, z, 'laca'); o.poe(x, y + 3, z, Math.abs(z - c) === 12 || z === c ? 'poste_luz' : 'friso_dourado');
                } else o.poe(x, y + 2, z, 'cerca'); } else { o.poe(x, y, z, y ? 'tabua_cerejeira' : lago(x, z) < 1 ? 'tabua_cerejeira' : TRILHA(x, y, z));
              if (q > y) o.poe(x, y + 1, z, 'laje_madeira');
              } if (y > 0 && Math.abs(z - c) % 8 === 4 && Math.abs(x) === 2) for (let e = -4; e < y; e++) o.poe(x, e, z, 'laca'); } } }
    torii(o, 0, Math.max(0, o.chao(0, 89)) + 1, 89, 7, 12, 1); torii(o, -20, -2, 66, 4, 10, 1);
      for (const z of [84, 81, 54, 50]) for (const x of [-6, 6]) lanternaPedra(o, x, 1, z); marca(-6, 46, 6, 56, 1); marca(-16, 46, 16, 53, 1);
    // praça ao pé da escadaria
    for (let x = -16; x <= 16; x++) for (let z = 45; z <= 54; z++) if (o.pega(x, 0, z) === CAPIM && Math.abs(x) > 4) o.poe(x, 0, z, TRILHA(x, 0, z));
      o.disco(-11, 0, 50, 2.6, 'azulejo_safira'); o.poe(-11, 1, 50, 'cantaria'); o.poe(-11, 2, 50, 'pedra_viagem');
      for (const [a, b] of DIR4) o.poe(-11 + a * 2, 1, 50 + b * 2, 'ponta_rosa'); o.marca('viagem', -11, 2, 50, { lugar: 'hanamori' });
      for (let x = 9; x <= 11; x++) for (let y = 2; y < 4; y++) o.poe(x, y, 46, 'quadro_missoes');
      for (const x of [8, 12]) for (let y = 1; y < 5; y++) o.poe(x, y, 46, 'laca'); for (let x = 7; x <= 13; x++) { o.poe(x, 5, 46, 'telha_preta');
        o.poe(x, 5, 47, 'telha_preta_' + N); o.poe(x, 5, 45, 'telha_preta_' + S); } o.marca('npc', 10, 1, 48, { papel: 'guilda', reino: REINO });
    // --- castelo ---
    for (let i = 0; i < 10; i++) { const z = -20 - i; for (let x = -4; x <= 4; x++) { const y = 24 + (i >> 1);
          for (let q = 25; q <= y; q++) o.poe(x, q, z, MURO(x, q, z)); if (Math.abs(x) === 4) { o.poe(x, y + 1, z, 'cantaria');
            o.poe(x, y + 2, z, i % 4 === 1 ? 'poste_luz' : 'laje_pedra'); } else o.poe(x, y + 1, z, i & 1 ? TRILHA(x, y, z) : 'laje_pedra'); } }
    o.em(0, 29, -44, 0, () => pagode(o, rd)); marca(-27, -70, 27, -15, 3);
      for (let z = -30; z < -28; z++) for (let x = -3; x <= 3; x++) { o.poe(x, 29, z, 'tabua'); for (let y = 30; y < 33; y++) o.poe(x, y, z, 0);
        } for (let z = -19; z <= -15; z++) for (let x = -3; x <= 3; x++) { o.poe(x, 24, z, TRILHA(x, 1, z)); o.limpa(x, 25, z, x, 28, z); }
    // jardim de pedra a oeste do castelo, lago das carpas a leste
    for (let x = -26; x <= -17; x++) for (let z = -50; z <= -30; z++) { if (nv[ix(x, z)] !== 24 || nivel(dist(x - 2, z)) !== 24) continue;
        o.poe(x, 24, z, 'areia'); const r = Math.min(Math.hypot(x + 21, z + 44), Math.hypot(x + 20, z + 35)); if (r < 1.6) { o.poe(x, 25, z, 'rocha_musgo');
          if (r < 1) o.poe(x, 26, z, 'rocha_musgo'); } else if (r < 2.6) o.poe(x, 24, z, 'musgo');
        else if ((r | 0) % 2 === 0) o.poe(x, 24, z, 'arenito_liso'); }
    for (let x = 16; x <= 26; x++) for (let z = -46; z <= -26; z++) if (Math.hypot((x - 21) / 4.2, (z + 35) / 8.5) < 1 && nivel(dist(x + 2, z)) === 24) {
        o.poe(x, 24, z, 8); o.poe(x, 23, z, 8); o.poe(x, 22, z, 'cascalho'); if (h01(x, 1, z, 2) < .15) o.poe(x, 25, z, 'ninfeia'); }
    for (const [x, z, k] of [[14, -22, 1.4], [-15, -24, 1.5], [21, -50, 1.2], [-21, -52, 1.2]]) if (nv[ix(x, z)] > 0) sakura(o, x, nv[ix(x, z)] + 1, z, rd, k);
    // --- fontes termais (leste, y 16) e dojo (oeste, y 16) ---
    const grande = (x, z, r, w, d, fn) => { const F = FR[r], A = LA[r], y = nv[ix(x, z)];
        for (let a = -(w >> 1) - 1; a <= (w >> 1) + 1; a++) for (let b = -d; b <= 2; b++) {
          const X = x + A[0] * a + F[0] * b, Z = z + A[1] * a + F[1] * b, i = ix(X, Z); oc[i] = b > 0 ? 1 : 2;
          if (nv[i] !== y) { for (let q = Math.min(0, y); q <= y; q++) o.poe(X, q, Z, q === y ? CAPIM : MURO(X, q, Z));
            } for (let q = 1; q < 9; q++) o.poe(X, y + q, Z, 0); } o.em(x, y, z, r, fn); };
    { const Y = 16, cx = 37, cz = -36; marca(27, -52, 46, -20, 3); for (let x = 26; x <= 48; x++) for (let z = -54; z <= -20; z++) {
          if (nivel(dist(x, z)) !== Y) continue; const l = Math.hypot((x - cx) / 6, (z - cz) / 9) + ru.n2(x * .15, z * .15) * .18,
            l2 = Math.hypot((x - 36) / 3.4, (z + 49) / 3); if (Math.min(l, l2) < 1) { o.poe(x, Y - 2, z, 'pedra_lisa');
            o.poe(x, Y - 1, z, l > .82 && l2 > .7 ? 'pedra_lisa' : 8); o.poe(x, Y, z, 8); o.poe(x, Y + 1, z, 0);
            if (l < .5 && h01(x, 1, z, 4) < .12) o.marca('luz_fx', x, Y + 1, z, { tipo: 'vapor' });
            } else if (Math.min(l, l2) < 1.24) { o.poe(x, Y, z, 'rocha_musgo');
            if (h01(x, 2, z, 4) < .3) o.poe(x, Y + 1, z, h01(x, 3, z, 4) < .5 ? 'rocha' : 'rocha_musgo');
            } else if (o.pega(x, Y + 1, z) === 0) { o.poe(x, Y, z, h01(x, 4, z, 4) < .6 ? 'pedra_lisa' : 'cascalho'); } }
      o.esfera(cx, Y, cz - 1, 1.9, 'rocha_musgo'); o.poe(cx, Y + 2, cz - 1, 'lanterna_azul'); o.poe(cx, Y + 2, cz - 1, 'poste_luz');
        o.poe(cx, Y + 3, cz - 1, 'laje_pedra'); for (const z of [-44, -28]) o.marca('luz_fx', cx, Y + 1, z, { tipo: 'vapor' });
        o.marca('luz_fx', 36, Y + 1, -49, { tipo: 'vapor' }); o.marca('ninho', cx + 2, Y + 1, cz + 3, { bicho: 'capivara', n: 5, r: 6 });
        for (let z = -46; z <= -24; z++) if (z % 2 && nivel(dist(28, z)) === Y) for (let y = 1; y < 4; y++) o.poe(28, Y + y, z, 'bambu');
        o.marca('npc', 32, Y + 1, -27, { papel: 'curandeiro', reino: REINO }); lanternaPedra(o, 32, Y + 1, -42); lanternaPedra(o, 43, Y + 1, -30); }
    grande(35, -13, 0, 11, 8, () => { casa(o, rd, { w: 11, d: 8, n: 1, tipo: 'cha', telha: 'verde' }); for (let x = -1; x <= 1; x++) { o.poe(x, 2, -7, 0);
          o.poe(x, 3, -7, 0); } });
    grande(-33, -34, 3, 17, 13, () => dojo(o));
    function dojo(o) { const h = 8, f = -12, E = 'tabua_escura'; for (let z = f; z <= 0; z++) for (let x = -h; x <= h; x++) {
          const lx = Math.abs(x) === h, lz = z === f || z === 0, pil = (lx && lz) || (lz && x % 4 === 0) || (lx && z % 4 === 0); o.poe(x, 0, z, 'cantaria');
          o.poe(x, 1, z, lx || lz ? E : Math.abs(x) > 5 || z < f + 3 ? 'tabua_cerejeira' : 'tatame');
          for (let y = 2; y < 7; y++) o.poe(x, y, z, lx || lz ? (pil ? 'laca' : y === 2 || y === 6 ? E : 'shoji') : 0);
          } for (let x = -1; x <= 1; x++) for (let y = 2; y < 5; y++) o.poe(x, y, 0, 0);
        for (let x = -h; x <= h; x++) for (let z = 1; z <= 2; z++) o.poe(x, 1, z, 'laje_escura');
      o.telhado4(-h, f, h, 2, 7, 'preta', 1, 4); o.telhado(-h + 3, f + 3, h - 3, -1, 11, 'preta', 'x', 0, 'reboco');
        for (const s of [-1, 1]) { o.poe(6 * s, 15, -5, 'friso_dourado'); for (let y = 2; y < 7; y++) o.poe(h * s, y, 2, 'laca');
          o.poe(3 * s, 6, 1, 'lanterna_papel'); } for (let x = -1; x <= 1; x++) o.poe(x, 5, 1, 'noren');
        for (let x = -5; x <= 5; x += 2) { o.poe(x, 3, f + 1, 'grade_ferro'); o.poe(x, 2, f + 1, 'tabua_escura'); } o.poe(0, 2, f + 1, 'altar');
        o.poe(0, 4, f + 1, 'estandarte_hana'); for (const x of [-6, 6]) { o.poe(x, 2, -4, 'cerca'); o.poe(x, 3, -4, 'feno'); o.poe(x, 4, -4, 'bambu');
          } for (const x of [-3, 3]) { o.poe(x, 6, -6, 'lanterna_papel'); o.poe(x, 7, -6, E); } o.caixa(-7, 7, -6, 7, 7, -6, E); o.poe(-7, 2, -11, 'bau');
        o.marca('bau', -7, 2, -11, { saque: 'raro' }); o.marca('npc', 0, 2, -9, { papel: 'sabio', reino: REINO });
        o.marca('npc', -3, 2, -5, { papel: 'aldeao', reino: REINO }); o.marca('npc', 3, 2, -5, { papel: 'aldeao', reino: REINO }); }
    // --- hospedaria, casa de chá no lago ---
    grande(27, 47, 0, 13, 11, () => { casa(o, rd, { w: 13, d: 10, n: 2, tipo: 'doces' }); futon(o, 1, 7, -7); futon(o, -1, 7, -7);
        o.marca('npc', 3, 2, -2, { papel: 'estalajadeiro', reino: REINO }); });
    o.em(-22, 0, 59, 0, () => { for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { oc[ix(-22 + x, 59 + z)] = 2;
          const b = Math.max(Math.abs(x), Math.abs(z)); o.poe(x, 1, z, b === 5 ? 'tabua_escura' : 'tatame'); for (let y = 2; y < 8; y++) o.poe(x, y, z, 0);
          if (b === 5 && Math.abs(x) === 5 && Math.abs(z) === 5) { for (let y = -4; y < 6; y++) o.poe(x, y, z, y === 1 ? 'tabua_escura' : 'laca');
            } else if (b === 5 && !(z === -5 && Math.abs(x) < 2)) o.poe(x, 2, z, 'cerca'); } o.telhado4(-5, -5, 5, 5, 6, 'preta', 2, 0);
        o.poe(0, 14, 0, 'friso_dourado'); o.poe(0, 15, 0, 'bloco_ouro'); for (const b of [-3, 3]) { o.caixa(-5, 6, b, 5, 6, b, 'laca');
          for (const a of [-3, 3]) o.poe(a, 5, b, 'lanterna_papel'); } o.caixa(-1, 2, 0, 1, 2, 0, 'laje_madeira'); o.poe(0, 2, 1, 'tapete');
        o.poe(0, 2, -1, 'tapete'); for (let z = -9; z <= -6; z++) for (let x = -1; x <= 1; x++) {
          o.poe(x, z < -7 ? 0 : 1, z, z < -7 ? 'cantaria' : z === -7 ? 'laje_madeira' : 'tabua_escura'); if (z === -6) o.poe(x, 1, z, 'laje_madeira');
          if (z === -7) o.poe(x, 1, z, 'laje_madeira'); } o.marca('npc', 3, 2, 0, { papel: 'nobre', reino: REINO });
        o.marca('npc', -3, 2, 1, { papel: 'mercador', reino: REINO }); o.marca('loja', -2, 2, 0, { tipo: 'comida' }); });
    // --- árvores grandes ---
    const espaco = (x, z, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (oc[ix(x + a, z + b)] === 0 || oc[ix(x + a,
          z + b)] === 3) oc[ix(x + a, z + b)] = 3; }; for (const [x, z, k, r] of [[-47, 52, 3.4, 5], [48, 60, 2.3, 3], [30, 80, 1.9, 2], [-28, 80, 1.8, 2],
        [-12, 7, 1.5, 1], [13, 22, 1.5, 1], [-13, 36, 1.5, 1], [12, 5, 1.4, 1], [58, 30, 1.8, 2], [-60, 20, 1.7, 2]]) { const y = nv[ix(x, z)];
        if (y >= 0) { sakura(o, x, y + 1, z, rd, k); espaco(x, z, r); } }
    // --- calçamento ---
    for (let x = -84; x <= 84; x++) for (let z = -84; z <= 84; z++) { const i = ix(x, z);
        if (oc[i] === 1 && nv[i] >= 0 && o.pega(x, nv[i], z) === CAPIM) o.poe(x, nv[i], z, h01(x, 3, z, 7) < .82 ? TRILHA(x, nv[i], z) : 'caminho'); }
    // --- escadas laterais entre os socalcos ---
    for (const s of [-1, 1]) for (const [x0, y0, n] of [[84, 0, 5], [68, 5, 5], [52, 10, 6]]) { const zc = -24, y1 = y0 + n; let t = -1;
        for (let i = 0; i < 15; i++) { const x = (x0 - i) * s; if (t < 0 && nv[ix(x - s * n, zc)] >= y1 && nv[ix(x, zc)] >= 0) t = 0; if (t < 0) continue;
          const y = Math.min(y1, y0 + t), sobe = t < n; for (let z = zc - 1; z <= zc + 1; z++) { oc[ix(x, z)] = 3;
            for (let q = y0; q <= y; q++) o.poe(x, q, z, MURO(x, q, z)); if (sobe) o.poe(x, y + 1, z, 'escada_pedra_' + (s > 0 ? O : L));
            for (let q = sobe ? 2 : 1; q < 5; q++) o.poe(x, y + q, z, 0); } t++; if (t > n + 4) break; } }
    // --- entradas leste, oeste e a trilha do bambuzal ao norte ---
    for (const s of [-1, 1]) { for (let x = 66; x <= 90; x++) for (let z = -1; z <= 1; z++) {
          const i = ix(x * s, z), y = nv[i] < 0 ? o.chao(x * s, z) : nv[i]; if (nv[i] > 0 || Math.abs(y) > 5) continue; o.poe(x * s, y, z, TRILHA(x, y, z));
          for (let q = 1; q < 6; q++) o.poe(x * s, y + q, z, 0); oc[i] = 1; } o.em(82 * s, 1, 0, 1, () => torii(o, 0, 0, 0, 4, 8));
        for (const z of [-4, 4]) oc[ix(82 * s, z)] = 3; }
    { let y = 0; for (let z = -93; z <= -61; z++) { const chao = nv[ix(0, z)] < 0 ? 0 : nivel(dist(0, z)), alvo = z >= -76 ? 24 : chao, sobe = alvo > y;
          if (z < -88) { const c = o.chao(0, z); if (Math.abs(c) < 6) for (let x = -1; x <= 1; x++) { o.poe(x, c, z, TRILHA(x, c, z));
              for (let q = 1; q < 5; q++) o.poe(x, c + q, z, 0); } continue; } for (let x = -2; x <= 2; x++) { const b = Math.abs(x) === 2; oc[ix(x, z)] = 3;
            for (let q = Math.max(0, Math.min(chao, y - 2)); q <= y; q++) o.poe(x, q, z, MURO(x, q, z)); if (!b) o.poe(x, y, z, TRILHA(x, y, z));
            o.poe(x, y + 1, z, sobe ? (b ? MURO(x, y, z) : 'escada_pedra_' + S) : 0);
            for (let q = 2; q < 7; q++) o.poe(x, y + q, z, b && sobe && q === 2 ? 'laje_pedra' : 0); } if (sobe) y++;
          else if (z % 5 === 0) torii(o, 0, y + 1, z, 3, 6); } }
    // --- casas ao longo das ruas ---
    const casas = [], cabe = (x, z, r, w, d, y) => { const F = FR[r], A = LA[r], h = (w >> 1) + 1;
        for (let a = -h; a <= h; a++) for (let b = -d; b <= 1; b++) { const i = ix(x + A[0] * a + F[0] * b, z + A[1] * a + F[1] * b);
          if (nv[i] !== y || (b < 1 ? oc[i] !== 0 : oc[i] > 1)) return false; } return true; };
    const bordas = []; for (let x = -84; x <= 84; x++) for (let z = -60; z <= 84; z++) if (oc[ix(x, z)] === 1 && (oc[ix(x + 1, z)] !== 1 || oc[ix(x - 1,
        z)] !== 1 || oc[ix(x, z + 1)] !== 1 || oc[ix(x, z - 1)] !== 1)) bordas.push([x, z, Math.atan2(z - CZ, x)]); bordas.sort((a, b) => a[2] - b[2]);
    const TAM = [[11, 9], [9, 9], [9, 8], [9, 7], [7, 7], [7, 6]]; for (const passo of [1, 3, 5]) for (const [x, z] of bordas) for (let r = 0; r < 4; r++) {
        const F = FR[r], X = x - F[0] * passo, Z = z - F[1] * passo, i = ix(X, Z); if (oc[i] !== 0 || nv[i] !== nv[ix(x, z)]) continue;
        if (passo > 1 && oc[ix(x - F[0], z - F[1])] !== 0) continue; const y = nv[i]; if (y < 0) continue;
        for (let q = rd() * 3 | 0; q < 6; q++) { const [w, d] = TAM[q]; if (!cabe(X, Z, r, w, d, y)) continue; const A = LA[r], h = (w >> 1) + 1;
          for (let a = -h; a <= h; a++) for (let b = -d; b <= 1; b++) oc[ix(X + A[0] * a + F[0] * b, Z + A[1] * a + F[1] * b)] = 2;
          for (let e = 1; e < passo; e++) { oc[ix(X + F[0] * e, Z + F[1] * e)] = 1; o.poe(X + F[0] * e, y, Z + F[1] * e, 'cantaria');
            } casas.push([X, Z, r, w, d, y]); break; } }
    const LJ = ['armas', 'pocoes', 'sedas', 'doces', 'cha'];
      const centrais = casas.slice().sort((a, b) => Math.abs(a[0]) + Math.abs(a[1] - 30) * .6 - (a[3] > 7 ? 14 :
        0) - Math.abs(b[0]) - Math.abs(b[1] - 30) * .6 + (b[3] > 7 ? 14 : 0)).slice(0, 5);
      casas.forEach(c => { const [x, z, r, w, d, y] = c, tipo = LJ[centrais.indexOf(c)] || 'casa', X = x + FR[r][0] * 3 + LA[r][0] * 2,
          Z = z + FR[r][1] * 3 + LA[r][1] * 2; if (tipo === 'casa' && rd() < .55 && nv[ix(X, Z)] === y && o.pega(X, y + 1, Z) <= 0) o.marca('npc', X, y + 1,
          Z, { papel: rd() < .3 ? 'crianca' : 'aldeao', reino: REINO }); o.em(x, y, z, r, () => casa(o, rd, {
          w, d, n: w >= 9 && d >= 8 && rd() < .42 ? 2 : 1, telha: rd() < .72 ? 'preta' : rd() < .5 ? 'verde' : 'palha', escura: rd() < .3, tipo })); });
    // --- varais de lanternas, postes ---
    for (const [x0, z0, x1, z1, y] of [[-8, 47, -8, 53, 0], [8, 48, 8, 54, 0], [-15, 33, -9, 33, 5], [9, 31, 17, 31, 5], [-17, 17, -9, 17, 10], [9, 17, 17,
        17, 10], [-16, 1, -9, 1, 16], [9, 1, 17, 1, 16], [-34, 26, -34, 32, 5], [34, 24, 34, 30,
        5]]) if (nv[ix(x0, z0)] === y && nv[ix(x1, z1)] === y && oc[ix(x0, z0)] !== 2 && oc[ix(x1, z1)] !== 2) varal(o, x0, z0, x1, z1, y + 1);
    const luzes = []; for (let x = -84; x <= 84; x++) for (let z = -62; z <= 84; z++) { const i = ix(x, z); if (oc[i] !== 0 || nv[i] < 0) continue;
        if ((oc[i + 1] === 1 || oc[i - 1] === 1 || oc[i + D] === 1 || oc[i - D] === 1) && luzes.every(([a, b]) => Math.abs(a - x) + Math.abs(b - z) > 11)) {
          luzes.push([x, z]); oc[i] = 3; if (luzes.length % 3) lanternaPedra(o, x, nv[i] + 1, z);
          else { for (let y = 1; y < 4; y++) o.poe(x, nv[i] + y, z, 'cerca'); o.poe(x, nv[i] + 4, z, 'tabua_escura');
            o.poe(x + 1, nv[i] + 4, z, 'laje_escura'); o.poe(x + 1, nv[i] + 3, z, 'lanterna_papel'); } } }
    // --- bosque: bambu ao norte, cerejeiras nos quintais, flores e pétalas ---
    for (let x = -86; x <= 86; x++) for (let z = -88; z <= 86; z++) { const i = ix(x, z); let y = nv[i]; if (oc[i]) continue;
        if (y < 0) { if (Math.hypot(x, z) > 91 || h01(x, 1, z, 9) > .06) continue; y = o.chao(x, z); if (y < -3) continue;
          } const k = h01(x, 6, z, 21), mata = z < -48 && ru.n2(x * .05, z * .05 + 90) > -.25; if (mata) { if (k < .13) bambuzal(o, x, y + 1, z, rd);
          else if (k < .3) o.novo(x, y + 1, z, 'samambaia'); continue; }
      if (k < .016) { let ok = true; for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2; b++) if (oc[ix(x + a, z + b)] === 2 || oc[ix(x + a,
            z + b)] === 1) { ok = false; break; } if (ok) { sakura(o, x, y + 1, z, rd, .9 + rd() * .6); oc[i] = 3; continue;
            } } const m = ru.n2(x * .08, z * .08 + 50), f = k < .1 ? 'relva_alta' : m > .3 && k < .4 ? FLORES[(m * 12 | 0) % 5] : k > .985 ?
          'folha_cerejeira' : null; if (f && o.pega(x, y + 1, z) <= 0) o.poe(x, y + 1, z, f); }
    for (const [cx, cz, r] of o.sombra) { const R = Math.ceil(r); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
          const x = cx + a, z = cz + b, q = Math.hypot(a, b) / r;
          if (q > 1 || Math.abs(x) > 99 || Math.abs(z) > 99 || h01(x, 9, z, 40) > .62 - q * .5) continue; const y = nv[ix(x, z)]; if (y < 0) continue;
          const g = o.pega(x, y, z), u = o.pega(x, y + 1, z); if (u <= 0 && g > 0 && OPQ[g]) o.poe(x, y + 1, z, 'petalas');
          else if (g === 8 && u <= 0 && y === 0) o.poe(x, 1, z, 'petalas'); } }
    for (const [x, y, z] of [[-47, 14, 52], [48, 10, 60], [0, 40, -30], [-12, 24, 7], [13, 18, 22], [-15, 33, -24]]) o.marca('luz_fx', x, y, z, {
        tipo: 'petala' });
    // --- gente, guardas e tesouros ---
    const gente = (p, x, y, z) => { const [X, Z] = vaga(o, x, y, z); o.marca('npc', X, y, Z, { papel: p, reino: REINO }); }; gente('crianca', 3, 1, 51);
      gente('crianca', 1, 1, 49); gente('aldeao', -7, 1, 55); gente('monge', 4, 1, 83); gente('aldeao', 7, 17, 2); gente('mercador', -9, 1, 47);
      gente('aldeao', -40, 1, 56); gente('nobre', -18, 25, -33);
    const guarda = (x, y, z, rota) => { const [X, Z] = vaga(o, x, y, z), r = rota && rota.filter(([a, b]) => cabeGente(o, X + a, y, Z + b));
        o.marca('soldado', X, y, Z, r && r.length > 1 ? { reino: REINO, posto: 'ronda', rota: r } : { reino: REINO, posto: 'parado' }); };
      for (const s of [-1, 1]) { guarda(4 * s, Math.max(0, o.chao(4 * s, 86)) + 1, 86); guarda(5 * s, 1, 46); guarda(5 * s, 25, -18);
        } guarda(0, 1, 52, [[0, 0], [7, 0], [-7, 1]]); guarda(9, 6, 32, [[0, 0], [5, 0]]); guarda(-9, 11, 18, [[0, 0], [-8, 0]]);
      guarda(10, 25, -19, [[0, 0], [-20, 0]]);
    const bau = (x, y, z, s) => { o.poe(x, y, z, 'bau'); o.marca('bau', x, y, z, { saque: s }); }; bau(-49, 1, 46, 'comum');
      o.oca(-3, 24, -58, 3, 28, -52, 'cantaria', 'piso_xadrez', 'cantaria'); o.limpa(0, 25, -60, 0, 26, -58); bau(0, 25, -53, 'raro');
      o.marca('segredo', 0, 25, -54); for (const s of [-2, 2]) { o.poe(s, 25, -53, 'braseiro'); o.poe(s, 25, -56, 'vaso'); } bau(40, 17, -46, 'comum');
      bau(-22, 2, 63, 'comum');
    // gruta atrás da maior queda d'água
    { const xc = Math.round(24 + Math.sin(-13 * .13) * 2.4); let zq = -30; while (zq < 10 && nivel(dist(xc, zq)) === 24) zq++;
        o.oca(xc - 4, 16, zq - 8, xc + 4, 21, zq - 2, 'rocha_musgo', 'cascalho', 'rocha'); o.limpa(xc - 1, 17, zq - 2, xc + 1, 19, zq - 1);
        bau(xc, 17, zq - 6, 'epico'); o.marca('segredo', xc, 17, zq - 5); for (const s of [-3, 3]) { o.poe(xc + s, 17, zq - 6, 'ponta_rosa');
          o.poe(xc + s, 17, zq - 4, 'cogumelo_lume'); } o.poe(xc, 20, zq - 5, 'lanterna_azul'); }
    ajeita(o);
  } };
})();
