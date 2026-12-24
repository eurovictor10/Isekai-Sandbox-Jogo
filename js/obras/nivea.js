// Isekai Sandbox — Cristália, capital de Nívea, e a caixa de ferramentas de cidade (Reg.cidade) usada também por Engrena, Safira e Zéfira.
'use strict';
(() => {
  // ================= CAIXA DE FERRAMENTAS =================
  // Convenção: dir 0:+x 1:-x 2:+z 3:-z (lado alto da escada). "Pé" = altura onde a pessoa pisa (o bloco do chão fica em pé-1).
  const VX = [1, -1, 0, 0], VZ = [0, 0, 1, -1];
  const Kit = Reg.cidade = {
    // escrita rápida para obras grandes: mesma conta de Obra.poe, com a seção atual guardada por número; null = não mexe
    turbo(o) { let A = 1e9, B = 0, C = 0, S = null; const sec = (a, b, c) => { const k = a + ',' + c + ',' + b; let s = o.sec.get(k);
      if (!s) o.sec.set(k, s = new Uint16Array(4096)); A = a; B = b; C = c; S = s; };
      o.poe = (x, y, z, id) => { if (id === null || id === undefined) return; if (typeof id === 'string') { const n = ID[id];
        if (n === undefined) throw new Error(`obra ${o.key}: bloco "${id}" não existe`); id = n; }
        const t = o.t, r = t[3]; x = Math.round(x); z = Math.round(z);
          const X = o.x + t[0] + (r === 0 ? x : r === 1 ? -z : r === 2 ? -x : z), Z = o.z + t[2] + (r === 0 ? z : r === 1 ? x : r === 2 ? -z : -x),
          Y = o.y + t[1] + Math.round(y); if (Y < 1 || Y > 250) return;
        const a = X >> 4, b = Y >> 4, c = Z >> 4; if (a !== A || b !== B || c !== C) sec(a, b, c);
          S[(Y & 15) << 8 | (Z & 15) << 4 | X & 15] = GIRA[r][id] + 1; o.n++; };
      let D = 1e9, E = 0, F = 0, Q = null; o.pega = (x, y, z) => { const t = o.t, r = t[3]; x = Math.round(x); z = Math.round(z);
        const X = o.x + t[0] + (r === 0 ? x : r === 1 ? -z : r === 2 ? -x : z), Z = o.z + t[2] + (r === 0 ? z : r === 1 ? x : r === 2 ? -z : -x),
        Y = o.y + t[1] + Math.round(y), a = X >> 4, b = Y >> 4, c = Z >> 4;
        if (a !== D || b !== E || c !== F || !Q) { D = a; E = b; F = c; Q = a === A && b === B && c === C ? S : o.sec.get(a + ',' + c + ',' + b); }
          const v = Q ? Q[(Y & 15) << 8 | (Z & 15) << 4 | X & 15] : 0; return v ? v - 1 : -1; }; },
    // disco e esfera em que a função pode devolver null para "não mexer aqui"
    disco(o, cx, y, cz, r, id, r0 = 0) { const f = typeof id === 'function', R = Math.ceil(r); for (let z = -R; z <= R; z++) for (let x = -R; x <= R;
      x++) { const d = Math.sqrt(x * x + z * z); if (d > r || d < r0) continue; const b = f ? id(x, y, z, d) : id;
      if (b !== null && b !== undefined) o.poe(cx + x, y, cz + z, b); } },
    esfera(o, cx, cy, cz, r, id, ry = r) { const R = Math.ceil(r), H = Math.ceil(ry); for (let y = -H; y <= H; y++) for (let z = -R; z <= R;
      z++) for (let x = -R; x <= R; x++) { const d = Math.sqrt((x * x + z * z) / (r * r) + y * y / (ry * ry)); if (d > 1) continue; const b = id(x, y, z, d);
      if (b !== null && b !== undefined) o.poe(cx + x, cy + y, cz + z, b); } },
    // sorteio com peso: mix(rng, 'neve', 5, 'gelo', 1) → função que devolve um bloco
    mix(rng, ...p) { let s = 0; for (let i = 1; i < p.length; i += 2) s += p[i]; return () => { let q = rng() * s; for (let i = 0; i < p.length;
      i += 2) if ((q -= p[i + 1]) < 0) return p[i]; return p[0]; }; },
    // distância de (x,z) ao segmento a-b
    seg(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1);
      return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); },
    // pinta uma rua sobre o terreno. bloco(x, z, d) decide o calçamento; limpa o mato por cima
    rua(o, pts, larg, bloco, sobre = null) { const R = larg / 2; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1];
      for (let z = Math.floor(Math.min(a[1], b[1]) - R); z <= Math.max(a[1], b[1]) + R; z++) for (let x = Math.floor(Math.min(a[0], b[0]) - R);
      x <= Math.max(a[0], b[0]) + R; x++) {
      const d = this.seg(x, z, a, b); if (d > R) continue;
        const y = sobre === null ? o.chao(x, z) : sobre, q = typeof bloco === 'function' ? bloco(x, z, d) : bloco; if (!q) continue; o.poe(x, y, z, q);
        if (sobre === null) { o.poe(x, y - 1, z, 'cantaria'); o.limpa(x, y + 1, z, x, y + 3, z); } } } },
    // estrada que sai do portão e vai ao encontro do terreno, no máximo um degrau por bloco. rot = lado do portão; de d0 a d1
    saida(o, rot, d0, d1, m, bloco, borda = 'cantaria', base = 'cantaria') { o.em(0, 0, 0, rot, () => { let h = 0;
      const fim = [-m, -2, 0, 2, m].map(a => o.chao(a, -d1 - 2)).sort((a, b) => a - b)[2]; for (let d = d0; d <= d1;
      d++) { const alvo = Math.round(fim * smooth(d0 + 2, d1, d)), k = d < d0 + 4 ? 0 : Math.sign(alvo - h), a0 = h; h += k; const Y = k > 0 ? a0 : h;
      for (let a = -m - 1; a <= m + 1; a++) { const lado = Math.abs(a) > m, c = o.chao(a, -d); for (let y = Math.max(Math.min(c, Y - 1), Y - 14); y < Y;
        y++) o.poe(a, y, -d, base); o.poe(a, Y, -d, lado ? borda : typeof bloco === 'function' ? bloco(a, d, Math.abs(a)) : bloco);
        o.limpa(a, Y + 1, -d, a, Math.max(c, Y + 5) + 1, -d); if (k) o.poe(a, Y + 1, -d, lado ? borda : `escada_pedra_${k > 0 ? 3 : 2}`);
        else if (lado && d % 5 === 0) { o.poe(a, Y + 1, -d, borda); if (d % 10 === 0) o.poe(a, Y + 2, -d, 'lampiao'); } } } }); },
    // lance reto de escada: n degraus a partir do pé y, subindo na direção dir; base preenche por baixo até yb
    degraus(o, x, y, z, dir, larg, n, tipo, base, yb = y) { const m = (larg - 1) / 2, a = Math.floor(m), c = Math.ceil(m);
      for (let i = 0; i < n; i++) for (let j = -a; j <= c; j++) { const X = x + VX[dir] * i + (dir > 1 ? j : 0), Z = z + VZ[dir] * i + (dir < 2 ? j : 0);
      if (base) for (let q = yb; q < y + i; q++) o.poe(X, q, Z, base); o.poe(X, y + i, Z, `escada_${tipo}_${dir}`); o.limpa(X, y + i + 1, Z, X, y + i + 3, Z);
      } },
    // escada caracol quadrada em volta de (cx,cz), do pé y0 ao pé y1. m = raio (1: poço de 3×3). Devolve onde termina
    // ini: quina de partida × 2m (0: -x-z, 1: +x-z, 2: +x+z, 3: -x+z)
    caracol(o, cx, cz, y0, y1, m = 1, tipo = 'pedra', base = 'cantaria', miolo = base, ini = 0) {
      const P = []; for (let i = -m; i < m; i++) P.push([i, -m, 0]); for (let i = -m; i < m; i++) P.push([m, i, 2]); for (let i = m; i > -m;
        i--) P.push([i, m, 1]); for (let i = m; i > -m; i--) P.push([-m, i, 3]);
      let L = y0, i = ini * 2 * m, p; for (; L < y1; i++) { p = P[i % P.length]; const canto = i % (2 * m) === 0, X = cx + p[0], Z = cz + p[1];
        if (canto) { o.poe(X, L - 1, Z, base); o.limpa(X, L, Z, X, L + 2, Z); } else { o.poe(X, L, Z, `escada_${tipo}_${p[2]}`);
        if (o.pega(X, L - 1, Z) <= 0) o.poe(X, L - 1, Z, base); o.limpa(X, L + 1, Z, X, L + (m > 1 ? 3 : 2), Z); L++; } }
      if (miolo) for (let z = -m + 1; z < m; z++) for (let x = -m + 1; x < m; x++) for (let y = y0 - 1; y <= y1 + 1;
        y++) o.poe(cx + x, y, cz + z, y % 6 === 3 && Math.max(Math.abs(x), Math.abs(z)) === m - 1 ? 'luz_cristal' : miolo);
      const f = P[i % P.length]; o.poe(cx + f[0], y1 - 1, cz + f[1], base); return [cx + f[0], cz + f[1]]; },
    // escada de mão do pé y0 ao pé y1 (sobe um bloco a mais, para dar para sair em cima)
    mao(o, x, y0, y1, z) { for (let y = y0; y <= y1; y++) o.poe(x, y, z, 'escada_mao'); },
    // muralha ao longo de um polígono fechado (ou aberto). c = { h, esp, bloco(x,y,z), topo, ameia, plano: raio em que o chão é certamente 0 (consultar o
    // terreno é caro) }
    muralha(o, pts, c, fechada = true) {
      const n = fechada ? pts.length : pts.length - 1, E = c.esp / 2, feito = new Set();
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let z = Math.floor(Math.min(a[1], b[1]) - E);
        z <= Math.max(a[1], b[1]) + E; z++) for (let x = Math.floor(Math.min(a[0], b[0]) - E); x <= Math.max(a[0], b[0]) + E; x++) {
        const d = this.seg(x, z, a, b); if (d > E) continue; const k = x * 512 + z; if (feito.has(k)) continue; feito.add(k);
          const lado = Math.hypot(x, z) - Math.hypot(...this.perto(x, z, a, b)), borda = d > E - 1;
          const g = c.plano && x * x + z * z < c.plano * c.plano ? 0 : Math.min(0, o.chao(x, z)); for (let y = g; y < c.h;
          y++) o.poe(x, y, z, borda || y > c.h - 3 ? c.bloco(x, y, z, lado > 0) : c.miolo || c.bloco(x, 1, z, false)); o.poe(x, c.h, z, c.topo);
        if (borda) { const dente = lado > 0 && (x + z & 3) < 2; o.poe(x, c.h + 1, z, c.ameia); if (dente) o.poe(x, c.h + 2, z, c.ameia); } } } },
    perto(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      return [a[0] + dx * t, a[1] + dz * t]; },
    // vão em arco aberto numa parede: centro x, de z0 a z1, largura 2r+1, altura reta h + meia-volta
    arco(o, x, y, z0, z1, r, h, id = 0, borda = null) { for (let i = -r - 1; i <= r + 1; i++) for (let j = 0; j <= h + r + 1;
      j++) { const k = j <= h ? Math.abs(i) : Math.hypot(i, j - h), dentro = k <= r + .35, ar = borda && k <= r + 1.4;
      if (dentro) o.caixa(x + i, y + j, z0, x + i, y + j, z1, id); else if (ar) { o.poe(x + i, y + j, z0, borda); o.poe(x + i, y + j, z1, borda); } } },
    fogo(o, x, y, z) { o.poe(x, y, z, 'braseiro'); o.marca('luz_fx', x, y + 1, z, { tipo: 'fogueira' }); },
    bau(o, x, y, z, saque = 'comum', segredo = false) { o.poe(x, y, z, 'bau'); o.marca('bau', x, y, z, { saque });
      if (segredo) o.marca('segredo', x, y, z, {}); },
    cama(o, x, y, z) { o.poe(x, y, z, 'cama'); o.marca('cama', x, y, z, {}); },
    viagem(o, x, y, z, lugar, base = 'cantaria') { o.caixa(x - 1, y - 1, z - 1, x + 1, y - 1, z + 1, base); o.poe(x, y, z, 'pedra_viagem');
      o.poe(x, y + 1, z, 'ponta_azul'); o.marca('viagem', x, y, z, { lugar }); },
    // mesa com cadeiras: (x,z) é o centro, comprimento n no eixo x
    mesa(o, x, y, z, n = 1, bloco = 'tabua_escura', luz = 'lampiao') { for (let i = 0; i < n; i++) { const X = x + i - (n >> 1); o.poe(X, y, z, bloco);
      o.poe(X, y, z - 1, 'escada_madeira_3'); o.poe(X, y, z + 1, 'escada_madeira_2'); } if (luz) o.poe(x, y + 1, z, luz); },
    // banco comprido para praças; costas viradas para dir
    banco(o, x, y, z, dir, n = 3, tipo = 'madeira') { for (let i = 0; i < n; i++) { const k = i - (n >> 1);
      o.poe(x + (dir > 1 ? k : 0), y, z + (dir < 2 ? k : 0), `escada_${tipo}_${dir}`); } },
    poste(o, x, y, z, haste = 'cerca', luz = 'lampiao', h = 4) { for (let i = 0; i < h; i++) o.poe(x, y + i, z, haste); o.poe(x, y + h, z, luz); },
    // estátua de guardião com espada fincada à frente, 15 de altura, olhando para -z
    guardiao(o, x, y, z, rot, b, lamina, coroa = lamina) { o.em(x, y, z, rot, () => {
      for (const s of [-1, 1]) { o.caixa(s * 2 - (s > 0 ? 1 : 0), 0, -1, s * 2 + (s < 0 ? 1 : 0), 4, 1, b); o.caixa(s, 0, -2, s * 2, 0, -2, b);
        o.caixa(s * 3, 6, -1, s * 4, 10, 1, b); o.caixa(s * 3, 6, -3, s * 3, 7, -2, b); o.poe(s * 2, 6, -3, b); o.poe(s, 6, -3, b);
        o.caixa(s * 3, 10, -1, s * 5, 11, 1, b); o.poe(s * 5, 12, 0, coroa); }
      o.caixa(-2, 5, -1, 2, 10, 1, b); o.caixa(-3, 3, 2, 3, 10, 2, b); o.caixa(-2, 1, 3, 2, 6, 3, b); o.caixa(-1, 11, -1, 1, 13, 1, b); o.poe(0, 11, -2, b);
        for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) o.poe(a, 14, c, coroa); o.poe(0, 14, 0, b);
      o.caixa(0, 0, -3, 0, 5, -3, lamina); o.caixa(-2, 7, -3, 2, 7, -3, coroa); o.poe(0, 8, -3, b); o.poe(0, 9, -3, coroa); }); },
    // barraca de feira: (x,z) é o meio do balcão, freguês em -z
    barraca(o, x, y, z, rot, c1, c2, merc, prof = 'cerca') { o.em(x, y, z, rot, () => { for (const s of [-2, 2]) { o.caixa(s, 0, 0, s, 2, 0, prof);
      o.caixa(s, 0, 2, s, 2, 2, prof); }
      for (let i = -2; i <= 2; i++) { const c = i & 1 ? c2 : c1; o.poe(i, 3, -1, c); o.poe(i, 3, 0, c); o.poe(i, 4, 1, c); o.poe(i, 3, 2, c);
        o.poe(i, 3, 3, c); } o.poe(-1, 0, 0, merc[0]); o.poe(0, 0, 0, 'tabua'); o.poe(1, 0, 0, merc[1]); if (merc[2]) o.poe(0, 1, 0, merc[2]);
        o.poe(-1, 0, 2, merc[3] || 'barril'); o.poe(0, 2, 1, 'lanterna_papel'); o.poe(0, 3, 1, c1); }); },
    // pinheiro nevado, betula etc: tronco com copa em camadas
    pinheiro(o, x, y, z, h, copa = 'folha_neve', tronco = 'pinheiro') { for (let i = 0; i < h; i++) o.poe(x, y + i, z, tronco); for (let i = 2; i <= h + 1;
      i++) { const r = i > h ? .5 : (h + 1 - i) * .36 + ((i & 1) ? .9 : .2);
      this.disco(o, x, y + i, z, Math.min(r, 3.6), (a, b, c) => a || c || i >= h ? copa : null); } },
    arvore(o, x, y, z, h, r, copa, tronco, rng) { for (let i = 0; i < h; i++) o.poe(x, y + i, z, tronco); const n = 3 + (r > 3 ? 2 : 0);
      for (let k = 0; k < n; k++) { const a = k / n * 6.28 + rng(), d = k ? r * .45 : 0;
      this.esfera(o, Math.round(x + Math.cos(a) * d), y + h + (k ? 0 : 1), Math.round(z + Math.sin(a) * d), r * (k ? .62 : .8), (X, Y, Z, D) => D > .82 &&
      rng() < .3 ? null : copa, r * .55); } o.caixa(x, y, z, x, y + h, z, tronco); },
    // procura perto dali um lugar onde alguém caiba em pé (dois blocos livres e chão firme)
    vaga(o, x, y, z) { const ar = (a, b, c) => { const q = o.pega(a, b, c); return q <= 0 || !SOLID[q]; }, chao = (a, c) => { const q = o.pega(a, y - 1, c);
      return q > 0 ? SOLID[q] : q < 0 && y <= 1 && o.y < 150; }; for (let r = 0; r < 5; r++) for (let c = -r; c <= r; c++) for (let a = -r; a <= r;
      a++) if (Math.max(Math.abs(a), Math.abs(c)) === r && ar(x + a, y, z + c) && ar(x + a, y + 1, z + c) && chao(x + a, z + c)) return [x + a, z + c];
      return [x, z]; },
    // nenhuma marca a menos de r blocos? (para não plantar árvore em cima de gente ou baú)
    livreDeMarcas(o, x, z, r = 2) { return !o.marcas.some(m => Math.abs(m.x - o.x - .5 - x) <= r && Math.abs(m.z - o.z - .5 - z) <= r); },
    npc(o, quem, x, y, z, reino, nome = false) { [x, z] = this.vaga(o, x, y, z); o.marca('npc', x, y, z, nome ? { quem, reino } : { papel: quem, reino }); },
    soldado(o, x, y, z, reino, rota) { [x, z] = this.vaga(o, x, y, z); o.marca('soldado', x, y, z, rota ? { reino, posto: 'ronda', rota }
      : { reino, posto: 'parado' }); },

    // ---- móveis por tipo de cômodo. Retângulo interno x0..x1, z0..z1 (porta em z0), pé y ----
    mobilia(o, tipo, x0, z0, x1, z1, y, rng, E = {}) {
      const mx = x0 + x1 >> 1, mz = z0 + z1 >> 1, L = x1 - x0 + 1, D = z1 - z0 + 1, luz = E.luz || 'lampiao', mad = E.movel || 'tabua_escura',
        p = (x, z, id, dy = 0) => o.poe(x, y + dy, z, id);
      const est = (x, z, h = 2) => { for (let i = 0; i < h; i++) p(x, z, 'estante', i); }, tap = (a, b, c, d) => o.caixa(a, y, b, c, y, d, 'tapete');
      if (tipo === 'sala') { tap(mx - 1, mz - 1, mx + 1, mz + 1); if (L > 4 && D > 4) this.mesa(o, mx, y, mz, L > 6 ? 2 : 1, mad, luz);
        else p(mx, z1, mad), p(mx, z1, luz, 1); est(x0, z1); p(x1, z1, 'barril'); if (D > 5) p(x1, z1 - 1, 'caixote'); p(x0, z0, 'vaso'); }
      else if (tipo === 'quarto') { tap(mx, mz, mx + 1, mz); this.cama(o, x0, y, z1); p(x0 + 1, z1, mad); p(x0 + 1, z1, luz, 1);
        if (L > 4) { this.cama(o, x1, y, z1); } est(x0, z0); p(x1, z0, 'caixote'); p(x1, z0, 'vaso', 1); }
      else if (tipo === 'cozinha') { p(x0, z1, 'forno'); p(x0 + 1, z1, 'caldeirao'); p(x0 + 2, z1, 'barril'); p(x1, z1, 'caixote'); p(x1, z1, 'caixote', 1);
        p(x1, z1 - 1, 'barril'); this.mesa(o, mx, y, mz, Math.min(3, L - 3), mad, luz); }
      else if (tipo === 'loja' || tipo === 'alquimia') { for (let x = x0 + 1; x <= x1; x++) p(x, mz + 1, mad); p(x1, mz + 1, luz, 1);
        const merc = ['caixote', 'barril', 'feno', 'pano_vermelho', 'pano_verde', 'caixote', 'pano_dourado', 'vaso']; for (let x = x0; x <= x1;
        x += 2) if (tipo === 'loja') { const m = rng() * 5 | 0; p(x, z1, merc[m]); p(x, z1, merc[m + 2], 1); if (rng() < .6) p(x, z1, 'vaso', 2);
        } else est(x, z1, 3); p(x0 + 1, z1, tipo === 'loja' ? 'caixote' : 'caldeirao');
        p(x1 - 1 + (L & 1 ? 0 : 1), z1, tipo === 'loja' ? 'barril' : 'mesa_runas'); p(x0, z0, 'vaso'); p(x1, z0, tipo === 'loja' ? 'caixote' : 'vaso');
        tap(mx - 1, z0 + 1, mx + 1, mz - 1); }
      else if (tipo === 'ferraria') { p(x0, z1, 'forno'); p(x0 + 1, z1, 'forno'); p(x0, z1, 'forno', 1); p(x1, z1, 'bancada'); p(x1 - 1, z1, 'barril');
        p(mx, mz, 'bigorna'); p(x1, z0, 'caldeira'); p(x1, z0 + 1, 'caixote'); o.marca('luz_fx', mx, y + 1, mz, { tipo: 'fagulha' }); p(x0, z0, luz); }
      else if (tipo === 'taverna') { for (let x = x0; x <= x1 - 2; x++) p(x, z1 - 2, mad); p(x0 + 1, z1 - 2, luz, 1); for (let x = x0; x <= x1;
        x++) { p(x, z1, x & 1 ? 'barril' : 'caixote'); p(x, z1, x & 1 ? 'barril' : rng() < .5 ? 'vaso' : 'cogumelo_lume', 1); }
        const nz = Math.max(1, (D - 4) / 4 | 0); for (let i = 0; i < nz;
        i++) for (const s of L > 9 ? [-1, 1] : [0]) this.mesa(o, mx + s * (L / 4 | 0) + (s ? 0 : 0), y, z0 + 2 + i * 4, 2, mad, luz); }
      else if (tipo === 'biblioteca') { for (let z = z0 + 1; z <= z1; z += 3) { for (let x = x0; x <= x1; x++) if (x < mx - 1 || x > mx + 1) { est(x, z, 3); }
        } this.mesa(o, mx, y, z1 - 1, 1, mad, luz); p(mx, z1 - 1, 'mesa_runas'); }
      else if (tipo === 'deposito') { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if ((x === x0 || x === x1 || z === z1) && rng() < .75) {
        const b = rng() < .5 ? 'caixote' : 'barril'; p(x, z, b); if (rng() < .4) p(x, z, b, 1); } p(x0, z1, 'feno');
        p(mx, z1, luz, o.pega(mx, y, z1) > 0 && SOLID[o.pega(mx, y, z1)] ? 1 : 0); }
      else if (tipo === 'dormitorio') { for (let x = x0; x <= x1; x += 2) { this.cama(o, x, y, z1); if (x + 1 <= x1) { p(x + 1, z1, mad);
        p(x + 1, z1, luz, 1); } if (D > 5) this.cama(o, x, y, z0); } }
    },

    // ---- casa completa. Porta em -z, profundidade para +z; (x,z) é o meio da fachada ----
    // E (estilo) = { base, parede, parede2, quina, viga, piso, empena, telha, janela, luzPorta, flor, movel, luz }
    // c = { x, z, y, rot, w (meia-largura), d, n (andares), h, eixo, av (sacada), porta, teto:'telhado|terraco|quatro', tipos:[...], cham, reino, npc:[...],
    // loja, bau, rng }
    casa(o, E, c) {
      const { w, d, n = 1, h = 4, eixo = 'z', av = 0, porta = 0, teto = 'telhado', rng } = c, tipos = c.tipos || ['sala', 'quarto'], topo = n * h,
        Z0 = f => f && av ? -1 : 0;
      o.em(c.x, c.y || 0, c.z, c.rot || 0, () => {
        o.caixa(-w, -1, 0, w, -1, d, E.base);
        for (let f = 0; f < n; f++) { const y = f * h, z0 = Z0(f), P = f ? E.parede2 || E.parede : E.parede;
          o.oca(-w, y, z0, w, y + h, d, (x, q, z) => (x === -w || x === w) && (z === z0 || z === d) ? E.quina : q === y ||
            q === y + h ? (f || q ? E.viga : E.base) : !f && q === 1 && E.rodape ? E.rodape : P, f ? E.piso : E.chao || E.piso, E.piso);
          // janelas: fachada, fundos e lados
          const jan = (x, z, alto) => { o.poe(x, y + 2, z, E.janela); if (alto) o.poe(x, y + 3, z, E.janela); };
          const alto = E.janelaAlta; for (let x = -w + 2; x <= w - 2; x += w > 4 ? 3 : 2) { if (f || Math.abs(x - porta) > 1) jan(x, z0, alto);
            if (!(f === 0 && c.fundos)) jan(x, d, alto); }
          for (let z = 2; z <= d - 2; z += 3) { if (!(c.cham && c.cham < 0 && Math.abs(z - (d >> 1)) < 2)) jan(-w, z, alto);
            if (!(c.cham && c.cham > 0 && Math.abs(z - (d >> 1)) < 2)) jan(w, z, alto); }
          if (E.flor && (f || n === 1)) for (let x = -w + 2; x <= w - 2; x += w > 4 ? 3 : 2) if (f || Math.abs(x - porta) > 1) {
            o.poe(x, y + 1, z0 - 1, 'folha'); if (rng() < .8) o.poe(x, y + 2, z0 - 1, E.flor[rng() * E.flor.length | 0]); }
          if (f && av) for (const s of [-w, w]) o.poe(s, y - 1, -1, E.quina); }
        // porta e luz
        o.limpa(porta, 1, 0, porta, 2, 0); if (E.luzPorta) for (const s of [-1, 1]) if (Math.abs(porta + s) < w) o.poe(porta + s, 3, -1, E.luzPorta);
          if (E.toldo && !av) for (let i = -1; i <= 1; i++) o.poe(porta + i, 3, -1, E.toldo);
        // telhado
        if (teto === 'telhado') { o.telhado(-w, Z0(n - 1), w, d, topo, E.telha, eixo, 1, E.empena); const p = eixo === 'z' ? w : (d - Z0(n - 1)) >> 1;
          if (E.chifre && eixo === 'z') for (const z of [Z0(n - 1) - 1, d + 1]) { o.poe(0, topo + p + 2, z, E.chifre); }
          if (eixo === 'z' && w > 3) { o.poe(0, topo + 1, Z0(n - 1), E.janela); if (w > 4) { o.poe(0, topo + 2, Z0(n - 1), E.janela); } } }
        else if (teto === 'quatro') o.telhado4(-w, Z0(n - 1), w, d, topo, E.telha, 1);
        else { o.caixa(-w, topo, Z0(n - 1), w, topo, d, (x, y, z) => x === -w || x === w || z === Z0(n - 1) || z === d ? E.viga : E.piso);
          o.oca(-w, topo + 1, Z0(n - 1), w, topo + 1, d, E.parapeito || E.parede, 0);
          if (E.pinaculo) for (const a of [-w, w]) for (const b of [Z0(n - 1), d]) o.poe(a, topo + 2, b, E.pinaculo); }
        // subida entre andares: lance reto junto à parede direita ou escada de mão no canto
        const terr = teto === 'terraco', reto = d >= 7 && w >= 3, lado = f => (f & 1 ? -1 : 1) * (c.cham > 0 ? -1 : 1),
          usa = (f, s) => (f < n - 1 && lado(f) === s) || (f > 0 && lado(f - 1) === s) || (terr && f === n - 1 && s === lado(f));
        // móveis primeiro, para a subida abrir caminho por cima deles
        for (let f = 0; f < n; f++) { const t = tipos[f] || 'quarto';
          this.mobilia(o, t, -w + 1 + (usa(f, -1) ? 1 : 0), 1 + (f && av ? -1 : 0), w - 1 - (usa(f, 1) ? 1 : 0), d - 1, f * h + 1, rng, E); }
        for (let f = 0; f < (terr ? n : n - 1); f++) { const y = f * h + 1, s = lado(f), X = s * (w - 1); if (reto && f < n - 1) { const zs = d - h - 1;
          o.limpa(X, y, zs - 1, X - s, y + 1, zs - 1); o.limpa(X, y, 1, X, y + h - 2, d - 1); this.degraus(o, X, y, zs, 2, 1, h, E.escada || 'madeira', null);
          o.limpa(X, y + h - 1, zs, X, y + h - 1, zs + h - 2); o.limpa(X - s, y + h, d - 1, X, y + h + 1, d - 1); for (let i = 0; i < h - 1;
          i++) o.poe(X - s, y + h, zs + i, 'cerca'); o.poe(X, y, zs + 3, E.sotao || 'barril'); }
          else { o.limpa(X, y, d - 1, X, y + h + 1, d - 1); this.mao(o, X, y, y + h, d - 1); } }
        // lareira com chaminé por fora
        if (c.cham) { const X = c.cham * w, F = X + c.cham, z = d >> 1, b = E.chamine || 'cantaria', T = topo + (eixo === 'z' ? 3 : w > 4 ? 5 : 4);
          o.caixa(F, -1, z - 1, F, 4, z + 1, b); o.caixa(F, 5, z, F, T, z, b); o.caixa(X, 1, z - 1, X, 3, z + 1, b); this.fogo(o, X, 1, z);
          o.poe(X - c.cham, 1, z, 0); o.poe(X - c.cham, 2, z, 0); o.marca('luz_fx', F, T + 1, z, { tipo: 'vapor' }); }
        // gente, comércio e tesouro
        const G = c.npc || []; G.forEach((q, i) => this.npc(o, q, i ? -1 : 0, 1, i ? 2 : c.loja ? d - 2 : (d >> 1) - 2 + (i ? 1 : 0), c.reino));
          if (c.loja) o.marca('loja', 0, 1, d - 2, { tipo: c.loja }); if (c.bau) this.bau(o, -w + 1, (n - 1) * h + 1, (n > 1 ? 2 : d - 2), c.bau);
      });
    },
  };

  // ================= CRISTÁLIA =================
  // Eixo sul → norte: portão, avenida dos pinheiros, lago congelado com o floco de luz, escadaria e o palácio de agulhas.
  const NO = { base: 'cantaria', rodape: 'cantaria', parede: 'tabua_escura', parede2: 'enxaimel', quina: 'pinheiro', viga: 'tabua_escura', piso: 'tabua',
    empena: 'tabua_escura', telha: 'neve', janela: 'janela', luzPorta: 'tocha', chifre: 'cerca', movel: 'tabua_escura' };
  const NB = { ...NO, parede: 'cantaria', parede2: 'tabua_escura' }, NC = { ...NO, parede: 'enxaimel', parede2: 'enxaimel', empena: 'enxaimel' };

  // Cristal facetado de seis lados, podendo inclinar (dx,dz por bloco de altura). Quinas acesas, miolo iluminado
  function agulha(o, x, y, z, h, r, dx = 0, dz = 0, giro = 0, corpo = 'gelo', pe = 'gelo_azul') {
    const co = Math.cos(giro), si = Math.sin(giro); for (let i = 0; i <= h;
      i++) { const k = i / h, R = k < .08 ? r * (.8 + 2.5 * k) : k < .4 ? r : r * (1 - (k - .4) / .6), cx = x + dx * i, cz = z + dz * i, X0 = Math.round(cx),
      Z0 = Math.round(cz), q = Math.ceil(R) + 1, mole = R > 2.6;
      for (let b = -q; b <= q; b++) for (let a = -q; a <= q;
        a++) { const u = X0 + a - cx, v = Z0 + b - cz, U = u * co - v * si, V = u * si + v * co, d = Math.max(Math.abs(V),
        Math.abs(U) * .866 + Math.abs(V) * .5); if (d > R && !(R < 1 && !a && !b)) continue;
        if (mole && d < R - 1.25) { if (!a && !b && i % 5 === 2) o.poe(X0, y + i, Z0, 'luz_cristal'); continue; }
        const g = Math.atan2(V, U) / 1.0472, quina = Math.abs(g - Math.round(g)) * 1.0472 * Math.max(R, 1.2) < .55;
          o.poe(X0 + a, y + i, Z0 + b, k > .93 ? 'luz_cristal' : quina && R > 1.6 ? 'cristal_azul' : k < .3 &&
          (hash3(X0 + a, i, Z0 + b, 3) & 255) / 255 > k * 3 ? pe : corpo); } }
  }
  // Tufo de cristais menores saindo do chão
  const tufo = (o, x, y, z, n, h, rng) => { for (let i = 0; i < n;
    i++) { const a = i / n * 6.28 + rng(), t = i ? .28 + rng() * .22 : 0, H = h * (i ? .45 + rng() * .35 : 1);
    agulha(o, x + Math.cos(a) * (i ? 1.5 : 0), y, z + Math.sin(a) * (i ? 1.5 : 0), Math.round(H), i ? 1.2 : 1.9, Math.cos(a) * t, Math.sin(a) * t, rng()); }
    };
  // Torre redonda de tijolo de gelo com cinta, ameias e agulha no topo
  function torre(o, x, z, r, h, H, y0 = 0) {
    for (let y = y0; y <= h; y++) { const cinta = y === h - 4 || y === h || (y - y0) % 14 === 13, R = y >= h - 2 ? r + 1 : r;
      Kit.disco(o, x, y, z, R, (a, b, c, d) => d > R - 1.3 ? (cinta ? 'gelo_azul' : y < y0 + 3 ? 'cantaria' : 'tijolo_gelo') : y === h ? 'marmore_polido' :
      d > R - 2.3 ? 'tijolo_gelo' : null); }
    for (let a = 0; a < 16; a += 2) { const X = Math.round(x + Math.cos(a / 16 * 6.283) * (r + 1)), Z = Math.round(z + Math.sin(a / 16 * 6.283) * (r + 1));
      o.poe(X, h + 1, Z, 'neve'); o.poe(X, h + 2, Z, 'ponta_azul'); }
    for (let a = 0; a < 4; a++) for (let y = y0 + 6; y < h - 6; y += 7) { const X = Math.round(x + VX[a] * r), Z = Math.round(z + VZ[a] * r);
      o.caixa(X, y, Z, X, y + 2, Z, 'vitral'); }
    const T = Math.round(H * .6); if (H) { for (let i = 0; i <= T; i++) { const R = (r - .1) * (1 - i / T) ** .85 + (i ? 0 : 1);
      Kit.disco(o, x, h + 1 + i, z, R, i === 0 ? 'neve' : i % 6 === 5 ? 'cristal_azul' : i < 2 ? 'neve' : 'gelo_azul', Math.max(0, R - 1.6)); }
      agulha(o, x, h + T - 3, z, H - T + 6, 1.3, 0, 0, .3); }
  }

  function palacio(o, ctx) {
    const { rng } = ctx, K = Kit, T = 6, dentro = (x, z) => Math.hypot(x, z) < 78;       // T = altura do terraço (pé = 7)
    // agulhas atrás e em volta: a coroa de cristal
    for (const [x, z, h, r, dx, dz] of [[0, -73, 96, 5, 0, -.03], [-15, -71, 78, 4.6, -.1, -.05], [15, -71, 74, 4.6, .1, -.05], [-27, -66, 58, 4.2, -.2,
      -.06], [27, -66, 62, 4.2, .19, -.06], [-37, -57, 38, 3.4, -.3, -.04], [37, -57, 42, 3.4, .28, -.04], [-22, -74, 44, 3, -.24, -.1],
      [22, -74, 40, 3, .26, -.1], [-8, -77, 60, 3, -.06, -.12], [9, -77, 54, 3, .1, -.1]]) agulha(o, x, 0, z, h, r, dx, dz, rng());
    // terraço
    o.caixa(-36, 0, -78, 36, T, -30, (x, y, z) => { if (!dentro(x, z)) return null;
      const f = z === -30 || Math.abs(x) === 36 || !dentro(x + Math.sign(x), z - 1);
      return y === T ? (f ? 'gelo_azul' : (x & 7) === 0 || (z & 7) === 0 ? 'tijolo_gelo' : 'marmore_polido') : f ? ((x + z) % 5 === 0 ? 'gelo_azul' :
      y === T - 1 ? 'neve' : 'tijolo_gelo') : y > 3 ? 'cantaria' : null; });
    for (let x = -36; x <= 36; x++) if (Math.abs(x) > 8) { o.poe(x, T + 1, -30, 'tijolo_gelo'); if (x % 5 === 0) { o.poe(x, T + 2, -30, 'gelo_azul');
      o.poe(x, T + 3, -30, 'ponta_azul'); } } for (let z = -68; z < -30; z++) for (const s of [-36, 36]) if (dentro(s, z)) {
      o.poe(s, T + 1, z, 'tijolo_gelo'); if (z % 5 === 0) { o.poe(s, T + 2, z, 'gelo_azul'); o.poe(s, T + 3, z, 'ponta_azul'); } }
    // escadaria cerimonial com guardiões
    K.degraus(o, 0, 1, -24, 3, 15, 6, 'branca', 'tijolo_gelo', 0); for (const s of [-1, 1]) { o.caixa(s * 9, 0, -30, s * 14, T, -24, 'tijolo_gelo');
      o.caixa(s * 9, T, -30, s * 14, T, -24, 'gelo_azul'); K.guardiao(o, s * 12, T + 1, -26, 2, 'gelo_azul', 'cristal_azul', 'luz_cristal');
      K.fogo(o, s * 9, 7, -24); tufo(o, s * 19, 0, -27, 5, 16, rng); tufo(o, s * 29, 0, -27, 5, 11, rng); }
    o.caixa(-2, T, -36, 2, T, -30, 'pano_azul');
    // nave do trono
    const P = 26, N0 = -62, N1 = -35; o.oca(-12, T, N0, 12, P, N1, (x, y, z) => y === 22 ? 'friso_dourado' : (Math.abs(x) === 12 && (z - N1) % 5 === 0) ||
      y === P || y < T + 4 ? 'gelo_azul' : 'tijolo_gelo', (x, y, z) => Math.abs(x) < 3 ? (Math.abs(x) === 2 ? 'friso_dourado' : 'pano_azul') : (x + z) & 1 ?
      'marmore_polido' : 'gelo_azul');
    // telhado íngreme de vidro e neve (dois blocos por degrau)
    for (let i = 0; i <= 13; i++) for (let z = N0; z <= N1; z++) for (const s of [-1, 1]) for (const q of [0, 1]) { const costela = (z - N1) % 5 === 0;
      o.poe(s * (13 - i), P + i * 2 + q, z, costela ? 'cristal_azul' : i < 2 ? 'neve' : i % 4 === 3 ? 'gelo' : 'gelo_azul'); }
    for (const z of [N1]) for (let i = 0; i < 13; i++) for (const q of [0, 1]) for (let x = -(12 - i); x <= 12 - i;
      x++) { const d = Math.hypot(x, P + i * 2 + q - 31);
      o.poe(x, P + i * 2 + q, z, d < 4.6 ? (d > 3.6 ? 'friso_dourado' : (Math.abs(x) === Math.abs(P + i * 2 + q - 31) || !x || P + i * 2 + q === 31) ?
      'cristal_azul' : 'vitral') : 'tijolo_gelo'); }
    for (let z = N1 + 1; z > N0; z--) if ((z - N1) % 5 === 0) for (const s of [-1, 1]) { o.caixa(s * 13, T, z, s * 14, 20, z, 'tijolo_gelo');
      o.poe(s * 14, 21, z, 'gelo_azul'); o.poe(s * 13, 21, z, 'tijolo_gelo'); o.caixa(s * 13, 22, z, s * 13, 25, z, 'gelo_azul');
      o.poe(s * 14, 22, z, 'ponta_azul'); o.poe(s * 13, 26, z, 'cristal_azul'); }
    for (let z = N1 - 5; z >= N0 + 5; z -= 5) for (const s of [-12, 12]) for (const e of [1, 2, 3, 4]) if (e > 1 && e < 4) o.caixa(s, T + 6, z + e, s, T + 15,
      z + e, 'vitral');
    // colunas, lustres e estandartes
    for (let z = N1 - 5; z >= N0 + 6; z -= 5) for (const s of [-7, 7]) { o.caixa(s, T + 1, z, s, P - 1, z, 'coluna'); o.poe(s, T + 1, z, 'gelo_azul');
      o.poe(s, P - 1, z, 'gelo_azul'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { o.poe(s + a, P - 1, z + b, 'gelo');
      if (a) { o.poe(s + a, T + 9, z + b, 'estandarte_nivea'); o.poe(s + a, T + 8, z + b, 'estandarte_nivea'); } }
      o.poe(s - Math.sign(s), T + 5, z, 'cristal_azul'); }
    for (let z = N1 - 3; z > -57; z -= 5) for (const s of [-3, 3]) o.poe(s, T, z, 'luz_cristal');
    for (const z of [-41, -48]) { o.caixa(0, 18, z, 0, P + 12, z, 'corrente');
      K.disco(o, 0, 17, z, 3.2, (a, y, c, d) => d > 2.2 ? 'luz_cristal' : d < .5 ? 'friso_dourado' : null);
      for (const [a, c] of [[1, 0], [2, 0], [-1, 0], [-2, 0], [0, 1], [0, 2], [0, -1], [0, -2]]) o.poe(a, 17, z + c, 'gelo_azul'); }
    // portal
    K.arco(o, 0, T + 1, N1, N1, 2, 6, 0, 'cristal_azul'); for (const s of [-1, 1]) { torre(o, s * 15, N1 + 1, 4, 40, 24, T);
      o.poe(s * 4, T + 7, N1 + 1, 'estandarte_nivea'); o.poe(s * 4, T + 6, N1 + 1, 'estandarte_nivea'); }
    // torre central: a sala do trono embaixo, aposentos, biblioteca e mirante em cima
    const X = 0, Z = -62; for (let y = T; y <= 66;
      y++) { const r = y < 46 ? 11 : y < 58 ? 9 : 7.5, corte = y === 45 || y === 57 || y === 66, R = corte || y === 44 ? r + 1 : r;
      K.disco(o, X, y, Z, R, (a, b, c, d) => d > R - 1.35 ? (corte ? 'gelo_azul' : y % 9 === 8 ? 'gelo_azul' : 'tijolo_gelo') : y === T || y === 27 ||
      y === 36 || y === 45 ? ((a + c) & 1 ? 'marmore_polido' : 'tijolo_gelo') : y > 56 && corte ? 'tijolo_gelo' : 0); }
    for (let a = 0; a < 24; a++) { const g = a / 24 * 6.283, q = (r, y, id) => o.poe(X + Math.cos(g) * r, y, Z + Math.sin(g) * r, id);
      if (a % 2) { q(12, 46, 'neve'); q(12, 47, 'ponta_azul'); q(10, 58, 'neve'); q(10, 59, 'ponta_azul'); } else q(12, 46, 'grade_ferro');
      if (a % 3 === 0) { for (let y = 29; y < 33; y++) q(11, y, 'vitral'); for (let y = 38; y < 42; y++) q(11, y, 'vitral'); for (let y = 49; y < 55;
      y++) q(9, y, 'vitral'); } if (a % 3 === 1) for (let y = 8; y < 45; y++) q(11.6, y, y % 9 === 8 ? 'cristal_azul' : 'gelo_azul'); }
    agulha(o, X, 66, Z, 58, 7, 0, 0, .52); for (let i = 0; i < 6; i++) { const g = i * 1.047;
      agulha(o, X + Math.cos(g) * 9, 57, Z + Math.sin(g) * 9, 22 + (i & 1) * 8, 1.9, Math.cos(g) * .12, Math.sin(g) * .12, g); }
    // abre a torre para a nave e monta o trono
    for (let y = T + 1; y < 24; y++) for (let x = -9; x <= 9; x++) for (let z = -49; z >= -57; z--) { const L = 9 - Math.max(0, y - 16) * .9;
      if (Math.abs(x) <= L) o.poe(x, y, z, 0); else if (Math.abs(x) <= L + 1.2 && z === -50) o.poe(x, y, z, 'cristal_azul'); }
    for (let i = 0; i < 3; i++) { o.caixa(-4 + i, T + 1 + i, -67, 4 - i, T + 1 + i, -60 - i, 'gelo_azul');
      K.degraus(o, 0, T + 1 + i, -59 - i, 3, 5, 1, 'branca', null); } o.caixa(-1, T + 4, -65, 1, T + 6, -65, 'marmore_polido');
      o.poe(0, T + 4, -64, 'escada_branca_3'); o.poe(-1, T + 4, -64, 'gelo_azul'); o.poe(1, T + 4, -64, 'gelo_azul');
    for (let i = -4; i <= 4; i++) agulha(o, i * .8, T + 4, -67, 14 - Math.abs(i) * 2, i ? .9 : 1.4, i * .1, 0, 0, 'cristal_azul', 'cristal_azul');
    // câmara do selo, sob o trono
    K.esfera(o, 0, -7, -62, 11.5, (x, y, z, d) => y < -4 ? null : d > .9 ? ((x * 7 + y * 3 + z * 5) % 11 === 0 ? 'cristal_azul' : 'gelo_azul') : 0, 9);
      K.disco(o, 0, -11, -62, 11, (x, y, z, d) => d < 3 ? 'marmore_polido' : Math.abs(x) === Math.abs(z) || !x || !z ? 'cristal_azul' : 'gelo_azul');
      K.disco(o, 0, -10, -62, 2.4, 'marmore_polido'); o.poe(0, -9, -62, 'selo'); o.marca('selo', 0, -9, -62, { reino: 'nivea' });
      K.degraus(o, 0, -10, -58, 3, 3, 1, 'branca', null); o.poe(0, -10, -59, 'escada_branca_3');
    for (let i = 0; i < 8; i++) if (i !== 4) { const g = i * .785 + .39;
      agulha(o, Math.round(Math.cos(g) * 9), -10, Math.round(-62 + Math.sin(g) * 9), 5 + (i & 1) * 2, 1.3, -Math.cos(g) * .12, -Math.sin(g) * .12, g); }
      K.soldado(o, 3, -10, -58, 'nivea'); o.marca('luz_fx', 0, -7, -62, { tipo: 'magia' }); for (let y = -10; y < -7; y++) for (let z = -65; z <= -63;
      z++) for (const x of [-4, -3]) if (KIND[Math.max(0, o.pega(x, y, z))]) o.poe(x, y, z, 0);
    // poços de escada nas colunas do fundo: direita sobe, esquerda desce à câmara do selo
    for (const s of [-1, 1]) { const cx = s * 7, cz = -64, y1 = s > 0 ? 47 : T + 5; for (let y = s > 0 ? T + 1 : -11; y <= y1; y++) for (let x = -2; x <= 2;
      x++) for (let z = -2; z <= 2; z++) { const b = Math.abs(x) === 2 || Math.abs(z) === 2; if (y > 45 && !b) { if (y < 48) o.poe(cx + x, y, cz + z, 0);
      continue; } if (y > 45) { if (o.pega(cx + x, y, cz + z) <= 0) o.poe(cx + x, y, cz + z, 'tijolo_gelo');
      } else o.poe(cx + x, y, cz + z, b ? (Math.abs(x) === 2 && Math.abs(z) === 2 ? 'gelo_azul' : 'tijolo_gelo') : 0); } }
    K.caracol(o, 7, -64, T + 1, 46, 1, 'branca', 'tijolo_gelo', 'gelo_azul', 3);
      K.caracol(o, -7, -64, -10, T + 1, 1, 'branca', 'tijolo_gelo', 'gelo_azul', 1);
    for (const s of [-1, 1]) { o.limpa(s * 6, T + 1, -62, s * 6, T + 2, -62); o.poe(s * 6, T + 3, -62, 'luz_cristal'); } o.limpa(-5, -10, -65, -4, -9, -64);
      o.limpa(5, 28, -65, 5, 29, -65); o.limpa(8, 37, -66, 8, 38, -66); o.limpa(6, 46, -62, 8, 47, -62); o.caixa(-9, T + 5, -66, -5, T + 5, -62, 'gelo_azul');
      o.poe(-7, T + 6, -64, 'luz_cristal'); o.caixa(5, 48, -66, 9, 48, -62, 'gelo_azul'); tufo(o, 7, 49, -64, 4, 7, rng);
    // aposentos reais (pé 28)
    { const y = 28; K.disco(o, 0, y, -62, 3.5, 'tapete'); K.cama(o, -1, y, -70); K.cama(o, 0, y, -70); o.caixa(-1, y, -69, 0, y, -69, 'cama'); o.caixa(-2, y, -71, 1, y + 2, -71, 'pano_azul');
      o.caixa(-2, y + 3, -71, 1, y + 3, -69, 'pano_azul'); for (const x of [-3, 2]) o.poe(x, y, -70, 'lampiao');
      o.caixa(-9, y, -62, -9, y + 2, -58, 'estante'); K.mesa(o, 0, y, -56, 2); o.poe(-7, y, -67, 'vaso'); K.bau(o, 3, y, -70, 'raro'); K.fogo(o, -8, y, -65);
      o.poe(0, 34, -62, 'lanterna_azul'); o.poe(0, 35, -62, 'corrente'); }
    // biblioteca do gelo (pé 37)
    { const y = 37; for (const [x, z] of [[-8, -58], [-9, -61], [-8, -66], [-4, -70], [0, -71], [4, -54], [-4, -54], [8, -59]]) {
      o.caixa(x, y, z, x + (Math.abs(x) < 5 ? 1 : 0), y + 3, z + (Math.abs(x) < 5 ? 0 : 1), 'estante'); } o.poe(0, y, -62, 'mesa_runas');
      K.disco(o, 0, y, -62, 2.4, (a, q, c, d) => d > 1.4 ? 'tapete' : null); K.npc(o, 'sabio', 0, y, -60, 'nivea'); o.poe(0, 44, -62, 'luz_cristal');
      K.bau(o, -5, y, -68, 'comum'); o.poe(-3, y, -58, 'lampiao'); }
    // mirante (pé 46): o prêmio da subida
    for (const [a, b, c, d] of [[-1, -54, 1, -52], [-9, -63, -8, -61], [8, -59, 9, -58]]) o.limpa(a, 46, b, c, 48, d);
    K.npc(o, 'nobre', -4, 46, -53, 'nivea'); K.bau(o, -10, 46, -66, 'raro');
    // varanda alta (pé 58): passa por cima do telhado da nave e mostra a cidade inteira
    K.caracol(o, 0, -62, 46, 58, 2, 'branca', 'tijolo_gelo', 'gelo_azul', 0); o.limpa(-1, 58, -56, 1, 60, -54); for (let a = 0; a < 48;
      a++) { const g = a / 48 * 6.283, x = Math.round(Math.cos(g) * 10), z = Math.round(-62 + Math.sin(g) * 10);
      if (o.pega(x, 57, z) > 0 && (o.pega(x, 58, z) <= 0 || (z > -55 && Math.abs(x) < 5))) { o.poe(x, 58, z, 'grade_ferro'); if (z > -55) o.poe(x, 59, z, 0);
      } } for (const x of [-2, 2]) o.poe(x, 58, -54, 'lampiao'); for (const [x, z] of [[-4, -59], [4, -59]]) o.poe(x, 58, z, 'lampiao');
      K.bau(o, -4, 58, -64, 'epico', true); K.npc(o, 'monge', 4, 58, -64, 'nivea'); for (const [x, z] of [[-10, -62], [0, -52]]) o.poe(x, 46, z, 'lampiao');
    // alas: salão de banquetes a oeste, quartel dos lanceiros a leste
    for (const s of [-1, 1]) { const x0 = s > 0 ? 13 : -32, x1 = s > 0 ? 32 : -13;
      o.oca(x0, T, -57, x1, 16, -42, (x, y, z) => ((x - x0) % 6 === 0 && (z === -57 || z === -42)) || y === 16 || y === T + 1 ? 'gelo_azul' : 'tijolo_gelo',
      (x, y, z) => (x + z) & 1 ? 'marmore_polido' : 'tabua_escura', 'tabua_escura'); o.telhado4(x0, -57, x1, -42, 17, 'neve', 1);
      for (let x = x0 + 2; x < x1 - 1; x += 6) for (const z of [-57, -42]) for (const q of [0, 1, 2]) o.caixa(x + q, T + 4, z, x + q, T + 8, z,
      q === 1 ? 'vitral' : 'gelo_azul'); K.arco(o, x0 + 9, T + 1, -42, -42, 1, 3, 0, 'gelo_azul');
      for (const x of [x0, x1]) for (const z of [-57, -42]) { o.caixa(x, 17, z, x, 19, z, 'gelo_azul'); agulha(o, x, 20, z, 9, 1.3); }
      o.limpa(s * 12, T + 1, -50, s * 13, T + 3, -49); for (const z of [-54, -46]) for (const q of [4, 10, 16]) { o.poe(x0 + q, 15, z, 'corrente');
        o.poe(x0 + q, 14, z, 'luz_cristal'); } }
    for (let x = -29; x <= -17; x++) { o.poe(x, 7, -50, 'tabua_escura');
      if (x % 2) for (const [z, r] of [[-51, 3], [-49, 2]]) o.poe(x, 7, z, 'escada_madeira_' + r); if (x % 4 === 0) o.poe(x, 8, -50, 'lampiao'); }
      for (const x of [-29, -23, -17]) for (const y of [7, 8, 9, 10, 11]) for (const z of [-56, -43]) if (o.pega(x, y, z) <= 0 && y > 8) o.poe(x, y, z,
      'estandarte_nivea'); o.caixa(-31, T, -51, -14, T, -49, 'pano_azul');
      for (const x of [-27, -23, -19]) o.poe(x, 8, -50, x % 2 && x > -24 ? 'vaso' : 'cogumelo_lume'); o.poe(-25, 8, -50, 'vaso'); K.fogo(o, -31, 7, -50);
      for (const x of [-30, -28, -26, -24]) { o.poe(x, 7, -56, x % 4 ? 'forno' : 'barril'); o.poe(x + 1, 7, -56, 'caixote'); }
      K.npc(o, 'nobre', -20, 7, -47, 'nivea'); K.npc(o, 'estalajadeiro', -24, 7, -54, 'nivea'); K.bau(o, -15, 7, -56, 'comum');
    for (const x of [16, 20, 24, 28]) { K.cama(o, x, 7, -56); o.poe(x + 1, 7, -56, 'caixote'); } o.caixa(30, 7, -52, 30, 8, -48, 'estante');
      o.poe(28, 7, -44, 'bigorna'); o.poe(30, 7, -44, 'bancada'); K.mesa(o, 22, 7, -48, 3); K.soldado(o, 18, 7, -45, 'nivea'); K.bau(o, 31, 7, -56, 'raro');
    // corte e guarda
    K.npc(o, 'rei_ivarr', 0, T + 4, -63, 'nivea', true); K.npc(o, 'nobre', -5, 7, -52, 'nivea'); K.npc(o, 'sabio', 5, 7, -55, 'nivea');
      for (const s of [-1, 1]) { K.soldado(o, s * 5, 7, -58, 'nivea'); K.soldado(o, s * 5, 7, -33, 'nivea'); }
      K.soldado(o, -20, 7, -34, 'nivea', [[0, 0], [40, 0]]);
  }

  // O lago: gelo com um floco de seis braços aceso por baixo, fonte congelada no centro, margens com bancos e fogueiras
  function lago(o, ctx) {
    const { rng } = ctx, K = Kit, R = 23, cz = 8;
    K.disco(o, 0, 0, cz, R + 7, (x, y, z, d) => { const b = d + Math.sin(Math.atan2(z, x) * 5) * .8;
      return b < R - 3 ? 'gelo_azul' : b < R ? 'gelo' : b < R + 1.4 ? 'neve' : b < R + 6 ? ((x * 3 + z * 5) % 7 === 0 ? 'cantaria' : 'calcamento') :
      'tijolo_gelo'; });
    K.disco(o, 0, -1, cz, R, 'agua'); K.disco(o, 0, -2, cz, R, (x, y, z, d) => (x * x + z * 3) % 13 === 0 ? 'cristal_azul' : 'gelo_azul');
    for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3, c = Math.cos(g), s = Math.sin(g); for (let t = 5; t < R - 2;
      t += .5) o.poe(c * t, 0, cz + s * t, 'cristal_azul'); for (const [t, l] of [[9, 4], [14, 6], [18, 3]]) for (const e of [-1, 1]) {
      const h = g + e * Math.PI / 3; for (let q = 0; q <= l; q += .5) o.poe(c * t + Math.cos(h) * q, 0, cz + s * t + Math.sin(h) * q, 'cristal_azul'); } }
    for (let a = 0; a < 6; a++) { const g = a * Math.PI / 3 + .52; for (let q = -2; q <= 2; q += .5) { const t = 8 - Math.abs(q) * .4;
      o.poe(Math.cos(g) * t - Math.sin(g) * q, 0, cz + Math.sin(g) * t + Math.cos(g) * q, 'luz_cristal'); } }
    // fonte congelada
    K.disco(o, 0, 1, cz, 3.6, 'tijolo_gelo'); K.disco(o, 0, 1, cz, 2.6, 'gelo_azul'); tufo(o, 0, 1, cz, 9, 17, rng);
      o.marca('luz_fx', 0, 8, cz, { tipo: 'magia' });
    for (let i = 0; i < 8; i++) { const g = i * .785 + .39, x = Math.round(Math.cos(g) * 27.5), z = Math.round(cz + Math.sin(g) * 27.5);
      if (i & 1) { K.fogo(o, x, 1, z); } else { K.poste(o, x, 1, z, 'cerca', 'lampiao', 3); } } K.banco(o, 0, 1, cz + 25, 2, 5);
      K.banco(o, -25, 1, cz + 4, 1, 3); K.banco(o, 25, 1, cz + 4, 0, 3);
    // buraco de pesca com pescador, e o segredo no fundo do lago
    o.limpa(-14, 0, cz + 15, -13, 0, cz + 16); o.caixa(-14, 0, cz + 15, -13, 0, cz + 16, 'agua'); o.poe(-15, 1, cz + 16, 'barril');
      o.poe(-12, 1, cz + 17, 'escada_madeira_0'); K.npc(o, 'marinheiro', -12, 1, cz + 15, 'nivea');
      for (let i = 0; i < 3; i++) K.npc(o, i ? 'crianca' : 'aldeao', [10, -9, 13][i], 1, cz + [9, -8, -7][i], 'nivea');
    K.disco(o, -14, -2, cz + 15, 2, 'agua'); K.disco(o, -14, -3, cz + 15, 3, 'agua'); K.disco(o, -14, -4, cz + 15, 3, 'gelo_azul');
      K.bau(o, -15, -3, cz + 14, 'raro', true); o.poe(-12, -3, cz + 14, 'luz_cristal');
  }

  // Observatório da aurora: cúpula de vidro sobre um rochedo de gelo, com luneta de latão apontada para o norte
  function observatorio(o, ctx, x, z) {
    const { rng } = ctx, K = Kit, H = 13; o.em(x, 0, z, 0, () => {
      for (let y = 0; y <= H; y++) K.disco(o, 0, y, 0, 15 - y * .38 + Math.sin(y * 1.7) * .5, (a, b, c, d) => y === H ? 'marmore_polido' : (hash3(a, y, c,
        7) & 7) < (y > 8 ? 4 : 2) ? 'neve' : (hash3(a >> 1, y >> 1, c >> 1, 9) & 3) ? 'rocha' : 'gelo_azul');
      const subida = () => K.degraus(o, 0, 1, 16 + 4, 3, 4, H, 'pedra', 'cantaria', 0); subida(); for (const s of [-2, 3]) for (let i = 0; i < H;
        i += 3) { o.caixa(s, 0, 20 - i, s, i + 2, 20 - i, 'cantaria'); o.poe(s, i + 3, 20 - i, 'lampiao'); }
      K.disco(o, 0, H, 0, 10, 'marmore_polido'); K.disco(o, 0, H + 1, 0, 10, (a, b, c, d) => d > 9 && !(c > 6 && Math.abs(a) < 3) ? 'grade_ferro' : null);
        subida();
      for (let y = H + 1; y < H + 7; y++) K.disco(o, 0, y, 0, 7, (a, b, c, d) => d > 5.9 ? ((Math.round(Math.atan2(c, a) * 2.55) & 1) ||
        y === H + 6 ? 'tijolo_gelo' : y > H + 2 && y < H + 6 ? 'vitral' : 'gelo_azul') : 0);
      K.esfera(o, 0, H + 6, 0, 7.4, (a, b, c, d) => b < 1 ? null : c < -1 && Math.abs(a) < 2 ? 0 : d > .83 ? (Math.abs(a) === 3 ||
        !(b % 4) ? 'latao' : 'vidro') : 0, 8);
      o.limpa(0, H + 1, 5, 1, H + 2, 8); for (let i = -2; i < 9; i++) { const Y = H + 4 + i * .75, Z = 1 - i;
        o.esfera(0, Math.round(Y), Math.round(Z), i > 5 ? 1.5 : 1, i === 8 ? 'vidro' : i % 3 === 0 ? 'cobre' : 'latao'); }
        o.caixa(0, H + 1, 1, 0, H + 4, 1, 'latao_rebite'); K.disco(o, 0, H + 1, 1, 1.5, 'engrenagem'); o.poe(0, H + 1, 3, 0);
      for (const [a, c] of [[-4, 3], [-5, 1], [4, 3], [5, 1]]) o.caixa(a, H + 1, c, a, H + 3, c, 'estante'); o.poe(-4, H + 1, -2, 'mesa_runas');
        o.poe(4, H + 1, -2, 'tabua_escura'); o.poe(4, H + 2, -2, 'lampiao'); K.npc(o, 'sabio', 2, H + 1, 3, 'nivea'); K.bau(o, -3, H + 1, -4, 'raro'); });
    // gruta por baixo do rochedo: entrada escondida atrás
    o.em(x, 0, z, 0, () => { K.esfera(o, 0, 4, -2, 7, (a, b, c, d) => b < -3 ? null : d > .85 ? (hash3(a, b, c, 5) % 5 ? 'gelo_azul' : 'cristal_azul') : 0,
      4.6); o.limpa(-17, 1, -3, -3, 2, -2); o.caixa(-17, 0, -3, -6, 0, -2, 'gelo_azul'); o.poe(-17, 1, -4, 'ponta_azul'); K.bau(o, 0, 1, 2, 'epico', true);
      tufo(o, -2, 1, 2, 3, 4, rng); tufo(o, 4, 1, -3, 3, 5, rng); });
  }

  // Arena rebaixada, com arquibancada em degraus e um círculo de runas na neve
  function arena(o, ctx, x, z) {
    const K = Kit; o.em(x, 0, z, 0, () => {
      K.disco(o, 0, 0, 0, 20, (a, y, c, d) => { const n = Math.max(0, Math.min(6, Math.floor((d - 10) / 1.5))), Y = -4 + n, g = Math.atan2(c, a),
        borda = d > 19; for (let q = -5; q < Y; q++) o.poe(a, q, c, 'cantaria');
        o.poe(a, Y, c, d < 9.6 ? (Math.abs(d - 7) < .6 ? 'runa' : d < 1.5 ? 'cristal_azul' : 'neve') : borda ? 'tijolo_gelo' : n % 2 ? 'tijolo_gelo' :
        'cantaria'); for (let q = Y + 1; q <= 8; q++) o.poe(a, q, c, 0);
        if (d >= 9.6 && d < 10.6) { o.poe(a, -3, c, 'tijolo_gelo'); o.poe(a, -2, c, 'grade_ferro'); } if (borda) { const col = Math.round(g * 9.55) & 1;
          for (let q = Y + 1; q <= 7; q++) o.poe(a, q, c, col || q === 6 || q === 7 ? (q === 7 ? 'neve' : 'tijolo_gelo') : 0); } return null; });
      // corredores de entrada: oeste e leste
      for (const r of [1, 3]) o.em(0, 0, 0, r, () => { o.limpa(-1, -3, -19, 1, 4, -9); for (let c = -20; c <= -9; c++) for (let a = -1; a <= 1;
        a++) { const Y = Math.min(0, Math.max(-4, 0 - (c + 19))); o.poe(a, c < -18 ? 0 : Y, c, 'calcamento');
        if (c >= -18 && c < -14) { o.poe(a, Y + 1, c, 'escada_pedra_3'); } } K.arco(o, 0, 1, -20, -19, 1, 3, 0, 'gelo_azul');
        for (const s of [-2, 2]) { o.caixa(s, 1, -21, s, 3, -21, 'gelo_azul'); K.fogo(o, s, 4, -21); } });
      for (let i = 0; i < 4; i++) { const g = i * 1.571 + .785, a = Math.round(Math.cos(g) * 19.4), c = Math.round(Math.sin(g) * 19.4);
        o.caixa(a, 1, c, a, 9, c, 'gelo_azul'); o.poe(a, 10, c, 'ponta_azul'); K.fogo(o, Math.round(Math.cos(g) * 11), -2, Math.round(Math.sin(g) * 11)); }
      K.npc(o, 'sabio', 0, -3, 4, 'nivea'); K.soldado(o, -4, -3, 0, 'nivea'); K.soldado(o, 4, -3, -2, 'nivea'); K.npc(o, 'crianca', 1, 2, 18, 'nivea');
        K.npc(o, 'aldeao', -8, 0, 13, 'nivea');
      const alt = d => -4 + Math.max(0, Math.min(6, Math.floor((d - 10) / 1.5))); for (const s of [-1, 1]) for (let a = -1; a <= 1; a++) for (let c = 9;
        c < 18; c++) { const d = Math.hypot(a, c), e = Math.hypot(a, c + 1);
        o.poe(a, alt(d) + 1, s * c, alt(e) > alt(d) ? `escada_pedra_${s > 0 ? 2 : 3}` : 0); if (d < 10.8) o.poe(a, -2, s * c, 0);
        if (c === 9) o.poe(a, -3, s * c, 0); } });
  }

  // Estufa: uma bolha de primavera no meio da neve
  function estufa(o, ctx, x, z) {
    const { rng } = ctx, K = Kit; o.em(x, 0, z, 0, () => {
      K.disco(o, 0, 0, 0, 12, (a, y, c, d) => d > 11 ? 'marmore_polido' : Math.abs(a) < 2 || Math.abs(c) < 2 || Math.abs(d - 7) < 1 ? 'calcamento' : 'capim');
        o.esfera(0, 1, 0, 12.4, (a, b, c, d) => { if (b < 0) return null; if (d < .915) return 0; const g = Math.atan2(c, a) / Math.PI * 8;
        const q = Math.hypot(a, c); return b === 0 ? 'tijolo_gelo' : (q < 5 ? !a || !c : Math.abs(g - Math.round(g)) * 1.3 * q / 8 < .2) ||
        (b === 5 || b === 9) ? 'latao' : 'vidro'; }, false, 12);
      K.arco(o, 0, 1, 11, 12, 1, 2, 0, 'latao');
        const flor = K.mix(rng, 'flor_azul', 2, 'lavanda', 3, 'flor_branca', 2, 'flor_vermelha', 1, 'lirio_lua', 2, 'relva_alta', 2);
      for (let c = -10; c <= 10; c++) for (let a = -10; a <= 10;
        a++) if (o.pega(a, 0, c) === ID.capim && Math.hypot(a, c) < 10.4 && rng() < .75) o.poe(a, 1, c, flor());
        K.arvore(o, 0, 1, 0, 5, 4, 'folha_cerejeira', 'cerejeira', rng); K.disco(o, 0, 0, 0, 2.4, 'capim');
        for (let i = 0; i < 9; i++) o.poe(Math.round(Math.cos(i) * 2.5), 1, Math.round(Math.sin(i * 1.7) * 2.5), 'petalas');
      for (const [a, c] of [[-7, 0], [7, 0], [0, -7]]) o.poe(a, 1, c, 'lampiao'); K.banco(o, 3, 1, 5, 0, 1); K.npc(o, 'curandeiro', 2, 1, 7, 'nivea');
        K.npc(o, 'monge', -5, 1, -4, 'nivea'); o.poe(-6, 1, -1, 'caldeirao'); K.bau(o, 5, 1, -7, 'comum'); o.marca('luz_fx', 0, 5, 0, { tipo: 'petala' }); });
  }

  Reg.obra.cristalia = { r: 100, faz(o, ctx) {
    const { rng } = ctx, K = Kit, re = 'nivea', LX = 82; K.turbo(o);
    // chão: neve, com clareiras de relva nevada; mato e árvores do gerador saem do caminho
    K.disco(o, 0, 0, 0, 84, (x, y, z) => (hash3(x >> 2, 1, z >> 2, 4) & 7) ? 'neve' : 'capim_neve'); for (let y = 1; y < 7; y++) K.disco(o, 0, y, 0, 80, 0);
    const calc = (x, z, d) => d > 3.4 ? 'tijolo_gelo' : (hash3(x, 2, z, 1) & 7) ? 'calcamento' : 'cantaria', viela = (x, z, d) => (hash3(x, 2, z, 1) & 3) ?
      'calcamento' : 'cascalho';
    K.rua(o, [[0, 84], [0, 34]], 9, calc, 0); K.rua(o, [[-84, 8], [-28, 8]], 8, calc, 0); K.rua(o, [[84, 8], [28, 8]], 8, calc, 0);
      K.saida(o, 2, 85, 99, 4, 'calcamento', 'tijolo_gelo'); for (const r of [1, 3]) K.saida(o, r, 84, 99, 3, 'calcamento', 'tijolo_gelo');
      K.rua(o, [[-22, 22], [-40, 36], [-62, 36]], 5, viela); K.rua(o, [[24, 24], [34, 34], [34, 42]], 5, viela);
      K.rua(o, [[30, -6], [44, -14], [55, -19], [55, -21]], 5, viela); K.rua(o, [[-30, -4], [-46, -18], [-46, -28]], 5, viela);
      K.rua(o, [[0, -18], [0, -24]], 15, calc, 0); K.rua(o, [[-22, 60], [22, 60]], 5, viela);
    // muralha de doze lados com torres
    const V = []; for (let i = 0; i < 12; i++) { const g = (i + .5) / 12 * 6.2832; V.push([Math.round(Math.cos(g) * LX), Math.round(Math.sin(g) * LX)]); }
    K.muralha(o, V, { h: 13, esp: 5, bloco: (x, y, z) => y < 2 ? 'cantaria' : y === 12 || y === 5 ? 'gelo_azul' : 'tijolo_gelo', miolo: 'cantaria',
      topo: 'marmore_polido', ameia: 'neve', plano: 86 }); V.forEach(([x, z], i) => torre(o, x, z, 5, 19, 13 + (i % 3) * 4, Math.min(0, o.chao(x, z))));
    // subida ao adarve, ronda da guarda
    const vao = (x, z, a, b, r) => { for (let t = 0; t <= r;
      t += .5) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), X = Math.round(x + (b[0] - a[0]) / l * t), Z = Math.round(z + (b[1] - a[1]) / l * t);
      o.caixa(X - 1, 13, Z - 1, X + 1, 13, Z + 1, 'marmore_polido'); o.limpa(X - 1, 14, Z - 1, X + 1, 16, Z + 1); } };
    V.forEach((p, i) => { vao(p[0], p[1], p, V[(i + 1) % 12], 8); vao(p[0], p[1], p, V[(i + 11) % 12], 8); });
    for (const s of [-1, 1]) { const x = s * 34, z = 65; for (let y = 0; y < 17; y++) for (let a = -2; a <= 2; a++) for (let c = -2; c <= 3;
      c++) o.poe(x + a, y, z + c, y && Math.abs(a) < 2 && Math.abs(c) < 2 ? 0 : y === 13 || y === 5 ? 'gelo_azul' : y < 2 ? 'cantaria' : 'tijolo_gelo');
      K.caracol(o, x, z, 1, 14, 1, 'pedra', 'cantaria', 'gelo_azul', 0); o.limpa(x - 1, 1, z - 2, x - 1, 2, z - 2);
      o.limpa(x - 1, 14, z + 2, x + 1, 15, z + 4); o.telhado4(x - 2, z - 2, x + 2, z + 3, 17, 'neve', 1); }
    // portões
    const portao = (rot, dist, grande) => o.em(0, 0, 0, rot, () => { const z = -dist, r = grande ? 4 : 3, h = grande ? 7 : 5;
      o.caixa(-r - 3, 0, z - 3, r + 3, h + r + 6, z + 3, (x, y, q) => y === h + r + 6 || y === h + r + 2 ? 'gelo_azul' : y < 2 ? 'cantaria' : 'tijolo_gelo');
      for (let x = -r - 3; x <= r + 3; x += 2) for (const q of [z - 3, z + 3]) o.poe(x, h + r + 7, q, 'neve');
      K.arco(o, 0, 1, z - 3, z + 3, r, h, 0, 'cristal_azul'); for (let y = h + r - 3; y <= h + r; y++) for (let x = -r; x <= r;
        x++) if (o.pega(x, y, z) === 0) o.poe(x, y, z, 'grade_ferro');
        for (const s of [-1, 1]) { torre(o, s * (r + 6), z, grande ? 5.4 : 4.5, grande ? 26 : 21, grande ? 24 : 16);
        o.poe(s * (r + 1), 7, z - 4, 'estandarte_nivea'); o.poe(s * (r + 1), 6, z - 4, 'estandarte_nivea'); o.poe(s * (r + 1), 7, z + 4, 'estandarte_nivea');
        K.fogo(o, s * (r + 1), 1, z - 5); K.soldado(o, s * (r - 1), 1, z - 5, re); K.soldado(o, s * (r - 1), 1, z + 5, re); } });
    portao(2, 80, true); portao(1, 80, false); portao(3, 80, false);
    lago(o, ctx); palacio(o, ctx); observatorio(o, ctx, 54, -42); arena(o, ctx, 48, 42); estufa(o, ctx, -54, -40);
    // avenida: pinheiros, postes e esculturas de gelo
    for (let z = 40; z <= 72; z += 8) for (const s of [-1, 1]) { K.poste(o, s * 6, 1, z, 'cerca', 'lampiao', 4);
      if (z !== 56 && z !== 64) K.pinheiro(o, s * 8, 1, z + 4, 7 + (rng() * 3 | 0)); } K.viagem(o, 7, 1, 36, 'cristalia', 'tijolo_gelo');
      o.poe(-7, 1, 36, 'quadro_missoes'); o.poe(-7, 2, 36, 'telha_neve');
    // casas. x, z, rot, w, d, andares, estilo, cômodos, gente, extras
    const C = (x, z, rot, w, d, n, E, tipos, npc, m = {}) => K.casa(o, E, {
      x, z, rot, w, d, n, tipos, npc, rng, reino: re, cham: m.cham ?? (rng() < .5 ? 1 : -1), av: n > 1 ? 1 : 0, eixo: m.eixo || 'z', ...m });
    C(-38, 14, 0, 4, 8, 2, NO, ['sala', 'quarto'], ['aldeao']);
      C(-50, 14, 0, 5, 9, 2, NB, ['taverna', 'dormitorio'], ['estalajadeiro', 'aldeao'], { loja: 'estalagem' });
      C(-63, 14, 0, 4, 8, 2, NC, ['sala', 'quarto'], ['crianca'], { bau: 'comum' });
    C(-37, 3, 2, 4, 9, 2, NC, ['alquimia', 'quarto'], ['alquimista'], { loja: 'alquimia' });
      C(-49, 3, 2, 4, 8, 1, NB, ['ferraria'], ['ferreiro'], { loja: 'ferraria' }); C(-60, 3, 2, 4, 8, 2, NO, ['sala', 'quarto'], []);
      C(-70, 3, 2, 3, 7, 1, NC, ['sala'], ['aldeao']);
    C(-46, 32, 2, 3, 7, 2, NC, ['sala', 'quarto'], []); C(-56, 32, 2, 4, 7, 1, NO, ['deposito'], [], { bau: 'comum' });
      C(-40, 41, 0, 4, 8, 2, NB, ['sala', 'quarto'], ['aldeao']); C(-51, 41, 0, 4, 9, 2, NO, ['biblioteca', 'quarto'], ['sabio']);
      C(-61, 40, 0, 3, 7, 1, NC, ['sala'], []);
    C(-14, 57, 2, 5, 9, 2, NB, ['taverna', 'dormitorio'], ['estalajadeiro', 'marinheiro'], { loja: 'estalagem' });
      C(-26, 57, 2, 4, 8, 2, NO, ['cozinha', 'quarto'], []); C(-14, 63, 0, 5, 8, 2, NO, ['sala', 'quarto'], ['aldeao']);
      C(15, 57, 2, 5, 9, 2, NB, ['deposito', 'dormitorio'], ['guilda'], { loja: 'guilda' }); C(14, 63, 0, 5, 8, 1, NB, ['ferraria'], []);
    C(37, 14, 0, 4, 7, 2, NC, ['loja', 'quarto'], ['mercador'], { loja: 'geral' }); C(63, 14, 0, 4, 8, 2, NO, ['sala', 'quarto'], ['aldeao']);
      C(71, 14, 0, 3, 7, 1, NC, ['deposito'], []); C(62, 3, 2, 4, 8, 2, NB, ['sala', 'quarto'], []); C(71, 3, 2, 3, 7, 1, NO, ['sala'], ['crianca']);
      C(-32, -16, 1, 4, 8, 2, NC, ['sala', 'quarto'], ['curandeiro']); C(-60, -12, 0, 4, 7, 1, NO, ['sala'], []);
    // mercado de peles: barracas em roda de uma fogueira
    { const mx = 47, mz = -6; K.disco(o, mx, 0, mz, 9, (a, y, c, d) => (hash3(a, 3, c, 2) & 3) ? 'calcamento' : 'cantaria'); K.fogo(o, mx, 1, mz);
      K.disco(o, mx, 1, mz, 1.6, (a, y, c, d) => d > 1 ? 'laje_pedra' : null);
      const cor = [['pano_branco', 'pano_azul'], ['pano_vermelho', 'pano_branco'], ['pano_roxo', 'pano_dourado'], ['pano_branco', 'pano_verde'],
      ['pano_azul', 'pano_dourado']], mer = [['pano_branco', 'tabua', 'vaso', 'feno'], ['barril', 'caixote', 'lampiao'], ['caixote', 'pano_roxo', 'vaso'],
      ['feno', 'barril', 'cogumelo_lume'], ['pano_azul', 'caixote', 'vaso']];
      [[mx - 8, mz - 1, 1], [mx - 3, mz - 8, 2], [mx + 4, mz - 8, 2], [mx + 9, mz - 1, 3]].forEach(([x, z, r], i) => {
        K.barraca(o, x, 1, z, r, cor[i][0], cor[i][1], mer[i]); o.em(x, 1, z, r, () => { K.npc(o, 'mercador', 0, 0, 1, re);
        if (i < 2) o.marca('loja', 0, 0, 1, { tipo: i ? 'geral' : 'roupas' }); }); }); K.npc(o, 'aldeao', mx - 2, 1, mz + 3, re);
        K.npc(o, 'nobre', mx + 3, 1, mz + 2, re); }
    // varais de peles, bonecos de neve, lenha e trenós
    for (const [x, z] of [[-44, 24], [16, 44], [-30, 48], [58, -6]]) { K.poste(o, x, 1, z, 'cerca', 'cerca', 2); K.poste(o, x + 4, 1, z, 'cerca', 'cerca', 2);
      for (let i = 1; i < 4; i++) { o.poe(x + i, 3, z, 'cerca'); o.poe(x + i, 2, z, ['pano_branco', 'tabua_escura', 'pano_vermelho'][i % 3]); } }
    for (const [x, z] of [[-30, 26], [22, 38], [-64, 26], [30, 18]]) { o.poe(x, 1, z, 'neve'); o.poe(x, 2, z, 'neve'); o.poe(x, 3, z, 'lanterna_abobora'); }
      for (const [x, z] of [[-55, 24], [54, 24], [26, 52], [-34, 26]]) o.caixa(x, 1, z, x + 3, 1 + (z & 1), z + 1, 'pinheiro');
    // pinheiros nos cantos vazios e tufos de cristal
    let n = 0; for (let t = 0; t < 700 && n < 62;
      t++) { const g = rng() * 6.283, d = 34 + rng() * 40, x = Math.round(Math.cos(g) * d), z = Math.round(Math.sin(g) * d); let livre = true;
      for (let a = -3; a <= 3 && livre; a++) for (let c = -3; c <= 3; c++) { const q = o.pega(x + a, 0, z + c), u = o.pega(x + a, 1, z + c);
      if ((q !== ID.neve && q !== ID.capim_neve) || u > 0 || o.pega(x + a, 5, z + c) > 0) { livre = false; break; } }
      if (!livre || !K.livreDeMarcas(o, x, z)) continue; n++; if (n % 7 === 0) tufo(o, x, 1, z, 4, 7, rng); else K.pinheiro(o, x, 1, z, 6 + rng() * 5 | 0); }
    // ronda pela cidade
    K.soldado(o, -40, 1, 8, re, [[0, 0], [-30, 0]]); K.soldado(o, 40, 1, 9, re, [[0, 0], [30, 0]]); K.soldado(o, 2, 1, 44, re, [[0, 0], [0, 26]]);
  } };
})();
