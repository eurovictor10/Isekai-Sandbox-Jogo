// Isekai Sandbox — chefes: modelos imensos, animação com peso e golpes telegrafados. Usa o kit de js/modelos/monstros.js (Reg.kitMonstro).
// Golpes com fase: 2 (ou 3) só entram depois de e.hp cair do limite em comp.fases. A cor da energia de cada chefe muda com a fase.
'use strict';
(() => {
const { PI2, rgb, mixc, escuro, claro, liso, volta, ovo, rocha, pinta, acaba, disco, olho, folha, lingua, veu, clarao, feixe, faseDe, vivo, mola,
  golpe, aviso, estrela, morre01, pisca, ossosGente, andaGente, dor, bicho, veste, corrente, membro, mao, gesto, asaCouro, voltas, rodaDentada,
  cabecaDragao, chapa, tufo, bateAsas } = Reg.kitMonstro;
const sen = Math.sin, cos = Math.cos, abs = Math.abs, v3 = Reg.kitMonstro.v3;
const D_ = [['D', 1], ['E', -1]];
// Rosto de gente esculpido (altura da cabeça = 1, queixo em y -0.47). c: { pele, olho:[a,b], borda, sobr, boca, luz }. Ossos olhoD/olhoE se existirem
function rostoGente(m, P, s, c, o = {}) {
  const F = (x, y) => { const k = y < 0 ? 1 - .42 * Math.min(1, -y / .47) ** 1.7 : 1, ex = x / (.355 * k), ey = y / .47;
    return -.375 * Math.sqrt(Math.max(.02, 1 - ex * ex - ey * ey)) - Math.max(0, .06 - abs(y + .34)) * .25; };
  m.em({ p: P, s }, () => { m.cor(c.pele, { mat: 'pele' });
    ovo(m, 0, 0, 0, .355, .47, .39, { seg: 18, nv: 13, def: n => { if (n[1] < 0) { const k = 1 - .42 * Math.pow(-n[1], 1.7); n[0] *= k;
    if (n[2] > 0) n[2] *= .8; } if (n[2] < 0) n[2] *= .965; return n; },
    cor: n => mixc(escuro(c.pele, .35), claro(c.pele, .15), .72 + n[1] * .25 - n[2] * .15) });
    m.dupla((l, k) => { if (m.io['olho' + k] !== undefined && o.ossos !== false) m.usa('olho' + k); const x = .155, y = -.055;
      const [pa, pb] = o.palp || [.62, .35], topo = d => Math.min(Math.sqrt(Math.max(0, 1 - d * d)) * 1.04, pa + pb * d), W = .092, H = .112,
      cil = (d, e) => { const X = x + d * W, Y = y + H * topo(clamp(d, -.96, .98)) + .010 + Math.max(0, abs(d) - .98) * .06;
      return [X, Y, F(Math.min(X, .30), Y) - e]; }; olho(m, [x, y, F(x, y) - .006], [.36, -.02, -1], [0, 1, 0], W, H,
      { lado: l, branco: c.branco ?? 0xffffff, borda: mixc(c.pele, c.borda ?? 0x24162e, .5), iris: c.olho, ri: .84, py: .02, pup: 'redonda',
      palp: [pa, pb], R: .30, luz: c.luz, esp: .004 }); if (m.io.cabeca !== undefined) m.usa('cabeca'); m.cor(c.borda ?? 0x24162e, { contorno: 0 });
      liso(m, [[...cil(-1.0, .010), .006], [...cil(-.45, .020), .017, .011], [...cil(.25, .022), .023, .013], [...cil(.85, .018), .022, .012],
      [...cil(1.45, .002), .003]], { n: 2, seg: 5, cima: [0, 1, 0] }); m.cor(c.sobr ?? 0x4a2a3a, { contorno: 0 }); const b = o.brava ?? .5;
      liso(m, [[.055, .125 - b * .045, F(.055, .11) - .008, .010], [.15, .150, F(.15, .15) - .012, .015, .008],
      [.255, .150, F(.25, .15) - .002, .003]], { n: 2, seg: 5, cima: [0, 1, 0] });
      if (c.rubor) { m.cor(c.rubor, { mat: 'chapado', contorno: 0 });
      disco(m, [.19, -.19, F(.19, -.19) - .004], [.5, -.1, -1], [0, 1, 0], .05, .022, { R: .3 }); } });
    m.cor(c.pele, { mat: 'pele', contorno: 0 }); m.mecha([0, -.09, F(0, -.09) + .02], [0, -.15, F(0, -.15) - .035], [0, -.185, F(0, -.19) + .005],
      .022, .02, { n: 3, seg: 5 }); m.cor(c.boca ?? 0xa03048, { mat: 'chapado', contorno: 0 });
      disco(m, [0, -.275, F(0, -.275) - .006], [0, -.12, -1], [0, 1, 0], .062, .016,
      { R: .25, seg: 12, f: a => [cos(a), sen(a) * .7 + cos(a) ** 2 * (o.sorri ?? .9)], cor: () => rgb(mixc(c.boca ?? 0xa03048, 0x000000, .35)) });
      }); return m;
}
const chefe = (k, d) => bicho(k, { time: 'chefe', chefe: 1, peso: 0, tMorte: 4, traco: 1.4, longe: 160, moedas: [150, 300], ...d,
  comp: { tipo: 'chefe', visao: 46, fases: [.5], ...d.comp } });
const luzMovel = (G, e, y, r, c) => { if (G && G.pl) G.pl.push({ x: e.x, y: e.y + y, z: e.z, r, c }); };

// ================= COLOSSO: guardião de pedra das ruínas de Solária =================
// Uma torre de Alvorada no ombro direito, um bosque no esquerdo, o núcleo aceso no peito.
const J_COL = { q: 3.2, t: 3.9, p: 4.8, n: 6.9, c: 7.0, nz: -.7, hz: -1.0, ox: 2.4, oy: 6.3, coy: 4.15, my: 2.0, cox: 2.75, mx: 2.95, cx: .95,
  jo: 1.85, to: .6 };
Reg.modelo.colosso = () => {
  const m = ossosGente(new Malha(), J_COL); m.osso('nucleo', 'peito', 0, 5.75, -1.35).osso('copa', 'peito', -2.3, 7.4, .3).osso('barba', 'cabeca', 0,
    6.95, -1.5);
  const A1 = 0x666a8c, A2 = 0xb2aeb4, A3 = 0xfaf2e0, M1 = 0x3f9a4c, M2 = 0xb4e06a,
    h = (p, k, s) => h01(Math.round(p[0] * k), Math.round(p[1] * k), Math.round(p[2] * k), s),
    pd = (n, p) => n[1] > .5 && h(p, 3, 5) > .28 ? mixc(M1, M2, n[1] * .75 * h(p, 9, 2) + .15) : mixc(mixc(A1, A2, .5 + n[1] * .6), A3,
    Math.max(0, n[1] + n[0] * .25 - .2) * .7);
  const PD = (x, y, z, a, b, c, s, o) => { m.cor(A2); return rocha(m, x, y, z, a, b, c, s, { q: .52, rug: .085, seg: 11, nv: 8, cor: pd, ...o }); },
    EN = o => m.cor([1, 1, 1], { mat: 'energia', slot: 1, contorno: 0, ...o }),
    LZ = (x, y, z, r) => { EN(); ovo(m, x, y, z, r, r, r, { seg: 9, cor: n => mixc([.35, .4, .5], [1, 1, 1], .5 + n[1] * .5) }); };
  // tronco
  m.usa('peito'); PD(0, 5.75, .15, 2.05, 1.30, 1.45, 3, { seg: 14, nv: 9 }); PD(0, 6.70, .75, 1.75, .85, 1.15, 4);
    PD(1.05, 6.35, -.55, .95, .62, .72, 6); PD(-1.05, 6.35, -.55, .95, .62, .72, 7); PD(.85, 4.95, -.75, .78, .50, .62, 8);
    PD(-.85, 4.95, -.75, .78, .50, .62, 9); LZ(0, 4.65, 0, .72); m.usa('tronco'); PD(0, 4.2, .0, 1.25, .52, 1.0, 10);
    PD(0, 4.15, -.72, .62, .40, .42, 11); m.usa('quadril'); LZ(0, 3.72, 0, .62); PD(0, 3.25, 0, 1.38, .58, 1.08, 12);
    PD(0, 2.95, -.82, .62, .62, .34, 13);
  // núcleo: aro dourado com dentes de sol e gema
  m.usa('peito').cor(0x2a2444); m.em({ p: [0, 5.75, -1.30], r: [Math.PI / 2, 0, 0] },
    () => { m.cone(0, -.2, 0, .74, .74, .2, 18); m.cor(0xf0b440, { mat: 'metal' }); voltas(m, .76, .13, 0, { seg: 24 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2; m.mecha([cos(a) * .82, 0, sen(a) * .82], [cos(a) * 1.0, .02, sen(a) * 1.0],
    [cos(a) * (i % 2 ? 1.08 : 1.28), -.10, sen(a) * (i % 2 ? 1.08 : 1.28)], .10, .06, { n: 2, seg: 5, cima: [0, 1, 0] }); } }); m.usa('nucleo');
    m.cor([1, 1, 1], { mat: 'chapado', slot: 1, contorno: 0, emis: .35 });
    rocha(m, 0, 5.75, -1.36, .50, .56, .30, 7, { q: 1.0, rug: .10, seg: 8, nv: 6,
    cor: n => mixc([.40, .42, .55], [1, 1, 1], .55 + n[1] * .4 + n[0] * .2) });
  EN(); m.usa('peito'); for (const [a, L] of [[.5, 1.5], [2.6, 1.6], [3.6, 1.3], [5.9, 1.25]]) { const P = [];
    for (let i = 0; i < 6; i++) { const r = 1.18 + i / 5 * L * .55, b = a + (i % 2 ? .10 : -.06);
    P.push([cos(b) * r * 1.15, 5.75 + sen(b) * r * .8, -1.42 + r * r * .10, .055 * (1 - i / 6.5)]); } liso(m, P, { n: 1, seg: 5 }); }
  // cabeça: elmo de estátua, viseira acesa, coroa de torres quebradas, barba de musgo
  m.usa('cabeca'); PD(0, 7.35, -1.05, .72, .74, .70, 14); PD(0, 7.62, -1.55, .74, .20, .32, 15); PD(0, 7.05, -1.58, .46, .26, .30, 16);
    PD(0, 7.38, -1.80, .13, .32, .14, 17, { seg: 7, nv: 5 }); m.cor(0x120e22, { mat: 'chapado', contorno: 0 });
    for (const l of [1, -1]) disco(m, [.31 * l, 7.38, -1.74], [.22 * l, -.05, -1], [0, 1, 0], .24, .13, { seg: 10 }); EN();
    for (const l of [1, -1]) disco(m, [.30 * l, 7.38, -1.78], [.22 * l, -.05, -1], [0, 1, 0], .13, .085,
    { seg: 8, cor: (x, y) => mixc([1, 1, 1], [.5, .55, .7], Math.hypot(x, y)) });
  for (const [a, H, w] of [[-3.05, .55, .26], [-2.55, 1.0, .30], [-2.05, .62, .26], [-1.57, .88, .34], [-1.09, .62, .26], [-.59, .70, .30],
    [-.09, .42, .26]]) { const x = cos(a) * .66, z = -1.02 + sen(a) * .60, qb = a > -.7 ? .55 : 0;
    m.em({ p: [x, 7.92, z], r: [0, -a - Math.PI / 2, 0] }, () => m.em({ r: [.22, 0, 0] },
    () => { m.cor(0xd8d0c8); m.extruda(qb ? [[-w * .5, 0], [w * .5, 0], [w * .46, H * .5], [w * .1, H * .62], [-w * .1, H * .44],
    [-w * .4, H * .72]] : [[-w * .5, 0], [w * .5, 0], [w * .42, H * .55], [0, H], [-w * .42, H * .55]], .20, 0, 0, 0, { chanfro: .045 });
    m.cor(0xf0b440, { mat: 'metal' }); m.caixa(0, .08, 0, w * 1.12, .12, .26, .03);
    if (!qb) m.extruda([[-w * .16, H * .42], [w * .16, H * .42], [0, H * .80]], .235); })); }
  const musgo = (x, y, z, L, r, sx = 0, sz = 0) => { const c0 = mixc(M1, 0x2a6a48, h01(x * 9 | 0, y * 9 | 0, z * 9 | 0, 3) * .7);
    m.cor(c0, { contorno: .7 }); m.mecha([x, y, z], [x + sx * .5, y - L * .5, z + sz * .5], [x + sx, y - L, z + sz], r, r * .45, { n: 4, seg: 5 }); };
  m.usa('barba'); for (let i = 0; i < 9; i++) { const x = (i - 4) * .13;
    musgo(x, 7.02, -1.72 + abs(x) * .5, 0.86 - abs(i - 4) * .10 + (i % 2) * .10, .14, x * .3, -.12); }
  // ombro direito: torre de Alvorada em ruínas
  m.usa('peito'); PD(2.05, 6.85, .15, .98, .62, .98, 18); m.em({ p: [2.15, 7.25, .25], r: [.06, 0, -.16] },
    () => { const i0 = m.P.length / 3; m.cor(0xf4eee2); volta(m, 14, 9,
    (u, v) => { const a = -u * PI2, q = sen(a * 1.0 + .6) * .5 + .5, y = v * 1.55 * (v > .99 ? .62 + .38 * Math.round(q * 3) / 3 : 1);
    return [cos(a) * (.60 - v * .04), y, sen(a) * (.60 - v * .04)]; },
    { cor: (u, v) => { const l = Math.floor(v * 9), k = (u * 14 + (l % 2) * .5) % 1;
    return mixc(0xb8b4c8, 0xfffaf0, .45 + h01(Math.floor(u * 14 + (l % 2) * .5), l, 1, 4) * .5); } }); m.cor(0x3a3458);
    m.tampa(0, 1.05, 0, .52, 14, 1); m.cor(0xf0b440, { mat: 'metal' }); voltas(m, .60, .055, .95, { seg: 16 });
    m.cor(0xffd470, { mat: 'chapado', contorno: .6, emis: .35 }); for (const a of [-1.57, -.2, 2.9]) m.em({ p: [cos(a) * .59, .55, sen(a) * .59],
    r: [0, -a - Math.PI / 2, 0] }, () => m.extruda([[-.10, -.17], [.10, -.17], [.10, .08], [0, .20], [-.10, .08]], .04)); m.cor(0x2f62c8);
    volta(m, 12, 3, (u, v) => { const a = u * 2.9 - .4; return [cos(a) * (.74 - v * .62), 1.45 + v * .85, -sen(a) * (.74 - v * .62)]; },
    { cor: (u, v) => mixc(0x2448a0, 0x6aa0f0, .3 + v * .6 + (Math.round(u * 12) % 2) * .15) }); });
  m.cor(0x3060ce); m.em({ p: [1.55, 7.45, -.62], r: [-.12, .25, -.1] },
    () => folha(m, 4, 6, (u, v) => [(u - .5) * .62, -v * 1.35 + (v > .99 ? -abs(u - .5) * -.4 : 0), -.18 - sen(v * 3) * .08 + cos(u * 6) * .03],
    { cor: (u, v) => u < .1 || u > .9 || v < .08 ? 0xffd24a : Math.hypot((u - .5) * 1.0, (v - .42) * 2) < .22 ? 0xffd24a : 0x3060ce }));
    m.cor(0xf0b440, { mat: 'metal' }); liso(m, [[1.18, 7.50, -.70, .05], [1.92, 7.36, -.86, .05]], { n: 1, seg: 6 });
  // ombro esquerdo: bosque
  PD(-2.10, 6.80, .15, 1.02, .62, 1.0, 19); m.cor(0x8a5a44); liso(m,
    [[-2.15, 7.1, .2, .26], [-2.25, 7.6, .25, .17], [-2.5, 8.05, .2, .14], [-2.62, 8.5, .3, .09]],
    { n: 2, seg: 8, cor: (t, s) => mixc(0x5a3440, 0xb07a54, .5 + s * .5) });
    liso(m, [[-2.3, 7.75, .24, .11], [-2.0, 8.1, .1, .08], [-1.85, 8.4, .05, .05]],
    { n: 2, seg: 6, cor: (t, s) => mixc(0x5a3440, 0xb07a54, .5 + s * .5) }); m.usa('copa');
    const copa = (x, y, z, r, s) => { m.cor(0x5ab04c); rocha(m, x, y, z, r, r * .78, r, s,
    { q: .95, rug: .14, seg: 10, nv: 7, cor: (n, p) => mixc(mixc(0x2a7a54, 0x5cb84c, .55 + n[1] * .5), 0xd8f07a,
    Math.max(0, n[1] + n[0] * .3 - .35) * .9) }); }; copa(-2.65, 8.75, .3, .78, 21); copa(-3.15, 8.45, .15, .52, 22); copa(-2.15, 8.55, .45, .55, 23);
    copa(-2.6, 8.6, -.25, .55, 24); copa(-1.85, 8.60, .0, .38, 25); m.usa('peito'); copa(-1.45, 7.55, .5, .34, 26); copa(1.15, 7.45, .95, .32, 27);
    for (const [x, y, z, c] of [[-1.7, 7.45, -.35, 0xffe0f0], [-1.45, 7.35, -.45, 0xfff0a0], [-2.6, 7.35, -.55, 0xff9ac0],
    [2.75, 7.25, -.45, 0xfff0a0], [.35, 7.5, .3, 0xffe0f0], [-.4, 7.52, .5, 0xff9ac0]]) { for (let i = 0; i < 5; i++) { const a = i / 5 * PI2;
    m.cor(c, { contorno: .5 }); ovo(m, x + cos(a) * .09, y + .12, z + sen(a) * .09, .075, .03, .075, { seg: 5, nv: 4 });
    } m.cor(0xffb030, { contorno: 0 }); ovo(m, x, y + .14, z, .05, .04, .05, { seg: 5, nv: 4 }); }
  // braços: o direito de rocha maciça, o esquerdo com uma coluna engastada
  for (const [s, l] of D_) { const X = v => v * l; m.usa('braco' + s); LZ(X(2.45), 6.20, 0, .58); PD(X(2.58), 5.30, 0, .72, .82, .74, 30 + l);
    for (let i = 0; i < 4; i++) { const a = i * 1.7; musgo(X(2.58) + cos(a) * .6, 5.9, sen(a) * .6, .8 + i * .12, .14); } m.usa('ante' + s);
    LZ(X(2.76), 4.18, 0, .52); const g = l > 0 ? 1.12 : .95; PD(X(2.88), 3.10, -.03, .92 * g, .92 * g, .95 * g, 33 + l, { seg: 12 });
    PD(X(3.35), 3.55, .05, .42, .52, .56, 36 + l); if (l < 0) { m.cor(0xf4eee2);
    m.em({ p: [-3.55, 2.15, -.35], r: [.12, 0, .10] },
    () => { volta(m, 18, 6, (u, v) => { const a = -u * PI2, r = .36 * (1 + (Math.round(u * 18) % 2) * -.10);
    return [cos(a) * r, v * 2.3 + (v > .99 ? sen(a * 2) * .22 : 0), sen(a) * r]; },
    { cor: (u, v) => mixc(0xb8b4c8, 0xfffaf0, .4 + (Math.round(u * 18) % 2 ? 0 : .5)) }); m.cor(0xf0b440, { mat: 'metal' });
    voltas(m, .38, .07, .12, { seg: 14 }); }); }
    for (const [a, b] of l > 0 ? [[[-.3, .4], [.3, .4]], [[0, .4], [0, -.45]], [[-.25, -.15], [.25, .02]]] : [[[-.25, .45], [.25, .15]],
      [[.25, .15], [-.25, -.15]], [[-.25, -.15], [.25, -.45]]]) { EN(); m.usa('ante' + s);
      liso(m, [[X(2.88) + a[0], 3.1 + a[1], -1.02 * g, .055, .03], [X(2.88) + b[0], 3.1 + b[1], -1.02 * g, .055, .03]],
      { n: 1, seg: 5, cima: [0, 0, 1] }); }
    m.usa('mao' + s); LZ(X(2.95), 2.05, 0, .48); PD(X(2.98), 1.45, -.05, .82, .56, .84, 39 + l);
      for (const z of [-.55, -.05, .45]) { PD(X(3.05), .92, z - .05, .34, .30, .24, 42 + z * 10, { seg: 8, nv: 6 });
      PD(X(2.75), .62, z - .05, .30, .22, .22, 46 + z * 10, { seg: 8, nv: 6 }); } PD(X(2.25), 1.25, -.60, .28, .42, .28, 50, { seg: 8, nv: 6 });
      for (let i = 0; i < 3; i++) musgo(X(2.9) + cos(i * 2) * .7, 2.35, sen(i * 2) * .7, .7, .12);
    m.usa('coxa' + s); LZ(X(.95), 2.98, 0, .50); PD(X(.98), 2.42, 0, .72, .62, .76, 53 + l); m.usa('canela' + s); LZ(X(1.0), 1.86, 0, .46);
      PD(X(1.02), 1.20, .02, .80, .66, .84, 56 + l); PD(X(1.02), 1.62, -.62, .42, .34, .28, 59 + l, { seg: 8, nv: 6 }); m.usa('pe' + s);
      PD(X(1.02), .34, -.22, .92, .36, 1.15, 62 + l); for (const x of [-.5, 0, .5]) PD(X(1.02) + x, .22, -1.25, .27, .24, .30, 65 + x * 8,
      { seg: 7, nv: 5 }); }
  return acaba(m, 0, .28);
};
function animaColosso(e, p, t, G) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), f2 = faseDe(e) > 1, r = sen(t * .9 + a.s), z = 1 - smooth(0, 1, a.ac);
    andaGente(p, e, a, t, { passo: 1.1, amp: .40, curva: .10, peso: .26, abre: .06, balanco: 2.6, tam: 7, vr: .9, braco: .7, cot: .12, joelho: .06 });
  if (g.on) { const n = g.n; if (n === 'esmaga' || n === 'terremoto') { gesto(p, 'esmaga', g.A, g.I);
    if (n === 'terremoto') { p.t('quadril', 0, -.9 * g.I - .3 * g.A, 0); p.soma('coxaD', .9 * g.I, 0, 0); p.soma('canelaD', -1.1 * g.I, 0, 0);
    p.soma('canelaE', -1.0 * g.I, 0, 0); } } else if (n === 'varrida') gesto(p, 'gira', g.A, g.I);
    else if (n === 'pisao') gesto(p, 'pisao', g.A, g.I); else if (n === 'rocha') gesto(p, 'lanca', g.A, g.I);
    else if (n === 'nucleo') { gesto(p, 'ruge', g.A, g.I, { k: .7 }); p.soma('tronco', .22 * g.A - .12 * g.I, 0, 0); } }
  p.s('nucleo', 1 + sen(t * (f2 ? 5 : 2)) * .05 + g.av * .25 + (g.n === 'nucleo' ? g.I * .3 : 0)); p.r('nucleo', 0, 0, t * .4);
    p.r('copa', mola(a, 'cx', a.w * -.05 + g.A * .10 - g.I * .16, 26, 3) + r * .012, 0, sen(t * .7) * .02);
    p.r('barba', mola(a, 'b', g.A * -.2 + g.I * .3 + a.w * .08, 22, 3) + sen(t * 1.1) * .04, 0, sen(t * .8) * .04);
  if (z > 0) { p.t('quadril', 0, -1.45 * z, 0); p.soma('tronco', -.50 * z, 0, 0); p.soma('peito', -.15 * z, 0, 0); p.soma('cabeca', -.35 * z, 0, 0);
    p.soma('coxaD', 1.45 * z, 0, 0); p.soma('canelaD', -1.35 * z, 0, 0); p.soma('coxaE', .15 * z, 0, 0); p.soma('canelaE', -1.45 * z, 0, 0);
    p.soma('peE', .9 * z, 0, 0); for (const [S] of D_) { p.soma('braco' + S, .75 * z, 0, 0); p.soma('ante' + S, .3 * z, 0, 0); } }
  if (a.dor) p.soma('peito', a.dor * .05, a.dor * .04, 0); if (q) { const k = smooth(.05, .38, q), c = smooth(.35, .8, q);
    p.t('quadril', 0, -1.9 * k - .9 * c, 0); p.soma('tronco', -.35 * k - .35 * c, 0, .15 * k);
    for (const [S, l] of D_) { p.soma('coxa' + S, .5 * k, 0, 0); p.soma('canela' + S, -1.7 * k, 0, 0); p.soma('pe' + S, 1.1 * k, 0, 0);
    p.t('braco' + S, l * .8 * c, -2.2 * c * c, -.4 * c).soma('braco' + S, .4 * k, 0, l * .7 * c); p.t('ante' + S, l * .3 * c, -.8 * c * c, .3 * c);
    } p.t('cabeca', .3 * c, -1.9 * c * c, -1.1 * c).soma('cabeca', -.9 * c, .4 * c, .3 * c); p.t('raiz', q < .3 ? sen(t * 50) * .06 : 0, 0, 0); }
  const vivoK = a.ac * (1 - smooth(.2, .7, q)), c = f2 ? [1, .48, .16] : [.35, 1, .82]; e.pal = [0, c.map(x => x * (.22 + .78 * vivoK))];
    aviso(e, g, f2 ? [1, .4, .15] : [1, .8, .4], t);
}
chefe('colosso', { nome: 'Colosso de Alvorada', rotulo: 'Guardião do Selo de Solária', w: 2.2, h: 9, step: 2.1, hp: 900, dano: 26, vel: 2.1, def: 8,
  xp: 600, elem: 'terra', fraco: { eter: 1.3, vento: 1.25 }, saque: [['selo_solaria', 1, 1, 1], ['montante_colosso', .35, 1, 1], ['eter', 1, 3, 5],
  ['pocao_vida_g', 1, 1, 2]], comp: { fases: [.5], pesado: 1 }, golpes: [{ nome: 'esmaga', tipo: 'area', alc: 7, dano: 28, prep: 1.25, dur: .25,
  rec: 1.3, cd: 3.2, raio: 4.6, avante: 4, elem: 'terra', treme: 1 },
  { nome: 'varrida', tipo: 'corpo', alc: 7, dano: 24, prep: 1.05, dur: .4, rec: 1.0, cd: 4, raio: 6.2, arco: 200 },
  { nome: 'pisao', tipo: 'area', alc: 5, dano: 22, prep: .95, dur: .2, rec: .9, cd: 5, raio: 6.5, treme: 1, elem: 'terra' },
  { nome: 'rocha', tipo: 'projetil', alc: 34, min: 9, dano: 24, prep: 1.4, dur: .2, rec: 1.0, cd: 5, vel: 19, raio: 1.3, parabola: 1, elem: 'terra' },
  { nome: 'terremoto', tipo: 'chuva', alc: 22, dano: 24, prep: 1.7, dur: 1.4, rec: 1.4, cd: 11, raio: 2.2, n: 9, fase: 2, elem: 'terra', treme: 1 },
  { nome: 'nucleo', tipo: 'sopro', alc: 24, dano: 32, prep: 1.8, dur: 1.6, rec: 1.5, cd: 13, raio: 1.4, fase: 2, elem: 'luz', visual: 1 }],
  anima: animaColosso,
  extra(e, R, cam, G, p, L) { const g = golpe(e), q = morre01(e), c = e.pal[1], n = p.ponto('nucleo', [0, 5.75, -1.6]),
    k = (.5 + g.av * 1.4) * (1 - q); clarao(R, n, 1.8 + g.av * 1.6, c.map(x => x * .8), 0, k * .6, 'mz_halo');
    if (g.n === 'nucleo') { const d = [-sen(e.yaw), -.16, -cos(e.yaw)];
    if (g.I > .02) { feixe(R, n, X34.un(d), 24, 1.15 * g.I * (1 + .08 * sen(L[3] + (e.az ? e.az.t : 0) * 60)), c, .75);
    clarao(R, n, 4.5 * g.I, c, (e.az ? e.az.t : 0) * 3, .8); } } else estrela(e, R, g,
    g.n === 'pisao' ? p.ponto('peD', [1, .3, -1]) : p.ponto('maoD', [2.95, .8, -.4]), 3, [1, .95, .8]);
    luzMovel(G, e, 5.5, 14, c.map(x => x * (.8 + g.av))); } });

// ================= ONI: o porteiro mascarado do Bosque Rubro =================
const J_ONI = { q: 1.95, t: 2.2, p: 2.75, n: 3.72, c: 3.80, nz: -.06, hz: -.12, ox: 1.0, oy: 3.42, coy: 2.55, my: 1.66, cox: 1.18, mx: 1.22, cx: .40,
  jo: 1.08, to: .22 };
function ossosOni() { const m = ossosGente(new Malha(), J_ONI);
  m.osso('queixo', 'cabeca', 0, 3.92, -.42).osso('arma', 'maoD', 1.22, 1.45, 0).osso('juba1', 'cabeca', 0, 4.2, .25).osso('juba2', 'juba1', 0, 3.5,
  .62).osso('juba3', 'juba2', 0, 2.8, .75).osso('faixa', 'quadril', 0, 2.05, -.62).osso('contas', 'peito', 0, 3.5, -.3); return m; }
Reg.modelo.oni = () => {
  const m = ossosOni(), V0 = 0x6a1230, V1 = 0xb8202c, V2 = 0xe8483a, V3 = 0xff8a60, OU = 0xf2b03a, PT = 0x2a2036, AZ = 0x2c2f66,
    pl = (n, p) => mixc(mixc(V0, V1, .5 + n[1] * .4), V2, clamp(.45 + n[1] * .5 - n[2] * .3, 0, 1)), PE = o => m.cor(V2, { mat: 'pele', ...o }),
    mus = (x, y, z, a, b, c, o = {}) => { PE({ contorno: o.ct ?? .8 });
    m.em({ p: [x, y, z], r: o.r || [0, 0, 0] }, () => ovo(m, 0, 0, 0, a, b, c, { seg: o.seg || 11, cor: pl })); }; let i0 = m.P.length / 3;
  // torso musculoso
  m.usa('peito'); PE(); liso(m, [[0, 1.95, .02, .60, .46], [0, 2.3, .0, .64, .48], [0, 2.7, .0, .80, .54], [0, 3.1, .02, 1.0, .60],
    [0, 3.42, .06, .98, .54], [0, 3.72, .04, .46, .38]], { n: 2, seg: 18, cor: (t, s, p) => pl([0, -s * .1 + (t - .5) * .5, s], p) });
    veste(m, i0, p => p[1] > 2.74 ? 'peito' : p[1] > 2.18 ? 'tronco' : 'quadril');
    for (const l of [1, -1]) { m.usa('peito'); mus(.44 * l, 3.12, -.40, .48, .33, .26, { r: [.1, .25 * l * -1, .08 * l] });
    mus(.45 * l, 3.62, .10, .44, .24, .34, { r: [0, 0, -.35 * l] }); mus(.82 * l, 2.88, .02, .26, .42, .40); mus(.45 * l, 3.05, .42, .42, .46, .22);
    m.usa('tronco'); for (const [y, x] of [[2.70, .20], [2.46, .195], [2.24, .18]]) mus(x * l, y, -.47 + (2.7 - y) * .04, .20, .135, .12,
    { seg: 9, ct: .6 }); mus(.52 * l, 2.45, -.2, .18, .34, .24, { ct: .6 }); }
  // tatuagem de chamas
  m.usa('peito').cor(0x3a0c26, { contorno: 0 }); for (const l of [1, -1]) for (const [x, y, dx, dy, w] of [[.30, 3.14, .22, .16, .055],
    [.52, 3.05, .24, .18, .06], [.42, 2.94, .30, .02, .045]]) disco(m, [x * l, y, -.672 + (x - .44) ** 2 * .8 + (x > .5 ? .04 : 0)],
    [(x - .30) * .9 * l, .1, -1], [dx * l, dy, 0], w * .8, .15,
    { R: .5, seg: 10, aneis: 2, f: a => [cos(a) * (1 - .8 * Math.max(0, sen(a))) + .4 * Math.max(0, sen(a)) ** 2, sen(a)] });
  // braços
  m.dupla((l, s) => { m.usa('braco' + s); mus(1.03, 3.38, .0, .42, .44, .43, { seg: 13 }); PE();
    membro(m, ['braco' + s, 'ante' + s], [[1.02, 3.35, 0, .34], [1.18, 2.55, .02, .235], [1.22, 1.76, -.01, .19]],
    { seg: 12, bar: [1.14, 1.28], cor: (t, k, p) => mixc(pl([0, k * .3, -.2], p), 0x4a0c28, smooth(.70, .98, t) * .85) }); m.usa('braco' + s);
    mus(1.08, 3.0, -.20, .24, .30, .18, { ct: .5 }); m.usa('ante' + s); m.cor(OU, { mat: 'metal' });
    voltas(m, .235, .06, 1.88, { x: 1.215, seg: 14 }); m.cor(PT, { mat: 'metal' });
    liso(m, [[1.212, 2.10, 0, .275], [1.215, 1.90, 0, .235]], { n: 1, seg: 14, bola: [.1, .1] }); m.cor(OU, { mat: 'metal' });
    voltas(m, .275, .045, 2.12, { x: 1.21, seg: 14 }); m.usa('mao' + s).cor(0x7a1430, { mat: 'pele' });
    mao(m, 1.22, 1.74, -.01, .36, l, { n: 4, garra: 0x1c1226 }); });
  // cabeça e máscara de marfim com dentes de ouro
  m.usa('cabeca'); PE(); ovo(m, 0, 4.14, -.08, .38, .44, .42, { seg: 14, cor: pl }); PE();
    liso(m, [[0, 3.62, .06, .36], [0, 3.86, .0, .30]], { n: 1, seg: 12, cor: () => rgb(V1) });
    const MF = 0xfff0d8, mk = (n, p) => mixc(0xa88a9a, MF, .72 + n[1] * .35); m.cor(MF, { mat: 'metal' });
    ovo(m, 0, 4.17, -.16, .40, .40, .40, { seg: 18, nv: 12, def: n => { if (n[2] > .1) n[2] = .1; if (n[1] < -.35) n[1] = -.35 - (n[1] + .35) * .1;
    return n; }, cor: mk });
  for (const l of [1, -1]) { m.cor(MF, { mat: 'metal' }); liso(m, [[.045 * l, 4.265, -.61, .065, .055], [.20 * l, 4.375, -.57, .095, .070],
    [.37 * l, 4.50, -.36, .05]], { n: 2, seg: 8, cor: () => rgb(MF) }); ovo(m, .25 * l, 4.03, -.475, .12, .095, .10, { seg: 9, cor: mk });
    m.cor(0x160a18, { mat: 'chapado', contorno: 0 }); disco(m, [.170 * l, 4.180, -.572], [.46 * l, .0, -1], [0, 1, 0], .145, .088,
    { R: .4, f: a => [cos(a), Math.min(sen(a), .50 - cos(a) * l * .75)] }); m.cor([1, 1, 1], { mat: 'chapado', slot: 1, emis: .55, contorno: 0 });
    disco(m, [.165 * l, 4.172, -.590], [.46 * l, 0, -1], [0, 1, 0], .098, .058, { f: a => [cos(a), Math.min(sen(a), .42 - cos(a) * l * .75)] });
    m.cor(0xc02030, { contorno: 0 }); for (const k of [0, 1]) liso(m,
    [[(.30 + k * .05) * l, 4.10 - k * .05, -.475 + k * .06, .018], [(.36 + k * .02) * l, 3.95 - k * .04, -.38 + k * .04, .006]], { n: 1, seg: 5 }); }
  m.cor(MF, { mat: 'metal' }); liso(m, [[0, 4.28, -.57, .05], [0, 4.14, -.68, .085, .08], [0, 4.06, -.69, .11, .07]],
    { n: 2, seg: 9, cor: () => rgb(MF) }); m.cor(0xc02030, { mat: 'chapado', contorno: 0 });
    disco(m, [0, 4.42, -.535], [0, .45, -1], [0, 1, 0], .05, .09, { R: .4, seg: 10, cor: () => [.52, .06, .12] });
    m.cor(0x20081a, { mat: 'chapado', contorno: 0 }); disco(m, [0, 3.955, -.545], [0, -.1, -1], [0, 1, 0], .24, .085, { R: .42 });
    m.cor(OU, { mat: 'metal', contorno: .5 }); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .075;
    m.mecha([x, 4.02, -.575 + x * x * 1.1], [x, 3.98, -.59 + x * x * 1.1], [x, 3.92, -.575 + x * x * 1.1], .036, .028, { n: 2, seg: 5 });
    } m.usa('queixo').cor(MF, { mat: 'metal' }); ovo(m, 0, 3.83, -.36, .29, .12, .28,
    { seg: 14, def: n => { if (n[1] > .35) n[1] = .35; return n; }, cor: mk }); m.cor(OU, { mat: 'metal', contorno: .5 });
    for (const l of [1, -1]) { m.mecha([.17 * l, 3.86, -.55], [.21 * l, 3.98, -.62], [.19 * l, 4.14, -.60], .055, .045, { n: 4, seg: 6 });
    for (const x of [.04, .10]) m.mecha([x * l, 3.87, -.61], [x * l, 3.92, -.62], [x * l, 3.955, -.61], .03, .024, { n: 2, seg: 5 }); }
  // chifres enormes com anéis de ouro; o esquerdo quebrado
  m.usa('cabeca'); const chf = (l, S) => { m.cor(0x3a2a44); liso(m, S.map(([x, y, z, r]) => [x * l, y, z, r]),
    { n: 3, seg: 10, bola: [0, l > 0 ? 0 : .3], cor: (t, s) => mixc(mixc(0x2a1c34, 0x6a4a5a, .4 + s * .4), 0xffd8a0, t * t * (l > 0 ? 1 : .4)) });
    m.cor(OU, { mat: 'metal' }); for (const k of [0, 1]) { const q = S[k], w = S[k + 1], d = X34.un([(w[0] - q[0]) * l, w[1] - q[1], w[2] - q[2]]);
    m.em({ p: [(q[0] * .6 + w[0] * .4) * l, q[1] * .6 + w[1] * .4, q[2] * .6 + w[2] * .4], r: [0, 0, -Math.atan2(d[0], d[1])] },
    () => voltas(m, (q[3] + w[3]) / 2 * 1.02, .035, 0, { seg: 12 })); } };
    chf(1, [[.20, 4.46, -.30, .15], [.50, 4.78, -.36, .135], [.80, 5.18, -.30, .095], [.80, 5.62, -.14, .05], [.66, 5.92, -.02, .006]]);
    chf(-1, [[.20, 4.46, -.30, .15], [.50, 4.78, -.36, .135], [.74, 5.08, -.32, .115]]);
  // juba branca em mechas grossas
  const jb = (b, x, y, z, dx, dy, dz, r, c) => { m.usa(b).cor(c, { mat: 'cabelo' });
    m.mecha([x, y, z], [x + dx * .75, y + dy * .35, z + dz * .9], [x + dx, y + dy, z + dz], r, r * .55, { n: 6, seg: 6, cima: [0, 0, 1] }); };
    const H1 = 0xfff6ec, H2 = 0xd8c4dc; for (const [x, y, z, dx, dy, dz, r] of [[0, 4.52, -.18, 0, .28, .7, .22], [.18, 4.50, -.12, .28, .2, .7, .2],
    [-.18, 4.50, -.12, -.28, .2, .7, .2], [.32, 4.38, -.05, .5, -.1, .55, .2], [-.32, 4.38, -.05, -.5, -.1, .55, .2],
    [.38, 4.15, .0, .5, -.6, .35, .2], [-.38, 4.15, 0, -.5, -.6, .35, .2], [.38, 3.95, -.08, .42, -.9, .05, .17],
    [-.38, 3.95, -.08, -.42, -.9, .05, .17]]) jb('cabeca', x, y, z, dx, dy, dz, r, H1); i0 = m.P.length / 3;
    for (let i = 0; i < 9; i++) { const x = (i - 4) * .115;
    jb('juba1', x, 4.36 - abs(i - 4) * .05, .16, x * 1.4, -2.25 + abs(i - 4) * .22 + (i % 2) * .3, .55 + (i % 3) * .08, .23, i % 2 ? H1 : H2);
    } veste(m, i0, p => p[1] > 3.5 ? 'juba1' : p[1] > 2.8 ? 'juba2' : 'juba3');
  // corda sagrada com papéis, contas e hakama
  m.usa('quadril').cor(0xf0dcb0); volta(m, 40, 6, (u, v) => { const a = -u * PI2, b = v * PI2, r = .13 * (1 + .16 * cos(b * 2 + a * 14));
    return [cos(a) * (.66 + r * cos(b)), 2.02 + r * sen(b) * 1.1 + cos(a) * .03, .02 + sen(a) * (.52 + r * cos(b))]; },
    { cor: (u, v) => mixc(0xb08850, 0xfff0cc, .5 + .5 * cos(v * PI2 * 2 + -u * PI2 * 14)) });
    for (const a of [-2.4, -1.95, -1.2, -.75]) { m.cor(0xffffff); m.em({ p: [cos(a) * .80, 1.95, .02 + sen(a) * .66], r: [0, -a - Math.PI / 2, 0] },
    () => m.extruda([[-.05, 0], [.05, 0], [.05, -.16], [.14, -.16], [.14, -.36], [.04, -.36], [.04, -.56], [-.10, -.56], [-.10, -.30], [0, -.30],
    [0, -.22], [-.05, -.22]], .015)); }
  m.usa('faixa').cor(0x8a1c34); folha(m, 5, 6, (u, v) => [(u - .5) * (.55 + v * .14), 1.98 - v * 1.15 + (v > .99 ? abs(u - .5) * .3 : 0),
    -.60 - sen(v * 2.2) * .10 + cos(u * 9) * .02],
    { cor: (u, v) => u < .1 || u > .9 || v > .88 ? OU : v > .35 && v < .72 && Math.hypot((u - .5) * 1.1,
    (v - .53) * 2) < .33 && Math.hypot((u - .5) * 1.1, (v - .53) * 2) > .19 ? OU : 0xa8203a }); m.usa('contas');
    for (let i = 0; i < 13; i++) { const a = i / 12 * Math.PI * 1.25 + Math.PI * .875, y = 3.55 - Math.max(0, -sen(a)) * .72, x = cos(a) * .72,
    z = sen(a) * .62 - .12 + (sen(a) > -.2 ? .1 : 0); m.cor(i % 4 === 2 ? OU : 0x4a1838, { mat: 'metal' });
    ovo(m, x, y, z, .115, .115, .115, { seg: 8 }); }
  m.dupla((l, s) => { i0 = m.P.length / 3; m.usa('coxa' + s).cor(AZ);
    volta(m, 16, 9, (u, v) => { const a = -u * PI2, w = 1 + .05 * cos(a * 8) * v;
    return [.36 + v * .10 + cos(a) * (.36 + v * .14) * w, 2.0 - v * 1.52, .02 + sen(a) * (.42 + v * .12) * w]; },
    { cor: (u, v) => { const fl = .72 + .13 * abs(sen(u * PI2 * 3)) + .04 * sen(u * PI2 * 9);
    return v > .94 ? OU : v > fl ? mixc(0xff7a30, OU, (v - fl) * 5) : mixc(0x4a4f9a, 0x1c1c48, v * .7 + .3 * (.5 - .5 * cos(u * PI2 * 8))); } });
    veste(m, i0, p => p[1] > 1.08 ? 'coxa' + s : 'canela' + s); m.usa('canela' + s); PE();
    liso(m, [[.42, .85, .02, .20], [.42, .55, .04, .20, .22], [.42, .22, .0, .15]], { n: 2, seg: 10, cor: (t, k, p) => mixc(V1, 0x5a1030, t) });
    m.usa('pe' + s).cor(0x7a1430, { mat: 'pele' }); ovo(m, .42, .16, -.16, .24, .15, .40,
    { seg: 11, cor: n => mixc(0x4a0c28, 0xa82434, .5 + n[1] * .5) });
    for (const x of [-.13, .0, .13]) { m.cor(0x7a1430, { mat: 'pele' }); ovo(m, .42 + x, .11, -.52, .085, .09, .13, { seg: 7 });
    m.cor(0x1c1226, { contorno: .6 }); m.mecha([.42 + x, .13, -.60], [.42 + x, .14, -.70], [.42 + x, .03, -.76], .05, .04, { n: 3, seg: 5 });
    } m.cor(OU, { mat: 'metal' }); voltas(m, .19, .045, .42, { x: .42, z: .02, seg: 12 }); });
  // ombreira laqueada à esquerda
  m.usa('bracoE'); for (let i = 0; i < 4; i++) { m.cor(i % 2 ? 0x8a1c34 : PT, { mat: 'metal' }); const y = 3.62 - i * .22, i1 = m.P.length / 3;
    folha(m, 10, 2, (u, v) => { const a = Math.PI + (u - .5) * 2.5, r = .52 + i * .035 + v * .05;
    return [-1.02 + cos(a) * r, y - v * .27, sen(a) * r * .95]; },
    { cor: (u, v) => v > .6 || u < .06 || u > .94 ? OU : i % 2 ? 0xa02440 : 0x3a2c4c }); }
  // clava de ferro com cravos
  m.usa('arma').cor(0x5a2a34); liso(m, [[1.22, 1.45, .62, .085], [1.22, 1.45, -.45, .085]],
    { n: 2, seg: 8, cor: (t, s, p) => abs((p[2] * 8 + 40) % 1 - .5) < .25 ? 0x8a1c34 : 0x3a1828 }); m.cor(OU, { mat: 'metal' });
    ovo(m, 1.22, 1.45, .66, .14, .14, .12, { seg: 9 }); m.em({ p: [1.22, 1.45, -.45], r: [-Math.PI / 2, 0, 0] },
    () => { m.cor(0x4a4664, { mat: 'metal' }); m.torno([[.10, 0], [.17, .06], [.20, .5], [.27, 1.4], [.32, 2.05], [.27, 2.25], [.12, 2.33],
    [.001, 2.34]], 0, 0, 0, 8, { duro: 1 }); m.cor(OU, { mat: 'metal' });
    for (const [y, r] of [[.10, .19], [.95, .245], [1.75, .31]]) voltas(m, r, .045, y, { seg: 12 });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const y = .34 + j * .40 - (j > 1 ? 0 : .05), a = (i + (j % 2) * .5) / 8 * PI2,
    r = .20 + y * .055; m.cor(0xa8a4c0, { mat: 'metal', contorno: .6 });
    m.mecha([cos(a) * r * .95, y, sen(a) * r * .95], [cos(a) * (r + .06), y, sen(a) * (r + .06)], [cos(a) * (r + .14), y, sen(a) * (r + .14)], .062,
    .062, { n: 1, seg: 5 }); } }); return acaba(m, 0, .26);
};
Reg.modelo.oni_fogo = () => { const m = ossosOni(); m.cor([1, 1, 1], { emis: .3, slot: 1 }); m.usa('arma');
  for (const [z, r, h] of [[-1.1, .26, .9], [-1.7, .32, 1.2], [-2.3, .36, 1.5], [-2.75, .30, 1.2]]) lingua(m, [1.22, 1.45, z], [1.25, 1.8, z + .2],
  [1.2, 1.5 + h, z + .7], r, { n: 7, seg: 8 }); for (const l of [1, -1]) { m.usa('peito');
  lingua(m, [.75 * l, 3.6, .2], [.9 * l, 4.1, .4], [.85 * l, 4.9, .9], .36, { n: 7, seg: 8 });
  lingua(m, [.4 * l, 3.65, .4], [.45 * l, 4.2, .7], [.4 * l, 4.7, 1.2], .30, { n: 7, seg: 8 }); } m.usa('juba3');
  for (const x of [-.5, 0, .5]) lingua(m, [x, 2.6, .75], [x, 2.2, .95], [x * 1.2, 1.5, 1.3], .22, { n: 6, seg: 7 }); m.usa('cabeca');
  lingua(m, [-.74, 5.05, -.32], [-.85, 5.35, -.3], [-.8, 5.85, -.1], .13, { n: 6, seg: 7 }); return m; };
function animaOni(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), f2 = faseDe(e) > 1, r = sen(t * 1.6 + a.s), z = 1 - smooth(0, 1, a.ac);
    a.fx += ((f2 ? 1 : 0) - a.fx) * (1 - Math.exp(-a.dt * 2)); andaGente(p, e, a, t,
    { passo: 1.5, amp: .50, curva: .16, peso: .14, abre: .28, frente: .08, cot: .32, balanco: 2, tam: 4, vr: 1.6, joelho: .14, perna: .08 });
    p.s('peito', 1 + r * .018, 1 + r * .012, 1 + r * .035);
  p.r('bracoD', .10 + a.w * .2 * sen(e.andou * 1.5), 0, .34).r('anteD', .55, 0, 0).r('arma', .55 - a.c * 1.2, 0, 0);
    if (g.on) { const n = g.n; p.r('arma', .15 + g.A * .35, 0, 0).r('bracoD', .05, 0, .2);
    if (n === 'clavada' || n === 'inferno') { gesto(p, n === 'inferno' ? 'esmaga' : 'talho', g.A, g.I); if (n === 'inferno') p.r('arma', .1, 0, 0);
    p.t('raiz', 0, .15 * g.A, -.5 * g.I); } else if (n === 'varrida') { gesto(p, 'gira', g.A, g.I); p.r('arma', -1.25 * Math.max(g.A, g.I), 0, 0);
    } else if (n === 'investida') { gesto(p, 'corre', g.A, g.I); p.r('arma', -1.6 * g.I, 0, 0); p.t('raiz', 0, 0, -.6 * g.I);
    } else if (n === 'rugido') gesto(p, 'ruge', g.A, g.I); else if (n === 'furia') { const k = g.D > 0 && g.D < 1 ? sen(g.D * Math.PI * 6) : 0;
    gesto(p, 'gira', g.A + Math.max(0, -k) * g.I, Math.max(0, k) * g.I); p.r('arma', -1.25, 0, 0); p.soma('tronco', -.2 * g.I, 0, 0); } }
  p.r('queixo', -(.03 + g.A * .14 + g.I * (g.n === 'rugido' ? .55 : .25) + a.dor * .2));
    const c = mola(a, 'j', a.w * .3 + a.c * .5 + g.I * .5 - g.A * .3, 26, 4), cl = mola(a, 'jl', a.giro * .1, 26, 4);
    p.r('juba1', c * .4 + r * .02, cl * .5, 0).r('juba2', c * .35 + sen(t * 1.9 + a.s) * .05, cl * .5, 0).r('juba3',
    c * .35 + sen(t * 1.9 + a.s - .9) * .08, cl * .5, 0); p.r('faixa', mola(a, 'f', a.w * .3 + g.I * .3, 40, 5) + sen(e.andou * 1.5) * .1 * a.w, 0,
    0); p.r('contas', mola(a, 'ct', g.I * .25 - g.A * .1, 50, 5), 0, 0);
  if (z > 0) { p.t('quadril', 0, -1.42 * z, 0); p.soma('tronco', -.18 * z, 0, 0); p.soma('cabeca', -.35 * z, 0, 0);
    for (const [S, l] of D_) { p.r('coxa' + S, 1.35 * z + (1 - z) * .02, l * -.55 * z, l * .35 * z).r('canela' + S, -2.0 * z, 0, l * -.3 * z);
    p.soma('braco' + S, .3 * z, 0, 0); p.soma('ante' + S, .5 * z, 0, 0); } p.soma('arma', -1.1 * z, 0, 0); } dor(p, a, .3);
  if (q) { const k = smooth(0, .3, q), c2 = smooth(.4, .75, q); p.t('quadril', 0, -.88 * k - .75 * c2, -.5 * c2);
    p.soma('tronco', -.3 * k - .95 * c2, 0, 0); p.soma('cabeca', -.4 * k + .4 * c2, 0, .2 * k);
    for (const [S, l] of D_) { p.r('coxa' + S, .15 * k - .1 * c2, 0, l * .1).r('canela' + S, -1.5 * k, 0, 0).r('pe' + S, .9 * k, 0, 0);
    p.soma('braco' + S, .9 * c2, 0, l * .3 * k); } }
  const c1 = mixc([1, .72, .25], [.45, .75, 1], a.fx); e.pal = [0, c1.map(x => x * (.15 + .85 * a.ac) * (1 - q))]; aviso(e, g, [1, .4, .15], t);
}
chefe('oni', { nome: 'Gouen, o Porteiro', rotulo: 'Oni do Portão Rubro', w: 1.2, h: 5, step: 1.6, hp: 1500, dano: 30, vel: 3.6, def: 9, xp: 1000,
  elem: 'fogo', fraco: { agua: 1.4, gelo: 1.35, luz: 1.2 }, saque: [['selo_hana', 1, 1, 1], ['katana_oni', .4, 1, 1], ['rubi', 1, 2, 4],
  ['pocao_vida_g', 1, 1, 2]], golpes: [{ nome: 'clavada', tipo: 'area', alc: 5, dano: 32, prep: .95, dur: .2, rec: .95, cd: 2.4, raio: 3.2,
  avante: 3.4, elem: 'fogo', treme: .7 }, { nome: 'varrida', tipo: 'corpo', alc: 5, dano: 28, prep: .8, dur: .3, rec: .8, cd: 3, raio: 5, arco: 240 },
  { nome: 'investida', tipo: 'investida', alc: 18, min: 6, dano: 30, prep: .9, dur: .7, rec: 1, cd: 6, vel: 17 },
  { nome: 'rugido', tipo: 'area', alc: 7, dano: 14, prep: .8, dur: .6, rec: .6, cd: 10, raio: 7, efeito: 'empurra', elem: 'fogo' },
  { nome: 'furia', tipo: 'corpo', alc: 5.5, dano: 18, prep: .9, dur: 1.5, rec: 1.2, cd: 8, raio: 5, arco: 360, vezes: 3, fase: 2, elem: 'fogo' },
  { nome: 'inferno', tipo: 'chuva', alc: 26, dano: 26, prep: 1.4, dur: 1.6, rec: 1.2, cd: 12, raio: 2, n: 12, fase: 2, elem: 'fogo' }],
  anima: animaOni,
  extra(e, R, cam, G, p, L) { const g = golpe(e), a = e.az || { ac: 1, fx: 0 }, q = morre01(e), c = e.pal[1];
    veu(R, { malha: 'oni_fogo', mats: p.mats, modo: 'chama', sem: e.ph, amp: .34, esc: 1.7, pal: e.pal,
    cor: a.fx > .5 ? [.10, .18, 1, .8] : [1, .12, .02, .8], alfa: e.alfa * a.ac * (1 - q) * (.55 + a.fx * .5 + g.av * .7) });
    estrela(e, R, g, g.n === 'rugido' ? p.ponto('cabeca', [0, 4, -.8]) : p.ponto('arma', [1.22, 1.45, -2.5]), 2.1, [1, .85, .6]);
    luzMovel(G, e, 3.2, 12, c.map(x => x * (.9 + g.av))); } });

// ================= RAINHA ESPINHO: a rosa que reina no pântano =================
const V_ANG = [-.62, -2.52, .75, 2.4], V_PTS = a => { const c = cos(a), s = sen(a);
  return [[c * .8, .35, s * .8], [c * 1.85, .85, s * 1.85], [c * 2.35, 2.05, s * 2.35], [c * 2.15, 3.5, s * 2.15], [c * 2.45, 4.75, s * 2.45],
  [c * 3.25, 5.0, s * 3.25]]; };
function ossosRainha() {
  const m = new Malha(); m.osso('base', 'raiz', 0, .5, 0).osso('quadril', 'base', 0, 2.2, 0).osso('tronco', 'quadril', 0, 2.72, 0).osso('peito',
    'tronco', 0, 3.15, 0).osso('pescoco', 'peito', 0, 3.92, .02).osso('cabeca', 'pescoco', 0, 4.10, 0).osso('cab1', 'cabeca', 0, 4.5,
    .25).osso('cab2', 'cab1', 0, 3.7, .55).osso('cab3', 'cab2', 0, 2.9, .72);
  for (const [s, l] of D_) m.osso('olho' + s, 'cabeca', .13 * l, 4.36, -.3).osso('braco' + s, 'peito', .47 * l, 3.68, 0).osso('ante' + s, 'braco' + s,
    .72 * l, 2.98, 0).osso('mao' + s, 'ante' + s, .82 * l, 2.28, -.04);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI2 - Math.PI / 2 + Math.PI / 6; m.osso('pet' + i, 'base', cos(a) * .55, .75, sen(a) * .55);
    } V_ANG.forEach((a, i) => { const P = V_PTS(a); ['a', 'b', 'c',
    'd'].forEach((k, j) => m.osso('v' + i + k, j ? 'v' + i + 'abcd'[j - 1] : 'base', ...P[j])); }); return m;
}
Reg.modelo.rainha_espinho = () => {
  const m = ossosRainha(), R0 = 0x5a0a30, R1 = 0xc01c4c, R2 = 0xff7a9c, G0 = 0x1c4a44, G1 = 0x3f8a58, G2 = 0xa8d870, OU = 0xf4bc48, PL = 0xf6dce4,
    RO = o => m.cor([1, 1, 1], { mat: 'pele', slot: 1, ...o }),
    pt = (u, v) => mixc(mixc(R0, R1, smooth(0, .55, v)), R2, smooth(.72, 1, v + abs(u - .5) * .22) * .9), VD = o => m.cor(G1, { mat: 'pele', ...o }),
    espinho = (p, d, L, r, c = 0xffd8b0) => { m.cor(c, { contorno: .6 });
    m.mecha(p, v3.mais(p, d, L * .5), v3.mais(v3.mais(p, d, L), [0, 1, 0], L * .18), r, r * .8, { n: 3, seg: 5 }); };
  // pétala em concha: base no pivô, abre para fora
  const petala = (a, r0, y0, comp, larg, aberta, o = {}) => { const c = cos(a), s = sen(a); RO();
    folha(m, 8, 7, (u, v) => { const w = (u - .5) * 2, L = larg * Math.pow(sen(Math.min(1, v * .86 + .13) * Math.PI), .55), e = v * v,
    rr = r0 + comp * (sen(v * aberta) / aberta) * .92 + (1 - w * w) * .0 - w * w * L * .22,
    y = y0 + comp * ((1 - cos(v * aberta)) / aberta) * .0 + comp * Math.sqrt(Math.max(0,
    v)) * cos(aberta * v * .85) * .62 + w * w * L * .34 - (v > .85 ? (v - .85) * (1 - w * w * .5) * comp * .55 : 0), x = w * L * .5;
    return [c * rr - s * x, y + sen(w * 5 + a) * .02 * e, s * rr + c * x]; }, { cor: (u, v) => pt(u, v) }); };
  for (let i = 0; i < 6; i++) { m.usa('pet' + i); petala(i / 6 * PI2 - Math.PI / 2 + Math.PI / 6, .50, .72, 2.15, 1.75, 1.35); } m.usa('base');
    for (let i = 0; i < 6; i++) petala(i / 6 * PI2 - Math.PI / 2, .40, .90, 1.55, 1.35, .95); m.usa('quadril');
    for (let i = 0; i < 5; i++) petala(i / 5 * PI2 + .3, .28, 1.45, 1.15, .98, .55);
  // cálice, folhas serrilhadas e raízes com espinhos
  m.usa('base'); VD(); volta(m, 16, 7, (u, v) => { const a = -u * PI2,
    r = [.62, .60, .52, .46, .50, .62, .66, .5][Math.round(v * 7)] * (1 + .05 * cos(a * 6)); return [cos(a) * r, v * 1.0, sen(a) * r]; },
    { cor: (u, v) => mixc(G0, G1, v + .15 * cos(u * PI2 * 6)) }); for (let i = 0; i < 7;
    i++) { const a = i / 7 * PI2 + .2, c = cos(a), s = sen(a), L = 2.1 + (i % 3) * .5, w = .5 * (i % 2 ? 1 : -1); VD();
    liso(m, [[c * .4, .30, s * .4, .26], [c * 1.05, .30, s * 1.05, .20], [c * L * .72 - s * w * .5, .12, s * L * .72 + c * w * .5, .13],
    [c * L - s * w, .10, s * L + c * w, .07], [c * (L + .45) - s * w * .6, .04, s * (L + .45) + c * w * .6, .015]],
    { n: 2, seg: 7, cor: (t, k) => mixc(G0, G1, .35 + k * .5) });
    for (let j = 0; j < 4; j++) { const k = j / 3, q = lerp(.75, L * .80, k), dv = w * .5 * smooth(.3, 1, k), h = lerp(.36, .10, k),
    n = j % 2 ? 1 : -1; espinho([c * q - s * dv, h, s * q + c * dv], [n * -s * .5, .9, n * c * .5], .28, .06); } }
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI2 - .1, c = cos(a), s = sen(a); VD();
    folha(m, 4, 8, (u, v) => { const w = (u - .5) * 2,
    L = .46 * Math.pow(sen(Math.min(1, v * .94 + .06) * Math.PI), .7) * (1 - ((v * 8) % 1) * .0) * (1 + (Math.round(v * 8) % 2) * .16 * abs(w));
    const r = .55 + v * 1.95, x = w * L; return [c * r - s * x, .62 + sen(v * 2.4) * .42 - v * .5 + abs(w) * .10, s * r + c * x]; },
    { cor: (u, v) => abs(u - .5) < .06 ? G2 : mixc(G0, G1, .35 + v * .5 + abs(sen(v * 25)) * .15) }); }
  // corpo: corpete de pétalas, pele de porcelana rosada
  m.usa('quadril'); let i0 = m.P.length / 3; m.cor(PL, { mat: 'pele' });
    liso(m, [[0, 1.75, 0, .40, .34], [0, 2.15, 0, .44, .36], [0, 2.45, 0, .34, .27], [0, 2.75, -.01, .275, .215], [0, 3.10, -.03, .36, .28],
    [0, 3.42, -.02, .44, .30], [0, 3.68, .0, .40, .22], [0, 3.86, .02, .16, .15], [0, 4.10, .02, .115, .12]],
    { n: 3, seg: 18, cor: (t, s, p) => p[1] < 2.95 ? mixc(R0, R1, .5 - s * .3) : mixc(0xc89ab8, PL, .75 - s * .2) });
    veste(m, i0, p => p[1] > 3.9 ? 'pescoco' : p[1] > 3.12 ? 'peito' : p[1] > 2.68 ? 'tronco' : 'quadril');
  m.usa('peito'); for (const l of [1, -1]) { m.cor(PL, { mat: 'pele', contorno: .5 });
    ovo(m, .185 * l, 3.36, -.20, .185, .175, .17, { seg: 12, cor: n => mixc(0xc89ab8, PL, .75 + n[1] * .3) });
    } for (const [y, r, n, L, b] of [[3.02, .33, 9, .42, 'peito'], [2.80, .29, 9, .36, 'tronco'], [2.55, .31, 9, .36, 'tronco'],
    [2.30, .38, 10, .42, 'quadril']]) for (let i = 0; i < n; i++) { const a = i / n * PI2 + y * 3, c = cos(a), s = sen(a); m.usa(b);
    RO({ contorno: .5 }); folha(m, 3, 4, (u, v) => { const w = (u - .5) * 2, x = w * .15 * Math.pow(sen(Math.min(1, v * .8 + .2) * Math.PI), .6),
    rr = r * (b === 'peito' ? 1 + v * .28 : 1.02 + v * .05) + .02 + v * v * .05;
    return [c * rr - s * x, y + (v - .15) * L * (b === 'quadril' ? .8 : 1), s * rr * .82 - .02 + c * x]; }, { cor: (u, v) => pt(u, v * .95) }); }
  m.cor(OU, { mat: 'metal' }); m.usa('peito'); for (let i = 0; i < 9; i++) { const a = i / 9 * PI2 + .3;
    m.mecha([cos(a) * .15, 3.88, .02 + sen(a) * .14], [cos(a) * .24, 3.92, .02 + sen(a) * .23], [cos(a) * .33, 4.04, .03 + sen(a) * .30], .045, .02,
    { n: 3, seg: 5, cima: [0, 1, 0] }); } voltas(m, .165, .028, 3.88, { z: .02, seg: 14 }); m.cor(0xff5a8a, { mat: 'energia', contorno: 0 });
    ovo(m, 0, 3.80, -.16, .045, .06, .035, { seg: 7 });
  // braços que viram roseira e garras
  m.dupla((l, s) => { m.cor(PL, { mat: 'pele' }); membro(m, ['braco' + s, 'ante' + s],
    [[.40, 3.70, .0, .125], [.72, 2.98, .0, .085], [.82, 2.34, -.04, .072]],
    { seg: 10, bar: [1, 1.1], cor: (t, k) => mixc(mixc(0xc89ab8, PL, .8 + k * .2), t > .55 ? G1 : G2, smooth(.32, .62, t)) }); m.usa('braco' + s);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; RO({ contorno: .6 });
    folha(m, 3, 4, (u, v) => { const w = (u - .5) * 2, x = w * .12 * sen(Math.min(1, v * .8 + .2) * Math.PI), r = .06 + v * .24;
    return [.44 + cos(a) * r - sen(a) * x, 3.76 + sen(v * 2.4) * .13, sen(a) * r + cos(a) * x]; }, { cor: (u, v) => pt(u, v) });
    } espinho([.46, 3.80, .0], [.6, .9, .1], .40, .06, OU); espinho([.52, 3.70, .06], [.95, .4, .2], .34, .05, OU); m.usa('ante' + s);
    for (const [y, dx, dz] of [[2.86, .8, .5], [2.70, .9, -.2], [2.54, .7, .7], [2.42, 1, .1]]) espinho([.78 + (2.8 - y) * .1, y, .0], [dx, .3, dz],
    .22, .04); m.usa('mao' + s).cor(G0, { mat: 'pele' }); ovo(m, .825, 2.20, -.05, .075, .12, .11,
    { seg: 8, cor: n => mixc(G0, G1, .5 + n[1] * .5) }); for (let i = 0; i < 4; i++) { const z = -.13 + i * .055; m.cor(mixc(G0, R1, .35));
    m.mecha([.83, 2.12, z], [.92, 1.92, z - .06], [.80, 1.56 + abs(i - 1.5) * .05, z - .18], .042, .036, { n: 5, seg: 6 });
    } m.mecha([.79, 2.20, -.14], [.74, 2.06, -.28], [.70, 1.86, -.30], .04, .034, { n: 4, seg: 6 }); });
  // cabeça: rosto sereno, cabelo de pétalas, rosa e coroa de espinhos
  m.usa('cabeca'); rostoGente(m, [0, 4.42, -.02], .86, { pele: PL, olho: [0x8a0a4a, 0xff6ab0], borda: 0x4a0a2a, sobr: 0x8a1c44, boca: 0xb01c44,
    luz: 1, rubor: 0xc05070 }, { palp: [.42, .28], brava: .3 }); m.usa('cabeca');
    for (const l of [1, -1]) { m.cor(PL, { mat: 'pele' }); liso(m, [[.27 * l, 4.38, .03, .04, .06], [.42 * l, 4.44, .08, .022, .05],
    [.56 * l, 4.52, .16, .004]], { n: 2, seg: 6, cima: [0, 1, 0], cor: t => mixc(PL, G2, t) }); }
  RO(); ovo(m, 0, 4.52, .06, .335, .37, .36, { seg: 16, nv: 11, def: n => { if (n[2] < -.3 && n[1] < .55) n[2] = -.3; return n; },
    cor: n => pt(.5, .25 + n[1] * .4) }); for (const [x, dx, dy, r] of [[.05, .16, -.30, .10], [-.04, -.13, -.26, .10], [.16, .24, -.52, .10],
    [-.15, -.24, -.50, .10], [.25, .16, -.82, .10], [-.25, -.16, -.84, .10]]) { m.cor(mixc(R1, R2, abs(x) * 1.6 + .1), { mat: 'cabelo', slot: 1 });
    m.mecha([x, 4.80 - abs(x) * .5, -.20 + abs(x) * .35], [x + dx * .7, 4.76 + dy * .25, -.42 + abs(x) * .5],
    [x + dx, 4.76 + dy, -.36 + abs(x + dx) * .55], r, .05, { n: 6, seg: 6, cima: [0, 0, 1] }); }
  i0 = m.P.length / 3; for (let i = 0; i < 11; i++) { const x = (i - 5) * .075, L = 2.5 - abs(i - 5) * .14 + (i % 2) * .25;
    m.cor([1, 1, 1], { mat: 'cabelo', slot: 1 }); const S = [[x, 4.62 - abs(x) * .3, .20, .10, .07], [x * 1.9, 4.1, .48, .15, .08],
    [x * 2.6, 3.4, .62 + (i % 3) * .06, .17, .08], [x * 3.0 + sen(i) * .08, 4.62 - L * .82, .74 + (i % 2) * .10, .13, .06],
    [x * 3.4 + sen(i * 2) * .14, 4.62 - L, .95, .012]]; liso(m, S, { n: 2, seg: 7, bola: [1, 0],
    cor: (t, k) => pt(.5, clamp(.18 + t * .8 + k * .18, 0, 1)) }); } veste(m, i0, p => p[1] > 3.72 ? 'cab1' : p[1] > 2.9 ? 'cab2' : 'cab3');
  m.usa('cabeca'); for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) { const a = i / (6 - j) * PI2 + j * .5, ab = 1.15 - j * .38;
    RO({ contorno: .6 }); folha(m, 4, 4, (u, v) => { const w = (u - .5) * 2,
    x = w * (.17 - j * .03) * Math.pow(sen(Math.min(1, v * .85 + .15) * Math.PI), .6), r = .03 + v * (.30 - j * .07) * sen(ab);
    return [.0 + cos(a) * r - sen(a) * x, 4.90 + j * .02 + v * .24 * cos(ab * .8), .16 + sen(a) * r + cos(a) * x]; }, { cor: (u, v) => pt(u, v) });
    } m.cor(OU, { mat: 'metal' }); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .36, H = .42 - abs(i - 4) * .055;
    m.mecha([cos(a) * .32, 4.74, .02 + sen(a) * .32], [cos(a) * .40, 4.74 + H * .55, .02 + sen(a) * .40],
    [cos(a) * .37, 4.74 + H, .02 + sen(a) * .36], .042, .03, { n: 4, seg: 5 });
    } liso(m, Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i - 4) * .36;
    return [cos(a) * .325, 4.745 + (i % 2) * .02, .02 + sen(a) * .33, .030]; }), { n: 1, seg: 6 }); m.cor(0xff5a8a, { mat: 'energia', contorno: 0 });
    ovo(m, 0, 4.79, -.335, .04, .055, .03, { seg: 7 });
  // quatro vinhas que atacam, com botão de garras na ponta
  V_ANG.forEach((a, i) => { const P = V_PTS(a), R = [.23, .20, .165, .13, .09, .06]; i0 = m.P.length / 3; m.usa('v' + i + 'a'); VD();
    liso(m, P.map((p, j) => [...p, R[j]]), { n: 3, seg: 8, cor: (t, k) => mixc(mixc(G0, G1, .45 + k * .45), G2, t * .3) });
    for (let j = 0; j < 11; j++) { const t = (j + .6) / 12 * 5, k = Math.min(4, t | 0), q = t - k,
    p = [0, 1, 2].map(x => lerp(P[k][x], P[k + 1][x], q)), b = j * 2.4 + a, r = lerp(R[k], R[k + 1], q), d = X34.un([cos(b), .25, sen(b)]);
    espinho(v3.mais(p, d, r * .7), d, .26 - j * .012, .055 - j * .002);
    } corrente(m, i0, ['v' + i + 'a', 'v' + i + 'b', 'v' + i + 'c', 'v' + i + 'd']); m.usa('v' + i + 'd');
    const T = P[5], d = X34.un(v3.menos(P[5], P[4])), s = X34.un(X34.crz(d, [0, 1, 0])), u = X34.crz(s, d);
    for (let j = 0; j < 5; j++) { const b = j / 5 * PI2, o = v3.mais(v3.mais([0, 0, 0], s, cos(b)), u, sen(b));
    m.cor(j % 2 ? R1 : mixc(R1, R2, .5), { mat: 'pele', slot: 1, contorno: .7 });
    const p1 = v3.mais(v3.mais(T, o, .22), d, .16), p2 = v3.mais(v3.mais(T, o, .05), d, .55);
    m.mecha(v3.mais(T, o, .05), p1, p2, .11, .05, { n: 4, seg: 6, cima: o }); const i1 = m.P.length / 3 - 1;
    } m.cor(0xffe070, { mat: 'energia', contorno: 0 }); ovo(m, ...v3.mais(T, d, .10), .07, .07, .07, { seg: 6 }); });
  return acaba(m, 0, .24);
};
function animaRainha(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), f2 = faseDe(e) > 1, r = sen(t * 1.4 + a.s), z = 1 - smooth(0, 1, a.ac);
    a.fx += ((f2 ? 1 : 0) - a.fx) * (1 - Math.exp(-a.dt * 1.6)); const n = g.n, A = g.A, I = g.I, morto = smooth(0, .6, q);
  p.t('base', 0, sen(t * 1.1) * .02 - morto * .3, 0).r('base', a.w * -.06, 0, sen(e.andou * 2) * .04 * a.w);
    for (let i = 0; i < 6;
    i++) { const o = (n === 'petalas' ? .55 * I - .5 * A : n === 'esmaga' ? -.3 * A + .35 * I : .12 * A) + sen(t * 1.3 + i) * .04 - z * .85 + morto * .55,
    b = i / 6 * PI2 - Math.PI / 2 + Math.PI / 6; p.r('pet' + i, sen(b) * -o * -1 * -1, 0, 0); const j = p.i('pet' + i) * 3; p.R[j] = sen(b) * o;
    p.R[j + 2] = -cos(b) * o; }
  p.r('quadril', .04 + r * .02 + .10 * A - .16 * I - morto * .5, sen(t * .8) * .10 + a.giro * .05, sen(t * 1.1 + a.s) * .05).r('tronco',
    r * .02 + .10 * A - .18 * I - morto * .5, sen(t * .8 - .4) * .08, sen(t * 1.1 + a.s - .5) * -.06).r('peito',
    r * .025 + .08 * A - .10 * I - z * .3 - morto * .4, sen(t * .8 - .8) * .06, 0).s('peito', 1 + r * .01, 1, 1 + r * .02);
    p.r('cabeca', -.05 - .05 * A + .12 * I - z * .5 - morto * .5, sen(t * .6 + a.s) * .14 * (1 - a.at) + clamp(a.giro * .1, -.3, .3),
    sen(t * .9 + a.s) * .07); if (z > 0) p.t('quadril', 0, -1.35 * z, 0);
  for (const [S, l] of D_) { const o = sen(t * 1.2 + l * .8); let bx = .22 + o * .06, bz = .30, ax = .55 + o * .10, mx = .1, by = 0;
    if (n === 'lancas') { bx += (l > 0 ? 1.9 : .3) * A + (l > 0 ? 1.15 : -.2) * I; bz += .2 * A; ax += .5 * A - .5 * I;
    } else if (n === 'raizes' || n === 'jardim') { bx += -.1 * A + .7 * I; bz += 1.5 * A + .3 * I; ax += .4 * A - .4 * I;
    } else if (n === 'petalas') { bx += 1.4 * A + 1.1 * I; bz += .1 * A + .9 * I; ax += 1.2 * A - .5 * I; by = -l * .4 * A;
    } else { bx += 1.7 * A + .9 * I; bz += .35 * A; ax += .7 * A - .3 * I;
    } p.r('braco' + S, bx * (1 - z) - morto * .1, by, l * bz * (1 - z * .6)).r('ante' + S, ax + z * .6, 0, 0).r('mao' + S, mx + .3 * A - .5 * I, 0,
    0); p.s('olho' + S, 1, Math.max(.05, pisca(t * .8, a.s)) * (1 - z) * (1 - q), 1); }
  const c = mola(a, 'c', .10 * A - .25 * I + a.w * .1, 24, 3.4), cl = mola(a, 'cl', a.giro * .14, 24, 3.4);
    p.r('cab1', c + r * .03 + z * .75, cl, sen(t * 1.0) * .04).r('cab2', c + sen(t * 1.3 - .7) * .06 + z * .25, cl, sen(t * 1.0 - .6) * .06).r('cab3',
    c + sen(t * 1.3 - 1.4) * .09, cl, sen(t * 1.0 - 1.2) * .08);
  // vinhas: ondulam; as da frente chicoteiam (o yaw do primeiro osso as leva para o alvo)
  V_ANG.forEach((an, i) => { const fr = i < 2, l = i % 2 ? -1 : 1, on = sen(t * 1.5 + i * 1.9), on2 = sen(t * 1.5 + i * 1.9 - .9), cc = cos(an),
    ss = sen(an); let k = 0, y = 0; if (g.on) { if (n === 'chicote' && fr) { k = -.55 * A + 1.05 * I; y = l * (.5 * A - .55 * I);
    } else if (n === 'esmaga') k = -.65 * A + (fr ? 1.15 : .7) * I; else if (n === 'jardim' || n === 'raizes') k = -.3 * A + .25 * I;
    else k = -.25 * A; } k += -z * .9 + morto * .9; const w = (b, v) => { const j = p.i(b) * 3; p.R[j] = ss * v; p.R[j + 1] = y * .5;
    p.R[j + 2] = -cc * v; }; w('v' + i + 'a', k * .55 + on * .06); w('v' + i + 'b', k * .55 + on2 * .10);
    w('v' + i + 'c', k * .7 + on2 * .13 - I * (n === 'chicote' && fr ? .3 : 0));
    w('v' + i + 'd', k * .5 + sen(t * 1.5 + i * 1.9 - 1.8) * .2 - I * (n === 'chicote' && fr ? .5 : 0)); });
    if (a.dor) p.soma('peito', a.dor * .10, 0, a.dor * .06);
  e.pal = [0, mixc([1, 1, 1], [.50, .34, 1], a.fx)]; aviso(e, g, f2 ? [.9, .3, 1] : [1, .3, .4], t);
}
chefe('rainha_espinho', { nome: 'Rainha Espinho', rotulo: 'Flor do Pântano das Lanternas', w: 1.5, h: 5.6, step: 1.6, hp: 1700, dano: 28, vel: 1.3,
  def: 6, xp: 1200, elem: 'terra', fraco: { fogo: 1.5, gelo: 1.2 },
  saque: [['selo_sylva', 1, 1, 1], ['arco_sylva', .35, 1, 1], ['seda', 1, 4, 8], ['eter', 1, 2, 4], ['pocao_vida_g', 1, 1, 2]], comp: { lento: 1 },
  golpes: [{ nome: 'chicote', tipo: 'corpo', alc: 6.5, dano: 26, prep: .8, dur: .28, rec: .7, cd: 2, raio: 6, arco: 150 },
  { nome: 'lancas', tipo: 'projetil', alc: 28, dano: 18, prep: .85, dur: .35, rec: .6, cd: 3, vel: 22, raio: .3, n: 5, leque: .7, elem: 'terra' },
  { nome: 'raizes', tipo: 'chuva', alc: 24, dano: 24, prep: 1.1, dur: .9, rec: .8, cd: 6, raio: 1.6, n: 5, segue: 1, elem: 'terra' },
  { nome: 'esmaga', tipo: 'area', alc: 5, dano: 30, prep: 1.05, dur: .25, rec: 1, cd: 5, raio: 5.5, treme: .5 },
  { nome: 'petalas', tipo: 'sopro', alc: 12, dano: 24, prep: 1.2, dur: 1.4, rec: 1, cd: 9, raio: 10, fase: 2, elem: 'vento' },
  { nome: 'jardim', tipo: 'chuva', alc: 26, dano: 26, prep: 1.4, dur: 1.8, rec: 1.2, cd: 13, raio: 2, n: 12, fase: 2, elem: 'sombra',
  invoca: 'gosma' }], anima: animaRainha,
  extra(e, R, cam, G, p) { const g = golpe(e), a = e.az || { fx: 0 }, q = morre01(e), t = a.t || 0, c = mixc([1, .4, .6], [.75, .35, 1], a.fx);
    for (let i = 0; i < 9; i++) { const f = (t * .11 + i / 9) % 1, b = i * 2.4 + t * .25, rr = 1.6 + sen(i * 3) * .7 + f;
    clarao(R, [e.x - cam[0] + cos(b) * rr, e.y - cam[1] + .8 + f * 5, e.z - cam[2] + sen(b) * rr], .13 * sen(f * Math.PI) * (1 - q) + .001, c, 0, 1,
    'mz_halo'); } const n = g.n; estrela(e, R, g,
    n === 'chicote' || n === 'esmaga' ? p.ponto('v0d', V_PTS(V_ANG[0])[5]) : n === 'lancas' ? p.ponto('maoD', [.82, 1.7, -.2]) : p.ponto('cabeca',
    [0, 4.9, -.3]), 1.8, [1, .75, .85]); luzMovel(G, e, 4, 9, c.map(x => x * .7)); } });

// ================= SKALDRUN: dragão de gelo com asas de cristal =================
const LEQUE = [[1.0, -.10, 5.2, .55], [1.0, .28, 6.2, .75], [.88, .62, 6.6, .85], [.66, .88, 6.4, .9], [.42, 1.0, 5.9, .9], [.20, 1.06, 5.3, .85]];
  // lâminas do punho: x, z, comprimento
function ossosSkal() {
  const m = new Malha(); m.osso('corpo', 'raiz', 0, 2.95, .4).osso('peito', 'corpo', 0, 3.1, -.9).osso('pesc1', 'peito', 0, 3.6, -2.0).osso('pesc2',
    'pesc1', 0, 4.2, -2.9).osso('pesc3', 'pesc2', 0, 4.85, -3.55).osso('cabeca', 'pesc3', 0, 5.45, -4.0).osso('queixo', 'cabeca', 0, 5.25, -4.1);
  [[2.9, 1.9], [2.6, 3.2], [2.3, 4.6], [2.05, 6.0], [1.95, 7.3]].forEach(([y, z], i) => m.osso('c' + i, i ? 'c' + (i - 1) : 'corpo', 0, y, z));
  for (const [s, l] of D_) m.osso('olho' + s, 'cabeca', .42 * l, 5.79, -4.6).osso('fa' + s, 'peito', .82 * l, 2.85, -1.05).osso('fb' + s, 'fa' + s,
    1.0 * l, 1.65, -.62).osso('fc' + s, 'fb' + s, 1.0 * l, .42, -1.05).osso('ta' + s, 'corpo', .78 * l, 2.75, 1.0).osso('tb' + s, 'ta' + s, 1.0 * l,
    1.75, .45).osso('tc' + s, 'tb' + s, 1.0 * l, .62, 1.35).osso('a1' + s, 'peito', .75 * l, 4.0, -.8).osso('a2' + s, 'a1' + s, 2.7 * l, 5.5,
    -.5).osso('a3' + s, 'a2' + s, 4.9 * l, 6.2, -.7); return m;
}
// Lâmina facetada: base B, direção D, comprimento L, eixo da largura W, normal N
function lamina(m, B, D, L, W, N, w, e, cor) { const p = (t, a, b) => v3.mais(v3.mais(v3.mais(B, D, L * t), W, a), N, b),
  P = [p(0, 0, 0), p(.30, w, 0), p(.34, 0, e), p(.30, -w * .8, 0), p(.34, 0, -e), p(1, w * .1, 0), p(.12, w * .5, 0), p(.12, -w * .5, 0)],
  T = [0, 6, 2, 6, 1, 2, 0, 2, 7, 7, 2, 3, 1, 5, 2, 2, 5, 3, 0, 4, 6, 6, 4, 1, 0, 7, 4, 7, 3, 4, 1, 4, 5, 4, 3, 5],
  c = P.map((q, i) => rgb(cor([0, .3, .34, .3, .34, 1, .12, .12][i], i))); m.remendo(P, T, { duro: 1, cores: c }); }
const CR_COR = t => t < .5 ? mixc(0x2f6ae0, 0x6ae4ff, t * 2) : mixc(0x6ae4ff, 0xe8d8ff, (t - .5) * 2);
Reg.modelo.skaldrun = () => {
  const m = ossosSkal(), D0 = 0x1e2c6a, D1 = 0x4a7cd0, D2 = 0x9ad4f8, B0 = 0xa8c8ea, B1 = 0xf6fcff,
    pele = (t, s, p) => s < -.38 ? mixc(B0, B1, abs(((p[2] * .8 - p[1] * .8) * 1.7 + 50) % 1 - .5) < .38 ? 1 : 0) : mixc(mixc(D1, D0,
    smooth(-.1, .75, s)), D2, Math.max(0, .1 - abs(s + .28)) * 5); let i0 = m.P.length / 3;
  m.usa('corpo').cor(D1, { mat: 'pele' }); liso(m, [[0, 1.95, 8.5, .02], [0, 1.95, 7.3, .13], [0, 2.05, 6.0, .22], [0, 2.3, 4.6, .33],
    [0, 2.6, 3.2, .50, .48], [0, 2.9, 1.9, .78, .74], [0, 3.0, .6, .98, .98], [0, 3.1, -.6, 1.08, 1.18], [0, 3.30, -1.5, .92, 1.04],
    [0, 3.68, -2.15, .70, .78], [0, 4.2, -2.88, .57, .62], [0, 4.85, -3.5, .50, .53], [0, 5.42, -3.9, .50, .52]],
    { n: 3, seg: 18, cima: [0, 1, 0], bola: [0, 1], cor: pele });
    veste(m, i0, p => p[2] > 7.3 ? 'c4' : p[2] > 6 ? 'c3' : p[2] > 4.6 ? 'c2' : p[2] > 3.2 ? 'c1' : p[2] > 1.9 ? 'c0' : p[2] > -.5 ? 'corpo' : p[2] > -1.9 ? 'peito' : p[2] > -2.75 && p[1] < 4.6 ? 'pesc1' : p[1] < 4.85 ? 'pesc2' : 'pesc3');
    
  cabecaDragao(m, [0, 5.60, -4.25], 2.25, { dorso: D1, ventre: B1, chifre: 0xe8f4ff, olho: [0x0a5ab8, 0xbafcff], boca: 0x3a3a9a, esclera: 0xe8ffff,
    palp: [.16, .75] }, { chifres(m, l) { liso(m, [[.12 * l, .17, .12, .07], [.24 * l, .34, .34, .055], [.36 * l, .40, .66, .04],
    [.34 * l, .56, 1.02, .005]], { n: 3, seg: 7, cor: t => mixc(0x5a7ab8, 0xffffff, t) }); m.cor(0xe8f4ff);
    liso(m, [[.19 * l, .04, .16, .05], [.38 * l, .04, .34, .038], [.46 * l, .10, .62, .004]],
    { n: 2, seg: 6, cor: t => mixc(0x5a7ab8, 0xffffff, t) }); m.cor(0xe8f4ff);
    m.mecha([.17 * l, -.08, .12], [.30 * l, -.18, .26], [.32 * l, -.22, .48], .042, .03, { n: 4, seg: 6 }); } });
  // coleira de placas e ombros
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 3.6 + Math.PI / 2, c = cos(a), s = sen(a); m.usa('pesc1').cor(D2, { mat: 'metal' });
    m.mecha([c * .42, 3.95 + s * .42, -2.2 + s * .25], [c * .9, 4.0 + s * .85, -1.75 + s * .2], [c * 1.05, 3.95 + s * .95, -1.15], .20, .07,
    { n: 4, seg: 6, cima: [c, s, .3] }); }
  // escamas em telhado no dorso, nos ombros e nas coxas; veios de luz no pescoço que acendem antes do sopro
  const esc = (b, x, y, z, nx, ny, nz, L, w, c) => { const n = X34.un([nx, ny, nz]); m.usa(b).cor(c, { mat: 'metal', contorno: .55 });
    m.mecha(v3.mais([x, y, z], n, -.06), v3.mais(v3.mais([x, y, z], n, .10), [0, -.06, 1], L * .5),
    v3.mais(v3.mais([x, y, z], n, .06), [0, -.14, 1], L), w, .035, { n: 3, seg: 5, cima: n }); };
  for (const l of [1, -1]) { for (let j = 0; j < 9; j++) for (let i = 0; i < 3;
    i++) { const z = -1.5 + j * .46 + (i % 2) * .23, w = .42 + i * .34, R = z < -.3 ? 1.12 : z < 1 ? 1.03 : lerp(1.0, .72, (z - 1) / 1.7),
    yc = z < -.6 ? 3.18 : z < 1 ? 3.03 : 2.9, b = z < -.5 ? 'peito' : z > 1.9 ? 'c0' : 'corpo';
    esc(b, sen(w) * R * l, yc + cos(w) * R, z, sen(w) * l, cos(w), 0, .62, .23, mixc(D0, D1, i * .28 + h01(j, i, 1, 3) * .25)); } for (let j = 0;
    j < 6; j++) for (let i = 0; i < 2; i++) { const k = j / 5, y = lerp(5.1, 3.85, k), z = lerp(-3.45, -2.05, k), R = lerp(.50, .74, k),
    w = .55 + i * .5; esc(j < 2 ? 'pesc3' : j < 4 ? 'pesc2' : 'pesc1', sen(w) * R * l, y + cos(w) * R * .75, z + cos(w) * R * .5, sen(w) * l,
    cos(w) * .8, .4, .48, .17, mixc(D0, D1, i * .35 + .1)); }
    m.cor([1, 1, 1], { mat: 'energia', slot: 1, contorno: 0 }); for (let j = 0; j < 5;
      j++) { const k = j / 4, y = lerp(5.0, 3.55, k), z = lerp(-3.75, -2.35, k), R = lerp(.51, .74, k);
      m.usa(j < 1 ? 'pesc3' : j < 3 ? 'pesc2' : 'pesc1'); liso(m, [[sen(1.75) * R * 1.0 * l, y - .05, z - .10, .022, .05],
      [sen(2.1) * R * 1.03 * l, y - R * .34, z - R * .30, .030, .07], [sen(2.55) * R * 1.02 * l, y - R * .52, z - R * .56, .008]], { n: 2, seg: 5 });
      } }
  // patas
  const perna = (s, l, N, J, R, dz) => { m.cor(D1, { mat: 'pele' });
    membro(m, N, J.map((q, i) => [q[0], q[1], q[2], R[i][0], R[i][1]]),
    { seg: 11, bar: [1.04, 1.02], cor: (t, k, p) => mixc(mixc(D1, D0, .35 + k * .3), B0, t * .55) }); const f = J[J.length - 1], u = N[N.length - 1];
    m.usa(u); m.cor(D1, { mat: 'pele' }); ovo(m, f[0], .24, f[2] - .12, .34, .22, .42, { seg: 11, cor: n => mixc(D0, D1, .5 + n[1] * .5) });
    for (const x of [-.22, 0, .22]) { m.cor(D1, { mat: 'pele' }); ovo(m, f[0] + x, .17, f[2] - .50 + abs(x) * .4, .12, .15, .20, { seg: 7 });
    m.cor(0xeefaff, { mat: 'metal', contorno: .7 }); m.mecha([f[0] + x, .22, f[2] - .62 + abs(x) * .4],
    [f[0] + x * 1.1, .24, f[2] - .86 + abs(x) * .4], [f[0] + x * 1.1, .0, f[2] - .98 + abs(x) * .4], .08, .07, { n: 4, seg: 6 }); } };
  m.dupla((l, s) => { perna(s, l, ['fa' + s, 'fb' + s, 'fc' + s], [[.74, 2.95, -1.05, 0], [1.0, 1.65, -.62], [1.0, .42, -1.05], [1.0, .24, -1.10]],
    [[.46, .60], [.30, .32], [.22, .22], [.24, .24]]); perna(s, l, ['ta' + s, 'tb' + s, 'tc' + s],
    [[.66, 2.85, .95], [1.0, 1.75, .45], [1.0, .62, 1.35], [1.0, .24, 1.15]], [[.56, .78], [.36, .44], [.20, .22], [.24, .24]]);
    for (const [b, y, z, n] of [['fb', 1.65, -.40, 1], ['tb', 1.75, .15, -1]]) { m.usa(b + s).cor(0xbfeaff, { mat: 'metal' });
    m.mecha([1.1, y, z], [1.28, y + .15, z + .25 * n], [1.32, y + .5, z + .55 * n], .13, .06, { n: 4, seg: 5 }); }
    // braço da asa
    m.cor(D1, { mat: 'pele' }); i0 = m.P.length / 3; m.usa('a1' + s);
      liso(m, [[.62, 3.9, -.8, .36], [1.7, 4.85, -.75, .27], [2.7, 5.5, -.5, .22], [3.8, 6.0, -.75, .17], [4.9, 6.2, -.7, .16]],
      { n: 2, seg: 9, cor: (t, k) => mixc(D0, D1, .5 + k * .5) }); veste(m, i0, p => p[0] > 2.7 ? 'a2' + s : 'a1' + s);
      m.usa('a3' + s).cor(D1, { mat: 'pele' }); ovo(m, 4.9, 6.2, -.7, .22, .22, .24, { seg: 9 }); m.cor(0xeefaff, { mat: 'metal' });
      m.mecha([4.95, 6.3, -.8], [5.15, 6.75, -1.05], [5.0, 7.0, -1.5], .13, .11, { n: 4, seg: 6 }); });
  m.usa('c4'); return acaba(m, 0, .26);
};
Reg.modelo.skaldrun_cristal = () => {
  const m = ossosSkal(), CR = o => m.cor([1, 1, 1], { mat: 'metal', ...o }), N = [0, 1, 0];
  m.dupla((l, s) => { CR(); m.usa('a3' + s); LEQUE.forEach(([x, z, L, w], i) => { const D = X34.un([x, .14 - i * .03, z]);
    lamina(m, [4.9, 6.2 - i * .03, -.66], D, L, X34.un(X34.crz(D, N)), N, w, .16, CR_COR); }); m.usa('a2' + s);
    for (const [k, L, x] of [[.86, 5.0, .12], [.62, 4.7, .07], [.38, 4.4, .02], [.12, 4.2, -.03]]) { const D = X34.un([x, -.06, 1]);
    lamina(m, [lerp(2.7, 4.9, k), lerp(5.5, 6.2, k) - .05, lerp(-.5, -.7, k) + .1], D, L, X34.un(X34.crz(D, N)), N, .72, .14, CR_COR);
    } m.usa('a1' + s); for (const [k, L] of [[.80, 3.9], [.50, 3.5], [.20, 3.0]]) { const D = X34.un([-.08, -.12, 1]);
    lamina(m, [lerp(.8, 2.7, k), lerp(4.0, 5.5, k) - .05, -.6], D, L, X34.un(X34.crz(D, N)), N, .62, .13, CR_COR);
    } for (const [b, x, y, z, h] of [['a1', 1.5, 4.95, -.95, .9], ['a1', 2.2, 5.45, -.8, .8], ['a2', 3.2, 5.95, -.8, .75],
    ['a2', 4.1, 6.25, -.9, .7]]) { m.usa(b + s); lamina(m, [x, y - .2, z + .1], X34.un([.25, .8, -.55]), h, X34.un([1, -.2, 0]), X34.un([0, .5, .8]),
    .2, .08, CR_COR); } });
  const gema = (b, x, y, z, h, r, tx, tz) => { m.usa(b); CR();
    m.em({ p: [x, y, z], r: [tx, 0, tz] }, () => { const i0 = m.P.length / 3;
    m.torno([[r * .65, 0], [r, h * .55], [.001, h]], 0, 0, 0, 6, { duro: 1 });
    pinta(m, i0, (p, n) => mixc(CR_COR(h01(x * 40 | 0, y * 40 | 0, z * 40 | 0, 1) * .6 + .2), [1, 1, 1], clamp(n[1] * .7 + n[0] * .3, 0, .8)), 1); });
    };
  for (const [b, y, z, h] of [['pesc3', 5.55, -3.35, .8], ['pesc3', 5.20, -3.10, .95], ['pesc2', 4.75, -2.70, 1.1], ['pesc1', 4.45, -2.15, 1.25],
    ['peito', 4.25, -1.45, 1.4], ['peito', 4.20, -.65, 1.25], ['corpo', 4.0, .10, 1.15], ['corpo', 3.85, .85, 1.0], ['corpo', 3.6, 1.6, .9],
    ['c0', 3.35, 2.4, .85], ['c1', 3.0, 3.4, .75], ['c1', 2.75, 4.2, .65], ['c2', 2.55, 5.0, .6], ['c3', 2.25, 6.2, .5]]) { gema(b, 0, y - .1, z, h,
    h * .17, .62, 0); if (h > .95) for (const l of [1, -1]) gema(b, .26 * l, y - .22, z + .12, h * .62, h * .12, .55, -.55 * l); }
  for (const [x, y, z, h, tx, tz] of [[0, 1.95, 7.9, 1.3, 1.35, 0], [.16, 1.98, 7.75, .95, 1.1, -.8], [-.16, 1.98, 7.75, .95, 1.1, .8],
    [0, 2.1, 7.7, .8, .55, 0], [0, 1.85, 7.7, .75, 2.1, 0]]) gema('c4', x, y, z, h, h * .16, tx, tz); return m;
};
function animaSkal(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), n = g.n, A = g.A, I = g.I, f2 = faseDe(e) > 1, z = 1 - smooth(0, 1, a.ac),
    r = sen(t * 1.2 + a.s); a.fx += ((f2 ? 1 : 0) - a.fx) * (1 - Math.exp(-a.dt * 1.5));
    const voa = e.est === 'voa' || e.voando || n === 'rasante' && e.voa || n === 'nevasca' ? 1 : 0, v = mola(a, 'v', voa * (1 - q), 9, 6),
    an = Math.max(a.w * (1 - v), 0), f = e.andou * 1.1, ras = n === 'rasante' ? I : 0;
  const bt = 3.4 + A * 1.5, s = sen(t * bt + a.s), s2 = sen(t * bt + a.s - .8), s3 = sen(t * bt + a.s - 1.5);
    p.t('corpo', 0, (-s * .35 + .6) * v + r * .03 - z * 1.75 - smooth(0, .4, q) * 2.0 + (n === 'garra' ? .5 * A : 0), 0).r('corpo',
    (v * (1 - a.w * .8) * .24) - ras * .35 + (n === 'garra' ? .30 * A - .15 * I : 0) + (n === 'prisao' ? .55 * A - .1 * I : 0),
    n === 'cauda' ? .5 * A - (g.k > g.a ? g.D * PI2 * .5 * I + .0 : 0) : 0, clamp(-a.giro * .08, -.25, .25) * v);
    p.r('peito', r * .015 + (n === 'prisao' ? .2 * A : 0), a.giro * .04, 0).s('peito', 1 + r * .012, 1 + r * .012, 1);
  const pc = v * .3 * (1 - a.w), so = n === 'sopro' ? 1 : 0,
    px = so ? .34 * A - .30 * I : n === 'garra' || n === 'prisao' ? .1 * A - .12 * I : n === 'nevasca' ? .3 * Math.max(A, I) : .1 * A,
    sw = so && g.k > g.a ? sen(g.D * Math.PI * 2) * .35 * I : 0, dz = z * .55;
    for (let i = 1; i < 4;
    i++) p.r('pesc' + i, px - pc * .4 - ras * .12 - dz * (i < 2 ? 1.5 : .5) + sen(t * 1.1 + a.s - i * .6) * .035 - an * sen(f * 2) * .02,
    sw * .7 + a.giro * .06 + sen(t * .5 + a.s) * .05 * (1 - a.at) + z * .55, 0);
    p.r('cabeca', -px * 1.6 - .16 + pc * .5 + ras * .2 + r * .03 + dz * .8,
    sw + clamp(a.giro * .06, -.3, .3) + sen(t * .5 + a.s - .5) * .10 * (1 - a.at) + z * .3, 0).r('queixo',
    -(.05 + (so ? .22 * A + .62 * I : n === 'prisao' || n === 'nevasca' ? .5 * Math.max(A * .6,
    I) : .1 * A + .3 * I) + a.dor * .3 + (r * .5 + .5) * .04));
  const c = mola(a, 'c', an * .02 + (n === 'cauda' ? .12 * A : 0), 20, 4),
    cl = mola(a, 'cl', a.giro * .12 + (n === 'cauda' ? -.55 * A + .6 * I : 0), 40, 6);
    for (let i = 0; i < 5; i++) p.r('c' + i, c + sen(t * 1.0 + a.s - i * .6) * .04 + v * (i < 2 ? -.12 : .05) + (i > 2 ? .05 : -.02),
    cl * (.6 + i * .15) + sen(t * .8 + a.s - i * .6) * .08 - z * .42, 0);
  for (const [S, l] of D_) { const ab = Math.max(v, n === 'nevasca' || n === 'prisao' ? Math.max(A, I) : 0, n === 'rugido' ? I : 0, .0), fe = 1 - ab;
    p.r('a1' + S, -.05 * s * v + .85 * fe, l * (-1.15 * fe - ras * .35 + .1 * s * v),
    l * (.12 * fe + (.10 + s * .50) * v * (1 - ras * .7) + .12 * r * fe + (n === 'nevasca' || n === 'prisao' ? .35 * A - .15 * I : 0) - z * .55));
    p.r('a2' + S, 0, l * (1.75 * fe - ras * .3), l * (-.12 * fe + s2 * .38 * v * (1 - ras) - z * .2));
    p.r('a3' + S, 0, l * (-2.05 * fe - ras * .25), l * (-.42 * fe + s3 * .34 * v * (1 - ras)));
    const d = l > 0 ? 0 : Math.PI, k1 = sen(f + d), c1 = Math.max(0, cos(f + d)), k2 = sen(f + d + Math.PI * .75),
      c2 = Math.max(0, cos(f + d + Math.PI * .75)), gar = n === 'garra' && l > 0 ? 1 : 0;
      p.r('fa' + S, k1 * .45 * an - v * .55 + gar * (1.25 * A + .55 * I) + (n === 'prisao' ? .8 * A : 0) + z * .9, 0,
      l * (.04 + gar * .3 * A)).r('fb' + S, c1 * .7 * an + v * 1.0 + gar * (.7 * A - .3 * I) * -1 + (n === 'prisao' ? -.6 * A : 0) - z * 1.75, 0,
      0).r('fc' + S, -c1 * .5 * an - v * .5 + gar * .4 * A + z * .8, 0, 0);
      p.r('ta' + S, k2 * .42 * an - v * .75 + z * .75, 0, l * .03).r('tb' + S, -c2 * .55 * an + v * .85 - z * 1.25, 0, 0).r('tc' + S,
      c2 * .5 * an - v * .5 + z * .55, 0, 0); p.s('olho' + S, 1, pisca(t * .7, a.s) * (1 - smooth(.2, .8, z)) * (1 - smooth(.3, .5, q)), 1); }
  if (a.dor) p.soma('pesc1', a.dor * .08, a.dor * .10, 0); e.pal = [0,
    mixc([.35, .80, 1], [.75, .55, 1], a.fx).map(x => x * (.45 + (so ? Math.max(A, I) * 1.4 : 0) + g.av * .5) * a.ac * (1 - q))];
    if (q) { const k = smooth(0, .45, q); p.r('raiz', 0, 0, .35 * k); for (let i = 1; i < 4; i++) p.soma('pesc' + i, -.35 * k, .12 * k, 0);
    for (const [S, l] of D_) { p.soma('fa' + S, .7 * k, 0, l * .5 * k); p.soma('fb' + S, -1.0 * k, 0, 0); p.soma('ta' + S, .7 * k, 0, l * .5 * k);
    p.soma('tb' + S, -.9 * k, 0, 0); p.soma('a1' + S, 0, 0, l * -.5 * k); } } aviso(e, g, [.5, .8, 1], t);
}
chefe('skaldrun', { nome: 'Skaldrun', rotulo: 'O Inverno que Voa', w: 2.0, h: 5.2, step: 2.1, hp: 2400, dano: 34, vel: 4.2, def: 11, xp: 1700,
  elem: 'gelo', fraco: { fogo: 1.5, raio: 1.2 }, longe: 260, largFoto: 2.6, altFoto: 1.2,
  saque: [['selo_nivea', 1, 1, 1], ['lanca_boreal', .4, 1, 1], ['escama_dragao', 1, 2, 4], ['pele_boreal', 1, 2, 5], ['pocao_vida_g', 1, 1, 3]],
  comp: { alterna: 'voo', altura: 9, tempoVoo: 9, tempoChao: 16 }, golpes: [{ nome: 'sopro', tipo: 'sopro', alc: 15, dano: 30, prep: 1.1, dur: 1.5,
  rec: .9, cd: 5, raio: 14, abre: .6, elem: 'gelo', efeito: 'congela' },
  { nome: 'garra', tipo: 'corpo', alc: 6, dano: 30, prep: .75, dur: .22, rec: .7, cd: 2, raio: 5, arco: 140 },
  { nome: 'cauda', tipo: 'corpo', alc: 8, dano: 28, prep: .85, dur: .5, rec: .9, cd: 5, raio: 8, arco: 360 },
  { nome: 'rasante', tipo: 'investida', alc: 34, min: 9, dano: 34, prep: 1, dur: 1.2, rec: 1, cd: 9, vel: 22, voo: 1 },
  { nome: 'prisao', tipo: 'area', alc: 9, dano: 32, prep: 1.4, dur: .3, rec: 1.2, cd: 10, raio: 9, fase: 2, elem: 'gelo', efeito: 'congela',
  treme: 1 }, { nome: 'nevasca', tipo: 'chuva', alc: 34, dano: 26, prep: 1.4, dur: 3, rec: 1, cd: 15, raio: 1.8, n: 18, fase: 2, elem: 'gelo',
  voo: 1 }], anima: animaSkal,
  extra(e, R, cam, G, p, L) { const g = golpe(e), a = e.az || { fx: 0, ac: 1 }, q = morre01(e);
    veu(R, { malha: 'skaldrun_cristal', mats: p.mats, modo: 'cristal', luz: L, alfa: e.alfa * (1 - q),
    cor: [.35 + a.fx * .4, .55 - a.fx * .1, 1, .10 + g.av * .5 + a.fx * .16], flash: e.flash > 0 ? [1, 1, 1, e.flash * .6] : null });
    const b = p.ponto('cabeca', [0, 5.35, -5.9]); if (g.n === 'sopro') clarao(R, b, 1.6 * Math.max(g.A, g.I), [.45, .8, 1], (a.t || 0) * 2, .8,
    'mz_halo'); estrela(e, R, g, g.n === 'garra' ? p.ponto('fcD', [1, .3, -1.7]) : g.n === 'cauda' ? p.ponto('c4', [0, 1.95, 8.8]) : b, 2.6,
    [.8, .95, 1]); luzMovel(G, e, 4, 12, [.25, .5, .9]); } });

// ================= TITÃ DE LATÃO: locomotiva de guerra da Fundição Abandonada =================
const J_TIT = { q: 2.9, t: 3.4, p: 4.0, n: 6.1, c: 6.25, nz: -.35, hz: -.45, ox: 2.05, oy: 5.55, coy: 3.95, my: 2.45, cox: 2.45, mx: 2.55, cx: .92,
  jo: 1.62, to: .5 };
function ossosTita() { const m = ossosGente(new Malha(), J_TIT);
  m.osso('mandib', 'cabeca', 0, 6.35, -.7).osso('forn', 'peito', 0, 5.0, -1.45).osso('canos', 'peito', 0, 5.8, 1.2).osso('martelo', 'maoD', 2.55, 2.3,
  0).osso('cano', 'maoE', -2.55, 2.45, 0).osso('tambor', 'maoE', -2.55, 2.6, 0).osso('pont', 'peito', .98, 5.85, -1.2);
  for (const [s, l] of D_) m.osso('eng' + s, 'peito', 2.0 * l, 5.75, .0).osso('roda' + s, 'quadril', 1.62 * l, 2.75, 0); return m; }
Reg.modelo.tita_latao = () => {
  const m = ossosTita(), L1 = 0x7a4a22, L2 = 0xd29438, L3 = 0xffe08e, C0 = 0x5a2430, C1 = 0xb0583a, F0 = 0x2a2c48, F1 = 0x6a7090, F2 = 0xb4bcd4,
    LAT = o => m.cor(L2, { mat: 'metal', ...o }), COB = o => m.cor(C1, { mat: 'metal', ...o }), FER = o => m.cor(F1, { mat: 'metal', ...o }),
    lat = (t, s, p, c) => mixc(mixc(L1, L2, .5 + s * .35), L3, Math.max(0, (c || 0) * .35 + s * .25)), fer = (t, s) => mixc(F0, F2, .4 + s * .4),
    cob = (t, s) => mixc(C0, 0xe08a58, .45 + s * .4), reb = (x, y, z, r = .06) => { m.cor(L3, { mat: 'metal', contorno: .5 });
    ovo(m, x, y, z, r, r, r, { seg: 5, nv: 4 }); }, LUZ = o => m.cor([1, 1, 1], { mat: 'chapado', slot: 1, emis: .5, contorno: 0, ...o });
  // caldeira do peito
  m.usa('peito'); LAT(); const PF = [[.70, 3.95], [1.30, 4.02], [1.62, 4.35], [1.78, 4.85], [1.80, 5.35], [1.62, 5.80], [1.18, 6.10], [.55, 6.22],
    [.02, 6.24]]; volta(m, 26, 8, (u, v) => { const a = -u * PI2, [r, y] = PF[Math.round(v * 8)]; return [cos(a) * r, y, sen(a) * r * .84]; },
    { cor: (u, v) => mixc(mixc(L1, L2, v * 1.3), L3, Math.max(0, cos((u - .62) * PI2)) * .5) });
    for (const y of [4.38, 5.52]) { COB(); voltas(m, y < 5 ? 1.64 : 1.74, .10, y,
    { fz: .845, seg: 26, cor: (u, v) => mixc(C0, 0xe08a58, .5 + .5 * cos((v - .2) * PI2)) });
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI2 + .17, r = y < 5 ? 1.75 : 1.85; if (sen(a) < -.86) continue;
    reb(cos(a) * r, y, sen(a) * r * .85, .055); } }
  // boca da fornalha: aro, grade solar e brasa
  m.em({ p: [0, 0, -.16] }, () => {
  m.usa('forn'); m.em({ p: [0, 5.0, -1.36], r: [Math.PI / 2, 0, 0] },
    () => { FER(); m.cone(0, -.09, 0, .92, .98, .36, 22); COB();
    voltas(m, .88, .11, -.10, { seg: 24, cor: (u, v) => mixc(C0, 0xe08a58, .5 + .5 * cos((v - .2) * PI2)) }); }); LUZ();
    disco(m, [0, 5.0, -1.475], [0, 0, -1], [0, 1, 0], .80, .80, { seg: 24,
    cor: (x, y) => { const r = Math.hypot(x, y); return mixc([1, 1, 1], [.38, .30, .34], r * 1.05); } }); FER({ contorno: .8 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI2 + PI2 / 16;
    liso(m, [[cos(a) * .30, 5 + sen(a) * .30, -1.50, .05], [cos(a) * .82, 5 + sen(a) * .82, -1.50, .062]], { n: 1, seg: 6, cor: fer }); } COB();
    m.em({ p: [0, 5.0, -1.50], r: [Math.PI / 2, 0, 0] }, () => voltas(m, .30, .055, 0, { seg: 14 }));
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2; reb(cos(a) * .96, 5 + sen(a) * .96, -1.42, .05); }
  });
  // manômetros e placas
  m.usa('peito'); LAT(); m.em({ p: [.98, 5.85, -1.02], r: [Math.PI / 2 - .3, 0, 0] }, () => m.cone(0, 0, 0, .27, .27, .14, 16));
    m.cor(0xfff6e0, { mat: 'chapado', contorno: 0 }); disco(m, [.98, 5.90, -1.19], [0, .3, -1], [0, 1, 0], .22, .22,
    { aneis: 1, cor: () => [.62, .60, .52] }); m.usa('pont').cor(0xe02a3a, { mat: 'chapado', contorno: 0 });
    m.em({ p: [.98, 5.90, -1.21], r: [.3, 0, 0] }, () => m.caixa(0, .08, 0, .035, .2, .02)); m.usa('peito');
    for (const l of [1, -1]) { COB(); liso(m, [[1.15 * l, 4.2, -.95, .12], [1.55 * l, 4.5, -.95, .12], [1.62 * l, 5.2, -.85, .12],
    [1.35 * l, 5.75, -.75, .12]], { n: 3, seg: 8, cor: cob }); }
  // ventre de fole e bacia com rodas motrizes
  m.usa('tronco'); for (let i = 0; i < 5; i++) { m.cor(0x4a2438);
    voltas(m, .86, .15, 3.28 + i * .17, { fz: .85, seg: 18, cor: (u, v) => mixc(0x2a1430, 0x8a4450, .5 + .5 * cos((v - .2) * PI2)) });
    } m.usa('quadril'); LAT(); volta(m, 20, 6, (u, v) => { const a = -u * PI2, r = [.4, .95, 1.25, 1.28, 1.12, .95, .6][Math.round(v * 6)],
    y = [2.28, 2.35, 2.55, 2.85, 3.1, 3.2, 3.22][Math.round(v * 6)]; return [cos(a) * r, y, sen(a) * r * .8]; },
    { cor: (u, v) => mixc(L1, L2, v * 1.3) }); FER(); m.extruda([[-.5, 0], [-.42, -.55], [0, -.95], [.42, -.55], [.5, 0]], .22, 0, 2.75, -1.02,
    { chanfro: .05 }); LUZ(); m.extruda([[-.12, -.2], [0, -.5], [.12, -.2], [0, -.1]], .26, 0, 2.75, -1.02);
  for (const [s, l] of D_) { m.usa('roda' + s); m.em({ p: [1.62 * l, 2.75, 0], r: [0, 0, Math.PI / 2] },
    () => { FER(); voltas(m, .80, .12, 0, { seg: 22, cor: (u, v) => mixc(F0, F2, .5 + .5 * cos((v - .2) * PI2)) }); COB();
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI2; liso(m, [[0, 0, 0, .10], [cos(a) * .78, 0, sen(a) * .78, .06]], { n: 1, seg: 5, cor: cob });
    } LAT(); ovo(m, 0, 0, 0, .24, .22, .24, { seg: 10, cor: n => mixc(L1, L3, .5 + n[1] * .5) }); }); }
  // cabeça: frente de locomotiva, viseira, limpa-trilhos e chaminé-coroa
  m.usa('cabeca'); LAT(); liso(m, [[0, 6.60, .15, .55, .50], [0, 6.62, -.55, .58, .54], [0, 6.62, -.95, .52, .48]],
    { n: 2, seg: 16, cima: [0, 1, 0], bola: [.4, .25], cor: lat }); COB();
    m.em({ p: [0, 6.62, -.9], r: [Math.PI / 2, 0, 0] }, () => voltas(m, .53, .07, 0,
    { seg: 18, cor: (u, v) => mixc(C0, 0xe08a58, .5 + .5 * cos((v - .2) * PI2)) })); m.cor(0x140e1e, { mat: 'chapado', contorno: 0 });
    disco(m, [0, 6.68, -1.10], [0, 0, -1], [0, 1, 0], .47, .17, { R: 1.4, f: a => [cos(a), Math.min(sen(a), .55 + abs(cos(a)) * .5)] }); LUZ();
    for (const l of [1, -1]) disco(m, [.22 * l, 6.67, -1.13], [.1 * l, 0, -1], [0, 1, 0], .15, .07,
    { R: 1.4, f: a => [cos(a), Math.min(sen(a), .15 - cos(a) * l * .9)] }); FER();
    liso(m, [[-.5, 6.86, -1.02, .06], [0, 6.92, -1.14, .075], [.5, 6.86, -1.02, .06]], { n: 2, seg: 7, cor: fer }); COB();
    liso(m, [[0, 6.98, -.35, .22], [0, 7.35, -.35, .20], [0, 7.55, -.35, .32], [0, 7.72, -.35, .36]], { n: 2, seg: 14, bola: [0, 0], cor: cob });
    LAT(); voltas(m, .355, .05, 7.72, { z: -.35, seg: 14 }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI2;
    m.mecha([cos(a) * .33, 7.72, -.35 + sen(a) * .33], [cos(a) * .42, 7.92, -.35 + sen(a) * .42], [cos(a) * .40, 8.12, -.35 + sen(a) * .40], .09, .04,
    { n: 3, seg: 5, cima: [cos(a), 0, sen(a)] }); } for (const l of [1, -1]) { FER();
    m.em({ p: [.62 * l, 6.75, -.55], r: [Math.PI / 2, 0, 0] }, () => m.cone(0, -.15, 0, .16, .19, .34, 12)); LUZ();
    disco(m, [.62 * l, 6.75, -.745], [0, 0, -1], [0, 1, 0], .15, .15, { seg: 12, cor: (x, y) => mixc([1, 1, 1], [.6, .6, .7], Math.hypot(x, y)) });
    } m.usa('mandib'); FER(); for (let i = 0; i < 7; i++) { const x = (i - 3) * .135;
    liso(m, [[x * .9, 6.42, -.95 + abs(x) * .25, .052], [x * 1.05, 6.18, -1.22 + abs(x) * .55, .05], [x * 1.2, 5.98, -1.16 + abs(x) * .55, .03]],
    { n: 2, seg: 6, cor: fer }); } COB(); liso(m, [[-.42, 6.42, -.82, .06], [0, 6.42, -.98, .07], [.42, 6.42, -.82, .06]],
    { n: 2, seg: 6, cor: cob });
  // chaminés nas costas
  m.usa('canos'); for (const [x, H, r, z] of [[-.95, 2.3, .26, 1.45], [-.36, 3.0, .30, 1.62], [.36, 2.65, .28, 1.62], [.95, 1.9, .24, 1.45]]) { COB();
    liso(m, [[x, 4.6, 1.15, r], [x, 5.1, z, r], [x, 5.4 + H * .5, z, r], [x, 5.35 + H, z, r]], { n: 2, seg: 11, bola: [0, 0], cor: cob }); LAT();
    voltas(m, r * 1.08, .065, 5.35 + H, { x, z, seg: 12 }); voltas(m, r * 1.05, .05, 5.95, { x, z, seg: 12 });
    m.cor(0x120c1c, { mat: 'chapado', contorno: 0 }); m.tampa(x, 5.38 + H, z, r * .92, 10, 1); }
  // ombros: engrenagem gigante e calota rebitada
  for (const [s, l] of D_) { m.usa('eng' + s); m.em({ p: [1.98 * l, 5.75, 0], r: [0, Math.PI / 2, 0] },
    () => { COB(); m.extruda(rodaDentada(14, 1.12, .16), .26, 0, 0, 0, { chanfro: .03 });
    for (const q of [1, -1]) { m.cor(C0, { contorno: 0 }); disco(m, [0, 0, .135 * q], [0, 0, q], [0, 1, 0], .72, .72, { seg: 18, aneis: 1 }); } });
    m.usa('braco' + s); LAT(); m.em({ p: [2.32 * l, 5.75, 0], r: [0, 0, -.35 * l] },
    () => ovo(m, 0, 0, 0, .92, .66, .95, { seg: 16, nv: 9, def: n => { if (n[1] < -.1) n[1] = -.1; return n; },
    cor: n => n[1] < .06 ? C1 : mixc(L1, L3, .35 + n[1] * .55) }));
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI2; reb((2.32 + cos(a) * .86) * l, 5.80 - cos(a) * .30, sen(a) * .90, .055);
    } m.cor(L3, { mat: 'metal' }); m.mecha([2.55 * l, 6.25, 0], [2.95 * l, 6.55, 0], [3.05 * l, 7.05, 0], .17, .14, { n: 4, seg: 7 }); }
  // braços de pistão
  m.dupla((l, s) => { m.usa('braco' + s); FER(); liso(m, [[2.15, 5.5, 0, .34], [2.42, 4.0, 0, .30]], { n: 1, seg: 12, cor: fer }); COB();
    for (const z of [.36, -.36]) liso(m, [[2.24, 5.2, z, .10], [2.42, 4.2, z, .10]], { n: 1, seg: 7, cor: cob }); m.usa('ante' + s); FER();
    ovo(m, 2.45, 3.95, 0, .44, .42, .44, { seg: 12, cor: n => fer(0, n[1]) }); });
  m.usa('anteD'); LAT(); liso(m, [[2.48, 3.70, 0, .46], [2.52, 3.35, 0, .66], [2.55, 2.85, 0, .66], [2.55, 2.62, 0, .52]],
    { n: 2, seg: 14, bola: [.2, .2], cor: lat }); COB(); voltas(m, .66, .07, 3.35, { x: 2.52, seg: 16 });
    voltas(m, .66, .07, 2.88, { x: 2.55, seg: 16 }); m.usa('maoD'); FER();
    liso(m, [[2.55, 2.7, 0, .30], [2.55, 2.1, 0, .30]], { n: 1, seg: 10, cor: fer }); m.usa('martelo');
    m.em({ p: [2.55, 1.70, 0], r: [Math.PI / 2, 0, 0] }, () => { FER();
    m.torno([[.52, -1.30], [.80, -1.22], [.80, -.86], [.62, -.74], [.62, .74], [.80, .86], [.80, 1.22], [.52, 1.30]], 0, 0, 0, 14);
    m.tampa(0, -1.30, 0, .52, 14, -1); m.tampa(0, 1.30, 0, .52, 14, 1); LAT(); for (const y of [-.62, 0, .62]) voltas(m, .63, .09, y, { seg: 16 });
    LUZ(); for (const s of [1, -1]) disco(m, [0, 1.31 * s, 0], [0, s, 0], [0, 0, 1], .34, .34, { seg: 8, aneis: 1 });
    for (const y of [-1.04, 1.04]) for (let i = 0; i < 8; i++) { const a = i / 8 * PI2; reb(cos(a) * .80, y, sen(a) * .80, .07); } });
  m.usa('anteE'); LAT(); liso(m, [[-2.48, 3.70, 0, .46], [-2.52, 3.40, 0, .60], [-2.55, 3.0, 0, .60]], { n: 2, seg: 14, bola: [.2, .2], cor: lat });
    m.usa('tambor'); COB(); m.torno([[.40, -.30], [.68, -.24], [.68, .24], [.40, .30]], -2.55, 2.6, 0, 14);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; m.cor(0x140e1e, { mat: 'chapado', contorno: 0 }); LAT();
    liso(m, [[-2.55 + cos(a) * .55, 2.88, sen(a) * .55, .13], [-2.55 + cos(a) * .55, 2.32, sen(a) * .55, .13]], { n: 1, seg: 8, cor: lat });
    } m.usa('cano'); FER(); liso(m, [[-2.55, 2.4, 0, .40], [-2.55, 1.6, 0, .34], [-2.55, .95, 0, .36], [-2.55, .70, 0, .50], [-2.55, .52, 0, .50]],
    { n: 2, seg: 14, bola: [0, 0], cor: fer }); LAT(); voltas(m, .50, .07, .52, { x: -2.55, seg: 14 });
    voltas(m, .37, .06, 1.6, { x: -2.55, seg: 14 }); LUZ(); disco(m, [-2.55, .55, 0], [0, -1, 0], [0, 0, 1], .42, .42,
    { seg: 14, cor: (x, y) => mixc([1, 1, 1], [.3, .28, .36], Math.hypot(x, y)) });
  m.dupla((l, s) => { m.usa('coxa' + s); FER(); liso(m, [[.92, 2.7, 0, .42], [.95, 1.75, 0, .36]], { n: 1, seg: 12, cor: fer }); LAT();
    liso(m, [[.93, 2.45, -.02, .56], [.95, 1.95, -.02, .50]], { n: 1, seg: 14, bola: [.25, .25], cor: lat }); m.usa('canela' + s); COB();
    ovo(m, .95, 1.62, -.06, .46, .42, .48, { seg: 12, cor: n => cob(0, n[1]) }); LAT();
    liso(m, [[.95, 1.35, 0, .44], [.97, 1.0, .02, .70], [.98, .62, .02, .80]], { n: 2, seg: 15, bola: [.2, .1], cor: lat }); COB();
    voltas(m, .79, .08, .66, { x: .98, z: .02, seg: 16 }); for (const z of [.5, -.5]) { FER();
    liso(m, [[1.42, 1.7, z * .6, .09], [1.62, .9, z, .09]], { n: 1, seg: 6, cor: fer }); } m.usa('pe' + s); FER();
    liso(m, [[.98, .30, .72, .60, .30], [.98, .34, .0, .84, .36], [.98, .28, -.85, .78, .28]],
    { n: 2, seg: 13, cima: [0, 1, 0], bola: [.3, .3], cor: fer }); LAT();
    liso(m, [[.98, .30, -.72, .80, .31], [.98, .22, -1.12, .62, .22]], { n: 1, seg: 13, cima: [0, 1, 0], bola: [.2, .5], cor: lat });
    for (const x of [-.5, 0, .5]) reb(.98 + x, .56 - abs(x) * .15, -.62, .06); });
  return acaba(m, 0, .26);
};
Reg.modelo.tita_fumo = () => { const m = ossosTita(); m.usa('canos'); m.cor(0xe8e4f0, { emis: .06 });
  for (const [x, y, z, r, H] of [[-.95, 7.6, 1.45, .75, 2.4], [-.36, 8.3, 1.62, .95, 3.0], [.36, 8.0, 1.62, .85, 2.7],
  [.95, 7.2, 1.45, .70, 2.2]]) lingua(m, [x, y, z], [x * 1.2, y + H * .5, z + .6], [x * 1.6, y + H, z + 1.9], r,
  { perfil: t => .32 + t * .95, n: 7, seg: 10 }); m.usa('cabeca');
  lingua(m, [0, 7.8, -.35], [0, 8.4, 0], [0, 9.0, .8], .5, { perfil: t => .4 + t * .9, n: 6, seg: 8 }); return m; };
Reg.modelo.tita_fogo = () => { const m = ossosTita(); m.cor([1, 1, 1], { slot: 1, emis: .2 }); m.usa('canos');
  for (const [x, y, z] of [[-.95, 7.6, 1.45], [-.36, 8.3, 1.62], [.36, 8.0, 1.62], [.95, 7.2, 1.45]]) lingua(m, [x, y, z], [x, y + .7, z + .15],
  [x, y + 1.6, z + .5], .30, { n: 6, seg: 8 }); m.usa('forn'); for (const [x, y] of [[-.35, 5.1], [0, 5.35], [.35, 5.1]]) lingua(m, [x, y - .2, -1.5],
  [x, y + .3, -1.85], [x, y + 1.0, -1.8], .28, { n: 6, seg: 8 }); return m; };
function animaTita(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), n = g.n, A = g.A, I = g.I, f2 = faseDe(e) > 1, z = 1 - smooth(0, 1, a.ac);
    a.fx += ((f2 ? 1 : 0) - a.fx) * (1 - Math.exp(-a.dt * 1.2)); const mo = sen(t * (7 + a.fx * 6)) * a.ac * (1 - q);
    andaGente(p, e, a, t, { passo: 1.15, amp: .42, curva: .08, peso: .24, abre: .10, balanco: 2.4, tam: 1, vr: 1, braco: .55, cot: .20,
    joelho: .10 }); p.t('peito', 0, mo * .015, 0);
  a.gr = (a.gr || 0) + a.dt * a.ac * (1 - q) * (.8 + a.w * 1.6 + A * 7 + a.fx * 1.5); p.r('engD', a.gr, 0, 0).r('engE', -a.gr, 0, 0);
    p.r('rodaD', -e.andou * 1.2, 0, 0).r('rodaE', -e.andou * 1.2, 0, 0);
    p.r('tambor', 0, n === 'canhao' ? g.D * PI2 / 2 + A * 1.2 : 0, 0).r('pont', 0, 0, -1.3 + a.fx * 1.2 + A * 1.4 + mo * .1);
    p.s('forn', 1 + mo * .008 + g.av * .05).r('canos', mo * .006, 0, 0); p.r('mandib', -(.02 + abs(mo) * .02 + (I + A * .4) * .35), 0, 0);
  if (g.on) { if (n === 'martelada' || n === 'estaca') { gesto(p, 'talho', A, I); p.t('martelo', 0, .35 * A - .55 * I, 0);
    if (n === 'estaca' && g.k > g.a) { const b = abs(sen(g.D * Math.PI * 4)); p.t('martelo', 0, -.9 * b * I, 0); } } else if (n === 'gancho') gesto(p,
    'gira', A, I); else if (n === 'canhao') { const f = Math.max(A, I); p.soma('tronco', .06 * A - .04 * I, -.35 * f, 0);
    p.soma('cabeca', 0, .3 * f, 0); p.r('bracoE', 1.35 * f, .35 * f, -.12).r('anteE', .15, 0, 0);
    const tr = g.k > g.a && g.k < g.b ? Math.pow(1 - (g.D * (g.g.n || 1)) % 1, 3) : 0; p.t('cano', 0, .55 * tr, 0); p.soma('bracoE', .12 * tr, 0, 0);
    p.soma('tronco', .06 * tr, 0, 0); } else if (n === 'vapor') { p.soma('tronco', -.15 * A + .1 * I, 0, 0);
    for (const [S, l] of D_) p.soma('braco' + S, .3 * A - .2 * I, 0, l * (.1 * A + .75 * I)); p.t('quadril', 0, -.28 * A, 0);
    p.soma('coxaD', .3 * A, 0, 0); p.soma('coxaE', .3 * A, 0, 0); p.soma('canelaD', -.5 * A, 0, 0); p.soma('canelaE', -.5 * A, 0, 0);
    } else if (n === 'caldeira') { gesto(p, 'ruge', A, I, { k: .75 });
    p.soma('tronco', .15 * A - .05 * I, g.k > g.a ? sen(g.D * PI2) * .45 * I : 0, 0); } }
  if (z > 0) { p.soma('tronco', -.38 * z, 0, 0); p.soma('cabeca', -.45 * z, 0, 0); p.t('quadril', 0, -.35 * z, 0);
    for (const S of ['D', 'E']) { p.soma('coxa' + S, .45 * z, 0, 0); p.soma('canela' + S, -.75 * z, 0, 0); p.soma('pe' + S, .3 * z, 0, 0);
    p.soma('braco' + S, .35 * z, 0, 0); } } if (a.dor) p.soma('peito', a.dor * .04, a.dor * .05, 0);
  if (q) { const k = smooth(.12, .5, q), c = smooth(.5, .85, q); p.t('raiz', q < .4 ? sen(t * 55) * .07 : 0, 0, 0);
    p.t('quadril', 0, -1.5 * k - .3 * c, 0); p.soma('tronco', -.45 * k - .55 * c, .2 * k, .15 * k); p.soma('cabeca', -.6 * k, .3 * k, .2 * k);
    for (const [S, l] of D_) { p.soma('coxa' + S, .75 * k, 0, l * .1 * k); p.soma('canela' + S, -2.0 * k, 0, 0); p.soma('pe' + S, 1.0 * k, 0, 0);
    p.soma('braco' + S, .25 * k, 0, l * .15 * k); } p.t('bracoE', -.5 * c, -1.5 * c * c, 0); p.t('cabeca', .2 * c, -.9 * c * c, -.6 * c); }
  const lz = a.ac * (1 - smooth(.25, .6, q)), c = mixc([.38, .95, .88], [1, .52, .16], a.fx);
    e.pal = [0, c.map(x => x * (.16 + .84 * lz) * (1 + mo * .06))]; aviso(e, g, f2 ? [1, .4, .1] : [1, .7, .3], t);
}
chefe('tita_latao', { nome: 'Titã de Latão', rotulo: 'A Última Locomotiva de Brasaforja', w: 2.1, h: 8, step: 2.1, hp: 3000, dano: 36, vel: 2.3,
  def: 16, xp: 2100, elem: 'fogo', fraco: { raio: 1.5, agua: 1.35 },
  saque: [['selo_forja', 1, 1, 1], ['canhao_tita', .4, 1, 1], ['nucleo_vapor', 1, 1, 3], ['engrenagem_item', 1, 6, 12], ['pocao_vida_g', 1, 1, 3]],
  comp: { pesado: 1 }, golpes: [{ nome: 'martelada', tipo: 'area', alc: 6.5, dano: 38, prep: 1.05, dur: .25, rec: 1.1, cd: 2.6, raio: 4, avante: 4.2,
  treme: 1 }, { nome: 'gancho', tipo: 'corpo', alc: 7, dano: 32, prep: .95, dur: .35, rec: .9, cd: 4, raio: 6.5, arco: 210 },
  { nome: 'canhao', tipo: 'projetil', alc: 36, min: 8, dano: 22, prep: 1.1, dur: .9, rec: .8, cd: 5, vel: 26, raio: .7, n: 3, elem: 'fogo' },
  { nome: 'vapor', tipo: 'area', alc: 6, dano: 26, prep: 1.1, dur: .8, rec: .9, cd: 8, raio: 7.5, elem: 'fogo', efeito: 'empurra' },
  { nome: 'estaca', tipo: 'area', alc: 8, dano: 24, prep: 1.1, dur: 1.6, rec: 1.2, cd: 9, raio: 5, avante: 4, vezes: 4, fase: 2, treme: 1 },
  { nome: 'caldeira', tipo: 'sopro', alc: 22, dano: 36, prep: 1.7, dur: 2.0, rec: 1.5, cd: 13, raio: 1.6, varre: .9, fase: 2, elem: 'fogo',
  visual: 1 }], anima: animaTita,
  extra(e, R, cam, G, p, L) { const g = golpe(e), a = e.az || { ac: 1, fx: 0 }, q = morre01(e), c = e.pal[1], t = a.t || 0;
    veu(R, { malha: 'tita_fumo', mats: p.mats, modo: 'fumaca', luz: L, sem: e.ph, amp: .7, esc: 2.6, cor: [1, .6, .3, a.fx * .8], pal: null,
    alfa: e.alfa * a.ac * (.7 + g.av * .5) * (1 - smooth(.6, 1, q)) });
    if (a.fx > .05 || g.av > .1) veu(R, { malha: 'tita_fogo', mats: p.mats, modo: 'chama', sem: e.ph, amp: .2, esc: 1.5, pal: e.pal,
    cor: [1, .12, .03, .8], alfa: e.alfa * (a.fx * .8 + g.av * .4) * (1 - q) }); const f = p.ponto('forn', [0, 5, -1.85]);
    clarao(R, f, 1.9 + g.av * 1.4, c, 0, .45 * a.ac * (1 - q), 'mz_halo');
    if (g.n === 'caldeira') { const o = p.matriz('peito'), d = X34.un([-o[2], -o[6] - .20, -o[10]]);
      if (g.I > .02) { feixe(R, f, d, 23, 1.0 * g.I * (1 + .1 * sen(t * 50)), [1, .55, .18], .85); clarao(R, f, 4.2 * g.I, [1, .6, .2], t * 3, .9);
      } } const b = p.ponto('cano', [-2.55, .3, 0]); if (g.n === 'canhao' && g.k > g.a && g.k < g.b) { const x = (g.D * 3) % 1;
      if (x < .35) clarao(R, b, 2.6 * (1 - x * 2.4), [1, .75, .35], t * 9, 1);
      } estrela(e, R, g, g.n === 'canhao' ? b : g.n === 'vapor' ? f : p.ponto('martelo', [2.55, 1.6, -1.35]), 2.8, [1, .9, .65]);
      luzMovel(G, e, 5, 14, c.map(x => x * (.8 + g.av) * a.ac)); } });

// ================= DEVORADOR: verme das dunas =================
const S_DEV = [[-4.2, 1.6], [-2.2, 1.75], [-.2, 1.7], [1.7, 1.45], [3.4, 1.1], [4.9, .6], [6.1, -.1], [6.9, -1.0], [7.15, -2.1]], N_PT = 5;
  // [y, z] dos pivôs
function ossosDev() { const m = new Malha(); m.osso('monte', 'raiz', 0, 0, 1.4);
  S_DEV.forEach(([y, z], i) => m.osso('s' + i, i ? 's' + (i - 1) : 'raiz', 0, y, z));
  for (let i = 0; i < N_PT; i++) { const a = i / N_PT * PI2 + Math.PI / 2; m.osso('p' + i, 's8', cos(a) * 1.0, 7.10 + sen(a) * 1.0, -2.9);
  } m.osso('goela', 's8', 0, 7.1, -2.6).osso('elo1', 's4', 1.35, 3.9, 1.0).osso('elo2', 'elo1', 1.62, 3.2, 1.0).osso('elo3', 'elo2', 1.62, 2.45, 1.0);
  return m; }
Reg.modelo.devorador = () => {
  const m = ossosDev(), A0 = 0x4a2436, A1 = 0x9a5a2e, A2 = 0xdca04c, A3 = 0xffe2a4, B0 = 0x2c1c40, B1 = 0x6e4c70, OU = 0xf6bc40, TQ = 0x2ab8c0;
    let i0 = m.P.length / 3;
  // tronco em anéis: placas nas costas, ventre macio
  const S = []; for (let i = 0; i < S_DEV.length - 1; i++) for (const [k, r] of [[0, .90], [.18, 1.04], [.62, 1.08],
    [.86, 1.0]]) { const a = S_DEV[i], b = S_DEV[i + 1], R = [1.55, 1.5, 1.42, 1.34, 1.26, 1.18, 1.12, 1.12, 1.15][i] * (1 - k) + [1.55, 1.5, 1.42,
    1.34, 1.26, 1.18, 1.12, 1.12, 1.15][i + 1] * k; const cr2 = (j) => { const q = n => S_DEV[clamp(n, 0, 8)][j],
    [x, y, z, w] = [q(i - 1), q(i), q(i + 1), q(i + 2)], t = k;
    return .5 * (2 * y + (z - x) * t + (2 * x - 5 * y + 4 * z - w) * t * t + (3 * y - x - 3 * z + w) * t * t * t); };
    S.push([0, cr2(0), cr2(1), R * r, R * r]); } S.push([0, 7.15, -2.1, 1.12], [0, 7.12, -2.6, 1.22], [0, 7.10, -2.95, 1.08]);
  m.usa('s0').cor(A1, { mat: 'pele' }); liso(m, S, { n: 2, seg: 20, cima: [0, 0, 1], bola: [0, 0], abre: [0, 1],
    cor: (t, s, p, c) => { const f = ((t * (S.length - 1)) % 4) / 4, sulco = f < .07 || f > .93;
    return s > -.62 ? (sulco ? A0 : mixc(mixc(A1, A2, .35 + s * .5 + f * .35), A3, Math.max(0, f - .55) * .8)) : sulco ? B0 : mixc(B0, B1,
    .55 + f * .35 - (s + 1) * .3); } }); corrente(m, i0, S_DEV.map((_, i) => 's' + i));
  // cada anel tem uma gola de telhas de pedra viradas para trás e um par de foices que remam na areia
  for (let i = 1; i < 8; i++) { const a = S_DEV[i], b = S_DEV[i + 1], d = X34.un([0, b[0] - a[0], b[1] - a[1]]), nrm = [0, -d[2], d[1]],
    R = [1.5, 1.5, 1.42, 1.34, 1.26, 1.18, 1.12, 1.12][i], P0 = [0, lerp(a[0], b[0], .93), lerp(a[1], b[1], .93)]; m.usa('s' + i);
    for (let k = 0; k < 9; k++) { const w = (k / 8 - .5) * 4.5, o = X34.un([sen(w), nrm[1] * cos(w), nrm[2] * cos(w)]), Q = v3.mais(P0, o, R * .93);
    m.cor(mixc(A1, A3, .35 + .5 * h01(i, k, 2, 6) + (k % 2) * .15), { mat: 'metal', contorno: .8 });
    m.mecha(Q, v3.mais(v3.mais(Q, o, .30), d, -.36), v3.mais(v3.mais(Q, o, .26), d, -.98 - (k % 2) * .2), .37, .07, { n: 3, seg: 5, cima: o }); }
    for (const l of [1, -1]) { const w = 2.25 * l, o = X34.un([sen(w), nrm[1] * cos(w), nrm[2] * cos(w)]),
      Q = v3.mais([0, lerp(a[0], b[0], .5), lerp(a[1], b[1], .5)], o, R * .92), L = 1.25 - i * .05; m.cor(A0, { mat: 'metal' });
      liso(m, [[...Q, .17], [...v3.mais(v3.mais(Q, o, L * .55), d, .10), .13], [...v3.mais(v3.mais(Q, o, L * .75), d, .55), .075],
      [...v3.mais(v3.mais(Q, o, L * .55), d, 1.05), .008]], { n: 2, seg: 7, cor: t => mixc(A0, 0xffd8a0, t * t) }); } }
  // espinhos nas costas e placas laterais com runas
  for (let i = 1; i < 8; i++) for (const k of [.15, .62]) { const a = S_DEV[i], b = S_DEV[i + 1], y = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k),
    d = X34.un([0, b[0] - a[0], b[1] - a[1]]), n = [0, -d[2], d[1]], R = lerp(1.42, 1.1, i / 8); m.usa('s' + i);
    for (const w of [0]) { const o = X34.un([sen(w), n[1] * cos(w), n[2] * cos(w)]), P = [o[0] * R * .95, y + o[1] * R * .95, z + o[2] * R * .95],
    L = w ? .55 : .95; m.cor(w ? A1 : A0); m.mecha(P, v3.mais(v3.mais(P, o, L * .6), d, -L * .05), v3.mais(v3.mais(P, o, L * .85), d, -L * .75),
    w ? .20 : .27, w ? .12 : .16, { n: 4, seg: 6, cima: d }); } }
  m.cor([1, 1, 1], { mat: 'energia', slot: 1, contorno: 0 }); for (let i = 2; i < 8;
    i++) for (const l of [1, -1]) { const a = S_DEV[i], b = S_DEV[i + 1], y = lerp(a[0], b[0], .42), z = lerp(a[1], b[1], .42),
    d = X34.un([0, b[0] - a[0], b[1] - a[1]]), R = lerp(1.47, 1.17, i / 8); m.usa('s' + i);
    disco(m, [R * l * 1.03, y, z], [l, 0, 0], d, .15, .30, { R: 1.2, seg: 4, aneis: 1 });
    disco(m, v3.mais([R * l * .985, y, z], [0, -d[2], d[1]], .42), [l, -d[2] * .4, d[1] * .4], d, .07, .15, { R: 1.2, seg: 4, aneis: 1 }); }
  // argola de ouro de uma corrente rompida: alguém já tentou prendê-lo
  m.usa('s4'); m.em({ p: [0, 4.25, .82], r: [-.32, 0, 0] }, () => { m.cor(OU, { mat: 'metal' });
    for (const [y, r] of [[-.22, 1.42], [.22, 1.38]]) voltas(m, r, .10, y, { seg: 26 });
    volta(m, 26, 2, (u, v) => { const a = -u * PI2, r = 1.44; return [cos(a) * r, (v - .5) * .44, sen(a) * r]; },
    { cor: (u) => (u * 13) % 1 < .32 ? TQ : mixc(0xc8842a, 0xffe08a, .5 + .5 * cos(u * PI2 - 1)) }); });
    const elo = (y, giro) => m.em({ p: [1.62, y, 1.0], r: [0, giro, 0] },
    () => { m.cor(OU, { mat: 'metal' }); const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI2;
    P.push([cos(a) * .17, sen(a) * .27, 0, .06]); } liso(m, P, { n: 1, seg: 6, bola: [0, 0] }); }); m.usa('elo1'); elo(3.55, 0); elo(3.15, 1.57);
    m.usa('elo2'); elo(2.75, 0); m.usa('elo3'); elo(2.35, 1.57); elo(1.98, .3);
  // cabeça: gola, olhos em fileira e goela acesa
  m.usa('s8'); m.cor(A1, { mat: 'pele' }); m.em({ p: [0, 7.1, -2.75], r: [Math.PI / 2, 0, 0] },
    () => voltas(m, 1.10, .22, 0, { seg: 22, cor: (u, v) => mixc(A0, A2, .5 + .5 * cos((v - .2) * PI2)) }));
    for (const l of [1, -1]) for (const [y, z, r] of [[7.75, -2.05, .15], [7.55, -1.55, .11],
    [7.35, -1.15, .085]]) { const x = Math.sqrt(Math.max(.1, 1.17 ** 2 - (y - 7.1) ** 2)); m.cor(0x1c0c1c, { mat: 'chapado', contorno: 0 });
    disco(m, [x * l, y, z], [x * l, y - 7.1, -.35], [0, 0, 1], r * 1.4, r * 1.4, { R: r * 3, seg: 12 });
    m.cor([1, 1, 1], { mat: 'chapado', slot: 1, emis: .6, contorno: 0 });
    disco(m, v3.mais([x * l, y, z], X34.un([x * l, y - 7.1, -.35]), .03), [x * l, y - 7.1, -.35], [0, 0, 1], r, r,
    { R: r * 3, seg: 10, cor: (X, Y) => mixc([1, 1, 1], [.55, .5, .6], Math.hypot(X, Y)) }); }
  m.usa('goela'); m.cor(0xd83a5a, { mat: 'pele', contorno: 0 }); m.em({ p: [0, 7.1, -2.95], r: [-Math.PI / 2, 0, 0] },
    () => { volta(m, 20, 6, (u, v) => { const a = u * PI2, r = 1.0 * (1 - v * v * .85); return [cos(a) * r, -v * 1.5 + .05, sen(a) * r]; },
    { cor: (u, v) => mixc(mixc(0xe0503c, 0x8a1a48, v * 1.6), 0x24081e, Math.max(0, v - .5) * 1.6) });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) { const a = (i + j * .5) / 14 * PI2, r = .96 - j * .16;
    m.cor(0xfff4dc, { contorno: .4 }); m.mecha([cos(a) * r, -.05 - j * .30, sen(a) * r], [cos(a) * (r - .16), .02 - j * .30, sen(a) * (r - .16)],
    [cos(a) * (r - .30), -.12 - j * .30, sen(a) * (r - .30)], .07, .05, { n: 2, seg: 4 }); } });
    m.cor([1, 1, 1], { mat: 'energia', slot: 1, contorno: 0 }); ovo(m, 0, 7.1, -1.85, .42, .42, .30, { seg: 10 });
  // cinco pétalas de dentes
  for (let i = 0; i < N_PT; i++) { const a = i / N_PT * PI2 + Math.PI / 2, c = cos(a), s = sen(a), tx = -s, ty = c; m.usa('p' + i);
    const pt = (w, v, e) => { const L = 2.35, larg = .72 * Math.pow(Math.max(0, 1 - Math.pow(v, 2.4)), .5) * (1 + v * .25),
    rr = 1.05 + sen(v * 2.3) * .42 - v * v * .62 + e * (1 - w * w * .75) * (1 - v * .6), x = w * larg;
    return [c * rr + tx * x, 7.1 + s * rr + ty * x, -2.85 - v * L]; };
    const fc = (o, cor) => { const P = [], I = [], C = [], nu = 8, nv = 9;
    for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) { const w = k / nu * 2 - 1, v = j / nv; P.push(pt(w, v, o)); C.push(rgb(cor(w, v)));
    } for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) { const q = j * (nu + 1) + k;
    o > 0 ? I.push(q, q + nu + 2, q + 1, q, q + nu + 1, q + nu + 2) : I.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1);
    } m.remendo(P, I, { cores: C }); }; m.cor(A1, { mat: 'pele' });
    fc(.26, (w, v) => abs(w) < .12 || abs(w) > .86 ? A3 : abs(((v * 5 + abs(w) * 1.2) % 1) - .5) < .10 ? A0 : mixc(mixc(A1, A2,
    .5 + v * .3 - abs(w) * .4), A0, Math.max(0, v - .75) * 2)); m.cor(0xa8224a, { mat: 'pele', contorno: 0 });
    fc(-.02, (w, v) => abs(((v * 7) % 1) - .5) < .12 ? 0x4a0e34 : mixc(0xa8224a, 0xf0684c, v)); m.cor(A0); const T = pt(0, 1, .1);
    m.mecha([T[0] - c * .05, T[1] - s * .05, T[2] + .22], [T[0] + c * .10, T[1] + s * .10, T[2] - .16], [T[0] - c * .28, T[1] - s * .28, T[2] - .52],
    .17, .13, { n: 4, seg: 7 }); for (let j = 0; j < 7; j++) for (const w of [1, -1]) { const v = .10 + j * .125, P = pt(w * .94, v, .03),
    Q = pt(w * .55, v, -.42), H = .26 + sen(v * 3) * .12; m.cor(0xfff4dc, { contorno: .5 }); const d = X34.un(v3.menos(Q, P));
    m.mecha(P, v3.mais(v3.mais(P, d, H * .55), [0, 0, -1], .06), v3.mais(P, d, H), .075, .055, { n: 2, seg: 5 }); } for (let j = 0; j < 3;
    j++) { const v = .24 + j * .2, P = pt(0, v, -.02); m.cor(0xfff4dc, { contorno: .4 });
    m.mecha(P, v3.mais(P, [-c, -s, -.2], .14), v3.mais(P, [-c, -s, -.1], .27), .07, .06, { n: 2, seg: 5 }); } }
  // monte de areia onde ele fura o chão
  m.usa('monte').cor(0xe8c488); volta(m, 26, 7, (u, v) => { const a = -u * PI2, k = 1 + .10 * sen(a * 3 + 1) + .06 * sen(a * 7),
    r = lerp(3.6, 1.35, v) * k, y = -.05 + sen(Math.min(1, v * 1.15) * Math.PI * .62) * .85 * (1 + .18 * sen(a * 5));
    return [cos(a) * r, y, 1.5 + sen(a) * r]; }, { cor: (u, v) => mixc(0xd8a868, 0xfff0c4, v * .8 + .2 * sen(u * 30)) });
    ovo(m, 0, .05, 1.5, 1.75, 1.05, 1.75, { seg: 16, nv: 9, def: n => { if (n[1] < 0) n[1] = 0; const k = 1 + .08 * sen(Math.atan2(n[2], n[0]) * 5);
    n[0] *= k; n[2] *= k; return n; }, cor: n => mixc(0xd8a868, 0xfff0c4, .3 + n[1] * .6) });
    for (let i = 0; i < 8; i++) { const a = i * .83, r = 2.2 + (i % 3) * .4; m.cor(A2);
    rocha(m, cos(a) * r, .42, 1.5 + sen(a) * r, .26 + (i % 3) * .08, .20, .24, i, { seg: 6, nv: 4 }); } return acaba(m, 0, .24);
};
Reg.modelo.devorador_po = () => { const m = ossosDev(); m.usa('monte').cor(0xf4d49a, { emis: .05 });
  for (let i = 0; i < 11; i++) { const a = i / 11 * PI2, c = cos(a), s = sen(a);
  lingua(m, [c * 1.6, .1, 1.5 + s * 1.6], [c * 2.5, 1.1 + (i % 3) * .3, 1.5 + s * 2.5], [c * 3.7, 1.0 + (i % 2) * .9, 1.5 + s * 3.7], 1.0,
  { perfil: t => .5 + t * .8, n: 6, seg: 9 }); } return m; };
function animaDev(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), n = g.n, A = g.A, I = g.I, f2 = faseDe(e) > 1;
    a.fx += ((f2 ? 1 : 0) - a.fx) * (1 - Math.exp(-a.dt * 1.5)); if (a.sub === undefined) a.sub = e.est === 'dorme' ? 1 : 0;
    const fundo = n === 'engole' ? (g.k < g.a ? 1 : 0) : n === 'salto' ? (g.k < g.a * .8 ? .85 * smooth(0, .5,
    A) : 0) : e.est === 'dorme' || e.est === 'anda' || e.est === 'corre' || e.enterrado ? 1 : 0;
    a.sub += clamp(fundo - a.sub, -a.dt * (n === 'engole' || n === 'salto' ? 6 : 1.5), a.dt * 1.7);
    const sb = smooth(0, 1, a.sub), mov = Math.max(a.w, n === 'engole' && g.k < g.a ? 1 : 0);
  p.t('s0', 0, -9.6 * sb - (q ? smooth(.45, 1, q) * 4 : 0) + (n === 'engole' ? 1.6 * I : 0), 0);
    const ab = clamp(.44 + sen(t * 1.1 + a.s) * .10 + (n === 'bocada' ? 1.05 * A - .75 * I : n === 'engole' ? 1.2 * I * (1 - g.D * .8) : n === 'redemoinho' ? 1.1 * Math.max(A * .7,
    I) : n === 'cuspe' ? .35 * A + .85 * I : n === 'salto' ? .9 * I : .4 * A + .5 * I) + a.dor * .4 + (q ? .6 : 0), 0, 1.3);
  for (let i = 0; i < N_PT; i++) { const b = i / N_PT * PI2 + Math.PI / 2, v = ab + sen(t * 2.2 + i * 1.3) * .06, j = p.i('p' + i) * 3;
    p.R[j] = sen(b) * v; p.R[j + 1] = -cos(b) * v;
    }                                                                                                                             // abre cada pétala para fora do eixo da boca
  const tr = q ? Math.max(0, 1 - q * 1.6) * sen(t * 26) * .05 : 0, bo = n === 'bocada', cu = n === 'cuspe', re = n === 'redemoinho',
    en = n === 'engole', sa = n === 'salto' ? I : 0, cai = smooth(.15, .6, q);
    for (let i = 1; i < 9; i++) { const o = sen(t * 1.0 + a.s - i * .5), o2 = sen(t * .8 + a.s - i * .55), alto = i / 8,
    vx = o * .035 + (bo ? A * .085 - I * (i < 4 ? .10 : .26) : cu ? A * .10 - I * .10 : re ? -.07 * Math.max(A,
    I) : en ? (i > 3 ? .24 * I : .02) : 0) - sa * (.24 - .1 * (g.D < .5 ? 1 : 0)) - cai * .20 + a.dor * .02;
    p.r('s' + i, vx + tr, o2 * .05 + clamp(a.giro * .03, -.08, .08) + (re && g.on ? sen(t * 3 - i * .5) * .08 : 0),
    sen(t * .7 + a.s - i * .4) * .035 + cai * .06 * alto); }
  p.s('goela', 1 + I * .08); p.r('elo1', sen(t * 1.6) * .08 + I * .2 - A * .15, 0, sen(t * 1.3) * .12 + a.giro * .06).r('elo2',
    sen(t * 1.6 - .7) * .12, 0, sen(t * 1.3 - .7) * .16).r('elo3', sen(t * 1.6 - 1.4) * .16, 0, sen(t * 1.3 - 1.4) * .2);
    const mt = .75 + sb * (.22 + mov * .22) + (en && g.k < g.a ? A * .8 : 0);
    p.s('monte', mt + (en ? I * .4 : 0),
    (.75 + mov * .5 * sb + (en && g.k < g.a ? A * 1.0 : 0)) * (1 + (mov > .3 || en ? sen(t * 22) * .06 : 0)) * (1 - smooth(.8, 1, q)),
    mt * (1 + mov * sb * .45)); p.t('monte', 0, 0, -1.4 * sb);
  const c = mixc([1, .72, .28], [1, .25, .55], a.fx); e.pal = [0, c.map(x => x * (1 - q))]; aviso(e, g, [1, .55, .2], t);
}
chefe('devorador', { nome: 'Devorador', rotulo: 'O que Dorme sob as Dunas', w: 2.0, h: 8, step: 3.1, hp: 3400, dano: 38, vel: 5.5, def: 12, xp: 2400,
  elem: 'terra', fraco: { agua: 1.5, gelo: 1.35 }, saque: [['selo_miragem', 1, 1, 1], ['ouro_bruto', 1, 6, 12], ['escama_dragao', .5, 1, 2],
  ['anel_furia', .5, 1, 1], ['pocao_vida_g', 1, 1, 3]], comp: { enterra: 1, tempoFora: 9 },
  golpes: [{ nome: 'bocada', tipo: 'corpo', alc: 8.5, dano: 38, prep: 1.0, dur: .3, rec: 1.2, cd: 2.5, raio: 4, avante: 5, treme: .7 },
  { nome: 'engole', tipo: 'area', alc: 40, min: 7, dano: 42, prep: 1.6, dur: .5, rec: 1.0, cd: 7, raio: 4, noalvo: 1, enterra: 1, treme: 1,
  elem: 'terra' }, { nome: 'cuspe', tipo: 'projetil', alc: 32, min: 7, dano: 24, prep: 1.0, dur: .5, rec: .8, cd: 4, vel: 20, raio: .9, n: 3,
  leque: .5, parabola: 1, elem: 'terra' }, { nome: 'redemoinho', tipo: 'area', alc: 15, dano: 20, prep: 1.1, dur: 2.2, rec: 1.0, cd: 11, raio: 13,
  efeito: 'puxa', vezes: 4, elem: 'vento' }, { nome: 'salto', tipo: 'investida', alc: 30, min: 8, dano: 44, prep: 1.4, dur: 1.2, rec: 1.2, cd: 12,
  vel: 20, fase: 2, treme: 1 }, { nome: 'tempestade', tipo: 'chuva', alc: 32, dano: 28, prep: 1.3, dur: 2.6, rec: 1.0, cd: 14, raio: 1.9, n: 16,
  fase: 2, elem: 'terra' }], anima: animaDev,
  extra(e, R, cam, G, p, L) { const g = golpe(e), a = e.az || { sub: 0, w: 0, fx: 0 }, q = morre01(e),
    k = Math.max(a.w * a.sub, g.n === 'engole' ? Math.max(g.A, g.I) : 0, g.n === 'salto' ? Math.max(g.A, g.I) * .9 : 0,
    Math.abs(a.sub - .5) < .49 ? .7 : 0, q * .7); if (k > .03) veu(R,
    { malha: 'devorador_po', mats: p.mats, modo: 'fumaca', luz: L, sem: e.ph, amp: .6, esc: 2.4, cor: [1, .9, .6, .3], alfa: k * e.alfa });
    const b = p.ponto('goela', [0, 7.1, -3.6]); if (a.sub < .6) clarao(R, b, 1.5 + g.av * 1.8, e.pal[1], 0, (.35 + g.av * .5) * (1 - q), 'mz_halo');
    if (g.n !== 'engole') estrela(e, R, g, b, 2.8, [1, .9, .7]); } });

// ================= GENERAL CARMESIM: cavaleira alada do Abismo =================
const J_GEN = { q: .98, t: 1.08, p: 1.24, n: 1.50, c: 1.545, ox: .165, oy: 1.42, coy: 1.145, my: .89, cox: .205, mx: .22, cx: .085, jo: .53,
  to: .10 };
function ossosGen() {
  const m = ossosGente(new Malha(), J_GEN); m.osso('arma', 'maoD', .22, .83, 0).osso('rabo1', 'cabeca', 0, 1.80, .13).osso('rabo2', 'rabo1', 0, 1.56,
    .27).osso('rabo3', 'rabo2', 0, 1.22, .34).osso('saiaT', 'quadril', 0, 1.0, .10);
    for (const [s, l] of D_) m.osso('olho' + s, 'cabeca', .046 * l, 1.68, -.11).osso('saia' + s, 'quadril', .10 * l, 1.0, -.02).osso('w1' + s,
    'peito', .06 * l, 1.38, .12).osso('w2' + s, 'w1' + s, .55 * l, 1.80, .30).osso('w3' + s, 'peito', .06 * l, 1.22, .12); return m;
}
const PENAS = [[.30, 1.0, 1.55], [.62, .92, 1.62], [.90, .66, 1.55], [1.05, .32, 1.40], [1.08, -.02, 1.22], [1.0, -.34, 1.02]];
  // direção x, y e comprimento das penas da mão da asa
Reg.modelo.general_carmesim = () => {
  const m = ossosGen(), C0 = 0x4a0a1e, C1 = 0xb4162c, C2 = 0xf0483c, OU = 0xf6c04a, NG = 0x2a1a2e, PL = 0xffe2d2, CB = 0xfff0d8, CB2 = 0xe8a878,
    cz = (t, s, p, c) => mixc(mixc(C0, C1, .55 + s * .4), C2, Math.max(0, .15 - s * .5 + (c || 0) * .2)), CA = o => m.cor(C1, { mat: 'metal', ...o }),
    OR = o => m.cor(OU, { mat: 'metal', ...o }), PR = o => m.cor(NG, { ...o });
  // malha preta por baixo, couraça, cintura fina
  let i0 = m.P.length / 3; m.usa('quadril'); PR(); liso(m, [[0, .90, 0, .115, .10], [0, 1.0, 0, .135, .11], [0, 1.10, 0, .10, .08],
    [0, 1.24, -.005, .12, .09], [0, 1.40, 0, .13, .085], [0, 1.47, .0, .06, .055], [0, 1.58, .0, .045, .048]],
    { n: 2, seg: 14, cor: (t, s) => mixc(0x1a1020, 0x5a3a52, .4 - s * .3) });
    veste(m, i0, p => p[1] > 1.50 ? 'pescoco' : p[1] > 1.23 ? 'peito' : p[1] > 1.07 ? 'tronco' : 'quadril');
  m.usa('peito'); CA(); liso(m, [[0, 1.20, -.004, .115, .088], [0, 1.28, -.012, .142, .112], [0, 1.37, -.012, .158, .115], [0, 1.445, .0, .12, .085]],
    { n: 3, seg: 18, bola: [.1, .5],
    cor: (t, s, p, c) => t < .06 || (s < 0 && abs(p[0]) < .009) || (s < 0 && abs(abs(p[0]) - (1.475 - p[1]) * .75) < .009 && p[1] > 1.3) ? OU : cz(t,
    s, p, c) }); for (const l of [1, -1]) { CA(); ovo(m, .066 * l, 1.335, -.082, .068, .064, .058,
    { seg: 11, cor: n => cz(0, n[2] < 0 ? -n[1] * -1 * -.6 : 0) }); } m.cor(0xffb040, { mat: 'energia', contorno: 0 });
    disco(m, [0, 1.405, -.118], [0, .25, -1], [0, 1, 0], .018, .030, { seg: 4, aneis: 1 }); OR(); voltas(m, .066, .016, 1.475, { seg: 12 });
    m.usa('tronco'); CA(); for (let i = 0; i < 3; i++) voltas(m, .098 + i * .005, .018, 1.10 + i * .035,
    { fz: .82, seg: 14, cor: (u, v) => mixc(C0, C1, .5 + .5 * cos((v - .2) * PI2)) });
  // ombreiras em asas
  m.dupla((l, s) => { m.usa('braco' + s); [[.195, 1.455, .085, 0], [.215, 1.415, .078, 1],
    [.228, 1.375, .068, 2]].forEach(([x, y, r, k]) => { CA(); m.em({ p: [x, y, 0], r: [0, 0, -.5] },
    () => ovo(m, 0, 0, 0, r, r * .62, r * 1.05, { seg: 13, nv: 7, def: n => { if (n[1] < -.1) n[1] = -.1; return n; },
    cor: n => n[1] < .06 ? OU : cz(0, -n[1] * .6) })); }); for (const [L, y, w] of [[.36, 1.50, .052], [.30, 1.47, .045], [.23, 1.44, .038]]) { OR();
    liso(m, [[.20, y, .0, w * .5, .010], [.20 + L * .5, y + L * .22, .03, w, .012], [.20 + L, y + L * .78, .09, .004]],
    { n: 3, seg: 6, cima: [0, 0, 1], cor: t => mixc(C1, OU, .25 + t * .8) }); }
    PR(); membro(m, ['braco' + s, 'ante' + s], [[.165, 1.41, 0, .048], [.205, 1.145, .0, .036], [.22, .90, -.01, .028]], { seg: 8 });
      m.usa('ante' + s); CA(); liso(m, [[.206, 1.13, 0, .044], [.211, 1.05, 0, .056], [.218, .93, -.006, .042], [.22, .905, -.008, .052]],
      { n: 2, seg: 11, bola: [.2, 0], cor: (t, k, p, c) => t < .07 || t > .88 ? OU : cz(t, k, p, c) }); OR();
      m.mecha([.225, 1.14, .02], [.27, 1.19, .06], [.275, 1.29, .10], .024, .012, { n: 4, seg: 5 }); m.usa('mao' + s); PR({ mat: 'metal' });
      mao(m, .22, .895, -.008, .072, l, { n: 4 }); });
  // cabeça: rosto, franja, diadema alado e rabo de cavalo
  m.usa('cabeca'); rostoGente(m, [0, 1.70, -.005], .275, { pele: PL, olho: [0x7a0a14, 0xffa030], borda: 0x2a1020, sobr: 0xc08058, boca: 0xb03a44,
    luz: 1 }, { palp: [.36, .50], brava: 1.2, sorri: -.4 }); m.usa('cabeca'); m.cor(CB, { mat: 'cabelo' });
    ovo(m, 0, 1.735, .018, .108, .118, .118, { seg: 14, nv: 10, def: n => { if (n[2] < -.25 && n[1] < .5) n[2] = -.25; return n; },
    cor: n => mixc(CB2, CB, .5 + n[1] * .5) }); const mc = (a, b, c, r, k = 0) => { m.cor(mixc(CB2, CB, .75 + k), { mat: 'cabelo' });
    m.mecha(a, b, c, r, r * .45, { n: 5, seg: 5, cima: [0, 0, 1] }); };
    for (const l of [1, -1]) { mc([.02 * l, 1.83, -.075], [.075 * l, 1.80, -.135], [.10 * l, 1.69, -.105], .036);
    mc([.05 * l, 1.82, -.06], [.12 * l, 1.76, -.09], [.125 * l, 1.60, -.055], .034, .1);
    mc([.09 * l, 1.76, -.02], [.14 * l, 1.66, -.04], [.115 * l, 1.50, -.05], .028);
    } mc([0, 1.835, -.075], [-.03, 1.79, -.145], [-.02, 1.715, -.125], .030, .15);
    for (const l of [1, -1]) { m.cor(PL, { mat: 'pele' }); liso(m,
    [[.090 * l, 1.69, .005, .012, .02], [.13 * l, 1.71, .02, .007, .016], [.17 * l, 1.74, .045, .002]], { n: 1, seg: 5, cima: [0, 1, 0] }); }
  OR(); liso(m, Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i - 4) * .40;
    return [cos(a) * .115, 1.775 + abs(i - 4) * .004 - (i === 4 ? .012 : 0), .01 + sen(a) * .122, .009, .013]; }), { n: 2, seg: 6 });
    m.cor(0xff4a30, { mat: 'energia', contorno: 0 }); disco(m, [0, 1.775, -.127], [0, .2, -1], [0, 1, 0], .013, .022, { seg: 4, aneis: 1 });
    for (const l of [1, -1]) for (const [L, a, w] of [[.32, 1.15, .034], [.27, .85, .032], [.21, .52, .028]]) { OR();
    liso(m, [[.112 * l, 1.78, .01, w * .5, .006], [(.112 + cos(a) * L * .45 + .02) * l, 1.78 + sen(a) * L * .5, .05, w, .007],
    [(.112 + cos(a) * L * .75) * l, 1.78 + sen(a) * L, .12, .003]], { n: 3, seg: 5, cima: [0, 0, 1], cor: t => mixc(0xd8842a, 0xfff0b8, t) }); }
  i0 = m.P.length / 3; m.usa('rabo1'); OR(); voltas(m, .036, .014, 1.805, { z: .13, seg: 10 });
    for (let i = 0; i < 7; i++) { const x = (i - 3) * .020, k = (i % 3) * .05; m.cor(CB, { mat: 'cabelo' });
    liso(m, [[x * .5, 1.80, .11, .030, .02], [x * 1.6, 1.80, .21, .042, .026], [x * 2.6, 1.62, .275 + k * .3, .048, .026],
    [x * 3.4, 1.32, .32 + k * .5, .046, .024], [x * 3.8 + sen(i * 2) * .03, 1.02 - k, .345 + k, .032, .018],
    [x * 4.2 + sen(i * 2) * .06, .80 - k * 1.6, .42 + k, .003]],
    { n: 2, seg: 6, cor: (t, s) => mixc(mixc(CB2, CB, .65 + s * .35), 0xff7a3a, smooth(.72, 1, t)) });
    } veste(m, i0, p => p[1] > 1.57 || p[2] < .2 ? 'rabo1' : p[1] > 1.22 ? 'rabo2' : 'rabo3');
  // cinto, escarcelas e saia partida com forro de fogo
  m.usa('quadril'); OR(); voltas(m, .135, .018, 1.015, { fz: .82, seg: 16 }); ovo(m, 0, 1.01, -.118, .030, .034, .018, { seg: 8 });
    for (const [b, a, w] of [['saiaD', -.70, .50], ['saiaE', Math.PI + .70, .50]]) { m.usa(b);
    for (let k = 0; k < 3; k++) { CA(); folha(m, 5, 2, (u, v) => { const q = a + (u - .5) * (w + k * .10) * 1.9, r = .142 + k * .022 + v * .020,
    ponta = v > .9 ? (.5 - abs(u - .5)) * .05 : 0; return [cos(q) * r, 1.0 - k * .072 - v * .10 - ponta, sen(q) * r * .85]; },
    { cor: (u, v) => v > .7 || u < .05 || u > .95 ? OU : cz(0, .1 - u * .4) }); } }
  for (const [b, a, w, L] of [['saiaD', -.35, .9, .78], ['saiaE', Math.PI + .35, .9, .78], ['saiaT', Math.PI / 2, 1.5, .92]]) { m.usa(b).cor(C1);
    folha(m, 8, 7, (u, v) => { const q = a + (u - .5) * w * (1.1 + v * .15), r = .135 + v * .20 + v * v * .05 + cos(u * 15) * .012 * v;
    return [cos(q) * r, .985 - v * L + (v > .99 ? abs(sen(u * 11)) * .05 : 0), sen(q) * r * .9 + (b === 'saiaT' ? v * .10 : 0)]; },
    { cor: (u, v) => u < .05 || u > .95 ? OU : v > .90 ? OU : mixc(mixc(C1, C0, .3 + .5 * (.5 - .5 * cos(u * 15))), 0xff7a30,
    smooth(.55, .95, v) * .85) }); }
  // pernas: coxotes, joelheiras aladas, grevas de salto
  m.dupla((l, s) => { PR(); membro(m, ['coxa' + s, 'canela' + s], [[.08, .96, 0, .084], [.088, .53, -.012, .052], [.09, .12, .012, .036]],
    { seg: 9 }); m.usa('coxa' + s); CA(); liso(m, [[.085, .80, -.004, .080], [.088, .66, -.01, .068]],
    { n: 2, seg: 11, bola: [0, 0], cor: (t, k, p, c) => t < .12 ? OU : cz(t, k, p, c) }); m.usa('canela' + s); CA();
    ovo(m, .088, .535, -.035, .046, .054, .044, { seg: 8, cor: n => cz(0, -n[1] * .5) }); OR();
    m.mecha([.125, .54, -.01], [.17, .58, .03], [.17, .68, .07], .024, .010, { n: 4, seg: 5 });
    m.mecha([.088, .55, -.07], [.088, .60, -.105], [.088, .68, -.11], .022, .014, { n: 3, seg: 5 }); CA();
    liso(m, [[.089, .49, -.006, .058], [.090, .38, .010, .064, .068], [.090, .20, .010, .046], [.090, .12, .008, .046]],
    { n: 2, seg: 11, bola: [.2, .1], cor: (t, k, p, c) => t < .08 || t > .92 ? OU : cz(t, k, p, c) }); m.usa('pe' + s); CA();
    liso(m, [[.09, .085, .045, .040, .045], [.09, .070, -.03, .044, .038], [.09, .035, -.12, .038, .024], [.09, .02, -.19, .008, .010]],
    { n: 2, seg: 9, cor: cz }); OR(); m.mecha([.09, .07, .06], [.09, .05, .085], [.09, .0, .075], .018, .016, { n: 2, seg: 5 }); });
  // lança: guarda em flor de fogo e ponta espiralada
  m.usa('arma'); PR({ mat: 'metal' }); liso(m, [[.22, .83, .95, .014], [.22, .83, -.55, .017]], { n: 2, seg: 8 }); OR();
    m.mecha([.22, .83, .93], [.22, .83, 1.05], [.22, .83, 1.22], .030, .030, { n: 3, seg: 6 });
    for (const z of [.45, .16, -.16]) m.em({ p: [.22, .83, z], r: [Math.PI / 2, 0, 0] }, () => voltas(m, .018, .008, 0, { seg: 8 }));
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; m.mecha([.22 + cos(a) * .02, .83 + sen(a) * .02, -.44],
    [.22 + cos(a) * .13, .83 + sen(a) * .13, -.50], [.22 + cos(a) * .17, .83 + sen(a) * .17, -.70], .042, .012,
    { n: 4, seg: 5, cima: [cos(a), sen(a), 0] }); } m.em({ p: [.22, .83, -.55], r: [-Math.PI / 2, 0, 0] },
    () => { CA(); volta(m, 12, 12, (u, v) => { const a = -u * PI2, r = (.062 * (1 - v) + .003) * (1 + .16 * cos(a * 2 - v * 16));
    return [cos(a) * r, v * 1.05, sen(a) * r]; }, { cor: (u, v) => cos(-u * PI2 * 2 - v * 16) > .45 ? 0xffd27a : mixc(C0, C2, v) }); });
    return acaba(m, 0, .22);
};
// Penas de chama: raiz na mão da asa, chatas e curvas; o segundo par nasce na fase 2
Reg.modelo.general_asas = () => {
  const m = ossosGen(); m.dupla((l, s) => { const pena = (b, B, D, L, w, giro) => { m.usa(b + s).cor([1, 1, 1], { slot: 1, emis: .28 });
    const d = X34.un([D[0], D[1], D[2]]), q = v3.mais(B, d, L); lingua(m, B, v3.mais(v3.mais(B, d, L * .5), [0, 1, 0], giro), q, w,
    { n: 9, seg: 7, chato: .28, cima: [0, 0, 1], perfil: t => (.40 + 2.6 * t * (1 - t)) * Math.pow(1 - t, .62) * 1.12 }); };
    PENAS.forEach(([x, y, L], i) => pena('w2', [.55 - i * .01, 1.80 - i * .045, .30 + i * .01], [x, y, .22 + i * .03], L, .135, .10));
      for (const [k, L] of [[.85, 1.05], [.6, .92], [.35, .78], [.12, .62]]) pena('w1', [lerp(.08, .55, k), lerp(1.40, 1.80, k), lerp(.12, .30, k)],
      [.55 + k * .3, -.85, .35], L, .12, .04); for (let i = 0; i < 3;
      i++) pena('w1', [.08 + i * .13, 1.40 + i * .12, .14 + i * .04], [.75, .62, .25], .62, .085, .03);
    [[1.0, .10, 1.20], [1.0, -.25, 1.15], [.85, -.60, 1.0], [.55, -.95, .82]].forEach(([x, y, L], i) => pena('w3', [.08, 1.22 - i * .03, .12],
      [x, y, .25], L, .115, .06)); }); m.usa('arma').cor([1, 1, 1], { slot: 1, emis: .2 });
      for (const z of [-.75, -1.0, -1.25]) lingua(m, [.22, .84, z], [.23, .94, z + .08], [.22, 1.10, z + .25], .055, { n: 5, seg: 6 }); return m;
};
function animaGen(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), n = g.n, A = g.A, I = g.I, f2 = faseDe(e) > 1, r = sen(t * 1.7 + a.s),
    z = 1 - smooth(0, 1, a.ac); a.fx += ((f2 ? 1 : 0) - a.fx) * (1 - Math.exp(-a.dt * 1.6));
    const voa = mola(a, 'v', e.est === 'voa' || e.voando || n === 'mergulho' || n === 'chuva_penas' ? 1 : 0, 14, 7), mer = n === 'mergulho' ? I : 0;
  andaGente(p, e, a, t, { passo: 1.8, amp: .55 * (1 - voa), curva: .04, peso: .03, abre: .16, cot: .35, balanco: 2.2, tam: 1, vr: 1.7, perna: .05 });
    p.t('raiz', 0, voa * (.10 + sen(t * 2.2) * .04), 0);
    for (const [S, l] of D_) { p.soma('coxa' + S, voa * (l > 0 ? .35 : -.15) * (1 - mer) - mer * .2, 0, 0);
    p.soma('canela' + S, -voa * (l > 0 ? .75 : .25), 0, 0); p.soma('pe' + S, -voa * .55, 0, 0);
    } p.r('bracoD', .30, .05, .28).r('anteD', .55, 0, 0).r('arma', .20, 0, 0); p.soma('tronco', -voa * a.w * .35, 0, clamp(-a.giro * .05, -.2, .2));
  if (g.on) { p.r('bracoD', .1, 0, .12).r('arma', 0, 0, 0); if (n === 'estocada' || n === 'mergulho') { gesto(p, 'estoc', A, I);
    p.r('arma', .75 * A - 1.38 * I, 0, 0); if (n === 'mergulho') { p.soma('tronco', -.55 * I, 0, 0); p.t('raiz', 0, .5 * A, 0);
    } else p.t('raiz', 0, .1 * voa, -.25 * I); } else if (n === 'roda') { gesto(p, 'gira', A, I); p.r('arma', -1.2 * Math.max(A, I), 0, 0);
    p.soma('quadril', 0, g.k > g.a ? g.D * PI2 * I : 0, 0); } else if (n === 'lanca_fogo') { gesto(p, 'lanca', A, I);
    p.r('arma', -2.6 * A - 1.0 * I, 0, 0); } else if (n === 'chuva_penas') { gesto(p, 'conjura', A, I); p.r('arma', -1.2 * A, 0, 0);
    p.t('raiz', 0, .6 * Math.max(A, I), 0); } else if (n === 'julgamento') { gesto(p, 'esmaga', A, I); p.r('arma', 1.5 * A - 1.2 * I, 0, 0);
    p.t('raiz', 0, .55 * A - .05 * I, 0); } }
  const bt = 3 + voa * 3.2 + A * 2, s = sen(t * bt + a.s), s2 = sen(t * bt + a.s - .8),
    ab = Math.max(voa, g.on ? Math.max(A, I) * .8 : 0, n === 'julgamento' ? 1 : 0);
    for (const [S, l] of D_) { const fe = 1 - ab; p.r('w1' + S, 0, l * (-.75 * fe - mer * .7 + s * .06 * voa),
    l * (-.28 * fe + s * (.10 + voa * .38) * (1 - mer) + .22 * A));
    p.r('w2' + S, 0, l * (-.55 * fe - mer * .5), l * (-.42 * fe + s2 * (.08 + voa * .34) * (1 - mer) + .12 * A));
    const f = smooth(0, 1, a.fx) * (1 - z); p.r('w3' + S, 0, l * (-.4 * fe - mer * .8), l * (-.12 + s2 * (.08 + voa * .3))).s('w3' + S, .001 + f);
    p.s('olho' + S, 1, pisca(t, a.s) * (1 - z) * (1 - smooth(.3, .5, q)), 1); }
  const c = mola(a, 'c', a.w * .30 + a.c * .3 + I * .45 - A * .2 + mer * .5, 34, 4), cl = mola(a, 'cl', a.giro * .14, 30, 4);
    p.r('rabo1', c * .6 + r * .02, cl * .6, 0).r('rabo2', c * .5 + sen(t * 2.1) * .06, cl * .6, sen(t * 1.6) * .04).r('rabo3',
    c * .4 + sen(t * 2.1 - .9) * .10, cl * .6, sen(t * 1.6 - .8) * .06); const f = sen(e.andou * 1.8) * a.w;
    p.r('saiaT', c * .55 + voa * .2, 0, 0).r('saiaD', a.w * .12 + Math.max(0, f) * .3 + voa * .15, 0, .06 + voa * .10).r('saiaE',
    a.w * .12 + Math.max(0, -f) * .3 + voa * .15, 0, -.06 - voa * .10);
  if (z > 0) { p.t('quadril', 0, -.46 * z, 0); p.r('coxaD', 1.45 * z, 0, .05).r('canelaD', -1.5 * z, 0, 0).r('coxaE', .05, 0, -.03).r('canelaE',
    -1.55 * z, 0, 0).r('peE', .9 * z, 0, 0); p.soma('tronco', -.25 * z, 0, 0); p.soma('cabeca', -.45 * z, 0, 0); p.soma('arma', .9 * z, 0, 0);
    } dor(p, a, .5);
  if (q) { const k = smooth(0, .35, q); p.t('quadril', 0, -.47 * k, 0);
    p.r('coxaD', .15 * k, 0, .05).r('coxaE', .1 * k, 0, -.05).r('canelaD', -1.5 * k, 0, 0).r('canelaE', -1.5 * k, 0, 0).r('peD', .9 * k, 0,
    0).r('peE', .9 * k, 0, 0); p.soma('tronco', -.35 * k, 0, .08 * k); p.soma('cabeca', -.4 * k, 0, .1 * k); p.r('arma', 1.2 * k, 0, 0);
    } const c1 = mixc([1, .36, .10], [1, .66, .22], a.fx); e.pal = [0, c1]; aviso(e, g, [1, .45, .15], t);
}
chefe('general_carmesim', { nome: 'General Carmesim', rotulo: 'A Asa Rubra do Rei sem Nome', w: .75, h: 3.1, escala: 1.65, hp: 4200, dano: 42,
  vel: 5.4, def: 14, xp: 3200, elem: 'fogo', fraco: { gelo: 1.35, luz: 1.3 },
  saque: [['olho_abismo', 1, 1, 1], ['grimorio_abissal', .35, 1, 1], ['rubi', 1, 3, 6], ['corpo_draconico', .3, 1, 1], ['pocao_vida_g', 1, 2, 3]],
  comp: { alterna: 'voo', altura: 5, tempoVoo: 7, tempoChao: 14, agil: 1 },
  golpes: [{ nome: 'estocada', tipo: 'investida', alc: 11, min: 3, dano: 38, prep: .55, dur: .28, rec: .55, cd: 1.8, vel: 24 },
  { nome: 'roda', tipo: 'corpo', alc: 5, dano: 34, prep: .6, dur: .4, rec: .6, cd: 3, raio: 5, arco: 360, elem: 'fogo' },
  { nome: 'lanca_fogo', tipo: 'projetil', alc: 36, min: 8, dano: 36, prep: .8, dur: .2, rec: .6, cd: 4, vel: 34, raio: .5, elem: 'fogo' },
  { nome: 'mergulho', tipo: 'investida', alc: 26, min: 7, dano: 46, prep: .95, dur: .5, rec: .9, cd: 7, vel: 30, voo: 1, treme: .8, raio: 3.5,
  elem: 'fogo' }, { nome: 'chuva_penas', tipo: 'chuva', alc: 34, dano: 30, prep: 1.1, dur: 2.4, rec: .8, cd: 12, raio: 1.6, n: 18, fase: 2,
  elem: 'fogo', voo: 1 }, { nome: 'julgamento', tipo: 'area', alc: 9, dano: 52, prep: 1.5, dur: .35, rec: 1.3, cd: 13, raio: 9, fase: 2, elem: 'fogo',
  treme: 1 }], anima: animaGen,
  extra(e, R, cam, G, p, L) { const g = golpe(e), a = e.az || { ac: 1, fx: 0 }, q = morre01(e), c = e.pal[1];
    veu(R, { malha: 'general_asas', mats: p.mats, modo: 'chama', sem: e.ph, amp: .07, esc: 1.0, pal: e.pal,
    cor: a.fx > .5 ? [1, .26, .04, .85] : [.85, .04, .10, .85], alfa: e.alfa * (.25 + .75 * a.ac) * (1 - smooth(.2, .7, q)) * (1 + g.av * .5) });
    estrela(e, R, g, g.n === 'chuva_penas' ? p.ponto('peito', [0, 1.4, -.4]) : p.ponto('arma', [.22, .83, -1.6]), 1.6, [1, .9, .6]);
    luzMovel(G, e, 2.4, 10, c.map(x => x * (.9 + g.av) * (1 - q))); } });

// ================= REI SEM NOME: o último passageiro =================
// Um homem de sobretudo e gravata frouxa, coroa partida que não encosta na cabeça, metade do rosto comida pela estática.
const J_REI = { q: 1.0, t: 1.10, p: 1.27, n: 1.55, c: 1.60, ox: .19, oy: 1.475, coy: 1.17, my: .89, cox: .225, mx: .235, cx: .09, jo: .54, to: .085 };
function ossosRei() {
  const m = ossosGente(new Malha(), J_REI); m.osso('arma', 'maoD', .235, .83, 0).osso('coroa', 'cabeca', 0, 1.98, .02).osso('gravata', 'peito', 0,
    1.46, -.10).osso('caudaT', 'quadril', 0, 1.02, .08).osso('caudaT2', 'caudaT', 0, .58, .16);
    for (const [s, l] of D_) m.osso('olho' + s, 'cabeca', .046 * l, 1.75, -.11).osso('aba' + s, 'quadril', .10 * l, 1.02, -.02).osso('f1' + s,
    'peito', .17 * l, 1.50, .10).osso('f2' + s, 'f1' + s, .50 * l, 1.48, .42).osso('f3' + s, 'f2' + s, .85 * l, 1.25, .72).osso('f4' + s, 'f3' + s,
    1.1 * l, .95, 1.05); for (let i = 0; i < 4; i++) m.osso('caco' + i, 'coroa', cos(i * 1.6) * .19, 2.02, .02 + sen(i * 1.6) * .19); return m;
}
// Fita de filme: tira escura com furos claros e quadrinhos acesos. P(t) centro, L(t) meia largura (vetor)
const fita = (m, P, L, n, cor, o = {}) => { m.cor(0x141220, { contorno: .8 });
  const c = (u, v) => { const b = abs(u * 2 - 1); return b > .72 && b < .90 && (v * n * 2) % 1 < .5 ? 0xe8e4f4 : 0x171426; };
  folha(m, 8, n * 4, (u, v) => { const p = P(v), l = L(v), w = u * 2 - 1; return [p[0] + l[0] * w, p[1] + l[1] * w, p[2] + l[2] * w]; }, { cor: c });
  for (let i = 0; i < n; i++) { const v0 = (i + .14) / n, v1 = (i + .86) / n, Q = [], N = X34.un(X34.crz(L(v0), v3.menos(P(v1), P(v0)))),
  d = Math.hypot(...L(v0)) * .035; for (const sg of [1, -1]) { m.cor(cor(i), { mat: 'chapado', emis: .22, contorno: 0 });
  const pt = (v, w) => { const p = P(v), l = L(v); return [0, 1, 2].map(k => p[k] + l[k] * w * .60 + N[k] * d * sg); }, c0 = rgb(cor(i)),
  alto = mixc(c0, 0xffffff, .38), base = mixc(c0, 0x1a0c3a, .30), Q4 = [], I4 = [], C4 = [];
  for (let r = 0; r <= 4; r++) { const v = lerp(v0, v1, r / 4), k = mixc(alto, base, r / 4); Q4.push(pt(v, -1), pt(v, 1)); C4.push(k, k);
  if (r) { const j = r * 2 - 2; I4.push(j, j + 1, j + 3, j, j + 3, j + 2); } } m.remendo(Q4, I4,
  { cores: C4, nor: Q4.map(() => N.map(x => x * sg)) }); if (o.cidade) { m.cor(0x120c26, { mat: 'chapado', contorno: 0 });
  for (let k = 0; k < 4; k++) { const w0 = -.95 + k * .48, hh = .22 + h01(i, k, 3, 8) * .45,
  q = (v, w) => { const p = P(v), l = L(v); return [0, 1, 2].map(x => p[x] + l[x] * w * .60 + N[x] * d * sg * 1.6); }, va = lerp(v1, v0, hh);
  m.remendo([q(va, w0), q(va, w0 + .36), q(v1, w0 + .36), q(v1, w0)], [0, 1, 2, 0, 2, 3], { nor: Array(4).fill(N.map(x => x * sg)) });
  } } } } return m; };
const NEON = i => [0x3ae0ff, 0xff4ac0, 0xffc860, 0x8a6aff, 0x4affb0, 0xff6a5a][((i % 6) + 6) % 6];
Reg.modelo.rei_sem_nome = () => {
  const m = ossosRei(), K0 = 0x12101e, K1 = 0x2a2840, K2 = 0x4c4a6e, BR = 0xf0ecf6, PL = 0xf2dcd6, OU = 0xc89a4a,
    casaco = (t, s, p, c) => mixc(mixc(K0, K1, .55 + s * .45), K2, Math.max(0, (c || 0) * .5 + s * .3 - .1)), CS = o => m.cor(K1, { ...o });
    let i0 = m.P.length / 3;
  // camisa, gravata frouxa, colete
  m.usa('peito').cor(BR); liso(m, [[0, 1.05, -.01, .115, .088], [0, 1.25, -.012, .135, .098], [0, 1.42, -.006, .155, .098], [0, 1.52, .0, .075, .066],
    [0, 1.60, .005, .052, .055]], { n: 2, seg: 14, cor: (t, s) => mixc(0xa8a0c4, BR, .7 - s * .3) }); m.cor(PL, { mat: 'pele' });
    liso(m, [[0, 1.54, .004, .054, .056], [0, 1.66, .004, .052, .056]], { n: 1, seg: 10, cor: () => mixc(PL, 0xa07a90, .25) });
    m.usa('gravata').cor(0xa82038); m.caixa(.008, 1.485, -.100, .038, .034, .026, .008, { afina: [.8, 1] });
    liso(m, [[.008, 1.475, -.105, .015, .006], [.014, 1.36, -.122, .026, .007], [.024, 1.22, -.124, .032, .007], [.028, 1.16, -.120, .004, .004]],
    { n: 2, seg: 6, cor: t => (t * 9) % 1 < .25 ? 0x6a1028 : 0xb82840 });
  // sobretudo aberto: tronco, gola alta, lapelas e abas
  m.usa('peito'); i0 = m.P.length / 3; const aberto = (u, y) => { const ab = smooth(1.52, 1.0, y) * .30 + .16;
    return -Math.PI / 2 + ab + u * (PI2 - ab * 2); }; CS(); folha(m, 24, 7,
    (u, v) => { const y = lerp(1.03, 1.505, v), a = aberto(u, y), rx = lerp(.142, .182, smooth(0, .7, v)) * (v > .9 ? .72 : 1),
    rz = lerp(.112, .125, v) * (v > .9 ? .85 : 1); return [cos(a) * rx, y, .002 + sen(a) * rz]; },
    { cor: (u, v, p) => u < .04 || u > .96 ? 0x8a2a48 : casaco(v, -p[2] * 0 + (.5 - abs(u - .3)) * .4, p, p[0] * 3) });
    veste(m, i0, p => p[1] > 1.24 ? 'peito' : p[1] > 1.09 ? 'tronco' : 'quadril');
  m.usa('peito'); for (const l of [1, -1]) { CS(); m.remendo([[.035 * l, 1.49, -.112], [.115 * l, 1.50, -.098], [.150 * l, 1.38, -.112],
    [.105 * l, 1.355, -.128], [.120 * l, 1.32, -.128], [.045 * l, 1.12, -.128]],
    l > 0 ? [0, 2, 1, 0, 3, 2, 0, 5, 4, 0, 4, 3] : [0, 1, 2, 0, 2, 3, 0, 4, 5, 0, 3, 4], { duro: 1, cores: [K2, K2, K1, K2, K2, K1].map(rgb) });
    } CS(); folha(m, 18, 4, (u, v) => { const a = -Math.PI / 2 + .55 + u * (PI2 - 1.10), fr = Math.pow(abs(u * 2 - 1), 2),
    r = .075 + v * (.048 + .02 * fr); return [cos(a) * r * 1.08, 1.50 + v * (.165 - fr * .02) - (1 - fr) * .0, .012 + sen(a) * r]; },
    { cor: (u, v) => v > .86 ? 0x8a2a48 : mixc(K0, K2, v * .8) });
    for (const [x, y] of [[.13, 1.24], [.135, 1.17], [-.13, 1.24], [-.135, 1.17]]) { m.cor(OU, { mat: 'metal', contorno: .4 });
    ovo(m, x, y, -.102, .010, .010, .007, { seg: 6, nv: 4 }); }
  const abaC = (b, a0, a1, L, n) => { m.usa(b); CS(); i0 = m.P.length / 3;
    folha(m, n, 9, (u, v) => { const a = lerp(a0, a1, u), r = .142 + v * .20 + v * v * .09 + cos(u * 9) * .014 * v,
    rs = v > .99 ? h01(Math.round(u * n), n, 2, 7) * .10 : 0;
    return [cos(a) * r, 1.04 - v * L + rs, .002 + sen(a) * r * .86 + (b === 'caudaT' ? v * .07 : 0)]; },
    { cor: (u, v, p) => (u < .06 && b !== 'caudaT') || (u > .94 && b !== 'caudaT') ? 0x8a2a48 : v > .93 ? 0x6a4aa8 : mixc(mixc(K1, K2,
    .3 + .3 * cos(u * 9)), K0, v * .7) }); return i0; }; abaC('abaD', -Math.PI / 2 + .42, -.02, .88, 6);
    abaC('abaE', Math.PI + .02, Math.PI * 1.5 - .42, .88, 6); i0 = abaC('caudaT', -.02, Math.PI + .02, .94, 14);
    veste(m, i0, p => p[1] > .58 ? 'caudaT' : 'caudaT2'); m.usa('quadril'); m.cor(0x1c1a2c);
    liso(m, [[0, 1.06, 0, .128, .096], [0, .98, 0, .130, .098], [0, .92, 0, .10, .08]], { n: 1, seg: 12 }); m.cor(0x3a2030);
    voltas(m, .130, .013, 1.045, { fz: .78, seg: 14 }); m.cor(OU, { mat: 'metal' }); m.caixa(0, 1.045, -.112, .04, .032, .012, .004);
  // mangas, luva na mão da espada, calça e sapatos
  m.dupla((l, s) => { CS(); membro(m, ['braco' + s, 'ante' + s], [[.172, 1.46, .0, .064], [.225, 1.17, .004, .050], [.234, .93, -.004, .052]],
    { seg: 11, bar: [1.05, 1.0], cor: (t, k, p, c) => t > .93 ? 0x8a2a48 : casaco(t, k, p, c) }); m.usa('braco' + s); CS();
    ovo(m, .180, 1.465, .0, .072, .056, .070, { seg: 10, cor: n => casaco(0, n[1], 0, n[0]) });
    m.usa('mao' + s).cor(l > 0 ? 0x1a1626 : PL, { mat: 'pele' }); mao(m, .235, .895, -.004, .076, l, { n: 4, aberta: l < 0 }); m.cor(0x232136);
    membro(m, ['coxa' + s, 'canela' + s], [[.08, .98, 0, .086], [.09, .54, -.008, .060], [.09, .11, .012, .050]],
    { seg: 10, cor: (t, k) => mixc(0x15131f, 0x38365a, .5 + k * .5) }); m.usa('pe' + s).cor(0x0e0c16, { mat: 'metal' });
    liso(m, [[.09, .055, .06, .042, .045], [.092, .055, -.05, .046, .042], [.094, .035, -.17, .036, .026]],
    { n: 2, seg: 9, cor: (t, k) => mixc(0x0e0c16, 0x4a486a, .3 + k * .4) }); });
  // rosto: um olho aceso, o outro lado virando ruído
  m.usa('cabeca'); rostoGente(m, [0, 1.765, 0], .285, { pele: PL, olho: [0x1a3a6a, 0x9af4ff], borda: 0x14101e, sobr: 0x1c1828, boca: 0x7a4058,
    luz: 1 }, { palp: [.18, .42], brava: 1.0, sorri: -.55 }); m.usa('cabeca');
    for (const [x, y, z, a] of [[-.082, 1.82, -.092, .045], [-.098, 1.775, -.066, .038], [-.075, 1.735, -.102, .030], [-.098, 1.725, -.050, .034],
    [-.060, 1.690, -.098, .024], [-.115, 1.80, -.02, .036]]) { m.cor([0x2af0ff, 0xff3ad0, 0x14141f][Math.round(y * 100) % 3],
    { emis: .25, contorno: .7 }); m.caixa(x, y, z, a, a, a); } m.cor(0xff2a4a, { mat: 'chapado', emis: .7, contorno: 0 });
    m.caixa(-.052, 1.752, -.121, .040, .013, .008); m.caixa(-.052, 1.752, -.123, .013, .032, .008);
  const CB = 0x1c1a2a, CB2 = 0x4a486c; m.cor(CB, { mat: 'cabelo' });
    ovo(m, 0, 1.795, .022, .112, .122, .122, { seg: 13, nv: 9, def: n => { if (n[2] < -.28 && n[1] < .45) n[2] = -.28; return n; },
    cor: n => mixc(CB, CB2, Math.max(0, n[1]) * .7) }); const mc = (x, y, z, dx, dy, dz, r,
    c) => { m.cor(c || mixc(CB, CB2, h01(x * 99 | 0, y * 99 | 0, z * 99 | 0, 3) * .6), { mat: 'cabelo' });
    m.mecha([x, y, z], [x + dx * .7, y + dy * .35, z + dz * .85], [x + dx, y + dy, z + dz], r, r * .5, { n: 4, seg: 5, cima: [0, 0, 1] }); };
    for (const q of [[.03, 1.895, -.06, .07, -.09, -.075, .036], [-.01, 1.90, -.06, -.06, -.15, -.078, .038],
    [-.045, 1.885, -.055, -.065, -.13, -.06, .034], [.065, 1.875, -.045, .075, -.14, -.035, .034], [.09, 1.83, -.01, .05, -.18, -.02, .030],
    [-.09, 1.83, -.01, -.06, -.17, -.01, .030], [.06, 1.88, .05, .08, -.12, .08, .038], [-.06, 1.88, .05, -.09, -.10, .08, .038],
    [0, 1.90, .06, .02, -.08, .14, .042], [.05, 1.78, .11, .05, -.17, .05, .040], [-.05, 1.78, .11, -.05, -.18, .05, .040],
    [0, 1.78, .13, 0, -.20, .05, .042]]) mc(...q); mc(.045, 1.90, -.065, .035, -.17, -.072, .020, 0xc8c4e0);
  // coroa partida, com cacos suspensos
  m.usa('coroa'); { const PT = 7, arc = PI2 * .74, cf = (k) => (u, v) => { const a = -Math.PI / 2 + .35 + u * arc,
    pt = Math.pow(abs(cos((u * arc / PI2 * PT) * Math.PI)), 1.6), r = .125 + v * .014 - k, y = 1.945 + v * (.045 + .075 * pt);
    return [cos(a) * r, y, .02 + sen(a) * r]; }; m.cor(OU, { mat: 'metal' });
    folha(m, 28, 3, cf(0), { cor: (u, v) => mixc(0x7a5a34, 0xf0cc80, v * .9) }); m.cor(0x4a3428, { mat: 'metal', contorno: 0 });
    folha(m, 28, 3, cf(.007), { cor: () => rgb(0x4a3428) });
    for (const y of [1.948, 1.985]) { const P = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + .35 + i / 16 * arc;
    P.push([cos(a) * .131, y, .02 + sen(a) * .131, .0065]); } m.cor(OU, { mat: 'metal', contorno: .5 }); liso(m, P, { n: 1, seg: 5 });
    } for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + .55 + i * 1.1; m.cor(i % 2 ? 0x3ae0ff : 0xff3a6a, { mat: 'energia', contorno: 0 });
    ovo(m, cos(a) * .137, 1.966, .02 + sen(a) * .137, .012, .015, .010, { seg: 6, nv: 4 }); } } for (let i = 0; i < 4; i++) { const a = i * 1.6;
    m.usa('caco' + i).cor(OU, { mat: 'metal' }); m.em({ p: [cos(a) * .19, 2.02, .02 + sen(a) * .19], r: [a, a * 2, .4], s: .9 },
    () => m.extruda([[-.02, -.02], [.022, -.014], [.008, .035]], .010)); }
  // cachecol de filme
  m.usa('peito'); fita(m, v => { const a = v * PI2 + 1.2; return [cos(a) * .118, 1.535 + sen(a * 1) * .012, .008 + sen(a) * .108]; },
    v => { const a = v * PI2 + 1.2; return [cos(a) * .012, .034, sen(a) * .012]; }, 9, NEON);
    m.dupla((l, s) => { i0 = m.P.length / 3; m.usa('f1' + s); const Q = [[.10, 1.54, .08], [.30, 1.56, .24], [.50, 1.48, .42], [.70, 1.38, .56],
    [.85, 1.25, .72], [1.0, 1.10, .88], [1.1, .95, 1.05], [1.24, .85, 1.25]],
    P = v => { const q = Math.min(6.999, v * 7), i = q | 0, k = q - i; return [0, 1, 2].map(j => lerp(Q[i][j], Q[i + 1][j], k)); };
    fita(m, P, v => { const w = .050 + v * .012, t = v * 3 + l; return [sen(t) * w * .35, cos(t * .5) * w, -sen(t) * w * .5]; }, 11,
    i => NEON(i + (l > 0 ? 0 : 3)));
    veste(m, i0, p => abs(p[0]) > 1.1 ? 'f4' + s : abs(p[0]) > .85 ? 'f3' + s : abs(p[0]) > .5 ? 'f2' + s : 'f1' + s); });
  m.usa('arma').cor(0x1a1626, { mat: 'metal' }); liso(m, [[.235, .83, .14, .014], [.235, .83, -.09, .015]],
    { n: 1, seg: 7, cor: t => (t * 8) % 1 < .3 ? OU : 0x1a1626 }); m.cor(OU, { mat: 'metal' }); ovo(m, .235, .83, .155, .020, .020, .020, { seg: 6 });
    for (const l of [1, -1]) { m.mecha([.235, .83, -.09], [.235, .83 + .06 * l, -.085], [.235, .83 + .12 * l, -.13], .018, .014,
    { n: 4, seg: 5, cima: [1, 0, 0] }); } m.cor(0xff3a6a, { mat: 'energia', contorno: 0 }); ovo(m, .235, .83, -.095, .016, .016, .016, { seg: 6 });
    return acaba(m, 0, .16);
};
Reg.modelo.rei_estatica = () => {
  const m = ossosRei(); m.usa('arma'); m.em({ p: [.235, .83, -.11], r: [0, Math.PI / 2, 0] },
    () => { m.cor(0x3ae0ff, { emis: .05 }); m.extruda([[0, -.030], [.12, -.026], [.13, -.040], [.40, -.034], [.42, -.022], [.80, -.026], [.82, -.036],
    [1.05, -.022], [1.24, .012], [1.10, .030], [.72, .024], [.70, .036], [.30, .032], [.28, .022], [0, .030]], .026, 0, 0, 0, { chanfro: .010 }); });
    for (const [x, y, z, a] of [[.235, .88, -.62, .030], [.235, .79, -.95, .024], [.25, .86, -1.22, .020], [.22, .78, -.38, .022]]) { m.cor(0xff3ad0,
    { emis: .6 }); m.caixa(x, y, z, a, a, a); }
  m.usa('cabeca').cor(0x2af0ff, { emis: .1 }); for (const [x, y, z, a] of [[-.105, 1.84, -.055, .040], [-.10, 1.75, -.085, .036],
    [-.118, 1.765, -.012, .034], [-.088, 1.70, -.075, .030], [-.14, 1.83, .02, .022], [-.15, 1.72, -.04, .018], [-.13, 1.90, -.03, .020]]) m.caixa(x,
    y, z, a, a, a); m.usa('caudaT2').cor(0x8a4aff, { emis: .1 });
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI, r = .40;
    m.caixa(cos(a) * r, .13 + (i % 3) * .05, .07 + sen(a) * r * .86, .04 + (i % 2) * .02, .04 + (i % 2) * .02, .04); } return m;
};
// ---- a sombra gigante da terceira fase: tronco de vulto, coroa e quatro braços de fita de filme ----
const BR_S = [[1, 1.0, 6.2], [-1, 1.0, 6.2], [1, .75, 4.9], [-1, .75, 4.9]];
function ossosVulto() { const m = new Malha(); m.osso('tronco', 'raiz', 0, 1.5, 0).osso('peito', 'tronco', 0, 4.2, 0).osso('cabeca', 'peito', 0, 7.2,
  -.3); BR_S.forEach(([l, k, y], i) => m.osso('u' + i, 'peito', 1.7 * k * l, y, 0).osso('v' + i, 'u' + i, 4.2 * k * l, y - .6, -.6).osso('w' + i,
  'v' + i, 5.9 * k * l, y - 2.9, -1.7).osso('x' + i, 'w' + i, 6.1 * k * l, y - 4.4, -3.0)); return m; }
Reg.modelo.rei_vulto = () => {
  const m = ossosVulto(); BR_S.forEach(([l, k, y], i) => { const i0 = m.P.length / 3,
    Q = [[1.3 * k, y + .1, .1], [2.8 * k, y + .3, -.1], [4.2 * k, y - .6, -.6], [5.3 * k, y - 1.7, -1.1], [5.9 * k, y - 2.9, -1.7],
    [6.1 * k, y - 3.7, -2.3], [6.1 * k, y - 4.4, -3.0]], P = v => { const q = Math.min(5.999, v * 6), j = q | 0, t = q - j,
    g = n => Q[clamp(n, 0, 6)]; return [0, 1, 2].map(a => { const [A, B, C, D] = [g(j - 1)[a], g(j)[a], g(j + 1)[a], g(j + 2)[a]];
    return (.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t)) * (a ? 1 : l); }); },
    ang = v => v * 2.2 + i; m.usa('u' + i); fita(m, P, v => { const w = .62 * k * (1 + sen(v * Math.PI) * .25), t = ang(v);
    return [sen(t) * w * .55 * l, cos(t * .6) * w, sen(t * .8) * w * .8]; }, 12, n => NEON(n + i * 2), { cidade: 1 });
    for (let d = 0; d < 4; d++) { const b = Q[6], s = (d - 1.5) * .42 * k,
    t = j => [(b[0] + s * (1 + j * .25)) * l, b[1] - j * .55 * k - (j > 1 ? .15 : 0), b[2] - .1 - j * .52 * k + (j > 1 ? .35 : 0)];
    fita(m, v => { const q = v * 2, j = Math.min(1, q | 0); return [0, 1, 2].map(a => lerp(t(j)[a], t(j + 1)[a], q - j)); },
    v => [.17 * k * (1 - v * .85), .02, .05], 3, n => NEON(n + d)); } const X = [1.7, 4.2, 5.9, 6.1];
    veste(m, i0, p => { const z = p[2], xx = abs(p[0]) / k; return z < -2.95 ? 'x' + i : p[1] < y - 2.85 ? 'w' + i : xx > 4.15 ? 'v' + i : 'u' + i;
    }); });
  m.usa('cabeca'); const OU = 0xe8b860; m.cor(OU, { mat: 'metal' });
    folha(m, 40, 3, (u, v) => { const a = -Math.PI / 2 + .4 + u * PI2 * .78, pt = Math.pow(abs(cos(u * 7 * Math.PI * .78)), 1.6), r = 1.12 + v * .16,
    yy = 8.65 + v * (.35 + .85 * pt); return [cos(a) * r, yy, -.35 + sen(a) * r]; }, { cor: (u, v) => mixc(0x7a5434, 0xffe0a0, v) });
    for (const y of [8.68, 8.98]) { const P = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + .4 + i / 20 * PI2 * .78;
    P.push([cos(a) * 1.15, y, -.35 + sen(a) * 1.15, .055]); } m.cor(OU, { mat: 'metal' }); liso(m, P, { n: 1, seg: 6 });
    } for (const l of [1, -1]) { m.cor(0xffffff, { mat: 'chapado', emis: .75, contorno: 0 });
    disco(m, [.42 * l, 7.95, -1.30], [.35 * l, -.1, -1], [0, 1, 0], .30, .20,
    { R: 1.2, f: a => [cos(a), Math.min(sen(a), .30 - cos(a) * l * .85)], cor: (x, y) => mixc(0xffffff, 0xff5a8a, Math.hypot(x, y)) });
    } corpoVulto(m, 0); return m;
};
const corpoVulto = (m, g) => { m.cor(0x1a1440, { emis: g ? .05 : 0, contorno: 0 });
  const G = g ? 1.10 : .94, L = (b, S, o) => { m.usa(b); liso(m, S.map(q => [q[0], q[1], q[2], q[3] * G, q[4] * G]),
  { n: 3, seg: 18, cor: (t, s, p) => g ? mixc(0x8a3ad0, 0x4a2a9a, clamp(p[1] / 8, 0, 1)) : mixc(0x24185a, 0x0c0920, clamp(p[1] / 7, 0, 1)), ...o });
  }; const i0 = m.P.length / 3; L('tronco', [[0, -.4, .3, 1.0, .7], [0, 1.0, .2, 1.1, .75], [0, 2.8, .1, 1.25, .85], [0, 4.6, 0, 1.75, 1.0],
  [0, 5.9, 0, 2.2, 1.0], [0, 6.7, -.05, 1.3, .8], [0, 7.2, -.2, .55, .52]]); veste(m, i0, p => p[1] > 4.2 ? 'peito' : 'tronco'); m.usa('cabeca');
  ovo(m, 0, 7.95, -.35, .92 * G, 1.15 * G, .98 * G, { seg: 18, nv: 12, cor: () => rgb(g ? 0x5a2ab0 : 0x0e0a24) });
  for (let k = 0; k < 9; k++) { const a = k / 9 * PI2; m.cor(g ? 0x5a2ab0 : 0x130e30, { contorno: 0 });
  m.mecha([cos(a) * .7, 8.4, -.3 + sen(a) * .7], [cos(a) * 1.15, 8.1, -.2 + sen(a) * 1.1], [cos(a) * 1.05, 7.0 - (k % 3) * .3, .1 + sen(a) * 1.05],
  .38 * G, .2 * G, { n: 5, seg: 6 }); } return m; };
Reg.modelo.rei_vulto_corpo = () => corpoVulto(ossosVulto(), 1);
Reg.modelo.rei_vulto_fumo = () => { const m = ossosVulto(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI2, c = cos(a), s = sen(a);
  m.usa(i % 2 ? 'tronco' : 'raiz').cor(i % 3 ? 0x3a1e80 : 0x8a2a9a, { emis: .10 });
  lingua(m, [c * .8, .2, s * .6], [c * 2.0, 2.2, s * 1.6 + .3], [c * 2.4, 4.8 + (i % 3) * .7, s * 1.7 + 1.0], 1.15, { n: 7, seg: 9 });
  } m.usa('peito'); for (const l of [1, -1]) lingua(m, [1.6 * l, 5.9, 0], [2.4 * l, 7.2, .4], [2.2 * l, 9.0, 1.2], .95, { n: 7, seg: 9 }); return m;
  };
// ---- o último trem: fantasma de vidro que atravessa a arena ----
Reg.modelo.rei_trem = () => { const m = new Malha(); for (let k = 0; k < 3; k++) { const z = k * 9.6; m.cor(0x6a8ae8, { mat: 'metal', emis: .10 });
  const Q = [[-1.35, .35], [-1.45, 1.0], [-1.45, 2.6], [-1.15, 3.25], [0, 3.45], [1.15, 3.25], [1.45, 2.6], [1.45, 1.0], [1.35, .35]];
  const zs = k ? [0, .3, 8.9, 9.2] : [-1.3, -.7, .4, 9.2], es = k ? [.96, 1, 1, .96] : [.55, .82, 1, .96];
  m.grade(8, 3, (u, v) => { const q = Q[Math.round(u * 8)], j = Math.round(v * 3);
  return [q[0] * es[j], .35 + (q[1] - .35) * (.5 + es[j] * .5), z + zs[j]]; }, { duro: 1 }); m.cor(0x4a5ac0, { emis: .05 });
  m.remendo(Q.map(q => [q[0] * es[0], .35 + (q[1] - .35) * (.5 + es[0] * .5), z + zs[0]]).concat([[0, 1.6, z + zs[0]]]),
  [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(i => [i, (i + 1) % 9, 9]), { duro: 1 });
  for (const l of [1, -1]) for (let i = 0; i < 6; i++) { m.cor(i === 2 && k === 1 ? 0xff4ac0 : 0xffe8a8, { emis: .85 });
  m.caixa(1.47 * l, 2.15, z + 1.2 + i * 1.4, .03, .8, .95); } } m.cor(0xfff4c8, { emis: 1 });
  for (const l of [1, -1]) disco(m, [.55 * l, 1.05, -1.34], [0, 0, -1], [0, 1, 0], .20, .20, { seg: 12 }); m.cor(0xffe8a8, { emis: .8 });
  for (const l of [1, -1]) m.caixa(.30 * l, 2.05, -1.30, .52, .50, .05); m.cor(0xff4ac0, { emis: .9 }); m.caixa(0, 2.62, -1.26, .95, .20, .06);
  m.cor(0x2a2a70, { emis: .02 }); m.caixa(0, 1.42, -1.31, 1.5, .10, .06); m.caixa(0, .52, -1.36, 1.3, .22, .20); return m; };
function animaRei(e, p, t, G) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), n = g.n, A = g.A, I = g.I, F = faseDe(e, [.66, .33]), r = sen(t * 1.4 + a.s),
    pss = Math.floor(t * 12); a.fx += ((F > 1 ? 1 : 0) - a.fx) * (1 - Math.exp(-a.dt * 1.6));
    a.f3 = a.f3 === undefined ? (F > 2 ? 1 : 0) : a.f3 + clamp((F > 2 && !q ? 1 : 0) - a.f3, -a.dt * .5, a.dt * .4); const flu = smooth(0, 1, a.f3);
  andaGente(p, e, a, t, { passo: 3.1, amp: .48 * (1 - flu), curva: .02, peso: .028, abre: .10, cot: .16, balanco: 1.6, tam: 1, vr: 1.4 });
    p.r('bracoD', .06 - sen(e.andou * 3.1) * .1 * a.w, 0, .20).r('anteD', .20, 0, 0).r('arma', -.55 - a.c * .4, 0, 0);
    if (!g.on && a.w < .3 && F < 2) { const k = 1 - a.w / .3; p.r('bracoE', .22 * k, 0, -.10).r('anteE', .55 * k, .5 * k, 0);
    } p.soma('cabeca', -.05, 0, .06 + sen(t * .7) * .03);
  p.t('raiz', 0, flu * (.75 + sen(t * 1.6) * .10), 0); for (const [S, l] of D_) { p.soma('coxa' + S, flu * (l > 0 ? .28 : -.10), 0, 0);
    p.soma('canela' + S, -flu * (l > 0 ? .65 : .2), 0, 0); p.soma('pe' + S, -flu * .5, 0, 0); }
  if (g.on) { p.r('bracoD', .06, 0, .14).r('arma', .1 + A * .3, 0, 0);
    if (n === 'corte' || n === 'onda') { gesto(p, n === 'onda' ? 'gira' : 'talho', A, I); if (n === 'onda') p.r('arma', -1.2 * Math.max(A, I), 0, 0);
    } else if (n === 'passo') { gesto(p, 'estoc', A, I); p.r('arma', .5 * A - 1.35 * I, 0, 0);
    if (g.k > g.a * .8 && g.k < g.a * 1.02) p.s('raiz', .02, 1.6, .02); } else if (n === 'cortes') { const c = g.k > g.a ? sen(g.D * Math.PI * 5) : 0;
    gesto(p, 'gira', A + Math.max(0, -c) * I, Math.max(0, c) * I); p.r('arma', -1.15, 0, 0); p.soma('quadril', 0, g.k > g.a ? g.D * PI2 * I : 0, 0);
    } else if (n === 'ultimo_trem') { p.soma('bracoE', 2.9 * A + 1.5 * I, 0, -.1 * A); p.soma('anteE', -.2 * A, 0, 0);
    p.soma('tronco', .08 * A - .12 * I, -.15 * A + .3 * I, 0); p.soma('cabeca', .12 * A, 0, 0); p.r('arma', -.6, 0, 0);
    } else if (n === 'maos') { gesto(p, 'esmaga', A, I); p.r('arma', .1, 0, 0); } else { gesto(p, 'conjura', A, I); p.r('arma', -1.0 * A, 0, 0); } }
  const gl = h01(pss, 3, 3, e.id | 0) > (F > 1 ? .90 : .965) || a.dor > .5;
    if (gl) { p.t('cabeca', (h01(pss, 1, 1, 1) - .5) * .10, 0, 0); p.soma('peito', 0, 0, (h01(pss, 2, 1, 1) - .5) * .2);
    } p.t('coroa', sen(t * 1.1) * .008, sen(t * 1.6) * .015 + A * .04 + flu * .05, 0).r('coroa', .10 + sen(t * .9) * .05, t * .15 + A * 1.2,
    .16 + sen(t * 1.2) * .05); for (let i = 0; i < 4; i++) p.t('caco' + i, cos(t * .8 + i * 1.6) * .03, sen(t * 1.7 + i * 2) * .03,
    sen(t * .8 + i * 1.6) * .03).r('caco' + i, t * (.6 + i * .2), t * .8, 0);
  const c = mola(a, 'c', a.w * .30 + a.c * .35 + I * .5 - A * .25 + flu * .15, 40, 4.5), f = sen(e.andou * 3.1) * a.w;
    p.r('caudaT', c * .6 + r * .015, clamp(a.giro * .06, -.2, .2), 0).r('caudaT2', c * .6 + sen(t * 1.9) * .06 + flu * sen(t * 2.6) * .1, 0,
    sen(t * 1.4) * .04).r('abaD', a.w * .10 + Math.max(0, f) * .30 + flu * .12, 0, .06 + I * .15 + flu * .12).r('abaE',
    a.w * .10 + Math.max(0, -f) * .30 + flu * .12, 0, -.06 - I * .15 - flu * .12);
    p.r('gravata', mola(a, 'g', a.w * .1 + I * .4 - A * .1, 60, 5), 0, sen(t * 1.5) * .05);
  for (const [S, l] of D_) { for (let i = 1; i < 5; i++) p.r('f' + i + S, sen(t * 1.5 - i * .7 + l) * .10 - c * .15 + a.c * .1,
    l * sen(t * 1.1 - i * .6) * .14, l * (sen(t * 1.8 - i * .8) * .12 + A * .12));
    p.s('olho' + S, 1, l < 0 ? .02 : pisca(t * .8, a.s) * (1 - smooth(.5, .7, q)), 1); } dor(p, a, .4);
  if (q) { const k = smooth(0, .28, q); p.t('raiz', 0, flu * .7 * (1 - k), 0); p.t('quadril', 0, -.48 * k, 0);
    p.r('coxaD', 1.4 * k, 0, .04).r('canelaD', -1.45 * k, 0, 0).r('coxaE', .05, 0, -.03).r('canelaE', -1.5 * k, 0, 0).r('peE', .9 * k, 0, 0);
    p.soma('tronco', -.22 * k, 0, 0); p.soma('cabeca', -.30 * k + smooth(.45, .75, q) * .75, 0, 0); p.r('arma', .5 * k, 0, 0);
    p.t('coroa', .10 * smooth(.3, .6, q), -1.7 * smooth(.35, .6, q) ** 2, -.35 * smooth(.3, .6, q)).r('coroa', 1.5 * smooth(.3, .6, q), 0, .5); }
  aviso(e, g, F > 1 ? [1, .15, .5] : [.4, .7, 1], t);
}
const poseV = e => e._vulto || (e._vulto = {});
// Desenha a sombra gigante atrás dele: corpo em fumaça e estática, braços de filme de verdade
function vulto(e, R, cam, a, g, L, q) {
  const k = smooth(0, 1, a.f3 || 0) * (1 - smooth(.15, .6, q)); if (k < .02) return; const m = R.malha('rei_vulto'), o = poseV(e), t = a.t;
    if (!o.p || o.p.m !== m) o.p = new Pose(m); const p = o.p, n = g.n, mao = n === 'maos', A = g.A, I = g.I; p.zera();
    p.t('tronco', 0, (1 - k) * -8, 0).r('tronco', sen(t * .8) * .03 + (mao ? .10 * A - .22 * I : .05 * A - .08 * I), sen(t * .5) * .06, 0).r('peito',
    sen(t * .8 - .5) * .03 + (mao ? .10 * A - .18 * I : 0), sen(t * .5 - .4) * .06, 0).r('cabeca',
    -.10 + sen(t * .7) * .05 + (mao ? .1 * A - .1 * I : 0), sen(t * .4) * .10, sen(t * .9) * .04);
  BR_S.forEach(([l, s], i) => { const w = sen(t * 1.1 + i * 1.7), w2 = sen(t * 1.1 + i * 1.7 - .8), f = i < 2 ? 1 : .55;
    p.r('u' + i, (mao ? 1.0 * A - .55 * I : .15 * A) * f, l * (w * .08 + (mao ? .2 * A - .35 * I : 0)),
    l * (w * .10 + (mao ? .75 * A - .25 * I : n === 'apagao' ? .8 * Math.max(A, I) : .15 * A) * f)).r('v' + i,
    w2 * .10 + (mao ? .5 * A - .3 * I : 0) * f, l * w * .08, l * (w2 * .12 + (mao ? .3 * A : 0))).r('w' + i,
    sen(t * 1.1 + i * 1.7 - 1.6) * .16 + (mao ? .5 * A - .55 * I : 0) * f, 0, l * w2 * .1).r('x' + i, w2 * .2 + (mao ? .4 * A - .5 * I : 0), 0, 0);
    });
  p.monta(e.x - cam[0] + sen(e.yaw) * 2.6, e.y - cam[1] - .3, e.z - cam[2] + cos(e.yaw) * 2.6, e.yaw, 1.0);
    R.desenha(m, p.mats, { luz: [Math.max(L[0], .35), Math.max(L[1], .3), Math.max(L[2], .5), Math.max(L[3], .5)], traco: 1.4,
    alfa: k > .98 ? e.alfa : k * e.alfa, flash: e.brilho }); const base = { mats: p.mats, luz: L, sem: e.ph, alfa: k * e.alfa };
    veu(R, { ...base, malha: 'rei_vulto_corpo', modo: 'fumaca', amp: 0, esc: 2.2, cor: [1, .25, .9, 1], alfa: k * e.alfa });
    veu(R, { ...base, malha: 'rei_vulto_fumo', modo: 'fumaca', amp: .9, esc: 3.2, cor: [.8, .2, .9, .8] });
}
function trem(e, R, cam, a, g, L) { if (g.n !== 'ultimo_trem' || g.k < g.a * .55 || g.R > .95) return;
  const k = g.k < g.a ? -26 + 12 * ((g.k - g.a * .55) / (g.a * .45)) : -14 + g.D * 74 + g.R * 30,
  al = Math.min(1, smooth(g.a * .55, g.a * .8, g.k)) * (1 - g.R), d = [-sen(e.yaw), 0, -cos(e.yaw)], x = e.x - cam[0] + d[0] * k + cos(e.yaw) * 2.4,
  y = e.y - cam[1] - .3, z = e.z - cam[2] + d[2] * k - sen(e.yaw) * 2.4, M = X34.ry(X34.at(x, y, z), e.yaw), M2 = new Float32Array(M);
  veu(R, { malha: 'rei_trem', mats: M2, modo: 'cristal', luz: [Math.max(L[0], .4), Math.max(L[1], .4), Math.max(L[2], .6), Math.max(L[3], .6)],
  cor: [.5, .6, 1, .35], alfa: al * .92, sombra: false }); for (const l of [1, -1]) { const h = X34.pt(M, [.55 * l, 1.05, -1.5]);
  clarao(R, h, 2.2, [1, .92, .7], 0, al, 'mz_halo'); feixe(R, h, d, 11, .7, [.9, .85, .6], al * .35); } }
chefe('rei_sem_nome', { nome: 'Rei sem Nome', rotulo: 'O Passageiro Esquecido', w: .42, h: 1.95, hp: 6000, dano: 48, vel: 4.6, def: 15, xp: 6000,
  elem: 'eter', fraco: { luz: 1.35 }, traco: 1, saque: [['bilhete_trem', 1, 1, 1], ['espada_veu', 1, 1, 1], ['chip_eco', 1, 3, 6],
  ['anel_eter', .6, 1, 1]], comp: { fases: [.66, .33], agil: 1, teleporta: 1 },
  golpes: [{ nome: 'corte', tipo: 'corpo', alc: 3, dano: 40, prep: .48, dur: .16, rec: .45, cd: 1.1, raio: 2.8, elem: 'eter' },
  { nome: 'passo', tipo: 'investida', alc: 16, min: 4, dano: 44, prep: .6, dur: .16, rec: .6, cd: 3, vel: 60, teleporta: 1, elem: 'eter' },
  { nome: 'onda', tipo: 'projetil', alc: 30, min: 5, dano: 36, prep: .65, dur: .2, rec: .5, cd: 3, vel: 24, raio: 1.1, elem: 'eter' },
  { nome: 'cortes', tipo: 'corpo', alc: 5, dano: 22, prep: .8, dur: 1.1, rec: .9, cd: 7, raio: 4.5, arco: 360, vezes: 5, fase: 2, elem: 'eter' },
  { nome: 'ultimo_trem', tipo: 'sopro', alc: 46, dano: 62, prep: 1.9, dur: 1.3, rec: 1.0, cd: 14, raio: 2.2, linha: 1, fase: 2, visual: 1, treme: 1,
  elem: 'raio' }, { nome: 'maos', tipo: 'area', alc: 12, dano: 56, prep: 1.4, dur: .35, rec: 1.1, cd: 6, raio: 5, avante: 6, fase: 3, treme: 1,
  elem: 'sombra' }, { nome: 'apagao', tipo: 'chuva', alc: 36, dano: 34, prep: 1.4, dur: 2.6, rec: 1.0, cd: 13, raio: 1.9, n: 20, fase: 3,
  elem: 'raio', invoca: 'ruido' }], anima: animaRei,
  extra(e, R, cam, G, p, L) { const g = golpe(e), a = e.az || { f3: 0, fx: 0, t: 0 }, q = morre01(e);
    veu(R, { malha: 'rei_estatica', mats: p.mats, modo: 'estatica', luz: L, sem: e.ph, esc: .35, alfa: 1 - smooth(.35, .8, q),
    flash: e.flash > 0 ? [1, 1, 1, e.flash * .6] : e.brilho }); vulto(e, R, cam, a, g, L, q); trem(e, R, cam, a, g, L);
    const b = p.ponto('arma', [.235, .83, -1.3]); estrela(e, R, g, g.n === 'ultimo_trem' ? p.ponto('maoE', [-.235, .75, 0]) : b, 1.1,
    g.n === 'ultimo_trem' ? [1, .95, .7] : [.8, .95, 1]); const m = p.ponto('arma', [.235, .83, -.7]);
    clarao(R, m, .75 + g.av, a.fx > .5 ? [.6, .1, .5] : [.15, .4, .6], 0, .4 * (1 - q), 'mz_halo');
    luzMovel(G, e, 1.6, 6 + (a.f3 || 0) * 8, a.fx > .5 ? [.9, .3, .8] : [.3, .7, .9]); } });

// ================= textos: bestiário e falas de entrada, virada de fase e queda (história e interface podem usar) =================
const FALAS = {
  colosso: ['Antes de Alvorada ter muralhas, ele era a muralha. Dorme de joelhos entre as ruínas que jurou guardar.',
    ['...PEDRA... LEMBRA...', 'O NÚCLEO... ARDE...', 'Enfim... descanso.']],
  oni: ['Porteiro do Bosque Rubro. Só deixa passar quem o faz rir ou quem o faz cair.',
    ['Hah! Faz cem outonos que ninguém bate à minha porta!', 'Isso! AGORA o fogo é de verdade!', 'Que bela luta... pode passar, viajante.']],
  rainha_espinho: ['Foi uma muda plantada por uma criança. Cresceu esperando que alguém voltasse para regá-la.',
    ['Mais um que veio colher e não plantar.', 'Murchem comigo, então!', 'Você... tem cheiro de chuva.']],
  skaldrun: ['O inverno de Nívea respira quando ele respira. As asas tilintam antes da nevasca.',
    ['O frio não odeia você, pequeno. Ele apenas chega.', 'OUÇA O CÉU PARTIR!', 'A primavera... então ela existe.']],
  tita_latao: ['A última locomotiva de Brasaforja, montada em pé para uma guerra que acabou antes do apito.',
    ['PRÓXIMA PARADA: NENHUMA.', 'PRESSÃO ACIMA DO LIMITE. PRESSÃO ACIMA DO LIMITE.', 'fim... da... linha.']],
  devorador: ['Sultões mandaram acorrentá-lo com ouro. O deserto ficou com o ouro e com os sultões.',
    ['(A areia começa a tremer sob os seus pés.)', '(As pétalas se abrem até o avesso.)', '(As dunas ficam, pela primeira vez, em silêncio.)']],
  general_carmesim: ['Cavaleira de um mundo que já não existe. O Rei prometeu levá-la de volta para casa.',
    ['Dê meia-volta. Eu não quero carregar mais um nome.', 'Seis asas, então. Você pediu para ver o céu queimar.',
    'Diga a ele... que eu quase acreditei.']],
  rei_sem_nome: ['Dormiu no último trem, como você. Acordou aqui, como você. Ninguém veio buscá-lo.',
    ['Você também ouviu o anúncio, não ouviu? "Estação terminal."', 'Eu lembro da cidade inteira. Só não lembro de mim.',
    'Ah... era esse. Era esse o meu nome.']],
};
for (const k in FALAS) { const d = Reg.bicho[k]; if (d) { d.desc = FALAS[k][0]; const [inicio, fase, fim] = FALAS[k][1];
  d.falas = { inicio, fase, fim };
  } } if (Reg.bicho.rei_sem_nome) Reg.bicho.rei_sem_nome.falas.fase3 = 'Se eu não posso voltar... então fiquem todos comigo.';
})();
