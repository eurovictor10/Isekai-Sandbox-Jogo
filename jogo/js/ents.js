// Isekai Sandbox — entidades: tudo que se mexe. Este arquivo cuida de criar, mover, ferir, achar e desenhar; o comportamento vem de Reg.bicho.
'use strict';
/* Reg.bicho.chave = {
     nome, modelo: 'chave em Reg.modelo' | e => chave, w, h, escala, hp, dano, vel, def, xp, time: 'monstro'|'reino'|'aliado'|'neutro'|'chefe',
     voa, peso (0 = não é empurrado), som, elem, fraco: {fogo:1.5}, saque: [[item, chance, min, max], ...], moedas: [min,max],
     ia(e, dt, G), anima(e, pose, t, G), nasce: { dims, biomas, noite, dia, peso, grupo:[a,b], agua, ceu, caverna, max }, inicia(e, G), morre(e, G, de), interage(e, G) → true, rotulo } */
const rnd = (a, b) => a + Math.random() * (b - a), rndi = (a, b) => Math.floor(rnd(a, b + 1)), sorteia = l => l[Math.random() * l.length | 0], angDif = (a, b) => { let d = (a - b) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return d; };
const HOSTIL = { monstro: ['jogador', 'aliado', 'reino'], chefe: ['jogador', 'aliado', 'reino'], jogador: ['monstro', 'chefe', 'neutro'], aliado: ['monstro', 'chefe'], reino: ['monstro', 'chefe'], neutro: [] };
const hostil = (a, b) => a !== b && !b.morto && (HOSTIL[a.time] || []).includes(b.time);

class Ents {
  constructor(G) { this.G = G; this.list = []; this.t = 0; this.lt = [0, 0, 0, 0]; this.prox = 1; }
  limpa(tudo) { this.list = tudo ? [] : this.list.filter(e => e.segue); }
  // Cria uma entidade. opts sobrescreve qualquer campo da definição
  cria(tipo, x, y, z, opts = {}) {
    const d = Reg.bicho[tipo]; if (!d) { console.error('bicho não existe: ' + tipo); return null; }
    const e = { id: this.prox++, tipo, def: d, x, y, z, vx: 0, vy: 0, vz: 0, w: d.w ?? .4, h: d.h ?? 1, step: d.step ?? 1.05, yaw: Math.random() * 6.28, pitch: 0, escala: d.escala ?? 1, nivel: 1, hpMax: d.hp ?? 10, dano: d.dano ?? 0, defesa: d.def ?? 0, vel: d.vel ?? 2.5, time: d.time || 'monstro', voa: !!d.voa, idade: 0, ph: Math.random() * 9, est: 'parado', tm: 0, cd: 0, flash: 0, alvo: null, efeitos: [], andou: 0, alfa: 1, ...opts };
    e.hp = opts.hp ?? e.hpMax; if (d.inicia) d.inicia(e, this.G); this.list.push(e); Bus.emit('criou', e); return e;
  }
  perto(x, y, z, r, filtro) { const L = [], R = r * r; for (const e of this.list) if (!e.morto && (e.x - x) ** 2 + (e.y + e.h / 2 - y) ** 2 + (e.z - z) ** 2 < (r + e.w) ** 2 && (!filtro || filtro(e))) L.push(e); return L; }
  // Alvo hostil mais próximo que e enxerga (inclui o jogador)
  procura(e, r) { let b = null, bd = r * r; const P = this.G.player, ve = q => { if (!hostil(e, q)) return; const d = (q.x - e.x) ** 2 + (q.y - e.y) ** 2 + (q.z - e.z) ** 2; if (d < bd) { bd = d; b = q; } }; ve(P); for (const q of this.list) ve(q); return b; }
  raio(x, y, z, d, max, filtro) { let best = null, bt = max; for (const e of this.list) { if (e.morto || e.def.intocavel || (filtro && !filtro(e))) continue; const w = e.w + .12, lo = [e.x - w, e.y - .05, e.z - w], hi = [e.x + w, e.y + e.h + .1, e.z + w], o = [x, y, z]; let a = 0, b = bt; for (let i = 0; i < 3; i++) { let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); } if (a < b) { bt = a; best = e; } } return best && { e: best, t: bt }; }
  // Fere qualquer coisa viva, inclusive o jogador. g: { dano, elem, de, kx, ky, kz, crit, tipo, sem: 'recuo' }
  fere(e, g) { if (e === this.G.player) return e.fere(g); if (e.morto) return 0; if (e.remoto) return Juntos.fere(e, g); if (e.invul > 0) return 0; const f = e.def.fraco && g.elem && e.def.fraco[g.elem] || 1, n = Math.max(1, Math.round(g.dano * f * 40 / (40 + (e.defesa || 0) * 4))); e.hp -= n; e.flash = 1; const p = e.def.peso ?? 1; e.vx += (g.kx || 0) * p; e.vz += (g.kz || 0) * p; if (g.ky && p) e.vy = Math.max(e.vy, g.ky * p); if (g.de && hostil(e, g.de)) e.alvo = g.de; e.bravo = 6; Bus.emit('feriu', e, { ...g, dano: n, fraco: f > 1 }); if (e.hp <= 0) this.mata(e, g.de); return n; }
  mata(e, de) { if (e.morto || e.remoto && !Juntos.mata(e, de)) return; e.morto = .001; e.hp = 0; if (e.def.morre) e.def.morre(e, this.G, de); Bus.emit('morreu', e, de); }
  solta(id, n, x, y, z) { return this.cria('item', x, y, z, { item: qualId(id), n, vx: rnd(-1.6, 1.6), vy: rnd(2.4, 4), vz: rnd(-1.6, 1.6) }); }
  atualiza(dt) { this.t += dt; const G = this.G; for (const e of this.list) { e.idade += dt; e.flash = Math.max(0, e.flash - dt * 5); if (e.invul) e.invul = Math.max(0, e.invul - dt); e.tm -= dt; e.cd -= dt; if (e.morto) { e.morto += dt; if (e.morto > (e.def.tMorte ?? .7)) e.fora = true; if (!e.voa) { e.vy -= 24 * dt; G.world.move(e, dt); } continue; } if (G.world.em(e.x, e.y, e.z) === -1 && !e.voa) { e.vx = e.vz = 0; continue; } try { e.def.ia && e.def.ia(e, dt, G); } catch (x) { console.error('ia ' + e.tipo, x); e.def.ia = null; } e.andou += Math.hypot(e.vx, e.vz) * dt; } this.list = this.list.filter(e => !e.fora); }
  // ---- blocos de comportamento prontos ----
  vira(e, tx, tz, dt, giro = 8) { e.yaw += clamp(angDif(Math.atan2(-tx, -tz), e.yaw), -giro * dt, giro * dt); }
  anda(e, tx, tz, vel, dt, giro = 8) { this.vira(e, tx, tz, dt, giro); const k = 1 - Math.exp(-dt * 8); e.vx += (-Math.sin(e.yaw) * vel - e.vx) * k; e.vz += (-Math.cos(e.yaw) * vel - e.vz) * k; }
  para(e, dt) { const f = Math.exp(-dt * 8); e.vx *= f; e.vz *= f; }
  fisica(e, dt, pula = true) { const W = this.G.world, pr = W.prof(e.x, e.y, e.z), ag = pr > e.h * (e.swim ? .28 : .42); e.swim = ag; e.vy = ag ? lerp(e.vy, clamp((pr - e.h * .55) * 5, -2.2, 1.4), Math.min(1, dt * 5)) : e.vy - 24 * DIMS[this.G.dim].grav * dt; W.move(e, dt); if (e.wall && e.was && pula) e.vy = 8; }
  desenha(R, cam) {
    const W = this.G.world, F = R.q.r * 16, t = this.t, dir = this.G.camDir, meio = Math.atan(Math.tan((this.G.vfov || 1.3) / 2) * Math.hypot(1, innerWidth / Math.max(1, innerHeight)));
    const S = R.q.simples, n = this.nq = (this.nq || 0) + 1; for (const e of this.list) { const d2 = (e.x - cam[0]) ** 2 + (e.z - cam[2]) ** 2, lim = e.def.longe || F; if (d2 > lim * lim || e.oculto) continue;
      if (d2 > 200 && !e.def.longe && e.time !== 'chefe') { const dx = e.x - cam[0], dy = e.y + e.h / 2 - cam[1], dz = e.z - cam[2], d = Math.hypot(dx, dy, dz), r = Math.max(e.w * 3, e.h * 1.4) * (+e.escala || 1) + 2; if (Math.acos(clamp((dx * dir[0] + dy * dir[1] + dz * dir[2]) / d, -1, 1)) - Math.asin(Math.min(1, r / d)) > meio) continue; }   // fora da tela: nem anima
      if (S && d2 > 81 && e.time !== 'chefe' && !e.conversando) R.repete(e, cam, d2, n, () => this.desenha1(e, R, cam)); else this.desenha1(e, R, cam); }
  }
  desenha1(e, R, cam) { const W = this.G.world, t = this.t; do {
      if (e.def.desenha) { e.def.desenha(e, R, cam, this.G); continue; } const mk = typeof e.def.modelo === 'function' ? e.def.modelo(e) : e.def.modelo; if (!mk) continue; let m; try { m = R.malha(mk); } catch (x) { if (!this.av) this.av = new Set(); if (!this.av.has(mk)) { this.av.add(mk); console.error('modelo ' + mk, x); } continue; }
      if (!e.pose || e.pose.m !== m) e.pose = new Pose(m); const p = e.pose; p.zera(); if (e.def.anima) try { e.def.anima(e, p, t, this.G); } catch (x) { console.error('anima ' + e.tipo, x); e.def.anima = null; } const q = e.morto ? Math.min(1, e.morto / (e.def.tMorte ?? .7)) : 0; p.monta(e.x - cam[0], e.y - cam[1] - (e.lift || 0) * 0, e.z - cam[2], e.yaw, e.escala, e.pitch || 0, e.roll || 0);
      const L = W.light(e.x, e.y + Math.min(e.h * .6, 1.5), e.z).slice(); if (e.def.longe && !W.chunk(Math.floor(e.x), Math.floor(e.z))) { L[0] = L[1] = L[2] = 0; L[3] = 1; } R.desenha(m, p.mats, { luz: L, pal: e.pal, flash: e.flash > 0 ? [1, 1, 1, e.flash * .7] : e.brilho || null, alfa: (1 - q) * e.alfa, rosto: e.rosto, iris: e.iris, traco: e.def.traco ?? 1 }); if (e.def.extra) e.def.extra(e, R, cam, this.G, p, L); } while (false);
  }
}
// Item solto no chão: flutua, gira e vai até o jogador
Reg.bicho.item = { nome: 'Item', w: .14, h: .3, time: 'neutro', intocavel: 1, step: 0,
  ia(e, dt, G) { const P = G.player, dx = P.x - e.x, dy = P.y + .9 - e.y, dz = P.z - e.z, d = Math.hypot(dx, dy, dz); e.vy -= 18 * dt; const f = Math.exp(-dt * (e.was ? 8 : 1)); e.vx *= f; e.vz *= f; if (e.idade > .6 && d < 3 && !P.morto && G.state !== 'titulo') { const k = 10 / Math.max(d, .4); e.x += dx * k * dt; e.y += dy * k * dt; e.z += dz * k * dt; if (d < .8) { const s = P.bag.add(e.item, e.n, e.d); if (s < e.n) Bus.emit('pegou', e.item, e.n - s); e.n = s; if (!s) e.fora = true; } } else G.world.move(e, dt); if (e.idade > 300) e.fora = true; },
  desenha(e, R, cam, G) { const L = G.world.light(e.x, e.y + .3, e.z).slice(); G.itemMini(R, X34.ry(X34.at(e.x - cam[0], e.y - cam[1] + .24 + Math.sin(e.idade * 2.4 + e.ph) * .06, e.z - cam[2]), e.idade * 1.5 + e.ph), e.item, L, .28); } };
