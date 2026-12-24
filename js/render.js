// Isekai Sandbox — renderizador WebGL2: sombras em duas distâncias, céu vivo, chunks, modelos, água, efeitos e pós-processamento.
'use strict';
const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  persp(f, a, n, z) { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / a; o[5] = t; o[10] = (z + n) / (n - z); o[11] = -1;
    o[14] = 2 * z * n / (n - z); return o; },
  view(yaw, pitch, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), f = [-sy * cp, sp, -cy * cp];
    let r = [cy, 0, -sy], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    if (roll) { const c = Math.cos(roll), s = Math.sin(roll), R = r.map((v, i) => v * c + u[i] * s); u = u.map((v, i) => v * c - r[i] * s); r = R; }
    return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1]);
  },
  // m · translação
  desloca(m, x, y, z) { const o = new Float32Array(m); for (let r = 0; r < 4; r++) o[12 + r] += m[r] * x + m[4 + r] * y + m[8 + r] * z; return o; },
  inv(m) {
    const o = new Float32Array(16), a = m;
    const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5],
      b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
    const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12],
      b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d;
      o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d;
      o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d;
      o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d;
      o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  },
};
/* tufo: distância dos tufos de folhagem · r: raio em chunks · sh/half: mapa de sombra perto e meio-lado em blocos · sh2/half2: sombra longe (0 = sem)
   vol: raios de luz · ssr: reflexo da cena na água · scale: resolução · ceu: [largura, altura, passos, fatias] do mapa de nuvens · traco: contorno nos blocos */
const QUAL = {
  baixa: { tufo: 40, r: 5, sh: 1024, half: 40, sh2: 0, half2: 0, vol: 0, ssr: 0, scale: .75, ceu: [1024, 256, 34, 32], traco: 0 },
  media: { tufo: 70, r: 7, sh: 2048, half: 44, sh2: 1024, half2: 150, vol: 0, ssr: 1, scale: 1, ceu: [1536, 384, 44, 48], traco: 0 },
  alta: { tufo: 120, r: 10, sh: 2048, half: 42, sh2: 2048, half2: 200, vol: 1, ssr: 1, scale: 1, ceu: [2560, 640, 60, 64], traco: .8 },
  ultra: { tufo: 200, r: 14, sh: 4096, half: 54, sh2: 2048, half2: 260, vol: 1, ssr: 1, scale: 1.25, ceu: [3584, 896, 76, 72], traco: .8 },
  nao: { tufo: 0, r: 3, sh: 1024, half: 40, sh2: 0, half2: 0, vol: 0, ssr: 0, scale: .6, ceu: [512, 128, 12, 32], traco: 0 },          // o "Não" de cada ajuste
};
const MAXBOX = 6000, BF = 24, MAXFX = 9000;
const PERTO = .1, LONGE = 2400;                    // planos de corte da câmera
// Unidades de textura fixas. 0-9 são as antigas; 10-15 ficam livres para outros módulos.
const UNI = { uTex: 0, uMat: 1, uShadow: 2, uNoise: 3, uScene: 4, uDepth: 5, uSrc: 6, uBloom: 7, uRosto: 8, uFx: 9, uShadow2: 16, uCeuA: 17,
  uCeuB: 18, uArte: 19, uClasse: 20, uMargem: 21, uRu3: 22, uVol: 23, uBorra: 24, uClima: 25 };
// Nuvens de cada dimensão: [base km, topo km, escala, densidade]
const NUVENS = [[.95, 4.9, 1, 16], [.30, 1.3, 2.6, 14], [.80, 4.6, 1.1, 13], [.34, 1.2, 2.3, 13], [.95, 4.9, 1, 16]];

const CTX = { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false };
const PROGS = { chunk: ['chunkV', 'chunkF'], chunkS: ['chunkS', 'shadowF'], box: ['boxV', 'boxF'], boxS: ['boxS', 'shadowF'], sky: ['quadV', 'skyF'],
  water: ['waterV', 'waterF'], vol: ['quadV', 'volF'], down: ['quadV', 'downF'], up: ['quadV', 'upF'], mod: ['modV', 'modF'], modO: ['modO', 'modOF'],
  modS: ['modS', 'shadowF'], fx: ['fxV', 'fxF'], comp: ['compV', 'compF'], fxaa: ['quadV', 'fxaaF'], nuv: ['quadV', 'nuvF'], clim: ['quadV', 'climF'],
  arte: ['quadV', 'arteF'], ru3: ['quadV', 'ru3F'] };
const LEVES = { fx: ['fxV', 'fxF'], arte: ['quadV', 'arteF'], mod: ['modV', 'modF'], modO: ['modO', 'modOF'], retr: ['quadV', 'retrF'] };          // os do desenho normal que o simples também usa
const RAROS = { retr: ['quadV', 'retrF'], foco: ['quadV', 'focoF'], molha: ['quadV', 'molhaF'] };

class Renderer {
  // Compila todos os programas (os daqui e os de Reg.programas) sem travar a página. Chame antes de criar o Renderer; prog(0..1) acompanha.
  static async prepara(canvas, prog = () => {}) {
    const gl = canvas.getContext('webgl2', CTX); if (!gl) throw new Error('webgl2'); const ext = gl.getExtension('KHR_parallel_shader_compile'), pre = Renderer.pre = new Map(), L = [];
    for (const O of Renderer.leve ? [SIMPLES, LEVES] : [PROGS, RAROS]) for (const k in O) L.push([SH[O[k][0]], SH[O[k][1]]]); for (const f of Reg.programas) try { L.push(...f()); } catch (e) { console.error('programas', e); }
    const M = L.map(([v, f]) => { const m = Renderer.monta(gl, v, f); pre.set(v + '\0' + f, m); return m; }); gl.flush();
    if (ext) for (let falta = M.length; falta;) { falta = M.filter(m => !gl.getProgramParameter(m.p, ext.COMPLETION_STATUS_KHR)).length; prog(1 - falta / M.length); await new Promise(r => setTimeout(r, 30)); }
    else for (let i = 0; i < M.length; i++) { gl.getProgramParameter(M[i].p, gl.LINK_STATUS); prog((i + 1) / M.length); await new Promise(r => setTimeout(r)); }
  }
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', CTX);
    if (!gl) throw new Error('webgl2');
    this.cv = canvas; this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear'); this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.programas();
    const nq = 90000, ix = new Uint32Array(nq * 6); for (let i = 0; i < nq; i++) { const a = i * 4, b = i * 6; ix[b] = a; ix[b + 1] = a + 1;
      ix[b + 2] = a + 2; ix[b + 3] = a; ix[b + 4] = a + 2; ix[b + 5] = a + 3; }
    this.ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    this.empty = gl.createVertexArray(); this.gm = new Map(); this.fila = []; this.ganchos = { sombra: [], opaco: [], fx: [] };
    this.temHorizonte = false;                     // horizonte.js liga: troca a neblina que fecha em uFar por perspectiva aérea até ~1500 blocos
    this.sh = { size: 0 }; this.sh2 = { size: 0 }; this.w = this.h = 0; this.q = QUAL.alta; this.dyn = 1; this.env = {}; this.stats = {
      ch: 0, tri: 0 }; this.quadros = 0; this.dirty2 = true;
    this.fxInit(); this.boxes(); this.noise(); this.texAuxiliares(); this.env = this.envBase();
    this.inst = new Float32Array(MAXBOX * BF); this.nb = 0; this.vinst = new Float32Array(64 * BF); this.nv = 0; this.portais = new Map(); this.listaPortais = [];
    this.white = 0; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
  }

  // ---------- programas ----------
  // Compila tudo de uma vez e só depois confere, para o driver trabalhar em paralelo. Os de uso raro compilam no primeiro uso.
  programas() {
    const L = Renderer.leve ? { ...SIMPLES, ...LEVES } : PROGS; this.raros = { ...PROGS, ...RAROS, ...SIMPLES }; this.P = {}; const m = {}; for (const k in L) m[k] = this.monta(SH[L[k][0]], SH[L[k][1]]); for (const k in L) this.P[k] = this.fecha(m[k]);
  }
  monta(v, f) { const k = v + '\0' + f, q = Renderer.pre && Renderer.pre.get(k); if (q) { Renderer.pre.delete(k); return q; } return Renderer.monta(this.gl, v, f); }
  static monta(gl, v, f) { const p = gl.createProgram(), S = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t,
    s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); return { p, S }; }
  fecha({ p, S }) {
    const gl = this.gl; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      for (const o of S) if (!gl.getShaderParameter(o,
      gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(o) + '\n' + gl.getShaderSource(o).split('\n').slice(0, 12).join('\n'));
      throw new Error('link: ' + gl.getProgramInfoLog(p)); }
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
    for (const o of S) gl.deleteShader(o); return { p, u };
  }
  prog(v, f) { return this.fecha(this.monta(v, f)); }
  use(n, o) { let P = this.P[n]; if (!P && this.raros[n]) P = this.P[n] = this.prog(SH[this.raros[n][0]], SH[this.raros[n][1]]);
    this.gl.useProgram(P.p); this.cur = P; this.set(this.env); if (o) this.set(o); return P; }
  set(o) {
    const gl = this.gl, U = this.cur.u;
    for (const k in o) { const u = U[k]; if (!u) continue; const v = o[k];
      switch (u.t) {
        case gl.FLOAT: v.length ? gl.uniform1fv(u.l, v) : gl.uniform1f(u.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.l, false, v); break; default: gl.uniform1i(u.l, v);
      } }
  }
  bind(unit, target, tex) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, tex); }
  // Religa as texturas comuns (outros módulos podem ter mexido nelas dentro de um gancho)
  liga(semSombra) {
    const gl = this.gl, T2 = gl.TEXTURE_2D; this.bind(0, gl.TEXTURE_2D_ARRAY, this.ta); this.bind(1, gl.TEXTURE_2D_ARRAY, this.tm);
      this.bind(3, T2, this.nt); this.bind(2, T2, semSombra ? null : this.sh.t); this.bind(16, T2, semSombra ? null : this.sh2.t || null);
    const N = this.nuv; this.bind(17, T2, N ? N.a.t : null); this.bind(18, T2, N ? N.b.t : null); this.bind(19, T2, this.arteT);
      this.bind(20, T2, this.clT); this.bind(21, T2, this.mgT); this.bind(22, gl.TEXTURE_3D, this.r3T);
      if (this.rostoT) this.bind(8, T2, this.rostoT); if (this.fxT) this.bind(9, T2, this.fxT);
  }
  // Valores que todo programa espera; frame() e retrato() completam
  envBase() {
    return { ...UNI, uSun: [0, 1, 0], uSolV: [0, 1, 0], uSunCol: [.8, .72, .55], uZen: [.01, .1, .6], uCeuM: [.05, .3, .9], uHor: [.45, .75, .95],
      uCeuO: [.4, .7, .9], uCeuN: [.4, .6, .8], uAmb: [.3, .34, .5], uPisoL: [.012, .012, .024],
      uAguaR: [.05, .55, .56], uAguaF: [.004, .10, .32], uCam: [0, 80, 0], uTime: 0, uFar: 999, uNight: 0, uUnder: 0, uWet: 0, uFogL: 0, uFogK: 1,
        uNuvK: .5, uNuvS: 0, uRaio: 0, uMundo: 0, uCeuK: 1, uShM: new Float32Array(16), uShM2: new Float32Array(16),
      uShOn: 0, uShOn2: 0, uShTx: 0, uShTx2: 0, uPL: new Float32Array(16), uPC: new Float32Array(12), uPort: new Float32Array(16),
        uPortH: new Float32Array(4), uVP: new Float32Array(16), uIVP: new Float32Array(16), uNF: [PERTO, LONGE], uRamp: this.ramp,
      uBreak: [0, 0, 0, 0], uPerto: 1.2, uNoFog: 0, uRes: [1, 1], uAurora: 0 };
  }

  // ---------- texturas ----------
  noise() {                                        // R,G = ruídos; B,A = inclinação das ondas
    const gl = this.gl, S = 256, A = new Uint8Array(S * S * 4), H = new Float32Array(S * S), f = Tex.fb;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const u = x / S, v = y / S; H[i] = f(u, v, 7, 210);
      A[i * 4] = f(u, v, 5, 201) * 255; A[i * 4 + 1] = f(u, v, 9, 205) * 255; }
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
      A[i * 4 + 2] = clamp(127.5 + (H[y * S + (x + 1 & 255)] - H[y * S + (x - 1 & 255)]) * 1500, 0, 255);
      A[i * 4 + 3] = clamp(127.5 + (H[(y + 1 & 255) * S + x] - H[(y - 1 & 255) * S + x]) * 1500, 0, 255); }
    this.nt = gl.createTexture(); this.bind(3, gl.TEXTURE_2D, this.nt);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, A); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  // Texturas de apoio: arte (teia de luz, espuma, brilhos), ruído 3D das nuvens, classe de cada camada e mapa das margens
  texAuxiliares() {
    const gl = this.gl, T2 = gl.TEXTURE_2D, T3 = gl.TEXTURE_3D, S = 512, N = 80, f = gl.createFramebuffer(), par = (t, m, a, w) => {
      gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, m); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, a);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(t, k, w); };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindVertexArray(this.empty);
    this.arteT = gl.createTexture(); this.bind(19, T2, this.arteT); gl.texStorage2D(T2, 10, gl.RGBA8, S, S);
      par(T2, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT); if (this.aniso) gl.texParameterf(T2, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, this.arteT, 0); gl.viewport(0, 0, S, S); this.use('arte', { uNoise: 3 });
      gl.drawArrays(gl.TRIANGLES, 0, 3); this.bind(19, T2, this.arteT); gl.generateMipmap(T2);
    // o ruído das nuvens é caro de montar: no desenho simples ele fica para quando alguém subir o nível
    this.fazRuido = () => { this.fazRuido = null; const f = gl.createFramebuffer(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindVertexArray(this.empty);
    this.r3T = gl.createTexture(); this.bind(22, T3, this.r3T); gl.texStorage3D(T3, 1, gl.RGBA8, N, N, N); par(T3, gl.LINEAR, gl.LINEAR, gl.REPEAT);
      gl.viewport(0, 0, N, N); this.use('ru3');
    for (let z = 0; z < N; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.r3T, 0, z); this.set({ uZ: (z + .5) / N });
      gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); };
    if (!Renderer.leve) this.fazRuido(); else this.r3T = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
    // classe da camada: 1 cristal, 2 neve, 3 relva sem tinta, 5 gelo, 6 fogo, 7 neon, 8 lava, 10-12 portais
    const C = new Uint8Array(256 * 4), marca = (n, k) => { if (T[n] !== undefined) C[T[n] * 4] = k; };
    for (const b of BLOCKS) { if (!b) continue; if (/^cristal_|^luz_cristal/.test(b.key)) b.texn.forEach(n => marca(n, 1));
      if (/^gelo|^tijolo_gelo/.test(b.key)) b.texn.forEach(n => marca(n, 5)); if (/^neon_|^letreiro_/.test(b.key)) b.texn.forEach(n => marca(n, 7));
      if (b.light) b.texn.forEach(n => { if (T[n] !== undefined) C[T[n] * 4 + 1] = Math.min(255, Math.max(...b.light) * 13); }); }          // canal G: quanto a camada acende (desenho simples)
    for (const [n, k] of Object.entries({ neve: 2, capim_neve_lado: 2, folha_neve: 2, telha_neve: 2, chama: 6, lava: 8, portal_veu: 10,
      portal_rubro: 11, portal_neon: 12, capim_umbral_topo: 3, capim_astral_topo: 3, capim_ceu_topo: 3, capim_rubro_topo: 3 })) marca(n, k);
    this.clT = gl.createTexture(); this.bind(20, T2, this.clT); gl.texImage2D(T2, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, C);
      par(T2, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
    this.mgT = gl.createTexture(); this.bind(21, T2, this.mgT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(T2, 0, gl.R8, 512, 512, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(512 * 512).fill(255)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      par(T2, gl.LINEAR, gl.LINEAR, gl.REPEAT); this.mgB = new Uint8Array(256);
  }
  async textures(progress) {
    const gl = this.gl, T = gl.TEXTURE_2D_ARRAY, mk = () => { const t = gl.createTexture(); this.bind(0, T, t);
      gl.texStorage3D(T, 8, gl.RGBA8, TS, TS, TEX.length); return t; }, A = mk(), B = mk();
    if (Tex.prepara) await Tex.prepara(p => progress(p * .9));
    for (let i = 0; i < TEX.length; i++) {
      const d = Tex.paint(TEX[i]), poe = (t, a) => { this.bind(0, T, t);
        gl.texSubImage3D(T, 0, 0, 0, i, TS, TS, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(a.buffer)); }; poe(A, d.c); poe(B, d.m); Icons.setLayer(i, d.c);
      if (i % 6 === 5) { progress(.9 + (i + 1) / TEX.length * .1); await new Promise(r => setTimeout(r)); }
    }
    for (const t of [A, B]) {
      this.bind(0, T, t); gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (this.aniso) gl.texParameterf(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    this.ta = A; this.tm = B; if (this.q.simples) this.filtro();
  }
  tex2d(cv, unit, mip = true) {
    const gl = this.gl, T = gl.TEXTURE_2D, t = gl.createTexture(); this.bind(unit, T, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(T, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); if (mip) gl.generateMipmap(T);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  // cv: canvas ou ImageData. Canais: R = íris, G = traço escuro, B = branco, A = rubor/boca
  atlasRosto(cv) { if (this.rostoT) this.gl.deleteTexture(this.rostoT); this.rostoT = this.tex2d(cv, 8); }
  atlasFx(cv) { if (this.fxT) this.gl.deleteTexture(this.fxT); this.fxT = this.tex2d(cv, 9); }                // cor × alfa, fundo transparente

  // ---------- caixas instanciadas ----------
  boxes() {
    const gl = this.gl, v = []; for (let f = 0; f < 6; f++) for (const k of [0, 1, 2, 0, 2, 3]) { const V = F_V[f * 4 + k];
      v.push(V.x / 16 - .5, V.y / 16 - .5, V.z / 16 - .5, V.u / 16, V.v / 16, f); }
    const vb = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const mk = () => { const a = gl.createVertexArray(), ib = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      [[3, 0], [2, 12], [1, 20]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, o); });
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, MAXBOX * BF * 4, gl.DYNAMIC_DRAW); for (let i = 0; i < 6; i++) {
        gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, BF * 4, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
        return { a, ib }; };
    this.bx = mk(); this.bv = mk(); gl.bindVertexArray(null);
  }
  // m = matriz 3×4 [linha a linha], col = rgb 0..1, em = emissão, l = luz, t = camadas
  box(m, col, em, l, t, us = 1, view) {
    const A = view ? this.vinst : this.inst, n = view ? this.nv : this.nb; if (n >= (view ? 64 : MAXBOX)) return; let o = n * BF;
      for (let i = 0; i < 12; i++) A[o++] = m[i];
    A[o++] = col[0]; A[o++] = col[1]; A[o++] = col[2]; A[o++] = em; A[o++] = l[0]; A[o++] = l[1]; A[o++] = l[2]; A[o++] = l[3]; A[o++] = t[0];
      A[o++] = t[1]; A[o++] = t[2]; A[o++] = us; if (view) this.nv++; else this.nb++;
  }

  // ---------- chunks ----------
  upload(m, c) {
    const gl = this.gl;
    if (!c.vao) { c.vao = gl.createVertexArray(); c.vb = gl.createBuffer(); gl.bindVertexArray(c.vao); gl.bindBuffer(gl.ARRAY_BUFFER, c.vb);
      gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 3, gl.UNSIGNED_INT, 12, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
      gl.bindVertexArray(null); }
    gl.bindBuffer(gl.ARRAY_BUFFER, c.vb); gl.bufferData(gl.ARRAY_BUFFER, m.buf, gl.STATIC_DRAW); c.n = m.n; c.lo = m.lo; c.hi = m.hi;
      this.dirty2 = true; if (c.b) { this.margens(c); this.achaPortais(c); }
  }
  free(c) { if (c.vao) { this.gl.deleteVertexArray(c.vao); this.gl.deleteBuffer(c.vb); c.vao = null; }
    if (this.portais.delete(c.cx + ',' + c.cz)) this.juntaPortais(); this.dirty2 = true; }
  // Mapa toroidal de 512×512 colunas: 255 = água, 0 = terra. A espuma segue este contorno arredondado.
  margens(c) {
    const gl = this.gl, B = this.mgB, b = c.b; B.fill(0);
    if (c.n[3]) for (let k = 0; k < 256; k++) { if (b[SEA << 8 | k] === 8) { B[k] = 255; continue; }
      for (let y = Math.min(CH - 1, c.hi); y >= c.lo; y--) { const q = b[y << 8 | k]; if (!q || (!SOLID[q] && !LIQ[q]) || FOFO[q]) continue;
      if (LIQ[q] === 1) B[k] = 255; break; } }
    this.bind(21, gl.TEXTURE_2D, this.mgT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, (c.cx & 31) * 16, (c.cz & 31) * 16, 16, 16, gl.RED, gl.UNSIGNED_BYTE, B); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }
  // Junta os blocos de portal vizinhos numa moldura só, para a espiral girar em volta do centro certo
  achaPortais(c) {
    const L = [], b = c.b, X = c.cx * 16, Z = c.cz * 16;
      for (const id of [ID.portal_veu, ID.portal_rubro, ID.portal_neon]) for (let i = b.indexOf(id); i >= 0; i = b.indexOf(id, i + 1)) {
      const x = X + (i & 15), y = i >> 8, z = Z + (i >> 4 & 15); L.push([x, y, z, x + 1, y + 1, z + 1]); }
    const k = c.cx + ',' + c.cz; if (L.length) this.portais.set(k, L); else if (!this.portais.delete(k)) return; this.juntaPortais();
  }
  juntaPortais() {
    let L = [...this.portais.values()].flat().map(q => q.slice()), mudou = true;
      const toca = (a, b) => a[0] <= b[3] && b[0] <= a[3] && a[1] <= b[4] && b[1] <= a[4] && a[2] <= b[5] && b[2] <= a[5];
    while (mudou) { mudou = false; const N = []; for (const q of L) { const r = N.find(p => toca(p, q)); if (r) { for (let i = 0; i < 3; i++) {
      r[i] = Math.min(r[i], q[i]); r[i + 3] = Math.max(r[i + 3], q[i + 3]); } mudou = true; } else N.push(q); } L = N; }
    this.listaPortais = L.map(q => ({ x: (q[0] + q[3]) / 2, y: (q[1] + q[4]) / 2, z: (q[2] + q[5]) / 2, w: Math.max(q[3] - q[0], q[5] - q[2]) / 2,
      h: (q[4] - q[1]) / 2 }));
  }
  draws(list, cam, k) {
    const gl = this.gl, U = this.cur.u.uOrg.l, lim = this.q.tufo * this.q.tufo;
    for (const c of list) { const n = c.n[k]; if (!n || !c.vao || (k === 2 && c.ds > lim)) continue; let o = 0;
      for (let i = 0; i < k; i++) o += c.n[i]; gl.uniform3f(U, c.cx * 16 - cam[0], -cam[1], c.cz * 16 - cam[2]); gl.bindVertexArray(c.vao);
      gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, o * 24); this.stats.tri += n * 2; this.stats.ch++; }
  }

  // ---------- alvos de desenho ----------
  quality(name) { const era = !!this.q.simples; this.q = Graf.monta(name); this.w = 0; if (era && !this.q.simples) { this.esvazia(); if (this.fazRuido) this.fazRuido(); } if (era !== !!this.q.simples && this.ta) this.filtro(); }
  // no desenho simples a textura é lida do jeito mais barato
  filtro() { const gl = this.gl, T = gl.TEXTURE_2D_ARRAY, s = !!this.q.simples; for (const t of [this.ta, this.tm]) { this.bind(0, T, t); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, s ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR_MIPMAP_LINEAR); if (this.aniso) gl.texParameterf(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, s ? 1 : 8); } }
  alvo(w, h, dep, ldr) {
    const gl = this.gl, T = gl.TEXTURE_2D, tex = (iw, fm, ty, fl) => { const t = gl.createTexture(); this.bind(7, T, t);
      gl.texImage2D(T, 0, iw, w, h, 0, fm, ty, null); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, fl);
      gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const o = { f: gl.createFramebuffer(), t: this.hdr && !ldr ? tex(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : tex(gl.RGBA8, gl.RGBA,
      gl.UNSIGNED_BYTE, gl.LINEAR), d: dep ? tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST) : null, w, h };
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, o.t, 0);
      if (dep) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, o.d, 0); return o;
  }
  soltaAlvo(o) { const gl = this.gl; if (!o) return; gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); if (o.d) gl.deleteTexture(o.d); }
  mapaSombra(velho, S) {
    const gl = this.gl, T = gl.TEXTURE_2D; if (velho.t) { gl.deleteTexture(velho.t); gl.deleteFramebuffer(velho.f); } if (!S) return { size: 0, t: null };
    const t = gl.createTexture(); this.bind(2, T, t); gl.texImage2D(T, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    return { size: S, t, f };
  }
  resize() {
    const Q = this.q, dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = Math.max(2, Math.round(this.cv.clientWidth * dpr)), H = Math.max(2,
      Math.round(this.cv.clientHeight * dpr)); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const k = Q.scale * this.dyn, w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
      if (w === this.w && h === this.h && this.sh.size === Q.sh) return;
    if (w !== this.w || h !== this.h) {
      this.w = w; this.h = h; for (const f of this.fb || []) this.soltaAlvo(f); this.soltaAlvo(this.borra); this.borra = null;
      this.main = this.alvo(w, h, true); this.copy = this.alvo(w, h, true); this.ldr = this.alvo(w, h, false, true);
        this.vol = this.alvo(Math.ceil(w / 2), Math.ceil(h / 2)); this.bl = []; let a = w, b = h; for (let i = 0; i < 6 && a > 8 && b > 8; i++) {
        a = Math.ceil(a / 2); b = Math.ceil(b / 2); this.bl.push(this.alvo(a, b)); }
      this.fb = [this.main, this.copy, this.ldr, this.vol, ...this.bl];
    }
    if (this.sh.size !== Q.sh) this.sh = this.mapaSombra(this.sh, Q.sh); if (this.sh2.size !== Q.sh2) { this.sh2 = this.mapaSombra(this.sh2, Q.sh2);
      this.longe = null; }
    if (!this.nuv || this.nuv.q !== Q.ceu) { if (this.nuv) for (const k of 'abc') this.soltaAlvo(this.nuv[k]); const [cw, ch] = Q.ceu, mk = () => {
      const o = this.alvo(cw, ch), gl = this.gl; this.bind(7, gl.TEXTURE_2D, o.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      return o; }; this.nuv = { q: Q.ceu, m: this.nuv ? this.nuv.m : (o => { const gl = this.gl; this.bind(7, gl.TEXTURE_2D,
      o.t); return o; })(this.alvo(1024, 1024)), a: mk(), b: mk(), c: mk(), i: 0, k: 1, dim: -1, segura: true }; }
  }

  // ---------- nuvens ----------
  // O mapa do céu é marchado em fatias, algumas por quadro. Mostra a mistura entre os dois últimos mapas prontos enquanto o próximo é pintado.
  passoNuvens(s, dim, cob, sol) {
    const gl = this.gl, N = this.nuv, [w, h, passos, F] = N.q, pinta = (o, i, i1, n, sun, c, t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
      gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); const x = Math.floor(w * i / n), x1 = Math.floor(w * i1 / n); gl.scissor(x, 0, x1 - x, h);
      this.use('nuv', { uSun: sun, uNuvK: c, uT: t, uCamadaN: NUVENS[dim] || NUVENS[0], uPassos: passos }); gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); };
    const planta = (c, t) => { this.pass(N.m, 'clim', { uNuvK: c, uT: t, uCamadaN: NUVENS[dim] || NUVENS[0] }, []); this.bind(25, gl.TEXTURE_2D, N.m.t); };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // mudança brusca (outra dimensão, hora ou tempo): refaz o mapa inteiro em 8 quadros; no ritmo normal vai uma fatia por quadro
    const R = N.pressa ? { d: N.dn, s: N.sn, c: N.cn, t: N.tn } : { d: N.dim, s: N.sol, c: N.cob, t: N.t };
    if (R.d !== dim || !R.s || sol[0] * R.s[0] + sol[1] * R.s[1] + sol[2] * R.s[2] < .9965 || Math.abs(cob - R.c) > .22 || Math.abs(s.time - R.t) > 40) {
      N.pressa = true; N.i = 0; }
    if (N.i === 0) { N.dn = dim; N.sn = sol.slice(); N.cn = cob; N.tn = s.time; planta(cob, s.time); }
    const n = N.pressa ? Math.ceil(F / 8) : 1, i1 = Math.min(F, N.i + n); pinta(N.c, N.i, i1, F, N.sn, N.cn, N.tn); N.i = i1; if (!N.segura) N.k = N.i / F;
    if (N.i >= F) { N.i = 0; if (N.pressa) { [N.b, N.c] = [N.c, N.b]; N.pressa = false; N.segura = true; N.k = 1; } else {
      [N.a, N.b, N.c] = [N.b, N.c, N.a]; N.segura = false; N.k = 0; } N.dim = N.dn; N.sol = N.sn; N.cob = N.cn; N.t = N.tn; }
  }

  // ---------- sombras ----------
  // Matriz de sombra presa a texels para não tremer. (fx, fz) = centro relativo à câmera
  matrizSol(sun, cam, fx, fz, hs, S, dz) {
    const un = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l);
      }, dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lz = sun, lx = un([sun[2], 0, -sun[0]]), ly = [lz[1] * lx[2] - lz[2] * lx[1],
      lz[2] * lx[0] - lz[0] * lx[2], lz[0] * lx[1] - lz[1] * lx[0]], tx = 2 * hs / S;
    const ct = [fx, 0, fz], abs = [cam[0] + fx, cam[1], cam[2] + fz], sn = v => { const d = dt(v, abs);
      return dt(v, ct) - (d - Math.floor(d / tx) * tx); }, ox = sn(lx), oy = sn(ly);
    return new Float32Array([lx[0] / hs, ly[0] / hs, -lz[0] / dz, 0, lx[1] / hs, ly[1] / hs, -lz[1] / dz, 0, lx[2] / hs, ly[2] / hs, -lz[2] / dz, 0,
      -ox / hs, -oy / hs, 0, 1]);
  }
  sombras(s, todos, SM) {
    const gl = this.gl, Q = this.q, { cam } = s, hs = Q.half, near = []; for (const c of todos) {
      const x = c.cx * 16 + 8 - cam[0] - this.fx, z = c.cz * 16 + 8 - cam[2] - this.fz; if (Math.max(Math.abs(x), Math.abs(z)) < hs * 1.45 + 12) near.push(c); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sh.f); gl.viewport(0, 0, Q.sh, Q.sh); gl.clear(gl.DEPTH_BUFFER_BIT);
      this.use('chunkS', { uVP: SM, uCut: 0 }); this.draws(near, cam, 0); gl.disable(gl.CULL_FACE); this.set({ uCut: 1 }); this.draws(near, cam, 1);
      this.draws(near, cam, 2);
    if (this.fila.length) { this.use('modS', { uVP: SM, uCut: 0 }); for (const d of this.fila) if (d.sombra !== false && (d.alfa ?? 1) > .5) this.modelo1(d); }
    if (this.ganchos.sombra.length) { for (const g of this.ganchos.sombra) g(this, s, SM); this.liga(true); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sh.f); }
    if (this.nb) { this.use('boxS', { uVP: SM, uCut: 0 }); gl.bindVertexArray(this.bx.a);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, Math.min(this.nb, s.solidBoxes ?? this.nb)); }
    // sombra distante: refeita só de tempos em tempos, ou quando a câmera ou o sol andam
    if (Q.sh2) {
      const L = this.longe, sun = this.env.uSun, idade = L ? this.quadros - L.q : 999, foi = L ? Math.hypot(cam[0] - L.cam[0],
        cam[2] - L.cam[2]) : 999, dot = L ? sun[0] * L.sun[0] + sun[1] * L.sun[1] + sun[2] * L.sun[2] : 0;
      if (!L || foi > 60 || dot < .9995 || (idade > 8 && (foi > 10 || this.dirty2 || dot < .999998))) {
        const M = this.matrizSol(sun, cam, 0, 0, Q.half2, Q.sh2, 460), far = [];
          for (const c of todos) if (Math.max(Math.abs(c.cx * 16 + 8 - cam[0]), Math.abs(c.cz * 16 + 8 - cam[2])) < Q.half2 * 1.5 + 12) far.push(c);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.sh2.f); gl.viewport(0, 0, Q.sh2, Q.sh2); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE);
          this.use('chunkS', { uVP: M, uCut: 0 }); this.draws(far, cam, 0); gl.disable(gl.CULL_FACE); this.set({ uCut: 1 }); this.draws(far, cam, 1);
        this.longe = { M, cam: cam.slice(), sun: sun.slice(), q: this.quadros }; this.dirty2 = false;
      }
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  // ---------- quadro ----------
  // s = { cam, yaw, pitch, roll, fov, chunks, sky, time, under, pl, dim, brk, hurt, solidBoxes, foco: distância ou {d, f}, veloz: 0..1 }
  frame(s) {
    if (this.q.simples) return this.frameS(s);
    if (this.lost || !this.ta) return; this.resize(); this.quadros++;
    const gl = this.gl, { cam } = s, Q = this.q, sky = s.sky, far = Q.r * 16, NF = [PERTO, LONGE], T2 = gl.TEXTURE_2D, dim = s.dim || 0;
      this.stats.ch = this.stats.tri = 0;
    const P = M4.persp(s.fov, this.w / this.h, NF[0], NF[1]), V = M4.view(s.yaw, s.pitch, s.roll), VP = M4.mul(P, V), sun = sky.L;
    this.camR = [V[0], V[4], V[8]]; this.camU = [V[1], V[5], V[9]]; this.cam = cam;
    // chunks na tela
    const pl = []; for (let i = 0; i < 6; i++) { const r = i >> 1, g = i & 1 ? -1 : 1; pl.push([0, 1, 2, 3].map(c => VP[c * 4 + 3] + g * VP[c * 4 + r])); }
    const vis = [], todos = [];
    for (const c of s.chunks) { if (!c.n || !c.vao) continue; todos.push(c);
      const x = c.cx * 16 - cam[0], z = c.cz * 16 - cam[2], y0 = c.lo - cam[1], y1 = c.hi - cam[1]; c.ds = (x + 8) ** 2 + (z + 8) ** 2; let ok = true;
      for (const p of pl) if (p[0] * (p[0] > 0 ? x + 16 : x) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z + 16 : z) + p[3] < 0) { ok = false;
        break; } if (ok) vis.push(c); }
    vis.sort((a, b) => a.ds - b.ds);

    // céu e luz do quadro
    const E = this.env = this.envBase(), nuvK = (sky.nuvens ?? .5) * (1 - .5 * clamp((sky.aurora || 0) * sky.night, 0, 1)),
      raio = clamp(sky.relampago || 0, 0, 1), solV = sky.S || sun, shOn = (sky.sh ?? 0) > .01 && !Q.semSombra;
    (s.pl || []).slice(0, 4).forEach((p, i) => { E.uPL.set([p.x - cam[0], p.y - cam[1], p.z - cam[2], p.r], i * 4); E.uPC.set(p.c, i * 3); });
    if (this.listaPortais.length) this.listaPortais.map(p => [(p.x - cam[0]) ** 2 + (p.y - cam[1]) ** 2 + (p.z - cam[2]) ** 2, p]).sort((a,
      b) => a[0] - b[0]).slice(0, 4).forEach(([, p], i) => { E.uPort.set([p.x - cam[0], p.y - cam[1], p.z - cam[2], p.w], i * 4); E.uPortH[i] = p.h; });
    this.fx = -Math.sin(s.yaw) * Q.half * .5; this.fz = -Math.cos(s.yaw) * Q.half * .5;
      const SM = this.matrizSol(sun, cam, this.fx, this.fz, Q.half, Q.sh, 190), bias = new Float32Array([.5, 0, 0, 0, 0, .5, 0, 0, 0, 0, .5, 0, .5, .5, .5, 1]);
    Object.assign(E, { uSun: sun, uSolV: solV, uSunCol: sky.sun, uZen: sky.zen, uCeuM: sky.mei || sky.hor, uHor: sky.hor, uCeuO: sky.opo || sky.hor,
      uCeuN: sky.nad || sky.hor, uPisoL: sky.piso || [.012, .012, .024], uAguaR: sky.aguaR || E.uAguaR, uAguaF: sky.aguaF || E.uAguaF,
      uAmb: raio ? sky.amb.map((v, i) => v + raio * [.55, .60, .95][i]) : sky.amb, uNight: sky.night, uCam: cam, uTime: s.time, uFar: far,
        uUnder: s.under ? 1 : 0, uWet: sky.molhado || 0, uFogL: this.temHorizonte ? 1 : 0, uFogK: sky.neblina ?? 1, uNuvK: nuvK,
      uNuvS: dim === 0 || dim === 4 ? .62 * smooth(.02, .30, nuvK) * (1 - .4 * sky.night) : 0, uRaio: raio, uMundo: dim, uAurora: sky.aurora || 0,
        uShM: M4.mul(bias, SM), uShOn: shOn ? 1 : 0, uShTx: 1 / Q.sh, uShTx2: Q.sh2 ? 1 / Q.sh2 : 0, uVP: VP, uIVP: M4.inv(VP), uNF: NF,
        uBreak: s.brk || [0, 0, 0, 0], uPerto: s.perto || 1.2, uRes: [this.w, this.h] });
    this.liga(true); gl.disable(gl.BLEND);
    if (this.nb) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bx.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.inst, 0, this.nb * BF); } if (this.nv) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bv.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.vinst, 0, this.nv * BF); }
    this.passoNuvens(s, dim, clamp(nuvK, 0, 1.5), (dim === 0 || dim === 4) && solV[1] > -.05 ? solV : sun); E.uCeuK = this.nuv.k;

    // 1. sombras
    if (shOn) { this.sombras(s, todos, SM); if (this.longe && Q.sh2) { const c = this.longe.cam; E.uShOn2 = 1;
      E.uShM2 = M4.mul(bias, M4.desloca(this.longe.M, cam[0] - c[0], cam[1] - c[1], cam[2] - c[2])); } }
    this.liga();
    // 2. opacos
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); gl.viewport(0, 0, this.w, this.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE);
    this.use('chunk', { uCut: 0 }); this.draws(vis, cam, 0); gl.disable(gl.CULL_FACE); this.set({ uCut: 1 }); this.draws(vis, cam, 1); this.draws(vis, cam, 2);
    if (this.fila.length) this.modelos(this.fila, { uPxT: 1.75 * 2 * Math.tan(s.fov / 2) / 720 });
    if (this.ganchos.opaco.length) { for (const g of this.ganchos.opaco) g(this, s, VP); gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f);
      gl.viewport(0, 0, this.w, this.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE); this.liga(); }
    if (this.nb) { this.use('box'); gl.bindVertexArray(this.bx.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.nb); }
    gl.bindVertexArray(this.empty); gl.depthMask(false); this.use('sky', { uMoon: sky.moon, uStar: sky.star }); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthMask(true);
    // 3. chão molhado e água, lendo uma cópia da cena
    const temAgua = vis.some(c => c.n[3]), molha = Q.ssr && (sky.molhado || 0) > .02 && !s.under; this.copiou = false;
    if (molha) { this.copiaCena(true); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.use('molha', { uMolha: Math.min(1, sky.molhado) });
      gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    if (temAgua) { this.copiaCena(true); this.use('water', { uSSR: Q.ssr }); this.draws(vis, cam, 3); }
    this.fxPass(s);
    // 4. raios de luz em meia resolução
    const volOn = Q.vol && shOn && dim !== 1; gl.disable(gl.DEPTH_TEST); if (volOn) this.pass(this.vol, 'vol', null, [[5, this.main.d]]);
    // 5. mão do jogador, espremida na frente da cena para não atravessar paredes
    if (this.nv) { this.bind(5, T2, this.copy.d); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f);
      gl.viewport(0, 0, this.w, this.h); gl.depthRange(0, .008);
      this.use('box', { uNoFog: 1, uShOn: 0, uVP: M4.mul(M4.persp(1.05, this.w / this.h, .02, 20), V) }); gl.bindVertexArray(this.bv.a);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.nv); gl.depthRange(0, 1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); }
    this.fgOn = !!(Q.fg && s.fluido); this.pos(s, volOn, solV, VP); if (this.fgOn) this.meio(s, E.uIVP); else this.ant = null;
    for (const i of [4, 5, 6, 7, 23, 24]) this.bind(i, T2, null); this.nb = this.nv = 0; this.fila.length = 0;
  }
  copiaCena(cor) { const gl = this.gl; if (!this.copy) this.fb.push(this.copy = this.alvoS(this.w, this.h)); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.main.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.copy.f);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, (cor ? gl.COLOR_BUFFER_BIT : 0) | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); this.bind(4, gl.TEXTURE_2D, this.copy.t); this.bind(5, gl.TEXTURE_2D, this.copy.d); this.copiou = true; }
  // Brilho, foco, tons e antisserrilhado
  pos(s, volOn, solV, VP) {
    const gl = this.gl, T2 = gl.TEXTURE_2D, sky = s.sky, px = o => [1 / o.w, 1 / o.h]; let src = this.main;
    if (this.q.brilho === false) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.bl[0].f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } else {
    this.bl.forEach((b, i) => { this.pass(b, 'down', { uPx: px(src), uFirst: i ? 0 : 1 }, [[6, src.t]]); src = b; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = this.bl.length - 1; i > 0; i--) this.pass(this.bl[i - 1], 'up', { uPx: px(this.bl[i]) }, [[6, this.bl[i].t]]); gl.disable(gl.BLEND); }
    const F = this.q.foco === false ? null : s.foco, foco = F ? (typeof F === 'number' ? [F, 1] : [F.d || 4, F.f ?? 1]) : null; if (foco) {
      if (!this.borra) this.borra = this.alvo(Math.ceil(this.w / 2), Math.ceil(this.h / 2));
      this.pass(this.borra, 'foco', { uFoco: foco, uPx: [1 / this.w, 1 / this.h] }, [[6, this.main.t], [5, this.main.d]]); }
    // posição do sol na tela para o reflexo da lente
    const c = [0, 1, 3].map(r => VP[r] * solV[0] + VP[4 + r] * solV[1] + VP[8 + r] * solV[2]), solT = c[2] > .01 ? [c[0] / c[2] * .5 + .5,
      c[1] / c[2] * .5 + .5] : [-9, -9], borda = Math.max(Math.abs(solT[0] - .5), Math.abs(solT[1] - .5));
    const solF = s.under || !(s.dim === 0 || s.dim === 4 || s.dim === undefined) ? 0 : smooth(.58, .42, borda) * (1 - sky.night) * smooth(-.04, .05,
      solV[1]) * (1 - .8 * clamp((sky.nuvens ?? .5) - .8, 0, 1));
    const gr = sky.grade || { s: [0, 0, 0], l: [1, 1, 1] };
    this.pass(this.ldr, 'comp', { uHurt: s.hurt || 0, uExp: sky.exp, uVolOn: volOn ? 1 : 0, uVPx: px(this.vol), uSat: sky.sat ?? 1,
      uTomC: sky.tom || [1, 1, 1], uGrS: gr.s, uGrL: gr.l, uTraco: s.under ? 0 : this.q.traco, uVeloz: clamp(s.veloz || 0, 0, 1),
      uFocoOn: foco ? 1 : 0, uPxC: [1 / this.w, 1 / this.h], uSolT: solT, uSolF: solF, uAsp: this.w / this.h },
      [[6, this.main.t], [7, this.bl[0].t], [23, this.vol.t], [5, this.main.d], [24, foco ? this.borra.t : null]]);
    this.saida();
  }
  pass(dst, prog, u, tx) { const gl = this.gl; for (const [i, t] of tx) this.bind(i, gl.TEXTURE_2D, t); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
    gl.viewport(0, 0, dst.w, dst.h); this.use(prog, u); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // ---------- modelos ----------
  // Devolve o modelo pronto na GPU. chave = nome em Reg.modelo, ou um objeto vindo de Malha.fim()
  malha(k) {
    let g = this.gm.get(k); if (g) return g; const m = typeof k === 'string' ? (Reg.modelo[k] ? Reg.modelo[k]().fim() : null) : k;
      if (!m) throw new Error('modelo não existe: ' + k); const gl = this.gl;
    g = { ...m, vao: gl.createVertexArray(), vb: gl.createBuffer() }; delete g.buf; gl.bindVertexArray(g.vao); gl.bindBuffer(gl.ARRAY_BUFFER, g.vb);
      gl.bufferData(gl.ARRAY_BUFFER, m.buf, gl.STATIC_DRAW); for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 32, 12);
      gl.vertexAttribPointer(2, 3, gl.BYTE, true, 32, 16); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 32, 20);
      gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 32, 24); gl.vertexAttribPointer(5, 2, gl.UNSIGNED_SHORT, true, 32, 28);
    gl.bindVertexArray(null); this.gm.set(k, g); return g;
  }
  soltaMalha(k) { const g = this.gm.get(k); if (g) { this.gl.deleteVertexArray(g.vao); this.gl.deleteBuffer(g.vb); this.gm.delete(k); } }
  // Enfileira um modelo para este quadro. mats = pose.mats (é copiada). o: { luz:[r,g,b,céu], pal:[slot→[r,g,b]], flash:[r,g,b,força], alfa, traco, rosto:[u,v,lu,lv], iris:[r,g,b], sombra:false }
  desenha(malha, mats, o = {}) { this.fila.push({ g: malha, mats: mats.slice(), luz: [0, 0, 0, 1], traco: 1, ...o }); }
  modelo1(d) { const gl = this.gl, U = this.cur.u; gl.uniform4fv(U.uOss.l, d.mats); gl.bindVertexArray(d.g.vao);
    gl.drawArrays(gl.TRIANGLES, 0, d.g.n); this.stats.tri += d.g.n / 3; this.stats.ch++; }
  modelos(L, ex) {
    const gl = this.gl, pal = new Float32Array(24), P1 = d => { pal.fill(1); if (d.pal) for (let i = 1; i < 8; i++) if (d.pal[i]) {
      const c = typeof d.pal[i] === 'number' ? hexRgb(d.pal[i]) : d.pal[i]; for (let j = 0; j < 3; j++) pal[i * 3 + j] = c[j] * c[j]; } return {
      uPal: pal, uLz: d.luz, uFlash: d.flash || [0, 0, 0, 0], uAlfa: d.alfa ?? 1, uFace: d.rosto || [0, 0, 1, 1], uIris: d.iris || [.2, .5, 1] }; };
    if (this.rostoT) this.bind(8, gl.TEXTURE_2D, this.rostoT); gl.disable(gl.CULL_FACE); this.use('mod', ex); for (const d of L) { this.set(P1(d));
      this.modelo1(d); }
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); this.use('modO', ex);
    for (const d of L) if (d.traco && (d.alfa ?? 1) > .99) {
      const m = d.mats, b = d.g.bb, esc = Math.hypot(m[0], m[4], m[8]) || 1, tam = b ? Math.max(b[4] - b[1], (b[3] - b[0]) * .6,
      (b[5] - b[2]) * .6) * esc : 1.7; this.set(P1(d)); this.set({ uTraco: d.traco, uTeto: clamp(tam * .0085, .006, .30) }); this.modelo1(d); }
    gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE);
  }

  // ---------- efeitos ----------
  fxInit() {
    const gl = this.gl; this.fxA = new Float32Array(MAXFX * 36); this.fxN = 0; this.fxB = new Float32Array(MAXFX * 36); this.fxM = 0;
      this.fxVao = gl.createVertexArray(); this.fxVb = gl.createBuffer(); gl.bindVertexArray(this.fxVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.fxVb);
      gl.bufferData(gl.ARRAY_BUFFER, MAXFX * 36 * 4, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 2, 12], [2, 4, 20]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36,
      o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bindVertexArray(null);
    const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(1, '#fff0');
      g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.atlasFx(c);
  }
  // Quadro livre: a,b,c,d = cantos relativos à câmera; uv = [u0,v0,u1,v1] no atlas; cor = [r,g,b,a] (rgb pode passar de 1 para brilhar); add = soma luz (true) ou mistura (false)
  quad(a, b, c, d, uv, cor, add = true) {
    const n = add ? this.fxN : this.fxM; if (n >= MAXFX) return; const A = add ? this.fxA : this.fxB; let o = n * 36;
    const v = (p, s, t) => { A[o++] = p[0]; A[o++] = p[1]; A[o++] = p[2]; A[o++] = s; A[o++] = t; A[o++] = cor[0]; A[o++] = cor[1]; A[o++] = cor[2];
      A[o++] = cor[3]; }; v(a, uv[0], uv[3]); v(b, uv[2], uv[3]); v(c, uv[2], uv[1]); v(d, uv[0], uv[1]); if (add) this.fxN++; else this.fxM++;
  }
  // Quadro sempre virado para a câmera
  letreiro(x, y, z, w, h, uv, cor, add = true, giro = 0) {
    const R = this.camR || [1, 0, 0], U = this.camU || [0, 1, 0], c = Math.cos(giro), s = Math.sin(giro), k = (i, j) => {
      const a = (i * c - j * s) * w / 2, b = (i * s + j * c) * h / 2; return [x + R[0] * a + U[0] * b, y + R[1] * a + U[1] * b, z + R[2] * a + U[2] * b]; };
    this.quad(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1), uv, cor, add);
  }
  fxPass(s) {
    const gl = this.gl; if (this.ganchos.fx.length) { for (const g of this.ganchos.fx) g(this, s); this.liga(); } if (!this.fxN && !this.fxM) return;
    if (!this.copiou) this.copiaCena(false); gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); gl.viewport(0, 0, this.w, this.h);
      this.bind(5, gl.TEXTURE_2D, this.copy.d); this.bind(9, gl.TEXTURE_2D, this.fxT);
    gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.fxVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxVb);
    if (this.fxM) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxB, 0, this.fxM * 36);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.use('fx', { uAdd: 0 });
      gl.drawElements(gl.TRIANGLES, this.fxM * 6, gl.UNSIGNED_INT, 0); }
    if (this.fxN) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxA, 0, this.fxN * 36); gl.blendFunc(gl.ONE, gl.ONE); this.use('fx', { uAdd: 1 });
      gl.drawElements(gl.TRIANGLES, this.fxN * 6, gl.UNSIGNED_INT, 0); }
    gl.depthMask(true); gl.disable(gl.BLEND); this.fxN = this.fxM = 0;
  }

  // Foto de modelos em fundo transparente. lista: [{ malha, mats, ...opções de desenha }] já relativa à câmera em (0,0,0) olhando para yaw/pitch. Desenha em 2× e reduz. Devolve um canvas.
  retrato(lista, w, h, o = {}) {
    const gl = this.gl, f = this.retF || (this.retF = {}), k = w + 'x' + h; let b = f[k]; if (!b) { const K = Object.keys(f); if (K.length > 7) {
      this.soltaAlvo(f[K[0]].g); this.soltaAlvo(f[K[0]].p); delete f[K[0]]; } b = f[k] = { g: this.alvo(w * 2, h * 2, true), p: this.alvo(w, h, false, true) }; }
    const fov = o.fov || .5, VP = M4.mul(M4.persp(fov, w / h, .05, 200), M4.view(o.yaw || 0, o.pitch || 0)), velho = this.env;
    this.env = Object.assign(this.envBase(), { uSun: X34.un(o.sol || [.45, .75, .6]), uSunCol: (o.luzSol || [1.9, 1.75, 1.6]).map(v => v * .42),
      uAmb: (o.amb || [.55, .58, .72]).map((v, i) => v * [.66, .66, .82][i]), uVP: VP, uNoFog: 1, uNF: [.05, 200], uRes: [w * 2, h * 2],
      uPxT: 1.5 * 2 * Math.tan(fov / 2) / Math.max(h, 200) });
    this.liga(true); gl.bindFramebuffer(gl.FRAMEBUFFER, b.g.f); gl.viewport(0, 0, w * 2, h * 2); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.modelos(lista.map(d => ({ g: d.malha, luz: [0, 0, 0, 1], traco: 1, ...d }))); gl.disable(gl.DEPTH_TEST);
      this.pass(b.p, 'retr', { uPx: [.5 / w, .5 / h] }, [[6, b.g.t]]);
    const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.env = velho; this.bind(6, gl.TEXTURE_2D, null);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4, q = px[a + 3] / 255 || 1;
      I.data[d] = px[a] / q; I.data[d + 1] = px[a + 1] / q; I.data[d + 2] = px[a + 2] / q; I.data[d + 3] = px[a + 3]; } g.putImageData(I, 0, 0); return c;
  }
}
Renderer.prototype.ramp = new Float32Array(RAMP.flatMap(c => c.map(v => (v / 255) ** 2)));

/* ---------- céu ao longo do dia ----------
   t em [0,1): 0 = meia-noite, .25 = nascer, .5 = meio-dia. Campos devolvidos (tudo em cor linear):
     L direção da luz principal (sol ou lua) · S direção verdadeira do sol · moon · sun cor da luz · amb luz ambiente · piso luz mínima
     zen, mei, hor, opo, nad: céu no alto, no meio, no horizonte do lado do sol, no lado oposto e abaixo do horizonte
     night 0..1 · sh sombras 0..1 · elev · star · exp exposição · grade { s sombras, l luzes } · aguaR, aguaF água rasa e funda
   Podem ser alterados por outros sistemas: nuvens 0..1.5 · neblina (×) · sat · aurora 0..1 · relampago 0..1 · tom [r,g,b] · molhado 0..1 (chão que reflete) */
const corLin = h => [16, 8, 0].map(s => ((h >> s & 255) / 255) ** 2.2);
const CEU_CHAVES = [                               // [altura do sol, zênite, meio, horizonte, oposto, luz ambiente, cor da luz]
  [-.34, 0x0a1038, 0x15205c, 0x2a3f8c, 0x233474, [.066, .086, .215], null], [-.16, 0x141650, 0x332c86, 0x8a4a9c, 0x33398a, [.090, .086, .225], null],
  [-.04, 0x20307c, 0x7c4cae, 0xff7d62, 0x7a5cb6, [.185, .150, .310], [1.0, .30, .22]], [.05, 0x2a4ca6, 0xc870b0, 0xffa85a, 0xb884cc, [.270, .220,
    .390], [1.16, .56, .25]],
  [.17, 0x2a62c8, 0x86a4e4, 0xffd890, 0xcfc0e6, [.300, .290, .450], [1.12, .77, .42]], [.36, 0x1c5cd2, 0x4c9cf4, 0xc2e8fb, 0xb2dcf8, [.295, .330,
    .505], [.87, .76, .56]],
  [1.1, 0x1450c6, 0x3a92f2, 0xa8defb, 0x9cd6fa, [.290, .335, .520], [.81, .745, .59]]].map(k => k.map((v, i) => i && typeof v === 'number' ? corLin(v) : v));
const CEU_FIXO = {                                 // dimensões sem ciclo de dia
  1: { zen: corLin(0x14030c), mei: corLin(0x2c0610), hor: corLin(0x781a16), opo: corLin(0x521018), nad: corLin(0x380a10), amb: [.20, .060, .075],
    piso: [.120, .068, .122], sun: [0, 0, 0], sh: 0, night: 1, nuvens: 1.25, neblina: 2.1, exp: 1.12, aguaR: [.30, .05, .04], aguaF: [.06, .004,
    .012], grade: { s: [.020, .002, .010], l: [1.03, .97, .96] } },
  2: { zen: corLin(0x2c2478), mei: corLin(0x6a4ab8), hor: corLin(0xf0a0cc), opo: corLin(0x8cc4ec), nad: corLin(0x3a2c86), amb: [.255, .235, .450],
    piso: [.026, .022, .055], sun: [.74, .58, .62], sh: 1, night: .55, nuvens: .30, neblina: .8, exp: 1, aguaR: [.20, .45, .62], aguaF: [.06, .06,
    .35], grade: { s: [.012, .004, .026], l: [1.01, .99, 1.02] } },
  3: { zen: corLin(0x0c0824), mei: corLin(0x2a1450), hor: corLin(0x7a2a80), opo: corLin(0x2c4c96), nad: corLin(0x140a2c), amb: [.105, .082, .215],
    piso: [.026, .018, .052], sun: [.13, .11, .27], sh: 1, night: 1, nuvens: .80, neblina: 1.5, exp: 1.18, molhado: .9, aguaR: [.10, .20, .42],
    aguaF: [.02, .01, .12], grade: { s: [.010, .002, .026], l: [1.02, .98, 1.05] } },
};
function skyAt(t, dim = 0, G = null) {
  const un = v => { const l = Math.hypot(...v); return v.map(x => x / l);
    }, a = (t - .25) * Math.PI * 2, e = Math.sin(a), c = Math.cos(a), r = t * 6.283, cr = Math.cos(r), sr = Math.sin(r), star = new Float32Array([cr,
    sr, 0, -sr, cr, 0, 0, 0, 1]);
  const S = un([c, e * .92 + .02, .38]), M = un([-c, -e * .92 + .02, -.30]), livre = {
    aurora: 0, relampago: 0, tom: [1, 1, 1], sat: 1, molhado: 0 }, F = CEU_FIXO[dim];
  if (F) { const L = dim === 2 ? un([.52, .66, .40]) : un([.35, .80, -.42]); return {
    ...livre, L, S: dim === 2 ? un([-.30, .50, .62]) : L, moon: un([-.4, .5, .6]), elev: 1, star, ...F, amb: F.amb.slice(), sun: F.sun.slice(),
    zen: F.zen.slice(), hor: F.hor.slice() }; }
  const K = CEU_CHAVES; let i = 0; while (i < K.length - 2 && K[i + 1][0] < S[1]) i++;
    const A = K[i], B = K[i + 1], k = clamp((S[1] - A[0]) / (B[0] - A[0]), 0, 1), kk = k * k * (3 - 2 * k), mx = j => A[j].map((v, q) => lerp(v, B[j][q], kk));
  const day = S[1] > -.015, up = day ? smooth(-.015, .07, S[1]) : smooth(-.015, .16, M[1]),
    sun = day ? (A[6] ? mx(6) : B[6]).map(v => v * up) : [.105 * up, .150 * up, .330 * up], night = 1 - smooth(-.20, .02, S[1]), ouro = smooth(-.12,
    .03, S[1]) * (1 - smooth(.10, .42, S[1])), n1 = night * (1 - ouro);
  const hor = mx(3), mei = mx(2); return {
    ...livre, L: day ? S : M, S, sun, moon: M, zen: mx(1), mei, hor, opo: mx(4), nad: hor.map((v, q) => v * .45 + mei[q] * .30), amb: mx(5),
    piso: [.012, .012, .026], night, sh: up, elev: S[1], star, exp: lerp(1, 1.22, night), nuvens: .52, neblina: 1,
    aguaR: [lerp(.035, .03, night), lerp(.66, .40, night), lerp(.62, .54, night)], aguaF: [.003, lerp(.185, .10, night), lerp(.43, .36, night)],
    grade: { s: [.001 + .010 * ouro + .002 * n1, .001 * ouro + .001 * n1, .004 + .014 * ouro + .010 * n1], l: [1 + .025 * ouro, 1 - .012 * ouro,
      1 - .035 * ouro + .02 * n1] } };
}
