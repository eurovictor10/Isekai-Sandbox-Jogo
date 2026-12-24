// Isekai Sandbox — lugares das outras dimensões: Abismo Rubro, Mar Astral e o Eco da Cidade.
'use strict';
(() => {
  const kit = Obra.kit; if (!kit || !kit.piso) { console.error('outros-mundos.js precisa de vilas.js e arenas.js antes'); return; }
  const { um, int, alt, h01, mistura } = kit, TAU = 6.283185;

  // ============================================================ Abismo: a chegada ============================================================
  const BAS = mistura('basalto', 'basalto', 'basalto', 'obsidiana', 'rocha_rubra');
  Reg.obra.chegada_abismo = { r: 24, faz(o, ctx) { const { rng } = ctx;
    kit.piso(o, 21, (x, z, d) => { const v = Math.abs(Math.sin(Math.atan2(z, x) * 3.5 + d * .28));
      return d < 4 ? 'tijolo_rubro' : Math.abs(d - 4.6) < .6 ? 'runa_rubra' : Math.abs(x) < 3 && z < 0 ? 'tijolo_rubro' : v < .09 && d > 7 ? 'lava' : h01(x, 0,
      z, 3) < .3 ? 'cinza' : h01(x, 0, z, 4) < .3 ? 'capim_rubro' : 'basalto'; }, 24);
    // o portão por onde se veio: arco de costelas em volta do véu rubro
    for (let i = 0; i < 2; i++) for (let x = -6; x <= 6; x++) { o.poe(x, 1 + i, 7 + i, 'escada_pedra_2'); if (i) o.poe(x, 1, 8, 'tijolo_rubro'); }
      o.caixa(-8, 1, 9, 8, 2, 15, BAS); o.caixa(-5, 2, 9, 5, 2, 14, 'tijolo_rubro');
      for (let y = 3; y <= 13; y++) for (let x = -6; x <= 6; x++) { const a = Math.abs(x), t = y > 8 ? Math.hypot(a, (y - 8) * .84) : a;
      if (t <= 4.4) o.poe(x, y, 12, 'portal_rubro');
      else if (t <= 5.7) for (let z = 11; z <= 13; z++) o.poe(x, y, z, (y + a) % 4 ? 'obsidiana' : 'runa_rubra'); }
    for (const c of [-1, 1]) for (let i = 0; i < 4; i++) kit.tubo(o, [[c * 7, 1, 11 + i], [c * (9 + i * 1.6), 8, 12 + i * .6], [c * (7 + i * 1.4),
      15 + i * 1.6, 12], [c * (2 + i), 18.6 + i * 1.8, 12 - i * .5]], k => 1.3 - k * .8, i % 2 ? 'basalto' : 'osso');
      kit.caveira(o, 0, 17, 11, 1.25, { olho: 'lava' }); o.marca('portal', 0, 3, 12, { dim: 'auren', lugar: 'portao_abismo' });
    // acampamento da última patrulha, estandartes rasgados, fungos
    for (const [x, z] of [[-5, -4], [5, -4], [-5, -12], [5, -12]]) { o.caixa(x, 1, z, x, 2, z, 'obsidiana'); o.poe(x, 3, z, 'braseiro'); }
      o.em(-12, 0, -2, 1, () => { for (let z = -2; z <= 2; z++) { const p = z & 1 ? 'pano_azul' : 'pano_branco';
      for (const s of [-1, 1]) { o.poe(3 * s, 1, z, p); o.poe(2 * s, 2, z, p); o.poe(s, 3, z, p); } o.poe(0, 4, z, p); }
      o.caixa(-2, 1, 2, 2, 2, 2, 'pano_azul'); o.poe(-1, 1, 1, 'cama'); o.marca('cama', -1, 1, 1, {}); o.poe(1, 1, 1, 'caixote'); o.poe(1, 1, 0, 'lampiao');
      }); o.poe(-8, 1, -5, 'braseiro'); o.marca('luz_fx', -8, 2, -5, { tipo: 'fogueira' }); o.marca('npc', -9, 1, -3, { papel: 'mercador', reino: 'solaria' });
      kit.ronda(o, -7, 1, -7, null, 'solaria'); o.poe(-14, 1, 2, 'barril'); o.poe(-13, 1, 3, 'caixote'); o.poe(-15, 3, -4, 'estandarte_solaria');
    kit.viagem(o, 7, 1, -2, 'chegada_abismo');
      for (const [x, z, h, r] of [[13, 4, 8, 4], [16, -6, 5, 3], [-16, 8, 9, 4.4], [11, -14, 4, 2.6]]) kit.cogumelo(o, x, 1, z, h, r, 'chapeu_rubro', rng);
      for (let i = 0; i < 9; i++) { const a = rng() * TAU, x = Math.round(Math.cos(a) * 19), z = Math.round(Math.sin(a) * 19);
      if (Math.abs(x) < 5 && z < 0) continue; kit.espinho(o, x, 0, z, [Math.sin(a) * .2, 0, -Math.cos(a) * .2], 5 + rng() * 6, 1.6 + rng(), BAS); }
      for (let i = 0; i < 60; i++) { const a = rng() * TAU, d = 6 + rng() * 14, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (o.pega(x, 0, z) === ID.capim_rubro && o.pega(x, 1, z) <= 0) o.poe(x, 1, z, um(rng, ['flor_rubra', 'espinhos', 'cogumelo'])); }
      kit.bau(o, 9, 3, 13, 'raro'); o.poe(9, 1, 13, 'basalto'); o.poe(9, 2, 13, 'basalto'); o.poe(8, 1, 14, 'basalto');
      o.marca('luz_fx', 0, 8, 11, { tipo: 'fagulha' });
  } };

  // ============================================================ Abismo: Fortaleza Carmesim ============================================================
  Reg.obra.fortaleza_carmesim = { r: 60, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 90); kit.rumo(o, ctx, () => {
    const V = (x, y, z) => { const n = h01(x, y, z, 7); return n < .14 ? 'basalto' : n < .2 ? 'rocha_rubra' : 'tijolo_rubro'; }, Q = 38, H = 14;
    // chão, fosso de lava e muralha quadrada de cantos cortados
    const forma = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .74);
      for (let z = -50; z <= 50; z++) for (let x = -50; x <= 50; x++) { const f = forma(x, z); if (f > 50) continue; const c = alt(o, x, z);
      if (f > Q + 3 && f < Q + 9) { for (let y = c + 1; y > -4; y--) o.poe(x, y, z, 0); o.poe(x, -3, z, 'lava'); o.poe(x, -4, z, 'basalto'); continue; }
      if (f >= Q + 9) { if (Math.abs(x) > 5 || z > 0) continue; }
      const d = Math.hypot(x, z),
      r = d < 2.4 ? 'friso_dourado' : d < 23 ? (Math.abs(d - 12) < .7 ? 'runa_rubra' : Math.abs(d - 21.6) < 1 ? 'friso_dourado' : Math.abs(Math.sin(Math.atan2(z,
      x) * 4)) * d < .8 ? 'obsidiana' : 'tijolo_rubro') : Math.abs(x) < 4 && z < 0 ? 'pano_vermelho' : h01(x, 0, z, 3) < .5 ? 'basalto' : 'cinza';
      for (let y = -1; y > Math.max(c, -10); y--) o.poe(x, y, z, 'basalto');
      o.poe(x, 0, z, r === 'pano_vermelho' && (Math.abs(x) === 3) ? 'friso_dourado' : r); for (let y = 1; y <= Math.max(c + 1, 3); y++) o.poe(x, y, z, 0); }
    for (let z = -Q - 3; z <= Q + 3; z++) for (let x = -Q - 3; x <= Q + 3; x++) { const f = forma(x, z);
      if (f < Q - .4 || f > Q + 3 || (z < 0 && Math.abs(x) < 6)) continue;
      for (let y = -3; y <= H; y++) o.poe(x, y, z, y === H ? 'obsidiana' : y === 9 ? 'friso_dourado' : V(x, y, z));
      if (f > Q + 2.2 && (x + z + 200) % 5 < 2) { o.poe(x, H + 1, z, 'obsidiana'); o.poe(x, H + 2, z, 'espinhos'); } }
    // torres quadradas com coroa de espigões
    for (const [x, z, h] of [[-30, -30, 24], [30, -30, 24], [-30, 30, 30], [30, 30, 30], [-40, 0, 20], [40, 0, 20]]) { const w = 5;
      for (let y = -3; y <= h; y++) for (let b = -w; b <= w; b++) for (let a = -w; a <= w; a++) { const m = Math.max(Math.abs(a), Math.abs(b)),
      e = y > h - 5 ? w : w - 1; if (m > e) continue; if (m < e - 1) { if (y === h) o.poe(x + a, y, z + b, 'obsidiana'); continue; }
      const jan = y % 7 > 2 && y % 7 < 6 && (a === 0 || b === 0) && y > 6;
      o.poe(x + a, y, z + b, jan ? 'lava' : y % 7 === 0 ? 'friso_dourado' : m === Math.abs(a) && m === Math.abs(b) ? 'obsidiana' : V(x + a, y, z + b)); }
      for (const a of [-w, 0, w]) for (const b of [-w, 0, w]) if (a || b) kit.espinho(o, x + a, h, z + b, [b * .03, 0, -a * .03], a && b ? 8 : 5, 1.4,
      'obsidiana'); o.poe(x, h + 1, z, 'braseiro'); o.marca('luz_fx', x, h + 2, z, { tipo: 'fogueira' });
      for (let y = h - 13; y < h - 5; y++) o.poe(x, y, z - w, y % 4 ? 'pano_vermelho' : 'friso_dourado'); }
    // ponte levadiça e portão com lâminas
    for (let z = -58; z <= -Q + 4; z++) for (let x = -5; x <= 5; x++) { if (z < -50) {
      kit.base(o, x, z, x, z, 0, Math.abs(x) === 5 ? 'obsidiana' : 'tijolo_rubro', 12); for (let y = 1; y < 6; y++) o.poe(x, y, z, 0); continue; }
      o.poe(x, 0, z, Math.abs(x) === 5 ? 'obsidiana' : z % 3 ? 'tabua_escura' : 'ferro_placa');
      if (Math.abs(x) === 5 && z < -Q - 3) o.poe(x, 1, z, 'grade_ferro'); for (let y = 1; y < 8; y++) if (Math.abs(x) < 5) o.poe(x, y, z, 0); }
      for (const c of [-1, 1]) { o.caixa(c * 6, -2, -Q - 4, c * 10, 20, -Q + 2, V); o.caixa(c * 6, 9, -Q - 5, c * 10, 9, -Q - 5, 'friso_dourado');
      kit.espinho(o, c * 8, 20, -Q - 1, [0, 0, c * .12], 10, 2.4, 'obsidiana'); o.linha(c * 5, 12, -Q - 4, c * 5, 1, -Q - 11, 'corrente');
      for (let y = 11; y < 18; y++) o.poe(c * 8, y, -Q - 5, y === 14 ? 'friso_dourado' : 'pano_vermelho'); o.poe(c * 7, 4, -Q - 5, 'lava');
      o.poe(c * 9, 4, -Q - 5, 'lava'); } o.caixa(-5, 9, -Q - 3, 5, 17, -Q + 1, (x, y, z) => Math.hypot(x, (y - 6.6) * 1.15) < 5.4 ? null : V(x, y, z));
      for (let x = -4; x <= 4; x += 2) o.caixa(x, 9, -Q - 1, x, 11, -Q - 1, 'grade_ferro'); kit.caveira(o, 0, 18, -Q - 3, 1.5, { olho: 'lava' });
    // pátio-arena: arquibancada de lanças, canal de lava, espadas gigantes como cobertura
    for (let z = -29; z <= 29; z++) for (let x = -29; x <= 29; x++) { const d = Math.hypot(x, z);
      if (d < 24 || d > 29 || (z < 0 && Math.abs(x) < 6) || (z > 0 && Math.abs(x) < 9)) continue; if (d < 26) { o.poe(x, 0, z, 'grade');
      o.poe(x, -1, z, 'lava'); o.poe(x, -2, z, 'basalto'); } else { const h = Math.round((d - 25.4) * 1.1);
      for (let y = 1; y <= h; y++) o.poe(x, y, z, y === h ? 'obsidiana' : V(x, y, z)); } }
      const espada = (x, z, ang, h, c) => kit.girado(o, x, 0, z, ang, [-2.6, -1, -.7, 2.6, h + 5, .7], (u, v) => { const a = Math.abs(u);
      if (v < h) return a < 1.7 ? (a < .6 ? 'runa_rubra' : 'ferro_placa') : null; if (v < h + 1.4) return a < 2.7 ? 'friso_dourado' : null;
      return a < .7 ? (v > h + 4 ? 'friso_dourado' : c) : null; }); espada(-12, -7, [.14, .5, .2], 8, 'pano_vermelho');
      espada(13, -5, [-.1, -.4, -.22], 9, 'tabua_escura'); espada(-10, 11, [.1, .9, -.16], 7, 'pano_vermelho'); espada(9, 13, [0, .2, .3], 8, 'tabua_escura');
      espada(2, -17, [.2, 1.2, .1], 6, 'pano_vermelho'); for (const [x, z] of [[-17, 3], [17, 4]]) { o.caixa(x - 1, 1, z - 1, x + 1, 5, z + 1, 'obsidiana');
      o.poe(x, 6, z, 'braseiro'); o.poe(x, 3, z - 1, 'runa_rubra'); }
    // palácio do general: escadaria, trono de lâminas, cristas
    o.em(0, 0, 32, 0, () => { o.caixa(-14, 1, -4, 14, 3, 4, V); o.caixa(-14, 3, -4, 14, 3, 4, 'obsidiana');
      for (let i = 0; i < 3; i++) for (let x = -5; x <= 5; x++) { o.poe(x, 1 + i, -7 + i, 'escada_pedra_2');
      if (i) o.caixa(x, 1, -7 + i, x, i, -7 + i, 'tijolo_rubro'); } o.caixa(-14, 4, 3, 14, 20, 5, (x, y, z) => { const a = Math.abs(x);
      return y > 20 - a * .6 ? null : a % 5 === 0 ? 'obsidiana' : y === 12 ? 'friso_dourado' : a % 5 < 4 && a % 5 > 1 && y > 5 && y < 11 && a > 4 ? 'vitral' : V(x,
      y, z); }); o.caixa(-2, 4, 1, 2, 4, 2, 'obsidiana'); o.caixa(-1, 5, 2, 1, 9, 2, 'obsidiana'); o.poe(0, 4, 0, 'laje_escura');
      o.poe(0, 5, 1, 'pano_vermelho'); for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8), L = 6 + (i % 2) * 2;
      o.linha(Math.cos(a) * 2.4, 8 + Math.sin(a) * 1.5, 2, Math.cos(a) * L, 8 + Math.sin(a) * L, 1.4, i % 2 ? 'ferro_placa' : 'friso_dourado'); }
      for (const x of [-10, -6, 6, 10]) { o.caixa(x, 4, -2, x, 10, -2, 'coluna'); o.poe(x, 11, -2, 'braseiro'); } o.caixa(-1, 3, -4, 1, 3, 0, 'pano_vermelho');
      kit.bau(o, 5, 4, 1, 'chefe');
      for (const c of [-1, 1]) for (let y = 13; y < 18; y++) for (const q of [6, 7, 8]) o.poe(c * q, y, 2,
      y === 15 && q === 7 ? 'friso_dourado' : 'pano_vermelho'); o.marca('luz_fx', 0, 10, 1, { tipo: 'fagulha' });
      // saída: véu rubro atrás do trono, de volta à chegada
      o.caixa(9, 4, 0, 13, 4, 2, 0); });
    kit.viagem(o, 7, 1, -55, 'fortaleza_carmesim'); kit.base(o, 6, -56, 8, -54, 0, 'obsidiana', 12); o.marca('chefe', 0, 1, 0, { quem: 'general_carmesim' });
      o.marca('ninho', -30, 1, -10, { bicho: 'diabrete', n: 3, r: 6 }); o.marca('ninho', 30, 1, 10, { bicho: 'cultista', n: 3, r: 6 });
      o.marca('ninho', 0, 1, -52, { bicho: 'diabrete', n: 2, r: 5 }); kit.bau(o, -33, 1, 14, 'epico'); kit.bau(o, 33, 1, -14, 'raro');
      for (const [x, z] of [[-30, 12], [31, 14], [-31, -13], [30, -12]]) { o.poe(x, 1, z, 'obsidiana'); o.poe(x, 2, z, 'braseiro');
      o.poe(x + 2, 1, z, 'caixote'); o.poe(x + 2, 1, z + 1, 'barril'); }
  }); } };

  // ============================================================ Mar Astral ============================================================
  const miolo = (x, y, z, q) => q < 2 ? 'pedra_astral' : h01(x, y, z, 5) < .07 ? 'cristal_roxo' : h01(x, y, z, 6) < .05 ? 'cristal_azul' : h01(x, y, z,
    7) < .3 ? 'tijolo_astral' : 'pedra_astral', enfeitaIlha = (o, rng, h, cx, cz, R, n, l) => { for (let i = 0; i < n; i++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * R, x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d), y = h(x, z);
    if (y !== null && o.pega(x, y, z) === ID.capim_astral && o.pega(x, y + 1, z) <= 0) o.poe(x, y + 1, z, um(rng, l)); }
    }, FLOR = ['lirio_lua', 'lavanda', 'flor_branca', 'lirio_lua', 'flor_azul'];
  // cristal flutuante de seis faces, com ponta em cima e embaixo
  const prisma = (o, x, y, z, r, h, id) => { for (let q = -h; q <= h; q++) { const k = 1 - Math.abs(q) / (h + .5);
    kit.disco(o, x, y + q, z, Math.min(r, r * 2.2 * k), id); } };
  // ponte de vidro com bordas de luz entre dois pontos (rampa de meio bloco por passo, no máximo)
  function ponteLuz(o, a, b, w = 2) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) * 1.6), dx = b[0] - a[0], dz = b[2] - a[2],
    l = Math.hypot(dx, dz), vis = new Map(); for (let i = 0; i <= n; i++) { const k = i / n, y = Math.round((a[1] + (b[1] - a[1]) * k) * 2) / 2;
    for (let s = -w * 2; s <= w * 2; s++) { const x = Math.round(a[0] + dx * k - dz / l * s / 2), z = Math.round(a[2] + dz * k + dx / l * s / 2),
    c = x + ',' + z; if (vis.has(c)) continue; const Y = Math.floor(y); if (o.pega(x, Y, z) > 0 && o.pega(x, Y + 1, z) <= 0) continue; vis.set(c, 1);
    const borda = Math.abs(s) >= w * 2 - 1; if (y % 1) { o.poe(x, Y + 1, z, 'laje_branca'); o.poe(x, Y, z, borda ? 'luz_cristal' : 'marmore_polido');
    } else o.poe(x, Y, z, borda ? 'luz_cristal' : i % 4 < 2 ? 'marmore_polido' : 'tijolo_astral');
    for (let q = 2; q < 5; q++) if (o.pega(x, Y + q, z) > 0) o.poe(x, Y + q, z, 0); } } }
  Reg.obra.chegada_astral = { r: 40, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 900);
    const h = kit.ilha(o, 0, 0, 0, 19, 20, 'capim_astral', miolo, s, .6), A = (x, z) => h(x, z) ?? 0;
      const g1 = kit.ilha(o, -27, 4, -14, 7, 10, 'capim_astral', miolo, s + 1, .4), g2 = kit.ilha(o, 26, -3, 17, 8, 11, 'capim_astral', miolo, s + 2, .4),
      g3 = kit.ilha(o, -24, 8, 22, 5, 8, 'capim_astral', miolo, s + 3, 0); kit.ilha(o, 30, 9, -20, 3.4, 6, 'capim_astral', miolo, s + 4, 0);
    // praça de mármore com rosa dos ventos e o anel do véu
    for (let z = -14; z <= 14; z++) for (let x = -14; x <= 14; x++) { const d = Math.hypot(x, z); if (d > 13.5) continue;
      const a = Math.atan2(z, x), ros = d < 10 && Math.abs(Math.sin(a * 2)) * d < 1.6 * (1 - d / 10.5) + .4;
      for (let y = A(x, z) + 1; y <= 0; y++) o.poe(x, y, z, 'pedra_astral');
      o.poe(x, 0, z, d < 1.6 ? 'cristal_azul' : ros ? 'friso_dourado' : Math.abs(d - 11) < .6 ? 'azulejo_safira' : d > 12.6 ? 'tijolo_astral' : 'marmore_polido');
      for (let y = 1; y < 5; y++) o.poe(x, y, z, 0); }
    kit.girado(o, 0, 9, 11, [0, 0, 0], [-10, -9, -2, 10, 10, 2], (u, v, w) => { const d = Math.hypot(u, v), a = Math.atan2(v, u);
      if (d < 5.8 && Math.abs(w) < .5) return 'portal_veu';
      if (d >= 5.8 && d < 7.2 && Math.abs(w) < 1.2) return Math.round(a * 57.3 + 360) % 45 < 10 ? 'friso_dourado' : 'marmore_polido';
      const t = (a / TAU * 9 + 18.25) % 1, l = 1 - Math.abs(t - .5) * 2;
      return d >= 7.2 && d < 7.3 + l * 2.8 && Math.abs(w) < .9 && l > .3 && v > -7 ? 'cristal_azul' : null; }); o.caixa(-6, 1, 9, 6, 2, 13, 'marmore_polido');
      for (let i = 0; i < 2; i++) for (let x = -4; x <= 4; x++) { o.poe(x, 1 + i, 7 + i, 'escada_branca_2'); if (i) o.poe(x, 1, 8, 'marmore'); }
      for (let y = 3; y <= 4; y++) for (let x = -4; x <= 4; x++) { o.poe(x, y, 11, 'portal_veu'); for (const z of [9, 10, 12, 13]) o.poe(x, y, z, 0); }
      for (const c of [-5, 5]) o.caixa(c, 3, 10, c, 4, 12, 'marmore_polido'); o.marca('portal', 0, 3, 11, { dim: 'auren', lugar: 'portao_astral' });
    // cais: píer comprido com barco de casco claro ancorado no vazio
    for (let z = -36; z <= -12; z++) for (let x = -3; x <= 3; x++) { const b = Math.abs(x) === 3;
      if (o.pega(x, 0, z) <= 0 || z < -13) o.poe(x, 0, z, b ? 'marmore' : (z & 1) ? 'tabua_clara' : 'marmore_polido');
      for (let y = 1; y < 5; y++) o.poe(x, y, z, 0); if (b && z % 6 === 0) { for (let y = -1; y > -5; y--) o.poe(x, y, z, 'coluna');
      o.poe(x, -5, z, 'cristal_azul'); o.caixa(x, 1, z, x, 3, z, 'coluna'); o.poe(x, 4, z, 'luz_cristal');
      } else if (b && z % 6) o.poe(x, 1, z, 'laje_branca'); } kit.disco(o, 0, 0, -36, 3, 'marmore_polido'); o.marca('doca', 0, 1, -34, {});
    kit.girado(o, 10, 0, -26, [0, .06, 0], [-5, -5, -11, 5, 10, 12], (u, v, w) => {
      const a = Math.abs(u), k = Math.max(0, 1 - Math.pow(Math.abs(w) / 11.5, 2.2)), larg = 4.2 * Math.pow(k, .55),
      fundo = larg * Math.sqrt(Math.max(0, 1 - Math.pow(clamp(1 - v, 0, 5) / 5, 2))), sobe = Math.pow(Math.abs(w) / 11, 3) * 4;
      if (a < .7 && v > 0 && v < 10 && Math.abs(w) < .7) return 'tabua_clara'; if (v > 1.4 + sobe) return null;
      if (a <= fundo && (a > fundo - 1.3 || v < -2.8)) return v > .5 + sobe ? 'friso_dourado' : v > -.6 ? 'marmore_polido' : 'tijolo_astral';
      if (a < fundo && v < .5 && v > -.6) return 'tabua_clara'; return a < fundo && v > .4 ? 0 : null; });
      kit.membrana(o, [10, 9, -26], [10, 3, -34], [10, 3, -26], 'pano_branco', 0, rng);
      kit.membrana(o, [10, 9, -25], [10, 3, -25], [11, 3, -19], 'pano_azul', 0, rng); o.poe(10, 11, -26, 'cristal_azul');
      o.caixa(4, 0, -26, 6, 0, -25, 'tabua_clara'); o.poe(10, 1, -30, 'lampiao'); o.poe(9, 1, -23, 'caixote');
    // ilhas vizinhas por pontes de luz
    ponteLuz(o, [-11, 0, -7], [-22, 4, -12], 1.5); ponteLuz(o, [12, 0, 8], [20, -3, 14], 1.5); ponteLuz(o, [-12, 0, 8], [-20, 8, 20], 1.5);
      kit.arvore(o, -29, g1(-29, -15) ?? 4, -15, 'astral', rng, 1.3); kit.bau(o, -26, (g1(-26, -17) ?? 4) + 1, -17, 'raro');
      kit.arvore(o, 29, g2(29, 19) ?? -3, 19, 'astral', rng, 1.2); prisma(o, 25, 5, 20, 2, 5, 'cristal_roxo');
      o.marca('ninho', 26, -2, 15, { bicho: 'cervo_lume', n: 2, r: 5, manso: 1 }); prisma(o, -24, 15, 23, 1.6, 4, 'cristal_azul'); o.poe(-24, 9, 22, 'altar');
      o.marca('segredo', -24, 9, 22); prisma(o, 30, 15, -20, 1.6, 4, 'cristal_rosa');
    kit.arvore(o, -15, A(-15, 3), 3, 'astral', rng, 1.1); kit.arvore(o, 15, A(15, -4), -4, 'astral', rng, 1);
      for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { o.caixa(x, 1, z, x, 4, z, 'coluna'); o.poe(x, 5, z, 'friso_dourado');
      o.poe(x, 6, z, 'luz_cristal'); } kit.viagem(o, 5, 1, -4, 'chegada_astral'); o.marca('npc', -4, 1, -9, { papel: 'marinheiro', reino: 'zefira' });
      enfeitaIlha(o, rng, h, 0, 0, 19, 90, FLOR); enfeitaIlha(o, rng, g1, -27, -14, 7, 24, FLOR); enfeitaIlha(o, rng, g2, 26, 17, 8, 26, FLOR);
      o.marca('luz_fx', 0, 9, 10, { tipo: 'magia' }); o.marca('baleia', 0, 22, -20, {});
      o.marca('ninho', -4, 8, 0, { bicho: 'arraia_celeste', n: 3, r: 16, manso: 1 });
  } };

  Reg.obra.santuario_astral = { r: 50, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 900); kit.rumo(o, ctx, () => {
    const h = kit.ilha(o, 0, 0, 3, 31, 34, 'capim_astral', miolo, s, .5), A = (x, z) => h(x, z) ?? 0;
    // espelho d'água em volta do templo e passarela
    for (let z = -26; z <= 30; z++) for (let x = -28; x <= 28; x++) { const d = Math.hypot(x, z - 3); if (d > 23) continue;
      for (let y = 1; y < 4; y++) o.poe(x, y, z, 0); if (o.pega(x, 0, z) <= 0 && o.pega(x, -1, z) <= 0) continue;
      const via = Math.abs(x) < 3 || Math.abs(z - 3) < 2; if (d > 21.4) o.poe(x, 0, z, 'marmore_polido'); else if (d > 15.4 && !via) { o.poe(x, 0, z, 'agua');
      o.poe(x, -1, z, h01(x, 1, z, 3) < .08 ? 'luz_cristal' : 'azulejo_safira'); o.poe(x, -2, z, 'pedra_astral');
      if (h01(x, 2, z, 3) < .05) o.poe(x, 1, z, 'ninfeia');
      } else o.poe(x, 0, z, d > 15.4 ? (Math.abs(x) === 2 || Math.abs(z - 3) === 1 ? 'friso_dourado' : 'marmore_polido') : 'marmore'); }
    // plataforma de três degraus e piso-constelação
    o.em(0, 0, 3, 0, () => { for (const [r, y] of [[15, 1], [14, 2], [13, 3]]) { kit.disco(o, 0, y, 0, r, 'laje_branca');
      kit.disco(o, 0, y, 0, r - 1, 'marmore_polido'); }
      const E = Array.from({ length: 13 }, (_, i) => [Math.cos(i * 2.4) * (3 + i * .66), Math.sin(i * 2.4) * (3 + i * .66)]);
      kit.disco(o, 0, 3, 0, 12, (x, y, z, d) => d < 2 ? 'cristal_azul' : Math.abs(d - 11.2) < .5 ? 'friso_dourado' : 'azulejo_safira');
      for (let i = 0; i < 12; i++) o.linha(E[i][0], 3, E[i][1], E[i + 1][0], 3, E[i + 1][1], 'marmore_polido');
      for (const [x, z] of E) o.poe(x, 3, z, 'luz_cristal');
      // colunata aberta com arquitrave; sem teto, para ver as estrelas
      for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, x = Math.round(Math.cos(a) * 12.4), z = Math.round(Math.sin(a) * 12.4);
        o.poe(x, 4, z, 'marmore_polido'); o.caixa(x, 5, z, x, 14, z, 'coluna'); o.poe(x, 15, z, 'friso_dourado'); }
        kit.disco(o, 0, 16, 0, 13.4, 'marmore_polido', 11.2); kit.disco(o, 0, 17, 0, 13.6, 'friso_dourado', 12.4);
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; o.poe(Math.cos(a) * 13, 18, Math.sin(a) * 13, 'ponta_azul'); }
      // quatro nervuras de cristal que se erguem até o astrolábio suspenso
      for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU;
        kit.tubo(o, [[Math.cos(a) * 12.4, 17, Math.sin(a) * 12.4], [Math.cos(a) * 11, 23, Math.sin(a) * 11], [Math.cos(a) * 6, 28, Math.sin(a) * 6],
        [Math.cos(a) * 1.6, 30, Math.sin(a) * 1.6]], .8, i % 2 ? 'cristal_azul' : 'marmore_polido'); } prisma(o, 0, 31, 0, 2, 5, 'luz_cristal');
        o.esfera(0, 19, 0, 2.6, 'cristal_azul');
        const anel = (R, ax, az, id) => { for (let i = 0; i < R * 9; i++) { const t = i / (R * 9) * TAU, x = Math.cos(t) * R, z = Math.sin(t) * R,
        y = x * Math.sin(az) + z * Math.sin(ax); o.poe(x * Math.cos(az), 19 + y, z * Math.cos(ax), id); } }; anel(5.4, .5, .3, 'friso_dourado');
        anel(7.2, -.7, .4, 'marmore_polido'); anel(9, .25, -.8, 'friso_dourado');
        for (const [x, y, z, r, id] of [[5, 21, 2, 1, 'cristal_rosa'], [-6, 17, 3, 1.4, 'cristal_verde'], [2, 23, -7, 1, 'cristal_roxo'], [-3, 15, -7, 1,
        'bloco_ouro']]) o.esfera(x, y, z, r, id);
      // altar de Nerine, recanto de leitura e cama de nuvem
      kit.disco(o, 0, 4, 5, 4, 'laje_branca'); kit.disco(o, 0, 4, 5, 3, 'marmore_polido'); o.poe(0, 5, 7, 'altar');
        for (const c of [-1, 1]) { o.caixa(c * 2, 5, 7, c * 2, 7, 7, 'coluna'); o.poe(c * 2, 8, 7, 'luz_cristal'); }
        o.marca('npc', 0, 5, 5, { quem: 'nerine' }); o.marca('luz_fx', 0, 6, 7, { tipo: 'magia' });
        for (const [x, z] of [[-9, 4], [-9, 5], [-9, 3]]) { o.poe(x, 4, z, 'estante'); o.poe(x, 5, z, 'estante'); } o.poe(-7, 4, 4, 'mesa_runas');
        o.poe(8, 4, 5, 'nuvem'); o.poe(9, 4, 5, 'nuvem'); o.poe(8, 4, 6, 'nuvem'); o.poe(9, 4, 6, 'nuvem'); o.poe(9, 4, 4, 'cama'); o.poe(8, 4, 4, 'cama');
        o.marca('cama', 9, 4, 4, {}); kit.bau(o, -8, 4, 7, 'epico'); for (const [x, z] of [[-6, -6], [6, -6]]) { o.poe(x, 4, z, 'marmore_polido');
        o.poe(x, 5, z, 'folha_astral'); } });
    for (let i = 0; i < 3; i++) for (const x of [-2, -1, 0, 1, 2]) o.poe(x, 1 + i, -13 + i, 'escada_branca_2');
      for (let i = 1; i < 3; i++) for (const x of [-2, -1, 0, 1, 2]) o.caixa(x, 1, -13 + i, x, i, -13 + i, 'marmore');
      for (const c of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -14 - i * 3; o.caixa(c * 4, 1, z, c * 4, 2, z, 'coluna');
      o.poe(c * 4, 3, z, 'luz_cristal'); }
    // portão da lua: arco na borda, com o véu de volta para o cais
    o.em(0, 0, -26, 0, () => { for (let z = -4; z <= 4; z++) for (let x = -6; x <= 6; x++) {
      if (o.pega(x, 0, z) <= 0 || z < 3) o.poe(x, 0, z, 'marmore_polido'); if (o.pega(x, -1, z) <= 0) o.poe(x, -1, z, 'pedra_astral');
      if (o.pega(x, -2, z) <= 0 && Math.abs(x) + Math.abs(z) < 7) o.poe(x, -2, z, 'pedra_astral'); for (let y = 1; y < 4; y++) o.poe(x, y, z, 0); }
      kit.girado(o, 0, 6, 0, [0, 0, 0], [-9, -6, -1.4, 9, 9, 1.4], (u, v, w) => { const d = Math.hypot(u, v), e = Math.hypot(u - 1.6, v - 1);
      return d < 8 && d > 6.2 && Math.abs(w) < 1.2 ? 'marmore_polido' : d >= 8 && d < 8.8 && e > 7.6 && Math.abs(w) < .7 ? 'friso_dourado' : null; });
      o.caixa(-4, 1, 0, 4, 4, 0, 0); });
    o.em(20, 0, -4, 3, () => { for (let y = 1; y <= 8; y++) for (let x = -4; x <= 4; x++) { const a = Math.abs(x), t = y > 5 ? Math.hypot(a, y - 5) : a;
      if (t <= 2.9) o.poe(x, y, 0, 'portal_veu');
      else if (t <= 4) for (const z of [0, 1]) o.poe(x, y, z, y === 1 ? 'marmore_polido' : (y + a) % 3 ? 'marmore_polido' : 'friso_dourado'); }
      for (let z = -3; z <= 2; z++) for (let x = -4; x <= 4; x++) if (o.pega(x, 0, z) !== ID.friso_dourado) o.poe(x, 0, z, 'marmore_polido');
      for (let z = -3; z < 0; z++) for (let x = -2; x <= 2; x++) for (let y = 1; y < 4; y++) o.poe(x, y, z, 0);
      o.marca('portal', 0, 1, 0, { dim: 'astral', lugar: 'chegada_astral' }); });
    // cascatas de luz e ilhotas-memória, uma por companheiro
    for (const [x, z] of [[-29, 8], [28, 14], [-14, 31]]) { for (let y = 0; y > -24; y--) {
      if (o.pega(x, y, z) <= 0) o.poe(x, y, z, y % 5 === 0 ? 'cristal_azul' : 'agua'); } }
      const M = [[-38, 6, -22, 'cristal_azul', 'pano_azul'], [38, 9, -20, 'cristal_rosa', 'folha_cerejeira'], [-41, 12, 14, 'bloco_ouro', 'latao'], [41, 4, 20,
      'cristal_roxo', 'pano_roxo'], [0, 15, 42, 'cristal_verde', 'neve']];
      for (const [x, y, z, c, d] of M) { const g = kit.ilha(o, x, y, z, 5.4, 9, 'capim_astral', miolo, s + x, 0); kit.disco(o, x, y, z, 2.4, 'marmore_polido');
      o.poe(x, y + 1, z, 'estatua'); o.poe(x, y + 2, z, d); prisma(o, x, y + 7, z, 1.4, 3, c === 'bloco_ouro' ? 'cristal_rosa' : c);
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + x, X = Math.round(x + Math.cos(a) * 3.6), Z = Math.round(z + Math.sin(a) * 3.6), yy = g(X, Z);
      if (yy !== null) o.poe(X, yy + 1, Z, 'lirio_lua'); } }
    ponteLuz(o, [-22, 0, -5], [-34, 6, -19], 1.5); ponteLuz(o, [23, 0, -9], [34, 9, -19], 1.5); ponteLuz(o, [23, 0, 10], [37, 4, 18], 1.5);
      for (const [x, z, k] of [[-25, -4, 1.4], [24, 5, 1.2], [-20, 22, 1.5], [15, 26, 1.3], [-24, 12, 1]]) if (h(x, z) !== null) kit.arvore(o, x, A(x, z), z,
      'astral', rng, k); enfeitaIlha(o, rng, h, 0, 3, 30, 200, FLOR); kit.viagem(o, 5, 1, -22, 'santuario_astral');
      o.marca('ninho', -20, 1, 14, { bicho: 'cervo_lume', n: 3, r: 7, manso: 1 });
      o.marca('ninho', 0, 12, 0, { bicho: 'arraia_celeste', n: 3, r: 26, manso: 1 }); o.marca('baleia', 0, 30, -30, {});
      o.marca('luz_fx', 0, 22, 3, { tipo: 'magia' });
  }); } };

  // ============================================================ Eco: a Última Estação ============================================================
  // vagão ao longo de x, com o piso em y=1 e a porta aberta para -z. n = comprimento
  function vagao(o, n, faixa, frente) {
    const P = (x) => ((x % 7) + 7) % 7 === 3; for (let x = 0; x < n; x++) for (let y = 0; y <= 5; y++) for (let z = 0; z <= 4; z++) {
      const b = z === 0 || z === 4, p = x === 0 || x === n - 1, porta = z === 0 && P(x) && y > 1 && y < 5; let id; if (y === 0) id = b ? null : 'ferro_placa';
      else if (y === 1) id = b ? 'ferro_placa' : 'piso_xadrez'; else if (y === 5) id = b ? 'laje_branca' : z === 2 ? 'luz_cristal' : 'marmore_polido';
      else if (porta) id = 0; else if (b) id = y === 2 ? faixa : (P(x - 1) || P(x + 1) ? 'marmore_polido' : y === 4 ? 'marmore_polido' : 'vidro');
      else if (p) id = frente && x === n - 1 ? (y === 2 ? faixa : y === 3 ? 'janela_escura' : 'letreiro_b') : (z === 2 && y < 5 ? 0 : 'marmore_polido');
      else id = 0; if (id !== null) o.poe(x, y, z, id); }
    for (let x = 1; x < n - 1; x++) { if (!P(x) && !P(x - 1) && !P(x + 1)) o.poe(x, 2, 1, 'laje_escura'); if (x % 7 !== 3) o.poe(x, 2, 3, 'laje_escura'); }
      for (let x = 2; x < n; x += 5) { o.poe(x, 6, 2, 'ferro_placa'); } if (frente) { o.poe(n, 2, 1, 'poste_luz'); o.poe(n, 2, 3, 'poste_luz');
      o.poe(n, 1, 2, 'ferro_placa'); }
  }
  const relogio = (o, x, y, z, r) => { kit.girado(o, x, y, z, [0, 0, 0], [-r, -r, -.6, r, r, .6], (u, v, w) => { const d = Math.hypot(u, v);
    return d > r ? null : d > r - 1 ? 'ferro_placa' : 'poste_luz'; }); for (const s of [-1, 1]) { o.linha(x, y, z + s, x, y + r - 2, z + s, 'obsidiana');
    o.linha(x, y, z + s, x - Math.round(r * .5), y + Math.round(r * .3), z + s, 'obsidiana'); } };
  Reg.obra.chegada_eco = { r: 40, faz(o, ctx) { const { rng } = ctx;
    // terreno: rua molhada na frente (−z), vala dos trilhos dos dois lados da plataforma central
    for (let z = -26; z <= 19; z++) for (let x = -39; x <= 39; x++) {
      const f = z < -13 ? (z > -15 ? 'pedra_lisa' : Math.abs(x) < 6 && z % 2 === 0 && z > -23 ? 'asfalto_faixa' : 'asfalto') : 'concreto';
      kit.base(o, x, z, x, z, 0, f, 5); for (let y = 1; y <= Math.max(13, alt(o, x, z)); y++) o.poe(x, y, z, 0); }
    for (let x = -39; x <= 39; x++) for (const z0 of [6, -11]) { for (let z = z0; z < z0 + 6; z++) { o.poe(x, 0, z, 'cascalho');
      if (x % 2 === 0 && z > z0 && z < z0 + 5) o.poe(x, 0, z, 'tabua_escura'); } for (const z of [z0 + 1, z0 + 4]) o.poe(x, 1, z, 'grade_ferro'); }
    // plataforma: concreto com faixa tátil amarela e borda clara
    for (let x = -36; x <= 36; x++) for (let z = -5; z <= 5; z++) { const a = Math.abs(z);
      o.poe(x, 1, z, a === 5 ? 'marmore_polido' : a === 4 ? 'friso_dourado' : (x + z) % 6 === 0 ? 'azulejo_metro' : 'concreto');
      for (let y = 2; y < 12; y++) o.poe(x, y, z, 0); }
    // cobertura em asa de gaivota com pilares e néon
    for (let x = -30; x <= 30; x += 10) { o.caixa(x, 2, 0, x, 8, 0, 'ferro_placa'); o.poe(x, 2, 0, 'azulejo_metro'); o.poe(x, 3, 0, 'azulejo_metro');
      for (const c of [-1, 1]) o.linha(x, 7, 0, x, 9, c * 5, 'ferro_placa'); o.poe(x, 5, 1, 'letreiro_b'); o.poe(x, 5, -1, 'letreiro_a'); }
      for (let x = -33; x <= 33; x++) for (let z = -6; z <= 6; z++) { const a = Math.abs(z), y = 8 + Math.round(a / 3);
      o.poe(x, y + 1, z, a === 6 ? (z < 0 ? 'neon_rosa' : 'neon_ciano') : a < 1 ? 'ferro_placa' : x % 5 === 0 ? 'ferro_placa' : 'vidro'); }
      for (let x = -28; x <= 28; x += 7) for (const z of [-3, 3]) { o.poe(x, 9, z, 'luz_cristal'); }
    // o trem que nunca partiu
    o.em(-31, 0, 6, 0, () => { vagao(o, 19, 'neon_ciano'); o.caixa(19, 1, 1, 20, 1, 3, 'ferro_placa'); o.poe(19, 0, 2, 'ferro_placa'); });
      o.em(-10, 0, 6, 0, () => { vagao(o, 19, 'neon_ciano'); o.caixa(19, 1, 1, 20, 1, 3, 'ferro_placa'); o.poe(19, 0, 2, 'ferro_placa'); });
      o.em(11, 0, 6, 0, () => vagao(o, 19, 'neon_ciano', true)); for (let x = -39; x <= 39; x++) { o.poe(x, 11, 8, 'corrente'); o.poe(x, 11, -8, 'corrente'); }
      for (let x = -36; x <= 36; x += 18) { for (const z of [13, -13]) { o.caixa(x, 1, z, x, 12, z, 'ferro_placa'); }
      o.caixa(x, 12, -13, x, 12, 13, 'ferro_placa'); }
    // bancos, máquinas, lixeiras, relógio, painéis
    for (const x of [-22, -12, 8, 18]) { for (let i = 0; i < 4; i++) { o.poe(x + i, 2, 1, 'laje_madeira'); o.poe(x + i, 2, -1, 'laje_madeira'); }
      o.poe(x + 4, 2, 0, 'barril'); } for (const x of [-26, -25, 25, 26]) { o.caixa(x, 2, 0, x, 3, 0, 'maquina'); } o.poe(-24, 2, 0, 'maquina');
      o.poe(-24, 3, 0, 'letreiro_a'); relogio(o, 0, 7, 0, 3); o.caixa(-6, 6, 0, -4, 7, 0, 'letreiro_b'); o.caixa(4, 6, 0, 6, 7, 0, 'letreiro_a');
      for (const x of [-3, 3]) o.caixa(x, 2, 0, x, 9, 0, 'ferro_placa');
    // túnel de estática no fim da linha: é o caminho de volta
    o.em(33, 1, 0, 0, () => { for (let y = 1; y <= 9; y++) for (let z = -6; z <= 6; z++) { const a = Math.abs(z), t = y > 4 ? Math.hypot(a, y - 4) : a;
      if (t <= 4.2) { o.poe(1, y, z, 'portal_neon'); for (const x of [-2, -1, 0, 2, 3]) o.poe(x, y, z, 0);
      } else if (t <= 5.4) for (const x of [0, 1, 2]) o.poe(x, y, z, x === 0 ? (y % 2 ? 'neon_rosa' : 'neon_ciano') : 'concreto');
      else if (y < 9) o.poe(1, y, z, 'azulejo_metro'); } o.caixa(-2, 0, -4, 3, 0, 4, 'piso_xadrez'); });
      o.marca('portal', 34, 2, 0, { dim: 'auren', lugar: 'cidadela_umbral' }); o.marca('luz_fx', 33, 5, 0, { tipo: 'magia' });
    // passarela sobre os trilhos até o saguão com catracas
    for (let z = -13; z <= -5; z++) for (let x = -3; x <= 3; x++) { o.poe(x, 1, z, Math.abs(x) === 3 ? 'friso_dourado' : 'concreto');
      if (z > -12 && z < -5) o.poe(x, 0, z, 'concreto'); for (let y = 2; y < 6; y++) o.poe(x, y, z, 0); }
      for (let x = -4; x <= 4; x++) for (let z = -11; z <= -6; z++) if (Math.abs(x) === 4) { o.poe(x, 1, z, 'ferro_placa'); o.poe(x, 2, z, 'grade_ferro'); }
    o.em(0, 0, -17, 0, () => { for (let z = -4; z <= 3; z++) for (let x = -12; x <= 12; x++) { o.poe(x, 1, z, (x + z) & 1 ? 'azulejo_metro' : 'piso_xadrez');
      for (let y = 2; y <= 7; y++) { const p = Math.abs(x) === 12 || (z === 3 && Math.abs(x) > 4) || (z === -4 && Math.abs(x) > 6);
      o.poe(x, y, z, p ? (y === 2 ? 'azulejo_metro' : y < 6 && Math.abs(x) % 4 ? 'vidro' : 'azulejo_metro') : 0); }
      o.poe(x, 8, z, z === -4 ? (Math.abs(x) < 7 ? 'letreiro_a' : 'neon_rosa') : x % 4 === 0 && z === 0 ? 'luz_cristal' : 'concreto'); }
      o.caixa(-13, 9, -5, 13, 9, 4, 'concreto'); o.caixa(-7, 10, -5, 7, 12, -4, (x, y) => Math.abs(x) === 7 || y === 12 ? 'neon_ciano' : 'letreiro_b');
      for (let x = -5; x <= 5; x++) { o.poe(x, 1, -5, 'laje_pedra'); } for (const x of [-4, -2, 2, 4]) { o.poe(x, 2, 0, 'ferro_placa');
      o.poe(x, 2, 1, 'ferro_placa'); o.poe(x, 3, 0, 'laje_escura'); o.poe(x, 3, 1, 'laje_escura'); } o.poe(-3, 2, 0, 'grade_ferro');
      o.poe(3, 2, 0, 'grade_ferro'); for (const x of [-10, -9, 9, 10]) o.caixa(x, 2, 2, x, 3, 2, 'maquina'); o.poe(-11, 2, -2, 'laje_madeira');
      o.poe(-11, 2, -1, 'laje_madeira'); o.caixa(8, 2, -2, 10, 2, -2, 'manometro'); o.marca('npc', 9, 2, 0, { papel: 'mercador', reino: 'solaria', eco: 1 });
      });
    // rua: poste, semáforo, carros cobertos de chuva
    for (const x of [-30, -16, 16, 30]) { o.caixa(x, 1, -22, x, 7, -22, 'ferro_placa'); o.poe(x, 7, -21, 'ferro_placa'); o.poe(x, 6, -21, 'poste_luz'); }
      for (const [x, c] of [[-24, 'marmore_polido'], [22, 'laca']]) o.em(x, 0, -19, 0, () => { o.caixa(-3, 1, -1, 3, 1, 1, c);
      o.caixa(-1, 2, -1, 2, 2, 1, 'janela_escura'); o.caixa(-1, 3, -1, 2, 3, 1, 'laje_escura'); o.poe(3, 1, -1, 'poste_luz'); o.poe(3, 1, 1, 'poste_luz');
      o.poe(-3, 1, -1, 'neon_rosa'); o.poe(-3, 1, 1, 'neon_rosa'); }); kit.viagem(o, 12, 2, 0, 'chegada_eco');
      o.marca('ninho', -30, 1, -20, { bicho: 'ruido', n: 3, r: 7 }); o.marca('ninho', 26, 1, -18, { bicho: 'ruido', n: 2, r: 6 });
      kit.bau(o, -8, 2, 9, 'raro'); o.marca('segredo', 27, 2, 8); o.marca('npc', -17, 2, 2, { papel: 'sabio', reino: 'solaria', eco: 1 });
  } };

  // ============================================================ Eco: a Torre do Rei sem Nome ============================================================
  Reg.obra.torre_eco = { r: 48, faz(o, ctx) { const { rng } = ctx; kit.rumo(o, ctx, () => {
    const T0 = 56, W = 11, R = 25, cor = (y) => (y % 8 < 4 ? 'neon_ciano' : 'neon_rosa');
    // praça da base
    for (let z = -44; z <= 30; z++) for (let x = -34; x <= 34; x++) { const d = Math.hypot(x, z * .92), via = z < -20 && Math.abs(x) < 8;
      if (d > 33 && !via) continue;
      kit.base(o, x, z, x, z, 0,
      via && d > 33 ? (z % 3 === 0 && Math.abs(x) < 6 ? 'asfalto_faixa' : 'asfalto') : Math.abs(d - 30) < .6 || Math.abs(d - 22) < .5 ? (Math.round(Math.atan2(z,
      x) * 8) & 1 ? 'neon_rosa' : 'neon_ciano') : (x + z) & 1 ? 'piso_xadrez' : 'concreto', 5);
      for (let y = 1; y <= Math.max(3, alt(o, x, z)); y++) o.poe(x, y, z, 0); }
    // corpo espelhado: vidro escuro, janelas esquecidas acesas, quinas de néon, andares que se deslocam (tudo levemente errado)
    const desvio = f => [[0, 0], [0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [0, 0]][f % 7];
      for (let y = 1; y < T0; y++) { const f = Math.floor(y / 8), [dx, dz] = desvio(f), k = W - (f % 3 === 2 ? 1 : 0);
      for (let x = -k; x <= k; x++) for (const z of [-k, k]) for (const q of [0, 1]) { const X = q ? z : x, Z = q ? x : z, a = Math.abs(x) === k,
      viga = y % 8 === 0; if (y < 7 && !q && z < 0 && Math.abs(x) < 4) continue;
      o.poe(X + dx, y, Z + dz, a ? (f & 1 ? 'neon_ciano' : 'neon_rosa') : viga ? 'ferro_placa' : x % 4 === 0 ? 'concreto' : h01(X, y >> 1, Z,
      6) < .16 ? 'janela_acesa' : 'janela_escura'); }
      if (y % 8 === 0) for (let z = -k + 1; z < k; z++) for (let x = -k + 1; x < k; x++) o.poe(x + dx, y, z + dz, 'concreto'); }
    for (const [x, y, z, w, h, id] of [[-13, 20, -4, 1, 14, 'letreiro_a'], [13, 28, 3, 1, 16, 'letreiro_b'], [-13, 40, 5, 1, 10,
      'letreiro_b']]) for (let q = 0; q < h; q++) for (let c = 0; c < 4; c++) o.poe(x + Math.sign(x), y + q, z + c,
      c === 0 || c === 3 ? (id === 'letreiro_a' ? 'neon_rosa' : 'neon_ciano') : id);
    // saguão
    o.caixa(-W + 1, 1, -W + 1, W - 1, 7, W - 1, 0); o.caixa(-W + 1, 0, -W + 1, W - 1, 0, W - 1, (x, y, z) => (x + z) & 1 ? 'obsidiana' : 'marmore_polido');
      for (const c of [-4, 4]) o.caixa(c, 1, -W - 1, c, 7, -W - 1, 'neon_ciano'); o.caixa(-4, 7, -W - 1, 4, 7, -W - 1, 'neon_rosa');
      for (const [x, z] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) { o.caixa(x, 1, z, x, 7, z, 'coluna'); o.poe(x, 7, z - 1, 'luz_cristal'); }
      o.caixa(-3, 1, 6, 3, 1, 6, 'marmore_polido'); o.poe(0, 2, 6, 'manometro'); for (const x of [-10, 10]) o.caixa(x, 1, 8, x, 2, 8, 'maquina');
      kit.bau(o, 0, 1, 9, 'epico'); o.caixa(-2, 1, -1, 2, 1, 2, 'laje_escura'); o.poe(0, 1, 1, 'obsidiana'); o.poe(0, 2, 1, 'estatua');
      o.marca('ninho', 0, 1, -3, { bicho: 'ruido', n: 3, r: 7 });
    // rampa de luz em caracol por fora, da praça ao terraço (uma volta e um quarto)
    const passo = 46, a0 = -Math.PI / 2 - .32, volta = T0 / passo, rr = k => 18.6 + 0 * k, M = 24; const alturas = new Map();
      for (let z = -M; z <= M; z++) for (let x = -M; x <= M; x++) { const d = Math.hypot(x, z); if (d < 16.6 || d > 21.4) continue;
      let a = (Math.atan2(z, x) - a0) / TAU; a -= Math.floor(a); for (let v = 0; v < 2; v++) { const h = Math.round((v + a) * passo * 2) / 2;
      if (h > T0) break; const borda = d > 20.4 || d < 17.6, Y = Math.floor(h); if (h < .5) continue;
      if (h % 1) { o.poe(x, Y + 1, z, borda ? 'laje_escura' : 'laje_branca'); o.poe(x, Y, z, borda ? cor(Y) : 'vidro');
      } else o.poe(x, Y, z, borda ? cor(Y) : 'marmore_polido'); if (d > 20.6 && h > 2 && (x + z) % 3 === 0) o.poe(x, Y + (h % 1 ? 2 : 1), z, 'grade_ferro'); } }
    for (let i = 0; i < 18; i++) { const k = (i + .5) / 18, a = a0 + k * volta * TAU, h = k * volta * passo;
      o.linha(Math.cos(a) * 17, h - 1, Math.sin(a) * 17, Math.cos(a) * 11, h - 4, Math.sin(a) * 11, 'ferro_placa'); }
    // terraço-arena: disco espelhado que se abre além do prédio
    for (let y = T0 - 6; y < T0; y++) kit.disco(o, 0, y, 0, 11 + (y - T0 + 7) * .9, (x, q, z, d) => d > 9 + (y - T0 + 7) * .9 ? 'concreto' : null);
      const vao = (x, z) => { const d = Math.hypot(x, z); if (d < 16.4 || d > 21.8) return false; let a = (Math.atan2(z, x) - a0) / TAU; a -= Math.floor(a);
      const h = (1 + a) * passo; return h > T0 - 4.6 && h < T0 + .1; };
    kit.disco(o, 0, T0, 0, R, (x, y, z, d) => vao(x,
      z) ? null : d > R - 1 ? 'neon_rosa' : d < 2.4 ? 'neon_ciano' : Math.abs(d - 8) < .5 || Math.abs(d - 16) < .5 ? 'neon_ciano' : (x % 6 === 0 || z % 6 === 0) ? 'ferro_placa' : 'obsidiana');
      for (let i = 0; i < 160; i++) { const a = i / 160 * TAU, x = Math.round(Math.cos(a) * R), z = Math.round(Math.sin(a) * R);
      if (i % 8 === 0) { o.caixa(x, T0 + 1, z, x, T0 + 2, z, 'ferro_placa'); o.poe(x, T0 + 3, z, i % 16 ? 'neon_ciano' : 'neon_rosa');
      } else o.poe(x, T0 + 1, z, 'grade_ferro'); }
    const Y = T0; o.em(0, Y, 0, 0, () => {
      // coroa de painéis rachados flutuando, relógio sem ponteiros atrás do trono
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + .22, x = Math.cos(a) * 24, z = Math.sin(a) * 24, h = 7 + (i * 5) % 6; if (z < -16) continue;
        kit.girado(o, Math.round(x), h, Math.round(z), [((i * 7) % 5 - 2) * .06, -a + Math.PI / 2, ((i * 3) % 5 - 2) * .09], [-3, -2, -.6, 3, 2.4, .6],
        (u, v) => { const b = Math.abs(u) > 2.2 || Math.abs(v - .2) > 1.6;
        return b ? 'ferro_placa' : i % 3 === 0 ? 'letreiro_a' : i % 3 === 1 ? 'letreiro_b' : 'janela_acesa'; }); }
      kit.girado(o, 0, 14, 23, [0, 0, 0], [-10, -10, -.8, 10, 10, .8], (u, v, w) => { const d = Math.hypot(u, v), a = Math.atan2(v, u);
        if (d > 10 || d < 7.4) return d < 1.6 ? 'neon_rosa' : null; if (d > 9.2) return 'neon_ciano';
        return (a / TAU * 12 + 24.5) % 1 > .8 ? 'poste_luz' : 'ferro_placa'; });
      // trono: os últimos bancos do trem empilhados
      o.caixa(-4, 1, 17, 4, 1, 21, 'obsidiana'); for (let x = -3; x <= 3; x++) o.poe(x, 1, 16, 'laje_escura'); o.caixa(-1, 2, 19, 1, 2, 20, 'pano_vermelho');
        o.caixa(-2, 2, 20, 2, 6, 20, 'ferro_placa'); o.caixa(-1, 3, 19, 1, 5, 19, 0); o.caixa(-1, 3, 20, 1, 5, 20, 'pano_vermelho');
        for (const c of [-2, 2]) { o.poe(c, 2, 19, 'ferro_placa'); o.poe(c, 7, 20, 'neon_rosa'); } o.poe(0, 7, 20, 'friso_dourado');
        kit.bau(o, 3, 2, 18, 'chefe');
      // o último trem: um vagão com a porta aberta, encostado na beira
      o.em(20, -1, 9, 3, () => vagao(o, 19, 'neon_rosa', true));
      // cobertura: caixas d'água, dutos, antenas
      for (const [x, z] of [[-12, -8], [10, -11], [-10, 10], [12, 7]]) { o.caixa(x - 1, 1, z - 1, x + 1, 3, z + 1, 'ferro_placa');
        o.caixa(x - 1, 2, z - 1, x + 1, 2, z + 1, 'grade'); o.poe(x, 2, z, 'neon_ciano'); o.poe(x, 4, z, 'laje_escura'); }
        for (const [x, z, h] of [[-19, 9, 14], [-18, -11, 10]]) { o.caixa(x, 1, z, x, h, z, 'grade_ferro'); o.poe(x, h + 1, z, 'neon_rosa'); }
      o.marca('chefe', 0, 1, 0, { quem: 'rei_sem_nome' }); o.marca('luz_fx', 0, 6, 22, { tipo: 'magia' }); o.marca('segredo', 22, 1, 0); });
    // volta: véu de estática na praça
    o.em(24, 0, -14, 3, () => { for (let y = 1; y <= 8; y++) for (let x = -4; x <= 4; x++) { const a = Math.abs(x);
      if (a < 3 && y < 8) o.poe(x, y, 0, 'portal_neon'); else if (a === 3 || y === 8 && a < 4) o.poe(x, y, 0, y % 2 ? 'neon_rosa' : 'neon_ciano'); }
      for (let z = -2; z < 0; z++) for (let x = -2; x <= 2; x++) for (let y = 1; y < 4; y++) o.poe(x, y, z, 0);
      o.marca('portal', 0, 1, 0, { dim: 'eco', lugar: 'chegada_eco' }); });
    kit.viagem(o, 7, 1, -28, 'torre_eco'); o.marca('ninho', -20, 1, -20, { bicho: 'ruido', n: 3, r: 8 });
      for (const [x, z] of [[-26, -14], [-28, 6], [27, 10], [-14, 25], [14, 25]]) { o.caixa(x, 1, z, x, 7, z, 'ferro_placa'); o.poe(x, 8, z, 'poste_luz'); }
      for (const c of [-1, 1]) { o.caixa(c * 10, 1, -30, c * 10, 11, -30, 'ferro_placa'); o.caixa(c * 9, 6, -30, c * 11, 11, -30, 'letreiro_a'); }
      o.caixa(-11, 12, -30, 11, 12, -30, 'neon_ciano');
  }); } };
})();
