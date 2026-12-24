// Isekai Sandbox — veículos e montarias: moto a vapor, grifo, dragão, aeronave e autômato. Pilotagem, câmera, armas, convés e dorso da baleia.
'use strict';
/* COMO USAR
   Veiculos.atual            { chave, nome, ent, vel, max, combustivel 0..1, altura, modo, dica } de quem está pilotando, ou null
   Veiculos.bordo            aeronave em cujo convés o jogador anda (sem estar no timão), ou null
   Veiculos.chama(chave)     traz (com chegada animada) e monta; sem chave usa o último
   Veiculos.monta(ent)       monta um veículo que já está no mundo · Veiculos.desce() desmonta
   Veiculos.libera(chave)    passa a ser do jogador · Veiculos.liberado(chave)
   Veiculos.roda()           abre a roda de escolha (segurar B)
   Itens com o campo `veiculo` liberam ao entrar na mochila. Marcas 'veiculo' viram montarias emprestadas; marcas 'doca' recebem a aeronave.
   Teclas pilotando: WASD, Espaço, C, Shift, Q, botões do mouse, E desce, B desmonta (no ar: salta; alto e sem planador, pede B de novo). V troca a câmera.
   Dicas de comando ficam numa faixa acima da barra rápida e somem uma a uma depois de usadas (AULAS); o progresso é salvo em V.dicas.
   Enquanto há piloto, G.inter é deste arquivo: só aparece quando E tem um uso especial (atracar, pousar na baleia) ou quando se joga no toque. */
const Veiculos = (() => {
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, hyp = Math.hypot, sm = smooth, chao_ = Math.floor;
  const TETO = 330, temFx = () => typeof Fx !== 'undefined';
  const pers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k)), sinal = v => v < 0 ? -1 : v > 0 ? 1 : 0;
  const un = X34.un, dot = X34.dot, crz = X34.crz;
  let G = null;
  const V = { atual: null, bordo: null, ent: null, ents: [], liberados: new Set(), ultimo: null, variante: 'fogo', marc: new Map(), dicas: {}, dt: .016 };
  let info_ = null; Object.defineProperty(V, 'atual', { enumerable: true, get: () => G && G.state === 'titulo' ? null : info_, set: v => { info_ = v; } });
  const cam_ = [0, 0, 0];                             // câmera do último quadro desenhado: pontos de pose são relativos a ela
  const toca = (n, e, v = 1, p = 1) => { try { G.snd && G.snd.play && G.snd.play(n, { x: e.x, y: e.y, z: e.z, v, p }); } catch (x) {} };
  const noJogo = () => G.state === 'jogo';
  const pisa = (e, v) => { const b = G.world.em(e.x, e.y - .2, e.z), m = b > 0 && BLOCKS[b].snd || 'terra';
    toca('passo_' + m, e, v, .72 + Math.random() * .1); };

  // ==================================================== colisão ====================================================
  const FOLHA = { n: 0, x: 0, y: 0, z: 0 };           // copas não barram veículos: cedem, e o piloto ouve e vê as folhas
  function bate(x, y, z, w, h) {
    const W = G.world;
    for (let Y = chao_(y) - 1; Y <= chao_(y + h - 1e-4); Y++) for (let Z = chao_(z - w); Z <= chao_(z + w); Z++) for (let X = chao_(x - w);
      X <= chao_(x + w); X++) {
      const b = W.get(X, Y, Z); if (b === 0) continue; if (b < 0) { if (Y >= y - .01) return true; continue; } if (!SOLID[b]) continue;
      if (FOFO[b]) { if (Y >= y - .5) { FOLHA.n++; FOLHA.x = X + .5; FOLHA.y = Y + .5; FOLHA.z = Z + .5; } continue; }
      const C = CAIXAS[b]; if (!C) { if (y < Y + 1 - 1e-4 && y + h > Y) return true; continue; }
      for (const q of C) if (x + w > X + q[0] && x - w < X + q[3] && z + w > Z + q[2] && z - w < Z + q[5] && y + h > Y + q[1] &&
          y < Y + q[4] - 1e-4) return true;
    }
    return false;
  }
  const CASCO = { hit: bate }, move = (o, dt) => World.prototype.move.call(CASCO, o, dt);
  const liq = (x, y, z) => { const b = G.world.em(x, y, z); return b > 0 ? LIQ[b] : 0; };
  // ponto dentro de matéria (respeita rampas, escadas e meios-blocos); sem chunk conta como livre
  function cheio(x, y, z) {
    const X = chao_(x), Y = chao_(y), Z = chao_(z), b = G.world.get(X, Y, Z); if (b <= 0 || !SOLID[b] || FOFO[b]) return false; const C = CAIXAS[b];
    if (!C) return true;
    const a = x - X, c = y - Y, d = z - Z; for (const q of C) if (a >= q[0] && a <= q[3] && c >= q[1] && c <= q[4] && d >= q[2] &&
        d <= q[5]) return true; return false;
  }
  // superfície mais alta até y, procurando `alc` blocos para baixo. null = nada ali. agua: a flor da água também serve
  function piso(x, y, z, alc = 4, agua = false) {
    const W = G.world, X = chao_(x), Z = chao_(z);
    for (let Y = Math.min(chao_(y), CH - 1), f = Math.max(0, chao_(y - alc)); Y >= f; Y--) {
      const b = W.get(X, Y, Z); if (b < 0) return null; if (b === 0) continue; if (agua && LIQ[b]) return Math.min(y, Y + .88);
      if (!SOLID[b] || FOFO[b]) continue;
      const C = CAIXAS[b]; if (!C) { if (Y + 1 <= y + .01) return Y + 1; continue; } let t = null; const a = x - X, d = z - Z;
      for (const q of C) if (a >= q[0] && a <= q[3] && d >= q[2] && d <= q[5] && Y + q[4] <= y + .01 && (t === null || Y + q[4] > t)) t = Y + q[4];
      if (t !== null) return t;
    }
    return null;
  }
  const altura = e => { const p = piso(e.x, e.y + .3, e.z, 260, true); return p === null ? e.y : Math.max(0, e.y - p); };
  // local do veículo (x à direita, z para trás) → mundo, só com a guinada
  const paraMundo = (e, x, y, z) => { const c = cos(e.yaw), s = sin(e.yaw); return [e.x + x * c + z * s, e.y + y, e.z - x * s + z * c]; };
  const paraLocal = (e, x, y, z) => { const c = cos(e.yaw), s = sin(e.yaw), a = x - e.x, b = z - e.z; return [a * c - b * s, y - e.y, a * s + b * c]; };
  const temChunk = (x, z) => !!G.world.chunk(chao_(x), chao_(z));
  // Até onde o mundo já chegou na direção do movimento: quem corre mais que a carga de chunks é freado antes do vazio
  function freioDoMundo(e, dt) {
    const p = e.pil, v = hyp(e.vx, e.vz), a = v > 3 ? Math.atan2(-e.vx, -e.vz) : e.yaw, dx = -sin(a), dz = -cos(a); let d = 12;
    for (; d < 128; d += 12) { const k = (d / 12 & 1 ? 1 : -1) * d * .16; if (!temChunk(e.x + dx * d + dz * k, e.z + dz * d - dx * k)) break; }
    p.livre = d; const lim = d >= 128 ? 99 : Math.max(2, (d - 14) * .55);
    p.gov = p.gov === undefined ? lim : pers(p.gov, lim, lim < p.gov ? 5 : 1.5, dt); return p.gov;
  }
  // Inimigos a que os veículos ferem (bicho manso não leva fogo de dragão por engano)
  const alvoBom = q => !q.pil && !q.morto && !q.def.intocavel && (q.time === 'monstro' || q.time === 'chefe' || (q.time === 'neutro' && q.alvo === G.player));
  const dano = (base, elem, alvo) => { const n = typeof RPG !== 'undefined' && RPG.dano ? RPG.dano(G.player, base, elem, { alvo }) : base;
    return +n || base; };
  function fereArea(x, y, z, r, base, elem, emp = 8, sobe = 4) {
    const L = G.ents.perto(x, y, z, r, alvoBom);
    for (const q of L) { const dx = q.x - x, dz = q.z - z, d = hyp(dx, dz) || 1;
      G.ents.fere(q, { dano: dano(base, elem, q), elem, de: G.player, kx: dx / d * emp, kz: dz / d * emp, ky: sobe, tipo: 'veiculo' }); }
    return L.length;
  }
  const corChao = (x, y, z) => { const b = G.world.em(x, y - .3, z), c = b > 0 && BLOCKS[b] ? BLOCKS[b].col : [200, 190, 170];
    return c.map(v => .42 + v / 255 * .55); };
  const poeira = (x, y, z, n, esc) => { if (temFx()) Fx.solta('poeira', x, y, z, { n, esc, cor: corChao(x, y, z) }); };
  // Para onde o jogador mira: raio da câmera contra o mundo e os bichos
  function mira(max = 90, alem = 1.5) {              // `alem`: ignora o que está entre a câmera e o veículo
    const e = V.ent, d = G.camDir, c0 = G.cam0,
      t0 = Math.max(0, (e.x - c0[0]) * d[0] + (e.y + e.h * .6 - c0[1]) * d[1] + (e.z - c0[2]) * d[2] + alem),
      c = [c0[0] + d[0] * t0, c0[1] + d[1] * t0, c0[2] + d[2] * t0];
    const h = G.world.ray(c[0], c[1], c[2], d[0], d[1], d[2], max, true), q = G.ents.raio(c[0], c[1], c[2], d, h ? h.t : max, alvoBom),
      t = q ? q.t + .5 : h ? h.t : max; return { p: [c[0] + d[0] * t, c[1] + d[1] * t, c[2] + d[2] * t], e: q && q.e, t };
  }

  // ==================================================== fichas ====================================================
  // cam: { d distância, dv a mais na velocidade máxima, h altura do pivô, ombro, fov a mais, pitch de descanso }
  const FICHA = {
    moto_vapor: { nome: 'Moto a vapor', item: 'chave_moto', desc: 'Derrapa segurando Espaço na curva: solte para o turbo. Shift queima a pressão.',
        raio: 4.2, h: 1.5, w: .45,
      max: 25, chao: 1, cam: { d: 4.9, dv: 1.2, h: 1.5, fov: 17, pitch: -.19, lag: .028 }, pes: [[.3, .5, .1], [-.3, .5, .1]], ossoMao: 'garfo',
        onde: 'Engrena e Safira emprestam as suas.',
      dica: 'WASD guia · Espaço na curva derrapa · Shift turbo · E desce', pilota: pilotaMoto },
    grifo: { nome: 'Grifo', item: 'apito_grifo', desc: 'Galopa, decola com Espaço e mergulha com C. Quem mergulha ganha velocidade.', raio: 5, h: 2.2,
        w: .7, max: 27, alado: 1,
      voo: { plana: 14, cruz: 23, turbo: 33, maxM: 46, giro: 2.5, ace: 1.3, peso: 15, sobe: 10.5, ader: 4.2, arf: 3.4, bate: 1 },
        solo: { trote: 6.2, galope: 13.5, giro: 5.5 },
      cam: { d: 7.8, dv: 3, h: 3.7, fov: 18, pitch: -.18 }, maos: [[.1, 2.24, -.56], [-.1, 2.24, -.56]], pes: [[.42, 1.02, -.02], [-.42, 1.02, -.02]],
        ossoMao: 'peito',
      onde: 'Há um estábulo ao sul de Alvorada.', dica: 'Mouse aponta o voo · W bate asas · Espaço sobe · C mergulha · E pousa', pilota: pilotaAlado },
    dragao: { nome: 'Dragão', item: 'sino_dragao', desc: 'Botão esquerdo sopra; o direito faz um rasante que varre o chão.', raio: 8, h: 3.3, w: 1.35,
        max: 34, alado: 1,
      voo: { plana: 17, cruz: 28, turbo: 40, maxM: 52, giro: 1.65, ace: .95, peso: 14, sobe: 11, ader: 2.8, arf: 2.2, bate: 2.4 },
        solo: { trote: 5, galope: 10, giro: 2.6 },
      cam: { d: 15, dv: 5, h: 7.4, fov: 18, pitch: -.2 }, assento: [0, 3.52, -.93], maos: [[.16, 3.86, -1.55], [-.16, 3.86, -1.55]],
        pes: [[.62, 2.75, -1.0], [-.62, 2.75, -1.0]],
      ossoMao: 'peito', onde: 'O Sino do dragão atende a poucos.', dica: 'Esquerdo sopra · Direito rasante · Espaço sobe · C mergulha · E pousa',
        pilota: pilotaAlado },
    aeronave: { nome: 'Aeronave', item: 'chave_aeronave', desc: 'Leva o grupo inteiro. Saia do timão com E e ande pelo convés em pleno voo.',
        raio: 12, h: 4.6, w: 2.4, max: 15, depe: 1,
      cam: { d: 29, dv: 6, h: 9, ombro: 6, fov: 9, pitch: -.24 }, ossoMao: 'timao', onde: 'Atraca nas docas de Engrena e Zéfira.',
      dica: 'W/S marcha · A/D leme · Espaço e C altura · Clique dispara · E larga o timão', pilota: pilotaNave },
    mecha: { nome: 'Autômato pilotável', item: 'chave_mecha', desc: 'Garra no botão esquerdo, canhão no direito e salto a vapor com Espaço.',
        raio: 5.5, h: 4.3, w: 1, max: 10.5, chao: 1,
      cam: { d: 7.6, dv: 1.6, h: 4.5, ombro: 1.5, fov: 8, pitch: -.14 }, maos: [[.4, 3.58, -.36], [-.4, 3.58, -.36]],
        pes: [[.2, 2.98, -.52], [-.2, 2.98, -.52]], ossoMao: 'corpo',
      onde: 'A oficina de Octávia, em Engrena, tem um.', dica: 'Esquerdo garra · Direito canhão · Espaço salta · C pisão · E desce', pilota: pilotaMecha },
  };
  const ORDEM = ['moto_vapor', 'grifo', 'dragao', 'aeronave', 'mecha'];
  for (const k in FICHA) { FICHA[k].chave = k; Reg.veiculo[k] = FICHA[k]; }
  const ficha = e => e.pil.f;

  // ==================================================== entidades ====================================================
  function cria(chave, x, y, z, yaw = 0, o = {}) {
    const base = Reg.bicho[chave], f = FICHA[chave]; if (!base || !f) return null;
    const e = G.ents.cria(chave, x, y, z, { yaw, est: 'parado', ...(chave === 'dragao' ? { variante: o.variante || V.variante } : {}) }); if (!e) return null;
    e.def = Object.assign(Object.create(base), { ia: cuida, desenha() {}, intocavel: 1, comp: { tipo: 'passivo', veiculo: 1 }, nasce: null, interage: null });
    Object.assign(e, { w: f.w, h: f.h, step: chave === 'mecha' ? 1.3 : 1.05, voa: false, voando: false, veiculo: chave, fixo: 1, lift: 0, was: false,
          time: 'neutro', invul: 9 });
    e.pil = { f, chave, v: 0, w: 0, arf: 0, rol: 0, pres: 1, sob: 0, alt: 0, modo: 'chao', marca: o.marca || null, meu: !o.marca, so: 0, dir: 0,
        gk: 0, _x: x, _z: z };
    if (chave === 'aeronave') { e.pil.modo = 'voo'; e.voa = e.voando = true; } V.ents.push(e); return e;
  }
  function some(e, fumaca) {
    if (!e || e.fora) return; if (fumaca && temFx()) { Fx.solta('vapor', e.x, e.y + 1, e.z, { n: 3, esc: 2 }); } e.fora = true;
    V.ents = V.ents.filter(q => q !== e);
    if (V.bordo === e) V.bordo = null; if (e.pil.marca && V.marc.get(e.pil.marca) === e) V.marc.delete(e.pil.marca);
  }
  const meu = chave => V.ents.find(e => e.pil.chave === chave && e.pil.meu && !e.fora);
  const liberado = k => G.modo === 'criativo' || V.liberados.has(k);

  // Veículo sem piloto: assenta, plana até o chão, ou cumpre a cena de chegada
  function cuida(e, dt) {
    const p = e.pil; e.invul = 9; if (e === V.ent) return; p.so += dt; if (p.chega) { chegada(e, dt); return; }
    if (!temChunk(e.x, e.z)) { e.vx = e.vz = e.vy = 0; return; }
    if (p.chave === 'aeronave') { naveSolta(e, dt); return; } const I0 = { x: 0, z: 0, pula: false, corre: false, agacha: false }; e.dir = 0; p.modoSolto = 1;
    if (p.f.alado) { if (p.modo === 'voo') { p.pousa = 1; pilotaAlado(e, dt, I0); } else assenta(e, dt);
      if (p.so > 9 && p.modo === 'chao' && e.est === 'parado') e.est = 'dorme'; return; }
    if (p.chave === 'moto_vapor') { pilotaMoto(e, dt, I0); return; } if (p.chave === 'mecha') pilotaMecha(e, dt, I0);
  }
  function assenta(e, dt) {
    const p = e.pil, f = Math.exp(-dt * 6); e.vx *= f; e.vz *= f; p.v = 0; e.voa = e.voando = false; if (e.est !== 'dorme') e.est = 'parado';
    if (!e.was || hyp(e.vx, e.vz) > .05) { e.vy = Math.max(e.vy - 24 * dt, -40); naAgua(e, dt); move(e, dt); } sobreBaleia(e); suaviza(e, dt);
    p.arf = pers(p.arf, 0, 5, dt); p.w = 0; e._w = 0; e.pitch = pers(e.pitch || 0, 0, 5, dt); e.roll = pers(e.roll || 0, 0, 5, dt);
  }
  const suaviza = (e, dt) => { e.lift = pers(e.lift || 0, 0, 13, dt); if (abs(e.lift) > 1.6) e.lift = sinal(e.lift) * 1.6; };
  // boia: bichos não afundam
  function naAgua(e, dt) {
    if (!liq(e.x, e.y + .45, e.z)) { e.boia = false; return false; } e.boia = true; e.vy = pers(e.vy, 2.4, 6, dt); return true;
  }

  // ==================================================== montar e desmontar ====================================================
  const guardaP = {}, EMPRESTA = ['anim', 'animDono', 'ajustaPose', 'maos', 'corpoYawDono', 'guardada'];   // o que o corpo do jogador cede ao piloto
  function monta(e, o = {}) {
    const P = G.player; if (!e || V.ent || e.fora || P.morto) return false; const p = e.pil, f = p.f; V.ent = e; V.bordo = null; V.px = undefined;
    p.so = 0; p.chega = null; p.pousa = 0; p.piloto = 0; e.montado = 1; if (e.est === 'dorme') e.est = 'parado';
    for (const k of EMPRESTA) guardaP[k] = P[k]; P.animDono = true; P.montado = e; P.fly = false; P.dig = null; P.escudo = false; G.md = G.rd = false;
    G.semAcao = true;
    V.sobe = o.ja ? null : { t: 0, dur: o.dur || clamp(hyp(P.x - e.x, P.y - e.y, P.z - e.z) * .06, .3, .8), de: [P.x, P.y, P.z],
        yaw: P.corpoYaw || P.yaw }; if (p.meu) V.ultimo = p.chave;
    V.cam = { d: G.cam3 ? 4.6 : 1, yaw: P.yaw, k: 0, rol: 0, lag: [0, 0, 0], h: 1.7, om: .55, fov: 0, quieto: 0 };
    if (p.chave === 'moto_vapor') V.cam.desvio = angDif(P.yaw, e.yaw); V.cam.alinha = p.chave === 'aeronave' ? 1.6 : 0;
    publica(e); Bus.emit('montou', V.atual);
    toca(p.chave === 'moto_vapor' ? 'motor' : Reg.bicho[p.chave].som || 'pop', e, .8); Motor.liga(p.chave); return true;
  }
  function soltaP() {
    const P = G.player; for (const k of EMPRESTA) P[k] = guardaP[k]; P.montado = null; P.oculto = false; P.corpoPitch = P.corpoRoll = 0;
    G.semAcao = false; G.md = G.rd = false; P.lift = 0; P.fall = 0; V.sobe = null; Motor.para();
  }
  // Lugar livre para o jogador ficar de pé ao lado do veículo: chão firme antes de água, sem atravessar parede nem cair de penhasco.
  // Dá voltas cada vez mais largas; em lugar apertado demais, o jogador fica no próprio lugar do veículo.
  function aoLado(e) {
    const P = G.player, W = G.world, R = e.pil.f.w + .75, meio = Math.min(e.h - .3, 1.3); let molhado = null;
    const serve = (g, r, dy, queda) => {
      const x = e.x - sin(g) * r, z = e.z - cos(g) * r, y = piso(x, e.y + 1.3 + dy, z, 1.3 + dy + queda, true) ?? (e.pil.sobre ? e.y : null);
      if (y === null || W.hit(x, y + .02, z, P.w, P.h) || !W.livre(e.x, e.y + meio, e.z, x, y + 1.2, z)) return null;
      if (!e.pil.sobre && liq(x, y - .3, z)) { molhado = molhado || [x, y + .02, z]; return null; } return [x, y + .02, z]; };
    for (const [a, r, dy] of [[1, R, 0], [-1, R, 0], [2, R + 1, 0], [0, R + .8, 0], [1, R + 1.2, 1], [-1, R + 1.2, 1]]) {
      const L = serve(e.yaw + PI / 2 * a, r, dy, 1.6); if (L) return L; }
    for (const [queda, max] of [[2.5, 5], [6, 8]]) for (let r = R; r < R + max; r += 1.1) for (let i = 0; i < 12; i++) {
      const L = serve(e.yaw + PI / 2 + i * TAU / 12, r, 1, queda); if (L) return L; }
    if (molhado) return molhado; for (const h of [e.pil.f.h + .1, .02]) if (!W.hit(e.x, e.y + h, e.z, P.w, P.h)) return [e.x, e.y + h, e.z];
    return null;
  }
  // o: { salta: pula fora sem procurar chão, guarda: o veículo some, mudo }
  function desce(o = {}) {
    const e = V.ent, P = G.player; if (!e) { if (V.bordo && !o.guarda) return desceDaNave(); return false; } const p = e.pil, info = V.atual;
    soltaP(); V.ent = null; V.atual = null; V.cam = null; e.montado = 0; p.so = 0; p.gk = 0; if (e.est === 'ataque') e.est = 'parado';
    e.mira = undefined;
    if (p.chave === 'aeronave' && !o.guarda) { V.bordo = e; const q = paraMundo(e, 1.05, 2.62, 4.6); P.x = q[0]; P.y = q[1] + .02; P.z = q[2];
      P.vx = P.vz = P.vy = 0; P.was = P.ground = true; prende(P, e); p.piloto = hyp(e.vx, e.vz) > 5 ? 1 : 0;
      if (p.piloto) { p.rumo = e.yaw; p.velP = p.v; G.aviso('Piloto automático: a nave mantém o rumo', 'dica'); } }
    else if (o.salta || o.guarda) { P.vx = e.vx * .8; P.vz = e.vz * .8; P.vy = o.salta ? Math.max(7, e.vy + 6) : 0; P.was = false;
      if (o.salta) P.y = e.y + p.f.h + .3; if (o.guarda) some(e, !o.mudo); }
    else { let L = aoLado(e); if (altura(e) > 4 && !p.sobre) {        // tirado da sela em pleno voo (luta de chefe, cena): vai para o chão, não para a queda
        const y = piso(e.x, e.y, e.z, 260, true);
        if (y !== null) { L = [e.x, y + .02, e.z]; if (temFx()) Fx.solta('vento', e.x, y + 1, e.z, { esc: 1.6 }); } }
      if (L) { [P.x, P.y, P.z] = L; } P.vx = P.vz = P.vy = 0; P.was = true; if (p.sobre) prende(P, p.sobre.e); }
    P.fall = 0; Bus.emit('desmontou', info); return true;
  }
  function publica(e) {
    const p = e.pil, a = info_ || (info_ = {}); a.chave = p.chave; a.nome = e.def.nome; a.ent = e; a.vel = p.velR || 0; a.max = p.f.max;
    a.combustivel = p.pres; a.recurso = p.f.alado ? 'fôlego' : 'vapor'; a.altura = p.altV ?? p.alt; a.modo = p.modo; a.dica = p.f.dica;
    a.carga = p.recD !== undefined ? 1 - Math.max(p.recD, p.recE) / 1.7 : 1;
    if (V.ent !== e) V.atual = null;
  }

  // ==================================================== chamar ====================================================
  const cabe = (x, y, z, f) => !bate(x, y + .05, z, f.w, f.h);
  const ceuAberto = (x, y, z, h) => { for (let q = y + 1; q < Math.min(CH, y + h); q += 1) if (cheio(x, q, z)) return false; return true; };
  function lugar(chave, P) {
    const f = FICHA[chave]; if (chave === 'aeronave') return lugarNave(P); const R = { moto_vapor: 2.4, grifo: 4, dragao: 8.5, mecha: 5.5 }[chave];
    for (const r of [R, R * 1.5, R * .7, R * 2.1]) for (const a of [0, -.7, .7, -1.4, 1.4, 2.3, -2.3, PI]) {
      const g = P.yaw + a, x = P.x - sin(g) * r, z = P.z - cos(g) * r, y = piso(x, P.y + 3.2, z, 9, !!f.alado); if (y === null || !cabe(x, y, z, f)) continue;
      if (chave !== 'moto_vapor' && !ceuAberto(x, y + f.h, z, 22)) continue;
      if (!G.world.livre(P.x, P.y + 1.5, P.z, x, y + 1.6, z) && r > 3) continue;
      return { x, y, z, yaw: P.yaw + (chave === 'moto_vapor' ? 0 : a > 0 ? .5 : -.5) }; }
    return null;
  }
  function chama(chave, o = {}) {
    const P = G.player; chave = chave || V.ultimo || ORDEM.find(liberado); const f = FICHA[chave];
    if (!f) { if (!o.mudo) G.aviso('Você ainda não tem montaria nem veículo', 'aviso'); return false; }
    if (!o.forca && !liberado(chave)) { G.aviso(`${f.nome}: ainda não é seu. ${f.onde}`, 'aviso'); return false; }
    if (V.ent) { if (V.ent.pil.chave === chave) return true; desce(V.ent.pil.meu ? { guarda: true } : {}); }
    if (V.bordo) { if (chave === 'aeronave') return monta(V.bordo); G.aviso('Desça da aeronave primeiro', 'aviso'); return false; }
    const caindo = !P.was && !P.swim && altura(P) > 5;
    if (caindo && !f.alado) {                          // em queda livre só asa resolve: troca pela montaria alada que houver
      const asa = !o.fixo && ['grifo', 'dragao'].find(liberado); if (asa) return chama(asa, o); G.aviso(`${f.nome} não alcança você no ar`, 'aviso');
      return false; }
    let e = meu(chave); V.ultimo = chave;
    if (e && !caindo && hyp(e.x - P.x, e.y - P.y, e.z - P.z) < f.raio + 1) return monta(e);
    if (caindo && f.alado) { if (e) some(e); e = cria(chave, P.x, P.y - 9, P.z, P.yaw); if (!e) return false; e.pil.modo = 'voo';
      e.voa = e.voando = true; e.est = 'voa'; e.pil.chega = { t: 0, dur: .55, tipo: 'pega',
          de: [P.x + sin(P.yaw) * 16, P.y - 14, P.z + cos(P.yaw) * 16] }; toca(Reg.bicho[chave].som, e); return true; }
    const L = lugar(chave, P); if (!L) { G.aviso(chave === 'aeronave' ? 'A aeronave precisa de céu aberto acima de você' :
          `Não há espaço para ${f.nome.toLowerCase()} aqui`, 'aviso'); return false; }
    if (e) some(e, true); e = cria(chave, L.x, L.y, L.z, L.yaw); if (!e) return false;
    const D = { moto_vapor: .75, grifo: 1.5, dragao: 2, aeronave: 2.6, mecha: .95 }[chave], s = sin(L.yaw), c = cos(L.yaw);
    const de = { moto_vapor: [L.x, L.y + .9, L.z], grifo: [L.x + s * 34 + c * 14, L.y + 24, L.z + c * 34 - s * 14],
        dragao: [L.x + s * 60 - c * 20, L.y + 42, L.z + c * 60 + s * 20], aeronave: [L.x + s * 26, L.y + 46, L.z + c * 26],
        mecha: [L.x, L.y + 46, L.z] }[chave];
    e.pil.chega = { t: 0, dur: D, tipo: chave, de, para: [L.x, L.y, L.z], yaw: L.yaw, p0: [P.x, P.y, P.z], doca: L.doca }; [e.x, e.y, e.z] = de;
    if (chave === 'moto_vapor') { [e.x, e.y, e.z] = [L.x, L.y, L.z];
      if (temFx()) { Fx.circulo(L.x, L.y, L.z, { tipo: 'engenho', raio: 1.9, cor: [1, .72, .3], dur: 1.1 });
        Fx.solta('vapor', L.x, L.y + .3, L.z, { n: 4, esc: 1.6 }); } }
    if (chave === 'mecha' && temFx()) Fx.circulo(L.x, L.y, L.z, { tipo: 'aviso', raio: 3.4, cor: [1, .72, .3], dur: D });
    toca(chave === 'moto_vapor' ? 'vapor' : chave === 'mecha' ? 'quest' : Reg.bicho[chave].som || 'quest', chave === 'moto_vapor' ? e : P);
    Bus.emit('chamou-veiculo', chave); P.chamando = .6; return true;
  }
  function chegada(e, dt) {
    const p = e.pil, C = p.chega, P = G.player; if (!temChunk(e.x, e.z) && C.tipo !== 'pega') return; C.t += dt;
    const k = Math.min(1, C.t / C.dur), ox = e.x, oy = e.y, oz = e.z; e.escala = 1;
    if (C.tipo === 'pega') { const q = k * k * (3 - 2 * k); e.x = lerp(C.de[0], P.x, q); e.y = lerp(C.de[1], P.y - p.f.h, q);
      e.z = lerp(C.de[2], P.z, q); e.yaw = P.yaw; e.est = 'voa'; p.arf = .5 * (1 - k); e.vx = -sin(P.yaw) * 22; e.vz = -cos(P.yaw) * 22;
      e.vy = P.vy * .5 + 10;
      if (k >= 1) { p.chega = null; p.v = 18; p.modo = 'voo'; monta(e, { dur: .22 }); if (temFx()) { Fx.solta('vento', P.x, P.y, P.z, { esc: 2 }); } }
      return; }
    const [X, Y, Z] = C.para;
    if (C.tipo === 'moto_vapor') { const q = 1 - (1 - k) ** 3; e.escala = .15 + .85 * q; e.y = Y + sin(k * PI) * .5; e.yaw = C.yaw + (1 - q) * 5; }
    else if (C.tipo === 'mecha') { e.y = lerp(C.de[1], Y, k * k); e.vy = -40; e.lift = 0; if (k >= 1) { impacto(e, 6, 30); } }
    else if (C.tipo === 'aeronave') { const q = 1 - (1 - k) ** 3; e.x = lerp(C.de[0], X, q); e.y = lerp(C.de[1], Y, q); e.z = lerp(C.de[2], Z, q);
      e.yaw = C.yaw + (1 - q) * .6; p.v = 0; }
    else { const q = 1 - (1 - k) ** 2, r = k ** 1.5; e.x = lerp(C.de[0], X, q); e.z = lerp(C.de[2], Z, q); e.y = lerp(C.de[1], Y, 1 - (1 - r) ** 1.6);
      const dx = X - ox, dz = Z - oz; if (hyp(dx, dz) > 1.5) e.yaw = Math.atan2(-dx, -dz); else e.yaw += angDif(C.yaw, e.yaw) * dt * 4;
      e.est = k < .93 ? 'voa' : 'parado'; e.voa = e.voando = k < .93; p.arf = k < .6 ? -.35 : .35; e.pitch = pers(e.pitch || 0, p.arf * .5, 5, dt);
      if (k >= 1) { e.pitch = 0; poeira(X, Y, Z, 2.5, p.chave === 'dragao' ? 2.4 : 1.3); if (p.chave === 'dragao') G.treme(.5); } }
    e.vx = (e.x - ox) / Math.max(dt, .001); e.vz = (e.z - oz) / Math.max(dt, .001); e.vy = (e.y - oy) / Math.max(dt, .001);
    if (k >= 1) { e.vx = e.vy = e.vz = 0; e.escala = 1; p.chega = null; p.modo = C.tipo === 'aeronave' ? 'voo' : 'chao'; p.doca = C.doca || null;
      if (p.doca) p.atracada = 1; if (!C.doca && !V.ent && !P.morto && noJogo() && hyp(P.x - C.p0[0], P.z - C.p0[2]) < 7 &&
          hyp(P.x - e.x, P.z - e.z) < p.f.raio + 9) monta(e); }
  }
  function impacto(e, r, base) {
    G.treme(.8); toca('explosao', e, .7); if (temFx()) { Fx.onda(e.x, e.y + .15, e.z, { raio: r * 1.2, cor: [1, .85, .6], dur: .5 });
      Fx.solta('terra', e.x, e.y, e.z, { n: 1.6, esc: 1.6, bloco: Math.max(1, G.world.em(e.x, e.y - .5, e.z)) }); poeira(e.x, e.y, e.z, 3, 2.2); }
    fereArea(e.x, e.y + 1, e.z, r, base, 'terra', 9, 7);
  }

  // ==================================================== moto a vapor ====================================================
  const CARGA = [[.55, [.4, .8, 1], 7], [1.25, [1, .62, .15], 11], [2.1, [.95, .4, 1], 15]];   // tempo de derrapagem, cor da faísca, empurrão
  function pilotaMoto(e, dt, I) {
    const p = e.pil, dir = -clamp(I.x, -1, 1), solo = e.was, gov = freioDoMundo(e, dt); let v = p.v; const v0 = v;
    if (!I.corre) p.seco = 0; const turbo = I.corre && I.z < 0 && !p.seco && p.pres > 0;
    p.pres = clamp(p.pres + (turbo ? -.24 : solo ? .1 : .04) * dt, 0, 1); if (p.pres <= 0) p.seco = 1;
    p.emp = Math.max(0, (p.emp || 0) - dt); const topo = Math.min(gov, (turbo ? 34 : 25) + (p.emp > 0 ? 9 : 0));
    if (solo) {
      if (I.z < -.05) v += (v < 0 ? 40 : (turbo || p.emp > 0 ? 30 : 17) * Math.max(0, 1 - (v / topo) ** 2) * -I.z) * dt;
      else if (I.z > .05) v = v > .5 ? v - 36 * dt : Math.max(-6.5, v - 11 * dt); else v -= sinal(v) * Math.min(abs(v), (1.6 + abs(v) * .28) * dt);
      if (e.montado === 0) v -= sinal(v) * Math.min(abs(v), 7 * dt); } if (v > topo) v -= (v - topo) * Math.min(1, 2.4 * dt);
    p.dir = pers(p.dir, dir, 9, dt); const aperta = I.pula && !p._pula; p._pula = I.pula;
    if (aperta && solo) { if (v > 8 && abs(dir) > .25) { p.der = sinal(dir); p.carga = 0; e.vy = 3.6; } else { e.vy = 7.8; p.sub = 0; } e.was = false;
      Bus.emit('pulou'); toca('vapor', e, .4, 1.4); }
    else if (aperta && !solo && (p.ar || 0) > .12 && !p.mano) { p.mano = .001; p.manoD = dir || 1; toca('vento', e, .6); }
    if (p.mano) { p.mano += dt / .55; if (p.mano >= 1) { p.mano = 0; p.manoOk = 1; } }
    if (p.der && (!I.pula || v < 6.5)) { const n = CARGA.filter(c => p.carga > c[0]).pop(); if (n && v >= 6.5) empurra(e, n[2], n[1]);
      v = p.v = Math.max(v, p.vEmp || 0); p.vEmp = 0; p.der = 0; p.carga = 0; }
    let w; if (p.der) { w = p.der * clamp(1.35 + dir * p.der * .85, .45, 2.2); p.carga += dt * (.7 + .5 * dir * p.der);
      } else w = p.dir * 2.45 * sm(0, 6, abs(v)) * (1 - .52 * sm(14, 34, v)) * (v < 0 ? -1 : 1); if (!solo) w *= .55; p.w = pers(p.w, w, 10, dt);
    e.yaw += p.w * dt;
    // a direção do movimento persegue a do guidão: na derrapagem ela demora, e a moto sai de lado
    const fx = -sin(e.yaw), fz = -cos(e.yaw), ader = !solo ? .5 : p.der ? 2.6 : 9; e.vx = pers(e.vx, fx * v, ader, dt); e.vz = pers(e.vz, fz * v, ader, dt);
    // água: rápida, desliza por cima; devagar, afunda
    const na = liq(e.x, e.y + .25, e.z) || (e.vy <= 0 && liq(e.x, e.y - .12, e.z)); p.agua = 0;
    if (na === 1) { let Y = chao_(e.y + .25); while (Y < chao_(e.y) + 3 && liq(e.x, Y + 1.1, e.z)) Y++; const S = Y + .8;
      if (v > 10.5 && e.y > S - 1.2) { e.y = Math.max(e.y, S); e.vy = Math.max(e.vy, 0); e.was = true; p.agua = 1; p.funda = 0;
        } else { v *= Math.exp(-dt * 2.6); p.funda = (p.funda || 0) + dt; } } else if (na === 2) p.funda = 9; else p.funda = 0;
    if (!p.agua) e.vy = Math.max(e.vy - (na ? 7 : 25) * dt, na ? -3 : -55); const y0 = e.y, era = e.was; FOLHA.n = 0; e.ground = false; move(e, dt);
    if (p.agua) e.was = e.ground = true;
    if (e.ground) { p.sub = clamp((p.sub || 0) * Math.exp(-5 * dt) + (e.y - y0) * 5, -20, 22);
      if ((p.ar || 0) > .25 && !p.agua) { const q = Math.min(1, (p.vq || 0) / 16); G.player && e === V.ent && G.treme(.12 + q * .4);
        poeira(e.x, e.y, e.z, 1.6, .8 + q); p.mola = -q * .35; toca('pousar', e, q); if (p.manoOk) empurra(e, 10, [.5, 1, .8]);
        v = Math.max(v, p.vEmp || 0); p.vEmp = 0; } p.ar = 0; p.mano = 0; p.manoOk = 0; }
    else { if (era && e.vy <= .6 && p.sub > 6 && v > 7) { e.vy = Math.min(13, p.sub * .72); p.sub = 0; } p.ar = (p.ar || 0) + dt; p.vq = -e.vy; }
    // batida: de frente devolve, de raspão arranha
    const vr = e.vx * fx + e.vz * fz; if (e.wall && abs(v) > 3) {
      if (abs(vr) < abs(v) * .45) { if (v > 9) { G.treme(.5); toca('bate', e, .8);
          if (temFx()) Fx.solta('impacto', e.x + fx, e.y + .8, e.z + fz, { esc: 1.1 }); } v *= -.28; e.vx = fx * v; e.vz = fz * v; p.der = 0;
        } else { v = pers(v, vr, 3, dt); if (temFx() && Math.random() < .5) Fx.solta('faisca', e.x + fx * .6, e.y + .5, e.z + fz * .6, { n: .5 }); } }
    if (FOLHA.n && abs(v) > 4) farfalha(e, dt, v); if (FOLHA.n) v *= Math.exp(-dt * 1.1); p.v = v;
    e.acel = pers(e.acel || 0, -(v - v0) / Math.max(dt, .004), 8, dt); p.velR = abs(v);
    // suspensão: inclina com o terreno, empina no turbo, gira na manobra
    const hF = piso(e.x + fx * .85, e.y + 1.2, e.z + fz * .85, 2.6), hT = piso(e.x - fx * .85, e.y + 1.2, e.z - fz * .85, 2.6),
      inc = e.ground && hF !== null && hT !== null ? Math.atan2(hF - hT, 1.7) : e.ground ? 0 : clamp(e.vy * .035, -.5, .4);
    p.mola = pers(p.mola || 0, 0, 7, dt);
    p.arf = pers(p.arf, clamp(inc, -.6, .6) + (turbo && v < 30 ? .13 : 0) + (p.emp > .55 ? .22 : 0), e.ground ? 11 : 4, dt);
    p.rol = pers(p.rol, (p.der ? p.der * .3 : 0) + p.dir * sm(6, 24, v) * .12, 8, dt); p.lado = pers(p.lado || 0, (p.der || 0) * .5, 7, dt);
    e.pitch = p.arf; e.roll = p.rol + (p.mano ? sm(0, 1, p.mano) * TAU * p.manoD : 0); e.dir = p.der ? -p.der * .6 + p.dir * .3 : p.dir;
    suaviza(e, dt); e.est = 'parado'; efeitosMoto(e, dt, turbo, fx, fz);
    if (v > 13) atropela(e, 1.5, 18 + v, dt);
    if ((p.funda || 0) > .55 && e === V.ent) { G.aviso('A caldeira apagou na água', 'aviso'); desce({ guarda: true }); }
  }
  function empurra(e, dv, cor) { const p = e.pil; p.emp = .9; p.vEmp = Math.min(p.v + dv, 38); toca('vapor', e, 1, .8);
    if (temFx()) { const q = paraMundo(e, 0, .8, 1.5); Fx.solta('vapor', q[0], q[1], q[2], { n: 3, esc: 1.5, dir: [sin(e.yaw), .2, cos(e.yaw)] });
      Fx.onda(q[0], q[1], q[2], { raio: 2.6, cor, dur: .35, normal: [sin(e.yaw), 0, cos(e.yaw)] });
      Fx.luz(q[0], q[1], q[2], 6, cor.map(c => c * 2), .3); } }
  function efeitosMoto(e, dt, turbo, fx, fz) {
    const p = e.pil, v = abs(p.v); if (!temFx()) return; p.fx = (p.fx || 0) + dt;
    const roda = [e.x - fx * .8 + sin(p.lado) * fz * .3, e.y - (e.lift || 0) + .08, e.z - fz * .8];
    if (p.fx > .045) { p.fx = 0; if (e.montado && (e.idade * 22 | 0) % (turbo || p.emp > 0 ? 1 : v > 2 ? 2 : 6) === 0) for (const q of [0,
            1]) escapa(e, Reg.bicho.moto_vapor.escape[(q + (e.idade * 11 & 1) * 2) & 3], turbo || p.emp > 0 ? 1.5 : .55, .35);
      if (p.agua) { for (const s of [-1, 1]) Fx.parte({ x: roda[0], y: roda[1], z: roda[2], vx: fz * s * rnd(2, 5) + e.vx * .35, vy: rnd(2.5, 5.5),
              vz: -fx * s * rnd(2, 5) + e.vz * .35, vida: rnd(.4, .8), tam: rnd(.25, .5), tam2: 1, cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1,
              cor: [.86, .96, 1], alfa: .7, grav: 11, arrasto: .6 }); }
      else if (e.ground && v > 6) { const c = corChao(roda[0], roda[1], roda[2]), n = p.der ? 2 : v > 14 ? 1 : Math.random() < .4 ? 1 : 0;
        for (let i = 0; i < n; i++) Fx.parte({ x: roda[0] + rnd(-.15, .15), y: roda[1], z: roda[2] + rnd(-.15, .15),
              vx: -fx * rnd(1, 3) + rnd(-.8, .8), vy: rnd(.5, 1.7), vz: -fz * rnd(1, 3) + rnd(-.8, .8), vida: rnd(.5, .95), tam: .22,
              tam2: rnd(.7, 1.25), cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1, cor: c, alfa: .62, giro: rnd(0, 6), vgiro: rnd(-1, 1), arrasto: 1.6,
              grav: -.4 }); }
      if (p.der && e.ground) { const n = CARGA.filter(c => p.carga > c[0]).pop(), c = n ? n[1] : [1, .9, .7];
        for (let i = 0; i < (n ? 4 : 2); i++) Fx.parte({ x: roda[0], y: roda[1] + .05, z: roda[2], vx: -fx * rnd(3, 8) + fz * -p.der * rnd(0, 4),
              vy: rnd(1, 4.5), vz: -fz * rnd(3, 8) + fx * p.der * rnd(0, 4), vida: rnd(.15, .4), tam: rnd(.07, .15), tam2: 0, cel: 'faisca',
              estica: .05, cor: c, forca: 3, nucleo: 1, grav: 9, curva: 4 });
        if (n && G.pl.length < 20) G.pl.push({ x: roda[0], y: roda[1] + .3, z: roda[2], r: 5, c: c.map(q => q * 1.4) }); } }
  }
  // sopra vapor de um cano do modelo (ponto em coordenadas do modelo)
  function escapa(e, q, esc, forca = .5) { if (!e.pose || !e.pose.W) return; const m = e.pose.ponto('corpo', q), s = sin(e.yaw), c = cos(e.yaw);
    Fx.parte({ x: m[0] + cam_[0], y: m[1] + cam_[1], z: m[2] + cam_[2], vx: s * 3 * forca + e.vx * .55 + rnd(-.3, .3), vy: rnd(.5, 1.4),
          vz: c * 3 * forca + e.vz * .55 + rnd(-.3, .3), vida: rnd(.5, 1.1) * (.6 + esc * .5), tam: .1 * esc, tam2: rnd(.6, 1) * esc,
          cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1, cor: [1, 1, 1], alfa: .72, grav: -.9, arrasto: 1.7, giro: rnd(0, 6), vgiro: rnd(-1, 1),
          vento: .4 }); }
  function farfalha(e, dt, v) { const p = e.pil; p.fo = (p.fo || 0) - dt; if (p.fo > 0) return; p.fo = .09;
    if (temFx()) Fx.solta('folha', FOLHA.x, FOLHA.y, FOLHA.z, { n: .6 }); if (Math.random() < .3) toca('passo_folha', e, .9); }
  // investida: quem está na frente leva a pancada, uma vez a cada meio segundo
  function atropela(e, r, base) { const p = e.pil, L = G.ents.perto(e.x + e.vx * .05, e.y + e.h * .4, e.z + e.vz * .05, r + e.w, alvoBom);
    if (!L.length) return; const T = p.atr || (p.atr = new Map());
    for (const q of L) { if ((T.get(q.id) || 0) > G.t) continue; T.set(q.id, G.t + .5); const v = hyp(e.vx, e.vz) || 1;
      G.ents.fere(q, { dano: dano(base, 'fisico', q), de: G.player, kx: e.vx / v * 14, kz: e.vz / v * 14, ky: 7, tipo: 'veiculo' }); G.treme(.25); }
    if (T.size > 60) T.clear(); }

  // ==================================================== grifo e dragão ====================================================
  function pilotaAlado(e, dt, I) {
    const p = e.pil, A = p.f.voo, P = G.player, meuP = e === V.ent, drag = p.chave === 'dragao'; p.alt = altura(e); const S = baleiaSob(e);
    if (S) p.alt = Math.min(p.alt, Math.max(0, e.y - S.h)); if (e.est === 'dorme') e.est = 'parado';
    if (p.modo === 'chao') { solAlado(e, dt, I); if (drag) sopro(e, dt, meuP && G.md); else garra(e, dt, meuP && G.md); return; }
    const gov = freioDoMundo(e, dt);
    if (p.pousa) { if (I.x || I.z || I.pula) p.pousa = p.naBaleia = 0; else I = { ...I, x: 0, z: 1 }; } const mer = !!I.agacha && p.alt > 3;
    if (!I.corre) p.seco = 0;
    const turbo = I.corre && I.z < 0 && !p.seco && p.pres > 0; p.pres = clamp(p.pres + (turbo ? -.11 : .07) * dt, 0, 1); if (p.pres <= 0) p.seco = 1;
    p.mer = pers(p.mer || 0, mer ? 1 : 0, 6, dt);
    if (meuP) P.yaw -= I.x * (drag ? 1.0 : 1.35) * dt; const alvoY = meuP ? P.yaw : e.yaw, dy = angDif(alvoY, e.yaw);
    p.w = pers(p.w, clamp(dy * 3.1, -A.giro, A.giro) * (1 - p.mer * .35), 6, dt); e.yaw += p.w * dt;
    let arf = meuP ? clamp((P.pitch + .19) * 1.08, -1.2, .95) : 0; if (abs(arf) < .06) arf = 0; if (mer) arf = Math.min(arf, -1.02);
    if (I.z > .05) arf *= .25; if (p.pousa) arf = 0;
    if (p.ras) { p.ras += dt; const f = p.ras < .5 ? sm(.5, 0, p.ras) : 0; arf = clamp((3.4 - p.alt) * .09, -1.0, .5) + f * -.1;
      if (p.ras > 2.3 || I.z > .05 || I.pula) p.ras = 0; else { p.v = Math.max(p.v, Math.min(gov, pers(p.v, 44, 3, dt))); rasante(e, dt); } }
    p.arf = pers(p.arf, arf, A.arf, dt); const alvo = p.ras ? 44 : I.z < -.05 ? (turbo ? A.turbo : A.cruz) * (.45 - I.z * .55) : I.z > .05 ? 0 :
      p.pousa ? 0 : A.plana;
    p.v += (alvo - p.v) * (p.v < alvo ? A.ace : I.z > .05 ? 1.7 : .32) * dt; p.v -= sin(p.arf) * A.peso * dt;
    p.v = clamp(p.v, 0, Math.min(A.maxM, Math.max(gov, 2)));
    // relevo à frente: ganha altura sozinho, sem tirar o comando de quem mergulha
    let des = 0; if (!mer && !p.ras && p.v > 7 && I.z <= .05) {
      for (const k of [.35, .75]) { const d = p.v * k + 3, h = piso(e.x - sin(e.yaw) * d, e.y + 9, e.z - cos(e.yaw) * d, 14);
        if (h !== null && h > e.y - 1.2) des = Math.max(des, (h - e.y + 3) * 2.1); } }
    p.sob = pers(p.sob, I.pula ? A.sobe : 0, I.pula ? 5 : 3, dt); p.des = pers(p.des || 0, Math.min(des, 16), 6, dt);
    let vy = sin(p.arf) * p.v + p.sob + p.des; const paira = p.v < 5 && !I.pula; if (I.z > -.05 && !paira && !mer && !p.pousa) vy -= 1.3;
    if (p.pousa) vy = -Math.min(9 + p.alt * .24, 1.6 + p.alt * 1.3);
    // pouso no jardim da baleia: acompanha o nado dela e desce em cima
    const c = cos(p.arf); e.vx = pers(e.vx, -sin(e.yaw) * c * p.v, A.ader, dt); e.vz = pers(e.vz, -cos(e.yaw) * c * p.v, A.ader, dt);
    const B = p.pousa && p.naBaleia; if (B) {
      const q = paraMundo(B, 0, 0, -1), dx = q[0] - e.x, dz = q[2] - e.z, d = hyp(dx, dz), h = B.def.dorso(B, q[0], q[2]) ?? B.y + 12;
      if (B.fora || d > 90) { p.naBaleia = null; p.pousa = 0; }
      vy = d > 5 ? clamp((h + 5 - e.y) * 1.6, -16, 16) : -(1.1 + Math.max(0, e.y - h) * 1.5);
      e.vx = pers(e.vx, B.vx + clamp(dx * 1.5, -19, 19), 3, dt); e.vz = pers(e.vz, B.vz + clamp(dz * 1.5, -19, 19), 3, dt);
      e.yaw += clamp(angDif(d > 6 ? Math.atan2(-dx, -dz) : B.yaw, e.yaw) * 3, -A.giro, A.giro) * dt; p.v = hyp(e.vx, e.vz);
      if (meuP) P.yaw += angDif(e.yaw, P.yaw) * Math.min(1, dt * 2); }
    // pouso escolhido: vai em curva até um chão plano ali perto e só então desce
    if (!p.pousa || B) { p.local = undefined; p.tPouso = p.folga = 0; } else { if (p.local === undefined) p.local = lugarPouso(e);
      p.tPouso = (p.tPouso || 0) + dt;
      if (p.local && (p.preso || 0) > .35) { p.preso = 0; p.folga = Math.min(16, (p.folga || 0) + 4); }        // barrado no caminho: sobe mais
      if (p.local && p.tPouso > 9) p.local = null; }                                                    // não deu para chegar lá: desce onde está
    if (p.local) { const [X, Y, Z] = p.local, dx = X - e.x, dz = Z - e.z, d = hyp(dx, dz), teto = Y + 2.5 + d * .55 + (p.folga || 0) * sm(1, 4, d),
        k = d > 9 ? 9 / d : 1;
      e.vx = pers(e.vx, dx * k * 1.4, 2.6, dt); e.vz = pers(e.vz, dz * k * 1.4, 2.6, dt);
      if (d > .9) vy = e.y > teto ? Math.max(vy, -(e.y - teto) * 1.6) : Math.min((teto - e.y) * 1.5, 6);
      if (d > 5) e.yaw += clamp(angDif(Math.atan2(-dx, -dz), e.yaw) * 2, -A.giro, A.giro) * dt;
      if (meuP) P.yaw += angDif(e.yaw, P.yaw) * Math.min(1, dt * 2.5); }
    e.vy = pers(e.vy, vy, p.pousa ? 5 : 4, dt); if (e.y > TETO) e.vy = Math.min(e.vy, (TETO - e.y) * .6);
    // pouso suave
    if (e.vy < 0) e.vy = Math.max(e.vy, mer || p.ras ? -(4 + p.alt * 3.4) : -(1.8 + p.alt * 1.7));
    if (p.esq) { p.esq -= dt; const q = 1 - p.esq / .6; e.vx += cos(e.yaw) * p.esqD * 26 * dt * 6 * (1 - q);
      e.vz -= sin(e.yaw) * p.esqD * 26 * dt * 6 * (1 - q); if (p.esq <= 0) p.esq = 0; }
    // sem mundo carregado embaixo: segura no ar
    if (!temChunk(e.x, e.z)) { e.vx = e.vy = e.vz = 0; p.v = 0; return; }
    contorna(e, dt, I.z < -.05 && !mer && !p.ras && !p.pousa);
    FOLHA.n = 0; e.ground = false; const vh0 = hyp(e.vx, e.vz), y0 = e.y, x0 = e.x, z0 = e.z; e.step = 1.05; e.voa = true; e.was = false; move(e, dt);
    p.preso = (I.z < -.05 || p.local && hyp(p.local[0] - e.x, p.local[2] - e.z) > 1.5) && !p.ctn && hyp(e.x - x0, e.z - z0) < 2.2 * dt ?
      (p.preso || 0) + dt : Math.max(0, (p.preso || 0) - dt * 2);
    if (liq(e.x, e.y + .2, e.z) === 1 && e.vy < 1) { e.ground = true; e.boia = true; }
    if (!p.pousa) asas(e, dt); if (FOLHA.n && p.v > 5) { farfalha(e, dt); p.v *= Math.exp(-dt * .5); }
    if (e.wall && vh0 > 4 && !p.ctn) { const vr = hyp(e.vx, e.vz);
      if (vr < vh0 * .5 && p.v > 15) { p.v *= .3; e.vx = sin(e.yaw) * 5; e.vz = cos(e.yaw) * 5; e.vy = 5; G.treme(.5); toca('bate', e, .7);
        if (temFx()) Fx.solta(drag ? 'poeira' : 'folha', e.x, e.y + 1.5, e.z, drag ? { n: 2 } : { cel: 'pena', cor: [1, 1, 1], n: 1.4 });
        } else { p.v = Math.max(6, pers(p.v, vr, 4, dt)); if (!mer) e.vy = Math.max(e.vy, 8); } }
    p.velR = hyp(e.vx, e.vy, e.vz); const bal = sobreBaleia(e);
    if (e.ground && !bal && p.local && (hyp(p.local[0] - e.x, p.local[2] - e.z) > 1.6 || e.y > p.local[1] + 1.3)) {
      e.ground = e.boia = false; e.vy = 6; p.folga = Math.min(12, (p.folga || 0) + 2.5); }              // roçou um telhado no caminho: passa por cima
    if (e.ground || bal) {
      if (!bal && meuP && p.v > 13 && I.z < -.05 && !I.agacha && !p.pousa) { e.vy = 3.2; e.was = false; p.arf = Math.max(p.arf, .04);
        if ((p.rasp = (p.rasp || 0) - dt) < 0) { p.rasp = .12;
          e.boia && temFx() ? Fx.solta('agua', e.x, e.y + .4, e.z, { n: 1, esc: 1.5 }) : poeira(e.x, e.y, e.z, 1, drag ? 1.8 : 1); }
        e.ground = e.boia = false; }
      else { pousaAlado(e, y0); return; } }
    e.voando = true; if (e.est !== 'ataque') e.est = 'voa'; e._w = p.w; e._p = p.arf; e.montado && (e.dir = p.w);
    e.pitch = pers(e.pitch || 0, p.arf * (drag ? .5 : .62) + (p.v < 6 ? .12 : 0), 5, dt);
    e.roll = pers(e.roll || 0, clamp(p.w * (drag ? .2 : .17), -.5, .5), 5, dt) ; p.giroQ = p.esq ? sm(0, 1, 1 - p.esq / .6) * TAU * -p.esqD : 0;
    suaviza(e, dt); p.v > 14 && atropela(e, drag ? 2.6 : 1.4, drag ? 40 : 22);
    if (drag) sopro(e, dt, meuP && G.md); else garra(e, dt, meuP && G.md); ventania(e, dt);
  }
  // Melhor lugar para pousar por perto: plano, seco, com céu até a altura de quem voa e, de preferência, fora da mata. null = desce ali mesmo
  function lugarPouso(e) {
    const drag = e.pil.chave === 'dragao', R = drag ? 2.7 : 1.2, W = G.world, cx = e.x + e.vx * .45, cz = e.z + e.vz * .45; let b = null;
    for (const r of [0, 3, 6, 10, 15, 21, 28, 36]) for (let i = 0, m = r > 12 ? 16 : 10; i < (r ? m : 1); i++) {
      const g = e.yaw + i * TAU / m, x = cx - sin(g) * r, z = cz - cos(g) * r; let nota = r * .45 + Math.min(i, m - i) * r * .015;
      if (b && nota >= b.nota || !temChunk(x, z)) continue;
      const y = piso(x, e.y + .5, z, 260); if (y === null || liq(x, y + .3, z) || bate(x, y + .06, z, e.w, e.h)) continue;
      for (let k = 0; k < 8; k++) { const q = piso(x + cos(k * PI / 4) * R, y + 2.2, z + sin(k * PI / 4) * R, 5);
        nota += q === null ? 2.5 : Math.min(2.5, abs(q - y)) * .8; }
      if (drag) for (let k = 0; k < 8; k++) if (cheio(x + cos(k * PI / 4) * 5, y + 3.3, z + sin(k * PI / 4) * 5)) nota += .9;       // espaço para as asas
      for (const h of [1.5, 3.5, 6]) { const c = W.em(x, y + h, z); if (c > 0 && FOFO[c]) nota += 1.6; } if (b && nota >= b.nota) continue;
      let ceu = true; for (let h = y + e.h; h < e.y && ceu; h += 1.5) ceu = !bate(x, h, z, e.w + .25, 1.5); if (ceu) b = { nota, p: [x, y, z] }; }
    return b && b.p;
  }
  // Preso num canto ou debaixo de um beiral com W apertado: a montaria recua até ter céu, sobe e passa por cima do obstáculo
  function contorna(e, dt, quer) {
    const p = e.pil; if (!quer) { p.ctn = 0; if (!p.pousa) p.preso = 0; return; } if (!p.ctn) { if ((p.preso || 0) < .4) return; p.ctn = .001; }
    p.ctn += dt; const s = sin(e.yaw), c = cos(e.yaw), F = e.h > 3 ? 14 : 9; let livre = true;
    for (let d = 1.5; d < F && livre; d += 1.5) livre = !bate(e.x - s * d, e.y + .2, e.z - c * d, e.w + .2, e.h);
    if (livre && p.ctn > .3 || p.ctn > 7) { p.ctn = p.preso = 0; p.v = Math.max(p.v, 9); return; } p.v = Math.min(p.v, 6);
    const teto = bate(e.x, e.y + 1.2, e.z, e.w + .35, e.h), atras = !bate(e.x + s * 1.2, e.y, e.z + c * 1.2, e.w, e.h);
    const vx = teto ? atras ? s * 8 : c * 6 : s, vz = teto ? atras ? c * 8 : -s * 6 : c; e.vx = pers(e.vx, vx, 9, dt); e.vz = pers(e.vz, vz, 9, dt);
    e.vy = pers(e.vy, teto ? 0 : 11, 9, dt);
  }
  // pontas das asas (e o focinho do dragão) não entram na parede: empurram o corpo para o outro lado
  function asas(e, dt) {
    const drag = e.pil.chave === 'dragao', c = cos(e.yaw), s = sin(e.yaw), Y = e.y + (drag ? 3.2 : 1.9);
    for (const j of [1, -1]) for (const r of drag ? [3, 5.5, 8] : [1.6, 3]) if (cheio(e.x + c * j * r, Y, e.z - s * j * r)) {
      const f = j * (drag ? 26 : 20) * dt * (1.4 - r / (drag ? 9 : 4));
      if (!bate(e.x - c * f, e.y, e.z + s * f, e.w, e.h)) { e.x -= c * f; e.z += s * f; } break; }
    if (drag) for (const [z, y] of [[-3.4, 4.2], [-5.2, 4.9], [3.5, 2.6]]) if (cheio(e.x + s * z, e.y + y, e.z + c * z)) {
      const f = sinal(z) * -14 * dt; if (!bate(e.x + s * f, e.y, e.z + c * f, e.w, e.h)) { e.x += s * f; e.z += c * f; } e.pil.v *= Math.exp(-dt * 5);
      }
  }
  function pousaAlado(e, y0) {
    const p = e.pil, drag = p.chave === 'dragao', q = Math.min(1, abs(e.vy || 0) / 12 + p.v / 40); p.modo = 'chao'; p.pousa = p.pousa ? 2 : 0;
    p.ras = 0; p.v = Math.min(p.v, p.f.solo.galope); e.voando = e.voa = false; e.est = p.v > 1 ? 'corre' : 'parado'; p.arf = 0; e.vy = 0; p.ar = 0;
    p.mer = 0;
    if (e.boia) { if (temFx()) Fx.solta('agua', e.x, e.y + .5, e.z, { n: 2, esc: drag ? 2.2 : 1.4 }); toca('splash', e);
      } else poeira(e.x, e.y, e.z, 1.6 + q * 2, drag ? 2 : 1.1); toca('pousar', e, .4 + q * .5, drag ? .6 : 1);
    if (e === V.ent) G.treme(drag ? .28 : .1);
    if (p.pousa === 2) { p.pousa = 0; if (e === V.ent && p.querDescer) { p.querDescer = 0; desce(); } }
  }
  function decola(e) {
    const p = e.pil, drag = p.chave === 'dragao'; p.modo = 'voo'; p.pousa = 0; p.querDescer = 0; e.voando = e.voa = true; e.est = 'voa';
    e.vy = drag ? 9 : 8.5; p.sob = p.f.voo.sobe; p.v = Math.max(p.v, 5); p.arf = .2; e._fv = 1.2; p.sobre = null; toca('asas', e, 1, drag ? .6 : 1);
    G.treme(drag ? .22 : .06);
    if (temFx()) { poeira(e.x, e.y, e.z, 2.6, drag ? 2.2 : 1.2);
      Fx.onda(e.x, e.y + .15, e.z, { raio: drag ? 7 : 3.6, cor: [.9, .95, 1], dur: .5, larg: .2 });
      Fx.solta('folha', e.x, e.y + .4, e.z, { n: 1.2, esc: 1.2 }); }
  }
  function solAlado(e, dt, I) {
    const p = e.pil, S = p.f.solo, P = G.player, l = Math.min(1, hyp(I.x, I.z)), drag = p.chave === 'dragao'; freioDoMundo(e, dt);
    if (!temChunk(e.x, e.z)) return; if (I.pula && e === V.ent && !p._pula) { p._pula = 1; decola(e); return; } if (!I.pula) p._pula = 0;
    if (!I.corre) p.seco = 0; const gal = I.corre && !p.seco && p.pres > 0 && l > .3; p.pres = clamp(p.pres + (gal ? -.05 : .09) * dt, 0, 1);
    if (p.pres <= 0) p.seco = 1; let alvo = l * (I.agacha ? 2 : gal ? S.galope : S.trote) * (e.boia ? .5 : 1), dy = 0;
    if (p.gk > 0 && drag) alvo *= .3;
    if (l > .1) dy = angDif(P.yaw + Math.atan2(-I.x, -I.z), e.yaw); else if (drag && G.md && e === V.ent) dy = angDif(P.yaw, e.yaw);
    p.w = pers(p.w, clamp(dy * 5, -S.giro, S.giro) * (gal ? .8 : 1), 9, dt); e.yaw += p.w * dt;
    p.v = pers(p.v, alvo * clamp(cos(dy), .15, 1), alvo > p.v ? 2.6 : 5, dt); p.v = Math.min(p.v, Math.max(1, p.gov));
    e.vx = -sin(e.yaw) * p.v; e.vz = -cos(e.yaw) * p.v; if (!naAgua(e, dt)) e.vy = Math.max(e.vy - 26 * dt, -40); FOLHA.n = 0; e.voa = false;
    e.ground = false; const v0 = p.v; move(e, dt); if (FOLHA.n && p.v > 3) farfalha(e, dt); if (drag) asasNoChao(e, dt);
    if (e.wall) p.v = pers(p.v, hyp(e.vx, e.vz), 12, dt);
    const bal = sobreBaleia(e); if (e.ground || bal || e.boia) p.ar = 0;
    else if ((p.ar = (p.ar || 0) + dt) > .32 && !p.modoSolto && e === V.ent) { p.modo = 'voo'; e.voando = e.voa = true; e.est = 'voa'; p.sob = 2;
      return; } p.velR = hyp(e.vx, e.vz);
    if (e.est !== 'ataque') e.est = p.v < .35 ? 'parado' : p.v > S.trote * 1.25 ? 'corre' : 'anda'; e.voando = false; suaviza(e, dt); e._w = 0;
    e._p = 0; p.arf = pers(p.arf, 0, 6, dt);
    const L = drag ? 2.4 : 1, a = piso(e.x - sin(e.yaw) * L, e.y + 1.6, e.z - cos(e.yaw) * L, 3.2),
      b = piso(e.x + sin(e.yaw) * L, e.y + 1.6, e.z + cos(e.yaw) * L, 3.2);
    e.pitch = pers(e.pitch || 0, a !== null && b !== null && !e.boia ? clamp(Math.atan2(a - b, L * 2), -.45, .45) : 0, 7, dt);
    e.roll = pers(e.roll || 0, clamp(p.w * p.v * .006, -.12, .12), 6, dt); p.giroQ = 0;
    p.pa = (p.pa || 0) + p.v * dt; if (p.pa > (drag ? 3.2 : p.v > 8 ? 3.4 : 1.7)) { p.pa = 0;
      if (!e.boia) { if (temFx()) Fx.solta('passo', e.x, e.y, e.z, { n: drag ? 3 : 1.4, esc: drag ? 2.4 : 1.2, cor: corChao(e.x, e.y, e.z) });
        if (drag && e === V.ent) G.treme(.07); } drag ? toca('passo_gigante', e, .7) : pisa(e, p.v > 8 ? .95 : .6); }
    if (gal && p.v > 9) atropela(e, 1.4, 20);
  }
  function asasNoChao(e, dt) { const s = sin(e.yaw), c = cos(e.yaw);
    for (const [z, y] of [[-3, 3.4], [-4.8, 4.7]]) if (cheio(e.x + s * z, e.y + y, e.z + c * z)) { e.pil.v *= Math.exp(-dt * 14); const f = 3 * dt;
      if (!bate(e.x + s * f, e.y, e.z + c * f, e.w, e.h)) { e.x += s * f; e.z += c * f; } } }
  // vento das asas: som a cada batida, capim deitado perto do chão, riscos de ar nas pontas em alta velocidade
  function ventania(e, dt) {
    const p = e.pil, n = Math.floor((e._fv || 0) / TAU), drag = p.chave === 'dragao';
    if (n !== p.nb) { p.nb = n; toca('asas', e, drag ? .9 : .5, drag ? .55 : 1);
      if (p.alt < 7 && temFx()) { const y = e.y - p.alt;
        if (liq(e.x, y - .3, e.z)) { for (let i = 0; i < 5; i++) Fx.solta('respingo', e.x + rnd(-3, 3), y, e.z + rnd(-3, 3), { esc: .8 });
          } else poeira(e.x, y, e.z, 1.1, drag ? 1.8 : 1); } }
    if (!temFx() || p.velR < 19 || !e.pose || !e.pose.W) return; const cor = [.92, .97, 1], a = clamp((p.velR - 19) / 16, 0, 1);
    for (const [o, q, k] of drag ? [['as3D', [10, 3.3, .6], 'd'], ['as3E', [-10, 3.3, .6], 'e']] : [['aCD', null, 'd'], ['aCE', null, 'e']]) {
      const i = e.pose.i(o); if (i < 0) continue; const pt = q || e.pose.m.ossos[i].p.map((v, j) => j === 0 ? v * 1.75 : v), m = e.pose.ponto(o, pt),
        P1 = [m[0] + cam_[0], m[1] + cam_[1], m[2] + cam_[2]];
      Fx.rastro('asa' + k + e.id, P1, [P1[0], P1[1] + .1 + a * .14, P1[2]], { cor, dur: .4 * a + .1 }); }
  }
  // ---- sopro do dragão: enquanto segura o botão e há fôlego ----
  const SOPRO = { fogo: { cor: [1, .5, .14], elem: 'fogo', cel: ['chama0', 'chama1', 'chama2', 'chama3'] },
      gelo: { cor: [.55, .88, 1], elem: 'gelo', cel: ['fumaca0', 'fumaca1', 'floco', 'cristal'] },
      raio: { cor: [1, .9, .4], elem: 'raio', cel: ['eletrica0', 'eletrica1'] },
      eter: { cor: [.75, .45, 1], elem: 'eter', cel: ['estrela', 'losango', 'brilho'] } };
  function sopro(e, dt, quer) {
    const p = e.pil; p.fol = p.fol ?? 1; if (!p.gk) { p.fol = Math.min(1, p.fol + dt * .22); if (!quer || p.fol < .15) return; p.gk = .001;
      e.est = 'ataque'; e.gn = 'sopro'; toca('dragao', e, 1); }
    if (p.gk < .27) p.gk += dt * .75; else if (quer && p.fol > 0 && p.gk < .763) { p.gk += dt * .38; if (p.gk >= .762) p.gk = .262; p.fol -= dt * .17;
      } else p.gk = Math.max(p.gk + dt * .5, .763); e.gk = p.gk; e.est = 'ataque';
    if (p.gk >= 1) { p.gk = 0; e.est = p.modo === 'voo' ? 'voa' : 'parado'; return; }
    if (p.gk < .26 || p.gk > .77 || !e.pose || !e.pose.W) return; const S = SOPRO[e.variante] || SOPRO.fogo, bo = e.def.boca,
      m = e.pose.ponto(bo.osso, bo.p), B = [m[0] + cam_[0], m[1] + cam_[1], m[2] + cam_[2]], T = mira(60, 7).p;
    let d = un([T[0] - B[0], T[1] - B[1], T[2] - B[2]]); const f = [-sin(e.yaw), 0, -cos(e.yaw)];
    if (dot(d, f) < .35) d = un([f[0] * 1.2 + d[0] * .4, d[1] * .6, f[2] * 1.2 + d[2] * .4]);
    p.dirS = p.dirS ? un(p.dirS.map((v, i) => pers(v, d[i], 9, dt))) : d; d = p.dirS;
    const h = G.world.ray(B[0], B[1], B[2], d[0], d[1], d[2], 30, true), alc = h ? h.t : 30;
    if (temFx()) { p.ns = (p.ns || 0) + dt * 170;
      while (p.ns > 1) { p.ns--; const s = rnd(38, 52), k = Math.random(), j = 3.6;
        Fx.parte({ x: B[0] + e.vx * dt * k, y: B[1] + e.vy * dt * k, z: B[2] + e.vz * dt * k, vx: d[0] * s + e.vx + rnd(-j, j),
              vy: d[1] * s + e.vy + rnd(-j, j) * .8, vz: d[2] * s + e.vz + rnd(-j, j), vida: Math.min(.85, alc / s * rnd(.95, 1.3) + .08),
              tam: rnd(.4, .7), tam2: rnd(2.6, 4.6), cel: sorteia(S.cel), soma: S.elem === 'gelo' ? .35 : S.elem === 'fogo' ? .6 : 1,
              cor: S.elem === 'fogo' ? [1, 1, 1] : S.cor, cor2: S.elem === 'fogo' ? [1, .45, .25] : null, forca: S.elem === 'fogo' ? 1.7 : 1.9,
              giro: rnd(0, 6), vgiro: rnd(-3, 3), arrasto: .7, grav: S.elem === 'gelo' ? 1 : -2, curva: 0 }); }
      if (S.elem === 'raio' && Math.random() < dt * 22) Fx.raio(B[0], B[1], B[2], B[0] + d[0] * alc, B[1] + d[1] * alc, B[2] + d[2] * alc,
          { cor: S.cor, larg: .3, dur: .14, galhos: 4 });
      if (h && Math.random() < dt * 16) { Fx.solta(S.elem === 'fogo' ? 'fogo' : S.elem, B[0] + d[0] * alc, B[1] + d[1] * alc + .2, B[2] + d[2] * alc,
            { n: .8, esc: 1.7, r: 1 }); } if (G.pl.length < 22) {
        G.pl.push({ x: B[0] + d[0] * 4, y: B[1] + d[1] * 4, z: B[2] + d[2] * 4, r: 17, c: S.cor.map(v => v * 2.6) });
        if (h) G.pl.push({ x: B[0] + d[0] * alc, y: B[1] + d[1] * alc + 1, z: B[2] + d[2] * alc, r: 13, c: S.cor.map(v => v * 2.2) }); } }
    p.td = (p.td || 0) - dt; if (p.td > 0) return; p.td = .14; toca('fogo', e, .5);
    for (const q of G.ents.perto(B[0] + d[0] * 15, B[1] + d[1] * 15, B[2] + d[2] * 15, 18, alvoBom)) {
      const a = [q.x - B[0], q.y + q.h / 2 - B[1], q.z - B[2]], r = hyp(...a) || 1, k = dot(a, d) / r;
      if (k * r < 0 || r > alc + 2.5 || k < Math.cos(Math.atan2(1.8 + q.w + r * .09, r))) continue;
      G.ents.fere(q, { dano: dano(13, S.elem, q), elem: S.elem, de: G.player, kx: d[0] * 2, kz: d[2] * 2, tipo: 'sopro' });
      if (typeof RPG !== 'undefined' && RPG.efeito && (S.elem === 'fogo' || S.elem === 'gelo')) RPG.efeito(q, S.elem, 3, 1); }
  }
  function rasante(e, dt) {
    const p = e.pil; atropela(e, 4.2, 70); p.tr = (p.tr || 0) - dt; if (p.tr > 0 || !temFx()) return; p.tr = .04;
    const y = e.y - p.alt, c = cos(e.yaw), s = sin(e.yaw); if (p.alt > 9) return;
    for (const j of [-1, 1]) { const r = rnd(1.5, 5), x = e.x + c * j * r, z = e.z - s * j * r;
      if (liq(x, y - .3, z)) Fx.parte({ x, y, z, vx: c * j * 5, vy: rnd(5, 9), vz: -s * j * 5, vida: rnd(.6, 1), tam: .6, tam2: 2.2,
            cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1, cor: [.86, .96, 1], alfa: .8, grav: 13 });
      else Fx.parte({ x, y: y + .2, z, vx: c * j * 6 + s * 3, vy: rnd(1.5, 4), vz: -s * j * 6 + c * 3, vida: rnd(.6, 1.2), tam: .6, tam2: 2.6,
            cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1, cor: corChao(x, y, z), alfa: .7, arrasto: 1.4, giro: rnd(0, 6) }); }
  }
  function garra(e, dt, quer) {
    const p = e.pil; if (!p.gk) { p.rec = Math.max(0, (p.rec || 0) - dt); if (!quer || p.rec > 0) return; p.gk = .001; p.gf = 0; e.gn = 'garra';
      e.est = 'ataque'; toca('grifo', e, .9); if (p.modo === 'voo') p.v = Math.max(p.v, Math.min(p.gov, p.v + 9)); }
    p.gk += dt * 1.35; e.gk = p.gk; e.est = 'ataque';
    if (!p.gf && p.gk > .38) { p.gf = 1; const f = [-sin(e.yaw), -cos(e.yaw)], x = e.x + f[0] * 2, z = e.z + f[1] * 2;
      const n = fereArea(x, e.y + 1, z, 2.8, 34, 'vento', 10, 5);
      if (temFx()) for (const s of [1, -1]) Fx.corte(e.x + f[0] * .6, e.y + 1.4, e.z + f[1] * .6,
          { yaw: e.yaw, giro: s * .7, raio: 2.4, cor: [.7, 1, .9], sentido: s, elem: 'vento' }); if (n) G.treme(.3); }
    if (p.gk >= 1) { p.gk = 0; p.rec = .25; e.est = p.modo === 'voo' ? 'voa' : 'parado'; }
  }
  // Q no ar: tonel lateral com um instante intocável
  function tonel(e, I) { const p = e.pil; if (p.modo !== 'voo' || p.esq || p.pres < .12) return; p.esq = .6;
    p.esqD = (I && I.x) ? sinal(I.x) : (p.w < 0 ? 1 : -1); p.pres -= .12; G.player.invul = Math.max(G.player.invul || 0, .6); toca('vento', e, 1);
    if (temFx()) Fx.solta('vento', e.x, e.y + 1.5, e.z, { esc: 1.8 }); }

  // ==================================================== autômato pilotável ====================================================
  const golpeDe = (e, n) => Reg.bicho[e.pil.chave].golpes.find(g => g.nome === n), DUR = g => g.prep + g.dur + g.rec;
  function pilotaMecha(e, dt, I) {
    const p = e.pil, P = G.player, meuP = e === V.ent, l = Math.min(1, hyp(I.x, I.z)); freioDoMundo(e, dt); if (!temChunk(e.x, e.z)) return;
    if (!I.corre) p.seco = 0; const vap = I.corre && l > .2 && !p.seco && p.pres > 0, ataca = p.gk > 0;
    p.pres = clamp(p.pres + (vap ? -.16 : e.was ? .13 : 0) * dt, 0, 1); if (p.pres <= 0) p.seco = 1; const mirando = meuP && (G.rd || p.tiro > 0);
    p.tiro = Math.max(0, (p.tiro || 0) - dt);
    let dy = 0; if (l > .1 && !mirando && !ataca) dy = angDif(P.yaw + Math.atan2(-I.x, -I.z), e.yaw);
    else if (meuP && (mirando || ataca || abs(angDif(P.yaw, e.yaw)) > .9)) dy = angDif(P.yaw, e.yaw);
    p.w = pers(p.w, clamp(dy * 4, -2.7, 2.7), 7, dt); e.yaw += p.w * dt;
    const alvo = l * (vap ? 10.5 : 5.4) * (ataca ? .15 : 1) * (mirando ? .7 : 1), g = P.yaw + Math.atan2(-I.x, -I.z), k = e.was ? 5 : 1.6,
      vx = l > .1 ? -sin(g) * alvo : 0, vz = l > .1 ? -cos(g) * alvo : 0; e.vx = pers(e.vx, vx, k, dt); e.vz = pers(e.vz, vz, k, dt);
    const ag = liq(e.x, e.y + 2, e.z) ? .55 : 1; if (ag < 1) { e.vx *= 1 - dt * 2; e.vz *= 1 - dt * 2; }
    if (I.pula && !p._pula && e.was && p.pres > .1) { e.vy = 13; e.was = false; p.pres -= .1; p.jato = 0; toca('vapor', e, 1, .7);
      if (temFx()) { poeira(e.x, e.y, e.z, 2, 1.6);
        for (const s of [-.6, .6]) { const q = paraMundo(e, s, .4, .1); Fx.solta('vapor', q[0], q[1], q[2], { n: 3, esc: 1.7, dir: [0, -.6, 0] }); } }
      Bus.emit('pulou'); } p._pula = I.pula;
    if (I.pula && !e.was && e.vy < 5 && p.pres > 0) { e.vy = pers(e.vy, 5.2, 7, dt); p.pres = Math.max(0, p.pres - dt * .4); jatos(e, dt);
      } else e.vy = Math.max(e.vy - 27 * ag * dt, -48); if (I.agacha && !e.was && altura(e) > 3) { e.vy = Math.min(e.vy, -32); p.bomba = 1; }
    const vy0 = e.vy, era = e.was, ap = !era; FOLHA.n = 0; e.ground = false; e.step = 1.3; move(e, dt); if (FOLHA.n && l > .1) farfalha(e, dt);
    if (!e.ground) p.ar = (p.ar || 0) + dt; p.alt = e.ground ? 0 : altura(e);
    if (e.ground && ap && (p.ar || 0) > .3) { const q = Math.min(1, -vy0 / 26); if (p.bomba || q > .55) impacto(e, p.bomba ? 6.5 : 4.5, 40 + q * 40);
      else { G.treme(.25); poeira(e.x, e.y, e.z, 1.8, 1.5); toca('passo_gigante', e); } p.agach = .3 * q + .1; p.bomba = 0; } if (e.ground) p.ar = 0;
    p.velR = hyp(e.vx, e.vz); p.v = p.velR; e.est = p.velR > .4 ? 'anda' : 'parado'; e.dir = p.w; suaviza(e, dt);
    e.roll = pers(e.roll || 0, 0, 7, dt); e.pitch = pers(e.pitch || 0, 0, 7, dt);
    p.agach = pers(p.agach || 0, 0, 5, dt); if (vap && p.velR > 8) { atropela(e, 1.6, 45); }
    // pisadas: duas por ciclo de 3,3 blocos
    const n = Math.floor((e.andou || 0) / 1.65);
    if (n !== p.np) { p.np = n; if (e.ground && p.velR > .8) { const s = n & 1 ? .62 : -.62, q = paraMundo(e, s, 0, -.4); toca('passo_gigante', e, .8);
        if (meuP) G.treme(vap ? .16 : .1); if (temFx()) Fx.solta('passo', q[0], q[1], q[2], { n: 2.4, esc: 1.7, cor: corChao(q[0], q[1], q[2]) }); } }
    if (temFx() && e.montado) { p.fx = (p.fx || 0) + dt;
      if (p.fx > (vap ? .05 : .16)) { p.fx = 0; for (const q of Reg.bicho.mecha.escape) escapa(e, q, vap ? 1.3 : .7, .2); } }
    // golpes
    if (ataca) { const q = golpeDe(e, p.gn); p.gk += dt / DUR(q); e.est = 'ataque'; e.gn = p.gn; e.gk = p.gk;
      if (!p.gf && p.gk > q.prep / DUR(q)) { p.gf = 1;
        if (p.gn === 'garra') { const f = [-sin(e.yaw), -cos(e.yaw)], x = e.x + f[0] * 2.6, z = e.z + f[1] * 2.6,
            m = fereArea(x, e.y + 1.8, z, 3, 62, 'fisico', 16, 6); G.treme(m ? .5 : .15); toca('bate', e, 1, .7);
          if (temFx()) { Fx.corte(e.x + f[0], e.y + 2.2, e.z + f[1], { yaw: e.yaw, raio: 3.4, larg: 1.3, giro: -.3, sentido: -1, cor: [1, .8, .4] });
            if (m) Fx.solta('critico', x, e.y + 2, z); } } else impacto(e, 5.5, 72); } if (p.gk >= 1) { p.gk = 0; } }
    else if (meuP && noJogo()) { if (G.md) { p.gk = .001; p.gf = 0; p.gn = 'garra'; } else if (I.agacha && e.was && !p._ag) { p.gk = .001; p.gf = 0;
        p.gn = 'pisao'; } } p._ag = I.agacha;
    if (mirando) { e.mira = pers(e.mira ?? 0, clamp(P.pitch, -.9, .9), 12, dt);
      if (G.rd && !ataca && abs(angDif(P.yaw, e.yaw)) < .5 && (p.rec = (p.rec || 0) - dt) <= 0) { p.rec = .34; p.tiro = .8; p.recuo = 1; canhao(e); }
      } else { e.mira = undefined; p.rec = 0; } p.recuo = pers(p.recuo || 0, 0, 9, dt);
  }
  function jatos(e, dt) { if (!temFx()) return;
    for (const s of [-.62, .62]) { const q = paraMundo(e, s, .15, .1);
      Fx.parte({ x: q[0], y: q[1], z: q[2], vx: rnd(-1, 1) + e.vx * .4, vy: -rnd(7, 11), vz: rnd(-1, 1) + e.vz * .4, vida: rnd(.25, .5), tam: .3,
            tam2: 1.2, cel: 'fumaca' + rndi(0, 3), soma: .2, luz: 0, cor: [1, .9, .75], alfa: .8, arrasto: 2.5, giro: rnd(0, 6) });
      Fx.parte({ x: q[0], y: q[1] + .1, z: q[2], vx: e.vx, vy: -9, vz: e.vz, vida: .12, tam: .5, tam2: .1, cel: 'chama' + rndi(0, 3), soma: .7,
            cor: [1, 1, 1], forca: 1.8, giro: PI }); } if (G.pl.length < 20) G.pl.push({ x: e.x, y: e.y, z: e.z, r: 8, c: [2, 1.2, .5] }); }
  function canhao(e) {
    if (!e.pose || !e.pose.W) return; const m = e.pose.ponto('cano', e.def.boca.p), B = [m[0] + cam_[0], m[1] + cam_[1], m[2] + cam_[2]],
      T = mira(120).p, d = un([T[0] - B[0], T[1] - B[1] + hyp(T[0] - B[0], T[2] - B[2]) ** 2 * .0011, T[2] - B[2]]);
    bala(B, d, 62, { raio: 2.6, dano: 40, grav: 8, esc: .7, elem: 'fogo' }); toca('canhao', e, .8, 1.3); G.treme(.14); if (temFx()) clarao(B, d, .8);
  }

  // ==================================================== balas de canhão ====================================================
  const balas = [];
  Reg.modelo.vc_bala = () => { const m = new Malha(); m.cor(0x3a3f66, { mat: 'metal' }); m.esfera(0, 0, 0, .24, .24, .24, 12);
    m.cor([1, .55, .15], { emis: 1, contorno: 0 });
    for (const r of [[0, 0, 0], [PI / 2, 0, 0]]) m.em({ r }, () => m.torno([[.235, -.03], [.255, 0], [.235, .03]], 0, 0, 0, 14)); return m; };
  function clarao(B, d, s) { Fx.luz(B[0] + d[0], B[1] + d[1], B[2] + d[2], 9 * s, [3, 1.9, .8], .16);
    Fx.parte({ x: B[0] + d[0] * .5, y: B[1] + d[1] * .5, z: B[2] + d[2] * .5, vida: .11, tam: 2.2 * s, tam2: 2.8 * s, cel: 'impacto',
          cor: [1, .8, .4], forca: 2, nucleo: 1, curva: 4, giro: rnd(0, 6) });
    for (let i = 0; i < 7; i++) { const v = rnd(2, 9) * s;
      Fx.parte({ x: B[0], y: B[1], z: B[2], vx: d[0] * v + rnd(-1, 1), vy: d[1] * v + rnd(-.6, 1), vz: d[2] * v + rnd(-1, 1), vida: rnd(.5, 1.3),
            tam: .3 * s, tam2: rnd(1, 1.9) * s, cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1, cor: [.95, .93, .98], alfa: .85, arrasto: 2.6, grav: -.5,
            giro: rnd(0, 6), vgiro: rnd(-1, 1), vento: .4 }); } }
  function bala(B, d, v, o) { if (balas.length > 40) balas.shift();
    balas.push({ ...o, x: B[0], y: B[1], z: B[2], vx: d[0] * v + (o.vx || 0), vy: d[1] * v, vz: d[2] * v + (o.vz || 0), t: 0, f: 0 }); }
  function andaBalas(dt) {
    for (let i = balas.length - 1; i >= 0; i--) { const b = balas[i], v = hyp(b.vx, b.vy, b.vz), n = Math.max(1, Math.ceil(v * dt / .5)); b.t += dt;
      b.vy -= b.grav * dt; let fim = b.t > 5, agua = false;
      for (let k = 0; k < n && !fim; k++) { b.x += b.vx * dt / n; b.y += b.vy * dt / n; b.z += b.vz * dt / n; if (cheio(b.x, b.y, b.z)) fim = true;
        else if (liq(b.x, b.y, b.z)) fim = agua = true;
        else if (G.ents.list.some(q => alvoBom(q) && abs(q.x - b.x) < q.w + .4 && abs(q.z - b.z) < q.w + .4 && b.y > q.y - .3 &&
              b.y < q.y + q.h + .3)) fim = true; }
      if (temFx() && (b.f -= dt) < 0) { b.f = .025;
        Fx.parte({ x: b.x, y: b.y, z: b.z, vida: rnd(.35, .7), tam: .28 * b.esc, tam2: .8 * b.esc, cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1,
              cor: [.9, .9, .96], alfa: .5, giro: rnd(0, 6) }); }
      if (!fim) continue; balas.splice(i, 1); if (b.t > 5) continue;
      if (temFx()) { if (agua) { Fx.solta('agua', b.x, b.y, b.z, { n: 2.4, esc: 2 * b.esc });
          Fx.solta('respingo', b.x, chao_(b.y) + .9, b.z, { esc: 3 * b.esc }); } else Fx.solta('explosao', b.x, b.y + .2, b.z,
            { esc: .62 * b.esc + .1, n: .7 }); } toca(agua ? 'splash' : 'explosao', b, b.esc); fereArea(b.x, b.y, b.z, b.raio, b.dano, b.elem, 10, 6);
      const D = hyp(b.x - G.player.x, b.y - G.player.y, b.z - G.player.z); if (D < 26) G.treme(.4 * (1 - D / 26)); }
  }

  // ==================================================== aeronave ====================================================
  const CY = 2.62, NAVE = { helm: [0, 5.75] }, PERFIL = [[-10, .04, 3.1, 4.7], [-8.9, .85, 1.75, 4.2], [-6.6, 1.75, .8, 3.75], [-3, 2.4, .2, 3.45],
      [1, 2.6, .05, 3.4], [4.6, 2.5, .3, 3.45], [7, 2.2, .95, 3.7], [8.8, 1.75, 1.75, 4.0]];
  const secao = z => { let i = 0; while (i < PERFIL.length - 2 && PERFIL[i + 1][0] < z) i++;
    const a = PERFIL[i], b = PERFIL[i + 1], k = clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; };
  const costado = (z, y) => { const [B, K_, T] = secao(z), q = clamp((y - K_) / (T - K_), 0, 1) ** .8; return B * (1 - (1 - q) ** 2.3) ** .62; };
  // pontos de contato do casco, balão, velas e hélices
  const PTS = (() => { const L = []; for (let z = -9.4; z <= 8.8; z += 1.3) { const [, K_, T] = secao(z); L.push([0, K_, z]);
        for (const y of [lerp(K_, T, .4), T]) { const x = costado(z, y); L.push([x, y, z], [-x, y, z]); } }
    const B = [[-9.9, .3], [-8.6, 1.9], [-6.6, 2.8], [-4.4, 3.2], [-2.2, 3.4], [0, 3.4], [2.2, 3.3], [4.4, 3], [6.6, 2.4], [8.6, 1.6], [10, .7]];
    for (const [z, r] of B) for (let i = 0; i < 8; i++) L.push([cos(i * PI / 4) * r, 10.7 + sin(i * PI / 4) * r, z - .4]);
    for (const [x, y, z] of [[7.4, 3.9, 0], [5.4, 5.3, -3.3], [7, 4.75, -1.8], [6.7, 3.2, 1.9], [4.6, 3, 2.8], [5, 4.2, -.4], [4.75, 1.95, 4.6],
          [4.75, 4.25, 4.6], [5.9, 3.1, 4.6], [3.5, 2.7, 3.4]]) L.push([x, y, z], [-x, y, z]);
    L.push([0, 5.3, -13], [0, 4.8, -11.2], [0, 3.2, 11], [0, 5.1, 10.8], [0, 1, 9.6], [0, 14.6, 9.4]); return L; })();
  // quantos pontos do casco estão dentro de matéria; para de contar quando passa de `max`
  const toques = (x, y, z, yaw, max = 1e9) => { const c = cos(yaw), s = sin(yaw); let n = 0;
    for (const p of PTS) if (cheio(x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c) && ++n > max) return n; return n; };
  // canhões: três bocas por bordo, saindo do costado abaixo das velas
  const CANHOES = [-3.7, -.6, 2.1].map(z => ({ z, y: 1.75, x: costado(z, 1.75) }));
  // as seis peças numa malha só, um osso para cada uma: o coice de cada canhão é próprio e o desenho custa uma chamada
  Reg.modelo.vc_canhoes = () => { const m = new Malha();
    for (const s of [1, -1]) CANHOES.forEach((c, i) => { const o = 'c' + i + s, x = (c.x - .06) * s; m.osso(o, 'raiz', x, c.y, c.z); m.usa(o);
      m.em({ p: [x, c.y, c.z], r: [0, -PI / 2 * s, 0] }, () => m.em({ r: [-PI / 2, 0, 0] }, () => { m.cor(0x8a4a38, { mat: 'metal' });
        m.torno([[.0, -.1], [.3, -.1], [.33, 0], [.33, .06], [.26, .1]], 0, 0, 0, 16); m.cor(0xe9b553, { mat: 'metal' });
        m.torno([[.2, .05], [.19, .55], [.15, .8], [.15, .8], [.22, .84], [.24, .95], [.22, 1.02], [.15, 1.02], [.13, .9]], 0, 0, 0, 16);
        m.cor(0x34365c, { mat: 'metal' }); m.torno([[.215, .3], [.225, .33], [.225, .4], [.21, .43]], 0, 0, 0, 16); m.cor([.1, .06, .12]);
        m.tampa(0, .9, 0, .135, 14, 1); })); }); return m; };
  function andaNave(e, dt, sub = 0) {
    const n0 = toques(e.x, e.y, e.z, e.yaw), p = e.pil, d = dt; let hit = 0; const v = hyp(e.vx, e.vy, e.vz);
    if (v * dt > .6 && sub < 6) { const n = Math.ceil(v * dt / .5); let h = 0; for (let i = 0; i < n; i++) h = Math.max(h, andaNave(e, dt / n, 9));
      return h; }
    const ok = (x, y, z, g) => toques(x, y, z, g, n0) <= n0; const nx = e.x + e.vx * d, ny = e.y + e.vy * d, nz = e.z + e.vz * d, ng = e.yaw + p.w * d;
    if (ok(nx, ny, nz, ng)) { e.x = nx; e.y = ny; e.z = nz; e.yaw = ng; return 0; }
    if (ok(e.x, e.y, e.z, ng)) e.yaw = ng; else p.w *= -.3; if (ok(e.x, ny, e.z, e.yaw)) e.y = ny;
    else { hit = Math.max(hit, abs(e.vy)); p.chao = e.vy < 0; e.vy *= -.1; } if (ok(nx, e.y, e.z, e.yaw)) e.x = nx;
    else { hit = Math.max(hit, abs(e.vx)); e.vx *= -.3; } if (ok(e.x, e.y, nz, e.yaw)) e.z = nz; else { hit = Math.max(hit, abs(e.vz)); e.vz *= -.3; }
    return hit;
  }
  const QUILHA = [-8, -4, 0, 4, 8].flatMap(z => [[0, .1, z], [1.7, 1.2, z], [-1.7, 1.2, z]]);
  function copasNoCasco(e) {
    let n = 0; const W = G.world; for (const [x, y, z] of QUILHA) { const q = paraMundo(e, x, y, z), b = W.em(q[0], q[1], q[2]); if (b > 0 && FOFO[b]) n++; }
    return n;
  }
  function fisicaNave(e, dt, motor, leme, sobe, turbo) {
    const p = e.pil, gov = freioDoMundo(e, dt); if (!temChunk(e.x, e.z)) { e.vx = e.vy = e.vz = 0; p.v = 0; return; }
    if (p.atracada) { if (abs(motor) > .1 || abs(sobe) > .1 || abs(leme) > .1) { p.atracada = 0; p.doca = null; toca('sino', e);
        } else { e.vx = e.vz = e.vy = 0; p.v = p.w = 0; e.pitch = pers(e.pitch || 0, 0, 2, dt);
        e.roll = pers(e.roll || 0, sin(G.t * .7) * .006, 2, dt); return; } }
    p.marcha = pers(p.marcha || 0, motor, 1.4, dt); const topo = Math.min(gov, turbo ? 23 : 15), alvo = p.marcha * (motor < 0 ? 5 : topo);
    p.v += (alvo - p.v) * (abs(alvo) > abs(p.v) ? .62 : motor * p.v < 0 ? .9 : .34) * dt; if (p.v > topo) p.v -= (p.v - topo) * 2 * dt;
    p.leme = pers(p.leme || 0, leme, 2.2, dt); p.w = pers(p.w, p.leme * (.2 + .42 * sm(0, 7, abs(p.v))) * (p.v < -.5 ? -1 : 1), 1.5, dt);
    p.vyA = pers(p.vyA || 0, sobe * (turbo ? 8.5 : 6), 1.6, dt); if (e.y > TETO) p.vyA = Math.min(p.vyA, 0);
    // chão e água: a quilha encosta devagar; na água ela flutua
    const fundo = piso(e.x, e.y + .6, e.z, 26, true); p.alt = fundo === null ? 26 : Math.max(0, e.y - fundo);
    if (p.vyA < 0) p.vyA = Math.max(p.vyA, -(.7 + p.alt * .8)); let vy = p.vyA + (sobe || p.alt < .6 ? 0 : sin(G.t * .8 + e.ph) * .16);
    if (liq(e.x, e.y + .8, e.z) === 1) { vy = Math.max(vy, 1.2); p.boia = 1; } else if (liq(e.x, e.y + .35, e.z) === 1) { p.boia = 1;
      vy = Math.max(vy, 0); } else p.boia = 0;
    // a copa das árvores não barra o casco, mas o empurra para cima: a nave descansa sobre a mata em vez de afundar nela
    const mata = copasNoCasco(e); if (mata) vy = Math.max(vy, mata > 1 ? .4 + Math.min(mata, 8) * .32 : -.6);
    if ((p.tAlt = (p.tAlt || 0) - dt) < 0) { p.tAlt = .2; p.altV = altura(e); }
    const fx = -sin(e.yaw), fz = -cos(e.yaw); e.vx = pers(e.vx, fx * p.v, 1.1, dt); e.vz = pers(e.vz, fz * p.v, 1.1, dt); e.vy = vy; p.chao = false;
    const b = andaNave(e, dt); if (b > 2.5) { G.treme(Math.min(.8, b * .07)); toca('bate', e, .8, .6); p.v = (e.vx * fx + e.vz * fz) * .7;
      } else if (b > .3) p.v = pers(p.v, e.vx * fx + e.vz * fz, 4, dt);
    p.velR = hyp(e.vx, e.vz); p.w = pers(p.w, p.w, 1, dt); e.dir = p.leme; e.voando = true;
    e.pitch = pers(e.pitch || 0, clamp(p.vyA * .012 - (p.v - (p.v0 ?? p.v)) / Math.max(dt, .004) * .006, -.09, .09), 1.6, dt); p.v0 = p.v;
    e.roll = pers(e.roll || 0, p.w * sm(1, 12, p.v) * .16 + (p.coice || 0), 2, dt); p.coice = pers(p.coice || 0, 0, 1.6, dt);
    p.recD = Math.max(0, (p.recD || 0) - dt); p.recE = Math.max(0, (p.recE || 0) - dt);
    if (temFx()) { p.fx = (p.fx || 0) + dt; if (p.fx > (turbo ? .05 : .13)) { p.fx = 0;
        Reg.bicho.aeronave.escape.forEach((q, i) => escapa(e, q, i ? (turbo ? 1.1 : .5) : 1.5 + (turbo ? 1 : 0), .4));
        if (p.boia && p.velR > 2) for (const s of [-1, 1]) { const q = paraMundo(e, s * 1.5, .9, -6);
          Fx.parte({ x: q[0], y: q[1], z: q[2], vx: e.vx * .5 + cos(e.yaw) * s * 2, vy: 2, vz: e.vz * .5 - sin(e.yaw) * s * 2, vida: .9, tam: .5,
                tam2: 1.8, cel: 'fumaca' + rndi(0, 3), soma: 0, luz: 1, cor: [.88, .97, 1], alfa: .7, grav: 5 }); } } }
  }
  function pilotaNave(e, dt, I) {
    const p = e.pil; if (!I.corre) p.seco = 0; const turbo = I.corre && I.z < 0 && !p.seco && p.pres > 0;
    p.pres = clamp(p.pres + (turbo ? -.07 : .05) * dt, 0, 1); if (p.pres <= 0) p.seco = 1;
    fisicaNave(e, dt, -I.z, -I.x, (I.pula ? 1 : 0) - (I.agacha ? 1 : 0), turbo);
    if (p._md && !G.md) p._md = 0; if (G.md && noJogo() && !V.sobe) bordada(e); procuraDoca(e, dt);
  }
  // Sem ninguém no timão: para aos poucos, ou mantém o rumo se o piloto automático ficou ligado
  function naveSolta(e, dt) {
    const p = e.pil; if (p.piloto && V.bordo === e) { let s = 0;
      const d = 30 + p.v * 2, h = piso(e.x - sin(e.yaw) * d, e.y + 20, e.z - cos(e.yaw) * d, 60, true); if (h !== null && h > e.y - 7) s = 1;
      if (toques(e.x + e.vx * 1.6, e.y, e.z + e.vz * 1.6, e.yaw)) { p.piloto = 0; G.aviso('Terra à frente! A nave parou', 'aviso'); }
      fisicaNave(e, dt, clamp((p.velP || 10) / 15, .2, 1), clamp(angDif(p.rumo, e.yaw) * 2, -1, 1), s, false); return; } p.piloto = 0;
    fisicaNave(e, dt, 0, 0, 0, false);
  }
  function bordada(e) {
    const p = e.pil, P = G.player, a = angDif(P.yaw, e.yaw), lado = a < 0 ? 1 : -1, k = lado > 0 ? 'recD' : 'recE'; if (p[k] > 0) return; p[k] = 1.7;
    const T = mira(150, 9).p, bx = cos(e.yaw) * lado, bz = -sin(e.yaw) * lado; p.coice = lado * .1; e.vx -= bx * 1.2; e.vz -= bz * 1.2;
    if (p.atracada) return;
    CANHOES.forEach((c, i) => setTimeout(() => { if (e.fora || G.state === 'menu') return; const q = paraMundo(e, (c.x + 1.05) * lado, c.y, c.z);
          let d = un([T[0] - q[0], T[1] - q[1] + hyp(T[0] - q[0], T[2] - q[2]) ** 2 * .0026, T[2] - q[2]]);
          if (d[0] * bx + d[2] * bz < .62) { const f = d[0] * -sin(e.yaw) + d[2] * -cos(e.yaw) > 0 ? 1 : -1;
            d = un([bx * .78 - sin(e.yaw) * f * .6, clamp(d[1], -.6, .5), bz * .78 - cos(e.yaw) * f * .6]); }
      bala(q, [d[0] + rnd(-.01, .01), d[1] + rnd(-.01, .01), d[2] + rnd(-.01, .01)], 52,
          { raio: 4.2, dano: 66, grav: 14, esc: 1.25, elem: 'fogo', vx: e.vx, vz: e.vz }); if (temFx()) clarao(q, [bx, 0, bz], 1.5);
      toca('canhao', e, 1, .9 + i * .05); G.treme(.22); p['c' + i + lado] = 1; }, i * 95));
  }
  // ---- docas ----
  // procura uma vaga encostada na marca: convés na altura do píer, bordo ou proa livres
  // A conta é cara e o píer não anda: o resultado vale por 20 s
  const vagas = new Map();
  function acosta(m) { const v = vagas.get(m.id); if (v && v.t > G.t && v.e === G.world.e) return v.b && { ...v.b }; const b = achaVaga(m);
    vagas.set(m.id, { t: G.t + 20, e: G.world.e, b }); return b && { ...b }; }
  function achaVaga(m) {
    let b = null; const y = m.y - CY - .02; for (const g of [0, 1, 2, 3]) { const yaw = -(m.rot || 0) * PI / 2 + g * PI / 2;
      for (const lado of [1, -1]) for (const zl of [-5.2, -4.4, 5]) for (let r = 2.1; r <= 9; r += .6) {
      const c = cos(yaw), s = sin(yaw), lx = (costado(zl, CY) + r - 1.2) * lado, x = m.x - lx * c - zl * s, z = m.z + lx * s - zl * c,
        nota = r * 1.2 + (zl > 0 ? 1.5 : 0) + g * .3; if (b && nota >= b.nota) break;
      if (!toques(x, y, z, yaw, 0)) { b = { x, y, z, yaw, nota, doca: { x: m.x, y: m.y, z: m.z, lado, zl } }; break; } } } return b;
  }
  function lugarNave(P) {
    const D = G.world.marcasPerto(P.x, P.z, 34, 'doca').filter(m => abs(m.y - P.y) < 14).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x,
          b.z - P.z)); for (const m of D.slice(0, 3)) { if (V.ents.some(e => e.pil.chave === 'aeronave' && hyp(e.x - m.x, e.z - m.z) < 16)) continue;
      const q = acosta(m); if (q) return q; }
    for (const h of [6, 9, 13, 18, 25, 34, 46]) for (const r of [0, 7, 12]) for (const a of r ? [0, PI / 2, -PI / 2, PI] : [0]) { const g = P.yaw + a,
        x = P.x - sin(g) * r, z = P.z - cos(g) * r, y = P.y + h;
      if (y < TETO && temChunk(x, z) && !toques(x, y, z, P.yaw, 0) && !toques(x, y - 2.5, z, P.yaw, 0)) return { x, y, z, yaw: P.yaw }; } return null;
  }
  function procuraDoca(e, dt) {
    const p = e.pil; p.td = (p.td || 0) - dt; if (p.td > 0) return; p.td = .5; p.vaga = null; if (p.atracada || p.velR > 9) return;
    const q = paraMundo(e, 0, CY, 0), L = G.world.marcasPerto(e.x, e.z, 26, 'doca').filter(m => abs(m.y - q[1]) < 12); if (!L.length) return;
    const m = L.sort((a, b) => hyp(a.x - e.x, a.z - e.z) - hyp(b.x - e.x, b.z - e.z))[0], a = acosta(m);
    if (a) p.vaga = a;
  }
  function atraca(e) { const p = e.pil, L = p.vaga; if (!L) return false; p.atr0 = { t: 0, de: [e.x, e.y, e.z, e.yaw], para: L }; p.vaga = null;
    toca('sino', e); return true; }
  function atracando(e, dt) {
    const p = e.pil, A = p.atr0; A.t = Math.min(1, A.t + dt / clamp(hyp(A.para.x - A.de[0], A.para.y - A.de[1], A.para.z - A.de[2]) / 6, 1.6, 5));
    const k = A.t * A.t * (3 - 2 * A.t), D = angDif(A.para.yaw, A.de[3]), ox = e.x, oz = e.z; e.x = lerp(A.de[0], A.para.x, k);
    e.y = lerp(A.de[1], A.para.y, k); e.z = lerp(A.de[2], A.para.z, k); e.yaw = A.de[3] + D * k; e.vx = (e.x - ox) / dt; e.vz = (e.z - oz) / dt;
    e.vy = 0; p.velR = hyp(e.vx, e.vz); p.v = 0; e.dir = D * .5;
    if (A.t >= 1) { p.atr0 = null; p.atracada = 1; p.doca = A.para.doca; e.vx = e.vz = 0; G.aviso('Nave atracada', 'dica');
      Bus.emit('atracou', p.doca); if (e === V.ent) desce(); }
  }

  // ==================================================== chão que se move: convés e baleia ====================================================
  // Quem está preso guarda onde o chão estava; no quadro seguinte anda junto com ele
  const prende = (o, e) => { o._sobre = { e, x: e.x, y: e.y, z: e.z, yaw: e.yaw }; };
  function leva(o) {
    const S = o._sobre; if (!S) return; const e = S.e; if (e.fora || abs(e.x - S.x) + abs(e.z - S.z) > 12) { o._sobre = null; return; }
    const g = e.yaw - S.yaw, c = cos(g), s = sin(g), dx = o.x - S.x, dz = o.z - S.z; const nx = e.x + dx * c + dz * s, nz = e.z - dx * s + dz * c,
      ny = o.y + e.y - S.y;
    if (o === G.player && G.world.hit(nx, ny, nz, o.w, o.h) && !G.world.hit(o.x, o.y, o.z, o.w, o.h)) { o._sobre = null; return; } o.x = nx; o.y = ny;
    o.z = nz; o.yaw += g; if (o === G.player && o.corpoYaw !== undefined) o.corpoYaw += g; S.x = e.x; S.y = e.y; S.z = e.z; S.yaw = e.yaw;
  }
  // coisas do convés: [x, z, meia largura, meia profundidade, altura]
  const MOVEIS = [[0, 1.9, .72, 1.08, 1.25], [.68, 2.1, .3, .55, 1.2], [0, 5.42, .28, .2, 1.3], [.52, 5.3, .16, .16, .9], [-.52, 5.3, .16, .16, .9],
      [-1.45, -4.6, .32, .32, .55], [-1.3, -3.9, .24, .24, .42], [1.5, 3.9, .28, .28, .5], [1.5, -4.6, .28, .28, .62], [1.35, -5.3, .28, .28, .62],
      [-1.6, 4, .28, .28, .62], [0, 7.9, 1.7, 1.05, 1.9]];
  function noConves(P, e) {
    const L = paraLocal(e, P.x, P.y, P.z), [x, y, z] = L, larg = z > -9.6 && z < 8.8 ? e.def.conves.larg(z) : 0, D = e.pil.doca,
      porta = e.pil.atracada && D && abs(z - D.zl) < 1.3 && sinal(x) === D.lado, ponte = porta && abs(x) < larg + 4.5;
    if ((abs(x) > larg + .25 && !ponte) || y < CY - 1.4 || y > CY + 9 || z < -9.4 || z > 8.9) return false;
    let nx = x, nz = z, chao = CY; for (const [mx, mz, hx, hz, h] of MOVEIS) { const a = x - mx, b = z - mz, ra = hx + P.w * .8, rb = hz + P.w * .8;
      if (abs(a) < ra && abs(b) < rb) { if (y > CY + h - .35) chao = Math.max(chao, CY + h);
        else if (ra - abs(a) < rb - abs(b)) nx = mx + sinal(a || 1) * ra; else nz = mz + sinal(b || 1) * rb; } }
    const cai = P.vy <= .01; if (y <= chao + .03 && cai || (P._sobre && cai && y < chao + .28 && P.was)) { P.y = e.y + chao; P.vy = 0;
      P.was = P.ground = true; P.fall = 0; P.lift = 0; P.noAr = 0; } if (!porta && y < CY + .75) nx = clamp(nx, -(larg - .34), larg - .34);
    nz = clamp(nz, -8.2, 6.6); if (nx !== x || nz !== z) { const q = paraMundo(e, nx, 0, nz); P.x = q[0]; P.z = q[2]; } return true;
  }
  function noDorso(o, b) { const h = chaoDorso(b, o.x, o.z); if (h === null || o.y > h + 14 || o.y < h - 2.4) return false; return h; }
  // Jardim da baleia, em coordenadas dela: tronco da cerejeira, colunas e lanternas [x, z, raio, altura]; pinheiros são cones [x, z, altura]
  const PINHO = [[-3, -4.6, 2.6], [2.9, 6.3, 2.2], [-3.3, .4, 1.9], [3.4, 1.6, 1.7], [-2.2, -9, 1.8]], RUINA = [0, -8, 2.35, .19];
  const TRONCO = [[-1.2, 4.4, .55, 4], [1.1, 7.6, .12, 1.5], [-1, 1.2, .12, 1.5], [1.5, -5, .12, 1.5], [-1.6, -5.3, .12, 1.5],
    ...[2.6, 2.6, 1.1, 2.6, 1.7, .7, 2.6].map((h, i) => { const a = i / 7 * TAU + .45; return [cos(a) * 1.92, -8 + sin(a) * 1.92, .27, h + .5]; })];
  // empurra para fora dos troncos quem anda no jardim
  function noJardim(o, b, w) {
    const L = paraLocal(b, o.x, o.y, o.z); let [x, , z] = L, mexeu = false; if (abs(x) > 6 || z < -12 || z > 10) return;
    for (const [a, c, r] of TRONCO.concat(PINHO.map(q => [q[0], q[1], q[2] * .27]))) {
      const dx = x - a, dz = z - c, d = hyp(dx, dz) || .01, k = r + w - d; if (k > 0) { x += dx / d * k; z += dz / d * k; mexeu = true; } }
    if (!mexeu) return; const q = paraMundo(b, x, 0, z); if (b.def.dorso(b, q[0], q[2]) !== null) { o.x = q[0]; o.z = q[2]; }
  }
  // chão do jardim: o dorso, mais o degrau da rotunda em ruína
  function chaoDorso(b, x, z) { const h = b.def.dorso(b, x, z); if (h === null) return null;
    const L = paraLocal(b, x, 0, z), d = hyp(L[0] - RUINA[0], L[2] - RUINA[1]);
    return h + RUINA[3] * sm(RUINA[2] + .25, RUINA[2] - .1, d); }
  // a baleia ocupa este ponto? (dorso, troncos e pinheiros): serve à câmera
  function cheioBaleia(b, x, y, z) {
    const h = b.def.dorso(b, x, z); if (h === null || y > h + 4.5) return false; if (y < h + .2) return y > h - 9; const L = paraLocal(b, x, y, z), a = y - h;
    return TRONCO.some(q => a < q[3] && hyp(L[0] - q[0], L[2] - q[1]) < q[2] + .12) ||
      PINHO.some(q => a < q[2] && hyp(L[0] - q[0], L[2] - q[1]) < q[2] * .44 * (1.08 - a / q[2]) + .1);
  }
  const baleias = () => G.ents.list.filter(q => q.tipo === 'baleia' && !q.morto);
  let listaB = [], tB = 0;
  // baleia logo abaixo de quem voa: { b, h altura do dorso }
  function baleiaSob(e) { for (const b of listaB) { if (hyp(b.x - e.x, b.z - e.z) > 34) continue; const h = b.def.dorso(b, e.x, e.z);
      if (h !== null && e.y > h - 1.5) return { b, h }; } return null; }
  const baleiaPerto = e => listaB.filter(b => hyp(b.x - e.x, b.z - e.z) < 46 && e.y > b.y - 4 &&
      e.y < b.y + 60).sort((a, b) => hyp(a.x - e.x, a.z - e.z) - hyp(b.x - e.x, b.z - e.z))[0] || null;
  function sobreBaleia(e) {                          // veículos e montarias pousados no jardim
    const p = e.pil; p.sobre = null; for (const b of listaB) { if (hyp(b.x - e.x, b.z - e.z) > 40) continue; const h = noDorso(e, b);
      if (h === false) continue; if (e.y <= h + (e._sobre && e._sobre.e === b ? .7 : .12) && e.vy <= .5) { e.y = h; e.vy = 0; e.was = e.ground = true;
        if (!e._sobre || e._sobre.e !== b) prende(e, b); noJardim(e, b, e.w * .8); p.sobre = { e: b }; p.alt = 0; return true; }
        p.alt = Math.min(p.alt ?? 99, e.y - h); }
    if (e._sobre && e._sobre.e.tipo === 'baleia') e._sobre = null; return false;
  }
  function plataformas(dt) {
    const P = G.player; for (const e of V.ents) if (e._sobre) leva(e); if (P._sobre && !V.ent) leva(P); tB -= dt;
    if (tB < 0) { tB = .5; listaB = baleias(); }
    if (V.ent) { P._sobre = null; return; }
    if (P.fly || P.morto) { P._sobre = null; V.bordo = null; return; }
    let em = null; for (const e of V.ents) if (e.pil.chave === 'aeronave' && !e.pil.chega && hyp(e.x - P.x, e.z - P.z) < 13 && noConves(P, e)) {
      em = e; break; } if (em) { if (!P._sobre || P._sobre.e !== em) prende(P, em); if (V.bordo !== em) { V.bordo = em; Bus.emit('embarcou', em); }
      return; } V.bordo = null;
    for (const b of listaB) { if (hyp(b.x - P.x, b.z - P.z) > 34) continue; let h = noDorso(P, b); const S = P._sobre;
      // andando, ninguém escorrega da borda sem querer; correndo ou pulando, sim
      if (h === false && S && S.e === b && S.pe && P.vy <= .01 && P.vy > -4 && !P.corre) { const q = paraMundo(b, S.pe[0], 0, S.pe[1]); P.x = q[0];
        P.z = q[2]; P.vx = P.vz = 0;
        h = chaoDorso(b, P.x, P.z); if (h === null) h = false; else P.y = Math.min(P.y, h); }
      if (h === false) continue; em = b; noJardim(P, b, P.w);
      if (P.vy <= .01 && P.y <= h + (S ? .3 : .04)) { P.y = h; P.vy = 0; P.was = P.ground = true; P.fall = 0; P.lift = 0; P.noAr = 0;
        if (S && S.e === b) { const L = paraLocal(b, P.x, 0, P.z); S.pe = [L[0], L[2]]; } } else if (S) S.pe = null;
      if (!P._sobre || P._sobre.e !== b) { prende(P, b);
        if (!V.dicas.baleia) { V.dicas.baleia = 1; G.aviso('Você pousou numa baleia celeste', 'titulo'); Bus.emit('pousou-baleia', b); } } return; }
    P._sobre = null;
  }
  // O jogador chama logo depois de andar. O dorso da baleia e o convés valem como chão de verdade: pose, passo, pulo e golpe não acham que ele cai.
  // Também serve a quem desce voando (criativo): encostou, pousou
  function apoia(P, dt, era) {
    if (V.ent || V.corda || P.swim || P.vy > (P.fly ? -.5 : .01) || !listaB.length && !V.ents.length) return;
    const v = P.vy, antes = P.y - v * dt + .02, S = P._sobre, chega = () => { P.fall = Math.max(v, -12); P.vy = 0; P.was = P.ground = true; };
    for (const e of V.ents) { if (e.pil.chave !== 'aeronave' || e.pil.chega || hyp(e.x - P.x, e.z - P.z) > 13) continue;
      if (P.fly && (P.y > e.y + CY + .03 || antes < e.y + CY - .3)) continue; P.was = era; const em = noConves(P, e); if (em && P.ground) return chega();
      P.was = false; if (em) return; }
    for (const b of listaB) { if (b.fora || hyp(b.x - P.x, b.z - P.z) > 34) continue; const h = chaoDorso(b, P.x, P.z);
      if (h === null || P.y > h + (S && S.e === b && S.pe ? .45 : .04) || antes < h - (P.fly ? .3 : 2.4)) continue; P.y = h; return chega(); }
  }
  function avisaQueda() {
    const P = G.player; if (P.was || P.planando || P.swim || P.fly || P.morto || V.ent || V.corda || P.vy > -14 || V.avisoQ > G.t || !noJogo()) return;
    if (altura(P) < 16 || !(liberado('grifo') || liberado('dragao'))) return; V.avisoQ = G.t + 12;
    G.aviso(G.touch ? 'Chame a montaria: ela pega você no ar!' : 'B: sua montaria pega você no ar!', 'aviso');
  }
  // descer da nave: acha chão embaixo e desliza pela corda
  function desceDaNave() {
    const e = V.bordo, P = G.player; if (!e) return false;
    for (const [lx, lz] of [[3.4, -5.4], [-3.4, -5.4], [3.4, 6], [-3.4, 6], [0, -11.5]]) { const q = paraMundo(e, lx, 0, lz),
        y = piso(q[0], e.y + 2.6, q[2], 60, true); if (y === null || G.world.hit(q[0], y + .02, q[2], P.w, P.h)) continue; let livre = true;
      for (let h = y + 1; h < e.y + CY; h += 1) if (cheio(q[0], h, q[2])) { livre = false; break; } if (!livre) continue; e.pil.piloto = 0;
      V.corda = { t: 0, e, de: [P.x, P.y, P.z], meio: [q[0], e.y + CY + .5, q[2]], para: [q[0], y + .02, q[2]],
          dur: .5 + Math.max(0, e.y + CY - y) / 15 }; V.bordo = null; P._sobre = null; toca('corda', P); return true; }
    G.aviso('Alto demais para descer pela corda', 'aviso'); return false;
  }
  function embarca(e) { const P = G.player, q = paraMundo(e, 0, CY, 4.7), alt = Math.max(0, q[1] - P.y);
    V.corda = { t: 0, e, de: [P.x, P.y, P.z], meio: [lerp(P.x, q[0], .1), q[1] + .8, lerp(P.z, q[2], .1)], para: q, dur: .5 + alt / 15, sobe: 1 };
    toca('corda', P); return true; }
  function naCorda(dt) {
    const C = V.corda, P = G.player; C.t = Math.min(1, C.t + dt / C.dur); const alt = abs(C.para[1] - C.de[1]), a = .3 / C.dur, k = C.t;
    if (C.sobe) { const q = paraMundo(C.e, 0, CY, 4.7); C.para = q; C.meio[1] = q[1] + .8; } const f = C.sobe ? 1 - a : a, m = C.meio;
    if (C.sobe ? k < f : k > f) { const q = C.sobe ? k / f : (k - f) / (1 - f), s = q * q * (3 - 2 * q); P.x = C.sobe ? lerp(C.de[0], m[0], s) : m[0];
      P.z = C.sobe ? lerp(C.de[2], m[2], s) : m[2]; P.y = C.sobe ? lerp(C.de[1], m[1], s) : lerp(m[1], C.para[1], s);
      } else { const q = C.sobe ? (k - f) / (1 - f) : k / f, A = C.sobe ? m : C.de, B = C.sobe ? C.para : m; P.x = lerp(A[0], B[0], q);
      P.z = lerp(A[2], B[2], q); P.y = lerp(A[1], B[1], q) + sin(q * PI) * .4; }
    P.vx = P.vy = P.vz = 0; P.fall = 0; P.was = P.ground = true;
    if (C.t >= 1) { V.corda = null; if (C.sobe) { V.bordo = C.e; prende(P, C.e); if (C.pilota) monta(C.e); } }
  }
  // Companheiros viajam no convés
  const POSTOS = [[-1.25, -2.5, .6], [1.25, -2.2, -.7], [0, -5.6, 0], [1.4, 1, -1.4]];
  function tripulacao() {
    if (typeof Grupo === 'undefined' || !Grupo.membros) return; const e = V.ent && V.ent.pil.chave === 'aeronave' ? V.ent : V.bordo;
    Grupo.membros.forEach((c, i) => { if (!c || c.morto) return;
        if (e) { const [x, z, g] = POSTOS[i % 4], q = paraMundo(e, x, CY, z); c.x = q[0]; c.y = q[1]; c.z = q[2]; c.vx = c.vy = c.vz = 0;
          c.was = c.ground = true; c.yaw = e.yaw + g + sin(G.t * .3 + i * 2) * .4; c.est = 'parado'; c.lift = 0; if (c.anim) c.anim.mov = 'parado';
          c.abordo = 1; } else if (c.abordo) { c.abordo = 0; const P = G.player; c.x = P.x + cos(i * 2) * 1.2; c.y = P.y + .1;
          c.z = P.z + sin(i * 2) * 1.2; } });
  }

  // ==================================================== câmera ====================================================
  function camera(dt) {
    const e = V.ent, P = G.player, C = V.cam; if (!e || !C || (G.state !== 'jogo' && G.state !== 'menu')) return null;
    const p = e.pil, f = p.f, c = f.cam, kv = clamp((p.velR || 0) / f.max, 0, 1.5), longe = G.cam3 === 2 ? 1.65 : 1; if (G.state === 'menu') dt = 0;
    C.k = Math.min(1, C.k + dt * 1.6); C.d = pers(C.d, (c.d + kv * c.dv) * longe, 2.6 + C.k * 2, dt); C.h = pers(C.h, c.h, 4, dt);
    C.om = pers(C.om, (c.ombro || 0) + (p.chave === 'dragao' && p.gk > 0 ? 4.2 : 0), 3.5, dt);
    C.mer = pers(C.mer || 0, (p.mer || 0) * .42 * (p.alt > 12 ? 1 : p.alt / 12), 4, dt);
    C.fov = pers(C.fov, kv * kv * c.fov + (p.emp > .3 ? 7 : 0) + (p.ras ? 8 : 0), 4, dt);
    if (C.alinha > 0) { C.alinha -= dt; P.yaw += angDif(e.yaw, P.yaw) * (1 - Math.exp(-dt * 3.2)); P.pitch = pers(P.pitch, c.pitch, 3, dt); }
    if (p.chave === 'moto_vapor') {                    // persegue a traseira; o mouse olha em volta e a vista volta sozinha
      C.pitch0 = C.pitch0 ?? P.pitch; const mx = angDif(P.yaw, C.yaw); C.desvio = angDif((C.desvio || 0) + mx, 0);
      if (abs(mx) > .002 || abs(P.pitch - C.pitch0) > .002) C.quieto = 0; else C.quieto += dt;
      if (C.quieto > .9 && p.velR > 3) { C.desvio = pers(C.desvio, 0, 2.6, dt); P.pitch = pers(P.pitch, c.pitch, 1.6, dt); }
      C.base = C.base === undefined ? e.yaw : C.base + angDif(e.yaw - (p.der || 0) * .16, C.base) * (1 - Math.exp(-dt * 7));
      P.yaw = C.yaw = C.base + C.desvio; C.pitch0 = P.pitch;
    }
    for (let i = 0; i < 3; i++) C.lag[i] = pers(C.lag[i], -[e.vx, e.vy, e.vz][i] * (i === 1 ? .035 : c.lag || .05) * (p.chave === 'aeronave' ? 0 : 1), 4, dt);
    G.tremor = Math.max(0, G.tremor - dt * 2.6); const q = G.tremor ** 2 * .16, sh = k => q * sin(G.t * 47 + k * 9.1) * cos(G.t * 31 + k * 5.3);
    const pb = clamp(P.pitch - C.mer, -1.45, 1.4); let yaw = P.yaw + sh(1), pit = pb + sh(2);
    const cp = cos(pb), d = [-sin(P.yaw) * cp, sin(pb), -cos(P.yaw) * cp];
    C.rol = pers(C.rol, p.chave === 'moto_vapor' ? (p.dir * sm(5, 25, p.velR) * .09 + (p.der || 0) * .1) : f.alado && p.modo === 'voo' ?
        clamp(p.w * .13, -.2, .2) : p.chave === 'aeronave' ? (e.roll || 0) * .35 : 0, 4, dt); const veloz = clamp((kv - .72) * 1.1, 0, .75),
      fov = G.opt.fov + C.fov, ly = e.y - (e.lift || 0);
    if (!G.cam3) { const a = f.assento || e.def.assento, s = sin(e.yaw), co = cos(e.yaw), y = a[1] + (f.depe ? 1.55 : .82), z = a[2] - .12,
        cx = e.x + a[0] * co + z * s, cz = e.z - a[0] * s + z * co, ar = e.pitch || 0;
      return { cam: [cx, ly + y * cos(ar) - z * sin(ar) + (p.velR > 8 ? sin(G.t * 38) * .006 : 0), cz], yaw, pitch: pit,
          roll: (e.roll || 0) * .6 + sh(3), fov, veloz }; }
    const rx = cos(P.yaw), rz = -sin(P.yaw), sb = V.sobe ? 1 - V.sobe.t : 0,
      O = [e.x + C.lag[0] + rx * C.om, ly + C.h + C.lag[1], e.z + C.lag[2] + rz * C.om];
    if (sb > 0) { const k = sb * sb; O[0] = lerp(O[0], P.x + rx * .55, k); O[1] = lerp(O[1], P.y + 1.7, k); O[2] = lerp(O[2], P.z + rz * .55, k); }
    let D = C.d; const bal = p.sobre && p.sobre.e, tapa = bal ? (x, y, z) => cheio(x, y, z) || cheioBaleia(bal, x, y, z) : cheio;
    for (let t = .6; t < C.d + .4; t += .3) if (tapa(O[0] - d[0] * t, O[1] - d[1] * t, O[2] - d[2] * t)) { D = Math.max(.7, t - .55);
      break; } C.dc = C.dc === undefined || D < C.dc ? D : pers(C.dc, D, 5, dt); D = Math.min(C.dc, C.d);
    return { cam: [O[0] - d[0] * D, O[1] - d[1] * D + .02, O[2] - d[2] * D], yaw, pitch: pit, roll: C.rol + sh(3), fov, veloz };
  }

  // A pé no convés ou no jardim da baleia: a câmera do jogador continua valendo, mas não entra na cabine, na caldeira, no balão nem nos pinheiros
  const VOLUMES = [[-1.95, 2.4, 6.6, 1.95, 4.75, 9.4], [-.75, 2.6, .7, .75, 4.2, 3.1]];
  function naPlataforma(g, dt) {
    const e = V.bordo, s = g.sis['camera-jogador'], P = g.player, b = !e && P._sobre && P._sobre.e; if (!e && !(b && b.tipo === 'baleia')) return null;
    if (V.ent || V.corda || g.state !== 'jogo' || !g.cam3 || !s) return null; const v = s.camera(g, dt); if (!v) return null;
    if (!e) return encurta(v, dt, (x, y, z) => cheioBaleia(b, x, y, z));
    // perto do timão, a vista passa por cima da cabine
    const a = paraLocal(e, P.x, P.y + 1.55, P.z), c = paraLocal(e, ...v.cam); if (c[2] > 6 && c[1] > CY + .5 && c[1] < 6.5 && a[1] > CY + 1) {
      const sobe = (6.5 - c[1]) * sm(6, 7.4, c[2]); v.cam[1] += sobe; v.pitch -= Math.atan2(sobe, 4 + hyp(c[0] - a[0], c[2] - a[2])); }
    return encurta(v, dt, (x, y, z) => { const q = paraLocal(e, x, y, z);
      return VOLUMES.some(c => q[0] > c[0] && q[1] > c[1] && q[2] > c[2] && q[0] < c[3] && q[1] < c[4] && q[2] < c[5]) ||
        hyp(q[0], q[1] - 10.7) < 3.7 && abs(q[2]) < 9; });
  }
  // traz a câmera para a frente do primeiro ponto tapado; quando desimpede, recua devagar
  function encurta(v, dt, tapa) {
    const P = G.player, m = [P.x, P.y + 1.55, P.z], n = 24; let w = 1, i = 1;
    for (; i <= n; i++) if (tapa(...m.map((q, j) => lerp(q, v.cam[j], i / n)))) { w = Math.max(.12, (i - 1.4) / n); break; }
    V.camK = i > n ? Math.min(1, (V.camK ?? 1) + dt * 1.6) : Math.min(V.camK ?? 1, w);
    if (V.camK < 1) v.cam = v.cam.map((c, j) => lerp(m[j], c, V.camK)); return v;
  }

  // ==================================================== desenho: veículo e piloto ====================================================
  // Dois ossos até um ponto (mão no guidão, pé na pedaleira). M = pose já montada na origem; polo = para onde aponta o cotovelo ou joelho
  function alcanca(ps, pai, a, b, c, alvo, polo, sg) {
    const L = ps.m.ossos, io = ps.m.io, A = L[io[a]].p, B = L[io[b]].p, C = L[io[c]].p, M = ps.matriz(pai), S = X34.pt(M, A),
      e0 = un([M[0], M[4], M[8]]), e1 = un([M[1], M[5], M[9]]), e2 = un([M[2], M[6], M[10]]), d = [alvo[0] - S[0], alvo[1] - S[1], alvo[2] - S[2]],
      t = [dot(e0, d), dot(e1, d), dot(e2, d)], pl = [dot(e0, polo), dot(e1, polo), dot(e2, polo)];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - B[0], C[1] - B[1], C[2] - B[2]], l1 = hyp(...u), l2 = hyp(...f),
      D = clamp(hyp(...t), abs(l1 - l2) + .02, (l1 + l2) * .998), g = sg * Math.acos(clamp((D * D - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)),
      cg = cos(g), s = sin(g), w = [u[0] + f[0], u[1] + cg * f[1] - s * f[2], u[2] + s * f[1] + cg * f[2]];
    const a1 = un(w), ku = dot(u, a1), a2 = un([u[0] - a1[0] * ku, u[1] - a1[1] * ku, u[2] - a1[2] * ku]), a3 = crz(a1, a2), b1 = un(t),
      kp = dot(pl, b1), b2 = un([pl[0] - b1[0] * kp, pl[1] - b1[1] * kp, pl[2] - b1[2] * kp]), b3 = crz(b1, b2),
      Q = (i, j) => b1[i] * a1[j] + b2[i] * a2[j] + b3[i] * a3[j];
    ps.r(a, Math.asin(clamp(-Q(1, 2), -1, 1)), Math.atan2(Q(0, 2), Q(2, 2)), Math.atan2(Q(1, 0), Q(1, 1))).r(b, g);
  }
  const ORIG = X34.at(0, 0, 0), corpo = { o: [0, 0, 0], e0: [1, 0, 0], e1: [0, 1, 0], e2: [0, 0, 1], es: 1 };
  const noCorpo = q => { const d = [q[0] - corpo.o[0], q[1] - corpo.o[1], q[2] - corpo.o[2]], k = 1 / corpo.es;
    return [dot(corpo.e0, d) * k, dot(corpo.e1, d) * k, dot(corpo.e2, d) * k]; };
  function ajustaPiloto(ps) {
    const e = V.ent; if (!e || V.sobe || !e.pose || !e.pose.W) return; const p = e.pil, f = p.f, kv = clamp((p.velR || 0) / f.max, 0, 1.2),
      vp = e.pose, maos = f.maos || e.def.maos, W = [];
    if (p.chave === 'moto_vapor') ps.soma('tronco', -.16 - kv * .24, 0, -(p.dir || 0) * .1).soma('peito', -.1 - kv * .12).soma('cabeca',
        .22 + kv * .3); else if (f.alado) ps.soma('tronco', -.1 - kv * .22 - (p.mer || 0) * .25).soma('peito', -.05 - kv * .1).soma('cabeca',
        .12 + kv * .25); else if (f.depe) ps.soma('tronco', -.04, (p.leme || 0) * .1, 0);
    ps.montaM(ORIG); const solta = G.md && p.chave === 'mecha';
    if (maos) maos.forEach((m, i) => { const s = i ? 'E' : 'D'; let osso = f.ossoMao, q = m;
        if (f.depe) { const g = (p.leme || 0) * .55 + (i ? PI - .35 : .35), c = vp.m.ossos[vp.m.io.timao].p;
          q = [c[0] + cos(g) * .4, c[1] + sin(g) * .4, 5.6]; osso = 'corpo'; } const T = noCorpo(vp.ponto(osso, q));
        alcanca(ps, 'ombro' + s, 'braco' + s, 'antebraco' + s, 'mao' + s, [T[0], T[1] + .02, T[2] + .06], [i ? -.75 : .75, -.75, .25], 1);
        ps.r('mao' + s, -.15, 0, 0).r('dedos' + s, 0, 0, i ? 1.45 : -1.45); });
    const pes = f.pes; if (pes) pes.forEach((m, i) => { const s = i ? 'E' : 'D',
          T = noCorpo(vp.ponto(p.chave === 'moto_vapor' || p.chave === 'mecha' ? 'corpo' : 'peito', m));
        alcanca(ps, 'quadril', 'coxa' + s, 'canela' + s, 'pe' + s, [T[0], T[1] + .08, T[2]], [i ? -.5 : .5, .5, -1], -1); ps.r('pe' + s, .1, 0, 0);
        });
  }
  function assentaPiloto(cam, dt) {
    const e = V.ent, P = G.player, f = e.pil.f, ps = e.pose; if (!ps || !ps.W) return; const alt = P.visual && P.visual.altura || 1.72,
      es = alt / 1.7, M = ps.matriz(e.def.assentoOsso), q = X34.pt(M, f.assento || e.def.assento);
    let e0 = un([M[0], M[4], M[8]]), e2 = un([M[2], M[6], M[10]]), e1 = crz(e2, e0);
    let yaw = Math.atan2(e2[0], e2[2]), pit = Math.asin(clamp(-e2[1], -1, 1)), rol = Math.atan2(e0[1], e1[1]); if (f.depe) { pit *= .4; rol *= .4; }
    const cy = cos(yaw), sy = sin(yaw), cx = cos(pit), sx = sin(pit), cz = cos(rol), sz = sin(rol);
    e0 = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz]; e1 = [-cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz];
    e2 = [sy * cx, -sx, cy * cx];
    const h = f.depe ? 0 : .8 * es, o = [q[0] - e1[0] * h, q[1] - e1[1] * h, q[2] - e1[2] * h]; Object.assign(corpo, { o, e0, e1, e2, es });
    let x = o[0] + cam[0], y = o[1] + cam[1], z = o[2] + cam[2], mov = f.depe ? 'parado' : 'monta'; const S = V.sobe;
    if (S) { const k = S.t * S.t * (3 - 2 * S.t); x = lerp(S.de[0], x, k); y = lerp(S.de[1], y, k) + sin(S.t * PI) * (.7 + abs(y - S.de[1]) * .16);
      z = lerp(S.de[2], z, k); yaw = S.yaw + angDif(yaw, S.yaw) * k; pit *= k; rol *= k; mov = S.t < .8 ? 'pula' : mov; }
    P.x = x; P.y = y; P.z = z; P.lift = 0; P.corpoYawDono = true; P.corpoYaw = yaw; P.corpoPitch = pit; P.corpoRoll = rol;
    P.ajustaPose = ajustaPiloto; P.maos = MAOS_VAZIAS; P.oculto = !G.cam3; const A = P.anim && P.anim._vc ? P.anim : { _vc: 1 }; P.anim = A;
    const p = e.pil; Object.assign(A, { mov, vel: Math.min(14, p.velR || 0), fase: 0, vy: S ? 3 : 0, acao: undefined, k: undefined,
          olhaY: clamp(angDif(P.yaw, yaw), -1.15, 1.15), olhaP: clamp(P.pitch, -.6, .5), expr: P.dor > .35 ? 'dor' : p.emp > .4 || p.ras ||
            p.gk > 0 || p.mer > .5 ?
          'determinado' : p.modo === 'voo' && p.velR > 12 ? 'feliz' : 'neutro' });
  }
  const MAOS_VAZIAS = { D: null, E: null };
  function desenhaUm(e, R, cam) {
    const d = e.def, p = e.pil, dx = e.x - cam[0], dy = e.y - cam[1], dz = e.z - cam[2], d2 = dx * dx + dz * dz, lim = d.longe || 200;
    if (d2 > lim * lim) return; const D = hyp(dx, dy + 2, dz), r = p.chave === 'aeronave' ? 18 : p.chave === 'dragao' ? 12 : 5, cd = G.camDir;
    if (D > r + 4 && (dx * cd[0] + (dy + 2) * cd[1] + dz * cd[2]) < -r) return;
    let m; try { m = R.malha(typeof d.modelo === 'function' ? d.modelo(e) : d.modelo); } catch (x) { return; }
    if (!e.pose || e.pose.m !== m) e.pose = new Pose(m); const ps = e.pose; ps.zera(); d.anima(e, ps, G.t, G); retoca(e, ps); const kb = p.mola || 0;
    const ly = p.chave === 'moto_vapor' && p.mano ? .5 : p.giroQ ? p.f.h * .5 : 0, up = ly ? 1 : 0; let y = dy - (e.lift || 0) + kb;
    const yaw = e.yaw + (p.lado || 0), rol = (e.roll || 0) + (p.giroQ || 0);
    if (up) { const b = X34.tr(X34.rz(X34.rx(X34.ry(X34.at(dx, y + ly, dz), yaw), e.pitch || 0), rol), 0, -ly, 0);
      ps.montaM(e.escala !== 1 ? X34.sc(b, e.escala, e.escala, e.escala) : b); } else ps.monta(dx, y, dz, yaw, e.escala, e.pitch || 0, rol);
    const L = G.world.light(e.x, e.y + Math.min(e.h * .6, 1.8), e.z).slice(); if (!temChunk(e.x, e.z)) { L[0] = L[1] = L[2] = 0; L[3] = 1; }
    R.desenha(m, ps.mats, { luz: L, flash: e.flash > 0 ? [1, .55, .5, e.flash * .6] : e.brilho || null, alfa: e.alfa, traco: d.traco ?? 1 });
    if (p.chave === 'aeronave') bocas(e, R, L, cam);
    farol(e, R, cam);
  }
  // acertos por cima da animação do modelo: asa recolhida no mergulho, coice do canhão, cabeça que olha para a mira
  function retoca(e, ps) {
    const p = e.pil, F = Reg.feras; if (p.chave === 'grifo' && p.mer > .02) { const k = p.mer;
      for (const [s, j] of [['D', 1], ['E', -1]]) ps.soma('aR' + s, 0, -j * .75 * k, -j * .1 * k).soma('aB' + s, 0, -j * .55 * k, 0).soma('aC' + s, 0,
          -j * .7 * k, 0); ps.soma('pescoco', -.3 * k); }
    if (p.chave === 'dragao') { if (p.mer > .02 && F && F.asaDragao) { const k = p.mer * .62;
        for (const [s, j] of [['D', 1], ['E', -1]]) F.asaDragao(ps, s, j, lerp(.06, .62, k / .62), .1, 0, 0, -.1); }
      if (e === V.ent && p.gk > 0 && p.gk < .8) { const a = clamp(angDif(G.player.yaw, e.yaw), -.8, .8),
          b = clamp(G.player.pitch - (e.pitch || 0), -.5, .5); for (let i = 1; i < 6; i++) ps.soma('pe' + i, b * .13, a * .13); } }
    if (p.chave === 'mecha') { if (p.recuo > .02) ps.t('bracoD', 0, 0, p.recuo * .26).soma('corpo', p.recuo * .03, -p.recuo * .05);
      if (p.agach > .02) ps.t('quadril', 0, ps.D[ps.i('quadril') * 3 + 1] - p.agach * .9, 0); }
  }
  let poseC = null;
  function bocas(e, R, L, cam) {
    let m; try { m = R.malha('vc_canhoes'); } catch (x) { return; } if (!poseC || poseC.m !== m) poseC = new Pose(m); const p = e.pil; poseC.zera();
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const k = 'c' + i + s; p[k] = Math.max(0, (p[k] || 0) - 2.1 * V.dt); poseC.t(k, -p[k] * .45 * s); }
    poseC.montaM(e.pose.matriz('corpo')); R.desenha(m, poseC.mats, { luz: L, traco: .8, sombra: false }); if (p.atracada && p.doca) prancha(e, R, L, cam);
  }
  function prancha(e, R, L, cam) { const D = e.pil.doca, l = e.def.conves.larg(D.zl), t = T.tabua ?? T.tabuas ?? 0, n = 3.4,
      a = paraMundo(e, (l + n / 2 - .5) * D.lado, CY + .03, D.zl);
    R.box(X34.sc(X34.ry(X34.at(a[0] - cam[0], a[1] - cam[1], a[2] - cam[2]), e.yaw), n, .1, 1.7), [1, .86, .66], 0, L, [t, t, t], 1); }
  function farol(e, R, cam) {
    const q = e.def.farol, N = G.sky ? G.sky.night : 0; if (!q || !e.montado || N < .12 || typeof Fx === 'undefined' || !Fx.cel) return;
    const p = e.pose, a = p.ponto('corpo', q), b = p.ponto('corpo', [q[0], q[1] - .8, q[2] - (e.pil.chave === 'moto_vapor' ? 9 : 14)]),
      k = Math.min(1, N * 1.5), d = un(crz([b[0] - a[0], b[1] - a[1], b[2] - a[2]], un([a[0] + b[0], a[1] + b[1], a[2] + b[2]]))), w = 1.9,
      u = Fx.cel.brilho, C = [.5 * k, .4 * k, .22 * k, 1]; R.letreiro(a[0], a[1], a[2], 1.3, 1.3, u, [1.5 * k, 1.2 * k, .7 * k, 1], true);
    const um = (u[0] + u[2]) / 2, vm = (u[1] + u[3]) / 2;
    R.quad([a[0] - d[0] * .1, a[1] - d[1] * .1, a[2] - d[2] * .1], [a[0] + d[0] * .1, a[1] + d[1] * .1, a[2] + d[2] * .1],
        [b[0] + d[0] * w, b[1] + d[1] * w, b[2] + d[2] * w], [b[0] - d[0] * w, b[1] - d[1] * w, b[2] - d[2] * w], [u[0], u[1], u[2], vm], C, true);
  }
  // riscos de vento em volta da câmera quando passa da velocidade de cruzeiro
  let tR = 0; function riscos(dt) { const e = V.ent; if (!e || !temFx() || /^(nao|baixa)$/.test(Graf.v('part'))) return;
    const v = hyp(e.vx, e.vy, e.vz), k = clamp((v - 17) / 20, 0, 1); if (k <= 0) return; tR += dt * k * 34;
    const c = G.cam0, d = [e.vx / v, e.vy / v, e.vz / v];
    while (tR > 1) { tR--; const a = rnd(0, TAU), r = rnd(3, 11), s = un(crz(d, [0, 1, .01])), u = crz(s, d), f = rnd(14, 34);
      Fx.parte({ x: c[0] + d[0] * f + (s[0] * cos(a) + u[0] * sin(a)) * r, y: c[1] + d[1] * f + (s[1] * cos(a) + u[1] * sin(a)) * r,
            z: c[2] + d[2] * f + (s[2] * cos(a) + u[2] * sin(a)) * r, vx: -d[0] * 3, vy: -d[1] * 3, vz: -d[2] * 3, vida: rnd(.25, .5), tam: .05,
            tam2: .05, cel: 'faisca', estica: .5 + k * .6, cor: [.9, .96, 1], forca: .8, soma: .8, alfa: .5, curva: 3 }); } }

  // ==================================================== som contínuo do motor e do vento ====================================================
  const Motor = (() => {
    let n = null, tipo = null, fase = 0; const ctx = () => G && G.snd && G.snd.on && (G.snd.x || G.snd.ctx) || null;
    const nasce = () => { const x = ctx(); if (!x || n) return;
      try { const b = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const sai = x.createGain(); sai.gain.value = 0;
        sai.connect(G.snd.fx || x.destination); const laco = (f, q, t) => { const s = x.createBufferSource(); s.buffer = b; s.loop = true;
          const k = x.createBiquadFilter(); k.type = t; k.frequency.value = f; k.Q.value = q; const g = x.createGain(); g.gain.value = 0;
          s.connect(k); k.connect(g); g.connect(sai); s.start(); return { s, k, g }; }, osc = (t, f) => { const s = x.createOscillator(); s.type = t;
          s.frequency.value = f; const k = x.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = 300; const g = x.createGain();
          g.gain.value = 0; s.connect(k); k.connect(g); g.connect(sai); s.start(); return { s, k, g }; };
      n = { x, b, sai, vento: laco(500, .7, 'bandpass'), chia: laco(3200, .6, 'highpass'), m1: osc('sawtooth', 50), m2: osc('square', 75) };
      sai.gain.setTargetAtTime(1, x.currentTime, .15); } catch (e) { n = null; } };
    const puf = (f, q, dur, v) => { const x = n.x, s = x.createBufferSource(), k = x.createBiquadFilter(), g = x.createGain(), t = x.currentTime;
      s.buffer = n.b; k.type = 'bandpass'; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(Math.max(60, f * .35), t + dur);
      k.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(k); k.connect(g); g.connect(n.sai);
      s.start(t, Math.random() * 1.5, dur + .05); };
    const para = () => { if (!n) return; const v = n; n = null; tipo = null;
      try { v.sai.gain.setTargetAtTime(0, v.x.currentTime, .12);
        setTimeout(() => { for (const k of ['vento', 'chia', 'm1', 'm2']) v[k].s.stop(); v.sai.disconnect(); }, 700); } catch (e) {} };
    return { get on() { return !!n; }, liga(t) { para(); tipo = t; nasce(); }, para,
        atual(e, dt) { if (!n) { if (tipo || V.ent) { tipo = e.pil.chave; nasce(); } if (!n) return; } tipo = e.pil.chave;
        const p = e.pil, t = n.x.currentTime, S = (q, v) => q.setTargetAtTime(v, t, .07), v = p.velR || 0, k = clamp(v / p.f.max, 0, 1.4),
          parado = G.state === 'menu' ? 0 : 1; S(n.sai.gain, parado);
        S(n.vento.g.gain, (tipo === 'moto_vapor' ? .1 : tipo === 'mecha' ? .02 : .2) * k * k);
        S(n.vento.k.frequency, 260 + 900 * k + 90 * sin(G.t * 1.7));
        const laco = V.ent && G.snd.veiculo ? .3 : 1,            // audio.js já toca o laço do motor de quem pilota
          gas = laco * (tipo === 'moto_vapor' ? 1 : tipo === 'aeronave' ? .7 : tipo === 'mecha' ? .55 : 0), r = tipo === 'moto_vapor' ? 34 + v * 3.1 :
          tipo === 'aeronave' ? 30 + v * 1.6 : 38 + v * 3;
        S(n.m1.g.gain, .05 * gas * (.6 + k * .5)); S(n.m1.s.frequency, r); S(n.m1.k.frequency, 160 + 420 * k);
        S(n.m2.g.gain, .022 * gas * (.5 + k * .6)); S(n.m2.s.frequency, r * 1.5);
        S(n.chia.g.gain, p.emp > 0 || (G.I && G.I.corre && p.pres > 0 && !p.seco && gas && v > 4) ? .05 : 0);
        if (gas) { fase += dt * (tipo === 'moto_vapor' ? 5 + v * .75 : tipo === 'aeronave' ? 3 + k * 5 : 2 + v);
          if (fase > 1) { fase %= 1; puf(tipo === 'aeronave' ? 420 : 900, 1.2, .09 + .05 / (1 + k * 3), .1 * gas * (1 - k * .35)); }
          } else if (Math.floor((e._fv || 0) / TAU) !== p.nbS && p.modo === 'voo') { p.nbS = Math.floor((e._fv || 0) / TAU);
          puf(tipo === 'dragao' ? 260 : 480, .7, tipo === 'dragao' ? .5 : .3, tipo === 'dragao' ? .5 : .26); } },
      nivel: () => n };
  })();

  // ==================================================== aulas: dicas de comando que somem depois de aprendidas ====================================================
  // [chave, teclas, texto, segundos de uso até aprender, está usando?, vale agora?]. Quem só olha também aprende, bem mais devagar.
  const noAr = p => p.modo === 'voo', emTerra = p => p.modo !== 'voo';
  const GALOPE = [['anda', 'W A S D', 'anda', 3, (p, I) => p.velR > 1 && (I.x || I.z), emTerra],
      ['galopa', 'Shift', 'galopa', 1.5, (p, I) => I.corre && p.velR > 5, emTerra],
    ['decola', 'Espaço', 'decola', .6, noAr, emTerra], ['aponta', 'mouse', 'aponta o voo', 7, p => p.velR > 9, noAr],
      ['asas', 'W', 'bate asas', 4, (p, I) => I.z < -.3, noAr],
    ['sobe', 'Espaço', 'sobe', 1.4, (p, I) => I.pula, noAr], ['mergulha', 'C', 'mergulha', 1.2, p => p.mer > .5, noAr]];
  const AULAS = {
    moto_vapor: [['guia', 'W A S D', 'guia', 4, (p, I) => p.velR > 3 && (I.x || I.z)],
        ['turbo', 'Shift', 'turbo a vapor', 1.5, (p, I) => I.corre && p.velR > 6],
      ['derrapa', 'Espaço', 'salta e, na curva, derrapa', 1.6, p => p.der || p.ar > .25], ['desce', 'E', 'desce', 2]],
    grifo: [...GALOPE, ['garra', 'esq', 'garra', .5, p => p.gk > 0], ['tonel', 'Q', 'gira de lado', .5, p => p.esq > 0, noAr],
        ['pousa', 'E', 'pousa', 1, null, noAr],
      ['desce', 'E', 'desce', 2, null, emTerra]],
    dragao: [...GALOPE, ['sopro', 'esq', 'sopro', 1.6, p => p.gk > 0], ['rasante', 'dir', 'rasante', 1.2, p => p.ras > 0],
        ['pousa', 'E', 'pousa', 1, null, noAr],
      ['desce', 'E', 'desce', 2, null, emTerra]],
    aeronave: [['marcha', 'W S', 'marcha', 4, (p, I) => I.z], ['leme', 'A D', 'leme', 3, (p, I) => I.x],
        ['altura', 'Espaço C', 'sobe e desce', 2.5, (p, I) => I.pula || I.agacha],
      ['canhoes', 'esq', 'canhões', .9, p => p.recD > 0 || p.recE > 0], ['larga', 'E', 'larga o timão', 2, null, p => !p.vaga]],
    mecha: [['anda', 'W A S D', 'anda', 3, (p, I) => p.velR > 1 && (I.x || I.z)], ['garra', 'esq', 'garra', .6, p => p.gk > 0 && p.gn === 'garra'],
      ['canhao', 'dir', 'canhão', 1, p => p.tiro > 0], ['jato', 'Espaço', 'salta; segure para o jato', 1.2, (p, I) => I.pula && p.ar > .1],
      ['pisao', 'C', 'pisão', .5, p => p.bomba || p.gk > 0 && p.gn === 'pisao'], ['desce', 'E', 'desce', 2]],
    bordo: [['volta', 'B', 'volta ao timão', 1]],
  };
  // as mesmas aulas com o controle na mão: ações de js/controle.js
  const NO_CTL = { 'W A S D': 'LS', W: 'LS', 'W S': 'LS', 'A D': 'LS', Shift: 'agacha', Espaço: 'pulo', C: 'esquiva', 'Espaço C': 'pulo esquiva', E: 'interage', Q: 'magia',
    B: 'monta', esq: 'golpe', dir: 'usar', mouse: 'RS' };
  const RATO = l => `<svg viewBox="0 0 20 26" width="17" height="22" aria-hidden="true"><path d="M10 1.4c4.7 0 8 3.2 8 8v7.2c0 4.7-3.3 8-8 8s-8-3.3-8-8V9.4c0-4.8 3.3-8 8-8z"
 fill="#0d1230" stroke="#f5f7ff" stroke-width="1.8"/>${l === 'esq' ? '<path d="M9.1 2.3C5.2 2.7 2.9 5.3 2.9 9.4v1.7h6.2z" fill="#f3cf7a"/>' : l === 'dir' ?
    '<path d="M10.9 2.3c3.9.4 6.2 3 6.2 7.1v1.7h-6.2z" fill="#f3cf7a"/>' : ''}<path d="M10 2v9.2M2.6 11.2h14.8" stroke="#f5f7ff" stroke-width="1.3"/></svg>`;
  const CSS_AULA = `#vc-aula{position:fixed;left:50%;bottom:110px;z-index:11;display:flex;gap:7px;transform:translateX(-50%);pointer-events:none;
  opacity:0;transition:opacity .25s;
font:700 13.5px/1.2 "M PLUS Rounded 1c",system-ui,sans-serif;color:var(--texto,#f5f7ff);white-space:nowrap}#vc-aula.on{opacity:1}
#vc-aula .q{display:flex;align-items:center;gap:8px;padding:5px 15px 5px 7px;background:rgba(13,18,52,.8);
  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);
animation:vc-vem .3s both;transition:opacity .35s .45s,transform .35s .45s,background .2s}#vc-aula .q i{display:flex;gap:3px;font-style:normal;
  align-items:center}
#vc-aula .q.ok{background:rgba(120,88,24,.92);color:#ffe9b0;opacity:0;transform:translateY(-12px)}#vc-aula .tecla{font-size:12.5px;min-width:1.9em}
@keyframes vc-vem{from{opacity:0;transform:translateY(10px)}}.semhud #vc-aula,.modo-toque #vc-aula{display:none}`;
  const Aula = { el: null, sig: '', saindo: 0 };
  const idAula = (c, q) => c + '.' + q[0], soube = (c, q) => (V.dicas[idAula(c, q)] || 0) >= 1;
  function aprende(c, k, n) { const q = AULAS[c] && AULAS[c].find(a => a[0] === k);
    if (q) V.dicas[idAula(c, q)] = Math.min(1, (V.dicas[idAula(c, q)] || 0) + n / q[3]); }
  function aulas(dt) {
    const e = V.ent, b = !e && V.bordo && !V.corda, vale = noJogo() && !Roda.aberta && !G.touch && (e && !V.sobe || b);
    if (Aula.saindo > 0) Aula.saindo -= dt;
    if (!vale) { if (Aula.sig) { Aula.sig = ''; Aula.el.classList.remove('on'); } return; }
    const c = e ? e.pil.chave : 'bordo', p = (e || V.bordo).pil, I = G.I || {};
    const L = AULAS[c].filter(q => !soube(c, q) && (!q[5] || q[5](p))).slice(0, innerWidth < 1000 ? 3 : 5), antes = Aula.sig;
    for (const q of AULAS[c]) if (!soube(c, q) && q[4] && (!q[5] || q[5](p) || q[0] === 'decola') && q[4](p, I)) aprende(c, q[0], dt);
    for (const q of L) aprende(c, q[0], dt * q[3] / 75); if (Aula.saindo > 0) return; const sig = c + L.map(q => q[0]).join() + (Controle.on ? '|' + Controle.estilo : ''); if (sig === antes) return;
    if (!Aula.el) { const s = document.createElement('style'); s.textContent = CSS_AULA; document.head.append(s);
      Aula.el = document.createElement('div'); Aula.el.id = 'vc-aula';
      document.body.append(Aula.el); }
    // o que acabou de ser aprendido acende em dourado e sai; só depois a fila anda
    const fora = [...Aula.el.children].filter(n => antes.startsWith(c) && !n.classList.contains('ok') && (V.dicas[n.dataset.k] || 0) >= 1);
    if (fora.length) { for (const n of fora) n.classList.add('ok'); Aula.saindo = .85; return; }
    Aula.sig = sig; Aula.el.style.zoom = Reg.kitHud && Reg.kitHud.escala || 1; Aula.el.classList.toggle('on', L.length > 0);
    Aula.el.innerHTML = L.map(q => `<span class="q" data-k="${idAula(c, q)}"><i>${Controle.on ? Controle.glifos(NO_CTL[q[1]] || 'A') : /^(esq|dir|mouse)$/.test(q[1]) ? RATO(q[1]) :
      q[1].split(' ').map(t => `<kbd class="tecla">${t}</kbd>`).join('')}</i>${q[2]}</span>`).join('');
  }
  // O que a tecla E faz agora, quando vale a pena avisar (doca, baleia). No toque o convite é também o botão de descer.
  function convite() {
    const e = V.ent; if (!e || V.sobe) return null;
    const p = e.pil, faz = (rotulo, nome, x, y, z) => ({ rotulo, nome, x, y, z, raio: 99, usa: usaE, _vc: 1 });
    if (p.atr0 || p.pousa === 1) return null; if (p.vaga) return faz('Atracar', 'Doca', p.vaga.doca.x, p.vaga.doca.y + 1, p.vaga.doca.z);
    const b = p.f.alado && p.modo === 'voo' && baleiaPerto(e); if (b) return faz('Pousar no dorso', b.def.nome, b.x, b.y + 13, b.z);
    if (!G.touch) return null;
    return { ...faz(p.chave === 'aeronave' ? 'Largar o timão' : p.modo === 'voo' ? 'Pousar' : 'Descer', e.def.nome), comum: 1 };
  }
  // Corpo dos veículos parados: o jogador esbarra em vez de atravessar. [distância para trás, raio]
  const CORPO = { moto_vapor: [[-.75, .4], [.6, .42]], grifo: [[-.7, .55], [.6, .6]], dragao: [[-2.2, .9], [0, 1.3], [2, 1]], mecha: [[0, 1]] };
  function esbarra() {
    const P = G.player; if (V.ent || V.corda || V.bordo || P.fly || P.morto || !noJogo()) return;
    for (const e of V.ents) { const C = CORPO[e.pil.chave];
      if (!C || e.pil.chega || abs(P.x - e.x) + abs(P.z - e.z) > 7 || P.y > e.y + e.pil.f.h * .75 || P.y + P.h < e.y) continue;
      for (const [z, r] of C) { const q = paraMundo(e, 0, 0, z), dx = P.x - q[0], dz = P.z - q[2], d = hyp(dx, dz) || .01, k = r + P.w - d;
        if (k <= 0) continue;
        const x = P.x + dx / d * k, w = P.z + dz / d * k; if (!G.world.hit(x, P.y + .02, w, P.w, P.h)) { P.x = x; P.z = w; } } }
  }

  // ==================================================== marcas do mundo e interação ====================================================
  function marcas() {
    const P = G.player, W = G.world; for (const m of W.marcasPerto(P.x, P.z, 120, 'veiculo')) {
      if (V.marc.has(m.id) || !FICHA[m.quem] || !temChunk(m.x, m.z)) continue; const yaw = -(m.rot || 0) * PI / 2;
      let L = { x: m.x, y: m.y, z: m.z, yaw };
      if (m.quem === 'aeronave') { L = acosta(m);
        if (!L) { for (const h of [4, 7, 11, 16, 24]) if (!toques(m.x, m.y + h, m.z, yaw)) { L = { x: m.x, y: m.y + h, z: m.z, yaw }; break; } }
        if (!L) { V.marc.set(m.id, null); continue; } } else if (bate(m.x, m.y + .02, m.z, FICHA[m.quem].w, FICHA[m.quem].h)) { L = null;
        for (const [a, b] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [2.5, 2.5], [-2.5, 2.5], [2.5, -2.5], [-2.5, -2.5], [4, 0], [-4, 0], [0, 4],
              [0, -4]]) { const y = piso(m.x + a, m.y + 1.2, m.z + b, 3);
          if (y !== null && !bate(m.x + a, y + .02, m.z + b, FICHA[m.quem].w, FICHA[m.quem].h)) { L = { x: m.x + a, y, z: m.z + b, yaw }; break; } }
        if (!L) { V.marc.set(m.id, null); continue; } }
      const e = cria(m.quem, L.x, L.y, L.z, L.yaw, { marca: m.id }); if (!e) continue; V.marc.set(m.id, e); e.was = true;
      if (L.doca) { e.pil.atracada = 1; e.pil.doca = L.doca; } }
    // guarda o que ficou para trás
    for (const e of V.ents.slice()) { if (e === V.ent || e === V.bordo || e.pil.chega) continue; const d = hyp(e.x - P.x, e.z - P.z);
      if (e.pil.marca ? d > 180 || (d > 60 && e.pil.usado && e.pil.so > 45) : d > 150) some(e); }
  }
  // o que dá para fazer aqui: [{ rotulo, nome, x, y, z, raio, usa, prio }]
  function ofertas() {
    const P = G.player, L = []; if (V.ent || V.corda || P.morto) return L; const b = V.bordo;
    if (b) { const q = paraMundo(b, 0, CY + 1, 5.4), l = paraLocal(b, P.x, P.y, P.z);
      L.push({ rotulo: 'Assumir o timão', nome: b.def.nome, x: q[0], y: q[1], z: q[2], raio: 2.7, prio: 6,
            usa: () => { b.pil.usado = 1; return monta(b); } });
      if (hyp(l[0], l[2] - 5.4) > 2 && !b.pil.atracada && abs(l[0]) > .9) L.push({ rotulo: 'Descer pela corda', nome: '', x: P.x, y: P.y + 1, z: P.z,
            raio: 2, prio: -2, usa: desceDaNave }); return L; }
    for (const e of V.ents) { const p = e.pil; if (p.chega) continue;
      if (p.chave === 'aeronave') { const l = paraLocal(e, P.x, P.y, P.z);
        if (abs(l[0]) < 6 && abs(l[2]) < 12 && l[1] > -40 && l[1] < CY + 1) L.push({ rotulo: 'Embarcar', nome: e.def.nome, x: P.x, y: P.y + 1.5,
              z: P.z, raio: 3, prio: 0, usa: () => embarca(e) }); continue; }
      L.push({ rotulo: p.f.alado ? 'Montar' : 'Pilotar', nome: e.def.nome, x: e.x, y: e.y + 1, z: e.z, raio: p.f.raio, prio: 1,
            usa: () => { p.usado = 1; return monta(e); } }); } return L;
  }
  const temInter = () => typeof Interacao !== 'undefined' && Interacao.provedor;
  function usaE() {                                  // tecla E enquanto pilota
    const e = V.ent, p = e.pil; aprende(p.chave, p.chave === 'aeronave' ? 'larga' : p.modo === 'voo' ? 'pousa' : 'desce', 1);
    if (p.chave === 'aeronave') { if (p.vaga && !p.atr0) return atraca(e); if (p.atr0) return true; return desce(); }
    if (p.f.alado && p.modo === 'voo') { const y = piso(e.x, e.y, e.z, 260, true), a = y !== null && liq(e.x, y - .3, e.z);
      p.naBaleia = baleiaPerto(e); p.local = p.naBaleia ? undefined : lugarPouso(e);
      if (a && !p.naBaleia && !p.local) { G.aviso('Só água aí embaixo: voe até terra firme', 'aviso'); return true; } p.pousa = 1;
      p.querDescer = 1; return true; } if (p.chave === 'moto_vapor' && p.velR > 7) { p.freia = 1; return true; } return desce();
  }
  function usaB() { if (V.corda) return; const e = V.ent;
    if (e) { if (e.pil.f.alado && e.pil.modo === 'voo') {
        if (e.pil.alt > 9 && !G.player.tipoAsa && !(V.querSalto > G.t)) { V.querSalto = G.t + 2.5;
          G.aviso(`Você está a ${Math.round(e.pil.alt)} m do chão: B de novo para saltar`, 'aviso'); return; }
        V.querSalto = 0; desce({ salta: true }); return; }
      if (e.pil.chave === 'moto_vapor' && e.pil.ar > .2) { desce({ salta: true }); return; } desce(); return; }
    if (V.bordo) { aprende('bordo', 'volta', 1); monta(V.bordo); return; } const P = G.player,
      q = V.ents.filter(x => !x.pil.chega && x.pil.chave !== 'aeronave' &&
        hyp(x.x - P.x, x.y - P.y, x.z - P.z) < x.pil.f.raio).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0];
    if (q) { q.pil.usado = 1; monta(q); return; } chama(); }
  function libera(k, mudo) { if (!FICHA[k] || V.liberados.has(k)) return false; V.liberados.add(k); if (!V.ultimo) V.ultimo = k;
    if (!mudo) G.aviso(`${FICHA[k].nome} é seu: B chama, segure B para escolher`, 'dica'); Bus.emit('veiculo-novo', k); return true; }
  function confereMochila() { for (const s of G.player.bag.s) if (s && s.id >= 256 && ITEMS[s.id] && ITEMS[s.id].veiculo) libera(ITEMS[s.id].veiculo); }

  // ==================================================== roda de escolha (segurar B) ====================================================
  const Roda = { aberta: false, sel: -1, x: 0, y: 0, el: null, fotos: {} };
  const CSS = `#vc-roda{position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;transition:opacity .16s;
  font-family:"M PLUS Rounded 1c",system-ui,sans-serif;color:var(--texto,#f5f7ff);
  background:radial-gradient(circle,rgba(10,14,44,.62),rgba(10,14,44,.12) 62%,transparent)}
#vc-roda.on{opacity:1;pointer-events:auto}#vc-roda .r{position:absolute;left:50%;top:50%;width:0;height:0}
#vc-roda .c{position:absolute;width:var(--l);height:var(--l);transform:translate(-50%,-50%) scale(.94);transition:transform .14s,background .14s;
  background:var(--vidro,rgba(16,22,56,.78));clip-path:polygon(16% 0,100% 0,100% 84%,84% 100%,0 100%,0 16%);display:flex;flex-direction:column;
  align-items:center;justify-content:center;border:0;color:inherit;font:inherit;padding:0;--l:clamp(92px,17vmin,150px)}
#vc-roda .c::before{content:"";position:absolute;inset:0;padding:1.5px;
  background:linear-gradient(135deg,var(--ouro,#f3cf7a),rgba(243,207,122,.25) 45%,var(--ouro,#f3cf7a));
  clip-path:polygon(16% 0,100% 0,100% 84%,84% 100%,0 100%,0 16%,1.6% 16.6%,1.6% 98.4%,83.4% 98.4%,98.4% 83.4%,98.4% 1.6%,16.6% 1.6%,1.6% 16.6%,0 16%)}
#vc-roda .c.s{transform:translate(-50%,-50%) scale(1.12);background:rgba(38,64,128,.92)}#vc-roda .c img{width:92%;height:92%;object-fit:contain;
  filter:drop-shadow(0 4px 6px rgba(0,0,20,.5))}
#vc-roda .c.t img{filter:brightness(0) opacity(.42)}#vc-roda .c b{position:absolute;left:8%;bottom:5%;font-size:13px;font-weight:800;
  color:var(--ouro,#f3cf7a)}#vc-roda .m{position:absolute;width:min(300px,38vmin);transform:translate(-50%,-50%);text-align:center}
#vc-roda .m::before{content:"";position:absolute;inset:-30px -34px;z-index:-1;
  background:radial-gradient(closest-side,rgba(10,14,44,.82),rgba(10,14,44,.6) 55%,transparent)}
#vc-roda .m h3{margin:0 0 6px;font:400 clamp(17px,3vmin,26px)/1.15 "Reggae One",serif;color:#fff;text-shadow:0 2px 10px rgba(0,0,30,.8)}
  #vc-roda .m p{margin:0;font-size:clamp(12px,1.7vmin,14px);line-height:1.4;color:var(--texto2,#c6d0f0);text-shadow:0 1px 4px rgba(0,0,30,.9)}`;
  function retrato(k) {
    if (Roda.fotos[k]) return Roda.fotos[k]; const R = G.R, d = Reg.bicho[k],
      e = { id: 1, idade: 3, ph: 1, vx: 0, vy: 0, vz: 0, x: 0, y: 0, z: 0, yaw: 0, est: 'parado', montado: 1, variante: V.variante, def: d, escala: 1,
        w: 1, h: 1, dir: 0, andou: 0, vel: 0 };
    try { const m = R.malha(typeof d.modelo === 'function' ? d.modelo(e) : d.modelo), p = new Pose(m); p.zera(); d.anima(e, p, 1.2, null);
      const C = { moto_vapor: [.95, 5.2, .75], grifo: [1.5, 9.5, .7], dragao: [2.9, 22, .8], aeronave: [6.6, 42, .8], mecha: [2.35, 11, .5] }[k];
      p.monta(0, -C[0], -C[1], PI + C[2], 1, .06, 0);
      const c = R.retrato([{ malha: m, mats: p.mats, luz: [0, 0, 0, 1], traco: .6 }], 300, 300,
          { fov: .5, sol: [-.4, .7, .75], luzSol: [1.6, 1.5, 1.4], amb: [.5, .52, .64] }); return Roda.fotos[k] = c.toDataURL();
      } catch (x) { console.error('retrato ' + k, x); return ''; }
  }
  function abreRoda() {
    if (Roda.aberta || !noJogo() || V.corda) return;
    if (!Roda.el) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
      const d = Roda.el = document.createElement('div'); d.id = 'vc-roda'; document.body.appendChild(d);
      d.innerHTML = '<div class="r">' + ORDEM.map((k, i) => { const a = -PI / 2 + i * TAU / 5;
          return `<button class="c" data-i="${i}" style="left:${(cos(a) * 27).toFixed(1)}vmin;top:${(sin(a) * 27).toFixed(1)}vmin"><img alt=""><b>${i + 1}</b></button>`;
          }).join('') + '<div class="m"><h3></h3><p></p></div></div>';
      d.querySelectorAll('.c').forEach(b => b.addEventListener('pointerdown', x => { x.preventDefault(); fechaRoda(+b.dataset.i); })); }
    Roda.aberta = true; Roda.x = Roda.y = 0; Roda.sel = -1; Roda.yaw = G.player.yaw; Roda.pitch = G.player.pitch;
    [...Roda.el.querySelectorAll('.c')].forEach((b, i) => { const k = ORDEM[i], im = b.querySelector('img'); if (!im.src) im.src = retrato(k);
        b.classList.toggle('t', !liberado(k)); b.setAttribute('aria-label', FICHA[k].nome); }); Roda.el.classList.add('on');
    marcaRoda(Math.max(0, ORDEM.indexOf(V.ultimo))); toca('click', G.player);
  }
  function marcaRoda(i) { if (Roda.sel === i) return; Roda.sel = i; const f = FICHA[ORDEM[i]];
    Roda.el.querySelectorAll('.c').forEach((b, j) => b.classList.toggle('s', i === j)); Roda.el.querySelector('h3').textContent = f.nome;
    Roda.el.querySelector('p').textContent = liberado(ORDEM[i]) ? Controle.txt(f.desc) : 'Ainda não é seu. ' + f.onde; toca('click', G.player, .4); }
  function fechaRoda(i) { if (!Roda.aberta) return; Roda.aberta = false; Roda.el.classList.remove('on'); G.mult = 1; V.bT = null;
    if (i >= 0) chama(ORDEM[i]); }
  function andaRoda() { const P = G.player, dx = -angDif(P.yaw, Roda.yaw), dy = -(P.pitch - Roda.pitch); P.yaw = Roda.yaw; P.pitch = Roda.pitch;
    Roda.x = clamp(Roda.x + dx, -.5, .5); Roda.y = clamp(Roda.y + dy, -.5, .5);
    if (hyp(Roda.x, Roda.y) > .07) { const a = Math.atan2(Roda.y, Roda.x) + PI / 2; marcaRoda(((Math.round(a / (TAU / 5)) % 5) + 5) % 5);
      if (hyp(Roda.x, Roda.y) > .3) { Roda.x *= .9; Roda.y *= .9; } } G.mult = .15; }

  // ==================================================== sistema ====================================================
  function limpaTudo() { if (V.ent) { soltaP(); V.ent = null; V.atual = null; V.cam = null; } V.ents = []; V.marc.clear(); V.bordo = null;
    V.corda = null; V.sobe = null; balas.length = 0; listaB = []; if (G.player) G.player._sobre = null; if (Roda.aberta) fechaRoda(-1); }
  // Baleia em cujo dorso o jogador (ou a montaria dele) está, no formato do salvamento
  function naBaleia() {
    const q = (V.ent || G.player)._sobre, b = q && q.e; if (!b || b.tipo !== 'baleia' || b.fora) return null;
    return { dim: G.dim, x: b.x, y: b.y, z: b.z, yaw: b.yaw, vel: b.vel, rota: b.rota || null };
  }
  // Pede ao mundo os chunks de onde se vai estar, não só os de onde se está
  function adianta(W) { if (W._vcView) return; const orig = W.view; W._vcView = true;
    W.view = function (x, z, r) { const e = V.ent || (V.bordo && V.bordo.pil.piloto ? V.bordo : null);
      if (e && G.state === 'jogo') { const m = r * 16 * .34; x += clamp(e.vx * 1.7, -m, m); z += clamp(e.vz * 1.7, -m, m); }
      return orig.call(this, x, z, r); }; }

  Reg.sistema.push({ nome: 'veiculos', ordem: 8,
    inicia(g) { G = g; Bus.on('pegou', id => { const i = ITEMS[qualId(id)]; if (i && i.veiculo) libera(i.veiculo); });
      Bus.on('mochila', () => { if (G.ready) confereMochila(); });
      Bus.on('jogador-morreu', () => { if (V.ent) desce({ guarda: true, mudo: true }); V.corda = null; }); Bus.on('carregou', () => volta());
      // o golpe que acerta o piloto também sacode a montaria
      Bus.on('jogador-ferido', q => { const e = V.ent; if (!e) return; e.flash = 1;
          const de = q && q.de, lado = de ? sinal(paraLocal(e, de.x, e.y, de.z)[0]) : 0;
        const k = (lado || (Math.random() < .5 ? 1 : -1)) * (e.pil.chave === 'aeronave' ? .04 : .2); e.roll = (e.roll || 0) + k; e.pil.rol += k; });
      addEventListener('pointerdown', x => { if (x.target.closest && x.target.closest('.t-inter')) V.tocou = performance.now(); }, true);
      Bus.on('titulo', () => Motor.para()); if (temInter()) Interacao.provedor(() => ofertas()); },
    novo(g, salvo) { G = g; limpaTudo(); V.liberados = new Set(); V.ultimo = null; V.dicas = {}; V.volta = null; adianta(g.world); },
    salva() { const e = V.ent || V.bordo || V.ents.find(q => q.pil.meu && !q.pil.chega);
      return { lib: [...V.liberados], ult: V.ultimo, vari: V.variante, dicas: V.dicas,
          est: e ? { k: e.pil.chave, x: e.x, y: e.y, z: e.z, yaw: e.yaw, dim: G.dim, m: e === V.ent ? 1 : 0, b: e === V.bordo ? 1 : 0,
            voo: e.pil.modo === 'voo' ? 1 : 0, v: e.variante, at: e.pil.atracada ? e.pil.doca : null, meu: e.pil.meu ? 1 : 0 } : null,
          bal: naBaleia() }; },
    carrega(g, o) { if (!o) return; V.liberados = new Set(o.lib || []); V.ultimo = o.ult || null; V.variante = o.vari || 'fogo';
      V.dicas = o.dicas || {}; const s = o.est, q = o.bal; if (q && q.dim === g.dim && Reg.bicho.baleia)      // salvou no jardim da baleia: ela volta junto
        g.ents.cria('baleia', q.x, q.y, q.z, { yaw: q.yaw, vel: q.vel, ...(q.rota ? { rota: q.rota } : {}) }); if (s && s.dim === g.dim && FICHA[s.k]) {
        const e = cria(s.k, s.x, s.y, s.z, s.yaw, { variante: s.v }); if (!e) return; e.pil.meu = s.meu !== 0; e.pil.modo = s.voo ? 'voo' : e.pil.modo;
        if (s.voo) { e.voa = e.voando = true; if (s.k !== 'aeronave') e.est = 'voa'; } if (s.at) { e.pil.atracada = 1; e.pil.doca = s.at; }
        if (s.m) monta(e, { ja: true }); else if (s.b) { V.bordo = e; prende(g.player, e); } } },
    saiDim() { V.volta = V.ent && V.ent.pil.meu ? V.ent.pil.chave : null; limpaTudo(); },
    controla(g, dt, I) {
      const P = g.player; if (V.corda) { naCorda(dt); return true; } const e = V.ent; if (!e) return false; if (P.morto) return false; const p = e.pil;
      // viagem rápida, portal ou renascer levou o jogador embora
      if (V.px !== undefined && hyp(P.x - V.px, P.z - V.pz) > 5) { desceTeleporte(); return false; }
      if (V.sobe) { V.sobe.t = Math.min(1, V.sobe.t + dt / V.sobe.dur); if (V.sobe.t >= 1) V.sobe = null; I = { x: 0, z: 0 }; }
      // em conversa, a montaria paira
      if (Roda.aberta || g.state !== 'jogo') I = { x: 0, z: p.f.alado && p.modo === 'voo' && !p.pousa && g.state !== 'jogo' ? 1 : 0 };
      P.fly = false;
      const J = { x: I.x || 0, z: I.z || 0, pula: !!I.pula, corre: !!I.corre, agacha: !!I.agacha };
      if (p.freia) { J.z = 1; J.x = 0; if (p.velR < 1.5) { p.freia = 0; desce(); return true; } } p.modoSolto = 0;
      if (!g.ready && !temChunk(e.x, e.z)) { fixaP(e); return true; } if (p.atr0) atracando(e, dt); else p.f.pilota(e, dt, J);
      if (V.ent !== e) return true;
      P.dor = Math.max(0, P.dor - dt * 2); P.cd -= dt; P.ultGolpe += dt; if (P.invul > 0) P.invul -= dt; P.air = Math.min(10, P.air + dt * 5);
      P.spd = 0; P.was = P.ground = true; P.fall = 0; P.swim = P.under = P.escada = false; P.vx = e.vx; P.vy = 0; P.vz = e.vz; P.dig = null;
      P.andou += p.velR * dt; fixaP(e); publica(e); return true;
    },
    atualiza(g, dt) {
      V.dt = dt; if (V.bT != null && !Roda.aberta && (V.bT += dt / Math.max(.05, g.mult)) > .3) abreRoda();
      if (Roda.aberta) { if (!noJogo()) fechaRoda(-1); else andaRoda(); } plataformas(dt); tripulacao(); andaBalas(dt);
      esbarra(); avisaQueda(); if (g.state === 'titulo') return;
      if (V.ent) { riscos(dt); Motor.atual(V.ent, dt); } else if (V.bordo && Motor.on) Motor.atual(V.bordo, dt);
      if (g.player.chamando > 0) { g.player.chamando -= dt; }
      for (const e of V.ents) if (e.fora && e !== V.ent) { V.ents = V.ents.filter(q => q !== e); break; }
    },
    devagar(g) { if (g.state === 'titulo' || !g.ready) return; marcas(); confereMochila();
      if (!temInter() && noJogo()) { const P = g.player, L = ofertas().filter(o => hyp(o.x - P.x, o.y - P.y - 1, o.z - P.z) < o.raio + .6);
        g.inter = L.sort((a, b) => b.prio - a.prio)[0] || (g.inter && g.inter._vc ? null : g.inter); if (g.inter) g.inter._vc = 1; } },
    hud(g, dt) { if (g.state === 'jogo' && (V.ent || V.corda)) g.inter = convite(); aulas(dt);
      if (!g.ready && !this.aq) { this.aq = 1; for (const k of ['mecha', 'vc_canhoes', 'vc_bala']) try { g.R.malha(k); } catch (e) {} } },
    desenha(g, R, cam) {
      cam_[0] = cam[0]; cam_[1] = cam[1]; cam_[2] = cam[2];
      for (const e of V.ents) { if (e.pil.chega && !e.idade || (g.state === 'titulo' && e.montado)) continue; desenhaUm(e, R, cam); }
      if (V.ent && g.state !== 'titulo') { assentaPiloto(cam); g.aim.h = null; V.px = g.player.x; V.pz = g.player.z; }
      if (balas.length) { const m = R.malha('vc_bala'), ps = this.pb && this.pb.m === m ? this.pb : this.pb = new Pose(m);
        for (const b of balas) { ps.zera().monta(b.x - cam[0], b.y - cam[1], b.z - cam[2], b.t * 9, b.esc, b.t * 7);
          R.desenha(m, ps.mats, { luz: g.world.light(b.x, b.y, b.z).slice(), traco: 1 }); } } if (V.corda) corda(g, R, cam);
    },
    camera(g, dt) { return camera(dt) || naPlataforma(g, dt); },
    tecla(g, k) {
      if (g.state !== 'jogo') return false; if (Roda.aberta) { if (/^Digit[1-5]$/.test(k)) fechaRoda(+k[5] - 1);
        else if (k === 'Escape') fechaRoda(-1); return true; } if (k === 'KeyB') { V.bT = 0; return true; } const e = V.ent;
      if (e) { if (k === 'KeyE') {                     // no toque, um toquinho na tela também vira E: só o botão pode tirar alguém da sela
          const q = g.touch && convite(); if (!V.sobe && !(q && q.comum && performance.now() - (V.tocou || -999) > 350)) usaE(); return true; }
          if (k === 'KeyQ') { if (e.pil.f.alado) tonel(e, g.I); return true; }
        if (/^Digit[1-9]$/.test(k)) return false; return false; }
      if (k === 'KeyE' && !temInter()) { const P = g.player,
          o = ofertas().filter(q => hyp(q.x - P.x, q.y - P.y - 1, q.z - P.z) < q.raio + .6).sort((a, b) => b.prio - a.prio)[0];
        if (o) { o.usa(g); return true; } } return false;
    },
    soltaTecla(g, k) { if (k !== 'KeyB') return; if (Roda.aberta) fechaRoda(Roda.sel); else if (V.bT != null && g.state === 'jogo') usaB(); V.bT = null; },
    rato(g, b, d) { if (!d || g.state !== 'jogo') return; const e = V.ent;
      if (e && b === 2 && e.pil.chave === 'dragao' && !e.pil.ras && e.pil.pres > .15 && !V.sobe) {
        if (e.pil.modo === 'chao') { decola(e); e.pil.v = 16; } e.pil.ras = .001; e.pil.pres -= .15; toca('dragao', e); }
      if (e && b === 0 && e.pil.chave === 'moto_vapor') { toca('buzina', e);
        if (temFx()) { const q = paraMundo(e, 0, 1.5, -.5); Fx.solta('vapor', q[0], q[1], q[2], { n: 1.5, esc: .7 }); } }
      if (!e && b === 2) { const s = g.player.item, i = s && ITEMS[s.id]; if (i && i.veiculo) { libera(i.veiculo, true); chama(i.veiculo); } } },
  });
  const fixaP = e => { const P = G.player, a = e.pil.f.assento || e.def.assento; const q = paraMundo(e, a[0], a[1] - (e.pil.f.depe ? 0 : .8), a[2]);
    if (V.sobe) { const k = V.sobe.t; P.x = lerp(V.sobe.de[0], q[0], k); P.y = lerp(V.sobe.de[1], q[1], k); P.z = lerp(V.sobe.de[2], q[2], k);
      } else { P.x = q[0]; P.y = q[1]; P.z = q[2]; } V.px = P.x; V.pz = P.z; };
  function desceTeleporte() { const e = V.ent, a = V.atual, P = G.player; const L = [P.x, P.y, P.z]; soltaP(); V.ent = null; V.atual = null;
    V.cam = null; V.px = undefined; some(e); [P.x, P.y, P.z] = L; Bus.emit('desmontou', a); }
  function corda(g, R, cam) { const C = V.corda, u = typeof Fx !== 'undefined' && Fx.cel.disco; if (!u) return;
    const P = g.player, y1 = (C.sobe ? C.meio[1] : C.meio[1]) + 1.5 - cam[1], x = C.meio[0] - cam[0], z = C.meio[2] - cam[2],
      y0 = Math.min(C.para[1], C.de[1]) - cam[1], a = [z, 0, -x], l = hyp(a[0], a[2]) || 1, w = .035, s = [a[0] / l * w, 0, a[2] / l * w],
      m = [(u[0] + u[2]) / 2, (u[1] + u[3]) / 2]; R.quad([x - s[0], y0, z - s[2]], [x + s[0], y0, z + s[2]], [x + s[0], y1, z + s[2]],
        [x - s[0], y1, z - s[2]], [m[0], m[1], m[0], m[1]], [.5, .38, .22, 1], false); }
  // chegou a outra dimensão: a montaria reaparece debaixo de quem a montava
  function volta() { const k = V.volta; V.volta = null;
    if (k && !V.ent && G.state !== 'titulo') setTimeout(() => {
        if (!V.ent && noJogo() && !chama(k, { mudo: true })) G.aviso(`${FICHA[k].nome} espera você num lugar mais aberto`, 'dica'); }, 500); }
  Object.assign(V, { apontaRoda: (x, y) => { if (Roda.aberta) marcaRoda(((Math.round((Math.atan2(y, x) + PI / 2) / (TAU / 5)) % 5) + 5) % 5); }, chama, monta, desce, apoia, libera, liberado, roda: abreRoda, fichas: FICHA, ordem: ORDEM, retrato: k => retrato(k), ofertas,
        _t: { cria, toques, acosta, piso, cheio, lugarPouso, bate, balas, Motor, Roda, altura, lugar } });
  // Montaria de um amigo na sala: só o desenho, posta e animada por juntos.js
  V.boneco = (chave, variante) => { const f = FICHA[chave], base = Reg.bicho[chave]; if (!f || !base) return null; const e = G.ents.cria(chave, 0, 0, 0, { est: 'parado', ...(variante ? { variante } : {}) });
    if (!e) return null; G.ents.list = G.ents.list.filter(q => q !== e); e.montado = 1; e.time = 'neutro'; e.pil = { f, chave, v: 0, w: 0, arf: 0, rol: 0, pres: 1, sob: 0, alt: 0, modo: 'chao', so: 0, dir: 0, gk: 0, mer: 0, velR: 0 }; return e; };
  V.desenhaBoneco = desenhaUm;
  return V;
})();
