// Isekai Sandbox — opções gráficas: cada ajuste separado, ampliação com nitidez e quadros intermediários.
'use strict';
/* Graf.v(chave)        valor em uso: o que a pessoa escolheu ou, sem escolha, o do nível (G.opt.qual)
   Graf.poe(chave, v)   troca um ajuste e aplica · Graf.nivel(k) escolhe um nível e desfaz os ajustes de detalhe · Graf.mexido()
   Graf.OPC             o que aparece em Ajustes › Imagem, por grupo
   Os valores escolhidos ficam em G.opt como g_<chave>. Os programas de desenho daqui entram em RAROS: só são montados quando usados. */
const Graf = (() => {
  const ORD = ['batata', 'baixa', 'media', 'alta', 'ultra'], POR = (a, b, c, d, z = a) => ({ batata: z, baixa: a, media: b, alta: c, ultra: d }), IGUAL = POR('baixa', 'media', 'alta', 'ultra', 'nao'), SIM = POR(true, true, true, true, false), S = () => v('simples'), PORQUE = 'O desenho simples não tem isto';
  const N4 = [['baixa', 'Leve'], ['media', 'Média'], ['alta', 'Alta'], ['ultra', 'Ultra']], N3 = [['nao', 'Não'], ['media', 'Média'], ['alta', 'Alta'], ['ultra', 'Ultra']];
  const pct = v => Math.round(v * 100) + '%', FSR = { nao: 0, ultra: .77, qual: .67, equi: .59, vel: .5 };
  // de: valor em cada nível · geral: não depende do nível, e trocar de nível não mexe
  const OPC = [
    ['Resolução e fluidez', [
      { k: 'simples', n: 'Desenho simples', d: 'Sem sombras, reflexos nem brilho. É o que deixa o nível Batata tão leve', de: POR(false, false, false, false, true) },
      { k: 'res', n: 'Resolução do desenho', d: () => tamanho(), min: .5, max: 1.5, passo: .05, fmt: pct, de: POR(.75, 1, 1, 1.25, .6), some: () => v('fsr') !== 'nao' && !S(), porque: 'Quem decide agora é a ampliação com nitidez, logo abaixo' },
      { k: 'fsr', n: 'Ampliação com nitidez', d: 'Desenha menor e reconstrói a imagem no tamanho da tela. É a mesma ideia do DLSS e do FSR', de: 'nao', geral: 1, some: S, porque: PORQUE, L: [['nao', 'Não'], ['ultra', 'Máxima 77%'], ['qual', 'Qualidade 67%'], ['equi', 'Equilíbrio 59%'], ['vel', 'Rapidez 50%']] },
      { k: 'nit', n: 'Nitidez', d: 'Realça o contorno das coisas depois do desenho', min: 0, max: 1, passo: .05, fmt: v => v ? pct(v) : 'Não', de: 0, geral: 1, some: S, porque: PORQUE },
      { k: 'fg', n: 'Criar quadros intermediários', d: 'Em teste. Mostra um quadro calculado entre dois desenhados. Os comandos respondem um pouco mais tarde e pode borrar em volta de quem se mexe', de: false, geral: 1, some: S, porque: PORQUE },
      { k: 'auto', n: 'Baixar a resolução sozinho', d: 'Quando o jogo fica abaixo de 38 quadros por segundo', de: true, geral: 1 }, { k: 'aa', n: 'Suavizar serrilhado', d: '', de: SIM, some: S, porque: PORQUE }]],
    ['Mundo', [
      { k: 'vista', n: 'Distância do mundo detalhado', d: 'O que mais pesa junto com a resolução', min: 3, max: 16, passo: 1, fmt: v => v * 16 + ' blocos', de: POR(5, 7, 10, 14, 4) },
      { k: 'horiz', n: 'Horizonte', d: 'Até onde montanhas e cidades aparecem ao longe', de: IGUAL, L: [['nao', 'Não'], ...N4] }, { k: 'relva', n: 'Relva', d: 'Capim que balança e se dobra quando alguém passa', de: POR('nao', 'media', 'alta', 'ultra'), L: N3 },
      { k: 'tufo', n: 'Folhagem', d: 'Distância em que as copas mostram folhas soltas', de: IGUAL, L: [['nao', 'Não'], ...N4] }, { k: 'vida', n: 'Animais e monstros', d: 'Quantos podem estar por perto', de: POR('baixa', 'media', 'alta', 'alta', 'min'), L: [['min', 'Poucos'], ...N4.slice(0, 3)] }]],
    ['Luz e água', [
      { k: 'sombra', n: 'Sombras', d: 'Nitidez das sombras perto de você', de: IGUAL, L: [['nao', 'Não'], ...N4], some: S, porque: PORQUE }, { k: 'longe', n: 'Sombras ao longe', d: 'De montanhas, prédios e árvores distantes', de: POR('nao', 'media', 'alta', 'ultra'), L: N3, some: () => S() || v('sombra') === 'nao', porque: () => S() ? PORQUE : 'Ligue as sombras primeiro' },
      { k: 'raios', n: 'Raios de sol', d: 'Feixes de luz entre as folhas', de: POR(false, false, true, true), some: () => S() || v('sombra') === 'nao', porque: () => S() ? PORQUE : 'Ligue as sombras primeiro' }, { k: 'refl', n: 'Reflexos', d: 'O cenário na água e no chão molhado', de: POR(false, true, true, true), some: S, porque: PORQUE },
      { k: 'nuv', n: 'Nuvens', d: '', de: IGUAL, L: [['nao', 'Simples'], ...N4], some: S, porque: PORQUE }, { k: 'brilho', n: 'Brilho em volta das luzes', d: '', de: SIM, some: S, porque: PORQUE }]],
    ['Efeitos', [
      { k: 'part', n: 'Partículas', d: 'Faíscas, magias, chuva, neve e folhas no ar', de: IGUAL, L: [['nao', 'Poucas'], ...N4] }, { k: 'traco', n: 'Contorno dos blocos', d: '', de: POR(false, false, true, true), some: S, porque: PORQUE }, { k: 'foco', n: 'Fundo desfocado', d: 'Nas conversas e cenas', de: SIM, some: S, porque: PORQUE }]]];
  const MAPA = {}; for (const [, L] of OPC) for (const o of L) MAPA[o.k] = o;
  let o_ = null; const opt = () => o_ || {}, base = (k, q) => { const d = MAPA[k].de; return MAPA[k].geral ? d : d[ORD.includes(q ?? opt().qual) ? q ?? opt().qual : 'alta']; };
  const vale = (k, x) => { const m = MAPA[k]; return x !== undefined && x !== null && (m.L ? m.L.some(l => l[0] === x) : m.min !== undefined ? Number.isFinite(x) && x >= m.min && x <= m.max : typeof x === 'boolean'); };
  const v = k => { const x = opt()['g_' + k]; return vale(k, x) ? x : base(k); };
  function poe(k, x) { const O = opt(); if (x === base(k)) delete O['g_' + k]; else O['g_' + k] = x; VEU.aplica(k === 'relva' ? 'qual' : /^(auto|vida|part|horiz)$/.test(k) ? 'g_' : 'g_r'); }
  function nivel(q) { const O = opt(); O.qual = q; for (const k in MAPA) if (!MAPA[k].geral) delete O['g_' + k]; VEU.aplica('qual'); }
  const mexido = () => Object.keys(MAPA).some(k => !MAPA[k].geral && v(k) !== base(k)), padrao = () => { const O = opt(); for (const k in MAPA) delete O['g_' + k]; };
  // O que o renderizador lê em cada quadro
  function monta(q) {
    if (q && o_ && q !== o_.qual) o_.qual = q; const S = v('sombra'), s = QUAL[S === 'nao' ? 'baixa' : S], L = v('longe'), l = L === 'nao' || S === 'nao' ? null : QUAL[L], f = FSR[v('fsr')];
    return { tufo: QUAL[v('tufo')].tufo, r: v('vista'), sh: s.sh, half: s.half, sh2: l ? l.sh2 : 0, half2: l ? l.half2 : 0, semSombra: S === 'nao', vol: v('raios') && S !== 'nao' ? 1 : 0, ssr: v('refl') ? 1 : 0, scale: v('simples') ? v('res') : f || v('res'), simples: v('simples'), ceu: QUAL[v('nuv')].ceu,
      traco: v('traco') ? .8 : 0, aa: v('aa'), brilho: v('brilho'), foco: v('foco'), fsr: !!f, nit: v('nit'), fg: v('fg') };
  }
  const tamanho = () => { const R = VEU.R, d = Math.min(window.devicePixelRatio || 1, 1.5), k = (R.q.scale || 1) * R.dyn, W = R.cv.clientWidth * d, H = R.cv.clientHeight * d; return `${Math.round(W * k)} × ${Math.round(H * k)} agora, para uma tela de ${Math.round(W)} × ${Math.round(H)}`; };
  return { OPC, MAPA, v, poe, nivel, mexido, padrao, monta, tamanho, liga(o) { o_ = o; } };
})();

// ================= programas =================
SH.copiaF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; void main(){ o = vec4(textureLod(uSrc, vUV, 0.).rgb, 1.); }`;
/* Ampliação e nitidez seguem o AMD FidelityFX Super Resolution 1.0 (EASU e RCAS), reescrito para WebGL2.
   Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the
   Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the
   Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission
   notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
   INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
   HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
   SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
SH.amplF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; uniform vec2 uTam;
ivec2 lim; vec3 T(ivec2 p){ return texelFetch(uSrc, clamp(p, ivec2(0), lim), 0).rgb; }
float Y(vec3 c){ return c.r * .5 + c.g + c.b * .5; }
void borda(inout vec2 dir, inout float len, float w, float c, float e, float m, float d, float b){   // c acima, e esquerda, m meio, d direita, b abaixo
  float x = d - e, k = max(abs(d - m), abs(m - e)); k = k > 0. ? clamp(abs(x) / k, 0., 1.) : 0.; dir.x += x * w; len += k * k * w;
  float y = b - c, j = max(abs(b - m), abs(m - c)); j = j > 0. ? clamp(abs(y) / j, 0., 1.) : 0.; dir.y += y * w; len += j * j * w; }
vec3 soma; float peso;
void toma(vec2 of, vec2 dir, vec2 esc, float lob, float corta, vec3 c){
  vec2 q = vec2(of.x * dir.x + of.y * dir.y, of.y * dir.x - of.x * dir.y) * esc; float d = min(dot(q, q), corta), b = .4 * d - 1., a = lob * d - 1.; b *= b; a *= a;
  b = 1.5625 * b - .5625; float w = b * a; soma += c * w; peso += w; }
void main(){
  lim = ivec2(uTam) - 1; vec2 p = vUV * uTam - .5, f0 = floor(p); p -= f0; ivec2 i = ivec2(f0);
  vec3 b = T(i + ivec2(0, -1)), c = T(i + ivec2(1, -1)), e = T(i + ivec2(-1, 0)), f = T(i), g = T(i + ivec2(1, 0)), h = T(i + ivec2(2, 0)), l1 = T(i + ivec2(-1, 1)), j = T(i + ivec2(0, 1)),
    k = T(i + ivec2(1, 1)), l = T(i + ivec2(2, 1)), n = T(i + ivec2(0, 2)), r = T(i + ivec2(1, 2));
  float bL = Y(b), cL = Y(c), eL = Y(e), fL = Y(f), gL = Y(g), hL = Y(h), iL = Y(l1), jL = Y(j), kL = Y(k), lL = Y(l), nL = Y(n), rL = Y(r); vec2 dir = vec2(0.); float len = 0.;
  borda(dir, len, (1. - p.x) * (1. - p.y), bL, eL, fL, gL, jL); borda(dir, len, p.x * (1. - p.y), cL, fL, gL, hL, kL);
  borda(dir, len, (1. - p.x) * p.y, fL, iL, jL, kL, nL); borda(dir, len, p.x * p.y, gL, jL, kL, lL, rL);
  float q = dot(dir, dir); if(q < 1. / 32768.) dir = vec2(1., 0.); else dir *= inversesqrt(q); len *= .5; len *= len;
  float es = 1. / max(abs(dir.x), abs(dir.y)); vec2 esc = vec2(1. + (es - 1.) * len, 1. - .5 * len); float lob = .5 - .29 * len, corta = 1. / lob; soma = vec3(0.); peso = 0.;
  toma(vec2(0., -1.) - p, dir, esc, lob, corta, b); toma(vec2(1., -1.) - p, dir, esc, lob, corta, c); toma(vec2(-1., 1.) - p, dir, esc, lob, corta, l1); toma(vec2(0., 1.) - p, dir, esc, lob, corta, j);
  toma(-p, dir, esc, lob, corta, f); toma(vec2(-1., 0.) - p, dir, esc, lob, corta, e); toma(vec2(1., 1.) - p, dir, esc, lob, corta, k); toma(vec2(2., 1.) - p, dir, esc, lob, corta, l);
  toma(vec2(2., 0.) - p, dir, esc, lob, corta, h); toma(vec2(1., 0.) - p, dir, esc, lob, corta, g); toma(vec2(1., 2.) - p, dir, esc, lob, corta, r); toma(vec2(0., 2.) - p, dir, esc, lob, corta, n);
  o = vec4(clamp(soma / peso, min(min(f, g), min(j, k)), max(max(f, g), max(j, k))), 1.);
}`;
SH.nitF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; uniform float uNit;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), m = textureSize(uSrc, 0) - 1; vec3 e = texelFetch(uSrc, min(p, m), 0).rgb, b = texelFetch(uSrc, clamp(p + ivec2(0, 1), ivec2(0), m), 0).rgb,
    d = texelFetch(uSrc, clamp(p - ivec2(1, 0), ivec2(0), m), 0).rgb, f = texelFetch(uSrc, clamp(p + ivec2(1, 0), ivec2(0), m), 0).rgb, h = texelFetch(uSrc, clamp(p - ivec2(0, 1), ivec2(0), m), 0).rgb;
  vec3 mn = min(min(b, d), min(f, h)), mx = max(max(b, d), max(f, h)), a = min(mn, e) / max(4. * mx, vec3(1e-4)), c = (1. - max(mx, e)) / min(4. * mn - 4., vec3(-1e-4)), l = max(-a, c);
  float k = max(-.1875, min(max(l.r, max(l.g, l.b)), 0.)) * uNit; o = vec4(clamp((k * (b + d + f + h) + e) / (4. * k + 1.), 0., 1.), 1.);
}`;
/* Quadro do meio: para cada ponto da tela, procura de onde ele veio no último quadro desenhado, usando a profundidade e a câmera a meio caminho entre os dois.
   Quem se mexe (jogador e criaturas) é tratado como um cilindro que andou metade do que andou de verdade. */
SH.meioF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc, uDepth, uBorra; uniform mat4 uIVP, uVPm, uIVm, uVPa; uniform vec3 uDC, uDA; uniform vec4 uMovA[16], uMovB[16]; uniform float uNMov;
vec2 vai(vec2 u, float d){
  vec4 a = uIVP * vec4(vec3(u, d) * 2. - 1., 1.); vec3 p = a.xyz / a.w, q = p + uDC;
  if(d < .99999) for(int i = 0; i < int(uNMov); i++){ vec3 r = p - uMovA[i].xyz; if(dot(r.xz, r.xz) < uMovA[i].w * uMovA[i].w && r.y > .04 && r.y < uMovB[i].w){ q -= uMovB[i].xyz; break; } }
  vec4 c = uVPm * vec4(q, 1.); return c.w > .01 ? c.xy / c.w * .5 + .5 : u; }
void main(){
  vec2 u = vUV, m = vUV; float e = 9.;
  for(int i = 0; i < 5; i++){ float d = textureLod(uDepth, clamp(u, 0., 1.), 0.).r; if(d < .0085){ if(i == 0) m = vUV; break; } vec2 s = vUV - vai(u, d); float k = dot(s, s); if(k < e){ e = k; m = u; } if(k < 1e-8) break; u += s * (i < 3 ? 1. : .6); }
  vec2 c = clamp(m, 0., 1.); o = vec4(textureLod(uSrc, c, 0.).rgb, 1.);
  if(m != c){                                                    // a beirada que o último quadro não vê: o anterior viu
    vec4 a = uIVP * vec4(vec3(c, textureLod(uDepth, c, 0.).r) * 2. - 1., 1.), r = uIVm * vec4(vUV * 2. - 1., .5, 1.);
    vec4 q = uVPa * vec4(normalize(r.xyz / r.w) * length(a.xyz / a.w + uDC) + uDA, 1.); vec2 w = q.xy / q.w * .5 + .5; if(q.w > 0. && w == clamp(w, 0., 1.)) o.rgb = textureLod(uBorra, w, 0.).rgb; }
}`;
Object.assign(RAROS, { copia: ['quadV', 'copiaF'], ampl: ['quadV', 'amplF'], nit: ['quadV', 'nitF'], meio: ['quadV', 'meioF'] });

// ================= do desenho à tela =================
Object.assign(Renderer.prototype, {
  // alvos que só existem com a opção ligada
  extra(k, w, h) { const E = this.ext || (this.ext = {}); let a = E[k]; if (!a || a.w !== w || a.h !== h) { this.soltaAlvo(a); a = E[k] = this.alvo(w, h, false, true); } a.uso = this.quadros; return a; },
  // Do quadro pronto (this.ldr) até a tela: serrilhado, ampliação, nitidez
  saida() {
    const Q = this.q, W = this.cv.width, H = this.cv.height, menor = Q.fsr && (this.w < W || this.h < H), nit = Q.nit > 0, fim = this.fgOn ? this.fim = this.extra('fim' + (this.par = 1 - (this.par || 0)), W, H) : { f: null, w: W, h: H }; let src = this.ldr; const px = [1 / this.w, 1 / this.h];
    if (menor) { if (Q.aa !== false) { const a = this.extra('liso', this.w, this.h); this.pass(a, 'fxaa', { uPx: px }, [[6, src.t]]); src = a; } const b = nit ? this.extra('maior', W, H) : fim; this.pass(b, 'ampl', { uTam: [this.w, this.h] }, [[6, src.t]]); src = b; }
    else { const b = nit ? this.extra('maior', W, H) : fim; this.pass(b, Q.aa === false ? 'copia' : 'fxaa', { uPx: px }, [[6, src.t]]); src = b; }
    if (nit) this.pass(fim, 'nit', { uNit: Q.nit }, [[6, src.t]]);
    if (this.ext && this.quadros % 240 === 0) for (const k in this.ext) if (this.quadros - this.ext[k].uso > 200) { this.soltaAlvo(this.ext[k]); delete this.ext[k]; }
  },
  // Com quadros intermediários: mostra agora o meio do caminho entre o anterior e este; este aparece na próxima vez
  meio(s, IVP) {
    const B = { cam: s.cam.slice(), yaw: s.yaw, pitch: s.pitch, roll: s.roll || 0, fov: s.fov }, A = this.ant, F = this.fim, velho = this.ext['fim' + (1 - this.par)], tela = { f: null, w: this.cv.width, h: this.cv.height }; this.ant = B; const volta = a => Math.atan2(Math.sin(a), Math.cos(a));
    const dy = A ? volta(B.yaw - A.yaw) : 0, salto = !A || Math.hypot(B.cam[0] - A.cam[0], B.cam[1] - A.cam[1], B.cam[2] - A.cam[2]) > 5 || Math.abs(dy) > .7 || Math.abs(B.pitch - A.pitch) > .5 || Math.abs(B.fov - A.fov) > .2;
    if (salto) { this.pass(tela, 'copia', null, [[6, F.t]]); return; } if (velho) velho.uso = this.quadros;
    const asp = this.w / this.h, VPa = M4.mul(M4.persp(A.fov, asp, PERTO, LONGE), M4.view(A.yaw, A.pitch, A.roll)), c = [0, 1, 2].map(i => (A.cam[i] + B.cam[i]) / 2), VPm = M4.mul(M4.persp((A.fov + B.fov) / 2, this.w / this.h, PERTO, LONGE), M4.view(B.yaw - dy / 2, (A.pitch + B.pitch) / 2, (A.roll + B.roll) / 2)), a = this.movA || (this.movA = new Float32Array(64)), b = this.movB || (this.movB = new Float32Array(64)); let n = 0;
    for (const m of s.movs || []) { if (n > 15) break; const d = Math.hypot(m[5], m[6], m[7]); if (d > 3) continue; a.set([m[0] - B.cam[0], m[1] - B.cam[1], m[2] - B.cam[2], m[3]], n * 4); b.set([m[5] / 2, m[6] / 2, m[7] / 2, m[4]], n * 4); n++; }
    this.pass(tela, 'meio', { uIVP: IVP, uVPm: VPm, uIVm: M4.inv(VPm), uVPa: VPa, uDC: [B.cam[0] - c[0], B.cam[1] - c[1], B.cam[2] - c[2]], uDA: [c[0] - A.cam[0], c[1] - A.cam[1], c[2] - A.cam[2]], uMovA: a, uMovB: b, uNMov: n }, [[6, F.t], [5, this.main.d], [24, (velho && velho.w === F.w && velho.h === F.h ? velho : F).t]]);
  },
  // O quadro desenhado que ficou guardado. false = não há; desenhe um novo
  guardado() { const F = this.fim, c = this.cv; if (!this.fgOn || this.lost || !F || F.w !== c.width || F.h !== c.height || !this.ant) return false; this.gl.disable(this.gl.DEPTH_TEST); this.gl.disable(this.gl.BLEND); this.gl.disable(this.gl.CULL_FACE); this.pass({ f: null, w: c.width, h: c.height }, 'copia', null, [[6, F.t]]); this.bind(6, this.gl.TEXTURE_2D, null); return true; },
});
