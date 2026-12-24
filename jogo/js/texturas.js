// Isekai Sandbox — texturas (Tex) e ícones (Icons). Quem pinta as camadas é texturas-pintor.js; os workers são texturas-trab.js.
// Tex.paint(nome) → { c: cor RGBA com alfa de recorte, m: normal X, normal Y, brilho, emissão }, 128×128, linha 0 = topo.
// Tex.prepara(progresso) → Promise: pinta tudo em workers e guarda, para Tex.paint devolver na hora. Já começa sozinho ao carregar a página.
'use strict';
const TS = 128;
// Enquanto o index não tiver a tag do pintor, ele é carregado aqui mesmo, logo depois deste script e antes do próximo.
if (typeof Pintor === 'undefined' && typeof document !== 'undefined' && document.currentScript && document.readyState === 'loading')
  document.write(`<script src="${document.currentScript.src.replace(/texturas\.js/, 'texturas-pintor.js')}"><\/script>`);

const Tex = (() => {
  const guarda = new Map(), feita = new Set(), ouvintes = []; let fila = null, promessa = null, raiz = 'js/';
  if (typeof document !== 'undefined' && document.currentScript && /texturas\.js/.test(document.currentScript.src)) raiz = document.currentScript.src.replace(/texturas\.js.*$/, '');
  const avisa = () => { const k = feita.size / TEX.length; for (const f of ouvintes) try { f(k); } catch (e) { console.error('progresso das texturas', e); } };
  const chega = (n, d) => { if (feita.has(n)) return; feita.add(n); guarda.set(n, d); avisa(); };
  // devolve a camada pronta (uma vez) ou pinta na hora
  function paint(nome) {
    const d = guarda.get(nome); if (d) { guarda.delete(nome); return d; }
    if (!feita.has(nome) && T[nome] !== undefined) { feita.add(nome); if (fila) { const i = fila.indexOf(nome); if (i >= 0) fila.splice(i, 1);
      } if (ouvintes.length) avisa(); }
    return Pintor.pinta(nome);
  }
  // Os workers comem a fila do fim para o começo; quem chamar Tex.paint em ordem na página encontra com eles no meio.
  function prepara(progresso) {
    if (progresso) ouvintes.push(progresso); if (promessa) return promessa;
    fila = TEX.filter(n => !feita.has(n));
    return promessa = new Promise(pronto => {
      const W = []; let acabou = false, vivo = performance.now(), relogio = 0;
      const fim = () => { if (acabou || feita.size < TEX.length) return false; acabou = true; clearInterval(relogio); for (const w of W) w.w.terminate();
        if (Pintor.solta) Pintor.solta(); pronto(); return true; };
      // plano B: pinta na página em fatias curtas
      const local = () => { if (acabou) return; if (typeof Pintor === 'undefined') { setTimeout(local, 30); return; } const t = performance.now();
        while (performance.now() - t < 14) { const n = fila.pop(); if (n === undefined) break; if (!feita.has(n)) chega(n, Pintor.pinta(n));
        } if (!fim()) setTimeout(local); };
      const desiste = () => { if (acabou) return; for (const w of W) { w.w.terminate(); w.morto = 1; } fila = TEX.filter(n => !feita.has(n));
        clearInterval(relogio); local(); };
      const manda = w => { const l = fila.splice(-4); w.l = l; if (l.length) w.w.postMessage(l); };
      try {
        const n = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
        for (let i = 0; i < n; i++) {
          const w = { w: new Worker(raiz + 'texturas-trab.js'), l: [], morto: 0 }; W.push(w);
          w.w.onmessage = e => { vivo = performance.now(); const d = e.data; chega(d.n, { c: d.c, m: d.m }); w.l.splice(w.l.indexOf(d.n), 1);
            if (!fim() && !w.l.length && !w.morto) manda(w); };
          w.w.onerror = e => { if (e.preventDefault) e.preventDefault(); if (w.morto) return; w.morto = 1; w.w.terminate();
            fila.push(...w.l.filter(q => !feita.has(q))); w.l = []; if (W.every(q => q.morto)) desiste(); };
          manda(w);
        }
        relogio = setInterval(() => { if (!fim() && performance.now() - vivo > 3500) desiste(); }, 250);
      } catch (e) { desiste(); }
    });
  }
  if (typeof window !== 'undefined' && typeof Worker !== 'undefined') prepara();
  return { paint, prepara, get vn() { return Pintor.vn; }, get fb() { return Pintor.fb; }, get feitas() { return feita.size; } };
})();

// ============================ ícones ============================
// Icons.get(id) → dataURL de 96×96 com fundo transparente. Blocos: miniatura isométrica com a textura do jogo. Itens: desenho em canvas, um por item.
const Icons = (() => {
  const TAM = 96, ES = 2, INK = '#1d1734', cache = new Map(), telas = new Map(), L = [];
  // três folhas: F = halos atrás, A = desenho (ganha contorno), C = faíscas na frente. Coordenadas de 0 a 100.
  const tela = n => { const k = document.createElement('canvas'); k.width = k.height = n; return k.getContext('2d', { willReadFrequently: true }); };
  const folhas = []; const folhaNova = i => { const n = TAM * ES, x = folhas[i] || (folhas[i] = tela(n)); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, n, n); x.scale(n / 100, n / 100); x.lineJoin = x.lineCap = 'round';
    x.setLineDash([]); return x; };
  let g = null, gF = null, gC = null;
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`,
    mis = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const esc = (c, k) => [c[0] * (1 - .7 * k), c[1] * (1 - .7 * k), c[2] * (1 - .48 * k) + 22 * k], cla = (c, k) => mis(c, [255, 253, 238], k);
  const cam = d => d instanceof Path2D ? d : new Path2D(d);
  const circ = (x, y, r, q = r) => `M${x - r} ${y}a${r} ${q} 0 1 0 ${2 * r} 0a${r} ${q} 0 1 0 ${-2 * r} 0Z`;
  // peça: contorno, cor (com degradê), fio de luz em cima à esquerda e sombra embaixo à direita
  const p = (d, c, o = {}) => {
    const q = cam(d), cc = o.cg || g; cc.save(); if (o.t !== 0) { cc.lineWidth = o.t || 2.8; cc.strokeStyle = o.ink || INK; cc.stroke(q); } cc.clip(q);
      let f = css(c);
    if (o.v) { const [x0, y0, x1, y1] = o.g || [30, 10, 60, 90], z = cc.createLinearGradient(x0, y0, x1, y1);
      o.v.forEach((k, i) => z.addColorStop(i / (o.v.length - 1), css(k))); f = z;
      } else if (o.deg !== 0) { const z = cc.createLinearGradient(...(o.g || [34, 8, 62, 92])); z.addColorStop(0, css(cla(c, .16)));
      z.addColorStop(.55, css(c)); z.addColorStop(1, css(esc(c, .22))); f = z; }
    cc.fillStyle = f; cc.fill(q); const fora = (dx, dy, cor) => { const w = new Path2D(); w.rect(-300, -300, 700, 700);
      w.addPath(q, new DOMMatrix([1, 0, 0, 1, dx, dy])); cc.fillStyle = cor; cc.fill(w, 'evenodd'); };
    const ls = o.ls ?? 2.8, ll = o.ll ?? 1.5; if (ls) fora(-ls * .8, -ls, css(esc(c, o.s ?? .62), .62)); if (ll) fora(ll * .8, ll, css(cla(c, .72), .85));
      if (o.f) o.f(cc); cc.restore();
  };
  const fio = (d, w, c, a = 1, cc = g) => { cc.save(); cc.lineWidth = w; cc.strokeStyle = css(c, a); cc.stroke(cam(d)); cc.restore(); };
  const man = (d, c, a = 1, cc = g) => { cc.fillStyle = css(c, a); cc.fill(cam(d)); };
  // vara com contorno e luz
  const vara = (x0, y0, x1, y1, w, c, o = {}) => { const d = `M${x0} ${y0}L${x1} ${y1}`; fio(d, w + 2.8, [29, 23, 52]); fio(d, w, esc(c, .3));
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, s = nx * .6 + ny > 0 ? -1 : 1, e = w * .18 * s; g.save();
    g.lineCap = o.cap || 'round'; fio(`M${x0 + nx * e} ${y0 + ny * e}L${x1 + nx * e} ${y1 + ny * e}`, w * .6, c);
    fio(`M${x0 + nx * e * 1.6} ${y0 + ny * e * 1.6}L${x1 + nx * e * 1.6} ${y1 + ny * e * 1.6}`, w * .2, cla(c, .6)); g.restore(); };
  const halo = (x, y, r, c, a = .75) => { const z = gF.createRadialGradient(x, y, 0, x, y, r); z.addColorStop(0, css(c, a));
    z.addColorStop(.45, css(c, a * .42)); z.addColorStop(1, css(c, 0)); gF.fillStyle = z; gF.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const luz = (x, y, r, c, a = 1, cc = g) => { const z = cc.createRadialGradient(x, y, 0, x, y, r); z.addColorStop(0, css([255, 255, 255], a));
    z.addColorStop(.4, css(c, a * .7)); z.addColorStop(1, css(c, 0)); cc.fillStyle = z; cc.beginPath(); cc.arc(x, y, r, 0, 7); cc.fill(); };
  const estrela = (x, y, r, c = [255, 255, 255], a = 1, cc = gC) => { const k = r * .16;
    man(`M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`, c,
    a, cc); };
  const ponta = (x, y, r, n, f, a0 = -Math.PI / 2) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, q = i & 1 ? r * f : r;
    d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2); } return d + 'Z'; };
  const dentes = (x, y, r, n, h = .18, a0 = 0) => { let d = ''; const s = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) for (const [k, q] of [[-.3, 1 - h], [-.2, 1], [.2, 1], [.3, 1 - h]]) { const a = a0 + (i + k) * s;
    d += (d ? 'L' : 'M') + (x + Math.cos(a) * r * q).toFixed(2) + ' ' + (y + Math.sin(a) * r * q).toFixed(2); } return d + 'Z'; };
  // pedra lapidada: contorno + facetas por triângulos a partir da mesa
  const gema = (pts, c, o = {}) => { const n = pts.length, mx = pts.reduce((a, q) => a + q[0], 0) / n, my = pts.reduce((a, q) => a + q[1], 0) / n,
    k = o.k ?? .5, D = q => q.map((e, i) => (i ? 'L' : 'M') + e[0].toFixed(2) + ' ' + e[1].toFixed(2)).join('') + 'Z',
    M = pts.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k - (o.dy || 0)]);
    fio(D(pts), o.t ?? 2.8, [29, 23, 52]); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], q = M[(i + 1) % n], r = M[i],
      X = (a[0] + b[0]) / 2 - mx, Y = (a[1] + b[1]) / 2 - my, l = Math.hypot(X, Y) || 1, t = -(X * .5 + Y * .86) / l;
      const cor = t > 0 ? cla(c, .1 + t * .55) : esc(c, -t * .75); man(D([a, b, q, r]), cor); fio(D([a, b, q, r]), .5, cor); }
    man(D(M), cla(c, .34)); g.save(); g.clip(cam(D(M))); man(`M${mx - 30} ${my + 4}L${mx + 30} ${my - 26}L${mx + 30} ${my + 40}L${mx - 30} ${my + 40}Z`, c,
      .75); g.restore(); fio(D(M), .7, cla(c, .85), .9); if (o.br !== 0) estrela(mx - (o.bx ?? 7), my - (o.by ?? 9), o.br || 5); };
  const orbe = (x, y, r, c, o = {}) => { if (o.h !== 0) halo(x, y, r * 2.1, c, .7);
    p(circ(x, y, r), c, { v: [cla(c, .75), c, esc(c, .5)], g: [x - r * .5, y - r, x + r * .5, y + r], ls: r * .16, ll: 0, t: o.t });
    luz(x - r * .05, y + r * .2, r * .8, cla(c, .4), .55); man(circ(x - r * .36, y - r * .42, r * .24, r * .17), [255, 255, 255], .95);
    man(circ(x + r * .4, y + r * .46, r * .12), [255, 255, 255], .6); };
  const cruz = (fn, e = .94, dx = -1, dy = 1) => { g.save(); gF.save(); gC.save();
    for (const c of [g, gF, gC]) { c.translate(50 + dx, 50 + dy); c.rotate(Math.PI / 4); c.scale(e, e); } fn(); g.restore(); gF.restore(); gC.restore(); };
    // desenha em pé (y de −62 a 62) e deita na diagonal
  const move = (x, y, r, e, fn) => { for (const c of [g, gF, gC]) { c.save(); c.translate(x, y); c.rotate(r); c.scale(e, Math.abs(e)); } fn();
    for (const c of [g, gF, gC]) c.restore(); };
  const ACO = [214, 222, 238], FERRO = [150, 158, 182], OURO = [255, 204, 84], LATAO = [226, 172, 86], MAD = [176, 116, 78], COURO = [170, 106, 72],
    CREME = [250, 236, 206], VERM = [222, 56, 70], AZUL = [66, 116, 226], ROXO = [140, 90, 226];

  // ============================ materiais e ferramentas ============================
  const D = {};                                // chave do item → desenho
  const HEX = [[34, 14], [66, 14], [84, 40], [62, 84], [38, 84], [16, 40]];
  D.graveto = () => { vara(20, 82, 74, 26, 7.5, MAD); vara(50, 51, 56, 28, 5, MAD); vara(38, 64, 62, 66, 4.6, MAD); vara(74, 26, 82, 14, 4.4, MAD);
    p('M56 28Q46 14 58 8Q68 18 56 28Z', [120, 200, 96]); p('M62 66Q78 58 82 70Q72 78 62 66Z', [120, 200, 96]); };
  const lasca = (d, c, F, o) => { p(d, c, o); for (const [q, t] of F) man(q, t > 0 ? cla(c, t) : esc(c, -t), .9); };
  D.carvao = () => { const c = [66, 66, 92]; lasca('M14 60L26 32L50 20L76 30L88 58L70 82L34 84Z', c,
    [['M26 32L50 20L46 44L30 52Z', .3], ['M50 20L76 30L62 48L46 44Z', .12], ['M76 30L88 58L66 62L62 48Z', -.4], ['M46 44L62 48L66 62L52 70L30 52Z', -.15],
    ['M30 52L52 70L34 84L14 60Z', -.5]]); fio('M30 50L26 34L48 23', 1.6, [190, 200, 240]); estrela(40, 36, 7); };
  // minério bruto: pedaços de rocha com o metal aflorando, cada um com a sua cara
  const rochaB = () => { lasca('M10 66L22 44L46 38L74 42L92 64L80 84L28 86Z', [122, 128, 156],
    [['M22 44L46 38L40 56L16 64Z', .22], ['M74 42L92 64L70 68L62 54Z', -.3], ['M40 56L62 54L70 68L56 85L30 85Z', -.12]]); };
  const pepitas = (c, L) => { for (const [x, y, r, s] of L) { p(`M${x - r} ${y}Q${x - r} ${y - r * .95} ${x - r * .1} ${y - r * .9}Q${x + r * .4} ${y - r * 1.2} ${x + r * .9} ${y - r * .4}Q${x + r * 1.2} ${y + r * .5} ${x + r * .4} ${y + r * .8}Q${x - r * .6} ${y + r * 1.05} ${x - r} ${y}Z`, c, { v: [cla(c, .5), c, esc(c, .4)], g: [x - r, y - r, x + r, y + r] }); man(circ(x - r * .3, y - r * .4, r * .3, r * .17), [255, 255, 255], .85); } };
  D.cobre_bruto = () => { rochaB(); pepitas([232, 126, 82], [[34, 46, 17], [66, 54, 14], [50, 72, 11]]);
    man('M58 40Q66 36 72 42Q66 48 60 46Z', [104, 200, 170]); };
  D.ferro_bruto = () => { const c = [206, 164, 154]; lasca('M16 62L24 36L44 22L70 26L86 50L78 78L40 86Z', c,
    [['M24 36L44 22L48 42L30 54Z', .4], ['M44 22L70 26L66 46L48 42Z', .15], ['M70 26L86 50L70 62L66 46Z', -.25], ['M48 42L66 46L70 62L52 72L30 54Z', -.08],
    ['M30 54L52 72L40 86L16 62Z', -.4]]); for (const [x, y, r] of [[38, 60, 5], [60, 34, 4], [72, 70, 5], [54, 56, 3]]) man(circ(x, y, r, r * .7),
    [196, 92, 66], .85); estrela(38, 34, 6); };
  D.prata_bruta = () => { rochaB(); const c = [216, 228, 248]; for (const [x, y, a, b] of [[30, 62, 22, 22], [46, 58, 48, 10], [64, 60, 76, 24],
    [54, 70, 64, 40]]) { vara(x, y, a, b, 8, c); } estrela(48, 16, 8); estrela(74, 32, 5); };
  D.ouro_bruto = () => { halo(50, 52, 46, [255, 210, 90], .5); pepitas([255, 200, 70], [[36, 38, 20], [68, 46, 18], [30, 68, 16], [60, 74, 19]]);
    estrela(34, 26, 10); estrela(74, 40, 6); };
  D.mitril_bruto = () => { halo(50, 40, 46, [110, 220, 255], .6); rochaB(); const c = [112, 216, 244];
    gema([[34, 62], [24, 40], [32, 22], [42, 34], [46, 60]], c, { br: 0 }); gema([[46, 66], [44, 30], [54, 8], [66, 28], [64, 64]], c, { br: 7 });
    gema([[66, 66], [68, 46], [80, 32], [86, 50], [78, 68]], c, { br: 0 }); };
  // lingote com a marca do metal gravada
  const lingote = (c, marca, pilha) => { const um = () => { p('M10 74L22 46L64 46L76 74Z', c, { v: [cla(c, .18), c, esc(c, .16)], g: [20, 46, 60, 76] });
    p('M22 46L38 30L80 30L64 46Z', cla(c, .4), { ls: 0 }); p('M64 46L80 30L92 56L76 74Z', esc(c, .36), { ll: 1 }); g.save();
    g.transform(1, 0, -.18, 1, 53, 60); marca(); g.restore(); }; if (pilha) { g.save(); g.translate(8, 14); g.scale(.84, .84); um(); g.restore(); g.save();
    g.translate(4, -8); g.scale(.84, .84); um(); g.restore(); } else um(); estrela(pilha ? 34 : 40, pilha ? 20 : 34, 8); };
  const grav = (d, c) => { fio(d, 3, esc(c, .5)); g.save(); g.translate(.8, 1); fio(d, 1, cla(c, .6)); g.restore(); };
  D.lingote_cobre = () => lingote([240, 140, 94], () => grav('M-14 -7L-3 -7L-3 8L-14 8Z', [240, 140, 94]));
  D.lingote_ferro = () => lingote([190, 200, 222], () => grav('M-20 8L-8 -8L4 8M-14 1L-2 1', [190, 200, 222]));
  D.lingote_prata = () => lingote([232, 240, 254], () => grav('M-4 -9A9 9 0 1 0 -4 9A7 7 0 1 1 -4 -9', [200, 214, 240]));
  D.lingote_ouro = () => { halo(50, 50, 48, OURO, .45); lingote([255, 206, 74],
    () => grav(circ(-10, 0, 6) + 'M-10 -12L-10 -9M-10 9L-10 12M-22 0L-19 0M-1 0L2 0', [255, 206, 74]), 1); };
  D.lingote_mitril = () => { halo(50, 50, 48, [120, 230, 255], .6); const c = [140, 230, 250]; lingote(c, () => grav('M-10 -10L0 0L-10 10L-20 0Z', c), 1);
    estrela(78, 26, 6, [220, 250, 255]); };
  D.latao_item = () => { const c = [232, 180, 88]; lingote(c, () => { fio(dentes(-10, 0, 11, 8, .26), 2.4, esc(c, .5)); fio(circ(-10, 0, 3), 1.8, esc(c, .5));
    }); };
  D.eter = () => { const c = [184, 120, 255]; halo(50, 50, 50, c, .85); fio('M12 60A40 13 -18 0 0 90 42', 2.4, [240, 210, 255], .8, gF);
    gema([[50, 6], [70, 30], [64, 74], [50, 94], [36, 74], [30, 30]], c, { k: .42, br: 8, by: 14 });
    gema([[16, 26], [23, 32], [20, 46], [12, 38]], c, { br: 0 }); gema([[82, 58], [90, 66], [85, 80], [77, 72]], c, { br: 0 });
    fio('M12 60A40 13 -18 0 0 90 42', 2.2, [255, 236, 255], .95, gC); };
  D.rubi = () => { const c = [246, 56, 66]; halo(50, 50, 50, [255, 90, 60], .7); gema(HEX.map(([x, y]) => [x, y + 2]), c, { k: .56, br: 9, bx: 12, by: 14 });
    man('M50 66Q38 56 46 44Q48 50 52 46Q52 38 50 32Q64 42 60 56Q58 64 50 66Z', [255, 200, 90], .85); estrela(74, 26, 6); };
  D.couro = () => { p('M22 18Q36 28 50 18Q64 28 80 18L88 38Q76 50 84 66L78 86Q62 76 50 84Q36 76 20 86L14 66Q26 50 12 38Z', [184, 118, 78]);
    fio('M28 30Q38 36 50 28Q62 36 72 30L76 42Q68 50 74 64L70 74Q60 68 50 74Q38 68 28 74L24 64Q34 50 24 42Z', 1.6, [255, 220, 170], .8); g.setLineDash([]);
    man('M38 44Q50 38 60 46Q56 58 44 58Z', [140, 80, 60], .35); };
  D.pele_boreal = () => { let d = ''; const n = 22; for (let i = 0; i < n * 2;
    i++) { const a = i / n * Math.PI, q = (i & 1 ? 33 : 43) * (1 + .12 * Math.cos(a * 4));
    d += (i ? 'L' : 'M') + (50 + Math.cos(a) * q * .98).toFixed(1) + ' ' + (50 + Math.sin(a) * q).toFixed(1); } p(d + 'Z', [226, 238, 252], { s: .4 });
    for (const [x, y] of [[36, 36], [54, 32], [66, 46], [44, 50], [30, 54], [58, 60], [42, 68], [68, 66]]) fio(`M${x} ${y}q3 6 0 11M${x + 5} ${y + 1}q3 5 1 9`,
    1.8, [150, 182, 230]); };
  D.la_nuvem = () => { p('M18 66Q6 54 20 44Q18 26 38 28Q46 12 62 22Q82 20 82 40Q96 50 84 64Q84 82 64 78Q52 90 40 80Q20 84 18 66Z', [246, 248, 255], { s: .5 });
    for (const d of ['M34 48Q36 36 48 40Q56 46 48 52Q42 54 42 48', 'M60 60Q58 48 70 48Q78 54 72 62', 'M34 66Q42 74 52 68']) fio(d, 2.6, [164, 182, 232]);
    estrela(70, 32, 6); };
  D.seda = () => { p('M26 22L74 22L74 32L26 32Z', MAD); p('M32 32L68 32Q74 50 68 68L32 68Q26 50 32 32Z', [240, 240, 254], { s: .5 });
    for (let y = 37; y < 67; y += 5) fio(`M31 ${y}Q50 ${y + 5} 69 ${y}`, 1.3, [160, 168, 214]); p('M26 68L74 68L74 78L26 78Z', MAD);
    fio('M66 58Q88 64 82 84', 3.6, [29, 23, 52]); fio('M66 58Q88 64 82 84', 1.8, [255, 255, 255]);
    man('M38 34Q34 50 38 66L44 66Q40 50 44 34Z', [255, 255, 255], .8); };
  D.geleia = () => { const c = [92, 210, 250]; halo(50, 56, 46, c, .45);
    p('M14 70Q12 34 46 24Q58 18 62 28Q88 38 86 70Q82 84 50 84Q18 84 14 70Z', c, { v: [cla(c, .55), c, [50, 120, 226]], s: .5 });
    man('M26 52Q30 36 46 32Q36 42 34 56Q28 60 26 52Z', [255, 255, 255], .85); man(circ(64, 62, 7, 6), [210, 250, 255], .75);
    man(circ(50, 70, 4), [210, 250, 255], .75); man(circ(70, 46, 3), [230, 255, 255], .85); };
  D.presa = () => { p('M28 16Q72 20 78 58Q80 80 62 92Q66 62 44 48Q24 38 28 16Z', [250, 240, 216], { s: .5 });
    p('M22 14Q36 6 50 16Q48 30 34 34Q22 28 22 14Z', [196, 92, 86]); fio('M38 38Q62 48 68 76', 2, [206, 178, 150], .8); };
  D.osso_item = () => cruz(() => { p('M-7 -30Q-20 -32 -19 -44Q-14 -54 -3 -48Q6 -58 15 -49Q20 -38 7 -30L7 30Q20 32 19 44Q14 54 3 48Q-6 58 -15 49Q-20 38 -7 30Z',
    [248, 238, 216], { s: .5, g: [-20, -20, 20, 20] }); fio('M-2 -22L-2 22', 2, [210, 188, 166], .8); });
  D.essencia_sombra = () => { const c = [112, 62, 196]; halo(50, 54, 50, c, .7);
    p('M50 6Q56 22 70 26Q88 40 82 62Q76 90 50 92Q22 90 18 62Q14 44 30 30Q30 42 38 42Q50 30 50 6Z', c, { v: [[196, 130, 255], c, [44, 24, 92]] });
    man('M50 34Q64 48 64 62Q62 80 50 82Q36 80 36 64Q38 52 46 50Q50 44 50 34Z', [38, 20, 76], .85); man('M38 62Q43 58 47 64Q42 68 38 62Z', [255, 214, 255]);
    man('M62 62Q57 58 53 64Q58 68 62 62Z', [255, 214, 255]); };
  D.escama_dragao = () => { const c = [230, 58, 64]; halo(50, 50, 48, [255, 110, 70], .55);
    p('M50 6Q80 14 86 42Q84 72 50 94Q16 72 14 42Q20 14 50 6Z', c, { v: [cla(c, .3), c, [126, 18, 60]] });
    man('M50 6L50 94Q16 72 14 42Q20 14 50 6Z', [255, 150, 110], .28); for (const [k, a] of [[.72, .9],
    [.44, .8]]) fio(`M${50 - 34 * k} ${40}Q${50 - 30 * k} ${50 + 20 * k} 50 ${50 + 44 * k}Q${50 + 30 * k} ${50 + 20 * k} ${50 + 34 * k} 40`, 2.4,
    [110, 14, 50], a); fio('M50 10L50 88', 1.8, [255, 200, 150], .9); fio('M24 26Q34 14 48 12', 2.6, [255, 226, 190]); estrela(32, 32, 7); };
  D.engrenagem_item = () => { p(dentes(50, 50, 42, 10, .2, .1) + circ(50, 50, 13), LATAO, { t: 2.8 }); fio(circ(50, 50, 25), 2.4, [150, 96, 50]);
    g.globalCompositeOperation = 'destination-out'; man(circ(50, 50, 12), [0, 0, 0]); g.globalCompositeOperation = 'source-over';
    fio(circ(50, 50, 12), 2.8, [29, 23, 52]); for (let i = 0; i < 6; i++) man(circ(50 + 25 * Math.cos(i * 1.047), 50 + 25 * Math.sin(i * 1.047), 2.8),
    [255, 236, 170]); estrela(30, 28, 8); };
  D.nucleo_vapor = () => { const c = [104, 226, 240]; halo(50, 50, 50, c, .8); p('M30 26L70 26L70 74L30 74Z', c, { v: [[230, 255, 255], c, [30, 120, 190]] });
    luz(50, 50, 20, c, 1); man('M36 28L42 28L42 72L36 72Z', [255, 255, 255], .7); p('M24 14L76 14L78 30L22 30Z', LATAO); p('M22 70L78 70L76 86L24 86Z', LATAO);
    vara(28, 28, 28, 72, 4, LATAO); vara(72, 28, 72, 72, 4, LATAO); for (const x of [32, 50, 68]) for (const y of [22, 78]) man(circ(x, y, 2.4),
    [255, 240, 190]); };
  D.pena_grifo = () => cruz(() => { p('M0 -58Q24 -34 20 0Q18 26 2 36Q-18 24 -20 0Q-22 -36 0 -58Z', [252, 226, 160],
    { g: [-20, -50, 20, 40], v: [[255, 252, 236], [252, 222, 150], [206, 140, 80]] });
    for (const [y, s] of [[-24, 1], [-4, -1], [14, 1]]) { man(`M0 ${y}L${22 * s} ${y - 14}L${22 * s} ${y - 6}Z`, [29, 23, 52]);
    } fio('M0 -50L0 56', 5, [29, 23, 52]); fio('M0 -50L0 56', 2.6, [255, 250, 230]); });
  D.po_estelar = () => { const c = [150, 130, 240]; halo(50, 30, 40, [220, 200, 255], .8); p('M30 40Q12 58 18 78Q24 92 50 92Q76 92 82 78Q88 58 70 40Z', c);
    p('M28 38Q50 46 72 38L76 30Q50 38 24 30Z', [255, 214, 110]); man('M30 30Q38 12 50 22Q62 10 70 30Q50 38 30 30Z', [250, 244, 255]);
    fio('M30 30Q38 12 50 22Q62 10 70 30', 2.4, [29, 23, 52]); man(ponta(50, 66, 12, 5, .45), [255, 236, 160]);
    for (const [x, y, r] of [[34, 14, 6], [62, 8, 8], [78, 20, 5], [48, 20, 5]]) estrela(x, y, r, [255, 250, 220]); };
  D.chip_eco = () => { const c = [252, 100, 226]; halo(50, 50, 50, c, .75);
    p('M22 12L70 8L88 30L80 86L38 92L12 70Z', [56, 34, 96], { v: [[104, 60, 160], [48, 30, 90]] }); g.save();
    g.clip(cam('M28 20L66 16L80 32L74 78L40 84L20 66Z')); g.fillStyle = '#ff7ad8'; g.fillRect(0, 0, 100, 100); g.fillStyle = '#ffd9a0'; g.beginPath();
    g.arc(52, 46, 15, 0, 7); g.fill(); g.fillStyle = '#3a1c66'; for (const [x, y, w] of [[20, 58, 9], [30, 48, 8], [40, 60, 7], [48, 52, 9], [58, 62, 8],
    [67, 46, 9]]) g.fillRect(x, y, w, 60); g.fillStyle = 'rgba(120,250,255,.9)';
    for (const [x, y] of [[33, 54], [33, 60], [51, 58], [70, 52], [70, 60], [23, 64]]) g.fillRect(x, y, 2.6, 2.6); g.fillStyle = 'rgba(255,255,255,.3)';
    for (let y = 16; y < 88; y += 5) g.fillRect(0, y, 100, 1.4); g.restore(); fio('M28 20L66 16L80 32L74 78L40 84L20 66Z', 1.6, [130, 250, 255]);
    man('M84 50L96 46L92 58Z', c); man('M8 34L18 26L16 40Z', [120, 250, 255]); };
  D.trigo_item = () => { for (const [x, a] of [[26, -.42], [50, 0], [74, .42]]) { g.save(); g.translate(50, 78); g.rotate(a);
    fio('M0 10L0 -40', 5.6, [29, 23, 52]); fio('M0 10L0 -40', 3, [222, 178, 80]);
    for (let i = 4; i >= 0; i--) for (const s of [-1, 1]) p(`M0 ${-34 - i * 7}Q${s * 12} ${-38 - i * 7} ${s * 8} ${-50 - i * 7}Q${s * 1} ${-46 - i * 7} 0 ${-34 - i * 7}Z`, [255, 206, 84], { t: 2.2, ls: 1.4 }); g.restore(); } p('M36 66L64 66L66 76L34 76Z', VERM); };
  D.pergaminho = () => { p('M24 22L76 22L76 78L24 78Z', CREME); for (const y of [36, 46, 56, 64]) fio(`M32 ${y}L${y === 64 ? 54 : 68} ${y}`, 2.4,
    [196, 164, 130]); p('M16 14Q16 10 22 10L82 10Q88 10 88 18Q88 26 82 26L22 26Q16 26 16 14Z', [240, 216, 170]);
    p('M12 80Q12 72 18 72L78 72Q84 72 84 80Q84 90 78 90L18 90Q12 90 12 80Z', [240, 216, 170]); man(circ(82, 18, 3.6, 6), [190, 146, 100]);
    man(circ(78, 81, 3.6, 7), [190, 146, 100]); };
  // ---- ferramentas: cabo e cabeça mudam com o material ----
  const MATS = { madeira: [[214, 158, 106], MAD], pedra: [[160, 166, 190], [150, 104, 78]], ferro: [ACO, [140, 82, 66]],
    mitril: [[130, 226, 250], [70, 84, 150]], eter: [[190, 124, 255], [60, 44, 110]] };
  const cabo = (c, k) => { vara(0, -34, 0, 56, 8, c); if (k !== 'madeira') {
    for (const y of [26, 34, 42]) fio(`M-4 ${y + 3}L4 ${y - 2}`, 2.4, k === 'pedra' ? [220, 200, 160] : k === 'ferro' ? VERM : OURO);
    } if (k === 'mitril' || k === 'eter') p('M-6 52L6 52L4 62L-4 62Z', OURO); };
  for (const k in MATS) {
    const [c, h] = MATS[k];
    D['picareta_' + k] = () => cruz(() => { if (k === 'eter' || k === 'mitril') halo(0, -34, 50, c, .7); cabo(h, k);
      const F = { madeira: 'M-42 -14Q-26 -46 0 -48Q26 -46 42 -14Q24 -30 0 -30Q-24 -30 -42 -14Z',
      pedra: 'M-44 -12L-34 -34L-14 -48L14 -50L34 -36L44 -12L28 -24L10 -30L-10 -29L-28 -24Z',
      ferro: 'M-50 -8Q-34 -44 0 -50Q34 -44 50 -8Q28 -32 0 -32Q-28 -32 -50 -8Z',
      mitril: 'M-52 -4L-40 -34L-16 -48L0 -58L16 -48L40 -34L52 -4L30 -28L12 -32L0 -26L-12 -32L-30 -28Z' };
      if (k === 'eter') { gema([[-8, -34], [-30, -30], [-54, -2], [-36, -40], [-8, -52]], c, { br: 0, k: .4 });
        gema([[8, -34], [30, -30], [54, -2], [36, -40], [8, -52]], c, { br: 0, k: .4 }); p('M-9 -56L9 -56L9 -28L-9 -28Z', OURO);
        man(circ(0, -42, 4.6), [255, 255, 255]); } else { p(F[k], c, { g: [-40, -50, 40, -10] });
        if (k !== 'madeira') p('M-8 -52L8 -52L8 -26L-8 -26Z', k === 'mitril' ? OURO : esc(c, .35));
        else fio('M-6 -44L6 -34M6 -44L-6 -34', 3.4, [250, 226, 170]); } if (k === 'mitril') gema([[0, -48], [6, -40], [0, -32], [-6, -40]], AZUL, { br: 0 });
        estrela(-26, -36, k === 'madeira' ? 0 : 7); }, .86, -5, 5);
    D['machado_' + k] = () => cruz(() => { if (k === 'eter' || k === 'mitril') halo(-14, -30, 48, c, .7); cabo(h, k);
      const F = { madeira: 'M4 -48L-12 -46Q-34 -44 -36 -26Q-34 -12 -28 -6Q-18 -18 4 -20Z', pedra: 'M6 -50L-12 -48L-34 -50L-42 -30L-32 -4L-16 -18L6 -20Z',
      ferro: 'M6 -50L-12 -48Q-32 -56 -44 -46Q-52 -24 -36 0Q-20 -16 6 -20Z', mitril: 'M8 -52L-10 -48L-30 -62Q-54 -40 -46 -8L-34 4Q-22 -16 8 -20Z' };
      if (k === 'eter') { gema([[-6, -46], [-34, -62], [-52, -34], [-38, 2], [-6, -24]], c, { k: .46, br: 7 });
        gema([[6, -46], [26, -52], [22, -34], [26, -18], [6, -24]], c, { br: 0 }); p('M-7 -52L7 -52L7 -18L-7 -18Z', OURO);
        } else { p(F[k], c, { g: [-46, -50, 0, 0] }); if (k === 'ferro' || k === 'mitril') {
        fio(k === 'ferro' ? 'M-42 -44Q-48 -24 -35 -4' : 'M-31 -58Q-50 -38 -43 -8', 3, [255, 255, 255], .95); p('M4 -44L22 -36L4 -26Z', c);
        } if (k === 'madeira' || k === 'pedra') fio('M-7 -44L7 -36M-7 -36L7 -28', 3.6, [250, 226, 170]);
        if (k === 'mitril') { p('M-8 -50L6 -50L6 -20L-8 -20Z', OURO); gema([[-1, -44], [5, -35], [-1, -26], [-7, -35]], AZUL, { br: 0 }); } } estrela(-28, -40,
        k === 'madeira' ? 0 : 7); }, .86, -2, 8);
  }

  // ============================ armas ============================
  // lâmina reta de dois gumes: metade clara, metade escura, sulco no meio
  const lamina = (w, y0, y1, c, o = {}) => { const k = o.k || y1 + 14, d = o.d || `M${-w} ${y0}L${-w * (o.a ?? .92)} ${k}L0 ${y1}L${w * (o.a ?? .92)} ${k}L${w} ${y0}Z`; p(d, c, { ls: 0, ll: 0, deg: 0 }); g.save(); g.clip(cam(d)); man(`M-60 -80L0 -80L0 80L-60 80Z`, cla(c, .55)); man(`M0 -80L60 -80L60 80L0 80Z`, esc(c, .26)); if (o.sulco !== 0) { man(`M${-w * .26} ${y0}L${-w * .2} ${k}L0 ${k - 5}L${w * .2} ${k}L${w * .26} ${y0}Z`, o.cs || esc(c, .42)); } fio(d, 2.2, [255, 255, 255], .95); g.restore(); };
  const punho = (y0, y1, w, c, c2) => { p(`M${-w} ${y0}L${w} ${y0}L${w * .86} ${y1}L${-w * .86} ${y1}Z`, c, { ls: 1.6 });
    for (let y = y0 + 4; y < y1 - 1; y += 6) fio(`M${-w * .8} ${y + 2.4}L${w * .8} ${y - 1.4}`, 2, c2); };
  const tsuba = (c, r = 11) => p(`M${-r} 20a${r} 4.4 0 1 0 ${2 * r} 0a${r} 4.4 0 1 0 ${-2 * r} 0Z`, c, { ls: 1.6 });
  D.espada_madeira = () => cruz(() => { const c = [222, 168, 114]; p('M-7 18L-6.5 -44Q-5 -56 0 -58Q5 -56 6.5 -44L7 18Z', c);
    fio('M-1 12Q2 -10 -1 -46M3 8Q4 -10 3 -30', 1.3, [160, 104, 72]); p('M-17 17L17 17L17 25L-17 25Z', [176, 112, 76]);
    punho(25, 50, 4.6, [240, 226, 196], [200, 80, 80]); p(circ(0, 53, 5.6), [176, 112, 76]); });
  D.espada_ferro = () => cruz(() => { lamina(8, 18, -60, ACO); p('M-20 14Q0 20 20 14L22 22Q0 27 -22 22Z', [168, 176, 198]);
    punho(25, 48, 4.4, [150, 84, 62], [240, 206, 150]); p(circ(0, 53, 6.4), [168, 176, 198]); man(circ(0, 53, 2.6), VERM); });
  D.espada_solar = () => cruz(() => { const c = [255, 226, 130]; halo(0, -22, 48, [255, 214, 100], .85); lamina(9.5, 14, -61, c, { cs: [255, 250, 226] });
    for (const s of [-1, 1]) { p(`M${s * 4} 10Q${s * 18} 12 ${s * 26} -4Q${s * 28} 14 ${s * 14} 23L${s * 4} 24Z`, OURO);
    } p(ponta(0, 17, 13, 12, .66), OURO, { ls: 1.6 }); man(circ(0, 17, 6.4), [255, 122, 60]); man(circ(-2, 15, 2.2), [255, 240, 200]);
    punho(28, 48, 4.4, [250, 246, 240], AZUL); p(ponta(0, 53, 8, 8, .7), OURO); estrela(-4, -40, 9); }, .92, -1, 2);
  D.espada_mitril = () => cruz(() => { const c = [126, 222, 248]; halo(0, -20, 44, c, .7);
    lamina(9, 14, -61, c, { d: 'M-7 14L-11 -8L-7 -40L0 -61L7 -40L11 -8L7 14Z', cs: [232, 252, 255] });
    p('M0 12L26 2L30 10L16 18L24 26L0 24L-24 26L-16 18L-30 10L-26 2Z', [232, 240, 252]); gema([[0, 9], [6, 17], [0, 26], [-6, 17]], AZUL, { br: 0 });
    punho(27, 48, 4.2, [56, 70, 140], [150, 226, 250]); p('M0 46L7 54L0 62L-7 54Z', c); estrela(-3, -36, 8); });
  D.espada_veu = () => cruz(() => { const c = [140, 170, 255]; halo(0, -20, 60, [150, 130, 255], .95); halo(0, -40, 30, [120, 240, 255], .8);
    const d = 'M-8 12L-13 -14L-8 -20L-12 -38L0 -62L8 -44L13 -30L8 -22L12 -6L8 12Z';
    p(d, c, { v: [[236, 255, 255], [130, 200, 255], [150, 100, 250]], g: [0, -60, 0, 12], ls: 0 }); g.save(); g.clip(cam(d));
    man('M0 -80L30 -80L30 30L0 30Z', [90, 60, 210], .42); fio('M-9 -16L6 -26M-6 -34L8 -42M-8 4L10 -8', 1.6, [255, 255, 255], .9); g.restore();
    fio('M0 10L0 -54', 2, [255, 255, 255], .9); for (const [x, y, s] of [[20, -40, 1], [-21, -26, .8],
    [22, -14, .7]]) p(`M${x} ${y - 7 * s}L${x + 4 * s} ${y}L${x} ${y + 8 * s}L${x - 4 * s} ${y}Z`, [190, 230, 255], { t: 2 });
    fio('M-22 16A22 9 0 1 0 22 16A22 9 0 1 0 -22 16', 6.4, [29, 23, 52]); fio('M-22 16A22 9 0 1 0 22 16A22 9 0 1 0 -22 16', 3.4, OURO);
    orbe(0, 16, 6.6, [150, 110, 255], { h: 0 }); punho(24, 48, 4.2, [44, 36, 92], [170, 220, 255]); p('M0 46L8 54L0 63L-8 54Z', OURO); estrela(0, -50, 13);
    estrela(18, 2, 6); }, .9, -1, 2);
  // katana: lâmina curva com linha de têmpera
  const katana = (c, fioC, cabo1, cabo2, guarda, o = {}) => { const d = 'M-4 17Q-9 -24 6 -61Q12 -50 9 -34Q3 -8 5 17Z'; p(d, c, { ls: 0, ll: 0, deg: 0 });
    g.save(); g.clip(cam(d)); man('M-10 20Q-14 -24 2 -66L6.5 -61Q-3 -24 .8 20Z', esc(c, .34));
    fio('M5 17Q3 4 5.6 -4Q3 -12 7 -20Q5 -28 9.4 -36Q8 -44 11 -52', 4.6, fioC, .95); g.restore(); (guarda || (() => tsuba(OURO)))();
    punho(25, 56, 4.8, cabo1, cabo1); for (let y = 29; y < 54; y += 8) man(`M0 ${y - 3.6}L3.6 ${y}L0 ${y + 3.6}L-3.6 ${y}Z`, cabo2);
    p('M-5 54L5 54L5 60L-5 60Z', o.pomo || OURO); };
  D.katana_ferro = () => cruz(() => { katana([206, 216, 236], [255, 255, 255], [46, 60, 116], [232, 226, 210]); fio('M5 24Q16 34 12 44', 2.6, VERM);
    estrela(4, -40, 7); });
  D.katana_sakura = () => cruz(() => { halo(0, -20, 48, [255, 160, 206], .8);
    katana([255, 170, 206], [255, 246, 250], [170, 44, 100], [255, 226, 238],
    () => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57;
    p(circ(Math.cos(a) * 9, 20 + Math.sin(a) * 6, 6.6, 5), [255, 150, 196], { t: 2.4, ls: 1.2 }); } man(circ(0, 20, 4, 3), [255, 226, 120]); });
    for (const [x, y, r] of [[-20, -30, .4], [22, -34, 2], [-24, 2, 1.2], [24, -2, 2.6], [-14, -52, 2]]) { gC.save(); gC.translate(x, y); gC.rotate(r);
    gC.fillStyle = '#ff9cc8'; gC.strokeStyle = INK; gC.lineWidth = 1.4; const q = new Path2D('M0 -6Q7 -3 3 6L0 4L-3 6Q-7 -3 0 -6Z'); gC.stroke(q); gC.fill(q);
    gC.restore(); } }, .9, -1, 2);
  D.katana_oni = () => cruz(() => { halo(0, -26, 52, [255, 70, 50], .85);
    for (const [x, y, s] of [[-14, -30, 1], [16, -44, .9], [16, -14, .8],
    [-15, -4, .8]]) man(`M${x} ${y + 10 * s}Q${x - 9 * s} ${y} ${x} ${y - 14 * s}Q${x + 2 * s} ${y - 4 * s} ${x + 7 * s} ${y - 6 * s}Q${x + 8 * s} ${y + 8 * s} ${x} ${y + 10 * s}Z`, [255, 140, 60], .9, gF); katana([196, 34, 48], [255, 190, 110], [40, 26, 44], [226, 54, 60], () => { for (const s of [-1, 1]) p(`M${s * 4} 16Q${s * 20} 20 ${s * 24} 2Q${s * 28} 22 ${s * 8} 27Z`, [250, 236, 206]); tsuba([70, 40, 60], 10); }, { pomo: [250, 236, 206] }); estrela(4, -42, 7); }, .9, -1, 2);
  D.montante_ferro = () => cruz(() => { lamina(12, 12, -62, [198, 206, 226], { k: -44 });
    for (const s of [-1, 1]) p(`M${s * 10} 6L${s * 20} -2L${s * 16} 12L${s * 10} 12Z`, [168, 176, 198], { t: 2.4 });
    p('M-27 11L27 11L24 20L-24 20Z', [140, 100, 74]); for (const x of [-24, 24]) man(circ(x, 15, 3), [240, 220, 170]);
    punho(20, 52, 4.8, [92, 58, 60], [214, 180, 130]); p(circ(0, 56, 6), [168, 176, 198]); }, .88, 0, 1);
  D.montante_colosso = () => cruz(() => { const c = [150, 160, 172]; halo(0, -20, 50, [130, 240, 140], .7);
    p('M-15 12L-18 -20L-14 -46L-4 -62L9 -58L17 -40L15 -16L18 0L14 12Z', c); man('M-15 12L-18 -20L-14 -46L-4 -62L-2 12Z', cla(c, .36), .8);
    man('M6 -56L17 -40L15 -16L18 0L14 12L4 12L8 -20Z', esc(c, .5), .7);
    for (const [x, y, r] of [[-13, -30, 5], [-9, -36, 4], [12, -4, 5], [8, 4, 4], [-14, 4, 4.4]]) p(circ(x, y, r, r * .8), [110, 190, 92], { t: 1.8, ls: 1 });
    const r = 'M0 -44L0 -8M0 -40L7 -32L0 -24M-7 -20L0 -14L7 -20'; fio(r, 5.4, [90, 230, 130], .45); fio(r, 2.4, [226, 255, 206]);
    p('M-24 10L24 10L20 21L-20 21Z', [116, 124, 142]); punho(21, 52, 5, [92, 66, 58], [150, 210, 120]); p('M-8 50L8 50L6 62L-6 62Z', [116, 124, 142]); }, .88,
    0, 1);
  D.lanca_ferro = () => cruz(() => { vara(0, 62, 0, -30, 6, MAD); lamina(9, -28, -64, ACO, { d: 'M-4 -26L-10 -38L0 -65L10 -38L4 -26Z' });
    p('M-6 -28L6 -28L5 -20L-5 -20Z', OURO); p('M-4 -20Q-14 -8 -8 4Q-4 -2 0 4Q4 -2 8 4Q14 -8 4 -20Z', VERM); p('M-4 56L4 56L0 66Z', ACO); });
  D.lanca_boreal = () => cruz(() => { const c = [140, 214, 255]; halo(0, -40, 46, c, .85); vara(0, 62, 0, -24, 6, [70, 96, 168]);
    for (const y of [0, 20, 40]) p(`M-5 ${y}L5 ${y}L5 ${y + 5}L-5 ${y + 5}Z`, [226, 238, 252], { t: 2 });
    gema([[0, -65], [9, -42], [5, -22], [-5, -22], [-9, -42]], c, { k: .4, br: 6 });
    for (const s of [-1, 1]) gema([[s * 5, -24], [s * 12, -34], [s * 20, -50], [s * 19, -26], [s * 8, -14]], c, { br: 0 });
    p('M-10 -22Q0 -28 10 -22Q15 -14 9 -8Q0 -12 -9 -8Q-15 -14 -10 -22Z', [244, 250, 255]); p('M0 56L5 62L0 70L-5 62Z', c); }, .9, 0, 0);
  const adaga = (d, c, cg, cp) => { p(d, c, { ls: 0, ll: 0, deg: 0 }); g.save(); g.clip(cam(d)); man('M-30 -70L0 -70L0 40L-30 40Z', cla(c, .5));
    man('M0 -70L30 -70L30 40L0 40Z', esc(c, .28)); fio(d, 2, [255, 255, 255], .9); g.restore(); p('M-13 13L13 13L11 20L-11 20Z', cg);
    punho(20, 38, 4, cp, cla(cp, .5)); p(circ(0, 41, 5), cg); };
  D.adagas_ferro = () => { for (const [x, r] of [[42, -.72], [58, .72]]) move(x, 52, r, .98,
    () => adaga('M-6 14L-6 -34L0 -50L6 -34L6 14Z', ACO, [190, 140, 84], [70, 84, 130])); };
  D.adagas_sombra = () => { const c = [150, 88, 236]; halo(50, 46, 50, c, .85);
    for (const [x, r, e] of [[42, -.66, 1], [58, .66, -1]]) for (const k of [g, gF, gC]) { k.save(); k.translate(x, 52); k.rotate(r); k.scale(e, 1);
    if (k === g) adaga('M-6 14Q-14 -20 8 -52Q6 -30 12 -20L7 -18Q6 0 7 14Z', c, [56, 36, 96], [40, 28, 70]); k.restore();
    } for (const [x, y] of [[30, 24], [70, 24]]) estrela(x, y, 7, [255, 230, 255]); };
  // arco: hastes curvas, corda e flecha pronta
  const flecha = (c, p1) => { fio('M-34 0L30 0', 5, [29, 23, 52]); fio('M-34 0L30 0', 2.6, c); p('M28 -6L42 0L28 6L31 0Z', p1);
    for (const s of [-1, 1]) p(`M-36 0L-30 ${s * 7}L-20 ${s * 7}L-24 0Z`, p1 === ACO ? VERM : p1, { t: 2, ls: 1 }); };
  D.arco_madeira = () => cruz(() => { g.rotate(-Math.PI / 2); gF.rotate(-Math.PI / 2); const d = 'M-10 -52Q-4 -46 4 -38Q24 -16 24 0Q24 16 4 38Q-4 46 -10 52';
    fio('M-9 -50L-22 0L-9 50', 2.6, [29, 23, 52]); fio('M-9 -50L-22 0L-9 50', 1.2, [250, 246, 232]); fio(d, 9.6, [29, 23, 52]); fio(d, 6.8, [170, 108, 70]);
    g.save(); g.translate(-.8, -1); fio(d, 2.4, [236, 184, 130]); g.restore(); fio('M22 -10Q25 0 22 10', 9.4, [29, 23, 52]);
    fio('M22 -10Q25 0 22 10', 7, VERM); flecha([226, 182, 122], ACO); }, .9, 0, 0);
  D.arco_sylva = () => cruz(() => { const c = [96, 214, 150]; g.rotate(-Math.PI / 2); gF.rotate(-Math.PI / 2); gC.rotate(-Math.PI / 2); halo(6, 0, 54, c, .75);
    const d = 'M-4 -58Q-16 -48 0 -42Q26 -24 24 0Q26 24 0 42Q-16 48 -4 58'; fio('M-7 -46L-22 0L-7 46', 2.4, [210, 255, 220]); fio(d, 10.4, [29, 23, 52]);
    fio(d, 7.4, [70, 150, 104]); g.save(); g.translate(-.8, -1); fio(d, 2.4, [190, 250, 190]); g.restore();
    for (const [x, y, r] of [[12, -34, -.6], [22, -18, .1], [12, 34, .6], [22, 18, -.1]]) { g.save(); g.translate(x, y); g.rotate(r);
    p('M0 0Q8 -10 22 -4Q14 7 0 0Z', c, { t: 2.2, ls: 1.4 }); g.restore(); } orbe(24, 0, 5.6, [180, 255, 170], { h: 0 });
    flecha([214, 255, 200], [150, 255, 190]); }, .86, -1, 1);
  D.arco_astral = () => cruz(() => { const c = [180, 154, 255]; g.rotate(-Math.PI / 2); gF.rotate(-Math.PI / 2); gC.rotate(-Math.PI / 2);
    halo(4, 0, 58, c, .95); const d = 'M-14 -56L2 -46L14 -28L26 -14L20 0L26 14L14 28L2 46L-14 56'; fio('M-13 -54L-24 0L-13 54', 4.4, [255, 220, 130], .55);
    fio('M-13 -54L-24 0L-13 54', 1.8, [255, 252, 226]); fio(d, 10.6, [29, 23, 52]); fio(d, 7.6, [104, 84, 206]); g.save(); g.translate(-.8, -1);
    fio(d, 2.6, [236, 224, 255]); g.restore(); for (const [x, y, r] of [[-14, -56, 8], [14, -28, 6], [14, 28, 6], [-14, 56, 8]]) {
    p(ponta(x, y, r, 4, .4), OURO, { t: 2.2, ls: 0 }); } p(ponta(22, 0, 12, 5, .5, 0), OURO); flecha([255, 246, 200], [255, 214, 110]);
    estrela(38, 0, 11, [255, 255, 240]); }, .84, -1, 1);
  D.cajado_aprendiz = () => cruz(() => { vara(0, 62, 0, -26, 6.6, MAD); fio('M0 -24Q-20 -30 -14 -50M0 -24Q20 -30 14 -50', 9, [29, 23, 52]);
    fio('M0 -24Q-20 -30 -14 -50M0 -24Q20 -30 14 -50', 6, [150, 98, 70]); orbe(0, -44, 11, [90, 160, 255]);
    for (const y of [16, 22]) fio(`M-4 ${y}L4 ${y - 2}`, 3, [240, 210, 140]); }, .92, -2, 2);
  D.cajado_lume = () => cruz(() => { const c = [84, 232, 208]; halo(0, -38, 50, c, .9); vara(0, 62, 0, -20, 6.4, [70, 120, 130]);
    fio('M-6 40Q8 30 -4 18Q-10 6 6 -4', 3, [120, 220, 150]); for (const [a, l] of [[-1.1, 26], [1.1, 26], [-.55, 34], [.55, 34]]) { g.save();
    g.translate(0, -18); g.rotate(a); p(`M0 0Q-9 ${-l * .5} 0 ${-l}Q9 ${-l * .5} 0 0Z`, [120, 240, 200],
    { t: 2.4, v: [[230, 255, 240], [80, 220, 190], [30, 130, 140]], g: [0, -l, 0, 0] }); g.restore(); } orbe(0, -40, 9.6, [150, 255, 220], { h: 0 });
    for (const [x, y] of [[-22, -56], [22, -52], [16, -14], [-20, -20]]) estrela(x, y, 5, [230, 255, 240]); }, .9, -3, 3);
  D.cajado_tempestade = () => cruz(() => { const c = [255, 230, 90]; halo(0, -40, 54, [255, 236, 120], .9); vara(0, 62, 0, -16, 6.6, [66, 70, 128]);
    for (const y of [40, 10]) p(`M-6 ${y}L6 ${y}L5 ${y + 6}L-5 ${y + 6}Z`, OURO, { t: 2.2 });
    for (const s of [-1, 1]) p(`M0 -10L${s * 16} -20L${s * 24} -40L${s * 16} -60L${s * 14} -42L${s * 7} -28L0 -22Z`, OURO);
    orbe(0, -44, 10, [120, 160, 255], { h: 0 }); const r = 'M4 -58L-5 -43L2 -43L-4 -30'; fio(r, 4.6, [255, 240, 140], .8, gC);
    fio(r, 2, [255, 255, 255], 1, gC); for (const q of ['M26 -58L34 -50L30 -48L38 -38', 'M-26 -46L-35 -38L-30 -35L-37 -26']) { fio(q, 4, c, .6, gC);
    fio(q, 1.8, [255, 255, 236], 1, gC); } }, .86, -5, 5);
  // grimório visto de três quartos
  const livro = (c, dentro, metal) => { p('M22 18L74 10Q80 10 80 16L84 74Q84 80 78 81L30 90Q22 90 20 82L16 26Q16 19 22 18Z', esc(c, .3));
    p('M26 82L80 73L82 79L32 88Q26 88 26 82Z', CREME, { ls: 0 }); p('M20 20L72 12Q76 12 76.500 16L80 70L28 80Q24 80 23.600 76Z', c);
    fio('M30 20L33 78', 2.6, esc(c, .6)); for (const [x, y, a, b] of [[69, 13, 7, 7],
    [74, 71, 5, -9]]) p(`M${x} ${y}L${x + 8} ${y - 1}L${x + 8 + (b < 0 ? .4 : 0)} ${y + b}Z`, metal, { t: 2, ls: 1 }); dentro(); };
  D.grimorio_pactos = () => { const c = [116, 70, 196]; halo(52, 48, 46, [180, 120, 255], .6);
    livro(c, () => { fio(circ(55, 46, 15, 16), 2.4, OURO); fio('M55 31L67 54L42 53Z', 1.8, OURO); man(circ(55, 47, 4.6), [190, 255, 250]);
    for (const a of [0, 1.57, 3.14, 4.71]) man(circ(55 + 15 * Math.cos(a), 46 + 16 * Math.sin(a), 2.4), [255, 240, 180]); }, OURO);
    p('M62 80L70 78L71 94L66 90L62 95Z', VERM, { t: 2.2 }); estrela(36, 28, 6); };
  D.grimorio_abissal = () => { const c = [70, 20, 44]; halo(50, 50, 52, [240, 40, 70], .85);
    livro(c, () => { p('M36 48Q54 28 74 44Q58 64 36 48Z', [250, 236, 210], { t: 2.4 }); man(circ(55, 46, 9.6), [230, 40, 56]);
    man(circ(55, 46, 9.6), [255, 150, 60], .35); man('M55 36Q59 46 55 56Q51 46 55 36Z', [30, 8, 26]); man(circ(51, 41, 2.4), [255, 255, 255]); },
    [190, 60, 70]); for (const [x0, y0, x1, y1] of [[18, 34, 78, 25], [21, 72, 82, 62]]) { fio(`M${x0} ${y0}L${x1} ${y1}`, 6, [29, 23, 52]);
    g.setLineDash([5, 3.4]); fio(`M${x0} ${y0}L${x1} ${y1}`, 3.4, [170, 172, 200]); g.setLineDash([]); } };
  D.martelo_vapor = () => cruz(() => { vara(0, 62, 0, -20, 7.4, [120, 74, 62]); for (const y of [30, 38, 46]) fio(`M-4 ${y + 2}L4 ${y - 2}`, 2.6, OURO);
    p('M-32 -52L22 -52L22 -18L-32 -18Z', LATAO); p('M-42 -56L-30 -56L-30 -14L-42 -14Z', [190, 198, 218]); p('M22 -48L36 -44L36 -26L22 -22Z', [214, 122, 84]);
    p(circ(-6, -35, 10), CREME); fio('M-6 -35L0 -41', 2.6, VERM); fio(circ(-6, -35, 10), 1.6, [150, 90, 50]); vara(10, -50, 10, -20, 4, [214, 122, 84]);
    fio('M18 -56Q10 -64 18 -70M28 -52Q36 -60 28 -66', 4.4, [244, 250, 255], .85, gC);
    for (const x of [-26, 17]) for (const y of [-47, -23]) man(circ(x, y, 2), [255, 246, 200]); }, .84, -5, 6);
  D.pistola_vapor = () => { const c = [214, 146, 82]; p('M50 52L70 46L84 84Q80 92 68 90L60 88Z', [150, 90, 68]);
    fio('M62 60L72 82M68 56L78 78', 2, [232, 180, 130]); p('M12 32L62 24L74 30L76 48L58 54L16 50Z', c); p('M6 34L16 32L18 50L8 50Z', [190, 198, 218]);
    vara(20, 26, 62, 19, 5, LATAO); p('M36 52L54 50Q56 66 44 68Q38 64 36 52Z', [29, 23, 52], { t: 0, ls: 0, ll: 0, deg: 0 });
    fio('M38 52Q36 66 48 66Q56 64 54 51', 3.4, LATAO); fio('M47 53Q43 58 46 62', 3, [190, 198, 218]); p(circ(58, 34, 9), CREME);
    fio('M58 34L63 28', 2.6, VERM); fio(circ(58, 34, 9), 1.8, [150, 90, 50]); for (const x of [26, 36, 46]) fio(`M${x} 32L${x + 1.6} 50`, 2, [150, 84, 56]);
    fio('M9 27Q3 21 9 15M19 25Q13 18 20 12', 3.6, [240, 248, 255], .85, gC); };
  D.canhao_tita = () => { const c = [104, 226, 244]; halo(28, 40, 44, c, .9); p('M56 44L86 60L92 78Q88 92 74 90L50 74Z', [92, 74, 90]);
    for (const [x, y] of [[82, 62], [87, 71], [85, 81]]) p(circ(x, y, 6.6), [140, 118, 130], { t: 2.4, ls: 1.4 });
    p('M22 18L60 26Q74 38 66 62L52 76L14 62Z', LATAO); p('M8 24Q20 10 32 18Q40 40 24 62Q10 66 6 52Q0 36 8 24Z', [198, 206, 226]);
    p(circ(18, 41, 12, 17), [30, 60, 120]); luz(18, 41, 16, c, 1); fio(circ(18, 41, 12, 17), 1.6, [220, 255, 255]);
    fio('M42 24Q54 44 40 70M54 28Q64 46 52 74', 3, [150, 92, 52]); vara(38, 20, 64, 34, 4.4, [214, 122, 84]); const r = 'M20 30L12 42L21 42L15 54';
    fio(r, 4.6, c, .8, gC); fio(r, 2, [255, 255, 255], 1, gC); for (const q of ['M8 18L5 10L12 12L9 5', 'M36 13L41 6']) fio(q, 2.4, [200, 255, 255], 1, gC); };

  // ============================ armaduras: 11 conjuntos × elmo, peito e botas ============================
  const VISOR = [34, 26, 60];
  D.cabeca_couro = () => { const c = [182, 118, 78]; p('M16 58Q14 18 50 16Q86 18 84 58L78 74L66 70L64 58Q50 52 36 58L34 70L22 74Z', c);
    fio('M50 17L50 53', 2.6, [120, 72, 54]); g.setLineDash([3, 3]); fio('M46 20L46 52M54 20L54 52M22 52Q50 40 78 52', 1.6, [255, 224, 176]); g.setLineDash([]);
    p('M20 50Q50 38 80 50L80 60Q50 48 20 60Z', [140, 84, 60]); for (const x of [28, 72]) man(circ(x, 51, 3), OURO); vara(27, 72, 40, 88, 3.4, [140, 84, 60]);
    vara(73, 72, 60, 88, 3.4, [140, 84, 60]); };
  D.cabeca_ferro = () => { p('M20 50Q18 16 50 12Q82 16 80 50L78 74Q66 90 50 92Q34 90 22 74Z', [196, 204, 224]);
    man('M50 12Q82 16 80 50L78 74Q66 90 50 92Z', [110, 118, 154], .4); p('M22 46L78 46L76 56L54 58L50 64L46 58L24 56Z', VISOR, { ls: 0, ll: 0 });
    fio('M50 14L50 46M50 64L50 90', 2.6, [240, 246, 255]); for (const x of [32, 39, 61, 68]) fio(`M${x} 66L${x + (x < 50 ? 1.5 : -1.5)} 78`, 3, VISOR);
    p('M44 14Q46 -2 66 4Q60 8 62 16Q54 10 54 20Z', VERM); };
  D.cabeca_mago = () => { const c = [74, 92, 206]; p('M28 66Q34 40 42 22Q50 6 74 10Q64 16 66 28Q70 50 74 66Z', c);
    man('M54 14Q58 40 60 66L74 66Q70 50 66 28Q64 18 70 12Z', [34, 34, 110], .5); p('M6 70Q50 54 94 70Q84 88 50 88Q16 88 6 70Z', c);
    p('M27 62Q50 54 75 62L76 72Q50 64 26 72Z', OURO); p('M44 58L56 58L56 70L44 70Z', [250, 240, 214], { t: 2 });
    for (const [x, y, r] of [[48, 40, 5], [58, 26, 3.4], [22, 76, 3.6], [80, 76, 4]]) man(ponta(x, y, r * 1.3, 5, .45), [255, 232, 150]); };
  D.cabeca_ronin = () => { const c = [224, 182, 112]; p('M50 12Q72 34 96 60Q74 76 50 76Q26 76 4 60Q28 34 50 12Z', c); g.save();
    g.clip(cam('M50 12Q72 34 96 60Q74 76 50 76Q26 76 4 60Q28 34 50 12Z'));
    for (const x of [-46, -32, -19, -7, 7, 19, 32, 46]) fio(`M50 12Q${50 + x * .6} 40 ${50 + x * 1.1} 80`, 1.8, [156, 104, 62]);
    fio('M20 46Q50 60 80 46M34 30Q50 38 66 30', 1.8, [156, 104, 62]); g.restore(); fio('M4 60Q28 77 50 77Q74 77 96 60', 3.4, [170, 50, 62]);
    fio('M24 72Q30 90 50 94Q70 90 76 72', 6, [29, 23, 52]); fio('M24 72Q30 90 50 94Q70 90 76 72', 3.4, VERM);
    p('M44 88L56 88L60 98L50 94L40 98Z', VERM, { t: 2.2 }); };
  D.cabeca_lume = () => { const c = [66, 176, 124]; p('M18 80Q10 40 30 22Q40 12 50 6Q60 12 70 22Q90 40 82 80Q70 88 66 84Q72 58 62 44Q50 34 38 44Q28 58 34 84Q30 88 18 80Z', c); man('M50 6Q60 12 70 22Q90 40 82 80L72 84Q80 40 50 6Z', [24, 92, 90], .45); for (const s of [-1, 1]) { fio(`M${50 + s * 2} 14Q${50 + s * 28} 30 ${50 + s * 28} 76`, 2, [190, 250, 180]); p(`M${50 + s * 16} 30Q${50 + s * 36} 14 ${50 + s * 44} 22Q${50 + s * 38} 38 ${50 + s * 18} 38Z`, [130, 214, 120], { t: 2.4 }); } p('M32 46Q50 32 68 46L66 53Q50 41 34 53Z', [240, 226, 160]); gema([[50, 32], [57, 40], [50, 50], [43, 40]], [110, 255, 210], { br: 4, bx: 2, by: 3 }); };
  D.cabeca_boreal = () => { const c = [150, 196, 244]; p('M20 54Q16 18 50 12Q84 18 80 54Z', c);
    for (const s of [-1, 1]) p(`M${50 + s * 24} 30Q${50 + s * 46} 26 ${50 + s * 44} 2Q${50 + s * 34} 14 ${50 + s * 18} 16Z`, [246, 236, 214]);
    const pelo = 'M10 58L16 46L24 50L30 42L38 48L44 41L50 47L56 41L62 48L70 42L76 50L84 46L90 58L86 66L90 76L80 74L78 86L70 78L68 66Q50 60 32 66L30 78L22 86L20 74L10 76L14 66Z'; p(pelo, [250, 252, 255]); fio('M22 58L26 64M36 54L38 60M50 52L50 58M64 54L62 60M78 58L74 64', 2, [156, 186, 232]); gema([[50, 18], [57, 27], [50, 38], [43, 27]], [90, 190, 255], { br: 4, bx: 2, by: 3 }); };
  D.cabeca_vapor = () => { p('M18 56Q16 18 50 14Q84 18 82 56L78 66L22 66Z', LATAO); fio('M50 15L50 44', 3, [150, 92, 52]);
    for (const x of [28, 72]) for (const y of [34]) man(circ(x, y, 2.6), [255, 246, 200]); p('M12 46L88 46L88 60L12 60Z', [120, 72, 62]);
    for (const x of [32, 68]) { p(circ(x, 54, 15), [206, 116, 80]); p(circ(x, 54, 10), [90, 220, 240],
    { t: 2, v: [[230, 255, 255], [90, 214, 240], [30, 110, 190]], g: [x - 6, 44, x + 6, 64] }); man(circ(x - 3.4, 50, 3.4, 2.4), [255, 255, 255], .95);
    } p('M34 68L66 68L62 88L38 88Z', [206, 116, 80]); for (const x of [43, 50, 57]) fio(`M${x} 73L${x} 83`, 2.8, VISOR);
    p('M78 26L90 20L94 40L84 44Z', [206, 116, 80]); fio('M88 16Q82 11 88 6', 3.4, [240, 248, 255], .9, gC); };
  D.cabeca_solar = () => { halo(50, 44, 50, [255, 220, 120], .6); for (const s of [-1, 1]) for (const [y, l] of [[44, 26], [34, 32],
    [24, 36]]) p(`M${50 + s * 26} ${y + 6}Q${50 + s * (24 + l * .6)} ${y} ${50 + s * (18 + l)} ${y - 20}Q${50 + s * 22} ${y - 16} ${50 + s * 20} ${y - 2}Z`,
    [252, 248, 240], { t: 2.4 }); p('M22 50Q20 16 50 10Q80 16 78 50L74 76Q64 90 50 94Q36 90 26 76Z', [250, 246, 240]);
    man('M50 10Q80 16 78 50L74 76Q64 90 50 94Z', [150, 150, 206], .38); p('M24 48L76 48L74 58L54 60L50 70L46 60L26 58Z', VISOR, { ls: 0, ll: 0 });
    p('M43 12L57 12L55 48L50 54L45 48Z', OURO); p(ponta(50, 30, 12, 8, .56), OURO, { ls: 1 }); man(circ(50, 30, 4), [255, 120, 60]);
    fio('M28 72Q36 86 50 92Q64 86 72 72', 3, OURO); };
  D.cabeca_umbral = () => { const c = [92, 62, 150]; halo(50, 50, 50, [160, 80, 255], .75);
    p('M16 60L8 30L22 38L20 8L36 26L50 2L64 26L80 8L78 38L92 30L84 60L72 88L50 96L28 88Z', c, { v: [[140, 100, 210], [84, 56, 140], [36, 22, 70]] });
    man('M26 50L48 58L46 68L30 64Z', [24, 12, 44]); man('M74 50L52 58L54 68L70 64Z', [24, 12, 44]);
    for (const s of [-1, 1]) { man(`M${50 + s * 20} 55L${50 + s * 5} 60.500L${50 + s * 7} 65L${50 + s * 18} 62Z`, [240, 130, 255]);
    luz(50 + s * 12, 61, 9, [230, 110, 255], .8, gC); } fio('M50 6L50 54M36 28L30 48M64 28L70 48', 2.2, [190, 150, 255], .8);
    fio('M42 76L46 90M58 76L54 90', 2.6, [24, 12, 44]); };
  D.cabeca_draconico = () => { const c = [222, 54, 58]; for (const s of [-1, 1]) {
    p(`M${50 + s * 18} 34Q${50 + s * 40} 34 ${50 + s * 38} 2Q${50 + s * 54} 32 ${50 + s * 26} 52Z`, [248, 226, 186]);
    p(`M${50 + s * 26} 54L${50 + s * 46} 50L${50 + s * 32} 66Z`, c, { t: 2.4 }); } p('M22 48Q24 16 50 12Q76 16 78 48L70 74L58 92L50 86L42 92L30 74Z', c);
    man('M50 12Q76 16 78 48L70 74L58 92L50 86Z', [110, 10, 50], .42); p('M50 8L58 30L50 50L42 30Z', OURO); man('M28 48L46 56L44 64L32 60Z', VISOR);
    man('M72 48L54 56L56 64L68 60Z', VISOR); for (const s of [-1, 1]) man(circ(50 + s * 12, 58, 3), [255, 214, 90]);
    for (const [x, y] of [[36, 72], [50, 74], [64, 72]]) p(`M${x - 5} ${y - 2}L${x + 5} ${y - 2}L${x} ${y + 9}Z`, [255, 246, 220], { t: 1.8, ls: 0 });
    fio('M30 36Q38 26 44 26M70 36Q62 26 56 26', 2.4, [255, 170, 130]); };
  D.cabeca_astral = () => { const c = [190, 176, 255]; halo(50, 34, 54, c, .9); fio('M14 24A36 11 0 1 0 86 24A36 11 0 1 0 14 24', 7, [29, 23, 52]);
    fio('M14 24A36 11 0 1 0 86 24A36 11 0 1 0 14 24', 4, [255, 226, 140]);
    p('M20 52Q22 26 50 22Q78 26 80 52L74 78L62 72L62 58Q50 50 38 58L38 72L26 78Z', [236, 230, 255]);
    man('M50 22Q78 26 80 52L74 78L66 74Q70 40 50 22Z', [120, 110, 220], .45);
    p('M50 6L58 32L50 56L42 32Z', [150, 130, 250], { v: [[240, 236, 255], [160, 140, 255], [90, 70, 210]] });
    for (const s of [-1, 1]) p(`M${50 + s * 28} 44L${50 + s * 48} 34L${50 + s * 40} 56L${50 + s * 30} 62Z`, [214, 204, 255], { t: 2.4 });
    fio('M24 24A36 11 0 0 0 76 27', 3, [255, 246, 200], 1, gC); estrela(50, 24, 12, [255, 255, 246]); estrela(84, 74, 6); estrela(14, 66, 5); };

  // peito: tronco de frente; cada conjunto muda ombro, gola, emblema e saia
  const TRONCO = 'M32 18L42 14Q50 24 58 14L68 18L76 34L70 46L72 80Q50 90 28 80L30 46L24 34Z';
  const meia = (c, a = .4) => man('M50 14Q54 20 58 14L68 18L76 34L70 46L72 80Q60 86 50 86Z', c, a);
  D.corpo_couro = () => { const c = [182, 118, 78]; for (const s of [-1, 1]) p(`M${50 + s * 18} 16Q${50 + s * 40} 18 ${50 + s * 38} 44L${50 + s * 24} 42Z`,
    [150, 92, 64]); p(TRONCO, c); meia([92, 48, 52], .3); fio('M44 26L56 34M56 26L44 34M44 38L56 46M56 38L44 46', 2.4, [255, 230, 184]);
    p('M27 62L73 62L73 71L27 71Z', [112, 68, 56]); p('M44 60L56 60L56 73L44 73Z', OURO); g.setLineDash([3, 3]);
    fio('M35 24L33 78M65 24L67 78', 1.5, [255, 224, 176]); g.setLineDash([]); p('M30 71L42 71L42 84L32 82Z', [140, 84, 60], { t: 2.2 }); };
  D.corpo_ferro = () => { const c = [196, 204, 224]; for (const y of [84,
    74]) p(`M28 ${y - 8}L72 ${y - 8}L${y > 80 ? 78 : 75} ${y + 6}Q50 ${y + 14} ${y > 80 ? 22 : 25} ${y + 6}Z`, [160, 168, 192]);
    p('M30 18L42 14Q50 24 58 14L70 18L76 36L70 66Q50 76 30 66L24 36Z', c); man('M50 20Q55 19 58 14L70 18L76 36L70 66Q60 71 50 71Z', [96, 104, 146], .42);
    fio('M50 24L50 70', 2.4, [246, 250, 255]); for (const s of [-1, 1]) p(`M${50 + s * 16} 16Q${50 + s * 30} 6 ${50 + s * 44} 22Q${50 + s * 46} 36 ${50 + s * 38} 42Q${50 + s * 26} 40 ${50 + s * 20} 32Z`, [214, 222, 240]); p('M28 62Q50 72 72 62L72 70Q50 80 28 70Z', [140, 84, 62]); };
  D.corpo_mago = () => { const c = [74, 92, 206]; for (const s of [-1, 1]) p(`M${50 + s * 14} 16Q${50 + s * 34} 26 ${50 + s * 44} 62L${50 + s * 26} 68L${50 + s * 16} 44Z`, [60, 74, 180]); p('M34 14L44 12Q50 20 56 12L66 14Q70 40 82 88Q50 98 18 88Q30 40 34 14Z', c); man('M52 18L56 12L66 14Q70 40 82 88Q68 93 54 93Z', [30, 30, 110], .45); p('M44 12Q50 20 56 12L54 92L46 92Z', [240, 236, 250], { t: 2.2 }); p('M30 46Q50 52 70 46L72 55Q50 61 28 55Z', OURO); for (const [x, y] of [[32, 74], [68, 76], [38, 34], [63, 34]]) man(ponta(x, y, 5, 5, .45), [255, 232, 150]); fio('M18 87Q50 97 82 87', 3, OURO); gema([[50, 46], [55, 52], [50, 59], [45, 52]], [110, 220, 255], { br: 0 }); };
  D.corpo_ronin = () => { const c = [180, 50, 62]; for (const s of [-1, 1]) {
    for (const y of [40, 30, 20]) p(`M${50 + s * 20} ${y - 6}L${50 + s * 42} ${y - 2}L${50 + s * 44} ${y + 10}L${50 + s * 22} ${y + 8}Z`,
    y === 30 ? [58, 46, 74] : c, { t: 2.2 }); } p('M34 18L44 16L50 26L56 16L66 18L72 36L70 60L30 60L28 36Z', [58, 46, 74]);
    for (const y of [34, 44, 54]) { p(`M30 ${y - 4}L70 ${y - 4}L70 ${y + 4}L30 ${y + 4}Z`, c, { t: 2 });
    for (let x = 35; x < 70; x += 7.5) fio(`M${x} ${y - 3}L${x} ${y + 3}`, 1.8, OURO);
    } for (const x of [26, 42, 58]) p(`M${x} 66L${x + 16} 66L${x + 17} 88L${x - 1} 88Z`, x === 42 ? c : [58, 46, 74], { t: 2.4 });
    p('M28 60L72 60L72 68L28 68Z', [246, 236, 214]); p('M42 58L58 70M58 58L42 70', [246, 236, 214], { t: 0 });
    fio('M44 64L36 78M52 64L60 76', 3.4, [246, 236, 214]); man(circ(50, 27, 0), c); };
  D.corpo_lume = () => { const c = [66, 176, 124]; for (const s of [-1, 1]) for (const [a, l] of [[.2, 30], [.7, 32], [1.2, 28]]) { g.save();
    g.translate(50 + s * 18, 20); g.scale(s, 1); g.rotate(a); p(`M0 -4Q${l * .5} -13 ${l} 0Q${l * .5} 11 0 6Z`, [120, 206, 116], { t: 2.2 }); g.restore();
    } p(TRONCO, c); meia([20, 84, 90]); for (const [x, y, r] of [[34, 82, .5], [44, 86, .16], [56, 86, -.16], [66, 82, -.5]]) { g.save();
    g.translate(x, y - 12); g.rotate(r); p('M-9 0Q-10 14 0 24Q10 14 9 0Z', [100, 196, 112], { t: 2.2 }); fio('M0 2L0 18', 1.4, [210, 250, 190]); g.restore();
    } fio('M50 26Q42 44 50 66M50 34L60 28M49 44L38 38M50 54L62 50', 2.2, [196, 250, 184]); p('M28 62Q50 70 72 62L72 69Q50 77 28 69Z', [150, 100, 70]);
    gema([[50, 60], [56, 67], [50, 75], [44, 67]], [120, 255, 214], { br: 3, bx: 2, by: 2 }); };
  D.corpo_boreal = () => { const c = [96, 142, 214]; for (const s of [-1, 1]) {
    p(`M${50 + s * 16} 22Q${50 + s * 38} 24 ${50 + s * 42} 62L${50 + s * 26} 64L${50 + s * 20} 40Z`, [84, 126, 200]);
    p(`M${50 + s * 24} 58L${50 + s * 44} 56L${50 + s * 45} 68L${50 + s * 25} 70Z`, [248, 252, 255], { t: 2.2 });
    } p('M32 20L68 20L72 60L76 84Q50 92 24 84L28 60Z', c); man('M50 20L68 20L72 60L76 84Q64 88 50 88Z', [36, 50, 130], .38);
    p('M46 24L54 24L54 88L46 88Z', [248, 252, 255], { t: 2 }); for (const y of [44, 56, 68]) { fio(`M40 ${y}L60 ${y}`, 5, [29, 23, 52]);
    fio(`M40 ${y}L60 ${y}`, 2.8, [250, 214, 130]); } p('M20 24L28 14L36 16L42 9L50 15L58 9L64 16L72 14L80 24L74 34L66 32L60 40L50 34L40 40L34 32L26 34Z',
    [250, 252, 255]); fio('M32 22L36 28M50 20L50 28M68 22L64 28', 2, [156, 186, 232]); p('M22 80Q50 90 78 80L78 88Q50 98 22 88Z', [248, 252, 255], { t: 2.2 });
    };
  D.corpo_vapor = () => { for (const s of [-1, 1]) p(`M${50 + s * 16} 16L${50 + s * 38} 14L${50 + s * 44} 28L${50 + s * 38} 44L${50 + s * 22} 38Z`,
    [206, 116, 80]); p(TRONCO, LATAO); meia([140, 76, 46], .35); fio('M32 30L68 30M30 64L70 64', 2.2, [150, 92, 52]); p(circ(50, 47, 14), [206, 116, 80]);
    p(circ(50, 47, 9.6), CREME, { t: 2 }); for (const a of [-2.6, -2, -1.4, -.8,
    -.4]) fio(`M${50 + 6 * Math.cos(a)} ${47 + 6 * Math.sin(a)}L${50 + 8 * Math.cos(a)} ${47 + 8 * Math.sin(a)}`, 1.2, VISOR); fio('M50 47L55 41', 2.4, VERM);
    vara(24, 50, 24, 82, 5, [206, 116, 80]); vara(24, 82, 36, 84, 5, [206, 116, 80]);
    for (const [x, y] of [[36, 24], [64, 24], [35, 72], [65, 72], [74, 24], [26, 22]]) man(circ(x, y, 2.4), [255, 246, 200]);
    p('M34 70L66 70L68 86Q50 92 32 86Z', [120, 72, 62]); p('M44 68L56 68L56 80L44 80Z', OURO); };
  D.corpo_solar = () => { halo(50, 46, 50, [255, 220, 120], .55); p('M26 26Q12 60 16 92L84 92Q88 60 74 26Z', AZUL,
    { v: [[90, 140, 246], [40, 80, 200], [26, 40, 130]] }); p('M30 18L42 14Q50 24 58 14L70 18L74 36L70 66L50 80L30 66L26 36Z', [250, 246, 240]);
    man('M50 20Q55 19 58 14L70 18L74 36L70 66L50 80Z', [150, 150, 206], .36); fio('M31 19L42 15Q50 25 58 15L69 19M30 65L50 79L70 65', 3, OURO);
    for (const s of [-1, 1]) { p(`M${50 + s * 14} 16Q${50 + s * 30} 2 ${50 + s * 46} 20L${50 + s * 42} 38Q${50 + s * 28} 38 ${50 + s * 20} 32Z`,
    [252, 248, 240]); fio(`M${50 + s * 45} 21L${50 + s * 41} 37Q${50 + s * 28} 37 ${50 + s * 21} 32`, 3, OURO);
    } p(ponta(50, 46, 16, 12, .62), OURO, { ls: 1.6 }); man(circ(50, 46, 7), [255, 122, 60]); man(circ(47, 43, 2.4), [255, 246, 220]); };
  D.corpo_umbral = () => { const c = [92, 62, 150]; halo(50, 48, 50, [160, 80, 255], .75);
    for (const s of [-1, 1]) for (const [x, y] of [[30, 2], [44, 10], [48, 26]]) p(`M${50 + s * 16} 28L${50 + s * x} ${y}L${50 + s * 28} 40Z`, [120, 84, 190],
    { t: 2.4 }); p('M32 18L44 16L50 28L56 16L68 18L78 36L68 50L74 88L60 80L50 94L40 80L26 88L32 50L22 36Z', c,
    { v: [[130, 92, 200], [80, 54, 136], [34, 22, 66]] }); fio('M36 26L46 44L34 56M64 26L54 44L66 56M44 62L40 78M56 62L60 78', 2.4, [176, 130, 250], .85);
    gema([[50, 32], [60, 46], [50, 64], [40, 46]], [214, 90, 255], { br: 6, bx: 3, by: 5 }); luz(50, 47, 20, [220, 110, 255], .5, gC); };
  D.corpo_draconico = () => { const c = [222, 54, 58]; for (const s of [-1, 1]) {
    p(`M${50 + s * 16} 18Q${50 + s * 38} 18 ${50 + s * 46} 0Q${50 + s * 50} 28 ${50 + s * 38} 44L${50 + s * 20} 38Z`, c);
    p(`M${50 + s * 30} 20Q${50 + s * 40} 14 ${50 + s * 48} -4Q${50 + s * 52} 20 ${50 + s * 40} 28Z`, [248, 226, 186], { t: 2.2 }); } p(TRONCO, c); g.save();
    g.clip(cam(TRONCO)); for (let j = 0; j < 7; j++) for (let i = -4; i < 5; i++) { const x = 50 + i * 11 + (j & 1 ? 5.5 : 0), y = 22 + j * 10;
    fio(`M${x - 5.5} ${y}Q${x - 4} ${y + 9} ${x} ${y + 10}Q${x + 4} ${y + 9} ${x + 5.5} ${y}`, 1.8, [120, 14, 50]);
    fio(`M${x - 3} ${y + 1}Q${x - 2} ${y + 6} ${x} ${y + 7}`, 1.4, [255, 150, 120]); } g.restore(); meia([100, 6, 50], .3);
    p('M42 26L58 26L62 44L50 60L38 44Z', OURO); gema([[50, 30], [57, 41], [50, 54], [43, 41]], [255, 120, 50], { br: 4, bx: 2, by: 4 });
    p('M27 66Q50 76 73 66L73 74Q50 84 27 74Z', [92, 34, 50]); };
  D.corpo_astral = () => { const c = [206, 196, 255]; halo(50, 46, 54, [180, 160, 255], .9);
    p('M36 60Q22 84 14 96Q32 90 40 96Q50 86 60 96Q68 90 86 96Q78 84 64 60Z', [140, 120, 240], { v: [[190, 176, 255], [110, 92, 220], [70, 60, 170]] });
    p('M34 18L44 14Q50 24 56 14L66 18L72 36L64 62L50 70L36 62L28 36Z', [242, 238, 255]);
    man('M50 20Q54 19 56 14L66 18L72 36L64 62L50 70Z', [130, 120, 226], .4);
    for (const s of [-1, 1]) p(`M${50 + s * 24} 22L${50 + s * 48} 8L${50 + s * 44} 30L${50 + s * 30} 40Z`, c);
    fio('M35 19L44 15Q50 25 56 15L65 19M37 61L50 69L63 61', 2.8, OURO); p(ponta(50, 42, 14, 4, .4), [255, 236, 170], { ls: 0 });
    man(circ(50, 42, 4), [255, 255, 255]); fio('M28 82L40 76L52 84L66 74L74 86', 1.4, [255, 255, 255], .9);
    for (const [x, y, r] of [[28, 82, 4], [40, 76, 3], [52, 84, 4], [66, 74, 3], [74, 86, 4], [88, 46, 7], [12, 50, 6]]) estrela(x, y, r, [255, 255, 246]); };

  // botas: um par em três quartos, a de trás mais escura
  const par = (c, cano, o = {}) => { for (const [dx, dy, k] of [[-17, -7, 1], [6, 4, 0]]) { g.save(); g.translate(5 + dx * .9, 9 + dy * .9); g.scale(.9, .9);
    const q = k ? esc(c, .28) : c; if (o.antes) o.antes(q, k); p(o.forma || 'M34 14L58 14L57 56Q76 60 84 74L84 84L34 84L36 58Z', q);
    p('M33 82L85 82L85 90L33 90Z', o.sola || [86, 58, 66], { t: 2.4, ls: 1 }); cano(q, k); g.restore(); } };
  D.botas_couro = () => par([182, 118, 78], q => { p('M31 12L61 12L60 25L32 25Z', cla(q, .2));
    for (const y of [40, 56]) { p(`M35 ${y - 4}L58 ${y - 4}L58 ${y + 4}L35 ${y + 4}Z`, [112, 68, 56], { t: 2 });
    p(`M43 ${y - 5}L52 ${y - 5}L52 ${y + 5}L43 ${y + 5}Z`, OURO, { t: 1.8, ls: 1 }); } });
  D.botas_ferro = () => par([196, 204, 224], q => { p('M30 10L62 10L60 24L46 32L33 24Z', cla(q, .2)); fio('M46 34L46 56', 2.2, [246, 250, 255]);
    for (const [a, b] of [['M37 58L58 58Q68 60 74 66', 0], ['M36 68L78 70', 0]]) fio(a, 2.6, [90, 98, 140]); man(circ(46, 20, 2.6), [110, 118, 154]); },
    { sola: [96, 104, 140] });
  D.botas_mago = () => par([74, 92, 206], q => { p('M30 14Q46 6 62 14L60 26Q46 20 32 26Z', OURO); man(ponta(46, 42, 7, 5, .45), [255, 232, 150]); },
    { forma: 'M35 14L58 14L57 54Q74 58 82 66Q92 62 90 52Q100 66 88 80L84 84L34 84L36 58Z', sola: [56, 46, 92] });
  D.botas_ronin = () => par([58, 46, 74], q => { for (const y of [24, 36, 48]) p(`M34 ${y - 5}L59 ${y - 5}L58 ${y + 4}L35 ${y + 4}Z`,
    y === 36 ? [246, 236, 214] : VERM, { t: 2 }); fio('M44 62L56 84M66 62L50 84', 4, [29, 23, 52]); fio('M44 62L56 84M66 62L50 84', 2.2, [230, 196, 130]); },
    { sola: [214, 172, 108] });
  D.botas_lume = () => par([66, 176, 124], q => { for (const [x, r] of [[36, -.5], [46, 0], [56, .5]]) { g.save(); g.translate(x, 24); g.rotate(r);
    p('M-8 0Q-10 -14 0 -24Q10 -14 8 0Q0 5 -8 0Z', [130, 214, 120], { t: 2.2 }); fio('M0 -2L0 -16', 1.4, [226, 255, 200]); g.restore();
    } fio('M46 32Q42 48 52 62Q62 70 76 74M48 46L56 42M54 64L58 58', 2, [196, 250, 184]); }, { sola: [130, 88, 66] });
  D.botas_boreal = () => par([96, 142, 214], q => { p('M26 18L32 8L38 13L46 5L54 13L60 8L66 18L62 30L54 26L46 33L38 26L30 30Z', [250, 252, 255]);
    fio('M40 40L54 50M54 40L40 50M42 54L56 62', 2.4, [250, 214, 130]); p('M33 76L85 76L86 85L32 85Z', [250, 252, 255], { t: 2.2 }); },
    { sola: [84, 92, 140] });
  D.botas_vapor = () => par(LATAO, q => { p('M30 10L62 10L60 22L32 22Z', [206, 116, 80]); vara(62, 26, 66, 58, 5, [190, 198, 218]);
    man(circ(62, 26, 4), VISOR); man(circ(66, 58, 4), VISOR); p(circ(47, 40, 7.6), [206, 116, 80], { t: 2 }); man(circ(47, 40, 3.6), [120, 236, 246]);
    fio('M36 64Q58 62 74 70', 2.4, [150, 92, 52]); for (const [x, y] of [[40, 72], [54, 72], [68, 75]]) man(circ(x, y, 2.2), [255, 246, 200]); },
    { sola: [96, 74, 88] });
  D.botas_solar = () => { halo(54, 54, 48, [255, 220, 120], .45); par([250, 246, 240],
    q => { p('M28 8L46 18L64 8L60 26L46 34L32 26Z', OURO); p(ponta(47, 46, 9, 8, .56), OURO, { t: 2, ls: 0 }); man(circ(47, 46, 3), [255, 122, 60]);
    fio('M37 62Q58 60 78 72', 3, OURO); p('M66 66L86 74L86 82L70 82Z', OURO, { t: 2, ls: 1 }); }, { sola: [66, 92, 190] }); };
  D.botas_umbral = () => { halo(52, 54, 48, [160, 80, 255], .65); par([92, 62, 150],
    q => { p('M26 24L30 4L40 16L46 0L54 16L64 4L64 26L46 34Z', cla(q, .18)); man('M46 38L52 48L46 60L40 48Z', [230, 120, 255]);
    fio('M58 62L70 70M50 66L62 78', 2.2, [176, 130, 250]); }, { forma: 'M34 14L58 14L57 56Q76 58 96 78L84 78L86 84L34 84L36 58Z', sola: [46, 32, 84] }); };
  D.botas_draconico = () => par([222, 54, 58], q => { p('M28 22Q30 8 24 0Q36 4 46 12Q56 4 68 0Q62 8 64 22L46 32Z', [92, 34, 50]); g.save();
    g.clip(cam('M34 30L58 30L57 56Q76 60 84 74L34 74L36 58Z')); for (let j = 0; j < 5; j++) for (let i = 0; i < 6;
    i++) { const x = 36 + i * 10 + (j & 1 ? 5 : 0), y = 30 + j * 9; fio(`M${x - 5} ${y}Q${x} ${y + 12} ${x + 5} ${y}`, 1.8, [120, 14, 50]); } g.restore();
    for (const x of [68, 77, 86]) p(`M${x - 5} 76Q${x + 6} 74 ${x + 8} 88Q${x} 88 ${x - 5} 84Z`, [255, 246, 220], { t: 2, ls: 1 }); });
  D.botas_astral = () => { halo(52, 50, 52, [180, 160, 255], .85); par([236, 230, 255],
    (q, k) => { p('M30 10L46 20L62 10L60 24L46 34L32 24Z', OURO, { t: 2.2 }); p(ponta(47, 48, 9, 4, .4), [255, 236, 170], { t: 2, ls: 0 });
    fio('M38 64Q58 62 78 73', 2.4, [150, 134, 240]); }, { sola: [130, 112, 230],
    antes: (q, k) => { for (const [y, l] of [[34, 20], [42, 26], [50, 20]]) p(`M38 ${y + 12}Q${36 - l * .5} ${y + 8} ${34 - l} ${y - 10}Q${34} ${y - 6} 40 ${y + 4}Z`, [206, 196, 255], { t: 2.2 }); } }); estrela(84, 40, 8); estrela(18, 84, 5); };

  // ============================ acessórios ============================
  const capaD = 'M36 14Q50 22 64 14Q70 40 88 82Q76 92 66 84Q58 94 50 86Q42 94 34 84Q24 92 12 82Q30 40 36 14Z';
  const dobras = (c, a = .5) => { for (const d of ['M42 24Q38 56 34 84', 'M58 24Q62 56 66 84', 'M50 24L50 86']) fio(d, 2.6, c, a); };
  D.capa_viajante = () => { p('M34 16Q50 24 66 16Q70 40 84 72L78 84L70 78L64 90L54 82L46 92L38 82L28 88L22 76L16 72Q30 40 34 16Z', [98, 130, 172]);
    dobras([50, 66, 110]); p('M62 62L72 60L74 72L64 74Z', [206, 160, 110], { t: 2 }); fio('M60 62L58 66M60 70L64 77', 2, [250, 236, 200]);
    p('M30 18Q50 6 70 18Q74 30 62 32Q50 38 38 32Q26 30 30 18Z', [130, 160, 200]); p(circ(50, 29, 5.4), [214, 160, 90]); };
  D.capa_real = () => { p(capaD, AZUL); dobras([24, 44, 130]); for (const [x, y] of [[32, 64], [50, 58], [68, 64], [42, 74], [59, 74]]) man(ponta(x, y, 5.4, 4,
    .4), [255, 220, 120]); fio('M13 82Q24 92 34 84Q42 94 50 86Q58 94 66 84Q76 92 87 82', 4.4, OURO);
    p('M26 20Q36 6 50 12Q64 6 74 20Q78 32 62 34Q50 28 38 34Q22 32 26 20Z', [252, 250, 252]);
    for (const [x, y] of [[34, 22], [44, 18], [57, 18], [67, 23], [38, 28], [62, 28]]) man(circ(x, y, 1.9, 2.6), [46, 36, 66]);
    p(ponta(50, 30, 9, 8, .6), OURO); man(circ(50, 30, 3.4), VERM); };
  D.capa_sombra = () => { halo(50, 54, 50, [130, 80, 230], .65); p('M34 14L44 24L50 16L56 24L66 14Q74 44 92 70L80 74L84 90L70 80L62 96L50 82L38 96L30 80L16 90L20 74L8 70Q26 44 34 14Z', [62, 42, 112], { v: [[110, 78, 180], [58, 40, 106], [26, 16, 54]] }); dobras([160, 120, 240], .5); for (const [x, y, r] of [[34, 56, 3], [64, 48, 4], [52, 70, 3], [28, 70, 2.4], [72, 68, 3]]) estrela(x, y, r + 1.6, [230, 214, 255], .95); fio('M40 34A12 12 0 1 0 58 42A10 10 0 1 1 40 34', 2.4, [240, 226, 160]); };
  D.asas_veu = () => { const c = [160, 210, 255]; halo(50, 46, 54, c, .9);
    for (const s of [-1, 1]) { for (const [a, b, l] of [[-34, 6, 1], [-14, 8, .96], [8, 9, .84], [30, 9, .68]]) { const X = 50 + s * 46 * l, Y = 46 + a * .95;
    p(`M${50 + s * 4} 48Q${50 + s * 24 * l} ${Y - 14} ${X} ${Y - 6}Q${50 + s * 34 * l} ${Y + b + 6} ${50 + s * 4} 58Z`, c,
    { t: 2.4, v: [[250, 255, 255], [150, 206, 255], [140, 120, 250]], g: [50, 10, 50 + s * 40, 80] }); } } orbe(50, 52, 8, [150, 130, 255], { h: 0 });
    for (const [x, y, r] of [[14, 14, 7], [86, 16, 7], [30, 86, 5], [72, 84, 6]]) estrela(x, y, r); };
  // anel: aro em elipse e pedra com engaste próprio
  const anel = (metal, dentro) => { fio('M22 60A28 26 0 1 0 78 60A28 26 0 1 0 22 60', 13, [29, 23, 52]);
    fio('M22 60A28 26 0 1 0 78 60A28 26 0 1 0 22 60', 9.6, metal); fio('M23 50A28 26 0 0 1 50 34', 3, cla(metal, .75));
    fio('M76 68A28 26 0 0 1 46 86', 3, esc(metal, .5)); dentro(); };
  D.anel_vida = () => { halo(50, 28, 34, [255, 90, 130], .7); anel(OURO,
    () => { p('M50 46Q26 30 34 16Q42 8 50 18Q58 8 66 16Q74 30 50 46Z', [255, 74, 112],
    { v: [[255, 190, 200], [255, 70, 110], [170, 20, 80]], g: [40, 10, 60, 46] }); man(circ(41, 20, 4, 3), [255, 255, 255], .95); }); };
  D.anel_mana = () => { halo(50, 28, 34, [90, 150, 255], .7); anel([212, 222, 242],
    () => { p('M50 4Q68 26 66 34Q62 48 50 48Q38 48 34 34Q32 26 50 4Z', [80, 140, 255],
    { v: [[200, 230, 255], [80, 140, 255], [30, 50, 190]], g: [40, 6, 60, 48] }); man(circ(43, 32, 3.4, 5), [255, 255, 255], .95); }); };
  D.anel_furia = () => { halo(50, 26, 38, [255, 120, 40], .8); anel([120, 80, 92],
    () => { for (const s of [-1, 1]) p(`M${50 + s * 8} 42L${50 + s * 28} 30L${50 + s * 20} 46Z`, [120, 80, 92], { t: 2.4 });
    p('M50 48Q30 42 34 26Q38 30 41 28Q40 14 52 2Q52 14 60 18Q70 28 66 38Q60 48 50 48Z', [255, 130, 40],
    { v: [[255, 230, 120], [255, 130, 40], [214, 40, 50]], g: [46, 6, 54, 48] }); man('M50 46Q42 40 48 26Q50 34 55 34Q58 42 50 46Z', [255, 246, 190]); }); };
  D.anel_eter = () => { halo(50, 26, 42, [190, 130, 255], .9); anel([240, 232, 255],
    () => { gema([[50, 0], [64, 16], [60, 38], [50, 50], [40, 38], [36, 16]], [184, 120, 255], { br: 7, bx: 5, by: 10 });
    for (const s of [-1, 1]) p(`M${50 + s * 10} 46Q${50 + s * 24} 40 ${50 + s * 22} 24Q${50 + s * 32} 42 ${50 + s * 16} 52Z`, OURO, { t: 2.2 }); });
    estrela(80, 18, 6); };
  const colar = c => { fio('M20 8Q22 44 50 50Q78 44 80 8', 6, [29, 23, 52]); fio('M20 8Q22 44 50 50Q78 44 80 8', 3, c); };
  D.amuleto_guia = () => { colar([206, 160, 96]); p(circ(50, 66, 25), OURO); p(circ(50, 66, 18), [252, 244, 220], { t: 2 });
    p('M50 50L56 66L50 82L44 66Z', VERM, { t: 2, ls: 0 }); man('M44 66L50 82L56 66Z', [90, 100, 160]); man(circ(50, 66, 2.8), OURO);
    for (const a of [0, 1.57, 3.14, 4.71]) man(circ(50 + 21.5 * Math.cos(a), 66 + 21.5 * Math.sin(a), 2), [150, 92, 40]); estrela(66, 48, 7); };
  D.amuleto_nerine = () => { const c = [120, 216, 255]; halo(50, 62, 46, c, .9); colar([226, 234, 250]);
    for (const s of [-1, 1]) p(`M${50 + s * 8} 50Q${50 + s * 34} 46 ${50 + s * 34} 72Q${50 + s * 26} 60 ${50 + s * 14} 66Z`, [240, 244, 255], { t: 2.4 });
    p('M50 38Q72 64 68 76Q64 94 50 94Q36 94 32 76Q28 64 50 38Z', c, { v: [[245, 255, 255], [130, 220, 255], [90, 110, 240]], g: [42, 40, 58, 94] });
    man(circ(42, 74, 4, 7), [255, 255, 255], .95); estrela(56, 66, 8); };

  // ============================ comidas ============================
  D.maca = () => { p('M50 30Q30 18 18 36Q10 58 26 80Q38 94 50 86Q62 94 74 80Q90 58 82 36Q70 18 50 30Z', [238, 54, 64],
    { v: [[255, 130, 110], [236, 50, 62], [150, 16, 60]] }); fio('M50 32Q48 18 56 8', 6, [29, 23, 52]); fio('M50 32Q48 18 56 8', 3.2, [150, 96, 66]);
    p('M55 20Q66 4 86 12Q78 28 55 20Z', [120, 206, 92]); man('M24 50Q24 36 36 34Q30 44 30 58Q24 58 24 50Z', [255, 255, 255], .85); };
  D.pao = () => { p('M10 60Q8 34 34 28Q66 20 84 34Q96 48 88 64Q82 78 48 82Q14 82 10 60Z', [226, 160, 84],
    { v: [[255, 214, 136], [226, 156, 80], [158, 86, 50]] }); for (const x of [30, 48, 66]) {
    p(`M${x - 6} ${64 - (x - 30) * .06}Q${x - 2} 44 ${x + 10} 36Q${x + 12} 50 ${x + 4} ${64 - (x - 30) * .06}Z`, [255, 236, 190], { t: 0, ls: 1.4, s: .4 });
    } fio('M28 23Q22 16 28 10M50 19Q44 12 50 6M70 23Q64 16 70 10', 3.4, [255, 255, 255], .75, gC); };
  D.onigiri = () => { p('M50 12Q60 12 68 26L88 64Q94 84 76 86L24 86Q6 84 12 64L32 26Q40 12 50 12Z', [252, 252, 255], { s: .42 });
    for (const [x, y, a] of [[40, 32, .4], [56, 28, 1], [30, 54, 2], [68, 50, .2], [48, 44, 1.6], [76, 70, .8],
    [22, 72, 1.2]]) fio(`M${x} ${y}l${4 * Math.cos(a)} ${4 * Math.sin(a)}`, 2.6, [206, 214, 236]);
    p('M34 58L66 58L68 87L32 87Z', [40, 62, 60], { v: [[70, 100, 84], [32, 50, 54]] }); p(circ(50, 40, 6), [240, 90, 90], { t: 0, ls: 1.4 }); };
  D.carne_assada = () => { vara(72, 74, 90, 92, 8, [252, 244, 226]); p(circ(88, 84, 5.4) + circ(83, 90, 5.4), [252, 244, 226]);
    man(circ(86, 87, 5), [252, 244, 226]); p('M16 44Q14 16 44 12Q74 10 82 40Q86 66 74 76Q58 86 38 76Q18 66 16 44Z', [186, 96, 60],
    { v: [[236, 156, 92], [180, 88, 56], [108, 42, 44]] }); fio('M30 28Q24 38 26 50M42 22Q34 36 38 56M56 22Q48 38 52 62', 3.4, [104, 44, 44], .8);
    man('M56 20Q70 22 74 38Q66 30 56 28Z', [255, 232, 180], .85); };
  D.ramen = () => { p('M8 46L92 46Q90 76 66 86L34 86Q10 76 8 46Z', [214, 54, 62], { v: [[244, 100, 90], [210, 48, 60], [130, 20, 60]] });
    fio('M14 60Q22 54 30 60Q38 66 46 60Q54 54 62 60Q70 66 78 60Q84 56 87 58', 3, [255, 240, 214]);
    p('M8 46A42 13 0 1 1 92 46A42 13 0 1 1 8 46Z', [250, 240, 224], { ls: 1.6 });
    p('M14 46A36 9.6 0 1 1 86 46A36 9.6 0 1 1 14 46Z', [242, 170, 84], { t: 0, ls: 0 });
    for (const d of ['M22 47Q34 40 46 48Q56 54 66 47', 'M26 51Q38 45 50 52', 'M44 42Q58 40 70 46']) { fio(d, 4, [206, 130, 60]); fio(d, 2.4, [255, 232, 150]);
    } p(circ(34, 40, 10, 8), [255, 255, 255], { t: 2.2, ls: 1 }); man(circ(34, 40, 5, 4), [255, 170, 50]);
    p(circ(62, 38, 9, 6.4), [255, 214, 214], { t: 2.2, ls: 1 }); fio('M58 38Q62 34 66 38Q64 42 61 40', 1.8, [240, 80, 130]);
    p('M72 24L84 26L82 46L72 46Z', [50, 76, 70], { t: 2.2 }); vara(40, 8, 58, 38, 3, [190, 110, 70]); vara(49, 6, 64, 36, 3, [190, 110, 70]);
    fio('M20 26Q14 18 20 10M76 18Q70 12 76 6', 3.6, [255, 255, 255], .8, gC); };
  D.torta_frutas = () => { p('M12 52L88 52L80 82Q50 90 20 82Z', [228, 164, 92]);
    for (let x = 20; x < 84; x += 9) fio(`M${x} 56L${x + (50 - x) * .12} 82`, 2.4, [168, 98, 56]);
    p('M8 48A42 17 0 1 1 92 48A42 17 0 1 1 8 48Z', [246, 192, 116]); p('M16 47A34 12 0 1 1 84 47A34 12 0 1 1 16 47Z', [255, 236, 190], { t: 0, ls: 1 });
    for (const [x, y, r, c] of [[30, 44, 8, [240, 60, 80]], [46, 38, 7.6, [90, 90, 220]], [62, 40, 8, [240, 60, 80]], [38, 53, 7, [255, 190, 60]],
    [54, 53, 8, [240, 60, 80]], [70, 50, 7, [90, 90, 220]]]) { p(circ(x, y, r, r * .9), c, { t: 2, ls: 1.4 });
    man(circ(x - 2.4, y - 3, 2.2, 1.5), [255, 255, 255], .95); } p('M44 36Q46 20 58 18Q60 30 50 36Z', [110, 206, 110], { t: 2.2 }); };
  D.peixe_assado = () => cruz(() => { fio('M0 -60L0 62', 6.4, [29, 23, 52]); fio('M0 -60L0 62', 3.6, [226, 180, 120]);
    p('M0 -44Q20 -30 19 -2Q16 22 4 30L16 46L0 40L-16 46L-4 30Q-16 22 -19 -2Q-20 -30 0 -44Z', [236, 160, 104],
    { g: [-18, -40, 18, 40], v: [[255, 216, 150], [232, 150, 94], [164, 80, 60]] });
    for (const y of [-18, -4, 10]) fio(`M-13 ${y + 5}Q0 ${y - 3} 13 ${y + 5}`, 3.2, [122, 54, 48]); man(circ(-7, -29, 3.4), [255, 255, 255]);
    man(circ(-7, -29, 1.7), [40, 26, 50]); fio('M-14 -20Q0 -14 14 -20', 1.8, [150, 74, 56]); });
  D.carne_crua = () => { p('M14 52Q10 24 38 18Q58 12 74 24Q92 38 86 62Q78 86 50 82Q20 82 14 52Z', [232, 92, 104],
    { v: [[255, 160, 160], [230, 84, 100], [160, 30, 74]] }); fio('M15 50Q12 26 38 20Q58 14 73 26Q90 40 84 62', 6, [255, 236, 226]);
    for (const d of ['M34 40Q46 34 56 44Q64 52 74 48', 'M28 58Q42 52 52 62Q58 68 68 66']) fio(d, 3, [255, 206, 206]);
    p(circ(38, 52, 8, 7), [255, 246, 236], { t: 2 }); man(circ(38, 52, 3.4, 3), [232, 150, 140]); };
  D.dango = () => cruz(() => { fio('M0 -60L0 62', 7, [29, 23, 52]); fio('M0 -60L0 62', 4, [232, 192, 132]);
    for (const [y, c] of [[-38, [255, 160, 190]], [-12, [255, 250, 236]], [14, [160, 214, 120]]]) {
    p(circ(0, y, 15.500), c, { g: [-12, y - 12, 12, y + 14], v: [cla(c, .5), c, esc(c, .34)] }); man(circ(-6, y - 6, 4.4, 3), [255, 255, 255], .9); } });

  // ============================ poções ============================
  // frasco: d = vidro, nível do líquido, rolha; bolhas e brilho
  const frasco = (d, c, nivel, o = {}) => { halo(50, 60, 46, c, o.a ?? .6); p(d, [214, 232, 250], { v: [[244, 252, 255], [190, 214, 244]], ls: 1.6 });
    g.save(); g.clip(cam(d)); const z = g.createLinearGradient(0, nivel, 0, 94); z.addColorStop(0, css(cla(c, .45))); z.addColorStop(.35, css(c));
    z.addColorStop(1, css(esc(c, .42))); g.fillStyle = z; g.beginPath(); g.moveTo(0, nivel + 2); g.quadraticCurveTo(28, nivel - 5, 50, nivel + 1);
    g.quadraticCurveTo(74, nivel + 7, 100, nivel); g.lineTo(100, 100); g.lineTo(0, 100); g.fill();
    fio(`M0 ${nivel + 2}Q28 ${nivel - 5} 50 ${nivel + 1}Q74 ${nivel + 7} 100 ${nivel}`, 2.4, cla(c, .8));
    for (const [x, y, r] of o.bolhas || [[42, 70, 4], [58, 62, 3], [52, 80, 2.6], [64, 74, 3.4]]) { man(circ(x, y, r), cla(c, .6), .8);
    man(circ(x - r * .3, y - r * .3, r * .4), [255, 255, 255]); } g.restore();
    if (o.reflexo !== 0) man(o.reflexo || 'M28 60Q28 48 38 44Q34 56 36 72Q28 70 28 60Z', [255, 255, 255], .85); };
  const rolha = (x, y, w, h, c = [206, 150, 100]) => p(`M${x - w} ${y}L${x + w} ${y}L${x + w * .86} ${y + h}L${x - w * .86} ${y + h}Z`, c);
  const REDONDO = 'M42 14L58 14L58 34Q80 42 80 64Q78 90 50 90Q22 90 20 64Q20 42 42 34Z';
  const ELIXIR = 'M43 16L57 16L57 30L72 44L78 66L66 88L34 88L22 66L28 44L43 30Z';
  D.pocao_vida = () => { rolha(50, 6, 9, 14); frasco(REDONDO, [255, 60, 84], 50); p('M38 26L62 26L62 34L38 34Z', OURO, { t: 2.2 });
    man('M50 74Q40 66 43 60Q47 56 50 61Q53 56 57 60Q60 66 50 74Z', [255, 236, 236], .95); };
  D.pocao_mana = () => { rolha(50, 6, 9, 14); frasco(REDONDO, [70, 130, 255], 50); p('M38 26L62 26L62 34L38 34Z', [212, 222, 242], { t: 2.2 });
    man('M50 56Q58 66 56 71Q54 76 50 76Q46 76 44 71Q42 66 50 56Z', [236, 246, 255], .95); };
  const elixir = (c, joia) => { frasco(ELIXIR, c, 40, { a: .9, bolhas: [[40, 60, 4], [60, 54, 3], [52, 76, 3], [64, 70, 4], [36, 74, 2.4]] });
    fio('M28 44L50 52L72 44M22 66L50 70L78 66M50 52L50 88', 1.4, [255, 255, 255], .6); p('M36 24L64 24L68 33L32 33Z', OURO);
    for (const s of [-1, 1]) p(`M${50 + s * 24} 46Q${50 + s * 42} 50 ${50 + s * 34} 74Q${50 + s * 30} 62 ${50 + s * 27} 62Z`, OURO, { t: 2.2 });
    gema([[50, 0], [60, 10], [50, 24], [40, 10]], joia, { br: 5, bx: 2, by: 4 }); estrela(72, 30, 7); estrela(24, 84, 5); };
  D.pocao_vida_g = () => elixir([255, 40, 74], [255, 110, 130]);
  D.pocao_mana_g = () => elixir([44, 104, 255], [120, 200, 255]);
  D.pocao_forca = () => { rolha(50, 4, 11, 14); frasco('M38 14L62 14L62 26L80 34L84 80Q84 88 76 88L24 88Q16 88 16 80L20 34L38 26Z', [255, 140, 40], 42,
    { reflexo: 'M24 44L32 40L32 78L24 80Z' }); for (const y of [62, 76]) p(`M50 ${y - 14}L68 ${y}L68 ${y + 9}L50 ${y - 4}L32 ${y + 9}L32 ${y}Z`,
    [255, 246, 214], { t: 2, ls: 1.4 }); fio('M20 34L38 27M80 34L62 27', 2.4, VERM); };
  D.pocao_pedra = () => { rolha(50, 6, 10, 12, [130, 136, 160]); frasco('M40 14L60 14L60 30L82 48L80 76L62 90L38 90L20 76L18 48L40 30Z', [170, 180, 200], 46,
    { a: .45 }); gema([[40, 54], [60, 54], [68, 66], [60, 80], [40, 80], [32, 66]], [150, 158, 182], { br: 5 }); fio('M36 26L64 26', 5, [29, 23, 52]);
    fio('M36 26L64 26', 2.8, [110, 190, 100]); };
  D.pocao_vento = () => { rolha(50, 2, 7, 12); frasco('M44 10L56 10L56 36Q70 42 70 64Q70 90 50 92Q30 90 30 64Q30 42 44 36Z', [120, 246, 200], 34,
    { reflexo: 'M36 62Q36 52 42 48Q40 60 42 76Q36 72 36 62Z', bolhas: [[56, 80, 3]] });
    fio('M38 66Q48 58 58 64Q64 70 56 74Q50 74 52 69', 3, [255, 255, 255], .95);
    for (const d of ['M74 40Q90 34 88 24Q82 18 78 26', 'M26 74Q8 76 8 64Q12 56 18 62', 'M76 76Q92 78 94 68']) { fio(d, 5.4, [29, 23, 52], 1, gC);
    fio(d, 2.8, [200, 255, 234], 1, gC); } p('M43 20L57 20L57 26L43 26Z', [130, 214, 120], { t: 2 }); };

  // ============================ especiais e missão ============================
  D.planador = () => { p('M6 44Q30 8 50 10Q70 8 94 44Q72 36 50 46Q28 36 6 44Z', [250, 236, 200]); man('M50 10Q70 8 94 44Q72 36 50 46Z', [214, 120, 80], .85);
    fio('M50 10L50 46M28 20Q26 32 26 39M72 20Q74 32 74 39', 2.2, [150, 96, 66]); fio('M6 44L50 78L94 44M26 39L50 78L74 39', 2, [29, 23, 52]);
    vara(32, 78, 68, 78, 6, MAD); p('M44 72L56 72L58 86L42 86Z', [186, 96, 62]); estrela(30, 24, 6); };
  D.chave_moto = () => cruz(() => { p(dentes(0, -34, 23, 9, .22) + circ(0, -34, 9), [222, 150, 84]); g.globalCompositeOperation = 'destination-out';
    man(circ(0, -34, 8.4), [0, 0, 0]); g.globalCompositeOperation = 'source-over'; fio(circ(0, -34, 8.4), 2.6, [29, 23, 52]);
    vara(0, -10, 0, 54, 8, LATAO, { cap: 'butt' }); for (const [y, l] of [[32, 15], [44, 19]]) p(`M3 ${y}L${l} ${y}L${l} ${y + 8}L3 ${y + 8}Z`, LATAO);
    p('M-8 -12L8 -12L8 -4L-8 -4Z', [150, 84, 62]); }, .9, -2, 3);
  D.apito_grifo = () => { fio('M30 40Q10 20 26 8Q46 2 50 22', 4.6, [29, 23, 52]); fio('M30 40Q10 20 26 8Q46 2 50 22', 2.4, [170, 90, 70]);
    p('M20 40L70 34Q90 36 90 56Q88 78 66 78Q48 78 46 60L20 58Z', [252, 222, 150], { v: [[255, 246, 210], [246, 204, 120], [180, 118, 60]] });
    man('M46 37L58 35.500L58 46L46 47Z', VISOR); p(circ(68, 57, 10), [250, 246, 236], { t: 2.2 });
    p('M62 52Q70 48 76 55Q74 58 71 58Q72 62 67 63Q61 60 62 52Z', [226, 150, 60], { t: 0, ls: 0 }); p('M44 14Q62 4 76 14Q64 28 50 22Z', [255, 250, 236]);
    fio('M48 19Q60 14 72 14', 1.6, [206, 170, 110]); for (const d of ['M8 42Q2 49 8 56', 'M14 45Q10 49 14 53']) fio(d, 2.8, [255, 246, 200], .95, gC); };
  D.chave_aeronave = () => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
    vara(50 + 12 * Math.cos(a), 50 + 12 * Math.sin(a), 50 + 44 * Math.cos(a), 50 + 44 * Math.sin(a), 6, [186, 116, 74]);
    } fio(circ(50, 50, 27), 13, [29, 23, 52]); fio(circ(50, 50, 27), 9.6, [226, 172, 86]); fio('M27 40A27 27 0 0 1 46 23.500', 3, [255, 246, 206]);
    fio('M74 60A27 27 0 0 1 54 77', 3, [150, 86, 50]); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
    man(circ(50 + 27 * Math.cos(a), 50 + 27 * Math.sin(a), 2.4), [140, 76, 46]); } p(circ(50, 50, 13), OURO);
    gema([[50, 41], [58, 50], [50, 59], [42, 50]], [90, 210, 250], { br: 4, bx: 2, by: 3 }); };
  D.chave_mecha = () => { const c = [96, 224, 240]; halo(50, 50, 52, c, .9);
    for (const a of [.52, 2.62, 4.71]) { g.save(); g.translate(50, 50); g.rotate(a); p('M24 -12L44 -8L44 8L24 12Z', [130, 138, 170]);
    man('M32 -4L40 -3L40 3L32 4Z', c); g.restore(); } p(circ(50, 50, 31), [186, 196, 220]); p(circ(50, 50, 22), [40, 60, 120], { t: 2.2 });
    for (const [r, w, a] of [[17, 5, .4], [17, 2.4, 1], [9, 2, .9]]) fio(circ(50, 50, r), w, c, a); luz(50, 50, 17, c, 1);
    for (let i = 0; i < 6; i++) man(circ(50 + 26.500 * Math.cos(i * 1.047), 50 + 26.500 * Math.sin(i * 1.047), 2.4), [70, 78, 116]); estrela(50, 50, 13); };
  D.sino_dragao = () => { halo(50, 54, 50, [255, 110, 60], .7); p('M38 18Q30 2 42 4Q46 10 50 4Q54 10 58 4Q70 2 62 18Z', [222, 54, 58]);
    p('M50 14Q74 18 74 50Q76 68 88 78L12 78Q24 68 26 50Q26 18 50 14Z', OURO, { v: [[255, 244, 180], [250, 192, 70], [180, 96, 44]] });
    fio('M27 50Q50 58 73 50M19 72L81 72', 3, [170, 90, 40]); p('M40 36Q34 28 38 24Q44 26 50 32Q56 26 62 24Q66 28 60 36Q62 44 50 50Q38 44 40 36Z',
    [222, 54, 58], { t: 2.2 }); man(circ(45, 38, 1.9), [255, 240, 160]); man(circ(55, 38, 1.9), [255, 240, 160]); p(circ(50, 85, 8.6), [214, 120, 60]);
    for (const d of ['M4 48Q-2 58 4 68', 'M96 48Q102 58 96 68']) fio(d, 3, [255, 226, 150], .9, gC); };
  // selo de reino: disco de sete lados com aro de ouro, joia de fundo e brasão
  const selo = (c, brasao) => { halo(50, 50, 52, c, .85); let d = ''; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 - 1.5708;
    d += (i ? 'L' : 'M') + (50 + 45 * Math.cos(a)).toFixed(2) + ' ' + (51 + 45 * Math.sin(a)).toFixed(2); } p(d + 'Z', OURO);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 - 1.5708; man(circ(50 + 38 * Math.cos(a), 51 + 38 * Math.sin(a), 2.8), [255, 252, 220]);
    } p(circ(50, 51, 30), c, { v: [cla(c, .4), c, esc(c, .5)] }); fio(circ(50, 51, 26), 1.4, [255, 255, 255], .55); brasao(); estrela(28, 24, 9); };
  D.selo_solaria = () => selo([54, 108, 226], () => { p(ponta(50, 51, 22, 12, .62), OURO, { ls: 1 }); man(circ(50, 51, 9), [255, 246, 200]);
    p('M47.500 34L50 28L52.500 34L52.500 60L58 60L58 64L42 64L42 60L47.500 60Z', [240, 246, 255], { t: 2, ls: 0 }); fio('M50 65L50 71', 3.4, VERM); });
  D.selo_hana = () => selo([236, 84, 128], () => { for (let i = 0; i < 5; i++) { g.save(); g.translate(50, 51); g.rotate(i / 5 * 6.2832);
    p('M0 -3Q-12 -12 -7 -21L0 -17L7 -21Q12 -12 0 -3Z', [255, 220, 234], { t: 2, ls: 1 }); g.restore(); } man(circ(50, 51, 4), [255, 210, 90]); });
  D.selo_sylva = () => selo([40, 150, 100], () => { p('M50 72Q46 60 50 50Q28 54 30 34Q42 32 50 44Q58 32 70 34Q72 54 50 50Q54 60 50 72Z', [226, 250, 170],
    { t: 2.2, ls: 1.4 }); p('M50 46Q40 34 50 24Q60 34 50 46Z', [250, 255, 220], { t: 2.2, ls: 1 }); });
  D.selo_nivea = () => selo([90, 160, 240], () => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
    for (const [w, k] of [[6.4, INK], [3.6, '#ffffff']]) { g.lineWidth = w; g.strokeStyle = k; g.beginPath(); g.moveTo(50 - 21 * c, 51 - 21 * s);
    g.lineTo(50 + 21 * c, 51 + 21 * s); for (const z of [-1, 1]) for (const q of [-1, 1]) { g.moveTo(50 + z * 13 * c, 51 + z * 13 * s);
    g.lineTo(50 + z * (13 * c + 8 * Math.cos(a + q * .95)), 51 + z * (13 * s + 8 * Math.sin(a + q * .95))); } g.stroke(); } } });
  D.selo_forja = () => selo([204, 108, 52], () => { p(dentes(50, 51, 21, 8, .24, .2), LATAO, { t: 2.2 }); man(circ(50, 51, 11), [96, 44, 44]);
    p('M38 40L54 36L58 46L42 50Z', ACO, { t: 2.2, ls: 1.4 }); vara(49, 48, 56, 68, 3.6, [120, 70, 60]); });
  D.selo_miragem = () => selo([30, 146, 160], () => { p('M58 30Q34 28 32 50Q34 72 58 70Q44 62 44 50Q44 38 58 30Z', OURO, { t: 2.2 });
    p('M62 38Q70 49 69 54Q67 60 62 60Q57 60 55 54Q54 49 62 38Z', [200, 250, 255], { t: 2.2, ls: 1.4 }); });
  D.carta_helia = () => { p('M10 26L90 26L90 80L10 80Z', [252, 242, 222]); fio('M12 78L42 52M88 78L58 52', 2.4, [206, 176, 146]);
    p('M10 26L90 26L54 60Q50 63 46 60Z', [255, 250, 236]); fio('M12 27L88 27', 2.6, OURO); p(ponta(50, 56, 15, 12, .84), VERM, { ls: 2 });
    man(ponta(50, 56, 8.6, 8, .56), [255, 170, 150]); p('M44 68L38 88L46 84L49 90L52 70Z', AZUL, { t: 2.2 });
    p('M56 68L62 88L54 84L51 90L48 70Z', AZUL, { t: 2.2 }); p(ponta(50, 56, 13, 12, .86), VERM, { t: 2, ls: 1.6 }); man(ponta(50, 56, 7.6, 8, .5), OURO); };
  D.bilhete_trem = () => { halo(50, 50, 48, [130, 200, 255], .5); g.save(); g.translate(50, 50); g.rotate(-.2);
    p('M-44 -24L44 -24L44 -8A8 8 0 0 0 44 8L44 24L-44 24L-44 8A8 8 0 0 0 -44 -8Z', [236, 242, 252]); g.setLineDash([4, 3]);
    fio('M22 -22L22 22', 2, [140, 150, 190]); g.setLineDash([]); man('M-44 -24L22 -24L22 -13L-44 -13Z', [44, 60, 130]);
    p('M-34 -2Q-34 -8 -28 -8L-4 -8Q4 -8 6 2L8 12L-34 12Z', [78, 120, 220], { t: 2, ls: 1 });
    for (const x of [-29, -20, -11]) man(`M${x} -4L${x + 6} -4L${x + 6} 2L${x} 2Z`, [255, 236, 150]); man(circ(-25, 14, 3), VISOR);
    man(circ(-2, 14, 3), VISOR); fio('M-38 18L14 18', 1.8, [140, 150, 190]); p(circ(33, 0, 7), [240, 246, 255], { t: 2, ls: 0 });
    fio('M33 0L33 -4.500M33 0L36 2', 1.8, VERM); fio('M28 -16L38 -16M28 16L38 16', 2, [140, 150, 190]); g.restore(); };
  D.olho_abismo = () => { halo(50, 50, 54, [255, 40, 50], .9); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, c = Math.cos(a), s = Math.sin(a);
    p(`M${50 + 28 * c - 7 * s} ${50 + 24 * s + 7 * c}L${50 + 47 * c} ${50 + 45 * s}L${50 + 28 * c + 7 * s} ${50 + 24 * s - 7 * c}Z`, [84, 22, 52],
    { t: 2.2, ls: 1 }); } p('M10 50Q50 6 90 50Q50 94 10 50Z', [84, 22, 52]); p('M18 50Q50 18 82 50Q50 82 18 50Z', [255, 236, 222], { t: 2, ls: 2.4, s: .5 });
    p(circ(50, 50, 17), [236, 42, 52], { t: 2, v: [[255, 170, 80], [240, 44, 50], [130, 8, 44]] }); man('M50 32Q57 50 50 68Q43 50 50 32Z', [24, 6, 26]);
    man(circ(43, 42, 4.4), [255, 255, 255]); fio('M20 48Q28 42 32 44M80 52Q72 58 68 56', 1.6, [230, 70, 80]); };
  D.estrela_nerine = () => { const c = [170, 200, 255]; halo(50, 50, 56, c, 1); fio('M8 62A44 14 -22 0 0 92 38', 3, [255, 226, 150], .95, gF);
    p(ponta(50, 50, 46, 4, .3), [220, 232, 255], { v: [[255, 255, 255], [190, 210, 255], [130, 120, 250]] });
    p(ponta(50, 50, 28, 4, .42, -Math.PI / 4), [170, 190, 255], { t: 2.2, ls: 1 });
    gema([[50, 32], [62, 50], [50, 68], [38, 50]], [130, 170, 255], { br: 9, bx: 0, by: 0, k: .46 });
    fio('M8 62A44 14 -22 0 0 92 38', 2, [255, 250, 220], 1, gC); for (const [x, y, r] of [[20, 22, 6], [82, 76, 7], [80, 20, 4]]) estrela(x, y, r); };
  D.moeda = () => { halo(50, 50, 48, OURO, .5); p('M14 56A38 38 0 1 0 90 56A38 38 0 1 0 14 56Z', [196, 118, 44]);
    p(circ(48, 50, 39), OURO, { v: [[255, 250, 200], [255, 204, 80], [220, 134, 44]] }); fio(circ(48, 50, 31), 2.6, [190, 112, 40]);
    p(ponta(48, 50, 23, 7, .5), [255, 236, 150], { t: 2.2, ls: 1.6 }); man(circ(48, 50, 6), [214, 130, 44]);
    man('M20 40Q24 24 38 18Q30 28 27 42Z', [255, 255, 255], .85); estrela(74, 24, 10); };

  // o que outro módulo inventar sem desenho próprio ainda ganha uma forma pelo tipo
  const FALTA = { material: c => { gema([[50, 12], [80, 30], [80, 66], [50, 88], [20, 66], [20, 30]], c); }, ferramenta: c => D.picareta_ferro(),
    comida: c => { p('M14 48L86 48Q84 82 50 86Q16 82 14 48Z', [214, 120, 90]); p('M14 48A36 14 0 1 1 86 48A36 14 0 1 1 14 48Z', c); },
    pocao: c => { rolha(50, 6, 9, 14); frasco(REDONDO, c, 48); }, acessorio: c => anel(OURO, () => gema([[50, 8], [66, 22], [60, 44], [40, 44], [34, 22]], c)),
    missao: c => { halo(50, 50, 50, c, .7); D.pergaminho(); p(ponta(68, 68, 15, 7, .6), c); },
    especial: c => { halo(50, 50, 50, c, .7); orbe(50, 50, 34, c); estrela(50, 50, 22); },
    arma: c => D.espada_ferro(), armadura: c => { p(TRONCO, c); meia(esc(c, .6), .4); } };

  // ============================ blocos ============================
  // camada pronta para desenhar: cor do bioma aplicada, tom da face e brilho próprio
  const camada = i => L[i] || (L[i] = Tex.paint(TEX[i]).c);
  function ladrilho(i, b, tomF) {
    const d = camada(i), x = tela(TS), k = x.canvas, im = x.createImageData(TS, TS), o = im.data, lado = TEX[i] === 'capim_lado',
      tinge = b.tint && TEX[i] !== 'terra', c = b.col, fr = tomF * (tomF < 1 ? .96 : 1), fb = tomF < 1 ? tomF * .9 + .1 : tomF;
    for (let j = 0; j < d.length; j += 4) { let r = d[j], q = d[j + 1], s = d[j + 2], a = d[j + 3];
      if (tinge && (!lado || a < 128)) { r = r * c[0] / 206; q = q * c[1] / 206; s = s * c[2] / 206; } o[j] = r * fr; o[j + 1] = q * tomF; o[j + 2] = s * fb;
      o[j + 3] = lado ? 255 : a; }
    x.putImageData(im, 0, 0); return k;
  }
  // projeção isométrica de um ponto em 1/16 de bloco
  let Z = 1, CX = 50, CY = 50; const iso = (x, y, z) => [CX + (x - z) * 2.62 * Z, CY + ((x + z) * 1.36 - y * 2.86) * Z + 1.2 * Z];
  // quadro com textura: canto (u0,v0) em P, vetores U e V (por unidade de textura 0..16)
  const quadro = (tx, P, U, V, u0, v0, u1, v1) => { g.save(); const e = .12, k = 8;
    g.transform(U[0] / k, U[1] / k, V[0] / k, V[1] / k, P[0] - U[0] * u0 - V[0] * v0, P[1] - U[1] * u0 - V[1] * v0);
    g.drawImage(tx, Math.max(0, (u0 - e) * k), Math.max(0, (v0 - e) * k), Math.min(128, (u1 - u0 + 2 * e) * k), Math.min(128, (v1 - v0 + 2 * e) * k),
    Math.max(0, (u0 - e) * k), Math.max(0, (v0 - e) * k), Math.min(128, (u1 - u0 + 2 * e) * k), Math.min(128, (v1 - v0 + 2 * e) * k)); g.restore(); };
  const dif = (a, b, n) => [(b[0] - a[0]) / n, (b[1] - a[1]) / n], poli = P => P.map((q,
    i) => (i ? 'L' : 'M') + q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join('') + 'Z';
  // caixa: faces visíveis são topo, +z (esquerda) e +x (direita)
  const TOPO = 1.06, ESQ = .9, DIR = .7;
  const caixa = (T3, [x0, y0, z0, x1, y1, z1]) => {
    const a = iso(x0, y1, z1), b = iso(x1, y1, z1), c = iso(x1, y1, z0), e = iso(x0, y1, z0), h = iso(x0, y0, z1), k = iso(x1, y0, z1), m = iso(x1, y0, z0);
    quadro(T3[1], a, dif(a, b, x1 - x0), dif(a, h, y1 - y0), x0, 16 - y1, x1, 16 - y0);
      quadro(T3[2], b, dif(b, c, z1 - z0), dif(b, k, y1 - y0), 16 - z1, 16 - y1, 16 - z0, 16 - y0);
      quadro(T3[0], e, dif(e, c, x1 - x0), dif(e, a, z1 - z0), x0, z0, x1, z1);
    fio(`M${a}L${b}L${c}`, .9, [255, 255, 245], .5); fio(`M${b}L${k}`, .9, [255, 255, 245], .28); fio(poli([e, c, m, k, h, a]), 1.1, [29, 23, 52], .55);
  };
  const T3 = b => { const [t, , l] = b.tex, em = b.light[0] + b.light[1] + b.light[2] > 22 ? .12 : 0;
    return [ladrilho(t, b, TOPO), ladrilho(l, b, ESQ + em), ladrilho(l, b, DIR + em * 1.5)]; };
  const outro = (n, b) => { const i = T[n]; return [ladrilho(i, b, TOPO), ladrilho(i, b, ESQ), ladrilho(i, b, DIR)]; };
  const chato = (i, b, m = 4, fundo) => { const k = ladrilho(i, b, 1.04), w = 100 - 2 * m; if (fundo) fundo(); g.drawImage(k, m, m, w, w); };
  const cristais = c => { halo(50, 60, 48, c, .8); gema([[24, 86], [14, 52], [26, 34], [36, 54], [40, 86]], c, { br: 0 });
    gema([[66, 86], [68, 58], [82, 42], [88, 62], [80, 86]], c, { br: 0 }); gema([[36, 90], [34, 34], [50, 8], [66, 32], [66, 90]], c, { br: 8, by: 16 });
    estrela(78, 26, 6); };
  // formas que ficam melhores desenhadas do que montadas com caixas; chave do bloco → desenho
  const B = {
    tocha: () => { halo(50, 28, 44, [255, 190, 80], .9); vara(50, 92, 50, 46, 10, MAD); p('M40 44L60 44L58 54L42 54Z', [110, 74, 66]);
      p('M50 4Q74 24 66 40Q60 50 50 50Q40 50 34 40Q28 24 42 18Q46 14 50 4Z', [255, 150, 50], { v: [[255, 236, 140], [255, 150, 50], [226, 60, 40]] });
      man('M50 18Q62 32 57 42Q50 48 43 42Q40 32 50 18Z', [255, 252, 214]); },
    corrente: () => { for (const y of [14, 50, 86]) { fio(circ(50, y, 8, 13), 9, [29, 23, 52]); fio(circ(50, y, 8, 13), 5.6, [150, 158, 182]);
      fio(`M43 ${y - 6}Q44 ${y - 12} 50 ${y - 13}`, 2, [236, 242, 255]); } for (const y of [32, 68]) vara(50, y - 9, 50, y + 9, 6, [118, 126, 154]); },
    vaso: b => { p('M36 14L64 14L62 26Q84 38 80 62Q76 86 60 90L40 90Q24 86 20 62Q16 38 38 26Z', b.col, { v: [[170, 206, 255], b.col, [44, 72, 150]] });
      fio('M21 54Q36 46 50 54Q64 62 79 54', 4, [244, 248, 255]); fio('M23 68Q36 60 50 68Q64 76 77 68', 2.2, [244, 248, 255]);
      p('M32 10L68 10L66 19L34 19Z', [240, 244, 254]); man('M30 44Q30 36 38 33Q34 42 34 50Q30 50 30 44Z', [255, 255, 255], .85); },
    caldeirao: () => { halo(50, 26, 40, [90, 240, 170], .7); for (const x of [28, 72]) vara(x, 78, x + (x < 50 ? -5 : 5), 92, 7, [90, 96, 122]);
      p('M14 40Q8 84 50 86Q92 84 86 40Z', [104, 112, 142]); p('M10 36A40 12 0 1 1 90 36A40 12 0 1 1 10 36Z', [140, 150, 180]);
      p('M18 36A32 8 0 1 1 82 36A32 8 0 1 1 18 36Z', [84, 230, 160], { t: 2, ls: 0 });
      for (const [x, y, r] of [[36, 34, 5], [56, 30, 7], [68, 37, 4], [48, 18, 5], [62, 12, 3.4]]) { p(circ(x, y, r), [130, 250, 190], { t: 1.8, ls: 1 });
      man(circ(x - r * .3, y - r * .3, r * .3), [255, 255, 255]); } fio('M22 54Q24 72 38 78', 4, [190, 200, 224], .8); },
    braseiro: () => { halo(50, 30, 46, [255, 170, 70], .9); p('M34 70L66 70L74 92L26 92Z', [104, 112, 142]);
      p('M50 2Q72 18 70 34L84 26Q86 50 66 54L34 54Q14 50 18 28L30 36Q30 18 50 2Z', [255, 140, 50], { v: [[255, 236, 140], [255, 140, 50], [226, 56, 40]] });
      man('M50 18Q62 32 60 44Q50 54 40 44Q38 32 50 18Z', [255, 250, 206]); p('M12 48L88 48Q84 74 50 74Q16 74 12 48Z', [130, 140, 172]);
      for (const x of [26, 42, 58, 74]) man(circ(x, 55, 2.6), OURO); },
    ovo_dragao: () => { const c = [226, 66, 78], d = 'M50 6Q82 24 82 60Q80 92 50 94Q20 92 18 60Q18 24 50 6Z'; halo(50, 52, 50, [255, 130, 60], .75);
      p(d, c, { v: [[255, 170, 130], c, [120, 14, 60]] }); g.save(); g.clip(cam(d));
      for (let j = 0; j < 8; j++) for (let i = -3; i < 4; i++) { const x = 50 + i * 15 + (j & 1 ? 7.5 : 0), y = 8 + j * 12;
      fio(`M${x - 7.500} ${y}Q${x - 6} ${y + 10} ${x} ${y + 14}Q${x + 6} ${y + 10} ${x + 7.500} ${y}`, 2, [255, 196, 90], .9);
      } man('M50 6Q82 24 82 60Q80 92 50 94Q70 60 50 6Z', [90, 6, 60], .3); g.restore();
      man('M30 40Q32 26 42 20Q38 34 38 46Q30 48 30 40Z', [255, 255, 255], .6); },
    lanterna_papel: b => { halo(50, 52, 50, b.col, .8); vara(50, 2, 50, 12, 4, [90, 60, 66]); p('M36 12L64 12L64 20L36 20Z', [90, 60, 66]);
      p('M34 20Q12 50 34 80L66 80Q88 50 66 20Z', b.col, { v: [cla(b.col, .5), b.col, esc(b.col, .35)], g: [50, 20, 50, 80] });
      luz(50, 50, 26, [255, 236, 170], .8); for (const y of [30, 40, 50, 60, 70]) { const w = 28 - Math.abs(y - 50) * .5;
      fio(`M${50 - w} ${y}Q50 ${y + 5} ${50 + w} ${y}`, 1.6, esc(b.col, .5), .8); } p('M36 80L64 80L64 87L36 87Z', [90, 60, 66]);
      fio('M50 87L50 98M46 87L45 95M54 87L55 95', 2.4, OURO); },
    lanterna_azul: () => { const c = [90, 200, 255]; halo(50, 52, 50, c, .85); vara(50, 2, 50, 12, 4, [120, 128, 156]);
      p('M50 8L78 26L22 26Z', [120, 128, 156]); p('M28 26L72 26L66 78L34 78Z', c, { v: [[240, 255, 255], c, [50, 90, 220]] }); luz(50, 54, 22, c, 1);
      man('M50 36Q62 54 56 64Q50 70 44 64Q38 54 50 36Z', [255, 255, 255], .95); fio('M40 27L43 77M60 27L57 77', 3, [84, 92, 124]);
      p('M30 78L70 78L64 90L36 90Z', [120, 128, 156]); },
    lampiao: () => { halo(50, 54, 50, [255, 210, 110], .85); fio('M36 20Q36 4 50 4Q64 4 64 20', 6, [29, 23, 52]);
      fio('M36 20Q36 4 50 4Q64 4 64 20', 3.2, LATAO); p('M34 18L66 18L72 30L28 30Z', LATAO);
      p('M30 30L70 30L72 76L28 76Z', [255, 226, 150], { v: [[255, 250, 226], [255, 214, 120], [255, 160, 70]] }); luz(50, 56, 22, [255, 230, 150], 1);
      fio('M31 31L29 75M69 31L71 75M50 31L50 40', 3.4, [150, 96, 56]); p('M22 76L78 76L74 90L26 90Z', LATAO); },
  };
  B.cano = () => { const c = [222, 134, 94]; for (const [d, w] of [['M26 92L26 44Q26 26 44 26L92 26', 24]]) { fio(d, w + 3, [29, 23, 52]);
    fio(d, w, esc(c, .42)); g.save(); g.translate(-2, -2); fio(d, w * .66, c); g.translate(-3, -3); fio(d, w * .2, cla(c, .7)); g.restore();
    } p('M10 74L42 74L42 86L10 86Z', LATAO); p('M74 10L86 10L86 42L74 42Z', LATAO);
    for (const [x, y] of [[16, 80], [26, 80], [36, 80], [80, 17], [80, 26], [80, 35]]) man(circ(x, y, 2.2), [255, 246, 200]);
    fio('M54 12Q48 6 54 1M64 11Q58 6 64 2', 3, [240, 248, 255], .8, gC); };
  // o que é visto de frente: camada recortada, com altura e moldura próprias
  const portal = (i, b) => { halo(50, 50, 54, b.col, .95); const d = 'M50 6Q84 10 82 52Q80 90 50 94Q20 90 18 52Q16 10 50 6Z', k = ladrilho(i, b, 1.1);
    p(d, [94, 84, 140], { t: 3 }); g.save(); const m = 'M50 14Q76 18 75 52Q73 84 50 87Q27 84 25 52Q24 18 50 14Z'; g.clip(cam(m)); g.drawImage(k, 4, 4, 92, 92);
    luz(50, 50, 34, cla(b.col, .4), .8); g.restore(); fio(m, 2, cla(b.col, .7));
    for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283 - 1.57; man(circ(50 + 28.500 * Math.cos(a), 50 + 40 * Math.sin(a), 2.2), cla(b.col, .5)); } };
  // caixas de cada forma, já na ordem de trás para a frente
  const FORMA = {
    [K.SLAB]: [[0, 0, 0, 16, 8, 16]], [K.STAIR]: [[0, 0, 0, 8, 16, 16], [8, 0, 0, 16, 8, 16]],
      [K.POLE]: [[1, 0, 1, 6, 16, 6], [9.5, 0, 4, 14.5, 13, 9], [3.5, 0, 9.5, 8.5, 10, 14.5]], [K.CACTUS]: [[3, 0, 3, 13, 16, 13]],
    [K.PIPE]: [[5, 5, 0, 11, 11, 5], [5, 11, 5, 11, 16, 11], [4, 4, 4, 12, 12, 12], [11, 5, 5, 16, 11, 11], [5, 5, 11, 11, 11, 16]],
      [K.FENCE]: [[0, 0, 6.5, 3.6, 16, 10], [3.6, 4, 7.4, 12.4, 6.6, 9], [3.6, 10.4, 7.4, 12.4, 13, 9], [12.4, 0, 6.5, 16, 16, 10]],
  };
  function bloco(b) {
    const k = b.kind; Z = 1; CX = 50; CY = 50; if (B[b.key]) return B[b.key](b);
    if (k === K.PANE) return portal(b.tex[2], b); if (k === K.CLUSTER) return cristais(b.col);
    if (k === K.CROSS || k === K.BANNER || k === K.LADDER || b.sway === 1 || b.key === 'helice' || b.key === 'grade') {
      if (b.light[0] + b.light[1] + b.light[2] > 5) halo(50, 50, 48, b.col, .6); return chato(b.tex[2], b, k === K.CROSS ? 5 : 3); }
    if (b.key === 'vidro' || b.key === 'gelo' || k === K.WATER) { const t = b.key === 'vidro';
      if (t) { const o = b.col; man(poli([iso(0, 16, 0), iso(16, 16, 0), iso(16, 0, 0), iso(16, 0, 16), iso(0, 0, 16), iso(0, 16, 16)]), o, .4);
      } const h = k === K.WATER ? 14 : 16; if (b.key === 'lava') halo(50, 50, 52, b.col, .8); if (b.key === 'agua') g.globalAlpha = .9;
      caixa(T3(b), [0, 0, 0, 16, h, 16]); g.globalAlpha = 1; estrela(iso(4, 16, 6)[0], iso(4, 16, 6)[1], t ? 7 : 0); return; }
    if (k === K.FLAT && b.key !== 'tapete') return chato(b.tex[0], b, 3);
    if (k === K.FLAT) { CY = 40; Z = 1.02; const q = T3(b); if (b.key === 'tapete') {
      const e = [ladrilho(T.friso_dourado, b, TOPO), ladrilho(T.friso_dourado, b, .9), ladrilho(T.friso_dourado, b, .7)]; caixa(e, [0, 0, 0, 16, 1.4, 16]);
      caixa(q, [1, 1.4, 1, 15, 1.8, 15]); return; } }
    const t = T3(b);
    if (k === K.SLOPE) { const e = iso(0, 16, 0), f = iso(0, 16, 16), c = iso(16, 0, 0), h = iso(16, 0, 16), o = iso(0, 0, 16);
      quadro(t[0], f, dif(f, e, 16), dif(f, h, 16), 0, 0, 16, 16); g.save(); g.clip(cam(poli([f, h, o])));
      quadro(t[2], f, dif(f, [f[0] + h[0] - o[0], f[1] + h[1] - o[1]], 16), dif(f, o, 16), 0, 0, 16, 16); g.restore();
      fio(poli([e, c, h, o, f]), 1.1, [29, 23, 52], .55); fio(`M${e}L${f}L${h}`, .9, [255, 255, 245], .55); return; }
    if (k === K.CHEST) { const o = outro('friso_dourado', b), e = outro('tabua_escura', b); caixa(t, [1, 0, 1, 15, 9, 15]); caixa(e, [2, 9, 2, 14, 10, 14]);
      caixa(t, [1, 10, 1, 15, 15, 15]); caixa(o, [7, 9.500, 15, 9, 15.2, 15.2]); caixa(o, [15, 9.500, 7, 15.2, 15.2, 9]);
      caixa(o, [6, 6.500, 15, 10, 11.500, 16]); return; }
    if (k === K.BED) { const w = outro('tabua', b); caixa(w, [0, 0, 0, 2, 12, 16]); caixa(w, [0, 0, 0, 16, 5, 16]); caixa(t, [1, 5, 0, 16, 8.500, 16]); return;
      }
    if (b.key === 'bigorna') { CY = 46; Z = 1.05; caixa(t, [3, 0, 3, 13, 3, 13]); caixa(t, [5.500, 3, 5.500, 10.500, 7, 10.500]);
      caixa(t, [1, 7, 4, 15, 12, 12]); return; }
    if (k === K.FENCE && b.fino) { for (let i = 0; i < 4; i++) caixa(t, [i * 4 + 1, 0, 7, i * 4 + 2.6, 16, 9]);
      for (const y of [2, 12]) caixa(t, [0, y, 9, 16, y + 1.8, 9.600]); return; }
    if (b.light[0] + b.light[1] + b.light[2] > 18) halo(50, 50, 54, b.col, .6); if (k === K.CACTUS) { caixa(t, [3, 0, 3, 13, 16, 13]); return; }
    for (const q of FORMA[k] || [[0, 0, 0, 16, 16, 16]]) caixa(t, q);
  }

  // ============================ saída ============================
  // junta as folhas: halo atrás, contorno escuro em volta da silhueta, desenho e faíscas
  function monta(id) {
    gF = folhaNova(0); g = folhaNova(1); gC = folhaNova(2); const t = thing(id), eb = id < 256;
    try { if (eb) bloco(t); else if (D[t.key]) D[t.key](t); else (FALTA[t.tipo] || FALTA.material)(t.col || [200, 180, 140]);
      } catch (e) { console.error('ícone ' + (t && t.key), e); }
    // o halo morre antes da borda do quadro, para não deixar um quadrado de luz
    { const m = gF.createRadialGradient(50, 50, 30, 50, 50, 50); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
      gF.globalCompositeOperation = 'destination-in'; gF.fillStyle = m; gF.fillRect(0, 0, 100, 100); }
    const n = TAM * ES, x = tela(TAM), k = x.canvas, y = folhaNova(3), z = folhaNova(4); y.setTransform(1, 0, 0, 1, 0, 0); z.setTransform(1, 0, 0, 1, 0, 0);
      y.drawImage(g.canvas, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = INK; y.fillRect(0, 0, n, n);
    const r = eb ? 2.6 : 2.2; z.globalAlpha = .8; z.drawImage(gF.canvas, 0, 0); z.globalAlpha = 1;
      for (let i = 0; i < 12; i++) z.drawImage(y.canvas, Math.cos(i * .5236) * r, Math.sin(i * .5236) * r); z.drawImage(g.canvas, 0, 0);
      z.drawImage(gC.canvas, 0, 0);
    x.imageSmoothingQuality = 'high'; x.drawImage(z.canvas, 0, 0, TAM, TAM); g = gF = gC = null; return k;
  }
  const canvas = id => { let k = telas.get(id); if (!k) telas.set(id, k = monta(id)); return k; };
  const get = id => { let c = cache.get(id); if (!c) { if (!thing(id)) return ''; c = canvas(id).toDataURL(); cache.set(id, c); telas.delete(id); } return c;
    };
  // adianta os ícones nos momentos livres, para a mochila abrir sem engasgo
  const aquece = () => { const ids = []; for (const i of ITEMS) if (i) ids.push(i.id); for (const b of BLOCKS) if (b) ids.push(b.id); let j = 0;
    const passo = d => { const t = performance.now(), fim = d && d.timeRemaining ? Math.min(8, d.timeRemaining()) : 4;
    while (j < ids.length && performance.now() - t < fim) get(ids[j++]); if (j < ids.length) chama(); },
    chama = () => typeof requestIdleCallback !== 'undefined' ? requestIdleCallback(passo, typeof Graf !== 'undefined' && Graf.v('simples') ? undefined : { timeout: 4000 }) : setTimeout(passo, 120); chama(); };
  if (typeof Bus !== 'undefined') Bus.on('pronto', () => setTimeout(aquece, 2500));
  return { TAM, setLayer(i, d) { L[i] = d; }, get, canvas, tem: k => !!D[k] || (ID[k] < 256), aquece };
})();
