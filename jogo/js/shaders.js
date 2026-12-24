// Isekai Sandbox — shaders GLSL ES 3.00. Visual de anime pintado: luz em degraus, sombra azul-violeta, cor saturada.
// Tudo é calculado em posição relativa à câmera para não perder precisão longe da origem.
'use strict';

/* ---- O que outros módulos podem usar nos próprios programas (R.prog(v, f) + R.use/R.set) ----
   GL_HEAD                 versão e precisões
   GL_ENV                  skyBase(dir)            cor do céu sem nuvens
                           fogged(cor, p)          neblina ou água entre a câmera e o ponto p (relativo à câmera)
                           variaRelva(cor, xz)     manchas de cor da relva em coordenadas do mundo (igual ao chão)
                           ventoRelva(xz)          0..1, rajadas claras que correm pelo campo
                           rampaLuz(n·l)           degraus de luz 0..1
   GL_LIGHT (após GL_ENV)  shadowAt(p, n)          0 sombra .. 1 sol (mapa de sombra perto e longe + sombra de nuvem)
                           shade(cor, N, Ng, p, luz, ao, brilho, folha)
   GL_SWAY                 sway(p, mundo, tipo)    1 copa, 2 planta, 3 superfície líquida
   GL_BASIS                base(face, extra, N, U, V)
   GL_CLOUD (após GL_ENV)  clouds(dir) → cor e cobertura das nuvens (mapa pintado por SH.nuvF)
   Cores são lineares: 1.0 = branco no sol do meio-dia; acima de ~1.1 começa a brilhar (bloom). */

const camadaDe = n => T[n] === undefined ? -1 : T[n];

const GL_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow; precision highp sampler3D;
`;

const GL_ENV = `
uniform vec3 uSun, uSunCol, uZen, uHor, uAmb, uCam;
uniform vec3 uCeuM, uCeuO, uCeuN, uPisoL, uAguaR, uAguaF;     // céu: meio, horizonte oposto ao sol, abaixo do horizonte; luz mínima; água rasa e funda
uniform float uTime, uFar, uNight, uUnder, uWet;
uniform float uFogL, uFogK, uNuvK, uNuvS, uRaio, uMundo;      // horizonte distante?, neblina, nuvens (cobertura, força da sombra), relâmpago, dimensão
uniform sampler2D uNoise;

vec3 skyBase(vec3 d){
  float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  vec2 a = d.xz * inversesqrt(dot(d.xz, d.xz) + 1e-5), b = uSun.xz * inversesqrt(dot(uSun.xz, uSun.xz) + 1e-5);
  float az = dot(a, b) * .5 + .5;
  vec3 c = mix(mix(uCeuO, uHor, az * az * (3. - 2. * az)), uCeuM, smoothstep(0., .36, h + .04 * h));
  c = mix(c, uZen, smoothstep(.14, .88, h));
  c += mix(uSunCol, uCeuM * 1.3 + .12, .65 * smoothstep(.34, .60, uSunCol.b)) * (.05 * pow(s, 5.) + .12 * pow(s, 36.)) * (1. - .55 * uNight);
  return mix(c, uCeuN, smoothstep(0., -.4, d.y));
}
vec3 corAgua(vec3 d){                                          // cor do volume de água para onde se olha
  float s = pow(max(dot(d, uSun), 0.), 6.);
  return mix(uAguaF, uAguaR, smoothstep(-.75, .95, d.y)) * (.30 + (uAmb * 1.2 + uSunCol * .35)) + uAguaR * uSunCol * s * .4;
}
vec3 fogged(vec3 c, vec3 p){
  float L = length(p); vec3 d = p / max(L, .001);
  if(uUnder > .5) return mix(corAgua(d), c * mix(vec3(1.), vec3(.55, .95, 1.), 1. - exp(-L * .10)), exp(-L * .034));
  float R = length(p.xz), baixo = exp(-max(p.y + uCam.y - 62., 0.) * .024);
  float f = 1. - exp(-pow(L * uFogK * (.00052 + .00062 * baixo), 1.12));
  f = uFogL > .5 ? max(f, smoothstep(1180., 1590., R)) : max(f * 1.25, smoothstep(uFar * .74, uFar * .985, R));
  f = clamp(f, 0., 1.);
  vec3 s = skyBase(normalize(vec3(d.x, max(d.y, .015), d.z)));
  return mix(c, mix(s, uCeuM * .85 + s * .15, .55 * (1. - f) * (1. - f)), f);     // de perto a neblina puxa para o azul do céu
}
float rampaLuz(float nl){ return .66 * smoothstep(-.01, .08, nl) + .34 * smoothstep(.26, .46, nl); }
vec3 variaRelva(vec3 a, vec2 w){
  float n = texture(uNoise, w * .0031).r * .62 + texture(uNoise, w * .017 + .4).g * .38;
  a *= mix(vec3(.72, .93, .88), vec3(1.), smoothstep(.34, .48, n));
  return a * mix(vec3(1.), vec3(1.20, 1.03, .62), smoothstep(.52, .68, n) * .75);
}
float ventoRelva(vec2 w){
  float v = texture(uNoise, w * vec2(.0105, .0062) - uTime * vec2(.021, .0075)).r * .7 + texture(uNoise, w * .031 - uTime * vec2(.05, .02)).g * .3;
  return smoothstep(.53, .68, v);
}`;

const GL_LIGHT = `
uniform sampler2DShadow uShadow, uShadow2;
uniform mat4 uShM, uShM2;
uniform float uShOn, uShOn2, uShTx, uShTx2;
uniform vec4 uPL[4]; uniform vec3 uPC[4];
float sombraMapa(sampler2DShadow m, vec3 q, float t){
  float s = texture(m, vec3(q.xy + t * vec2(-.9, -.4), q.z)) + texture(m, vec3(q.xy + t * vec2(.4, -.9), q.z))
          + texture(m, vec3(q.xy + t * vec2(.9, .4), q.z)) + texture(m, vec3(q.xy + t * vec2(-.4, .9), q.z));
  return s * .25;
}
float sombraNuvem(vec3 p){
  vec2 w = p.xz + uCam.xz - uSun.xz / max(uSun.y, .3) * (p.y + uCam.y - 64.);
  vec2 q = w * .0017 + uTime * vec2(.0034, .0013);
  float n = texture(uNoise, q).r * .74 + texture(uNoise, q * 3.3 + .37).g * .26, t = mix(.70, .40, clamp(uNuvK, 0., 1.4));
  return 1. - smoothstep(t, t + .06, n) * uNuvS;
}
float sombraSol(vec3 p, vec3 n){                                // só o mapa de sombra
  if(uShOn < .5) return 1.;
  float nl = max(dot(n, uSun), 0.), s = 1.;
  vec3 q = (uShM * vec4(p + n * (.035 + .075 * (1. - nl)), 1.)).xyz;
  vec2 e = abs(q.xy - .5); float m = max(e.x, e.y), k = smoothstep(.45, .492, m);
  if(m < .492 && q.z < 1.) s = sombraMapa(uShadow, vec3(q.xy, q.z - .0003), uShTx);
  if(uShOn2 > .5 && k > 0.){
    vec3 u = (uShM2 * vec4(p + n * (.14 + .30 * (1. - nl)), 1.)).xyz; e = abs(u.xy - .5); float m2 = max(e.x, e.y), s2 = 1.;
    if(m2 < .495 && u.z < 1.) s2 = mix(sombraMapa(uShadow2, vec3(u.xy, u.z - .0004), uShTx2), 1., smoothstep(.42, .495, m2));
    s = mix(s, s2, k);
  } else s = mix(s, 1., k);
  return smoothstep(.12, .88, s);
}
float shadowAt(vec3 p, vec3 n){ return uShOn < .5 ? 1. : sombraSol(p, n) * sombraNuvem(p); }
vec3 luzBloco(vec3 l){                                         // lâmpadas: miolo claro, borda que esquenta
  vec3 q = l * l; return q * vec3(1.35, 1.22, 1.20) + q * q * .35 + l * .035;
}
vec3 luzPontos(vec3 p, vec3 N){
  vec3 s = vec3(0.);
  for(int i = 0; i < 4; i++){ float r = uPL[i].w; if(r <= 0.) continue; vec3 d = uPL[i].xyz - p; float q = length(d), a = max(1. - q / r, 0.);
    s += uPC[i] * a * a * (.40 + .60 * smoothstep(-.05, .45, dot(N, d / max(q, .01)))); }
  return s;
}
// l.rgb = luz de blocos, l.a = luz do céu; N com relevo, Ng da face
vec3 shade(vec3 alb, vec3 N, vec3 Ng, vec3 p, vec4 l, float ao, float gloss, float leaf){
  float sk = l.a * (.30 + .70 * l.a), s0 = sombraSol(p, Ng), sh = s0 * smoothstep(.20, .70, l.a);
  float t = s0 * (1. - s0) * 4.; if(uShOn > .5) sh *= sombraNuvem(p);
  float nl = dot(N, uSun), dif = mix(rampaLuz(nl), .34 + .66 * smoothstep(-.30, .50, nl), leaf), lit = dif * sh;
  vec3 V = normalize(-p), H = normalize(V + uSun), aoC = mix(vec3(.46, .40, .74), vec3(1.), ao);
  vec3 amb = (uAmb * mix(.70 - .18 * leaf, 1.06 + .14 * leaf, N.y * .5 + .5) + uSunCol * mix(.15, .02, N.y * .5 + .5)) * sk;
  vec3 bl = (luzBloco(l.rgb) + luzPontos(p, N)) / (1. + 1.5 * dot(uAmb + uSunCol, vec3(.33)) * sk);
  float lu = dot(alb, vec3(.30, .55, .15)); vec3 albS = mix(alb, lu * vec3(.95, .88, 1.30), .20);                    // na sombra a cor escorrega para o violeta
  vec3 c = albS * ((amb + uPisoL) * aoC) + alb * (bl * aoC + uSunCol * lit * mix(1., ao, .22));
  c += alb * alb * uSunCol * vec3(.26, .05, .08) * t * dif * l.a;          // borda da sombra mais quente
  if(gloss > .03){ float e = pow(max(dot(N, H), 0.), mix(10., 140., gloss)); c += uSunCol * lit * smoothstep(.25, .75, e) * gloss * gloss * .75; }
  if(leaf > 0.) c += alb * vec3(1.05, 1.1, .55) * uSunCol * (.28 + .72 * sh) * smoothstep(.2, .7, l.a) * leaf * .80 * pow(max(dot(-V, uSun), 0.), 3.);
  return c;
}`;

const GL_SWAY = `
vec3 sway(vec3 p, vec3 w, float k){
  if(k < .5) return p; float t = uTime;
  if(k > 2.5) return p + vec3(0., sin(t * 1.4 + w.x * .9 + w.z * .5) * .035 + sin(t * 2.1 - w.z * 1.3 + w.x * .4) * .025, 0.);
  float r = .55 + .45 * sin(t * .8 - w.x * .045 - w.z * .03) + .35 * sin(t * 1.7 - w.x * .11 + w.z * .06);     // rajada que atravessa o campo
  if(k < 1.5) return p + vec3(sin(t * 1.3 + w.x * .8 + w.y * .6), sin(t * 1.7 + w.z * 1.1 + w.x) * .6, cos(t * 1.1 + w.z * .7 + w.y * .5)) * (.022 + .026 * r);
  return p + vec3(.055 * r + sin(t * 2.3 + w.x * .55 + w.z * .3) * .045 + sin(t * 4.6 + w.x * 2.) * .018, -.02 * r, .03 * r + cos(t * 1.7 + w.z * .6) * .04) * 1.25;
}`;

const GL_BASIS = `
const vec3 FN[6] = vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
const vec3 FU[6] = vec3[6](vec3(0,0,-1),vec3(0,0,1),vec3(1,0,0),vec3(1,0,0),vec3(1,0,0),vec3(-1,0,0));
const vec3 FV[6] = vec3[6](vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1),vec3(0,1,0),vec3(0,1,0));
const vec3 DR[4] = vec3[4](vec3(1,0,0),vec3(-1,0,0),vec3(0,0,1),vec3(0,0,-1));
// base da face, incluindo a rampa (face 6, direção em ex)
void base(int f, int ex, out vec3 N, out vec3 U, out vec3 V){
  if(f == 6){ vec3 d = DR[ex]; N = normalize(vec3(0,1,0) - d); V = normalize(vec3(0,1,0) + d); U = cross(V, N); } else { N = FN[f]; U = FU[f]; V = FV[f]; }
}`;

// Nuvens: o relevo é marchado aos poucos num mapa do céu (SH.nuvF); aqui ele ganha borda nítida e cor em três tons.
const GL_CLOUD = `
uniform sampler2D uCeuA, uCeuB; uniform float uCeuK;
vec4 clouds(vec3 d){
  if(uMundo > 1.5 && uMundo < 2.5 && d.y < 0.) d = vec3(d.z, -d.y, -d.x);             // no Mar Astral há nuvens também embaixo
  if(d.y < .010) return vec4(0.);
  vec2 u = vec2(atan(d.z, d.x) * .15915494, pow(d.y, .6)), t = texture(uNoise, vec2(u.x * 11., u.y * 2.6)).rg - .5;
  u += t * vec2(.0009, .0022);
  vec4 m = mix(textureLod(uCeuA, u, 0.), textureLod(uCeuB, u, 0.), uCeuK);
  if(m.a < .02) return vec4(0.);
  if(uMundo > 2.5 && uMundo < 3.5) m *= 1. - .85 * smoothstep(.955, .985, dot(d, normalize(vec3(.30, .40, -.86))));
  if(m.a < .02) return vec4(0.);
  vec3 q = m.rgb / m.a; float a = smoothstep(.16, .60, m.a), s = max(dot(d, uSun), 0.), L = q.r + t.x * .10;
  float t1 = smoothstep(.10, .24, L), t2 = smoothstep(.40, .58, L), fino = 1. - smoothstep(.45, .97, m.a);
  // depois do pôr do sol o horizonte ainda acende as nuvens
  vec3 luz = uSunCol * .92 + uAmb * .52, som = uAmb * .80 + uCeuM * .20 + uHor * .16, c; luz += uHor * .42 * (1. - min(dot(uSunCol, vec3(.45)), 1.));
  som = mix(som * vec3(.80, .82, .96), som * 1.12, smoothstep(.25, .85, q.g)) * mix(vec3(1.), vec3(.62, .78, 1.05), uNight);
  luz = mix(luz, vec3(1.02, 1.01, 1.) * max(luz.r, luz.g), .62 * smoothstep(.34, .60, uSunCol.b));      // de dia o alto da nuvem é branco limpo
  float fecha = smoothstep(.78, 1.25, uNuvK); luz = mix(luz, vec3(dot(luz, vec3(.33))) * vec3(.60, .64, .78), fecha);
    som = mix(som, vec3(dot(som, vec3(.33))) * vec3(.62, .66, .86) * mix(.72, 1.42, smoothstep(.34, .66, texture(uNoise,
    d.xz / (d.y + .10) * .042 + uTime * .0012).r)), fecha);
  if(uMundo > 2.5 && uMundo < 3.5){                                                   // Eco: ventre aceso pelos neons
    float n = texture(uNoise, d.xz / (d.y + .12) * .055 + uTime * .0015).r; vec3 neon = mix(vec3(.62, .05, .34), vec3(.03, .20, .50), smoothstep(.42, .58, n));
    c = mix(neon * (.26 + .40 * smoothstep(.45, .02, d.y)), vec3(.035, .022, .095), smoothstep(.10, .62, q.g + t.x * .3));
      c += neon * .30 * fino + vec3(.10, .08, .22) * t2 * .35;
  } else if(uMundo > .5 && uMundo < 1.5) c = mix(vec3(.17, .016, .016), vec3(.030, .003, .012), smoothstep(.10, .60, q.g + t.x * .4)) + vec3(1.3, .24,
    .03) * smoothstep(.25, .85, fino) * .22 + vec3(.45, .05, .01) * exp(-d.y * 7.) * .45;
  else {
    if(uMundo > 1.5 && uMundo < 2.5){ luz = mix(vec3(1.02, .74, .86), vec3(.82, .86, 1.04), smoothstep(-.6, .6, dot(d, vec3(.7, .1, .7))));
      som = mix(vec3(.36, .24, .66), vec3(.22, .34, .72), smoothstep(-.5, .5, d.x)) * mix(.75, 1.15, q.g); }
    c = mix(mix(som, mix(som, luz, .55), t1), luz, t2);
    c += uSunCol * (fino * .55 + .10) * pow(s, 7.) * (1.1 + 1.4 * pow(s, 40.));      // contorno de luz perto do sol
  }
  if(uRaio > .01) c += vec3(.55, .60, .95) * uRaio * (.18 + .50 * q.g) * mix(.35, 1.7, smoothstep(.34, .68, texture(uNoise, d.xz / (d.y + .10) * .065).g));
  c = mix(c, skyBase(vec3(d.x, max(d.y * .4, 0.), d.z)), clamp(q.b, 0., 1.) * .72);   // as de longe se dissolvem no ar
  return vec4(c, a * smoothstep(.010, .055, d.y));
}`;

// Espirais dos portais e lava
const GL_VIVO = `
uniform sampler2D uArte; uniform vec4 uPort[4]; uniform float uPortH[4];
vec3 lava(vec3 w, vec3 N){
  vec2 q = abs(N.y) > .5 ? w.xz : vec2(w.x + w.z, w.y * .7 + uTime * .55);
  vec2 f = (texture(uNoise, q * .021 + uTime * .0045).rg - .5) * .34;
  float e = texture(uArte, q * .058 + f + uTime * .004).r, b = texture(uNoise, q * .030 + f * .6 - uTime * .006).r,
    k = b * .95 + e * .42 + .05 * sin(uTime * .9 + w.x * .3 + w.z * .23);
  vec3 c = mix(vec3(.17, .012, .022), vec3(.86, .075, .015), smoothstep(.40, .49, k));
  c = mix(c, vec3(1.75, .42, .035), smoothstep(.52, .60, k)); return mix(c, vec3(2.7, 1.55, .42), smoothstep(.72, .82, k));
}
vec3 portal(vec3 p, vec3 w, vec3 N, vec3 U, float tipo){
  vec2 q = vec2(dot(w, U), w.y) * .30; float achou = 0., razao = 1.;
  for(int i = 0; i < 4; i++){ vec3 e = p - uPort[i].xyz; float r = uPort[i].w; if(r <= 0.) continue; vec2 g = vec2(dot(e, U) / r, e.y / uPortH[i]);
    if(abs(g.x) < 1.06 && abs(g.y) < 1.06 && abs(dot(e, N)) < 1.2){ q = g; achou = 1.; razao = r / uPortH[i]; break; } }
  if(achou < .5) q = fract(q) * 2. - 1.;
  float r = length(q), a = atan(q.y, q.x), n = texture(uNoise, q * .16 + uTime * .021).r - .5, g = 0.;
  if(tipo > 2.5) { float fx = floor(q.y * 22. + uTime * 9.); g = step(.90, fract(sin(fx * 12.9898 + floor(uTime * 14.)) * 43758.5)); a += g * .9; r += g * .08; }
  float giro = a * 3. + 5.2 * log(r + .10) + n * 3.4, b1 = sin(giro - uTime * 2.1), b2 = sin(giro * 2. + 1.3 - uTime * 3.4);
  float f = smoothstep(.05, .85, b1) * .75 + smoothstep(.55, .95, b2) * .55, miolo = exp(-r * r * 13.), ret = max(abs(q.x), abs(q.y)),
    borda = smoothstep(.86, 1., ret + n * .10);
  vec3 fundo, brilho, claro;
  if(tipo < 1.5){ fundo = vec3(.015, .07, .34); brilho = vec3(.12, .72, 1.45); claro = vec3(1.25, 1.75, 2.1); }
  else if(tipo < 2.5){ fundo = vec3(.20, .008, .03); brilho = vec3(1.55, .20, .07); claro = vec3(2.3, 1.25, .45); }
  else { fundo = vec3(.12, .02, .30); brilho = vec3(1.50, .16, 1.20); claro = vec3(.55, 1.9, 2.2); }
  vec3 V = normalize(p); vec2 par = q + vec2(dot(V, U), V.y) * .55; float es = texture(uArte, par * .55 + vec2(0., uTime * .013)).a;
  vec3 c = fundo * (.55 + 1.1 * n) + brilho * f * smoothstep(1.55, .10, r) * .80 + claro * (miolo * 1.1 + borda * .60 + smoothstep(.62, .9,
    es) * smoothstep(.2, .7, r) * .9) + brilho * exp(-r * 3.2) * .55;
  if(tipo > 2.5) c = c * (.82 + .30 * sin(w.y * 40. + uTime * 6.)) + g * vec3(.5, 1.1, 1.2) * .6;
  return c;
}`;

const SH = {};

// ---------- chunks ----------
SH.chunkV = GL_HEAD + `
layout(location=0) in uvec3 aD;
uniform mat4 uVP; uniform vec3 uOrg, uCam; uniform float uTime; uniform sampler2D uClasse;
out vec3 vP; out vec2 vUV; out vec4 vL; out float vAO; flat out ivec4 vI; flat out float vFol; flat out int vEx; flat out vec4 vCls;` + GL_SWAY + `
void main(){
  vec3 q = vec3(aD.x & 511u, (aD.x >> 9) & 4095u, (aD.x >> 21) & 511u) / 16. - vec3(4., 1., 4.), p = q + uOrg;
  uint b = aD.y; float s = float((b >> 21) & 3u); p = sway(p, p + uCam, s); vP = p;
  vUV = vec2((b >> 3) & 31u, (b >> 8) & 31u) / 16.;
  vI = ivec4(b & 7u, (b >> 13) & 255u, (b >> 23) & 15u, (b >> 27) & 3u); vEx = int(b >> 30);          // face, camada, tinta, tipo de tinta
  vFol = ((b >> 29) & 1u) == 1u ? 1. : (s == 1. ? .6 : 0.);
  vCls = texelFetch(uClasse, ivec2(vI.y, 0), 0) * 255.;
  vL = vec4(aD.z & 255u, (aD.z >> 8) & 255u, (aD.z >> 16) & 255u, aD.z >> 24) / 255.;
  float a = float(aD.x >> 30); vAO = a > 2.5 ? 1. : a > 1.5 ? .72 : a > .5 ? .46 : .24;
  gl_Position = uVP * vec4(p, 1.);
}`;

SH.chunkF = GL_HEAD + `
in vec3 vP; in vec2 vUV; in vec4 vL; in float vAO; flat in ivec4 vI; flat in float vFol; flat in int vEx; flat in vec4 vCls; out vec4 o;
uniform sampler2DArray uTex, uMat; uniform float uCut, uPerto; uniform vec4 uBreak; uniform vec3 uRamp[6];` + GL_ENV + GL_LIGHT + GL_BASIS + GL_VIVO + `
float acaso(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  float lay = float(vI.y); int tk = vI.w, cls = int(vCls.r + .5); vec3 bp = vP + uCam, N, bU, bV; float dist = length(vP);
  base(vI.x, vEx, N, bU, bV); vec3 Ng = N;
  if(uCut > .5 && vEx == 2 && vFol < .5){ o = vec4(fogged(portal(vP, bp, Ng, bU, float(cls) - 9.), vP), 1.); return; }
  if(uCut < .5 && vEx == 1 && vI.x < 6 && cls == 8){ o = vec4(fogged(lava(bp, Ng), vP), 1.); return; }
  if(uCut > .5 && vFol > .5){                                   // planta colada na câmera se desfaz em pontinhos, para não tapar a cena
    float pd = length(vP * vec3(1., 1.45, 1.)); if(pd < uPerto && smoothstep(uPerto * .5, uPerto, pd) < fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))))) discard; }
  vec4 t, m; bool copa = vFol > .5 && vFol < .9;
  if(copa){                                                     // faces da copa: folhagem contínua no mundo, girada, com duas amostras trocadas para esconder a emenda do ladrilho
    vec2 q = vec2(dot(bp, bU), dot(bp, bV)); q = mat2(.87, .49, -.49, .87) * q * .78 + vec2(dot(bp, N) * .37); vec2 dx = dFdx(q), dy = dFdy(q), a = fract(q), b = fract(q + .5), e = min(a, 1. - a);
    float w = smoothstep(.10, .24, min(e.x, e.y)); t = mix(textureGrad(uTex, vec3(b, lay), dx, dy), textureGrad(uTex, vec3(a, lay), dx, dy), w); m = mix(textureGrad(uMat, vec3(b, lay), dx, dy), textureGrad(uMat, vec3(a, lay), dx, dy), w);
  } else { t = texture(uTex, vec3(vUV, lay)); m = texture(uMat, vec3(vUV, lay)); }
  if(uCut > .5){ vec2 g = fwidth(vUV) * 128.; float m = log2(max(max(g.x, g.y), 1.)); if(t.a < mix(.5, .20, clamp(m / 3.5, 0., 1.))) discard; }
  vec3 alb = t.rgb * t.rgb * (.75 + .25 * t.rgb); float folha = vFol, ao = vAO, ef = m.a, gloss = m.z;
  bool relva = tk == 1 || (tk == 2 && t.a < .5);
  if(relva){ float r = float(vI.z) / 15. * 5.; int i = min(int(r), 4); alb *= mix(uRamp[i], uRamp[i + 1], r - float(i)) * 1.40; }
  if(cls == 3 || relva) alb = variaRelva(alb, bp.xz);
  else { float mac = texture(uNoise, bp.xz * .011 + bp.y * .007).r; alb *= mix(vec3(.86, .87, .95), vec3(1.10, 1.08, 1.03), smoothstep(.32, .68, mac)); }

  alb *= 1. - .17 * smoothstep(.55, 1., dot(alb, vec3(.33)));                    // brancos guardam folga para não estourar
  // relevo pintado: forte de perto, some ao longe
  vec3 n = m.xyz * 2. - 1.; n.xy *= min(.85, 14. / max(dist, 1.));
  if(uCut > .5 && !gl_FrontFacing && vFol < .9){ N = -N; Ng = -Ng; }
  if(vFol < .5) N = normalize(bU * n.x + bV * n.y + N * sqrt(max(1. - dot(n.xy, n.xy), .05)));
  else if(vFol < .9){                                           // bloco de copa: arredonda e quebra em tufos
    vec2 w = texture(uNoise, vec2(bp.x + bp.y * .7, bp.z - bp.y * .6) * .11).rg - .5; N = normalize(N * .55 + vec3(w.x * 2.4, .6, w.y * 2.4)); folha = .75;
    ao = mix(ao, 1., .25); alb *= .80;                          // o miolo da copa fica mais fundo que os tufos
  } else if(vEx == 1){                                          // tufo solto: normal de almofada
    vec3 U = normalize(vec3(dFdx(vP.x) * dFdy(vUV.y) - dFdy(vP.x) * dFdx(vUV.y), 0., dFdx(vP.z) * dFdy(vUV.y) - dFdy(vP.z) * dFdx(vUV.y)) + 1e-6);
    vec2 u = vUV - .5; N = normalize(U * u.x * 1.5 * sign(dFdx(vUV.x) * dFdy(vUV.y) - dFdy(vUV.x) * dFdx(vUV.y) + 1e-9) + vec3(0., .75 - u.y * 1.5,
      0.) - normalize(vP) * .25); Ng = vec3(0., 1., 0.);
    ao = mix(.45, 1., smoothstep(1., .15, vUV.y)); folha = .9;
  } else { N = Ng = vec3(0., 1., 0.); ao = mix(.38, 1., smoothstep(1., .25, vUV.y)); folha = .55; }

  if(uBreak.w > 0.){ vec3 q = bp - uBreak.xyz - Ng * .01;
    if(all(greaterThan(q, vec3(-.002))) && all(lessThan(q, vec3(1.002)))){
      float k = texture(uTex, vec3(vUV, ${camadaDe('rachadura')}.)).r, z = smoothstep(uBreak.w + .05, uBreak.w - .03, k);
      alb = mix(alb, alb * vec3(.10, .08, .16), z); ef *= 1. - z; } }

  vec4 l = vL; if(uUnder > .5) l.a = .50 + .50 * l.a;                                                // dentro d'água a luz se espalha
  vec3 c = shade(alb, N, Ng, vP, l, ao, gloss * (1. - .5 * folha), folha), V = vP / dist;
  if(relva && Ng.y > .5 && uNight < .9) c += c * ventoRelva(bp.xz) * .20 * (1. - uNight) * smoothstep(.3, .8, vL.a);
  if(cls == 1 || cls == 5){                                     // cristal e gelo: camadas internas em paralaxe, borda acesa
    vec2 par = vec2(dot(V, bU), dot(V, bV)) / max(abs(dot(V, Ng)), .28); vec2 s = vec2(dot(bp, bU), dot(bp, bV));
    vec4 g1 = texture(uArte, (s + par * .30) * .19), g2 = texture(uArte, (s + par * .85) * .115 + .4);
      float fr = pow(1. - abs(dot(V, N)), 2.5), k = cls == 1 ? 1. : .30;
    vec3 cor = t.rgb * t.rgb, funda = cor * cor * 1.25; float faceta = smoothstep(.30, .62, g2.b) * .55 + smoothstep(.25, .75, g2.g) * .45;
    c = mix(c, mix(funda, cor * 1.15, faceta) * (dot(uAmb + uSunCol * .5, vec3(.33)) * vL.a + .42), .62 * k);
    c += cor * k * (.34 * smoothstep(.80, 1., g1.r) + .26 * faceta) + mix(cor, vec3(1.), .35) * (uAmb + uSunCol * .3 + .12) * fr * .75 * mix(1., vL.a, .6);
  } else if(cls == 2 && dist < 46.){                            // neve: cintilar que muda com o olhar
    vec3 gp = bp * 22. + Ng * .5, q = floor(gp); float r = acaso(q), b = fract(r * 53. + dot(V, vec3(5.1, 3.3, 4.2)) + uTime * .06);
    c += (uSunCol * .9 + uAmb * .4) * step(.970, r) * smoothstep(.46, .12, length((fract(gp) - .5) * (1. - abs(Ng)))) * smoothstep(.88, 1.,
      b) * smoothstep(46., 14., dist) * 1.7 * vL.a;
  }
  float pulso = cls == 6 ? .82 + .30 * sin(uTime * 9. + bp.x * 3. + bp.z * 5.) * sin(uTime * 5.3 + bp.y) : 1. + .10 * sin(uTime * 1.7 + bp.x + bp.z * 1.3);
  if(cls == 7) pulso *= 1. - .75 * step(.985, fract(sin(floor(uTime * 11.) * 7.13 + floor(bp.x / 3.) * 3.1 + floor(bp.z / 3.) * 5.7) * 437.5));
  c += t.rgb * t.rgb * ef * (cls == 1 ? .55 : 1.55) * pulso;
  if(uUnder > .5 && Ng.y > -.5){ float k = min(texture(uArte, bp.xz * .10 + uTime * .013).r, texture(uArte, bp.xz * .083 - uTime * .017 + .3).r);
    c += alb * uSunCol * smoothstep(.16, .55, k) * 1.5 * l.a * smoothstep(-.2, .6, Ng.y) * exp(-max(63. - bp.y, 0.) * .05); }
  o = vec4(fogged(c, vP), uCut > .5 || vFol > .1 ? 1. : .5);    // alfa .5 = aceita o traço de contorno do pós
}`;

SH.chunkS = GL_HEAD + `
layout(location=0) in uvec3 aD; uniform mat4 uVP; uniform vec3 uOrg, uCam; uniform float uTime; out vec3 vUV;` + GL_SWAY + `
void main(){
  vec3 p = vec3(aD.x & 511u, (aD.x >> 9) & 4095u, (aD.x >> 21) & 511u) / 16. - vec3(4., 1., 4.) + uOrg; p = sway(p, p + uCam, float((aD.y >> 21) & 3u));
  vUV = vec3(vec2((aD.y >> 3) & 31u, (aD.y >> 8) & 31u) / 16., float((aD.y >> 13) & 255u)); gl_Position = uVP * vec4(p, 1.);
}`;
SH.shadowF = GL_HEAD + `in vec3 vUV; uniform sampler2DArray uTex; uniform float uCut; void main(){ if(uCut > .5 && texture(uTex, vUV).a < .4) discard; }`;

// ---------- caixas instanciadas: itens, partículas, mão do jogador ----------
SH.boxV = GL_HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; layout(location=2) in float aF;
layout(location=3) in vec4 m0; layout(location=4) in vec4 m1; layout(location=5) in vec4 m2; layout(location=6) in vec4 aC;
  layout(location=7) in vec4 aL; layout(location=8) in vec4 aB;
uniform mat4 uVP; out vec3 vP, vN, vT, vB; out vec3 vUV; out vec4 vC, vL;` + GL_BASIS + `
void main(){
  vec4 q = vec4(aP, 1.); vec3 p = vec3(dot(m0, q), dot(m1, q), dot(m2, q)); mat3 M = transpose(mat3(m0.xyz, m1.xyz, m2.xyz)); int f = int(aF);
  vN = normalize(M * FN[f]); vT = normalize(M * FU[f]); vB = normalize(M * FV[f]); vP = p; vUV = vec3(aT * aB.w, f == 2 ? aB.x : f == 3 ? aB.y : aB.z);
  vC = aC; vL = aL; gl_Position = uVP * vec4(p, 1.);
}`;
SH.boxF = GL_HEAD + `
in vec3 vP, vN, vT, vB; in vec3 vUV; in vec4 vC, vL; out vec4 o; uniform sampler2DArray uTex, uMat; uniform float uNoFog;` + GL_ENV + GL_LIGHT + `
void main(){
  int c0 = int(vUV.z + .5); vec4 t = texture(uTex, vUV); if(t.a < .35 && c0 != ${camadaDe('capim_lado')}) discard;
  vec4 m = texture(uMat, vUV); vec3 n = m.xyz * 2. - 1., N = normalize(vT * n.x * .7 + vB * n.y * .7 + vN), col = vC.rgb;
  if(c0 == ${camadaDe('capim_lado')} && t.a >= .5) col = vec3(1.);
  vec3 alb = t.rgb * t.rgb * (.75 + .25 * t.rgb) * col, c = shade(alb, N, normalize(vN), vP, vL, 1., m.z, 0.);
  c += t.rgb * t.rgb * m.a * 1.5; c = mix(c, vC.rgb * 2.4, vC.a); o = vec4(uNoFog > .5 ? c : fogged(c, vP), 1.);
}`;
SH.boxS = GL_HEAD + `
layout(location=0) in vec3 aP; layout(location=3) in vec4 m0; layout(location=4) in vec4 m1; layout(location=5) in vec4 m2; uniform mat4 uVP; out vec3 vUV;
void main(){ vec4 q = vec4(aP, 1.); vUV = vec3(0.); gl_Position = uVP * vec4(dot(m0, q), dot(m1, q), dot(m2, q), 1.); }`;

SH.quadV = GL_HEAD + `out vec2 vUV; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUV = p; gl_Position = vec4(p * 2. - 1., 1., 1.); }`;

// ---------- arte gerada uma vez: R = teia de luz (cáusticas, rachaduras), G = bolhas de espuma, B = manchas, A = pontos de brilho ----------
SH.arteF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uNoise;
vec2 h(vec2 p, float n){ p = mod(p, n); return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
vec2 worley(vec2 p, float n){ p *= n; vec2 i = floor(p), f = fract(p); float a = 9., b = 9.;
  for(int y = -2; y < 3; y++) for(int x = -2; x < 3; x++){ vec2 g = vec2(x, y), r = g + h(i + g, n) * .92 - f; float d = dot(r, r); if(d < a){ b = a;
    a = d; } else if(d < b) b = d; }
  return sqrt(vec2(a, b)); }
void main(){
  vec2 u = vUV, w = (texture(uNoise, u).rg - .5) * .10; vec2 a = worley(u + w, 7.), b = worley(u - w.yx, 16.), c = worley(u + w * .5, 26.);
  float teia = 1. - smoothstep(.0, .30, a.y - a.x), fina = 1. - smoothstep(.0, .22, b.y - b.x);
  o = vec4(clamp(teia * .82 + teia * fina * .45, 0., 1.), 1. - smoothstep(.10, .62, b.x), texture(uNoise, u * 2.).r * .6 + texture(uNoise,
    u * 5.).g * .4, smoothstep(.17, .0, c.x));
}`;

// ---------- ruído 3D em camadas para as nuvens: R, G, B = almofadas (Worley invertido) em três escalas; A = Perlin-Worley largo ----------
SH.ru3F = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform float uZ;
vec3 h(vec3 p, float n){ p = mod(p, n); return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5,
  271.9, 124.6)))) * 43758.5453); }
float almofada(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p); float m = 9.;
  for(int z = -1; z < 2; z++) for(int y = -1; y < 2; y++) for(int x = -1; x < 2; x++){ vec3 g = vec3(x, y, z), r = g + h(i + g, n) - f; m = min(m, dot(r, r)); }
  return 1. - clamp(m, 0., 1.); }
float valor(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(h(i, n).x, h(i + e.yxx, n).x, f.x), mix(h(i + e.xyx, n).x, h(i + e.yyx, n).x, f.x), f.y), mix(mix(h(i + e.xxy, n).x, h(i + e.yxy,
    n).x, f.x), mix(h(i + e.xyy, n).x, h(i + e.yyy, n).x, f.x), f.y), f.z); }
void main(){ vec3 p = vec3(vUV, uZ); o = vec4(almofada(p, 4.), almofada(p, 9.), almofada(p, 19.), valor(p, 3.) * .6 + valor(p, 7.) * .4); }`;

// ---------- planta baixa das nuvens (64 km de lado, centrada na câmera): R = envoltória de cada cúmulo, G = altura dele ----------
SH.climF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uNoise; uniform float uNuvK, uT; uniform vec4 uCamadaN;
const vec2 VENTO = vec2(.0042, .0016);                          // km por segundo
vec4 h4(vec2 p){ return fract(sin(vec4(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)), dot(p, vec2(97.3,
  157.7)))) * 43758.5453); }
void main(){
  vec2 w = (vUV - .5) * 64., q = w - VENTO * uT;
    q += (textureLod(uNoise, q * .035, 0.).rg - .5) * 2.6 + (textureLod(uNoise, q * .13, 0.).gr - .5) * .9; float env = -.66, alt = .2;
  for(int k = 0; k < 2; k++){                                   // k = 0: torres enormes e raras; k = 1: cúmulos pequenos espalhados
    float C = (k == 0 ? 5.6 : 2.1) / uCamadaN.z; vec2 g = q / C, i = floor(g), f = fract(g);
    for(int y = -1; y < 2; y++) for(int x = -1; x < 2; x++){ vec2 c = vec2(x, y); vec4 h = h4(i + c + float(k) * 37. + 11.3);
      float cob = clamp(uNuvK * (k == 0 ? 1.15 : .74), 0., 1.3), D = length((i + c + .5 + (h.yz - .5) * .55) * C + VENTO * uT),
      longe = k == 0 ? smoothstep(8.4, 10.2, D) : smoothstep(2.8, 5.2, D);
      if(h.x >= cob * mix(uNuvK > .9 || uCamadaN.z > 2. ? .85 : .0, 1., longe)) continue; vec2 d = f - c - .5 - (h.yz - .5) * .55;
        float R = (k == 0 ? mix(.34, .58, h.w) : mix(.18, .38, h.w)) * mix(.88, 1.6, smoothstep(.5, 1.3, uNuvK)), e = 1. - dot(d, d) / (R * R);
      if(e > env){ env = e; alt = k == 0 ? mix(.55, 1., h.w) : mix(.12, .26, h.w); } }
  }
  // tempo fechado: manto contínuo
  if(uNuvK > .85){ float t = textureLod(uNoise, q * .05, 0.).r, m = smoothstep(.85, 1.35, uNuvK), v = smoothstep(.62 - .42 * m, .80 - .42 * m,
    t) * (.55 + .4 * m); if(v > env){ env = v; alt = max(alt, .30); } }
  o = vec4(env * .6 + .4, alt, 0., 1.);                         // guarda também o lado de fora, para a marcha saber quando chega perto
}`;

// ---------- mapa das nuvens: azimute × elevação. RGB premultiplicado: luz direta, luz de cima, distância; A = cobertura ----------
SH.nuvF = GL_HEAD + `
in vec2 vUV; out vec4 o;
// base, topo (km), escala, densidade
uniform sampler3D uRu3; uniform sampler2D uClima; uniform vec3 uSun; uniform float uNuvK, uT, uMundo; uniform vec4 uCamadaN; uniform float uPassos;
const vec2 VENTO = vec2(.0042, .0016);
float campo(vec3 p, bool fino){                                 // > 0 dentro da nuvem; cresce para o miolo
  vec2 c = textureLod(uClima, p.xz / 64. + .5, 0.).rg; c.r = (c.r - .4) / .6; if(c.r <= -.60) return -1.;
  float h = (p.y - uCamadaN.x) / (uCamadaN.y - uCamadaN.x), H = c.g; if(h <= -.01 || h > H * 1.35) return -1.;
  float k = max(h, 0.) / H, corpo = c.r - k * sqrt(k) * .92; if(corpo < -.75) return -1.;
  vec3 q = p; q.xz -= VENTO * uT; q *= uCamadaN.z; q.y *= 1.12; vec4 a = textureLod(uRu3, q * .27, 0.), b = textureLod(uRu3, q * .71 + .31, 0.);
  float r = corpo * 1.05 + (a.r - .70) * .95 + (a.g - .66) * .46 + (b.g - .66) * .20;
    if(fino) r += (b.b - .62) * .15 + (textureLod(uRu3, q * 1.9 + .6, 0.).b - .62) * .075;
  return min(r, h * 14. + .02);
}
void main(){
  float a = vUV.x * 6.2831853, y = pow(clamp(vUV.y, 0., 1.), 1. / .6), c = sqrt(max(1. - y * y, 0.)); vec3 d = vec3(cos(a) * c, y, sin(a) * c);
  float B = uCamadaN.x, T1 = uCamadaN.y; o = vec4(0.); if(y < .018 || uNuvK <= .001) return;
  float t0 = B / y, t1 = min(T1 / y, 30.); if(t0 > 29.) return;
  float dt = (t1 - t0) / uPassos, df = clamp(dt * .22, .016, .06), t = t0, T = 1., vazio = 9., tv = t0; vec3 S = vec3(0.);
    vec3 sol = normalize(vec3(uSun.x, max(uSun.y, .06), uSun.z)); int n = int(uPassos * 3.);
  for(int i = 0; i < n; i++){
    if(t > t1 || T < .015) break; vec3 p = d * t; float r = campo(p, true), x = clamp(r * 6.5, 0., 1.);
    if(x > 0.){
      // acha a superfície para não deixar degraus
      if(vazio > 0. && t > tv){ float lo = tv, hi = t; for(int b = 0; b < 6; b++){ float md = (lo + hi) * .5; if(campo(d * md, true) > 0.) hi = md;
        else lo = md; } t = hi + df * .35; p = d * t; r = campo(p, true); x = clamp(r * 6.5, .05, 1.); }
      vazio = 0.; float od = 0., s = .055; vec3 l = p;
      for(int j = 0; j < 5; j++){ l += sol * s; od += clamp(campo(l, false) * 5., 0., 1.) * s; s *= 1.8; }
      float relevo = clamp(.5 + (r - campo(p + sol * .16, false)) * 1.9, 0., 1.), cima = clamp(campo(p + vec3(0., .16, 0.), false) * 4., 0.,
        1.) * .5 + clamp(campo(p + vec3(0., .42, 0.), false) * 4., 0., 1.) * .5, h = (p.y - B) / (T1 - B);
      float A = 1. - exp(-x * df * uCamadaN.w * (1.6 + 2.6 * smoothstep(9., 3., t))), L = exp(-od * 3.4) * mix(.30, 1., relevo),
        U = clamp((1. - .62 * cima) * (.42 + h * 1.6), 0., 1.);
      S += T * A * vec3(L, U, smoothstep(7., 28., t)); T *= 1. - A; t += df * (1. + t * .05);
    } else { tv = t; vazio += 1.; t += r <= -1. ? dt * .5 : clamp(-r * .42, df * 1.3, .30); }
  }
  o = vec4(S, 1. - T);
}`;

// ---------- céu ----------
SH.skyF = GL_HEAD + `
in vec2 vUV; out vec4 o;
uniform mat4 uIVP; uniform vec3 uMoon, uSolV; uniform mat3 uStar; uniform float uAurora; uniform sampler2D uArte; uniform sampler3D uRu3;` + GL_ENV + GL_CLOUD + `
float h2(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ig(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
// três constelações: a Raposa, a Coroa e o Trem (xy em radianos no plano tangente, z = brilho)
const vec3 CE[21] = vec3[21](
  vec3(-.17,.02,.9),vec3(-.10,.10,.7),vec3(-.05,.05,.6),vec3(.05,.06,.7),vec3(.10,.11,.8),vec3(.13,-.02,.6),vec3(.0,-.09,1.),
  vec3(-.16,-.05,.8),vec3(-.13,.09,.9),vec3(-.06,.0,.6),vec3(.0,.12,1.),vec3(.06,.0,.6),vec3(.13,.09,.9),vec3(.16,-.05,.8),
  vec3(-.20,-.04,.8),vec3(-.20,.06,.7),vec3(-.06,.06,.6),vec3(-.05,.11,.9),vec3(.05,.11,.7),vec3(.06,-.04,.8),vec3(.19,-.05,1.));
const vec3 CC[3] = vec3[3](vec3(.35,.62,-.70),vec3(-.74,.50,.45),vec3(.62,.38,.68));
vec3 estrelas(vec3 s, float forca){
  vec3 e = vec3(0.); float mw = dot(s, normalize(vec3(.5, .35, .8))), denso = exp(-mw * mw * 13.);
  for(int k = 0; k < 2; k++){
    float G = k == 0 ? 34. : 78.; vec3 i = floor(s * G); float r = h2(i + float(k) * 7.), r2 = fract(r * 91.7); if(r < (k == 0 ? .86 : .82 - .34 * denso)) continue;
    vec3 e0 = normalize(i + .5 + (vec3(fract(r * 37.), fract(r * 57.), fract(r * 77.)) - .5) * .55);
      float d = length(s - e0), pisca = .66 + .34 * sin(uTime * (1.2 + r2 * 3.) + r2 * 90.);
    vec3 cor = mix(vec3(.62, .78, 1.), vec3(1., .82, .66), smoothstep(.35, .95, fract(r * 13.7)));
      float g = k == 0 ? r2 * r2 * r2 : 0., tam = k == 0 ? .0013 + .0013 * g : .0010;
    e += cor * pisca * (smoothstep(tam, tam * .25, d) * (k == 0 ? .9 + 2.6 * g : .55) + g * exp(-d * 420.) * .7 + g * .5 * smoothstep(.00055, .0001,
      min(abs(dot(s - e0, normalize(cross(e0, vec3(.3, 1., .2))))), abs(dot(s - e0, normalize(cross(e0, cross(e0, vec3(.3, 1.,
      .2)))))))) * smoothstep(.0085, .001, d));
  }
  vec3 g1 = textureLod(uRu3, s * .55 + .11, 0.).rga, g2 = textureLod(uRu3, s * 1.35 + .37, 0.).rga, g3 = textureLod(uRu3, s * 3.3 + .7, 0.).rga;
    float torto = mw + (g1.z - .5) * .34, faixa = exp(-torto * torto * 15.);
  float nev = g1.z * .26 + g1.y * .16 + g2.z * .20 + g2.y * .16 + g3.x * .12 + g3.y * .10, leite = faixa * smoothstep(.40, .80, nev),
    fenda = exp(-pow(torto + (g2.z - .5) * .20, 2.) * 260.) * smoothstep(.35, .60, g1.y);
  e += (vec3(.035, .075, .22) * leite + vec3(.20, .13, .26) * leite * leite * .9 + vec3(.010, .014, .045) * faixa) * (1. - .75 * fenda);
  for(int c = 0; c < 3; c++){ vec3 z = normalize(CC[c]); if(dot(s, z) < .955) continue; vec3 x = normalize(cross(vec3(0, 1, 0), z)), y = cross(z, x);
    vec2 q = vec2(dot(s, x), dot(s, y)), ant = vec2(0.);
    for(int k = 0; k < 7; k++){ vec3 p = CE[c * 7 + k]; float d = length(q - p.xy);
      e += vec3(.85, .93, 1.) * p.z * (smoothstep(.0036, .0010, d) * 2.2 + exp(-d * 260.) * .35);
      if(k > 0){ vec2 u = q - ant, v = p.xy - ant; float l = clamp(dot(u, v) / dot(v, v), 0., 1.), D = length(u - v * l);
        e += vec3(.35, .55, .95) * smoothstep(.0012, .0003, D) * .15 * smoothstep(.0, .12, l) * smoothstep(1., .88, l); }
      ant = p.xy; } }
  return e * forca;
}
void eixos(vec3 c, out vec3 x, out vec3 y){ x = normalize(cross(vec3(0, 1, 0), c)); y = cross(c, x); }
// lua: raio R em radianos, crateras largas e pintadas
vec3 lua(vec3 fundo, vec3 d, vec3 c, float R, vec3 cor, float semente, float noite){
  float k = dot(d, c); if(k < 1. - R * R * 12.) return fundo; vec3 x, y; eixos(c, x, y); vec2 q = vec2(dot(d, x), dot(d, y)) / (k * tan(R)); float r = length(q);
  vec3 b = fundo + cor * (exp(-max(r - 1., 0.) * 2.6) * .16 + exp(-max(r - 1., 0.) * 9.) * .16) * noite;
  if(r < 1.03){ float z = sqrt(max(1. - r * r, 0.)); vec3 N = x * q.x + y * q.y - c * z;
    float l = smoothstep(-.18, .30, dot(N, uSolV)), m = texture(uNoise, q * .13 + semente).r, cr = texture(uArte, q * .16 + semente).g;
    vec3 s = cor * mix(.74, 1.06, smoothstep(.42, .56, m)) * (1. - .16 * smoothstep(.35, .6, cr)); s = mix(s, vec3(1.), .25 * smoothstep(.80, 1., r) * l);
    vec3 noitee = s * (l * 1.12 + .03) + fundo * .5 * (1. - l), dia = fundo + s * l * .34; b = mix(b, mix(dia, noitee, noite), smoothstep(1.02, .985, r)); }
  return b;
}
// planeta com anéis
vec3 planeta(vec3 fundo, vec3 d, vec3 c, float R, vec3 eixo, vec3 c1, vec3 c2, vec3 anel, float noite){
  float k = dot(d, c); if(k < cos(R * 2.7)) return fundo; vec3 x, y; eixos(c, x, y); vec2 q = vec2(dot(d, x), dot(d, y)) / (k * tan(R));
    float r = length(q), vis = mix(.36, .95, noite); vec3 b = fundo;
  float zr = -(q.x * eixo.x + q.y * eixo.y) / eixo.z, rr = length(vec3(q, zr));
  float a = smoothstep(1.34, 1.38, rr) * smoothstep(2.32, 2.26, rr) * (.55 + .45 * smoothstep(.35, .55, texture(uNoise, vec2(rr * .9,
    .31)).r)) * (1. - .85 * smoothstep(.035, .012, abs(rr - 1.82)));
  vec3 pr = x * q.x + y * q.y - c * zr; float sombraP = dot(pr, uSolV), fora = length(pr - uSolV * sombraP); a *= .9;
    float al = sombraP < 0. ? smoothstep(.90, 1.06, fora) : 1.;
  vec3 ca = anel * (.06 + .94 * al) + fundo * .45 * (1. - al);
  if(zr < 0.) b = mix(b, mix(b + ca * .4, ca, noite), a * vis);
  if(r < 1.02){ float z = sqrt(max(1. - r * r, 0.)); vec3 L = vec3(q, z), N = x * q.x + y * q.y - c * z;
    float lat = dot(L, eixo), tb = texture(uNoise, vec2(atan(L.x, L.z) * .10, lat * .55)).r;
    float f = sin(lat * 13. + tb * 5.) * .5 + .5, l = smoothstep(-.22, .42, dot(N, uSolV)); vec3 s = mix(c1, c2, smoothstep(.25, .75, f));
      s = mix(s, c1 * 1.15, smoothstep(.62, .70, tb) * .6);
    s += vec3(.5, .7, 1.) * pow(1. - z, 3.) * .5; vec3 nn = s * (l + .02) + fundo * .55 * (1. - l), dd = fundo + s * l * .42;
      b = mix(b, mix(dd, nn, noite), smoothstep(1.015, .985, r)); }
  if(zr >= 0.) b = mix(b, mix(b + ca * .4, ca, noite), a * vis);
  return b;
}
vec3 aurora(vec3 d){
  vec3 s = vec3(0.); float j = ig(gl_FragCoord.xy);
  for(int i = 0; i < 18; i++){ float k = (float(i) + j) / 18., h = 1. + k * .75; vec2 p = d.xz / (d.y * .8 + .22) * h;
    vec2 w = (texture(uNoise, p * .045 + uTime * .0017).rg - .5) * .55;
    float n = texture(uNoise, p * vec2(.055, .10) + w - uTime * vec2(.0021, .0011)).r, r = pow(max(1. - abs(n - .5) * 9., 0.), 2.),
      raio = .55 + .45 * texture(uNoise, p * .55 + w * 3.).g;
    s += mix(mix(vec3(.08, 1.05, .52), vec3(.10, .65, 1.05), smoothstep(.1, .5, k)), vec3(.75, .18, .95), smoothstep(.45, 1., k)) * r * raio * exp(-k * 2.3); }
  return s * .34 * smoothstep(.02, .26, d.y);
}
vec3 cadente(vec3 d, float forca){                              // estrela cadente: uma por ciclo, em lugar sorteado
  vec3 s = vec3(0.);
  for(int i = 0; i < 2; i++){ float C = 7. + float(i) * 4.3, n = floor(uTime / C + float(i) * .5), t = fract(uTime / C + float(i) * .5) * C; if(t > 1.1) continue;
    float a = h2(vec3(n, 3., float(i))) * 6.283, e = .35 + .4 * h2(vec3(n, 9., float(i)));
      vec3 p = normalize(vec3(cos(a), e, sin(a))), v = normalize(cross(p, vec3(sin(a * 2.), .8, cos(a * 3.)))); v.y = -abs(v.y); v = normalize(v - p * dot(v, p));
    vec3 c = normalize(p + v * t * .55); float u = dot(d - c, v), w = length(d - c - v * u);
      s += vec3(.85, .95, 1.) * smoothstep(.0030, .0, w) * smoothstep(-.20, .0, u) * step(u, .001) * smoothstep(1.1, .5, t) * smoothstep(0., .12, t) * 3.; }
  return s * forca;
}
vec3 ceuAuren(vec3 d){
  vec3 c = skyBase(d); float acima = smoothstep(-.02, .14, d.y);
  // véus altos de cirro, em pinceladas longas
  if(d.y > .03){ vec2 p = d.xz / (d.y + .16); p = mat2(.86, .5, -.5, .86) * p;
    float n = texture(uNoise, p * vec2(.035, .26) + uTime * .0006).r, m = texture(uNoise, p * .055 + .2).g, f = smoothstep(.50, .80, n) * smoothstep(.42, .66, m);
    c = mix(c, uSunCol * .55 + uAmb * .9 + uHor * .1, f * .50 * smoothstep(.03, .22, d.y) * (1. - .75 * uNight)); }
  if(uNight > .01 && d.y > -.06) c += estrelas(uStar * d, uNight * acima) + cadente(d, uNight * acima);
  if(uAurora > .01 && d.y > .0) c += aurora(d) * uAurora * mix(.12, 1., uNight);
  float n = uNight; vec3 P1 = normalize(vec3(-.52, .36, -.74)), L2 = normalize(uMoon + vec3(.30, .20, -.26));
  c = planeta(c, d, P1, .135, normalize(vec3(.42, .86, .30)), vec3(.74, .44, .46), vec3(.90, .70, .56), vec3(.80, .66, .66), n);
  vec3 sl = c; c = lua(c, d, uMoon, .062, vec3(1.02, .96, .84), .4, n); c = lua(c, d, L2, .030, vec3(.60, .92, 1.0), .1, n);
    c = mix(sl, c, smoothstep(-.05, .01, d.y));
  float ds = dot(d, uSolV); if(uSolV.y > -.08){ vec3 s = max(uSunCol, vec3(0.)) * (1. - uNight);
    c += s * (smoothstep(.99890, .99925, ds) * 6.5 + pow(max(ds, 0.), 420.) * .8 + pow(max(ds, 0.), 1600.) * 1.6); }
  return c;
}
vec3 ceuAstral(vec3 d){
  vec3 c = skyBase(d), q = d * .62 + vec3(uTime * .0009, 0., uTime * .0005); vec4 w = texture(uRu3, q * .7) - .5; q += w.xyz * .16;
  float a = texture(uRu3, q).a * .55 + texture(uRu3, q * 2.1 + .2).a * .28 + texture(uRu3, q * 4.7).a * .17, b = texture(uRu3,
    q * .8 + .5).a * .6 + texture(uRu3, q * 2.6 + .7).a * .4;
  c = mix(c, vec3(.98, .36, .66), smoothstep(.46, .74, a) * .62); c = mix(c, vec3(.20, .72, .92), smoothstep(.48, .74, b) * .55);
    c = mix(c, vec3(1.05, .82, .70), smoothstep(.60, .80, a * .6 + b * .4) * .75);
  c *= mix(.62, 1.08, smoothstep(.30, .62, a * .5 + b * .5)); c += estrelas(d, 1.25) + cadente(vec3(d.x, abs(d.y), d.z), .9);
  vec3 S = uSolV;
  c = planeta(c, d, normalize(vec3(.62, .30, -.72)), .23, normalize(vec3(-.36, .84, .40)), vec3(.98, .62, .72), vec3(1.05, .88, .78), vec3(.98, .84, .92), 1.);
  c = planeta(c, d, normalize(vec3(-.80, .16, .30)), .10, normalize(vec3(.30, .90, .32)), vec3(.30, .72, .86), vec3(.62, .94, .94), vec3(.70, .90, .98), 1.);
  c = lua(c, d, normalize(vec3(-.20, .62, .74)), .055, vec3(1., .94, .80), .3, 1.);
    c = lua(c, d, normalize(vec3(.35, -.42, .70)), .12, vec3(.72, .62, 1.02), .7, 1.);
  return c;
}
vec3 ceuEco(vec3 d){
  vec3 c = skyBase(d); c += estrelas(uStar * d, .22 * smoothstep(.15, .6, d.y));
  vec3 M = normalize(vec3(.30, .40, -.86)), x, y; eixos(M, x, y); float k = dot(d, M);                       // lua digital com falha
  if(k > .90){ vec2 q = vec2(dot(d, x), dot(d, y)) / (k * tan(.115));
    float T0 = floor(uTime * 7.), fatia = floor(q.y * 9.), fx = h2(vec3(fatia, T0, 1.)), pane = step(.84, fx) * step(.55, h2(vec3(floor(uTime * .9), 2., 3.)));
    vec3 m = vec3(0.); for(int i = 0; i < 3; i++){ vec2 u = q;
      u.x += pane * (h2(vec3(fatia, T0, 5.)) - .5) * .9 + (float(i) - 1.) * (.018 + .10 * pane);
      float r = length(u), disco = smoothstep(1.01, .985, r), px = texture(uNoise, floor(u * 13.) / 13. * .13 + .4).r;
      float v = disco * (.55 + .5 * smoothstep(.44, .56, px)) * step(.10 + .5 * pane, h2(vec3(floor(u * 13.), 4. + pane * T0))); m[i] = v; }
    float r = length(q); m *= .78 + .22 * sin(q.y * 62. - uTime * 3.); c = mix(c, vec3(0.), smoothstep(1.01, .98, r) * .85);
      c += m * vec3(1.05, .80, 1.25) * .95 + vec3(.55, .16, .75) * exp(-max(r - 1., 0.) * 2.2) * .28; }
  float f = exp(-max(d.y, 0.) * 9.); c += mix(vec3(.55, .05, .38), vec3(.03, .26, .50), smoothstep(.42, .58, texture(uNoise, vec2(atan(d.z,
    d.x) * .45, .7)).r)) * f * .42;
  return c;
}
vec3 ceuAbismo(vec3 d){
  vec3 c = skyBase(d), q = d / max(abs(d.y) + .18, .2) * .22; q += (texture(uRu3, q * .8 + uTime * .002).xyz - .5) * .22;
  float a = texture(uRu3, q + uTime * .003).a * .6 + texture(uRu3, q * 2.7).a * .4, v = 1. - smoothstep(.0, .06, abs(a - .5));
    c = mix(c, vec3(.05, .004, .014), smoothstep(.42, .66, a) * .75); c += vec3(1.1, .20, .03) * v * .24 * smoothstep(.0, .5, d.y);
  vec3 g = d * 46. + vec3(0., -uTime * .8, 0.), i = floor(g); float r = h2(i);
    if(r > .985) c += vec3(1.9, .62, .12) * smoothstep(.22, .0, length(fract(g) - .5)) * (.5 + .5 * sin(uTime * 3. + r * 900.));
  return c + vec3(.55, .07, .015) * exp(-max(d.y, 0.) * 5.) * .55;
}
void main(){
  vec4 a = uIVP * vec4(vUV * 2. - 1., 1., 1.); vec3 d = normalize(a.xyz / a.w), c;
  if(uUnder > .5){ o = vec4(corAgua(d), 1.); return; }
  c = uMundo > .5 && uMundo < 1.5 ? ceuAbismo(d) : uMundo > 1.5 && uMundo < 2.5 ? ceuAstral(d) : uMundo > 2.5 && uMundo < 3.5 ? ceuEco(d) : ceuAuren(d);
  vec4 k = clouds(d); c = mix(c, k.rgb, k.a); c += vec3(.40, .44, .75) * uRaio * .20 * smoothstep(-.1, .4, d.y);
  o = vec4(c, 1.);
}`;

// ---------- água ----------
SH.waterV = SH.chunkV;
SH.waterF = GL_HEAD + `
in vec3 vP; in vec2 vUV; in vec4 vL; in float vAO; flat in ivec4 vI; flat in float vFol; flat in int vEx; flat in vec4 vCls; out vec4 o;
uniform sampler2D uScene, uDepth, uArte, uMargem; uniform mat4 uVP; uniform vec2 uRes, uNF; uniform float uSSR;` + GL_ENV + GL_LIGHT + GL_BASIS + GL_CLOUD + `
float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
float margem(vec2 w){                                           // 0 na terra .. 1 em água aberta, já arredondado
  vec2 u = w / 512.; const float e = 1.15 / 512.; float s = texture(uMargem, u).r * 2.;
  s += texture(uMargem, u + vec2(e, 0.)).r + texture(uMargem, u - vec2(e, 0.)).r + texture(uMargem, u + vec2(0., e)).r + texture(uMargem, u - vec2(0., e)).r;
  s += (texture(uMargem, u + vec2(e, e)).r + texture(uMargem, u - vec2(e, e)).r + texture(uMargem, u + vec2(-e, e)).r + texture(uMargem, u + vec2(e, -e)).r) * .7;
  return s / 8.8;
}
vec3 reflexo(vec3 R){ vec3 c = skyBase(R); vec4 k = clouds(R); return mix(c, k.rgb, k.a * .85); }
void main(){
  vec3 w = vP + uCam, Ng = FN[vI.x], N = Ng; if(uUnder > .5 && (vI.x != 2 || fract(w.y + .02) < .04)) discard;      // bolsões em volta das plantas submersas
  vec2 uv = gl_FragCoord.xy / uRes; float dist = length(vP), perto = 1. / (1. + dist * .016); vec3 V = vP / dist; bool top = vI.x == 2, frente = gl_FrontFacing;
  if(top){ float t = uTime * .026; vec2 q = w.xz * .036, a = texture(uNoise, q + vec2(t, t * .6)).ba - .5, b = texture(uNoise, q * 2.9 - vec2(t * 1.3,
    -t)).ba - .5; N = normalize(vec3((a + b * .50) * mix(.20, .44, smoothstep(.05, .5, -V.y)) * perto, 1.).xzy); }
  else { float t = uTime * .22; vec2 a = texture(uNoise, vec2((w.x + w.z) * .10, w.y * .04 + t * .35)).ba - .5; N = normalize(Ng + vec3(a.x, 0., a.x) * .35); }
  if(!frente) N = -N;
  float z0 = 1. / gl_FragCoord.w; vec2 ru = clamp(uv + (top ? N.xz : N.xz - Ng.xz) * .055 * min(1., 7. / dist), .002, .998);
    float zs = lin(texture(uDepth, ru).r); if(zs < z0){ ru = uv; zs = lin(texture(uDepth, uv).r); }
  vec3 sc = texture(uScene, ru).rgb; float sh = shadowAt(vP, vec3(0., 1., 0.)), lum = vL.a * vL.a;
  vec3 luz = (uSunCol * (.25 + .60 * sh) + uAmb * 1.05) * lum + luzBloco(vL.rgb) * .7 + luzPontos(vP, vec3(0., 1., 0.)) + uPisoL;
  if(!frente){                                                  // por baixo: janela de Snell e brilho ondulado
    float j = smoothstep(.60, .72, abs(V.y) + (N.x + N.z) * .35); vec3 c = mix(corAgua(vec3(V.x, -.1, V.z)) * 1.25, sc * vec3(.75, 1.02, 1.05) + uAguaR * .08, j);
    float te = min(texture(uArte, w.xz * .11 + uTime * .012).r, texture(uArte, w.xz * .085 - uTime * .015 + .3).r);
      c += (uSunCol * .55 + uAguaR * .5) * smoothstep(.16, .55, te) * .8 * lum * (.25 + .75 * j); o = vec4(fogged(c, vP), 1.); return; }
  float th = max(zs - z0, 0.) * (top ? mix(1., abs(V.y), .55) : 1.), tinta = float(vI.z) / 15.;
  vec3 raso = uAguaR * mix(vec3(.80, 1.05, .72), vec3(1.05, .96, 1.12), smoothstep(.2, .9, tinta)), fundo = uAguaF * mix(vec3(1.2, 1.25, .62),
    vec3(.92, .95, 1.1), smoothstep(.15, .7, tinta));
  float pf = 1. - exp(-th * .30); vec3 cor = mix(raso, fundo, smoothstep(.10, .95, pf)) * luz;
  if(top){ vec2 cz = w.xz + V.xz / max(-V.y, .25) * min(th, 4.);
    float ca = min(texture(uArte, cz * .105 + uTime * .013).r, texture(uArte, cz * .088 - uTime * .016 + .3).r);
    sc += sc * uSunCol * smoothstep(.16, .60, ca) * 1.55 * sh * lum * exp(-th * .38) * smoothstep(70., 25., dist); }
  vec3 c = mix(sc * exp(-vec3(.62, .13, .10) * th), cor, clamp(.16 + pf * .92, 0., 1.));
  vec3 R = reflect(V, N); if(top && R.y < 0.) R.y = -R.y; float F = top ? .03 + .97 * pow(1. - max(dot(-V, N), 0.), 4.2) : .06; F = min(F, .78);
  vec3 rf = reflexo(normalize(R)) * smoothstep(.1, .9, vL.a);
  if(uSSR > .5 && top && F > .05){ float s = .30, j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); s *= 1. + j * .10;
    for(int i = 0; i < 30; i++){ vec3 q = vP + R * s; vec4 h = uVP * vec4(q, 1.); if(h.w <= 0.) break; vec2 u = h.xy / h.w * .5 + .5;
      if(u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break; float zd = lin(texture(uDepth, u).r);
      if(h.w > zd + .02 && h.w - zd < max(1.4, s * .45)){ vec3 lo = vP + R * s / 1.20, hi = q;
        for(int b = 0; b < 4; b++){ vec3 md = (lo + hi) * .5; vec4 e = uVP * vec4(md, 1.);
          if(e.w > lin(texture(uDepth, e.xy / e.w * .5 + .5).r)) hi = md; else lo = md; }
        vec4 e = uVP * vec4(hi, 1.); u = e.xy / e.w * .5 + .5; vec2 g = smoothstep(vec2(0.), vec2(.12), u) * smoothstep(vec2(0.), vec2(.12), 1. - u);
          rf = mix(rf, texture(uScene, u).rgb, g.x * g.y); break; }
      s *= 1.20; } }
  c = mix(c, rf, F);
  vec3 H = normalize(uSun - V); float nh = max(dot(N, H), 0.);
  if(top){
    // linhas de luz desenhadas, em duas escalas para não virar grão ao longe
    vec2 q = w.xz + N.xz * 5.; float e1 = smoothstep(90., 20., dist), l1 = min(texture(uArte, q * .050 + uTime * .0060).r, texture(uArte,
      q * .043 - uTime * .0075 + .5).r), l2 = min(texture(uArte, q * .0125 + uTime * .0016).r, texture(uArte, q * .0105 - uTime * .0019 + .5).r);
    float li = max(smoothstep(.46, .60, l1) * e1, smoothstep(.44, .62, l2) * .55 * smoothstep(420., 90., dist));
      c += (uSunCol * .34 * (.35 + .65 * sh) + uAmb * .30) * li * lum * .55;
    // espuma da margem: um traço cheio que respira e outro fino que se afasta
    if(dist < 230.){ float mg = margem(w.xz), fn = texture(uArte, w.xz * .085 + uTime * .010).g * .4 + texture(uNoise,
      w.xz * .050 - uTime * .008).r * .6, on = sin(uTime * .9 + w.x * .22 + w.z * .17) * .5 + .5, x = mg + (fn - .45) * .24;
      float f = smoothstep(.535, .50, x + .05 * on), c2 = .62 + .20 * fract(uTime * .11 + fn * .2), g = smoothstep(.020, .008,
        abs(x - c2)) * (1. - fract(uTime * .11 + fn * .2)) * .85, obj = smoothstep(.26, .16, th + (fn - .5) * .22);
      f = max(max(f, g), obj) * smoothstep(230., 150., dist);
        c = mix(c, (uSunCol * (.30 + .62 * sh) + uAmb * .95) * lum + luzBloco(vL.rgb) * .8 + uPisoL, clamp(f, 0., 1.) * .92); }
    float gl = smoothstep(.55, .75, texture(uArte, w.xz * .17 + uTime * vec2(.021, .013)).a), rastro = pow(nh, 42.);
      gl *= smoothstep(.48, .60, texture(uNoise, w.xz * .045 - uTime * .02).g);
      c += uSunCol * sh * lum * (gl * rastro * 3.2 + smoothstep(.35, .7, pow(nh, 520.)) * 3.2);
  } else {                                                      // queda d'água: riscos claros descendo
    float r = texture(uNoise, vec2((w.x + w.z) * .33, w.y * .045 + uTime * .16)).r, f = texture(uArte, vec2((w.x + w.z) * .12,
      w.y * .05 + uTime * .13)).g; c = mix(c, (uSunCol * .55 + uAmb) * lum + luzBloco(vL.rgb) * .7, smoothstep(.50, .62, r) * .62 + smoothstep(.55, .85, f) * .3); }
  o = vec4(fogged(c, vP), 1.);
}`;

// ---------- raios de luz ----------
SH.volF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uDepth; uniform mat4 uIVP; uniform vec2 uNF;` + GL_ENV + `
uniform sampler2DShadow uShadow, uShadow2; uniform mat4 uShM, uShM2; uniform float uShOn2;
void main(){
  float d = texture(uDepth, vUV).r; vec4 a = uIVP * vec4(vec3(vUV, d) * 2. - 1., 1.); vec3 p = a.xyz / a.w, v = normalize(p);
    float M = uShOn2 > .5 ? 130. : 60., L = min(length(p), M), s = 0.;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for(int i = 0; i < 16; i++){ float t = (float(i) + j) / 16.; t *= t; vec3 q = v * L * t, u = (uShM * vec4(q, 1.)).xyz; float k = 1.; vec2 e = abs(u.xy - .5);
    if(max(e.x, e.y) < .49) k = texture(uShadow, vec3(u.xy, u.z - .001)); else if(uShOn2 > .5){ u = (uShM2 * vec4(q, 1.)).xyz; e = abs(u.xy - .5);
      if(max(e.x, e.y) < .49) k = texture(uShadow2, vec3(u.xy, u.z - .001)); }
    s += k * (2. * sqrt(t) + .05) / 16. * exp(-max(q.y + uCam.y - 66., 0.) * .025); }
  float c = max(dot(v, uSun), 0.), baixo = 1. - smoothstep(.35, .95, uSun.y);
    o = vec4(uSunCol * s * L * uFogK * (uUnder > .5 ? .010 * (.35 + pow(c, 3.)) : (.10 + .30 * pow(c, 4.) + 1.1 * pow(c, 20.)) * mix(.0006, .0019, baixo)), 1.);
}`;

// ---------- pós-processamento ----------
SH.downF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 a){ vec3 c = texture(uSrc, vUV + a * uPx).rgb; if(uFirst > .5){ c = min(max(c, 0.), vec3(12.)); float l = max(c.r, max(c.g, c.b));
  c *= smoothstep(.85, 1.9, l) + .040; c /= 1. + l * .10; } return c; }
void main(){ o = vec4((s(vec2(-1, -1)) + s(vec2(1, -1)) + s(vec2(-1, 1)) + s(vec2(1, 1))) * .175 + s(vec2(0)) * .3, 1.); }`;
SH.upF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; uniform vec2 uPx;
void main(){ vec3 c = vec3(0.); for(int y = -1; y < 2; y++) for(int x = -1; x < 2; x++) c += texture(uSrc, vUV + vec2(x,
  y) * uPx).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); o = vec4(c / 16., 1.); }`;
// Curva de tons: até .55 a cor sai como foi pintada; acima disso dobra devagar e guarda a saturação.
const GL_TOM = `
float curva(float x){ return x < .55 ? x : .55 + .45 * (1. - exp((.55 - x) / .45)); }
vec3 tom(vec3 x){ x = max(x, 0.); float m = max(x.r, max(x.g, x.b)); return mix(vec3(curva(x.r), curva(x.g), curva(x.b)), x * (curva(m) / max(m, 1e-4)), .52); }`;
// Desfoque para diálogos: borra o que está fora do plano de foco (metade da resolução)
SH.focoF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc, uDepth; uniform vec2 uPx, uNF; uniform vec2 uFoco;
float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
float coc(vec2 u){ float z = lin(texture(uDepth, u).r); return clamp((abs(z - uFoco.x) - uFoco.x * .18) / max(z, uFoco.x) * 1.5, 0., 1.) * uFoco.y; }
void main(){ float c0 = coc(vUV), W = 1.; vec3 s = texture(uSrc, vUV).rgb;
  for(int i = 1; i < 28; i++){ float r = sqrt(float(i) / 28.), a = float(i) * 2.399963; vec2 u = vUV + vec2(cos(a), sin(a)) * r * uPx * 9.;
    float k = coc(u), w = smoothstep(r - .25, r, max(k, c0 * .5)); vec3 c = min(texture(uSrc, u).rgb, vec3(6.)); w *= 1. + dot(c, vec3(.3)); s += c * w; W += w; }
  o = vec4(s / W, c0); }`;
SH.compV = GL_HEAD + `
out vec2 vUV; flat out float vSol; uniform sampler2D uDepth; uniform vec2 uSolT; uniform float uSolF;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUV = p; gl_Position = vec4(p * 2. - 1., 1., 1.); float s = 0.;
  if(uSolF > .001) for(int i = 0; i < 12; i++){ float a = float(i) * 2.4, r = .004 + .0016 * float(i);
    s += step(.99999, textureLod(uDepth, clamp(uSolT + vec2(cos(a) * .6, sin(a)) * r, .001, .999), 0.).r); }
  vSol = s / 12. * uSolF; }`;
SH.compF = GL_HEAD + `
in vec2 vUV; flat in float vSol; out vec4 o; uniform sampler2D uSrc, uBloom, uVol, uDepth, uBorra;
uniform float uTime, uUnder, uHurt, uExp, uVolOn, uSat, uTraco, uVeloz, uFocoOn, uAsp; uniform vec2 uVPx, uNF, uPxC, uSolT;
  uniform vec3 uTomC, uGrS, uGrL, uSunCol;` + GL_TOM + `
float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
float zl(vec2 u){ return lin(texture(uDepth, u).r); }
void main(){
  vec2 u = vUV, q = vUV - .5; if(uUnder > .5) u += vec2(sin(u.y * 22. + uTime * 2.1), cos(u.x * 19. + uTime * 1.7)) * .0022;
  vec4 s0 = texture(uSrc, u); vec3 c = s0.rgb;
  if(uTraco > .01 && s0.a < .75){                               // traço fino só na borda de blocos próximos
    float z = zl(u), m = max(max(zl(u + vec2(uPxC.x, 0.)), zl(u - vec2(uPxC.x, 0.))), max(zl(u + vec2(0., uPxC.y)), zl(u - vec2(0., uPxC.y))));
    float e = smoothstep(.10, .30, (m - z) / (z * .35 + .6)) * smoothstep(46., 12., z); c = mix(c, c * c * .35 + c * vec3(.16, .13, .26), e * uTraco); }
  if(uFocoOn > .5){ vec4 b = texture(uBorra, u); c = mix(c, b.rgb, smoothstep(.04, .35, b.a)); }
  if(uVeloz > .01){ float f = smoothstep(.10, .62, length(q)) * uVeloz * .065, j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
    vec3 s = c; for(int i = 1; i < 9; i++) s += texture(uSrc, u - q * f * (float(i) + j) / 8.).rgb; c = s / 9.; }
  if(uVolOn > .5) c += (texture(uVol, u + uVPx * vec2(.8, .3)).rgb + texture(uVol, u + uVPx * vec2(-.3, .8)).rgb + texture(uVol, u + uVPx * vec2(-.8,
    -.3)).rgb + texture(uVol, u + uVPx * vec2(.3, -.8)).rgb) * .25;
  vec3 b = texture(uBloom, u).rgb; c += b * .20;
  if(vSol > .002){                                              // sol na lente: véu suave, estrela curta e três reflexos
    vec2 a = vec2(uAsp, 1.), d = (u - uSolT) * a; float r = length(d), an = atan(d.y, d.x); vec3 k = uSunCol * vSol;
    c += k * (.085 * exp(-r * 2.4) + .05 * exp(-r * 9.) * (.7 + .3 * sin(an * 12. + 1.)) + .05 * exp(-abs(d.y) * 90.) * exp(-abs(d.x) * 3.2));
    vec2 e = .5 - uSolT; for(int i = 0; i < 3; i++){ float p = i == 0 ? .75 : i == 1 ? 1.35 : 1.75, R = i == 0 ? .035 : i == 1 ? .075 : .022;
      float g = length((u - uSolT - e * p) * a);
      c += k * (i == 1 ? vec3(.5, .8, 1.) : vec3(1., .75, .6)) * smoothstep(R, R * .82, g) * (.35 + .65 * smoothstep(R * .4, R, g)) * .028; } }
  c = tom(c * uExp); c = c * uGrL * uTomC + uGrS * (1. - c) * (1. - c);
  float l = dot(c, vec3(.299, .587, .114)), sa = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); c = max(mix(vec3(l), c, uSat * (1.10 - .10 * sa)), 0.);
  c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .22);
  float v = dot(q, q); c *= mix(vec3(1.), vec3(.80, .79, .87), smoothstep(.18, .62, v));
  c = mix(c, vec3(.86, .07, .16), uHurt * smoothstep(.10, .5, v + .03 * sin(uTime * 5.))); l = dot(c, vec3(.299, .587, .114));
  o = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., l);
}`;
// Antisserrilhado que caminha pela borda (deixa retas de blocos e traços limpos)
SH.fxaaF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; uniform vec2 uPx;
float L(vec2 u){ return textureLod(uSrc, u, 0.).a; }
void main(){
  vec2 u = vUV; vec4 m = textureLod(uSrc, u, 0.);
    float M = m.a, n = L(u + vec2(0., uPx.y)), s = L(u - vec2(0., uPx.y)), e = L(u + vec2(uPx.x, 0.)), w = L(u - vec2(uPx.x, 0.));
  float hi = max(M, max(max(n, s), max(e, w))), lo = min(M, min(min(n, s), min(e, w))), R = hi - lo; if(R < max(.030, hi * .10)){ o = vec4(m.rgb, 1.); return; }
  float nw = L(u + uPx * vec2(-1, 1)), ne = L(u + uPx), sw = L(u - uPx), se = L(u + uPx * vec2(1, -1));
  float eh = abs(nw + sw - 2. * w) + abs(n + s - 2. * M) * 2. + abs(ne + se - 2. * e),
    ev = abs(nw + ne - 2. * n) + abs(w + e - 2. * M) * 2. + abs(sw + se - 2. * s); bool H = eh >= ev;
  float a = H ? n : w, b = H ? s : e; if(!H){ a = e; b = w; } float ga = abs(a - M), gb = abs(b - M), px = H ? uPx.y : uPx.x; bool pa = ga >= gb;
    float g = max(ga, gb) * .25, me = .5 * (M + (pa ? a : b)); if(!pa) px = -px;
  vec2 p = u; if(H) p.y += px * .5; else p.x += px * .5; vec2 of = H ? vec2(uPx.x, 0.) : vec2(0., uPx.y), p1 = p - of, p2 = p + of;
    float d1 = L(p1) - me, d2 = L(p2) - me; bool f1 = abs(d1) >= g, f2 = abs(d2) >= g;
  for(int i = 1; i < 9 && !(f1 && f2); i++){ float k = i < 3 ? 1. : i < 6 ? 2. : 4.; if(!f1){ p1 -= of * k; d1 = L(p1) - me; f1 = abs(d1) >= g; }
    if(!f2){ p2 += of * k; d2 = L(p2) - me; f2 = abs(d2) >= g; } }
  float t1 = H ? u.x - p1.x : u.y - p1.y, t2 = H ? p2.x - u.x : p2.y - u.y; bool c1 = t1 < t2; float dm = min(t1, t2), k = -dm / (t1 + t2) + .5;
    bool ok = ((c1 ? d1 : d2) < 0.) != (M < me); if(!ok) k = 0.;
  float av = (2. * (n + s + e + w) + nw + ne + sw + se) / 12., q = clamp(abs(av - M) / R, 0., 1.); q = q * q * (3. - 2. * q); k = max(k, q * q * .60);
  if(H) u.y += k * px; else u.x += k * px; o = vec4(textureLod(uSrc, u, 0.).rgb, 1.);
}`;
// Chão molhado: reflete a cena nas superfícies horizontais (sky.molhado > 0)
SH.molhaF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uScene, uDepth; uniform mat4 uVP, uIVP; uniform vec2 uNF, uRes; uniform float uMolha;` + GL_ENV + GL_CLOUD + `
float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 pos(vec2 u, float d){ vec4 a = uIVP * vec4(vec3(u, d) * 2. - 1., 1.); return a.xyz / a.w; }
void main(){
  float d = texture(uDepth, vUV).r; if(d > .99999 || d < .01 || uUnder > .5) discard; vec3 p = pos(vUV, d); float dist = length(p);
    if(dist > 90.) discard; vec2 e = 1. / uRes;
  float dx1 = texture(uDepth, vUV + vec2(e.x, 0.)).r, dx2 = texture(uDepth, vUV - vec2(e.x, 0.)).r, dy1 = texture(uDepth, vUV + vec2(0., e.y)).r,
    dy2 = texture(uDepth, vUV - vec2(0., e.y)).r;
  vec3 X = abs(dx1 - d) < abs(dx2 - d) ? pos(vUV + vec2(e.x, 0.), dx1) - p : p - pos(vUV - vec2(e.x, 0.), dx2),
    Y = abs(dy1 - d) < abs(dy2 - d) ? pos(vUV + vec2(0., e.y), dy1) - p : p - pos(vUV - vec2(0., e.y), dy2);
  vec3 N = normalize(cross(X, Y)); if(N.y < .97) discard; vec3 w = p + uCam, V = p / dist;
  float poca = smoothstep(.40, .56, texture(uNoise, w.xz * .045).r * .6 + texture(uNoise, w.xz * .15).g * .4 + (uMolha - 1.) * .3), k = mix(.20, 1., poca) * uMolha;
  vec2 on = (texture(uNoise, w.xz * .35 + uTime * .05).ba - .5) * mix(.10, .035, poca); vec3 R = reflect(V, normalize(vec3(on.x, 1., on.y)));
    R.y = abs(R.y); float F = (.10 + .90 * pow(1. - max(-V.y, 0.), 3.)) * k;
  vec3 rf = skyBase(R); vec4 cl = clouds(R); rf = mix(rf, cl.rgb, cl.a) * .8;
    float s = .25, j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); s *= 1. + j * .35;
  for(int i = 0; i < 26; i++){ vec4 h = uVP * vec4(p + R * s, 1.); if(h.w <= 0.) break; vec2 u = h.xy / h.w * .5 + .5;
    if(u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break; float zd = lin(texture(uDepth, u).r);
    if(h.w > zd + .03 && h.w - zd < max(1.2, s * .4)){ vec2 g = smoothstep(vec2(0.), vec2(.10), u) * smoothstep(vec2(0.), vec2(.10), 1. - u);
      rf = mix(rf, texture(uScene, u).rgb, g.x * g.y); break; } s *= 1.24; }
  o = vec4(rf, clamp(F, 0., .85) * smoothstep(90., 55., dist));
}`;

// ---------- modelos com ossos (malha.js) ----------
const GL_OSSO = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aS; layout(location=3) in vec4 aC;
  layout(location=4) in uvec4 aX; layout(location=5) in vec2 aT;
uniform mat4 uVP; uniform vec4 uOss[144]; uniform vec3 uPal[8];
vec3 osso(vec3 p, float w){ int i = int(aX.x) * 3; vec4 q = vec4(p, w); return vec3(dot(uOss[i], q), dot(uOss[i + 1], q), dot(uOss[i + 2], q)); }`;
SH.modV = GL_HEAD + GL_OSSO + `
out vec3 vP, vN, vO; out vec2 vT; out vec4 vC; flat out int vM;
void main(){ vP = osso(aP, 1.); vN = normalize(osso(aN, 0.)); vO = aP; vT = aT; vC = aC; vC.rgb *= vC.rgb;
  if(aX.y > 0u) vC.rgb *= uPal[min(int(aX.y), 7)]; vM = int(aX.z); gl_Position = uVP * vec4(vP, 1.); }`;
SH.modF = GL_HEAD + `
in vec3 vP, vN, vO; in vec2 vT; in vec4 vC; flat in int vM; out vec4 o;
uniform vec4 uLz, uFlash, uFace; uniform vec3 uIris; uniform float uAlfa, uNoFog; uniform sampler2D uRosto;` + GL_ENV + GL_LIGHT + `
void main(){
  if(uAlfa < .99){ float d = fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))); if(d > uAlfa) discard; }
  vec3 N = normalize(vN), V = normalize(-vP), a = vC.rgb * (1. - .10 * smoothstep(.6, 1., dot(vC.rgb, vec3(.33)))); if(!gl_FrontFacing) N = -N;
    float em = vC.a, ndv = max(dot(N, V), 0.), nl = dot(N, uSun), olho = 0.;
  if(vM == 4){                                                  // rosto: R íris, G traço, B branco, A rubor e boca
    vec2 u = uFace.xy + vT * uFace.zw; vec4 t = texture(uRosto, u); float nit = clamp(.16 / max(length(fwidth(u)) * 512., .02), 0., .42);
      vec3 q = smoothstep(vec3(.5 - .5 + nit), vec3(1. - nit), t.rgb);
    a = mix(a, vec3(.92, .22, .24), t.a * .50); a = mix(a, vec3(1., .985, .97), q.b);
      a = mix(a, uIris * mix(.30, 1.45, smoothstep(.15, .85, vT.y)) + uIris * uIris * .25, q.r); a = mix(a, vec3(.045, .018, .045), q.g);
      olho = max(q.r, q.b) * (1. - q.g); }
  float ceu = uLz.a * (.30 + .70 * uLz.a), sh = (uShOn < .5 ? 1. : sombraSol(vP + N * .035 + uSun * .045,
    N) * (.45 + .55 * sombraNuvem(vP))) * smoothstep(.20, .70, uLz.a);
  float b1 = smoothstep(.02, .10, nl), b2 = smoothstep(.52, .60, nl), lit = b1 * sh;
  if(vM == 1 || vM == 4) lit = smoothstep(-.06, .10, nl) * mix(.30, 1., sh);                         // pele: meia-luz macia
  vec3 ambT = vM == 1 || vM == 4 ? vec3(1.22, .93, .90) : vM == 2 ? vec3(.98, .92, 1.08) : vec3(1.);
  vec3 amb = (uAmb * mix(.86, 1.10, N.y * .5 + .5) + uSunCol * .07) * ceu * (1.12 + .30 * uNight) * ambT;
  vec3 bl = luzBloco(uLz.rgb) * (.72 + .28 * smoothstep(-.1, .3, N.y + ndv * .5)) + luzPontos(vP, N); bl /= 1. + 1.4 * dot(uAmb + uSunCol, vec3(.33)) * ceu;
  vec3 luz = amb + bl + uPisoL * 1.6 + .012 + uSunCol * lit * (.95 + .13 * b2), c = a * luz;
  if(vM == 1 || vM == 4){ float t = lit * (1. - lit) * 4.; c += a * uSunCol * vec3(.30, .05, .04) * t * sh; }
  float forte = dot(uSunCol, vec3(.33)) * sh * ceu + dot(amb + bl, vec3(.30)) + .02;
  if(vM == 2){                                                  // anel de anjo: faixa serrilhada na altura certa do penteado
    float h = N.y - V.y * .42 + .045 * sin(atan(N.x, N.z) * 17. + vO.x * 40.), k = smoothstep(.40, .46, h) * smoothstep(.70, .62, h) * smoothstep(.10,
      .45, ndv) * (.35 + .65 * lit);
    c += (a * 1.1 + .22) * k * min(luz * .85 + .05, vec3(1.)); c *= mix(vec3(.84, .80, .95), vec3(1.), smoothstep(-.75, .10, N.y)); }
  if(vM == 3){                                                  // metal: reflexo em faixas, como pintado à mão
    vec3 R = reflect(-V, N); float y = R.y * .5 + .5 + .02 * sin(R.x * 9.), f1 = smoothstep(.60, .64, y), f2 = smoothstep(.40, .37, y), f3 = smoothstep(.84, .87, y);
    vec3 am = a * (1. - .22 * smoothstep(.45, .95, dot(a, vec3(.33)))), m = am * (vec3(.60, .61, .66) + f1 * .42 - f2 * vec3(.24, .22, .14));
      m = mix(m, am * vec3(.30, .31, .40), smoothstep(.44, .47, y) * smoothstep(.56, .53, y)); m += (am * .5 + .5) * f3 * .30; c = m * (luz * .92 + .02);
    float e = pow(max(dot(N, normalize(V + uSun)), 0.), 90.); c += (a * .4 + .6) * uSunCol * sh * smoothstep(.30, .55, e) * 1.15; }
  if(vM == 5){ float e = pow(max(dot(N, normalize(V + normalize(uSun + vec3(0., .6, 0.)))), 0.), 60.);
    c = a * (luz * .8 + .25) + smoothstep(.35, .55, e) * (luz * .9 + .5); c += a * smoothstep(.2, -.6, N.y) * .5; }
  if(vM == 4) c = mix(c, a * max(luz, vec3(.55) * min(1., forte * 3. + .25)), olho * .75);           // olhos continuam vivos na sombra
  if(vM == 6){ float f = pow(1. - ndv, 2.2), on = .5 + .5 * sin(vO.y * 16. - uTime * 5. + sin(vO.x * 9.) * 1.5);
    c = a * (.42 + .95 * ndv * ndv + 2.1 * f + .55 * smoothstep(.55, .95, on)) + f * f * .5 + pow(ndv, 9.) * .45; }
  else if(vM == 7) c = a * 1.25;
  else {                                                        // luz de contorno
    float f = 1. - ndv, r = smoothstep(.62, .76, f), lado = smoothstep(-.35, .30, nl), tras = pow(max(dot(-V, uSun), 0.), 2.);
    c += (a * .55 + .20) * r * (uSunCol * (lado * .55 + tras * .8) * mix(.25, 1., sh) * ceu + uAmb * .55 * ceu + bl * .45) * (vM == 4 ? .35 : 1.); }
  c = mix(c, a * 2.3, em); c = mix(c, uFlash.rgb * 1.8, uFlash.a); o = vec4(uNoFog > .5 ? c : fogged(c, vP), 1.);
}`;
// Traço: espessura em pixels de perto, com teto em blocos para não engrossar ao longe
SH.modO = GL_HEAD + GL_OSSO + `
uniform float uTraco, uPxT, uTeto; out vec3 vP; out vec4 vC;
void main(){ vec3 p = osso(aP, 1.), n = normalize(osso(aS, 0.)); float w = length(p), e = min(uPxT * w, uTeto) * uTraco * (float(aX.w) / 100.);
  vP = p + n * e; vC = aC; vC.rgb *= vC.rgb; if(aX.y > 0u) vC.rgb *= uPal[min(int(aX.y), 7)];
  gl_Position = uVP * vec4(vP + normalize(p) * e * .6, 1.); if(aX.w == 0u || aX.z == 6u) gl_Position = vec4(2., 2., 2., 1.); }`;
SH.modOF = GL_HEAD + `
in vec3 vP; in vec4 vC; out vec4 o; uniform vec4 uLz, uFlash; uniform float uAlfa, uNoFog;` + GL_ENV + `
void main(){ if(uAlfa < .99) discard; float s = uLz.a * uLz.a;
  vec3 a = vC.rgb, c = (a * a * .30 + a * .035 + vec3(.010, .004, .016)) * ((uAmb + uSunCol * .45) * s + uLz.rgb * uLz.rgb + .06);
  c = mix(c, uFlash.rgb * 1.4, uFlash.a); o = vec4(uNoFog > .5 ? c : fogged(c, vP), 1.); }`;
SH.modS = GL_HEAD + GL_OSSO + `out vec3 vUV; void main(){ vUV = vec3(0.); gl_Position = uVP * vec4(osso(aP, 1.), 1.); }`;
// Retrato: reduz de 2× com alfa correto
SH.retrF = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uSrc; uniform vec2 uPx;` + GL_TOM + `
vec4 s(vec2 a){ vec4 t = texture(uSrc, vUV + a * uPx); vec3 c = tom(t.rgb * 1.05); float l = dot(c, vec3(.299, .587, .114));
  c = max(mix(vec3(l), c, 1.10), 0.); return vec4(pow(c, vec3(1. / 2.2)), 1.) * step(.01, t.a); }
void main(){ o = (s(vec2(-.5, -.5)) + s(vec2(.5, -.5)) + s(vec2(-.5, .5)) + s(vec2(.5, .5))) * .25; }`;

// ---------- efeitos: quadros livres com textura do atlas de efeitos ----------
SH.fxV = GL_HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; layout(location=2) in vec4 aC; uniform mat4 uVP; out vec3 vP; out vec2 vT; out vec4 vC;
void main(){ vP = aP; vT = aT; vC = aC; gl_Position = uVP * vec4(aP, 1.); }`;
SH.fxF = GL_HEAD + `
in vec3 vP; in vec2 vT; in vec4 vC; out vec4 o; uniform sampler2D uFx, uDepth; uniform vec2 uRes, uNF; uniform float uAdd;` + GL_ENV + `
void main(){
  vec4 t = texture(uFx, vT), c = t * vC; float z = texture(uDepth, gl_FragCoord.xy / uRes).r; z = uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x));
    c.a *= clamp((z - 1. / gl_FragCoord.w) * 2.5, 0., 1.);
  float L = length(vP), f = exp(-L * .0028); if(uAdd > .5) o = vec4(c.rgb * c.a * f, 0.); else o = vec4(mix(skyBase(vP / max(L, .01)), c.rgb, f), c.a);
  if(o.a + dot(o.rgb, vec3(1.)) < .002) discard;
}`;
