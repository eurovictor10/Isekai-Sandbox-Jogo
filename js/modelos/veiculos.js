// Isekai Sandbox — montarias e veículos: grifo, moto a vapor, aeronave, mecha, planador, carroça e trem do Eco.
// Quem dirige é outro módulo; aqui ficam forma, animação e os pontos de encaixe: assento, assentoOsso, escape, farol, conves.
// A animação lê e.giro (ângulo de roda ou hélice, em radianos), e.vel, e.dir (guidão, -1..1), e.vx/vz, e.montado e e.est.
'use strict';
(() => {
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido, ossos } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos, V3 = X34;
  const LATAO = 0xe9b553, LATAO2 = 0xa86a34, COBRE = 0xe08a5a, COBRE2 = 0x9a4a3a, FERRO = 0x5a5f86, FERRO2 = 0x34365c, COURO = 0x8c4a38, COURO2 = 0x5a2a30,
      MAD = 0xb97a50, MAD2 = 0x7a4640, LUZ = [1, .8, .42], VIDRO = [.5, .95, 1];
  // ---------- peças ----------
  const metal = (a, b) => (p, n) => mix(mix(b, a, sm(-.7, .35, n[1])), 0xfff4d8, sm(.72, 1, n[1]) * .55), lat = metal(LATAO, LATAO2),
      cob = metal(COBRE, COBRE2), fer = metal(FERRO, FERRO2);
  const cano = (m, pts, r, c = lat, o = {}) => loft(m, pts.map(p => [...p, ...(p.length > 3 ? [] : [r])]),
    { n: (pts.length - 1) * (o.sub || 3), seg: o.seg || 8, bico: [0, 0], mat: 'metal', cor: c, ...o });
  // perfil de torno com quinas vivas: cada ponto [r,y] entra duas vezes
  const vivo = L => L.flatMap((p, i) => i && i < L.length - 1 ? [p, p] : [p]);
  const peca = (m, L, p, r, c = lat, o = {}) => m.em({ p, r: r || [0, 0, 0] },
    () => torno(m, vivo(L), { seg: o.seg || 14, mat: o.mat || 'metal', cor: c, ...o }));
  const rebites = (m, L, r = .02, c = LATAO) => { m.cor(c, { mat: 'metal', contorno: 0 }); for (const p of L) bola(m, p, r, { seg: 5, v: 3 }); };
  const anelPts = (n, R, f) => [...Array(n)].map((_, i) => f(cos(i / n * TAU) * R, sin(i / n * TAU) * R));
  const engrenagem = (m, R, e, n, c = lat, furo = .3) => { const L = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, d = TAU / n;
      for (const [k, r] of [[0, .86], [.2, 1], [.5, 1], [.7, .86]]) L.push([cos(a + d * k) * R * r, sin(a + d * k) * R * r]); } const i0 = F.marca(m);
    m.cor(LATAO, { mat: 'metal' }); m.extruda(L, e, 0, 0, 0, { chanfro: R * .03 }); F.pinta(m, i0, (p, q) => c(p, [q[0], q[1], q[2]]));
    peca(m, [[R * furo, -e * .8], [R * furo, e * .8], [R * furo * .6, e * .95], [0, e * .95]], [0, 0, 0], [PI / 2, 0, 0], cob, { seg: 10 });
    peca(m, [[R * furo, -e * .8], [R * furo, e * .8], [R * furo * .6, e * .95], [0, e * .95]], [0, 0, 0], [-PI / 2, 0, 0], cob, { seg: 10 }); };
  // roda no plano yz (eixo x): R raio, w largura
  const roda = (m, c, R, w, raios, o = {}) => m.em({ p: c, r: [0, PI / 2, 0] },
    () => { aro(m, [0, 0, 0], R - w * .5, [w * .5, w * .55],
        { seg: 26, lados: 9, cor: (p, n) => { const a = Math.atan2(p[1], p[0]) * 26 / TAU;
            return mix(0x3a3450, 0x23203a, (Math.round(a) % 2 ? .8 : 0) * sm(R - w * .3, R, Math.hypot(p[0], p[1]))); } });
      aro(m, [0, 0, 0], R - w * .98, [w * .16, w * .42], { seg: 24, lados: 7, mat: 'metal', cor: o.cor || lat });
      for (let i = 0; i < raios; i++) { const a = i / raios * TAU;
        for (const s of [-1, 1]) cano(m, [[cos(a + s * .16) * R * .2, sin(a + s * .16) * R * .2, s * w * .3], [cos(a) * (R - w), sin(a) * (R - w), 0]],
          R * .025, o.cor || lat, { sub: 1, seg: 5, traco: .5 }); }
      for (const s of [1, -1]) peca(m, [[R * .26, 0], [R * .26, w * .4], [R * .19, w * .5], [R * .1, w * .62], [0, w * .62]], [0, 0, 0], [s * PI / 2, 0, 0],
        cob, { seg: 12 }); });
  const lanterna = (m, p, r, osso) => { if (osso) m.usa(osso); m.cor(LUZ, { emis: .95, contorno: 0 });
    bola(m, [p[0], p[1], p[2]], [r * .72, r * .95, r * .72], { seg: 9 });
    peca(m, [[r * .9, 0], [r * .9, r * .25], [r * .3, r * .7], [0, r * .75]], [p[0], p[1] + r * .85, p[2]], null, lat, { seg: 8 });
    peca(m, [[r * .3, -r * .3], [r * .85, -r * .2], [r * .85, 0], [0, 0]], [p[0], p[1] - r * .8, p[2]], null, lat, { seg: 8 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4;
      cano(m, [[p[0] + cos(a) * r * .8, p[1] - r * .85, p[2] + sin(a) * r * .8], [p[0] + cos(a) * r * .95, p[1], p[2] + sin(a) * r * .95],
          [p[0] + cos(a) * r * .8, p[1] + r * .9, p[2] + sin(a) * r * .8]], r * .08, lat, { sub: 1, seg: 4, traco: .4 }); } };
  const manometro = (m, p, r, R) => m.em({ p, r },
    () => { peca(m, [[R, -R * .5], [R * 1.12, 0], [R * 1.12, R * .16], [R * .92, R * .2]], [0, 0, 0], [PI / 2, 0, 0], lat, { seg: 16 });
      m.cor(0xfff6e0, { contorno: 0, emis: .12 }); m.em({ p: [0, 0, R * .1], r: [PI / 2, 0, 0] }, () => m.tampa(0, 0, 0, R * .95, 16, 1));
      m.cor(0xe04a3a, { contorno: 0 }); m.em({ p: [0, 0, R * .16], r: [0, 0, .7] }, () => m.caixa(0, R * .3, 0, R * .1, R * .75, R * .05)); });
  const veic = o => ({ time: 'neutro', dano: 0, xp: 0, saque: [], golpes: [], som: 'motor', peso: 0, comp: { tipo: 'passivo', veiculo: 1 }, longe: 260,
      ...o });
  // ângulo acumulado do veículo: usa e.giro se quem dirige informar; senão integra a velocidade
  const giro = (e, R) => { if (e.giro !== undefined) return e.giro; const a = e.andou || 0, s = Math.sign(-(sin(e.yaw) * e.vx + cos(e.yaw) * e.vz)) || 1;
    e._gr = (e._gr || 0) + (a - (e._ga ?? a)) * s / R; e._ga = a; return e._gr; };
  const vel = e => Math.hypot(e.vx || 0, e.vz || 0) || (e.est === 'anda' ? e.vel || 3 : e.est === 'corre' ? (e.vel || 3) * 2 : 0),
      dir = (e, k = .5) => { const y = angDif(e.yaw, e._yo ?? e.yaw), d = Math.max(.008, (e.idade || 0) - (e._yi ?? 0)); e._yo = e.yaw; e._yi = e.idade || 0;
    return F.mola(e, 'dir', e.dir !== undefined ? e.dir : clamp(y / d * k, -1, 1), 70, 13); };

  // ============================== grifo ==============================
  Reg.modelo.grifo = () => {
    const m = F.nova(), P1 = 0xeab265, P2 = 0xb06a3c, C1 = 0xf4ead8, C2 = 0xd8c4b4, AZ = 0x3f78d8, AZ2 = 0x9ad0ff, BICO = 0xffbe4a;
    ossos(m, [['corpo', 'raiz', 0, 1.45, .55], ['peito', 'corpo', 0, 1.5, -.1], ['pescoco', 'peito', 0, 1.72, -.62], ['cabeca', 'pescoco', 0, 2.28, -.95],
        ['boca', 'cabeca', 0, 2.26, -1.24], ['olhos', 'cabeca', 0, 2.42, -1.2], ['orelha#', 'cabeca', .14, 2.55, -.88], ['bF#', 'peito', .24, 1.4, -.5],
        ['aF#', 'bF#', .27, .8, -.44], ['mF#', 'aF#', .27, .2, -.52], ['cT#', 'corpo', .24, 1.4, .68], ['aT#', 'cT#', .3, .88, .5],
        ['mT#', 'aT#', .28, .46, .84], ['aR#', 'peito', .26, 1.92, -.3], ['aA#', 'aR#', .26, 1.92, -.3], ['aB#', 'aA#', 1.15, 1.98, -.02],
        ['aC#', 'aB#', 2.05, 2.0, -.42], ['asaF#', 'peito', .3, 1.85, -.35], ['sela', 'peito', 0, 1.9, .1]]);
    const RB = [[0, 1.5, 1.05, .07], [0, 1.42, 1.4, .05], [0, 1.2, 1.8, .045], [0, 1.1, 2.2, .045], [0, 1.2, 2.55, .04]], SR = curva(RB),
        rb = F.cadeia(m, 'rb', 'corpo', [0, .28, .55, .8].map(t => SR(t).slice(0, 3)));
    const pelo = (p, n) => mix(mix(P1, P2, sm(.15, 1, n[1]) * .6), 0xf6dcae, sm(-.15, -.8, n[1])),
        junta = (p, n) => mix(mix(C1, C2, sm(.1, 1, n[1]) * .5), pelo(p, n), sm(-.35, .25, p[2]));
    loft(m, [[0, 1.56, -.86, .17, .22], [0, 1.54, -.7, .33, .33, .38], [0, 1.48, -.3, .37, .35, .44], [0, 1.45, .15, .3, .3, .33],
        [0, 1.47, .6, .315, .33, .31], [0, 1.48, .95, .23, .26, .25], [0, 1.48, 1.1, .08, .1]],
      { n: 14, seg: 14, osso: (t, p) => p[2] < .2 ? 'peito' : 'corpo', cor: junta });
    loft(m, [[0, 1.58, -.6, .31, .36], [0, 1.84, -.78, .24, .27], [0, 2.1, -.9, .19, .21], [0, 2.3, -.96, .175, .19]],
      { n: 8, seg: 13, cima: [0, 0, -1], bico: [0, 0], osso: 'pescoco', cor: (p, n) => mix(C1, C2, sm(.2, 1, n[2]) * .7) });
    // penas do pescoço e do peito em camadas
    for (let r = 0; r < 6; r++) { const y = 2.2 - r * .16, R = [.19, .215, .25, .29, .32, .33][r], zc = [-.95, -.88, -.8, -.7, -.62, -.56][r];
      for (let i = 0; i < 9; i++) { const a = (i - 4) * .36 + (r % 2) * .18, x = sin(a) * R, z = zc - cos(a) * R * 1.08;
        pena(m, [x * .96, y + .06, z + .02], [x * 1.16, y - .2, z - .02 + Math.abs(a) * .03], .085,
          { cima: [sin(a), .15, -cos(a)], arco: .035, n: 3, seg: 4, esp: .02, osso: r < 4 ? 'pescoco' : 'peito', c1: C2, c2: C1,
            c3: r > 3 ? mix(C1, P1, .5) : 0xffffff, traco: .6 }); } }
    // cabeça de águia
    const CB = [[0, 2.38, -.74, .15, .15], [0, 2.45, -.9, .225, .2, .19], [0, 2.44, -1.07, .215, .185, .175], [0, 2.38, -1.22, .145, .125, .12]],
        ol = F.face(CB, -1.1, 2.475, -.006); m.usa('cabeca'); loft(m, CB, { n: 11, seg: 14, cor: (p, n) => mix(C1, C2, sm(.3, -.8, n[1]) * .7) });
    loft(m, [[0, 2.39, -1.17, .13, .11, .06], [0, 2.4, -1.29, .1, .095, .035], [0, 2.36, -1.41, .05, .065, .025], [0, 2.27, -1.475, .018, .03, .02],
        [0, 2.19, -1.465, .002, .002]], { n: 9, seg: 10, cor: (p, n, t) => mix(BICO, 0x8a4a2a, sm(.45, 1, t)) });
    loft(m, [[0, 2.315, -1.14, .11, .018, .055], [0, 2.3, -1.29, .05, .014, .028], [0, 2.285, -1.37, .01, .006]],
      { n: 4, seg: 9, osso: 'boca', cor: () => tom(BICO, .85) });
    for (let i = 0; i < 7; i++) { const x = ((i % 3) - 1) * .06, z = -1.02 + Math.floor(i / 3) * .1;
      tufo(m, [x, 2.61, z], [x * 1.6, 2.75, z + .1], [x * 2, 2.68, z + .34], [.045, .035], { n: 4, seg: 5, osso: 'cabeca', c1: C1, c2: AZ, cima: [0, 1, 0] });
      }
    m.dupla((s, X) => {
      m.usa('olhos'); olho(m, ol.p, [ol.n[0], .05, ol.n[2] - .35], [.062, .066], { iris: 0xffd84a, iris2: 0xe07a1a, lado: s, seg: 14, rp: .36 });
      tufo(m, [ol.p[0] - .06, 2.52, -1.19], [ol.p[0] + .02, 2.575, -1.12], [ol.p[0] + .06, 2.55, -.94], [.022, .034],
        { n: 4, seg: 5, osso: 'cabeca', c1: P2, c2: C2 });
      tufo(m, [.15, 2.57, -.88], [.24, 2.76, -.82], [.24, 2.94, -.62], [.06, .035], { n: 5, seg: 6, osso: 'orelha' + X, c1: C1, c2: AZ });
      // patas da frente de águia, de trás de leão
      loft(m, [[.2, 1.52, -.48, .17, .24], [.26, 1.12, -.45, .14, .16], [.27, .82, -.44, .09, .1], [.27, .66, -.45, .062, .066]],
        { n: 7, seg: 10, cima: [0, 0, -1], bico: [1, 0], osso: [['bF' + X, .72], ['aF' + X, 1]], cor: (p, n) => mix(mix(C1, C2, .3), P1, .15) });
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU;
        pena(m, [.27 + sin(a) * .07, .92, -.45 + cos(a) * .08], [.27 + sin(a) * .125, .66, -.45 + cos(a) * .135], .05,
          { cima: [sin(a), 0, cos(a)], arco: .02, n: 3, seg: 3, osso: 'aF' + X, c1: C1, c2: P1, traco: .6 }); }
      loft(m, [[.27, .7, -.45, .055], [.27, .4, -.49, .05], [.27, .16, -.52, .058]], { n: 5, seg: 8, cima: [0, 0, -1], osso: [['aF' + X, .85], ['mF' + X, 1]],
          cor: (p, n, t) => mix(BICO, tom(BICO, .75), Math.floor(t * 9) % 2 * .5) });
      for (const a of [-.55, 0, .55, PI]) { const dx = sin(a), dz = -cos(a), l = a === PI ? .16 : .24;
        loft(m, [[.27, .13, -.52, .05], [.27 + dx * l * .6, .1, -.52 + dz * l * .6, .042], [.27 + dx * l, .055, -.52 + dz * l, .036]],
          { n: 4, seg: 7, osso: 'mF' + X, cor: () => F.rgb(BICO) });
        tufo(m, [.27 + dx * l, .07, -.52 + dz * l], [.27 + dx * (l + .08), .09, -.52 + dz * (l + .08)], [.27 + dx * (l + .12), .0, -.52 + dz * (l + .12)],
          .032, { n: 3, seg: 5, osso: 'mF' + X, c1: 0x4a3048, perfil: t => 1 - t }); }
      loft(m, [[.18, 1.5, .66, .19, .33, .3], [.28, 1.14, .55, .19, .26, .24], [.31, .84, .5, .115, .14, .14], [.29, .5, .82, .078, .086, .1],
          [.28, .24, .84, .072, .078], [.28, .13, .78, .08, .085]],
        { n: 13, seg: 10, cima: [0, 0, -1], osso: [['cT' + X, .37], ['aT' + X, .62], ['mT' + X, 1]], cor: pelo });
      bola(m, [.28, .085, .7], [.115, .085, .16], { seg: 10, v: 6, osso: 'mT' + X, cor: pelo });
      for (const d of [-.06, 0, .06]) tufo(m, [.28 + d, .07, .56], [.28 + d, .07, .52], [.28 + d, .02, .48], .02,
        { n: 2, seg: 5, osso: 'mT' + X, c1: 0x4a3048 });
      // asa aberta
      const BR = [[.2, 1.88, -.32, .15, .12], [.68, 1.96, -.2, .12, .085], [1.15, 1.98, -.02, .1, .07], [1.6, 2.0, -.24, .085, .055],
        [2.05, 2.0, -.42, .06, .04], [2.5, 1.99, -.28, .018, .014]], Sb = curva(BR), on = x => x < 1.15 ? 'aA' + X : x < 2.02 ? 'aB' + X : 'aC' + X;
      loft(m, BR, { n: 14, seg: 10, osso: (t, p) => on(p[0]), cor: (p, n) => mix(P1, P2, sm(.2, 1, n[1]) * .5) });
      const PP = []; for (let i = 0; i < 9; i++) { const k = i / 8, a = lerp(1.38, .2, Math.pow(k, .85)),
        l = lerp(1.45, 1.95, sin(PI * Math.min(1, k * .75 + .2))), o = Sb(lerp(.78, .97, k));
        PP.push([o, [o[0] + cos(a) * l, o[1] - .06, o[2] + sin(a) * l], .15, 'aC' + X, 1]); }
      for (let i = 0; i < 10; i++) { const k = i / 9, o = Sb(lerp(.1, .74, k)), l = lerp(1.05, 1.42, k), a = lerp(1.6, 1.4, k);
        PP.push([o, [o[0] + cos(a) * l, o[1] - .07, o[2] + sin(a) * l], .15, on(o[0] + .05), 0]); }
      PP.forEach(([o, b, w, os, pr], i) => pena(m, [o[0], o[1] - .02 - (i % 2) * .014, o[2]], b, w,
          { n: 5, seg: 4, arco: .05, esp: .014, osso: os, traco: .6,
            cor: (p, n, t) => mix(mix(C1, 0xffffff, t), pr ? AZ : mix(C1, AZ2, .7), sm(.55, .8, t)) }));
      for (const [r, l0, w, c1, c2] of [[0, .78, .13, P1, C1], [1, .46, .12, P2, P1]]) for (let i = 0; i < 12; i++) {
        const k = i / 11, o = Sb(lerp(.08, .93, k)), a = lerp(1.6, .5, k * k), l = l0 * lerp(.9, 1.15, k);
        pena(m, [o[0], o[1] + o[4] * (.5 + r * .45), o[2] - .05 - r * .03], [o[0] + cos(a) * l, o[1] + .02 + r * .02, o[2] + sin(a) * l], w,
          { n: 4, seg: 4, arco: .06, esp: .014, osso: on(o[0] + .05), c1, c2, c3: c2, traco: .6 }); }
      // asa recolhida: penas em camadas sobre o flanco
      const fx = 'asaF' + X; loft(m, [[.27, 1.85, -.62, .06, .1], [.38, 1.86, -.48, .1, .19], [.41, 1.8, -.15, .1, .24], [.4, 1.72, .3, .07, .2],
          [.37, 1.66, .65, .03, .1]], { n: 9, seg: 10, osso: fx, cor: (p, n) => mix(P1, P2, sm(.2, 1, n[1]) * .5) });
      for (let i = 0; i < 8; i++) { const k = i / 7; pena(m, [.4 - k * .02, 1.86 - k * .24, .05 + k * .02], [.33 - k * .03, 1.72 - k * .42, 1.72 - k * .55],
          .13, { cima: [1, .15, 0], n: 5, seg: 4, arco: .05, esp: .02, osso: fx, cor: (p, n, t) => mix(C1, AZ, sm(.5, .8, t)), traco: .6 }); }
      for (let i = 0; i < 7; i++) { const k = i / 6;
        pena(m, [.45, 1.92 - k * .32, -.22], [.44 - k * .02, 1.78 - k * .36, .86 - k * .22], .13,
          { cima: [1, .15, 0], n: 4, seg: 4, arco: .06, esp: .02, osso: fx, c1: C1, c2: C1, c3: AZ2, traco: .6 }); }
      for (let i = 0; i < 6; i++) { const k = i / 5;
        pena(m, [.45, 1.95 - k * .3, -.48], [.5, 1.86 - k * .34, .16 - k * .08], .13, { cima: [1, .2, 0], n: 3, seg: 4, arco: .05, esp: .02, osso: fx, c1: P2,
            c2: P1, c3: C1, traco: .6 }); }
    });
    loft(m, RB, { n: 10, seg: 7, osso: rb, cor: pelo }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = cos(a), d = sin(a);
      tufo(m, [0, 1.18, 2.48], [c * .15, 1.24 + d * .15, 2.7], [c * .05, 1.34 + d * .06, 3.02], [.07, .05],
        { n: 4, seg: 5, osso: 'rb4', c1: P2, c2: i % 2 ? AZ : C1 }); }
    // sela e arreios de Solária
    m.usa('sela'); loft(m, [[0, 1.84, -.3, .3, .06], [0, 1.83, -.02, .33, .07], [0, 1.82, .3, .32, .07], [0, 1.83, .46, .27, .06]],
      { n: 6, seg: 12, cor: () => F.rgb(0x2f5fc8) });
    loft(m, [[0, 1.98, -.26, .1, .07], [0, 1.88, -.12, .17, .06], [0, 1.87, .1, .22, .055], [0, 1.95, .32, .22, .09], [0, 2.06, .4, .13, .06]],
      { n: 9, seg: 11, cor: (p, n) => mix(COURO, COURO2, sm(.2, -.6, n[1])) });
    peca(m, [[.03, 0], [.03, .1], [.055, .12], [.045, .17], [0, .18]], [0, 2.02, -.28], null, lat, { seg: 9 });
    for (const z of [-.2, .32]) { const q = [];
      for (let i = 0; i <= 12; i++) { const a = -PI / 2 + i / 12 * TAU;
        q.push([cos(a) * (z < 0 ? .385 : .325), 1.48 + sin(a) * (z < 0 ? .4 : .34), z, .035, .015]); }
      loft(m, q, { n: 12, seg: 5, bico: [0, 0], cima: [0, 0, 1], cor: () => F.rgb(COURO2) }); }
    m.dupla(() => { cano(m, [[.33, 1.78, .02], [.42, 1.4, .02], [.42, 1.12, .0]], .018, () => F.rgb(COURO2), { mat: 'pano' }); m.cor(LATAO, { mat: 'metal' });
        m.em({ p: [.42, 1.04, .0], r: [0, PI / 2, 0] }, () => aro(m, [0, 0, 0], .075, .016, { seg: 10, lados: 5 })); });
    return m;
  };
  Reg.bicho.grifo = veic({ nome: 'Grifo', modelo: 'grifo', veiculo: 'grifo', w: .75, h: 2.3, hp: 300, vel: 5.5, def: 8, som: 'grifo', elem: 'vento',
      saque: [['pena_grifo', 1, 1, 3]], assento: [0, 2.0, .06], assentoOsso: 'peito', comp: { tipo: 'manada', visao: 14, medo: .3, veiculo: 1 },
      golpes: [{ nome: 'garra', tipo: 'corpo', alc: 3, dano: 24, prep: .35, dur: .25, rec: .4, cd: 1.6 }],
      nasce: { dims: ['auren'], biomas: ['pilares'], dia: 1, peso: 1, grupo: [1, 2], max: 2 },
    anima(e, p, t) {
      const g = F.golpe(e), voa = e.est === 'voa' || (e.voando && e.est !== 'parado'), v = clamp(F.mola(e, 'voo', voa ? 1 : 0, 40, 12), 0, 1),
          q = voa ? { ka: 0, g: 0, f: 0 } : F.anda4(e, p, t, { perna: 1.3, vel: 3.8, amp: .42 }), k = 1 - q.ka; if (voa) e._rk = 0;
      F.vida(e, p, t, k * (1 - v * .6)); F.inclina(e, p, .07); const vh = Math.hypot(e.vx, e.vz),
          pl = sm(.05, .3, ruido.n2(t * .2, e.ph * 3)) * sm(3, 8, vh) * (1 - sm(.5, 3, e.vy || 0)),
          f = e._fv = (e._fv || 0) + clamp((e.idade || 0) - (e._tv || 0), 0, .1) * (5.4 + Math.max(0, e.vy || 0) * .3) * (1 - pl * .7); e._tv = e.idade || 0;
      const S = sin(f + .3 * sin(f)), A = 1 - pl * .85, ab = sm(.15, .75, v), w = clamp(e._w || 0, -1, 1);
      for (const [s, j] of [['D', 1], ['E', -1]]) {
        p.s('aR' + s, Math.max(.001, ab)).r('aR' + s, .1 * cos(f) * A, j * -(1 - ab) * .9, j * (S * .66 * A + .16)).r('aB' + s, 0, 0,
          j * (sin(f - .8) * .46 * A + .04)).r('aC' + s, 0, j * Math.max(0, cos(f)) * -.25 * A, j * (sin(f - 1.4) * .44 * A + pl * .12)).s('asaF' + s,
          Math.max(.001, 1 - sm(.1, .5, v))).r('asaF' + s, 0, 0, j * (sin(t * 1.6 + e.ph) * .015 + q.g * .06));
        p.soma('bF' + s, -.7 * v).soma('aF' + s, -.7 * v).soma('mF' + s, -.4 * v).soma('cT' + s, -1.0 * v).soma('aT' + s, .1 * v).soma('mT' + s, -.7 * v);
        const tw = Math.max(0, ruido.n2(t * 1.3, e.ph + j * 4) - .5); p.r('orelha' + s, -.25 * q.g - .3 * v, 0, j * tw * .5); }
      p.t('corpo', 0, p.D[p.i('corpo') * 3 + 1] - S * .2 * A * v, 0).soma('corpo', clamp((e.vy || 0) * .05, -.5, .5) * v, 0, w * .4 * v).soma('pescoco',
        -.35 * v).soma('cabeca', .3 * v);
      for (let i = 1; i < 5; i++) p.r('rb' + i, sin(t * 1.5 - i * .7) * .07 + v * .08 - q.g * .05, sin(t * 1.3 - i * .7 + e.ph) * .16);
      p.r('boca', -.4 * (g.arma + g.f)).soma('bFD', g.arma * .9 + g.f * .5).soma('aFD', -g.arma * 1.2 + g.f * .3).soma('peito', g.arma * .15 - g.f * .1);
      p.s('sela', e.semSela ? .001 : 1);
      if (e.est === 'dorme') { p.t('corpo', 0, -.95, 0);
        for (const s of ['D', 'E']) p.r('bF' + s, .9).r('aF' + s, -2.2).r('cT' + s, .9).r('aT' + s, -1.5).r('mT' + s, 1.1);
        p.r('pescoco', -.5, .6).r('cabeca', -.3, .5); } } });

  // ============================== moto a vapor ==============================
  Reg.modelo.moto_vapor = () => {
    const m = F.nova(), VM = 0xc8403e, VM2 = 0x7a2038;
    ossos(m, [['corpo', 'raiz', 0, .7, .2], ['rodaT', 'corpo', 0, .64, .82], ['garfo', 'corpo', 0, 1.1, -.72], ['rodaF', 'garfo', 0, .43, -1.18],
        ['manivela', 'corpo', 0, .6, .12], ['bielaD', 'corpo', .3, .66, -.3], ['bielaE', 'corpo', -.3, .66, -.3], ['ponteiro', 'garfo', 0, 1.26, -.62],
        ['valvula', 'corpo', 0, 1.12, -.36]]);
    m.usa('rodaT'); roda(m, [0, .64, .82], .64, .27, 9); m.em({ p: [.2, .64, .82], r: [0, PI / 2, 0] }, () => engrenagem(m, .26, .05, 14, cob));
    m.usa('rodaF'); roda(m, [0, .43, -1.18], .43, .17, 7);
    // caldeira deitada, com cintas, rebites e fornalha acesa
    m.usa('corpo'); m.em({ p: [0, .8, -.18], r: [PI / 2, 0, 0] },
      () => { torno(m, [[0, -.5], [.14, -.49], [.215, -.45], [.25, -.38], [.265, -.2], [.265, .28], [.25, .4], [.2, .47], [.12, .5]],
          { seg: 20, mat: 'metal', cor: (p, n) => mix(mix(COBRE2, COBRE, sm(-.6, .5, -n[2])), 0xffe0c0, sm(.75, 1, -n[2]) * .6) });
        for (const y of [-.33, -.02, .3]) torno(m, vivo([[.266, y - .03], [.285, y - .025], [.285, y + .025], [.266, y + .03]]),
          { seg: 20, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, -n[2])) }); m.cor([1, .5, .14], { emis: .95, contorno: 0 });
        m.tampa(0, -.502, 0, .12, 14, -1); m.cor(FERRO2, { mat: 'metal' }); for (const x of [-.07, 0, .07]) m.caixa(x, -.515, 0, .02, .02, .23);
        m.em({ p: [0, -.5, 0], r: [PI / 2, 0, 0] }, () => aro(m, [0, 0, 0], .13, .022, { seg: 16, lados: 6, mat: 'metal', cor: lat })); });
    rebites(m, anelPts(12, .272, (a, b) => [a, .8 + b, -.48]).concat(anelPts(12, .272, (a, b) => [a, .8 + b, .2])), .016);
    peca(m, [[.1, 0], [.1, .1], [.13, .13], [.13, .17], [.07, .22], [0, .24]], [0, 1.03, -.1], null, lat, { seg: 12 }); m.usa('valvula');
    aro(m, [0, 1.16, -.36], .055, .012, { seg: 12, lados: 5, mat: 'metal', cor: () => F.rgb(VM) });
    cano(m, [[0, 1.05, -.36], [0, 1.16, -.36]], .016, lat, { sub: 1 }); m.usa('corpo');
    // quadro
    m.dupla((s, X) => { m.usa('corpo'); cano(m, [[.05, 1.12, -.7], [.2, .74, -.58], [.23, .48, -.2], [.23, .44, .2], [.24, .56, .62], [.24, .64, .82]], .04,
          lat, { sub: 3 }); cano(m, [[.05, 1.1, -.66], [.13, 1.06, -.3], [.17, .98, .15], [.2, .96, .55], [.24, .72, .8]], .032, lat, { sub: 3 });
        peca(m, [[.075, -.03], [.075, .05], [.045, .07], [0, .07]], [.24, .64, .82], [0, 0, -PI / 2], cob, { seg: 10 });
      // cilindro, haste e escapes
      m.em({ p: [.33, .62, -.42], r: [PI / 2 - .08, 0, 0] }, () => torno(m, vivo([[0, -.2], [.07, -.2], [.095, -.16], [.095, .16], [.07, .2], [.04, .2]]),
          { seg: 12, mat: 'metal', cor: lat })); m.usa('biela' + X); cano(m, [[.33, .62, -.22], [.33, .615, .08]], .024, fer, { sub: 1 }); m.usa('corpo');
      for (let i = 0; i < 3; i++) { const y = .52 - i * .015, x = .27 + i * .062;
        cano(m, [[.24, .7 - i * .05, -.5 + i * .22, .03], [x + .06, .5 - i * .03, -.4 + i * .24, .036], [x + .03, .4 + i * .02, .1 + i * .1, .038],
            [x + .04, .46 + i * .07, .8, .042], [x + .06, .66 + i * .1, 1.28 + i * .05, .046], [x + .07, .74 + i * .11, 1.42 + i * .05, .066]], .04,
          i === 1 ? lat : cob, { sub: 3, seg: 8, bico: [0, 0] }); }
      // alforje
      m.cor(COURO); m.caixa(.36, .92, .98, .16, .3, .36, .05); m.cor(COURO2); m.caixa(.365, 1.01, .98, .175, .13, .375, .045); m.cor(LATAO, { mat: 'metal' });
      m.caixa(.455, .95, .9, .02, .05, .04, .008); m.caixa(.455, .95, 1.06, .02, .05, .04, .008);
      // garfo e guidão
      m.usa('garfo'); cano(m, [[.045, 1.16, -.7], [.115, .95, -.84], [.13, .68, -1.02], [.125, .43, -1.18]], .032, lat, { sub: 3 });
      peca(m, [[.05, -.03], [.05, .05], [0, .06]], [.12, .43, -1.18], [0, 0, -PI / 2], cob, { seg: 9 });
      cano(m, [[0, 1.22, -.68], [.16, 1.27, -.7], [.34, 1.3, -.56], [.46, 1.24, -.36]], .022, lat, { sub: 4 });
      loft(m, [[.42, 1.265, -.44, .034], [.49, 1.225, -.31, .036]], { n: 2, seg: 8, cor: () => F.rgb(COURO2) });
      cano(m, [[.33, 1.31, -.6], [.42, 1.3, -.56], [.47, 1.27, -.46]], .009, lat, { sub: 2, seg: 5 }); });
    m.usa('manivela'); m.em({ p: [.3, .6, .12], r: [0, PI / 2, 0] }, () => engrenagem(m, .15, .04, 10, lat));
    m.em({ p: [-.3, .6, .12], r: [0, PI / 2, 0] }, () => engrenagem(m, .15, .04, 10, lat));
    // tanque-lombo vermelho, selim, paralama
    m.usa('corpo'); loft(m, [[0, 1.1, -.62, .06, .05], [0, 1.12, -.5, .13, .1], [0, 1.1, -.2, .17, .12], [0, 1.03, .1, .13, .08], [0, .99, .24, .06, .04]],
      { n: 10, seg: 12, cor: (p, n) => mix(mix(VM2, VM, sm(-.5, .5, n[1])), 0xffb0a0, sm(.8, 1, n[1]) * .5) });
    for (const s of [-1, 1]) cano(m, [[s * .1, 1.17, -.5], [s * .14, 1.16, -.2], [s * .1, 1.09, .1]], .011, lat, { sub: 3, seg: 5 });
    peca(m, [[.045, 0], [.045, .025], [.02, .04], [0, .045]], [0, 1.215, -.3], [.05, 0, 0], lat, { seg: 10 });
    loft(m, [[0, 1.05, .18, .07, .04], [0, 1.03, .3, .14, .06], [0, 1.02, .48, .19, .06], [0, 1.07, .64, .19, .08], [0, 1.16, .74, .14, .07]],
      { n: 9, seg: 12, cor: (p, n) => mix(COURO, COURO2, sm(.1, -.6, n[1])) });
    for (const s of [-1, 1]) cano(m, [[s * .1, .98, .42], [s * .12, .9, .5], [s * .1, .84, .6]], .02, fer, { sub: 3 });
    m.em({ p: [0, .64, .82] },
      () => { folha(m, 4, 14, (u, v) => { const a = lerp(.35, 2.75, v), x = (u * 2 - 1) * .17, r = .7 + .035 * (1 - (u * 2 - 1) ** 2);
            return [x, sin(a) * r, cos(a) * r]; }, { traco: .6, cor: (p, n) => mix(VM2, VM, sm(0, .8, p[1])) });
        for (const s of [-1, 1]) { const q = [];
          for (let i = 0; i <= 12; i++) { const a = lerp(.35, 2.75, i / 12); q.push([s * .17, sin(a) * .7, cos(a) * .7]); }
          cano(m, q, .016, lat, { sub: 1, seg: 5 }); } }); m.cor([1, .22, .18], { emis: .8, contorno: 0 });
    bola(m, [0, .9, 1.5], [.06, .05, .035], { seg: 9 }); peca(m, [[.075, 0], [.075, .05], [.03, .08]], [0, .9, 1.43], [PI / 2, 0, 0], lat, { seg: 10 });
    // farol grande, painel e buzina
    m.usa('garfo'); m.em({ p: [0, 1.1, -.98], r: [-PI / 2, 0, 0] },
      () => torno(m, [[0, -.18], [.07, -.17], [.13, -.08], [.155, .03], [.17, .05], [.17, .085], [.15, .09]],
        { seg: 18, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, n[2])) })); m.cor(LUZ, { emis: 1, contorno: 0 });
    bola(m, [0, 1.1, -1.05], [.145, .145, .05], { seg: 16 }); cano(m, [[0, 1.16, -.72], [0, 1.1, -.84]], .03, lat, { sub: 1 });
    manometro(m, [0, 1.3, -.68], [.75, 0, 0], .07); m.cor(VIDRO, { mat: 'energia' });
    folha(m, 6, 3, (u, v) => { const x = u * 2 - 1; return [x * .2 * (1 - v * .25), 1.27 + v * .24, -.86 + x * x * .1 + v * .1]; });
    { const q = []; for (let i = 0; i <= 12; i++) { const k = i / 12, u = clamp((k - .2) / .6, 0, 1), v = k < .2 ? k / .2 : k > .8 ? (1 - k) / .2 : 1,
        x = u * 2 - 1; q.push([x * .2 * (1 - v * .25), 1.27 + v * .24, -.86 + x * x * .1 + v * .1]); } cano(m, q, .011, lat, { sub: 1, seg: 5 }); }
    return m;
  };
  Reg.bicho.moto_vapor = veic({ nome: 'Moto a vapor', modelo: 'moto_vapor', veiculo: 'moto_vapor', w: .55, h: 1.3, hp: 400, vel: 13, def: 10,
      assento: [0, 1.08, .46], assentoOsso: 'corpo', maos: [[.46, 1.25, -.38], [-.46, 1.25, -.38]], pes: [[.3, .5, .1], [-.3, .5, .1]],
      escape: [[.36, .76, 1.45], [-.36, .76, 1.45], [.42, .97, 1.54], [-.42, .97, 1.54]], farol: [0, 1.1, -1.12],
    anima(e, p, t, G) { const v = vel(e), g = giro(e, .64), d = dir(e), lig = e.montado || v > .2 ? 1 : 0, k = lig * (.35 + Math.min(1, v / 12));
      p.t('corpo', sin(t * 41) * .003 * k, sin(t * 47) * .006 * k + Math.abs(sin(g * .5)) * .008 * Math.min(1, v / 6), 0).r('corpo',
        clamp(-(e.acel || 0) * .02, -.12, .12), 0, d * Math.min(.42, v * .045)).r('garfo', 0, d * .5 / (1 + v * .12) + (lig ? 0 : .32)).r('rodaT',
        -g).r('rodaF', -g * .64 / .43).r('manivela', -g * 1.4).t('bielaD', 0, 0, sin(g * 1.4) * .07).t('bielaE', 0, 0, -sin(g * 1.4) * .07).r('valvula', 0,
        t * .3 * lig); if (!lig) p.soma('corpo', 0, 0, -.1);
      if (G && G.sky && G.sky.night > .15 && lig) F.luz(G, e.x - sin(e.yaw) * 5, e.y + 1, e.z - cos(e.yaw) * 5, 12, [2.2, 1.7, .9]); } });

  // ============================== mecha ==============================
  Reg.modelo.mecha = () => {
    const m = F.nova(), T1 = 0x3f9fae, T2 = 0x1f5a7a, B1 = 0xf2e6cc, B2 = 0xc09a7a;
    ossos(m, [['quadril', 'raiz', 0, 2.05, 0], ['corpo', 'quadril', 0, 2.3, 0], ['cabeca', 'corpo', 0, 3.55, -.75], ['coxa#', 'quadril', .52, 2.0, 0],
        ['canela#', 'coxa#', .62, 1.2, -.22], ['pe#', 'canela#', .62, .34, .12], ['ombro#', 'corpo', 1.12, 3.2, 0], ['braco#', 'ombro#', 1.42, 2.75, 0],
        ['garra1', 'bracoE', -1.62, 1.55, -.42], ['garra2', 'bracoE', -1.36, 1.55, -.42], ['garra3', 'bracoE', -1.49, 1.42, -.3],
        ['cano', 'bracoD', 1.5, 1.95, -.4], ['valv', 'corpo', .5, 3.2, .9], ['eng', 'corpo', 0, 2.55, .92], ['tampa1', 'corpo', .46, 4.35, .72],
        ['tampa2', 'corpo', -.46, 4.35, .72]]);
    const ver = (p, n) => mix(mix(T2, T1, sm(-.5, .5, n[1] - n[2] * .3)), 0xd0fff4, sm(.75, 1, n[1]) * .5),
        cre = (p, n) => mix(mix(B2, B1, sm(-.6, .3, n[1] - n[2] * .3)), 0xffffff, sm(.8, 1, n[1]) * .4);
    // tronco em barril, com cabine aberta em cima
    m.usa('corpo'); torno(m, [[0, 2.12], [.4, 2.14], [.62, 2.26], [.86, 2.62], [.95, 2.95], [.93, 3.2], [.86, 3.38], [.86, 3.38], [.74, 3.42], [.74, 3.42],
        [.68, 3.1], [.6, 2.96], [0, 2.94]], { seg: 24, achata: [1, .9], cor: (p, n, k) => k > 7 ? mix(COURO2, COURO, sm(-.5, .8, n[1])) : ver(p, n) });
    for (const [y, r] of [[2.4, .73], [3.3, .915]]) torno(m, vivo([[r - .02, y - .05], [r + .03, y - .045], [r + .03, y + .045], [r - .02, y + .05]]),
      { seg: 24, achata: [1, .9], mat: 'metal', cor: lat }); rebites(m, anelPts(18, .945, (a, b) => [a, 3.3, b * .9]), .028);
    m.em({ p: [0, 3.42, 0], r: [PI / 2, 0, 0], s: [1, .9, 1] }, () => aro(m, [0, 0, 0], .8, [.07, .06], { seg: 26, lados: 7, cor: () => F.rgb(COURO) }));
    // grade da fornalha no peito
    m.em({ p: [0, 2.82, -.875], r: [.1, 0, 0] }, () => { m.cor([1, .52, .16], { emis: .95, contorno: 0 });
        m.em({ r: [-PI / 2, 0, 0] }, () => m.tampa(0, .0, 0, .27, 20, 1));
        aro(m, [0, 0, -.02], .29, [.05, .06], { seg: 22, lados: 7, mat: 'metal', cor: lat }); m.cor(FERRO2, { mat: 'metal' });
        for (const y of [-.15, -.05, .05, .15]) m.caixa(0, y, -.03, Math.sqrt(.27 ** 2 - y * y) * 2, .035, .04, .01); });
    for (const s of [-1, 1]) { m.usa('corpo');
      m.em({ p: [s * .625, 2.98, -.665], r: [.04, s * -.72, 0] },
        () => { m.cor(B1); m.extruda([[-.17, .16], [.17, .16], [.13, -.2], [-.13, -.2]], .07, 0, 0, 0, { chanfro: .02 }); m.cor(LATAO, { mat: 'metal' });
          m.extruda([[0, .09], [.05, 0], [0, -.09], [-.05, 0]], .1); }); }
    // encosto, painel, alavancas
    loft(m, [[0, 3.0, .3, .36, .1], [0, 3.35, .42, .38, .1], [0, 3.72, .5, .33, .09], [0, 3.92, .52, .2, .07]],
      { n: 7, seg: 12, cima: [0, 0, -1], cor: (p, n) => mix(COURO, COURO2, sm(.1, .8, n[2])) });
    loft(m, [[0, 3.0, -.1, .34, .07], [0, 3.02, .2, .36, .08]], { n: 2, seg: 12, cor: () => F.rgb(COURO) });
    m.em({ p: [0, 3.42, -.6], r: [-.5, 0, 0] }, () => { m.cor(MAD2); m.caixa(0, 0, 0, .8, .05, .26, .03); });
    manometro(m, [-.2, 3.48, -.58], [1.05, 0, 0], .08); manometro(m, [0, 3.5, -.6], [1.05, 0, 0], .1); manometro(m, [.2, 3.48, -.58], [1.05, 0, 0], .08);
    for (const s of [-1, 1]) { cano(m, [[s * .42, 3.05, -.2], [s * .42, 3.4, -.3], [s * .4, 3.55, -.34]], .025, lat, { sub: 2 }); m.cor(0xe0483e);
      bola(m, [s * .4, 3.6, -.35], .055, { seg: 9 }); }
    // arco de proteção e farol
    cano(m, [[-.84, 3.4, .1], [-.86, 3.95, .28], [-.5, 4.42, .4], [0, 4.55, .42], [.5, 4.42, .4], [.86, 3.95, .28], [.84, 3.4, .1]], .055, lat, { sub: 3 });
    m.usa('cabeca'); for (const [x, y, r] of [[0, 3.62, .2], [-.36, 3.54, .11], [.36, 3.54, .11]]) {
      m.em({ p: [x, y, -.86], r: [-PI / 2, 0, 0] }, () => torno(m, [[0, -.2], [r * .6, -.18], [r * .95, 0], [r * 1.12, .04], [r * 1.12, .1], [r, .1]],
          { seg: 16, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, n[2])) })); m.cor(LUZ, { emis: 1, contorno: 0 });
      bola(m, [x, y, -.94], [r * .96, r * .96, r * .3], { seg: 14 }); }
    // mochila: caldeira dupla, chaminés, engrenagem
    m.usa('corpo'); m.dupla((s) => { peca(m, [[0, -.72], [.16, -.7], [.25, -.6], [.27, -.4], [.27, .4], [.25, .55], [.17, .64], [0, .66]], [.4, 2.95, .92],
          null, cob, { seg: 16 }); for (const y of [-.38, 0, .38]) peca(m, [[.272, -.03], [.295, -.025], [.295, .025], [.272, .03]], [.4, 2.95 + y, .92],
          null, lat, { seg: 16 }); cano(m, [[.46, 3.55, .86, .1], [.46, 3.85, .8, .085], [.46, 4.2, .72, .085], [.46, 4.32, .72, .12]], .09, cob,
          { sub: 3, seg: 10 }); torno(m, vivo([[.12, 4.28], [.145, 4.28], [.145, 4.37], [.1, 4.37]]), { p: [.46, 0, .72], seg: 12, mat: 'metal', cor: lat });
        cano(m, [[.66, 2.6, .8], [.98, 2.5, .5], [1.0, 2.75, .2]], .045, lat); }); m.usa('eng');
    m.em({ p: [0, 2.55, 1.02] }, () => engrenagem(m, .3, .07, 12)); m.usa('tampa1');
    peca(m, [[.13, 0], [.13, .025], [0, .05]], [.46, 4.375, .72], null, lat, { seg: 12 }); m.usa('tampa2');
    peca(m, [[.13, 0], [.13, .025], [0, .05]], [-.46, 4.375, .72], null, lat, { seg: 12 });
    // quadril e pernas
    m.usa('quadril'); torno(m, vivo([[.3, 1.8], [.42, 1.86], [.46, 2.1], [.34, 2.24]]), { seg: 16, mat: 'metal', cor: fer });
    m.em({ p: [0, 2.0, 0], r: [0, 0, PI / 2] },
      () => torno(m, vivo([[.17, -.62], [.2, -.6], [.2, .6], [.17, .62]]), { seg: 14, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, n[0])) }));
    m.dupla((s, X) => {
      m.usa('coxa' + X); m.em({ p: [.62, 2.0, 0], r: [0, 0, -PI / 2] },
        () => torno(m, vivo([[0, -.08], [.27, -.08], [.31, -.03], [.31, .16], [.24, .22], [0, .22]]),
          { seg: 18, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, -n[0])) }));
      loft(m, [[.6, 1.92, -.02, .22, .27], [.63, 1.6, -.12, .24, .28], [.63, 1.26, -.21, .19, .22]], { n: 6, seg: 12, quad: 3, cima: [0, 0, -1], cor: ver });
      cano(m, [[.42, 1.8, .2], [.46, 1.2, .12]], .05, fer, { sub: 1 }); cano(m, [[.42, 1.62, .18], [.46, 1.25, .13]], .075, lat, { sub: 1 });
      m.usa('canela' + X); m.em({ p: [.62, 1.2, -.22], r: [0, 0, PI / 2] }, () => torno(m, vivo([[.12, -.27], [.19, -.25], [.19, .25], [.12, .27]]),
          { seg: 14, mat: 'metal', cor: (p, n) => mix(COBRE2, COBRE, sm(-.6, .4, n[0])) }));
      loft(m, [[.62, 1.12, -.2, .17, .2], [.62, .9, -.1, .27, .33], [.62, .6, .04, .28, .33], [.62, .36, .12, .2, .24]],
        { n: 7, seg: 12, quad: 3.2, cima: [0, 0, -1], cor: cre });
      m.em({ p: [.62, .8, -.4], r: [-.3, 0, 0] },
        () => { m.cor(LATAO, { mat: 'metal' }); m.extruda([[0, .2], [.11, .06], [.07, -.16], [-.07, -.16], [-.11, .06]], .06, 0, 0, 0, { chanfro: .02 }); });
      cano(m, [[.62, .55, .42], [.62, .95, .22]], .055, fer, { sub: 1 });
      peca(m, [[.12, -.03], [.12, .05], [.05, .08], [0, .08]], [.62, .62, .4], [PI / 2 - .4, 0, 0], lat, { seg: 10 });
      m.usa('pe' + X); m.em({ p: [.62, .34, .12], r: [0, 0, PI / 2] },
        () => torno(m, vivo([[.1, -.22], [.15, -.2], [.15, .2], [.1, .22]]), { seg: 12, mat: 'metal', cor: lat }));
      loft(m, [[.62, .24, .42, .26, .16, .22], [.62, .25, .1, .34, .2, .23], [.62, .2, -.3, .36, .15, .19], [.62, .13, -.62, .3, .07, .12]],
        { n: 7, seg: 12, quad: 3.4, bico: [.4, .4], cor: ver }); m.cor(LATAO, { mat: 'metal' }); m.caixa(.62, .1, -.68, .5, .13, .12, .04);
      m.usa('ombro' + X); bola(m, [1.12, 3.2, 0], [.2, .24, .24], { seg: 12, mat: 'metal', cor: fer });
      m.em({ p: [1.32, 3.28, 0], r: [0, 0, -.35] },
        () => { torno(m, [[.5, -.22], [.52, -.16], [.47, .06], [.34, .24], [.16, .33], [0, .35]], { seg: 20, achata: [.86, 1], cor: ver });
          torno(m, vivo([[.5, -.25], [.545, -.23], [.545, -.15], [.51, -.13]]), { seg: 20, achata: [.86, 1], mat: 'metal', cor: lat }); });
      rebites(m, [...Array(7)].map((_, i) => { const a = i / 6 * PI - PI / 2; return [1.36 + cos(a) * .4, 3.2 - cos(a) * .12, sin(a) * -.5]; }), .03);
      cano(m, [[1.36, 3.1, 0], [1.42, 2.75, 0]], .11, fer, { sub: 1 });
      m.usa('braco' + X); m.em({ p: [1.42, 2.72, 0], r: [0, 0, PI / 2] },
        () => torno(m, vivo([[.13, -.2], [.19, -.18], [.19, .18], [.13, .2]]),
          { seg: 14, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, n[0])) })); });
    // braço direito: canhão rotativo
    m.usa('bracoD'); loft(m, [[1.44, 2.66, -.02, .2, .22], [1.48, 2.36, -.12, .31, .33], [1.5, 2.05, -.24, .33, .33], [1.5, 1.86, -.32, .24, .26]],
      { n: 7, seg: 13, quad: 2.8, cima: [0, 0, -1], cor: cre });
    m.em({ p: [1.5, 2.0, -.3], r: [-PI / 2 + .35, 0, 0] }, () => torno(m, vivo([[.28, -.2], [.34, -.17], [.34, .16], [.26, .22], [.12, .22]]),
        { seg: 18, mat: 'metal', cor: lat })); m.usa('cano');
    m.em({ p: [1.5, 2.0, -.3], r: [-PI / 2 + .35, 0, 0] },
      () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU;
          m.em({ p: [cos(a) * .165, .2, sin(a) * .165] }, () => torno(m, vivo([[.05, 0], [.05, .82], [.07, .84], [.07, .95], [.045, .95], [.035, .8]]),
              { seg: 8, mat: 'metal', cor: fer })); } torno(m, vivo([[.2, .55], [.25, .56], [.25, .66], [.2, .67]]), { seg: 16, mat: 'metal', cor: lat });
        m.cor([1, .6, .25], { emis: .8, contorno: 0 }); bola(m, [0, .3, 0], [.07, .3, .07], { seg: 8 }); });
    // braço esquerdo: garra
    m.usa('bracoE'); loft(m, [[-1.44, 2.66, -.02, .2, .22], [-1.48, 2.36, -.1, .33, .35], [-1.5, 2.0, -.24, .35, .36], [-1.49, 1.72, -.35, .25, .27]],
      { n: 7, seg: 13, quad: 2.8, cima: [0, 0, -1], cor: ver });
    m.em({ p: [-1.49, 1.68, -.36], r: [.28, 0, 0] },
      () => torno(m, vivo([[.2, -.14], [.27, -.1], [.27, .1], [.18, .14]]), { seg: 16, mat: 'metal', cor: lat }));
    for (const [n, x, z, a] of [['garra1', -1.66, -.5, -.6], ['garra2', -1.32, -.5, .6], ['garra3', -1.49, -.2, PI]]) { m.usa(n);
      const dx = -sin(a) * -1, dz = -cos(a);
      loft(m, [[x, 1.62, z, .09, .1], [x + dx * -.16, 1.4, z + dz * .14, .095, .1], [x + dx * -.14, 1.12, z + dz * .12, .07, .08],
          [x + dx * .02, .9, z + dz * -.02, .02, .025]],
        { n: 7, seg: 8, quad: 3, cima: [dx, 0, dz], mat: 'metal', cor: (p, n, t) => mix(lat(p, n), 0xfff2d0, t * .4) }); }
    return m;
  };
  Reg.bicho.mecha = veic({ nome: 'Autômato pilotável', modelo: 'mecha', veiculo: 'mecha', w: 1.1, h: 4.4, hp: 900, vel: 4.6, def: 30, dano: 46, step: 1.3,
      assento: [0, 3.12, .08], assentoOsso: 'corpo', maos: [[.4, 3.6, -.35], [-.4, 3.6, -.35]], escape: [[.46, 4.45, .72], [-.46, 4.45, .72]],
      farol: [0, 3.62, -1.0], boca: { osso: 'cano', p: [1.5, 2.3, -1.25] },
      golpes: [{ nome: 'garra', tipo: 'corpo', alc: 4, dano: 60, prep: .35, dur: .25, rec: .45, cd: 1, raio: 2.4 },
        { nome: 'canhao', tipo: 'projetil', alc: 40, dano: 34, prep: .18, dur: .12, rec: .15, cd: .3, elem: 'fogo', vel: 40, raio: .7 },
        { nome: 'pisao', tipo: 'area', alc: 5, dano: 70, prep: .6, dur: .3, rec: .6, cd: 6, raio: 5, elem: 'terra' }],
    anima(e, p, t, G) { const g = F.golpe(e), r = F.ritmo(e, 3.4), ka = Math.min(1, r), an = e.andou || 0;
      e._f = (e._f || 0) + (an - (e._an ?? an)) / 3.3 * TAU; e._an = an; const f = e._f, lig = e.montado || ka > .05 || e.est === 'ataque' ? 1 : 0,
      tr = sin(t * 43) * .004 * lig, pt = Math.pow(Math.abs(cos(f)), .7);
      p.t('quadril', sin(f) * .07 * ka, -.04 - pt * .1 * ka + (lig ? 0 : -.18), 0).r('quadril', 0, sin(f) * .1 * ka, -sin(f) * .04 * ka).r('corpo',
        -.05 * ka + (lig ? 0 : -.1), -sin(f) * .16 * ka, sin(f) * .03 * ka).t('corpo', 0, tr + sin(t * 1.8) * .012, 0);
      for (const [s, j] of [['D', 0], ['E', PI]]) { const q = f + j, l = Math.max(0, -sin(q)) * ka, a = cos(q) * .42 * ka, b = lig ? 0 : .22;
        p.r('coxa' + s, a + l * .4 + b).r('canela' + s, -l * .85 - b * 1.7).r('pe' + s, -a * .8 + l * .35 + b * .75);
        p.r('ombro' + s, -cos(q) * .22 * ka - .05, 0, (s === 'D' ? 1 : -1) * .04).r('braco' + s, .1 + l * .08); }
      const ab = g.nome === 'garra' ? g.a * (1 - sm(.3, .7, g.dur)) * (1 - g.r) : .15 + sin(t * .9) * .04;
      p.r('garra1', 0, 0, -ab * .8).r('garra2', 0, 0, ab * .8).r('garra3', -ab * .8);
      if (g.nome === 'garra') { p.soma('corpo', g.arma * .05 - g.f * .15, -g.arma * .5 + g.f * .55).soma('ombroE', -g.arma * .5 + g.f * 1.5).soma('bracoE',
          g.arma * .9 + g.f * .1); } if (e.mira !== undefined || g.nome === 'canhao') { p.r('ombroD', 1.0 + (e.mira || 0)).r('bracoD', .28);
        const c = g.nome === 'canhao' ? g.i * (1 - g.r) : 0; p.t('bracoD', 0, 0, c * .18); e._tiro = (e._tiro || 0) + (g.nome === 'canhao' ? .45 : .03); }
      p.em; const M = p.i('cano'); if (M >= 0) { const c = e._tiro || 0; p.r('cano', 0, 0, 0); e._cn = c; }
      if (g.nome === 'pisao') { p.soma('coxaD', g.arma * 1.1 - g.f * .1).soma('canelaD', -g.arma * 1.0); p.t('quadril', 0, -g.f * .2 + g.arma * .05, 0); }
      p.r('eng', 0, 0, t * (lig ? 1.4 + ka * 3 : 0)).r('valv', 0, 0, t); const ch = lig ? Math.max(0, sin(t * (5 + ka * 5))) : 0;
      p.r('tampa1', 0, 0, -ch * .7).r('tampa2', 0, 0, Math.max(0, sin(t * (5 + ka * 5) + 2)) * .7 * lig);
      if (G && lig && G.sky && G.sky.night > .15) F.luz(G, e.x - sin(e.yaw) * 6, e.y + 2.5, e.z - cos(e.yaw) * 6, 14, [2.2, 1.7, .9]); } });

  // ============================== planador ==============================
  Reg.modelo.planador = () => {
    const m = F.nova(), L1 = 0xfff2dc, L2 = 0xff7a5c, L3 = 0x3f78d8;
    ossos(m, [['corpo', 'raiz', 0, 1.42, .16], ['asa#', 'corpo', .08, 1.62, .2], ['ponta#', 'asa#', 1.15, 1.72, .24]]); m.usa('corpo');
    cano(m, [[-.12, 1.2, .17], [-.1, 1.5, .2], [0, 1.66, .2], [.1, 1.5, .2], [.12, 1.2, .17]], .022, lat);
    peca(m, [[.075, -.03], [.09, 0], [.075, .04], [.03, .06], [0, .06]], [0, 1.45, .22], [PI / 2, 0, 0], lat);
    for (const s of [-1, 1]) cano(m, [[s * .1, 1.55, .17], [s * .15, 1.6, .02], [s * .15, 1.45, -.14], [s * .13, 1.2, .0], [s * .12, 1.2, .16]], .016,
      () => F.rgb(COURO2), { mat: 'pano' });
    m.dupla((s, X) => { const A = curva([[.06, 1.6, .16], [.6, 1.74, -.06], [1.2, 1.78, .0], [1.95, 1.7, .3]]),
        B = curva([[.08, 1.56, 1.0], [.6, 1.66, 1.12], [1.15, 1.69, 1.0], [1.95, 1.7, .34]]), os = u => (u < .58 ? 'asa' : 'ponta') + X;
        for (let g = 0; g < 6; g++) folha(m, 3, 6, (u0, v) => { const u = (g + u0) / 6, a = A(u), b = B(u), k = v * (1 - .1 * Math.abs(sin(u * PI * 3)) * v),
            q = [0, 1, 2].map(i => lerp(a[i], b[i], k)); q[1] += sin(PI * v) * .07 + .025 * sin(PI * u0) * sin(PI * v); return q; },
          { osso: u0 => os((g + u0) / 6), traco: .6, cor: (p, n, u0, v) => v > .8 ? F.rgb(L3) : mix(g % 2 ? L1 : L2, 0xffffff, v * .15) });
        cano(m, [0, .2, .4, .6, .8, 1].map(u => A(u)), .02, lat, { osso: t => os(t) });
        for (const u of [.0, .333, .667]) { const a = A(u), b = B(u);
          cano(m, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .075, (a[2] + b[2]) / 2], b], .013, lat, { sub: 3, seg: 5, osso: os(u + .01) }); }
        tufo(m, [1.93, 1.7, .32], [2.05, 1.72, .4], [2.12, 1.66, .62], [.03, .01], { n: 4, seg: 4, osso: 'ponta' + X, c1: L3, c2: L2 }); }); return m;
  };
  Reg.bicho.planador = veic({ nome: 'Planador de lona', modelo: 'planador', veiculo: 'planador', w: .5, h: 1.9, hp: 50, vel: 9, voa: 1, costas: 1, longe: 160,
      anima(e, p, t) { const v = Math.min(1, vel(e) / 9), k = e.aberto === undefined ? 1 : e.aberto;
        for (const [s, j] of [['D', 1], ['E', -1]]) p.r('asa' + s, 0, j * -(1 - k) * 1.25, j * (sin(t * 5.3) * .025 * v + .06 - (1 - k) * .5)).r('ponta' + s,
          sin(t * 9 + j) * .03 * v, j * -(1 - k) * .6, j * (sin(t * 6.1 + 1) * .05 * v)).s('asa' + s, lerp(.45, 1, k), 1, lerp(.7, 1, k)); } });
  F.pecas = { metal, lat, cob, fer, cano, vivo, peca, rebites, anelPts, engrenagem, roda, lanterna, manometro, veic, giro, vel, dir,
    C: { LATAO, LATAO2, COBRE, COBRE2, FERRO, FERRO2, COURO, COURO2, MAD, MAD2, LUZ, VIDRO } };
})();

(() => {
  // ============================== aeronave, carroça e trem ==============================
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, curva, ruido, ossos } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos, { lat, cob, fer, cano, vivo, peca, rebites, anelPts, engrenagem, roda, lanterna, manometro, veic, giro, vel, dir,
    C } = F.pecas, { LATAO, LATAO2, COBRE, COBRE2, FERRO2, COURO, COURO2, MAD, MAD2, LUZ, VIDRO } = C;
  const ripa = (c1, c2, i) => mix(c1, c2, [.1, .45, .25, .6, .05, .35, .7, .2][((i % 8) + 8) % 8]);

  // ---------- aeronave ----------  casco de -10 a 9 em z; convés plano em y = 2.62
  const CASCO = [[-10, .04, 3.1, 4.7], [-8.9, .85, 1.75, 4.2], [-6.6, 1.75, .8, 3.75], [-3, 2.4, .2, 3.45], [1, 2.6, .05, 3.4], [4.6, 2.5, .3, 3.45],
    [7, 2.2, .95, 3.7], [8.8, 1.75, 1.75, 4.0]], SC = curva(CASCO), CY = 2.62;
  const zt = z => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; SC(c)[0] < z ? a = c : b = c; } return a; },
      lado = (t, q, fora = 0) => { const [z, B, K, G] = SC(t), x = B * Math.pow(1 - Math.pow(1 - q, 2.3), .62), y = K + (G - K) * Math.pow(q, 1.25);
    return [x + fora, y, z]; }, larg = z => { const t = zt(z), [, B, K, G] = SC(t), q = Math.pow(clamp((CY - K) / (G - K), 0, 1), 1 / 1.25);
    return B * Math.pow(1 - Math.pow(1 - q, 2.3), .62); };
  Reg.modelo.aeronave = () => {
    const m = F.nova(), CR = 0xfff0d6, CO = 0xe8574a, AZ = 0x2f7f9c, AZ2 = 0x8fe0dc;
    ossos(m, [['corpo', 'raiz', 0, 2.6, 0], ['balao', 'corpo', 0, 6.4, 0], ['heliceD', 'corpo', 4.75, 3.1, 4.55], ['heliceE', 'corpo', -4.75, 3.1, 4.55],
        ['heliceT', 'corpo', 0, 2.1, 9.55], ['vela#', 'corpo', 2.45, 3.0, -2.2], ['velb#', 'vela#', 4.7, 3.5, -1.4], ['leme', 'corpo', 0, 3.2, 9.1],
        ['timao', 'corpo', 0, 3.72, 5.3], ['band1', 'corpo', 0, 5.3, -13], ['band2', 'band1', 0, 5.3, -12.2], ['fita#', 'balao', 0, 10.6, 9.6],
        ['lamp#', 'corpo', 1.9, 6.0, -5.2], ['volante', 'corpo', 1.05, 3.4, 2.1], ['ancora', 'corpo', 1.35, 2.9, -7.6]]);
    m.usa('corpo');
    // casco em tábuas trincadas
    const NQ = 8; m.dupla(() => { for (let i = 0; i < NQ; i++) { const c = ripa(MAD, MAD2, i * 3 + 1), topo = i === NQ - 1;
          folha(m, 18, 2, (u, v) => lado(u, lerp(i / NQ, (i + 1) / NQ, v), .02 + (1 - v) * .045),
            { traco: .7, cor: (p, n, u, v) => mix(topo ? mix(CO, 0x9a2a3c, .3) : mix(c, 0x4a2c4a, sm(1.6, .1, p[1]) * .45), 0xffd9a0, topo ? 0 : v * .12) });
          } folha(m, 22, 3, (u, v) => { const [z, B, K, G] = SC(u), q = lado(u, 1), y = lerp(G, CY - .1, v), l = larg(z);
            return [Math.max(.02, lerp(q[0] - .14, l - .12, v)), y, z]; }, { cor: (p, n, u, v) => mix(MAD2, MAD, .6 - v * .5) }); const r = [];
        for (let i = 0; i <= 20; i++) r.push(lado(i / 20, 1, -.04)); cano(m, r.map(p => [p[0], p[1] + .04, p[2], .11, .075]), .1, lat, { sub: 1, seg: 7 });
      for (let i = 0; i < 9; i++) { const t = .16 + i * .09, q = lado(t, 1, -.06); m.cor(LATAO, { mat: 'metal' });
        peca(m, [[.05, 0], [.035, .1], [.03, .38], [.06, .42], [.05, .5], [0, .54]], q, null, lat, { seg: 7 }); } const c2 = [];
      for (let i = 0; i <= 16; i++) { const q = lado(.16 + i / 16 * .72, 1, -.06); c2.push([q[0], q[1] + .44 - Math.abs(sin(i / 2 * PI)) * .07, q[2]]); }
      cano(m, c2, .022, () => F.rgb(0xe8c890), { sub: 1, seg: 5, mat: 'pano' });
      // faixa de latão com rebites e vigias acesas
      const f = []; for (let i = 0; i <= 16; i++) f.push([...lado(.1 + i / 16 * .88, .8, .045), .035, .07]); cano(m, f, .05, lat, { sub: 1, seg: 6 });
      for (const t of [.34, .45, .56, .67]) { const q = lado(t, .58, .03), n = [1, -.28, 0], l = Math.hypot(1, .28);
        m.em({ p: q, r: [.27, -PI / 2, 0] },
          () => { m.em({ s: [1, 1, 1] }, () => { aro(m, [0, 0, 0], .2, [.055, .07], { seg: 16, lados: 7, mat: 'metal', cor: lat });
                m.cor(LUZ, { emis: .9, contorno: 0 }); bola(m, [0, 0, 0], [.17, .17, .05], { seg: 12 }); }); }); } });
    // popa: espelho, janelas, camarote
    { const B = [], t = 1; for (let i = 0; i <= 8; i++) B.push(lado(t, i / 8)); const L = B.concat(B.slice(1).reverse().map(p => [-p[0], p[1], p[2]]));
      const i0 = F.marca(m); m.cor(MAD); m.extruda(L.map(p => [p[0], p[1]]), .12, 0, 0, 8.8);
      F.pinta(m, i0, p => mix(MAD2, mix(CO, 0x9a2a3c, .3), sm(3.2, 3.3, p[1]))); }
    // quilha e roda de proa
    { const k = []; for (let i = 0; i <= 16; i++) { const [z, B, K] = SC(i / 16); k.push([0, K - .03, z, .09, .13]); }
      cano(m, [[0, 4.75, -10.15, .1, .14], ...k], .1, () => F.rgb(MAD2), { sub: 1, seg: 6, mat: 'pano' }); }
    // convés
    for (let i = -5; i < 5; i++) folha(m, 1, 14, (u, v) => { const z = lerp(-8.3, 8.75, v), l = larg(z) - .1;
        return [lerp(i, i + 1, u) / 5 * l, CY + (z > 6.85 ? 0 : 0), z]; }, { cor: () => ripa(0xe0ac78, 0xb9805c, i * 5 + 40) });
    m.cor(LATAO, { mat: 'metal' });
    m.em({ p: [0, CY + .012, -2.6], r: [-PI / 2, 0, 0] }, () => { aro(m, [0, 0, 0], .95, [.05, .02], { seg: 28, lados: 5, mat: 'metal', cor: lat });
        for (let i = 0; i < 8; i++) m.em({ r: [0, 0, i * PI / 4] }, () => m.extruda([[-.09, .12], [0, i % 2 ? .5 : .86], [.09, .12]], .02)); });
    // camarote de popa com janelas acesas e telhado azul
    loft(m, [[0, 3.35, 6.95, 1.62, .78], [0, 3.35, 8.7, 1.4, .78]],
      { n: 4, reto: 1, seg: 20, quad: 7, bico: [0, 0], cor: (p, n) => mix(ripa(MAD, MAD2, Math.floor(p[1] * 4)), 0xffe6c0, n[1] > .7 ? .2 : 0) });
    loft(m, [[0, 4.12, 6.75, 1.85, .34, .05], [0, 4.12, 7.8, 1.75, .36, .05], [0, 4.12, 9.0, 1.55, .3, .05]],
      { n: 5, seg: 16, bico: [0, 0], cor: (p, n) => mix(AZ, 0x1c4a70, (Math.floor(p[2] * 5) % 2 + 2) % 2 * .35) });
    for (const x of [-.95, .95]) { m.cor(LUZ, { emis: .85, contorno: 0 }); m.caixa(x, 3.5, 6.93, .5, .5, .06, .02); m.cor(LATAO, { mat: 'metal' });
      m.caixa(x, 3.5, 6.9, .04, .5, .05); m.caixa(x, 3.5, 6.9, .5, .04, .05);
      aro(m, [x, 3.5, 6.9], .33, .035, { seg: 4, lados: 5, arco: [PI / 4, PI / 4 + TAU], mat: 'metal', cor: lat }); } m.cor(COURO2);
    m.caixa(0, 3.32, 6.92, .72, 1.4, .08, .02); m.cor(LATAO, { mat: 'metal' }); bola(m, [.24, 3.3, 6.86], .045, { seg: 7 });
    for (const x of [-.8, 0, .8]) { m.cor(LUZ, { emis: .85, contorno: 0 }); m.caixa(x, 3.5, 8.88, .5, .55, .06, .02);
      m.em({ p: [x, 3.5, 8.92] }, () => aro(m, [0, 0, 0], .36, .04, { seg: 4, lados: 5, arco: [PI / 4, PI / 4 + TAU], mat: 'metal', cor: lat })); }
    // timão e bússola
    peca(m, [[.2, 0], [.2, .06], [.09, .14], [.07, .9], [.13, .98], [0, 1.0]], [0, CY, 5.42], null, lat, { seg: 12 }); m.usa('timao');
    m.em({ p: [0, 3.72, 5.55] }, () => { aro(m, [0, 0, 0], .4, .04, { seg: 24, lados: 7, cor: () => F.rgb(MAD) });
        aro(m, [0, 0, 0], .33, [.014, .03], { seg: 20, lados: 5, mat: 'metal', cor: lat });
        for (let i = 0; i < 8; i++) m.em({ r: [0, 0, i * PI / 4] }, () => peca(m, [[.02, .06], [.028, .2], [.02, .36], [.028, .44], [.03, .54], [0, .57]],
            [0, 0, 0], null, () => F.rgb(MAD2), { seg: 6, mat: 'pano' }));
        peca(m, [[.09, -.05], [.09, .05], [.04, .08], [0, .08]], [0, 0, 0], [PI / 2, 0, 0], lat, { seg: 10 }); }); m.usa('corpo');
    manometro(m, [.52, 3.45, 5.3], [.8, 0, 0], .14); cano(m, [[.52, CY, 5.3], [.52, 3.42, 5.32]], .04, lat, { sub: 1 });
    manometro(m, [-.52, 3.45, 5.3], [.8, 0, 0], .14); cano(m, [[-.52, CY, 5.3], [-.52, 3.42, 5.32]], .04, lat, { sub: 1 });
    // casa de máquinas: caldeira, engrenagens e chaminé
    m.em({ p: [0, 3.25, 1.9], r: [PI / 2, 0, 0] },
      () => { torno(m, [[0, -1.0], [.3, -.98], [.5, -.85], [.55, -.6], [.55, .6], [.5, .85], [.3, .98], [0, 1.0]],
          { seg: 20, mat: 'metal', cor: (p, n) => mix(mix(COBRE2, COBRE, sm(-.6, .5, -n[2])), 0xffe0c0, sm(.75, 1, -n[2]) * .5) });
        for (const y of [-.55, 0, .55]) torno(m, vivo([[.55, y - .05], [.6, y - .04], [.6, y + .04], [.55, y + .05]]),
          { seg: 20, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, -n[2])) }); m.cor([1, .5, .14], { emis: .95, contorno: 0 });
        m.tampa(0, -1.002, 0, .24, 16, -1);
        m.em({ p: [0, -1.0, 0], r: [PI / 2, 0, 0] }, () => aro(m, [0, 0, 0], .27, .05, { seg: 18, lados: 6, mat: 'metal', cor: lat })); });
    m.cor(FERRO2, { mat: 'metal' }); for (const z of [1.3, 2.5]) m.caixa(0, 2.75, z, .9, .3, .16, .04);
    cano(m, [[0, 3.7, 2.5, .17], [0, 4.4, 2.5, .15], [0, 5.0, 2.62, .15], [0, 5.35, 2.95, .16], [0, 5.5, 3.5, .2], [0, 5.52, 3.7, .26]], .15, cob,
      { sub: 3, seg: 12 }); peca(m, [[.2, 0], [.2, .1], [.16, .14]], [0, 4.2, 2.5], null, lat, { seg: 12 }); m.usa('volante');
    m.em({ p: [.68, 3.4, 2.1], r: [0, PI / 2, 0] }, () => engrenagem(m, .5, .09, 16)); m.usa('corpo');
    m.em({ p: [-.66, 3.55, 1.6], r: [0, PI / 2, 0] }, () => engrenagem(m, .3, .08, 11, cob));
    // carga e bancos
    for (const [x, z, s, a] of [[-1.45, -4.6, .55, .2], [-1.3, -3.9, .42, -.3], [1.5, 3.9, .5, .1]]) m.em({ p: [x, CY + s / 2, z], r: [0, a, 0] },
      () => { m.cor(ripa(MAD, MAD2, z * 7 | 0)); m.caixa(0, 0, 0, s, s, s, .02); m.cor(MAD2);
        for (const q of [-1, 1]) { m.caixa(0, q * s * .42, 0, s * 1.06, s * .13, s * 1.06, .015); } });
    for (const [x, z] of [[1.5, -4.6], [1.35, -5.3], [-1.6, 4.0]]) torno(m, [[.2, 0], [.27, .2], [.28, .35], [.2, .62], [.2, .62], [0, .62]],
      { p: [x, CY, z], seg: 12, cor: (p, n) => Math.abs(p[1] - CY - .31) > .26 ? mix(LATAO, LATAO2, .2) : ripa(MAD, MAD2,
          Math.round(Math.atan2(n[2], n[0]) * 6 / PI) + 8) });
    // gurupés e figura de proa: ave dourada com cristal
    cano(m, [[0, 4.2, -8.6, .17], [0, 4.75, -10.6, .14], [0, 5.3, -13.1, .06]], .1, () => F.rgb(MAD2), { sub: 3, seg: 9, mat: 'pano' });
    m.em({ p: [0, 4.05, -10.45] },
      () => { loft(m, [[0, -.7, .35, .1, .1], [0, -.3, .1, .2, .22], [0, .1, -.12, .17, .18], [0, .38, -.3, .12, .13], [0, .42, -.5, .06, .07],
            [0, .34, -.72, .01, .01]], { n: 10, seg: 11, cima: [0, 0, -1], mat: 'metal', cor: lat });
        m.dupla(() => { for (let i = 0; i < 6; i++) pena(m, [.1, .0 - i * .07, .0], [.75 + i * .12 - i * i * .02, .95 - i * .27, .75 + i * .12], .13,
              { cima: [.7, .1, -.6], n: 5, arco: .08, c1: LATAO2, c2: LATAO, c3: 0xffe8a8, mat: 'metal', esp: .025 }); });
        m.cor([.45, .95, 1], { emis: .95, contorno: 0 });
        m.em({ p: [0, -.12, -.27] }, () => m.extruda([[0, .2], [.09, 0], [0, -.2], [-.09, 0]], .16, 0, 0, 0, { chanfro: .04 })); });
    // balão: 16 gomos estufados, arcos de latão, ponteiras
    m.usa('balao'); const BZ = -.4, BY = 10.7,
        perfil = curva([[0, -9.8], [1.2, -9.3], [2.35, -7.6], [3.15, -4.2], [3.4, -.4], [3.2, 3.4], [2.5, 6.8], [1.5, 9.0], [.5, 10.1]]), NG = 16;
    for (let g = 0; g < NG; g++) { const a0 = g / NG * TAU, da = TAU / NG, c = g % 2 ? CO : CR;
      folha(m, 4, 16, (u, v) => { const [r, z] = perfil(.03 + v * .95), a = a0 + u * da, k = 1 + .045 * sin(PI * u);
          return [cos(a) * r * k, BY + sin(a) * r * k, BZ + z]; },
        { traco: .6, cor: (p, n, u, v) => mix(mix(c, tom(c, .72), sm(.25, -.9, n[1]) * .7), 0xffffff, sm(.6, 1, n[1]) * .25) }); }
    for (const t of [.18, .38, .6, .8]) { const [r, z] = perfil(.03 + t * .95);
      aro(m, [0, BY, BZ + z], r * 1.035, [.06, .09], { seg: 32, lados: 5, mat: 'metal', cor: lat }); }
    m.em({ p: [0, BY, BZ - 9.2], r: [-PI / 2, 0, 0] }, () => torno(m, [[1.32, -.25], [1.1, .15], [.6, .5], [.18, .68], [.1, 1.1], [0, 1.3]],
        { seg: 20, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, n[2] * 1)) }));
    m.em({ p: [0, BY, BZ + 9.4], r: [PI / 2, 0, 0] },
      () => torno(m, [[1.25, -.45], [.95, .1], [.4, .5], [0, .7]], { seg: 20, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, -n[2])) }));
    m.dupla(() => { m.em({ p: [3.52, BY + .3, BZ - .6], r: [.0, PI / 2, 0] },
          () => { m.cor(LATAO, { mat: 'metal' }); aro(m, [0, 0, 0], 1.15, [.07, .07], { seg: 30, lados: 6, mat: 'metal', cor: lat }); const E = [];
            for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 2, r = i % 2 ? .3 : i % 4 ? .72 : 1.02; E.push([cos(a) * r, sin(a) * r]); }
            m.extruda(E, .12); m.cor([.45, .95, 1], { emis: .8, contorno: 0 }); bola(m, [0, 0, 0], [.2, .2, .14], { seg: 12 }); }); });
    // aletas da cauda
    for (const [x, y] of [[1, .15], [-1, .15], [0, 1], [0, -.85]]) { const h = Math.abs(y) > .5, S = (r, z) => [x * r, BY + y * r, BZ + z];
      const A = [S(1.95, 6.6), S(3.3, 7.6), S(4.3, 9.4), S(4.2, 11)], B = [S(1.0, 9.0), S(1.9, 9.8), S(3.1, 10.6), S(4.2, 11)];
      for (let i = 0; i < 3; i++) folha(m, 4, 4,
        (u, v) => { const a = A[i].map((q, k) => lerp(q, A[i + 1][k], v)), b = B[i].map((q, k) => lerp(q, B[i + 1][k], v)), w = u * (1 - .08 * sin(PI * v));
          return a.map((q, k) => lerp(q, b[k], w)); }, { traco: .6, cor: (p, n, u) => mix(i % 2 ? CR : CO, AZ, u > .8 ? 1 : 0) });
      cano(m, A, .055, lat, { sub: 3 }); for (let i = 1; i < 3; i++) cano(m, [A[i], B[i]], .035, lat, { sub: 1, seg: 5 }); }
    // cordame
    m.dupla(() => { for (const [t, z, zb, r] of [[.2, -6.4, -6.2, 1], [.34, -3.6, -3.4, 1], [.5, -.2, -.4, 1], [.66, 3.0, 2.8, 1], [.82, 5.9, 5.8, 1]]) {
          const q = lado(zt(z), 1, -.05), a = -.95, w = perfil(clamp((zb + 9.6) / 19.4, 0, 1)), B = [cos(a) * w[0] * 1.03, BY + sin(a) * w[0] * 1.03, zb];
          cano(m, [[q[0], q[1] + .1, q[2]], B], .03, () => F.rgb(0xe8cfa0), { sub: 1, seg: 5, mat: 'pano', osso: 'corpo' });
          cano(m, [[q[0], q[1] + .1, q[2]], [B[0] * .55, B[1] - .45, zb + 1.6]], .022, () => F.rgb(0xe8cfa0), { sub: 1, seg: 4, mat: 'pano', osso: 'corpo' });
          m.usa('corpo'); peca(m, [[.07, 0], [.09, .06], [.07, .14], [0, .16]], [q[0], q[1] + .05, q[2]], null, lat, { seg: 7 }); m.usa('balao'); } });
    // motores laterais com hélice, velas-barbatana
    m.dupla((s, X) => { m.usa('corpo'); cano(m, [[2.4, 2.4, 3.4], [3.6, 2.6, 3.5], [4.6, 3.05, 3.5]], .11, lat, { sub: 3 });
        cano(m, [[2.45, 3.2, 3.2], [3.6, 3.35, 3.4], [4.5, 3.2, 3.5]], .07, cob, { sub: 3 });
        m.em({ p: [4.75, 3.1, 3.6], r: [PI / 2, 0, 0] },
          () => { torno(m, [[0, -.95], [.2, -.9], [.38, -.7], [.46, -.35], [.46, .35], [.38, .68], [.2, .82], [0, .84]],
              { seg: 18, mat: 'metal', cor: (p, n) => mix(mix(0x1f5a7a, AZ, sm(-.6, .5, -n[2])), AZ2, sm(.75, 1, -n[2]) * .6) });
            for (const y of [-.36, .36]) torno(m, vivo([[.46, y - .05], [.51, y - .04], [.51, y + .04], [.46, y + .05]]),
              { seg: 18, mat: 'metal', cor: (p, n) => mix(LATAO2, LATAO, sm(-.6, .4, -n[2])) }); });
        cano(m, [[4.75, 3.5, 3.3], [4.95, 3.8, 3.4], [5.05, 3.85, 4.0, .08]], .08, cob, { sub: 3 });
        const pa = (o, c, R, n) => { m.usa(o); peca(m, [[.13, -.15], [.15, .05], [.08, .22], [0, .28]], c, [PI / 2, 0, 0], lat, { seg: 10 });
          for (let i = 0; i < n; i++) m.em({ p: c, r: [0, 0, i / n * TAU] },
            () => loft(m, [[0, .08, 0, .07, .04], [.03, R * .35, .03, .13, .03], [.02, R * .7, .06, .16, .025], [-.03, R * .96, .09, .09, .015]],
              { n: 6, seg: 6, cima: [.35, 0, 1], mat: 'metal', cor: (p, q, t) => mix(mix(MAD, MAD2, .3), LATAO, sm(.72, .8, t)) })); };
        pa('helice' + X, [4.75, 3.1, 4.6], 1.15, 4); if (s > 0) pa('heliceT', [0, 2.1, 9.6], 1.35, 4);
      // vela-barbatana de cinco varas
      const O = [2.45, 3.0, -2.2], V = [[5.4, 5.3, -3.3], [7.0, 4.75, -1.8], [7.5, 3.9, .1], [6.7, 3.2, 1.9], [4.6, 2.9, 2.8]];
      V.forEach((q, i) => cano(m, [O, [lerp(O[0], q[0], .55), lerp(O[1], q[1], .55) + .15, lerp(O[2], q[2], .55)], q], i ? .045 : .07, lat,
          { sub: 3, osso: t => t < .45 ? 'vela' + X : 'velb' + X }));
      for (let i = 0; i < 4; i++) folha(m, 4, 7, (u, v) => { const w = (.1 + v * .88) * (1 - .13 * sin(PI * u) * v), a = V[i], b = V[i + 1],
          q = [0, 1, 2].map(k => lerp(O[k], lerp(a[k], b[k], u), w)); q[1] += .15 * 4 * w * (1 - w) - .22 * sin(PI * u) * w; return q; },
        { traco: .5, osso: (u, v) => v < .45 ? 'vela' + X : 'velb' + X, cor: (p, n, u, v) => v > .84 ? mix(LATAO, 0xffffff, .2) : mix(i % 2 ? CR : AZ2,
            i % 2 ? 0xf0b8a0 : AZ, sm(.75, .1, v)) });
      m.usa('lamp' + X); cano(m, [[1.95, 6.35, -5.2], [1.95, 5.95, -5.2]], .015, lat, { sub: 1, seg: 4 }); lanterna(m, [1.95, 5.65, -5.2], .22);
      m.usa('corpo'); cano(m, [lado(zt(-5.2), 1, -.05), [2.25, 5.0, -5.2], [2.2, 6.2, -5.2], [1.95, 6.4, -5.2]], .035, lat, { sub: 3, seg: 6 });
      lanterna(m, [1.55, 4.75, 8.95], .2); cano(m, [[1.55, 4.1, 8.9], [1.55, 4.55, 8.95]], .035, lat, { sub: 1 });
      // fitas do balão
      folha(m, 1, 6, (u, v) => [s * 0 + .12 + v * .3, BY - .3 + (u - .5) * .3 * (1 - v * .4) - v * .2, BZ + 9.9 + v * 2.2],
        { osso: 'fita' + X, cor: (p, n, u, v) => mix(CO, 0xffb0a0, v) }); });
    // leme de lona
    m.usa('leme'); { const L = [[0, 3.0, 9.05], [0, 5.3, 9.3], [0, 5.0, 10.9], [0, 3.6, 11.2], [0, 2.95, 10.2]];
      for (let i = 1; i < 4; i++) folha(m, 3, 3, (u, v) => [0, 1, 2].map(k => lerp(L[0][k], lerp(L[i][k], L[i + 1][k], u), v)),
        { traco: .6, cor: (p, n, u, v) => v > .8 ? F.rgb(LATAO) : mix(i % 2 ? CR : CO, AZ, 0) });
      for (let i = 1; i < 5; i++) cano(m, [L[0], L[i]], .045, lat, { sub: 1, seg: 6 }); }
    // flâmula na proa
    folha(m, 1, 8, (u, v) => [0, 5.55 + (u - .5) * .5 * (1 - v), -13 + v * 1.9], { osso: (u, v) => v < .45 ? 'band1' : 'band2', cor: () => F.rgb(CO) });
    cano(m, [[0, 5.2, -13], [0, 5.9, -13.02]], .025, lat, { sub: 1, seg: 5, osso: 'corpo' });
    // âncora
    m.usa('ancora'); m.cor(FERRO2, { mat: 'metal' }); cano(m, [[1.42, 2.95, -7.6], [1.42, 1.9, -7.6]], .05, fer, { sub: 1 });
    m.em({ p: [1.42, 2.2, -7.6], r: [0, PI / 2, 0] },
      () => aro(m, [0, 0, 0], .36, .05, { arco: [PI * 1.1, PI * 1.9], seg: 9, lados: 6, mat: 'metal', cor: fer }));
    m.em({ p: [1.42, 3.05, -7.6], r: [0, PI / 2, 0] }, () => aro(m, [0, 0, 0], .1, .03, { seg: 10, lados: 5, mat: 'metal', cor: lat }));
    return m;
  };
  Reg.bicho.aeronave = veic({ nome: 'Aeronave', modelo: 'aeronave', veiculo: 'aeronave', w: 2.4, h: 4.6, step: 0, hp: 3000, vel: 14, def: 40, voa: 1,
      longe: 700, traco: .9, conves: { y: CY, x0: -2.2, x1: 2.2, z0: -6.4, z1: 6.75, larg }, assento: [0, CY, 6.1], assentoOsso: 'corpo',
      maos: [[.36, 3.85, 5.55], [-.36, 3.85, 5.55]], escape: [[0, 5.52, 3.75], [5.05, 3.85, 4.1], [-5.05, 3.85, 4.1]], farol: [0, 4.0, -10.9],
      luzes: [[1.95, 5.65, -5.2], [-1.95, 5.65, -5.2], [1.55, 4.75, 8.95], [-1.55, 4.75, 8.95]],
    anima(e, p, t, G) { const v = vel(e), lig = e.montado || v > .3 || e.voando ? 1 : .25,
      g = e.giro !== undefined ? e.giro : e._gr = (e._gr || 0) + clamp((e.idade || 0) - (e._gt || 0), 0, .1) * lig * (5 + v * 1.4), d = dir(e, 1.4);
      e._gt = e.idade || 0; p.r('heliceD', 0, 0, g * 1.6).r('heliceE', 0, 0, -g * 1.6).r('heliceT', 0, 0, g * 1.25).r('leme', 0, -d * .5).r('timao', 0, 0,
        d * 2.4).r('volante', g * .3).r('balao', sin(t * .5 + e.ph) * .006, 0, sin(t * .43 + e.ph) * .012 - d * .03); const k = Math.min(1, v / 8);
      for (const [s, j] of [['D', 1], ['E', -1]]) {
        p.r('vela' + s, sin(t * .8 + j) * .03 - k * .05, j * -.1 * (1 - k), j * (sin(t * .9 + e.ph) * .05 - .1 + d * j * .16)).r('velb' + s, 0, j * -.12 * k,
          j * (sin(t * .9 + e.ph - .9) * .07 + sin(t * 5.3) * .012 * k)).r('lamp' + s, sin(t * 1.3 + j) * .08 - k * .15, 0,
          sin(t * 1.1 + j) * .06).r('fita' + s, sin(t * 2.1 + j) * .2, sin(t * 2.7 + j * 2) * .35, 0); }
      p.r('band1', sin(t * 3.1) * .1, sin(t * 4.2) * .3).r('band2', 0, sin(t * 4.2 - 1.1) * .5).r('ancora', sin(t * 1.2) * .06, 0, sin(t) * .05);
      if (G && G.sky && G.sky.night > .15) { const c = cos(e.yaw), s = sin(e.yaw); F.luz(G, e.x, e.y + 5, e.z, 16, [1.9, 1.3, .6]);
        F.luz(G, e.x + s * 7, e.y + 4.5, e.z + c * 7, 10, [1.7, 1.2, .55]); } } });

  // ---------- carroça ----------
  Reg.modelo.carroca = () => {
    const m = F.nova(), CR = 0xfff0d6, VD = 0x3f9a7a;
    ossos(m, [['corpo', 'raiz', 0, .9, 0], ['r1', 'corpo', 0, .48, 1.0], ['eixo', 'corpo', 0, .4, -1.05], ['r2', 'eixo', 0, .4, -1.05],
        ['lamp', 'corpo', .72, 1.75, -1.35], ['toldo', 'corpo', 0, 1.6, .2]]);
    const rm = (c, R, w, n) => m.em({ p: c, r: [0, PI / 2, 0] },
      () => { aro(m, [0, 0, 0], R - .05, [.05, w * .5], { seg: 22, lados: 7, cor: (p, q) => mix(MAD, MAD2, .3) });
        aro(m, [0, 0, 0], R - .004, [.014, w * .54], { seg: 22, lados: 5, mat: 'metal', cor: fer });
        for (let i = 0; i < n; i++) { const a = i / n * TAU;
          cano(m, [[0, 0, 0], [cos(a) * (R - .08), sin(a) * (R - .08), 0]], .026, () => F.rgb(MAD), { sub: 1, seg: 6, mat: 'pano' }); }
        for (const s of [-1, 1]) peca(m, [[.1, 0], [.1, w * .55], [.06, w * .85], [0, w * .9]], [0, 0, 0], [s * PI / 2, 0, 0], lat, { seg: 10 }); });
    for (const s of [-1, 1]) { m.usa('r1'); rm([s * .82, .52, 1.0], .52, .12, 10); m.usa('r2'); rm([s * .78, .42, -1.05], .42, .11, 8); }
    m.usa('corpo'); for (const z of [1.0, -1.05]) cano(m, [[-.8, z > 0 ? .52 : .42, z], [.8, z > 0 ? .52 : .42, z]], .045, fer,
      { sub: 1, osso: z > 0 ? 'corpo' : 'eixo' });
    for (let i = 0; i < 6; i++) { m.cor(ripa(MAD, MAD2, i * 3)); m.caixa(-.6 + i * .24, .84, 0, .225, .07, 3.0, .015); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { m.cor(ripa(MAD, MAD2, i * 5 + s));
      m.em({ p: [s * (.76 + i * .045), .98 + i * .17, .1], r: [0, 0, s * -.2] }, () => m.caixa(0, 0, 0, .05, .155, 2.75, .015)); }
    for (const z of [-1.28, 1.48]) for (let i = 0; i < 3; i++) { m.cor(ripa(MAD, MAD2, i * 7 + 2));
      m.caixa(0, .98 + i * .17, z, 1.52 + i * .09, .155, .05, .015); } m.cor(VD);
    for (const s of [-1, 1]) for (const z of [-1.2, -.3, .6, 1.4]) m.em({ p: [s * .84, 1.12, z], r: [0, 0, s * -.2] },
      () => m.caixa(0, 0, 0, .06, .62, .07, .015)); for (const s of [-1, 1]) cano(m, [[s * .5, .7, -1.2], [s * .52, .62, -2.0], [s * .42, .78, -3.0]], .04,
      () => F.rgb(MAD2), { sub: 3, mat: 'pano' });
    // banco e toldo listrado
    m.cor(COURO); m.caixa(0, 1.42, -1.1, 1.3, .1, .36, .04); m.cor(MAD2); m.caixa(0, 1.25, -1.1, 1.2, .26, .06, .02); m.usa('toldo');
    for (let i = 0; i < 7; i++) folha(m, 10, 2, (u, v) => { const a = lerp(-.12, PI + .12, u), z = -.75 + (i + v) * .345, r = 1 + .03 * sin(PI * v);
        return [cos(a) * .92 * r, 1.42 + Math.max(-.1, sin(a)) * .98 * r, z]; }, { traco: .6, cor: () => F.rgb(i % 2 ? CR : VD) });
    for (const z of [-.75, .45, 1.66]) { const q = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; q.push([cos(a) * .9, 1.42 + sin(a) * .95, z]); }
      cano(m, q, .025, () => F.rgb(MAD2), { sub: 1, mat: 'pano' }); }
    // mercadoria
    m.usa('corpo'); const r = rngOf(4); m.cor(MAD); m.caixa(-.3, 1.08, .7, .6, .4, .6, .02);
    for (let i = 0; i < 14; i++) bola(m, [-.52 + r() * .46, 1.31 + r() * .05, .48 + r() * .45], .075,
      { seg: 7, cor: (p, n) => mix(i % 3 ? 0xe8403a : 0xffa030, 0xffe0a0, sm(.5, 1, n[1]) * .5) });
    for (const [x, z, h, c] of [[.35, 1.05, .62, 0xe8d0a0], [.42, .5, .55, 0xd8b088]]) loft(m,
      [[x, .88, z, .22], [x, 1.1, z, .26], [x, .88 + h, z, .12], [x + .02, .95 + h, z, .16]],
      { n: 8, seg: 10, cima: [0, 0, -1], cor: (p, n) => mix(c, tom(c, .7), sm(.2, -.7, n[1])) });
    for (let i = 0; i < 3; i++) cano(m, [[-.55 + i * .14, 1.0 + i * .09, -.75], [-.5 + i * .14, 1.0 + i * .09, .3]], .075,
      () => F.rgb([0xd8486a, 0x4a78d8, 0xf0b84a][i]), { sub: 1, mat: 'pano', bico: [.3, .3] }); m.usa('lamp');
    cano(m, [[.72, 1.45, -1.3], [.74, 1.95, -1.4], [.72, 1.85, -1.6]], .02, lat, { sub: 3, seg: 5, osso: 'corpo' }); lanterna(m, [.72, 1.66, -1.6], .12);
    return m;
  };
  Reg.bicho.carroca = veic({ nome: 'Carroça', modelo: 'carroca', w: 1, h: 2.2, hp: 200, vel: 2.5, longe: 160, assento: [0, 1.5, -1.05], assentoOsso: 'corpo',
      farol: [.72, 1.66, -1.6], anima(e, p, t) { const v = vel(e), g = giro(e, .5), d = dir(e), k = Math.min(1, v / 3);
        p.r('r1', -g).r('r2', -g * 1.2).r('eixo', 0, d * .4).r('corpo', sin(g * 1.3) * .012 * k, 0, sin(g * .9) * .018 * k).r('toldo', sin(t * 1.7) * .008, 0,
          sin(g) * .02 * k).r('lamp', sin(t * 2 + g) * .12 * (k + .2), 0, sin(g * 1.7) * .15 * k); } });

  // ---------- trem do Eco: carro-motriz do último trem ----------
  Reg.modelo.trem_eco = () => {
    const m = F.nova(), CZ = 0x3a3f86, CZ2 = 0x20224e, FX = 0xe9ecff, ROSA = [1, .28, .72], CI = [.3, .95, 1], Z0 = -6.6, Z1 = 6.6;
    ossos(m, [['corpo', 'raiz', 0, 1.4, 0], ['t1', 'raiz', 0, .45, -4.3], ['t2', 'raiz', 0, .45, 4.3], ['r1', 't1', 0, .45, -5.1], ['r2', 't1', 0, .45, -3.5],
        ['r3', 't2', 0, .45, 3.5], ['r4', 't2', 0, .45, 5.1], ['portaD', 'corpo', 1.42, 2, 0], ['portaE', 'corpo', -1.42, 2, 0],
        ['limpa', 'corpo', 0, 2.5, -6.9]]);
    // casco: corte superelíptico, frente curva
    const EX = [[0, 2.22, -7.22, 1.2, 1.22, 1.02], [0, 2.22, -7.1, 1.32, 1.42, 1.1], [0, 2.22, -6.75, 1.41, 1.56, 1.15], [0, 2.22, -6.3, 1.42, 1.58, 1.16],
      [0, 2.22, Z1, 1.42, 1.58, 1.16]];
    const cor = (p, n) => { const y = p[1]; return y > 3.35 ? mix(0x9aa0d8, 0xd8dcff, sm(.4, 1, n[1])) : y < 1.52 ? F.rgb(CZ2) : mix(CZ, 0x5a62b8,
        sm(1.5, 2.2, y) * .5); }; m.usa('corpo'); loft(m, EX, { n: 16, seg: 40, quad: 5.2, bico: [.05, 0], reto: 1, cor });
    const faixa = (y, h, c, em) => m.dupla(() => { m.cor(c, { emis: em, contorno: 0 }); m.caixa(1.425, y, 0, .04, h, 12.9, .008); });
    faixa(1.62, .07, ROSA, .95); faixa(1.74, .035, CI, .95); faixa(3.28, .04, CI, .7);
    m.dupla(() => { m.cor(FX); m.caixa(1.418, 2.02, 0, .035, .16, 12.9, .008); });
    // janelas acesas, com silhuetas de assento
    m.dupla((s, X) => { for (const z of [-4.9, -3.6, -1.9, 1.9, 3.6, 4.9]) { m.cor(0x14163a); m.caixa(1.42, 2.72, z, .05, .86, 1.12, .06);
          m.cor([1, .86, .56], { emis: .72, contorno: 0 }); m.caixa(1.432, 2.72, z, .05, .72, .98, .05); m.cor([.35, .3, .52], { contorno: 0 });
          m.caixa(1.445, 2.5, z + .22, .04, .28, .26, .06); m.caixa(1.445, 2.5, z - .22, .04, .28, .26, .06);
          m.cor([1, .97, .85], { emis: .95, contorno: 0 }); m.caixa(1.446, 3.0, z, .04, .05, .8); } m.usa('porta' + X); m.cor(0x6a72c8);
        m.caixa(1.44, 2.35, -.42, .05, 1.82, .78, .03); m.caixa(1.44, 2.35, .42, .05, 1.82, .78, .03); m.cor([1, .86, .56], { emis: .7, contorno: 0 });
        for (const z of [-.42, .42]) m.caixa(1.452, 2.72, z, .05, .78, .46, .05); m.usa('corpo'); m.cor(ROSA, { emis: .9, contorno: 0 });
        m.caixa(1.44, 3.36, 0, .05, .06, 1.7); });
    // frente: para-brisa, faróis redondos, letreiro
    m.em({ p: [0, 2.72, -7.24], r: [.06, 0, 0] }, () => { m.cor(0x14163a); m.caixa(0, 0, 0, 2.12, .98, .16, .07);
        m.cor([1, .84, .54], { emis: .55, contorno: 0 }); m.caixa(0, .02, -.03, 1.94, .8, .16, .06); m.cor(0x2a2c5c, { contorno: 0 });
        m.caixa(0, .02, -.04, .07, .8, .16, .02); m.cor([.5, .42, .5], { contorno: 0 }); m.caixa(-.5, -.2, -.036, .5, .36, .16, .06);
        m.caixa(.5, -.2, -.036, .5, .36, .16, .06); m.cor([1, .97, .88], { emis: .9, contorno: 0 });
        m.em({ p: [-.55, .1, -.045], r: [0, 0, -.5] }, () => m.caixa(0, 0, 0, .05, .6, .16, .01)); }); m.usa('limpa');
    cano(m, [[.1, 2.28, -7.37], [.5, 2.95, -7.34]], .018, fer, { sub: 1, seg: 4 }); m.usa('corpo'); m.cor([1, .55, .2], { emis: .9, contorno: 0 });
    m.caixa(0, 3.36, -7.21, .9, .18, .16, .03); m.cor(0x14163a); m.caixa(0, 3.36, -7.18, 1.06, .3, .16, .05);
    m.dupla(() => { m.em({ p: [.82, 1.82, -7.26], r: [-PI / 2, .0, 0] },
          () => torno(m, vivo([[.14, -.1], [.25, -.05], [.25, .08], [.2, .1]]), { seg: 18, mat: 'metal', cor: () => F.rgb(FX) }));
        m.cor([1, .96, .8], { emis: 1, contorno: 0 }); bola(m, [.82, 1.82, -7.34], [.19, .19, .07], { seg: 14 });
        m.cor([1, .18, .22], { emis: .8, contorno: 0 }); bola(m, [.42, 1.68, -7.26], [.09, .055, .04], { seg: 9 }); }); m.cor(FX);
    m.em({ p: [0, 1.95, -7.27] }, () => m.extruda([[-.3, .1], [.3, .1], [.2, -.1], [-.2, -.1]], .06)); m.cor(ROSA, { emis: .95, contorno: 0 });
    m.caixa(0, 1.5, -7.24, 2.3, .07, .06, .01); m.cor(CI, { emis: .95, contorno: 0 }); m.caixa(0, 1.62, -7.24, 2.3, .035, .06, .01); m.cor(CZ2);
    loft(m, [[0, 1.0, -7.0, 1.05, .16], [0, .82, -7.45, .8, .1]], { n: 3, seg: 12, quad: 4, cor: () => F.rgb(CZ2) });
    // teto: ar, pantógrafo
    m.cor(0xa8aee0); m.caixa(0, 3.86, -2.6, 1.5, .2, 2.0, .08); m.caixa(0, 3.86, 3.2, 1.5, .2, 2.4, .08); m.cor(0x6a72b8);
    for (let i = 0; i < 5; i++) m.caixa(0, 3.97, 2.4 + i * .4, 1.2, .03, .2, .01);
    for (const s of [-1, 1]) cano(m, [[s * .45, 3.85, .1], [s * .5, 4.4, .75], [s * .55, 4.95, .2]], .028, fer, { sub: 1, seg: 5 });
    cano(m, [[-.85, 4.92, .2], [-.6, 5.0, .2], [.6, 5.0, .2], [.85, 4.92, .2]], .03, cob, { sub: 1, seg: 5 }); m.cor(CI, { emis: 1, contorno: 0 });
    bola(m, [0, 5.0, .2], [.1, .05, .05], { seg: 7 });
    // truques e rodas
    for (const [o, zc, rr] of [['t1', -4.3, ['r1', 'r2']], ['t2', 4.3, ['r3', 'r4']]]) { m.usa(o); m.cor(CZ2, { mat: 'metal' });
      for (const s of [-1, 1]) { m.caixa(s * .95, .62, zc, .16, .22, 2.4, .04);
        for (const d of [-.45, .45]) peca(m, vivo([[.1, 0], [.1, .3]]), [s * .95, .72, zc + d], null, cob, { seg: 9 }); }
      m.caixa(0, .72, zc, 1.9, .24, .7, .05);
      rr.forEach((q, i) => { m.usa(q); const z = zc + (i ? .8 : -.8);
          for (const s of [-1, 1]) m.em({ p: [s * .78, .45, z], r: [0, 0, PI / 2] },
            () => torno(m, vivo([[0, -.06], [.12, -.08], [.16, -.04], [.38, -.04], [.38, -.06], [.45, -.06], [.45, .06], [0, .06]]),
              { seg: 20, mat: 'metal', cor: fer })); cano(m, [[-.8, .45, z], [.8, .45, z]], .05, fer, { sub: 1 }); }); }
    // passagem traseira
    m.usa('corpo'); m.cor(0x14163a); m.caixa(0, 2.3, 6.68, .95, 2.0, .2, .05); m.cor([1, .18, .22], { emis: .85, contorno: 0 });
    for (const s of [-1, 1]) m.caixa(s * 1.05, 1.8, 6.64, .3, .12, .06, .03); return m;
  };
  Reg.bicho.trem_eco = veic({ nome: 'Último trem', modelo: 'trem_eco', w: 1.4, h: 3.8, hp: 99999, intocavel: 1, vel: 18, longe: 360, som: 'trem',
      assento: [0, 1.45, 0], assentoOsso: 'corpo', farol: [0, 1.86, -7.4], anima(e, p, t, G) { const v = vel(e), g = giro(e, .45), k = Math.min(1, v / 14),
        ab = e.portas || 0; for (const o of ['r1', 'r2', 'r3', 'r4']) p.r(o, -g);
        p.t('corpo', sin(t * 7.3) * .008 * k, sin(t * 11) * .008 * k + (k > 0 ? 0 : 0), 0).r('corpo', 0, 0, sin(t * 2.3) * .008 * k).t('portaD', ab * .03, 0,
          ab * .9).t('portaE', -ab * .03, 0, ab * .9).r('limpa', 0, 0, (e.chuva || (G && G.dim === 3)) ? Math.abs(sin(t * 2.2)) * 1.2 : 0);
        if (G) F.luz(G, e.x - sin(e.yaw) * 11, e.y + 1.8, e.z - cos(e.yaw) * 11, 18, [2.4, 2.2, 1.9]); } });
})();

(() => {
  // Compila os modelos mais vistos enquanto o mundo ainda está carregando, um por quadro, para não travar quando o bicho aparece
  const fila = ['pip', 'baleia', 'arraia_celeste', 'cervo_lume', 'raposa', 'lebre_lume', 'nuvelha', 'passaro_azul', 'passaro_coral', 'passaro_lima',
    'borboleta_azul', 'borboleta_rosa', 'borboleta_ouro', 'dragao_longo', 'dragao_fogo', 'grifo', 'moto_vapor', 'aeronave'];
  Reg.sistema.push({ nome: 'feras', ordem: 95, hud(G) { if (G.ready || !fila.length) return; const k = fila.shift();
        if (Reg.modelo[k]) try { G.R.malha(k); } catch (e) { console.error('modelo ' + k, e); } } });
})();
