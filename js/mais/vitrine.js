// Isekai Sandbox — conteúdo extra, parte 2: aparência, receitas, conjuntos e lojas dos itens de mais/itens.js. Carrega depois de receitas.js.
'use strict';
(() => {
const F = Armas.modelos, I = Armas.itens, alma = Armas.realma, rgb = hexRgb, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sen = Math.sin;
// ================= peças que se somam aos modelos =================
const cristal = (M, p, d, r, l, c, em = .4) => { const u = X34.un(d), q = k => [0, 1, 2].map(i => p[i] + u[i] * l * k); M.cor(rgb(c), { mat: 'olho', emis: em, contorno: .6 }); M.mecha(q(-.2), q(.4), q(1), r * 1.5, r * 1.3, { n: 4, seg: 5 }); };
const galho = (M, P, r, c) => { M.cor(rgb(c), { contorno: .7 }); M.tubo(P, P.map((_, i) => r * (1 - i / P.length * .7)), { seg: 5 }); };
const folha = (M, p, d, l, w, c) => { M.cor(rgb(c), { contorno: .6 }); const u = X34.un(d); M.mecha(p, [p[0] + u[0] * l * .5, p[1] + u[1] * l * .5 + .02, p[2] + u[2] * l * .5], [p[0] + u[0] * l, p[1] + u[1] * l, p[2] + u[2] * l], w, w * .22, { cima: [0, 0, 1], n: 4 }); };
const faisca = (M, P, r, c) => { M.cor(rgb(c), { mat: 'energia', contorno: 0 }); M.tubo(P, P.map((_, i) => i === P.length - 1 ? .001 : r), { seg: 4 }); };
const pinta = (M, x, y, z, r, c, mat = 'energia') => { M.cor(rgb(c), { mat, contorno: mat === 'energia' ? 0 : .5 }); M.esfera(x, y, z, r, r, r, 8); };
// ================= armas =================
Object.assign(F, {
  espada_coral: alma(F.espada_mitril, { fosco: [0x8a4a5a, 0xf0a8a8], metal: [0xd8607a, 0xffe0d8], luz: [0xff9aa8, 0xffffff], mais: M => {
    for (const s of [-1, 1]) for (const [y, a] of [[.24, .5], [.44, .8], [.62, .6]]) { galho(M, [[s * .03, y, 0], [s * .07, y + .04, .01], [s * .085, y + .1, 0]], .011, 0xff7f8e); galho(M, [[s * .06, y + .03, 0], [s * .1, y + .05 * a, -.01]], .008, 0xffb0a8); } } }),
  espada_obsidiana: alma(F.espada_solar, { fosco: [0x2a1a20, 0x6a3030], metal: [0x18141e, 0x5a5068], luz: [0xff4a10, 0xffd060], mais: M => {
    for (const [x, y, d] of [[.034, .26, 1], [-.034, .4, -1], [.034, .56, 1], [-.034, .7, -1]]) cristal(M, [x, y, 0], [d, .7, 0], .013, .06, 0x2a2434, .05); } }),
  katana_trovao: alma(F.katana_sakura, { fosco: [0x2a2c4a, 0xffe070], metal: [0x4a5480, 0xfff6c0], luz: [0xffe860, 0xffffff], mais: M => {
    faisca(M, [[.03, .2, .01], [.055, .3, .015], [.025, .38, .01], [.05, .5, .015], [.01, .6, .01], [.03, .7, 0]], .005, 0xfff2a0); } }),
  katana_outono: alma(F.katana_oni, { fosco: [0x3a2218, 0x9a4a20], metal: [0x7a3a1a, 0xffd890], luz: [0xff8a2a, 0xfff0b0], mais: M => {
    for (const [x, y, d, c] of [[.045, .34, 1, 0xf08030], [-.06, .5, -1, 0xd84a28], [.04, .68, 1, 0xf4b040]]) folha(M, [x, y, .01], [d, .6, .2], .06, .02, c); } }),
  montante_inverno: alma(F.montante_ferro, { fosco: [0x24406a, 0x7ab0e0], metal: [0x5a90c8, 0xf0fbff], luz: [0x9ae0ff, 0xffffff], mais: M => {
    for (const s of [-1, 1]) for (const [y, l] of [[.3, .12], [.5, .1], [.72, .11], [.94, .09]]) cristal(M, [s * .05, y, 0], [s, .5, 0], .022, l, 0xb8ecff); } }),
  montante_ancora: alma(F.montante_ferro, { fosco: [0x3a3a48, 0x8a7a60], metal: [0x3a4a58, 0xa8b8c4], mais: M => {
    M.cor(rgb(0x53626e), { mat: 'metal' }); for (const s of [-1, 1]) { M.mecha([0, 1.28, 0], [s * .28, 1.36, 0], [s * .36, .98, 0], .06, .045, { cima: [0, 0, 1], n: 8 }); M.mecha([s * .36, 1.0, 0], [s * .42, 1.04, 0], [s * .3, 1.12, 0], .05, .03, { cima: [0, 0, 1], n: 4 }); }
    M.cor(rgb(0xc8a050), { mat: 'metal' }); const P = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; P.push([cos(a) * .055, -.42 + sen(a) * .055, 0]); } M.tubo(P, .012, { seg: 6, fecha: false }); } }),
  lanca_bambu: alma(F.lanca_ferro, { fosco: [0x5a8a3a, 0xc8e080], metal: [0x7a8a6a, 0xf0f8d8], mais: M => {
    for (const y of [-.6, -.35, .3, .55, .78]) { M.cor(rgb(0x4a7a34), { contorno: .5 }); M.torno([[.013, -.008], [.02, -.004], [.02, .004], [.013, .008]], 0, y, 0, 8); } folha(M, [.014, .56, 0], [1, .5, .2], .11, .02, 0x7ac050); folha(M, [-.014, .79, 0], [-1, .6, -.1], .09, .018, 0x9ad860); } }),
  lanca_trovao: alma(F.lanca_boreal, { fosco: [0x2a2e50, 0xffe890], metal: [0x3a4270, 0xfff4c0], luz: [0xffe040, 0xffffff], mais: M => {
    for (const s of [-1, 1]) faisca(M, [[s * .03, 1.0, 0], [s * .12, 1.08, .02], [s * .08, 1.16, .02], [s * .16, 1.28, 0]], .007, 0xfff6b0); } }),
  adagas_quitina: alma(F.adagas_ferro, { fosco: [0x5a2430, 0xd87060], metal: [0xb83a3a, 0xffd0b8], mais: M => {
    M.cor(rgb(0xe05a50), { contorno: .7 }); M.mecha([.0, .16, 0], [.09, .22, 0], [.05, .36, 0], .028, .016, { cima: [0, 0, 1], n: 5 }); for (const y of [.12, .18, .24]) pinta(M, .022, y, .01, .007, 0xffe0c0, 'pano'); } }),
  adagas_espinho: alma(F.adagas_sombra, { fosco: [0x1a4a34, 0x9ae0a0], metal: [0x2a6a48, 0xe0ffd8], luz: [0x6af090, 0xf0fff0], mais: M => {
    for (const [x, y, s] of [[.05, .16, 1], [.03, .28, 1], [-.02, .22, -1]]) cristal(M, [x, y, 0], [s, .5, 0], .008, .04, 0x3a9a5a, 0); pinta(M, 0, -.12, 0, .02, 0xff5a80, 'pano'); } }),
  arco_aurora: alma(F.arco_astral, { fosco: [0x1a5a70, 0xb0ffe8], metal: [0x2a88a0, 0xe8fff8], luz: [0x60f0c8, 0xffc8f0], mais: M => { faisca(M, [[-.17, -.74, 0], [-.17, 0, 0], [-.17, .74, 0], [-.17, .741, 0]], .0035, 0x9affe0); } }),
  arco_osso: alma(F.arco_sylva, { fosco: [0x9a8468, 0xfff4dc], metal: [0x8a6a4a, 0xf0dcb8], luz: [0xff6a2a, 0xffe0a0], mais: M => {
    faisca(M, [[-.15, -.68, 0], [-.15, 0, 0], [-.15, .68, 0], [-.15, .681, 0]], .0035, 0xffb060); for (const s of [-1, 1]) for (const [x, y] of [[.05, .2], [.02, .36], [-.05, .52]]) { M.cor(rgb(0xf4e6c8), { contorno: .7 }); M.mecha([x, y * s, 0], [x + .06, (y + .02) * s, 0], [x + .09, (y + .1) * s, 0], .02, .012, { cima: [0, 0, 1], n: 4 }); } } }),
  cajado_mares: alma(F.cajado_aprendiz, { fosco: [0x2a5a78, 0xa8e0e0], metal: [0x5a8aa8, 0xf0ffff], luz: [0x4ac8f0, 0xffffff], mais: M => {
    for (const [a, y] of [[.3, .62], [2.4, .7], [4.4, .56]]) galho(M, [[cos(a) * .015, y, sen(a) * .015], [cos(a) * .06, y + .04, sen(a) * .06], [cos(a) * .07, y + .11, sen(a) * .07]], .01, 0xff8a9a); pinta(M, -.03, .9, .03, .012, 0xffffff); pinta(M, .04, .96, -.02, .009, 0xd8f8ff); } }),
  cajado_noite: alma(F.cajado_tempestade, { fosco: [0x1a1430, 0x5a4488], metal: [0x2a2048, 0xb090f0], luz: [0x8a4af0, 0xf0d0ff], mais: M => {
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .3; folha(M, [cos(a) * .03, .74, sen(a) * .03], [cos(a), .35, sen(a)], .13, .026, i % 2 ? 0x3a2a66 : 0x553a90); } } }),
  grimorio_receitas: alma(F.grimorio_pactos, { fosco: [0x9a3a2a, 0xfff0d0], metal: [0xa86a3a, 0xffe0a0], luz: [0xff7a30, 0xfff0b0] }),
  grimorio_trovao: alma(F.grimorio_abissal, { fosco: [0x20264a, 0xfff4c8], metal: [0x4a5488, 0xffe88a], luz: [0xffd830, 0xffffff] }),
  martelo_gelo: alma(F.martelo_vapor, { fosco: [0x2a4a78, 0x9acaf0], metal: [0x5a98d0, 0xf0fcff], luz: [0x7ae0ff, 0xffffff], mais: M => { for (const s of [-1, 1]) for (const [x, y] of [[.09, .9], [.17, .88], [.03, .93]]) cristal(M, [s * x, y, 0], [s * .5, 1, 0], .03, .13, 0xc0f0ff); } }),
  martelo_sino: alma(F.martelo_vapor, { fosco: [0x5a3a24, 0xa87848], metal: [0xa87020, 0xffeaa0], luz: [0xffd860, 0xffffff], mais: M => {
    M.cor(rgb(0xf0c050), { mat: 'metal' }); M.torno([[.13, -.12], [.115, -.09], [.09, .0], [.075, .08], [.04, .12], [0, .13]], 0, .98, 0, 16); M.cor(rgb(0x3a2818), { contorno: 0 }); M.tubo([[.1, .88, .06], [.07, .95, .065], [.085, 1.0, .05], [.05, 1.06, .055]], .005, { seg: 4 }); pinta(M, 0, .85, 0, .028, 0xffe9a0); } }),
  pistola_concha: alma(F.pistola_vapor, { fosco: [0x9a5a58, 0xffd8c8], metal: [0xe09a90, 0xfff4ec], luz: [0x7ae8ff, 0xffffff], mais: M => {
    for (let i = 0; i < 5; i++) { M.cor(rgb(i % 2 ? 0xffc8b8 : 0xf0988a), { contorno: .5 }); M.esfera(-.02 + i * .022, .12 + sen(i * .9) * .012, 0, .034 - i * .005, .032 - i * .004, .036 - i * .004, 10); } } }),
  pistola_neon: alma(F.canhao_tita, { fosco: [0x181a2e, 0x4a4e78], metal: [0x22264a, 0xc0c8e8], luz: [0x20e8ff, 0xffffff], mais: M => {
    for (const [y, c] of [[.045, 0xff4ad0], [.0, 0x20e8ff], [-.045, 0xff4ad0]]) for (const s of [-1, 1]) { M.cor(rgb(c), { mat: 'energia', contorno: 0 }); M.caixa(.14, y, s * .096, .12, .012, .008, .003); } } }),
});
// escudos: mesma forma dos que já existem, com outra tinta, e a alça de couro atrás
const E = Armas.escudos;
Object.assign(E, {
  escudo_casco: alma(E.escudo_carvalho, { fosco: [0x2f6a48, 0xa8d880], metal: [0x5a7a3a, 0xe8f0b0], mais: M => { for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, q = i === 6 ? 0 : .13; M.cor(rgb(i % 2 ? 0x4a9a62 : 0x3a8050), { contorno: .6 }); M.esfera(cos(a) * q, sen(a) * q, .035, .055, .055, .03, 6); } } }),
  escudo_magma: alma(E.escudo_umbral, { fosco: [0x1e161c, 0x5a3430], metal: [0x2a1c22, 0xa8482c], luz: [0xff5a10, 0xffe070] }),
  escudo_eclipse: alma(E.escudo_solar, { fosco: [0x14183a, 0x3a4490], metal: [0x2a2c5a, 0xffe090], luz: [0xffc840, 0xffffff] }),
});
for (const k of ['escudo_casco', 'escudo_magma', 'escudo_eclipse']) Reg.modelo['arma.' + k] = () => { const M = new Malha(); E[k](M); M.cor(0x6b4032); M.tubo([[-.07, .02, -.012], [-.06, .02, -.05], [.06, .02, -.05], [.07, .02, -.012]], .008, { seg: 5, cima: [0, 1, 0] }); return M; };
// ================= itens de mão =================
const de = (k, o) => alma(I[k], o);
Object.assign(I, {
  casco: de('escama_dragao', { fosco: [0x2f6a48, 0xa8e0a0], metal: [0x4a7a4a, 0xd8f0b0], luz: [0x6ac080, 0xe0ffe0] }), quitina: de('escama_dragao', { fosco: [0x8a2430, 0xffa890], metal: [0xa03038, 0xffc8b0], luz: [0xe05a50, 0xffe0d0] }),
  escama_brasa: de('escama_dragao', { fosco: [0x4a1a18, 0xff8a30], metal: [0x6a2418, 0xffb050], luz: [0xff5a10, 0xffe890], mais: M => pinta(M, 0, 0, .05, .022, 0xffd060) }),
  pluma_rosa: de('pena_grifo', { fosco: [0xd85a88, 0xffe0ea], metal: [0xe07aa0, 0xfff0f4], luz: [0xff9ab8, 0xffffff] }),
  galhada(M) { for (const s of [-1, 1]) { const P = [[0, -.12, 0], [s * .05, -.02, 0], [s * .1, .08, 0], [s * .09, .18, 0]]; galho(M, P, .02, 0xe8d6b4); galho(M, [[s * .06, 0, 0], [s * .13, .02, .02], [s * .17, .08, .02]], .013, 0xe8d6b4); galho(M, [[s * .1, .08, 0], [s * .05, .13, -.02], [s * .04, .19, -.02]], .012, 0xf4e6c8); } pinta(M, 0, -.12, 0, .026, 0xb89a70, 'pano'); },
  gelo_eterno(M) { cristal(M, [0, -.06, 0], [0, 1, 0], .05, .2, 0xb8ecff, .5); cristal(M, [.03, -.06, 0], [.7, .8, .1], .03, .13, 0x8ad8ff, .5); cristal(M, [-.03, -.06, 0], [-.6, .8, -.2], .032, .14, 0xd8f6ff, .5); },
  nucleo_magma(M) { M.cor(rgb(0x3a2024)); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = -.07 + i * .023, r = Math.sqrt(Math.max(.05, 1 - (y / .1) ** 2)) * .07; M.esfera(cos(a) * r, y, sen(a) * r, .04, .036, .04, 6); } pinta(M, 0, 0, 0, .084, 0xff7a20); pinta(M, 0, .0, .03, .06, 0xffd870); },
  perola(M) { M.cor(rgb(0xffb8a8), { contorno: .7 }); for (const s of [-1, 1]) M.em({ p: [0, -.02, -.03], r: [s > 0 ? -.75 : .35, 0, 0] }, () => M.torno([[0, -.0], [.09, .01], [.13, .035], [.135, .05]], 0, s > 0 ? .02 : -.05, 0, 14, { achata: [1, .85] })); M.cor(rgb(0xf6f0ff), { mat: 'olho', emis: .35 }); M.esfera(0, .0, .02, .052, .052, .052, 14); pinta(M, -.018, .022, .064, .011, 0xffffff); },
  pao_queijo(M) { for (const [x, y, z, r] of [[-.07, -.05, .02, .062], [.07, -.05, .0, .06], [0, -.045, -.07, .058], [0, .035, 0, .06]]) { M.cor(rgb(0xf4c868)); M.esfera(x, y, z, r, r * .86, r, 12); M.cor(rgb(0xd89838), { contorno: 0 }); M.esfera(x, y + r * .55, z, r * .6, r * .36, r * .6, 9); } },
  tapioca(M) { M.cor(rgb(0xfdf8ee)); M.em({ r: [.3, 0, 0] }, () => { M.extruda(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI; return [cos(a) * .14, sen(a) * .11 - .04]; }), .03, 0, 0, .02, { chanfro: .008 }); M.extruda(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI; return [cos(a) * .135, sen(a) * .1 - .045]; }), .03, 0, 0, -.03, { chanfro: .008 }); M.cor(rgb(0xffc24a), { contorno: .4 }); for (let i = 0; i < 7; i++) { const a = .3 + i / 6 * 2.5; M.esfera(cos(a) * .115, sen(a) * .09 - .04, -.004, .02, .018, .018, 7); } }); },
  espetinho(M) { M.em({ r: [0, 0, -.7] }, () => { M.cor(rgb(0xd8b078)); M.capsula([0, -.2, 0], [0, .2, 0], .008, .004, 6); for (let i = 0; i < 4; i++) { M.cor(rgb([0xa8582c, 0xe85a3a, 0xb8642e, 0x7ab048][i])); M.caixa(0, -.07 + i * .068, 0, .085, .058, .075, .02); } }); },
  cocada(M) { for (const [x, y, z, c] of [[-.055, -.06, .02, 0xfff4dc], [.065, -.06, -.01, 0xf4d8a0], [.005, .005, 0, 0xfffaf0]]) { M.cor(rgb(c)); M.torno([[0, -.03], [.085, -.028], [.1, 0], [.085, .026], [0, .034]], x, y, z, 9); for (let i = 0; i < 6; i++) { const a = i * 2.4; M.cor(rgb(0xffffff), { contorno: 0 }); M.caixa(x + cos(a) * .05, y + .034, z + sen(a) * .05, .034, .01, .01, .003); } } pinta(M, .005, .045, 0, .014, 0xffe070); },
  mochi_flor(M) { M.cor(rgb(0x6aa84a)); M.extruda(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, r = i % 2 ? .15 : .13; return [cos(a) * r, sen(a) * r * .5 - .075]; }), .012, 0, 0, -.02); for (const [x, c] of [[-.065, 0xffd0e0], [.065, 0xfff6fa]]) { M.cor(rgb(c)); M.esfera(x, -.03, 0, .075, .062, .07, 14); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; M.cor(rgb(0xff8fb0), { contorno: .3 }); M.esfera(x + cos(a) * .02, sen(a) * .02 - .02, .066, .012, .012, .006, 7); } pinta(M, x, -.02, .072, .008, 0xffe070, 'pano'); } },
  chocolate_quente: de('cha_lavanda', { fosco: [0x5a3428, 0xf8f0e4], mais: M => { M.cor(rgb(0xffffff), { contorno: .4 }); for (const [x, z] of [[.03, .01], [-.03, .02], [0, -.035]]) M.caixa(x, .055, z, .032, .026, .032, .008); } }),
  salada_lume: de('ramen', { fosco: [0x2a7a5a, 0xc8ffd8], luz: [0x5af0b0, 0xffffff] }), caril_dunas: de('ramen', { fosco: [0x9a4a18, 0xffd060] }), moqueca: de('ramen', { fosco: [0x6a2a20, 0xffa060] }),
  bolo_festa: de('torta_frutas', { fosco: [0xe07098, 0xfff4e8], mais: M => { for (const [x, z] of [[.05, .02], [-.05, .03], [0, -.05]]) { M.cor(rgb(0x8ad0ff), { contorno: .4 }); M.capsula([x, .05, z], [x, .115, z], .007, .007, 6); pinta(M, x, .135, z, .011, 0xffd860); } } }),
});
// ================= conjuntos e capas: as formas do ateliê com outra tinta =================
const cj = typeof Personagem !== 'undefined' && Personagem._cj;
const tinta = (M, i0, o) => { const lum = i => M.CO[i * 4] * .3 + M.CO[i * 4 + 1] * .59 + M.CO[i * 4 + 2] * .11, n = M.P.length / 3;
  for (let i = i0; i < n; i++) { const mt = M.EX[i * 4 + 2], c = mt === MAT.metal ? o.metal : mt === MAT.energia || mt === MAT.olho ? o.luz : mt === MAT.pele || mt === MAT.rosto || mt === MAT.cabelo ? null : o.fosco; if (!c) continue;
    const l = clamp(lum(i) * 1.1, 0, 1), a = rgb(c[0]), b = rgb(c[1]); for (let j = 0; j < 3; j++) M.CO[i * 4 + j] = a[j] + (b[j] - a[j]) * l; } };
const VESTE = { mares: ['lume', { fosco: [0x144a68, 0x9af0e8], metal: [0x3a8aa8, 0xfff0e0], luz: [0xff8a9a, 0xffffff] }], obsidiana: ['ferro', { fosco: [0x1a141e, 0x6a4038], metal: [0x16121c, 0x7a6c88], luz: [0xff5a10, 0xffe080] }],
  aurora: ['solar', { fosco: [0x8a4a78, 0xfff0f4], metal: [0xd88aa0, 0xfff6e8], luz: [0x7affd8, 0xffffff] }], eclipse: ['umbral', { fosco: [0x0c1030, 0x5a68c0], metal: [0x1a1e4a, 0xffdc80], luz: [0xffc030, 0xffffff] }] };
if (cj) for (const k in VESTE) { const [b, o] = VESTE[k], q = cj[b]; if (!q) continue; cj[k] = { ...q };
  for (const p of ['cabeca', 'corpo', 'botas']) cj[k][p] = (M, v) => { const i0 = M.P.length / 3; q[p].call(q, M, v); tinta(M, i0, o); }; }
if (typeof Personagem !== 'undefined') { const C = Personagem.CAPAS, nova = (k, b, nome, o) => { const q = C[b]; C[k] = { ...q, nome, faz(M, ...a) { const i0 = M.P.length / 3; q.faz.call(q, M, ...a); tinta(M, i0, o); } }; };
  nova('capa_outono', 'capa_viajante', 'Capa de folhas', { fosco: [0x8a2a18, 0xffc060], luz: [0xffa040, 0xfff0a0] }); nova('capa_aurora', 'capa_real', 'Manto da aurora', { fosco: [0x1a5a7a, 0xb0ffe4], metal: [0x8ab0e0, 0xffffff], luz: [0xffa0e0, 0xffffff] }); }
Object.assign(RPG.CONJ, {
  mares: { nome: 'Fôlego da Baía', 2: { mana: 25 }, 3: { regenMana: 1.5, hp: 20 }, frase: 'Cheira a sal e a férias.' },
  obsidiana: { nome: 'Vidro da Montanha', 2: { espinhos: 8, hp: 30 }, 3: { dano: 8, resist: 10 }, passiva: 'valvula', frase: 'Quebra tudo, menos ela mesma.' },
  aurora: { nome: 'Primeira Luz', 2: { regen: 2, magia: 8 }, 3: { recarga: 10, elemental: 12 }, passiva: 'luz_guardia', frase: 'Amanhece um pouco onde você passa.' },
  eclipse: { nome: 'Hora sem Sombra', 2: { dano: 12, magia: 12 }, 3: { crit: .08, critDano: 30 }, passiva: 'estrela_guia', frase: 'Por um minuto, o céu inteiro olha para você.' },
});
// ================= receitas =================
const faz = (em, cat, L) => L.forEach(([sai, n, de_, nivel]) => { const p = de_.split(' '), q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], +p[i + 1]]); Reg.receita.push({ sai, n, de: q, em, nivel: nivel || 1, cat }); });
faz('bigorna', 'armas', [
  ['espada_coral', 1, 'coral_rosa 6 lingote_prata 2', 6], ['espada_obsidiana', 1, 'obsidiana 8 lingote_mitril 4 nucleo_magma 2', 26], ['katana_trovao', 1, 'lingote_prata 5 lingote_ouro 2 eter 2', 15], ['katana_outono', 1, 'lingote_mitril 4 folha_rubra 20 eter 2', 24],
  ['montante_inverno', 1, 'lingote_ferro 6 gelo_eterno 3 pele_boreal 2', 17], ['montante_ancora', 1, 'lingote_ferro 12 lingote_mitril 4 perola 1', 25], ['lanca_trovao', 1, 'lingote_mitril 4 lingote_ouro 3 eter 3', 26], ['adagas_quitina', 1, 'quitina 4 lingote_ferro 1', 6],
  ['martelo_gelo', 1, 'lingote_ferro 5 gelo_eterno 4', 17], ['martelo_sino', 1, 'lingote_ouro 8 lingote_mitril 4 po_estelar 3', 27], ['pistola_concha', 1, 'latao_item 3 perola 1 quitina 2', 8], ['pistola_neon', 1, 'lingote_mitril 4 chip_eco 2 engrenagem_item 8', 30]]);
faz('bancada', 'armas', [['lanca_bambu', 1, 'bambu 8 lingote_ferro 2', 6], ['adagas_espinho', 1, 'galhada 2 lingote_prata 2 seda 3', 13], ['arco_aurora', 1, 'galhada 3 gelo_eterno 2 seda 4', 16], ['arco_osso', 1, 'osso_item 12 escama_dragao 2 seda 4', 27],
  ['cajado_mares', 1, 'graveto 4 coral_azul 5 geleia 4', 6], ['cajado_noite', 1, 'tronco_umbral 6 essencia_sombra 10 eter 3', 25], ['grimorio_receitas', 1, 'pergaminho 6 couro 2 mel_lume 3', 6], ['grimorio_trovao', 1, 'pergaminho 10 lingote_ouro 3 eter 5', 25]]);
const veste = (c, q, nivel, em) => faz(em, 'armaduras', [['cabeca', .7], ['corpo', 1.3], ['botas', .6]].map(([p, f]) => [`${p}_${c}`, 1, q.map(([k, n]) => `${k} ${Math.max(1, Math.round(n * f))}`).join(' '), nivel]));
veste('mares', [['coral_azul', 5], ['couro', 3], ['perola', 1]], 10, 'bancada'); veste('obsidiana', [['obsidiana', 8], ['lingote_ferro', 5], ['escama_brasa', 3]], 20, 'bigorna'); veste('aurora', [['lingote_mitril', 4], ['gelo_eterno', 3], ['po_estelar', 4]], 28, 'bigorna'); veste('eclipse', [['lingote_mitril', 6], ['po_estelar', 6], ['escama_dragao', 3], ['chip_eco', 1]], 38, 'bigorna');
faz('bigorna', 'armaduras', [['escudo_casco', 1, 'casco 5 lingote_ferro 2', 8], ['escudo_magma', 1, 'lingote_mitril 5 nucleo_magma 3 obsidiana 6', 27], ['escudo_eclipse', 1, 'lingote_mitril 8 po_estelar 8 escama_dragao 3', 39],
  ['anel_mare', 1, 'lingote_prata 2 perola 1', 7], ['anel_faisca', 1, 'lingote_ouro 3 eter 2', 14], ['anel_penumbra', 1, 'lingote_mitril 2 essencia_sombra 12 eter 3', 25], ['amuleto_casco', 1, 'casco 3 lingote_ouro 2', 13]]);
faz('bancada', 'armaduras', [['amuleto_concha', 1, 'perola 1 seda 2', 6], ['amuleto_panda', 1, 'bambu 12 mel_lume 3 seda 2', 12], ['capa_outono', 1, 'folha_rubra 16 seda 3 couro 1', 9], ['capa_aurora', 1, 'seda 8 gelo_eterno 3 po_estelar 4', 26]]);
faz('forno', 'comidas', [['pao_queijo', 3, 'trigo_item 3 la_nuvem 1'], ['tapioca', 2, 'arroz 3 maca 1', 2], ['espetinho', 2, 'carne_crua 2 graveto 1'], ['bolo_festa', 1, 'trigo_item 8 mel_lume 3 maca 4', 12]]);
faz('caldeirao', 'comidas', [['cocada', 2, 'mel_lume 1 arroz 2', 3], ['mochi_flor', 2, 'arroz 3 folha_cerejeira 2', 4], ['chocolate_quente', 1, 'mel_lume 1 trigo_item 1 maca 1', 5], ['salada_lume', 1, 'cogumelo_lume 2 flor_branca 1 maca 1', 6], ['caril_dunas', 1, 'carne_crua 2 cacto 1 arroz 2', 9], ['moqueca', 1, 'peixe_cru 3 alga 2 mel_lume 1', 9]]);
faz('caldeirao', 'pocoes', [['tonico_estrada', 1, 'erva 2 mel_lume 1 vidro 1', 6], ['frasco_mare', 1, 'coral_azul 2 alga 2 vidro 1', 8], ['pocao_muralha', 1, 'casco 1 quitina 1 vidro 1', 14], ['pocao_aurora', 1, 'gelo_eterno 1 lirio_lua 2 vidro 1', 16], ['pocao_brasa', 1, 'escama_brasa 1 rubi 1 vidro 1', 14]]);
faz('bancada', 'materiais', [['couro', 1, 'casco 2'], ['po_estelar', 1, 'perola 1 gelo_eterno 1', 14]]);
// ================= lojas =================
const L = RPG._economia.LOJAS, poe = (l, ...k) => { if (L[l]) L[l].itens.push(...k); };
poe('comida', 'pao_queijo', 'tapioca', 'espetinho'); poe('estalagem', 'chocolate_quente', 'mochi_flor', 'espetinho'); poe('pocoes', 'tonico_estrada', 'frasco_mare', 'pocao_muralha'); poe('alquimia', 'tonico_estrada', 'pocao_aurora', 'pocao_brasa'); poe('itens', 'tonico_estrada'); poe('peixe', 'moqueca');
})();
