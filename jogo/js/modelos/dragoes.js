// Isekai Sandbox — dragões, invocações e Pip. Usa o ateliê Reg.feras (fauna.js).
'use strict';
(() => {
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido, ossos } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos, V3 = X34;
  const l3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // ============================== o grande dragão ==============================
  // Uma planta só; cada elemento muda paleta, chifres, crista e membrana. ~14 blocos do focinho à ponta da cauda, ~20 de asa a asa.
  const D = {
    fogo: { a: 0xc8303c, b: 0x6e1838, l: 0xf06a48, v: 0xffd08a, v2: 0xd8784a, m1: 0x7a1c3a, m2: 0xff7a2e, m3: 0xffc65a, luz: [1, .46, .1], ch: 0x3a2030,
      ch2: 0xe8a860, iris: 0xffd23a, iris2: 0xd83a1a, crista: 'lamina' },
    gelo: { a: 0x86b6ee, b: 0x3f62c4, l: 0xc8e4ff, v: 0xeaf4ff, v2: 0xa0b8ec, m1: 0x4a74d4, m2: 0x9adcff, m3: 0xe4fbff, luz: [.35, .88, 1], ch: 0xb8e8ff,
      ch2: 0xffffff, iris: 0x9af6ff, iris2: 0x2a6ae0, crista: 'cristal' },
    raio: { a: 0x3c4490, b: 0x1e2058, l: 0x6a78d4, v: 0xffe28a, v2: 0xd8a23a, m1: 0x2c2f78, m2: 0xf2b42a, m3: 0xfff08a, luz: [1, .86, .2], ch: 0xffd84a,
      ch2: 0xfff6c0, iris: 0xfff27a, iris2: 0xf08a1a, crista: 'raio' },
    eter: { a: 0x6a48c0, b: 0x33246e, l: 0xa884f0, v: 0xf2dcff, v2: 0xb490e4, m1: 0x35246e, m2: 0x9a5cf0, m3: 0x6af0e4, luz: [.42, 1, .9], ch: 0xe8dcff,
      ch2: 0x7af4e6, iris: 0x8affea, iris2: 0x7a3af0, crista: 'pluma' },
    ancestral: { a: 0x4a74e0, b: 0x2a2f9a, l: 0x9ac4ff, v: 0xfff2d0, v2: 0xd8c0ff, m1: 0x3a3cb4, m2: 0x6a9cff, m3: 0xd0f4ff, luz: [1, .9, .55], ch: 0xffe6a0,
      ch2: 0xffffff, iris: 0xffffff, iris2: 0xffc83a, crista: 'pluma' },
  };
  // da base do crânio à ponta da cauda: um corpo só
  const EIXO = [[0, 5.12, -3.72, .3, .3, .3], [0, 4.86, -3.3, .33, .35, .35], [0, 4.36, -2.92, .37, .4, .42], [0, 3.76, -2.52, .43, .48, .5],
    [0, 3.2, -2.02, .55, .58, .66], [0, 2.86, -1.42, .74, .7, .9], [0, 2.68, -.7, .92, .8, 1.06], [0, 2.6, .1, .92, .8, 1.0], [0, 2.6, .95, .8, .74, .84],
    [0, 2.64, 1.75, .68, .66, .66], [0, 2.6, 2.55, .5, .52, .5], [0, 2.46, 3.5, .38, .4, .38], [0, 2.28, 4.6, .285, .3, .28], [0, 2.12, 5.75, .2, .21, .2],
    [0, 2.04, 6.9, .13, .14, .13], [0, 2.06, 7.9, .07, .08, .07], [0, 2.14, 8.6, .02, .02, .02]];
  const OSS = [['pe5', -3.4], ['pe4', -2.98], ['pe3', -2.56], ['pe2', -2.1], ['pe1', -1.58], ['peito', -.1], ['corpo', 1.9], ['ca1', 2.75], ['ca2', 3.65],
    ['ca3', 4.6], ['ca4', 5.5], ['ca5', 6.4], ['ca6', 7.3], ['ca7', 99]], ossoZ = z => { for (const [n, q] of OSS) if (z < q) return n; return 'ca7'; };
  // pontos da asa aberta (lado D)
  const S0 = [.62, 3.22, -.95], E0 = [2.35, 3.3, -.05], W0 = [4.55, 3.34, -1.35], T1 = [10.3, 3.3, .55], T2 = [8.7, 3.3, 3.3], T3 = [5.9, 3.3, 4.7],
      B0 = [.62, 2.95, 1.9];
  const dedo = (T, c) => { const S = curva([W0, [0, 1, 2].map(k => W0[k] * .5 + T[k] * .5 + c[k]), T]); return S; }, D1 = dedo(T1, [.35, .12, -.95]),
      D2 = dedo(T2, [.55, .12, -.45]), D3 = dedo(T3, [.45, .1, -.1]);
  const dragao = (C, o = {}) => {
    const m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, 2.6, 1], ['peito', 'corpo', 0, 2.7, -.1], ['pe1', 'peito', 0, 2.95, -1.5], ['pe2', 'pe1', 0, 3.25, -2.08],
        ['pe3', 'pe2', 0, 3.8, -2.54], ['pe4', 'pe3', 0, 4.38, -2.93], ['pe5', 'pe4', 0, 4.88, -3.32], ['cabeca', 'pe5', 0, 5.12, -3.72],
        ['boca', 'cabeca', 0, 4.98, -3.8], ['olhos', 'cabeca', 0, 5.3, -4.3], ['ca1', 'corpo', 0, 2.64, 1.9], ['ca2', 'ca1', 0, 2.58, 2.75],
        ['ca3', 'ca2', 0, 2.44, 3.65], ['ca4', 'ca3', 0, 2.28, 4.6], ['ca5', 'ca4', 0, 2.15, 5.5], ['ca6', 'ca5', 0, 2.07, 6.4], ['ca7', 'ca6', 0, 2.05, 7.3],
      ['bF#', 'peito', .74, 2.4, -1.02], ['aF#', 'bF#', .9, 1.42, -.78], ['mF#', 'aF#', .88, .42, -1.02], ['cT#', 'corpo', .66, 2.4, 1.5],
          ['aT#', 'cT#', .94, 1.5, 1.02], ['mT#', 'aT#', .88, .74, 1.8], ['asR#', 'peito', ...S0], ['as1#', 'asR#', ...S0], ['as2#', 'as1#', ...E0],
          ['as3#', 'as2#', ...W0], ['as4#', 'as2#', ...W0], ['as5#', 'as2#', ...W0], ['asM#', 'asR#', ...S0], ['sela', 'peito', 0, 3.4, -.95]]);
    const PL = F.pele(EIXO), estrela = C === D.eter || C === D.ancestral, L = F.rgb(C.luz);
    const tz = z => { let a = 0, b = 1; const S = curva(EIXO); for (let k = 0; k < 20; k++) { const c = (a + b) / 2; S(c)[2] < z ? a = c : b = c; } return a;
      };
    const couro = (p, n) => { const y = n[1] + ruido.n3(p[0] * .9, p[1] * .9, p[2] * .9) * .16;
      let c = mix(mix(C.l, C.a, sm(-.5, .05, y)), C.b, sm(.25, .95, y));
      if (C === D.raio) { const r = ruido.n3(p[0] * 1.1, p[1] * 1.4 + p[2] * .9, p[2] * 1.5); c = mix(c, C.m2, sm(.42, .52, r) * .85); }
      if (C === D.gelo) c = mix(c, 0xffffff, sm(.25, .7, ruido.n3(p[0] * 1.4, p[1] * 1.4, p[2] * 1.4)) * .35);
      if (estrela) c = mix(c, C.m2, sm(.1, .6, ruido.n3(p[0] * .6, p[1] * .6, p[2] * .5)) * .5); return c; };
    loft(m, EIXO, { n: 46, seg: 14, cima: [0, 1, 0], bico: [.6, 0], osso: (t, p) => ossoZ(p[2]), cor: couro });
    // placas da barriga, do queixo à metade da cauda
    { const n = 34, t0 = .012, t1 = .86; for (let i = 0; i < n; i++) { const a = lerp(t0, t1, i / n), b = lerp(t0, t1, (i + 1.22) / n), k = i / n,
        ab = 1.02 * (1 - k * .25), brilho = o.brasa && i > 5 && i < 18;
        folha(m, 5, 2, (u, v) => { const g = -PI / 2 + (u * 2 - 1) * ab * (1 - v * .1);
            return PL(lerp(a, b, v), g, .012 + sm(0, 1, v) * .05 + (v === 0 ? -.03 : 0)).p; },
          { osso: (u, v, p) => ossoZ(PL((a + b) / 2, 0).p[2]), traco: .6, cor: (p, q, u, v) => { const e = Math.abs(u * 2 - 1);
              return [...mix(mix(C.v, C.v2, sm(.45, 1, e) * .8 + k * .3), tom(C.v2, .7), v > .9 ? .55 : 0), v === 0 && C.luz ? .0 : 0]; } }); } }
    // escamas grandes em fileiras: lombo, ombro e coxa
    const escama = (t, a, l, w, c1, c2, os) => { const q = PL(t, a, .01), r = PL(Math.min(1, t + .02), a),
      d = V3.un([r.p[0] - q.p[0], r.p[1] - q.p[1], r.p[2] - q.p[2]]);
      pena(m, q.p, [0, 1, 2].map(k => q.p[k] + d[k] * l + q.n[k] * l * .22), w,
        { cima: q.n, arco: l * .12, c1, c2, c3: c2, n: 3, seg: 4, esp: w * .28, osso: os || ossoZ(q.p[2]), perfil: t => [1, 1.05, .8, .05][Math.round(t * 3)],
          traco: .7 }); };
    m.dupla(() => { for (let i = 0; i < 30; i++) { const t = lerp(.05, .8, i / 30), q = PL(t, 0), z = q.p[2],
          g = lerp(1, .42, sm(.45, .8, t)) * lerp(.62, 1, sm(.05, .35, t)); if (z < 1.9 && z > -1.4 && i % 2) continue;
          escama(t, 1.16, .5 * g, .17 * g, C.b, mix(C.a, C.b, .4)); }
        for (let i = 0; i < 13; i++) { const t = lerp(.29, .56, i / 12); escama(t, .62 + sin(i * 1.7) * .06, .46, .19, mix(C.a, C.b, .5), mix(C.a, C.l, .25));
          if (i % 2 === 0) escama(t + .012, .18, .4, .17, C.a, mix(C.a, C.l, .55)); } });
    // crista
    for (let i = 0; i < 25; i++) { const t = lerp(.035, .93, i / 24), q = PL(t, PI / 2, -.03), k = sin(PI * clamp(t * 1.15 + .1, 0, 1)),
      h = (.2 + .42 * k) * (t > .8 ? .8 : 1), z = q.p[2], os = ossoZ(z), tr = V3.un([0, q.d[1], q.d[2]]),
      pt = [0, q.p[1] + q.n[1] * h + tr[1] * h * .75, z + q.n[2] * h + tr[2] * h * .75],
      md = [0, q.p[1] + q.n[1] * h * .75 + tr[1] * h * .1, z + q.n[2] * h * .75 + tr[2] * h * .1]; if (o.sela !== false && z > -1.35 && z < -.45) continue;
      if (C.crista === 'cristal') { const s = i % 2 ? .75 : 1.15;
        loft(m, [[...q.p, .075, .11], [...l3(q.p, pt, .55 * s), .065, .09], [...l3(q.p, pt, 1.05 * s), .002, .002]],
          { n: 2, reto: 1, seg: 5, bico: [0, 0], cima: [0, 0, 1], osso: os, mat: 'metal',
            cor: (p, n, t) => [...mix(C.a, C.luz, .3 + t * .5), .12 + t * .25] }); }
      else if (C.crista === 'raio') {
        loft(m, [[...q.p, .03, .16], [0, md[1], md[2] - .05, .026, .1], [0, md[1] + .02, md[2] + .16 * k, .022, .085], [...pt, .002, .004]],
          { n: 3, reto: 1, seg: 4, bico: [0, 0], cima: [0, 0, 1], osso: os, cor: (p, n, t) => [...mix(C.m2, C.m3, t), .15 + t * .5] }); }
      else if (C.crista === 'pluma') {
        for (const x of [-.05, .05]) tufo(m, [x * .5, q.p[1], z], [x, md[1] + .06, md[2] + .1], [x * 1.6, pt[1] + .05, pt[2] + h * .55], [.055, .1],
          { n: 4, seg: 4, osso: os, cor: (p, n, t) => [...mix(C.m2, C.m3, t), t * .45] }); }
      else loft(m, [[...q.p, .045, .17], [0, md[1], md[2], .034, .11], [...pt, .002, .004]],
        { n: 4, seg: 5, bico: [0, 0], cima: [0, 0, 1], osso: os, cor: (p, n, t) => [...mix(C.ch, mix(C.m2, C.ch2, .3), t), t * .22] }); }
    // ponta da cauda
    { const q = [0, 2.1, 8.25]; if (C.crista === 'pluma') for (let i = 0; i < 7; i++) { const a = (i - 3) * .3;
        tufo(m, [0, 2.07, 7.9], [sin(a) * .7, 2.1 + cos(a * 2) * .12, 8.6], [sin(a) * 1.15, 2.2, 9.1 + cos(a) * .5], [.14, .06],
          { n: 5, seg: 5, osso: 'ca7', cor: (p, n, t) => [...mix(C.m2, C.m3, t), t * .55] });
        } else for (const [x, y, l] of [[0, .3, 1.05], [0, -.3, .8], [.36, 0, .9], [-.36, 0, .9]]) loft(m,
        [[...q, .06, .12], [x * .8, q[1] + y * .8, q[2] + .25, .05, .15], [x * 1.1, q[1] + y * 1.2, q[2] + l, .002, .004]],
        { n: 4, seg: 5, bico: [0, 0], cima: Math.abs(x) > .1 ? [0, 0, 1] : [0, 0, 1], osso: 'ca7',
          cor: (p, n, t) => [...mix(mix(C.a, C.ch, .4), C.luz, sm(.3, 1, t)), sm(.4, 1, t) * .7], mat: C === D.gelo ? 'metal' : 'pano' }); }
    // ---------- cabeça ----------
    m.em({ p: [0, 5.12, -3.72], r: [-.12, 0, 0] }, () => {
      const CB = [[0, .02, .32, .24, .22, .22], [0, .13, 0, .39, .33, .26], [0, .15, -.36, .42, .31, .23], [0, .06, -.72, .315, .215, .16],
        [0, .0, -1.06, .245, .17, .135], [0, .0, -1.38, .215, .16, .125], [0, -.02, -1.62, .13, .1, .09]], ol = F.face(CB, -.5, .2, -.02),
          cab = (p, n) => mix(couro([p[0], p[1] + 5, p[2]], n), C.b, sm(.1, -.9, p[2]) * .15);
      m.usa('cabeca'); loft(m, CB, { n: 18, seg: 16, quad: 2.3, cor: cab }); m.usa('boca');
      const MB = [[0, -.14, .06, .27, .06, .16], [0, -.2, -.4, .31, .05, .17], [0, -.19, -.85, .225, .045, .13], [0, -.16, -1.25, .175, .045, .11],
        [0, -.13, -1.5, .09, .035, .06]];
      loft(m, MB, { n: 11, seg: 13, quad: 2.4, cor: (p, n) => mix(couro([p[0], 0, p[2]], [n[0], n[1] * .4 - .3, n[2]]), C.v, sm(-.2, -.8, n[1])) });
      // céu da boca, língua e brasa na garganta
      m.cor(0x8a2038, { contorno: 0 }); m.usa('cabeca');
      folha(m, 3, 5, (u, v) => { const z = lerp(-.1, -1.46, v); return [(u * 2 - 1) * lerp(.27, .12, v), -.105 + .02 * (1 - v), z]; }); m.usa('boca');
      folha(m, 3, 5, (u, v) => [(u * 2 - 1) * lerp(.24, .09, v), -.137 + .014 * v, lerp(-.05, -1.42, v)]);
      loft(m, [[0, -.125, -.3, .1, .03], [0, -.105, -.8, .095, .025], [0, -.1, -1.2, .06, .018], [0, -.09, -1.34, .02, .01]],
        { n: 6, seg: 7, cor: () => mix(0xff7a90, 0xd8486a, .3), traco: 0 }); m.cor(L, { emis: 1, contorno: 0 });
      bola(m, [0, -.1, -.22], [.16, .055, .1], { seg: 8, v: 5 });
      m.dupla((s, X) => {
        // presas
        const dente = (o, x, y, z, h, r) => tufo(m, [x, y, z], [x * 1.03, y - h * .55, z - r * .2], [x * .97, y - h, z + r * .5], r,
          { n: 3, seg: 5, osso: o, c1: 0xfff6e2, c2: 0xffffff, traco: .5, perfil: t => 1 - t });
        for (const [x, z, h] of [[.12, -1.55, .15], [.185, -1.4, .24], [.215, -1.16, .13], [.235, -.98, .15], [.27, -.78, .12],
            [.3, -.6, .13]]) dente('cabeca', x * .95, -.07, z, h, .038);
        for (const [x, z, h] of [[.09, -1.46, .13], [.15, -1.28, .18], [.18, -1.07, .1], [.21, -.88, .11], [.25, -.68, .1]]) dente('boca', x * .92, -.17, z,
          -h, .032);
        // olho e sobrancelha óssea
        m.usa('olhos'); olho(m, ol.p, [ol.n[0], .12, ol.n[2] - .25], [.135, .105],
          { iris: C.iris, iris2: C.iris2, pupila: 'fenda', lado: s, emis: .55, seg: 16 }); m.usa('cabeca');
        loft(m, [[.17, .29, -.86, .05, .03], [.31, .37, -.62, .085, .06], [.42, .36, -.36, .09, .07], [.5, .36, -.02, .05, .05], [.56, .4, .28, .003, .003]],
          { n: 9, seg: 7, cor: (p, n, t) => mix(C.b, C.ch, t) });
        // narina e escamas do focinho
        m.cor(0x24121e, { contorno: 0 }); m.em({ p: [.095, .095, -1.55], r: [.5, -.5, .4] }, () => bola(m, [0, 0, 0], [.045, .022, .03], { seg: 8, v: 5 }));
        for (const [z, x, y, w] of [[-1.28, .1, .155, .08], [-1.05, .1, .17, .09], [-.82, .11, .225, .1]]) pena(m, [x, y, z - .1],
          [x * 1.15, y + .05, z + .16], w,
          { cima: [.3, 1, 0], c1: C.b, c2: mix(C.a, C.b, .5), n: 3, esp: .03, perfil: t => [1, 1.05, .8, .05][Math.round(t * 3)], traco: .6 });
        // chifres
        const ch = (pts, sg, os2) => loft(m, pts, { n: 12, seg: sg || 8, bico: [0, 0], mat: C.crista === 'cristal' ? 'metal' : 'pano',
            forma: C.crista === 'lamina' ? (t, a) => 1 + .07 * sin(t * 60) * (1 - t) : null,
            cor: (p, n, t) => [...mix(C.ch, C.ch2, sm(.1, .95, t)), C.crista === 'lamina' ? sm(.75, 1, t) * .25 : .08 + sm(.2, 1, t) * .5] });
        if (C.crista === 'lamina') { ch([[.2, .36, -.02, .12], [.36, .66, .3, .115], [.52, .82, .82, .085], [.56, .76, 1.38, .045], [.5, .86, 1.75, .004]]);
          ch([[.32, .22, .12, .075], [.5, .3, .45, .06], [.62, .28, .85, .004]]); }
        else if (C.crista === 'cristal') { ch([[.2, .36, -.02, .11], [.34, .72, .28, .1], [.42, 1.1, .72, .07], [.46, 1.36, 1.12, .004]], 5);
          ch([[.12, .42, -.2, .07], [.18, .72, -.05, .055], [.2, .98, .14, .004]], 5);
          ch([[.34, .2, .1, .07], [.6, .32, .42, .05], [.78, .38, .78, .004]], 5); }
        else if (C.crista === 'raio') {
          ch([[.2, .36, -.02, .1], [.34, .72, .16, .085], [.3, .86, .44, .08], [.46, 1.2, .62, .065], [.42, 1.32, .92, .05], [.56, 1.62, 1.14, .003]], 5);
          ch([[.34, .2, .12, .07], [.62, .36, .3, .055], [.62, .34, .52, .05], [.86, .5, .72, .003]], 5); }
        else { const G = [[.19, .36, -.02, .085], [.34, .8, .12, .075], [.62, 1.22, .34, .06], [.8, 1.68, .72, .045], [.74, 2.1, 1.16, .004]]; ch(G, 7);
          const Sg = curva(G); for (const [t, d, l] of [[.28, [.1, .6, -.8], .5], [.5, [.7, .5, -.35], .46], [.7, [.7, .4, .3], .42],
              [.42, [-.35, .8, .35], .36]]) { const q = Sg(t), k = V3.un(d);
            ch([[q[0], q[1], q[2], .045], [q[0] + k[0] * l * .55, q[1] + k[1] * l * .45, q[2] + k[2] * l * .55, .034],
                [q[0] + k[0] * l, q[1] + k[1] * l + .06, q[2] + k[2] * l, .003]], 5); } }
        // leque de espinhos da bochecha com membrana
        const base = [.33, .02, .02], P = [[.72, .44, .42], [.9, .12, .52], [.8, -.24, .42]];
        P.forEach((q, i) => tufo(m, [base[0], base[1] - (i - 1) * .1, base[2]], l3(base, q, .55), q, [.045, .045],
            { n: 4, seg: 5, c1: C.a, c2: C.ch2, perfil: t => 1 - t * .9 }));
        for (let i = 0; i < 2; i++) folha(m, 3, 3, (u, v) => { const a = l3(base, P[i], v * .9), b = l3(base, P[i + 1], v * .9), q = l3(a, b, u),
            k = 1 - .22 * sin(PI * u) * v; return [base[0] + (q[0] - base[0]) * k, base[1] + (q[1] - base[1]) * k, base[2] + (q[2] - base[2]) * k]; },
          { cor: (p, n, u, v) => [...mix(C.m1, C.m2, v), v * .2] });
      });
      // queixo
      for (const [x, l] of [[0, .3], [-.07, .2], [.07, .2]]) tufo(m, [x, -.24, -1.2], [x * 1.4, -.38, -1.16], [x * 1.8, -.26 - l, -.98], .045,
        { n: 3, seg: 5, osso: 'boca', c1: C.a, c2: C.ch2 });
      if (o.halo) m.em({ p: [0, 1.05, .55], r: [.35, 0, 0] },
        () => { m.cor(L, { emis: .95, contorno: 0 }); aro(m, [0, 0, 0], 1.05, [.035, .035], { seg: 30, lados: 5 });
          for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? .14 : .34;
            m.em({ r: [0, 0, a] }, () => tufo(m, [0, 1.1, 0], [0, 1.1 + r * .5, 0], [0, 1.1 + r, 0], .045,
                { n: 2, seg: 4, cor: () => [...L, .95], traco: 0 })); } });
    });
    // ---------- pernas ----------
    m.dupla((s, X) => {
      const pele2 = (p, n) => mix(couro(p, n), C.b, sm(.9, .1, p[1]) * .55),
          pata = (os, x, z, gira, g = 1) => { m.usa(os);
        m.em({ p: [x, 0, z], r: [0, gira, 0], s: g }, () => { bola(m, [0, .17, .06], [.24, .17, .27], { seg: 10, cor: (p, n) => pele2([p[0], .4, p[2]], n) });
            for (const a of [-.5, 0, .5]) { const dx = sin(a), dz = -cos(a);
              loft(m, [[dx * .1, .18, dz * .1, .1, .11], [dx * .3, .17, dz * .32, .085, .09], [dx * .44, .1, dz * .46, .07, .07]],
                { n: 4, seg: 7, cor: (p, n) => pele2([p[0], .4, p[2]], n) });
              tufo(m, [dx * .44, .13, dz * .46], [dx * .6, .16, dz * .64], [dx * .7, .0, dz * .74], .065,
                { n: 4, seg: 5, c1: C.ch, c2: C.crista === 'lamina' ? 0xf0dcc0 : C.ch2, perfil: t => 1 - t }); } }); };
      loft(m, [[.6, 2.6, -1.05, .28, .45, .42], [.82, 2.1, -.95, .34, .38, .38], [.92, 1.55, -.78, .25, .27, .27], [.91, 1.1, -.86, .19, .2, .2],
          [.885, .6, -1.0, .155, .165, .165], [.88, .28, -1.06, .17, .18, .18]],
        { n: 13, seg: 11, cima: [0, 0, -1], osso: [['bF' + X, .42], ['aF' + X, .84], ['mF' + X, 1]], cor: pele2 }); pata('mF' + X, .88, -1.12, -.1);
      loft(m, [[.5, 2.6, 1.45, .36, .68, .62], [.8, 2.15, 1.25, .42, .56, .56], [.96, 1.6, 1.05, .3, .36, .36], [.94, 1.15, 1.35, .2, .23, .22],
          [.89, .78, 1.78, .165, .175, .2], [.88, .42, 1.72, .145, .155, .155], [.88, .24, 1.62, .165, .175, .175]],
        { n: 15, seg: 11, cima: [0, 0, -1], osso: [['cT' + X, .36], ['aT' + X, .67], ['mT' + X, 1]], cor: pele2 }); pata('mT' + X, .88, 1.52, -.08, 1.08);
      tufo(m, [.93, 1.45, -.6], [.98, 1.5, -.35], [1.0, 1.72, -.12], .09, { n: 4, seg: 5, osso: 'aF' + X, c1: C.a, c2: C.ch2 });
      tufo(m, [.9, .82, 1.92], [.92, .85, 2.15], [.93, 1.05, 2.36], .08, { n: 4, seg: 5, osso: 'aT' + X, c1: C.a, c2: C.ch2 });
      for (const [x, y, z, l, w, os] of [[.98, 2.42, -1.35, .62, .24, 'bF'], [1.08, 2.14, -1.2, .52, .22, 'bF'], [1.02, 2.6, 1.0, .66, .27, 'cT'],
          [1.14, 2.25, 1.05, .6, .26, 'cT'], [1.18, 1.86, .98, .46, .2, 'cT']]) pena(m, [x, y, z], [x + .1, y - l * .42, z + l * .85], w,
        { cima: [1, .25, 0], arco: .07, c1: C.b, c2: mix(C.a, C.b, .35), c3: mix(C.a, C.l, .4), n: 3, esp: .06, osso: os + X,
          perfil: t => [1, 1.08, .8, .05][Math.round(t * 3)] });
      // ---------- asa ----------
      const nerv = (S, a, b, r0, r1, os) => { const L2 = [];
        for (let i = 0; i <= 8; i++) { const t = lerp(a, b, i / 8), q = S(t); L2.push([...q, lerp(r0, r1, i / 8)]); }
        loft(m, L2, { n: 12, seg: 7, osso: os, bico: [.6, 0], cor: (p, n, t) => mix(mix(C.a, C.b, .35 + .4 * sm(-.2, .8, n[1])), C.ch2, sm(.86, 1, t)) }); };
      const ES = curva([S0, [1.4, 3.32, -.62], E0]), EW = curva([E0, [3.4, 3.38, -.9], W0]); nerv(ES, 0, 1, .27, .17, 'as1' + X);
      nerv(EW, 0, 1, .18, .125, 'as2' + X); m.cor(mix(C.a, C.b, .4)); m.usa('as2' + X); bola(m, W0, .16, { seg: 9 }); nerv(D1, 0, 1, .115, .018, 'as3' + X);
      nerv(D2, 0, 1, .1, .016, 'as4' + X); nerv(D3, 0, 1, .1, .016, 'as5' + X);
      tufo(m, [4.5, 3.36, -1.45], [4.7, 3.5, -1.85], [5.1, 3.42, -2.05], .09, { n: 5, seg: 6, osso: 'as2' + X, c1: C.ch, c2: C.ch2, perfil: t => 1 - t });
      tufo(m, [2.35, 3.3, .02], [2.3, 3.36, .3], [2.4, 3.34, .55], .1, { n: 4, seg: 6, osso: 'as1' + X, c1: C.a, c2: C.ch2 });
      const veia = (u, k) => Math.abs(((u * k) % 1) - .5) < .13 ? 1 : 0,
          mc = (u, v, p) => { const e = Math.min(u, 1 - u) * 2, c = mix(mix(C.m1, C.m2, sm(.1, .85, v)), C.m3, sm(.72, 1, v) * .75);
        let em = .05 + .16 * sm(.3, 1, v); let q = mix(c, C.m1, sm(.3, 0, e) * .6); return [...q, em]; };
      if (estrela) { const r = rngOf(12); for (let i = 0; i < 54; i++) { const w = i % 3, u = r(), v = .25 + r() * .55, A = [D1, D2, D3][w === 2 ? 1 : w],
          B = [D2, D3, D3][w === 2 ? 1 : w], q = l3(A(v), B(v), u), k = .035 + r() * r() * .09, f = sin(PI * u) * .34 * v; q[1] -= f * (1 - v * .3) - .02;
          F.emite(m, [[q[0] - k, q[1], q[2]], [q[0], q[1], q[2] - k * 1.5], [q[0] + k, q[1], q[2]], [q[0], q[1], q[2] + k * 1.5],
              [q[0] - k, q[1] - .045, q[2]], [q[0], q[1] - .045, q[2] - k * 1.5], [q[0] + k, q[1] - .045, q[2]], [q[0], q[1] - .045, q[2] + k * 1.5]],
            [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6], { traco: 0, osso: () => (u < .5 ? 'as' + ((w === 2 ? 1 : w) + 3) : 'as' + ((w === 2 ? 1 : w) + 4)) + X,
              cor: () => [...(i % 4 ? [.8, 1, 1] : [1, .85, 1]), .9] }); } }
      const painel = (A, B, oa, ob, fest) => folha(m, 6, 9, (u, v) => { const f = sin(PI * u), w = v * (1 - fest * f), a = A(w), b = B(w), q = l3(a, b, u);
          q[1] -= f * .34 * w * (1 - w * .3); return q; }, { osso: u => (u < .5 ? oa : ob) + X, cor: (p, n, u, v) => mc(u, v, p) });
      painel(D1, D2, 'as3', 'as4', .17); painel(D2, D3, 'as4', 'as5', .17);
      // painel de dentro: do 3º dedo até o flanco
      const topo = curva([W0, [3.4, 3.36, -.86], [2.35, 3.3, .0], [1.4, 3.28, -.5], [.6, 3.12, -.75]]),
          fundo = curva([T3, [4.3, 3.2, 3.2], [3.1, 3.12, 3.35], [2.0, 3.05, 2.4], B0]);
      folha(m, 12, 8, (u, v) => { const a = topo(u), b = fundo(u), q = l3(a, b, v); if (u === 0) { const d = D3(v); return d; }
          const k = sm(.22, 0, u), d = D3(v); q[0] = lerp(q[0], d[0], k * .5); q[2] = lerp(q[2], d[2], k * .5); q[1] -= sin(PI * u) * v * .3 * (1 - v * .4);
          return q; }, { osso: (u, v) => u < .1 || (u < .22 && v > .4) ? 'as5' + X : v < .3 ? (u < .46 ? 'as2' + X : u < .9 ? 'as1' + X : 'peito') : u < .76 ? 'asM' + X : v < .45 ? 'peito' : 'corpo',
          cor: (p, n, u, v) => mc(.5 + Math.abs(u - .5) * .6, v * .95, p) });
      // brilho nas bordas da membrana
      const borda = (A, B, oa, ob, fest) => { const Q = [];
        for (let i = 0; i <= 10; i++) { const u = i / 10, f = sin(PI * u), w = 1 - fest * f, q = l3(A(w), B(w), u); q[1] -= f * .34 * w * (1 - w * .3);
          Q.push([...q, .022 + f * .012]); }
        loft(m, Q, { n: 10, reto: 1, seg: 3, bico: [0, 0], traco: 0, osso: t => (t < .5 ? oa : ob) + X, cor: () => [...mix(C.m3, C.luz, .4), .55] }); };
      borda(D1, D2, 'as3', 'as4', .17); borda(D2, D3, 'as4', 'as5', .17);
    });
    if (o.sela !== false) {                                         // sela de couro e latão (escondida até alguém montar)
      m.usa('sela'); const y = 3.42;
      loft(m, [[0, y - .02, -1.42, .3, .12], [0, y + .02, -1.15, .36, .1], [0, y + .03, -.85, .38, .1], [0, y + .1, -.55, .34, .16],
          [0, y + .26, -.4, .22, .12]], { n: 8, seg: 10, cor: (p, n) => mix(0x8a4a3a, 0x5a2c30, sm(.3, -.6, n[1])) }); m.cor(0xe8b85a, { mat: 'metal' });
      m.em({ p: [0, y + .2, -1.42], r: [.3, 0, 0] }, () => aro(m, [0, 0, 0], .13, .03, { seg: 12, lados: 6 }));
      for (const z of [-1.2, -.62]) { const P = []; for (let i = 0; i <= 14; i++) { const a = -PI * .5 + i / 14 * TAU, q = PL(tz(z), a, .04);
          P.push([...q.p, .07, .03]); } loft(m, P, { n: 14, seg: 5, bico: [0, 0], cima: [0, 0, 1], cor: () => mix(0x6a3434, 0x8a4a3a, .4) }); }
      m.dupla(() => { m.cor(0xe8b85a, { mat: 'metal' });
          m.em({ p: [.98, 2.72, -.9], r: [0, PI / 2, 0] }, () => aro(m, [0, 0, 0], .12, .025, { seg: 10, lados: 5 }));
          loft(m, [[.42, 3.3, -.9, .05, .02], [.86, 3.06, -.9, .05, .02], [.99, 2.82, -.9, .05, .02]],
            { n: 4, seg: 4, cima: [0, 0, 1], cor: () => F.rgb(0x6a3434) }); }); }
    return m;
  };
  F.dragao = dragao; F.paletaDragao = D;
  for (const k of ['fogo', 'gelo', 'raio', 'eter']) Reg.modelo['dragao_' + k] = () => dragao(D[k], { brasa: k === 'fogo' });

  // dobra e bate a asa. s 'D'|'E', j 1|-1, k 0 aberta .. 1 recolhida, z ângulo do ombro, a2 cotovelo, a3 dedos, tw torção
  const asa = (p, s, j, k, z, a2, a3, tw = 0) => { const q = k * k * (3 - 2 * k), l = 1 - q * .16;
    p.r('asR' + s, tw, 0, j * lerp(z, 1.72, q)).t('asR' + s, j * q * .3, q * .16, q * .1).r('as1' + s, 0, -j * q * 1.0, 0).r('as2' + s, 0, j * q * 1.98,
      j * a2 * (1 - q)).r('as3' + s, 0, -j * q * 1.86, j * a3 * (1 - q)).r('as4' + s, 0, -j * q * 1.6, j * a3 * .8 * (1 - q)).r('as5' + s, 0, -j * q * 1.42,
      j * a3 * .5 * (1 - q)).r('asM' + s, 0, -j * q * .78, j * a2 * .5 * (1 - q)).s('asM' + s, 1 - q * .22).s('as3' + s, l).s('as4' + s, l).s('as5' + s,
      l * .9); };
  F.asaDragao = asa;
  F.animaDragao = (e, p, t, G) => {
    const g = F.golpe(e), solo = !(e.est === 'voa' || (e.voa && e.est !== 'parado' && e.est !== 'dorme' && e.est !== 'anda' && e.est !== 'corre') || g.nome === 'rasante'),
        kv = F.mola(e, 'voo', solo ? 0 : 1, 14, 7), v = clamp(kv, 0, 1), dorme = e.est === 'dorme' ? 1 : 0; p.s('sela', e.montado || e.sela ? 1 : .001);
    const q = solo ? F.anda4(e, p, t, { perna: 2.3, vel: 3.4, amp: .34, salto: .4, balanco: .7 }) : { ka: 0, g: 0, f: 0 }, k = 1 - q.ka,
        b = sin(t * 1.25 + e.ph), w = clamp(e._w || 0, -1, 1); if (!solo) e._rk = 0;
    // voo: ciclo com descida rápida, planeio de vez em quando
    const vh = Math.hypot(e.vx, e.vz), sobe = clamp((e.vy || 0) * .12, -1, 1),
        pl = v * sm(.05, .35, ruido.n2(t * .13, e.ph * 3) - sobe * .5) * (e.est === 'ataque' ? 0 : 1), rit = 3.5 + Math.max(0, sobe) * 2.2,
        f = e._fv = (e._fv || 0) + clamp((e.idade || 0) - (e._tv || 0), 0, .1) * rit * (1 - pl * .75); e._tv = e.idade || 0; const S = sin(f + .35 * sin(f)),
        A = (1 - pl * .82) * v, mer = g.nome === 'rasante' ? g.a : 0;
    const raiva = Math.max(g.nome === 'sopro' ? g.a * (1 - g.r) : 0, e.est === 'conjura' ? 1 : 0),
        dob = lerp(1 - raiva * .32, .06 + Math.max(0, cos(f)) * .26 * A + mer * .38 * (1 - g.i), v), z = lerp(0, S * .62 * A + .12 + pl * .1, v);
    for (const [s, j] of [['D', 1], ['E', -1]]) {
      asa(p, s, j, clamp(dob + (solo ? b * .012 : 0), 0, 1), z, sin(f - .75) * .42 * A - .04, sin(f - 1.35) * .4 * A + .06 * pl,
        v * (.1 * cos(f) * A - sobe * .15)); if (solo) p.soma('asR' + s, 0, 0, j * (b * .02 + raiva * -.1));
      p.soma('bF' + s, -1.05 * v).soma('aF' + s, -.75 * v).soma('mF' + s, .5 * v).soma('cT' + s, -1.0 * v).soma('aT' + s, -.35 * v).soma('mT' + s, -.45 * v);
      }
    if (!solo || v > .02) p.t('corpo', 0, p.D[p.i('corpo') * 3 + 1] - S * .3 * A, 0).soma('corpo', (sobe * .4 + cos(f) * .03 * A + (e._p || 0) * .3) * v, 0,
      w * .32 * v);
    // pescoço e cauda: ondas com atraso; no voo o pescoço estica
    const olX = ruido.n2(t * .2, e.ph * 9) * .5 * k * (1 - v) * (1 - raiva), olY = ruido.n2(t * .17 + 9, e.ph * 9) * .12 * k * (1 - v);
    const est = [0, -.3, -.26, -.12, .02, .1];
    for (let i = 1; i < 6; i++) p.r('pe' + i, est[i] * v * 1.15 + sin(t * 1.25 + e.ph - i * .5) * .02 + olY * .4 - (q.ka ? cos(q.f * 2 - i * .4) * .02 : 0),
      olX * .24 + sin(t * .9 - i * .6) * .02 - w * .07);
    p.r('cabeca', .1 * v - olY + b * .015, olX * .25 - w * .1, -olX * .12).r('boca', -.02 - Math.max(0, b) * .025);
    for (let i = 1; i < 8; i++) p.r('ca' + i, lerp(sin(t * 1.1 - i * .55 + e.ph) * .035 - (i === 1 ? .02 : 0) + (i > 4 ? .06 : 0),
        sin(f - i * .55) * .07 * (.3 + A) - .01, v),
      sin(t * lerp(.9, 1.5, v) - i * .6 + e.ph) * lerp(.09, .06, v) + sin(q.f - i * .6) * .09 * q.ka - w * .12);
    // golpes
    if (g.nome === 'sopro') { const r = g.a * (1 - g.i), s = g.i * (1 - g.r), tr = sin(t * 38) * .012 * s, var_ = sin(g.dur * PI * 2) * .2 * s;
      for (let i = 1; i < 6; i++) p.soma('pe' + i, r * [0, .3, .2, .05, -.1, -.22][i] - s * [0, .42, .3, .12, 0, -.08][i] + tr, var_ * .35);
      p.soma('cabeca', -r * .3 + s * .58, var_ * .5).soma('boca', -r * .12 - s * .6).soma('peito', r * .1 - s * .08).soma('corpo', r * .06);
      p.s('peito', 1 + r * .05); }
    if (g.nome === 'mordida') { const r = g.arma, s = g.f;
      for (let i = 1; i < 6; i++) p.soma('pe' + i, r * [0, .28, .22, 0, -.12, -.2][i] - s * [0, .5, .42, .16, .02, -.1][i], r * .08);
      p.soma('cabeca', r * .1 + s * .38, 0, s * .22).soma('boca', -(g.a * .85) * (1 - sm(.45, .8, g.dur)) * (1 - g.r)).soma('peito', -s * .12);
      p.t('corpo', 0, p.D[p.i('corpo') * 3 + 1] - r * .15, r * .3 - s * .7); }
    if (g.nome === 'cauda') { const y = g.a * .7 * (1 - g.i) - g.i * TAU, s = sin(PI * g.dur) * (1 - g.r); p.soma('corpo', 0, y, 0);
      for (let i = 1; i < 8; i++) p.soma('ca' + i, -.03, g.arma * .2 - s * .36 * (1 + i * .05));
      for (let i = 1; i < 6; i++) p.soma('pe' + i, -.05 * g.a, g.arma * -.1 + s * .15); }
    if (g.nome === 'rasante') { const s = g.i * (1 - g.r); p.soma('corpo', -.35 * g.arma + .3 * s);
      for (const s2 of ['D', 'E']) p.soma('bF' + s2, 1.7 * g.a * (1 - g.r)).soma('aF' + s2, .5 * g.a).soma('cT' + s2, 1.5 * g.a * (1 - g.r)).soma('aT' + s2,
        -.3 * g.a); p.soma('boca', -.5 * s); }
    if (e.est === 'conjura') { const r = .8 + sin(t * 30) * .03; for (let i = 1; i < 6; i++) p.soma('pe' + i, .1 - i * .015);
      p.soma('cabeca', .3).soma('boca', -r); }
    if (dorme) { p.t('corpo', 0, -1.55 + b * .03, 0);
      for (const s of ['D', 'E']) p.r('bF' + s, 1.0).r('aF' + s, -.2).r('mF' + s, -.75).r('cT' + s, .85).r('aT' + s, -1.35).r('mT' + s, 1.0);
      for (let i = 1; i < 6; i++) p.r('pe' + i, [0, -.55, -.5, -.3, -.05, .1][i], .32); for (let i = 1; i < 8; i++) p.r('ca' + i, i === 1 ? -.06 : .0, -.36);
      p.r('cabeca', .42, .2); }
    p.s('olhos', 1, dorme ? .05 : Math.max(.08, F.pisca(e, t)) * (1 - raiva * .25), 1);
    if (e.morto) p.r('boca', -.5); return { g, v };
  };
  const ELEM = { fogo: 'fogo', gelo: 'gelo', raio: 'raio', eter: 'eter' },
      NOMES = { fogo: 'Dragão de fogo', gelo: 'Dragão de gelo', raio: 'Dragão da tempestade', eter: 'Dragão do éter' };
  Reg.bicho.dragao = { nome: 'Dragão', modelo: e => 'dragao_' + (e.variante || 'fogo'), w: 1.5, h: 3.4, hp: 520, dano: 34, vel: 9, velChao: 3.4, def: 14,
    xp: 420, time: 'neutro', step: 1.1, peso: .05, som: 'dragao', elem: 'fogo', moedas: [60, 160],
    saque: [['escama_dragao', 1, 2, 4], ['rubi', .5, 1, 2], ['eter', .4, 1, 3]], longe: 520, veiculo: 'dragao', tMorte: 2.2,
    variantes: ['fogo', 'gelo', 'raio', 'eter'], assento: [0, 3.5, -.95], assentoOsso: 'peito',
        boca: { osso: 'cabeca', p: [0, 4.95, -5.35], dir: [0, -.12, -1] },
    comp: { tipo: 'voador', visao: 34, medo: 0, territorio: 1, pousa: 1, altura: 14, revida: 1, chefinho: 1 },
    golpes: [{ nome: 'sopro', tipo: 'sopro', alc: 16, dano: 16, prep: .75, dur: 1.5, rec: .7, cd: 6, raio: 3.2, vel: 16 },
      { nome: 'mordida', tipo: 'corpo', alc: 5.4, dano: 38, prep: .45, dur: .28, rec: .55, cd: 2.2, raio: 2.4 },
      { nome: 'cauda', tipo: 'area', alc: 7, dano: 30, prep: .5, dur: .55, rec: .7, cd: 5, raio: 6.5 },
      { nome: 'rasante', tipo: 'investida', alc: 24, dano: 40, prep: .7, dur: 1.1, rec: .8, cd: 9, vel: 22, voando: 1 }],
    nasce: { dims: ['auren'], biomas: ['geleiras', 'brasas', 'pilares', 'cristal', 'canion'], dia: 1, noite: 1, peso: .25, grupo: [1, 1], max: 1,
      longeDe: 120 }, porBioma: { geleiras: 'gelo', boreal: 'gelo', brasas: 'fogo', canion: 'fogo', pilares: 'raio', costa: 'raio', cristal: 'eter',
      lume: 'eter' },
    inicia(e, G) { const b = G && BIOMAS[G.bio]; e.variante = e.variante || e.elem || (b && this.porBioma[b.key]) || sorteia(this.variantes);
      if (!D[e.variante]) e.variante = 'fogo'; e.elem = ELEM[e.variante]; e.nome = e.nome || NOMES[e.variante]; },
    anima(e, p, t, G) { const { g } = F.animaDragao(e, p, t, G); if (G && (g.nome === 'sopro' && g.i > .1 && g.r < .5)) { const c = F.rgb(D[e.variante].luz);
        F.luz(G, e.x - sin(e.yaw) * 5.5, e.y + 4, e.z - cos(e.yaw) * 5.5, 14, c.map(v => v * 2.2)); } } };
})();

(() => {
  // ============================== dragão longo: serpente celeste de Hanamori ==============================
  // Corpo de ~62 blocos. A cabeça fica na origem; cada osso segue o caminho por onde a cabeça passou, então o corpo inteiro nada pelo céu.
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido, ossos } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos, V3 = X34;
  const N = 30, PASSO = 2.0, C = { a: 0x1f9e92, b: 0x155f86, l: 0x6fe0c0, v: 0xfff0cc, v2: 0xf0b878, crina: 0xff7fae, crina2: 0xffd6e6, ouro: 0xffcf6a,
    luz: [1, .62, .8] };
  Reg.modelo.dragao_longo = () => {
    const m = F.nova(); let pai = 'raiz'; const Z = i => i * PASSO; for (let i = 0; i < N; i++) { m.osso('s' + i, pai, 0, 0, Z(i)); pai = 's' + i; }
    ossos(m, [['cabeca', 's0', 0, 0, -.2], ['boca', 'cabeca', 0, -.35, -.8], ['olhos', 'cabeca', 0, .4, -1.6], ['bigA#', 'cabeca', .5, -.05, -2.9],
        ['bigB#', 'bigA#', 1.1, .1, -1.6], ['pA#', 's5', .8, -.4, Z(5) + .6], ['pB#', 's17', .7, -.4, Z(17) + .6], ['perola', 'raiz', 0, .4, -7]]);
    const os = z => 's' + clamp(Math.floor(z / PASSO + .001), 0, N - 1),
        R = z => { const t = z / (N * PASSO); return .62 + .5 * sm(0, .13, t) - 1.0 * sm(.45, 1, t); }, EX = [];
    for (let i = 0; i <= N * 2; i++) { const z = i * PASSO / 2, r = Math.max(.05, R(z)); EX.push([0, 0, z, r, r * 1.04, r * 1.04]); }
    const couro = (p, n) => { const y = n[1], e = (Math.floor(p[2] * 1.05 + Math.abs(p[0]) * .8) % 2 ? .06 : -.04);
      return mix(mix(C.l, C.a, sm(-.45, .1, y + e)), C.b, sm(.3, 1, y + e)); };
    loft(m, EX, { n: N * 2, reto: 1, seg: 12, bico: [.8, 0], osso: (t, p) => os(p[2]), cor: couro });
    // barriga em placas e escamas nos lados
    for (let z = .2; z < N * PASSO - 7; z += .95) { const r = R(z + .4) * 1.045;
      folha(m, 4, 1, (u, v) => { const a = -PI / 2 + (u * 2 - 1) * .95; return [cos(a) * r * (1 + v * .035), sin(a) * r * (1 + v * .06), z + v * 1.04]; },
        { osso: () => os(z + .5), traco: .6, cor: (p, n, u, v) => mix(mix(C.v, C.v2, Math.abs(u * 2 - 1) * .8), tom(C.v2, .8), v * .6) }); }
    m.dupla(() => { for (let z = 1.2; z < N * PASSO - 9; z += 1.15) for (const a of [.12, .62]) { const zz = z + (a > .5 ? .55 : 0), r = R(zz) * 1.03,
          n = [cos(a), sin(a), 0], w = r * .3;
          pena(m, [n[0] * r, n[1] * r, zz], [n[0] * r * 1.1, n[1] * r * 1.1, zz + r * 1.05], w,
            { cima: n, arco: .05, c1: mix(C.a, C.b, .4), c2: C.a, c3: C.l, n: 2, seg: 3, esp: w * .25, perfil: t => t < .4 ? 1 : t < .9 ? .9 : .05, traco: .5,
              osso: os(zz + .3) }); } });
    // crina rosa ao longo do lombo
    for (let i = 0; i < 74; i++) { const z = .2 + i * .78, t = z / (N * PASSO), r = R(z), h = (1.5 - t * .5) * (i % 2 ? .8 : 1.1), x = ((i * 7) % 5 - 2) * .1;
      tufo(m, [x, r * .9, z], [x * 2 + (i % 2 ? .2 : -.2), r + h * .72, z + .25], [x * 3, r + h * .62, z + h * 1.35], [.17, .3],
        { n: 4, seg: 4, cima: [0, 0, 1], osso: os(z), cor: (p, n, k) => [...mix(mix(C.crina, 0xe0508e, sm(.2, 0, k)), C.crina2, sm(.4, 1, k)),
            sm(.5, 1, k) * .25] }); }
    // leque da cauda
    const zf = N * PASSO - .3;
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .3;
      tufo(m, [0, 0, zf - .8], [sin(a) * .5, cos(a * 1.6) * .9, zf + 1.4], [sin(a) * 2.2, cos(a) * 1.2 - .3, zf + 3.6 - Math.abs(a)], [.3, .16],
        { n: 5, seg: 5, osso: 's' + (N - 1), cor: (p, n, k) => [...mix(C.crina, C.crina2, k), k * .4] }); }
    // ---------- cabeça ----------
    m.usa('cabeca'); const CB = [[0, .08, .5, .62, .64], [0, .22, -.2, .86, .74, .66], [0, .24, -.95, .9, .66, .56], [0, .05, -1.75, .66, .46, .38],
      [0, -.08, -2.5, .52, .36, .32], [0, -.02, -3.1, .54, .38, .3], [0, -.05, -3.42, .3, .24, .2]], ol = F.face(CB, -1.45, .4, -.02);
    loft(m, CB, { n: 20, seg: 16, quad: 2.3, cor: (p, n) => mix(couro(p, n), C.l, sm(-2.2, -3.3, p[2]) * .35) });
    m.usa('boca'); loft(m, [[0, -.42, -.3, .6, .1, .34], [0, -.5, -1.2, .62, .1, .3], [0, -.48, -2.2, .42, .08, .22], [0, -.42, -2.95, .36, .07, .18],
        [0, -.4, -3.2, .16, .05, .08]], { n: 11, seg: 13, quad: 2.4, cor: (p, n) => mix(couro(p, [0, n[1] * .4 - .3, 0]), C.v, sm(0, -.7, n[1])) });
    folha(m, 3, 5, (u, v) => [(u * 2 - 1) * lerp(.5, .26, v), -.385, lerp(-.5, -3.05, v)], { cor: () => F.rgb(0xb83458) });
    loft(m, [[0, -.36, -.9, .2, .06], [0, -.32, -1.8, .2, .05], [0, -.3, -2.7, .1, .03]], { n: 6, seg: 7, traco: 0, cor: () => F.rgb(0xff8aa8) });
    for (const [x, l] of [[0, 1.5], [-.2, 1.1], [.2, 1.1], [-.38, .8], [.38, .8]]) tufo(m, [x, -.55, -2.6], [x * 1.4, -1.0, -2.5], [x * 1.8, -.6 - l, -1.7],
      [.13, .09], { n: 5, seg: 5, osso: 'boca', cor: (p, n, k) => mix(C.crina, C.crina2, k) });
    m.dupla((s, L) => {
      m.usa('olhos'); olho(m, ol.p, [ol.n[0], .15, ol.n[2] - .3], [.25, .22],
        { iris: 0xffe27a, iris2: 0xf0702a, pupila: 'fenda', lado: s, emis: .5, seg: 18 }); m.usa('cabeca');
      loft(m, [[.34, .56, -2.05, .1, .07], [.62, .8, -1.65, .17, .12], [.86, .8, -1.1, .15, .11], [1.0, .98, -.5, .01, .01]],
        { n: 8, seg: 7, cor: (p, n, t) => mix(C.crina, C.crina2, t) });
      bola(m, [.25, .16, -3.32], [.19, .16, .2], { seg: 10, cor: (p, n) => mix(C.l, C.a, .4 - n[1] * .4) }); m.cor(0x1c2a3a, { contorno: 0 });
      bola(m, [.29, .13, -3.48], [.075, .06, .05], { seg: 7, v: 5 });
      // galhada dourada
      const G = [[.4, .82, -.5, .17], [.62, 1.6, -.2, .16], [1.0, 2.3, .35, .13], [1.15, 2.95, 1.2, .09], [1.0, 3.3, 2.0, .01]], Sg = curva(G),
          cg = (p, n, t) => [...mix(0xc98838, C.ouro, sm(0, .5, t)), .06 + t * .2]; loft(m, G, { n: 12, seg: 8, cor: cg });
      for (const [t, d, l] of [[.24, [.1, .6, -.8], .9], [.46, [.8, .55, -.1], .8], [.66, [.2, .9, -.3], .75]]) { const q = Sg(t), k = V3.un(d);
        tufo(m, q.slice(0, 3), [q[0] + k[0] * l * .5, q[1] + k[1] * l * .35, q[2] + k[2] * l * .55], [q[0] + k[0] * l, q[1] + k[1] * l + .1, q[2] + k[2] * l],
          [.1, .1], { n: 4, seg: 6, cor: (p, n, k2) => cg(p, n, .5 + k2 * .5), perfil: t2 => 1 - t2 }); }
      // juba da cabeça, orelha, presas, bigodes
      for (let i = 0; i < 8; i++) { const a = -.55 + i * .3;
        tufo(m, [.55 + cos(a) * .22, .1 + sin(a) * .62, .05], [1.35 + cos(a) * .35, .15 + sin(a) * 1.25, .5],
          [1.35 + cos(a) * .5, .2 + sin(a) * 1.7, 1.9 + (i % 2) * .5], [.2, .13],
          { n: 5, seg: 5, cor: (p, n, k) => [...mix(mix(C.crina, 0xe0508e, sm(.25, 0, k)), C.crina2, sm(.4, 1, k)), sm(.6, 1, k) * .2] }); }
      pena(m, [.8, .5, -.55], [1.75, .95, .25], .24, { cima: [.2, .6, -.8], c1: C.a, c2: C.l, c3: C.v, arco: .1, n: 4 });
      for (const [z, h, o, sg] of [[-3.05, .42, 'cabeca', 1], [-2.7, .22, 'cabeca', 1], [-2.35, .24, 'cabeca', 1], [-2.0, .22, 'cabeca', 1],
          [-2.85, .34, 'boca', -1], [-2.5, .2, 'boca', -1]]) tufo(m, [.36, -.34, z], [.38, -.34 - h * .6 * sg, z - .03], [.35, -.34 - h * sg, z + .07], .07,
        { n: 3, seg: 5, osso: o, c1: 0xfffaf0, perfil: t => 1 - t, traco: .5 });
      loft(m, [[.42, -.02, -3.1, .07], [.95, -.18, -2.7, .055], [1.1, .1, -1.6, .05], [1.25, .5, -.4, .04], [1.7, .6, 1.0, .028], [1.9, .3, 2.4, .006]],
        { n: 16, seg: 5, osso: (t, p) => p[2] < -1.6 ? 'bigA' + L : 'bigB' + L, cor: (p, n, t) => [...mix(C.ouro, C.crina2, t), .1 + t * .3] });
      // patas com garras douradas
      for (const [b, z, k] of [['pA', Z(5) + .6, 1], ['pB', Z(17) + .6, .9]]) { const y = -.2; m.usa(b + L);
        loft(m, [[.62, y, z, .5 * k, .6 * k], [1.15, y - .5, z + .55, .34 * k, .4 * k], [1.35, y - 1.15, z + .4, .22 * k, .24 * k],
            [1.4, y - 1.75, z - .2, .2 * k, .2 * k]], { n: 9, seg: 9, cor: couro });
        bola(m, [1.42, y - 1.88, z - .35], [.28 * k, .2 * k, .32 * k], { seg: 9, cor: couro });
        for (const a of [-.7, -.23, .23, .7]) { const dx = sin(a), dz = -cos(a);
          tufo(m, [1.42 + dx * .16, y - 1.86, z - .4 + dz * .1], [1.42 + dx * .6, y - 1.7, z - .4 + dz * .62], [1.42 + dx * .72, y - 2.25, z - .4 + dz * .9],
            .12 * k, { n: 5, seg: 5, cor: (p, n, t) => mix(C.a, C.ouro, sm(.35, .55, t)), perfil: t => 1 - t * .9 }); }
        for (let i = 0; i < 3; i++) tufo(m, [1.3, y - .75, z + .6], [1.4 + i * .1, y - .6, z + 1.2], [1.5 + i * .12, y - .9 + i * .25, z + 1.9], [.12, .08],
          { n: 4, seg: 4, cor: (p, n, t) => mix(C.crina, C.crina2, t) }); }
    });
    // a pérola que ele persegue
    m.usa('perola'); m.cor([1, .82, .9], { emis: .85, contorno: 0 }); bola(m, [0, .4, -7], .42, { seg: 16 }); m.cor([1, .55, .75], { mat: 'energia' });
    for (const r of [.68, .82]) m.em({ p: [0, .4, -7], r: [r * 2, r * 3, 0] }, () => aro(m, [0, 0, 0], r, [.02, .03], { seg: 22, lados: 4 }));
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU;
      tufo(m, [cos(a) * .36, .4 + sin(a) * .36, -7], [cos(a + .5) * .8, .4 + sin(a + .5) * .8, -6.6], [cos(a + 1) * .55, .4 + sin(a + 1) * .55, -5.7],
        [.1, .05], { n: 4, seg: 4, traco: 0, cor: (p, n, k) => [...mix([1, .7, .85], [1, .95, .9], k), .8] }); }
    return m;
  };
  // rumo (yaw) e subida do caminho a `s` blocos: soma de ondas lentas
  const rumo = (s, f) => sin(s * .125 + f) * .62 + sin(s * .052 + f * 2) * .3, sub = (s, f) => sin(s * .098 + f * 1.7) * .34 + sin(s * .21 + f) * .1;
  Reg.bicho.dragao_longo = { nome: 'Dragão-serpente de Hanamori', modelo: 'dragao_longo', w: 1.4, h: 2, hp: 99999, dano: 0, vel: 8.5, def: 99, xp: 0, peso: 0,
    time: 'neutro', voa: 1, intocavel: 1, som: 'dragao_longo', elem: 'vento', saque: [], longe: 900, comp: { tipo: 'passivo', voa: 1, rota: 1, visao: 0 },
    golpes: [], extra(e, R, cam, G, p) { const i = 1 + Math.random() * (N - 3) | 0;
      F.sopra(e, 'pet', .16, p, 's' + i, [0, .8, i * PASSO], cam, 130, (x, y, z) => Fx.solta('petala', x, y, z, { n: .14, esc: 1.3 }));
      F.sopra(e, 'per', .06, p, 'perola', [0, .4, -7], cam, 80, (x, y, z) => F.fagulha(x, y, z, [1, .7, .85], .35)); },
    nasce: { dims: ['auren'], biomas: ['cerejeiras'], ceu: 1, dia: 1, noite: 1, peso: .2, grupo: [1, 1], max: 1 },
    inicia(e) { e.anc = [e.x, e.y, e.z]; e.raioRota = e.raioRota || 75; e.est = 'voa'; e.dist = rnd(0, 200); },
    ia(e, dt, G) { const a = Math.atan2(e.z - e.anc[2], e.x - e.anc[0]) + .55, r = e.raioRota * (1 + .25 * sin(G.t * .07 + e.ph));
      F.voaPara(e, e.anc[0] + cos(a) * r, e.anc[1] + sin(G.t * .11 + e.ph) * 14, e.anc[2] + sin(a) * r, e.vel, .28, dt); e.dist = (e.dist || 0) + e.vel * dt;
      },
    anima(e, p, t, G) {
      const s = e.dist !== undefined && e.def.ia ? e.dist : t * 8.5, f = e.ph, y0 = rumo(s, f), k0 = sub(s, f), w = clamp(e._w || 0, -.4, .4) * PASSO / 8.5;
      e._wm = lerp(e._wm || 0, w, .02); p.r('s0', k0 + (e._p || 0) * .6, y0, -y0 * .25); let ya = y0, ka = k0;
      for (let i = 1; i < N; i++) { const q = s - i * PASSO, y = rumo(q, f), k = sub(q, f); p.r('s' + i, k - ka, y - ya - e._wm, 0); ya = y; ka = k; }
      p.t('s0', -cos(s * .125 + f) * 2.4, cos(s * .098 + f * 1.7) * -1.6, 0); const b = sin(t * 1.6 + f);
      p.r('cabeca', -k0 * .6 + b * .03, -y0 * .55, y0 * .2).r('boca', -.14 - Math.max(0, sin(t * .5 + f)) * .16).s('olhos', 1, Math.max(.1, F.pisca(e, t)),
        1);
      for (const [S, j] of [['D', 1], ['E', -1]]) {
        p.r('bigA' + S, sin(t * 1.4 + j) * .16, j * .1 + sin(t * 1.1 + j) * .2).r('bigB' + S, sin(t * 1.4 + j - 1) * .3, sin(t * 1.1 + j - 1) * .3);
        p.r('pA' + S, -.55 + sin(t * 1.3 + j * 1.5) * .3, 0, j * .15).r('pB' + S, -.6 + sin(t * 1.3 + j * 1.5 + 2) * .3, 0, j * .15); }
      p.r('perola', 0, t * .9, 0).t('perola', sin(t * .7) * .9 - cos(s * .125 + f) * 1.6, cos(t * .9) * .7, sin(t * .5) * .8);
      if (G && G.sky && G.sky.night > .2) F.luz(G, e.x - sin(e.yaw) * 7, e.y, e.z - cos(e.yaw) * 7, 22, [1.2, .6, .8]); } };

  // ============================== filhote de dragão ==============================
  const FIL = { '': { a: 0x45c4c0, b: 0x2384b0, l: 0x9cf0d8, v: 0xfff0d0, m: 0xffa07a, m2: 0xffe08a, ch: 0xfff4dc, iris: 0xffc23a, iris2: 0xa83a1a,
      luz: [1, .6, .2] }, _rubi: { a: 0xf0566a, b: 0xa8285c, l: 0xffa08a, v: 0xffeac8, m: 0xffb04a, m2: 0xfff0a0, ch: 0x5a3048, iris: 0x7af0ff,
      iris2: 0x1c5ab8, luz: [1, .55, .2] } };
  for (const vk in FIL) Reg.modelo['filhote_dragao' + vk] = () => {
    const C = FIL[vk], m = F.nova();
    ossos(m, [['corpo', 'raiz', 0, .34, .12], ['peito', 'corpo', 0, .36, 0], ['pescoco', 'peito', 0, .48, -.1], ['cabeca', 'pescoco', 0, .58, -.14],
        ['boca', 'cabeca', 0, .6, -.24], ['olhos', 'cabeca', 0, .75, -.35], ['orelha#', 'cabeca', .2, .74, -.06], ['bF#', 'peito', .12, .32, -.1],
        ['aF#', 'bF#', .14, .16, -.1], ['cT#', 'corpo', .13, .26, .14], ['aT#', 'cT#', .16, .12, .1], ['aA#', 'peito', .1, .48, .04],
        ['aB#', 'aA#', .32, .56, .06]]); const rabo = F.cadeia(m, 'rb', 'corpo', [[0, .27, .26], [0, .22, .42], [0, .22, .58], [0, .27, .72]]);
    const pele = (p, n) => mix(mix(C.l, C.a, sm(-.4, .15, n[1])), C.b, sm(.35, 1, n[1]) * .8),
        BO = [[0, .42, -.18, .09, .1], [0, .38, -.12, .155, .15, .16], [0, .33, .02, .185, .165, .19], [0, .3, .16, .165, .15, .16], [0, .27, .3, .1, .1, .1],
      [0, .22, .46, .062, .066], [0, .22, .62, .038, .04], [0, .28, .76, .014, .014]];
    loft(m, BO, { n: 20, seg: 13,
        osso: (t, p) => p[2] < .04 ? 'peito' : p[2] < .27 ? 'corpo' : p[2] < .42 ? 'rb1' : p[2] < .58 ? 'rb2' : p[2] < .7 ? 'rb3' : 'rb4', cor: pele });
    const PL = F.pele(BO); for (let i = 0; i < 9; i++) { const a = .1 + i * .06;
      folha(m, 5, 1, (u, v) => PL(a + v * .07, -PI / 2 + (u * 2 - 1) * .85, .006 + v * .012).p,
        { traco: .5, osso: (u, v, p) => p[2] < .04 ? 'peito' : p[2] < .27 ? 'corpo' : 'rb1',
          cor: (p, n, u, v) => mix(C.v, tom(C.v, .82), v * .8 + Math.abs(u - .5) * .4) }); }
    loft(m, [[0, .42, -.08, .12, .12], [0, .56, -.13, .1, .1]],
      { n: 3, seg: 11, cima: [0, 0, -1], bico: [0, 0], osso: 'pescoco', cor: (p, n) => mix(pele(p, [0, .1, 0]), C.v, sm(.1, .7, -n[2])) });
    const CB = [[0, .74, .1, .12, .12], [0, .765, .03, .22, .2, .18], [0, .77, -.1, .262, .222, .195], [0, .745, -.22, .24, .19, .165],
      [0, .69, -.31, .17, .118, .105], [0, .672, -.38, .125, .08, .078], [0, .668, -.42, .07, .05, .05]], ol = F.face(CB, -.2, .765, -.012); m.usa('cabeca');
    loft(m, CB, { n: 15, seg: 16, cor: (p, n) => mix(pele(p, n), C.v, sm(.03, -.05, p[1] - .645) * .9) });
    m.usa('boca'); loft(m, [[0, .585, -.22, .12, .012, .03], [0, .58, -.33, .1, .01, .025], [0, .6, -.41, .05, .008, .012]],
      { n: 5, seg: 9, cor: () => F.rgb(C.v) }); m.usa('cabeca'); m.cor(0xc8405a, { contorno: 0 });
    folha(m, 3, 2, (u, v) => [(u * 2 - 1) * .085, .597, lerp(-.24, -.4, v)]);
    for (const s of [-1, 1]) { m.cor(tom(C.b, .5), { contorno: 0 }); bola(m, [s * .042, .7, -.452], [.012, .008, .008], { seg: 6, v: 4 });
      tufo(m, [s * .055, .605, -.425], [s * .056, .59, -.43], [s * .054, .572, -.425], .011, { n: 2, seg: 5, c1: 0xffffff, traco: 0 }); }
    m.dupla((s, L) => { m.usa('olhos'); olho(m, ol.p, [ol.n[0] - .15, .1, ol.n[2] - .45], [.076, .094], { iris: C.iris, iris2: C.iris2, lado: s, seg: 18 });
        m.cor(0xff8a9a, { contorno: 0 }); m.usa('cabeca');
        m.em({ p: [.166, .665, -.32], r: [0, -.75, 0] }, () => bola(m, [0, 0, 0], [.028, .016, .008], { seg: 8, v: 5 }));
        loft(m, [[.09, .92, -.05, .036], [.14, 1.02, .02, .03], [.17, 1.06, .12, .016], [.18, 1.1, .18, .002]],
          { n: 6, seg: 7, cor: (p, n, t) => mix(C.ch, tom(C.ch, .8), Math.floor(t * 6) % 2 * .5) });
      const pe = [.18, .74, -.04], T = [[.4, .88, .08], [.44, .74, .12], [.36, .63, .1]];
      for (let i = 0; i < 2; i++) folha(m, 3, 3, (u, v) => { const q = [0, 1, 2].map(k => lerp(T[i][k], T[i + 1][k], u)), w = v * (1 - .2 * sin(PI * u));
          return [0, 1, 2].map(k => lerp(pe[k] - (k === 1 ? (u + i - 1) * .05 : 0), q[k], w)); },
        { osso: () => 'orelha' + L, cor: (p, n, u, v) => mix(C.a, C.m, v) });
      T.forEach(q => tufo(m, pe, [0, 1, 2].map(k => (pe[k] + q[k]) / 2), q, .016,
          { n: 3, seg: 5, osso: 'orelha' + L, c1: C.a, c2: C.b, perfil: t => 1 - t * .7 }));
      loft(m, [[.1, .34, -.08, .06, .07], [.135, .22, -.1, .05, .055], [.14, .1, -.11, .042, .045], [.14, .045, -.13, .05, .045]],
        { n: 7, seg: 9, cima: [0, 0, -1], osso: [['bF' + L, .5], ['aF' + L, 1]], cor: pele });
      loft(m, [[.1, .3, .16, .085, .11], [.15, .18, .13, .07, .08], [.16, .09, .14, .048, .05], [.16, .045, .11, .056, .05]],
        { n: 7, seg: 9, cima: [0, 0, -1], osso: [['cT' + L, .5], ['aT' + L, 1]], cor: pele });
      for (const [o, x, z] of [['aF', .14, -.17], ['aT', .16, .055]]) for (const d of [-.028, 0, .028]) bola(m, [x + d, .022, z + Math.abs(d) * .4],
        [.014, .014, .02], { seg: 6, v: 4, osso: o + L, cor: () => F.rgb(C.ch) });
      // asinhas
      const S = [.09, .48, .04], W = [.34, .62, .0], P = [[.56, .7, .16], [.52, .54, .26], [.36, .44, .28]], os = u => u;
      loft(m, [[...S, .024], [.2, .57, 0, .02], [...W, .018]], { n: 4, seg: 6, osso: 'aA' + L, cor: () => mix(C.a, C.b, .4) });
      P.forEach((q, i) => i < 2 && tufo(m, W, [0, 1, 2].map(k => (W[k] + q[k]) / 2 + (k === 1 ? .02 : 0)), q, .014,
          { n: 3, seg: 5, osso: 'aB' + L, c1: mix(C.a, C.b, .4), perfil: t => 1 - t * .8 }));
      folha(m, 3, 3, (u, v) => { const k = v * (1 - .14 * sin(PI * u)); return [0, 1, 2].map(i => lerp(W[i], lerp(P[0][i], P[1][i], u), k)); },
        { osso: () => 'aB' + L, cor: (p, n, u, v) => mix(C.m, C.m2, v) });
      folha(m, 4, 3, (u, v) => { const k = 1 - .14 * sin(PI * u), a = [0, 1, 2].map(i => lerp(W[i], S[i], u)),
          b = [0, 1, 2].map(i => lerp(P[1][i], [.1, .4, .2][i], u)); return [0, 1, 2].map(i => lerp(a[i], b[i], v * k)); },
        { osso: (u, v) => u < .4 ? 'aB' + L : 'aA' + L, cor: (p, n, u, v) => mix(C.m, C.m2, v * .8) });
    });
    for (let i = 0; i < 9; i++) { const t = [.12, .22, .32, .42, .52, .62, .72, .82, .9][i], q = PL(t, PI / 2, -.01), h = .075 * (1 - t * .5);
      tufo(m, q.p, [0, q.p[1] + h, q.p[2] + .01], [0, q.p[1] + h, q.p[2] + h * 1.1], [.018, .035],
        { n: 3, seg: 5, cima: [0, 0, 1], osso: q.p[2] < .04 ? 'peito' : q.p[2] < .27 ? 'corpo' : q.p[2] < .42 ? 'rb1' : q.p[2] < .58 ? 'rb2' : 'rb3', c1: C.m,
          c2: C.m2 }); } for (let i = 0; i < 3; i++) tufo(m, [0, .93 - i * .012, -.12 + i * .09], [0, 1.0 - i * .02, -.1 + i * .09],
      [0, .985 - i * .02, -.02 + i * .09], [.018, .034], { n: 3, seg: 5, cima: [0, 0, 1], osso: 'cabeca', c1: C.m, c2: C.m2 });
    // chaminha na ponta da cauda
    for (const [x, l] of [[0, .2], [.05, .13], [-.05, .13]]) tufo(m, [x * .4, .28, .75], [x, .36, .82], [x * .8, .3 + l, .84], [.045, .035],
      { n: 4, seg: 5, osso: 'rb4', traco: 0, cor: (p, n, t) => [...mix(C.luz, [1, .95, .6], 1 - t), .8] }); return m;
  };
  Reg.bicho.filhote_dragao = { nome: 'Filhote de dragão', modelo: e => 'filhote_dragao' + (e.var || ''), w: .3, h: .95, hp: 90, dano: 9, vel: 4.6, def: 4,
    xp: 0, time: 'aliado', som: 'filhote', elem: 'fogo', saque: [], longe: 90, companheiro: 1, comp: { tipo: 'atirador', visao: 12, segue: 1 },
    golpes: [{ nome: 'faisca', tipo: 'projetil', alc: 9, dano: 9, prep: .4, dur: .2, rec: .4, cd: 1.8, elem: 'fogo', vel: 14, raio: .4 },
      { nome: 'mordida', tipo: 'corpo', alc: 1.6, dano: 11, prep: .25, dur: .2, rec: .3, cd: 1.2 }], inicia(e) { e.var = e.var ?? ''; },
    anima(e, p, t) {
      const g = F.golpe(e), voa = e.est === 'voa', q = F.anda4(e, p, t, { perna: .26, vel: 2.6, amp: .6, salto: 1.4 }), k = 1 - q.ka;
      F.vida(e, p, t, k, { olha: 1.2 }); F.inclina(e, p, .1); const f = t * (voa ? 17 : 3 + q.r * 5), am = voa ? .8 : .1 + q.g * .5;
      for (const [s, j] of [['D', 1], ['E', -1]]) {
        p.r('aA' + s, 0, j * (voa ? 0 : -.5), j * (sin(f) * am + (voa ? .1 : -.1))).r('aB' + s, 0, j * (voa ? 0 : -.6), j * sin(f - .9) * am * .8);
        p.r('orelha' + s, 0, j * (-.15 + sin(t * 1.3 + j) * .08 - q.g * .3), j * (F.mola(e, 'or', -p.D[p.i('corpo') * 3 + 1] * 5, 90, 7)));
        if (voa) p.r('bF' + s, -.5).r('cT' + s, -.7); }
      for (let i = 1; i < 5; i++) p.r('rb' + i, .06 * i - .06, sin(t * (2.2 + q.r * 2) - i * .7) * .2);
      p.soma('cabeca', 0, 0, sin(t * .6 + e.ph) * .09 * k).t('corpo', 0, p.D[p.i('corpo') * 3 + 1] + (voa ? .25 - sin(f) * .03 : 0), 0);
      const ch = 1 + sin(t * 13) * .12; p.s('rb4', 1, ch, ch);
      if (g.nome) { p.soma('cabeca', g.arma * .4 - g.f * .25).soma('pescoco', g.arma * .15 - g.f * .2).soma('boca', -.7 * g.f - .1 * g.a);
        p.t('corpo', 0, p.D[p.i('corpo') * 3 + 1], g.arma * .06 - g.f * .12); }
      if (e.est === 'dorme') { p.t('corpo', 0, -.13, 0); for (const s of ['D', 'E']) p.r('bF' + s, .9).r('cT' + s, .9);
        p.r('pescoco', -.5, .3).r('cabeca', -.1, .3); for (let i = 1; i < 5; i++) p.r('rb' + i, 0, .5); }
      if (e.senta || e.est === 'senta') { p.r('corpo', .5).t('corpo', 0, -.05, 0).soma('cabeca', -.45);
        for (const s of ['D', 'E']) p.r('cT' + s, .8).r('bF' + s, -.2); } } };
})();

(() => {
  // ============================== invocações ==============================
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido, ossos, pedra } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos, V3 = X34;
  // surge e some: cresce do chão nos primeiros instantes (e.idade) e encolhe quando o tempo acaba (e.vida)
  const surge = (e, p) => { const k = sm(0, .55, e.idade ?? 1), f = e.vida !== undefined && e.vida < .6 ? sm(0, .6, e.vida) : 1, q = Math.max(.02, k * f),
    x = 1 + .18 * sin(PI * k); p.s('raiz', q * (2 - x), q * x, q * (2 - x)); };
  const aliado = o => ({ time: 'aliado', def: 6, xp: 0, saque: [], invocado: 1, longe: 160, moedas: [0, 0], ...o });

  // ---------- lobo lunar ----------
  Reg.modelo.lobo_lunar = () => {
    const m = F.nova(), A = 0x6f86e8, B = 0x2f3596, V = 0xe6f0ff, L = [.5, .92, 1];
    ossos(m, [['corpo', 'raiz', 0, 1.2, .5], ['peito', 'corpo', 0, 1.22, -.1], ['pescoco', 'peito', 0, 1.36, -.66], ['cabeca', 'pescoco', 0, 1.74, -.98],
        ['boca', 'cabeca', 0, 1.7, -1.22], ['olhos', 'cabeca', 0, 1.93, -1.35], ['orelha#', 'cabeca', .15, 2.03, -.98], ['bF#', 'peito', .2, 1.1, -.55],
        ['aF#', 'bF#', .22, .62, -.5], ['mF#', 'aF#', .22, .16, -.55], ['cT#', 'corpo', .2, 1.14, .6], ['aT#', 'cT#', .24, .72, .45],
        ['mT#', 'aT#', .23, .4, .72], ['juba', 'pescoco', 0, 1.6, -.7]]);
    const RB = [[0, 1.26, .88, .09], [0, 1.32, 1.15, .15], [0, 1.3, 1.5, .235], [0, 1.18, 1.9, .27], [0, 1.1, 2.3, .23], [0, 1.16, 2.7, .12],
      [0, 1.3, 3.0, .01]], SR = curva(RB), rb = F.cadeia(m, 'rb', 'corpo', [0, .22, .42, .62, .82].map(t => SR(t).slice(0, 3)));
    const pelo = (p, n) => mix(mix(A, B, sm(.1, .95, n[1])), V, sm(-.15, -.75, n[1])),
        BO = [[0, 1.28, -.9, .15, .19], [0, 1.26, -.72, .3, .3, .35], [0, 1.2, -.32, .325, .3, .39], [0, 1.2, .14, .25, .25, .27],
      [0, 1.22, .54, .27, .28, .25], [0, 1.22, .84, .19, .21, .2], [0, 1.22, .97, .07, .09]];
    loft(m, BO, { n: 14, seg: 13, osso: (t, p) => p[2] < .15 ? 'peito' : 'corpo', cor: pelo });
    loft(m, [[0, 1.28, -.58, .29, .33], [0, 1.52, -.82, .235, .26], [0, 1.78, -1.0, .19, .21]],
      { n: 5, seg: 12, cima: [0, 0, -1], bico: [0, 0], osso: 'pescoco', cor: (p, n) => mix(pelo(p, [0, n[2], 0]), V, sm(.1, .7, -n[2])) });
    // juba de chama fria
    const ch = (os, a, b, c, w, k = 1) => tufo(m, a, b, c, [w, w * .55],
      { n: 5, seg: 5, osso: os, cor: (p, n, t) => [...mix(mix(A, B, .4), L, sm(.25, 1, t)), sm(.35, 1, t) * .6 * k] });
    for (let i = 0; i < 9; i++) { const y = 2.02 - i * .1, z = -.92 + i * .16;
      for (const x of [-.12, 0, .12]) ch(i < 5 ? 'juba' : 'peito', [x, y - .06, z], [x * 1.6, y + .16, z + .22],
        [x * 2.1, y + .1 - i * .015, z + .56 + (i % 2) * .12], .13); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) ch('pescoco', [s * .17, 1.82 - i * .13, -.98 + i * .06], [s * .34, 1.72 - i * .13, -.92 + i * .08],
      [s * .36, 1.5 - i * .14, -.68 + i * .1], .11, .6);
    for (const [x, y, l] of [[0, 1.5, .4], [-.1, 1.44, .36], [.1, 1.44, .36], [-.05, 1.3, .32], [.05, 1.3, .32]]) tufo(m, [x, y, -.98],
      [x * 1.4, y - .12, -1.12], [x * 1.3, y - l, -.98], [.1, .06], { n: 4, seg: 6, osso: 'pescoco', c1: V, c2: mix(V, L, .4), cima: [0, 0, -1] });
    const CB = [[0, 1.87, -.8, .18, .18], [0, 1.93, -.95, .265, .235, .215], [0, 1.925, -1.13, .275, .225, .2], [0, 1.85, -1.29, .205, .165, .15],
      [0, 1.77, -1.4, .125, .1, .1], [0, 1.755, -1.53, .1, .085, .072], [0, 1.755, -1.61, .062, .06, .052]], ol = F.face(CB, -1.26, 1.93, -.008);
    m.usa('cabeca'); loft(m, CB, { n: 17, seg: 15, cor: (p, n) => mix(pelo(p, n), V, sm(1.83, 1.77, p[1])) }); m.cor(0x1c1c44, { mat: 'olho' });
    bola(m, [0, 1.8, -1.645], [.046, .037, .035], { seg: 9, v: 6 }); m.usa('boca');
    loft(m, [[0, 1.67, -1.2, .145, .02, .06], [0, 1.665, -1.4, .1, .018, .045], [0, 1.68, -1.56, .055, .014, .03]], { n: 6, seg: 9, cor: () => F.rgb(V) });
    m.cor(0x7a2a5a, { contorno: 0 }); folha(m, 2, 2, (u, v) => [(u * 2 - 1) * .08, 1.69, lerp(-1.22, -1.52, v)]);
    // lua crescente na testa
    m.usa('cabeca'); m.cor(L, { emis: 1, contorno: 0 });
    m.em({ p: [0, 2.125, -1.175], r: [-.9, 0, 0] },
      () => m.extruda([...Array(11)].map((_, i) => { const a = -2.2 + i / 10 * 4.4; return [sin(a) * .095, -cos(a) * .095];
            }).concat([...Array(9)].map((_, i) => { const a = 1.75 - i / 8 * 3.5; return [sin(a) * .085, .042 - cos(a) * .085]; })), .03));
    m.dupla((s, X) => { m.usa('olhos');
        olho(m, ol.p, [ol.n[0] - .1, .08, ol.n[2] - .4], [.07, .064], { iris: [.75, 1, 1], iris2: 0x3a8af0, pupila: 'fenda', lado: s, emis: .75, seg: 14 });
        tufo(m, [ol.p[0] - .08, 1.985, -1.35], [ol.p[0] + .02, 2.055, -1.3], [ol.p[0] + .085, 2.04, -1.14], [.02, .034],
          { n: 4, seg: 5, osso: 'cabeca', c1: B });
        for (const [z, h, o, g] of [[-1.55, .085, 'cabeca', 1], [-1.44, .05, 'cabeca', 1], [-1.5, .065, 'boca', -1]]) tufo(m, [.055, 1.7, z],
          [.056, 1.7 - h * .6 * g, z], [.053, 1.7 - h * g, z + .015], .016, { n: 2, seg: 5, osso: o, c1: 0xffffff, traco: 0 });
      const O = [[.16, 2.06, -.96, .115, .065], [.21, 2.25, -.94, .098, .05], [.255, 2.46, -.9, .004, .004]];
      loft(m, O, { n: 6, seg: 8, cima: [0, 0, -1], osso: 'orelha' + X, cor: (p, n, t) => [...mix(mix(A, B, .4), L, sm(.7, 1, t) * .8), sm(.7, 1, t) * .3] });
      folha(m, 2, 4, (u, v) => { const q = curva(O)(.05 + v * .7), w = q[3] * .6 * (1 - v * .3); return [q[0] + (u - .5) * 2 * w, q[1], q[2] - q[4] - .002];
          }, { osso: 'orelha' + X, cor: () => mix(B, 0xb08af0, .6) });
      const pt = (p, n) => mix(pelo(p, [n[0], n[1] * .3 + .25, n[2]]), V, sm(.6, .1, p[1]) * .55);
      loft(m, [[.17, 1.24, -.55, .14, .22], [.21, .92, -.52, .12, .14], [.22, .62, -.49, .085, .092], [.22, .36, -.53, .068, .072],
          [.22, .15, -.55, .072, .074]], { n: 10, seg: 9, cima: [0, 0, -1], osso: [['bF' + X, .5], ['aF' + X, .92], ['mF' + X, 1]], cor: pt });
      loft(m, [[.16, 1.24, .58, .16, .28, .25], [.23, .95, .5, .155, .22, .2], [.25, .68, .46, .1, .12], [.235, .42, .7, .07, .076, .09],
          [.23, .2, .72, .066, .07], [.23, .12, .68, .072, .074]], { n: 12, seg: 9, cima: [0, 0, -1], osso: [['cT' + X, .37], ['aT' + X, .61], ['mT' + X, 1]],
          cor: pt }); for (const [z, o] of [[-.62, 'mF'], [.6, 'mT']]) {
        bola(m, [.225, .075, z], [.095, .075, .13], { seg: 9, v: 6, osso: o + X, cor: () => F.rgb(V) });
        for (const d of [-.055, 0, .055]) tufo(m, [.225 + d, .06, z - .1], [.225 + d * 1.2, .06, z - .15], [.225 + d * 1.2, .01, z - .19], .02,
          { n: 2, seg: 5, osso: o + X, c1: L, emis: .7, traco: 0 });
        ch(o === 'mF' ? 'aF' + X : 'aT' + X, [.24, .5, z + .1], [.3, .48, z + .28], [.3, .62, z + .42], .06); } });
    loft(m, RB, { n: 16, seg: 10, osso: rb, bico: [.5, 0], cor: (p, n, t) => [...mix(mix(A, B, .3 + .4 * sm(0, 1, n[1])), L, sm(.55, 1, t)),
          sm(.55, 1, t) * .5] }); for (let i = 0; i < 12; i++) { const t = .22 + i * .055, q = SR(t), a = i * 2.4;
      ch(rb(t), [q[0] + cos(a) * q[3] * .6, q[1] + sin(a) * q[3] * .6, q[2]], [q[0] + cos(a) * q[3] * 1.3, q[1] + sin(a) * q[3] * 1.3, q[2] + .2],
        [q[0] + cos(a) * q[3] * 1.3, q[1] + sin(a) * q[3] * 1.35, q[2] + .6], .1); }
    return F.eterea(m, { a: 0x2a35a8, b: 0xcfeaff, k: .4, em: .14 });
  };
  Reg.bicho.lobo_lunar = aliado({ nome: 'Lobo lunar', modelo: 'lobo_lunar', w: .55, h: 1.7, hp: 160, dano: 22, vel: 6.4, som: 'lobo', elem: 'gelo',
      comp: { tipo: 'saltador', visao: 20, medo: 0 }, golpes: [{ nome: 'mordida', tipo: 'corpo', alc: 2.6, dano: 22, prep: .22, dur: .2, rec: .3, cd: .9 },
        { nome: 'bote', tipo: 'salto', alc: 8, dano: 34, prep: .4, dur: .45, rec: .4, cd: 4, vel: 15 }],
    extra(e, R, cam, G, p) { F.sopra(e, 'lu', .09, p, 'rb4', [rnd(-.2, .2), 1.2, 2.5], cam, 45, (x, y, z) => F.fagulha(x, y, z, [.5, .85, 1], .16));
      F.sopra(e, 'ju', .16, p, 'juba', [rnd(-.2, .2), 1.9, -.4], cam, 45, (x, y, z) => F.fagulha(x, y, z, [.5, .85, 1], .13)); },
    anima(e, p, t, G) { surge(e, p); const g = F.golpe(e), q = F.anda4(e, p, t, { perna: 1.08, vel: 3.2, amp: .44 }), k = 1 - q.ka; F.vida(e, p, t, k);
      F.inclina(e, p, .08); p.r('juba', sin(t * 3) * .04 - q.g * .15, sin(t * 2.3) * .05);
      for (let i = 1; i < 6; i++) p.r('rb' + i, sin(t * 2 - i * .8) * .08 + q.g * .06 - (i === 1 ? .1 * k : 0), sin(t * 1.6 - i * .7) * .13);
      for (const [s, j] of [['D', 1], ['E', -1]]) p.r('orelha' + s, -.35 * q.g - g.arma * .6, 0, j * -.05);
      p.r('boca', -.1 * q.g - .65 * g.a * (1 - sm(.5, .85, g.dur)) * (1 - g.r));
      const y = p.D[p.i('corpo') * 3 + 1];
      if (g.nome === 'bote') { p.t('corpo', 0, y - g.arma * .35 + g.f * .2, g.arma * .25).soma('corpo', g.arma * -.08 + g.f * .25);
        for (const s of ['D', 'E']) p.soma('bF' + s, g.arma * .7 + g.f * 1.1).soma('aF' + s, -g.arma * .9).soma('cT' + s,
          g.arma * .6 - g.f * 1.1).soma('aT' + s, -g.arma * .8 + g.f * .3).soma('mT' + s, g.arma * .7); } else if (g.nome) {
        p.t('corpo', 0, y - g.arma * .08, g.arma * .15 - g.f * .45).soma('pescoco', g.arma * .3 - g.f * .3).soma('cabeca', g.arma * .1 + g.f * .15, 0,
          g.f * .3); }
      if (e.est === 'conjura') p.soma('pescoco', .75).soma('cabeca', .55).soma('boca', -.45);
      if (G && G.sky && G.sky.night > .3) F.luz(G, e.x, e.y + 1.4, e.z, 8, [.3, .5, 1.1]); } });

  // ---------- golem rúnico ----------
  Reg.modelo.golem_runico = () => {
    const m = F.nova(), P1 = 0x8f8cc4, P2 = 0x4a4684, L = [.3, .95, 1], OURO = 0xffd07a;
    ossos(m, [['corpo', 'raiz', 0, 1.2, 0], ['peito', 'corpo', 0, 1.45, 0], ['cabeca', 'peito', 0, 2.5, -.2], ['olhos', 'cabeca', 0, 2.66, -.5],
        ['ombro#', 'peito', .95, 2.3, 0], ['braco#', 'ombro#', 1.2, 1.85, 0], ['mao#', 'braco#', 1.3, 1.05, -.1], ['perna#', 'corpo', .36, 1.05, 0],
        ['pe#', 'perna#', .4, .52, 0], ['giro', 'peito', 0, 1.9, 0], ['coracao', 'peito', 0, 1.95, -.3]]);
    const cor = (p, n) => mix(mix(P2, P1, sm(-.6, .7, n[1] + n[2] * -.25)), 0xc4c0ea, sm(.75, 1, n[1]) * .7),
        R = (o, c, r, s, x = {}) => pedra(m, c, r, s, { osso: o, cor, ...x });
    R('peito', [0, 2.02, .04], [.82, .6, .52], 3, { seg: 10, v: 6 }); R('peito', [0, 2.5, .22], [.5, .24, .34], 4);
    R('corpo', [0, 1.22, 0], [.4, .26, .32], 5); R('peito', [0, 2.12, .5], [.42, .4, .24], 6);
    m.usa('coracao'); m.cor(L, { emis: 1, contorno: 0 }); m.em({ p: [0, 1.98, -.52], r: [0, 0, PI / 4] }, () => m.caixa(0, 0, 0, .2, .2, .1, .02));
    m.cor(OURO, { mat: 'metal' }); aro(m, [0, 1.98, -.5], .24, [.03, .05], { seg: 20, lados: 6 });
    const runa = (o, p, r, e, q) => m.em({ p, r }, () => { m.usa(o); m.cor(L, { emis: .95, contorno: 0 });
        const T = [[[0, .16, 0, -.16], [-.09, .06, 0, .16], [.09, .06, 0, .16]], [[-.08, .15, -.08, -.15], [-.08, .0, .08, .13], [-.08, 0, .08, -.13]],
          [[-.09, .14, .09, .14], [0, .14, 0, -.16], [-.07, -.02, .07, -.02]]][q % 3];
        for (const [a, b, c, d] of T) { const l = Math.hypot(c - a, d - b), g = Math.atan2(d - b, c - a);
          m.em({ p: [(a + c) / 2 * e, (b + d) / 2 * e, 0], r: [0, 0, g] }, () => m.caixa(0, 0, 0, l * e + .03, .032 * e, .05)); } });
    R('cabeca', [0, 2.7, -.22], [.3, .25, .3], 11); R('cabeca', [0, 2.93, -.18], [.24, .1, .26], 12); m.usa('olhos'); m.cor(L, { emis: 1, contorno: 0 });
    for (const s of [-1, 1]) m.em({ p: [s * .115, 2.69, -.52], r: [0, s * -.15, s * -.25] }, () => m.caixa(0, 0, 0, .13, .055, .06, .02)); m.usa('cabeca');
    R('cabeca', [0, 2.51, -.42], [.2, .09, .1], 13);
    m.dupla((s, X) => { R('ombro' + X, [1.06, 2.34, .02], [.42, .38, .4], 21); R('braco' + X, [1.24, 1.78, 0], [.2, .22, .2], 22);
        R('braco' + X, [1.33, 1.3, -.04], [.35, .44, .37], 23, { seg: 9 }); R('mao' + X, [1.33, .7, -.12], [.33, .26, .32], 24);
        for (const [x, z] of [[1.12, -.36], [1.33, -.42], [1.53, -.36]]) R('mao' + X, [x, .56, z], [.1, .17, .12], 25 + x * 10 | 0, { seg: 6, v: 4 });
        R('mao' + X, [1.0, .62, -.16], [.1, .14, .11], 31, { seg: 6, v: 4 }); R('perna' + X, [.38, .84, 0], [.22, .27, .24], 41);
        R('pe' + X, [.42, .3, -.06], [.29, .3, .36], 42); R('pe' + X, [.42, .1, -.3], [.24, .12, .2], 43);
      runa('peito', [.44, 2.06, -.5], [.05, -.35, 0], 1.25, 0); runa('ombro' + X, [1.12, 2.36, -.42], [0, -.1, 0], 1.1, 1);
      runa('braco' + X, [1.36, 1.34, -.42], [0, -.1, 0], 1.6, 2); runa('pe' + X, [.44, .38, -.43], [.1, 0, 0], .9, 1); m.cor(L, { emis: .9, contorno: 0 });
      for (const [o, x, y, r] of [['braco', 1.18, 2.02, .085], ['mao', 1.31, .92, .1], ['perna', .38, 1.06, .09], ['pe', .4, .6, .085]]) { m.usa(o + X);
        bola(m, [x, y, 0], r, { seg: 8 }); }
      m.usa('ombro' + X); for (const [x, y, z, h, a] of [[1.12, 2.62, .05, .46, .25], [.94, 2.66, .12, .32, -.1], [1.26, 2.56, .16, .3, .5]]) loft(m,
        [[x, y, z, .075], [x + sin(a) * h * .7, y + h * .7, z + .04, .06], [x + sin(a) * h, y + h, z + .05, .003]],
        { n: 2, reto: 1, seg: 5, bico: [0, 0], cima: [0, 0, 1], cor: (p, n, t) => [...mix(0x4a6af0, L, t), .3 + t * .5] }); });
    m.usa('giro'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU;
      pedra(m, [cos(a) * 1.75, 2.5 + sin(a * 2) * .25, sin(a) * 1.75], [.13, .15, .13], 60 + i, { osso: 'giro', cor, seg: 6, v: 4 }); }
    m.cor(L, { emis: .7, contorno: 0 }); m.em({ p: [0, 2.5, 0], r: [PI / 2, 0, 0] }, () => aro(m, [0, 0, 0], 1.75, .014, { seg: 40, lados: 4 }));
    return m;
  };
  Reg.bicho.golem_runico = aliado({ nome: 'Golem rúnico', modelo: 'golem_runico', w: .95, h: 2.9, hp: 480, dano: 40, vel: 2.6, def: 18, peso: .1,
      som: 'golem', elem: 'terra', comp: { tipo: 'guarda', visao: 16, medo: 0, protege: 1 },
      golpes: [{ nome: 'soco', tipo: 'corpo', alc: 3, dano: 40, prep: .5, dur: .25, rec: .5, cd: 1.6, raio: 1.6 },
        { nome: 'pisao', tipo: 'area', alc: 4.5, dano: 52, prep: .8, dur: .3, rec: .8, cd: 7, raio: 4.5, elem: 'terra' }],
    anima(e, p, t) { surge(e, p); const g = F.golpe(e), r = F.ritmo(e, 1.8), ka = Math.min(1, r), an = e.andou || 0;
      e._f = (e._f || 0) + (an - (e._an ?? an)) / 2.1 * TAU; e._an = an; const f = e._f, b = sin(t * 1.4 + e.ph);
      p.t('corpo', 0, Math.abs(cos(f)) * .1 * ka + b * .015, 0).r('corpo', -.06 * ka, sin(f) * -.1 * ka, sin(f) * .06 * ka).r('peito', -.06 + b * .015,
        sin(f) * .2 * ka, 0).t('peito', 0, b * .02, 0).r('cabeca', .05, ruido.n2(t * .2, e.ph) * .6 * (1 - ka) - sin(f) * .1 * ka).t('cabeca', 0, b * .03, 0);
      for (const [s, j] of [['D', 1], ['E', -1]]) { const q = f + (j > 0 ? 0 : PI), l = Math.max(0, -sin(q)) * ka;
        p.r('perna' + s, cos(q) * .45 * ka + l * .3).r('pe' + s, -l * .5 - cos(q) * .2 * ka).t('perna' + s, 0, l * .08, 0).r('ombro' + s, -cos(q) * .3 * ka,
          0, j * b * .015).t('ombro' + s, 0, sin(t * 1.4 + e.ph - .5) * .03, 0).r('braco' + s, .12 - cos(q) * .15 * ka + ka * .1, 0, j * .04).t('braco' + s,
          0, sin(t * 1.4 + e.ph - .9) * .035, 0).t('mao' + s, 0, sin(t * 1.4 + e.ph - 1.3) * .035, 0); }
      if (g.nome === 'soco') { p.soma('peito', -g.f * .2 + g.arma * .1, g.arma * -.6 + g.f * .6).soma('ombroD', g.arma * -.7 + g.f * 1.6).soma('bracoD',
          g.arma * 1.1 + g.f * .1); p.t('corpo', 0, -g.arma * .1, g.arma * .2 - g.f * .45); }
      if (g.nome === 'pisao') { p.soma('peito', g.arma * .35 - g.f * .5);
        for (const s of ['D', 'E']) p.soma('ombro' + s, g.arma * 2.6 + g.f * .9).soma('braco' + s, g.arma * .3 + g.f * .2);
        p.t('corpo', 0, g.arma * .25 - g.f * .3, 0); }
      const ac = 1 + (g.arma + g.f) * .35 + sin(t * 3) * .06;
      p.s('coracao', 1, 1, 1).s('coracao', ac).r('giro', 0, t * (.5 + g.a * 2)).t('giro', 0, sin(t * .9) * .12, 0); } });

  // ---------- fênix ----------
  Reg.modelo.fenix = () => {
    const m = F.nova(), A = 0xf0452a, B = 0xb01f3a, O = 0xff9a2a, Y = 0xffe07a, L = [1, .86, .45];
    ossos(m, [['corpo', 'raiz', 0, 1.2, 0], ['pescoco', 'corpo', 0, 1.42, -.34], ['cabeca', 'pescoco', 0, 1.86, -.62], ['boca', 'cabeca', 0, 1.86, -.78],
        ['olhos', 'cabeca', 0, 1.94, -.72], ['crista', 'cabeca', 0, 2.06, -.6], ['aA#', 'corpo', .2, 1.42, -.16], ['aB#', 'aA#', .95, 1.48, .02],
        ['aC#', 'aB#', 1.75, 1.5, -.28], ['pe#', 'corpo', .12, 1.0, .06]]);
    const CA = [-.5, -.25, 0, .25,
      .5].map((a, i) => { const pts = [[0, 1.16, .5], [sin(a) * .8, 1.1, .5 + cos(a) * .85], [sin(a) * 1.35, 1.06, .5 + cos(a) * 1.7]];
        F.cadeia(m, 'q' + i + '_', 'corpo', pts); return a; });
    const cf = (k, e0 = 0) => (p, n, t) => [...mix(mix(mix(B, A, sm(0, .25, t)), O, sm(.25, .6, t)), Y, sm(.6, 1, t)), e0 + sm(.3, 1, t) * k];
    loft(m, [[0, 1.42, -.46, .1, .12], [0, 1.32, -.32, .22, .24, .24], [0, 1.22, -.05, .28, .26, .3], [0, 1.18, .24, .2, .2, .22], [0, 1.18, .5, .1, .11],
        [0, 1.2, .66, .03, .03]],
      { n: 12, seg: 13, osso: 'corpo', cor: (p, n) => [...mix(mix(A, B, sm(.3, 1, n[1])), mix(O, Y, sm(-.4, -1, n[1])), sm(.1, -.5, n[1])), .08] });
    for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const z = -.46 + r * .15, y = 1.32 - r * .1, x = i * .085;
      pena(m, [x, y - Math.abs(i) * -.02, z + Math.abs(i) * .05], [x * 1.25, y - .24, z + .12 + Math.abs(i) * .05], .062,
        { cima: [x * 2, -.3, -1], n: 3, seg: 4, arco: .02, osso: r < 1 ? 'pescoco' : 'corpo', c1: O, c2: Y, c3: 0xfff2c0, emis: .15, traco: .3,
          fora: V3.un([x * 2, -.1, -1]) }); }
    loft(m, [[0, 1.36, -.32, .17, .19], [0, 1.6, -.5, .11, .125], [0, 1.82, -.6, .095, .1]],
      { n: 7, seg: 11, cima: [0, 0, -1], bico: [0, 0], osso: 'pescoco', cor: (p, n) => [...mix(mix(A, B, sm(0, 1, n[2])), O, sm(.2, 1, -n[2])), .08] });
    m.usa('cabeca'); const CB = [[0, 1.9, -.5, .09, .09], [0, 1.94, -.62, .13, .12, .115], [0, 1.92, -.74, .1, .085, .085], [0, 1.895, -.82, .055, .05, .05]],
        ol = F.face(CB, -.7, 1.945, -.003); loft(m, CB, { n: 9, seg: 12, cor: (p, n) => [...mix(A, Y, sm(.1, -.8, n[1])), .1] });
    loft(m, [[0, 1.905, -.8, .05, .045, .025], [0, 1.9, -.92, .034, .034, .014], [0, 1.865, -1.02, .01, .014, .006], [0, 1.83, -1.04, .002, .002]],
      { n: 6, seg: 8, cor: (p, n, t) => mix(0xffc04a, 0x8a3a1a, t) });
    loft(m, [[0, 1.875, -.8, .04, .008, .022], [0, 1.862, -.94, .012, .005, .01]], { n: 3, seg: 7, osso: 'boca', cor: () => F.rgb(0xe09a3a) });
    for (const [x, l, y] of [[0, .62, .2], [-.05, .5, .12], [.05, .5, .12], [-.08, .36, .02], [.08, .36, .02]]) tufo(m, [x * .6, 2.03, -.62],
      [x * 1.5, 2.22 + y, -.52], [x * 2.4, 2.08 + y, -.6 + l], [.035, .05], { n: 6, seg: 5, osso: 'crista', cor: cf(.9), traco: .4 });
    m.dupla((s, X) => { m.usa('olhos');
        olho(m, ol.p, [ol.n[0], .08, ol.n[2] - .2], [.032, .036], { iris: [.6, 1, 1], iris2: 0x1c7ac0, lado: s, emis: .6, seg: 12 });
        tufo(m, [ol.p[0] - .02, 1.985, -.76], [ol.p[0] + .02, 2.0, -.7], [ol.p[0] + .05, 1.98, -.56], [.012, .018],
          { n: 4, seg: 4, osso: 'cabeca', c1: B, c2: Y });
      const BR = [[.12, 1.4, -.16, .13, .1], [.55, 1.46, -.06, .11, .075], [.95, 1.48, .02, .085, .06], [1.4, 1.5, -.18, .07, .045],
        [1.75, 1.5, -.28, .05, .035], [2.15, 1.49, -.16, .015, .012]], on = x => x < .95 ? 'aA' + X : x < 1.72 ? 'aB' + X : 'aC' + X;
      loft(m, BR, { n: 14, seg: 9, osso: (t, p) => on(p[0]), cor: (p, n) => [...mix(A, B, sm(.2, 1, n[1]) * .7), .08] });
      const Sb = curva(BR), P1 = [];
      for (let i = 0; i < 9; i++) { const k = i / 8, a = lerp(1.35, .16, Math.pow(k, .8)), l = lerp(1.25, 1.75, sin(PI * Math.min(1, k * .8 + .2))),
        o = Sb(lerp(.78, .97, k)); P1.push([o, [o[0] + cos(a) * l, o[1] - .05, o[2] + sin(a) * l], .13, 'aC' + X]); }
      for (let i = 0; i < 9; i++) { const k = i / 8, o = Sb(lerp(.12, .72, k)), l = lerp(.95, 1.25, k), a = lerp(1.62, 1.38, k);
        P1.push([o, [o[0] + cos(a) * l, o[1] - .06, o[2] + sin(a) * l], .125, on(o[0] + .05)]); }
      P1.forEach(([o, b, w, os], i) => pena(m, [o[0], o[1] - .02 - (i % 2) * .012, o[2]], b, w,
          { n: 5, seg: 4, arco: .05, esp: .012, osso: os, cor: cf(.85), traco: .5 }));
      for (let i = 0; i < 11; i++) { const k = i / 10, o = Sb(lerp(.08, .9, k)), a = lerp(1.6, .6, k), l = lerp(.55, .7, k);
        pena(m, [o[0], o[1] + o[4] * .7, o[2] - .04], [o[0] + cos(a) * l, o[1] + .02, o[2] + sin(a) * l], .11,
          { n: 4, seg: 4, arco: .05, esp: .012, osso: on(o[0] + .05), cor: (p, n, t) => [...mix(mix(B, A, t * 1.5), O, sm(.6, 1, t)), t * .2], traco: .5 }); }
      loft(m, [[.12, 1.02, .06, .075, .09], [.13, .82, .1, .035], [.13, .66, .02, .022]],
        { n: 5, seg: 7, cima: [0, 0, -1], osso: 'pe' + X, cor: (p, n, t) => mix(A, 0xffc04a, sm(.3, .6, t)) });
      for (const a of [-.5, 0, .5, PI]) tufo(m, [.13, .66, .02], [.13 + sin(a) * .1, .68, .02 - cos(a) * .1], [.13 + sin(a) * .15, .58, .02 - cos(a) * .15],
        .02, { n: 3, seg: 5, osso: 'pe' + X, c1: 0xffc04a, c2: 0x7a3a2a }); });
    CA.forEach((a, i) => { const l = 2.9 - Math.abs(a) * 1.1, L2 = [];
        for (let j = 0; j <= 7; j++) { const t = j / 7;
          L2.push([sin(a) * l * t * .85, 1.17 - t * .1 + sin(t * PI) * .06, .45 + cos(a) * l * t, [.05, .06, .05, .06, .1, .17, .13, .004][j],
              [.03, .03, .025, .022, .02, .018, .014, .002][j]]); }
        loft(m, L2, { n: 14, seg: 6, bico: [.3, 0], osso: t => 'q' + i + '_' + (t < .3 ? 1 : t < .6 ? 2 : 3), cor: cf(.95), traco: .5 });
        const e = curva(L2)(.74); m.cor([.35, 1, .95], { emis: .9, contorno: 0 }); m.usa('q' + i + '_3');
        bola(m, [e[0], e[1] + .02, e[2]], [.075, .012, .1], { seg: 9, v: 4 }); m.cor(0xc0203a, { contorno: 0 });
        bola(m, [e[0], e[1] + .028, e[2]], [.035, .012, .05], { seg: 8, v: 4 }); });
    return m;
  };
  Reg.bicho.fenix = aliado({ nome: 'Fênix', modelo: 'fenix', w: .6, h: 1.8, hp: 190, dano: 26, vel: 7.5, voa: 1, som: 'fenix', elem: 'fogo',
      comp: { tipo: 'voador', visao: 24, medo: 0, altura: 4, cura: 1 },
      golpes: [{ nome: 'pena_ignea', tipo: 'projetil', alc: 16, dano: 24, prep: .35, dur: .3, rec: .35, cd: 1.7, elem: 'fogo', vel: 18, raio: .6, n: 3 },
        { nome: 'mergulho', tipo: 'investida', alc: 14, dano: 42, prep: .5, dur: .6, rec: .5, cd: 6, vel: 20 }],
    extra(e, R, cam, G, p) { for (const [s, j] of [['D', 1], ['E', -1]]) F.sopra(e, 'as' + s, .11, p, 'aC' + s, [j * 3.1, 1.45, .3], cam, 60,
        (x, y, z) => Fx.solta('brasa', x, y, z, { n: .25, esc: .9 }));
      F.sopra(e, 'rb', .1, p, 'q2_3', [0, 1.1, 3], cam, 60, (x, y, z) => Fx.solta('brasa', x, y, z, { n: .3 })); },
    anima(e, p, t, G) { surge(e, p); const g = F.golpe(e), mer = g.nome === 'mergulho' ? g.i * (1 - g.r) : 0,
      f = e._fv = (e._fv || e.ph) + clamp((e.idade || 0) - (e._tv || 0), 0, .1) * (6.2 + g.arma * 5); e._tv = e.idade || 0; const S = sin(f + .3 * sin(f)),
      A = 1 - mer, w = clamp(e._w || 0, -1, 1);
      p.t('corpo', 0, .35 - S * .16 * A, 0).r('corpo', .28 * (1 - Math.min(1, Math.hypot(e.vx, e.vz) / 5)) + (e._p || 0) * .5 - mer * .7 + g.arma * .3, 0,
        w * .4);
      for (const [s, j] of [['D', 1], ['E', -1]]) p.r('aA' + s, .12 * cos(f) * A, j * -.35 * mer,
        j * (S * .68 * A + .14 + g.arma * .35 + mer * .5)).r('aB' + s, 0, j * mer * .7, j * (sin(f - .8) * .5 * A + .05)).r('aC' + s, 0, j * -mer * 1.3,
        j * sin(f - 1.4) * .5 * A).r('pe' + s, 1.1 + sin(t * 2) * .05 - mer * 2.2);
      p.r('pescoco', sin(f - .5) * .06 - .1 - mer * .5, ruido.n2(t * .3, e.ph) * .3).r('cabeca', .1 - sin(f - .5) * .05 + g.f * .1,
        ruido.n2(t * .3, e.ph) * .3).r('boca', -.35 * (g.arma + g.f)).r('crista', sin(t * 4) * .06, sin(t * 3) * .05);
      for (let i = 0; i < 5; i++) for (let k = 1; k < 4; k++) p.r('q' + i + '_' + k, sin(f * .5 - k * .8 + i * .3) * .15 - (k === 1 ? .22 : -.05),
        sin(t * 1.7 - k * .7 + i * .8) * .12 - w * .1); p.s('olhos', 1, F.pisca(e, t), 1); if (G) F.luz(G, e.x, e.y + 1.4, e.z, 9, [1.5, .7, .25]); } });

  // ---------- serpente-maré ----------
  Reg.modelo.serpente_mare = () => {
    const m = F.nova(), A = 0x2f8ae8, B = 0x1c3fae, V = 0xdafcff, L = [.4, 1, .95], EX = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * TAU * 1.25 + .6, s = sm(.42, .75, t), r = lerp(1.15, .12, s);
      EX.push([sin(a) * r * (1 - s * .75), .28 + t * .35 + sm(.35, 1, t) * 2.6, cos(a) * r * (1 - s) + s * lerp(.55, -.35, sm(.6, 1, t)),
          lerp(.1, .34, sm(0, .45, t)) * lerp(1, .72, sm(.65, 1, t))]); }
    const S = curva(EX), NB = 12; let pai = 'raiz'; for (let i = 0; i < NB; i++) { m.osso('c' + i, pai, ...S(i / NB).slice(0, 3)); pai = 'c' + i; }
    const T = S(1); ossos(m, [['cabeca', pai, T[0], T[1], T[2]], ['boca', 'cabeca', 0, T[1] - .1, T[2] - .1], ['olhos', 'cabeca', 0, T[1] + .2, T[2] - .45],
        ['barb#', 'cabeca', .24, T[1] + .1, T[2] - .1], ['agua', 'raiz', 0, .1, 0], ['agua2', 'raiz', 0, .1, 0], ['gotas', 'raiz', 0, 1.4, 0]]);
    const os = t => 'c' + clamp(Math.floor(t * NB), 0, NB - 1), frente = p => [0, 0, -1];
    const pl = F.pele(EX, [0, 1, 0]);
    loft(m, EX, { n: 46, seg: 12, osso: os, bico: [.3, 0],
        cor: (p, n, t) => { const d = V3.un([p[0] * .6, 0, p[2] + .3]), f = t > .55 ? -n[2] : n[1] * -.6 + (n[0] * -d[0] + n[2] * -d[2]) * .2;
          return [...mix(mix(A, B, sm(0, -.9, f) * .8), V, sm(.35, .75, f)), .06]; } });
    // barbatana dorsal contínua
    for (let i = 0; i < 24; i++) { const t = .1 + i * .037, q = S(t), b = S(Math.min(1, t + .035)), d = V3.un([b[0] - q[0], b[1] - q[1], b[2] - q[2]]),
      out = V3.un(t > .55 ? [0, .35, 1] : [q[0], .9, q[2]]), k = V3.dot(out, d), u = V3.un([out[0] - d[0] * k, out[1] - d[1] * k, out[2] - d[2] * k]),
      h = .22 + .42 * sin(PI * clamp((t - .05) / .95, 0, 1));
      tufo(m, [0, 1, 2].map(j => q[j] + u[j] * q[3] * .8), [0, 1, 2].map(j => q[j] + u[j] * (q[3] + h * .7)),
        [0, 1, 2].map(j => q[j] + u[j] * (q[3] + h * .75) - d[j] * h * .75), [.05, .15],
        { n: 4, seg: 4, cima: d, osso: os(t), traco: .5, cor: (p, n, k2) => [...mix(mix(A, B, .3), L, k2), k2 * .55] }); }
    m.em({ p: [T[0], T[1] + .03, T[2]], s: 1.32 },
      () => { m.usa('cabeca'); const CB = [[0, .02, .16, .2, .2], [0, .1, -.06, .29, .24, .2], [0, .1, -.32, .27, .2, .15], [0, .03, -.6, .17, .12, .1],
          [0, .0, -.86, .13, .09, .07], [0, -.01, -1.0, .07, .05, .04]], ol = F.face(CB, -.36, .15, -.006);
        loft(m, CB, { n: 15, seg: 14, cor: (p, n) => mix(mix(A, B, sm(.2, 1, n[1])), V, sm(0, -.6, n[1])) }); m.usa('boca');
        loft(m, [[0, -.1, -.05, .2, .03, .1], [0, -.12, -.4, .17, .025, .08], [0, -.1, -.8, .08, .02, .045]], { n: 8, seg: 11, cor: (p, n) => F.rgb(V) });
        m.cor(0x7a2a7a, { contorno: 0 }); folha(m, 2, 3, (u, v) => [(u * 2 - 1) * lerp(.16, .06, v), -.085, lerp(-.08, -.8, v)]);
      m.dupla((s, X) => { m.usa('olhos');
          olho(m, ol.p, [ol.n[0], .12, ol.n[2] - .25], [.078, .066], { iris: [.95, 1, .7], iris2: 0xf0a02a, pupila: 'fenda', lado: s, emis: .6, seg: 14 });
          loft(m, [[.12, .2, -.62, .03], [.24, .27, -.42, .05, .035], [.32, .28, -.12, .03], [.4, .36, .1, .003]],
            { n: 7, seg: 6, osso: 'cabeca', cor: (p, n, t) => mix(B, L, t) }); const Q = [[.66, .62, .34], [.92, .22, .42], [.74, -.2, .3]],
          b = [.22, .08, .02]; Q.forEach((q, i) => tufo(m, b, l3(b, q, .5), q, .032,
              { n: 4, seg: 5, osso: 'barb' + X, c1: A, c2: L, perfil: t => 1 - t * .85 }));
          for (let i = 0; i < 2; i++) folha(m, 3, 4, (u, v) => { const a = l3(b, Q[i], v), c = l3(b, Q[i + 1], v), q = l3(a, c, u),
              k = 1 - .2 * sin(PI * u) * v; return b.map((w, j) => w + (q[j] - w) * k); },
            { osso: 'barb' + X, cor: (p, n, u, v) => [...mix(A, L, v), .1 + v * .4] });
          for (const [z, h, o, g] of [[-.92, .13, 'cabeca', 1], [-.74, .08, 'cabeca', 1], [-.78, .09, 'boca', -1]]) tufo(m, [.07, -.06, z],
            [.075, -.06 - h * .6 * g, z], [.07, -.06 - h * g, z + .03], .022, { n: 2, seg: 5, osso: o, c1: 0xffffff, traco: 0 });
          for (const [x, y, l] of [[.04, .33, .62], [.12, .3, .55], [.2, .22, .42]]) tufo(m, [x, y, -.05], [x * 1.3, y + .24, .16],
            [x * 1.6, y + .16, .16 + l], [.045, .05], { n: 5, seg: 5, osso: 'cabeca', c1: B, c2: L, emis: t => t * .5 }); }); });
    // redemoinho na base e gotas
    for (const [o, r, h, n, y] of [['agua', 1.7, .55, 16, 0], ['agua2', 1.25, .85, 12, 0]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + .5,
      c = a + .8; tufo(m, [cos(a) * r * .85, y, sin(a) * r * .85], [cos(b) * r * 1.05, y + h * .35, sin(b) * r * 1.05],
        [cos(c) * r * 1.12, y + h * (.75 + (i % 3) * .15), sin(c) * r * 1.12], [.3, .12],
        { n: 5, seg: 5, osso: o, cima: [cos(b), 0, sin(b)], traco: 0, mat: 'energia',
          cor: (p, q, t) => [...mix(mix(A, [.5, .85, 1], .4), [.95, 1, 1], t), .1 + t * .3] }); } m.usa('gotas'); m.cor([.6, .95, 1], { mat: 'energia' });
    { const r = rngOf(8); for (let i = 0; i < 14; i++) { const a = r() * TAU, k = .9 + r() * .9;
        bola(m, [cos(a) * k, .4 + r() * 2.6, sin(a) * k], .035 + r() * .05, { seg: 7, v: 5 }); } }
    return F.eterea(m, { a: 0x1546b8, b: 0xc0f8ff, k: .3, em: .14 });
    function l3(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t); }
  };
  Reg.bicho.serpente_mare = aliado({ nome: 'Serpente-maré', modelo: 'serpente_mare', w: 1, h: 3.4, hp: 260, dano: 30, vel: 3.4, def: 8, som: 'serpente',
      elem: 'agua', comp: { tipo: 'atirador', visao: 22, medo: 0 },
      golpes: [{ nome: 'jato', tipo: 'sopro', alc: 13, dano: 14, prep: .5, dur: 1, rec: .4, cd: 3.5, elem: 'agua', raio: 1.4, vel: 20 },
        { nome: 'onda', tipo: 'area', alc: 6, dano: 36, prep: .7, dur: .4, rec: .6, cd: 7, elem: 'agua', raio: 6 },
        { nome: 'mordida', tipo: 'corpo', alc: 3.4, dano: 30, prep: .3, dur: .22, rec: .4, cd: 1.6 }], 
    anima(e, p, t) { surge(e, p); const g = F.golpe(e), f = t * 1.7 + e.ph;
      for (let i = 0; i < 12; i++) { const s = i > 5 ? 1 : .25;
        p.r('c' + i, (sin(f - i * .45) * .06 + (i === 7 ? -.16 : i === 9 ? .2 : i === 11 ? .1 : 0) + (i > 6 ? g.arma * .13 - g.f * .13 : 0)) * s,
          (sin(f * .7 - i * .5) * .05) * s, cos(f - i * .4) * .03 * s); }
      p.r('cabeca', sin(f - 5) * .06 - g.arma * .35 + g.f * .3, ruido.n2(t * .3, e.ph) * .5 * (1 - g.a)).r('boca',
        -.08 - Math.max(0, sin(f)) * .04 - (g.nome === 'onda' ? 0 : .6) * g.f - g.arma * .1);
      for (const [s, j] of [['D', 1], ['E', -1]]) p.r('barb' + s, 0, j * (sin(f * 1.3) * .15 - .1 - g.a * .3 * (1 - g.r)), 0);
      const sp = g.nome === 'onda' ? 1 + g.i * (1 - g.r) * 1.6 : 1;
      p.r('agua', 0, t * 1.4).r('agua2', 0, -t * 1.9 + 1).s('agua', sp * (1 + sin(t * 3) * .04), 1 + sin(t * 4.1) * .12, sp).s('agua2', sp,
        1 + sin(t * 3.3 + 1) * .15, sp).r('gotas', 0, t * .6).t('gotas', 0, sin(t * 1.3) * .2, 0).s('olhos', 1, F.pisca(e, t), 1); } });

  // ---------- cavaleiro espectral ----------
  Reg.modelo.cavaleiro_espectral = () => {
    const m = F.nova(), A = 0x5a6ec8, B = 0x262a6e, V = 0xd4e4ff, L = [.45, .95, 1], O = 0xc8d8ff;
    ossos(m, [['corpo', 'raiz', 0, 1.15, 0], ['peito', 'corpo', 0, 1.35, 0], ['cabeca', 'peito', 0, 1.98, 0], ['pluma', 'cabeca', 0, 2.38, .05],
        ['bD', 'peito', .36, 1.82, 0], ['aD', 'bD', .46, 1.45, 0], ['espada', 'aD', .48, 1.1, -.08], ['bE', 'peito', -.36, 1.82, 0],
        ['aE', 'bE', -.46, 1.45, 0], ['escudo', 'aE', -.5, 1.15, -.1], ['saia1', 'corpo', 0, 1.05, 0], ['saia2', 'saia1', 0, .7, .04]]);
    F.cadeia(m, 'cp', 'peito', [[0, 1.88, .18], [0, 1.45, .3], [0, 1.0, .38], [0, .55, .46]]);
    const aco = (p, n) => mix(mix(B, A, sm(-.7, .4, n[1] - n[2] * .3)), V, sm(.55, 1, n[1] - n[2] * .25) * .8);
    // couraça, gola, cinto
    m.usa('peito'); torno(m, [[.2, 1.16], [.235, 1.22], [.255, 1.34], [.33, 1.56], [.345, 1.7], [.29, 1.84], [.15, 1.92], [.13, 1.98]],
      { seg: 16, achata: [1, .76], cor: aco });
    for (const [y, w] of [[1.3, .26], [1.42, .29]]) torno(m, [[w, y - .05], [w + .035, y - .03], [w + .035, y - .03], [w + .005, y + .06]],
      { seg: 16, achata: [1, .78], cor: aco }); m.cor(L, { emis: .95, contorno: 0 });
    m.em({ p: [0, 1.68, -.275], r: [-.12, 0, 0] },
      () => { m.extruda([[0, .13], [.05, .03], [.12, 0], [.05, -.03], [0, -.17], [-.05, -.03], [-.12, 0], [-.05, .03]], .03); }); m.usa('corpo');
    m.cor(O, { mat: 'metal' }); torno(m, [[.24, 1.08], [.26, 1.1], [.26, 1.17], [.24, 1.19]], { seg: 16, achata: [1, .8] });
    // elmo
    m.usa('cabeca'); torno(m, [[.12, 1.96], [.17, 1.99], [.18, 2.12], [.185, 2.25], [.165, 2.36], [.1, 2.44], [0, 2.47]],
      { seg: 16, achata: [1, 1.12], cor: aco });
    loft(m, [[0, 2.02, -.16, .1, .05], [0, 2.1, -.23, .115, .055], [0, 2.2, -.2, .13, .05]], { n: 4, seg: 9, cima: [0, 0, -1], cor: aco });
    m.cor(0x0c0c2a, { contorno: 0 }); m.caixa(0, 2.235, -.175, .27, .055, .08, .02); m.cor([.6, 1, 1], { emis: 1, contorno: 0 });
    for (const s of [-1, 1]) m.em({ p: [s * .062, 2.236, -.213], r: [0, 0, s * -.2] }, () => m.caixa(0, 0, 0, .075, .032, .03)); m.cor(O, { mat: 'metal' });
    loft(m, [[0, 2.02, -.29, .012, .02], [0, 2.26, -.27, .016, .025], [0, 2.47, -.08, .018, .03], [0, 2.46, .16, .014, .02]],
      { n: 8, seg: 5, cima: [0, 0, -1], cor: () => F.rgb(O), mat: 'metal' });
    for (const s of [-1, 1]) tufo(m, [s * .17, 2.28, .0], [s * .4, 2.36, .02], [s * .46, 2.68, .1], .05, { n: 5, seg: 6, c1: A, c2: V, perfil: t => 1 - t });
    for (let i = 0; i < 7; i++) tufo(m, [0, 2.44 - i * .04, .02 + i * .03], [(i % 2 - .5) * .1, 2.72 - i * .08, .22 + i * .05],
      [(i % 2 - .5) * .2, 2.5 - i * .1, .62 + (i % 3) * .1], [.045, .08],
      { n: 5, seg: 4, osso: 'pluma', cor: (p, n, t) => [...mix(A, L, sm(.1, .9, t)), t * .7] });
    // ombreiras, braços, manoplas
    for (const [X, s] of [['D', 1], ['E', -1]]) {
      for (const [r, y, x] of [[.17, 1.86, .4], [.145, 1.77, .44], [.12, 1.69, .465]]) m.em({ p: [s * x, y, 0], r: [0, 0, s * -.45] },
        () => F.torno(m, [[r, -.02], [r + .012, .01], [r * .85, .09], [r * .4, .135], [0, .145]], { seg: 13, osso: 'b' + X, cor: aco }));
      tufo(m, [s * .42, 1.96, 0], [s * .56, 2.12, 0], [s * .6, 2.26, .04], .04, { n: 4, seg: 6, osso: 'b' + X, c1: O, c2: V, perfil: t => 1 - t });
      loft(m, [[s * .38, 1.8, 0, .075], [s * .44, 1.6, 0, .07], [s * .46, 1.45, 0, .065], [s * .475, 1.3, -.03, .085], [s * .48, 1.14, -.06, .06]],
        { n: 9, seg: 9, cima: [0, 0, -1], osso: [['b' + X, .5], ['a' + X, 1]], cor: aco });
      loft(m, [[s * .47, 1.42, -.01, .105], [s * .478, 1.28, -.04, .085], [s * .482, 1.18, -.06, .075]],
        { n: 3, seg: 9, bico: [0, 0], cima: [0, 0, -1], osso: 'a' + X, cor: aco });
      bola(m, [s * .485, 1.08, -.08], [.07, .075, .08], { seg: 9, osso: 'a' + X, cor: aco }); }
    // espada longa: guarda em asas, fio aceso
    m.usa('espada'); m.em({ p: [.485, 1.08, -.09], r: [-PI / 2 + .12, 0, 0] }, () => { m.cor(0x3a3a7a); torno(m, [[.028, -.22], [.03, .1]], { seg: 8 });
        m.cor(O, { mat: 'metal' }); bola(m, [0, -.25, 0], .05, { seg: 8 });
        for (const s of [-1, 1]) tufo(m, [0, .12, 0], [s * .14, .12, 0], [s * .3, .24, 0], [.05, .035], { n: 4, seg: 6, cor: () => F.rgb(O), mat: 'metal' });
        m.cor(V, { mat: 'metal' }); m.extruda([[-.075, .14], [-.085, .4], [-.07, 1.5], [0, 1.82], [.07, 1.5], [.085, .4], [.075, .14]], .045, 0, 0, 0,
          { chanfro: .03 }); m.cor(L, { emis: 1, contorno: 0 }); m.extruda([[-.016, .2], [-.012, 1.45], [0, 1.6], [.012, 1.45], [.016, .2]], .052); });
    // escudo em gota
    m.usa('escudo'); const es = k => [[0, .5], [.2, .46], [.32, .32], [.31, .05], [.2, -.28], [0, -.62], [-.2, -.28], [-.31, .05], [-.32, .32],
      [-.2, .46]].map(q => [q[0] * k, q[1] * k]);
    m.em({ p: [-.6, 1.2, -.2], r: [0, .45, 0] }, () => { m.cor(O, { mat: 'metal' }); m.extruda(es(1), .06, 0, 0, 0, { chanfro: .02 }); m.cor(mix(A, B, .45));
        m.extruda(es(.86), .075); m.cor(L, { emis: .9, contorno: 0 }); aro(m, [0, .06, -.045], .15, [.014, .012], { seg: 20, lados: 4 });
        m.extruda([[0, .3], [.04, .1], [.18, .06], [.04, .02], [0, -.36], [-.04, .02], [-.18, .06], [-.04, .1]], .095); });
    // capa rasgada e corpo de névoa
    folha(m, 8, 10, (u, v) => { const x = (u * 2 - 1) * lerp(.24, .52, Math.pow(v, .8)), k = v * (1 - .1 * Math.abs(sin(u * PI * 4)) * v);
        return [x, 1.9 - k * 1.55, .17 + v * .34 - x * x * .6 + sin(u * PI * 5) * .035 * v]; },
      { osso: (u, v) => 'cp' + clamp(Math.floor(v * 4) + 1, 1, 4), traco: 0,
        cor: (p, n, u, v) => [...mix(mix(B, A, .5 + .5 * sin(u * PI * 5)), L, sm(.7, 1, v)), sm(.65, 1, v) * .6] });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = .22;
      tufo(m, [cos(a) * r, 1.12, sin(a) * r * .8], [cos(a) * r * 1.9, .72, sin(a) * r * 1.6 + .04], [cos(a) * r * .9, .18 + (i % 3) * .1, sin(a) * r + .28],
        [.1, .05], { n: 6, seg: 5, cima: [cos(a), 0, sin(a)], osso: t => t < .5 ? 'saia1' : 'saia2',
          cor: (p, n, t) => [...mix(mix(A, B, .3), L, sm(.3, 1, t)), sm(.35, 1, t) * .75] }); }
    return F.eterea(m, { a: 0x20246e, b: 0xbfe8ff, k: .3, em: .1 });
  };
  Reg.bicho.cavaleiro_espectral = aliado({ nome: 'Cavaleiro espectral', modelo: 'cavaleiro_espectral', w: .45, h: 2.3, hp: 280, dano: 34, vel: 4.6, def: 12,
      som: 'espectro', elem: 'eter', comp: { tipo: 'perseguidor', visao: 18, medo: 0, bloqueia: 1 },
      golpes: [{ nome: 'corte', tipo: 'corpo', alc: 3.2, dano: 34, prep: .3, dur: .22, rec: .35, cd: 1, raio: 2.2 },
        { nome: 'giro', tipo: 'area', alc: 3.4, dano: 44, prep: .5, dur: .5, rec: .5, cd: 5, raio: 3.4 },
        { nome: 'estocada', tipo: 'investida', alc: 7, dano: 40, prep: .4, dur: .35, rec: .45, cd: 4, vel: 14 }],
    extra(e, R, cam, G, p) { F.sopra(e, 'nv', .08, p, 'saia2', [rnd(-.3, .3), .35, rnd(0, .4)], cam, 45,
        (x, y, z) => F.fagulha(x, y, z, [.4, .9, 1], .18, { vy: rnd(.2, .9) })); }, 
    anima(e, p, t, G) { surge(e, p); const g = F.golpe(e), r = Math.min(1, F.ritmo(e, 2.6)), b = sin(t * 1.8 + e.ph);
      p.t('corpo', 0, .1 + b * .05, 0).r('corpo', -.22 * r).r('peito', .05 + b * .015, .2 * (1 - g.a)).r('cabeca', .1 * r,
        -.18 * (1 - g.a) + ruido.n2(t * .2, e.ph) * .3 * (1 - r)).r('pluma', sin(t * 2.3) * .08 - r * .15, sin(t * 1.9) * .1).r('bD', .15 + b * .03, 0,
        .16).r('aD', .5).r('espada', -1.25 + .5 * g.a, 0, 0).r('bE', .2, 0, -.14).r('aE', .75, .2, 0).r('saia1', -r * .3 + sin(t * 1.6) * .05, 0,
        sin(t * 1.3) * .04).r('saia2', -r * .35 + sin(t * 1.6 - .8) * .09, 0, sin(t * 1.3 - .8) * .08);
      for (let i = 1; i < 5; i++) p.r('cp' + i, -(i === 1 ? .08 : .04) - r * (i === 1 ? .5 : .08) + sin(t * 2.1 - i * .7) * .07, 0,
        sin(t * 1.5 - i * .6) * .05);
      if (g.nome === 'corte') { p.soma('peito', g.arma * .1 - g.f * .2, -g.arma * .7 + g.f * .8).r('bD', .15 + g.arma * 2.4 + g.f * 1.0, 0,
          .16 + g.arma * .5 - g.f * .5).r('aD', .5 + g.arma * .7 - g.f * .3).r('espada', -.75 + g.arma * .9 + g.f * -.2).t('corpo', 0, .1,
          g.arma * .1 - g.f * .3); }
      if (g.nome === 'giro') { p.soma('corpo', 0, g.arma * -.7 + g.i * TAU * (g.r ? 1 : 1)).r('bD', 1.2 * g.a * (1 - g.r), 0,
          .16 + g.a * 1.2 * (1 - g.r)).r('aD', .1).r('espada', -.75 + g.a * .6); }
      if (g.nome === 'estocada') { p.soma('peito', -g.f * .3, -g.arma * .8 + g.f * .5).r('bD', -.6 * g.arma + g.f * 1.45, 0, .1).r('aD',
          .5 + g.arma * 1.3 - g.f * .45).r('espada', -.75 * (1 - g.a) + .1).t('corpo', 0, .05, g.arma * .25 - g.f * .6); }
      if (e.est === 'bloqueia') p.r('bE', .9, .4).r('aE', .9); if (G && G.sky && G.sky.night > .3) F.luz(G, e.x, e.y + 1.4, e.z, 7, [.3, .7, 1]); } });

  // ---------- dragão ancestral ----------
  Reg.modelo.dragao_ancestral = () => { const m = F.dragao(F.paletaDragao.ancestral, { halo: 1, sela: false });
    return F.eterea(m, { a: 0x2433b0, b: 0xe6f6ff, k: .3, em: .16 }); };
  Reg.bicho.dragao_ancestral = aliado({ nome: 'Dragão ancestral', modelo: 'dragao_ancestral', w: 1.6, h: 4, escala: 1.15, hp: 900, dano: 70, vel: 10, def: 20,
      voa: 1, peso: 0, som: 'dragao', elem: 'luz', longe: 520, boca: { osso: 'cabeca', p: [0, 4.95, -5.35], dir: [0, -.12, -1] },
      comp: { tipo: 'voador', visao: 40, medo: 0, altura: 9 },
      golpes: Reg.bicho.dragao.golpes.map(g => ({ ...g, dano: Math.round(g.dano * 1.8), cd: g.cd * .8, elem: 'luz' })),
      extra(e, R, cam, G, p) { F.sopra(e, 'au', .06, p, Math.random() < .5 ? 'as3D' : 'as3E', [(Math.random() < .5 ? 1 : 1) * rnd(5, 9), 3.3, rnd(0, 2)], cam,
          110, (x, y, z) => F.fagulha(x, y, z, [1, .9, .6], .4)); }, anima(e, p, t, G) { F.animaDragao(e, p, t, G); surge(e, p);
        if (G) F.luz(G, e.x, e.y + 4, e.z, 18, [1.1, 1, .7]); } });
})();

(() => {
  // ============================== Pip, o guia ==============================
  // Espírito-raposa de 40 cm: cabeção, orelhas enormes, cauda de chama azul, guizo no pescoço. Rostos trocados por ossos escondidos (escala quase zero).
  const F = Reg.feras, { mix, tom, loft, bola, torno, aro, folha, pena, tufo, olho, curva, ruido, ossos } = F, sm = smooth, PI = Math.PI, TAU = PI * 2,
      sin = Math.sin, cos = Math.cos;
  Reg.modelo.pip = () => {
    const m = F.nova(), A = 0xddd8f6, B = 0xa9a6ee, V = 0xf0ecff, L = [.25, .72, 1], L2 = [.75, .97, 1], R_ = 0xff5d7e;
    ossos(m, [['corpo', 'raiz', 0, .2, 0], ['cabeca', 'corpo', 0, .27, -.01], ['orelha#', 'cabeca', .09, .43, .0], ['ponta#', 'orelha#', .135, .53, .01],
        ['mao#', 'corpo', .05, .2, -.055], ['pe#', 'corpo', .04, .12, -.01], ['guizo', 'corpo', 0, .24, -.075], ['chama', 'cabeca', 0, .48, -.03],
        ['oA', 'cabeca', 0, .345, -.13], ['oF', 'cabeca', 0, .345, -.13], ['oD', 'cabeca', 0, .345, -.13], ['oB', 'cabeca', 0, .4, -.13],
        ['bA', 'cabeca', 0, .295, -.15], ['bF', 'cabeca', 0, .295, -.15], ['bO', 'cabeca', 0, .29, -.15]]);
    const RB = [[0, .15, .06, .032], [.02, .125, .14, .058], [.06, .145, .225, .084], [.11, .22, .285, .09], [.15, .33, .3, .07], [.165, .44, .285, .036],
      [.15, .53, .25, .002]], SR = curva(RB), rb = F.cadeia(m, 'rb', 'corpo', [0, .28, .5, .7].map(t => SR(t).slice(0, 3)));
    const pelo = (p, n) => [...mix(mix(A, V, sm(.2, 1, n[1]) * .7), B, sm(.1, -.8, n[1])), .03]; m.usa('corpo');
    loft(m, [[0, .27, -.012, .045, .045], [0, .22, -.012, .066, .062], [0, .165, 0, .072, .068], [0, .115, .01, .055, .055], [0, .08, .02, .02, .02]],
      { n: 8, seg: 12, cima: [0, 0, -1], cor: pelo });
    tufo(m, [0, .235, -.055], [0, .2, -.09], [0, .15, -.07], [.045, .025], { n: 4, seg: 6, c1: V, c2: V, cima: [0, 0, -1] });
    // cabeça: larga, bochechas fofas, focinho mínimo
    const CB = [[0, .37, .105, .075, .075], [0, .375, .065, .13, .115, .105], [0, .37, -.01, .163, .132, .118], [0, .355, -.075, .154, .118, .1],
      [0, .33, -.122, .108, .08, .068], [0, .314, -.15, .05, .036, .034]], ol = F.face(CB, -.116, .352, .001); m.usa('cabeca');
    loft(m, CB, { n: 14, seg: 18, cor: pelo }); m.cor(0x3a2a58, { contorno: 0 }); bola(m, [0, .331, -.186], [.013, .0095, .008], { seg: 8, v: 5 });
    m.dupla((s, X) => {
      for (const [y, d, l] of [[.345, .0, .055], [.31, -.03, .05]]) tufo(m, [.13, y, -.03], [.172, y + d * .3, -.03], [.178 + l * .5, y + d, .01],
        [.032, .022], { n: 4, seg: 6, osso: 'cabeca', cima: [0, 1, 0], c1: A, c2: V });
      const O = [[.092, .445, .0, .064, .034], [.13, .52, .0, .07, .033], [.172, .6, .012, .046, .021], [.21, .672, .03, .003, .003]],
          on = t => t < .45 ? 'orelha' + X : 'ponta' + X;
      loft(m, O, { n: 9, seg: 10, cima: [0, 0, -1], osso: on, cor: (p, n, t) => [...mix(mix(A, B, .15), L, sm(.62, .92, t)), .08 + sm(.6, 1, t) * .6] });
      folha(m, 4, 6, (u, v) => { const q = curva(O)(.06 + v * .66), w = q[3] * .7 * (1 - v * .15);
          return [q[0] + (u - .5) * 2 * w, q[1], q[2] - q[4] * (1 - Math.pow(Math.abs(u - .5) * 2, 2) * .35) - .0015]; },
        { osso: (u, v) => on(.06 + v * .66), cor: (p, n, u, v) => mix(0xffa9c8, 0xd98ae0, v) });
      // olhos: aberto, feliz (arco), dormindo (arco invertido); sobrancelha brava
      const od = [ol.n[0] - .1, .06, ol.n[2] - .5]; m.usa('oA');
      olho(m, ol.p, od, [.038, .051], { iris: 0x7ae8ff, iris2: 0x3a3ad0, lado: s, seg: 18, emis: .35, aro: 0x2a1f4a });
      const yw = Math.atan2(-od[0], -od[2]) , arco = (o, a0, a1, y, r) => { m.usa(o); m.cor(0x2a1f4a, { contorno: 0 });
        m.em({ p: [ol.p[0] + .002, ol.p[1] + y, ol.p[2] - .006], r: [0, yw, 0] }, () => aro(m, [0, 0, 0], r, .0058, { arco: [a0, a1], seg: 9, lados: 5 })); };
      arco('oF', .25, PI - .25, -.014, .03); arco('oD', PI + .25, TAU - .25, .012, .028); m.usa('oB');
      tufo(m, [ol.p[0] - .034, .385, -.13], [ol.p[0], .4, -.125], [ol.p[0] + .034, .413, -.095], [.006, .008], { n: 4, seg: 5, c1: 0x5a4a9a });
      m.usa('cabeca'); m.cor(0xff93b4, { contorno: 0 });
      m.em({ p: [ol.p[0] + .032, .298, ol.p[2] + .006], r: [0, yw, 0] }, () => bola(m, [0, 0, 0], [.02, .011, .005], { seg: 9, v: 5 }));
      loft(m, [[.05, .215, -.045, .022], [.056, .185, -.08, .019], [.056, .175, -.105, .021]],
        { n: 4, seg: 8, osso: 'mao' + X, cor: (p, n, t) => [...mix(A, L, sm(.6, 1, t) * .7), .1] });
      loft(m, [[.04, .13, 0, .03], [.045, .085, -.008, .026], [.045, .06, -.03, .026]],
        { n: 4, seg: 8, osso: 'pe' + X, cor: (p, n, t) => [...mix(A, L, sm(.6, 1, t) * .7), .1] });
    });
    // bocas: sorrisinho de gato, aberta, "o"
    m.cor(0x4a2a5a, { contorno: 0 }); m.usa('bF');
    for (const s of [-1, 1]) aro(m, [s * .0125, .307, -.1855], .0125, .0034, { arco: [PI, TAU], seg: 7, lados: 4 }); m.usa('bA');
    m.em({ p: [0, .304, -.176], r: [-.35, 0, 0] }, () => { m.cor(0x8a2a52, { contorno: 0 }); bola(m, [0, -.008, 0], [.022, .02, .012], { seg: 11, t: 1 });
        m.cor(0xff7a9a, { contorno: 0 }); bola(m, [0, -.017, -.007], [.013, .008, .007], { seg: 8, v: 5 }); }); m.usa('bO'); m.cor(0x8a2a52, { contorno: 0 });
    bola(m, [0, .3, -.1795], [.0095, .012, .008], { seg: 9, v: 6 });
    // chaminha na testa
    m.cor(L, { emis: .9, contorno: 0 }); m.usa('cabeca');
    m.em({ p: [0, .447, -.098], r: [-.72, 0, 0] }, () => m.extruda([[0, .034], [.012, .012], [.014, -.008], [0, -.022], [-.014, -.008], [-.012, .012]],
        .008)); for (const [x, h] of [[0, .085], [.022, .055], [-.022, .055]]) tufo(m, [x * .6, .48, -.03], [x * 1.5, .48 + h * .7, -.02], [x, .48 + h, .01],
      [.018, .013], { n: 4, seg: 6, osso: 'chama', traco: 0, cor: (p, n, t) => [...mix(L, L2, t), .75] });
    // fita e guizo
    m.usa('corpo'); m.cor(R_); m.em({ p: [0, .262, -.012], r: [PI / 2 + .1, 0, 0] }, () => aro(m, [0, 0, 0], .054, [.011, .012], { seg: 18, lados: 7 }));
    for (const s of [-1, 1]) {
      pena(m, [0, .262, .045], [s * .085, .3, .085], .03, { cima: [0, .3, 1], c1: tom(R_, .8), c2: R_, c3: 0xff8aa0, n: 4, seg: 6, esp: .01 });
      pena(m, [0, .26, .045], [s * .04, .17, .1], .016, { cima: [0, .3, 1], c1: R_, c2: R_, c3: tom(R_, .8), n: 3, esp: .005 }); } m.usa('guizo');
    m.cor(0xffcf4a, { mat: 'metal' }); bola(m, [0, .222, -.088], .0215, { seg: 13 });
    m.em({ p: [0, .222, -.088], r: [PI / 2, 0, 0] }, () => aro(m, [0, 0, 0], .0215, .0028, { seg: 14, lados: 4 })); m.cor(0x5a3418, { contorno: 0 });
    bola(m, [0, .212, -.107], [.003, .009, .004], { seg: 6, v: 4 }); m.cor(0x5a3418, { contorno: 0 }); bola(m, [0, .203, -.103], .0045, { seg: 6, v: 4 });
    // cauda de chama
    loft(m, RB, { n: 15, seg: 10, osso: rb, traco: 0, bico: [.6, 0], cor: (p, n, t) => [...mix(mix(A, L, sm(.12, .4, t)), L2, sm(.65, 1, t)),
          sm(.12, .5, t) * .7] }); for (let i = 0; i < 11; i++) { const t = .2 + i * .055, q = SR(t), a = i * 2.2, k = q[3];
      tufo(m, [q[0] + cos(a) * k * .5, q[1] + sin(a) * k * .4, q[2]], [q[0] + cos(a) * k * 1.35, q[1] + sin(a) * k + .03, q[2] + .03],
        [q[0] + cos(a) * k * 1.2, q[1] + sin(a) * k + .11, q[2] + .025], [.03, .02],
        { n: 4, seg: 5, osso: rb(t), traco: 0, cor: (p, n, s) => [...mix(L, L2, s), .75] }); }
    return m;
  };
  // expressões: quais ossos aparecem
  const CARA = { normal: ['oA', 'bF'], feliz: ['oF', 'bA'], fala: ['oA', 'bA'], surpreso: ['oA', 'bO'], triste: ['oD', 'bO'], bravo: ['oA', 'oB', 'bF'],
    dorme: ['oD', 'bF'], pisca: ['oF', 'bF'] }, PECAS = ['oA', 'oF', 'oD', 'oB', 'bA', 'bF', 'bO'];
  Reg.bicho.pip = { nome: 'Pip', modelo: 'pip', w: .18, h: .5, escala: 1.15, hp: 9999, dano: 0, vel: 7, def: 0, xp: 0, peso: 0, time: 'neutro', voa: 1,
    intocavel: 1, guia: 1, som: 'pip', elem: 'eter', saque: [], longe: 70, comp: { tipo: 'passivo', segue: 1, voa: 1 }, golpes: [],
    expressoes: Object.keys(CARA),
    // fica ao lado do ombro do jogador, um pouco à frente, com atraso; e.alvoPos = [x,y,z] manda ele apontar um lugar
    ia(e, dt, G) { const P = G.player, s = sin(P.yaw), c = cos(P.yaw), A = e.alvoPos || [P.x + c * .95 - s * .5, P.y + 1.42 + sin(G.t * 1.7) * .07,
        P.z - s * .95 - c * .5], k = 1 - Math.exp(-dt * 4.2), d = Math.hypot(A[0] - e.x, A[1] - e.y, A[2] - e.z);
      if (d > 24) { e.x = A[0]; e.y = A[1]; e.z = A[2]; } const ox = e.x, oy = e.y, oz = e.z; e.x += (A[0] - e.x) * k; e.y += (A[1] - e.y) * k;
      e.z += (A[2] - e.z) * k; e.vx = (e.x - ox) / Math.max(dt, .001); e.vz = (e.z - oz) / Math.max(dt, .001); e.vy = (e.y - oy) / Math.max(dt, .001);
      const v = Math.hypot(e.vx, e.vz), quer = v > 1.6 ? Math.atan2(-e.vx, -e.vz) : e.expr === 'fala' || e.falando ? Math.atan2(-(P.x - e.x),
        -(P.z - e.z)) : P.yaw + .25; e.yaw += angDif(quer, e.yaw) * (1 - Math.exp(-dt * 7)); if (v > 3.5) e._gira = 0;
      else if (!(e._gira > 0) && Math.random() < dt * .03) e._gira = 1; if (e._gira > 0) e._gira = Math.max(0, e._gira - dt * 1.3); },
    extra(e, R, cam, G, p) { F.sopra(e, 'ra', .07, p, 'rb4', [.15, .5, .26], cam, 30,
        (x, y, z) => F.fagulha(x, y, z, [.45, .85, 1], .1, { vida: rnd(.4, .8) })); },
    anima(e, p, t, G) {
      const v = Math.min(1, Math.hypot(e.vx, e.vz) / 5), b = sin(t * 2.6 + e.ph), fala = e.falando || e.expr === 'fala';
      let x = e.expr || (e.est === 'dorme' ? 'dorme' : 'normal'); if (!CARA[x]) x = 'normal'; let on = CARA[x];
      if (fala) on = [x === 'feliz' ? 'oF' : 'oA', ruido.n2(t * 9, 3) > -.1 ? 'bA' : 'bF']; const pis = F.pisca(e, t);
      for (const o of PECAS) p.s(o, on.includes(o) ? 1 : .001);
      if (on.includes('oA')) p.s('oA', x === 'surpreso' ? 1.18 : 1, Math.max(.1, pis) * (x === 'surpreso' ? 1.18 : x === 'bravo' ? .8 : 1), 1);
      p.t('corpo', 0, b * .018, 0).r('corpo', -.38 * v + .04 * b, (e._gira > 0 ? sm(0, 1, 1 - e._gira) * TAU : 0),
        clamp(angDif(e.yaw, e._yo ?? e.yaw) * 4, -.4, .4)); e._yo = e.yaw; const c = ruido.n2(t * .5, e.ph) * .5,
          tomba = sm(.25, .4, ruido.n2(t * .23, e.ph + 7)) * .3;
      p.r('cabeca', .3 * v + b * .03 + (fala ? sin(t * 9) * .05 : 0) + (x === 'triste' ? -.25 : 0), c * (1 - v),
        tomba * (1 - v) + (fala ? sin(t * 4.5) * .06 : 0));
      const pulo = F.mola(e, 'or', -(e.vy || 0) * .12 - v * .6 + (x === 'triste' ? -.7 : x === 'surpreso' ? .25 : 0), 85, 6);
      for (const [s, j] of [['D', 1], ['E', -1]]) { const tw = Math.max(0, ruido.n2(t * 1.4, e.ph + j * 5) - .5) * 1.5;
        p.r('orelha' + s, pulo * .6 + b * .03, 0, j * (-tw * .5 + (x === 'triste' ? -.4 : 0) - (x === 'bravo' ? .15 : 0))).r('ponta' + s, pulo * .8 - b * .05,
          0, j * -tw * .4).r('mao' + s, fala ? .4 + sin(t * 7 + j) * .35 : .15 + b * .08 - v * .9, 0, j * (x === 'feliz' ? .7 : .1)).r('pe' + s,
          -.1 + sin(t * 2.6 + e.ph + j) * .12 - v * .9); }
      for (let i = 1; i < 5; i++) p.r('rb' + i, sin(t * 3.2 - i * .85 + e.ph) * .13 - v * .22 + (i === 1 ? .1 : 0),
        sin(t * 2.4 - i * .8) * .2 * (x === 'feliz' ? 2 : 1), 0); const f = 1 + sin(t * 11) * .07 + sin(t * 17.3) * .05;
      p.s('chama', 1, f, 1).r('chama', sin(t * 5) * .1 - v * .5).s('rb4', 1, f, f).r('guizo', F.mola(e, 'gz', (e.vy || 0) * .1 + v * .5, 120, 4), 0,
        sin(t * 3) * .1); if (G) F.luz(G, e.x, e.y + .3, e.z, 4.5, [.22, .5, .8]); } };
})();
