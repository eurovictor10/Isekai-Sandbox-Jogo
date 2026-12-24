// Isekai Sandbox — ruínas, masmorras e segredos sorteados pelo mundo. Usa as ferramentas de Obra.kit (vilas.js).
'use strict';
(() => {
  const kit = Obra.kit; if (!kit) { console.error('ruinas.js precisa de vilas.js antes'); return; }
  const { um, int, alt, h01, mistura } = kit, nasce = (biomas, grade, chance, plano, mais) => ({ dims: ['auren'], biomas, grade, chance, plano, ...mais }),
    gira = (o, rng, fn) => o.em(0, 0, 0, int(rng, 0, 3), fn);

  // ============================================================ ferramentas de ruína ============================================================
  // mistura fixa de pedras: a mesma célula sempre dá o mesmo bloco

  const VELHA = mistura('cantaria', 'cantaria', 'cantaria_musgo', 'cantaria_musgo', 'cantaria_rachada', 'rocha_musgo');
  // trepadeira pendurada: desce n blocos a partir de (x,y,z), só por fora
  const cipo = (o, x, y, z, n, id = 'folha') => { for (let q = 0; q < n; q++) { if (o.pega(x, y - q, z) > 0) break; o.poe(x, y - q, z, id); } };
  // nasce musgo e planta no topo do que foi construído
  function brota(o, rng, x0, z0, x1, z1, y0, y1, chance, plantas, manto = 'musgo') { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (rng() > chance) continue; for (let y = y1; y >= y0; y--) { const b = o.pega(x, y, z); if (b <= 0) continue;
    if (KIND[b] !== K.CUBE || !SOLID[b] || LUM[b] || FOFO[b]) break; o.poe(x, y, z, manto);
    if (rng() < .5 && o.pega(x, y + 1, z) <= 0) o.poe(x, y + 1, z, um(rng, plantas)); break; } } }
  // triângulo cheio entre três pontos, com furos
  function membrana(o, a, b, c, id, falha, rng) { const n = Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0],
    c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2])) * 1.25);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, x = Math.round(a[0] * w + b[0] * u + c[0] * v),
    y = Math.round(a[1] * w + b[1] * u + c[1] * v), z = Math.round(a[2] * w + b[2] * u + c[2] * v);
    if (falha && kit.ruido(x + y * 3 + 200, z + y + 200, 3, 5) < falha) continue; if (o.pega(x, y, z) <= 0) o.poe(x, y, z, id); } }
  const lapide = (o, x, z, rng) => { const y = alt(o, x, z); if (o.pega(x, y + 1, z) > 0) return;
    o.poe(x, y + 1, z, um(rng, ['estatua', 'cantaria_musgo', 'cantaria_rachada'])); if (rng() < .5) o.poe(x, y + 2, z, um(rng, ['laje_pedra', 'cerca']));
    if (o.pega(x, y + 1, z - 1) <= 0) o.poe(x, y + 1, z - 1, 'laje_pedra');
    if (rng() < .3) o.poe(x, y + 1, z - 2, um(rng, ['flor_branca', 'flor_rubra', 'lirio_lua'])); };

  // ============================================================ 1. templo tomado pelo musgo ============================================================
  Reg.obra.templo_musgo = { r: 24, nasce: nasce(['lume', 'pantano', 'campos', 'outono', 'cristal'], 460, .55, 20), faz(o, ctx) { const { rng } = ctx;
    gira(o, rng, () => {
    const B = 12, m = VELHA; kit.lote(o, -B - 1, -B - 5, B + 1, B + 1, 26); kit.base(o, -B, -B, B, B, 0, m); const T0 = [[12, 1, 4], [9, 5, 8], [6, 9, 12]];
    for (const [h, y0, y1] of T0) { o.caixa(-h, y0, -h, h, y1, h, m);
      for (let i = -h; i <= h; i++) for (const s of [-h, h]) { const g = (i + 40) % 4 === 0 ? 'estatua' : 'pedra_lisa';
      if (h01(i, y1, s, 3) < .88) { o.poe(i, y1, s, g); o.poe(s, y1, i, g); }
      if ((i + 40) % 4 === 0 && h01(i, y1, s, 4) < .7) { o.poe(i, y1 + 1, s, 'laje_pedra'); o.poe(s, y1 + 1, i, 'laje_pedra'); }
      if ((i + 42) % 4 === 0) { o.poe(i, y0 + 1, s, 'runa'); o.poe(s, y0 + 1, i, 'runa'); } } }
    // escadaria central com balaustrada de serpentes
    for (let i = 0; i < 12; i++) { const z = -16 + i; for (let x = -2; x <= 2; x++) { for (let q = Math.max(1, i - 1); q <= i; q++) o.poe(x, q, z, 'cantaria');
      if (i === 0) kit.base(o, x, z, x, z, 0, 'cantaria'); o.poe(x, i + 1, z, h01(x, i, z, 2) < .1 ? 'laje_pedra' : 'escada_pedra_2');
      for (let q = i + 2; q < i + 6; q++) o.poe(x, q, z, 0); } for (const s of [-3, 3]) { kit.base(o, s, z, s, z, 0, m); o.caixa(s, 1, z, s, i + 1, z, m);
      o.poe(s, i + 2, z, i % 3 ? 'laje_pedra' : 'cantaria_musgo'); } } for (const s of [-3, 3]) { o.caixa(s - 1, 0, -18, s + 1, 2, -17, 'estatua');
      o.poe(s, 3, -18, 'estatua'); o.poe(s, 3, -17, 'estatua'); o.poe(s, 2, -19, 'estatua'); o.poe(s - 1, 3, -17, 'cristal_verde');
      o.poe(s + 1, 3, -17, 'cristal_verde'); o.poe(s, 4, -17, 'braseiro'); }
    // santuário do topo: colunas e meia laje, com a árvore que o partiu
    for (const [x, z, h] of [[-4, -3, 5], [4, -3, 5], [-4, 4, 3], [4, 4, 5]]) { o.caixa(x, 13, z, x, 12 + h, z, 'coluna'); }
      o.caixa(-5, 18, -4, 5, 18, 0, (x, y, z) => h01(x, y, z, 5) < .82 - (z + 4) * .14 || z < -2 ? 'cantaria_musgo' : null);
      o.caixa(-5, 19, -4, 5, 19, -4, 'pedra_lisa'); o.caixa(-2, 20, -4, 2, 20, -4, 'estatua'); o.poe(0, 20, -4, 'runa'); o.poe(0, 13, 0, 'altar');
      o.poe(-2, 13, 0, 'lanterna_azul'); o.poe(2, 13, 0, 'braseiro'); kit.arvore(o, 1, 12, 5, 'carvalho', rng, 1.7);
      for (const [x, z] of [[-3, 9], [5, 9], [8, 3], [-1, 12], [9, 7]]) kit.tubo(o, [[1, 13, 5], [(1 + x) / 2, 12.6, (5 + z) / 2],
      [x, 9 - (Math.abs(x) > 6 || z > 8 ? 4 : 0) + .4, z], [x * 1.25, 1, z * 1.2]], k => .9 - k * .3, 'carvalho');
    // salão interno: dois corredores laterais, um deles desabado
    o.caixa(-7, 1, -5, 7, 6, 7, 0);
      o.caixa(-7, 0, -5, 7, 0, 7, (x, y, z) => x === 0 || z === 1 ? 'runa' : h01(x, y, z, 1) < .3 ? 'cantaria_musgo' : 'pedra_lisa');
      o.caixa(-7, 7, -5, 7, 7, 7, 'cantaria_rachada'); for (const x of [-5, 5]) for (const z of [-3, 1, 5]) { o.caixa(x, 1, z, x, 6, z, 'coluna');
      o.poe(x, 1, z, 'estatua'); } const lado = rng() < .5 ? 1 : -1; for (const s of [-1, 1]) { o.caixa(s * 8 - 1, 1, -12, s * 8 + 1, 3, -4, 0);
      o.caixa(s * 8 - 1, 0, -12, s * 8 + 1, 0, -4, 'cantaria_musgo'); o.caixa(s * 6, 1, -5, s * 8, 3, -4, 0);
      o.caixa(s * 8 - 2, 1, -13, s * 8 + 2, 4, -13, (x, y) => Math.abs(x - s * 8) === 2 || y === 4 ? 'estatua' : 0);
      kit.base(o, s * 8 - 2, -13, s * 8 + 2, -13, 0, 'cantaria'); o.poe(s * 8, 4, -13, 'runa');
      if (s === lado) for (let z = -10; z < -6; z++) for (let x = -1; x <= 1; x++) for (let y = 1; y <= 3; y++) if (rng() < .85) o.poe(s * 8 + x, y, z, um(rng,
      ['cascalho', 'rocha_musgo', 'cantaria_rachada']));
      if (s !== lado) { for (const z of [-10, -7]) for (const x of [-1, 0]) o.poe(s * 8 + x * lado, 1, z, 'espinhos');
      o.poe(s * 8 + 1, 3, -9, 'lanterna_azul'); o.poe(s * 8 - 1, 3, -6, 'lanterna_azul'); } }
    o.caixa(-2, 1, 4, 2, 1, 6, 'pedra_lisa'); o.caixa(-2, 1, 3, 2, 1, 3, 'laje_pedra'); kit.bau(o, 0, 2, 5, 'epico');
      for (const x of [-2, 2]) { o.poe(x, 2, 5, 'coluna'); o.poe(x, 3, 5, 'cristal_verde'); } o.caixa(-1, 4, 7, 1, 6, 7, 'runa');
      for (const [x, z] of [[-5, -1], [5, -1], [-5, 3], [5, 3]]) { o.poe(x, 6, z, 'cantaria_musgo'); o.poe(x, 5, z, 'lanterna_azul'); }
      for (let i = 0; i < 16; i++) { const x = int(rng, -6, 6), z = int(rng, -4, 6);
      if (rng() < .5) o.se(x, 1, z, um(rng, ['cogumelo_lume', 'samambaia', 'vaso'])); else cipo(o, x, 6, z, int(rng, 1, 3)); }
    o.marca('ninho', 0, 1, 0, { bicho: 'golem', n: 1, r: 4 }); o.marca('ninho', 0, 1, -2, { bicho: 'gosma', n: 3, r: 5 });
      o.marca('ninho', 0, 13, -2, { bicho: 'aranha', n: 2, r: 4 }); kit.bau(o, 3, 13, 2, 'raro'); o.marca('segredo', 0, 13, 0);
      o.marca('luz_fx', 0, 3, 3, { tipo: 'magia' });
    brota(o, rng, -B, -B, B, B, 1, 13, .4, ['samambaia', 'relva_alta', 'flor_branca', 'samambaia']);
      for (let i = 0; i < 70; i++) { const [h, , y1] = T0[int(rng, 0, 2)], s = rng() < .5 ? -1 : 1, t = int(rng, -h, h);
      if (rng() < .5) cipo(o, t, y1, s * (h + 1), int(rng, 1, 4)); else cipo(o, s * (h + 1), y1, t, int(rng, 1, 4)); }
    for (let i = 0; i < 9; i++) { const a = rng() * 6.28, d = 16 + rng() * 5;
      kit.pedra(o, Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d) + 3, .9 + rng(), ['cantaria_musgo', 'rocha_musgo'], rng); }
      kit.trilha(o, [[0, -17], [0, -23]], 4, ['cantaria_musgo', 'cascalho', 'cantaria_rachada'], rng);
      kit.espalha(o, rng, 14, 23, 120, ['samambaia', 'relva_alta', 'samambaia', 'flor_azul', 'cogumelo']);
      kit.arvore(o, -15, alt(o, -15, 9), 9, 'carvalho', rng, 1.2); kit.arvore(o, 16, alt(o, 16, 8), 8, 'carvalho', rng, 1.1);
  }); } };

  // ============================================================ 2. cripta subterrânea ============================================================
  Reg.obra.cripta = { r: 30, nasce: nasce(['campos', 'outono', 'boreal', 'umbral', 'pantano', 'costa'], 460, .6, 14), faz(o, ctx) { const { rng } = ctx;
    gira(o, rng, () => {
    const Y = -13, par = mistura('cantaria', 'cantaria', 'cantaria_rachada', 'cantaria_musgo', 'tijolo_umbral'), piso = mistura('pedra_lisa', 'cantaria',
      'cantaria_rachada', 'pedra_lisa');
    // salas: [x, z, meia largura, meia profundidade, altura]. A = antessala, F = tumba real
    const A = [0, 16, 4, 4, 5], F = [0, -14, 8, 7, 8], S = [[-19, 14, 5, 5, 5], [19, 14, 5, 5, 5], [-18, -9, 5, 6, 5], [18, -9, 5, 6, 5]],
      C = [[-14, 16, -4, 16], [4, 16, 14, 16], [-19, -3, -19, 9], [19, -3, 19, 9], [-13, -13, -8, -13], [8, -13, 13, -13]];
    const cheia = (x0, z0, x1, z1, h) => o.caixa(x0 - 1, Y, z0 - 1, x1 + 1, Y + h + 1, z1 + 1, par), vazia = (x0, z0, x1, z1, h) => {
      o.caixa(x0, Y + 1, z0, x1, Y + h, z1, 0); o.caixa(x0, Y, z0, x1, Y, z1, piso); }; const salas = [A, F, ...S];
      for (const [x, z, w, d, h] of salas) cheia(x - w, z - d, x + w, z + d, h); for (const [a, b, c, d] of C) { const v = a === c;
      cheia(a - (v ? 1 : 0), b - (v ? 0 : 1), c + (v ? 1 : 0), d + (v ? 0 : 1), 3); } o.caixa(-2, Y, 9, 2, 1, 12, par);
    for (const [x, z, w, d, h] of salas) vazia(x - w, z - d, x + w, z + d, h); for (const [a, b, c, d] of C) { const v = a === c;
      vazia(a - (v ? 1 : 0), b - (v ? 0 : 1), c + (v ? 1 : 0), d + (v ? 0 : 1), 3); }
    // escada que desce do mausoléu (z cresce, y cai)
    for (let i = 0; i <= 13; i++) { const z = -1 + i, y = -i; for (let x = -2; x <= 2; x++) { const b = Math.abs(x) === 2;
      for (let q = y - 1; q <= Math.min(0, y + 5); q++) o.poe(x, q, z, b || q >= y + 5 ? par(x, q, z) : q < y ? 'cantaria' : 0);
      if (!b) o.poe(x, y, z, 'escada_pedra_3'); } if (i % 4 === 2) o.poe(-2, y + 3, z, 'runa'); } o.caixa(-1, Y + 1, 12, 1, Y + 4, 13, 0);
      o.caixa(-1, Y, 12, 1, Y, 13, 'pedra_lisa');
    // mausoléu e cemitério
    kit.lote(o, -5, -8, 5, 9, 12);
      for (let z = -7; z <= 8; z++) for (let x = -4; x <= 4; x++) if (Math.abs(x) > 1 || z < -1 || z > 5) kit.base(o, x, z, x, z, 0, 'pedra_lisa');
      for (let y = 1; y <= 5; y++) for (let z = -5; z <= 7; z++) for (let x = -4; x <= 4; x++) { const b = Math.abs(x) === 4 || z === -5 || z === 7;
      if (b) o.poe(x, y, z, Math.abs(x) === 4 && (z === -5 || z === 7) ? 'estatua' : y === 3 && (Math.abs(x) === 4 && z % 4 === 1) ? 'vitral' : par(x, y, z));
      } o.limpa(-1, 1, -5, 1, 3, -5); for (const x of [-3, 3]) { o.caixa(x, 1, -7, x, 5, -7, 'coluna'); } o.poe(-2, 4, -5, 'estatua');
      o.poe(2, 4, -5, 'estatua'); o.caixa(-4, 6, -7, 4, 6, 7, 'pedra_lisa'); o.telhado(-4, -7, 4, 7, 6, 'preta', 'z', 1, 'estatua'); o.poe(0, 8, -7, 'runa');
      o.poe(0, 12, -7, 'estatua'); o.poe(0, 13, -7, 'friso_dourado'); for (const x of [-3, 3]) o.poe(x, 1, -6, 'braseiro');
      for (const x of [-3, 3]) { o.poe(x, 1, 0, 'estatua'); o.poe(x, 2, 0, 'estatua'); o.poe(x, 3, 0, 'lanterna_azul'); o.poe(x, 4, 0, 'laje_pedra'); }
    for (const [x, z] of [[-9, -9], [-6, -9], [6, -9], [9, -9], [-9, -5], [9, -5], [-9, -1], [9, -1], [-12, -7], [12, -7], [-12, -3], [12, -3], [-9, 3],
      [9, 3], [-12, 1], [12, 1]]) if (rng() < .85) lapide(o, x, z, rng);
      for (let i = -14; i <= 14; i++) for (const [x, z] of [[i, -13], [-14, i - 1], [14, i - 1], [i, 13]]) {
      if (z === -13 && Math.abs(x) < 3 || rng() < .13) continue; const y = alt(o, x, z);
      if (o.pega(x, y + 1, z) <= 0) { if (i % 5 === 0) { o.poe(x, y + 1, z, 'cantaria_musgo'); o.poe(x, y + 2, z, 'cantaria');
      o.poe(x, y + 3, z, 'laje_pedra'); } else o.poe(x, y + 1, z, 'grade_ferro'); } } for (const x of [-3, 3]) { const y = alt(o, x, -13);
      o.caixa(x, y + 1, -13, x, y + 4, -13, 'cantaria'); o.poe(x, y + 5, -13, 'lampiao'); } kit.arvore(o, -11, alt(o, -11, 8), 8, 'umbral', rng, 1.1);
      kit.arvore(o, 11, alt(o, 11, 9), 9, 'umbral', rng, 1);
      kit.trilha(o, [[0, -6], [0, -13], [0, -19]], 2.6, ['cascalho', 'cantaria_musgo', 'cascalho'], rng);
      kit.espalha(o, rng, 7, 16, 40, ['relva_alta', 'flor_rubra', 'lirio_lua', 'broto_umbral']);
      o.marca('ninho', -10, 1, -4, { bicho: 'esqueleto', n: 2, r: 5 });
    const luz = (x, y, z, id = 'lanterna_azul') => o.poe(x, y, z, id);
      for (const [x, z] of [[-3, 13], [3, 13], [-3, 19], [3, 19]]) { o.caixa(x, Y + 1, z, x, Y + 5, z, 'estatua'); } luz(0, Y + 5, 16);
      for (const [a, b, c, d] of C) luz((a + c) / 2, Y + 3, (b + d) / 2, rng() < .5 ? 'lanterna_azul' : 'lanterna_papel'); luz(-3, Y + 4, 16, 'tocha');
    // quatro salas de tipos sorteados
    const tipos = ['ossario', 'alagada', 'prisao', 'sarcofagos'].sort(() => rng() - .5);
      S.forEach(([cx, cz, w, d, h], i) => o.em(cx, Y, cz, 0, () => { const t = tipos[i]; luz(-w + 1, h, -d + 1); luz(w - 1, h, d - 1);
      luz(0, h, 0, 'lanterna_papel');
      if (t === 'ossario') { for (let z = -d; z <= d; z++) for (const x of [-w, w]) if (Math.abs(z) > 1) for (let y = 1; y <= 4; y++) if (rng() < .8) o.poe(x,
        y, z, 'osso'); for (const [x, z] of [[-2, -2], [2, 2]]) { o.poe(x, 1, z, 'osso'); o.poe(x, 2, z, 'laje_pedra'); }
        o.marca('ninho', 0, 1, 0, { bicho: 'esqueleto', n: 3, r: 4 }); kit.bau(o, 0, 1, d - 1, 'comum'); }
      else if (t === 'alagada') { o.caixa(-w + 1, 0, -d + 1, w - 1, 0, d - 1, (x, y, z) => (x === 0 || z === 0) ? 'pedra_lisa' : 'agua');
        o.caixa(-w + 1, -1, -d + 1, w - 1, -1, d - 1, 'cantaria_musgo');
        for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { o.poe(x, 0, z, 'cantaria_musgo'); o.poe(x, 1, z, 'cogumelo_lume'); }
        o.poe(0, 1, 0, 'altar'); o.marca('ninho', 0, 1, 2, { bicho: 'gosma', n: 3, r: 4 }); o.marca('luz_fx', 0, 2, 0, { tipo: 'magia' });
        kit.bau(o, 0, 1, -d + 1, 'comum'); }
      else if (t === 'prisao') { for (const s of [-1, 1]) for (let z = -d; z <= d; z++) {
        if (Math.abs(z) % 3 === 0 && z) for (let x = 3; x <= w; x++) o.caixa(s * x, 1, z, s * x, h, z, par(s * x, 1, z));
        else if (Math.abs(z) !== 1) o.caixa(s * 3, 1, z, s * 3, 3, z, 'grade_ferro'); }
        for (const [x, z] of [[-4, -2], [4, 2], [4, -4]]) o.poe(x, 1, z, um(rng, ['osso', 'laje_escura', 'teia'])); kit.bau(o, 4, 1, 0, 'raro');
        o.marca('ninho', 0, 1, 0, { bicho: 'cultista', n: 2, r: 4 }); }
      else { for (const x of [-3, 3]) for (const z of [-3, 0, 3]) { o.poe(x, 1, z, 'estatua'); o.poe(x + (x < 0 ? 1 : -1), 1, z, 'estatua');
        o.poe(x, 2, z, 'laje_branca'); o.poe(x + (x < 0 ? 1 : -1), 2, z, rng() < .5 ? 'laje_branca' : 0); } kit.bau(o, 0, 1, cz > 0 ? d - 1 : -d + 1, 'comum');
        o.marca('ninho', 0, 1, 0, { bicho: 'esqueleto', n: 2, r: 3 }); o.marca('ninho', 0, 1, 1, { bicho: 'sombra', n: 1, r: 3 }); } }));
    for (const [z, x] of [[2, -19], [5, -19], [0, 19], [4, 19]]) for (const w of [-1, 0]) o.poe(x + (rng() < .5 ? w : -w), Y + 1, z, 'espinhos');
    // tumba real
    o.em(0, Y, -14, 0, () => { for (const x of [-6, 6]) for (const z of [-5, -1, 3]) { o.caixa(x, 1, z, x, 8, z, 'coluna'); o.poe(x, 1, z, 'estatua');
      o.poe(x, 4, z, 'runa_rubra'); } o.caixa(-3, 1, -4, 3, 1, 0, 'laje_pedra'); o.caixa(-2, 1, -4, 2, 1, -1, 'tijolo_umbral');
      o.caixa(-1, 2, -3, 1, 2, -2, 'marmore'); o.caixa(-1, 3, -3, 1, 3, -2, 'laje_branca'); o.poe(0, 3, -3, 'friso_dourado');
      for (const x of [-2, 2]) o.poe(x, 2, -4, 'braseiro'); o.caixa(0, 1, 1, 0, 1, 6, 'tapete');
      for (const x of [-2, 0, 2]) { o.caixa(x, 5, -7, x, 7, -7, 'vitral'); } o.caixa(-4, 1, -7, -3, 4, -7, 'estatua'); o.caixa(3, 1, -7, 4, 4, -7, 'estatua');
      o.poe(-4, 5, -7, 'osso'); o.poe(4, 5, -7, 'osso'); kit.bau(o, 0, 1, -6, 'epico');
      for (const [x, z] of [[-4, 2], [4, 2], [-4, -5], [4, -5]]) luz(x, 8, z);
      for (const [x, z] of [[-5, -6], [5, -6], [-7, 5]]) { o.poe(x, 1, z, 'bloco_ouro'); o.poe(x + 1, 1, z, 'vaso'); } o.poe(-7, 7, -6, 'teia');
      o.poe(7, 8, 5, 'teia'); o.marca('ninho', 0, 1, 2, { bicho: 'cavaleiro_umbral', n: 1, r: 4 });
      o.marca('ninho', 0, 1, 4, { bicho: 'esqueleto', n: 2, r: 5 }); o.marca('segredo', 0, 3, -2); o.marca('luz_fx', 0, 4, -3, { tipo: 'magia' }); });
  }); } };

  // ============================================================ 3. torre de mago ============================================================
  Reg.obra.torre_mago = { r: 18, nasce: nasce(['cristal', 'lume', 'campos', 'pilares', 'cerejeiras', 'geleiras'], 480, .5, 14), faz(o, ctx) {
    const { rng } = ctx; gira(o, rng, () => {
    const P = 6, N = 5, H = P * N, par = (x, y, z) => h01(x, y, z, 4) < .16 ? 'pedra_astral' : 'tijolo_branco',
      raio = y => y < 5 ? 7 - y * .28 : y > H - P ? 5.6 + smooth(H - P, H - P + 3, y) * 1.6 : 5.6; kit.loteDisco(o, 0, 0, 9, 52);
      kit.baseDisco(o, 0, 0, 8.2, 0, 'cantaria'); kit.disco(o, 0, 0, 0, 5, 'piso_xadrez');
    for (let y = 1; y <= H + 5; y++) { const r = raio(y);
      kit.disco(o, 0, y, 0, r, (x, q, z,
      d) => d > r - 1.15 ? (y % P === 0 && y <= H ? (d > r - .6 ? 'friso_dourado' : 'marmore_polido') : y < 4 ? 'cantaria' : par(x, y, z)) : 0); }
      for (let k = 1; k <= N; k++) kit.disco(o, 0, k * P, 0, raio(k * P) - 1.1, k === N ? 'marmore_polido' : 'tabua_escura');
      kit.caracol(o, 0, 0, 0, H, 3, 4.6, P, 'laje_escura', 'tabua_escura', -Math.PI / 2 + .35);
    for (let k = 0; k < N; k++) for (const a of [0, 1.57, 3.14, 4.71]) { const r = raio(k * P + 3) - .3, x = Math.round(Math.cos(a) * r),
      z = Math.round(Math.sin(a) * r); if (k === 0 && z < 0) continue; for (const q of [2, 3]) o.poe(x, k * P + q, z, 'vitral');
      o.poe(x, k * P + 4, z, 'friso_dourado'); } o.limpa(-1, 1, -8, 1, 3, -4); for (const x of [-2, 2]) { o.caixa(x, 1, -7, x, 3, -7, 'coluna');
      o.poe(x, 4, -7, 'lampiao'); } o.caixa(-1, 4, -7, 1, 4, -6, 'friso_dourado'); o.caixa(-1, 0, -9, 1, 0, -5, 'pedra_lisa'); o.poe(0, 5, -7, 'cristal_roxo');
    // chapéu: cone que se curva, com anel dourado
    kit.disco(o, 0, H + 5, 0, 9.4, 'friso_dourado', 6); kit.cone(o, 0, H + 6, 0, 10, 19, 'azul', 1.3, k => [Math.round(k ** 3 * 5), Math.round(-3 * k ** 3)]);
      kit.disco(o, 0, H + 9, 0, 7.6, 'friso_dourado', 6.6); for (let q = 25; q < 27; q++) o.poe(5, H + q, -3, 'friso_dourado');
      o.poe(5, H + 27, -3, 'cristal_roxo'); o.poe(5, H + 28, -3, 'ponta_roxa');
    // torreta pendurada no terceiro andar
    const tx = 7, ty = P * 2; for (let y = -4; y <= 6; y++) { const r = y < 0 ? 3 + y * .6 : 3;
      kit.disco(o, tx + 1, ty + y, 2, r, (x, q, z, d) => y <= 0 ? 'marmore_polido' : d > 2 ? par(x, y, z) : 0); } o.poe(tx + 1, ty - 5, 2, 'cristal_azul');
      kit.cone(o, tx + 1, ty + 7, 2, 4, 6, 'azul', 1.2); o.poe(tx + 1, ty + 14, 2, 'friso_dourado'); o.caixa(4, ty + 1, 2, 6, ty + 2, 2, 0);
      o.poe(tx + 4, ty + 2, 2, 'vitral'); o.poe(tx + 1, ty + 2, -1, 'vitral'); o.poe(tx + 2, ty + 1, 3, 'cama'); o.poe(tx + 1, ty + 1, 3, 'cama');
      o.poe(tx, ty + 1, 3, 'lampiao');
    // andares: recepção, biblioteca, alquimia, runas, observatório
    o.poe(0, 1, 1, 'tapete'); mesa(o, 1, 1, 1); o.poe(-1, 1, 1, 'estante'); o.poe(-1, 2, 1, 'estante'); o.poe(0, 5, 0, 'lanterna_azul');
      for (const [x, z] of [[-1, 0], [-1, 1], [1, 0], [1, 1]]) { o.caixa(x, P + 1, z, x, P + 3, z, 'estante'); } o.poe(0, P + 5, 0, 'lanterna_papel');
      o.poe(0, 2 * P + 1, 0, 'caldeirao'); o.poe(1, 2 * P + 1, 1, 'vaso'); o.poe(-1, 2 * P + 1, 1, 'estante'); o.poe(-1, 2 * P + 1, 0, 'vaso');
      o.poe(0, 2 * P + 5, 0, 'lanterna_azul'); o.marca('luz_fx', 0, 2 * P + 2, 0, { tipo: 'magia' }); kit.disco(o, 0, 3 * P, 0, 1.6, 'runa');
      o.poe(0, 3 * P + 1, 0, 'mesa_runas'); o.poe(0, 3 * P + 5, 0, 'lanterna_azul'); kit.bau(o, 1, 3 * P + 1, 1, 'raro');
      o.marca('ninho', 0, P + 1, -1, { bicho: 'olho', n: 1, r: 2 });
    const T_ = H; o.poe(0, T_ + 1, 0, 'altar'); o.poe(-3, T_ + 1, 3, 'estante'); o.poe(-2, T_ + 1, 4, 'estante'); o.linha(2, T_ + 1, 2, 4, T_ + 4, 4, 'latao');
      o.poe(2, T_ + 1, 2, 'engrenagem'); o.poe(4, T_ + 4, 4, 'vidro'); kit.bau(o, 0, T_ + 1, 4, 'epico');
      o.marca('npc', -1, T_ + 1, 1, { papel: 'sabio', reino: 'solaria' });
      for (const [x, z] of [[-4, 0], [4, 0]]) o.poe(x, T_ + 4, z, 'lanterna_papel'), o.poe(x, T_ + 5, z, 'friso_dourado');
      for (const [x, z] of [[1, 1], [-1, -1], [1, -1], [-1, 0]]) o.poe(x, T_ + 1, z, 'tapete'); o.poe(-4, T_ + 1, 2, 'lampiao'); o.poe(3, T_ + 1, -3, 'vaso');
      o.poe(-3, T_ + 2, 3, 'estante'); o.marca('luz_fx', 0, T_ + 2, 0, { tipo: 'magia' });
    // cristais e rochas em órbita
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rng() * .3, d = 11.5 + rng() * 3, y = 14 + i * 2 + rng() * 5, x = Math.round(Math.cos(a) * d),
      z = Math.round(Math.sin(a) * d); if (i % 3 === 0) { kit.ilha(o, x, Math.round(y), z, 2.4, 4, 'capim', 'pedra_astral', i + 1, 0);
      o.poe(x, Math.round(y) + 1, z, um(rng, ['lirio_lua', 'flor_azul', 'ponta_roxa'])); } else { const c = i % 3 === 1 ? 'cristal_roxo' : 'cristal_azul';
      o.caixa(x, y | 0, z, x, (y | 0) + 2, z, c); o.poe(x, (y | 0) + 3, z, c === 'cristal_roxo' ? 'ponta_roxa' : 'ponta_azul'); } }
    for (const [x, z, b] of [[-9, 4, 'ponta_roxa'], [8, -7, 'ponta_azul'], [-7, -8, 'ponta_rosa'], [10, 8, 'ponta_roxa']]) kit.planta(o, x, z, b);
      kit.trilha(o, [[0, -9], [1, -13], [0, -17]], 2.4, ['cantaria', 'cascalho', 'pedra_lisa'], rng); for (const x of [-3, 3]) kit.poste(o, x, -11, 'campos');
      kit.espalha(o, rng, 9, 17, 60, ['lavanda', 'flor_azul', 'relva_alta', 'lirio_lua']); kit.arvore(o, -13, alt(o, -13, 7), 7, 'astral', rng, 1);
  }); } };
  const mesa = (o, x, y, z) => { o.poe(x, y, z, 'tabua_escura'); o.poe(x, y + 1, z, 'lampiao'); };

  // ============================================================ 4. acampamento de goblins ============================================================
  Reg.obra.acampamento_goblins = { r: 20, nasce: nasce(['campos', 'outono', 'canion', 'pantano', 'costa', 'pilares', 'boreal'], 340, .55, 16), faz(o, ctx) {
    const { rng } = ctx, R = 15; gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, R + 1, 9);
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (Math.hypot(x, z) < R) kit.base(o, x, z, x, z, 0, h01(x, 3, z,
      2) < .35 ? 'caminho' : kit.ruido(x + 90, z + 90, 5, 3) < .5 ? 'terra' : 'capim', 6);
    for (let i = 0; i < 118; i++) { const a = i / 118 * 6.283, x = Math.round(Math.cos(a) * R), z = Math.round(Math.sin(a) * R);
      if (z < 0 && Math.abs(x) < 3 || o.pega(x, 2, z) > 0) continue; const h = 3 + (h01(x, 9, z, 5) * 3 | 0);
      for (let q = alt(o, x, z); q <= h; q++) o.poe(x, q, z, 'carvalho'); o.poe(x, h + 1, z, 'cerca'); }
    // portão com caveira de chifres
    for (const s of [-1, 1]) { o.caixa(s * 3, 0, -R, s * 4, 7, -R + 1, 'carvalho'); o.poe(s * 3, 8, -R, 'braseiro');
      o.poe(s * 4, 3, -R - 1, 'estandarte_hana'); } o.caixa(-4, 6, -R, 4, 6, -R, 'tabua_escura'); caveirinha(o, 0, 7, -R - 1, 'basalto');
      for (const x of [-2, 2]) o.poe(x, 5, -R, 'corrente');
    // cabanas redondas de palha
    const cab = [[-8, 1, 3.6], [8, 2, 3.6], [-4, 9, 4], [6, 10, 3]];
      cab.forEach(([x, z, r], i) => { for (let y = 1; y <= 3; y++) kit.disco(o, x, y, z, r, (a, q, b, d) => d > r - 1.1 ? (y === 2 && h01(a, y, b,
      i) < .3 ? 'pano_verde' : 'tabua_escura') : 0); const a = Math.atan2(-z, -x), dx = Math.round(Math.cos(a)), dz = Math.round(Math.sin(a));
      for (let s = 1; s <= r + 1; s++) for (let y = 1; y <= 2; y++) o.poe(x + dx * s, y, z + dz * s, 0); kit.cone(o, x, 4, z, r + 1.4, 5, 'palha', .9);
      o.poe(x, 10, z, 'osso'); o.poe(x, 9, z, 'cerca'); o.poe(x - dx, 1, z - dz, 'laje_escura'); o.poe(x + dz, 1, z - dx, i ? 'caixote' : 'barril');
      o.poe(x, 1, z, 'tapete'); });
    // fogueirão com caldeirão, trono e monte de saque
    kit.disco(o, 0, 0, 0, 3, 'cascalho'); o.poe(0, 1, 0, 'braseiro'); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.poe(x, 1, z, 'laje_pedra');
      for (const x of [-2, 2]) { o.caixa(x, 1, 0, x, 4, 0, 'cerca'); } o.caixa(-2, 5, 0, 2, 5, 0, 'tabua_escura'); o.poe(0, 4, 0, 'corrente');
      o.poe(0, 3, 0, 'caldeirao'); o.marca('luz_fx', 0, 2, 0, { tipo: 'fogueira' }); o.em(1, 0, 5, 0, () => { o.caixa(-1, 1, 0, 1, 1, 1, 'osso');
      o.caixa(-1, 2, 1, 1, 4, 1, 'osso'); o.poe(0, 2, 0, 'pano_vermelho'); o.poe(-1, 5, 1, 'espinhos'); o.poe(1, 5, 1, 'espinhos'); });
    for (const [x, y, z, b] of [[10, 1, -5, 'caixote'], [11, 1, -5, 'caixote'], [11, 1, -4, 'bloco_ouro'], [10, 2, -5, 'barril'], [12, 1, -3, 'vaso'], [10, 1,
      -3, 'bloco_ouro'], [9, 1, -5, 'barril']]) o.poe(x, y, z, b); kit.bau(o, 10, 1, -4, 'raro');
    // jaula e torre de sentinela
    o.em(-9, 0, -6, 0, () => { o.caixa(-2, 1, -2, 2, 3, 2, (x, y, z) => Math.abs(x) === 2 || Math.abs(z) === 2 ? 'grade_ferro' : 0);
      o.caixa(-2, 4, -2, 2, 4, 2, 'tabua_escura'); o.limpa(2, 1, 0, 2, 2, 0); o.poe(0, 1, 0, 'feno'); o.poe(-1, 1, 1, 'osso'); });
      o.em(11, 0, 8, 0, () => { for (const x of [-1, 1]) for (const z of [-1, 1]) o.caixa(x, 1, z, x, 9, z, 'cerca'); o.caixa(-2, 7, -2, 2, 7, 2, 'tabua');
      for (let y = 1; y <= 7; y++) { o.poe(0, y, 1, 'escada_mao'); o.poe(0, y, 2, y < 7 ? 'tabua_escura' : 'tabua'); }
      for (let i = -2; i <= 2; i++) for (const s of [-2, 2]) { o.poe(i, 8, s, 'cerca'); o.poe(s, 8, i, 'cerca'); } kit.quatro(o, -2, -2, 2, 2, 10, 'palha', 0);
      o.poe(1, 8, -1, 'braseiro'); });
    for (const [x, z] of [[-5, -10], [5, -10], [-12, 5]]) { const c = ['laca', 'osso', 'lanterna_abobora', 'osso', 'espinhos'];
      c.forEach((b, i) => o.poe(x, 1 + i, z, b)); } o.marca('ninho', 0, 1, 3, { bicho: 'goblin', n: 5, r: 8 });
      o.marca('ninho', -6, 1, 5, { bicho: 'goblin', n: 2, r: 5 }); o.marca('ninho', 4, 1, -8, { bicho: 'lobo', n: 2, r: 4 });
      kit.trilha(o, [[0, -R + 1], [1, -19]], 3, ['caminho', 'terra'], rng); kit.bau(o, -4, 1, 11, 'comum');
      kit.espalha(o, rng, 4, 19, 40, ['relva_alta', 'arbusto_seco']);
  }); } };
  // caveirinha entalhada à mão, 5 × 6, olhando para -z. chifre = bloco dos chifres ou null
  function caveirinha(o, x, y, z, chifre = null, id = 'osso', olho = 'runa_rubra') {
    o.em(x, y, z, 0, () => { ['.O.O.', '.OOO.', 'OOXOO', 'O#O#O', 'OOOOO', '.OOO.'].forEach((l, q) => [...l].forEach((c, i) => { if (c === '.') return;
      const X = i - 2; if (c === '#') { o.poe(X, q, 0, 0); o.poe(X, q, 1, olho); } else o.poe(X, q, 0, c === 'X' ? 'basalto' : id);
      if (q > 1) { if (c !== '#') o.poe(X, q, 1, id); o.poe(X, q, 2, id); if (Math.abs(X) < 2) o.poe(X, q, 3, id); } }));
      if (chifre) for (const s of [-1, 1]) for (const [a, b, c] of [[3, 4, 1], [4, 4, 1], [5, 5, 1], [5, 6, 0]]) o.poe(s * a, b, c, chifre); });
  }
  kit.caveirinha = caveirinha;
  kit.membrana = membrana; kit.cipo = cipo; kit.brota = brota;

  // ============================================================ 5. ninho de aranhas ============================================================
  Reg.obra.ninho_aranhas = { r: 18, nasce: nasce(['outono', 'lume', 'pantano', 'umbral', 'cerejeiras'], 360, .5, 13), faz(o, ctx) { const { rng } = ctx;
    gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, 13, 18); for (let z = -14; z <= 14; z++) for (let x = -14; x <= 14; x++) if (Math.hypot(x, z) < 14 - rng() * 2) {
      const n = kit.ruido(x + 60, z + 60, 4.5, 11);
      kit.base(o, x, z, x, z, 0, n < .34 ? 'terra' : n < .5 ? 'terra_umbral' : n < .78 ? 'capim_umbral' : 'musgo', 6); }
    // árvores mortas grossas em arco, com teias entre elas
    const A = [[-9, -5], [9, -6], [-11, 4], [11, 4], [-5, 11], [6, 11]];
      const topos = A.map(([x, z]) => { const h = 11 + rng() * 4, p = [x * .55, h, z * .5 + 1];
      kit.tubo(o, [[x * 1.1, -1, z * 1.1], [x, h * .4, z], [x * .85, h * .75, z * .8], p], k => 1.7 - k * 1.1, 'tronco_umbral');
      for (let i = 0; i < 4; i++) { const a = rng() * 6.28;
      o.linha(x * .9, h * .6 + i, z * .85, x * .9 + Math.cos(a) * 4, h * .7 + i * 1.4, z * .85 + Math.sin(a) * 4, 'tronco_umbral'); } return p; });
    const fio = (a, b, cai = 1.5) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); for (let i = 0; i <= n; i++) { const k = i / n;
      o.se(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * 3.14) * cai, a[2] + (b[2] - a[2]) * k, 'teia'); } };
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (rng() < .75) fio(topos[i], topos[j], rng() * 3);
    // teia redonda gigante no fundo
    o.em(0, 7, 9, 0, () => { for (let r = 1; r <= 6; r += 1.6) for (let a = 0; a < 6.28; a += .5 / r) o.se(Math.cos(a) * r, Math.sin(a) * r, 0, 'teia');
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; for (let r = 0; r < 8; r++) o.se(Math.cos(a) * r, Math.sin(a) * r, 0, 'teia'); } });
    // casulos: pendurados e no chão
    for (let i = 0; i < 8; i++) { const [x, y, z] = topos[i % 6], X = Math.round(x + (rng() - .5) * 4), Z = Math.round(z + (rng() - .5) * 4),
      c = int(rng, 3, 5); for (let q = 0; q < c; q++) o.se(X, Math.round(y) - q, Z, 'teia');
      kit.bola(o, X, Math.round(y) - c - 1, Z, 1.4, 2.2, 'pano_branco', rng, .1); } for (let i = 0; i < 9; i++) { const a = rng() * 6.28, d = 4 + rng() * 6;
      const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d); if (z < -4 && Math.abs(x) < 3) continue;
      kit.bola(o, x, 1, z, 1 + rng() * .6, 1.2 + rng(), rng() < .3 ? 'cristal_verde' : 'pano_branco', rng, .1); }
    // toca com o tesouro
    for (let z = 4; z <= 13; z++) for (let x = -7; x <= 7; x++) { const h = 6.4 * Math.sqrt(Math.max(0, 1 - (x / 7.5) ** 2 - ((z - 9) / 5) ** 2));
      for (let y = 0; y <= h; y++) o.se(x, y, z, um(rng, ['rocha', 'terra_umbral', 'rocha_musgo'])); }
      for (let z = 3; z <= 11; z++) { const r = z < 6 ? 1.6 : 2.6;
      for (let x = -3; x <= 3; x++) for (let y = 1; y <= 3; y++) if (Math.hypot(x, (y - 1) * .9) <= r) o.poe(x, y, z, 0); }
      for (const [x, y, z] of [[-2, 3, 8], [2, 2, 7], [-1, 3, 5], [2, 1, 10]]) o.poe(x, y, z, 'teia'); kit.bau(o, 0, 1, 11, 'raro');
      o.poe(-2, 1, 10, 'cogumelo_lume'); o.poe(2, 1, 8, 'cogumelo_lume'); o.poe(-2, 1, 9, 'cristal_verde'); o.marca('luz_fx', 0, 2, 9, { tipo: 'magia' });
    o.marca('ninho', 0, 1, -2, { bicho: 'aranha', n: 4, r: 7 }); o.marca('ninho', 0, 1, 7, { bicho: 'aranha', n: 2, r: 3 });
      kit.espalha(o, rng, 3, 16, 70, ['cogumelo_lume', 'samambaia', 'broto_umbral', 'cogumelo', 'arbusto_seco']);
      kit.trilha(o, [[0, -6], [1, -12], [0, -17]], 2, ['terra_umbral', 'cascalho'], rng); kit.bau(o, -7, 1, -1, 'comum');
  }); } };

  // ============================================================ 6. navio voador caído ============================================================
  Reg.obra.navio_caido = { r: 28, nasce: nasce(['campos', 'dunas', 'canion', 'pilares', 'costa', 'boreal', 'brasas'], 560, .55, 20), faz(o, ctx) {
    const { rng } = ctx; gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, 19, 28); const s = int(rng, 1, 90);
    // sulco aberto pela queda, com a terra jogada para os lados
    for (let x = -27; x <= 20; x++) { const w = 3 + smooth(-26, -4, x) * 4; for (let z = -11; z <= 11; z++) { const d = Math.abs(z - Math.sin(x * .12)) / w;
      if (d > 1.7) continue; const c = alt(o, x, z); if (d < 1) { const p = Math.round((1 - d * d) * 2.2 * smooth(-27, -12, x) * (1 - smooth(8, 20, x)));
      if (p > 0) { for (let q = 0; q < p; q++) o.poe(x, c - q, z, 0); o.poe(x, c - p, z, um(rng, ['terra', 'terra', 'terra', 'cascalho']));
      } else o.poe(x, c, z, 'terra'); } else if (h01(x, 2, z, 3) < .6 && x < 14) { o.poe(x, c, z, 'terra');
      if (d < 1.4 && h01(x, 3, z, 3) < .6) o.poe(x, c + 1, z, um(rng, ['terra', 'cascalho', 'terra'])); } } }
    // u = comprimento (proa em +u), v = altura (convés em 0), w = largura. Casco, castelo de popa, aros do balão com pano rasgado
    const larg = u => 5.6 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 1) / (u > 1 ? 17.5 : 21), 2.4)), .62),
      env = u => Math.sqrt(Math.max(0, 1 - (u / 20.5) ** 2)), pano = u => ['pano_vermelho', 'pano_vermelho', 'pano_branco', 'pano_vermelho', 'pano_vermelho',
      'pano_dourado'][((Math.round(u) >> 1) + 60) % 6];
    const nave = (u, v, w) => {
      const a = Math.abs(w), U = Math.round(u), V = Math.round(v), W = Math.round(w);
        if (u > 15.5 && Math.abs(v - 2.4 - (u - 16) * .42) < .75 && a < .7) return u > 21.5 ? 'friso_dourado' : 'tabua_escura';
        if (u < -18.4 && u > -20.2) { const r = Math.hypot(v + .6, w), g = Math.atan2(v + .6, w) + r * .1;
        return r < 1.4 ? 'friso_dourado' : r < 5 && Math.abs(Math.sin(g * 2)) < .36 ? 'latao' : null; }
      if (v > 5.8) { const e0 = env(u); if (e0 < .3) return null;
        const dv = (v - 14.2) / (7.2 * e0), dw = w / (6.6 * e0), e = Math.hypot(dv, dw), g = Math.atan2(dv, dw);
        if (Math.abs(e - 1) * 6.8 * e0 < .72) { const resto = kit.ruido(u + 60, g * 5 + 60, 4, s); if (resto > .83) return null;
        if (Math.abs(((u + 39) % 6.5) - 3.25) < .55) return 'latao'; if (Math.abs(Math.sin(g * 3)) < .13) return 'tabua_escura';
        return kit.ruido(u * 1.1 + 90, g * 4 + 90, 4, s + 3) > .52 ? pano(u) : null; } if (a < .7 && Math.abs(u) % 6.5 < .6 && v < 7.5) return 'corrente';
        return null; }
      if (a < .8 && v < -4.6 && v > -6.4 && u < 14 && u > -16) return 'latao_rebite';
        const cast = u < -8.5, alto = cast ? 5.6 : 2.4, hw = larg(u) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp(-v, 0, 5.2) / 5.5,
        2.2))) + (cast && v > 1 ? .5 : 0); if (v > alto || v < -5.3 || a > hw) return null;
        const rombo = Math.hypot(u - 5, (v + 2.6) * 1.05) < 3.3 + kit.ruido(u * 3 + 50, v * 3 + 50, 3, s) * 1.6 && w < 0;
      if (a > hw - 1.35 || u < -17.6) { if (rombo) return 0; if (V === 1) return 'friso_dourado'; if (cast && V === 3 && U % 3 === 0) return 'janela';
        if (V >= 2 && !cast) return V === 2 && h01(U, V, W, 5) < .85 ? 'tabua_escura' : null; if (V <= -3) return U % 5 === 0 ? 'latao_rebite' : 'cobre_velho';
        return U % 5 === 0 ? 'tabua_escura' : 'tabua'; }
      if (V === 0) return Math.abs(u + 3) < 1.6 && a < 1.6 ? 0 : h01(U, 1, W, 6) < .04 ? 0 : 'tabua_clara'; if (V <= -4) return 'tabua_escura';
        if (cast && V === 5) return 'tabua_clara'; if (cast && u > -9.9) return a < 1 && v < 3.4 ? 0 : a > 1.8 && a < 3.2 && V === 3 ? 'janela' : 'tabua';
        return 0; };
    const P = kit.girado(o, 0, 5, 0, [-.2, .1, .09], [-21, -7, -8, 23, 22, 8], nave), poe = (u, v, w, id) => { const [x, y, z] = P(u, v, w);
      o.poe(x, y, z, id); return [x, y, z]; };
    // porão alcançável pelo rombo, com o tesouro; cabine com cama
    { const [x, y, z] = P(-6, -2.6, 0); o.caixa(x - 1, y - 1, z - 1, x + 1, y - 1, z + 1, 'tabua_escura'); o.limpa(x - 1, y, z - 1, x + 1, y + 1, z + 1);
      kit.bau(o, x, y, z, 'raro'); o.poe(x + 1, y, z + 1, 'caixote'); }
      for (const [u, v, w, b] of [[2, -.9, 1, 'lampiao'], [-11, 4, 0, 'lanterna_papel'], [-3, -.9, 2, 'lanterna_papel'], [9, -2.6, 1, 'barril'], [-13, .9, 2,
      'cama'], [-14, .9, -2, 'estante']]) poe(u, v, w, b);
    { const [x, , z] = P(5, -4, -2.4); for (let i = 0; i < 8; i++) for (let k = -1; k <= 1; k++) { const X = x + k, Z = z - i, c = alt(o, X, Z),
      h = Math.max(0, 1 - Math.max(0, i - 3) * .5); let g = c; while (o.pega(X, g, Z) === 0) g--;
      for (let y = g + 1; y <= Math.floor(h); y++) o.poe(X, y, Z, i < 3 ? 'tabua_escura' : 'terra'); if (h % 1) o.poe(X, Math.floor(h) + 1, Z, 'laje_madeira');
      for (let y = Math.ceil(h) + 1; y < Math.ceil(h) + 4; y++) o.poe(X, y, Z, 0); } }
    // motor arrancado, soltando faíscas
    { const y = alt(o, 13, -9); o.em(13, y + 1, -9, 0, () => { o.caixa(-1, -1, -1, 1, 1, 1, 'motor_eter'); o.poe(0, 2, 0, 'cano'); o.poe(1, 2, 0, 'cano');
      o.poe(-1, 2, -1, 'engrenagem'); o.poe(2, 0, 0, 'engrenagem'); o.poe(-2, 0, 1, 'latao_rebite'); o.marca('luz_fx', 0, 3, 0, { tipo: 'fagulha' }); }); }
      { const [x, y, z] = P(-17, 3, 0); o.marca('luz_fx', x, y + 2, z, { tipo: 'vapor' }); }
    // um pedaço do balão caído na relva e a carga espalhada
    for (let z = 9; z <= 18; z++) for (let x = -14; x <= 4; x++) { const d = ((x + 5) / 9) ** 2 + ((z - 13.5) / 4.6) ** 2 + (kit.ruido(x + 60, z + 60, 3,
      s) - .5) * .7; if (d > 1) continue; const c = alt(o, x, z), h = 1 + Math.round((1 - d) * 1.9 * kit.ruido(x + 20, z + 80, 3, s + 1));
      if (o.pega(x, c + h, z) <= 0) o.poe(x, c + h, z, pano(x)); if (h > 1 && o.pega(x, c + 1, z) <= 0) o.poe(x, c + 1, z, pano(x)); }
    for (let i = 0; i < 22; i++) { const a = rng() * 6.28, d = 12 + rng() * 11, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d * .8),
      y = alt(o, x, z); if (o.pega(x, y + 1, z) > 0 || o.pega(x, y, z) === 0) continue;
      o.poe(x, y + 1, z, um(rng, ['caixote', 'barril', 'caixote', 'laje_madeira', 'engrenagem', 'vaso'])); } kit.bau(o, 17, alt(o, 17, -3) + 1, -3, 'comum');
      o.marca('npc', 8, alt(o, 8, -14) + 1, -14, { papel: 'marinheiro', reino: 'zefira' }); fogo(o, 11, alt(o, 11, -14), -14);
      o.marca('ninho', -8, alt(o, -8, -13) + 1, -13, { bicho: 'automato', n: 2, r: 6 });
      o.marca('ninho', 14, alt(o, 14, 10) + 1, 10, { bicho: 'lobo', n: 2, r: 5 }); kit.espalha(o, rng, 18, 27, 60, ['relva_alta', 'arbusto_seco']);
  }); } };
  const fogo = (o, x, y, z) => { kit.disco(o, x, y, z, 1.3, 'cascalho'); o.poe(x, y + 1, z, 'braseiro'); o.marca('luz_fx', x, y + 2, z, { tipo: 'fogueira' });
    };

  // ============================================================ 7. dragão petrificado ============================================================
  Reg.obra.dragao_petrificado = { r: 28, nasce: nasce(['canion', 'brasas', 'geleiras', 'pilares', 'dunas', 'boreal'], 560, .55, 22), faz(o, ctx) {
    const { rng } = ctx; gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, 20, 26); const pele = (x, y, z) => { const n = kit.ruido(x + y + 200, z + 200, 5, 3);
      return h01(x, y, z, 8) < .07 ? 'rocha_musgo' : n < .56 ? 'rocha' : 'pedra_lisa';
      }, P = [[6, 1, -13], [13, 1.4, -8], [16, 2.2, 1], [12, 3.4, 10], [2, 4.6, 14], [-8, 5, 10], [-13, 6, 1], [-12, 10, -7], [-6, 15, -11], [0, 15, -13]],
      rs = [.7, 1.3, 2.2, 3.4, 4.6, 4.7, 3.8, 2.6, 2, 2], raio = k => { const q = k * 9, i = Math.min(8, q | 0); return lerp(rs[i], rs[i + 1], q - i); };
    kit.tubo(o, P, raio, pele); for (let i = 1; i < 42; i++) { const k = i / 42 * 9, a = Math.min(8, k | 0), f = k - a, x = lerp(P[a][0], P[a + 1][0], f),
      y = lerp(P[a][1], P[a + 1][1], f), z = lerp(P[a][2], P[a + 1][2], f), r = raio(k / 9);
      if (i % 2) o.linha(x, y + r, z, x * .97, y + r + 1 + r * .45, z * .97, 'basalto'); }
    // cabeça baixa, olhando quem chega
    o.em(2, 14, -15, 0, () => { o.esfera(0, 0, 0, 3, pele, false, 2.6); kit.tubo(o, [[0, 0, -1], [0, -.6, -4], [0, -1.6, -7.5]], k => 2.4 - k * 1, pele);
      kit.tubo(o, [[0, -2.4, 0], [0, -3.6, -3], [0, -4.4, -6]], k => 1.5 - k * .5, pele); for (const s of [-1, 1]) { o.poe(s * 2, 1, -3, 'runa_rubra');
      o.poe(s * 3, 1, -2, 'runa_rubra'); o.poe(s * 2, 2, -3, 'basalto');
      kit.tubo(o, [[s * 1.6, 2, 1], [s * 3.4, 4, 4], [s * 3.6, 7, 7.5]], k => 1.2 - k * .8, 'basalto');
      kit.tubo(o, [[s * 2.4, 0, 1], [s * 4.6, 0, 3.6]], k => .9 - k * .5, 'basalto');
      for (const z of [-7, -5, -3]) o.poe(s * 1, -3 - (z < -5 ? 0 : 0), z, 'osso'); o.poe(s, 0, -8, 'basalto'); } });
    // asa erguida com membrana rasgada e asa caída
    const J = [-13, 9, 2], c = [-21, 21, 6], d1 = [-15, 25, 16], d2 = [-4, 21, 21], d3 = [5, 13, 19];
      kit.tubo(o, [J, [-19, 14, 3], c], k => 1.6 - k * .6, pele);
      for (const d of [d1, d2, d3]) kit.tubo(o, [c, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + 1.5, (c[2] + d[2]) / 2], d], k => 1 - k * .5, 'pedra_lisa');
      membrana(o, c, d1, d2, 'rocha', .3, rng); membrana(o, c, d2, d3, 'rocha', .3, rng); membrana(o, c, d3, J, 'rocha', .26, rng);
      o.poe(-21, 22, 6, 'basalto'); o.poe(-22, 23, 5, 'basalto');
    kit.tubo(o, [[-8, 7, 13], [-15, 6, 19], [-21, 2, 15]], k => 1.4 - k * .5, pele);
      for (const d of [[-24, 1, 6], [-22, 1, 22], [-12, 1, 24]]) { kit.tubo(o, [[-21, 2, 15], d], .9, 'pedra_lisa'); }
      membrana(o, [-21, 3, 15], [-24, 1, 6], [-13, 5, 6], 'rocha', .34, rng); membrana(o, [-21, 3, 15], [-22, 1, 22], [-12, 1, 24], 'rocha', .3, rng);
    // patas
    for (const [a, b, e] of [[[-13, 5, -1], [-17, 5, -5], [-14, 1, -10]], [[-9, 4, 3], [-7, 5, -1], [-6, 1, -4]], [[9, 3, 10], [14, 5, 13], [17, 1, 9]]]) {
      kit.tubo(o, [a, b, e], k => 2 - k * .8, pele); for (const s of [-1, 0, 1]) { o.linha(e[0] + s, 1, e[2] - 1, e[0] + s * 2, 1, e[2] - 3, 'basalto'); } }
    // ninho com ouro e ovos
    kit.disco(o, 1, 0, 1, 7, 'terra'); for (let i = 0; i < 80; i++) { const a = rng() * 6.28, r = 5.4 + rng() * 1.8;
      o.linha(1 + Math.cos(a) * r, 1 + rng() * 1.6, 1 + Math.sin(a) * r, 1 + Math.cos(a + .5) * r, 1 + rng() * 1.8, 1 + Math.sin(a + .5) * r, um(rng,
      ['carvalho', 'tabua_escura', 'feno'])); } kit.disco(o, 1, 1, 1, 4.8, (x, y, z, d) => d < 4.8 ? (h01(x, 1, z, 4) < .22 ? 'bloco_ouro' : 'feno') : null);
      for (let y = 1; y <= 4; y++) for (let x = 0; x <= 2; x++) { o.poe(x, y, -5, 0); o.poe(x, y, -4, 0); o.poe(x, y, -6, 0); }
      o.caixa(0, 1, -5, 2, 1, -5, 'laje_madeira'); o.caixa(0, 1, -4, 2, 1, -4, 'feno');
      for (const [x, z] of [[1, 2], [3, 1], [0, 0]]) { o.poe(x, 2, z, 'ovo_dragao'); o.marca('segredo', x, 2, z); } kit.bau(o, -1, 2, 3, 'epico');
      o.poe(3, 2, 3, 'bloco_ouro'); o.poe(4, 2, 0, 'vaso'); o.poe(-2, 2, 1, 'bloco_ouro'); o.marca('luz_fx', 1, 3, 1, { tipo: 'fagulha' });
    o.marca('ninho', 2, 1, -9, { bicho: 'serpe', n: 2, r: 8 }); for (let i = 0; i < 10; i++) { const a = rng() * 6.28, d = 19 + rng() * 6;
      kit.pedra(o, Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d), 1 + rng() * 1.6, ['rocha', 'rocha_musgo', 'pedra_lisa'], rng); }
      for (const [x, z] of [[5, -9], [-3, -17], [9, -3], [-18, -12]]) { const y = alt(o, x, z); if (o.pega(x, y + 1, z) <= 0) { o.poe(x, y + 1, z, 'osso');
      if (rng() < .5) o.poe(x + 1, y + 1, z, 'osso'); } } brota(o, rng, -24, -16, 18, 22, 1, 24, .06, ['samambaia', 'relva_alta', 'flor_branca']);
  }); } };

  // ============================================================ 8. círculo de pedras rúnicas ============================================================
  Reg.obra.circulo_runico = { r: 15, nasce: nasce(null, 340, .5, 12), faz(o, ctx) {
    const { rng } = ctx, cor = um(rng, [['cristal_azul', 'ponta_azul'], ['cristal_roxo', 'ponta_roxa'], ['cristal_verde', 'cogumelo_lume']]);
    gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, 11, 14); for (let z = -11; z <= 11; z++) for (let x = -11; x <= 11; x++) { const d = Math.hypot(x, z); if (d > 11) continue;
      const a = Math.atan2(z, x), anel = Math.abs(d - 7.5) < .55 || Math.abs(d - 3.6) < .5, raio = Math.abs(Math.sin(a * 4)) * d < .6 && d > 3.6 && d < 7.5;
      kit.base(o, x, z, x, z, 0, anel || raio ? (h01(x, 1, z, 3) < .85 ? 'runa' : 'cantaria_musgo') : d < 8.4 && h01(x, 2, z,
      3) < .55 ? 'cantaria_musgo' : 'capim', 6); }
    const N = 10; for (let i = 0; i < N; i++) { const a = i / N * 6.283 - Math.PI / 2 + .314, x = Math.cos(a) * 9.4, z = Math.sin(a) * 9.4,
      h = 5 + h01(i, 1, 1, o.x + 5) * 2, cai = h01(i, 2, 1, o.x + 9) < .18;
      kit.girado(o, Math.round(x), cai ? 1 : 0, Math.round(z), [cai ? 1.5 : (rng() - .5) * .16, -a - Math.PI / 2, (rng() - .5) * .14], [-1, -1, -.6, 1, h, .6],
      (u, v, w) => Math.abs(v - 3) < .6 && Math.abs(u) < .6 ? 'runa' : VELHA(Math.round(u * 3), Math.round(v), i));
      if (!cai && i % 2 === 0 && i < N - 1) { const b = a + 6.283 / N;
      kit.girado(o, Math.round((x + Math.cos(b) * 9.4) / 2), 7, Math.round((z + Math.sin(b) * 9.4) / 2), [0, -(a + b) / 2 - Math.PI / 2, 0], [-4, -.4, -.8, 4,
      .6, .8], (u, v, w) => VELHA(Math.round(u), 7, i)); } }
    kit.disco(o, 0, 1, 0, 2.4, 'laje_pedra'); o.poe(0, 1, 0, 'cantaria'); o.poe(0, 2, 0, 'altar'); o.caixa(0, 6, 0, 0, 8, 0, cor[0]);
      o.poe(0, 9, 0, cor[1] === 'cogumelo_lume' ? cor[0] : cor[1]); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28;
      o.poe(Math.cos(a) * 3, 5 + i % 2 * 2, Math.sin(a) * 3, i % 2 ? cor[0] : 'runa'); } o.marca('luz_fx', 0, 4, 0, { tipo: 'magia' });
      o.marca('segredo', 0, 2, 0); kit.bau(o, 0, 1, 5, 'raro'); o.marca('ninho', 0, 1, -6, { bicho: 'golem', n: 1, r: 4 });
      brota(o, rng, -11, -11, 11, 11, 2, 9, .35, ['samambaia', 'relva_alta', 'flor_branca']);
      kit.espalha(o, rng, 3, 14, 80, ['relva_alta', 'lirio_lua', 'flor_azul', 'samambaia']);
  }); } };

  // ============================================================ 9. obelisco umbral ============================================================
  Reg.obra.obelisco_umbral = { r: 14, nasce: nasce(null, 420, .5, 10), faz(o, ctx) { const { rng } = ctx; gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, 7, 26);
      for (let z = -13; z <= 13; z++) for (let x = -13; x <= 13; x++) {
      const d = Math.hypot(x, z), veia = Math.abs(Math.sin(Math.atan2(z, x) * 2.5 + d * .35)); if (d > 13 || h01(x, 1, z, 9) > 1.35 - d / 12) continue;
      const y = alt(o, x, z); if (d < 7) kit.base(o, x, z, x, z, 0, veia < .16 && d > 2 ? 'cristal_roxo' : d < 4 ? 'tijolo_umbral' : 'capim_umbral', 6);
      else o.poe(x, y, z, veia < .1 ? 'cristal_roxo' : 'capim_umbral');
      if (d > 4 && h01(x, 2, z, 9) < .16) o.se(x, (d < 7 ? 0 : y) + 1, z, um(rng, ['broto_umbral', 'espinhos', 'broto_umbral'])); }
    const L = (v) => 2.4 - v * .075, par = (u, v, w, s) => { const l = L(s), a = Math.max(Math.abs(u), Math.abs(w));
      return a > l ? null : a > l - 1.2 && (Math.round(v) % 5 === 2) && Math.min(Math.abs(u), Math.abs(w)) < .6 ? 'cristal_roxo' : h01(Math.round(u),
      Math.round(v), Math.round(w), 4) < .25 ? 'obsidiana' : 'tijolo_umbral'; }; kit.disco(o, 0, 1, 0, 3.6, 'tijolo_umbral');
      kit.girado(o, 0, 1, 0, [0, 0, 0], [-3, 0, -3, 3, 8, 3], (u, v, w) => v > 7 + kit.ruido(u * 2 + 50, w * 2 + 50, 2, 3) * 2 - 1 ? null : par(u, v, w, v));
      kit.girado(o, 0, 12, 0, [.07, .4, .1], [-3, 0, -3, 3, 11, 3], (u, v, w) => v < kit.ruido(u * 2 + 20, w * 2 + 20, 2,
      6) * 2 ? null : v > 9 && Math.max(Math.abs(u), Math.abs(w)) > (11.5 - v) * .7 ? null : par(u, v, w, v + 9)); o.caixa(0, 9, 0, 0, 13, 0, 'cristal_roxo');
      for (const [x, y, z] of [[2, 10, 1], [-2, 11, -1], [1, 12, -2], [-1, 9, 2], [3, 12, -1]]) o.poe(x, y, z, rng() < .5 ? 'obsidiana' : 'cristal_roxo');
    for (const [x, z] of [[-8, -6], [8, -5], [-6, 8], [7, 7]]) { const y = Math.max(0, alt(o, x, z)); o.caixa(x, y, z, x, y + 3, z, 'obsidiana');
      o.poe(x, y + 4, z, 'ponta_roxa'); o.linha(x, y + 3, z, x * .22, 14, z * .22, 'corrente'); } o.marca('ninho', 0, 2, -5, { bicho: 'sombra', n: 4, r: 8 });
      o.marca('ninho', 4, 2, 4, { bicho: 'olho', n: 1, r: 6 }); o.marca('luz_fx', 0, 10, 0, { tipo: 'magia' }); kit.bau(o, 0, 2, 3, 'raro');
      o.poe(0, 1, 4, 'laje_pedra'); kit.arvore(o, -10, alt(o, -10, 2), 2, 'umbral', rng, 1); kit.arvore(o, 10, alt(o, 10, -1), -1, 'umbral', rng, .9);
  }); } };

  // ============================================================ 10. biblioteca enterrada ============================================================
  Reg.obra.biblioteca_enterrada = { r: 24, nasce: nasce(['dunas', 'canion'], 460, .6, 18), faz(o, ctx) { const { rng } = ctx; gira(o, rng, () => {
    const R = 13, B = -12, pr = (x, y, z) => h01(x, y, z, 5) < .1 ? 'arenito_c' : 'arenito_liso'; kit.loteDisco(o, 0, 0, R + 2, 15);
      for (let y = B - 1; y <= 0; y++) kit.disco(o, 0, y, 0, R + 1, (x, q, z, d) => d > R - .2 ? (y % 6 === 0 ? 'arenito_entalhado' : pr(x, y,
      z)) : y < B ? 'arenito_liso' : 0);
      kit.disco(o, 0, B, 0, R - .2, (x, y, z,
      d) => Math.abs(d - 9) < .6 || Math.abs(d - 4) < .5 ? 'friso_dourado' : (x + z) & 1 ? 'azulejo_safira' : 'arenito_liso');
    // galerias em anel e estantes embutidas
    for (const y of [-6, 0]) kit.disco(o, 0, y, 0, R - .2, (x, q, z, d) => d > R - 1.4 ? 'arenito_entalhado' : 'tabua_escura', 8.6);
      for (const y0 of [B, -6]) for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, x = Math.round(Math.cos(a) * (R - .9)),
      z = Math.round(Math.sin(a) * (R - .9)); const col = (Math.round(a * 180 / 3.1416 / 4) % 6) === 0;
      for (let y = y0 + 1; y <= y0 + 4; y++) o.poe(x, y, z, col ? 'arenito_entalhado' : 'estante'); o.poe(x, y0 + 5, z, 'arenito_entalhado'); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, x = Math.round(Math.cos(a) * 8.6), z = Math.round(Math.sin(a) * 8.6);
      o.caixa(x, B + 1, z, x, 5, z, 'coluna'); } for (const y of [-5, 1]) for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283;
      o.se(Math.round(Math.cos(a) * 8.7), y, Math.round(Math.sin(a) * 8.7), 'cerca'); }
    kit.caracol(o, 0, 0, B, 0, 9.4, 11.4, 12, 'laje_madeira', 'tabua_escura', -Math.PI / 2 + .5);
    // cúpula meio engolida pela areia, com um rombo
    kit.cupula(o, 0, 1, 0, R + .6, (x, y, z) => (Math.round(Math.atan2(z, x) * 5) + 40) % 4 === 0 ? 'friso_dourado' : 'azulejo_safira', 10.5);
      kit.disco(o, 0, 1, 0, R + 1, 'arenito_entalhado', R - .6);
      for (let y = 2; y < 13; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (Math.hypot(x - 7, (y - 9) * 1.2,
      z - 4) < 4.6 + kit.ruido(x + y + 90, z + 90, 2, 2) * 1.8) o.poe(x, y, z, 0); o.poe(0, 12, 0, 'friso_dourado'); o.poe(0, 13, 0, 'friso_dourado');
    for (let z = -20; z <= 20; z++) for (let x = -20; x <= 20; x++) { const d = Math.hypot(x, z); if (d < R - 1 || d > 20) continue;
      const c = alt(o, x, z), lado = Math.max(0, Math.cos(Math.atan2(z - 0, x) - .9)), h = Math.round((6 * lado + 1.4 * kit.ruido(x + 60, z + 60, 6,
      4)) * (1 - Math.abs(d - R - .8) / 7.2)); for (let y = c + 1; y <= h; y++) if (o.pega(x, y, z) <= 0 || d > R + .4) o.poe(x, y, z, 'areia'); }
      for (let y = 6; y >= B; y--) { const r = y > -6 ? 1.2 : 1.2 + (-6 - y) * .55;
      kit.disco(o, 7, y, 4, r, y > B + 3 ? (h01(1, y, 1, 1) < .9 ? 'areia' : 'areia') : 'areia'); }
    // porta: pórtico na frente, direto na galeria de cima
    kit.base(o, -3, -R - 5, 3, -R + 1, 0, 'arenito_liso'); o.caixa(-3, 1, -R - 3, 3, 7, -R + 2, (x, y, z) => Math.abs(x) >= 2 || y > 4 ? pr(x, y, z) : 0);
      o.caixa(-3, 8, -R - 3, 3, 8, -R + 1, 'arenito_entalhado'); o.caixa(-2, 9, -R - 3, 2, 9, -R, 'friso_dourado');
      for (const x of [-2, 2]) { o.caixa(x, 1, -R - 4, x, 4, -R - 4, 'coluna'); o.poe(x, 5, -R - 4, 'braseiro'); } o.poe(0, 6, -R - 3, 'mesa_runas');
      o.poe(-1, 5, -R - 3, 'azulejo_safira'); o.poe(1, 5, -R - 3, 'azulejo_safira'); o.poe(0, 5, -R - 3, 'azulejo_safira'); o.limpa(-1, 1, -R + 1, 1, 4, -9);
    // astrolábio central e mesas de leitura
    kit.disco(o, 0, B + 1, 0, 2.6, 'laje_branca'); kit.disco(o, 0, B + 1, 0, 1.6, 'marmore_polido'); o.poe(0, B + 2, 0, 'coluna');
      o.esfera(0, B + 6, 0, 2, 'cristal_azul'); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283;
      o.poe(Math.cos(a) * 4, B + 6 + Math.sin(a) * 1.6, Math.sin(a) * 4, 'friso_dourado');
      o.poe(Math.cos(a) * 1.6, B + 6 + Math.sin(a) * 3.8, Math.cos(a) * -3.4, 'friso_dourado'); }
      for (const a of [.9, 2.4, 3.9, 5.4]) { const x = Math.round(Math.cos(a) * 6.4), z = Math.round(Math.sin(a) * 6.4); if (x > 3 && z > 0) continue;
      o.poe(x, B + 1, z, 'tabua_escura'); o.poe(x + 1, B + 1, z, 'tabua_escura'); o.poe(x, B + 2, z, 'lampiao'); o.poe(x, B + 1, z + 1, 'laje_escura'); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .5; o.poe(Math.cos(a) * 9.6, -1, Math.sin(a) * 9.6, 'lanterna_papel');
      o.poe(Math.cos(a) * 9.6, -7, Math.sin(a) * 9.6, 'lanterna_azul'); }
    kit.bau(o, -5, B + 1, 6, 'epico'); kit.bau(o, -11, -5, 0, 'raro'); o.poe(-4, B + 1, 7, 'mesa_runas');
      o.marca('npc', 10, 1, -2, { papel: 'sabio', reino: 'miragem' }); o.marca('ninho', 0, B + 1, -5, { bicho: 'escorpiao', n: 3, r: 6 });
      o.marca('ninho', 0, B + 1, 7, { bicho: 'esqueleto', n: 2, r: 4 }); o.marca('segredo', 0, B + 3, 0); o.marca('luz_fx', 0, B + 6, 0, { tipo: 'magia' });
      kit.arvore(o, -17, alt(o, -17, -8), -8, 'palmeira', rng); for (let i = 0; i < 6; i++) { const a = 3 + rng() * 2.4;
      kit.pedra(o, Math.round(Math.cos(a) * 19), Math.round(Math.sin(a) * 19), 1 + rng(), ['arenito_c', 'arenito_liso'], rng); }
  }); } };

  // ============================================================ 11. castelo em ruínas ============================================================
  Reg.obra.castelo_ruinas = { r: 32, nasce: nasce(['campos', 'costa', 'outono', 'boreal', 'umbral'], 520, .6, 26), faz(o, ctx) {
    const { rng } = ctx, R = 20, s0 = int(rng, 1, 90); gira(o, rng, () => {
    kit.lote(o, -R - 3, -R - 3, R + 3, R + 3, 26);
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) kit.base(o, x, z, x, z, 0, h01(x, 1, z, 3) < .3 ? 'cascalho' : kit.ruido(x + 80, z + 80, 5,
      s0) < .5 ? 'cantaria_musgo' : 'capim', 8);
    const corte = (x, z, H) => H * (.42 + .85 * kit.ruido(x + 200, z + 200, 5, s0)), par = (x, y, z) => VELHA(x, y, z);
    // muralhas com caminho de ronda e ameias, comidas pelo tempo
    for (let i = -R; i <= R; i++) for (const [x, z, dx, dz] of [[i, -R, 0, 1], [i, R, 0, -1], [-R, i, 1, 0], [R, i, -1, 0]]) {
      const h = Math.min(9, corte(x, z, 10)); if (z === -R && Math.abs(i) < 3) continue;
      for (let k = 0; k < 3; k++) for (let y = 0; y <= Math.min(h, k === 0 ? 9 : 7); y++) {
      if (k && k < 2 && y < 7 && y > 0 && Math.abs(i) < R - 5 && i % 6 === 0) { } kit.base(o, x + dx * k, z + dz * k, x + dx * k, z + dz * k, 0, par);
      o.poe(x + dx * k, y, z + dz * k, y === 7 && k ? 'pedra_lisa' : par(x + k, y, z)); } if (h >= 9 && i % 2 === 0) o.poe(x, 10, z, 'cantaria');
      if (h > 5 && (i + 40) % 8 === 0) { o.caixa(x, 3, z, x + dx * 2, 4, z + dz * 2, 0); } }
    // quatro torres, uma tombada
    const caida = int(rng, 1, 3); [[-R, -R], [R, -R], [R, R], [-R, R]].forEach(([x, z], i) => { const H = i === caida ? 6 : 15 + i % 2 * 4;
      kit.loteDisco(o, x, z, 5, 24); kit.baseDisco(o, x, z, 5, 0, par); for (let y = 1; y <= H + 3; y++) kit.disco(o, x, y, z, 4.8, (a, q, b, d) => {
      if (y > H - 4 && y > (H - 4) + 9 * kit.ruido(a + 60, b + 60 + i * 20, 3, s0 + i)) return d < 3.7 ? null : 0;
      return d > 3.6 ? (y % 6 === 0 ? 'pedra_lisa' : par(a, y, b + i)) : 0; }); if (i !== caida) { kit.disco(o, x, 7, z, 3.7, 'tabua_escura');
      kit.disco(o, x, 13, z, 3.7, (a, y, b) => kit.ruido(a + 9, b + 30, 3, s0) < .35 ? null : 'tabua_escura');
      kit.caracol(o, x, z, 0, 7, 1.6, 3.6, 7, 'laje_pedra', 'cantaria', Math.atan2(-z, -x) + .5); const dx = -Math.sign(x), dz = -Math.sign(z);
      for (let s = 1; s <= 5; s++) for (const [y0] of [[1], [8]]) for (let q = 0; q < 3; q++) { o.poe(x + dx * s, y0 + q, z + dz * (y0 > 1 ? 1 : 2), 0);
      if (y0 > 1) o.poe(x + dx * 1, y0 + q, z + dz * s, 0); } for (let y = 8; y <= 12; y++) o.poe(x, y, z + 0, 'escada_mao'), o.poe(x - 1, y, z, 'cantaria');
      o.poe(x, 13, z, 'escada_mao'); o.poe(x + 2, 4, z + 3 * Math.sign(-z), 'janela');
      if (i === (caida + 1) % 4 || i === 0) kit.bau(o, x + 1, 14, z - 1, 'raro'), o.poe(x + 1, 13, z - 1, 'tabua_escura');
      } else { const a0 = Math.atan2(z, x) + 3.1;
      kit.girado(o, Math.round(x + Math.cos(a0) * 5), 3, Math.round(z + Math.sin(a0) * 5), [0, -a0, -1.45], [-4, 0, -4, 4, 12, 4], (u, v, w) => {
      const d = Math.hypot(u, w);
      return d < 4 && d > 2.8 && kit.ruido(u * 2 + 40, v + w + 50, 3, 7) > .3 ? par(Math.round(u), Math.round(v), Math.round(w)) : null; }); } });
    // portão
    for (const x of [-4, 4]) { kit.base(o, x - 1, -R - 2, x + 1, -R + 2, 0, par); o.caixa(x - 1, 1, -R - 2, x + 1, 11, -R + 2, par);
      o.poe(x, 5, -R - 3, 'estandarte_solaria'); o.poe(x, 4, -R - 3, 'estandarte_solaria');
      for (const [a, b] of [[-1, -2], [1, -2], [-1, 2], [1, 2]]) if (rng() < .8) o.poe(x + a, 12, -R + b, 'cantaria'); }
      o.caixa(-2, 7, -R - 1, 2, 10, -R + 1, (x, y, z) => y > 8 && h01(x, y, z, 4) < .4 ? null : par(x, y, z)); o.poe(0, 8, -R - 1, 'estatua');
      for (let x = -2; x <= 2; x++) if (x !== 0 && Math.abs(x) !== 1) o.caixa(x, 5, -R, x, 6, -R, 'grade_ferro');
      o.caixa(-2, 0, -R - 3, 2, 0, -R + 6, 'cantaria_rachada');
    // torre de menagem aberta de um lado
    o.em(0, 0, 9, 0, () => { const W = 7, H = 16;
      o.oca(-W, 0, -W, W, H, W, (x, y, z) => { const q = H * (.55 + .6 * kit.ruido(x + 70, z + 170, 4, s0 + 5)) - (x > 2 && z < 0 ? 7 : 0);
      return y > q ? 0 : (Math.abs(x) === W && Math.abs(z) === W) ? 'pedra_lisa' : y % 5 === 3 && (x + z + 40) % 4 === 0 ? (y < 5 ? 'vitral' : 0) : par(x, y,
      z); }, 'pedra_lisa');
      for (const y of [5, 10]) o.caixa(-W + 1, y, -W + 1, W - 1, y, W - 1, (x, q, z) => kit.ruido(x + 20, z + 20 + y, 3.5,
      s0) < (y === 5 ? .3 : .42) && z < 4 ? null : 'tabua_escura'); for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) { const x = -W + 2 + i;
      for (const z of [W - 1 - f * 0]) { const X = f ? -x - 0 : x; o.poe(X, f * 5 + 1 + i, z, f ? 'escada_madeira_1' : 'escada_madeira_0');
      if (i < 4) o.poe(X, f * 5 + 5, z, 0); if (i > 0) o.caixa(X, f * 5 + 1, z, X, f * 5 + i, z, 'tabua'); } } o.limpa(-1, 1, -W, 1, 4, -W);
      for (const x of [-2, 2]) o.caixa(x, 1, -W, x, 4, -W, 'pedra_lisa'); o.caixa(0, 1, -W + 1, 0, 1, 2, 'tapete'); o.caixa(-2, 1, 3, 2, 1, 5, 'laje_pedra');
      o.poe(0, 1, 5, 'estatua'); o.poe(0, 2, 5, 'laje_pedra'); o.poe(-1, 2, 5, 'estatua'); o.poe(1, 2, 5, 'estatua'); o.poe(0, 1, 4, 'tapete');
      for (const x of [-4, 4]) { o.caixa(x, 1, -2, x, 4, -2, 'coluna'); o.caixa(x, 1, 2, x, x < 0 ? 4 : 2, 2, 'coluna'); } o.poe(-3, 1, 5, 'braseiro');
      o.poe(3, 1, 5, 'braseiro'); kit.bau(o, 5, 11, 5, 'epico'); o.caixa(1, 10, 4, 6, 10, 5, 'tabua_escura');
      o.marca('ninho', 0, 1, 0, { bicho: 'cavaleiro_umbral', n: 1, r: 4 }); o.marca('ninho', 0, 6, 4, { bicho: 'esqueleto', n: 2, r: 4 }); });
    // pátio
    o.em(-10, 0, -6, 0, () => { kit.disco(o, 0, 1, 0, 2.2, 'cantaria', 1.2); kit.disco(o, 0, 0, 0, 1.3, 'agua'); kit.disco(o, 0, -1, 0, 1.3, 'agua'); });
      o.em(10, 0, -8, 0, () => { o.caixa(-1, 1, -1, 1, 2, 1, 'pedra_lisa'); o.caixa(0, 3, 0, 0, 4, 0, 'estatua'); o.poe(2, 1, 2, 'estatua');
      o.poe(-1, 3, 0, 'estatua'); }); kit.arvore(o, 11, 0, 1, 'carvalho', rng, 1.6); kit.arvore(o, -12, 0, 5, 'dourado', rng, 1.1);
      for (let i = 0; i < 8; i++) kit.pedra(o, int(rng, -14, 14), int(rng, -14, -2), .9 + rng() * .5, ['cantaria_musgo', 'cantaria_rachada'], rng);
      o.marca('ninho', 0, 1, -8, { bicho: 'esqueleto', n: 3, r: 7 }); o.marca('ninho', -10, 1, 0, { bicho: 'goblin', n: 2, r: 5 });
      kit.bau(o, -15, 1, 15, 'comum');
    brota(o, rng, -R - 5, -R - 5, R + 5, R + 5, 1, 24, .24, ['relva_alta', 'samambaia', 'flor_branca', 'flor_amarela']);
      for (let i = 0; i < 90; i++) { const t = int(rng, -R, R), s = rng() < .5 ? -1 : 1, y = int(rng, 4, 8), X = rng() < .5;
      const x = X ? t : s * (R + 1), z = X ? s * (R + 1) : t; if (o.pega(X ? t : s * R, y, X ? s * R : t) > 0) cipo(o, x, y, z, int(rng, 2, 5)); }
      kit.trilha(o, [[0, -R - 3], [1, -R - 6], [0, -29]], 3.4, ['caminho', 'cascalho', 'cantaria_rachada'], rng);
      kit.espalha(o, rng, 3, 30, 130, ['relva_alta', 'flor_amarela', 'samambaia', 'flor_branca']);
  }); } };

  // ============================================================ 12. ilha flutuante com templo ============================================================
  Reg.obra.ilha_templo = { r: 32, nasce: { dims: ['auren'], biomas: null, grade: 420, chance: .5, plano: 0, aereo: [128, 178] }, faz(o, ctx) {
    const { rng } = ctx, s = int(rng, 1, 900); gira(o, rng, () => {
    const miolo = (x, y, z, q) => q < 3 ? 'pedra_ceu' : h01(x, y, z, 2) < .06 ? 'cristal_azul' : h01(x, y, z, 5) < .4 ? 'rocha' : 'pedra_ceu',
      topo = 'capim_ceu', h = kit.ilha(o, 0, 0, 0, 18, 19, topo, miolo, s, 1.2); const A = (x, z) => h(x, z) ?? 0;
    for (const [x, y, z, R, p] of [[22, 5, -9, 5, 7], [-21, -4, 10, 6, 8], [-19, 8, -14, 4, 6], [15, -7, 20, 4.4, 6]]) {
      const g = kit.ilha(o, x, y, z, R, p, topo, miolo, s + x, .6); const t = g(x, z);
      if (R > 4.2) kit.arvore(o, x, t, z, um(rng, ['cerejeira', 'astral']), rng, .8); else { o.caixa(x, t + 1, z, x, t + 3, z, 'coluna');
      o.poe(x, t + 4, z, 'cristal_azul'); o.poe(x, t + 5, z, 'ponta_azul'); } }
    // templo redondo de mármore, com um lado desabado
    kit.loteDisco(o, 0, 2, 9, 18, 0); kit.disco(o, 0, 0, 2, 9, 'marmore'); kit.disco(o, 0, 1, 2, 8.4, 'laje_branca');
      kit.disco(o, 0, 1, 2, 7.4, 'marmore_polido'); kit.disco(o, 0, 1, 2, 3, (x, y, z, d) => d > 2 ? 'friso_dourado' : 'azulejo_safira');
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, x = Math.round(Math.cos(a) * 6.6), z = 2 + Math.round(Math.sin(a) * 6.6),
      q = i === 0 ? 3 : i === 1 ? 5 : 8; o.caixa(x, 2, z, x, q, z, 'coluna'); if (q === 8) o.poe(x, 2, z, 'marmore_polido'); }
    const cai = (x, z) => x > 1 && z > 0 && x + z * .8 > 6 + kit.ruido(x + 50, z + 50, 2, s) * 4;
      kit.disco(o, 0, 9, 2, 8, (x, y, z) => cai(x, z) ? null : 'marmore_polido', 5.2);
      kit.disco(o, 0, 10, 2, 7.6, (x, y, z) => cai(x, z) ? null : 'friso_dourado', 5.4);
      kit.cupula(o, 0, 10, 2, 7.2, (x, y, z) => cai(x, z) ? 0 : Math.abs(Math.round(Math.atan2(z, x) * 4)) % 3 === 0 ? 'marmore_polido' : 'azulejo_safira', 6);
      o.poe(0, 17, 2, 'friso_dourado'); o.poe(0, 18, 2, 'cristal_azul'); o.caixa(-1, 1, -8, 1, 1, -7, 'laje_branca'); o.caixa(-1, 0, -9, 1, 0, -8, 'marmore');
    o.poe(0, 2, 2, 'marmore_polido'); kit.viagem(o, 0, 2, -4, ctx.lugar ? ctx.lugar.key : o.id); o.poe(0, 2, 3, 'altar'); kit.bau(o, 0, 2, 5, 'epico');
      o.esfera(0, 6, 2, 1, 'luz_cristal'); o.marca('luz_fx', 0, 5, 2, { tipo: 'magia' }); for (const x of [-3, 3]) o.poe(x, 2, -2, 'braseiro');
      for (const [x, y, z] of [[7, 1, 8], [9, 1, 6], [6, 2, 9]]) o.poe(x, A(x, z) + y, z, 'coluna');
    // riacho que cai no vazio, com névoa
    const riacho = []; for (let i = 0; i < 24; i++) { const x = -7 - i * .55, z = 4 + Math.sin(i * .5) * 1.6 + i * .28;
      riacho.push([Math.round(x), Math.round(z)]); } kit.disco(o, -8, A(-8, 3), 3, 2.6, 'agua'); kit.disco(o, -8, A(-8, 3) - 1, 3, 2.6, 'pedra_ceu');
      let fim = null; for (const [x, z] of riacho) for (const d of [0, 1]) { const y = h(x, z + d); if (y === null) continue;
      for (let q = 1; q < 4; q++) o.poe(x, y + q, z + d, 0); o.poe(x, Math.min(y, 0), z + d, 'agua');
      if (o.pega(x, Math.min(y, 0) - 1, z + d) > 0) o.poe(x, Math.min(y, 0) - 1, z + d, 'pedra_ceu'); fim = [x, z]; }
      if (fim) for (const d of [0, 1]) for (let q = 0; q > -26; q--) o.se(fim[0] - 1, q, fim[1] + d, 'agua');
      if (fim) o.marca('luz_fx', fim[0] - 1, -24, fim[1], { tipo: 'vapor' });
    // raízes e correntes penduradas, árvores, flores
    for (let i = 0; i < 26; i++) { const a = rng() * 6.28, d = 6 + rng() * 11, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d); let y = 2;
      while (y > -26 && o.pega(x, y, z) > 0 === false && y > -2) y--; while (y > -26 && o.pega(x, y, z) > 0) y--; if (y < -25) continue;
      const n = int(rng, 2, 6); for (let q = 0; q < n; q++) o.se(x, y - q, z, rng() < .3 ? 'folha_lume' : 'folha'); }
      kit.arvore(o, 11, A(11, -5), -5, 'cerejeira', rng, 1.2); kit.arvore(o, -11, A(-11, -6), -6, 'astral', rng, 1.1);
      kit.arvore(o, 5, A(5, 14), 14, 'cerejeira', rng, 1);
    for (let i = 0; i < 150; i++) { const a = rng() * 6.28, d = 3 + Math.sqrt(rng()) * 14, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d),
      y = h(x, z); if (y !== null && o.pega(x, y, z) === ID.capim_ceu && o.pega(x, y + 1, z) <= 0) o.poe(x, y + 1, z, um(rng, ['relva_alta', 'lirio_lua',
      'flor_azul', 'flor_branca', 'lavanda'])); } o.marca('ninho', 0, 6, -12, { bicho: 'arraia_celeste', n: 2, r: 14, manso: 1 });
      o.marca('ninho', 8, A(8, -9) + 1, -9, { bicho: 'serpe', n: 1, r: 7 }); o.marca('segredo', -21, -3, 10); o.marca('baleia', 0, 14, -26, {});
  }); } };

  // ============================================================ 13. jardim secreto ============================================================
  Reg.obra.jardim_secreto = { r: 19, nasce: nasce(['campos', 'cerejeiras', 'lume', 'cristal', 'outono', 'costa'], 420, .5, 16), faz(o, ctx) {
    const { rng } = ctx, s = int(rng, 1, 500); gira(o, rng, () => {
    // anel de rochedo que esconde tudo
    for (let z = -18; z <= 18; z++) for (let x = -18; x <= 18; x++) { const d = Math.hypot(x, z), n = kit.ruido(x + 100, z + 100, 4, s);
      if (d > 17.5) continue; const c = alt(o, x, z); if (d < 11 + n * 1.5) { kit.base(o, x, z, x, z, 0, 'capim', 8);
      for (let y = 1; y <= Math.max(10, c); y++) o.poe(x, y, z, 0);
      } else { const f = (d - 11 - n * 1.5) / 5.4, h = Math.round((9.5 + n * 4) * Math.sin(clamp(1.1 + f * 2.1, 0, 3.14)) + .5);
      for (let y = Math.min(0, c); y <= h; y++) o.poe(x, y, z, y === h ? (h01(x, 1, z, 4) < .7 ? 'musgo' : 'rocha_musgo') : h01(x, y, z,
      6) < .35 ? 'rocha_musgo' : 'rocha'); if (h > 3 && rng() < .3) o.poe(x, h + 1, z, um(rng, ['samambaia', 'relva_alta', 'folha'])); } }
    // passagem estreita entre as pedras, com luz no fim
    for (let z = -18; z <= -9; z++) { const c = Math.round(Math.sin(z * .55) * 1.4);
      for (let x = c - 1; x <= c + 1; x++) for (let y = 1; y <= 3; y++) if (!(y === 3 && Math.abs(x - c) === 1)) o.poe(x, y, z, 0);
      for (let x = c - 1; x <= c + 1; x++) o.poe(x, 0, z, 'cantaria_musgo'); } o.poe(-2, 3, -15, 'cogumelo_lume');
      for (const [z, y] of [[-13, 4], [-16, 4]]) { const c = Math.round(Math.sin(z * .55) * 1.4); o.poe(c, y, z, 'lanterna_azul');
      o.poe(c, y + 1, z, 'rocha_musgo'); } for (let x = -2; x <= 3; x++) cipo(o, x, 4, -19, 2);
    // árvore-lume antiga, espelho d'água, banco
    kit.arvore(o, 0, 0, 5, 'lume', rng, 2);
      for (let z = -6; z <= 3; z++) for (let x = -9; x <= 0; x++) { const d = Math.hypot((x + 4.5) / 3.8, (z + 1.5) / 3) + Math.sin(x * 1.3) * .08;
      if (d < 1) { o.poe(x, 0, z, 'agua'); o.poe(x, -1, z, d < .6 ? 'agua' : 'luz_cristal'); o.poe(x, -2, z, 'areia');
      if (rng() < .16) o.poe(x, 1, z, 'ninfeia'); } else if (d < 1.28) o.poe(x, 0, z, rng() < .5 ? 'rocha_musgo' : 'pedra_lisa'); }
      kit.trilha(o, [[1, -10], [3, -5], [3, 0], [1, 3]], 1.6, ['cantaria_musgo', 'pedra_lisa'], rng, .4, null);
      o.em(6, 0, -1, 0, () => { o.poe(0, 1, 0, 'laje_branca'); o.poe(0, 1, 1, 'laje_branca'); o.caixa(2, 1, -2, 2, 4, -2, 'coluna');
      o.caixa(2, 1, 3, 2, 4, 3, 'coluna'); o.caixa(2, 5, -3, 2, 5, 4, 'tabua_clara'); for (let z = -3; z <= 4; z++) { o.poe(2, 6, z, 'folha_cerejeira');
      if (z % 2) o.poe(1, 5, z, 'folha_cerejeira'); if (z % 3 === 0) o.poe(1, 4, z, 'folha_cerejeira'); } });
    for (const x of [-1, 1]) { o.poe(x * 5, 1, 7, 'marmore'); } o.caixa(-6, 1, 5, -6, 2, 5, 'estatua'); o.poe(-6, 3, 5, 'estatua'); o.poe(-7, 2, 5, 'estatua');
      o.poe(-5, 2, 5, 'lampiao'); o.poe(-5, 1, 5, 'estatua'); kit.bau(o, 0, 1, 8, 'raro'); o.marca('segredo', 0, 1, 2);
      o.marca('luz_fx', 0, 8, 4, { tipo: 'magia' }); o.marca('luz_fx', 4, 5, 0, { tipo: 'petala' });
      o.marca('ninho', 2, 1, -3, { bicho: 'borboleta', n: 5, r: 7, manso: 1 }); o.marca('ninho', 4, 1, 4, { bicho: 'lebre_lume', n: 3, r: 5, manso: 1 });
      o.marca('ninho', -3, 1, 6, { bicho: 'cervo_lume', n: 1, r: 4, manso: 1 });
    for (let i = 0; i < 230; i++) { const a = rng() * 6.28, d = Math.sqrt(rng()) * 11, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (o.pega(x, 0, z) === ID.capim && o.pega(x, 1, z) === 0) o.poe(x, 1, z, um(rng, ['flor_azul', 'flor_branca', 'lavanda', 'lirio_lua', 'flor_amarela',
      'relva_alta', 'cogumelo_lume', 'flor_vermelha'])); }
  }); } };

  // ============================================================ 14. robô gigante adormecido ============================================================
  Reg.obra.robo_adormecido = { r: 22, nasce: nasce(['lume', 'canion', 'campos', 'cerejeiras', 'pilares', 'brasas'], 560, .55, 17), faz(o, ctx) {
    const { rng } = ctx; gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, 16, 26); const M = (x, y, z) => { const n = kit.ruido(x + y * .7 + 200, z + 200, 5, 5); return n < .22 ? 'cobre' : 'cobre_velho';
      }, F = (u, v, w) => M(Math.round(u) + 20, Math.round(v), Math.round(w) + 20), junta = 'latao_rebite';
    // tronco recostado no barranco
    for (let z = 4; z <= 15; z++) for (let x = -12; x <= 12; x++) { const h = Math.round(9.5 * Math.sqrt(Math.max(0, 1 - (x / 12.5) ** 2)) * smooth(3, 9,
      z) * (1 - smooth(10, 16, z)) + kit.ruido(x + 50, z + 50, 4, 2) * 1.2);
      for (let y = 0; y <= h; y++) o.poe(x, y, z, y === h ? 'capim' : y > h - 3 ? 'terra' : 'rocha'); }
    kit.girado(o, 0, 3, 3, [.16, 0, .04], [-6, 0, -4, 6, 12, 4], (u, v, w) => { const a = Math.abs(u), f = v > 8 ? 6 : 4.6 + v * .16,
      d = 4.2 - Math.max(0, v - 9) * .5; if (a > f || Math.abs(w) > d || (a > f - 1 && Math.abs(w) > d - 1)) return null;
      if (a < f - 1.2 && Math.abs(w) < d - 1.2 && v > 1 && v < 11) return 0;
      if (w < -d + 1.2 && Math.hypot(u, v - 7) < 2.2) return Math.hypot(u, v - 7) < 1.3 ? 'motor_eter' : 'latao';
      if (Math.round(v) === 3 || Math.round(v) === 10) return 'latao';
      if (w < -d + 1.2 && a > 2.8 && a < 4.2 && Math.round(v) % 2 === 0 && v > 4 && v < 9) return 'ferro_placa'; return F(u, v, w); });
    // cabeça caída de lado, um olho ainda brilha
    kit.girado(o, 0, 16, 4, [-.16, .2, .14], [-6, -1, -5, 6, 9, 5], (u, v, w) => { const a = Math.abs(u);
      if (v < .5) return Math.hypot(u, w) < 2.6 ? junta : null;
      const e = v > 4 ? (u / 5.2) ** 2 + ((v - 4) / 4.6) ** 2 + (w / 4.8) ** 2 : (u / 5.2) ** 4 + (w / 4.8) ** 4;
      if (a > 4.6 && Math.hypot(v - 3.6, w) < 1.8) return 'latao'; if (e > 1) return null;
      if (w < -2.8 && v > 1.6 && v < 6) { const d = Math.hypot(a - 2.1, v - 3.8); if (d < 1.25) return u < 0 ? 'luz_cristal' : 'basalto';
      if (d < 2.1) return 'latao'; if (a < 4.4) return 'ferro_placa'; }
      if (w < -2.8 && v <= 1.6 && a < 2.6) return Math.round(u) % 2 ? 'ferro_placa' : 'latao'; return a < .7 && v > 4 ? 'latao' : F(u, v, w); });
      o.linha(-3, 24, 5, -5, 28, 6, 'latao'); o.poe(-5, 29, 6, 'cristal_verde');
    // braços e pernas
    const memb = (P, r) => { kit.tubo(o, P, r, (x, y, z) => M(x, y, z));
      for (const p of P.slice(0, -1)) o.esfera(Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), 2.4, junta); };
      memb([[-8, 13, 5], [-12, 8, 1], [-10, 2.4, -7]], 1.9); memb([[8, 13, 5], [13, 8, 4], [14, 2.6, -3]], 1.9);
      memb([[-4, 3.4, 0], [-6, 6.4, -8], [-6, 2, -14]], 2.3); memb([[4, 3, 0], [6, 3, -8], [7, 2.6, -15]], 2.3);
      for (const [x, z] of [[-6, -15], [7, -16]]) { o.caixa(x - 2, 1, z - 3, x + 2, 2, z + 1, M); o.caixa(x - 2, 3, z - 1, x + 2, 4, z + 1, M);
      o.caixa(x - 2, 1, z - 4, x + 2, 1, z - 4, 'latao'); }
    // mão aberta com um jardinzinho e outra apoiada
    o.caixa(-13, 1, -11, -8, 1, -7, M); for (const x of [-13, -11, -9]) o.caixa(x, 1, -14, x, x === -11 ? 1 : 2, -12, M); o.poe(-7, 2, -8, junta);
      o.caixa(-12, 2, -10, -9, 2, -8, 'capim');
      for (const [x, z, f] of [[-12, -10, 'flor_amarela'], [-10, -9, 'flor_branca'], [-11, -8, 'flor_azul'], [-9, -10, 'flor_vermelha'], [-9, -8,
      'lirio_lua']]) o.poe(x, 3, z, f); o.caixa(12, 0, -7, 16, 2, -4, M); for (const x of [12, 14, 16]) o.poe(x, 1, -8, M(x, 1, 2));
    // cabine no peito: escada de mão por trás da perna
    for (let y = 1; y <= 8; y++) { o.poe(2, y, -4, 0); } o.caixa(-2, 6, -1, 2, 6, 5, 'ferro_placa'); o.caixa(-2, 7, 0, 2, 9, 4, 0);
      o.poe(0, 7, 4, 'manometro'); o.poe(-1, 7, 4, 'manometro'); o.poe(1, 7, 4, 'engrenagem'); o.poe(0, 7, 2, 'laje_escura'); kit.bau(o, 2, 7, 3, 'raro');
      o.poe(-2, 7, 3, 'lampiao'); for (let y = 1; y <= 7; y++) { o.poe(-3, y, -5, 'escada_mao'); o.poe(-3, y, -4, 'cobre_velho'); }
      o.caixa(-3, 8, -5, -2, 9, 0, 0); o.caixa(-3, 7, -4, -2, 7, 0, 'latao_rebite'); o.poe(-3, 7, -5, 'escada_mao');
    // a natureza venceu
    kit.arvore(o, 9, 14, 6, 'cerejeira', rng, 1.15); for (let q = 12; q <= 14; q++) o.poe(9, q, 6, 'terra');
      brota(o, rng, -16, -20, 17, 15, 1, 25, .26, ['samambaia', 'relva_alta', 'flor_branca', 'flor_amarela', 'relva_alta', 'cogumelo_lume']);
      for (let i = 0; i < 60; i++) { const x = int(rng, -13, 14), z = int(rng, -9, 8), y = int(rng, 6, 19);
      if (o.pega(x, y, z) > 0 && o.pega(x, y, z - 1) <= 0) cipo(o, x, y, z - 1, int(rng, 2, 6)); }
    o.marca('luz_fx', 0, 10, -4, { tipo: 'magia' }); o.marca('segredo', 0, 7, 1); o.marca('ninho', 0, 1, -10, { bicho: 'raposa', n: 2, r: 6, manso: 1 });
      o.marca('ninho', 3, 1, -6, { bicho: 'passaro', n: 4, r: 8, manso: 1 }); kit.trilha(o, [[0, -8], [1, -14], [0, -21]], 1.8, ['caminho', 'musgo'], rng);
      kit.espalha(o, rng, 6, 21, 150, ['relva_alta', 'flor_branca', 'flor_amarela', 'samambaia', 'flor_azul']);
  }); } };

  // ============================================================ 15. espada cravada na pedra ============================================================
  Reg.obra.espada_na_pedra = { r: 17, nasce: nasce(null, 460, .5, 14), faz(o, ctx) {
    const { rng } = ctx, [gema, fita] = um(rng, [['cristal_azul', 'pano_azul'], ['cristal_rosa', 'pano_vermelho'], ['cristal_verde', 'pano_verde']]);
    gira(o, rng, () => {
    kit.loteDisco(o, 0, 0, 13, 30); for (let z = -15; z <= 15; z++) for (let x = -15; x <= 15; x++) { const d = Math.hypot(x, z) + (h01(x, 1, z, 3) - .5);
      if (d > 15 || Math.abs(x) > 14 || Math.abs(z) > 14) continue;
      const c = alt(o, x, z), h = d < 9 ? Math.round(-2.6 * (1 - (d / 9) ** 2)) : d < 13 ? Math.round(2 * Math.sin((d - 9) / 4 * 3.14)) : null;
      if (h === null) { if (rng() < .3) o.poe(x, c, z, 'cascalho'); continue; } const t = c + h;
      for (let y = t + 1; y <= Math.max(c, t) + 3; y++) o.poe(x, y, z, 0); const rach = Math.abs(Math.sin(Math.atan2(z, x) * 3.5 + d * .2)) * d < .7 && d < 11;
      for (let y = t; y > Math.min(c, t) - 2; y--) o.poe(x, y, z, y === t && rach ? gema : d > 9 ? um(rng, ['rocha', 'capim', 'cascalho',
      'rocha_musgo']) : um(rng, ['cascalho', 'rocha', 'pedra_lisa'])); }
    // passagem na borda da cratera
    for (let z = -14; z <= -4; z++) for (let x = -1; x <= 1; x++) { const d = -z, t = d < 9 ? Math.round(-2.6 * (1 - (d / 9) ** 2)) : 0, y = alt(o, x, z) + t,
      v = d < 9 ? -2.6 * (1 - (d / 9) ** 2) : 0; for (let q = 1; q < 6; q++) o.poe(x, y + q, z, 0); o.poe(x, y, z, 'pedra_lisa');
      if (t - v < -.2) o.poe(x, y + 1, z, 'laje_pedra'); }
    // pedestal de rocha e a lâmina
    for (let y = -3; y <= 3; y++) kit.disco(o, 0, y, 0, 4.6 - (y + 3) * .5, (x, q, z) => h01(x, y, z, 5) < .3 ? 'rocha_musgo' : 'rocha'); const T0 = 21;
      kit.girado(o, 0, 0, 0, [.07, .35, .09], [-6, 0, -1.6, 6, T0 + 12, 1.6], (u, v, w) => { const a = Math.abs(u), e = Math.abs(w);
      if (v < T0) { const l = v < 3 ? 2.6 : 2.6; if (a > l || e > 1.1) return null;
      if (a < .6 && Math.round(v) % 4 !== 0) return v > 5 && v < T0 - 2 ? 'runa' : 'ferro_placa'; return a > l - 1 ? 'marmore_polido' : 'bloco_mitril'; }
      if (v < T0 + 2) { const g = 5.6 - (v - T0) * .4; if (a > g || e > 1.5) return null;
      return a < 1.4 ? (a < .8 ? gema : 'bloco_ouro') : a > 4.4 ? 'friso_dourado' : 'bloco_ouro'; }
      if (v < T0 + 8) return a <= .9 && e <= .9 ? (Math.round(v) & 1 ? 'laca' : fita) : null;
      return Math.hypot(u, v - T0 - 9, w) < 1.6 ? (Math.hypot(u, v - T0 - 9, w) < .8 ? gema : 'bloco_ouro') : null; });
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rng(), d = 6 + rng() * 2.5, y = 4 + rng() * 7, r = .9 + rng() * .8;
      o.esfera(Math.round(Math.cos(a) * d), Math.round(y), Math.round(Math.sin(a) * d), r, (x, q, z) => h01(x, q, z, 4) < .4 ? 'rocha_musgo' : 'rocha'); }
      o.poe(0, -2, -5, 'altar'); kit.bau(o, 4, -1, -3, 'epico'); o.poe(4, -2, -3, 'pedra_lisa'); for (let q = 0; q < 4; q++) o.poe(4, q, -3, q === 0 ? 0 : 0);
      o.poe(4, -1, -3, 'bau'); o.marca('segredo', 0, -2, -5); o.marca('luz_fx', 0, 6, -2, { tipo: 'magia' });
      o.marca('ninho', 0, 1, -9, { bicho: 'golem', n: 1, r: 5 }); kit.trilha(o, [[0, -13], [0, -15]], 2.4, ['cascalho', 'pedra_lisa'], rng);
      kit.espalha(o, rng, 11, 17, 60, ['relva_alta', 'flor_branca', 'flor_azul', 'relva_alta']);
      brota(o, rng, -4, -4, 4, 4, -2, 3, .3, ['relva_alta', 'flor_branca']);
  }); } };
})();
