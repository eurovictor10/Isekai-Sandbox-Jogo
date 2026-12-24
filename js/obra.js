// Isekai Sandbox — construções: uma obra é desenhada uma vez, em coordenadas livres, e cada chunk copia a sua parte.
'use strict';
// Reg.obra.chave = { r: raio máximo em blocos, faz(o, ctx) { ... }, nasce?: { dims:['auren'], biomas:[...]|null, grade: 320, chance: .5, plano: 14, aereo?: [yMin,yMax] } }
// ctx = { gen, x, y, z, seed, rng, dim, lugar }   (x,z = centro; y = altura do chão; a obra usa coordenadas LOCAIS com origem no centro do chão)
class Obra {
  constructor(id, key, x, y, z, r, gen) { this.id = id; this.key = key; this.x = x; this.y = y; this.z = z; this.r = r; this.gen = gen; this.sec = new Map(); this.marcas = []; this.n = 0; this.pilha = [[0, 0, 0, 0]]; this.t = this.pilha[0]; this.lk = -1; this.ls = null; this.sn = new Map(); }
  // ---- transformação local → mundo. em(x,y,z,rot,fn): dentro de fn a origem é (x,y,z) girada rot × 90° ----
  em(x, y, z, rot, fn) { const [a, b, c] = this.gira(x, z, y), t = [a, b, c, (this.t[3] + rot) & 3]; const old = this.t; this.t = t; try { fn(); } finally { this.t = old; } }
  gira(x, z, y) { const [ox, oy, oz, r] = this.t; return r === 0 ? [ox + x, oy + y, oz + z] : r === 1 ? [ox - z, oy + y, oz + x] : r === 2 ? [ox - x, oy + y, oz - z] : [ox + z, oy + y, oz - x]; }
  // ---- escrita. id 0 = cava (ar). Números quebrados são arredondados ----
  poe(x, y, z, id) {
    if (id === null || id === undefined) return; x = Math.round(x); z = Math.round(z); const t = this.t, r = t[3], X = t[0] + this.x + (r === 0 ? x : r === 1 ? -z : r === 2 ? -x : z), Y = t[1] + Math.round(y) + this.y, Z = t[2] + this.z + (r === 0 ? z : r === 1 ? x : r === 2 ? -z : -x); if (Y < 1 || Y > 250) return;
    if (typeof id === 'string') { const n = ID[id]; if (n === undefined) throw new Error(`obra ${this.key}: bloco "${id}" não existe`); id = n; }
    const k = ((X >> 4) + 32768) * 1048576 + ((Z >> 4) + 32768) * 16 + (Y >> 4); if (k !== this.lk) { let s = this.sn.get(k); if (!s) { s = new Uint16Array(4096); this.sn.set(k, s); this.sec.set((X >> 4) + ',' + (Z >> 4) + ',' + (Y >> 4), s); } this.lk = k; this.ls = s; }   // sn: chave numérica; sec: a mesma seção por texto, para o carimbo
    this.ls[(Y & 15) << 8 | (Z & 15) << 4 | X & 15] = GIRA[this.t[3]][id] + 1; this.n++;
  }
  pega(x, y, z) { const p = this.gira(Math.round(x), Math.round(z), Math.round(y)), X = p[0] + this.x, Y = p[1] + this.y, Z = p[2] + this.z, s = this.sec.get((X >> 4) + ',' + (Z >> 4) + ',' + (Y >> 4)), v = s ? s[(Y & 15) << 8 | (Z & 15) << 4 | X & 15] : 0; return v ? v - 1 : -1; }   // -1 = nada escrito aqui
  se(x, y, z, id) { if (this.pega(x, y, z) <= 0) this.poe(x, y, z, id); }          // só se vazio
  // ---- formas ----
  caixa(x0, y0, z0, x1, y1, z1, id) { if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0]; const f = typeof id === 'function'; for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const b = f ? id(x, y, z) : id; if (b !== null && b !== undefined) this.poe(x, y, z, b); } }
  limpa(x0, y0, z0, x1, y1, z1) { this.caixa(x0, y0, z0, x1, y1, z1, 0); }
  oca(x0, y0, z0, x1, y1, z1, parede, piso, teto) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const b = x === x0 || x === x1 || z === z0 || z === z1 ? parede : y === y0 && piso !== undefined ? piso : y === y1 && teto !== undefined ? teto : 0; this.poe(x, y, z, typeof b === 'function' ? b(x, y, z) : b); } }
  disco(cx, y, cz, r, id, r0 = 0) { const R = Math.ceil(r); for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z); if (d <= r && d >= r0) this.poe(cx + x, y, cz + z, typeof id === 'function' ? id(x, y, z, d) : id); } }
  cilindro(cx, cz, y0, y1, r, id, oco = false) { for (let y = y0; y <= y1; y++) this.disco(cx, y, cz, r, id, oco ? r - 1.05 : 0); }
  cone(cx, cz, y0, h, r, id, oco = false) { for (let i = 0; i <= h; i++) { const q = r * (1 - i / h); this.disco(cx, y0 + i, cz, q, id, oco ? Math.max(0, q - 1.4) : 0); } }
  esfera(cx, cy, cz, r, id, oco = false, ry = r) { const R = Math.ceil(r), H = Math.ceil(ry); for (let y = -H; y <= H; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.sqrt(x * x / (r * r) + y * y / (ry * ry) + z * z / (r * r)); if (d <= 1 && (!oco || d > 1 - 1.3 / r)) this.poe(cx + x, cy + y, cz + z, typeof id === 'function' ? id(x, y, z, d) : id); } }
  linha(x0, y0, z0, x1, y1, z1, id, g = 0) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)))); for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k, z = z0 + (z1 - z0) * k; if (g > 0) this.esfera(Math.round(x), Math.round(y), Math.round(z), g, id); else this.poe(x, y, z, id); } }
  // telhado de duas águas. eixo = direção da cumeeira ('x' ou 'z'); telha = 'azul','vermelha','preta','verde','cobre','neve','palha'; empena = bloco do triângulo
  telhado(x0, z0, x1, z1, y, telha, eixo = 'x', beiral = 1, empena = null) {
    const a0 = (eixo === 'x' ? z0 : x0) - beiral, a1 = (eixo === 'x' ? z1 : x1) + beiral, b0 = (eixo === 'x' ? x0 : z0), b1 = (eixo === 'x' ? x1 : z1), p = (a, yy, b, id) => eixo === 'x' ? this.poe(b, yy, a, id) : this.poe(a, yy, b, id), S = ID['telha_' + telha + '_0'], F = ID['telha_' + telha];
    for (let i = 0; a0 + i <= a1 - i; i++) for (let b = b0 - beiral; b <= b1 + beiral; b++) { const l = a0 + i, r = a1 - i; if (l === r) p(l, y + i, b, F); else { p(l, y + i, b, S + (eixo === 'x' ? 2 : 0)); p(r, y + i, b, S + (eixo === 'x' ? 3 : 1)); } if (r - l === 1) p(l, y + i + 1, b, 0); if ((b === b0 || b === b1) && empena) for (let a = l + 1; a < r; a++) p(a, y + i, b, empena); }
  }
  // telhado de quatro águas (pirâmide). plano = quantas fiadas antes de fechar em topo reto (0 = até o fim)
  telhado4(x0, z0, x1, z1, y, telha, beiral = 1, plano = 0) {
    x0 -= beiral; z0 -= beiral; x1 += beiral; z1 += beiral; const S = ID['telha_' + telha + '_0'], F = ID['telha_' + telha]; let i = 0;
    for (; x0 + i <= x1 - i && z0 + i <= z1 - i; i++) { const a = x0 + i, b = x1 - i, c = z0 + i, d = z1 - i, Y = y + i; if (plano && i === plano) { this.caixa(a, Y, c, b, Y, d, F); return Y; }
      if (a === b || c === d) { this.caixa(a, Y, c, b, Y, d, F); return Y; }
      for (let x = a; x <= b; x++) { this.poe(x, Y, c, x === a || x === b ? F : S + 2); this.poe(x, Y, d, x === a || x === b ? F : S + 3); } for (let z = c + 1; z < d; z++) { this.poe(a, Y, z, S); this.poe(b, Y, z, S + 1); } }
    return y + i;
  }
  // ---- terreno ----
  chao(x, z) { const p = this.gira(Math.round(x), Math.round(z), 0); return this.gen.altura(p[0] + this.x, p[2] + this.z) - this.y - this.t[1]; }       // altura local do terreno nessa coluna
  fundacao(x0, z0, x1, z1, y, id, max = 24) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const c = Math.max(this.chao(x, z), y - max); for (let q = y; q > c; q--) this.poe(x, q, z, id); } }
  // ---- marcas: o que os sistemas do jogo usam depois (npcs, baús, soldados, portais, chefes...) ----
  marca(t, x, y, z, props = {}) { const p = this.gira(x, z, y); this.marcas.push({ t, x: p[0] + this.x + .5, y: p[1] + this.y, z: p[2] + this.z + .5, rot: this.t[3], ...props, id: `${this.id}#${this.marcas.length}` }); }
  // ---- cópia para um chunk ----
  carimba(B, cx, cz) { for (let s = 0; s < 16; s++) { const a = this.sec.get(cx + ',' + cz + ',' + s); if (!a) continue; const b = s << 12; for (let i = 0; i < 4096; i++) if (a[i]) B[b | i] = a[i] - 1; } }
}
// Casa mínima, só para existir algo enquanto as obras de verdade não chegam
Reg.obra.casa_teste = { r: 8, faz(o) { o.fundacao(-4, -3, 4, 3, 0, 'cantaria'); o.oca(-4, 0, -3, 4, 4, 3, 'enxaimel', 'tabua'); o.limpa(0, 1, -3, 0, 2, -3); o.telhado(-4, -3, 4, 3, 4, 'azul', 'x', 1, 'enxaimel'); o.poe(2, 1, 2, 'lampiao'); o.marca('npc', 0, 1, 0, { papel: 'aldeao' }); } };
