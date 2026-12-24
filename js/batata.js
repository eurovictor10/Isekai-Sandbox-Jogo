// Isekai Sandbox — desenho simples, usado pelo nível Batata: feito para celular fraco e notebook antigo sem placa de vídeo.
'use strict';
/* Um caminho à parte dentro do mesmo Renderer: quando q.simples está ligado, frame() vem para cá e nada do desenho normal roda.
   A luz e a neblina são contas por vértice e cada ponto da tela lê uma textura só. Não há sombra, reflexo, brilho, nuvem em relevo, folha solta nem contorno.
   A tela é desenhada pequena e o navegador estica. Os programas moram em SIMPLES e só são montados quando este caminho é usado. */
const SIMPLES = { b_bloco: ['bBlocoV', 'bBlocoF'], b_corte: ['bCorteV', 'bCorteF'], b_mod: ['bModV', 'bModF'], b_caixa: ['bCaixaV', 'bCaixaF'], b_agua: ['bAguaV', 'bAguaF'], b_ceu: ['quadV', 'bCeuF'], b_fim: ['quadV', 'bFimF'] };

// neblina em duas partes, para o vértice: cor final = cor × vT + vF
const GL_NEB = `
void neblina(vec3 p, out vec3 T, out vec3 F){
  float L = length(p); vec3 d = p / max(L, .001);
  if(uUnder > .5){ float e = exp(-L * .034); T = mix(vec3(1.), vec3(.55, .95, 1.), 1. - exp(-L * .10)) * e; F = corAgua(d) * (1. - e); return; }
  float R = length(p.xz), baixo = exp(-max(p.y + uCam.y - 62., 0.) * .024), f = 1. - exp(-pow(L * uFogK * (.00052 + .00062 * baixo), 1.12));
  f = uFogL > .5 ? max(f, smoothstep(1180., 1590., R)) : max(f * 1.25, smoothstep(uFar * .70, uFar * .97, R)); f = clamp(f, 0., 1.);
  vec3 s = skyBase(normalize(vec3(d.x, max(d.y, .015), d.z))); T = vec3(1. - f); F = mix(s, uCeuM * .85 + s * .15, .55 * (1. - f) * (1. - f)) * f; }`;
const GL_LUZ_S = `
uniform vec4 uPL[4]; uniform vec3 uPC[4];
vec3 luzS(vec3 p, vec3 N, vec4 l, float ao, float folha){
  float sk = l.a * (.30 + .70 * l.a), nl = dot(N, uSun), dif = mix(rampaLuz(nl), .34 + .66 * smoothstep(-.30, .50, nl), folha), lit = dif * smoothstep(.20, .70, l.a);
  vec3 aoC = mix(vec3(.46, .40, .74), vec3(1.), ao), amb = (uAmb * mix(.70, 1.06, N.y * .5 + .5) + uSunCol * mix(.15, .02, N.y * .5 + .5)) * sk * vec3(.98, .96, 1.05);
  vec3 q = l.rgb * l.rgb, bl = q * vec3(1.35, 1.22, 1.20) + q * q * .35 + l.rgb * .035;
  for(int i = 0; i < 4; i++){ float r = uPL[i].w; if(r <= 0.) continue; vec3 d = uPL[i].xyz - p; float a = max(1. - length(d) / r, 0.); bl += uPC[i] * a * a * .8; }
  bl /= 1. + 1.5 * dot(uAmb + uSunCol, vec3(.33)) * sk; return (amb + uPisoL + bl) * aoC + uSunCol * lit * mix(1., ao, .22); }`;
const blocoV = corte => GL_HEAD + `
layout(location=0) in uvec3 aD; uniform mat4 uVP; uniform vec3 uOrg, uRamp[6]; uniform sampler2D uClasse; uniform float uPerto; uniform vec4 uBreak;
out vec2 vUV; out vec3 vCor, vT, vF, vB; flat out vec3 vTom; flat out vec2 vI;` + GL_ENV + GL_BASIS + GL_NEB + GL_LUZ_S + `
void main(){
  vec3 p = vec3(aD.x & 511u, (aD.x >> 9) & 4095u, (aD.x >> 21) & 511u) / 16. - vec3(4., 1., 4.) + uOrg; uint b = aD.y; int f = int(b & 7u), tk = int((b >> 27) & 3u), ex = int(b >> 30);
  bool planta = ((b >> 29) & 1u) == 1u, copa = ((b >> 21) & 3u) == 1u && !planta; float lay = float((b >> 13) & 255u); vec4 cls = texelFetch(uClasse, ivec2(int(lay), 0), 0) * 255.;
  gl_Position = uVP * vec4(p, 1.); vUV = vec2((b >> 3) & 31u, (b >> 8) & 31u) / 16.; vI = vec2(lay, 0.); vTom = vec3(1.);
  vec3 N = planta ? vec3(0., 1., 0.) : f == 6 ? normalize(vec3(0., 1., 0.) - DR[ex]) : FN[f]; vec4 l = vec4(aD.z & 255u, (aD.z >> 8) & 255u, (aD.z >> 16) & 255u, aD.z >> 24) / 255.;
  if(uUnder > .5) l.a = .50 + .50 * l.a; float a = float(aD.x >> 30), ao = a > 2.5 ? 1. : a > 1.5 ? .72 : a > .5 ? .46 : .24; if(planta) ao = mix(.38, 1., smoothstep(1., .25, vUV.y));
  vCor = luzS(p, N, l, ao, planta ? .55 : copa ? .75 : 0.); if(copa) vCor *= .86; vB = p + uCam - uBreak.xyz - N * .01;
  if(tk == 1 || tk == 2){ float r = float((b >> 23) & 15u) / 3.; int i = min(int(r), 4); vec3 c = mix(uRamp[i], uRamp[i + 1], r - float(i)) * 1.40; c = variaRelva(c, (p + uCam).xz); if(tk == 1) vCor *= c; else { vTom = c; vI.y = 1.; } }
  vCor += cls.g / 255. * 1.6; if(cls.r > 7.5 && cls.r < 8.5) vCor = vec3(1.9 + .25 * sin(uTime * 1.3 + dot(p + uCam, vec3(.4))));` + (corte ? `
  if(ex == 2 && !planta && !copa){ vI.y = cls.r > 9.5 ? cls.r : 0.; if(vI.y > 0.) vCor = vec3(1.); }
  if(planta && dot(p, p) < uPerto * uPerto * .4) gl_Position = vec4(2., 2., 2., 1.);` : '') + `
  neblina(p, vT, vF);
}`;
const blocoF = corte => GL_HEAD + `
in vec2 vUV; in vec3 vCor, vT, vF, vB; flat in vec3 vTom; flat in vec2 vI; out vec4 o; uniform sampler2DArray uTex; uniform vec4 uBreak; uniform float uTime;
void main(){` + (corte ? `
  if(vI.y > 9.){ float g = sin(vUV.x * 6.2832 + uTime * 2.1) * sin(vUV.y * 6.2832 - uTime * 1.6) * .5 + .5; vec3 c = vI.y < 10.5 ? mix(vec3(.03, .16, .62), vec3(.55, 1.2, 1.7), g) : vI.y < 11.5 ? mix(vec3(.40, .02, .05), vec3(1.7, .55, .15), g) : mix(vec3(.30, .04, .55), vec3(1.5, .35, 1.4), g);
    o = vec4(c * vT + vF, 1.); return; }` : '') + `
  vec4 t = texture(uTex, vec3(vUV, vI.x));` + (corte ? ' if(t.a < .35) discard;' : '') + `
  vec3 a = t.rgb * t.rgb * (.75 + .25 * t.rgb); if(vI.y > .5 && t.a < .5) a *= vTom;
  if(uBreak.w > 0. && all(greaterThan(vB, vec3(-.002))) && all(lessThan(vB, vec3(1.002)))) a = mix(a, a * vec3(.10, .08, .16), smoothstep(uBreak.w + .05, uBreak.w - .03, texture(uTex, vec3(vUV, ${camadaDe('rachadura')}.)).r));
  o = vec4(a * vCor * vT + vF, 1.);
}`;
SH.bBlocoV = blocoV(false); SH.bBlocoF = blocoF(false); SH.bCorteV = blocoV(true); SH.bCorteF = blocoF(true);

SH.bModV = GL_HEAD + GL_OSSO + `
uniform vec4 uLz; out vec3 vA, vLu, vT, vF; out vec2 vUV; out float vE; flat out int vM;` + GL_ENV + GL_NEB + GL_LUZ_S + `
void main(){ vec3 p = osso(aP, 1.), N = normalize(osso(aN, 0.)); vA = aC.rgb * aC.rgb; if(aX.y > 0u) vA *= uPal[min(int(aX.y), 7)]; vE = aC.a; vUV = aT; vM = int(aX.z); gl_Position = uVP * vec4(p, 1.);
  bool pele = vM == 1 || vM == 4; float nl = dot(N, uSun), sh = smoothstep(.20, .70, uLz.a), lit = (pele ? smoothstep(-.06, .10, nl) : smoothstep(-.05, .16, nl)) * sh, ceu = uLz.a * (.30 + .70 * uLz.a);
  vec3 amb = (uAmb * mix(.86, 1.10, N.y * .5 + .5) + uSunCol * .07) * ceu * (1.12 + .30 * uNight) * (pele ? vec3(1.22, .93, .90) : vM == 2 ? vec3(.98, .92, 1.08) : vec3(1.)), q = uLz.rgb * uLz.rgb, bl = (q * vec3(1.35, 1.22, 1.20) + q * q * .35 + uLz.rgb * .035) * .9;
  for(int i = 0; i < 4; i++){ float r = uPL[i].w; if(r <= 0.) continue; vec3 d = uPL[i].xyz - p; float a = max(1. - length(d) / r, 0.); bl += uPC[i] * a * a * .8; }
  bl /= 1. + 1.4 * dot(uAmb + uSunCol, vec3(.33)) * ceu; vLu = amb + bl + uPisoL * 1.6 + .012 + uSunCol * lit; if(vM == 6) vLu = vec3(1.5); else if(vM == 7) vLu = vec3(1.25); neblina(p, vT, vF); }`;
SH.bModF = GL_HEAD + `
in vec3 vA, vLu, vT, vF; in vec2 vUV; in float vE; flat in int vM; out vec4 o; uniform vec4 uFlash, uFace; uniform vec3 uIris; uniform float uAlfa; uniform sampler2D uRosto;
void main(){
  if(uAlfa < .99 && fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))) > uAlfa) discard;
  vec3 a = vA, l = vLu;
  if(vM == 4){ vec4 t = texture(uRosto, uFace.xy + vUV * uFace.zw); vec3 q = smoothstep(vec3(.2), vec3(.8), t.rgb); a = mix(a, vec3(.92, .22, .24), t.a * .50); a = mix(a, vec3(1., .985, .97), q.b);
    a = mix(a, uIris * mix(.30, 1.45, smoothstep(.15, .85, vUV.y)) + uIris * uIris * .25, q.r); a = mix(a, vec3(.045, .018, .045), q.g); l = mix(l, max(l, vec3(.4)), max(q.r, q.b) * (1. - q.g) * .75); }
  vec3 c = mix(a * l, a * 2.3, vE); c = mix(c, uFlash.rgb * 1.8, uFlash.a); o = vec4(c * vT + vF, 1.);
}`;

SH.bCaixaV = GL_HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; layout(location=2) in float aF; layout(location=3) in vec4 m0; layout(location=4) in vec4 m1; layout(location=5) in vec4 m2; layout(location=6) in vec4 aC;
layout(location=7) in vec4 aL; layout(location=8) in vec4 aB; uniform mat4 uVP; uniform float uNoFog; out vec3 vUV, vLu, vT, vF; out vec4 vC;` + GL_ENV + GL_BASIS + GL_NEB + GL_LUZ_S + `
void main(){ vec4 q = vec4(aP, 1.); vec3 p = vec3(dot(m0, q), dot(m1, q), dot(m2, q)); mat3 M = transpose(mat3(m0.xyz, m1.xyz, m2.xyz)); int f = int(aF); vUV = vec3(aT * aB.w, f == 2 ? aB.x : f == 3 ? aB.y : aB.z); vC = aC;
  vLu = luzS(p, normalize(M * FN[f]), aL, 1., 0.); gl_Position = uVP * vec4(p, 1.); if(uNoFog > .5){ vT = vec3(1.); vF = vec3(0.); } else neblina(p, vT, vF); }`;
SH.bCaixaF = GL_HEAD + `
in vec3 vUV, vLu, vT, vF; in vec4 vC; out vec4 o; uniform sampler2DArray uTex;
void main(){ int c0 = int(vUV.z + .5); vec4 t = texture(uTex, vUV); if(t.a < .35 && c0 != ${camadaDe('capim_lado')}) discard; vec3 col = c0 == ${camadaDe('capim_lado')} && t.a >= .5 ? vec3(1.) : vC.rgb;
  vec3 c = mix(t.rgb * t.rgb * (.75 + .25 * t.rgb) * col * vLu, vC.rgb * 2.4, vC.a); o = vec4(c * vT + vF, 1.); }`;

SH.bAguaV = GL_HEAD + `
layout(location=0) in uvec3 aD; uniform mat4 uVP; uniform vec3 uOrg; out vec3 vW, vLu, vT, vF; out float vV; flat out int vL;` + GL_ENV + GL_NEB + GL_LUZ_S + `
void main(){ vec3 p = vec3(aD.x & 511u, (aD.x >> 9) & 4095u, (aD.x >> 21) & 511u) / 16. - vec3(4., 1., 4.) + uOrg; vW = p + uCam; if(((aD.y >> 21) & 3u) == 3u) p.y += sin(uTime * 1.4 + vW.x * .9 + vW.z * .5) * .04;
  vL = int(aD.y & 7u); vec4 l = vec4(aD.z & 255u, (aD.z >> 8) & 255u, (aD.z >> 16) & 255u, aD.z >> 24) / 255.; float s = l.a * l.a; vec3 q = l.rgb * l.rgb; vLu = (uSunCol * .75 + uAmb * 1.05) * s + q * .9 + uPisoL;
  vec3 V = normalize(p); vV = 1. - abs(V.y); neblina(p, vT, vF); gl_Position = uVP * vec4(p, 1.); }`;
SH.bAguaF = GL_HEAD + `
in vec3 vW, vLu, vT, vF; in float vV; flat in int vL; out vec4 o; uniform sampler2D uArte;` + GL_ENV + `
void main(){ bool top = vL == 2; if(uUnder > .5 && !top) discard;
  vec3 c = mix(uAguaR, uAguaF * 1.1, top ? .38 : .15) * vLu; float a = top ? .74 : .66;
  if(top){ float l = texture(uArte, vW.xz * .055 + uTime * .006).r; c += (uSunCol * .30 + uAmb * .30) * smoothstep(.44, .58, l) * .45; float f = vV * vV * vV; c = mix(c, uCeuM * .7 + uHor * .25, f * .45); a = mix(a, .94, f); }
  else c += (uSunCol * .4 + uAmb * .8) * smoothstep(.50, .64, texture(uNoise, vec2((vW.x + vW.z) * .33, vW.y * .045 + uTime * .16)).r) * .5;
  o = vec4(c * vT + vF, a); }`;

SH.bCeuF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform mat4 uIVP; uniform vec3 uMoon, uSolV; uniform mat3 uStar;` + GL_ENV + `
void main(){ vec4 q = uIVP * vec4(vUV * 2. - 1., 1., 1.); vec3 d = normalize(q.xyz / q.w); if(uUnder > .5){ o = vec4(corAgua(d), 1.); return; }
  vec3 c = skyBase(d); bool fora = uMundo < .5 || uMundo > 3.5;
  if(d.y > .02 || uMundo > 1.5 && uMundo < 2.5){ vec2 p = d.xz / (abs(d.y) + .14); float alto = smoothstep(.02, .20, abs(d.y));
    float e = max(uNight, fora ? 0. : uMundo > 1.5 && uMundo < 2.5 ? 1. : .25); if(e > .05){ vec3 s = uStar * d; vec2 g = (abs(s.y) > .7 ? s.xz / (abs(s.y) + .2) : vec2(atan(s.z, s.x) * 1.4, s.y * 1.6)) * 26., i = floor(g); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3)), dot(i, vec2(419.2, 371.9)), dot(i, vec2(97.3, 157.7)))) * 43758.5453);
      c += vec3(.8, .9, 1.) * step(.80, h.x) * smoothstep(.16, .04, length(fract(g) - .25 - h.yz * .5)) * (.4 + h.w) * e * alto; }
    if(uNuvK > .01){ float n = texture(uNoise, p * .030 + uTime * .0006).r * .66 + texture(uNoise, p * .105 - uTime * .0005).g * .34, L = .70 - .22 * uNuvK, k = smoothstep(L, L + .08, n) * alto;
      c = mix(c, (uSunCol * .72 + uAmb * .75 + uHor * .12) * mix(1., .72, smoothstep(L + .06, L + .22, n)), k * .82); } }
  if(fora){ float s = dot(d, uSolV); c += max(uSunCol, vec3(0.)) * (1. - uNight) * (smoothstep(.9986, .9991, s) * 5. + pow(max(s, 0.), 380.) * .8); float m = dot(d, uMoon); c = mix(c, vec3(1.02, .96, .84), smoothstep(.99795, .9982, m) * mix(.3, 1., uNight)); }
  o = vec4(c, 1.); }`;

// Tons, tremida de dor e vinheta: o mesmo acabamento dos outros níveis, sem os efeitos
SH.bFimF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; uniform float uTime, uHurt, uExp, uSat; uniform vec3 uTomC, uGrS, uGrL;` + GL_TOM + `
void main(){ vec3 c = texture(uSrc, vUV).rgb; c = tom(c * uExp); c = c * uGrL * uTomC + uGrS * (1. - c) * (1. - c);
  float l = dot(c, vec3(.299, .587, .114)), sa = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); c = pow(max(mix(vec3(l), c, uSat * (1.10 - .10 * sa)), 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .22);
  vec2 q = vUV - .5; float v = dot(q, q); c *= mix(vec3(1.), vec3(.80, .79, .87), smoothstep(.18, .62, v)); o = vec4(mix(c, vec3(.86, .07, .16), uHurt * smoothstep(.10, .5, v)), 1.); }`;

Object.assign(Renderer.prototype, {
  // Só dois alvos: a cena e, quando uma magia precisa ler o fundo, uma cópia dela
  alvoS(w, h) {
    const gl = this.gl, T = gl.TEXTURE_2D, o = this.cheio11 === undefined && (this.cheio11 = !!gl.getExtension('EXT_color_buffer_float')) || this.cheio11; if (!o) return this.alvo(w, h, true);
    const tex = (a, b, c, f) => { const t = gl.createTexture(); this.bind(7, T, t); gl.texImage2D(T, 0, a, w, h, 0, b, c, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T, k, f); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, gl.CLAMP_TO_EDGE); return t; };
    const a = { f: gl.createFramebuffer(), t: tex(gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV, gl.NEAREST), d: tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), w, h };
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, a.t, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, a.d, 0); return a;
  },
  // solta tudo o que o desenho normal tinha reservado na placa
  esvazia() {
    const gl = this.gl; for (const f of this.fb || []) this.soltaAlvo(f); this.fb = null; this.soltaAlvo(this.borra); this.borra = null; for (const k in this.ext || {}) this.soltaAlvo(this.ext[k]); this.ext = null;
    for (const k of ['sh', 'sh2']) { const s = this[k]; if (s && s.t) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); } this[k] = { size: 0, t: null }; } this.longe = null; if (this.nuv) { for (const k of 'mabc') this.soltaAlvo(this.nuv[k]); this.nuv = null; } this.main = this.copy = null;
  },
  resizeS() {
    const Q = this.q, dpr = Math.min(window.devicePixelRatio || 1, 1.5), k = Q.scale * this.dyn, m = this.tamS || (this.tamS = { n: 0 }); if (!m.liga) { m.liga = 1; addEventListener('resize', () => { m.n = 0; }); }
    if (m.n-- <= 0 || !this.main) { m.n = 40; m.w = this.cv.clientWidth; m.h = this.cv.clientHeight; }                        // medir a página a cada quadro custa caro
    const w = Math.max(2, Math.round(m.w * dpr * k)), h = Math.max(2, Math.round(m.h * dpr * k));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } if (w === this.w && h === this.h && this.main) return;
    this.esvazia(); this.w = w; this.h = h; this.main = this.alvoS(w, h); this.fb = [this.main];
    // profundidade de quem não tem nada na frente, para as faíscas que só esmaecem perto das paredes
    if (!this.fundoT) { const gl = this.gl, T = gl.TEXTURE_2D; this.fundoT = gl.createTexture(); this.bind(5, T, this.fundoT); gl.texImage2D(T, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([255])); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
  },
  frameS(s) {
    if (this.lost || !this.ta) return; this.resizeS(); this.quadros++; const gl = this.gl, { cam } = s, Q = this.q, sky = s.sky, T2 = gl.TEXTURE_2D, dim = s.dim || 0; this.stats.ch = this.stats.tri = 0; this.fgOn = false; this.ant = null;
    const VP = M4.mul(M4.persp(s.fov, this.w / this.h, PERTO, LONGE), M4.view(s.yaw, s.pitch, s.roll)), V = M4.view(s.yaw, s.pitch, s.roll), sun = sky.L; this.camR = [V[0], V[4], V[8]]; this.camU = [V[1], V[5], V[9]]; this.cam = cam;
    const pl = this.plS || (this.plS = Array.from({ length: 6 }, () => [0, 0, 0, 0])); for (let i = 0; i < 6; i++) { const r = i >> 1, g = i & 1 ? -1 : 1; for (let c = 0; c < 4; c++) pl[i][c] = VP[c * 4 + 3] + g * VP[c * 4 + r]; }
    const vis = this.visS || (this.visS = []), F2 = (Q.r * 16 + 12) ** 2; vis.length = 0;
    for (const c of s.chunks) { if (!c.n || !c.vao) continue; const x = c.cx * 16 - cam[0], z = c.cz * 16 - cam[2]; c.ds = (x + 8) ** 2 + (z + 8) ** 2; if (!this.temHorizonte && c.ds > F2) continue; const y0 = c.lo - cam[1], y1 = c.hi - cam[1]; let ok = true;
      for (const p of pl) if (p[0] * (p[0] > 0 ? x + 16 : x) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z + 16 : z) + p[3] < 0) { ok = false; break; } if (ok) vis.push(c); }
    vis.sort((a, b) => a.ds - b.ds);
    const E = this.env = this.envBase(), raio = clamp(sky.relampago || 0, 0, 1); (s.pl || []).slice(0, 4).forEach((p, i) => { E.uPL.set([p.x - cam[0], p.y - cam[1], p.z - cam[2], p.r], i * 4); E.uPC.set(p.c, i * 3); });
    Object.assign(E, { uSun: sun, uSolV: sky.S || sun, uSunCol: sky.sun, uZen: sky.zen, uCeuM: sky.mei || sky.hor, uHor: sky.hor, uCeuO: sky.opo || sky.hor, uCeuN: sky.nad || sky.hor, uPisoL: sky.piso || [.012, .012, .024], uAguaR: sky.aguaR || E.uAguaR, uAguaF: sky.aguaF || E.uAguaF,
      uAmb: raio ? sky.amb.map((v, i) => v + raio * [.55, .60, .95][i]) : sky.amb, uNight: sky.night, uCam: cam, uTime: s.time, uFar: Q.r * 16, uUnder: s.under ? 1 : 0, uWet: sky.molhado || 0, uFogL: this.temHorizonte ? 1 : 0, uFogK: sky.neblina ?? 1, uNuvK: sky.nuvens ?? .5, uRaio: raio, uMundo: dim,
      uVP: VP, uIVP: M4.inv(VP), uNF: [PERTO, LONGE], uBreak: s.brk || [0, 0, 0, 0], uPerto: s.perto || 1.2, uRes: [this.w, this.h] });
    this.liga(true); gl.disable(gl.BLEND); this.copiou = false;
    if (this.nb) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bx.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.inst, 0, this.nb * BF); } if (this.nv) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bv.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.vinst, 0, this.nv * BF); }
    const volta = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); gl.viewport(0, 0, this.w, this.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); };
    volta(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); this.use('b_bloco'); this.draws(vis, cam, 0); gl.disable(gl.CULL_FACE); this.use('b_corte'); this.draws(vis, cam, 1); if (Q.tufo > 0) this.draws(vis, cam, 2);
    if (this.fila.length) this.modelosS(this.fila);
    if (this.ganchos.opaco.length) { for (const g of this.ganchos.opaco) g(this, s, VP); volta(); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); this.liga(true); }
    if (this.nb) { this.use('b_caixa'); gl.bindVertexArray(this.bx.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.nb); }
    gl.bindVertexArray(this.empty); gl.depthMask(false); this.use('b_ceu', { uMoon: sky.moon, uStar: sky.star }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    if (vis.some(c => c.n[3])) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.use('b_agua'); this.draws(vis, cam, 3); gl.disable(gl.BLEND); }
    this.bind(5, T2, this.fundoT); this.fxPass(s); gl.disable(gl.DEPTH_TEST);
    if (this.nv) { volta(); gl.enable(gl.CULL_FACE); gl.depthRange(0, .008); this.use('b_caixa', { uNoFog: 1, uVP: M4.mul(M4.persp(1.05, this.w / this.h, .02, 20), V) }); gl.bindVertexArray(this.bv.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.nv); gl.depthRange(0, 1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); }
    const gr = sky.grade || { s: [0, 0, 0], l: [1, 1, 1] }; gl.disable(gl.BLEND); this.pass({ f: null, w: this.w, h: this.h }, 'b_fim', { uHurt: s.hurt || 0, uExp: sky.exp, uSat: sky.sat ?? 1, uTomC: sky.tom || [1, 1, 1], uGrS: gr.s, uGrL: gr.l }, [[6, this.main.t]]);
    for (const i of [4, 5, 6, 7, 23, 24]) this.bind(i, T2, null); this.nb = this.nv = 0; this.fila.length = 0;
  },
  modelosS(L) {
    const gl = this.gl, pal = this.palS || (this.palS = new Float32Array(24)), nada = [0, 0, 0, 0], F0 = [0, 0, 1, 1], I0 = [.2, .5, 1]; if (this.rostoT) this.bind(8, gl.TEXTURE_2D, this.rostoT); gl.disable(gl.CULL_FACE); this.use('b_mod');
    for (const d of L) { pal.fill(1); if (d.pal) for (let i = 1; i < 8; i++) if (d.pal[i]) { const c = typeof d.pal[i] === 'number' ? hexRgb(d.pal[i]) : d.pal[i]; for (let j = 0; j < 3; j++) pal[i * 3 + j] = c[j] * c[j]; }
      this.set({ uPal: pal, uLz: d.luz, uFlash: d.flash || nada, uAlfa: d.alfa ?? 1, uFace: d.rosto || F0, uIris: d.iris || I0 }); this.modelo1(d); }
  },
  // Uma criatura longe repete a última pose por alguns quadros, só mudando de lugar. desenha() é quem calcula a pose de verdade
  repete(e, cam, d2, n, desenha) {
    const p = d2 > 900 ? 4 : d2 > 256 ? 3 : 2, r = e._rep;
    if (r && r.m === e.morto && (n + e.id) % p) { const x = e.x - r.x - cam[0] + r.a, y = e.y - r.y - cam[1] + r.b, z = e.z - r.z - cam[2] + r.c; for (const d of r.L) { const M = d.mats; for (let j = 3; j < M.length; j += 12) { M[j] += x; M[j + 4] += y; M[j + 8] += z; } this.fila.push(d); } r.x = e.x; r.y = e.y; r.z = e.z; r.a = cam[0]; r.b = cam[1]; r.c = cam[2]; return; }
    const n0 = this.fila.length, b0 = this.nb; desenha(); e._rep = this.nb !== b0 || this.fila.length === n0 ? null : { L: this.fila.slice(n0), m: e.morto, x: e.x, y: e.y, z: e.z, a: cam[0], b: cam[1], c: cam[2] };
  },
});
