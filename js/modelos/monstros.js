// Isekai Sandbox — monstros: formas orgânicas, efeitos translúcidos e os hostis comuns. js/modelos/chefes.js usa o mesmo kit (Reg.kitMonstro).
// A animação lê só o que a IA escreve: e.est, e.gn, e.gk, e.andou, e.flash, e.morto. Golpe: antecipação (A) → impacto em prep/(prep+dur+rec) → recuperação.
'use strict';
/* Campos extras dos golpes, para a IA (todos opcionais):
   min alcance mínimo · raio área ou espessura · arco abertura em graus do golpe de corpo · avante distância do centro da área à frente do corpo · noalvo a área nasce no alvo
   n quantos projéteis ou quedas · leque abertura em rad entre projéteis · parabola projétil em arco · guia persegue · vezes quantos acertos dentro de dur · segue quedas miram o alvo
   linha o sopro é um corredor reto · varre o sopro varre esse ângulo · abre meia-abertura do cone · fase só a partir dessa fase · efeito congela|lento|veneno|empurra|puxa|furia
   treme tremor de câmera · voo feito no ar · teleporta some e surge · enterra some no chão até o impacto · invoca chama esse bicho · visual o próprio modelo desenha o feixe
   comp extras: bando, territorio, dist, altura, luzMax, divide, enterra, escala, alterna:'voo' (tempoVoo/tempoChao), fases:[frações de vida], bloqueia. e.fase (1, 2, 3) muda cor e postura. */
(() => {
const PI2 = Math.PI * 2, sen = Math.sin, cos = Math.cos, abs = Math.abs, rgb = c => Array.isArray(c) ? c : hexRgb(c);
const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); t = clamp(t, 0, 1);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const escuro = (c, k = .5) => { c = rgb(c); return mixc(c, [c[0] * .36, c[1] * .30, c[2] * .58], k); };             // sombra puxa para o índigo
const claro = (c, k = .3) => mixc(c, [1, .97, .86], k);                                                             // luz puxa para o creme
const rampa = (...L) => t => { const q = clamp(t, 0, .9999) * (L.length - 1), i = q | 0; return mixc(L[i], L[i + 1], q - i); };
const crm = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const v3 = { mais: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], menos: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]] };

// ================= formas =================
// Tubo liso e soldado por seções [x, y, z, largura, espessura]; passa uma curva pelas seções. o: n (passos por trecho), seg, bola:[ini, fim] (ponta redonda),
// cima (vetor da "espessura"), cor(t, s, p, c) → rgb, com s = seno do ângulo no sentido de cima, duro
function liso(m, S, o = {}) {
  const rm = Math.max(...S.map(s => Math.max(s[3], s[4] ?? s[3]))), fino = rm < .03 ? 2 : rm < .062 ? 1 : 0,
    n = Math.min(o.n || 3, fino === 2 ? 1 : fino ? 2 : 9), seg = Math.min(o.seg || 9, fino === 2 ? 5 : fino ? 7 : 99), L = [],
    q = i => S[clamp(i, 0, S.length - 1)], v = (s, k) => s[k] ?? s[3], bl = o.bola ?? [1, 1], P = [], U = [], CO = o.cor ? [] : null, I = [], T = [];
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) L.push([0, 1, 2, 3,
    4].map(k => { const x = crm(v(q(i - 1), k), v(q(i), k), v(q(i + 1), k), v(q(i + 2), k), j / n); return k > 2 ? Math.max(.002, x) : x; }));
  const u = S[S.length - 1]; L.push([0, 1, 2, 3, 4].map(k => v(u, k)));
  L.forEach((s, i) => { s.t = i / (L.length - 1); });
  const ponta = (s, viz, k) => { const d = X34.un(v3.menos(s, viz)), r = Math.min(s[3], s[4]) * k;
    return (seg >= 10 ? [.5, .86, 1] : fino === 2 ? [.6, 1] : [.72, 1]).map(t => { const w = t === 1 ? .001 : Math.sqrt(1 - t * t),
    e = [s[0] + d[0] * r * t, s[1] + d[1] * r * t, s[2] + d[2] * r * t, s[3] * w, s[4] * w]; e.t = s.t; return e; }); };
  const ini = bl[0] ? ponta(L[0], L[1], bl[0]).reverse() : [], fim = bl[1] ? ponta(L[L.length - 1], L[L.length - 2], bl[1]) : [],
    A = [...ini, ...L, ...fim], N = A.length;
  let up = o.cima || [0, 0, 1];
  for (let i = 0; i < N; i++) {
    const a = A[Math.max(0, i - 1)], b = A[Math.min(N - 1, i + 1)], d = X34.un(v3.menos(b, a));
      if (abs(X34.dot(d, up)) > .985) up = abs(d[1]) < .8 ? [0, 1, 0] : [0, 0, 1];
    const s = X34.un(X34.crz(d, up)), e = X34.crz(s, d); up = e; for (let k = 0; k < seg;
      k++) { const g = k / seg * PI2 + (o.giro || 0), c = cos(g), f = sen(g),
      p = [0, 1, 2].map(j => A[i][j] + s[j] * c * A[i][3] + e[j] * f * A[i][4]); P.push(p); U.push([k / seg, A[i].t]);
      if (CO) CO.push(rgb(o.cor(A[i].t, f, p, c))); }
  }
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg;
    I.push(a, b + seg, b, a, a + seg, b + seg); }
  if (!bl[0] && !(o.abre && o.abre[0])) tampa(0, 1); if (!bl[1] && !(o.abre && o.abre[1])) tampa(N - 1, -1);
  function tampa(i, s) { const c = P.length; P.push(A[i].slice(0, 3)); U.push([.5, A[i].t]); if (CO) CO.push(rgb(o.cor(A[i].t, 0, A[i], 0)));
    for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; s > 0 ? I.push(c, a, b) : I.push(c, b, a); } }
  return m.remendo(P, I, { uv: U, cores: CO, duro: o.duro });
}
// Superfície fechada em volta de y: f(u 0..1 volta, v 0..1 de baixo para cima) → ponto. Soldada (sem emenda). o.cor(u, v, p)
function volta(m, nu, nv, f, o = {}) {
  const P = [], U = [], I = [], CO = o.cor ? [] : null, w = nu,
    poe = (u, v) => { const p = f(u, v); P.push(p); U.push([u, v]); if (CO) CO.push(rgb(o.cor(u, v, p))); };
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) poe(i / nu, j / nv);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = j * w + (i + 1) % nu; I.push(a, b, b + w, a, b + w, a + w); }
  return m.remendo(P, I, { uv: U, cores: CO, duro: o.duro });
}
// Elipsoide soldado; o.def(n) recebe o ponto da esfera unitária e pode deformá-lo; o.cor(n, p)
function ovo(m, x, y, z, rx, ry = rx, rz = rx, o = {}) {
  const rm = Math.max(rx, ry, rz), seg = Math.min(o.seg || 12, rm < .03 ? 6 : rm < .06 ? 8 : rm < .1 ? 10 : 99),
    nv = Math.min(o.nv || Math.max(5, Math.round(seg * .65)), rm < .03 ? 4 : rm < .06 ? 5 : 99), P = [], I = [], CO = o.cor ? [] : null, U = [];
  const poe = (n, u, v) => { const n0 = n; if (o.def) n = o.def(n.slice()) || n; const p = [x + n[0] * rx, y + n[1] * ry, z + n[2] * rz]; P.push(p);
    U.push([u, v]); if (CO) CO.push(rgb(o.cor(n0, p))); };
  poe([0, -1, 0], 0, 0); for (let j = 1; j < nv; j++) { const b = j / nv * Math.PI;
    for (let i = 0; i < seg; i++) { const a = -i / seg * PI2; poe([sen(b) * cos(a), -cos(b), sen(b) * sen(a)], i / seg, j / nv); } } poe([0, 1, 0], 0,
    1);
  const T = P.length - 1, q = (j, i) => 1 + (j - 1) * seg + i % seg;
    for (let i = 0; i < seg; i++) { I.push(0, q(1, i + 1), q(1, i)); I.push(q(nv - 1, i), q(nv - 1, i + 1), T);
    for (let j = 1; j < nv - 1; j++) I.push(q(j, i), q(j, i + 1), q(j + 1, i + 1), q(j, i), q(j + 1, i + 1), q(j + 1, i)); }
  return m.remendo(P, I, { uv: U, cores: CO, duro: o.duro });
}
// Pedra lapidada: superelipsoide com ruído e facetas. o: q (0 cubo..1 esfera), seg, rug (rugosidade), cor(n, p) → rgb por face
function rocha(m, x, y, z, rx, ry, rz, sem = 1, o = {}) {
  const q = o.q ?? .55, rug = o.rug ?? .1, i0 = m.P.length / 3, e = t => Math.sign(t) * Math.pow(abs(t), q), cor = m.c;
  ovo(m, x, y, z, rx, ry, rz, { seg: o.seg || 8, nv: o.nv || 6, duro: 1,
    def: n => { const k = 1 + (h01(Math.round(n[0] * 40), Math.round(n[1] * 40), Math.round(n[2] * 40), sem) - .5) * 2 * rug;
    return [e(n[0]) * k, e(n[1]) * k, e(n[2]) * k]; } });
  return pinta(m, i0, (p, n) => o.cor ? o.cor(n, p) : mixc(escuro(cor, .55), claro(cor, .12), .5 + n[1] * .5), 1);
}
// Repinta os vértices a partir de i0. fn(p, n, c) → rgb. face: usa o centro do triângulo (cor chapada por faceta)
function pinta(m, i0, fn, face) {
  const N = m.P.length / 3, P = m.P, Q = m.N, C = m.CO; for (let i = i0; i < N; i += face ? 3 : 1) {
    const p = face ? [0, 1, 2].map(k => (P[i * 3 + k] + P[i * 3 + 3 + k] + P[i * 3 + 6 + k]) / 3) : [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
      c = fn(p, [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]]); if (!c) continue; const r = rgb(c);
    for (let j = 0; j < (face ? 3 : 1); j++) for (let k = 0; k < 3; k++) C[(i + j) * 4 + k] = r[k];
  } return m;
}
const TOM = 1.03;                                                                                                   // ajuste geral de claridade da tinta dos monstros
// Acabamento pintado: base mais escura e azulada, topo quente, sombra sob o que olha para baixo. Não mexe em energia, chapado nem olhos.
function acaba(m, i0 = 0, k = .42, y0, y1) {
  const N = m.P.length / 3; if (y0 === undefined) { y0 = 9e9; y1 = -9e9;
    for (let i = i0; i < N; i++) { const y = m.P[i * 3 + 1]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  for (let i = i0; i < N; i++) { const mt = m.EX[i * 4 + 2]; if (mt > 3 || m.CO[i * 4 + 3] > .3) continue;
    const h = smooth(y0, y0 + (y1 - y0) * .75, m.P[i * 3 + 1]), b = Math.max(0, -m.N[i * 3 + 1]) * .5, s = k * (1 - h) + b * k, l = h * k * .16,
    R = m.CO[i * 4], G = m.CO[i * 4 + 1], B = m.CO[i * 4 + 2], cz = R * .3 + G * .59 + B * .11, sat = m.EX[i * 4 + 1] ? 1 : 1.06;
    for (const [j, a, q, c0] of [[0, .42, 1, R], [1, .36, .95, G], [2, .66, .8, B]]) { const c = clamp((cz + (c0 - cz) * sat) * TOM, 0,
    1) * (1 - s * (1 - a)); m.CO[i * 4 + j] = c + (q - c) * l * c; } } return m;
}
// Disco abaulado colado numa superfície: c centro, n normal, up. o: R raio de curvatura, f(ang) → [x, y] em -1..1, cor(x, y)
function disco(m, c, n, up, rx, ry = rx, o = {}) {
  n = X34.un(n); const d = X34.un(X34.crz(up, n)), u = X34.crz(n, d), seg = o.seg || 14, an = o.aneis || 2, R = o.R || 0, P = [], I = [],
    CO = o.cor ? [] : null;
  const poe = (X, Y) => { const a = X * rx, b = Y * ry, z = R ? -(a * a + b * b) / (2 * R) : 0;
    P.push([0, 1, 2].map(k => c[k] + d[k] * a + u[k] * b + n[k] * z)); if (CO) CO.push(rgb(o.cor(X, Y))); };
  poe(...(o.f ? [0, o.f(0)[2] || 0] : [0, 0])); for (let j = 1; j <= an; j++) for (let i = 0; i < seg;
    i++) { const a = i / seg * PI2, q = o.f ? o.f(a) : [cos(a), sen(a)]; poe(q[0] * j / an, q[1] * j / an + (o.f ? (q[2] || 0) * (1 - j / an) : 0)); }
  const q = (j, i) => 1 + (j - 1) * seg + i % seg; for (let i = 0; i < seg; i++) { I.push(0, q(1, i), q(1, i + 1));
    for (let j = 1; j < an; j++) I.push(q(j, i), q(j + 1, i), q(j + 1, i + 1), q(j, i), q(j + 1, i + 1), q(j, i + 1)); }
  return m.remendo(P, I, { cores: CO, nor: P.map(() => n) });
}
// Olho de anime em camadas. o: lado, borda, branco (null = sem), iris:[cima, baixo], ri (tamanho), px/py (para onde olha), pup:'redonda'|'fenda'|null, palp:[altura, inclinação] da pálpebra, R, brilho, luz (acende)
function olho(m, c, n, up, w, h, o = {}) {
  const L = o.lado || 1, [pa, pb] = o.palp || [9, 0], R = o.R || w * 2.4, e = o.esp || Math.min(w, h) * .05; n = X34.un(n); let k = 0;
    const cam = d => v3.mais(c, n, e * (d ?? ++k)), desl = (x, y) => { const d = X34.un(X34.crz(up, n)), u = X34.crz(n, d);
    return [d[0] * x + u[0] * y, d[1] * x + u[1] * y, d[2] * x + u[2] * y]; };
  const corta = (cx, cy, rx, ry, f = 0) => a => { const X = cos(a), Y = sen(a), lim = pa + pb * L * (cx + X * rx) * -1;
    return [X, (Math.min(cy + Y * ry, lim + f) - cy) / ry]; }, D = (cx, cy, rx, ry, cor, mat, em,
    f) => { m.cor([1, 1, 1], { mat, emis: em || 0, contorno: 0 }); const pq = rx < .5 ? 1 : 0;
    disco(m, v3.mais(cam(), desl(cx * w, cy * h)), n, up, rx * w, ry * h,
    { R, seg: pq ? 9 : 16, aneis: pq ? 1 : typeof cor === 'function' ? 3 : 2, f: corta(cx, cy, rx, ry, f),
    cor: typeof cor === 'function' ? cor : () => rgb(cor) }); };
  D(0, 0, 1.13, 1.1, o.borda ?? 0x1c1430, 'pano', 0, .13); if (o.branco !== null) D(0, -.02, 1, .98, o.branco ?? 0xffffff, o.luz ? 'chapado' : 'olho',
    o.luz ? .2 : .12);
  const r = o.ri ?? .72, X = (o.px || 0) * L, Y = o.py || 0, I = o.iris || [0x2a2a6a, 0x66b8ff];
    D(X, Y, r * 1.0, r * 1.02, escuro(I[0], .75), 'chapado', 0);
    D(X, Y, r * .9, r * .94, (x, y) => mixc(I[1], I[0], .5 + y * .8), 'chapado', o.luz ? .5 : 0);
  if (o.pup !== null) D(X, Y, o.pup === 'fenda' ? r * .2 : r * .42, o.pup === 'fenda' ? r * .8 : r * .5, 0x120a20, 'chapado');
    if (o.brilho !== 0) { k += 1; D(X - .3 * r * L, Y + .42 * r, r * .3, r * .28, 0xffffff, 'chapado', .3);
    D(X + .32 * r * L, Y - .42 * r, r * .14, r * .13, 0xffffff, 'chapado', .2); } return m;
}
// Folha simples de tecido, asa ou placa (uma face só: o desenho mostra os dois lados sem brigar na profundidade). o.cor(u, v, p)
const folha = (m, nu, nv, f, o = {}) => { let cores = null; if (o.cor) { cores = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) cores.push(rgb(o.cor(i / nu, j / nv, f(i / nu, j / nv))));
  } return m.grade(nu, nv, f, { duro: o.duro, cores }); };
// Língua de fogo ou fumaça para o passe translúcido: uv.y = altura (0 raiz, 1 ponta), usada na ondulação
function lingua(m, p0, p1, p2, r, o = {}) { const N = o.n || 7, S = [];
  for (let i = 0; i <= N; i++) { const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t,
  w = r * (o.perfil ? o.perfil(t) : (.55 + 1.5 * t * (1 - t) * (1 - t) * 1.9) * Math.pow(1 - t, .55));
  S.push([0, 1, 2].map(k => p0[k] * a + p1[k] * b + p2[k] * c).concat([Math.max(.003, w), Math.max(.003, w * (o.chato || 1))]));
  } return liso(m, S, { n: 1, seg: o.seg || 8, bola: [.8, 0], cor: o.cor, cima: o.cima }); }

// ================= passe translúcido: gelatina, cristal, chama, fumaça, estática e brilho =================
const MODO = { gel: 0, cristal: 1, chama: 2, fumaca: 3, estatica: 4, brilho: 5 };
const GV = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=3) in vec4 aC; layout(location=4) in uvec4 aX; layout(location=5) in vec2 aT;
uniform mat4 uVP; uniform vec4 uOss[144]; uniform vec3 uPal[8]; uniform float uT, uSem, uAmp, uEsc; uniform int uModo; out vec3 vP, vN, vL; out vec4 vC; out vec2 vT;
vec3 osso(vec3 p,float w){ int i=int(aX.x)*3; vec4 q=vec4(p,w); return vec3(dot(uOss[i],q),dot(uOss[i+1],q),dot(uOss[i+2],q)); }
void main(){ vec3 p=aP; float s=uSem*7.3, h=aT.y;
  if(uModo==0) p+=aN*uAmp*(sin(p.y*7./uEsc+uT*4.2+s)*.6+sin(p.x*6./uEsc-uT*3.1+s)*.4);
  if(uModo==2||uModo==3){ float w=h*h*uAmp; p.x+=w*(sin(p.y*3.2/uEsc-uT*5.5+s+p.z*2.)+.5*sin(p.y*7./uEsc-uT*9.+s)); p.z+=w*cos(p.y*2.7/uEsc-uT*4.7+s*1.7+p.x*2.); }
  vL=p; vP=osso(p,1.); vN=normalize(osso(aN,0.)); vC=aC; vC.rgb*=vC.rgb; if(aX.y>0u) vC.rgb*=uPal[min(int(aX.y),7)]; vT=aT; gl_Position=uVP*vec4(vP,1.); }`;
    
const GF = `in vec3 vP, vN, vL; in vec4 vC; in vec2 vT; out vec4 o; uniform vec4 uLz, uCor, uFl; uniform float uT, uSem, uAlfa, uEsc; uniform int uModo;
float hh(vec3 p){ p=fract(p*.3183099+vec3(.11,.17,.13)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rr(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 N=normalize(vN), V=normalize(-vP); if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.), sk=uLz.a*uLz.a, L=length(vP); vec3 a=vC.rgb;
  vec3 lz=(uAmb*(.62+.38*N.y)*1.15+uSunCol*.40*smoothstep(-.35,.75,dot(N,uSun)))*sk+uLz.rgb*uLz.rgb*1.3+.03;
  if(uModo==0){ float t=pow(max(dot(-V,uSun),0.),2.), b=1.-nv, h=clamp(vL.y/uEsc*1.7,0.,1.); vec3 d=a*mix(a*.75+.05,vec3(1.),.35+.45*h); vec3 c=d*lz*1.02+d*uSunCol*sk*(.05+.3*t); c+=a*a*(uSunCol*.22+uAmb*.3)*sk*smoothstep(.15,.95,-dot(N,uSun)*.5+.5);
    c+=mix(a,vec3(1.),.4)*(uAmb*.5+uSunCol*.16)*sk*smoothstep(.45,.68,b)*(1.-smoothstep(.68,.80,b))*(.4+.6*h); c=mix(c,a*a*lz*.26,smoothstep(.76,.88,b)); vec3 H=normalize(V+uSun*1.1+vec3(0,.55,0)), H2=normalize(V*1.2+uSun-vec3(0,.1,0)+uSun.zxy*.35);
    float s=gl_FrontFacing?max(smoothstep(.978,.985,dot(N,H)),smoothstep(.9965,.998,dot(N,H2))):0.; c+=(uSunCol*.6+uAmb)*sk*s*.75; c+=a*vC.a*2.; float al=gl_FrontFacing?mix(.60,.84,smoothstep(.25,.8,b)):.55; al=mix(al,.98,smoothstep(.74,.88,b)); c=mix(c,uFl.rgb*2.,uFl.a); o=vec4(fogged(c,vP),max(al,s*.95)*uAlfa); }
  else if(uModo==1){ vec3 r=reflect(-V,N); vec3 e=skyBase(vec3(r.x,abs(r.y),r.z)); float f=pow(1.-nv,2.5); vec3 c=a*lz*.95+a*uSunCol*sk*.28*pow(max(dot(-V,uSun),0.),2.); c+=e*(.18+.6*f)*sk; float g=smoothstep(.93,.97,max(dot(r,uSun),0.)); c+=uSunCol*g*sk*.8; c+=a*vC.a*2.4; c+=uCor.rgb*uCor.a*(.35+f); c=mix(c,uFl.rgb*2.,uFl.a); o=vec4(fogged(c,vP),mix(.80,.98,f)*uAlfa); }
  else if(uModo==2){ float n=rr(vec3(vL.x,vL.y-uT*2.6,vL.z)*5./uEsc+uSem*9.)*.65+rr(vec3(vL.x,vL.y-uT*4.4,vL.z)*11./uEsc)*.35; float k=smoothstep(vT.y*1.05-.32,vT.y*1.05+.05,n)*smoothstep(.02,.55,nv); k=mix(k,step(.38,k),.55); float q=smoothstep(.30,.95,nv*(1.25-vT.y*.85)+n*.25-.12); vec3 c=mix(mix(a,uCor.rgb,uCor.a),a*1.5+a*a*.6,q); c=mix(c,uCor.rgb*1.1,uCor.a*smoothstep(.45,1.,vT.y)); float f=k*uAlfa*exp(-L*.004); o=vec4(c*f*(1.15+vC.a*1.3),clamp(f,0.,1.)*.72); }
  else if(uModo==3){ float n=rr(vec3(vL.x,vL.y-uT*.9,vL.z)*3.4/uEsc+uSem*9.)*.6+rr(vec3(vL.x,vL.y-uT*1.7,vL.z)*8./uEsc)*.4; float k=pow(nv,1.4)*smoothstep(vT.y*.8-.05,vT.y*.8+.42,n)*smoothstep(0.,.12,vT.y+.03); vec3 c=a*(lz*.8+vC.a*(.6+n))+uCor.rgb*uCor.a*.5*(1.-nv)*n; o=vec4(fogged(c,vP),k*.8*uAlfa); }
  else if(uModo==4){ float q=floor(uT*22.); vec2 g=floor(gl_FragCoord.xy/2.); if(uAlfa<.99&&hh(vec3(floor(gl_FragCoord.xy/3.),q*.71+5.))>uAlfa) discard; float n=hh(vec3(g,q*.37)), l=step(.5,fract(gl_FragCoord.y/7.-uT*3.)), b=step(.86,hh(vec3(floor(vL.y*9./uEsc),q,3.))); vec3 c=mix(vec3(.02,.02,.05),vec3(1.,1.05,1.2),n*n)*(.55+.45*l); c=mix(c,a*(1.+n),clamp(vC.a+b*.6,0.,1.)); c+=a*pow(1.-nv,2.)*1.6; c=mix(c,uFl.rgb*2.,uFl.a); o=vec4(fogged(c,vP),uAlfa); }
  else { o=vec4(a*(1.+vC.a*3.)*uAlfa*exp(-L*.003),0.); } }`;
const NADA4 = [0, 0, 0, 0], BR3 = [1, 1, 1]; let fila = [], pronto = 0;
function instala(R) {
  if (R.passeMonstro) return R.passeMonstro > 0; try { R.P.gelMonstro = R.prog(GL_HEAD + GV, GL_HEAD + GL_ENV + GF);
    R.P.gelSombra = R.prog(GL_HEAD + GV, GL_HEAD + 'void main(){}'); R.ganchos.fx.unshift(passe); R.ganchos.sombra.push(sombraVeu);
    R.passeMonstro = 1; } catch (e) { console.error('passe dos monstros', e); R.passeMonstro = -1; } return R.passeMonstro > 0;
}
// As cascas de gelatina e cristal também fazem sombra no chão
function sombraVeu(R, s, SM) { const L = fila.filter(d => (d.md < 2 || d.md === 4) && d.sombra !== false && d.alfa > .5 && d.d2 < 4900);
  if (!L.length) return; R.use('gelSombra', { uVP: SM, uModo: 0, uT: R.env.uTime || 0 });
  for (const d of L) { R.set({ uOss: d.mats, uAmp: d.md ? 0 : d.amp, uEsc: d.esc, uSem: d.sem }); R.gl.bindVertexArray(d.g.vao);
  R.gl.drawArrays(R.gl.TRIANGLES, 0, d.g.n); } }
// Enfileira uma casca translúcida. d: { malha:'chave', mats, modo:'gel', luz, pal, cor:[r,g,b,k], amp, esc, alfa, sem, flash }
function veu(R, d) { if (d.alfa <= .01 || !instala(R)) return; const M = d.mats;
  fila.push({ amp: .012, esc: 1, alfa: 1, sem: 0, ...d, g: R.malha(d.malha), mats: M.slice(), md: MODO[d.modo],
  d2: M[3] * M[3] + M[7] * M[7] + M[11] * M[11] }); }
const palF = new Float32Array(24);
function passe(R) {
  if (!fila.length) return; const gl = R.gl, L = fila; fila = []; L.sort((a, b) => (a.md === 4 ? 0 : 1) - (b.md === 4 ? 0 : 1) || b.d2 - a.d2);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); R.use('gelMonstro'); let md = -1;
  for (const d of L) {
    if (d.md !== md) { md = d.md; if (md === 4) { gl.disable(gl.BLEND); gl.depthMask(true); } else { gl.enable(gl.BLEND); gl.depthMask(md < 2);
      if (md === 2) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); else if (md === 5) gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); } }
    palF.fill(1); if (d.pal) for (let i = 1; i < 8; i++) if (d.pal[i]) { const c = rgb(d.pal[i]);
      for (let j = 0; j < 3; j++) palF[i * 3 + j] = c[j] * c[j]; }
    R.set({ uModo: md, uT: R.env.uTime || 0, uSem: d.sem, uAmp: d.amp, uEsc: d.esc, uAlfa: d.alfa, uLz: d.luz || [0, 0, 0, 1], uCor: d.cor || NADA4,
      uFl: d.flash || NADA4, uPal: palF, uOss: d.mats }); gl.bindVertexArray(d.g.vao);
    if (md < 2) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, d.g.n); gl.cullFace(gl.BACK);
      gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, d.g.n); gl.disable(gl.CULL_FACE); } else { gl.disable(gl.CULL_FACE);
      gl.drawArrays(gl.TRIANGLES, 0, d.g.n); }
  }
  gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
// Estrela de aviso: o clarão de anime que diz "vou bater agora". p já relativo à câmera
Reg.modelo.mz_estrela = () => { const m = new Malha(); m.cor(0xffffff, { mat: 'energia', contorno: 0 }); const c = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI2, r = i % 2 ? .09 : i % 4 ? .55 : 1; c.push([cos(a) * r, sen(a) * r]);
  } m.remendo([[0, 0, 0], ...c.map(p => [p[0], p[1], 0])], [0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => [0, i + 1, (i + 1) % 8 + 1]),
  { cores: [[1, 1, 1], ...c.map(() => [.05, .05, .05])], nor: Array(9).fill([0, 0, -1]) }); return m; };
Reg.modelo.mz_halo = () => { const m = new Malha(); m.cor(0xffffff, { mat: 'energia', contorno: 0 });
  disco(m, [0, 0, 0], [0, 0, -1], [0, 1, 0], 1, 1, { aneis: 5, seg: 20,
  cor: (x, y) => { const r = Math.max(0, 1 - Math.hypot(x, y)); const k = r * r; return [k, k, k]; } }); return m; };
function placaCam(R, p, s, giro) { const A = R.camR || [1, 0, 0], U = R.camU || [0, 1, 0], c = cos(giro) * s, d = sen(giro) * s, F = X34.crz(A, U);
  return new Float32Array([A[0] * c + U[0] * d, U[0] * c - A[0] * d, F[0] * s, p[0], A[1] * c + U[1] * d, U[1] * c - A[1] * d, F[1] * s, p[1],
  A[2] * c + U[2] * d, U[2] * c - A[2] * d, F[2] * s, p[2]]); }
const clarao = (R, p, s, cor, giro = 0, alfa = 1, malha = 'mz_estrela') => veu(R,
  { malha: malha === 'mz_estrela' ? 'mz_estrela_1' : 'mz_halo_1', mats: placaCam(R, p, s, giro), modo: 'brilho', pal: [0, cor], alfa });
for (const k of ['mz_estrela', 'mz_halo']) Reg.modelo[k + '_1'] = () => { const m = Reg.modelo[k]();
  for (let i = 1; i < m.EX.length; i += 4) m.EX[i] = 1; return m; };

// ================= animação =================
// Estado suave por entidade: a.w andar, a.c correr, a.v voar, a.giro virada, a.at atacando, a.dt
function vivo(e, t) {
  let a = e.az; if (!a || t < a.t) a = e.az = { t, w: 0, c: 0, v: 0, giro: 0, yaw: e.yaw, at: 0, ar: 0, m: {}, s: (e.id || 1) * 1.37 % 6.28, dt: 0,
    ac: e.est === 'dorme' ? 0 : 1, fx: 0 }; const dt = a.dt = clamp(t - a.t, 0, .1), k = 1 - Math.exp(-dt * 9), s = e.est; a.t = t;
  a.w += ((s === 'anda' || s === 'corre' || s === 'nada' ? 1 : 0) - a.w) * k; a.c += ((s === 'corre' ? 1 : 0) - a.c) * k;
    a.v += ((s === 'voa' ? 1 : 0) - a.v) * k; a.at += ((s === 'ataque' || s === 'conjura' ? 1 : 0) - a.at) * k;
    if (dt > 0) { a.giro += (clamp(angDif(e.yaw, a.yaw) / dt, -5, 5) - a.giro) * k * .6; a.yaw = e.yaw;
    } a.ar += ((abs(e.vy || 0) > 2 && !e.was ? 1 : 0) - a.ar) * k; a.dor = e.flash || 0;
    if (e.morto) { const q = morre01(e); e.alfa = (1 - smooth(.62, 1, q)) / Math.max(.02, 1 - q);
    } a.ac += clamp((s === 'dorme' ? 0 : 1) - a.ac, -dt * .8, dt * .55); return a;
}
// Mola amortecida guardada em a.m: dá atraso a cauda, orelha, asa
function mola(a, nome, alvo, k = 70, d = 9) { const q = a.m[nome] || (a.m[nome] = [alvo, 0]); let r = a.dt;
  while (r > 0) { const h = Math.min(r, 1 / 60); q[1] += ((alvo - q[0]) * k - q[1] * d) * h; q[0] += q[1] * h; r -= h; } return q[0]; }
const CALMO = { n: '', g: null, k: 0, a: 1, b: 1, A: 0, I: 0, D: 0, R: 0, av: 0, on: 0 };
// Leitura do golpe: A antecipação 0..1, I impacto 0..1, D progresso do contato, R recuperação, av força do aviso
function golpe(e) {
  if ((e.est !== 'ataque' && e.est !== 'conjura') || e.morto) return CALMO; const L = e.def.golpes || [], g = L.find(q => q.nome === e.gn) || L[0];
    if (!g) return CALMO; const T = g.prep + g.dur + g.rec || 1, a = g.prep / T, b = (g.prep + g.dur) / T, k = clamp(e.gk || 0, 0, 1),
    m = a + Math.max(.02, Math.min(.12 / T, (b - a) * .5));
  return { n: g.nome, g, k, a, b, on: 1, A: smooth(0, a * .62, k) * (1 - smooth(a * .93, m, k)), I: smooth(a * .93, m, k) * (1 - smooth(b, 1, k)),
    D: clamp((k - a) / Math.max(.01, b - a), 0, 1), R: smooth(b, 1, k), av: k < a ? smooth(a * .35, a * .95, k) : 0 };
}
// Tinge o corpo durante a preparação: quem apanha lê o ataque pela cor
function aviso(e, g, cor, t) { if (g.av > .02) { const k = g.av * (.08 + .12 * abs(sen(t * 16)));
  e.brilho = [cor[0] * .5, cor[1] * .3, cor[2] * .3, k]; e._avm = 1; } else if (e._avm) { e.brilho = null; e._avm = 0; } }
// Estrela no ponto do golpe, no instante final da preparação
function estrela(e, R, g, p, s, cor) { if (!g.on || g.k > g.a + .02 || g.k < g.a * .55) return; const q = (g.k - g.a * .55) / (g.a * .45);
  clarao(R, p, s * sen(Math.min(1, q) * Math.PI) * 1.3 + .001, cor, q * 1.4); clarao(R, p, s * .9 * q, cor, 0, .5, 'mz_halo'); }
// Feixe de luz a partir de p0 na direção d (vetor unitário), comprimento c e raio r
Reg.modelo.mz_feixe = () => { const m = new Malha(); m.cor(0xffffff, { mat: 'energia', slot: 1, contorno: 0 });
  for (const [r, k] of [[1, .22], [.62, .42], [.3, 1]]) volta(m, 12, 5,
  (u, v) => { const a = -u * PI2, w = r * (v < .12 ? .35 + v * 5.4 : 1) * (v > .99 ? .7 : 1); return [cos(a) * w, sen(a) * w, -v]; },
  { cor: () => [k, k, k] }); return m; };
function feixe(R, p, d, c, r, cor, alfa = 1) { const s = X34.un(X34.crz(d, abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), u = X34.crz(s, d);
  veu(R, { malha: 'mz_feixe', mats: new Float32Array([s[0] * r, u[0] * r, -d[0] * c, p[0], s[1] * r, u[1] * r, -d[1] * c, p[1], s[2] * r, u[2] * r,
  -d[2] * c, p[2]]), modo: 'brilho', pal: [0, cor], alfa }); }
// Fase do chefe: a IA pode escrever e.fase; sem ela, a vida decide
const faseDe = (e, L = [.5]) => e.fase || 1 + L.filter(k => e.hp <= e.hpMax * k).length;
const morre01 = e => e.morto ? clamp(e.morto / (e.def.tMorte ?? .7), 0, 1) : 0;
const pisca = (t, s) => { const q = (t * .37 + s) % 1; return q > .955 ? abs(q - .9775) / .0225 : 1; };                 // 1 aberto, 0 fechado

// ---- corpo de duas pernas: ossos e movimentos comuns ----
// a: { q quadril, t tronco, p peito, n pescoço, c cabeça, ox/oy ombro, coy cotovelo, my mão, cx coxa, jo joelho, to tornozelo, oz/cz avanço }
function ossosGente(m, a) {
  m.osso('quadril', 'raiz', 0, a.q, a.qz || 0).osso('tronco', 'quadril', 0, a.t, a.qz || 0).osso('peito', 'tronco', 0, a.p, a.pz || 0).osso('pescoco',
    'peito', 0, a.n, a.nz || a.pz || 0).osso('cabeca', 'pescoco', 0, a.c, a.hz ?? a.nz ?? 0);
  for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('braco' + s, 'peito', a.ox * l, a.oy, a.oz || 0).osso('ante' + s, 'braco' + s,
    (a.cox || a.ox) * l, a.coy, a.oz || 0).osso('mao' + s, 'ante' + s, (a.mx || a.cox || a.ox) * l, a.my, a.oz || 0).osso('coxa' + s, 'quadril',
    a.cx * l, a.q - (a.qd || .02), a.cz || 0).osso('canela' + s, 'coxa' + s, (a.jx || a.cx) * l, a.jo, a.cz || 0).osso('pe' + s, 'canela' + s,
    (a.jx || a.cx) * l, a.to, a.cz || 0);
  return m;
}
// Andar, respirar e olhar. o: passo (rad por bloco), amp, braco, curva (inclina à frente), peso (sobe e desce), balanco, abre (braços abertos), resp
function andaGente(p, e, a, t, o = {}) {
  const f = e.andou * (o.passo || 3.2), w = a.w * (o.amp ?? .6) * (1 + a.c * .45), s = sen(f), c = cos(f), r = sen(t * (o.vr || 1.9) + a.s),
    ab = o.abre ?? .12, bw = w * (o.braco ?? .8), pk = (o.peso ?? .05) * a.w;
  p.t('quadril', 0, (abs(c) - .6) * pk + r * .006 * (o.tam || 1), 0).r('quadril', 0, s * .12 * w, c * .06 * w * (o.balanco || 1));
    p.r('tronco', -(o.curva || 0) - a.w * .06 - a.c * .22 + r * .015, -s * .16 * w, -c * .05 * w);
    p.r('peito', r * .02, -s * .14 * w, 0).s('peito', 1 + r * .012, 1 + r * .008, 1 + r * .02);
  p.r('cabeca', (o.curva || 0) * .8 + a.c * .2 - r * .02, s * .12 * w + clamp(a.giro * .08, -.4, .4), 0);
    for (const [l, S, u] of [[1, 'D', s], [-1, 'E', -s]]) {
    p.r('coxa' + S, u * w + .02, 0, l * (o.perna || .03)); p.r('canela' + S, -Math.max(0, (l > 0 ? c : -c)) * w * 1.35 - .05 - (o.joelho || 0), 0, 0);
      p.r('pe' + S, -u * w * .35 + Math.max(0, (l > 0 ? c : -c)) * w * .4 + (o.joelho || 0) * .5, 0, 0);
    p.r('braco' + S, -u * bw + (o.frente || 0), 0, l * (ab + r * .02));
      p.r('ante' + S, .25 + (o.cot || 0) + Math.max(0, -u) * bw * .5 + a.c * .5, 0, 0); } return p;
}
// Cai para trás ou para a frente e afunda um pouco
function tomba(p, e, o = {}) { const q = morre01(e); if (!q) return;
  const k = smooth(0, .55, q), b = Math.max(0, sen(clamp((q - .5) / .3, 0, 1) * Math.PI)) * .06;
  p.r('raiz', (o.frente ? -1 : 1) * (1.45 * k - b), 0, .12 * k); p.t('raiz', 0, .1 * k * (o.alt || 1), 0);
  for (const s of ['D', 'E']) { p.soma('braco' + s, 1.1 * k, 0, (s === 'D' ? 1 : -1) * .9 * k); p.soma('coxa' + s, .35 * k, 0, 0);
  p.soma('canela' + s, -.5 * k, 0, 0); } p.soma('cabeca', .4 * k, .3 * k, 0); }
const dor = (p, a, k = 1) => { if (a.dor > .01) { p.soma('tronco', a.dor * .28 * k, 0, 0); p.soma('cabeca', a.dor * .35 * k, 0, 0); } };

const bicho = (k, d) => { Reg.bicho[k] = { modelo: k, time: 'monstro', som: k, ...d }; return Reg.bicho[k]; };
// Vira outra ficha (variante sorteada ao nascer) sem perder a vida proporcional
function vira(e, k) { const d = Reg.bicho[k]; if (!d) return; const f = e.hp / (e.hpMax || 1); e.def = d; e.hpMax = d.hp; e.hp = d.hp * f;
  e.dano = d.dano; e.defesa = d.def || 0; e.vel = d.vel; e.w = d.w; e.h = d.h; e.escala = d.escala ?? 1;
  if (d.inicia && d.inicia !== Reg.bicho[e.tipo].inicia) d.inicia(e); }

// Escolhe o osso de cada vértice pela posição: a malha fica inteira e dobra sem abrir fresta. fn(p) → nome do osso
function veste(m, i0, fn) { for (let i = i0, N = m.P.length / 3; i < N; i++) { const k = fn([m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]]);
  if (k) m.EX[i * 4] = m.io[k]; } return m; }
// Corrente de ossos: cada vértice vai para o osso da lista cujo pivô ele já passou, medindo ao longo do caminho pai → filho
function corrente(m, i0, L) { const Q = L.map(k => m.ossos[m.io[k]].p);
  return veste(m, i0, p => { let k = 0; for (let i = 1; i < L.length; i++) { const d = v3.menos(Q[i], Q[i - 1]);
  if (X34.dot(v3.menos(p, Q[i]), d) > -1e-4) k = i; } return L[k]; }); }
// Braço ou perna numa malha só. J: juntas [[x, y, z, r], ...] da raiz à ponta; ossos: um por trecho; bar: [engorda do 1º trecho, do 2º]
function membro(m, ossos, J, o = {}) { const S = [], bar = o.bar || [1.08, 1.05];
  J.forEach((q, i) => { S.push([q[0], q[1], q[2], q[3], q[4] ?? q[3]]); const n = J[i + 1];
  if (n) { const r = (q[3] + n[3]) / 2 * (bar[i] ?? 1), r2 = ((q[4] ?? q[3]) + (n[4] ?? n[3])) / 2 * (bar[i] ?? 1),
  d = o.vies && o.vies[i] || [0, 0, 0]; S.push([(q[0] + n[0]) / 2 + d[0], (q[1] + n[1]) / 2 + d[1], (q[2] + n[2]) / 2 + d[2], r, r2]); } });
  const i0 = m.P.length / 3; m.usa(ossos[0]); liso(m, S, { n: 2, seg: 8, ...o }); return corrente(m, i0, ossos); }
// Mão com o braço pendurado: palma para dentro, dedos ao longo de z. o: n dedos, garra (cor da unha), aberta
function mao(m, x, y, z, s, l, o = {}) {
  const n = o.n || 4, ab = o.aberta, cr = m.c, sv = [m.mt, m.sl, m.e, m.ct]; ovo(m, x, y - .42 * s, z, .30 * s, .52 * s, .46 * s, { seg: 8, nv: 5 });
  for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, zf = z + k * .8 / n * s, L = (1 - abs(k) * .07) * s,
    P = ab ? [[x + .06 * s * l, y - .8 * s, zf], [x + .1 * s * l, y - 1.25 * L, zf + k * .05 * s],
    [x - .06 * s * l, y - 1.72 * L, zf + k * .1 * s]] : [[x + .12 * s * l, y - .7 * s, zf], [x + .06 * s * l, y - 1.12 * s, zf],
    [x - .28 * s * l, y - 1.1 * s, zf], [x - .34 * s * l, y - .78 * s, zf]];
    liso(m, P.map((p, j) => [...p, (.155 - j * .02) * s]), { n: 1, seg: 5, bola: [0, 1] });
    if (o.garra !== undefined) { const a = P[P.length - 1], b = P[P.length - 2], d = X34.un(v3.menos(a, b)); m.cor(o.garra, { contorno: .6 });
    m.mecha(v3.mais(a, d, .04 * s), v3.mais(a, d, .3 * s), v3.mais(v3.mais(a, d, .52 * s), [-l, 0, 0], .12 * s), .12 * s, .1 * s, { n: 3, seg: 4 });
    m.c = cr; [m.mt, m.sl, m.e, m.ct] = sv; } }
  liso(m, ab ? [[x, y - .25 * s, z - .3 * s, .17 * s], [x - .1 * s * l, y - .6 * s, z - .68 * s, .15 * s],
    [x - .16 * s * l, y - .95 * s, z - .74 * s, .11 * s]] : [[x, y - .25 * s, z - .3 * s, .17 * s],
    [x - .2 * s * l, y - .55 * s, z - .58 * s, .15 * s], [x - .34 * s * l, y - .85 * s, z - .4 * s, .11 * s]], { n: 1, seg: 5 }); return m;
}
// Gestos de luta para corpo de duas pernas. A = antecipação, I = impacto; o.k intensidade
function gesto(p, nome, A, I, o = {}) {
  const k = o.k ?? 1; A *= k; I *= k; const q = p.soma.bind(p); switch (nome) {
    case 'talho': q('tronco', .2 * A - .42 * I, -.45 * A + .5 * I, 0); q('braco' + 'D', 2.45 * A + .75 * I, -.1 * A + .45 * I, .3 * A);
      q('anteD', .9 * A, 0, 0); q('bracoE', .7 * A - .5 * I, 0, -.3 * A - .2 * I); q('anteE', .7 * A, 0, 0); q('coxaE', .15 * A + .6 * I, 0, 0);
      q('canelaE', -.2 * A - .5 * I, 0, 0); q('coxaD', -.15 * A - .5 * I, 0, 0); q('cabeca', -.1 * A + .25 * I, .35 * A - .35 * I, 0); break;
    case 'gira': q('tronco', -.05 * A - .18 * I, -.85 * A + .8 * I, 0); q('peito', 0, -.25 * A + .3 * I, 0);
      q('bracoD', 1.25 * A + 1.3 * I, -.7 * A + .75 * I, .25 * A); q('anteD', .7 * A - .1 * I, 0, 0);
      q('bracoE', .5 * A - .4 * I, 0, -.5 * A - .5 * I); q('coxaE', .3 * A + .45 * I, 0, 0); q('coxaD', -.3 * A - .3 * I, 0, 0);
      q('canelaE', -.3 * A - .4 * I, 0, 0); q('cabeca', 0, .8 * A - .7 * I, 0); break;
    case 'estoc': q('tronco', .06 * A - .3 * I, -.55 * A + .45 * I, 0); q('bracoD', -.75 * A + 1.35 * I, 0, .2 * A); q('anteD', 1.7 * A, 0, 0);
      q('bracoE', .9 * A - .7 * I, 0, -.2 * A); q('coxaE', .2 * A + .8 * I, 0, 0); q('canelaE', -.3 * A - .7 * I, 0, 0);
      q('coxaD', -.2 * A - .6 * I, 0, 0); q('cabeca', 0, .5 * A - .4 * I, 0); break;
    case 'arco': { const f = Math.max(A, I * .8); q('tronco', 0, -.95 * f, 0); q('cabeca', 0, .95 * f, 0); q('bracoE', 1.42 * f, .95 * f, 0);
      q('bracoD', 1.35 * f, .55 * A - .1 * I, .1 * f); q('anteD', 2.05 * A + .7 * I, 0, 0); q('coxaE', .22 * f, 0, 0); q('coxaD', -.22 * f, 0, 0);
      break; }
    case 'conjura': q('tronco', .16 * A - .3 * I, 0, 0); for (const [S, l] of [['D', 1], ['E', -1]]) { q('braco' + S, 2.2 * A + 1.25 * I, 0,
      l * (.55 * A + .1 * I)); q('ante' + S, .6 * A + .1 * I, 0, 0); } q('cabeca', .3 * A - .1 * I, 0, 0); break;
    case 'cajado': q('tronco', .12 * A - .28 * I, -.3 * A + .35 * I, 0); q('bracoD', 2.3 * A + 1.3 * I, 0, .3 * A); q('anteD', .35 * A, 0, 0);
      q('bracoE', 1.2 * A + 1.0 * I, 0, -.25 * A); q('anteE', .8 * A + .2 * I, 0, 0); q('cabeca', .22 * A - .12 * I, .1 * A, 0); break;
    case 'esmaga': q('tronco', .32 * A - .75 * I, 0, 0); for (const [S, l] of [['D', 1], ['E', -1]]) { q('braco' + S, 2.75 * A + 1.0 * I, 0,
      l * (.1 * A - .05 * I)); q('ante' + S, .6 * A + .1 * I, 0, 0); q('coxa' + S, -.1 * A + .35 * I, 0, 0); q('canela' + S, -.1 * A - .6 * I, 0, 0);
      } q('cabeca', -.25 * A + .5 * I, 0, 0); break;
    case 'soco': q('tronco', .05 * A - .3 * I, -.7 * A + .65 * I, 0); q('bracoD', -.5 * A + 1.45 * I, 0, .3 * A); q('anteD', 1.9 * A + .05 * I, 0, 0);
      q('bracoE', .8 * A - .4 * I, 0, -.3 * A); q('anteE', .9 * A, 0, 0); q('coxaE', .2 * A + .6 * I, 0, 0); q('canelaE', -.2 * A - .5 * I, 0, 0);
      q('coxaD', -.2 * A - .5 * I, 0, 0); q('cabeca', 0, .6 * A - .5 * I, 0); break;
    case 'pisao': q('tronco', .15 * A - .2 * I, 0, -.12 * A); q('coxaD', 1.35 * A + .1 * I, 0, 0); q('canelaD', -1.5 * A - .1 * I, 0, 0);
      for (const [S, l] of [['D', 1], ['E', -1]]) q('braco' + S, .3 * A - .2 * I, 0, l * (.9 * A + .3 * I)); break;
    case 'ruge': q('tronco', -.35 * A + .32 * I, 0, 0); for (const [S, l] of [['D', 1], ['E', -1]]) { q('braco' + S, .5 * A - .35 * I, 0,
      l * (.2 * A + .95 * I)); q('ante' + S, 1.1 * A + .7 * I, 0, 0); q('coxa' + S, .3 * A, 0, l * .12 * I); q('canela' + S, -.5 * A, 0, 0);
      } q('cabeca', -.4 * A + .55 * I, 0, 0); break;
    case 'corre': q('tronco', .1 * A - .55 * I, 0, 0); for (const [S, l] of [['D', 1], ['E', -1]]) q('braco' + S, .6 * A - .9 * I, 0,
      l * (.2 * A + .35 * I)); q('cabeca', .45 * I, 0, 0); break;
    case 'lanca': q('tronco', .3 * A - .5 * I, -.5 * A + .5 * I, 0); q('bracoD', 2.9 * A + 1.0 * I, 0, .2 * A); q('anteD', 1.0 * A, 0, 0);
      q('bracoE', 1.4 * A - .4 * I, 0, 0); q('coxaE', .5 * A + .4 * I, 0, 0); q('canelaE', -.4 * A - .4 * I, 0, 0);
      q('cabeca', .2 * A + .2 * I, .4 * A - .4 * I, 0); break;
  } return p;
}

// Asa de couro. S ombro, W punho, F pontas dos dedos (de cima para baixo), B onde a pele encosta no corpo. Ossos 'asa1'+s (pivô S) e 'asa2'+s (pivô W) já criados
function asaCouro(m, s, S, W, F, B, r, corO, corP, o = {}) {
  const l3 = (a, b, t) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t), nu = o.nu || 4, nv = o.nv || 3,
    P = (o2) => m.cor([1, 1, 1], { mat: 'pele', contorno: .5, slot: o.slot || 0, ...o2 }),
    tom = v => typeof corP === 'function' ? corP(v) : mixc(claro(corP, .12), escuro(corP, .55), v); let i0;
  for (let i = 0; i < F.length - 1; i++) { m.usa('asa2' + s); P();
    folha(m, nu, nv, (u, v) => { const e = l3(F[i], F[i + 1], u), k = sen(u * Math.PI) * (o.recorte ?? .2), q = l3(W, l3(e, W, k), v);
    q[2] += sen(u * Math.PI) * v * (o.barriga ?? .08) * r * 20; return q; }, { cor: (u, v) => tom(v * (.75 + .25 * abs(u * 2 - 1))) }); }
  const D = F[F.length - 1]; i0 = m.P.length / 3; m.usa('asa1' + s); P();
    folha(m, nu + 1, nv, (u, v) => { const a = l3(W, D, v), b = l3(S, B, v), q = l3(a, b, u), k = sen(u * Math.PI) * v * (o.recorte ?? .2);
    const c = l3(W, S, u); return [q[0] + (c[0] - q[0]) * k, q[1] + (c[1] - q[1]) * k,
    q[2] + (c[2] - q[2]) * k + sen(u * Math.PI) * v * (o.barriga ?? .08) * r * 14]; }, { cor: (u, v) => tom(v * .9) });
    veste(m, i0, p => Math.hypot(...v3.menos(p, W)) < Math.hypot(...v3.menos(p, S)) * .28 || Math.abs(X34.dot(X34.un(v3.menos(D, W)),
    X34.un(v3.menos(p, W)))) > .9995 ? 'asa2' + s : 'asa1' + s);
  m.usa('asa1' + s).cor(corO, { mat: 'pele', slot: o.slotO || 0 });
    liso(m, [[...S, r * 1.5], [...l3(S, W, .45), r * 1.25], [...W, r]], { n: 1, seg: 7 }); m.usa('asa2' + s);
    ovo(m, ...W, r * 1.15, r * 1.15, r * 1.15, { seg: 6 }); F.forEach((f, i) => { const q = l3(W, f, .5); q[2] -= r * .6;
    liso(m, [[...W, r * .8], [...q, r * .5], [...f, r * .12]], { n: 1, seg: 5 }); });
    if (o.garra !== undefined) { m.cor(o.garra); const d = X34.un(v3.menos(W, S));
    m.mecha(W, v3.mais(v3.mais(W, d, r * 2.5), [0, 1, -.5], r * 1.5), v3.mais(v3.mais(W, d, r * 3), [0, 1, -1], r * 3), r * .9, r * .8,
    { n: 3, seg: 5 }); }
  return m;
}
const voltas = (m, r, e, y, o = {}) => volta(m, o.seg || 16, 3,
  (u, v) => { const a = -u * PI2, b = v * PI2; return [(o.x || 0) + cos(a) * (r + e * cos(b)), y + e * (o.alto || 1) * sen(b),
  (o.z || 0) + sen(a) * (r * (o.fz || 1) + e * cos(b))]; }, o);   // aro deitado
const rodaDentada = (n, r, d = .18) => { const c = []; for (let i = 0; i < n;
  i++) for (const [k, q] of [[.0, 1 - d], [.22, 1], [.5, 1], [.72, 1 - d]]) { const a = (i + k) / n * PI2; c.push([cos(a) * r * q, sen(a) * r * q]);
  } return c; };

Object.assign(Reg.kitMonstro = Reg.kitMonstro || {}, { feixe, faseDe, asaCouro, voltas, rodaDentada, veste, corrente, membro, mao, gesto, PI2, rgb,
  mixc, escuro, claro, rampa, v3, liso, volta, ovo, rocha, pinta, acaba, disco, olho, folha, lingua, veu, clarao, vivo, mola, golpe, aviso, estrela,
  morre01, pisca, ossosGente, andaGente, tomba, dor, bicho, vira });

// ================= gosma =================
// Pele de gelatina com caroço aceso e carinha. Um enfeite por bioma; cada osso de enfeite liga ou desliga pela escala.
const PERFIL_G = [[.02, 0], [.34, 0], [.475, .05], [.525, .17], [.49, .32], [.385, .455], [.25, .55], [.135, .615], [.06, .665], [.004, .70]];
const perfilG = v => { const q = v * (PERFIL_G.length - 1), i = Math.min(PERFIL_G.length - 2, q | 0),
  g = j => PERFIL_G[clamp(j, 0, PERFIL_G.length - 1)]; return [0, 1].map(k => crm(g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k], q - i)); };
const peleG = (ang, y) => { let v = .2; for (let i = 0; i < 18; i++) v += (y - perfilG(v)[1]) * .9;
  const [r] = perfilG(v), [r2, y2] = perfilG(v + .02), [r1, y1] = perfilG(v - .02),
  n = X34.un([sen(ang) * (y2 - y1), r1 - r2, -cos(ang) * (y2 - y1)]); return { p: [r * sen(ang), y, -r * cos(ang)], n }; };
const ENF = ['folha', 'flor', 'cogu', 'cristal', 'chifre', 'cacto', 'antena', 'rei', 'concha'];
function ossosGosma() {
  const m = new Malha(); m.osso('corpo', 'raiz', 0, 0, 0).osso('nucleo', 'corpo', 0, .27, .02).osso('topo', 'corpo', 0, .45, 0).osso('rosto', 'corpo',
    0, .27, -.45).osso('olhoD', 'rosto', .17, .29, -.45).osso('olhoE', 'rosto', -.17, .29, -.45).osso('boca', 'rosto', 0, .185, -.5).osso('cenho',
    'rosto', 0, .4, -.4).osso('ai', 'rosto', 0, .29, -.45);
  for (const k of ENF) m.osso(k, 'topo', 0, .66, .06); return m;
}
const corpoGosma = rei => {
  const m = ossosGosma(); m.usa('nucleo').cor(0xffffff, { mat: 'chapado', slot: 2, contorno: 0, emis: .15 });
    rocha(m, 0, .27, .02, .12, .155, .12, 3, { q: 1.15, rug: .1, seg: 7, nv: 4,
    cor: n => mixc([.42, .36, .55], [1, 1, 1], .5 + n[1] * .4 + n[0] * .25) });
  for (const [x, y, z, r] of [[.24, .16, .1, .03], [-.2, .36, .12, .036], [.1, .45, .1, .024], [-.28, .13, -.02, .022],
    [.02, .1, .26, .03]]) { m.cor([1, 1, 1], { mat: 'energia', slot: 1, contorno: 0 }); ovo(m, x, y, z, r, r, r, { seg: 6 }); }
  m.dupla((l, s) => { const q = peleG(.40, .285); m.usa('olho' + s);
    olho(m, v3.mais(q.p, q.n, .012), q.n, [0, 1, 0], .068, .098, { lado: l, branco: null, borda: 0x1b1436, iris: [0x17103a, 0x5a62d8], ri: .98,
    pup: null, R: .5, esp: .004 });
    const b = peleG(.72, .205); m.usa('rosto').cor(0xff7f9a, { mat: 'chapado', contorno: 0 });
      disco(m, v3.mais(b.p, b.n, .012), b.n, [0, 1, 0], .046, .026, { R: .5, cor: (x, y) => mixc([.62, .25, .34], [.5, .2, .3], Math.hypot(x, y)) });
      });
  for (const l of [1, -1]) { m.usa('cenho').cor(0x1b1436, { contorno: 0 }); const a = peleG(.24 * l, .40), b = peleG(.58 * l, .455);
    liso(m, [[...v3.mais(a.p, a.n, .018), .013], [...v3.mais(b.p, b.n, .018), .009]], { seg: 5, n: 1 }); m.usa('ai');
    const c = peleG(.27 * l, .285), d = peleG(.55 * l, .34), f = peleG(.55 * l, .23);
    for (const q of [d, f]) liso(m, [[...v3.mais(c.p, c.n, .018), .013], [...v3.mais(q.p, q.n, .018), .011]], { seg: 5, n: 1 }); }
  { const q = peleG(0, .19); m.usa('boca').cor(0xffffff, { mat: 'chapado', contorno: 0 });
    disco(m, v3.mais(q.p, q.n, .012), q.n, [0, 1, 0], .062, .05,
    { R: .5, f: a => [cos(a), sen(a) > 0 ? sen(a) * .22 : sen(a)], cor: (x, y) => y < -.42 ? [.62, .24, .34] : [.13, .06, .16] });
    m.cor(0xffffff, { contorno: .4 }); m.mecha([.03, .19, q.p[2] - .014], [.03, .175, q.p[2] - .02], [.032, .158, q.p[2] - .012], .011, .008,
    { n: 3 }); }
  const t = [0, .665, .06]; if (!rei) {
  m.usa('folha').cor(0x3aa84a); liso(m, [[...t, .016], [0, .74, .065, .013], [.01, .80, .05, .011]], { seg: 5 });
    for (const l of [1, -1]) liso(m, [[.01, .795, .05, .008, .006], [.07 * l, .855, .04, .05, .01], [.17 * l, .87, .03, .052, .01],
    [.25 * l, .83, .02, .004, .004]], { seg: 6, cima: [0, 1, 0], cor: (k, s) => mixc(0x2f9a4e, 0xb6f070, k * .6 + s * .25) });
  m.usa('flor'); for (let i = 0; i < 5; i++) { const a = i / 5 * PI2;
    liso(m, [[0, .69, .05, .012, .008], [cos(a) * .055, .72, .05 + sen(a) * .055, .046, .01], [cos(a) * .12, .725, .05 + sen(a) * .12, .03, .008]],
    { seg: 6, cima: [0, 1, 0], cor: k => mixc(0xff8fb8, 0xffe6f0, k) }); } m.cor(0xffd45a); ovo(m, 0, .715, .05, .024, .018, .024, { seg: 6 });
  m.usa('cogu'); for (const [x, z, h, r] of [[0, .05, .16, .1], [.1, .1, .1, .062], [-.09, .02, .08, .05]]) { m.cor(0xe8fff4);
    liso(m, [[x * .5, .60, z, .02], [x, .62 + h * .6, z, .017]], { seg: 5 }); m.cor(0x49f0c8, { mat: 'energia', contorno: 0 });
    ovo(m, x, .62 + h * .62, z, r, r * .75, r, { seg: 9, def: n => { if (n[1] < 0) n[1] *= .15; return n; },
    cor: n => mixc(0x1c9a94, 0x9affdc, n[1]) }); }
  m.usa('cristal').cor(0xbfefff, { emis: .12 }); for (const [x, z, h, r, tx] of [[0, .05, .3, .05, 0], [.09, .06, .2, .036, .45],
    [-.085, .08, .22, .04, -.4], [.01, .13, .15, .034, .1]]) m.em({ p: [x, .57, z], r: [x ? 0 : .1, 0, -tx] },
    () => { const i0 = m.P.length / 3; m.torno([[r * .7, 0], [r, h * .6], [.001, h]], 0, 0, 0, 5, { duro: 1 });
    pinta(m, i0, (p, n) => mixc(0x5aa8f0, 0xf2fdff, .4 + n[1] * .5 + n[0] * .3), 1); });
  m.usa('chifre'); for (const l of [1, -1]) m.cor(0x33244e).mecha([.1 * l, .52, .02], [.26 * l, .60, .02], [.2 * l, .80, -.03], .05, .042, { n: 6 });
  m.usa('cacto').cor(0x4f9a4a); ovo(m, 0, .73, .05, .07, .1, .07, { seg: 10,
    def: n => { const a = Math.atan2(n[2], n[0]), k = 1 + .1 * cos(a * 5); n[0] *= k; n[2] *= k; return n; },
    cor: n => mixc(0x2f7a48, 0x9ed060, .5 + n[1] * .5) }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2;
    liso(m, [[0, .82, .05, .006], [cos(a) * .045, .86, .05 + sen(a) * .045, .024, .008], [cos(a) * .09, .855, .05 + sen(a) * .09, .004]],
    { seg: 5, cima: [0, 1, 0], cor: k => mixc(0xff5a6a, 0xffc070, k) }); }
  m.usa('antena').cor(0x3a3566); for (const l of [1, -1]) { liso(m, [[.03 * l, .62, .03, .011], [.1 * l, .74, .02, .009], [.07 * l, .84, -.02, .008],
    [.16 * l, .93, -.03, .007]], { seg: 5 }); m.cor(0xff7af0, { mat: 'energia', contorno: 0 });
    ovo(m, .16 * l, .94, -.03, .032, .032, .032, { seg: 6 }); m.cor(0x3a3566); }
  m.usa('concha'); for (let i = 0; i < 5; i++) { const a = (i - 2) * .42;
    liso(m, [[0, .64, .05, .016, .02], [sen(a) * .1, .66 + cos(a) * .1, .05, .034, .022], [sen(a) * .19, .66 + cos(a) * .17, .06, .02, .012]],
    { seg: 6, cor: k => mixc(0xffb0a0, 0xfff4e4, k) }); }
  } else { m.usa('rei'); m.cor(0xffc83c, { mat: 'metal' }); volta(m, 20, 3,
    (u, v) => { const a = -u * PI2, pt = Math.max(0, cos(a * 5)) ** 2, r = .155 + v * .03, y = .565 + v * (.1 + .1 * pt) * (v > .6 ? 1 : 1);
    return [cos(a) * r, y, .02 + sen(a) * r]; }, { cor: (u, v) => mixc(0xe89a20, 0xffe67a, v) });
    volta(m, 20, 3, (u, v) => { const a = u * PI2, pt = Math.max(0, cos(a * 5)) ** 2, r = .147 + v * .026, y = .565 + v * (.1 + .1 * pt);
    return [cos(a) * r, y, .02 + sen(a) * r]; }, { cor: () => rgb(0xb8741c) });
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI2; m.cor(0xffe890, { mat: 'metal' });
      ovo(m, cos(a) * .187, .775, .02 + sen(a) * .187, .022, .022, .022, { seg: 6 });
      m.cor(i % 2 ? 0x4ad0ff : 0xff4a70, { mat: 'energia', contorno: 0 }); const b = a + PI2 / 10;
      ovo(m, cos(b) * .168, .615, .02 + sen(b) * .168, .02, .026, .02, { seg: 6 }); }
    m.cor(0xb02840); ovo(m, 0, .63, .02, .14, .1, .14, { seg: 10, cor: n => mixc(0x7a1838, 0xe04a5a, .5 + n[1] * .5) });
      for (const l of [1, -1]) { const q = peleG(0, .222).p; m.cor(0xfff2dc).mecha([.004 * l, .226, q[2] - .02], [.13 * l, .20, q[2] - .02],
      [.2 * l, .275, q[2] + .055], .034, .02, { n: 7 }); } }
  return m;
};
Reg.modelo.gosma = () => corpoGosma(0); Reg.modelo.gosma_rei = () => corpoGosma(1);
Reg.modelo.gosma_gel = () => { const m = ossosGosma().usa('corpo'); m.cor(0xffffff, { slot: 1 });
  volta(m, 26, 18, (u, v) => { const [r, y] = perfilG(v), a = -u * PI2, k = 1 + (y < .12 ? .035 * cos(a * 6 + 1) * (1 - y / .12) : 0),
  c = Math.max(0, y - .5); return [cos(a) * r * k + c * c * 1.2, y, sen(a) * r * k + c * .32]; },
  { cor: (u, v, p) => mixc([.82, .84, .92], [1.0, 1, 1], p[1] * 2) }); return m; };
Reg.modelo.gosma_fogo = () => { const m = ossosGosma().usa('topo'); m.cor(0xffffff, { slot: 3 });
  lingua(m, [0, .5, .02], [.03, .8, .05], [-.03, 1.16, .1], .17, { seg: 9 });
  for (const [x, z, h] of [[.12, .04, .26], [-.13, .02, .3], [.02, .15, .24]]) lingua(m, [x * .8, .5, z], [x * 1.5, .6 + h * .4, z * 1.2],
  [x * 1.25, .58 + h, z * 1.4], .085, { seg: 7 }); return m; };

// Variantes: cor da pele, caroço, elemento, fraqueza, enfeite e o que cospe
const GOSMAS = {
  broto: { nome: 'Gosma-broto', biomas: ['campos', 'pilares'], pal: [0x6fe08a, 0xe8ff9a], elem: 'vento', fraco: { fogo: 1.5 }, enf: 'folha' },
    mare: { nome: 'Gosma da maré', biomas: ['costa'], pal: [0x4fb4ff, 0xbff4ff], elem: 'gelo', fraco: { raio: 1.6 }, enf: 'concha' },
  petala: { nome: 'Gosma-pétala', biomas: ['cerejeiras', 'outono'], pal: [0xff8fb8, 0xffe0f0], elem: 'vento', fraco: { fogo: 1.5 }, enf: 'flor' },
    lume: { nome: 'Gosma-lume', biomas: ['lume', 'cristal'], pal: [0x3fd8c4, 0xc8ffe8], elem: 'luz', fraco: { sombra: 1.5 }, enf: 'cogu' },
  duna: { nome: 'Gosma das dunas', biomas: ['dunas', 'canion'], pal: [0xffc552, 0xfff0a8], elem: 'terra', fraco: { gelo: 1.5, agua: 1.5 },
    enf: 'cacto' }, gelo: { nome: 'Gosma glacial', biomas: ['boreal', 'geleiras'], pal: [0x86c8ff, 0xf0fcff], elem: 'gelo', fraco: { fogo: 1.8 },
    enf: 'cristal' },
  brasa: { nome: 'Gosma em brasa', biomas: ['brasas', 'abismo', 'floresta_rubra'], pal: [0xff6a30, 0xffe070], elem: 'fogo',
    fraco: { gelo: 1.8, agua: 1.8 }, enf: 'fogo' }, breu: { nome: 'Gosma do breu', biomas: ['umbral', 'ossario', 'pantano'],
    pal: [0x8a58e0, 0xf0a0ff], elem: 'sombra', fraco: { luz: 1.8 }, enf: 'chifre' },
  faisca: { nome: 'Gosma-faísca', biomas: ['eco', 'astral'], pal: [0xff6ae0, 0x8af4ff], elem: 'raio', fraco: { terra: 1.5 }, enf: 'antena' },
};
const biomaEm = (G, x, z) => { try { const W = G.world; W.gen.col(Math.floor(x), Math.floor(z), W.gcol); return (BIOMAS[W.gcol.d] || {}).key;
  } catch (e) { return (BIOMAS[G && G.bio] || {}).key; } };
function vesteGosma(e, G) { let k = e.var; if (!GOSMAS[k]) { const b = G && biomaEm(G, e.x, e.z),
  L = Object.keys(GOSMAS).filter(q => GOSMAS[q].biomas.includes(b)); k = L.length ? L[0] : sorteia(['broto', 'petala', 'mare', 'gelo', 'duna']);
  } const v = GOSMAS[k], c = e.def.fichas || (e.def.fichas = {}); e.var = k; e.pal = [0, v.pal[0], v.pal[1], 0xffb040]; e.elem = v.elem;
  e.def = c[k] || (c[k] = Object.assign(Object.create(e.def),
  { nome: e.def.titulo ? e.def.nome : v.nome, elem: v.elem, fraco: v.fraco, golpes: e.def.golpes.map(g => ({ ...g, elem: v.elem })) })); }
function animaGosma(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), V = GOSMAS[e.var] || GOSMAS.broto, rei = e.def.rei, r = sen(t * 2.7 + a.s),
    peso = Math.min(1.6, e.escala); let sy = 1 - r * .035, y = 0, inc = 0;
  const f = (e.andou * .85 / Math.sqrt(peso)) % 1, ar = f > .22 && f < .8 ? sen((f - .22) / .58 * Math.PI) : 0,
    chao = f <= .22 ? sen(f / .22 * Math.PI) : 0; y += ar * .24 * a.w * (1 - a.ar); sy += (ar * .16 - chao * .3) * a.w * (1 - a.ar);
    inc -= a.w * ar * .12;
  sy += a.ar * clamp((e.vy || 0) * .03, -.12, .28); if (g.on) { const bote = g.g.tipo === 'salto' || g.g.tipo === 'corpo',
    tr = g.A > .5 ? sen(t * 55) * .014 : 0; if (bote) { sy += -g.A * .46 + g.I * .26; inc += g.A * .1 - g.I * .5;
    y += g.g.tipo === 'salto' ? sen(g.D * Math.PI) * .5 * (g.k > g.a ? 1 : 0) : 0; } else if (g.g.tipo === 'area') { sy += g.A * .34 - g.I * .6;
    y += g.A * .55 * (1 - g.D); } else { sy += g.A * .2 - g.I * .2; inc += g.A * .26 - g.I * .3; } p.t('nucleo', tr * 3, g.A * .06, tr * 3);
    p.t('corpo', tr, y, 0); } else p.t('corpo', 0, y, 0);
  const s2 = mola(a, 'sy', sy, 240, 11), sq = 1 / Math.sqrt(Math.max(.35, s2));
    if (q) { const k = smooth(0, .5, q); p.s('corpo', sq * (1 + k * .9), Math.max(.07, s2 * (1 - k * .95)), sq * (1 + k * .9));
    } else p.s('corpo', sq, s2, sq); p.r('corpo', inc, 0, clamp(-a.giro * .05, -.2, .2));
  p.r('topo', mola(a, 'tx', -inc * 1.6 + a.w * .1, 90, 5), 0, mola(a, 'tz', a.giro * .1 + r * .03, 80, 5));
    p.t('nucleo', sen(t * 1.3 + a.s) * .02, sen(t * 1.9 + a.s) * .02 + (s2 - 1) * .1, cos(t * 1.1) * .02).s('nucleo',
    1 + sen(t * 3.4 + a.s) * .08 + g.A * .5);
  const ai = a.dor > .12 || q > 0, bravo = g.on && !ai, pk = ai ? 0 : pisca(t, a.s) * (bravo ? .72 : 1);
    for (const s of ['D', 'E']) p.s('olho' + s, ai ? 0 : 1, pk, 1); p.s('ai', ai ? 1 : 0); p.s('cenho', bravo ? 1 : 0);
    p.s('boca', ai ? .8 : 1 + g.A * .2, ai ? .9 : (bravo ? .5 + g.I * 1.4 + g.A * .2 : .32 + a.w * .25), 1);
    p.r('rosto', 0, clamp(a.giro * .08, -.25, .25), 0);
  for (const k of ENF) p.s(k, (rei ? k === 'rei' : k === V.enf) ? 1 : 0); aviso(e, g, [1, .55, .4], t);
}
function extraGosma(e, R, cam, G, p, L) { const q = morre01(e), al = (1 - smooth(.35, 1, q)) * e.alfa,
  fl = e.flash > 0 ? [1, 1, 1, e.flash * .6] : e.brilho || null, o = { mats: p.mats, luz: L, pal: e.pal, alfa: al, sem: e.ph, flash: fl };
  veu(R, { ...o, malha: 'gosma_gel', modo: 'gel', amp: .013, esc: 1 });
  if (e.var === 'brasa' && !e.def.rei && !q) { veu(R, { ...o, malha: 'gosma_fogo', modo: 'chama', amp: .12, esc: .8 }); } const g = golpe(e);
  estrela(e, R, g, p.ponto('corpo', [0, .5, -.6]), .5 * e.escala, [1, .9, .7]); }
bicho('gosma', { nome: 'Gosma', w: .42, h: .72, escala: 1, hp: 30, dano: 6, vel: 2.6, def: 0, xp: 8, elem: 'gelo', fraco: { fogo: 1.4 }, peso: 1.25,
  tMorte: .8, saque: [['geleia', .85, 1, 2], ['eter', .02, 1, 1]], moedas: [1, 4], comp: { tipo: 'saltador', visao: 11, medo: 0, passeio: 6 },
  golpes: [{ nome: 'bote', tipo: 'salto', alc: 3.2, dano: 6, prep: .55, dur: .4, rec: .55, cd: 1.6, vel: 7 },
    { nome: 'cuspe', tipo: 'projetil', alc: 10, min: 4, dano: 5, prep: .6, dur: .15, rec: .5, cd: 3.4, vel: 11, raio: .3 }],
  varsFoto: Object.keys(GOSMAS),
  nasce: { dims: ['auren', 'abismo', 'astral'], biomas: Object.values(GOSMAS).flatMap(v => v.biomas), dia: 1, noite: 1, peso: 10, grupo: [2, 4],
    max: 10 }, inicia: vesteGosma, anima: animaGosma, extra: extraGosma });
bicho('gosma_gigante', { nome: 'Gosma gigante', elem: 'vento', fraco: { fogo: 1.4 }, modelo: 'gosma', som: 'gosma', titulo: 1, w: 1.0, h: 1.75,
  escala: 2.5, hp: 130, dano: 14, vel: 2.2, def: 2, xp: 45, peso: .3, tMorte: .7,
  saque: [['geleia', 1, 4, 8], ['eter', .15, 1, 1], ['pocao_vida', .3, 1, 1]], moedas: [10, 22],
  comp: { tipo: 'saltador', visao: 14, divide: 'gosma' }, golpes: [{ nome: 'bote', tipo: 'salto', alc: 5, dano: 14, prep: .8, dur: .5, rec: .8, cd: 2,
  vel: 8, raio: 1.6 }, { nome: 'esmaga', tipo: 'area', alc: 3.2, dano: 16, prep: .9, dur: .3, rec: .9, cd: 4, raio: 3.4 }],
  nasce: { dims: ['auren'], biomas: Object.values(GOSMAS).flatMap(v => v.biomas), dia: 1, noite: 1, peso: 1, grupo: [1, 1], max: 1 },
    inicia: vesteGosma, anima: animaGosma, extra: extraGosma,
  morre(e, G) { if (!G || !G.ents) return; for (let i = 0; i < 4;
    i++) { const a = i / 4 * PI2 + .4, f = G.ents.cria('gosma', e.x + cos(a) * .7, e.y + .6, e.z + sen(a) * .7,
    { var: e.var, vx: cos(a) * 4, vy: 6, vz: sen(a) * 4, nivel: e.nivel, invul: .4 }); if (f) f.alvo = e.alvo; } } });
bicho('gosma_rei', { nome: 'Rei Gosma', elem: 'vento', fraco: { fogo: 1.4 }, modelo: 'gosma_rei', som: 'gosma', titulo: 1, rei: 1,
  rotulo: 'Rei Gosma', w: 1.35, h: 2.5, escala: 3.4, hp: 420, dano: 18, vel: 2.4, def: 3, xp: 180, peso: .1, tMorte: 1,
  saque: [['geleia', 1, 10, 18], ['pocao_vida_g', 1, 1, 1], ['anel_vida', .5, 1, 1], ['eter', .6, 1, 2]], moedas: [60, 120],
  comp: { tipo: 'saltador', visao: 18, divide: 'gosma' }, golpes: [{ nome: 'bote', tipo: 'salto', alc: 7, dano: 18, prep: .85, dur: .6, rec: .8,
  cd: 2, vel: 9, raio: 2.2 }, { nome: 'esmaga', tipo: 'area', alc: 4.5, dano: 22, prep: 1, dur: .3, rec: 1, cd: 4.5, raio: 5 },
  { nome: 'cuspe', tipo: 'chuva', alc: 14, min: 5, dano: 9, prep: .8, dur: .6, rec: .7, cd: 5, vel: 10, raio: 1.2, n: 6 }],
  inicia: vesteGosma, anima: animaGosma, extra: extraGosma, morre: (e, G) => Reg.bicho.gosma_gigante.morre(e, G) });

// ================= goblin: lutador, arqueiro e xamã =================
const J_GOB = { q: .44, t: .52, p: .66, n: .82, c: .86, ox: .165, oy: .755, coy: .57, my: .40, cox: .205, mx: .215, cx: .085, jo: .25, to: .07 };
function ossosGoblin() { const m = ossosGente(new Malha(), J_GOB);
  m.osso('queixo', 'cabeca', 0, .93, -.07).osso('arma', 'maoD', .215, .355, 0).osso('armaE', 'maoE', -.215, .355, 0).osso('lenco', 'peito', .03, .80,
  .1).osso('saia', 'quadril', 0, .44, -.08); for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('orelha' + s, 'cabeca', .17 * l, 1.03,
  0).osso('olho' + s, 'cabeca', .085 * l, 1.045, -.17); return m; }
function corpoGoblin(tipo) {
  const m = ossosGoblin(), pele = 0x8fce58, pB = 0x3f8a58, pL = 0xd8ec90, P = o => m.cor(0xffffff, { mat: 'pele', slot: 1, ...o }),
    tomP = (n, p) => mixc(mixc([.40, .62, .66], [1, 1, 1], .55 + n[1] * .45), [1, .98, .8], Math.max(0, -n[2]) * .5);
  // cabeça larga, queixo saliente, orelhas compridas
  m.usa('cabeca'); P(); ovo(m, 0, 1.035, 0, .205, .17, .185, { seg: 16,
    def: n => { const b = smooth(.2, -.8, n[1]); n[0] *= 1 + b * .06; n[2] *= n[2] < 0 ? 1 + b * .1 : 1; if (n[1] > .35) n[1] *= .93; return n; },
    cor: tomP });
  m.usa('queixo'); P(); ovo(m, 0, .925, -.06, .155, .072, .145, { seg: 12, def: n => { if (n[1] > .3) n[1] = .3; return n; }, cor: tomP });
    m.cor(0xfff3d6, { contorno: .5 }); for (const x of [-.075, .075]) m.mecha([x, .925, -.175], [x * 1.1, .97, -.2], [x * 1.05, 1.0, -.185], .017,
    .014, { n: 3, seg: 5 });
  m.usa('cabeca').cor(0x2a1030, { mat: 'chapado', contorno: 0 });
    disco(m, [0, .955, -.176], [0, .1, -1], [0, 1, 0], .115, .032, { R: .19, f: a => [cos(a), sen(a) * .8 + cos(a) * cos(a) * .9] });
    m.cor(0xfff3d6, { contorno: .4 }); for (const x of [-.045, -.015, .02, .05]) m.mecha([x, .978, -.183], [x, .965, -.19], [x, .945, -.186], .013,
    .009, { n: 2, seg: 4 });
  P({ contorno: .8 }); liso(m, [[0, 1.06, -.155, .034, .03], [0, 1.02, -.24, .036, .032], [.004, .975, -.315, .026, .024], [.006, .95, -.335, .008]],
    { n: 2, seg: 8, cor: t => mixc([1, 1, .92], [.95, .72, .72], t) });
  m.dupla((l, s) => { m.usa('orelha' + s); P(); liso(m, [[.15, 1.03, 0, .02, .035], [.26, 1.07, .015, .018, .062], [.38, 1.12, .045, .013, .042],
    [.50, 1.15, .09, .004]], { n: 3, seg: 8, cima: [0, 1, 0], cor: (t, k) => mixc([1, 1, .95], [.45, .66, .66], t * .7 + (k < 0 ? .3 : 0)) });
    m.cor(0xe88a8a, { contorno: 0 }); liso(m, [[.19, 1.045, -.016, .006, .018], [.27, 1.072, -.008, .006, .036], [.38, 1.118, .028, .004, .018],
    [.42, 1.13, .045, .002]], { n: 2, seg: 6, cima: [0, 1, 0] });
    if (l > 0) { m.cor(0xffc83c, { mat: 'metal' });
    volta(m, 10, 4, (u, v) => { const a = u * PI2, b = v * PI2;
    return [.33 + cos(a) * (.032 + .008 * cos(b)), 1.045 + sen(a) * (.032 + .008 * cos(b)), .03 + .008 * sen(b)]; }); }
    m.usa('olho' + s); olho(m, [.083, 1.048, -.168], [.34, .1, -1], [0, 1, 0], .062, .062,
      { lado: l, branco: 0xffee8a, borda: 0x2a1a30, iris: [0x9a2a10, 0xff9a20], ri: .52, py: -.05, pup: 'fenda', palp: [.52, .5], R: .15, luz: 1 });
      m.usa('cabeca'); P({ contorno: .7 }); liso(m, [[.018, 1.085, -.185, .016], [.075, 1.118, -.185, .024, .02], [.145, 1.115, -.135, .012]],
      { n: 2, seg: 6, cor: () => [.55, .78, .72] }); });
  // tronco barrigudo com colete
  m.usa('peito'); P(); liso(m, [[0, .84, .015, .05], [0, .80, .01, .09, .075], [0, .74, 0, .135, .1], [0, .66, -.01, .135, .115]],
    { seg: 12, cor: (t, s) => mixc([.6, .8, .78], [1, 1, .92], .5 - s * .5) }); m.usa('tronco'); P();
    ovo(m, 0, .575, -.02, .145, .13, .14, { seg: 12, cor: n => mixc([.55, .76, .74], [1, 1, .86], .45 - n[2] * .5) });
  const couro = tipo === 'xama' ? 0x7a4a86 : tipo === 'arqueiro' ? 0x3e7a5a : 0x9a5a38; m.usa('peito').cor(couro);
    volta(m, 16, 4, (u, v) => { const a = -u * PI2 - Math.PI / 2, ab = smooth(.0, .55, abs(angDif(a, -Math.PI / 2))), y = lerp(.61, .815, v),
    r = lerp(.158, .1, v * v); return [cos(a) * r * 1.05, y - (1 - ab) * .0, sen(a) * r * .88 - .004 + (1 - ab) * .03]; },
    { cor: (u, v) => mixc(escuro(couro, .6), claro(couro, .2), v * .8 + .2 * abs(sen(u * 9))) });
  m.usa('quadril').cor(0x5a3524); volta(m, 14, 2, (u, v) => { const a = -u * PI2; return [cos(a) * .148, .445 + v * .05, -.012 + sen(a) * .135]; });
    m.cor(0xffc83c, { mat: 'metal' }); m.caixa(0, .47, -.152, .06, .055, .02, .008); m.cor(couro); ovo(m, 0, .43, -.005, .13, .07, .12, { seg: 10 });
  m.usa('saia').cor(tipo === 'xama' ? 0xc8a04a : 0xb84a3a);
    folha(m, 3, 4, (u, v) => [(u - .5) * (.15 - v * .03), .455 - v * .17 + (v === 1 ? abs(((u * 3) % 2) - 1) * .035 : 0), -.145 - sen(v * 2) * .02]);
    m.usa('quadril'); folha(m, 4, 3, (u, v) => [(u - .5) * .2, .455 - v * .15 - (v === 1 ? ((u * 4) % 2) * .03 : 0), .125 + v * .02]);
  // braços e pernas inteiros
  m.dupla((l, s) => { P(); membro(m, ['braco' + s, 'ante' + s, 'mao' + s], [[.155, .755, 0, .05], [.205, .57, .005, .036], [.215, .42, -.01, .036]],
    { cor: (t, k) => mixc([1, 1, .95], [.6, .82, .78], t * .4 + (k > 0 ? .3 : 0)) }); m.usa('mao' + s); P();
    mao(m, .215, .415, -.01, .082, l, { n: 3, garra: 0x4a3a30 }); m.usa('ante' + s).cor(0xe8d8b8);
    for (const y of [.50, .47, .445]) volta(m, 8, 1, (u, v) => { const a = -u * PI2;
    return [.212 + cos(a) * .044, y + v * .022 + cos(a) * .006, -.006 + sen(a) * .044]; });
    P(); membro(m, ['coxa' + s, 'canela' + s, 'pe' + s], [[.085, .42, 0, .068], [.09, .25, -.012, .046], [.09, .075, .012, .034]],
      { cor: (t, k) => mixc([1, 1, .95], [.55, .78, .76], t * .5 + (k > 0 ? .25 : 0)) }); m.usa('pe' + s); P();
      ovo(m, .092, .035, -.045, .052, .036, .095, { seg: 9, cor: n => mixc([.5, .74, .72], [1, 1, .92], .5 + n[1] * .5) });
      for (const x of [-.032, .002, .036]) { P(); ovo(m, .092 + x, .026, -.132, .02, .022, .028, { seg: 6 }); m.cor(0x4a3a30, { contorno: .4 });
      m.mecha([.092 + x, .03, -.15], [.092 + x, .03, -.17], [.092 + x, .012, -.185], .012, .01, { n: 2, seg: 4 }); } });
  // lenço
  const lc = tipo === 'xama' ? 0xffb040 : tipo === 'arqueiro' ? 0xf0d070 : 0xe04848; m.usa('peito').cor(lc);
    volta(m, 14, 4, (u, v) => { const a = -u * PI2, b = v * PI2; return [cos(a) * (.102 + .034 * cos(b)), .815 + .032 * sen(b) - .02 * sen(-a) * -1,
    .0 + sen(a) * (.092 + .034 * cos(b))]; }); m.usa('lenco').cor(lc);
    for (const [x, z] of [[.03, .3], [-.04, .26]]) folha(m, 2, 5,
    (u, v) => [x + (u - .5) * (.05 + v * .06), .80 - v * .2, .11 + v * z * .8 + (v === 1 ? (u - .5) * .05 : 0)]);
  if (tipo === 'lutador') {
    m.usa('bracoD').cor(0xb8c4d6, { mat: 'metal' }); ovo(m, .185, .765, 0, .085, .062, .085,
      { seg: 10, def: n => { if (n[1] < -.1) n[1] = -.1; return n; } }); m.cor(0xfff3d6);
      m.mecha([.21, .81, 0], [.25, .86, 0], [.25, .92, -.01], .02, .018, { n: 3, seg: 5 });
    m.usa('arma').cor(0x7a4a30); liso(m, [[.215, .355, .09, .016], [.215, .355, -.13, .015]], { n: 1, seg: 6 });
      m.em({ p: [.215, .355, -.12], r: [0, Math.PI / 2, 0] }, () => { m.cor(0xb8c4d8, { mat: 'metal' });
      m.extruda([[0, -.03], [.06, -.045], [.3, -.075], [.42, -.03], [.4, .05], [.33, .062], [.30, .035], [.26, .066], [.1, .055], [0, .03]], .022, 0,
      0, 0, { chanfro: .014 }); }); m.cor(0x8a5a3a); m.caixa(.215, .355, -.125, .05, .08, .03, .01);
    m.usa('cabeca').cor(0xb8804a, { mat: 'metal' }); volta(m, 16, 5,
      (u, v) => { const a = -u * PI2, b = v * Math.PI / 2 * .98;
      return [cos(a) * .212 * cos(b) * (1 + .02 * cos(a * 3)), 1.10 + .13 * sen(b), .012 + sen(a) * .198 * cos(b)]; },
      { cor: (u, v) => mixc(0x8a5030, 0xffcf80, v) }); m.cor(0x8a5030, { mat: 'metal' });
      volta(m, 16, 3, (u, v) => { const a = -u * PI2, b = v * PI2;
      return [cos(a) * (.216 + .014 * cos(b)), 1.10 + .014 * sen(b), .012 + sen(a) * (.202 + .014 * cos(b))]; }); m.cor(0xfff3d6);
      m.mecha([0, 1.22, 0], [0, 1.31, -.02], [0, 1.36, .05], .026, .024, { n: 4, seg: 6 });
  }
  if (tipo === 'arqueiro') {
    m.usa('cabeca').cor(0x2f7a5a); volta(m, 16, 7, (u, v) => { const a = -u * PI2, b = v * Math.PI / 2, tr = Math.max(0, sen(a)), pt = Math.pow(v, 3);
      return [cos(a) * .225 * cos(b), 1.05 + .2 * sen(b) - (sen(a) < 0 ? 0 : .09 * (1 - v)) + pt * .03,
      .02 + sen(a) * .212 * cos(b) + pt * .14 + tr * .02]; }, { cor: (u, v) => mixc(0x1f5a4a, 0x62b878, v) }); m.cor(0xff6a50);
      liso(m, [[.12, 1.2, .02, .012], [.19, 1.33, .06, .03, .006], [.2, 1.45, .14, .003]], { seg: 5, cima: [0, 0, 1] });
    m.usa('armaE'); m.cor(0x8a5a34); liso(m, [[-.215, .355 + .33, .06, .008], [-.215, .355 + .2, -.05, .017], [-.215, .355, -.03, .02],
      [-.215, .355 - .2, -.05, .017], [-.215, .355 - .33, .06, .008]], { n: 3, seg: 6 }); m.cor(0xf6f0dc, { contorno: 0 });
      liso(m, [[-.215, .355 + .33, .06, .004], [-.215, .355 - .33, .06, .004]], { n: 1, seg: 4 });
    m.usa('peito').cor(0x8a4a30); liso(m, [[.12, .86, .13, .042], [-.02, .62, .15, .036]], { n: 1, seg: 8, bola: [0, 1] });
      for (const x of [0, .03, -.025]) { m.cor(0xffe0a0); liso(m, [[.12 + x, .86, .13, .006], [.155 + x, .93, .125, .006]], { n: 1, seg: 4 });
      m.cor(0xff6a50); m.mecha([.145 + x, .91, .125], [.16 + x, .94, .125], [.175 + x, .97, .12], .018, .005, { n: 3, seg: 4 }); }
  }
  if (tipo === 'xama') {
    m.usa('cabeca').cor(0xfff0d0); volta(m, 14, 6, (u, v) => { const a = -u * PI2, b = v * Math.PI / 2;
      return [cos(a) * .2 * cos(b), 1.10 + .16 * sen(b), .0 + sen(a) * .2 * cos(b)]; }, { cor: (u, v) => mixc(0xd0b088, 0xfff4dc, v) });
      m.dupla(() => { m.cor(0xd8c098).mecha([.14, 1.17, 0], [.3, 1.24, .0], [.27, 1.42, -.05], .045, .04, { n: 6 }); m.cor(0x2a1030, { contorno: 0 });
      disco(m, [.07, 1.17, -.168], [.3, .45, -1], [0, 1, 0], .035, .042, { R: .2 }); });
    for (const [i, c] of [[-2, 0xff5a50], [-1, 0xffb040], [0, 0x4ad0a0], [1, 0xffb040], [2, 0xff5a50]]) { m.cor(c);
      liso(m, [[i * .045, 1.2, .1, .01, .006], [i * .08, 1.36, .13, .034, .006], [i * .11, 1.5 - abs(i) * .04, .2, .004]],
      { seg: 5, cor: t => mixc(escuro(c, .4), claro(c, .4), t) }); }
    m.usa('arma').cor(0x7a5236); liso(m, [[.215, -.02, 0, .017], [.22, .3, .006, .02], [.21, .7, -.006, .019], [.215, 1.02, 0, .024]], { seg: 6 });
      for (const l of [1, -1]) m.mecha([.215, .98, 0], [.215 + .15 * l, 1.03, 0], [.215 + .09 * l, 1.2, 0], .026, .022, { n: 5, seg: 5 });
      m.cor(0x8affc0, { mat: 'energia', contorno: 0 }); rocha(m, .215, 1.115, 0, .05, .065, .05, 4,
      { q: 1.1, seg: 6, nv: 4, cor: n => mixc(0x2ad08a, 0xd8ffe8, .5 + n[1] * .5) }); m.cor(0xe04848);
      folha(m, 2, 3, (u, v) => [.215 + .02 + v * .12, .95 - u * .05 - v * .1, .01 + v * .03]);
  }
  return acaba(m, 0, .3);
}
for (const k of ['lutador', 'arqueiro', 'xama']) Reg.modelo['goblin_' + k] = () => corpoGoblin(k);
function animaGoblin(e, p, t) {
  const a = vivo(e, t), g = golpe(e), T = e.def.modelo.slice(7), r = sen(t * 3 + a.s);
    andaGente(p, e, a, t, { passo: 5.4, amp: .75, curva: .24, peso: .05, abre: .3, frente: .12, cot: .45, balanco: 2, tam: .6, vr: 2.8,
    joelho: .18 }); p.soma('cabeca', 0, 0, sen(t * .9 + a.s) * .1);
  p.r('arma', .35 + g.A * .2, 0, 0); if (T === 'arqueiro') { p.r('bracoE', .35, 0, -.25); p.r('armaE', 0, 0, 0); if (g.on) gesto(p, 'arco', g.A, g.I);
    if (g.on) p.r('armaE', -1.35 * Math.max(g.A, g.I * .8), 0, 0);
    } else if (T === 'xama') { p.r('bracoD', .75, 0, .25).r('anteD', .5).r('arma', -1.25);
    if (g.on) { gesto(p, 'cajado', g.A, g.I); p.r('arma', -1.25 - 1.1 * g.A + .4 * g.I, 0, 0);
    } } else if (g.on) { gesto(p, g.n === 'pulo' ? 'talho' : g.n === 'giro' ? 'gira' : 'talho', g.A, g.I);
    if (g.n === 'pulo') p.t('raiz', 0, sen(g.D * Math.PI) * .5 - g.A * .08, 0); }
  p.r('queixo', -.05 - g.A * .15 - g.I * .4 - a.dor * .4 - (a.w > .5 ? .08 : 0) + r * .02);
    for (const [S, l] of [['D', 1], ['E', -1]]) { p.r('orelha' + S, 0, l * mola(a, 'or' + S, -a.w * .3 - a.c * .4 + g.A * .4, 120, 7),
    l * (mola(a, 'oz' + S, a.dor * -.8 + r * .06 + g.I * .3, 120, 7))); p.s('olho' + S, 1, pisca(t, a.s) * (1 - a.dor * .6), 1); }
  p.r('lenco', mola(a, 'l', -.1 + a.w * .5 + a.c * .5 + g.I * .4, 60, 6) + r * .05, 0, a.giro * .1).r('saia',
    mola(a, 's', a.w * .25 + .05, 80, 7) + sen(e.andou * 5.4) * .15 * a.w, 0, 0); dor(p, a, 1.3); tomba(p, e, { alt: .6 });
    aviso(e, g, [1, .35, .2], t);
}
const extraGoblin = (e, R, cam, G, p) => { const g = golpe(e), T = e.def.modelo.slice(7);
  estrela(e, R, g, p.ponto(T === 'arqueiro' ? 'armaE' : 'arma', T === 'xama' ? [.215, 1.12, 0] : T === 'arqueiro' ? [-.215, .355, -.1] : [.215, .36,
  -.5]), .45, T === 'xama' ? [.5, 1, .75] : [1, .9, .7]); };
const PELES_GOB = [0x8fd05c, 0x6cc478, 0xa8cc50, 0x5fb894, 0xc0c458],
  NASCE_GOB = { dims: ['auren'], biomas: ['campos', 'outono', 'canion', 'lume', 'cerejeiras'], dia: 1, noite: 1, peso: 6, grupo: [2, 4], max: 8 };
const baseGob = { nome: 'Goblin', som: 'goblin', w: .3, h: 1.2, vel: 3.4, def: 1, elem: 'terra', fraco: { fogo: 1.25 }, tMorte: 1, anima: animaGoblin,
  extra: extraGoblin, inicia(e) { e.pal = [0, PELES_GOB[(e.id || 0) % PELES_GOB.length]];
  if (e.tipo === 'goblin' && e.def === Reg.bicho.goblin && !e.fixo) { const s = e.var || (Math.random() < .55 ? 'lutador' : Math.random() < .65 ? 'arqueiro' : 'xama');
  if (s !== 'lutador') vira(e, 'goblin_' + s); } } };
bicho('goblin', { ...baseGob, modelo: 'goblin_lutador', hp: 38, dano: 8, xp: 14, varsFoto: ['lutador', 'arqueiro', 'xama'],
  saque: [['lingote_cobre', .15, 1, 1], ['couro', .3, 1, 1], ['maca', .2, 1, 2], ['espada_ferro', .02, 1, 1]], moedas: [3, 9],
  comp: { tipo: 'perseguidor', visao: 15, medo: .2, bando: 1 }, golpes: [{ nome: 'talho', tipo: 'corpo', alc: 1.7, dano: 8, prep: .42, dur: .16,
  rec: .5, cd: 1.3, raio: 1.6 }, { nome: 'giro', tipo: 'corpo', alc: 1.8, dano: 9, prep: .5, dur: .22, rec: .6, cd: 3, raio: 1.8, arco: 360 },
  { nome: 'pulo', tipo: 'salto', alc: 4.5, min: 2.5, dano: 11, prep: .5, dur: .4, rec: .7, cd: 5, vel: 8 }], nasce: NASCE_GOB });
bicho('goblin_arqueiro', { ...baseGob, nome: 'Goblin arqueiro', modelo: 'goblin_arqueiro', hp: 28, dano: 7, xp: 15,
  saque: [['graveto', .5, 1, 3], ['couro', .25, 1, 1], ['arco_madeira', .03, 1, 1]], moedas: [3, 9],
  comp: { tipo: 'atirador', visao: 20, dist: 9, medo: .3 }, golpes: [{ nome: 'flecha', tipo: 'projetil', alc: 18, dano: 7, prep: .75, dur: .12,
  rec: .5, cd: 2.1, vel: 24, raio: .15, mun: 'flecha' }] });
bicho('goblin_xama', { ...baseGob, nome: 'Goblin xamã', modelo: 'goblin_xama', hp: 34, dano: 10, xp: 24, def: 0, elem: 'fogo',
  fraco: { agua: 1.3, gelo: 1.3 }, saque: [['eter', .06, 1, 1], ['pocao_mana', .25, 1, 1], ['pergaminho', .3, 1, 1], ['cajado_aprendiz', .03, 1, 1]],
  moedas: [6, 14], comp: { tipo: 'atirador', visao: 18, dist: 8, medo: .4, cura: 1 },
  golpes: [{ nome: 'brasa', tipo: 'projetil', alc: 16, dano: 10, prep: .8, dur: .15, rec: .6, cd: 2.4, vel: 13, elem: 'fogo', raio: .35 },
  { nome: 'pilar', tipo: 'area', alc: 12, dano: 13, prep: 1.1, dur: .3, rec: .8, cd: 7, elem: 'fogo', raio: 2, noalvo: 1 }] });

// ================= quatro patas: ossos e galope =================
// a: { y altura do lombo, ex/ez: [frente z, trás z], x largura, ... }. Serve ao lobo e às variantes
function ossosQuatro(m) {
  m.osso('corpo', 'raiz', 0, .62, .05).osso('peito', 'corpo', 0, .66, -.16).osso('pescoco', 'peito', 0, .74, -.36).osso('cabeca', 'pescoco', 0, .94,
    -.56).osso('queixo', 'cabeca', 0, .885, -.62).osso('anca', 'corpo', 0, .64, .24).osso('cauda1', 'anca', 0, .70, .44).osso('cauda2', 'cauda1', 0,
    .72, .62).osso('cauda3', 'cauda2', 0, .74, .80);
  for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('orelha' + s, 'cabeca', .07 * l, 1.04, -.53).osso('olho' + s, 'cabeca', .07 * l, .975,
    -.665).osso('fa' + s, 'peito', .12 * l, .60, -.27).osso('fb' + s, 'fa' + s, .13 * l, .37, -.20).osso('fc' + s, 'fb' + s, .13 * l, .11,
    -.25).osso('ta' + s, 'anca', .11 * l, .60, .30).osso('tb' + s, 'ta' + s, .13 * l, .38, .20).osso('tc' + s, 'tb' + s, .13 * l, .20,
    .42).osso('td' + s, 'tc' + s, .13 * l, .055, .37); return m;
}
// Passo em trote (pares em diagonal) que vira galope quando corre
function andaQuatro(p, e, a, t, o = {}) {
  const f = e.andou * (o.passo || 4.3) * (1 - a.c * .30), w = a.w, c = a.c, A = (.55 + .35 * c) * w, r = sen(t * 2 + a.s), gal = sen(f);
  p.t('corpo', 0, r * .006 + abs(sen(f)) * .035 * w * (1 - c) + (sen(f + .6) * .5 + .5) * .16 * c, 0).r('corpo', -gal * .16 * c, 0, 0).r('peito',
    gal * .22 * c + r * .01, clamp(a.giro * .06, -.25, .25), 0).r('anca', gal * .34 * c, -clamp(a.giro * .06, -.25, .25), 0).s('peito', 1 + r * .02,
    1 + r * .015, 1);
  p.r('pescoco', -.06 - gal * .2 * c - w * .16 + sen(f * 2) * .04 * w, clamp(a.giro * .1, -.35, .35), 0).r('cabeca',
    .08 + gal * .1 * c + w * .1 + r * .02, clamp(a.giro * .08, -.3, .3) + sen(t * .7 + a.s) * .12 * (1 - w), 0);
  for (const [S, d] of [['D', 0], ['E', Math.PI]]) { const ff = f + lerp(d, d * .16, c), ft = f + lerp(d + Math.PI, 1.9 + d * .16, c), sf = sen(ff),
    st = sen(ft), cf = Math.max(0, cos(ff)), ct = Math.max(0, cos(ft));
    p.r('fa' + S, sf * A, 0, 0).r('fb' + S, cf * A * 1.5, 0, 0).r('fc' + S, -cf * A * .9 + sf * A * -.3, 0, 0);
    p.r('ta' + S, st * A, 0, 0).r('tb' + S, -ct * A * 1.0, 0, 0).r('tc' + S, ct * A * 1.1 - st * A * .2, 0, 0).r('td' + S, ct * A * -.5, 0, 0); }
  const cy = mola(a, 'cy', clamp(a.giro * .25, -.8, .8), 60, 6), cx = mola(a, 'cx', w * .35 + c * .3 - gal * .3 * c, 70, 7);
    p.r('cauda1', -.55 + cx + r * .03, cy * .5 + sen(t * 2.3 + a.s) * .1, 0).r('cauda2', .25 + cx * .2, cy * .6 + sen(t * 2.3 + a.s - .7) * .14,
    0).r('cauda3', .3, cy * .7 + sen(t * 2.3 + a.s - 1.4) * .18, 0); return p;
}
// ================= lobo cinzento, sombrio e boreal =================
const LOBOS = { cinza: { dorso: 0x3f4b78, meio: 0x7486b4, claro: 0xe4eaf8, olho: [0xb05a10, 0xffd84a], nariz: 0x2a2440, juba: 0x35406a },
  sombrio: { dorso: 0x231c40, meio: 0x3e2f6a, claro: 0x6c54a0, olho: [0xb00040, 0xff6a8a], nariz: 0x140e24, juba: 0x181230 },
  boreal: { dorso: 0x6fa8e4, meio: 0xc4def8, claro: 0xffffff, olho: [0x1a6ab8, 0x9af4ff], nariz: 0x3a4a78, juba: 0x8fc0f0 } };
function corpoLobo(v) {
  const L = LOBOS[v], m = ossosQuatro(new Malha()), S = o => m.cor(L.meio, { mat: 'cabelo', ...o }),
    pelo = (t, k) => k > -.05 ? mixc(L.meio, L.dorso, smooth(-.05, .42, k)) : mixc(L.claro, L.meio, smooth(-.62, -.25, k));
  let i0 = m.P.length / 3; S(); liso(m, [[0, .64, .47, .085, .10], [0, .64, .33, .135, .145], [0, .635, .10, .12, .125], [0, .63, -.10, .15, .175],
    [0, .655, -.28, .165, .2], [0, .75, -.42, .13, .15], [0, .87, -.51, .105, .12]], { n: 2, seg: 12, cima: [0, 1, 0], cor: pelo });
    veste(m, i0, p => p[2] > .22 ? 'anca' : p[2] > -.06 ? 'corpo' : p[2] > -.40 ? 'peito' : 'pescoco');
  // cabeça: crânio, focinho, mandíbula
  m.usa('cabeca'); S(); ovo(m, 0, .955, -.57, .115, .105, .125, { seg: 12, cor: n => pelo(0, n[1] * .9 + .1) });
    liso(m, [[0, .935, -.62, .088, .066], [0, .92, -.71, .06, .048], [0, .915, -.79, .048, .04], [0, .913, -.825, .04, .034]],
    { n: 2, seg: 10, cima: [0, 1, 0], bola: [0, .8], cor: (t, k) => k > .5 ? mixc(L.meio, L.dorso, smooth(.5, .8, k) * (1 - t * .5)) : L.claro });
  m.cor(L.nariz, { mat: 'olho' }); ovo(m, 0, .934, -.848, .03, .024, .022, { seg: 7 }); m.usa('queixo').cor(L.claro, { mat: 'cabelo' });
    liso(m, [[0, .885, -.62, .062, .03], [0, .872, -.72, .042, .022], [0, .868, -.79, .03, .016]], { n: 2, seg: 8, cima: [0, 1, 0] });
    m.cor(0x8a2a48, { mat: 'pele', contorno: 0 }); liso(m, [[0, .895, -.64, .035, .008], [0, .89, -.76, .026, .006]],
    { n: 1, seg: 6, cima: [0, 1, 0] });
  for (const l of [1, -1]) { m.usa('cabeca').cor(0xffffff, { contorno: .4 });
    m.mecha([.032 * l, .892, -.80], [.034 * l, .875, -.808], [.03 * l, .85, -.80], .010, .010, { n: 3, seg: 4 });
    m.mecha([.042 * l, .895, -.74], [.044 * l, .885, -.74], [.042 * l, .872, -.735], .009, .009, { n: 2, seg: 4 }); m.usa('queixo');
    m.mecha([.027 * l, .878, -.78], [.028 * l, .9, -.785], [.026 * l, .918, -.78], .009, .009, { n: 2, seg: 4 }); }
  m.dupla((l, s) => {
    m.usa('orelha' + s); S(); liso(m, [[.065, 1.02, -.52, .052, .022], [.09, 1.11, -.515, .046, .018], [.115, 1.24, -.50, .004]],
      { n: 2, seg: 7, cor: t => mixc(L.meio, L.dorso, t) }); m.cor(mixc(L.claro, 0xff9ab0, .35), { mat: 'cabelo', contorno: 0 });
      liso(m, [[.071, 1.045, -.543, .03, .006], [.091, 1.11, -.535, .026, .006], [.108, 1.19, -.518, .002]], { n: 1, seg: 5 });
    m.usa('olho' + s); olho(m, [.074, .972, -.664], [.66, .24, -1], [.1, 1, .1], .046, .038,
      { lado: l, branco: null, borda: 0x16102a, iris: L.olho, ri: .9, pup: 'fenda', palp: [.5, .55], R: .1, luz: 1, esp: .003 });
    // tufos da bochecha, juba e peito
    m.usa('cabeca'); for (const [y, z, dy, k] of [[.97, -.53, .02, 1], [.92, -.55, -.05, 1.1], [.875, -.57, -.1, .8]]) { S();
      m.mecha([.075, y, z], [.15 * k, y + dy * .4, z + .06], [.18 * k, y + dy - .02, z + .17], .05, .026, { n: 4, seg: 5, cima: [0, 1, 0] }); }
    for (const [x, y, z, dx, dy, dz, k, b] of [[.05, .98, -.47, .06, .08, .2, .075, 'pescoco'], [.09, .92, -.45, .10, .0, .22, .08, 'pescoco'],
      [.11, .82, -.42, .12, -.05, .2, .08, 'pescoco'], [.06, .90, -.36, .06, .09, .24, .08, 'peito'], [.12, .80, -.33, .10, .02, .24, .08, 'peito'],
      [.13, .68, -.36, .08, -.1, .16, .08, 'peito']]) { m.usa(b).cor(y > .85 ? L.juba : L.meio, { mat: 'cabelo' });
      m.mecha([x, y, z], [x + dx * .8, y + dy * .9 + .02, z + dz * .4], [x + dx, y + dy, z + dz], k, k * .5, { n: 4, seg: 5, cima: [0, 1, 0] }); }
    m.usa('peito').cor(L.claro, { mat: 'cabelo' }); m.mecha([.04, .74, -.50], [.06, .62, -.53], [.03, .5, -.44], .06, .035, { n: 4, seg: 5 });
      m.mecha([.09, .68, -.44], [.12, .56, -.44], [.09, .47, -.36], .05, .03, { n: 4, seg: 5 });
    // pernas
    S(); membro(m, ['fa' + s, 'fb' + s, 'fc' + s], [[.115, .62, -.27, .085, .10], [.13, .37, -.20, .046, .052], [.13, .11, -.25, .036, .036],
      [.13, .05, -.27, .034]], { cor: t => mixc(L.meio, L.claro, smooth(.35, .7, t)), bar: [1.05, .82, 1] });
      m.mecha([.13, .40, -.17], [.135, .36, -.10], [.13, .27, -.09], .04, .025, { n: 3, seg: 5 }); m.usa('fc' + s).cor(L.claro, { mat: 'cabelo' });
      ovo(m, .13, .038, -.295, .048, .038, .068, { seg: 8 });
    S(); membro(m, ['ta' + s, 'tb' + s, 'tc' + s, 'td' + s], [[.10, .62, .31, .10, .13], [.13, .38, .20, .06, .07], [.13, .20, .42, .034, .036],
      [.13, .06, .37, .034]], { cor: t => mixc(L.meio, L.claro, smooth(.5, .8, t)), bar: [1.02, .75, 1] });
      m.usa('td' + s).cor(L.claro, { mat: 'cabelo' }); ovo(m, .13, .038, .33, .046, .038, .066, { seg: 8 });
    for (const [b, z] of [['fc', -.355], ['td', .27]]) { m.usa(b + s).cor(L.nariz, { contorno: .4 });
      for (const x of [-.025, .003, .03]) m.mecha([.13 + x, .035, z], [.13 + x, .035, z - .022], [.13 + x, .012, z - .032], .01, .009,
      { n: 2, seg: 4 }); }
  });
  // crina no lombo e cauda cheia
  for (let i = 0; i < 7; i++) { const z = -.34 + i * .115, y = .845 - Math.max(0, i - 0) * .012;
    m.usa(z > .22 ? 'anca' : z > -.06 ? 'corpo' : 'peito').cor(L.juba, { mat: 'cabelo' });
    m.mecha([0, y - .06, z], [0, y + .05 - i * .003, z + .07], [0, y + .04 - i * .006, z + .19], .05, .06, { n: 4, seg: 5 }); }
  i0 = m.P.length / 3; S(); liso(m, [[0, .70, .42, .045], [0, .72, .55, .085, .08], [0, .73, .72, .115, .105], [0, .75, .88, .085, .08],
    [0, .78, 1.02, .02]], { n: 2, seg: 9, cima: [0, 1, 0], cor: (t, k) => t > .72 ? mixc(L.claro, L.meio, k * .2) : k > .1 ? L.dorso : L.meio });
    for (const [x, y, z] of [[.07, .70, .6], [-.07, .70, .6], [0, .8, .66], [.06, .75, .78], [-.06, .75, .78],
    [0, .66, .74]]) { m.cor(z > .7 ? L.claro : L.juba, { mat: 'cabelo' });
    m.mecha([x * .6, y, z - .06], [x * 1.6, y + (y > .73 ? .05 : -.04), z + .06], [x * 1.3, y + (y > .73 ? .02 : -.02), z + .2], .05, .035,
    { n: 4, seg: 5, cima: [0, 1, 0] }); } corrente(m, i0, ['cauda1', 'cauda2', 'cauda3']);
  if (v === 'boreal') for (const [x, z, h, r, tx, tz] of [[0, -.30, .30, .045, 0, -.3], [.08, -.2, .22, .034, .5, -.3],
    [-.08, -.2, .24, .034, -.5, -.3], [.0, -.08, .24, .04, .1, -.45], [.06, .06, .16, .028, .5, -.5],
    [-.06, .08, .18, .028, -.5, -.5]]) m.usa(z > -.06 ? 'corpo' : 'peito').cor(0xbfefff,
    { emis: .15, mat: 'metal' }).em({ p: [x, .74, z], r: [-tz * -1, 0, -tx] },
    () => { const k = m.P.length / 3; m.torno([[r * .7, 0], [r, h * .65], [.001, h]], 0, 0, 0, 5, { duro: 1 });
    pinta(m, k, (p, n) => mixc(0x4a9cf0, 0xf4feff, .45 + n[1] * .4 + n[0] * .35), 1); });
  return acaba(m, 0, .34);
}
for (const k in LOBOS) Reg.modelo['lobo_' + k] = () => corpoLobo(k);
Reg.modelo.lobo_bruma = () => { const m = ossosQuatro(new Malha());
  const f = (b, x, y, z, dx, dy, dz, r) => { m.usa(b).cor(0x8a50ff, { emis: .2 });
  lingua(m, [x, y, z], [x + dx * .4, y + dy * .7, z + dz * .4], [x + dx, y + dy, z + dz], r, { seg: 7, n: 6 }); };
  for (const l of [1, -1]) { f('pescoco', .07 * l, .88, -.45, .1 * l, .22, .32, .09); f('peito', .1 * l, .8, -.3, .12 * l, .24, .36, .1);
  f('corpo', .07 * l, .72, .0, .07 * l, .26, .34, .09); } f('peito', 0, .84, -.28, 0, .36, .42, .1); f('anca', 0, .74, .24, 0, .26, .34, .09);
  f('cauda2', 0, .75, .7, .02, .16, .5, .11); f('cauda3', 0, .76, .85, -.02, .02, .42, .09); return m; };
function animaLobo(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e); andaQuatro(p, e, a, t); const m = g.n === 'mordida', b = g.n === 'bote', u = g.n === 'uivo';
  if (g.on) { const A = g.A, I = g.I; if (u) { const k = Math.max(A, I); p.soma('corpo', .22 * k, 0, 0); p.soma('pescoco', .75 * k, 0, 0);
    p.soma('cabeca', .55 * k, 0, 0); p.soma('anca', -.3 * k, 0, 0);
    for (const S of ['D', 'E']) { p.soma('ta' + S, .5 * k, 0, 0); p.soma('tb' + S, -.4 * k, 0, 0); } p.t('corpo', 0, -.05 * k, 0);
    } else { p.t('corpo', 0, -.13 * A + (b ? sen(g.D * Math.PI) * .28 : .03 * I), .16 * A - .26 * I);
    p.soma('corpo', -.16 * A + (b ? .35 * (1 - g.D * 1.6) * I : .1 * I), 0, 0); p.soma('pescoco', -.2 * A + .25 * I, m ? .3 * A - .3 * I : 0, 0);
    p.soma('cabeca', .35 * A - .05 * I, 0, m ? .35 * I : 0); for (const S of ['D', 'E']) { p.soma('fa' + S, 1.05 * A + (b ? 1.2 : .3) * I, 0, 0);
    p.soma('fb' + S, -1.8 * A, 0, 0); p.soma('fc' + S, .7 * A, 0, 0); p.soma('ta' + S, .45 * A - (b ? .9 : .4) * I, 0, 0);
    p.soma('tb' + S, -.5 * A + .3 * I, 0, 0); p.soma('tc' + S, .4 * A, 0, 0); } } }
  const rosna = a.at > .1 && !u; p.r('queixo', -(rosna ? .18 + g.A * .55 + (g.D > 0 && g.D < .5 ? .3 : 0) : u ? .55 * Math.max(g.A,
    g.I) : .03 + a.c * .22 + (sen(t * 7 + a.s) * .5 + .5) * .08 * a.c), 0, 0);
    for (const [S, l] of [['D', 1], ['E', -1]]) { const o = mola(a, 'o' + S, -(a.c * .7 + g.A * .9 + a.dor * 1.2), 120, 8);
    p.r('orelha' + S, -o * -1 * .6, 0, l * o * .35); p.s('olho' + S, 1, pisca(t, a.s), 1); }
  if (a.dor > .01) { p.soma('peito', a.dor * .15, a.dor * .3, 0); p.soma('cabeca', -a.dor * .4, a.dor * .3, 0); } if (q) { const k = smooth(0, .5, q);
    p.r('raiz', 0, 0, 1.45 * k).t('raiz', .12 * k, .1 * k, 0); p.soma('pescoco', -.4 * k, 0, 0);
    for (const s of ['fa', 'ta']) for (const S of ['D', 'E']) p.soma(s + S, (s === 'fa' ? .5 : -.5) * k, 0, 0); } aviso(e, g, [1, .35, .2], t);
}
function extraLobo(e, R, cam, G, p, L) { const g = golpe(e), al = (1 - morre01(e)) * e.alfa;
  if (e.def.modelo === 'lobo_sombrio') { const o = { malha: 'lobo_bruma', mats: p.mats, luz: L, sem: e.ph, alfa: al };
  veu(R, { ...o, modo: 'fumaca', cor: [.5, .2, 1, .5], pal: null, amp: .09, esc: .8, alfa: al * .75 });
  veu(R, { ...o, modo: 'chama', amp: .1, esc: .7, cor: [.25, .05, .6, .8], alfa: al * .5 });
  } estrela(e, R, g, p.ponto('cabeca', [0, .93, -.95]), .4, e.def.modelo === 'lobo_boreal' ? [.7, .95, 1] : [1, .8, .7]); }
const baseLobo = { som: 'lobo', w: .5, h: 1.05, tMorte: .9, anima: animaLobo, extra: extraLobo,
  comp: { tipo: 'manada', visao: 18, bando: 1, cerca: 1, medo: 0 }, fraco: { fogo: 1.3 } },
  G_LOBO = (d, el) => [{ nome: 'mordida', tipo: 'corpo', alc: 1.6, dano: d, prep: .34, dur: .14, rec: .4, cd: 1.1, raio: 1.4, elem: el },
  { nome: 'bote', tipo: 'salto', alc: 5.5, min: 2.5, dano: d + 3, prep: .5, dur: .4, rec: .6, cd: 4, vel: 11, elem: el },
  { nome: 'uivo', tipo: 'area', alc: 12, dano: 0, prep: .6, dur: .9, rec: .3, cd: 16, efeito: 'furia', raio: 10 }];
bicho('lobo', { ...baseLobo, nome: 'Lobo cinzento', modelo: 'lobo_cinza', hp: 36, dano: 8, vel: 5.4, def: 1, xp: 14, elem: 'vento',
  saque: [['presa', .55, 1, 2], ['couro', .5, 1, 1], ['carne_crua', .5, 1, 2]], moedas: [0, 2], golpes: G_LOBO(8),
  nasce: { dims: ['auren'], biomas: ['campos', 'outono', 'canion', 'cerejeiras'], dia: 1, noite: 1, peso: 5, grupo: [2, 4], max: 8 },
  inicia(e, G) { if (e.def !== Reg.bicho.lobo || !G || e.var) { if (e.var && e.var !== 'cinza') vira(e, 'lobo_' + e.var); return;
  } const b = biomaEm(G, e.x, e.z); if (b === 'boreal' || b === 'geleiras') vira(e, 'lobo_boreal');
  else if (b === 'umbral' || b === 'pantano') vira(e, 'lobo_sombrio'); }, varsFoto: ['cinza', 'sombrio', 'boreal'] });
bicho('lobo_sombrio', { ...baseLobo, nome: 'Lobo sombrio', modelo: 'lobo_sombrio', hp: 48, dano: 11, vel: 6, def: 2, xp: 22, elem: 'sombra',
  fraco: { luz: 1.7 }, saque: [['presa', .6, 1, 2], ['essencia_sombra', .4, 1, 1]], moedas: [0, 4], golpes: G_LOBO(11, 'sombra'),
  nasce: { dims: ['auren'], biomas: ['umbral', 'pantano', 'lume', 'outono'], noite: 1, peso: 4, grupo: [2, 3], max: 6 } });
bicho('lobo_boreal', { ...baseLobo, nome: 'Lobo boreal', modelo: 'lobo_boreal', escala: 1.12, h: 1.2, hp: 50, dano: 11, vel: 5.8, def: 2, xp: 22,
  elem: 'gelo', fraco: { fogo: 1.7 }, saque: [['presa', .5, 1, 2], ['pele_boreal', .55, 1, 1], ['carne_crua', .5, 1, 2]], moedas: [0, 3],
  golpes: [...G_LOBO(11, 'gelo'), { nome: 'uivo', tipo: 'sopro', alc: 5, dano: 9, prep: .7, dur: .7, rec: .5, cd: 8, elem: 'gelo',
  raio: 4 }].filter((g, i) => i !== 2), nasce: { dims: ['auren'], biomas: ['boreal', 'geleiras'], dia: 1, noite: 1, peso: 6, grupo: [2, 4],
  max: 8 } });

// ================= esqueleto: guerreiro e arqueiro =================
// Uma chama azul no peito segura os ossos; quando ela apaga, tudo desaba.
const J_ESQ = { q: .88, t: .97, p: 1.13, n: 1.38, c: 1.44, ox: .19, oy: 1.33, coy: 1.05, my: .79, cox: .215, mx: .22, cx: .085, jo: .47, to: .08 };
function ossosEsq() { const m = ossosGente(new Malha(), J_ESQ);
  m.osso('queixo', 'cabeca', 0, 1.50, .0).osso('arma', 'maoD', .22, .72, 0).osso('armaE', 'maoE', -.22, .72, 0).osso('capa1', 'peito', 0, 1.36,
  .10).osso('capa2', 'capa1', 0, 1.10, .17).osso('capa3', 'capa2', 0, .84, .2).osso('alma', 'peito', 0, 1.2, 0); return m; }
// osso comprido com cabeça e pé engrossados
const canudo = (m, a, b, r, o = {}) => { const d = v3.menos(b, a), q = t => v3.mais(a, d, t);
  return liso(m, [[...a, r * 1.55], [...q(.14), r * 1.1], [...q(.3), r * .78], [...q(.7), r * .74], [...q(.88), r * 1.05], [...b, r * 1.45]],
  { n: 1, seg: 7, cor: (t, s) => mixc(0xc8b890, 0xfffaea, .55 + s * .2 + (abs(t - .5) < .3 ? .25 : 0)), ...o }); };
function corpoEsq(arq) {
  const m = ossosEsq(), O = o => m.cor(0xf6ecd2, o), osT = n => mixc(0xa89478, 0xfffaea, .55 + n[1] * .4 - n[2] * .15);
  m.usa('cabeca'); O(); ovo(m, 0, 1.625, .005, .135, .135, .15, { seg: 14,
    def: n => { if (n[1] < -.35) { n[0] *= .82; n[2] *= n[2] < 0 ? .95 : .8; } return n; }, cor: osT });
    liso(m, [[0, 1.555, -.085, .085, .06], [0, 1.515, -.10, .072, .05]], { n: 1, seg: 10, cor: () => rgb(0xf0e4c6) });
    for (const l of [1, -1]) liso(m, [[.055 * l, 1.565, -.13, .02], [.1 * l, 1.57, -.095, .024], [.125 * l, 1.58, -.02, .016]],
    { n: 1, seg: 6, cor: () => rgb(0xeadcba) });
  for (const l of [1, -1]) { m.cor(0x1a1030, { mat: 'chapado', contorno: 0 });
    disco(m, [.056 * l, 1.61, -.136], [.32 * l, -.02, -1], [0, 1, 0], .043, .048,
    { R: .16, f: a => [cos(a) * (1 + .12 * sen(a) * -1), Math.min(sen(a), .72 - cos(a) * l * .35)] });
    m.cor(0x4ae0ff, { mat: 'chapado', emis: .5, contorno: 0 }); disco(m, [.054 * l, 1.604, -.145], [.3 * l, 0, -1], [0, 1, 0], .021, .021,
    { cor: (x, y) => mixc(0xe8ffff, 0x28a8ff, Math.hypot(x, y)) }); }
  m.cor(0x1a1030, { mat: 'chapado', contorno: 0 }); disco(m, [0, 1.555, -.150], [0, -.05, -1], [0, 1, 0], .02, .026,
    { seg: 8, f: a => [cos(a) * (sen(a) > 0 ? .45 : 1), sen(a)] }); m.cor(0x8a7458, { contorno: 0 });
    liso(m, [[-.04, 1.755, -.04, .005], [-.055, 1.71, -.09, .005], [-.03, 1.68, -.122, .004], [-.05, 1.655, -.133, .003]], { n: 1, seg: 4 });
  m.cor(0xfffdf4, { contorno: .4 }); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .02;
    ovo(m, x, 1.488, -.146 + x * x * 7, .0095, .016, .008, { seg: 5, nv: 4 }); } m.usa('queixo'); O();
    liso(m, [[-.092, 1.52, .0, .015, .02], [-.08, 1.462, -.075, .02, .018], [0, 1.44, -.132, .026, .02], [.08, 1.462, -.075, .02, .018],
    [.092, 1.52, 0, .015, .02]], { n: 2, seg: 7, cor: () => rgb(0xeadcba) }); m.cor(0xfffdf4, { contorno: .4 });
    for (let i = 0; i < 5; i++) { const x = (i - 2) * .021; ovo(m, x, 1.468, -.145 + x * x * 7, .009, .014, .008, { seg: 5, nv: 4 }); }
  // coluna, costelas e bacia
  O(); for (const [y, b] of [[1.41, 'pescoco'], [1.365, 'pescoco'], [1.30, 'peito'], [1.23, 'peito'], [1.16, 'peito'], [1.10, 'tronco'],
    [1.04, 'tronco'], [.98, 'tronco']]) { m.usa(b); ovo(m, 0, y, .055, .032, .027, .034, { seg: 7, nv: 4, cor: osT }); }
  m.usa('peito'); O(); liso(m, [[0, 1.33, -.105, .024, .014], [0, 1.24, -.125, .028, .014], [0, 1.15, -.115, .014, .01]], { n: 1, seg: 6 });
    [[1.325, .115, .1], [1.265, .15, .12], [1.20, .155, .122], [1.14, .14, .11]].forEach(([y, w, d],
    i) => { for (const l of [1, -1]) liso(m, [[.02 * l, y + .015, .07, .015], [w * .85 * l, y + .02, .06, .016],
    [w * 1.05 * l, y - .015, -.015, .017], [w * .72 * l, y - .035, -d * .85, .016], [.018 * l, y - .02 + i * .008, -d, .013]],
    { n: 1, seg: 5, cor: (t, s) => mixc(0xb8a680, 0xfffaea, .6 + s * .3) }); });
  for (const l of [1, -1]) { liso(m, [[.02 * l, 1.345, -.08, .014], [.1 * l, 1.355, -.06, .015], [.175 * l, 1.345, -.01, .018]], { n: 1, seg: 6 });
    liso(m, [[.07 * l, 1.33, .085, .05, .012], [.09 * l, 1.24, .095, .035, .011], [.075 * l, 1.18, .09, .008]], { n: 1, seg: 6 }); }
  m.usa('quadril'); O(); for (const l of [1, -1]) liso(m, [[.015 * l, .90, .05, .035, .03], [.09 * l, .955, .03, .05, .022],
    [.12 * l, .92, -.02, .04, .022], [.06 * l, .86, -.05, .02], [.01 * l, .845, -.06, .016]],
    { n: 2, seg: 7, cor: (t, s) => mixc(0xb8a680, 0xfffaea, .6 + s * .3) });
  m.dupla((l, s) => { m.usa('braco' + s); O(); canudo(m, [.19, 1.325, 0], [.215, 1.065, .005], .022); m.usa('ante' + s); O();
    canudo(m, [.203, 1.04, 0], [.212, .815, -.006], .014); canudo(m, [.226, 1.035, .004], [.23, .82, -.004], .013); m.usa('mao' + s); O();
    mao(m, .22, .81, -.004, .085, l, { n: 4 }); m.usa('coxa' + s); O(); canudo(m, [.085, .86, 0], [.09, .49, -.008], .027); m.usa('canela' + s); O();
    canudo(m, [.088, .455, -.004], [.09, .1, .012], .022); m.usa('pe' + s); O();
    liso(m, [[.09, .06, .05, .026], [.092, .045, -.03, .034, .024], [.095, .028, -.12, .036, .016]], { n: 1, seg: 7 });
    for (const x of [-.026, 0, .026]) liso(m, [[.095 + x, .024, -.11, .013], [.096 + x * 1.2, .018, -.165, .01]], { n: 1, seg: 5 }); });
  m.usa('alma').cor(0x7af0ff, { mat: 'energia', contorno: 0 }); ovo(m, 0, 1.2, -.01, .045, .055, .045,
    { seg: 8, cor: n => mixc(0x2a9aff, 0xe8ffff, .5 - n[1] * .4) });
  // farrapos: capa em três ossos, saiote, capuz ou elmo
  const pn = arq ? 0x2f7f86 : 0xa8323e; const i0 = m.P.length / 3; m.usa('capa1').cor(pn);
    folha(m, 8, 9, (u, v) => { const x = (u - .5) * 2, rasga = v > .99 ? abs(((u * 8) % 2) - 1) * .12 : 0;
    return [x * (.17 + v * .12), 1.385 - v * .78 + rasga + (1 - abs(x)) * .0,
    .10 + smooth(0, .3, v) * .06 + v * .06 + cos(x * 7) * .012 * v - abs(x) * .05 * (1 - v)]; },
    { cor: (u, v) => mixc(claro(pn, .12), escuro(pn, .75), v * .8 + .25 * abs(sen(u * 12))) }); corrente(m, i0, ['capa1', 'capa2', 'capa3']);
  m.usa('peito').cor(pn); volta(m, 16, 5, (u, v) => { const a = -u * PI2, b = v * PI2;
    return [cos(a) * (.125 + .05 * cos(b)), 1.375 + .036 * sen(b) - Math.max(0, -sen(a)) * .035, .01 + sen(a) * (.115 + .05 * cos(b))]; },
    { cor: (u, v) => mixc(escuro(pn, .5), claro(pn, .2), .5 + sen(v * PI2) * .4 + sen(u * 40) * .1) });
  m.usa('quadril').cor(0x5a3a2c); volta(m, 14, 2, (u, v) => { const a = -u * PI2; return [cos(a) * .135, .92 + v * .05, sen(a) * .1]; }); m.cor(pn);
    folha(m, 4, 4, (u, v) => [(u - .5) * (.17 + v * .04), .93 - v * .3 + (v > .99 ? abs(((u * 4) % 2) - 1) * .07 : 0), -.105 - sen(v * 2) * .025],
    { cor: (u, v) => mixc(claro(pn, .1), escuro(pn, .7), v) });
  if (!arq) {
    m.usa('cabeca').cor(0x9aa8c0, { mat: 'metal' }); volta(m, 16, 5,
      (u, v) => { const a = -u * PI2, b = v * Math.PI / 2 * .99, q = sen(a) < -.2 ? 0 : .05;
      return [cos(a) * .15 * cos(b), 1.655 - q * (1 - v) + .125 * sen(b), .008 + sen(a) * .165 * cos(b)]; },
      { cor: (u, v) => mixc(0x5a6484, 0xd8e2f0, v * .8 + .2 * cos(u * PI2 * 2)) }); m.cor(0xd8a03c, { mat: 'metal' });
      volta(m, 16, 3, (u, v) => { const a = -u * PI2, b = v * PI2, q = sen(a) < -.2 ? 0 : .05;
      return [cos(a) * (.152 + .012 * cos(b)), 1.655 - q + .012 * sen(b), .008 + sen(a) * (.167 + .012 * cos(b))]; });
      liso(m, [[0, 1.67, -.17, .012, .012], [0, 1.78, -.10, .014, .02], [0, 1.80, .04, .014, .02], [0, 1.72, .16, .01]], { n: 2, seg: 6 });
      for (let i = 0; i < 6; i++) { m.cor(mixc(0xc83848, 0xff8a6a, i / 6));
      m.mecha([0, 1.79 - abs(i - 2) * .006, -.07 + i * .035], [0, 1.9, -.05 + i * .06], [0, 1.88 - i * .02, .08 + i * .06], .03, .05,
      { n: 4, seg: 5 }); }
    m.usa('bracoD').cor(0x9aa8c0, { mat: 'metal' }); for (const [y, r] of [[1.35, .085], [1.30, .078]]) ovo(m, .205, y, 0, r, .05, r * 1.05,
      { seg: 10, nv: 5, def: n => { if (n[1] < -.2) n[1] = -.2; return n; }, cor: n => mixc(0x5a6484, 0xe0e8f4, .4 + n[1] * .6) });
    m.usa('arma').cor(0x4a3040); liso(m, [[.22, .72, .1, .016], [.22, .72, -.07, .015]], { n: 1, seg: 6 }); m.cor(0xd8a03c, { mat: 'metal' });
      ovo(m, .22, .72, .115, .024, .024, .02, { seg: 6 }); liso(m, [[.22, .62, -.085, .012, .018], [.22, .72, -.075, .016, .022],
      [.22, .82, -.085, .012, .018]], { n: 2, seg: 6 }); m.em({ p: [.22, .72, -.09], r: [0, Math.PI / 2, 0] },
      () => { m.cor(0xc4cee0, { mat: 'metal' }); m.extruda([[0, -.036], [.3, -.034], [.34, -.02], [.38, -.034], [.62, -.028], [.75, 0], [.62, .03],
      [.52, .032], [.49, .018], [.45, .034], [0, .036]], .02, 0, 0, 0, { chanfro: .013 }); m.cor(0x8a6a5a, { contorno: 0 });
      m.extruda([[.03, -.006], [.6, -.004], [.6, .004], [.03, .006]], .023); });
    m.usa('armaE'); m.em({ p: [-.262, .80, -.02], r: [0, Math.PI / 2 + .1, 0] },
      () => { m.cor(0x8a5a3c); const c = []; for (let i = 0; i < 18;
      i++) { const a = i / 18 * PI2, r = i === 4 || i === 5 ? .14 : i === 11 ? .19 : .235; c.push([cos(a) * r, sen(a) * r]);
      } m.extruda(c, .03, 0, 0, 0); m.cor(0x9aa8c0, { mat: 'metal' });
      for (let i = 0; i < 18; i++) { if ([3, 4, 5].includes(i)) continue; const a = i / 18 * PI2, b = (i + 1) / 18 * PI2;
      liso(m, [[cos(a) * .235, sen(a) * .235, 0, .02], [cos(b) * .235, sen(b) * .235, 0, .02]], { n: 1, seg: 5, bola: [0, 0] });
      } m.cor(0xd8a03c, { mat: 'metal' }); ovo(m, 0, 0, .02, .07, .07, .05, { seg: 10 }); ovo(m, 0, 0, -.02, .05, .05, .02, { seg: 8 }); });
  } else {
    m.usa('cabeca').cor(pn); volta(m, 16, 8, (u, v) => { const a = -u * PI2, b = v * Math.PI / 2, fr = Math.max(0, -sen(a)), tr = Math.max(0, sen(a)),
      pt = v * v * v; return [cos(a) * .172 * Math.pow(Math.max(0, cos(b)), .8), 1.60 + .20 * sen(b) - (1 - fr) * (1 - v) * .16 + pt * .03,
      .02 + sen(a) * (.175 + tr * .02) * Math.pow(Math.max(0, cos(b)), .8) + pt * .13 - fr * (1 - v) * .0]; },
      { cor: (u, v) => mixc(escuro(pn, .65), claro(pn, .15), v * .7 + .3 * sen(u * Math.PI)) });
    m.usa('armaE').cor(0xf0e4c6); liso(m, [[-.22, .72 + .52, .12, .008], [-.22, .72 + .36, -.04, .018], [-.22, .72 + .14, -.055, .024],
      [-.22, .72, -.02, .02], [-.22, .72 - .14, -.055, .024], [-.22, .72 - .36, -.04, .018], [-.22, .72 - .52, .12, .008]],
      { n: 2, seg: 6, cor: t => mixc(0xfffaea, 0xb8a078, abs(sen(t * 14)) * .6) }); m.cor(0xbff4ff, { mat: 'energia', contorno: 0 });
      liso(m, [[-.22, .72 + .52, .12, .004], [-.22, .72 - .52, .12, .004]], { n: 1, seg: 4 }); m.usa('peito').cor(0x6a4230);
      liso(m, [[.13, 1.43, .19, .05], [-.06, 1.12, .2, .042]], { n: 1, seg: 8, bola: [0, 1] });
      for (const x of [0, .035, -.03]) { m.cor(0xe8dcc0); liso(m, [[.13 + x, 1.43, .19, .006], [.17 + x, 1.52, .185, .006]], { n: 1, seg: 4 });
      m.cor(0x4ae0ff); m.mecha([.16 + x, 1.49, .185], [.18 + x, 1.53, .185], [.2 + x, 1.57, .18], .02, .005, { n: 3, seg: 4 }); }
  }
  return acaba(m, 0, .34);
}
Reg.modelo.esqueleto = () => corpoEsq(0); Reg.modelo.esqueleto_arqueiro = () => corpoEsq(1);
Reg.modelo.esqueleto_alma = () => { const m = ossosEsq().usa('alma').cor(0x3ab8ff, { emis: .3 });
  lingua(m, [0, 1.13, -.01], [.02, 1.25, 0], [-.01, 1.42, .02], .085, { seg: 8 }); m.usa('cabeca');
  for (const l of [1, -1]) lingua(m, [.056 * l, 1.60, -.14], [.075 * l, 1.64, -.15], [.12 * l, 1.71, -.11], .02, { seg: 6 }); return m; };
function animaEsq(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), arq = e.def.modelo === 'esqueleto_arqueiro', r = sen(t * 1.7 + a.s),
    tq = sen(t * 23 + a.s * 9) * (a.w * .025 + .008); andaGente(p, e, a, t,
    { passo: 3.3, amp: .55, curva: .1, peso: .045, abre: .14, cot: arq ? .3 : .4, balanco: 1.6, joelho: .06 });
    p.soma('cabeca', 0, 0, sen(t * .8 + a.s) * .09 + tq); p.r('arma', .5 + g.A * .3);
    p.r('queixo', -.04 - a.w * .05 * abs(sen(t * 9)) - g.I * .35 - g.A * .15 - a.dor * .5);
  if (arq) { p.r('bracoE', .4, 0, -.15); if (g.on) { gesto(p, 'arco', g.A, g.I); p.r('armaE', -1.45 * Math.max(g.A, g.I * .8) * .72, 0, 0);
    } } else { p.r('bracoE', .75, .25, -.12).r('anteE', .75, 0, 0);
    if (g.on) gesto(p, g.n === 'varrida' ? 'gira' : g.n === 'escudada' ? 'corre' : 'talho', g.A, g.I);
    if (g.n === 'escudada') { p.soma('bracoE', 1.0 * g.I - .3 * g.A, 0, 0); p.t('raiz', 0, 0, -.25 * g.I); } }
  const cx = mola(a, 'c', -a.w * .4 - a.c * .5 - g.I * .4 + g.A * .2, 50, 5);
    p.r('capa1', cx * .6 - .02 + r * .02, 0, a.giro * -.05).r('capa2', cx * .5 + sen(t * 2.4 + a.s) * .05, 0, 0).r('capa3',
    cx * .4 + sen(t * 2.4 + a.s - .9) * .08, 0, 0); p.s('alma', (1 + sen(t * 6 + a.s) * .1 + g.A * .4) * (1 - smooth(0, .25, q))); dor(p, a, 1.2);
  if (q) { const k = smooth(.05, .5, q), pu = abs(sen(clamp((q - .4) / .35, 0, 1) * Math.PI)) * .12;
    p.t('quadril', 0, -.78 * k, 0).r('quadril', .9 * k, .4 * k, .5 * k); p.t('peito', .12 * k, -.06 * k, -.1 * k).r('peito', -.5 * k, .6 * k, .5 * k);
    p.t('cabeca', -.35 * k, (-.42 + pu) * k, -.45 * k).r('cabeca', 2.4 * k, 1.2 * k, .6 * k);
    for (const [S, l] of [['D', 1], ['E', -1]]) { p.soma('braco' + S, .3 * k, 0, l * .35 * k); p.t('braco' + S, l * .08 * k, -.15 * k, .40 * k);
    p.soma('coxa' + S, .9 * k, 0, l * .9 * k); p.soma('canela' + S, -.7 * k, 0, 0); p.t('canela' + S, l * .08 * k, 0, 0); } } aviso(e, g,
    [1, .4, .25], t);
}
function extraEsq(e, R, cam, G, p, L) { const g = golpe(e), q = morre01(e), arq = e.def.modelo === 'esqueleto_arqueiro';
  veu(R, { malha: 'esqueleto_alma', mats: p.mats, modo: 'chama', luz: L, sem: e.ph, amp: .05, esc: .38, cor: [.1, .25, 1, .7],
  alfa: e.alfa * (1 - smooth(0, .3, q)) }); estrela(e, R, g, arq ? p.ponto('armaE', [-.22, .72, -.1]) : p.ponto('arma', [.22, .72, -.8]), .55,
  [.7, .95, 1]); }
const baseEsq = { som: 'esqueleto', w: .32, h: 1.8, def: 1, elem: 'sombra', fraco: { luz: 1.7, fogo: 1.25 }, tMorte: 1.2, anima: animaEsq,
  extra: extraEsq, traco: .9 };
bicho('esqueleto', { ...baseEsq, nome: 'Esqueleto', hp: 42, dano: 10, vel: 2.7, xp: 18,
  saque: [['osso_item', .9, 1, 3], ['ferro_bruto', .25, 1, 1], ['essencia_sombra', .12, 1, 1], ['espada_ferro', .03, 1, 1]], moedas: [3, 9],
  comp: { tipo: 'perseguidor', visao: 16, sol: 'evita' }, golpes: [{ nome: 'talho', tipo: 'corpo', alc: 2.1, dano: 10, prep: .5, dur: .16, rec: .55,
  cd: 1.4, raio: 1.9 }, { nome: 'varrida', tipo: 'corpo', alc: 2.3, dano: 12, prep: .65, dur: .22, rec: .65, cd: 3.5, raio: 2.2, arco: 200 },
  { nome: 'escudada', tipo: 'investida', alc: 4.5, min: 2.4, dano: 9, prep: .55, dur: .35, rec: .7, cd: 5, vel: 9 }],
  nasce: { dims: ['auren', 'abismo'], noite: 1, caverna: 1, peso: 6, grupo: [1, 3], max: 7 },
  inicia(e) { if (e.def === Reg.bicho.esqueleto && (e.var === 'arqueiro' || (!e.var && !e.fixo && Math.random() < .35))) vira(e,
  'esqueleto_arqueiro'); }, varsFoto: ['guerreiro', 'arqueiro'] });
bicho('esqueleto_arqueiro', { ...baseEsq, nome: 'Esqueleto arqueiro', modelo: 'esqueleto_arqueiro', hp: 32, dano: 9, vel: 2.6, xp: 19,
  saque: [['osso_item', .9, 1, 3], ['graveto', .5, 1, 3], ['arco_madeira', .03, 1, 1]], moedas: [3, 9],
  comp: { tipo: 'atirador', visao: 22, dist: 11, sol: 'evita' }, golpes: [{ nome: 'flecha', tipo: 'projetil', alc: 20, dano: 9, prep: .85, dur: .12,
  rec: .5, cd: 2.2, vel: 26, raio: .15, mun: 'flecha', elem: 'sombra' }] });

// ================= sombra: vulto encapuzado da noite =================
function ossosSombra() { const m = new Malha(); m.osso('corpo', 'raiz', 0, 1.05, 0).osso('cauda1', 'corpo', 0, .78, .04).osso('cauda2', 'cauda1', 0,
  .48, .12).osso('cabeca', 'corpo', 0, 1.36, 0).osso('boca', 'cabeca', 0, 1.42, -.2);
  for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('olho' + s, 'cabeca', .07 * l, 1.53, -.2).osso('braco' + s, 'corpo', .2 * l, 1.26,
  0).osso('ante' + s, 'braco' + s, .34 * l, 1.0, -.03).osso('mao' + s, 'ante' + s, .38 * l, .74, -.1); return m; }
Reg.modelo.sombra = () => {
  const m = ossosSombra(), T = t => rampa(0x4b3a86, 0x2a2058, 0x181236)(t), pn = (t, s) => T(clamp(.5 + s * .35 + t * .3, 0, 1)); let i0;
  // capuz com ponta caída e boca escura
  m.usa('cabeca').cor(0x2a2058); volta(m, 18, 10, (u, v) => { const a = -u * PI2, b = v * Math.PI / 2, fr = Math.max(0, -sen(a)),
    k = Math.pow(Math.max(0, cos(b)), .75), pt = v * v * v;
    return [cos(a) * (.2 + .02 * (1 - v)) * k, 1.44 + .27 * sen(b) - (1 - v) * (.14 - fr * .10) + pt * .05,
    .0 + sen(a) * .21 * k + pt * .22 - fr * (1 - v) * .035]; }, { cor: (u, v) => mixc(0x15102e, 0x5a479a, v * .75 + .15 * sen(u * PI2 * 3)) });
    liso(m, [[0, 1.74, .18, .05], [0, 1.75, .3, .035], [.02, 1.68, .42, .016], [.03, 1.60, .47, .003]],
    { n: 2, seg: 7, bola: [0, 0], cor: t => mixc(0x5a479a, 0x9a70ff, t) });
  m.cor(0x07040f, { mat: 'chapado', contorno: 0 }); disco(m, [0, 1.515, -.264], [0, .06, -1], [0, 1, 0], .132, .150,
    { R: .150, seg: 24, aneis: 5, f: a => [cos(a) * (1 - .12 * Math.max(0, sen(a))), sen(a)] });
    m.dupla((l, s) => { m.usa('olho' + s).cor(0xffffff, { mat: 'chapado', emis: .45, contorno: 0 });
    disco(m, [.062, 1.535, -.262], [.40, .06, -1], [0, 1, 0], .046, .034,
    { R: .15, f: a => [cos(a), Math.min(sen(a), .45 - cos(a) * .8)], cor: (x, y) => mixc(0xffffff, 0xc8b0ff, Math.hypot(x, y) * .7) }); });
  m.usa('boca').cor(0xffffff, { mat: 'chapado', emis: .35, contorno: 0 });
    { const P = [], I = []; const n = 12; for (let i = 0; i <= n; i++) { const x = i / n * 2 - 1, z = -.248 + x * x * .038, y = 1.425 + x * x * .045,
    h = (1 - x * x) * .02 + .004, d = i % 2 ? .018 : -.004; P.push([x * .1, y + h - d, z], [x * .1, y - h - (i % 2 ? -.012 : .0), z]);
    if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } } m.remendo(P, I, { nor: P.map(() => [0, 0, -1]) }); }
  // manto que afina em fiapos
  i0 = m.P.length / 3; m.usa('corpo').cor(0x2a2058); liso(m, [[0, 1.37, .01, .11, .10], [0, 1.27, .01, .215, .145], [0, 1.08, .0, .20, .15],
    [0, .86, .02, .21, .17], [0, .64, .07, .185, .15], [0, .42, .15, .11, .10], [0, .24, .24, .03]], { n: 2, seg: 14, cor: pn, bola: [1, 0] });
  for (let i = 0; i < 11; i++) { const a = i / 11 * PI2 + .2, y = .86 - (i % 3) * .1, r = .17, L = .36 + (i % 4) * .07;
    m.cor(mixc(0x2a2058, 0x4b3a86, i % 2)); m.mecha([cos(a) * r, y, .03 + sen(a) * r * .8], [cos(a) * r * 1.45, y - L * .5, .08 + sen(a) * r * 1.2],
    [cos(a) * r * 1.05, y - L, .22 + sen(a) * r], .075, .03, { n: 5, seg: 5, cima: [sen(a), 0, -cos(a)] });
    } veste(m, i0, p => p[1] > .78 ? 'corpo' : p[1] > .48 ? 'cauda1' : 'cauda2');
  m.usa('corpo').cor(0x6a55b8); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 4.4 + Math.PI / 2;
    m.mecha([cos(a) * .1, 1.38, .02 + sen(a) * .09], [cos(a) * .27, 1.33, .03 + sen(a) * .2], [cos(a) * .27, 1.12, .05 + sen(a) * .24], .075, .02,
    { n: 4, seg: 5, cima: [cos(a), .3, sen(a)] }); }
  m.dupla((l, s) => { i0 = m.P.length / 3; m.usa('braco' + s).cor(0x2a2058);
    liso(m, [[.16, 1.28, .0, .075], [.29, 1.11, 0, .07], [.345, .98, -.04, .085, .09], [.375, .82, -.09, .11, .12]],
    { n: 2, seg: 9, bola: [1, 0], cor: (t, k) => mixc(0x2a2058, 0x7a5cd8, t * t * .9) }); veste(m, i0, p => p[1] > 1.0 ? 'braco' + s : 'ante' + s);
    m.usa('mao' + s).cor(0x120c26, { mat: 'pele' }); ovo(m, .38, .76, -.1, .04, .05, .045, { seg: 7 });
    for (let i = 0; i < 4; i++) { const z = -.15 + i * .036; m.cor(mixc(0x120c26, 0x8a60ff, .15));
    m.mecha([.38, .74, z], [.42, .63, z - .02], [.36, .47 + abs(i - 1.5) * .02, z - .06], .02, .02, { n: 4, seg: 5 }); } });
  return m;
};
Reg.modelo.sombra_fumo = () => { const m = ossosSombra(); for (let i = 0; i < 11; i++) { const a = i / 11 * PI2, r = .13 + (i % 2) * .05;
  m.cor(mixc(0x3a2470, 0x8a58f0, (i % 3) / 2), { emis: .10 }); m.usa(i % 2 ? 'cauda1' : 'corpo');
  lingua(m, [cos(a) * r, 1.12 - (i % 4) * .12, .02 + sen(a) * r], [cos(a) * r * 2.4, .72, .12 + sen(a) * r * 2.2],
  [cos(a) * r * 1.8, .08 - (i % 2) * .1, .4 + sen(a) * r * 1.5], .26, { n: 6, seg: 9 }); } m.usa('cauda2');
  lingua(m, [0, .6, .08], [0, .25, .3], [0, -.05, .7], .26, { n: 6, seg: 9 }); m.usa('cabeca');
  for (const x of [-.1, .1]) lingua(m, [x, 1.5, .1], [x * 1.6, 1.78, .3], [x, 1.8, .75], .2, { n: 6, seg: 9 }); return m; };
function animaSombra(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), r = sen(t * 1.6 + a.s), an = Math.max(a.w, a.v);
    p.t('corpo', r * .03, .06 + sen(t * 2.1 + a.s) * .05 - g.A * .08, .14 * g.A - .5 * g.I).r('corpo',
    -.10 - an * .25 - a.c * .2 + g.A * .3 - g.I * .4, 0, clamp(-a.giro * .08, -.3, .3));
    const c1 = mola(a, 'c1', an * -.45 - g.I * .6 + g.A * .3, 40, 5);
  p.r('cauda1', c1 * .7 + sen(t * 2.2 + a.s) * .08, 0, sen(t * 1.7 + a.s) * .10).r('cauda2', c1 + sen(t * 2.2 + a.s - .9) * .16, 0,
    sen(t * 1.7 + a.s - 1) * .2); p.r('cabeca', .08 + an * .2 + r * .04 - g.A * .1, clamp(a.giro * .1, -.4, .4) + sen(t * .6 + a.s) * .15 * (1 - an),
    sen(t * .9 + a.s) * .12);
  for (const [S, l] of [['D', 1], ['E', -1]]) { p.r('braco' + S,
    .35 + sen(t * 1.6 + a.s + l) * .1 + (l > 0 || g.n === 'agarra' ? 2.0 * g.A + .7 * g.I : -.3 * g.A), l * -.1,
    l * (.12 + .5 * g.A * (g.n === 'agarra' ? 1 : .3))).r('ante' + S, .5 + sen(t * 1.6 + a.s + l - .6) * .12 + .5 * g.A - .3 * g.I, 0, 0).r('mao' + S,
    -.2 + .5 * g.A - .6 * g.I); p.s('olho' + S, 1 + g.A * .25, pisca(t * .7, a.s) * (1 + g.A * .4 - a.dor * .7), 1);
    } p.s('boca', g.on || a.dor > .1 ? 1 + g.A * .3 : .001, g.on ? .8 + g.I * 1.6 : 1, 1);
    if (q) { p.s('corpo', 1 - q * .5, 1 + q * .7, 1 - q * .5).t('corpo', 0, q * .8, 0); } aviso(e, g, [.8, .35, 1], t);
}
const extraSombra = (e, R, cam, G, p, L) => { const g = golpe(e), q = morre01(e);
  veu(R, { malha: 'sombra_fumo', mats: p.mats, modo: 'fumaca', luz: L, sem: e.ph, amp: .16, esc: 1, cor: [.5, .25, 1, .8], alfa: e.alfa * (1 - q) });
  estrela(e, R, g, p.ponto('maoD', [.37, .55, -.15]), .5, [.85, .6, 1]); };
bicho('sombra', { nome: 'Sombra', w: .34, h: 1.75, hp: 34, dano: 9, vel: 3.6, def: 0, xp: 18, elem: 'sombra', fraco: { luz: 2, fogo: 1.3 }, peso: .7,
  tMorte: .9, flutua: .15, traco: .7, saque: [['essencia_sombra', .6, 1, 2], ['eter', .04, 1, 1]], moedas: [1, 5],
  comp: { tipo: 'perseguidor', visao: 20, medo: 'luz', luzMax: .62, some: 'dia', flutua: 1 },
  golpes: [{ nome: 'garra', tipo: 'corpo', alc: 1.9, dano: 9, prep: .5, dur: .16, rec: .5, cd: 1.3, elem: 'sombra', raio: 1.7 },
  { nome: 'agarra', tipo: 'investida', alc: 6, min: 3, dano: 12, prep: .7, dur: .35, rec: .7, cd: 5, vel: 12, elem: 'sombra' }],
  nasce: { dims: ['auren', 'eco'], noite: 1, peso: 9, grupo: [1, 3], max: 9 }, anima: animaSombra, extra: extraSombra });

// ================= lanterna viva: papel, tinta e uma língua comprida =================
function ossosLant() { const m = new Malha(); m.osso('corpo', 'raiz', 0, .45, 0).osso('tampa', 'corpo', 0, .46, .24).osso('olho', 'tampa', 0, .66,
  -.27).osso('lingua1', 'corpo', 0, .40, -.12).osso('lingua2', 'lingua1', 0, .36, -.33).osso('lingua3', 'lingua2', 0, .22, -.45).osso('borla1',
  'corpo', 0, .06, 0).osso('borla2', 'borla1', 0, -.08, 0).osso('alca', 'tampa', 0, .90, 0); return m; }
const PER_L = y => { const k = (y - .10) / .74, s = Math.pow(sen(clamp(.12 + k * .76, 0, 1) * Math.PI), .55);
  return .305 * s * (1 + .035 * cos(k * 9 * PI2)); };
Reg.modelo.lanterna_viva = () => {
  const m = ossosLant(), quente = (y, dentro) => { const k = 1 - abs((y - .47) / .4);
    return mixc(mixc(0xc8301c, 0xff7a28, clamp(k * 1.3, 0, 1)), 0xffe08a, dentro ? .55 : Math.max(0, k - .35) * .9); },
    papel = o => m.cor(0xffffff, { emis: .2, ...o });
  const faixa = (y0, y1, n, onda) => volta(m, 22, n, (u, v) => { const a = -u * PI2, dz = Math.max(0, -sen(a)),
    o = onda ? onda(a, v) * smooth(-.15, .35, dz) : 0, y = lerp(y0, y1, v) + o, r = PER_L(y); return [cos(a) * r, y, sen(a) * r]; },
    { cor: (u, v, p) => { const a = Math.atan2(-p[2], p[0]), tinta = onda ? 0 : 0; const g = abs(sen((p[1] - .10) / .74 * 9 * Math.PI));
    return mixc(quente(p[1]), 0x8a1a18, (1 - g) * .28 + tinta); } });
  const dente = (a, v) => (abs(((a + 9) * 22 / PI2) % 2 - 1) - .5) * .055; m.usa('corpo'); papel();
    faixa(.10, .435, 10, (a, v) => v > .99 ? dente(a) : 0); m.usa('tampa'); papel();
    faixa(.455, .84, 12, (a, v) => v < .01 ? dente(a + PI2 / 22) : 0);
  // interior aceso
  m.usa('corpo').cor(0xffd060, { mat: 'chapado', contorno: 0, emis: .3 }); m.tampa(0, .36, 0, .26, 16, 1);
    m.usa('tampa').cor(0x8a1c1c, { mat: 'chapado', contorno: 0, emis: .1 }); m.tampa(0, .53, 0, .26, 16, -1);
  // aros de laca, alça e borla
  for (const [b, y, r] of [['corpo', .075, .155], ['tampa', .855, .155]]) { m.usa(b).cor(0x241a34, { mat: 'metal' });
    m.torno([[r * .8, -.035], [r, -.03], [r * 1.05, 0], [r, .03], [r * .8, .035]], 0, y, 0, 16); m.tampa(0, y + .035, 0, r * .8, 14, 1);
    m.tampa(0, y - .035, 0, r * .8, 14, -1); m.cor(0xffc040, { mat: 'metal' });
    volta(m, 16, 3, (u, v) => { const a = -u * PI2, q = v * PI2;
    return [cos(a) * (r * 1.05 + .009 * cos(q)), y + .009 * sen(q), sen(a) * (r * 1.05 + .009 * cos(q))]; }); }
  m.usa('alca').cor(0x241a34, { mat: 'metal' }); liso(m, [[-.10, .88, 0, .012], [-.12, .98, 0, .012], [0, 1.06, 0, .013], [.12, .98, 0, .012],
    [.10, .88, 0, .012]], { n: 2, seg: 6 }); m.usa('borla1').cor(0xffc040); ovo(m, 0, .02, 0, .035, .03, .035, { seg: 8 });
    liso(m, [[0, .0, 0, .01], [0, -.08, 0, .01]], { n: 1, seg: 5 }); m.usa('borla2').cor(0xe83a4a); ovo(m, 0, -.09, 0, .03, .03, .03, { seg: 8 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI2; m.mecha([cos(a) * .015, -.1, sen(a) * .015], [cos(a) * .045, -.17, sen(a) * .045],
    [cos(a) * .035, -.27, sen(a) * .035], .014, .012, { n: 3, seg: 4 }); }
  // um olho só, enorme, e pinceladas de tinta como sobrancelha e bochechas
  m.usa('olho'); olho(m, [0, .665, -.293], [0, .16, -1], [0, 1, 0], .105, .10,
    { borda: 0x1a1028, branco: 0xfffbe8, iris: [0x8a1a30, 0xffb030], ri: .58, R: .34, py: -.05 }); m.usa('tampa').cor(0x1a1028, { contorno: 0 });
    for (const l of [1, -1]) { const P = [.10, .19, .25].map((a, i) => { const y = .74 + [.045, .055, .02][i], r = PER_L(y) + .008, b = a * 3.2 * l;
    return [sen(b) * r, y, -cos(b) * r, [.012, .022, .003][i]]; }); liso(m, P, { n: 2, seg: 6 }); } m.usa('corpo').cor(0x1a1028, { contorno: 0 });
    for (const l of [1, -1]) for (const k of [0, 1]) { const y = .28 - k * .05, r = PER_L(y) + .006, r2 = PER_L(y - .02) + .006;
    liso(m, [[sen(.62 * l) * r, y, -cos(.62 * l) * r, .009], [sen(1.0 * l) * r2, y - .02, -cos(1.0 * l) * r2, .004]], { n: 1, seg: 5 }); }
  // língua em três ossos
  const i0 = m.P.length / 3; m.usa('lingua1').cor(0xff5a7a, { mat: 'pele' });
    liso(m, [[0, .40, -.02, .10, .022], [0, .405, -.22, .10, .024], [0, .385, -.32, .098, .024], [0, .30, -.40, .095, .024],
    [0, .20, -.455, .09, .024], [0, .06, -.50, .066, .02], [0, -.02, -.505, .02, .012]],
    { n: 2, seg: 9, cima: [0, 1, 0], cor: (t, s, p, c) => mixc(abs(c) < .28 && s > 0 ? 0xc82a50 : 0xff6a88, 0xffb0b8, t * .5) });
    veste(m, i0, p => p[2] > -.33 ? 'lingua1' : p[1] > .215 ? 'lingua2' : 'lingua3'); return m;
};
Reg.modelo.lanterna_fogo = () => { const m = ossosLant().usa('corpo').cor(0xffa030, { emis: .4 });
  lingua(m, [0, .3, 0], [.03, .5, 0], [-.02, .74, .02], .15, { seg: 9 });
  for (const [x, z] of [[.1, .02], [-.09, .05], [.02, -.1]]) lingua(m, [x, .3, z], [x * 1.4, .42, z], [x * .9, .58, z], .08, { seg: 7 }); return m; };
function animaLant(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), r = sen(t * 1.9 + a.s), an = Math.max(a.w, a.v), lam = g.n === 'lambida',
    k = Math.max(g.A * .4, g.I), abre = .16 + abs(sen(t * 1.1 + a.s)) * .06 + an * .08 + (g.on ? g.A * .5 + g.I * .85 : 0) + a.dor * .5;
  p.t('corpo', 0, r * .06 - g.A * .06 - q * .2, .12 * g.A - .1 * g.I).r('corpo', -.05 - an * .22 + g.A * .28 - g.I * .3, 0,
    mola(a, 'z', a.giro * .08 + sen(t * 1.3 + a.s) * .10, 50, 4)); p.r('tampa', abre, 0, 0);
    p.s('olho', 1 + g.A * .12, pisca(t, a.s) * (1 - a.dor * .7), 1); p.r('alca', 0, 0, mola(a, 'al', -a.giro * .1 - r * .1, 60, 4));
    p.r('borla1', mola(a, 'b', an * -.5 + g.I * .4, 40, 3.5), 0, mola(a, 'bz', -r * .2 - a.giro * .1, 40, 3.5)).r('borla2', sen(t * 2 + a.s) * .15, 0,
    0);
  const w = sen(t * 2.6 + a.s), ex = lam ? g.I : 0; p.r('lingua1', w * .06 + g.A * .5 - ex * .05, sen(t * 1.4) * .12, 0).s('lingua1', 1, 1,
    1 + ex * 2.2 - g.A * .3).r('lingua2', .1 + w * .16 + ex * .55 + g.A * .3, 0, 0).r('lingua3', w * .22 + ex * .75 - g.A * .3, 0, 0);
    if (q) { p.r('corpo', 1.2 * q, 0, .8 * q).s('corpo', 1, 1 - q * .55, 1); } aviso(e, g, [1, .6, .2], t);
}
const extraLant = (e, R, cam, G, p, L) => { const g = golpe(e), q = morre01(e), br = 1 + sen(t0(e) * 9) * .08 + g.A * .6;
  veu(R, { malha: 'lanterna_fogo', mats: p.mats, modo: 'chama', sem: e.ph, amp: .06, esc: .5, cor: [1, .25, .02, .7], alfa: e.alfa * (1 - q) * br });
  const c = p.ponto('corpo', [0, .45, 0]); clarao(R, c, 1.15 * br, [.55, .26, .08], 0, .34 * (1 - q) * (.35 + .65 * (G.sky ? G.sky.night : 0)),
  'mz_halo'); if (G.pl) G.pl.push({ x: e.x, y: e.y + .5, z: e.z, r: 7, c: [.85 * br, .38 * br, .12 * br] });
  estrela(e, R, g, p.ponto('corpo', [0, .45, -.5]), .45, [1, .85, .5]); }, t0 = e => e.az ? e.az.t : 0;
bicho('lanterna_viva', { nome: 'Lanterna viva', w: .34, h: .95, voa: 1, hp: 30, dano: 8, vel: 2.8, def: 0, xp: 16, elem: 'fogo',
  fraco: { agua: 1.8, gelo: 1.3 }, peso: 1.4, tMorte: .9, saque: [['carvao', .4, 1, 2], ['pergaminho', .25, 1, 1], ['po_estelar', .05, 1, 1]],
  moedas: [2, 7], comp: { tipo: 'voador', visao: 15, altura: 1.1, susto: 1 },
  golpes: [{ nome: 'lambida', tipo: 'corpo', alc: 2.6, dano: 8, prep: .5, dur: .22, rec: .5, cd: 1.7, raio: 2.2 },
  { nome: 'fogofatuo', tipo: 'projetil', alc: 14, min: 3, dano: 10, prep: .8, dur: .15, rec: .5, cd: 3, vel: 9, elem: 'fogo', raio: .35, guia: 1 }],
  nasce: { dims: ['auren'], biomas: ['pantano', 'cerejeiras', 'outono'], noite: 1, peso: 6, grupo: [1, 3], max: 6 }, anima: animaLant,
  extra: extraLant });

// ================= patas de aranha e escorpião =================
// L: [ang, alcance, altura do joelho] por par. Osso de cima no quadril, osso de baixo no joelho
function patas(m, pai, L, h, o = {}) { L.forEach(([ang, alc, joe],
  i) => { for (const [l, s] of [[1, 'D'], [-1, 'E']]) { const c = cos(ang), q = sen(ang), H = [h[0] * c * l, h[1], h[2] + q * h[0] * (o.fz || 1)],
  K_ = [H[0] + c * alc * .42 * l, joe, H[2] + q * alc * .42], F = [H[0] + c * alc * l, 0, H[2] + q * alc];
  m.osso('a' + i + s, pai, ...H).osso('b' + i + s, 'a' + i + s, ...K_); o.desenha(m, 'a' + i + s, 'b' + i + s, H, K_, F, l, i); } }); }
function andaPatas(p, e, a, t, n, o = {}) { const f = e.andou * (o.passo || 6), w = a.w;
  for (let i = 0; i < n; i++) for (const [S, l, d] of [['D', 1, 0], ['E', -1, 1]]) { const q = f + ((i + d) % 2) * Math.PI + i * .25,
  up = Math.max(0, cos(q)) * w, r = sen(t * 1.8 + i * 1.3 + l) * .02;
  p.r('a' + i + S, 0, -sen(q) * .30 * w * l * -1 * (o.sinal || 1), l * (up * .32 + r)); p.r('b' + i + S, 0, 0, l * (up * -.18 - r)); } }
// ================= aranha =================
Reg.modelo.aranha = () => {
  const m = new Malha(); m.osso('corpo', 'raiz', 0, .44, 0).osso('cabeca', 'corpo', 0, .44, -.22).osso('abd', 'corpo', 0, .48, .16);
    for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('quel' + s, 'cabeca', .05 * l, .40, -.40);
  const E = 0x231c4a, M_ = 0x40357e, C_ = 0x9a80f0, pelo = n => mixc(mixc(E, M_, .5 + n[1] * .5), C_, Math.max(0, n[1] - .55) * .8);
  m.usa('corpo').cor(M_, { mat: 'cabelo' }); ovo(m, 0, .44, -.06, .165, .125, .2, { seg: 12, cor: pelo }); m.usa('cabeca');
    ovo(m, 0, .445, -.28, .135, .115, .13, { seg: 12, cor: pelo });
  m.usa('abd'); liso(m, [[0, .50, .13, .09], [0, .54, .20, .17, .16], [0, .62, .34, .285, .265], [0, .67, .52, .32, .30], [0, .65, .70, .265, .255],
    [0, .60, .84, .14, .14], [0, .56, .90, .05]], { n: 2, seg: 18, cima: [0, 1, 0],
    cor: (t, k) => mixc(mixc(E, M_, .5 + k * .6), 0x6a4ab8, Math.max(0, k - .4) * .8) });
  const pin = (w, z, rx, ry, c, h = 0) => { const R = lerp(.30, .315, 1 - abs(z - .52) * 4) - Math.max(0, z - .56) * .52 - Math.max(0, .42 - z) * .34,
    y0 = .655 - Math.max(0, z - .6) * .2 - Math.max(0, .4 - z) * .3, inc = (z - .50) * 1.6, o = X34.un([sen(w), cos(w), inc]);
    m.cor(c, { mat: 'chapado', emis: .06, contorno: 0 }); disco(m, [sen(w) * (R + .012 + h) * 1.05, y0 + cos(w) * (R + .012 + h) * .96, z], o,
    [0, 0, -1], rx, ry, { R: .32, seg: 10, aneis: 2, f: a => { const q = Math.pow(abs(cos(a)), 1.7) * Math.sign(cos(a)),
    s = Math.pow(abs(sen(a)), 1.7) * Math.sign(sen(a)); return [q, s]; } }); };
  for (const [z, r] of [[.36, .075], [.53, .095], [.70, .070]]) { pin(0, z, r, r * 1.25, 0xc8288a); pin(0, z, r * .5, r * .62, 0xffc0e8, .008);
    } for (const l of [1, -1]) for (const [z, r] of [[.32, .055], [.46, .07], [.61, .066], [.74, .045]]) { pin(.80 * l, z, r * .62, r * 1.3,
    0xa03ac8); pin(1.28 * l, z + .03, r * .45, r * .95, 0x7a48d8); }
  m.cor(M_, { mat: 'cabelo' }); m.mecha([0, .56, .8], [0, .54, .9], [0, .48, .95], .06, .05, { n: 3, seg: 6 }); m.cor(C_, { mat: 'cabelo' });
    for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.6 + Math.PI / 2;
    m.mecha([cos(a) * .13, .50 + sen(a) * .06, .02], [cos(a) * .24, .56 + sen(a) * .14, .08], [cos(a) * .25, .56 + sen(a) * .13, .2], .055, .028,
    { n: 3, seg: 5 }); }
  m.usa('cabeca'); for (const l of [1, -1]) for (const [x, y, z, r, nx] of [[.054, .468, -.402, .05, .25], [.115, .495, -.35, .028, .75],
    [.036, .54, -.357, .022, .2], [.125, .44, -.35, .018, 1]]) { m.cor(0x120a20, { mat: 'chapado', contorno: 0 });
    disco(m, [x * l, y, z], [nx * l, .35, -1], [0, 1, 0], r * 1.2, r * 1.2, { R: r * 2 });
    m.cor(0xff5aa0, { mat: 'chapado', emis: .35, contorno: 0 }); disco(m, [x * l, y, z - .006], [nx * l, .35, -1], [0, 1, 0], r, r,
    { R: r * 2, cor: (X, Y) => mixc(0xff3a8a, 0xffd0a0, .5 - Y * .6) }); m.cor(0xffffff, { mat: 'chapado', contorno: 0, emis: .3 });
    disco(m, [(x + .25 * r) * l, y + r * .35, z - .012], [nx * l, .35, -1], [0, 1, 0], r * .3, r * .3, { seg: 8, aneis: 1 }); }
  m.dupla((l, s) => { m.usa('quel' + s).cor(M_, { mat: 'cabelo' }); ovo(m, .05, .385, -.40, .042, .06, .05, { seg: 8, cor: pelo });
    m.cor(0xff7ac0, { mat: 'metal' }); m.mecha([.05, .345, -.41], [.065, .28, -.44], [.025, .235, -.42], .022, .02, { n: 4, seg: 6 }); });
  patas(m, 'corpo', [[-.98, .80, .70], [-.36, .76, .76], [.24, .76, .76], [.80, .86, .70]], [.15, .44, -.10],
    { desenha(m, a, b, H, K_, F, l) { m.usa(a).cor(M_, { mat: 'cabelo' });
    liso(m, [[...H, .044], [(H[0] + K_[0]) / 2, (H[1] + K_[1]) / 2 + .03, (H[2] + K_[2]) / 2, .054], [...K_, .040]],
    { n: 2, seg: 7, cor: t => t > .78 ? 0xe03aa8 : mixc(E, M_, t) }); m.usa(b); ovo(m, ...K_, .048, .048, .048, { seg: 7, cor: () => rgb(C_) });
    const md = [K_[0] + (F[0] - K_[0]) * .42, K_[1] * .52, K_[2] + (F[2] - K_[2]) * .42];
    liso(m, [[...K_, .038], [md[0] + .05 * l, md[1] + .03, md[2], .036], [...F, .008]],
    { n: 2, seg: 7, cor: t => t > .30 && t < .42 || t > .60 && t < .68 ? 0xe03aa8 : mixc(M_, 0x1a1436, t) });
    m.cor(C_, { mat: 'cabelo', contorno: .5 }); m.mecha(K_, v3.mais(K_, [.03 * l, .07, 0]), v3.mais(K_, [.09 * l, .1, 0]), .026, .02,
    { n: 2, seg: 4 }); } });
  return acaba(m, 0, .35);
};
function animaAranha(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), r = sen(t * 2.2 + a.s); andaPatas(p, e, a, t, 4); const an = g.n === 'teia';
    p.t('corpo', 0, r * .012 - g.A * .1 + (g.n === 'bote' ? sen(g.D * Math.PI) * .3 : 0), .12 * g.A - .28 * g.I).r('corpo',
    (an ? 0 : .32) * g.A - .1 * g.I, 0, sen(e.andou * 6) * .04 * a.w);
    p.r('abd', (an ? 1.15 : .15) * Math.max(g.A, an ? g.I : 0) + r * .03 + mola(a, 'ab', a.w * .1, 60, 6), sen(e.andou * 3) * .1 * a.w, 0).s('abd',
    1 + r * .02 - (an ? g.I * .12 : 0)); p.r('cabeca', .1 * g.A, clamp(a.giro * .08, -.3, .3), 0);
  for (const [S, l] of [['D', 1], ['E', -1]]) { const m = sen(t * 5 + l) * .06;
    p.r('quel' + S, .15 + m + g.A * .7 - g.I * .35, 0, l * (g.A * .35 + m));
    if (g.on && !an) { p.soma('a0' + S, 0, 0, l * (.85 * g.A - .1 * g.I)); p.soma('b0' + S, 0, 0, l * (.5 * g.A));
    p.soma('a0' + S, 0, l * .3 * g.I, 0); } } dor2(p, a); if (q) { const k = smooth(0, .45, q); p.r('raiz', 0, 0, 3.05 * k).t('raiz', 0, .62 * k, 0);
    for (let i = 0; i < 4; i++) for (const [S, l] of [['D', 1], ['E', -1]]) { p.r('a' + i + S, 0, 0, l * .7 * k).r('b' + i + S, 0, 0, l * -1.35 * k);
    } } aviso(e, g, [1, .35, .6], t);
}
const dor2 = (p, a) => { if (a.dor > .01) p.soma('corpo', a.dor * .25, a.dor * .2, 0); };
bicho('aranha', { nome: 'Aranha de seda', w: .62, h: 1.0, escala: 1.15, hp: 38, dano: 9, vel: 4.2, def: 1, xp: 17, elem: 'sombra',
  fraco: { fogo: 1.6 }, tMorte: 1, saque: [['seda', .8, 1, 3], ['essencia_sombra', .08, 1, 1]], moedas: [1, 5],
  comp: { tipo: 'emboscada', visao: 13, escala: 1 }, golpes: [{ nome: 'picada', tipo: 'corpo', alc: 1.9, dano: 9, prep: .42, dur: .14, rec: .45,
  cd: 1.3, efeito: 'veneno', raio: 1.6 }, { nome: 'bote', tipo: 'salto', alc: 6, min: 3, dano: 11, prep: .55, dur: .4, rec: .6, cd: 4.5, vel: 11 },
  { nome: 'teia', tipo: 'projetil', alc: 14, min: 4, dano: 4, prep: .7, dur: .15, rec: .5, cd: 6, vel: 14, efeito: 'lento', raio: .4 }],
  nasce: { dims: ['auren'], biomas: ['lume', 'pantano', 'outono', 'umbral'], noite: 1, caverna: 1, peso: 5, grupo: [1, 3], max: 6 },
  anima: animaAranha, extra(e, R, cam, G, p) { const g = golpe(e); estrela(e, R, g, p.ponto('quelD', [.03, .24, -.45]), .45, [1, .7, .9]); } });

// ================= escorpião das dunas =================
const RABO = [[0, .36, .40], [0, .50, .66], [0, .80, .82], [0, 1.12, .74], [0, 1.30, .48], [0, 1.28, .22]];
Reg.modelo.escorpiao = () => {
  const m = new Malha(); m.osso('corpo', 'raiz', 0, .32, 0); RABO.forEach((q, i) => m.osso('r' + i, i ? 'r' + (i - 1) : 'corpo', ...q));
    for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('braco' + s, 'corpo', .20 * l, .32, -.36).osso('ante' + s, 'braco' + s, .46 * l, .36,
    -.52).osso('pinca' + s, 'ante' + s, .40 * l, .36, -.88);
  const O1 = 0x6e2c2c, O2 = 0xc86a2c, O3 = 0xf6b84e, T1 = 0x18a8b8, casca = n => mixc(mixc(O1, O2, .5 + n[1] * .6), O3, Math.max(0, n[1] - .5));
    m.usa('corpo').cor(O2, { mat: 'metal' });
  [[-.36, .215, .13], [-.18, .25, .155], [.02, .25, .16], [.2, .21, .14],
    [.35, .15, .11]].forEach(([z, w, h], i) => { ovo(m, 0, .33, z, w, h, .15,
    { seg: 14, nv: 8, def: n => { if (n[1] < 0) n[1] *= .6; if (n[2] > 0) { n[0] *= 1.05; n[1] *= 1.06; } return n; },
    cor: n => n[2] > .55 && n[1] > 0 ? O1 : casca(n) }); });
  m.cor(T1, { mat: 'energia', contorno: 0 }); for (const [z, y] of [[-.18, .487], [.02, .492], [.2, .472]]) disco(m, [0, y, z], [0, 1, 0], [0, 0, -1],
    .035, .05, { seg: 6, aneis: 1, cor: (x, y) => mixc(0xe0ffff, T1, Math.hypot(x, y)) });
  for (const l of [1, -1]) for (const [x, y, z, r] of [[.05, .425, -.475, .03], [.115, .405, -.455, .017], [.145, .39, -.43, .013]]) { m.cor(0x120a20,
    { mat: 'chapado', contorno: 0 }); disco(m, [x * l, y, z], [.4 * l, .4, -1], [0, 1, 0], r * 1.25, r * 1.25, { R: r * 2, seg: 10 });
    m.cor(0x5af0ff, { mat: 'chapado', emis: .35, contorno: 0 }); disco(m, [x * l, y, z - .006], [.4 * l, .4, -1], [0, 1, 0], r, r * .9,
    { R: r * 2, seg: 10, cor: (X, Y) => mixc(0xe8ffff, 0x18a0d0, .5 + Y * .5) }); }
  m.cor(O1); for (const l of [1, -1]) m.mecha([.05 * l, .32, -.48], [.07 * l, .30, -.55], [.02 * l, .27, -.57], .03, .025, { n: 3, seg: 5 });
  // rabo em gomos com ferrão aceso
  RABO.forEach((q, i) => { m.usa('r' + i).cor(O2, { mat: 'metal' }); const n = RABO[i + 1];
    if (n) { const r = .105 - i * .010; liso(m, [[...q, r * .62], [...v3.mais(q, v3.menos(n, q), .38), r * 1.05],
    [...v3.mais(q, v3.menos(n, q), .82), r * .98], [...n, r * .66]],
    { n: 2, seg: 9, cima: [1, 0, 0], cor: (t, s, p, c) => t > .8 ? O1 : mixc(O1, O3, .45 + (c * -.35) + t * .2) });
    if (i < 4) { const mid = v3.mais(q, v3.menos(n, q), .7), d = X34.un(v3.menos(n, q)), fora = [0, d[2] * 1, -d[1]]; m.cor(O1, { mat: 'metal' });
    m.mecha(v3.mais(mid, fora, -.07), v3.mais(v3.mais(mid, fora, -.14), d, .04), v3.mais(v3.mais(mid, fora, -.17), d, .12), .025, .02,
    { n: 3, seg: 5 }); } } else { ovo(m, 0, 1.27, .20, .085, .085, .105, { seg: 10, cor: n => mixc(0x0c6a88, 0x8af8ff, .5 + n[1] * .5) });
    m.cor(0xb0ffff, { mat: 'energia', contorno: 0 }); m.mecha([0, 1.26, .13], [0, 1.27, -.06], [0, 1.08, -.13], .045, .04, { n: 6, seg: 7 }); } });
  m.dupla((l, s) => { m.usa('braco' + s).cor(O2, { mat: 'metal' });
    liso(m, [[.18, .32, -.34, .05], [.34, .39, -.42, .06], [.46, .36, -.53, .048]], { n: 2, seg: 8, cor: (t, k) => mixc(O1, O3, .5 + k * .35) });
    m.usa('ante' + s); liso(m, [[.46, .36, -.52, .05], [.49, .37, -.62, .10, .085], [.47, .37, -.76, .145, .115], [.40, .36, -.87, .075, .075],
    [.30, .36, -.98, .046, .05], [.285, .355, -1.10, .036, .04], [.35, .35, -1.19, .006]],
    { n: 2, seg: 9, cima: [0, 1, 0], cor: (t, k) => mixc(O1, O3, .5 + k * .35 - (t > .8 ? .4 : 0)) }); m.cor(T1, { mat: 'energia', contorno: 0 });
    disco(m, [.475, .468, -.74], [.1, 1, 0], [0, 0, -1], .04, .06, { seg: 6, aneis: 1 }); m.usa('pinca' + s).cor(O2, { mat: 'metal' });
    liso(m, [[.46, .36, -.82, .055, .065], [.565, .36, -.92, .056, .06], [.565, .36, -1.06, .042, .046], [.47, .355, -1.18, .006]],
    { n: 2, seg: 8, cima: [0, 1, 0], cor: (t, k) => mixc(O1, O3, .5 + k * .35 - (t > .7 ? .4 : 0)) }); });
  patas(m, 'corpo', [[-.45, .56, .50], [.12, .60, .54], [.68, .66, .50]], [.2, .30, -.02],
    { fz: 1.4, desenha(m, a, b, H, K_, F) { m.usa(a).cor(O2, { mat: 'metal' });
    liso(m, [[...H, .038], [...K_, .032]], { n: 1, seg: 7, cor: t => mixc(O1, O2, t) }); m.usa(b);
    liso(m, [[...K_, .038], [K_[0] + (F[0] - K_[0]) * .6, K_[1] * .45, K_[2] + (F[2] - K_[2]) * .6, .026], [...F, .006]],
    { n: 2, seg: 7, cor: t => mixc(O3, O1, t * 1.2) }); } });
  return acaba(m, 0, .35);
};
function animaEscorpiao(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), r = sen(t * 1.9 + a.s), f = g.n === 'ferroada', w = g.n === 'pinca';
    andaPatas(p, e, a, t, 3, { passo: 7 }); p.t('corpo', 0, r * .01 - g.A * .06 * (f ? 1 : 0), .1 * g.A - .3 * g.I).r('corpo', .08 * g.A - .06 * g.I,
    0, 0); const c = mola(a, 'c', f ? g.A * .24 - g.I * .50 : -g.A * .05, 260, 16);
  for (let i = 0; i < 6; i++) p.r('r' + i, c * (i < 3 ? 1 : -.62) + sen(t * 1.9 + a.s - i * .5) * .045 + (i === 5 && f ? g.A * .4 - g.I * .3 : 0),
    i < 3 ? sen(t * 1.2 + a.s - i * .4) * .05 - clamp(a.giro * .05, -.15, .15) : 0, 0);
  for (const [S, l] of [['D', 1], ['E', -1]]) { const b = sen(t * 2.3 + l) * .05;
    p.r('braco' + S, b + .12 * g.A, l * (w ? -.55 * g.A + .5 * g.I : -.12 * g.A), l * (.1 + .25 * g.A));
    p.r('ante' + S, .05, l * (w ? -.35 * g.A + .3 * g.I : 0), 0);
    p.r('pinca' + S, 0, l * -(.0 + abs(sen(t * 3 + l)) * .1 + (w ? g.A * .4 : 0) - (w ? g.I * .3 : 0)), 0); } dor2(p, a);
    if (q) { const k = smooth(0, .45, q); p.t('raiz', 0, -.12 * k, 0); for (let i = 0; i < 6; i++) p.soma('r' + i, .32 * k, .1 * k, 0);
    for (let i = 0; i < 3; i++) for (const [S, l] of [['D', 1], ['E', -1]]) p.r('a' + i + S, 0, 0, l * .3 * k);
    } aviso(e, g, f ? [.5, .9, 1] : [1, .4, .25], t);
}
bicho('escorpiao', { nome: 'Escorpião das dunas', w: .6, h: 1.0, escala: 1.1, hp: 52, dano: 11, vel: 3.4, def: 3, xp: 24, elem: 'terra',
  fraco: { gelo: 1.5, agua: 1.4 }, peso: .7, tMorte: 1, saque: [['couro', .3, 1, 1], ['cobre_bruto', .35, 1, 2], ['ouro_bruto', .08, 1, 1]],
  moedas: [3, 10], comp: { tipo: 'emboscada', visao: 13, enterra: 1 },
  golpes: [{ nome: 'pinca', tipo: 'corpo', alc: 2, dano: 11, prep: .45, dur: .16, rec: .5, cd: 1.4, raio: 1.7 },
  { nome: 'ferroada', tipo: 'corpo', alc: 2.6, dano: 15, prep: .75, dur: .16, rec: .7, cd: 3.6, efeito: 'veneno', raio: 1.2 }],
  nasce: { dims: ['auren'], biomas: ['dunas', 'canion', 'brasas'], dia: 1, noite: 1, peso: 6, grupo: [1, 2], max: 5 }, anima: animaEscorpiao,
  extra(e, R, cam, G, p) { const g = golpe(e); estrela(e, R, g, g.n === 'ferroada' ? p.ponto('r5', [0, 1.1, -.12]) : p.ponto('anteD',
  [.36, .36, -1.1]), .5, [.7, 1, 1]); } });

// ================= iéti =================
const J_YET = { q: .98, t: 1.12, p: 1.38, n: 1.80, c: 1.86, hz: -.18, nz: -.12, ox: .46, oy: 1.72, coy: 1.16, my: .66, cox: .60, mx: .62, cx: .20,
  jo: .52, to: .10 };
const tufo = (m, x, y, z, nx, ny, nz, L, w, c, q = -.55) => { m.cor(c, { mat: 'cabelo', contorno: .3 }); const h = q < 0 ? .52 : 1;
  m.mecha([x - nx * w * .4, y + w * .3, z - nz * w * .4], [x + nx * L * .5 * h, y + ny * L * .6 + q * L * .55, z + nz * L * .5 * h],
  [x + nx * L * .5 * h, y + ny * L * .5 + q * L * 1.7, z + nz * L * .5 * h], w, w * .5, { n: 2, seg: 4, cima: [nx, ny, nz] }); };
Reg.modelo.yeti = () => {
  const m = ossosGente(new Malha(), J_YET); m.osso('queixo', 'cabeca', 0, 1.80, -.30);
    const P1 = 0x86a6dc, P2 = 0xdcebfb, P3 = 0xffffff, K1 = 0x34509a, K2 = 0x6a9ade,
    pelo = (n, y) => mixc(mixc(P1, P2, .5 + n * .5), P3, smooth(1.0, 2.1, y) * .6 + Math.max(0, n) * .3); let i0 = m.P.length / 3;
  m.usa('peito').cor(P2, { mat: 'cabelo' }); liso(m, [[0, .90, .02, .23, .19], [0, 1.12, .0, .29, .24], [0, 1.38, .0, .39, .30],
    [0, 1.62, .02, .43, .31], [0, 1.82, .02, .30, .24]], { n: 2, seg: 14, cor: (t, s, p) => pelo(-s * .4, p[1]) });
    veste(m, i0, p => p[1] > 1.36 ? 'peito' : p[1] > 1.1 ? 'tronco' : 'quadril');
  for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const a = (i + (j % 2) * .5) / 7 * PI2, y = 1.78 - j * .22, r = [.36, .42, .37, .28][j],
    c = cos(a), s = sen(a); m.usa(y > 1.36 ? 'peito' : y > 1.1 ? 'tronco' : 'quadril');
    tufo(m, c * r, y, .01 + s * r * .74, c, .1, s, .30, .15, pelo(.2 - j * .15, y + .2)); }
  // cabeça baixa, entre os ombros
  m.usa('cabeca').cor(P2, { mat: 'cabelo' }); ovo(m, 0, 1.98, -.16, .22, .23, .22, { seg: 14, cor: (n, p) => pelo(n[1], p[1]) });
    m.cor(K2, { mat: 'pele' }); ovo(m, 0, 1.94, -.27, .165, .165, .13,
    { seg: 14, def: n => { if (n[1] < -.2) n[2] *= 1.12; return n; }, cor: n => mixc(K1, 0x7aa8e4, .5 + n[1] * .35 - n[2] * .15) });
    liso(m, [[-.14, 2.0, -.355, .03], [-.06, 2.035, -.40, .042, .036], [0, 2.02, -.41, .036, .03], [.06, 2.035, -.40, .042, .036],
    [.14, 2.0, -.355, .03]], { n: 2, seg: 7, cor: () => rgb(0x3c5ea8) }); m.cor(0x1c2a5c, { mat: 'pele' });
    ovo(m, 0, 1.95, -.415, .05, .03, .025, { seg: 8 });
  for (const l of [1, -1]) { olho(m, [.066 * l, 1.985, -.395], [.25 * l, .02, -1], [0, 1, 0], .036, .032,
    { lado: l, branco: 0xeaf8ff, iris: [0x0a5a9a, 0x7af4ff], ri: .62, pup: 'redonda', palp: [.45, .4], R: .12, luz: 1, esp: .003 });
    m.usa('cabeca').cor(0x3a4a78); m.mecha([.15 * l, 2.12, -.12], [.40 * l, 2.14, -.10], [.38 * l, 2.42, -.18], .07, .062, { n: 7, seg: 7 });
    m.cor(0xe8f2ff); for (const [y, x] of [[2.135, .25], [2.17, .33]]) ovo(m, x * l, y, -.11, .022, .058, .058, { seg: 7 }); }
  m.usa('queixo').cor(K2, { mat: 'pele' }); ovo(m, 0, 1.80, -.30, .135, .065, .125,
    { seg: 12, def: n => { if (n[1] > .4) n[1] = .4; return n; }, cor: n => mixc(K1, K2, .5 + n[1] * .5 - n[2] * .3) });
    m.cor(0x7a1c3a, { mat: 'pele', contorno: 0 }); ovo(m, 0, 1.823, -.31, .10, .012, .10, { seg: 10 }); m.cor(0xfffbe8);
    for (const l of [1, -1]) { m.mecha([.085 * l, 1.81, -.40], [.10 * l, 1.86, -.425], [.092 * l, 1.915, -.41], .024, .02, { n: 4, seg: 6 });
    for (const x of [.02, .052]) m.mecha([x * l, 1.82, -.415], [x * l, 1.84, -.42], [x * l, 1.853, -.415], .012, .01, { n: 2, seg: 4 });
    } m.usa('cabeca').cor(0x2a1030, { mat: 'chapado', contorno: 0 }); disco(m, [0, 1.858, -.385], [0, -.5, -1], [0, 1, 0], .10, .04, { R: .2 });
  m.usa('cabeca'); for (const [x, y, z, nx, ny, nz, L] of [[0, 2.2, -.2, 0, .8, -.5, .2], [.09, 2.18, -.18, .5, .7, -.4, .2],
    [-.09, 2.18, -.18, -.5, .7, -.4, .2], [0, 2.2, -.06, 0, .9, .3, .26], [.19, 2.0, -.2, 1, 0, -.2, .22], [-.19, 2.0, -.2, -1, 0, -.2, .22],
    [.18, 1.88, -.24, .9, -.2, -.3, .2], [-.18, 1.88, -.24, -.9, -.2, -.3, .2]]) tufo(m, x, y, z, nx, ny, nz, L, .085, P3, ny > .5 ? .2 : -.5);
    m.usa('queixo'); for (const x of [-.09, -.045, 0, .045, .09]) tufo(m, x, 1.775, -.36 + abs(x) * .5, x * 2, 0, -.6, .24 - abs(x), .055, P3, -1);
  // braços compridos e pernas curtas
  m.dupla((l, s) => { m.cor(P2, { mat: 'cabelo' }); membro(m, ['braco' + s, 'ante' + s],
    [[.40, 1.70, .0, .20], [.60, 1.18, .0, .135], [.62, .74, -.02, .115]], { seg: 10, bar: [1.0, 1.15], cor: (t, k, p) => pelo(k * .3, p[1] + .1) });
    for (const [b, y, x, r, n] of [['braco', 1.72, .48, .18, 5], ['braco', 1.42, .56, .15, 4], ['ante', 1.12, .60, .14, 5],
    ['ante', .94, .61, .14, 5]]) for (let i = 0; i < n; i++) { const a = (i / n) * PI2 + y * 3; m.usa(b + s);
    tufo(m, x + cos(a) * r * .8, y, sen(a) * r * .8, cos(a), .1, sen(a), .27, .115, pelo(.1, y + .15)); }
    m.usa('mao' + s).cor(K2, { mat: 'pele' }); mao(m, .62, .74, -.02, .2, l, { n: 4, garra: 0x1c2a5c });
    m.cor(P2, { mat: 'cabelo' }); membro(m, ['coxa' + s, 'canela' + s], [[.19, .98, 0, .17], [.21, .52, -.02, .13], [.21, .13, .0, .10]],
      { seg: 9, cor: (t, k, p) => pelo(k * -.3 - .2, p[1] + .5) });
      for (const [b, y, n] of [['coxa', .82, 4], ['canela', .46, 4], ['canela', .30, 5]]) for (let i = 0; i < n; i++) { const a = i / n * PI2 + y * 5;
      m.usa(b + s); tufo(m, .21 + cos(a) * .1, y, sen(a) * .1, cos(a), .1, sen(a), .22, .105, pelo(-.1, y + .6));
      } m.usa('pe' + s).cor(K2, { mat: 'pele' }); ovo(m, .21, .065, -.09, .115, .065, .19, { seg: 10, cor: n => mixc(K1, K2, .5 + n[1] * .5) });
      for (const x of [-.07, 0, .07]) { m.cor(K2, { mat: 'pele' }); ovo(m, .21 + x, .05, -.26, .042, .045, .055, { seg: 7 });
      m.cor(0x1c2a5c, { contorno: .5 }); m.mecha([.21 + x, .06, -.29], [.21 + x, .06, -.33], [.21 + x, .02, -.355], .022, .018, { n: 3, seg: 4 });
      } });
  return acaba(m, 0, .3);
};
function animaYeti(e, p, t) {
  const a = vivo(e, t), g = golpe(e), r = sen(t * 1.4 + a.s); andaGente(p, e, a, t,
    { passo: 2.8, amp: .5, curva: .30, peso: .09, abre: .22, frente: .28, cot: .25, balanco: 2.6, tam: 2, vr: 1.4, joelho: .14, braco: .7 });
    p.s('peito', 1 + r * .02, 1 + r * .015, 1 + r * .035);
    if (g.on) { gesto(p, g.n === 'pancada' ? 'esmaga' : g.n === 'neve' ? 'lanca' : g.n === 'urro' ? 'ruge' : 'gira', g.A, g.I);
    if (g.n === 'pancada') p.t('raiz', 0, .12 * g.A * (1 - g.I) - .06 * g.I, 0); }
  p.r('queixo', -(.04 + (r * .5 + .5) * .05 + g.A * .25 + g.I * (g.n === 'urro' ? .7 : .35) + a.dor * .4)); dor(p, a, .6);
    tomba(p, e, { frente: 1, alt: 2 }); aviso(e, g, [.6, .85, 1], t);
}
bicho('yeti', { nome: 'Iéti', w: .75, h: 2.4, hp: 130, dano: 18, vel: 2.9, def: 4, xp: 55, elem: 'gelo', fraco: { fogo: 1.7 }, peso: .3, tMorte: 1.3,
  traco: 1.2, saque: [['pele_boreal', 1, 1, 3], ['prata_bruta', .4, 1, 2], ['carne_crua', .6, 1, 3], ['eter', .08, 1, 1]], moedas: [8, 20],
  comp: { tipo: 'perseguidor', visao: 16, territorio: 14 }, golpes: [{ nome: 'varre', tipo: 'corpo', alc: 3, dano: 16, prep: .6, dur: .22, rec: .7,
  cd: 1.8, raio: 2.8, arco: 180 }, { nome: 'pancada', tipo: 'area', alc: 3.4, dano: 22, prep: .85, dur: .2, rec: .9, cd: 4.5, raio: 3.6, treme: .5 },
  { nome: 'neve', tipo: 'projetil', alc: 18, min: 6, dano: 14, prep: .85, dur: .15, rec: .7, cd: 5, vel: 16, elem: 'gelo', raio: .6, parabola: 1 },
  { nome: 'urro', tipo: 'sopro', alc: 6, dano: 10, prep: .7, dur: .8, rec: .5, cd: 10, elem: 'gelo', raio: 5, efeito: 'lento' }],
  nasce: { dims: ['auren'], biomas: ['boreal', 'geleiras'], dia: 1, noite: 1, peso: 2, grupo: [1, 1], max: 2 }, anima: animaYeti,
  extra(e, R, cam, G, p) { const g = golpe(e); estrela(e, R, g, p.ponto('maoD', [.62, .5, -.1]), .9, [.8, .95, 1]); } });

// ================= golem de pedra e runas =================
const J_GOL = { q: .86, t: 1.05, p: 1.22, n: 1.78, c: 1.80, hz: -.16, nz: -.1, ox: .52, oy: 1.60, coy: 1.10, my: .66, cox: .64, mx: .66, cx: .22,
  jo: .48, to: .16 };
Reg.modelo.golem = () => {
  const m = ossosGente(new Malha(), J_GOL), A1 = 0x6c7296, A2 = 0xa6abc2, A3 = 0xece8ea, MG = 0x62b04a,
    pd = (n, p, mg = .55) => n[1] > mg && h01(Math.round(p[0] * 9), Math.round(p[1] * 9), Math.round(p[2] * 9), 5) > .22 ? mixc(MG, 0xa8e070,
    n[1] * .6 * h01(Math.round(p[0] * 30), 1, Math.round(p[2] * 30), 2)) : mixc(mixc(A1, A2, .5 + n[1] * .6), A3,
    Math.max(0, n[1] + n[0] * .3 - .3) * .6), PD = (x, y, z, a, b, c, s, o) => { m.cor(A2);
    rocha(m, x, y, z, a, b, c, s, { q: .5, rug: .10, seg: 8, nv: 5, cor: pd, ...o }); },
    LZ = (x, y, z, r) => { m.cor(0x4af0e0, { mat: 'energia', contorno: 0 });
    ovo(m, x, y, z, r, r, r, { seg: 7, cor: n => mixc(0x18a8c8, 0xd0fff8, .5 + n[1] * .5) }); };
  const runa = (x, y, z, s, L, rz = 0, ry = 0) => m.em({ p: [x, y, z], r: [0, ry, rz], s },
    () => { m.cor(0x5af8e8, { mat: 'energia', contorno: 0 }); for (const [a, b] of L) liso(m, [[...a, 0, .11, .06], [...b, 0, .11, .06]],
    { n: 1, seg: 4, bola: [0, 0], cima: [0, 0, 1] }); });
  m.usa('peito'); PD(0, 1.52, .0, .50, .34, .36, 3, { seg: 10, nv: 7 }); PD(.34, 1.74, .08, .22, .17, .24, 5); PD(-.36, 1.72, .06, .24, .20, .26, 6);
    PD(0, 1.46, .24, .34, .28, .2, 8); LZ(0, 1.20, 0, .15); runa(0, 1.50, -.375, .15,
    [[[0, 1], [0, -1]], [[0, 1], [.75, .4]], [[.75, .4], [0, -.05]], [[0, -.2], [-.75, -.75]]]); m.usa('tronco'); PD(0, 1.10, 0, .27, .12, .22, 9);
    m.usa('quadril'); PD(0, .88, 0, .34, .16, .26, 10); LZ(0, .99, 0, .13);
  m.usa('cabeca'); PD(0, 1.96, -.18, .21, .18, .2, 11, { seg: 8 }); PD(0, 2.04, -.33, .19, .055, .09, 12); PD(0, 1.83, -.27, .15, .07, .12, 13);
    m.cor(0x14182e, { mat: 'chapado', contorno: 0 }); m.caixa(0, 1.945, -.375, .30, .085, .03, .01); m.cor(0x8afff4, { mat: 'energia', contorno: 0 });
    for (const l of [1, -1]) disco(m, [.075 * l, 1.945, -.395], [0, 0, -1], [0, 1, 0], .036, .028, { seg: 6, aneis: 1 });
  for (const [x, z, h, r, tx, tz] of [[-.36, .12, .46, .075, -.25, .2], [-.24, .2, .32, .055, .1, .45],
    [-.48, .16, .30, .05, -.6, .1]]) m.usa('peito').cor(0x6af0ec, { mat: 'metal', emis: .25 }).em({ p: [x, 1.80, z], r: [tz, 0, -tx] },
    () => { const k = m.P.length / 3; m.torno([[r * .7, 0], [r, h * .65], [.001, h]], 0, 0, 0, 6, { duro: 1 });
    pinta(m, k, (p, n) => mixc(0x1888b0, 0xd8fffa, .45 + n[1] * .4 + n[0] * .35), 1); });
  m.usa('peito').cor(0x3f8a44); for (const [x, y, z] of [[.30, 1.90, .02], [.42, 1.88, .12]]) for (let i = 0; i < 4;
    i++) { const a = i / 4 * PI2 + x * 9; liso(m, [[x, y, z, .016, .006], [x + cos(a) * .06, y + .12, z + sen(a) * .06, .022, .005],
    [x + cos(a) * .15, y + .13, z + sen(a) * .15, .003]], { n: 2, seg: 5, cima: [0, 1, 0], cor: t => mixc(0x2f7a40, 0xb8f07a, t) });
    } m.cor(0xffe0f0); for (let i = 0; i < 5; i++) { const a = i / 5 * PI2;
    ovo(m, .34 + cos(a) * .035, 2.02, .06 + sen(a) * .035, .028, .012, .028, { seg: 6, nv: 4 }); } m.cor(0xffc840);
    ovo(m, .34, 2.03, .06, .02, .016, .02, { seg: 6, nv: 4 });
  m.dupla((l, s) => { m.usa('braco' + s); LZ(.54, 1.60, 0, .13); PD(.60, 1.42, 0, .165, .22, .18, 20 + l); m.usa('ante' + s); LZ(.64, 1.12, 0, .11);
    PD(.66, .92, -.01, .185, .24, .20, 23 + l, { seg: 8, nv: 6 }); runa(.66, .92, -.215, .085,
    l > 0 ? [[[-.6, .8], [.6, .8]], [[0, .8], [0, -.9]], [[-.5, -.3], [.5, 0]]] : [[[-.5, 1], [.5, .3]], [[.5, .3], [-.5, -.3]],
    [[-.5, -.3], [.5, -1]]]); m.usa('mao' + s); LZ(.66, .67, 0, .10); PD(.66, .50, -.02, .20, .17, .20, 26 + l);
    for (const z of [-.12, .0, .12]) PD(.64, .335, -.02 + z, .10, .065, .062, 30 + z * 50, { seg: 6, nv: 4 });
    PD(.50, .46, -.16, .07, .1, .07, 33, { seg: 6, nv: 4 });
    m.usa('coxa' + s); LZ(.22, .82, 0, .11); PD(.23, .64, 0, .16, .17, .17, 40 + l); m.usa('canela' + s); LZ(.23, .47, 0, .10);
      PD(.24, .29, 0, .175, .17, .19, 43 + l); m.usa('pe' + s); PD(.245, .085, -.06, .20, .09, .27, 46 + l); }); return acaba(m, 0, .3);
};
function animaGolem(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), r = sen(t * 1.2 + a.s);
    andaGente(p, e, a, t, { passo: 3.4, amp: .42, curva: .12, peso: .10, abre: .10, balanco: 3, tam: 3, vr: 1.2, braco: .6, cot: .1 });
    for (const [S, l] of [['D', 1], ['E', -1]]) { p.t('braco' + S, l * (.01 + r * .012), sen(t * 1.6 + l) * .015, 0);
    p.t('ante' + S, l * .01, sen(t * 1.6 + l - .6) * .018 - .01, 0); p.t('mao' + S, 0, sen(t * 1.6 + l - 1.2) * .02 - .01, 0);
    } p.t('cabeca', 0, .02 + r * .012, 0);
  if (g.on) { gesto(p, g.n === 'soco' ? 'soco' : g.n === 'pedrada' ? 'lanca' : 'esmaga', g.A, g.I); if (g.n === 'soco') p.t('maoD', 0, -.35 * g.I, 0);
    p.s('peito', 1 + g.A * .05); }
  if (q) { const k = smooth(0, .4, q); p.t('quadril', 0, -.66 * k, 0);
    const L = [['peito', 0, -.18, 0, .4], ['cabeca', .3, -1.0, -.5, 1.4], ['bracoD', .3, -.85, .1, .9], ['bracoE', -.3, -.85, -.1, -1.1],
    ['anteD', .15, -.2, .2, 1], ['anteE', -.2, -.2, -.3, 1], ['coxaD', .15, 0, 0, .5], ['coxaE', -.15, 0, .1, -.5]];
    for (const [b, x, y, z, w] of L) { p.t(b, x * k, y * k * k, z * k).soma(b, w * k, w * .6 * k, -w * k); } } if (a.dor) p.soma('peito', a.dor * .12,
    0, 0); aviso(e, g, [1, .6, .3], t);
}
bicho('golem', { nome: 'Golem rúnico', w: .8, h: 2.2, hp: 150, dano: 20, vel: 2.0, def: 8, xp: 60, elem: 'terra',
  fraco: { agua: 1.4, eter: 1.4, vento: 1.2 }, peso: .1, tMorte: 1.6, traco: 1.2,
  saque: [['pedra', .9, 4, 9], ['ferro_bruto', .7, 1, 4], ['prata_bruta', .35, 1, 2], ['eter', .3, 1, 1]].filter(q => ID[q[0]] !== undefined),
  moedas: [6, 18], comp: { tipo: 'guarda', visao: 13, territorio: 12 },
  golpes: [{ nome: 'soco', tipo: 'corpo', alc: 3, dano: 18, prep: .7, dur: .18, rec: .8, cd: 2, raio: 2.2 },
  { nome: 'tremor', tipo: 'area', alc: 4, dano: 22, prep: 1, dur: .25, rec: 1, cd: 5, raio: 4.5, treme: .6, elem: 'terra' },
  { nome: 'pedrada', tipo: 'projetil', alc: 18, min: 6, dano: 16, prep: 1, dur: .15, rec: .8, cd: 6, vel: 15, raio: .6, parabola: 1, elem: 'terra' }],
  nasce: { dims: ['auren'], biomas: ['campos', 'canion', 'cristal', 'pilares'], dia: 1, noite: 1, caverna: 1, peso: 1.5, grupo: [1, 1], max: 2 },
  anima: animaGolem, extra(e, R, cam, G, p) { const g = golpe(e); estrela(e, R, g, p.ponto('maoD', [.66, .4, -.2]), .9, [.6, 1, .95]);
  if (g.A > .1) clarao(R, p.ponto('peito', [0, 1.5, -.4]), .9 * g.A, [.2, .8, .75], 0, .6, 'mz_halo'); } });

// ================= autômato desgovernado =================
const J_AUT = { q: .82, t: .94, p: 1.10, n: 1.50, c: 1.55, ox: .40, oy: 1.36, coy: 1.02, my: .68, cox: .44, mx: .45, cx: .18, jo: .46, to: .12 };
Reg.modelo.automato = () => {
  const m = ossosGente(new Malha(), J_AUT); m.osso('lente', 'cabeca', 0, 1.70, -.2).osso('corda', 'peito', 0, 1.26, .34).osso('serra', 'maoE', -.45,
    .50, -.06).osso('engD', 'peito', .40, 1.40, 0).osso('engE', 'peito', -.40, 1.40, 0).osso('ponteiro', 'peito', .17, 1.42, -.305).osso('cano',
    'peito', 0, 1.6, .2); for (let i = 0; i < 3; i++) m.osso('dedo' + i, 'maoD', .45 + [-.07, .07, 0][i], .56, [-.05, -.05, .08][i]);
  const L1 = 0x8a5426, L2 = 0xdc9f42, L3 = 0xffe08a, C1 = 0xb4623c, F1 = 0x3c4260, F2 = 0x7a82a0, LAT = () => m.cor(L2, { mat: 'metal' }),
    FER = () => m.cor(F2, { mat: 'metal' }), lat = (t, s, p, c) => mixc(mixc(L1, L2, .55 + s * .35), L3, Math.max(0, (c || 0) * .4 + s * .2)),
    reb = (x, y, z, r = .018) => { m.cor(L3, { mat: 'metal', contorno: .4 }); ovo(m, x, y, z, r, r, r, { seg: 5, nv: 4 }); };
  // caldeira: barril com aros, porta da fornalha e manômetro
  m.usa('peito'); LAT(); volta(m, 20, 9, (u, v) => { const a = -u * PI2,
    k = [.20, .285, .32, .335, .335, .325, .30, .24, .14, .06][Math.round(v * 9)],
    y = [1.02, 1.05, 1.13, 1.22, 1.32, 1.40, 1.48, 1.54, 1.58, 1.59][Math.round(v * 9)]; return [cos(a) * k, y, sen(a) * k * .9]; },
    { cor: (u, v) => mixc(mixc(L1, L2, v * 1.3), L3, Math.max(0, cos((u - .62) * PI2)) * .5) }); m.cor(C1, { mat: 'metal' });
    voltas(m, .325, .022, 1.12, { fz: .9, seg: 20 }); voltas(m, .325, .022, 1.42, { fz: .9, seg: 20 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2 + .13;
    if (sen(a) > -.75) for (const y of [1.12, 1.42]) reb(cos(a) * .346, y, sen(a) * .312); }
  m.cor(F1, { mat: 'metal' }); m.em({ p: [-.05, 1.255, -.285], r: [Math.PI / 2, 0, 0] }, () => { m.cone(0, -.0, 0, .13, .13, .03, 16); });
    m.cor(0xff8a2a, { mat: 'chapado', emis: .5, contorno: 0 });
    disco(m, [-.05, 1.255, -.319], [0, 0, -1], [0, 1, 0], .10, .10, { cor: (x, y) => mixc(0xffe890, 0xf0501c, Math.hypot(x, y)) });
    m.cor(F1, { mat: 'metal' }); for (const y of [-.05, 0, .05]) m.caixa(-.05, 1.255 + y, -.326, .2, .018, .014, .004);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; reb(-.05 + cos(a) * .115, 1.255 + sen(a) * .115, -.318, .012); }
  m.cor(L3, { mat: 'metal' }); m.em({ p: [.17, 1.42, -.255], r: [Math.PI / 2, 0, 0] }, () => m.cone(0, 0, 0, .062, .062, .035, 14));
    m.cor(0xfff8e8, { mat: 'chapado', contorno: 0 }); disco(m, [.17, 1.42, -.294], [0, 0, -1], [0, 1, 0], .05, .05,
    { aneis: 1, cor: () => [.6, .58, .52] }); m.usa('ponteiro').cor(0xe02a3a, { mat: 'chapado', contorno: 0 });
    m.caixa(.17, 1.442, -.30, .008, .05, .005);
  // chaminés, chave de corda e barriga de fole
  m.usa('cano'); for (const [x, h, r] of [[.13, .42, .055], [-.12, .30, .045]]) { m.cor(C1, { mat: 'metal' });
    liso(m, [[x, 1.34, .24, r], [x * 1.15, 1.44, .34, r], [x * 1.15, 1.56, .36, r], [x * 1.15, 1.48 + h, .36, r]], { n: 2, seg: 9, bola: [0, 0] });
    m.cor(L2, { mat: 'metal' }); voltas(m, r * 1.05, .016, 1.48 + h, { x: x * 1.15, z: .36, seg: 10 });
    voltas(m, r * 1.05, .012, 1.62, { x: x * 1.15, z: .36, seg: 10 }); m.cor(0x1a1428, { mat: 'chapado', contorno: 0 });
    m.tampa(x * 1.15, 1.485 + h, .36, r * .85, 8, 1); }
  m.usa('corda').cor(L3, { mat: 'metal' }); m.em({ p: [0, 1.26, .28], r: [Math.PI / 2, 0, 0] },
    () => { m.cone(0, 0, 0, .035, .035, .2, 9); for (const l of [1, -1]) { const c = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2; c.push([cos(a) * .085, sen(a) * .07]);
    } m.em({ p: [.085 * l, .22, 0] }, () => { liso(m, c.concat([c[0]]).map(q => [q[0], q[1], 0, .024]), { n: 1, seg: 6, bola: [0, 0] }); }); } });
    m.usa('tronco').cor(0x5a3040); for (let i = 0; i < 4; i++) voltas(m, .17, .042, .93 + i * .045,
    { fz: .9, seg: 14, cor: () => mixc(0x3c2036, 0x8a4a52, (i % 2) * .8) }); m.usa('quadril'); LAT();
    volta(m, 16, 5, (u, v) => { const a = -u * PI2, k = [.10, .20, .25, .25, .20, .12][Math.round(v * 5)],
    y = [.72, .74, .80, .87, .91, .92][Math.round(v * 5)]; return [cos(a) * k, y, sen(a) * k * .85]; }, { cor: (u, v) => mixc(L1, L2, v * 1.2) });
  // cabeça de escafandro com uma lente
  m.usa('pescoco'); FER(); m.cone(0, 1.52, 0, .10, .10, .08, 12); m.usa('cabeca'); LAT();
    ovo(m, 0, 1.70, -.0, .195, .17, .195, { seg: 18, nv: 11, cor: n => mixc(mixc(L1, L2, .6 + n[1] * .5), L3, Math.max(0, n[1] + n[0] * .3 - .3)) });
    m.cor(C1, { mat: 'metal' }); voltas(m, .19, .020, 1.605, { seg: 18 });
    liso(m, [[0, 1.80, -.14, .014, .02], [0, 1.88, -.02, .016, .026], [0, 1.84, .12, .014, .02], [0, 1.72, .195, .012]], { n: 2, seg: 6 });
    for (const l of [1, -1]) { m.cor(F2, { mat: 'metal' }); m.em({ p: [.18 * l, 1.70, 0], r: [0, 0, -Math.PI / 2 * l] },
    () => m.cone(0, 0, 0, .07, .055, .05, 10)); m.cor(C1, { mat: 'metal' });
    liso(m, [[.225 * l, 1.71, 0, .012], [.27 * l, 1.82, .0, .01], [.26 * l, 1.98, .02, .008]], { n: 1, seg: 5 });
    m.cor(0xff5a3a, { mat: 'energia', contorno: 0 }); ovo(m, .26 * l, 1.99, .02, .022, .022, .022, { seg: 6 }); }
  m.cor(F1, { mat: 'metal' }); for (const x of [-.06, -.02, .02, .06]) m.caixa(x, 1.60, -.182 + x * x * 3, .016, .055, .02, .005);
  m.usa('lente').cor(C1, { mat: 'metal' }); m.em({ p: [0, 1.715, -.14], r: [-Math.PI / 2, 0, 0] }, () => { m.cone(0, 0, 0, .125, .115, .085, 18); });
    m.cor(0x14122a, { mat: 'chapado', contorno: 0 }); disco(m, [0, 1.715, -.228], [0, 0, -1], [0, 1, 0], .10, .10, { aneis: 1 });
    m.cor(0x5af0e0, { mat: 'chapado', emis: .45, contorno: 0, slot: 1 });
    disco(m, [0, 1.715, -.232], [0, 0, -1], [0, 1, 0], .078, .078,
    { cor: (x, y) => { const r = Math.hypot(x, y); return r < .42 ? [1, 1, 1] : r < .75 ? [.62, .62, .62] : [.32, .32, .32]; } });
    m.cor(0xffffff, { mat: 'chapado', contorno: 0, emis: .3 }); disco(m, [.035, 1.75, -.238], [0, 0, -1], [0, 1, 0], .02, .016, { aneis: 1, seg: 8 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI2; reb(cos(a) * .112, 1.715 + sen(a) * .112, -.225, .010); }
  // ombros-engrenagem, braços de pistão, garra e serra
  for (const [l, s] of [[1, 'D'], [-1, 'E']]) { m.usa('eng' + s).cor(C1, { mat: 'metal' });
    m.em({ p: [.40 * l, 1.40, 0], r: [0, Math.PI / 2, 0] }, () => { m.extruda(rodaDentada(10, .19), .07, 0, 0, 0); m.cor(L3, { mat: 'metal' });
    for (const z of [1, -1]) disco(m, [0, 0, .042 * z], [0, 0, z], [0, 1, 0], .11, .11, { seg: 12, aneis: 1, cor: () => rgb(L2) });
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI2; m.cor(0x3a2434, { contorno: 0 });
    for (const z of [1, -1]) disco(m, [cos(a) * .07, sen(a) * .07, .046 * z], [0, 0, z], [0, 1, 0], .02, .02, { seg: 7, aneis: 1 }); } }); }
  m.dupla((l, s) => { m.usa('braco' + s); FER(); liso(m, [[.40, 1.36, 0, .05], [.44, 1.06, 0, .045]], { n: 1, seg: 8 }); LAT();
    liso(m, [[.425, 1.30, 0, .075], [.435, 1.13, 0, .075]], { n: 1, seg: 10, bola: [.4, .4], cor: lat }); m.usa('ante' + s); FER();
    ovo(m, .44, 1.03, 0, .075, .075, .075, { seg: 9 }); LAT(); liso(m,
    [[.443, .98, 0, .07], [.447, .92, 0, .115], [.45, .78, 0, .125], [.45, .72, 0, .09]], { n: 2, seg: 11, bola: [.3, .3], cor: lat });
    m.cor(C1, { mat: 'metal' }); voltas(m, .118, .016, .90, { x: .447, seg: 12 }); voltas(m, .124, .016, .79, { x: .45, seg: 12 });
    liso(m, [[.52, .98, .06, .016], [.585, .90, .07, .016], [.58, .78, .07, .016], [.52, .72, .05, .016]], { n: 2, seg: 6 }); });
  m.usa('maoD'); FER(); m.cone(.45, .56, 0, .085, .07, .14, 10); for (let i = 0; i < 3; i++) { m.usa('dedo' + i); LAT();
    const x = .45 + [-.07, .07, 0][i], z = [-.05, -.05, .08][i], dx = [-1, 1, 0][i], dz = [-.6, -.6, 1][i];
    liso(m, [[x, .57, z, .032], [x + dx * .07, .47, z + dz * .07, .034], [x + dx * .02, .35, z + dz * .02, .022],
    [x - dx * .02, .30, z - dz * .02, .006]], { n: 2, seg: 7, cor: lat }); }
  m.usa('maoE'); FER(); m.cone(-.45, .58, 0, .07, .07, .12, 10); m.caixa(-.45, .54, -.02, .05, .16, .12, .015);
    m.usa('serra').cor(0xc8d0e4, { mat: 'metal' }); m.em({ p: [-.45, .50, -.06], r: [0, Math.PI / 2, 0] },
    () => { m.extruda(rodaDentada(14, .20, .2).map(([x, y]) => [x, y]), .022, 0, 0, 0, { chanfro: .006 }); m.cor(C1, { mat: 'metal' });
    for (const z of [1, -1]) disco(m, [0, 0, .014 * z], [0, 0, z], [0, 1, 0], .07, .07, { seg: 10, aneis: 1 }); });
  m.dupla((l, s) => { m.usa('coxa' + s); FER(); liso(m, [[.18, .80, 0, .055], [.18, .48, 0, .045]], { n: 1, seg: 8 }); m.cor(C1, { mat: 'metal' });
    liso(m, [[.18, .74, 0, .08], [.18, .60, 0, .07]], { n: 1, seg: 9, bola: [.4, .4] }); m.usa('canela' + s); LAT();
    ovo(m, .18, .45, 0, .075, .075, .08, { seg: 9 }); liso(m, [[.18, .40, 0, .06], [.18, .28, .0, .105], [.18, .14, .0, .12]],
    { n: 2, seg: 10, bola: [.3, .3], cor: lat }); m.usa('pe' + s); m.cor(F2, { mat: 'metal' });
    liso(m, [[.18, .06, .12, .085, .06], [.18, .07, -.02, .12, .07], [.18, .055, -.20, .11, .05]],
    { n: 2, seg: 9, cor: (t, k) => mixc(F1, F2, .5 + k * .5) }); LAT();
    liso(m, [[.18, .075, -.16, .115, .055], [.18, .06, -.25, .09, .042]], { n: 1, seg: 9, cor: lat }); }); return acaba(m, 0, .3);
};
Reg.modelo.automato_vapor = () => { const m = ossosGente(new Malha(), J_AUT);
  m.osso('lente', 'cabeca', 0, 1.70, -.2).osso('corda', 'peito', 0, 1.26, .34).osso('serra', 'maoE', -.45, .50, -.06).osso('engD', 'peito', .40, 1.40,
  0).osso('engE', 'peito', -.40, 1.40, 0).osso('ponteiro', 'peito', .17, 1.42, -.305).osso('cano', 'peito', 0, 1.6, .2);
  for (let i = 0; i < 3; i++) m.osso('dedo' + i, 'maoD', .45, .56, 0); m.usa('cano'); m.cor(0xf4f4ff, { emis: .1 });
  lingua(m, [.15, 1.88, .36], [.18, 2.25, .5], [.1, 2.75, .85], .24, { perfil: t => .3 + t * .9, n: 7, seg: 9 });
  lingua(m, [-.14, 1.76, .36], [-.2, 2.05, .5], [-.12, 2.45, .8], .19, { perfil: t => .3 + t * .9, n: 7, seg: 9 }); return m; };
function animaAut(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), tt = Math.floor(t * 9) / 9, tq = h01(Math.floor(t * 9), e.id | 0, 1, 7),
    sus = tq > .86 ? (tq - .86) * 3 : 0; andaGente(p, e, a, t, { passo: 3.5, amp: .5, curva: .04, peso: .07, abre: .16, cot: .3, balanco: 2.2,
    tam: .5, vr: 6, joelho: .12 }); const f = sen(t * 11 + a.s) * .012; p.t('peito', 0, abs(f), 0);
    p.soma('cabeca', 0, (h01(Math.floor(t * 1.3 + a.s), e.id | 0, 2, 3) - .5) * 1.1 * (1 - a.at), sus * .5 + sen(tt * 5) * .03);
  p.r('corda', 0, 0, t * (1.5 + a.w * 3 + g.A * 14)); p.r('engD', t * (1.5 + a.w * 4 + g.A * 9), 0, 0).r('engE', -t * (1.5 + a.w * 4), 0, 0);
    p.r('serra', -t * (4 + g.A * 30 + g.I * 40), 0, 0); p.r('ponteiro', 0, 0, -1.2 + g.A * 2.3 + sen(t * 8) * .15);
    p.s('lente', 1 + g.A * .12, 1 + g.A * .12, 1 + g.A * .35);
    for (let i = 0; i < 3; i++) { const o = .1 + g.A * .55 - g.I * .3 + abs(sen(t * 2 + a.s)) * .1;
    p.r('dedo' + i, i < 2 ? -o * .4 : o, 0, i === 0 ? -o : i === 1 ? o : 0); }
  if (g.on) { if (g.n === 'serra') { gesto(p, 'gira', g.A, g.I);
    for (const b of ['braco', 'ante']) { const i = p.i(b + 'D') * 3, j = p.i(b + 'E') * 3;
    for (let k = 0; k < 3; k++) { const x = p.R[i + k], y = p.R[j + k]; p.R[j + k] = k ? -x : x; p.R[i + k] = k ? -y : y; } } p.soma('tronco', 0,
    1.7 * g.A - 1.6 * g.I, 0); } else if (g.n === 'jato') { p.soma('tronco', .25 * g.A - .35 * g.I, 0, 0);
    for (const [S, l] of [['D', 1], ['E', -1]]) p.soma('braco' + S, -.5 * g.I, 0, l * (.5 * g.A + .6 * g.I)); } else gesto(p, 'soco', g.A, g.I);
    if (g.n === 'soco') p.t('maoD', 0, -.5 * g.I, 0); }
  if (q) { const k = smooth(.15, .5, q); p.soma('tronco', -.5 * k, .3 * k, .3 * k); p.soma('cabeca', -.8 * k, .5 * k, .6 * k);
    p.t('quadril', 0, -.35 * k, 0); for (const S of ['D', 'E']) { p.soma('coxa' + S, .9 * k, 0, 0); p.soma('canela' + S, -1.5 * k, 0, 0);
    p.soma('braco' + S, -.3 * k, 0, 0); } p.t('raiz', q < .3 ? sen(t * 60) * .03 : 0, 0, 0); } dor(p, a, .8);
    e.pal = [0, g.on || a.dor > 0 || e.alvo ? (sus > 0 ? 0xff9a4a : 0xff4a3a) : 0x5af0e0]; aviso(e, g, [1, .5, .2], t);
}
bicho('automato', { nome: 'Autômato desgovernado', w: .48, h: 2.0, hp: 85, dano: 15, vel: 2.7, def: 6, xp: 40, elem: 'fogo',
  fraco: { raio: 1.7, agua: 1.4 }, peso: .35, tMorte: 1.4, saque: [['engrenagem_item', .9, 1, 3], ['latao_item', .5, 1, 2], ['carvao', .6, 1, 3],
  ['nucleo_vapor', .10, 1, 1]], moedas: [5, 15], comp: { tipo: 'perseguidor', visao: 15 },
  golpes: [{ nome: 'serra', tipo: 'corpo', alc: 2.4, dano: 15, prep: .6, dur: .3, rec: .5, cd: 1.6, raio: 2.2, arco: 160 },
  { nome: 'soco', tipo: 'investida', alc: 5, min: 2.4, dano: 17, prep: .75, dur: .25, rec: .7, cd: 4, vel: 10 },
  { nome: 'jato', tipo: 'sopro', alc: 4.5, dano: 12, prep: .8, dur: .7, rec: .6, cd: 7, elem: 'fogo', raio: 3.5 }],
  nasce: { dims: ['auren'], biomas: ['canion', 'brasas'], dia: 1, noite: 1, peso: 4, grupo: [1, 2], max: 4 }, anima: animaAut,
  extra(e, R, cam, G, p, L) { const g = golpe(e), q = morre01(e); veu(R,
    { malha: 'automato_vapor', mats: p.mats, modo: 'fumaca', luz: L, sem: e.ph, amp: .22, esc: .8, cor: [1, 1, 1, .15],
    alfa: e.alfa * (.8 + g.A * .8) * (1 - q * .7) }); estrela(e, R, g,
    g.n === 'serra' ? p.ponto('serra', [-.45, .4, -.25]) : p.ponto('maoD', [.45, .4, -.1]), .7, [1, .8, .5]); } });

// ================= cultista mascarado =================
const J_CUL = { q: .92, t: 1.02, p: 1.18, n: 1.46, c: 1.50, ox: .20, oy: 1.40, coy: 1.12, my: .90, cox: .26, mx: .27, cx: .09, jo: .48, to: .08 };
function ossosCul() { const m = ossosGente(new Malha(), J_CUL); m.osso('saia1', 'quadril', 0, .95, 0).osso('saia2', 'saia1', 0, .52, 0).osso('halo',
  'cabeca', 0, 1.68, .14).osso('orbes', 'peito', 0, 1.25, 0); for (let i = 0; i < 3;
  i++) m.osso('orbe' + i, 'orbes', cos(i / 3 * PI2) * .62, 1.25, sen(i / 3 * PI2) * .62); return m; }
Reg.modelo.cultista = () => {
  const m = ossosCul(), T1 = 0x2c1c4a, T2 = 0x5a2f6e, T3 = 0x9a4a8a, OU = 0xf0b040,
    pn = (t, s = 0) => mixc(mixc(T1, T2, .5 + s * .5), T3, Math.max(0, .35 - t)); let i0 = m.P.length / 3;
  m.usa('peito').cor(T2); liso(m, [[0, 1.46, .0, .10], [0, 1.38, .0, .19, .125], [0, 1.18, -.01, .165, .125], [0, 1.0, .0, .14, .115],
    [0, .92, .0, .15, .125]], { n: 2, seg: 14, bola: [1, 0], cor: pn }); veste(m, i0, p => p[1] > 1.16 ? 'peito' : p[1] > .99 ? 'tronco' : 'quadril');
    i0 = m.P.length / 3; m.usa('saia1').cor(T2);
  volta(m, 28, 8, (u, v) => { const a = -u * PI2, y = .95 - v * .93, k = 1 + .07 * cos(a * 9) * v, r = .148 + v * .26 + v * v * .08;
    return [cos(a) * r * k, y, sen(a) * r * k * .92 + v * .05]; },
    { cor: (u, v) => v > .93 ? OU : mixc(mixc(T3, T2, v * 2), T1, .5 - .5 * cos(u * PI2 * 9) * (v + .1)) });
    veste(m, i0, p => p[1] > .52 ? 'saia1' : 'saia2');
  // estola dourada com o rasgo do véu bordado
  m.usa('saia1').cor(0xf4ead6); i0 = m.P.length / 3; for (const l of [1, -1]) folha(m, 2, 5,
    (u, v) => { const y = .98 - v * .74, r = .165 + v * .24; return [(.028 + u * .07) * l * (1 + v * .5), y, -r * .96 - .012]; },
    { cor: (u, v) => u < .1 || u > .9 || v > .9 ? OU : v > .6 && v < .7 || v > .75 && v < .8 ? 0xc02a4a : 0xf4ead6 });
    veste(m, i0, p => p[1] > .52 ? 'saia1' : 'saia2'); m.usa('quadril').cor(OU, { mat: 'metal' }); voltas(m, .155, .022, .955, { fz: .85 });
    ovo(m, 0, .955, -.15, .045, .045, .025, { seg: 10 }); m.cor(0xff3a5a, { mat: 'energia', contorno: 0 });
    ovo(m, 0, .955, -.172, .022, .028, .012, { seg: 8 });
  m.usa('peito').cor(T1); volta(m, 18, 5, (u, v) => { const a = -u * PI2, r = lerp(.115, .30, v), y = 1.47 - v * v * .22 - v * .02;
    return [cos(a) * r * 1.02, y - Math.max(0, -sen(a)) * v * .06, .01 + sen(a) * r * .78]; }, { cor: (u, v) => v > .85 ? OU : mixc(T2, T1, v) });
  // capuz, máscara de porcelana com olho pintado e fenda dourada, auréola quebrada
  m.usa('cabeca').cor(T2); volta(m, 18, 9, (u, v) => { const a = -u * PI2, b = v * Math.PI / 2, fr = Math.max(0, -sen(a)),
    k = Math.pow(Math.max(0, cos(b)), .78), pt = v * v * v;
    return [cos(a) * (.175 + (1 - v) * .015) * k, 1.55 + .29 * sen(b) - (1 - v) * (.10 - fr * .05),
    .02 + sen(a) * .185 * k + pt * .06 - fr * (1 - v) * .02]; }, { cor: (u, v) => mixc(T1, T3, v * .6 + .2 * abs(sen(u * PI2 * 2))) });
    m.cor(0x0c0816, { mat: 'chapado', contorno: 0 }); ovo(m, 0, 1.645, -.03, .148, .175, .135, { seg: 12 });
  m.cor(0xfffaf0, { mat: 'metal' }); ovo(m, 0, 1.635, -.075, .115, .155, .12,
    { seg: 16, def: n => { if (n[1] < 0) n[0] *= 1 + n[1] * .35; if (n[2] > 0) n[2] *= .1; return n; },
    cor: n => mixc(0xb8a8d8, 0xfffaf0, .75 + n[1] * .3 - n[2] * .2) });
    const fc = (x, y) => [x, 1.635 + y, -.075 - .12 * Math.sqrt(Math.max(0, 1 - (x / .115) ** 2 - (y / .155) ** 2)) - .004];
    m.cor(0x1a0c24, { mat: 'chapado', contorno: 0 }); for (const l of [1, -1]) disco(m, fc(.045 * l, .0), [.38 * l, 0, -1], [l * .18, 1, 0], .034,
    .013, { R: .12, f: a => [cos(a), sen(a) * (1 - cos(a) * l * .3)] }); m.cor(0xff3a5a, { mat: 'chapado', emis: .5, contorno: 0 });
    for (const l of [1, -1]) disco(m, v3.mais(fc(.045 * l, 0), [0, 0, -1], .004), [.38 * l, 0, -1], [0, 1, 0], .010, .010, { seg: 8, aneis: 1 });
    m.cor(0xd02a4a, { mat: 'chapado', contorno: 0 }); disco(m, fc(0, .075), [0, .35, -1], [0, 1, 0], .016, .036,
    { R: .14, seg: 10, cor: () => [.55, .06, .14] }); m.cor(0xfff0c0, { mat: 'chapado', contorno: 0 });
    disco(m, v3.mais(fc(0, .075), [0, 0, -1], .004), [0, .35, -1], [0, 1, 0], .007, .012, { seg: 8, aneis: 1 });
    m.cor(OU, { mat: 'metal', contorno: 0 }); liso(m, [[.02, .13], [.035, .06], [.055, .035], [.05, -.03], [.075, -.06],
    [.06, -.10]].map(([x, y]) => [...fc(x, y), .0045]), { n: 1, seg: 4 }); m.cor(0xc02a4a, { mat: 'chapado', contorno: 0 });
    liso(m, [[-.03, -.088], [0, -.095], [.03, -.088]].map(([x, y]) => [...fc(x, y), .004]), { n: 1, seg: 4 });
  m.usa('halo').cor(OU, { mat: 'metal' }); for (const [a0, a1] of [[-.35, 1.2], [1.42, 2.9], [3.1, 3.55]]) { const P = [];
    for (let i = 0; i <= 7; i++) { const a = lerp(a0, a1, i / 7); P.push([cos(a) * .30, 1.68 + sen(a) * .30, .15, .016, .010]);
    } liso(m, P, { n: 1, seg: 6, cima: [0, 0, 1] }); } for (let i = 0; i < 9; i++) { const a = -.3 + i * .47; if (i === 3) continue;
    m.mecha([cos(a) * .30, 1.68 + sen(a) * .30, .15], [cos(a) * .36, 1.68 + sen(a) * .36, .15],
    [cos(a) * (i % 2 ? .40 : .48), 1.68 + sen(a) * (i % 2 ? .40 : .48), .15], .022, .012, { n: 2, seg: 5, cima: [0, 0, 1] }); }
  // mangas largas e mãos pálidas
  m.dupla((l, s) => { i0 = m.P.length / 3; m.usa('braco' + s).cor(T2);
    liso(m, [[.18, 1.40, 0, .075], [.25, 1.13, 0, .075], [.265, 1.03, -.01, .10, .12], [.275, .90, .0, .13, .17]],
    { n: 2, seg: 12, bola: [1, 0], cor: (t, k) => t > .94 ? OU : pn(.6 - t * .5, k) }); veste(m, i0, p => p[1] > 1.12 ? 'braco' + s : 'ante' + s);
    m.cor(0x0c0816, { mat: 'chapado', contorno: 0 }); m.usa('ante' + s).tampa(.275, .915, .0, .125, 10, -1);
    m.usa('mao' + s).cor(0xd8c8e8, { mat: 'pele' }); mao(m, .272, .93, -.02, .075, l, { n: 4, aberta: 1 }); }); return acaba(m, 0, .3);
};
Reg.modelo.cultista_orbe = () => { const m = ossosCul(); for (let i = 0; i < 3; i++) { m.usa('orbe' + i).cor(0xff3a7a, { emis: .15 });
  const x = cos(i / 3 * PI2) * .62, z = sen(i / 3 * PI2) * .62; m.caixa(x, 1.25, z, .11, .11, .11, .0); m.caixa(x + .06, 1.33, z, .04, .04, .04);
  m.caixa(x - .05, 1.16, z + .04, .03, .03, .03); } return m; };
function animaCul(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), r = sen(t * 1.8 + a.s), an = a.w;
    andaGente(p, e, a, t, { passo: 3, amp: .3, peso: 0, abre: .16, frente: .5, cot: .9, tam: .8 }); p.t('quadril', 0, r * .015 + an * .02, 0);
    p.soma('tronco', -.10 * an, 0, 0); const s = mola(a, 's', an * -.35 - a.c * .2 + g.I * .3, 50, 5);
    p.r('saia1', s * .35, 0, clamp(-a.giro * .05, -.2, .2)).r('saia2', s * .5 + sen(t * 2.2 + a.s) * .04, 0, sen(t * 1.6 + a.s) * .04);
    p.r('halo', 0, 0, sen(t * .7) * .1 + g.A * 1.5 + g.I * 1.5);
  if (g.on) gesto(p, g.n === 'lanca' ? 'cajado' : 'conjura', g.A, g.I); p.r('orbes', 0, t * (1.2 + g.A * 5), 0);
    for (let i = 0; i < 3; i++) { p.t('orbe' + i, -cos(i / 3 * PI2) * .25 * g.A, sen(t * 2 + i * 2.1) * .08 + .45 * g.A,
    -sen(i / 3 * PI2) * .25 * g.A).r('orbe' + i, t * 2 + i, t * 1.4, 0).s('orbe' + i, (1 + g.A * .5) * (1 - q)); }
  dor(p, a); if (q) { const k = smooth(0, .6, q); p.t('quadril', 0, -.62 * k, 0); p.soma('tronco', -.7 * k, 0, .2 * k);
    p.s('saia1', 1 + k * .4, 1 - k * .75, 1 + k * .4); p.soma('cabeca', -.5 * k, .3 * k, 0); } aviso(e, g, [1, .25, .5], t);
}
bicho('cultista', { nome: 'Devoto do Rasgo', w: .34, h: 1.9, hp: 46, dano: 14, vel: 2.6, def: 1, xp: 34, elem: 'sombra', fraco: { luz: 1.6 },
  tMorte: 1.1, saque: [['pergaminho', .5, 1, 2], ['essencia_sombra', .5, 1, 2], ['eter', .15, 1, 1], ['pocao_mana', .3, 1, 1]], moedas: [8, 22],
  comp: { tipo: 'atirador', visao: 20, dist: 10, medo: .2 }, golpes: [{ nome: 'lanca', tipo: 'projetil', alc: 18, dano: 14, prep: .75, dur: .15,
  rec: .55, cd: 2, vel: 17, elem: 'sombra', raio: .35, n: 1 }, { nome: 'circulo', tipo: 'area', alc: 15, dano: 18, prep: 1.2, dur: .3, rec: .8,
  cd: 6.5, elem: 'sombra', raio: 2.6, noalvo: 1 }, { nome: 'leque', tipo: 'projetil', alc: 14, dano: 9, prep: .95, dur: .2, rec: .6, cd: 5, vel: 13,
  elem: 'sombra', raio: .35, n: 3, leque: .5 }], nasce: { dims: ['auren', 'abismo'], biomas: ['umbral', 'pantano', 'cristal', 'abismo'], dia: 1,
  noite: 1, peso: 2.5, grupo: [1, 3], max: 4 }, anima: animaCul,
  extra(e, R, cam, G, p, L) { const g = golpe(e), q = morre01(e); if (q < 1) veu(R,
    { malha: 'cultista_orbe', mats: p.mats, modo: 'estatica', luz: L, sem: e.ph, esc: .5, alfa: 1, flash: e.brilho });
    const m = p.ponto('peito', [0, 1.5, -.55]); if (g.A > .05) clarao(R, m, 1.1 * g.A, [.9, .15, .45], 0, .7, 'mz_halo');
    estrela(e, R, g, p.ponto('cabeca', [0, 1.9, -.2]), .7, [1, .5, .75]); } });

// ================= cavaleiro umbral =================
const J_CAV = { q: 1.04, t: 1.16, p: 1.36, n: 1.70, c: 1.75, ox: .31, oy: 1.62, coy: 1.26, my: .92, cox: .36, mx: .38, cx: .12, jo: .55, to: .10 };
function ossosCav() { const m = ossosGente(new Malha(), J_CAV); m.osso('arma', 'maoD', .38, .85, 0).osso('capa1', 'peito', 0, 1.62, .17).osso('capa2',
  'capa1', 0, 1.24, .26).osso('capa3', 'capa2', 0, .84, .30).osso('saiaF', 'quadril', 0, 1.06, -.15).osso('saiaD', 'quadril', .16, 1.06,
  0).osso('saiaE', 'quadril', -.16, 1.06, 0); return m; }
// Chapa abaulada: capsula de metal com bordo claro. S como em liso; bordo pinta as pontas
const chapa = (m, S, cor, borda, o = {}) => { m.cor(cor, { mat: 'metal' });
  return liso(m, S, { n: 2, seg: 10, bola: [.35, .35], cor: (t, s, p,
  c) => t < (o.b0 ?? .08) || t > 1 - (o.b1 ?? .08) ? borda : mixc(escuro(cor, .45), claro(cor, .30), .45 + s * (o.f ?? -.35) + (c || 0) * .15),
  ...o }); };
Reg.modelo.cavaleiro_umbral = () => {
  const m = ossosCav(), N1 = 0x3a3560, N2 = 0x231f42, B_ = 0x9c86e8, RX = 0xb060ff;
  m.usa('tronco').cor(N2); for (let i = 0; i < 4; i++) voltas(m, .165 + i * .008, .032, 1.13 + i * .055,
    { fz: .78, seg: 14, cor: (u, v) => mixc(0x15122c, 0x4a4478, v) }); m.usa('peito').cor(N1, { mat: 'metal' });
    liso(m, [[0, 1.32, -.005, .185, .15], [0, 1.44, -.02, .25, .20], [0, 1.58, -.01, .27, .19], [0, 1.68, .01, .17, .13]],
    { n: 3, seg: 16, bola: [.2, .6], cor: (t, s, p, c) => { const cr = abs(p[0]) < .012 && s < 0,
    v = s < 0 && abs(abs(p[0]) - (1.70 - p[1]) * .62) < .014; return cr || v ? B_ : t < .07 ? B_ : mixc(N2, 0x6a62a0, .4 - s * .4 + t * .15); } });
  m.cor(0xc890ff, { mat: 'energia', contorno: 0 }); disco(m, [0, 1.52, -.222], [0, .1, -1], [0, 1, 0], .035, .055, { seg: 4, aneis: 1 });
    m.cor(N1, { mat: 'metal' }); voltas(m, .135, .035, 1.70, { fz: .9, seg: 14, cor: (u, v) => v < .5 ? B_ : N1 });
  // elmo: chifres para trás, viseira em T acesa, crista
  m.usa('cabeca'); m.cor(0x0a0616, { mat: 'chapado', contorno: 0 }); ovo(m, 0, 1.87, -.02, .115, .13, .125, { seg: 10 }); m.cor(N1, { mat: 'metal' });
    volta(m, 20, 9, (u, v) => { const a = -u * PI2, fr = Math.max(0, -sen(a)), b = lerp(-.95, Math.PI / 2, v), bi = Math.pow(fr, 5) * .055;
    return [cos(a) * .148 * Math.pow(Math.max(0, cos(b)), .7), 1.88 + .165 * sen(b) - (v < .1 ? fr * .035 : 0),
    -.005 + sen(a) * (.158 * Math.pow(Math.max(0, cos(b)), .7)) - bi * (1 - v)]; }, { cor: (u, v, p) => mixc(N2, 0x6a62a0, .3 + v * .5) });
    m.cor(0xe0a8ff, { mat: 'chapado', emis: .7, contorno: 0 }); for (const l of [1, -1]) disco(m, [.056 * l, 1.905, -.192], [.45 * l, .1, -1],
    [0, 1, 0], .058, .026, { f: a => [cos(a), sen(a) * (1 - cos(a) * l * .5) - cos(a) * l * .55] }); m.cor(0x0a0616, { mat: 'chapado', contorno: 0 });
    for (const y of [1.84, 1.815, 1.79]) for (const l of [1, -1]) m.em({ p: [.045 * l, y, -.193], r: [0, -.45 * l, 0] },
    () => m.caixa(0, 0, 0, .045, .009, .01));
  m.cor(B_, { mat: 'metal' }); liso(m, [[0, 1.78, -.23, .010, .014], [0, 1.92, -.205, .012, .018], [0, 2.06, -.09, .013, .03],
    [0, 2.07, .07, .013, .03], [0, 1.97, .17, .008]], { n: 2, seg: 6 });
    for (const l of [1, -1]) { m.cor(N2, { mat: 'metal' }); liso(m,
    [[.13 * l, 1.94, .0, .042], [.25 * l, 2.01, .06, .036], [.31 * l, 2.17, .15, .025], [.27 * l, 2.36, .22, .004]],
    { n: 3, seg: 7, cor: t => mixc(N2, B_, t * t) }); m.cor(B_, { mat: 'metal' });
    m.mecha([.135 * l, 1.86, .03], [.22 * l, 1.86, .1], [.26 * l, 1.92, .22], .03, .014, { n: 4, seg: 5 }); }
  // ombreiras em três lâminas com espinho, braços, manoplas
  m.dupla((l, s) => { m.usa('braco' + s); [[.335, 1.665, .165, .105], [.375, 1.60, .145, .085],
    [.395, 1.53, .125, .07]].forEach(([x, y, r, h], i) => { m.cor(N1, { mat: 'metal' });
    m.em({ p: [x, y, 0], r: [0, 0, -.42] }, () => ovo(m, 0, 0, 0, r, h, r * .95,
    { seg: 14, nv: 7, def: n => { if (n[1] < -.15) { n[1] = -.15; } return n; }, cor: n => n[1] < .02 ? B_ : mixc(N2, 0x766eb0, n[1] * .9) })); });
    m.cor(B_, { mat: 'metal' }); m.mecha([.36, 1.74, 0], [.46, 1.83, .02], [.52, 1.98, .07], .04, .034, { n: 5, seg: 6 });
    m.mecha([.43, 1.68, .03], [.52, 1.72, .05], [.59, 1.80, .10], .03, .026, { n: 4, seg: 6 });
    chapa(m, [[.33, 1.56, 0, .075], [.36, 1.30, 0, .062]], N2, N2); m.usa('ante' + s).cor(N1, { mat: 'metal' });
      ovo(m, .365, 1.26, 0, .072, .072, .075, { seg: 9, cor: n => mixc(N2, B_, .3 + n[1] * .4) });
      m.mecha([.40, 1.27, .03], [.45, 1.29, .08], [.47, 1.36, .13], .028, .024, { n: 4, seg: 5 });
      chapa(m, [[.367, 1.20, 0, .068], [.373, 1.10, 0, .085], [.378, .98, 0, .075], [.38, .955, 0, .09]], N1, B_, { b0: 0, b1: .16 });
      m.usa('mao' + s).cor(N2, { mat: 'metal' }); mao(m, .38, .95, 0, .11, l, { n: 4 });
    m.usa('coxa' + s); chapa(m, [[.12, 1.0, 0, .105, .11], [.125, .82, -.01, .105, .11], [.125, .60, -.01, .08, .085]], N1, B_, { b0: 0, b1: .1 });
      m.usa('canela' + s).cor(N1, { mat: 'metal' }); ovo(m, .125, .555, -.03, .08, .085, .08, { seg: 9, cor: n => mixc(N2, B_, .35 + n[1] * .5) });
      m.mecha([.125, .57, -.09], [.125, .60, -.15], [.125, .68, -.17], .028, .022, { n: 3, seg: 5 });
      chapa(m, [[.125, .50, .0, .075, .08], [.125, .36, .015, .095, .10], [.125, .14, .0, .07, .075]], N1, B_, { b0: 0, b1: .12 }); m.usa('pe' + s);
      m.cor(N2, { mat: 'metal' }); liso(m, [[.125, .07, .08, .065, .06], [.125, .06, -.05, .075, .058], [.125, .045, -.17, .062, .04],
      [.125, .035, -.28, .02, .02]], { n: 2, seg: 9, cor: (t, k) => mixc(N2, 0x6a62a0, .4 + k * .4) }); });
  // escarcelas e capa em farrapos
  for (const [b, x, z, ry] of [['saiaF', 0, -.16, 0], ['saiaD', .185, .0, -Math.PI / 2], ['saiaE', -.185, .0, Math.PI / 2]]) { m.usa(b);
    m.em({ p: [x, 1.07, z], r: [0, ry, 0] }, () => { m.cor(N1, { mat: 'metal' });
    for (let i = 0; i < 3; i++) { const y = -i * .095, w = .115 - i * .012;
    m.em({ p: [0, y, -.012 * i], r: [.08, 0, 0] }, () => { m.cor(N1, { mat: 'metal' });
    m.extruda([[-w, 0], [-w * .95, -.10], [0, -.135 - i * .01], [w * .95, -.10], [w, 0]], .022, 0, 0, 0, { chanfro: .010 });
    m.cor(B_, { mat: 'metal', contorno: 0 }); liso(m, [[-w * .92, -.096, -.012, .006], [0, -.128 - i * .01, -.014, .006],
    [w * .92, -.096, -.012, .006]], { n: 1, seg: 4 }); }); } }); } m.usa('quadril').cor(N2);
    liso(m, [[0, 1.10, 0, .16, .125], [0, 1.0, 0, .165, .125], [0, .94, 0, .10, .09]], { n: 1, seg: 12 }); m.cor(B_, { mat: 'metal' });
    voltas(m, .165, .02, 1.085, { fz: .78 });
  const i0 = m.P.length / 3; m.usa('capa1').cor(0x3a1f66);
    folha(m, 10, 11, (u, v) => { const x = (u - .5) * 2, rs = v > .99 ? abs(((u * 10) % 2) - 1) * .22 + .05 * sen(u * 31) : 0;
    return [x * (.27 + v * .24), 1.66 - v * 1.38 + rs, .16 + smooth(0, .25, v) * .09 + v * .10 + cos(x * 9) * .022 * v - abs(x) * .07 * (1 - v)]; },
    { cor: (u, v) => mixc(mixc(0x5a2f9a, 0x2a1650, v * 1.2 + .3 * abs(sen(u * 14))), 0xb060ff, Math.max(0, v - .82) * 3) });
    corrente(m, i0, ['capa1', 'capa2', 'capa3']);
  // montante com fio aceso
  m.usa('arma').cor(0x4a2a5a); liso(m, [[.38, .85, .30, .018], [.38, .85, -.12, .018]], { n: 1, seg: 7 }); m.cor(B_, { mat: 'metal' });
    ovo(m, .38, .85, .33, .035, .035, .04, { seg: 7 }); for (const l of [1, -1]) m.mecha([.38, .85, -.13], [.38, .85 + .14 * l, -.10],
    [.38, .85 + .24 * l, -.22], .032, .026, { n: 5, seg: 6, cima: [1, 0, 0] }); m.cor(RX, { mat: 'energia', contorno: 0 });
    ovo(m, .38, .85, -.14, .032, .032, .032, { seg: 8 });
  m.em({ p: [.38, .85, -.16], r: [0, Math.PI / 2, 0] }, () => { m.cor(0x2a2648, { mat: 'metal' });
    m.extruda([[0, -.055], [.18, -.075], [.30, -.05], [1.05, -.075], [1.38, 0], [1.05, .075], [.30, .05], [.18, .075], [0, .055]], .032, 0, 0, 0,
    { chanfro: .022 }); m.cor(0xc88aff, { mat: 'energia', contorno: 0 });
    m.extruda([[.08, -.010], [1.12, -.012], [1.2, 0], [1.12, .012], [.08, .010]], .036); }); return acaba(m, 0, .22);
};
Reg.modelo.cavaleiro_chama = () => { const m = ossosCav(); m.cor(0x9a40ff, { emis: .3 }); m.usa('cabeca');
  lingua(m, [0, 1.98, .06], [0, 2.3, .16], [.02, 2.6, .52], .11, { n: 7, seg: 8 });
  lingua(m, [0, 1.95, .12], [.03, 2.12, .32], [-.02, 2.22, .70], .10, { n: 6, seg: 8 }); m.usa('arma');
  for (const [z, r, h] of [[-.45, .06, .3], [-.8, .065, .34], [-1.15, .06, .36]]) lingua(m, [.38, .86, z], [.39, .98, z + .1], [.38, .87 + h, z + .3],
  r, { n: 6, seg: 7 }); m.usa('capa3'); for (const x of [-.36, -.12, .14, .37]) lingua(m, [x, .62, .33], [x * 1.05, .45, .38], [x, .2, .5], .07,
  { n: 5, seg: 6 }); return m; };
function animaCav(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), r = sen(t * 1.5 + a.s);
    andaGente(p, e, a, t, { passo: 2.8, amp: .5, curva: .06, peso: .06, abre: .20, cot: .25, balanco: 1.6, tam: 1.4, vr: 1.5, joelho: .05 });
    p.r('bracoD', .12 + a.w * .3, 0, .18).r('anteD', .30, 0, 0).r('arma', -.55 - a.w * .3 + a.c * -.3, 0, 0);
  if (g.on) { p.r('bracoD', .1, 0, .15).r('arma', .1 + g.A * .5, 0, 0);
    gesto(p, g.n === 'arco' ? 'gira' : g.n === 'carga' ? 'estoc' : g.n === 'onda' ? 'esmaga' : 'talho', g.A, g.I);
    if (g.n === 'talho' || g.n === 'onda') { p.r('bracoE', 0, 0, 0).soma('bracoE', 2.4 * g.A + .85 * g.I, g.I * -.3 - g.A * .3, .25 * g.A).r('anteE',
    .9 * g.A + .2 * g.I, 0, 0); } if (g.n === 'carga') p.r('arma', -1.0 * g.A - 1.45 * g.I, 0, 0);
    if (g.n === 'arco') p.r('arma', -1.4 * Math.max(g.A, g.I), 0, 0); }
  const cx = mola(a, 'c', -a.w * .38 - a.c * .55 - g.I * .5 + g.A * .25, 45, 5);
    p.r('capa1', cx * .5 - .02, 0, a.giro * -.05).r('capa2', cx * .5 + sen(t * 2 + a.s) * .05, 0, 0).r('capa3',
    cx * .45 + sen(t * 2 + a.s - .9) * .09, 0, 0); const f = sen(e.andou * 2.8) * a.w;
    p.r('saiaF', .1 + a.w * .25 + abs(f) * .2, 0, 0).r('saiaD', 0, 0, .1 + abs(f) * .1).r('saiaE', 0, 0, -.1 - abs(f) * .1);
  dor(p, a, .5); if (q) { const k = smooth(.1, .5, q); p.t('quadril', 0, -.50 * k, 0); p.soma('tronco', -.45 * k, 0, 0);
    p.soma('cabeca', -.5 * k, 0, .2 * k); for (const S of ['D', 'E']) { p.r('coxa' + S, (S === 'D' ? 1.35 : .1) * k, 0, 0);
    p.r('canela' + S, (S === 'D' ? -1.45 : -1.5) * k, 0, 0); } } aviso(e, g, [.9, .3, 1], t);
}
bicho('cavaleiro_umbral', { nome: 'Cavaleiro umbral', rotulo: 'Elite', elite: 1, w: .42, h: 2.15, hp: 190, dano: 21, vel: 3.1, def: 9, xp: 95,
  elem: 'sombra', fraco: { luz: 1.7, eter: 1.3 }, peso: .2, tMorte: 1.6,
  saque: [['essencia_sombra', 1, 2, 4], ['lingote_prata', .5, 1, 2], ['eter', .4, 1, 2], ['montante_ferro', .06, 1, 1],
  ['peitoral_umbral', .03, 1, 1], ['elmo_umbral', .03, 1, 1]].filter(q => ID[q[0]] !== undefined).concat([['corpo_umbral', .03, 1, 1],
  ['cabeca_umbral', .03, 1, 1], ['botas_umbral', .03, 1, 1]].filter(q => ID[q[0]] !== undefined)), moedas: [20, 45],
  comp: { tipo: 'guarda', visao: 18, territorio: 24, bloqueia: .25 },
  golpes: [{ nome: 'talho', tipo: 'corpo', alc: 2.9, dano: 21, prep: .62, dur: .18, rec: .6, cd: 1.6, raio: 2.4, elem: 'sombra' },
  { nome: 'arco', tipo: 'corpo', alc: 3.1, dano: 24, prep: .75, dur: .24, rec: .7, cd: 3.4, raio: 3, arco: 240, elem: 'sombra' },
  { nome: 'carga', tipo: 'investida', alc: 9, min: 4, dano: 26, prep: .8, dur: .4, rec: .8, cd: 6, vel: 15, elem: 'sombra' },
  { nome: 'onda', tipo: 'projetil', alc: 16, min: 5, dano: 22, prep: .9, dur: .18, rec: .8, cd: 7, vel: 15, elem: 'sombra', raio: .9 }],
  nasce: { dims: ['auren', 'abismo'], biomas: ['umbral', 'abismo', 'ossario'], noite: 1, peso: 1.2, grupo: [1, 1], max: 2 }, anima: animaCav,
  extra(e, R, cam, G, p, L) { const g = golpe(e), q = morre01(e); veu(R,
    { malha: 'cavaleiro_chama', mats: p.mats, modo: 'chama', luz: L, sem: e.ph, amp: .14, esc: .7, cor: [.22, .05, .9, .8],
    alfa: e.alfa * (1 + g.A * .8) * (1 - q) }); estrela(e, R, g, p.ponto('arma', [.38, .85, -1.45]), .9, [.85, .6, 1]);
    if (G.pl) G.pl.push({ x: e.x, y: e.y + 2, z: e.z, r: 5, c: [.35, .12, .7] }); } });

// ================= olho voador =================
function ossosOlho() { const m = new Malha(); m.osso('corpo', 'raiz', 0, .55, 0).osso('iris', 'corpo', 0, .55, 0).osso('palC', 'corpo', 0, .55,
  0).osso('palB', 'corpo', 0, .55, 0); for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('asa1' + s, 'corpo', .26 * l, .68, .12).osso('asa2' + s,
  'asa1' + s, .62 * l, 1.0, .18); for (let i = 0; i < 4; i++) { const a = i / 4 * PI2 + .78, x = cos(a) * .13, z = sen(a) * .13 + .05;
  m.osso('ta' + i, 'corpo', x, .30, z).osso('tb' + i, 'ta' + i, x * 1.25, .10, z * 1.25 + .02); } return m; }
Reg.modelo.olho = () => {
  const m = ossosOlho(), P1 = 0x4a1e5a, P2 = 0x8a3a8a, P3 = 0xd070a8, y0 = .55, R = .31; m.usa('corpo').cor(0xfff4ee, { mat: 'olho' });
    ovo(m, 0, y0, 0, R, R, R, { seg: 20, nv: 13, cor: n => { const v = abs(sen(Math.atan2(n[1], n[0]) * 7 + n[2] * 6));
    return n[2] < -.35 ? mixc(0xffe6e0, 0xfffaf4, .5 + n[1] * .5) : mixc(0xf07a80, 0xffd8d0, v); } });
  m.usa('iris'); const ds = (r, d, cor, o = {}) => { m.cor([1, 1, 1], { mat: 'chapado', contorno: 0, emis: o.emis || 0 });
    disco(m, [o.x || 0, y0 + (o.y || 0), -Math.sqrt(R * R - (o.x || 0) ** 2 - (o.y || 0) ** 2) - d], [(o.x || 0) / R, (o.y || 0) / R, -1], [0, 1, 0],
    r, o.ry || r, { R: R, seg: o.seg || 22, aneis: o.an || 3, cor: typeof cor === 'function' ? cor : () => rgb(cor) }); }; ds(.185, .004, 0x3a0a2a);
    ds(.17, .008, (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x);
    return mixc(mixc(0xffd23a, 0xff5a1a, r * 1.1), 0xa01838, r > .8 ? .8 : abs(sen(a * 9)) * .35 * r); }, { emis: .12, seg: 28 });
    ds(.040, .012, 0x180614, { ry: .125 }); ds(.036, .017, 0xffffff, { x: -.065, y: .075, an: 1, seg: 10, emis: .3 });
    ds(.016, .017, 0xffffff, { x: .06, y: -.07, an: 1, seg: 8, emis: .2 });
  // pálpebras: duas conchas que fecham sobre o globo
  for (const [b, s] of [['palC', 1], ['palB', -1]]) { m.usa(b).cor(P2, { mat: 'pele' }); const i0 = m.P.length / 3;
    m.grade(16, 6, (u, v) => { const lon = (u - .5) * Math.PI * 1.55, lat = lerp(.0, Math.PI, v), r = R * 1.07 + .012 * sen(v * Math.PI);
    const y = sen(lat) * cos(lon * .45), q = cos(lat); const X = sen(lon) * Math.sqrt(Math.max(0, 1 - (sen(lat) * .98) ** 2 * .0)) * sen(clamp(lat,
    .12, 3.02)) * .0 + sen(lon) * lerp(1, .55, sen(lat)); const n = X34.un([X, y * 1.05 + .02, -q * cos(lon) * 1.0 + (v > .5 ? 0 : 0)]);
    return [n[0] * r, y0 + n[1] * r * s, n[2] * r]; }, { cores: null }); pinta(m, i0, (p) => mixc(P3, P1, smooth(-.3, .25, p[2]) + .1)); }
  m.usa('palC'); for (const x of [-.18, -.09, 0, .09, .18]) { const z = -Math.sqrt(Math.max(.01, (R * 1.08) ** 2 - x * x));
    m.cor(0x2a0e34, { contorno: .5 }); m.mecha([x, y0 + .02, z + .01], [x * 1.25, y0 + .05, z - .06], [x * 1.45, y0 + .13, z - .07], .018, .014,
    { n: 3, seg: 5 }); }
  // casco de pele atrás, com espinhos
  m.usa('corpo').cor(P2, { mat: 'pele' }); ovo(m, 0, y0 + .005, .035, R * 1.055, R * 1.055, R * 1.06,
    { seg: 18, nv: 11, def: n => { if (n[2] < -.05) { const k = .92; n[0] *= k; n[1] *= k; n[2] *= .6; } return n; },
    cor: n => mixc(mixc(P1, P2, .5 + n[1] * .5), P3, Math.max(0, n[1] - .5)) });
    for (const [x, y, z, L] of [[0, .32, .05, .2], [0, .24, .22, .17], [0, .08, .32, .13], [.14, .27, .10, .13],
    [-.14, .27, .10, .13]]) { m.cor(0xffe2c0); const n = X34.un([x, y, z]);
    m.mecha([x, y0 + y * .95, z], v3.mais([x, y0 + y, z], n, L * .5), v3.mais([x, y0 + y - .0, z + .05], n, L), .038, .032, { n: 4, seg: 6 }); }
  m.dupla((l, s) => asaCouro(m, s, [.24, .66, .12], [.62, 1.0, .18], [[1.12, 1.28, .22], [1.22, .92, .26], [1.08, .60, .26], [.76, .46, .22]],
    [.24, .46, .14], .026, P1, v => mixc(0xe070a0, 0x5a1e6a, v * .9), { garra: 0xffe2c0 }));
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI2 + .78, x = cos(a) * .13, z = sen(a) * .13 + .05, i0 = m.P.length / 3;
    m.usa('ta' + i).cor(P2, { mat: 'pele' }); liso(m, [[x * .8, .33, z * .8, .045], [x * 1.15, .20, z * 1.1, .036],
    [x * 1.25, .10, z * 1.25 + .02, .028], [x * 1.0, -.04, z * 1.3 + .05, .018], [x * 1.35, -.14, z * 1.5 + .03, .005]],
    { n: 2, seg: 7, cor: t => mixc(P2, 0xff8ab0, t) }); veste(m, i0, q => q[1] > .10 ? 'ta' + i : 'tb' + i); } return acaba(m, 0, .3);
};
function bateAsas(p, a, t, f, amp, base = 0) { const s = sen(t * f + a.s), s2 = sen(t * f + a.s - .9);
  for (const [S, l] of [['D', 1], ['E', -1]]) { p.r('asa1' + S, .12 * cos(t * f + a.s), l * .1 * s, l * (base + s * amp));
  p.r('asa2' + S, 0, l * .12 * s2, l * (base * .4 + s2 * amp * .9)); } return s; }
function animaOlho(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), an = Math.max(a.w, a.v), s = bateAsas(p, a, t, 9 + an * 3 + g.A * 4, .5 - q * .4, .05);
    p.t('corpo', 0, -s * .05 + sen(t * 1.3 + a.s) * .05 - q * .4, .15 * g.A - .12 * g.I).r('corpo', -.12 * an + g.A * .18 - g.I * .12,
    sen(t * .9 + a.s) * .12 * (1 - an), mola(a, 'z', -a.giro * .1, 50, 5));
  const px = (h01(Math.floor(t * 1.1 + a.s), e.id | 0, 4, 4) - .5) * .7 * (1 - a.at),
    py = (h01(Math.floor(t * 1.1 + a.s), e.id | 0, 5, 5) - .5) * .4 * (1 - a.at);
    p.r('iris', mola(a, 'py', py, 160, 16), mola(a, 'px', px, 160, 16), 0).s('iris', 1 - .0 * g.A, 1, 1);
    const pk = pisca(t * .8, a.s), fecha = Math.max(1 - pk, g.A * .35 * (1 - g.I), a.dor * .9, q);
    p.r('palC', .62 - fecha * .85 - g.I * -.15, 0, 0).r('palB', -.55 + fecha * .78, 0, 0);
  for (let i = 0; i < 4; i++) { const w = sen(t * 2.4 + i * 1.6 + a.s);
    p.r('ta' + i, -an * .5 + w * .16 - g.I * .4, 0, w * .10).r('tb' + i, -an * .3 + sen(t * 2.4 + i * 1.6 + a.s - .9) * .3, 0, 0);
    } if (g.on && g.n === 'raio') p.t('corpo', sen(t * 50) * .012 * g.A, -s * .03, .12 * g.A + .08 * g.I); if (q) p.r('raiz', 0, q * 5, q * 1.2);
    aviso(e, g, [1, .5, .15], t);
}
bicho('olho', { nome: 'Olho errante', w: .36, h: 1.05, voa: 1, hp: 32, dano: 10, vel: 3.6, def: 0, xp: 20, elem: 'eter',
  fraco: { luz: 1.4, vento: 1.4 }, peso: 1.3, tMorte: .9, saque: [['geleia', .3, 1, 1], ['po_estelar', .12, 1, 1], ['eter', .08, 1, 1]],
  moedas: [2, 9], comp: { tipo: 'voador', visao: 22, altura: 2.2, dist: 7 },
  golpes: [{ nome: 'raio', tipo: 'projetil', alc: 18, dano: 11, prep: .85, dur: .2, rec: .5, cd: 2.4, vel: 28, elem: 'eter', raio: .3 },
  { nome: 'mergulho', tipo: 'investida', alc: 7, dano: 10, prep: .5, dur: .4, rec: .6, cd: 4, vel: 12 }],
  nasce: { dims: ['auren', 'abismo', 'astral'], biomas: ['umbral', 'cristal', 'abismo', 'floresta_rubra', 'astral', 'pantano'], noite: 1, peso: 4,
  grupo: [1, 3], max: 6 }, anima: animaOlho, extra(e, R, cam, G, p) { const g = golpe(e), c = p.ponto('iris', [0, .55, -.42]);
  if (g.A > .05) clarao(R, c, .7 * g.A, [1, .55, .15], 0, .9, 'mz_halo'); estrela(e, R, g, c, .6, [1, .85, .5]); } });

// ================= diabrete =================
const J_DIA = { q: .36, t: .43, p: .54, n: .67, c: .70, ox: .125, oy: .62, coy: .47, my: .33, cox: .16, mx: .165, cx: .06, jo: .20, to: .05 };
function ossosDia() { const m = ossosGente(new Malha(), J_DIA);
  m.osso('queixo', 'cabeca', 0, .77, -.05).osso('rabo1', 'quadril', 0, .36, .09).osso('rabo2', 'rabo1', 0, .30, .25).osso('rabo3', 'rabo2', 0, .36,
  .42); for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('asa1' + s, 'peito', .05 * l, .62, .08).osso('asa2' + s, 'asa1' + s, .26 * l, .78,
  .16).osso('olho' + s, 'cabeca', .08 * l, .89, -.15); return m; }
Reg.modelo.diabrete = () => {
  const m = ossosDia(), V1 = 0x7a1230, V2 = 0xe03a3e, V3 = 0xff8a5a, N_ = 0x2a1030,
    pl = n => mixc(mixc(V1, V2, .55 + n[1] * .5), V3, Math.max(0, n[1] - .4) * .6); m.usa('cabeca').cor(V2, { mat: 'pele' });
    ovo(m, 0, .87, .0, .175, .16, .16, { seg: 16, def: n => { if (n[1] < -.1) n[0] *= 1 + n[1] * .18; return n; }, cor: pl });
  m.dupla((l, s) => { m.cor(V2, { mat: 'pele' }).usa('cabeca'); m.mecha([.15, .87, .02], [.27, .90, .03], [.36, 1.0, .08], .05, .02,
    { n: 4, seg: 6 }); m.cor(N_); liso(m, [[.09, .98, -.03, .040], [.16, 1.07, -.05, .034], [.17, 1.18, -.02, .024], [.12, 1.26, .03, .004]],
    { n: 3, seg: 7, cor: t => mixc(N_, 0xffb070, t * t * .9) }); m.usa('olho' + s);
    olho(m, [.075, .885, -.148], [.42, .05, -1], [0, 1, 0], .056, .056,
    { lado: l, branco: 0xfff27a, borda: N_, iris: [0x8a1020, 0xff5a20], ri: .42, pup: 'redonda', palp: [.42, .75], R: .14, luz: 1 }); });
  m.usa('cabeca').cor(0x2a0a1c, { mat: 'chapado', contorno: 0 });
    disco(m, [0, .795, -.150], [0, -.25, -1], [0, 1, 0], .105, .034, { R: .155, f: a => [cos(a), sen(a) * .75 + cos(a) * cos(a) * 1.0] });
    m.cor(0xfffbe8, { contorno: .3 }); for (let i = 0; i < 7; i++) { const x = (i - 3) * .028;
    m.mecha([x, .817 + x * x * 3.5, -.163 + x * x * 3], [x, .805 + x * x * 3.5, -.167 + x * x * 3],
    [x, .782 + x * x * 3.5 - (i === 1 || i === 5 ? .014 : 0), -.162 + x * x * 3], .012, .008, { n: 2, seg: 4 }); }
  m.usa('peito').cor(V2, { mat: 'pele' }); let i0 = m.P.length / 3; liso(m,
    [[0, .69, 0, .05], [0, .62, 0, .105, .08], [0, .52, -.005, .09, .075], [0, .43, -.01, .105, .10], [0, .35, 0, .085, .08]],
    { n: 2, seg: 12, cor: (t, s) => s < -.3 ? mixc(V2, V3, .7) : mixc(V1, V2, .6 - s * .3) });
    veste(m, i0, p => p[1] > .53 ? 'peito' : p[1] > .42 ? 'tronco' : 'quadril'); m.usa('quadril').cor(N_);
    volta(m, 12, 3, (u, v) => { const a = -u * PI2, z = v > .9 ? .035 * (Math.round(u * 12) % 2) : 0;
    return [cos(a) * (.10 + (1 - v) * .0 + v * .03), .385 - v * .10 + z, sen(a) * (.095 + v * .03)]; });
  m.dupla((l, s) => { const g = (t, k) => mixc(mixc(V2, V1, .3 + k * -.3), N_, smooth(.45, .85, t)); m.cor(V2, { mat: 'pele' });
    membro(m, ['braco' + s, 'ante' + s], [[.115, .62, 0, .036], [.16, .47, 0, .026], [.165, .355, -.005, .030]], { seg: 7, cor: g });
    m.usa('mao' + s).cor(N_, { mat: 'pele' }); mao(m, .165, .35, -.005, .066, l, { n: 3, aberta: 1, garra: 0xffb070 }); m.cor(V2, { mat: 'pele' });
    membro(m, ['coxa' + s, 'canela' + s, 'pe' + s], [[.06, .35, 0, .052], [.065, .20, -.02, .032], [.065, .06, .02, .024]], { seg: 7, cor: g });
    m.usa('pe' + s).cor(N_); ovo(m, .065, .03, -.02, .035, .03, .055, { seg: 7 });
    for (const x of [-.018, .018]) m.mecha([.065 + x, .035, -.05], [.065 + x, .035, -.085], [.065 + x, .008, -.10], .016, .014, { n: 2, seg: 4 }); });
  i0 = m.P.length / 3; m.usa('rabo1').cor(V2, { mat: 'pele' }); liso(m,
    [[0, .36, .06, .028], [0, .30, .22, .020], [0, .34, .40, .017], [0, .48, .50, .013], [0, .56, .47, .012]],
    { n: 3, seg: 6, cor: t => mixc(V2, N_, t) }); m.cor(N_); m.em({ p: [0, .56, .47], r: [-.5, 0, 0] },
    () => m.extruda([[0, .0], [.055, .02], [.03, .05], [0, .13], [-.03, .05], [-.055, .02]], .02, 0, 0, 0, { chanfro: .006 }));
    veste(m, i0, p => p[2] < .24 ? 'rabo1' : p[2] < .41 && p[1] < .42 ? 'rabo2' : 'rabo3');
  m.dupla((l, s) => asaCouro(m, s, [.05, .62, .08], [.26, .78, .16], [[.56, .98, .22], [.62, .74, .24], [.50, .54, .22], [.30, .46, .18]],
    [.05, .48, .09], .016, N_, v => mixc(0xff7a40, 0x8a1a3a, v), { garra: 0xffb070, nu: 3 })); return acaba(m, 0, .3);
};
Reg.modelo.diabrete_fogo = () => { const m = ossosDia(); m.usa('cabeca').cor(0xff7a20, { emis: .3 });
  lingua(m, [0, .98, .02], [.0, 1.2, .06], [.02, 1.44, .2], .10, { n: 6, seg: 8 });
  lingua(m, [.04, .98, .06], [.08, 1.12, .14], [.05, 1.26, .3], .07, { n: 5, seg: 7 });
  lingua(m, [-.04, .98, .06], [-.08, 1.12, .14], [-.06, 1.24, .3], .07, { n: 5, seg: 7 }); m.usa('maoD');
  lingua(m, [.165, .24, -.03], [.17, .30, -.06], [.16, .46, -.03], .055, { n: 6, seg: 7 }); return m; };
function animaDia(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), an = Math.max(a.w, a.v);
    andaGente(p, e, a, t, { passo: 7, amp: .25, curva: .15, peso: 0, abre: .5, frente: .1, cot: .6, tam: .4, vr: 3 });
    const s = bateAsas(p, a, t, 15 + an * 4, .55, .15); p.t('quadril', 0, .10 - s * .035 + sen(t * 2 + a.s) * .05, 0);
    for (const [S, l] of [['D', 1], ['E', -1]]) { p.r('coxa' + S, .45 - an * .7 + sen(t * 2.4 + l) * .12, 0, l * .15).r('canela' + S,
    -.8 + an * .3 + sen(t * 2.4 + l) * .1, 0, 0); p.s('olho' + S, 1, pisca(t, a.s) * (1 - a.dor * .7), 1);
    } p.soma('tronco', -an * .35, 0, clamp(-a.giro * .1, -.3, .3)); p.soma('cabeca', an * .3, 0, sen(t * 1.3 + a.s) * .16);
  if (g.on) { if (g.n === 'garfada') { gesto(p, 'corre', g.A * .6, g.I); p.soma('bracoD', 1.2 * g.A + 2.0 * g.I, 0, 0);
    p.soma('bracoE', 1.2 * g.A + 2.0 * g.I, 0, 0); p.t('raiz', 0, .1 * g.A, -.2 * g.I); } else gesto(p, 'lanca', g.A, g.I);
    } const c = mola(a, 'r', an * .35 + g.A * .4, 50, 5); p.r('rabo1', -.1 + c * .5 + sen(t * 3 + a.s) * .12, sen(t * 2.2 + a.s) * .3, 0).r('rabo2',
    c * .3 + sen(t * 3 + a.s - .8) * .2, sen(t * 2.2 + a.s - .8) * .35, 0).r('rabo3', sen(t * 3 + a.s - 1.6) * .3, 0, 0); dor(p, a, 1.4);
    if (q) { p.r('raiz', q * 3, q * 4, 0).s('raiz', 1 - q * .6); } aviso(e, g, [1, .5, .1], t);
}
bicho('diabrete', { nome: 'Diabrete', w: .28, h: 1.15, escala: 1.05, voa: 1, hp: 26, dano: 9, vel: 4.4, def: 0, xp: 17, elem: 'fogo',
  fraco: { agua: 1.7, gelo: 1.5, luz: 1.3 }, peso: 1.5, tMorte: .8, saque: [['carvao', .5, 1, 2], ['rubi', .05, 1, 1], ['pocao_forca', .04, 1, 1]],
  moedas: [2, 10], comp: { tipo: 'voador', visao: 18, altura: 1.4, dist: 6, bando: 1 },
  golpes: [{ nome: 'brasa', tipo: 'projetil', alc: 14, dano: 9, prep: .6, dur: .14, rec: .4, cd: 2, vel: 14, elem: 'fogo', raio: .3 },
  { nome: 'garfada', tipo: 'investida', alc: 6, dano: 10, prep: .45, dur: .35, rec: .5, cd: 3.4, vel: 12, elem: 'fogo' }],
  nasce: { dims: ['auren', 'abismo'], biomas: ['brasas', 'abismo', 'floresta_rubra', 'ossario'], dia: 1, noite: 1, peso: 6, grupo: [2, 4], max: 8 },
  anima: animaDia,
  extra(e, R, cam, G, p, L) { const g = golpe(e), q = morre01(e); veu(R,
    { malha: 'diabrete_fogo', mats: p.mats, modo: 'chama', sem: e.ph, amp: .08, esc: .45, cor: [1, .12, .05, .7],
    alfa: e.alfa * (1 - q) * (1 + g.A) }); estrela(e, R, g, p.ponto('maoD', [.165, .25, -.1]), .45, [1, .8, .4]); } });

// ================= ruído: estática do Eco que troca de forma =================
const NB_R = 40, LADO_R = Array.from({ length: NB_R }, (_, i) => .13 + h01(i, 3, 1, 9) * .13 + (i < 6 ? .08 : 0)), FORMAS_R = [
  i => { const h = (k, n) => h01(i, k, n, 11); if (i < 4) return [(i % 2 - .5) * .2, 1.0 + (i >> 1) * .14, -.62 - (i % 2) * .1];
    if (i < 20) { const t = (i - 4) / 15; return [(h(1, 1) - .5) * .34, .78 + (h(2, 1) - .5) * .28 - t * .08, -.42 + t * .95];
    } if (i < 36) { const l = (i - 20) >> 2, k = (i - 20) & 3;
    return [(l & 1 ? .22 : -.22) + (h(3, 1) - .5) * .06, .56 - k * .17, (l & 2 ? .42 : -.34) + (h(4, 1) - .5) * .08];
    } return [0, .82 + (i - 36) * .10, .62 + (i - 36) * .13]; },      // fera de quatro patas
  i => { const h = (k, n) => h01(i, k, n, 12); if (i < 5) return [(i % 2 - .5) * .2, 1.62 + (i >> 1) * .13, -.04 + (i % 3) * .06 - .06];
    if (i < 17) return [(h(1, 2) - .5) * .42, .92 + (i - 5) / 11 * .56, (h(2, 2) - .5) * .22];
    if (i < 29) { const l = i % 2 ? 1 : -1, k = (i - 17) >> 1; return [l * (.32 + k * .035), 1.42 - k * .15, -.02 - k * .03];
    } const l = i % 2 ? 1 : -1, k = (i - 29) >> 1; return [l * .14, .82 - k * .15, 0]; },      // gente torta
  i => { const k = (i + .5) / NB_R, f = Math.acos(1 - 2 * k), a = i * 2.39996, r = .52 + (i % 4 === 0 ? .34 : 0);
    return [sen(f) * cos(a) * r, .95 + cos(f) * r, sen(f) * sen(a) * r]; },                                                       // ouriço
  i => { if (i < 14) return [((i % 4) - 1.5) * .17, .62 + (i >> 2) * .17, .05];
    if (i < 34) { const d = (i - 14) >> 2, k = (i - 14) & 3;
    return d < 4 ? [(d - 1.5) * .19, 1.22 + k * .155 - abs(d - 1.4) * .06, -.02 - k * .02] : [.42 + k * .10, .80 + k * .12, 0];
    } return [((i % 3) - 1) * .15, .44 - ((i - 34) / 3 | 0) * .16, .06]; },    // mão aberta
];
const POS_R = FORMAS_R.map(f => LADO_R.map((_, i) => f(i))), OS_R = LADO_R.map((_, i) => 'b' + i),
  AZ_R = LADO_R.map((_, i) => [h01(i, 1, 2, 5), h01(i, 2, 2, 2), h01(i, 3, 2, 2), h01(i, 4, 2, 2), h01(i, 5, 1, 1), h01(i, 6, 1, 1),
  h01(i, 7, 1, 1)]), CARA_R = [[0, 1.10, -.86], [0, 1.72, -.24], [0, .98, -.82], [0, .80, -.12]];
const ossosRuido = () => { const m = new Malha(); for (let i = 0; i < NB_R; i++) m.osso('b' + i, 'raiz', 0, 0, 0); m.osso('cara', 'raiz', 0, 0, 0);
  return m; };
Reg.modelo.ruido = () => { const m = ossosRuido(), C = [0xff3ad0, 0x2af0ff, 0xf4f4ff, 0x141424, 0x141424];
  for (let i = 0; i < NB_R; i++) { if (i % 5 !== 0 && i % 7 !== 3) continue;
  const s = LADO_R[i], k = i % C.length, w = i % 7 === 3 ? 3 : i / 5 % 3 | 0; m.usa('b' + i).cor(C[w], { emis: w < 3 ? .25 : 0, contorno: 1.2 });
  m.caixa(0, 0, 0, s, s, s); if (w === 3) { m.cor(0x2af0ff, { mat: 'chapado', contorno: 0, emis: .3 }); m.caixa(0, 0, 0, s * 1.02, s * .16, s * 1.02);
  } } m.usa('cara'); for (const l of [1, -1]) { m.cor(0x08080f, { mat: 'chapado', contorno: 0 }); m.caixa(.09 * l, 0, 0, .13, .13, .03);
  m.cor(0xff2a4a, { mat: 'chapado', contorno: 0, emis: .7 }); m.caixa(.09 * l, 0, -.018, .08, .08, .012);
  } m.cor(0xff2a4a, { mat: 'chapado', contorno: 0, emis: .5 }); for (let i = 0; i < 6;
  i++) m.caixa((i - 2.5) * .042, -.14 + (i % 2 ? .014 : -.014), -.01, .036, .03, .012); return m; };
Reg.modelo.ruido_est = () => { const m = ossosRuido(); for (let i = 0; i < NB_R; i++) { if (i % 5 === 0 || i % 7 === 3) continue; const s = LADO_R[i];
  m.usa('b' + i).cor(i % 3 ? 0x2af0ff : 0xff3ad0, { emis: i % 6 === 1 ? .55 : .08 }); m.caixa(0, 0, 0, s, s, s); } return m; };
function animaRuido(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e),
    alvo = g.on ? (g.n === 'garra' ? 3 : g.n === 'estouro' ? 2 : g.n === 'bote' ? 0 : 1) : a.c > .3 ? 0 : Math.floor((t + a.s) / 3.6) % 2 === 0 ? 1 : (e.id || 0) % 3 === 0 ? 2 : 0;
    if (a.fo === undefined) { a.fo = a.fa = alvo; a.ft = 1; } if (alvo !== a.fo) { a.fa = a.fo; a.fo = alvo; a.ft = 0;
    } a.ft = Math.min(1, a.ft + a.dt * (g.on ? 4 : 2.2));
  const passo = Math.floor(t * 14), F = POS_R[a.fo], F0 = POS_R[a.fa], f = e.andou * 4, imp = g.I, pre = g.A;
    for (let i = 0; i < NB_R; i++) { const H = AZ_R[i], os = OS_R[i], k = a.ft >= 1 ? 1 : smooth(0, 1, clamp(a.ft * 1.7 - H[0] * .7, 0, 1)),
    A = F0[i], B = F[i], gl = h01(i, passo, 7, e.id | 0), des = gl > .955 ? (h01(i, passo, 8, 1) - .5) * .5 : 0;
    let x = lerp(A[0], B[0], k) + des, y = lerp(A[1], B[1], k), z = lerp(A[2], B[2], k);
    if (k > 0 && k < 1) { const s = sen(k * Math.PI); x += (H[1] - .5) * s * .9; y += H[2] * s * .4; z += (H[3] - .5) * s * .9; }
    if (a.fo === 0 && y < .6) { const l = ((i - 20) >> 2) % 4, s = sen(f + (l === 0 || l === 3 ? 0 : Math.PI)); z += s * (.62 - y) * .8 * a.w;
      y += Math.max(0, cos(f + (l === 0 || l === 3 ? 0 : Math.PI))) * .12 * a.w;
      } if (a.fo === 1 && y < .84) z += sen(f + (x > 0 ? 0 : Math.PI)) * (.86 - y) * .7 * a.w;
      if (a.fo === 1 && abs(x) > .3) z -= sen(f + (x > 0 ? 0 : Math.PI)) * (1.5 - y) * .4 * a.w;
    if (g.n === 'estouro') { const e2 = 1 - pre * .35 + imp * 1.5; x *= e2; y = .95 + (y - .95) * e2; z *= e2;
      } if (g.n === 'garra') { const c = cos(-.7 * pre + 1.25 * imp), s = sen(-.7 * pre + 1.25 * imp), Y = y - .4, Z = z; y = .4 + Y * c + Z * s;
      z = Z * c - Y * s - .25 * imp; y += .2 * pre; } if (g.n === 'bote') { z += .2 * pre - .6 * imp; y -= .15 * pre;
      } if (g.n === 'faisca') { z += .12 * pre - .15 * imp; }
    if (q) { const v = smooth(0, 1, q); y += (H[4] - .3) * v * 1.6; x += (H[5] - .5) * v * 2.4; z += (H[6] - .5) * v * 2.4;
      } y += sen(t * 3 + i) * .012; p.t(os, x, y, z); const r = a.fo === 2 ? Math.floor(t * 6) * .4 : 0; p.r(os, r, r * 1.3 + (gl > .9 ? .5 : 0), 0);
      const sc = (gl > .97 ? 1.6 : 1) * (1 + sen(k * Math.PI) * -.3) * (1 - q * .8); p.s(os, sc); }
  const c = CARA_R[a.fo], c0 = CARA_R[a.fa], k = smooth(.3, .9, a.ft), tr = h01(passo, 9, 9, e.id | 0) > .9 ? .08 : 0;
    p.t('cara', lerp(c0[0], c[0], k) + tr, lerp(c0[1], c[1], k) + .15 * pre - .1 * imp,
    lerp(c0[2], c[2], k) - (g.n === 'bote' ? .6 : .3) * imp - .1 * (g.n === 'estouro' ? pre : 0)).s('cara', (1 + pre * .3) * (1 - q),
    (pisca(t * 1.4, a.s) > .5 ? 1 : .15) * (1 - q), 1); if (a.dor) p.t('raiz', (h01(passo, 1, 1, 1) - .5) * .3 * a.dor, 0, 0);
    aviso(e, g, [1, .2, .6], t);
}
bicho('ruido', { nome: 'Ruído', w: .45, h: 1.7, hp: 58, dano: 14, vel: 4, def: 2, xp: 38, elem: 'raio', fraco: { eter: 1.5, terra: 1.4 }, peso: .8,
  tMorte: 1, saque: [['chip_eco', .10, 1, 1], ['eter', .25, 1, 1], ['po_estelar', .2, 1, 1]], moedas: [5, 18],
  comp: { tipo: 'perseguidor', visao: 20, pisca: 1 }, golpes: [{ nome: 'garra', tipo: 'corpo', alc: 2.4, dano: 14, prep: .6, dur: .18, rec: .5,
  cd: 1.5, elem: 'raio', raio: 2 }, { nome: 'bote', tipo: 'salto', alc: 7, min: 3, dano: 16, prep: .55, dur: .35, rec: .6, cd: 4, vel: 14,
  elem: 'raio' }, { nome: 'estouro', tipo: 'area', alc: 3, dano: 18, prep: 1, dur: .3, rec: .8, cd: 6, elem: 'raio', raio: 3.4 },
  { nome: 'faisca', tipo: 'projetil', alc: 16, min: 5, dano: 12, prep: .6, dur: .15, rec: .5, cd: 3.5, vel: 22, elem: 'raio', raio: .3 }],
  nasce: { dims: ['eco'], biomas: ['eco'], dia: 1, noite: 1, peso: 10, grupo: [1, 3], max: 8 }, anima: animaRuido,
  extra(e, R, cam, G, p, L) { const g = golpe(e); veu(R, { malha: 'ruido_est', mats: p.mats, modo: 'estatica', luz: L, sem: e.ph, esc: .7, alfa: 1,
  flash: e.flash > 0 ? [1, 1, 1, e.flash * .7] : e.brilho || null }); estrela(e, R, g, p.ponto('cara', [0, 0, -.1]), .7, [1, .5, .8]); } });

// ================= cabeça de dragão (tamanho 1, focinho em -z) =================
// Usa os ossos cabeca, queixo, olhoD, olhoE. c: { dorso, ventre, chifre, olho:[a,b], boca }, slot liga a paleta (1 dorso, 2 ventre, 3 chifre)
function cabecaDragao(m, P, s, c, o = {}) {
  const sl = o.slot, D = k => m.cor(sl ? [1, 1, 1] : c.dorso, { mat: 'pele', slot: sl ? 1 : 0, ...k }),
    dv = (S, opt) => { const i0 = m.P.length / 3; D();
    liso(m, S, { n: 2, seg: 12, cima: [0, 1, 0], ...opt, cor: (t, k) => sl ? (k < (opt.lim ?? -.3) ? [1, 1, 1] : mixc([.72, .74, .86], [1, 1, 1],
    .5 + k * .5)) : k < (opt.lim ?? -.3) ? c.ventre : mixc(escuro(c.dorso, .3), claro(c.dorso, .15), .5 + k * .5) }); return i0; };
  const slotV = (i0, f) => { if (sl) for (let i = i0; i < m.P.length / 3;
    i++) if (f(m.P[i * 3], (m.P[i * 3 + 1] - P[1]) / s, (m.P[i * 3 + 2] - P[2]) / s, m.N[i * 3 + 1])) m.EX[i * 4 + 1] = 2; };
  m.em({ p: P, s }, () => {
    m.usa('cabeca'); let i0 = dv([[0, .00, .30, .17, .15], [0, .05, .10, .235, .20], [0, .035, -.14, .205, .165], [0, -.005, -.38, .135, .105],
      [0, -.01, -.58, .118, .088], [0, -.03, -.70, .075, .05]], { lim: -.45 }); slotV(i0, (x, y, z, n) => n < -.45);
    for (const l of [1, -1]) { D(); liso(m, [[.10 * l, .175, .02, .04], [.165 * l, .185, -.13, .055, .045], [.13 * l, .115, -.30, .028],
      [.07 * l, .085, -.40, .012]], { n: 2, seg: 7 }); ovo(m, .055 * l, .055, -.62, .045, .036, .055, { seg: 7 });
      m.cor(0x1a0c1e, { mat: 'chapado', contorno: 0 }); disco(m, [.085 * l, .068, -.655], [.7 * l, .5, -.6], [0, 1, 0], .018, .012,
      { seg: 7, aneis: 1 }); }
    m.cor(c.boca || 0x8a2038, { mat: 'pele', contorno: 0 }); liso(m,
      [[0, -.10, .05, .13, .02], [0, -.085, -.30, .10, .02], [0, -.075, -.60, .075, .015]], { n: 1, seg: 7, cima: [0, 1, 0] });
      m.cor(0xfffbe8, { contorno: .4 }); for (const l of [1, -1]) for (let i = 0; i < 6;
      i++) { const z = -.10 - i * .105, x = [.165, .145, .125, .112, .105, .075][i], L = [.05, .06, .075, .06, .10, .07][i];
      m.mecha([x * l, -.055, z], [x * 1.08 * l, -.055 - L * .5, z - .01], [x * 1.0 * l, -.055 - L, z + .005], .02, .017, { n: 2, seg: 5 }); }
    m.usa('queixo'); i0 = dv([[0, -.10, .12, .15, .055], [0, -.145, -.14, .135, .055], [0, -.14, -.40, .10, .042], [0, -.125, -.60, .065, .03]],
      { lim: .2 }); slotV(i0, (x, y, z, n) => n < .2); m.cor(c.boca || 0x8a2038, { mat: 'pele', contorno: 0 });
      liso(m, [[0, -.09, .02, .11, .02], [0, -.095, -.30, .085, .02], [0, -.095, -.53, .045, .012]], { n: 1, seg: 7, cima: [0, 1, 0] });
      m.cor(0xfffbe8, { contorno: .4 }); for (const l of [1, -1]) for (let i = 0; i < 4;
      i++) { const z = -.16 - i * .125, x = [.125, .11, .092, .062][i], L = [.05, .055, .06, .085][i];
      m.mecha([x * l, -.105, z], [x * 1.1 * l, -.10 + L * .5, z], [x * 1.05 * l, -.10 + L, z + .01], .018, .015, { n: 2, seg: 5 });
      } m.cor(sl ? [1, 1, 1] : c.chifre, { slot: sl ? 3 : 0 }); m.mecha([0, -.16, -.50], [0, -.26, -.52], [0, -.34, -.42], .035, .03,
      { n: 3, seg: 5 });
    const H = k => m.cor(sl ? [1, 1, 1] : c.chifre, { slot: sl ? 3 : 0, ...k }); m.usa('cabeca');
      for (const l of [1, -1]) { H(); if (o.chifres) o.chifres(m, l);
      else { liso(m, [[.12 * l, .17, .12, .06], [.21 * l, .30, .30, .048], [.27 * l, .36, .55, .03], [.23 * l, .46, .80, .004]],
      { n: 3, seg: 7, cor: t => sl ? mixc([.6, .6, .7], [1, 1, 1], t) : mixc(escuro(c.chifre, .4), claro(c.chifre, .3), t) }); H();
      m.mecha([.19 * l, .04, .16], [.33 * l, .06, .28], [.36 * l, .12, .48], .045, .03, { n: 4, seg: 6 }); H();
      m.mecha([.18 * l, -.05, .14], [.29 * l, -.10, .22], [.31 * l, -.12, .38], .036, .024, { n: 4, seg: 6 }); } }
    m.dupla((l, k) => { m.usa('olho' + k); olho(m, [.186, .085, -.16], [.84, .22, -.55], [.05, 1, .1], .080, .062,
      { lado: l, branco: c.esclera ?? 0xfff6d8, borda: 0x1a1024, iris: c.olho, ri: .72, pup: 'fenda', palp: c.palp || [.34, .62], R: .15, luz: 1,
      esp: .004 }); });
  }); return m;
}
Object.assign(Reg.kitMonstro, { cabecaDragao, bateAsas, chapa, tufo });

// ================= serpe: dragãozinho de duas patas =================
function ossosSerpe() {
  const m = new Malha(); m.osso('corpo', 'raiz', 0, .72, .02).osso('peito', 'corpo', 0, .76, -.18).osso('pesc1', 'peito', 0, .86, -.36).osso('pesc2',
    'pesc1', 0, 1.02, -.50).osso('cabeca', 'pesc2', 0, 1.20, -.60).osso('queixo', 'cabeca', 0, 1.165, -.62).osso('cauda1', 'corpo', 0, .70,
    .28).osso('cauda2', 'cauda1', 0, .67, .58).osso('cauda3', 'cauda2', 0, .67, .90).osso('cauda4', 'cauda3', 0, .72, 1.20);
  for (const [l, s] of [[1, 'D'], [-1, 'E']]) m.osso('olho' + s, 'cabeca', .07 * l, 1.24, -.70).osso('asa1' + s, 'peito', .13 * l, .90,
    -.10).osso('asa2' + s, 'asa1' + s, .62 * l, 1.24, .0).osso('coxa' + s, 'corpo', .13 * l, .66, .10).osso('canela' + s, 'coxa' + s, .17 * l, .42,
    .0).osso('pe' + s, 'canela' + s, .17 * l, .16, .13); return m;
}
Reg.modelo.serpe = () => {
  const m = ossosSerpe(); let i0 = m.P.length / 3; m.usa('corpo').cor([1, 1, 1], { mat: 'pele', slot: 1 });
    const S = [[0, .74, 1.42, .006], [0, .72, 1.20, .03], [0, .67, .90, .052], [0, .67, .58, .085, .08], [0, .70, .28, .135, .13],
    [0, .72, .04, .165, .165], [0, .77, -.18, .17, .18], [0, .87, -.36, .115, .12], [0, 1.02, -.49, .082, .085], [0, 1.17, -.565, .075, .08]];
  liso(m, S, { n: 2, seg: 13, cima: [0, 1, 0], bola: [0, 1],
    cor: (t, s, p) => s < -.35 ? mixc([.78, .74, .82], [1, 1, 1], abs(((p[2] - p[1]) * 9 + 40) % 1 - .5) < .36 ? 1 : 0) : mixc([.62, .64, .82],
    [1, 1, 1], .35 + s * .65) }); for (let i = i0; i < m.P.length / 3; i++) { const p = [m.P[i * 3 + 1], m.P[i * 3 + 2]];
    if (m.N[i * 3 + 1] < -.35 || p[1] < -.3 && m.N[i * 3 + 2] < -.55 && p[0] < 1.12) m.EX[i * 4 + 1] = 2; } corrente(m, i0, ['cauda4']);
    veste(m, i0, p => p[2] > 1.20 ? 'cauda4' : p[2] > .90 ? 'cauda3' : p[2] > .58 ? 'cauda2' : p[2] > .28 ? 'cauda1' : p[2] > -.16 ? 'corpo' : p[2] > -.345 ? 'peito' : p[1] < 1.01 ? 'pesc1' : 'pesc2');
    
  cabecaDragao(m, [0, 1.225, -.615], .40, { olho: [0xa03010, 0xffd040], dorso: 0xffffff }, { slot: 1 });
  m.cor([1, 1, 1], { slot: 3 }); for (const [y, z, h, b] of [[1.12, -.46, .10, 'pesc2'], [1.0, -.36, .12, 'pesc1'], [.96, -.20, .14, 'peito'],
    [.90, -.04, .14, 'corpo'], [.88, .12, .13, 'corpo'], [.82, .30, .11, 'cauda1'], [.77, .46, .10, 'cauda1'], [.745, .66, .09, 'cauda2'],
    [.72, .84, .08, 'cauda2'], [.71, 1.02, .07, 'cauda3']]) { m.usa(b);
    m.mecha([0, y - .04, z], [0, y + h * .7, z + .03], [0, y + h * .8, z + h * 1.2], .022, .05, { n: 3, seg: 5 }); }
  m.usa('cauda4'); m.em({ p: [0, .735, 1.40], r: [Math.PI / 2 - .15, 0, 0] },
    () => m.extruda([[0, -.10], [.075, .0], [.05, .05], [0, .20], [-.05, .05], [-.075, 0]], .025, 0, 0, 0, { chanfro: .009 }));
  m.dupla((l, s) => { asaCouro(m, s, [.12, .90, -.10], [.62, 1.24, .0], [[1.42, 1.42, .22], [1.52, 1.06, .34], [1.30, .74, .42], [.86, .60, .42]],
    [.12, .76, .22], .030, 0xffffff, v => mixc([1, 1, 1], [.62, .5, .62], v), { slot: 2, slotO: 1, garra: 0xfff0d0 });
    m.cor([1, 1, 1], { mat: 'pele', slot: 1 }); membro(m, ['coxa' + s, 'canela' + s, 'pe' + s],
    [[.12, .68, .10, .10, .13], [.17, .42, .0, .058, .07], [.17, .16, .13, .036], [.17, .06, .08, .034]],
    { cor: (t, k) => mixc([1, 1, 1], [.62, .64, .8], t * .6) }); m.usa('pe' + s);
    for (const [x, z] of [[-.05, -.07], [0, -.10], [.05, -.07], [0, .16]]) { m.cor([1, 1, 1], { mat: 'pele', slot: 1 });
    liso(m, [[.17, .06, .07, .028], [.17 + x * .7, .055, .07 + z * .6, .026], [.17 + x, .025, .07 + z, .018]], { n: 1, seg: 6 });
    m.cor([1, 1, 1], { slot: 3, contorno: .5 }); m.mecha([.17 + x, .03, .07 + z], [.17 + x * 1.2, .035, .07 + z * 1.4],
    [.17 + x * 1.3, .0, .07 + z * 1.65], .016, .014, { n: 2, seg: 4 }); } });
  return acaba(m, 0, .26);
};
const SERPES = { mata: { nome: 'Serpe-da-mata', pal: [0x46b060, 0xf6eaa8, 0xffa838], elem: 'vento', fraco: { gelo: 1.5 },
  biomas: ['campos', 'lume', 'pilares', 'cerejeiras'] }, brasa: { nome: 'Serpe-brasa', pal: [0xd8383c, 0xffd488, 0x5a1e40], elem: 'fogo',
  fraco: { agua: 1.6, gelo: 1.4 }, biomas: ['brasas', 'outono', 'canion', 'abismo', 'floresta_rubra'] },
  geada: { nome: 'Serpe-geada', pal: [0x4c8ee4, 0xe6f6ff, 0xc8f4ff], elem: 'gelo', fraco: { fogo: 1.7 }, biomas: ['boreal', 'geleiras', 'costa'] },
  noite: { nome: 'Serpe-da-noite', pal: [0x54409a, 0xc09af0, 0xff66c8], elem: 'sombra', fraco: { luz: 1.7 },
  biomas: ['umbral', 'pantano', 'cristal', 'ossario'] }, duna: { nome: 'Serpe-das-dunas', pal: [0xd88c34, 0xfff0c4, 0x2a98a8], elem: 'terra',
  fraco: { agua: 1.6 }, biomas: ['dunas'] } };
function animaSerpe(e, p, t) {
  const a = vivo(e, t), g = golpe(e), q = morre01(e), voa = (e.voa && !(e.est === 'dorme')) || a.v > .3 ? 1 : 0, vv = mola(a, 'vv', voa, 30, 9),
    an = Math.max(a.w, a.v), mer = g.n === 'mergulho' ? g.I : 0, s = sen(t * (6 + an * 1.5 + g.A * 3) + a.s),
    s2 = sen(t * (6 + an * 1.5 + g.A * 3) + a.s - 1); for (const [S, l] of [['D', 1], ['E', -1]]) { p.r('asa1' + S, 0,
    l * (.1 * s * vv - mer * .9 - (1 - vv) * 1.0), l * (lerp(-.35, .05 + s * .60, vv) * (1 - mer) - mer * .1));
    p.r('asa2' + S, 0, l * (-(1 - vv) * 1.5 - mer * .5), l * (lerp(-.4, s2 * .55, vv) * (1 - mer))); }
  const vo = vv * .9, f = e.andou * 4, w = a.w * (1 - vv); p.t('corpo', 0, -s * .06 * vv - q * .3 - .0, .14 * g.A - .1 * g.I).r('corpo',
    .30 * vv * (1 - an) + (.1 * g.A - .12 * g.I) - mer * .5, 0, mola(a, 'z', -a.giro * .14, 40, 6)); const pes = -.30 * vv * (1 - an) + mer * .5;
    p.r('peito', pes * .3, a.giro * .05, 0).r('pesc1', pes * .3 + sen(t * 1.6 + a.s) * .06 + .45 * g.A - .5 * g.I, a.giro * .06, 0).r('pesc2',
    sen(t * 1.6 + a.s - .6) * .07 + .35 * g.A - .35 * g.I, a.giro * .06, 0).r('cabeca',
    pes * .3 - .5 * g.A + .75 * g.I + sen(t * 1.6 + a.s - 1.2) * .06, clamp(a.giro * .06, -.3, .3) + sen(t * .8 + a.s) * .15 * (1 - a.at), 0);
  p.r('queixo', -(.05 + g.A * .28 + g.I * .62 + a.dor * .4 + abs(sen(t * .9 + a.s)) * .06));
    const c = mola(a, 'c', an * .12 - g.I * .3, 40, 4), cg = mola(a, 'cg', a.giro * .10, 35, 4);
    for (let i = 1; i < 5; i++) p.r('cauda' + i, c * .4 + sen(t * 2 + a.s - i * .7) * .09 - .10 * vv * (i < 3 ? 1 : -1),
    cg + sen(t * 1.5 + a.s - i * .7) * .10, 0);
  for (const [S, d, l] of [['D', 0, 1], ['E', Math.PI, -1]]) { const k = sen(f + d);
    p.r('coxa' + S, k * .6 * w - vo * .9 + (g.n === 'garras' ? 1.9 * g.I + .4 * g.A : 0), 0, l * .06).r('canela' + S,
    -Math.max(0, cos(f + d)) * .8 * w + vo * .5, 0, 0).r('pe' + S, -vo * .6 + k * -.3 * w, 0, 0);
    p.s('olho' + S, 1, pisca(t, a.s) * (1 - a.dor * .6), 1); } if (a.dor) p.soma('corpo', a.dor * .25, 0, a.dor * .2);
    if (q) p.r('raiz', q * 1.2, q * 2.4, q * 1.4); aviso(e, g, [1, .5, .25], t);
}
bicho('serpe', { nome: 'Serpe', w: .55, h: 1.35, voa: 1, escala: 1.15, hp: 62, dano: 13, vel: 5, def: 3, xp: 38, elem: 'vento', fraco: { gelo: 1.4 },
  peso: .6, tMorte: 1.1, saque: [['escama_dragao', .04, 1, 1], ['couro', .6, 1, 2], ['presa', .4, 1, 2], ['carne_crua', .5, 1, 2]], moedas: [4, 14],
  comp: { tipo: 'voador', visao: 26, altura: 3.2, dist: 8, rasante: 1 }, varsFoto: Object.keys(SERPES),
  golpes: [{ nome: 'sopro', tipo: 'projetil', alc: 18, dano: 13, prep: .75, dur: .2, rec: .5, cd: 2.6, vel: 18, raio: .45 },
  { nome: 'mergulho', tipo: 'investida', alc: 11, min: 4, dano: 15, prep: .6, dur: .55, rec: .7, cd: 5, vel: 15 },
  { nome: 'garras', tipo: 'corpo', alc: 2.2, dano: 13, prep: .45, dur: .2, rec: .45, cd: 1.8, raio: 1.9 }],
  nasce: { dims: ['auren', 'abismo'], biomas: Object.values(SERPES).flatMap(v => v.biomas), dia: 1, noite: 1, ceu: 1, peso: 2.2, grupo: [1, 2],
  max: 4 }, anima: animaSerpe,
  inicia(e, G) { let k = e.var; if (!SERPES[k]) { const b = G && biomaEm(G, e.x, e.z),
    L = Object.keys(SERPES).filter(q => SERPES[q].biomas.includes(b)); k = L[0] || 'mata'; } const v = SERPES[k],
    c = e.def.fichas || (e.def.fichas = {}); e.var = k; e.pal = [0, ...v.pal]; e.elem = v.elem;
    e.def = c[k] || (c[k] = Object.assign(Object.create(e.def),
    { nome: v.nome, elem: v.elem, fraco: v.fraco, golpes: e.def.golpes.map(g => g.nome === 'garras' ? g : ({ ...g, elem: v.elem })) })); },
  extra(e, R, cam, G, p) { const g = golpe(e), b = p.ponto('cabeca', [0, 1.18, -.95]),
    C = { fogo: [1, .45, .1], gelo: [.4, .8, 1], sombra: [.7, .3, 1], terra: [1, .75, .3] }[e.elem] || [.5, 1, .5];
    if (g.n === 'sopro' && g.A > .05) clarao(R, b, .7 * g.A, C, 0, .9, 'mz_halo');
    estrela(e, R, g, g.n === 'garras' ? p.ponto('peD', [.17, .05, 0]) : b, .6, C.map(x => x * .5 + .5)); } });

// ================= textos do bestiário =================
const DESC = {
  gosma: 'Um pingo de vida curioso com caroço aceso. O enfeite na cabeça conta de onde ela veio.',
    gosma_gigante: 'Quando uma gosma come demais, vira esta. Quando esta estoura, viram quatro.',
    gosma_rei: 'Ninguém o coroou. A coroa simplesmente não coube em mais ninguém.',
  goblin: 'Capacete de panela, cutelo e nenhuma vergonha. Nunca anda sozinho.',
    goblin_arqueiro: 'Mira melhor quando está com fome. Está sempre com fome.', goblin_xama: 'Conversa com o fogo. O fogo às vezes responde.',
  lobo: 'Caça em roda. Se você só vê um, já está cercado.', lobo_sombrio: 'A crina é fumaça e o uivo chega antes dele.',
    lobo_boreal: 'O gelo cresceu nas costas dele há tanto tempo que virou osso.',
  esqueleto: 'Uma chama azul no peito lembra os ossos de ficarem juntos.', esqueleto_arqueiro: 'Já não tem olhos, e mesmo assim não erra.',
    sombra: 'Um pedaço do Véu que aprendeu a andar. Não suporta luz.',
    lanterna_viva: 'Papel velho, tinta e cem anos de tédio. Só quer dar um susto, mas a língua queima.',
  aranha: 'Tece fios que os alfaiates de Hanamori pagam em ouro.',
    escorpiao: 'Espera sob a areia. A luz do ferrão é a última coisa que se vê da duna.',
    yeti: 'Guarda o vale dele com carinho. De você, ele não gosta.', golem: 'As runas dizem "não deixe ninguém passar". Ele lê ao pé da letra.',
    automato: 'Alguém deu corda demais e foi embora.',
  cultista: 'Trocou o rosto por uma máscara e o nome por uma promessa do Rei.',
    cavaleiro_umbral: 'Jurou proteger a rainha de um reino que o Véu engoliu. Ainda está de guarda.', olho: 'Observa. Se piscar, corra.',
    diabrete: 'Rouba brasas do Abismo para usar de cabelo.', ruido: 'O que sobra de uma lembrança quando ninguém mais se lembra dela.',
    serpe: 'Dragão de bolso. O bolso precisa ser grande.',
};
for (const k in DESC) if (Reg.bicho[k]) Reg.bicho[k].desc = DESC[k];

// ================= retrato e aquecimento =================
// Retrato para bestiário e interface: Reg.kitMonstro.retrato(G, 'lobo', 256, 256, { var, yaw, est }) → canvas de fundo transparente
const CASCAS = { skaldrun: ['skaldrun_cristal'], general_carmesim: ['general_asas'], rei_sem_nome: ['rei_estatica'], ruido: ['ruido_est'],
  cultista: ['cultista_orbe'] };      // cascas translúcidas entram opacas no retrato
function retrato(G, tipo, w = 256, h = 256, o = {}) {
  const d0 = Reg.bicho[tipo]; if (!d0) return null; const e = { id: o.id || 1, tipo, def: d0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0,
    est: 'parado', andou: 0, flash: 0, ph: 1, hp: d0.hp, hpMax: d0.hp, escala: d0.escala || 1, voa: d0.voa, was: 1, alfa: 1, fixo: 1, ...o };
    if (d0.inicia) d0.inicia(e, null);
  const mk = typeof e.def.modelo === 'function' ? e.def.modelo(e) : e.def.modelo, m = G.R.malha(mk), p = new Pose(m);
    if (e.def.anima) for (let i = 0; i < 12; i++) { p.zera(); e.def.anima(e, p, 1.3 + i * .05, G); }
  const casca = (CASCAS[mk] || (/^gosma/.test(mk) ? ['gosma_gel'] : [])).map(k => G.R.malha(k)), s = e.escala, b = m.bb.slice();
    b[1] = Math.max(b[1], -.3); for (const c of casca) for (let i = 0; i < 6; i++) b[i] = i < 3 ? Math.min(b[i], c.bb[i]) : Math.max(b[i], c.bb[i]);
    const H = (b[4] - b[1]) * s, cy = (b[1] + b[4]) / 2 * s,
    L = Math.max(H, (b[3] - b[0]) * s * (o.larg ?? (casca.length && !/^gosma/.test(mk) ? .55 : .82)), (b[5] - b[2]) * s * .4), fov = .5,
    D = L * .62 / Math.tan(fov / 2) * (o.zoom ? 1 / o.zoom : 1); p.monta(0, -cy + (o.alto || 0) * H, -D, Math.PI + (o.giro ?? -.5), s);
    const lista = [m, ...casca].map((c, i) => ({ malha: c, mats: p.mats, pal: e.pal, traco: i ? 0 : e.def.traco ?? 1 }));
    return G.R.retrato(lista, w, h, { fov, ...o.cam });
}
Reg.kitMonstro.retrato = retrato;
// Esculpir uma malha custa dezenas de milissegundos. Um worker faz isso no carregamento e entrega pronto; sem worker, cada uma nasce na primeira vez que aparece.
function aquece() {
  const nomes = Object.keys(Reg.modelo).filter(k => /^(mz_|gosma|goblin|lobo_(cinza|sombrio|boreal|bruma)|esqueleto|sombra|lanterna|aranha|escorpiao|yeti|golem$|automato|cultista|cavaleiro_(umbral|chama)|olho$|diabrete|ruido|serpe$|colosso|oni|rainha_espinho|skaldrun|tita_|devorador|general_|rei_)/.test(k));
    let w = null;
  try { const src = [...document.scripts].map(s => s.src).find(s => /js\/modelos\/monstros\.js/.test(s));
    if (!src || typeof Worker === 'undefined') return; const raiz = src.replace(/modelos\/monstros\.js.*$/, ''),
    L = ['base', 'ruido', 'blocos', 'atlas', 'itens', 'malha', 'ents', 'modelos/monstros', 'modelos/chefes'].map(f => raiz + f + '.js');
    const cod = `self.GL_HEAD='';self.GL_ENV='';importScripts(${L.map(f => JSON.stringify(f)).join(',')});onmessage=e=>{for(const k of e.data)try{const m=Reg.modelo[k]().fim();postMessage({k,m},[m.buf])}catch(x){postMessage({k,erro:String(x)})}close()};`;
      w = new Worker(URL.createObjectURL(new Blob([cod], { type: 'text/javascript' })));
    w.onerror = e => { if (e.preventDefault) e.preventDefault(); };
      w.onmessage = ({ data: d }) => { if (!d.m || !Reg.modelo[d.k]) return; const faz = Reg.modelo[d.k];
      Reg.modelo[d.k] = () => ({ fim() { Reg.modelo[d.k] = faz; return d.m; } }); }; w.postMessage(nomes); } catch (e) { /* segue sem aquecer */ }
}
Reg.programas.push(() => [[GL_HEAD + GV, GL_HEAD + GL_ENV + GF], [GL_HEAD + GV, GL_HEAD + 'void main(){}']]);
Reg.sistema.push({ nome: 'monstros', ordem: 60, pronto(G) { instala(G.R); aquece(); } });
})();
