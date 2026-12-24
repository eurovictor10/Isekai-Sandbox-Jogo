// Isekai Sandbox — inteligência: percepção, bando, vagas de ataque, golpes telegrafados, busca de caminho, fauna e soldados do reino.
'use strict';
/* COMO USAR
   IA.liga(def)                      dá comportamento a uma ficha de Reg.bicho que tem comp (já é feito para todas as que não trazem ia própria)
   IA.projetil({ de, x,y,z, dir, vel, dano, ... })   dispara (repassa para Combate.projetil quando ele existe)
   IA.golpeArea({ de, x,y,z, raio, dano, elem, aviso: segundos, ky })   pancada no chão, com círculo de aviso se `aviso` > 0
   IA.golpeia(ent, 'nome do golpe', alvo)   força um golpe da ficha agora · IA.para(ent) cancela o que ele faz
   IA.nivela(ent, n, elite)          escala vida, dano e defesa pelo nível
   IA.vai(ent, x, y, z, correndo)    manda ir até um ponto (contorna obstáculos); ent.mente.ordem vira null ao chegar
   IA.alerta(ent, alvo)              faz perceber o alvo agora e avisar o bando
   IA.fareja(ent, x, y, z, seg)      manda investigar um ponto de olhos abertos; se achar inimigo, luta; se não, passa a morar ali
   IA.barulho(x, y, z, r, de)        som que chama a atenção num raio
   IA.caminho(ent, x, y, z, fn)      busca de caminho avulsa: fn(lista de [x,y,z] ou null)
   Campos por entidade: e.mente (memória; não mexer), e.alvo (pode ser imposto por fora), e.elite, e.nivel,
   e.semIA = 1 desliga, e.montado = 1 entrega o controle.
   Fichas de soldado: Reg.bicho.soldado, soldado_lanca e soldado_arco (corpo de Reg.bicho.humano). */
const IA = (() => {
  const PI = Math.PI, TAU = PI * 2, sen = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, R = Math.random, piso = Math.floor;
  const temFx = () => typeof Fx !== 'undefined', temRPG = () => typeof RPG !== 'undefined';
  let G = null, W = null, noite = 0, agora = 0, luzP = 0;                      // luzP: o jogador leva luz na mão
  const VIVOS = [];                                                              // quem está perto o bastante para pensar neste quadro
  const NAO = -999;

  // ================= terreno =================
  const PASSA = new Uint8Array(256), PISA = new Uint8Array(256);                 // PASSA: cabe o corpo · PISA: dá para ficar em cima (2 = copa de árvore)
  for (let b = 0; b < 256; b++) { const B = BLOCKS[b]; PASSA[b] = !B || (!SOLID[b] && LIQ[b] !== 2 && !B.dano) ? 1 : 0;
    PISA[b] = SOLID[b] && ![K.FENCE, K.POLE, K.CACTUS, K.POT].includes(KIND[b]) ? FOFO[b] ? 2 : 1 : 0; }
  // `nada`, a licença de quem anda: 1 = pode entrar na água · 2 = pode pisar em copa de árvore · 3 = os dois
  // Altura onde se fica de pé na coluna (x,z) vindo da altura y: sobe 1, desce até `desce`. Devolve NAO quando é parede, abismo, lava ou água proibida
  function nivel(x, z, y, alt, desce, nada) {
    const b = W.get(x, y, z); if (b < 0) return NAO;
    if (!PASSA[b]) {
      if (!PISA[b] || PISA[b] === 2 && !(nada & 2)) return NAO;
      for (let i = 1; i <= alt; i++) { const q = W.get(x, y + i, z); if (q < 0 || !PASSA[q]) return NAO; } return y + 1;
    }
    for (let i = 1; i < alt; i++) { const q = W.get(x, y + i, z); if (q < 0 || !PASSA[q]) return NAO; }
    if (LIQ[b] === 1) return nada & 1 ? y : NAO;
    for (let q = y; q >= y - desce; q--) {
      const c = W.get(x, q - 1, z); if (c < 0) return NAO; if (LIQ[c] === 1) return nada & 1 ? q : NAO;
      if (PISA[c]) return PISA[c] === 2 && !(nada & 2) ? NAO : q; if (!PASSA[c]) return NAO;
    }
    return NAO;
  }
  // Altura inteira dos pés, contando lajes e degraus como chão
  const pe = e => { const y = piso(e.y + .3), b = W.get(piso(e.x), y, piso(e.z)); return b > 0 && PISA[b] ? y + 1 : y; };
  const luzEm = (x, y, z) => { const L = W.light(x, y, z, LZ); return Math.max(L[0], L[1], L[2]); }, LZ = [0, 0, 0, 0];
  // Dá para ir em linha reta, andando? Deixa em RY a altura final
  let RY = 0;
  function reta(c, x0, y0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, d = hyp(dx, dz), n = Math.ceil(d / .45); let cx = piso(x0), cz = piso(z0), y = y0; RY = y;
    for (let i = 1; i <= n; i++) { const X = piso(x0 + dx * i / n), Z = piso(z0 + dz * i / n); if (X === cx && Z === cz) continue;
      if (X !== cx && Z !== cz && nivel(X, cz, y, c.alt, c.desce, c.nada) === NAO && nivel(cx, Z, y, c.alt, c.desce, c.nada) === NAO) return false;
      cx = X; cz = Z; y = nivel(X, Z, y, c.alt, c.desce, c.nada); if (y === NAO) return false; } RY = y; return true;
  }

  // ================= busca de caminho (A* em grade, uma busca por vez, em fatias) =================
  const NMAX = 900, bX = new Int32Array(NMAX), bY = new Int16Array(NMAX), bZ = new Int32Array(NMAX), bG = new Float32Array(NMAX), bF = new Float32Array(NMAX),
    bP = new Int16Array(NMAX), bC = new Uint8Array(NMAX), mapa = new Map(), monte = [], FILA = []; let busca = null, bn = 0;
  const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function sobeM(i) { const v = monte[i]; while (i > 0) { const p = i - 1 >> 1; if (bF[monte[p]] <= bF[v]) break; monte[i] = monte[p]; i = p; } monte[i] = v; }
  function tiraM() { const r = monte[0], v = monte.pop(), n = monte.length; if (n) { let i = 0; for (;;) { let f = i * 2 + 1; if (f >= n) break;
    if (f + 1 < n && bF[monte[f + 1]] < bF[monte[f]]) f++; if (bF[monte[f]] >= bF[v]) break; monte[i] = monte[f]; i = f; } monte[i] = v; } return r; }
  const chave = (x, y, z) => ((x - busca.x0 + 64) * 128 + (z - busca.z0 + 64)) * 64 + clamp(y - busca.y0 + 32, 0, 63);
  const falta = (x, y, z) => { const a = abs(x - busca.x1), b = abs(z - busca.z1); return Math.max(a, b) + .42 * Math.min(a, b) + abs(y - busca.y1) * .7; };
  function poeN(x, y, z, g, pai) {
    const k = chave(x, y, z), i = mapa.get(k); if (i !== undefined) { if (bC[i] || bG[i] <= g) return; bG[i] = g; bF[i] = g + falta(x, y, z); bP[i] = pai;
      const m = monte.indexOf(i); if (m >= 0) sobeM(m); return; }
    if (bn >= NMAX) return; const n = bn++; bX[n] = x; bY[n] = y; bZ[n] = z; bG[n] = g; bF[n] = g + falta(x, y, z); bP[n] = pai; bC[n] = 0; mapa.set(k, n);
    monte.push(n); sobeM(monte.length - 1);
  }
  function pede(c, x0, y0, z0, x1, y1, z1, fn) { for (const q of FILA) if (q.c === c) { Object.assign(q, { x0, y0, z0, x1, y1, z1, fn }); return; }
    if (busca && busca.c === c || FILA.length > 24) return; FILA.push({ c, x0, y0, z0, x1, y1, z1, fn, exp: 0, bm: 0, bh: 1e9 }); }
  function procuraCaminho(orc) {                                                // orc: nós que podem ser abertos neste quadro
    while (orc > 0) {
      if (!busca) {
        busca = FILA.shift(); if (!busca) return; mapa.clear(); monte.length = 0; bn = 0; poeN(busca.x0, busca.y0, busca.z0, 0, -1); busca.bh = 1e9;
      }
      const B = busca, c = B.c;
      while (orc > 0) { orc--; if (!monte.length || B.exp > 420) { acaba(B, B.bm); break; }
        const i = tiraM(); bC[i] = 1; B.exp++; const x = bX[i], y = bY[i], z = bZ[i], h = bF[i] - bG[i]; if (h < B.bh) { B.bh = h; B.bm = i; }
        if (abs(x - B.x1) + abs(z - B.z1) <= 1 && abs(y - B.y1) <= 2) { acaba(B, i); break; }
        for (let k = 0; k < 8; k++) { const [a, b] = VIZ[k], X = x + a, Z = z + b; if (abs(X - B.x0) > 40 || abs(Z - B.z0) > 40) continue;
          const q = nivel(X, Z, y, c.alt, c.desce, c.nada); if (q === NAO) continue;
          if (k > 3 && (nivel(X, z, y, c.alt, 1, c.nada) === NAO || nivel(x, Z, y, c.alt, 1, c.nada) === NAO)) continue;           // não corta quina
          if (c.largo && (nivel(X + 1, Z, q, c.alt, 2, 1) === NAO && nivel(X - 1, Z, q, c.alt, 2, 1) === NAO
            || nivel(X, Z + 1, q, c.alt, 2, 1) === NAO && nivel(X, Z - 1, q, c.alt, 2, 1) === NAO)) continue;
          let g = k > 3 ? 1.42 : 1; if (q > y) g += .5; else if (q < y) g += (y - q) * .35; if (LIQ[Math.max(0, W.get(X, q, Z))]) g += 2.5;
          if (c.luzMax && luzEm(X + .5, q, Z + .5) > c.luzMax) g += 14; poeN(X, q, Z, bG[i] + g, i); }
      }
    }
  }
  function acaba(B, i) {
    busca = null; const L = []; let ok = bn > 1; for (; i > 0; i = bP[i]) L.push([bX[i] + .5, bY[i], bZ[i] + .5]); L.reverse(); if (!L.length) ok = false;
    try { B.fn(ok ? L : null); } catch (x) { console.error('caminho', x); } }

  // ================= memória e bando =================
  const familia = e => e.tipo === 'humano' ? 'reino' : e.tipo.split('_')[0];
  function mente(e) {
    const C = e.def.comp || {}, c = e.mente = {
      C, tipo: C.tipo || 'passivo', m: 'calmo', t: 0, s: '', ts: 0, tp: R() * .3, ac: 0, sus: 0, casa: [e.x, e.y, e.z], g: null, gt: 0,
      cd: {}, lado: R() < .5 ? 1 : -1, ld: R() < .5 ? 1
        : -1, anel: R(), vaga: null, cam: null, ci: 0, tg: 0, tv: 0, desv: 0, dest: null, pausa: rnd(0, 3), sx: 0, sz: 0,
      tonto: 0, preso: 0, tw: 0, w: 0, curto: 0, cego: 0, visto: null, d2: 0, alt: clamp(Math.ceil(e.h - .15), 1, 4
      ), largo: e.w > .55, desce: 3, nada: 1, nadaB: 1, ordem: null, defB: e.defesa, bloq: 0,
      luzMax: C.luzMax || 0, gr: null, y0: pe(e), hop: R() * .5, fim: 0, esq: 0 };
    if (/^(golem|automato|escorpiao|diabrete|lanterna|sombra|esqueleto|cavaleiro)/.test(e.tipo)) c.nada = c.nadaB = 0;
    if (C.enterra || C.susto) c.oculto = 1;
    junta(e, c); return c;
  }
  function junta(e, c) { const f = familia(e); for (const q of VIVOS) { const g = q.mente && q.mente.gr;
    if (g && g.f === f && g.L.length < 10 && (q.x - e.x) ** 2 + (q.z - e.z) ** 2 < 200) { c.gr = g; g.L.push(e); return; } }
    c.gr = { f, L: [e], alarme: 0, de: [0, 0], n0: 1, pasto: [e.x, e.y, e.z], tp: agora + rnd(8, 25) }; }
  const lider = g => { while (g.L.length && (g.L[0].morto || g.L[0].fora)) g.L.shift(); return g.L[0]; };

  // ================= quem é inimigo, quem se vê =================
  const podeJ = e => { const P = G.player; return G.state === 'jogo' && !P.morto && (G.modo !== 'criativo' || Criativo.op.atacam || e.bravo > 0 && e.alvo === P) && !P.invisivel; };
  function inimigo(e, q) {
    if (!q || q.morto || q.fora || !hostil(e, q)) return false; const P = G.player; return q === P ? podeJ(e) : !(q.def && q.def.intocavel) && !q.oculto && !(q.remoto && q.pessoa && Criativo.paz);
  }
  const olho = e => e.y + (e.h || 1.7) * .82, d2de = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2, paraYaw = (e, x, z) => Math.atan2(e.x - x, e.z - z);
  const linha = (e, q) => W.livre(e.x, olho(e), e.z, q.x, q.y + (q.h || 1.7) * .6, q.z);
  // Quanto e enxerga q: 0 nada .. 1 em cima dele. Olha para a frente; o que está muito perto também é ouvido
  function ve(e, c, q, atento) {
    let r = (c.C.visao || 12) * (atento ? 1.45 : 1); const P = G.player, d = hyp(q.x - e.x, (q.y - e.y) * .7, q.z - e.z);
    if (q === P && !atento) { const I = G.I || {}; if (I.agacha) r *= .5; else if (P.corre) r *= 1.15; if (noite > .6 && e.time !== 'monstro') r *= .8; }
    if (d > r) return 0;
    if (!atento && d > 2.6 && abs(angDif(paraYaw(e, q.x, q.z), e.yaw)) > (d < 5 ? 1.75 : 1.2)) return 0; return linha(e, q) ? 1 - d / r * .75 : 0;
  }
  const grito = (e, t, cor, tam) => {
    if (temFx() && e.mente.d2 < 1600) Fx.numero(e.x, e.y + e.h * (e.def.voa ? 1 : 1) + .5, e.z, t, { cor, tam, vx: 0, vy: 2.1, dur: .95 });
  };
  const som = (e, v = 1, p) => { if (e.def.som && e.mente.d2 < 2500 && G.snd) G.snd.play(e.def.som, { x: e.x, y: e.y + 1, z: e.z, v, p }); };
  function percebe(e, c, q, quieto) {
    if (e.alvo === q && c.m === 'luta') return; e.alvo = q; c.m = 'luta'; c.t = 0; c.s = ''; c.sus = 1; c.cego = 0; c.cam = null; c.visto = [q.x, q.y, q.z];
    c.ordem = null;
    if (e.time === 'monstro') { grito(e, '!', [1, .36, .26], quieto ? 1.1 : 1.6); if (!quieto) som(e, 1); } Bus.emit('percebeu', e, q);
    if (!quieto) { c.s = 'hesita'; c.ts = c.C.susto ? .25 : rnd(.25, .6); chama(e, c, q); }
  }
  // Avisa o bando: cada um reage no seu tempo
  function chama(e, c, q) {
    for (const o of VIVOS) { const m = o.mente; if (o === e || !m || o.alvo || o.time !== e.time || !m.C.tipo) continue; const d = d2de(e, o);
    if (d < (m.gr === c.gr ? 400 : c.C.bando || m.C.bando ? 200 : 70) && inimigo(o, q)) m.aviso = { q, t: agora + .2 + Math.sqrt(d) * .05 + R() * .4 }; } }
  function barulho(x, y, z, r, de) {
    for (const e of VIVOS) { const c = e.mente; if (!c || e.alvo || c.m === 'foge') continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2 + ((e.y - y) * 2) ** 2;
    if (d > r * r) continue; if (e.time === 'monstro' && inimigo(e, de) && c.tipo !== 'passivo' && !c.oculto && c.m !== 'busca') {
      c.sus = Math.max(c.sus, .5); c.m = 'busca'; c.t = 0;
      c.visto = [x + rnd(-1.5, 1.5), y, z + rnd(-1.5, 1.5)]; c.escuta = rnd(.4, 1); grito(e, '?', [1, .86, .35], 1.15);
    } else if (e.time === 'neutro') c.ouve = agora + .5; } }

  // ================= vagas de ataque =================
  // Cada alvo aceita poucos agressores por vez; os outros cercam e esperam. `longe` conta à parte quem atira
  function pedeVaga(e, c, q, longe) {
    if (c.vaga === q) return true; const L = longe ? q._vl || (q._vl = []) : q._vg || (q._vg = []);
    for (let i = L.length - 1; i >= 0; i--) {
      const v = L[i];
      if (v.morto || v.fora || !v.mente || v.mente.vaga !== q || agora - v.mente.tVaga > 5
      ) { if (v.mente && v.mente.vaga === q) v.mente.vaga = null; L.splice(i, 1); }
    }
    const P = G.player, max = longe ? 2 : q === P ? (P.nivel < 3 ? 2 : 3) : q.w > .7 ? 4 : 2; if (L.length >= max) return false; L.push(e); c.vaga = q;
    c.tVaga = agora; return true;
  }
  function soltaVaga(e, c) {
    const q = c.vaga; if (!q) return; c.vaga = null; for (const L of [q._vg, q._vl]) { const i = L ? L.indexOf(e) : -1; if (i >= 0) L.splice(i, 1); }
  }

  // ================= movimento =================
  function vira(e, y, giro, dt) { const d = angDif(y, e.yaw), m = giro * dt; e.yaw += clamp(d * (1 - Math.exp(-dt * 11)) * 1.15, -m, m); return abs(d); }
  function freia(e, c, dt, k = 9) { if (c.tonto > 0 || !(e.was || e.voa || e.swim)) k = 1.4; const f = Math.exp(-dt * k); e.vx *= f; e.vz *= f; }
  function podeIr(e, c, a, rapido) {
    const s = sen(a), k = cos(a), y = pe(e); let d = e.w + .5, x = piso(e.x - s * d), z = piso(e.z - k * d);
    if (x === piso(e.x) && z === piso(e.z)) { d += .5; x = piso(e.x - s * d); z = piso(e.z - k * d); }
    const q = nivel(x, z, y, c.alt, c.desce, c.nada); if (q === NAO) return false;
    if (c.luzMax && !c.corajoso) { const l = luzEm(x + .5, q, z + .5); if (l > c.luzMax && l > luzEm(e.x, e.y + .3, e.z) + .02) return false; }
    if (rapido && nivel(piso(e.x - s * (d + .95)), piso(e.z - k * (d + .95)), q, c.alt, c.desce + 1, c.nada) === NAO) return false;
    if (c.largo || e.w > .42) for (const l of [e.w * .85, -e.w * .85]) { const X = piso(e.x - s * d + k * l), Z = piso(e.z - k * d - s * l);
      if ((X !== x || Z !== z) && nivel(X, Z, y, c.alt, c.desce, c.nada | 1) === NAO) return false; } return true;
  }
  const DESVIOS = [0, .5, .95, 1.5, 2.1, 2.7];
  function desvia(e, c, a, rapido) { for (let i = 0; i < 6; i++) for (let k = 0; k < (i ? 2 : 1); k++) { const s = k ? -c.ld : c.ld, o = DESVIOS[i] * s;
    if (podeIr(e, c, a + o, rapido && i < 3)) { if (i) c.ld = s; c.desv = o; return; } } c.desv = 99; }
  // Anda na direção (dx,dz) desviando de paredes, quedas e colegas. Devolve o rumo seguido ou null se está preso
  function rumo(e, c, dx, dz, vel, dt) {
    const l = hyp(dx, dz); if (l < 1e-3 || vel <= 0) { freia(e, c, dt); return null; } const a = Math.atan2(-(dx / l + c.sx), -(dz / l + c.sz));
    if (e.was || e.swim) { c.tv -= dt; if (c.tv <= 0) { c.tv = .1; desvia(e, c, a, vel > 3.5); if (c.desv === 99) { c.preso += .1; c.tg = 0; } } }
    if (c.desv === 99) { freia(e, c, dt); return null; }
    const r = a + c.desv; if (e.def.comp && (e.def.comp.salta || /^gosma/.test(e.tipo)) && !e.swim) { pulinho(e, c, r, vel, dt); return r; }
    const k = 1 - Math.exp(-dt * (c.tonto > 0 ? 1.2 : e.was || e.swim ? 8.5 : 2)); e.vx += (-sen(r) * vel - e.vx) * k; e.vz += (-cos(r) * vel - e.vz) * k;
    return r;
  }
  // Andar aos saltos: gosmas e lebres
  function pulinho(e, c, a, vel, dt) {
    const g = /^gosma/.test(e.tipo); if (e.was) {
      const f = Math.exp(-dt * (g ? 9 : 14)); e.vx *= f; e.vz *= f; c.hop -= dt * (vel > e.vel * .8 ? 1.6 : 1); if (c.hop > 0) return;
      c.hop = g ? rnd(.28, .55) * (e.w > .8 ? 1.5 : 1) : vel > e.vel ? .03 : rnd(.1, .35); e.vy = g ? 5.6 + Math.min(1.6, e.w) : vel > e.vel ? 5 : 3.6;
      e.was = false; const v = vel * (g ? 1.75 : 1.25);
      e.vx = -sen(a) * v; e.vz = -cos(a) * v; if (g && temFx() && c.d2 < 500) Fx.solta('poeira', e.x, e.y + .05, e.z, { n: .4, esc: .7 }); }
  }
  // Vai até um ponto: em linha reta quando dá, senão pelo caminho encontrado. Devolve a distância que falta
  function ruma(e, c, tx, ty, tz, vel, dt, caca) {                               // caca: o destino é o alvo da luta
    const d = hyp(tx - e.x, tz - e.z); c.tg -= dt;
    if (c.tg <= 0) {
      c.tg = .4 + R() * .3; const y = pe(e); if (d < 34 && reta(c, e.x, y, e.z, tx, tz) && abs(RY - ty) < 3) { c.cam = null; if (caca) c.falhou = 0; }
      else if (!c.cam || c.velho < agora) {
        const m = d > 30 ? 30 / d : 1, X = piso(e.x + (tx - e.x) * m), Z = piso(e.z + (tz - e.z) * m); let Y = piso(ty + .3);
        if (m < 1) { const t = W.top(X, Z, Y + 10); if (t > 0) Y = t + 1; }
        pede(c, piso(e.x), y, piso(e.z), X, Y, Z, L => {
          c.cam = L; c.ci = 0; c.velho = agora + 1.6 + R(); if (!L) c.preso += .5; if (!caca) return;
          const f = L && L[L.length - 1]; c.falhou = f && hyp(f[0] - X - .5, f[2] - Z - .5) < 2.3 && abs(f[1] - Y) < 2.6 ? 0 : (c.falhou || 0) + 1;
        });
      }
    }
    let x = tx, z = tz; const L = c.cam;
    if (L) {
      while (c.ci < L.length && hyp(L[c.ci][0] - e.x, L[c.ci][2] - e.z) < .55 + e.w * .4) c.ci++;
      if (c.ci >= L.length) { c.cam = null; c.tg = Math.min(c.tg, .05); }
      else {
        x = L[c.ci][0]; z = L[c.ci][2]; const n = c.ci + 2;
        if (n < L.length && c.olhouN !== c.ci) { c.olhouN = c.ci; if (reta(c, e.x, pe(e), e.z, L[n][0], L[n][2])) c.ci = n; }
      }
    }
    const r = rumo(e, c, x - e.x, z - e.z, vel * Math.min(1, d / .5 + .2), dt); if (r !== null) c.rumo = r; return d;
  }
  // Voo: aceleração suave, mantém altura do chão e sobe quando bate numa parede
  function voa(e, c, tx, ty, tz, vel, dt, ac = 3.2) {
    let dx = tx - e.x + c.sx * 3, dy = ty - e.y, dz = tz - e.z + c.sz * 3; const l = hyp(dx, dy, dz) || 1, v = vel * Math.min(1, l / 1.6 + .08); c.tv -= dt;
    if (c.tv <= 0) { c.tv = .18; const t = W.top(piso(e.x - sen(e.yaw) * .8), piso(e.z - cos(e.yaw) * .8), piso(e.y) + 3); c.chaoV = t > 0 ? t + 1 : -99; }
    if (e.y < c.chaoV + .55 && c.g === null) dy = Math.max(dy, (c.chaoV + .9 - e.y) * 3);
    if (e.wall) { dy = Math.max(dy, l * .8); c.lado = R() < .02 ? -c.lado : c.lado; }
    const k = 1 - Math.exp(-dt * (c.tonto > 0 ? 1 : ac)), m = v / l; e.vx += (dx * m - e.vx) * k; e.vy += (dy * m - e.vy) * k; e.vz += (dz * m - e.vz) * k;
    return l;
  }
  function fisica(e, c, dt) {
    if (e.voa) { W.move(e, dt); return; } const b = W.molha(e.x, e.y + e.h * .4, e.z), l = b > 0 ? LIQ[b] : 0, pr = W.prof(e.x, e.y, e.z); e.swim = pr > e.h * (e.swim ? .28 : .42);
    const parado = e.was && !e.swim && abs(e.vx) + abs(e.vz) < .015 && e.vy <= 0;
    if (parado) { c.quieto = (c.quieto || 0) + 1; if (c.quieto % 12) { e.vx = e.vz = 0; e.ground = true; somaLift(e, dt); return; } } else c.quieto = 0;
    const vy0 = e.vy;
    if (e.swim) {
      // boia com pouco mais da metade do corpo na água, sem subir e cair
      e.vy += (clamp((pr - e.h * .55) * 5, -2.2, 1.7) - e.vy) * Math.min(1, dt * 6); const s = Math.exp(-dt * 2); e.vx *= s; e.vz *= s; if (e.wall) e.vy = 5;
    } else e.vy = Math.max(-46, e.vy - 24 * DIMS[G.dim].grav * dt);
    if (l === 2 && e.def.elem !== 'fogo') {
      e.vy = 5; if (!(e.invul > 0)) { G.ents.fere(e, { dano: Math.max(8, e.hpMax * .16), elem: 'fogo', tipo: 'lava' }); e.invul = .5; }
    }
    if (!deslisa(e, c, dt)) W.move(e, dt);
    if (e.ground && vy0 < -21 && !e.swim) {
      G.ents.fere(e, { dano: Math.round((-vy0 - 19) * 6), tipo: 'queda' }); if (temFx()) Fx.solta('poeira', e.x, e.y + .1, e.z, {});
    }
    if (e.wall && c.C.escala && (c.m === 'luta' || c.cam) && !c.g) e.vy = 4.2; if (e.y < -24) e.fora = true; somaLift(e, dt);
  }
  // Atalho da colisão: enquanto o corpo não sai das mesmas casas, e elas são ar sobre cubos inteiros, basta somar o passo
  function deslisa(e, c, dt) {
    if (!e.was || e.swim || e.vy > 0) { c.pl = null; return false; }
    const q = c.pl || (c.pl = { t: -1, x0: 0, x1: 0, z0: 0, z1: 0, y: 0 }), nx = e.x + e.vx * dt, nz = e.z + e.vz * dt, x0 = piso(nx - e.w),
      x1 = piso(nx + e.w), z0 = piso(nz - e.w), z1 = piso(nz + e.w);
    if (q.t < agora || q.y !== e.y || x0 !== q.x0 || x1 !== q.x1 || z0 !== q.z0 || z1 !== q.z1) {
      q.t = -1; const y = Math.round(e.y); if (abs(e.y - y) > .02 || x1 - x0 > 2) return false; const topo = piso(e.y + e.h);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const b = W.get(x, y - 1, z); if (b <= 0 || !SOLID[b] || CAIXAS[b]) return false;
        for (let i = y; i <= topo; i++) { const a = W.get(x, i, z); if (a < 0 || SOLID[a] || LIQ[a]) return false; }
      }
      q.x0 = x0; q.x1 = x1; q.z0 = z0; q.z1 = z1; q.y = e.y; q.t = agora + .3; }
    e.x = nx; e.z = nz; e.vy = 0; e.ground = e.was = true; e.wall = false; return true;
  }
  const somaLift = (e, dt) => { if (e.lift) { e.lift *= Math.exp(-dt * 11); if (abs(e.lift) < .01) e.lift = 0; } };
  // Empurrão suave entre colegas, para ninguém ficar dentro do outro
  function separa(e, c) {
    let x = 0, z = 0; const P = G.player; for (const o of VIVOS) {
      if (o === e || o.morto) continue; const dx = e.x - o.x, dz = e.z - o.z, r = (e.w + o.w) * 1.15 + .35, d = dx * dx + dz * dz;
    if (d < r * r && abs(e.y - o.y) < 2.5) {
      const l = Math.sqrt(d) || .01, k = (1 - l / r) * 1.5; x += (dx / l || R() - .5) * k; z += (dz / l || R() - .5) * k;
    }
  }
    if (e.time !== 'monstro' && !e.alvo) {
      const dx = e.x - P.x, dz = e.z - P.z, d = hyp(dx, dz); if (d < .9 && abs(e.y - P.y) < 2) { x += dx / (d || 1) * .8; z += dz / (d || 1) * .8; }
    }
    c.sx = clamp(x, -1.3, 1.3); c.sz = clamp(z, -1.3, 1.3);
  }
  // Ninguém luta por dentro do outro: quem encosta demais no alvo é empurrado para a borda do corpo dele
  function afasta(e, c) {
    const q = e.alvo; if (!q || e.voa || c.noAr) return; const dx = e.x - q.x, dz = e.z - q.z, m = e.w + (q.w || .3) + .28, d = hyp(dx, dz);
    if (d >= m || abs(e.y - q.y) > 1.8) return;
    const k = Math.min(3.2, (m - d) * 9), s = d > .05 ? 1 / d : 0; e.vx += (s ? dx * s : -sen(q.yaw || 0)) * k; e.vz += (s ? dz * s : -cos(q.yaw || 0)) * k;
  }

  // ================= golpes =================
  const CORTA = new Set([
    'talho', 'giro', 'garra', 'varre', 'varrida', 'arco', 'serra', 'pinca', 'garras', 'corte1', 'corte2', 'corte3', 'varreL', 'cauda', 'corte']);
  const AVISO = {
    fogo: [1, .42, .12], gelo: [.45, .82, 1], sombra: [.72, .3, 1], raio: [1, .85, .3], terra: [1, .66, .3], vento: [.5, 1, .8], agua: [.3, .6, 1],
    luz: [1, .9, .5], vida: [.4, 1, .55]
  };
  const corDe = g => AVISO[g.elem] || [1, .34, .24], mult = e => e.def.dano ? e.dano / e.def.dano : 1;
  const AG = []; const depois = (t, f) => AG.push({ t, f });
  // Machuca q com o golpe g
  function acerta(e, q, g, o = {}) {
    if (!q || q.morto || q.fora) return 0; const dx = q.x - (o.x ?? e.x), dz = q.z - (o.z ?? e.z), l = hyp(dx, dz) || 1;
    let f = o.forca ?? 3.5 + Math.min(8, g.dano * .2); if (g.efeito === 'empurra') f *= 2; if (g.efeito === 'puxa') f *= -1.3;
    const h = {
      dano: Math.max(1, Math.round(g.dano * mult(e) * (o.mult || 1) * rnd(.9, 1.1))), elem: g.elem, de: e, kx: dx / l * f, kz: dz / l * f, ky: o.ky ?? 3,
      tipo: g.tipo, golpe: g.nome
    };
    if (!h.elem && e.elemElite) h.elem = e.elemElite;
    const n = q === G.player ? G.player.fere(h) : G.ents.fere(q, h);
    if (n > 0) {
      efeitos(e, q, g, n);
      if (e.voraz && e.hp < e.hpMax) {
        e.hp = Math.min(e.hpMax, e.hp + n * e.voraz); if (temFx()) Fx.solta('cura', e.x, e.y + .1, e.z, { n: .4, cor: [1, .35, .5] });
      }
    }
    return n;
  }
  // Efeitos que o golpe traz por escrito; os do elemento (queimar, esfriar...) o rpg.js já sorteia sozinho
  const EF = { veneno: n => ['veneno', 5, Math.max(1, n * .14)], lento: () => ['lento', 3, .4], congela: () => ['gelo', 1.4, 2] };
  function efeitos(e, q, g, n) { const f = temRPG() && RPG.efeito && EF[g.efeito]; if (f) { const [k, s, v] = f(n || g.dano); RPG.efeito(q, k, s, v, e); } }
  // Todos os inimigos de e num raio
  function emVolta(e, x, y, z, r, fn) {
    const P = G.player, c = e.mente, t = q => { const d = hyp(q.x - x, q.z - z) - q.w; if (d < r && q.y < y + r * .8 + 1.4 && q.y + q.h > y - 1.6) fn(q, d); };
    if (hostil(e, P) && podeJ(e) || c && c.q === P && podeJ({ bravo: 1, alvo: P })) t(P);
    for (const q of G.ents.list) if (
      abs(q.x - x) < r + q.w && abs(q.z - z) < r + q.w && !q.morto && q !== e && (hostil(e, q) || c && c.q === q) && !q.def.intocavel) t(q);
  }
  function golpeArea(o) {
    Bus.emit('golpe-area', o);
    const e = o.de, g = { nome: o.nome || 'area', tipo: 'area', dano: o.dano, elem: o.elem, efeito: o.efeito },
      bate = () => {
        impactoChao(o.x, o.y, o.z, o.raio, o.elem, o.treme); emVolta(e, o.x, o.y, o.z, o.raio, q => acerta(e, q, g, { x: o.x, z: o.z, ky: o.ky ?? 5 }));
      };
    if (o.aviso > 0) {
      if (temFx()) Fx.circulo(o.x, o.y + .06, o.z, { tipo: 'aviso', raio: o.raio, dur: o.aviso, cor: AVISO[o.elem] || [1, .34, .24] }); depois(o.aviso, bate);
    } else bate();
  }
  const PRESET = { fogo: 'fogo', gelo: 'gelo', raio: 'raio', terra: 'terra', sombra: 'sombra', agua: 'agua', vento: 'vento', luz: 'luz', eter: 'eter' };
  function impactoChao(x, y, z, r, elem, treme) {
    if (!temFx()) return; const P = G.player, d = hyp(P.x - x, P.z - z); if (d > 70) return;
    Fx.onda(x, y + .1, z, { raio: r * 1.25, elem, cor: elem ? undefined : [1, .92, .8], dur: .45 });
    Fx.solta('poeira', x, y + .1, z, { n: 1 + r * .4, esc: .8 + r * .16, r: r * .5 });
    if (PRESET[elem]) Fx.solta(PRESET[elem], x, y + .2, z, { n: 1.2, esc: .8 + r * .2, r: r * .5 });
    if (treme && G.treme && d < 24) G.treme(treme * (1 - d / 26));
  }

  // Escolhe um golpe que sirva agora
  function escolhe(e, c, q, d) {
    const L = e.def.golpes; if (!L || !L.length) return null; let s = 0, r = null; const f = e.fase || 1, ar = e.voa || e.est === 'voa';
    for (const g of L) {
      if ((c.cd[g.nome] || 0) > agora || d < (g.min || 0) || d > g.alc + (g.tipo === 'corpo' ? .15 : 0) || (g.fase || 1) > f || g.voando && !ar || g.voo && !ar
          || g.invoca) continue;
      if (g.efeito === 'furia' && (!c.gr || c.gr.L.length < 2 || d < 3)) continue;
      if (g.tipo === 'corpo' && abs(q.y - e.y) > 2.4 + e.h * .3) continue; const longe = d > 5 ? .5 + g.alc * .06 : 1, p = longe * (g.cd > 3 ? 1.6 : 1); s += p;
      if (R() * s < p) r = g;
    } return r; }
  const COMPRIDO = { projetil: 1, chuva: 1 };
  function comeca(e, c, g, q) {
    c.g = g; c.gt = 0; c.q = q; c.T = g.prep + g.dur + g.rec; c.fez = 0; c.bateu = []; c.nt = 0; c.mira = null; e.est = 'ataque'; e.gn = g.nome; e.gk = 0;
    c.cd[g.nome] = agora + c.T + g.cd * rnd(.85, 1.35); q._ug = agora; c.tVaga = agora;
    c.nGolpe = (c.nGolpe || 0) + 1; c.y1 = paraYaw(e, q.x, q.z); const v = q.vx !== undefined && q.was !== false ? .28 : 0;
    c.p = [q.x + (q.vx || 0) * v, q.y, q.z + (q.vz || 0) * v]; if (g.tipo === 'area' && !g.noalvo) c.p = null;
    if (temFx() && c.d2 < 3600) telegrafa(e, c, g, q); Bus.emit('telegrafa', e, g, c, q);
  }
  // Golpe de criatura que vive no jogo de outra pessoa: mostra o aviso no chão e, na hora, o efeito. O dano vem pela rede
  function encena(e, g, q, p, y1) {
    const c = e.menteR || (e.menteR = {}), P = G.player; c.d2 = (e.x - P.x) ** 2 + (e.z - P.z) ** 2; c.g = g; c.q = q; c.p = p; c.y1 = y1; c.gt = 0;
    if (temFx() && c.d2 < 3600) telegrafa(e, c, g, q || P);
    depois(g.prep, () => { if (c.g !== g || e.morto || e.fora) return; if (temFx() && c.d2 < 4900) Bus.emit('golpe-bicho', e, g); });
    depois(g.prep + g.dur, () => { if (c.g === g) c.g = null; });
  }
  function telegrafa(e, c, g, q) {
    if (g.efeito === 'furia') return;
    const cor = corDe(g), y = pe(e) + .06, sx = -sen(c.y1), sz = -cos(c.y1);
    if (g.tipo === 'area') {
      const a = g.avante ?? (g.noalvo ? 0 : Math.min(1.4, e.w)); if (!c.p) c.p = [e.x + sx * a, e.y, e.z + sz * a];
      else c.p[1] = chaoSob(c.p[0], c.p[1] + 1.5, c.p[2]);
      Fx.circulo(c.p[0], c.p[1] + .06, c.p[2], { tipo: 'aviso', raio: g.raio || 2.5, dur: g.prep, cor }); }
    else if (g.tipo === 'corpo' && ((g.arco || 0) >= 180 || g.dano >= 15 || e.elite)) Fx.circulo(e.x, y, e.z, {
      tipo: 'aviso', raio: g.alc + .3, dur: g.prep, cor, arco: Math.min(6.28, (g.arco || 110) * PI / 180), yaw: c.y1, segue: undefined
    });
    else if (g.tipo === 'sopro') Fx.circulo(e.x, y, e.z, g.linha ? { tipo: 'faixa', comp: g.alc, larg: (g.raio || 1.4), dur: g.prep, cor, yaw: c.y1 }
      : { tipo: 'aviso', raio: g.alc, dur: g.prep, cor, arco: (g.abre || .42) * 2, yaw: c.y1 });
    else if (g.tipo === 'salto' && (g.raio || g.dano >= 14 || e.elite)) Fx.circulo(
      c.p[0], chaoSob(c.p[0], c.p[1] + 1.5, c.p[2]) + .06, c.p[2], { tipo: 'aviso', raio: g.raio || 1.3, dur: g.prep + g.dur * .9, cor });
  }
  const chaoSob = (x, y, z) => { const t = W.top(piso(x), piso(z), piso(y)); return t > 0 ? t + 1 : y; };
  function fimGolpe(e, c) { c.g = null; e.est = 'parado'; e.gk = 0; e.gn = undefined; e.pitch = 0; }
  // Um quadro do golpe: preparar (ainda acompanha o alvo), bater, recuperar
  function golpeAtual(e, c, dt) {
    const g = c.g, q = c.q; c.gt += dt; const t = c.gt, a = g.prep, b = a + g.dur; e.est = 'ataque'; e.gn = g.nome;
    if (t < a) {
      if (t < a * .68 && q && !q.morto) {
        c.y1 = paraYaw(e, q.x, q.z); vira(e, c.y1, e.w > .7 ? 5 : 9, dt);
        if (g.tipo === 'salto' && t < a * .4) c.p = [q.x + (q.vx || 0) * .2, q.y, q.z + (q.vz || 0) * .2];
      } else vira(e, c.y1, 12, dt);
      if (g.tipo === 'investida' && !c.faixa && t > a * .3 && temFx() && c.d2 < 3600) {
        c.faixa = 1;
        if (!e.voa) Fx.circulo(e.x, pe(e) + .06, e.z, {
          tipo: 'faixa', comp: Math.min(g.vel * g.dur + 1.2, 14), larg: e.w * 2 + .5, dur: a * .7, cor: corDe(g), yaw: c.y1
        });
      }
      freia(e, c, dt, 10); if (e.voa) e.vy *= Math.exp(-dt * 5); }
    else if (t < b || c.noAr) {
      if (!c.fez) { c.fez = 1; c.faixa = 0; bate(e, c, g, q); } if (c.g) durante(e, c, g, q, dt);
      if (c.noAr && c.g) { if (t > b && !e.was && t < a + 1.6) c.gt = Math.min(c.gt, b); else if (e.was && t > a + .12 || t >= a + 1.6) pousa(e, c, g); }
    }
    else { if (!c.fez) { c.fez = 1; bate(e, c, g, q); } freia(e, c, dt, g.tipo === 'investida' ? 5 : 9); if (e.voa) e.vy *= Math.exp(-dt * 3); }
    if (!c.g) return; e.gk = Math.min(1, c.gt / c.T); if (c.gt >= c.T) { fimGolpe(e, c); depoisDoGolpe(e, c); }
  }
  function bate(e, c, g, q) {
    const sx = -sen(e.yaw), sz = -cos(e.yaw), y = e.y + e.h * .55, fx = temFx() && c.d2 < 4900;
    if (g.efeito === 'furia') uivo(e, c, g, fx); else if (g.tipo === 'corpo') golpeCorpo(e, c, g, fx);
    else if (g.tipo === 'investida') {
      c.dir = [sx, sz]; c.alvoY = q ? q.y + .3 : e.y; if (fx) Fx.solta('poeira', e.x, e.y + .1, e.z, { n: .8 }); som(e, .8, 1.1);
    }
    else if (g.tipo === 'salto') {
      const p = c.p || [e.x + sx * 3, e.y, e.z + sz * 3], T = clamp(g.dur, .3, .7), grav = 24 * DIMS[G.dim].grav, d = hyp(p[0] - e.x, p[2] - e.z),
        m = Math.min(1, (g.alc + 1.5) / (d || 1)), k = d > 1.1 ? (d - .7) / d : .3;
      e.vx = (p[0] - e.x) * m * k / T; e.vz = (p[2] - e.z) * m * k / T; e.vy = clamp(grav * T / 2 + clamp(p[1] - e.y, -2, 3) / T, 3.5, 13); e.was = false;
      e.ground = false; c.noAr = 1; if (fx) Fx.solta('poeira', e.x, e.y + .1, e.z, { n: .7 }); som(e, .7);
    }
    else if (g.tipo === 'projetil') atira(e, c, g, q); else if (g.tipo === 'cura') cura(e, q, fx);
    else if (g.tipo === 'area') {
      const p = c.p || [e.x, e.y, e.z];
      golpeArea({ de: e, x: p[0], y: p[1], z: p[2], raio: g.raio || 2.5, dano: g.dano, elem: g.elem, efeito: g.efeito, treme: g.treme, nome: g.nome });
      if (g.noalvo && fx && Fx.coluna) Fx.coluna(p[0], p[1], p[2], { raio: (g.raio || 2) * .5, alt: 5, elem: g.elem, dur: .7 });
    }
    else if (g.tipo === 'chuva') {
      const n = g.n || 5, p = c.p || [e.x, e.y, e.z]; for (let i = 0; i < n; i++) depois(
        i / n * g.dur, () => {
          if (e.morto || !q) return;
          const k = g.segue || i === 0 ? 0 : 1, r = rnd(1.2, 4.5) * k, w = R() * TAU, o = g.segue ? q : { x: p[0], z: p[2], y: p[1] }, X = o.x + cos(w) * r,
            Z = o.z + sen(w) * r, Y = chaoSob(X, o.y + 2, Z);
      golpeArea({ de: e, x: X, y: Y, z: Z, raio: g.raio || 1.4, dano: g.dano, elem: g.elem, efeito: g.efeito, aviso: .85, nome: g.nome });
      if (fx) Fx.parte({ x: X, y: Y + 12, z: Z, vy: -12 / .85, vida: .85, tam: .9, tam2: .7, cel: 'brilho', cor: corDe(g), nucleo: .8, soma: 1 });
    }); }
    else if (g.tipo === 'sopro') { c.tick = 0; som(e, 1, .8); }
    if (fx && y) Bus.emit('golpe-bicho', e, g);
  }
  // Uivo: anima o bando em volta e chama quem ainda não viu
  function uivo(e, c, g, fx) {
    som(e, 1.2, .8);
    if (fx) {
      Fx.onda(e.x, e.y + e.h * .8, e.z, { raio: 4.5, cor: [1, .5, .45], dur: .7 });
      Fx.onda(e.x, e.y + .1, e.z, { raio: g.raio || 9, cor: [1, .45, .4], dur: .9 });
    }
    if (e.alvo) chama(e, c, e.alvo);
    for (const o of VIVOS) if (o.time === e.time && !o.morto && d2de(e, o) < (g.raio || 9) ** 2) {
      if (temRPG() && RPG.efeito) RPG.efeito(o, 'forca', 8, .25, e); else o.dano = Math.max(o.dano, (o.def.dano || 0) * 1.2);
    }
  }
  function golpeCorpo(e, c, g, fx) {
    const arco = (g.arco || 115) * PI / 360, alc = g.alc + .45, y = e.y + e.h * .5;
    if (fx && CORTA.has(g.nome)) Fx.corte(e.x, y, e.z, {
      yaw: e.yaw, raio: alc * .82, arco: Math.min(5.8, arco * 2), larg: .35 + e.w * .5, sentido: c.nGolpe % 2 ? 1 : -1, elem: g.elem,
      cor: g.elem ? undefined : [1, .93, .84], giro: rnd(-.3, .3), dur: .22
    });
    let n = 0;
    emVolta(e, e.x, e.y, e.z, alc, (q, d) => {
      if (abs(q.y - e.y) > 1.6 + e.h * .5) return; if (arco < PI && d > .15 && abs(angDif(paraYaw(e, q.x, q.z), e.yaw)) > arco) return;
      if (acerta(e, q, g)) n++;
    });
    if (!n && fx) som(e, .5, 1.2);
    e.vx += -sen(e.yaw) * 2.2; e.vz += -cos(e.yaw) * 2.2; if (g.treme && G.treme && c.d2 < 400) G.treme(g.treme);
  }
  function durante(e, c, g, q, dt) {
    if (g.tipo === 'investida') {
      const v = g.vel || 10, [sx, sz] = c.dir; if (e.voa) { e.vx = sx * v; e.vz = sz * v; e.vy += ((c.alvoY - e.y) * 5 - e.vy) * Math.min(1, dt * 9); }
      else if (!podeIr(e, c, e.yaw, 0)) {
        const muro = e.wall; e.vx = e.vz = 0;
        if (muro && c.gt > g.prep + .06) {
          c.tonto = .9; if (temFx()) { Fx.solta('estrela', e.x, e.y + e.h, e.z, { n: .8 }); Fx.solta('poeira', e.x + sx * e.w, e.y + .4, e.z + sz * e.w, {}); }
          c.gt = g.prep + g.dur;
        }
      } else { e.vx = sx * v; e.vz = sz * v; }
      emVolta(e, e.x + sx * .4, e.y, e.z + sz * .4, e.w + .55, o => {
        if (c.bateu.includes(o)) return; c.bateu.push(o); acerta(e, o, g, { ky: 4.5 });
        if (o === q && !e.voa && e.w < .7) { e.vx *= .15; e.vz *= .15; c.gt = Math.max(c.gt, g.prep + g.dur); }
      });
    }
    else if (g.tipo === 'sopro') {
      c.tick -= dt; c.soproFx = (c.soproFx || 0) - dt;
      const L = e.def.boca, ox = e.x - sen(e.yaw) * (e.w + .2), oz = e.z - cos(e.yaw) * (e.w + .2), oy = e.y + (L ? e.h * 1.1 : e.h * .72);
      if (g.varre) vira(e, c.y1 + sen((c.gt - g.prep) / g.dur * PI * 2) * g.varre * .5, 6, dt); const ab = g.linha ? .08 : g.abre || .42;
      if (c.soproFx <= 0 && temFx() && c.d2 < 4900) {
        c.soproFx = .035; const cor = corDe(g), vv = Math.max(8, g.alc / .5); for (let i = 0; i < 2; i++) {
          const a = e.yaw + rnd(-ab, ab) * .85, k = q ? clamp((q.y + 1 - oy) / Math.max(3, g.alc), -.6, .4) : -.1;
        Fx.parte({
          x: ox, y: oy, z: oz, vx: -sen(a) * vv, vy: vv * k + rnd(-.6, .6), vz: -cos(a) * vv, vida: .5, tam: .3 * (1 + e.w), tam2: 1.1 + e.w, cor,
          cor2: g.elem === 'fogo' ? [.5, .1, .1] : [1, 1, 1], cel: g.elem === 'fogo' ? 'chama' + (R() * 4 | 0) : 'fumaca' + (R() * 4 | 0),
          soma: g.elem === 'fogo' ? .8 : .35, arrasto: 1.2, vgiro: rnd(-3, 3), alfa: .8
        });
      } }
      if (c.tick <= 0) {
        c.tick = .34; const gd = { ...g, dano: g.dano * .55 };
        emVolta(e, e.x, e.y, e.z, g.alc, (o, d) => {
          if (d > 1 && abs(angDif(paraYaw(e, o.x, o.z), e.yaw)) > ab + .12) return; if (!linha(e, o)) return; acerta(e, o, gd, { forca: 1.4, ky: 1 });
        });
      }
      freia(e, c, dt);
    }
    else if (g.tipo === 'corpo' && g.vezes > 1) {
      const i = piso((c.gt - g.prep) / g.dur * g.vezes); if (i > c.nt) { c.nt = i; golpeCorpo(e, c, g, temFx()); }
    } else if (g.tipo !== 'salto') freia(e, c, dt);
  }
  function pousa(e, c, g) {
    c.noAr = 0; c.gt = Math.max(c.gt, g.prep + g.dur); const r = g.raio || 1.15; let n = 0;
    emVolta(e, e.x, e.y, e.z, r + e.w * .5, o => { if (acerta(e, o, g, { ky: 4 })) n++; });
    if (temFx() && c.d2 < 4900) {
      if (g.raio) impactoChao(e.x, e.y, e.z, r, g.elem, g.dano > 13 ? .35 : 0); else Fx.solta('poeira', e.x, e.y + .06, e.z, { n: .7 });
    }
    e.vx *= .3; e.vz *= .3; }

  // ================= projéteis =================
  const APAR = { flecha: 'flecha', teia: 'teia', neve: 'bola_neve', pedrada: 'pedra', cuspe: 'gosma', onda: 'corte' };
  function atira(e, c, g, q) {
    const n = g.n || 1, sx = -sen(e.yaw), sz = -cos(e.yaw), x = e.x + sx * (e.w + .25), y = e.y + e.h * (e.voa ? .5 : .72), z = e.z + sz * (e.w + .25),
      v = g.vel || 16;
    let tx = q.x, ty = q.y + (q.h || 1.7) * .55, tz = q.z; const d = hyp(tx - x, ty - y, tz - z);
    const an = Math.min(1, .35 + (e.nivel || 1) * .05), T = d / v; tx += (q.vx || 0) * T * an; tz += (q.vz || 0) * T * an;
    const grav = g.parabola ? 13 : g.mun === 'flecha' ? 5 : 0, erro = (e.time === 'reino' ? .025 : .055) * (1 - Math.min(.6, (e.nivel || 1) * .03));
    for (let i = 0; i < n; i++) {
      const a = (n > 1 ? (i / (n - 1) - .5) * (g.leque || .5) : 0) + rnd(-erro, erro), dx = tx - x, dz = tz - z, h = hyp(dx, dz) || 1,
        X = (dx * cos(a) - dz * sen(a)) / h, Z = (dx * sen(a) + dz * cos(a)) / h;
      const sobe = (ty - y) / h + grav * h / (2 * v * v) + rnd(-erro, erro) * .4, l = hyp(1, sobe); projetil(
        {
          de: e, x, y, z, dir: [X / l, sobe / l, Z / l], vel: v * (grav ? l : 1), grav, raio: g.raio
            || .3, dano: g.dano * mult(e), elem: g.elem, vida: Math.max(1.2, (g.alc + 8) / v), area: g.area || (g.raio > .55 ? g.raio * 2.2 : 0),
        guia: g.guia ? q : null, alvo: q, golpe: g.nome, aparencia: g.mun || APAR[g.nome] || 'orbe', aoAcertar: o => o && efeitos(e, o, g) }); }
    if (temFx() && c.d2 < 3600 && g.mun !== 'flecha') Fx.solta(PRESET[g.elem] || 'impacto', x, y, z, { n: .4, esc: .6 }); som(e, .7);
  }
  const TIROS = [];
  function projetil(o) {
    if (typeof Combate !== 'undefined' && Combate.projetil) return Combate.projetil(o); const l = hyp(...o.dir) || 1, v = (o.vel || 16) / l;
    TIROS.push({ ...o, vx: o.dir[0] * v, vy: o.dir[1] * v, vz: o.dir[2] * v, t: 0 }); if (TIROS.length > 60) TIROS.shift();
  }
  // Reserva simples para quando combate.js não está carregado
  function andaTiros(dt) {
    for (let i = TIROS.length - 1; i >= 0; i--) {
      const p = TIROS[i], e = p.de; p.t += dt; p.vy -= (p.grav || 0) * dt;
      if (p.guia && !p.guia.morto) {
        const q = p.guia, dx = q.x - p.x, dy = q.y + 1 - p.y, dz = q.z - p.z, d = hyp(dx, dy, dz) || 1, k = Math.min(1, dt * 1.7);
        p.vx += (dx / d * p.vel - p.vx) * k; p.vy += (dy / d * p.vel - p.vy) * k; p.vz += (dz / d * p.vel - p.vz) * k;
      }
    const v = hyp(p.vx, p.vy, p.vz) || 1, m = v * dt, d = [p.vx / v, p.vy / v, p.vz / v], h = W.ray(p.x, p.y, p.z, d[0], d[1], d[2], m, true); let hit = null;
    const testa = q => {
      if (hit || q.morto) return; const x = clamp((q.x - p.x) * d[0] + (q.z - p.z) * d[2], 0, m), r = p.raio + q.w;
      if ((p.x + d[0] * x - q.x) ** 2 + (p.z + d[2] * x - q.z) ** 2 < r * r && p.y + p.raio > q.y && p.y - p.raio < q.y + q.h) hit = q;
    };
    if (hostil(e, G.player) && podeJ(e)) testa(G.player); for (const q of G.ents.list) if (q !== e && hostil(e, q) && !q.def.intocavel) testa(q);
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (temFx()) {
      if (p.aparencia === 'flecha') Fx.parte({
        x: p.x, y: p.y, z: p.z, vx: p.vx * .3, vy: p.vy * .3, vz: p.vz * .3, vida: .07, tam: .12, tam2: .05, estica: 3, cel: 'risco', cor: [1, .95, .8],
        soma: .6
      });
      else Fx.parte({
        x: p.x, y: p.y, z: p.z, vida: .16, tam: p.raio * 2.6, tam2: p.raio * .6, cel: 'brilho', cor: AVISO[p.elem] || [.7, 1, .8], nucleo: .9, soma: 1
      });
    }
    if (hit || h || p.t > (p.vida || 3)) {
      TIROS.splice(i, 1);
      if (hit || h) {
        if (p.area) golpeArea({ de: e, x: p.x, y: p.y - .3, z: p.z, raio: p.area, dano: p.dano, elem: p.elem });
        else if (hit) {
          const g = { dano: p.dano, elem: p.elem, de: e, kx: d[0] * 4, kz: d[2] * 4, ky: 2, tipo: 'projetil' };
          const n = hit === G.player ? hit.fere(g) : G.ents.fere(hit, g); if (n && p.aoAcertar) p.aoAcertar(hit);
        }
        if (temFx()) Fx.solta('faisca', p.x, p.y, p.z, { n: .5 });
      }
    }
  } }

  // ================= combate: decisões =================
  const irrompe = (e, c) => {
    c.oculto = 0; e.fundo = 0;
    if (c.C.enterra) {
      e.vy = 6.5; e.was = false;
      if (temFx()) { Fx.solta('terra', e.x, e.y + .2, e.z, { n: 1.6 }); Fx.solta('poeira', e.x, e.y + .1, e.z, { n: 1.6, esc: 1.4 }); }
      if (G.treme && c.d2 < 80) G.treme(.25);
    }
  };
  function mudaS(c, s, t) { c.s = s; c.ts = t; }
  function depoisDoGolpe(e, c) {
    if (c.caca) { c.t = 0; return; } const q = e.alvo; if (!q) { soltaVaga(e, c); return; } const L = c.tipo === 'atirador' || c.tipo === 'voador';
    if (!L && R() < .22 + Math.min(.2, (e.nivel || 1) * .015) + (e.elite ? .2 : 0)) { mudaS(c, '', 0); return; } // emenda outro golpe sem largar a vaga
    soltaVaga(e, c); if (L) mudaS(c, 'cerca', rnd(.3, 1));
    else { const r = R(); mudaS(c, r < .55 ? 'recua' : r < .75 ? 'hesita' : 'cerca', rnd(.45, 1.15)); if (R() < .4) c.lado = -c.lado; }
  }
  function perde(e, c) { soltaVaga(e, c); e.alvo = null; c.s = ''; c.m = c.visto ? 'busca' : 'calmo'; c.t = 0; c.escuta = .3; c.cam = null; }
  function pensaLuta(e, c, dp) {
    let q = e.alvo;
    if (!inimigo(e, q)) {
      e.alvo = null; soltaVaga(e, c); q = null; const o = maisPerto(e, c);
      if (o) { percebe(e, c, o, 1); q = o; } else { c.m = 'volta'; c.t = 0; c.cam = null; return; }
    }
    const C = c.C, dx = q.x - e.x, dz = q.z - e.z, d = Math.max(0, hyp(dx, dz)), casa = hyp(e.x - c.casa[0], e.z - c.casa[2]),
      limite = (C.territorio || 30) + (C.visao || 12) * .6, vejo = linha(e, q);
    c.d = d; c.vejo = vejo; if (vejo) { c.cego = 0; c.visto = [q.x, q.y, q.z]; } else c.cego += dp;
    if (c.cego > (e.elite ? 9 : 5.5) || casa > limite && d > 5 && !e.dono || d > (C.visao || 12) * 2.4
    ) { perde(e, c); if (casa > limite) c.m = 'volta'; return; }
    if (typeof C.medo === 'number' && C.medo > 0 && C.medo < .6 && e.hp < e.hpMax * C.medo && !c.fugiu && !e.elite && e.time === 'monstro') {
      c.fugiu = 1; c.m = 'foge'; c.t = 0; c.fim = agora + rnd(3, 5); c.de = q; soltaVaga(e, c); grito(e, '!', [.6, .85, 1], 1.1); return;
    }
    if (R() < .06) { const o = maisPerto(e, c); if (o && o !== q && d2de(e, o) < d * d * .4) { e.alvo = o; soltaVaga(e, c); return; } }
    if (c.ts > 0 && c.s !== '') return;
    if (c.luzMax && luzEm(q.x, q.y + .5, q.z) > c.luzMax || c.luzMax && q === G.player && luzP) {
      c.corajoso = R() < (luzP && q === G.player ? .03 : .1); if (!c.corajoso) { soltaVaga(e, c); mudaS(c, 'ronda', .8); return; }
    }
    if (c.tipo === 'atirador') return pensaAtirador(e, c, q, d, vejo); if (c.tipo === 'voador') return pensaVoador(e, c, q, d, vejo);
    // corpo a corpo
    const g = vejo && agora - (q._ug || 0) > respiro(q, e) ? escolhe(e, c, q, d) : null;
    // não há como chegar lá (torre, árvore, outra margem): sai de baixo, rodeia de longe e, por fim, desiste
    if (c.falhou > 1 && !(g && g.tipo === 'projetil')) {
      c.semVia = (c.semVia || 0) + dp; soltaVaga(e, c); if (c.semVia > 14) { c.semVia = c.falhou = 0; perde(e, c); c.m = 'volta'; return; }
      if (R() < dp * .25) c.falhou = 1; mudaS(c, 'ronda', rnd(.8, 1.6)); return;
    }
    if (g && COMPRIDO[g.tipo] ? pedeVaga(e, c, q, 1) : g && pedeVaga(e, c, q)) { comeca(e, c, g, q); return; }
    if (c.vaga === q || pedeVaga(e, c, q)) {
      if (agora - c.tVaga > 4.2) { soltaVaga(e, c); mudaS(c, 'cerca', rnd(.8, 1.6)); } else mudaS(
        c, d < curto(e) * .8 ? (pronto(e, c) ? 'hesita' : 'cerca') : 'aproxima', .12);
    } else mudaS(c, 'cerca', rnd(.3, .7));
  }
  // Intervalo entre ataques ao mesmo alvo. Quem está às costas do jogador espera mais, para o golpe não vir do nada
  // O novato ganha mais folga
  const respiro = (q, e) => {
    if (q !== G.player) return .5; const folga = Math.max(.35, .95 - q.nivel * .06) * (q.nivel < 5 ? 1.75 - q.nivel * .15 : 1);
    return folga * (e && abs(angDif(q.yaw + PI, Math.atan2(e.x - q.x, e.z - q.z))) > 1.5 ? 2.2 : 1);
  };
  const curto = e => {
    let m = 9; for (const g of e.def.golpes || []) if (g.tipo === 'corpo' && g.alc < m) m = g.alc;
    return m === 9 ? (e.def.golpes || [])[0] ? e.def.golpes[0].alc : 2 : m;
  },
    pronto = (e, c) => (e.def.golpes || []).some(g => (c.cd[g.nome] || 0) < agora + .25);
  function maisPerto(e, c) {
    let b = null, m = ((c.C.visao || 12) * 1.2) ** 2; const P = G.player;
    if (inimigo(e, P)) { const d = d2de(e, P) + ((e.y - P.y) * 1.5) ** 2; if (d < m) { m = d; b = P; } }
    for (const q of G.ents.list) if (q.time !== e.time && q.time !== 'neutro') {
      const d = d2de(e, q) + ((e.y - q.y) * 1.5) ** 2; if (d < m && inimigo(e, q)) { m = d; b = q; }
    }
    return b;
  }
  // Curandeiro do bando: larga o ataque para remendar quem está mal. Quem o interrompe evita a cura
  function remenda(e, c) {
    if ((c.tCura || 0) > agora) return false; let b = null, m = .66; c.tCura = agora + .7;
    for (const o of VIVOS) if (o !== e && o.time === e.time && !o.morto && d2de(e, o) < 170) { const k = o.hp / o.hpMax; if (k < m) { m = k; b = o; } }
    if (!b || !linha(e, b)) return false; c.tCura = agora + rnd(7, 10); const g = e.def.golpes[0];
    comeca(e, c, { nome: g ? g.nome : 'cura', tipo: 'cura', elem: 'vida', alc: 14, dano: 0, prep: 1.05, dur: .2, rec: .55, cd: 0 }, b); return true;
  }
  function cura(e, q, fx) {
    if (!q || q.morto) return; const n = Math.min(q.hpMax - q.hp, Math.round(q.hpMax * (q.elite ? .14 : .32))); q.hp += n; if (!fx) return;
    Fx.feixe(e.x, e.y + e.h, e.z, q.x, q.y + q.h * .6, q.z, { cor: AVISO.vida, larg: .22, dur: .45 });
    Fx.solta('cura', q.x, q.y + .1, q.z, { cor: AVISO.vida });
    Fx.numero(q.x, q.y + q.h + .3, q.z, '+' + n, { cor: AVISO.vida, tam: 1.05 });
  }
  function pensaAtirador(e, c, q, d, vejo) {
    if (c.C.cura && remenda(e, c)) return;
    const D = c.C.dist || 9, g = vejo && agora - (q._ug || 0) > respiro(q, e) * .8 ? escolhe(e, c, q, hyp(d, q.y - e.y)) : null,
      dpA = Math.min(.6, agora - (c.tA || 0));
    c.tA = agora;
    if (g && (d > 2 || R() < .5) && pedeVaga(e, c, q, 1)) { comeca(e, c, g, q); return; }
    c.folego = Math.min(1.8, (c.folego ?? 1.8) + dpA * .45);                      // recua um pouco, cansa e dá chance a quem correu até ele
    if (d < D * .55 && c.folego > .3) { c.folego -= .5; mudaS(c, 'recua', .25); } else if (d < 3.4) mudaS(c, 'hesita', rnd(.5, .9));
    else if (!vejo || d > (c.C.visao || 14) * .8 || d > D * 1.6) mudaS(c, 'aproxima', .2);
    else mudaS(c, R() < .25 ? 'hesita' : 'cerca', rnd(.3, .8)); if (R() < .15) c.lado = -c.lado;
  }
  function pensaVoador(e, c, q, d, vejo) {
    const g = vejo && agora - (q._ug || 0) > respiro(q, e) * .7 ? escolhe(e, c, q, hyp(d, q.y + 1 - e.y)) : null;
    if (g && pedeVaga(e, c, q, COMPRIDO[g.tipo])) { comeca(e, c, g, q); return; } mudaS(c, 'orbita', rnd(.2, .5)); if (R() < .08) c.lado = -c.lado;
  }

  // ================= combate: corpo =================
  const velDe = (e, c) => e.vel * (c.lento || 1) * (e.rapido || 1);
  function ageLuta(e, c, dt) {
    const q = e.alvo; if (!q) return;
    const v = velDe(e, c), d = hyp(q.x - e.x, q.z - e.z), y = paraYaw(e, q.x, q.z), perto = (c.curto || (c.curto = curto(e))) * .72; c.ts -= dt;
    if (c.tipo === 'voador') { orbita(e, c, q, d, v, dt); return; } let s = c.s || 'aproxima';
    if (s === 'aproxima') {
      if (c.tipo !== 'atirador' && d < perto && c.vejo) { freia(e, c, dt); vira(e, y, 8, dt); e.est = 'parado'; return; } const corre = d > 4.5;
      ruma(e, c, q.x, q.y, q.z, v * (corre ? 1 : .72), dt, 1); vira(e, c.rumo === undefined || d < 3 ? y : c.rumo, 9, dt); passoEst(e, corre);
    }
    else if (s === 'cerca' || s === 'ronda') {
      const A = Math.atan2(e.x - q.x, e.z - q.z),
        rr = s === 'ronda' ? c.falhou > 1 ? clamp(d, 9, 12) : 6 + c.anel * 2 : c.tipo === 'atirador' ? c.C.dist || 9 : perto + 1.5 + e.w + c.anel * 1.8;
      let w = c.lado * .5;
      if (agora < c.tw) w = c.w; else {
        for (const o of VIVOS) if (o !== e && o.alvo === q && !o.morto) {
          const k = angDif(A, Math.atan2(o.x - q.x, o.z - q.z)); if (abs(k) < .75) w += (k >= 0 ? 1 : -1) * (.75 - abs(k)) * 1.6;
        }
        // quem espera a vez prefere ficar à vista do jogador
        if (q === G.player) { const f = angDif(q.yaw + PI, A); if (abs(f) > 1.35) w = w * .5 + Math.sign(f) * .85; } c.w = w; c.tw = agora + .13; }
      const B = A + clamp(w, -1.1, 1.1), tx = q.x + sen(B) * rr, tz = q.z + cos(B) * rr, l = hyp(tx - e.x, tz - e.z), longe = d > rr + 4;
      if (longe) { ruma(e, c, tx, q.y, tz, v, dt); vira(e, c.rumo ?? y, 9, dt); passoEst(e, 1); }
      else { if (rumo(e, c, tx - e.x, tz - e.z, v * clamp(l * .5, .2, .5), dt) === null) c.lado = -c.lado; vira(e, y, 7, dt); passoEst(e, 0); } }
    else if (s === 'recua') {
      if (rumo(e, c, e.x - q.x + cos(e.ph) * .4, e.z - q.z + sen(e.ph) * .4, v * (c.tipo === 'atirador' ? .8 : .55), dt) === null) mudaS(c, 'cerca', .4);
      vira(e, y, 8, dt); passoEst(e, 0);
    }
    else { freia(e, c, dt); vira(e, y, 7, dt); e.est = 'parado'; }
  }
  const passoEst = (e, corre) => { const v = hyp(e.vx, e.vz); e.est = v < .25 ? 'parado' : corre && v > e.vel * .55 ? 'corre' : 'anda'; };
  function orbita(e, c, q, d, v, dt) {
    const A = Math.atan2(e.x - q.x, e.z - q.z), D = c.C.dist || 3.2, B = A + c.lado * .7, H = (c.C.altura || 2), fora = c.s === 'recua';
    let ty = q.y + H + sen(agora * 1.7 + e.ph) * .45 + (c.vejo ? 0 : 3); const rr = fora ? D * 1.7 : D * (.8 + c.anel * .5);
    voa(e, c, q.x + sen(B) * rr, ty, q.z + cos(B) * rr, d > rr + 5 ? v * 1.15 : v * .75, dt); vira(e, paraYaw(e, q.x, q.z), 6, dt); e.est = 'voa'; }

  // ================= água =================
  // Licença do momento: calmo ninguém entra na água; quem já caiu nela, luta, foge ou persegue pode nadar
  function licenca(e, c) {
    const b = W.get(piso(e.x), pe(e) - 1, piso(e.z)), folha = c.C.escala || b > 0 && FOFO[b] ? 2 : 0,
      calmo = c.m === 'calmo' || c.m === 'atento' || c.m === 'curioso';
    c.nada = folha | (e.swim || c.margem || c.C.zen || c.C.agua || c.nadaB && !(calmo && !c.caca) ? 1 : 0);
  }
  // Margem mais próxima: olha em 16 direções, do perto para o longe
  function achaMargem(e, c) {
    let b = null, m = 1e9; for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + e.ph; for (let r = 1.5; r < 70; r += 1.2 + r * .12) {
        const X = piso(e.x + cos(a) * r), Z = piso(e.z + sen(a) * r), t = W.top(X, Z, piso(e.y) + 5); if (t < 1) break; const q = W.get(X, t + 1, Z);
        const sobe = t + 1 - e.y; if (q > 0 && LIQ[q] || sobe < -1.4) continue;       // leito com alga ainda é fundo
        const k = r + (sobe > 1.6 ? 40 : 0) + (FOFO[W.get(X, t, Z)] ? 30 : 0);
        if (sobe < 4 && k < m) { m = k; b = [X + .5, t + 1, Z + .5]; } break;
      }
    }
    return b;
  }
  // Quem não é da água e está à toa nada até a margem. true = está cuidando disso
  function saiDaAgua(e, c, dt) {
    if (e.swim) c.nadou = agora; const boia = !e.was && agora - (c.nadou ?? -9) < .8;   // na superfície o corpo sobe e desce: só vale pisar firme
    if (!e.swim && !boia || c.C.zen || c.C.agua) { if (c.margem) { c.casa = [e.x, e.y, e.z]; c.margem = null; c.dest = null; } return false; }
    if ((c.tm = (c.tm ?? 0) - dt) < 0) { c.tm = c.margem ? 6 : 2.5; c.margem = achaMargem(e, c); c.cam = null; } if (!c.margem) return false;
    vaiAte(e, c, c.margem[0], c.margem[1], c.margem[2], Math.max(1.8, e.vel * .7), dt); if (e.wall) e.vy = Math.max(e.vy, 6.2); return true;
  }

  // ================= calma, busca e volta para casa =================
  function pensaMonstro(e, c, dp) {
    const C = c.C, P = G.player;
    if (c.aviso && c.aviso.t < agora) {
      const q = c.aviso.q; c.aviso = null; if (!e.alvo && inimigo(e, q)) { if (c.oculto) irrompe(e, c); percebe(e, c, q, 1); return; }
    }
    if (e.alvo && c.m !== 'luta' && c.m !== 'foge') {
      if (inimigo(e, e.alvo)) { const q = e.alvo; e.alvo = null; if (c.oculto) irrompe(e, c); percebe(e, c, q); } else e.alvo = null;
    }
    if (c.m === 'luta') { pensaLuta(e, c, dp); return; }
    if (c.m === 'foge') {
      if (agora > c.fim || !c.de || c.de.morto) {
        c.m = 'volta'; c.t = 0; e.hp = Math.min(e.hpMax, e.hp + e.hpMax * .15); if (inimigo(e, c.de) && d2de(e, c.de) < 200) percebe(e, c, c.de, 1);
      }
      return;
    }
    // olha em volta
    let b = null, bv = 0; const bico = c.oculto ? C.enterra ? 5.2 : 5.8 : 0;
    const olha = q => {
      const k = bico ? (hyp(q.x - e.x, q.y - e.y, q.z - e.z) < bico && linha(e, q) ? 1 : 0) : ve(e, c, q, c.m === 'busca'); if (k > bv) { bv = k; b = q; }
    };
    if (inimigo(e, P)) olha(P);
    for (const q of G.ents.list) if (q.time !== e.time && q.time !== 'neutro' && !q.morto && abs(q.x - e.x) < 26 && abs(q.z - e.z) < 26 && inimigo(e, q)
    ) olha(q);
    if (b) {
      c.sus += (bv * 2.6 + .5) * dp * (bico ? 9 : c.m === 'busca' ? 2 : 1); if (bv > .72) c.sus = 1;
      if (c.sus > .35 && c.m === 'calmo' && !c.oculto) { c.m = 'atento'; c.t = 0; grito(e, '?', [1, .86, .35], 1.15); }
      c.visto = [b.x, b.y, b.z]; if (c.sus >= 1) { if (c.oculto) irrompe(e, c); percebe(e, c, b); return; }
    } else { c.sus = Math.max(0, c.sus - dp * .22); if (c.m === 'atento' && c.sus < .2) { c.m = 'calmo'; c.dest = null; } }
    if (c.m === 'atento' && c.t > 2.2) { c.m = 'busca'; c.t = 0; c.escuta = 0; }
    if (c.m === 'busca' && c.t > (c.prazo || 9)) { c.m = 'volta'; c.t = 0; c.sus = 0; c.prazo = 0; c.cam = null; }
    if (c.m === 'volta' && (hyp(e.x - c.casa[0], e.z - c.casa[2]) < 2.2 || c.t > 25
    )) { c.m = 'calmo'; c.dest = null; c.fugiu = 0; if (C.enterra) c.oculto = 1; }
    if (c.m === 'calmo') {
      if (e.hp < e.hpMax && c.t > 6) e.hp = Math.min(e.hpMax, e.hp + e.hpMax * .04 * dp * 5); if (/^lobo/.test(e.tipo) && R() < .004) cacar(e, c);
      if (R() < .0015) som(e, .5);
    }
  }
  function ageMonstro(e, c, dt) {
    const v = velDe(e, c), m = c.m; if (m === 'luta') { ageLuta(e, c, dt); return; } if (c.caca) { ageCaca(e, c, dt); return; }
    if (c.oculto) {
      freia(e, c, dt);
      if (c.C.enterra) {
        e.fundo = Math.min(1, (e.fundo || 0) + dt * 1.2); e.est = 'dorme';
        if (e.fundo < 1 && temFx() && R() < dt * 14) Fx.solta('poeira', e.x, e.y + .1, e.z, { n: .4 });
      } else { e.est = e.voa ? 'parado' : 'parado'; if (e.voa) flutua(e, c, dt, .12); }
      return;
    }
    if (e.fundo) e.fundo = Math.max(0, e.fundo - dt * 4);
    if (m === 'foge') {
      const q = c.de;
      if (q) {
        if (e.voa) voa(e, c, e.x * 2 - q.x, e.y + 1, e.z * 2 - q.z, v * 1.1, dt);
        else { const r = rumo(e, c, e.x - q.x, e.z - q.z, v * 1.15, dt); if (r !== null) vira(e, r, 10, dt); passoEst(e, 1); }
      }
      return;
    }
    if (m === 'atento') {
      if (e.voa) flutua(e, c, dt, .2); else { freia(e, c, dt); e.est = 'parado'; } if (c.visto) vira(e, paraYaw(e, c.visto[0], c.visto[2]), 5, dt); return;
    }
    if (m === 'busca' && c.visto) {
      if (c.escuta > 0) {
        c.escuta -= dt; freia(e, c, dt); vira(e, paraYaw(e, c.visto[0], c.visto[2]), 5, dt); if (!e.voa) e.est = 'parado'; else flutua(e, c, dt, .2); return;
      }
      const d = vaiAte(e, c, c.visto[0], c.visto[1], c.visto[2], v * .7, dt);
      if (d < 1.6) { c.escuta = rnd(.8, 1.7); const a = R() * TAU; c.visto = [c.visto[0] + cos(a) * 4, c.visto[1], c.visto[2] + sen(a) * 4]; } return;
    }
    if (saiDaAgua(e, c, dt)) return; if (m === 'volta') { vaiAte(e, c, c.casa[0], c.casa[1], c.casa[2], v * .8, dt); return; } passeia(e, c, dt, v * .45);
  }
  const flutua = (e, c, dt, r) => {
    voa(e, c, c.casa[0] + sen(agora * .3 + e.ph) * r * 6, (c.chaoV > 0 ? c.chaoV : c.casa[1]) + (c.C.altura || 1.5) + sen(agora * 1.3 + e.ph * 3) * .25,
      c.casa[2] + cos(agora * .26 + e.ph) * r * 6, e.vel * .4, dt, 2);
    e.est = 'voa';
  };
  function vaiAte(e, c, x, y, z, v, dt) {
    let d;
    if (e.voa) {
      d = hyp(x - e.x, z - e.z); voa(e, c, x, y + (c.C.altura || 1.5), z, v, dt); vira(e, paraYaw(e, x, z), 5, dt); e.est = 'voa';
    } else { d = ruma(e, c, x, y, z, v, dt); if (c.rumo !== undefined && d > .4) vira(e, c.rumo, 7, dt); passoEst(e, v > e.vel * .8); }
    return d;
  }
  // Passeio: escolhe um ponto perto de casa (ou do líder), vai devagar, para, olha
  function passeia(e, c, dt, v) {
    if (e.voa && c.tipo === 'voador') {
      if (c.pausa > 0) { c.pausa -= dt; flutua(e, c, dt, 1); if (R() < dt * .3) e.olhaA = R() * TAU; vira(e, e.olhaA || e.yaw, 1.6, dt); return; }
    }
    if (!c.dest) {
      c.pausa -= dt; if (e.voa) flutua(e, c, dt, .4); else { freia(e, c, dt); e.est = 'parado'; } if (c.olhaA !== undefined) vira(e, c.olhaA, 2.2, dt);
      else if (R() < dt * .25) c.olhaA = e.yaw + rnd(-1.4, 1.4); if (c.pausa > 0) return; c.olhaA = undefined;
      const l = c.gr && lider(c.gr), o = l && l !== e && l.mente && !l.alvo ? [l.x, l.y, l.z] : c.casa,
        r = c.C.passeio || Math.min(9, (c.C.territorio || 16) * .5);
      let x = 0, z = 0;
      // bicho manso prefere lugar sem capim alto
      for (let i = 0; i < 4; i++) {
        const a = R() * TAU, k = rnd(1.5, r); x = o[0] + cos(a) * k; z = o[2] + sen(a) * k;
        if (e.time !== 'neutro' || W.get(piso(x), pe(e), piso(z)) === 0 && W.get(piso(x) + 1, pe(e), piso(z)) === 0) break;
      }
      if (e.voa || reta(c, e.x, pe(e), e.z, x, z)) { c.dest = [x, e.voa ? c.casa[1] : RY, z]; c.t = 0; } else c.pausa = rnd(.3, 1); return; }
    const d = vaiAte(e, c, c.dest[0], c.dest[1], c.dest[2], v, dt);
    if (d < .7 || c.t > 9 || c.preso > .6) { c.dest = null; c.preso = 0; c.pausa = rnd(1.4, 6); }
  }

  // ================= caça entre bichos =================
  const PRESAS = { raposa: ['lebre_lume', 'passaro'], lobo: ['nuvelha', 'lebre_lume', 'cervo_lume'] }; let ultCaca = -60;
  function cacar(e, c) {
    if (agora - ultCaca < 35) return; const L = PRESAS[familia(e)]; if (!L) return; let b = null, m = 22 * 22;
    for (const q of VIVOS) if (!q.morto && L.includes(q.tipo) && q.est !== 'voa') { const d = d2de(e, q); if (d < m && abs(q.y - e.y) < 4) { m = d; b = q; } }
    if (!b) return; ultCaca = agora; c.caca = b; c.t = 0; c.m = 'calmo';
    if (familia(e) === 'lobo' && c.gr) for (const o of c.gr.L) if (o !== e && o.mente && !o.alvo && !o.morto && R() < .7) { o.mente.caca = b; o.mente.t = 0; }
  }
  function ageCaca(e, c, dt) {
    const q = c.caca, d = q ? hyp(q.x - e.x, q.z - e.z) : 99;
    if (!q || q.fora || c.t > 16 || d > 34 || e.alvo || q.est === 'voa') { c.caca = null; c.m = 'volta'; c.t = 0; return; }
    if (q.morto) {
      if (d > 1.4) vaiAte(e, c, q.x, q.y, q.z, e.vel, dt); else { freia(e, c, dt); e.est = 'parado'; c.caca = null; c.dest = null; c.pausa = rnd(5, 9); }
      return;
    }
    const espreita = d > 5.5 && !(q.mente && q.mente.m === 'foge'), v = e.vel * (espreita ? .42 : 1.75);
    ruma(e, c, q.x + (q.vx || 0) * .25, q.y, q.z + (q.vz || 0) * .25, v, dt); vira(e, c.rumo ?? paraYaw(e, q.x, q.z), 10, dt); passoEst(e, !espreita);
    if (!espreita && q.mente) { q.mente.susto = e; }
    if (d < 1.15 + q.w) { const g = (e.def.golpes || [])[0]; if (g) { comeca(e, c, { ...g, prep: .12, dur: .2, rec: .4, tipo: 'corpo', alc: 1.8 }, q); } }
  }

  // ================= fauna =================
  function ameaca(e, c) {                                                       // quem assusta e a que distância "sentida"
    const P = G.player, I = G.I || {}; let b = null, m = 99;
    if (G.state !== 'titulo' && !P.morto) {
      const k = P.corre ? .72 : I.agacha ? 2.1 : P.spd > 1 ? 1 : 1.35; m = hyp(P.x - e.x, (P.y - e.y) * .6, P.z - e.z) * k; b = P;
    }
    const s = c.susto;
    if (s) {
      if (s.morto || s.fora || !s.mente || s.mente.caca !== e) c.susto = null; else { const d = hyp(s.x - e.x, s.z - e.z) * .8; if (d < m) { m = d; b = s; } }
    }
    for (const q of VIVOS) if (q.time === 'monstro' && q.mente.m === 'luta' && q !== e) {
      const d = hyp(q.x - e.x, q.z - e.z) * .9; if (d < m) { m = d; b = q; }
    }
    c.am = b; return m;
  }
  function pensaFauna(e, c, dp) {
    const C = c.C, d = ameaca(e, c), q = c.am, g = c.gr, foge = (C.foge || 5) * (C.medo > 0 ? .55 + C.medo * .45 : 0); c.dAm = d;
    if (e.alvo) e.alvo = null;
    if (c.raiva > agora && c.q && !c.q.morto) {
      const D = hyp(c.q.x - e.x, c.q.z - e.z), a = (e.def.golpes || [])[0];
      if (a && D < a.alc + 1 && (c.cd[a.nome] || 0) < agora) { comeca(e, c, a, c.q); return; } if (D < 9) { c.m = 'raiva'; return; }
    } else if (c.m === 'raiva') c.m = 'atento';
    if (C.medo > 0 && (d < foge || e.bravo > 5 || c.ouve > agora && d < foge * 1.6)) {
      if (c.m !== 'foge') { c.m = 'foge'; c.t = 0; som(e, .7); if (g) { g.alarme = agora + 3.5; g.q = q; } c.zig = R() * 6; if (R() < .5 && C.salta) e.vy = 5; }
      c.fim = agora + 1.6; c.caca = null; return;
    }
    if (c.m === 'foge') {
      if (d > foge * 2.1 && agora > c.fim) { c.m = 'atento'; c.t = 0; c.casa = [e.x, e.y, e.z]; if (g) g.pasto = [e.x, e.y, e.z]; } return;
    }
    if (g && g.alarme > agora && C.medo > 0 && d < foge * 2.4) {
      if (c.t2 === undefined) c.t2 = agora + R() * .5; if (agora > c.t2) { c.m = 'foge'; c.fim = agora + 1.5; c.t2 = undefined; c.t = 0; } return;
    }
    const vis = C.visao || 9;
    if (C.medo > 0 && d < vis && c.am === G.player) {
      if (C.curiosa && d > foge * 1.05 && G.player.spd < 5.2) { if (c.m !== 'curioso') { c.m = 'curioso'; c.t = 0; grito(e, '?', [1, .9, .55], .9); } return; }
      if (c.m === 'calmo' && c.t > 3) { c.m = 'atento'; c.t = 0; } return;
    }
    if (c.m === 'curioso' && (d > vis * 1.5 || c.t > 25)) { c.m = 'calmo'; c.t = -20; }
    if (c.m === 'atento' && c.t > rnd(1.6, 3.4)) { c.m = 'calmo'; c.t = 0; c.dest = null; }
    if (c.m === 'calmo' && familia(e) === 'raposa' && !c.caca && R() < .02) cacar(e, c);
    if (g && lider(g) === e && agora > g.tp && c.m === 'calmo') {
      g.tp = agora + rnd(12, 28);
      const P = G.player, l = hyp(P.x - e.x, P.z - e.z), a = l > 26 && l < 80 && R() < .7 ? Math.atan2(P.z - e.z, P.x - e.x) + rnd(-.6, .6) : R() * TAU,
        k = Math.min(rnd(6, 15), Math.max(3, l - 15)), x = e.x + cos(a) * k, z = e.z + sen(a) * k;
      if (reta(c, e.x, pe(e), e.z, x, z) && !LIQ[Math.max(0, W.em(x, RY, z))]) { g.pasto = [x, RY, z]; c.casa = g.pasto; }
    }
  }
  function ageFauna(e, c, dt) {
    const v = velDe(e, c), q = c.am, P = G.player; if (c.caca) { ageCaca(e, c, dt); return; }
    if (c.m === 'foge' && q) {
      let dx = e.x - q.x, dz = e.z - q.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
      const z = c.C.salta ? sen(agora * 7 + c.zig) * .8 : sen(agora * 1.3 + e.ph) * .25, g = c.gr && c.gr.L.length > 1 ? lider(c.gr) : null;
      let X = dx - dz * z, Z = dz + dx * z; if (g && g !== e) { X += clamp((g.x - e.x) * .08, -.5, .5); Z += clamp((g.z - e.z) * .08, -.5, .5); }
      const r = rumo(e, c, X, Z, v * (c.C.tipo === 'manada' ? 1.75 : 1.9), dt); if (r !== null) vira(e, r, 11, dt); e.est = 'corre'; return; }
    if (c.m === 'raiva' && c.q) { vaiAte(e, c, c.q.x, c.q.y, c.q.z, v * 1.3, dt); return; }
    if (c.m === 'atento') { freia(e, c, dt); e.est = 'parado'; if (q) vira(e, paraYaw(e, q.x, q.z), 6, dt); return; }
    if (c.m === 'curioso') {
      const d = hyp(P.x - e.x, P.z - e.z), D = (c.C.foge || 7) + 1.2;
      if (d > D + 2.5) { ruma(e, c, P.x, P.y, P.z, v * .75, dt); vira(e, c.rumo ?? e.yaw, 7, dt); passoEst(e, 0); } else {
        freia(e, c, dt); e.est = 'parado'; vira(e, paraYaw(e, P.x, P.z), 5, dt); if (R() < dt * .12 && e.was) { e.vy = 4.2; e.was = false; }
      }
      return;
    }
    if (c.C.zen) { zen(e, c, dt, v); return; } if (saiDaAgua(e, c, dt)) return; if (c.gr && c.gr.L.length > 1 && !c.dest) c.casa = c.gr.pasto;
    passeia(e, c, dt, v * .42);
  }
  // Capivara: procura água, entra e fica. Fora dela, senta
  function zen(e, c, dt, v) {
    if (e.swim) {
      freia(e, c, dt, 2); e.est = 'parado'; e.senta = 0; if (R() < dt * .05) c.dest = null; if (R() < dt * .2) c.olhaA = R() * TAU;
      if (c.olhaA !== undefined) vira(e, c.olhaA, .6, dt); return;
    }
    if (c.agua === undefined) {
      c.agua = null;
      for (let i = 0; i < 90 && !c.agua; i++) {
        const a = R() * TAU, r = 1 + R() * 8, x = piso(e.x + cos(a) * r), z = piso(e.z + sen(a) * r), y = pe(e);
        for (let k = 1; k > -3; k--) if (W.get(x, y + k, z) > 0 && LIQ[W.get(x, y + k, z)] === 1) { c.agua = [x + .5, y + k, z + .5]; break; }
      }
    }
    if (c.agua && c.t > 4 && c.t < 40) { e.senta = 0; if (vaiAte(e, c, c.agua[0], c.agua[1], c.agua[2], v * .7, dt) < .4) c.agua = undefined; return; }
    if (e.senta) { freia(e, c, dt); e.est = 'senta'; if (c.t > 45) { c.t = 0; e.senta = 0; } return; } if (R() < dt * .08 && e.was) { e.senta = 1; c.t = 5; }
    passeia(e, c, dt, v * .5);
  }

  // ================= dragão =================
  const voaF = (e, x, y, z, v, g, dt) => Reg.feras && Reg.feras.voaPara ? Reg.feras.voaPara(e, x, y, z, v, g, dt) : voa(e, e.mente, x, y, z, v, dt);
  function dragao(e, c, dt) {
    const q = e.alvo; c.t += 0;
    if (q && !inimigo(e, q) || q && hyp(q.x - c.casa[0], q.z - c.casa[2]) > 130) {
      e.alvo = null; if (e.time === 'monstro') e.time = 'neutro'; c.m = 'calmo'; soltaVaga(e, c);
    }
    c.ta = (c.ta ?? rnd(12, 25)) - dt; if (c.g) { golpeAtual(e, c, dt); if (c.g && e.voa) W.move(e, dt); else if (!e.voa) fisica(e, c, dt); return; }
    const no = c.noChao = c.noChao ?? !e.voa;
    if (!q) {
      if (no) {
        e.voa = false; if (c.ta < 0) { c.noChao = false; c.ta = rnd(25, 50); return; }
        if (c.ta > 14 || c.sono) {
          c.sono = c.ta > 4; freia(e, c, dt); e.est = c.sono && noite > .5 ? 'dorme' : 'parado';
        } else passeia(e, c, dt, e.def.velChao || 3);
        fisica(e, c, dt); return;
      }
      e.voa = true; e.est = 'voa'; const a = Math.atan2(e.z - c.casa[2], e.x - c.casa[0]) + .5, r = 44;
      if (c.ta < 0) {
        const d = voaF(e, c.casa[0], c.casa[1], c.casa[2], 7, 1.4, dt), t = W.top(piso(e.x), piso(e.z), piso(e.y) + 2);
        if (t > 0 && e.y < t + 2.2 || d < 3) { pousaD(e, c, t); } return;
      }
      voaF(e, c.casa[0] + cos(a) * r, c.casa[1] + 20 + sen(agora * .2) * 6, c.casa[2] + sen(a) * r, e.vel, .9, dt); return;
    }
    const d = hyp(q.x - e.x, q.z - e.z), y = paraYaw(e, q.x, q.z);
    if (c.ta < 0) {
      c.noChao = !no; c.ta = c.noChao ? rnd(9, 14) : rnd(7, 11);
      if (!c.noChao) { e.vy = 9; som(e, 1); if (temFx()) Fx.onda(e.x, e.y + .1, e.z, { raio: 8, cor: [.9, .95, 1] }); }
    }
    c.tp2 = (c.tp2 || 0) - dt;
    if (c.noChao && e.voa) {
      voaF(e, q.x + sen(y) * 7, q.y, q.z + cos(y) * 7, 12, 2, dt); const t = W.top(piso(e.x), piso(e.z), piso(e.y) + 2); e.est = 'voa';
      if (t > 0 && e.y < t + 2.4) { pousaD(e, c, t); golpeArea({ de: e, x: e.x, y: e.y, z: e.z, raio: 6, dano: 18 * mult(e), treme: .8 }); } return;
    }
    if (c.tp2 < 0) {
      c.tp2 = .2; const g = escolhe(e, c, q, d); if (g && (g.voando ? !c.noChao : c.noChao || g.nome === 'sopro')) { comeca(e, c, g, q); return; }
    }
    if (c.noChao) {
      e.voa = false;
      if (d > 4.6) { ruma(e, c, q.x, q.y, q.z, (e.def.velChao || 3.4) * 1.5, dt); vira(e, c.rumo ?? y, 2.6, dt); } else { freia(e, c, dt); vira(e, y, 2.4, dt); }
      passoEst(e, 0); fisica(e, c, dt);
    } else {
      e.voa = true; e.est = 'voa'; const a = Math.atan2(e.z - q.z, e.x - q.x) + .6 * c.lado;
      voaF(e, q.x + cos(a) * 17, q.y + 8 + sen(agora * .7) * 2, q.z + sen(a) * 17, e.vel * 1.2, 1.5, dt);
      if (R() < dt * .6) vira(e, y, 9, dt);
    }
  }
  function pousaD(e, c, t) {
    c.noChao = true; c.ta = e.alvo ? rnd(9, 14) : rnd(18, 40); e.voa = false; e.y = Math.max(e.y, t + 1); e.vy = 0; e.est = 'parado';
    if (temFx()) { Fx.onda(e.x, e.y + .1, e.z, { raio: 7, cor: [.95, .95, 1] }); Fx.solta('poeira', e.x, e.y + .2, e.z, { n: 3, esc: 2.4, r: 2 }); }
    if (G.treme && c.d2 < 900) G.treme(.6);
  }

  // ================= aliados sem dono de ia (invocações, filhote) =================
  function pensaAliado(e, c, dp) {
    const D = e.dono || G.player; if (e.alvo && !inimigo(e, e.alvo)) e.alvo = null;
    if (!e.alvo) { const o = maisPerto(e, c); if (o && (linha(e, o) || d2de(e, o) < 30) && d2de(o, D) < 500) percebe(e, c, o, 1); }
    if (d2de(e, D) > 900) { e.alvo = null; e.x = D.x + rnd(-2, 2); e.z = D.z + rnd(-2, 2); e.y = D.y + .4; c.cam = null; c.m = 'calmo'; }
    c.casa = [D.x, D.y, D.z]; if (e.alvo) { c.m = 'luta'; pensaLuta(e, c, dp); if (c.m === 'volta') c.m = 'calmo'; } else c.m = 'calmo';
  }
  function ageAliado(e, c, dt) {
    if (c.m === 'luta' && e.alvo) { ageLuta(e, c, dt); return; }
    const D = e.dono || G.player, y = D.yaw || 0, k = (e.id % 3 - 1) * 1.7, x = D.x + sen(y) * 2.6 + cos(y) * k, z = D.z + cos(y) * 2.6 - sen(y) * k,
      d = hyp(x - e.x, z - e.z);
    if (d > 1.6) vaiAte(e, c, x, D.y, z, d > 7 ? Math.max(e.vel, 8) : e.vel * .8, dt);
    else if (e.voa) {
      voa(e, c, x, D.y + (c.C.altura || 1.6), z, e.vel * .4, dt); vira(e, y, 3, dt);
    } else { freia(e, c, dt); e.est = 'parado'; vira(e, y, 2, dt); }
  }

  // ================= soldados do reino =================
  const gp = (nome, acao, o) => ({ nome, acao, tipo: 'corpo', alc: 2.5, dano: 13, prep: .32, dur: .12, rec: .36, cd: .5, raio: 1.6, ...o });
  const FARDA = {
    dims: null, comp: { tipo: 'soldado', visao: 20, territorio: 30, medo: 0 }, time: 'reino', hp: 150, dano: 13, def: 6, vel: 4.3, xp: 0, saque: [],
    moedas: [0, 0], peso: .8, som: 'guarda', soldado: 1
  };
  const fichas = () => {
    const H = Reg.bicho.humano; if (!H) return;
    const f = (k, o) => { if (!Reg.bicho[k]) Reg.bicho[k] = { ...H, ...FARDA, inicia: undefined, ia: undefined, interage: undefined, ...o }; };
    f('soldado', { nome: 'Guarda', arma: 'espada_ferro', escudo: 1, golpes: [
      gp('corte1', 'golpe1'), gp('corte2', 'golpe2', { arco: 150 }), gp('corte3', 'golpe3', { dano: 19, prep: .44, rec: .5, cd: 3 }),
      gp('investida', 'estocada', { tipo: 'investida', alc: 5.5, min: 3, vel: 10, dur: .26, prep: .36, rec: .3, cd: 5, dano: 16 })] });
    f('soldado_lanca', { nome: 'Lanceiro', arma: 'lanca_ferro', golpes: [
      gp('estoca', 'golpe1', { alc: 3.6, arco: 50, dano: 14 }), gp('varreL', 'golpe2', { alc: 3.5, arco: 190, dano: 12, cd: 2 }),
      gp('avanca', 'estocada', { tipo: 'investida', alc: 6.5, min: 3.8, vel: 12, dur: .26, prep: .38, rec: .32, cd: 4.5, dano: 18 })] });
    f('soldado_arco', {
      nome: 'Arqueiro', arma: 'arco_madeira', hp: 110, comp: { ...FARDA.comp, dist: 11, visao: 28 },
      golpes: [gp('flechada', 'arco', { tipo: 'projetil', alc: 28, vel: 32, mun: 'flecha', dano: 15, prep: .74, dur: .1, rec: 1, cd: .5, raio: .16 })]
    });
  };
  // Lanterna que a ronda leva à noite. Não é item do jogo: só existe na mão dos guardas (Armas.prende acha pelo nome)
  Object.defineProperty(Reg.item, 'lanterna_ronda', { enumerable: false, configurable: true, value: {
    key: 'lanterna_ronda', id: -1, name: 'Lanterna de ronda', tipo: 'adereco', max: 1, rar: 0
  } });
  // o "para baixo" da mão é +x do modelo
  Reg.modelo['arma.lanterna_ronda'] = () => { const m = new Malha(); m.em({ r: [0, 0, PI / 2], p: [-.02, 0, 0] }, () => {
    m.cor(0x5a4a3e, { mat: 'metal' });
    m.tubo([[-.045, 0, 0], [-.05, -.05, 0], [0, -.075, 0], [.05, -.05, 0], [.045, 0, 0]].map(p => [p[0], p[1] + .02, p[2]]), .008, { seg: 6 });
    m.torno([[.012, -.1], [.02, -.115], [.09, -.15], [.1, -.165], [.085, -.17]], 0, 0, 0, 8);
    m.torno([[.085, -.36], [.1, -.355], [.095, -.335], [.07, -.33]], 0, 0, 0, 8); m.cor(0xf0c45a, { mat: 'metal' });
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4; m.tubo([[cos(a) * .082, -.165, sen(a) * .082], [cos(a) * .082, -.34, sen(a) * .082]], .007, { seg: 5 });
    }
    m.cor(0xffd27a, { mat: 'energia', emis: 1, contorno: 0 }); m.torno([[.0, -.335], [.055, -.32], [.066, -.27], [.045, -.21], [0, -.175]], 0, 0, 0, 9);
  }); return m; };
  // Braço que leva a lanterna: antebraço à frente e a mão desfaz o giro, para ela pender a prumo e balançar com o passo
  const fache = L => (p, a, t) => {
    const b = sen(t * 2.6) * .05 * (1 + Math.min(1.5, a.vel || 0)), x = .28 + b * .5, y = .95 + b;
    p.r('braco' + L, x, 0, L === 'D' ? .1 : -.1).r('antebraco' + L, y, 0, 0).r('mao' + L, -(x + y) + b * 1.6, 0, 0);
  },
    facheD = fache('D'), facheE = fache('E');
  function pensaSoldado(e, c, dp) {
    if (e.conversando) return; const P = G.player;
    if (c.aviso && c.aviso.t < agora) { const q = c.aviso.q; c.aviso = null; if (!e.alvo && inimigo(e, q)) percebe(e, c, q, 1); }
    const T = c.C.territorio || 30;
    if (e.alvo && (!inimigo(e, e.alvo) || hyp(e.alvo.x - c.casa[0], e.alvo.z - c.casa[2]) > T + 8
    )) { e.alvo = null; soltaVaga(e, c); c.m = 'posto'; c.cam = null; }
    if (!e.alvo) {
      let b = null, m = T * T;
      for (const q of VIVOS) if (q.time === 'monstro' || q.time === 'chefe') {
        const d = d2de(e, q);
        if (d < m && inimigo(e, q) && (q.x - c.casa[0]) ** 2 + (q.z - c.casa[2]) ** 2 < T * T && (d < 60 || linha(e, q))) { m = d; b = q; }
      }
      if (b && !(b.mente && b.mente.oculto)) { c.m = 'luta'; percebe(e, c, b); mudaS(c, 'hesita', rnd(.1, .35)); }
    }
    if (e.alvo) {
      c.m = 'luta'; const t = c.tipo; c.tipo = e.def.comp.dist ? 'atirador' : 'soldado'; pensaLuta(e, c, dp); c.tipo = t;
      if (c.m !== 'luta') { c.m = 'posto'; e.alvo = null; } defende(e, c); return;
    }
    if (c.m !== 'posto') { c.m = 'posto'; c.t = 0; c.cam = null; if (c.lutou) { c.lutou = 0; if (R() < .5) gesto(c, 'vitoria', 1.8); } }
    if (e.hp < e.hpMax) e.hp = Math.min(e.hpMax, e.hp + e.hpMax * .03 * dp * 4);
    // presta atenção em quem passa
    let b = null, m = 8 * 8; const olha = q => { const d = d2de(e, q); if (d < m && abs(q.y - e.y) < 3) { m = d; b = q; } }; olha(P);
    for (const q of VIVOS) if (q !== e && (q.tipo === 'humano' || q.time === 'aliado') && !q.def.soldado) olha(q);
    if (R() < .3) for (const q of G.ents.list) if (q.tipo === 'humano' && !q.mente && q !== e) olha(q); c.olha = b;
    // quem chega perto e devagar quer conversa: o guarda para e vira para ele, mas não a noite inteira
    if (b === P && m < 8 && P.spd < 5.2 && !(agora < c.semPapo)) {
      c.para = Math.max(c.para || 0, agora + .8); c.tPapo = (c.tPapo || 0) + dp; if (c.tPapo > 16) { c.tPapo = 0; c.semPapo = agora + 25; }
    } else if (b !== P) c.tPapo = 0;
    if (b === P && m < 14 && agora > (c.saudou || 0) && !c.gesto && P.spd < 6.5 && abs(angDif(paraYaw(e, P.x, P.z), e.yaw)) < 1.3
    ) { c.saudou = agora + rnd(70, 140); gesto(c, 'acena', 1.7); Bus.emit('saudacao', e); } else if (!c.gesto && !b && R() < .004) gesto(c, 'pensa', 2.6);
  }
  const gesto = (c, a, t) => { c.gesto = a; c.gt0 = agora; c.gd = t; };
  // Ergue o escudo quando vê o golpe vindo
  function defende(e, c) {
    if (!e.def.escudo || c.g || c.bloq > 0 || !e.alvo) return;
    for (const q of VIVOS) {
      const m = q.mente;
      if (m.g && m.q === e && m.gt < m.g.prep && m.gt > m.g.prep * .35 && R() < .4 && abs(angDif(paraYaw(e, q.x, q.z), e.yaw)) < 1.1
      ) { c.bloq = m.g.prep - m.gt + m.g.dur + .15; e.defesa = c.defB + 26; mudaS(c, 'hesita', c.bloq); return; }
    }
  }
  function ageSoldado(e, c, dt) {
    if (c.m === 'luta' && e.alvo) { c.lutou = 1; const t = c.tipo; c.tipo = e.def.comp.dist ? 'atirador' : 'soldado'; ageLuta(e, c, dt); c.tipo = t; return; }
    const r = c.rota;
    if (e.conversando) { freia(e, c, dt); e.est = 'parado'; vira(e, paraYaw(e, G.player.x, G.player.z), 6, dt); return; }
    if (c.gesto && c.gesto !== 'pensa' || c.para > agora) {
      freia(e, c, dt); e.est = 'parado'; const o = c.olha; if (o && (c.gesto === 'acena' || c.tPapo > 0)) vira(e, paraYaw(e, o.x, o.z), 3, dt); return;
    }
    if (r && r.length > 1) {
      const p = r[c.ri = (c.ri || 0) % r.length], d = vaiAte(e, c, p[0], p[1], p[2], 1.55, dt);
      if (d < .7 || c.t > 40 || c.preso > 3) {
        c.t = 0; c.preso = 0; if (c.volta) c.ri--; else c.ri++;
        if (c.ri >= r.length) { if (c.fecha) c.ri = 0; else { c.volta = 1; c.ri = r.length - 2; } } else if (c.ri < 0) { c.volta = 0; c.ri = 1; }
        if (R() < .7) c.para = agora + rnd(1.5, 4.5);
      }
      return;
    }
    const d = hyp(c.casa[0] - e.x, c.casa[2] - e.z); if (d > .7) vaiAte(e, c, c.casa[0], c.casa[1], c.casa[2], d > 6 ? 3 : 1.6, dt);
    else { freia(e, c, dt); e.est = 'parado'; vira(e, c.frente ?? e.yaw, 2.4, dt); }
  }
  // Preenche ent.anim, o que personagem.js lê
  function animaSoldado(e, c, dt) {
    const a = e.anim || (e.anim = {}), v = hyp(e.vx, e.vz), luta = c.m === 'luta';
    a.mov = e.swim ? 'nada' : !e.was && e.vy < -5 ? 'cai' : v > 3.4 ? 'corre' : v > .22 ? 'anda' : 'parado'; a.vel = v; a.fase = e.andou; a.vy = e.vy;
    if (e.conversando) { c.gesto = null; return; }                               // o motor de conversa manda no rosto e nos gestos
    a.acao = undefined; a.k = undefined; if (e.morto) return;
    if (c.g) { a.acao = c.g.acao || 'golpe1'; a.k = e.gk; } else if (c.bloq > 0) { a.acao = 'bloqueia'; a.k = .5; }
    else if (c.tonto > .1) { a.acao = 'dor'; a.k = 1 - c.tonto; }
    else if (c.gesto) { const k = (agora - c.gt0) / c.gd; if (k >= 1) c.gesto = null; else { a.acao = c.gesto; a.k = k; } }
    let oy = 0, op = 0; const o = luta ? e.alvo : c.olha;
    if (o && (!c.gesto || c.gesto === 'acena')) {
      oy = angDif(paraYaw(e, o.x, o.z), e.yaw); if (abs(oy) > 1.7) oy = 0; else { oy = clamp(oy, -1.05, 1.05); op = clamp((o.y - e.y) * .22, -.4, .5); }
    } else if (!o) oy = sen(agora * .31 + e.ph * 4) > .55 ? sen(agora * .13 + e.ph) * .6 : 0;
    const k = 1 - Math.exp(-dt * 5); a.olhaY = (a.olhaY || 0) + (oy - (a.olhaY || 0)) * k; a.olhaP = (a.olhaP || 0) + (op - (a.olhaP || 0)) * k;
    a.expr = luta ? 'determinado' : c.gesto === 'acena' || c.gesto === 'vitoria' ? 'feliz' : undefined;
    const M = e.maos || (e.maos = {}); if (!c.arma) c.arma = e.arma || e.def.arma; const lanca = /^lanca/.test(c.arma); M.D = c.arma;
    e.guardada = !luta && !lanca && !c.bloq; M.E = luta && e.def.escudo ? 'escudo' : null;
    const facho = !luta && noite > .45 && c.rota && !/^arco/.test(c.arma);
    if (facho) { if (lanca) M.E = 'lanterna_ronda'; else { M.D = 'lanterna_ronda'; e.guardada = false; } }
    e.ajusta = facho ? lanca ? facheE : facheD : null; if (facho && c.gesto === 'pensa') c.gesto = null; c.facho = facho && c.d2 < 2500 ? 1 : 0;
  }

  // ================= sombras e o amanhecer =================
  function some(e, c, dt) {
    if (c.some === undefined) { c.some = 0; soltaVaga(e, c); if (c.g) fimGolpe(e, c); e.alvo = null; } c.some += dt / 1.9; e.est = 'parado'; e.vx *= .9;
    e.vz *= .9; e.alfa = Math.max(0, 1 - c.some);
    if (temFx() && c.d2 < 3600 && R() < dt * 16) Fx.solta(
      c.C.some ? 'sombra' : 'poeira', e.x + rnd(-.3, .3), e.y + rnd(.2, e.h), e.z + rnd(-.3, .3), { n: .5, esc: .8 });
    if (c.some >= 1) e.fora = true;
  }
  const solForte = () => (G.dim === 0 || G.dim === DIM.palco) && noite < .22 && G.time > .245 && G.time < .77;

  // ================= um quadro de vida =================
  let custo = 0, media = 0, avisos = 0, medindo = false, nq = 0;                 // o relógio também custa: mede só 1 quadro em cada 8
  function tica(e, dt, g) {
    if (e.semIA || e.montado || e.controle) return; if (G !== g) { G = g; W = g.world; } const t0 = medindo ? performance.now() : 0;
    try { vive(e, dt); } catch (x) { if (avisos++ < 6) console.error('ia de ' + e.tipo, x); e.mente = null; e.vx = e.vz = 0; }
    if (medindo) custo += performance.now() - t0;
  }
  function vive(e, dt) {
    let c = e.mente; if (!c) { c = mente(e); if (!e.voa && e.was === undefined) { e.vy = 0; } } const P = G.player;
    c.d2 = (e.x - P.x) ** 2 + (e.z - P.z) ** 2 + (e.y - P.y) ** 2 * .5;
    // longe do jogador: menos passos por segundo, e muito longe só espera
    c.ac += dt; const passo = c.d2 > 12000 ? .5 : c.d2 > 6400 ? .16 : c.d2 > 2900 ? .066 : c.d2 > 1100 && !c.noAr ? .024 : 0; if (c.ac < passo) return;
    dt = Math.min(.12, c.ac); c.ac = 0; if (c.d2 > 12000 && !e.def.longe) { e.vx = e.vz = 0; return; }
    c.t += dt; if (c.tonto > 0) c.tonto -= dt; if (c.bloq > 0) { c.bloq -= dt; if (c.bloq <= 0) e.defesa = c.defB; }
    if (c.some !== undefined) { some(e, c, dt); fisica(e, c, dt); return; }
    // atordoado, congelado ou com medo o corpo fica com o rpg.js: na volta, esquece o golpe que estava no meio
    if (agora - (c.ult ?? agora) > .4 + passo && c.g) { fimGolpe(e, c); soltaVaga(e, c); c.noAr = 0; } c.ult = agora;
    c.lento = 1; let trava = 0; const E = e.efeitos;
    if (E && E.length && !temRPG()) for (const q of E) {
      if (q.k === 'atordoado' || q.k === 'gelo') trava = 1; else if (q.k === 'lento') c.lento = Math.min(c.lento, 1 - (q.f && q.f < 1 ? q.f : .45));
      else if (q.k === 'medo' && c.m !== 'foge') { c.m = 'foge'; c.de = e.alvo || P; c.fim = agora + 1; soltaVaga(e, c); if (c.g) fimGolpe(e, c); }
    }
    if (trava) {
      if (c.g) { fimGolpe(e, c); soltaVaga(e, c); } freia(e, c, dt); e.est = 'parado'; if (e.voa) { e.vy += (-1.5 - e.vy) * Math.min(1, dt * 3); }
      fisica(e, c, dt); if (e.def.soldado) animaSoldado(e, c, dt); return;
    }
    if (e.def.velChao) { dragao(e, c, dt); return; } if (c.esq > 0) { c.esq -= dt; e.vx = c.ex; e.vz = c.ez; fisica(e, c, dt); return; }
    const neutro = e.time === 'neutro', sold = e.def.soldado, ali = e.time === 'aliado';
    if (c.g) golpeAtual(e, c, dt);
    else {
      c.tp -= dt; if (c.tp <= 0) {
        const dp = .16 + R() * .12 + (c.d2 > 2000 ? .3 : 0); c.tp = dp; separa(e, c); licenca(e, c);
        // a caminho de um lugar, o monstro continua de olhos abertos
        if (c.ordem && e.time === 'monstro' && !e._sai) { const o = maisPerto(e, c); if (o && d2de(e, o) < 130 && linha(e, o)) percebe(e, c, o); }
        if (!c.ordem) {
          if (neutro) pensaFauna(e, c, dp); else if (sold) pensaSoldado(e, c, dp); else if (ali) pensaAliado(e, c, dp); else pensaMonstro(e, c, dp);
        }
        if (!e.feito && (c.C.some === 'dia' || c.C.sol === 'evita' && !e.firme) && solForte() && W.light(e.x, e.y + 1, e.z, LZ)[3] > .55
        ) { c.some = undefined; some(e, c, dt); return; }
        if (c.luzMax && c.m === 'luta' && luzEm(e.x, e.y + .5, e.z) > c.luzMax && !c.corajoso) mudaS(c, 'recua', .5);
      }
      if (c.g) golpeAtual(e, c, 0);
      else if (c.tonto > .15) { freia(e, c, dt); e.est = e.voa ? 'voa' : 'parado'; } else if (c.ordem) {
        const o = c.ordem, d = vaiAte(e, c, o[0], o[1], o[2], e.vel * (o[3] ? 1.2 : .5), dt); if (d < .8 || c.t > 60) c.ordem = null;
      } else if (neutro) ageFauna(e, c, dt);
      else if (sold) ageSoldado(e, c, dt); else if (ali) ageAliado(e, c, dt); else ageMonstro(e, c, dt);
    }
    afasta(e, c); fisica(e, c, dt); if (sold) animaSoldado(e, c, dt);
  }

  // ================= reações a acontecimentos =================
  Bus.on('feriu', (e, g) => {
    const c = e.mente, q = g && g.de; if (!c || e.morto) return; const C = c.C; if (c.oculto) irrompe(e, c);
    c.tonto = Math.max(c.tonto, e.elite || e.w > .7 ? .05 : .2);
    if (e.defesa > c.defB && c.bloq > 0 && temFx()) Fx.solta('bloqueio', e.x - sen(e.yaw) * .5, e.y + e.h * .6, e.z - cos(e.yaw) * .5, {});
    // golpe forte interrompe a preparação
    if (c.g && c.gt < c.g.prep * .9 && g.dano > e.hpMax * (e.elite ? .4 : .2) && (e.def.peso ?? 1) > .25 && !c.noAr
    ) { fimGolpe(e, c); soltaVaga(e, c); c.tonto = .5; }
    if (!q || q === e) return;
    if (e.time === 'neutro') {
      if (e.def.velChao && C.revida) { e.time = 'monstro'; e.bravo = 60; percebe(e, c, q); c.m = 'luta'; c.ta = rnd(4, 8); return; } c.am = q;
      if (C.revida && R() < .55 && !(e.hp < e.hpMax * .35)) { c.raiva = agora + 5; c.q = q; } else if (C.medo > 0) { c.m = 'foge'; c.fim = agora + 3; c.t = 0; }
      if (c.gr) { c.gr.alarme = agora + 3; } return;
    }
    if (hostil(e, q) && c.m !== 'luta') { e.alvo = null; percebe(e, c, q); } if (e.time === 'reino') chama(e, c, q);
    if (C.pisca && R() < .3 && c.d2 < 900 && !c.g) teleporta(e, c, q);
  });
  function teleporta(e, c, q) {
    for (let i = 0; i < 8; i++) {
      const a = Math.atan2(e.x - q.x, e.z - q.z) + rnd(-1.6, 1.6), r = rnd(3, 5.5), x = q.x + sen(a) * r, z = q.z + cos(a) * r,
        y = nivel(piso(x), piso(z), pe(e), c.alt, 3, 0);
      if (y === NAO) continue; if (temFx()) { Fx.solta('estatica', e.x, e.y + 1, e.z, { n: 1.2 }); Fx.solta('estatica', x, y + 1, z, { n: 1.2 }); }
      e.x = piso(x) + .5; e.z = piso(z) + .5; e.y = y + .02; e.vx = e.vz = 0; c.cam = null; return;
    }
  }
  Bus.on('jogador-ferido', g => {
    const q = g && g.de; if (!G || !q || !q.tipo) return;
    for (const e of VIVOS) if (e.def.soldado && !e.alvo && inimigo(e, q) && d2de(e, q) < 700) e.mente.aviso = { q, t: agora + rnd(.1, .4) };
  });
  Bus.on('golpe', quem => { if (!G || quem !== G.player) return; const P = quem; barulho(P.x, P.y, P.z, 9, P);
    for (const e of VIVOS) {
      const c = e.mente; if (!c || e.alvo !== P || c.g || c.d2 > 26 || c.esq > 0 || c.tonto > 0 || !e.was && !e.voa) continue;
      if (abs(angDif(Math.atan2(P.x - e.x, P.z - e.z), P.yaw)) > .8) continue; const n = Math.min(12, e.nivel || 1);
      if (c.C.bloqueia && R() < Math.min(.6, c.C.bloqueia + n * .01)) { c.bloq = .5; e.defesa = c.defB + 26; mudaS(c, 'hesita', .5); continue; }
      if (/^(lobo|goblin|ruido|diabrete|aranha)/.test(e.tipo) && R() < .06 + n * .018) {
        const l = R() < .5 ? 1 : -1, a = paraYaw(e, P.x, P.z) + l * 1.9; if (!e.voa && !podeIr(e, c, a, 1)) continue; c.esq = .2; c.ex = -sen(a) * 9;
        c.ez = -cos(a) * 9; if (temFx()) Fx.solta('poeira', e.x, e.y + .1, e.z, { n: .5 }); mudaS(c, 'cerca', .5);
      }
    } });
  Bus.on('passo', f => { if (G && G.state === 'jogo' && !(G.I && G.I.agacha)) barulho(G.player.x, G.player.y, G.player.z, f > .8 ? 6.5 : 3, G.player); });
  Bus.on('pousou', v => { if (G && v > 9) barulho(G.player.x, G.player.y, G.player.z, Math.min(16, v), G.player); });
  Bus.on('quebrou', (x, y, z) => { if (G && hyp(x - G.player.x, z - G.player.z) < 8) barulho(x, y, z, 9, G.player); });
  Bus.on(
    'morreu', (e, de) => {
      const c = e.mente; if (!c) return; soltaVaga(e, c); c.g = null; if (e.alfa > 0 && e.fundo) e.fundo = 0; const g = c.gr;
      if (!g || e.time !== 'monstro') return; const i = g.L.indexOf(e), chefe = i === 0; if (i >= 0) g.L.splice(i, 1);
    // moral: sem o líder, os covardes recuam um instante
    if (chefe && de) for (const o of g.L) {
      const m = o.mente;
      if (m && m.C.medo > 0 && m.C.medo < .6 && !o.elite && !o.morto && R() < .5 && m.m === 'luta' && !m.g) {
        m.m = 'foge'; m.de = de; m.fim = agora + rnd(1.4, 3); soltaVaga(o, m); grito(o, '!', [.6, .85, 1], 1);
      }
    }
  });

  // ================= sistema =================
  const deslocados = []; const volta = () => { for (const e of deslocados) { e.y = e._yv; } deslocados.length = 0; };
  function liga(def) {
    if (!def || def.ia || !def.comp || def.comp.tipo === 'chefe' || def.comp.veiculo) return false; def.ia = tica; def.iaVeu = 1; return true;
  }
  Reg.sistema.push({ nome: 'ia', ordem: 45,
    inicia(g) { G = g; W = g.world; fichas(); for (const k in Reg.bicho) if (!Reg.bicho[k].invocado && !Reg.bicho[k].companheiro) liga(Reg.bicho[k]); },
    pronto() { fichas(); for (const k in Reg.bicho) liga(Reg.bicho[k]); },
    novo() { VIVOS.length = FILA.length = TIROS.length = AG.length = 0; busca = null; ultCaca = -60; }, saiDim() { this.novo(); },
    atualiza(g, dt) {
      volta(); const t0 = performance.now(); G = g; W = g.world; agora = g.t; noite = g.sky && g.sky.night || 0; const P = g.player, it = P.item;
      luzP = it && it.id < 256 && LUM[it.id] > 0 ? 1 : 0; VIVOS.length = 0;
      for (const e of g.ents.list) if (e.mente && !e.morto && !e.fora && e.mente.d2 < 12500) VIVOS.push(e); procuraCaminho(130);
      if (TIROS.length) andaTiros(dt);
      for (let i = AG.length - 1; i >= 0; i--) {
        const a = AG[i]; a.t -= dt; if (a.t <= 0) { AG.splice(i, 1); try { a.f(); } catch (x) { console.error('ia agenda', x); } }
      }
      if (medindo) { custo += performance.now() - t0; media += (custo - media) * .16; custo = 0; } medindo = ++nq % 8 === 0;
    },
    // desloca só no desenho: degraus viram subida suave, quem se enterra afunda
    desenha(g) {
      volta();
      for (const e of VIVOS) {
        let k = 0; if (e.lift && !e.voa) k = clamp(e.lift, -1.1, 1.1); if (e.fundo) k += e.fundo * e.h * .57;
        if (k) { e._yv = e.y; e.y -= k; deslocados.push(e); }
        if (e.mente.facho && g.pl.length < 20) {
          const s = 1 + sen(agora * 13 + e.ph) * .07;
          g.pl.push({ x: e.x - sen(e.yaw) * .5, y: e.y + 1.7, z: e.z - cos(e.yaw) * .5, r: 9, c: [1.5 * s, .85 * s, .35 * s] });
        }
      }
    },
    hud() { volta(); } });
  // Escala uma criatura para o nível n (1 = ficha como está)
  function nivela(e, n, elite) {
    const d = e.def; n = Math.max(1, Math.round(n)); const k = n - 1; e.nivel = n; e.hp = e.hpMax; if (temRPG() && RPG.nivelaBicho) RPG.nivelaBicho(e, n);
    else { e.hpMax = Math.round((d.hp || 10) * (1 + k * .15)); e.dano = (d.dano || 0) * (1 + k * .085); }
    if (elite) { e.elite = 1; e.hpMax = Math.round(e.hpMax * 2.6); e.dano *= 1.3; } e.hp = e.hpMax; e.defesa = (d.def || 0) + k * .3 + (elite ? 2 : 0);
    if (e.mente) e.mente.defB = e.defesa; return e;
  }

  return {
    liga, projetil, golpeArea, encena, impactoChao, avisoChao: (x, y, z, r, seg, elem) => { if (temFx()) Fx.circulo(x, y + .06, z, { tipo: 'aviso', raio: r, dur: seg, cor: AVISO[elem] || [1, .34, .24] }); }, depois, nivela, barulho, golpeia(e, nome, q) {
      const c = e.mente || mente(e), g = (e.def.golpes || []).find(o => o.nome === nome); if (g && q) comeca(e, c, g, q); return !!g;
    },
    // Vai farejar um ponto por `seg` segundos, de olhos abertos; se não achar nada, passa a morar por ali
    fareja(e, x, y, z, seg = 25) {
      const c = e.mente || mente(e); if (e.alvo || c.g || c.oculto) return false; c.m = 'busca'; c.t = 0; c.prazo = seg; c.escuta = 0; c.cam = null;
      c.visto = [x, y, z];
      c.casa = [x, y, z]; return true;
    },
    para(e) {
      const c = e.mente; if (!c) return; if (c.g) fimGolpe(e, c); soltaVaga(e, c); e.alvo = null; c.m = 'calmo'; c.dest = c.cam = null;
    }, vai(e, x, y, z, corre) { const c = e.mente || mente(e); c.ordem = [x, y, z, corre]; c.t = 0; c.cam = null; },
    alerta(e, q) { const c = e.mente || mente(e); if (c.oculto) irrompe(e, c); percebe(e, c, q); }, caminho(e, x, y, z, fn) {
      const c = e.mente || { alt: 2, desce: 3, nada: 1 }; pede(c === e.mente ? { ...c } : c, piso(e.x), pe(e), piso(e.z), piso(x), piso(y), piso(z), fn);
    }, mente, chao: (x, z, y, alt = 2) => { const q = nivel(piso(x), piso(z), piso(y), alt, 4, 0); return q === NAO ? null : q; },
    get ms() { return media; }, get vivos() { return VIVOS; }, get noite() { return noite; }, get fila() { return FILA.length; } };
})();
