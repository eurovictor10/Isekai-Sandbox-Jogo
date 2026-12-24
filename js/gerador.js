// Isekai Sandbox — gerador de mundo. Tudo aqui é função pura de (semente, dimensão, x, z): nenhum chunk depende da ordem de carga.
// Leitura: 1) tabelas  2) relevo de Auren  3) lugares, obras e estradas  4) ilhas flutuantes  5) pincel e plantas  6) chunk de Auren
//          7) Abismo Rubro  8) Mar Astral  9) Eco da Cidade  10) interface pública
'use strict';
const Gen = (() => {
const I = ID, LAD = 64, NB = 14, TRANS = 70;                      // LAD: lado do ladrilho de cache; TRANS: largura da mistura entre biomas
const piso = Math.floor, hip = (a, b) => Math.sqrt(a * a + b * b), modu = (a, n) => ((a % n) + n) % n;
const chave = (a, b) => (a + 32768) * 65536 + b + 32768;
const planta_ = b => KIND[b] === K.CROSS || KIND[b] === K.FLAT || KIND[b] === K.CLUSTER;

// ---------- 1. tabelas ----------
// Faixas de arenito do cânion, iguais no mundo inteiro (só ondulam)
const CAMADAS = (() => {
  const r = rngOf(77), a = []; let c = 5;
  while (a.length < 128) { const n = 1 + (r() * 4 | 0); for (let i = 0; i < n; i++) a.push(c); c = [5, 6, 7, 5, 6][r() * 5 | 0]; } return a;
})();
// Clima de cada bioma: [temperatura, umidade]
const CLIMA_B = [[.5, .45], [.55, .62], [.5, .86], [.36, .5], [.95, .08], [.82, .22], [.12, .5], [.02, .35], [.7, .95], [1, .3], [.62, .7], [.3, .12],
  [.42, .74], [.26, .82]];
const AGUA_B = [10, 11, 12, 8, 14, 9, 12, 14, 2, 4, 15, 5, 12, 15];    // cor da água por bioma (0 turva … 15 turquesa)
const RIO_B = [1, 1, 1, 1, 0, 1, .9, .55, .5, 0, 0, .35, 1, .8];       // quanto os rios cortam cada bioma
// Cor de copa e quanto a mata cobre o chão, para o horizonte: [r, g, b, cobertura]
const COPA_B = [[84, 164, 78, .22], [250, 172, 206, .95], [58, 168, 158, .8], [232, 100, 46, .85], [240, 214, 156, 0], [214, 124, 82, 0],
  [168, 204, 214, .35], [214, 232, 246, .05],
  [84, 128, 84, .4], [78, 72, 88, 0], [96, 176, 92, .12], [104, 58, 152, .25], [70, 156, 88, .4], [206, 178, 250, .2]];
const SOLO_B = [null, null, null, null, [250, 224, 170], [214, 122, 80], [236, 245, 254], [226, 240, 253], [104, 122, 82], [84, 78, 96], null,
  [112, 72, 150], null, [156, 214, 214]];
// Regiões garantidas além dos lugares do Atlas (giram com a semente, como eles): mar em três lados, bosques de permeio
const REGIOES = [[BIO.costa, 50, 760, 250], [BIO.costa, 166, 740, 210], [BIO.costa, 281, 900, 230], [BIO.outono, 108, 620, 200],
  [BIO.cristal, 345, 660, 160], [BIO.cerejeiras, 8, 520, 130], [BIO.pantano, 222, 640, 170]];
// Composição em volta de Alvorada: colinas [x, z, raio, altura]
const COLINAS = [[8, 250, 50, 10], [196, 34, 62, 15], [262, 96, 50, 12], [-216, -92, 74, 20], [-150, -232, 70, 24], [40, -318, 84, 30], [186, -238, 78, 26],
  [-318, 18, 66, 22], [330, -40, 80, 24], [-96, 300, 52, 10], [140, 292, 60, 13]];
const COL = Float64Array.from(COLINAS.flatMap(([x, z, s, a]) => [x, z, 1 / (s * s), a]));
const NASCE = [6, 236];                                          // campo florido onde o jogo começa

// ---------- 2. relevo de Auren ----------
class Gen {
  constructor(seed, dim = 0) {
    this.seed = seed | 0; this.dim = dim; this.a = new Simplex(this.seed); this.b = new Simplex(this.seed ^ 0x5bd1e995);
      this.c = new Simplex(this.seed ^ 0x1b873593);
    this.obras = new Map(); this.pend = []; this.feitas = new Set(); this.tiles = new Map(); this.fc = new Map(); this.memo = new Map();
      this.D = new Float64Array(20); this.W = new Float64Array(20);
    this.lug = Atlas.lugares(this.seed, dim).map(p => ({ ...p })); this.o1 = this.newCol(); this.o2 = this.newCol(); this.o3 = this.newCol(); this.tk = -1;
      this.tt = null; this.est = null;
    if (dim === 0) this.prepara(); else if (dim === DIM.astral) this.preparaAstral();
  }
  // h altura do chão · d bioma · gt cor da relva 0..15 · wt cor da água 0..15 · river 0..1 · m distância à divisa do bioma
  // rd distância à estrada · ry altura dela · ru comprimento andado · pt 1 ponte, 2 túnel · ob 2 dentro do plano de uma obra, 1 na beira
  // lq/lb nível e bloco de líquido próprio (cratera, rio de lava) · sl superfície de lava
  // (os campos quebrados nascem com fração para o motor de JavaScript já guardá-los como tal: faz diferença de 2× na velocidade)
  newCol() { return { h: 0, d: 0, gt: 7, wt: 8, w: null, river: .5, f: .5, m: .5, rd: 99.5, ry: 0, ru: .5, pt: 0, ob: 0, lq: 0, lb: 0, sl: 0, serra: .5,
    bd: 0, des: 0 }; }

  prepara() {
    const giro = (hash3(this.seed, 17, 3, 5) % 360), fix = this.fix = [];
    for (const p of this.lug) { const b = BIO[p.bioma]; fix.push({ x: p.x, z: p.z, b, R: p.key === 'alvorada' ? 372 : Math.max(2.35 * p.r, 135), p }); }
    for (const [b, ang, dist, R] of REGIOES) { const a = (ang + giro) * Math.PI / 180; fix.push({ x: Math.cos(a) * dist, z: Math.sin(a) * dist, b, R }); }
    // Vulcões: um por região de brasas; ao lado dos lugares fixos, nunca em cima
    for (const s of fix) if (s.b === BIO.brasas) { const a = Math.atan2(s.z, s.x), sinal = h01(s.x | 0, 3, s.z | 0, this.seed) < .5 ? 1 : -1,
      q = a + sinal * .9; s.v = { x: s.x + Math.cos(q) * 150, z: s.z + Math.sin(q) * 150, s: hash3(s.x | 0, 8, s.z | 0, this.seed) }; }
    for (const p of this.lug) if (p.plano) p.bl = p.plano > 60 ? 62 : 38;
    for (const p of this.lug) if (p.plano) p.y = this.nivel(p);
  }
  nivel(p) {                                                     // altura do chão de um lugar: a média do terreno em volta, dentro de limites sãos
    if (p.y !== undefined) return p.y; if (p.key === 'alvorada') return 72; if (p.bioma === 'canion') return 76; if (p.bioma === 'dunas') return 71;
      if (p.bioma === 'pantano') return SEA + 3;
    const o = this.o3; let s = 0; for (let i = 0; i < 12; i++) { const a = i * .5236, r = p.plano * (i & 1 ? 1 : .55), x = piso(p.x + Math.cos(a) * r),
      z = piso(p.z + Math.sin(a) * r); this.base(x, z, o, this.tile(x >> 6, z >> 6)); s += Math.max(SEA, o.f); }
    return Math.round(clamp(s / 12, SEA + 6, p.bioma === 'geleiras' ? 132 : 92));
  }
  // Sítio de bioma de uma célula da grade (Voronoi). Perto de lugares fixos a célula some e o lugar manda.
  sitio(gx, gz) {
    const k = 's' + gx + ',' + gz; let s = this.memo.get(k); if (s !== undefined) return s;
      const S = this.seed, G = 560, x = (gx + .16 + .68 * h01(gx, 1, gz, S)) * G, z = (gz + .16 + .68 * h01(gx, 2, gz, S)) * G; s = null;
    let livre = true, ws = 0, T = 0, U = 0, dm = 1e9;
    for (const f of this.fix) { const d = hip(f.x - x, f.z - z); if (d < f.R + 150) { livre = false; break; } const w = 1 / (1 + (d / 260) ** 3); ws += w;
      T += w * CLIMA_B[f.b][0]; U += w * CLIMA_B[f.b][1]; if (d < dm) dm = d; }
    if (livre) {
      const A = this.a, k2 = 1 - smooth(500, 1500, dm), t0 = clamp(.5 + .85 * A.fbm(x * .00042 + 9, z * .00042, 2), 0, 1),
        u0 = clamp(.5 + .85 * A.fbm(x * .00042 - 31, z * .00042 + 7, 2), 0, 1), t = lerp(t0, T / ws, k2 * .8), u = lerp(u0, U / ws, k2 * .8);
      let b = 0, bs = 1e9; for (let i = 0; i < NB; i++) { const c = CLIMA_B[i],
        q = (c[0] - t) ** 2 + (c[1] - u) ** 2 + .30 * h01(gx, 20 + i, gz, S) + (i === BIO.umbral ? .05 : i === BIO.costa ? .07 : 0); if (q < bs) { bs = q;
        b = i; } }
      if (A.n2(x * .0007 + 60, z * .0007) > .6) b = BIO.costa;
      s = { x, z, b, R: 240 }; if (b === BIO.brasas) s.v = { x, z, s: hash3(gx, 8, gz, S) };
    }
    this.memo.set(k, s); return s;
  }
  // Ladrilho 64×64: tudo que pode influir nas colunas dali, já peneirado
  tile(tx, tz) {
    const k = chave(tx, tz); if (k === this.tk) return this.tt; let t = this.tiles.get(k);
    if (!t) {
      if (this.tiles.size > 1500) this.tiles.clear(); const X = tx * LAD + 32, Z = tz * LAD + 32, L = []; let mn = 1e9; t = {
        s: [], bs: [], lug: [], est: null, ob: null, pil: null, vul: [], il: null, x: X, z: Z, tx, tz }; if (this.dim !== 0) { this.tiles.set(k, t);
        this.tk = k; return this.tt = t; }
      const gx = piso(X / 560), gz = piso(Z / 560); for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const s = this.sitio(gx + i, gz + j);
        if (s) L.push(s); } for (const f of this.fix) if (hip(f.x - X, f.z - Z) < 1500) L.push(f);
      const q = L.map(s => hip(s.x - X, s.z - Z) - s.R); for (const v of q) if (v < mn) mn = v;
      L.forEach((s, i) => { if (q[i] < mn + 275) { t.s.push(s); if (!t.bs.includes(s.b)) t.bs.push(s.b); } if (s.v &&
        hip(s.v.x - X, s.v.z - Z) < 200) t.vul.push(s.v); });
      for (const p of this.lug) if (p.plano && hip(p.x - X, p.z - Z) < p.plano + p.bl + 47) t.lug.push(p);
      // os mesmos sítios em fila, para o laço quente
      t.sa = new Float64Array(t.s.length * 4); t.s.forEach((s, i) => t.sa.set([s.x, s.z, s.R, s.b], i * 4));
      this.tiles.set(k, t);
    }
    this.tk = k; this.tt = t; return t;
  }
  // Terreno natural, sem lugares, obras nem estradas. Altura com fração em o.f; pesos dos biomas em this.W (somam this.ws)
  base(x, z, o, t) {
    const A = this.a, N = this.b, D = this.D, W = this.W, bs = t.bs, nb = bs.length;
    const wx = x + 46 * A.n2(x * .0042, z * .0042 + 50) + 10 * A.n2(x * .021 + 9, z * .021),
      wz = z + 46 * A.n2(x * .0042 + 90, z * .0042) + 10 * A.n2(x * .021, z * .021 - 40);
    let mn = 1e9, d = 0, m2 = 1e9, sw = 0; for (let i = 0; i < nb; i++) D[bs[i]] = 1e9;
    for (let i = 0, S = t.sa; i < S.length; i += 4) { const a = S[i] - wx, c = S[i + 1] - wz, q = Math.sqrt(a * a + c * c) - S[i + 2], b = S[i + 3] | 0;
      if (q < D[b]) D[b] = q; if (q < mn) { mn = q; d = b; } }
    for (let i = 0; i < nb; i++) { const b = bs[i], e = D[b] - mn; if (b !== d && e < m2) m2 = e; const q = 1 - e / TRANS;
      sw += W[b] = q > 0 ? q * q * (3 - 2 * q) : 0; }
    o.d = d; o.m = m2; o.sl = o.lq = o.lb = o.pt = o.ob = o.serra = 0; o.rd = 99; this.ws = sw;
      const pb = W[BIO.brasas], brasa = t.bs.includes(BIO.brasas) ? pb / sw : 0;
    let h = 0, gt = 0, wt = 0, rk = 0; for (let i = 0; i < nb; i++) { const b = bs[i]; if (W[b] <= 0) continue; const w = W[b] / sw;
      h += w * this.alt(b, x, z, o, t); gt += w * BIOMAS[b].tint; wt += w * AGUA_B[b]; rk += w * RIO_B[b]; }
    // rios: uma faixa em volta do zero de um ruído largo, com vale suave
    const r0 = hip(x, z), rv = Math.abs(A.fbm(wx * .0019 + 200, wz * .0019 + 77, 2)); rk *= smooth(330, 500, r0) * (1 - smooth(.25, .5, brasa)); o.river = 0;
    if (rk > 0 && rv < .16) { const v = (1 - smooth(.035, .16, rv)) * rk; if (h > 68) h = lerp(h, 68 + (h - 68) * .32, v * .85);
      const k = (1 - smooth(.013, .046, rv)) * rk, q = k * k * (3 - 2 * k); if (k > 0) { h = lerp(h, Math.min(h, 59.6 + 1.6 * N.n2(x * .05, z * .05)), q);
      o.river = k; } }
    if (brasa > .62) {                                            // rio de lava, com margem seca separando da água
      let k = (1 - smooth(.014, .042, rv)) * smooth(.62, .85, brasa); if (k > 0) for (const v of t.vul) k *= smooth(140, 172, hip(x - v.x, z - v.z));
        if (k > 0) { h = lerp(h, Math.min(h, 63), k * k * (3 - 2 * k)); if (h < 67 && brasa > .7) { o.lq = 67; o.lb = 9; } }
    }
    if (r0 < 640) h = this.alvor(x, z, h, o, r0);
    if (d === 4 && h < SEA + 7) gt += 4.5 * smooth(SEA + 7, SEA + 3, h); o.f = h;
      o.gt = clamp(Math.round(gt + 1.5 * N.n2(x * .013 + 7, z * .013 - 3) + .7 * N.n2(x * .05, z * .05) + o.river * 1.5), 0, 15);
      o.wt = clamp(Math.round(wt), 0, 15); return o;
  }
  // Relevo de cada bioma
  alt(b, x, z, o, t) {
    const N = this.b;
    switch (b) {
      case 0: return 71 + 6 * N.fbm(x * .0055, z * .0055, 3) + 16 * smooth(.12, .8, N.n2(x * .0031 + 50, z * .0031)) + 1.1 * N.n2(x * .041,
        z * .041) - 15 * smooth(.5, .78, N.n2(x * .0045 - 30, z * .0045 + 8));
      // terraços
      case 1: { const q = 68 + 33 * smooth(-.3, .75, N.fbm(x * .0048 + 40, z * .0048, 3)), f = q / 5, i = piso(f);
        return lerp(q, 5 * (i + smooth(.5, .95, f - i)), .82) + .7 * N.n2(x * .05, z * .05); }
      case 2: return 74 + 9 * N.fbm(x * .007 - 20, z * .007, 3) + 9 * Math.abs(N.n2(x * .013, z * .013)) - 15 * (1 - smooth(.02, .12,
        Math.abs(N.n2(x * .0043 + 12, z * .0043))));
      case 3: { const r = 1 - Math.abs(N.fbm(x * .0058 + 10, z * .0058 - 44, 3)) * 1.9;
        return 69 + 27 * Math.max(0, r) ** 1.7 + 6 * smooth(.1, .17, N.n2(x * .014, z * .014)) + 1.4 * N.n2(x * .035, z * .035); }
      case 4: {                                                   // dunas em crista, com oásis nos baixios
        const q = (x * .83 + z * .56 + 17 * N.n2(x * .016, z * .016) + 9 * N.n2(x * .037 + 9, z * .037)) / 46, f = q - piso(q),
          sh = f < .74 ? smooth(0, .74, f) : 1 - smooth(.74, 1, f), am = .3 + .7 * smooth(-.45, .6, N.n2(x * .0062 + 5, z * .0062));
        let h = 69 + 17 * sh * am + 5 * N.n2(x * .004, z * .004) + .5 * N.n2(x * .06, z * .06); const os = N.n2(x * .0056 + 70, z * .0056 - 20);
          if (os > .45) { h = lerp(h, 66.4, smooth(.45, .62, os)); h = lerp(h, 59, smooth(.68, .82, os)); } return h;
      }
      case 5: {                                                   // cânion: três degraus altos de arenito com o fundo plano
        const c = Math.abs(N.fbm(x * .0036, z * .0036, 3)) + .022 * N.n2(x * .045, z * .045) + .010 * N.n2(x * .12, z * .12);
        return 69 + 22 * smooth(.055, .085, c) + 21 * smooth(.145, .172, c) + 19 * smooth(.255, .28, c) + 7 * smooth(.02, .055, c) + 1.6 * N.n2(x * .03,
          z * .03);
      }
      case 6: return 71 + 6 * N.fbm(x * .005, z * .005, 3) + 15 * smooth(.2, .85, N.n2(x * .0042 + 14, z * .0042)) - 14 * smooth(.45, .72,
        N.n2(x * .0051 - 9, z * .0051)) + .7 * N.n2(x * .05, z * .05);
      case 7: { const r = Math.max(0, 1 - Math.abs(N.fbm(x * .0044 + 80, z * .0044, 4)) * 1.75);
        return 73 + 106 * r ** 2.4 + 12 * r * N.n2(x * .021, z * .021) + 3.5 * N.n2(x * .06, z * .06) * r; }
      case 8: return 64.6 + 2.5 * N.n2(x * .021, z * .021) + 1.7 * N.n2(x * .062, z * .062) + 7 * smooth(.45, .9, N.n2(x * .0055, z * .0055 + 30));
      case 9: {
        let h = 73 + 8 * N.fbm(x * .008, z * .008, 3) + 7 * smooth(.25, .32, N.n2(x * .015, z * .015)) + 1.5 * N.n2(x * .06, z * .06);
        for (const v of t.vul) {                                  // cone com cratera de lava e línguas descendo a encosta
          const a = x - v.x, c = z - v.z, dv = hip(a, c) + 6 * N.n2(x * .03, z * .03) + 2 * N.n2(x * .09, z * .09); if (dv > 150) continue;
            const u = Math.max(0, 1 - dv / 142);
          let g = 72 + 98 * u ** 1.75; if (dv < 25) { const beira = 72 + 98 * (1 - 25 / 142) ** 1.75;
            g = dv < 16 ? beira - 17 : lerp(beira - 17, beira + 1, smooth(16, 23, dv)); if (g < beira - 4) { o.lq = piso(beira - 4); o.lb = 9;
            } } if (g > h) h = g;
          const an = Math.atan2(c, a); for (let j = 0; j < 6; j++) { let e = an - (h01(j, 5, 0, v.s) * 6.283 + .5 * N.n2(dv * .017, j * 9 + 3));
            e -= Math.round(e / 6.2832) * 6.2832; const l = Math.abs(e) * dv, lg = 1.9 + dv * .021 + .9 * N.n2(x * .1, z * .1);
            if (dv > 21 && dv < 118 + j * 9 && l < lg + 2) { h -= 2.2 * (1 - smooth(lg, lg + 2, l)); if (l < lg) o.sl = 1; } }
        }
        return h;
      }
      case 10: {                                                  // costa: praia larga na divisa, mar aberto e ilhas no meio
        const m = o.d === 10 ? o.m : 0, mar = smooth(16, 105, m), i = N.n2(x * .0052 + 300, z * .0052) + .26 * N.n2(x * .019, z * .019) + .08 * N.n2(x * .07,
          z * .07);
        let h = lerp(66.8 + 1.2 * N.n2(x * .03, z * .03), 47 + 7 * N.fbm(x * .012, z * .012, 2) + 9 * smooth(.1, .5, N.n2(x * .02 + 7, z * .02)), mar);
          const up = smooth(.44, .62, i) * smooth(40, 120, m); if (up > 0) h = lerp(h, 67 + 22 * smooth(.6, 1.1, i) + 10 * smooth(.76, .80, i), up); return h;
      }
      case 11: { const r = 1 - Math.abs(N.fbm(x * .0075 + 60, z * .0075, 3)) * 2;
        return 74 + 6 * N.n2(x * .011, z * .011) + 34 * Math.max(0, r) ** 3 + 3 * N.n2(x * .05, z * .05); }
      case 12: {
        let h = 69 + 5 * N.fbm(x * .007, z * .007, 3) + 1.2 * N.n2(x * .04, z * .04); const p = t.pil || (t.pil = this.torres(t)); if (!p.length) return h;
          const e = 2.3 * N.n2(x * .085, z * .085) + 1.1 * N.n2(x * .21, z * .21);
        // torre: corpo a prumo, patamar no meio e saia embaixo
        for (let i = 0; i < p.length; i += 5) { const vr = p[i + 2], vy = p[i + 3], vm = p[i + 4], a = x - p[i], c = z - p[i + 1], q = a * a + c * c;
          if (q > (vr + 15) * (vr + 15)) continue; const dv = Math.sqrt(q) + e; let g = 0;
          if (dv < vr) g = vy + 3.2 * (1 - (dv / vr) * (dv / vr)) + 1.4 * N.n2(x * .09, z * .09);
            else if (dv < vr + 2.4) g = lerp(vy - 3, vy * .55 + 34, (dv - vr) / 2.4); else if (dv < vr + 5.2) g = lerp(vm, vm - 5, (dv - vr - 2.4) / 2.8);
            else if (dv < vr + 10) g = lerp(82, 68, (dv - vr - 5.2) / 4.8); if (g > h) h = g; }
        return h;
      }
      default: return 73 + 9 * N.fbm(x * .0062 - 60, z * .0062, 3) + 1 * N.n2(x * .045, z * .045) - 12 * smooth(.38, .62,
        N.n2(x * .0085, z * .0085 + 90)) + 11 * smooth(.45, .52, N.n2(x * .0066 + 44, z * .0066));
    }
  }
  torres(t) {                                                     // Pilares do Vento que tocam um ladrilho
    const L = [], G = 47, S = this.seed, zf = this.lug.find(p => p.key === 'zefira');
      for (let j = piso((t.z - 60) / G); j <= piso((t.z + 60) / G); j++) for (let i = piso((t.x - 60) / G); i <= piso((t.x + 60) / G); i++) {
      if (h01(i, 31, j, S) > .8) continue; const r = 7 + 9.5 * h01(i, 32, j, S) ** 1.4, x = (i + .27 + .46 * h01(i, 33, j, S)) * G,
        z = (j + .27 + .46 * h01(i, 34, j, S)) * G;
      let y = 104 + 82 * h01(i, 35, j, S) ** .8; if (zf && hip(zf.x - x, zf.z - z) < 125) y = Math.min(y, zf.y - 28);      // nada fura as ilhas de Zéfira
      if (this.lug.some(p => p.plano && hip(p.x - x, p.z - z) < p.plano + r + 14)) continue;
        L.push(x, z, r, y, 84 + (y - 84) * (.3 + .3 * h01(i, 36, j, S))); } return Float64Array.from(L);
  }
  // Arredores de Alvorada, compostos à mão: colinas, rio entre dois lagos, serra ao norte
  alvor(x, z, h, o, r0) {
    const N = this.b, k = smooth(330, 460, r0);
    if (k < 1) {
      let q = 71 + 3 * N.fbm(x * .0085, z * .0085, 3) + .7 * N.n2(x * .045, z * .045); for (let i = 0; i < COL.length; i += 4) {
        const a = x - COL[i], c = z - COL[i + 1], d = (a * a + c * c) * COL[i + 2]; if (d < 5) q += COL[i + 3] * Math.exp(-d); }
      const zc = 170 + 20 * Math.sin(x * .017) + 8 * Math.sin(x * .043 + 1), g = .34 * Math.cos(x * .017) + .344 * Math.cos(x * .043 + 1),
        n = 2.6 * N.n2(x * .05, z * .05); let dr = Math.abs(z - zc) / Math.sqrt(1 + g * g) + n; if (x < -250) dr += (-250 - x); if (x > 345) dr += x - 345;
      const l1 = hip((x + 246) / 1.3, z - 158) + 3 * n + 8 * N.n2(x * .02, z * .02), l2 = hip(x - 340, (z - 196) * 1.2) + 3 * n + 8 * N.n2(x * .02, z * .02),
        dl = Math.min(l1 - 46, l2 - 44);
      if (q > 67.5) q = lerp(q, 67.5, (1 - smooth(12, 46, Math.min(dr, dl + 10))) * .9); const a = Math.max(1 - smooth(6, 15, dr), 1 - smooth(-4, 13, dl));
        if (a > 0) { q = lerp(q, Math.min(q, 58.6 - 2.5 * smooth(0, -30, dl) + .6 * n), a); }
      if (k < .5) o.river = a; h = lerp(q, h, k);
    }
    const w = this.W[0] / this.ws; if (w > 0 && z < -250 && z > -640) {         // Serra da Alvorada: o fundo do quadro
      const e = Math.exp(-(((x + 40) / 330) ** 2) - (((z + 432) / 82) ** 2)); if (e > .02) {
        const r = Math.max(0, 1 - Math.abs(N.fbm(x * .0085 + 11, z * .0085, 4)) * 1.6); const s = w * e * (34 + 74 * r * r); h += s; o.serra = s; }
    }
    return h;
  }
  // Natural + lugares fixos (sem obras sorteadas nem estradas). É o que as estradas e as obras consultam.
  nat(x, z, o) {
    const t = this.tile(x >> 6, z >> 6); this.base(x, z, o, t); let h = o.f;
    for (const p of t.lug) { const d = hip(x - p.x, z - p.z), e = p.plano + p.bl; if (d >= e) continue;
      const k = smooth(p.plano, e, d + 7 * this.b.n2(x * .03, z * .03) * smooth(p.plano, p.plano + 12, d)); h = lerp(p.y + .5, h, k); if (d < p.plano) {
      o.ob = 2; o.river = 0; } else if (k < .55 && !o.ob) o.ob = 1; if (k < .75) o.sl = o.lq = 0; }
    o.f = h; return o;
  }
  colAuren(x, z, o) {
    const t = this.tile(x >> 6, z >> 6), O = t.ob || (t.ob = this.obrasTile(t)), E = t.est || (t.est = this.estTile(t)); this.nat(x, z, o); let h = o.f;
    for (const p of O) { if (p.ar) continue; const a = x - p.x, c = z - p.z, d = Math.sqrt(a * a + c * c); if (d >= p.plano + p.bl) continue;
      const k = smooth(p.plano, p.plano + p.bl, d); h = lerp(p.y + .5, h, k); if (d < p.plano) o.ob = 2; else if (k < .5 && !o.ob) o.ob = 1;
      if (k < .8) o.sl = o.lq = 0; }
    if (E.length) {
      let b2 = 1e9, k0 = 0, u0 = 0; const A = t.ea; for (let k = 0; k < A.length; k += 9) {
        const a = x - A[k], c = z - A[k + 1], dx = A[k + 2], dz = A[k + 3]; let u = (a * dx + c * dz) * A[k + 4]; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const p = a - u * dx, q = c - u * dz, d2 = p * p + q * q; if (d2 < b2) { b2 = d2; k0 = k; u0 = u; } }
      if (b2 < 900) {
        const rd = Math.sqrt(b2), ry = A[k0 + 5] + A[k0 + 6] * u0, yi = piso(ry + .5); o.rd = rd; o.ry = yi; o.ru = A[k0 + 7] + u0 * A[k0 + 8];
        if (o.ob !== 2) { const dh = h - ry; if (h < ry - 3.6 || h < SEA + .6) { if (rd < 3.6) o.pt = 1; } else if (dh > 12) { if (rd < 3.4) o.pt = 2;
          } else { const lg = 7 + Math.abs(dh) * 1.5; h = lerp(yi + .5, h, smooth(3, lg, rd)); if (rd < 6) o.sl = 0; } }
      }
    }
    o.h = piso(clamp(h, 6, 214)); return o;
  }

  // ---------- 3. obras e estradas ----------
  // Obras sorteadas: uma candidata por célula de grade e por tipo. Vale a que não encosta em lugar fixo, estrada, água ou candidata mais forte.
  tipos() {
    if (this.nas) return this.nas; const dk = DIMS[this.dim].key;
    return this.nas = Object.keys(Reg.obra).sort().filter(k => { const n = Reg.obra[k].nasce; return n &&
      (n.dims || ['auren']).includes(dk); }).map(k => { const n = Reg.obra[k].nasce, r = Reg.obra[k].r || 12;
      return { k, s: strSeed(k), r, G: Math.max(n.grade || 320, r * 2 + 8), chance: n.chance ?? .5, plano: n.aereo ? 0 : n.plano ?? Math.min(r, 14),
        ar: n.aereo || null, agua: !!n.agua, bi: n.biomas ? new Set(n.biomas.map(b => BIO[b])) : null }; });
  }
  candidata(n, gx, gz) {
    const k = 'o' + n.k + gx + ',' + gz; let c = this.memo.get(k); if (c !== undefined) return c; c = null; const S = this.seed ^ n.s;
    if (h01(gx, 1, gz, S) < n.chance) for (let t = 0; t < 6 && !c; t++) { c = this.tenta(n, gx, gz, t, S); this.cru = false; }
    this.memo.set(k, c); return c;
  }
  tenta(n, gx, gz, t, S) {                                        // uma posição dentro da célula; null se o terreno não serve
    const m = Math.min(n.r + 2, n.G / 2 - 1), eco = this.dim === DIM.eco && !n.ar, qd = v => eco ? Math.round((v - 24) / 48) * 48 + 24 : piso(v),
      x = qd(gx * n.G + m + h01(gx, 20 + t * 2, gz, S) * (n.G - 2 * m)), z = qd(gz * n.G + m + h01(gx, 21 + t * 2, gz, S) * (n.G - 2 * m)), o = this.o2,
      volta = (R, i) => [piso(x + Math.cos(i * .785) * R), piso(z + Math.sin(i * .785) * R)];
    if (this.lug.some(p => hip(p.x - x, p.z - z) < p.r + n.r + 14)) return null; let y, bl = 9;
    if (this.dim === 0) {
      if (hip(NASCE[0] - x, NASCE[1] - z) < n.r + 48 || (!n.ar && this.distEstrada(x, z) < n.r + 5)) return null; this.nat(x, z, o);
        if (n.bi && !n.bi.has(o.d)) return null; const pant = o.d === BIO.pantano; y = o.f;
      if (n.ar) { let g = y; for (let i = 0; i < 8; i++) g = Math.max(g, this.nat(...volta(n.r * .8, i), o).f);
        y = Math.max(Math.round(lerp(n.ar[0], n.ar[1], h01(gx, 4, gz, S))), Math.round(g + n.r * .9 + 10)); if (y > 214) return null; }
      else if (n.agua) y = Math.max(SEA, Math.round(y));
      else {
        if (o.lq || o.sl || y < SEA + (pant ? -3 : 1.5)) return null; let lo = 1e9, hi = 0, s = 0; for (let i = 0; i < 8; i++) {
          this.nat(...volta(Math.max(n.plano, n.r * .7), i), o); lo = Math.min(lo, o.f); hi = Math.max(hi, o.f); s += o.f; if (o.lq || o.sl) return null; }
        if (lo < SEA + (pant ? -5 : .5) || hi - lo > Math.max(10, n.r * .5)) return null; y = Math.max(SEA + 1, Math.round((s / 8 + y) / 2));
          bl = Math.max(9, (hi - lo) * 1.3);
      }
    } else {
      this.cru = true;                                            // mede o terreno sem as outras obras, senão o resultado dependeria da ordem
      this.col(x, z, o); if ((n.bi && !n.bi.has(o.d)) || (!n.ar && (o.h < 2 || o.lq))) return null;
        y = n.ar ? Math.round(lerp(n.ar[0], n.ar[1], h01(gx, 4, gz, S))) : o.h;
      if (!n.ar && !eco) for (let i = 0; i < 8; i++) { this.col(...volta(n.r * .8, i), o);
        if (this.dim === DIM.abismo ? o.h < 42 : o.h < 2 || Math.abs(o.h - y) > 5) return null; }
    }
    return { id: n.k + '@' + gx + ',' + gz, key: n.k, x, z, y, r: n.r, plano: n.plano, bl, ar: !!n.ar, seed: hash3(gx, 9, gz, S),
      pri: n.r * 65536 + (hash3(gx, 5, gz, S) & 65535), ok: undefined };
  }
  vence(c) {                                                      // sem candidata mais forte encostada
    if (c.ok !== undefined) return c.ok; c.ok = true; for (const n of this.tipos()) { const R = c.r + n.r + 8;
      for (let j = piso((c.z - R) / n.G); j <= piso((c.z + R) / n.G); j++) for (let i = piso((c.x - R) / n.G); i <= piso((c.x + R) / n.G); i++) {
      const q = this.candidata(n, i, j); if (q && q !== c && q.ar === c.ar && (q.pri > c.pri || (q.pri === c.pri && q.id > c.id)) &&
      hip(q.x - c.x, q.z - c.z) < R) return c.ok = false; } } return true;
  }
  obrasTile(t) {
    const L = []; for (const n of this.tipos()) { const R = 47 + Math.max(n.r + 9, n.plano + 40);
      for (let j = piso((t.z - R) / n.G); j <= piso((t.z + R) / n.G); j++) for (let i = piso((t.x - R) / n.G); i <= piso((t.x + R) / n.G); i++) {
      const c = this.candidata(n, i, j); if (c && hip(c.x - t.x, c.z - t.z) < R && this.vence(c)) L.push(c); } } return L;
  }
  // Estradas: rota por programação dinâmica (foge de água, encosta e altura), suavizada e com perfil de altura próprio
  porta(p, x, z) { const a = x - p.x, c = z - p.z, d = Math.abs(a) > Math.abs(c) ? [Math.sign(a), 0] : [0, Math.sign(c) || 1]; return {
    d, a: [p.x + d[0] * (p.plano ? p.plano - 6 : 30), p.z + d[1] * (p.plano ? p.plano - 6 : 30)], b: [p.x + d[0] * (p.r + 22), p.z + d[1] * (p.r + 22)] }; }
  rota(a, b, evita) {
    const L = hip(b[0] - a[0], b[1] - a[1]), n = Math.max(3, Math.round(L / 21)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, M = 9, Q = 19, P = 13,
      o = this.o2, C = new Float64Array((n + 1) * Q).fill(1e9), Hh = new Float64Array((n + 1) * Q), V = new Int8Array((n + 1) * Q); C[M] = 0;
    const pt = (i, j) => [a[0] + ux * L * i / n - uz * (j - M) * P, a[1] + uz * L * i / n + ux * (j - M) * P];
    for (let i = 0; i <= n; i++) for (let j = 0; j < Q; j++) {
      const lim = Math.min(M, i, n - i); if (Math.abs(j - M) > lim) continue; const [x, z] = pt(i, j); this.nat(piso(x), piso(z), o);
        const h = Hh[i * Q + j] = Math.max(o.f, SEA); if (!i) continue; let c = (o.f < SEA + 1 ? 24 : 0) + Math.max(0,
        h - 86) * .8 + (o.lq || o.sl ? 90 : 0) + 7 * h01(i, j, piso(a[0]), this.seed);
      for (const p of this.lug) if (!evita.includes(p.key) && p.plano && hip(p.x - x, p.z - z) < p.r + 24) c += 200; let mb = 1e9, mj = j;
        for (let q = Math.max(0, j - 2); q <= Math.min(Q - 1, j + 2); q++) { const v = C[(i - 1) * Q + q]; if (v > 1e8) continue;
        const w = v + 5 * (q - j) ** 2 + 1.5 * Math.abs(h - Hh[(i - 1) * Q + q]); if (w < mb) { mb = w; mj = q; } } C[i * Q + j] = mb + c; V[i * Q + j] = mj;
    }
    const L2 = []; for (let i = n, j = M; i >= 0; i--) { L2.push(pt(i, j)); j = V[i * Q + j]; } return L2.reverse();
  }
  estradas() {
    if (this.est) return this.est; const S = this.est = { l: [], g: new Map() }, alv = this.lug.find(p => p.key === 'alvorada'), rotas = [];
      if (!alv) return S;
    const sul = [[0, 98], [0, 128], [0, 158], [-1, 186], [6, 210], [16, 232], [14, 262], [4, 300]]; this.sul = sul; rotas.push(sul);
    const liga = (k, fim) => { const p = this.lug.find(q => q.key === k); if (!p) return; const A = this.porta(alv, p.x, p.z), Z = this.porta(p, 0, 0);
      if (A.d[1] === 1) { A.a = sul[6]; A.b = sul[7]; } rotas.push([A.a, ...this.rota(A.b, Z.b, ['alvorada', k]), ...(fim ? [Z.a] : [])]); };
    for (const k of ['hanamori', 'folhalta', 'cristalia', 'engrena', 'safira', 'zefira', 'arena_colosso']) liga(k, true);
    rotas.forEach((R, id) => {
      let P = R; for (let it = 0; it < 3; it++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]];
        Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } Q.push(P[P.length - 1]); P = Q; }
      const A = [P[0]]; let r = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = hip(b[0] - a[0], b[1] - a[1]);
        if (l < 1e-6) continue; let d = 4 - r; while (d <= l) { A.push([a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]); d += 4;
        } r = (r + l) % 4; }
      const o = this.o2, H = A.map(p => { this.nat(piso(p[0]), piso(p[1]), o); return Math.max(o.f, SEA + 2.4); }); let Y = H;
      for (let it = 0; it < 4; it++) Y = Y.map((_, i) => { let s = 0,
        w = 0; for (let k = -4; k < 5; k++) { const j = i + k; if (j < 0 || j >= Y.length) continue; const q = 5 - Math.abs(k); s += q * Y[j]; w += q;
        } return s / w; });
      for (let i = 1; i < Y.length; i++) Y[i] = clamp(Y[i], Y[i - 1] - 1.5, Y[i - 1] + 1.5);
        for (let i = Y.length - 2; i >= 0; i--) Y[i] = clamp(Y[i], Y[i + 1] - 1.5, Y[i + 1] + 1.5); Y = Y.map(v => Math.max(v, SEA + 2.4));
      for (let i = 0; i < A.length - 1; i++) { const a = A[i], b = A[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1;
        S.l.push({ x: a[0], z: a[1], y: Y[i], dx, dz, dy: Y[i + 1] - Y[i], il: 1 / q, c: Math.sqrt(q), l: i * 4, i, id }); }
    });
    const faixa_ = v => [piso((v - 30) / LAD), piso((v + 30) / LAD)];
    for (const s of S.l) { const [i0, i1] = faixa_(s.x), [j0, j1] = faixa_(s.z); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = chave(i, j); let l = S.g.get(k); if (!l) S.g.set(k, l = []); l.push(s); } }
    return S;
  }
  estTile(t) { const E = this.estradas().g.get(chave(t.tx, t.tz)) || []; t.ea = new Float64Array(E.length * 9);
    E.forEach((s, i) => t.ea.set([s.x, s.z, s.dx, s.dz, s.il, s.y, s.dy, s.l, s.c], i * 9)); return E; }
  distEstrada(x, z) {                                             // distância à estrada, até 90 blocos
    const g = this.estradas().g; let b = 90 * 90; const tx = piso(x / LAD), tz = piso(z / LAD);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const s of g.get(chave(tx + i, tz + j)) || []) {
      const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < b) b = d; } return Math.sqrt(b);
  }

  // ---------- 4. ilhas flutuantes ----------
  ilhaDe(gx, gz) {                                                // ilhas pequenas: célula de 128
    const k = 'i' + gx + ',' + gz; let c = this.memo.get(k); if (c !== undefined) return c; c = null;
      const S = this.seed ^ 0x3a7, x = piso(gx * 128 + 26 + 76 * h01(gx, 1, gz, S)), z = piso(gz * 128 + 26 + 76 * h01(gx, 2, gz, S)),
      o = this.nat(x, z, this.o2), zf = this.lug.find(p => p.key === 'zefira'), dz = zf ? hip(zf.x - x, zf.z - z) : 1e9;
    const ch = hip(x, z) < 330 ? 0 : dz < 430 ? .85 : o.d === BIO.pilares ? .7 : o.d === BIO.cristal ? .4 : .17;
    if (h01(gx, 3, gz, S) < ch) c = this.fazIlha(x, z, 7 + 11 * h01(gx, 4, gz, S) ** 1.5, hash3(gx, 6, gz, S), dz < 430); this.memo.set(k, c); return c;
  }
  ilhona(gx, gz) {                                                // ilhas grandes: célula de 512
    const k = 'I' + gx + ',' + gz; let c = this.memo.get(k); if (c !== undefined) return c; c = null;
      const S = this.seed ^ 0x51d, x = piso(gx * 512 + 90 + 332 * h01(gx, 1, gz, S)), z = piso(gz * 512 + 90 + 332 * h01(gx, 2, gz, S));
    if (h01(gx, 3, gz, S) < .5 && hip(x, z) > 380) c = this.fazIlha(x, z, 24 + 20 * h01(gx, 4, gz, S), hash3(gx, 6, gz, S), false); this.memo.set(k, c);
      return c;
  }
  fazIlha(x, z, r, s, zef) {
    const o = this.o2; let g = 0; for (let i = 0; i < 9; i++) { const q = i ? r * 1.1 : 0;
      this.nat(piso(x + Math.cos(i * .785) * q), piso(z + Math.sin(i * .785) * q), o); if (o.f > g) g = o.f;
      } const base = g + r * 1.05 + 16, y = piso(Math.max(base, lerp(142, r > 22 ? 188 : 204, h01(s, 1, 0, 5)))); if (y > 212) return null;
    for (const p of this.lug) if (p.aereo && hip(p.x - x, p.z - z) < p.r + r + 8) return null;
    const an = h01(s, 2, 0, 5) * 6.283, I_ = { x, z, y, r, s, an, ux: Math.cos(an), uz: Math.sin(an), tema: h01(s, 3, 0, 5) * 5 | 0, fx: 0, fz: 0, fy: -1,
      agua: r > 10.5 && h01(s, 4, 0, 5) < .8 };
    if (I_.agua) { const fx = I_.fx = piso(x + I_.ux * (r + 1)), fz = I_.fz = piso(z + I_.uz * (r + 1)); this.nat(fx, fz, o); I_.fy = piso(o.f);
      if (o.ob || o.lq || o.sl || this.distEstrada(fx, fz) < 14) I_.agua = false; } return I_;
  }
  fixasIlhas() { return this.ifx || (this.ifx = [[-104, 128, 66, 21, 0], [118, 166, 96, 14, 1], [74, 190, -178, 30, 2], [-206, 176, -74, 17, 1],
    [232, 158, 204, 24, 0], [-150, 196, 230, 12, 3], [-34, 204, 20, 9, 0]].map(([x, y, z, r, tema], i) => {
    const q = hip(x, z) < 118 + r ? 150 : 0, a = Math.max(y, q), I_ = this.fazIlha(x, z, r, hash3(i, 77, 5, this.seed), false); if (!I_) return null;
    I_.y = Math.max(a, 140); I_.tema = tema; return I_; }).filter(Boolean)); }
  // A cascata de uma ilha não pode cair em cima de uma obra sorteada
  secaSobreObra(q) {
    if (q.ql) return; q.ql = 1; if (!q.agua) return; const t = this.tile(q.fx >> 6, q.fz >> 6), O = t.ob || (t.ob = this.obrasTile(t));
    if (O.some(p => !p.ar && hip(p.x - q.fx, p.z - q.fz) < Math.max(p.r || 0, p.plano || 0) + 5)) q.agua = false;
  }
  todasIlhas(x, z, R) { const L = this.listaIlhas(x, z, R); for (const q of L) this.secaSobreObra(q); return L; }
  listaIlhas(x, z, R) {                                           // todas as ilhas cujo centro está a menos de R
    const L = []; if (this.dim !== 0) return L; for (const q of this.fixasIlhas()) if (hip(q.x - x, q.z - z) < R) L.push(q); const G = [];
    for (let j = piso((z - R - 80) / 512); j <= piso((z + R + 80) / 512); j++) for (let i = piso((x - R - 80) / 512); i <= piso((x + R + 80) / 512); i++) {
      const q = this.ilhona(i, j); if (q) { G.push(q); if (hip(q.x - x, q.z - z) < R) L.push(q); } }
    for (let j = piso((z - R) / 128); j <= piso((z + R) / 128); j++) for (let i = piso((x - R) / 128); i <= piso((x + R) / 128); i++) {
      const q = this.ilhaDe(i, j); if (q && hip(q.x - x, q.z - z) < R && !G.some(g => hip(g.x - q.x, g.z - q.z) < g.r + q.r + 10) &&
      !this.obraAerea(q)) L.push(q); } return L;
  }
  obraAerea(q) { if (q.oa !== undefined) return q.oa; const t = this.tile(q.x >> 6, q.z >> 6), L = t.ob || (t.ob = this.obrasTile(t));
    return q.oa = L.some(p => p.ar && Math.abs(p.y - q.y) < p.r + q.r + 24 && hip(p.x - q.x, p.z - q.z) < p.r + q.r + 8); }
  // Perfil de uma ilha numa coluna: devolve e (0 centro … 1 beira) e guarda topo e fundo em this.iy/this.ib
  perfil(q, x, z) {
    const N = this.b, dx = x - q.x, dz = z - q.z, d = hip(dx, dz); if (d > q.r * 1.32 + 2) return 9;
      const g = q.s % 997, e = d / q.r + .20 * N.n2(x * .042 + g, z * .042) + .08 * N.n2(x * .13, z * .13 + g); if (e >= 1) return e;
    const f = 1 - e; this.iy = piso(q.y + Math.min(3.2, q.r * .14) * smooth(0, .8, f) + 1.3 * N.n2(x * .06 + g, z * .06));
      const p = q.r * (.82 * f ** .62 + .42 * f ** 2.4) + 3 * Math.max(0, N.n2(x * .16, z * .16 + g)) * smooth(0, .3, f) + .8;
      this.ib = piso(Math.min(q.y, this.iy) - p); return e;
  }
  carimbaIlha(B, tint, X0, Z0, HM, q) {
    const S = q.s, gi = 9;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = X0 + x, wz = Z0 + z, dx = wx - q.x, dz = wz - q.z; if (Math.abs(dx) > q.r * 1.35 + 5 || Math.abs(dz) > q.r * 1.35 + 5) continue;
        const c = z << 4 | x, u = dx * q.ux + dz * q.uz, v = -dx * q.uz + dz * q.ux, e = this.perfil(q, wx, wz), r = h01(wx, 61, wz, S);
      if (e < 1) {
        let y1 = this.iy; const y0 = this.ib, ag = q.agua && (hip(u - q.r * .3, v) < q.r * .24 + 1.4 * (r - .5) || (u > q.r * .3 && Math.abs(v) < 1.6));
          if (q.agua && u > 0 && Math.abs(v) < q.r * .5) y1 = Math.min(y1, q.y + 1); if (ag) y1 = q.y;
        for (let y = Math.max(2, y0); y <= y1; y++) { const p = y1 - y; B[y << 8 | c] = p === 0 ? (ag ? 8 : I.capim_ceu) : ag && p === 1 ? 4 : p < 3 &&
          y1 - y0 > 4 ? 2 : h01(wx, y, wz, S) < .06 ? I.rocha_musgo : I.pedra_ceu; }
        if (r < .05 && y0 > 6 && e > .3) { const n = 2 + (h01(wx, 62, wz, S) * 7 | 0);
          for (let k = 1; k <= n; k++) if (B[y0 - k << 8 | c] === 0) B[y0 - k << 8 | c] = I.folha;
          } else if (r > .985 && y0 > 6) B[y0 << 8 | c] = [I.cristal_azul, I.cristal_rosa, I.cristal_verde][S % 3];
        if (!ag && B[y1 + 1 << 8 | c] === 0) { const f = this.b.n2(wx * .09 + S % 99, wz * .09), w = h01(wx, 63, wz, S);
          B[y1 + 1 << 8 | c] = f > .12 && r < .5 ? [I.flor_branca, I.flor_azul, I.lavanda, I.lirio_lua, I.flor_amarela][q.tema] : w < .2 ? I.relva_alta : 0; }
        if (e <= .55) tint[c] = tint[c] & 240 | gi;
      } else if (q.agua && u > q.r * .5 && Math.abs(v) < 1.7 && hip(dx, dz) < q.r * 1.3 + 3 && this.beira(q, wx, wz)) {
        for (let y = HM[c] + 1; y <= q.y; y++) { const i = y << 8 | c; if ((B[i] === 0 || planta_(B[i])) &&
        (Math.abs(v) < .8 || y > q.y - 5 || h01(wx, y >> 2, wz, S) < .66)) B[i] = 8; } }
      if (q.agua && q.fy > SEA) { const d = hip(wx - q.fx, wz - q.fz) + r; if (d < 4.6 && Math.abs(HM[c] - q.fy) < 3 && HM[c] >= q.fy) {
        for (let y = q.fy + 1; y <= HM[c]; y++) if (B[y << 8 | c] !== 8) B[y << 8 | c] = 0; B[q.fy << 8 | c] = d < 3.6 ? 8 : 4; B[q.fy - 1 << 8 | c] = 4;
        if (d >= 3.6) B[q.fy << 8 | c] = HM[c] === q.fy ? B[q.fy << 8 | c] : 4; } }
    }
  }
  beira(q, x, z) { return this.perfil(q, x - Math.round(q.ux), z - Math.round(q.uz)) < 1 ||
    this.perfil(q, x - Math.round(q.ux * 2), z - Math.round(q.uz * 2)) < 1; }

  // ---------- 5. o que nasce em cada chunk ----------
  // Lista pura de árvores, pedras e afins com centro neste chunk; os vizinhos a recalculam igual. Alcance máximo: 16 blocos.
  coisas(cx, cz) {
    const k = chave(cx, cz), had = this.fc.get(k); if (had) return had; if (this.fc.size > 3000) this.fc.clear();
      const L = this.dim === 0 ? this.coisasAuren(cx, cz) : this.dim === DIM.abismo ? this.coisasAbismo(cx, cz) : this.dim === DIM.astral
      ? this.coisasAstral(cx, cz) : []; this.fc.set(k, L); return L;
  }
  grandes(cx, cz) {                                               // uma candidata grande por chunk
    const k = 'g' + cx + ',' + cz; let g = this.memo.get(k); if (g !== undefined) return g; g = null;
      const S = this.seed, x = cx * 16 + 2 + piso(12 * h01(cx, 41, cz, S)), z = cz * 16 + 2 + piso(12 * h01(cx, 42, cz, S)), o = this.col(x, z, this.o1),
      p = h01(cx, 43, cz, S), v = h01(cx, 44, cz, S), h = o.h, mata = this.mata(x, z), r0 = hip(x, z), rd = o.rd;
    let t = null; if (!o.ob && !o.pt && !o.sl && !o.lq && rd > 7 && (h > SEA || o.d === 10 || o.d === 8)) switch (o.d) {
      case 0: if (this.vista(x, z, 13)) break; if (p < .05 + .30 * mata) t = v < .82 ? 'carvalhao' : 'cerejeirona'; else if (p > .985) t = 'pedrao'; break;
      case 1: t = p < .62 ? 'cerejeirona' : p > .95 ? 'pedrao' : null; break;
      case 2: t = p < .46 ? 'lumezona' : p < .62 ? 'cogumelao' : null; break;
      case 3: t = p < .52 ? (v < .6 ? 'bordao_r' : 'bordao_d') : p > .94 ? 'pedrao' : null; break;
      case 4: t = h > SEA + 6 && p < .035 ? 'arco' : p < .06 ? 'costela' : null; break;
      case 5: t = p < .10 ? 'arco' : p < .24 ? 'totem' : null; break;
      case 6: t = p < .16 + .4 * mata ? 'pinheirao' : p > .97 ? 'pedrao' : null; break;
      case 7: t = p < .24 ? 'agulha' : p > .93 ? 'pedrao' : null; break;
      case 8: t = h < SEA + 5 && p < .24 ? 'mangue' : null; break;
      case 9: t = p < .16 ? 'presa' : null; break;
      case 10: t = h < SEA - 2 ? (p < .035 ? 'arco' : null) : h > SEA + 7 && p < .3 ? 'carvalhao' : null; break;
      case 11: t = p < .34 ? 'espinhao' : null; break;
      case 12: t = h < 84 && p < .22 ? 'carvalhao' : h < 84 && p < .3 ? 'cerejeirona' : null; break;
      case 13: t = p < .30 ? 'pinaculo' : p < .36 ? 'astralona' : p < .42 ? 'cerejeirona' : null; break;
    }
    if (t) { const e = t === 'arco' ? 2 : 3, a = this.nat(x + e, z, this.o1).f, b = this.nat(x - e, z, this.o1).f, c = this.nat(x, z + e, this.o1).f,
      d = this.nat(x, z - e, this.o1).f; if (Math.max(a, b, c, d) - Math.min(a, b, c, d) < (t === 'pedrao' || t === 'agulha' ? 14 : 6.5) &&
      !this.pertoObra(x, z, 7)) g = { t, x, y: h, z, s: hash3(cx, 45, cz, S), R: 16, g: t === 'pedrao' ? 4 : 5.5 }; }
    this.memo.set(k, g); return g;
  }
  // Cone de vista entre o campo do começo e Alvorada: ali nada alto nasce (f = folga)
  vista(x, z, f) { return z > 112 && z < 262 && Math.abs(x - 3) < f + 16 + Math.max(0, 236 - z) * .30; }
  // 0 clareira … 1 mata fechada
  mata(x, z) { return smooth(-.12, .55, this.b.n2(x * .0085 + 21, z * .0085 - 60) + .3 * this.b.n2(x * .031, z * .031)); }
  pertoObra(x, z, f) { const t = this.tile(x >> 6, z >> 6); for (const p of t.ob || (t.ob = this.obrasTile(t))) if (!p.ar &&
    hip(p.x - x, p.z - z) < Math.max(p.plano + 2, p.r * .8) + f) return true; for (const p of t.lug) if (hip(p.x - x, p.z - z) < p.r + f - 2) return true;
    return false; }
  coisasAuren(cx, cz) {
    const L = [], S = this.seed, o = this.o1, G = [], K = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const q = this.queda(cx + i, cz + j); if (q) { K.push(q); if (!i && !j) L.push(q); } }
    const molha = (x, z) => K.some(q => hip(q.x + q.dx * 2 - x, q.z + q.dz * 2 - z) < 9 || hip(q.x - q.dx * 4 - x, q.z - q.dz * 4 - z) < 5);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const g = this.grandes(cx + i, cz + j); if (g) { G.push(g);
      if (!i && !j && !molha(g.x, g.z)) L.push(g); } }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const gx = cx * 3 + i, gz = cz * 3 + j, p = h01(gx, 51, gz, S), x = cx * 16 + (i * 16 / 3 | 0) + 1 + piso(4 * h01(gx, 52, gz, S)),
        z = cz * 16 + (j * 16 / 3 | 0) + 1 + piso(4 * h01(gx, 53, gz, S)); if (p > .62) continue;
        if (G.some(g => (g.x - x) ** 2 + (g.z - z) ** 2 < g.g * g.g) || molha(x, z)) continue;
      const m = this.mata(x, z); this.col(x, z, o); const h = o.h, v = h01(gx, 54, gz, S), beira = h <= SEA + 2, r0 = hip(x, z);
        if (o.ob || o.pt || o.sl || o.lq || o.rd < 4.5 || (h <= SEA && o.d !== 8) || (h < SEA - 2)) continue; let t = null;
      switch (o.d) {
        case 0: if (this.vista(x, z, 6)) break; if (o.serra > 26) { t = h < 118 && p < .34 ? 'pinheiro_v' : null; break; }
          t = beira && p < .16 ? 'salgueiro' : p < .015 + .46 * m ** 1.5
            ? (v < .56 ? 'carvalho' : v < .80 ? 'betula' : v < .88 ? 'cerejeira' : v < .93 ? 'bordo_d' : 'arbusto') : p > .60 ? 'pedra' : null; break;
        case 1: t = p < .16 + .26 * m ? (v < .74 ? 'cerejeira' : v < .87 ? 'pinho' : v < .95 ? 'arbusto' : 'bordo_r') : p > .60 ? 'pedra' : null; break;
        case 2: t = p < .06 + .26 * m ? (v < .30 ? 'lumezinha' : v < .72 ? 'alta' : v < .90 ? 'cogumelao_p' : 'arbusto') : null; break;
        case 3: t = p < .22 + .30 * m ? (v < .40 ? 'bordo_r' : v < .74 ? 'bordo_d' : v < .88 ? 'betula' : v < .96 ? 'arbusto_r' : 'pinheiro_v') : p > .60
          ? 'pedra' : null; break;
        case 4: t = h <= SEA + 3 ? (p < .13 ? 'palmeira' : p < .18 ? 'arbusto' : null) : p < .022 ? 'cacto' : p > .612 ? 'pedra' : null; break;
        case 5: t = beira && p < .3 ? (v < .6 ? 'palmeira' : 'arbusto') : p < .06 ? 'cacto' : p < .11 ? 'torta' : p > .59 ? 'pedra' : null; break;
        case 6: t = p < .05 + .46 * m ? (v < .86 ? 'pinheiro_n' : 'betula') : p > .60 ? 'pedra' : null; break;
        case 7: t = h < 100 && p < .16 ? 'pinheiro_n' : p < .20 ? 'agulhinha' : p > .60 ? 'pedra' : null; break;
        case 8: t = p < .05 + .12 * m ? (v < .56 ? 'mangue_p' : v < .74 ? 'fungo_p' : v < .9 ? 'morta' : 'salgueiro') : null; break;
        case 9: t = p < .06 ? 'morta' : p > .585 ? 'pedra_b' : null; break;
        case 10: t = h < SEA + 8 ? (p < .13 ? 'palmeira' : p < .16 ? 'arbusto' : p > .61 ? 'pedra' : null) : p < .34
          ? (v < .5 ? 'palmeira' : v < .8 ? 'carvalho' : 'arbusto') : null; break;
        case 11: t = p < .17 + .12 * m ? 'umbral' : p < .30 ? 'espinhinho' : p > .60 ? 'pedra_b' : null; break;
        case 12: t = h > 84 ? (p < .40 ? (v < .62 ? 'pinho' : v < .82 ? 'carvalho_p' : 'arbusto') : null) : p < .20 + .2 * m
          ? (v < .5 ? 'carvalho' : v < .75 ? 'alta' : v < .85 ? 'cerejeira' : 'arbusto') : p > .59 ? 'pedra' : null; break;
        case 13: t = p < .02 + .10 * m ? (v < .5 ? 'astral' : v < .8 ? 'cerejeira' : 'betula') : p > .52 ? 'cristalzinho' : null; break;
      }
      if (t && !this.pertoObra(x, z, 3)) L.push({ t, x, y: h, z, s: hash3(gx, 55, gz, S), R: 10 });
    }
    // árvores de assinatura que emolduram a vista do começo
    if (Math.abs(cx) < 5 && cz > 8 && cz < 18) for (const [t, x, z, s] of [['cerejeirona', -21, 219, 11], ['cerejeirona', 27, 246, 23],
      ['carvalhao', -40, 250, 31], ['cerejeira', 34, 218, 41], ['cerejeira', -9, 262, 53], ['salgueiro', 49, 193, 61],
      ['salgueiro', -46, 186, 71]]) if (x >> 4 === cx && z >> 4 === cz) { this.col(x, z, o); if (o.h > SEA && o.rd > 4) L.push({
      t, x, y: o.h, z, s, R: 14 }); }
    // postes, cercas e marcos de estrada
    const t = this.tile((cx * 16) >> 6, (cz * 16) >> 6); for (const s of t.est || (t.est = this.estTile(t))) {
      const q = hash3(s.i, 70, s.id, S), lado = q & 1 ? 1 : -1, il = 1 / s.c, px = -s.dz * il * lado, pz = s.dx * il * lado;
        if (s.i % 6 !== 2 && (s.i + 3) % 9) continue; const x = piso(s.x + px * 3.9), z = piso(s.z + pz * 3.9); if (x >> 4 !== cx || z >> 4 !== cz) continue;
        this.col(x, z, o); if (o.ob === 2 || o.pt || o.h <= SEA || Math.abs(o.h - o.ry) > 2) continue;
      if (s.i % 6 === 2 && q % 100 < 74) L.push({ t: 'poste', x, y: o.h, z, s: q, R: 2, d: o.d });
        else if (q % 100 < 30) L.push({ t: 'cerca', x, y: o.h, z, s: q, R: 7, ax: Math.abs(s.dx) > Math.abs(s.dz) ? 1 : 0, d: o.d });
    }
    // árvores das ilhas flutuantes
    for (const q of this.ilhasChunk(cx, cz)) { const n = q.r < 10 ? 2 : Math.round(q.r * q.r / 52); for (let i = 0; i < n; i++) {
      const a = h01(i, 81, 0, q.s) * 6.283, d = Math.sqrt(h01(i, 82, 0, q.s)) * q.r * .72, x = piso(q.x + Math.cos(a) * d), z = piso(q.z + Math.sin(a) * d);
      if (x >> 4 !== cx || z >> 4 !== cz || this.perfil(q, x, z) > .8) continue;
      const dx = x - q.x, dz = z - q.z, u = dx * q.ux + dz * q.uz, v = -dx * q.uz + dz * q.ux; if (q.agua && u > 0 && Math.abs(v) < q.r * .3 + 1) continue;
      const w = h01(i, 83, 0, q.s);
      L.push({ t: [w < .25 && q.r > 16 ? 'cerejeirona' : 'cerejeira', w < .22 && q.r > 16 ? 'carvalhao' : w < .7 ? 'carvalho' : 'betula',
        w < .7 ? 'pinho' : 'pedra', w < .5 ? 'astral' : 'cristalzinho', w < .5 ? 'bordo_d' : 'bordo_r'][q.tema], x, y: this.iy, z, s: hash3(i, 84, 0, q.s),
        R: 14, ar: 1 }); } }
    return L;
  }
  ilhasChunk(cx, cz) { const X = cx * 16 + 8, Z = cz * 16 + 8, t = this.tile(X >> 6, Z >> 6);
    return (t.il || (t.il = this.todasIlhas(t.x, t.z, 118))).filter(q => Math.abs(q.x - X) < q.r * 1.35 + 14 && Math.abs(q.z - Z) < q.r * 1.35 + 14); }
  // Cachoeiras: procura um degrau alto e derrama água dele até embaixo
  queda(cx, cz) {
    const k = 'w' + cx + ',' + cz; let q = this.memo.get(k); if (q !== undefined) return q; q = this.achaQueda(cx, cz); this.memo.set(k, q); return q;
  }
  achaQueda(cx, cz) {
    const S = this.seed, o = this.o1, t = { t: 'queda', x: 0, y: 0, z: 0, b: 0, dx: 0, dz: 0, s: S, R: 13, L: null },
      bom = () => !o.ob && o.rd > 8 && !o.sl && !o.lq;
    for (let i = 0; i < 3; i++) {
      const x = cx * 16 + 1 + piso(14 * h01(cx, 91 + i, cz, S)), z = cz * 16 + 1 + piso(14 * h01(cx, 94 + i, cz, S)); this.col(x, z, o);
        const d = o.d, h = o.h; if (h < 80 || !bom() || ![0, 1, 2, 3, 5, 12, 13].includes(d) ||
        h01(cx, 97 + i, cz, S) > (d === 12 ? .55 : d === 5 ? .2 : .9)) continue;
      const k = hash3(cx, 100 + i, cz, S) & 3; for (let w = 0; w < 4; w++) {
        const [dx, dz] = DIR4[k + w & 3]; let y = h, e = 0; for (let n = 1; n < 8; n++) { this.col(x + dx * n, z + dz * n, o); if (!bom()) break;
          if (o.h < y - 10) { e = n; break; } y = o.h; } if (!e) continue;
        t.x = x + dx * e; t.z = z + dz * e; t.y = y; t.dx = dx; t.dz = dz; if (this.derrama(t)) return t;
      }
    } return null;
  }
  // Desenha a água de uma cachoeira a partir das alturas em volta: canal, lençol que desce degrau por degrau e poço sem beira vazada
  derrama(f) {
    const o = this.o1, { x, z, y, dx, dz } = f, G = new Int16Array(15 * 13), g = (n, w) => G[(n + 5) * 13 + w + 6], px = (n, w) => x + dx * (n - 1) - dz * w,
      pz = (n, w) => z + dz * (n - 1) + dx * w, L = f.L = [], poe = (n, w, y0, y1, id) => { if (y1 >= y0) L.push(px(n, w), pz(n, w), y0, y1, id); };
    for (let n = -5; n < 10; n++) for (let w = -6; w < 7; w++) { this.col(px(n, w), pz(n, w), o); G[(n + 5) * 13 + w + 6] = o.h;
      if (o.ob === 2 && Math.abs(w) < 4) return false; }
    const canal = (n, w) => n > -4 && g(n, w) >= y && g(n, w) <= y + 3 && g(n - 1, w) >= y && g(n, w - 1) >= y && g(n, w + 1) >= y;
      if (g(0, 0) !== y) return false; let nb = 1, b = 999;
    for (let w = -1; w < 2; w++) {
      if (g(0, w) < y || g(0, w) > y + 3) continue; for (let n = 0; n > -4; n--) { if (n && !canal(n, w)) break; poe(n, w, y + 1, g(n, w) + 3, 0);
        poe(n, w, y, y, 8); }
      let lv = y; for (let n = 1; n < 8; n++) { const q = g(n, w); if (q > lv) break; if (q < lv) { poe(n, w, q + 1, lv, 8);
        if (n > 1) poe(n - 1, w, lv, lv, 8); lv = q; if (!w) nb = n; } if (lv <= SEA) break; } if (!w) b = lv;
    }
    f.b = b; if (y - b < 9) return false; if (b > SEA) for (let n = Math.max(1, nb - 3); n < Math.min(9, nb + 6); n++) for (let w = -5; w < 6; w++) {
      const d = hip(n - nb - 1.2, w) + .7 * h01(px(n, w), 9, pz(n, w), 3), q = g(n, w); if (d > 4.6 || q < b || q > b + 3) continue;
      const cheio = d < 3.7 && g(n - 1, w) >= b && g(n + 1, w) >= b && g(n, w - 1) >= b && g(n, w + 1) >= b; if (q > b && !cheio) continue;
      if (n > nb || w * w > 1) poe(n, w, b + 1, q + 3, 0); poe(n, w, b, b, cheio ? 8 : 4); if (cheio) poe(n, w, b - 1, b - 1, 4); }
    return true;
  }

  // ---------- 6. chunk de Auren ----------
  // Grade 5×5 a cada 4 blocos: dois ruídos de túnel e um de salão
  malhaCaverna(cx, cz, ny) {
    const n = 25 * ny * 3; if (!this.mc || this.mc.length < n) this.mc = new Float32Array(Math.max(n, 25 * 56 * 3)); const L = this.mc, C = this.c; let i = 0;
    // salões só existem abaixo de y 58
    for (let y = 0; y < ny; y++) for (let z = 0; z < 5; z++) for (let x = 0; x < 5; x++) { const X = cx * 16 + x * 4, Y = y * 4, Z = cz * 16 + z * 4;
      L[i++] = C.n3(X * .0165, Y * .027, Z * .0165); L[i++] = C.n3(X * .0165 + 60, Y * .027 + 30, Z * .0165 - 80);
      L[i++] = y < 16 ? C.n3(X * .0105 - 40, Y * .021, Z * .0105 + 17) : 0; }
    return L;
  }
  // Colunas do chunk com uma de borda: alturas em this.H18, colunas de dentro em this.q
  colunas18(X0, Z0, tint) {
    const S = this.seed, N = this.b, o = this.oc || (this.oc = this.newCol()), H = this.H18 || (this.H18 = new Int16Array(324)),
      HM = this.hm || (this.hm = new Int16Array(256)), Q = this.q || (this.q = Array.from({ length: 256 }, () => this.newCol())); let mx = 0;
    for (let z = -1; z < 17; z++) for (let x = -1; x < 17; x++) {
      const dentro = x >= 0 && x < 16 && z >= 0 && z < 16, c = z << 4 | x, q = dentro ? Q[c] : o, wx = X0 + x, wz = Z0 + z; this.colAuren(wx, wz, q);
        H[(z + 1) * 18 + x + 1] = q.h; if (!dentro) continue; HM[c] = q.h; if (q.h > mx) mx = q.h; tint[c] = q.gt | q.wt << 4;
      // na divisa, o bioma do chão entra em manchas
      q.bd = q.d; if (q.m < TRANS) { const W = this.W, bs = this.tt.bs; let u = clamp(.5 + .46 * N.n2(wx * .055, wz * .055) + .2 * N.n2(wx * .16,
        wz * .16) + .1 * (h01(wx, 3, wz, S) - .5), 0, .999) * this.ws; for (let i = 0; i < bs.length; i++) { u -= W[bs[i]]; if (u < 0) { q.bd = bs[i]; break;
        } } }
    } return mx;
  }
  // Enche uma coluna de rocha, terra e chão conforme o bioma
  coluna(B, c, q, wx, wz, mn) {
      const S = this.seed, N = this.b, h = q.h, d = q.bd, r = h01(wx, 4, wz, S), desn = h - mn; q.des = desn;
      // T topo, U logo abaixo (nU camadas), R rocha
      let T = 3, U = 2, nU = 3, R = 1; const ing = desn > 3, f1 = N.n2(wx * .05, wz * .05), praia = h <= SEA + 1 + (f1 > .2 ? 1 : 0) && !q.ob;
      switch (d) {
        case 0: if (q.serra > 20) { const nev = 116 + 7 * f1; if (h > nev && desn < 6) { T = 10; U = 10; nU = 2; } else if (ing || h > 104 + 6 * f1) {
          T = r < .3 ? 20 : 1; U = 1; } } else if (desn > 4) T = U = r < .4 ? 20 : 1; else if (praia) { T = 4; U = 4; } break;
        case 1: if (desn > 4) { T = 3; U = r < .5 ? 20 : 1; } else if (desn > 2) U = r < .5 ? 20 : 1; else if (praia) T = U = f1 > 0 ? 4 : 17; break;
        case 2: if (desn > 4) T = U = 20; else if (desn > 2) U = 20; else if (!praia && f1 > .25) T = 19; else if (h < SEA) T = 18; R = 1; break;
        case 3: if (desn > 4) T = U = r < .3 ? 20 : 1; else if (desn > 2) U = 1; else if (praia) T = U = 17; else if (f1 > .5) T = 2; break;
        case 4: T = U = 4; nU = 9; R = -1; break;
        case 5: R = -1; nU = 0; if (praia) { T = U = 4; nU = 2; } else if (desn < 3) { const g = N.n2(wx * .035 + 9, wz * .035); if (h < 78 && g > -.1) {
          T = 3; U = 2; nU = 2; } else if (g > .15) { T = 3; U = 2; nU = 1; } else if (g < -.3) { T = 4; nU = 1; U = 4; } else T = -1; } else T = -1; break;
        case 6: T = desn > 3 ? 1 : f1 > .32 ? 10 : 13; U = desn > 2 ? 1 : 2; if (h < SEA) { T = U = 17; } break;
        case 7: if (ing && r < .85) { T = 1; U = 1; if (desn > 6 && f1 > .1) T = U = 12; } else { T = 10; U = f1 > .3 ? 12 : 10; nU = 4;
          } if (h < SEA) T = U = 17; break;
        case 8: T = h < SEA ? 31 : h === SEA || f1 > .3 ? (r < .7 ? 31 : 19) : f1 < -.35 ? 19 : 3; U = 31; break;
        case 9: T = U = f1 > .3 ? 15 : 14; R = 14; if (q.sl) T = 9; else if (N.n2(wx * .11, wz * .11) > .72) T = 16; break;
        case 10: if (h <= SEA + 5 + 2 * f1) { T = U = 4; nU = 5; } else if (ing) { T = U = 7; } if (h < SEA - 9 && f1 > .2) T = 17;
          R = h > SEA + 4 && ing ? 7 : 1; break;
        case 11: T = ing ? (r < .5 ? 14 : 16) : 22; U = ing ? 14 : 21; R = 14; if (h < SEA) T = 21; break;
        case 12: if (ing) { T = h > 82 && r < .45 ? 3 : r < .6 ? 20 : 1; U = r < .3 ? 20 : 1; } else if (praia) T = U = 17; R = 1; break;
        default: R = 24; if (ing) T = U = r < .4 ? 27 : 24; else if (h < SEA) T = U = f1 > 0 ? 24 : 4; else if (f1 > .18) { T = 23; U = 24; } break;
      }
      if (q.ob && q.sl) q.sl = 0; if (q.lq) { T = U = r < .3 ? 16 : 14; R = 14; }
      const fx = (4 * N.n2(wx * .011, wz * .011) | 0) + 128, fund = 13 + 4 * f1, est = d === 5;
      B[c] = 25; B[256 | c] = r > .5 ? 25 : 14; { const y1 = h - nU, yb = Math.min(y1, piso(fund) + 1), yf = R < 0 ? Math.min(y1, est ? 35 : 41) : y1,
        rb = R > 0 ? R : 1; let y = 2; for (; y < yb; y++) B[y << 8 | c] = 14; for (; y < yf; y++) B[y << 8 | c] = rb;
        if (R < 0) for (; y < y1; y++) B[y << 8 | c] = est || h - y > 14 ? CAMADAS[(y + fx) & 127] : 7; for (; y < h; y++) B[y << 8 | c] = U;
        B[h << 8 | c] = T < 0 ? CAMADAS[(h + fx) & 127] : T; }
      if (d === 5 || d === 4 || desn < 3) ; else if (d === 12) for (let y = mn + 1; y < h; y++) if (h01(wx, y >> 2, wz,
        S) < .20) B[y << 8 | c] = h01(wx >> 1, y >> 1, wz >> 1, S) < .32 ? 19 : 20;
      if (T === 9) for (let y = Math.max(mn, h - 6); y < h; y++) B[y << 8 | c] = 9;
      // estrada no chão
      if (q.rd < 3.2 && !q.pt && h > SEA) { const e = q.rd + .9 * f1; if (e < 2.5) B[h << 8 | c] = r < .035 ? 17 : I.caminho;
        else if (e < 3 && r < .5) B[h << 8 | c] = I.caminho; }
  }
  // Túneis, salões, lagos e mares de lava de uma coluna. Guarda os pisos em this.solos
  cavar(B, c, q, wx, wz, mn, L, ny) {
      const x = c & 15, z = c >> 4, h = q.h, d = q.bd, N = this.b, P0 = this.p0, P1 = this.p1, P2 = this.p2, solo = this.solos; let ns = this.ns;
      const X = x >> 2, Z = z >> 2, ax = (x & 3) / 4, az = (z & 3) / 4, k0 = (Z * 5 + X) * 3, mxy = Math.min(ny, (h >> 2) + 2);
      for (let y = 0; y < mxy; y++) { const a = y * 75 + k0, w00 = (1 - ax) * (1 - az), w10 = ax * (1 - az), w01 = (1 - ax) * az, w11 = ax * az;
        P0[y] = L[a] * w00 + L[a + 3] * w10 + L[a + 15] * w01 + L[a + 18] * w11; P1[y] = L[a + 1] * w00 + L[a + 4] * w10 + L[a + 16] * w01 + L[a + 19] * w11;
        P2[y] = y < 16 ? L[a + 2] * w00 + L[a + 5] * w10 + L[a + 17] * w01 + L[a + 20] * w11 : 0; }
      const aberto = !q.ob && q.rd > 9 && !q.sl && !q.lq && h > SEA + 6 && mn > SEA + 4 && d !== 4 && hip(wx - NASCE[0], wz - NASCE[1]) > 50 &&
        N.n2(wx * .0105 + 71, wz * .0105) > .30, teto = aberto ? h : h - (q.ob === 2 ? 11 : h <= SEA + 6 ? 9 : 6),
        bacia = N.n2(wx * .0072 - 13, wz * .0072 + 5), muro = Math.abs(bacia - .05) < .035 || Math.abs(bacia + .42) < .035; let ant = false;
      for (let y = Math.min(teto, (mxy - 1) * 4 - 1); y > 1; y--) {
        const Y = y >> 2; if ((y & 3) === 3 && !ant) {             // o ruído é linear entre os níveis: dá para saber que o trecho inteiro é maciço
          const a0 = P0[Y], a1 = P0[Y + 1], b0 = P1[Y], b1 = P1[Y + 1]; if (P2[Y] < .5 && P2[Y + 1] < .5 &&
            ((a0 * a1 > 0 && (a0 > .112 || a0 < -.112) && (a1 > .112 || a1 < -.112)) ||
            (b0 * b1 > 0 && (b0 > .112 || b0 < -.112) && (b1 > .112 || b1 < -.112)))) { y -= 3; continue; } }
        const v = (y & 3) / 4, a = P0[Y] + (P0[Y + 1] - P0[Y]) * v, b = P1[Y] + (P1[Y + 1] - P1[Y]) * v, s = P2[Y] + (P2[Y + 1] - P2[Y]) * v, p = h - y;
          let cava = a * a + b * b < (y < 34 ? .0098 : .0062) || (y < 58 && p > 8 && s > .50 + Math.abs(y - 26) * .0068);
        if (cava && y <= SEA + 1 && p < 12 && (h <= SEA + 8)) cava = false; if (cava && y < 20 && muro) cava = false;
        if (cava) { const j = y << 8 | c; B[j] = y < 19 ? (bacia > .085 ? 8 : bacia < -.455 ? 9 : 0) : 0; ant = true; } else if (ant) { ant = false;
          if (ns < 8999) solo[ns++] = y << 8 | c; }
      }
      if (ant && ns < 8999) solo[ns++] = 1 << 8 | c;
      this.ns = ns;
  }
  liquidos(B, c, q, wx, wz) {
      const h = q.h, d = q.bd, N = this.b;
      if (q.lq) for (let y = h + 1; y <= q.lq; y++) B[y << 8 | c] = q.lb; else if (h < SEA) {
        const gel = d === 7 || (d === 6 && N.n2(wx * .02, wz * .02 + 40) > -.25);
        for (let y = h + 1; y <= SEA; y++) B[y << 8 | c] = gel && y === SEA ? 11 : 8; }
      if (q.pt === 2) { const g = q.rd > 2.4 ? 3 : 5; for (let y = q.ry + 1; y <= Math.min(h - 1, q.ry + g); y++) B[y << 8 | c] = 0;
        B[q.ry << 8 | c] = I.caminho; for (let y = q.ry - 1; y > q.ry - 4; y--) if (B[y << 8 | c] === 0) B[y << 8 | c] = 1;
        if (q.rd > 2.3 && piso(q.ru) % 14 === 0) B[q.ry + 1 << 8 | c] = I.lampiao; }
  }
  chunkAuren(cx, cz) {
    const B = new Uint8Array(256 * CH), tint = new Uint8Array(256), X0 = cx * 16, Z0 = cz * 16, mx = this.colunas18(X0, Z0, tint), H = this.H18, Q = this.q,
      ny = Math.min(56, (mx >> 2) + 2), L = this.malhaCaverna(cx, cz, ny);
    if (!this.p0) { this.p0 = new Float32Array(58); this.p1 = new Float32Array(58); this.p2 = new Float32Array(58); this.solos = new Int32Array(9000);
      } this.ns = 0;
    for (let c = 0; c < 256; c++) { const x = c & 15, z = c >> 4, i = (z + 1) * 18 + x + 1, q = Q[c],
      mn = Math.min(H[i - 1], H[i + 1], H[i - 18], H[i + 18]), wx = X0 + x, wz = Z0 + z; this.coluna(B, c, q, wx, wz, mn);
      this.cavar(B, c, q, wx, wz, mn, L, ny); this.liquidos(B, c, q, wx, wz); }
    this.minerios(B, cx, cz, Q); this.fundo(B, X0, Z0, this.solos, this.ns, Q); this.planta(B, X0, Z0, cx, cz, 0);
      for (let c = 0; c < 256; c++) if (Q[c].pt === 1) this.ponte(B, c, Q[c]);
    this.relvado(B, X0, Z0, Q); for (const q of this.ilhasChunk(cx, cz)) this.carimbaIlha(B, tint, X0, Z0, this.hm, q); this.planta(B, X0, Z0, cx, cz, 1);
      return { B, tint };
  }
  // Desenha as árvores e formações que alcançam este chunk; ar = 1 só as das ilhas flutuantes
  planta(B, X0, Z0, cx, cz, ar) { const p = new Pincel(B, X0, Z0);
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const f of this.coisas(cx + i, cz + j)) {
    if ((f.ar ? 1 : 0) !== ar || f.x + f.R < X0 || f.x - f.R > X0 + 15 || f.z + f.R < Z0 || f.z - f.R > Z0 + 15) continue; FORMA[f.t](p, f, rngOf(f.s)); } }
  // Ponte de pedra em arcos: o tabuleiro segue a altura da estrada, os pilares descem até o leito
  ponte(B, c, q) {
    const y = q.ry, u = modu(q.ru, 14) / 14, t = 1 + Math.round(5 * (1 - Math.sin(u * Math.PI)) ** 1.5), pil = Math.abs(u - .5) > .44, lado = q.rd > 2.5;
      for (let k = y; k > (pil ? q.h - 2 : y - t); k--) { if (k < 1) break; const i = k << 8 | c;
      if (k === y || !SOLID[B[i]]) B[i] = k === y && !lado ? (piso(q.ru) % 5 ? I.calcamento : I.pedra_lisa) : I.cantaria; }
    for (let k = 1; k < 7; k++) { const i = y + k << 8 | c; if (B[i] !== 8) B[i] = 0; } if (lado) { B[y + 1 << 8 | c] = I.cantaria; if (pil && q.rd > 2.9) {
      B[y + 2 << 8 | c] = I.cantaria; B[y + 3 << 8 | c] = I.lampiao; } }
  }
  minerios(B, cx, cz, Q) {
    const r = rngOf(hash3(cx, 21, cz, this.seed)), d = Q[136].d, veio = (id, n, lo, hi, t) => { for (let i = 0; i < n; i++) {
      if (n - i < 1 && r() > n - i) break; let x = 1 + r() * 14, y = lo + r() * (hi - lo), z = 1 + r() * 14; const s = t * (.6 + r() * .8);
      for (let k = 0; k < s; k++) { const X = x | 0, Y = y | 0, Z = z | 0; if (X >= 0 && X < 16 && Z >= 0 && Z < 16 && Y > 1) {
      const j = Y << 8 | Z << 4 | X, b = B[j]; if (b === 1 || b === 14 || b === 20 || b === 24 || (b >= 5 && b <= 7)) B[j] = id; } x += r() * 2.2 - 1.1;
      y += r() * 2 - 1; z += r() * 2.2 - 1.1; } } };
    veio(I.veio_carvao, 9, 14, 78, 9); veio(I.veio_cobre, d === 5 ? 9 : 6, 24, d === 5 ? 96 : 66, 7); veio(I.veio_ferro, 7, 6, 60, 6);
      veio(I.veio_prata, d === 6 || d === 7 ? 4 : 2, 5, 44, 5); veio(I.veio_ouro, d === 4 || d === 5 ? 4 : 2, 4, 32, 5);
      veio(I.veio_mitril, d === 7 ? 2 : .7, 3, 20, 4); veio(I.veio_eter, d === 13 || d === 12 || d === 11 ? 2 : .6, 3, 26, 4);
      veio(I.veio_rubi, d === 9 ? 5 : .4, 3, d === 9 ? 70 : 18, 4); veio(17, 2, 20, 60, 14); veio(18, 1, 40, 62, 12);
    if (r() < .11) {                                              // geodo oco
      const x = 5 + r() * 6, z = 5 + r() * 6, y = 14 + r() * 26, R = 3.4 + r() * 1.7, k = r() * 3 | 0,
        c = [I.cristal_azul, I.cristal_roxo, I.cristal_rosa][k], pt = [I.ponta_azul, I.ponta_roxa, I.ponta_rosa][k];
        for (let Y = y - 6 | 0; Y < y + 6; Y++) for (let Z = 0; Z < 16; Z++) for (let X = 0; X < 16; X++) {
        const D = Math.hypot(X - x, (Y - y) * 1.1, Z - z), j = Y << 8 | Z << 4 | X;
        if (Y > 1 && D < R + 1) B[j] = D < R - 1 ? (B[j - 256] === c && r() < .5 ? pt : 0) : D < R ? c : 27; }
    }
  }
  // Vida nas cavernas: regiões de cogumelo-lume, de cristal e lisas
  fundo(B, X0, Z0, solo, ns, Q) {
    const N = this.b, S = this.seed; for (let i = 0; i < ns; i++) {
      const j = solo[i], y = j >> 8, c = j & 255, x = c & 15, z = c >> 4, wx = X0 + x, wz = Z0 + z; if (y > Q[c].h - 5 || y > 246) continue;
        const a = j + 256; if (B[a] !== 0 || !OPQ[B[j]]) continue; const g = N.n2(wx * .013 + 40, wz * .013 + y * .02), r = h01(wx, y, wz, S ^ 77);
      if (g > .16) { if (r < .72) B[j] = 19; if (r < .055) B[a] = I.cogumelo_lume; else if (r < .15) B[a] = I.samambaia;
        else if (r > .9935 && x > 3 && x < 12 && z > 3 && z < 12) { let lv = 0; while (lv < 14 && B[j + (lv + 1) * 256] === 0) lv++;
        if (lv > 7) FORMA.cogumelao_p(new Pincel(B, X0, Z0), { x: wx, y, z: wz, s: r * 1e9 | 0 }, rngOf(r * 1e9 | 0)); } }
      else if (g < -.30) { const k = Math.abs(piso(wx / 40) + piso(wz / 40)) % 3; if (r < .035) B[a] = [I.ponta_azul, I.ponta_roxa, I.ponta_rosa][k];
        else if (r < .05) B[j] = [I.cristal_azul, I.cristal_roxo, I.cristal_rosa][k]; }
      else if (r < .012) B[a] = I.cogumelo_lume; else if (r > .97 && B[j] === 1) { const n = 1 + (r * 1e4 | 0) % 3;
        for (let k = 1; k <= n && B[j + k * 256] === 0; k++) B[j + k * 256] = 1; }
    }
  }
  // Relva, flores em manchas, lavouras, juncos, corais
  relvado(B, X0, Z0, Q) {
    const N = this.b, S = this.seed; for (let c = 0; c < 256; c++) {
      const x = c & 15, z = c >> 4, wx = X0 + x, wz = Z0 + z, q = Q[c], h = q.h, d = q.bd, r = h01(wx, 7, wz, S), v = h01(wx, 8, wz, S), t = B[h << 8 | c],
        i = h + 1 << 8 | c; if (q.ob === 2 || q.pt || (q.rd < 3 && h > SEA)) continue;
      if (h < SEA) {                                              // debaixo e em cima da água
        if (d === 10 && h < SEA - 3 && B[i] === 8) { const g = N.n2(wx * .035, wz * .035);
          if (g > .15 && r < .34) B[i] = v < .4 ? I.coral_rosa : v < .8 ? I.coral_azul : I.alga; else if (r < .05) B[i] = I.alga;
          } else if (h < SEA - 2 && r < .10 && d !== 9 && B[i] === 8) B[i] = I.alga;
        const s = SEA << 8 | c; if (B[s] === 8 && B[s + 256] === 0) { const g = N.n2(wx * .08 + 5, wz * .08);
          if (d === 8 ? g > .1 && r < .30 : [0, 1, 2, 12].includes(d) && h > SEA - 4 && g > .42 && r < .34) B[s + 256] = I.ninfeia;
          if (h === SEA - 1 && r > .72 && d !== 4 && d !== 6 && d !== 7 && d !== 10) B[s + 256] = 0; } continue;
      }
      if (B[i] !== 0 || !SOLID[t]) continue; const m = N.n2(wx * .021 + 3, wz * .021), g = N.n2(wx * .009 - 70, wz * .009 + 12),
        e = N.n2(wx * .11 - 8, wz * .11); let b = 0; const r0 = d === 0 ? hip(wx, wz) : 1e9, capim = t === 3 || t === 19;
      // bambuzal: colmos altos com copa contínua
      if ((d === 1 || (d === 12 && h < 86)) && capim && !q.ob && q.rd > 6 && N.n2(wx * .013 + 33, wz * .013 - 5) > (d === 1 ? .40 : .52)) {
        const H = 10 + piso(5 * h01(wx, 9, wz, S) + 2.5 * m); if (r < .21) {
        for (let k = 0; k < H; k++) if (B[i + k * 256] === 0) B[i + k * 256] = k > H - 4 && v < .8 ? I.folha : I.bambu;
        if (B[i + H * 256] === 0) B[i + H * 256] = I.folha; continue; } if (r > .72) { const k = H - 3 + (v * 3 | 0);
        if (B[i + k * 256] === 0) B[i + k * 256] = I.folha; } if (v < .2) B[i] = I.samambaia; continue; }
      if (r0 > 124 && r0 < 316 && this.lavoura(B, wx, wz, c, q)) continue;
      const flor = (a, b_, c_, f_) => g < -.28 ? a : g < .05 ? b_ : g < .36 ? c_ : f_;
      switch (d) {
        case 0: { if (!capim) break; const perto = hip(wx - NASCE[0], wz - NASCE[1]), k = perto < 60 ? .22 * (1 - perto / 80) : 0,
          den = .46 * smooth(.16, .5, m + .18 * e); if (r < den) b = v < .88 ? flor(I.lavanda, I.flor_branca, I.flor_amarela, I.flor_vermelha) : v < .95
          ? I.flor_azul : I.flor_branca; else if (r < k) b = v < .55 ? I.flor_branca : v < .85 ? I.flor_azul : I.flor_amarela;
          else b = r > .82 - .10 * e ? I.relva_alta : r < .004 ? (v < .5 ? I.flor_amarela : I.flor_vermelha) : 0; break; }
        case 1: if (capim) b = r < .42 * smooth(.2, .5, m + .15 * e) ? flor(I.flor_azul, I.lavanda, I.flor_branca, I.flor_rubra) : r < .16 ? I.relva_alta
          : r < .20 ? I.samambaia : 0; break;
        case 2: if (capim) b = r < .22 ? I.samambaia : r < .30 ? I.relva_alta : r < .335 ? I.cogumelo_lume : m > .34 &&
          r < .5 ? I.lirio_lua : r > .995 ? I.cogumelo : 0; break;
        case 3: if (capim) b = r < .15 ? I.folhas_caidas : r < .24 ? I.relva_alta : r > .992 ? I.cogumelo : m > .42 && r < .4 ? I.flor_amarela : 0; break;
        case 4: b = h <= SEA + 3 && r < .3 ? (r < .1 ? I.relva_alta : 0) : r < .006 ? I.arbusto_seco : 0;
          if (h <= SEA + 4 && N.n2(wx * .09, wz * .09) > -.35 && B[h << 8 | c] === 4 && N.n2(wx * .0056 + 70, wz * .0056 - 20) > .6) { B[h << 8 | c] = 3;
          b = r < .3 ? I.relva_alta : r < .36 ? I.flor_vermelha : 0; } break;
        case 5: b = capim ? (r < .14 ? I.relva_alta : r < .18 ? I.arbusto_seco : r > .985 ? I.flor_amarela : 0) : r < .016 ? I.arbusto_seco : 0; break;
        case 6: b = t === 13 ? (r < .05 ? I.arbusto_seco : m > .38 && r < .22 ? (v < .6 ? I.flor_azul : I.flor_branca) : 0) : 0; break;
        case 7: b = r < .003 ? I.ponta_azul : 0; break;
        case 8: b = h <= SEA + 1 && r < .30 ? I.junco : capim && r < .30 ? I.relva_alta : r < .36 ? I.samambaia : r > .982 ? I.cogumelo : r > .974
          ? I.cogumelo_lume : 0; break;
        case 9: b = r < .006 ? I.arbusto_seco : r > .9965 && t === 14 ? I.espinhos : 0; break;
        case 10: b = capim ? (m > .2 && r < .30 ? flor(I.flor_branca, I.flor_vermelha, I.flor_amarela, I.flor_azul) : r < .22 ? I.relva_alta : 0) : 0; break;
        case 11: b = t === 22 ? (r < .05 ? I.broto_umbral : r < .10 ? I.espinhos : m > .3 && r < .3 ? I.flor_rubra : r > .996 ? I.ponta_roxa : 0) : 0; break;
        case 12: b = capim ? (m > .28 && r < .3 ? flor(I.flor_branca, I.flor_azul, I.lavanda, I.flor_branca) : r < .24 ? I.relva_alta : r < .32
          ? I.samambaia : 0) : 0; break;
        case 13: b = r < .012 ? [I.ponta_rosa, I.ponta_azul, I.ponta_roxa][v * 3 | 0] : t === 23 ||
          capim ? (m > .1 && r < .30 ? flor(I.lirio_lua, I.lavanda, I.flor_branca, I.lirio_lua) : capim && r < .4 ? I.relva_alta : 0) : 0; break;
      }
      if (h === SEA && d !== 4 && d !== 6 && d !== 7 && d !== 9 && d !== 11 && d !== 10 && r < .38 && N.n2(wx * .05 + 20, wz * .05) > -.1) b = I.junco;
        if (b) B[i] = b;
    }
  }
  // Lavouras em volta de Alvorada: talhões tortos com fileiras, cercas e fardos
  lavoura(B, wx, wz, c, q) {
    const N = this.b, S = this.seed, a = wx * .956 - wz * .292, b = wx * .292 + wz * .956, gx = piso(a / 34), gz = piso(b / 23), u = a - gx * 34,
      v = b - gz * 23, cxx = (gx * 34 + 17), czz = (gz * 23 + 11.5), X = cxx * .956 + czz * .292, Z = -cxx * .292 + czz * .956, r0 = hip(X, Z);
      if (r0 < 142 || r0 > 292 || N.n2(X * .0075 + 50, Z * .0075) < -.12 || (Z > 205 && Math.abs(X) < 90)) return false;
    if (q.h < SEA + 3 || q.h > 80 || q.des > 2 || q.ob || q.river > .02 || q.rd < 4.5) return false;
      const i = q.h + 1 << 8 | c, k = hash3(gx, 33, gz, S) % 100, r = h01(wx, 12, wz, S); if (B[q.h << 8 | c] !== 3) return false;
    if (u < 1.4 || v < 1.4) { if ((u < .96 && v > 1 || v < .96 && u > 1) && k % 3 === 0 && r < .93) B[i] = I.cerca; else if (r < .2) B[i] = I.relva_alta;
      return true; } const linha = piso(v) % 5 === 2;
    if (k < 46) { B[q.h << 8 | c] = 2; if (!linha || r < .1) B[i] = I.trigo; } else if (k < 60) { if (!linha) B[i] = r < .9 ? I.lavanda : I.relva_alta;
      } else if (k < 72) { if (piso(v) % 3 !== 1) B[i] = r < .85 ? I.flor_amarela : 0; } else if (k < 80) {
      if (!linha) B[i] = r < .7 ? I.flor_vermelha : I.relva_alta; } else if (k < 90) { B[q.h << 8 | c] = r < .5 ? 2 : 3;
      if (piso(u) % 7 === 3 && piso(v) % 6 === 3) { B[i] = I.feno; if (r < .3) B[i + 256] = I.feno;
      } } else B[i] = r < .3 ? I.relva_alta : r > .96 ? I.flor_branca : 0; return true;
  }

  // ---------- 7. Abismo Rubro ----------
  colAbismo(x, z, o) {
    const N = this.b, A = this.a, e = A.n2(x * .02, z * .02) * 8, c = N.fbm((x + e) * .0062, (z - e) * .0062, 3),
      f = A.n2(x * .0032 + 40, z * .0032 - 9) + .15 * A.n2(x * .02, z * .02); o.d = f > .22 ? BIO.floresta_rubra : f < -.30 ? BIO.ossario : BIO.abismo;
    let h = 29 + 9 * smooth(-.5, -.24, c) + 14 * smooth(-.17, -.10, c) + 11 * smooth(.10, .16, c) + 12 * smooth(.34, .39, c) + 2.6 * N.n2(x * .03,
      z * .03) + .8 * N.n2(x * .09, z * .09); o.lq = o.lb = o.sl = o.ob = o.pt = 0; o.rd = 99; o.river = 0; o.m = 99;
    for (const p of this.lug) { const d = hip(x - p.x, z - p.z), R = p.plano || p.r; if (d < R + 34) {
      h = lerp(p.y + .5, h, smooth(R, R + 34, d + 5 * N.n2(x * .05, z * .05))); if (d < R) o.ob = 2; } }
    const t = this.tile(x >> 6, z >> 6); if (!this.cru) for (const p of t.ob || (t.ob = this.obrasTile(t))) { if (p.ar) continue;
      const d = hip(x - p.x, z - p.z); if (d < p.plano + p.bl) { h = lerp(p.y + .5, h, smooth(p.plano, p.plano + p.bl, d)); if (d < p.plano) o.ob = 2; } }
    const v = Math.abs(N.n2(x * .021 + 9, z * .021 - 30)); if (!o.ob && h > 43 && v < .028 && N.n2(x * .008, z * .008 + 70) > -.25) { o.sl = 1; h -= 1;
      } o.h = piso(clamp(h, 20, 100)); if (o.h < 40) { o.lq = 40; o.lb = 9; } o.gt = 0; o.wt = 2; return o;
  }
  teto(x, z) { const N = this.c; return 148 + 13 * N.fbm(x * .009, z * .009, 3) - 20 * smooth(.45, .95, N.n2(x * .055, z * .055)) - 9 * smooth(.2, .8,
    N.n2(x * .021 + 50, z * .021)); }
  colunas(cx, cz) {                                               // colunas que unem chão e teto, e quedas de lava
    const k = 'c' + cx + ',' + cz; let L = this.memo.get(k); if (L) return L; L = []; const S = this.seed, G = 62, X = cx * 16 + 8, Z = cz * 16 + 8;
      for (let j = piso((Z - 40) / G); j <= piso((Z + 40) / G); j++) for (let i = piso((X - 40) / G); i <= piso((X + 40) / G); i++) {
      const t = h01(i, 61, j, S); if (t > .74) continue; const x = (i + .2 + .6 * h01(i, 62, j, S)) * G, z = (j + .2 + .6 * h01(i, 63, j, S)) * G,
      r = t < .2 ? 1.7 : 4 + 5 * h01(i, 64, j, S); if (this.lug.some(p => hip(p.x - x, p.z - z) < p.r + r * 2 + 6)) continue;
      if (Math.abs(x - X) < 8 + r * 2.6 + 5 && Math.abs(z - Z) < 8 + r * 2.6 + 5) L.push({ x, z, r, lava: t < .2 }); } this.memo.set(k, L); return L;
  }
  chunkAbismo(cx, cz) {
    const B = new Uint8Array(256 * CH), tint = new Uint8Array(256), X0 = cx * 16, Z0 = cz * 16, S = this.seed, N = this.b, C = this.c,
      o = this.oc || (this.oc = this.newCol()), Q = this.q || (this.q = Array.from({ length: 256 }, () => this.newCol())), cols = this.colunas(cx, cz);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = X0 + x, wz = Z0 + z, c = z << 4 | x, q = this.colAbismo(wx, wz, Q[c]), h = q.h, r = h01(wx, 4, wz, S), f = N.n2(wx * .05, wz * .05),
        te = Math.round(this.teto(wx, wz)); tint[c] = 0; const e = 1.6 * N.n2(wx * .11, wz * .11) + .8 * N.n2(wx * .27, wz * .27);
      let T = q.d === BIO.floresta_rubra ? I.capim_rubro : q.d === BIO.ossario ? (f > .1 ? 15 : f < -.5 ? 30 : 28) : f > .32 ? 15 : f < -.2 ? 14 : 28;
        if (q.sl) T = 9; if (h < 40) T = 16;
      for (let y = 0; y <= h; y++) B[y << 8 | c] = y < 1 ? 25 : y === h ? T : h - y < 4 &&
        !q.sl ? (T === 30 ? 30 : 28) : C.n2(wx * .03 + y * .05, wz * .03 - y * .04) > .1 ? 14 : 28;
        if (q.lq) for (let y = h + 1; y <= 40; y++) B[y << 8 | c] = 9;
      for (let y = te; y < CH; y++) B[y << 8 | c] = y < te + 3 && r < .5 ? 28 : 14;
        if (r < .012) B[te - 1 << 8 | c] = r < .004 ? I.cristal_rosa : r < .008 ? I.veio_rubi : I.cristal_roxo;
        if (B[te << 8 | c] && N.n2(wx * .06 + 9, wz * .06) > .62) { B[te << 8 | c] = r < .5 ? I.cristal_rosa : I.cristal_roxo; }
      for (const p of cols) {
        const d = hip(wx - p.x, wz - p.z); if (p.lava) { if (d < p.r + .3 * e) { for (let y = Math.max(h, 40) + 1; y < te; y++) B[y << 8 | c] = 9;
          if (h > 40) { B[h << 8 | c] = 9; } } else if (d < p.r + 2.6 + e * .4 && h > 40 && !q.ob) B[h << 8 | c] = d < p.r + 1.4 ? 9 : 16; continue; }
        const de = d + e, my = (Math.max(h, 40) + te) / 2, me = (te - Math.max(h, 40)) / 2; if (de > p.r * 2.5) continue; for (let y = h + 1; y < te; y++) {
          const u = Math.abs(y - my) / me; if (de < p.r * (.62 + 1.7 * u ** 3.4)) B[y << 8 | c] = h01(wx, y, wz, S) < .018 ? I.veio_rubi
          : C.n2(wx * .06 + y * .09, wz * .06) > .15 ? 14 : 28; }
      }
    }
    const p = new Pincel(B, X0, Z0); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const f of this.coisas(cx + i, cz + j)) {
      if (f.x + f.R < X0 || f.x - f.R > X0 + 15 || f.z + f.R < Z0 || f.z - f.R > Z0 + 15) continue; FORMA[f.t](p, f, rngOf(f.s)); }
    for (let c = 0; c < 256; c++) { const q = Q[c], h = q.h, i = h + 1 << 8 | c, wx = X0 + (c & 15), wz = Z0 + (c >> 4), r = h01(wx, 7, wz, S);
      if (q.ob === 2 || B[i] !== 0 || q.sl || h <= 40 || !SOLID[B[h << 8 | c]]) continue; const m = N.n2(wx * .03, wz * .03), v = h01(wx, 8, wz, S);
      if (q.d === BIO.floresta_rubra) B[i] = m > .1 && r < .26 ? I.flor_rubra : r < .035 ? I.ponta_rosa : r < .07 ? I.cogumelo : r < .085 ? I.broto_umbral
        : 0; else if (q.d === BIO.ossario) B[i] = r < .012 ? I.broto_umbral : r < .02 ? I.ponta_roxa : r > .985 ? I.osso : r > .97 ? I.arbusto_seco : 0;
        else B[i] = r < .012 ? I.ponta_rosa : r < .02 ? I.broto_umbral : r > .985 ? I.espinhos : 0;
        if (r > .955 && r < .958 && v < .8) B[h << 8 | c] = I.veio_rubi; }
    return { B, tint };
  }
  coisasAbismo(cx, cz) {
    const L = [], S = this.seed, o = this.o1; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const gx = cx * 2 + i, gz = cz * 2 + j, p = h01(gx, 51, gz, S), v = h01(gx, 54, gz, S), x = cx * 16 + i * 8 + piso(7 * h01(gx, 52, gz, S)),
        z = cz * 16 + j * 8 + piso(7 * h01(gx, 53, gz, S)); this.colAbismo(x, z, o);
        if (o.h <= 41 || o.sl || o.ob || this.lug.some(q => hip(q.x - x, q.z - z) < (q.plano || q.r) + 8)) continue;
        if ((this.tt.ob || []).some(q => !q.ar && hip(q.x - x, q.z - z) < q.r + 6)) continue; let t = null;
      if (o.d === BIO.floresta_rubra) t = p < .20 ? 'rubrao' : p < .58 ? 'fungo_p' : p < .66 ? 'tocha_rubra' : null;
        else if (o.d === BIO.ossario) t = p < .05 && !i && !j ? 'costelona' : p < .09 ? 'costela' : p < .21 ? 'tocha_rubra' : p < .27 ? 'morta' : p < .31
        ? 'pedra_b' : null; else t = p < .08 ? 'presa' : p < .20 ? 'tocha_rubra' : p < .24 ? 'fungo_p' : p < .30 ? 'pedra_b' : null;
      if (t) L.push({ t, x, y: o.h, z, s: hash3(gx, 55, gz, S), R: 15, d: o.d });
    } return L;
  }

  // ---------- 8. Mar Astral ----------
  preparaAstral() {
    const S = this.seed, C = this.lug[0], F = this.lug[1], L = this.fixas = [], T = this.trilhas = []; const poe = (x, y, z, r, s, liso) => { const q = {
      x, y, z, r, s, an: h01(s, 2, 0, 5) * 6.283, tema: s % 4, liso, nome: 0 }; L.push(q); return q; };
    const a = poe(C.x, C.y, C.z, C.r + 6, 101, C.r - 4), b = poe(F.x, F.y, F.z, F.r + 8, 202, F.r - 4), n = 5, P = [a]; for (let i = 1; i <= n; i++) {
      const u = i / (n + 1), w = Math.sin(u * Math.PI) * 74 * (h01(S, 7, 0, 1) < .5 ? 1 : -1), dx = F.x - C.x, dz = F.z - C.z, l = hip(dx, dz);
      P.push(poe(piso(C.x + dx * u - dz / l * w + 14 * (h01(S, i, 1, 1) - .5)), piso(lerp(C.y, F.y, u) + 9 * Math.sin(i * 2.1)),
      piso(C.z + dz * u + dx / l * w), 11 + 7 * h01(S, i, 2, 1), 300 + i, 0)); } P.push(b);
    const liga = (p, q) => { const d = hip(q.x - p.x, q.z - p.z), ux = (q.x - p.x) / d, uz = (q.z - p.z) / d;
      T.push({ x0: p.x + ux * p.r * .55, y0: p.y, z0: p.z + uz * p.r * .55, x1: q.x - ux * q.r * .55, y1: q.y, z1: q.z - uz * q.r * .55, s: p.s ^ q.s }); };
      for (let i = 0; i < P.length - 1; i++) liga(P[i], P[i + 1]);
    for (const c of [a, b]) { const V = []; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) {
      const q = this.ilhaAstral(piso(c.x / 92) + i, piso(c.z / 92) + j); if (q) V.push(q);
      } V.sort((p, q) => hip(p.x - c.x, p.z - c.z) - hip(q.x - c.x, q.z - c.z)); for (const q of V.slice(0, 4)) liga(c, q); }
  }
  ilhaAstral(gx, gz) {
    const k = 'a' + gx + ',' + gz; let c = this.memo.get(k); if (c !== undefined) return c; c = null; const S = this.seed ^ 0x9b1;
      if (h01(gx, 3, gz, S) < .72) { const r = 9 + 25 * h01(gx, 4, gz, S) ** 1.9, m = Math.min(r + 3, 44),
      x = piso(gx * 92 + m + (92 - 2 * m) * h01(gx, 1, gz, S)), z = piso(gz * 92 + m + (92 - 2 * m) * h01(gx, 2, gz, S)), s = hash3(gx, 6, gz, S);
      if (!this.fixas.some(f => hip(f.x - x, f.z - z) < f.r + r + 7)) c = {
      x, z, y: piso(88 + 74 * h01(gx, 5, gz, S)), r, s, an: h01(s, 2, 0, 5) * 6.283, tema: s % 4, liso: 0 }; } this.memo.set(k, c); return c;
  }
  // Tudo que flutua perto de um ponto
  astrais(x, z, R) { const L = this.fixas.filter(q => hip(q.x - x, q.z - z) < R + q.r);
    for (let j = piso((z - R - 40) / 92); j <= piso((z + R + 40) / 92); j++) for (let i = piso((x - R - 40) / 92); i <= piso((x + R + 40) / 92); i++) {
    const q = this.ilhaAstral(i, j); if (q && hip(q.x - x, q.z - z) < R + q.r) L.push(q); } return L; }
  perfilAstral(q, x, z) { const N = this.b, dx = x - q.x, dz = z - q.z, d = hip(dx, dz), g = q.s % 997; if (d > q.r * 1.25 + 2) return 9;
    const e = d / q.r + (q.liso ? .06 : .17) * N.n2(x * .045 + g, z * .045) + .05 * N.n2(x * .14, z * .14 + g); if (e >= 1) return e;
    const f = 1 - e, ond = q.liso ? smooth(q.liso - 4, q.liso + 4, d) : 1;
    this.iy = piso(q.y + ond * (Math.min(4, q.r * .16) * smooth(.1, .8, f) + 1.2 * N.n2(x * .06 + g, z * .06)) * (q.liso ? .4 : 1) + .5);
    this.ib = piso(Math.min(q.y, this.iy) - (q.r * (.55 * f ** .55 + .75 * f ** 2.8) + 4 * Math.max(0, N.n2(x * .12, z * .12 + g)) * smooth(0, .3, f) + 1));
    return e; }
  colAstral(x, z, o) { o.h = 0; o.d = BIO.astral; o.gt = 12; o.wt = 13; o.ob = o.sl = o.lq = o.pt = 0; o.rd = 99; o.river = 0; o.m = 99;
    for (const q of this.astrais(x, z, 1)) if (this.perfilAstral(q, x, z) < 1 && this.iy > o.h) o.h = this.iy;
    for (const p of this.lug) if (hip(p.x - x, p.z - z) < p.r) o.ob = 2; return o; }
  chunkAstral(cx, cz) {
    const B = new Uint8Array(256 * CH), tint = new Uint8Array(256).fill(12 | 13 << 4), X0 = cx * 16, Z0 = cz * 16, S = this.seed, N = this.b,
      il = this.astrais(X0 + 8, Z0 + 8, 22);
    for (const q of il) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = X0 + x, wz = Z0 + z, c = z << 4 | x, e = this.perfilAstral(q, wx, wz); if (e >= 1) continue;
        const r = h01(wx, 61, wz, q.s), y1 = this.iy, y0 = this.ib, lago = !q.liso && q.r > 15 && hip(wx - q.x, wz - q.z) + 2 * r < q.r * .26,
        M = q.tema === 1 ? 27 : 24;
      for (let y = Math.max(1, y0); y <= y1; y++) { const p = y1 - y; B[y << 8 | c] = p === 0 ? (lago ? 8 : 23) : lago &&
        p === 1 ? 27 : h01(wx, y, wz, S) < .012 ? [I.cristal_rosa, I.cristal_azul, I.cristal_roxo][q.s % 3] : N.n2(wx * .07 + y * .1, wz * .07) > .35 ? 27
        : M; } if (lago) for (let y = y1; y > q.y; y--) B[y << 8 | c] = y === y1 ? 0 : B[y << 8 | c];
      if (r > .955 && y0 > 6) { const n = 1 + (r * 1e4 | 0) % 5; for (let k = 1; k <= n; k++) B[y0 - k << 8 | c] = r > .985
        ? [I.cristal_rosa, I.cristal_azul, I.cristal_roxo][q.s % 3] : 24; }
      const m = N.n2(wx * .05, wz * .05), v = h01(wx, 62, wz, S), i = y1 + 1 << 8 | c;
        if (!lago && B[i] === 0 && !(q.liso && hip(wx - q.x, wz - q.z) < q.liso)) B[i] = m > .1 &&
        r < .30 ? [I.lirio_lua, I.lavanda, I.flor_branca, I.flor_azul][q.tema] : r < .03 ? [I.ponta_rosa, I.ponta_azul, I.ponta_roxa][q.s % 3] : v < .08
        ? I.lirio_lua : 0;
    }
    // estilhaços soltos: pedrinhas, cristais e tufos de nuvem
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const gx = cx + i, gz = cz + j, t = h01(gx, 71, gz, S); if (t > .34) continue;
      const x = gx * 16 + 4 + 8 * h01(gx, 72, gz, S), z = gz * 16 + 4 + 8 * h01(gx, 73, gz, S), y = 60 + 130 * h01(gx, 74, gz, S);
      if (this.lug.some(p => hip(p.x - x, p.z - z) < p.r + 10)) continue; const p = new Pincel(B, X0, Z0), s = hash3(gx, 75, gz, S),
      R = 1.4 + 2.6 * h01(gx, 76, gz, S); if (t < .13) { p.copa(x, y, z, R * 2.4, R * .7, I.nuvem, s, .4);
      p.copa(x + R, y + R * .4, z, R * 1.4, R * .7, I.nuvem, s + 1, .4); } else if (t < .25) p.copa(x, y, z, R, R * 1.1,
      (a, b, c) => h01(a, b, c, s) < .12 ? I.cristal_rosa : 24, s, .3); else prisma(p, x, y, z, .2, -.2, 4 + R * 2, 1.3,
      [I.cristal_rosa, I.cristal_azul, I.cristal_roxo][s % 3], 0, s); }
    // trilhas de nuvem firme em arco suave
    for (const T of this.trilhas) { const dx = T.x1 - T.x0, dz = T.z1 - T.z0, L = hip(dx, dz);
      if (Math.min(T.x0, T.x1) > X0 + 34 || Math.max(T.x0, T.x1) < X0 - 18 || Math.min(T.z0, T.z1) > Z0 + 34 || Math.max(T.z0, T.z1) < Z0 - 18) continue;
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const wx = X0 + x, wz = Z0 + z, u = ((wx - T.x0) * dx + (wz - T.z0) * dz) / (L * L);
        if (u < 0 || u > 1) continue; const on = 7 * Math.sin(u * 9 + T.s % 7) * Math.sin(u * Math.PI),
        d = Math.abs(((wx - T.x0) * dz - (wz - T.z0) * dx) / L - on) + .5 * N.n2(wx * .2, wz * .2); if (d > 2.7) continue;
        const y = Math.round(lerp(T.y0, T.y1, smooth(0, 1, u)) - Math.sin(u * Math.PI) * Math.min(5, L * .05)), i = y << 8 | z << 4 | x;
        if (B[i] || B[i + 256] || B[i + 512]) continue; B[i] = I.nuvem; if (d < 1.4 && !B[i - 256]) B[i - 256] = I.nuvem;
        if (d > 2 && h01(wx, 78, wz, S) < .06) B[i + 256] = I.ponta_azul; } }
    const p = new Pincel(B, X0, Z0); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const f of this.coisas(cx + i, cz + j)) {
      if (f.x + f.R < X0 || f.x - f.R > X0 + 15 || f.z + f.R < Z0 || f.z - f.R > Z0 + 15) continue; FORMA[f.t](p, f, rngOf(f.s)); }
    return { B, tint };
  }
  coisasAstral(cx, cz) {
    const L = []; for (const q of this.astrais(cx * 16 + 8, cz * 16 + 8, 12)) { const n = Math.round(q.r * q.r / 46) + 1; for (let i = 0; i < n; i++) {
      const a = h01(i, 81, 0, q.s) * 6.283, d = Math.sqrt(h01(i, 82, 0, q.s)) * q.r * .78, x = piso(q.x + Math.cos(a) * d), z = piso(q.z + Math.sin(a) * d);
      if (x >> 4 !== cx || z >> 4 !== cz || this.perfilAstral(q, x, z) > .84 || (q.liso && d < q.liso + 3) || d < q.r * .3 + 2) continue;
      const w = h01(i, 83, 0, q.s), y = this.iy, tq = this.tile(x >> 6, z >> 6);
      if ((tq.ob || (tq.ob = this.obrasTile(tq))).some(p => !p.ar && hip(p.x - x, p.z - z) < p.r + 5)) continue;
      L.push({ t: i === 0 && q.r > 17 ? 'anel' : w < .14 && q.r > 18 ? 'astralona' : w < .55 ? 'astral' : w < .68 ? 'pinaculo' : w < .86 ? 'cristalzinho'
        : 'ruina_astral', x, y, z, s: hash3(i, 84, 0, q.s), R: 15 }); } } return L;
  }

  // ---------- 9. Eco da Cidade ----------
  // Malha de quadras de 48: rua de 14 (asfalto 8, calçadas de 3) e quadra de 34. Tudo a partir da memória do Rei sem Nome, com erros.
  quadra(gx, gz) {
    const k = 'q' + gx + ',' + gz; let q = this.memo.get(k); if (q) return q;
      const S = this.seed ^ 0xec0, x0 = gx * 48 + 7, z0 = gz * 48 + 7, t = h01(gx, 1, gz, S), r = rngOf(hash3(gx, 2, gz, S)), L = [], torre = this.lug[1],
      dt = hip(x0 + 17 - torre.x, z0 + 17 - torre.z), alto = 1 + 1.1 * smooth(420, 60, dt);
    const tq = this.tile((x0 + 17) >> 6, (z0 + 17) >> 6), O = tq.ob || (tq.ob = this.obrasTile(tq)),
      livre = (a, b, c, d) => !this.lug.some(p => { const nx = clamp(p.x, a, c), nz = clamp(p.z, b, d); return hip(nx - p.x, nz - p.z) < p.r + 3; }) &&
      !O.some(p => { const nx = clamp(p.x, a, c), nz = clamp(p.z, b, d); return !p.ar && hip(nx - p.x, nz - p.z) < p.r + 1; }); q = {
      x0, z0, tipo: 'predios', L, gx, gz };
    const poe = (a, b, c, d, h) => { if (livre(x0 + a, z0 + b, x0 + c, z0 + d)) L.push({ x0: x0 + a, z0: z0 + b, x1: x0 + c, z1: z0 + d,
      h: Math.min(150, Math.round(h * alto / 4) * 4 + 5), est: r() * 6 | 0, s: r() * 1e9 | 0, neon: r() < .5 ? I.neon_rosa : I.neon_ciano,
      placa: r() < .5 ? I.letreiro_a : I.letreiro_b, sobe: 0, corta: r() < .10 }); };
    if (t < .13) { q.tipo = 'parque'; } else if (t < .22) { q.tipo = 'errada'; poe(5, 5, 28, 28, 34 + r() * 26);
      for (const l of L) l.sobe = 14 + (r() * 26 | 0); } else if (t < .30) poe(3, 3, 30, 30, 62 + r() * 54); else if (t < .50) {
      poe(0, 0, 33, 15, 18 + r() * 34); poe(0, 18, 15, 33, 14 + r() * 46); poe(18, 18, 33, 33, 14 + r() * 40); } else if (t < .72) {
      for (const [a, b] of [[0, 0], [18, 0], [0, 18], [18, 18]]) poe(a, b, a + 15, b + 15, 9 + r() ** 1.6 * 62); } else if (t < .86) {
      poe(0, 0, 10, 33, 10 + r() * 36); poe(13, 0, 22, 33, 14 + r() * 50); poe(25, 0, 33, 33, 10 + r() * 30); } else { poe(0, 0, 20, 20, 30 + r() * 50);
      poe(23, 0, 33, 20, 9 + r() * 14); poe(0, 23, 33, 33, 10 + r() * 22); }
    if (h01(gx, 5, gz, S) < .10 && L.length && q.tipo === 'predios') q.ceu = {
      x0: x0 + 6, z0: z0 + 6, x1: x0 + 27, z1: z0 + 27, h: 32 + (r() * 9 | 0) * 4 + 1, est: 1 + (r() * 3 | 0), s: r() * 1e9 | 0, neon: I.neon_rosa,
      placa: I.letreiro_a };
    this.memo.set(k, q); return q;
  }
  colEco(x, z, o) { o.h = 60; o.d = BIO.eco; o.gt = 5; o.wt = 12; o.ob = o.sl = o.lq = o.pt = 0; o.rd = 99; o.river = 0; o.m = 99;
    for (const p of this.lug) if (hip(p.x - x, p.z - z) < p.r) o.ob = 2; return o; }
  // Bloco da fachada: t = posição ao longo da parede, y = altura a partir da calçada, n = largura
  fachada(l, t, y, n, lado) {
    const f = piso(y / 4), k = y % 4, canto = t === 0 || t === n, luz = h01(piso(t / 3), f, lado, l.s) < (h01(f, 3, 0, l.s) < .2 ? .85 : .36)
      ? I.janela_acesa : I.janela_escura; if (y === l.h) return l.est === 3 ? l.neon : I.concreto;
    switch (l.est) {
      // apartamentos com sacadas
      case 0: return canto ? I.concreto : k === 0 ? I.concreto : t % 4 === 0 ? I.reboco : k === 1 ? (luz === I.janela_acesa ? I.pano_branco : I.concreto)
        : luz;
      // escritórios
      case 1: return canto || t % 5 === 0 ? I.ferro_placa : k === 0 ? I.ferro_placa : h01(f, 4, 0, l.s) < .35 ? I.janela_acesa
        : h01(piso(t / 5), f, lado, l.s) < .25 ? I.janela_acesa : I.janela_escura;
      case 2: return canto ? I.tijolo : k === 0 || t % 3 === 0 ? I.tijolo : k === 3 ? I.tijolo : luz;
      // torre negra
      case 3: return canto ? l.neon : f % 6 === 5 && k === 0 ? l.neon : t % 6 === 3 ? I.ferro_placa : h01(t, y, lado, l.s) < .05 ? I.janela_acesa
        : I.janela_escura;
      case 4: return canto ? I.azulejo_metro : k === 0 ? I.azulejo_metro : t % 2 === 0 ? I.azulejo_metro : luz;
      default: return canto ? I.ferro_placa : k === 0 ? I.concreto : k === 3 ? I.ferro_placa : luz;
    }
  }
  predio(p, l, y0, inv = false) {                                 // inv: de ponta-cabeça, pendurado no céu
    const { X0, Z0 } = p, lx = l.x1 - l.x0, lz = l.z1 - l.z0, D = l.corta
      ? (y => { const b = piso(y / 9), q = h01(b, 6, 0, l.s); return q < .35 ? (h01(b, 7, 0, l.s) < .5 ? -2 : 2) : 0; }) : null, eixo = l.s & 1;
      if (l.x0 > X0 + 20 || l.x1 < X0 - 5 || l.z0 > Z0 + 20 || l.z1 < Z0 - 5) return;
    for (let y = 1; y <= l.h; y++) { const dd = D && y > 9 ? D(y) : 0, ox = eixo ? dd : 0, oz = eixo ? 0 : dd, Y = inv ? y0 - y : y0 + y; if (Y > 250) break;
      for (let z = Math.max(Z0, l.z0 + oz); z <= Math.min(Z0 + 15, l.z1 + oz); z++) for (let x = Math.max(X0, l.x0 + ox); x <= Math.min(X0 + 15,
      l.x1 + ox); x++) {
      const a = x - ox - l.x0, c = z - oz - l.z0, bx = Math.min(a, lx - a), bz = Math.min(c, lz - c), b = Math.min(bx, bz); let id = I.concreto;
      if (y < 5 && !inv && l.est !== 3) {                         // térreo de loja: vitrine recuada, luz por dentro
        if (b === 0) id = (bx === 0 && bz === 0) || (bx === 0 ? c : a) % 6 === 0 ? I.ferro_placa : y === 4 ? l.placa : 0;
          else if (b === 1) id = y === 4 ? I.concreto : (bx === 1 ? c : a) % 6 === 3 &&
          y < 3 ? I.maquina : y === 3 ? I.janela_acesa : h01(piso(a / 3), 9, piso(c / 3), l.s) < .3 ? I.estante : I.janela_acesa; else id = I.concreto;
      } else if (b === 0) id = bx === 0 ? this.fachada(l, c, y, lz, a ? 1 : 0) : this.fachada(l, a, y, lx, c ? 3 : 2);
      if (id) p.put(x, Y, z, id, true); } }
    if (inv) return; const topo = y0 + l.h, r = rngOf(l.s ^ 91), cx = l.x0 + lx / 2 | 0, cz = l.z0 + lz / 2 | 0;
    for (let z = l.z0; z <= l.z1; z++) for (let x = l.x0; x <= l.x1; x++) if (x === l.x0 || x === l.x1 || z === l.z0 || z === l.z1) p.put(x, topo + 1, z,
      l.est === 3 ? I.ferro_placa : I.concreto);
    const caixa = (x0, z0, w, d, h, id) => { for (let y = 1; y <= h; y++) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) p.put(x0 + x, topo + y,
      z0 + z, typeof id === 'function' ? id(x, y, z) : id, true); };
    caixa(l.x0 + 2 + (r() * 3 | 0), l.z0 + 2 + (r() * 3 | 0), 4, 3, 3, (x, y) => y === 2 && x % 2 ? I.grade : I.ferro_placa); if (r() < .6) {
      const x = l.x1 - 5, z = l.z1 - 5; for (const [a, c] of [[0, 0], [2, 0], [0, 2], [2, 2]]) for (let k = 1; k < 3; k++) p.put(x + a, topo + k, z + c,
      I.grade_ferro, true); for (let k = 3; k < 6; k++) for (let c = 0; c < 3; c++) for (let a = 0; a < 3;
      a++) p.put(x + a, topo + k, z + c, I.barril, true); }
    if (l.h > 40) { const n = 7 + r() * 12 | 0; for (let k = 1; k <= n; k++) p.put(cx, topo + k, cz, I.grade_ferro, true);
      p.put(cx, topo + n + 1, cz, l.neon, true); }
    if (r() < .55 && lx > 8) { const w = 8 + (r() * 3 | 0), x = cx - (w >> 1), z = r() < .5 ? l.z0 + 1 : l.z1 - 1;
      for (let a = 0; a < w; a++) for (let k = 3; k < 8; k++) p.put(x + a, topo + k, z, a === 0 || a === w - 1 || k === 3 || k === 7 ? l.neon : l.placa,
      true); for (const a of [1, w - 2]) for (let k = 1; k < 3; k++) p.put(x + a, topo + k, z, I.grade_ferro, true); }
    // letreiros verticais e toldos sobre a calçada
    for (let i = 0; i < 4; i++) { if (r() < .35 || l.h < 13) { r(); r(); r(); continue;
      } const v = i & 1, s = i < 2 ? -1 : 1, u = 2 + r() * ((v ? lx : lz) - 4) | 0, b = 6 + r() * 5 | 0, H = Math.min(l.h - b - 2, 6 + r() * 12 | 0),
      id = i % 2 ? I.letreiro_a : I.letreiro_b; for (let k = 0; k < H; k++) for (let e = 1; e < 3; e++) {
      const x = v ? l.x0 + u : s < 0 ? l.x0 - e : l.x1 + e, z = v ? (s < 0 ? l.z0 - e : l.z1 + e) : l.z0 + u;
      p.put(x, y0 + b + k, z, k === 0 || k === H - 1 ? l.neon : id, true); } }
    if (l.est !== 3 && !l.sobe) { const T = [I.pano_vermelho, I.pano_azul, I.pano_roxo, I.pano_verde][l.s & 3]; for (let x = l.x0; x <= l.x1; x++) {
      p.put(x, y0 + 5, l.z0 - 1, x & 1 ? T : I.pano_branco, true); p.put(x, y0 + 5, l.z1 + 1, x & 1 ? T : I.pano_branco, true); } }
  }
  chunkEco(cx, cz) {
    const B = new Uint8Array(256 * CH), tint = new Uint8Array(256).fill(5 | 12 << 4), X0 = cx * 16, Z0 = cz * 16, S = this.seed, N = this.b,
      p = new Pincel(B, X0, Z0);
    B.fill(25, 0, 256); B.fill(1, 256, 44 << 8); B.fill(I.concreto, 44 << 8, 61 << 8);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = X0 + x, wz = Z0 + z, c = z << 4 | x, u = modu(wx + 7, 48), v = modu(wz + 7, 48), rx = u < 14, rz = v < 14, i = 60 << 8 | c;
        if (!rx && !rz) continue; const ax = u > 2 && u < 11, az = v > 2 && v < 11, via = (rx && ax) || (rz && az),
        livre = !this.lug.some(q => hip(q.x - wx, q.z - wz) < q.r + 2);
      if (via) { let id = I.asfalto; if (rx && ax && !rz && (v === 15 || v === 16 || v === 46 || v === 45)) id = u & 1 ? I.asfalto_faixa : id;
        else if (rz && az && !rx && (u === 15 || u === 16 || u === 46 || u === 45)) id = v & 1 ? I.asfalto_faixa : id;
        else if ((rx && !rz && (u === 6 || u === 7) && v % 6 < 3 && u === 6) || (rz && !rx && v === 6 && u % 6 < 3)) id = I.concreto; B[i] = id; }
      else { B[i] = (u === 2 || u === 11) && !rz || (v === 2 || v === 11) && !rx ? I.pedra_lisa : I.calcamento; if (livre) { const canto = rx && rz;
        if (!canto && ((rx && (u === 2 || u === 11) && v % 17 === 3) || (rz && (v === 2 || v === 11) && u % 17 === 3))) {
        for (let k = 1; k < 6; k++) B[i + k * 256] = I.grade_ferro; B[i + 6 * 256] = I.poste_luz;
        } else if (!canto && ((rx && (u === 0 || u === 13)) || (rz && (v === 0 || v === 13))) && h01(wx, 7, wz, S) < .035) { B[i + 256] = I.maquina;
        B[i + 512] = h01(wx, 8, wz, S) < .5 ? I.neon_ciano : I.letreiro_a; } } }
    }
    for (let j = piso((Z0 - 12) / 48); j <= piso((Z0 + 27) / 48); j++) for (let i = piso((X0 - 12) / 48); i <= piso((X0 + 27) / 48); i++) {
      const q = this.quadra(i, j); if (q.tipo === 'parque') this.parque(p, q); else if (q.tipo === 'errada') {
        for (let z = Math.max(Z0, q.z0); z <= Math.min(Z0 + 15, q.z0 + 33); z++) for (let x = Math.max(X0, q.x0); x <= Math.min(X0 + 15, q.x0 + 33); x++) {
        const h = h01(x, 3, z, S); p.put(x, 60, z, h < .5 ? I.asfalto : I.concreto, true);
        if (h > .985) p.put(x, 61, z, h > .992 ? I.neon_rosa : I.concreto); } for (const l of q.L) { const y = 60 + l.sobe; for (let k = 0; k < 15; k++) {
        const e = k * .95; for (let z = Math.max(Z0, Math.ceil(l.z0 + e)); z <= Math.min(Z0 + 15, l.z1 - e); z++) for (let x = Math.max(X0,
        Math.ceil(l.x0 + e)); x <= Math.min(X0 + 15, l.x1 - e); x++) if (h01(x, k, z, l.s) > .12 || k < 1) p.put(x, y - k, z,
        k < 1 ? I.asfalto : h01(x, k, z, 3) < .04 ? I.neon_ciano : k < 5 ? I.concreto : 1, true); } this.predio(p, l, y); } }
      else { for (const l of q.L) this.predio(p, l, 60); if (q.ceu) { for (let k = 0; k < 6; k++) for (let z = Math.max(Z0,
        q.ceu.z0 - 3 + k); z <= Math.min(Z0 + 15, q.ceu.z1 + 3 - k); z++) for (let x = Math.max(X0, q.ceu.x0 - 3 + k);
        x <= Math.min(X0 + 15, q.ceu.x1 + 3 - k); x++) p.put(x, 214 + k, z, k ? 1 : I.asfalto, true); this.predio(p, q.ceu, 214, true); } this.fios(p, q); }
    }
    this.trilho(p, B, X0, Z0); return { B, tint };
  }
  fios(p, q) {                                                    // passarelas de pedestre de um lado ao outro da rua, com néon por baixo
    const r = rngOf(hash3(q.gx, 31, q.gz, this.seed)), e = r() < .5, u = 8 + r() * 17 | 0, y = 68 + (r() * 2 | 0) * 4;
      if (r() > .34 || q.tipo !== 'predios' || !q.L.length || (e && this.elevado(q.gx))) return;
      const n = this.quadra(q.gx - (e ? 1 : 0), q.gz - (e ? 0 : 1)); if (n.tipo !== 'predios' || !n.L.length ||
      this.lug.some(a => hip(a.x - q.x0, a.z - q.z0) < a.r + 40)) return;
    for (let k = -1; k < 16; k++) for (let w = -2; w < 3; w++) { const x = e ? q.x0 - k : q.x0 + u + w, z = e ? q.z0 + u + w : q.z0 - k,
      b = Math.abs(w) === 2; p.put(x, y, z, b ? (k % 3 ? I.concreto : I.neon_ciano) : I.concreto); if (b) { p.put(x, y + 1, z, I.grade_ferro);
      p.put(x, y + 4, z, I.ferro_placa); if (k % 4 === 0) for (let j = 2; j < 4; j++) p.put(x, y + j, z, I.grade_ferro);
      } else p.put(x, y + 4, z, k % 5 === 2 && !w ? I.poste_luz : I.ferro_placa); }
  }
  parque(p, q) {
    const { x0, z0 } = q, r = rngOf(hash3(q.gx, 41, q.gz, this.seed)), tq = this.tile((x0 + 17) >> 6, (z0 + 17) >> 6);
      if ((tq.ob || []).some(a => !a.ar && hip(a.x - x0 - 17, a.z - z0 - 17) < a.r + 12)) return;
      if (this.lug.some(a => hip(a.x - x0 - 17, a.z - z0 - 17) < a.r + 24)) return;
      for (let z = Math.max(p.Z0, z0); z <= Math.min(p.Z0 + 15, z0 + 33); z++) for (let x = Math.max(p.X0, x0); x <= Math.min(p.X0 + 15, x0 + 33); x++) {
      const a = x - x0, c = z - z0, b = Math.min(a, 33 - a, c, 33 - c), cam = Math.abs(a - 16.5) < 2 || Math.abs(c - 16.5) < 2, h = h01(x, 5, z, this.seed);
      p.put(x, 60, z, cam || b === 0 ? I.calcamento : 3, true); if (b === 0 && !cam) p.put(x, 61, z, I.grade_ferro);
      else if (!cam && b > 1) p.put(x, 61, z, h < .3 ? I.relva_alta : h < .34 ? I.flor_rubra : h < .36 ? I.lirio_lua : 0);
      if (hip(a - 16.5, c - 16.5) < 5) p.put(x, 60, z, hip(a - 16.5, c - 16.5) < 3.8 ? 8 : I.marmore, true); }
    for (const [a, c] of [[8, 8], [25, 8], [8, 25], [25, 25]]) { const f = { x: x0 + a, y: 60, z: z0 + c, s: r() * 1e9 | 0, R: 9 };
      if (r() < .85) FORMA[r() < .7 ? 'cerejeira' : 'astral'](p, f, rngOf(f.s)); } for (const [a, c] of [[14, 3], [19, 30], [3, 19], [30, 14]]) {
      for (let k = 1; k < 4; k++) p.put(x0 + a, 60 + k, z0 + c, I.grade_ferro); p.put(x0 + a, 64, z0 + c, I.poste_luz); }
  }
  elevado(gx) { return modu(gx, 4) === 2; }                       // ruas norte-sul com trilho por cima
  trilho(p, B, X0, Z0) {
    const g = Math.round((X0 + 8) / 48); for (const gx of [g - 1, g, g + 1]) { if (!this.elevado(gx)) continue; const cx = gx * 48;
      if (cx + 5 < X0 || cx - 5 > X0 + 15) continue; for (let z = Z0; z < Z0 + 16; z++) { if (this.lug.some(q => hip(q.x - cx, q.z - z) < q.r + 7)) continue;
      const m = modu(z, 16), quebra = h01(piso(z / 24), 51, gx, this.seed) < .08;
      if (!quebra) for (let a = -4; a <= 4; a++) { const b = Math.abs(a); p.put(cx + a, 75, z,
        b === 4 ? (m === 4 || m === 12 ? I.neon_ciano : I.concreto) : b === 2 ? I.ferro_placa : I.concreto, true);
        if (b === 4) p.put(cx + a, 76, z, I.grade_ferro, true); if (b < 2 && m < 2) p.put(cx + a, 74, z, I.concreto, true); }
      if (m < 2) for (let y = 61; y < 75; y++) for (const a of y > 72 ? [-3, -2, -1, 0, 1, 2, 3] : [0, 1]) p.put(cx + a, y, z,
        y === 63 ? I.neon_rosa : I.concreto, true);
      const t = piso(z / 112), w = z - t * 112; if (h01(t, 52, gx, this.seed) < .5 && w > 8 && w < 66) { const vag = (w - 9) % 19;
        if (vag !== 18) for (let y = 76; y < 81; y++) for (let a = -2; a <= 2; a++) {
        const b = Math.abs(a), casca = b === 2 || y === 76 || y === 80 || vag === 0 || vag === 17;
        p.put(cx + a, y, z, !casca ? 0 : y === 78 && (b === 2 ? vag % 4 !== 0 : b < 2) ? I.janela_acesa : y === 77 &&
        b === 2 ? I.neon_ciano : y === 80 ? I.ferro_placa : I.azulejo_metro, true); } } } }
  }

  // ---------- 10. interface ----------
  // Coluna: o.h altura do chão, o.d bioma, o.gt cor da relva 0..15, o.wt cor da água 0..15 (os outros campos estão em newCol)
  col(x, z, o) {
    if (this.dim === 0) return this.colAuren(x, z, o); if (this.dim === DIM.abismo) return this.colAbismo(x, z, o);
      if (this.dim === DIM.astral) return this.colAstral(x, z, o); if (this.dim === DIM.eco) return this.colEco(x, z, o);
    o.h = 64; o.d = BIO.palco; o.gt = 7; o.wt = 10; return o;
  }
  altura(x, z) { return this.col(piso(x), piso(z), this.oA || (this.oA = this.newCol())).h; }
  // Amostra barata para o terreno distante: { h, r, g, b, agua } + { lava, copa: altura extra da mata, vazio: nada ali }
  longe(x, z, o) {
    x = piso(x); z = piso(z); o.agua = o.lava = o.vazio = false; o.copa = 0; let c;
    if (this.dim !== 0) { this.col(x, z, o); if (this.dim === DIM.abismo) { o.lava = o.h <= 40 || !!o.sl; if (o.h < 40) o.h = 40;
      c = o.lava ? [255, 120, 36] : o.d === BIO.floresta_rubra ? [190, 42, 62] : o.d === BIO.ossario ? [150, 120, 116] : [112, 42, 52];
      } else if (this.dim === DIM.astral) { o.vazio = o.h < 2; c = [150, 206, 222]; } else if (this.dim === DIM.eco) c = [54, 58, 78]; else c = rampAt(7);
      o.r = c[0]; o.g = c[1]; o.b = c[2]; return o; }
    this.nat(x, z, o); const h = o.h = piso(clamp(o.f, 6, 214)), d = o.d;
    if (o.lq || o.sl) { o.lava = true; if (o.lq > o.h) o.h = o.lq; c = [255, 124, 40]; } else if (h < SEA) { o.h = SEA;
      if (d === 7 || (d === 6 && this.b.n2(x * .02, z * .02 + 40) > -.25)) c = [196, 232, 250]; else { o.agua = true;
      const k = o.wt / 15, p = clamp((SEA - h) / 14, 0, 1); c = [lerp(lerp(96, 78, k), lerp(44, 22, k), p), lerp(lerp(140, 214, k), lerp(96, 118, k), p),
      lerp(lerp(104, 214, k), lerp(92, 178, k), p)]; } }
    else {
      c = SOLO_B[d] || rampAt(o.gt); if (h <= SEA + 1 && d !== 8 && d !== 9 && d !== 11) c = [246, 226, 176]; if (d === 5) {
        const q = CAMADAS[(h + (4 * this.b.n2(x * .011, z * .011) | 0) + 128) & 127];
        c = q === 5 ? [222, 128, 82] : q === 6 ? [186, 86, 70] : [244, 190, 138]; if (h < 78) c = c.map((v, i) => lerp(v, rampAt(o.gt)[i], .5)); }
      if (d === 12 && h > 90) c = c.map((v, i) => lerp(v, [132, 156, 148][i], .45)); const s = d === 7 ? 0 : o.serra > 20 ? smooth(104, 122, h) : 0;
        if (o.serra > 20 && h > 96) c = c.map((v, i) => lerp(lerp(v, [142, 148, 168][i], .7), [240, 248, 255][i], s));
        const C = COPA_B[d], m = C && o.ob !== 2 && h > SEA && !(o.serra > 20)
        ? C[3] * (d === 1 || d === 2 ? .7 + .3 * this.mata(x, z) : this.mata(x, z)) * 1.15 : 0; if (m > 0) { const k = Math.min(1, m);
        c = c.map((v, i) => lerp(v, C[i], k)); o.copa = k * (d === 2 ? 14 : 7); }
    }
    o.r = c[0]; o.g = c[1]; o.b = c[2]; return o;
  }
  // Ilhas flutuantes a menos de r blocos (para o horizonte): [{ x, y: topo, z, r }]
  ilhasPerto(x, z, r) { return this.dim === 0 ? this.todasIlhas(x, z, r) : this.dim === DIM.astral ? this.astrais(x, z, r) : []; }
  // Obras (fixas e sorteadas) que tocam um chunk: [{ id, key, x, y, z, r, seed, lugar }]
  obrasPerto(cx, cz) {
    const X = cx * 16 + 8, Z = cz * 16 + 8, l = [], t = this.tile(X >> 6, Z >> 6);
      for (const p of this.lug) if (Reg.obra[p.obra] && Math.abs(p.x - X) < p.r + 8 && Math.abs(p.z - Z) < p.r + 8) l.push({ id: p.key, key: p.obra, x: p.x,
      y: p.y ?? this.altura(p.x, p.z), z: p.z, r: p.r, seed: p.seed, lugar: p });
    if (!t.ob) t.ob = this.obrasTile(t); for (const c of t.ob) if (Math.abs(c.x - X) < c.r + 8 && Math.abs(c.z - Z) < c.r + 8) l.push(c); return l;
  }
  // Constrói (uma vez) e devolve a obra. As usadas há mais tempo saem do cache; as marcas só são avisadas na primeira vez.
  obra(p) {
    let o = this.obras.get(p.id); if (o) { this.obras.delete(p.id); this.obras.set(p.id, o); return o; } o = new Obra(p.id, p.key, p.x, p.y, p.z, p.r, this);
    try { Reg.obra[p.key].faz(o, { gen: this, x: p.x, y: p.y, z: p.z, seed: p.seed, rng: rngOf(p.seed), dim: this.dim, lugar: p.lugar }); } catch (e) {
      console.error('obra ' + p.key, e); }
    if (this.obras.size > 48) { const k = this.obras.keys().next().value; this.obras.delete(k); } this.obras.set(p.id, o); if (!this.feitas.has(p.id)) {
      this.feitas.add(p.id); this.pend.push({ id: p.id, key: p.key, x: p.x, y: p.y, z: p.z, marcas: o.marcas }); } return o;
  }
  chunk(cx, cz) {
    if (this.memo.size > 24000) this.memo.clear(); let g;
    if (this.dim === 0) g = this.chunkAuren(cx, cz); else if (this.dim === DIM.abismo) g = this.chunkAbismo(cx, cz);
      else if (this.dim === DIM.astral) g = this.chunkAstral(cx, cz); else if (this.dim === DIM.eco) g = this.chunkEco(cx, cz);
    else { const B = new Uint8Array(256 * CH); B.fill(25, 0, 256); B.fill(1, 256, 61 << 8); B.fill(2, 61 << 8, 64 << 8); B.fill(3, 64 << 8, 65 << 8); g = {
      B, tint: new Uint8Array(256).fill(7 | 10 << 4) }; }
    for (const p of this.obrasPerto(cx, cz)) this.obra(p).carimba(g.B, cx, cz); return g;
  }
  spawn() {
    if (this.dim === DIM.palco) return [0, 65, 0]; const p = this.lug[0],
      [x, y, z] = this.dim === 0 ? [NASCE[0], this.altura(...NASCE) + 1, NASCE[1]] : [p.x, (p.y ?? this.altura(p.x, p.z)) + 1, p.z];
      return this.vago(x, y, z) || [x, y, z];
  }
  // Lugar livre mais perto de um ponto: chão firme embaixo, dois blocos de ar em cima e longe de portais
  vago(x, y, z) {
    const ch = new Map(), at = (a, b, c) => { const k = chave(a >> 4, c >> 4); let g = ch.get(k); if (!g) ch.set(k, g = this.chunk(a >> 4, c >> 4).B);
      return g[b << 8 | (c & 15) << 4 | a & 15]; }, passa = b => !SOLID[b] && !LIQ[b], por = [];
    for (const p of this.obrasPerto(x >> 4, z >> 4)) for (const m of this.obra(p).marcas) if (m.t === 'portal') por.push(m);
    for (let i = 0; i < 700; i++) { const an = i * 2.39996, r = .62 * Math.sqrt(i), a = Math.round(x + Math.cos(an) * r),
      c = Math.round(z + Math.sin(an) * r); if (por.some(m => hip(m.x - a, m.z - c) < 5.5)) continue; for (const d of [0, 1, -1, 2, -2, 3]) {
      const b = at(a, y + d - 1, c); if (b && SOLID[b] && !FOFO[b] && !CAIXAS[b] && passa(at(a, y + d, c)) && passa(at(a, y + d + 1, c)) &&
      passa(at(a, y + d + 2, c))) return [a, y + d, c]; } } return null;
  }
}
// ---------- pincel: escreve num chunk em coordenadas do mundo ----------
class Pincel {
  constructor(B, X0, Z0) { this.B = B; this.X0 = X0; this.Z0 = Z0; }
  at(x, y, z) { x -= this.X0; z -= this.Z0; return x < 0 || x > 15 || z < 0 || z > 15 || y < 0 || y >= CH ? -1 : this.B[y << 8 | z << 4 | x]; }
  // escreve só em ar, planta ou (se for madeira) copa. f = à força
  put(x, y, z, id, f) { x -= this.X0; z -= this.Z0; if (x < 0 || x > 15 || z < 0 || z > 15 || y < 1 || y > 252) return;
    const i = y << 8 | z << 4 | x, o = this.B[i]; if (f || o === 0 || planta_(o) || (FOFO[o] && !FOFO[id])) this.B[i] = id; }
  raiz(x, y, z, id, n = 9) { for (let k = 0; k < n; k++) { const b = this.at(x, y - k, z);
    if (b === 0 || (b > 0 && !SOLID[b])) this.put(x, y - k, z, id, true); else break; } }
  // elipsoide de folhas com borda irregular. f(x,y,z,D) opcional escolhe o bloco
  copa(a, b, c, rx, ry, id, s, furo = .26) {
    const X0 = this.X0, Z0 = this.Z0, x0 = Math.max(X0, Math.ceil(a - rx)), x1 = Math.min(X0 + 15, piso(a + rx)), z0 = Math.max(Z0, Math.ceil(c - rx)),
      z1 = Math.min(Z0 + 15, piso(c + rx)); if (x0 > x1 || z0 > z1) return; const f = typeof id === 'function', ix = 1 / (rx * rx), iy = 1 / (ry * ry);
    for (let y = Math.ceil(b - ry); y <= b + ry; y++) { const v = y - b, qy = v * v * iy * (v < 0 ? 1.7 : 1);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const D = (x - a) * (x - a) * ix + qy + (z - c) * (z - c) * ix;
      if (D < 1 && (D < 1 - furo || D < 1 - h01(x, y, z, s) * furo)) this.put(x, y, z, f ? id(x, y, z, D) : id); } }
  }
  pedra(a, b, c, rx, ry, id, s) { const x0 = Math.max(this.X0, Math.ceil(a - rx)), x1 = Math.min(this.X0 + 15, piso(a + rx)),
    z0 = Math.max(this.Z0, Math.ceil(c - rx)), z1 = Math.min(this.Z0 + 15, piso(c + rx)), f = typeof id === 'function';
    for (let y = Math.ceil(b - ry); y <= b + ry; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const D = ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 + ((z - c) / rx) ** 2;
    if (D < 1 - h01(x, y, z, s) * .2) this.put(x, y, z, f ? id(x, y, z, D) : id, true); } }
  disco(a, y, c, r, id, f) { for (let z = Math.max(this.Z0, Math.ceil(c - r)); z <= Math.min(this.Z0 + 15, c + r); z++) for (let x = Math.max(this.X0,
    Math.ceil(a - r)); x <= Math.min(this.X0 + 15, a + r); x++) if ((x - a) ** 2 + (z - c) ** 2 <= r * r) this.put(x, y, z,
    typeof id === 'function' ? id(x, y, z) : id, f); }
  // galho que serpenteia; devolve a ponta
  galho(r, a, b, c, dx, dy, dz, n, id, cur = .18) { for (let k = 0; k < n; k++) { this.put(Math.round(a), Math.round(b), Math.round(c), id, true); a += dx;
    b += dy; c += dz; dx += (r() - .5) * cur; dz += (r() - .5) * cur; } return [a, b, c]; }
  // espalha no chão, sobre o que já está lá
  chao(x, y, z, R, id, s, dens = .5) { for (let c = Math.max(this.Z0, z - R); c <= Math.min(this.Z0 + 15, z + R); c++) for (let a = Math.max(this.X0,
    x - R); a <= Math.min(this.X0 + 15, x + R); a++) { const d = hip(a - x, c - z) / R; if (d > 1 || h01(a, 1, c, s) > dens * (1.3 - d)) continue;
    for (let k = 5; k > -6; k--) { const b = this.at(a, y + k - 1, c); if (b > 0 && SOLID[b] && !FOFO[b]) { const e = this.at(a, y + k, c);
    if (e === 0 && KIND[b] === K.CUBE && !BLOCKS[b].tronco) this.put(a, y + k, c, id); break; } } } }
  // pontas de folha penduradas sob uma copa
  franja(x, y, z, R, id, s, n, dens) { for (let c = Math.max(this.Z0, z - R); c <= Math.min(this.Z0 + 15, z + R); c++) for (let a = Math.max(this.X0,
    x - R); a <= Math.min(this.X0 + 15, x + R); a++) { const d = hip(a - x, c - z); if (d > R || d < R * .45 || h01(a, 2, c, s) > dens) continue;
    for (let k = 5; k > -9; k--) { const b = this.at(a, y + k, c); if (b > 0 && FOFO[b] && this.at(a, y + k - 1, c) === 0) {
    const q = 1 + (h01(a, 3, c, s) * n | 0); for (let j = 1; j <= q; j++) this.put(a, y + k - j, c, id); break; } if (b > 0 && FOFO[b]) continue; } } }
}
// ---------- plantas e formações: f = { x, y: chão, z, s }, p = pincel, r = sorteio próprio ----------
// Tronco de n×n com raízes que se abrem
function tronco(p, f, r, n, H, id) {
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { p.raiz(f.x + i, f.y, f.z + j, id);
    for (let k = 1; k <= H; k++) p.put(f.x + i, f.y + k, f.z + j, id, true); }
  const m = (n - 1) / 2; if (n > 1) for (let i = 0; i < 8; i++) { const a = i * .785 + r() * .5, d = n / 2 + .6 + r() * .5,
    x = Math.round(f.x + m + Math.cos(a) * d), z = Math.round(f.z + m + Math.sin(a) * d), q = r() * (n + 1.5) | 0; if (r() < .75) { p.raiz(x, f.y, z, id);
    for (let k = 1; k <= q; k++) p.put(x, f.y + k, z, id, true); } }
}
// Copa em nuvens: n galhos saindo do alto do tronco, cada um com a sua almofada, e uma tampa
function nuvens(p, f, r, cx, y, cz, o) {
  const a0 = r() * 6.28; for (let i = 0; i < o.n; i++) { const a = a0 + i * 6.283 / o.n + (r() - .5) * .5,
    b = p.galho(r, cx, y - (i & 1) * (o.desce || 1), cz, Math.cos(a) * o.vx, o.vy, Math.sin(a) * o.vx, o.l + r() * 1.6 | 0, o.tr);
    const q = .85 + r() * .3, fo = Array.isArray(o.fo) ? o.fo[h01(f.s, i, 3, 1) < .24 ? 1 : 0] : o.fo;
    p.copa(b[0], b[1] + (o.sobe || 0), b[2], o.rx * q, o.ry * q, fo, f.s + i, o.furo); }
  if (o.tx) p.copa(cx, y + (o.ty || 2), cz, o.tx, o.th, Array.isArray(o.fo) ? o.fo[0] : o.fo, f.s + 9, o.furo);
}
const luzes = (a, b, q, s) => (x, y, z, D) => D > .55 && h01(x, y, z, s) < q ? b : a;
// Pinheiro em saias: cada saia abre e fecha; nv = neve nas pontas
function pinheiro(p, f, r, H, R, nv, n = 1) {
  tronco(p, f, r, n, H - 4, I.pinheiro); const m = (n - 1) / 2, cx = f.x + m, cz = f.z + m, base = 2 + (r() * 2 | 0) + (n > 1 ? 1 : 0), T = 3;
    for (let y = base; y <= H + 1; y++) {
    const raio = Y => Y > H + 1 ? 0 : Math.max(Y > H ? .6 : 1.25, R * ((H + 1 - Y) / (H + 1 - base)) ** .85 * (.6 + .55 * ((H + 1 - Y) % T) / T)),
      rr = raio(y), cima = raio(y + 1); const X0 = Math.max(p.X0, Math.ceil(cx - rr)), X1 = Math.min(p.X0 + 15, piso(cx + rr));
    for (let z = Math.max(p.Z0, Math.ceil(cz - rr)); z <= Math.min(p.Z0 + 15, cz + rr); z++) for (let x = X0; x <= X1; x++) {
      const d = hip(x - cx, z - cz), e = h01(x, y, z, f.s); if (d > rr - e * .7 && d > .8) continue;
      p.put(x, f.y + y, z, nv && d > cima - .55 && e < .9 ? I.folha_neve : I.folha_pinho); }
  } p.put(piso(cx), f.y + H + 2, piso(cz), nv ? I.folha_neve : I.folha_pinho);
}
// Chapéu de cogumelo: cúpula oca com borda caída
function chapeu(p, cx, y, cz, R, h, id, s, pinta) {
  for (let k = -1; k <= h; k++) { const cur = j => j < 0 ? 1 : j > h ? 0 : (1 - (j / (h + 1)) ** 1.4) ** .75, rr = R * cur(k);
    for (let z = Math.max(p.Z0, Math.ceil(cz - rr)); z <= Math.min(p.Z0 + 15, cz + rr); z++) for (let x = Math.max(p.X0,
    Math.ceil(cx - rr)); x <= Math.min(p.X0 + 15, cx + rr); x++) {
    const d = hip(x - cx, z - cz); if (d > rr) continue; const dentro = k < h - 1 && d < R * cur(k + 1) - .7; if (k < 0 ? d < R - 1.2 : dentro) continue;
      p.put(x, y + k, z, pinta && h01(x >> 1, (y + k) >> 1, z >> 1, s) < .13 ? pinta : id); } }
  for (let z = -1; z < 2; z++) for (let x = -1; x < 2; x++) p.put(piso(cx) + x, y + h - 1, piso(cz) + z, id);
}
// Cristal inclinado: prisma que afina na ponta
function prisma(p, x, y, z, dx, dz, H, R, id, id2, s) {
  for (let k = -3; k <= H; k++) { const q = k / H, rr = R * (q > .72 ? Math.max(.12, (1 - q) / .28) : 1), a = x + dx * k, c = z + dz * k;
    for (let j = Math.max(p.Z0, Math.ceil(c - rr)); j <= Math.min(p.Z0 + 15, c + rr); j++) for (let i = Math.max(p.X0,
    Math.ceil(a - rr)); i <= Math.min(p.X0 + 15, a + rr); i++) if (Math.abs(i - a) + Math.abs(j - c) <= rr * 1.3) p.put(i, y + k, j,
    id2 && h01(i, y + k >> 2, j, s) < .3 ? id2 : id, true); if (rr < .7) p.put(Math.round(a), y + k, Math.round(c), id, true); }
}
// Chifre de pedra: um corpo que sobe, curva e afina
function chifre(p, f, r, H, R, cur, id) { let x = f.x, y = f.y - 3, z = f.z, a = r() * 6.28, inc = 0; const n = H + 6; for (let i = 0; i < n; i++) {
  const q = i / n; p.pedra(x, y, z, Math.max(.8, R * (1 - q) ** .8), Math.max(.9, R * (1 - q)), id, f.s + i); inc = cur * q * q;
  x += Math.cos(a) * Math.sin(inc); z += Math.sin(a) * Math.sin(inc); y += Math.cos(inc); a += (r() - .5) * .1; } }
const faixa = (x, y, z) => CAMADAS[(y + (x + z >> 4)) & 127], rochosa = (x, y, z) => h01(x, y, z, 5) < .34 ? I.rocha_musgo : I.rocha;

const FORMA = {
  carvalho(p, f, r) { const H = 5 + r() * 3 | 0; tronco(p, f, r, 1, H, I.carvalho);
    nuvens(p, f, r, f.x, f.y + H, f.z, { n: 4, vx: .72, vy: .55, l: 2, rx: 2.9, ry: 2, tr: I.carvalho, fo: I.folha, tx: 3.1, th: 2.4, ty: 2.4 }); },
  carvalho_p(p, f, r) { const H = 3 + r() * 2 | 0; tronco(p, f, r, 1, H, I.carvalho); p.copa(f.x, f.y + H + 1.4, f.z, 2.7, 2, I.folha, f.s);
    p.copa(f.x + r() * 2 - 1, f.y + H + 2.6, f.z + r() * 2 - 1, 1.9, 1.6, I.folha, f.s + 1); },
  carvalhao(p, f, r) {
    const H = 8 + r() * 4 | 0; tronco(p, f, r, 2, H, I.carvalho); const cx = f.x + .5, cz = f.z + .5;
      nuvens(p, f, r, cx, f.y + H - 2, cz, { n: 5, vx: .92, vy: .42, l: 4, rx: 3.9, ry: 2.4, sobe: .8, tr: I.carvalho, fo: I.folha });
    nuvens(p, { ...f, s: f.s + 40 }, r, cx, f.y + H, cz, { n: 4, vx: .6, vy: .8, l: 3, rx: 3.7, ry: 2.5, sobe: .8, tr: I.carvalho, fo: I.folha, tx: 4.6,
      th: 3, ty: 4.6 });
  },
  betula(p, f, r) { const H = 8 + r() * 4 | 0; p.raiz(f.x, f.y, f.z, I.betula);
    const t = p.galho(r, f.x, f.y + 1, f.z, (r() - .5) * .14, 1, (r() - .5) * .14, H, I.betula, .06);
    p.copa(t[0], t[1] - 3.6, t[2], 2.7, 1.7, I.folha_betula, f.s); p.copa(t[0] + r() - .5, t[1] - 1.6, t[2] + r() - .5, 2.4, 1.7, I.folha_betula, f.s + 1);
    p.copa(t[0], t[1] + .6, t[2], 1.7, 1.9, I.folha_betula, f.s + 2); },
  arbusto(p, f, r) { p.copa(f.x, f.y + 1.1, f.z, 1.5 + r() * .9, 1.2 + r() * .5, I.folha, f.s); },
  arbusto_r(p, f, r) { p.copa(f.x, f.y + 1.1, f.z, 1.5 + r() * .9, 1.2 + r() * .5, r() < .5 ? I.folha_rubra : I.folha_dourada, f.s); },
  cerejeira(p, f, r) {
    const H = 4 + r() * 3 | 0; p.raiz(f.x, f.y, f.z, I.cerejeira); const t = p.galho(r, f.x, f.y + 1, f.z, (r() - .5) * .5, 1, (r() - .5) * .5, H,
      I.cerejeira); nuvens(p, f, r, t[0], t[1], t[2], { n: 4, vx: .88, vy: .42, l: 3, rx: 3.1, ry: 1.75, sobe: .5, tr: I.cerejeira, fo: I.folha_cerejeira,
      tx: 3.1, th: 1.9, ty: 1.8 });
    p.franja(f.x, f.y + H + 1, f.z, 6, I.folha_cerejeira, f.s, 2, .16); p.chao(f.x, f.y, f.z, 7, I.petalas, f.s, .55);
  },
  cerejeirona(p, f, r) {
    const H = 6 + r() * 3 | 0; tronco(p, f, r, 2, 3, I.cerejeira); const g = [(r() - .5) * .4, (r() - .5) * .4],
      t = p.galho(r, f.x, f.y + 3, f.z, g[0], 1, g[1], H - 2, I.cerejeira, .1); p.galho(r, f.x + 1, f.y + 3, f.z, g[0], 1, g[1], H - 3, I.cerejeira, .1);
      p.galho(r, f.x, f.y + 3, f.z + 1, g[0], 1, g[1], H - 3, I.cerejeira, .1);
    nuvens(p, f, r, t[0], t[1], t[2], { n: 6, vx: .98, vy: .30, l: 6, rx: 4.0, ry: 1.9, sobe: .6, desce: 2, tr: I.cerejeira, fo: I.folha_cerejeira });
      nuvens(p, { ...f, s: f.s + 30 }, r, t[0], t[1], t[2], { n: 4, vx: .72, vy: .75, l: 4, rx: 3.9, ry: 2, sobe: .6, tr: I.cerejeira, fo: I.folha_cerejeira,
      tx: 4.4, th: 2.3, ty: 4.6 });
    p.franja(f.x, f.y + H + 2, f.z, 11, I.folha_cerejeira, f.s, 3, .16); p.chao(f.x, f.y, f.z, 13, I.petalas, f.s, .62);
  },
  bordo(p, f, r, fo, fo2) { const H = 5 + r() * 3 | 0; tronco(p, f, r, 1, H, I.carvalho); const q = [fo, fo2];
    nuvens(p, f, r, f.x, f.y + H, f.z, { n: 4, vx: .7, vy: .5, l: 2, rx: 2.8, ry: 2.1, sobe: .4, tr: I.carvalho, fo: q, tx: 3, th: 3, ty: 2.8 });
    p.chao(f.x, f.y, f.z, 6, I.folhas_caidas, f.s, .5); },
  bordo_r(p, f, r) { FORMA.bordo(p, f, r, I.folha_rubra, I.folha_dourada); }, bordo_d(p, f, r) { FORMA.bordo(p, f, r, I.folha_dourada, I.folha_rubra); },
  bordao(p, f, r, fo, fo2) {
    const H = 10 + r() * 4 | 0; tronco(p, f, r, 2, H, I.carvalho); const q = [fo, fo2], cx = f.x + .5, cz = f.z + .5;
      nuvens(p, f, r, cx, f.y + H - 4, cz, { n: 5, vx: .95, vy: .3, l: 5, rx: 3.5, ry: 1.9, sobe: .6, tr: I.carvalho, fo: q });
      nuvens(p, { ...f, s: f.s + 20 }, r, cx, f.y + H, cz, { n: 5, vx: .8, vy: .55, l: 3, rx: 3.5, ry: 2.2, sobe: .6, tr: I.carvalho, fo: q, tx: 3.9,
      th: 2.9, ty: 4 }); p.chao(f.x, f.y, f.z, 11, I.folhas_caidas, f.s, .55);
  },
  bordao_r(p, f, r) { FORMA.bordao(p, f, r, I.folha_rubra, I.folha_dourada); }, bordao_d(p, f, r) { FORMA.bordao(p, f, r, I.folha_dourada, I.folha_rubra); },
  pinheiro_v(p, f, r) { pinheiro(p, f, r, 10 + r() * 6 | 0, 3.4 + r(), false); }, pinheiro_n(p, f, r) {
    pinheiro(p, f, r, 9 + r() * 7 | 0, 3.2 + r() * 1.2, true); }, pinheirao(p, f, r) { pinheiro(p, f, r, 19 + r() * 9 | 0, 6 + r() * 1.4, true, 2); },
  pinho(p, f, r) {                                                // pinheiro de jardim: tronco torto e almofadas chatas
    p.raiz(f.x, f.y, f.z, I.pinheiro); let a = f.x, b = f.y + 1, c = f.z, g = r() * 6.28; const n = 3 + (r() * 2 | 0); for (let i = 0; i < n; i++) {
      g += 2.1 + r(); const e = p.galho(r, a, b, c, Math.cos(g) * .42, .85, Math.sin(g) * .42, 3, I.pinheiro, .1); a = e[0]; b = e[1]; c = e[2];
      const h = g + 1.2 + r(), w = p.galho(r, a, b, c, Math.cos(h) * .9, .2, Math.sin(h) * .9, 2, I.pinheiro, .05);
      p.copa(w[0], w[1] + .4, w[2], 2.7 - i * .15, 1.15, I.folha_pinho, f.s + i, .2); } p.copa(a, b + .8, c, 2.5, 1.3, I.folha_pinho, f.s + 9, .2);
  },
  alta(p, f, r) {
    const H = 12 + r() * 6 | 0; tronco(p, f, r, 1, H, I.carvalho); for (const [a, c] of DIR4) { p.raiz(f.x + a, f.y, f.z + c, I.carvalho);
      if (r() < .7) p.put(f.x + a, f.y + 1, f.z + c, I.carvalho, true); }
    nuvens(p, f, r, f.x, f.y + H - 1, f.z, { n: 4, vx: .85, vy: .4, l: 3, rx: 3.2, ry: 1.7, sobe: .5, tr: I.carvalho, fo: I.folha, tx: 3.6, th: 2,
      ty: 2.4 }); const g = r() * 6.28, e = p.galho(r, f.x, f.y + H * .55, f.z, Math.cos(g) * .8, .4, Math.sin(g) * .8, 3, I.carvalho);
      p.copa(e[0], e[1] + .5, e[2], 2.3, 1.3, I.folha, f.s + 5); p.franja(f.x, f.y + H, f.z, 6, I.folha, f.s, 5, .14);
  },
  lumezinha(p, f, r) {
    const H = 7 + r() * 4 | 0; p.raiz(f.x, f.y, f.z, I.arvore_lume); const t = p.galho(r, f.x, f.y + 1, f.z, (r() - .5) * .3, 1, (r() - .5) * .3, H,
      I.arvore_lume, .12), q = [I.folha, I.folha_lume]; nuvens(p, f, r, t[0], t[1], t[2], {
      n: 3, vx: .85, vy: .35, l: 2, rx: 2.5, ry: 1.3, sobe: .4, tr: I.arvore_lume, fo: q, tx: 2.7, th: 1.6, ty: 1.4 });
      p.franja(f.x, f.y + H + 1, f.z, 5, I.folha_lume, f.s, 3, .12);
  },
  lumezona(p, f, r) {                                             // árvore-lume gigante, andares de copa acesa
    const H = 25 + r() * 11 | 0, T = I.arvore_lume, fo = luzes(I.folha, I.folha_lume, .15, f.s);
      for (let k = -4; k <= H; k++) p.disco(f.x, f.y + k, f.z, k < 1 ? 2.9 : k < 3 ? 2.4 : 2.1 - 1 * (k / H), T, true);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * .6, l = 4 + r() * 3; for (let k = 1; k <= l; k++) {
      const x = Math.round(f.x + Math.cos(a) * (k + 1)), z = Math.round(f.z + Math.sin(a) * (k + 1)), t = Math.round((1 - k / l) * 4); p.raiz(x, f.y, z, T);
      for (let j = 0; j <= t; j++) p.put(x, f.y + j, z, T, true); } }
    const andar = (y, n, l, rx, ry, s) => nuvens(p, { ...f, s: f.s + s }, r, f.x, f.y + y, f.z, { n, vx: .96, vy: .26, l, rx, ry, sobe: .7, desce: 2, tr: T,
      fo, furo: .22 }); andar(piso(H * .52), 3, 5, 3.4, 1.4, 0); andar(piso(H * .76), 5, 7, 4.3, 1.8, 20); andar(H, 5, 5, 4.6, 2.2, 40);
      p.copa(f.x, f.y + H + 3.4, f.z, 5.4, 2.8, fo, f.s + 60, .22);
    p.franja(f.x, f.y + piso(H * .78), f.z, 13, I.folha_lume, f.s, 6, .07); for (let i = 0; i < 5; i++) {
      const a = r() * 6.28, y = f.y + 3 + (r() * H * .45 | 0);
      for (let j = -1; j < 2; j++) for (let k = 0; k < 2; k++) p.put(Math.round(f.x + Math.cos(a) * (2.4 + k) - Math.sin(a) * j), y,
      Math.round(f.z + Math.sin(a) * (2.4 + k) + Math.cos(a) * j), I.chapeu_lume); }
  },
  cogumelao(p, f, r, id = I.chapeu_lume, H = 8 + r() * 5 | 0, R = 4.6 + r() * 1.4) { const t = I.talo_rubro;
    for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { p.raiz(f.x + a, f.y, f.z + c, t);
    for (let k = 1; k < H + 2; k++) p.put(f.x + a, f.y + k, f.z + c, t, true); } for (const [a, c] of [[-1, 0], [2, 1], [1, -1], [0, 2]]) {
    p.raiz(f.x + a, f.y, f.z + c, t); p.put(f.x + a, f.y + 1, f.z + c, t, true);
    } chapeu(p, f.x + .5, f.y + H, f.z + .5, R, 3, id, f.s, id === I.chapeu_rubro ? I.osso : I.luz_cristal); },
  cogumelao_p(p, f, r, id = I.chapeu_lume) { for (let q = 0; q < 3; q++) {
    const a = r() * 6.28, x = f.x + (q ? Math.round(Math.cos(a) * 4) : 0), z = f.z + (q ? Math.round(Math.sin(a) * 4) : 0),
    H = q ? 1 + (r() * 2 | 0) : 4 + (r() * 3 | 0); if (q && r() < .4) continue; p.raiz(x, f.y, z, I.talo_rubro);
    for (let k = 0; k <= H; k++) p.put(x, f.y + k, z, I.talo_rubro, true); chapeu(p, x, f.y + H, z, q ? 1.5 : 2.5, q ? 1 : 2, id, f.s + q, 0); } },
  fungo_p(p, f, r) { FORMA.cogumelao_p(p, f, r, I.chapeu_rubro); },
  palmeira(p, f, r) {
    const H = 7 + r() * 5 | 0, g = r() * 6.28, v = .1 + r() * .28; p.raiz(f.x, f.y, f.z, I.palmeira); let a = f.x, c = f.z; for (let k = 1; k <= H; k++) {
      p.put(Math.round(a), f.y + k, Math.round(c), I.palmeira, true); a += Math.cos(g) * v * (k / H) * 1.6; c += Math.sin(g) * v * (k / H) * 1.6;
      } a = Math.round(a); c = Math.round(c); const y = f.y + H + 1; p.put(a, y, c, I.folha_palmeira); p.put(a, y + 1, c, I.folha_palmeira);
    const g0 = r() * 6.28; for (let i = 0; i < 7; i++) { const h = g0 + i * .8976, n = 5 - (i % 3 === 2 ? 1 : 0);
      for (let k = 1; k <= n; k++) p.put(a + Math.round(Math.cos(h) * k), y + [1, 1, 0, -1, -2][k - 1], c + Math.round(Math.sin(h) * k), I.folha_palmeira); }
  },
  cacto(p, f, r) { const H = 3 + r() * 5 | 0; for (let k = 1; k <= H; k++) p.put(f.x, f.y + k, f.z, I.cacto, true);
    for (const s of [1, -1]) if (r() < .75 && H > 3) { const q = 2 + r() * (H - 3) | 0, e = r() < .5;
    for (let k = 0; k < 3; k++) p.put(f.x + (e ? s : 0), f.y + q + k, f.z + (e ? 0 : s), I.cacto, true); } },
  torta(p, f, r) { p.raiz(f.x, f.y, f.z, I.carvalho); const t = p.galho(r, f.x, f.y + 1, f.z, (r() - .5) * .9, .8, (r() - .5) * .9, 4, I.carvalho, .5);
    nuvens(p, f, r, t[0], t[1], t[2], { n: 3, vx: .8, vy: .35, l: 2, rx: 2.1, ry: 1, sobe: .4, tr: I.carvalho, fo: I.folha, tx: 1.9, th: 1.1, ty: 1.2 }); },
  salgueiro(p, f, r) { const H = 6 + r() * 2 | 0; tronco(p, f, r, 1, H, I.carvalho);
    nuvens(p, f, r, f.x, f.y + H, f.z, { n: 5, vx: .85, vy: .45, l: 2, rx: 2.8, ry: 1.7, sobe: .5, tr: I.carvalho, fo: I.folha, tx: 3.2, th: 1.8, ty: 2 });
    p.franja(f.x, f.y + H + 1, f.z, 6, I.folha, f.s, 6, .5); },
  mangue_p(p, f, r) { FORMA.mangue(p, f, r, .62); },
  mangue(p, f, r, k = 1) {                                        // raízes em pé na água, copa larga com cipós e lanternas
    const H = Math.round((9 + r() * 4) * k), T = I.carvalho, y0 = Math.max(f.y, SEA) + 3 * k, n = k < 1 ? 4 : 7; for (let i = 0; i < n; i++) {
      const a = i * 6.283 / n + r() * .5, R = (3 + r() * 1.8) * k; for (let q = 0; q <= 8; q++) {
      const u = q / 8, x = Math.round(f.x + Math.cos(a) * R * u), z = Math.round(f.z + Math.sin(a) * R * u), y = Math.round(y0 - (y0 - f.y + 3) * u * u);
      p.put(x, y, z, T, true); p.put(x, y - 1, z, T, true); } }
    const t = p.galho(r, f.x, y0, f.z, (r() - .5) * .5, 1, (r() - .5) * .5, H, T, .3); if (k === 1) p.galho(r, f.x + 1, y0, f.z, 0, 1, 0, H * .7, T, .2);
      nuvens(p, f, r, t[0], t[1], t[2], { n: k < 1 ? 4 : 6, vx: .95, vy: .2, l: 5 * k, rx: 3.6 * k + .4, ry: 1.5, sobe: .5, desce: 2, tr: T, fo: I.folha,
      tx: 4.2 * k + .4, th: 1.8, ty: 1.6 });
    p.franja(f.x, Math.round(t[1]), f.z, Math.round(10 * k), I.folha, f.s, 6, .2); if (r() < .75) for (let i = 0; i < 3; i++) {
      const a = r() * 6.28, d = (3 + r() * 4) * k, x = Math.round(t[0] + Math.cos(a) * d), z = Math.round(t[2] + Math.sin(a) * d);
      for (let q = 4; q > -7; q--) { const b = p.at(x, Math.round(t[1]) + q, z); if (b > 0 && FOFO[b] && p.at(x, Math.round(t[1]) + q - 1, z) === 0) {
      p.put(x, Math.round(t[1]) + q - 1, z, I.lanterna_azul); break; } } }
  },
  umbral(p, f, r) { p.raiz(f.x, f.y, f.z, I.tronco_umbral); const t = p.galho(r, f.x, f.y + 1, f.z, (r() - .5) * .8, .9, (r() - .5) * .8, 5 + r() * 4 | 0,
    I.tronco_umbral, .55), n = 4 + (r() * 2 | 0); for (let i = 0; i < n; i++) {
    const a = i * 6.283 / n + r(), e = p.galho(r, t[0], t[1] - (i & 1) * 2, t[2], Math.cos(a) * .85, .5, Math.sin(a) * .85, 3 + r() * 3 | 0, I.tronco_umbral,
    .5); if (r() < .66) p.copa(e[0], e[1], e[2], 1.9 + r() * .7, 1, I.folha_umbral, f.s + i, .4); } },
  morta(p, f, r) { p.raiz(f.x, f.y, f.z, I.tronco_umbral); const t = p.galho(r, f.x, f.y + 1, f.z, (r() - .5) * .6, 1, (r() - .5) * .6, 4 + r() * 4 | 0,
    I.tronco_umbral, .5); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r();
    p.galho(r, t[0], t[1] - i, t[2], Math.cos(a) * .8, .6, Math.sin(a) * .8, 3, I.tronco_umbral, .5); } },
  astral(p, f, r) { const H = 5 + r() * 3 | 0; p.raiz(f.x, f.y, f.z, I.betula);
    const t = p.galho(r, f.x, f.y + 1, f.z, (r() - .5) * .5, 1, (r() - .5) * .5, H, I.betula);
    nuvens(p, f, r, t[0], t[1], t[2], { n: 4, vx: .85, vy: .45, l: 2, rx: 2.6, ry: 1.6, sobe: .5, tr: I.betula, fo: I.folha_astral, tx: 2.8, th: 1.9,
    ty: 1.9 }); p.franja(f.x, f.y + H + 1, f.z, 5, I.folha_astral, f.s, 3, .2); },
  astralona(p, f, r) { const H = 9 + r() * 5 | 0; tronco(p, f, r, 2, H - 2, I.betula); const t = [f.x + .5, f.y + H - 1, f.z + .5];
    nuvens(p, f, r, t[0], t[1], t[2], { n: 6, vx: .97, vy: .3, l: 5, rx: 3.6, ry: 1.8, sobe: .6, desce: 2, tr: I.betula, fo: I.folha_astral });
    p.copa(t[0], t[1] + 3.5, t[2], 5, 2.6, I.folha_astral, f.s + 9, .22); p.franja(f.x, f.y + H, f.z, 10, I.folha_astral, f.s, 5, .14); },
  pedra(p, f, r) { const b = f.d, id = b === 4 || b === 5 ? faixa : rochosa; p.pedra(f.x, f.y + .4, f.z, 1.4 + r() * 1.7, 1.2 + r() * 1.3, id, f.s);
    if (r() < .5) p.pedra(f.x + 2, f.y, f.z + (r() < .5 ? 1 : -1), 1.3, 1, id, f.s + 1); },
  pedra_b(p, f, r) { p.pedra(f.x, f.y + .4, f.z, 1.4 + r() * 1.7, 1.2 + r() * 1.6, (x, y, z) => h01(x, y, z, 3) < .3 ? I.obsidiana : I.basalto, f.s); },
  pedrao(p, f, r) { const n = 3 + (r() * 2 | 0); for (let i = 0; i < n; i++) p.pedra(f.x + r() * 6 - 3, f.y + r() * 2 - .5, f.z + r() * 6 - 3,
    2.2 + r() * 2.2, 2 + r() * 3, rochosa, f.s + i); },
  arco(p, f, r) {                                                 // arco natural de pedra
    const R = 8 + r() * 4, g = 1.8 + r() * 1.2, e = r() < .5, H = R * (1 + r() * .35),
      id = f.d === 10 ? (x, y, z) => h01(x, y >> 1, z, 4) < .25 ? I.arenito_c : I.marmore : faixa, y0 = f.d === 10 ? SEA - 3 : f.y - 1;
      for (let i = 0; i <= 56; i++) { const a = i / 56 * Math.PI, w = g * (1 + .75 * Math.abs(Math.cos(a)) ** 2), b = Math.cos(a) * R;
      p.pedra(f.x + (e ? b : 0), y0 + Math.sin(a) * H, f.z + (e ? 0 : b), w, w, id, f.s);
      } for (const s of [-1, 1]) for (let k = 1; k < 14; k += 2) p.pedra(f.x + (e ? s * R : 0), y0 - k, f.z + (e ? 0 : s * R), g * 1.8, 2, id, f.s);
  },
  totem(p, f, r) { const H = 13 + r() * 12 | 0, R = 2 + r() * 1.3; for (let k = -3; k <= H; k++) {
    const q = R * (.72 + .3 * Math.sin(k * .7 + f.s) + (k > H - 4 ? .55 : 0) + (k < 2 ? .5 : 0)); p.disco(f.x, f.y + k, f.z, q, faixa, true); } },
  costela(p, f, r) { const e = r() < .5, n = 5; for (let i = 0; i < n; i++) { const R = 4.6 - Math.abs(i - 1.6) * .75, u = (i - 2) * 3.6;
    for (let j = 0; j <= 30; j++) { const a = j / 30 * Math.PI * .86 + .22, b = Math.cos(a) * R, h = f.y - 1 + Math.sin(a) * R * 1.7;
    p.put(Math.round(f.x + (e ? u : b)), Math.round(h), Math.round(f.z + (e ? b : u)), I.osso, true); } } },
  agulha(p, f, r) { const n = 4 + (r() * 3 | 0); for (let i = 0; i < n; i++) {
    const a = i * 6.283 / n + r(), k = i ? .14 + r() * .28 : (r() - .5) * .1, d = i ? 1.5 + r() * 2 : 0, H = (i ? 7 + r() * 9 : 15 + r() * 12) | 0;
    prisma(p, f.x + Math.cos(a) * d, f.y, f.z + Math.sin(a) * d, Math.cos(a) * k, Math.sin(a) * k, H, i ? 1.1 + r() * .7 : 2.1 + r() * .8,
    r() < .4 ? I.cristal_azul : I.gelo_azul, I.gelo, f.s + i); } },
  agulhinha(p, f, r) { prisma(p, f.x, f.y, f.z, (r() - .5) * .4, (r() - .5) * .4, 4 + r() * 5 | 0, 1, I.gelo_azul, I.cristal_azul, f.s);
    p.put(f.x + 2, f.y + 1, f.z, I.ponta_azul); },
  pinaculo(p, f, r) { const C = [I.cristal_rosa, I.cristal_azul, I.cristal_roxo, I.cristal_verde], c = C[r() * 4 | 0], c2 = C[r() * 3 | 0],
    n = 5 + (r() * 3 | 0); for (let i = 0; i < n; i++) { const a = i * 6.283 / n + r() * .8, k = i ? .2 + r() * .35 : (r() - .5) * .12,
    d = i ? 1.6 + r() * 2.4 : 0, H = (i ? 4 + r() * 9 : 12 + r() * 11) | 0;
    prisma(p, f.x + Math.cos(a) * d, f.y, f.z + Math.sin(a) * d, Math.cos(a) * k, Math.sin(a) * k, H, i ? .9 + r() * .8 : 1.9 + r() * .9, r() < .7 ? c : c2,
    0, f.s + i); } p.chao(f.x, f.y, f.z, 7, [I.ponta_rosa, I.ponta_azul, I.ponta_roxa][r() * 3 | 0], f.s, .12); },
  cristalzinho(p, f, r) { const C = [[I.cristal_rosa, I.ponta_rosa], [I.cristal_azul, I.ponta_azul], [I.cristal_roxo, I.ponta_roxa]][r() * 3 | 0];
    prisma(p, f.x, f.y, f.z, (r() - .5) * .5, (r() - .5) * .5, 2 + r() * 4 | 0, .8, C[0], 0, f.s); p.chao(f.x, f.y, f.z, 4, C[1], f.s, .3); },
  presa(p, f, r) { chifre(p, f, r, 13 + r() * 12, 3 + r() * 1.4, 1.1,
    (x, y, z) => { const q = h01(x, y, z, f.s); return q < .035 ? I.veio_rubi : q < .4 ? I.obsidiana : I.basalto; }); },
  espinhao(p, f, r) { const id = (x, y, z) => { const q = h01(x, y >> 1, z, f.s); return q < .05 ? I.cristal_roxo : q < .42 ? I.obsidiana : I.basalto; };
    chifre(p, f, r, 16 + r() * 15, 2.8 + r() * 1.6, 1.5, id); if (r() < .6) chifre(p, { ...f, x: f.x + 3, z: f.z - 2, s: f.s + 3 }, r, 8 + r() * 8, 1.9, 1.5,
    id); p.chao(f.x, f.y, f.z, 7, I.espinhos, f.s, .18); },
  espinhinho(p, f, r) { chifre(p, f, r, 3 + r() * 5, 1.2, 1.2, I.basalto); p.chao(f.x, f.y, f.z, 4, I.espinhos, f.s, .25);
    p.chao(f.x, f.y, f.z, 5, I.broto_umbral, f.s + 1, .10); },
  poste(p, f) {
    const { x, y, z, d } = f; p.raiz(x, y, z, I.cantaria, 4); if (d === BIO.cerejeiras || d === BIO.pantano) { p.put(x, y + 1, z, I.cantaria, true);
      p.put(x, y + 2, z, I.poste_luz, true); p.put(x, y + 3, z, I.laje_pedra, true); } else if (d === BIO.dunas || d === BIO.canion || d === BIO.brasas) {
      p.put(x, y + 1, z, I.arenito_entalhado, true); p.put(x, y + 2, z, I.arenito_entalhado, true); p.put(x, y + 3, z, I.braseiro, true); }
    else { p.put(x, y + 1, z, I.cerca, true); p.put(x, y + 2, z, I.cerca, true); p.put(x, y + 3, z, I.lampiao, true); }
  },
  cerca(p, f, r) { const n = 5 + r() * 3 | 0; for (let i = 0; i < n; i++) { const x = f.x + (f.ax ? i : 0), z = f.z + (f.ax ? 0 : i);
    for (let k = 3; k > -4; k--) { const b = p.at(x, f.y + k, z); if (b > 0 && OPQ[b]) { p.put(x, f.y + k + 1, z, I.cerca); break; } } } },
  queda(p, f) { const L = f.L; for (let i = 0; i < L.length; i += 5) for (let y = L[i + 2]; y <= L[i + 3]; y++) p.put(L[i], y, L[i + 1], L[i + 4], true); },
  // ---- só das outras dimensões ----
  rubrao(p, f, r) { FORMA.cogumelao(p, f, r, I.chapeu_rubro, 12 + r() * 10 | 0, 5 + r() * 3); p.chao(f.x, f.y, f.z, 5, I.ponta_rosa, f.s, .14); },
  tocha_rubra(p, f, r) { p.raiz(f.x, f.y, f.z, I.talo_rubro); const H = 2 + r() * 4 | 0;
    for (let k = 1; k <= H; k++) p.put(f.x, f.y + k, f.z, I.talo_rubro, true); p.put(f.x, f.y + H + 1, f.z, I.cristal_rosa, true);
    for (const [a, c] of DIR4) if (r() < .5) p.put(f.x + a, f.y + H + 1, f.z + c, I.chapeu_rubro); p.put(f.x, f.y + H + 2, f.z, I.chapeu_rubro); },
  costelona(p, f, r) { const e = r() < .5, n = 5; for (let i = 0; i < n; i++) { const R = 11 - Math.abs(i - 1.7) * 1.7, u = (i - 2) * 6;
    for (let j = 0; j <= 60; j++) { const a = j / 60 * Math.PI * .84 + .25, b = Math.cos(a) * R, h = f.y - 2 + Math.sin(a) * R * 1.75,
    w = j > 50 || j < 4 ? .8 : 1.25; p.pedra(f.x + (e ? u : b), h, f.z + (e ? b : u), w, w, I.osso, f.s);
    } } for (let u = -14; u <= 14; u++) p.pedra(f.x + (e ? u : 0), f.y - 2 + 11 * 1.72 - Math.abs(u) * .28, f.z + (e ? 0 : u), 1.3 + (u % 3 === 0 ? .5 : 0),
    1.2, I.osso, f.s); p.chao(f.x, f.y, f.z, 8, I.broto_umbral, f.s, .08); },
  anel(p, f, r) { const R = 7 + r() * 5, e = r() < .5, c = [I.cristal_rosa, I.cristal_azul, I.cristal_roxo][r() * 3 | 0]; for (let i = 0; i < 100; i++) {
    const a = i / 100 * 6.283, b = Math.cos(a) * R, h = f.y + R * .72 + Math.sin(a) * R, s = i % 25 < 2; if (i > 86 && i < 94) continue;
    p.pedra(f.x + (e ? b : 0), h, f.z + (e ? 0 : b), s ? 1.7 : 1.25, s ? 1.7 : 1.25, s ? c : i % 5 < 2 ? I.tijolo_astral : I.marmore, f.s); } },
  ruina_astral(p, f, r) { for (let i = 0; i < 3; i++) { const x = f.x + (i - 1) * 3, H = 2 + r() * 5 | 0; p.raiz(x, f.y, f.z, I.marmore_polido);
    for (let k = 1; k <= H; k++) p.put(x, f.y + k, f.z, I.coluna, true); if (H > 4) p.put(x, f.y + H + 1, f.z, I.marmore_polido, true); } },
};
return Gen;
})();
