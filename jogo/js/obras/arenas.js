// Isekai Sandbox — arenas dos guardiões, Cidadela Umbral e os portões para o Abismo e o Mar Astral (lugares fixos do Atlas).
// Em todas: -z local é a chegada (virada para o centro do mundo), a luta acontece em volta de (0,0) e o selo fica no fundo (+z).
'use strict';
(() => {
  const kit = Obra.kit; if (!kit) { console.error('arenas.js precisa de vilas.js antes'); return; }
  const { um, int, alt, h01, mistura } = kit, TAU = 6.283185;
  // gira a obra para a chegada olhar o centro do mundo
  const rumo = (o, ctx, fn) => { const x = -(ctx.x || 0), z = -(ctx.z || 0); o.em(0, 0, 0, Math.abs(z) >= Math.abs(x) ? (z > 0 ? 2 : 0) : (x > 0 ? 1 : 3), fn);
    };
  // piso circular sobre o terreno, abrindo o céu por cima
  function piso(o, R, id, h = 26) { const M = Math.ceil(R); for (let z = -M; z <= M; z++) for (let x = -M; x <= M; x++) { const d = Math.hypot(x, z);
    if (d > R) continue; const c = alt(o, x, z); for (let y = 0; y > Math.max(c, -20); y--) o.poe(x, y, z, y === 0 ? id(x, z, d) : 'rocha');
    o.poe(x, 0, z, id(x, z, d)); for (let y = 1; y <= Math.max(h > 4 ? 3 : h, c + 1); y++) o.poe(x, y, z, 0); } }
  // esporão cônico inclinado
  const espinho = (o, x, y, z, ang, h, r, id) => kit.girado(o, x, y, z, ang, [-r, 0, -r, r, h, r], (u, v, w) => Math.hypot(u,
    w) <= r * (1 - v / h) + .25 ? (typeof id === 'function' ? id(Math.round(u), v / h, Math.round(w)) : id) : null);
  const luzes = (o, l, id) => { for (const [x, y, z] of l) o.poe(x, y, z, id); };

  // caveira em forma contínua; s = escala (largura ≈ 5,2 s). Olha para -z. mand = abertura da mandíbula (null = sem)
  function caveira(o, x, y, z, s, q = {}) {
    const osso = q.osso || 'osso', olho = q.olho || 'runa_rubra', fundo = q.fundo || 'basalto', chifre = q.chifre || 'basalto', L = 3.6;
    kit.girado(o, x, y, z, q.ang || [0, 0, 0], [-L * s, (q.mand ? -5.2 : -2.3) * s, -3.4 * s, L * s, 3.5 * s, 3.8 * s], (U, V, W) => {
      const u = U / s, v = V / s, w = W / s, a = Math.abs(u), cr = (u / 2.6) ** 2 + ((v - 1.1) / 2.2) ** 2 + ((w - .5) / 2.9) ** 2,
        rosto = a < 1.75 - Math.max(0, -v) * .22 && v > -1.5 && v < 1 && w > -2.5 + a * .25 && w < 1.4,
        testa = a < 2.25 && v > .95 && v < 1.55 && w > -2.7 + a * .35 && w < -.6, maca = a > 1.2 && a < 2.3 && v > -.7 && v < .1 && w > -2.1 + a * .2 && w < .6;
      const od = Math.hypot(a - 1.02, (v - .42) * 1.1), nariz = v > -.85 && v < -.05 && a < .18 + (-v) * .34;
        if (w < -.6 && od < .78) return w > -1.5 ? (od < .5 ? olho : fundo) : 0; if (w < -1.2 && nariz) return w > -1.7 ? fundo : 0;
        if (cr <= 1 || rosto || testa || maca) return osso;
      if (v <= -1.5 && v > -2.15 && a < 1.45 && w < -1.1 && w > -2.35 + a * .3) return Math.floor(u * 2 + 40.5) % 2 ? osso : null;
        if (q.mand) { const m = -1.9 - q.mand;
        if (v < m + .55 && v > m && a < 1.5 && w < -1.1 && w > -2.3 + a * .3) return Math.floor(u * 2 + 40) % 2 ? osso : null;
        if (v <= m && v > m - .75 && a < 1.75 && w > -2.4 + a * .3 && w < 1) return osso;
        if (a > 1.35 && a < 1.85 && v < -.5 && v > m - .4 && w > .1 && w < 1.2) return osso; } return null; });
    if (q.chifres !== 0) o.em(x, y, z, 0, () => { for (const c of [-1, 1]) kit.tubo(o, [[c * 2.1 * s, 2 * s, .4 * s], [c * 3.6 * s, 2.7 * s, .5 * s],
      [c * 4.5 * s, 4.3 * s, .1 * s], [c * 4 * s, 6 * s, -.8 * s]], k => s * (.62 - k * .5), chifre); });
  }
  kit.caveira = caveira; kit.rumo = rumo; kit.piso = piso; kit.espinho = espinho;

  // cavaleiro de pedra com a espada cravada entre os pés. corte = altura em que a estátua quebrou (999 = inteira)
  function cavaleiroPedra(o, x, y, z, rot, corte = 999, ids = ['marmore', 'pedra_lisa', 'friso_dourado']) {
    o.em(x, y, z, rot, () => { const [a0, b0, c0] = ids, sujo = (u, v, w) => h01(Math.round(u), Math.round(v), Math.round(w), 6) < .1 ? 'rocha_musgo' : a0;
      o.caixa(-5, 0, -5, 5, 1, 5, 'pedra_lisa'); o.caixa(-4, 2, -4, 4, 2, 4, b0);
      kit.girado(o, 0, 3, 0, [0, 0, 0], [-6, 0, -4, 6, 20, 4], (u, v, w) => { const a = Math.abs(u);
        if (v > corte + kit.ruido(u * 2 + 50, w * 2 + 50, 3, 4) * 3 - 1.5) return null;
        if (v < 9) { const r = 3.6 - v * .13, d = Math.hypot(u / r, w / (r * .8));
          return d < 1 ? (d > .7 && Math.round(Math.atan2(w, u) * 4) % 2 === 0 ? b0 : sujo(u, v, w)) : null; }
          if (v < 10.4) return Math.hypot(u / 2.9, w / 2.3) < 1 ? c0 : null; if (v < 15) { const l = 2.8 + (v - 10) * .16;
          if (a < l && Math.abs(w) < 2.1 - (v > 14 ? .6 : 0)) return a < 1 && w < -1.2 ? (v > 11 && v < 14 ? c0 : b0) : sujo(u, v, w); }
        if (Math.hypot(a - 3.9, (v - 14) * 1.1, w) < 2) return b0; if (v >= 15 && v < 16 && Math.hypot(u, w) < 1.3) return a0;
          if (v >= 15.6) { const e = Math.hypot(u, (v - 17.3) * .9, w);
          if (e < 2.05) return w < -1.1 && Math.abs(v - 17.3) < .7 && a < 1.5 ? 'runa' : a < .6 && v > 17.6 ? c0 : a0;
          if (a < .7 && w > -1.4 && w < 1.8 && v < 20 - Math.abs(w) * .8) return c0; } return null; });
      if (corte > 13) for (const s of [-1, 1]) kit.tubo(o, [[s * 4, 16, 0], [s * 4.2, 13.5, -2], [s * .9, 13, -4]], 1.1, a0);
        if (corte > 9) { o.caixa(-1, 3, -5, 1, 12, -5, (x, y) => x === 0 ? 'ferro_placa' : 'pedra_lisa'); o.caixa(-2, 13, -5, 2, 13, -5, c0);
        o.caixa(0, 14, -5, 0, 16, -5, b0); o.poe(0, 17, -5, c0); } });
  }

  // ============================================================ Colosso — anfiteatro arruinado de Solária ============================================================
  Reg.obra.arena_colosso = { r: 40, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 90); rumo(o, ctx, () => {
    const R = 23, V = mistura('cantaria', 'cantaria', 'cantaria_musgo', 'cantaria_rachada', 'pedra_lisa');
      piso(o, 38, (x, z, d) => { const a = Math.atan2(z, x); if (d > 34) return z < 0 && Math.abs(x) < 4 ? 'calcamento' : 'capim';
      if (d > R) return V(x, 0, z); if (d < 3) return d < 1.5 ? 'friso_dourado' : 'marmore_polido';
      const sol = Math.abs(((a / TAU * 16 + 32) % 1) - .5) < .5 * (1 - (d - 3) / 6.5); if (d < 9.6 && d > 3) return sol ? 'friso_dourado' : 'pedra_lisa';
      if (Math.abs(d - 10.4) < .6 || Math.abs(d - 19.4) < .6) return h01(x, 0, z, 2) < .8 ? 'marmore_polido' : 'cantaria_musgo';
      if (Math.abs(((a / TAU * 16 + 32) % 1) - .5) * d < .55) return 'pedra_lisa';
      return h01(x, 0, z, 4) < .1 ? 'capim' : h01(x, 0, z, 5) < .5 ? 'calcamento' : 'cantaria'; });
    // arquibancada e arcada externa, comidas pelo tempo. Aberta na chegada
    const inteiro = (a) => .56 + .66 * kit.ruido(Math.cos(a) * 14 + 60, Math.sin(a) * 14 + 60, 7, s);
      for (let z = -37; z <= 37; z++) for (let x = -37; x <= 37; x++) { const d = Math.hypot(x, z);
      if (d < R + .6 || d > 34.6 || (z < 0 && Math.abs(x) < 5) || (z > 20 && Math.abs(x) < 9)) continue;
      const a = Math.atan2(z, x), q = inteiro(a), deg = Math.min(6, Math.floor((d - R) / 1.25));
      if (d < 31) { const topo = Math.min(1 + deg, Math.round(9 * q));
      for (let y = 1; y <= topo; y++) o.poe(x, y, z, y === topo && h01(x, y, z, 3) < .07 ? 'musgo' : V(x, y, z));
      if (d < R + 1.6) { o.poe(x, 1, z, 'pedra_lisa'); o.poe(x, 2, z, h01(x, 2, z, 3) < .7 ? 'laje_pedra' : 0); } }
      else { const H = Math.round(17 * q), t = ((a / TAU * 28 + 56) % 1), arco = Math.abs(t - .5) < .3;
        for (let y = 1; y <= H; y++) { const n = y % 8, vao = arco && n > 0 && n < 6 - (Math.abs(t - .5) > .18 ? 1 : 0) && y < 16;
        if (vao && d > 31.4) continue; o.poe(x, y, z, n === 7 ? 'pedra_lisa' : n === 0 ? 'estatua' : V(x, y, z)); }
        if (H > 15 && h01(x, 1, z, 7) < .3) o.poe(x, H + 1, z, 'cantaria');
        if (rng() < .1 && H > 4) kit.cipo && kit.cipo(o, x + Math.round(Math.cos(a)), H, z + Math.round(Math.sin(a)), int(rng, 2, 6)); } }
    // arco triunfal na chegada
    for (const c of [-1, 1]) { o.caixa(c * 5, 0, -35, c * 9, 15, -29, V); o.caixa(c * 5, 5, -35, c * 9, 5, -29, 'pedra_lisa');
      o.caixa(c * 6, 1, -36, c * 8, 4, -36, 'pedra_lisa'); o.caixa(c * 6, 7, -36, c * 6, 13, -36, 'coluna'); o.caixa(c * 8, 7, -36, c * 8, 13, -36, 'coluna');
      o.poe(c * 7, 10, -36, 'runa'); o.poe(c * 7, 9, -36, 'runa'); o.poe(c * 4, 6, -32, 'estandarte_solaria'); }
      o.caixa(-9, 16, -35, 9, 18, -29, (x, y, z) => x > 4 && y > 16 && kit.ruido(x + 20, z + 50, 3, s) < .55 ? null : y === 16 ? 'pedra_lisa' : V(x, y, z));
      o.caixa(-4, 13, -34, 4, 15, -30, (x, y) => Math.hypot(x, y - 11) < 4.2 ? null : 'pedra_lisa'); o.caixa(-1, 17, -36, 1, 19, -36, 'friso_dourado');
      o.poe(0, 18, -36, 'cristal_azul'); o.caixa(-4, 1, -40, 4, 6, -24, 0);
    // santuário do selo: escadaria, auréola solar gigante e dois cavaleiros
    o.caixa(-8, 1, 25, 8, 4, 36, V); for (let i = 0; i < 4; i++) for (let x = -4; x <= 4; x++) o.poe(x, 1 + i, 22 + i, 'escada_pedra_2');
      for (let i = 1; i < 4; i++) o.caixa(-4, 1, 22 + i, 4, i, 22 + i, 'cantaria'); o.caixa(-8, 4, 26, 8, 4, 36, 'pedra_lisa');
      for (const c of [-5, 5]) o.caixa(c, 1, 22, c, 5, 25, 'pedra_lisa'); for (const c of [-5, 5]) o.poe(c, 6, 22, 'braseiro');
      for (let i = 0; i < 200; i++) { const a = i / 200 * TAU, raio = i % 25 < 7;
      for (const [r, id] of [[8, 'marmore_polido'], [9, 'friso_dourado'], [10, 'marmore_polido'], ...(raio ? [[11, 'friso_dourado'],
      [12, 'friso_dourado']] : [])]) if (!(a > 5.3 && a < 5.9)) { o.poe(Math.cos(a) * r, 14 + Math.sin(a) * r, 34, id);
      if (r < 11) o.poe(Math.cos(a) * r, 14 + Math.sin(a) * r, 35, 'pedra_lisa'); } } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU;
      o.poe(Math.cos(a) * 9, 14 + Math.sin(a) * 9, 33, 'runa'); }
    o.caixa(-1, 5, 29, 1, 5, 31, 'marmore_polido'); o.poe(0, 6, 30, 'selo'); o.marca('selo', 0, 6, 30, { reino: 'solaria' });
      o.marca('luz_fx', 0, 8, 30, { tipo: 'magia' }); kit.bau(o, 4, 5, 30, 'chefe'); cavaleiroPedra(o, -14, 0, 28, 0); cavaleiroPedra(o, 14, 0, 28, 0, 8);
    // restos do colosso: cabeça tombada, mão saindo do chão, espada encostada
    kit.girado(o, 14, 3, -11, [.35, 2.3, .6], [-4.4, -4, -4.4, 4.4, 5, 4.4], (u, v, w) => { const e = Math.hypot(u, v * .9, w);
      if (e > 4.3 || v < -3.2) return null; if (w < -2.4 && Math.abs(v - .3) < .9 && Math.abs(u) < 3) return 'basalto';
      return Math.abs(u) < .7 && v > 0 ? 'friso_dourado' : h01(Math.round(u), Math.round(v), Math.round(w), 3) < .16 ? 'rocha_musgo' : 'marmore'; });
    o.em(-15, 0, -7, 1, () => { o.caixa(-3, 0, -1, 3, 4, 1, 'marmore'); o.caixa(-3, 1, -1, 3, 1, 1, 'friso_dourado');
      [[-3, 8], [-1, 10], [1, 9], [3, 7]].forEach(([x, h]) => { kit.tubo(o, [[x, 4, 0], [x * 1.1, h - 2, -.6], [x * 1.15, h, -2.4]], .9, 'marmore'); });
      kit.tubo(o, [[-4, 2, 0], [-6, 4, -1], [-6, 6, -2.4]], 1, 'marmore'); });
    kit.girado(o, 27, 0, 6, [0, 0, .42], [-1.6, 0, -.6, 1.6, 26, .6],
      (u, v) => v < 19 ? (Math.abs(u) < .6 ? 'ferro_placa' : 'pedra_lisa') : v < 20.6 ? 'friso_dourado' : Math.abs(u) < .8 ? 'tabua_escura' : null);
    for (const [x, z, h] of [[-10, 13, 4], [11, 12, 2], [-4, -16, 3], [6, 17, 5], [-17, 6, 2]]) { o.caixa(x, 1, z, x + 1, h, z + 1, 'coluna');
      o.caixa(x - 1, 0, z - 1, x + 2, 0, z + 2, 'pedra_lisa'); } kit.girado(o, 4, 1, -14, [0, .5, 1.57], [-1, 0, -1, 1, 7, 1], () => 'coluna');
    o.marca('chefe', 0, 1, 0, { quem: 'colosso' }); kit.viagem(o, 7, 1, -39, 'arena_colosso'); o.poe(7, 0, -39, 'pedra_lisa');
      for (let i = 0; i < 60; i++) { const a = rng() * TAU, d = 8 + rng() * 28, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      for (let y = 12; y >= 0; y--) if (o.pega(x, y, z) > 0) { if (SOLID[o.pega(x, y, z)] && KIND[o.pega(x, y, z)] === K.CUBE && o.pega(x, y + 1,
      z) <= 0) o.poe(x, y + 1, z, um(rng, ['relva_alta', 'flor_branca', 'flor_amarela', 'flor_azul'])); break; } }
      for (const [x, z, t] of [[-30, -22, 'carvalho'], [31, -20, 'carvalho'], [-33, 14, 'betula']]) kit.arvore(o, x, Math.max(0, alt(o, x, z)), z, t, rng,
      1.2); for (const x of [-6, 6]) o.poe(x, 1, -26, 'braseiro');
  }); } };

  // ============================================================ Oni — portão gigante e o salão da máscara ============================================================
  Reg.obra.arena_oni = { r: 40, faz(o, ctx) { const { rng } = ctx; rumo(o, ctx, () => {
    const R = 22; piso(o, 38, (x, z, d) => { if (d < 2.2) return 'laca'; if (d < 3.2) return 'friso_dourado';
      if (d < R) return Math.abs(x) < 2 && z < 0 ? 'calcamento' : Math.floor(d / 1.6) % 3 === 0 ? 'pedra_lisa' : 'cascalho';
      if (d < R + 1.4) return 'pedra_lisa'; if (Math.abs(x) < 5 && z < 0) return 'calcamento'; return h01(x, 0, z, 3) < .25 ? 'musgo' : 'capim'; });
    // muro baixo com telhinha, quebrado em pontos
    for (let i = 0; i < 230; i++) { const a = i / 230 * TAU, x = Math.round(Math.cos(a) * 26), z = Math.round(Math.sin(a) * 26);
      if ((z < 0 && Math.abs(x) < 9) || (z > 0 && Math.abs(x) < 13)) continue; if (kit.ruido(x + 80, z + 80, 5, 3) < .22) { o.poe(x, 1, z, 'cantaria_musgo');
      continue; } o.poe(x, 1, z, 'cantaria'); o.poe(x, 2, z, 'reboco'); o.poe(x, 3, z, i % 9 < 1 ? 'tabua_escura' : 'reboco');
      const ax = Math.abs(x) > Math.abs(z), X = ax ? Math.sign(x) : 0, Z = ax ? 0 : Math.sign(z); o.poe(x, 4, z, 'telha_preta');
      o.poe(x + X, 4, z + Z, ax ? (X > 0 ? 'telha_preta_1' : 'telha_preta_0') : (Z > 0 ? 'telha_preta_3' : 'telha_preta_2'));
      o.se(x - X, 4, z - Z, ax ? (X > 0 ? 'telha_preta_0' : 'telha_preta_1') : (Z > 0 ? 'telha_preta_2' : 'telha_preta_3')); }
    // caminho de torii
    for (const [z, h] of [[-38, 7], [-35, 8]]) kit.torii(o, 0, 0, z, 4, h);
    // grande portão de dois andares
    o.em(0, 0, -28, 0, () => { for (const x of [-8, -5, 5, 8]) for (const z of [-2, 2]) { o.caixa(x, 0, z, x, 9, z, 'laca'); o.poe(x, 1, z, 'tabua_escura');
      o.poe(x, 9, z, 'friso_dourado'); }
      for (const c of [-1, 1]) { o.caixa(c * 6, 1, -1, c * 7, 8, 1, (x, y, z) => z === -1 || z === 1 ? (y < 3 ? 'tabua_escura' : 'reboco') : 0);
      o.caixa(c * 6, 1, -1, c * 7, 7, -1, 0); o.em(c * 6.5 | 0, 1, 0, 0, () => { o.caixa(0, 0, 0, 0, 3, 0, 'laca'); o.poe(0, 4, 0, 'bloco_ouro');
      o.poe(0, 5, 0, 'osso'); o.poe(0, 2, -1, 'braseiro'); }); } o.caixa(-9, 10, -3, 9, 10, 3, 'tabua_escura'); kit.quatro(o, -8, -2, 8, 2, 9, 'preta', 3, 3);
      o.oca(-7, 12, -2, 7, 15, 2, (x, y, z) => (x + 21) % 3 === 0 ? 'laca' : y === 12 || y === 15 ? 'tabua_escura' : 'shoji', 'tabua_escura');
      kit.irimoya(o, -7, -2, 7, 2, 14, 'preta', 'x', 3, 'laca'); for (const x of [-4, 0, 4]) { o.poe(x, 9, 0, 'tabua_escura');
      o.poe(x, 8, 0, 'lanterna_papel'); } for (const x of [-9, 9]) { o.poe(x, 9, -3, 'lanterna_papel'); o.poe(x, 9, 3, 'lanterna_papel'); }
      o.poe(0, 12, -3, 'friso_dourado'); o.poe(0, 13, -3, 'runa_rubra'); });
    // salão da máscara: a boca do oni é a porta do selo
    o.em(0, 0, 29, 0, () => { const pele = (u, v, w) => h01(Math.round(u), Math.round(v), Math.round(w), 4) < .05 ? 'tijolo_rubro' : 'laca';
      kit.lote(o, -12, -5, 12, 8, 28);
      kit.girado(o, 0, 9, 0, [0, 0, 0], [-11, -9, -5, 11, 10, 7], (u, v, w) => { const a = Math.abs(u), larg = v < -3 ? 10 - (-3 - v) * .7 : 10.4 - Math.max(0,
        v - 4) * .7, face = (a / larg) ** 2.6 + (w > 0 ? (w / 6.5) ** 2 : (w / 4.6) ** 2) + (v > 0 ? (v / 9.6) ** 3 : 0); if (face > 1) return null;
        const f = w < -4.4 * Math.sqrt(Math.max(0, 1 - (a / larg) ** 2.6)) + 1.7;
        if (a < 5.6 && v < -1.4 + (a > 3.4 ? -(a - 3.4) * .5 : 0) && v > -9) { if (f && v > -3.2 && a < 5) { if (a > 3.2 && a < 4.6) return 'marmore_polido';
          return Math.floor(u + 40.5) % 2 ? 'marmore_polido' : 0; } return w > 5 ? 'tijolo_rubro' : 0; }
          if (f && a > 2.2 && a < 6.6) { const lim = 2.4 + (a - 2.2) * .5, base = .4 + (a - 2.2) * .28;
          if (v > base && v < lim) return a > 3.6 && a < 5 && v < lim - .4 ? 'runa_rubra' : 'bloco_ouro'; if (v >= lim && v < lim + 1.6) return 'basalto'; }
          if (f && a < 1.7 && v > -1.2 && v < 1.6) return a < .7 ? 'laca' : 'tijolo_rubro'; if (f && a < .8 && v > 4 && v < 7) return 'friso_dourado';
          return pele(u, v, w); });
      kit.girado(o, 0, 9, -3, [0, 0, 0], [-1.6, -1.4, -2.6, 1.6, 1.8, 1], (u, v, w) => Math.abs(u) < 1.5 - Math.max(0, v) * .5 && w > -2.4 + Math.max(0,
        v) * 1.1 ? 'laca' : null);
        for (const c of [-1, 1]) { kit.tubo(o, [[c * 5, 16.5, 0], [c * 8, 20, -1], [c * 8.4, 25, -2.6]], k => 2 - k * 1.5, 'friso_dourado');
        kit.tubo(o, [[c * 4.4, 2.4, -5], [c * 5, 5, -6], [c * 4.6, 7, -6.4]], k => 1.2 - k * .7, 'marmore_polido');
        for (let i = 0; i < 7; i++) kit.tubo(o, [[c * 9.4, 3 + i * 2, 1.5], [c * (11.5 + i % 2), 4 + i * 2.2, 1 - i * .2], [c * (12 + i % 3), 2.4 + i * 2.6,
        0]], k => 1 - k * .6, i % 2 ? 'basalto' : 'tabua_escura'); }
      // garganta: tapete vermelho até o altar
      o.caixa(-4, 0, -6, 4, 0, 6, 'tabua_escura'); o.caixa(-4, 1, -4, 4, 6, 4, 0); o.caixa(-5, 1, 5, 5, 7, 5, 'tijolo_rubro');
        o.caixa(-1, 1, -6, 1, 1, 1, 'tapete'); o.caixa(-2, 1, 2, 2, 1, 4, 'laje_escura'); o.caixa(-1, 1, 3, 1, 1, 4, 'laca'); o.poe(0, 2, 3, 'selo');
        o.marca('selo', 0, 2, 3, { reino: 'hana' }); kit.bau(o, 3, 1, 1, 'chefe'); luzes(o, [[-3, 6, -1], [3, 6, -1], [0, 6, 2]], 'lanterna_papel');
        for (const [x, y, z] of [[-3, 7, -1], [3, 7, -1], [0, 7, 2]]) o.poe(x, y, z, 'tabua_escura'); o.marca('luz_fx', 0, 3, 3, { tipo: 'magia' }); });
    // clavas gigantes, tambores, lanternas de pedra: cobertura na luta
    const clava = (x, z, ang) => kit.girado(o, x, 0, z, ang, [-2.4, -1, -2.4, 2.4, 15, 2.4], (u, v, w) => { const r = v < 9 ? 1.4 + v * .1 : .8,
      d = Math.hypot(u, w); if (v > 14) return d < 1.4 ? 'friso_dourado' : null;
      if (d < r) return v > 9 ? (Math.round(v) & 1 ? 'pano_vermelho' : 'tabua_escura') : Math.round(v) % 4 === 0 ? 'friso_dourado' : 'ferro_placa';
      return v < 9 && d < r + 1 && Math.round(v) % 2 === 1 && Math.abs(Math.sin(Math.atan2(w, u) * 2)) < .5 ? 'basalto' : null; });
      clava(-13, 7, [.12, 0, .3]); clava(12, 9, [.1, 0, -.24]); clava(15, -9, [-.1, 0, -.2]);
    for (const [x, z] of [[-14, -8], [-6, 15], [8, -14]]) { o.caixa(x - 1, 1, z - 1, x + 1, 1, z + 1, 'cantaria'); o.caixa(x, 2, z, x, 3, z, 'estatua');
      o.caixa(x - 1, 4, z - 1, x + 1, 4, z + 1, 'pedra_lisa'); o.poe(x, 5, z, 'poste_luz'); kit.quatro(o, x, z, x, z, 6, 'preta', 1); }
      for (const c of [-1, 1]) { o.em(c * 17, 0, 17, 0, () => { o.caixa(-2, 1, 0, 2, 1, 1, 'tabua_escura');
      kit.girado(o, 0, 5, 0, [0, 0, 0], [-3.4, -3.4, -2, 3.4, 3.4, 2], (u, v, w) => { const d = Math.hypot(u, v);
      return d > 3.4 ? null : Math.abs(w) > 1.3 ? (d < 1.2 ? 'laca' : d > 2.7 ? 'friso_dourado' : 'pano_branco') : 'laca'; }); }); }
    for (const [x, z] of [[-11, -17], [11, -17], [-19, 2], [19, 2]]) { o.caixa(x, 1, z, x, 2, z, 'ferro_placa'); o.poe(x, 3, z, 'braseiro');
      o.marca('luz_fx', x, 4, z, { tipo: 'fogueira' }); }
      for (const [x, z, t, k] of [[-31, -14, 'rubro', 1.5], [30, -16, 'rubro', 1.4], [-32, 8, 'dourado', 1.4], [32, 6, 'rubro', 1.6], [-26, 24, 'rubro', 1.5],
      [26, 25, 'dourado', 1.4], [-20, -31, 'rubro', 1.2], [20, -31, 'dourado', 1.2]]) kit.arvore(o, x, Math.max(0, alt(o, x, z)), z, t, rng, k);
      for (let i = 0; i < 70; i++) { const a = rng() * TAU, d = 5 + rng() * 30, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (o.pega(x, 0, z) > 0 && o.pega(x, 1, z) <= 0) o.poe(x, 1, z, 'folhas_caidas'); }
    o.marca('luz_fx', 0, 10, 0, { tipo: 'petala' }); o.marca('chefe', 0, 1, 0, { quem: 'oni' }); kit.viagem(o, 6, 1, -36, 'arena_oni');
      for (let z = -36; z < -31; z++) for (const x of [-4, 4]) if (z % 2) kit.poste(o, x + Math.sign(x) * 2 * (z % 4 ? 1 : 1), z, 'hana', 0);
  }); } };

  // ============================================================ Rainha Espinho — o jardim sob a coroa de espinhos ============================================================
  // rosa gigante vista de qualquer lado: anéis de pétalas com sulcos
  function rosa(o, x, y, z, r, cor = 'pano_vermelho', miolo = 'tijolo_rubro') { const R = Math.ceil(r);
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b); if (d > r) continue;
    const an = Math.atan2(b, a), e = (d + .8 * Math.sin(an * 3 + d * 1.3)) / 1.9, sulco = ((e % 1) + 1) % 1 < .3 && d > .8,
    h = Math.round(r * .95 * Math.sqrt(Math.max(0, 1 - (d / r) ** 2 * .82))) - (sulco ? 1 : 0), base = -Math.round(r * .45 * Math.sqrt(Math.max(0,
    1 - (d / r) ** 2))); for (let q = base; q <= h; q++) o.poe(x + a, y + q, z + b, sulco || q < 0 && d < r - 1.4 ? miolo : cor); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU;
    o.linha(x, y - Math.round(r * .4), z, x + Math.cos(a) * r * 1.1, y - Math.round(r * .3), z + Math.sin(a) * r * 1.1, 'musgo'); } }
  Reg.obra.arena_rainha = { r: 40, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 90); rumo(o, ctx, () => {
    const R = 23, agua = (x, z) => { const d = Math.hypot(x, z); return d > 9 && d < R - 1 && kit.ruido(x + 100, z + 100, 6, s) > .7 && Math.abs(x) > 3; };
      piso(o, 38, (x, z, d) => d < 2.6 ? 'cristal_rosa' : d < 3.6 ? 'cantaria_musgo' : d < R && Math.abs(Math.sin(Math.atan2(z,
      x) * 3)) * d < 1.2 && d < 12 ? 'marmore' : agua(x, z) ? 'lama' : d < R && h01(x, 0, z,
      3) < .32 ? 'cantaria_musgo' : Math.abs(x) < 3 && z < 0 ? 'cantaria_musgo' : h01(x, 1, z, 3) < .5 ? 'musgo' : 'capim');
      for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (agua(x, z)) { o.poe(x, 0, z, 'agua'); if (rng() < .2) o.poe(x, 1, z, 'ninfeia'); }
    // cerca viva em dois anéis, com passagem
    for (let i = 0; i < 260; i++) { const a = i / 260 * TAU, x = Math.cos(a), z = Math.sin(a); if (z < 0 && Math.abs(x) < .18) continue;
      const h = 4 + Math.round(kit.ruido(x * 20 + 60, z * 20 + 60, 4, s) * 4); for (let q = 1; q <= h; q++) { o.poe(x * 27, q, z * 27, 'folha');
      o.poe(x * 28, q, z * 28, 'folha'); } if (rng() < .28) o.poe(x * 26, 1 + rng() * h, z * 26, um(rng, ['chapeu_rubro', 'cristal_rosa', 'folha_cerejeira']));
      if (i % 13 === 0) o.poe(x * 25, 1, z * 25, 'espinhos'); }
    // coroa: nove trepadeiras gigantes que se curvam para dentro e florescem
    const vinha = (x, y, z) => h01(x, y, z, 5) < .3 ? 'rocha_musgo' : h01(x, y, z, 6) < .25 ? 'folha' : 'musgo'; const N = 9;
      for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + (i + .5) / N * TAU, h = 19 + h01(i, 1, 1, s) * 8, t = a + (i % 2 ? .5 : -.45),
      P = [[Math.cos(a) * 33, -1, Math.sin(a) * 33], [Math.cos(a) * 31, h * .5, Math.sin(a) * 31], [Math.cos(a) * 25, h * .95, Math.sin(a) * 25],
      [Math.cos(t) * 15, h + 1, Math.sin(t) * 15], [Math.cos(t) * 9, h - 5, Math.sin(t) * 9]]; kit.tubo(o, P, k => 2.3 - k * 1.5, vinha);
      for (let j = 2; j < 14; j++) { const k = j / 14 * 4, q = Math.min(3, k | 0), f = k - q, p = [0, 1, 2].map(c => lerp(P[q][c], P[q + 1][c], f)),
      b = j * 2.4; o.linha(p[0], p[1], p[2], p[0] + Math.cos(b) * 3.6, p[1] + 1.4, p[2] + Math.sin(b) * 3.6, 'basalto'); }
      rosa(o, Math.round(P[4][0]), Math.round(P[4][1]) - 1, Math.round(P[4][2]), 2.7 + (i % 3) * .5, i % 3 === 1 ? 'pano_branco' : 'pano_vermelho',
      i % 3 === 1 ? 'folha_cerejeira' : 'tijolo_rubro'); }
    // trono: flor aberta colossal
    o.em(0, 0, 30, 0, () => { kit.lote(o, -9, -6, 9, 8, 20); for (let y = 0; y <= 4; y++) kit.disco(o, 0, y, 0, 7 - y * .7, (x, q, z) => vinha(x, q, z));
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU - Math.PI / 2, f = Math.sin(a) < -.6; if (f && Math.abs(Math.cos(a)) < .5) continue;
      const L = 7 + i % 2 * 2;
      kit.girado(o, Math.round(Math.cos(a) * 3.6), 4, Math.round(Math.sin(a) * 3.6), [0, 0, 0], [-10, 0, -10, 10, 13, 10], (u, v, w) => {
      const c = u * Math.cos(a) + w * Math.sin(a), l = -u * Math.sin(a) + w * Math.cos(a), k = v / L; if (k > 1 || k < 0) return null;
      const curva = 1 + 5 * k * k, meia = 2.9 * Math.sin(Math.min(1, k * .9 + .12) * 3.1) + .3;
      return Math.abs(c - curva) < .9 && Math.abs(l) < meia ? (k > .8 ? 'cristal_rosa' : Math.abs(l) < .6 || Math.abs(l) > meia - .8 ? 'tijolo_rubro' : 'pano_vermelho') : null;
      }); } kit.disco(o, 0, 5, 0, 3.4, 'folha_dourada'); kit.disco(o, 0, 4, 0, 3.6, 'musgo'); kit.disco(o, 0, 5, 0, 1.5, 'friso_dourado');
      o.poe(0, 6, 0, 'selo'); o.marca('selo', 0, 6, 0, { reino: 'sylva' }); o.marca('luz_fx', 0, 8, 0, { tipo: 'petala' }); kit.bau(o, 2, 5, 1, 'chefe');
      o.poe(2, 4, 1, 'musgo');
      for (let i = 0; i < 9; i++) { const z = -9 + i, y = Math.ceil((i + 1) / 2);
        for (let x = -1; x <= 1; x++) { for (let q = 1; q < y; q++) o.poe(x, q, z, 'rocha_musgo'); o.poe(x, y, z, i % 2 ? 'cantaria_musgo' : 'laje_pedra');
        for (let q = 1; q < 5; q++) o.poe(x, y + q, z, 0); } } });
    // cobertura: floreiras de pedra, colunas e estátuas envoltas em espinho
    for (const [x, z, t] of [[-12, -9, 0], [13, -7, 1], [-15, 7, 1], [11, 11, 0], [-4, 16, 2], [5, -16, 2]]) { kit.disco(o, x, 1, z, 1.9, 'cantaria_musgo');
      if (t === 0) { kit.disco(o, x, 2, z, 1.9, 'cantaria_musgo', 1); o.poe(x, 2, z, 'musgo'); rosa(o, x, 4, z, 1.9);
      } else { o.caixa(x, 1, z, x, t === 1 ? 7 : 4, z, 'coluna'); o.poe(x, t === 1 ? 8 : 5, z, t === 1 ? 'braseiro' : 'estatua');
      kit.tubo(o, [[x + 1.6, 1, z], [x, 2.6, z + 1.6], [x - 1.6, 4, z], [x, 5.4, z - 1.6]], .6, 'musgo'); } }
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .2, x = Math.round(Math.cos(a) * 24), z = Math.round(Math.sin(a) * 24);
      if (z < 0 && Math.abs(x) < 6 || z > 18 && Math.abs(x) < 5) continue; o.poe(x, 1, z, i % 2 ? 'espinhos' : 'chapeu_rubro');
      if (i % 4 === 0) { kit.poste(o, x, z, 'pantano', 0); } }
    // arco de rosas na chegada
    for (const c of [-1, 1]) kit.tubo(o, [[c * 5, 0, -34], [c * 5.4, 6, -34], [c * 3, 10, -34], [0, 11.4, -34]], 1.1, vinha);
      for (const [x, y] of [[-5, 4], [5, 5], [-4, 9], [4, 9], [0, 12]]) rosa(o, x, y, -35, 1.6, y > 10 ? 'pano_branco' : 'pano_vermelho',
      y > 10 ? 'folha_cerejeira' : 'tijolo_rubro');
      for (let y = 1; y < 6; y++) for (let x = -3; x <= 3; x++) for (let z = -39; z < -24; z++) o.poe(x, y, z, 0);
      o.marca('luz_fx', 0, 6, 0, { tipo: 'petala' }); o.marca('chefe', 0, 1, 0, { quem: 'rainha_espinho' }); kit.viagem(o, 6, 1, -37, 'arena_rainha');
      for (let i = 0; i < 170; i++) { const a = rng() * TAU, d = 5 + rng() * 32, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d),
      b = o.pega(x, 0, z);
      if ((b === ID.musgo || b === ID.capim) && o.pega(x, 1, z) <= 0) o.poe(x, 1, z, um(rng, ['samambaia', 'flor_rubra', 'flor_vermelha', 'cogumelo_lume',
      'relva_alta', 'lirio_lua'])); } for (const [x, z] of [[-34, -12], [34, -10]]) kit.arvore(o, x, Math.max(0, alt(o, x, z)), z, 'salgueiro', rng, 1.1);
  }); } };

  // ============================================================ Skaldrun — a cratera de gelo ============================================================
  Reg.obra.arena_dragao = { r: 44, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 90); rumo(o, ctx, () => {
    const R = 25, G = (u, k, w) => k > .86 ? 'cristal_azul' : h01(u + 9, Math.round(k * 20), w + 9, 4) < .25 ? 'tijolo_gelo' : 'gelo_azul';
      piso(o, 41, (x, z, d) => { const fenda = Math.abs(kit.ruido(x + 100, z + 100, 7, s) - .5) < .022 && d < R;
      return d < R ? (fenda ? 'cristal_azul' : kit.ruido(x + 60, z + 60, 5, s + 2) < .38 ? 'neve' : 'gelo_azul') : h01(x, 0, z, 3) < .2 ? 'gelo_azul' : 'neve';
      }, 30);
    // coroa de estacas de gelo inclinadas para fora
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + rng() * .1, d = 29 + rng() * 6, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (z < 0 && Math.abs(x) < 9) continue; const h = 9 + rng() * 13 + (z > 10 ? 6 : 0);
      espinho(o, x, -1, z, [Math.sin(a) * .26, 0, -Math.cos(a) * .26], h, 2.2 + h * .09, G); }
      for (let i = 0; i < 40; i++) { const a = rng() * TAU, d = 26.5 + rng() * 3, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (z < 0 && Math.abs(x) < 6) continue; rng() < .5 ? o.poe(x, 1, z, 'ponta_azul') : espinho(o, x, 0, z, [0, 0, 0], 3 + rng() * 3, 1.3, G); }
    // costelas de um dragão antigo formando o corredor de chegada
    for (let i = 0; i < 6; i++) { const z = -41 + i * 3.4, h = 9 + Math.sin(i * .6 + .5) * 2.4;
      for (const c of [-1, 1]) { kit.tubo(o, [[c * 1.2, h, z], [c * 5, h - .6, z], [c * 7, h * .5, z - .4], [c * 5.6, 0, z - 1]], k => 1.05 - k * .35, 'osso');
      } o.esfera(0, Math.round(h + .6), Math.round(z), 1.5, 'osso'); o.poe(0, Math.round(h + 2.4), Math.round(z), 'osso'); } o.caixa(-3, 1, -43, 3, 5, -22, 0);
    // guerreiros congelados e pilares: cobertura
    const congelado = (x, z) => { const f = z > 0 ? 1 : -1; kit.disco(o, x, 1, z, 2.3, 'neve');
      for (const [a, y, b, id] of [[-1, 2, 0, 'pano_azul'], [1, 2, 0, 'pano_azul'], [-1, 3, 0, 'pano_azul'], [1, 3, 0, 'pano_azul'], [0, 3, 0, 'pano_azul'],
      [0, 4, 0, 'friso_dourado'], [-1, 4, 0, 'ferro_placa'], [1, 4, 0, 'ferro_placa'], [0, 5, 0, 'ferro_placa'], [-1, 5, 0, 'ferro_placa'], [1, 5, 0,
      'ferro_placa'], [0, 6, 0, 'marmore'], [0, 7, 0, 'ferro_placa'], [-2, 4, 0, 'friso_dourado'], [-2, 5, 0, 'pano_azul'], [2, 5, 0,
      'ferro_placa']]) o.poe(x + a, y, z + b, id); for (let y = 2; y < 9; y++) o.poe(x + 2, y, z + f, y === 8 ? 'ponta_azul' : 'cerca');
      for (let y = 2; y < 6; y++) for (let a = -2; a <= 1; a++) if (h01(x + a, y, z, 4) < .8 - y * .06) o.poe(x + a, y, z - f, 'gelo');
      o.poe(x - 2, 2, z + f, 'ponta_azul'); o.poe(x - 2, 2, z, 'gelo'); }; for (const [x, z] of [[-9, -14], [12, -11], [-16, 3], [15, 7]]) congelado(x, z, 5);
      for (const [x, z, h] of [[-11, 13, 9], [8, 16, 7], [18, -2, 8], [-3, -19, 6]]) { espinho(o, x, 0, z, [(rng() - .5) * .16, 0, (rng() - .5) * .16], h, 2.3,
      G); }
    // ninho no fundo, com ovos e o selo num altar de gelo; crânio do antepassado por trás
    o.em(0, 0, 31, 0, () => { kit.lote(o, -9, -7, 9, 5, 22); for (let y = 1; y <= 3; y++) kit.disco(o, 0, y, 0, 8.4 - y * .8, y === 3 ? 'neve' : 'gelo_azul');
      for (let i = 0; i < 90; i++) { const a = rng() * TAU, r = 5 + rng() * 1.4; if (Math.sin(a) < -.75) continue;
      o.linha(Math.cos(a) * r, 3 + rng() * 2, Math.sin(a) * r, Math.cos(a + .5) * r, 3.4 + rng() * 2, Math.sin(a + .5) * r, um(rng, ['osso', 'pinheiro',
      'pinheiro'])); } for (let i = 0; i < 7; i++) { const z = -9 + i, y = Math.ceil((i + 1) / 2);
      for (let x = -1; x <= 1; x++) { for (let q = 1; q < y; q++) o.poe(x, q, z, 'gelo_azul');
      if (i < 6) o.poe(x, y, z, i % 2 ? 'tijolo_gelo' : 'laje_branca'); for (let q = 1; q < 5; q++) o.poe(x, y + q, z, 0); } }
      kit.disco(o, 0, 4, 1, 1.6, 'tijolo_gelo'); o.poe(0, 5, 1, 'selo'); o.marca('selo', 0, 5, 1, { reino: 'nivea' });
      for (const [x, z] of [[-3, 0], [3, 2], [-2, 3]]) o.poe(x, 4, z, 'ovo_dragao'); kit.bau(o, 3, 4, -1, 'chefe');
      o.marca('luz_fx', 0, 7, 1, { tipo: 'magia' }); });
    // crânio de dragão alongado pairando sobre o ninho
    // visto de frente e de cima: focinho comprido, órbitas acesas, arcada, dentes, coroa de chifres
    { const P = kit.girado(o, 0, 20, 37, [-.82, 0, 0], [-7, -4, -15, 7, 5, 6], (u, v, w) => { const a = Math.abs(u), t = clamp((w + 14) / 17, 0, 1),
      larg = 1.9 + 4.4 * smooth(.25, .95, t) + (t < .16 ? .7 : 0), h = 1.5 + t * 2.3; if (w < -14 || a > larg) return null;
      const orb = Math.hypot((a - 3.4) * 1.05, (w + 2.6) * .8); if (v > .3 && orb < 1.9) return v > 1.2 ? 0 : orb < 1.5 ? 'luz_cristal' : 'gelo_azul';
      if (v > 0 && Math.hypot(a - 1.2, w + 12) < .95) return v > 1 ? 0 : 'gelo_azul';
      const topo = h * Math.sqrt(1 - (a / larg) ** 2 * .75) + (orb < 3 ? .9 : 0) + (a < .7 ? .6 : 0); if (v > topo) return null;
      if (v < -1) return v > -3.2 && a > larg - 1.3 && w < -2 && Math.round(w) % 2 === 0 ? 'marmore' : null;
      if (a < .6 && v > topo - 1.1 && w < -5) return 'marmore';
      return v > topo - 1.2 && h01(Math.round(u), Math.round(v), Math.round(w), 3) < .12 ? 'neve' : 'osso'; });
      for (const c of [-1, 1]) for (const [L, r] of [[[[4, 2, 3], [7, 4, 7], [8, 9, 10]], 1.6], [[[5.4, 0, 1], [9, 0, 4], [11, 3, 8]], 1.2], [[[2, 3, 4],
        [3, 7, 8], [3, 12, 9]], 1.1]]) kit.tubo(o, L.map(([a, b, d]) => P(c * a, b, d)), k => r * (1.05 - k * .75), 'osso'); }
 for (const c of [-1, 1]) { espinho(o, c * 4, 0, 38, [0, 0, c * .08], 15, 2.6, G);
   for (const [x, y, z] of [[5, 5, 29], [7, 4, 33], [4, 9, 36]]) { o.poe(c * x, y, z, 'cristal_azul'); o.poe(c * x, y + 1, z, 'ponta_azul'); } }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, x = Math.round(Math.cos(a) * 22.5), z = Math.round(Math.sin(a) * 22.5);
      if (z < 0 && Math.abs(x) < 5) continue; o.poe(x, 1, z, 'cristal_azul'); o.poe(x, 2, z, 'ponta_azul'); } o.marca('chefe', 0, 1, 0, { quem: 'skaldrun' });
      kit.viagem(o, 5, 1, -40, 'arena_dragao'); o.marca('baleia', 0, 40, 0, {});
  }); } };

  // ============================================================ Titã de Latão — fundição abandonada ============================================================
  const engrenagem = (o, x, y, z, r, id, eixo = 'z', dentes = 0) => { const n = dentes || Math.round(r * 1.7);
    kit.girado(o, x, y, z, eixo === 'x' ? [0, Math.PI / 2, 0] : eixo === 'y' ? [Math.PI / 2, 0, 0] : [0, 0, 0], [-r - 2, -r - 2, -.6, r + 2, r + 2, .6],
    (u, v) => { const d = Math.hypot(u, v), a = Math.atan2(v, u); if (d < 1.4) return 'friso_dourado'; if (d < r * .28) return id;
    if (d > r - 2.2 && d <= r) return id; if (d > r && d < r + 1.7) return (a / TAU * n + 50) % 1 < .5 ? id : null;
    return Math.abs(Math.sin(a * 2.5)) * d < 1.1 && d < r ? id : null; }); };
  kit.engrenagem = engrenagem;
  Reg.obra.arena_tita = { r: 44, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 90); rumo(o, ctx, () => {
    const R = 24, canal = (x, z,
      d) => (Math.abs(d - 13.5) < 1 && Math.abs(x) > 2.5) || (d >= 13.5 && d < R + 9 && Math.abs(Math.abs(x) - Math.abs(z)) < 1.2 && z > 0);
      piso(o, 41, (x, z, d) => d < 3 ? 'latao' : d < 4 ? 'friso_dourado' : d < R + 1 ? ((Math.floor((x + 80) / 4) + Math.floor((z + 80) / 4)) % 2 ? 'ferro_placa' : Math.abs((x + 80) % 4) < 1 && Math.abs((z + 80) % 4) < 1 ? 'latao_rebite' : h01(x,
      0, z, 3) < .1 ? 'cinza' : 'ferro_placa') : d < 33 ? (h01(x, 0, z, 3) < .5 ? 'cascalho' : 'cantaria') : h01(x, 0, z, 4) < .4 ? 'cinza' : 'basalto', 34);
    for (let z = -34; z <= 34; z++) for (let x = -34; x <= 34; x++) { const d = Math.hypot(x, z); if (canal(x, z, d)) { o.poe(x, -2, z, 'basalto');
      o.poe(x, -1, z, 'lava'); o.poe(x, 0, z, 'grade'); } }
    // casca da fábrica: parede de tijolo em arco com janelões, cortada pelo tempo
    for (let i = 0; i < 330; i++) { const a = i / 330 * TAU, x = Math.cos(a), z = Math.sin(a); if (z < 0 && Math.abs(x) < .3) continue;
      const H = Math.round(7 + 15 * kit.ruido(x * 30 + 90, z * 30 + 90, 9, s) + (z > .3 ? 6 : 0)), t = (a / TAU * 26 + 52) % 1, pil = t < .16;
      for (const r of pil ? [30, 31, 32] : [31]) for (let y = 0; y <= H; y++) { const vao = !pil && y > 3 && y % 11 > 3 && y % 11 < 10 && t > .3 && t < .86;
      o.poe(x * r, y, z * r, vao ? (h01(Math.round(x * r), y, Math.round(z * r),
      5) < .5 ? 'vidro' : (y % 11 === 6 ? 'grade' : 0)) : y % 11 === 0 && y ? 'latao_rebite' : pil ? 'cantaria' : 'tijolo_rubro'); } }
    // chaminés
    for (const [x, z, h] of [[-27, 22, 34], [27, 22, 30], [-31, -8, 24], [31, -10, 27]]) { for (let y = 0; y <= h; y++) { const r = 3.8 - y / h * 1.2;
      kit.disco(o, x, y, z, r, (a, q, b, d) => d > r - 1.2 ? (y % 9 === 0 ? 'latao_rebite' : y > h - 2 ? 'basalto' : 'tijolo') : 0); }
      o.marca('luz_fx', x, h + 1, z, { tipo: 'vapor' }); }
    // engrenagens monumentais no fundo e plataforma do selo
    o.em(0, 0, 30, 0, () => { kit.lote(o, -13, -6, 13, 6, 28); engrenagem(o, 0, 14, 4, 11, 'latao'); engrenagem(o, -14, 8, 5, 6, 'cobre');
      engrenagem(o, 14, 21, 5, 6, 'cobre'); engrenagem(o, 13, 7, 3, 5, 'latao_rebite'); o.caixa(-9, 1, -4, 9, 3, 3, 'latao_rebite');
      o.caixa(-9, 3, -4, 9, 3, 3, 'ferro_placa'); for (let i = 0; i < 3; i++) for (let x = -3; x <= 3; x++) { o.poe(x, 1 + i, -7 + i, 'escada_pedra_2');
      if (i) o.caixa(x, 1, -7 + i, x, i, -7 + i, 'ferro_placa'); } for (let x = -9; x <= 9; x++) if (Math.abs(x) > 3) o.poe(x, 4, -4, 'grade_ferro');
      kit.disco(o, 0, 4, 0, 1.8, 'latao'); o.poe(0, 5, 0, 'selo'); o.marca('selo', 0, 5, 0, { reino: 'forja' }); kit.bau(o, 5, 4, 0, 'chefe');
      for (const x of [-7, 7]) { o.caixa(x, 4, 1, x, 6, 1, 'caldeira'); o.caixa(x, 7, 1, x, 12, 1, 'cano'); o.marca('luz_fx', x, 13, 1, { tipo: 'vapor' }); }
      o.poe(-4, 4, 0, 'manometro'); o.poe(-4, 5, 0, 'manometro'); o.marca('luz_fx', 0, 14, 3, { tipo: 'fagulha' }); });
    // ponte rolante com gancho e cadinho derramando metal
    for (const c of [-1, 1]) for (const z of [-15, 15]) { o.caixa(c * 26, 1, z, c * 26, 21, z, 'ferro_placa');
      o.linha(c * 26, 15, z, c * 20, 21, z, 'ferro_placa'); }
      for (const z of [-15, 15]) o.caixa(-26, 21, z, 26, 22, z, (x, y) => y === 21 ? 'ferro_placa' : (x + 40) % 3 ? 'grade' : 'latao_rebite');
      for (const x of [8, 11]) o.caixa(x, 23, -16, x, 23, 16, 'latao_rebite'); o.caixa(7, 23, -3, 12, 25, 2, 'cobre'); o.caixa(9, 14, 0, 9, 22, 0, 'corrente');
      o.em(9, 11, 0, 0, () => { o.caixa(0, 2, 0, 0, 2, 0, 'ferro_placa');
      for (const [x, y] of [[0, 1], [1, 0], [1, -1], [0, -2], [-1, -1]]) o.poe(x, y, 0, 'ferro_placa'); });
    o.em(-20, 0, 12, 0, () => { for (const c of [-4, 4]) o.caixa(c, 1, 0, c, 11, 0, 'ferro_placa');
      kit.girado(o, 0, 10, 0, [0, 0, -.5], [-3.6, -3.6, -3.6, 3.6, 3.2, 3.6], (u, v, w) => { const d = Math.hypot(u, Math.min(0, v) * 1, w);
      return d > 3.5 ? null : d > 2.3 || v < -2.4 ? (Math.abs(v - 2.6) < .7 ? 'latao' : 'ferro_placa') : v < 1.6 ? 'lava' : 0; });
      for (let y = 11; y >= 0; y--) o.poe(4, y, 1, y > 0 ? 'lava' : 'lava'); kit.disco(o, 4, 0, 1, 1.8, 'lava'); kit.disco(o, 4, -1, 1, 1.8, 'basalto');
      o.caixa(4, 1, 0, 4, 11, 0, 'ferro_placa'); o.marca('luz_fx', 4, 2, 1, { tipo: 'fagulha' }); });
    // prensas, caldeiras, engrenagens caídas: cobertura
    for (const [x, z] of [[-10, -12], [16, 5]]) { o.caixa(x - 2, 1, z - 1, x + 2, 2, z + 1, 'ferro_placa');
      for (const c of [-2, 2]) o.caixa(x + c, 3, z, x + c, 6, z, 'latao_rebite'); o.caixa(x - 2, 7, z - 1, x + 2, 8, z + 1, 'latao_rebite');
      o.caixa(x, 5, z, x, 6, z, 'ferro_placa'); o.caixa(x - 1, 4, z - 1, x + 1, 4, z + 1, 'ferro_placa'); }
      for (const [x, z] of [[11, -14], [-7, 17]]) { for (let u = -3; u <= 3; u++) for (let a = 0; a < 16; a++) { const t = a / 16 * TAU;
      o.poe(x + u, 3 + Math.sin(t) * 2, z + Math.cos(t) * 2, Math.abs(u) === 3 ? 'latao' : u % 2 ? 'cobre' : 'latao_rebite'); }
      o.caixa(x - 2, 1, z - 1, x + 2, 4, z + 1, 'cobre'); o.poe(x - 3, 3, z, 'caldeira'); o.poe(x + 3, 3, z, 'manometro'); o.caixa(x, 6, z, x, 9, z, 'cano');
      o.marca('luz_fx', x, 10, z, { tipo: 'vapor' }); } kit.girado(o, -16, 1, 2, [.5, .4, 0], [-5, -5, -.6, 5, 5, .6], (u, v) => {
      const d = Math.hypot(u, v), a = Math.atan2(v, u);
      return d < 1 || (d > 2.4 && d < 4) || (d < 5 && d >= 4 && (a / TAU * 9 + 50) % 1 < .5) ? 'cobre_velho' : null; });
    // portão de fábrica
    for (const c of [-1, 1]) { o.caixa(c * 6, 0, -34, c * 9, 13, -30, 'tijolo_rubro'); o.caixa(c * 6, 6, -34, c * 9, 6, -30, 'latao_rebite');
      o.poe(c * 7, 9, -35, 'manometro'); o.poe(c * 8, 9, -35, 'manometro'); o.caixa(c * 7, 14, -32, c * 8, 17, -31, 'cano');
      o.poe(c * 5, 5, -32, 'estandarte_forja'); } o.caixa(-9, 14, -34, 9, 15, -30, 'latao_rebite');
      o.caixa(-5, 10, -33, 5, 13, -31, (x, y) => Math.hypot(x, (y - 8) * 1.1) < 5.2 ? null : 'tijolo_rubro'); engrenagem(o, 0, 17, -33, 4, 'latao');
      o.caixa(-5, 1, -40, 5, 6, -26, 0); for (let z = -40; z < -30; z++) for (const x of [-2, 2]) o.poe(x, 0, z, 'ferro_placa');
      for (const [x, z] of [[-6, -27], [6, -27], [-22, -4], [22, -4], [0, 21]]) { if (z === 21) continue; o.poe(x, 1, z, 'ferro_placa');
      o.poe(x, 2, z, 'braseiro'); } o.marca('chefe', 0, 1, 0, { quem: 'tita_latao' }); kit.viagem(o, 7, 1, -38, 'arena_tita');
  }); } };

  // ============================================================ Devorador — ossos no mar de areia ============================================================
  Reg.obra.arena_devorador = { r: 44, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 90); rumo(o, ctx, () => {
    const R = 26; piso(o, 41, (x, z, d) => { const esp = (Math.atan2(z, x) / TAU * 3 + d * .11 + 20) % 1;
      return d < R && esp < .14 && d > 2 ? 'arenito_c' : 'areia'; }, 26);
    // dunas da borda
    for (let z = -41; z <= 41; z++) for (let x = -41; x <= 41; x++) { const d = Math.hypot(x, z);
      if (d < R + 1 || d > 41 || (z < 0 && Math.abs(x) < 7)) continue;
      const h = Math.round(Math.sin(clamp((d - R - 1) / 14, 0, 1) * 3.14) * (3.5 + 4.5 * kit.ruido(x + 100, z + 100, 9, s)));
      for (let y = 1; y <= h; y++) o.poe(x, y, z, 'areia'); }
    // carcaça do devorador antigo: espinha em semicírculo e costelas que fecham sobre a arena
    const esp = []; for (let i = 0; i <= 16; i++) { const a = -.35 + i / 16 * (Math.PI + .7);
      esp.push([Math.cos(a) * 34, 8 + Math.sin(i * .55) * 1.6, Math.sin(a) * 31]); } kit.tubo(o, esp, k => 1.3 + Math.sin(k * 3.14) * .5, 'osso');
      esp.forEach(([x, y, z], i) => { o.esfera(Math.round(x), Math.round(y), Math.round(z), 2.4, 'osso');
      if (i % 2 || Math.abs(x) < 12) { o.linha(x, y + 2, z, x * 1.03, y + 5, z * 1.03, 'osso'); return; }
      const l = Math.hypot(x, z), nx = -x / l, nz = -z / l, h = 21 + (i % 4) * 1.5;
      kit.tubo(o, [[x, y, z], [x - nx * 1.5, y + (h - y) * .5, z - nz * 1.5], [x + nx * 3, h, z + nz * 3], [x + nx * 10, h + 1, z + nz * 10], [x + nx * 16,
      h - 4, z + nz * 16]], k => 1.5 - k * .95, 'osso'); });
    // bocarra de chegada: anel de dentes em pé
    kit.girado(o, 0, 8, -34, [0, 0, 0], [-12, -9, -2.4, 12, 12, 2.4], (u, v, w) => { const d = Math.hypot(u, v), a = Math.atan2(v, u);
      if (d < 11.4 && d > 8.8 && Math.abs(w) < 2.3 - Math.abs(d - 10) * .5) return Math.round(a * 9) % 4 === 0 ? 'arenito_b' : 'osso';
      const t = (a / TAU * 14 + 28) % 1, l = 1 - Math.abs(t - .5) * 2;
      return v > -3 && d <= 8.8 && d > 8.8 - l * 4.6 && Math.abs(w) < .8 + l * .4 && l > .3 ? 'marmore_polido' : null; });
      for (let z = -40; z < -26; z++) for (let x = -4; x <= 4; x++) { for (let y = 1; y < 6; y++) if (o.pega(x, y, z) > 0 && z > -30) o.poe(x, y, z, 0);
      o.poe(x, 0, z, Math.abs(x) < 3 ? um(rng, ['arenito_liso', 'arenito_liso', 'areia']) : 'areia');
      for (let y = 1; y < 5; y++) if (Math.abs(x) < 4) o.poe(x, y, z, 0); }
    // fachada do templo soterrado, com o selo entre duas estátuas-felinas
    o.em(0, 0, 32, 0, () => { kit.lote(o, -13, -7, 13, 8, 22);
      const L = (x, y, z) => h01(x, y, z, 4) < .12 ? 'arenito_c' : y % 5 === 0 ? 'arenito_entalhado' : 'arenito_liso'; o.caixa(-12, 0, -6, 12, 3, 8, L);
      for (let i = 0; i < 3; i++) for (let x = -4; x <= 4; x++) { o.poe(x, 1 + i, -9 + i, 'escada_pedra_2');
      o.caixa(x, 0, -9 + i, x, i, -9 + i, 'arenito_liso'); } for (let y = 4; y <= 14; y++) { const e = Math.floor((y - 4) / 5);
      o.caixa(-11 + e, y, 1, 11 - e, y, 7, L); } o.caixa(-4, 4, 0, 4, 10, 4, (x, y) => Math.hypot(x, Math.max(0, y - 7)) < 4.3 ? 0 : 'azulejo_safira');
      o.caixa(-3, 4, 5, 3, 10, 5, 'azulejo_safira'); o.caixa(-10, 15, 0, 10, 15, 8, 'friso_dourado'); o.caixa(-5, 16, 1, 5, 18, 6, L);
      kit.disco(o, 0, 17, 0, 0, 'friso_dourado'); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU;
      o.poe(Math.cos(a) * 3, 18 + Math.sin(a) * 3, 0, 'friso_dourado'); } kit.disco(o, 0, 18, 1, .4, 'cristal_azul');
      o.caixa(-1, 17, 0, 1, 19, 0, 'azulejo_safira'); for (const x of [-6, 6]) o.caixa(x, 4, -1, x, 14, -1, 'coluna');
      for (const x of [-9, 9]) o.caixa(x, 4, -1, x, 12, -1, 'coluna');
      kit.disco(o, 0, 4, 2, 1.6, 'friso_dourado'); o.poe(0, 5, 2, 'selo'); o.marca('selo', 0, 5, 2, { reino: 'miragem' }); kit.bau(o, 3, 4, 2, 'chefe');
        o.marca('luz_fx', 0, 7, 2, { tipo: 'magia' }); for (const x of [-3, 3]) o.poe(x, 4, -3, 'braseiro');
        for (const c of [-1, 1]) o.em(c * 9, 3, -4, 0, () => { o.caixa(-2, 1, -1, 2, 3, 3, 'arenito_liso'); o.caixa(-1, 1, -4, 1, 1, -2, 'arenito_liso');
        o.caixa(-1, 4, -1, 1, 6, 1, 'arenito_liso'); o.caixa(-1, 7, -2, 1, 9, 1, 'arenito_c'); o.caixa(-2, 7, 0, 2, 9, 1, 'azulejo_safira');
        for (const e of [-1, 1]) { o.poe(e, 10, 0, 'arenito_c'); o.poe(e, 8, -2, 'friso_dourado'); } o.poe(0, 8, -3, 'arenito_c');
        o.caixa(-1, 5, -2, 1, 5, -2, 'friso_dourado'); }); });
    for (let z = 23; z <= 30; z++) for (let x = -14; x <= 14; x++) if (Math.abs(x) > 5) {
      const h = Math.round(3 * kit.ruido(x + 40, z + 40, 4, s) - (30 - z) * .3); for (let y = 1; y <= h; y++) o.se(x, y, z, 'areia'); }
    // lajes firmes: o verme não rompe a pedra, é onde se respira
    for (const [x, z, r] of [[-13, -9, 3], [13, -8, 3.2], [-15, 9, 2.8], [14, 10, 3], [0, 16, 2.6], [0, -17, 2.6]]) {
      kit.disco(o, x, 0, z, r + .6, 'arenito_liso'); kit.disco(o, x, 1, z, r, 'laje_branca'); kit.disco(o, x, 1, z, r - 1, 'arenito_entalhado');
      const h = 4 + int(rng, 0, 4);
      if (Math.abs(x) > 5) { kit.girado(o, x, 1, z, [(rng() - .5) * .16, 0, (rng() - .5) * .2], [-1, 0, -1, 1, h, 1], (u, v,
      w) => Math.abs(u) <= 1.1 && Math.abs(w) <= 1.1 ? (Math.round(v) === 3 ? 'azulejo_safira' : 'arenito_liso') : null); } }
      for (const [x, z, a] of [[-24, -14, .2], [24, -12, -.24], [-24, 16, -.14]]) kit.girado(o, x, 0, z, [0, 0, a], [-1.6, -1, -1.6, 1.6, 15, 1.6], (u, v,
      w) => { const l = 1.6 - v * .05, m = Math.max(Math.abs(u), Math.abs(w));
      return v > 13.4 ? (m < 1 ? 'friso_dourado' : null) : m <= l ? (Math.round(v) % 4 === 1 ? 'arenito_entalhado' : 'arenito_liso') : null; });
      o.marca('chefe', 0, 1, 0, { quem: 'devorador' }); kit.viagem(o, 6, 1, -39, 'arena_devorador'); o.poe(6, 0, -39, 'arenito_liso');
      for (const [x, z] of [[-17, -37], [-34, 0]]) kit.arvore(o, x, Math.max(0, alt(o, x, z)), z, 'palmeira', rng);
      o.marca('luz_fx', 0, 1, 0, { tipo: 'fagulha' });
  }); } };

  // ============================================================ Cidadela Umbral ============================================================
  // torre que se curva: desloca cada andar por dobra(k) → [dx, dz]
  function torreTorta(o, x, z, y0, h, r, dobra, q = {}) {
    const id = q.id || ((a, y, b) => h01(a, y, b, 7) < .2 ? 'obsidiana' : 'tijolo_umbral'), luz = q.luz || 'cristal_roxo',
      raio = q.raio || (k => r * (1.18 - k * .3 + (k > .86 ? .25 : 0))); let fim = [x, z];
    for (let y = 0; y <= h; y++) { const k = y / h, [dx, dz] = dobra(k), R = raio(k), X = Math.round(x + dx), Z = Math.round(z + dz); fim = [X, Z];
      kit.disco(o, X, y0 + y, Z, R, (a, yy, b, d) => { if (d < R - 1.5) return y % 8 === 0 && q.pisos ? id(a, yy, b) : y < 4 ? 0 : null;
      const t = Math.atan2(b, a), jan = y % 8 > 3 && y % 8 < 7 && Math.abs(Math.sin(t * 2)) < .22 && y > 5;
      return jan ? luz : y % 8 === 0 ? 'obsidiana' : id(a, yy, b); }); }
    // coroa de garras em volta de uma agulha
    const [X, Z] = fim, R = raio(1), Y = y0 + h; const n = q.garras ?? 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + .3;
      kit.tubo(o, [[X + Math.cos(a) * R, Y, Z + Math.sin(a) * R], [X + Math.cos(a) * (R + 2), Y + 3, Z + Math.sin(a) * (R + 2)], [X + Math.cos(a) * (R + .6),
      Y + 7, Z + Math.sin(a) * (R + .6)]], t => 1.1 - t * .8, 'obsidiana'); } kit.cone(o, X, Y + 1, Z, R, q.agulha || Math.round(h * .45), 'preta', 1.25);
      o.poe(X, Y + 2 + (q.agulha || Math.round(h * .45)), Z, luz); return [X, Y, Z];
  }
  kit.torreTorta = torreTorta;
  Reg.obra.cidadela_umbral = { r: 96, faz(o, ctx) { const { rng } = ctx, s = int(rng, 1, 90); rumo(o, ctx, () => {
    const U = (x, y, z) => { const n = h01(x, y, z, 7); return n < .12 ? 'obsidiana' : n < .18 ? 'basalto' : 'tijolo_umbral'; }, M = 52, F0 = 62, F1 = 73, fundo = 11;
    // fosso com cristais no fundo; largura varia
    for (let z = -80; z <= 80; z++) for (let x = -80; x <= 80; x++) { const d = Math.hypot(x, z); if (d < F0 - 3 || d > F1 + 3) continue;
      const v = (kit.ruido(x + 200, z + 200, 11, s) - .5) * 6; if (d < F0 + v || d > F1 + v) continue; const c = Math.max(0, alt(o, x, z)), b = Math.min(1, Math.min(d - F0 - v, F1 + v - d) / 3.2),
      p = Math.round(2 + fundo * b); for (let y = c + 1; y > -p; y--) o.poe(x, y, z, 0);
      o.poe(x, -p, z, b > .9 && h01(x, 1, z, 3) < .1 ? 'cristal_roxo' : 'obsidiana');
      if (b > .9 && h01(x, 2, z, 3) < .05) { o.poe(x, -p + 1, z, 'cristal_roxo'); o.poe(x, -p + 2, z, 'ponta_roxa'); } }
    // chão do pátio com veios que correm para o trono
    for (let z = -M; z <= M; z++) for (let x = -M; x <= M; x++) { const d = Math.hypot(x, z); if (d > M) continue;
      const c = alt(o, x, z), n = kit.ruido(x + 100, z + 100, 6, s), rua = Math.abs(x) < 5 && z < -6;
      o.poe(x, 0, z, rua ? (Math.abs(x) === 4 ? 'obsidiana' : (x + z) % 5 === 0 ? 'cristal_roxo' : 'tijolo_umbral') : n < .5 ? 'capim_umbral' : n < .53 ? 'cristal_roxo' : n < .7 ? 'terra_umbral' : 'basalto');
      for (let y = -1; y > c; y--) o.poe(x, y, z, 'basalto'); for (let y = 1; y <= c + 1; y++) o.poe(x, y, z, 0); }
    // muralha serrilhada
    for (let i = 0; i < 700; i++) { const a = i / 700 * TAU, cx = Math.cos(a), cz = Math.sin(a), x = Math.round(cx * (M + 1)), z = Math.round(cz * (M + 1));
      if (z < 0 && Math.abs(x) < 6) continue; const H = 15 + Math.round(Math.sin(a * 9) * 1.4);
      for (const w of [0, 2, 1]) { const X = Math.round(cx * (M + w)), Z = Math.round(cz * (M + w)); if (o.pega(X, 14, Z) > 0) continue;
      for (let y = w === 1 ? H - 1 : -3; y <= H; y++) o.poe(X, y, Z, y === H ? 'obsidiana' : w === 2 && y % 7 === 4 && i % 11 < 2 ? 'cristal_roxo' : U(X, y, Z));
      if (w === 2 && i % 7 < 3) { o.poe(X, H + 1, Z, 'obsidiana'); if (i % 7 === 1) { o.poe(X, H + 2, Z, 'obsidiana'); o.poe(X, H + 3, Z, 'espinhos'); } } } }
    // oito torres tortas na muralha, cada uma caindo para um lado
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i + .5) / 8 * TAU, x = Math.cos(a) * 54, z = Math.sin(a) * 54, h = 26 + h01(i, 1, 1, s) * 16,
      b = a + (h01(i, 2, 1, s) - .5) * 2.4, L = 4 + h01(i, 3, 1, s) * 5;
      torreTorta(o, Math.round(x), Math.round(z), 0, Math.round(h), 5, k => [Math.cos(b) * L * k * k + Math.sin(k * 5) * 1, Math.sin(b) * L * k * k],
      { garras: 5, agulha: 11 }); }
    // ponte: arcos, guarda-corpo quebrado, estátuas sem rosto
    for (let z = -88; z <= -M + 2; z++) for (let x = -5; x <= 5; x++) { const b = Math.abs(x) === 5, falha = h01(x, 3, z, 9) < .06 && Math.abs(x) > 2;
      if (z < -80 && alt(o, x, z) < 0) { kit.base(o, x, z, x, z, 0, 'basalto'); }
      if (!(falha && z > -76)) o.poe(x, 0, z, b ? 'obsidiana' : Math.abs(x) === 0 && z % 4 === 0 ? 'cristal_roxo' : 'tijolo_umbral');
      for (let y = 1; y < 9; y++) o.poe(x, y, z, 0); const k = ((z + 200) % 12) / 12, arco = Math.round(Math.sin(k * 3.14) * 6);
      if (z > -80 && z < -M - 3) for (let y = -1; y > -13 + 0; y--) if (y < -1 - arco ? k < .16 || k > .84 : y > -7 + arco - 0) o.poe(x, y, z, U(x, y, z));
      if (b && h01(x, 1, z, 9) < .8) { o.poe(x, 1, z, 'tijolo_umbral'); o.poe(x, 2, z, z % 3 === 0 ? 'obsidiana' : 'grade_ferro'); } }
      for (const z of [-84, -72, -60]) for (const c of [-1, 1]) { o.em(c * 7, 0, z, 0, () => {
      for (let y = 0; y > -14; y--) o.caixa(-1, y, -1, 1, y, 1, 'obsidiana'); o.caixa(-1, 1, -1, 1, 2, 1, 'obsidiana');
      kit.cone(o, 0, 3, 0, 1.8, 7, 'preta', .8); o.caixa(0, 3, 0, 0, 8, 0, 'tijolo_umbral'); o.poe(0, 9, 0, 'obsidiana'); o.poe(0, 10, 0, 'cristal_roxo');
      o.poe(-c, 5, 0, 'lanterna_azul'); }); }
    // portal da muralha: bocarra com presas
    for (const c of [-1, 1]) { o.caixa(c * 6, 0, -M - 5, c * 11, 24, -M + 3, U); o.caixa(c * 6, 8, -M - 6, c * 11, 8, -M - 6, 'obsidiana');
      kit.tubo(o, [[c * 9, 24, -M - 2], [c * 12, 31, -M - 3], [c * 8, 38, -M - 4]], k => 2.6 - k * 2, 'obsidiana');
      for (let y = 11; y < 21; y += 1) o.poe(c * 8.5, y, -M - 6, 'pano_roxo'), o.poe(c * 9.5, y, -M - 6, y === 13 || y === 18 ? 'friso_dourado' : 'pano_roxo');
      } o.caixa(-5, 13, -M - 4, 5, 21, -M + 2, (x, y, z) => Math.hypot(x, (y - 10) * .9) < 5.4 ? null : U(x, y, z));
      for (const x of [-4, -2, 0, 2, 4]) { o.caixa(x, 12 - (x % 4 ? 0 : 1), -M - 4, x, 14, -M - 4, 'osso'); }
      caveira(o, 0, 24, -M - 3, 1.5, { olho: 'cristal_roxo', osso: 'obsidiana', fundo: 'tijolo_umbral' }); o.caixa(-5, 1, -M - 5, 5, 9, -M + 3, 0);
    // pátio: estátuas, árvores mortas, obeliscos
    for (const [x, z] of [[-14, -34], [14, -34], [-14, -20], [14, -20]]) { o.caixa(x - 2, 1, z - 2, x + 2, 1, z + 2, 'obsidiana');
      o.em(x, 1, z, x < 0 ? 1 : 3, () => { kit.girado(o, 0, 1, 0, [0, 0, 0], [-3, 0, -3, 3, 11, 3], (u, v, w) => { const a = Math.abs(u);
      if (v < 7) return Math.hypot(u, w) < 2.4 - v * .12 ? 'basalto' : null; if (v < 8.4) return a < 2.3 && Math.abs(w) < 1.2 ? 'tijolo_umbral' : null;
      const d = Math.hypot(u, v - 9.6, w); return d < 1.5 ? (w < -.8 && a < .8 ? 'obsidiana' : 'basalto') : null; });
      o.caixa(0, 2, -2, 0, 9, -2, 'ferro_placa'); o.poe(0, 10, -2, 'cristal_roxo'); }); }
      for (const [x, z] of [[-30, -28], [32, -24], [-38, -6], [38, -4], [-26, 34], [30, 32], [-24, -40], [22, -42]]) kit.arvore(o, x, 0, z,
      rng() < .6 ? 'umbral' : 'morta', rng, 1.4); for (let i = 0; i < 90; i++) { const a = rng() * TAU, d = 12 + rng() * 38, x = Math.round(Math.cos(a) * d),
      z = Math.round(Math.sin(a) * d);
      if (Math.abs(x) > 6 && o.pega(x, 0, z) === ID.capim_umbral && o.pega(x, 1, z) <= 0) o.poe(x, 1, z, um(rng, ['broto_umbral', 'espinhos', 'broto_umbral',
      'flor_rubra'])); }
    // salão do trono: nave gótica de z=-6 a z=36
    const L = 13, Z0 = -6, Z1 = 36, H = 26; kit.base(o, -L - 3, Z0 - 3, L + 3, Z1 + 3, 0, 'obsidiana'); o.caixa(-L - 1, 1, Z0 - 6, L + 1, 3, Z1 + 1, U);
      for (let i = 0; i < 3; i++) for (let x = -7; x <= 7; x++) { o.poe(x, 1 + i, Z0 - 9 + i, 'escada_pedra_2');
      if (i) o.caixa(x, 1, Z0 - 9 + i, x, i, Z0 - 9 + i, 'tijolo_umbral'); }
      for (let i = 0; i < 3; i++) for (let x = -7; x <= 7; x++) o.poe(x, 1 + i, Z0 - 9 + i, 'escada_pedra_2');
    for (let y = 4; y <= H; y++) for (let z = Z0; z <= Z1; z++) for (let x = -L; x <= L; x++) { const a = Math.abs(x), teto = H - Math.pow(a / L, 1.7) * 9;
      if (y > teto + 1.5) continue; const par = a >= L - 1 || z === Z0 || z === Z1 || y > teto - .5; if (!par) { if (y < 6) o.poe(x, y, z, 0); continue; }
      const m = (z - Z0) % 7, jan = a >= L - 1 && m > 1 && m < 6 && y > 6 && y < 17 - Math.abs(m - 3.5) * 1.2;
      o.poe(x, y, z, jan ? (a === L ? 'vitral' : 0) : y > teto - .5 ? (m === 0 ? 'obsidiana' : 'telha_preta') : m === 0 ? 'obsidiana' : U(x, y, z)); }
      o.caixa(-L + 2, 3, Z0 + 1, L - 2, 3, Z1 - 1, (x, y, z) => Math.abs(x) < 3 ? 'pano_roxo' : (x + z) & 1 ? 'obsidiana' : 'tijolo_umbral');
      for (const x of [-3, 3]) o.caixa(x, 3, Z0 + 1, x, 3, Z1 - 1, 'friso_dourado');
    for (let z = Z0 + 7; z < Z1; z += 7) for (const c of [-1, 1]) { o.caixa(c * 8, 4, z, c * 8, H - 5, z, 'obsidiana');
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { o.poe(c * 8 + a, 4, z + b, 'tijolo_umbral'); o.poe(c * 8 + a, 15, z + b, 'tijolo_umbral'); }
      kit.tubo(o, [[c * 8, 16, z], [c * 6, 21, z], [0, 24.5, z]], .6, 'obsidiana'); o.poe(c * 7, 9, z, 'lanterna_azul'); o.poe(c * 7, 10, z, 'tijolo_umbral');
      kit.base(o, c * (L + 1), z, c * (L + 4), z, 0, U); for (let i = 0; i < 4; i++) o.caixa(c * (L + 1 + i), 1, z, c * (L + 1 + i), 16 - i * 4, z, U);
      o.poe(c * (L + 4), 5, z, 'cristal_roxo'); }
    o.caixa(-3, 4, Z0, 3, 11, Z0, (x, y) => Math.hypot(x, Math.max(0, y - 7) * .9) < 3.6 ? 0 : 'obsidiana');
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; o.poe(Math.cos(a) * 4, 18 + Math.sin(a) * 4, Z0, 'friso_dourado'); }
      kit.disco(o, 0, 18, Z0, 0, 'vitral');
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) < 3.6) o.poe(x, 18 + y, Z0, 'vitral');
      for (const c of [-1, 1]) o.poe(c * 5, 5, Z0 - 1, 'braseiro'), o.poe(c * 5, 4, Z0 - 1, 'obsidiana');
    // estrado, trono partido e portal de estática
    o.em(0, 3, 28, 0, () => { for (let i = 0; i < 3; i++) for (let x = -6; x <= 6; x++) { o.poe(x, 1 + i, -5 + i, 'escada_pedra_2');
      if (i) o.caixa(x, 1, -5 + i, x, i, -5 + i, 'obsidiana'); } o.caixa(-9, 1, -2, 9, 3, 7, 'obsidiana'); o.caixa(-1, 3, -2, 1, 3, 3, 'pano_roxo');
      o.caixa(-6, 4, 5, 6, 15, 5, (x, y) => { const a = Math.abs(x);
      return a <= 4 && y <= 13 ? 'portal_neon' : a === 5 || y >= 14 ? (h01(x, y, 1, 3) < .3 ? 'neon_rosa' : 'obsidiana') : 'obsidiana'; });
      for (const c of [-1, 1]) { kit.tubo(o, [[c * 6, 4, 5], [c * 8, 11, 4], [c * 5, 18, 4], [0, 19.4, 4]], k => 1.3 - k * .5, 'obsidiana');
      o.poe(c * 6, 8, 4, 'neon_ciano'); o.poe(c * 6, 12, 4, 'neon_rosa'); } o.em(-5, 4, 1, 0, () => { o.caixa(-1, 0, 0, 1, 1, 1, 'tijolo_umbral');
      o.caixa(-1, 2, 1, 1, 6, 1, 'obsidiana'); o.poe(-1, 7, 1, 'cristal_roxo'); o.poe(1, 5, 1, 0); o.poe(0, 7, 1, 'friso_dourado');
      o.poe(0, 1, 0, 'pano_roxo'); }); kit.bau(o, 6, 4, 1, 'epico'); o.marca('portal', 0, 4, 5, { dim: 'eco', lugar: 'chegada_eco' });
      o.marca('luz_fx', 0, 8, 4, { tipo: 'magia' }); });
    // torre-mãe quebrada atrás do salão, com pedaços suspensos e a coroa partida
    const [tx, ty, tz] = torreTorta(o, 0, 44, 0, 62, 8, k => [Math.sin(k * 4.2) * 3.4, -6 * k * k], { garras: 0, agulha: 1, raio: k => 8.6 - k * 3.4 });
      for (let i = 0; i < 9; i++) { const y = ty + 4 + i * 3, r = Math.max(1, 4.6 - i * .42), dx = Math.round(Math.sin(i * 1.7) * 2.2),
      dz = Math.round(Math.cos(i * 2.1) * 2);
      for (let q = 0; q < 2; q++) kit.disco(o, tx + dx, y + q, tz + dz, r - q * .5, (x, yy, z) => h01(x, yy, z + i, 5) < .12 ? 'cristal_roxo' : U(x, yy, z)); }
      o.caixa(tx, ty, tz, tx, ty + 32, tz, 'cristal_roxo'); for (let i = 0; i < 170; i++) { const a = i / 170 * TAU;
      if (a > 1 && a < 1.7 || a > 4.2 && a < 4.5) continue; const x = tx + Math.cos(a) * 13, z = tz + Math.sin(a) * 13, y = ty + 6 + Math.sin(a + .6) * 4;
      o.poe(x, y, z, 'friso_dourado'); o.poe(x, y + 1, z, 'obsidiana'); if (i % 17 < 2) for (let q = 2; q < 7 - (i % 17); q++) o.poe(x, y + q, z, 'obsidiana');
      }
    for (const [x, z, h, b] of [[-19, 6, 38, 2.6], [19, 10, 44, .5], [-18, 34, 46, 3.4], [18, 36, 34, -.4]]) torreTorta(o, x, z, 0, h, 4.6,
      k => [Math.cos(b) * 5 * k * k, Math.sin(b) * 5 * k * k], { garras: 5, agulha: 14 });
    for (const [x, y, z, r] of [[-40, 30, -34, 3], [42, 38, -30, 3.6], [-52, 46, 20, 4], [50, 34, 34, 3]]) {
      kit.ilha(o, x, y, z, r, r * 1.8, 'capim_umbral', 'basalto', r * 10 | 0, .5); o.poe(x, y + 1, z, 'cristal_roxo'); o.poe(x, y + 2, z, 'ponta_roxa');
      o.linha(x, y - 5, z, x * 1.02, 16, z * 1.02, 'corrente'); }
    kit.viagem(o, 7, 1, -88, 'cidadela_umbral'); kit.base(o, 6, -89, 8, -87, 0, 'obsidiana');
      o.marca('ninho', 0, 1, -40, { bicho: 'cavaleiro_umbral', n: 2, r: 8 }); o.marca('ninho', -20, 1, -28, { bicho: 'sombra', n: 4, r: 9 });
      o.marca('ninho', 22, 1, -26, { bicho: 'cultista', n: 3, r: 8 }); o.marca('ninho', 0, 12, -30, { bicho: 'olho', n: 2, r: 14 });
      o.marca('ninho', 0, 4, 8, { bicho: 'cavaleiro_umbral', n: 2, r: 6 }); o.marca('ninho', 0, 4, 18, { bicho: 'cultista', n: 2, r: 6 });
      kit.bau(o, -34, 1, 14, 'epico'); kit.bau(o, 36, 1, 10, 'raro'); kit.bau(o, -10, 4, 3, 'raro'); o.marca('segredo', -34, 1, 16);
      for (const z of [-46, -36, -26, -16]) for (const c of [-1, 1]) { o.poe(c * 6, 1, z, 'obsidiana'); o.poe(c * 6, 2, z, 'obsidiana');
      o.poe(c * 6, 3, z, 'braseiro'); }
  }); } };

  // ============================================================ Portão do Abismo ============================================================
  Reg.obra.portao_abismo = { r: 24, faz(o, ctx) { const { rng } = ctx; rumo(o, ctx, () => {
    const B = mistura('basalto', 'basalto', 'basalto', 'obsidiana', 'rocha_rubra');
      piso(o, 21, (x, z, d) => { const v = Math.abs(Math.sin(Math.atan2(z - 6, x) * 4 + d * .3));
      return Math.abs(x) < 4 && z < 6 ? (Math.abs(x) === 3 ? 'runa_rubra' : 'tijolo_rubro') : v < .1 && d > 6 ? 'lava' : h01(x, 0, z,
      3) < .3 ? 'cinza' : 'basalto'; }, 30);
    // estrado e degraus
    for (let i = 0; i < 3; i++) for (let x = -7; x <= 7; x++) { o.poe(x, 1 + i, 1 + i, 'escada_pedra_2');
      if (i) o.caixa(x, 1, 1 + i, x, i, 1 + i, 'tijolo_rubro'); } o.caixa(-11, 1, 4, 11, 3, 11, B); o.caixa(-7, 3, 4, 7, 3, 9, 'tijolo_rubro');
      o.caixa(-1, 3, 4, 1, 3, 7, 'runa_rubra');
    // batentes: colunas de basalto que viram garras
    for (const c of [-1, 1]) { kit.tubo(o, [[c * 9, 0, 8], [c * 9, 10, 8], [c * 8.4, 18, 8], [c * 4, 24, 8]], k => 3.4 - k * 1.2, B);
      kit.tubo(o, [[c * 11, 2, 9], [c * 16, 12, 9], [c * 15, 22, 7], [c * 10, 30, 5]], k => 2.4 - k * 2, B);
      kit.tubo(o, [[c * 13, 1, 11], [c * 20, 6, 11], [c * 21, 13, 9]], k => 1.9 - k * 1.5, B);
      for (const y of [4, 12]) kit.caveirinha ? kit.caveirinha(o, c * 9, y, 3, null, 'osso', 'lava') : 0; o.linha(c * 14, 18, 7, c * 6, 21, 6, 'corrente'); }
    // vão do portal: 11 × 15, moldura de runas
    for (let y = 4; y <= 20; y++) for (let x = -7; x <= 7; x++) { const a = Math.abs(x), t = y > 13 ? Math.hypot(a, (y - 13) * .82) : a;
      if (t <= 5.4) { o.poe(x, y, 8, 'portal_rubro'); for (const z of [5, 6, 7, 9, 10]) o.poe(x, y, z, 0);
      } else if (t <= 6.7) for (let z = 7; z <= 9; z++) o.poe(x, y, z, (y * 3 + a) % 4 === 0 ? 'runa_rubra' : 'obsidiana'); }
      o.caixa(-7, 3, 8, 7, 3, 8, 'obsidiana');
    caveira(o, 0, 25, 7, 2.7, { olho: 'lava', fundo: 'rocha_rubra' }); o.marca('portal', 0, 4, 8, { dim: 'abismo', lugar: 'chegada_abismo' });
    // poças, correntes, pilhas de caveiras
    for (const c of [-1, 1]) { kit.disco(o, c * 12, 0, -3, 3.6, 'lava'); kit.disco(o, c * 12, -1, -3, 3.8, 'basalto');
      kit.disco(o, c * 12, 1, -3, 4.6, 'basalto', 3.8); espinho(o, c * 17, 0, -8, [.1, 0, c * .2], 9, 2, B);
      espinho(o, c * 18, 0, 2, [0, 0, -c * .24], 12, 2.4, B); if (kit.caveirinha) kit.caveirinha(o, c * 8, 0, -10, 'basalto');
      o.poe(c * 5, 1, -4, 'obsidiana'); o.poe(c * 5, 2, -4, 'braseiro'); o.poe(c * 5, 1, -14, 'obsidiana'); o.poe(c * 5, 2, -14, 'braseiro');
      o.marca('luz_fx', c * 12, 1, -3, { tipo: 'fagulha' }); } o.marca('luz_fx', 0, 10, 7, { tipo: 'fagulha' });
      o.marca('ninho', 0, 1, -8, { bicho: 'diabrete', n: 3, r: 8 }); o.marca('ninho', -8, 1, 0, { bicho: 'cultista', n: 2, r: 5 });
      kit.viagem(o, 7, 1, -17, 'portao_abismo'); kit.bau(o, 9, 4, 5, 'raro');
      for (let i = 0; i < 22; i++) { const a = rng() * TAU, d = 10 + rng() * 9, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (Math.abs(x) > 4 && z < 3 && o.pega(x, 0, z) !== ID.lava && o.pega(x, 1, z) <= 0) o.poe(x, 1, z, um(rng, ['osso', 'espinhos', 'laje_pedra'])); }
  }); } };

  // ============================================================ Portão Astral ============================================================
  Reg.obra.portao_astral = { r: 24, faz(o, ctx) { const { rng } = ctx; rumo(o, ctx, () => {
    // espelho d'água sobre luz, atravessado por um caminho de mármore
    piso(o, 22, (x, z, d) => { if (d > 19.4) return h01(x, 0, z, 3) < .4 ? 'pedra_astral' : 'capim_astral'; if (d > 17.6) return 'marmore_polido';
      if (Math.abs(x) < 3 && z < 4 || Math.hypot(x, z - 6) < 5) return Math.abs(x) === 2 && z < 1 ? 'friso_dourado' : 'marmore_polido'; return 'agua'; }, 30);
      for (let z = -18; z <= 18; z++) for (let x = -18; x <= 18; x++) if (o.pega(x, 0, z) === ID.agua) {
      const e = h01(x, 1, z, 3), raso = Math.hypot(x, z) > 16.6; o.poe(x, -1, z, raso ? 'azulejo_safira' : 'agua');
      o.poe(x, -2, z, e < .06 ? 'luz_cristal' : 'azulejo_safira'); if (e > .965) o.poe(x, 1, z, 'ninfeia'); }
    // anel de cristal em pé, com o véu dentro
    const C = 12, zP = 8; kit.girado(o, 0, C, zP, [0, 0, 0], [-13, -12, -2.6, 13, 13, 2.6], (u, v, w) => { const d = Math.hypot(u, v), a = Math.atan2(v, u);
      if (d < 7.6 && Math.abs(w) < .5) return 'portal_veu';
      if (d >= 7.6 && d < 9.2 && Math.abs(w) < 1.3) return Math.round(a * 180 / Math.PI + 360) % 45 < 9 ? 'friso_dourado' : 'marmore_polido';
      const t = (a / TAU * 12 + 24.5) % 1, l = 1 - Math.abs(t - .5) * 2, k = Math.round(a / TAU * 12 + 24) % 3;
      if (d >= 9.2 && d < 9.4 + l * 3.6 && Math.abs(w) < .4 + l * .9 && l > .25 && v > -9.4) return k === 0 ? 'cristal_azul' : k === 1 ? 'cristal_roxo' : 'cristal_rosa';
      return null; });
    // degraus até o véu
    o.caixa(-5, 1, 5, 5, 3, 11, 'marmore_polido'); for (let i = 0; i < 3; i++) for (let x = -4; x <= 4; x++) { o.poe(x, 1 + i, 2 + i, 'escada_branca_2');
      if (i) o.caixa(x, 1, 2 + i, x, i, 2 + i, 'marmore'); } o.caixa(-6, 3, zP - 1, 6, 3, zP + 1, 'marmore_polido');
      for (let y = 4; y <= 5; y++) for (let x = -5; x <= 5; x++) { o.poe(x, y, zP, 'portal_veu');
      for (const z of [zP - 1, zP + 1, zP - 2, zP + 2]) o.poe(x, y, z, 0); }
      for (const c of [-1, 1]) { o.caixa(c * 6, 4, zP - 1, c * 6, 5, zP + 1, 'marmore_polido'); }
      o.marca('portal', 0, 4, zP, { dim: 'astral', lugar: 'chegada_astral' });
    // colunata com cristais suspensos
    for (let i = 0; i < 10; i++) { const a = Math.PI * (-.36 + i / 9 * 1.72), x = Math.round(Math.cos(a) * 18.5), z = Math.round(Math.sin(a) * 18.5);
      if (Math.abs(x) < 4 && z < 0) continue; const h = 7 + (i % 2) * 3; o.poe(x, 1, z, 'marmore_polido'); o.caixa(x, 2, z, x, h, z, 'coluna');
      o.poe(x, h + 1, z, 'friso_dourado'); const cor = [['cristal_azul', 'ponta_azul'], ['cristal_roxo', 'ponta_roxa'], ['cristal_rosa', 'ponta_rosa']][i % 3];
      o.caixa(x, h + 4, z, x, h + 5, z, cor[0]); o.poe(x, h + 6, z, cor[1]); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = Math.round(Math.cos(a) * (12 + i % 3)), z = Math.round(Math.sin(a) * 12) - 1;
      const y = 9 + (i * 5) % 9; if (Math.abs(x) < 10) continue; kit.ilha(o, x, y, z, 1.3, 2, 'capim_astral', 'pedra_astral', i, 0);
      o.poe(x, y + 1, z, um(rng, ['lirio_lua', 'ponta_rosa', 'ponta_azul'])); }
    kit.arvore(o, -14, 0, -13, 'astral', rng, 1.2); kit.arvore(o, 15, 0, -11, 'astral', rng, 1.1); kit.arvore(o, -16, 0, 12, 'astral', rng, 1);
      o.marca('luz_fx', 0, 12, zP, { tipo: 'magia' }); o.marca('luz_fx', 0, 1, -6, { tipo: 'magia' }); kit.viagem(o, 5, 1, -19, 'portao_astral');
      o.poe(5, 0, -19, 'marmore_polido'); kit.bau(o, 8, 1, 14, 'raro'); o.poe(8, 0, 14, 'marmore_polido'); o.poe(8, 0, 15, 'marmore_polido');
      o.marca('npc', -3, 1, -16, { papel: 'sabio', reino: 'solaria' }); o.poe(-3, 0, -16, 'marmore_polido');
      o.marca('ninho', 0, 1, -10, { bicho: 'cervo_lume', n: 2, r: 9, manso: 1 });
      for (let i = 0; i < 40; i++) { const a = rng() * TAU, d = 20 + rng() * 2, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (Math.abs(x) > 3 && o.pega(x, 0, z) > 0 && o.pega(x, 1, z) <= 0) o.poe(x, 1, z, um(rng, ['lirio_lua', 'lavanda', 'flor_branca'])); }
  }); } };
})();
