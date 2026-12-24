// Isekai Sandbox — Engrena, capital a vapor de Brasaforja. Cidade partida por uma garganta em três níveis:
// borda (praça, torre-relógio, oficina, mercado), cornija a meia altura (bairro cavado na rocha) e fundo (canal, fundição).
'use strict';
(() => {
  const K = Reg.cidade, RE = 'forja', FUNDO = -30, CORN = -14;           // blocos do chão do fundo e da cornija (pé = +1)
  const eixo = x => 4 + 5 * Math.sin(x * .045), larg = x => 17 * Math.sqrt(Math.max(0, 1 - (Math.abs(x) / 84) ** 6));
  const NORTE = x => Math.round(eixo(x) - larg(x)), SUL = x => Math.round(eixo(x) + larg(x));       // z das bordas
  const TJ = { base: 'cantaria', rodape: 'cantaria', parede: 'tijolo', parede2: 'tijolo', quina: 'latao_rebite', viga: 'cobre', piso: 'tabua',
    empena: 'tijolo', telha: 'cobre', janela: 'janela', luzPorta: 'tocha', movel: 'tabua_escura', chamine: 'tijolo' };
  const TE = { ...TJ, parede2: 'enxaimel', empena: 'enxaimel', viga: 'tabua_escura', quina: 'tabua_escura' }, TF = {
    ...TJ, parede: 'cantaria', parede2: 'tijolo', viga: 'ferro_placa', quina: 'ferro_placa' };
  const FAIXA = ['arenito_a', 'arenito_b', 'arenito_a', 'arenito_c', 'arenito_a', 'arenito_b', 'arenito_b', 'arenito_c'];

  // cano de vapor por uma lista de pontos ligados por trechos retos
  const cano = (o, pts, id = 'cano') => { for (let i = 0; i < pts.length - 1; i++) { let [x, y, z] = pts[i]; const q = pts[i + 1];
    for (const e of [1, 0, 2]) { const p = [x, y, z], s = Math.sign(q[e] - p[e]); while (p[e] !== q[e]) { o.poe(p[0], p[1], p[2], id); p[e] += s; }
    [x, y, z] = p; } o.poe(x, y, z, id); } };
  // roda dentada num plano vertical. plano 'x': de frente para ±z
  function engrenagem(o, x, y, z, r, id = 'latao', plano = 'x', aro = 'latao_rebite', dentes = Math.round(r * 2.2), giro = 0) {
    const R = r + 1; for (let b = -R; b <= R; b++) for (let a = -R; a <= R;
      a++) { const d = Math.hypot(a, b), g = Math.atan2(b, a) + giro, dente = Math.cos(g * dentes) > 0; if (d > (dente ? r + .9 : r)) continue;
      const raio = Math.abs(Math.sin(g * (r > 5 ? 3 : 2))) * d < .8;
      const q = d < 1.2 ? 'ferro_placa' : d < r * .32 ? aro : d > r - 1.7 ? (d > r - .6 ? id : aro) : raio ? id : null;
      if (q) plano === 'x' ? o.poe(x + a, y + b, z, q) : o.poe(x, y + b, z + a, q); }
  }
  // chaminé de tijolo com cintas de cobre e coroa
  function chamine(o, x, z, r, h, y0 = 0) { for (let y = y0; y <= h;
    y++) { const k = (y - y0) / (h - y0), R = r * (1.25 - .35 * k) + (y > h - 3 ? .9 : 0), cinta = (y - y0) % 11 === 9 || y === h;
    K.disco(o, x, y, z, R, cinta ? 'cobre' : y < y0 + 3 ? 'cantaria' : 'tijolo', R - 1.5); } K.disco(o, x, h - 1, z, r * .8, 'caldeira');
    o.marca('luz_fx', x, h + 1, z, { tipo: 'vapor', grande: 1 }); }
  // tanque deitado (eixo x) de latão
  function tanque(o, x, y, z, n, r) { for (let i = 0; i <= n; i++) for (let b = -Math.ceil(r); b <= r; b++) for (let c = -Math.ceil(r); c <= r;
    c++) { const d = Math.hypot(b, c), R = i === 0 || i === n ? r - .8 : r;
    if (d <= R) o.poe(x + i, y + b, z + c, i % 4 === 0 && d > r - 1.2 ? 'cobre' : 'latao_rebite'); } o.poe(x + (n >> 1), y + Math.ceil(r), z, 'cano');
    o.poe(x + (n >> 1), y, z - Math.ceil(r), 'manometro'); }
  // letras acesas 3×5
  const LETRA = { E: ['111', '100', '110', '100', '111'], N: ['1001', '1101', '1011', '1001', '1001'], G: ['111', '100', '101', '101', '111'],
    R: ['110', '101', '110', '101', '101'], A: ['010', '101', '111', '101', '101'] };
  const escreve = (o, txt, x, y, z, id) => {
    for (const c of txt) { LETRA[c].forEach((l, j) => [...l].forEach((b, k) => { if (b === '1') o.poe(x - k, y - j, z, id); })); x -= LETRA[c][0].length + 1;
    } };

  // dirigível: eixo x, proa em +x; (x,y,z) = centro do convés
  function dirigivel(o, x, y, z, rot, c) {
    const { L, R, c1, c2, hl, hw } = c, by = R + c.vao; o.em(x, y, z, rot, () => {
      for (let i = -L; i <= L; i++) { const k = i / L, r = R * Math.sqrt(Math.max(0, 1 - Math.abs(k) ** (k > 0 ? 2.6 : 2.1))), anel = (i + 200) % 12 === 0;
        for (let b = -Math.ceil(r); b <= r; b++) for (let a = -Math.ceil(r); a <= r; a++) { const d = Math.hypot(a, b);
        if (d > r || (d < r - 1.6 && Math.abs(k) < .93)) continue; const s = Math.floor((Math.atan2(b, a) + Math.PI + .13) / (Math.PI / 6));
        o.poe(i, by + b, a, k > .93 || k < -.95 ? 'latao_rebite' : anel ? 'latao' : s & 1 ? c1 : c2); } }
      // lemes
      const t = Math.round(L * .62); for (let i = -L - 2; i <= -t; i++) { const h = Math.round(R * (.92 + (-t - i) / (L - t + 2) * .42));
        for (let q = 2; q <= h; q++) { const B = q === h || i === -L - 2 ? 'latao' : c1; o.poe(i, by + q, 0, B);
        if (q > R * .5) { o.poe(i, by - q + (q > R ? 1 : 0), 0, B); } o.poe(i, by, q, B); o.poe(i, by, -q, B); } }
      // casco
      for (let i = -hl; i <= hl; i++) { const k = Math.abs(i / hl), w = hw * (i > 0 ? 1 - k ** 2.6 : 1 - k ** 6 * .5); for (let j = 0; j <= 4;
        j++) { const W = Math.max(0, w - (4 - j) * .75 - (4 - j) ** 2 * .06); if (j === 0 && k > .8) continue; for (let a = -Math.round(W);
        a <= Math.round(W); a++) { const borda = Math.abs(a) === Math.round(W) || j === 0;
        o.poe(i, j - 4, a, j === 4 ? (Math.abs(a) === Math.round(W) ? 'tabua_escura' : 'tabua') : borda ? (j === 3 ? 'laca' : 'tabua_escura') : j === 1 ?
        'tabua' : null); } }
        const W = Math.round(w); for (const s of [-1, 1]) o.poe(i, 1, s * W, (i + 40) % 4 ? 'cerca' : 'latao');
          if (i === hl) o.linha(i, 0, 0, i + 5, 3, 0, 'latao'); }
      for (const s of [-1, 1]) o.poe(-hl, 1, s, 'cerca'); o.poe(-hl, 1, 0, 'cerca');
      // cabine, timão, motores
      o.oca(-hl + 2, 0, -hw + 2, -hl + 8, 4, hw - 2, (a, b, d) => b === 2 && (a & 1) ? 'janela' : b === 1 ? 'latao' : 'tabua_escura', 'tabua', 'latao');
        o.limpa(-hl + 8, 1, 0, -hl + 8, 2, 0); K.cama(o, -hl + 3, 1, hw - 3); K.cama(o, -hl + 3, 1, -hw + 3); o.poe(-hl + 5, 1, hw - 3, 'manometro');
        o.poe(-hl + 5, 3, 0, 'lanterna_papel'); K.bau(o, -hl + 3, 1, 0, 'raro'); o.poe(hl - 6, 1, 0, 'engrenagem'); o.poe(hl - 6, 2, 0, 'manometro');
        for (const s of [-1, 1]) { o.poe(-1, 1, s * 2, 'caixote'); o.poe(-3, 1, s * (hw - 2), 'barril'); o.poe(4, 1, s * (hw - 2), 'lampiao'); }
      for (const s of [-1, 1]) { const a = s * (hw + 3); o.caixa(-hl + 4, -1, s * (hw + 1), -hl + 6, -1, s * (hw + 1), 'ferro_placa');
        for (let i = -hl + 1; i <= -hl + 7; i++) { o.poe(i, -1, a, 'latao_rebite'); o.poe(i, 0, a, 'cobre'); o.poe(i, -2, a, 'cobre');
        o.poe(i, -1, a + s, 'motor_eter'); o.poe(i, -1, a - s, 'latao_rebite'); } o.poe(-hl, -1, a, 'ferro_placa');
        o.marca('gira', -hl - 1, -1, a, { quem: 'helice', raio: 3.2, eixo: 'x', vel: 9 }); }
      // cabos até o balão
      for (const i of [-hl + 3, -Math.round(hl * .3), Math.round(hl * .3), hl - 5]) for (const s of [-1, 1]) {
        const w = Math.round(hw * (i > 0 ? 1 - (i / hl) ** 2.6 : 1)); for (let q = 2; q < by;
        q++) if (o.pega(i, q, s * w) <= 0) o.poe(i, q, s * w, 'corrente'); else break; } });
  }

  // trem parado: locomotiva e três vagões ao longo de z (proa em -z)
  function trem(o, x, y, z) { o.em(x, y, z, 0, () => {
    for (let i = 0; i < 9; i++) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2;
      a++) if (Math.hypot(a, b) < 2.4) o.poe(a, 3 + b, i, i === 0 ? (Math.hypot(a, b) < 1.2 ? 'poste_luz' : 'latao') : i % 3 === 1 ? 'latao' : 'ferro_placa');
      o.caixa(0, 6, 2, 0, 8, 2, 'cobre'); o.poe(0, 9, 2, 'latao_rebite'); o.marca('luz_fx', 0, 10, 2, { tipo: 'vapor' }); o.poe(0, 6, 5, 'latao');
      o.poe(0, 6, 7, 'cano');
    for (let k = -2; k <= 2; k++) o.poe(k, 0, -1, 'laca'); o.poe(0, 0, -2, 'laca'); o.caixa(-2, 0, 0, 2, 0, 13, 'ferro_placa');
      for (const s of [-2, 2]) for (const k of [2, 5, 8]) { o.poe(s, 1, k, 'engrenagem'); o.poe(s, 0, k, 'engrenagem'); }
    o.oca(-2, 1, 9, 2, 6, 13, (a, b) => b > 3 && b < 6 && Math.abs(a) === 2 ? 0 : 'laca', 'ferro_placa', 'latao'); o.poe(0, 2, 9, 'caldeira');
      o.poe(-1, 3, 9, 'manometro');
    for (let v = 0; v < 3; v++) { const z0 = 15 + v * 12, c = v === 1 ? 'tabua_escura' : 'laca'; o.caixa(0, 0, z0 - 1, 0, 0, z0 - 1, 'ferro_placa');
      o.oca(-2, 0, z0, 2, 5, z0 + 10, (a, b, d) => b === 0 ? 'ferro_placa' : b === 3 && Math.abs(a) === 2 && (d - z0) % 3 ? 'janela' : b === 1 ? 'latao' : c,
      'ferro_placa', 'latao'); for (const s of [-2, 2]) for (const k of [2, 8]) o.poe(s, 0, z0 + k, 'engrenagem'); o.limpa(2, 1, z0 + 5, 2, 2, z0 + 5);
      for (const k of [2, 3, 7, 8]) o.poe(-1, 1, z0 + k, 'escada_madeira_1'); o.poe(0, 4, z0 + 5, 'lanterna_papel'); o.limpa(0, 1, z0, 0, 2, z0);
      o.limpa(0, 1, z0 + 10, 0, 2, z0 + 10); if (v === 2) K.bau(o, 1, 1, z0 + 9, 'comum'); } }); }

  function garganta(o) {
    for (let x = -87; x <= 87; x++) { const c = eixo(x), W = larg(x); if (W < 2) continue; for (let z = Math.floor(c - W - 3); z <= c + W + 3;
      z++) { const d = Math.abs(z - c); for (let y = -33; y <= 0;
      y++) { const ru = ((hash3(x >> 1, y >> 2, z > c ? 1 : 0, 7) & 3) - 1) * .5, alto = W + (y < -1 ? ru : 0), fundo = W - 7 + ru,
      ar = y > CORN ? d <= alto : y > FUNDO ? d <= fundo : false; if (ar) { o.poe(x, y, z, 0); continue; } const lim = y > CORN ? alto : fundo;
      if (d > lim + 2 && !(y === CORN && d <= W + 1) && !(y >= CORN - 1 && y <= CORN && d <= W + 2)) continue;
      o.poe(x, y, z, y === CORN && d <= W + .6 ? ((x + z) % 7 ? 'calcamento' : 'cantaria') : y <= FUNDO &&
        d <= fundo ? (y === FUNDO ? ((x * 3 + z) % 5 ? 'cantaria' : 'cascalho') : 'basalto') : y === 0 ? 'calcamento' : FAIXA[(y + 40 + (x >> 4)) % 8 & 7]); }
        if (d <= W + 1) o.limpa(x, 1, z, x, 4, z); } }
    // guarda-corpos: borda, cornija
    for (let x = -82; x <= 82; x++) for (const s of [-1, 1]) { const zb = s < 0 ? NORTE(x) - 1 : SUL(x) + 1, zc = Math.round(eixo(x) + s * (larg(x) - 6)),
      px = x - 1, zb0 = s < 0 ? NORTE(px) - 1 : SUL(px) + 1; for (let z = Math.min(zb, zb0); z <= Math.max(zb, zb0); z++) { o.poe(x, 0, z, 'cantaria');
      o.poe(x, 1, z, 'grade_ferro'); } if (x % 12 === 6) { o.poe(x, 1, zb, 'latao_rebite'); o.poe(x, 2, zb, 'grade_ferro'); o.poe(x, 3, zb, 'grade_ferro');
      o.poe(x, 4, zb, 'lampiao'); } if (larg(x) > 9) { o.poe(x, CORN + 1, zc, 'grade_ferro'); if (x % 14 === 3) { o.poe(x, CORN + 2, zc, 'grade_ferro');
      o.poe(x, CORN + 3, zc, 'lampiao'); } } }
    // fundo: canal de água a oeste, canal de metal fundido a leste
    for (let x = -74; x <= 70; x++) { const c = Math.round(eixo(x)), lava = x > 16;
      if (x > 8 && x <= 16) { o.caixa(x, FUNDO, c - 3, x, FUNDO, c + 3, 'obsidiana');
      if (x === 12) o.marca('luz_fx', x, FUNDO + 1, c, { tipo: 'vapor', grande: 1 }); continue; } for (let z = -3; z <= 3; z++) { const b = Math.abs(z) === 3;
      o.poe(x, FUNDO - 1, c + z, 'basalto'); o.poe(x, FUNDO, c + z, b ? (lava ? 'ferro_placa' : 'pedra_lisa') : lava ? 'lava' : 'agua');
      if (!lava && !b) o.poe(x, FUNDO - 1, c + z, 'agua'), o.poe(x, FUNDO - 2, c + z, 'basalto');
      if (b && x % 3 === 0 && lava) o.poe(x, FUNDO + 1, c + z, 'grade_ferro'); }
      if (x % 24 === 0) { o.caixa(x - 1, FUNDO, c - 4, x + 1, FUNDO, c + 4, lava ? 'grade' : 'latao_rebite');
      o.limpa(x - 1, FUNDO + 1, c - 4, x + 1, FUNDO + 2, c + 4); for (const e of [-2, 2]) for (let z = -3; z <= 3;
      z++) o.poe(x + e, FUNDO + 1, c + z, 'grade_ferro'); } }
    // cachoeira na ponta oeste
    { const c = Math.round(eixo(-76)); for (let z = c - 2; z <= c + 2; z++) { for (let y = FUNDO; y <= 0; y++) { const X = y > CORN ? -80 : -76;
      o.poe(X, y, z, 'agua'); o.poe(X - 1, y, z, 'arenito_b'); } o.caixa(-80, CORN, z, -76, CORN, z, 'agua');
      o.caixa(-80, CORN - 1, z, -77, CORN - 1, z, 'arenito_b'); o.caixa(-88, 0, z, -80, 0, z, 'agua'); o.caixa(-76, FUNDO, z, -74, FUNDO, z, 'agua'); }
      o.marca('luz_fx', -75, FUNDO + 1, c, { tipo: 'fonte' }); }
  }

  // ponte de latão sobre a garganta, com arco de ferro por baixo
  function ponte(o, x, y, m, arco, piso = 'latao_rebite') {
    const z0 = NORTE(x) - 2, z1 = SUL(x) + 2, n = z1 - z0; for (let z = z0; z <= z1; z++) { const k = (z - z0) / n * 2 - 1; for (let a = -m; a <= m;
      a++) { o.poe(x + a, y, z, Math.abs(a) === m ? 'cobre' : Math.abs(a) < m - 1 && (z - z0) % 6 === 0 ? 'ferro_placa' : Math.abs(a) === m - 1 ? 'latao' :
      piso); o.limpa(x + a, y + 1, z, x + a, y + 4, z); }
      for (const s of [-m, m]) { o.poe(x + s, y + 1, z, (z - z0) % 6 ? 'grade_ferro' : 'latao_rebite');
        if ((z - z0) % 12 === 6) { o.poe(x + s, y + 2, z, 'grade_ferro'); o.poe(x + s, y + 3, z, 'grade_ferro'); o.poe(x + s, y + 4, z, 'lampiao'); }
        if (arco) { const h = Math.round(arco * k * k) + 1; for (let q = 1; q <= h + 1;
        q++) if (q >= h || (z - z0) % 5 === 0) o.poe(x + s, y - q, z, q >= h ? 'ferro_placa' : 'cobre'); } } }
  }

  // escada de ferro em caracol num quadro de latão, do pé y0 ao pé y1, com patamar em cima
  function escadaria(o, x, z, y0, y1, s) {
    for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) o.poe(x + a, y1 - 1, z + c, Math.abs(a) === 3 || Math.abs(c) === 3 ? 'latao' : 'grade');
      for (const a of [-3, 3]) for (const c of [-3, 3]) for (let y = y0; y < y1 + 5; y++) o.poe(x + a, y, z + c, 'latao_rebite'); for (let y = y0 + 5; y < y1;
      y += 5) for (let a = -3; a <= 3; a++) for (const c of [-3, 3]) { o.poe(x + a, y, z + c, 'cobre'); o.poe(x + c, y, z + a, 'cobre'); }
    for (let a = -3; a <= 3; a++) for (const c of [-3, 3]) { if (c !== s * 3 && Math.abs(a) < 3) o.poe(x + a, y1, z + c, 'grade_ferro');
      if (Math.abs(a) < 3) o.poe(x + c, y1, z + a, 'grade_ferro'); o.poe(x + a, y1 + 4, z + c, 'cobre'); o.poe(x + c, y1 + 4, z + a, 'cobre'); }
      K.caracol(o, x, z, y0, y1, 2, 'pedra', 'ferro_placa', 'latao_rebite', 0); for (let y = y0 + 3; y < y1; y += 6) o.poe(x + 1, y, z + 1, 'poste_luz');
      o.limpa(x - 2, y0, z - s * 3, x + 2, y0 + 2, z - s * 3); o.limpa(x - 2, y0, z + s * 3, x + 2, y0 + 2, z + s * 3); o.poe(x, y1 + 3, z, 'lanterna_papel');
      o.poe(x, y1 + 4, z, 'latao');
  }

  // poço de elevador: gaiola de latão com escada de mão; a marca 'elevador' move a plataforma no jogo
  function elevador(o, x, z, paradas, s) {
    const y0 = paradas[0], y1 = paradas[paradas.length - 1]; for (let y = y0 - 1; y <= y1 + 6; y++) for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2;
      c++) { const q = Math.abs(a) === 2, w = Math.abs(c) === 2, anel = (y - y0 + 1) % 6 === 0;
      o.poe(x + a, y, z + c, q && w ? 'latao_rebite' : y === y0 - 1 ? 'ferro_placa' : y > y1 + 4 ? 'cobre' : q && !c ? 'latao_rebite' : (q || w) &&
      anel ? 'cobre' : q ? 'grade' : 0); }
    engrenagem(o, x, y1 + 7, z, 3, 'latao', 'z'); for (const p of paradas) { o.limpa(x - 1, p, z - 2, x + 1, p + 2, z - 2);
      o.limpa(x - 1, p, z + 2, x + 1, p + 2, z + 2); } for (let y = y0; y <= y1; y++) o.poe(x - 1, y, z, 'escada_mao'); for (let y = y0 + 4; y < y1;
      y += 6) o.poe(x + 1, y, z, 'lanterna_papel');
    o.marca('elevador', x, y0, z, { tipo: 'vapor', altura: y1 - y0, paradas: paradas.map(p => p - y0), raio: 1.5 });
  }

  // moradia cavada na rocha da cornija
  function toca(o, x, s, tipo, rng, npc) { const z = s < 0 ? NORTE(x) : SUL(x);
    o.em(x, CORN, z, s < 0 ? 2 : 0, () => { o.oca(-3, 0, 0, 3, 4, 7, (a, b, c) => c === 0 ? (Math.abs(a) === 3 ? 'latao_rebite' : b === 4 ? 'cobre' :
    'tijolo') : 'tijolo', 'tabua', 'tabua_escura'); o.caixa(-3, 0, -2, 3, 0, -1, 'calcamento'); o.limpa(-3, 1, -2, 3, 5, -1); o.limpa(0, 1, 0, 0, 2, 0);
    for (const a of [-2, 2]) o.poe(a, 2, 0, 'janela'); for (let a = -3; a <= 3; a++) { o.poe(a, 5, 0, 'cobre');
    o.poe(a, 4, -1, a & 1 ? 'pano_dourado' : 'pano_vermelho'); } o.poe(1, 3, -1, 'tocha'); K.mobilia(o, tipo, -2, 1, 2, 6, 1, rng, TJ);
    if (npc) K.npc(o, npc, 0, 1, 3, RE); cano(o, [[3, 1, -1], [3, 12, -1]]); }); }

  function torreRelogio(o, ctx) {
    const { rng } = ctx, X = 0, Z = -48, H = 58; o.em(X, 0, Z, 0, () => {
      const parede = (R, y) => (a, q, c) => { const A = Math.abs(a), C = Math.abs(c), quina = A >= R - 1 && C >= R - 1;
        return quina ? (y % 8 === 0 ? 'cobre' : 'latao_rebite') : y % 8 === 0 ? 'latao' : (Math.min(A, C) === 3 && y > 12) ? 'cantaria' : 'tijolo'; };
      o.caixa(-11, 0, -11, 11, 0, 11, (a, b, c) => (a + c) & 1 ? 'cantaria' : 'calcamento');
      for (let y = 0; y <= H + 8; y++) { const R = y < 12 ? 9 : y < H - 14 ? 8 : 9; for (let a = -R; a <= R; a++) for (let c = -R; c <= R;
        c++) { const b = Math.max(Math.abs(a), Math.abs(c)) === R;
        o.poe(a, y, c, b ? parede(R, y)(a, y, c) : y === 0 ? ((a ^ c) & 2 ? 'piso_xadrez' : 'latao') : y === 13 || y === H - 13 ||
        y === H + 8 ? 'tabua_escura' : 0); } }
      for (const y of [12, H - 14, H + 8]) for (let a = -10; a <= 10; a++) for (const s of [-10, 10]) { o.poe(a, y, s, 'latao'); o.poe(s, y, a, 'latao');
        if (y > 20 && Math.abs(a) % 2 === 0) { o.poe(a, y + 1, s, 'grade_ferro'); o.poe(s, y + 1, a, 'grade_ferro'); } }
      // mostradores acesos nas quatro faces
      for (let r = 0; r < 4; r++) o.em(0, H - 3, 0, r, () => { for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const d = Math.hypot(a, b);
        if (d > 8.3) continue; const g = Math.atan2(b, a) / (Math.PI / 6), hora = Math.abs(g - Math.round(g)) * d * .52 < .5 && d > 5.4 && d < 6.9;
        o.poe(a, b, -9, d > 7.3 ? 'friso_dourado' : hora ? 'ferro_placa' : 'janela_acesa'); if (d > 7.3) o.poe(a, b, -10, 'latao'); }
        o.linha(0, 0, -10, 0, 5, -10, 'ferro_placa'); o.linha(0, 0, -10, 3, -2, -10, 'ferro_placa'); o.poe(0, 0, -11, 'latao_rebite');
        for (const s of [-1, 1]) for (let y = -20; y < -11; y += 1) if (Math.abs(y) % 4) o.poe(s * 5, y, -8, 'janela'); });
      // telhado de cobre em agulha, lanterna de éter
      let y = H + 9; for (let R = 9; R >= 0; y++) { for (let a = -R; a <= R; a++) for (let c = -R; c <= R;
        c++) if (Math.max(Math.abs(a), Math.abs(c)) >= R - 1) o.poe(a, y, c, Math.abs(a) === R && Math.abs(c) === R ? 'latao' : 'telha_cobre');
        if (y % 5 < 2 || R > 7) R--; else if (y % 5 === 3) R--; } o.caixa(0, y, 0, 0, y + 7, 0, 'latao'); o.poe(0, y + 2, 0, 'motor_eter');
        o.poe(0, y + 8, 0, 'luz_cristal'); engrenagem(o, 0, y + 5, 0, 2, 'friso_dourado');
        for (const a of [-9, 9]) for (const c of [-9, 9]) { o.caixa(a, H + 9, c, a, H + 14, c, 'latao_rebite'); o.poe(a, H + 15, c, 'motor_eter');
        o.poe(a, H + 16, c, 'cano'); }
      // portal e engrenagens gigantes da fachada (sul)
      K.arco(o, 0, 1, 9, 9, 3, 4, 0, 'latao'); for (const [a, b, r, v, d] of [[-4, 21, 5.6, .35, 13], [5, 29, 4.6, -.43, 11], [-3, 36, 4, .5, 9]]) {
        o.caixa(a, b, 9, a, b, 11, 'ferro_placa'); o.marca('gira', a, b, 10, { quem: 'engrenagem', raio: r, eixo: 'z', vel: v, dentes: d }); }
        for (const s of [-1, 1]) { o.poe(s * 5, 7, 10, 'estandarte_forja'); o.poe(s * 5, 6, 10, 'estandarte_forja'); o.poe(s * 5, 3, 10, 'poste_luz');
        cano(o, [[s * 8, 1, 10], [s * 8, 44, 10]]); }
      // salão térreo: máquina do tempo da cidade
      for (const [a, b, r, v] of [[0, 7, 3.9, .5], [-5, 9, 2.4, -.8], [5, 9, 2.4, -.8]]) { o.poe(a, b, -8, 'ferro_placa');
        o.marca('gira', a, b, -7, { quem: 'engrenagem', raio: r, eixo: 'z', vel: v }); }
        for (const s of [-1, 1]) for (const b of [4, 11]) o.poe(s * 8, b, -7, 'poste_luz'); for (const s of [-6, 6]) { o.caixa(s, 1, -5, s, 12, -5, 'coluna');
        o.caixa(s, 1, 4, s, 12, 4, 'coluna'); o.poe(s, 1, 0, 'lampiao'); } for (let a = -2; a <= 2; a++) o.poe(a, 1, -4, 'tabua_escura');
        o.poe(0, 2, -4, 'manometro'); K.npc(o, 'engenheiro', 0, 1, -6, RE); K.npc(o, 'nobre', 3, 1, 2, RE); o.caixa(0, 9, 0, 0, 12, 0, 'corrente');
        o.poe(0, 8, 0, 'poste_luz'); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.poe(a, 9, c, 'latao');
      // caracol até a sala do mecanismo e a galeria externa
      K.caracol(o, -5, -1, 1, 14, 1, 'pedra', 'latao_rebite', 'cobre', 1); K.caracol(o, 4, -3, 14, H - 12, 2, 'pedra', 'latao_rebite', 'cobre', 0);
        for (let q = 16; q < H - 16; q += 9) { o.poe(-5, q, 3, 'poste_luz'); engrenagem(o, -3, q + 4, -7, 3, 'cobre'); } K.bau(o, -6, 14, 5, 'comum');
        o.poe(5, 14, 5, 'barril'); o.poe(6, 14, 5, 'caixote');
      { const p = H - 12; engrenagem(o, -4, p + 6, 0, 5, 'latao', 'z'); engrenagem(o, 0, p + 4, 5, 3, 'cobre');
        o.caixa(-4, p, 0, -4, p + 12, 0, 'ferro_placa'); o.caixa(-7, p + 6, 0, 7, p + 6, 0, 'ferro_placa'); o.limpa(-2, p, 9, 1, p + 2, 9);
        for (const s of [-9, 9]) o.limpa(s, p, 0, s, p + 2, 1); K.npc(o, 'sabio', 2, p, 4, RE); K.bau(o, 7, p, 7, 'raro', true); o.poe(-7, p, 7, 'bancada');
        o.poe(-6, p, 7, 'lampiao'); o.poe(7, p, -7, 'motor_eter'); }
    });
  }

  // Oficina de Octávia: galpão de telhado em serra, ponte rolante, forja e um autômato em montagem
  function oficina(o, ctx) {
    const { rng } = ctx; o.em(-21, 0, -40, 0, () => { const w = 11, d = 24;                         // porta para o sul: usa z negativo como fundo
      o.caixa(-w, -1, -d, w, -1, 0, 'cantaria');
        o.oca(-w, 0, -d, w, 12, 0, (x, y, z) => (Math.abs(x) === w ? z % 6 === 0 : x % 6 === 0) || y === 12 ? 'latao_rebite' : y < 3 ? 'cantaria' : y > 5 &&
        y < 10 && (Math.abs(x) === w ? (z % 6 + 6) % 6 !== 0 : true) && (y !== 8) ? ((x + z) % 3 === 0 ? 'ferro_placa' : 'vidro') : 'tijolo',
        (x, y, z) => (x + z) % 6 === 0 || (x - z) % 6 === 0 ? 'ferro_placa' : 'cantaria');
      for (let s = 0; s < 4; s++) { const z0 = -d + s * 6; for (let i = 0; i <= 5; i++) for (let x = -w - 1; x <= w + 1;
        x++) { o.poe(x, 13 + Math.round(i * .8), z0 + i, 'telha_cobre'); if (i === 5) for (let y = 12; y < 17;
        y++) o.poe(x, y, z0 + 6, Math.abs(x) > w || y === 12 ? 'cobre' : x % 4 ? 'vidro' : 'latao'); if (Math.abs(x) === w) for (let y = 12;
        y < 13 + Math.round(i * .8); y++) o.poe(x, y, z0 + i, 'tijolo'); } }
      K.arco(o, 0, 1, 0, 0, 3, 5, 0, 'latao'); engrenagem(o, 0, 12, 1, 3, 'latao', 'x', 'cobre'); for (const s of [-1, 1]) { o.poe(s * 5, 4, 1, 'poste_luz');
        o.poe(s * 5, 7, 1, 'estandarte_forja'); }
      // ponte rolante
      for (let x = -w + 1; x < w; x++) o.poe(x, 11, -13, 'ferro_placa');
        for (const x of [-7, 7]) for (const z of [-20, -13, -5]) { o.poe(x, 11, z, 'corrente'); o.poe(x, 10, z, 'poste_luz'); }
        o.caixa(3, 8, -13, 3, 10, -13, 'corrente'); o.poe(3, 7, -13, 'motor_eter');
      // autômato em construção no estrado
      o.caixa(0, 1, -16, 6, 1, -10, 'laje_pedra'); o.caixa(1, 1, -13, 2, 3, -12, 'latao_rebite'); o.caixa(4, 1, -13, 5, 3, -12, 'latao_rebite');
        o.caixa(1, 4, -14, 5, 6, -12, 'latao'); o.poe(3, 5, -11, 'motor_eter'); o.caixa(0, 6, -13, 0, 6, -12, 'cobre');
        o.caixa(0, 3, -13, 0, 5, -13, 'ferro_placa'); for (const x of [-1, 7]) o.caixa(x, 1, -9, x, 4, -9, 'grade_ferro');
      for (let z = -22; z < -8; z += 3) { o.poe(-w + 1, 1, z, 'bancada'); o.poe(-w + 1, 1, z + 1, z % 2 ? 'caixote' : 'barril');
        o.poe(-w + 1, 2, z + 1, 'lampiao'); } o.caixa(-w + 1, 1, -5, -w + 1, 3, -2, 'estante'); o.poe(w - 1, 1, -21, 'forno'); o.poe(w - 1, 1, -20, 'forno');
        o.poe(w - 1, 2, -21, 'caldeira'); o.poe(w - 3, 1, -20, 'bigorna'); o.marca('luz_fx', w - 3, 2, -20, { tipo: 'fagulha' }); tanque(o, -6, 3, -21, 9, 2);
        cano(o, [[-1, 6, -21], [-1, 11, -21]]); o.poe(w - 1, 1, -4, 'mesa_runas'); o.poe(w - 1, 1, -5, 'manometro');
      K.npc(o, 'mestra_octavia', -2, 1, -9, RE, true); K.npc(o, 'engenheiro', -7, 1, -14, RE); K.npc(o, 'engenheiro', 6, 1, -6, RE);
        K.npc(o, 'ferreiro', 6, 1, -18, RE); o.marca('loja', 6, 1, -18, { tipo: 'ferraria' }); o.marca('veiculo', -5, 1, -4, { quem: 'mecha' });
        K.bau(o, w - 1, 1, -13, 'epico'); });
    for (const x of [-28, -24]) o.marca('veiculo', x, 1, -35, { quem: 'moto_vapor' });
  }

  // Casa de força: três chaminés, caldeiras e tanques
  function usina(o, ctx) {
    o.em(34, 0, -40, 0, () => { o.caixa(-15, -1, -24, 15, -1, 0, 'cantaria');
      o.oca(-15, 0, -24, 15, 11, 0, (x, y, z) => (Math.abs(x) === 15 ? z % 5 === 0 : x % 5 === 0) || y === 11 ? 'cantaria' : y > 3 && y < 9 &&
      (Math.abs(x) === 15 ? Math.abs(z % 5) > 1 && Math.abs(z % 5) < 4 : Math.abs(x % 5) > 1 && Math.abs(x % 5) < 4) ? 'janela' : 'tijolo', 'ferro_placa',
      'tabua_escura'); o.telhado(-15, -24, 15, 0, 12, 'cobre', 'x', 1, 'tijolo'); K.arco(o, 0, 1, 0, 0, 2, 4, 0, 'cobre');
      engrenagem(o, 0, 14, 1, 4, 'cobre', 'x', 'latao');
      for (const [x, h] of [[-9, 46], [1, 58], [10, 40]]) chamine(o, x, -30, 3.2, h); for (const x of [-9, 1, 10]) cano(o, [[x, 8, -23], [x, 8, -27]]);
      for (const x of [-10, -3, 4]) { tanque(o, x, 4, -18, 6, 2.6); o.poe(x + 3, 1, -15, 'caldeira'); o.poe(x + 3, 1, -18, 'ferro_placa');
        cano(o, [[x + 3, 7, -18], [x + 3, 10, -18]]); } for (const x of [-13, 13]) o.caixa(x, 1, -8, x, 5, -5, 'caldeira'); for (let x = -12; x <= 12;
        x += 6) o.poe(x, 10, -8, 'poste_luz'); o.caixa(-14, 6, -11, 14, 6, -11, 'grade'); K.npc(o, 'engenheiro', 0, 1, -8, RE);
        K.npc(o, 'aldeao', -7, 1, -12, RE); K.bau(o, 13, 1, -22, 'raro'); o.marca('luz_fx', 6, 9, -18, { tipo: 'vapor' }); });
  }

  // Fundição no fundo da garganta: cadinho que derrama metal no canal
  function fundicao(o, ctx) {
    const P = FUNDO + 1; for (const x of [30, 50]) { const c = Math.round(eixo(x));
      for (let y = 0; y < 9; y++) K.disco(o, x, P + 6 + y, c, y < 2 ? 3 + y : 5, (a, b, d, q) => q > 3.7 ||
      y < 2 ? (y === 8 ? 'latao' : (y === 4 || y === 5) ? 'caldeira' : 'ferro_placa') : y === 7 ? 'lava' : null);
      for (const [a, b] of [[-4, -5], [4, -5], [-4, 5], [4, 5]]) o.caixa(x + a, P, c + b, x + a, P + 12, c + b, 'ferro_placa'); for (let y = P - 1; y < P + 8;
      y++) o.poe(x, y, c, 'lava'); o.marca('luz_fx', x, P + 1, c, { tipo: 'fagulha' }); o.marca('luz_fx', x, P + 16, c, { tipo: 'vapor', grande: 1 });
      for (const s of [-1, 1]) cano(o, [[x + s * 4, P + 12, c - 5], [x + s * 4, P + 12, NORTE(x) + 5], [x + s * 4, CORN + 12, NORTE(x) + 1]]); }
    for (const x of [24, 38, 44, 58]) for (const s of [-1, 1]) { const z = Math.round(eixo(x) + s * (larg(x) - 8)); if (larg(x) < 13) continue;
      o.caixa(x - 1, P, z, x + 1, P + 2, z, 'caldeira'); o.poe(x, P + 3, z, 'manometro'); cano(o, [[x - 1, P + 3, z], [x - 1, CORN - 1, z]]);
      o.poe(x + 1, P + 3, z, 'latao_rebite'); }
    const c = Math.round(eixo(40)); K.npc(o, 'ferreiro', 40, P, c - 6, RE); o.poe(41, P, c - 7, 'bigorna'); o.poe(38, P, c - 7, 'forno');
      o.poe(37, P, c + 7, 'caixote'); o.poe(36, P, c + 7, 'bancada'); K.npc(o, 'aldeao', 46, P, c + 6, RE);
      o.marca('veiculo', 62, P, Math.round(eixo(62)) - 6, { quem: 'mecha' }); K.soldado(o, 22, P, Math.round(eixo(22)) - 6, RE, [[0, 0], [30, 0]]);
    // galeria de carvão esquecida: segredo atrás das caldeiras
    { const x = 67, z = Math.round(eixo(67)) + 6; o.oca(x - 3, FUNDO, z, x + 3, FUNDO + 5, z + 9, 'basalto', 'cascalho', 'basalto');
      o.limpa(x, P, z - 2, x, P + 1, z); K.mobilia(o, 'deposito', x - 2, z + 1, x + 2, z + 8, P, ctx.rng, TJ); K.bau(o, x, P, z + 8, 'epico', true);
      o.poe(x - 2, P + 3, z + 4, 'veio_cobre'); o.poe(x + 2, P + 2, z + 6, 'veio_ouro'); }
    // selo de Brasaforja: câmara de vapor a oeste
    { const x = -52, z = NORTE(-52) + 7; o.em(x, FUNDO, z, 2, () => {
      o.oca(-6, 0, 0, 6, 8, 12, (a, b, q) => q === 0 || Math.abs(a) === 6 ? (a % 3 ? 'latao_rebite' : 'cobre') : 'latao_rebite',
      (a, b, q) => (a + q) & 1 ? 'latao' : 'ferro_placa', 'latao'); K.arco(o, 0, 1, 0, 0, 1, 3, 0, 'friso_dourado'); o.caixa(-3, 0, -3, 3, 0, 0, 'latao');
      o.limpa(-2, 1, -3, 2, 4, -1); engrenagem(o, 0, 5, 11, 3, 'friso_dourado'); K.disco(o, 0, 0, 6, 3, 'friso_dourado'); o.poe(0, 1, 7, 'selo');
      o.marca('selo', 0, 1, 7, { reino: RE }); for (const a of [-5, 5]) for (const q of [2, 6, 10]) { o.poe(a, 1, q, 'motor_eter');
      cano(o, [[a, 2, q], [a, 7, q]]); } o.marca('luz_fx', 0, 2, 7, { tipo: 'magia' }); K.soldado(o, 3, 1, -2, RE); }); }
  }

  function ferrovia(o, ctx) {
    const { rng } = ctx, X = -38, Y = 12, n0 = NORTE(X) - 1, n1 = SUL(X) + 1; for (let z = -84; z <= 80; z++) { if (Math.hypot(X, z) > 91) continue;
      const vao = z > n0 && z < n1; for (let a = -3; a <= 3; a++) { const A = Math.abs(a);
      o.poe(X + a, Y, z, A === 3 ? 'cantaria' : A === 2 ? 'cascalho' : A === 1 ? 'ferro_placa' : z & 1 ? 'tabua_escura' : 'cascalho');
      if (A === 3) { o.poe(X + a, Y - 1, z, vao ? 'cobre' : 'tijolo'); if (!(z > 32 && z < 68 && a > 0)) o.poe(X + a, Y + 1, z, 'grade_ferro'); } }
      if (vao) { const k = (z - (n0 + n1) / 2) / ((n1 - n0) / 2), h = Math.round(9 * k * k) + 2; for (const a of [-3, 3]) for (let q = 2; q <= h + 1;
        q++) if (q >= h || z % 4 === 0) o.poe(X + a, Y - q, z, q >= h ? 'ferro_placa' : 'cobre'); }
      else { const f = ((z % 12) + 12) % 12, h = f > 6 ? 12 - f : f, y0 = h <= 1 ? 0 : 5 + Math.round(Math.sqrt(Math.max(0, 25 - (6 - h) ** 2)));
        for (let a = -3; a <= 3; a++) { const c = h <= 1 ? Math.min(0, o.chao(X + a, z)) : y0;
        for (let y = c; y < Y; y++) if (y > 0 || h <= 1) o.poe(X + a, y, z, y < 2 ? 'cantaria' : y === y0 && h > 1 ? 'cantaria' : 'tijolo');
        if (h > 1) for (let y = 1; y < Math.min(y0, 7); y++) if (z > 26 || z < -14) o.poe(X + a, y, z, 0); } } }
    // estação elevada
    for (let z = 33; z <= 67; z++) for (let a = 4; a <= 9; a++) { o.poe(X + a, Y, z, a === 4 ? 'latao' : (a + z) & 1 ? 'pedra_lisa' : 'cantaria');
      o.poe(X + a, Y - 1, z, a === 9 || z === 33 || z === 67 ? 'tijolo' : 'tabua_escura'); if ((z - 33) % 8 === 1 && (a === 9 || a === 4)) for (let y = 0;
      y < Y - 1; y++) o.poe(X + a, y, z, 'tijolo'); if (a === 9 || z === 33 || z === 67) o.poe(X + a, Y + 1, z, 'grade_ferro'); }
    for (let z = 33; z <= 67; z++) { for (let a = -4; a <= 10;
      a++) { const h = Math.round(4.4 * Math.sqrt(Math.max(0, 1 - ((a - 3) / 7.6) ** 2))), b = (z - 33) % 8 === 1;
      o.poe(X + a, Y + 6 + h, z, b ? 'latao' : a % 4 === 0 ? 'cobre' : 'vidro'); }
      if ((z - 33) % 8 === 1) for (const a of [-4, 10]) for (let y = a < 0 ? Y : 0; y < Y + 7; y++) o.poe(X + a, y, z, 'latao_rebite');
      if ((z - 33) % 8 === 5) { o.poe(X + 6, Y + 9, z, 'corrente'); o.poe(X + 6, Y + 8, z, 'corrente'); o.poe(X + 6, Y + 7, z, 'poste_luz'); } }
    for (const z of [38, 58]) K.banco(o, X + 8, Y + 1, z, 0, 3); o.poe(X + 8, Y + 1, 48, 'quadro_missoes'); o.poe(X + 7, Y + 1, 64, 'caixote');
      o.poe(X + 8, Y + 1, 64, 'barril'); K.npc(o, 'engenheiro', X + 6, Y + 1, 44, RE); K.npc(o, 'aldeao', X + 7, Y + 1, 55, RE);
      K.npc(o, 'crianca', X + 6, Y + 1, 60, RE); trem(o, X, Y + 1, 21);
    K.degraus(o, X + 9 + Y, 1, 45, 1, 2, Y, 'pedra', 'tijolo', 0); o.limpa(X + 9, Y + 1, 45, X + 9, Y + 3, 46); for (const z of [44, 47]) for (let i = 0;
      i < Y; i++) { o.caixa(X + 9 + Y - i, 0, z, X + 9 + Y - i, i + 1, z, 'tijolo'); o.poe(X + 9 + Y - i, i + 2, z, 'grade_ferro'); }
  }

  function docas(o, ctx) {
    const X = 46, Y = 12, zb = SUL(X), c = Math.round(eixo(X)); for (let x = -9; x <= 9; x++) for (let z = zb + 2; z <= zb + 11;
      z++) { o.poe(X + x, Y, z, Math.abs(x) === 9 || z === zb + 11 || z === zb + 2 ? 'latao' : (x + z) & 1 ? 'tabua' : 'tabua_escura');
      if (Math.abs(x) === 9 || z === zb + 11 || (z === zb + 2 && Math.abs(x) > 1)) o.poe(X + x, Y + 1, z, 'grade_ferro'); }
    for (const x of [-8, 0, 8]) for (const z of [zb + 3, zb + 10]) { for (let y = 0; y < Y; y++) o.poe(X + x, y, z, y % 5 === 4 ? 'cobre' : 'latao_rebite'); }
      for (let x = -7; x < 8; x++) { const h = Math.abs(((x + 16) % 8) - 4); o.poe(X + x, Y - 1 - (h < 2 ? 0 : 1), zb + 3, 'ferro_placa');
      o.poe(X + x, Y - 1 - (h < 2 ? 0 : 1), zb + 10, 'ferro_placa'); }
    // prancha até o convés
    for (let z = c + 5; z <= zb + 2; z++) for (let a = -1; a <= 1; a++) { o.poe(X + a, Y, z, a ? 'latao' : 'grade');
      o.limpa(X + a, Y + 1, z, X + a, Y + 3, z); } for (let z = c + 7; z <= zb + 1;
      z++) for (const a of [-2, 2]) if (z % 2) o.poe(X + a, Y + 1, z, 'grade_ferro'); else { o.poe(X + a, Y, z, 'latao');
      o.poe(X + a, Y + 1, z, 'grade_ferro'); }
    dirigivel(o, X + 6, Y, c, 0, { L: 27, R: 10, c1: 'pano_vermelho', c2: 'pano_dourado', hl: 15, hw: 5, vao: 9 });
      o.limpa(X - 1, Y + 1, c + 4, X + 1, Y + 3, c + 5);
    K.degraus(o, X - 10 - Y + 1, 1, zb + 7, 0, 4, Y, 'pedra', 'tijolo', 0); o.limpa(X - 9, Y + 1, zb + 6, X - 9, Y + 3, zb + 9);
      for (const x of [-6, 6]) { K.poste(o, X + x, Y + 1, zb + 9, 'grade_ferro', 'lampiao', 3); }
      for (const [x, z, b] of [[5, 4, 'caixote'], [6, 4, 'caixote'], [5, 5, 'barril'], [-6, 4, 'barril'], [-7, 4, 'caixote'], [7, 6, 'feno']]) o.poe(X + x,
      Y + 1, zb + z, b); o.poe(X + 5, Y + 2, zb + 4, 'caixote');
    // guindaste
    o.caixa(X + 8, Y + 1, zb + 3, X + 8, Y + 12, zb + 3, 'latao_rebite'); o.linha(X + 8, Y + 12, zb + 6, X + 8, Y + 12, zb - 6, 'ferro_placa');
      o.linha(X + 8, Y + 8, zb + 3, X + 8, Y + 12, zb - 2, 'cobre'); o.caixa(X + 8, Y + 5, zb - 6, X + 8, Y + 11, zb - 6, 'corrente');
      o.poe(X + 8, Y + 4, zb - 6, 'caixote'); K.npc(o, 'marinheiro', X - 3, Y + 1, zb + 6, RE); K.npc(o, 'marinheiro', X + 3, Y + 1, c, RE);
      K.npc(o, 'mercador', X + 3, Y + 1, zb + 7, RE); o.marca('loja', X + 3, Y + 1, zb + 7, { tipo: 'geral' }); o.marca('doca', X, Y + 1, zb + 4, {});
      o.marca('veiculo', X - 5, Y + 1, zb + 5, { quem: 'aeronave' }); K.soldado(o, X - 2, Y + 1, zb + 4, RE);
    // um segundo dirigível, menor, no horizonte da cidade
    dirigivel(o, -66, 40, -8, 1, { L: 17, R: 6.5, c1: 'pano_branco', c2: 'pano_azul', hl: 9, hw: 3, vao: 6 });
  }

  Reg.obra.engrena = { r: 110, faz(o, ctx) {
    const { rng } = ctx; K.turbo(o); const calc = (x, z, d) => d > 4.2 ? 'cantaria' : Math.abs(d - 3) < .5 ? 'latao_rebite' : (hash3(x, 2, z, 1) & 7) ?
      'calcamento' : 'cantaria', viela = (x, z) => (hash3(x, 2, z, 1) & 3) ? 'calcamento' : 'cantaria';
    K.disco(o, 0, 0, 0, 92, (x, y, z) => { const h = hash3(x >> 1, 1, z >> 1, 4) & 15; return h < 9 ? 'arenito_c' : h < 13 ? 'caminho' : 'arenito_a'; });
      for (let y = 1; y < 6; y++) K.disco(o, 0, y, 0, 88, 0);
    K.rua(o, [[0, 92], [0, 20]], 11, calc, 0);
      for (const r of [0, 2]) K.saida(o, r, 93, 109, 5, (a, d) => Math.abs(a) === 3 ? 'latao_rebite' : 'calcamento', 'cantaria', 'arenito_a');
      K.rua(o, [[0, -12], [0, -40]], 11, calc, 0); K.rua(o, [[-74, 29], [74, 29]], 7, viela, 0); K.rua(o, [[-74, -24], [74, -24]], 7, viela, 0);
      K.rua(o, [[-60, 29], [-60, 62], [-16, 62], [16, 62], [58, 62], [58, 29]], 6, viela, 0); K.rua(o, [[-56, -24], [-56, -62]], 6, viela, 0);
      K.rua(o, [[58, -24], [58, -58]], 6, viela, 0); K.rua(o, [[0, -60], [0, -78]], 6, viela, 0); K.rua(o, [[-56, -62], [56, -62]], 5, viela, 0);
    garganta(o);
    // muro de tijolo com torres-caldeira
    const V = []; for (let i = 0; i < 14; i++) { const g = i / 14 * 6.2832; V.push([Math.round(Math.cos(g) * 90), Math.round(Math.sin(g) * 90)]); }
      K.muralha(o, V, { h: 9, esp: 4, bloco: (x, y) => y < 2 ? 'cantaria' : y === 8 || y === 4 ? 'latao' : 'tijolo', miolo: 'cantaria', topo: 'ferro_placa',
      ameia: 'cobre', plano: 94 });
    V.forEach(([x, z], i) => { const h = 15; for (let y = Math.min(0, o.chao(x, z)); y <= h;
      y++) K.disco(o, x, y, z, y > h - 3 ? 5 : 4, y % 6 === 5 || y === h ? 'cobre' : y < 2 ? 'cantaria' : y > h - 3 ? 'latao_rebite' : 'tijolo',
      y === h ? 0 : 2.4); K.esfera(o, x, h, z, 4.6, (a, b, c, d) => b < 1 || d < .75 ? null : Math.abs(a) < 1 || Math.abs(c) < 1 ? 'latao' : 'telha_cobre',
      5); o.caixa(x, h + 5, z, x, h + 8, z, 'latao'); o.poe(x, h + 9, z, i % 2 ? 'motor_eter' : 'poste_luz'); o.limpa(x - 5, 10, z - 1, x + 5, 12, z + 1);
      o.limpa(x - 1, 10, z - 5, x + 1, 12, z + 5); });
    // portões: o grande ao sul com o nome da cidade, e um ao norte
    for (const [r, g] of [[2, 1], [0, 0]]) o.em(0, 0, 0, r, () => { const z = -88;
      o.caixa(-7, 0, z - 3, 7, 16, z + 3, (x, y) => y < 2 ? 'cantaria' : y === 16 || y === 12 ? 'latao' : 'tijolo');
      K.arco(o, 0, 1, z - 3, z + 3, 4, 5, 0, 'latao'); for (const s of [-1, 1]) { const X = s * 11; for (let y = 0; y <= 24; y++) for (let a = -4; a <= 4;
      a++) for (let c = -4; c <= 4; c++) { const A = Math.max(Math.abs(a), Math.abs(c)); if (A < 3 && y < 24) continue;
      o.poe(X + a, y, z + c, Math.abs(a) === 4 && Math.abs(c) === 4 ? 'latao_rebite' : y % 8 === 7 ? 'cobre' : y < 2 ? 'cantaria' : (y % 8 === 3 ||
      y % 8 === 4) && (a === 0 || c === 0) ? 'janela' : 'tijolo'); } o.telhado4(X - 4, z - 4, X + 4, z + 4, 25, 'cobre', 1);
      o.caixa(X, 29, z, X, 34, z, 'latao'); o.poe(X, 35, z, 'motor_eter');
      if (g) o.marca('gira', X, 13, z - 5, { quem: 'engrenagem', raio: 3.4, eixo: 'z', vel: s * .5, dentes: 9 }); K.fogo(o, s * 6, 1, z - 5);
      K.soldado(o, s * 3, 1, z - 5, RE); K.soldado(o, s * 3, 1, z + 5, RE); }
      if (g) { o.caixa(-16, 18, z - 5, 16, 26, z - 5, (x, y) => Math.abs(x) === 16 || y === 18 || y === 26 ? 'latao' : 'ferro_placa');
        escreve(o, 'ENGRENA', 14, 24, z - 6, 'poste_luz'); for (const s of [-4, 0, 4]) o.caixa(s, 17, z - 4, s, 24, z, 'ferro_placa'); } });
    torreRelogio(o, ctx); oficina(o, ctx); usina(o, ctx); ferrovia(o, ctx); fundicao(o, ctx); ponte(o, 0, 0, 5, 9); ponte(o, 62, 0, 2, 5);
      ponte(o, -66, 0, 2, 5);
    // travessias da cornija e passagem entre níveis
    for (const x of [-24, 22]) { const c = eixo(x), w = larg(x) - 6; for (let z = Math.round(c - w); z <= c + w; z++) { for (let a = -1; a <= 1;
      a++) { o.poe(x + a, CORN, z, a ? 'cobre' : 'grade'); o.limpa(x + a, CORN + 1, z, x + a, CORN + 3, z); }
      for (const a of [-2, 2]) o.poe(x + a, CORN + 1, z, 'grade_ferro'); for (const a of [-2, 2]) o.poe(x + a, CORN, z, 'cobre'); } }
    for (const [x, s] of [[-14, 1], [14, -1]]) { const z = Math.round(eixo(x) + s * (larg(x) - 3)); escadaria(o, x, z, CORN + 1, 1, s);
      o.caixa(x - 2, 0, z + s * 3, x + 2, 0, z + s * 6, 'latao'); o.limpa(x - 2, 1, z + s * 3, x + 2, 3, z + s * 6); }
    for (const [x, s] of [[-34, -1], [34, 1]]) { const z = Math.round(eixo(x) + s * (larg(x) - 11)); escadaria(o, x, z, FUNDO + 1, CORN + 1, s);
      o.caixa(x - 2, CORN, z + s * 3, x + 2, CORN, z + s * 6, 'latao'); o.limpa(x - 2, CORN + 1, z + s * 3, x + 2, CORN + 3, z + s * 6); }
    for (const [x, s] of [[-16, -1], [-50, 1]]) { const z = Math.round(eixo(x) + s * (larg(x) - 10)); elevador(o, x, z, [FUNDO + 1, CORN + 1, 1], s);
      for (let q = 3; q <= 11; q++) for (let a = -1; a <= 1; a++) { o.poe(x + a, 0, z + s * q, a ? 'latao' : 'grade');
      o.limpa(x + a, 1, z + s * q, x + a, 3, z + s * q);
      if (q < 9 && a) o.poe(x + a * 2, 0, z + s * q, 'cobre'), o.poe(x + a * 2, 1, z + s * q, 'grade_ferro'); }
      o.caixa(x - 1, CORN, z + s * 3, x + 1, CORN, z + s * 4, 'latao'); o.limpa(x - 1, CORN + 1, z + s * 3, x + 1, CORN + 3, z + s * 4); }
    // bairro da cornija
    [[-62, -1, 'sala', 'aldeao'], [-44, -1, 'taverna', 'estalajadeiro'], [-8, -1, 'quarto', 'crianca'], [4, -1, 'loja', 'mercador'], [30, -1, 'sala', null],
      [46, -1, 'deposito', null], [-60, 1, 'alquimia', 'alquimista'], [-36, 1, 'sala', 'aldeao'], [-2, 1, 'biblioteca', 'sabio'], [24, 1, 'quarto', null],
      [44, 1, 'cozinha', 'aldeao'], [56, 1, 'sala', 'crianca']].forEach(q => toca(o, q[0], q[1], q[2], rng, q[3]));
      K.bau(o, 46, CORN + 1, NORTE(46) - 5, 'comum'); K.soldado(o, -30, CORN + 1, NORTE(-30) + 3, RE, [[0, 0], [22, 0]]);
    docas(o, ctx);
    // Praça do Vapor: monumento de engrenagens sobre caldeira, quadro, pedra de viagem
    K.disco(o, 0, 0, 46, 13, (x, y, z, d) => d > 12 ? 'latao_rebite' : Math.abs(d - 8) < .6 ? 'cobre' : (hash3(x, 5, z, 2) & 7) ? 'calcamento' : 'cantaria');
      K.disco(o, 0, 1, 46, 4.4, 'cantaria'); K.disco(o, 0, 1, 46, 3.4, 'agua'); K.disco(o, 0, 0, 46, 3.4, 'latao');
      o.caixa(-1, 1, 45, 1, 4, 47, 'latao_rebite'); o.poe(0, 3, 44, 'manometro'); o.poe(0, 3, 48, 'manometro'); o.caixa(0, 5, 46, 0, 13, 46, 'cobre');
      o.caixa(-1, 13, 46, 1, 13, 46, 'latao'); o.caixa(0, 13, 45, 0, 13, 47, 'latao'); o.poe(0, 14, 46, 'motor_eter');
      for (const s of [-1, 1]) { o.poe(0, 9, 46 + s, 'latao_rebite');
      o.marca('gira', 0, 9, 46 + s * 2, { quem: 'engrenagem', raio: 3.6, eixo: 'z', vel: s * .6, dentes: 9 }); o.poe(s, 7, 46, 'latao_rebite');
      o.marca('gira', s * 2, 7, 46, { quem: 'engrenagem', raio: 2.2, eixo: 'x', vel: -s * .98, dentes: 6 }); }
      o.marca('luz_fx', 0, 15, 46, { tipo: 'vapor', grande: 1 });
    for (let i = 0; i < 8; i++) { const g = i * .785 + .39, x = Math.round(Math.cos(g) * 11), z = Math.round(46 + Math.sin(g) * 11);
      K.poste(o, x, 1, z, 'grade_ferro', 'lampiao', 4); if (i & 1) K.banco(o, x + (x > 0 ? -2 : 2), 1, z, x > 0 ? 0 : 1, 3); }
      K.viagem(o, 9, 1, 38, 'engrena', 'latao'); o.poe(-9, 1, 38, 'quadro_missoes'); o.poe(-9, 2, 38, 'latao');
    for (let z = 28; z < 84; z += 9) for (const s of [-1, 1]) if (Math.abs(z - 46) > 14) K.poste(o, s * 7, 1, z, 'grade_ferro', 'lampiao', 5);
      for (const x of [-66, -50, -26, 16, 30, 70]) for (const z of [33, -20]) if (o.pega(x, 1, z) <= 0) K.poste(o, x, 1, z, 'grade_ferro', 'lampiao', 4);
    // mercado de peças
    { const M = [['engrenagem', 'cano', 'manometro'], ['caixote', 'barril', 'lampiao'], ['cobre', 'latao', 'motor_eter'], ['ferro_placa', 'caixote', 'vaso'],
      ['caldeira', 'barril', 'lampiao'], ['feno', 'caixote', 'vaso']], C = [['pano_dourado', 'pano_vermelho'], ['pano_verde', 'pano_branco'],
      ['pano_azul', 'pano_dourado'], ['pano_vermelho', 'pano_branco'], ['pano_roxo', 'pano_dourado'], ['pano_branco', 'pano_azul']];
      o.caixa(17, 0, 36, 39, 0, 58, (x, y, z) => (x + z) % 5 ? 'calcamento' : 'ferro_placa');
      [[20, 42, 1], [20, 50, 1], [36, 42, 3], [36, 50, 3], [28, 56, 0], [28, 45, 2]].forEach(([x, z, r], i) => {
      K.barraca(o, x, 1, z, r, C[i][0], C[i][1], M[i], 'grade_ferro'); o.em(x, 1, z, r, () => { K.npc(o, i % 3 ? 'mercador' : 'engenheiro', 0, 0, 1, RE);
      if (i < 3) o.marca('loja', 0, 0, 1, { tipo: ['pecas', 'geral', 'armas'][i] }); }); }); K.npc(o, 'crianca', 28, 1, 49, RE);
      K.npc(o, 'nobre', 31, 1, 41, RE); for (const [x, z] of [[24, 38], [33, 58]]) { o.caixa(x, 1, z, x + 1, 2, z, 'caixote'); o.poe(x + 2, 1, z, 'barril'); }
      cano(o, [[17, 1, 36], [17, 7, 36], [39, 7, 36], [39, 1, 36]]); cano(o, [[17, 1, 58], [17, 7, 58], [39, 7, 58], [39, 1, 58]]); }
    // casas
    for (const [x, z] of [[-10, 57], [10, 57], [-10, 34], [13, 33], [-28, -30], [48, -22], [-30, 58], [30, -34]]) { if (o.pega(x, 1, z) > 0) continue;
      o.caixa(x - 1, 1, z - 1, x + 1, 1, z + 1, 'laje_pedra'); o.poe(x, 1, z, 'terra'); K.arvore(o, x, 2, z, 4, 2.6, 'folha_dourada', 'betula', rng); }
    const C = (x, z, rot, w, d, n, E, tipos, npc, m = {}) => {
      K.casa(o, E, { x, z, rot, w, d, n, tipos, npc, rng, reino: RE, cham: m.cham ?? (rng() < .5 ? 1 : -1), av: n > 1 && rng() < .5 ? 1 : 0,
      eixo: m.eixo || 'z', ...m }); o.em(x, 0, z, rot, () => cano(o, [[-w + 1, 1, -1], [-w + 1, n * 4 - 1, -1]].map(p => [p[0] + (rng() < 0 ? 1 : 0), p[1],
      p[2]]))); };
    C(-52, 33, 0, 4, 8, 3, TJ, ['sala', 'quarto', 'quarto'], ['aldeao']); C(-68, 33, 0, 4, 8, 2, TE, ['loja', 'quarto'], ['mercador'], { loja: 'geral' });
      C(-77, 33, 0, 3, 7, 2, TF, ['sala', 'quarto'], []); C(-52, 58, 2, 4, 8, 2, TF, ['cozinha', 'quarto'], []);
      C(-64, 47, 1, 3, 7, 3, TJ, ['sala', 'quarto', 'biblioteca'], ['sabio']); C(-50, 66, 0, 4, 7, 2, TE, ['sala', 'quarto'], ['crianca']);
    C(-20, 58, 2, 5, 10, 3, TJ, ['taverna', 'dormitorio', 'dormitorio'], ['estalajadeiro', 'marinheiro'], { loja: 'estalagem', bau: 'comum' });
      C(-20, 34, 0, 5, 9, 2, TF, ['biblioteca', 'quarto'], ['guilda'], { loja: 'guilda' }); C(-22, 66, 0, 5, 9, 2, TE, ['sala', 'quarto'], ['aldeao']);
      C(20, 66, 0, 5, 9, 3, TJ, ['sala', 'quarto', 'quarto'], []); C(32, 66, 0, 4, 9, 2, TF, ['ferraria', 'quarto'], ['ferreiro'], { loja: 'armas' });
      C(44, 66, 0, 4, 9, 3, TE, ['sala', 'quarto', 'quarto'], []);
    C(50, 47, 1, 4, 8, 2, TJ, ['sala', 'quarto'], ['aldeao']); C(66, 34, 0, 4, 8, 3, TF, ['cozinha', 'quarto', 'quarto'], ['crianca']);
      C(62, 47, 3, 3, 7, 2, TJ, ['deposito', 'quarto'], [], { bau: 'comum' });
    C(-66, -29, 2, 4, 9, 3, TJ, ['sala', 'quarto', 'biblioteca'], ['nobre']); C(-48, -29, 2, 4, 9, 2, TE, ['alquimia', 'quarto'], ['curandeiro']);
      C(-76, -29, 2, 3, 8, 2, TF, ['sala', 'quarto'], []); C(-62, -48, 1, 4, 8, 2, TJ, ['sala', 'quarto'], ['aldeao']);
      C(-50, -46, 3, 3, 7, 2, TF, ['sala', 'quarto'], []); C(66, -29, 2, 4, 9, 3, TE, ['sala', 'quarto', 'quarto'], ['aldeao']);
      C(76, -28, 2, 3, 7, 2, TJ, ['deposito', 'quarto'], []); C(64, -46, 3, 4, 8, 2, TF, ['sala', 'quarto'], ['crianca']);
      C(14, -66, 2, 5, 9, 2, TJ, ['biblioteca', 'biblioteca'], ['sabio', 'nobre'], { bau: 'raro' });
      C(-14, -66, 2, 5, 9, 2, TF, ['deposito', 'dormitorio'], []);
    // canos sobre as ruas, rondas
    cano(o, [[-46, 9, 33], [-46, 9, -20]].map(p => [p[0], p[1], p[2]])); for (const z of [30, -22]) o.caixa(-46, 1, z, -46, 8, z, 'latao_rebite');
      cano(o, [[18, 10, -36], [18, 10, -14], [18, 10, 24]]); for (const z of [-36, -20, 27]) o.caixa(18, 1, z, 18, 9, z, 'latao_rebite');
    K.soldado(o, 3, 1, 70, RE, [[0, 0], [0, -40]]); K.soldado(o, -40, 1, 29, RE, [[0, 0], [-30, 0]]); K.soldado(o, 30, 1, -24, RE, [[0, 0], [30, 0]]);
      K.soldado(o, -4, 1, -34, RE); K.soldado(o, 4, 1, -34, RE); K.npc(o, 'crianca', 2, 1, 57, RE); K.npc(o, 'nobre', -5, 1, 52, RE);
      K.npc(o, 'aldeao', 4, 1, -20, RE); o.marca('veiculo', 11, 1, 76, { quem: 'moto_vapor' }); K.bau(o, 0, FUNDO + 1, NORTE(0) + 9, 'comum');
  } };

  // ================= MÁQUINAS QUE SE MEXEM (só na página) =================
  // Marcas usadas: 'gira' { quem: engrenagem|helice|moinho, raio, eixo: 'x'|'z', vel, dentes } e 'elevador' { tipo: vapor|luz, altura, paradas, raio }
  if (typeof document === 'undefined') return;
  const rodaDentada = () => { const m = new Malha(), n = 12, P = []; for (let i = 0; i < n * 4;
    i++) { const g = (i + .5) / (n * 4) * 6.28319, R = (i & 3) < 2 ? 1.12 : .94; P.push([Math.cos(g) * R, Math.sin(g) * R]); }
    m.cor(0xe0a848, { mat: 'metal' });
    // aro com dentes, raios e cubo, em volta do eixo z
    const aro = (r0, r1, e, cor) => { m.cor(cor, { mat: 'metal' }); const N = 40;
      for (let i = 0; i < N; i++) { const a = i / N * 6.28319, b = (i + 1) / N * 6.28319, q = (r, g, z) => [Math.cos(g) * r, Math.sin(g) * r, z];
      m.remendo([q(r0, a, e), q(r1, a, e), q(r1, b, e), q(r0, b, e)], [0, 1, 2, 0, 2, 3], { duro: 1 });
      m.remendo([q(r0, a, -e), q(r0, b, -e), q(r1, b, -e), q(r1, a, -e)], [0, 1, 2, 0, 2, 3], { duro: 1 });
      m.remendo([q(r1, a, -e), q(r1, b, -e), q(r1, b, e), q(r1, a, e)], [0, 1, 2, 0, 2, 3], { duro: 1 });
      m.remendo([q(r0, a, -e), q(r0, a, e), q(r0, b, e), q(r0, b, -e)], [0, 1, 2, 0, 2, 3], { duro: 1 }); } };
    aro(.72, .98, .09, 0xd89a3c); aro(.62, .74, .12, 0xb8702e); aro(.0, .24, .16, 0x8a92a8); aro(.24, .32, .12, 0xe8b850); m.cor(0xe0a848, { mat: 'metal' });
      for (let i = 0; i < n; i++) m.em({ r: [0, 0, i / n * 6.28319] }, () => m.caixa(0, 1.03, 0, .2, .2, .17, .02, { afina: [.7, 1] }));
      m.cor(0xc88838, { mat: 'metal' }); for (let i = 0; i < 6; i++) m.em({ r: [0, 0, i / 6 * 6.28319] }, () => m.caixa(0, .46, 0, .12, .4, .1, .02));
      return m; };
  const helice = () => { const m = new Malha(); m.cor(0xe0a848, { mat: 'metal' });
    m.em({ r: [Math.PI / 2, 0, 0] }, () => m.cone(0, -.14, 0, .15, .05, .34, 12));
    for (let i = 0; i < 4; i++) m.em({ r: [0, 0, i * Math.PI / 2] }, () => { m.cor(0x8a5a34);
    m.em({ p: [0, .55, 0], r: [0, .5, 0] }, () => m.caixa(0, 0, 0, .2, .9, .035, .015)); m.cor(0xe8b850, { mat: 'metal' });
    m.em({ p: [0, .97, 0], r: [0, .5, 0] }, () => m.caixa(0, 0, 0, .21, .08, .045, .01)); }); return m; };
  const moinho = () => { const m = new Malha(); m.cor(0x9a7a58); m.em({ r: [Math.PI / 2, 0, 0] }, () => m.cone(0, -.03, 0, .06, .04, .09, 12));
    for (let i = 0; i < 4; i++) m.em({ r: [0, 0, i * Math.PI / 2] }, () => { m.cor(0x9a7a58); m.caixa(0, .5, 0, .022, 1, .022, .005);
    for (let k = 0; k < 7; k++) m.caixa(.09, .22 + k * .125, .004, .19, .012, .012, 0); m.caixa(.18, .6, .004, .012, .78, .012, 0); m.cor(0xf6f0e2);
    m.pano(4, 6, (u, v) => [.015 + u * .165, .22 + v * .76, .02 + Math.sin(u * 3.14) * .022]); m.cor(0x5aa8e0);
    m.pano(3, 1, (u, v) => [.015 + u * .165, .9 + v * .08, .024 + Math.sin(u * 3.14) * .022]); }); return m; };
  const plataforma = () => { const m = new Malha(); m.cor(0xd89a3c, { mat: 'metal' }); m.caixa(0, -.08, 0, 2.7, .16, 2.7, .03);
    m.cor(0x8a92a8, { mat: 'metal' }); m.caixa(0, .01, 0, 2.3, .04, 2.3, .01); m.cor(0xe8b850, { mat: 'metal' });
    for (const s of [-1, 1]) { m.caixa(s * 1.28, .5, 0, .06, .06, 2.6, .02); for (const z of [-1.25, 0, 1.25]) m.caixa(s * 1.28, .22, z, .06, .56, .06, .01);
    } m.cor(0x8ff0ff, { emis: 1, mat: 'energia' }); m.caixa(0, -.2, 0, .9, .08, .9, .03); return m; };
  Object.assign(Reg.modelo, { maq_engrenagem: rodaDentada, maq_helice: helice, maq_moinho: moinho, maq_plataforma: plataforma });
  const MOD = { engrenagem: 'maq_engrenagem', helice: 'maq_helice', moinho: 'maq_moinho' }, poses = {};
  const pose = (R, k) => { const m = R.malha(k); if (!m) return null; const p = poses[k]; return p && p.m === m ? p : poses[k] = new Pose(m); };
  const elev = new Map();                                                  // id da marca → { y (altura da plataforma), v, alvo }
  Reg.sistema.push({ nome: 'maquinas', ordem: 42,
    novo() { elev.clear(); this.perto = []; }, entraDim() { elev.clear(); this.perto = []; },
    devagar(G) { const P = G.player, W = G.world; this.perto = W.marcasPerto(P.x, P.z, 190, 'gira'); this.elevs = W.marcasPerto(P.x, P.z, 60, 'elevador'); },
    atualiza(G, dt) {
      const P = G.player; for (const m of this.elevs || []) { let e = elev.get(m.id); if (!e) elev.set(m.id, e = { y: 0, v: 0, alvo: 0, espera: 0 });
        const dx = P.x - m.x, dz = P.z - m.z, dentro = Math.abs(dx) < m.raio && Math.abs(dz) < m.raio && P.y > m.y - .5 && P.y < m.y + m.altura + 3,
        K_ = G.keys || {};
        if (m.tipo === 'luz') { if (dentro && !P.fly && G.state === 'jogo') { const desce = K_.KeyC, alto = P.y - m.y > m.altura - .2;
          P.vy = desce ? -9 : alto ? Math.min(P.vy, 1.2) : Math.min(13, Math.max(P.vy, 0) + dt * 40); P.fall = 0;
          if (!desce && alto && P.y - m.y < m.altura + .4) P.vy = .45; e.dentro = 1; } else e.dentro = 0; continue; }
        // elevador a vapor: chama quando alguém entra; sobe de parada em parada (C desce)
        const L = m.paradas, ped = dentro && Math.abs(P.y - m.y - e.y) < 1.3; if (Math.abs(e.y - e.alvo) < .02) { e.y = e.alvo; e.v = 0;
          const i = L.indexOf(e.alvo); if (ped) { e.espera += dt; if (e.espera > 1.1) { e.espera = 0;
          e.dir = K_.KeyC ? -1 : i === L.length - 1 ? -1 : i === 0 ? 1 : e.dir || 1; e.alvo = L[clamp(i + e.dir, 0, L.length - 1)];
          if (G.snd && G.snd.play) try { G.snd.play('vapor', { x: m.x, y: m.y + e.y, z: m.z }); } catch (q) {} } } else { e.espera = 0;
          if (Math.hypot(dx, dz) < 5 && Math.abs(dx) < 4.5) { let b = e.alvo, bd = 1e9; for (const p of L) { const d = Math.abs(P.y - m.y - p);
          if (d < bd) { bd = d; b = p; } } if (bd < 3) e.alvo = b; } } }
        else { const s = Math.sign(e.alvo - e.y), v = Math.min(5, Math.abs(e.alvo - e.y) * 2.4 + .4); e.v = s * v; e.y += e.v * dt;
          if ((e.y - e.alvo) * s > 0) e.y = e.alvo; if (ped && !P.fly && P.vy < 2) { P.y = m.y + e.y; P.vy = 0; P.fall = 0; P.was = P.ground = true; } }
        if (dentro && !P.fly && P.y < m.y + e.y && P.y > m.y + e.y - .9) { P.y = m.y + e.y; if (P.vy < 0) P.vy = 0; P.ground = P.was = true; } }
    },
    desenha(G, R, cam) {
      for (const m of this.perto || []) { const k = MOD[m.quem]; if (!k) continue;
        const x = m.x - cam[0], y = m.y + .5 - cam[1], z = m.z - cam[2], d = Math.hypot(x, y, z);
        if (d > 180 || (d > 30 && G.camDir && (x * G.camDir[0] + y * G.camDir[1] + z * G.camDir[2]) < d * .1)) continue; const p = pose(R, k);
        if (!p) continue; const yaw = m.yaw ?? (m.eixo === 'x' ? Math.PI / 2 : 0) + (m.rot & 1 ? Math.PI / 2 : 0);
        p.zera().monta(x, y, z, yaw, m.raio, 0, G.t * (m.vel || 1) + (m.fase || 0)); const L = G.world.light(m.x, m.y + .5, m.z);
        R.desenha(p.m, p.mats, { luz: [L[0], L[1], L[2], Math.max(L[3], .85)], traco: 0, sombra: d < 90 }); }
      for (const m of this.elevs || []) { const x = m.x - cam[0], z = m.z - cam[2];
        if (m.tipo !== 'luz') { const e = elev.get(m.id), p = e && pose(R, 'maq_plataforma'); if (!p) continue; p.zera().monta(x, m.y + e.y - cam[1], z);
        R.desenha(p.m, p.mats, { luz: G.world.light(m.x, m.y + e.y + 1, m.z).slice(), traco: 0 }); } }
    },
  });
})();
