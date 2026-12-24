// Isekai Sandbox — jogador: mochila, movimento de ação, mineração, construção, câmera e o corpo que acompanha tudo.
'use strict';
/* O QUE OS OUTROS MÓDULOS USAM (P = G.player)
   Estado      P.vigor/vigorMax, P.cansado, P.swim, P.under, P.escada, P.planando, P.agachado, P.corre, P.esq (esquiva em curso), P.invul, P.escudo
   Ações       P.fazEsquiva() · P.gastaVigor(n) → true se deu · P.cura(n) · P.fere(g) · P.coice(yaw, pitch, roll) sacode a câmera · P.empurra(x, z, vy)
   Pulo duplo  liga com P.duplo = true, com a passiva 'pulo_duplo' (RPG.passiva), ou com botas a vapor, de Sylvaren ou astrais
   Planador    item 'planador' na mochila, capa 'asas_veu' ou P.asas = true
   Corpo       P.anim segue o formato de ent.anim. Quem assume o corpo (veículo, cena) escreve P.animDono = true e preenche P.anim sozinho
   Luz na mão  P.luzMao 0..1 quando o bloco segurado brilha (tocha, lampião...)
   1ª pessoa   REPOUSO, alvoFP e desenhaFP: as mãos têm pose própria, por classe de arma, no espaço da câmera
   Eventos     pulou · pulo-duplo · planou(abriu) · pousou(v) · rolou · esquivou(noAr) · mergulhou(entrou) · cansou · quebrou-ferramenta */
class Bag {                                         // 9 espaços na mão + 36 na mochila. s[i] = { id, n, d? }
  constructor(a) { this.s = Array.from({ length: 45 }, (_, i) => a && a[i] ? { ...a[i] } : null); }
  // Guarda o que couber e devolve o que não coube
  add(k, n = 1, d) {
    const id = qualId(k), M = maxStack(id), n0 = n;
    if (M > 1) for (const s of this.s) if (s && s.id === id && s.n < M) { const q = Math.min(n, M - s.n); s.n += q; n -= q; if (!n) break; }
    for (let i = 0; i < this.s.length && n > 0; i++) if (!this.s[i]) {
      const q = Math.min(n, M); this.s[i] = { id, n: q }; n -= q; if (M === 1 && ITEMS[id] && ITEMS[id].dur) this.s[i].d = d ?? ITEMS[id].dur; }
    if (n < n0) Bus.emit('mochila'); return n;
  }
  // 'tronco' e 'erva' aceitam qualquer bloco do grupo
  ids(k) { return k === 'tronco' ? TRONCOS : k === 'erva' ? BLOCKS.filter(b => b && b.erva).map(b => b.id) : [qualId(k)]; }
  count(k) { const L = this.ids(k); let n = 0; for (const s of this.s) if (s && L.includes(s.id)) n += s.n; return n; }
  take(k, n = 1) {
    const L = this.ids(k); if (this.count(k) < n) return false;
    for (let i = this.s.length - 1; i >= 0 && n > 0; i--) { const s = this.s[i]; if (!s || !L.includes(s.id)) continue;
      const q = Math.min(n, s.n); s.n -= q; n -= q; if (!s.n) this.s[i] = null; }
    Bus.emit('mochila'); return true;
  }
}

const Player = (() => {
  // Velocidades em blocos por segundo e o preço de cada coisa em vigor
  const VEL = { anda: 4.7, corre: 7.7, agacha: 1.9, nada: 3.8, nadaRapido: 5.6, voa: 13, voaRapido: 28, escada: 3.5 };
  const CUSTO = { corre: 4.2, esquiva: 20, duplo: 9, planador: 2.6, asas: .9, nado: 4 };
  const ALTO = 1.75, BAIXO = 1.35, OLHO = 1.55, PULO = 9.1, DUPLO_BOTAS = { vapor: 1, lume: 1, astral: 1 };
  const temFx = () => typeof Fx !== 'undefined', combate = () => typeof Combate !== 'undefined' && Combate.comanda ? Combate : null;
  const liquido = b => b > 0 ? LIQ[b] || (BLOCKS[b].agua ? 1 : 0) : 0, planta = b => KIND[b] === K.CROSS || KIND[b] === K.FLAT;

  class Player {
    constructor(G) {
      this.G = G; this.tipo = 'jogador'; this.time = 'jogador';
      Object.assign(this, { x: 0, y: 100, z: 0, vx: 0, vy: 0, vz: 0, w: .3, h: ALTO, step: .56, yaw: 0, pitch: 0, hp: 100, hpMax: 100, mana: 50, manaMax: 50,
        vigor: 100, vigorMax: 100, nivel: 1, xp: 0, moedas: 0, defesa: 0, sel: 0, bag: new Bag(), visual: null, fly: false, lift: 0, dor: 0, eye: OLHO,
        equip: { cabeca: null, corpo: null, botas: null, capa: null, anel: null, amuleto: null }, morto: false, invul: 0, dig: null, cd: 0, spawn: null,
        efeitos: [], andou: 0, est: 'parado', air: 10, sw: 0, ultGolpe: 99 });
      // movimento
      Object.assign(this, { spd: 0, moveL: 0, corre: false, sprint: false, agachado: false, planando: false, swim: false, under: false, escada: false,
        chao: 0, noAr: 0, bufPulo: 0, bufRola: 0, segPulo: false, noChao: 0, saltosAr: 0, esquivaAr: 0, subindo: false, vigorT: 0, cansado: false, esq: null,
        esqCd: 0, esqFim: 9, rola: null, tonto: 0, recuo: 0, avanco: null, freio: 1, ritmo: 1, gelo: 0, wx: 0, wz: 0, I: { x: 0, z: 0 }, vivoEm: -9 });
      // corpo
      Object.assign(this, { corpoYaw: 0, corpoYawDono: true, torcao: 0, corpoRoll: 0, corpoPitch: 0, passada: 0, acao: null, olhaK: 0,
        maos: { D: null, E: null },
        guardada: false, tMorto: 0, tComer: 0, seco: 0, anim: { mov: 'parado', vel: 0, fase: 0 }, cc: { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0 } });
      this.ajustaPose = (p, a, t) => ajusta(this, p, a, t);
    }
    get item() { return this.bag.s[this.sel]; }
    get arma() { const s = this.item, i = s && ITEMS[s.id]; return i && i.tipo === 'arma' ? i : null; }
    dir() { const c = Math.cos(this.pitch); return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }

    // ---------- vigor ----------
    gastaVigor(n, pausa = .75) {
      if (this.G.modo === 'criativo') return true; if (this.vigor <= 0 || this.cansado && n > 5) return false;
      this.vigor -= n; this.vigorT = Math.max(this.vigorT, pausa); if (this.vigor <= 0) { this.vigor = 0; this.cansado = true; Bus.emit('cansou');
        } return true;
    }
    get pulosAr() {
      if (this.duplo || typeof RPG !== 'undefined' && RPG.passiva && RPG.passiva('pulo_duplo')) return 1; const b = this.equip.botas,
        i = b && Reg.item[typeof b === 'object' ? b.key || (thing(b.id) || {}).key : typeof b === 'number' ? thing(b).key : b];
      if (i && DUPLO_BOTAS[i.conj]) return 1; return 0;
    }
    // 0 = não plana; 1 = planador de lona; 2 = asas do Véu
    get tipoAsa() {
      const c = this.equip.capa, k = c && typeof c === 'object' ? c.key || (thing(c.id) || {}).key : typeof c === 'number' ? thing(c).key : c;
      return this.asas || k === 'asas_veu' ? 2 : this.bag.count('planador') ? 1 : 0;
    }
    coice(y = 0, p = 0, r = 0) { const c = this.cc; c.vy += y * 18; c.vp += p * 18; c.vr += r * 18; }
    empurra(x, z, vy) { this.vx += x; this.vz += z; if (vy) { this.vy = Math.max(this.vy, vy); this.was = false; } this.recuo = Math.max(this.recuo, .22); }

    // ---------- movimento ----------
    // I = { x, z, pula, corre, agacha } já somado de teclado e toque
    update(dt, I) {
      const G = this.G, W = G.world, cre = G.modo === 'criativo'; if (this.morto) return;
      this.vivoEm = G.t; this.I = I; dt = Math.min(.1, dt * this.ritmo); if (W.em(this.x, this.y, this.z) === -1) return;
      const li = y => liquido(W.molha(this.x, this.y + y, this.z)), pes = li(.2), peito = li(.9), nadava = this.swim;
      this.swim = peito > 0 && !this.fly; this.under = li(this.eye) === 1; this.tempos(dt, I);
      if (this.swim && !nadava) { this.saltosAr = 0; if (this.vy < -5 && temFx()) Fx.solta('agua', this.x, this.y + 1, this.z, { n: 1.6, esc: 1.3 });
        this.vy *= .35; Bus.emit('mergulhou', true); }
      if (nadava && !this.swim) Bus.emit('mergulhou', false);
      this.escada = !this.fly && !this.esq && (W.em(this.x, this.y + .3, this.z) === ID.escada_mao || W.em(this.x, this.y + 1.1, this.z) === ID.escada_mao);

      // para onde o jogador quer ir, no mundo
      let fx = I.x, fz = I.z; const l0 = Math.hypot(fx, fz); if (l0 > 1) { fx /= l0; fz /= l0; } let l = Math.min(1, l0);
        if (this.tonto > 0) { fx = fz = l = 0; }
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.wx = fx * c + fz * s; this.wz = -fx * s + fz * c; this.moveL = l; this.postura(W, I);
      const quer = (I.corre || this.sprint) && l > .3 && !this.agachado && !this.planando;
      this.corre = quer && (this.fly || cre || !this.cansado && this.vigor > 0) && this.freio > .85;
      if (this.corre && !this.fly && !cre && !this.esq) this.gastaVigor((this.swim ? CUSTO.nado : CUSTO.corre) * dt, .35);

      const era = this.was; this.voa = this.fly; this.horizontal(dt, W); const vy0 = this.vy; this.vertical(dt, I, W);
      if (I.agacha && this.was && !this.fly && !this._sobre) this.beirada(dt, W);
      // velocidade média do passo: o pulo tem a mesma altura em qualquer taxa de quadros
      const v1 = this.vy, livre = !this.fly && !this.swim && !this.escada && !this.planando, passa = cre && this.fly && Criativo.op.atravessa;
      if (livre) this.vy = (vy0 + v1) / 2 || -1e-3;
      if (passa) { this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.was = this.ground = this.wall = false; } else W.move(this, dt);
      if (livre && this.vy !== 0) this.vy = v1; if (!this.ground && !passa && typeof Veiculos !== 'undefined') Veiculos.apoia(this, dt, era); this.lift += (0 - this.lift) * (1 - Math.exp(-dt * 14)); if (this.ground && this.fly) this.fly = false;
      this.eye += ((this.agachado ? 1.22 : OLHO) - this.eye) * Math.min(1, dt * 12);
      if (this.wall && era && this.corre && l > .5) this.salva(W);
      if (this.ground && !era) this.pousa(-(this.fall || 0), W); this.noAr = this.was || this.swim || this.escada ? 0 : this.noAr + dt;
      this.noChao = this.was ? this.noChao + dt : 0;

      const v = this.spd = Math.hypot(this.vx, this.vz); this.andou += v * dt;
      if (this.ground && v > .6 && !this.esq) { this.passo = (this.passo || 0) + v * dt; if (this.passo > (this.corre ? 2.3 : 1.35)) { this.passo = 0;
        Bus.emit('passo', this.corre ? 1 : this.agachado ? .3 : .6); } }
      if (!cre) this.perigos(dt, pes, peito);
      if (this.y < -30) { if (G.dim === DIM.astral || cre) G.respawn(); else this.fere({ dano: 9999, tipo: 'vazio' }); }
    }
    // Relógios e memória de botão
    tempos(dt, I) {
      const cre = this.G.modo === 'criativo', aperta = I.pula && !this.segPulo; this.aperta = aperta; this.segPulo = !!I.pula;
      this.bufPulo = aperta ? .14 : this.bufPulo - dt; this.bufRola = I.agacha && this.noAr > .12 && !this.agAntes ? .35 : this.bufRola - dt;
        this.agAntes = !!I.agacha;
      this.chao = this.was ? .12 : this.chao - dt; if (this.was || this.swim || this.escada) { this.saltosAr = 0; this.esquivaAr = 0; }
      this.sw = Math.max(0, this.sw - dt * 4); this.dor = Math.max(0, this.dor - dt * 2); this.cd -= dt; this.ultGolpe += dt;
        if (this.invul > 0) this.invul -= dt;
      this.tonto = Math.max(0, this.tonto - dt); this.recuo = Math.max(0, this.recuo - dt); this.esqCd -= dt; this.esqFim += dt;
        this.tComer = Math.max(0, this.tComer - dt);
      if (this.esq && (this.esq.t += dt) >= this.esq.dur) { this.esq = null; this.esqFim = 0;
        } if (this.rola && (this.rola.t += dt) >= this.rola.dur) this.rola = null;
      if (this.avanco && (this.avanco.t += dt) >= this.avanco.dur) { const a = this.avanco, v = Math.min(Math.abs(a.vel), 4.5) * Math.sign(a.vel);
        this.avanco = null; this.vx = a.x * v; this.vz = a.z * v; }
      this.vigorT -= dt; if (cre) this.vigor = this.vigorMax;
        else if (this.vigorT <= 0) this.vigor = Math.min(this.vigorMax, this.vigor + dt * (this.moveL < .1 ? 34 : 25) * (this.escudo ? .4 : 1));
      if (this.cansado && this.vigor > this.vigorMax * .28) this.cansado = false; if (!this.moveL) this.sprint = false;
    }
    // Agachar baixa a caixa de colisão; só levanta se houver espaço
    postura(W, I) {
      const quer = I.agacha && !this.fly && !this.swim && !this.escada && (this.was || this.agachado); if (quer) { this.agachado = true; this.h = BAIXO; }
      else if (this.agachado && !W.hit(this.x, this.y + .01, this.z, this.w, ALTO)) { this.agachado = false; this.h = ALTO; }
    }
    horizontal(dt, W) {
      const l = this.moveL, E = this.esq, A = this.avanco;
      if (E) { const k = E.t / E.dur, v = E.vel * (1 - k * k * .82); this.vx = E.x * v; this.vz = E.z * v; return; }
      if (A) { this.vx = A.x * A.vel; this.vz = A.z * A.vel; return; }
      let sp = this.fly ? this.corre ? VEL.voaRapido : VEL.voa : this.swim ? this.corre ? VEL.nadaRapido : VEL.nada : this.agachado ? VEL.agacha
        : this.corre ? VEL.corre : VEL.anda;
      if (this.G.modo === 'criativo') sp *= this.fly ? Criativo.op.voo : this.swim ? 1 : Criativo.op.passo;
      sp *= (this.fly ? 1 : this.velMult || 1) * this.freio * (this.escada && !this.was ? .4 : 1); let tx = this.wx * sp, tz = this.wz * sp, k;
      const pe = W.em(this.x, this.y - .1, this.z); this.gelo = this.was && pe > 0 && BLOCKS[pe].gelo ? 1 : 0;
      if (this.planando) { const p = this.asa, mer = clamp(-this.pitch * 1.3, -.35, 1.1), v = (p === 2 ? 10.5 : 9) * (1 + mer * .75),
        dx = -Math.sin(this.yaw), dz = -Math.cos(this.yaw);
        const ix = l > .1 ? this.wx * .8 + dx * .45 : dx * .72, iz = l > .1 ? this.wz * .8 + dz * .45 : dz * .72; tx = ix * v; tz = iz * v; k = 1.7; }
      else if (this.fly) k = 7; else if (this.swim) k = 4.6; else if (!this.was) k = l > .05 ? 4.4 : 1.1; else if (l < .05) k = 15;
        else k = this.corre ? 9 : 12.5;
      if (this.recuo > 0) k = 2.5; if (this.gelo) k *= .16;
      // virada brusca na corrida: freia, levanta poeira e arranca para o outro lado
      if (this.was && l > .5 && this.spd > 5.5 && this.vx * this.wx + this.vz * this.wz < -.35 * this.spd) { k *= 1.7;
        if ((this.derrapa = (this.derrapa || 0) - dt) <= 0 && temFx()) { this.derrapa = .12;
          Fx.solta('poeira', this.x + this.vx * .05, this.y, this.z + this.vz * .05, { n: .7, esc: .7 }); } }
      k = 1 - Math.exp(-dt * k); this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
    }
    vertical(dt, I, W) {
      const g = 27 * DIMS[this.G.dim].grav, ex = (a, k) => { this.vy += (a - this.vy) * (1 - Math.exp(-dt * k)); };
      if (this.fly) { const v = 12 * (this.G.modo === 'criativo' ? Criativo.op.voo ** .7 : 1); return ex(I.pula ? v : I.agacha ? -v : 0, 9); }
      if (this.swim) return this.nada(dt, I, W, ex);
      if (this.escada) return this.escala(I);
      // pulo: aceita apertar um pouco antes de tocar o chão e um pouco depois de sair da borda
      const repete = I.pula && this.was && this.noChao > .14;
      if ((this.bufPulo > 0 || repete) && this.chao > 0 && !this.esq && this.tonto <= 0) { this.vy = PULO * (this.puloMult || 1) * (this.G.modo === 'criativo' ? Criativo.op.pulo : 1); this.was = false;
        this.chao = this.bufPulo = 0; this.subindo = true; Bus.emit('pulou'); }
      else if (this.aperta && !this.was && this.chao <= 0 && !this.esq && this.saltosAr < this.pulosAr && this.gastaVigor(CUSTO.duplo)) this.puloDuplo();
      const asa = this.podePlanar(I); if (asa !== this.planando) { this.planando = asa; Bus.emit('planou', asa);
        if (asa && temFx()) Fx.solta('vento', this.x, this.y + 1.4, this.z, { n: .7 }); }
      if (this.planando) { this.vigorT = Math.max(this.vigorT, .3); this.gastaVigor((this.asa === 2 ? CUSTO.asas : CUSTO.planador) * dt, .3);
        const cai = (this.asa === 2 ? -1.25 : -1.95) + Math.min(0, this.pitch + .12) * 9.5 + Math.max(0, this.pitch) * 1.1;
          return ex(cai, this.vy < cai ? 5 : 2.2); }
      if (this.esq) { if (this.esq.ar) this.vy = Math.max(this.vy - g * dt * .25, -2); else this.vy -= g * dt; return; }
      if (this.flutua > 0) { this.flutua -= dt; return ex(-.4, 14); }        // golpes no ar seguram a queda por um instante
      if (this.mergulho) { this.vy = Math.max(this.vy - g * dt * 2.4, -34); return; }
      let q = g; if (this.vy > 0) { if (this.subindo && !I.pula) q *= 1.45; else if (I.pula) q *= this.vy < 1.8 ? .66 : .9; } else q *= 1.14;
      this.vy = Math.max(this.vy - q * dt, -60);
    }
    puloDuplo() {
      this.saltosAr++; this.vy = PULO * .94; this.subindo = true; this.mergulho = false; if (this.moveL > .1) { const v = Math.max(this.spd, 5.2);
        this.vx = this.wx * v; this.vz = this.wz * v; }
      this.giraAr = .42; if (temFx()) { Fx.onda(this.x, this.y + .05, this.z, { raio: 1.7, elem: 'vento', dur: .38, normal: [0, 1, 0] });
        Fx.circulo(this.x, this.y - .02, this.z, { tipo: 'flor', raio: .9, elem: 'vento', dur: .4, normal: [0, 1, 0] });
          Fx.solta('vento', this.x, this.y + .2, this.z, { n: .8 }); }
      Bus.emit('pulo-duplo');
    }
    podePlanar(I) {
      if (!I.pula || this.was || this.swim || this.cansado || this.esq || this.mergulho || this.tonto > 0 || this.semAsa) return false;
        if (this.planando) return true;
      if (this.vy > -1.2 || this.noAr < .3) return false; const a = this.tipoAsa; if (!a) return false; this.asa = a; return true;
    }
    nada(dt, I, W, ex) {
      let sup = 0; for (let y = .9; y < 4; y += 1) { if (!liquido(W.molha(this.x, this.y + y, this.z))) break;
        sup = Math.floor(this.y + y) + 1 - this.y - .12; } const fundo = sup > 3;
      const mira = I.z < -.2 && this.moveL > .3 && (this.under || this.pitch < -.5) ? Math.sin(this.pitch) * (this.corre ? 5.6 : 3.8) : 0;
      this.naTona = !this.under && !fundo; if (this.aperta && !this.under && !this.wall) { this.vy = 6.4;
        if (temFx()) Fx.solta('respingo', this.x, this.y + sup, this.z); return; }
      if (I.pula && this.wall) { this.vy = 7.4; return; }
      if (I.agacha) ex(-4, 4); else if (I.pula) ex(4.4, 4); else if (this.under || mira < -.5) ex(mira || 1.3, 3);
        else ex(fundo ? 1.4 : clamp((sup - 1.3) * 5, -2.4, 2.4) + Math.sin(this.G.t * 2.1) * .12, 6);
    }
    escala(I) {
      const frente = I.z < -.2, tras = I.z > .3, topo = this.G.world.em(this.x, this.y + 1.1, this.z) !== ID.escada_mao; this.mergulho = false;
      if (I.pula && this.moveL > .3 && tras) { this.vy = 6; this.vx = this.wx * 5; this.vz = this.wz * 5; this.recuo = .25; this.escada = false;
        Bus.emit('pulou'); return; }
      this.vy = I.pula || frente && (this.wall || !this.was) ? topo && frente ? 6.2 : VEL.escada : I.agacha || tras && !this.was ? -VEL.escada : 0;
    }
    // Agachado não cai da beirada
    beirada(dt, W) { for (const [a, v] of [['x', 'vx'], ['z', 'vz']]) { const o = this[a]; this[a] += this[v] * dt;
      if (!W.hit(this.x, this.y - .3, this.z, this.w, .3)) this[v] = 0; this[a] = o; } }
    // Correndo contra um degrau de um bloco, o corpo salta por cima sem perder o embalo
    salva(W) {
      const l = Math.hypot(this.wx, this.wz) || 1, X = this.x + this.wx / l * .5, Z = this.z + this.wz / l * .5; if (this.G.opt.autosalto === false) return;
      if (!W.hit(X, this.y + .6, Z, this.w, .3) || W.hit(X, this.y + 1.08, Z, this.w, ALTO) || W.hit(this.x, this.y + 1.08, this.z, this.w, ALTO)) return;
      this.vy = 8.3; this.was = false; this.chao = 0; this.subindo = false; this.vx = this.wx / l * 5.5; this.vz = this.wz / l * 5.5; Bus.emit('pulou');
    }
    pousa(v, W) {
      // no golpe de queda quem desenha e soa o impacto é combate.js
      const cre = this.G.modo === 'criativo'; if (this.planando) { this.planando = false; Bus.emit('planou', false); } this.giraAr = 0;
        Bus.emit('pousou', this.mergulho ? Math.min(v, 5.5) : v);
     
      if (v > 5) this.seco = clamp(v / 16, .25, 1); if (this.mergulho) { const f = this.mergulho; this.mergulho = false;
        if (typeof f === 'function') f(v); return; }
      const rola = v > 9.5 && (this.bufRola > 0 || v < 17 && this.moveL > .5 && this.corre);
      if (rola) { const l = this.spd || 1; this.rola = { t: 0, dur: .46 }; this.bufRola = 0;
        if (this.moveL > .2) { this.vx = this.wx * Math.max(6, l); this.vz = this.wz * Math.max(6, l); } Bus.emit('rolou'); }
      if (v > 17 && !cre && !this.swim) { const d = (v - 15) * 5 * (rola ? .4 : 1); if (!rola) this.tonto = .34;
        this.fere({ dano: Math.floor(d), tipo: 'queda' }); }
    }
    perigos(dt, pes, peito) {
      if (this.under) { this.air -= dt; if (this.air < 0) { this.air = 1; this.fere({ dano: 8, tipo: 'afogamento' }); } } else this.air = Math.min(10,
        this.air + dt * 5);
      if ((pes === 2 || peito === 2) && this.dor <= 0) this.fere({ dano: 12, tipo: 'lava', elem: 'fogo' });
    }
    // Esquiva: para onde o direcional aponta. Sem direção, salta para trás se houver luta; senão, para a frente do corpo
    fazEsquiva() {
      if (this.morto || this.fly || this.esq || this.esqCd > 0 || this.tonto > 0 || this.G.state !== 'jogo' || !this.was && !this.swim &&
        this.noAr > .1 && this.esquivaAr) return false;
      if (!this.gastaVigor(CUSTO.esquiva, .9)) return false; const ar = !this.was && !this.swim && this.noAr > .1, C = combate(),
        luta = C && C.emLuta; let x = this.wx, z = this.wz, tras = false;
      const l = Math.hypot(x, z); if (l > .2) { x /= l; z /= l; } else { const f = luta ? this.yaw : this.corpoYaw, s = luta ? 1 : -1;
        x = Math.sin(f) * s; z = Math.cos(f) * s; tras = !!luta; }
      if (ar) { this.esquivaAr = 1; this.vy = Math.max(this.vy, 1.2); } this.esq = { t: 0, dur: ar ? .34 : .46, x, z,
        vel: this.swim ? 9 : tras ? 12.5 : ar ? 15 : 14.5, ar, tras };
      this.esqCd = this.esq.dur + .06; this.invul = Math.max(this.invul, .34); this.avanco = null; this.planando = false; this.mergulho = false;
        this.rola = null; if (C) C.interrompe(true);
      if (temFx()) { Fx.solta('poeira', this.x, this.y, this.z, { n: .8, esc: .7 });
        Fx.onda(this.x, this.y + .1, this.z, { raio: 1.5, cor: [.5, .9, 1], dur: .3, normal: [0, 1, 0] });
        for (let i = 0; i < 14; i++) Fx.parte({ x: this.x + rnd(-.5, .5), y: this.y + rnd(.2, 1.6), z: this.z + rnd(-.5, .5), vx: x * 9, vz: z * 9,
          vida: rnd(.16, .34), tam: rnd(.06, .12), tam2: 0, cel: 'faisca', estica: .13, cor: [.55, .92, 1], forca: 2, nucleo: 1, arrasto: 3,
          curva: 3 }); } Bus.emit('esquivou', ar); return true;
    }

    // ---------- vida ----------
    fere(g) {
      const G = this.G, amb = /^(queda|afogamento|vazio|lava)$/.test(g.tipo || ''); if (this.morto || G.state !== 'jogo') return 0;
      // criativo: o golpe chega, empurra e pode ser aparado, mas não tira vida (a não ser que o jogador desligue a proteção)
      const imune = G.modo === 'criativo' && Criativo.op.imortal; if (imune && (amb || !Criativo.op.atacam)) return 0;
      const C = combate(); if (this.invul > 0 && g.tipo !== 'vazio' && g.tipo !== 'queda') {
        if (this.esq && this.esq.t < .26 && !amb && C) C.quaseAcertou(this, g); return 0; }
      if (!amb && C) { g = C.defende(this, g); if (!g) return 0; }
      const n = Math.max(1, Math.round(g.dano * 40 / (40 + (amb ? 0 : this.defesa) * 4))); if (!imune) this.hp -= n;
        this.dor = Math.max(this.dor, imune ? .5 : clamp(.74 + n / this.hpMax * .9, .74, 1)); if (!imune) this.ultGolpe = 0;
      if (g.kx || g.kz) this.empurra(g.kx || 0, g.kz || 0, g.ky ?? 3.4); if (!amb) { this.invul = Math.max(this.invul, .32);
        if (n > this.hpMax * .07 && C) C.interrompe(false, n > this.hpMax * .2); }
      this.coice((Math.random() - .5) * .12, .07, (Math.random() - .5) * .14); G.treme(clamp(n / this.hpMax * 2.4, .16, .8));
        Bus.emit('jogador-ferido', { ...g, dano: n, imune });
      if (this.hp <= 0) { this.hp = 0; this.morto = true; this.tMorto = 0; this.planando = false; this.esq = this.avanco = null; G.morre(g); } return n;
    }
    cura(n) { const v = Math.min(n, this.hpMax - this.hp); this.hp += v; if (v > 0) Bus.emit('curou', this, v); return v; }

    // ---------- mira, mineração e uso ----------
    // h = bloco, e = entidade. O raio sai da câmera, mas começa à altura do corpo e o alcance é medido a partir dele
    mira() {
      const G = this.G, W = G.world, d = G.camDir || this.dir(), c = G.cam0, ex = [this.x - c[0], this.y + this.eye - c[1], this.z - c[2]];
      const pula = G.cam3 ? Math.max(0, ex[0] * d[0] + ex[1] * d[1] + ex[2] * d[2] - .35) : 0, o = [c[0] + d[0] * pula, c[1] + d[1] * pula, c[2] + d[2] * pula];
      const alc = G.modo === 'criativo' ? Criativo.op.alcance : 6.2, h = W.ray(o[0], o[1], o[2], d[0], d[1], d[2], alc); if (h) h.p = [o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t];
        const q = G.ents.raio(o[0], o[1], o[2], d, h ? h.t : 6, e => (e.x - this.x) ** 2 + (e.z - this.z) ** 2 < 30);
      return { h: h && Math.hypot(h.x + .5 - this.x, h.y + .5 - this.y - 1.2, h.z + .5 - this.z) < alc ? h : null, e: q ? q.e : null };
    }
    // Botão esquerdo segurado: o combate decide primeiro; com ferramenta ou bloco na mão, minera
    bate(dt, segura) {
      dt *= this.ritmo; const G = this.G, W = G.world, cre = G.modo === 'criativo', { h, e } = G.aim, C = combate();
        if (C && C.comanda(this, dt, segura)) { this.dig = null; return; }
      if (!segura) { this.dig = null; this.minera = 0; return; } const it = this.item && ITEMS[this.item.id];
      if (!C && (e && !e.def.intocavel || this.arma || !h)) return this.bateSimples(e, it); if (!h) { this.dig = null; return; }
      // a mira que resvala no bloco vizinho por um instante (o tranco da pancada já faz isso) não zera o que foi cavado
      const k = h.x + ',' + h.y + ',' + h.z; let q = this.dig, B = h;
        const beira = q && h.p && Math.hypot(...[q.x, q.y, q.z].map((v, i) => Math.max(v - h.p[i], 0, h.p[i] - v - 1))) < .14;
        if (q && q.k !== k && (beira || (q.fora = (q.fora || 0) + dt) < .24) && W.get(q.x, q.y, q.z) === q.b) B = q;
        else if (!q || q.k !== k) q = this.dig = { k, x: h.x, y: h.y, z: h.z, b: h.b, n: h.n, p: 0, s: .12, fora: 0 }; else q.fora = 0;
      const b = BLOCKS[B.b], ok = it && it.tool === b.tool, tier = ok ? it.tier : 0; let T0 = b.hard;
      if (cre) T0 = b.hard === Infinity ? Infinity : 0; else if (ok) T0 /= it.spd; else if (b.tool === 'pic') T0 *= 2.4;
        if (!cre && tier < b.tier) T0 = b.hard * 3.2;
      if (cre && this.cd > 0) return; this.minera = .3; this.dig.p += T0 > 0 ? dt / T0 : 1; this.dig.s -= dt; this.mk = ((this.mk ?? .2) + dt / .4) % 1;
      if (this.dig.s <= 0) { this.dig.s = .4; this.mk = .5; this.sw = 1; Bus.emit('lasca', B); this.coice(0, -.012); }
      if (this.dig.p >= 1) { this.dig = null; this.cd = cre ? .16 : .05; this.sw = 1; G.quebra(B.x, B.y, B.z, !cre && tier >= b.tier);
        this.coice(0, -.02); if (!cre && it && it.tool && b.hard > .2) this.gasta(ok ? 1 : 2); }
    }
    bateSimples(e, it) {                              // reserva, para o caso de combate.js não carregar
      this.dig = null; if (this.cd > 0) return; this.cd = it && it.cad || .4; this.sw = 1; const d = this.dir();
      if (e) this.G.ents.fere(e, { dano: it && it.dano || 3, elem: it && it.elem, de: this, kx: d[0] * 6, kz: d[2] * 6, ky: 3 });
    }
    gasta(n) { const s = this.item; if (this.G.modo === 'criativo' || !s || s.d === undefined) return; s.d -= n;
      if (s.d <= 0) { this.bag.s[this.sel] = null; Bus.emit('quebrou-ferramenta', s.id); } Bus.emit('mochila'); }
    // Onde o bloco da mão entraria: { x, y, z, id, ok } ou null
    alvoBloco() {
      const G = this.G, W = G.world, h = G.aim.h, s = this.item; if (!h || !s || s.id >= 256) return null; let id = s.id, { x, y, z } = h;
        const b0 = BLOCKS[id];
      if (!planta(h.b)) { x += h.n[0]; y += h.n[1]; z += h.n[2]; } const at = W.get(x, y, z);
        let ok = !(at < 0 || y < 1 || y >= CH - 1 || at > 0 && !LIQ[at] && !planta(at));
      if (b0.kind === K.SLOPE || b0.kind === K.STAIR) { const a = Math.abs(Math.sin(this.yaw)) > Math.abs(Math.cos(this.yaw));
        id = id - b0.dir + (a ? Math.sin(this.yaw) > 0 ? 1 : 0 : Math.cos(this.yaw) > 0 ? 3 : 2); }
      const u = W.get(x, y - 1, z); if (id === ID.ninfeia ? !LIQ[u] : planta(id) && !(u > 0 && SOLID[u])) ok = false;
      if (ok && SOLID[id]) { const B = o => o.x + o.w > x && o.x - o.w < x + 1 && o.z + o.w > z && o.z - o.w < z + 1 && o.y + o.h > y + .02 &&
        o.y < y + 1; if (B(this) || G.ents.list.some(q => !q.def.intocavel && B(q))) ok = false; }
      return { x, y, z, id, ok };
    }
    // Botão direito (chamado de novo a cada 0,24 s enquanto segura): usa bloco, come, coloca
    usa() {
      const G = this.G, { h, e } = G.aim, s = this.item, cre = G.modo === 'criativo', novo = G.t - (this.tUsa ?? -9) > .5 || this.soltou;
        this.tUsa = G.t; this.soltou = false;
      if (novo) { if (e && e.def.interage && this.perto(e) && e.def.interage(e, G)) return this.usou = true;
        if (h && BLOCKS[h.b].uso && G.usaBloco(h)) return this.usou = true; this.usou = false; } else if (this.usou) return false;
      if (s && s.id >= 256) { const it = ITEMS[s.id]; if (it.tipo === 'arma' || !novo && this.tComer > 0) return false;
        if (Bus.usaItem && Bus.usaItem(s)) { this.tComer = .7; return true; } if (this.tComer > 0) return false;
        const vida = it.cura && this.hp < this.hpMax, mana = it.mana && it.tipo === 'pocao' && this.mana < this.manaMax;
          if (!vida && !mana) return false; this.tComer = .7;
        if (vida) this.cura(it.cura); if (mana) this.mana = Math.min(this.manaMax, this.mana + it.mana);
          if (!cre && !--s.n) this.bag.s[this.sel] = null; Bus.emit('comeu', it); Bus.emit('mochila'); return true; }
      const a = this.alvoBloco(); if (!a || !a.ok) return false; G.world.set(a.x, a.y, a.z, a.id); this.sw = 1; this.poe = .22;
        if (!cre && !--s.n) this.bag.s[this.sel] = null;
      Bus.emit('colocou', a.x, a.y, a.z, a.id); Bus.emit('mochila'); return true;
    }
    perto(e, r = 3.6) { return Math.hypot(e.x - this.x, e.z - this.z) - (e.w || .4) < r && Math.abs(e.y - this.y) < 4; }
  }
  Player.VEL = VEL; Player.CUSTO = CUSTO;

  // ---------- corpo: traduz o movimento em P.anim, com quadril e tronco que se separam ----------
  const giro = (a, b, k) => a + angDif(b, a) * k;
  function corpo(G, dt) {
    const P = G.player, A = P.anim; if (P.animDono || G.t - P.vivoEm > .2 && !P.morto && G.state === 'jogo') return;
      if (P.corpoYawDono !== 'cena' || G.state === 'jogo') P.corpoYawDono = true; if (P.morto) return tomba(G, P, dt); P.tMorto = 0; P.caida = null;
      P.seco = Math.max(0, P.seco - dt * 3.4); P.minera = Math.max(0, (P.minera || 0) - dt);
    P.alfaCorpo = P.dor > .05 && P.invul > 0 && !P.esq ? undefined : 1; P.poe = Math.max(0, (P.poe || 0) - dt);
      P.giraAr = Math.max(0, (P.giraAr || 0) - dt); const ac = P.acao, C = combate(), v = P.spd, andando = v > .35 && P.moveL > .01 || v > 1.6;
    // para onde o tronco aponta: alvo da ação, mira, ou o próprio movimento
    const foco = P.focoYaw ?? (ac && !ac.livre || P.minera > 0 || P.poe > 0 || P.mira3 ? P.yaw : C && C.trava && P.was && !P.corre && !P.swim &&
      G.state === 'jogo' ? Math.atan2(P.x - C.trava.x, P.z - C.trava.z) : null), mv = v > .5 ? Math.atan2(-P.vx, -P.vz) : P.corpoYaw;
      let pernas = P.corpoYaw, tronco = 0, re = 1, ve = 11;
    if (G.cam3 === 0) { pernas = P.yaw; ve = 40; } else if (P.esq) { pernas = Math.atan2(-P.esq.x, -P.esq.z) + (P.esq.tras ? Math.PI : 0); ve = 34;
      } else if (P.escada && !P.was) { pernas = P.yaw; ve = 12; }
    else if (foco !== null) { ve = ac && ac.golpe ? 26 : 16;
      if (andando && P.was && !(ac && ac.inteira)) { let d = angDif(mv, foco); if (Math.abs(d) > 1.9) { re = -1; d = angDif(mv + Math.PI, foco);
        } d = clamp(d, -1.25, 1.25); pernas = foco + d * .82; tronco = -d * .82; } else pernas = foco; }
    else if (andando) pernas = mv; else if (Math.abs(angDif(P.yaw, P.corpoYaw)) > 1.9 && P.was && !P.swim && C && C.emLuta) pernas = P.yaw;
    const antes = P.corpoYaw; P.corpoYaw = giro(P.corpoYaw, pernas, 1 - Math.exp(-dt * ve));
      P.torcao = giro(P.torcao, tronco, 1 - Math.exp(-dt * 14)); P.passada += v * dt * re;
    const vg = dt > 0 ? angDif(P.corpoYaw, antes) / dt : 0, incl = P.planando ? clamp(vg * .2, -.6, .6) : P.was && v > 4 &&
      !ac ? clamp(vg * v * .0045, -.2, .2) : 0; P.corpoRoll += (incl - P.corpoRoll) * (1 - Math.exp(-dt * 7));
    P.corpoPitch += ((P.swim && P.under && v > .6 ? Math.atan2(P.vy, v) * .8 : 0) - P.corpoPitch) * (1 - Math.exp(-dt * 6));
    // agachar entra e sai suave; a aterrissagem comprime os joelhos por um instante
    P.agK = (P.agK || 0) + ((P.agachado ? 1 : 0) - (P.agK || 0)) * (1 - Math.exp(-dt * 13));

    const cai = P.noAr > .1 && !P.swim && !P.escada, mov = P.fly ? 'voa' : P.swim ? 'nada' : P.escada && !P.was ? 'escala' : P.planando ? 'planador'
      : cai ? P.vy > .5 ? 'pula' : P.vy < -5 || P.noAr > .5 ? 'cai' : 'pula' : andando ? P.corre || v > 5.4 ? 'corre' : 'anda' : 'parado';
    A.mov = mov; A.vel = P.fly || mov === 'planador' ? Math.hypot(v, P.vy) : mov === 'escala' ? Math.abs(P.vy) : v; A.vy = P.vy; A.fase = P.passada;
      A.acao = undefined; A.k = undefined; A.expr = undefined; A.falando = undefined; A.menu = undefined;
    if (P.esq) { A.acao = 'esquiva'; A.k = P.esq.t / P.esq.dur; if (P.esq.tras) A.k = 1 - A.k; } else if (P.rola) { A.acao = 'esquiva';
      A.k = P.rola.t / P.rola.dur; }
    else if (ac) { A.acao = ac.nome; A.k = ac.k; } else if (P.giraAr > 0) { A.acao = 'esquiva'; A.k = 1 - P.giraAr / .42; }
    else if (P.dor > .5 && P.tonto > 0 || P.dor > .62) { A.acao = 'dor'; A.k = (1 - P.dor) * 1.7; } else if (P.minera > 0) { A.acao = 'martela';
      A.k = P.mk; } else if (P.poe > 0) { A.acao = 'martela'; A.k = .62 - P.poe; }
    else if (P.gesto) { P.gesto.t += dt; A.acao = P.gesto.nome; A.k = Math.min(1, P.gesto.t / P.gesto.dur);
      if (P.gesto.t >= P.gesto.dur || andando || cai) P.gesto = null; }
    if (P.dor > .5) A.expr = 'dor'; else if (P.planando) A.expr = 'feliz'; else if (P.hp < P.hpMax * .25) A.expr = 'dor';
    // cabeça: alvo travado, quem está por perto, ou a direção da câmera
    let oy = angDif(P.yaw, P.corpoYaw), op = P.pitch * .8; const T = C && C.trava, I_ = !T && !andando && !ac && G.inter, q = T || I_;
      if (q) { oy = angDif(Math.atan2(P.x - q.x, P.z - q.z), P.corpoYaw);
      op = Math.atan2(q.y + (q.h || 0) * .8 - P.y - 1.5, Math.hypot(q.x - P.x, q.z - P.z)); }
    const livre = G.cam3 !== 2 && Math.abs(oy) < 1.75 && !P.swim; A.olhaY = livre ? clamp(oy, -1.15, 1.15) : 0; A.olhaP = livre ? clamp(op, -.7, .7) : 0;

    // o que vai em cada mão, e a arma guardada quando faz tempo que não há luta
    const s = P.item, it = s && s.id >= 256 ? ITEMS[s.id] : null, arma = it && it.tipo === 'arma', b = P.equip.escudo; P.maos.D = it ? it.key : null;
    P.maos.E = b && !(arma && /^(adagas|arco|grimorio|montante|pistola|katana|cajado)$/.test(it.classe)) ? 'escudo' : null;
      if (P.acao || P.bloqueando || C && C.emLuta || P.mira3) P.tPaz = 0; else P.tPaz = (P.tPaz || 0) + dt;
      if (P.idMao !== (s ? s.id : 0)) { P.idMao = s ? s.id : 0; P.tPaz = 0; }
    P.guardada = mov === 'nada' || mov === 'escala' || mov === 'planador' || (arma || !it && !!P.maos.E) && P.tPaz > 9 && !P.acao;
  }

  // Derrota: o clarão do golpe se apaga, o corpo voa com o empurrão e tomba, e a arma sobe girando até fincar no chão
  function tomba(G, P, dt) {
    const W = G.world, A = P.anim, t0 = P.tMorto; if (!t0) { P.caida = null; P.rola = P.gesto = P.acao = P.focoYaw = null;
      P.giraAr = P.agK = P.torcao = P.tComer = P.recarrega = P.tremeCarga = 0; P.brilhoCorpo = null; P.agachado = false; P.h = ALTO;
      } P.tMorto = t0 + Math.max(dt, 1e-4);
    P.dor = Math.max(0, P.dor - dt * 2.6); P.alfaCorpo = 1; P.lift *= Math.exp(-dt * 14); P.corpoRoll *= Math.exp(-dt * 7);
      P.corpoPitch *= Math.exp(-dt * 7); P.seco = Math.max(0, P.seco - dt * 3.4);
    if (P.y > -30 && W.em(P.x, P.y, P.z) !== -1) { const boia = liquido(W.molha(P.x, P.y + .6, P.z)), f = Math.exp(-dt * (P.was ? 4.5 : boia ? 2 : .3)),
      era = P.was; P.vx *= f; P.vz *= f; P.vy = boia ? P.vy + (.35 - P.vy) * Math.min(1, dt * 3) : Math.max(P.vy - 26 * dt, -50); W.move(P, dt);
      if (P.was && !era && temFx()) Fx.solta('poeira', P.x, P.y, P.z, { n: 1.2 }); }
    Object.assign(A, { mov: 'parado', vel: 0, vy: 0, acao: 'morre', k: Math.min(1, P.tMorto / 1.15), expr: P.tMorto > .95 ? 'pisca' : 'dor', olhaY: 0,
      olhaP: 0, falando: undefined, menu: undefined });
    const s = P.item, it = s && s.id >= 256 ? ITEMS[s.id] : null; P.guardada = false; P.maos.E = P.tMorto < .5 && P.maos.E ? P.maos.E : null;
      P.maos.D = it && P.tMorto < .34 ? it.key : null;
    if (it && t0 < .34 && P.tMorto >= .34 && (it.tipo === 'arma' || it.tool) && !P.caida) largaArma(G, P, it); const c = P.caida;
      if (c && c.t < c.T && (c.t += dt) >= c.T && temFx()) { Fx.solta('faisca', c.x + c.vx * c.T, c.chao + .05, c.z + c.vz * c.T,
      { n: .9, cor: [1, .95, .8] }); Fx.solta('poeira', c.x + c.vx * c.T, c.chao, c.z + c.vz * c.T, { n: .7, esc: .7 }); G.treme(.12); }
    // o Véu segura quem caiu: fios de luz sobem devagar em volta do corpo
    if (temFx() && P.y > -30) {
      if (P.tMorto > 1 && (P.fios = (P.fios || 0) - dt) <= 0) { P.fios = .05; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 1.6;
        Fx.parte({ x: P.x + Math.cos(a) * r, y: P.y + .05, z: P.z + Math.sin(a) * r, vy: rnd(.35, 1), vida: rnd(1.2, 2.4), tam: rnd(.04, .1),
        tam2: 0, cel: Math.random() < .3 ? 'estrela' : 'brilho', cor: [.5, .88, 1], forca: 1.8, nucleo: .7, curva: 2, giro: a }); } }
  }
  function largaArma(G, P, it) {
    const W = G.world, y0 = P.corpoYaw, x = P.x + Math.cos(y0) * .35, z = P.z - Math.sin(y0) * .35, y = P.y + 1.1, a = y0 - 1.1,
      vx = -Math.sin(a) * 1.5, vz = -Math.cos(a) * 1.5, L = typeof Armas !== 'undefined' && Armas.lamina ? Armas.lamina(it.key) : null,
      comp = L ? L[1][1] : .5, finca = /^(espada|katana|montante|lanca|adagas)$/.test(it.classe || '') || !!it.tool;
    const h = W.ray(x + vx * .6, y + .4, z + vz * .6, 0, -1, 0, 14, true), chao = h ? y + .4 - h.t : P.y, pe = chao + (finca ? comp * .74 : .05),
      v = 5, T = (v + Math.sqrt(v * v + 44 * Math.max(0, y - pe))) / 22;
      P.caida = { k: it.key, x, y, z, vx, vy: v, vz, t: 0, T, chao, pe, yaw: a + .5, fim: finca ? Math.PI * 3 - .3 : Math.PI * 2.5, finca };
  }
  function armaCaida(G, R, cam, L) {
    const P = G.player, c = P.caida; if (!P.morto || !c || typeof Armas === 'undefined') return; const t = Math.min(c.t, c.T), k = c.T ? t / c.T : 1,
      y = k >= 1 ? c.pe : c.y + c.vy * t - 11 * t * t, vibra = c.t >= c.T && c.finca ? Math.sin(G.t * 46) * .05 * Math.max(0,
      1 - (P.tMorto - .34 - c.T) * 2.2) : 0; const ch = Armas.malha(c.k); if (!ch) return;
    const m = X34.rx(X34.ry(X34.at(c.x + c.vx * t - cam[0], y - cam[1], c.z + c.vz * t - cam[2]), c.yaw), c.fim * k + vibra);
      for (let i = 0; i < 12; i++) CM[i] = m[i]; R.desenha(R.malha(ch), CM, { luz: L, traco: .75 });
  }
  const CM = new Float32Array(12);

  // Retoques sobre a pose de personagem.js: tronco torcido, joelhos, mira para cima e para baixo, carga e o bloco na mão
  function ajusta(P, p, a, t) {
    const tw = P.torcao || 0; if (Math.abs(tw) > .01) { p.soma('tronco', 0, tw * .45); p.soma('peito', 0, tw * .45); }
    const ag = Math.max((P.agK || 0) * (a.acao === 'esquiva' ? 0 : 1), P.was && !P.esq && !P.rola ? P.seco * .8 : 0);
    if (ag > .01 && (a.mov === 'parado' || a.mov === 'anda' || a.mov === 'corre')) { const i = p.i('quadril') * 3; p.D[i + 1] -= .2 * ag;
      p.soma('quadril', -.18 * ag); p.soma('tronco', -.2 * ag); p.soma('cabeca', .32 * ag);
      for (const s of ['D', 'E']) { p.soma('coxa' + s, .92 * ag + .18 * ag); p.soma('canela' + s, -1.42 * ag); p.soma('pe' + s, .5 * ag); } }
    // nadando na superfície o corpo deita à flor d'água; mergulhado, fica no meio da caixa
    if (a.mov === 'nada') { P.tona = (P.tona || 0) + ((P.naTona ? smooth(.3, 2, P.spd) : 0) - (P.tona || 0)) * .12;
      p.D[p.i('quadril') * 3 + 1] += .56 * P.tona + (P.under ? .3 : 0); } else P.tona = 0;
    const M = P.miraPose; if (M && M.k > .01) {      // arco e pistola: completa o giro do tronco andando e inclina o corpo na direção do tiro
      const anda = a.mov === 'anda' || a.mov === 'corre', gy = M.lado * (anda ? .5 : 1), q = P.pitch * M.k * .5;
        p.soma('tronco', q * Math.cos(gy), 0, q * Math.sin(gy)); p.soma('peito', q * Math.cos(gy), anda ? M.lado * .5 : 0, q * Math.sin(gy)); }
    if (P.tremeCarga > 0) { const q = P.tremeCarga * .02; p.soma('peito', Math.sin(t * 61) * q, Math.sin(t * 47) * q);
      p.soma('bracoD', Math.sin(t * 53) * q * 1.5); }
    if (P.recarrega > 0) { const k = P.recarrega, s = Math.sin(t * 16) * .12;
      p.r('bracoD', .75, .55, .1).r('antebracoD', 1.5 + s, 0, 0).r('bracoE', .85, -.6, 0).r('antebracoE', 1.55 - s, 0, 0).soma('cabeca',
      -.35 * Math.min(1, k * 4)); }
    const s = P.item; if (s && s.id < 256 && !a.acao && !P.guardada && a.mov !== 'nada' && a.mov !== 'escala' && a.mov !== 'planador' &&
      a.mov !== 'cai') { p.r('bracoD', .52, .12, .1).r('antebracoD', 1.05, 0, 0).r('dedosD', 0, 0, -.6); }
    if (P.tComer > .12) { const k = Math.sin(Math.min(1, (P.tComer - .12) / .5) * Math.PI);
      p.r('bracoD', 1.0 * k, .62 * k, .1).r('antebracoD', 2.15 * k, 0, 0); p.soma('cabeca', -.08 * k); }
    if (P.ajustaExtra) P.ajustaExtra(p, a, t);
  }

  // ---------- câmera ----------
  const C3 = { P: null, x: 0, y: 0, z: 0, D: 4.6, om: .5, mira: 0, fov: 0, veloz: 0, yaw: 0, flick: 0 }, RT = [0, 0, 0], UP = [0, 0, 0];
  function camera(G, dt) {
    const P = G.player, W = G.world, S = G.state; if (S === 'titulo') return null; const C = combate(), ex = k => 1 - Math.exp(-dt * k), T = C && C.trava;
    if (C3.P !== P || Math.hypot(C3.x - P.x, C3.y - P.y, C3.z - P.z) > 9) { Object.assign(C3, { P, x: P.x, y: P.y, z: P.z, D: 4.6, yaw: P.yaw }); }
    if (T && S === 'jogo') segue(G, P, T, dt); C3.yaw = P.yaw;

    // tremor (G.treme) e coice (P.coice): mola amortecida
    G.tremor = Math.max(0, G.tremor - dt * 2.6); const q = G.tremor ** 2 * .13, t = G.t + performance.now() * .0004,
      sh = k => q * (Math.sin(t * 47 + k * 9.1) * .6 + Math.sin(t * 83 + k * 4.7) * .4), c = P.cc;
    for (const [a, v] of [['y', 'vy'], ['p', 'vp'], ['r', 'vr']]) { const n = Math.max(1, Math.ceil(dt / .016)), d = dt / n;
      for (let i = 0; i < n; i++) { c[v] += (-c[a] * 210 - c[v] * 19) * d; c[a] += c[v] * d; } }
    if (G.opt.tremor === false) c.y = c.p = c.r = 0; let yaw = P.yaw + sh(1) + c.y, pitch = clamp(P.pitch + sh(2) + c.p, -1.53, 1.53), roll = sh(3) * .8 + c.r;

    const mira = P.mira3 && S === 'jogo' ? 1 : 0; C3.mira += (mira - C3.mira) * ex(11); const m = C3.mira, E = P.esq, base = G.opt.fov;
      C3.veloz += ((E ? .42 : P.planando ? clamp((P.spd - 9) / 14, 0, .45) : P.mergulho ? .5 : P.avanco ? .35 : 0) - C3.veloz) * ex(E || P.avanco
      ? 22 : 7);
    C3.fov += ((E ? 7 : P.avanco ? 6 : P.planando ? clamp((P.spd - 6) * .9, 0, 9) : 0) - C3.fov) * ex(E ? 16 : 6);
      const fov = (base + C3.fov) * (1 - m * (P.lente || .3)), veloz = G.opt.tremor === false ? 0 : C3.veloz;

    if (!G.cam3) {                                   // primeira pessoa: balanço de passada, inclinação ao andar de lado
      C3.x = P.x; C3.y = P.y; C3.z = P.z; const f = P.andou * (P.corre ? 1.35 : 1.75), k = P.was ? clamp(P.spd / 7, 0, 1) * .045 * (1 - m) : 0;
        C3.lado = (C3.lado || 0) + (clamp((P.vx * Math.cos(P.yaw) - P.vz * Math.sin(P.yaw)) * -.0045, -.03, .03) - (C3.lado || 0)) * ex(8);
      const bx = Math.sin(f) * k * .7, by = -Math.abs(Math.cos(f)) * k - P.seco * .12; C3.D = .5; let gy = 0;
        if (P.rola || E && !E.ar && !E.tras) { const r = P.rola || E; gy = -Math.sin(r.t / r.dur * Math.PI) * .55; }
      return { cam: [P.x + Math.cos(P.yaw) * bx, P.y + P.eye - P.lift + by + gy, P.z - Math.sin(P.yaw) * bx], yaw, pitch, roll: roll + C3.lado, fov, veloz };
    }
    // terceira pessoa: um ponto acima do ombro persegue o corpo; a câmera recua dele até encontrar parede
    C3.x += (P.x - C3.x) * ex(19); C3.z += (P.z - C3.z) * ex(19); const yy = P.y - P.lift; C3.y += (yy - C3.y) * ex(P.was ? 16 : 13);
      C3.y = clamp(C3.y, yy - 1.1, yy + 1.1);
    const frente = G.cam3 === 2, corpo = T ? clamp((T.h || 1.6) * .5 - .5, 0, 5) : 0,
      quer = lerp(G.camD * .85 * (G.camZ || 1) + (G.fk || 0) * .5 + (P.planando ? 1.7 : 0) + (P.swim ? .3 : 0) + corpo, 2.25, m);
    C3.om += ((frente ? 0 : lerp(T ? .62 : .5, .74, m)) - C3.om) * ex(8); const cp = Math.cos(pitch), sg = frente ? 1 : -1,
      d = [-Math.sin(yaw) * cp * sg, Math.sin(pitch) * sg, -Math.cos(yaw) * cp * sg];
    RT[0] = Math.cos(yaw); RT[2] = -Math.sin(yaw); UP[0] = Math.sin(yaw) * Math.sin(pitch); UP[1] = cp; UP[2] = Math.cos(yaw) * Math.sin(pitch);
    const alto = lerp(P.eye + .2, P.eye + .1, m), O = [C3.x, C3.y + alto, C3.z]; let om = C3.om;
      const hl = W.ray(O[0], O[1], O[2], RT[0], 0, RT[2], om + .25, true); if (hl) om = Math.max(0, hl.t - .25); O[0] += RT[0] * om; O[2] += RT[2] * om;
    let lim = quer; for (const [a, b] of [[0, 0], [.24, .16], [-.24, .16], [.24, -.16], [-.24, -.16]]) {
      const h = W.ray(O[0] + RT[0] * a * .6, O[1] + UP[1] * b * .6, O[2] + RT[2] * a * .6, d[0], d[1], d[2], quer + .35, true);
      if (h) lim = Math.min(lim, Math.max(.35, h.t - .28)); }
    C3.D = Math.min(lim, C3.D + (lim - C3.D) * ex(4.2)); const cam = [O[0] + d[0] * C3.D, O[1] + d[1] * C3.D, O[2] + d[2] * C3.D];
      if (frente) { yaw += Math.PI; pitch = -pitch; }
    return { cam, yaw, pitch, roll, fov, veloz };
  }
  // Mira travada: a vista persegue o alvo; um movimento brusco do mouse troca de alvo
  function segue(G, P, T, dt) {
    const mexeu = angDif(P.yaw, C3.yaw); C3.flick = (C3.flick + mexeu) * Math.exp(-dt * 7);
      if (Math.abs(C3.flick) > .3) { Combate.trocaAlvo(-Math.sign(C3.flick)); C3.flick = 0; }
    const dx = T.x - P.x, dz = T.z - P.z, d = Math.hypot(dx, dz), alvo = Math.atan2(-dx, -dz), k = 1 - Math.exp(-dt * 8),
      meio = T.y + (T.h || 1.6) * .55; if (d > .4) P.yaw += angDif(alvo, P.yaw) * k;
    const p = clamp(Math.atan2(meio - P.y - 1.7, Math.max(1.5, d)) - (P.mira3 ? 0 : clamp(.34 - d * .012, .1, .3)), -.85, .7); P.pitch += (p - P.pitch) * k;
  }

  // ---------- desenho: imagens da esquiva, planador, bloco na mão, holograma do bloco e as mãos em primeira pessoa ----------
  const ECO = [], CIANO = [.3, .82, 1.15]; let asaPose = null, asaK = 0;
  function ecos(G, R, cam) {
    const P = G.player, p = P.pose; if (G.cam3 && p && (P.esq || P.avanco && P.avanco.eco) && G.t - (ECO.u || 0) > .045) { ECO.u = G.t;
      ECO.push({ m: p.m, mats: p.mats.slice(), cam: cam.slice(), t: G.t, cor: P.avanco && P.avanco.cor || CIANO }); if (ECO.length > 7) ECO.shift(); }
    const ac = combate() ? P.brilhoCorpo : null; AURA.length = 0; for (let i = 0; i < ECO.length; i++) { const e = ECO[i], k = (G.t - e.t) / .36;
      if (k >= 1 || k < 0) { ECO.splice(i--, 1); continue; } if (k < .08) continue;
      const M = e.mats.slice(), a = e.cam[0] - cam[0], b = e.cam[1] - cam[1], c = e.cam[2] - cam[2];
        for (let j = 0; j < M.length; j += 12) { M[j + 3] += a; M[j + 7] += b; M[j + 11] += c;
        } AURA.push({ m: e.m, mats: M, cor: e.cor, k: (1 - k) ** 1.5 }); }
    if (ac && ac.k > .02 && p && G.cam3) AURA.push({ m: p.m, mats: p.mats, cor: ac.cor, k: ac.k });
  }
  // Silhuetas de luz: o corpo desenhado só pela borda, somando na cena. Servem para as imagens da esquiva e para a aura da carga
  const AURA = [], AF = GL_HEAD + `in vec3 vP, vN, vO; in vec2 vT; in vec4 vC; flat in int vM; out vec4 o; uniform vec3 uCorA; uniform float uKA, uTime;
void main(){ float r = 1. - abs(dot(normalize(vN), normalize(vP))), l = .5 + .5 * sin(vP.y * 42. - uTime * 22.); o = vec4(uCorA * (.04 + pow(r, 1.9) * 1.3 + l * .04) * uKA, 0.); }`;
  function auras(R) {
    if (!AURA.length) return; const gl = R.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, R.main.f); gl.viewport(0, 0, R.w, R.h); gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.CULL_FACE); R.use('aura');
    for (const a of AURA) { R.set({ uCorA: a.cor, uKA: a.k }); R.modelo1({ g: a.m, mats: a.mats }); } gl.bindVertexArray(null);
      gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function planador(G, R, cam, L) {
    const P = G.player, on = P.planando && P.asa === 1, dt = clamp(G.t - (P._ta || G.t), 0, .05); P._ta = G.t;
      asaK += ((on ? 1 : 0) - asaK) * (1 - Math.exp(-dt * 14)); if (P.planando && temFx() && G.t - (P._tr || 0) > .07) { P._tr = G.t;
      const y = P.corpoYaw, f = [-Math.sin(y), -Math.cos(y)], r = [Math.cos(y), -Math.sin(y)];
      for (const s of [-1, 1]) Fx.parte({ x: P.x + r[0] * 2 * s - f[0] * .3, y: P.y + 1.75 + s * Math.sin(P.corpoRoll) * 1.6,
        z: P.z + r[1] * 2 * s - f[1] * .3, vx: P.vx * .2, vz: P.vz * .2, vy: 0, vida: .55, tam: .12, tam2: .02, cel: 'faisca', estica: .32,
        cor: [.9, .97, 1], forca: 1.2, soma: .5, curva: 2 }); }
    if (asaK < .05 || !G.cam3 || !Reg.bicho.planador) return; const m = R.malha('planador'); if (!asaPose || asaPose.m !== m) asaPose = new Pose(m);
      const p = asaPose; p.zera(); P._asa = P._asa || {}; const e = P._asa; e.vx = P.vx; e.vz = P.vz; e.aberto = asaK;
    Reg.bicho.planador.anima(e, p, G.t); const y = P.corpoYaw, yo = .28;
      p.monta(P.x - cam[0] - Math.sin(y) * .12, P.y - P.lift - cam[1] + yo, P.z - cam[2] - Math.cos(y) * .12, y, .92 * asaK + .08,
      -.16 + clamp(P.vy * .03, -.35, .1), P.corpoRoll); R.desenha(m, p.mats, { luz: L, traco: .8 });
  }
  function blocoNaMao(G, R, cam, L) {
    const P = G.player, s = P.item, p = P.pose;
      if (!G.cam3 || !s || s.id >= 256 || P.guardada || P.morto || !p || !p.m || P.anim.mov === 'nada' || P.anim.mov === 'escala' ||
      P.anim.mov === 'planador') return;
    const o = p.m.ossos[p.i('maoD')].p, m = X34.tr(p.matriz('maoD'), o[0] - .01, o[1] - .16, o[2] - .05);
      seguraBloco(G, R, cam, L, s.id, X34.ry(m, .5), .19, X34.pt(p.matriz('maoD'), [o[0] - .02, o[1] - .06, o[2]]), 1);
  }
  // Bloco na mão: tocha de verdade (com chama), formas feitas das próprias caixas do bloco e cubo para o resto. O que brilha no mundo também ilumina na mão
  function seguraBloco(G, R, cam, L, id, m, s, pega, esc) {
    const b = BLOCKS[id], P = G.player, C = CAIXAS[id], l = b.light || [0, 0, 0], forte = Math.max(l[0], l[1], l[2]), pt = [m[3], m[7], m[11]];
      P.luzMao = forte / 15;
    if (b.kind === K.TORCH && temFx()) { if (!Reg.modelo['mao.tocha']) Reg.modelo['mao.tocha'] = () => { const M = new Malha(); M.cor(0x7a5038);
      M.tubo([[0, -.14, 0], [0, .1, 0], [0, .32, 0]], [.02, .024, .03], { seg: 7 }); M.cor(0x4a3440);
      M.tubo([[0, .26, 0], [0, .36, 0]], [.036, .042], { seg: 8 }); M.cor(0xffb24a, { mat: 'energia', contorno: 0 });
      M.esfera(0, .37, 0, .034, .03, .034, 7); return M; };
      const fp = esc < 1, q = fp ? X34.rx(X34.ry(X34.at(...pega), P.yaw), P.pitch - .1) : X34.rx(X34.ry(X34.at(...pega), P.corpoYaw), -.22),
        M = X34.sc(q, esc, esc, esc); for (let i = 0; i < 12; i++) CM[i] = M[i];
        R.desenha(R.malha('mao.tocha'), CM, { luz: L, traco: .7, sombra: !fp }); const t = G.t, f = X34.pt(M, [0, .47, 0]),
        k = esc * (1 + Math.sin(t * 17) * .06), c = 'chama' + ((t * 13 | 0) % 4); pt[0] = f[0]; pt[1] = f[1]; pt[2] = f[2];
      R.letreiro(f[0], f[1], f[2], .5 * k, .5 * k, Fx.cel.brilho, [.9, .5, .18, .5]);
        R.letreiro(f[0], f[1], f[2], .2 * k, .26 * k, Fx.cel[c], [1.7, 1.5, 1.2, 1], false);
        if (Math.random() < .12) Fx.parte({ x: f[0] + cam[0], y: f[1] + cam[1], z: f[2] + cam[2], vx: rnd(-.2, .2), vy: rnd(.6, 1.2),
        vz: rnd(-.2, .2), vida: rnd(.3, .7), tam: .035 * esc, tam2: 0, cel: 'brilho', cor: [1, .6, .2], forca: 2, nucleo: 1 }); }
    else if (C && C.length && C.length < 9 && b.kind !== K.SLAB) { const h = Math.max(...C.map(q => q[4])), t = b.tex, k = s * 1.25;
      for (const q of C) R.box(X34.sc(X34.tr(m, ((q[0] + q[3]) / 2 - .5) * k, ((q[1] + q[4]) / 2 - h / 2) * k, ((q[2] + q[5]) / 2 - .5) * k),
      (q[3] - q[0]) * k, (q[4] - q[1]) * k, (q[5] - q[2]) * k), [1, 1, 1], forte > 9 ? .5 : 0, L, t, 1); }
    else G.itemMini(R, m, id, L, s);
    if (forte > 3) { const v = b.kind === K.TORCH ? .9 + .07 * Math.sin(G.t * 11) + .05 * Math.sin(G.t * 23) : 1;
      G.pl.push({ x: pt[0] + cam[0], y: pt[1] + cam[1] + .1, z: pt[2] + cam[2], r: 3 + forte * .55, c: [l[0] / 9 * v, l[1] / 9 * v, l[2] / 9 * v] }); }
  }

  // Holograma do bloco que vai ser colocado: a própria textura, translúcida, com fios de luz e varredura
  const HV = GL_HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; layout(location=2) in float aF; uniform mat4 uVP; uniform vec3 uOrg, uTam, uCam3; out vec3 vL; out vec2 vT; out vec3 vP; flat out int vF;
void main(){ vec3 p = uOrg + (aP + .5) * uTam; vL = (aP + .5) * uTam; vT = aT; vF = int(aF); vP = p; gl_Position = uVP * vec4(p, 1.); }`;
  const HF = GL_HEAD + `in vec3 vL; in vec2 vT; in vec3 vP; flat in int vF; out vec4 o; uniform sampler2DArray uTex; uniform vec3 uCam3, uCorH, uTam; uniform float uTempo, uForca;
void main(){ float cam = vF == 2 ? uCam3.x : vF == 3 ? uCam3.y : uCam3.z; vec4 t = texture(uTex, vec3(vT, cam)); if(t.a < .3) discard;
  vec2 q = vF < 2 ? vL.zy : vF < 4 ? vL.xz : vL.xy, s = vF < 2 ? uTam.zy : vF < 4 ? uTam.xz : uTam.xy, b = min(q, s - q); float fio = 1. - smoothstep(.0, .035, min(b.x, b.y)), halo = 1. - smoothstep(0., .22, min(b.x, b.y));
  float var = pow(.5 + .5 * sin(vP.y * 9. - uTempo * 5.), 6.) * .35; vec3 c = t.rgb * t.rgb * .85 * (.55 + .45 * uForca) + uCorH * (fio * 1.6 + halo * .28 + var * .5 + .05); o = vec4(c, .5 * uForca + fio * .5 + halo * .12); }`;
  let holo = null, holoA = null;
  function hologramas(R, s) {
    const a = holoA; if (!a) return; const gl = R.gl; if (!holo) { holo = gl.createVertexArray(); const vb = gl.createBuffer(), v = [];
      for (let f = 0; f < 6; f++) for (const k of [0, 1, 2, 0, 2, 3]) { const V = F_V[f * 4 + k];
        v.push(V.x / 16 - .5, V.y / 16 - .5, V.z / 16 - .5, V.u / 16, V.v / 16, f); }
      gl.bindVertexArray(holo); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        [[3, 0], [2, 12], [1, 20]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, o); }); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.main.f); gl.viewport(0, 0, R.w, R.h); R.liga(true); gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.disable(gl.CULL_FACE); gl.bindVertexArray(holo);
    const B = BLOCKS[a.id], L = CAIXAS[a.id] || (B.kind === K.TORCH ? [[.42, 0, .42, .58, .66, .58]] : planta(a.id)
      ? [[.1, 0, .1, .9, KIND[a.id] === K.FLAT ? .06 : .9, .9]] : [[0, 0, 0, 1, 1, 1]]), c = s.cam, e = .004;
    R.use('holograma', { uCam3: B.tex, uCorH: a.ok ? [.35, 1.1, 1.5] : [1.6, .22, .2], uTempo: s.time, uForca: a.ok ? .85 + .15 * Math.sin(s.time * 6) : .5 });
    for (const q of L) { R.set({ uOrg: [a.x + q[0] - c[0] + e, a.y + q[1] - c[1] + e, a.z + q[2] - c[2] + e],
      uTam: [q[3] - q[0] - e * 2, q[4] - q[1] - e * 2, q[5] - q[2] - e * 2] }); gl.drawArrays(gl.TRIANGLES, 0, 36); }
    gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }

  // ---------- primeira pessoa ----------
  // Usa as mãos do próprio personagem (luvas e mangas da roupa vestida), com matrizes montadas aqui, no espaço da câmera: x direita, y cima, z para trás.
  // h: punho · b: para onde aponta a lâmina (na pistola, o cano) · f: para onde aponta o antebraço, se não for o do cotovelo
  const REPOUSO = {
    espada: { D: [[.155, -.2, -.36], [-.28, .62, -.73]] }, katana: { D: [[.15, -.2, -.36], [-.3, .66, -.69]] },
      ferramenta: { D: [[.165, -.21, -.36], [-.24, .72, -.65]] }, cajado: { D: [[.17, -.22, -.38], [-.16, .8, -.58]] },
    montante: { D: [[.12, -.18, -.37], [-.26, .72, -.64]], par: -.1 }, martelo: { D: [[.12, -.2, -.38], [-.22, .72, -.66]], par: -.13 },
      lanca: { D: [[.17, -.2, -.3], [-.22, .3, -.93]], par: .2 },
    adagas: { D: [[.16, -.19, -.36], [-.22, .6, -.77]], E: [[-.16, -.19, -.36], [.22, .6, -.77]] },
      soco: { D: [[.17, -.19, -.35], [-.55, .8, .2]], E: [[-.17, -.19, -.35], [.55, .8, .2]] },
      arco: { D: [[.2, -.36, -.3], [0, 1, 0]], E: [[-.1, -.16, -.46], [.3, .93, -.1]] },
    grimorio: { D: [[.2, -.36, -.36], [-.4, .9, .1]], E: [[-.13, -.22, -.4], [.05, .9, .42]] }, pistola: { D: [[.16, -.17, -.36], [-.14, .1, -1]] },
      item: { D: [[.17, -.2, -.36], [-.1, .5, -.86]] }, nada: { D: [[.22, -.5, -.3], [-.4, .9, .1]] },
    escudo: { E: [[-.22, -.285, -.4], [.14, .98, -.1]] }, magia: { E: [[-.15, -.12, -.42], [1, 0, 0], [0, 1, 0]] } };
  const DUAS = { montante: 1, martelo: 1, lanca: 1 }, CE = Math.cos, SE = Math.sin,
    novoVM = lado => ({ lado, d: [0, -.3, 0], b: null, b0: null, h: [0, 0, 0] });
  const VM = { D: novoVM('D'), E: novoVM('E'), id: null, troca: 1, bx: 0, by: 0, lag: 0, lagP: 0, yaw: 0, pitch: 0, t: 0, C: null };
    Player.REPOUSO = REPOUSO; Player.VM = VM;
  const n3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; },
    mis3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], tira3 = (a, b) => { const d = X34.dot(a, b);
    return n3([a[0] - b[0] * d, a[1] - b[1] * d, a[2] - b[2] * d]); };
  // Quadros-chave: [k, deslocamento da mão, direção da lâmina]. null = repouso
  function quadroFP(L, k, b0) { let i = 0; while (i < L.length - 2 && k >= L[i + 1][0]) i++; const A = L[i], B = L[i + 1], u = smooth(A[0], B[0], k),
    z = [0, 0, 0]; return { d: mis3(A[1] || z, B[1] || z, u), b: n3(mis3(A[2] || b0, B[2] || b0, u)) }; }
  // Corte no plano do rastro (Fx.corte): inclinação g, sentido s. A mão cruza a tela e a lâmina vai de trás para a frente e termina do outro lado
  const corteFP = (g, s, f = 1) => { const x = CE(g) * s, y = SE(g) * s, c = [-.05, .1, -.06];
    const ini = [[c[0] - x * .17 * f, c[1] - y * .13 * f, .02], [-x * .6, .8 - y * .3, .25 + Math.abs(y) * .35]],
    fim = [[c[0] + x * .22 * f, c[1] + y * .2 * f, -.12], [x * .98, y * .8 + .06, -.42]];
    return [[0, null, null], [.2, ...ini], [.27, ...ini], [.35, [c[0] - x * .03, c[1] + .01, -.18 * f], [x * .1, .38, -.92]], [.46, ...fim],
      [.6, ...fim], [1, null, null]]; };
  const estocaFP = f => { const i = [[.05, .02, .13], [-.12, .1, -1]], g = [[-.12, .09, -.3 * f], [-.1, .06, -1]];
    return [[0, null, null], [.2, ...i], [.27, ...i], [.38, ...g], [.5, ...g], [1, null, null]]; };
  const BATE_FP = [[0, null, null], [.32, [.02, .1, .06], [.15, .9, .45]], [.5, [-.1, .03, -.15], [-.16, -.1, -1]],
    [.6, [-.1, .03, -.15], [-.16, -.1, -1]], [1, null, null]], MAGO_FP = [[0, null, null], [.24, [.05, .08, .06], [.3, .9, .3]],
    [.4, [-.08, .06, -.16], [-.14, .42, -.9]], [.6, [-.08, .06, -.16], [-.14, .42, -.9]], [1, null, null]];
  function alvoFP(P, v, cl, it) {
    const C = combate(), a = C && C.golpeando, E = v.lado === 'E', b0 = v.b0 || [0, .6, -.8], ac = P.acao, out = { d: [0, 0, 0], b: b0 },
      esc = P.maos.E === 'escudo'; if (P.guardada && /^(nada|escala|planador)$/.test(P.anim.mov) || P.rola) { out.d = [0, -.34, .05]; return out; }
    if (P.esq) { out.d = [0, -.1, .06]; return out; } if (P.conjurando && ac && !ac.golpe) { const k = ac.k || 0;
      if (E) { const q = smooth(0, .3, k) * (1 - smooth(.75, 1, k)), e = smooth(.36, .44, k);
      return { d: [.02, -.36 + q * (.4 + e * .03), .06 - e * .12], b: b0 }; } return cl === 'cajado' &&
      !E ? quadroFP([[0, null, null], [.3, [-.02, .14, 0], [-.05, 1, .05]], [.4, [-.08, .08, -.14], [-.1, .5, -.85]],
      [.7, [-.08, .08, -.14], [-.1, .5, -.85]], [1, null, null]], k, b0) : out; }
    if (C && C.bloqueio) { const r = P.recuo > 0 ? .07 : 0; if (E) return esc ? { d: [.12, .155, -.02 + r], b: n3([-.04, 1, -.06]) }
      : { d: cl === 'adagas' ? [.13, .1, r] : [0, 0, 0], b: cl === 'adagas' ? n3([.75, .55, -.35]) : b0 };
      if (esc) return { d: [.05, -.04, .08], b: b0 }; return { d: [-.13, .09, r], b: n3(cl === 'adagas' ? [-.75, .6, -.35] : [-.9, .42, -.15]) }; }
    if (a) { const g = a.g, cx = g.cx && g.cx[E && g.cx[1] ? 1 : 0], k = a.k;
      if (a.tipo === 'queda') return a.bateu === undefined ? { d: [-.06, .2, -.12], b: n3([-.1, -.7, -.7]) }
      : { d: [-.06, -.02 - a.bateu * .2, -.12], b: n3([-.1, -.35, -.95]) };
      if (cl === 'pistola') { const r = Math.max(0, 1 - Math.max(0, k - .36) * 4) * (k > .36 ? 1 : 0);
        return { d: [P.mira3 ? -.15 : -.05, .05 + r * .03, r * .1], b: n3([-.06, .05 + r * .5, -1]) }; }
      if (cl === 'cajado') return quadroFP(MAGO_FP, k, b0); if (cl === 'grimorio') return E ? { d: [0, .02 * Math.sin(k * 3.1), 0], b: b0 }
        : quadroFP([[0, null, null], [.24, [.03, .16, .06], null], [.4, [-.12, .28, -.14], null], [.6, [-.12, .28, -.14], null], [1, null, null]], k, b0);
      if (cl === 'soco' || cl === 'adagas') { const par = g.ac === 'golpe2', so = cl === 'soco' || g.fura;
        if (g.ac === 'golpe3' && cx && cl === 'adagas') return quadroFP(corteFP(cx.g, cx.s, .8), k, b0);
        if (so && g.ac !== 'giro') return E === par || g.ac === 'golpe3'
        ? quadroFP(estocaFP(cl === 'soco' ? 1.15 : 1).map(q => [q[0], q[1] && [E ? -q[1][0] : q[1][0], q[1][1], q[1][2]],
        cl === 'soco' ? null : q[2] && [E ? .1 : -.1, q[2][1], -1]]), k, b0) : out; if (cx && E) return quadroFP(corteFP(-cx.g, -cx.s, .7), k, b0); }
      else if (E && esc && a.cl === 'soco') return g.ac === 'golpe1' ? out : quadroFP([[0, null, null], [.24, [-.02, .06, .1], [.1, .98, .2]],
        [.4, [.13, .17, -.16], [-.05, .97, -.25]], [.55, [.13, .17, -.16], [-.05, .97, -.25]], [1, null, null]], k, b0);
        else if (E) return { d: [-.03, -.08 * Math.sin(k * 3.1), .03], b: b0 };
        if (g.vezes && k > (g.jan ? g.jan[0] : .3) && k < g.jan[1]) { const w = (k - g.jan[0]) / (g.jan[1] - g.jan[0]) * g.vezes, i = Math.floor(w),
        q = corteFP(.15 * (i & 1 ? 1 : -1), i & 1 ? 1 : -1, .9); return quadroFP(q, .27 + (w - i) * .19, b0); }
      return quadroFP(g.fura && !g.cx || !cx ? estocaFP(g.fura || 1) : corteFP(cx.g, cx.s, DUAS[cl] ? .85 : 1), k, b0); }
    if (C && C.carga > 0) { const q = Math.min(1, C.carga * 4), g = (C.golpes[cl === 'ferramenta' ? 'espada' : cl] || {}).carga,
      cx = g && g.cx && g.cx[0], w = cx ? corteFP(cx.g, cx.s) : estocaFP(1), t = P.G.t; if (E && cl !== 'adagas') return out;
      const z = w[1], j = Math.sin(t * 60) * .004 * C.carga;
      return { d: [z[1][0] * q + j, z[1][1] * q + Math.sin(t * 47) * .004 * C.carga, z[1][2] * q], b: n3(mis3(b0, z[2], q)) }; }
    if (cl === 'arco' && E) { const q = ac && ac.nome === 'arco' && ac.k < .7 ? 1 : 0;
      return { d: [.075 * q, .095 * q, -.03 * q], b: q ? n3([.34, .93, -.06]) : b0 }; }
    if (cl === 'pistola') { if (P.recarrega > 0) { const t = P.G.t;
      return { d: [-.05, -.02 + Math.sin(t * 16) * .012, .04], b: n3([-.45, .8, -.45]) }; } return P.mira3 ? { d: [-.155, .06, -.02],
      b: n3([-.01, .02, -1]) } : { d: [-.02, .02, 0], b: n3([-.16, .1, -1]) }; }
    if (E) return out; if (P.tComer > .12) { const k = Math.sin(Math.min(1, (P.tComer - .12) / .5) * Math.PI);
      return { d: [-.17 * k, .11 * k, .1 * k], b: b0 }; } if (P.poe > 0) { const k = Math.sin(clamp(1 - P.poe / .22, 0, 1) * Math.PI);
      return { d: [-.06 * k, .05 * k, -.16 * k], b: b0 }; }
    if (P.minera > 0) return cl === 'item' || cl === 'nada' ? quadroFP([[0, null, null], [.3, [.02, .02, .06], null], [.5, [-.1, .1, -.2], null],
      [1, null, null]], P.mk, b0) : quadroFP(BATE_FP, P.mk, b0); if (P.gesto) { const k = Math.sin(clamp(P.gesto.t / P.gesto.dur, 0, 1) * Math.PI);
      return { d: [-.08 * k, .06 * k, -.18 * k], b: b0 }; }
    if (P.corre && P.was) out.d = [.01, -.03, .03]; return out;
  }
  // Mão e antebraço de um lado. O antebraço vai do punho a um cotovelo fora da tela, então a manga nunca aparece cortada
  function bracoFP(p, s, h, b, k, cano, f) {
    const L = p.m.ossos, E = s === 'E', q = E ? -1 : 1, iM = p.i('mao' + s), iA = p.i('antebraco' + s), iB = p.i('braco' + s), iD = p.i('dedos' + s),
      pm = L[iM].p, cot = [h[0] * .6 + q * .2, h[1] * .45 - .4, Math.min(-.02, h[2] * .3 + .06)],
      Y = n3([cot[0] - h[0], cot[1] - h[1], cot[2] - h[2]]), F = f || [-Y[0], -Y[1], -Y[2]];
    let my, mz; if (cano) { my = [-b[0], -b[1], -b[2]]; const u = tira3([q * -.12, 1, 0], b); mz = [-u[0], -u[1], -u[2]];
      } else { mz = [-b[0], -b[1], -b[2]]; const u = tira3(F, b); my = [-u[0], -u[1], -u[2]]; } const mx = X34.crz(my, mz), ax = tira3(mx, Y),
      az = X34.crz(ax, Y), ys = k * 2.1;
    poeOsso(p, iM, mx, my, mz, k, k, k, pm, h); poeOsso(p, iA, ax, Y, az, k, ys, k, pm, h); const o = L[iB].p;
      poeOsso(p, iB, ax, Y, az, 1e-4, 1e-4, 1e-4, o, [h[0] + Y[0] * .8, h[1] + Y[1] * .8, h[2] + Y[2] * .8]);
    const j = iD * 3, c = L[iD].p; let w = X34.tr(p.W[iM], c[0] + p.D[j], c[1] + p.D[j + 1], c[2] + p.D[j + 2]);
      w = X34.tr(X34.rz(X34.rx(X34.ry(w, p.R[j + 1]), p.R[j]), p.R[j + 2]), -c[0], -c[1], -c[2]);
      for (let i = 0; i < 12; i++) p.mats[iD * 12 + i] = p.W[iD][i] = w[i];
  }
  // Grava a matriz do osso: colunas x, y, z (câmera) com escala, e o pivô do modelo levado ao ponto h; depois gira tudo para o mundo
  function poeOsso(p, i, X, Y, Z, sx, sy, sz, piv, h) {
    const C = VM.C, w = p.W[i], t = [0, 1, 2].map(r => h[r] - X[r] * sx * piv[0] - Y[r] * sy * piv[1] - Z[r] * sz * piv[2]);
      for (let r = 0; r < 3; r++) { const c = C[r], o = r * 4; w[o] = (c[0] * X[0] + c[1] * X[1] + c[2] * X[2]) * sx;
      w[o + 1] = (c[0] * Y[0] + c[1] * Y[1] + c[2] * Y[2]) * sy; w[o + 2] = (c[0] * Z[0] + c[1] * Z[1] + c[2] * Z[2]) * sz;
      w[o + 3] = c[0] * t[0] + c[1] * t[1] + c[2] * t[2]; }
    for (let j = 0; j < 12; j++) p.mats[i * 12 + j] = w[j];
  }
  const mundoFP = v => VM.C.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  // Leva a mão do lado v até a pose pedida para este instante
  function moveFP(P, v, cl, dt) {
    const r = (REPOUSO[cl] || REPOUSO.item)[v.lado] || REPOUSO.nada.D, b0 = n3(r[1]); if (v.cl !== cl) { v.cl = cl; v.b = b0.slice(); } v.b0 = b0;
      const al = alvoFP(P, v, cl), ra = 1 - Math.exp(-dt * (Combate.golpeando || P.minera > 0 ? 48 : 17)), tr = (1 - VM.troca) ** 2 * -.3;
    for (let i = 0; i < 3; i++) { v.d[i] += (al.d[i] - v.d[i]) * ra; v.b[i] += (al.b[i] - v.b[i]) * ra; } v.B = n3(v.b);
      const y = SE(P.G.t * 1.6) * .002; v.h[0] = r[0][0] + v.d[0] + VM.bx;
      v.h[1] = r[0][1] + v.d[1] + VM.by + tr + y - (cl === 'escudo' && !Combate.emLuta && !Combate.golpeando ? .06 : 0); v.h[2] = r[0][2] + v.d[2];
      v.f = r[2];
  }
  // braços: [[lado, punho, lâmina, cano?, antebraço?], ...]. Só quatro ossos por braço são calculados; o resto do corpo fica encolhido num ponto
  function desenhaFP(G, R, cam, L, v, cl, arma, bracos) {
    const P = G.player, V = VM.V, k = Personagem.escala(V) * .46, m = R.malha(VM.malha); let p = v.p;
      if (!p || p.m !== m) { p = v.p = new Personagem.PoseH(m); p.lados = ''; } const lados = bracos.map(q => q[0]).join('');
    if (p.lados !== lados) { p.lados = lados; for (let i = 0; i < p.n; i++) { const w = p.W[i]; w.fill(0); w[7] = -3; p.mats.set(w, i * 12); } }
    for (const q of bracos) { p.R[p.i('dedos' + q[0]) * 3 + 2] = (q[0] === 'D' ? -1 : 1) * (q[5] === false ? .3 : 1.45);
      bracoFP(p, q[0], q[1], q[2], k, q[3], q[4]); } R.desenha(m, p.mats, { luz: L, pal: Personagem.paleta(V), traco: .8, sombra: false });
      v.lamina = null;
    if (arma) { const ac = P.acao; Armas.prende(R, p, cl === 'arco' || cl === 'grimorio' ? 'maoE' : 'mao' + v.lado, arma, L,
      { alfa: 1, traco: .8, sombra: false, aberto: 1, t: G.t, puxa: cl === 'arco' && ac && ac.nome === 'arco' ? ac.k : undefined });
      const la = Armas.lamina(arma), W = Armas.ultima; if (la && W) { const o = X34.pt(W, la[0]), q = X34.pt(W, la[1]);
      v.lamina = { base: [o[0] + cam[0], o[1] + cam[1], o[2] + cam[2]], ponta: [q[0] + cam[0], q[1] + cam[1], q[2] + cam[2]] }; } }
    return p;
  }
  // O escudo vestido, visto por trás: b é o alto dele e a face olha para a frente
  function escudoFP(G, R, L, v) {
    const P = G.player, q = P.equip.escudo, ch = Armas.malha(q && q.k || 'escudo'); if (!ch) return; const b = v.B, N = tira3([-.22, .08, -1], b),
      X = X34.crz(b, N), c = [v.h[0] + N[0] * .05, v.h[1] + .03 + N[1] * .05, v.h[2] + N[2] * .05], s = .5, C = VM.C, o = mundoFP(c);
    for (let r = 0; r < 3; r++) { const w = C[r]; CM[r * 4] = X34.dot(w, X) * s; CM[r * 4 + 1] = X34.dot(w, b) * s; CM[r * 4 + 2] = X34.dot(w, N) * s;
      CM[r * 4 + 3] = o[r]; } R.desenha(R.malha(ch), CM, { luz: L, traco: .7, sombra: false }); return n3([-X[0], -X[1], -X[2]]);
  }
  function maos(G, R, cam, L) {
    const P = G.player; if (G.cam3 || G.state === 'titulo' || P.morto || P.oculto || Math.abs(cam[0] - P.x) + Math.abs(cam[2] - P.z) > .8 ||
      typeof Personagem === 'undefined' || document.body.classList.contains('semhud') && G.state !== 'jogo') { VM.id = null; return; }
    const s = P.item, it = s && s.id >= 256 ? ITEMS[s.id] : null, dt = clamp(G.t - VM.t, 0, .05); VM.t = G.t; const id = s ? s.id : -1;
      if (id !== VM.id) { VM.id = id; VM.troca = 0; VM.D.cl = VM.E.cl = null; } VM.troca = Math.min(1, VM.troca + dt * 4.2);
    const f = P.andou * (P.corre ? 1.35 : 1.75), bk = P.was ? clamp(P.spd / 7, 0, 1) : 0, su = Math.min(1, dt * 14);
      VM.bx += (SE(f) * bk * .022 - clamp(P.cc.vy * .004, -.03, .03) - VM.bx) * su;
      VM.by += (-Math.abs(CE(f)) * bk * .026 - P.seco * .05 + clamp(P.vy * -.003, -.03, .05) - VM.by) * su;
    const vy = dt > 0 ? angDif(P.yaw, VM.yaw) / dt : 0, vp = dt > 0 ? (P.pitch - VM.pitch) / dt : 0; VM.yaw = P.yaw; VM.pitch = P.pitch;
      VM.lag += (clamp(-vy * .012, -.09, .09) - VM.lag) * su; VM.lagP += (clamp(-vp * .012, -.07, .07) - VM.lagP) * su;
    const cl = !it ? s ? 'item' : 'nada' : it.tipo === 'arma' ? it.classe : it.tool ? 'ferramenta' : 'item', luta = cl === 'nada' && combate() &&
      (Combate.golpeando || Combate.emLuta), K = it ? it.key : null, clD = luta ? 'soco' : cl; const esc = P.maos.E === 'escudo';
    const yw = P.yaw + P.cc.y * .4 + VM.lag, pt = P.pitch + P.cc.p * .4 + VM.lagP, cy = CE(yw), sy = SE(yw), cp = CE(pt), sp = SE(pt);
      VM.C = [[cy, sy * sp, sy * cp], [0, cp, -sp], [-sy, cy * sp, cy * cp]];
    const V = Personagem.visualJogador(P); if (VM.V !== V || VM.rev !== V.rev) { VM.V = V; VM.rev = V.rev; VM.malha = Personagem.malha(V); }
    const magia = P.conjurando && P.acao && !P.acao.golpe && !DUAS[cl] && cl !== 'cajado' && cl !== 'arco', dir = VM.D, esq = VM.E;
      moveFP(P, dir, clD, dt); let p; const cE = magia ? 'magia' : esc ? 'escudo' : clD;
    if (cl === 'arco') { moveFP(P, esq, 'arco', dt); const ac = P.acao, k = ac && ac.nome === 'arco' ? ac.k : 0, u = smooth(.13, .375, k), H = esq.h,
      solto = k > .4; if (k > .12 && !solto) { const g = [H[0] + .05, H[1] + .005, H[2] + .02];
      dir.h = mis3(dir.h, mis3([g[0] + .02, g[1] - .03, g[2] + .1], [.085, -.115, -.17], u), smooth(.12, .16, k)); }
      p = desenhaFP(G, R, cam, L, dir, cl, K, [['E', H, esq.B], ['D', dir.h, k > .12 ? n3([-.1, 1, .1]) : dir.B, false, undefined, k > .12 && k < .4]]); }
    else { const L2 = [['D', dir.h, dir.B, cl === 'pistola', undefined, clD === 'soco' || cl !== 'nada' && cl !== 'grimorio' && !(s && s.id < 256)]],
      par = REPOUSO[clD] && REPOUSO[clD].par; if (par && !(esc && cl === 'lanca') &&
      !magia) L2.push(['E', [0, 1, 2].map(i => dir.h[i] + dir.B[i] * par - (i ? 0 : .012)), dir.B]);
      p = desenhaFP(G, R, cam, L, dir, cl, cl === 'grimorio' ? null : K, L2); }
    P.lamina = dir.lamina;
    if (cl !== 'arco' && !(DUAS[cl] && !(esc && cl === 'lanca')) && (magia || esc || REPOUSO[clD] && REPOUSO[clD].E)) { moveFP(P, esq, cE, dt);
      const pega = cE === 'escudo' ? escudoFP(G, R, L, esq) : esq.B;
      if (pega) desenhaFP(G, R, cam, L, esq, cE, cE === 'adagas' || cE === 'grimorio' ? K : null, [['E', esq.h, pega, false, esq.f, !magia]]); }
    if (p && s && s.id < 256) { const o = p.m.ossos[p.i('maoD')].p; const m = p.matriz('maoD');
      seguraBloco(G, R, cam, L, s.id, X34.ry(X34.tr(m, o[0] - .01, o[1] - .16, o[2] - .05), .6), .2 * .46, X34.pt(m, [o[0] - .02, o[1] - .06, o[2]]),
      .46); }
  }

  Reg.programas.push(() => [[HV, HF], [SH.modV, AF]]);
  Reg.sistema.push({ nome: 'jogador', ordem: 46,
    inicia(G) { G.R.P.holograma = G.R.prog(HV, HF); G.R.P.aura = G.R.prog(SH.modV, AF); G.R.ganchos.fx.push(hologramas, auras);
      addEventListener('mouseup', e => { if (e.button === 2) G.player.soltou = true; }); },
    novo() { ECO.length = 0; },
    // W duas vezes: corre
    tecla(G, k) { if (G.state !== 'jogo' || k !== 'KeyW') return; const n = performance.now(); if (n - (this.w || 0) < 260) G.player.sprint = true;
      this.w = n; },
    atualiza(G, dt) { if (G.state !== 'titulo') corpo(G, dt * G.player.ritmo); },
    desenha(G, R, cam, L) {
      const P = G.player; holoA = null; P.luzMao = 0; if (G.state === 'titulo' || !G.ready) return; armaCaida(G, R, cam, L); ecos(G, R, cam);
        planador(G, R, cam, L); blocoNaMao(G, R, cam, L); maos(G, R, cam, L);
      if (G.state === 'jogo' && P.item && P.item.id < 256 && !P.acao && !document.body.classList.contains('semhud')) holoA = P.alvoBloco();
    } });
  // Quem joga em primeira pessoa ainda precisa se ver nas conversas, nas cenas e na derrota: ali a câmera sai do olho
  let foraDoOlho = false;
  Reg.sistema.push({ nome: 'corpo-em-cena', ordem: 39, desenha(G, R, cam) { const P = G.player;
    if (G.cam3 || G.state === 'titulo' || Math.hypot(cam[0] - P.x, cam[1] - P.y - P.eye, cam[2] - P.z) < 1) return; foraDoOlho = true; G.cam3 = 1; } });
  Reg.sistema.push({ nome: 'corpo-em-cena-fim', ordem: 41, desenha(G) { if (foraDoOlho) { foraDoOlho = false; G.cam3 = 0; } } });
  // Na derrota o tempo escorre e a câmera (cenas.js parte de P.yaw + 0,4) recebe o lado mais aberto em volta do corpo
  Bus.on('jogador-morreu', () => { const C = combate(), G = window.VEU, P = G && G.player; if (C && C.para) C.para(.75, .3, 'final'); if (!P) return;
    let m = -1, a = P.yaw + .4;
    for (const g of [0, .7, -.7, 1.4, -1.4, 2.2, -2.2, 3.1]) { let l = 6;
      for (const y of [.5, 1.3]) { const h = G.world.ray(P.x, P.y + y, P.z, Math.sin(P.yaw + .4 + g), y * .3, Math.cos(P.yaw + .4 + g), 6, true);
      if (h) l = Math.min(l, h.t); } if (l > m + .8) { m = l; a = P.yaw + .4 + g; } } P.yaw = a - .4; });
  Reg.sistema.push({ nome: 'camera-jogador', ordem: 98, camera });
  return Player;
})();
