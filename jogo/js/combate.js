// Isekai Sandbox — combate: golpes por classe de arma, defesa, mira travada, projéteis de todo mundo e a tecla de interagir.
'use strict';
/* INTERFACE
   Combate.golpe(quem, { dano, alc, arco, elem, kx, ky, tipo, multi, yaw, alto }) → lista de quem levou. kx = empurrão, ky = quanto ergue. multi: máximo de alvos (padrão: todos)
   Combate.area(quem, x, y, z, raio, { dano, elem, kx, ky, tipo, cai }) → lista. O dano cai até 55% na borda (cai: 0 mantém igual)
   Combate.projetil({ de, x,y,z, dir:[x,y,z], vel, grav, raio, dano, elem, vida, area, aparencia, aoAcertar(e, tiro), alvo, guia, atravessa, tam, cor, kb, efeito:[chave,s,f] }) → tiro
      aparencia: flecha bala orbe orbe_g pagina lamina lanca_gelo pedra neve osso teia gosma veneno fogo raio sombra lanca espinho agua vento estatica luz
      guia = rad/s de curva até `alvo`; aoAcertar recebe null quando bate no chão; aparar devolve o tiro a quem atirou
   Combate.trava alvo travado ou null · travaMira() · trocaAlvo(1|-1) · soltaMira()
   Combate.combo { n, t, max } · Combate.alvo último ferido (para a barra de vida) · Combate.emLuta
   Combate.mira { on, k (tensão 0..1), abre (0..1), classe } para o retículo · Combate.pente { n, max, recarga 0..1 } ou null · Combate.carga 0..1
   Combate.para(segundos, ritmo) parada de tempo · Combate.efeito(ent, chave, segundos, força)
   Eventos: golpe(quem, item, dados) · acertou(e, { dano, crit, combo }) · combo(n) · combo-fim(n) · bloqueou(g) · aparou(g) · guarda-quebrada · esquiva-perfeita(g)
            carga-cheia · disparou(tiro) · tiro-bateu(tiro, e) · recarregando(s) · travou(e|null) · golpe-final(e) · interagiu(alvo) */
const Combate = (() => {
  let G = null;
  const PI = Math.PI, sen = Math.sin, cos = Math.cos, fx = () => typeof Fx !== 'undefined', rpg = () => typeof RPG !== 'undefined' ? RPG : null;
  const BUF = .27;                                  // o clique fica guardado este tempo à espera da brecha
  const T = { trava: null, alvo: null, combo: { n: 0, t: 0, max: 0 }, emLuta: false, mira: { on: false, k: 0, abre: 1, classe: null }, pente: null, carga: 0 };
  const S = { at: null, pend: 0, seg: 0, antes: false, idx: 0, fim: 9, carga: null, arco: null, solta: 0, rec: 0, recT: 1, pentes: {}, id: null,
    tLuta: 0, riposta: 0, furia: 0, semVista: 0, tAlvo: 0, tardios: [], tombos: [] };
  const B = { on: false, t: 0, fora: 9, quebra: 0, circ: null, bate: 0 };

  // ---------- golpes ----------
  // ac: ação de personagem.js · m: dano · arco em rad · al: alcance (× arma) · av: avanço em blocos · kb/up: empurrão · hs: parada de tempo · tr: tremor ·
  // r: duração (× cadência)
  // cx: cortes desenhados { g: inclinação, s: sentido, a: abertura, r: raio, l: largura, y: altura } · tiro: o que dispara · jan: janela de acerto em k ·
  // forte: não é interrompido
  const V = { g: 1.14, s: -1, a: 2.6, r: 1.05, l: 1.05 };          // corte vertical, de cima para baixo
  const GOLPES = {
    espada: { combo: [
      { ac: 'golpe1', m: 1, arco: 2.3, av: .8, kb: 3.4, hs: .035, cx: [{ g: .62, s: -1, a: 2.7 }] },
      { ac: 'golpe2', m: 1, arco: 2.5, av: .7, kb: 3.4, hs: .035, cx: [{ g: -.1, s: 1, a: 2.9 }] },
      { ac: 'estocada', m: 1.25, arco: 1, al: 1.2, av: 1.9, kb: 5, hs: .05, fura: 1 },
      { ac: 'golpe3', m: 1.9, arco: 1.7, al: 1.1, av: 1.3, kb: 9, up: 4.5, hs: .1, tr: .34, r: 1.4, forte: 1, cx: [V] }],
    corrida: { ac: 'estocada', m: 1.5, arco: 1.1, al: 1.2, av: 4, kb: 8, hs: .06, tr: .2, r: 1.15, fura: 1, eco: 1 },
    ar: [{ ac: 'golpe1', m: .9, arco: 2.6, av: 1.2, kb: 2, up: 5, hs: .035, cx: [{ g: .5, s: -1, a: 3 }] },
      { ac: 'golpe2', m: 1, arco: 2.8, av: 1.2, kb: 2, up: 5, hs: .035, cx: [{ g: -.35, s: 1, a: 3.2 }] }],
    carga: { ac: 'giro', m: 2.4, arco: 6.3, al: 1.35, av: .4, kb: 9, up: 4, hs: .1, tr: .4, r: 1.7, forte: 1, jan: [.24, .62],
      cx: [{ g: .06, s: 1, a: 6, r: 1.15, l: 1.2, d: .42 }], faz: laminaVeu } },
    katana: { combo: [
      { ac: 'golpe1', m: 1, arco: 2.5, av: 1.4, kb: 3, hs: .035, cx: [{ g: .02, s: 1, a: 2.9, l: .7 }] },
      { ac: 'golpe2', m: 1.05, arco: 2.1, av: .8, kb: 2.6, up: 3, hs: .035, cx: [{ g: -.8, s: -1, a: 2.8, l: .7 }] },
      { ac: 'giro', m: 1.2, arco: 6.3, av: .7, kb: 4, hs: .045, r: 1.25, jan: [.24, .62], cx: [{ g: -.05, s: 1, a: 5.6, l: .7, d: .34 }] },
      { ac: 'golpe3', m: 1.9, arco: 1.6, al: 1.15, av: 1.4, kb: 8, up: 3, hs: .1, tr: .3, r: 1.4, forte: 1,
        cx: [{ ...V, l: .8 }, { ...V, g: 1.2, l: .5, r: .9 }] }],
    corrida: { ac: 'golpe1', m: 1.6, arco: 2.6, av: 4.4, kb: 6, hs: .06, tr: .2, r: 1.2, eco: 1, cx: [{ g: .02, s: 1, a: 3, l: .8 }] },
    ar: [{ ac: 'golpe2', m: .9, arco: 2.6, av: 1.2, kb: 1.5, up: 5.5, hs: .03, cx: [{ g: -.7, s: -1, a: 3, l: .7 }] },
      { ac: 'giro', m: 1.1, arco: 6.3, av: .8, kb: 2, up: 5, hs: .04, jan: [.24, .62], cx: [{ g: .1, s: 1, a: 5.6, l: .7, d: .3 }] }],
    carga: { ac: 'golpe1', m: 2.6, arco: 2.6, av: 0, kb: 2, hs: 0, r: 2.1, forte: 1, jan: [2, 3], faz: iai, fazK: .27 } },
    montante: { combo: [
      { ac: 'golpe1', m: 1, arco: 2.8, av: .8, kb: 7, hs: .06, tr: .22, forte: 1, pesa: 1, cx: [{ g: .12, s: -1, a: 3, l: 1.2 }] },
      { ac: 'golpe2', m: 1.15, arco: 6.3, av: 1.1, kb: 8, hs: .07, tr: .26, r: 1.1, forte: 1, pesa: 1, jan: [.26, .6],
        cx: [{ g: .03, s: 1, a: 5.9, l: 1.3, d: .4 }] },
      { ac: 'golpe3', m: 1.8, arco: 1.6, al: 1.05, av: .9, kb: 9, up: 7, hs: .12, tr: .6, r: 1.15, forte: 1, pesa: 1, cx: [{ ...V, l: 1.4 }],
        faz: (P, a) => pancada(P, a, 2.2, .5) }],
    corrida: { ac: 'golpe2', m: 1.5, arco: 6.3, av: 3.2, kb: 10, up: 4, hs: .08, tr: .35, forte: 1, pesa: 1, jan: [.26, .6],
      cx: [{ g: .03, s: 1, a: 5.9, l: 1.3, d: .4 }] },
    ar: [{ ac: 'golpe1', m: 1.1, arco: 3, av: 1, kb: 4, up: 5, hs: .06, cx: [{ g: .3, s: -1, a: 3.2, l: 1.2 }] }],
    carga: { ac: 'golpe3', m: 2.7, arco: 1.8, al: 1.1, av: 1.4, kb: 10, up: 9, hs: .16, tr: 1, r: 1.35, forte: 1, pesa: 1,
      cx: [{ ...V, l: 1.7, r: 1.15 }], faz: racha } },
    lanca: { combo: [
      { ac: 'golpe1', m: 1, arco: .7, al: 1.05, av: .9, kb: 3.6, hs: .035, fura: 1 },
      { ac: 'golpe2', m: 1.05, arco: 2.9, av: .6, kb: 5, hs: .04, cx: [{ g: .05, s: -1, a: 3, r: .9, l: .7 }] },
      { ac: 'golpe3', m: 1.8, arco: .9, al: 1.2, av: 2, kb: 9, up: 3, hs: .09, tr: .3, r: 1.5, forte: 1, jan: [.34, .56], fura: 1.4,
        cx: [{ g: 0, s: 1, a: 5.6, r: .72, l: .6, d: .3 }] }],
    corrida: { ac: 'estocada', m: 1.6, arco: .8, al: 1.15, av: 4.8, kb: 10, hs: .07, tr: .25, r: 1.2, fura: 1.3, eco: 1 },
    ar: [{ ac: 'golpe2', m: 1, arco: 3.2, av: .8, kb: 3, up: 5, hs: .04, cx: [{ g: .2, s: -1, a: 3.2, r: .9, l: .7 }] },
      { ac: 'golpe1', m: 1, arco: .9, av: 1.4, kb: 3, up: 5, hs: .04, fura: 1 }],
    carga: { ac: 'golpe3', m: 2.6, arco: .9, al: 1.3, av: 5, kb: 12, up: 4, hs: .12, tr: .5, r: 1.6, forte: 1, jan: [.34, .6], fura: 2, eco: 1 } },
    adagas: { combo: [
      { ac: 'golpe1', m: 1, arco: 1.5, av: .7, kb: 1.6, hs: .022, r: 1.15, fura: .7 },
      { ac: 'golpe2', m: 1, arco: 2.2, av: .6, kb: 1.6, hs: .022, r: 1.15, cx: [{ g: .25, s: -1, a: 2.6, l: .5 }] },
      { ac: 'giro', m: 1.1, arco: 6.3, av: .7, kb: 2, hs: .025, r: 1.7, jan: [.22, .64], vezes: 2, cx: [{ g: .1, s: 1, a: 5.8, l: .5, d: .28 }] },
      { ac: 'golpe3', m: 1.8, arco: 2, av: 1.1, kb: 6, up: 2, hs: .07, tr: .2, r: 1.9,
        cx: [{ g: .75, s: -1, a: 2.6, l: .6 }, { g: -.75, s: 1, a: 2.6, l: .6 }] }],
    corrida: { ac: 'golpe3', m: 1.6, arco: 2, av: 4.4, kb: 5, hs: .05, r: 2, eco: 1, cx: [{ g: .75, s: -1, a: 2.6, l: .6 }, { g: -.75, s: 1, a: 2.6, l: .6 }] },
    ar: [{ ac: 'golpe2', m: 1, arco: 2.6, av: 1, kb: 1, up: 5, hs: .02, r: 1.2, cx: [{ g: .3, s: -1, a: 2.8, l: .5 }] },
      { ac: 'golpe1', m: 1, arco: 2, av: 1, kb: 1, up: 5, hs: .02, r: 1.2, fura: .7 }, { ac: 'giro', m: 1.1, arco: 6.3, av: .6, kb: 1, up: 5,
      hs: .025, r: 1.7, jan: [.22, .64], vezes: 2, cx: [{ g: .1, s: 1, a: 5.8, l: .5, d: .28 }] }],
    carga: { ac: 'giro', m: 1.05, arco: 6.3, al: 1.25, av: 3.4, kb: 1.5, hs: .03, tr: .25, r: 3.6, forte: 1, jan: [.2, .66], vezes: 5, eco: 1,
      cx: [{ g: .2, s: 1, a: 6, l: .6, d: .3 }, { g: -.25, s: 1, a: 6, l: .6, d: .4 }] } },
    martelo: { combo: [
      { ac: 'golpe1', m: 1, arco: 2.7, av: .8, kb: 9, hs: .07, tr: .28, forte: 1, pesa: 1, cx: [{ g: .1, s: -1, a: 2.9, l: 1 }] },
      { ac: 'golpe2', m: 1.1, arco: 2.1, av: .7, kb: 5, up: 8, hs: .07, tr: .28, forte: 1, pesa: 1, cx: [{ g: .8, s: 1, a: 2.7, l: 1 }] },
      { ac: 'golpe3', m: 1.7, arco: 1.6, av: .8, kb: 10, up: 6, hs: .12, tr: .6, r: 1.15, forte: 1, pesa: 1, cx: [{ ...V, l: 1.2 }],
        faz: (P, a) => pancada(P, a, 2.6, .55) }],
    corrida: { ac: 'salto', m: 1.7, arco: 1.8, av: 3.4, kb: 11, up: 6, hs: .12, tr: .6, r: 1.1, forte: 1, pesa: 1, jan: [.44, .6], fazK: .54,
      faz: (P, a) => pancada(P, a, 2.6, .5) },
    ar: [{ ac: 'golpe1', m: 1.1, arco: 3, av: .8, kb: 6, up: 4, hs: .06, cx: [{ g: .3, s: -1, a: 3, l: 1 }] }],
    carga: { ac: 'golpe3', m: 2.6, arco: 1.9, av: 1.2, kb: 12, up: 9, hs: .16, tr: 1.1, r: 1.3, forte: 1, pesa: 1, cx: [{ ...V, l: 1.5 }], faz: caldeira } },
    soco: { combo: [
      { ac: 'golpe1', m: 1, arco: 1.5, av: .6, kb: 3, hs: .03, soco: 1 }, { ac: 'golpe2', m: 1, arco: 1.5, av: .6, kb: 3, hs: .03, soco: 1 },
      { ac: 'golpe3', m: 2, arco: 1.6, av: 1.6, kb: 8, up: 4, hs: .08, tr: .25, r: 1.7, soco: 1.6, jan: [.44, .62], cx: [{ ...V, l: .6, r: .9 }] }],
    corrida: { ac: 'golpe3', m: 1.8, arco: 1.6, av: 3.6, kb: 9, up: 4, hs: .07, tr: .2, r: 1.7, soco: 1.4, jan: [.44, .62] },
      ar: [{ ac: 'golpe1', m: 1, arco: 2, av: 1, kb: 2, up: 5, hs: .03, soco: 1 }],
    carga: { ac: 'golpe1', m: 3.4, arco: 1.7, al: 1.3, av: 2.4, kb: 15, up: 5, hs: .12, tr: .6, r: 1.6, forte: 1, soco: 2.6 } },
    // magos: cada golpe solta orbes; de perto a haste ainda bate
    cajado: { combo: [
      { ac: 'golpe1', m: .35, al: .1, arco: 2, av: .15, kb: 4, hs: .02, tiro: { ap: 'orbe', m: 1 }, cx: [{ g: .4, s: -1, a: 2, r: .5, l: .5 }] },
        { ac: 'golpe2', m: .35, al: .1, arco: 2, av: .15, kb: 4, hs: .02, tiro: { ap: 'orbe', m: 1 }, cx: [{ g: -.1, s: 1, a: 2, r: .5, l: .5 }] },
      { ac: 'golpe3', m: .5, al: .1, arco: 3, av: 0, kb: 6, hs: .04, r: 1.5, tr: .15, tiro: { ap: 'orbe', m: .75, n: 3, leque: .5, sobe: .1 }, onda: 1 }],
    carga: { ac: 'conjura', m: .5, al: .12, arco: 6.3, av: 0, kb: 8, hs: 0, r: 1.8, forte: 1, tiro: { ap: 'orbe_g', m: 3, area: 3.2, vel: 17, kb: 9 },
      onda: 1 } },
    grimorio: { combo: [
      { ac: 'golpe1', m: .3, al: .1, arco: 2, av: 0, kb: 3, hs: 0, tiro: { ap: 'pagina', m: .55, n: 2, leque: .7, guia: 5.5, vel: 17 } },
        { ac: 'golpe2', m: .3, al: .1, arco: 2, av: 0, kb: 3, hs: 0, tiro: { ap: 'pagina', m: .55, n: 2, leque: 1.1, guia: 5.5, vel: 17 } },
      { ac: 'conjura', m: .3, al: .1, arco: 2, av: 0, kb: 3, hs: 0, r: 1.5, tiro: { ap: 'pagina', m: .5, n: 5, leque: 2, guia: 6, vel: 15, sobe: .5 } }],
    carga: { ac: 'invoca', m: .5, al: .12, arco: 6.3, av: 0, kb: 6, hs: 0, r: 2, forte: 1, fazK: .46, faz: ronda } },
    pistola: { combo: [{ ac: 'golpe1', m: 0, al: 0, arco: 0, av: -.12, kb: 0, r: .95, li: .7, fazK: .36, faz: estampido }] },
  };
  GOLPES.ferramenta = { ...GOLPES.espada, combo: GOLPES.espada.combo.slice(0, 2), carga: { ...GOLPES.espada.combo[3] } };
  GOLPES.cajado.corrida = GOLPES.cajado.combo[1]; GOLPES.grimorio.corrida = GOLPES.grimorio.combo[1]; GOLPES.cajado.ar = GOLPES.cajado.combo;
    GOLPES.grimorio.ar = GOLPES.grimorio.combo;
  const INTEIRAS = /^(giro|salto|estocada|conjura|invoca)$/, INT3 = { espada: [3], katana: [1, 3], montante: [2, 3], martelo: [3], lanca: [3],
    soco: [3], adagas: [3] };
  const corpoInteiro = (ac, cl) => INTEIRAS.test(ac) && ac !== 'conjura' ||
    (INT3[cl === 'ferramenta' ? 'espada' : cl] || []).includes(+ac.slice(-1)) && /^golpe/.test(ac);

  // ---------- quem pode apanhar ----------
  const manso = e => e.time === 'neutro' && (e.tipo === 'humano' || e.tipo === 'pip' || e.tipo === 'item' || e.def.guia);
  const atacavel = (e, mirado) => !e.morto && !e.def.intocavel && !e.oculto && hostil(G.player, e) &&
    (e.time !== 'neutro' || mirado && !manso(e) || e.bravo > 0 && !manso(e));
  const inimigo = e => !e.morto && !e.def.intocavel && !e.oculto && (e.time === 'monstro' || e.time === 'chefe');
  const paraYaw = (a, e) => Math.atan2(a.x - e.x, a.z - e.z), meio = e => e.y + (e.h || 1.6) * .55;
  const aVista = (P, e) => { const W = G.world, y = P.y + 1.4; return W.livre(P.x, y, P.z, e.x, clamp(y, e.y + .3, e.y + Math.max(.4, e.h - .15)),
    e.z) || W.livre(P.x, y, P.z, e.x, e.y + e.h * .9, e.z); };

  function efeito(e, k, s, f = 1) {
    const R = rpg(); if (R && R.efeito) { try { R.efeito(e, k, s, f, G.player); return; } catch (x) {} } const L = e.efeitos || (e.efeitos = []),
      q = L.find(v => v.k === k); if (q) { q.t = Math.max(q.t, s); q.f = f; } else L.push({ k, t: s, f });
  }
  // Dano do jogador: arma × golpe, atributos do RPG, crítico
  function rola(P, base, elem, it, bonus = 0) {
    const R = rpg(), certo = S.riposta > 0 || S.furia > 0 || Math.random() < bonus;
    if (R && R.dano) { if (certo && R.garanteCritico) R.garanteCritico(.05); const v = R.dano(P, base, elem); return { v, crit: !!R.critou }; }
    const crit = certo || Math.random() < .05 + (it && it.crit || 0); return { v: base * rnd(.93, 1.07) * (crit ? 1.6 : 1), crit };
  }
  // Um acerto do jogador: dano, empurrão, parada de tempo, contagem de combo
  function acerta(P, e, o) {
    const it = o.it, r = rola(P, o.base, o.elem, it, o.crit || 0), dx = e.x - P.x, dz = e.z - P.z, l = Math.hypot(dx, dz) || 1,
      nx = o.dir ? o.dir[0] : dx / l, nz = o.dir ? o.dir[2] : dz / l, kb = (o.kb || 0) * (r.crit ? 1.3 : 1), rip = S.riposta > 0;
    const n = G.ents.fere(e, { dano: r.v * (rip ? 1.5 : 1), elem: o.elem, de: P, kx: nx * kb, kz: nz * kb, ky: o.up || (kb > 5 ? 2.6 : 0),
      crit: r.crit, tipo: o.tipo || 'corpo' }); if (!n) return 0; if (!r.crit) e.flash = Math.min(e.flash, .4);
    const c = T.combo; c.n++; c.t = 3.2; c.max = Math.max(c.max, c.n); T.alvo = e; S.tAlvo = 6; S.tLuta = 7;
      if (e.time === 'monstro' && !e.voa && !S.tombos.some(q => q.e === e && (q.t = 0, q.x = nx, q.z = nz, true))) S.tombos.push({ e, t: 0, x: nx,
      z: nz, f: clamp((o.kb || 2) / 7, .35, 1.2) * Math.min(1, e.def.peso ?? 1) });
    if (o.efeito) efeito(e, ...o.efeito); if (o.forte && e.time !== 'chefe' && !e.morto) efeito(e, 'atordoado', .55, 1);
      const hs = (o.hs || 0) * (r.crit ? 1.7 : 1) * (rip ? 1.5 : 1) * (e.morto ? 1.4 : 1); if (hs) para(hs, .04);
    if (o.tr || r.crit) G.treme((o.tr || .1) + (r.crit ? .22 : 0));
      if (r.crit && fx() && !o.longe) Fx.corte(e.x, meio(e), e.z, { yaw: P.yaw, giro: rnd(-1.2, 1.2), raio: clamp(e.w * 2 + .8, 1.2, 3), arco: 2.4,
      larg: .5, cor: corArma(it, o.elem), dur: .2 });
    if (rip) { S.riposta = 0; if (fx()) Fx.numero(P.x, P.y + 2.1, P.z, 'CONTRA!', { cor: [1, .86, .4], tam: .9 });
      } Bus.emit('acertou', e, { dano: n, crit: r.crit, combo: c.n }); Bus.emit('combo', c.n); return n;
  }
  // cor do corte: a do elemento; sem elemento, aço comum risca azul-claro e arma rara usa a própria cor, mais viva
  const ACO = [.52, .8, 1], VIVAS = new Map();
  function corArma(it, elem) {
    if (elem && fx() && Fx.elem[elem]) return Fx.elem[elem]; if (!it || !it.col || !(it.rar >= 2)) return ACO; let c = VIVAS.get(it.key);
    if (!c) { const m = Math.min(...it.col), M = Math.max(...it.col); VIVAS.set(it.key, c = it.col.map(v => .3 + .7 * (v - m * .7) / (M - m * .7))); } return c;
  }

  // ---------- parada de tempo: vale o ritmo mais lento em curso; se outro módulo mexer em G.mult, larga ----------
  const relogio = { L: [], meu: false, antes: 1, pus: 1 };
  function para(dur, ritmo = .05, chave) { if (!G || G.opt.tremor === false && ritmo < .1 && dur < .2) return;
    const L = relogio.L, q = chave && L.find(v => v.chave === chave); if (q) q.t = Math.max(q.t, dur); else L.push({ t: dur, k: ritmo, chave });
    aplicaRitmo(); }
  function aplicaRitmo() {
    const R = relogio; if (R.meu && G.mult !== R.pus) { R.meu = false; R.L.length = 0; return; } if (!R.L.length) { if (R.meu) { G.mult = R.antes;
      R.meu = false; } return; }
    if (!R.meu) { R.antes = G.mult || 1; R.meu = true; } R.pus = G.mult = Math.min(...R.L.map(q => q.k)) * R.antes; }
  function passaRelogio(dt0) { const R = relogio; for (let i = 0; i < R.L.length; i++) if ((R.L[i].t -= dt0) <= 0) R.L.splice(i--, 1); aplicaRitmo();
    if (G.player) G.player.ritmo = R.meu && R.L.some(q => q.chave === 'veu') && !R.L.some(q => q.k < .1) ? Math.min(3, .78 / G.mult) : 1; }

  // ---------- começo, meio e fim de um golpe ----------
  const classe = it => !it ? 'soco' : it.tipo === 'arma' ? it.classe : it.tool ? 'ferramenta' : 'soco';
  function melhorAlvo(P, alc) {
    if (T.trava && !T.trava.morto) return T.trava; const mov = P.moveL > .3 ? Math.atan2(-P.wx, -P.wz) : P.yaw; let b = null, bs = 1e9;
    for (const e of G.ents.list) { if (!atacavel(e, e === G.aim.e)) continue; const d = Math.hypot(e.x - P.x, e.z - P.z) - e.w;
      if (d > alc || Math.abs(e.y - P.y) > 3.5 + e.h) continue;
      const y = paraYaw(P, e), a = Math.min(Math.abs(angDif(y, P.yaw)), Math.abs(angDif(y, mov)) + .15); if (a > 1.25 && d > .8) continue;
      const s = d + a * 2.6 - (e === G.aim.e ? 2 : 0) - (e === T.alvo ? .6 : 0); if (s < bs && aVista(P, e)) { bs = s; b = e; } } return b;
  }
  function inicia(P, tipo, it, cl, forca = 0) {
    const M = GOLPES[cl] || GOLPES.soco; let g; if (tipo === 'combo') { if (S.fim > .55) S.idx = 0; g = M.combo[S.idx++ % M.combo.length];
      } else if (tipo === 'ar') { const L = M.ar || M.combo; g = L[Math.min(L.length - 1, S.noAr++)]; } else g = M[tipo];
    const cad = it && it.cad || .36, vel = Math.max(.5, P.cadencia || 1), dur = cad * 1.5 * (g.r || 1) / vel,
      alc = (it && it.tipo === 'arma' && !g.tiro && cl !== 'pistola' ? it.alc : 2.5),
      alvo = melhorAlvo(P, g.tiro || cl === 'pistola' ? 30 : alc * (g.al || 1) + (g.av || 0) + 1.4);
    S.at = { g, it, cl, tipo, t: 0, k: 0, k0: 0, dur, alc: g.tiro || cl === 'pistola' ? 2.5 : alc * (g.al || 1), alvo,
      yaw: alvo && !(cl === 'pistola' && P.mira3) ? paraYaw(P, alvo) : P.yaw, feitos: new Set(), n: 0, forca,
      base: (it && it.dano || 4) * g.m * (tipo === 'carga' ? .55 + forca * .45 : 1) };
    S.pend = 0; S.carga = null; T.carga = 0; P.tremeCarga = 0; P.focoYaw = S.at.yaw; P.sw = 1; if (g.eco) P.gastaVigor(6);
  }
  // Relógio do golpe → k da animação: antecipa, estala, acompanha
  const relogioGolpe = (t, pesa) => { const a = pesa ? .36 : .26, b = pesa ? .47 : .4;
    return t < a ? .26 * (1 - (1 - t / a) ** 1.7) : t < b ? .26 + .2 * (t - a) / (b - a) : .46 + .54 * (t - b) / (1 - b); };
  function avanca(P, dt) {
    const a = S.at, g = a.g; a.k0 = a.k; a.t += dt / a.dur; a.k = Math.min(1, relogioGolpe(a.t, g.pesa)); const j = g.jan || [.33, .5];
    P.acao = { nome: g.ac, k: a.k, golpe: true, inteira: corpoInteiro(g.ac, a.cl) };
      if (a.alvo && !a.alvo.morto && a.k < .4) a.yaw += angDif(paraYaw(P, a.alvo), a.yaw) * Math.min(1, dt * 14); P.focoYaw = a.yaw;
      P.freio = a.t < .62 ? g.tiro ? .5 : .16 : .62;
    if (!a.saiu && a.k >= .24) { a.saiu = true; investe(P, a); Bus.emit('golpe', P, a.it, g); if (g.cx || g.fura || g.soco) a.risca = true; }
    if (a.risca && a.k >= (g.jan ? g.jan[0] : .29)) { a.risca = false; risca(P, a); }
    if (a.k0 < j[1] && a.k >= j[0]) { if (g.vezes) { const q = Math.floor((a.k - j[0]) / (j[1] - j[0]) * g.vezes);
      if (q !== a.vez) { a.vez = q; a.feitos.clear(); if (q > 0 && g.cx) risca(P, a, q); } } varre(P, a); }
    if (g.tiro && !a.atirou && a.k >= .4) { a.atirou = true; solta(P, a, g.tiro); } if (g.faz && !a.fez && a.k >= (g.fazK || .42)) { a.fez = true;
      g.faz(P, a); }
    if (a.t >= 1) fimGolpe(P);
  }
  function fimGolpe(P) { S.at = null; S.fim = 0; P.acao = null; P.focoYaw = null; P.freio = 1; if (!P.esq) P.avanco = null; }
  // Passo à frente: encosta no alvo sem atravessar
  function investe(P, a) {
    const g = a.g; let av = g.av || 0; const e = a.alvo; if (e && av > 0) { const d = Math.hypot(e.x - P.x, e.z - P.z) - e.w - .95;
      av = clamp(d, 0, av * 1.7); } if (!P.was && !P.swim && !P.fly) { P.flutua = a.dur * .62; if (P.vy < 1) P.vy = 1;
      } if (Math.abs(av) < .08 || a.tipo === 'queda') return;
    const y = a.yaw, dur = Math.max(.06, a.dur * (g.pesa ? .16 : .19) + (g.av > 3 ? .06 : 0));
      P.avanco = { x: -sen(y), z: -cos(y), vel: av / dur, t: 0, dur, eco: g.eco, cor: g.eco ? corArma(a.it, a.it && a.it.elem) : null };
  }
  // Fere tudo que o arco alcança, cada alvo uma vez
  function varre(P, a) {
    const g = a.g, elem = a.it && a.it.tipo === 'arma' ? a.it.elem : null;
    for (const e of G.ents.list) { if (a.feitos.has(e) || !atacavel(e, e === a.alvo)) continue; const dx = e.x - P.x, dz = e.z - P.z,
      d = Math.hypot(dx, dz); if (d - e.w > a.alc || e.y > P.y + 2.7 || e.y + e.h < P.y - .8) continue;
      if (g.arco < 6 && d > e.w + .4 && Math.abs(angDif(Math.atan2(-dx, -dz), a.yaw)) > g.arco / 2 + Math.atan2(e.w, Math.max(d, .3))) continue;
        if (d > e.w + .9 && !aVista(P, e)) continue;
      a.feitos.add(e); const n = acerta(P, e, { base: a.base * (a.vez > 0 ? .9 : 1), elem, it: a.it, kb: g.kb, up: g.up, hs: g.hs, tr: g.tr,
        forte: g.forte && g.m >= 1.5, crit: a.tipo === 'contra' ? .35 : 0 }); if (n && a.it && a.it.tool) P.gasta(2);
        if (n) P.coice(rnd(-.012, .012), g.forte ? -.03 : -.01, (Math.random() - .5) * (g.forte ? .05 : .015)); }
  }
  // Desenho do corte: meia-lua no plano do golpe, ou linha de estocada
  function risca(P, a, q = 0) {
    if (!fx()) return; const g = a.g, it = a.it, elem = it && it.tipo === 'arma' && it.elem, cor = corArma(it, elem), y = P.y + 1.12,
      fp = G.cam3 === 0, f = [-sen(a.yaw), 0, -cos(a.yaw)], R0 = Math.max(1.5, a.alc * .74), px = P.x + (fp ? f[0] * .3 : 0),
      pz = P.z + (fp ? f[2] * .3 : 0);
    for (const c of g.cx || []) Fx.corte(px, y + (c.y || 0) - (fp ? .15 : 0), pz,
      { yaw: a.yaw + q * 1.7, pitch: g.arco > 6 ? 0 : clamp(P.pitch * .35, -.3, .3), giro: c.g + (q ? rnd(-.35, .35) : 0), raio: R0 * (c.r || 1),
      arco: c.a, larg: c.l || .9, sentido: c.s, cor, dur: c.d || .26, segue: P });
    if (g.fura) { const L = a.alc * .95 + (g.av || 0) * .3, k = g.fura;
      for (let i = 0; i < 12; i++) { const s = rnd(.4, L), r = (1 - s / L) * .32 * k + .03, t = Math.random() * 6.28;
      Fx.parte({ x: P.x + f[0] * s + f[2] * cos(t) * r, y: y + .12 + sen(t) * r, z: P.z + f[2] * s - f[0] * cos(t) * r, vx: f[0] * 17, vy: 0,
      vz: f[2] * 17, vida: rnd(.1, .2), tam: rnd(.08, .16) * k, tam2: 0, cel: 'faisca', estica: .11, cor, forca: 2.4, nucleo: 1, arrasto: 5, curva: 3 }); }
      Fx.onda(P.x + f[0] * L * .72, y + .1, P.z + f[2] * L * .72, { raio: .9 * k, cor, dur: .22, normal: f }); }
    if (g.soco) { const s = a.alc * .7; Fx.onda(P.x + f[0] * s, y + .2, P.z + f[2] * s, { raio: .55 * g.soco, cor: [1, .95, .8], dur: .2,
      normal: f }); if (g.soco > 2) { Fx.solta('vento', P.x + f[0] * 1.6, y, P.z + f[2] * 1.6, { dir: f, esc: 1.4 });
      Fx.onda(P.x + f[0] * 2.4, y + .2, P.z + f[2] * 2.4, { raio: 2, cor: [1, .85, .5], dur: .34, normal: f }); } }
    if (it && it.key === 'katana_sakura') Fx.solta('petala', P.x + f[0] * 1.4, y, P.z + f[2] * 1.4, { n: .6 });
      else if (elem === 'fogo' && g.m >= 1.4) Fx.solta('brasa', P.x + f[0] * 1.6, y, P.z + f[2] * 1.6, { n: 1.6 });
      else if (elem === 'gelo') Fx.solta('neve', P.x + f[0] * 1.8, y, P.z + f[2] * 1.8, { n: .6 });
  }

  // ---------- golpes especiais ----------
  const elemDe = a => a.it && a.it.tipo === 'arma' ? a.it.elem : null, frenteDe = y => [-sen(y), 0, -cos(y)];
  const chaoEm = (x, y, z) => { const W = G.world;
    for (let i = 1; i > -4; i--) if (W.solid(Math.floor(x), Math.floor(y + i - 1), Math.floor(z)) && !W.solid(Math.floor(x), Math.floor(y + i),
    Math.floor(z))) return Math.floor(y + i); return y; };
  // pancada no chão: anel, poeira e estilhaços
  function pancada(P, a, raio, k) {
    const f = frenteDe(a.yaw), x = P.x + f[0] * a.alc * .62, z = P.z + f[2] * a.alc * .62, y = chaoEm(x, P.y, z), cor = corArma(a.it, elemDe(a));
      area(P, x, y + .3, z, raio, { dano: a.base * k, elem: elemDe(a), kx: 6, ky: 5, it: a.it, feitos: a.feitos });
    if (fx()) { const b = G.world.em(x, y - .5, z); Fx.onda(x, y + .06, z, { raio: raio * 1.35, cor, dur: .42 });
      Fx.solta('terra', x, y, z, { bloco: b > 0 ? b : 2, esc: .8 + raio * .16 }); Fx.solta('faisca', x, y + .2, z, { cor, n: 1.6, esc: 1.2 });
      } G.treme(.2 + raio * .1); P.coice(0, -.07);
  }
  // espada carregada: meia-lua de energia que atravessa a fila de inimigos
  function laminaVeu(P, a) { if (a.forca < .95) return; const f = frenteDe(a.yaw), al = a.alvo,
    dir = al ? X34.un([al.x - P.x, meio(al) - P.y - 1.1, al.z - P.z]) : [f[0] * cos(P.pitch), sen(P.pitch) * .6, f[2] * cos(P.pitch)];
    projetil({ de: P, x: P.x + f[0], y: P.y + 1.1, z: P.z + f[2], dir, vel: 27, raio: .9, dano: a.base * .55, elem: elemDe(a), vida: .75,
      aparencia: 'lamina', atravessa: 8, it: a.it, kb: 7, cor: corArma(a.it, elemDe(a)) }); }
  // katana carregada: some num risco e os cortes aparecem depois
  function iai(P, a) {
    const f = frenteDe(a.yaw), W = G.world, d = 4 + 5 * a.forca, h = W.ray(P.x, P.y + .9, P.z, f[0], 0, f[2], d + .6, true),
      D = Math.max(.4, h ? h.t - .6 : d), cor = corArma(a.it, elemDe(a)), x0 = P.x, z0 = P.z, L = [];
      P.avanco = { x: f[0], z: f[2], vel: D / .13, t: 0, dur: .13, eco: true, cor }; P.invul = Math.max(P.invul, .3);
    for (const e of G.ents.list) { if (!atacavel(e, e === a.alvo) || Math.abs(e.y - P.y) > 3) continue;
      const s = (e.x - x0) * f[0] + (e.z - z0) * f[2], l = Math.abs((e.x - x0) * f[2] - (e.z - z0) * f[0]);
      if (s > -.6 && s < D + 1.4 && l < 1.5 + e.w) L.push(e); }
    if (fx()) { Fx.feixe(x0, P.y + 1.05, z0, x0 + f[0] * D, P.y + 1.05, z0 + f[2] * D, { cor, larg: .07, dur: .3 });
      Fx.onda(x0, P.y + 1, z0, { raio: 1.8, cor, dur: .3, normal: f }); } P.coice(0, 0, .05);
    S.tardios.push({ t: .34, faz() { for (const e of L) { if (e.morto) continue;
      for (let i = 0; i < 3; i++) if (fx()) Fx.corte(e.x, meio(e), e.z, { yaw: a.yaw + rnd(-.5, .5), giro: rnd(-1.5, 1.5), raio: e.w + 1.5,
      arco: 2.6, larg: .5, sentido: i & 1 ? 1 : -1, cor, dur: .24 + i * .05 });
      acerta(P, e, { base: a.base, elem: elemDe(a), it: a.it, kb: 4, up: 4, hs: .1, tr: .45, forte: 1, crit: .25 }); }
      if (L.length && fx() && a.it && a.it.key === 'katana_sakura') Fx.solta('petala', P.x, P.y + 1.2, P.z, { n: 2.5, esc: 1.4 }); } });
  }
  // montante carregado: a rachadura corre pelo chão
  function racha(P, a) {
    pancada(P, a, 2.4, .5); const f = frenteDe(a.yaw), n = Math.round(3 + a.forca * 4), cor = corArma(a.it, elemDe(a));
      for (let i = 1; i <= n; i++) S.tardios.push({ t: i * .055, faz() { const s = a.alc * .62 + i * 1.5, x = P.x0r + f[0] * s, z = P.z0r + f[2] * s,
      y = chaoEm(x, P.y0r, z);
      if (fx()) { Fx.solta('terra', x, y, z, { bloco: Math.max(1, G.world.em(x, y - .5, z)), esc: .7 });
        Fx.coluna(x, y, z, { raio: .35, alt: 2.4, cor, dur: .35, runas: false }); } area(P, x, y + .4, z, 1.7,
        { dano: a.base * .5, elem: elemDe(a) || 'terra', kx: 3, ky: 8, it: a.it, feitos: a.feitos }); G.treme(.12); } }); P.x0r = P.x; P.y0r = P.y;
        P.z0r = P.z;
  }
  // martelo a vapor carregado: a caldeira solta tudo
  function caldeira(P, a) { pancada(P, a, 4.2, .6); const f = frenteDe(a.yaw), x = P.x + f[0] * a.alc * .62, z = P.z + f[2] * a.alc * .62,
    y = chaoEm(x, P.y, z); if (fx()) { Fx.solta('explosao', x, y + .4, z, { n: .7, esc: .75 }); for (let i = 0; i < 8; i++) { const q = i / 8 * 6.28;
    Fx.solta('vapor', x, y + .3, z, { dir: [cos(q) * 1.5, .35, sen(q) * 1.5], n: .8, esc: 1.3 }); } } }
  // grimório carregado: as páginas orbitam e partem uma a uma
  function ronda(P, a) { const n = 4 + Math.round(a.forca * 5);
    if (fx()) Fx.circulo(P.x, P.y + .05, P.z, { tipo: 'invoca', raio: 2.2, cor: corArma(a.it, elemDe(a)), dur: 1.1 });
    for (let i = 0; i < n; i++) S.tardios.push({ t: i * .07, faz() { const q = i / n * 6.28 + P.yaw, al = melhorAlvo(P, 30);
    projetil({ de: P, x: P.x + cos(q) * 1.3, y: P.y + 1.5, z: P.z + sen(q) * 1.3, dir: [cos(q) * .6, .8, sen(q) * .6], vel: 16, raio: .3,
      dano: (a.it && a.it.dano || 8) * .8, elem: elemDe(a), vida: 3, aparencia: 'pagina', alvo: al, guia: 7.5, it: a.it, kb: 2 }); } }); }

  // ponto de onde sai o tiro e para onde ele vai: o centro da tela, ou o alvo travado (com antecipação)
  function boca(P, alto = 1.35, fr = .55) { const y = P.focoYaw ?? P.yaw, L = P.lamina, f = frenteDe(y);
    if (L && Math.hypot(L.ponta[0] - P.x, L.ponta[2] - P.z) < 2.4 && L.ponta[1] > P.y + .5) { const q = L.ponta, W = G.world;
    if (W.livre(P.x, P.y + 1.3, P.z, q[0], q[1], q[2])) return q.slice(); } return [P.x + f[0] * fr, P.y + alto, P.z + f[2] * fr]; }
  function miraDe(P, o, vel = 30, grav = 0, alvo = T.trava) {
    if (alvo && !alvo.morto) { let t = Math.hypot(alvo.x - o[0], meio(alvo) - o[1], alvo.z - o[2]) / vel;
      const p = [alvo.x + (alvo.vx || 0) * t * .8, meio(alvo) + grav * t * t / 2, alvo.z + (alvo.vz || 0) * t * .8];
      return X34.un([p[0] - o[0], p[1] - o[1], p[2] - o[2]]); }
    const c = G.cam0, d = G.camDir, s = G.cam3 ? Math.max(0, (P.x - c[0]) * d[0] + (P.y + 1.5 - c[1]) * d[1] + (P.z - c[2]) * d[2]) : 0,
      q = [c[0] + d[0] * s, c[1] + d[1] * s, c[2] + d[2] * s], h = G.world.ray(q[0], q[1], q[2], d[0], d[1], d[2], 90, true),
      e = G.ents.raio(q[0], q[1], q[2], d, h ? h.t : 90, v => atacavel(v, true)), t = e ? e.t + .2 : h ? h.t : 90;
    const p = [q[0] + d[0] * t, q[1] + d[1] * t, q[2] + d[2] * t]; return Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) < 1.6 ? d.slice()
      : X34.un([p[0] - o[0], p[1] - o[1], p[2] - o[2]]);
  }
  // Orbes e páginas dos magos. Sem alvo travado, curvam de leve para quem está perto da mira
  function solta(P, a, q) {
    const o = boca(P), al = T.trava || (a.alvo && Math.abs(angDif(paraYaw(P, a.alvo), P.yaw)) < .5 ? a.alvo : null), vel = q.vel || 26,
      d = miraDe(P, o, vel, 0, al), n = q.n || 1, elem = elemDe(a), cor = corArma(a.it, elem), fr = a.tipo === 'carga' ? .5 + a.forca * .5 : 1;
    if (a.tipo === 'carga' && P.mana !== undefined) P.mana = Math.max(0, P.mana - 6);
      for (let i = 0; i < n; i++) { const s = n > 1 ? (i / (n - 1) - .5) * q.leque : 0,
      v = X34.un([d[0] * cos(s) + d[2] * sen(s), d[1] + (q.sobe || 0), d[2] * cos(s) - d[0] * sen(s)]);
      projetil({ de: P, x: o[0], y: o[1], z: o[2], dir: v, vel, raio: q.ap === 'orbe_g' ? .6 : .3, dano: (a.it && a.it.dano || 8) * q.m * fr, elem,
        vida: 2.4, area: (q.area || 0) * fr, aparencia: q.ap, alvo: al, guia: q.guia || (al ? 2.6 : 0), it: a.it, kb: q.kb || 3.5, cor }); }
    if (fx()) { Fx.solta('estrela', o[0], o[1], o[2], { cor, n: .5, esc: .7 }); Fx.luz(o[0], o[1], o[2], 5, cor, .2);
      if (a.g.onda) Fx.onda(P.x, P.y + .08, P.z, { raio: 2.6, cor, dur: .4, normal: [0, 1, 0] });
      Fx.circulo(o[0] + d[0] * .25, o[1] + d[1] * .25, o[2] + d[2] * .25, { tipo: 'arcano', raio: q.area ? 1.1 : .5, cor, dur: .34, normal: d });
      } P.coice(0, .02);
  }

  // ---------- arco ----------
  function arqueiro(P, dt, it, segura) {
    const M = T.mira; if (S.solta > 0) { S.solta -= dt; const k = 1 - S.solta / .42; P.acao = { nome: 'arco', k: .41 + k * .59, golpe: true };
      P.focoYaw = T.trava ? paraYaw(P, T.trava) : P.yaw; if (S.solta <= 0) { P.acao = null; P.focoYaw = null; } if (k < .55) return; }
    if (!S.arco && S.pend > 0 && !P.esq) { S.arco = { k: 0, auto: !segura }; S.pend = 0; }
    const A = S.arco; if (!A) { P.freio = P.mira3 ? .5 : 1; if (P.mira3 && S.solta <= 0) { P.acao = { nome: 'arco', k: .13, golpe: true };
      P.focoYaw = T.trava ? paraYaw(P, T.trava) : P.yaw; } else if (S.solta <= 0) { P.acao = null; P.focoYaw = null; } M.k = 0; return; }
    if (!segura) A.auto = true; A.k = Math.min(1, A.k + dt / (it.cad * 1.3)); M.k = A.k; P.freio = .5;
      P.acao = { nome: 'arco', k: lerp(.14, .375, Math.min(1, A.k * 1.5)), golpe: true }; P.focoYaw = T.trava ? paraYaw(P, T.trava) : P.yaw;
      P.tremeCarga = A.k >= 1 ? .35 : 0;
    if (A.k >= 1 && !A.cheio) { A.cheio = true; Bus.emit('carga-cheia');
      if (fx()) { const o = boca(P, 1.4, .7); Fx.solta('estrela', o[0], o[1], o[2], { cor: corArma(it, it.elem), n: .7, esc: .7 }); } }
    if (A.auto && A.k >= .26) { const q = A.k, o = [P.x - sen(P.focoYaw) * .55 - cos(P.focoYaw) * .1, P.y + 1.42,
      P.z - cos(P.focoYaw) * .55 + sen(P.focoYaw) * .1], grav = 11, vel = 26 + 36 * q, d = miraDe(P, o, vel, T.trava ? grav : 0), ch = q >= 1;
      projetil({ de: P, x: o[0], y: o[1], z: o[2], dir: d, vel, grav, raio: .16, dano: it.dano * (.35 + .65 * q) * (ch ? 1.35 : 1), elem: it.elem,
        vida: 6, aparencia: 'flecha', atravessa: ch ? 1 : 0, it, kb: 2 + 4 * q, crit: ch ? .2 : 0, cor: corArma(it, it.elem), brilho: q });
      S.arco = null; S.solta = .42; P.tremeCarga = 0; P.coice(0, .035 + q * .03, .01);
        if (fx()) Fx.onda(o[0] + d[0] * .5, o[1] + d[1] * .5, o[2] + d[2] * .5, { raio: (.3 + q * .3) * (G.cam3 ? 1 : .5), cor: corArma(it, it.elem),
        dur: .22, normal: d }); Bus.emit('golpe', P, it, { ac: 'arco', forca: q }); }
  }
  // Pontinhos da trajetória, já com a queda da flecha
  function trajeto(P) {
    const A = S.arco, it = P.arma; if (!A || A.k < .3 || !it || !fx() || !P.mira3) return;
      const o = [P.x - sen(P.yaw) * .55 - cos(P.yaw) * .1, P.y + 1.42, P.z - cos(P.yaw) * .55 + sen(P.yaw) * .1], vel = 26 + 36 * A.k, g = 11,
      d = miraDe(P, o, vel, T.trava ? g : 0), cor = corArma(it, it.elem), R = G.R, cam = G.cam0, W = G.world;
      let p = o.slice(), v = [d[0] * vel, d[1] * vel, d[2] * vel];
    for (let i = 0; i < 34; i++) { const h = .024; for (let j = 0; j < 2; j++) { v[1] -= g * h; p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h;
      } if (W.solid(Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2]))) { R.letreiro(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2], .5, .5,
      Fx.cel.anel, [cor[0] * 1.6, cor[1] * 1.6, cor[2] * 1.6, .8]); break; }
      if (i < 3) continue; const k = (1 - i / 34) * A.k, s = .07 + Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]) * .0035;
        R.letreiro(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2], s, s, Fx.cel.disco, [cor[0] * k, cor[1] * k, cor[2] * k, k * .8]); }
  }

  // ---------- pistola a vapor ----------
  const PENTE = { pistola_vapor: 6, canhao_tita: 3 };
  function pistoleiro(P, dt, it, segura) {
    const mx = PENTE[it.key] || 6; if (S.pentes[it.key] === undefined) S.pentes[it.key] = mx; const n = S.pentes[it.key];
      T.pente = { n, max: mx, recarga: S.rec > 0 ? 1 - S.rec / S.recT : 1 };
    if (S.rec > 0) { S.rec -= dt; P.recarrega = Math.max(.001, S.rec / S.recT); P.freio = .75;
      if (fx() && Math.random() < dt * 14) { const f = frenteDe(P.corpoYaw);
      Fx.solta('vapor', P.x + f[0] * .45, P.y + 1.15, P.z + f[2] * .45, { n: .5, esc: .5, dir: [0, .8, 0] });
      } if (S.rec <= 0) { S.pentes[it.key] = mx; P.recarrega = 0; Bus.emit('recarregou');
      if (fx()) Fx.solta('faisca', P.x, P.y + 1.2, P.z, { n: .6 }); } return; }
    if (S.at) { avanca(P, dt); if (S.at && S.at.t < .7) return; } if (n <= 0) { S.at && fimGolpe(P); S.rec = S.recT = it.cad * 3.4; S.pend = 0;
      P.acao = null; P.focoYaw = null; Bus.emit('recarregando', S.rec); return; }
    if ((S.pend > 0 || segura) && !P.esq) { inicia(P, 'combo', it, 'pistola'); return; } if (!S.at) { P.freio = P.mira3 ? .55 : 1;
      if (P.mira3) { P.acao = { nome: 'golpe1', k: .36, golpe: true }; P.focoYaw = T.trava ? paraYaw(P, T.trava) : P.yaw; } else { P.acao = null;
      P.focoYaw = null; } }
  }
  function estampido(P, a) {
    const it = a.it, tita = it.key === 'canhao_tita', o = boca(P, 1.4, .7), vel = tita ? 52 : 78,
      d = miraDe(P, o, vel, 0, T.trava || (P.mira3 ? null : a.alvo)), esp = P.mira3 ? .004 : .02; S.pentes[it.key]--;
      for (let i = 0; i < 3; i++) d[i] += rnd(-esp, esp);
    projetil({ de: P, x: o[0], y: o[1], z: o[2], dir: d, vel, raio: tita ? .4 : .16, dano: it.dano, elem: it.elem, vida: 1.4, area: tita ? 2.4 : 0,
      aparencia: tita ? 'raio' : 'bala', it, kb: tita ? 8 : 3.5, cor: tita ? undefined : [1, .72, .32] });
    if (fx()) { Fx.solta('faisca', o[0], o[1], o[2], { n: 1.2, dir: d });
      Fx.parte({ x: o[0] + d[0] * .2, y: o[1] + d[1] * .2, z: o[2] + d[2] * .2, vida: .08, tam: (tita ? 1.5 : .9) * (G.cam3 ? 1 : .42), tam2: .2,
      cel: 'impacto', cor: corArma(null, it.elem || 'fogo'), forca: 2, giro: Math.random() * 6 });
      Fx.solta('vapor', o[0], o[1], o[2], { n: tita ? 2 : 1, esc: tita ? .9 : .6, dir: [d[0] * .5 + d[2] * .5, .4, d[2] * .5 - d[0] * .5] });
      Fx.luz(o[0], o[1], o[2], 7, [2.4, 1.4, .5], .12); }
    P.coice(rnd(-.02, .02), tita ? .12 : .06, rnd(-.02, .02)); G.treme(tita ? .35 : .14);
  }

  // ---------- queda com a arma ----------
  function mergulha(P, it, cl) {
    const g = { ac: 'salto', m: 1.6, arco: 6.3, kb: 8, up: 7, hs: .12, tr: .7, forte: 1 };
      S.at = { g, it, cl, tipo: 'queda', t: 0, k: .1, k0: 0, dur: 1, yaw: P.yaw, alc: 2.6, feitos: new Set(), base: (it && it.dano || 4) * g.m,
      y0: P.y, alvo: null }; S.pend = 0; P.focoYaw = P.yaw; P.vy = Math.max(P.vy, 4.5); P.flutua = 0; P.gastaVigor(8);
    P.mergulho = false; Bus.emit('golpe', P, it, g);
  }
  function cai(P, dt) {
    const a = S.at; if (P.fly) { P.mergulho = false; fimGolpe(P); return; } a.t += dt; P.freio = .3; P.focoYaw = a.yaw; if (a.bateu === undefined) { a.k = Math.min(.36, .1 + a.t * 1.6);
      if (a.t > .17 && !P.mergulho && !P.was && !a.desce) { a.desce = true; a.y0 = P.y; P.vy = -14; P.mergulho = v => bate(P, a, v); }
      if (P.swim || a.t > 3 || P.was && !a.desce && a.t > .25 || a.desce && !P.mergulho && a.bateu === undefined) { P.mergulho = false; fimGolpe(P); return; }
      if (a.desce && fx()) for (let i = 0; i < 2; i++) Fx.parte({ x: P.x + rnd(-.5, .5), y: P.y + rnd(.4, 2), z: P.z + rnd(-.5, .5), vy: 10,
        vida: .16, tam: .1, tam2: 0, cel: 'faisca', estica: .16, cor: corArma(a.it, elemDe(a)), forca: 2, nucleo: 1 }); }
    else { a.bateu += dt; a.k = Math.min(1, .5 + a.bateu * 1.35); if (a.bateu > .4) { fimGolpe(P); return; } } P.acao = { nome: 'salto', k: a.k,
      golpe: true, inteira: true };
  }
  function bate(P, a, v) {
    a.bateu = 0; const q = clamp((a.y0 - P.y) * .09, 0, 1.6), raio = 2.7 + q * 1.1, f = frenteDe(a.yaw), x = P.x + f[0] * .8, z = P.z + f[2] * .8,
      cor = corArma(a.it, elemDe(a)); area(P, x, P.y + .3, z, raio, { dano: a.base * (1 + q), elem: elemDe(a), kx: 8, ky: 7, it: a.it, hs: .13,
      forte: 1 });
    if (fx()) { const b = G.world.em(x, P.y - .4, z); Fx.onda(x, P.y + .06, z, { raio: raio * 1.25, cor, dur: .45, larg: .26 });
      Fx.solta('terra', x, P.y, z, { bloco: b > 0 ? b : 2, esc: 1.1 + q * .3, n: 1.4 }); Fx.solta('faisca', x, P.y + .3, z, { cor, n: 2, esc: 1.3 });
      } G.treme(.55 + q * .3); P.coice(0, -.12, rnd(-.04, .04)); if (G.snd && G.snd.play) G.snd.play('pouso_forte', { v: .8 + q * .25 });
  }

  // ---------- comando do botão esquerdo (chamado por P.bate a cada quadro). true = o combate usou o clique ----------
  function comanda(P, dt, segura) {
    G = P.G; const s = P.item, arma = P.arma, it = arma || (s ? thing(s.id) : null), cl = arma ? arma.classe : it && it.tool && s.id >= 256
      ? 'ferramenta' : 'soco', id = s ? s.id : -1; if (id !== S.id) { if (S.id !== null) larga(P); S.id = id; }
    if (segura && !S.antes) S.pend = BUF; S.antes = segura; S.seg = segura ? S.seg + dt : 0; S.pend -= dt;
      if (S.pend > 0 && S.at && S.at.k > .3) S.pend = Math.max(S.pend, .12); S.fim += dt; if (P.was || P.swim) S.noAr = 0;
      if (cl !== 'pistola') T.pente = null; T.mira.classe = cl;
    defesa(P, dt, arma, it); if (P.esq) { P.freio = 1; return !!arma; } if (P.tonto > 0) return true; const tool = it && s.id >= 256 ? it : null;
    if (cl === 'arco') { arqueiro(P, dt, it, segura); return true; } if (cl === 'pistola') { pistoleiro(P, dt, it, segura); return true; }
    if (B.on) { if (S.pend > 0 && B.t > .08) { solta_guarda(P); } else return true; }
    const a = S.at; if (a && a.tipo === 'queda') { cai(P, dt); return true; }
    if (a) { avanca(P, dt); const b = S.at; if (!b) return true; const li = b.g.li || (b.g.pesa ? .66 : .56); if (b.t < li) return true;
      if (S.pend > 0) { b.k = 1; S.fim = 0; comeca(P, tool, cl); return true; } if (S.seg > .24 && b.t > li + .06 && b.tipo !== 'carga') {
      S.at = null; S.carga = { t: 0 }; S.fim = 0; } return true; }
    if (S.carga) { carrega(P, dt, tool, cl, segura); return true; }
    // sem arma: só luta se houver alguém na frente ou nada para minerar
    if (!arma) { const e = G.aim.e, luta = e && atacavel(e, true) && P.perto(e, 2.2) || T.trava && P.perto(T.trava, 2.2);
      if (!luta && (G.aim.h || S.pend <= 0)) { if (!P.bloqueando) P.freio = 1; return false; } }
    if (S.pend > 0) { comeca(P, tool, cl); return true; } P.freio = P.bloqueando ? .45 : 1; return !!arma;
  }
  function comeca(P, it, cl) {
    if (P.swim) return inicia(P, 'combo', it, cl); const M = GOLPES[cl];
    // voando no criativo a sequência do ar recomeça, e ninguém é puxado para o chão
    if (P.fly) { if (S.fim > .55 || S.noAr >= (M.ar || M.combo).length) S.noAr = 0; return inicia(P, 'ar', it, cl); }
      if (!P.was && P.noAr > .12) { if (P.pitch < -.62 || S.noAr >= (M.ar || M.combo).length && !M.combo[0].tiro || P.I.agacha) return mergulha(P,
      it, cl); return inicia(P, 'ar', it, cl); }
    if (P.esqFim < .32 && M.corrida && !M.combo[0].tiro) { inicia(P, 'corrida', it, cl); S.at.tipo = 'contra'; P.esqFim = 9; return;
      } if (P.corre && P.spd > 5.6 && M.corrida) return inicia(P, 'corrida', it, cl); inicia(P, 'combo', it, cl);
  }
  // Golpe carregado: segura a pose de antecipação enquanto a luz se junta na lâmina
  function carrega(P, dt, it, cl, segura) {
    const c = S.carga, M = GOLPES[cl], g = M.carga; c.t += dt; const k = clamp((c.t - .08) / .62, 0, 1); T.carga = k; P.freio = .38;
      P.focoYaw = T.trava ? paraYaw(P, T.trava) : P.yaw; P.tremeCarga = k;
      P.acao = { nome: g.ac, k: Math.min(g.ac === 'conjura' || g.ac === 'invoca' ? .4 : .235, c.t * .9), golpe: true, inteira: corpoInteiro(g.ac, cl) };
    if (fx() && (c.p = (c.p || 0) - dt) <= 0) { c.p = .035; const o = P.lamina ? P.lamina.ponta : [P.x, P.y + 1.2, P.z],
      b = P.lamina ? P.lamina.base : o, m = Math.random(), x = lerp(b[0], o[0], m), y = lerp(b[1], o[1], m), z = lerp(b[2], o[2], m),
      q = Math.random() * 6.28, r = rnd(.6, 1.2), cor = corArma(it, it && it.elem), dx = cos(q) * r, dz = sen(q) * r, dy = rnd(-.6, .8);
      Fx.parte({ x: x + dx, y: y + dy, z: z + dz, vx: -dx * 4, vy: -dy * 4, vz: -dz * 4, vida: .24, tam: rnd(.06, .13), tam2: .02, cel: 'faisca',
        estica: .1, cor, forca: 2.4, nucleo: 1 });
        if (k > .25 && Math.random() < .5) Fx.parte({ x, y, z, vida: .16, tam: .1 + k * .12, tam2: .02, cel: 'estrela', cor, forca: 1.4, nucleo: 1,
        giro: q }); }
    P.brilhoCorpo = { cor: corArma(it, it && it.elem), k: k * .5 + (c.cheia ? .2 * sen(G.t * 22) : 0) };
    if (k >= 1 && !c.cheia) { c.cheia = true; Bus.emit('carga-cheia'); P.coice(0, .015);
      if (fx()) { const o = P.lamina ? P.lamina.ponta : [P.x, P.y + 1.3, P.z], cor = corArma(it, it && it.elem);
      Fx.solta('estrela', o[0], o[1], o[2], { cor, n: 1.2, esc: .7 }); Fx.onda(P.x, P.y + .08, P.z, { raio: 2.2, cor, dur: .4, normal: [0, 1, 0] }); } }
    if (segura) return; S.carga = null; T.carga = 0; P.tremeCarga = 0; if (k < .3) { P.acao = null; P.focoYaw = null; S.fim = 0; return;
      } P.gastaVigor(6 + k * 10); inicia(P, 'carga', it, cl, k);
  }
  function larga(P) { S.at = S.carga = S.arco = null; S.solta = S.rec = 0; S.idx = 0; T.carga = 0; T.mira.k = 0; P.acao = null; P.focoYaw = null;
    P.freio = 1; P.tremeCarga = 0; P.recarrega = 0; P.flutua = 0; P.mergulho = false; if (!P.esq) P.avanco = null; }
  // Levou um golpe ou esquivou: o que estava fazendo para
  function interrompe(esquiva, pesado) { const P = G && G.player; if (!P) return; if (esquiva) { const r = S.rec, m = S.recT; larga(P); S.rec = r;
    S.recT = m; solta_guarda(P); return; } if (S.at && S.at.g.forte && !pesado) return; larga(P);
    if (pesado) { P.tonto = .3; T.combo.n = 0; } else P.tonto = Math.max(P.tonto, .12); }

  // ---------- defesa: botão direito ----------
  function defesa(P, dt, arma, it) {
    const cl = arma && arma.classe, longe = cl === 'arco' || cl === 'pistola', esc = !!P.equip.escudo, tem = arma ? !longe : esc &&
      (!P.item || it && it.tool), quer = G.rd && !P.usou && !Criativo.carimbo && !P.esq && !P.fly && !P.swim && !P.escada && P.tonto <= 0;
      B.quebra = Math.max(0, B.quebra - dt); S.riposta = Math.max(0, S.riposta - dt); S.furia = Math.max(0, S.furia - dt);
    P.mira3 = longe && quer && S.rec <= 0; P.lente = cl === 'arco' ? .36 : .3; const M = T.mira; M.on = P.mira3 || !!S.arco;
      M.abre = clamp((P.mira3 ? .15 : .6) + P.spd * .05 - (S.arco ? S.arco.k * .3 : 0), 0, 1);
      const q = P.miraPose || (P.miraPose = { k: 0, lado: 0 }); q.k += ((M.on || cl === 'pistola' && S.at ? 1 : 0) - q.k) * Math.min(1, dt * 14);
      q.lado = cl === 'arco' ? -.95 : -.5;
    if (B.on) { B.t += dt; if (!quer || !tem) solta_guarda(P);
      else { P.freio = .42; P.acao = { nome: 'bloqueia', k: Math.min(.5, .06 + B.t * 1.9), golpe: true };
      P.focoYaw = T.trava ? paraYaw(P, T.trava) : P.yaw; if (B.bate > 0) { B.bate -= dt; P.acao.k = .2 + B.bate * .3; } barreira(P, cl); } return; }
    B.fora += dt; if (!quer || !tem || B.quebra > 0 || P.vigor <= 0 && G.modo !== 'criativo') return;
      if (S.at && S.at.t > .22 && S.at.t < (S.at.g.forte ? .7 : .5)) return; if (!P.was && P.noAr > .2) return;
    larga(P); B.on = true; B.t = 0; B.bate = 0; B.janela = B.fora > .28 ? esc ? .24 : .2 : .07; P.escudo = P.bloqueando = true;
  }
  function solta_guarda(P) { if (!B.on) return; B.on = false; B.fora = 0; P.escudo = P.bloqueando = false; P.acao = null; P.focoYaw = null;
    P.freio = 1; if (B.circ) { B.circ.fim(); B.circ = null; } }
  // magos erguem um círculo rúnico como escudo
  function barreira(P, cl) { if (cl !== 'cajado' && cl !== 'grimorio' || !fx()) return; const f = frenteDe(P.corpoYaw), it = P.arma,
    x = P.x + f[0] * .95, y = P.y + 1.05, z = P.z + f[2] * .95;
    if (!B.circ) B.circ = Fx.circulo(x, y, z, { tipo: 'arcano', raio: 1.05, cor: corArma(it, it.elem), dur: 9e3, normal: f }); B.circ.x = x;
    B.circ.y = y; B.circ.z = z; B.circ.n = f; }
  // P.fere pergunta aqui antes de perder vida. Devolve o golpe (talvez mais fraco) ou null
  function defende(P, g) {
    S.tLuta = 7; if (!B.on || g.tipo === 'chama' && g.dano < 3) return g; const de = g.de && g.de.x !== undefined ? g.de : g.kx ||
      g.kz ? { x: P.x - g.kx, z: P.z - g.kz } : null; if (de && Math.abs(angDif(paraYaw(P, de), P.corpoYaw)) > 1.25) return g;
      const f = frenteDe(P.corpoYaw), x = P.x + f[0] * .75, y = P.y + 1.2, z = P.z + f[2] * .75;
    if (B.t < B.janela && g.tipo !== 'imparavel') {   // aparo: o ataque volta contra quem atacou
      S.riposta = 1.5; T.aparou = G.t; B.t = Math.min(B.t, .02); P.vigor = Math.min(P.vigorMax, P.vigor + 14);
        if (g.de && !g.de.morto && g.tipo !== 'projetil') { efeito(g.de, 'atordoado', g.de.time === 'chefe' ? .7 : 1.8, 1);
        const l = Math.hypot(g.de.x - P.x, g.de.z - P.z) || 1; if ((g.de.def && g.de.def.peso || 1) > .15) { g.de.vx += (g.de.x - P.x) / l * 5;
        g.de.vz += (g.de.z - P.z) / l * 5; } }
      para(.16, .04); G.treme(.45); P.coice(0, .04, .05); if (fx()) { Fx.solta('bloqueio', x, y, z, { cor: [1, .85, .4], n: 1.8, esc: 1.35 });
        Fx.onda(x, y, z, { raio: 2.6, cor: [1, .86, .45], dur: .36, normal: f });
        Fx.numero(P.x, P.y + 2.1, P.z, 'APARO!', { cor: [1, .88, .42], tam: 1.1, vx: 0 }); } Bus.emit('aparou', g); return null; }
    const esc = !!P.equip.escudo, custo = g.dano * (esc ? .42 : .85) + 3; P.gastaVigor(Math.min(custo, Math.max(1, P.vigor)), 1.1); B.bate = .2;
      P.recuo = .16; P.vx -= f[0] * (esc ? 2.4 : 4); P.vz -= f[2] * (esc ? 2.4 : 4); G.treme(.2); P.coice(0, .03, rnd(-.03, .03));
      if (fx()) Fx.solta('bloqueio', x, y, z, { n: .7, esc: .85, cor: corArma(P.arma, P.arma && P.arma.elem) });
    if (P.vigor <= 0 && G.modo !== 'criativo') { solta_guarda(P); B.quebra = 1.4; P.tonto = .75; P.dor = 1; G.treme(.6);
      if (fx()) { Fx.solta('critico', x, y, z, { cor: [1, .4, .3], n: .8 });
      Fx.numero(P.x, P.y + 2.1, P.z, 'GUARDA QUEBRADA', { cor: [1, .4, .32], tam: .8, vx: 0 }); } Bus.emit('guarda-quebrada');
      return { ...g, dano: g.dano * .5, kx: 0, kz: 0 }; }
    Bus.emit('bloqueou', g); const sobra = g.dano * (esc ? .06 : .28); return sobra < 1 ? null : { ...g, dano: sobra, kx: 0, ky: 0, kz: 0, bloqueado: 1 };
  }
  // Esquiva no último instante: o Véu segura o tempo e o próximo golpe é certeiro
  function quaseAcertou(P, g) {
    if (P.esq.perf || !g.de || G.t - (S.tPerf || -9) < 1.5) return; P.esq.perf = true; S.tPerf = G.t; S.furia = 2.6; S.tLuta = 7;
      P.vigor = Math.min(P.vigorMax, P.vigor + 24); P.invul = Math.max(P.invul, .5); para(1.15, .24, 'veu');
    if (fx()) { Fx.numero(P.x, P.y + 2.2, P.z, 'ESQUIVA PERFEITA', { cor: [.55, .95, 1], tam: .85, vx: 0 });
      Fx.onda(P.x, P.y + .9, P.z, { raio: 7, cor: [.4, .85, 1], dur: .5, larg: .12, normal: [0, 1, 0] });
      Fx.solta('eter', P.x, P.y + 1, P.z, { cor: [.5, .92, 1], n: 1.8, esc: 1.3 }); } Bus.emit('esquiva-perfeita', g);
  }

  // Quem apanha verga o corpo para o lado da pancada e volta num quarto de segundo
  function tomboDosAlvos(dt) {
    for (let i = 0; i < S.tombos.length; i++) { const q = S.tombos[i], e = q.e, k = Math.min(1, (q.t += dt) / .27), fim = k >= 1 || e.fora || e.morto,
      a = fim ? 0 : sen(PI * Math.sqrt(k)) * .42 * q.f, s = sen(e.yaw), c = cos(e.yaw);
      if (e.est !== 'ataque' || fim) e.pitch = (q.x * s + q.z * c) * a; e.roll = -(q.x * c - q.z * s) * a; if (fim) S.tombos.splice(i--, 1); }
  }

  // ---------- mira travada ----------
  const paraTravar = r => { const P = G.player, L = []; for (const e of G.ents.list) { if (!inimigo(e)) continue;
    const d = Math.hypot(e.x - P.x, e.y - P.y, e.z - P.z); if (d > r + e.w) continue; const a = angDif(paraYaw(P, e), P.yaw);
    if (Math.abs(a) > 1.35 && d > 5) continue; if (aVista(P, e)) L.push({ e, d, a }); } return L; };
  function trava(e) { if (T.trava === e) return; T.trava = e || null; S.semVista = 0; Bus.emit('travou', T.trava); }
  // T: trava no melhor alvo; de novo, passa para o próximo; sem outro, solta
  function travaMira() { const L = paraTravar(30); if (!T.trava) { L.sort((a, b) => Math.abs(a.a) * 9 + a.d * .45 - Math.abs(b.a) * 9 - b.d * .45);
    trava(L[0] && L[0].e); if (!L[0]) { G.player.semAlvo = G.t; } return T.trava; }
    const v = S.visitados || (S.visitados = new Set()); v.add(T.trava);
      const q = L.filter(o => o.e !== T.trava && !v.has(o.e)).sort((a, b) => a.d - b.d)[0]; if (q) trava(q.e);
      else { v.clear(); trava(null); } return T.trava; }
  function trocaAlvo(lado) { if (!T.trava) return; const P = G.player, a0 = angDif(paraYaw(P, T.trava), P.yaw),
    q = paraTravar(30).filter(o => o.e !== T.trava && (o.a - a0) * -lado > .04).sort((a, b) => Math.abs(a.a - a0) - Math.abs(b.a - a0))[0];
    if (q) trava(q.e); }
  function vigiaTrava(dt) {
    const e = T.trava, P = G.player; if (!e) { S.visitados && S.visitados.clear(); return; } if (e.fora || e.morto || !G.ents.list.includes(e)) {
      const q = paraTravar(16).filter(o => o.e !== e).sort((a, b) => a.d + Math.abs(a.a) * 3 - b.d - Math.abs(b.a) * 3)[0]; trava(q ? q.e : null);
      return; }
    const d = Math.hypot(e.x - P.x, e.z - P.z); if (d > 38 + e.w || P.morto) return trava(null); S.semVista = aVista(P, e) ? 0 : S.semVista + dt;
      if (S.semVista > 3) trava(null);
  }

  // ---------- golpes de qualquer um (inimigos, companheiros, magias) ----------
  function* alvosDe(quem) { const P = G.player; if (quem !== P && hostil(quem, P) && !P.morto) yield P;
    for (const e of G.ents.list) { if (e === quem || e.morto || e.def.intocavel || e.oculto) continue;
    if (quem === P ? !atacavel(e, e === G.aim.e) : !hostil(quem, e)) continue; yield e; } }
  function aplicaGolpe(quem, e, o, nx, nz, k = 1) {
    const P = G.player; if (quem === P) return acerta(P, e, { base: o.dano * k, elem: o.elem, it: o.it, kb: o.kx || 0, up: o.ky, dir: [nx, 0, nz],
      hs: o.hs, tr: o.tr, forte: o.forte, tipo: o.tipo, efeito: o.efeito, crit: o.crit, longe: o.longe });
    let d = o.dano * k; const R = rpg(); if (R && R.dano && quem && quem.comp) { const r = R.dano(quem, d, o.elem);
      d = r && typeof r === 'object' ? r.dano ?? d : r > 0 ? r : d; } const n = G.ents.fere(e,
      { dano: d, elem: o.elem, de: quem, kx: nx * (o.kx || 0), kz: nz * (o.kx || 0), ky: o.ky, tipo: o.tipo || 'corpo', crit: o.crit === true });
      if (n && o.efeito && !(e === P && B.on)) efeito(e, ...[].concat(o.efeito)); return n;
  }
  function golpe(quem, o) {
    G = G || window.VEU; const yaw = o.yaw ?? (quem === G.player ? quem.focoYaw ?? quem.corpoYaw : quem.yaw), arco = o.arco ?? 1.8,
      alc = (o.alc ?? 2.4) + (quem.w || .3) * (quem === G.player ? 0 : 1), L = [], mx = o.multi === false ? 1 : typeof o.multi === 'number' ? o.multi
      : 99, C = [];
    for (const e of alvosDe(quem)) { const dx = e.x - quem.x, dz = e.z - quem.z, d = Math.hypot(dx, dz);
      if (d - e.w > alc || e.y > quem.y + (o.alto ?? (quem.h || 1.7) + .9) || e.y + e.h < quem.y - .9) continue;
      if (arco < 6 && d > e.w + .35 && Math.abs(angDif(Math.atan2(-dx, -dz), yaw)) > arco / 2 + Math.atan2(e.w, Math.max(.3, d))) continue;
      C.push([d, e, dx / (d || 1), dz / (d || 1)]); }
    C.sort((a, b) => a[0] - b[0]); for (const [, e, x, z] of C) { if (L.length >= mx) break; if (aplicaGolpe(quem, e, o, x, z)) L.push(e); } return L;
  }
  function area(quem, x, y, z, raio, o) {
    G = G || window.VEU; const L = []; for (const e of [...alvosDe(quem)]) { if (o.feitos && o.feitos.has(e)) continue;
      const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz), h = Math.max(0, d - e.w), dy = y < e.y ? e.y - y : y > e.y + e.h ? y - e.y - e.h : 0,
      r = Math.hypot(h, dy); if (r > raio) continue;
      if (o.feitos) o.feitos.add(e); const k = 1 - (o.cai ?? .45) * (r / raio);
        if (aplicaGolpe(quem, e, { tipo: 'area', ...o }, dx / (d || 1), dz / (d || 1), k)) L.push(e); } return L;
  }

  // ---------- projéteis ----------
  const tiros = [], fincadas = [];
  // tam: sprite · ra: largura do rastro · mod: modelo · gira: rad/s · pa: partículas por segundo e célula · bate: preset do impacto
  const AP = {
    flecha: { mod: 'arma.flecha', ao: 'x', ra: .05, finca: 1 }, espinho: { mod: 'tiro.cristal', cor: [.5, .95, .45], ra: .06, finca: 1 },
      lanca: { mod: 'tiro.lanca', ra: .1, tr: 1, finca: 1 },
    bala: { cel: 'brilho', tam: .34, nu: .16, ra: .055, bate: 'faisca' }, orbe: { cel: 'brilho', tam: .95, nu: .34, anel: .62, ra: .2, pa: 34,
      cp: 'brilho' }, orbe_g: { cel: 'brilho', tam: 2.3, nu: .95, anel: 1.7, ra: .5, pa: 80, cp: 'losango', luz: 9 },
    pagina: { mod: 'tiro.pagina', ra: .13, gira: 9, pa: 16, cp: 'losango', brilha: .5 }, lamina: { mod: 'tiro.lamina', ra: .55, brilha: 1, pa: 60,
      cp: 'faisca', luz: 7 }, lanca_gelo: { mod: 'tiro.cristal', ra: .16, pa: 26, cp: 'floco', cor: [.6, .9, 1], esc: 1.6 },
      pedra: { mod: 'tiro.pedra', gira: 7, pa: 8, cp: 'grao', cor: [.7, .64, .6], opaco: 1, bate: 'terra' },
    neve: { mod: 'tiro.neve', gira: 5, pa: 18, cp: 'floco', cor: [.9, .96, 1], bate: 'neve' },
      osso: { mod: 'tiro.osso', gira: 14, ra: .05, cor: [1, .96, .86] }, teia: { cel: 'esporo', tam: .7, nu: .3, cor: [.95, .96, 1], ra: .08, pa: 12,
      cp: 'brilho' }, gosma: { mod: 'tiro.gota', gira: 3, pa: 14, cp: 'bolha', cor: [.4, .9, 1], brilha: .4 },
      veneno: { mod: 'tiro.gota', gira: 3, pa: 20, cp: 'bolha', cor: [.6, 1, .25], brilha: .5 },
    fogo: { cel: 'chama', tam: .95, nu: .3, ra: .22, pa: 46, cp: 'chama0', cor: [1, .5, .16], luz: 7, chama: 1 },
      raio: { cel: 'eletrica', tam: 1.1, nu: .4, ra: .14, pa: 40, cp: 'eletrica1', cor: [1, .88, .35], luz: 7 },
      sombra: { cel: 'alma', tam: .9, nu: .1, ra: .24, pa: 26, cp: 'losango', cor: [.62, .28, 1] },
      agua: { mod: 'tiro.gota', gira: 4, pa: 34, cp: 'gota', cor: [.4, .75, 1], ra: .14, brilha: .3 },
      vento: { cel: 'onda', tam: 1, ra: .2, pa: 30, cp: 'faisca', cor: [.6, 1, .85] }, estatica: { cel: 'estatica', tam: .8, ra: .12, pa: 34,
      cp: 'estatica', cor: [1, .35, .9] }, luz: { cel: 'estrela', tam: 1.1, nu: .4, ra: .16, pa: 26, cp: 'estrela', cor: [1, .92, .6] },
  };
  AP.bola_neve = AP.neve; AP.corte = AP.lamina; AP.gelo = AP.lanca_gelo; AP.rocha = AP.pedrada = AP.terra = AP.pedra; AP.brasa = AP.fogo;
    AP.eter = AP.fogofatuo = AP.orbe; AP.cuspe = AP.gosma; AP.ruido = AP.estatica; AP.natureza = AP.espinho; AP.faisca = AP.raio;
  function modelos() {
    const M = Reg.modelo, novo = (k, fn) => { if (!M[k]) M[k] = () => { const m = new Malha(); fn(m); return m; }; };
    novo('tiro.cristal', m => { m.cor(0xdff4ff, { mat: 'olho', emis: .35, contorno: .8 });
      m.torno([[0, -.42], [.075, -.12], [.085, 0], [0, .62]], 0, 0, 0, 6, { duro: 1 }); });
      novo('tiro.pedra', m => { m.cor(0x8d8794); m.esfera(0, 0, 0, .34, .3, .32, 7, { duro: 1 }); m.cor(0xa9a2ae);
      m.esfera(.12, .1, .06, .22, .2, .24, 6, { duro: 1 }); });
    novo('tiro.neve', m => { m.cor(0xf4faff, { emis: .12 }); m.esfera(0, 0, 0, .3, .28, .3, 9); m.esfera(.1, .12, .05, .18, .17, .18, 7); });
      novo('tiro.gota', m => { m.cor(0xffffff, { slot: 1, mat: 'olho', emis: .4 });
      m.torno([[0, -.26], [.17, -.2], [.23, -.04], [.17, .12], [.07, .26], [0, .42]], 0, 0, 0, 9); });
    novo('tiro.osso', m => { m.cor(0xf2ead6); m.tubo([[0, -.2, 0], [0, .2, 0]], [.035, .035], { seg: 6 });
      for (const s of [-1, 1]) for (const x of [-1, 1]) m.esfera(x * .035, s * .22, 0, .05, .05, .045, 6); });
      novo('tiro.lanca', m => { m.cor(0x6b4a3a); m.tubo([[0, -.9, 0], [0, .5, 0]], .022, { seg: 6 }); m.cor(0xd6dcec, { mat: 'metal' });
      m.extruda([[-.06, .5], [.06, .5], [0, .95]], .03, 0, 0, 0, { chanfro: .014 }); });
    novo('tiro.pagina', m => { for (const c of [0xfff6df, 0xf3e4bd]) { m.cor(c, { emis: .35, contorno: .7 });
      } m.pano(5, 4, (u, v) => [(u - .5) * .26, (v - .5) * .36, sen(u * PI) * .045], {}); m.cor(0x7a4ad0, { emis: .9, contorno: 0 });
      for (let i = 0; i < 4; i++) m.caixa(0, .1 - i * .07, .05, .16 - (i === 3 ? .07 : 0), .014, .006); });
    novo('tiro.lamina', m => { const n = 18, A = [], C = [];
      for (let i = 0; i <= n; i++) { const t = (i / n - .5) * 2.5, w = cos(t / 2.5 * PI) * .34 + .004; A.push([sen(t) * 1.5, cos(t) * 1.5 - 1]);
      C.push([sen(t) * (1.5 - w), cos(t) * (1.5 - w) - 1]); } m.cor(0xffffff, { slot: 1, mat: 'energia', contorno: 0 });
      m.extruda([...A, ...C.reverse()], .05, 0, 0, 0, { chanfro: .02 }); });
  }
  function projetil(o) {
    G = G || window.VEU; const d = X34.un(o.dir || [0, 0, -1]), v = o.vel ?? 20, nome = AP[o.aparencia] ? o.aparencia : AP[o.elem] ? o.elem : 'orbe',
      a = AP[nome], cor = o.cor || (o.elem && fx() && nome !== 'fogo' ? Fx.elem[o.elem] : null) || a.cor || [.55, .8, 1];
    const t = { ...o, nome, ap: a, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, vel: v, grav: o.grav || 0, raio: o.raio ?? .25, vida: o.vida ?? 4,
      dano: o.dano ?? 5, area: o.area || 0, alvo: o.guia && o.guia.x !== undefined ? o.guia : o.alvo, guia: o.guia && o.guia.x !== undefined ? 1.7
      : o.guia || 0, atravessa: o.atravessa || 0, tam: o.tam || 1, cor, t: 0, p: 0, giro: Math.random() * 6, feitos: null,
      time: o.time || o.de && o.de.time || 'monstro' };
    tiros.push(t); if (tiros.length > 160) tiros.shift(); Bus.emit('disparou', t); return t;
  }
  // Primeiro ponto em que o segmento toca a caixa do alvo, crescida pelo raio do tiro
  function tocaCaixa(px, py, pz, d, len, e, r) { let a = 0, b = len; const lo = [e.x - e.w - r, e.y - r, e.z - e.w - r],
    hi = [e.x + e.w + r, e.y + e.h + r, e.z + e.w + r], o = [px, py, pz];
    for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-6) { if (o[i] < lo[i] || o[i] > hi[i]) return -1; continue;
    } let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]; if (p > q) { const s = p; p = q; q = s; } if (p > a) a = p; if (q < b) b = q;
    if (a > b) return -1; } return a; }
  function voa(dt) {
    const W = G.world, P = G.player; for (let i = 0; i < tiros.length; i++) { const t = tiros[i]; t.t += dt;
      if (t.t > t.vida) { some(t, null); tiros.splice(i--, 1); continue; }
      if (t.guia && t.alvo && !t.alvo.morto && t.t > .08) { const v = Math.hypot(t.vx, t.vy, t.vz) || 1,
        q = X34.un([t.alvo.x - t.x, meio(t.alvo) - t.y, t.alvo.z - t.z]), c = [t.vx / v, t.vy / v, t.vz / v],
        an = Math.acos(clamp(X34.dot(c, q), -1, 1)), k = an < 1e-3 ? 1 : Math.min(1, t.guia * dt * (1 + t.t) / an),
        n = X34.un([lerp(c[0], q[0], k), lerp(c[1], q[1], k), lerp(c[2], q[2], k)]); t.vx = n[0] * v; t.vy = n[1] * v; t.vz = n[2] * v; }
      t.vy -= t.grav * dt; const dx = t.vx * dt, dy = t.vy * dt, dz = t.vz * dt, len = Math.hypot(dx, dy, dz) || 1e-6,
        d = [dx / len, dy / len, dz / len], h = W.ray(t.x, t.y, t.z, d[0], d[1], d[2], len, true); let mt = h ? h.t : len, me = null; const de = t.de || t;
      const testa = e => { if (t.visual || e === t.de || t.feitos && t.feitos.has(e)) return; const q = tocaCaixa(t.x, t.y, t.z, d, mt, e, t.raio);
        if (q >= 0) { mt = q; me = e; } }; if (de !== P && !P.morto && hostil(de, P)) testa(P);
        for (const e of G.ents.list) { if (e.morto || e.def.intocavel || e.oculto) continue; if (de === P ? atacavel(e, true) : hostil(de, e)) testa(e); }
      t.x += d[0] * mt; t.y += d[1] * mt; t.z += d[2] * mt; if (!t.molhou && fx() && LIQ[Math.max(0, W.em(t.x, t.y, t.z))]) { t.molhou = 1;
        Fx.solta('respingo', t.x, Math.floor(t.y) + .9, t.z); if (t.ap.mod) { t.vx *= .45; t.vy *= .45; t.vz *= .45; } }
      if (me) { if (acertaTiro(t, me, d) === 'volta') continue; (t.feitos = t.feitos || new Set()).add(me);
        if (t.atravessa-- > 0 && !t.area) continue; some(t, me); tiros.splice(i--, 1); } else if (h) { some(t, null, h, d); tiros.splice(i--, 1); } }
  }
  const avisaTiro = (t, e) => { if (t.aoAcertar) try { t.aoAcertar(e, t); } catch (x) { console.error('tiro', x); } };
  function acertaTiro(t, e, d) {
    const P = G.player, o = { dano: t.dano, elem: t.elem, kx: t.kb ?? 3, ky: t.sobe ?? 1.6, tipo: 'projetil', it: t.it, crit: t.de === P ? t.crit ||
      0 : false, efeito: t.efeito, hs: t.de === P ? .025 : 0, longe: 1 }; if (t.area) return;
    T.aparou = 0; const n = aplicaGolpe(t.de || t, e, o, d[0], d[2]); if (n) avisaTiro(t, e); Bus.emit('tiro-bateu', t, e);
    if (e === P && T.aparou === G.t && T.aparou) { const v = t.vel * 1.35, q = t.de && t.de.x !== undefined && !t.de.morto
      ? X34.un([t.de.x - t.x, meio(t.de) - t.y, t.de.z - t.z]) : [-d[0], -d[1], -d[2]]; t.vx = q[0] * v; t.vy = q[1] * v; t.vz = q[2] * v;
      t.grav = 0; t.alvo = t.de; t.guia = 4; t.de = P; t.time = 'jogador'; t.dano *= 1.6; t.t = 0; t.it = null; t.feitos = null; return 'volta'; }
  }
  function some(t, e, h, d) {
    const a = t.ap, P = G.player; if (h) { avisaTiro(t, null); Bus.emit('tiro-bateu', t, null); } if (t.area && (e || h || t.explode !== false)) {
      const L = t.visual ? [] : area(t.de || t, t.x, t.y, t.z, t.area, { dano: t.dano, elem: t.elem, kx: t.kb ?? 7, ky: 5, it: t.it, efeito: t.efeito,
      hs: t.de === P ? .07 : 0, tr: t.de === P ? .3 : 0 }); for (const q of L) avisaTiro(t, q);
      if (fx()) { const s = t.area / 3.4; Fx.solta('explosao', t.x, t.y, t.z, { cor: t.cor, elem: t.elem, n: .7, esc: s });
        if (t.elem && Fx.presets[t.elem] && t.elem !== 'fogo') Fx.solta(t.elem, t.x, t.y, t.z, { esc: 1.2 * s });
        } G.treme(clamp(1.1 - Math.hypot(t.x - P.x, t.z - P.z) / 18, 0, .6)); return; }
    if (!fx()) return; if (h && a.finca && d) { fincadas.push({ x: t.x - d[0] * .1, y: t.y - d[1] * .1, z: t.z - d[2] * .1, d: d.slice(), m: a.mod,
      t: 14, a, cor: t.cor }); if (fincadas.length > 28) fincadas.shift(); Fx.solta('faisca', t.x, t.y, t.z, { n: .5, esc: .7, cor: [1, .92, .7] });
      Fx.solta('passo', t.x, t.y - .05, t.z, { n: 1 }); return; }
    if (e && a.finca && t.dano && !e.morto && e !== P) { const c = cos(-e.yaw), s = sen(-e.yaw), rx = t.x + d2(t, 0) * .1 - e.x,
      rz = t.z + d2(t, 2) * .1 - e.z, v = [d2(t, 0), d2(t, 1), d2(t, 2)];
      fincadas.push({ e, x: rx * c + rz * -s * -1 * 1, y: t.y - e.y, z: rz * c - rx * s, yaw: e.yaw, rx, rz, d: v, m: a.mod, t: 7, a, cor: t.cor });
      if (fincadas.length > 28) fincadas.shift(); }
    if (!e && !h) { Fx.parte({ x: t.x, y: t.y, z: t.z, vida: .25, tam: .6 * t.tam, tam2: 0, cel: 'brilho', cor: t.cor, forca: 1.5 }); return;
      } const b = a.bate || (t.elem && Fx.presets[t.elem] ? t.elem : 'estrela');
      Fx.solta(b, t.x, t.y, t.z, { cor: b === 'terra' ? undefined : t.cor, n: .6, esc: .75 * t.tam });
      if (!a.mod) { Fx.onda(t.x, t.y, t.z, { raio: 1.1 * t.tam, cor: t.cor, dur: .28, normal: h ? h.n : d || [0, 1, 0] });
      Fx.luz(t.x, t.y, t.z, 4, t.cor, .16); }
  }
  const d2 = (t, i) => [t.vx, t.vy, t.vz][i] / (Math.hypot(t.vx, t.vy, t.vz) || 1);
  // matriz que leva o eixo principal do modelo (+y, ou +x nas flechas) para a direção do voo
  const M12 = new Float32Array(12); function rumo(x, y, z, d, s, giro, eixoX) {
    const r = X34.un(X34.crz(d, Math.abs(d[1]) > .97 ? [1, 0, 0] : [0, 1, 0])), u = X34.crz(r, d), c = cos(giro), q = sen(giro),
    a = [r[0] * c + u[0] * q, r[1] * c + u[1] * q, r[2] * c + u[2] * q], b = X34.crz(a, d), X = eixoX ? d : a, Y = eixoX ? a : d;
    for (let i = 0; i < 3; i++) { M12[i * 4] = X[i] * s; M12[i * 4 + 1] = Y[i] * s; M12[i * 4 + 2] = (eixoX ? -b[i] : b[i]) * s;
    M12[i * 4 + 3] = [x, y, z][i]; } return M12; }
  function desenhaTiros(R, cam, dt) {
    const L = [0, 0, 0, 0], W = G.world; let nl = 0; for (const t of tiros) { const a = t.ap, x = t.x - cam[0], y = t.y - cam[1], z = t.z - cam[2],
      v = Math.hypot(t.vx, t.vy, t.vz) || 1, d = [t.vx / v, t.vy / v, t.vz / v], dist = Math.hypot(x, y, z); if (dist > 140) continue;
      const c = t.cor, s = t.tam, pul = 1 + sen(t.t * 38 + t.giro) * .08, nasce_ = Math.min(1, t.t * 14 + .35);
      if (a.mod) { W.light(t.x, t.y, t.z, L); const g = t.giro + t.t * (a.gira || 0); let m;
        if (t.nome === 'lamina') { const u = X34.un([-d[1] * d[0], 1 - d[1] * d[1], -d[1] * d[2]]), r = X34.crz(d, u), q = .35;
        const X = [r[0] * cos(q) + u[0] * sen(q), r[1] * cos(q) + u[1] * sen(q), r[2] * cos(q) + u[2] * sen(q)], Z = X34.crz(X, d);
        m = new Float32Array([X[0] * s, d[0] * s, Z[0] * s, x, X[1] * s, d[1] * s, Z[1] * s, y, X[2] * s, d[2] * s, Z[2] * s, z]);
        } else if (a.gira) { const q = X34.sc(X34.rx(X34.ry(X34.at(x, y, z), g * .7), g), s, s, s); for (let i = 0; i < 12; i++) M12[i] = q[i];
        m = M12; } else m = rumo(x, y, z, d, s * (a.esc || 1), g, a.ao === 'x');
        R.desenha(R.malha(a.mod), m, { luz: L, pal: [null, c, c], flash: a.brilha ? [c[0] * 1.2 + .2, c[1] * 1.2 + .2, c[2] * 1.2 + .2,
          a.brilha === 1 ? .55 : a.brilha * .4] : t.brilho > .9 ? [c[0], c[1], c[2], .45] : null, traco: a.brilha === 1 ? 0 : .8,
          sombra: !a.brilha }); if (t.nome === 'flecha' && t.brilho >= 1) R.letreiro(x + d[0] * .6, y + d[1] * .6, z + d[2] * .6, .7, .7,
          Fx.cel.estrela, [c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, .9], true, t.t * 9); }
      if (!fx()) continue; if (a.cel) { const cel = a.chama ? Fx.cel['chama' + (t.t * 18 + t.giro | 0) % 4] : a.cel === 'eletrica'
        ? Fx.cel['eletrica' + (t.t * 30 | 0) % 2] : Fx.cel[a.cel], T0 = a.tam * s * pul * nasce_;
        R.letreiro(x, y, z, T0 * 1.5, T0 * 1.5, Fx.cel.brilho, [c[0] * .9, c[1] * .9, c[2] * .9, .55]);
        R.letreiro(x, y, z, T0, T0, cel, a.chama ? [1.5, 1.4, 1.3, 1] : [c[0] * 2, c[1] * 2, c[2] * 2, 1], !a.chama, a.chama ? 0 : t.t * 5);
        if (a.nu) R.letreiro(x, y, z, a.nu * s * nasce_, a.nu * s * nasce_, Fx.cel.disco, [2.4, 2.4, 2.4, 1]);
          if (a.anel) { const f = X34.un([-x, -y, -z]), h = a.anel * s * nasce_, q = t.t * 6;
          for (const w of [0, 1.3]) { const e = X34.un(X34.crz(f, [cos(q + w), sen(q + w), .3])),
          g = X34.un([e[0] * .32 + f[0] * .95, e[1] * .32 + f[1] * .95, e[2] * .32 + f[2] * .95]), p = X34.un(X34.crz(g, e)),
          k = [e[0] * h, e[1] * h, e[2] * h], m = [p[0] * h * .42, p[1] * h * .42, p[2] * h * .42],
          P_ = (i, j) => [x + k[0] * i + m[0] * j, y + k[1] * i + m[1] * j, z + k[2] * i + m[2] * j];
          R.quad(P_(-1, -1), P_(1, -1), P_(1, 1), P_(-1, 1), Fx.cel.anel, [c[0] * 1.5 + .3, c[1] * 1.5 + .3, c[2] * 1.5 + .3, .9]); } } }
      if (a.ra) { const n = X34.un(X34.crz(d, [x, y, z])), w = a.ra * s;
        Fx.rastro(t, [t.x - n[0] * w, t.y - n[1] * w, t.z - n[2] * w], [t.x + n[0] * w, t.y + n[1] * w, t.z + n[2] * w],
        { cor: c, dur: t.nome === 'flecha' ? .22 : t.nome === 'bala' ? .1 : .2 }); }
      if (a.pa && dist < 60) { t.p += dt * a.pa;
        while (t.p > 1) { t.p--; const r = t.raio * .8;
        Fx.parte({ x: t.x + rnd(-r, r), y: t.y + rnd(-r, r), z: t.z + rnd(-r, r), vx: t.vx * .08 + rnd(-.6, .6), vy: t.vy * .08 + rnd(-.4, .8),
        vz: t.vz * .08 + rnd(-.6, .6), vida: rnd(.2, .5), tam: rnd(.08, .22) * s * (a.chama ? 2.4 : 1), tam2: 0, cel: a.cp,
        cor: a.chama ? [1, 1, 1] : c, forca: a.opaco ? 1 : 2, soma: a.opaco || a.chama ? .3 : 1, nucleo: a.opaco ? 0 : .7, giro: Math.random() * 6,
        vgiro: rnd(-4, 4), curva: 2 }); } }
      if (a.luz && nl < 2 && dist < 40) { nl++; G.pl.push({ x: t.x, y: t.y, z: t.z, r: a.luz * s, c: [c[0] * 1.6, c[1] * 1.6, c[2] * 1.6] }); } }
    for (const f of fincadas) { let x = f.x, y = f.y, z = f.z, d = f.d; if (f.e) { const q = angDif(f.e.yaw, f.yaw), c = cos(q), s = sen(q);
      x = f.e.x + f.rx * c + f.rz * s; z = f.e.z + f.rz * c - f.rx * s; y = f.e.y + f.y;
      d = [f.d[0] * c + f.d[2] * s, f.d[1], f.d[2] * c - f.d[0] * s]; } const X = x - cam[0], Y = y - cam[1], Z = z - cam[2];
      if (X * X + Z * Z > 3600) continue; const v = f.v > 0 ? sen(f.v * 60) * f.v * .3 : 0, k = f.m === 'arma.flecha' ? .5 : .3;
      W.light(x - d[0] * .3, y - d[1] * .3 + .1, z - d[2] * .3, L);
      R.desenha(R.malha(f.m), rumo(X - d[0] * k, Y - d[1] * k + v * .1, Z - d[2] * k, d, Math.min(1, f.t * 3), 0, f.a.ao === 'x'),
        { luz: L, pal: [null, f.cor, f.cor], traco: .8 }); }
  }

  // ---------- retículo do alvo travado ----------
  let retK = 0, retE = null; function reticulo(R, cam, dt) {
    const e = T.trava; if (e !== retE) { retE = e; retK = 0; } if (!e || !fx() || G.state !== 'jogo') return; retK = Math.min(1, retK + dt * 5);
      const dx = cam[0] - e.x, dy = cam[1] - meio(e), dz = cam[2] - e.z, l = Math.hypot(dx, dy, dz) || 1, f = Math.min(l * .5, e.w + .35),
      x = e.x + dx / l * f - cam[0], y = meio(e) + dy / l * f - cam[1], z = e.z + dz / l * f - cam[2], s = clamp(l, 3, 30) * .058,
      a = 1 - (1 - retK) ** 3, g = G.t * 1.1 + (1 - a) * 3, c = e.time === 'chefe' ? [1.7, .5, .35] : [.5, 1.5, 1.9], up = Fx.cima, di = Fx.direita;
    const S1 = s * (2.6 - 1.6 * a); R.letreiro(x, y, z, S1 * .5, S1 * .5, Fx.cel.losango, [2, 2, 2, a], true);
      R.letreiro(x, y, z, S1 * 1.9, S1 * 1.9, Fx.cel.anel, [c[0] * .8, c[1] * .8, c[2] * .8, .75 * a], true, g);
    for (let i = 0; i < 4; i++) { const q = g + i * PI / 2, r = S1 * (1.08 + .06 * sen(G.t * 5)), ox = cos(q) * r, oy = sen(q) * r;
      R.letreiro(x + di[0] * ox + up[0] * oy, y + di[1] * ox + up[1] * oy, z + di[2] * ox + up[2] * oy, S1 * .42, S1 * .62, Fx.cel.losango,
      [c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, a], true, q - PI / 2); }
  }

  // ---------- sistema ----------
  Bus.on('morreu', (e, de) => {
    if (!G || !e || e.tipo === 'item') return; for (const f of fincadas) if (f.e === e) f.t = Math.min(f.t, .6);
      if (de !== G.player || !inimigoMorto(e)) return; const P = G.player; let outro = false;
      for (const q of G.ents.list) if (q !== e && inimigo(q) && (q.alvo === P || q.bravo > 0) && Math.hypot(q.x - P.x, q.z - P.z) < 16) {
      outro = true; break; }
    if (!outro && (T.combo.n >= 5 || e.time === 'chefe' || e.elite || e.def.elite) && Math.hypot(e.x - P.x, e.z - P.z) < 10) {
      para(e.time === 'chefe' ? 1.4 : .42, .22, 'final'); Bus.emit('golpe-final', e); P.coice(0, .02, .04); }
  });
  // o nó Espelho de Aço apara por conta própria: aqui entram a parada de tempo e o contra-ataque
  Bus.on('aparo-perfeito', de => { if (!G) return; S.riposta = 1.5; para(.16, .04); Bus.emit('aparou', { de }); });
  const inimigoMorto = e => e.time === 'monstro' || e.time === 'chefe';
  Bus.on('feriu', (e, g) => { if (G && g.de && g.de !== G.player && G.player.w && (g.de.time === 'aliado')) S.tLuta = Math.max(S.tLuta, 3); });
  // o clarão de impacto cresce com o alvo; em golpes seguidos num bicho grande ele tapava o próprio bicho
  function contemClarao() { if (!fx()) return; for (const [k, m] of [['impacto', .72], ['critico', .82]]) { const f = Fx.presets[k];
    if (f && !f.contido) (Fx.presets[k] = (x, y, z, o, s) => f(x, y, z, o, Math.min(s, m))).contido = 1; } }
  function zera() { tiros.length = fincadas.length = 0; S.tardios.length = S.tombos.length = 0; S.at = S.carga = S.arco = null;
    S.rec = S.solta = S.pend = 0; S.id = null; S.pentes = {}; B.on = false; B.circ = null; T.trava = T.alvo = null; T.combo.n = 0; T.emLuta = false;
    S.tLuta = 0; }

  Reg.sistema.push({ nome: 'combate', ordem: 45,
    inicia(g) { G = g; modelos(); contemClarao();
      if (!Reg.item.escudo) item('escudo', 'Escudo de Solária', { tipo: 'acessorio', parte: 'escudo', rar: 1, bonus: { def: 3 }, col: [47, 99, 216],
      max: 1, preco: 140, desc: 'Segure o botão direito para bloquear. No instante certo, apara o golpe.' }); },
    novo(g) { G = g; zera(); }, saiDim() { zera(); },
    tecla(g, k) {
      if (g.state !== 'jogo' || g.player.montado || typeof Veiculos !== 'undefined' && Veiculos.atual) return false;
        if (k === 'KeyQ') { const P = g.player; P.bufRola = .35; if (!P.fazEsquiva() && P.esqCd > 0 && P.esqCd < .2) S.pedeEsq = .2; return true;
        } if (k === 'KeyT') { travaMira(); return true; } return false; },
    rato(g, b, desce) { if (g.state === 'jogo' && b === 0 && desce) S.pend = BUF; if (g.state === 'jogo' && b === 1 && desce) travaMira(); },
    atualiza(g, dt) {
      G = g; const P = g.player; if (g.state === 'titulo') return;
        if (P.brilhoCorpo && !S.carga && (P.brilhoCorpo.k -= dt * 5) <= 0) P.brilhoCorpo = null;
        if (S.pedeEsq > 0) { S.pedeEsq -= dt; if (P.fazEsquiva()) S.pedeEsq = 0; } for (let i = 0; i < S.tardios.length;
        i++) { const q = S.tardios[i]; if ((q.t -= dt) <= 0) { S.tardios.splice(i--, 1); q.faz(); } } voa(dt); vigiaTrava(dt); tomboDosAlvos(dt);
      for (let i = 0; i < fincadas.length; i++) { const f = fincadas[i]; if ((f.t -= dt) <= 0 || f.e && f.e.fora) fincadas.splice(i--, 1);
        } const c = T.combo; if (c.n && (c.t -= dt) <= 0) { Bus.emit('combo-fim', c.n); c.n = 0; } S.tAlvo -= dt;
        if (S.tAlvo <= 0 || T.alvo && T.alvo.fora) T.alvo = null; S.tLuta = Math.max(0, S.tLuta - dt);
        if (P.morto || g.state !== 'jogo' && (S.at || B.on || S.arco)) { larga(P); solta_guarda(P); P.mira3 = false; T.mira.on = false; }
      if (P.vigor <= 0 && c.n > 0 && P.morto) c.n = 0;
    },
    devagar(g) { const P = g.player; let q = S.tLuta > 0;
      if (!q) for (const e of g.ents.list) if (inimigo(e) && e.est !== 'dorme' && (e.alvo === P || e.bravo > 0) &&
      Math.hypot(e.x - P.x, e.z - P.z) < 22) { q = true; break; } T.emLuta = q; },
    hud(g, dt0) { G = g; passaRelogio(dt0); } });
  // depois do corpo: a lâmina já está no lugar deste quadro
  Reg.sistema.push({ nome: 'combate-desenho', ordem: 47,
    desenha(g, R, cam) {
      if (g.state === 'titulo' || !g.ready) return; const P = g.player, dt = clamp(g.t - (this.t || g.t), 0, .05), a = S.at; this.t = g.t;
        if (a && fx() && P.lamina && g.cam3 && a.k > .22 && a.k < .62 && !a.g.tiro && a.cl !== 'pistola' && a.cl !== 'soco' &&
        a.cl !== 'cajado') Fx.rastro(P, P.lamina.base, P.lamina.ponta, { cor: corArma(a.it, elemDe(a)), dur: .13 });
      if (S.riposta > 0 || S.furia > 0) { if (fx() && P.lamina && Math.random() < dt * 40) { const m = Math.random(), L = P.lamina;
        Fx.parte({ x: lerp(L.base[0], L.ponta[0], m), y: lerp(L.base[1], L.ponta[1], m), z: lerp(L.base[2], L.ponta[2], m), vy: .8, vida: .35,
        tam: .14, tam2: 0, cel: 'estrela', cor: S.furia > 0 ? [.5, .92, 1] : [1, .84, .4], forca: 2, nucleo: 1 }); } } desenhaTiros(R, cam, dt);
        reticulo(R, cam, dt); trajeto(P);
    } });

  Object.defineProperties(T, { golpeando: { get: () => S.at }, recarga: { get: () => S.rec }, riposta: { get: () => S.riposta },
    bloqueio: { get: () => B.on } });
  return Object.assign(T, { comanda, golpe, area, projetil, defende, quaseAcertou, interrompe, travaMira, trocaAlvo, soltaMira: () => trava(null),
    para, efeito, tiros, fincadas, golpes: GOLPES, aparencias: AP, larga: () => larga(G.player) });
})();

// ---------- interagir (E): cada quadro escolhe o melhor candidato perto e na frente do jogador ----------
const Interacao = (() => {
  const prov = [], VERBO = { bancada: 'Fabricar', forno: 'Fundir', bigorna: 'Forjar', caldeirao: 'Preparar', runas: 'Encantar', bau: 'Abrir',
    cama: 'Dormir', viagem: 'Viajar', selo: 'Tocar', quadro: 'Ler', altar: 'Tocar', ovo: 'Tocar' }; let espera = 0;
  const provedor = fn => { prov.push(fn); return fn; };
  // quem tem def.interage (gente, bichos mansos) e o bloco de uso para onde se olha
  provedor((G, P) => { const L = []; for (const e of G.ents.list) { if (!e.def.interage || e.morto || e.oculto || Math.abs(e.x - P.x) > 5 ||
    Math.abs(e.z - P.z) > 5) continue; const r = typeof e.def.rotulo === 'function' ? e.def.rotulo(e, G) : e.def.rotulo; if (r === null) continue;
    L.push({ rotulo: r || 'Interagir', nome: e.nome || e.def.nome || '', x: e.x, y: e.y + e.h, z: e.z, h: 0, raio: 2.8 + e.w,
    usa: g => e.def.interage(e, g), ent: e }); } return L; });
  provedor((G) => { const h = G.aim.h; if (!h) return []; const b = BLOCKS[h.b]; if (!b || !b.uso) return [];
    return [{ rotulo: VERBO[b.uso] || 'Usar', nome: b.name, x: h.x + .5, y: h.y + 1.1, z: h.z + .5, raio: 4, prio: -.5, usa: g => g.usaBloco(h) }]; });
  function procura(G) {
    const P = G.player; let m = null, ms = -1e9;
      for (const f of prov) { let L; try { L = f(G, P); } catch (x) { console.error('interação', x); continue; } if (!L) continue;
      for (const c of L) { if (!c) continue; const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz), r = c.raio || 3;
      if (d > r || Math.abs((c.y ?? P.y) - P.y) > r + 1.5) continue;
      const a = Math.min(Math.abs(angDif(Math.atan2(-dx, -dz), P.yaw)), Math.abs(angDif(Math.atan2(-dx, -dz), P.corpoYaw)) + .2);
      if (a > 1.3 && d > 1.1) continue;
      const s = (c.prio || 0) * 2 - d * .6 - (d > .6 ? a * .9 : 0); if (s > ms) { ms = s; m = c; } } } return m;
  }
  Reg.sistema.push({ nome: 'interacao', ordem: 44,
    atualiza(G, dt) { if (G.state !== 'jogo' || G.player.morto) { G.inter = null; return; } if ((espera -= dt) > 0) return; espera = .09;
      const n = procura(G), a = G.inter; if (n && a && a.nome === n.nome && a.rotulo === n.rotulo && Math.abs(a.x - n.x) + Math.abs(a.z - n.z) < 2) {
      Object.assign(a, n); return; } G.inter = n; },
    tecla(G, k) { if (k !== 'KeyE' || G.state !== 'jogo') return false; return usa(G); } });
  function usa(G) { const c = G.inter; if (!c) return false; const P = G.player; if (!c.ent) P.gesto = { nome: 'pega', t: 0, dur: .5 };
    Bus.emit('interagiu', c); try { c.usa(G); } catch (x) { console.error('interação ' + c.nome, x); } return true; }
  return { provedor, usa, procura };
})();
