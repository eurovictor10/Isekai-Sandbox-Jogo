// Isekai Sandbox — Alvorada, capital de Solária: colina em três patamares, muralha, praça do mercado e o castelo das agulhas azuis.
'use strict';
(() => {
  // Lado ALTO das rampas e escadas: L +x, O −x, S +z, N −z
  const L = 0, O = 1, S = 2, N = 3, REINO = 'solaria';
  const oct = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .70711);
  // posição ao longo do contorno de um octógono (serve para repetir pilastras, ameias e estandartes)
  const volta = (x, z) => { const a = Math.abs(x), b = Math.abs(z), q = (a + b) * .70711; return a >= q && a >= b ? z : b >= q ? x : x; };
  const FR = [[0, 1], [-1, 0], [0, -1], [1, 0]], LA = [[1, 0], [0, 1], [-1, 0], [0, -1]];      // frente e lado de uma casa girada r quartos de volta
  const Y1 = 7, Y2 = 15, C1 = 8, C2 = 22, CC = 26;                                             // alturas dos patamares e recuo (norte) dos centros

  // Mesma escrita de Obra.poe, com chave numérica e sem criar listas: a cidade inteira cabe no orçamento de tempo
  function acelera(o) {
    const C = new Map(), { x: X0, y: Y0, z: Z0 } = o; let lk = -1, ls = null;
    o.poe = function (x, y, z, id) { if (id === null || id === undefined) return;
      if (typeof id === 'string') { const n = ID[id]; if (n === undefined) throw new Error(`obra ${this.key}: bloco "${id}" não existe`); id = n; }
      x = Math.round(x); z = Math.round(z); const t = this.t, r = t[3], Y = Math.round(y) + t[1] + Y0,
          X = t[0] + X0 + (r === 0 ? x : r === 1 ? -z : r === 2 ? -x : z), Z = t[2] + Z0 + (r === 0 ? z : r === 1 ? x : r === 2 ? -z : -x);
        if (Y < 1 || Y > 250) return;
      const a = X >> 4, b = Z >> 4, c = Y >> 4, k = ((a + 4096) * 8192 + b + 4096) * 16 + c; if (k !== lk) { ls = C.get(k);
          if (!ls) { const q = a + ',' + b + ',' + c; ls = this.sec.get(q); if (!ls) this.sec.set(q, ls = new Uint16Array(4096)); C.set(k, ls); } lk = k; }
      ls[(Y & 15) << 8 | (Z & 15) << 4 | X & 15] = GIRA[r][id] + 1; this.n++;
    };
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

  const novoEm = (o, x, y, z, id) => { if (o.pega(x, y, z) <= 0) o.poe(x, y, z, id); };

  // ---------- peças pequenas ----------
  const varia = (a, b, p, c, q = 0) => { a = ID[a]; b = ID[b]; c = c ? ID[c] : b; return (x, y, z) => { const h = h01(x, y, z, 77);
        return h < p ? b : h < p + q ? c : a; }; };
  function poste(o, x, y, z, alto = 4) { o.poe(x, y, z, 'cantaria'); for (let i = 1; i < alto; i++) o.poe(x, y + i, z, 'grade_ferro');
      o.poe(x, y + alto, z, 'poste_luz'); o.poe(x, y + alto + 1, z, 'laje_escura'); }
  function mesa(o, x, y, z, cad = 3) { o.poe(x, y, z, 'cerca'); o.poe(x, y + 1, z, 'tapete'); if (cad & 1) o.poe(x - 1, y, z, 'escada_madeira_' + O);
      if (cad & 2) o.poe(x + 1, y, z, 'escada_madeira_' + L); }
  function lustre(o, x, y, z, corda, r = 1) { for (let i = 0; i < corda; i++) o.poe(x, y - i, z, 'corrente'); const q = y - corda;
      o.poe(x, q, z, 'friso_dourado'); for (const [a, b] of DIR4) for (let i = 1; i <= r; i++) o.poe(x + a * i, q, z + b * i, i === r ? 'poste_luz' :
        'grade_ferro'); }
  // copa redonda e fofa, com a borda irregular; oca por dentro para não pesar
  function copa(o, cx, cy, cz, r, ry, id) { const R = Math.ceil(r), H = Math.ceil(ry); id = ID[id];
      for (let y = -H; y <= H; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
        const d = Math.sqrt((x * x + z * z) / (r * r) + y * y / (ry * ry)) + (h01(cx + x, cy + y, cz + z, 5) - .5) * .22;
        if (d <= 1 && d > 1 - 2.4 / r) o.se(cx + x, cy + y, cz + z, id); } }
  function arvore(o, x, y, z, rd, k = 1, folha = 'folha', tronco = 'carvalho') {
    const h = Math.round((4 + rd() * 2) * k), r = (2.6 + rd() * .8) * k; for (let i = 0; i <= h + 1; i++) o.poe(x, y + i, z, tronco);
      if (k > 1.3) for (const [a, b] of DIR4) o.poe(x + a, y, z + b, tronco);
    copa(o, x, y + h + 1, z, r, r * .8, folha); const n = k > 1 ? 4 : 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rd() * 1.2, q = r * .75;
        copa(o, Math.round(x + Math.cos(a) * q), y + h + Math.round(rd() * 2 - .6), Math.round(z + Math.sin(a) * q), r * .62, r * .5, folha); }
  }
  // telhado cônico em agulha, com beiral dourado e pináculo
  function agulha(o, cx, cz, y, r, h, telha = 'telha_azul', bandeira = 0) {
    const t = ID[telha]; o.disco(cx, y, cz, r + .3, ID.friso_dourado, Math.max(0, r - 1.2)); o.disco(cx, y, cz, r - 1.1, ID.tabua_escura);
    for (let i = 1; i <= h; i++) { const q = r * Math.pow(1 - (i - 1) / h, 1.22) + .12; o.disco(cx, y + i, cz, q, t, q > 2.2 ? q - 1.7 : 0); }
    const p = y + h; o.poe(cx, p + 1, cz, 'friso_dourado'); o.poe(cx, p + 2, cz, 'bloco_ouro'); o.poe(cx, p + 3, cz, 'grade_ferro');
      o.poe(cx, p + 4, cz, 'grade_ferro');
    if (bandeira) { for (let i = 5; i < 8; i++) o.poe(cx, p + i, cz, 'grade_ferro');
        for (let i = 1; i < 5; i++) for (let j = 0; j < 2; j++) if (i < 4 || !j) o.poe(cx + i, p + 6 + j, cz, i === 1 ? 'pano_dourado' : 'pano_azul'); }
  }
  // torre redonda. o: { base, ameia, faixa, janela, teto: altura da agulha (0 = terraço com ameias), oca }
  function torre(o, cx, cz, y0, y1, r, q = {}) {
    const W = varia('tijolo_branco', 'marmore', .1), C = ID.cantaria, M = ID.marmore_polido, J = ID.janela, oca = q.oca ? r - 1.5 : 0;
    for (let y = y0; y <= y1; y++) { const e = y < y0 + 3 && !q.fina ? 1 : 0, faixa = (y - y0) % 9 === 8;
        o.disco(cx, y, cz, r + e + (faixa ? .35 : 0), (x, yy, z, d) => q.oca && d < oca ? 0 : e ? C : faixa ? M : W(cx + x, yy, cz + z), 0); }
    if (!q.cega) for (let y = y0 + 5; y < y1 - 2; y += 6) for (const [a, b] of DIR4) {
        const x = Math.round(cx + a * (r - .4)), z = Math.round(cz + b * (r - .4)); o.poe(x, y, z, J); o.poe(x, y + 1, z, J); }
    if (q.nu) return; o.disco(cx, y1, cz, r + .9, M); o.disco(cx, y1 - 1, cz, r + .9, (x, y, z) => (x + z & 1) ? M : null, r - .2);
    if (q.teto) { for (let y = y1 + 1; y < y1 + 4; y++) o.disco(cx, y, cz, r - .1, (x, yy, z, d) => d > r - 1.2 ? (yy < y1 + 3 && (Math.abs(x) < 1 ||
          Math.abs(z) < 1) ? J : ID.tijolo_branco) : 0); agulha(o, cx, cz, y1 + 4, r + 1.1, q.teto, q.telha, q.bandeira); }
    else o.disco(cx, y1 + 1, cz, r + .9, M, r - .2), o.disco(cx, y1 + 2, cz, r + .9, (x, y, z) => (Math.round(Math.atan2(z, x) * r / 2.1) & 1) ? M : null,
        r - .2);
  }
  // medalhão do reino: sol de oito raios soltos sobre azul, dentro de um aro (raio 5 = 11 blocos)
  function medalhao(o, x, y, z, r = 5) { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
        const d = Math.hypot(a, b), A = Math.abs(a), B = Math.abs(b), m = Math.max(A, B); if (d > r + .35) continue;
        o.poe(x + a, y + b, z, d > r - .75 ? 'friso_dourado' : (r > 4 ? m <= 1 || (A + B === 3 && !(A && B)) || (A === 2 && B === 2) : A + B <= 1) ?
          'bloco_ouro' : 'pano_azul'); } }
  // pano pendurado numa fachada voltada para +z
  function flamula(o, x, y, z, l, h) { for (let i = 0; i < h; i++) for (let a = -l; a <= l; a++) { if (i === h - 1 && Math.abs(a) !== 0 && l > 0) continue;
        o.poe(x + a, y - i, z, i === 0 || i === h - 1 ? 'pano_dourado' : a === 0 && i % 4 === 2 ? 'pano_dourado' : 'pano_azul'); } }
  function fonte(o, x, y, z, r, alto) { o.disco(x, y, z, r, 'marmore_polido', r - 1.1); o.disco(x, y, z, r - 1.1, 'agua');
      o.disco(x, y - 1, z, r, 'marmore_polido'); for (let i = 0; i < alto; i++) o.poe(x, y + i, z, 'coluna'); o.disco(x, y + alto, z, 1.5, 'marmore_polido');
      o.poe(x, y + alto + 1, z, 'agua'); o.marca('luz_fx', x, y + alto + 2, z, { tipo: 'fonte' }); }
  // A Primeira Rainha: saia, capa azul, escudo e a espada de cristal erguida (17 de altura, olhando para +z)
  function rainhaDePedra(o) {
    const E = 'marmore_polido'; o.disco(0, 0, 0, 2.6, 'friso_dourado'); o.disco(0, 1, 0, 2.3, E); o.disco(0, 2, 0, 2.3, E); o.disco(0, 3, 0, 1.5, E);
      o.disco(0, 4, 0, 1.5, E); o.caixa(-1, 5, 0, 1, 6, 0, E); o.poe(0, 5, 1, 'friso_dourado'); o.caixa(-2, 7, 0, 2, 7, 0, E);
      o.poe(-2, 7, 0, 'friso_dourado'); o.poe(2, 7, 0, 'friso_dourado'); o.poe(0, 7, 1, 'bloco_ouro');
    o.caixa(-1, 8, -1, 1, 9, 0, E); o.caixa(-1, 8, -2, 1, 9, -1, 'arenito_liso'); o.caixa(-1, 10, -1, 1, 10, 0, 'friso_dourado');
      o.poe(0, 11, 0, 'bloco_ouro'); for (let y = 1; y < 8; y++) o.caixa(-1, y, y < 3 ? -3 : -1, 1, y, y < 3 ? -2 : -1, 'pano_azul');
      o.caixa(-2, 7, -1, 2, 7, -1, 'pano_azul');
    o.caixa(-3, 4, 1, -1, 6, 1, 'pano_azul'); o.poe(-2, 5, 1, 'bloco_ouro'); o.poe(-2, 3, 1, 'pano_azul');
      for (const y of [6]) o.caixa(-3, y, 1, -1, y, 1, 'friso_dourado'); o.poe(3, 8, 0, E); o.poe(3, 9, 0, E); o.caixa(2, 10, 0, 4, 10, 0, 'friso_dourado');
      for (let y = 11; y < 16; y++) o.poe(3, y, 0, 'cristal_azul'); o.poe(3, 16, 0, 'ponta_azul');
  }
  const FLORES = ['flor_azul', 'flor_amarela', 'flor_branca', 'lavanda', 'flor_vermelha'];
  function canteiro(o, x0, z0, x1, z1, y, f) { o.caixa(x0, y - 1, z0, x1, y - 1, z1, 'capim');
      o.caixa(x0, y, z0, x1, y, z1, (x, yy, z) => x === x0 || x === x1 || z === z0 || z === z1 ? ID.folha : ID[f || FLORES[hash3(x, 1, z, 3) % 5]]); }

  // ---------- casas ----------
  // Origem no centro da fachada, no nível da rua (y=0 é o bloco do chão); a frente olha para +z.
  const TIPOS = {
    casa(o, a) { mesa(o, a.x0 + 1, 1, a.mz, 3); o.poe(a.x0, 1, a.z1, 'estante'); o.poe(a.x0, 2, a.z1, 'estante'); o.poe(a.x1, 1, a.z1, 'caixote');
        o.poe(a.x1, 2, a.z1, 'vaso'); },
    padaria(o, a) { for (let x = a.x0 + 2; x <= a.x1; x++) o.poe(x, 1, a.mz, x === a.x1 ? 'bancada' : 'tabua_clara'); o.poe(a.x0 + 3, 2, a.mz, 'feno');
        o.poe(a.x1 - 1, 2, a.mz, 'lampiao'); o.poe(a.x1, 1, a.z1, 'barril'); o.poe(a.x0, 1, a.z1, 'feno');
        o.marca('npc', a.x0 + 3, 1, a.mz - 1, { papel: 'mercador', reino: REINO }); o.marca('loja', a.x0 + 3, 1, a.mz + 1, { tipo: 'comida' }); },
    alfaiate(o, a) { ['pano_vermelho', 'pano_azul', 'pano_dourado', 'pano_roxo', 'pano_verde'].forEach((p, i) => { const z = a.z1 - i;
          if (z > a.z0 + 1) { o.poe(a.x0, 1, z, 'tabua_escura'); o.poe(a.x0, 2, z, p); } });
        for (let x = a.x1 - 2; x <= a.x1; x++) o.poe(x, 1, a.mz, 'tabua_clara'); o.poe(a.x1 - 1, 2, a.mz, 'pano_branco');
        o.marca('npc', a.x1 - 1, 1, a.mz - 1, { papel: 'mercador', reino: REINO }); o.marca('loja', a.x1 - 1, 1, a.mz + 1, { tipo: 'roupas' }); },
    estalagem(o, a) { for (let x = a.x0; x <= a.x0 + 3; x++) o.poe(x, 1, a.mz, 'tabua_escura'); o.poe(a.x0 + 1, 2, a.mz, 'lampiao');
        o.poe(a.x0, 1, a.mz - 2, 'barril'); o.poe(a.x0 + 1, 1, a.mz - 2, 'barril'); mesa(o, a.x1 - 1, 1, -2, 1); mesa(o, a.x1 - 1, 1, -4, 1);
        o.poe(a.x0, 1, a.z1, 'estante'); o.poe(a.x0, 2, a.z1, 'vaso'); o.marca('npc', a.x0 + 2, 1, a.mz - 1, { papel: 'estalajadeiro', reino: REINO });
        o.marca('loja', a.x0 + 2, 1, a.mz + 1, { tipo: 'comida' }); },
    livraria(o, a) { for (let z = a.z0 + 2; z <= a.z1; z++) for (let y = 1; y < 4; y++) o.poe(a.x0, y, z, 'estante');
        for (let y = 1; y < 4; y++) o.poe(a.x1, y, a.z1, 'estante'); mesa(o, a.x1 - 1, 1, a.mz, 2); o.poe(a.x1 - 1, 2, a.mz, 'lampiao');
        o.marca('npc', a.x1 - 2, 1, a.mz, { papel: 'sabio', reino: REINO }); },
  };
  function cama(o, x, y, z, zl) { o.poe(x, y, z, 'cama'); if (zl) o.poe(x, y, z + zl, 'cama'); o.marca('cama', x, y, z); }
  function casa(o, rd, c) {
    const { w, d, n = 2, telha = 'vermelha', pe = 'tijolo', al = 'enxaimel', eixo = 'z', tipo = 'casa' } = c, h = w >> 1, f = 1 - d, T = n * 4,
        j = n > 1 ? 1 : 0;
    for (let k = 0; k < n; k++) { const b = k * 4, zf = k ? j : 0;
      for (let z = f; z <= zf; z++) for (let x = -h; x <= h; x++) { const lx = x === -h || x === h, lz = z === f || z === zf, can = lx && lz;
          o.poe(x, b, z, k === 0 ? (lx || lz ? 'cantaria' : 'tabua') : lx || lz ? 'tabua_escura' : 'tabua');
          for (let y = 1; y < 4; y++) o.poe(x, b + y, z, can ? 'carvalho' : lx || lz ? (k ? al : y === 1 ? 'cantaria' : pe) : 0);
          if (k === n - 1) o.poe(x, b + 4, z, lx || lz ? 'tabua_escura' : (z - f) % 3 === 2 ? 'tabua_escura' : 0); }
      for (let z = f + 2; z < zf - 0; z += 3) for (const x of [-h, h]) o.poe(x, b + 2, z, 'janela');
        for (let x = -h + 2; x <= h - 2; x += (w > 9 ? 3 : w === 9 ? 2 : 3)) { if (k || Math.abs(x - (c.porta || 0)) > 1) { o.poe(x, b + 2, zf, 'janela');
            if (k) o.poe(x, b + 3, zf, al); } if (n > 1 || k) o.poe(x, b + 2, f, 'janela'); } }
    const p = c.porta || 0; o.poe(p - 1, 1, 0, 'tabua_escura'); o.poe(p + 1, 1, 0, 'tabua_escura'); o.poe(p - 1, 2, 0, 'tabua_escura');
      o.poe(p + 1, 2, 0, 'tabua_escura'); o.poe(p, 3, 0, 'tabua_escura'); o.limpa(p, 1, 0, p, 2, 0); o.poe(p + 1, 2, 1, 'tocha');
    if (n > 1) { for (let x = -h + 1; x < h; x++) if (h01(x, 3, w, c.s | 0) < .6 && x % 2 === 0) { o.poe(x, 5, j + 1, 'folha');
          o.poe(x, 6, j + 1, FLORES[(c.s + x & 7) % 5]); } }
    o.telhado(-h, f, h, j, T, telha, eixo, 1, al);
    if (eixo === 'z') { for (const z of [f, j]) { o.poe(0, T + 2, z, 'janela'); if (h > 3) o.poe(0, T + 3, z, 'janela'); o.poe(0, T + h, z, 'tabua_escura');
          } } else { const m = Math.min(2, (d >> 1) - 1); for (const x of w > 9 ? [-3, 3] : [0]) { for (let y = 1; y <= 2; y++) { o.poe(x - 1, T + y, j, al);
            o.poe(x, T + y, j, 'janela'); o.poe(x + 1, T + y, j, al); } o.telhado(x - 1, j - m, x + 1, j, T + 2, telha, 'z', 1, al); } }
    // chaminé e lareira
    const cz = f + 3, topo = eixo === 'z' ? T + 4 : T + Math.min(cz - f, j - cz) + 3; for (let y = 1; y <= topo; y++) o.poe(h, y, cz, 'tijolo');
      o.poe(h - 1, 1, cz, 'forno'); o.poe(h - 1, 2, cz, 'laje_pedra'); o.poe(h, topo + 1, cz, 'laje_pedra');
      o.marca('luz_fx', h, topo + 1, cz, { tipo: 'vapor' });
    // subida: escada quando cabe, escada de mão quando é estreita
    const a = { x0: -h + 1, x1: h - 1, z0: f + 1, z1: -1, mz: Math.round(f / 2) };
    for (let k = 0; k < n - 1; k++) { const b = k * 4; if (k) { for (let i = 0; i < 4; i++) { o.poe(a.x1, b + 1 + i, a.z0 + 1 + i, 'escada_madeira_' + S);
            if (i > 0) o.poe(a.x1, b + i, a.z0 + 1 + i, 'tabua'); if (i < 3) o.poe(a.x1, b + 4, a.z0 + 1 + i, 0);
            o.poe(a.x1 - 1, b + 5, a.z0 + 1 + i, i < 3 ? 'cerca' : 0); } } else if (w >= 9) { for (let i = 0; i < 4; i++) {
            o.poe(-h + 2 + i, b + 1 + i, a.z0, 'escada_madeira_' + L);
            if (i > 0) for (let y = 1; y < i + 1; y++) o.poe(-h + 2 + i, b + y, a.z0, y === i ? 'tabua' : 'caixote');
            } o.limpa(-h + 2, b + 4, a.z0, -h + 4, b + 4, a.z0); for (let i = 0; i < 3; i++) o.poe(-h + 2 + i, b + 5, a.z0 + 1, 'cerca'); }
      else for (let y = 1; y < 6; y++) o.poe(a.x1, b + y, a.z0, 'escada_mao'); }
    (TIPOS[tipo] || TIPOS.casa)(o, a, rd);
    for (let k = 1; k < n; k++) { const b = k * 4; cama(o, a.x0, b + 1, -1, 1); if (tipo === 'estalagem') { cama(o, a.x0, b + 1, -4, 1);
          if (d > 9) cama(o, a.x0, b + 1, -7, 1); } o.poe(a.x0 + 1, b + 1, 0, 'caixote'); o.poe(a.x0 + 1, b + 2, 0, 'lampiao');
        o.poe(a.x1, b + 1, 0, 'estante'); o.poe(a.x1, b + 2, 0, 'estante'); o.poe(a.x1 - 1, b + 1, 0, rd() < .5 ? 'vaso' : 'barril');
        for (let z = -3; z <= -2; z++) for (let x = -1; x <= 1; x++) o.poe(x, b + 1, z, 'tapete'); }
    if (n === 1) cama(o, a.x0, 1, a.z0, 0);
    o.poe(0, n * 4 - 1, a.mz, 'corrente'); o.poe(0, n * 4, a.mz, 'tabua_escura'); o.poe(0, n * 4 - 2, a.mz, 'poste_luz');
      if (n > 1) { o.poe(a.x1, 3, a.mz + 1, 'poste_luz'); }
    if (rd() < .5) o.marca('npc', p + 2, 1, 2, { papel: rd() < .3 ? 'crianca' : 'aldeao', reino: REINO });
  }
  // barraca de feira: 5 × 3, toldo listrado; frente +z
  function barraca(o, cor, bens, loja) {
    for (const x of [-2, 2]) for (const z of [-2, 0]) { o.poe(x, 1, z, 'cerca'); o.poe(x, 2, z, 'cerca'); o.poe(x, 3, z, 'cerca'); }
    for (let x = -3; x <= 3; x++) { const p = x & 1 ? 'pano_branco' : cor; o.poe(x, 4, 1, p); for (let z = -1; z <= 0; z++) o.poe(x, 5, z, p);
        o.poe(x, 4, -2, p); o.poe(x, 4, -3, p); }
    for (let x = -1; x <= 1; x++) o.poe(x, 1, 0, 'tabua_clara'); bens.forEach((b, i) => b && o.poe(i - 1, 2, 0, b)); o.poe(-2, 1, -1, 'caixote');
      o.poe(2, 1, -1, 'barril'); o.poe(0, 4, -1, 'corrente'); o.poe(0, 3, -1, 'poste_luz');
    o.marca('npc', 0, 1, -1, { papel: 'mercador', reino: REINO }); o.marca('loja', 0, 1, 1, { tipo: loja });
  }

  // ---------- edifícios especiais (frente +z, origem no centro da fachada) ----------
  function igreja(o) {                               // Igreja do Véu: nave de 15 × 25, torre sineira na frente
    const W = varia('tijolo_branco', 'marmore', .12); o.caixa(-7, 0, -24, 7, 0, 0, (x, y, z) => Math.abs(x) < 2 ? ID.marmore_polido : ID.piso_xadrez);
      o.oca(-7, 1, -24, 7, 11, 0, W); o.limpa(-6, 1, -23, 6, 11, -1);
    for (let z = -22; z <= -3; z += 4) for (const s of [-1, 1]) { for (let y = 3; y < 9; y++) for (let a = 0; a < 2; a++) o.poe(7 * s, y, z + a, 'vitral');
        o.poe(7 * s, 9, z, 'vitral'); for (let y = 1; y < 11; y++) o.poe(8 * s, y, z + 3, y < 9 ? 'marmore_polido' : null);
        o.poe(8 * s, 9, z + 3, 'friso_dourado'); }
    for (let z = -20; z <= -4; z += 4) for (const s of [-4, 4]) { for (let y = 1; y < 11; y++) o.poe(s, y, z, 'coluna'); o.poe(s, 11, z, 'friso_dourado'); }
    o.telhado(-7, -24, 7, 0, 11, 'azul', 'z', 1, 'tijolo_branco');
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) < 3.3) o.poe(x, 14 + y - 2, -24, Math.hypot(x, y) < 2.4 ? 'vitral' :
        'friso_dourado');
    // torre sineira
    for (let y = 1; y < 26; y++) for (let z = -5; z <= 1; z++) for (let x = -3; x <= 3; x++) {
        const c = Math.abs(x) === 3 && (z === -5 || z === 1), b = Math.abs(x) === 3 || z === -5 || z === 1;
        o.poe(x, y, z, y === 12 || y === 19 ? 'marmore_polido' : c ? 'marmore_polido' : b ? (y > 19 && y < 24 && Math.abs(x) < 2 | (z > -4 &&
          z < 0) & (y > 19 && y < 24) ? 0 : W(x, y, z)) : 0); }
    o.caixa(-4, 26, -6, 4, 26, 2, 'marmore_polido'); for (let i = 0; i < 16; i++) { const q = 4.4 * Math.pow(1 - i / 16, 1.15), r = Math.floor(q);
        for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (Math.max(Math.abs(x), Math.abs(z)) === r || r < 2) o.poe(x, 27 + i, z - 2,
          'telha_azul'); } o.poe(0, 43, -2, 'friso_dourado'); o.poe(0, 44, -2, 'bloco_ouro'); o.poe(0, 45, -2, 'grade_ferro');
    o.poe(0, 24, -2, 'corrente'); o.poe(0, 25, -2, 'tabua_escura'); o.caixa(-1, 21, -3, 1, 22, -1, 'latao'); o.caixa(-1, 20, -3, 1, 20, -1, 'latao_rebite');
      o.poe(0, 23, -2, 'latao'); for (let y = 1; y < 21; y++) o.poe(-2, y, -4, 'escada_mao');
      o.caixa(-2, 19, -4, 2, 19, 0, (x, y, z) => x === -2 && z === -4 ? null : ID.tabua);
    o.limpa(-1, 1, 0, 1, 4, 1); o.limpa(-1, 1, -5, 1, 4, -5); o.poe(0, 5, 1, 0); o.poe(0, 5, -5, 0);
      for (let y = 1; y < 6; y++) for (const x of [-2, 2]) o.poe(x, y, 2, 'coluna'); o.caixa(-2, 6, 2, 2, 6, 2, 'friso_dourado');
      for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y - 2) < 2.4) o.poe(x, 14 + y, 1, Math.hypot(x, y - 2) < 1.5 ? 'vitral' :
        'friso_dourado');
    for (let z = -17; z <= -8; z += 3) for (const s of [-1, 1]) for (let a = 2; a <= 3; a++) o.poe(a * s, 1, z, 'escada_madeira_' + S);
      for (let z = -19; z <= 0; z++) o.poe(0, 1, z, 'tapete');
    o.caixa(-6, 1, -23, 6, 1, -21, 'marmore_polido'); o.caixa(-6, 1, -20, 6, 1, -20, 'escada_branca_' + N); o.poe(0, 2, -22, 'altar');
      for (const x of [-2, 2]) { o.poe(x, 2, -22, 'coluna'); o.poe(x, 3, -22, 'luz_cristal'); } for (const x of [-5, 5]) { o.poe(x, 2, -22, 'vaso');
        o.poe(x, 5, -23, 'estandarte_solaria'); } lustre(o, 0, 14, -13, 4, 2); o.caixa(-6, 15, -13, 6, 15, -13, 'tabua_escura');
      for (const s of [-1, 1]) for (let y = 3; y < 11; y++) for (let x = 3; x < 6; x++) if (y > 3 || x === 4) o.poe(x * s, y, -23, y === 10 || y === 3 ?
        'pano_dourado' : x === 4 && y === 7 ? 'pano_dourado' : 'pano_roxo');
      for (let y = 3; y < 9; y++) for (let x = -1; x <= 1; x++) o.poe(x, y, -23, x || y === 3 || y === 8 ? 'friso_dourado' : 'vitral');
    o.marca('npc', 0, 2, -21, { papel: 'curandeiro', reino: REINO }); o.marca('npc', 1, 1, -12, { papel: 'monge', reino: REINO });
      o.marca('bau', 2, 20, -1, { saque: 'raro' }); o.poe(2, 20, -1, 'bau'); o.marca('segredo', 0, 20, -2); o.marca('luz_fx', 0, 3, -22, { tipo: 'magia' });
  }
  function guilda(o) {                               // Guilda dos Aventureiros: 21 × 17, salão com mezanino, taverna e quartos
    const h = 10, f = -16; o.caixa(-h, 0, f, h, 0, 0, (x, y, z) => Math.abs(x) === h || z === f || z === 0 ? ID.cantaria : ID.tabua);
    for (let y = 1; y <= 10; y++) for (let z = f; z <= 0; z++) for (let x = -h; x <= h; x++) { const lx = Math.abs(x) === h, lz = z === 0 || z === f;
        if (!lx && !lz) { o.poe(x, y, z, 0); continue; } const pilar = (lx && lz) || (lz && x % 5 === 0) || (lx && z % 4 === 0);
        o.poe(x, y, z, y === 5 || y === 10 ? 'tabua_escura' : pilar ? 'carvalho' : y < 3 ? 'cantaria' : y < 5 ? 'pedra_lisa' : 'enxaimel'); }
    for (const x of [-8, -7, -3, -2, 2, 3, 7, 8]) { if (Math.abs(x) > 3) { o.poe(x, 3, 0, 'janela'); o.poe(x, 2, 0, 'janela'); } o.poe(x, 7, 0, 'janela');
        o.poe(x, 8, 0, 'janela'); o.poe(x, 8, f, 'janela'); } for (const z of [-2, -6, -10, -14]) for (const x of [-h, h]) { o.poe(x, 3, z, 'janela');
        o.poe(x, 7, z, 'janela'); }
    o.telhado(-h, f, h, 0, 10, 'verde', 'x', 1, 'enxaimel'); for (const x of [-6, 0, 6]) {
        for (let y = 11; y < 14; y++) for (let a = -2; a <= 2; a++) o.poe(x + a, y, 0, Math.abs(a) === 2 ? 'carvalho' : y < 13 && Math.abs(a) < 2 ?
          'janela' : 'enxaimel'); o.telhado(x - 2, -5, x + 2, 0, 13, 'verde', 'z', 1, 'enxaimel'); }
    // pórtico
    o.limpa(-1, 1, 0, 1, 3, 0); for (const x of [-3, 3]) for (let y = 1; y < 5; y++) o.poe(x, y, 3, 'carvalho'); o.caixa(-4, 5, 1, 4, 5, 4, 'tabua_escura');
      o.telhado(-3, 1, 3, 3, 5, 'verde', 'z', 1, 'tabua_escura'); o.poe(0, 6, 4, 'bloco_ouro'); o.poe(-2, 4, 3, 'corrente'); o.poe(2, 4, 3, 'corrente');
      o.poe(-2, 3, 3, 'poste_luz'); o.poe(2, 3, 3, 'poste_luz'); for (const x of [-5, 5]) { o.poe(x, 4, 1, 'estandarte_solaria');
        o.poe(x, 3, 1, 'estandarte_solaria'); }
    // balcão, quadro, mesas
    for (let x = -8; x <= -4; x++) o.poe(x, 1, -4, 'tabua_escura'); o.caixa(-4, 1, -8, -4, 1, -4, 'tabua_escura'); o.poe(-6, 2, -4, 'lampiao');
      o.poe(-4, 2, -7, 'vaso'); for (let z = -8; z <= -4; z++) { o.poe(-9, 1, z, 'barril'); o.poe(-9, 2, z, z % 2 ? 'barril' : 'vaso');
        } o.poe(-9, 1, -2, 'estante'); o.poe(-9, 2, -2, 'estante');
    for (let x = 4; x <= 8; x++) for (let y = 2; y < 4; y++) o.poe(x, y, f, 'quadro_missoes'); o.poe(0, 2, 2, 0);
      for (const [x, z] of [[4, -4], [8, -4], [4, -8], [8, -8], [0, -10]]) mesa(o, x, 1, z, x > 6 ? 1 : 3);
      for (let x = 3; x <= 6; x++) o.poe(x, 1, -13, 'tabua_clara'); o.poe(4, 2, -13, 'lampiao');
    for (let y = 1; y < 20; y++) { o.poe(0, y, f, 'cantaria'); if (y < 6) { o.poe(-1, y, f, 'cantaria'); o.poe(1, y, f, 'cantaria');
          } } o.poe(0, 1, f + 1, 'braseiro'); o.poe(-1, 1, f + 1, 'cantaria'); o.poe(1, 1, f + 1, 'cantaria');
      o.caixa(-1, 2, f + 1, 1, 2, f + 1, 'laje_pedra'); o.marca('luz_fx', 0, 20, f, { tipo: 'vapor' });
    // mezanino em U com quartos nos fundos
    for (let z = f + 1; z <= -1; z++) for (let x = -9; x <= 9; x++) { const vao = Math.abs(x) < 6 && z > -11 && z < -1; if (!vao) o.poe(x, 5, z, 'tabua');
        } for (let z = -10; z <= -2; z++) for (const x of [-6, 6]) o.poe(x, 6, z, 'cerca'); for (let x = -5; x <= 5; x++) o.poe(x, 6, -11, 'cerca');
      for (const x of [-6, 6]) for (const z of [-2, -6, -10]) for (let y = 1; y < 5; y++) o.poe(x, y, z, x < 0 && z > -10 && z < -2 ? null : 'carvalho');
    for (let i = 0; i < 5; i++) { o.poe(8, 1 + i, -10 + i - 2, 'escada_madeira_' + S); for (let y = 1; y < 1 + i; y++) o.poe(8, y, -12 + i, 'tabua');
        } o.limpa(8, 5, -12, 8, 5, -9);
    for (const x of [-9, -5, -1, 3]) { for (let y = 6; y < 9; y++) for (let z = f + 1; z <= -13; z++) if (x > -9) o.poe(x, y, z, 'tabua');
        cama(o, x + (x > -9 ? 1 : 0), 6, f + 1, 1); o.poe(x + 2, 6, f + 1, 'caixote'); o.poe(x + 2, 7, f + 1, 'lampiao'); }
    lustre(o, 0, 15, -6, 6, 2); o.caixa(-9, 15, -6, 9, 15, -6, 'tabua_escura'); o.poe(-9, 6, -3, 'bau'); o.marca('bau', -9, 6, -3, { saque: 'comum' });
    o.marca('npc', 5, 1, -14, { papel: 'guilda', reino: REINO }); o.marca('npc', -6, 1, -6, { papel: 'estalajadeiro', reino: REINO });
      o.marca('npc', 3, 1, -10, { papel: 'aldeao', reino: REINO }); o.marca('npc', 2, 1, -6, { papel: 'nobre', reino: REINO });
      o.marca('loja', -6, 1, -3, { tipo: 'comida' });
  }
  function forja(o) {                                // Forja aberta com duas chaminés; 11 × 10
    o.caixa(-5, 0, -9, 5, 0, 0, varia('cantaria', 'cantaria_rachada', .2));
      for (let y = 1; y < 5; y++) for (let z = -9; z <= 0; z++) for (let x = -5; x <= 5; x++) { const b = z === -9 || (Math.abs(x) === 5 && z < -4);
        o.poe(x, y, z, b ? (y < 3 ? 'cantaria' : 'tijolo') : 0); } for (const x of [-5, 0, 5]) for (let y = 1; y < 5; y++) o.poe(x, y, 0, 'carvalho');
      for (const x of [-5, 5]) for (let y = 1; y < 5; y++) o.poe(x, y, -4, 'carvalho');
    o.caixa(-5, 5, 0, 5, 5, 0, 'tabua_escura'); o.caixa(-5, 5, -9, 5, 5, -9, 'tabua_escura');
      for (let z = -9; z <= 0; z++) for (const x of [-5, 5]) o.poe(x, 5, z, 'tabua_escura'); o.telhado(-5, -9, 5, 0, 5, 'preta', 'x', 1, 'tijolo');
    for (const x of [-3, 3]) { o.caixa(x - 1, 1, -8, x + 1, 3, -8, 'tijolo'); o.poe(x, 1, -8, 'forno'); o.poe(x, 2, -8, 'caldeira');
        for (let y = 4; y < 15; y++) o.poe(x, y, -8, y > 12 ? 'tijolo_rubro' : 'tijolo'); o.marca('luz_fx', x, 15, -8, { tipo: 'vapor' });
        } o.poe(0, 1, -5, 'bigorna'); o.poe(-2, 1, -4, 'bigorna'); o.poe(4, 1, -6, 'barril'); o.poe(4, 1, -7, 'barril'); o.poe(-4, 1, -6, 'bancada');
      o.poe(-4, 2, -6, 'grade_ferro'); o.poe(0, 1, -8, 'agua'); o.poe(0, 1, -7, 'laje_pedra'); o.poe(3, 1, -5, 'caldeirao');
    for (const x of [-4, 4]) o.poe(x, 3, -8, 'grade_ferro'); for (const x of [-2, 2]) { o.poe(x, 5, -4, 'corrente'); o.poe(x, 4, -4, 'poste_luz');
        } o.caixa(-5, 6, -4, 5, 6, -4, 'tabua_escura'); o.marca('luz_fx', 0, 2, -5, { tipo: 'fagulha' });
      o.marca('npc', 0, 1, -6, { papel: 'ferreiro', reino: REINO }); o.marca('loja', 0, 1, -3, { tipo: 'armas' });
  }
  function alquimista(o) {                           // Torre do alquimista: redonda, telhado torto verde, estufa no alto
    torre(o, 0, -5, 0, 11, 5, { teto: 13, telha: 'telha_verde', oca: 1, cega: 1 }); o.disco(0, 0, -5, 3.6, 'tabua_escura');
      for (const [x, z] of [[-5, -5], [5, -5], [0, -10]]) for (const y of [3, 4, 8, 9]) o.poe(x, y, z, y < 5 ? 'janela' : 'vitral');
      o.disco(0, 6, -5, 3.6, 'tabua'); o.caixa(0, 1, -2, 0, 2, 1, 0); o.caixa(-1, 1, 1, -1, 3, 1, 'cantaria'); o.caixa(1, 1, 1, 1, 3, 1, 'cantaria');
      o.poe(0, 3, 1, 'runa'); for (const s of [-1, 1]) { o.poe(2 * s, 3, 1, 'telha_verde'); o.poe(2 * s, 2, 1, 'lanterna_azul');
        o.poe(s, 4, 1, 'telha_verde_' + (s < 0 ? L : O)); o.poe(3 * s, 0, 2, 'capim'); o.poe(3 * s, 1, 2, 'lirio_lua'); o.poe(4 * s, 1, 1, 'vaso');
        for (let y = 3; y < 11; y++) if (h01(s, y, 4, 9) < .75) novoEm(o, 4 * s, y, 0, 'folha'); } o.poe(0, 4, 1, 'telha_verde');
      o.poe(0, 5, 1, 'cristal_verde');
    o.poe(-2, 1, -6, 'caldeirao'); o.poe(-2, 1, -4, 'mesa_runas'); o.poe(-1, 1, -8, 'estante'); o.poe(-1, 2, -8, 'estante'); o.poe(0, 1, -8, 'estante');
      o.poe(0, 2, -8, 'vaso'); o.poe(1, 1, -8, 'barril'); for (let y = 1; y < 8; y++) o.poe(3, y, -5, 'escada_mao'); o.poe(3, 6, -5, 'escada_mao');
    for (const [x, z, p] of [[-2, -7, 'lirio_lua'], [-2, -3, 'cogumelo_lume'], [0, -8, 'flor_azul'], [-3, -5, 'lavanda']]) { o.poe(x, 7, z, 'capim');
        o.poe(x, 8, z, p); } o.poe(1, 7, -8, 'bau'); o.marca('bau', 1, 7, -8, { saque: 'raro' }); o.poe(0, 10, -5, 'corrente');
      o.poe(0, 9, -5, 'luz_cristal'); o.poe(0, 5, -5, 'luz_cristal'); o.marca('npc', 0, 1, -5, { papel: 'alquimista', reino: REINO });
      o.marca('loja', 0, 1, -3, { tipo: 'pocoes' }); o.marca('luz_fx', -2, 2, -6, { tipo: 'magia' });
  }
  function moinho(o) {                               // torre cônica, capuz azul e quatro pás
    for (let y = 1; y < 17; y++) { const r = 5.4 - y * .13;
        o.disco(0, y, 0, r, (x, yy, z, d) => d < r - 1.4 ? 0 : yy < 3 ? ID.cantaria : yy % 7 === 0 ? ID.tabua_escura : ID.reboco);
        } o.disco(0, 0, 0, 5.6, 'cantaria'); o.disco(0, 7, 0, 3, 'tabua'); agulha(o, 0, 0, 17, 4.6, 7); o.limpa(0, 1, 3, 0, 2, 6);
      for (const [a, b] of DIR4) { o.poe(Math.round(a * 4.2), 5, Math.round(b * 4.2), 'janela');
        o.poe(Math.round(a * 3.4), 11, Math.round(b * 3.4), 'janela'); }
    for (let z = 3; z <= 6; z++) o.poe(0, 15, z, 'carvalho'); o.poe(0, 15, 7, 'friso_dourado');
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let i = 1; i <= 8; i++) { o.poe(a * i, 15 + b * i, 6, 'tabua_escura');
        if (i > 2) { o.poe(a * i, 15 + b * (i - 1), 6, 'helice'); o.poe(a * i, 15 + b * (i - 2), 6, 'helice'); } }
    for (let y = 1; y < 9; y++) o.poe(-2, y, 0, 'escada_mao'); o.poe(-3, 1, 0, 'reboco'); for (let y = 1; y < 9; y++) o.poe(-3, y, 0, 'tabua');
      o.poe(1, 1, -2, 'feno'); o.poe(2, 1, -1, 'feno'); o.poe(2, 1, 1, 'barril'); o.poe(1, 8, -1, 'bau'); o.marca('bau', 1, 8, -1, { saque: 'comum' });
      o.marca('npc', 1, 1, 6, { papel: 'aldeao', reino: REINO }); o.poe(1, 2, 6, 0);
  }

  // ---------- castelo (origem no centro do pátio alto) ----------
  function castelo(o, rd) {
    const W = varia('tijolo_branco', 'marmore', .1), M = ID.marmore_polido;
    // muralha interna
    for (let z = -34; z <= 34; z++) for (let x = -34; x <= 34; x++) { const d = oct(x, z), v = volta(x, z); if (d > 34) continue;
        if (d <= 30) { o.poe(x, 0, z, 'capim'); continue; } if (d > 33) { if ((v % 8 + 8) % 8 === 4) for (let y = 0; y < 7; y++) o.poe(x, y, z, M);
          else if (v & 1) o.poe(x, 7, z, M); continue; }
      for (let y = 0; y <= 8; y++) o.poe(x, y, z, y === 7 ? M : y < 2 ? ID.cantaria : W(x, y, z)); o.poe(x, 8, z, 'pedra_lisa');
        if (d > 32) { o.poe(x, 9, z, W(x, 9, z)); if (v & 2) o.poe(x, 10, z, M); } else if (d <= 31 && v % 3 === 0) o.poe(x, 9, z, 'cerca'); }
    for (const [x, z] of [[13, 32], [32, 13], [32, -13], [13, -32]]) for (const s of [-1, 1]) torre(o, x * s, z, 0, z < 0 ? 19 : 16, 4.6, { teto: 15 });
    for (const s of [-1, 1]) torre(o, 7 * s, 32, 0, 13, 3.4, { teto: 13, bandeira: 1 });
    // portão do castelo
    o.caixa(-4, 1, 29, 4, 11, 34, W); o.caixa(-4, 12, 29, 4, 12, 34, M); for (let x = -4; x <= 4; x++) if (x & 1) o.poe(x, 13, 34, M);
      o.caixa(-3, 0, 28, 3, 0, 35, 'calcamento'); for (let z = 28; z <= 35; z++) for (let x = -3; x <= 3; x++) for (let y = 1; y <= 7 - (Math.abs(x) > 2 ?
        2 : Math.abs(x) > 1 ? 1 : 0); y++) o.poe(x, y, z, z === 33 && y > 5 ? 'grade_ferro' : 0); medalhao(o, 0, 11, 35, 3);
    // pátio: eixo calçado, espelho d'água redondo, jardins em cruz
    for (let z = 13; z <= 29; z++) for (let x = -29; x <= 29; x++) { const r = Math.hypot(x, z - 21), a = Math.abs(x); if (oct(x, z) > 30) continue;
        if (a <= 3 || r < 7.6 || (z < 16) || a === 16 || a === 15 || z === 28) o.poe(x, 0, z, (r > 6.6 && r < 7.6) || (a === 3 && r > 7) ? M : 'calcamento'); }
    fonte(o, 0, 1, 21, 4.3, 3); for (const s of [-1, 1]) { for (let i = 1; i < 6; i++) o.poe(0, 4 + i, 21, i < 5 ? 'marmore_polido' : 'bloco_ouro');
        o.poe(s, 7, 21, 'marmore_polido'); o.poe(s * 2, 8, 21, 'friso_dourado');
      canteiro(o, 9 * s, 17, 13 * s, 19, 1, 'flor_azul'); canteiro(o, 9 * s, 23, 13 * s, 26, 1, 'flor_amarela');
        if (s > 0) arvore(o, 21, 1, 20, rd, 1.1, 'folha_dourada', 'betula'); arvore(o, 11 * s, 1, 28, rd, .8, 'folha_dourada', 'betula');
        poste(o, 5 * s, 1, 28); poste(o, 5 * s, 1, 14); poste(o, 17 * s, 1, 16); }
    // campo de treino a oeste
    o.caixa(-27, 0, 17, -18, 0, 25, (x, y, z) => oct(x, z) < 29 ? ID.areia : null);
      for (const [x, z] of [[-24, 18], [-21, 18], [-26, 16]]) { o.poe(x, 1, z, 'cerca'); o.poe(x, 2, z, 'feno'); o.poe(x, 3, z, 'lanterna_abobora');
        } o.poe(-19, 1, 17, 'bancada'); o.poe(-20, 1, 16, 'barril');
    // --- nave do salão do trono ---
    const zf = 12, zt = -13; o.caixa(-13, 0, zt, 13, 0, zf, (x, y, z) => Math.abs(x) < 2 ? M : Math.abs(x) < 8 ? ID.piso_xadrez : ID.pedra_lisa);
      o.limpa(-12, 1, zt, 12, 17, zf - 1);
    for (let z = zt; z <= zf; z++) for (const s of [-1, 1]) { const p = (zf - z) % 5 === 0;
      for (let y = 1; y <= 17; y++) { const arco = !p && y < 7 && !(y === 6 && ((zf - z) % 5 === 1 || (zf - z) % 5 === 4));
          o.poe(8 * s, y, z, p ? (y < 17 ? 'coluna' : 'friso_dourado') : arco ? 0 : y === 8 ? 'friso_dourado' : y > 10 && y < 16 && (zf - z) % 5 !== 1 &&
            (zf - z) % 5 !== 4 ? 'vitral' : W(8 * s, y, z)); }
      for (let y = 1; y <= 9; y++) { o.poe(13 * s, y, z, p ? M : y > 2 && y < 8 && (zf - z) % 5 !== 1 && (zf - z) % 5 !== 4 ? 'vitral' : W(13 * s, y, z));
          } if (p) { for (let y = 0; y <= 11; y++) o.poe(14 * s, y, z, y < 2 ? 'cantaria' : W(14 * s, y, z)); o.poe(14 * s, 12, z, 'friso_dourado');
          o.poe(14 * s, 13, z, 'bloco_ouro'); for (let i = 0; i < 5; i++) o.poe((13 - i) * s, 12 + (i >> 1), z, M); }
      for (let i = 0; i < 5; i++) o.poe((13 - i) * s, 10 + i, z, 'telha_azul_' + (s < 0 ? L : O));
        o.poe(14 * s, 9, z, p ? null : 'telha_azul_' + (s < 0 ? L : O));
        for (let i = 1; i < 5; i++) for (let y = 10; y < 10 + i; y++) if (z === zf || z === zt) o.poe((13 - i) * s, y, z, W(i, y, z)); }
    o.telhado(-8, zt, 8, zf, 18, 'azul', 'z', 1, 'tijolo_branco'); for (let z = zt; z <= zf; z++) { o.poe(0, 28, z, 'friso_dourado'); }
    // arcos do teto e lustres
    for (let z = zf - 5; z > zt; z -= 5) for (let x = -7; x <= 7; x++) { const y = 17 + Math.round(5 * Math.sqrt(Math.max(0, 1 - (x / 7.6) ** 2)));
        o.poe(x, y, z, M); if (Math.abs(x) > 5) o.poe(x, y - 1, z, M); if (x === 0) lustre(o, 0, y - 1, z, 6, 2); }
    // fachada
    for (let y = 1; y <= 17; y++) for (let x = -13; x <= 13; x++) if (Math.abs(x) <= 8 || y < 10) o.poe(x, y, zf, y === 9 || y === 17 ? M : W(x, y, zf));
      for (let y = 1; y <= 7; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) < (y > 6 ? 1 : y > 5 ? 2 : 3)) o.limpa(x, y, zf - 1, x, y, zf + 1);
      for (const s of [-1, 1]) { for (let y = 1; y < 8; y++) o.poe(3 * s, y, zf + 1, 'coluna'); flamula(o, 6 * s, 15, zf + 1, 1, 11);
        } o.caixa(-3, 8, zf + 1, 3, 8, zf + 1, 'friso_dourado');
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const d = Math.hypot(a, b);
        if (d < 4.4) o.poe(a, 13 + b, zf, d > 3.4 || a === 0 && b === 0 ? 'friso_dourado' : 'vitral'); } medalhao(o, 0, 22, zf + 1, 2);
    for (const s of [-1, 1]) { torre(o, 13 * s, zf + 1, 0, 28, 4.6, { teto: 18, bandeira: 1 }); torre(o, 14 * s, zt + 1, 0, 24, 3.3, { teto: 14 }); }
    // tapete, estrado, trono e selo
    for (let z = -6; z <= zf + 1; z++) for (let x = -1; x <= 1; x++) o.poe(x, 1, z, 'tapete');
      o.disco(0, 0, 0, 4.4, (x, y, z, d) => d > 3.4 ? ID.friso_dourado : d < 1.5 ? ID.runa : ID.azulejo_safira);
      for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.abs(x) < 2 && Math.hypot(x, z) < 4) o.poe(x, 1, z, 0);
      o.poe(0, 1, 0, 'marmore_polido'); o.poe(0, 2, 0, 'selo'); o.marca('selo', 0, 2, 0, { reino: REINO });
      for (const [a, b] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) { o.poe(a, 1, b, 'coluna'); o.poe(a, 2, b, 'luz_cristal'); }
    for (let i = 0; i < 3; i++) { o.caixa(-6 + i, 1 + i, zt + 1, 6 - i, 1 + i, -7 - i, 'marmore_polido');
        o.caixa(-6 + i, 1 + i, -6 - i, 6 - i, 1 + i, -6 - i, 'escada_branca_' + N);
        } for (let z = -11; z <= -8; z++) for (let x = -1; x <= 1; x++) if (z < -8) o.poe(x, 4, z, 'tapete');
    o.caixa(-2, 4, -12, 2, 8, -12, 'pano_azul'); o.caixa(-1, 4, -11, 1, 8, -11, 'friso_dourado'); o.poe(0, 9, -11, 'bloco_ouro');
      o.poe(0, 6, -11, 'pano_vermelho'); o.poe(0, 7, -11, 'pano_vermelho'); o.poe(0, 4, -10, 'escada_branca_' + N);
      for (const x of [-1, 1]) { o.poe(x, 4, -10, 'bloco_ouro'); } for (const x of [-3, 3]) { o.poe(x, 4, -11, 'coluna'); o.poe(x, 5, -11, 'coluna');
        o.poe(x, 6, -11, 'luz_cristal'); } medalhao(o, 0, 14, -12, 5); for (const x of [-7, 7]) flamula(o, x, 14, -12, 1, 9);
    for (const s of [-1, 1]) for (const z of [7, 2, -3]) { o.poe(7 * s, 8, z, 'estandarte_solaria'); o.poe(7 * s, 7, z, 'estandarte_solaria');
        o.poe(11 * s, 1, z + 2, 'vaso'); o.poe(10 * s, 1, z, 'coluna'); o.poe(10 * s, 2, z, 'estatua'); o.poe(10 * s, 3, z, 'estatua'); }
    // --- Torre do Sol ---
    const tz = -20, TR = 8; torre(o, 0, tz, 0, 39, TR, { oca: 1, cega: 1, nu: 1 });
    for (let y = 0; y <= 38; y++) o.disco(0, y, tz, 2.3, y % 6 === 5 ? 'friso_dourado' : 'coluna');
    const V = 40, rampa = k0 => { for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const d = Math.hypot(x, z);
          if (d <= 2.3 || d > 6.6) continue; let a = Math.atan2(z, x) / 6.2832; if (a < 0) a++; for (let k = k0; k < 4; k++) { if (k0 && a < .64) continue;
            const q = Math.round((a + k) * 20) / 2, y = Math.floor(q); if (k0) for (let e = y + 1; e <= V; e++) o.poe(x, e, tz + z, 0);
            o.poe(x, y, tz + z, M); if (q > y) o.poe(x, y + 1, tz + z, 'laje_branca'); } } }; rampa(0);
    for (let y = 4; y < 38; y += 5) for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [.7, -.7], [-.7, -.7]]) {
        const x = Math.round(a * 7.3), z = tz + Math.round(b * 7.3); for (let q = 0; q < 3; q++) if (o.pega(x, y + q, z) > 0) o.poe(x, y + q, z, 'vitral'); }
    for (const s of [-1, 1]) { o.limpa(5 * s, 1, zt - 2, 5 * s, 2, zt + 1); o.limpa(5 * s, 1, zt + 1, 5 * s, 3, zt + 1); } o.disco(0, 0, tz, 6.6, M);
      for (const s of [-1, 1]) o.limpa(5 * s, 1, zt - 2, 5 * s, 3, zt - 2);
    // alto da torre: mirante com varanda e cúpula de vidro
    o.disco(0, V, tz, 10.4, M); o.disco(0, V - 1, tz, 9.4, W, 6.7); o.disco(0, V - 2, tz, 8.8, M, 7); o.disco(0, V + 1, tz, 10.4, 'grade_ferro', 9.5);
      rampa(3); for (let z = -6; z <= -1; z++) o.poe(2, V + 1, tz + z, z < -2 ? 'grade_ferro' : 0);
    for (let y = V + 1; y <= V + 11; y++) for (let i = 0; i < 8; i++) {
        const a = i / 8 * 6.2832 + .39, x = Math.round(Math.cos(a) * 6.4), z = tz + Math.round(Math.sin(a) * 6.4); o.poe(x, y, z, 'coluna');
        } o.disco(0, V + 10, tz, 7, M, 5.4); o.disco(0, V + 9, tz, 7, (x, y, z) => (x + z) & 1 ? M : null, 5.8); o.disco(0, V + 11, tz, 7.6, M);
      agulha(o, 0, tz, V + 12, 8.6, 27, 'telha_azul', 1); o.poe(0, V + 10, tz, 'corrente'); o.poe(0, V + 9, tz, 'corrente');
      o.esfera(0, V + 7, tz, 1.5, 'luz_cristal'); o.poe(-3, V + 1, tz - 3, 'bau'); o.marca('bau', -3, V + 1, tz - 3, { saque: 'epico' });
      o.marca('segredo', 0, V + 1, tz + 8); o.marca('luz_fx', 0, V + 7, tz, { tipo: 'magia' }); o.poe(-4, V + 1, tz + 2, 'mesa_runas');
      o.poe(2, V + 1, tz + 4, 'estante');
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = a * 7, z = tz + b * 7;
        for (let i = 0; i < 5; i++) o.disco(x, 27 + i, z, .6 + i * .45, i === 4 ? M : W); torre(o, x, z, 32, 44, 2.2, { teto: 11, fina: 1, cega: 1 }); }
    // torreões laterais ligados por pontes voadoras
    for (const [s, yb] of [[1, 20], [-1, 25]]) { torre(o, 21 * s, tz + 1, 0, yb + 10, 4, { teto: 15, oca: 1 }); o.disco(21 * s, yb, tz + 1, 2.6, 'tabua');
        o.limpa(18 * s, yb + 1, tz, 17 * s, yb + 2, tz); for (let i = 7; i <= 17; i++) { const x = i * s;
          for (let z = -1; z <= 1; z++) { o.poe(x, yb, tz + z, M); if (i > 7) { o.poe(x, yb + 1, tz + z, z ? 'laje_branca' : 0);
              } } const arco = Math.round(3.2 * ((i - 12.5) / 5) ** 2); for (let q = 1; q <= arco; q++) o.poe(x, yb - q, tz, W(x, q, 1));
          } o.limpa(7 * s, yb + 1, tz, 8 * s, yb + 3, tz); o.limpa(16 * s, yb + 1, tz, 18 * s, yb + 2, tz); }
    o.poe(22, 21, tz + 2, 'bau'); o.marca('bau', 22, 21, tz + 2, { saque: 'raro' }); cama(o, -22, 26, tz + 2, 0); o.poe(-22, 26, tz, 'estante');
      o.marca('npc', -20, 26, tz + 1, { papel: 'nobre', reino: REINO });
    // --- alas: cavaleiros a oeste, biblioteca e cozinha a leste ---
    for (const s of [-1, 1]) { const a = Math.min(15 * s, 28 * s), b = Math.max(15 * s, 28 * s); o.caixa(a, 0, -10, b, 0, 3, 'tabua');
        for (let y = 1; y <= 10; y++) for (let z = -10; z <= 3; z++) for (let x = a; x <= b; x++) { const lx = x === a || x === b, lz = z === -10 || z === 3;
          o.poe(x, y, z, lx && lz ? M : lx || lz ? (y === 5 || y === 10 ? M : (lz ? (x - a) % 4 === 2 : (z + 10) % 4 === 2) && (y % 5 === 2 || y % 5 === 3) ?
            'janela' : W(x, y, z)) : y === 5 ? 'tabua' : 0); } o.telhado(a, -10, b, 3, 10, 'azul', 'x', 1, 'tijolo_branco');
      for (const q of [18, 25]) { for (let y = 11; y < 13; y++) for (let e = -1; e <= 1; e++) o.poe(q * s + e, y, 3, e ? 'tijolo_branco' : 'janela');
          o.telhado(q * s - 1, 0, q * s + 1, 3, 12, 'azul', 'z', 1, 'tijolo_branco'); }
      o.caixa(a, 10, -3, b, 10, -3, 'tabua_escura'); o.limpa(21 * s, 1, 3, 22 * s, 3, 3); o.limpa(13 * s, 1, -6, 15 * s, 2, -6);
        for (let i = 0; i < 5; i++) { o.poe(Math.min(27 * s, 27 * s), 1 + i, -8 + i, 'escada_madeira_' + S);
          for (let y = 1; y < 1 + i; y++) o.poe(27 * s, y, -8 + i, 'tabua'); } o.limpa(27 * s, 5, -7, 27 * s, 5, -5);
        for (let z = -7; z <= -4; z++) o.poe(26 * s, 6, z, 'cerca'); for (const x of [19, 24]) { o.poe(x * s, 4, -3, 'poste_luz');
          o.poe(x * s, 9, -3, 'poste_luz'); o.poe(x * s, 10, -3, 'tabua_escura'); } }
    for (let i = 0; i < 4; i++) { cama(o, -17 - i * 2, 6, 1, 1); o.poe(-18 - i * 2, 6, 2, 'caixote'); cama(o, -17 - i * 2, 6, -9, 1);
        } mesa(o, -20, 1, -4, 3); mesa(o, -24, 1, -4, 3); for (let z = -9; z < 2; z += 2) { o.poe(-16, 1, z, 'grade_ferro'); o.poe(-16, 2, z, 'grade_ferro');
        } o.poe(-17, 1, 2, 'bigorna'); o.poe(-19, 1, 2, 'bau'); o.marca('bau', -19, 1, 2, { saque: 'comum' });
    for (let x = 17; x <= 25; x += 2) for (let z = -8; z <= 1; z++) if (z !== -4 && z !== -3) for (let y = 6; y < 9; y++) if (x !== 21) o.poe(x, y, z,
        'estante'); mesa(o, 21, 6, -6, 3); mesa(o, 21, 6, 0, 3); for (let x = 17; x < 24; x++) { o.poe(x, 1, -4, 'cerca'); o.poe(x, 2, -4, 'tapete');
        if (x & 1) { o.poe(x, 1, -5, 'escada_madeira_' + N); o.poe(x, 1, -3, 'escada_madeira_' + S); } } o.poe(17, 1, -9, 'forno');
      o.poe(18, 1, -9, 'caldeirao'); o.poe(19, 1, -9, 'bancada'); o.poe(20, 1, -9, 'barril'); o.poe(23, 1, -9, 'barril');
    // gente do castelo
    o.marca('npc', 0, 4, -9, { quem: 'rainha_helia', reino: REINO }); o.marca('npc', 4, 1, 3, { papel: 'nobre', reino: REINO });
      o.marca('npc', -4, 1, 5, { papel: 'nobre', reino: REINO }); o.marca('npc', 21, 6, -4, { papel: 'sabio', reino: REINO });
      o.marca('npc', 19, 1, -7, { papel: 'estalajadeiro', reino: REINO }); o.marca('npc', -14, 1, 20, { papel: 'crianca', reino: REINO });
    for (const s of [-1, 1]) { o.marca('soldado', 4 * s, 1, 10, { reino: REINO, posto: 'parado' });
        o.marca('soldado', 3 * s, 4, -10, { reino: REINO, posto: 'parado' }); o.marca('soldado', 4 * s, 1, 36, { reino: REINO, posto: 'parado' });
        } o.marca('soldado', -20, 1, 21, { reino: REINO, posto: 'ronda', rota: [[0, 0], [2, 1], [2, -2], [-1, -1]] });
      o.marca('soldado', 6, 1, 21, { reino: REINO, posto: 'ronda', rota: [[0, 0], [-2, 5], [-6, 6], [-10, 5], [-12, 0], [-10, -5], [-6, -6], [-2, -5]] });
  }

  // ---------- a cidade ----------
  Reg.obra.alvorada = { r: 118, faz(o, ctx) {
    acelera(o); const rd = ctx.rng, D = 241, ix = (x, z) => (x + 120) * D + z + 120, oc = new Uint8Array(D * D), nv = new Int8Array(D * D).fill(-1);
      // oc: 0 livre, 1 rua, 2 prédio, 3 reservado
    const marca = (x0, z0, x1, z1, v) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let z = Math.min(z0, z1); z <= Math.max(z0,
          z1); z++) oc[ix(x, z)] = v; };
    const W = varia('tijolo_branco', 'marmore', .08, 'cantaria', .05), M = ID.marmore_polido,
        CA = varia('cantaria', 'cantaria_rachada', .1, 'cantaria_musgo', .12), RUA = varia('calcamento', 'pedra_lisa', .1, 'cantaria', .05),
        hera = (x, z) => ctx.gen.a.n2(x * .11, z * .11) > .22;
    // --- terreno, patamares, muralha e fosso, tudo numa passada ---
    for (let x = -100; x <= 100; x++) for (let z = -100; z <= 100; z++) {
      const d0 = oct(x, z); if (d0 > 99) continue; const d1 = oct(x, z + C1), d2 = oct(x, z + C2), v0 = volta(x, z), i = ix(x, z);
      if (d0 > 91) { if (d0 > 98 || d0 <= 92) { for (let y = -4; y <= 0; y++) o.poe(x, y, z, CA(x, y, z)); o.poe(x, 1, z, 0); o.poe(x, 2, z, 0);
            } else { o.poe(x, -4, z, 'cascalho'); o.col(x, z, -3, -1, 8); o.col(x, z, 0, 1, 0);
            if (h01(x, 1, z, 9) < .06 && Math.abs(x) > 8 && Math.abs(z + 14) > 7) o.poe(x, 0, z, 'ninfeia'); } continue; }
      if (d0 > 88) { o.poe(x, 0, z, 'capim'); for (let y = 1; y < 4; y++) o.poe(x, y, z, 0); const k = (v0 % 18 + 18) % 18;
          if (d0 <= 89) { if (k < 3) { for (let y = k === 1 ? 3 : 4; y < 10; y++) o.poe(x, y, z, y === 9 || y === 3 ? 'pano_dourado' : k === 1 && y === 6 ?
                'pano_dourado' : 'pano_azul'); } else if (k === 10) for (let y = 1; y < 9; y++) o.poe(x, y, z, y < 7 ? CA(x, y, z) : M);
            if (v0 & 1 && k > 2) o.poe(x, 10, z, M); if (k > 2) o.poe(x, 11, z, W(x, 11, z));
            } else if (h01(x, 2, z, 8) < .3) o.poe(x, 1, z, h01(x, 3, z, 8) < .3 ? 'folha' : FLORES[hash3(x, 5, z, 1) % 5]); continue; }
      if (d0 > 84) { for (let y = 0; y <= 11; y++) o.poe(x, y, z, y < 3 ? CA(x, y, z) : y === 8 ? M : W(x, y, z)); o.poe(x, 11, z, 'pedra_lisa');
          if (d0 > 87) { o.poe(x, 12, z, W(x, 12, z)); if (v0 & 2) o.poe(x, 13, z, M); } else if (d0 <= 85) o.poe(x, 12, z, (v0 % 4) ? 'cerca' : M); continue; }
      const y = d2 <= 36 ? Y2 : d1 <= 60 ? Y1 : 0; nv[i] = y; if (y) o.col(x, z, 1, y - 1, 1); o.poe(x, y, z, 3); o.col(x, z, y + 1, y + 3, 0);
      // muros de arrimo
      const arr = (d, a, yb, yt, cx) => { const v = volta(x, cx), k = (v % 8 + 8) % 8; if (d > a - 2) { oc[i] = 3;
            for (let q = yb + 1; q <= yt; q++) o.poe(x, q, z, q === yt ? M : q < yb + 3 ? CA(x, q, z) : W(x, q, z));
            if (d > a - 1) { o.poe(x, yt + 1, z, k === 0 ? M : W(x, yt + 1, z)); if (k === 0) { o.poe(x, yt + 2, z, (v % 16 + 16) % 16 ? M : 'poste_luz');
                } else o.poe(x, yt + 2, z, 'laje_branca'); } } };
      if (y === Y2) arr(d2, 36, Y1, Y2, z + C2); else if (y === Y1) arr(d1, 60, 0, Y1, z + C1);
      const pil = (d, a, yb, yt, cx) => { if (d > a && d <= a + 1) { const k = (volta(x, cx) % 8 + 8) % 8; if (k === 0) { oc[i] = 3;
              for (let q = yb + 1; q < yt; q++) o.poe(x, q, z, q > yt - 2 ? M : CA(x, q, z)); } else if (hera(x, z)) { oc[i] = 3;
              const c = yb + 1 + (h01(x, 8, z, 2) * (yt - yb - 1) | 0); for (let q = c; q <= yt; q++) o.poe(x, q, z, 'folha'); } else oc[i] = 3; } };
      if (y === Y1) pil(d2, 36, Y1, Y2, z + C2); else if (y === 0) pil(d1, 60, 0, Y1, z + C1);
      if (y === Y2) oc[i] = 3;
      // ruas
      if (y === 0 && d0 > 77 || (y === 0 && d1 > 61 && d1 <= 64.6) || (y === Y1 && d2 > 37 && d2 <= 43)) oc[i] = 1;
        else if (y === 0 && oc[i] === 0 && oct(x, z) < 77 && Math.abs(Math.abs(x) - Math.abs(z + 4)) < 2.2 && Math.abs(x) > 30) oc[i] = 1;
    }
    // --- torres da muralha ---
    for (const [x, z] of [[35, 86], [86, 35]]) for (const a of [-1, 1]) for (const b of [-1, 1]) torre(o, x * a, z * b, 0, 18, 6, {
        teto: 16, bandeira: (a + b) === 0 ? 1 : 0 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) torre(o, 61 * a, 61 * b, 0, 15, 4.6, {});
    // --- portões ---
    const portao = (larg, alto, rt, ht) => { const W2 = larg + 2, C = ID.calcamento; o.caixa(-W2, 1, -6, W2, alto + 6, 5, W);
        o.caixa(-W2, alto + 3, -6, W2, alto + 3, 6, M); for (let x = -W2; x <= W2; x++) for (const z of [-6, 5]) { o.poe(x, alto + 7, z, W(x, 0, z));
          if (x & 1) o.poe(x, alto + 8, z, M); } o.caixa(-W2, alto + 6, -5, W2, alto + 6, 4, 'pedra_lisa');
      o.caixa(-larg, 0, -10, larg, 0, 13, (x, y, z) => Math.abs(x) === larg ? M : C);
        for (let z = -7; z <= 7; z++) for (let x = -larg; x <= larg; x++) { const c = Math.abs(x), t = alto - (c === larg ? 2 : c === larg - 1 ? 1 : 0);
          for (let y = 1; y <= t; y++) o.poe(x, y, z, z === 4 && y >= t - 1 ? 'grade_ferro' : 0);
          if (z === 5 || z === -6) o.poe(x, t + 1, z, 'friso_dourado'); }
      for (const s of [-1, 1]) torre(o, (larg + rt + 1) * s, 1, 0, ht, rt, { teto: ht - 2, bandeira: 1 });
        for (const s of [-1, 1]) for (const z of [-3, 1]) { o.poe(larg * s, 3, z, 'tocha'); }
      // ponte sobre o fosso
      for (let z = 6; z <= 13; z++) for (let x = -larg - 1; x <= larg + 1; x++) { const b = Math.abs(x) === larg + 1; o.poe(x, 0, z, b ? M : RUA(x, 0, z));
          if (b) { o.poe(x, 1, z, W(x, 1, z)); o.poe(x, 2, z, z === 6 || z === 13 ? 'poste_luz' : 'laje_branca');
            } if (z === 9 || z === 10) for (let y = -3; y < 0; y++) o.poe(x, y, z, 'cantaria');
          else if (z === 8 || z === 11 || z === 6 || z === 13) o.poe(x, -1, z, 'cantaria'); } };
    o.em(0, 0, 86, 0, () => { portao(4, 9, 6, 22); o.caixa(-5, 16, 5, 5, 18, 5, W); o.caixa(-4, 19, 5, 4, 19, 5, W);
        o.caixa(-5, 19, 5, 5, 19, 5, (x) => Math.abs(x) === 5 ? M : null); o.caixa(-4, 20, 5, 4, 20, 5, M); medalhao(o, 0, 16, 6);
        for (const s of [-1, 1]) flamula(o, 5 * s, 10, 6, 0, 6); }); o.em(86, 0, -14, 3, () => portao(3, 9, 4.6, 19));
      o.em(-86, 0, -14, 1, () => portao(3, 9, 4.6, 19)); o.em(0, 0, -86, 2, () => portao(3, 9, 4.6, 19));
      for (const s of [-1, 1]) for (let x = 99; x <= 102; x++) for (let z = -17; z <= 3; z++) { const y = o.chao(x * s, z);
        if (Math.abs(y) < 4) { o.poe(x * s, y, z, h01(x, 2, z, 8) < .3 ? 'calcamento' : 'caminho'); for (let q = 1; q < 4; q++) o.poe(x * s, y + q, z, 0); } }
    // escadas para o alto da muralha, encostadas por dentro
    for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) { const x = (28 - i) * s;
          for (let z = 81; z <= 83; z++) { for (let y = 1; y <= i; y++) o.poe(x, y, z, 'cantaria'); o.poe(x, 1 + i, z, 'escada_pedra_' + (s > 0 ? O : L));
            for (let y = 2; y < 5; y++) o.poe(x, y + i, z, 0); } } for (let x = 17; x <= 18; x++) { for (let z = 81; z <= 83; z++) {
            if (x === 17) o.caixa(x * s, 1, z, x * s, 11, z, 'cantaria'); o.limpa(x * s, 12, z, x * s, 14, z); } o.limpa(x * s, 12, 84, x * s, 14, 85); } }
    // ronda contínua por cima da muralha, atravessando torres e portões
    for (let x = -87; x <= 87; x++) for (let z = -87; z <= 87; z++) { const d = oct(x, z); if (d > 85 && d <= 87) { o.poe(x, 11, z, 'pedra_lisa');
          o.poe(x, 12, z, 0); o.poe(x, 13, z, 0); } }
    // --- avenida e escadarias ---
    marca(-9, 52, 9, 66, 3); marca(-6, 66, 6, 84, 1); marca(-31, 15, 31, 51, 1);
      for (let x = -31; x <= 31; x++) for (let z = 15; z <= 52; z++) if (nv[ix(x, z)] !== Y1 || oct(x, z + C1) > 58) oc[ix(x, z)] = 3;
    const degrau = (x, y0, i, z) => { const y = y0 + (i >> 1); for (let q = y0; q <= y; q++) o.poe(x, q, z, M);
        o.poe(x, y + 1, z, i & 1 ? M : 'laje_branca'); };      // sobe meio bloco por fileira
    for (let i = 0; i < 14; i++) { const z = 66 - i; for (let x = -9; x <= 9; x++) { const a = Math.abs(x); for (let y = 1; y < 12; y++) o.poe(x, y, z, 0);
          if (a === 9) { for (let y = 1; y <= 2 + (i >> 1); y++) o.poe(x, y, z, W(x, y, z)); o.poe(x, 3 + (i >> 1), z, 'laje_branca');
            } else if (a < 2) { for (let y = 0; y <= (i >> 1); y++) o.poe(x, y, z, 'terra'); o.poe(x, 1 + (i >> 1), z, a ? M : 'capim');
            if (!a) o.poe(x, 2 + (i >> 1), z, i % 3 ? 'flor_azul' : 'flor_amarela'); } else degrau(x, 0, i, z); } }
    for (let x = -8; x <= 8; x++) for (let y = Y1 + 1; y < Y1 + 4; y++) for (let z = 50; z <= 52; z++) o.poe(x, y, z, 0);
      o.caixa(-8, Y1, 50, 8, Y1, 52, 'marmore_polido'); for (const s of [-1, 1]) { for (const [z, y] of [[67, 0], [52, Y1]]) {
          o.caixa(10 * s - 1, y + 1, z - 1, 10 * s + 1, y + 3, z + 1, 'marmore_polido'); o.poe(10 * s, y + 4, z, 'bloco_ouro');
          for (let q = 5; q < 8; q++) o.poe(10 * s, y + q, z, 'estatua'); o.poe(10 * s, y + 8, z, 'poste_luz'); o.poe(10 * s - 1, y + 6, z, 'estatua');
          o.poe(10 * s + 1, y + 6, z, 'estatua'); marca(10 * s - 1, z - 1, 10 * s + 1, z + 1, 3); } }
    for (let z = 67; z <= 83; z++) for (let x = -6; x <= 6; x++) o.poe(x, 0, z, Math.abs(x) === 6 ? M : Math.abs(x) < 2 ? ID.pedra_lisa : RUA(x, 0, z));
    // escadaria do castelo com cascata no meio
    for (let i = 0; i < 16; i++) { const z = 30 - i; for (let x = -11; x <= 11; x++) { const a = Math.abs(x), y = Y1 + (i >> 1); oc[ix(x, z)] = 3;
          for (let q = Y1 + 1; q < Y2 + 5; q++) o.poe(x, q, z, 0); if (a === 11) { for (let q = Y1; q <= y + 2; q++) o.poe(x, q, z, W(x, q, z));
            o.poe(x, y + 3, z, i % 5 === 2 ? 'poste_luz' : 'laje_branca'); } else if (a > 3) degrau(x, Y1, i, z);
          else { const p = Y1 + (i >> 2) * 2, b = i % 4 === 0; if (a === 3) { for (let q = Y1; q <= y + 1; q++) o.poe(x, q, z, M);
              o.poe(x, y + 2, z, 'laje_branca'); } else { for (let q = Y1; q <= p; q++) o.poe(x, q, z, M); o.poe(x, p + 1, z, 'agua');
              if (b && i) o.poe(x, p, z, 'agua'); } } } }
    o.caixa(-3, Y1 + 1, 31, 3, Y1 + 1, 34, 'marmore_polido'); o.caixa(-2, Y1 + 1, 30, 2, Y1 + 1, 33, 'agua');
      o.caixa(-10, Y2, 6, 10, Y2, 14, 'marmore_polido'); o.limpa(-10, Y2 + 1, 12, 10, Y2 + 2, 14); o.caixa(-3, Y2 + 1, 13, 3, Y2 + 1, 14, 'marmore_polido');
      o.caixa(-2, Y2 + 1, 14, 2, Y2 + 1, 14, 'agua'); for (const x of [-3, 3]) { o.poe(x, Y2 + 2, 13, 'poste_luz'); } o.poe(0, Y2 + 2, 13, 'friso_dourado');
      o.poe(0, Y2 + 3, 13, 'bloco_ouro'); o.marca('luz_fx', 0, Y2 + 2, 14, { tipo: 'fonte' }); o.marca('luz_fx', 0, Y1 + 2, 32, { tipo: 'fonte' });
    // escadas leste e oeste para o patamar do mercado
    for (const s of [-1, 1]) { for (let i = 0; i < 14; i++) for (let z = -18; z <= -10; z++) { const x = (74 - i) * s; oc[ix(x, z)] = 3;
          for (let y = 1; y < 12; y++) o.poe(x, y, z, 0); if (z === -18 || z === -10) { for (let y = 1; y <= 2 + (i >> 1); y++) o.poe(x, y, z, W(x, y, z));
            o.poe(x, 3 + (i >> 1), z, 'laje_branca'); } else degrau(x, 0, i, z);
          } for (let x = 57; x <= 60; x++) for (let z = -17; z <= -11; z++) { o.poe(x * s, Y1, z, M); for (let y = 1; y < 4; y++) o.poe(x * s, Y1 + y, z, 0);
          } marca(43 * s, -17, 59 * s, -11, 1); marca(75 * s, -17, 77 * s, -11, 1); poste(o, 75 * s, 1, -19); poste(o, 75 * s, 1, -9); }
    // --- castelo ---
    o.em(0, Y2, -CC, 0, () => castelo(o, rd));
    for (let x = -10; x <= 10; x++) for (let z = 6; z <= 11; z++) if (Math.abs(x) > 4 && Math.abs(x) < 10 && (z === 8)) o.poe(x, Y2 + 1, z,
        Math.abs(x) === 7 ? 'folha' : 'folha'); o.poe(0, Y2, 7, 'marmore_polido');
    for (let x = -36; x <= 36; x++) for (let z = -60; z <= 14; z++) if (oct(x, z + C2) <= 34 && oct(x, z + CC) > 34.2 && Math.abs(x) > 11) {
        const k = hash3(x, 4, z, 6) % 9; if (k < 4) o.poe(x, Y2 + 1, z, k ? FLORES[k] : 'folha'); }
    // --- edifícios da praça ---
    const grande = (x, z, r, w, d, fn) => { const F = FR[r], A = LA[r];
        for (let a = -(w >> 1) - 1; a <= (w >> 1) + 1; a++) for (let b = -d; b <= 1; b++) oc[ix(x + A[0] * a + F[0] * b,
          z + A[1] * a + F[1] * b)] = b === 1 ? 1 : 2; o.em(x, Y1, z, r, fn); };
    grande(33, 8, 1, 15, 25, () => igreja(o)); grande(-33, 7, 3, 21, 17, () => guilda(o)); grande(-32, 24, 3, 11, 10, () => forja(o));
      grande(33, 25, 1, 11, 11, () => alquimista(o));
    marca(-28, 43, -16, 51, 0);
    // fonte da Primeira Rainha no meio do mercado
    { const Y = Y1; o.disco(0, Y, 41, 8.4, (x, y, z, d) => d > 7.4 ? M : d > 6.4 ? ID.azulejo_safira : ID.pedra_lisa);
        o.disco(0, Y + 1, 41, 5.2, 'marmore_polido', 4.1); o.disco(0, Y + 1, 41, 4.1, 'agua'); o.disco(0, Y, 41, 5, 'azulejo_safira');
        o.caixa(-1, Y + 1, 40, 1, Y + 4, 42, 'marmore_polido'); o.disco(0, Y + 3, 41, 2.6, 'marmore_polido');
        for (const [a, b] of DIR4) o.poe(a * 3, Y + 2, 41 + b * 3, 'agua'), o.poe(a * 3, Y + 3, 41 + b * 3, 'agua'); o.poe(0, Y + 5, 41, 'friso_dourado');
      o.em(0, Y + 5, 41, 0, () => rainhaDePedra(o)); o.marca('luz_fx', 0, Y + 5, 41, { tipo: 'fonte' }); }
    // barracas em leque ao redor da fonte
    const BR = [[-12, 37, 3, 'pano_vermelho', ['feno', 'vaso', 'feno'], 'comida'], [-13, 45, 3, 'pano_azul', ['vaso', 'lampiao', 'vaso'], 'itens'], [12, 37,
        1, 'pano_dourado', ['lanterna_abobora', 'vaso', 'feno'], 'comida'], [13, 45, 1, 'pano_verde', ['vaso', 'vaso', 'lampiao'], 'pocoes'], [-20, 33, 0,
        'pano_roxo', ['cristal_azul', 0, 'cristal_roxo'], 'magia'], [20, 33, 0, 'pano_vermelho', ['pano_azul', 'pano_dourado', 'pano_roxo'], 'roupas'], [-24,
        41, 3, 'pano_dourado', ['estante', 'lampiao', 'vaso'], 'livros'], [24, 41, 1, 'pano_azul', ['barril', 'vaso', 'barril'], 'peixe']];
    for (const [x, z, r, cor, bens, loja] of BR) { o.em(x, Y1, z, r, () => barraca(o, cor, bens, loja)); marca(x - 3, z - 3, x + 3, z + 3, 2);
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (o.pega(x + a, Y1, z + b) === 3) o.poe(x + a, Y1, z + b, RUA(x + a, Y1, z + b)); }
    for (let x = -84; x <= -36; x++) for (let z = -38; z <= -30; z++) if (oc[ix(x, z)] === 0 || [-47, -48, -60, -61, -73, -74].includes(x)) oc[ix(x, z)] = 3;
      // vão do viaduto
    // pedra de viagem em frente à igreja
    o.disco(27, Y1, 11, 3.4, (x, y, z, d) => d > 2.5 ? ID.friso_dourado : ID.azulejo_safira); o.poe(27, Y1 + 1, 11, 'marmore_polido');
      o.poe(27, Y1 + 2, 11, 'pedra_viagem'); for (const [a, b] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) { o.poe(27 + a, Y1 + 1, 11 + b, 'coluna');
        o.poe(27 + a, Y1 + 2, 11 + b, 'ponta_azul'); } o.marca('viagem', 27, Y1 + 2, 11, { lugar: 'alvorada' }); marca(24, 8, 30, 14, 1);
    // --- calçamento das ruas ---
    for (let x = -84; x <= 84; x++) for (let z = -84; z <= 84; z++) { const i = ix(x, z); if (oc[i] !== 1 || nv[i] < 0) continue;
        const y = nv[i], b = o.pega(x, y, z); if (b === 3) o.poe(x, y, z, y === Y1 && z > 14 && ((x + 60) % 8 === 0 || z % 8 === 0) ? ID.pedra_lisa : RUA(x,
          y, z)); }
    // --- casas: preenchem sozinhas as margens das ruas ---
    const casas = [], cabe = (x, z, r, w, d, y) => { const F = FR[r], A = LA[r], h = (w >> 1) + 1;
        for (const [a, b] of [[0, 0], [-h, 0], [h, 0], [-h, -d], [h, -d], [0, -d]]) { const i = ix(x + A[0] * a + F[0] * b, z + A[1] * a + F[1] * b);
          if (oc[i] !== 0 || nv[i] !== y) return false; } for (let a = -h; a <= h; a++) for (let b = -d; b <= 0; b++) {
          const i = ix(x + A[0] * a + F[0] * b, z + A[1] * a + F[1] * b); if (oc[i] !== 0 || nv[i] !== y) return false; } return true; };
    const bordas = []; for (let x = -84; x <= 84; x++) for (let z = -84; z <= 84; z++) if (oc[ix(x, z)] === 1 && (oc[ix(x + 1, z)] !== 1 || oc[ix(x - 1,
        z)] !== 1 || oc[ix(x, z + 1)] !== 1 || oc[ix(x, z - 1)] !== 1)) bordas.push([x, z, Math.atan2(z, x)]); bordas.sort((a, b) => a[2] - b[2]);
    const TAM = [[11, 10], [9, 10], [9, 9], [9, 8], [7, 8], [7, 7]];
    for (const passo of [1, 3, 5]) for (const [x, z] of bordas) for (let r = 0; r < 4; r++) {
        const F = FR[r], X = x - F[0] * passo, Z = z - F[1] * passo, i = ix(X, Z); if (oc[i] !== 0 || nv[i] !== nv[ix(x, z)]) continue;
        if (passo > 1 && oc[ix(x - F[0], z - F[1])] !== 0) continue; const y = nv[i], k0 = rd() * 3 | 0;
        for (let q = k0; q < 6; q++) { const [w, d] = TAM[q]; if (!cabe(X, Z, r, w, d, y)) continue; const A = LA[r], h = (w >> 1) + 1;
          for (let a = -h; a <= h; a++) for (let b = -d; b <= 0; b++) oc[ix(X + A[0] * a + F[0] * b, Z + A[1] * a + F[1] * b)] = 2;
          for (let e = 1; e < passo; e++) { oc[ix(X + F[0] * e, Z + F[1] * e)] = 1; o.poe(X + F[0] * e, y, Z + F[1] * e, RUA(X, e, Z));
            } casas.push([X, Z, r, w, d, y]); break; } }
    const TL = [['vermelha', 'vermelha', 'vermelha', 'palha', 'azul', 'cobre'], ['azul', 'azul', 'vermelha', 'preta', 'azul', 'verde']], PE = ['tijolo',
        'pedra_lisa', 'reboco', 'cantaria', 'reboco'], ESP = ['padaria', 'alfaiate', 'livraria']; let ne = 0;
      const pousada = casas.filter(c => c[3] === 11 && c[5] === 0 && c[1] > 0).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0];
    casas.forEach((c, k) => { const [x, z, r, w, d, y] = c, alto = y > 0 ? 1 : 0,
          tipo = c === pousada ? 'estalagem' : w >= 9 && k % 7 === 3 && ne < 6 ? ESP[ne++ % 3] : 'casa';
        o.em(x, y, z, r, () => casa(o, rd, { w, d, n: c === pousada || w === 11 && rd() < .35 ? 3 : rd() < .14 ? 1 : 2, telha: TL[alto][rd() * 6 | 0],
            pe: PE[rd() * 5 | 0], al: rd() < .22 ? 'reboco' : 'enxaimel', eixo: rd() < .68 ? 'z' : 'x', porta: w > 7 && rd() < .5 ? (rd() < .5 ? -2 : 2) : 0,
            tipo, s: hash3(x, 1, z, 4) & 1023 })); });
    // --- quintais, becos e postes ---
    const luzes = []; const longe = (x, z, r) => luzes.every(([a, b]) => Math.abs(a - x) + Math.abs(b - z) > r);
    for (let x = -83; x <= 83; x++) for (let z = -83; z <= 83; z++) { const i = ix(x, z), y = nv[i]; if (y < 0 || y === Y2 || oc[i] !== 0) continue;
        const rua = oc[i + 1] === 1 || oc[i - 1] === 1 || oc[i + D] === 1 || oc[i - D] === 1, k = h01(x, 6, z, 31);
      if (rua && longe(x, z, 12)) { luzes.push([x, z]); poste(o, x, y + 1, z); oc[i] = 3; continue; } if (k < .012 && !rua) { let ok = true;
          for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2; b++) if (oc[ix(x + a, z + b)] !== 0) { ok = false; break;
            } if (ok) { arvore(o, x, y + 1, z, rd, .9 + rd() * .3, rd() < .25 ? 'folha_dourada' : 'folha'); oc[i] = 3; continue; } }
      const mancha = ctx.gen.a.n2(x * .09, z * .09); if (k < .035) o.se(x, y + 1, z, ['barril', 'caixote', 'folha', 'folha'][k * 400 & 3]);
        else if (mancha > .25 && k < .5) o.se(x, y + 1, z, FLORES[(mancha * 9 + k * 3 | 0) % 5]); else if (k < .3) o.se(x, y + 1, z, 'relva_alta'); }
    for (const [x, z] of [[-14, 21], [14, 21], [-28, 19], [28, 19], [-18, 50], [18, 50], [-29, 36], [29, 34], [-10, 48], [10,
        48]]) if (nv[ix(x, z)] === Y1) poste(o, x, Y1 + 1, z); for (const s of [-1, 1]) for (const z of [70, 76, 82]) { poste(o, 7 * s, 1, z, 4);
        } for (const s of [-1, 1]) for (const z of [18, 24]) { o.caixa(16 * s, Y1, z - 1, 18 * s, Y1 + 1, z + 1, 'marmore_polido');
        o.poe(17 * s, Y1 + 1, z, 'terra'); arvore(o, 17 * s, Y1 + 2, z, rd, .95, 'folha_dourada', 'betula'); }
    // --- passagem secreta sob o jardim do castelo ---
    o.oca(13, Y1, 3, 21, Y1 + 5, 12, 'cantaria', 'piso_xadrez', 'cantaria'); o.limpa(18, Y1 + 1, 12, 18, Y1 + 2, 16);
      for (let y = Y1 + 1; y < Y1 + 5; y++) for (let x = 17; x <= 19; x++) if (y > Y1 + 2 || x !== 18) o.poe(x, y, 15, 'folha'); o.poe(18, Y1 + 1, 15, 0);
      o.poe(17, Y1 + 1, 5, 'bau'); o.marca('bau', 17, Y1 + 1, 5, { saque: 'epico' }); o.marca('segredo', 17, Y1 + 1, 6);
      for (const x of [14, 20]) { o.poe(x, Y1 + 1, 4, 'braseiro'); o.poe(x, Y1 + 1, 8, 'coluna'); o.poe(x, Y1 + 2, 8, 'estatua');
        } for (let z = 6; z < 12; z++) o.poe(17, Y1 + 1, z, 'tapete'); o.poe(17, Y1 + 1, 4, 'caixote'); o.poe(17, Y1 + 3, 4, 'estandarte_solaria');
    // --- viaduto: do castelo à muralha oeste ---
    for (let x = -83; x <= -34; x++) { const q = 11 + Math.round(clamp((x + 82) / 42, 0, 1) * 8) / 2, y = Math.floor(q),
          pil = x === -47 || x === -48 || x === -60 || x === -61 || x === -73 || x === -74;
        for (let z = -36; z <= -32; z++) { const b = z === -36 || z === -32; o.poe(x, y, z, b ? M : 'pedra_lisa');
          for (let c = 1; c < 5; c++) o.poe(x, y + c, z, 0); if (q > y && !b) o.poe(x, y + 1, z, 'laje_pedra'); if (b) { o.poe(x, y + 1, z, W(x, y, z));
            o.poe(x, y + 2, z, pil && (x & 1) ? 'poste_luz' : 'laje_branca'); }
        const i = ix(x, z), g = nv[i] < 0 ? 0 : nv[i]; if (pil) for (let c = g + 1; c < y; c++) o.poe(x, c, z, W(x, c, z));
          else { const p = Math.min(Math.abs(x + 47.5), Math.abs(x + 60.5), Math.abs(x + 73.5), Math.abs(x + 84), Math.abs(x + 36)) - .5;
            for (let c = 1; c <= Math.max(1, 4 - Math.floor(p * 1.1)); c++) if (y - c > g) o.poe(x, y - c, z, W(x, y - c, z));
            } } } o.limpa(-60, 0, 0, -60, -1, 0);
    o.limpa(-34, Y2 + 1, -34, -29, Y2 + 2, -34); o.limpa(-35, Y2 + 1, -35, -34, Y2 + 3, -33); o.limpa(-86, 12, -35, -78, 13, -33);
      o.caixa(-86, 11, -35, -78, 11, -33, 'pedra_lisa');
    // --- cais do céu, sobre o fosso leste ---
    o.em(0, 0, 44, 0, () => { for (let x = 85; x <= 107; x++) for (let z = -38; z <= -24; z++) { const w = x < 92 ? 2 : 6;
          if (Math.abs(z + 31) > w) continue; const b = Math.abs(z + 31) === w || x === 107; o.poe(x, 11, z, b ? 'tabua_escura' : 'tabua');
          for (let y = 12; y < 15; y++) o.poe(x, y, z, 0); if (x > 88 && b && !(x > 105 && Math.abs(z + 31) < 3)) o.poe(x, 12, z, 'cerca');
          } for (const x of [94, 105]) for (const z of [-36, -26]) { for (let y = Math.min(-4, o.chao(x, z)); y < 11; y++) o.poe(x, y, z, 'carvalho');
          for (let i = 1; i < 4; i++) { o.poe(x + (x < 100 ? i : -i), 11 - 4 + i, z, 'tabua_escura'); } }
      for (let y = 12; y < 20; y++) o.poe(94, y, -37, 'carvalho'); for (let i = 0; i < 7; i++) o.poe(94 + i, 20, -37, 'tabua_escura');
        o.poe(95, 19, -37, 'tabua_escura'); o.poe(96, 19, -37, 'tabua_escura'); for (let y = 16; y < 20; y++) o.poe(100, y, -37, 'corrente');
        o.poe(100, 15, -37, 'caixote'); o.poe(96, 12, -27, 'caixote'); o.poe(97, 12, -27, 'caixote'); o.poe(96, 13, -27, 'barril');
        poste(o, 105, 12, -36, 3); poste(o, 105, 12, -26, 3); o.marca('doca', 101, 12, -31);
        o.marca('npc', 95, 12, -30, { papel: 'marinheiro', reino: REINO }); o.marca('npc', 94, 12, -33, { papel: 'engenheiro', reino: REINO }); });
    // --- fora dos muros: estrada, moinho, fazendas, estábulo ---
    for (let z = 100; z <= 118; z++) for (let x = -4; x <= 4; x++) { const y = o.chao(x, z);
        if (Math.abs(y) < 14) { o.poe(x, y, z, Math.abs(x) === 4 ? 'capim' : h01(x, 2, z, 8) < .25 ? 'calcamento' : 'caminho');
          for (let q = 1; q < 5; q++) o.poe(x, y + q, z, 0); } } for (const z of [104, 112]) for (const x of [-5, 5]) { const y = o.chao(x, z);
        if (Math.abs(y) < 14) poste(o, x, y + 1, z); }
    const roca = (x0, z0, x1, z1, planta) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { if (oct(x, z) < 101) continue;
          const y = o.chao(x, z); if (y < -5 || y > 16) continue; const b = x === x0 || x === x1 || z === z0 || z === z1, r = (x - x0) % 9 === 4;
          for (let q = 1; q < 9; q++) o.poe(x, y + q, z, 0); if (b) { if (r || (z - z0) % 9 === 4) { o.poe(x, y, z, 'caminho');
              } else o.poe(x, y + 1, z, 'cerca'); } else if (r) o.poe(x, y, z, 'caminho'); else { o.poe(x, y, z, 'terra');
            o.poe(x, y + 1, z, planta === 'mista' ? (z % 4 < 2 ? 'trigo' : FLORES[z & 3]) : planta); } } };
    roca(-117, 92, -98, 117, 'trigo'); roca(-117, 62, -96, 84, 'trigo'); roca(-90, 100, -64, 117, 'trigo'); roca(96, 62, 117, 84, 'mista');
      roca(64, 100, 88, 117, 'trigo');
    const pousa = (x, z, r, w, d, fn) => { const F = FR[r], A = LA[r]; let s = 0, n = 0;
        for (let a = -w; a <= w; a += 2) for (let b = -d; b <= 1; b += 2) { s += o.chao(x + A[0] * a + F[0] * b, z + A[1] * a + F[1] * b); n++;
          } const y = Math.round(s / n); if (y < -5 || y > 18) return; o.em(x, y, z, r, () => { o.limpa(-w - 1, 1, -d - 1, w + 1, 9, 2);
          o.fundacao(-w - 1, -d - 1, w + 1, 2, 0, 'capim', 12); fn(); }); };
    pousa(-88, 82, 0, 7, 7, () => o.em(0, 0, -1, 0, () => moinho(o)));
    pousa(104, 98, 1, 5, 9, () => casa(o, rd, { w: 9, d: 9, n: 2, telha: 'palha', pe: 'reboco', al: 'enxaimel', eixo: 'x', s: 7 }));
      pousa(-100, -88, 3, 5, 9, () => casa(o, rd, { w: 9, d: 9, n: 1, telha: 'palha', pe: 'cantaria', eixo: 'x', s: 12 }));
    pousa(18, 113, 1, 6, 9, () => { o.caixa(-6, 0, -8, 6, 0, 0, 'caminho');
        for (let x = -6; x <= 6; x++) for (let y = 1; y < 5; y++) { o.poe(x, y, -8, 'tabua');
          if (Math.abs(x) === 6) for (let z = -8; z <= 0; z++) o.poe(x, y, z, y < 3 ? 'tabua' : z % 3 ? 0 : 'carvalho');
          } for (const x of [-2, 2]) { for (let z = -7; z <= -2; z++) o.poe(x, 1, z, 'cerca'); for (let y = 1; y < 5; y++) o.poe(x, y, 0, 'carvalho');
          } o.telhado(-6, -8, 6, 0, 4, 'azul', 'x', 1, 'tabua'); for (const x of [-4, 0, 4]) { o.poe(x, 1, -7, 'feno');
          o.poe(x + 1, 1, -7, x ? 'barril' : 'feno'); } o.caixa(-6, 5, -4, 6, 5, -4, 'tabua_escura'); o.poe(0, 4, -4, 'poste_luz');
        o.marca('veiculo', 4, 1, -3, { quem: 'grifo' }); o.marca('npc', 0, 1, 2, { papel: 'aldeao', reino: REINO }); });
    // --- gente, guardas e tesouros ---
    const gente = (p, x, y, z) => { const [X, Z] = vaga(o, x, y, z); o.marca('npc', X, y, Z, { papel: p, reino: REINO }); }; gente('crianca', 4, Y1 + 1, 47);
      gente('crianca', -5, Y1 + 1, 46); gente('aldeao', 9, Y1 + 1, 33); gente('aldeao', -9, Y1 + 1, 32); gente('nobre', 23, Y1 + 1, 20);
      gente('aldeao', 2, 1, 72); gente('sabio', 25, Y1 + 1, 16); gente('aldeao', -3, 1, 79);
    const guarda = (x, y, z, rota) => { const [X, Z] = vaga(o, x, y, z), r = rota && rota.filter(([a, b]) => cabeGente(o, X + a, y, Z + b));
        o.marca('soldado', X, y, Z, r && r.length > 1 ? { reino: REINO, posto: 'ronda', rota: r } : { reino: REINO, posto: 'parado' }); };
    for (const s of [-1, 1]) { guarda(3 * s, 1, 94); guarda(5 * s, 1, 77); guarda(78 * s, 1, -10); guarda(94 * s, 1, -12); guarda(9 * s, Y2 + 1, 10);
        guarda(3 * s, 1, -78); } guarda(0, 1, 70, [[0, 0], [3, 0], [3, 12], [-3, 12], [-3, 0]]);
      guarda(-7, Y1 + 1, 33, [[0, 0], [14, 0], [16, 8], [14, 16], [0, 16], [-2, 8]]); guarda(80, 1, 8, [[0, 0], [0, 18], [0, -14]]);
      guarda(-80, 1, 8, [[0, 0], [0, 18], [0, -14]]); guarda(41, Y1 + 1, -30, [[0, 0], [0, 10], [0, -6]]); guarda(-20, 12, 86, [[0, 0], [-6, 0], [2, 0]]);
      guarda(20, 12, 86, [[0, 0], [6, 0], [-2, 0]]); guarda(86, 12, 6, [[0, 0], [0, 14]]);
    const bau = (x, y, z, s) => { o.poe(x, y, z, 'bau'); o.marca('bau', x, y, z, { saque: s }); }; bau(-24, 1, 90, 'comum'); bau(103, 12, 17, 'comum');
      bau(0, Y1 + 1, -66, 'raro'); o.marca('segredo', 0, Y1 + 1, -65); bau(-86, 12, -39, 'raro');
    ajeita(o);
  } };
})();
