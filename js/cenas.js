// Isekai Sandbox — cenas: palco entre mundos, abertura, viagens por portal, câmera de conversa, chegadas, finais e créditos.
'use strict';
/* COMO USAR
   Cenas.toca(chave, o)        toca uma cena e devolve uma promessa (true = foi pulada). Se a mesma já estiver tocando, devolve a promessa dela.
                               chaves: abertura · chegada { lugar } · viagem { dim, lugar, pos } · final_ficar · final_voltar · creditos
   Cenas.viaja(dim, lugar)     atravessa um portal: túnel de luz enquanto o outro mundo carrega
   Cenas.trava(fn)             fn(marca) → true para deixar passar no portal, ou um texto explicando por que não
   Cenas.ativa                 chave da cena em curso ou null · Cenas.pula() encerra
   Cenas.registra(chave, def)  cena nova: { monta(C), planos: [{ dur, ini(C), faz(C,k,t,dt), cam(C,k,t) → vista, falas: [[seg, quem, texto, dur]], ate(C) }],
                              desmonta(C, pulada), elenco: true | raio (só aparecem os atores da cena; companheiros e passantes somem do quadro) }
   Eventos: Bus 'cena'(chave, 'inicio'|'fim', pulada). Escuta 'final'('ficar'|'voltar') → final, créditos e volta ao jogo ou ao título;
            'dialogo'(d) → câmera de conversa. CENARIO encena conversas noutro lugar (o sonho do trem, o último vagão)
   Num teste (?teste) nada dispara sozinho, a menos que G.forcaCena seja verdadeiro. */
const Cenas = (() => {
  const DOC = document, PI = Math.PI, TAU = PI * 2, sen = Math.sin, cos = Math.cos, ALTO = 3000;       // ALTO: altura do palco, bem acima do mundo
  let G = null, R = null, E = null, rel = 0, at = null, volta = null;                  // rel: relógio próprio, que anda até com o jogo parado
  const lista = {}, travas = [], suave = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, solta3 = k => 1 - (1 - clamp(k, 0, 1)) ** 3;
  const em = (a, b, t) => clamp((t - a) / (b - a), 0, 1), mist = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), som = (n, o) => { try { G.snd.play(n, o); } catch (e) {} };
  const tema = (n, s) => { try { if (G.snd.tema) G.snd.tema(n, s); } catch (e) {} };
  const lacos = new Map();                                                             // sons contínuos da cena: nome → laço
  function laco(n, v, p = 1) { const h = lacos.get(n); if (h) { h.muda({ v, p }, .25); return; } try { const q = G.snd.laco && G.snd.laco(n, { v, p }); if (q) lacos.set(n, q); } catch (e) {} }
  function calaLacos(s = 1) { for (const h of lacos.values()) try { h.para(s); } catch (e) {} lacos.clear(); }
  let calado = false;                                                                  // no palco não há passarinho nem rio
  function calaMundo(on) { if (on === calado) return; calado = on; const S = G.snd; if (on) { S.ambiente = () => {}; if (S.amb) for (const h of S.amb.values()) try { h.muda({ v: 0 }, .4); } catch (e) {} } else delete S.ambiente; }
  // Durante as cenas no mundo, só aparece quem foi escalado: companheiros, passantes e monstros perto do herói saem do quadro
  const ocultos = [];
  function escondeElenco() {
    const f = at ? at.def.elenco : true; if (!f) return; const P = G.player, r = f === true ? 34 : f;
    for (const e of G.ents.list) if (!e.oculto && (palco.on || e.comp || e.segue || e.tipo === 'pip' || (e.tipo === 'humano' || e.time === 'monstro' || e.time === 'aliado') && Math.hypot(e.x - P.x, e.z - P.z) < r)) { e.oculto = true; ocultos.push(e); }
  }
  // {o|a} conforme o herói
  const gen = t => String(t).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, a, b) => { const v = G.player.visual; return v && v.genero === 'f' ? b : a; });
  // câmera em `cam` olhando para `alvo`
  const mira = (cam, alvo, o) => { const x = alvo[0] - cam[0], y = alvo[1] - cam[1], z = alvo[2] - cam[2];
    return { cam, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)), ...o }; };
  const frente = yaw => [-sen(yaw), 0, -cos(yaw)], lado = yaw => [cos(yaw), 0, -sen(yaw)];

  // ============================== programas de vídeo ==============================
  const V_TELA = GL_HEAD + `out vec2 vUV; uniform float uZ;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUV = p; gl_Position = vec4(p * 2. - 1., uZ, 1.); }`;
  const GL_ACASO = `
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ru(vec2 p){ return textureLod(uNoise, p, 0.).r; }
float rv(vec2 p){ return textureLod(uNoise, p, 0.).g; }`;
  // Fundo do palco: 0 = vazio estrelado com cortinas de luz e espelho d'água; 1 = cidade à noite passando pela janela do trem (uK mistura com o vazio)
  const F_FUNDO = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform mat4 uIVP; uniform float uModo, uK, uT; uniform vec4 uPar; uniform vec3 uCorA;` + GL_ENV + GL_ACASO + `
vec3 estrelas(vec3 d, float esc, float lim, float tam){
  vec3 a = abs(d); vec2 u; float f;
  if(a.x > a.y && a.x > a.z){ u = d.yz / a.x; f = d.x > 0. ? 1. : 2.; } else if(a.y > a.z){ u = d.xz / a.y; f = d.y > 0. ? 3. : 4.; }
  else { u = d.xy / a.z; f = d.z > 0. ? 5. : 6.; }
  u = u * esc + f * 37.; vec2 c = floor(u), q = fract(u) - .5; float r = h1(c); if(r < lim) return vec3(0.);
  q -= (vec2(h1(c + 5.), h1(c + 11.)) - .5) * .5; float k = (r - lim) / (1. - lim), L = length(q), pisca = .6 + .4 * sin(uT * (.6 + 2.4 * k) + r * 90.);
  float b = smoothstep(tam, tam * .2, L) * 1.6 + smoothstep(tam * 3.4, 0., L) * .16;
  if(k > .86) b += smoothstep(tam * 6., 0., abs(q.x)) * smoothstep(tam * .4, 0., abs(q.y)) + smoothstep(tam * 6., 0., abs(q.y)) * smoothstep(tam * .4, 0., abs(q.x));
  return mix(vec3(.62, .80, 1.), vec3(1., .80, .72), h1(c + 9.)) * b * pisca * (.45 + k); }
vec3 cortina(vec3 d, float i){                                  // o Véu: panos de luz pendurados no céu
  float az = atan(d.x, -d.z), t = uT * .05; vec2 q = vec2(cos(az), sin(az));
  float base = .015 + .15 * i + .42 * (ru(q * (.15 + .04 * i) + vec2(t * .4 + i * .37, i * .21)) - .5) + .03 * sin(az * (4. + i * 2.) + t * 7.);
  float y = d.y - base, fio = .30 + 1.25 * smoothstep(.36, .72, rv(q * (1.1 + .4 * i) + vec2(t * .8 + y * .06, i * .53)));
  float I = smoothstep(-.010, .022, y) * exp(-max(y, 0.) * (4.6 - i * .7)) * fio * smoothstep(.30, .60, ru(q * .19 + i * .41 + t * .25) + .10);
  vec3 c = mix(vec3(.28, .95, 1.), vec3(.50, .42, 1.), smoothstep(.03, .26, y)); return mix(c, vec3(1., .46, .80), smoothstep(.20, .52, y)) * I; }
vec3 vazio(vec3 d){
  float h = d.y; vec3 c = mix(vec3(.026, .030, .125), vec3(.005, .006, .036), smoothstep(-.05, .85, h)); c += vec3(.07, .11, .36) * exp(-abs(h) * 5.) * .7;
  float f = dot(d, normalize(vec3(.42, .60, .38))), n = ru(d.xz * .55 + d.y * .31) * .62 + rv(d.zy * 1.2 + .3) * .38, via = exp(-f * f * 8.) * smoothstep(.30, .76, n);
  c += vec3(.20, .13, .44) * via + vec3(.50, .26, .44) * via * via * .55;
  c += estrelas(d, 14., .90, .045) * 1.3 + estrelas(d, 38., .84, .08) * .7 + estrelas(d, 90., .80, .13) * .35;
  for(int i = 0; i < 3; i++) c += cortina(d, float(i)) * (.21 - .04 * float(i)); return c; }
vec3 espelho(vec3 d){                                          // água parada que devolve o céu, com anéis que saem do meio do palco
  float t = uPar.x / max(-d.y, .0015); vec2 w = d.xz * t - uPar.yz; float L = length(w), perto = exp(-t * .022);
  vec2 g = textureLod(uNoise, w * .040 + uT * vec2(.010, .006), 0.).ba + textureLod(uNoise, w * .105 - uT * vec2(.008, .012), 0.).ba - 1.;
  float an = sin(L * 4.2 - uT * 1.9) * exp(-L * .13) * smoothstep(3., 4.4, L); g += w / max(L, .1) * an * .55;
  vec3 r = normalize(vec3(d.x + g.x * .11 * perto, max(-d.y + g.y * .03, .004), d.z + g.y * .11 * perto));
  float fr = mix(.30, .92, pow(1. - min(1., -d.y), 3.)); vec3 c = vazio(r) * fr + vec3(.006, .013, .050);
  c += vec3(.30, .62, 1.) * pow(max(an, 0.), 5.) * .30; return c + uCorA * exp(-L * .24) * .10; }
vec3 cidade(vec3 d){                                           // três fileiras de prédios em perspectiva de verdade, com janelas acesas
  vec3 c = mix(vec3(.30, .09, .26), vec3(.012, .014, .075), smoothstep(-.10, .40, d.y)) + estrelas(d, 60., .93, .10) * .10;
  for(int i = 2; i >= 0; i--){ float X = i == 0 ? 13. : i == 1 ? 30. : 74., T = X / max(abs(d.x), .001), z = d.z * T + uPar.z - uT * uPar.w, y = d.y * T + uPar.x, s = sign(d.x);
    if(T > 260.) continue; float W = i == 0 ? 9. : i == 1 ? 13. : 17., cz = floor(z / W), r = h1(vec2(cz, float(i) * 7. + s)), H = (i == 0 ? 3. : i == 1 ? 11. : 26.) + r * (i == 0 ? 7. : i == 1 ? 14. : 30.);
    float fz = fract(z / W), vao = i == 0 ? step(.07, fz) * step(fz, .90) : step(.03, fz), ne = exp(-T * .012);
    if(y < H - 8. && vao > .5){ vec3 b = mix(vec3(.022, .020, .070), vec3(.008, .009, .036), r); vec2 q = vec2(z / (i == 0 ? 1.15 : 1.5), y / 1.35), k = floor(q), v = fract(q);
      float on = step(.58 + .22 * r, h1(k + float(i) * 31.)), px = fwidth(q.y) * 1.5, jan = smoothstep(.16 - px, .16 + px, v.y) * smoothstep(.78 + px, .78 - px, v.y);
      float rx = i == 0 ? .5 : 1., jx = mix(smoothstep(.12, .20, v.x) * smoothstep(.86, .78, v.x), .55, clamp(fwidth(q.x) * rx * 1.6, 0., 1.));
      vec3 lz = mix(vec3(1., .66, .30), mix(vec3(.42, .82, 1.), vec3(1., .36, .72), step(.6, h1(k + 3.))), step(.72, h1(k + 8.)));
      b += lz * on * jan * jx * (.55 + .5 * h1(k + 2.)); float topo = H - 8. - y; if(r > .72 && topo < 1.5 && topo > .5) b += mix(vec3(1., .22, .52), vec3(.2, .8, 1.), step(.86, r)) * .9;
      c = mix(vec3(.20, .065, .20), b, ne); } }
  float T = 3.6 / max(abs(d.x), .001), z = d.z * T + uPar.z - uT * uPar.w, y = d.y * T + uPar.x, p = abs(fract(z / 17.) - .5) * 17.;       // postes da via
  if(T < 60.){ float w = .10 + .30 * min(1., uPar.w * .03); c = mix(c, vec3(.012, .012, .035), smoothstep(w, w * .4, p) * step(y, 4.6));
    c += vec3(1., .78, .46) * exp(-length(vec2(p * .55, (y - 4.3) * 1.7)) * 2.2) * 1.1; }
  return c; }
void main(){ vec4 a = uIVP * vec4(vUV * 2. - 1., 1., 1.); vec3 d = normalize(a.xyz / a.w), c;
  if(uModo < .5) c = d.y < 0. && uPar.w > .5 ? espelho(d) : vazio(d);
  else { c = uK < 1. ? cidade(d) * (1. - uK) : vec3(0.); if(uK > 0.) c += vazio(d) * uK; }
  o = vec4(c, 1.); }`;
  // Cobertura de tela: 0 véu que passa (uK 0→1 cobre, 1→2 sai), 1 túnel de portal, 2 clarão, 3 pálpebras
  const F_TELA = GL_HEAD + `
in vec2 vUV; out vec4 o; uniform float uModo, uK, uT, uAsp; uniform vec3 uCorA, uCorB;` + GL_ENV + GL_ACASO + `
float brilho(vec2 p, float esc, float lim){ vec2 u = p * esc, c = floor(u), q = fract(u) - .5; float r = h1(c); if(r < lim) return 0.;
  q -= (vec2(h1(c + 5.), h1(c + 11.)) - .5) * .5; float t = max(0., sin(uT * (1. + r * 2.) + r * 80.));
  return t * (smoothstep(.10, 0., length(q)) + smoothstep(.40, 0., abs(q.x)) * smoothstep(.030, 0., abs(q.y)) + smoothstep(.40, 0., abs(q.y)) * smoothstep(.030, 0., abs(q.x))); }
vec4 veu(vec2 u){
  vec2 p = vec2(u.x * uAsp, u.y); float t = uT, x = p.x + (ru(vec2(p.x * .10 + t * .016, p.y * .10 - t * .012)) - .5) * 1.1 + .05 * sin(p.y * 4.5 + t * .9 + p.x * 2.);
  float f1 = .5 + .5 * sin(x * 7.5 + sin(x * 2.7 - t * .45) * 2.1), f2 = .5 + .5 * sin(x * 19. + t * .6 + f1 * 2.2), f3 = ru(vec2(x * .16 + .3, p.y * .05 + t * .012));
  float dobra = f1 * .58 + f2 * .24 + smoothstep(.3, .7, f3) * .24; vec3 c = mix(vec3(.030, .036, .165), vec3(.11, .26, .66), smoothstep(.18, .90, dobra));
  c = mix(c, vec3(.36, .24, .74), smoothstep(.40, .70, f3) * .55); c += vec3(.42, .86, 1.) * pow(dobra, 7.) * .55; c += vec3(1., .50, .80) * pow(f2 * f1, 4.) * .16 * (1.2 - u.y);
  c *= .72 + .28 * sin(u.y * 3.14159); c += vec3(.8, .95, 1.) * (brilho(p + vec2(0., t * .02), 9., .90) + brilho(p + vec2(3., t * .035), 17., .93) * .6) * .8;
  float b = u.x + .055 * sin(u.y * 6. + t * 1.2) + (ru(vec2(u.y * .35 + .2, t * .02)) - .5) * .42, e = uK < 1. ? 1. - smoothstep(uK * 1.62 - .34, uK * 1.62 - .16, b) : smoothstep((uK - 1.) * 1.62 - .34, (uK - 1.) * 1.62 - .16, b);
  float barra = e * (1. - e) * 4.; c += vec3(.55, .90, 1.) * barra * .55 + vec3(1., .80, .50) * pow(barra, 6.) * .35; return vec4(c, e); }
vec3 tunel(vec2 p){
  float r = length(p) + .002, a = atan(p.y, p.x) / 6.28318 + .05 * sin(uT * .5) + .035 / (r + .2), z = .30 / r + uT * 1.35; vec3 c = uCorA * .10;
  float n = ru(vec2(a * 2., z * .11)), m = rv(vec2(a * 3. + .2, z * .06 - uT * .02)); c += uCorA * smoothstep(.42, .78, n) * .55 + uCorB * smoothstep(.50, .80, m) * .40;
  for(int i = 0; i < 3; i++){ float k = float(i), N = 26. + k * 22.; vec2 q = vec2((a + .5 + k * .13) * N, z * (.55 + .3 * k)), id = vec2(mod(floor(q.x), N), floor(q.y)), f = fract(q);
    float h = h1(id + k * 19.); if(h > .66) c += mix(uCorB, vec3(1.), .55) * smoothstep(.5, .0, abs(f.x - .5) * (2.6 + 3. * h)) * smoothstep(0., .25, f.y) * smoothstep(1., .35, f.y) * (.35 + h) * smoothstep(.02, .30, r); }
  float an = abs(fract(z * .22) - .5); c += mix(uCorA, vec3(1.), .4) * smoothstep(.035, 0., an) * .5 * smoothstep(.05, .4, r);
  c *= smoothstep(-.05, .55, r) * .9 + .25; return c + mix(uCorB, vec3(1.), .5) * (exp(-r * 7.) * 1.5 + exp(-r * 26.) * 2.); }
void main(){ vec2 p = (vUV - .5) * vec2(uAsp, 1.) * 2.;
  if(uModo < .5) o = veu(vUV);
  else if(uModo < 1.5){ float r = length(p), e = uK < 1. ? smoothstep(1. - uK * 1.25, 1.25 - uK * 1.25, 1. - r * .42) : 1.; o = vec4(tunel(p), clamp(e * min(1., uK * 3.), 0., 1.)); }
  else if(uModo < 2.5) o = vec4(uCorA, clamp(uK, 0., 1.));
  else { float b = uK * 1.55 - .32, y = abs(p.y) + .16 * p.x * p.x * (.4 + uK); float e = smoothstep(b - .22, b + .10, y); o = vec4(vec3(.006, .004, .014) + vec3(.35, .10, .07) * (1. - e) * .1, max(e, .0)); }
  if(o.a < .002) discard; }`;
  Reg.programas.push(() => [[V_TELA, F_FUNDO], [V_TELA, F_TELA]]);

  // ============================== palco ==============================
  // fundo: o que se vê atrás. par (vazio) = [altura da câmera sobre a água, centro x, centro z, tem água]; (cidade) = [altura, -, z, velocidade]
  const palco = { on: false, modo: 0, k: 0, par: [2, 0, 0, 1], cor: [.4, .7, 1], luz: null, gente: [], objs: [], enfeita: null, cx: 0, cz: 0 };
  const tela = { modo: 0, k: 0, a: [.4, .7, 1], b: [.8, .6, 1] };                       // cobertura por cima do mundo
  const P0 = (x, y, z) => [palco.cx + x, ALTO + y, palco.cz + z];                      // coordenada do palco → mundo
  const LUZ = {
    limiar: { L: X34.un([-.42, .72, .55]), sun: [.60, .56, .68], amb: [.19, .21, .46], night: .35, exp: 1.0, sh: 1, piso: [.02, .02, .05] },
    vagao: { L: X34.un([.3, .9, .1]), sun: [0, 0, 0], amb: [.13, .12, .27], night: .8, exp: 1.12, sh: 0, piso: [.02, .018, .04] },
    estacao: { L: X34.un([.55, .62, .50]), sun: [.27, .34, .64], amb: [.15, .17, .42], night: .6, exp: 1.1, sh: 1, piso: [.02, .02, .05] },
  };
  function iluminaPalco(S) {
    const q = palco.luz || LUZ.limiar; Object.assign(S, { L: q.L, S: q.L, sun: q.sun.slice(), amb: q.amb.slice(), night: q.night, exp: q.exp, sh: q.sh, piso: q.piso, zen: [.01, .012, .06],
      mei: [.05, .06, .24], hor: [.16, .22, .55], opo: [.14, .16, .48], nad: [.03, .04, .16], nuvens: 0, neblina: 0, aurora: 0, relampago: 0, molhado: 0, sat: 1.06, tom: [1, 1, 1],
      grade: { s: [.002, .002, .010], l: [1, 1, 1.01] } });
  }
  let guarda = null;                                                                   // ganchos do render enquanto o palco está no ar
  function pintaFundo(Rr) {
    const gl = Rr.gl, c = Rr.cam; Rr.use('cn_fundo', { uZ: .99999, uModo: palco.modo, uK: palco.k, uT: rel, uCorA: palco.cor,
      uPar: palco.modo ? [c[1] - ALTO, 0, c[2] - palco.cz, palco.par[3]] : [c[1] - ALTO - palco.par[0], palco.cx + palco.par[1] - c[0], palco.cz + palco.par[2] - c[2], palco.par[3]] });
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.bindVertexArray(Rr.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function pintaTela(Rr) {
    if (tela.k <= 0) return; const gl = Rr.gl; if (tela.k >= .99 && tela.k <= 1.01 && tela.modo !== 2) Rr.fxN = Rr.fxM = 0;
    Rr.use('cn_tela', { uZ: 0, uModo: tela.modo, uK: tela.k, uT: rel, uAsp: Rr.w / Rr.h, uCorA: tela.a, uCorB: tela.b });
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.bindVertexArray(Rr.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
  }
  // Gente do palco: mesmo formato de uma entidade humana. Some com .fora
  function gente(visual, x, y, z, yaw, o) { const a = { id: 9100 + palco.gente.length, x, y, z, yaw, visual, anim: { mov: 'parado' }, maos: {}, traco: .75, ...o }; palco.gente.push(a); return a; }
  function objeto(modelo, x, y, z, yaw = 0, o) { const q = { modelo, x, y, z, yaw, ...o }; palco.objs.push(q); return q; }
  function limpaPalco() { palco.gente.length = palco.objs.length = 0; palco.enfeita = null; if (E) E.list = []; }
  const relG = { t: 0, world: null };
  function desenhaPalco(cam) {
    relG.t = rel; relG.world = G.world;
    for (const q of palco.objs) { if (q.oculto) continue; const m = R.malha(q.modelo); if (!q.pose) q.pose = new Pose(m); q.pose.zera(); if (q.anima) q.anima(q.pose, rel, q); q.pose.monta(q.x - cam[0], q.y - cam[1], q.z - cam[2], q.yaw, q.escala || 1);
      R.desenha(m, q.pose.mats, { luz: q.luz || [0, 0, 0, 1], traco: q.traco ?? .6, sombra: q.sombra, pal: q.pal }); }
    if (typeof Personagem !== 'undefined') for (const a of palco.gente) if (!a.oculto) Personagem.desenha(R, a, cam, a.luz || (palco.on ? [0, 0, 0, 1] : null), relG, true);
    if (E && E.list.length) E.desenha(R, cam); if (palco.enfeita) palco.enfeita(cam);
  }
  // ---- desenho solto com quadros do atlas de efeitos ----
  const cel = n => (typeof Fx !== 'undefined' && Fx.cel[n]) || [0, 0, 1, 1];
  // quadro no mundo: centro p, eixos x e y (vetores), meia-largura e meia-altura
  function chapa(p, ex, ey, w, h, uv, cor, soma = true) { const c = R.cam0 || G.cam0, q = (i, j) => [p[0] - c[0] + ex[0] * i * w + ey[0] * j * h, p[1] - c[1] + ex[1] * i * w + ey[1] * j * h, p[2] - c[2] + ex[2] * i * w + ey[2] * j * h];
    R.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), uv, cor, soma); }
  function ponto(p, t, nome, cor, giro) { const c = G.cam0; R.letreiro(p[0] - c[0], p[1] - c[1], p[2] - c[2], t, t, cel(nome), cor, true, giro); }
  // O shader de efeitos apaga o que está colado numa parede; quem escreve na superfície (a `off` blocos dela) compensa no brilho
  function ganho(p, n, off) { const c = G.cam0, v = X34.un([p[0] - c[0], p[1] - c[1], p[2] - c[2]]); return clamp(Math.abs(X34.dot(v, n)) / (2.5 * off), 1, 40); }
  function escreve(txt, p, ex, ey, tam, cor, passo = .62, off = 0) { if (off) { const g = ganho(p, X34.un(X34.crz(ex, ey)), off); cor = [cor[0] * g, cor[1] * g, cor[2] * g, cor[3]]; } let x = -(txt.length - 1) * tam * passo / 2; for (const l of txt) { if (l !== ' ' && typeof Fx !== 'undefined' && Fx.cel['l' + l])
    chapa([p[0] + ex[0] * x, p[1] + ex[1] * x, p[2] + ex[2] * x], ex, ey, tam / 2, tam / 2, Fx.cel['l' + l], cor); x += tam * passo; } }
  function roda(p, raio, nome, cor, giro) { const c = cos(giro), s = sen(giro); chapa(p, [c, 0, s], [s, 0, -c], raio, raio, cel(nome), cor); }        // círculo deitado

  // ============================== cenários ==============================
  const OURO = 0xe9bd62, MARM = 0xb9c1ea, MARM2 = 0x8890cc, ANIL = 0x2b2f72;
  const anel = (m, r0, r1, y, seg = 72) => m.torno([[r1, y], [r0, y]], 0, 0, 0, seg);   // coroa deitada, virada para cima
  const faixaAnel = (m, r, y0, y1, seg = 72) => m.torno([[r, y0], [r, y1]], 0, 0, 0, seg);
  // Limiar: estrado de mármore sobre a água, portal da lua atrás, colunas partidas e cristais que flutuam
  Reg.modelo.cena_limiar = () => {
    const m = new Malha(), g = rngOf(31); for (let i = 0; i < 9; i++) m.osso('c' + i, 'raiz', 0, 0, 0); for (let i = 0; i < 5; i++) m.osso('l' + i, 'raiz', 0, 0, 0); m.osso('halo', 'raiz', 0, 3.1, -6.4);
    m.usa('raiz'); for (const [r, y] of [[3.1, 0], [3.7, -.2], [4.4, -.4]]) { m.cor(y ? MARM2 : MARM); faixaAnel(m, r, y - .2, y - .03); m.cor(OURO, { mat: 'metal' }); faixaAnel(m, r + .025, y - .055, y - .005); m.cor(y ? 0x9aa3da : 0xc3caf0); anel(m, 0, r + .02, y); }
    m.cor(ANIL); anel(m, 2.35, 2.78, .004); m.cor(OURO, { mat: 'metal', contorno: 0 }); anel(m, 2.30, 2.36, .006); anel(m, 2.77, 2.83, .006); anel(m, 1.18, 1.22, .006);
    // estrela de oito pontas incrustada
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, L = i % 2 ? 1.5 : 2.2, w = i % 2 ? .16 : .24, c = cos(a), s = sen(a), P = [[0, .008, 0], [c * L * .32 - s * w, .008, s * L * .32 + c * w], [c * L, .008, s * L], [c * L * .32 + s * w, .008, s * L * .32 - c * w]];
      m.cor(i % 2 ? OURO : 0x3f56b8, { contorno: 0 }); m.remendo([P[0], P[1], P[2]], [0, 1, 2], { duro: 1 }); m.cor(i % 2 ? 0xb98f45 : 0x2c3d92, { contorno: 0 }); m.remendo([P[0], P[2], P[3]], [0, 1, 2], { duro: 1 }); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; m.cor([.55, .92, 1], { emis: .8, contorno: 0 }); m.em({ p: [cos(a) * 2.57, .012, sen(a) * 2.57], r: [0, -a, 0] }, () => m.caixa(0, 0, 0, i % 3 ? .05 : .13, .012, i % 3 ? .05 : .09)); }
    // degraus até a água, à frente e atrás
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { m.cor(i % 2 ? MARM : MARM2); m.caixa(0, -.5 - i * .14, s * (4.5 + i * .42), 2.3 - i * .1, .16, .5, .03); }
    // portal da lua: aro de pedra com friso de ouro
    m.usa('raiz'); const arco = (r, w, e, c, o) => { const P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; P.push([cos(a) * r, 3.1 + sen(a) * r, -6.4]); } m.cor(c, o); m.tubo(P, P.map(() => [w, e]), { seg: 10, fecha: false, cima: [0, 0, 1] }); };
    arco(3.55, .34, .30, 0xaab3e2); arco(3.20, .06, .36, OURO, { mat: 'metal' }); arco(3.90, .05, .22, OURO, { mat: 'metal' }); arco(3.12, .03, .10, [.55, .95, 1], { emis: 1, contorno: 0 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + PI / 12; m.cor(i % 3 ? 0x3f56b8 : OURO, i % 3 ? {} : { mat: 'metal' }); m.em({ p: [cos(a) * 3.55, 3.1 + sen(a) * 3.55, -6.08], r: [0, 0, a] }, () => { m.em({ r: [0, 0, PI / 4] }, () => m.caixa(0, 0, 0, .2, .2, .1, .02)); }); }
    m.cor(MARM2); m.caixa(0, -.55, -6.4, 3.4, .7, 1.5, .08); m.cor(MARM); m.caixa(0, -.14, -6.4, 2.7, .3, 1.2, .06);
    m.usa('halo'); m.cor(OURO, { mat: 'metal' }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, L = i % 4 === 0 ? 1.0 : i % 2 ? .34 : .6; m.em({ p: [cos(a) * 4.35, 3.1 + sen(a) * 4.35, -6.5], r: [0, 0, a - PI / 2] }, () => m.extruda([[-.07, 0], [.07, 0], [0, L]], .06)); }
    // colunas partidas na água
    m.usa('raiz'); for (const [a, r, h] of [[.55, 6.9, 3.4], [1.05, 7.9, 1.5], [2.1, 7.4, 2.5], [2.62, 6.8, 4.1], [3.7, 8.2, 1.2], [5.6, 8.0, 2.0]]) { const x = cos(a) * r, z = -sen(a) * r; m.cor(0xa9b2e0); m.torno([[.46, -.7], [.40, -.55], [.36, -.5], [.33, h]], x, 0, z, 18); m.cor(MARM2); m.torno([[.33, h], [.2, h + .14], [.05, h + .05]], x, 0, z, 9, { duro: 1 });
      m.cor(OURO, { mat: 'metal' }); for (const y of [-.42, h * .72]) m.torno([[.37, y - .05], [.41, y], [.37, y + .05]], x, 0, z, 18); }
    for (let i = 0; i < 9; i++) { m.usa('c' + i); const t = .16 + g() * .26, c = [[.45, .85, 1], [.75, .60, 1], [1, .62, .86]][i % 3]; m.cor(c, { emis: .35, contorno: .6 }); m.torno([[0, -t * 1.7], [t * .55, -t * .35], [t * .5, t * .5], [0, t * 1.5]], 0, 0, 0, 6, { duro: 1 }); }
    for (let i = 0; i < 5; i++) { m.usa('l' + i); m.cor([1, .80, .46], { emis: .85, contorno: 0 }); m.torno([[.10, -.16], [.15, 0], [.10, .16]], 0, 0, 0, 10); m.cor(OURO, { mat: 'metal' }); m.torno([[.12, -.2], [.13, -.15]], 0, 0, 0, 10); m.torno([[.13, .15], [.02, .27]], 0, 0, 0, 10); }
    return m;
  };
  const animaLimiar = (p, t) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * .045, r = 5.2 + (i % 3) * 1.1; p.t('c' + i, cos(a) * r, 1.5 + (i * 1.7 % 3.2) + sen(t * .6 + i) * .2, -sen(a) * r - 1).r('c' + i, .2 * sen(t * .4 + i), t * .4 + i, .25 * sen(i)); }
    for (let i = 0; i < 5; i++) { const a = [.35, 2.75, 1.0, 2.2, 5.0][i], r = 4.9 + i % 2; p.t('l' + i, cos(a) * r, 1.1 + i * .34 + sen(t * .8 + i * 2) * .12, -sen(a) * r); } p.r('halo', 0, 0, t * .03); };

  // Vagão do último trem, visto por dentro. x: largura (portas dos dois lados), z: comprimento
  const JAN = [-5.05, -3.55, -2.05, 2.05, 3.55, 5.05], LINHA = ['CENTRO', 'MERCADO', 'TEATRO', 'RIO', 'HOSPITAL', 'ACÁCIAS', 'VÉU'], LINHA_Z = i => -.60 + i * .2;
  // ponto do painel da linha: z ao longo do vagão, h para cima no plano inclinado, f para fora
  const noMapa = (z, h, f = .035) => P0(1.42 - .235 - f * .8525 + h * .5227, 2.13 + f * .5227 + h * .8525, z), MAPA_Y = [.5227, .8525, 0], NOR = [-.8525, .5227, 0];
  // quantas: paradas já acesas · fim: brilho da parada que não existe
  function linhaMapa(quantas, fim) {
    LINHA.forEach((n, i) => { const u = i === 6, z = LINHA_Z(i), k = u ? fim : i < quantas ? 1 : .28; if (k <= .01) return; const c = u ? [1.5, .30, .75] : i < quantas ? [.75, .95, 1.3] : [.5, .55, .8], g = ganho(noMapa(z, 0, 0), NOR, .035), b = v => v * g;
      escreve(n, noMapa(z, -.048 - (i & 1) * .030, .04), [0, 0, 1], MAPA_Y, u ? .062 : .043, [...c.map(v => v * .8), k], .60, .03); if (k > .3) ponto(noMapa(z, .03), u ? .10 + .26 * fim : .085, 'brilho', [...c.map(v => v * (u ? 3 : 1.6)), k * (u ? .9 : .4)]);
      if (u) { ponto(noMapa(z, .03), .052, 'disco', [b(1.6), b(.5), b(.9), k]); for (let j = 0; j < 4; j++) ponto(noMapa(z - .04 - j * .035, .03), .013, 'disco', [b(1.4), b(.4), b(.8), k * .8]); } });
  }
  Reg.modelo.cena_vagao = () => {
    const m = new Malha(), X = 1.42, Z = 6.6, P1 = 0xd9dcf0, P2 = 0x8f97c8, PISO = 0x3a3d5e, EST = 0x2f6f86, EST2 = 0x24566c; for (const b of ['al0', 'al1', 'al2', 'al3']) m.osso(b, 'raiz', 0, 2.14, 0); m.osso('pd', 'raiz', X, 1, 0).osso('pe', 'raiz', X, 1, 0).osso('visor', 'raiz', 0, 0, 0);
    m.usa('raiz'); m.cor(PISO); m.caixa(0, -.05, 0, X * 2, .1, Z * 2); m.cor(0x4a4e78, { contorno: 0 }); for (let z = -6; z <= 6; z += 1) m.caixa(0, .002, z, .9, .006, .06); m.cor(0xf0c24a, { contorno: 0 }); m.dupla(() => m.caixa(X - .16, .004, 0, .09, .01, 1.5));
    m.cor(0xc6cae8); m.caixa(0, 2.43, 0, X * 2, .1, Z * 2); m.dupla(() => { m.cor(0xb4badf); m.em({ p: [X - .2, 2.26, 0], r: [0, 0, -.75] }, () => m.caixa(0, 0, 0, .62, .05, Z * 2)); m.cor([1, .97, .90], { emis: .95, contorno: 0 }); m.caixa(.52, 2.372, 0, .17, .03, Z * 2 - .8, .01); m.cor(0x9aa0cc); m.caixa(.52, 2.377, 0, .25, .02, Z * 2 - .7); });
    for (let z = -6; z <= 6; z += 1.5) { m.cor(0x9aa0cc, { contorno: 0 }); m.caixa(0, 2.374, z, X * 1.5, .02, .03); }
    // paredes: rodapé, peitoril, faixa de cima e montantes; o vão fica aberto para a cidade
    m.dupla((s, L) => { const abre = L === 'D'; for (const [z0, z1] of [[-Z, -.74], [.74, Z]]) { const c = (z0 + z1) / 2, w = z1 - z0; m.cor(P2); m.caixa(X, .22, c, .1, .46, w); m.cor(P1); m.caixa(X, .72, c, .1, .56, w); m.caixa(X, 2.1, c, .1, .42, w); m.cor(OURO, { mat: 'metal' }); m.caixa(X - .055, 1.0, c, .03, .035, w); }
      const mon = [-Z + .1, -4.3, -2.8, -1.02, 1.02, 2.8, 4.3, Z - .1]; for (const z of mon) { m.cor(P1); m.caixa(X, 1.45, z, .1, .95, Math.abs(z) > 6 ? .42 : Math.abs(z) < 1.2 ? .56 : .26, .02); }
      for (const z of JAN) { m.cor(0x5f669c); for (const [y, h] of [[1.02, .05], [1.88, .05]]) m.caixa(X - .03, y, z, .09, h, 1.28, .01); for (const k of [-.62, .62]) m.caixa(X - .03, 1.45, z + k, .09, .9, .05, .01); }
      m.cor(P1); m.caixa(X, 2.2, 0, .1, .4, 1.5); if (!abre) { m.cor(0x9aa2d6); for (const z of [-.36, .36]) { m.caixa(X, .5, z, .07, 1.0, .7, .02); m.caixa(X, 1.88, z, .07, .26, .7, .02); m.caixa(X, 1.4, z + (z < 0 ? -.3 : .3), .07, .8, .1); m.caixa(X, 1.4, z + (z < 0 ? .31 : -.31), .07, .8, .08); } }
      // bancos corridos
      for (const [z0, z1] of [[-5.95, -1.15], [1.15, 5.95]]) { const c = (z0 + z1) / 2, w = z1 - z0; m.cor(EST); m.caixa(X - .34, .44, c, .52, .13, w, .05); m.cor(EST2); m.caixa(X - .34, .2, c, .42, .36, w - .1, .02); m.cor(EST); m.em({ p: [X - .13, .76, c], r: [0, 0, -.12] }, () => m.caixa(0, 0, 0, .12, .56, w, .05));
        m.cor(0x9fd4d8, { contorno: 0 }); for (let z = z0 + .6; z < z1; z += .6) { m.caixa(X - .34, .508, z, .46, .006, .012); m.em({ p: [X - .197, .76, z], r: [0, 0, -.12] }, () => m.caixa(0, 0, 0, .006, .48, .012)); }
        m.cor(0xdfe3f4, { mat: 'metal' }); for (const z of [z0, z1]) { m.tubo([[X - .1, .5, z], [X - .1, 1.0, z], [X - .3, 1.12, z], [X - .58, 1.0, z], [X - .62, .5, z], [X - .62, .02, z]], .018, { seg: 6 }); } }
      // cartazes acesos sobre as janelas
      JAN.forEach((z, i) => { const c = [[.95, .45, .62], [.35, .72, .95], [.98, .80, .42], [.55, .48, .95], [.42, .86, .70], [.98, .60, .40]][(i * 5 + (abre ? 0 : 3)) % 6]; m.cor(c, { emis: .28, contorno: .4 }); m.em({ p: [X - .22, 2.13, z], r: [0, 0, -.55] }, () => { m.caixa(0, 0, 0, .012, .24, 1.0); m.cor(0xffffff, { emis: .2, contorno: 0 }); m.caixa(-.008, .03, .2, .006, .035, .42); m.caixa(-.008, -.04, .1, .006, .02, .6); }); });
      // mapa da linha sobre a porta: painel escuro, trilho aceso e uma última parada que não devia existir (os nomes são pintados em linhaMapa)
      m.em({ p: [X - .235, 2.13, 0], r: [0, 0, -.55] }, () => { m.cor(0x4a5088, { mat: 'metal' }); m.caixa(.004, 0, 0, .02, .27, 1.52, .012); m.cor(0x0b0e2a); m.caixa(-.006, 0, 0, .02, .235, 1.47, .008);
        m.cor([.20, .42, .95], { contorno: 0, emis: .55 }); m.caixa(-.018, .03, -.10, .006, .016, 1.02); m.cor([.20, .72, .62], { contorno: 0, emis: .4 }); m.caixa(-.017, .082, -.32, .006, .011, .5); m.em({ p: [-.017, .056, -.055], r: [.78, 0, 0] }, () => m.caixa(0, 0, 0, .006, .075, .011));
        for (let i = 0; i < 6; i++) { m.cor(0xf4f6ff, { contorno: 0, emis: .35 }); m.em({ p: [-.021, .03, LINHA_Z(i)], r: [PI / 4, 0, 0] }, () => m.caixa(0, 0, 0, .008, .042, .042, .004)); } }); });
    // cabeceiras com porta de passagem
    for (const s of [1, -1]) { const z = s * Z; m.cor(P1); m.caixa(-.95, 1.2, z, .94, 2.4, .1); m.caixa(.95, 1.2, z, .94, 2.4, .1); m.caixa(0, 2.2, z, 1, .4, .1); m.cor(P2); m.caixa(0, .5, z, .92, 1, .07, .02); m.caixa(0, 1.92, z, .92, .2, .07); m.caixa(-.4, 1.4, z, .12, .8, .07); m.caixa(.4, 1.4, z, .12, .8, .07); m.cor(0x14163a); m.caixa(0, 1.4, z + s * .02, .7, .82, .02); m.cor(0x101230); m.caixa(0, 2.22, z - s * .07, 1.5, .24, .04, .02); }
    // barras, alças e postes
    m.cor(0xe4e8f8, { mat: 'metal' }); m.dupla(() => { m.tubo([[.62, 2.14, -Z + .3], [.62, 2.14, Z - .3]], .016, { seg: 6 }); for (let z = -6; z <= 6; z += 2) m.tubo([[.62, 2.14, z], [.62, 2.4, z]], .012, { seg: 5 }); for (const z of [-.95, .95]) m.tubo([[X - .62, .02, z], [X - .62, 2.4, z]], .02, { seg: 7 }); });
    m.dupla(() => { let i = 0; for (let z = -5.6; z <= 5.61; z += .7) { if (Math.abs(z) < .8) continue; m.usa('al' + i++ % 4); m.cor(0xe6e2d6); m.tubo([[.62, 2.13, z], [.62, 1.93, z]], [[.016, .006], [.016, .006]], { seg: 5 }); const P = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * TAU; P.push([.62, 1.865 + cos(a) * .062, z + sen(a) * .062]); } m.cor(0xf6f7ff); m.tubo(P, .010, { seg: 5, fecha: false }); } });
    // folhas da porta que abre (lado +x)
    for (const [o, z] of [['pd', .36], ['pe', -.36]]) { m.usa(o); m.cor(0x9aa2d6); m.caixa(X, .5, z, .07, 1.0, .7, .02); m.caixa(X, 1.88, z, .07, .26, .7, .02); m.caixa(X, 1.4, z + (z < 0 ? -.3 : .3), .07, .8, .1); m.caixa(X, 1.4, z + (z < 0 ? .31 : -.31), .07, .8, .08); m.cor(0x5f669c); m.caixa(X - .04, 1.05, z + (z < 0 ? .24 : -.24), .03, .3, .03, .01); }
    // uma mala esquecida
    m.usa('raiz'); m.cor(0x8a5638); m.caixa(-1.02, .62, 3.9, .34, .24, .5, .04); m.cor(OURO, { mat: 'metal' }); m.caixa(-.845, .66, 3.78, .02, .04, .05); m.caixa(-.845, .66, 4.02, .02, .04, .05); m.cor(0x5a3624); m.tubo([[-1.02, .74, 3.8], [-1.02, .80, 3.84], [-1.02, .80, 3.96], [-1.02, .74, 4.0]], .014, { seg: 5 });
    return m;
  };

  // Coisas do rapaz do banco da frente: guarda-chuva de cabo torto, mochila com a raposinha no zíper e um casaco emprestado
  Reg.modelo.cena_guardachuva = () => {
    const m = new Malha(); m.usa('raiz'); m.cor(0xcfd6ee, { mat: 'metal' }); m.torno([[.004, -.05], [.009, .02]], 0, 0, 0, 6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.cor(i % 2 ? 0x8a2438 : 0xa93048); m.mecha([cos(a) * .010, .60, sen(a) * .010], [cos(a) * .052, .34, sen(a) * .052], [cos(a + .5) * .006, .0, sen(a + .5) * .006], .030, .014, { n: 7 }); }
    m.cor(0x8a2438); m.torno([[.006, .0], [.026, .12], [.036, .34], [.030, .50], [.012, .62]], 0, 0, 0, 10); m.cor(OURO, { mat: 'metal' }); m.torno([[.040, .29], [.042, .30], [.040, .315]], 0, 0, 0, 10);
    m.cor(0xcfd6ee, { mat: 'metal' }); m.torno([[.008, .60], [.008, .72]], 0, 0, 0, 6); m.cor(0x6b3a24); m.tubo([[0, .70, 0], [.002, .80, 0], [.012, .86, .004], [.045, .895, .010], [.082, .872, .020], [.088, .82, .032]], .013, { seg: 7 }); return m;
  };
  // raposinha de metal: rosto de uns 5 cm, orelhas e corrente presas no osso 'rap', pivô na argola
  const raposinha = (m, x, y, z, e = 1) => m.em({ p: [x, y, z], s: e }, () => { m.cor(OURO, { mat: 'metal', contorno: .5 }); m.tubo([[0, 0, 0], [0, -.022, 0], [0, -.045, 0]], .0032, { seg: 5 }); const c = -.078, F = 0xf09a4a, B = 0xfff3e2;
    m.cor(F, { mat: 'metal', contorno: .8 }); m.esfera(0, c, 0, .034, .029, .024, 14); m.dupla(() => { m.cor(F, { mat: 'metal', contorno: .8 }); m.mecha([.020, c + .016, 0], [.030, c + .040, 0], [.034, c + .058, .002], .015, .008, { n: 5 }); m.cor(B, { contorno: 0 }); m.esfera(.013, c - .008, -.0165, .013, .010, .008, 9); m.cor(0x2a1c30, { contorno: 0 }); m.esfera(.013, c + .006, -.0225, .0042, .0055, .003, 7); });
    m.cor(0x2a1c30, { contorno: 0 }); m.esfera(0, c - .004, -.0265, .0045, .0035, .004, 7); m.cor(0xff5d7e, { contorno: .6 }); m.torno([[.018, c - .036], [.022, c - .030], [.018, c - .024]], 0, 0, 0, 10); });
  Reg.modelo.cena_mochila = () => {
    const m = new Malha(); m.osso('rap', 'raiz', .10, .25, -.105); m.usa('raiz'); m.cor(0x35508a); m.caixa(0, .17, 0, .31, .34, .17, .06); m.cor(0x2b4274); m.caixa(0, .10, -.095, .24, .15, .05, .022); m.cor(OURO, { mat: 'metal', contorno: .4 }); m.tubo([[-.12, .24, -.088], [0, .262, -.092], [.12, .24, -.088]], .004, { seg: 5 });
    m.cor(0x24386a); m.tubo([[-.05, .335, .02], [-.035, .385, .02], [.035, .385, .02], [.05, .335, .02]], .011, { seg: 6 }); m.cor(0xf0a24a, { contorno: 0 }); m.caixa(-.07, .11, -.122, .06, .035, .004); m.usa('rap'); raposinha(m, .10, .25, -.105, 1.15); return m;
  };
  Reg.modelo.cena_chaveiro = () => { const m = new Malha(); m.osso('rap', 'raiz', 0, 0, 0); m.usa('rap'); raposinha(m, 0, 0, 0, 1); return m; };
  Reg.modelo.cena_casaco = () => {
    const m = new Malha(); m.usa('raiz'); m.cor(0xc89a58, { contorno: .7 }); m.pano(18, 20, (u, v) => { const x = (u - .5) * (.52 + .10 * v), b = 1 - Math.abs(u - .5) * 2, t = Math.min(1, v / .52), d = v < .52 ? 0 : (v - .52) / .48, on = (.012 + .014 * v) * sen(u * 19 + v * 4) * (.3 + v);
      return [x, .640 + .030 * b * (1 - d) - .10 * (1 - b) ** 2.4 - d * d * .05 - d * (.30 + .03 * sen(u * 9 + 1)) + on * .5, .02 - t * .52 - .06 * suave(d * 3) + .03 * d - on]; });
    m.cor(0xa97c40); m.tubo([[-.26, .59, .0], [-.1, .635, .02], [.1, .635, .02], [.26, .59, .0]], [[.035, .02], [.045, .025], [.045, .025], [.035, .02]], { seg: 7 }); return m;
  };

  // Estação que não existe: uma plataforma de madeira e pedra solta entre as estrelas
  Reg.modelo.cena_estacao = () => {
    const m = new Malha(); m.osso('lamp', 'raiz', 0, 2.7, 0); for (let i = 0; i < 4; i++) m.osso('l' + i, 'raiz', 0, 2.85, -4.5 + i * 3); m.usa('raiz');
    m.cor(0xbfc6ec); m.caixa(0, -.18, 0, 4.4, .36, 13, .05); m.cor(0x8d95c8); m.caixa(0, -.62, 0, 3.9, .6, 12.4, .08); m.cor(0xf0c24a, { contorno: 0 }); m.caixa(-1.86, .006, 0, .16, .016, 12.6); m.cor(0xd9def8, { contorno: 0 }); for (let z = -6; z <= 6; z += 1) m.caixa(.3, .004, z, 3.6, .008, .035);
    const g = rngOf(5); for (let i = 0; i < 26; i++) { const t = .3 + g() * .9, x = (g() - .5) * 3.6, z = (g() - .5) * 12, h = .4 + g() * 1.9 * (1 - Math.abs(z) / 9); m.cor(g() < .5 ? 0x6b72ac : 0x7c84bd); m.torno([[t * .1, -h], [t * .7, -h * .4], [t, 0]], x, -.85, z, 6, { duro: 1 }); }
    // telhado de duas águas com beiral virado e telhas azuis
    for (const z of [-4.8, 0, 4.8]) { m.cor(0x5a3a4a); m.caixa(.9, 1.5, z, .16, 3.0, .16, .03); m.em({ p: [.35, 2.72, z], r: [0, 0, .75] }, () => m.caixa(0, 0, 0, .1, .9, .1)); m.em({ p: [1.45, 2.72, z], r: [0, 0, -.75] }, () => m.caixa(0, 0, 0, .1, .9, .1)); m.cor(OURO, { mat: 'metal' }); m.caixa(.9, .12, z, .24, .24, .24, .04); }
    m.cor(0x5a3a4a); m.caixa(.9, 3.0, 0, .14, .14, 11.6, .02); const T = (u, v) => { const x = lerp(-1.5, 3.3, u), q = Math.abs(u - .5) * 2; return [x, 3.72 - .72 * q ** .8 + .16 * smooth(.75, 1, q) + .10 * smooth(.8, 1, Math.abs(v - .5) * 2), lerp(-6.4, 6.4, v)]; };
    m.cor(0x34509e); m.pano(20, 18, T); m.cor(0x24386f); for (let i = 0; i <= 16; i++) { const v = i / 16, P = []; for (let k = 0; k <= 12; k++) { const p = T(k / 12, v); P.push([p[0], p[1] + .03, p[2]]); } m.tubo(P, .04, { seg: 5 }); } m.cor(OURO, { mat: 'metal' }); m.tubo([[.9, 3.78, -6.5], [.9, 3.76, 0], [.9, 3.78, 6.5]], .07, { seg: 7 });
    // relógio sem ponteiros, placa com o nome da estação e banco
    m.cor(0x3a3f86); m.caixa(.9, 1.4, -2.6, .1, 2.8, .1, .02); m.dupla(() => {}); m.cor(OURO, { mat: 'metal' }); m.em({ p: [.9, 2.25, -2.6], r: [0, 0, PI / 2] }, () => m.torno([[.42, -.09], [.46, 0], [.42, .09]], 0, 0, 0, 26)); m.cor([1, .96, .84], { emis: .7, contorno: 0 }); for (const s of [1, -1]) m.em({ p: [.9 + s * .085, 2.25, -2.6], r: [0, 0, s > 0 ? -PI / 2 : PI / 2] }, () => anel(m, 0, .39, 0, 26));
    m.cor(0x24264e, { contorno: 0 }); for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.caixa(.9 + s * .092, 2.25 + cos(a) * .32, -2.6 + sen(a) * .32, .008, i % 3 ? .03 : .06, i % 3 ? .03 : .06); }
    m.cor(0x24264e); m.caixa(.9, 1.55, 2.4, .08, .72, 2.5, .03); m.cor(OURO, { mat: 'metal' }); m.caixa(.9, 1.93, 2.4, .1, .04, 2.56, .01); m.caixa(.9, 1.17, 2.4, .1, .04, 2.56, .01); m.cor(0x5a3a4a); for (const z of [1.3, 3.5]) m.caixa(.9, .6, z, .09, 1.2, .09);
    m.cor(0x9a6a4a); for (const k of [0, .16, .32]) m.caixa(1.35 + k, .46, -.4, .13, .05, 1.8, .015); m.em({ p: [1.88, .76, -.4], r: [0, 0, -.16] }, () => { for (const k of [-.12, .06]) m.caixa(0, k, 0, .045, .13, 1.8, .015); }); m.cor(0x3a3f86); for (const z of [-1.1, .3]) m.caixa(1.55, .22, z, .5, .44, .07, .02);
    for (let i = 0; i < 4; i++) { m.usa('l' + i); const z = -4.5 + i * 3, x = -.55; m.cor(0x3a3f86); m.tubo([[x, 3.35, z], [x, 2.86, z]], .012, { seg: 4 }); m.cor([1, .72, .38], { emis: .8, contorno: .5 }); m.torno([[.12, -.26], [.2, -.14], [.2, .06], [.12, .16]], x, 2.72, z, 12); m.cor(0x5a3a4a); m.torno([[.10, .16], [.13, .20]], x, 2.72, z, 10); m.torno([[.13, -.30], [.12, -.25]], x, 2.72, z, 10); }
    return m;
  };

  // ============================== legendas, títulos e botão de pular ==============================
  const ui = {}, VOZ = { '???': ['#7fe6ff', 1], Renato: ['#aeb8ff', .28], Nerine: ['#a9dcff', .72], Pip: ['#7fe6ff', 1], 'Alto-falante': ['#ffc27a', .3], Lyra: ['#ffe07a', .66], Kaede: ['#ff9aa6', .55], Tobias: ['#ffb46a', .4], Nyx: ['#c79bff', .6], Soren: ['#9fe4ff', .12] };
  function montaUI() {
    if (ui.r && ui.r.isConnected) return; const d = ui.r = document.createElement('div'); d.id = 'cn'; d.hidden = true;
    d.innerHTML = `<i class="cn-barra c"></i><i class="cn-barra b"></i><div class="cn-cred"></div><div class="cn-tit"><small></small><h2></h2><i></i><p></p></div><p class="cn-leg" aria-live="polite"><b></b><span></span></p>
      <div class="cn-prog"><span></span><i><u></u></i></div><button class="cn-pula" type="button" aria-label="Pular cena"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="v" cx="18" cy="18" r="15" pathLength="100"/></svg>${Controle.kbd('E', 'A', '')}<span>Segure para pular</span></button>`;
    $('telas').append(d); for (const [k, q] of [['leg', '.cn-leg'], ['tit', '.cn-tit'], ['pula', '.cn-pula'], ['prog', '.cn-prog'], ['cred', '.cn-cred'], ['anel', '.v']]) ui[k] = d.querySelector(q);
    ui.pula.addEventListener('pointerdown', e => { e.preventDefault(); ui.segura = true; ui.vis = 4; }); for (const v of ['pointerup', 'pointercancel', 'blur']) addEventListener(v, () => { ui.segura = false; });
    DOC.addEventListener('pointerlockchange', () => { if (at && at.chave !== 'viagem' && at.chave !== 'chegada' && DOC.pointerLockElement) DOC.exitPointerLock(); });
    addEventListener('mousemove', () => { if (at) ui.vis = Math.max(ui.vis || 0, 2.4); });
  }
  function legenda(quem, texto, dur) {
    clearTimeout(ui.lt); if (!ui.leg) return; if (!texto) { ui.leg.classList.remove('on'); return; } const v = VOZ[quem], n = quem === 'heroi' ? nomeHeroi() : quem;
    ui.leg.classList.remove('on'); void ui.leg.offsetWidth; ui.leg.children[0].textContent = n || ''; ui.leg.children[0].style.color = v ? v[0] : '#fff'; ui.leg.children[1].textContent = texto = gen(texto); ui.leg.classList.toggle('narra', !quem); ui.leg.classList.add('on');
    if (quem) try { G.snd.voz && G.snd.voz(texto, v ? v[1] : .5); } catch (e) {} ui.lt = setTimeout(() => ui.leg.classList.remove('on'), (dur || Math.max(2.2, texto.length * .062 + .9)) * 1000);
  }
  function titulo(peq, grande, sub, dur = 4.5, cor) { const t = ui.tit; clearTimeout(ui.tt); t.children[0].textContent = peq || ''; t.children[1].textContent = grande || ''; t.children[3].textContent = sub || ''; t.style.setProperty('--cor', cor || '#f3cf7a'); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); ui.tt = setTimeout(() => t.classList.remove('on'), dur * 1000); }
  const nomeHeroi = () => (G && G.player && G.player.nome) || store.get('veu.nome.v1') || 'Você';

  // ============================== motor ==============================
  const prontoMundo = () => G.ready && G.world.ch.size > 40;
  const registra = (k, def) => { lista[k] = def; };
  function toca(chave, o = {}) {
    const def = lista[chave]; if (!def || !G) { console.error('cena não existe: ' + chave); return Promise.resolve(false); } if (at) { if (at.chave === chave) return at.prom; encerra(true); }
    montaUI(); const P = G.player, C = { G, P, o, W: G.world, dados: {}, hora: null, depois: o.depois }, A = at = { chave, def, C, t: 0, tp: 0, i: -1, v: null, k: 0, antes: { oculto: P.oculto, hora: G.time, cam3: G.cam3 } }; C.A = A; A.prom = new Promise(r => { A.res = r; });
    volta = null; ui.k = 0; ui.vis = 3.5; ui.r.hidden = false; ui.r.dataset.cena = chave; ui.cred.innerHTML = ''; void ui.r.offsetWidth; ui.r.classList.add('on'); if (G.tela && G.state !== 'titulo') G.fechaTela(); G.vai('cena'); if (chave !== 'viagem' && chave !== 'chegada') G.solta(); if (def.monta) def.monta(C); Bus.emit('cena', chave, 'inicio'); return A.prom;
  }
  function encerra(pulada) {
    const A = at; if (!A) return; at = null; const C = A.C, P = G.player; legenda(null); ui.tit.classList.remove('on'); ui.r.classList.remove('on'); ui.prog.classList.remove('on'); ui.cred.innerHTML = ''; setTimeout(() => { if (!at) ui.r.hidden = true; }, 500);
    calaLacos(.8); calaMundo(false); ui.r.classList.remove('conversa'); const eraPalco = palco.on; limpaPalco(); palco.on = false; palco.luz = null; tela.k = 0; P.oculto = A.antes.oculto; P.semElmo = false; G.time = C.hora ?? A.antes.hora; try { if (A.def.desmonta) A.def.desmonta(C, pulada); } catch (e) { console.error('cena ' + A.chave, e); }
    if (!C.depois && G.state === 'cena') { if (A.v && !eraPalco && !pulada && A.def.volta !== 0) volta = { v: A.v, t: 0, d: A.def.volta || 1.3 }; const q = Reg.titulo && Reg.titulo.passaVeu; if (!prontoMundo() && q && q(null, { ja: 1, dica: 1, min: .2, ate: prontoMundo, fim: () => G.joga() })) volta = null; else { if (pulada || eraPalco) clareia(.7); G.joga(); } }
    Bus.emit('cena', A.chave, 'fim', !!pulada); A.res(!!pulada); if (C.depois) C.depois(pulada);
  }
  const pula = () => { if (at && !(at.def.fixa && !at.C.podePular)) encerra(true); };
  let clar = 0, clarD = 1; const clareia = s => { clar = clarD = s; };                  // clarão suave que se desfaz sozinho
  function proximo(A) { const D = A.def.planos; A.i++; A.tp = 0; A.ditas = 0; if (A.i >= D.length) return false; const p = D[A.i]; if (p.ini) p.ini(A.C); if (p.hora !== undefined) { G.time = p.hora; refazCeu(); } return true; }
  function refazCeu() { G.sky = skyAt(G.time, G.dim, G); G.sist('ceu', G.sky); }
  function quadro(dt) {
    const A = at, C = A.C, D = A.def.planos; if (A.i < 0 && !proximo(A)) { encerra(false); return null; } let p = D[A.i]; A.t += dt; A.tp += dt;
    while (A.tp >= p.dur && (!p.ate || p.ate(C) || A.tp > (p.max || 60))) { if (!proximo(A)) { encerra(false); return null; } p = D[A.i]; }
    const k = clamp(A.tp / p.dur, 0, 1), L = typeof p.falas === 'function' ? p.falas(C) : p.falas; if (L) while (A.ditas < L.length && A.tp >= L[A.ditas][0]) { const f = L[A.ditas++]; if (typeof f[1] === 'function') f[1](C); else legenda(f[1], f[2], f[3]); }
    if (p.faz) p.faz(C, k, A.tp, dt); anda(dt);
    if (at !== A) return null; const v = p.cam && p.cam(C, k, A.tp); if (v) A.v = v; return A.v;
  }
  // Heroína ou herói com a roupa atual, de rosto descoberto
  function visualHeroi() { const P = G.player, s = P.semElmo; P.semElmo = true; const v = Personagem.visualJogador(P), q = { ...v, armadura: { ...(v.armadura || {}), cabeca: null } }; P.semElmo = s; return q; }
  const pronto = v => Personagem.prontos[v], bicho = (k, x, y, z, yaw, o) => { const e = E.cria(k, x, y, z, { yaw, est: 'voa', ...o }); if (e) e.def = { ...e.def, ia: null }; return e; };
  const COR_CLASSE = { lamina: [1, .62, .30], arcano: [.42, .66, 1], pacto: [.74, .42, 1], engenho: [1, .78, .36], vento: [.42, 1, .76] };

  // ============================== abertura ==============================
  const noPalco = (modo, luz, par, k = 0) => { palco.on = true; palco.modo = modo; palco.luz = LUZ[luz]; palco.par = par; palco.k = k; };
  const luz = (x, y, z, r, c) => { const p = P0(x, y, z); G.pl.push({ x: p[0], y: p[1], z: p[2], r, c }); };
  const VAG = [.50, .46, .50, .22];                                                     // luz de teto do vagão
  // monta o vagão com o herói no banco; C.dados guarda as peças
  function vagao(C, sentado = true) {
    limpaPalco(); noPalco(1, 'vagao', [0, 0, 0, 24], C.dados.k || 0); const D = C.dados, o = P0(0, 0, 0); D.vag = objeto('cena_vagao', o[0], o[1], o[2], 0, { luz: VAG.slice(), traco: .5, anima: (p, t) => { const v = palco.par[3] / 24; for (let i = 0; i < 4; i++) p.r('al' + i, .10 * v * sen(t * 2.1 + i * .9), 0, .05 * v * sen(t * 3.3 + i * 1.7));
      p.t('pd', .05 * (D.porta || 0), 0, .72 * (D.porta || 0)).t('pe', .05 * (D.porta || 0), 0, -.72 * (D.porta || 0)); } });
    if (sentado) { const h = P0(-1.0, .045, -3.3); D.heroi = gente(D.visual, ...h, -PI / 2, { luz: VAG.slice(), anim: { mov: 'senta', olhaY: -.25, olhaP: -.5, expr: 'pisca' } }); }
    // letreiro luminoso da cabeceira e reflexo fraco nos vidros
    palco.enfeita = () => { const z = -6.48, tx = D.letreiro || 'JARDIM DAS ACÁCIAS', larg = 1.34, pas = .085, tot = tx.length * pas + larg, x0 = (rel * .34) % tot; let i = 0; for (const l of tx) { const x = larg / 2 - x0 + i++ * pas + .2; for (const q of [x, x + tot]) if (Math.abs(q) < larg / 2 - .03 && l !== ' ' && Fx.cel['l' + l]) { const p = P0(q, 2.22, z), g = ganho(p, [0, 0, 1], .03) * .9, c = D.corLet || [1, .55, .16]; chapa(p, [1, 0, 0], [0, 1, 0], .07, .07, Fx.cel['l' + l], [c[0] * g, c[1] * g, c[2] * g, .95]); } }
      for (const s of [-1, 1]) for (const jz of JAN) { const p = P0(s * 1.38, 1.46, jz); chapa(p, [0, .28, .96], [0, .96, -.28], .10, .52, cel('brilho'), [.5, .6, 1, .05]); chapa([p[0], p[1], p[2] + .22], [0, .28, .96], [0, .96, -.28], .035, .52, cel('brilho'), [.5, .6, 1, .06]); }
      if (palco.k < 1) for (let q = 0; q < 2; q++) { const z2 = 8 - ((rel * 13 + q * 9) % 18); luz(q ? 1.9 : -1.9, 1.7, z2, 3.4, q ? [1.1, .62, .30] : [.42, .50, 1.1]); } };
  }
  // Do outro lado do corredor dorme um rapaz. A história volta a ele muito depois (p22_vagao, p24_rei)
  const RAPAZ = () => ({ ...pronto('rei_sem_nome'), extra: 'fones', brilho: undefined, roupa: 'inverno', cores: [0x2c3350, 0x6a76a4, 0x9c3a4a] });
  function rapaz(C, o = {}) {
    const D = C.dados, b = [1.0, .045, -3.05], L = () => D.vag.luz; D.gente2 = [];
    if (!o.foi) { D.rap = gente(RAPAZ(), ...P0(...b), PI / 2, { luz: VAG.slice(), anim: { mov: 'senta', olhaY: .22, olhaP: -.40, expr: 'pisca' } });
      D.moc = objeto('cena_mochila', ...P0(b[0] - .27, b[1] + .555, b[2]), PI / 2, { luz: VAG.slice(), traco: .7, anima: (p, t, q) => { q.luz = L(); p.r('rap', .10 * sen(t * 2.3), 0, .20 * sen(t * 1.7 + .5)); } });
      if (o.casaco) objeto('cena_casaco', ...P0(b[0] - .02, b[1] + .0, b[2]), PI / 2, { luz: VAG.slice(), traco: .7, anima: (p, t, q) => { q.luz = L(); } }); }
    objeto('cena_guardachuva', ...P0(.60, .06, -2.40), 0, { luz: VAG.slice(), traco: .7, anima: (p, t, q) => { q.luz = L(); const k = D.tomba || 0; p.r('raiz', 1.52 * k, 0, -.43 * (1 - k) - .04 * k); } });
  }
  const tremeTrem = (v, k = 1) => { v.cam = [v.cam[0] + .004 * k * sen(rel * 13), v.cam[1] + .006 * k * sen(rel * 17.3), v.cam[2]]; v.roll = (v.roll || 0) + .003 * k * sen(rel * 2.2); return v; };
  // trem do lado de fora, trilhos de luz sobre o mar de estrelas
  function marDeEstrelas(C, comEstacao = true, vel = 0) {
    limpaPalco(); noPalco(0, 'estacao', [-.55, 0, 0, 1]); const D = C.dados, o = P0(0, 0, 0); if (comEstacao) D.est = objeto('cena_estacao', o[0] + 4.05, o[1] + 1.32, o[2], 0, { traco: .6 }); D.trem = bicho('trem_eco', o[0], o[1] - .1, o[2], 0, { vz: -vel, longe: 400 });
    palco.enfeita = cam => { const z0 = cam[2] - palco.cz; for (const s of [-.72, .72]) { chapa(P0(s, -.04, z0 - 60), [0, 0, 1], [1, 0, 0], 130, .05, cel('disco'), [.35, .85, 1.3, .8]); chapa(P0(s, -.05, z0 - 60), [0, 0, 1], [1, 0, 0], 130, .34, cel('brilho'), [.20, .5, 1.2, .35]); }
      for (let i = -46; i < 24; i++) { const z = Math.round(z0 / 1.6) * 1.6 + i * 1.6; chapa(P0(0, -.06, z), [1, 0, 0], [0, 0, 1], 1.15, .07, cel('disco'), [.45, .55, 1.1, .22]); }
      if (comEstacao) for (let i = 0; i < 4; i++) { const z = -4.5 + i * 3, f = .9 + .1 * sen(rel * 7 + i * 3); luz(3.5, 3.9, z, 6.5, [1.5 * f, .82 * f, .38 * f]); ponto(P0(3.5, 4.0, z), 1.5, 'brilho', [1, .6, .28, .34 * f]); }
      if (comEstacao) { const f = sen(rel * 9) * sen(rel * 23) > .86 ? .2 : 1; for (const s of [1, -1]) escreve('ALÉM', P0(4.95 + s * .075, 2.87, 2.4), [0, 0, -s], [0, 1, 0], .60, [.62 * f, .85 * f, 1.15 * f, .95], .78, .035); }
      const T = D.trem; for (let i = 0; i < 26; i++) { const h = (i * .618 + rel * (.10 + i % 3 * .03)) % 1, a = i * 2.4; ponto([T.x + cos(a) * (2 + i % 5), ALTO + h * 5 - .3, T.z + sen(a) * 7], .10 + .10 * (i % 3), 'estrela', [.6, .85, 1.2, .8 * sen(h * PI)], rel + i); } };
  }
  function limiar(C) {
    limpaPalco(); noPalco(0, 'limiar', [-.62, 0, 0, 1]); const o = P0(0, 0, 0); C.dados.lim = objeto('cena_limiar', ...o, 0, { traco: .55, anima: animaLimiar });
    palco.enfeita = () => enfeitaLimiar(C.dados.cor);
  }
  // luz viva do Limiar: véu dentro do portal, runas do chão, brilho das lanternas e poeira de estrela
  function enfeitaLimiar(cor = [.5, .85, 1], forca = 1) {
    const f = forca; for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.6, x = u * 3.0, h = Math.sqrt(Math.max(0, 9.3 - x * x)), q = .75 + .25 * sen(rel * 1.1 + i * 1.9), dx = .22 * sen(rel * .7 + i); chapa(P0(x + dx, 3.1, -6.42 - (i % 3) * .07), [1, 0, 0], [.05 * sen(rel * .5 + i), 1, 0], .55 + .1 * (i % 2), h, cel('feixe'), [cor[0] * .26 * q * f, cor[1] * .26 * q * f, cor[2] * .32 * q * f, .8]); }
    ponto(P0(0, 3.1, -6.6), 10.5, 'brilho', [cor[0] * .4, cor[1] * .4, cor[2] * .5, .24 * f]); roda(P0(0, .022, 0), 2.28, 'circ1', [cor[0] * .8, cor[1] * .8, cor[2] * .9, .30 * f], rel * .10); roda(P0(0, .026, 0), 1.16, 'circ0', [cor[0], cor[1], cor[2], .34 * f], -rel * .16);
    for (let i = 0; i < 5; i++) { const a = [.35, 2.75, 1.0, 2.2, 5.0][i], r = 4.9 + i % 2, p = P0(cos(a) * r, 1.1 + i * .34 + sen(rel * .8 + i * 2) * .12, -sen(a) * r); ponto(p, 1.5, 'brilho', [1, .62, .30, .42]); if (i < 2) G.pl.push({ x: p[0], y: p[1], z: p[2], r: 5, c: [.95, .55, .26] }); }
    for (let i = 0; i < 34; i++) { const h = (i * .618 + rel * (.018 + i % 4 * .007)) % 1, a = i * 2.39996 + rel * .03, r = 1.6 + (i * 37 % 53) / 53 * 5; ponto(P0(cos(a) * r, h * 5.4 - .3, sen(a) * r), .05 + .07 * (i % 3), i % 4 ? 'brilho' : 'estrela', [.65, .85, 1.2, .75 * sen(h * PI)], rel * .3 + i); }
    luz(0, 3.1, -5.2, 9, [cor[0] * .9 * f, cor[1] * .9 * f, cor[2] * 1.1 * f]);
  }
  const pos = (cam, alvo, o) => mira(P0(...cam), P0(...alvo), o);
  // Tira as plantas do ponto de queda (a Nerine amorteceu, as flores também) e escolhe para onde o corpo cai: onde o chão é mais plano
  function cratera(x, y, z, r) {
    const W = G.world, X = Math.floor(x), Z = Math.floor(z), Y = Math.floor(y + .01); for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { if (Math.hypot(X + dx + .5 - x, Z + dz + .5 - z) > r) continue;
      for (let dy = 2; dy >= -1; dy--) { const b = W.get(X + dx, Y + dy, Z + dz); if (b > 0 && KIND[b] === K.CROSS) { W.set(X + dx, Y + dy, Z + dz, 0); if (typeof Fx !== 'undefined') Fx.solta(dy + dx & 1 ? 'petala' : 'folha', X + dx + .5, Y + dy + .5, Z + dz + .5, { n: .8, r: .5 }); } } } }
  // Clareira para a queda: chão plano, sem barranco, árvore nem água em volta, a poucos passos do ponto de partida
  function clareira(x0, z0, y0) {
    const W = G.world; let m = null, bs = 1e9; for (let dz = -8; dz <= 8; dz += 2) for (let dx = -8; dx <= 8; dx += 2) { const x = x0 + dx, z = z0 + dz, y = chaoEm(x, z, y0), b = W.get(Math.floor(x), y - 1, Math.floor(z)); if (Math.abs(y - y0) > 3 || !(b > 0) || !SOLID[b] || LIQ[W.get(Math.floor(x), y, Math.floor(z))] > 0) continue;
      let s = Math.hypot(dx, dz) * .22 + Math.abs(y - y0) * .6; for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 1 + i * .17, X = x + cos(a) * r, Z = z + sen(a) * r, h = chaoEm(X, Z, y) - y; s += h > 0 ? h * 1.6 : -h * .7; if (W.roof(Math.floor(X), Math.floor(Z)) > y + 3) s += .8; if (LIQ[W.get(Math.floor(X), y - 1, Math.floor(Z))] > 0) s += 2; } if (s < bs) { bs = s; m = [x, y, z]; } }
    return m || [x0, y0, z0]; }
  const giroPlano = (x, y, z) => { let m = PI + .35, bs = 1e9; for (let i = 0; i < 12; i++) { const a = PI + .35 + (i & 1 ? 1 : -1) * (i + 1 >> 1) * PI / 6, f = frente(a); let s = Math.abs(angDif(a, PI)) * .25; for (const d of [-.9, -.4, .4, .9]) s += Math.abs(chaoEm(x + f[0] * d, z + f[2] * d, y) - y); if (s < bs - .01) { bs = s; m = a; } } return m; };
  // A primeira conversa do jogo (p01_pip) acontece com o herói ainda de cara nas flores; depois ela não se repete
  function papoDaQueda(C) {
    const D = typeof Reg.dialogo !== 'undefined' && Reg.dialogo.p01_pip; if (!D || typeof Historia === 'undefined' || !Historia.auto || !Historia.auto() || Historia.estado('p01_queda') !== 'ativa') return false;
    const ini = D.inicio0 || D.inicio; D.inicio0 = ini; D.inicio = ini; C.papo = true; let ok = false; try { ok = Historia.conversa(C.dados.pip, 'p01_pip'); } catch (e) { console.error('papo da queda', e); } if (!ok) { C.papo = false; return false; }
    let ja = false; D.inicio = g => { if (!ja) { ja = true; D.inicio = ini; return null; } return typeof ini === 'function' ? ini(g) : ini; }; return true;
  }
  registra('abertura', { volta: 1.6, elenco: 60,
    monta(C) { const { P, dados: D } = C; P.oculto = true; palco.cx = P.x; palco.cz = P.z; D.visual = visualHeroi(); D.cor = COR_CLASSE[P.classe] || [.5, .85, 1]; C.hora = .335; tela.modo = C.o.veu ? 0 : 2; tela.a = [0, 0, .01]; tela.k = 1; tema('eco', 1); },
    desmonta(C, pulada) { const { P } = C, q = P.spawn, d = C.dados.pouso; if (d) { P.x = d[0]; P.y = d[1] + .1; P.z = d[2]; } else if (q) { P.x = q[0] + .5; P.y = q[1] + .1; P.z = q[2] + .5; } P.vx = P.vy = P.vz = 0; P.yaw = 0; P.pitch = -.06; P.corpoYaw = 0; tema(null); if (pulada) Bus.emit('chegou-auren'); },
    planos: [
      { dur: 6, ini(C) { vagao(C); rapaz(C); laco('l_trem', .8); }, falas: [[.9, '', 'Último trem da noite. Zero hora e quarenta e seis.', 4.4]],
        faz(C, k, t) { if (C.o.veu) { tela.modo = 0; tela.k = t < 1.9 ? 1 + suave(em(.15, 1.9, t)) : 0; } else { tela.modo = 2; tela.k = 1 - em(.2, 2.4, t); } }, cam: (C, k) => tremeTrem(pos(mist([.10, 1.50, 5.7], [.02, 1.36, 1.5], suave(k * .92)), [0, 1.02, -3.4], { fov: 50 })) },
      // o banco da frente: o guarda-chuva escorrega
      { dur: 3.7, falas: [[1.9, () => som('impacto_metal', { v: .30, p: 1.5 })]], faz(C, k, t) { const u = em(1.15, 1.92, t), q = t > 1.92 ? Math.abs(sen((t - 1.92) * 13)) * Math.exp(-(t - 1.92) * 6) * .10 : 0; C.dados.tomba = u * u * u - q; },
        cam: (C, k, t) => tremeTrem(pos(mist([-.58, 1.20, -3.10], [-.44, 1.10, -2.92], suave(k)), mist([1.0, .99, -2.96], [.80, .52, -2.50], suave(em(1.2, 2.2, t))), { fov: 49, foco: { d: 1.5, f: .3 } }), .6) },
      { dur: 4.2, ini(C) { const D = C.dados; vagao(C, false); rapaz(C, { casaco: true }); D.tomba = 1; D.heroi = gente(D.visual, ...P0(.10, .045, -2.28), -PI / 2 + .30, { luz: VAG.slice(), anim: { mov: 'parado', acao: 'pega', k: .12, expr: 'neutro' } }); }, falas: [[.3, '', 'Você devolve o guarda-chuva. Cobre as pernas dele com o casaco.', 3.5]],
        faz(C, k, t) { const D = C.dados, a = D.heroi.anim, u = t / 3.1; a.k = Math.min(.99, .12 + u * .88); if (u >= 1) a.acao = undefined; a.expr = t > 2.6 ? 'feliz' : 'neutro'; D.tomba = 1 - suave(em(.9, 2.3, t)); },
        cam: (C, k) => tremeTrem(pos(mist([-1.02, 1.36, -4.70], [-.86, 1.24, -4.36], suave(k)), mist([.62, .80, -2.74], [.72, .90, -2.90], suave(k)), { fov: 43, foco: { d: 2.4, f: .3 } }), .6) },
      { dur: 6, ini(C) { vagao(C); rapaz(C, { casaco: true }); C.dados.tomba = 0; }, falas: [[.4, 'Alto-falante', 'Próxima estação: Jardim das Acácias.', 2.4], [3.2, C => { C.dados.letreiro = 'VÉU   VÉU   VÉU'; C.dados.corLet = [.4, .9, 1.2]; som('ruido', { v: .4 }); legenda('Alto-falante', 'Próxima est… próxima… Véu.', 2.7); }]],
        faz(C, k, t) { const h = C.dados.heroi.anim; h.olhaP = -.30 + .03 * sen(rel * 1.4); h.expr = 'pisca'; if (t > 3.2) { const f = sen(t * 41) * sen(t * 17) > .1 ? 1 : .35; C.dados.vag.luz = VAG.map((v, i) => i < 3 ? v * f : v); } },
        cam: (C, k) => tremeTrem(pos(mist([.12, 1.12, -2.30], [-.10, 1.08, -2.58], suave(k)), [-.98, .985, -3.36], { fov: 30, foco: { d: 1.35, f: 1 } }), .5) },
      { dur: 3.8, ini(C) { C.dados.vag.luz = VAG.slice(); som('ui_aviso', { v: .5, p: .7 }); }, faz(C, k, t) { palco.par[3] = 24 * (1 - .5 * k); C.dados.vag.luz = VAG.map((v, i) => i < 3 ? v * (.62 - .30 * k) : v); laco('l_trem', .8 * (1 - .6 * k), 1 - .2 * k); },
        cam(C, k, t) { const f = t < 1.5 ? 0 : .55 + .45 * Math.abs(sen((t - 1.5) * 3.4)) * (sen(t * 31) > -.7 ? 1 : .3); linhaMapa(Math.min(6, 2 + t * 3.2 | 0), f); if (f) { const p = noMapa(.6, .03, .2); G.pl.push({ x: p[0], y: p[1], z: p[2], r: 2.4, c: [1.5 * f, .3 * f, .7 * f] }); }
          return tremeTrem(pos(mist([.42, 1.86, -.10], [.55, 1.93, .42], suave(k)), mist([1.2, 2.14, .02], [1.2, 2.14, .47], suave(k)), { fov: 38, foco: { d: .8, f: .35 } }), .4); } },
      { dur: 4.6, ini() { calaLacos(1.4); som('vento', { v: .4 }); }, falas: [[1.9, 'heroi', '…Essa estação não existe.', 2.5]],
        faz(C, k, t) { const D = C.dados, h = D.heroi.anim; D.k = palco.k = suave(em(.1, 1.7, t)); palco.par[3] = 12 * (1 - .5 * k); D.vag.luz = mist(VAG, [.26, .36, .60, .5], palco.k); D.heroi.luz = mist(VAG, [.40, .55, .80, .8], palco.k); h.expr = t < .8 ? 'pisca' : 'surpreso'; h.olhaP = -.30 + .42 * suave(em(.7, 1.3, t)); h.olhaY = -.25 + 1.1 * suave(em(1, 1.9, t)) - 1.0 * suave(em(3.7, 4.4, t)); luz(-2.0, 1.6, -3.2, 3.5, [.5 * palco.k, .85 * palco.k, 1.4 * palco.k]); },
        cam: (C, k) => tremeTrem(pos(mist([-.10, 1.10, -2.58], [.40, 1.22, -2.30], suave(k)), mist([-.98, 1.02, -3.36], [-1.08, 1.12, -3.45], k), { fov: 34, foco: { d: 1.5, f: .7 } }), .4) },
      { dur: 3, ini(C) { const D = C.dados; vagao(C); rapaz(C, { foi: true }); D.vag.luz = [.26, .36, .60, .5]; palco.k = 1; palco.par[3] = 5; som('gota', { v: .6 }); }, faz() { luz(.7, 1.5, -2.7, 3.2, [.35, .62, 1.1]); },
        cam: (C, k) => tremeTrem(pos(mist([-.52, 1.18, -3.06], [-.30, 1.08, -2.84], suave(k)), mist([1.0, .74, -2.70], [.86, .60, -2.50], suave(k)), { fov: 46, foco: { d: 1.4, f: .4 } }), .3) },
      { dur: 6.8, ini(C) { marDeEstrelas(C); tema('astral', 2); som('trem_apito', { v: .35 }); }, faz(C, k, t, dt) { const T = C.dados.trem, z = 62 * (1 - solta3(em(0, 5.9, t))), v = Math.max(0, (T.z - palco.cz - z) / Math.max(dt, .001)); T.vz = -v; T.vel = v; T.z = palco.cz + z; tela.modo = 2; tela.a = [.02, .04, .12]; tela.k = 1 - em(0, .9, t); },
        cam: (C, k) => pos(mist([16, 1.6, -15], [12.6, 3.9, -10.5], suave(k)), mist([1.5, 3.2, 8], [2.2, 2.7, .4], suave(em(0, .8, k))), { fov: 46, roll: -.02 * (1 - k) }) },
      { dur: 5, ini(C) { const D = C.dados; D.k = 1; vagao(C, false); rapaz(C, { foi: true }); palco.par = [-1.5, 0, 0, 0]; palco.modo = 0; palco.par[3] = 1; D.vag.luz = [.30, .38, .62, .5]; const o = P0(4.05, -.02, 0); D.est = objeto('cena_estacao', ...o, 0, { traco: .6 }); const h = P0(-.35, .0, 0); D.heroi = gente(D.visual, ...h, -PI / 2, { luz: [.30, .42, .70, .7] }); D.porta = 0;
          const e0 = palco.enfeita; palco.enfeita = c => { e0(c); const a = D.porta || 0; for (let i = 0; i < 4; i++) { const z = -4.5 + i * 3; luz(3.5, 2.6, z, 6, [1.5, .82, .38]); ponto(P0(3.5, 2.7, z), 1.3, 'brilho', [1, .6, .28, .34]); } chapa(P0(1.2, 1.1, 0), [0, 0, 1], [0, 1, 0], .8 * a, 1.6, cel('brilho'), [.45, .75, 1.2, .28 * a]); }; som('vapor', { v: .5 }); },
        falas: [[1.0, 'Alto-falante', 'Cuidado com o vão entre o trem e as estrelas.', 3.4]],
        faz(C, k, t, dt) { const D = C.dados, h = D.heroi, a = h.anim; D.porta = suave(em(.5, 1.7, t)); const anda = t > 2.5; a.mov = anda ? 'anda' : 'parado'; a.vel = anda ? 1.1 : 0; if (anda) h.x += 1.1 * dt; a.olhaP = .12; a.vy = -2.2 * D.porta; },
        cam: (C, k) => pos(mist([-1.30, 1.62, .34], [-1.12, 1.52, .22], suave(k)), [2.4, 1.42, -.10], { fov: 58, foco: { d: 5, f: .35 } }) },
      { dur: 5.2, ini(C) { limiar(C); const D = C.dados; D.heroi = gente(D.visual, ...P0(0, 0, 3.0), 0, { anim: { mov: 'anda', vel: 1.0 } }); D.ner = gente(pronto('nerine'), ...P0(0, .12, -1.9), PI, { anim: { mov: 'parado', menu: 'flutuando' } }); tela.modo = 2; tela.a = [.75, .9, 1]; },
        faz(C, k, t, dt) { const D = C.dados, h = D.heroi, a = t < 2.6; h.anim.mov = a ? 'anda' : 'parado'; h.anim.vel = a ? 1.0 : 0; if (a) h.z -= 1.0 * dt; D.ner.y = ALTO + .16 + .05 * sen(rel * 1.3); tela.k = 1 - em(0, 1.0, t); }, falas: [[2.4, 'Nerine', 'Você atendeu. Faz séculos que ninguém atende.', 3]],
        cam: (C, k) => pos(mist([1.9, .85, 6.6], [1.25, 1.25, 4.6], suave(k)), mist([0, 2.2, -4], [-.1, 1.65, -2.2], suave(k)), { fov: 44 }) },
      { dur: 7.2, falas: [[.3, 'Nerine', 'Eu sou Nerine. Guardo o Véu entre os mundos.', 3.1], [3.6, 'Nerine', 'E ele está rasgando.', 2.8]],
        faz(C, k, t) { const n = C.dados.ner, a = n.anim; n.y = ALTO + .16 + .05 * sen(rel * 1.3); a.menu = undefined; a.falando = t > .3 && t < 2.8 || t > 3.6 && t < 5; a.expr = t > 3.4 ? 'triste' : 'neutro'; a.vy = -1.6 + .5 * sen(rel); },
        cam: (C, k) => pos(mist([.62, 1.62, .35], [.34, 1.60, .02], suave(k)), [-.10, 1.60, -1.9], { fov: 30, foco: { d: 2.0, f: .9 } }) },
      { dur: 6.4, ini(C) { som('conjura', { v: .6 }); }, falas: [[.3, 'Nerine', 'Não tenho tempo de pedir com jeito. Perdão.', 2.9], [3.5, 'Nerine', 'Leve isto. E tente cair de pé.', 2.7]],
        faz(C, k, t) { const D = C.dados, n = D.ner, a = n.anim; n.y = ALTO + .16 + .05 * sen(rel * 1.3); a.expr = t > 3.4 ? 'feliz' : 'neutro'; a.menu = t > 1.2 ? 'magia' : undefined; a.falando = t < 2.7 || t > 3.5 && t < 5.4; D.heroi.anim.expr = t > 4.2 ? 'surpreso' : 'neutro'; D.heroi.anim.vy = -4 * em(3, 5, t); D.sobe = suave(em(1.4, 4.6, t)); tela.modo = 2; tela.a = [.85, .95, 1]; tela.k = em(5.3, 6.3, t);
          const s = D.sobe, c = D.cor, q = P0(0, 1.35, -.72); if (s > 0) { const n0 = [0, 0, 1]; for (const [r, nome, g, al] of [[.9 * s, 'circ1', .5, 1], [.62 * s, 'circ2', -.8, .8], [1.5 * s, 'circ3', .25, .5]]) { const cc = cos(rel * g), ss = sen(rel * g); chapa(q, [cc, ss, 0], [-ss, cc, 0], r, r, cel(nome), [c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, al * s]); } ponto(q, 1.6 * s, 'brilho', [c[0], c[1], c[2], .8 * s]); luz(0, 1.35, -.72, 6, c.map(v => v * 2 * s)); } },
        cam: (C, k, t) => pos(mist([2.7, 1.15, .9], [2.2, 1.35, 1.6], suave(k)), [.1, 1.42, -.65], { fov: 42, roll: .03 * k }) },
      // queda: o mundo inteiro embaixo
      { dur: 5.6, hora: .335, neb: .30, ini(C) { limpaPalco(); palco.on = false; const D = C.dados, P = C.P; tema('campos', 1); D.chao = (P.spawn ? P.spawn[1] : P.y) + .02; D.y = 760; D.heroi = gente(D.visual, P.x, D.y, P.z, .5, { luz: null, anim: { mov: 'cai', vy: -24, expr: 'surpreso' } }); som('queda', { v: .8 }); if (typeof Clima !== 'undefined') Clima.muda('limpo', .1); }, falas: [[2.6, 'heroi', 'AAAAAAAAH!', 1.6]],
        faz(C, k, t, dt) { const h = C.dados.heroi; h.y -= 34 * dt; h.pitch = -1.0 + .15 * sen(t * 1.3); h.roll = .3 * sen(t * .9); h.yaw = .5 + t * .16; tela.modo = 2; tela.a = [.9, .97, 1]; tela.k = 1 - em(0, .8, t); riscos(h, dt); },
        cam(C, k, t) { const h = C.dados.heroi, a = .75 + t * .10, r = lerp(3.4, 5.4, suave(k)); return mira([h.x + sen(a) * r, h.y + lerp(2.9, 2.0, k), h.z + cos(a) * r], [h.x - sen(a) * 2.2, h.y - lerp(1.9, 1.1, k), h.z - cos(a) * 2.2], { fov: 74, roll: .10 * sen(t * .8), veloz: .22 }); } },
      { dur: 4.2, neb: .4, falas: [[.2, '???', 'Abre os braços! ABRE OS BRAÇOS!', 1.8], [2.1, 'heroi', 'QUEM DISSE ISSO?!', 1.7]], ini(C) { const D = C.dados, h = D.heroi; h.y = 460; D.pip = bicho('pip', h.x + .8, h.y + .6, h.z, 0, { expr: 'fala', falando: 1 }); },
        faz(C, k, t, dt) { const D = C.dados, h = D.heroi; h.y -= 38 * dt; h.pitch = -.35 + .1 * sen(t * 2); h.roll = .12 * sen(t * 2.4); h.yaw = .5; h.anim.expr = t < 2.1 ? 'surpreso' : 'dor'; h.anim.falando = t > 2.1; h.anim.olhaY = .5; riscos(h, dt); const f = frente(h.yaw), l = lado(h.yaw), e = D.pip; e.x = h.x + f[0] * .42 + l[0] * (.74 + .05 * sen(t * 5)); e.y = h.y + .98 + .06 * sen(t * 7); e.z = h.z + f[2] * .42 + l[2] * .74; e.vy = -3; e.yaw = h.yaw + (t < 2 ? .75 : -.1); e.falando = t < 2; e.expr = t < 2 ? 'fala' : 'feliz'; },
        cam(C, k, t) { const h = C.dados.heroi, f = frente(h.yaw), l = lado(h.yaw), q = [h.x + f[0] * .15 + l[0] * .22, h.y + 1.38, h.z + f[2] * .15 + l[2] * .22]; return mira([q[0] + f[0] * 1.9 + l[0] * .5, q[1] - .55 + .03 * sen(t * 23), q[2] + f[2] * 1.9 + l[2] * .5], q, { fov: 46, roll: -.12 + .05 * sen(t * 1.7), foco: { d: 2, f: .5 } }); } },
      { dur: 3.6, ate: prontoMundo, max: 40, ini(C) { const D = C.dados; D.heroi.y = D.chao + 118; D.v = 40; D.heroi.pitch = 0; D.heroi.roll = 0; D.aneis = 0; if (D.pip) D.pip.fora = true; },
        faz(C, k, t, dt) { const D = C.dados, h = D.heroi, alvo = D.chao + 118 * (1 - solta3(em(0, 3.5, t))) + (t > 3.5 ? 0 : 0); h.y = Math.max(D.chao + (prontoMundo() ? 0 : 6), alvo); h.yaw = 0; h.pitch = -.5 * (1 - k); h.anim.mov = 'cai'; h.anim.vy = -20 * (1 - k); h.anim.expr = 'surpreso'; const n = Math.floor(em(.4, 3.1, t) * 5); riscos(h, dt * (1 - k));
          if (n > D.aneis && typeof Fx !== 'undefined') { D.aneis = n; som('magia', { v: .5, p: 1 + n * .1 }); const y = h.y - 9 + n; Fx.circulo(h.x, y, h.z, { tipo: 'arcano', raio: 2 + n * .5, cor: D.cor, dur: 1.5, normal: [0, 1, 0] }); Fx.onda(h.x, y, h.z, { raio: 5 + n, cor: D.cor, dur: .8, normal: [0, 1, 0] }); } },
        cam(C, k, t) { const h = C.dados.heroi, a = .5 - t * .22; return mira([h.x + sen(a) * 5.2, h.y + 6.2 - 2.4 * k, h.z + cos(a) * 5.2], [h.x, h.y - 1.5 + 1.6 * k, h.z], { fov: 62, veloz: .3 * (1 - k) }); } },
      // de cara nas flores
      { dur: 5.2, ini(C) {
          const D = C.dados, h = D.heroi, P = C.P, q = D.pouso = clareira(P.x, P.z, chaoEm(P.x, P.z, Math.floor(D.chao))), x = q[0], y = D.chao = q[1] + .02, z = q[2], a = giroPlano(x, y, z), f = frente(a); D.cx = P.x = x; D.cz = P.z = z; P.y = y + .1; P.vx = P.vy = P.vz = 0;
          Object.assign(h, { x: x - f[0] * .85, y: y + .17, z: z - f[2] * .85, yaw: a, pitch: -PI / 2 + .04, roll: 0, anim: { mov: 'cai', vy: -2, expr: 'dor' } }); G.treme(.9); som('pouso_forte', { v: 1 }); som('magia_luz', { v: .5 }); cratera(x, y, z, 1.7);
          D.pip = bicho('pip', x + 2.6, y + 2.4, z + 2.6, 0, { expr: 'surpreso' }); if (typeof Fx === 'undefined') return; Fx.onda(x, y + .1, z, { raio: 9, cor: D.cor, dur: .9 }); Fx.onda(x, y + .1, z, { raio: 5, cor: [1, 1, 1], dur: .6 });
          Fx.coluna(x, y, z, { raio: 1.3, alt: 26, cor: D.cor, dur: 1.3 }); Fx.solta('petala', x, y + .5, z, { n: 5, esc: 1.2, r: 1.6 }); Fx.solta('folha', x, y + .3, z, { n: 3, r: 1.4 }); Fx.circulo(x, y - .01, z, { tipo: 'arcano', raio: 2.3, cor: D.cor.map(v => v * .7), dur: 6 }); },
        falas: [[2.0, '???', 'Inteir{o|a}! Caiu do céu e chegou inteir{o|a}! Isso é acima da média.', 3]],
        faz(C, k, t) { const D = C.dados, h = D.heroi, e = D.pip, f = frente(h.yaw), l = lado(h.yaw), q = suave(em(.6, 1.9, t)), a = 7 * (1 - q); h.anim.vy = t < .5 ? -14 * (1 - t * 2) : -.4 + (t > 3.4 && t < 3.9 ? -5 : 0);
          const sg = Math.sign(D.giro || 1), p = [h.x + f[0] * 1.70 + l[0] * .52 * sg, D.chao + .34 + .04 * sen(rel * 2.6), h.z + f[2] * 1.70 + l[2] * .52 * sg]; e.x = p[0] + cos(a) * 2.4 * (1 - q); e.y = p[1] + 1.6 * (1 - q); e.z = p[2] + sen(a) * 2.4 * (1 - q); e.yaw = q < 1 ? -a : h.yaw + (PI / 2 + .25) * sg; e.falando = t > 2 && t < 4.6; e.expr = t > 2 ? 'feliz' : 'surpreso'; },
        cam(C, k, t) { const D = C.dados, h = D.heroi, f = frente(h.yaw), al = [h.x + f[0] * 1.24, D.chao + .40, h.z + f[2] * 1.24], d = lerp(3.4, 2.7, solta3(k));
          const c = q => { const a = h.yaw + PI + q, p = [al[0] + sen(a) * d, 0, al[2] + cos(a) * d]; p[1] = Math.max(D.chao + 1.15, alto(p, D.chao) + .75); return p; };
          if (D.giro === undefined) D.giro = melhorGiro(q => custoVista(c(q), [al[0], al[1] + .2, al[2]]), [.75, -.75, 1.1, -1.1, .4, -.4, 1.5, -1.5]); return mira(livreAte([al[0], al[1] + .5, al[2]], c(D.giro + .12 * k)), al, { fov: 42, foco: { d, f: .45 } }); } },
      // a conversa: de perto, os dois na altura das flores; quando o herói levanta o rosto, ajoelha
      { dur: .1, max: 600, ini(C) { const D = C.dados; D.falas = 0; D.tq = 0; if (!papoDaQueda(C)) C.papo = false; }, ate: C => !C.papo || G.state !== 'dialogo',
        faz(C, k, t, dt) { const D = C.dados, h = D.heroi, e = D.pip, d = conv.d; conv.t += dt; if (d !== D.fd) { D.fd = d; D.falas++; } if (D.falas >= 2 && !D.ergue) { D.ergue = 1; D.tq = 0; const a = h.yaw, f = frente(a); Object.assign(h, { x: D.cx + f[0] * .1, y: D.chao, z: D.cz + f[2] * .1, pitch: 0, anim: { mov: 'parado', menu: 'ajoelhada' } }); } D.tq += dt;
          const f = frente(h.yaw), l = lado(h.yaw), y = D.chao, meu = d && (d.quem === 'jogador' || !d.quem); if (D.ergue) { e.x = h.x + f[0] * .72 + l[0] * .28; e.y = y + .72 + .05 * sen(rel * 2.4); e.z = h.z + f[2] * .72 + l[2] * .28; e.yaw = h.yaw + PI - .25; h.anim.olhaP = -.05; h.anim.olhaY = -.2; h.anim.expr = meu ? d.expr : 'surpreso'; h.anim.falando = meu && conv.t < conv.fala; }
          if (d && d.quem === 'pip') e.expr = { neutro: 'normal', riso: 'feliz', determinado: 'bravo', dor: 'triste' }[d.expr] || d.expr || 'normal'; e.falando = !!d && d.quem === 'pip' && conv.t < conv.fala; },
        cam(C, k, t) { const D = C.dados, h = D.heroi, f = frente(h.yaw), L = D.ergue ? .36 : 1.18, al = [h.x + f[0] * L, D.chao + (D.ergue ? .80 : .30), h.z + f[2] * L], d = D.ergue ? 2.35 - .15 * em(0, 9, D.tq) : 2.7, lad = Math.sign(D.giro || 1), k0 = D.ergue || 0;
          const c = q => { const a = h.yaw + PI + q, p = [al[0] + sen(a) * d, 0, al[2] + cos(a) * d]; p[1] = Math.max(D.chao + (D.ergue ? 1.05 : 1.15), alto(p, D.chao) + .7); return p; };
          if (D.g2 === undefined || D.gk !== k0) { D.gk = k0; D.g2 = k0 ? melhorGiro(q => custoVista(c(q), [al[0], al[1] + .15, al[2]]), [1.25 * lad, 1.0 * lad, 1.55 * lad, -1.25 * lad, -1.55 * lad, .7 * lad]) : D.giro + .12; } return mira(livreAte([al[0], al[1] + .3, al[2]], c(D.g2 + .02 * sen(rel * .3))), [al[0], al[1] - (k0 ? .16 : .04), al[2]], { fov: 42, foco: { d, f: .45 } }); } },
      // de pé, diante de Auren
      { dur: 5.6, ini(C) { const D = C.dados, h = D.heroi, P = C.P; C.papo = false; Object.assign(h, { x: P.x, y: D.chao, z: P.z, pitch: 0, yaw: 0, anim: { mov: 'parado', expr: 'surpreso' } }); D.pip.falando = false; D.pip.expr = 'feliz'; },
        falas: [[.9, () => { titulo('O mundo sob o Véu', 'Auren', '', 4.2, '#9fe8ff'); som('descoberta', { v: .8 }); }]],
        faz(C, k, t) { const D = C.dados, h = D.heroi, e = D.pip; h.anim.vy = -2.4 - 1.4 * sen(rel * .7); h.anim.olhaP = .10; h.anim.olhaY = .22 * sen(t * .8); const a = 1.2 + t * .7, r = lerp(1.1, .75, k); e.x = h.x + cos(a) * r; e.y = D.chao + 1.35 + .10 * sen(rel * 1.9); e.z = h.z - sen(a) * r; e.yaw = a + PI; e.expr = 'feliz'; },
        cam(C, k) { const h = C.dados.heroi, y = C.dados.chao, s = suave(k), a = lerp(.62, .10, s), r = lerp(2.6, 5.0, s), c = [h.x + sen(a) * r + .5 * s, y + lerp(1.15, 2.6, s), h.z + cos(a) * r]; c[1] = Math.max(c[1], alto(c, y) + .8); return mira(livreAte([h.x, y + 1.5, h.z], c), [h.x + .3 * s, y + lerp(1.7, 2.35, s), h.z - 6 * s], { fov: lerp(46, 62, s) }); } },
    ] });
  // riscos de vento em volta de quem cai
  function riscos(h, dt) { if (typeof Fx === 'undefined' || dt <= 0) return; h.ris = (h.ris || 0) + dt * 46; while (h.ris > 1) { h.ris--; const a = Math.random() * TAU, r = 1.2 + Math.random() * 6; Fx.parte({ x: h.x + cos(a) * r, y: h.y - 9 - Math.random() * 7, z: h.z + sen(a) * r, vy: 24, vida: .55, tam: .10, cel: 'faisca', estica: .10, cor: [.9, .97, 1], alfa: .55, soma: .8 }); }
    h.nuv = (h.nuv || 0) + dt * 5; while (h.nuv > 1) { h.nuv--; const a = Math.random() * TAU, r = 9 + Math.random() * 26; Fx.parte({ x: h.x + cos(a) * r, y: h.y - 46 - Math.random() * 20, z: h.z + sen(a) * r, vy: 6, vida: 2.4, tam: 9 + Math.random() * 9, tam2: 16, cel: 'poeirinha', cor: [.97, .98, 1], alfa: .55, soma: 0 }); } }

  // ============================== portais ==============================
  const MUNDO = { auren: { nome: 'Auren', sub: 'O mundo sob o Véu', a: [.20, .55, 1], b: [1, .80, .45] }, abismo: { nome: 'Abismo Rubro', sub: 'Onde o céu é de pedra', a: [1, .16, .10], b: [1, .62, .22] },
    astral: { nome: 'Mar Astral', sub: 'Ilhas entre as estrelas', a: [.46, .26, 1], b: [1, .55, .85] }, eco: { nome: 'Eco da Cidade', sub: 'A lembrança de alguém que não voltou', a: [1, .16, .70], b: [.20, .90, 1] }, palco: { nome: 'Palco', sub: '', a: [.4, .7, 1], b: [1, 1, 1] } };
  const DICAS = ['O lado de lá também tem noite. Leve uma tocha.', 'Portais lembram quem passou. Voltar é sempre mais rápido.', 'Pip enjoa em túneis de luz. Finja que não viu.', 'As duas luas de Auren não se falam há mil anos.', 'Segure espaço no ar para planar, se tiver com quê.', 'Sombras não gostam de lanternas. Nem de você, com uma lanterna.', 'Se ouvir um trem onde não há trilhos, não corra. Mas não demore.'];
  // Ponto de chegada junto ao portal de um lugar fixo: null deixa o gerador escolher (entrada padrão da dimensão)
  function chegadaEm(dim, lugar) {
    if (!lugar) return null; const W = G.world, L = Atlas.lugares(W.seed, dim).find(l => l.key === lugar); if (!L) return null; if (Atlas.lugares(W.seed, dim)[0].key === lugar && dim !== 0) return null;
    try { const g = dim === G.dim ? W.gen : new Gen(W.seed, dim), p = g.obrasPerto(L.x >> 4, L.z >> 4).find(q => q.key === lugar || q.id === lugar), y = p ? p.y : L.y ?? g.altura(L.x, L.z), m = p && g.obra(p).marcas.find(q => q.t === 'portal' || q.t === 'viagem');
      const x = m ? m.x : L.x, z = m ? m.z : L.z, v = g.vago(Math.round(x), Math.round(m ? m.y : y + 1), Math.round(z)); return v ? [...v, m ? Math.atan2(-(v[0] - m.x), -(v[2] - m.z)) : undefined] : [L.x, y + 2, L.z]; } catch (e) { console.error('chegada', e); return null; }
  }
  registra('viagem', { fixa: 1, volta: 1.2,
    monta(C) { const { P, o } = C, d = o.dim = typeof o.dim === 'string' ? DIM[o.dim] : o.dim ?? G.dim, M = C.dados.M = MUNDO[DIMS[d].key] || MUNDO.auren; tela.modo = 1; tela.a = M.a; tela.b = M.b; tela.k = 0; C.hora = undefined; const c = G.cam0.slice(), dr = G.camDir, m = o.de; C.dados.c0 = c; C.dados.al = m ? [m.x + .5, m.y + 1.6, m.z + .5] : [P.x + dr[0] * 4, P.y + 1.4, P.z + dr[2] * 4]; C.dados.v0 = { cam: c, yaw: Math.atan2(-dr[0], -dr[2]), pitch: Math.asin(clamp(dr[1], -1, 1)) }; som('portal', { v: 1 }); },
    desmonta() { semPortal = 2.5; },
    planos: [
      { dur: 1.25, faz(C, k) { tela.k = suave(em(.18, 1, k)); C.P.alfaCorpo = 1 - k; }, cam(C, k) { const D = C.dados, q = mira(D.c0, D.al), s = suave(k), v = D.v0; return { cam: mist(D.c0, mist(D.c0, D.al, .86), entra(k)), yaw: v.yaw + angDif(q.yaw, v.yaw) * Math.min(1, s * 2), pitch: lerp(v.pitch, q.pitch, Math.min(1, s * 2)), fov: 70 + 38 * entra(k), veloz: k, roll: .3 * entra(k) }; } },
      { dur: 3.2, max: 60, ini(C) { tela.k = 1; const { o, P } = C, M = C.dados.M; ui.prog.children[0].textContent = DICAS[Math.random() * DICAS.length | 0]; ui.prog.classList.add('on'); C.P.alfaCorpo = undefined; P.oculto = true;
          C.dados.vai = () => { const p = o.pos || chegadaEm(o.dim, o.lugar); if (o.dim === G.dim) { const s = p || G.world.gen.spawn(); P.x = s[0] + .5; P.y = s[1] + .1; P.z = s[2] + .5; P.vx = P.vy = P.vz = 0; G.ready = false; for (const e of G.ents.list) if (e.segue) { e.x = P.x; e.y = P.y + 1; e.z = P.z; } } else G.vaiPara(o.dim, p); if (p && p[3] !== undefined) P.yaw = p[3]; P.pitch = -.04; }; titulo('', M.nome, M.sub, 2.9, `rgb(${M.a.map(v => 110 + v * 145 | 0).join()})`); },
        faz(C, k, t) { if (t > .35 && C.dados.vai) { const f = C.dados.vai; C.dados.vai = null; f(); } ui.prog.style.setProperty('--p', C.dados.vai ? 0 : G.ready ? 1 : (G.pctMundo || 0)); }, ate: C => !C.dados.vai && G.ready, cam: () => ({ cam: [C_P().x, C_P().y + 1.6, C_P().z], yaw: C_P().yaw, pitch: 0, fov: 70 }) },
      { dur: 2.5, ini(C) { ui.prog.classList.remove('on'); C.P.oculto = false; som('portal_sai', { v: .8 }); C.dados.y = C.P.y; }, faz(C, k, t) { tela.modo = t < .9 ? 1 : 2; if (t < .9) tela.k = 1; if (t < .5) tela.k = 1; else { tela.modo = 2; tela.a = mist(C.dados.M.a, [1, 1, 1], .7); tela.k = 1 - em(.5, 1.7, t); } },
        cam(C, k) { const P = C.P, s = solta3(k), f = frente(P.yaw), l = lado(P.yaw); const d = lerp(2.1, 4.6, s), h = lerp(.7, 2.0, s); let c = [P.x - f[0] * d + l[0] * lerp(1.5, .6, s), P.y + h, P.z - f[2] * d + l[2] * lerp(1.5, .6, s)]; c = livreAte([P.x, P.y + 1.4, P.z], c); return mira(c, [P.x + f[0] * 3, P.y + lerp(2.0, 1.4, s), P.z + f[2] * 3], { fov: lerp(86, 70, s), veloz: .4 * (1 - s) }); } },
    ] });
  const entra = k => k * k * k, C_P = () => G.player;
  // Puxa a câmera para a frente quando há parede entre ela e o alvo
  function livreAte(a, c, folga = .3) { const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(...d) || 1, h = G.world.ray(a[0], a[1], a[2], d[0] / L, d[1] / L, d[2] / L, L + folga, true); if (!h) return c; const q = Math.max(.35, h.t - folga) / L; return [a[0] + d[0] * q, a[1] + d[1] * q, a[2] + d[2] * q]; }
  let semPortal = 3;
  function viaja(dim, lugar, o = {}) { return toca('viagem', { dim, lugar, ...o }); }
  // Em Aventura o Eco só abre depois do Olho do Abismo; Mar Astral e Abismo avisam uma vez quem chega cedo demais
  let avisado = '', avisoT = -99;
  travas.push(m => {
    if (G.modo === 'criativo' || G.dim !== 0 || (G.test && !G.forcaCena) || typeof Historia === 'undefined') return true; const nova = k => Reg.missao && Reg.missao[k] && Historia.estado(k) === 'nova';
    if (m.dim === 'eco') return nova('p18_general') || nova('p19_confissao') && Historia.conta && !Historia.conta('olho_abismo') ? 'O portal olha para você e espera. Falta um Olho que ainda está no Abismo.' : true;
    if ((m.dim === 'astral' && nova('p16_astral') || m.dim === 'abismo' && nova('p17_abismo')) && !(avisado === m.dim && rel - avisoT < 40)) { avisado = m.dim; avisoT = rel; return 'Pip: do outro lado tudo é bem mais forte que a gente. Se quiser ir mesmo assim, atravesse de novo.'; } return true;
  });
  const passaTrava = m => { for (const f of travas) { let r = true; try { r = f(m); } catch (e) {} if (r !== true) return typeof r === 'string' ? r : 'O portal não responde.'; } return true; };
  function usaPortal(m) { if (at || semPortal > 0) return; const r = passaTrava(m); if (r !== true) { semPortal = 3; G.aviso(r); return; } viaja(m.dim, m.lugar, { de: m }); }
  const PORTA_ID = new Set([ID.portal_veu, ID.portal_rubro, ID.portal_neon]);
  function vePortal(dt) {                                                              // pisar no portal atravessa; é preciso sair dele antes de usar outro
    const P = G.player, W = G.world, b = W.em(P.x, P.y + .6, P.z), dentro = b > 0 && PORTA_ID.has(b); if (!dentro) { semPortal = Math.max(0, semPortal - dt); return; } if (semPortal > 0 || at) { semPortal = Math.max(semPortal, .4); return; }
    let m = null, bd = 99; for (const q of W.marcasPerto(P.x, P.z, 12, 'portal')) { const d = Math.hypot(q.x - P.x, q.y - P.y, q.z - P.z); if (d < bd) { bd = d; m = q; } } usaPortal(m || { x: P.x - .5, y: P.y, z: P.z - .5, dim: G.dim ? 'auren' : b === ID.portal_rubro ? 'abismo' : b === ID.portal_neon ? 'eco' : 'astral' });
  }
  const nomeLugar = m => { const L = m.lugar && Atlas.lugar(G.world.seed, m.lugar); return L ? L.nome : (MUNDO[m.dim] || MUNDO.auren).nome; };

  // ============================== chegada a uma capital ==============================
  const orbita = (D, k, sinal) => { const { L, Y, a, r } = D, s = suave(k), g = a + (s - .1) * .62 * sinal, R0 = r * lerp(1.06, .86, s), c = [L.x + sen(g) * R0, Y + L.r * lerp(.20, .46, s), L.z + cos(g) * R0]; c[1] = Math.max(c[1], G.world.roof(Math.floor(c[0]), Math.floor(c[2])) + 5); return c; };
  registra('chegada', { volta: 1.6,
    monta(C) { const { P, o } = C, L = C.dados.L = typeof o.lugar === 'string' ? Atlas.lugar(G.world.seed, o.lugar) : o.lugar, K = REINOS[L.reino] || { nome: '', cor2: 0xf3cf7a }, a = Math.atan2(P.x - L.x, P.z - L.z), D = C.dados; D.Y = L.y ?? G.world.gen.altura(L.x, L.z); D.a = a; D.r = Math.max(L.r * .92, Math.min(L.r * 1.35, Math.hypot(P.x - L.x, P.z - L.z) + 6)); D.K = K; D.c0 = G.cam0.slice(); P.oculto = false; tema('cidade_' + L.reino, 1);
      const W = G.world, nota = s => { let n = 0; for (const k of [.35, .6, .85, 1]) { const c = orbita(D, k, s), al = [L.x, D.Y + L.r * .22, L.z], x = al[0] - c[0], y = al[1] - c[1], z = al[2] - c[2], l = Math.hypot(x, y, z);
        for (const q of [-.42, -.2, 0, .2, .42]) { const h = W.ray(c[0], c[1], c[2], (x - z * q) / l, y / l, (z + x * q) / l, 46, true); if (h) n += 1 - h.t / 46; } } return n; }; D.s = nota(-1) < nota(1) - .4 ? -1 : 1; },
    planos: [{ dur: 7.4, falas: [[1.0, C => { const { L, K } = C.dados, c = K.cor2 || 0xf3cf7a; titulo(K.nome, L.nome, L.sub, 5.4, '#' + c.toString(16).padStart(6, '0')); som('conquista', { v: .7 }); }]],
      cam(C, k) { const { L, Y, c0 } = C.dados, s = suave(k), alt = L.r * lerp(.20, .46, s); let c = orbita(C.dados, k, C.dados.s); c[1] = Math.max(c[1], C.dados.piso || 0); C.dados.piso = lerp(C.dados.piso || c[1], c[1], .06); c[1] = Math.max(C.dados.piso, Y + alt); const e = suave(em(0, .22, k)); c = mist(c0, c, e); return mira(c, [L.x, Y + L.r * lerp(.24, .20, s), L.z], { fov: lerp(66, 52, s) }); } }] });
  function veChegada() {
    if (G.dim !== 0 || G.state !== 'jogo' || at || G.chefe || (G.test && !G.forcaCena) || G.player.ultGolpe < 6) return; const P = G.player, F = G.flags.chegou || (G.flags.chegou = {});
    for (const L of Atlas.lugares(G.world.seed, 0)) if (L.sub && L.reino && !F[L.key]) { const d = Math.hypot(P.x - L.x, P.z - L.z); if (d < L.r + 26 && d > L.r * .5 && (!L.aereo || P.y > L.y - 14)) { F[L.key] = 1; toca('chegada', { lugar: L }); return; } if (d < L.r * .5) F[L.key] = 1; }
  }

  // ============================== câmera de conversa ==============================
  const conv = { on: false, d: null, k: 0, lado: 1, plano: 0, t: 0, v: null, ent: null, fala: 0 };
  function achaFalante(q) {
    if (!q || q === 'jogador' || q === 'heroi') return null; const P = G.player, perto = f => { let b = null, bd = 14; for (const e of G.ents.list) { if (e.morto || !f(e)) continue; const d = Math.hypot(e.x - P.x, e.y - P.y, e.z - P.z); if (d < bd) { bd = d; b = e; } } return b; };
    if (q === 'pip') return (typeof Grupo !== 'undefined' && Grupo.pip) || perto(e => e.tipo === 'pip'); return perto(e => e.npc === q || e.comp === q) || (conv.ent && !conv.ent.morto ? conv.ent : null) || perto(e => e.tipo === 'humano' && (e.papel === q || !e.npc)) || perto(e => e.tipo === 'humano');
  }
  // Conversas que acontecem noutro lugar: o sonho do trem e o último vagão são encenados no vagão da abertura
  const FRIA = [.24, .30, .48, .22], vagaoDe = (C, sentado) => { const v = visualHeroi(); C.dados = { visual: v, k: C.dados.k || 0 }; vagao(C, sentado); C.dados.heroi && (C.dados.heroi.anim.olhaP = -.12, C.dados.heroi.anim.expr = 'neutro', C.dados.heroi.luz = FRIA.slice()); C.dados.vag.luz = FRIA.slice(); return C.dados; };
  const CENARIO = {
    p06_sonho: { monta(C) { const D = vagaoDe(C, true); rapaz(C, { foi: true }); D.letreiro = 'TERMINAL'; D.corLet = [.5, .8, 1.1]; palco.k = .35; palco.par[3] = 15; D.rei = gente({ ...pronto('rei_sem_nome'), extra: 'nenhum' }, ...P0(1.0, .045, -3.05), PI / 2, { luz: [.05, .055, .10, .1], anim: { mov: 'senta', olhaP: -.18, expr: 'triste' } }); laco('l_trem', .55, .9); },
      fala(C, d) { const D = C.dados; if (d.quem === 'pip') return false; if (/levanta/.test(d.texto || '')) D.rei.oculto = true; D.rei.anim.falando = /rei/.test(d.quem); D.heroi.anim.expr = d.quem === 'jogador' ? d.expr : 'neutro'; },
      cam: (C, d, t) => { const D = C.dados, k = suave(em(0, 9, t)); return D.rei.oculto ? pos(mist([-.52, 1.20, -3.06], [-.34, 1.10, -2.86], k), [.96, .66, -2.62], { fov: 46, foco: { d: 1.5, f: .4 } }) : d.quem === 'jogador' ? pos(mist([.10, 1.16, -2.35], [-.02, 1.12, -2.5], k), [-1.0, 1.04, -3.05], { fov: 36, foco: { d: 1.35, f: .9 } })
        : d.narrador && !/banco da frente/.test(d.texto || '') ? pos(mist([.05, 1.50, 3.2], [.02, 1.40, 1.4], k), [0, 1.0, -3.4], { fov: 48 }) : pos(mist([-.66, 1.26, -2.55], [-.52, 1.20, -2.70], k), [1.02, 1.04, -3.30], { fov: 42, foco: { d: 1.8, f: .6 } }); } },
    p22_vagao: { monta(C) { const D = vagaoDe(C, false); rapaz(C, { foi: true }); D.letreiro = 'JARDIM DAS ACÁCIAS'; palco.k = 0; palco.par[3] = 0; D.heroi = gente(D.visual, ...P0(-.35, .045, -1.7), -.75, { luz: FRIA.slice(), anim: { mov: 'parado', olhaP: -.2 } }); },
      fala(C, d) { const D = C.dados, a = D.heroi.anim, t = d.texto || '', lembra = /Havia um rapaz|escorregou|Depois, voc/.test(t); if (lembra !== !!D.lembra) { D.lembra = lembra; limpaPalco(); vagaoDe(C, lembra); if (lembra) { C.dados.vag.luz = VAG.slice(); C.dados.heroi.luz = VAG.slice(); rapaz(C, { casaco: /Depois/.test(t) }); palco.par[3] = 24; laco('l_trem', .5); } else { calaLacos(.8); rapaz(C, { foi: true }); palco.par[3] = 0; C.dados.heroi = gente(C.dados.visual, ...P0(-.35, .045, -1.7), -.75, { luz: FRIA.slice(), anim: { mov: 'parado', olhaP: -.2 } }); } C.dados.lembra = lembra; clareia(.5); }
        else a.expr = d.quem === 'jogador' ? d.expr : 'neutro'; if (/Levar o/.test(t)) D.levou = 1; },
      cam: (C, d, t) => { const D = C.dados, k = suave(em(0, 9, t)), s = d.texto || ''; return D.lembra ? pos(mist([-.62, 1.24, -2.72], [-.50, 1.18, -2.86], k), [1.0, .92, -3.10], { fov: 44, foco: { d: 1.6, f: .4 } }) : d.quem === 'jogador' ? pos(mist([.55, 1.55, -3.1], [.45, 1.52, -2.9], k), [-.35, 1.46, -1.65], { fov: 38, foco: { d: 1.4, f: .8 } })
        : /guarda-chuva|cabo|molhado|bilhete/.test(s) ? pos(mist([-.45, 1.15, -2.9], [-.28, 1.05, -2.72], k), [.92, .62, -2.50], { fov: 42, foco: { d: 1.4, f: .5 } }) : pos(mist([.10, 1.55, 3.6], [.05, 1.45, 2.4], k), [-.1, 1.05, -3], { fov: 48 }); } },
  };
  function montaCenario(ar) { const P = G.player; palco.cx = P.x; palco.cz = P.z; try { ar.def.monta(ar.C); } catch (e) { console.error('cenário', e); } clareia(.8); }
  function largaCenario() { if (at) return; calaLacos(.6); limpaPalco(); palco.on = false; palco.luz = null; palco.k = 0; }
  Bus.on('dialogo', d => {
    if (!G) return; const c = conv; if (c.quem && c.quem.anim) { c.quem.anim.falando = undefined; if (c.exp0 !== undefined) c.quem.anim.expr = c.exp0; } c.quem = null; c.heroiFala = false; if (!d) { if (c.ar) { largaCenario(c.ar); c.ar = null; c.v = null; clareia(.7); } if (c.on && c.v) volta = { v: c.v, t: 0, d: .8 }; c.on = false; c.d = null; c.ent = null; if (G.player.corpoYawDono === 'cena') G.player.corpoYawDono = false; return; }
    const longe = q => !q || q.morto || q.fora || Math.hypot(q.x - G.player.x, q.y - G.player.y, q.z - G.player.z) > 14, dela = 'ent' in d; let e = dela ? d.ent : achaFalante(d.quem); const novo = !c.on; if (dela && longe(e)) e = null; if (novo) { c.ent = null; c.ar = CENARIO[d.chave] ? { C: { dados: {} }, def: CENARIO[d.chave] } : null; if (c.ar) montaCenario(c.ar); }
    if (d.com && !longe(d.com)) c.ent = d.com; else if (e && d.quem !== 'pip') c.ent = e; if (c.ar && c.ar.def.fala(c.ar.C, d) === false) { largaCenario(c.ar); c.ar = null; c.v0 = null; c.v = null; clareia(.7); } if (novo) { c.lado = Math.random() < .5 ? 1 : -1; c.plano = 0; c.v0 = c.v = null; } else c.plano++;
    c.on = true; c.d = d; c.t = 0; c.fala = Math.max(1, (d.texto || '').length * .045); c.alvo = e; c.heroiFala = d.quem === 'jogador' || d.quem === 'heroi' || (!d.quem && !d.narrador); if (e) { c.quem = e; e.anim = e.anim || {}; c.exp0 = e.anim.expr; }
  });
  // Plano e contraplano: a câmera fica sempre do mesmo lado do eixo entre os dois
  function camConversa(dt) {
    const c = conv, P = G.player; c.t += dt; if (c.ar) { const v = c.ar.def.cam(c.ar.C, c.d, c.t); palco.usado = true; anda(dt); return c.v = tremeTrem(ajeita(v, c.d.narrador ? 0 : c.heroiFala ? -.30 : .30), palco.par[3] / 24); }
    const e = c.ent || c.alvo; if (!e) return c.v = camSozinho(c, P); const h = q => (q === P ? 1.5 : Math.min(2.6, (q.h || 1.7) * .88)) * (q === P ? 1 : q.visual ? Personagem.escala(q.visual) : 1), A = [P.x, P.y + h(P), P.z], B = [e.x, e.y + h(e), e.z], dx = B[0] - A[0], dz = B[2] - A[2], L = Math.max(.8, Math.hypot(dx, dz)), u = [dx / L, dz / L], n = [-u[1] * c.lado, u[0] * c.lado];
    const quem = c.heroiFala ? P : e, forte = c.d && /surpreso|bravo|triste|dor/.test(c.d.expr || ''), escolha = c.d && c.d.opcoes && c.d.opcoes.length > 1, tipo = c.plano === 0 || escolha ? 'dois' : c.plano % 3 === 2 && L < 5 ? 'dois' : 'ombro'; let cam, alvo, fov = 40, foco;
    if (tipo === 'dois') { const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], r = L * .95 + 2.3; cam = [m[0] + n[0] * r - u[0] * .5, m[1] + .12, m[2] + n[1] * r - u[1] * .5]; alvo = [m[0], m[1] - .16, m[2]]; fov = 42; foco = { d: r, f: .35 }; }
    else { const [F, O, s] = quem === P ? [A, B, -1] : [B, A, 1]; { cam = [O[0] - u[0] * s * .95 + n[0] * .72, O[1] + .20, O[2] - u[1] * s * .95 + n[1] * .72]; alvo = [F[0] - n[0] * .10, F[1] - .16, F[2] - n[1] * .10]; fov = (L > 4 ? 30 : 40) - (forte ? 5 * suave(c.t / 1.6) : 0); foco = { d: Math.hypot(cam[0] - F[0], cam[2] - F[2]), f: .85 }; } }
    cam[0] += n[0] * -.10 * Math.min(1, c.t / 9); cam[2] += n[1] * -.10 * Math.min(1, c.t / 9); const W = G.world; let livre = livreAte([alvo[0], alvo[1] + .1, alvo[2]], cam, .25); if (Math.hypot(livre[0] - alvo[0], livre[2] - alvo[2]) < .9) { const m2 = livreAte([A[0], A[1] + .2, A[2]], [A[0] - u[0] * 1.6 - n[0] * .7, A[1] + .5, A[2] - u[1] * 1.6 - n[1] * .7], .25); livre = m2; }
    if (W.solid(Math.floor(livre[0]), Math.floor(livre[1]), Math.floor(livre[2]))) livre[1] += .6; const v = ajeita(mira(livre, alvo, { fov, foco }), escolha ? .12 : c.heroiFala ? -.34 : c.d && c.d.narrador ? 0 : tipo === 'dois' ? .26 : .34);
    // vira os corpos um para o outro
    P.corpoYawDono = 'cena'; const py = Math.atan2(-dx, -dz); P.corpoYaw = (P.corpoYaw ?? P.yaw) + angDif(py, P.corpoYaw ?? P.yaw) * (1 - Math.exp(-dt * 7)); if (e.visual) e.yaw += angDif(py + PI, e.yaw) * (1 - Math.exp(-dt * 7));
    if (c.quem && c.quem.anim) { c.quem.anim.falando = c.t < c.fala; if (c.d.expr) c.quem.anim.expr = c.d.expr; } if (c.quem && c.d.quem === 'pip') { c.quem.falando = c.t < c.fala; if (c.d.expr) c.quem.expr = c.d.expr; }
    if (!c.v0) { c.v0 = 1; c.ve = { cam: G.cam0.slice(), yaw: P.yaw, pitch: P.pitch, fov: G.opt.fov }; c.tv = 0; } c.tv += dt; c.v = c.tv < .7 ? entre(c.ve, v, suave(c.tv / .7)) : v; return c.v;
  }
  // Desloca o quadro: hx é onde o assunto cai na largura (-1..1), longe do retrato; e sobe tudo para a caixa de texto não cobrir ninguém
  function ajeita(v, hx) { const m = Math.tan((v.fov ?? 40) * PI / 360), ret = innerHeight > innerWidth; return { ...v, yaw: v.yaw + Math.atan((ret ? 0 : hx) * m * innerWidth / Math.max(1, innerHeight)), pitch: v.pitch - Math.atan((ret ? .42 : .26) * m) }; }
  // Ninguém por perto (interfone, livro, pensamento): o herói de frente, a três quartos
  function camSozinho(c, P) {
    if (!c.v0) { c.v0 = 1; c.ve = { cam: G.cam0.slice(), yaw: P.yaw, pitch: P.pitch, fov: G.opt.fov }; c.tv = c.t; c.gs = undefined; P.corpoYawDono = 'cena'; P.corpoYaw = P.corpoYaw ?? P.yaw; }
    const y = P.corpoYaw, al = [P.x, P.y + 1.42, P.z], d = 2.5, f = q => { const a = y + PI + q; return [al[0] + sen(a) * d, al[1] + .06, al[2] + cos(a) * d]; }; if (c.gs === undefined) c.gs = melhorGiro(q => tapado(f(q), al), [.5, -.5, .9, -.9, 1.4, -1.4, 2.2, -2.2]);
    const v = ajeita(mira(livreAte(al, f(c.gs + .012 * c.t)), al, { fov: 40, foco: { d, f: .5 } }), c.heroiFala ? -.28 : 0); return entre(c.ve, v, suave((c.t - c.tv) / .7)); }
  const entre = (a, b, k) => ({ ...b, cam: mist(a.cam, b.cam, k), yaw: a.yaw + angDif(b.yaw, a.yaw) * k, pitch: lerp(a.pitch || 0, b.pitch || 0, k), roll: lerp(a.roll || 0, b.roll || 0, k), fov: lerp(a.fov ?? G.opt.fov, b.fov ?? G.opt.fov, k) });
  // Derrota: a câmera sobe devagar em volta do corpo
  const morte = { t: 0, a: 0 };
  function camDerrota(dt) { const P = G.player, m = morte; if (m.t === 0) { m.a = P.yaw + .4; } m.t += dt; const s = solta3(m.t / 7), a = m.a + m.t * .07, r = lerp(2.6, 5.2, s), y = P.y + lerp(1.1, 5.0, s); let c = livreAte([P.x, P.y + .7, P.z], [P.x + sen(a) * r, y, P.z + cos(a) * r]); if (Math.hypot(c[0] - P.x, c[2] - P.z) < 1.2) c = [P.x + sen(a) * .5, P.y + 2.6, P.z + cos(a) * .5]; return mira(c, [P.x, P.y + .35 + r * .20, P.z], { fov: 48, foco: { d: Math.hypot(c[0] - P.x, c[1] - P.y, c[2] - P.z), f: .6 } }); }

  // ============================== finais e créditos ==============================
  const CREDITOS = `<h3>Isekai Sandbox</h3><p class="jp">異世界サンドボックス</p>
    <h4>Quem ficou</h4><p>Lyra, escudeira de Solária</p><p>Kaede, ronin de Hanamori</p><p>Tobias e Parafuso, de Brasaforja</p><p>Nyx, que nega ter chorado</p><p>Soren, de Nívea</p><p>Pip, a voz do sistema</p><p>Nerine, Guardiã do Véu</p>
    <h4>Reinos</h4><p>Rainha Hélia · Daimyo Ren · Anciã Thaliel</p><p>Rei Ivarr · Mestra Octávia</p><p>Sultana Zahira · Capitã Alba</p>
    <h4>Mundo</h4><p>Cada bloco, rosto, cidade, criatura, nuvem e nota</p><p>foi desenhado por código, sem nenhuma imagem pronta.</p>
    <h4>Tecnologia</h4><p>JavaScript e WebGL2, sem bibliotecas</p><p>Letras Reggae One e M PLUS Rounded 1c</p>
    <h4>Agradecimento especial</h4><p>À última pessoa no último trem.</p><p>Você já pode acordar. Ou não.</p>
    <p class="fim">Obrigado por jogar</p>`;
  const AMIGOS = ['lyra', 'kaede', 'tobias', 'nyx', 'soren'];
  const doGrupo = () => { const c = typeof Grupo !== 'undefined' && Grupo.conhecidos; const l = c ? [...(c.keys ? c.keys() : c)].filter(k => AMIGOS.includes(k)) : []; return l.length ? l : AMIGOS; };
  const comum = { elenco: true, monta(C) { const { P, dados: D } = C; palco.cx = P.x; palco.cz = P.z; P.oculto = true; D.visual = visualHeroi(); D.cor = [.5, .85, 1]; tema('triste', 2); tela.modo = 0; tela.k = 1; } };
  // A volta para Auren começa por trás da cena, para o mundo estar pronto quando for preciso
  function voltaAuren(C) { if (G.dim !== 0) G.vaiPara(0, null); else { const s = G.world.gen.spawn(); C.P.x = s[0] + .5; C.P.y = s[1] + .1; C.P.z = s[2] + .5; G.ready = false; } C.P.oculto = true; }
  const encontro = (C, extra) => { limiar(C); const D = C.dados; D.heroi = gente(D.visual, ...P0(0, 0, 1.1), 0, { anim: { mov: 'parado' } }); D.ner = gente(pronto('nerine'), ...P0(0, .12, -1.3), PI, { anim: { mov: 'parado' } }); extra && extra(D); };
  const boia = C => { const n = C.dados.ner; if (n) n.y = ALTO + .16 + .05 * sen(rel * 1.3); };
  // Depois do fim: créditos, e então Auren de novo (ficou) ou o título (voltou)
  const depoisDoFim = (C, ao) => { C.depois = () => toca('creditos', { depois: ao }); };
  const cobreAteCarregar = () => { const q = Reg.titulo && Reg.titulo.passaVeu; if (G.ready && G.dim === 0) { G.player.oculto = false; clareia(1); G.joga(); return; } G.vai('cena'); if (!q || !q(null, { ja: 1, dica: 1, ate: () => G.ready, fim: () => { G.player.oculto = false; G.joga(); } })) { G.player.oculto = false; G.joga(); } };
  const sementeCasa = C => { const P = C.P, q = P.spawn; if (G.dim !== 0) voltaAuren(C); else if (q) { P.x = q[0] + .5; P.y = q[1] + .1; P.z = q[2] + .5; } P.yaw = 0; P.pitch = 0; tema(null); };
  // plateia na plataforma: quem o jogador conheceu, acenando para o trem
  function despedida(C, extras = []) {
    marDeEstrelas(C); const D = C.dados; D.trem.z = palco.cz; D.trem.portas = 1; const g = [...doGrupo(), ...extras], n = g.length; D.am = g.map((k, i) => gente(k.cabelo ? k : pronto(k), ...P0(3.4 + (i % 2) * .7, 1.32, (i - (n - 1) / 2) * .95 - .2), PI / 2 + .10 * ((n - 1) / 2 - i), { luz: [.62, .46, .36, .7], anim: { mov: 'parado' } }));
    D.pip = bicho('pip', ...P0(2.8, 2.75, .3), PI / 2, { expr: 'triste' }); }
  const parteTrem = (D, t, t0, dt, vmax = 9) => { const T = D.trem; T.portas = 1 - suave(em(t0 - 1.6, t0 - .4, t)); const v = vmax * em(t0, t0 + 3.6, t) ** 1.4; T.vz = -v; T.vel = v; T.z -= v * dt; };
  registra('final_ficar', { ...comum, volta: 0,
    desmonta(C) { sementeCasa(C); G.flags.final = 'ficar'; depoisDoFim(C, cobreAteCarregar); },
    planos: [
      { dur: 9.5, ini(C) { despedida(C, ['nerine', C.dados.visual]); som('ui_aviso', { v: .5, p: .7 }); }, falas: [[1.6, '', 'Zero hora e quarenta e sete.', 2.6], [5.2, '', 'O último trem partiu com um passageiro.', 3.4]],
        faz(C, k, t, dt) { const D = C.dados; tela.modo = t < 1.4 ? 0 : 2; tela.a = [0, 0, .02]; tela.k = t < 1.4 ? 1 + em(0, 1.4, t) : em(8.7, 9.5, t); if (t > 3 && !D.api) { D.api = 1; som('trem_apito', { v: .4 }); } parteTrem(D, t, 3.4, dt); laco('l_trem', .6 * em(3.2, 5, t) * (1 - em(7.5, 9.5, t)), .8);
          D.am.forEach((a, i) => { a.anim.acao = t > 2.2 + i * .3 ? 'acena' : undefined; a.anim.k = .5; a.anim.expr = i % 3 === 1 ? 'triste' : 'feliz'; a.anim.olhaY = .5 * em(4, 7, t); }); },
        // do outro lado dos trilhos: as janelas passam e, quando o trem acaba, lá estão eles
        cam: (C, k) => pos(mist([-5.6, 2.75, 1.9], [-4.4, 2.95, .8], suave(k)), mist([3.2, 2.60, .2], [3.2, 2.62, -.2], suave(k)), { fov: 40 }) },
      { dur: 10, ini(C) { const D = C.dados; D.k = 1; D.letreiro = 'JARDIM DAS ACÁCIAS'; vagao(C, false); palco.par = [0, 0, 0, 20]; D.tomba = 0; rapaz(C, { foi: true }); D.vag.luz = [.44, .46, .60, .4]; D.rei = gente({ ...pronto('rei_sem_nome'), extra: 'nenhum', brilho: undefined }, ...P0(1.0, .045, -3.05), PI / 2, { luz: [.42, .46, .66, .5], anim: { mov: 'senta', expr: 'triste', olhaP: -.25 } }); voltaAuren(C); laco('l_trem', .7); },
        falas: [[2.4, 'Alto-falante', 'Próxima estação: Jardim das Acácias.', 2.7], [6.2, 'Renato', 'É a minha.', 2.4]],
        faz(C, k, t) { const D = C.dados, a = D.rei.anim, c = suave(em(1.6, 5.4, t)); palco.k = 1 - c; D.vag.luz = mist([.30, .38, .62, .4], VAG, c); D.rei.luz = mist([.42, .46, .66, .5], VAG, c); a.olhaY = .5 * suave(em(2.6, 4, t)) - .75 * suave(em(5.6, 6.4, t)); a.olhaP = -.25 + .25 * suave(em(2.4, 3.4, t)); a.expr = t < 2.6 ? 'triste' : t < 5.8 ? 'surpreso' : 'feliz'; a.falando = t > 6.2 && t < 7.2; tela.modo = 2; tela.a = [0, 0, .02]; tela.k = Math.max(1 - em(0, .9, t), em(9.2, 10, t)); },
        cam: (C, k) => tremeTrem(pos(mist([-.75, 1.38, -1.5], [-.22, 1.14, -2.72], suave(k)), [.98, 1.04, -3.02], { fov: 37, foco: { d: 1.7, f: .7 } }), .5) },
      { dur: 8.6, ate: prontoMundo, max: 45, ini(C) { calaLacos(1); encontro(C); som('selo', { v: .6 }); }, falas: [[1.2, 'Nerine', 'Fechou. E desta vez ninguém ficou do lado errado.', 3.2], [5.0, 'heroi', 'E agora?', 1.4], [6.6, 'Nerine', 'Agora amanhece.', 1.9]],
        faz(C, k, t) { const D = C.dados, n = D.ner.anim, h = D.heroi.anim; boia(C); D.cor = [.5, .85, 1]; palco.enfeita = () => enfeitaLimiar([.5, .85, 1], 1 - .75 * suave(em(0, 3.4, t))); tela.k = 1 - em(0, .9, t); n.falando = t > 1.2 && t < 3.8 || t > 6.6 && t < 7.8; n.expr = 'feliz'; h.expr = t > 6 ? 'feliz' : 'neutro'; h.falando = t > 5 && t < 5.7; if (t > 7.7) { tela.a = [1, .95, .88]; tela.k = em(7.7, 8.6, t); } },
        cam: (C, k, t) => t < 4.7 ? pos(mist([.62, 1.60, .15], [.40, 1.58, -.05], suave(t / 4.7)), [-.05, 1.56, -1.3], { fov: 32, foco: { d: 1.6, f: 1 } }) : pos(mist([3.1, 1.5, 2.6], [2.7, 1.45, 2.2], suave((t - 4.7) / 3.9)), [0, 1.35, -.2], { fov: 40 }) },
      { dur: 12, hora: .262, ini(C) { limpaPalco(); palco.on = false; const D = C.dados, P = C.P, L = doGrupo(), y = D.y = chaoEm(P.x, P.z, P.y); D.heroi = gente(D.visual, P.x, y, P.z, 0, { luz: null }); D.am = L.map((k, i) => { const q = i % 2 ? 1 : -1, n = 1 + (i >> 1), x = P.x + q * n * 1.05, z = P.z + .35 * n; return gente(pronto(k), x, chaoEm(x, z, y), z, -q * .12, { luz: null }); }); D.pip = bicho('pip', P.x + .5, y + 1.75, P.z - .1, 0, { expr: 'feliz' }); D.bal = E.cria('baleia', P.x - 90, y + 62, P.z - 170, { yaw: -PI / 2, rota: [[P.x + 260, y + 78, P.z - 190], [P.x + 600, y + 90, P.z - 190]], vel: 7 }); som('baleia', { v: .6 }); tema('titulo', 1); if (typeof Clima !== 'undefined') Clima.muda('petalas', .1); }, falas: [[2.4, '', 'E você ficou.', 3], [6.4, C => titulo('異世界サンドボックス', 'Fim', 'Obrigado por ficar.', 5)]],
        faz(C, k, t) { const D = C.dados; tela.modo = 2; tela.a = [1, .95, .88]; tela.k = Math.max(1 - em(.1, 2, t), em(11, 12, t)); for (const a of [D.heroi, ...D.am]) { a.anim.vy = -2.5 + sen(rel * .8 + a.x); a.anim.mov = 'parado'; } if (t > 4.5) { D.heroi.anim.olhaY = .5 * suave(em(4.5, 5.2, t)); if (D.am[1]) D.am[1].anim.olhaY = .6 * suave(em(4.8, 5.6, t)); } },
        cam(C, k) { const P = C.P, y = C.dados.y, s = suave(k); const c = [P.x + lerp(.7, .1, s), y + lerp(1.95, 3.2, s), P.z + lerp(3.9, 7.4, s)]; c[1] = Math.max(c[1], alto(c, y) + 1.3); return mira(livreAte([P.x, y + 1.8, P.z], c), [P.x, y + lerp(1.75, 4.2, s), P.z - 10], { fov: 56 }); } },
    ] });
  // Nota de um enquadramento: caminho tapado, barranco colado na lente e parede logo atrás do assunto
  function custoVista(c, a) {
    let n = tapado(c, a) + tapado(c, [a[0], a[1] + .35, a[2]]) * .5; const W = G.world, x = a[0] - c[0], z = a[2] - c[2], L = Math.hypot(x, z) || 1, r = [-z / L, x / L];
    for (const s of [-.9, -.45, .45, .9]) for (const t of [.25, .5, .75]) { const b = W.em(c[0] + x * t + r[0] * s * t * 1.3, c[1] + (a[1] - c[1]) * t - .1, c[2] + z * t + r[1] * s * t * 1.3); if (b > 0) n += SOLID[b] ? 3 : .4; }
    for (const s of [-1.2, 0, 1.2]) if (W.solid(Math.floor(a[0] + x / L * 2.5 + r[0] * s), Math.floor(a[1] + .8), Math.floor(a[2] + z / L * 2.5 + r[1] * s))) n += 1.5; return n;
  }
  // Quanto do caminho entre a câmera e o rosto está tapado: parede vale muito, planta vale pouco
  function tapado(c, a) { const W = G.world, d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(...d) || 1; let n = 0; for (let t = .5; t < L; t += .35) for (const y of [-.35, 0]) { const b = W.em(a[0] + d[0] * t / L, a[1] + d[1] * t / L + y, a[2] + d[2] * t / L); if (b > 0) n += SOLID[b] ? 6 : 1; } return n; }
  const melhorGiro = (f, L) => { let m = L[0], bs = 1e9; L.forEach((g, i) => { const s = f(g) + i * .4; if (s < bs) { bs = s; m = g; } }); return m; };
  // chão mais alto em volta de um ponto, para a câmera não entrar no barranco
  const alto = (c, y0) => Math.max(...[[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].map(q => chaoEm(c[0] + q[0], c[2] + q[1], y0)));
  const chaoEm = (x, z, y0) => { const y = G.world.top(Math.floor(x), Math.floor(z), Math.floor(y0) + 6); return y > 0 ? y + 1 : y0; };
  registra('final_voltar', { ...comum, volta: 0,
    desmonta(C) { sementeCasa(C); G.flags.final = 'voltar'; depoisDoFim(C, () => G.paraTitulo()); },
    planos: [
      { dur: 10.5, ini(C) { despedida(C, ['nerine', { ...pronto('rei_sem_nome'), extra: 'nenhum', brilho: undefined }]); C.dados.pip.expr = 'feliz'; }, falas: [[1.4, 'Lyra', 'Escreve! …Dá para escrever de lá?', 2.5], [4.3, 'Pip', 'Se perguntarem, você dormiu no ponto!', 2.8]],
        faz(C, k, t, dt) { const D = C.dados; tela.modo = t < 1.4 ? 0 : 2; tela.a = [0, 0, .02]; tela.k = t < 1.4 ? 1 + em(0, 1.4, t) : em(9.7, 10.5, t); if (t > 5.4 && !D.api) { D.api = 1; som('trem_apito', { v: .4 }); } parteTrem(D, t, 5.8, dt); laco('l_trem', .6 * em(5.6, 7.4, t), .8);
          D.am.forEach((a, i) => { a.anim.acao = t > .8 + i * .3 ? 'acena' : undefined; a.anim.k = .5; a.anim.expr = i % 4 === 3 ? 'triste' : 'feliz'; a.anim.olhaY = .45 * em(6.4, 9, t); }); D.pip.falando = t > 4.3 && t < 6.4; },
        // da porta aberta: a câmera vai embora com o trem e a plataforma fica pequena
        cam: (C, k, t) => { const z = C.dados.trem.z - palco.cz, s = suave(em(5.6, 7.6, t)); return tremeTrem(pos([1.66, 2.85, lerp(3.9, 3.1, suave(t / 5.7)) + z], mist([3.4, 2.42, -.7], [3.1, 2.55, .4], s), { fov: lerp(48, 42, s) }), .7 * s); } },
      { dur: 9.5, ini(C) { const D = C.dados; D.k = 1; D.letreiro = 'JARDIM DAS ACÁCIAS'; D.corLet = null; vagao(C, true); palco.par = [0, 0, 0, 20]; D.tomba = 0; rapaz(C, { foi: true }); laco('l_trem', .7); voltaAuren(C); }, falas: [[1.4, '', 'Zero hora e quarenta e sete.', 2.6], [5.0, 'Alto-falante', 'Próxima estação: Jardim das Acácias.', 2.8]],
        faz(C, k, t) { const D = C.dados, a = D.heroi.anim, c = suave(em(1.8, 5, t)); palco.k = 1 - c; D.vag.luz = mist([.30, .38, .62, .4], VAG, c); D.heroi.luz = D.vag.luz; a.expr = t < 6.4 ? 'triste' : 'neutro'; a.olhaP = -.18 + .16 * suave(em(2, 3, t)); a.olhaY = .75 * suave(em(1.8, 3, t)) - .75 * suave(em(6, 7, t)); tela.modo = 2; tela.a = [0, 0, .02]; tela.k = 1 - em(0, 1, t); },
        cam: (C, k) => tremeTrem(pos(mist([.72, 1.40, -1.4], [.18, 1.12, -2.62], suave(k)), [-.98, 1.02, -3.34], { fov: 38, foco: { d: 1.8, f: .6 } }), .6) },
      // o chaveiro de raposa balança pendurado na mochila: é Pip falando
      { dur: 11, ini(C) { const D = C.dados, p = P0(-.50, 1.245, -2.80); D.ch = objeto('cena_chaveiro', ...p, -PI / 2 - .30, { luz: VAG.slice(), escala: 1.25, traco: .8, anima: (q, t) => { const f = .25 + .75 * (D.fala || 0); q.r('rap', .16 * f * sen(t * 5.1), .25 * f * sen(t * 2.2), .30 * f * sen(t * 6.3)); } }); },
        falas: [[1.4, '', 'O chaveiro balança. Uma vez. Duas.', 2.6], [4.6, '', 'Balança bastante.', 2.2], [7.2, C => titulo('異世界サンドボックス', 'Fim', 'Até a próxima noite.', 3.8)]],
        faz(C, k, t) { const D = C.dados, a = D.heroi.anim, p = [D.ch.x, D.ch.y - .09, D.ch.z]; D.heroi.luz = VAG; D.fala = suave(em(.8, 1.6, t)); if (t > 1.2 && !D.oi) { D.oi = 1; som('pip', { v: .5 }); } if (t > 4.4 && D.oi < 2) { D.oi = 2; som('pip', { v: .5, p: 1.1 }); } ponto(p, .30 + .06 * sen(rel * 5), 'brilho', [.40, .85, 1.2, .55 * D.fala]); luz(-.50, 1.15, -2.83, 1.6, [.35 * D.fala, .8 * D.fala, 1.1 * D.fala]);
          a.expr = t < 3.4 ? 'triste' : t < 4.4 ? 'surpreso' : 'feliz'; a.olhaY = .10; a.olhaP = -.06; tela.modo = 2; tela.a = [1, .96, .9]; tela.k = em(10, 11, t); },
        cam: (C, k, t) => { const f = suave(em(3.0, 4.2, t)); return tremeTrem(pos(mist([-.08, 1.20, -2.66], [.02, 1.19, -2.60], suave(k)), mist([-.70, 1.12, -3.06], [-.80, 1.10, -3.14], f), { fov: 34, foco: { d: lerp(.52, 1.12, f), f: .9 } }), .4); } },
    ] });
  registra('creditos', { volta: 0, monta(C) { const { P } = C; palco.cx = P.x; palco.cz = P.z; P.oculto = true; ui.cred.innerHTML = `<div>${CREDITOS}</div>`; tema('titulo', 2); },
    planos: [{ dur: 46, ini(C) { marDeEstrelas(C, false, 9); }, faz(C, k, t) { tela.modo = 2; tela.a = [0, 0, .02]; tela.k = Math.max(1 - em(0, 2, t), em(44, 46, t)); C.dados.trem.vel = 9; const h = ui.cred.firstChild; if (h) h.style.transform = `translateY(${innerHeight - (innerHeight + h.offsetHeight) * em(0, 43, t)}px)`; }, cam: (C, k, t) => camTrem(t) }] });
  const camTrem = t => pos([-9.5 - 2 * sen(t * .05), 2.6 + .7 * sen(t * .07), -11 + 6 * sen(t * .045)], [3.4, 2.7, 1], { fov: 46 });

  Bus.on('final', q => { if (!G || (G.test && !G.forcaCena)) return; if (at) encerra(true); toca(q === 'voltar' ? 'final_voltar' : 'final_ficar'); });       // a escolha de p24_rei (historia.js)

  // ============================== sistemas ==============================
  let passa = false;
  Reg.sistema.push({ nome: 'cenas', ordem: 1,
    inicia(g) { G = g; R = g.R; E = new Ents(g); R.P.cn_fundo = R.prog(V_TELA, F_FUNDO); R.P.cn_tela = R.prog(V_TELA, F_TELA); montaUI(); },
    pronto() { R.ganchos.fx.push(pintaTela); if (typeof Interacao !== 'undefined' && Interacao.provedor) Interacao.provedor((g, P) => { const L = []; if (semPortal <= 0) for (const m of g.world.marcasPerto(P.x, P.z, 6, 'portal')) if (Math.abs(m.y - P.y) < 5) L.push({ rotulo: 'Atravessar', nome: nomeLugar(m), x: m.x + .5, y: m.y + 1.4, z: m.z + .5, raio: 4.5, prio: 2, usa: () => usaPortal(m) }); return L; }); },
    novo() { semPortal = 3; avisado = ''; if (conv.ar) { conv.ar = null; largaCenario(); } if (at && at.chave !== 'viagem') { calaLacos(.3); const a = at; at = null; limpaPalco(); palco.on = false; tela.k = 0; a.res(true); ui.r.classList.remove('on'); ui.r.hidden = true; } volta = null; conv.on = false; },
    controla(g) { return !!at || (conv.on && g.state === 'dialogo'); },
    atualiza(g, dt) { if (g.state === 'jogo' && g.ready && !at) vePortal(dt); },
    devagar(g) { if (g.ready) veChegada(); },
    tecla(g, k) { if (!at || g.state !== 'cena') return false; ui.vis = 3; if (k === 'Escape') { pula(); return true; } if (k === 'KeyE') ui.segura = true; return true; },
    soltaTecla(g, k) { if (k === 'KeyE') ui.segura = false; },
    camera(g, dt) {
      if (passa) return null; rel += dt; if (at) { if (g.state !== 'cena' && !g.tela && !(g.state === 'dialogo' && at.C.papo)) g.vai('cena'); botaoPular(dt); let v = null; if (at) try { v = quadro(dt); } catch (e) { console.error('cena ' + (at && at.chave), e); encerra(true); } if (v) { if (palco.on) palco.usado = true; return { roll: 0, ...v }; } }
      if (clar > 0) { clar -= dt; tela.modo = 2; tela.a = [.96, .98, 1]; tela.k = suave(clar / clarD); if (clar <= 0) tela.k = 0; }
      if (g.state === 'fim') return camDerrota(dt); morte.t = 0; if (conv.on && g.state === 'dialogo') { const v = camConversa(dt); if (v) return v; }
      if (volta && (g.state === 'jogo' || g.state === 'dialogo')) { volta.t += dt; if (volta.t >= volta.d) { volta = null; return null; } passa = true; const q = g.camera(dt); passa = false; return entre(volta.v, q, suave(volta.t / volta.d)); } return null; },
    ceu(g, S) { if (g.state === 'fim') { const k = em(0, 3, morte.t); S.sat = (S.sat ?? 1) * (1 - .62 * k); S.exp *= 1 - .22 * k; S.tom = mist(S.tom || [1, 1, 1], [.94, .95, 1.08], k); } },
    desenha(g, Rr, cam) { if (palco.on && typeof Clima !== 'undefined') for (const n in Clima.densidade) Clima.densidade[n] = 0;
      if (at || (palco.on && conv.ar)) escondeElenco(); if (at || palco.usado || Cenas.palco.externo) desenhaPalco(cam); if (conv.on && conv.heroiFala && !conv.ar && g.player.anim) { g.player.anim.falando = conv.t < conv.fala; g.player.anim.expr = conv.d.expr || g.player.anim.expr; } } });
  // Roda por último: troca o céu e os ganchos do render quando a câmera está no palco
  Reg.sistema.push({ nome: 'cenas-palco', ordem: 99,
    desenha(g, Rr) { palco.usado = false; const pl = at && at.def.planos[at.i]; if (pl && pl.neb !== undefined) g.sky.neblina = pl.neb; if (guarda) { Rr.ganchos.opaco = guarda; guarda = null; } if (!palco.on) return; iluminaPalco(g.sky); guarda = Rr.ganchos.opaco; Rr.ganchos.opaco = [pintaFundo]; },
    hud(g) { if (guarda) { g.R.ganchos.opaco = guarda; guarda = null; } while (ocultos.length) ocultos.pop().oculto = false; if (at ? at.chave !== 'viagem' : conv.ar || calado) calaMundo(palco.on); } });
  function botaoPular(dt) { ui.vis = Math.max(0, (ui.vis || 0) - dt); ui.r.classList.toggle('conversa', G.state === 'dialogo'); if (at.def.fixa || G.state === 'dialogo') { ui.pula.classList.remove('on'); return; } ui.k = clamp((ui.k || 0) + (ui.segura ? dt / .8 : -dt * 3), 0, 1); ui.pula.classList.toggle('on', ui.vis > 0 || ui.k > 0); ui.anel.style.strokeDashoffset = 100 - ui.k * 100; if (ui.k >= 1) { ui.segura = false; ui.k = 0; pula(); } }
  function anda(dt) { if (E.list.length) E.atualiza(dt); for (const a of palco.gente) { const v = a.anim.vel || 0; if (v && (a.anim.mov === 'anda' || a.anim.mov === 'corre')) a.andou = (a.andou || 0) + v * dt; } }
  // Adianta a cena em `s` segundos sem esperar (testes)
  function adianta(s) { for (let t = 0; t < s && at; t += .05) { rel += .05; quadro(.05); } }
  return { toca, viaja, pula, registra, bicho: (k, x, y, z, yaw, o, vivo) => { const e = E.cria(k, x, y, z, { yaw, ...(vivo ? {} : { est: 'voa' }), ...o }); if (e && !vivo) e.def = { ...e.def, ia: null }; return e; }, anda, trava: f => travas.push(f), get ativa() { return at ? at.chave : null; }, palco, tela, luzes: LUZ, limiar: enfeitaLimiar, animaLimiar, gente, objeto, limpa: limpaPalco, no: P0, pos, mira, entre, camTrem, mar: marDeEstrelas, ponto, roda, chapa, adianta, titulo: (...a) => { montaUI(); ui.r.hidden = false; ui.r.classList.add('on'); titulo(...a); }, creditos: CREDITOS, livre: livreAte, COR_CLASSE, get relogio() { return rel; }, _at: () => at };
})();
