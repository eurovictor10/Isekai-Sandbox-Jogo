// Isekai Sandbox — Folhalta, capital de Sylvaren: a Grande Árvore-lume, o lago ao redor, a rampa em espiral e a vila dos cogumelos.
'use strict';
(() => {
  const L = 0, O = 1, S = 2, N = 3, REINO = 'sylva', TAU = Math.PI * 2;                         // lado ALTO das rampas: +x −x +z −z
  const T0 = 105 / 360 * TAU, P = 15, TOPO = 58;
    // espiral: ângulo de saída, subida por volta, altura do convés da copa
  const raio = (y, a) => (7.2 + 8 * Math.exp(-Math.max(0, y) / 7)) * (1 + .07 * Math.sin(5 * a + y * .06) + .04 * Math.sin(9 * a - y * .11));
    // casca torcida, base larga
  const volta = a => { const u = (a - T0) / TAU; return u - Math.floor(u); };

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

  // cabe alguém de pé aqui? e a casa livre mais próxima, para ninguém nascer dentro de um poste
  const cabeGente = (o, x, y, z) => o.pega(x, y, z) <= 0 && o.pega(x, y + 1, z) <= 0 && SOLID[Math.max(0, o.pega(x, y - 1, z))] === 1;
  function vaga(o, x, y, z) { for (let r = 0; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a),
        Math.abs(b)) === r && cabeGente(o, x + a, y, z + b)) return [x + a, z + b]; return [x, z]; }
  // última passada: quem ficou dentro de um bloco vai para a casa livre mais próxima
  function ajeita(o) { for (const m of o.marcas) { if (m.t !== 'npc' && m.t !== 'soldado') continue;
        const x = Math.floor(m.x) - o.x, y = Math.round(m.y) - o.y, z = Math.floor(m.z) - o.z, b = o.pega(x, y, z), c = o.pega(x, y + 1, z);
        if ((b > 0 && SOLID[b]) || (c > 0 && SOLID[c])) { const [X, Z] = vaga(o, x, y, z); m.x += X - x; m.z += Z - z; } } }

  // ---------- madeira viva e copa ----------
  function tubo(o, pts, id) { for (const [x, y, z, g] of pts) { const R = Math.ceil(g);
        for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) for (let a = -R; a <= R; a++) if (a * a + b * b + c * c <= g * g + .3) o.poe(x + a,
          y + b, z + c, id); } }
  // folhagem de uma lista de elipsoides: só a casca da união recebe folhas
  function folhagem(o, E, cor) {
    for (const e of E) { const viz = E.filter(q => q !== e && Math.hypot(q.x - e.x, q.z - e.z) < q.r + e.r && Math.abs(q.y - e.y) < q.h + e.h),
          R = Math.ceil(e.r), H = Math.ceil(e.h), casca = 1 - 1.55 / e.r;
      for (let y = -H; y <= H; y++) { const yy = (y < 0 ? y * y * 2.2 : y * y) / (e.h * e.h); if (yy > 1.1) continue;
          for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const q = (x * x + z * z) / (e.r * e.r) + yy; if (q > 1.2 || q < .4) continue;
            const X = e.x + x, Y = e.y + y, Z = e.z + z, d = Math.sqrt(q) + (h01(X, Y, Z, 5) - .5) * 1.1 / e.r; if (d > 1 || d < casca) continue;
        let dentro = false; for (const v of viz) { const a = X - v.x, b = Y - v.y, c = Z - v.z;
            if ((a * a + c * c) / (v.r * v.r) + (b < 0 ? b * b * 2.2 : b * b) / (v.h * v.h) < (1 - 2.4 / v.r) ** 2) { dentro = true; break;
              } } if (!dentro) o.novo(X, Y, Z, cor(X, Y, Z, y / e.h)); } } }
  }

  // ---------- pontes e plataformas ----------
  // Ponte entre dois pontos quaisquer; curva > 0 cede (pênsil), < 0 arqueia. meia = meia largura do piso
  function ponte(o, x0, y0, z0, x1, y1, z1, curva, meia = 1.4, piso = 'tabua', cadaLuz = 6) {
    const dx = x1 - x0, dz = z1 - z0, C = Math.hypot(dx, dz), ux = dx / C, uz = dz / C, m = Math.ceil(meia + 2), X0 = Math.floor(Math.min(x0, x1)) - m,
        X1 = Math.ceil(Math.max(x0, x1)) + m, Z0 = Math.floor(Math.min(z0, z1)) - m, Z1 = Math.ceil(Math.max(z0, z1)) + m;
    for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { const s = (x - x0) * ux + (z - z0) * uz, p = Math.abs(-(x - x0) * uz + (z - z0) * ux);
        if (s < 0 || s > C || p > meia + 1) continue;
        const t = s / C, q = Math.round((y0 + (y1 - y0) * t - curva * 4 * t * (1 - t)) * 2) / 2, y = Math.floor(q), b = p > meia;
        for (let c = 1; c < 5; c++) if (o.pega(x, y + c, z) !== 0) o.poe(x, y + c, z, 0);
      if (b) { o.poe(x, q > y ? y + 1 : y, z, 'tabua_escura'); o.poe(x, q > y ? y + 2 : y + 1, z, 'cerca');
          if (Math.round(s) % cadaLuz === 3 && p < meia + .75) { const base = q > y ? y + 1 : y;
            if (o.pega(x, base - 1, z) <= 0) o.poe(x, base - 1, z, 'lanterna_azul'); } } else if (q > y) o.poe(x, y + 1, z, 'laje_madeira');
        else o.poe(x, y, z, piso); }
  }
  function lampada(o, x, y, z) { o.poe(x, y, z, 'cerca'); o.poe(x, y + 1, z, 'cerca'); o.poe(x, y + 2, z, 'lampiao'); }
  function cama(o, x, y, z) { o.poe(x, y, z, 'cama'); o.marca('cama', x, y, z); }
  // Recheio de um cômodo redondo de raio r (porta em +z)
  function mobilia(o, tipo, r) {
    const q = r - 1; o.disco(0, 1, 0, 1.6, 'tapete');
    if (tipo === 'casa' || tipo === 'pouso') { for (const [x, z] of tipo === 'pouso' ? [[-q, 0], [q, 0], [-2, -q + .4], [2, -q + .4]] : [[-q,
          0]]) cama(o, Math.round(x), 1, Math.round(z)); o.poe(0, 1, -q, 'estante'); o.poe(0, 2, -q, 'vaso'); if (tipo === 'casa') { o.poe(q, 1, 0, 'cerca');
          o.poe(q, 2, 0, 'lampiao'); } }
    if (tipo === 'pocoes') { o.poe(-q, 1, 0, 'caldeirao'); o.poe(q, 1, 0, 'mesa_runas'); for (const x of [-1, 0, 1]) { o.poe(x, 1, -q, 'estante');
          o.poe(x, 2, -q, x ? 'vaso' : 'estante'); } }
    if (tipo === 'arcos') { o.poe(-q, 1, 0, 'bancada'); o.poe(q, 1, 0, 'bigorna'); for (const x of [-1, 1]) { o.poe(x, 1, -q, 'barril');
          o.poe(x, 2, -q, 'grade_ferro'); } o.poe(0, 1, -q, 'forno'); }
    if (tipo === 'livros') { for (let x = -2; x <= 2; x++) for (let y = 1; y < 4; y++) if (Math.hypot(x, q) < r - .2) o.poe(x, y, -q, 'estante');
        for (const s of [-1, 1]) for (let y = 1; y < 3; y++) o.poe(s * q, y, 0, 'estante'); }
    if (tipo === 'loja') { for (let x = -1; x <= 1; x++) o.poe(x, 1, -1, 'tabua_clara'); o.poe(0, 2, -1, 'cristal_verde'); o.poe(1, 2, -1, 'vaso');
        o.poe(-q, 1, 0, 'barril'); o.poe(q, 1, 0, 'caixote'); }
    const pap = { pocoes: 'alquimista', arcos: 'ferreiro', livros: 'sabio', loja: 'mercador', pouso: 'estalajadeiro' }[tipo];
      if (pap) { o.marca('npc', 0, 1, tipo === 'loja' ? -2 : -1, { papel: pap, reino: REINO });
        if (tipo !== 'livros' && tipo !== 'pouso') o.marca('loja', 0, 1, 1, { tipo: { pocoes: 'pocoes', arcos: 'armas' }[tipo] || 'itens' }); }
  }
  // Cabana redonda de madeira com telhado verde pontudo; porta em +z
  function cabana(o, r, tipo) {
    o.disco(0, 0, 0, r + .4, 'tabua_escura'); for (let y = 1; y < 5; y++) o.disco(0, y, 0, r + .4, (x, yy, z, d) => d < r - .75 ? 0 :
        (Math.round(Math.atan2(z, x) / TAU * 10) & 1) === 0 && d > r - .2 ? ID.carvalho : yy === 1 ? ID.tabua_escura : ID.tabua);
    for (const [a, b] of [[1, 0], [-1, 0], [0, -1]]) o.poe(Math.round(a * r), 2, Math.round(b * r), 'janela');
      for (let z = r - 1; z <= r + 1; z++) { o.poe(0, 1, z, 0); o.poe(0, 2, z, 0);
        } for (const x of [-1, 1]) for (let y = 1; y < 4; y++) o.poe(x, y, r, 'carvalho'); o.poe(0, 3, r, 'friso_dourado');
    const h = Math.round(r * 1.7); for (let i = 0; i <= h; i++) { const q = (r + 1.9) * Math.pow(1 - i / (h + 1), 1.15);
        o.disco(0, 4 + i, 0, q, 'telha_verde', q > 2.2 ? q - 1.8 : 0); } o.poe(0, 5 + h, 0, 'friso_dourado'); o.poe(0, 6 + h, 0, 'cristal_verde');
      o.poe(0, 4, 0, 'tabua_escura'); for (let x = -r + 1; x < r; x++) o.poe(x, 5, 0, 'tabua_escura'); o.poe(0, 4, 0, 'lanterna_azul');
      o.poe(-2, 3, r + 1, 'lanterna_azul'); o.poe(2, 3, r + 1, 'lanterna_azul'); mobilia(o, tipo, r);
  }
  // Casa-cogumelo: talo claro e chapéu em cúpula; porta em +z
  function cogumelo(o, r, cor, tipo) {
    const R = r * 1.75, H = r * 1.05, B = 4, c = ID[cor], pinta = ID[cor === 'chapeu_rubro' ? 'pano_branco' : 'luz_cristal'];
      o.disco(0, 0, 0, r + .6, 'tabua_clara');
    for (let y = 1; y <= B; y++) o.disco(0, y, 0, r + (y === 1 ? .7 : .3), (x, yy, z, d) => d < r - .75 ? 0 : yy === 1 ? ID.osso : ID.reboco);
      const RR = Math.ceil(R); for (let y = 0; y <= Math.ceil(H); y++) for (let z = -RR; z <= RR; z++) for (let x = -RR; x <= RR; x++) {
        const d = Math.hypot(x / R, z / R, y / H); if (d > 1.02) continue; const X = Math.round(x / 3), Z = Math.round(z / 3);
        if (d > 1 - 1.5 / R) o.poe(x, B + 1 + y, z, y > 0 && (X + Z & 1) && h01(X, 1, Z, 6) < .75 && x === X * 3 && z === Z * 3 ? pinta : c);
        else if (y === 0) o.poe(x, B + 1, z, Math.hypot(x, z) < r - .4 ? 0 : 'talo_rubro'); else o.poe(x, B + 1 + y, z, 0); }
    for (const [a, b] of [[1, 0], [-1, 0], [0, -1]]) { o.poe(Math.round(a * r), 2, Math.round(b * r), 'janela');
        o.poe(Math.round(a * r), 3, Math.round(b * r), 'janela'); } for (let z = r - 1; z <= r + 1; z++) { o.poe(0, 1, z, 0); o.poe(0, 2, z, 0);
        } o.poe(0, 0, r + 1, 'tabua_clara'); for (const x of [-1, 1]) o.poe(x, 1, r + 1, 'folha'); o.poe(0, B + 1, r + 2, 'talo_rubro');
      o.poe(0, B, r + 2, 'lanterna_azul'); const e = Math.floor(H) + B; for (let y = e; y > B + 1; y--) o.poe(0, y, 0, 'corrente');
      o.poe(0, B + 1, 0, 'poste_luz'); mobilia(o, tipo, r);
  }
  function cogumelao(o, x, y, z, h, r, cor) { for (let i = 0; i < h; i++) o.poe(x + Math.round(Math.sin(i * .5) * .6), y + i, z, 'talo_rubro');
      const H = Math.max(1, Math.round(r * .55)); for (let i = 0; i <= H; i++) o.disco(x, y + h + i, z, r * Math.sqrt(1 - (i / (H + .6)) ** 2), cor, i ? 0 :
        0); }

  // ---------- a cidade ----------
  Reg.obra.folhalta = { r: 100, faz(o, ctx) {
    acelera(o); const rd = ctx.rng, ru = ctx.gen.a, D = 201, ix = (x, z) => (x + 100) * D + z + 100, oc = new Uint8Array(D * D), LU = ID.arvore_lume,
        CAPIM = ID.capim, FL = ID.folha_lume, FO = ID.folha, FA = ID.folha_astral, VEIA = ID.cristal_azul;
    const pol = (g, r) => { const a = g / 360 * TAU; return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]; };
    // --- chão: ilha, lago em anel, clareira da vila ---
    for (let x = -86; x <= 86; x++) for (let z = -86; z <= 86; z++) { const R = Math.sqrt(x * x + z * z); if (R > 85) continue;
        const a = Math.atan2(z, x), n = ru.n2(x * .045, z * .045) * 4, i = ix(x, z), dentro = 25 + n * .6, fora = 46 + n;
      if (R > dentro && R < fora) { oc[i] = 3; const p = Math.min(R - dentro, fora - R), f = p > 6 ? -6 : p > 3 ? -4 : p > 1.4 ? -3 : -2;
          o.poe(x, f, z, h01(x, 1, z, 2) < .5 ? 'areia' : 'musgo'); o.col(x, z, f + 1, 0, 8); o.col(x, z, 1, 3, 0); const k = h01(x, 3, z, 2);
          if (p > 1 && k < .05) o.poe(x, 1, z, 'ninfeia'); else if (p > 5 && k > .985) { o.poe(x, f + 1, z, 'cristal_azul');
            o.poe(x, f + 2, z, 'ponta_azul'); } else if (p < 1.2 && k > .8) o.poe(x, 0, z, 'rocha_musgo'); continue; }
      const m = ru.n2(x * .07 + 20, z * .07); o.poe(x, 0, z, R < 25 ? (m > 0 ? 'musgo' : CAPIM) : m > .35 ? 'musgo' : CAPIM); o.col(x, z, 1, 3, 0);
        if (R < 17) oc[i] = 3; if (R > 55 && R < 59.4) oc[i] = 1; if ((Math.abs(x) < 2.5 || Math.abs(z) < 2.5) && R > 44) oc[i] = 1;
        if (Math.abs(x) < 3.5 && z > 44) oc[i] = 1; }
    // --- copa ---
    const E = [], galhos = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rd() * .3, r = 32 + rd() * 8, y = 68 + rd() * 8; galhos.push([a, r, y]);
        E.push({ x: Math.round(Math.cos(a) * r), y: Math.round(y), z: Math.round(Math.sin(a) * r), r: 13.5 + rd() * 3, h: 8 + rd() * 2 });
        E.push({ x: Math.round(Math.cos(a + .35) * r * .62), y: Math.round(y + 9 + rd() * 4), z: Math.round(Math.sin(a + .35) * r * .62), r: 13.5 + rd() * 2,
            h: 9 + rd() * 2 }); }
    E.push({ x: 0, y: 84, z: 0, r: 17, h: 10 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .5;
        E.push({ x: Math.round(Math.cos(a) * 12), y: 81 + i, z: Math.round(Math.sin(a) * 12), r: 12, h: 8 }); }
    // cor da copa: verde-azulada por cima, com a luz acumulada na barra de cada tufo e em pontos soltos; rajadas lilases
    const cor = (x, y, z, t) => { const n = ru.n2(x * .05 + y * .03, z * .05), k = h01(x, y, z, 12);
        return t < -.12 ? (k < .8 ? FL : FO) : n > .6 && k < .7 ? FA : k < .16 + .24 * (n < -.1) + (t > .72 ? .3 : 0) ? FL : FO; }; folhagem(o, E, cor);
    // cipós luminosos e lanternas pendentes na borda da copa
    for (const e of E) if (e.y < 80) for (let i = 0; i < 12; i++) {
        const a = rd() * TAU, r = e.r * (.5 + rd() * .42), x = Math.round(e.x + Math.cos(a) * r), z = Math.round(e.z + Math.sin(a) * r); let y = e.y;
        while (y > 50 && o.pega(x, y, z) > 0) y--; while (y < e.y + 3 && o.pega(x, y, z) <= 0) y++; if (o.pega(x, y, z) <= 0) continue;
        const n = i % 4 === 0 ? 3 + (rd() * 5 | 0) : 3 + (rd() * 11 | 0);
        for (let q = 1; q <= n; q++) o.novo(x, y - q, z, i % 4 === 0 ? (q === n ? 'lanterna_azul' : 'corrente') : FL); }
    // --- tronco, galhos e raízes ---
    for (let y = -3; y <= 92; y++) { const m = y < 56 ? 1 : 1 - (y - 56) / 36 * .72, R = Math.ceil(raio(y, 0) * 1.12 * m);
        for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const a = Math.atan2(z, x), d = Math.sqrt(x * x + z * z), r = raio(y, a) * m;
          if (d > r) continue; let id = LU; if (d > r - 1.2) {
            const v = ((a / TAU * 5 + y * .011 + .05 * Math.sin(y * .19)) % 1 + 1) % 1,
              w = ((a / TAU * 7 - y * .017 + .06 * Math.sin(y * .13 + 2)) % 1 + 1) % 1;
            if ((v < .035 || (w < .022 && y > 8)) && h01(x, y >> 1, z, 4) < .8) id = VEIA; } o.poe(x, y, z, id); } }
    for (const [a, r, y] of galhos) { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26, w = r * t;
          p.push([Math.cos(a + (1 - t) * .25) * w, 54 + (y - 54) * Math.pow(t, .8), Math.sin(a + (1 - t) * .25) * w, 3.2 * (1 - t) + 1.1]); } tubo(o, p, LU);
        const b = a + .35, q = []; for (let i = 0; i <= 12; i++) { const t = i / 12;
          q.push([Math.cos(a + (b - a) * t) * r * (.35 + .27 * t), y - 5 + 11 * t, Math.sin(a + (b - a) * t) * r * (.35 + .27 * t), 1.5 - t * .5]);
          } tubo(o, q, LU); }
    for (const [g, c, arco] of [[28, 34, 9], [58, 24, 3], [126, 26, 4], [152, 36, 10], [205, 34, 8], [240, 25, 4], [298, 36, 10], [332, 26, 4]]) {
        const a = g / 360 * TAU, p = []; for (let i = 0; i <= 34; i++) { const t = i / 34, w = 8 + c * t;
          p.push([Math.cos(a + Math.sin(t * 3) * .12) * w, 11 * Math.pow(1 - t, 2.4) + arco * Math.sin(t * Math.PI) - 5 * t * t,
            Math.sin(a + Math.sin(t * 3) * .12) * w, 2.7 * (1 - t) + 1.2]); } tubo(o, p, LU); for (let i = 8; i < 32; i += 4) { const [x, y, z, w] = p[i];
          if (y > 2) { const X = Math.round(x), Z = Math.round(z), Y = Math.round(y - w) - 1; for (let q = 0; q < 1 + i % 3; q++) o.novo(X, Y - q, Z, FL); } } }
    // --- salão da anciã, dentro do tronco ---
    for (let y = 1; y <= 17; y++) o.disco(0, y, 0, 14, (x, yy, z, d) => d <= raio(yy, Math.atan2(z, x)) - 3.1 - (yy > 15 ? (yy - 15) * 1.6 : 0) ? 0 : null);
      for (let z = 6; z <= 18; z++) for (let x = -3; x <= 3; x++) for (let y = 1; y <= 7 - (Math.abs(x) > 2 ? 3 : Math.abs(x) > 1 ? 1 : 0); y++) o.poe(x, y,
        z, 0);
    o.disco(0, 0, 0, 11.6, (x, y, z, d) => d < 1.6 ? ID.runa : d < 3 ? ID.azulejo_safira : d < 3.9 ? ID.friso_dourado : d > 10.6 ? ID.tabua_escura :
        (Math.round(Math.atan2(z, x) / TAU * 16) & 1) ? ID.tabua : ID.tabua_clara);
      for (let z = 11; z <= 18; z++) for (let x = -2; x <= 2; x++) o.poe(x, 0, z, Math.abs(x) === 2 ? 'tabua_escura' : 'tabua_clara');
      for (let z = 4; z <= 17; z++) o.poe(0, 1, z, 'tapete');
    for (const s of [-1, 1]) { for (let y = 1; y < 6; y++) o.poe(4 * s, y, 15, y === 3 ? 'runa' : LU); o.poe(4 * s, 6, 15, 'friso_dourado');
        o.poe(3 * s, 5, 17, 'folha_lume'); } o.poe(0, 1, 0, 'marmore_polido'); o.poe(0, 2, 0, 'selo'); o.marca('selo', 0, 2, 0, { reino: REINO });
    o.disco(0, 1, -8, 3.4, 'marmore_polido'); for (let x = -2; x <= 2; x++) o.poe(x, 1, -4, 'escada_branca_' + N);
      for (let i = -3; i <= 3; i++) { const h = 6 - Math.abs(i);
        for (let y = 2; y < 2 + h; y++) o.poe(i, y, -10 + (Math.abs(i) > 2 ? 1 : 0), i & 1 ? LU : y === 1 + h ? 'cristal_verde' : 'arvore_lume');
        } o.poe(0, 2, -9, 'escada_madeira_' + N); for (const x of [-1, 1]) o.poe(x, 2, -9, 'friso_dourado');
    for (const g of [20, 45, 135, 160, 315, 340]) { const [x, z] = pol(g, 9); for (let y = 1; y < 4; y++) o.poe(x, y, z, g % 2 ? 'estante' : 'estante');
        o.poe(x, 4, z, g % 10 ? 'lampiao' : 'lampiao');
        } for (const [g, r, n] of [[60, 4, 5], [120, 4, 3], [180, 4.4, 6], [240, 3.6, 4], [300, 4, 7], [0, 4.4, 3], [0, 0, 6]]) { const [x, z] = pol(g, r);
        let y = 9; while (y < 20 && o.pega(x, y, z) <= 0) y++;
        for (let q = 1; q <= n; q++) o.poe(x, y - q, z, q === n ? (r ? 'lanterna_azul' : 'luz_cristal') : 'corrente'); }
    o.marca('npc', 0, 2, -7, { quem: 'anciao_thaliel', reino: REINO }); o.marca('npc', 5, 1, 3, { papel: 'sabio', reino: REINO });
      o.marca('npc', -5, 1, 4, { papel: 'monge', reino: REINO }); for (const s of [-1, 1]) { o.marca('soldado', 4 * s, 1, -5, {
          reino: REINO, posto: 'parado' }); o.marca('soldado', 4 * s, 1, 18, { reino: REINO, posto: 'parado' });
        } o.marca('luz_fx', 0, 3, 0, { tipo: 'magia' });
    for (const s of [-1, 1]) { o.poe(3 * s, 2, -7, 'coluna'); o.poe(3 * s, 3, -7, 'luz_cristal'); o.poe(3 * s, 1, 4, 'coluna');
        o.poe(3 * s, 2, 4, 'luz_cristal'); } for (const [g, b] of [[30, 'cogumelo_lume'], [70, 'cogumelo_lume'], [110, 'cogumelo_lume'], [150, 'lirio_lua'],
        [210, 'lirio_lua'], [330, 'cogumelo_lume'], [300, 'lirio_lua'], [240, 'cogumelo_lume']]) { const [x, z] = pol(g, 10);
        if (o.pega(x, 1, z) === 0) { o.poe(x, 0, z, 'musgo'); o.poe(x, 1, z, b); } }
    // --- rampa em espiral por fora do tronco ---
    const escora = (a, y, r) => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8, w = 6 + (r - 6) * t;
          p.push([Math.cos(a) * w, y - 1.6 - 6 * (1 - t) * (1 - t), Math.sin(a) * w, .9]); } tubo(o, p, LU); };
    for (let k = 0; k * .125 * P < TOPO; k++) { const u = k * .125, y = u * P; if (y > 5) escora(T0 + u * TAU, Math.floor(y), raio(y, T0 + u * TAU) + 3.6); }
    for (let x = -21; x <= 21; x++) for (let z = -21; z <= 21; z++) { const d = Math.sqrt(x * x + z * z); if (d < 6 || d > 21) continue;
        const a = Math.atan2(z, x), u = volta(a); for (let k = 0; k < 4; k++) { const H = (k + u) * P; if (H > TOPO + .2) continue; const e = d - raio(H, a);
          if (e < -.9 || e > 4.7) continue; const q = Math.round(H * 2) / 2, y = Math.floor(q), b = e > 3.8;
          for (let c = 1; c < 5; c++) o.poe(x, y + c, z, 0); o.poe(x, y, z, b ? 'tabua_escura' : 'tabua');
          if (q > y) o.poe(x, y + 1, z, b ? 'laje_escura' : 'laje_madeira'); if (b && H > .8) { o.poe(x, y + (q > y ? 2 : 1), z, 'cerca');
            if (q > y) o.poe(x, y + 1, z, 'tabua_escura'); if (h01(x, y, z, 8) < .05) o.poe(x, y + (q > y ? 3 : 2), z, 'lampiao'); } } }
    // --- plataformas com casas: [volta, tipo, raio, casa] ---
    const plats = [[.958, 'guilda', 7.5], [1.42, 'pocoes', 8], [1.75, 'pouso', 8.5], [2.3, 'arcos', 8], [2.8, 'livros', 8], [3.25, 'casa', 8]].map(([u, tipo,
        r]) => { const a = T0 + u * TAU, y = Math.round(u * P), c = raio(y, a) + 3 + r;
        return { a, y, r, tipo, x: Math.round(Math.cos(a) * c), z: Math.round(Math.sin(a) * c) }; });
    for (const p of plats) { for (const s of [-.3, 0, .3]) escora(p.a + s, p.y, Math.hypot(p.x, p.z) + p.r * .5);
      for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
          const X = p.x + x, Z = p.z + z, d = Math.hypot(x, z), R = Math.hypot(X, Z), a = Math.atan2(Z, X); if (d > p.r + .5) continue;
          const e = R - raio(p.y, a), k = Math.round(p.y / P - volta(a)), H = (k + volta(a)) * P, dif = H - p.y;
          if (e < 4.75) { if (e > 3.8 && Math.abs(dif) < 1.1) {
              for (let c = 1; c < 4; c++) if (o.pega(X, p.y + c, Z) > 0 && (BLOCKS[o.pega(X, p.y + c, Z)].kind === K.FENCE || BLOCKS[o.pega(X, p.y + c,
                Z)].kind === K.LAMP)) o.poe(X, p.y + c, Z, 0); if (Math.abs(dif) < .3) { o.poe(X, p.y, Z, 'tabua'); o.poe(X, p.y + 1, Z, 0); } } continue; }
        const b = d > p.r - .5; o.poe(X, p.y, Z, b ? 'tabua_escura' : (X + Z & 3) ? 'tabua' : 'tabua_clara');
          for (let c = 1; c < 9; c++) o.poe(X, p.y + c, Z, 0); if (b && e > 5.6) { o.poe(X, p.y + 1, Z, 'cerca');
            if (h01(X, 3, Z, 8) < .12) o.poe(X, p.y + 2, Z, 'lampiao'); if (h01(X, 4, Z, 8) < .35) { const n = 1 + (h01(X, 5, Z, 8) * 5 | 0);
              for (let q = 1; q <= n; q++) o.novo(X, p.y - q, Z, FL); } } } }
    const giroPara = (x, z) => Math.abs(x) > Math.abs(z) ? (x > 0 ? 3 : 1) : (z > 0 ? 0 : 2);
      // quartos de volta para a porta (+z) olhar para a direção dada
    for (const p of plats) { const fx = Math.cos(p.a), fz = Math.sin(p.a), hx = Math.round(p.x + fx * 1.6), hz = Math.round(p.z + fz * 1.6);
        if (p.tipo === 'guilda') { for (let x = -1; x <= 1; x++) for (let y = 2; y < 4; y++) o.poe(hx + x, p.y + y, hz + 2, 'quadro_missoes');
          for (const x of [-2, 2]) { for (let y = 1; y < 5; y++) o.poe(hx + x, p.y + y, hz + 2, 'carvalho');
            } for (let x = -3; x <= 3; x++) for (let i = 0; i < 2; i++) { o.poe(hx + x, p.y + 5 + i, hz + 1 + i, 'telha_verde_' + S);
            o.poe(hx + x, p.y + 5 + i, hz + 4 - i, 'telha_verde_' + N); } for (const s of [-1, 1]) {
            o.poe(hx + 4 * s, p.y + 1, hz - 2, 'escada_madeira_' + (s < 0 ? O : L)); o.poe(hx + 4 * s, p.y + 1, hz - 1, 'escada_madeira_' + (s < 0 ? O : L));
            } o.marca('npc', hx, p.y + 1, hz - 1, { papel: 'guilda', reino: REINO });
          o.marca('npc', hx - 3, p.y + 1, hz + 1, { papel: 'aldeao', reino: REINO }); continue; }
      o.em(hx, p.y, hz, giroPara(-fx, -fz), () => cabana(o, 4, p.tipo)); }
    // --- convés da copa e subida até o mirante ---
    o.disco(0, TOPO, 0, 17, (x, y, z, d) => { const a = Math.atan2(z, x), e = d - raio(y, a), u = volta(a); if (e < -1) return null; const u1 = TOPO / P - 3;
        if (e < 4.75 && u > u1 - .28 && u < u1) return null; const b = d > 16;
        for (let c = 1; c < 6; c++) if (o.pega(x, y + c, z) !== LU || d > 9) o.poe(x, y + c, z, 0);
        if (b) o.poe(x, y + 1, z, h01(x, 1, z, 3) < .1 ? 'tabua_escura' : 'cerca');
        return b ? ID.tabua_escura : (Math.round(d) % 4 === 0) ? ID.tabua_clara : ID.tabua; });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, [x, z] = [Math.round(Math.cos(a) * 15), Math.round(Math.sin(a) * 15)];
        if (i % 2) lampada(o, x, TOPO + 1, z); if (i % 3 === 0) escora(a, TOPO, 14); }
    { const P2 = 9, base = TOPO, fim = 95; for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
          const d = Math.sqrt(x * x + z * z), a = Math.atan2(z, x); for (let k = 0; k < 5; k++) { let u = (a - T0 - 2.6) / TAU; u -= Math.floor(u);
            const H = base + (k + u) * P2; if (H > fim + .2) continue; const m = Math.max(.3, 1 - (H - 56) / 36 * .72), e = d - raio(H, a) * m;
            if (e < -.8 || e > 3.4) continue; const q = Math.round(H * 2) / 2, y = Math.floor(q);
            if (y > base) { for (let c = 1; c < 5; c++) if (o.pega(x, y + c, z) !== 0) o.poe(x, y + c, z, 0); } o.poe(x, y, z, 'tabua');
            if (q > y) o.poe(x, y + 1, z, 'laje_madeira'); if (e > 2.5 && H > base + 1) { o.poe(x, y + (q > y ? 1 : 0), z, 'tabua_escura');
              o.poe(x, y + (q > y ? 2 : 1), z, 'cerca'); } } }
      o.disco(0, 95, 0, 7.4, (x, y, z, d) => { let u = (Math.atan2(z, x) - T0 - 2.6) / TAU; u -= Math.floor(u);
          if (d < 5.6 && d > 1.4 && (u > .58 || u < .1)) { return null; } for (let c = 1; c < 6; c++) o.poe(x, y + c, z, 0);
          if (d > 6.5) o.poe(x, y + 1, z, 'cerca'); return d > 6.5 ? ID.tabua_escura : ID.tabua; }); for (let y = 95; y < 99; y++) o.poe(0, y, 0, LU);
        o.poe(0, 99, 0, 'cristal_verde'); o.poe(0, 100, 0, 'ponta_azul'); o.marca('luz_fx', 0, 100, 0, { tipo: 'magia' }); o.poe(5, 96, 2, 'bau');
        o.marca('bau', 5, 96, 2, { saque: 'epico' }); o.marca('segredo', 4, 96, 1); o.marca('npc', 11, TOPO + 1, 6, { papel: 'curandeiro', reino: REINO });
        o.marca('npc', -11, TOPO + 1, -5, { papel: 'crianca', reino: REINO }); }
    // --- árvores-irmãs com plataforma, ligadas por pontes pênseis ---
    const irmas = [[58, 58, 24, 15, 0], [122, 58, 23, 14, 0], [246, 60, 32, 22, 1], [22, 60, 35, 25, 2], [208, 62, 42, 32, 3], [318, 60, 21, 11, -1], [152,
        74, 19, 0, -1], [282, 74, 21, 0, -1], [40, 76, 18, 0, -1]].map(([g, r, h, y, p]) => { const [x, z] = pol(g, r); return { g, x, z, h, y, p }; });
    for (const t of irmas) { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a, b) < 4.6) oc[ix(t.x + a, t.z + b)] = 3;
        const f = clamp(t.h / 40, .62, 1), EE = [{ x: t.x, y: t.h + 3, z: t.z, r: 8.5 * f, h: 5.5 * f }];
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rd(), q = (6.5 + rd() * 2.5) * f;
          EE.push({ x: Math.round(t.x + Math.cos(a) * q), y: t.h - 1 + Math.round(rd() * 4), z: Math.round(t.z + Math.sin(a) * q), r: (6 + rd() * 1.6) * f,
              h: (3.8 + rd()) * f }); } folhagem(o, EE, cor);
      for (let y = -2; y <= t.h + 2; y++) o.disco(t.x, y, t.z, 1.9 + 2.4 * Math.exp(-Math.max(0, y) / 3), LU);
        for (const e of EE.slice(1)) o.linha(t.x, t.h - 6, t.z, e.x, e.y, e.z, LU, .8); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4;
          o.linha(t.x, 1, t.z, t.x + Math.cos(a) * 5.4, -1, t.z + Math.sin(a) * 5.4, LU); }
      if (!t.y) continue; o.disco(t.x, t.y, t.z, 6.6, (x, y, z, d) => { if (d < 1.9) return null;
          for (let c = 1; c < 5; c++) o.poe(t.x + x, y + c, t.z + z, 0); if (d > 5.7) o.poe(t.x + x, y + 1, t.z + z, 'cerca');
          return d > 5.7 ? ID.tabua_escura : ID.tabua; }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU;
          o.linha(t.x, t.y - 5, t.z, t.x + Math.cos(a) * 5, t.y - 1, t.z + Math.sin(a) * 5, LU); }
      // escada de mão encostada no tronco, do lado de fora
      const [ux, uz] = Math.abs(t.x) > Math.abs(t.z) ? [Math.sign(t.x), 0] : [0, Math.sign(t.z)]; for (let y = 1; y <= t.y + 1; y++) { let q = 2;
          while (y < 9 && o.pega(t.x + ux * q, y, t.z + uz * q) > 0) { o.poe(t.x + ux * q, y, t.z + uz * q, q > 2 ? 0 : 0); q++;
            } o.poe(t.x + ux, y, t.z + uz, LU); for (const s of [-1, 1]) if (y < 6) { o.poe(t.x + ux * 2 + uz * s, y, t.z + uz * 2 + ux * s, LU);
            } o.poe(t.x + ux * 2, y, t.z + uz * 2, 'escada_mao'); } o.poe(t.x + ux * 3, 0, t.z + uz * 3, 'tabua');
        for (let q = 3; q < 6; q++) for (let y = 1; y < 3; y++) o.poe(t.x + ux * q, y, t.z + uz * q, 0);
      for (const s of [-1, 1]) lampada(o, t.x + 4 * s, t.y + 1, t.z + (uz ? 2 * s : 3));
        o.marca('npc', t.x - ux * 3 + uz * 3, t.y + 1, t.z - uz * 3 + ux * 3, {
          papel: ['mercador', 'aldeao', 'nobre', 'mercador', 'crianca', 'aldeao'][irmas.indexOf(t)] || 'aldeao', reino: REINO }); }
    for (const t of irmas) if (t.p >= 0) { const q = plats[t.p], dx = t.x - q.x, dz = t.z - q.z, C = Math.hypot(dx, dz), r0 = q.r - .4, r1 = 5.7;
        const ax = q.x + dx / C * r0, az = q.z + dz / C * r0, bx = t.x - dx / C * r1, bz = t.z - dz / C * r1;
        for (const [cx, cy, cz, R] of [[ax, q.y, az, 2], [bx, t.y, bz, 2]]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
          const X = Math.round(cx + a), Z = Math.round(cz + b), p = Math.abs(-(X - ax) * dz / C + (Z - az) * dx / C);
          if (p < 1.5) for (let c = 1; c < 4; c++) if (o.pega(X, cy + c, Z) > 0) o.poe(X, cy + c, Z, 0);
          } ponte(o, ax, q.y, az, bx, t.y, bz, Math.min(3, C * .07), 1.4, 'tabua', 6); }
    // --- pontes sobre o lago ---
    for (let q = 20; q <= 54; q++) for (let a = -4; a <= 4; a++) for (const [x, z] of [[a, q], [q, a], [a, -q], [-q,
        a]]) if (oc[ix(x, z)] === 0) oc[ix(x, z)] = 3;
    ponte(o, 0, 0, 23, 0, 0, 51, -3.4, 2.4, 'tabua', 5); ponte(o, 23, 0, 0, 51, 0, 0, -2.6, 1.4, 'tabua', 6);
      ponte(o, -23, 0, 0, -51, 0, 0, -2.6, 1.4, 'tabua', 6); ponte(o, 0, 0, -23, 0, 0, -51, -2.6, 1.4, 'tabua', 6);
      for (const z of [30, 37, 44]) for (const x of [-3, 3]) { let y = -6; while (o.pega(x, y, z) !== 8 && y < 0) y++;
        for (; y < 6 && ID.tabua_escura !== o.pega(x, y, z); y++) if (o.pega(x, y, z) <= 0 || o.pega(x, y, z) === 8) o.poe(x, y, z, 'carvalho'); }
    for (let z = 15; z <= 24; z++) for (let x = -2; x <= 2; x++) if (o.pega(x, 0, z) > 0 && o.pega(x, 0, z) !== 8) o.poe(x, 0, z, 'calcamento');
    // --- portal de raízes na entrada sul e praça da pedra de viagem ---
    for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26;
          p.push([s * (12.5 * Math.cos(t * 1.57) ** .8 + Math.sin(t * 9) * .7), -2 + 26 * Math.sin(t * 1.57), 77 + Math.cos(t * 7) * .8, 2.3 - t * 1.2]);
          } tubo(o, p, LU); for (let i = 0; i < 26; i += 2) { const [x, y, z] = p[i], X = Math.round(x), Z = Math.round(z); let Y = Math.round(y);
          while (Y > 5 && o.pega(X, Y, Z) > 0) Y--; if (Y > 6) for (let q = 0; q < 2 + i % 5; q++) o.novo(X, Y - q, Z, q === 1 + i % 5 && i % 4 ?
            'lanterna_azul' : FL); } for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) oc[ix(12 * s + a, 77 + b)] = 3;
        folhagem(o, [{ x: 11 * s, y: 15, z: 77, r: 4.2, h: 3 }, { x: 7 * s, y: 22, z: 77, r: 3.6, h: 2.4 }], (x, y, z) => h01(x, y, z, 6) < .16 ? FL : FA);
        } { let y = 24; while (y > 10 && o.pega(0, y, 77) > 0) y--; for (let q = 0; q < 3; q++) o.poe(0, y - q, 77, 'corrente');
        o.poe(0, y - 3, 77, 'cristal_verde'); }
    { const cz = 63; for (let x = -12; x <= 12; x++) for (let z = 53; z <= 73; z++) if (Math.hypot(x, z - cz) < 9.6) { oc[ix(x, z)] = 1;
          } o.disco(0, 0, cz, 3.4, (x, y, z, d) => d > 2.5 ? ID.friso_dourado : ID.azulejo_safira); o.poe(0, 1, cz, 'marmore_polido');
        o.poe(0, 2, cz, 'pedra_viagem'); o.marca('viagem', 0, 2, cz, { lugar: 'folhalta' });
        for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, x = Math.round(Math.cos(a) * 8.6), z = Math.round(cz + Math.sin(a) * 8.6), h = 2 + i % 3;
          for (let y = 1; y <= h; y++) o.poe(x, y, z, y === h - 1 || h === 2 && y === 1 ? 'runa' : 'cantaria_musgo'); o.poe(x, h + 1, z, 'laje_pedra');
          oc[ix(x, z)] = 3; } o.marca('luz_fx', 0, 3, cz, { tipo: 'magia' }); }
    // --- caminhos ---
    for (let x = -85; x <= 85; x++) for (let z = -85; z <= 85; z++) if (oc[ix(x, z)] === 1) { const b = o.pega(x, 0, z);
        if (b === CAPIM || b === ID.musgo) { const k = h01(x, 2, z, 7);
          o.poe(x, 0, z, k < .5 ? 'caminho' : k < .78 ? 'calcamento' : k < .9 ? 'cantaria_musgo' : 'musgo'); } }
    for (let z = 86; z <= 99; z++) for (let x = -2; x <= 2; x++) { const y = o.chao(x, z);
        if (Math.abs(y) < 8) { o.poe(x, y, z, h01(x, 2, z, 7) < .7 ? 'caminho' : 'calcamento'); for (let q = 1; q < 5; q++) o.poe(x, y + q, z, 0); } }
    // --- vila dos cogumelos: em dois anéis, porta para o caminho ---
    const vila = (g, r, raioC, cor, tipo) => { const [x, z] = pol(g, r), R = Math.ceil(raioC * 1.75) + 1;
        for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (Math.hypot(a, b) < raioC + 2 && (Math.abs(x + a) > 86 || Math.abs(z + b) > 86 ||
          oc[ix(x + a, z + b)] !== 0)) return false; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (Math.hypot(a, b) <= R && oc[ix(x + a,
          z + b)] !== 1) oc[ix(x + a, z + b)] = 2; const s = r > 57 ? -1 : 1, q = giroPara(x * s, z * s);
        o.em(x, 0, z, q, () => cogumelo(o, raioC, cor, tipo)); const [fx, fz] = [[0, 1], [-1, 0], [0, -1], [1, 0]][q];
        for (let i = raioC + 1; i < raioC + 12; i++) { const X = x + fx * i, Z = z + fz * i;
          if (Math.abs(X) > 85 || Math.abs(Z) > 85 || oc[ix(X, Z)] === 1 || oc[ix(X, Z)] === 3) break; o.poe(X, 0, Z, 'caminho'); o.poe(X, 1, Z, 0);
          oc[ix(X, Z)] = 1; } if (rd() < .6) o.marca('npc', x + fx * (raioC + 3), 1, z + fz * (raioC + 3), {
          papel: rd() < .35 ? 'crianca' : 'aldeao', reino: REINO }); return true; };
    let nc = 0; const TP = ['loja', 'casa', 'pouso', 'casa', 'pocoes', 'casa', 'loja', 'casa', 'casa'];
      for (const [r, passo, g0] of [[68, 17, 8], [50.5, 26, 14], [77, 19, 0]]) for (let g = g0; g < g0 + 355; g += passo) { const gg = g + (rd() - .5) * 5;
        if (vila(gg, r, r === 68 ? (nc % 3 === 0 ? 5 : 4) : 3, nc % 3 === 1 ? 'chapeu_lume' : 'chapeu_rubro', r === 68 ? TP[nc % 9] : 'casa')) nc++; }
    // --- bosque miúdo: cogumelos, flores, samambaias, lampiões ---
    const luzes = []; for (let x = -85; x <= 85; x++) for (let z = -85; z <= 85; z++) { const i = ix(x, z), R = Math.hypot(x, z);
        if (oc[i] !== 0 || R > 84 || o.pega(x, 1, z) > 0) continue; const k = h01(x, 6, z, 21);
        if ((oc[i + 1] === 1 || oc[i - 1] === 1 || oc[i + D] === 1 || oc[i - D] === 1) && luzes.every(([a, b]) => Math.abs(a - x) + Math.abs(b - z) > 13)) {
          luzes.push([x, z]); lampada(o, x, 1, z); continue; }
      if (k < .009 && R > 47 && !(Math.abs(x) < 24 && z > 40)) {
          cogumelao(o, x, 1, z, 3 + (rd() * 5 | 0), 1.8 + rd() * 1.8, rd() < .5 ? 'chapeu_lume' : 'chapeu_rubro'); continue;
          } const m = ru.n2(x * .08, z * .08 + 40), f = k < .06 ? 'samambaia' : k < .085 ? 'cogumelo_lume' : k < .1 ? 'cogumelo' : m > .3 && k < .45 ?
          (m > .55 ? 'lirio_lua' : 'flor_azul') : m < -.45 && k < .4 ? 'lavanda' : k > .99 ? 'folha_lume' : null; if (f) o.poe(x, 1, z, f); }
    // pedras rúnicas em pé e ilhota do altar
    for (const g of [80, 100, 170, 190, 260, 280, 350, 10]) { const [x, z] = pol(g, 62); if (oc[ix(x, z)] !== 0) continue; o.poe(x, 1, z, 'cantaria_musgo');
        o.poe(x, 2, z, 'runa'); o.poe(x, 3, z, 'cantaria_musgo'); } { const [x, z] = pol(48, 37);
        for (let y = -5; y <= 0; y++) o.disco(x, y, z, 4 - (y + 5) * .1, y ? 'rocha_musgo' : 'musgo'); o.poe(x, 1, z, 'altar');
        for (const [a, b] of DIR4) o.poe(x + a * 2, 1, z + b * 2, 'lirio_lua'); o.poe(x + 1, 1, z + 1, 'bau');
        o.marca('bau', x + 1, 1, z + 1, { saque: 'raro' }); o.marca('segredo', x, 1, z - 1); o.marca('luz_fx', x, 2, z, { tipo: 'magia' }); }
    // gruta sob as raízes, com entrada atrás do trono
    o.oca(-6, -8, -18, 6, -2, -8, 'rocha_musgo', 'musgo', 'rocha_musgo');
      for (let i = 0; i < 10; i++) { for (let x = -7; x <= -6; x++) { const z = -3 - i, y0 = Math.max(-8, -i);
          for (let y = 1; y < 5; y++) o.poe(x, y0 + y, z, 0); o.poe(x, y0, z, i < 8 ? 'escada_madeira_' + S : 'musgo'); o.poe(x, y0 - 1, z, 'terra');
          } } o.limpa(-7, -7, -12, -5, -5, -11); for (const [x, z, b] of [[4, -16, 'cristal_azul'], [-4, -16, 'cristal_verde'], [4, -10, 'cristal_verde'],
        [0, -17, 'cristal_azul']]) { o.poe(x, -7, z, b); o.poe(x, -6, z, 'ponta_azul'); } o.poe(1, -7, -16, 'bau');
      o.marca('bau', 1, -7, -16, { saque: 'epico' }); o.marca('segredo', 0, -7, -13); o.poe(0, -3, -13, 'lanterna_azul');
      for (const [x, z] of [[-3, -12], [3, -13], [2, -15], [-2, -14]]) o.poe(x, -7, z, 'cogumelo_lume');
    // --- gente, guardas e tesouros ---
    const gente = (p, x, y, z) => { const [X, Z] = vaga(o, x, y, z); o.marca('npc', X, y, Z, { papel: p, reino: REINO }); }; gente('aldeao', 5, 1, 58);
      gente('crianca', -4, 1, 67); gente('crianca', -6, 1, 65); gente('mercador', 9, 1, 54); gente('monge', 2, 1, 20); gente('aldeao', 57, 1, 5);
      gente('marinheiro', -5, 1, 48);
    const guarda = (x, y, z, rota) => { const [X, Z] = vaga(o, x, y, z), r = rota && rota.filter(([a, b]) => cabeGente(o, X + a, y, Z + b));
        o.marca('soldado', X, y, Z, r && r.length > 1 ? { reino: REINO, posto: 'ronda', rota: r } : { reino: REINO, posto: 'parado' }); };
      for (const s of [-1, 1]) { guarda(4 * s, 1, 79); guarda(2 * s, 1, 54); } guarda(0, 1, 70, [[0, 0], [2, 10], [-2, 10]]);
      guarda(57, 1, -6, [[0, 0], [0, 12], [-1, 0]]); guarda(-57, 1, 6, [[0, 0], [0, -12], [1, 0]]);
      guarda(12, TOPO + 1, -4, [[0, 0], [-4, -8], [0, 0], [-1, 10]]);
    const bau = (x, y, z, s) => { o.poe(x, y, z, 'bau'); o.marca('bau', x, y, z, { saque: s }); }; bau(-13, TOPO + 1, 4, 'raro'); bau(11, 1, 78, 'comum');
      { const t = irmas[4]; bau(t.x + 4, t.y + 1, t.z - 2, 'comum'); } for (const g of [70, 130, 200, 290, 340]) { const [x, z] = pol(g, 52);
        o.marca('luz_fx', x, 3, z, { tipo: 'magia' }); } o.marca('luz_fx', 0, 70, 30, { tipo: 'petala' });
      o.marca('luz_fx', 26, 72, -14, { tipo: 'petala' }); o.marca('luz_fx', -26, 72, -10, { tipo: 'petala' }); { const [x, z] = pol(97, 47);
        o.marca('doca', x, 1, z); }
    ajeita(o);
  } };
})();
