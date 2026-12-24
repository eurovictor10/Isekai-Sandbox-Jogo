// Isekai Sandbox — o mundo do lado da página: chunks recebidos, edições, luz, física de caixas e raios.
'use strict';
const LADOS_A = [[1, 0], [-1, 0], [0, 1], [0, -1]], VIZ_A = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
class World {
  constructor(R) { this.R = R; this.ch = new Map(); this.edits = new Map(); this.e = 0; this.out = []; this.ag = new Map(); this.tarde = new Map(); this.velhas = new Map(); this.mexidas = new Map(); this.ft = 0; this.onSpawn = null; this.obras = new Map(); this.dim = 0;
    this.recv = m => this.msg(m);
    try { this.w = new Worker('js/trabalhador.js'); this.w.onmessage = e => this.recv(e.data); this.w.onerror = e => { console.error('worker', e.message || e); e.preventDefault && e.preventDefault(); this.local(); }; } catch (e) { this.local(); } }
  local() { if (this.core) return; this.w = null; this.core = new Core(m => this.recv(m)); for (const m of this.sent || []) this.core.msg(m); }   // sem worker: roda aqui, em fatias
  send(m) { if (m.t === 'init') this.sent = [m]; else if (this.sent && this.sent.length < 400) this.sent.push(m); if (this.w) this.w.postMessage(m); else this.core.msg(m); }
  // edits: [[chave do chunk, [[índice, bloco], ...]], ...]
  start(seed, dim, edits) { for (const c of this.ch.values()) this.R.free(c); this.ch.clear(); this.obras.clear(); this.e++; this.seed = seed; this.dim = dim; this.gen = new Gen(seed, dim); this.gcol = this.gen.newCol(); this.edits = new Map((edits || []).map(([k, l]) => [k, new Map(l)])); this.ag.clear(); this.tarde.clear(); this.velhas.clear(); this.mexidas.clear(); this.vk = ''; this.send({ t: 'init', seed, dim, edits: [...this.edits].map(([k, m]) => [k, [...m]]), e: this.e }); }
  salvaEdits() { return [...this.edits].map(([k, m]) => [k, [...m]]); }
  view(x, z, r) { const cx = Math.floor(x / 16), cz = Math.floor(z / 16), k = cx + ',' + cz + ',' + r; if (k === this.vk) return; this.vk = k; this.send({ t: 'view', cx, cz, r }); }
  msg(m) {
    if (m.e !== this.e) return; if (m.t === 'spawn') { if (this.onSpawn) this.onSpawn(m.p); return; }
    if (m.t === 'obra') { this.obras.set(m.o.id, m.o); Bus.emit('obra', m.o); return; }                                  // construção pronta: traz as marcas (npcs, baús, portais...)
    if (m.t === 'drop') { for (const [x, z] of m.l) { const k = x * 65536 + z, c = this.ch.get(k); if (c) { this.R.free(c); this.ch.delete(k); Bus.emit('chunk-fora', x, z); } } return; }
    const k = m.cx * 65536 + m.cz; let c = this.ch.get(k); const novo = !c; if (!c) this.ch.set(k, c = { cx: m.cx, cz: m.cz, born: performance.now() }); if (m.b) { c.b = m.b; c.tint = m.tint; const ed = this.edits.get(m.cx + ',' + m.cz); if (ed) for (const [i, b] of ed) c.b[i] = b; if (m.velha) for (const i of m.velha) if (ed && ed.get(i) === 8) { const x = m.cx * 16 + (i & 15), y = i >> 8, z = m.cz * 16 + (i >> 4 & 15); this.velhas.set(this.kA(x, y, z), [x, y, z]); } } c.l = m.l; this.R.upload(m, c); c.map = null; c.v = (c.v || 0) + 1; if (novo) { this.acorda(m.cx, m.cz); Bus.emit('chunk', c); }
  }
  marcasPerto(x, z, r, t) { const L = []; for (const o of this.obras.values()) for (const m of o.marcas) if ((!t || m.t === t) && Math.abs(m.x - x) < r && Math.abs(m.z - z) < r) L.push(m); return L; }
  chunk(x, z) { return this.ch.get((x >> 4) * 65536 + (z >> 4)); }
  get(x, y, z) { if (y < 0) return this.dim === 2 ? 0 : 25; if (y >= CH) return 0; const c = this.chunk(x, z); return c ? c.b[y << 8 | (z & 15) << 4 | x & 15] : -1; }        // -1 = ainda não carregou. Coordenadas inteiras
  em(x, y, z) { return this.get(Math.floor(x), Math.floor(y), Math.floor(z)); }
  light(x, y, z, o = [0, 0, 0, 0]) { x = Math.floor(x); y = clamp(Math.floor(y), 0, CH - 1); z = Math.floor(z); const c = this.chunk(x, z), L = c ? c.l[y << 8 | (z & 15) << 4 | x & 15] : 15 << 12; o[0] = (L >> 8 & 15) / 15; o[1] = (L >> 4 & 15) / 15; o[2] = (L & 15) / 15; o[3] = (L >> 12) / 15; return o; }
  grava(x, y, z, v) { if (y < 1 || y >= CH - 1) return false; const c = this.chunk(x, z), i = y << 8 | (z & 15) << 4 | x & 15; if (c) c.b[i] = v; const k = (x >> 4) + ',' + (z >> 4); let ed = this.edits.get(k); if (!ed) this.edits.set(k, ed = new Map()); ed.set(i, v); if (this.velhas.size) this.velhas.delete(this.kA(x, y, z)); this.out.push([x, y, z, v]); this.changed = true; if (this.aoPor) this.aoPor(x, y, z, v); return true; }
  set(x, y, z, id) { if (this.grava(x, y, z, id === 8 ? NASCENTE : id)) this.toca(x, y, z); }
  // Bloco que veio de outro jogador: entra igual e não é avisado de volta. Quem mexeu é que faz a água correr; aqui só se confere depois
  poe(x, y, z, id) { const a = this.aoPor; this.aoPor = null; const ok = this.grava(x, y, z, id === 8 ? NASCENTE : id); this.aoPor = a; if (ok && (this.get(x, y, z) === 8 || VIZ_A.some(([p, q, r]) => this.get(x + p, y + q, z + r) === 8))) this.tarde.set(this.kA(x, y, z), [x, y, z, performance.now() + 2500 + Math.random() * 1500]); }
  bruto(x, y, z) { const b = this.get(x, y, z); return b === 8 ? 8 | Math.max(0, this.agua(x, y, z)) % 10 << 8 : b; }         // o bloco com a origem da água junto, para devolver igual depois

  /* ---------- água ----------
     Cada bloco de água que correu sabe a quantos passos está da nascente (ver NASCENTE em blocos.js) e só continua ali enquanto um vizinho o alimenta.
     Mexeu num bloco → toca() põe os vizinhos na agenda → a cada passo a agenda recalcula o nível de cada um e chama os próximos. */
  kA(x, y, z) { return ((x + 2097152) * 4194304 + z + 2097152) * 256 + y; }
  agua(x, y, z) { if (this.get(x, y, z) !== 8) return -1; if (this.velhas.size && this.velhas.has(this.kA(x, y, z))) return 10; const m = this.edits.get((x >> 4) + ',' + (z >> 4)), v = m && m.get(y << 8 | (z & 15) << 4 | x & 15); return v > 255 ? v >> 8 : 0; }     // -1 = não é água; 10 = de antes desta regra, ainda sem conferir
  abre(b) { return b === 0 || b > 0 && KIND[b] === K.CROSS && !BLOCKS[b].agua; }
  apoia(x, y, z) { const b = this.get(x, y, z); return b !== 8 && !this.abre(b); }
  // Como a água em (x,y,z) deveria estar agora: 0 = seco, 1..8 = nível; null = depende de um pedaço do mundo que ainda não carregou
  nivel(x, y, z) {
    const c = this.agua(x, y + 1, z); if (c === 10) return null; if (c >= 0) return 7; let m = 9, f = 0, n = false;
    for (const [p, r] of LADOS_A) { const b = this.get(x + p, y, z + r); if (b < 0) { n = true; continue; } if (b !== 8) continue; const a = this.agua(x + p, y, z + r); if (a === 10) n = true; else if (a === 0 || a === 15) { f++; m = 0; } else if (a < 9 && this.apoia(x + p, y - 1, z + r)) m = Math.min(m, a > 6 ? 0 : a); }
    return f > 1 ? 8 : n && m ? null : m < 6 ? m + 1 : 0;
  }
  pede(x, y, z, seco) { const b = this.get(x, y, z); if (b === 8 ? this.agua(x, y, z) % 15 : seco && this.abre(b)) this.ag.set(this.kA(x, y, z), [x, y, z]); }     // seco: chama também quem está sem água
  toca(x, y, z) {
    const a = this.agua(x, y, z), corre = a > 0; this.pede(x, y, z, true); this.pede(x, y - 1, z, corre); for (const [p, r] of LADOS_A) this.pede(x + p, y, z + r, corre);
    const c = this.agua(x, y + 1, z); if (c > 0) for (const [p, r] of LADOS_A) this.pede(x + p, y + 1, z + r, true);
  }
  // Pedaço do mundo que acabou de chegar: confere a água que estava correndo nele e na beira dos vizinhos (saiu no meio, ou veio de outro jogador)
  acorda(cx, cz) {
    this.velhaNova = this.velhas.size > 0;
    for (const [p, r] of [[0, 0], ...LADOS_A]) { const ed = this.edits.get((cx + p) + ',' + (cz + r)); if (!ed || !this.ch.has((cx + p) * 65536 + cz + r)) continue;
      for (const [i, v] of ed) if (v > 255 && v >> 8 < 10) { const x = (cx + p) * 16 + (i & 15), z = (cz + r) * 16 + (i >> 4 & 15); this.ag.set(this.kA(x, i >> 8, z), [x, i >> 8, z]); } }
  }
  correAgua() {
    if (this.velhaNova) { this.velhaNova = false; this.assenta(); }
    if (this.tarde.size) { const t = performance.now(); for (const [k, q] of this.tarde) { if (q[3] > t) continue; this.tarde.delete(k); this.toca(q[0], q[1], q[2]); } }
    if (!this.ag.size) { if (this.mexidas.size) this.nivela(); return; }
    const L = []; for (const [k, q] of this.ag) { this.ag.delete(k); L.push(q); if (L.length > 95) break; }
    // primeiro calcula todos, depois muda: a água anda por igual para todos os lados
    const N = L.map(([x, y, z]) => { const b = this.get(x, y, z), a = b === 8 ? this.agua(x, y, z) : this.abre(b) ? -1 : 0; if (a === 0 || a === 15 || a === 10) return -1; const n = this.nivel(x, y, z); return n === null || a < 0 && (!n || b && n !== 7) ? -1 : n; });
    for (let i = 0; i < L.length; i++) { const n = N[i]; if (n < 0) continue; const [x, y, z] = L[i], a = this.agua(x, y, z);
      if (a !== n) { this.grava(x, y, z, n ? 8 | n << 8 : 0); this.toca(x, y, z); }
      else { this.seca(x, y - 1, z); if (this.apoia(x, y - 1, z)) for (const [p, r] of LADOS_A) this.seca(x + p, y, z + r); }
      if (n && n !== 7 && this.mexidas.size < 4000) this.mexidas.set(this.kA(x, y, z), L[i]); }
  }
  seca(x, y, z) { if (this.get(x, y, z) === 0 && this.nivel(x, y, z)) this.ag.set(this.kA(x, y, z), [x, y, z]); }                 // vizinho seco que já devia estar molhado
  // Quando tudo para: a água que entrou num buraco fechado, no mesmo nível da nascente, vira água parada. É o que deixa cavar canal, fosso e laguinho
  nivela() {
    const V = new Set(); for (const [k0, q0] of this.mexidas) { if (V.has(k0)) continue; const G_ = [q0]; let ok = true, liga = false; V.add(k0);
      for (let h = 0; h < G_.length; h++) { const [x, y, z] = G_[h], a = this.agua(x, y, z); if (a < 1 || a > 8 || a === 7 || G_.length > 500) { ok = false; if (a < 1 || a > 8) continue; }
        const e = this.agua(x, y - 1, z); if (!(e === 0 || e === 15 || this.apoia(x, y - 1, z))) ok = false;
        for (const [p, r] of LADOS_A) { const b = this.get(x + p, y, z + r); if (b < 0 || this.abre(b)) { ok = false; continue; } if (b !== 8) continue; const c = this.agua(x + p, y, z + r); if (c === 0 || c === 15) { liga = true; continue; } if (c === 7 || c > 8) { ok = false; continue; }
          const k = this.kA(x + p, y, z + r); if (!V.has(k) && G_.length < 502) { V.add(k); G_.push([x + p, y, z + r]); } } }
      if (ok && liga) for (const [x, y, z] of G_) this.grava(x, y, z, NASCENTE); }
    this.mexidas.clear();
  }
  // Mundos salvos antes desta regra: a água que tinha escorrido virou nascente para sempre. A que está num buraco fechado fica; a solta ganha nível, ou seca
  assenta() {
    const feito = new Set(); for (const [k0, q0] of [...this.velhas]) { if (feito.has(k0) || !this.velhas.has(k0)) continue; feito.add(k0); const C = [q0]; let espera = false, solta = false;
      for (let h = 0; h < C.length; h++) { const [x, y, z] = C[h]; if (this.abre(this.get(x, y - 1, z))) solta = true;
        for (const [p, q, r] of VIZ_A) { const b = this.get(x + p, y + q, z + r); if (b < 0) { espera = true; continue; } if (!q && b === 0) solta = true; const k = this.kA(x + p, y + q, z + r); if (b === 8 && !feito.has(k) && this.velhas.has(k)) { feito.add(k); C.push([x + p, y + q, z + r]); } } }
      if (espera) continue; for (const [x, y, z] of C) this.velhas.delete(this.kA(x, y, z));
      if (!solta || C.length > 8000) { for (const [x, y, z] of C) this.grava(x, y, z, NASCENTE); continue; }
      const poeN = (x, y, z, n) => this.edits.get((x >> 4) + ',' + (z >> 4)).set(y << 8 | (z & 15) << 4 | x & 15, 8 | n << 8); C.sort((a, b) => b[1] - a[1]); for (const [x, y, z] of C) poeN(x, y, z, 9);
      for (let v = 0, mudou = true; mudou && v < 300; v++) { mudou = false; for (const [x, y, z] of C) { const n = this.nivel(x, y, z) || 9; if (n !== this.agua(x, y, z)) { poeN(x, y, z, n); mudou = true; } } }
      for (const [x, y, z] of C) { this.grava(x, y, z, 8 | this.agua(x, y, z) << 8); this.toca(x, y, z); } }
  }
  // Igual a em(), mas acima da superfície da água que corre conta como ar: a rasa molha só os pés
  molha(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), b = this.get(X, Y, Z); if (b !== 8) return b; const a = this.agua(X, Y, Z); return a > 0 && a < 10 && a !== 7 && this.get(X, Y + 1, Z) !== 8 && (y - Y) * 16 > ALT_AGUA[a] ? 0 : b; }
  // Quanta água há deste ponto até a superfície, em blocos (0 = seco). É por ela que os bichos boiam, sem entrar e sair da água a cada quadro
  prof(x, y, z) { const b = this.molha(x, y, z); if (!(b > 0) || LIQ[b] !== 1) return 0; const X = Math.floor(x), Z = Math.floor(z); let Y = Math.floor(y), n = 0; while (n++ < 6) { const c = this.get(X, Y + 1, Z); if (!(c > 0) || LIQ[c] !== 1) break; Y++; } const a = this.agua(X, Y, Z); return Math.max(0, Y + (a > 0 && a < 10 ? ALT_AGUA[a] : 14) / 16 - y); }
  tick(dt) {
    this.ft += dt; if (this.ft > .16) { this.ft = 0; this.correAgua(); }
    if (this.core) { const t = performance.now(); while (performance.now() - t < 7 && this.core.tick()); } if (this.out.length) { this.send({ t: 'set', l: this.out }); this.out = []; }
  }
  top(x, z, de = CH - 1) { const c = this.chunk(x, z); if (!c) return -1; for (let y = Math.min(de, CH - 1); y > 0; y--) { const b = c.b[y << 8 | (z & 15) << 4 | x & 15]; if (b && SOLID[b] && !FOFO[b]) return y; } return 0; }     // bloco sólido mais alto (ignora copas); -1 = não carregou
  roof(x, z) { const c = this.chunk(x, z); if (!c) return 0; let y = CH - 1; while (y > 0 && !c.b[y << 8 | (z & 15) << 4 | x & 15]) y--; return y; }
  solid(x, y, z) { const b = this.get(x, y, z); return b < 0 || SOLID[b] === 1; }
  // Colisão de uma caixa (centro x,z; base y; meia-largura w; altura h)
  hit(x, y, z, w, h) { for (let Y = Math.floor(y) - 1; Y <= Math.floor(y + h - 1e-4); Y++) for (let Z = Math.floor(z - w); Z <= Math.floor(z + w); Z++) for (let X = Math.floor(x - w); X <= Math.floor(x + w); X++) { const b = this.get(X, Y, Z); if (b === 0) continue; if (b < 0) { if (Y >= y - .01) return true; continue; } if (!SOLID[b]) continue; const C = CAIXAS[b]; if (!C) { if (y < Y + 1 - 1e-4 && y + h > Y) return true; continue; } for (const q of C) if (x + w > X + q[0] && x - w < X + q[3] && z + w > Z + q[2] && z - w < Z + q[5] && y + h > Y + q[1] && y < Y + q[4] - 1e-4) return true; } return false; }
  move(o, dt) {                                    // o: x,y,z,vx,vy,vz,w,h,step → define ground, wall, fall, lift
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(o.vx), Math.abs(o.vy), Math.abs(o.vz)) * dt / .35)), d = dt / n; o.ground = false; o.wall = false;
    for (let i = 0; i < n; i++) {
      for (const a of ['x', 'z']) { const v = a === 'x' ? 'vx' : 'vz', m = o[v] * d; if (!m) continue; o[a] += m; if (this.hit(o.x, o.y, o.z, o.w, o.h)) { if (o.step && (o.was || o.swim) && !this.hit(o.x, o.y + o.step, o.z, o.w, o.h)) { let s = 0; while (s < o.step && this.hit(o.x, o.y + s, o.z, o.w, o.h)) s += .0625; o.y += s; o.lift = (o.lift || 0) + s; } else { o[a] -= m; o[v] = 0; o.wall = true; } } }
      const m = o.vy * d; o.y += m; if (this.hit(o.x, o.y, o.z, o.w, o.h)) { if (m < 0) { o.y -= m; let s = m; for (let k = 0; k < 6; k++) { s /= 2; if (!this.hit(o.x, o.y + s, o.z, o.w, o.h)) o.y += s; } o.ground = true; o.fall = o.vy; } else o.y -= m; o.vy = 0; }
      else if (!o.ground && o.was && m <= 0 && m > -.2 && o.step && !o.voa) { let s = 0; while (s < .55 && !this.hit(o.x, o.y - s - .0625, o.z, o.w, o.h)) s += .0625; if (s < .55 && s > 0) { o.y -= s; o.lift = (o.lift || 0) - s; o.ground = true; o.fall = 0; o.vy = 0; } }     // gruda no chão ao descer rampas
    } o.was = o.ground;
  }
  ray(ox, oy, oz, dx, dy, dz, max, soSolido = false) {               // percorre a grade até o primeiro bloco selecionável → { x,y,z,b,n:[normal],t } ou null
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = Math.abs(1 / dx), ty = Math.abs(1 / dy), tz = Math.abs(1 / dz); let mx = dx ? (dx > 0 ? x + 1 - ox : ox - x) * tx : Infinity, my = dy ? (dy > 0 ? y + 1 - oy : oy - y) * ty : Infinity, mz = dz ? (dz > 0 ? z + 1 - oz : oz - z) * tz : Infinity, n = [0, 0, 0], t = 0;
    while (t < max) { const b = this.get(x, y, z); if (b > 0 && KIND[b] !== K.WATER && (!soSolido || SOLID[b])) { const C = CAIXAS[b] || (KIND[b] === K.FLAT ? [[0, 0, 0, 1, .06, 1]] : KIND[b] === K.CUBE ? null : [[.12, 0, .12, .88, .88, .88]]); if (!C) return { x, y, z, b, n, t }; const O = [ox, oy, oz], D = [dx, dy, dz]; let best = null; for (const q of C) { let a = 0, e = max, ax = -1; for (let i = 0; i < 3; i++) { const P = [x, y, z][i]; let p = (P + q[i] - O[i]) / D[i], r = (P + q[i + 3] - O[i]) / D[i]; if (p > r) [p, r] = [r, p]; if (p > a) { a = p; ax = i; } e = Math.min(e, r); } if (a <= e && (!best || a < best.t)) { let m = n; if (ax >= 0) { m = [0, 0, 0]; m[ax] = D[ax] > 0 ? -1 : 1; } best = { x, y, z, b, n: m, t: a }; } } if (best) return best; }
      if (mx < my && mx < mz) { x += sx; t = mx; mx += tx; n = [-sx, 0, 0]; } else if (my < mz) { y += sy; t = my; my += ty; n = [0, -sy, 0]; } else { z += sz; t = mz; mz += tz; n = [0, 0, -sz]; } }
    return null;
  }
  livre(ax, ay, az, bx, by, bz) { const d = [bx - ax, by - ay, bz - az], l = Math.hypot(...d); if (l < .01) return true; return !this.ray(ax, ay, az, d[0] / l, d[1] / l, d[2] / l, l, true); }     // há linha de visão?
}
