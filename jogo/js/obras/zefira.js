// Isekai Sandbox — Zéfira, a cidade nas nuvens: arquipélago suspenso com porto celeste, moinhos gigantes, farol e o anfiteatro das baleias.
// A obra é aérea (y fixo): tudo aqui, das ilhas às nuvens, nasce deste arquivo. Sobe-se pela Coluna da Ascensão, que vem do chão.
'use strict';
(() => {
  const K = Reg.cidade, RE = 'zefira', FLOR = ['flor_azul', 'flor_branca', 'lavanda', 'flor_amarela', 'flor_vermelha'];
  const ZE = { base: 'pedra_ceu', rodape: 'marmore', parede: 'tijolo_branco', parede2: 'tijolo_branco', quina: 'marmore_polido', viga: 'tabua_clara',
    piso: 'tabua_clara', empena: 'tijolo_branco', telha: 'azul', janela: 'janela', luzPorta: 'tocha', flor: FLOR, movel: 'tabua_clara', chamine: 'marmore' };
  const ZR = { ...ZE, parede: 'reboco', parede2: 'enxaimel', empena: 'reboco', telha: 'cobre' }, ZB = { ...ZE, parede2: 'reboco', viga: 'friso_dourado' };
  // ilhas: centro, altura do chão, raio, profundidade da raiz
  const IL = { praca: [0, 6, 0, 35, 30], teatro: [0, -64, -4, 23, 22], porto: [61, 6, -2, 20, 20], moinhoA: [-60, -10, 4, 19, 24], moinhoB: [-54, 38, 2, 16,
    17], moinhoC: [-34, -54, 12, 12, 15], farol: [44, 56, 5, 14, 20], jardim: [42, -46, 7, 18, 21], chegada: [0, 72, -5, 13, 15] };
  const pe = k => IL[k][2] + 1;

  // Ilha flutuante: topo plano de relva celeste, borda recortada, raiz de rocha em pontas com cristais e trepadeiras
  function ilha(o, k, rng) {
    const [cx, cz, y, R, P] = IL[k], s = strSeed(k),
      rec = g => 1 + .07 * Math.sin(g * 3 + s % 7) + .05 * Math.sin(g * 5 + s % 5) + .03 * Math.sin(g * 9 + s % 3), pontas = [];
      for (let i = 0; i < 5 + R / 5; i++) { const g = rng() * 6.283, d = R * Math.sqrt(rng()) * .72;
      pontas.push([Math.cos(g) * d, Math.sin(g) * d, 3 + rng() * 4, P * (.25 + rng() * .4)]); }
    // abre o céu em cima: os pilares do bioma podem passar por aqui
    for (let h = 1; h < 24; h++) K.disco(o, cx, y + h, cz, R + 5 - h * .15, 0);
    const Q = Math.ceil(R * 1.16); for (let z = -Q; z <= Q; z++) for (let x = -Q; x <= Q;
      x++) { const g = Math.atan2(z, x), d = Math.hypot(x, z) / (R * rec(g)); if (d > 1) continue;
      let f = P * (1 - d ** 1.7) * .72 + 2 + (hash3(cx + x >> 1, 3, cz + z >> 1, 6) & 3) * .6;
      for (const [a, b, r, h] of pontas) { const q = Math.hypot(x - a, z - b) / r; if (q < 1) f += h * (1 - q) ** 1.3 * (1 - d * .6); } f = Math.round(f);
      for (let i = 0; i <= f; i++) { const h = hash3(cx + x, i, cz + z, 8) & 63, b = i === 0 ? 'capim_ceu' : i > f - 2 &&
        h < 3 ? 'cristal_azul' : (i + ((x + z) >> 3)) % 9 === 4 ? 'marmore' : 'pedra_ceu'; o.poe(cx + x, y - i, cz + z, b); }
      // trepadeiras penduradas na borda
      if (d > .93 && rng() < .34) { const n = 2 + rng() * 6 | 0, v = rng() < .22 ? 'folha_cerejeira' : 'folha', a = Math.round(cx + x + Math.cos(g)),
        b = Math.round(cz + z + Math.sin(g)); for (let i = 0; i < n; i++) if (o.pega(a, y - i, b) <= 0) o.poe(a, y - i, b, v); } }
  }
  const dentro = (k, x, z, m = 0) => { const [cx, cz, , R] = IL[k]; return Math.hypot(x - cx, z - cz) < R - m; };

  // Nuvem firme: elipsoides achatados que se encostam
  function nuvem(o, x, y, z, r, rng) { const n = 3 + (rng() * 3 | 0);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rng(), d = i ? r * .7 : 0, q = r * (i ? .5 + rng() * .25 : .8);
    K.esfera(o, Math.round(x + Math.cos(a) * d), y + (i & 1), Math.round(z + Math.sin(a) * d), q,
    (a1, b, c, e) => o.pega(Math.round(x + Math.cos(a) * d) + a1, y + (i & 1) + b, Math.round(z + Math.sin(a) * d) + c) > 0 ? null : b < -q * .3 ? null :
    'nuvem', q * .5); } }

  // Ponte suspensa entre dois pontos (alturas do pé); tábuas e meias-lajes para subir andando
  function ponte(o, a, b, c = {}) {
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, W = c.larg || 1.4, sag = c.arco ? -c.arco : Math.min(2.4,
      L * .07, Math.max(0, (.46 - Math.abs(b[1] - a[1]) / L) * L / 4)), corda = c.corda || 'cerca', piso = c.piso || 'tabua', meia = c.meia || 'laje_madeira';
    for (let z = Math.floor(Math.min(a[2], b[2]) - 7); z <= Math.max(a[2], b[2]) + 7; z++) for (let x = Math.floor(Math.min(a[0], b[0]) - 7);
      x <= Math.max(a[0], b[0]) + 7; x++) { const t = ((x - a[0]) * ux + (z - a[2]) * uz) / L, d = Math.abs((x - a[0]) * -uz + (z - a[2]) * ux);
      if (t > 0 && t < 1 && d < 6.5) for (let y = Math.min(a[1], b[1]) - 3, e = y + 28; y < e; y++) if (o.pega(x, y, z) < 0) o.poe(x, y, z, 0);
      // cabeceira: emenda com a borda da ilha
      if (t < -7 / L || t > 1 + 7 / L || d > W + .85) continue; if (t < -.5 / L || t > 1 + .5 / L) { const y = (t < 0 ? a : b)[1] - 1;
        if (d <= W && o.pega(x, y, z) <= 0) o.poe(x, y, z, piso); continue; }
      const k = clamp(t, 0, 1), H = a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), h = Math.round(H * 2) / 2, y = Math.floor(h), m = h > y;
      if (d <= W) { o.poe(x, m ? y : y - 1, z, m ? meia : piso); if (m && c.arco) o.poe(x, y - 1, z, piso); o.limpa(x, m ? y + 1 : y, z, x, y + 3, z);
        } else { const q = Math.round(t * L); o.poe(x, y, z, corda); if (q % 7 === 0) { o.poe(x, y - 1, z, c.arco ? piso : 'tabua_escura');
        if (q % 14 === 0) { o.poe(x, y + 1, z, corda); o.poe(x, y + 2, z, 'lampiao'); } } else if (c.arco) o.poe(x, y - 1, z, piso); }
      if (c.arco && d <= W + .85) { const f = Math.round(1.5 + 7 * (2 * k - 1) ** 2); for (let i = 2; i <= f;
        i++) if (d > W - .4 || i >= f - 1) o.poe(x, y - i, z, i >= f - 1 ? 'marmore_polido' : piso); } }
    for (const [p, s] of [[a, -1], [b, 1]]) for (const e of [-1, 1]) {
      const X = Math.round(p[0] + ux * s * .4 - uz * e * (W + .7)), Z = Math.round(p[2] + uz * s * .4 + ux * e * (W + .7));
      o.caixa(X, p[1] - 1, Z, X, p[1] + 1, Z, c.arco ? 'marmore_polido' : 'carvalho'); o.poe(X, p[1] + 2, Z, 'lampiao'); }
  }

  // Cachoeira que cai no vazio: riacho até a borda e uma coluna que afina e some na névoa
  function cascata(o, pts, y, larg, queda, rng) { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]];
    for (let z = Math.floor(Math.min(a[1], b[1]) - larg); z <= Math.max(a[1], b[1]) + larg; z++) for (let x = Math.floor(Math.min(a[0], b[0]) - larg);
    x <= Math.max(a[0], b[0]) + larg; x++) { const d = K.seg(x, z, a, b); if (d < larg * .55 && o.pega(x, y, z) > 0) { o.poe(x, y, z, 'agua');
    o.poe(x, y - 1, z, 'marmore'); o.limpa(x, y + 1, z, x, y + 2, z);
    } else if (d < larg * .55 + 1 && o.pega(x, y, z) === ID.capim_ceu && rng() < .5) o.poe(x, y, z, 'marmore'); } }
    const p = pts[pts.length - 1], q = pts[pts.length - 2], l = Math.hypot(p[0] - q[0], p[1] - q[1]), ux = (p[0] - q[0]) / l, uz = (p[1] - q[1]) / l;
      let X = p[0], Z = p[1]; for (let i = 0; i < 9 && o.pega(Math.round(X), y, Math.round(Z)) > 0; i++) { for (let e = -larg / 2; e <= larg / 2;
      e++) { const a = Math.round(X - uz * e), b = Math.round(Z + ux * e); if (o.pega(a, y, b) > 0) { o.poe(a, y, b, 'agua');
      o.limpa(a, y + 1, b, a, y + 2, b); } } X += ux * .7; Z += uz * .7; }
    for (let e = -Math.floor(larg / 2); e <= larg / 2;
      e++) { const a = Math.round(X - uz * e), b = Math.round(Z + ux * e), n = Math.round(queda * (1 - Math.abs(e) / (larg + 1) * .6) * (.85 + rng() * .3));
      for (let i = 0; i <= n; i++) o.poe(a, y - i, b, 'agua'); } nuvem(o, Math.round(X + ux * 2), y - queda + 3, Math.round(Z + uz * 2), 5, rng);
      o.marca('luz_fx', Math.round(X), y - 2, Math.round(Z), { tipo: 'fonte' });
      o.marca('luz_fx', Math.round(X), y - queda + 5, Math.round(Z), { tipo: 'vapor' }); }

  // Moinho: torre afunilada de alvenaria branca, chapéu azul e pás que giram (marca 'gira')
  function moinho(o, k, dx, dz, h, r, rng, face = 2) {
    const [cx, cz] = IL[k], x = cx + dx, z = cz + dz, y = pe(k);
      o.em(x, y, z, face, () => { for (let i = -1; i <= h; i++) { const R = r * (1 - .32 * i / h) + (i === h ? .9 : 0);
      K.disco(o, 0, i, 0, R, (a, b, c, d) => d > R - 1.3 ? (i < 2 ? 'marmore' : i === h || i === h - 5 ? 'friso_dourado' : (i % 7 === 5) ? 'tabua_clara' :
      'tijolo_branco') : i === -1 || i === 8 || i === h - 6 ? 'tabua_clara' : 0); }
      const T = Math.round(r * 1.5); for (let i = 0; i <= T; i++) { const R = (r * .68 + 1.4) * (1 - i / T) ** .8 + .2;
        K.disco(o, 0, h + 1 + i, 0, R, i ? 'telha_azul' : 'tabua_escura', i < T - 2 ? Math.max(0, R - 1.7) : 0); }
        o.caixa(0, h + T + 1, 0, 0, h + T + 4, 0, 'friso_dourado');
      // eixo das pás, porta, janelas
      const re = Math.round(r * .72), R = Math.round(h * .6); o.caixa(0, h - 2, 0, 0, h - 2, -re - 2, 'tabua_escura');
        o.poe(0, h - 2, -re - 2, 'latao_rebite'); o.marca('gira', 0, h - 2, -re - 3, { quem: 'moinho', raio: R, eixo: 'z', vel: 9 / R, fase: rng() * 6 });
        o.limpa(0, 0, -r - 1, 0, 1, -r + 2); for (const s of [-1, 1]) o.poe(s, 2, -Math.round(r) - 1, 'tocha');
        K.arco(o, 0, 0, -Math.round(r), -Math.round(r), 0, 1, 0, 'marmore_polido');
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1]]) for (const q of [4, 11, h - 4]) { const Q = Math.round(r * (1 - .32 * q / h) - .4);
        o.poe(a * Q, q, c * Q, 'janela'); o.poe(a * Q, q + 1, c * Q, 'janela'); }
      // por dentro: mó, sacos e escada até o mecanismo
      K.caracol(o, 0, 0, 0, h - 5, 2, 'madeira', 'tabua', 'carvalho', 2); K.disco(o, 0, 0, 0, 1.5, 'pedra_lisa'); o.poe(-3, 0, 3, 'feno');
        o.poe(3, 0, 3, 'barril'); o.poe(3, 0, -3, 'caixote'); if (r > 5.5) { o.poe(-4, 0, 1, 'feno'); o.poe(4, 0, 0, 'lampiao'); } o.poe(3, 9, 3, 'caixote');
        o.poe(-3, 9, 3, 'lampiao'); o.poe(1, h - 3, 1, 'lanterna_papel'); });
    return [x, z];
  }

  // Barco voador: casco, velas cheias, asas laterais de pano e motores de éter. Proa em +x
  function barco(o, x, y, z, rot, c) {
    const { hl, hw, m = 2, v = 'pano_azul', cas = 'tabua_escura' } = c; o.em(x, y, z, rot, () => {
      for (let i = -hl; i <= hl; i++) { const k = i / hl, w = hw * (k > 0 ? 1 - k ** 2.4 : 1 - (-k) ** 5 * .4),
        sobe = Math.round((k > .5 ? (k - .5) * 5 : k < -.6 ? (-k - .6) * 5 : 0)); for (let j = -4; j <= 1;
        j++) { const W = Math.round(Math.max(0, w - (j < 0 ? (-j) ** 1.5 * .42 : 0))), J = j + sobe; if (j < -3 && Math.abs(k) > .7) continue;
        for (let a = -W; a <= W; a++) { const b = Math.abs(a) === W; if (j === 1) { if (b && (i & 1 || W < 2)) o.poe(i, J, a, 'cerca');
        else if (b) o.poe(i, J, a, 'tabua'); continue; }
        o.poe(i, J, a, j === 0 ? (b ? 'friso_dourado' : 'tabua') : b || j === -4 || Math.abs(i) === hl ? (j === -1 ? v : cas) : j === -3 ? 'tabua' : null); }
        } if (i === hl) o.linha(i + 1, sobe, 0, i + 5, sobe + 3, 0, 'friso_dourado'); }
      const mastros = m === 1 ? [0] : m === 2 ? [-Math.round(hl * .35), Math.round(hl * .4)] : [-Math.round(hl * .55), 0, Math.round(hl * .55)];
        mastros.forEach((X, q) => { const H = Math.round(hl * (q === (m >> 1) ? 1.25 : 1)) + 4; o.caixa(X, 1, 0, X, H, 0, 'carvalho');
        o.poe(X, H + 1, 0, 'friso_dourado'); for (let l = 0; l < 2;
        l++) { const y0 = 4 + l * Math.round((H - 4) * .5), y1 = y0 + Math.round((H - 4) * .5) - 2, w = Math.round(hw * (1.6 - l * .45));
        for (let j = y0; j <= y1; j++) { const t = (j - y0) / (y1 - y0), bojo = Math.round(Math.sin(t * Math.PI) * 1.7); for (let a = -w; a <= w;
        a++) o.poe(X + 1 + (Math.abs(a) < w ? bojo : Math.max(0, bojo - 1)), j, a, j === y0 || j === y1 ? 'friso_dourado' : Math.abs(a) < 2 &&
        l === 0 ? v : (l && j === y1 - 1) ? v : 'pano_branco'); } for (let a = -w - 1; a <= w + 1; a++) o.poe(X, y1 + 1, a, 'tabua_escura'); } });
      for (const s of [-1, 1]) { const n = Math.round(hl * .7); for (let q = 0; q < n; q++) { const L = Math.round(hl * .55 * (1 - q / n));
        for (let i = -L - 1; i <= 1; i++) o.poe(i - Math.round(q * .35), -1 + Math.round(q * .3), s * (hw + 1 + q),
        q % 3 === 0 || i === 1 ? 'friso_dourado' : q % 3 === 1 ? 'pano_branco' : v); } }
        for (const s of [-1, 1]) { o.caixa(-hl + 1, -2, s * hw, -hl + 3, -2, s * hw, 'motor_eter'); } o.poe(0, -5, 0, 'motor_eter');
        o.poe(-1, -5, 0, 'latao'); o.poe(1, -5, 0, 'latao'); o.poe(-hl + 2, 1, 0, 'engrenagem'); o.poe(-hl + 2, 2, 0, 'manometro');
        o.poe(hl - 4, 1, 1, 'caixote'); o.poe(hl - 4, 1, -1, 'barril'); o.poe(2, 1, hw - 2, 'lampiao'); if (c.bau) K.bau(o, 2, 1, -hw + 2, c.bau);
        if (c.cama) K.cama(o, -hl + 4, 1, 1); });
  }

  // Casa do Vento: a capitania sobre arcos, atravessada pelo eixo da cidade
  function capitania(o, rng) {
    o.em(0, 0, -11, 2, () => {                                              // frente para o sul (praça); o fundo cresce em z local
      const W = 14, D = 13; o.oca(-W, 0, 0, W, 7, D, (x, y, z) => y === 7 ? 'friso_dourado' : y === 6 ? 'marmore_polido' : y < 2 ? 'marmore' :
        (Math.abs(x) % 5 === 4 && (z === 0 || z === D)) || (z % 4 === 0) ? 'marmore_polido' : 'tijolo_branco',
        (x, y, z) => Math.abs(x) < 4 ? ((x + z) & 1 ? 'marmore_polido' : 'azulejo_safira') : 'tabua_clara', 'tabua_clara');
      for (const s of [-4, 4]) for (let z = 1; z < D; z++) for (let y = 1; y < 7; y++) o.poe(s, y, z, z % 4 === 0 ? 'coluna' : 'tijolo_branco');
        K.arco(o, 0, 1, 0, 0, 2, 3, 0, 'friso_dourado'); K.arco(o, 0, 1, D, D, 2, 3, 0, 'friso_dourado');
        for (const s of [-1, 1]) { o.limpa(s * 4, 1, 6, s * 4, 2, 6); for (const x of [7, 11]) for (const z of [0, D]) for (const y of [3, 4]) {
        o.poe(s * x, y, z, 'janela'); } for (const z of [3, 9]) { o.poe(s * W, 3, z, 'janela'); o.poe(s * W, 4, z, 'janela'); } }
        for (const z of [3, 10]) o.poe(0, 6, z, 'lanterna_papel');
      // andar de cima, com varanda sobre a praça
      o.caixa(-9, 7, -4, 9, 7, 0, (x, y, z) => z === -4 || Math.abs(x) === 9 ? 'friso_dourado' : 'marmore_polido'); for (let x = -9; x <= 9;
        x++) for (let z = -4; z < 0; z++) if (z === -4 || Math.abs(x) === 9) o.poe(x, 8, z, x % 3 ? 'cerca' : 'marmore_polido');
        for (const s of [-1, 1]) for (const x of [3, 8]) { o.caixa(s * x, 1, -4, s * x, 6, -4, 'coluna'); o.poe(s * x, 9, -4, x === 8 ? 'lampiao' : 0); }
      o.oca(-W, 8, 0, W, 15, D, (x, y, z) => y === 15 ? 'friso_dourado' : z === 0 && y > 8 && y < 14 && Math.abs(x) < 10 ? (x % 3 === 0 ? 'marmore_polido' :
        'vidro') : z === D && y > 9 && y < 14 && x % 4 && Math.abs(x) < 11 ? 'janela' : (x + z) % 5 === 0 ? 'marmore_polido' : 'tijolo_branco', undefined,
        'tabua_clara'); o.limpa(-1, 8, 0, 1, 10, 0); o.poe(-2, 11, -1, 'estandarte_nivea'); o.poe(2, 11, -1, 'estandarte_nivea');
      // teto como um casco virado, com quilha dourada
      for (let x = -W - 1; x <= W + 1; x++) { const k = Math.abs(x) / (W + 1), h = 8 * Math.sqrt(1 - k ** 2.6) + 2, w = (D / 2 + 2) * (1 - k ** 5 * .5);
        for (let q = 0; q <= h; q++) { const a = w * Math.sqrt(Math.max(0, 1 - (q / h) ** 2)), b = w * Math.sqrt(Math.max(0, 1 - ((q + 1) / h) ** 2));
        for (const s of [-1, 1]) for (let e = Math.floor(b); e <= Math.round(a);
        e++) o.poe(x, 16 + q, Math.round(D / 2 + s * e), x % 6 === 0 ? 'friso_dourado' : 'telha_azul');
        if (Math.abs(x) === W + 1) for (let e = -Math.round(a); e <= a; e++) o.poe(x, 16 + q, Math.round(D / 2 + e), 'tabua_clara'); }
        o.poe(x, 17 + Math.floor(h), Math.round(D / 2), 'friso_dourado'); }
      o.linha(W + 2, 22, 6, W + 6, 26, 6, 'friso_dourado'); o.linha(-W - 2, 22, 6, -W - 6, 26, 6, 'friso_dourado');
      // torres com cata-vento
      for (const s of [-1, 1]) { const X = s * (W + 3); for (let y = 0; y <= 24;
        y++) K.disco(o, X, y, 6, y > 21 ? 4 : 3.3, (a, b, c, d) => d > (y > 21 ? 2.8 : 2) ? (y % 8 === 7 || y === 22 ? 'friso_dourado' : y < 2 ? 'marmore' :
        'tijolo_branco') : y === 0 || y === 22 ? 'tabua_clara' : 0); for (let i = 0; i <= 9;
        i++) K.disco(o, X, 25 + i, 6, 4.4 * (1 - i / 9) + .2, 'telha_azul', i < 7 ? Math.max(0, 4.4 * (1 - i / 9) - 1.4) : 0);
        o.caixa(X, 34, 6, X, 38, 6, 'friso_dourado'); o.marca('gira', X, 38, 6, { quem: 'helice', raio: 2, eixo: 'z', vel: 3 });
        for (const y of [4, 12, 18]) o.poe(X, y, 3, 'janela'); }
      // salas: arquivo a oeste, guarda e escada a leste, sala do mapa em cima
      K.mobilia(o, 'biblioteca', -13, 1, -5, 12, 1, rng, ZE); o.limpa(-5, 1, 5, -5, 2, 7); K.npc(o, 'sabio', -7, 1, 6, RE);
        K.caracol(o, 10, 9, 1, 8, 2, 'madeira', 'tabua_clara', 'coluna', 0); o.poe(6, 1, 2, 'tabua_clara'); o.poe(6, 2, 2, 'lampiao');
        o.poe(12, 1, 2, 'caixote'); o.poe(12, 1, 3, 'barril'); K.soldado(o, 6, 1, 4, RE);
      for (let x = -3; x <= 3; x++) for (let z = 5; z <= 7; z++) o.poe(x, 8, z, Math.abs(x) === 3 || z !== 6 ? 'tabua_escura' : 'pano_azul');
        o.poe(-2, 9, 6, 'lampiao'); o.poe(1, 9, 6, 'ponta_azul'); for (const x of [-2, 0, 2]) { o.poe(x, 8, 8, 'escada_madeira_2'); }
        K.npc(o, 'capita_alba', 0, 8, 3, RE, true); K.npc(o, 'marinheiro', -6, 8, 5, RE); o.caixa(-13, 8, 4, -13, 11, 9, 'estante'); K.cama(o, -12, 8, 12);
        o.poe(-11, 8, 12, 'tabua_clara'); o.poe(-11, 9, 12, 'lampiao'); K.bau(o, -9, 8, 12, 'raro'); K.fogo(o, 0, 8, 12);
        for (const x of [-7, 0, 7]) { o.poe(x, 14, 6, 'poste_luz'); } o.caixa(4, 8, 12, 6, 10, 12, 'estante'); o.poe(-6, 8, 1, 'latao_rebite');
        o.linha(-6, 9, 1, -6, 10, 0, 'latao'); o.caixa(-3, 8, 12, -1, 8, 12, 'tabua_clara'); });
  }

  function praca(o, ctx) {
    const { rng } = ctx, cz = 9; K.disco(o, 0, 0, cz, 12.5, (a, y, c, d) => {
      const g = Math.atan2(c, a), e = Math.abs(Math.sin(g * 4)), e2 = Math.abs(Math.sin(g * 4 + 1.5708));
      return d > 11.6 ? 'friso_dourado' : d > 10.4 ? 'marmore' : d < 5 ? 'azulejo_safira' : d < 10 && e * d < 1.1 + (10 - d) * .12 ? 'pano_azul' :
      e2 * d < .8 ? 'friso_dourado' : 'marmore_polido'; });
    // chafariz da baleia dourada
    K.disco(o, 0, 1, cz, 5, 'marmore_polido', 4); K.disco(o, 0, 1, cz, 3.95, 'agua');
      K.disco(o, 0, 0, cz, 4, (a, b, c, d) => d > 2.6 ? 'azulejo_safira' : 'luz_cristal'); o.caixa(0, 1, cz, 0, 5, cz, 'agua');
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { o.caixa(a, 1, cz + c, a, 3, cz + c, 'marmore_polido'); o.poe(a, 4, cz + c, 'laje_branca'); }
    for (let i = -11; i <= 8; i++) { const c = i < -2 ? (-2 - i) / 9 : 0, r = i > 3 ? 3.7 * Math.sqrt(Math.max(.05, 1 - ((i - 3) / 5.6) ** 2)) : i > -2 ?
      3.7 : 3.7 * (1 - c) ** .85 + .7, yy = 9 + c * c * 8; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4;
      a++) if (Math.hypot(a, b * 1.12) <= r) o.poe(i, yy + b, cz + a, b < (i > -2 ? -.5 : -1.5 - c) && c < .7 ? 'pano_branco' : i === 4 && b === 0 &&
      Math.abs(a) >= 3 ? 'luz_cristal' : i === 8 ? 'pano_azul' : b >= r - .9 && !a ? 'friso_dourado' : 'pano_azul'); }
    for (const s of [-1, 1]) { for (let q = 0; q < 6; q++) for (let e = 0; e < 3 - (q >> 2);
      e++) o.poe(2 - q - e, 8 - (q >> 1), cz + s * (4 + q), q === 5 ? 'friso_dourado' : 'pano_azul'); for (let q = 0; q < 6; q++) for (let e = 0;
      e < 3 - (q >> 1) + (q ? 0 : 1); e++) o.poe(-11 - (q >> 1) - e, 17 + (q >> 1), cz + s * q, q === 5 || e === 0 ? 'friso_dourado' : 'pano_azul'); }
      o.caixa(3, 13, cz, 3, 16, cz, 'agua'); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { o.poe(3 + a, 16, cz + c, 'agua');
      o.poe(3 + a * 2, 15, cz + c * 2, 'agua'); } o.marca('luz_fx', 3, 16, cz, { tipo: 'fonte' });
    // eixo, ruas e casas
    const laje = (x, z) => o.pega(x, 0, z) !== ID.capim_ceu ? null : (hash3(x, 2, z, 1) & 3) ? 'marmore' : 'marmore_polido';
      K.rua(o, [[0, -2], [0, -11]], 7, laje, 0); K.rua(o, [[0, 21], [0, 42]], 6, laje, 0); K.rua(o, [[12, 9], [34, 7]], 5, laje, 0);
      K.rua(o, [[-12, 9], [-22, 6], [-33, -1]], 5, laje, 0); K.rua(o, [[-12, 16], [-24, 22], [-31, 24]], 4, laje, 0);
      K.rua(o, [[12, 2], [20, -8], [24, -18]], 4, laje, 0);
    const C = (x, z, rot, w, d, n, E, tipos, npc, m = {}) => K.casa(o, E, { x, z, rot, w, d, n, tipos, npc, rng, reino: RE, av: n > 1 ? 1 : 0, cham: null,
      ...m });
    C(-15, 21, 1, 3, 7, 2, ZE, ['sala', 'quarto'], ['aldeao'], { cham: 1 }); C(-15, 30, 1, 3, 7, 2, ZR, ['loja', 'quarto'], ['mercador'], { loja: 'geral' });
      C(15, 17, 3, 4, 8, 2, ZB, ['taverna', 'dormitorio'], ['estalajadeiro', 'marinheiro'], { loja: 'estalagem' });
      C(14, 28, 3, 4, 8, 2, ZE, ['sala', 'quarto'], ['crianca'], { bau: 'comum' });
      C(-16, -1, 1, 3, 7, 2, ZB, ['alquimia', 'quarto'], ['alquimista'], { loja: 'alquimia' });
      C(22, 1, 3, 3, 7, 2, ZR, ['ferraria', 'quarto'], ['ferreiro'], { loja: 'armas' });
    for (const [x, z, r, a, b, m] of [[-8, 25, 1, 'pano_azul', 'pano_branco', ['caixote', 'vaso', 'lampiao']], [8, 25, 3, 'pano_dourado', 'pano_branco',
      ['feno', 'barril', 'vaso']], [-9, -4, 1, 'pano_roxo', 'pano_branco', ['pano_azul', 'caixote', 'vaso']], [9, -4, 3, 'pano_verde', 'pano_branco',
      ['barril', 'caixote', 'lampiao']]]) { K.barraca(o, x, 1, z, r, a, b, m); o.em(x, 1, z, r, () => { K.npc(o, 'mercador', 0, 0, 1, RE);
      if (x < 0) o.marca('loja', 0, 0, 1, { tipo: 'geral' }); }); }
    for (let i = 0; i < 8; i++) { const g = i * .785 + .39;
      K.poste(o, Math.round(Math.cos(g) * 11), 1, Math.round(cz + Math.sin(g) * 11), 'cerca', 'lampiao', 4); }
      for (const [x, z, d] of [[-7, 9, 1], [7, 9, 0]]) K.banco(o, x, 1, z, d, 3, 'branca'); K.viagem(o, 5, 1, 36, 'zefira', 'marmore_polido');
      o.poe(-5, 1, 36, 'quadro_missoes'); o.poe(-5, 2, 36, 'tabua_clara'); capitania(o, rng);
    K.npc(o, 'crianca', 6, 1, 14, RE); K.npc(o, 'crianca', -6, 1, 13, RE); K.npc(o, 'nobre', -3, 1, 19, RE); K.npc(o, 'aldeao', 4, 1, 0, RE);
      K.soldado(o, -3, 1, -8, RE); K.soldado(o, 3, 1, -8, RE); K.soldado(o, 2, 1, 24, RE, [[0, 0], [0, 14]]); K.soldado(o, 14, 1, 8, RE, [[0, 0], [16, 0]]);
  }

  function teatro(o, rng) {                                                 // arquibancada em leque aberta para o norte, palco na beira do vazio
    const [cx, cz, y, R] = IL.teatro; for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z + 8), D = Math.hypot(x, z);
      if (D > R - 1.5) continue; if (z > -8 && d > 7 && d < 25) {
      const n = Math.min(4, Math.floor((d - 7) / 3)), corr = Math.abs(x) < 2, meio = (d - 7) % 3 < 1.5;
      if (d < 22) { for (let q = 0; q < n; q++) o.poe(cx + x, y + 1 + q, cz + z, 'marmore');
      if (n >= 0) { if (corr) { const n1 = Math.min(4, Math.floor((Math.hypot(x, z + 7) - 7) / 3)); o.poe(cx + x, y + n, cz + z, 'marmore_polido');
      if (Math.min(4, Math.floor((Math.hypot(x, z + 9) - 7) / 3)) > n) o.poe(cx + x, y + n + 1, cz + z, 'escada_branca_2');
      } else { o.poe(cx + x, y + n, cz + z, meio ? 'marmore_polido' : 'azulejo_safira'); if (!meio && n < 4) o.poe(cx + x, y + n + 1, cz + z, 'laje_branca');
      } } } else o.poe(cx + x, y, cz + z, 'marmore');
      } else if (d <= 7) o.poe(cx + x, y, cz + z, d > 6 ? 'friso_dourado' : Math.abs(d - 3) < .6 ? 'luz_cristal' : 'marmore_polido'); }
    // rampa de volta ao nível da ponte, colunata e o sino das baleias
    for (let i = 0; i < 9; i++) { const g = Math.PI * (.06 + i / 8 * .88), x = Math.round(cx + Math.cos(g) * 20.5),
      z = Math.round(cz - 8 + Math.sin(g) * 20.5); if (Math.abs(x - cx) < 5 || Math.hypot(x - cx, z - cz) > R - 1) continue;
      o.caixa(x, y + 1, z, x, y + 11, z, 'coluna'); o.poe(x, y + 12, z, 'friso_dourado'); o.poe(x, y + 13, z, i & 1 ? 'luz_cristal' : 'lampiao'); }
    for (const s of [-1, 1]) { o.caixa(cx + s * 6, y + 1, cz - 17, cx + s * 6, y + 13, cz - 17, 'coluna'); for (let i = 0; i <= 6;
      i++) o.poe(cx + s * i, y + 14 + Math.round(3 * Math.sqrt(1 - (i / 6.4) ** 2)), cz - 17, 'friso_dourado');
      o.poe(cx + s * 6, y + 14, cz - 17, 'bloco_ouro'); K.fogo(o, cx + s * 9, y + 1, cz - 12); }
      o.caixa(cx, y + 13, cz - 17, cx, y + 16, cz - 17, 'corrente');
      for (let q = 0; q < 4; q++) K.disco(o, cx, y + 9 + q, cz - 17, q === 0 ? 2 : 1.4, q === 3 ? 'friso_dourado' : 'bloco_ouro', q < 3 ? .8 : 0);
      o.caixa(cx - 5, y, cz - 20, cx + 5, y, cz - 15, 'marmore_polido'); for (let x = -5; x <= 5;
      x++) if (Math.abs(x) > 2) o.poe(cx + x, y + 1, cz - 20, 'cerca');
    K.npc(o, 'monge', cx, y + 1, cz - 12, RE); K.npc(o, 'crianca', cx - 6, y + 2, cz + 2, RE); K.npc(o, 'nobre', cx + 5, y + 2, cz + 1, RE);
      K.npc(o, 'aldeao', cx + 9, y + 3, cz - 2, RE);
      for (const [x, yy, z] of [[0, 2, -104], [-60, 14, -96], [70, 22, -90], [0, -14, -130]]) o.marca('baleia', x, yy, z, { rota: 1 });
      K.bau(o, cx + 13, y + 1, cz - 11, 'raro', true); o.marca('segredo', cx, y + 1, cz - 18, { quem: 'sino_baleia' });
  }

  function porto(o, rng) {
    const [cx, cz, y, R] = IL.porto, p = y + 1; for (let z = -R; z <= R; z++) for (let x = -R; x <= R;
      x++) if (Math.hypot(x, z) < R - 3 && (x > -8 || Math.abs(z) < 3)) o.poe(cx + x, y, cz + z, (x + z) % 5 === 0 ? 'marmore_polido' : 'marmore');
    // três píeres para leste, com estacas, amarras e lampiões
    const pier = (z, n, larg) => { for (let x = cx + R - 6; x <= cx + R - 6 + n; x++) for (let a = -larg; a <= larg;
      a++) { o.poe(x, y, z + a, Math.abs(a) === larg ? 'tabua_escura' : (x & 1) ? 'tabua' : 'tabua_clara');
      if (Math.abs(a) === larg && x % 5 === 0) { o.caixa(x, y - 3, z + a, x, y + 1, z + a, 'carvalho'); if (x % 10 === 0) o.poe(x, y + 2, z + a, 'lampiao'); }
      } };
    pier(cz - 12, 18, 1); pier(cz + 2, 19, 2); pier(cz + 14, 15, 1);
    barco(o, 84, y + 1, cz - 5, 0, { hl: 11, hw: 3, m: 2, v: 'pano_azul', bau: 'raro', cama: 1 });
      barco(o, 82, y + 1, cz + 21, 0, { hl: 8, hw: 2.4, m: 1, v: 'pano_dourado' }); for (let a = -1; a <= 1; a++) { o.poe(80 + a, y + 1, cz, 'laje_madeira');
      o.poe(80 + a, y + 1, cz - 1, 'laje_madeira'); o.limpa(80 + a, y + 2, cz - 2, 80 + a, y + 3, cz - 2); for (let z = cz + 16; z < cz + 19;
      z++) o.poe(82 + a, y + 1, z, 'laje_madeira'); o.limpa(82 + a, y + 2, cz + 19, 82 + a, y + 3, cz + 19); }
    barco(o, 70, y + 30, cz - 48, 3, { hl: 13, hw: 3.4, m: 3, v: 'pano_vermelho' });
    // armazém, guindaste e cargas
    K.casa(o, ZR, { x: cx - 2, y, z: cz - 6, rot: 2, w: 5, d: 9, n: 2, tipos: ['deposito', 'dormitorio'], npc: ['marinheiro'], rng, reino: RE,
      bau: 'comum' }); K.casa(o, ZE, { x: cx - 2, y, z: cz + 8, rot: 0, w: 4, d: 8, n: 2, tipos: ['taverna', 'quarto'], npc: ['estalajadeiro', 'marinheiro'],
      rng, reino: RE, av: 1, loja: 'estalagem' });
    o.caixa(cx + 9, p, cz - 5, cx + 9, p + 11, cz - 5, 'carvalho'); o.linha(cx + 5, p + 9, cz - 5, cx + 16, p + 13, cz - 5, 'tabua_escura');
      o.caixa(cx + 15, p + 5, cz - 5, cx + 15, p + 12, cz - 5, 'corrente'); o.poe(cx + 15, p + 4, cz - 5, 'caixote');
      for (const [x, z, b] of [[10, 6, 'caixote'], [11, 6, 'caixote'], [10, 7, 'barril'], [8, -9, 'barril'], [9, -9, 'feno'],
      [12, -2, 'barril']]) o.poe(cx + x, p, cz + z, b); o.poe(cx + 10, p + 1, cz + 6, 'caixote');
    K.npc(o, 'marinheiro', cx + 12, p, cz + 4, RE); K.npc(o, 'marinheiro', cx + 20, p, cz + 2, RE); K.npc(o, 'mercador', cx + 7, p, cz - 1, RE);
      K.npc(o, 'engenheiro', cx + 16, p, cz - 12, RE); o.marca('doca', cx + 28, p, cz + 2, {}); o.marca('doca', cx + 28, p, cz - 12, {});
      o.marca('veiculo', cx + 30, p, cz + 2, { quem: 'aeronave' }); K.soldado(o, cx + 4, p, cz + 2, RE, [[0, 0], [22, 0]]);
    // grifos no poleiro
    for (const [x, z] of [[4, 0], [4, 4]]) o.marca('veiculo', cx + x, p, cz + z, { quem: 'grifo' });
      for (const z of [-1, 5]) o.caixa(cx + 6, p, cz + z, cx + 6, p + 1, cz + z, 'carvalho'); o.poe(cx + 6, p, cz + 2, 'feno');
  }

  function farol(o, rng) {
    const [x, z] = IL.farol, p = pe('farol'), h = 34; for (let i = -1; i <= h; i++) { const R = i > h - 2 ? 6 : 5.6 - 1.6 * i / h;
      K.disco(o, x, p + i, z, R, (a, b, c, d) => d > R - 1.35 || i === -1 || i === h ? (i === h || i === h - 1 ? 'friso_dourado' : i < 2 ? 'marmore' :
      (i / 6 | 0) & 1 ? 'pano_azul' : 'tijolo_branco') : 0); if (i === h) K.disco(o, x, p + i, z, 4.6, 'marmore_polido'); }
    K.caracol(o, x, z, p, p + h + 1, 2, 'branca', 'marmore_polido', 'coluna', 2); K.disco(o, x, p + h + 1, z, 6, 'grade_ferro', 5); for (let i = 4; i <= 9;
      i++) K.disco(o, x, p + h + i, z, 2.6, (a, b, c, d) => i === 4 || i === 9 ? 'friso_dourado' : d < 1.5 ? 'luz_cristal' : 'vidro');
      for (const [a, c] of [[3, 3], [-3, 3], [3, -3], [-3, -3]]) o.caixa(x + a, p + h + 1, z + c, x + a, p + h + 9, z + c, 'latao'); for (let i = 0; i <= 5;
      i++) K.disco(o, x, p + h + 10 + i, z, 4.8 * Math.sqrt(1 - (i / 5.4) ** 2), i ? 'telha_azul' : 'friso_dourado');
      o.caixa(x, p + h + 16, z, x, p + h + 19, z, 'friso_dourado');
    o.limpa(x, p, z - 6, x, p + 1, z - 3); for (let i = 5; i < h; i += 8) for (const [a, c] of [[1, 0], [-1, 0], [0, 1]]) {
      const Q = Math.round(5.6 - 1.6 * i / h - .5); o.poe(x + a * Q, p + i, z + c * Q, 'janela'); }
      K.casa(o, ZE, { x: x - 4, y: p - 1, z: z - 7, rot: 1, w: 2, d: 5, n: 1, tipos: ['quarto'], npc: ['marinheiro'], rng, reino: RE, cham: null });
      K.bau(o, x + 4, p + h + 1, z + 1, 'raro', true); K.npc(o, 'sabio', x, p, z - 9, RE);
  }

  // Jardins suspensos: templo aberto, lago com ninfeias e terraços floridos
  function jardim(o, rng) {
    const [cx, cz, y, R] = IL.jardim, p = y + 1, f = K.mix(rng, 'flor_azul', 3, 'lavanda', 4, 'flor_branca', 3, 'flor_amarela', 2, 'relva_alta', 3,
      'lirio_lua', 2); for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z); if (d > R - 2) continue;
      const cam = Math.abs(x) < 2 || Math.abs(z) < 2 || Math.abs(d - 11) < 1.1; if (cam) o.poe(cx + x, y, cz + z, 'marmore');
      else if (rng() < .55) o.poe(cx + x, p, cz + z, f()); }
    K.disco(o, cx, y, cz, 6.5, 'marmore_polido'); K.disco(o, cx, p, cz, 5.5, 'marmore_polido');
      K.disco(o, cx, p, cz, 7, (a, b, c, d) => d > 5.5 && (Math.abs(a) < 2 || Math.abs(c) < 2) ? (Math.abs(a) < 2 ? (c > 0 ? 'escada_branca_3' :
      'escada_branca_2') : a > 0 ? 'escada_branca_1' : 'escada_branca_0') : null); for (let i = 0; i < 8; i++) { const g = i * .785 + .39;
      o.caixa(Math.round(cx + Math.cos(g) * 4.7), p + 1, Math.round(cz + Math.sin(g) * 4.7), Math.round(cx + Math.cos(g) * 4.7), p + 6,
      Math.round(cz + Math.sin(g) * 4.7), 'coluna'); } K.disco(o, cx, p + 7, cz, 6, 'friso_dourado', 3.6); for (let i = 0; i <= 6;
      i++) K.disco(o, cx, p + 8 + i, cz, 5.6 * Math.sqrt(1 - (i / 6.6) ** 2), (a, b, c, d) => (Math.round(Math.atan2(c, a) * 2.55) & 1) ? 'telha_azul' :
      'vidro', i < 5 ? 5.6 * Math.sqrt(1 - ((i + 1) / 6.6) ** 2) - 1 : 0); o.caixa(cx, p + 15, cz, cx, p + 17, cz, 'friso_dourado');
      o.poe(cx, p + 1, cz, 'altar'); o.poe(cx, p + 5, cz, 'luz_cristal'); K.npc(o, 'monge', cx + 1, p + 1, cz + 2, RE);
      K.npc(o, 'curandeiro', cx - 9, p, cz + 6, RE);
    for (const [a, c, r] of [[10, 9, 3], [-10, -9, 3]]) { K.disco(o, cx + a, y, cz + c, r, 'agua'); K.disco(o, cx + a, p, cz + c, r + 1, 0);
      o.poe(cx + a, p, cz + c, 'ninfeia'); } for (const [a, c, q] of [[-9, 9, 'folha_cerejeira'], [9, -9, 'folha_cerejeira'], [13, 3, 'folha'],
      [-13, 4, 'folha_betula']]) K.arvore(o, cx + a, p, cz + c, 4, 3, q, q === 'folha_betula' ? 'betula' : 'cerejeira', rng);
    for (const [a, c] of [[-7, 0], [7, 0], [0, 7], [0, -7]]) for (const s of [-2, 2]) K.poste(o, cx + (a || s), p, cz + (c || s), 'cerca', 'lampiao', 2);
      K.bau(o, cx - 12, p, cz - 5, 'comum'); K.npc(o, 'nobre', cx + 4, p, cz + 11, RE);
  }

  // Coluna da Ascensão: do chão até a ilha da chegada. No meio corre um feixe de luz (marca 'elevador'); há escada de mão como reserva
  function ascensao(o, ctx) {
    const { rng } = ctx, [cx, cz, y] = IL.chegada, topo = y + 1, solo = Math.max(o.chao(cx, cz), SEA - o.y), b = solo + 1; for (let q = Math.min(solo, -20);
      q <= topo + 7; q++) { if (q < solo) continue; const anel = (q - solo) % 13 === 0, fora = q > y;
      for (const s of [-1, 1]) for (const e of [-1, 1]) { const X = cx + s * 3, Z = cz + e * 3;
      o.poe(X, q, Z, (q - solo) % 13 === 6 ? 'cristal_azul' : 'marmore_polido'); if (!fora) { o.poe(X + s, q, Z, 'marmore'); o.poe(X, q, Z + e, 'marmore'); }
      }
      if (q > solo && q <= y) o.limpa(cx - 2, q, cz - 2, cx + 2, q, cz + 2); if (anel && q > solo + 4 && q < y - 12) for (let a = -4; a <= 4;
        a++) for (let c = -4; c <= 4; c++) { const m = Math.max(Math.abs(a), Math.abs(c));
        if (m >= 3 && Math.abs(a) + Math.abs(c) < 8) o.poe(cx + a, q, cz + c, m === 4 ? 'friso_dourado' : 'marmore_polido'); }
        if (anel && q > solo + 4 && q < y - 12) for (const [a, c] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) o.poe(cx + a, q, cz + c, 'luz_cristal'); }
    // escada de reserva, encostada num pilar de serviço
    for (let q = b; q <= topo; q++) { o.poe(cx + 3, q, cz + 2, q === topo ? 'laje_branca' : 'marmore'); o.poe(cx + 2, q, cz + 2, 'escada_mao'); }
      o.poe(cx + 3, topo, cz + 2, 0); o.poe(cx + 3, y, cz + 2, 'marmore_polido'); for (let q = b + 12; q < y - 4;
      q += 13) { o.poe(cx + 2, q, cz + 1, 'laje_branca'); o.poe(cx + 1, q, cz + 2, 'laje_branca'); }
    // base no chão: praça redonda, pedra de viagem, guia
    for (let z = -10; z <= 10; z++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x, z); if (d > 10.4) continue;
      const h = Math.max(o.chao(cx + x, cz + z), solo - 12); for (let q = Math.min(h, solo - 2); q < solo; q++) o.poe(cx + x, q, cz + z, 'pedra_ceu');
      const vao = Math.round(solo + 3 + 9 * Math.sqrt(1 - (d / 10.5) ** 2)), A = Math.abs(x), B = Math.abs(z);
      o.poe(cx + x, solo, cz + z, d > 9.4 ? 'friso_dourado' : d < 2.6 ? 'luz_cristal' : Math.abs(d - 6) < .7 ? 'azulejo_safira' : 'marmore_polido');
      if (!(A > 2 && B > 2 && A + B < 8) && !(z === 2 && (x === 2 || x === 3))) o.limpa(cx + x, solo + 1, cz + z, cx + x, vao, cz + z);
      if (h > solo) { for (let q = solo + 1; q <= h; q++) if (d > 9.4) o.poe(cx + x, q, cz + z, 0); } }
    for (const [r, d0] of [[0, 11], [2, 11]]) o.em(cx, 0, cz, r, () => { let h = solo; for (let d = d0; d < 20;
      d++) { const alvo = o.chao(0, -d), k = Math.sign(alvo - h), a0 = h; h += k; const Y = k > 0 ? a0 : h; for (let a = -1; a <= 1;
      a++) { o.poe(a, Y, -d, 'marmore'); o.poe(a, Y - 1, -d, 'pedra_ceu'); o.limpa(a, Y + 1, -d, a, Y + 5, -d);
      if (k) o.poe(a, Y + 1, -d, `escada_branca_${k > 0 ? 3 : 2}`); } } });
    K.viagem(o, cx + 7, b, cz - 3, 'zefira', 'marmore_polido'); K.npc(o, 'marinheiro', cx - 6, b, cz - 3, RE); K.soldado(o, cx + 5, b, cz + 6, RE);
      K.soldado(o, cx - 5, b, cz + 6, RE); o.marca('veiculo', cx - 7, b, cz + 3, { quem: 'grifo' });
      for (const [a, c] of [[-7, -5], [7, 5], [-5, 7], [5, -7]]) { K.poste(o, cx + a, b, cz + c, 'cerca', 'lampiao', 3); }
    // chegada: piso aberto no meio, quiosque de colunas e cúpula
    K.disco(o, cx, y, cz, 9, (a, q, c, d) => Math.max(Math.abs(a), Math.abs(c)) < 3 ? null : d > 8 ? 'friso_dourado' : (a + c) & 1 ? 'marmore_polido' :
      'marmore'); for (let q = topo; q < topo + 7; q++) for (const s of [-1, 1]) for (const e of [-1, 1]) o.poe(cx + s * 3, q, cz + e * 3, 'coluna');
      for (let i = 0; i <= 5; i++) K.disco(o, cx, topo + 7 + i, cz, 5.4 * Math.sqrt(1 - (i / 5.6) ** 2), i ? 'telha_azul' : 'friso_dourado',
      i < 4 ? 5.4 * Math.sqrt(1 - ((i + 1) / 5.6) ** 2) - 1.2 : 0); o.caixa(cx, topo + 13, cz, cx, topo + 15, cz, 'friso_dourado');
    o.marca('elevador', cx, b, cz, { tipo: 'luz', altura: topo - b, raio: 2.5 }); K.npc(o, 'marinheiro', cx + 6, topo, cz - 4, RE);
      K.soldado(o, cx - 4, topo, cz - 7, RE); K.soldado(o, cx + 4, topo, cz - 7, RE); K.bau(o, cx - 7, topo, cz + 4, 'comum');
      for (const s of [-1, 1]) K.poste(o, cx + s * 6, topo, cz - 6, 'cerca', 'lampiao', 3);
  }

  Reg.obra.zefira = { r: 96, faz(o, ctx) {
    const { rng } = ctx; K.turbo(o); for (const k in IL) ilha(o, k, rng);
    // pontes: o eixo de pedra e as de corda
    ponte(o, [0, pe('praca'), -28], [0, pe('teatro') + 4, -43], { arco: 1.6, larg: 2.4, piso: 'marmore', meia: 'laje_branca', corda: 'grade_ferro' });
      ponte(o, [0, pe('praca'), 40], [0, pe('chegada'), 60]); ponte(o, [33, pe('praca'), 7], [44, pe('porto'), 6]);
      ponte(o, [-33, pe('praca'), -1], [-43, pe('moinhoA'), -7]); ponte(o, [-31, pe('praca'), 24], [-41, pe('moinhoB'), 32]);
      ponte(o, [24, pe('praca'), -18], [32, pe('jardim'), -33]); ponte(o, [-50, pe('moinhoA'), -25], [-41, pe('moinhoC'), -45]);
      ponte(o, [54, pe('porto'), 23], [49, pe('farol'), 45]);
    praca(o, ctx); teatro(o, rng); porto(o, rng); farol(o, rng); jardim(o, rng); ascensao(o, ctx);
    // moinhos e campos de trigo
    moinho(o, 'moinhoA', -3, 1, 27, 7, rng, 1); moinho(o, 'moinhoB', -2, 3, 21, 6, rng, 1); moinho(o, 'moinhoC', -1, -2, 16, 5, rng, 2);
    for (const [k, x0, z0, x1, z1] of [['moinhoA', 5, 4, 12, 10], ['moinhoA', 4, -13, 10, -8], ['moinhoB', 3, -9, 9, -4]]) { const [cx, cz, y] = IL[k];
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (dentro(k, cx + x, cz + z, 2) && o.pega(cx + x, y + 1, cz + z) <= 0) {
      const b = x === x0 || x === x1 || z === z0 || z === z1; o.poe(cx + x, y, cz + z, b ? 'capim_ceu' : 'terra');
      o.poe(cx + x, y + 1, cz + z, b ? ((x + z) & 1 ? 'cerca' : 'cerca') : 'trigo'); } o.poe(cx + x0, y + 1, cz + (z0 + z1 >> 1), 0); }
    { const [x, z, y] = IL.moinhoB; K.casa(o, ZR, { x: x + 8, y, z: z + 6, rot: 3, w: 3, d: 6, n: 1, tipos: ['cozinha'], npc: ['aldeao'], rng, reino: RE,
      cham: null }); K.npc(o, 'aldeao', x + 6, y + 1, z - 2, RE); K.npc(o, 'aldeao', IL.moinhoA[0] + 8, pe('moinhoA'), IL.moinhoA[1] + 1, RE);
      K.npc(o, 'engenheiro', IL.moinhoC[0] + 5, pe('moinhoC'), IL.moinhoC[1] + 4, RE); K.bau(o, IL.moinhoC[0] - 7, pe('moinhoC'), IL.moinhoC[1] + 3, 'comum');
      }
    // riachos e quedas d'água no vazio
    cascata(o, [[20, 22], [24, 28], [27, 32]], 0, 3, 46, rng); cascata(o, [[-22, -10], [-24, -18], [-26, -22]], 0, 3, 40, rng);
      cascata(o, [[-66, 0], [-73, 3]], 4, 2, 38, rng); cascata(o, [[52, -37], [57, -36]], 7, 3, 44, rng);
      cascata(o, [[-13, -58], [-18, -55]], -4, 2, 34, rng); K.disco(o, 20, 0, 21, 2.6, 'agua'); K.disco(o, -22, 0, -9, 2.4, 'agua');
    // nuvens firmes: um colar por baixo, e uma trilha de saltos até a ilhota escondida lá em cima
    for (let i = 0; i < 26; i++) { const g = i / 26 * 6.283 + rng() * .2, d = 40 + rng() * 46, x = Math.round(Math.cos(g) * d),
      z = Math.round(Math.sin(g) * d); const y = -12 - (rng() * 26 | 0), r = 4 + rng() * 5;
      if (Math.hypot(x, z) < 90 && o.chao(x, z) < y - 5) nuvem(o, x, y, z, r, rng); }
    { let x = -20, z = -58, y = 12; const T = []; for (let i = 0; i < 11; i++) { x += 3.6; z += Math.sin(i * .9) * 1.6 - .6; y += 1;
      T.push([Math.round(x), y, Math.round(z)]); } T.forEach(([a, b, c], i) => K.esfera(o, a, b, c, 2.6, (p, q, r, e) => q > 0 ? null : 'nuvem', 1.4));
      const [a, b, c] = T[10], X = a + 6, Z = c - 2; K.esfera(o, X, b, Z, 6, (p, q, r, e) => q > 0 ? null : q === 0 ? 'capim_astral' : 'pedra_astral', 7);
      K.bau(o, X + 2, b + 1, Z, 'epico', true); K.arvore(o, X - 1, b + 1, Z - 2, 4, 3, 'folha_astral', 'arvore_lume', rng);
      o.poe(X + 2, b + 1, Z + 2, 'lirio_lua'); o.poe(X, b + 1, Z + 3, 'lirio_lua'); K.esfera(o, -21, 12, -58, 4, (p, q, r, e) => q > 0 ? null : 'nuvem', 1.6);
      }
    // árvores, flores e canteiros pelas ilhas
    let n = 0; const copa = ['folha', 'folha_cerejeira', 'folha_betula', 'folha']; for (let t = 0; t < 900 && n < 40;
      t++) { const ks = Object.keys(IL), k = ks[rng() * ks.length | 0], [cx, cz, y, R] = IL[k], g = rng() * 6.283, d = Math.sqrt(rng()) * (R - 3),
      x = Math.round(cx + Math.cos(g) * d), z = Math.round(cz + Math.sin(g) * d); let livre = true; for (let a = -2; a <= 2 && livre; a++) for (let c = -2;
      c <= 2; c++) if (o.pega(x + a, y, z + c) !== ID.capim_ceu || o.pega(x + a, y + 1, z + c) > 0 || o.pega(x + a, y + 4, z + c) > 0) { livre = false; break;
      } if (!livre || !K.livreDeMarcas(o, x, z)) continue; n++; const q = copa[n % 4];
      K.arvore(o, x, y + 1, z, 3 + rng() * 2 | 0, 2.2 + rng() * .8, q, q === 'folha_cerejeira' ? 'cerejeira' : q === 'folha_betula' ? 'betula' : 'carvalho',
      rng); }
    for (const k in IL) { const [cx, cz, y, R] = IL[k]; for (let i = 0; i < R * R * .7;
      i++) { const g = rng() * 6.283, d = Math.sqrt(rng()) * R, x = Math.round(cx + Math.cos(g) * d), z = Math.round(cz + Math.sin(g) * d);
      if (o.pega(x, y, z) === ID.capim_ceu && o.pega(x, y + 1, z) <= 0) o.poe(x, y + 1, z, rng() < .5 ? 'relva_alta' : FLOR[rng() * 5 | 0]); } }
  } };

  // ================= FEIXE DE LUZ DA ASCENSÃO (só na página): véus de luz girando e anéis que sobem =================
  if (typeof document === 'undefined') return;
  Reg.sistema.push({ nome: 'feixe_ascensao', ordem: 43, devagar(G) { const P = G.player;
    this.L = G.world.marcasPerto(P.x, P.z, 170, 'elevador').filter(m => m.tipo === 'luz'); },
    desenha(G, R, cam) {
      const C = typeof Fx !== 'undefined' && Fx.cel; if (!C || !C.disco) return;
        const D = C.disco, mu = (D[0] + D[2]) / 2, mv = (D[1] + D[3]) / 2, uv = [mu, mv, mu, mv], t = G.t;
      for (const m of this.L || []) { const x = m.x - cam[0], z = m.z - cam[2], y0 = m.y - cam[1], y1 = y0 + m.altura + 2,
        f = clamp(1.25 - Math.hypot(x, z) / 150, 0, 1); if (f <= 0) continue;
        const anel = (r, y, h, q) => { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283;
          R.quad([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(b) * r, y + h,
          z + Math.sin(b) * r], [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], uv, [.42 * q, .82 * q, 1.15 * q, 1], true); } };
        anel(1.2 + .06 * Math.sin(t * 2.3), y0, y1 - y0, .13 * f); anel(.55, y0, y1 - y0, .16 * f);                         // véu de fora e miolo
        for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + t * .5, b = a + .42, r = 1.6, q = .16 * f * (1 + .5 * Math.sin(t * 1.7 + i * 2));
          R.quad([x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0, z + Math.sin(b) * r], [x + Math.cos(b) * r, y1,
          z + Math.sin(b) * r], [x + Math.cos(a) * r, y1, z + Math.sin(a) * r], uv, [.5 * q, .8 * q, 1.2 * q, 1], true); }
        for (let k = 0; k < 10; k++) { const s = (t * .1 + k / 10) % 1, borda = Math.min(1, s * 12, (1 - s) * 12);
          anel(1.9, y0 + s * m.altura, .16, .75 * f * borda); }
        if (C.brilho) for (const y of [y0 + 1, y1 - 1]) R.letreiro(x, y, z, 9, 9, C.brilho, [.3 * f, .6 * f, .9 * f, .8], true); } },
  });
})();
