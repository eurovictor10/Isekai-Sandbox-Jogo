// Isekai Sandbox — Safira, o oásis capital de Miragem: palácio de cúpulas azuis, espelho d'água, bazar coberto de panos, banhos e biblioteca.
'use strict';
(() => {
  const K = Reg.cidade, RE = 'miragem';
  const AR = { base: 'arenito_liso', rodape: 'arenito_entalhado', parede: 'arenito_liso', parede2: 'arenito_liso', quina: 'arenito_liso',
    viga: 'arenito_entalhado', piso: 'tabua_clara', chao: 'arenito_liso', janela: 'janela', parapeito: 'arenito_liso', pinaculo: 'arenito_entalhado',
    luzPorta: 'tocha', movel: 'tabua_clara', telha: 'azul' };
  const RB = { ...AR, parede: 'reboco', parede2: 'reboco', viga: 'azulejo_safira', toldo: 'pano_vermelho' }, AZ = {
    ...AR, parede2: 'reboco', toldo: 'pano_azul', viga: 'friso_dourado' }, CR = { ...AR, parede: 'reboco', toldo: 'pano_dourado' };
  const PANOS = ['pano_vermelho', 'pano_dourado', 'pano_azul', 'pano_branco', 'pano_roxo', 'pano_verde'];

  // cúpula em gota, com gomos e nervuras de ouro; devolve a altura do topo. oca por dentro, com estrelas acesas
  function cupula(o, x, y, z, r, c = {}) {
    const H = Math.round(r * (c.alta || 1.45)), A = c.a || 'azulejo_safira', B = c.b || 'telha_azul', N = c.gomos || (r > 8 ? 16 : 8); for (let i = 0; i <= H;
      i++) { const k = i / H, R = r * (1 + .16 * Math.sin(Math.min(1, k * 2.6) * Math.PI)) * (1 - k ** 2.3) ** .62 + (i === H ? .3 : 0),
      R2 = r * (1 - ((i + 1) / H) ** 2.3) ** .62, fino = Math.max(1.35, R - R2 + 1.1);
      K.disco(o, x, y + i, z, R, (a, b, q, d) => { if (d < R - fino) return null;
        const g = (Math.atan2(q, a) / Math.PI + 1) * N / 2, nerv = Math.abs(g - Math.round(g)) * 2 * Math.PI * Math.max(d, 1) / N < (r > 8 ? .62 : .5);
        return r < 6 ? (i === 0 ? 'friso_dourado' : Math.floor(g) & 1 ? A : B) : nerv && k < .93 ? 'friso_dourado' : Math.floor(g) & 1 ? A : B; });
        if (r > 6 && R > fino + 1.5 && i % 3 === 1) for (let a = 0; a < 5; a++) { const g = a * 1.257 + i, q = R - fino + .4;
        o.poe(x + Math.cos(g) * q, y + i, z + Math.sin(g) * q, 'luz_cristal'); } }
    K.disco(o, x, y - 1, z, r + .9, 'friso_dourado', r - 1); const n = r > 8 ? 6 : r > 4 ? 4 : 2; o.caixa(x, y + H, z, x, y + H + n, z, 'friso_dourado');
      if (r > 4) { K.disco(o, x, y + H + 2, z, 1.2, 'bloco_ouro'); o.poe(x, y + H + n - 1, z, 'bloco_ouro'); }
      o.poe(x, y + H + n + 1, z, r > 4 ? 'cristal_azul' : 'friso_dourado'); return y + H + n + 1; }

  // vão em ponta (dois arcos cruzados): meia-largura em função da altura acima do arranque
  const ogiva = (r, j) => j < 0 ? r : Math.sqrt(Math.max(0, 4 * r * r - j * j)) - r;
  // portal monumental (iwan) de frente para -z: moldura de ouro, campo de azulejo e arco em ponta. Atravessa de z0 a z1
  function portal(o, W, H, r, h, z0, z1, vao = 0) {
    const topo = h + Math.ceil(r * 1.732); for (let y = 0; y <= H; y++) for (let x = -W; x <= W;
      x++) { const A = Math.abs(x), m = ogiva(r, y - h - 1), dentro = y > 0 && y - h - 1 < r * 1.732 && A <= m, orla = !dentro && y - h - 1 < r * 1.732 + 2 &&
      A <= ogiva(r + 1.6, y - h - 1);
      for (let z = z0; z <= z1; z++) { const face = z === z0 || z === z1; let b; if (dentro) b = vao; else if (!face) b = 'arenito_liso';
        else if (A === W || y === H || y === 0) b = y === 0 ? 'arenito_entalhado' : 'friso_dourado'; else if (orla) b = 'friso_dourado';
        else if (A === W - 1 || y === H - 1) b = 'arenito_entalhado'; else if (A === W - 2 || y === H - 2 || y === topo + 3) b = 'marmore_polido';
        else b = (A + y) % 4 === 0 && (A - y) % 4 === 0 ? 'friso_dourado' : (A + y) % 6 === 3 && y < topo + 3 ? 'marmore_polido' : 'azulejo_safira';
        o.poe(x, y, z, b); } }
    for (let x = -W; x <= W; x += 2) for (const z of [z0, z1]) { o.poe(x, H + 1, z, 'arenito_entalhado');
      if (x % 4 === 0) o.poe(x, H + 2, z, 'friso_dourado'); }
  }

  // minarete com varandas, lanterna e escada de mão por dentro
  function minarete(o, x, z, h, r = 3, y0 = 0, sobe = false) {
    for (let y = y0; y <= h; y++) { const k = (y - y0) / (h - y0), varanda = y === h || y === y0 + Math.round((h - y0) * .5),
      R = varanda ? r + 1.6 : y < y0 + 4 ? r + .7 : r - (k > .5 ? .5 : 0);
      K.disco(o, x, y, z, R, (a, b, c, d) => d < (varanda ? 0 : R - 1.35) ? (sobe ? 0 : d < R - 2.3 ? null : 'arenito_liso') : varanda ?
      (d > R - 1 ? 'friso_dourado' : 'arenito_entalhado') : (y % 12 === 5 || y % 12 === 6) ? 'azulejo_safira' : y % 12 === 7 ||
      y % 12 === 4 ? 'friso_dourado' : ((Math.round(Math.atan2(c, a) * 2.6) + y) % 5 === 0 && k > .12) ? 'arenito_entalhado' : 'arenito_liso');
      if (varanda) K.disco(o, x, y + 1, z, R, 'grade_ferro', R - .95); }
    for (const [a, c] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) o.caixa(x + a, h + 1, z + c, x + a, h + 4, z + c, 'coluna');
      K.disco(o, x, h + 5, z, r + .3, 'arenito_entalhado'); o.poe(x, h + 4, z, 'poste_luz'); cupula(o, x, h + 6, z, r - .1, { alta: 1.7, gomos: 8 });
    if (sobe) { o.limpa(x, y0 + 1, z + r - 1, x, y0 + 2, z + r + 1); for (let y = y0 + 1; y <= h;
      y++) o.poe(x, y, z - r + 1, y > h - 1 ? 'arenito_liso' : 'arenito_liso'); K.mao(o, x, y0 + 1, h + 1, z - r + 2 > z ? z : z - r + 2);
      o.poe(x, h + 1, z - r + 1, 'arenito_entalhado'); for (let y = y0 + 6; y < h; y += 8) o.poe(x + 1, y, z + 1, 'lanterna_papel'); }
  }

  // palmeira de tronco curvo e copa em leque
  function palmeira(o, x, y, z, h, rng) {
    const g = rng() * 6.283, L = .4 + rng() * 1.6; let X = x, Z = z; for (let i = 0; i <= h; i++) { const k = (i / h) ** 2 * L;
      X = Math.round(x + Math.cos(g) * k); Z = Math.round(z + Math.sin(g) * k); o.poe(X, y + i, Z, 'palmeira');
      if (i && o.pega(X, y + i - 1, Z) <= 0) o.poe(X, y + i - 1, Z, 'palmeira'); }
    const T = y + h + 1; o.poe(X, T, Z, 'folha_palmeira'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + g, n = i & 1 ? 4 : 5;
      for (let q = 1; q <= n; q++) o.poe(X + Math.cos(a) * q, T + (q < 3 ? 0 : q < 5 ? -1 : -2) + (q === 1 && i & 1 ? 1 : 0), Z + Math.sin(a) * q,
      'folha_palmeira'); }
  }
  // canteiro com flores e arbustos aparados
  function canteiro(o, x0, z0, x1, z1, rng, arv = 0) {
    const f = K.mix(rng, 'flor_vermelha', 3, 'flor_azul', 2, 'flor_branca', 2, 'lavanda', 3, 'flor_amarela', 2, 'relva_alta', 4);
    o.caixa(x0, 0, z0, x1, 0, z1, 'capim'); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1;
    x++) { const b = x === x0 || x === x1 || z === z0 || z === z1; if (b && (x + z) % 3) o.poe(x, 1, z, 'folha'); else if (rng() < .7) o.poe(x, 1, z, f()); }
    if (arv) { const x = x0 + x1 >> 1, z = z0 + z1 >> 1; if (arv === 2) palmeira(o, x, 1, z, 8 + (rng() * 3 | 0), rng);
    else K.arvore(o, x, 1, z, 4, 2.8, 'folha', 'carvalho', rng); } }
  // fonte de duas taças
  function fonte(o, x, y, z, r) { K.disco(o, x, y - 1, z, r + 1, 'marmore_polido'); K.disco(o, x, y, z, r + 1, 'arenito_entalhado', r);
    K.disco(o, x, y, z, r - .1, 'agua'); K.disco(o, x, y - 1, z, r - .1, (a, b, c, d) => d > r - 1.6 ? 'azulejo_safira' : 'luz_cristal');
    o.caixa(x, y, z, x, y + 2, z, 'coluna'); K.disco(o, x, y + 2, z, 1.5, (a, b, c, d) => d > .9 ? 'laje_branca' : 'marmore_polido');
    o.poe(x, y + 3, z, 'agua'); o.marca('luz_fx', x, y + 3, z, { tipo: 'fonte' }); }

  function palacio(o, ctx) {
    const { rng } = ctx, T = 3;                                             // T = altura do terraço (pé 4)
    // plataforma e pátio da frente
    o.caixa(-34, 0, -72, 34, T, -12, (x, y, z) => { if (Math.hypot(x, z) > 77) return null; const b = Math.abs(x) === 34 || z === -12;
      return y === T ? (b ? 'friso_dourado' : z > -31 && (Math.abs(x) + Math.abs(z + 21)) % 8 === 0 ? 'azulejo_safira' : (x + z) & 1 ? 'marmore_polido' :
      'arenito_liso') : b ? (y === 1 ? 'azulejo_safira' : 'arenito_entalhado') : null; });
    K.degraus(o, 0, 1, -9, 3, 17, 3, 'branca', 'arenito_liso', 0); o.caixa(-8, T, -12, 8, T, -12, 'marmore_polido');
      for (const s of [-1, 1]) { o.caixa(s * 9, 0, -12, s * 10, T + 1, -9, 'arenito_entalhado'); o.poe(s * 9, T + 2, -9, 'braseiro');
      o.marca('luz_fx', s * 9, T + 3, -9, { tipo: 'fogueira' }); K.guardiao(o, s * 13, T + 1, -14, 2, 'arenito_entalhado', 'friso_dourado', 'bloco_ouro'); }
    // arcadas laterais do pátio
    for (const s of [-1, 1]) { for (let z = -30; z <= -13; z++) for (let q = 24; q <= 32; q++) { const X = s * q, col = (z + 30) % 4 === 0;
      o.limpa(X, T + 1, z, X, T + 6, z); if (q === 24 && col) { o.caixa(X, T + 1, z, X, T + 4, z, 'coluna'); }
      if (q === 32) o.caixa(X, T + 1, z, X, T + 6, z, z % 4 === 2 ? 'azulejo_safira' : 'arenito_liso');
      if (q === 24 && !col) o.poe(X, T + 5, z, 'arenito_entalhado'); if (q === 24 && col) o.poe(X, T + 5, z, 'friso_dourado');
      o.poe(X, T + 6, z, q === 24 ? 'friso_dourado' : 'arenito_liso'); if (q === 24 && z % 2 === 0) o.poe(X, T + 7, z, 'arenito_entalhado');
      if (q === 28 && col) o.poe(X, T + 5, z, 'lanterna_papel'); } K.banco(o, s * 30, T + 1, -20, s > 0 ? 0 : 1, 5); }
    fonte(o, 0, T + 1, -21, 4); for (const s of [-1, 1]) for (const z of [-28, -18]) { const x0 = s > 0 ? 9 : -16;
      o.em(0, T, 0, 0, () => canteiro(o, x0, z, x0 + 7, z + 5, rng, 1)); }
    // corpo principal
    const Z0 = -68, Z1 = -31, P = T + 13; o.oca(-24, T, Z0, 24, P, Z1, (x, y, z) => y === P || y === P - 4 ? 'friso_dourado' : y === P - 1 ||
      y === P - 3 ? 'arenito_entalhado' : y === P - 2 ? 'azulejo_safira' : y < T + 3 ? 'arenito_entalhado' : (Math.abs(x) === 24 ? z % 6 === 0 :
      x % 6 === 0) ? 'arenito_entalhado' : 'arenito_liso', (x, y, z) => (x % 6 === 0 || (z + 48) % 6 === 0) ? 'azulejo_safira' : (x + z) & 1 ?
      'marmore_polido' : 'arenito_liso', 'arenito_liso');
    for (let x = -24; x <= 24; x += 2) for (const z of [Z0, Z1]) o.poe(x, P + 1, z, 'arenito_entalhado'); for (let z = Z0; z <= Z1;
      z += 2) for (const x of [-24, 24]) o.poe(x, P + 1, z, 'arenito_entalhado');
    for (const s of [-1, 1]) for (const q of [13, 19]) { for (let y = T + 4; y < T + 9; y++) for (let a = -1; a <= 1;
      a++) if (y < T + 8 || !a) for (const z of [Z0, Z1]) o.poe(s * q + a, y, z, a ? 'vitral' : 'janela'); }
      for (const s of [-24, 24]) for (const z of [-63, -57, -45, -39]) for (let y = T + 4; y < T + 9; y++) for (let a = -1; a <= 1;
      a++) if (y < T + 8 || !a) o.poe(s, y, z + a, a ? 'vitral' : 'janela');
    // portal do palácio
    o.em(0, T, Z1, 2, () => portal(o, 9, 21, 3, 6, -2, 1)); for (const s of [-1, 1]) minarete(o, s * 11, Z1 + 1, 26, 2.4, T);
    // salão do trono: tambor octogonal e a grande cúpula
    const C = [0, -50], R = 14; for (let y = T + 1; y <= P + 12;
      y++) K.disco(o, C[0], y, C[1], R + .4, (a, b, c, d) => { const g = Math.atan2(c, a) / Math.PI * 8 + .5, col = Math.abs(g - Math.round(g)) < .16;
      return d > R - .9 ? (y > P ? (y === P + 12 || y === P + 9 || y === P + 1 ? 'friso_dourado' : col ? 'arenito_entalhado' : y > P + 2 &&
      y < P + 9 ? 'vitral' : 'azulejo_safira') : col || y < T + 2 ? 'arenito_entalhado' : y > T + 8 ? ((a + c + y) & 3 ? 'azulejo_safira' : 'friso_dourado') :
      0) : 0; }); for (let i = 0; i < 16; i++) { const g = (i + .5) / 16 * 6.283;
      o.poe(C[0] + Math.cos(g) * (R - 1.6), T + 5, C[1] + Math.sin(g) * (R - 1.6), 'poste_luz'); }
    cupula(o, C[0], P + 13, C[1], R + 1, { alta: 1.55 }); for (const x of [-18, 18]) for (const z of [-37, -62]) { for (let y = P + 1; y < P + 4;
      y++) K.disco(o, x, y, z, 5, y === P + 3 ? 'friso_dourado' : 'arenito_liso', 3.8); cupula(o, x, P + 4, z, 4.8); }
    K.disco(o, C[0], T, C[1], R - 1, (a, y, c, d) => { const g = Math.atan2(c, a) / Math.PI * 4, e = Math.abs(g - Math.round(g));
      return d < 2.4 ? 'bloco_ouro' : Math.abs(d - 11.5) < .6 || Math.abs(d - 4) < .5 ? 'friso_dourado' : d < 11 && e * d < 1.3 ? 'azulejo_safira' : d < 11 &&
      e * d < 2.3 ? 'marmore_polido' : d < 11 ? 'pano_azul' : 'marmore_polido'; });
    // canal de água em volta do salão, lustre e tronos
    K.disco(o, C[0], T, C[1], 8.6, 'agua', 7.5); K.disco(o, C[0], T - 1, C[1], 8.6, 'cristal_azul', 7.5);
      for (const [a, c] of [[0, 8], [8, 0], [-8, 0], [0, -8]]) o.caixa(a - (a ? 0 : 1), T, C[1] + c - (c ? 0 : 1), a + (a ? 0 : 1), T, C[1] + c + (c ? 0 : 1),
      'marmore_polido'); for (let z = Z1 - 1; z > C[1] + 1; z--) for (let x = -1; x <= 1; x++) o.poe(x, T, z, x ? 'friso_dourado' : 'pano_vermelho');
      for (let z = Z1 - 1; z > -44; z--) o.poe(0, T + 1, z, 'tapete');
    o.caixa(0, T + 13, C[1], 0, P + 32, C[1], 'corrente');
      for (const [r, y] of [[4, T + 12], [2.4, T + 14]]) K.disco(o, 0, y, C[1], r, (a, b, c, d) => Math.round(Math.atan2(c, a) * 3) & 1 ? 'poste_luz' :
      'friso_dourado', r - 1); K.disco(o, 0, T + 12, C[1], 3, (a, b, c) => !a || !c ? 'friso_dourado' : null);
    { const z = -61; o.caixa(-4, T + 1, z, 4, T + 1, z + 3, 'arenito_entalhado'); o.caixa(-3, T + 2, z, 3, T + 2, z + 1, 'marmore_polido');
      K.degraus(o, 0, T + 1, z + 4, 3, 7, 1, 'branca', null); K.degraus(o, 0, T + 2, z + 2, 3, 5, 1, 'branca', null); o.poe(0, T + 3, z + 1, 'pano_roxo');
      o.poe(-1, T + 3, z + 1, 'friso_dourado'); o.poe(1, T + 3, z + 1, 'friso_dourado'); o.caixa(-1, T + 3, z, 1, T + 6, z, 'pano_roxo');
      o.poe(0, T + 7, z, 'friso_dourado'); for (let i = 0; i <= 8; i++) { const g = i / 8 * Math.PI;
      o.poe(Math.cos(g) * 3.6, T + 4 + Math.sin(g) * 4.4, z, 'friso_dourado');
      o.poe(Math.cos(g) * 4.6, T + 4 + Math.sin(g) * 5.4, z, i & 1 ? 'cristal_azul' : 'friso_dourado'); }
      for (const s of [-1, 1]) { o.caixa(s * 4, T + 2, z, s * 4, T + 4, z, 'friso_dourado'); o.poe(s * 4, T + 5, z, 'lampiao');
      o.poe(s * 3, T + 2, z + 3, 'pano_vermelho'); } K.npc(o, 'sultana_zahira', 0, T + 3, z + 2, RE, true); }
    for (const s of [-1, 1]) { K.soldado(o, s * 5, T + 1, -57, RE); K.soldado(o, s * 4, T + 1, Z1 + 4, RE);
      for (const [a, z] of [[9, -43], [9, -57]]) { o.poe(s * a, T + 1, z, 'braseiro'); } K.npc(o, s > 0 ? 'nobre' : 'sabio', s * 5, T + 1, -47, RE); }
    // alas internas: aposentos (leste) e tesouro com passagem (oeste)
    for (const s of [-1, 1]) { for (let y = T + 1; y < P; y++) for (let z = Z0 + 1; z < Z1;
      z++) if (o.pega(s * 16, y, z) === 0 && Math.hypot(16, z - C[1]) > R) o.poe(s * 16, y, z, y < T + 3 ? 'arenito_entalhado' : 'arenito_liso');
      o.limpa(s * 14, T + 1, -50, s * 16, T + 3, -50); o.poe(s * 16, T + 4, -50, 'friso_dourado'); for (let z = -64; z < -34;
      z += 7) { o.poe(s * 20, P - 1, z, 'corrente'); o.poe(s * 20, P - 2, z, 'lanterna_papel'); } for (let x = 17; x < 24;
      x++) if (Math.abs(x - 20) > 1) o.caixa(s * x, T + 1, -50 + 5, s * x, T + 4, -50 + 5, 'arenito_liso'); }
    { const y = T + 1; for (const [x, z] of [[19, -66], [21, -66]]) K.cama(o, x, y, z); o.caixa(18, y, -67, 22, y + 3, -67, 'pano_roxo');
      o.caixa(18, y + 3, -66, 22, y + 3, -65, 'pano_roxo'); K.fogo(o, 23, y, -60); K.disco(o, 20, y, -60, 2.5, 'tapete');
      o.caixa(23, y, -57, 23, y + 2, -54, 'estante'); K.mesa(o, 20, y, -56, 1, 'tabua_clara'); K.bau(o, 17, y, -66, 'raro');
      K.disco(o, 20, T, -38, 3, 'agua'); K.disco(o, 20, T - 1, -38, 3, 'cristal_azul'); o.marca('luz_fx', 20, y, -38, { tipo: 'vapor' });
      o.poe(23, y, -33, 'vaso'); o.poe(17, y, -33, 'vaso'); K.npc(o, 'nobre', 18, y, -42, RE); }
    { const y = T + 1; for (const [x, z, b] of [[-23, -66, 'bloco_ouro'], [-22, -66, 'caixote'], [-23, -65, 'vaso'], [-23, -61, 'barril'],
      [-17, -66, 'bloco_ouro'], [-23, -57, 'bloco_ouro'], [-23, -56, 'vaso']]) o.poe(x, y, z, b); o.poe(-23, y + 1, -66, 'bloco_ouro');
      K.bau(o, -20, y, -66, 'raro'); K.bau(o, -22, y, -62, 'comum'); K.soldado(o, -18, y, -52, RE);
      for (const z of [-42, -40, -38, -36]) o.caixa(-23, y, z, -23, y + 3, z, 'estante'); o.poe(-20, y, -38, 'mesa_runas');
      K.npc(o, 'sabio', -20, y, -36, RE); o.poe(-17, y, -33, 'vaso');
      // descida escondida atrás do tesouro → câmara da areia e o selo
      o.caixa(-23, y, -55, -18, y + 4, -55, 'arenito_liso'); K.caracol(o, -21, -58, -13, y, 1, 'pedra', 'arenito_liso', 'azulejo_safira', 2);
        o.poe(-22, y, -61, 'vaso'); o.limpa(-18, y, -55, -18, y + 1, -55); }
    { const Y = -14, z = -50; for (let q = 0; q <= 10;
      q++) K.disco(o, 0, Y + q, z, 13, (a, b, c, d) => { const g = Math.atan2(c, a) / Math.PI * 6, col = Math.abs(g - Math.round(g)) * d < .9;
      return d > 11.6 ? (q === 5 ? 'friso_dourado' : q === 6 || q === 4 ? 'azulejo_safira' : 'arenito_entalhado') : q === 0 ? (d < 3 ? 'bloco_ouro' :
      Math.abs(d - 6) < .6 ? 'friso_dourado' : (hash3(a, 1, c, 3) & 3) ? 'areia' : 'arenito_liso') : q === 10 ? 'arenito_liso' : col && d > 8.4 &&
      d < 9.6 ? 'coluna' : 0; }); K.disco(o, 0, Y + 1, z, 2, 'marmore_polido'); o.poe(0, Y + 2, z, 'selo'); o.marca('selo', 0, Y + 2, z, { reino: RE });
      o.poe(0, Y + 1, z + 2, 'escada_branca_3'); o.marca('luz_fx', 0, Y + 3, z, { tipo: 'magia' }); for (let i = 0; i < 6; i++) { const g = i * 1.047 + .26;
      K.fogo(o, Math.round(Math.cos(g) * 7), Y + 1, Math.round(z + Math.sin(g) * 7)); } o.limpa(-19, Y + 1, -58, -10, Y + 3, -57); for (let x = -19; x <= -10;
      x++) { o.caixa(x, Y, -58, x, Y, -57, 'arenito_liso'); if (x < -12) { o.caixa(x, Y + 4, -58, x, Y + 4, -57, 'arenito_entalhado');
      for (const q of [-59, -56]) o.caixa(x, Y, q, x, Y + 3, q, x % 3 ? 'arenito_liso' : 'azulejo_safira'); } } o.poe(-15, Y + 3, -58, 'lanterna_papel');
      K.soldado(o, 3, Y + 1, z + 7, RE); K.bau(o, 0, Y + 1, z - 10, 'epico', true); }
  }

  // Oásis: lago turquesa, praia, palmeiras, pavilhão de cúpula numa ilhota e uma faluca atracada
  function oasis(o, ctx) {
    const { rng } = ctx, X = 46, Z = 10; for (let z = -26; z <= 26; z++) for (let x = -30; x <= 28;
      x++) { const g = Math.atan2(z, x), R = 1 + .1 * Math.sin(g * 3 + 1) + .06 * Math.sin(g * 5), d = Math.hypot(x / 25, z / 20) / R;
      if (d > 1.24 || Math.hypot(X + x, Z + z) > 77) continue; if (d > 1) { o.poe(X + x, 0, Z + z, d < 1.12 || rng() < .5 ? 'areia' : 'capim');
      if (d < 1.1 && rng() < .16) o.poe(X + x, 1, Z + z, 'junco');
      else if (d > 1.12 && rng() < .3 && o.pega(X + x, 0, Z + z) === ID.capim) o.poe(X + x, 1, Z + z, rng() < .6 ? 'relva_alta' : 'flor_vermelha'); continue;
      } const f = -1 - Math.round((1 - d) * 4.5); o.poe(X + x, f - 1, Z + z, 'arenito_c'); o.poe(X + x, f, Z + z, rng() < .05 ? 'cristal_azul' : 'areia');
      for (let y = f + 1; y <= 0; y++) o.poe(X + x, y, Z + z, 'agua'); if (d > .8 && rng() < .08) o.poe(X + x, 1, Z + z, 'ninfeia'); }
    // ilhota com pavilhão e ponte
    K.disco(o, X, 0, Z, 6, (a, b, c, d) => d > 5 ? 'arenito_entalhado' : (a + c) & 1 ? 'marmore_polido' : 'azulejo_safira'); for (let y = -5; y < 0;
      y++) K.disco(o, X, y, Z, 6 - y * .2, 'arenito_c');
      for (let i = 0; i < 8; i++) { const g = i * .785 + .39, a = Math.round(X + Math.cos(g) * 4.6), c = Math.round(Z + Math.sin(g) * 4.6);
      o.caixa(a, 1, c, a, 5, c, 'coluna'); } K.disco(o, X, 6, Z, 5.8, (a, b, c, d) => d > 4.8 ? 'friso_dourado' : null, 3.4); cupula(o, X, 7, Z, 5, {});
      o.poe(X, 1, Z, 'mesa_runas'); o.poe(X, 6, Z, 'lanterna_papel'); o.caixa(X, 7, Z, X, 13, Z, 'corrente'); K.npc(o, 'sabio', X + 1, 1, Z + 2, RE);
    for (let x = X - 26; x <= X - 6; x++) { const h = Math.round(2.2 * Math.sin((x - X + 26) / 20 * Math.PI)); for (let c = -1; c <= 1;
      c++) { o.poe(x, h, Z + c, c ? 'arenito_entalhado' : 'arenito_liso'); const s = Math.round(2.2 * Math.sin((x + 1 - X + 26) / 20 * Math.PI));
      if (s > h) o.poe(x, h + 1, Z + c, 'escada_pedra_0');
      if (Math.round(2.2 * Math.sin((x - 1 - X + 26) / 20 * Math.PI)) > h) o.poe(x, h + 1, Z + c, 'escada_pedra_1'); }
      if ((x & 1) === 0) for (const c of [-2, 2]) { o.poe(x, h, Z + c, 'arenito_entalhado'); o.poe(x, h + 1, Z + c, x % 6 ? 'arenito_entalhado' : 'lampiao');
      } }
    // faluca de vela branca
    { const x = X + 6, z = Z + 11; for (let i = -5; i <= 5; i++) { const w = Math.abs(i) > 4 ? 0 : Math.abs(i) > 2 ? 1 : 2; for (let a = -w; a <= w;
      a++) { o.poe(x + i, 0, z + a, 'tabua_escura'); o.poe(x + i, 1, z + a, Math.abs(a) === w ? 'tabua' : 0); } } o.poe(x - 6, 2, z, 'tabua');
      o.poe(x + 6, 2, z, 'tabua'); o.caixa(x, 1, z, x, 12, z, 'cerca'); for (let y = 0; y < 9; y++) for (let i = 0; i <= Math.round((9 - y) * .75);
      i++) o.poe(x + 1 + i, 3 + y, z, y === 0 || i === 0 ? 'pano_dourado' : 'pano_branco'); K.npc(o, 'marinheiro', X - 20, 1, Z + 14, RE);
      K.bau(o, x - 3, 1, z, 'comum'); }
    for (let i = 0; i < 26; i++) { const g = i / 26 * 6.283 + rng() * .15, R = 1 + .1 * Math.sin(g * 3 + 1) + .06 * Math.sin(g * 5), k = 1.09 + rng() * .1,
      x = Math.round(X + Math.cos(g) * 25 * R * k), z = Math.round(Z + Math.sin(g) * 20 * R * k);
      if (Math.hypot(x, z) < 74 && Math.abs(z - Z) > 3 && x > 13) palmeira(o, x, 1, z, 6 + rng() * 6 | 0, rng); }
    K.bau(o, X + 9, -3, Z - 6, 'raro', true);
  }

  // Bazar: quarteirões de lojinhas em ruas de três blocos cobertas por panos, com frestas de sol
  function bazar(o, ctx) {
    const { rng } = ctx, X0 = -70, X1 = -17, ruas = [2, 14, 26, 38], tipos = ['tecidos', 'especiarias', 'joias', 'cerâmica', 'tapetes', 'frutas', 'armas',
      'pocoes'];
    for (let z = -3; z <= 43; z++) for (let x = X0; x <= X1;
      x++) if (Math.hypot(x, z) < 76) o.poe(x, 0, z, (x + z) % 6 === 0 || (x - z) % 6 === 0 ? 'arenito_entalhado' : 'arenito_liso'); let n = 0;
    const loja = (x, z, rot, p, tipo) => { if (Math.hypot(Math.abs(x) + 3, Math.max(Math.abs(z - 4), Math.abs(z + 4))) > 75) return;
      const C = PANOS[p % 6], par = p % 3 ? 'arenito_liso' : 'reboco', alto = 4 + (p * 5 % 3) * 2;
      o.em(x, 0, z, rot, () => { o.oca(-3, 0, 0, 2, alto, 4, (a, b, c) => b === alto ? 'arenito_entalhado' : b === 4 &&
      c === 0 ? (p & 1 ? 'azulejo_safira' : 'friso_dourado') : par, 'arenito_liso', 'arenito_liso'); o.limpa(-2, 1, 0, 1, 3, 0);
      for (const a of [-3, 2]) o.poe(a, alto + 1, 0, 'arenito_entalhado'); if (p % 3 !== 1) for (let a = -2; a <= 1;
      a++) o.poe(a, 4, -1, a & 1 ? C : p & 1 ? 'pano_branco' : PANOS[(p + 3) % 6]); if (alto > 5) { o.poe(-1, 5, 0, 'janela'); o.poe(1, 5, 0, 'janela');
      o.caixa(-2, 4, 1, 1, 4, 3, 'arenito_liso'); }
        const t = tipos[(p * 5 + (z >> 2) + 80) % 8]; o.poe(-2, 1, 1, 'tabua_clara'); o.poe(0, 1, 1, 'tabua_clara'); o.poe(1, 1, 1, 'tabua_clara');
          o.limpa(-1, 1, 1, -1, 2, 1); o.poe(1, 2, 1, 'lampiao');
          const m = { tecidos: [C, PANOS[(p + 2) % 6], PANOS[(p + 4) % 6]], especiarias: ['barril', 'vaso', 'vaso'], joias: ['bloco_ouro', 'cristal_roxo',
          'vaso'], 'cerâmica': ['vaso', 'vaso', 'vaso'], tapetes: ['pano_vermelho', 'pano_roxo', 'tapete'], frutas: ['caixote', 'feno', 'lanterna_abobora'],
          armas: ['bigorna', 'caixote', 'ferro_placa'], pocoes: ['caldeirao', 'estante', 'vaso'] }[t]; o.poe(-2, 1, 3, m[0]); o.poe(1, 1, 3, m[1]);
          o.poe(0, 1, 3, m[2]); o.poe(-2, 2, 3, m[1]); o.poe(1, 2, 3, 'estante'); o.poe(0, 2, 1, m[2] === 'tapete' ? C : 'vaso');
          if (p % 4 === 2) K.npc(o, t === 'armas' ? 'ferreiro' : t === 'pocoes' ? 'alquimista' : 'mercador', -1, 1, 2, RE);
          if (p % 4 === 2) o.marca('loja', 0, 1, 2, { tipo: t === 'armas' ? 'armas' : t === 'pocoes' ? 'alquimia' : t === 'joias' ? 'joias' : 'geral' });
        if (p % 2) { o.poe(-1, 1, -1, 'tapete'); o.poe(0, 1, -1, 'tapete');
          } else o.poe(p % 3 ? -3 : 2, 1, -1, ['vaso', 'barril', 'caixote', 'feno'][(p >> 1) % 4]);
        // terraços com sombra, cupulinhas e vasos
        const q = p % 5; if (q === 1) { cupula(o, 0, alto + 1, 2, 2, { alta: 1.5 });
          } else if (q === 2) { for (const a of [-2, 1]) o.caixa(a, alto + 1, 1, a, alto + 2, 1, 'cerca'), o.caixa(a, alto + 1, 3, a, alto + 2, 3, 'cerca');
          o.caixa(-2, alto + 3, 1, 1, alto + 3, 3, C); o.poe(0, alto + 1, 2, 'tabua_clara'); } else if (q === 3) { o.poe(-1, alto + 1, 2, 'vaso');
          o.poe(1, alto + 1, 3, 'barril'); o.poe(-2, alto + 1, 3, 'caixote'); } }); };
    ruas.forEach((z, i) => { for (let x = X0 + 6; x < X1; x += 6) { if (Math.abs(x + 44) < 4) continue; loja(x, z - 2, 2, n++, 0);
      if (i < 3) loja(x, z + 2, 0, n++ * 3 + 1, 0); }
      // panos: seguram nas duas fachadas e cedem no meio
      for (let x = X0; x <= X1; x++) { if (Math.hypot(x, z) > 72) continue; const p = Math.floor((x - X0) / 3), f = (x - X0) % 3;
        if (p % 5 === 4 && f) continue; const c = PANOS[(p * 2 + i) % 6]; o.poe(x, 5, z, c); o.poe(x, 6, z - 1, c); o.poe(x, 6, z + 1, c);
        if (p % 2 === 1 && f === 1) o.poe(x, 4, z, 'lanterna_papel'); } for (let x = X0 + 4; x < X1; x += 11) { o.poe(x, 1, z + (x & 1 ? 1 : -1), 'vaso'); }
        });
    // travessa principal e praça do poço
    for (let z = -3; z <= 43; z++) { if (z % 12 > 5 || z < 0) for (const s of [-1, 1]) { const c = PANOS[(z >> 1 & 7) % 6];
      o.poe(-44 + s, 6, z, z % 7 ? c : 0); o.poe(-44, 5, z, z % 7 ? c : 0); } } K.disco(o, -44, 0, 20, 4, 'azulejo_safira');
      K.disco(o, -44, 1, 20, 1.6, 'arenito_entalhado', .9); o.limpa(-44, -9, 20, -44, 0, 20); o.caixa(-44, -11, 20, -44, -9, 20, 'agua');
      o.poe(-44, 1, 20, 0); for (let y = -8; y < 0; y++) K.disco(o, -44, y, 20, 1.6, 'arenito_liso', .9);
      for (const s of [-1, 1]) o.caixa(-44, 1, 20 + s, -44, 3, 20 + s, 'cerca'); o.caixa(-44, 4, 19, -44, 4, 21, 'tabua'); o.poe(-44, 3, 20, 'corrente');
      K.mao(o, -44, -8, 2, 20);
    // tesouro no fundo do poço
    o.oca(-47, -12, 21, -41, -7, 27, 'arenito_entalhado', 'arenito_liso', 'arenito_liso'); o.limpa(-44, -10, 21, -44, -9, 21);
      K.bau(o, -44, -11, 25, 'epico', true); o.poe(-46, -11, 26, 'lampiao'); o.poe(-42, -11, 26, 'vaso'); o.caixa(-46, -11, 22, -42, -11, 23, 'agua');
    for (const [x, z, q] of [[-30, 2, 'aldeao'], [-52, 14, 'crianca'], [-28, 14, 'nobre'], [-58, 26, 'aldeao'], [-34, 26, 'crianca'],
      [-41, 20, 'aldeao']]) K.npc(o, q, x, 1, z, RE); K.soldado(o, -24, 1, 14, RE, [[0, 0], [-36, 0]]); K.soldado(o, -44, 1, 8, RE, [[0, 0], [0, 22]]);
  }

  // Banhos: salão de três cúpulas com piscinas acesas por baixo e vapor
  function banhos(o, ctx, x, z) {
    o.em(x, 0, z, 0, () => { o.oca(-11, 0, -8, 11, 7, 8, (a, y, c) => y === 7 || y === 5 ? 'friso_dourado' : y === 6 ? 'azulejo_safira' : y < 2 ?
      'arenito_entalhado' : (a % 5 === 0 || c % 4 === 0) ? 'arenito_entalhado' : 'reboco', (a, y, c) => (a + c) & 1 ? 'azulejo_safira' : 'marmore_polido',
      'arenito_liso'); for (const [a, r] of [[-7, 3.4], [0, 4.6], [7, 3.4]]) { K.disco(o, a, 7, 0, r - .8, 0); cupula(o, a, 8, 0, r, {}); }
      K.arco(o, 0, 1, 8, 8, 1, 3, 0, 'friso_dourado');
      for (const [a0, a1] of [[-9, -5], [-3, 3], [5, 9]]) {
        o.caixa(a0, -1, -5, a1, -1, 1, (a, y, c) => (a - a0) % 2 === 1 && c % 3 === -2 ? 'luz_cristal' : (a + c) & 1 ? 'azulejo_safira' : 'telha_azul');
        o.caixa(a0, 0, -5, a1, 0, 1, 'agua'); o.marca('luz_fx', a0 + a1 >> 1, 1, -2, { tipo: 'vapor' }); }
        for (const a of [-10, -4, 4, 10]) { if (Math.abs(a) > 4) o.caixa(a, 1, -5, a, 6, -5, 'coluna'); o.caixa(a, 1, 3, a, 6, 3, 'coluna'); }
        for (const a of [-7, 7]) { o.poe(a, 1, 6, 'pano_branco'); K.banco(o, a, 1, 4, 3, 3, 'branca'); } o.poe(-10, 1, 6, 'vaso'); o.poe(10, 1, 6, 'vaso');
        for (const a of [-8, -3, 3, 8]) o.poe(a, 3, -7, 'lampiao'), o.poe(a, 2, -7, 'arenito_entalhado'), o.poe(a, 1, -7, 'arenito_entalhado');
        o.poe(0, 6, 5, 'lanterna_papel'); o.poe(-7, 6, 5, 'lanterna_papel'); o.poe(7, 6, 5, 'lanterna_papel'); K.npc(o, 'curandeiro', 2, 1, 5, RE);
        K.npc(o, 'nobre', -5, 1, 5, RE); K.bau(o, 10, 1, -7, 'comum'); });
  }

  // Biblioteca: rotunda de dois andares forrada de livros sob uma cúpula de estrelas
  function biblioteca(o, ctx, x, z) {
    o.em(x, 0, z, 0, () => { const R = 11; for (let y = 0; y <= 12;
      y++) K.disco(o, 0, y, 0, R, (a, b, c, d) => { const g = Math.atan2(c, a) / Math.PI * 6, col = Math.abs(g - Math.round(g)) * d * .52 < .55;
      if (d > R - 1.3) return y === 12 || y === 6 ? 'friso_dourado' : y === 11 ? 'azulejo_safira' : col ? 'arenito_entalhado' : (y === 3 || y === 4 ||
      y === 9) ? 'janela' : 'arenito_liso'; if (y === 0) return d < 2.5 ? 'azulejo_safira' : Math.abs(d - 6) < .6 ? 'friso_dourado' : (a + c) & 1 ?
      'marmore_polido' : 'tabua_clara'; if (y === 6) return d > 5.5 ? 'tabua_clara' : 0;
      if (d > R - 2.4 && (y < 5 || (y > 6 && y < 10)) && !col && c < 7) return 'estante'; return y === 7 && Math.abs(d - 6) < .55 ? 'cerca' : 0; });
      for (let i = 0; i < 6; i++) { const g = i * 1.047;
        o.caixa(Math.round(Math.cos(g) * 6), 1, Math.round(Math.sin(g) * 6), Math.round(Math.cos(g) * 6), 5, Math.round(Math.sin(g) * 6), 'coluna'); }
        cupula(o, 0, 13, 0, R - .4, {}); K.arco(o, 0, 1, 9, 11, 1, 3, 0, 'friso_dourado'); o.limpa(-1, 1, 7, 1, 3, 9);
        o.caixa(-7, 1, 3, -7, 6, 3, 'arenito_entalhado'); K.mao(o, -6, 1, 7, 3); o.limpa(-6, 7, 3, -6, 8, 3); K.mao(o, -6, 1, 7, 3); o.poe(-6, 7, 2, 0);
        o.poe(-7, 7, 3, 0);
      o.poe(0, 1, 0, 'mesa_runas'); o.poe(0, 2, 0, 'luz_cristal'); K.mesa(o, 3, 1, -4, 1, 'tabua_clara'); K.mesa(o, -3, 1, -4, 1, 'tabua_clara');
        o.poe(3, 1, 4, 'lampiao'); for (const [a, c] of [[7, 0], [-7, -2], [0, -7]]) o.poe(a, 7, c, 'lampiao'); K.npc(o, 'sabio', 1, 1, 3, RE);
        K.npc(o, 'monge', -2, 1, -2, RE); K.npc(o, 'aldeao', 6, 7, -4, RE); K.bau(o, 0, 7, -8, 'raro', true); });
  }

  Reg.obra.safira = { r: 100, faz(o, ctx) {
    const { rng } = ctx; K.turbo(o); K.disco(o, 0, 0, 0, 84, (x, y, z) => (hash3(x >> 1, 1, z >> 1, 4) & 15) < 13 ? 'areia' : 'arenito_c');
      for (let y = 1; y < 6; y++) K.disco(o, 0, y, 0, 80, 0);
    const laje = (x, z) => (x + z) % 4 === 0 && (x - z) % 4 === 0 ? 'azulejo_safira' : (hash3(x, 2, z, 1) & 7) ? 'arenito_liso' : 'arenito_entalhado',
      viela = (x, z) => (hash3(x, 2, z, 1) & 3) ? 'arenito_liso' : 'arenito_c';
    o.caixa(-16, 0, -10, 16, 0, 78, (x, y, z) => Math.abs(x) === 16 ? 'arenito_entalhado' : laje(x, z)); K.rua(o, [[-84, 2], [-16, 2]], 5, viela, 0);
      K.rua(o, [[-60, 60], [60, 60]], 6, viela, 0); K.rua(o, [[-60, 60], [-60, 44]], 5, viela, 0); K.rua(o, [[60, 60], [66, 40]], 5, viela, 0);
      K.rua(o, [[-16, -6], [-50, -8], [-50, -22]], 5, viela, 0); K.rua(o, [[16, -8], [34, -16], [52, -20], [52, -26]], 5, viela, 0);
      K.saida(o, 2, 88, 99, 5, 'arenito_liso', 'arenito_entalhado', 'arenito_liso');
      K.saida(o, 3, 86, 99, 2, 'arenito_liso', 'arenito_entalhado', 'arenito_liso');
    // muralha com torres de cúpula
    const V = []; for (let i = 0; i < 16; i++) { const g = (i + .5) / 16 * 6.2832; V.push([Math.round(Math.cos(g) * 82), Math.round(Math.sin(g) * 82)]); }
      K.muralha(o, V, { h: 11, esp: 4, bloco: (x, y) => y === 10 || y === 7 ? 'arenito_entalhado' : y === 8 ||
      y === 9 ? ((x & 3) ? 'azulejo_safira' : 'friso_dourado') : 'arenito_liso', miolo: 'arenito_a', topo: 'arenito_liso', ameia: 'arenito_entalhado',
      plano: 86 });
    V.forEach(([x, z]) => { const h = 15; for (let y = Math.min(0, o.chao(x, z)); y <= h;
      y++) K.disco(o, x, y, z, y === h ? 5 : 4.2, y === h || y === h - 5 ? 'arenito_entalhado' : y === h - 3 || y === h - 2 ? 'azulejo_safira' :
      'arenito_liso', y === h ? 0 : 2.6); cupula(o, x, h + 2, z, 3.8, {}); K.disco(o, x, h + 1, z, 3.8, 'friso_dourado', 2.4);
      o.limpa(x - 5, 12, z - 1, x + 5, 14, z + 1); o.limpa(x - 1, 12, z - 5, x + 1, 14, z + 5); });
    // portão monumental ao sul, menor a oeste
    o.em(0, 0, 82, 2, () => { portal(o, 14, 27, 5, 8, -4, 5); for (const s of [-1, 1]) { minarete(o, s * 18, 0, 38, 3.4);
      o.poe(s * 7, 8, -5, 'estandarte_miragem'); o.poe(s * 7, 7, -5, 'estandarte_miragem'); o.poe(s * 7, 8, 6, 'estandarte_miragem'); K.fogo(o, s * 8, 1, -6);
      K.soldado(o, s * 4, 1, -6, RE); K.soldado(o, s * 4, 1, 7, RE); } }); o.em(-82, 0, 2, 3, () => { portal(o, 7, 16, 2, 4, -3, 4);
      for (const s of [-1, 1]) { K.soldado(o, s * 3, 1, -5, RE); minarete(o, s * 10, 0, 21, 2.4); } });
    // espelho d'água com repuxos, palmeiras e canteiros até o palácio
    o.caixa(-5, 0, 6, 5, 0, 56, (x, y, z) => Math.abs(x) === 5 || z === 6 || z === 56 ? 'marmore_polido' : 'agua');
      o.caixa(-4, -1, 7, 4, -1, 55, (x, y, z) => x === 0 && z % 4 === 0 ? 'luz_cristal' : Math.abs(x) === 4 || z % 8 === 0 ? 'friso_dourado' :
      'azulejo_safira'); for (const z of [14, 48]) { o.caixa(-1, 0, z - 1, 1, 0, z + 1, 'marmore_polido'); o.caixa(0, 1, z, 0, 2, z, 'coluna');
      K.disco(o, 0, 3, z, 1.5, (a, b, c, d) => d > .9 ? 'laje_branca' : 'agua'); o.marca('luz_fx', 0, 4, z, { tipo: 'fonte' }); } for (let z = 10; z < 56;
      z += 4) for (const s of [-1, 1]) if (z % 8 === 2) o.poe(s * 5, 1, z, 'lampiao');
    { const z = 31; for (let x = -5; x <= 5; x++) { const h = x < -3 || x > 3 ? 0 : 1; for (let c = -2; c <= 2;
      c++) { o.poe(x, h, z + c, Math.abs(c) === 2 ? 'friso_dourado' : 'marmore_polido');
      if (h === 0 && Math.abs(x) === 4) o.poe(x, 1, z + c, x < 0 ? 'escada_branca_0' : 'escada_branca_1'); } } }
    for (let z = 12; z <= 52; z += 10) for (const s of [-1, 1]) { if (z === 32) { K.banco(o, s * 11, 1, z, s > 0 ? 0 : 1, 5, 'branca'); continue; }
      const x0 = s > 0 ? 9 : -14; canteiro(o, x0, z - 3, x0 + 5, z + 3, rng, 2); } K.viagem(o, 10, 1, 61, 'safira', 'marmore_polido');
      o.poe(-10, 1, 61, 'quadro_missoes'); o.poe(-10, 2, 61, 'arenito_entalhado');
    palacio(o, ctx); oasis(o, ctx); bazar(o, ctx); banhos(o, ctx, -52, -34); biblioteca(o, ctx, 54, -38);
    for (const [x, z, h] of [[-36, -14, 46], [36, -14, 46], [-31, -70, 40], [31, -70, 40]]) minarete(o, x, z, h, 3.2, 0, z > -20);
    // casas de terraço
    const C = (x, z, rot, w, d, n, E, tipos, npc, m = {}) => K.casa(o, E, { x, z, rot, w, d, n, tipos, npc, rng, reino: RE, teto: 'terraco', av: 0, ...m }),
      D = (x, z, rot, w, d, n) => o.em(x, 0, z, rot, () => cupula(o, 0, n * 4 + 1, d >> 1, w - 1.4, {}));
    C(-26, 56, 2, 5, 9, 2, AR, ['taverna', 'dormitorio'], ['estalajadeiro', 'marinheiro'], { loja: 'estalagem', bau: 'comum' });
      C(-39, 56, 2, 4, 8, 2, RB, ['sala', 'quarto'], ['aldeao']); C(-51, 56, 2, 4, 8, 1, CR, ['cozinha'], []);
      C(-24, 64, 0, 5, 8, 2, AZ, ['biblioteca', 'quarto'], ['guilda'], { loja: 'guilda' }); C(-37, 64, 0, 4, 7, 1, AR, ['sala'], ['crianca']);
      D(-37, 64, 0, 4, 7, 1);
    C(24, 56, 2, 5, 9, 2, AZ, ['alquimia', 'quarto'], ['alquimista'], { loja: 'alquimia' }); C(37, 56, 2, 4, 8, 2, AR, ['sala', 'quarto'], ['aldeao']);
      C(49, 56, 2, 4, 8, 1, RB, ['sala'], ['crianca']); D(49, 56, 2, 4, 8, 1);
      C(24, 64, 0, 5, 8, 2, CR, ['ferraria', 'dormitorio'], ['ferreiro'], { loja: 'armas' }); C(37, 64, 0, 4, 7, 2, RB, ['sala', 'quarto'], []);
    C(-62, -14, 1, 4, 8, 2, RB, ['sala', 'quarto'], ['aldeao'], { bau: 'comum' }); C(-66, -28, 1, 3, 7, 1, AR, ['deposito'], []); D(-66, -28, 1, 3, 7, 1);
      C(70, -20, 3, 3, 7, 2, CR, ['sala', 'quarto'], ['aldeao']);
    // varais, vasos, camelos de carga (fardos) e palmeiras soltas
    for (const [x, z] of [[-20, 60], [20, 60], [-58, 52], [56, -20], [-42, -12]]) { o.poe(x, 1, z, 'vaso'); o.poe(x + 1, 1, z, 'caixote');
      o.poe(x, 1, z + 1, 'barril'); } let q = 0; for (let t = 0; t < 500 && q < 34;
      t++) { const g = rng() * 6.283, d = 24 + rng() * 52, x = Math.round(Math.cos(g) * d), z = Math.round(Math.sin(g) * d); let livre = true;
      for (let a = -2; a <= 2 && livre; a++) for (let c = -2; c <= 2; c++) { const b = o.pega(x + a, 0, z + c);
      if ((b !== ID.areia && b !== ID.arenito_c) || (Math.abs(x) < 36 && z < -10)) { livre = false; break; } for (let y = 1; y < 8;
      y++) if (o.pega(x + a, y, z + c) > 0) livre = false; } for (let a = -6; a <= 6 && livre; a += 2) for (let c = -6; c <= 6;
      c += 2) for (const y of [3, 7]) { const b = o.pega(x + a, y, z + c); if (b > 0 && b !== ID.folha_palmeira && b !== ID.palmeira) livre = false; }
      if (!livre || !K.livreDeMarcas(o, x, z)) continue; q++; if (q % 5 === 0) { o.caixa(x, 1, z, x, 2 + (q & 1), z, 'cacto');
      } else palmeira(o, x, 1, z, 6 + rng() * 5 | 0, rng); }
    K.soldado(o, 8, 1, 58, RE, [[0, 0], [0, -46]]); K.soldado(o, -8, 1, 12, RE, [[0, 0], [0, 46]]); K.soldado(o, 26, 1, 60, RE, [[0, 0], [28, 0]]);
      K.npc(o, 'nobre', 7, 1, 30, RE); K.npc(o, 'crianca', -7, 1, 40, RE); K.npc(o, 'crianca', -8, 1, 42, RE); K.npc(o, 'aldeao', 7, 1, 52, RE);
      o.marca('veiculo', 26, 1, 76, { quem: 'moto_vapor' });
  } };
})();
