// Isekai Sandbox — música e som. Tudo é sintetizado por código: os instrumentos são esculpidos amostra a amostra (oficina), a música é
// escrita em partitura de texto (TEMAS), a orquestra toca com antecedência e o próprio arquivo escuta o Bus e escolhe tema, ambiente e efeitos.
'use strict';
/* Para os outros módulos:
   G.snd.play(nome, { x, y, z, v, p, seg: ent })   efeito por nome (volume v, altura p). Nome desconhecido cai no mais parecido
   G.snd.laco(nome, { x, y, z, v, p }) → { muda({ v, p, x, y, z }), para(s) }   som contínuo (motor, fogo, magia segurada)
   G.snd.tema(nome | null, segundos)   força um tema (null devolve a escolha ao jogo) · G.snd.voz(texto, tom 0..1)   balbucio das falas
   G.snd.tenso(0..1, segundos)   pede tensão por um tempo · Sound.temas,
     Sound.efeitos: listas de nomes · Reg.som[nome] aceita efeitos novos: (oficina) => Float32Array */
const Sound = (() => {

// =====================================================================================================================
// 1. OFICINA — síntese em JavaScript puro. Função fechada em si: roda num worker (via toString) ou aqui mesmo, sem depender de nada de fora.
// =====================================================================================================================
const oficina = function () {
  const SR = 44100, PI = Math.PI, TAU = PI * 2, { sin: sen, cos, exp, min, max, abs, tanh, tan, floor, sqrt, pow } = Math, INST = {}, SOM = {};
  let sem = 1;
  const rnd = () => (sem = (Math.imul(sem, 1664525) + 1013904223) >>> 0) / 4294967296, rb = () => rnd() * 2 - 1, entre = (a, b) => a + rnd() * (b - a);
  const semente = s => { sem = 2166136261; for (const c of String(s)) sem = Math.imul(sem ^ c.charCodeAt(0), 16777619) >>> 0; rnd(); rnd(); };
  const N = s => max(1, Math.round(s * SR)), novo = s => new Float32Array(N(s)), hz = m => 440 * pow(2, (m - 69) / 12), cent = c => pow(2, c / 1200);

  // ---------- peças ----------
  // curva([t, v], [t, v]...) → f(t) em linha reta entre os pontos; aceita ir e voltar no tempo
  const curva = (...P) => { let i = 0; const u = P.length - 1; return t => { if (t < P[i][0]) i = 0; while (i < u && t >= P[i + 1][0]) i++;
    const a = P[i]; if (i === u || t <= a[0]) return a[1]; const b = P[i + 1]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }; };
  const cai = (t60, atq = .002) => t => (t < atq ? t / atq : 1) * exp(-6.908 * max(0, t - atq) / t60);     // ataque reto e queda exponencial
  const molda = (b, f) => { for (let i = 0; i < b.length; i++) b[i] *= f(i / SR); return b; };
  const soma = (d, s, g = 1, t = 0) => { const o = N(t) - (t ? 0 : 1), n = min(s.length, d.length - o); for (let i = 0; i < n; i++) d[i + o] += s[i] * g;
    return d; };
  const satura = (b, k) => { const q = 1 / tanh(k); for (let i = 0; i < b.length; i++) b[i] = tanh(b[i] * k) * q; return b; };
  const pico = b => { let p = 0; for (let i = 0; i < b.length; i++) p = max(p, abs(b[i])); return p; };
  const borda = (b, a = .002, c = .012) => { const n = min(N(a), b.length), m = min(N(c), b.length), u = b.length - 1;
    for (let i = 0; i < n; i++) b[i] *= i / n;
    for (let i = 0; i < m; i++) b[u - i] *= i / m; return b; };
  // Filtro de estado variável. tipo: lp | hp | bp (ganho 1 no centro) | pk (realce g). f pode ser função do tempo
  const filtra = (b, tipo, f, q = .707, g = 1) => {
    const k = 1 / q, T = { lp: 0, bp: 1, hp: 2, pk: 3 }[tipo], F = typeof f === 'function'; let z1 = 0, z2 = 0, a1, a2, a3;
    const liga = fr => { const w = tan(PI * min(max(fr, 10), SR * .45) / SR); a1 = 1 / (1 + w * (w + k)); a2 = w * a1; a3 = w * a2; }; liga(F ? f(0) : f);
    for (let i = 0; i < b.length; i++) { if (F && !(i & 15)) liga(f(i / SR)); const x = b[i], v3 = x - z2, v1 = a1 * z1 + a2 * v3,
      v2 = z2 + a2 * z1 + a3 * v3;
      z1 = 2 * v1 - z1; z2 = 2 * v2 - z2; b[i] = T === 0 ? v2 : T === 1 ? k * v1 : T === 2 ? x - k * v1 - v2 : x + (g - 1) * k * v1; } return b; };
  const chia = (s, cor) => { const b = novo(s); if (!cor) { for (let i = 0; i < b.length; i++) b[i] = rb(); return b; }
    if (cor === 'marrom') { let y = 0; for (let i = 0; i < b.length; i++) { y = (y + rb() * .06) * .997; b[i] = y * 1.6; } return b; }
    let p0 = 0, p1 = 0, p2 = 0; for (let i = 0; i < b.length; i++) { const w = rb(); p0 = .99765 * p0 + w * .099046; p1 = .963 * p1 + w * .2965164;
      p2 = .57 * p2 + w * 1.0526913;
      b[i] = (p0 + p1 + p2 + w * .1848) * .24; } return b; };
  // Oscilador sem serrilhado (polyBLEP). fq(t) em Hz, lida a cada 16 amostras. forma: serra | pulso | sen | tri
  const osc = (b, forma, fq, amp = 1, fase = rnd(), larg = .5) => {
    const T = { serra: 0, pulso: 1, sen: 2, tri: 3 }[forma], F = typeof fq === 'function' ? fq : () => fq, A = typeof amp === 'function' ? amp : null;
      let p = fase, d = F(0) / SR, dd = 0, a = A ? A(0) : amp, da = 0;
    const blep = (t, h) => t < h ? (t /= h, t + t - t * t - 1) : t > 1 - h ? (t = (t - 1) / h, t * t + t + t + 1) : 0;
    for (let i = 0; i < b.length; i++) { if (!(i & 15)) { const t = (i + 16) / SR; dd = (F(t) / SR - d) / 16; if (A) da = (A(t) - a) / 16; } d += dd;
      a += da; p += d; if (p >= 1) p -= floor(p);
      b[i] += a * (T === 0 ? 2 * p - 1 - blep(p, d) : T === 1 ? (p < larg ? 1 : -1) + blep(p, d) - blep((p - larg + 1) % 1, d) : T === 2 ? sen(TAU * p)
        : 4 * abs(p - .5) - 1); } return b; };
  // Soma de harmônicos presos à mesma fase: H = [amplitudes], com desvio opcional (corpo do sopro, órgão)
  const harm = (b, fq, H, amp = 1, fase = 0) => { const F = typeof fq === 'function' ? fq : () => fq, A = typeof amp === 'function' ? amp : () => amp;
    let p = fase, d = F(0) / SR, dd = 0, a = A(0), da = 0;
    const L = H.map((h, i) => [h, i + 1]).filter(q => q[0] && q[1] * F(0) < SR * .42);
    for (let i = 0; i < b.length; i++) { if (!(i & 15)) { const t = (i + 16) / SR; dd = (F(t) / SR - d) / 16; da = (A(t) - a) / 16; } d += dd; a += da;
      p += d; const w = TAU * p; let y = 0; for (let k = 0; k < L.length; k++) y += L[k][0] * sen(w * L[k][1]);
      b[i] += a * y; } return b; };
  // Modos: senoides que morrem sozinhas (sinos, peles, madeira, metal). L = [[Hz, amplitude, t60], ...]
  const modos = (b, L, t0 = 0) => { const o = N(t0) - 1; for (const [f, a, t] of L) { if (f > SR * .45) continue;
    const w = TAU * f / SR, r = pow(10, -3 / (t * SR)), c = 2 * r * cos(w), q = r * r, n = min(b.length - o, N(t * 1.35)); let y1 = a * r * sen(w), y2 = 0;
    for (let i = 1; i < n; i++) { b[i + o] += y1; const y = c * y1 - q * y2; y2 = y1; y1 = y; } } return b; };
  // Corda dedilhada (Karplus-Strong afinado). bri 0..1 brilho que sobra a cada volta, pos ponto do toque, dureza 0..1 do ataque, sr: taxa
  const corda = (f, dur, { t60 = 3, bri = .6, pos = .18, dureza = .6, ruido = .12, dobra = 0, sr = SR, zumbe = 0 } = {}) => {
    const n = Math.round(dur * sr), b = new Float32Array(n), s = .5 - bri * .46, P = sr / f, D = P - s + P * Math.atan(.0008 * sr / TAU / f) / TAU,
      M = max(2, floor(D - .15)), fr = D - M, c = (1 - fr) / (1 + fr), g = pow(10, -3 / (f * t60)), L = new Float32Array(M), k = max(1, pos * M);
    let lp = 0, v = 0; const cs = min(1, .06 + dureza * dureza * .94) ; for (let i = 0; i < M; i++) { const x = (i < k ? 1 / k : -1 / (M - k)) * M * .22 *
      (i < k ? 1 : 1) + rb() * ruido * 2; lp += (x - lp) * cs; L[i] = lp; }
    for (let i = 0; i < M; i++) v += L[i]; v /= M; for (let i = 0; i < M; i++) L[i] -= v;
    let j = 0, u = 0, ax = 0, ay = 0, dc = 0; for (let i = 0; i < n; i++) { const x = L[j]; let y = (1 - s) * x + s * u; u = x;
      const cc = dobra ? c + dobra * exp(-i / sr / .06) : c, z = cc * y + ax - cc * ay; ax = y; ay = z; let w = z * g;
      if (zumbe) { const q = w > .12 ? .12 + (w - .12) * (1 - zumbe) : w; w = q; }
      dc += (w - dc) * .0008; L[j] = w - dc; b[i] = x; j = j + 1 === M ? 0 : j + 1; } return b; };
  // Vogais: [Hz, dB, largura] das cinco ressonâncias da voz
  const VOG = { a: [[800, 0, 80], [1150, -6, 90], [2900, -24, 120], [3900, -22, 130], [4950, -46, 140]], o: [[450, 0, 70], [800, -9, 80], [2830, -22, 100],
    [3800, -24, 130], [4950, -50, 135]],
    e: [[400, 0, 60], [2000, -13, 100], [2800, -12, 120], [3600, -24, 150], [4950, -44, 200]], i: [[300, 0, 60], [2300, -10, 90], [3000, -12, 100], [3900,
      -20, 120], [4950, -34, 120]],
    u: [[325, 0, 50], [700, -14, 60], [2700, -32, 170], [3800, -34, 180], [4950, -50, 200]], O: [[400, 0, 40], [750, -9, 80], [2400, -20, 100], [2600, -20,
      120], [2900, -34, 120]],
    U: [[350, 0, 40], [600, -14, 80], [2400, -28, 100], [2675, -28, 120], [2950, -34, 120]], A: [[650, 0, 80], [1080, -5, 90], [2650, -9, 120], [2900, -10,
      130], [3250, -20, 140]] };
  const vogal = (b, v, largo = 1, esc = 1) => { const s = new Float32Array(b.length); for (const [f, d, w] of VOG[v]) { const c = Float32Array.from(b);
    filtra(c, 'bp', f * esc, f / (w * largo)); soma(s, c, pow(10, d / 20)); } return s; };
  // Naipe: várias vozes desafinadas espalhadas no estéreo
  const naipe = (f, dur, { n = 7, forma = 'serra', larg = .5, desaf = 16, vib = [4.8, 6.1], prof = 9, abre = .85, entra = 12, tVib = .35, atraso = .04 }) => {
    const C = [novo(dur), novo(dur)]; for (let i = 0; i < n; i++) { const v = novo(dur), c = n > 1 ? (i / (n - 1) - .5) * desaf + rb() * desaf * .18 : 0,
      w = entre(vib[0], vib[1]), h = prof * entre(.6, 1.3), ph = rnd() * TAU, at = rnd() * atraso, dr = entre(.2, .7), dp = rnd() * TAU;
      osc(v, forma, t => f * cent(c + h * min(1, t / tVib) * sen(TAU * w * t + ph) - entra * exp(-t / .045)), t => t < at ? 0 : min(1,
        (t - at) / .03) * (1 + .16 * sen(TAU * dr * t + dp)), rnd(), larg);
      const p = n > 1 ? ((i * 3 % n) / (n - 1) * 2 - 1) * abre : 0; soma(C[0], v, cos((p + 1) * PI / 4) / sqrt(n));
        soma(C[1], v, sen((p + 1) * PI / 4) / sqrt(n)); } return C; };
  const cada = (C, f) => { for (let i = 0; i < C.length; i++) C[i] = f(C[i], i) || C[i]; return C; };
  // Emenda do laço: o fim se funde com o trecho antes do início. coer: ondas em fase (mistura reta) em vez de soltas (potência igual)
  const laco = (C, ini, fim, xf, coer) => { const a = N(ini), z = N(fim), x = min(N(xf), a); C = C.map(b => { const s = b.slice(0, z + 64);
    for (let i = 0; i < x; i++) { const k = i / x, p = coer ? 1 - k : cos(k * PI / 2), q = coer ? k : sen(k * PI / 2);
    s[z - x + i] = b[z - x + i] * p + b[a - x + i] * q; } for (let i = 0; i < 64; i++) s[z + i] = b[a + i]; return s; });
      return { c: C, ini: a / SR, fim: z / SR }; };
  // Volume percebido: realça a presença, corta o grave, mede a janela mais forte e leva todas as amostras à mesma altura
  const nivel = (C, jan = .2, de = 0, ate = 9e9) => { let s2 = 0, m = 0, k = 0, n = 0; const w = N(jan), a0 = N(de), a1 = min(C[0].length, N(ate));
    const E = new Float64Array(floor((a1 - a0) / 256) + 1); for (const b of C) { let h = 0, x1 = 0, l = 0; for (let i = a0; i < a1; i++) { const x = b[i];
    h = .985 * (h + x - x1); x1 = x; l += (h - l) * .2; const y = h + (h - l) * .55; E[(i - a0) >> 8] += y * y; } }
    const q = max(1, Math.round(w / 256)); for (let i = 0; i < E.length; i++) { s2 += E[i]; if (i >= q) s2 -= E[i - q];
      if (i >= min(q, E.length) - 1) m = max(m, s2); } return sqrt(m / (min(q, E.length) * 256 * C.length)); };
  const ajusta = (S, alvo, jan, de, ate) => { const g = alvo / max(1e-6, nivel(S.c, jan, de, ate));
    for (const b of S.c) for (let i = 0; i < b.length; i++) b[i] *= g; return S; };
  // Metade da taxa para o que não tem agudos: metade da memória
  const meia = S => ({ ...S, sr: SR / 2, c: S.c.map(b => { filtra(b, 'lp', 8200, .54); filtra(b, 'lp', 8200, 1.3); const h = new Float32Array(b.length >> 1);
    for (let i = 0; i < h.length; i++) h[i] = b[i * 2]; return h; }) });

  // ---------- instrumentos ----------
  // z: [grave, agudo, passo] em semitons (uma amostra a cada passo) · t: sus (laço, segura) | ped (dedilhado, morre só) | perc (sem altura)
  // atk, rel: ataque e soltura da nota em s · lig: solista que liga as notas · deixa: não abafa no fim da nota
  const inst = (nome, z, t, o, faz) => { INST[nome] = { z, t, atk: .004, rel: .2, ...o, faz }; };
  const perc = (nome, faz, o) => inst(nome, null, 'perc', { rel: .1, ...o }, faz);

  // cordas de arco
  const corpoArco = (b, f, br) => { filtra(b, 'hp', f * .72, .6); filtra(b, 'pk', 290, 1.4, 1.35); filtra(b, 'pk', 480, 1.2, 1.5);
    filtra(b, 'pk', 1150, 1.1, 1.3); filtra(b, 'pk', 2700, 1.3, 1.35); filtra(b, 'lp', t => br * (.45 + .55 * min(1, t / .16)), .6);
    filtra(b, 'lp', 11000, .55); };
  const arco = (b, f, g) => { const r = filtra(filtra(chia(b.length / SR), 'bp', min(5200, 1900 + f), .8), 'hp', 900);
    molda(r, t => .5 + .9 * exp(-t / .05)); soma(b, r, g); };
  inst('cordas', [36, 96, 6], 'sus', { atk: .12, rel: .34 }, f => { const C = naipe(f, 3.05, { n: 9, desaf: 19, prof: 8, entra: 9 });
    cada(C, b => { corpoArco(b, f, 2500 + f * 3.2); arco(b, f, .035); }); return laco(C, 1, 3, .9); });
  inst('cordas_s', [36, 90, 6], 'ped', { rel: .07 }, f => { const C = naipe(f, .55, { n: 6, desaf: 15, prof: 0, entra: 26, atraso: .012 });
    cada(C, b => { corpoArco(b, f, 3600 + f * 3.4); arco(b, f, .13); molda(b, t => min(1, t / .012) * exp(-t / .11)); }); return { c: C }; });
  inst('tremolo', [40, 88, 8], 'sus', { atk: .12, rel: .3 }, f => { const C = naipe(f, 2.55, { n: 7, desaf: 18, prof: 0 });
    cada(C, (b, i) => { corpoArco(b, f, 2600 + f * 3); arco(b, f, .06); const p = i * .4; molda(b, t => { const q = (t * 12 + p) % 1;
    return .35 + .65 * exp(-q * 2.6) * min(1, q * 12); }); }); return laco(C, 1, 2.5, .5); });
  inst('violino', [55, 100, 5], 'sus', { atk: .06, rel: .16, lig: 1 }, f => { const b = novo(3.2), vb = 5.5, fq = t => f * cent(-22 * exp(-t / .04) + 21 *
    min(1, max(0, t - .22) / .5) * sen(TAU * vb * t)); osc(b, 'serra', fq, t => 1 + .1 * min(1, max(0, t - .2) / .5) * sen(TAU * vb * t + .6), .1);
    osc(b, 'serra', t => fq(t) * cent(5), .3, .6);
    corpoArco(b, f, 3600 + f * 2.6); arco(b, f, .045); filtra(b, 'pk', 3100, 2, 1.5); return laco([b], 1.2, 1.2 + 10 / vb, .36, 1); });
  inst('celo', [33, 70, 6], 'sus', { atk: .07, rel: .22, lig: 1 }, f => { const b = novo(3.4), vb = 5, fq = t => f * cent(-20 * exp(-t / .05) + 16 * min(1,
    max(0, t - .3) / .6) * sen(TAU * vb * t)); osc(b, 'serra', fq, 1, .1); osc(b, 'serra', t => fq(t) * cent(-6), .35, .4);
    filtra(b, 'hp', f * .7, .6); filtra(b, 'pk', 220, 1.2, 1.5); filtra(b, 'pk', 560, 1.3, 1.4); filtra(b, 'pk', 1500, 1.4, 1.35);
      filtra(b, 'lp', 2200 + f * 3.4, .6); filtra(b, 'lp', 7600, .6); arco(b, f, .04); return laco([b], 1.2, 3.2, .4, 1); });
  inst('pizz', [36, 90, 6], 'ped', { deixa: 1, rel: .1 }, f => { const b = corda(f, .9, { t60: .55, bri: .3, pos: .3, dureza: .42, ruido: .1 });
    modos(b, [[210, .12, .09], [430, .08, .06]]); filtra(b, 'lp', 6500, .6); molda(b, t => exp(-t / .3)); return { c: [borda(b, .001, .1)] }; });

  // dedilhados
  const estala = (b, f, g, t = .02, q = 1.4) => soma(b, molda(filtra(chia(t * 3), 'bp', f, q), cai(t, .0006)), g);
  inst('harpa', [36, 98, 6], 'ped', { deixa: 1, rel: .5 }, f => { const b = corda(f, max(1.3, 3.4 - f / 500), { t60: 3.6 - min(2, f / 700), bri: .56,
    pos: .33, dureza: .44, ruido: .04 }); modos(b, [[f * 2.003, .05, .9]]); estala(b, 1100, .06, .015); estala(b, 5200, .03, .008);
    filtra(b, 'lp', 9000, .55); return { c: [borda(b, .0015, .2)] }; });
  inst('violao', [40, 88, 5], 'ped', { rel: .16 }, f => { const b = corda(f, max(1.4, 3 - f / 500), { t60: 2.6, bri: .54, pos: .2, dureza: .54,
    ruido: .06 }); modos(b, [[104, .16, .16], [212, .1, .1], [395, .05, .07]]); estala(b, 2100, .1, .012); filtra(b, 'pk', 2400, 1.2, 1.25);
    estala(b, 5600, .03, .006); filtra(b, 'lp', 8800, .55); return { c: [borda(b, .001, .2)] }; });
  inst('aco', [40, 88, 5], 'ped', { rel: .14 }, f => { const b = corda(f, max(1.4, 3 - f / 600), { t60: 3.2, bri: .72, pos: .14, dureza: .8, ruido: .06 });
    soma(b, corda(f * 1.0016, b.length / SR, { t60: 3, bri: .72, pos: .2, dureza: .8 }), .6); modos(b, [[108, .12, .14], [220, .08, .09]]);
    estala(b, 3400, .14, .01); filtra(b, 'hp', 90); filtra(b, 'lp', 8200, .6); return { c: [borda(b, .001, .2)] }; });
  inst('koto', [43, 96, 5], 'ped', { deixa: 1, rel: .5 }, f => { const b = corda(f, max(1.3, 3.2 - f / 600), { t60: 3, bri: .7, pos: .09, dureza: .85,
    ruido: .05, dobra: .1 }); modos(b, [[230, .13, .1], [410, .11, .08], [760, .06, .05]]); estala(b, 3000, .22, .012); filtra(b, 'pk', 1400, 1, 1.35);
    filtra(b, 'hp', 120); return { c: [borda(b, .0008, .25)] }; });
  inst('shamisen', [43, 88, 5], 'ped', { deixa: 1, rel: .14 }, f => { const b = corda(f, 1.1, { t60: 1.1, bri: .74, pos: .07, dureza: 1, ruido: .12,
    zumbe: .5, dobra: .16 }); molda(b, t => exp(-t / .32)); modos(b, [[290, .3, .05], [520, .26, .045], [870, .16, .03]]); estala(b, 2300, .5, .011, .9);
    satura(b, 1.6); filtra(b, 'pk', 1700, 1.2, 1.7); filtra(b, 'hp', 170); return { c: [borda(b, .0006, .12)] }; });
  inst('alaude', [40, 86, 5], 'ped', { deixa: 1, rel: .2 }, f => { const b = corda(f, 1.8, { t60: 1.7, bri: .52, pos: .16, dureza: .7, ruido: .08,
    dobra: .07 }); soma(b, corda(f * 1.0024, 1.8, { t60: 1.6, bri: .5, pos: .2, dureza: .65 }), .8); modos(b, [[165, .2, .13], [330, .12, .09], [610, .06,
    .05]]); estala(b, 1900, .3, .012); filtra(b, 'lp', 8000, .6); return { c: [borda(b, .0008, .2)] }; });
  inst('cravo', [40, 94, 6], 'ped', { rel: .1 }, f => { const b = corda(f, 1.9, { t60: 2.4, bri: .88, pos: .1, dureza: 1, ruido: .03 });
    soma(b, corda(f * 2.002, 1.9, { t60: 1.6, bri: .88, pos: .13, dureza: 1, ruido: .03 }), .4); estala(b, 3800, .2, .008); filtra(b, 'hp', 220, .6);
    filtra(b, 'lp', 9000, .6); return { c: [borda(b, .0006, .2)] }; });

  // piano: parciais levemente inarmônicos, cada um com queda dupla, três cordas quase iguais e o martelo
  const piano = (f, mole) => { const dur = min(4.6, 1.1 + 620 / (f + 90)), C = [novo(dur), novo(dur)], B = .00032 * pow(f / 261, 1.15) + 6e-5,
    corte = mole ? 1200 + f * 1.4 : 3500 + f * 2.4, M = min(mole ? 18 : 42, floor(13500 / f));
    for (let n = 1; n <= M; n++) { const fn = n * f * sqrt(1 + B * n * n), a = pow(n, -.62) * (abs(sen(PI * n / 7.7)) + .06) * (exp(-fn / corte) + (mole
      ? .004 : .012) * exp(-fn / 6000)) * (n === 1 && f < 90 ? .6 : 1), t = (9.5 / (1 + f / 210)) / (1 + n * .16) + .12; if (a < 2e-4) continue;
      for (let c = 0; c < 2; c++) { const k = 1 + rb() * .16, d = (c ? 1 : -1) * .22; modos(C[c], [[fn * cent(d), a * k * .62, t * .4], [fn * cent(-d * 2.2),
        a * k * .38, t * 1.5]]); } }
    cada(C, b => { const m = molda(filtra(chia(.09), 'lp', mole ? 420 : 900, .7), cai(.05, .001)); soma(b, m, mole ? .5 : .3);
      modos(b, [[88, mole ? .1 : .07, .09], [172, .05, .06]]); molda(b, t => min(1, t / (mole ? .004 : .0012))); borda(b, 0, .25); }); return { c: C }; };
  inst('piano', [28, 100, 6], 'ped', { rel: .22 }, f => piano(f, 0));
  inst('feltro', [34, 94, 6], 'ped', { rel: .3 }, f => piano(f, 1));

  // sopros
  const sopro = (f, dur, { H, ar, arQ = 3, arF = 1, vb = 5, vc = 7, va = .1, tv = .35, desliza = 30, td = .05, chiado = .42, corte = 9500 }) => {
    const b = novo(dur), at = t => min(1, max(0, t - tv) / .5);
    harm(b, t => f * cent(-desliza * exp(-t / td) + vc * at(t) * sen(TAU * vb * t)), H, t => (1 - exp(-t / .028)) * (1 + va * at(t) * sen(TAU * vb * t +
      .5)));
    const r = chia(dur), r2 = chia(dur, 'rosa'); filtra(r, 'bp', f * arF, arQ); soma(b, molda(r, t => (1 + 1.4 * exp(-t / .05)) * (1 + va * 1.6 * at(t) *
      sen(TAU * vb * t))), ar); filtra(r2, 'hp', max(1200, f * 1.5), .6); soma(b, molda(r2, t => .5 + 2.2 * exp(-t / .03)), ar * chiado);
      filtra(b, 'lp', corte, .6); return b; };
  const lacoVib = (b, vb, n, ini = 1.05) => laco([b], ini, ini + n / vb, .4, 1);
  inst('flauta', [58, 98, 5], 'sus', { atk: .035, rel: .12, lig: 1 }, f => lacoVib(sopro(f, 2.95, { H: f < 500 ? [1, .52, .26, .1, .05, .03] : f < 900 ? [1,
    .3, .12, .05, .02] : [1, .16, .05, .02], ar: .16, vb: 5.2, vc: 8, va: .12, corte: 11000 }), 5.2, 9));
  inst('shaku', [53, 90, 5], 'sus', { atk: .03, rel: .2, lig: 1 }, f => lacoVib(sopro(f, 3.2, { H: [1, .42, .3, .07, .05, .02], ar: .5, arQ: 2.2, vb: 4.4,
    vc: 19, va: .2, tv: .45, desliza: 95, td: .07, chiado: .6, corte: 9000 }), 4.4, 8, 1.2));
  inst('ney', [55, 88, 5], 'sus', { atk: .04, rel: .16, lig: 1 }, f => lacoVib(sopro(f, 3.1, { H: [.75, 1, .38, .3, .1, .07, .03], ar: .42, arQ: 1.8, arF: 2,
    vb: 4.8, vc: 15, va: .14, tv: .35, desliza: 70, chiado: .6, corte: 8500 }), 4.8, 8, 1.2));
  inst('clarineta', [48, 90, 5], 'sus', { atk: .03, rel: .1, lig: 1 }, f => lacoVib(sopro(f, 2.9, { H: [1, .05, .52, .05, .28, .06, .16, .04, .08, .03, .04],
    ar: .05, vb: 4.8, vc: 4, va: .05, desliza: 14, chiado: .2, corte: 1700 + f * 2.4 }), 4.8, 8));
  inst('assobio', [64, 98, 6], 'sus', { atk: .03, rel: .1, lig: 1 }, f => lacoVib(sopro(f, 2.9, { H: [1, .03, .015], ar: .2, arQ: 6, vb: 5.6, vc: 24, va: .1,
    tv: .2, desliza: 120, td: .045, chiado: .12, corte: 7000 }), 5.6, 9));
  inst('acordeao', [48, 92, 6], 'sus', { atk: .03, rel: .07 }, f => { const C = [novo(2.4), novo(2.4)]; for (const [d, l, r] of [[0, .8, .8], [11, 1, .3],
    [-9, .3, 1]]) { const v = osc(novo(2.4), 'pulso', f * cent(d), t => 1 - exp(-t / .03), rnd(), .32); soma(C[0], v, l); soma(C[1], v, r); }
    cada(C, b => { filtra(b, 'hp', 180, .6); filtra(b, 'pk', 900, 1, 1.5); filtra(b, 'pk', 2300, 1.4, 1.3); filtra(b, 'lp', 5200 + f, .6); });
      return laco(C, .9, 2.3, .6); });

  // metais e órgão
  const metal = (f, dur, { n, corte, abre, desaf = 9, atk = .05, fim = .72 }) => { const C = naipe(f, dur, { n, desaf, prof: 4, vib: [4.6, 5.4], entra: 28,
    abre: .6, atraso: .02 });
    return cada(C, b => { filtra(b, 'lp', t => corte * (.28 + abre * (t < atk * 2 ? t / (atk * 2) : fim + (1 - fim) * exp(-(t - atk * 2) / .25))), .85);
      filtra(b, 'hp', f * .6, .6); }); };
  inst('trompa', [38, 82, 6], 'sus', { atk: .07, rel: .22 }, f => { const C = metal(f, 2.75, { n: 4, corte: 700 + f * 2.2, abre: .8, atk: .07 });
    cada(C, b => { filtra(b, 'pk', 460, 1.3, 1.5); filtra(b, 'lp', 4600, .6); }); return laco(C, .9, 2.7, .7); });
  inst('metais', [40, 88, 6], 'sus', { atk: .03, rel: .14 }, f => { const C = metal(f, 2.6, { n: 5, corte: 2300 + f * 4, abre: 1, atk: .035, fim: .6 });
    cada(C, b => { filtra(b, 'pk', 1250, 1.2, 1.5); filtra(b, 'pk', 2500, 1.6, 1.35); filtra(b, 'lp', 10000, .6); }); return laco(C, .9, 2.55, .7); });
  inst('orgao', [36, 90, 6], 'sus', { atk: .03, rel: .35 }, f => { const C = [novo(2.5), novo(2.5)]; for (let i = 0; i < 2; i++) {
    harm(C[i], f * cent(i ? 2 : -2), [1, .8, .42, .6, .1, .3, .05, .34, 0, .06, 0, .12, 0, 0, 0, .1], t => 1 - exp(-t / .04));
    harm(C[i], f * .5 * cent(i ? -3 : 3), [.7, 0, .12], t => 1 - exp(-t / .06)); arco(C[i], f, .02); } return laco(C, .9, 2.4, .7); });

  // vozes sintéticas
  const coral = (f, dur, v, { n, prof = 16, largo = 1.7, esc = 1, ar = .05 }) => { const C = naipe(f, dur, { n, desaf: 24, prof, vib: [4.7, 5.8], entra: 45,
    tVib: .5, atraso: .06 }); return cada(C, b => { filtra(b, 'lp', 1500 + f * 2, .5); soma(b, filtra(chia(dur, 'rosa'), 'hp', 2600), ar * 1.6);
    const s = vogal(b, v, largo, esc); soma(s, b, .1); filtra(s, 'hp', f * .7, .6); return s; }); };
  inst('coro', [52, 90, 5], 'sus', { atk: .16, rel: .4 }, f => laco(coral(f, 3.25, 'a', { n: 8, largo: f > 500 ? 2.6 : 1.9 }), 1.1, 3.2, .95));
  inst('coro_o', [52, 88, 6], 'sus', { atk: .22, rel: .5 }, f => laco(coral(f, 3.25, 'o', { n: 8, largo: 2.4, ar: .03 }), 1.1, 3.2, .95));
  inst('coro_g', [33, 66, 6], 'sus', { atk: .18, rel: .5 }, f => laco(coral(f, 3.25, 'O', { n: 9, prof: 11, largo: 1.6, ar: .05 }), 1.1, 3.2, .95));
  inst('soprano', [57, 90, 5], 'sus', { atk: .09, rel: .28, lig: 1 }, f => { const b = novo(3.4), vb = 5.4;
    osc(b, 'serra', t => f * cent(-50 * exp(-t / .06) + 26 * min(1, max(0, t - .25) / .6) * sen(TAU * vb * t)), t => 1 - exp(-t / .06));
    filtra(b, 'lp', 1300 + f * 1.6, .5); const s = vogal(b, 'a', f > 500 ? 3 : 2.2); soma(s, b, .12); soma(s, filtra(chia(3.4), 'bp', 2600, .8), .006);
    return lacoVib(s, vb, 10, 1.3); });

  // sinos e lâminas
  inst('celesta', [55, 103, 6], 'ped', { deixa: 1, rel: .5 }, f => { const b = novo(max(1, 2.4 - f / 1500)); modos(b, [[f, 1, 1.9], [f * 1.002, .3, 2.6],
    [f * 3.98, .2, .35], [f * 10.1, .05, .06]]); estala(b, 1300, .1, .012); estala(b, 6200, .05, .008); return { c: [borda(b, .0012, .2)] }; });
  inst('caixinha', [60, 100, 6], 'ped', { deixa: 1, rel: .5 }, f => { const b = novo(2.1); modos(b, [[f, 1, 1.9], [f * 2.01, .16, .7], [f * 5.8, .2, .32],
    [f * 11.4, .05, .08]]); estala(b, 4200, .2, .007); return { c: [borda(b, .0006, .3)] }; });
  inst('glock', [72, 108, 6], 'ped', { deixa: 1, rel: .6 }, f => { const b = novo(2); modos(b, [[f, 1, 2.4], [f * 2.756, .26, .8], [f * 5.404, .12, .3],
    [f * 8.93, .05, .1]]); estala(b, 5200, .15, .006); return { c: [borda(b, .0006, .3)] }; });
  inst('tubo', [48, 84, 6], 'ped', { deixa: 1, rel: 1 }, f => { const b = novo(4.2); modos(b, [[f, .5, 4.2], [f * 2, 1, 3.4], [f * 2.003, .4, 4], [f * 2.99,
    .62, 2.2], [f * 4.17, .4, 1.4], [f * 5.56, .24, .9], [f * 7.14, .12, .5]]); estala(b, 1700, .3, .02); return { c: [borda(b, .001, .6)] }; });
  inst('marimba', [45, 96, 6], 'ped', { deixa: 1, rel: .2 }, f => { const b = novo(1.1); modos(b, [[f, 1, .75 - min(.4, f / 3000)], [f * 3.93, .24, .16],
    [f * 9.2, .07, .05]]); estala(b, 700, .3, .018); return { c: [borda(b, .0012, .15)] }; });
  inst('vidro', [48, 96, 8], 'sus', { atk: .5, rel: .9 }, f => { const C = [novo(4.1), novo(4.1)]; cada(C, (b, i) => { for (const [k, a] of [[1, 1], [2, .4],
    [3, .22], [4.02, .1], [6.03, .05]]) for (const d of [-5, 6]) { const w = entre(.2, .7), p = rnd() * TAU; osc(b, 'sen', f * k * cent(d + (i ? 2 : -2)),
    t => a * .5 * (1 + .45 * sen(TAU * w * t + p))); } }); return laco(C, 1.5, 4, 1.4); });

  // baixos, sintetizadores e guitarra
  inst('baixo', [28, 60, 6], 'ped', { rel: .09, meia: 1 }, f => { const b = corda(f, 1.9, { t60: 2.2, bri: .3, pos: .24, dureza: .4, ruido: .05 });
    osc(b, 'sen', f, cai(1.6, .008), 0); estala(b, 900, .3, .02, .8); filtra(b, 'lp', 1500, .7); satura(b, 1.3); return { c: [borda(b, .002, .2)] }; });
  inst('contrabaixo', [28, 60, 6], 'ped', { rel: .12, meia: 1 }, f => { const b = corda(f, 1.5, { t60: 1.1, bri: .2, pos: .33, dureza: .3, ruido: .06 });
    osc(b, 'sen', t => f * (1 + .01 * exp(-t / .04)), cai(.95, .006), 0); modos(b, [[98, .2, .1], [190, .1, .06]]); filtra(b, 'lp', 1100, .7);
    return { c: [borda(b, .002, .2)] }; });
  inst('sub', [26, 58, 8], 'sus', { atk: .02, rel: .1, meia: 1 }, f => { const b = harm(novo(1.9), f, [1, .32, .16, .05], t => 1 - exp(-t / .012)),
    n = Math.round(f); return laco([satura(b, 1.4)], .8, .8 + n / f, .3, 1); });
  inst('baixo_syn', [28, 64, 6], 'ped', { rel: .05 }, f => { const b = osc(novo(1), 'serra', f, .7, 0); osc(b, 'serra', f * cent(9), .5, .3);
    osc(b, 'pulso', f * .5, .4, 0); filtra(b, 'lp', t => 160 + f * 2 + 1900 * exp(-t / .11), 1.9); satura(b, 1.7); molda(b, t => .35 + .65 * exp(-t / .3));
    return { c: [borda(b, .002, .15)] }; });
  inst('pad', [40, 88, 6], 'sus', { atk: .4, rel: .8 }, f => { const C = naipe(f, 4.1, { n: 6, desaf: 26, prof: 3, vib: [.2, .6], entra: 0, abre: 1 });
    soma(C[0], osc(novo(4.1), 'pulso', f * .5, .22, 0, .4)); soma(C[1], osc(novo(4.1), 'pulso', f * .5, .22, .2, .4));
    cada(C, (b, i) => { filtra(b, 'lp', t => (700 + f * 1.3) * (1 + .4 * sen(TAU * .25 * t + i)), .8); filtra(b, 'hp', 40); }); return laco(C, 1.4, 4, 1.3);
    });
  inst('serra', [40, 96, 6], 'ped', { rel: .12 }, f => { const C = naipe(f, .9, { n: 4, desaf: 18, prof: 0, entra: 0, abre: .8, atraso: 0 });
    cada(C, b => { filtra(b, 'lp', t => 500 + f + 4200 * exp(-t / .07), 1.6); molda(b, t => exp(-t / .22)); borda(b, .001, .1); }); return { c: C }; });
  inst('lead', [55, 96, 5], 'sus', { atk: .02, rel: .16, lig: 1 }, f => { const C = [novo(2.9), novo(2.9)], vb = 5.3;
    cada(C, (b, i) => { for (const d of [-8, 0, 7]) osc(b, d ? 'serra' : 'pulso', t => f * cent(d + (i ? 2 : -2) + 13 * min(1, max(0,
    t - .25) / .4) * sen(TAU * vb * t)), .5, rnd(), .42); filtra(b, 'lp', t => 1500 + f * 2.2 + 2600 * exp(-t / .12), 1.1); filtra(b, 'hp', 60); });
    return laco(C, 1, 1 + 9 / vb, .7); });
  inst('fm', [40, 96, 6], 'ped', { rel: .3 }, f => { const C = [novo(2.6), novo(2.6)]; cada(C, (b, i) => { let p = 0, q = 0, r = 0;
    for (let k = 0; k < b.length; k++) { const t = k / SR; p += f / SR; q += f * 1.0008 / SR; r += f * 14 / SR;
    b[k] = exp(-t / .95) * sen(TAU * p + (1.5 * exp(-t / .5)) * sen(TAU * q + i)) + .22 * exp(-t / .07) * sen(TAU * r + .8 * sen(TAU * q));
    } molda(b, t => 1 + .1 * sen(TAU * 4.5 * t + i * PI)); filtra(b, 'hp', 40); borda(b, .0015, .4); }); return { c: C }; });
  const amplifica = (x, k, corte) => { filtra2(x, 'hp', 150); for (let i = 0; i < x.length; i++) { const v = x[i] * k;
    x[i] = tanh(v + .16) - .158 + .25 * tanh(v * .3); } filtra2(x, 'pk', 800, .8, .8); filtra2(x, 'pk', 2500, 1.3, 1.7); filtra2(x, 'lp', corte, .75);
    filtra2(x, 'lp', corte * 1.15, .6); const b = new Float32Array(x.length >> 1); for (let i = 0; i < b.length; i++) b[i] = x[i * 2];
    return filtra(b, 'hp', 85); };
  const filtra2 = (b, t, f, q, g) => filtra(b, t, f / 2, q, g);     // sinal no dobro da taxa
  const guitarra = (f, dur, notas, o) => [0, 1].map(c => { const x = new Float32Array(Math.round(dur * SR * 2));
    for (const k of notas) { const s = corda(f * k * cent(rb() * 4 + (c ? 2 : -2)), dur, { t60: o.t60, bri: o.bri, pos: .12 + rnd() * .05, dureza: .8,
    ruido: .1, sr: SR * 2 }); for (let i = 0; i < x.length; i++) x[i] += s[i]; } if (o.abafa) for (let i = 0; i < x.length; i++) x[i] *= exp(-i / (SR *
    2) / o.abafa); return amplifica(x, o.k, o.corte); });
  inst('guita', [38, 57, 5], 'ped', { rel: .07 }, f => { const C = guitarra(f, 3.2, [1, 1.4983, 2], { t60: 9, bri: .8, k: 7, corte: 4300 });
    cada(C, b => borda(b, .001, .3)); return { c: C }; });
  inst('guita_m', [38, 57, 5], 'ped', { rel: .05 }, f => { const C = guitarra(f, .5, [1, 1.4983], { t60: 1, bri: .5, k: 8, corte: 3300, abafa: .09 });
    cada(C, b => { filtra(b, 'pk', 130, 1, 1.7); borda(b, .001, .1); }); return { c: C }; });
  inst('guita_l', [52, 88, 5], 'sus', { atk: .008, rel: .1, lig: 1 }, f => { const vb = 5.6, dur = 3, b = novo(dur); const x = new Float32Array(N(dur) * 2),
    fq = t => f * cent(-35 * exp(-t / .03) + 22 * min(1, max(0, t - .3) / .4) * sen(TAU * vb * t)); let p = 0; for (let i = 0; i < x.length; i++) {
    const t = i / (SR * 2); p += fq(t) / (SR * 2); let y = 0; for (let n = 1; n < 9; n++) y += sen(TAU * p * n) * sen(PI * n * .16) / n;
    x[i] = y * (.6 + .8 * exp(-t / .12)); }
    soma(b, amplifica(x, 3.2, 4200)); return laco([b], 1, 1 + 10 / vb, .4, 1); });

  // percussão
  perc('bumbo', () => { const b = osc(novo(.45), 'sen', t => 47 + 120 * exp(-t / .022) + 60 * exp(-t / .006), cai(.42, .001), 0); estala(b, 3200, .35, .008);
    estala(b, 420, .3, .02); satura(b, 1.7); return [borda(b, .0004, .06)]; }, { meia: 0 });
  perc('caixa', () => { const b = novo(.42); modos(b, [[188, .7, .16], [331, .45, .1], [278, .2, .12]]); const r = filtra(chia(.42), 'hp', 1300, .6);
    molda(r, t => .9 * exp(-t / .055) + .35 * exp(-t / .13)); filtra(r, 'pk', 4200, .8, 1.5); soma(b, r, .75); satura(b, 1.5); return [borda(b, .0004, .08)];
    });
  perc('caixa80', () => { const b = novo(.62); osc(b, 'sen', t => 185 + 60 * exp(-t / .02), cai(.24, .001), 0); const r = filtra(filtra(chia(.62), 'hp',
    700), 'lp', 7800); molda(r, t => t < .3 ? .75 * exp(-t / .5) + .5 * exp(-t / .03) : .42 * exp(-(t - .3) / .022)); soma(b, r, .8); satura(b, 1.5);
    return [borda(b, .0004, .08)]; });
  perc('aro', () => { const b = novo(.12); modos(b, [[430, .6, .05], [1750, .8, .045], [2480, .4, .03]]); estala(b, 3200, .3, .006);
    return [borda(b, .0004, .03)]; });
  const lataria = (dur, hp, t60, ar = 0) => { const b = novo(dur); for (const f of [263, 400, 421, 474, 587, 845]) osc(b, 'pulso', f * 7.9, .16);
    soma(b, chia(dur), .5); filtra(b, 'hp', hp, .8); filtra(b, 'hp', hp * .9, .7); molda(b, cai(t60, .001)); if (ar) molda(b, t => 1 - .4 * exp(-t / .02));
    return borda(b, .0004, .03); };
  perc('chimbal', () => [lataria(.12, 7600, .1)]); perc('chimbal_a', () => [lataria(.5, 7000, .55)]); perc('conducao', () => { const b = lataria(1.3, 5200,
    1.4); modos(b, [[3300, .1, .5], [4870, .08, .4]]); return [b]; });
  perc('prato', () => [0, 1].map(() => { const b = novo(2.8), r = chia(2.8); filtra(r, 'hp', 2600, .6); soma(b, r, .6); const M = [];
    for (let i = 0; i < 34; i++) M.push([entre(700, 11000), .05 * rnd(), entre(.8, 2.6)]); modos(b, M); filtra(b, 'lp', t => 2600 + 13000 * exp(-t / .7),
    .6); molda(b, t => .75 * exp(-t / .16) + .42 * exp(-t / .85)); return borda(b, .001, .5); }));
  perc('sobe', () => [0, 1].map(() => { const b = filtra(chia(2.2), 'bp', t => 600 + 6800 * pow(t / 2.2, 2), .7); const M = lataria(2.2, 3500, 9);
    soma(b, M, .4); molda(b, t => pow(t / 2.1, 3) * (t > 2.1 ? max(0, 1 - (t - 2.1) / .1) : 1)); return b; }), { sobe: 2.1 });
  perc('tom', () => { const b = osc(novo(.6), 'sen', t => 104 + 60 * exp(-t / .03), cai(.5, .001), 0); modos(b, [[176, .3, .25], [262, .14, .15]]);
    estala(b, 1300, .4, .014); return [borda(b, .0005, .08)]; });
  perc('taiko', () => { const b = osc(novo(1.5), 'sen', t => 58 + 44 * exp(-t / .035), cai(1.3, .001), 0); modos(b, [[93, .5, .7], [134, .34, .45], [171,
    .22, .3], [226, .14, .2], [312, .1, .12]]); const r = filtra(chia(.2), 'lp', 1100, .7); soma(b, molda(r, cai(.09, .0008)), 1.1);
    estala(b, 2400, .25, .008); satura(b, 1.8); return [borda(b, .0006, .25)]; });
  perc('taiko_m', () => { const b = osc(novo(.8), 'sen', t => 118 + 60 * exp(-t / .022), cai(.6, .001), 0); modos(b, [[189, .45, .35], [262, .3, .22], [355,
    .16, .15]]); soma(b, molda(filtra(chia(.12), 'lp', 1900, .7), cai(.05, .0006)), .9); estala(b, 3000, .25, .006); satura(b, 1.6);
    return [borda(b, .0005, .12)]; });
  perc('shime', () => { const b = novo(.3); modos(b, [[402, .8, .11], [642, .55, .08], [905, .4, .06], [1260, .25, .04]]); estala(b, 2800, .8, .012);
    return [borda(b, .0004, .05)]; });
  perc('taiko_aro', () => { const b = novo(.16); modos(b, [[640, .7, .06], [1130, .8, .05], [1890, .5, .035]]); estala(b, 2400, .5, .006);
    return [borda(b, .0004, .04)]; });
  perc('gongo', () => [0, 1].map(() => { const b = novo(5), M = []; for (const f of [71, 104, 143, 186, 211, 268, 331, 402, 477, 560, 655, 790, 930,
    1130]) M.push([f * entre(.995, 1.005), entre(.3, 1) * 60 / (f + 60), 5.5 - min(3.6, f / 300)]); modos(b, M); molda(b, t => .55 + .45 * min(1, t / .16));
    soma(b, molda(filtra(chia(2), 'bp', t => 500 + 1600 * min(1, t / .3), .7), t => min(1, t / .2) * exp(-t / .5)), .1); return borda(b, .003, 1.2); }));
  perc('dum', () => { const b = osc(novo(.6), 'sen', t => 88 + 38 * exp(-t / .03), cai(.42, .001), 0); modos(b, [[150, .3, .2], [240, .14, .1]]);
    estala(b, 700, .3, .014); return [borda(b, .0005, .08)]; });
  perc('tek', () => { const b = novo(.2); modos(b, [[610, .5, .09], [1080, .6, .07], [1720, .4, .05], [2600, .2, .03]]); estala(b, 4200, .6, .01);
    return [borda(b, .0003, .04)]; });
  perc('ka', () => { const b = novo(.16); modos(b, [[820, .5, .06], [1420, .6, .05], [2300, .35, .03]]); estala(b, 3600, .4, .008);
    return [borda(b, .0003, .03)]; });
  perc('bodhran', () => { const b = osc(novo(.5), 'sen', t => 98 + 26 * exp(-t / .05), cai(.36, .002), 0); modos(b, [[162, .4, .16], [234, .2, .1]]);
    soma(b, molda(filtra(chia(.1), 'lp', 900), cai(.04, .001)), .6); return [borda(b, .001, .08)]; });
  perc('pandeiro', () => { const b = novo(.35); modos(b, [[6900, .2, .16], [8300, .2, .14], [9700, .14, .12], [5400, .12, .1]]);
    const r = filtra(chia(.35), 'hp', 6200); molda(r, t => exp(-t / .03) + .3 * exp(-abs(t - .045) / .02)); soma(b, r, .6); modos(b, [[240, .3, .06]]);
    return [borda(b, .0006, .06)]; });
  perc('ganza', () => { const b = filtra(filtra(chia(.11), 'hp', 5200, .7), 'lp', 12000, .6); molda(b, t => min(1, t / .02) * exp(-max(0, t - .02) / .022));
    return [borda(b, .001, .02)]; });
  perc('guizo', () => { const b = novo(.7); for (let k = 0; k < 7; k++) { const t0 = k * .012 + rnd() * .02; modos(b, [[entre(5200, 9400), .2, .25],
    [entre(6200, 11000), .14, .18]], t0); } return [borda(b, .0006, .1)]; });
  perc('crotalo', () => { const b = novo(1); modos(b, [[3120, .6, .7], [3140, .4, .8], [6900, .3, .3], [8900, .16, .2]]); estala(b, 6000, .3, .005);
    return [borda(b, .0004, .2)]; });
  perc('palmas', () => { const b = novo(.35); for (const t of [0, .011, .021, .032]) soma(b, molda(filtra(chia(.3), 'bp', entre(1100, 1700), .9),
    cai(t === .032 ? .13 : .03, .0006)), 1, t || 0); filtra(b, 'hp', 600); return [borda(b, .0004, .06)]; });
  perc('bigorna', () => { const b = novo(1); modos(b, [[1470, .7, .6], [2430, .5, .5], [3920, .4, .35], [5380, .26, .24], [7150, .16, .16]]);
    estala(b, 4000, .6, .008); return [borda(b, .0003, .2)]; });
  perc('vaporzinho', () => { const b = filtra(chia(.3), 'bp', t => 5200 - 2600 * t / .3, .7); molda(b, t => min(1, t / .012) * exp(-t / .07));
    return [borda(b, .001, .05)]; });
  perc('ondas', () => [0, 1].map(() => { const b = filtra(chia(3, 'rosa'), 'lp', t => 500 + 2600 * sen(PI * t / 3), .6);
    molda(b, t => pow(sen(PI * t / 3), 1.6)); return b; }));
  inst('timpano', [36, 57, 4], 'ped', { deixa: 1, rel: .3, meia: 1 }, f => { const b = novo(2); modos(b, [[f, 1, 1.7], [f * 1.504, .5, 1.1], [f * 1.98, .3,
    .7], [f * 2.44, .16, .4], [f * .5, .12, .3]]); soma(b, molda(filtra(chia(.15), 'lp', 700), cai(.06, .001)), .8); return { c: [borda(b, .001, .4)] }; });

  // Uma amostra pronta: { c: [canais], sr, ini, fim }. perc: 40 ms mais fortes; dedilhado: 150 ms; sustentado: o laço
  function instrumento(nome, m) { const d = INST[nome]; semente(nome + (d.z ? m : 0)); let S = d.faz(d.z ? hz(m) : 0, m); if (Array.isArray(S)) S = { c: S };
    if (d.t === 'sus') ajusta(S, .1, .5, S.ini, S.fim); else ajusta(S, d.t === 'ped' ? .13 : .16, d.t === 'ped' ? .16 : .06); S.sr = SR;
    return d.meia ? meia(S) : S; }

  // Resposta de sala: primeiros ecos soltos e cauda que escurece com o tempo
  function sala({ dur = 2.8, claro = 8200, escuro = 1300, pre = .018, ecos = 9, denso = 1, grave = 160 }) { semente('sala' + dur);
    const C = [0, 1].map(() => { const b = novo(dur + pre), r = chia(dur); filtra(r, 'lp', t => escuro + (claro - escuro) * exp(-t * 3.4 / dur * 1.6), .6);
    filtra(r, 'hp', grave, .6); molda(r, t => min(1, t / (.012 + .03 * denso)) * exp(-6.908 * t / dur)); soma(b, r, denso, pre);
    for (let i = 0; i < ecos; i++) { const t = pre + pow(rnd(), 1.4) * .11 * (dur > 1 ? 1 : 2.4), a = .9 * exp(-t * 9) * (rnd() < .5 ? -1 : 1), q = N(t);
      if (q + 3 < b.length) { b[q] += a; b[q + 1] += a * .6; b[q + 2] += a * .25; } } return borda(b, 0, .1); }); let e = 0;
      for (const b of C) for (const x of b) e += x * x; const g = 1 / sqrt(e / 2); for (const b of C) for (let i = 0; i < b.length; i++) b[i] *= g;
      return { c: C, sr: SR }; }

  // ---------- efeitos ----------
  // n variações · v volume · r raio de alcance em blocos (0 = sem lugar) · j variação de altura · rv reverberação · l contínuo
  const fx = (nomes, o, faz) => { for (const nome of nomes.split(' ')) SOM[nome] = { n: 1, v: .7, r: 26, j: .05, rv: .2, ...o, faz: k => faz(k, nome) }; };
  const estouro = (b, t, f, q, t60, g, tipo = 'bp') => soma(b, molda(filtra(chia(min(t60 * 1.4, b.length / SR)), tipo, f, q), cai(t60, .0008)), g, t);
  const vulto = (dur, fq, q, pic = .4, k = 1.6) => { const b = filtra(chia(dur, 'rosa'), 'bp', fq, q); return molda(b, t => { const u = t / dur;
    return pow(u < pic ? u / pic : (1 - u) / (1 - pic), k); }); };     // ar que passa
  const graos = (b, n, t0, t1, faz) => { for (let i = 0; i < n; i++) { const t = t0 + pow(rnd(), 1.5) * (t1 - t0), g = faz(i, t); soma(b, g[0], g[1], t);
    } return b; };
  const caco = (f, t60, g = 1) => { const b = novo(t60 * 1.4); modos(b, [[f, .7, t60], [f * 1.52, .5, t60 * .7], [f * 2.41, .35, t60 * .45], [f * 3.3, .16,
    t60 * .3]]); return [b, g]; };
  const bolha = (b, t, f, g, d = .05) => soma(b, osc(novo(d * 1.5), 'sen', u => f * (1 + 1.6 * pow(u / d, 2)), u => min(1, u / .004) * exp(-u / d * 3.2), 0),
    g, t);
  const baque = (b, t, f, t60, g, queda = 1.2) => soma(b, osc(novo(t60 * 1.3), 'sen', u => f * (1 + queda * exp(-u / .018)), cai(t60, .0012), 0), g, t);
  const sininho = (b, t, m, g, t60 = .9) => { const f = hz(m); return modos(b, [[f, g, t60], [f * 2.003, g * .35, t60 * .6], [f * 3.99, g * .16, t60 * .25],
    [f * 6.9, g * .05, t60 * .1]], t); };
  const nota = (b, t, m, g, d = .3, forma = 'tri') => soma(b, osc(novo(d * 1.4), forma, hz(m), cai(d, .006), 0), g, t);
  const rastro = (b, t, dur, a, z, g, q = 3) => soma(b, vulto(dur, u => a * pow(z / a, u / dur), q, .55), g, t);
  const agita = (n, vel) => { const J = Array.from({ length: n }, rb); return t => { const x = t * vel, i = floor(x) % (n - 1), f = x % 1;
    return J[i] + (J[i + 1] - J[i]) * f; }; };
  // Garganta: pulso irregular, sopro e ressonâncias que se movem. Serve para bicho, chefe e balbucio
  const garganta = (dur, { f, F, rouco = .3, sopro = .15, amp, larg = .28, sat = 1.6, trem = 0, tv = 7 }) => { const b = novo(dur), J = agita(64, 34),
    s = novo(dur); osc(b, 'pulso', t => f(t) * (1 + J(t) * rouco * .09 + trem * sen(TAU * tv * t)), 1, 0, larg); if (rouco) { let p = 0;
    const J2 = agita(90, 60); for (let i = 0; i < b.length; i++) { const t = i / SR; p += f(t) * .5 / SR;
    b[i] *= 1 - rouco * (.45 + .45 * sen(TAU * p) + .25 * J2(t)); } }
    if (sopro) { const r = chia(dur); for (let i = 0; i < b.length; i++) b[i] += r[i] * sopro * 2; } for (const [fr, g, q] of F) {
      const c = Float32Array.from(b); filtra(c, 'bp', fr, q || 5); soma(s, c, g); } soma(s, b, .04); molda(s, amp); return borda(satura(s, sat), .003, .02);
      };
  const CONT = { voz: u => 1 + .22 * sen(PI * u), ataque: u => 1.12 + .3 * sen(PI * min(1, u * 1.25)), dor: u => 1.42 - .5 * u,
    morte: u => 1.2 - .62 * pow(u, .8) }, pot = (x, k) => x > 0 ? pow(x, k) : 0, AMP = { voz: u => pot(sen(PI * min(1, u * .98 + .02)), .6),
    ataque: u => min(1, u * 14) * pot(1 - u, .55), dor: u => min(1, u * 20) * pot(1 - u, .8), morte: u => min(1, u * 14) * pot(1 - u, .7) }, DUR = {
    voz: 1, ataque: .75, dor: .5, morte: 1.5 };
  // Bicho: uma receita vira quatro falas (voz, ataque, dor, morte)
  const bicho = (nome, o, par, mais) => { for (const ato of ['voz', 'ataque', 'dor', 'morte']) fx(nome + (ato === 'voz' ? '' : '_' + ato), {
    n: ato === 'voz' || ato === 'ataque' ? 2 : 1, v: ato === 'voz' ? .6 : .72, r: 30, j: .07, rv: .22, ...o }, k => {
    const P = typeof par === 'function' ? par(ato, k) : par, dur = P.dur * DUR[ato] * entre(.9, 1.15), alt = entre(.92, 1.09); let b;
      if (P.f) { const sil = P.sil && (ato === 'voz' || ato === 'morte') ? P.sil : 0;
      b = garganta(dur, { ...P, f: t => P.f * alt * CONT[ato](t / dur) * (P.cur ? P.cur(t / dur) : 1), F: P.F.map(([a, g, q]) => [typeof a === 'function'
      ? t => a(t / dur) : ato === 'ataque' ? t => a * (1 + .35 * sen(PI * t / dur)) : a, g, q]), amp: t => { const u = t / dur;
      return AMP[ato](u) * (sil ? pow(abs(sen(PI * sil * u)), .5) : 1) * (ato === 'morte' ? 1 - .3 * abs(sen(TAU * 9 * t)) : 1);
      }, rouco: min(1, (P.rouco ?? .3) * (ato === 'voz' ? 1 : 1.25)) }); } else b = novo(dur + .1); return mais ? mais(b, ato, dur, k) || b : b; }); };

  // passos, batidas, quebras e encaixes por material
  const MATER = { terra: { tum: [118, .8, .07], r: [620, .7, .5, .06], gr: [5, () => caco(entre(300, 700), .02, .15)] }, folha: { tum: [105, .35, .05],
    r: [3600, .6, .55, .11], gr: [9, () => [molda(filtra(chia(.03), 'hp', 3000), cai(.02)), .3]] }, areia: { tum: [95, .3, .05], r: [1900, .5, .7, .14],
    gr: [12, () => [molda(filtra(chia(.02), 'bp', entre(2200, 5200), 1), cai(.012)), .3]] },
    neve: { tum: [130, .25, .05], r: [900, .8, .25, .1], gr: [26, () => [molda(filtra(chia(.018), 'bp', entre(1300, 4200), 2), cai(.011)), .6]] }, pedra: {
      tum: [170, .4, .05], r: [2600, .9, .3, .03], mo: [[880, .5, .05], [1650, .5, .04], [2700, .3, .025]], gr: [4, () => caco(entre(1400, 3000), .03,
      .2)] }, madeira: { tum: [150, .6, .08], r: [1200, 1, .16, .03], mo: [[205, .8, .09], [390, .6, .07], [710, .35, .045]], gr: [3, () => caco(entre(700,
      1300), .03, .18)] },
    metal: { tum: [190, .3, .05], r: [4200, .8, .2, .02], mo: [[430, .5, .3], [1130, .5, .26], [2290, .4, .2], [3650, .25, .12]], gr: [2,
      () => caco(entre(2400, 4000), .08, .15)] }, vidro: { tum: [260, .15, .03], r: [6200, .9, .25, .02], mo: [[1880, .5, .16], [2960, .4, .12], [4350, .3,
      .08]], gr: [7, () => caco(entre(2600, 6800), .1, .3)] }, pano: { tum: [120, .6, .08], r: [520, .6, .4, .07], gr: [2, () => [molda(filtra(chia(.04),
      'lp', 1200), cai(.03)), .2]] }, agua: { tum: [160, .2, .06], r: [900, .6, .5, .13], bo: 5, gr: [5, () => [molda(filtra(chia(.03), 'hp', 2400),
      cai(.02)), .16]] } };
  const bateMat = (b, M, t, g, alt = 1, dens = 1, lon = 1) => { if (M.tum) baque(b, t, M.tum[0] * alt, M.tum[2] * lon, M.tum[1] * g, .7);
    if (M.r) estouro(b, t, M.r[0] * alt, M.r[1], M.r[3] * lon, M.r[2] * g); if (M.mo) modos(b, M.mo.map(([f, a, d]) => [f * alt * entre(.97, 1.03), a * g,
    d * lon]), t); if (M.bo) for (let i = 0; i < M.bo * dens; i++) bolha(b, t + rnd() * .09 * lon, entre(380, 1300) * alt, .3 * g);
    if (M.gr) graos(b, Math.round(M.gr[0] * dens), t, t + .07 * lon, () => { const [c, a] = M.gr[1](); return [c, a * g]; }); return b; };
  for (const m in MATER) { const M = MATER[m]; fx('passo_' + m, { n: 5, v: m === 'folha' || m === 'neve' ? .3 : .34, r: 14, j: .08, rv: .1 }, () => {
    const b = novo(.3); bateMat(b, M, .002, 1, entre(.9, 1.1), .8); bateMat(b, M, entre(.05, .075), .5, entre(1.1, 1.3), .6, .8); return borda(b, .001, .05);
    });
    fx('bate_' + m, { n: 3, v: .4, r: 18, j: .08, rv: .14 }, () => borda(bateMat(novo(.3), M, .001, 1, entre(1.05, 1.25), .8), .0004, .05));
      fx('quebra_' + m, { n: 3, v: .62, r: 24, j: .07, rv: .2 }, () => { const b = novo(.62); bateMat(b, M, .001, 1.1, .82, 1.4, 1.5);
      for (let i = 0; i < 5; i++) bateMat(b, M, .03 + rnd() * .24, entre(.25, .55), entre(.9, 1.5), .7, .8); return borda(b, .0004, .1); });
      fx('poe_' + m, { n: 2, v: .46, r: 18, j: .06, rv: .14 }, () => { const b = novo(.32); bateMat(b, M, .001, 1, .84, .5, 1.1);
      baque(b, .001, 92, .08, .5); return borda(b, .0004, .06); }); }

  // corpo do jogador
  fx('pulo', { n: 2, v: .22, r: 12 }, () => { const b = vulto(.2, t => 500 + 2400 * t, 1.2, .3); baque(b, 0, 130, .05, .2); return b; });
    fx('pulo2', { n: 2, v: .4, r: 14, rv: .3 }, () => { const b = vulto(.38, t => 700 + 5200 * t, 1.4, .3); sininho(b, .01, 84, .12, .5);
    sininho(b, .05, 91, .1, .5); return borda(b, .002, .1); });
  fx('pouso', { n: 3, v: .34, r: 14 }, () => { const b = novo(.25); baque(b, .001, 88, .1, 1, .6); estouro(b, .001, 700, .6, .07, .5);
    return borda(b, .0005, .05); }); fx('pouso_forte', { n: 2, v: .6, r: 24 }, () => { const b = novo(.7); baque(b, .001, 62, .3, 1.2, 1);
    estouro(b, .001, 420, .5, .2, .9); graos(b, 14, .03, .4, () => caco(entre(400, 1500), .04, .16)); return borda(b, .0005, .1); });
  fx('esquiva', { n: 3, v: .42, r: 16 }, () => { const b = vulto(.3, t => 900 + 3000 * sen(PI * t / .3), 1.1, .28); soma(b, vulto(.24, 420, .8, .3), .5);
    return b; }); fx('esquiva_perfeita', { v: .62, r: 0, rv: .5 }, () => { const b = novo(1.1); soma(b, vulto(.5, t => 5200 - 7200 * t, 1.4, .1), .7);
    modos(b, [[hz(88), .4, .9], [hz(95), .3, .8], [hz(100), .16, .6]], .02); return borda(b, .001, .3); });
  fx('rola', { n: 2, v: .34, r: 14 }, () => { const b = novo(.42); for (let i = 0; i < 3; i++) { baque(b, i * .1, 110 - i * 8, .07, .6 - i * .12);
    estouro(b, i * .1, 800, .6, .08, .4); } return borda(b, .001, .08); }); fx('planador', { v: .5, r: 16 }, () => { const b = novo(.6);
    estouro(b, 0, 380, .7, .2, 1); soma(b, vulto(.55, 900, .7, .12), .9); estouro(b, .03, 2600, .8, .04, .4); return borda(b, .001, .15); });
  fx('splash', { n: 3, v: .62, r: 24 }, () => { const b = novo(.95); soma(b, vulto(.8, t => 1900 - 1300 * t, .5, .08, 1.3), 1.2);
    baque(b, .001, 120, .12, .6); for (let i = 0; i < 18; i++) bolha(b, .05 + rnd() * .55, entre(320, 1500), entre(.08, .28)); return borda(b, .002, .2); });
    fx('nada', { n: 3, v: .3, r: 14 }, () => { const b = vulto(.5, t => 500 + 700 * sen(PI * t / .5), .6, .4);
    for (let i = 0; i < 6; i++) bolha(b, rnd() * .4, entre(300, 900), .12); return b; });
  const ai = (f, dur, F, cur) => garganta(dur, { f: t => f * cur(t / dur), F, rouco: .16, sopro: .12, amp: t => min(1, t / .012) * pow(1 - t / dur, .7),
    sat: 1.2 }); fx('dor', { n: 3, v: .5, r: 0, j: .08, rv: .16 }, () => { const b = novo(.42); baque(b, 0, 96, .12, .8); estouro(b, 0, 1300, .8, .06, .5);
    soma(b, ai(entre(215, 260), .24, [[760, 1, 5], [1250, .7, 7], [2700, .2, 8]], u => 1.25 - .4 * u), .7, .015); return borda(b, .0006, .08); });
  fx('morte', { v: .8, r: 0, rv: .6 }, () => { const b = novo(3); for (const [m, t] of [[69, 0], [67, .16], [64, .34], [57, .6]]) { nota(b, t, m, .5, 1.6,
    'tri'); sininho(b, t, m + 12, .12, 1.4); } soma(b, vulto(1.6, t => 1200 - 640 * t, .8, .1), .4); baque(b, .6, 49, 1.5, 1, .4); return borda(b, .002, .8);
    }); fx('renasce', { v: .7, r: 0, rv: .6 }, () => { const b = novo(2.2); [57, 64, 69, 72, 76].forEach((m, i) => sininho(b, i * .11, m + 12, .3, 1.4));
    soma(b, vulto(1.2, t => 500 + 3600 * t, 1, .7), .5); return borda(b, .002, .6); });
  fx('batida', { v: .5, r: 0, j: .01, rv: .02 }, () => { const b = novo(.6); baque(b, .002, 54, .16, 1, .5); baque(b, .19, 47, .2, .75, .4);
    return borda(b, .001, .1); }); fx('cansou', { n: 2, v: .3, r: 0 }, () => { const b = novo(.75); for (const [t, f] of [[0, 1100], [.36, 850]]) soma(b,
    vulto(.32, f, .9, .4), .8, t); return b; });
  fx('come', { n: 2, v: .42, r: 0 }, () => { const b = novo(.6); for (let i = 0; i < 4; i++) { estouro(b, i * .13, entre(900, 1700), .9, .05, .9);
    graos(b, 5, i * .13, i * .13 + .06, () => [molda(filtra(chia(.02), 'bp', entre(1500, 4000), 2), cai(.012)), .4]); } return borda(b, .001, .05); });
    fx('bebe', { v: .46, r: 0 }, () => { const b = novo(.95); for (let i = 0; i < 3; i++) { bolha(b, .05 + i * .24, 330, .9, .09);
    bolha(b, .1 + i * .24, 520, .6, .07); } sininho(b, .68, 84, .2, .4); return borda(b, .002, .12); });

  // armas
  const lamina = (dur, a, z, q, ring, g = .1) => { const b = novo(max(dur, ring ? .5 : dur)); soma(b, vulto(dur, t => a + (z - a) * sen(PI * pow(t / dur,
    .8)), q, .38, 1.5), 1); if (ring) modos(b, ring.map((f, i) => [f * entre(.985, 1.015), g / (i + 1), .34 / (1 + i * .4)]), dur * .18);
    return borda(b, .003, .08); };
  const arma = (n, o, f) => fx('golpe_' + n, { n: 3, v: .46, r: 20, j: .08, rv: .14, ...o }, f); arma('espada', {}, () => lamina(.24, 750, 2700, 1.3, [3150,
    4720, 6900])); arma('katana', { v: .44 }, () => lamina(.17, 1700, 5600, 1.6, [4300, 6350, 8800], .13)); arma('montante', { v: .62 }, () => {
    const b = lamina(.44, 240, 1150, 1.1, [1450, 2210, 3300], .06); baque(b, .12, 70, .2, .5, .3); return b; }); arma('lanca', {}, () => lamina(.19, 900,
    3300, 1.8, [3700, 5200], .07));
  arma('adagas', { v: .4 }, () => { const b = novo(.3); soma(b, lamina(.11, 2100, 6200, 1.5, null), .9); soma(b, lamina(.12, 2500, 7000, 1.5, null), .8,
    .075); return b; }); arma('punho', { v: .34 }, () => lamina(.17, 420, 1500, .9, null)); arma('martelo', { v: .66 }, () => { const b = novo(.75);
    soma(b, vulto(.4, t => 200 + 900 * sen(PI * t / .4), 1, .5), 1); estouro(b, .1, 5200, .7, .3, .35); baque(b, .16, 74, .22, .6);
    modos(b, [[620, .18, .16], [1410, .12, .1]], .12); return borda(b, .002, .1); });
  arma('cajado', { v: .42, rv: .34 }, () => { const b = novo(.8); soma(b, vulto(.26, 1500, 1, .3), .5); sininho(b, .02, entre(79, 81), .3, .7);
    sininho(b, .06, 91, .14, .5); osc(b, 'sen', t => 420 + 900 * t, t => .25 * exp(-t / .14)); return borda(b, .001, .2); });
    arma('grimorio', { v: .42, rv: .4 }, () => { const b = novo(.9); graos(b, 9, 0, .22, () => [molda(filtra(chia(.05), 'bp', entre(1400, 3400), 1),
    cai(.03)), .6]); osc(b, 'tri', t => 146 + 60 * t, t => .4 * sen(PI * min(1, t / .8))); osc(b, 'tri', t => 220 + 40 * t, t => .22 * sen(PI * min(1,
    t / .7))); return borda(b, .001, .2); });
  arma('pistola', { v: .72, r: 44, rv: .34 }, () => { const b = novo(.8); estouro(b, 0, 1700, .5, .09, 1.6); estouro(b, 0, 5200, .6, .05, .8);
    baque(b, 0, 105, .16, 1.2, 1.5); estouro(b, .03, 3800, .6, .34, .4); modos(b, [[2400, .16, .16], [3710, .1, .12]], .05);
    return borda(satura(b, 1.6), .0003, .15); }); arma('arco', { v: .5 }, () => { const b = novo(.5); soma(b, corda(entre(150, 170), .45, {
    t60: .28, bri: .5, pos: .4, dureza: .7 }), .9); soma(b, vulto(.24, t => 2600 + 3200 * t, 1.3, .2), .9, .012); return borda(b, .0006, .1); });
  fx('arco_puxa', { n: 2, v: .3, r: 12 }, () => { const b = novo(.62); graos(b, 26, 0, .55, (i, t) => [molda(filtra(chia(.02), 'bp', 700 + 900 * t, 4),
    cai(.012)), .3 + t]); return borda(b, .004, .06); }); fx('carga', { v: .42, r: 0, rv: .3 }, () => { const b = novo(.5); sininho(b, 0, 88, .5, .4);
    sininho(b, .05, 95, .4, .45); return borda(b, .001, .1); }); fx('recarrega', { n: 2, v: .4, r: 14 }, () => { const b = novo(.5);
    modos(b, [[1900, .5, .05], [3100, .3, .04]]); modos(b, [[1400, .5, .07], [2500, .3, .05]], .2); estouro(b, .22, 4400, .7, .12, .4);
    return borda(b, .0005, .06); });
  // impactos
  fx('impacto', { n: 4, v: .6, r: 26, rv: .16 }, () => { const b = novo(.36); baque(b, 0, entre(92, 112), .13, 1.2, 1.4); estouro(b, 0, 950, .7, .07, 1);
    estouro(b, .002, 3200, .8, .025, .5); return borda(satura(b, 1.5), .0003, .06); }); fx('impacto_corte', { n: 4, v: .58, r: 26, rv: .16 }, () => {
    const b = novo(.4); soma(b, vulto(.16, t => 5600 - 22000 * t, 1, .08, 1.2), 1.1); baque(b, .006, 120, .09, .8); estouro(b, .004, 1700, .8, .06, .7);
    return borda(satura(b, 1.4), .0004, .08); });
  fx('impacto_metal', { n: 3, v: .56, r: 30, rv: .26 }, () => { const b = novo(.8); modos(b, [[780, .5, .3], [1930, .6, .4], [3120, .45, .3], [4810, .3,
    .2]].map(([f, a, t]) => [f * entre(.96, 1.05), a, t])); baque(b, 0, 130, .1, .8); estouro(b, 0, 4200, .8, .03, .7); return borda(b, .0003, .15); });
    fx('impacto_mole', { n: 3, v: .56, r: 24 }, () => { const b = novo(.4); baque(b, 0, 150, .12, .9, .8); for (let i = 0; i < 5; i++) bolha(b, rnd() * .1,
    entre(260, 700), .4, .07); estouro(b, 0, 800, .7, .08, .6, 'lp'); return borda(b, .0006, .08); });
  fx('critico', { n: 3, v: .78, r: 34, rv: .34 }, () => { const b = novo(1); baque(b, 0, 70, .34, 1.3, 1.8); estouro(b, 0, 2300, .6, .12, 1.1);
    soma(b, vulto(.2, t => 8200 - 24000 * t, 1.2, .06, 1.2), .9); modos(b, [[2637, .3, .7], [3951, .2, .6], [5274, .12, .4]], .012);
    return borda(satura(b, 1.6), .0003, .25); }); fx('golpe_final', { n: 2, v: .85, r: 36, rv: .5 }, () => { const b = novo(1.5);
    baque(b, 0, 52, .7, 1.4, 1.6); estouro(b, 0, 900, .5, .3, 1.1); modos(b, [[1318, .3, 1], [1975, .22, .9], [2637, .14, .7]], .02);
    return borda(satura(b, 1.5), .0004, .4); });
  fx('aparo', { n: 3, v: .72, r: 34, j: .03, rv: .4 }, () => { const b = novo(1.3); modos(b, [[2093, .6, .9], [3180, .5, 1.1], [4890, .36, .7], [7310, .2,
    .4], [1046, .2, .5]].map(([f, a, t]) => [f * entre(.99, 1.01), a, t])); estouro(b, 0, 6800, .7, .05, 1); estouro(b, .01, 5200, 1, .12, .3);
    baque(b, 0, 160, .06, .5); return borda(b, .0002, .35); }); fx('bloqueio', { n: 3, v: .56, r: 24 }, () => { const b = novo(.5);
    modos(b, [[310, .8, .12], [690, .5, .1], [1480, .35, .14], [2450, .2, .1]]); baque(b, 0, 100, .11, .9); estouro(b, 0, 2200, .8, .03, .5);
    return borda(b, .0003, .1); });
  fx('guarda_quebra', { v: .8, r: 30, rv: .3 }, () => { const b = novo(1); graos(b, 22, 0, .4, () => caco(entre(1500, 5200), .12, .4));
    baque(b, 0, 66, .4, 1.3); estouro(b, 0, 1300, .5, .2, .9); return borda(b, .0003, .2); }); fx('crava', { n: 3, v: .46, r: 24 }, () => {
    const b = novo(.4); modos(b, [[240, .8, .07], [520, .5, .05]]); osc(b, 'tri', 62, t => .35 * exp(-t / .1) * (1 + sen(TAU * 31 * t)) * .5);
    estouro(b, 0, 2600, .9, .02, .6); return borda(b, .0003, .08); }); fx('tiro_bate', { n: 3, v: .42, r: 26 }, () => { const b = novo(.35);
    estouro(b, 0, 3600, .8, .05, 1); modos(b, [[2900, .4, .1], [4400, .25, .07]]); graos(b, 5, .01, .15, () => caco(entre(2000, 4500), .03, .16));
    return borda(b, .0003, .06); });

  // magias (som do lançamento) e seus impactos
  const mg = (n, o, f) => fx('magia_' + n, { n: 2, v: .62, r: 38, j: .05, rv: .34, ...o }, f), crepita = (b, n, t1, g = .5) => graos(b, n, 0, t1,
    () => [molda(filtra(chia(.02), 'bp', entre(1200, 5200), 2), cai(.01)), g * rnd()]);
  mg('fogo', {}, () => { const b = novo(1.05); soma(b, vulto(1, t => 260 + 1500 * sen(PI * min(1, t * 1.25)), .5, .2, 1.3), 1.5);
    soma(b, vulto(.8, t => 90 + 120 * t, .7, .25), 1.2); molda(b, (J => t => 1 + .35 * J(t))(agita(80, 26))); crepita(b, 34, .9);
    return borda(satura(b, 1.5), .003, .2); }); mg('gelo', { rv: .5 }, () => { const b = novo(1.1); for (let i = 0; i < 16; i++) {
    const [c, g] = caco(1600 + i * 260 + rnd() * 400, entre(.1, .4), .34); soma(b, c, g, pow(i / 16, .8) * .3); } soma(b, vulto(.6, t => 6400 - 4200 * t, .8,
    .1), .5); modos(b, [[hz(93), .2, .8], [hz(98), .14, .7]], .04); return borda(b, .001, .3); });
  mg('raio', { n: 3, r: 46 }, () => { const b = novo(.85), J = agita(60, 70); const r = chia(.85); molda(r, t => (J(t) > -.1 ? 1 : .12) * exp(-t / .16));
    filtra(r, 'hp', 900, .6); soma(b, r, 1); osc(b, 'serra', t => 110 + 60 * J(t), t => .5 * (J(t + .2) > 0 ? 1 : .2) * exp(-t / .2));
    estouro(b, 0, 2600, .4, .06, 1.8); baque(b, .005, 80, .3, .9, 1.6); return borda(satura(b, 1.8), .0002, .15); }); mg('vento', { n: 3 }, () => {
    const b = vulto(.8, t => 420 + 1900 * sen(PI * pow(t / .8, .7)), 1.1, .35); soma(b, vulto(.7, t => 1500 + 2200 * sen(PI * t / .7), 6, .4), .5); return b;
    });
  mg('agua', {}, () => { const b = novo(1); soma(b, vulto(.8, t => 700 + 1500 * sen(PI * t / .8), .6, .25), 1.1);
    for (let i = 0; i < 20; i++) bolha(b, rnd() * .6, entre(260, 1300), entre(.1, .35), entre(.04, .09)); baque(b, .02, 110, .2, .5);
    return borda(b, .002, .2); }); mg('terra', { n: 3 }, () => { const b = novo(1.1); baque(b, 0, 55, .6, 1.4, 1); soma(b, vulto(1, t => 260 - 140 * t, .6,
    .08, 1.4), 1.6); graos(b, 26, 0, .7, () => caco(entre(180, 900), .05, .4)); return borda(satura(b, 1.6), .0008, .25); });
  mg('luz', { rv: .6 }, () => { const b = novo(1.5); [72, 76, 79, 83, 88].forEach((m, i) => sininho(b, i * .045, m + 12, .3, 1.1));
    soma(b, vulto(.8, t => 5000 + 4000 * t, 1, .3), .24); osc(b, 'sen', hz(84), t => .14 * sen(PI * min(1, t / 1.2))); return borda(b, .001, .4); });
    mg('sombra', { rv: .6 }, () => { const b = novo(1.25); osc(b, 'serra', t => 98 - 34 * t, t => .5 * sen(PI * min(1, t / 1.1)), 0);
    osc(b, 'serra', t => 103.8 - 38 * t, t => .4 * sen(PI * min(1, t / 1.1)), .3); filtra(b, 'lp', t => 300 + 900 * sen(PI * min(1, t)), 1.4);
    soma(b, vulto(1.1, t => 2200 - 1500 * t, 2.4, .7), .8); return borda(b, .01, .25); });
  mg('eter', { rv: .6 }, () => { const b = novo(1.3); let p = 0, q = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, f = 330 * pow(2, 1.6 * min(1,
    t / .5)); p += f / SR; q += f * 2.41 / SR; b[i] = .6 * exp(-t / .4) * sen(TAU * p + 3 * exp(-t / .3) * sen(TAU * q));
    } for (let i = 0; i < 9; i++) sininho(b, .05 + i * .05, 84 + [0, 3, 7, 10, 14, 12, 15, 19, 22][i], .1, .6); soma(b, vulto(.7, t => 1500 + 5200 * t, 2,
    .5), .4); return borda(b, .002, .35); }); mg('vapor', { rv: .2 }, () => { const b = novo(.9); const r = filtra(filtra(chia(.9), 'hp', 1500), 'lp',
    t => 9000 - 5600 * t, .7); molda(r, t => min(1, t / .02) * exp(-t / .26)); soma(b, r, 1); modos(b, [[310, .4, .09], [742, .3, .08]]);
    baque(b, 0, 90, .1, .5); return borda(b, .001, .15); });
  mg('fisico', { rv: .16 }, () => { const b = lamina(.22, 500, 1900, .9, null); baque(b, .08, 95, .12, .8); return b; }); mg('natureza', {}, () => {
    const b = novo(1); graos(b, 30, 0, .6, () => [molda(filtra(chia(.05), 'hp', entre(2200, 5200)), cai(.035)), .4]);
    [60, 64, 67, 72].forEach((m, i) => modos(b, [[hz(m), .4, .35], [hz(m) * 3.93, .12, .1]], i * .06)); return borda(b, .001, .2); });
    mg('cura', { rv: .6 }, () => { const b = novo(1.6); [65, 69, 72, 77, 81].forEach((m, i) => { sininho(b, i * .07, m + 12, .26, 1.2);
    nota(b, i * .07, m, .16, .8, 'sen'); }); soma(b, vulto(1, t => 2200 + 3000 * t, 1.6, .5), .16); return borda(b, .002, .5); });
  mg('veneno', {}, () => { const b = novo(1); for (let i = 0; i < 22; i++) bolha(b, rnd() * .7, entre(180, 700), entre(.2, .5), entre(.05, .11));
    soma(b, vulto(.9, 3200, .9, .3), .4); return borda(b, .002, .2); }); const falha = (dur, dens) => { const b = novo(dur); let h = 0, n = 0, g = 1, f = 1;
    for (let i = 0; i < b.length; i++) { if (--n < 0) { n = floor(entre(300, 3400)); g = rnd() < dens ? entre(.2, 1) : 0; f = floor(entre(2, 60));
    } if (i % f === 0) h = rb(); b[i] = h * g; } osc(b, 'pulso', (J => t => 300 + 900 * floor((J(t) + 1) * 3))(agita(50, 18)), t => .3);
    return filtra(b, 'hp', 240); }; mg('ruido', {}, () => borda(molda(falha(.7, .7), t => exp(-t / .3)), .001, .08));
  mg('conjura', { v: .4, rv: .5 }, () => { const b = novo(.85); osc(b, 'tri', t => 330 * pow(2, t / .7), t => .4 * sen(PI * min(1, t / .8)), 0);
    osc(b, 'sen', t => 495 * pow(2, t / .7), t => .3 * sen(PI * min(1, t / .8)), 0); soma(b, vulto(.8, t => 900 + 4200 * t, 2.4, .7), .5);
    return borda(b, .01, .1); }); mg('boom', { n: 3, v: .85, r: 60 }, () => explode(1.5, 1)); mg('nega', { n: 1, v: .4, r: 0, rv: .05 }, () => {
    const b = novo(.3); nota(b, 0, 55, .6, .12, 'pulso'); nota(b, .09, 50, .6, .16, 'pulso'); return filtra(b, 'lp', 1500); });
  mg('corte', { n: 3 }, () => { const b = lamina(.26, 1500, 6200, 1.4, [3900, 5870], .12); return b; }); mg('suprema', { n: 1, v: .95, r: 0, rv: .6 },
    () => { const b = novo(2.6); soma(b, vulto(.9, t => 300 + 6000 * pow(t / .9, 2), 1.2, .92, 2.4), 1.1); for (const m of [45, 52, 57, 64, 69]) osc(b,
    'serra', hz(m), t => t < .85 ? .1 * pow(t / .85, 2) : .13 * exp(-(t - .85) / .5)); baque(b, .85, 44, 1.2, 1.7, 2.2); estouro(b, .85, 1500, .4, .5, 1.3);
    [81, 88, 93].forEach((m, i) => sininho(b, .87 + i * .04, m, .2, 1.2)); return borda(satura(b, 1.4), .004, .7); });
  const explode = (dur, k) => { const b = novo(dur); baque(b, 0, 46 / k, dur * .7, 1.7, 2.4);
    const r = filtra(chia(dur), 'lp', t => 220 + 5200 * exp(-t / .09), .6); molda(r, t => exp(-t / (dur * .2)) + .3 * exp(-t / (dur * .45)));
    soma(b, r, 1.4); estouro(b, 0, 2600, .4, .05, 1.2); graos(b, 18, .08, dur * .7, () => caco(entre(250, 1400), .05, .2));
    return borda(satura(b, 1.9), .0003, dur * .3); };
  fx('explosao', { n: 3, v: .9, r: 70, rv: .4 }, () => explode(1.7, 1.05)); fx('canhao', { n: 2, v: .9, r: 80, rv: .5 }, () => { const b = explode(1.5, 1.2);
    modos(b, [[240, .3, .3], [560, .18, .2]]); return b; });
  const im = (n, f, o) => fx('impacto_' + n, { n: 2, v: .6, r: 32, rv: .3, ...o }, f); im('fogo', () => { const b = explode(.8, .8); crepita(b, 24, .6);
    return b; }); im('gelo', () => { const b = novo(.9); graos(b, 20, 0, .35, () => caco(entre(1900, 6400), .16, .4)); estouro(b, 0, 3000, .6, .06, .8);
    baque(b, 0, 130, .1, .6); return borda(b, .0004, .2); }); im('raio', () => { const b = novo(.5), J = agita(40, 90), r = filtra(chia(.5), 'hp', 1500);
    molda(r, t => (J(t) > 0 ? 1 : .1) * exp(-t / .1)); soma(b, r, 1.3); baque(b, 0, 100, .14, .8, 2); return borda(satura(b, 1.6), .0002, .1); });
    im('eter', () => { const b = novo(.8); sininho(b, 0, 81, .4, .6); sininho(b, .01, 87, .3, .5); estouro(b, 0, 2200, .6, .08, .8);
    baque(b, 0, 90, .16, .8); return borda(b, .0004, .2); });
  fx('invoca', { v: .8, r: 60, rv: .7 }, () => { const b = novo(3); for (const [m, a] of [[38, .22], [45, .18], [50, .16], [57, .12], [62,
    .1]]) for (const d of [-7, 7]) osc(b, 'serra', hz(m) * cent(d), t => a * sen(PI * min(1, t / 2.8))); filtra(b, 'lp', t => 300 + 1500 * sen(PI * min(1,
    t / 2.4)), 1); soma(b, vulto(1.6, t => 400 + 4200 * pow(t / 1.6, 2), 1.6, .92), .8); baque(b, 1.55, 48, .9, 1.4, 1.6);
    [74, 81, 86, 93].forEach((m, i) => sininho(b, 1.56 + i * .07, m, .2, 1.2)); return borda(b, .02, .8); });
  fx('buff', { v: .5, r: 24, rv: .5 }, () => { const b = novo(1); [60, 67, 72, 79].forEach((m, i) => nota(b, i * .06, m + 12, .4, .5, 'tri'));
    soma(b, vulto(.7, t => 800 + 4200 * t, 1.6, .7), .4); return borda(b, .002, .25); }); fx('debuff', { v: .46, r: 24, rv: .4 }, () => { const b = novo(.9);
    [72, 69, 66, 60].forEach((m, i) => nota(b, i * .07, m, .4, .4, 'tri')); soma(b, vulto(.7, t => 2600 - 2600 * t, 1.6, .2), .4); return borda(b, .002, .2);
    }); fx('escudo', { v: .55, r: 26, rv: .5 }, () => { const b = novo(1.1); osc(b, 'sen', t => 196 + 98 * min(1, t / .2), t => .6 * exp(-t / .4), 0);
    modos(b, [[hz(79), .2, .9], [hz(86), .16, .8], [hz(91), .1, .6]]); soma(b, vulto(.5, 2400, 1.6, .2), .4); return borda(b, .003, .3); });
  fx('feixe', { v: .75, r: 60, rv: .35 }, () => { const b = novo(1.6); for (const [f, a] of [[110, .4], [111.4, .4], [220.5, .25], [331, .18]]) osc(b,
    'serra', t => f * (1 + .01 * sen(TAU * 11 * t)), a); filtra(b, 'lp', t => 900 + 3800 * min(1, t / .12), 1.4); soma(b, filtra(chia(1.6), 'bp', 3400, .7),
    .5); molda(b, t => min(1, t / .02) * (t > 1.1 ? max(0, 1 - (t - 1.1) / .5) : 1) * (.85 + .15 * sen(TAU * 24 * t)));
    return borda(satura(b, 1.5), .002, .1); }); fx('magia_acerta', { n: 2, v: .5 }, () => { const b = novo(.5); sininho(b, 0, 84, .3, .3);
    baque(b, 0, 110, .1, .7); estouro(b, 0, 2000, .7, .06, .7); return borda(b, .0004, .1); });

  // luta de chefe e cenário
  fx('rugido', { n: 2, v: .95, r: 90, j: .04, rv: .55 }, () => { const d = 2.1, b = garganta(d, { f: t => 74 * (1 + .5 * sen(PI * min(1, t / d * 1.15))),
    F: [[t => 380 + 420 * sen(PI * t / d), 1, 3], [t => 900 + 700 * sen(PI * t / d), .8, 4], [2300, .4, 4]], rouco: .95, sopro: .32, amp: t => min(1,
    t / .09) * pow(max(0, 1 - t / d), .6), sat: 2.6 }); const s = osc(novo(d), 'sen', t => 52 - 14 * t / d, t => .5 * sen(PI * min(1, t / d)), 0);
    soma(b, s, .6); return borda(b, .004, .3); });
  fx('despertar', { v: .6, r: 0, rv: .7 }, () => { const b = novo(3.6); for (const [m, a] of [[26, .5], [33, .34], [38, .26], [44, .16]]) osc(b, 'serra',
    t => hz(m) * (1 + .012 * exp(-t / .3)), t => a * min(1, t / .5) * exp(-max(0, t - 1.2) / 1)); filtra(b, 'lp', t => 140 + 1500 * sen(PI * min(1,
    t / 2.6)), 1); soma(b, filtra(chia(3.6, 'marrom'), 'lp', 160), 1.4); baque(b, .02, 40, 1.6, 1.4, 1.4); return borda(satura(b, 1.4), .01, 1); });
    fx('taiko', { n: 2, v: .85, r: 60, rv: .4 }, () => INST.taiko.faz()[0]); fx('queda', { v: .95, r: 80, rv: .45 }, () => { const b = explode(2.4, 1.25);
    graos(b, 34, .1, 1.7, () => caco(entre(160, 900), .08, .3)); return b; });
  fx('passo_gigante passo_pesado', { n: 3, v: .72, r: 60, rv: .3 }, () => { const b = novo(.95); baque(b, 0, 50, .45, 1.5, 1.2);
    soma(b, vulto(.5, 260, .6, .06, 1.4), 1.2); graos(b, 9, .02, .4, () => caco(entre(300, 1100), .04, .2)); return borda(satura(b, 1.4), .0006, .2); });
    fx('flor', { n: 2, v: .5, r: 36, rv: .4 }, () => { const b = novo(.8); soma(b, vulto(.5, t => 700 + 2600 * t, 1.2, .4), .8);
    graos(b, 16, 0, .4, () => [molda(filtra(chia(.04), 'hp', 2600), cai(.03)), .4]); sininho(b, .12, 86, .12, .5); return b; });
    fx('raiz', { n: 3, v: .6, r: 36 }, () => { const b = novo(.8); graos(b, 34, 0, .5, () => [molda(filtra(chia(.03), 'bp', entre(500, 1700), 4), cai(.02)),
    .8]); baque(b, .02, 72, .24, 1); estouro(b, .3, 900, .7, .1, .7); return borda(b, .001, .15); });
  fx('chicote', { n: 3, v: .66, r: 40, rv: .3 }, () => { const b = novo(.5); soma(b, vulto(.2, t => 700 + 21000 * t * t, 1.5, .8), .9);
    estouro(b, .19, 3600, .4, .04, 1.8); estouro(b, .2, 1400, .6, .08, .8); return borda(b, .001, .1); }); fx('cristal', { n: 3, v: .56, r: 36, rv: .5 },
    () => { const b = novo(1); [84, 91, 96].forEach((m, i) => modos(b, [[hz(m + entre(-.3, .3)), .4, .8], [hz(m) * 2.76, .2, .3], [hz(m) * 5.4, .1, .12]],
    i * .03)); estouro(b, 0, 5200, .8, .02, .5); return borda(b, .0005, .25); }); fx('vidro', { n: 3, v: .66, r: 34, rv: .24 }, () => { const b = novo(.9);
    estouro(b, 0, 4600, .5, .08, 1.2); graos(b, 34, 0, .5, () => caco(entre(2200, 7600), .12, .32)); return borda(b, .0003, .2); });
  fx('asas', { n: 3, v: .56, r: 44 }, () => { const b = novo(.55); soma(b, vulto(.4, t => 240 + 420 * sen(PI * t / .4), .7, .35), 1.4);
    soma(b, vulto(.3, 1500, .6, .3), .3); return borda(b, .004, .1); }); fx('sopro', { n: 2, v: .8, r: 56, rv: .3 }, () => { const d = 1.7,
    b = filtra(chia(d, 'rosa'), 'bp', t => 500 + 900 * sen(PI * t / d), .5); molda(b, (J => t => min(1, t / .12) * pow(max(0, 1 - t / d),
    .4) * (1 + .3 * J(t)))(agita(80, 30))); soma(b, filtra(chia(d, 'marrom'), 'lp', 240), 1.2); return borda(satura(b, 1.6), .01, .3); });
    fx('garra', { n: 3, v: .62, r: 34 }, () => { const b = novo(.4); for (let i = 0; i < 3; i++) soma(b, vulto(.14, t => 1500 + 3800 * sen(PI * t / .14),
    1.5, .4), .7, i * .035); baque(b, .06, 100, .1, .6); return b; });
  fx('desmorona', { v: .8, r: 60, rv: .4 }, () => { const b = novo(2.3); soma(b, vulto(2.2, t => 420 - 130 * t, .5, .12, 1.2), 1.4);
    graos(b, 60, 0, 1.8, () => caco(entre(180, 1300), .06, .45)); baque(b, 0, 48, .9, 1); return borda(b, .002, .5); });
    fx('tremor', { v: .8, r: 0, rv: .2 }, () => { const b = filtra(chia(2.4, 'marrom'), 'lp', 130, .8);
    molda(b, (J => t => sen(PI * t / 2.4) * (1 + .5 * J(t)))(agita(60, 17))); return b; }); fx('snap', { n: 2, v: .5, r: 20 }, () => { const b = novo(.25);
    estouro(b, 0, 2400, .6, .03, 1.2); modos(b, [[880, .5, .04], [1730, .4, .03]]); estouro(b, .03, 3400, .7, .05, .5); return borda(b, .0002, .05); });

  // interface: curtas, limpas e na mesma família de sinos
  const ui = (n, v, f, o) => fx('ui_' + n, { v, r: 0, j: .012, rv: .08, ...o }, f); ui('passa', .13, () => { const b = novo(.09);
    nota(b, 0, 88, .5, .05, 'sen'); return b; }); ui('clique', .26, () => { const b = novo(.16); nota(b, 0, 76, .5, .07, 'tri');
    nota(b, .012, 88, .22, .06, 'sen'); estouro(b, 0, 3200, 1, .008, .3); return borda(b, .0006, .03); }); ui('confirma', .34, () => { const b = novo(.6);
    sininho(b, 0, 79, .4, .3); sininho(b, .06, 86, .4, .45); return borda(b, .001, .12); }); ui('volta', .28, () => { const b = novo(.4);
    sininho(b, 0, 81, .35, .2); sininho(b, .055, 74, .35, .3); return borda(b, .001, .1); });
  ui('abre', .34, () => { const b = novo(.5); soma(b, vulto(.24, t => 900 + 7000 * t, 1.4, .4), .5); sininho(b, .03, 74, .2, .35);
    sininho(b, .08, 81, .22, .4); return borda(b, .002, .1); }); ui('fecha', .3, () => { const b = novo(.4); soma(b, vulto(.22, t => 2600 - 7200 * t, 1.4,
    .3), .5); sininho(b, .02, 81, .2, .22); sininho(b, .07, 74, .18, .28); return borda(b, .002, .1); }); ui('erro', .34, () => { const b = novo(.32);
    nota(b, 0, 57, .5, .1, 'pulso'); nota(b, .1, 56, .5, .16, 'pulso'); return borda(filtra(b, 'lp', 1700), .002, .05); });
    ui('aba', .22, () => { const b = novo(.2); nota(b, 0, 81, .4, .08, 'tri'); estouro(b, 0, 2600, .8, .03, .3); return borda(b, .0008, .04); });
  ui('equipa', .44, () => { const b = novo(.6); modos(b, [[1230, .4, .2], [2480, .35, .24], [3910, .2, .16]], .015); estouro(b, 0, 700, .8, .06, .6);
    estouro(b, .06, 3000, .8, .03, .4); return borda(b, .0008, .12); }, { n: 2 }); ui('pagina', .34, () => { const b = novo(.4);
    soma(b, vulto(.28, t => 2100 + 3600 * t, .8, .6), 1); graos(b, 7, .1, .3, () => [molda(filtra(chia(.02), 'bp', entre(2000, 5000), 1.4), cai(.014)), .5]);
    return b; }, { n: 3, j: .06 }); ui('carimbo', .5, () => { const b = novo(.4); baque(b, .002, 115, .1, 1.2); estouro(b, .002, 900, .7, .05, .8);
    return borda(b, .0006, .08); }); ui('texto', .12, () => { const b = novo(.05); nota(b, 0, 84, .4, .025, 'tri'); return b; });
  ui('aviso', .4, () => { const b = novo(.7); sininho(b, 0, 83, .4, .4); sininho(b, .1, 78, .4, .5); return borda(b, .001, .15); });
    ui('alerta', .5, () => { const b = novo(.6); for (const t of [0, .14]) { nota(b, t, 70, .4, .1, 'serra'); nota(b, t, 76, .3, .1, 'serra');
    } return borda(filtra(b, 'lp', 2600), .002, .08); }); ui('encaixa', .42, () => { const b = novo(.3); modos(b, [[620, .6, .05], [1340, .5, .05], [2300,
    .3, .04]], .001); estouro(b, 0, 1800, .8, .02, .6); return borda(b, .0005, .05); }); ui('despertar', .5, () => { const b = novo(1.4);
    [62, 69, 74, 81].forEach((m, i) => sininho(b, i * .1, m, .3, 1)); return borda(b, .001, .4); }, { rv: .5 });

  // conquistas e objetos
  const joia = (n, v, f, o) => fx(n, { v, r: 0, j: .008, rv: .36, ...o }, f); joia('item', .32, () => { const b = novo(.35);
    osc(b, 'tri', t => 520 * pow(2, min(1, t / .07) * .7), cai(.12, .003), 0); sininho(b, .04, 86, .16, .25); return borda(b, .001, .06);
    }, { n: 1, j: .06, rv: .1 }); joia('item_raro', .5, () => { const b = novo(1.1); [76, 83, 88, 95].forEach((m, i) => sininho(b, i * .06, m, .34, .8));
    return borda(b, .001, .3); }); joia('moeda', .34, () => { const b = novo(.6); modos(b, [[hz(95), .5, .28], [hz(95) * 1.507, .3, .3]]);
    modos(b, [[hz(100), .5, .45], [hz(100) * 1.507, .25, .3]], .06); return borda(b, .0005, .12); }, { j: .03, n: 2 }); joia('moedas', .44, () => {
    const b = novo(.95); for (let i = 0; i < 9; i++) modos(b, [[entre(2600, 4600), .36, .24], [entre(5200, 7800), .16, .16]], i * .05 + rnd() * .03);
    return borda(b, .0005, .2); }, { n: 2 });
  joia('nivel', .72, () => { const b = novo(2.8); [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => { sininho(b, i * .075, m + 12, .24, 1.5);
    nota(b, i * .075, m, .2, .7, 'tri'); }); for (const m of [60, 67, 72, 76]) osc(b, 'serra', hz(m), t => t < .5 ? 0 : .07 * min(1,
    (t - .5) / .03) * exp(-(t - .5) / .6)); baque(b, .52, 65, .7, .7, .6); soma(b, vulto(.6, t => 700 + 7000 * t, 1.4, .9), .3); return borda(b, .001, .9);
    }); joia('missao_nova', .6, () => { const b = novo(1.8); [[62, 0], [69, .14], [74, .28], [76, .42], [81, .6]].forEach(([m, t]) => { nota(b, t, m, .3, .7,
    'tri'); sininho(b, t, m + 12, .16, 1); }); return borda(b, .002, .5); });
  joia('missao_passo', .42, () => { const b = novo(.8); sininho(b, 0, 78, .34, .5); sininho(b, .09, 83, .36, .6); return borda(b, .001, .2); });
    joia('missao_feita', .72, () => { const b = novo(2.6); [[67, 0], [67, .12], [67, .24], [72, .36], [76, .52], [79, .68]].forEach(([m, t]) => {
    nota(b, t, m, .3, t > .6 ? 1.3 : .26, 'serra'); sininho(b, t, m + 12, .16, .9); }); filtra(b, 'lp', 4200); for (const m of [60, 64, 67]) nota(b, .68, m,
    .22, 1.4, 'serra'); baque(b, .68, 65, .6, .6, .5); return borda(b, .002, .8); }); joia('selo', .85, () => { const b = novo(4);
    for (const [m, t] of [[57, 0], [64, .3], [69, .6], [76, .9], [74, 1.2], [72, 1.5]]) { sininho(b, t, m + 12, .3, 2); nota(b, t, m, .26, 1.3, 'tri');
    } for (const m of [53, 57, 60, 65, 69]) for (const d of [-6, 6]) osc(b, 'serra', hz(m) * cent(d), t => t < 1.5 ? .012 * t : .055 * exp(-(t - 1.5) / 1));
    baque(b, 1.5, 44, 1.6, 1, .7); return borda(b, .002, 1.2); }, { rv: .6 });
  joia('bau', .62, () => { const b = novo(1.8); graos(b, 22, 0, .3, (i, t) => [molda(filtra(chia(.03), 'bp', 420 + 1600 * t, 5), cai(.018)), .9]);
    modos(b, [[190, .5, .12], [410, .3, .08]], .28); [67, 72, 76, 79, 84].forEach((m, i) => sininho(b, .38 + i * .07, m + 12, .26, 1));
    return borda(b, .002, .5); }); joia('bau_raro', .75, () => { const b = novo(3); graos(b, 26, 0, .4, (i, t) => [molda(filtra(chia(.03), 'bp',
    380 + 1300 * t, 5), cai(.018)), .9]); soma(b, vulto(.8, t => 500 + 6000 * t, 1.4, .9), .6, .2); [65, 69, 72, 76, 81, 84, 88].forEach((m, i) => sininho(b,
    .95 + i * .06, m + 12, .24, 1.6)); for (const m of [53, 60, 65, 69]) osc(b, 'serra', hz(m), t => t < .95 ? 0 : .08 * exp(-(t - .95) / .7));
    return borda(b, .002, .9); }); joia('conquista descoberta', .6, () => { const b = novo(2.2); [[74, 0], [81, .12], [78, .3], [86, .44]].forEach(([m,
    t]) => { sininho(b, t, m, .34, 1.4); nota(b, t, m - 12, .16, .8, 'tri'); }); return borda(b, .001, .7); }, { rv: .55 });
  joia('aprende', .6, () => { const b = novo(1.9); [64, 71, 76, 80, 83, 88].forEach((m, i) => sininho(b, i * .05, m + 5, .28, 1.2));
    soma(b, vulto(.9, t => 700 + 5200 * t, 1.6, .5), .36); return borda(b, .001, .6); }); joia('presente', .5, () => { const b = novo(1.3);
    [[72, 0], [76, .1], [79, .2], [77, .34], [84, .46]].forEach(([m, t]) => sininho(b, t, m + 12, .3, .7)); return borda(b, .001, .3); });
    joia('runa', .56, () => { const b = novo(1.7); osc(b, 'sen', t => 146 + 73 * min(1, t / .6), t => .4 * sen(PI * min(1, t / 1.4)), 0);
    [69, 75, 81].forEach((m, i) => sininho(b, .1 + i * .12, m + 12, .24, 1.1)); return borda(b, .004, .5); }, { r: 30 });
  fx('forja', { n: 3, v: .56, r: 36, rv: .3 }, () => { const b = novo(1); modos(b, [[1180, .6, .5], [2070, .5, .6], [3390, .4, .4], [5120, .25,
    .25]].map(([f, a, t]) => [f * entre(.98, 1.03), a, t])); baque(b, 0, 150, .08, .8); estouro(b, 0, 4000, .7, .03, .7); return borda(b, .0002, .25); });
    fx('fabrica', { v: .52, r: 0, rv: .2 }, () => { const b = novo(1); bateMat(b, MATER.madeira, 0, .9, 1.1); bateMat(b, MATER.madeira, .13, .8, 1.25);
    sininho(b, .26, 79, .3, .6); sininho(b, .33, 84, .3, .7); return borda(b, .0005, .2); }); fx('vaso', { n: 3, v: .56, r: 26 }, () => { const b = novo(.7);
    modos(b, [[520, .5, .06], [980, .4, .05]]); graos(b, 24, 0, .35, () => caco(entre(1000, 3600), .06, .4)); estouro(b, 0, 1800, .5, .06, .9);
    return borda(b, .0003, .15); });
  fx('viagem', { v: .8, r: 0, rv: .7 }, () => { const b = novo(3.2); soma(b, vulto(2.2, t => 240 + 5200 * pow(t / 2.2, 2), 1.6, .85), 1);
    [57, 64, 69, 76, 81, 88].forEach((m, i) => sininho(b, .2 + i * .22, m + 12, .16, 1.4)); osc(b, 'sen', t => 110 * pow(2, t), t => t < 2 ? .3 * pow(t / 2,
    2) : .3 * exp(-(t - 2) / .2), 0); baque(b, 2, 52, .8, .9); return borda(b, .01, .8); }); fx('portal_passa', { v: .85, r: 0, rv: .7 }, () => {
    const b = novo(3); soma(b, vulto(1.3, t => 260 + 2400 * t, 1, .9), 1.1); for (const m of [50, 57, 62, 66]) osc(b, 'serra',
    t => hz(m) * (1 + .02 * sen(TAU * 3 * t)), t => .09 * sen(PI * min(1, t / 2.6))); filtra(b, 'lp', t => 500 + 4200 * sen(PI * min(1, t / 2)), 1);
    baque(b, 1.15, 42, 1.2, 1.4, 1.8); return borda(b, .01, .9); }); fx('selo_quebra', { v: .8, r: 50, rv: .5 }, () => { const b = explode(1.6, 1);
    graos(b, 26, 0, .8, () => caco(entre(1500, 5600), .2, .3)); return b; }); fx('dupla', { v: .75, r: 0, rv: .4 }, () => { const b = novo(1.5);
    soma(b, vulto(.35, t => 600 + 9000 * t, 1.4, .8), .8); for (const m of [57, 64, 69, 73, 76]) osc(b, 'serra', hz(m), t => t < .32 ? 0
    : .12 * exp(-(t - .32) / .4)); baque(b, .32, 60, .5, 1.1); return borda(b, .002, .4); });

  // bichos
  const uivo = (d, f, cur, o = {}) => garganta(d, { f: t => f * cur(t / d), F: [[t => 520 + 260 * sen(PI * t / d), 1, 4], [1100, .5, 5], [2500, .12, 6]],
    rouco: .06, sopro: .08, amp: t => min(1, t / .16) * pow(max(0, 1 - t / d), .5), sat: 1.1, trem: .008, tv: 5.2, ...o });
  bicho('lobo', { v: .62 }, ato => ato === 'voz' ? { dur: .95, f: 82, F: [[420, 1, 3], [950, .8, 4], [2200, .3, 4]], rouco: 1, sopro: .4, sat: 2 } : {
    dur: ato === 'morte' ? .5 : .34, f: ato === 'ataque' ? 210 : 420, F: [[620, 1, 4], [1300, .8, 5], [2600, .3, 5]], rouco: ato === 'ataque' ? .8 : .3,
    sopro: .3, sat: 2 }); fx('uivo', { n: 3, v: .55, r: 120, rv: .7 }, () => uivo(entre(2.4, 3.1), entre(290, 340), curva([0, .75], [.16, 1.35], [.6, 1.42],
    [.85, 1.2], [1, .85])));
  bicho('goblin', {}, { dur: .5, f: 290, F: [[780, 1, 5], [1650, .9, 6], [2900, .4, 6]], rouco: .55, sopro: .18, sil: 2, sat: 1.8 });
    bicho('diabrete', {}, { dur: .55, f: 540, F: [[950, 1, 5], [2100, .8, 6], [3400, .3, 6]], rouco: .35, sopro: .14, sil: 4, sat: 1.6 });
    bicho('yeti', { v: .8, r: 50 }, { dur: 1.2, f: 88, F: [[430, 1, 3], [860, .8, 4], [2100, .3, 4]], rouco: .9, sopro: .35, sat: 2.4 });
    bicho('serpe', { v: .7, r: 50 }, { dur: .8, f: 480, F: [[1100, 1, 4], [2300, .9, 5], [3600, .4, 5]], rouco: .7, sopro: .35, sat: 2.2 });
  bicho('dragao', { v: .95, r: 110, rv: .5 }, { dur: 1.9, f: 68, F: [[340, 1, 3], [820, .9, 3], [1900, .5, 4], [3100, .2, 4]], rouco: 1, sopro: .4,
    sat: 2.8 }, (b, ato, d) => { soma(b, osc(novo(d), 'sen', t => 46 - 10 * t / d, t => .5 * AMP[ato](t / d), 0), .6); });
    bicho('filhote', {}, { dur: .5, f: 430, F: [[900, 1, 4], [1900, .8, 5]], rouco: .4, sopro: .16 }); bicho('grifo', { v: .75, r: 60, rv: .4 }, {
    dur: .9, f: 720, cur: u => 1.25 - .45 * u, F: [[1500, 1, 4], [2700, .9, 5], [4100, .3, 5]], rouco: .55, sopro: .24, sat: 2 });
    bicho('fenix', { v: .7, r: 70, rv: .6 }, { dur: 1.2, f: 860, cur: u => 1 + .4 * sen(PI * 2 * u), F: [[1700, 1, 4], [3000, .7, 5]], rouco: .12, sopro: .1,
    trem: .02, tv: 11 }, b => { sininho(b, .05, 88, .14, .7); });
  bicho('raposa', {}, { dur: .3, f: 760, F: [[1200, 1, 4], [2500, .7, 5]], rouco: .22, sopro: .12 }); bicho('lebre', { v: .4 }, { dur: .16, f: 1650,
    F: [[2100, 1, 4], [3900, .4, 5]], rouco: .05, sopro: .1 }); bicho('cervo', { v: .6, r: 50, rv: .5 }, { dur: 1.1, f: 330, F: [[640, 1, 4], [1300, .5, 5]],
    rouco: .18, sopro: .14, trem: .012 }, b => { sininho(b, .1, 88, .06, .8); }); bicho('nuvelha', { v: .5 }, { dur: .72, f: 370, F: [[720, 1, 5], [1750, .7,
    6], [2700, .3, 6]], rouco: .18, sopro: .1, trem: .035, tv: 8 }); bicho('capivara', { v: .34 }, { dur: .42, f: 540, cur: u => 1 + .3 * u, F: [[900, 1, 4],
    [1900, .3, 5]], rouco: .1, sopro: .08, sil: 3 });
  bicho('cultista', {}, { dur: .9, f: 104, F: [[430, 1, 5], [800, .6, 6], [2500, .16, 6]], rouco: .3, sopro: .24, sil: 3, sat: 1.3 });
    bicho('oni', { v: .95, r: 80, rv: .4 }, { dur: 1.3, f: 78, F: [[560, 1, 3], [1080, .9, 4], [2500, .4, 5]], rouco: .95, sopro: .25, sil: 0, sat: 2.8 });
    bicho('general', { v: .8, r: 70, rv: .4 }, { dur: .7, f: 230, F: [[820, 1, 4], [1350, .8, 5], [2900, .4, 6]], rouco: .35, sopro: .16, sat: 1.8 }, (b,
    ato) => { if (ato !== 'dor') soma(b, vulto(.6, 900, .6, .2), .4); }); bicho('rei', { v: .85, r: 90, rv: .6 }, { dur: 1.4, f: 92, F: [[420, 1, 4], [900,
    .7, 5], [2600, .2, 6]], rouco: .3, sopro: .5, sat: 1.4 }, (b, ato, d) => { const g = falha(d, .35); soma(b, molda(g, t => AMP[ato](min(1, t / d))), .22);
    }); bicho('rainha', { v: .8, r: 80, rv: .5 }, { dur: 1.2, f: 390, F: [[700, 1, 4], [1500, .8, 5], [3300, .4, 6]], rouco: .4, sopro: .3, trem: .03,
    tv: 6 }, b => { graos(b, 20, 0, .7, () => [molda(filtra(chia(.04), 'hp', 2600), cai(.03)), .2]); });
  bicho('skaldrun', { v: .95, r: 110, rv: .6 }, { dur: 2, f: 96, F: [[520, 1, 3], [1400, .9, 4], [3300, .5, 5]], rouco: .8, sopro: .45, sat: 2.4 }, b => {
    graos(b, 16, 0, 1, () => caco(entre(2200, 5200), .2, .12)); }); bicho('devorador', { v: .95, r: 110, rv: .4 }, { dur: 1.8, f: 44, F: [[210, 1, 2], [560,
    .9, 3], [1500, .4, 4]], rouco: 1, sopro: .6, sat: 3 }); bicho('serpente', { v: .7, r: 50 }, { dur: 1.1, f: 170, F: [[600, 1, 4], [1300, .5, 5]],
    rouco: .2, sopro: .5, trem: .02, tv: 5 }, (b, a, d) => { soma(b, vulto(d, 5200, .7, .3), .3); for (let i = 0; i < 8; i++) bolha(b, rnd() * d * .7,
    entre(300, 900), .14); });
  bicho('dragao_longo', { v: .8, r: 120, rv: .7 }, { dur: 2.4, f: 150, cur: u => 1 + .3 * sen(PI * 3 * u), F: [[560, 1, 4], [1200, .6, 5], [2600, .2, 6]],
    rouco: .35, sopro: .2, trem: .015, tv: 5 }); bicho('espectro', { v: .6, r: 40, rv: .7 }, { dur: 1.3, f: 210, F: [[350, 1, 7], [720, .5, 8], [2600, .1,
    8]], rouco: 0, sopro: .5, trem: .03, tv: 4.5, sat: 1 }); bicho('pip', { v: .34, r: 0, rv: .16, j: .08 }, { dur: .2, f: 980, cur: u => .9 + .5 * u,
    F: [[1500, 1, 4], [3100, .4, 5]], rouco: 0, sopro: .06, sat: 1 });
  bicho('gosma', { v: .5 }, ato => ({ dur: ato === 'morte' ? .5 : .34 }), (b, ato, d) => { const n = ato === 'morte' ? 12 : 4;
    for (let i = 0; i < n; i++) bolha(b, rnd() * d * .7, entre(150, 480) * (ato === 'dor' ? 1.6 : 1), entre(.4, .9), entre(.07, .14));
    osc(b, 'sen', t => (ato === 'ataque' ? 190 : 130) * (1 + 1.2 * sen(PI * min(1, t / d))), t => .5 * sen(PI * min(1, t / d)), 0);
    soma(b, vulto(d, 700, .8, .3), .5); return borda(b, .002, .05); }); bicho('esqueleto', { v: .5 }, ato => ({ dur: ato === 'morte' ? .8 : .45 }), (b, ato,
    d) => { graos(b, ato === 'morte' ? 30 : 10, 0, d, () => { const c = novo(.08), f = entre(700, 1500); modos(c, [[f, .8, .05], [f * 2.3, .4, .03]]);
    return [c, entre(.4, 1)]; }); if (ato === 'ataque') soma(b, vulto(.25, 1500, 1, .3), .5); return b; });
  bicho('sombra', { v: .55, rv: .6 }, ato => ({ dur: ato === 'dor' ? .8 : 1.1 }), (b, ato, d) => { const r = chia(d), s = novo(d);
    for (const [f, g] of [[t => 500 + 700 * sen(PI * 2 * t / d), 1], [t => 1500 - 500 * sen(PI * 3 * t / d), .7], [2900, .4]]) soma(s,
    filtra(Float32Array.from(r), 'bp', f, 5), g); molda(s, t => pow(ato === 'dor' ? 1 - t / d : t / d, 1.5) * (t > d - .06 ? (d - t) / .06 : 1));
    soma(b, s, 1.4); osc(b, 'serra', t => 72 + 20 * t, t => .16 * sen(PI * min(1, t / d)), 0); return filtra(b, 'lp', 5200); });
    bicho('lanterna', { v: .46, rv: .4 }, ato => ({ dur: .6 }), (b, ato, d) => { for (let i = 0; i < 4; i++) sininho(b, i * .085, (ato === 'dor' ? 90
    : 79) + (i % 2 ? 3 : 0) + i, .3, .2); crepita(b, 14, d, .5); return b; });
  bicho('aranha', { v: .46 }, ato => ({ dur: .55 }), (b, ato, d) => { graos(b, ato === 'morte' ? 40 : 22, 0, d, () => [molda(filtra(chia(.014), 'bp',
    entre(2600, 5600), 3), cai(.009)), .8]); soma(b, vulto(d, 4600, 1, .3), ato === 'voz' ? .3 : .8); return b; }); bicho('escorpiao', { v: .5 }, ato => ({
    dur: .55 }), (b, ato, d) => { for (let i = 0; i < 6; i++) modos(b, [[entre(900, 1500), .6, .03], [entre(2100, 3200), .5, .025]],
    i * d / 7 + rnd() * .02); soma(b, vulto(d, 3300, .9, .4), .5); return b; });
  bicho('golem', { v: .72, r: 44, rv: .3 }, ato => ({ dur: 1, f: 52, F: [[190, 1, 3], [420, .7, 4], [900, .3, 4]], rouco: .7, sopro: .1, sat: 1.8 }), (b,
    ato, d) => { graos(b, 26, 0, d * .8, () => caco(entre(200, 900), .06, .5)); soma(b, vulto(d, 330, .7, .3), .8); });
    bicho('colosso', { v: .95, r: 100, rv: .5 }, { dur: 1.9, f: 40, F: [[160, 1, 3], [380, .8, 4], [820, .3, 4]], rouco: .8, sopro: .14, sat: 2.4 }, (b, ato,
    d) => { graos(b, 40, 0, d * .8, () => caco(entre(130, 700), .09, .5)); soma(b, vulto(d, 220, .6, .3), 1); });
  bicho('automato', { v: .55, r: 34 }, ato => ({ dur: .6 }), (b, ato, d) => { modos(b, [[340, .5, .2], [910, .5, .25], [2140, .3, .2]].map(([f, a,
    t]) => [f * entre(.93, 1.07), a, t])); osc(b, 'pulso', t => (ato === 'dor' ? 620 : 210) * (floor(t * 14) % 2 ? 1.5 : 1), t => .22 * AMP[ato](min(1,
    t / d))); const r = filtra(chia(d), 'hp', 2600); molda(r, t => .5 * exp(-abs(t - .2) / .07)); soma(b, r, 1); return b; });
    bicho('tita', { v: .95, r: 100, rv: .4 }, ato => ({ dur: 1.6 }), (b, ato, d) => { for (const [f, a] of [[58, .5], [87, .35], [116.5, .3], [174,
    .2]]) osc(b, 'serra', t => f * CONT[ato](min(1, t / d)), t => a * AMP[ato](min(1, t / d))); filtra(b, 'lp', 1500, 1);
    modos(b, [[210, .5, .5], [640, .4, .4], [1490, .2, .3]]); soma(b, vulto(d, 4200, .7, .5), .5); return satura(b, 1.8); });
  bicho('cavaleiro', { v: .62, r: 34, rv: .4 }, { dur: .8, f: 84, F: [[380, 1, 4], [780, .8, 5], [2100, .3, 5]], rouco: .5, sopro: .4, sat: 1.8 }, (b,
    ato) => { for (let i = 0; i < 3; i++) modos(b, [[entre(900, 1400), .1, .12], [entre(2300, 3400), .08, .1]], rnd() * .3); });
    bicho('olho', { v: .46, rv: .4 }, ato => ({ dur: .7 }), (b, ato, d) => { osc(b, 'sen', t => 520 * CONT[ato](min(1, t / d)) * (1 + .09 * sen(TAU * 9 *
    t)), t => .5 * AMP[ato](min(1, t / d)), 0); for (let i = 0; i < 5; i++) bolha(b, rnd() * d * .5, entre(220, 600), .4, .07); return b; });
    bicho('ruido', { v: .5 }, ato => ({ dur: ato === 'morte' ? 1 : .5 }), (b, ato, d) => { const g = falha(d, .6); molda(g, t => AMP[ato](min(1, t / d)));
    soma(b, g, .8); return b; });
  bicho('arraia', { v: .42, r: 60, rv: .7 }, ato => ({ dur: 1.6 }), (b, ato, d) => { for (const [k, a] of [[1, .5], [2.01, .2], [3, .1]]) osc(b, 'sen',
    t => 294 * k * CONT[ato](min(1, t / d)), t => a * sen(PI * min(1, t / d)), 0); soma(b, vulto(d, 1200, .8, .5), .3); return borda(b, .05, .2); });
    fx('baleia', { n: 3, v: .9, r: 420, j: .03, rv: 1 }, k => { const d = 5.2, b = novo(d), C = [curva([0, 1], [.25, 1.5], [.5, 1.32], [.8, 2], [1, 1.6]),
    curva([0, 2], [.3, 1.2], [.55, 1.5], [1, .9]), curva([0, 1.2], [.2, 1.2], [.45, 1.8], [.7, 1.1], [1, 1.3])][k % 3], f = entre(92, 108);
    for (const [h, a] of [[1, .7], [2, .42], [3, .24], [4, .12], [5, .06]]) osc(b, 'sen', t => f * h * C(t / d) * (1 + .006 * sen(TAU * 4 * t)),
    t => a * pow(sen(PI * min(1, t / d)), .8) * (1 + .2 * sen(TAU * .9 * t + h)), 0); soma(b, vulto(d, 420, 1, .5), .16); return borda(b, .2, .6); });
  // pássaros e vozes soltas do ambiente
  const pio = (b, t, f0, f1, d, g, tr = 0) => soma(b, osc(novo(d), 'sen', u => f0 + (f1 - f0) * u / d + tr * sen(TAU * 38 * u), u => sen(PI * min(1, u / d)),
    0), g, t); const canto = [b => { for (let i = 0; i < 5; i++) pio(b, i * .13, 3300 + i * 160, 4200 + i * 100, .08, .5);
    }, b => { pio(b, 0, 2600, 2500, .22, .5); pio(b, .28, 3500, 3400, .16, .5); pio(b, .48, 2900, 2200, .3, .5); }, b => { for (let i = 0; i < 9; i++) pio(b,
    i * .06, 4600, 3800, .045, .42); pio(b, .62, 3000, 4400, .16, .5); }, b => { pio(b, 0, 2300, 3100, .3, .5, 160); pio(b, .4, 3100, 2700, .34, .45, 200);
    }, b => { for (const [t, f] of [[0, 3136], [.17, 3951], [.34, 3520], [.6, 4699]]) pio(b, t, f, f * 1.02, .13, .5); }];
  fx('passaro', { n: 5, v: .26, r: 42, j: .08, rv: .3 }, k => { const b = novo(1); canto[k % 5](b); return borda(b, .001, .1); });
    for (const a of ['ataque', 'dor', 'morte']) fx('passaro_' + a, { n: 2, v: .34, r: 30 }, () => { const b = novo(.35);
    for (let i = 0; i < 3; i++) pio(b, i * .08, 4200, 3000, .07, .6, 300); return b; }); fx('gaivota', { n: 2, v: .3, r: 90, rv: .4 }, () => {
    const b = novo(1.5); for (let i = 0; i < 3; i++) soma(b, garganta(.36, { f: t => 900 * (1.2 - .5 * t / .36), F: [[1500, 1, 4], [2700, .7, 5]], rouco: .3,
    sopro: .1, amp: t => sen(PI * t / .36) }), .8 - i * .14, i * .42); return b; }); fx('coruja', { n: 2, v: .34, r: 90, rv: .6 }, () => {
    const b = novo(1.6); for (const [t, d] of [[0, .22], [.42, .16], [.66, .5]]) soma(b, osc(novo(d), 'sen', u => 370 * (1 - .08 * u / d),
    u => pot(sen(PI * u / d), .7), 0), .7, t); filtra(b, 'lp', 1100); return b; });
  fx('gota', { n: 4, v: .3, r: 24, j: .14, rv: .9 }, () => { const b = novo(.3); bolha(b, 0, entre(700, 1500), 1, .05);
    bolha(b, .05, entre(1100, 1900), .4, .04); return b; }); fx('sapo', { n: 3, v: .26, r: 34, j: .1 }, () => { const b = novo(.5);
    for (let i = 0; i < 2; i++) soma(b, garganta(.17, { f: () => entre(120, 126), F: [[620, 1, 5], [1500, .5, 6]], rouco: .9, sopro: .04,
    amp: t => sen(PI * t / .17) }), 1, i * .22); return b; }); fx('grilo', { n: 3, v: .1, r: 26, j: .05 }, () => { const b = novo(.5), f = entre(4100, 4900);
    for (let i = 0; i < 4; i++) pio(b, i * .062, f, f * .99, .036, .6); return b; }); fx('sino', { n: 1, v: .7, r: 170, j: .004, rv: .7 }, () => {
    const b = novo(5), f = 196; modos(b, [[f * .5, .5, 5], [f, .8, 4], [f * 1.19, .42, 3], [f * 1.5, .3, 2.4], [f * 2, .8, 2.8], [f * 2.52, .24, 1.5],
    [f * 3.01, .28, 1.2], [f * 4.17, .2, .8], [f * 5.4, .1, .5]]); estouro(b, 0, 2100, .8, .03, .5); return borda(b, .0006, 1.2); });

  // tempo, máquinas e veículos
  fx('trovao', { n: 3, v: .9, r: 0, j: .06, rv: .4 }, () => { const d = 4.2, b = filtra(chia(d, 'marrom'), 'lp', t => 90 + 420 * exp(-t / .8), .7),
    J = agita(60, 6); molda(b, t => min(1, t / .1) * (.4 + .6 * abs(J(t))) * pow(max(0, 1 - t / d), 1.2)); return borda(satura(b, 1.6), .02, 1); });
    fx('trovao_perto', { n: 2, v: 1, r: 0, j: .05, rv: .4 }, () => { const d = 3.6, b = novo(d), J = agita(60, 9);
    for (let i = 0; i < 6; i++) estouro(b, i * entre(.02, .05), entre(1200, 3400), .4, .09, 1.2); const r = filtra(chia(d, 'marrom'), 'lp',
    t => 130 + 2400 * exp(-t / .25), .6); molda(r, t => (.45 + .55 * abs(J(t))) * pow(max(0, 1 - t / d), 1.3)); soma(b, r, 2.4);
    baque(b, .02, 42, 1.2, 1.3, 1.4); return borda(satura(b, 1.8), .0005, .9); });
  fx('vapor', { n: 3, v: .42, r: 30 }, () => { const d = entre(.7, 1.1), b = filtra(filtra(chia(d), 'hp', 1700), 'lp', t => 9500 - 4200 * t / d, .7);
    molda(b, t => min(1, t / .025) * pow(max(0, 1 - t / d), 1.7)); return b; }); fx('apito buzina trem_apito', { n: 1, v: .7, r: 150, j: .01, rv: .6 }, (k,
    nome) => { const d = nome === 'apito' ? .7 : 1.5, M = nome === 'apito' ? [84, 88] : nome === 'buzina' ? [48, 55, 60] : [63, 66, 70, 75], b = novo(d);
    for (const m of M) for (const q of [-4, 4]) osc(b, nome === 'buzina' ? 'serra' : 'tri', t => hz(m) * cent(q - 60 * exp(-t / .05)), .22);
    if (nome === 'buzina') filtra(b, 'lp', 900, .8); soma(b, filtra(chia(d), 'bp', nome === 'buzina' ? 600 : 3200, .8), .16);
    molda(b, t => min(1, t / .05) * (t > d - .16 ? max(0, (d - t) / .16) : 1)); return b; });
  fx('engate', { n: 2, v: .5, r: 24 }, () => { const b = novo(.5); modos(b, [[260, .7, .12], [690, .5, .1], [1520, .3, .08]]);
    modos(b, [[420, .5, .08], [980, .4, .06]], .11); estouro(b, .1, 2400, .8, .03, .4); return borda(b, .0005, .08); });
    fx('corda', { n: 2, v: .42, r: 20 }, () => { const b = novo(.7); graos(b, 30, 0, .5, (i, t) => [molda(filtra(chia(.025), 'bp', 500 + 700 * t, 5),
    cai(.015)), .7]); baque(b, .5, 120, .08, .6); return b; }); fx('pousar', { n: 2, v: .6, r: 40 }, () => { const b = novo(.9);
    baque(b, 0, 62, .3, 1.2, .8); modos(b, [[230, .3, .2], [540, .2, .14]]); soma(b, vulto(.7, 900, .6, .12), .5); return borda(b, .0008, .2); });
  const cama = (nome, o, d, faz) => fx(nome, { v: .4, r: 0, j: 0, rv: .04, l: 1, ...o }, () => { const xf = min(1.2, d * .3), C = [0,
    1].map(c => filtra(faz(d + xf, c), 'hp', 26)), S = laco(C, xf, d + xf, xf); return o.me ? meia(S) : S;
    }), onda = (t, d, k, p = 0) => sen(TAU * k * t / d + p);
  cama('l_chuva', { v: .42 }, 5, d => { const b = filtra(filtra(chia(d), 'hp', 900, .6), 'lp', 8200, .6); molda(b, () => .4);
    graos(b, 340, 0, d, () => [molda(filtra(chia(.02), 'bp', entre(1800, 6400), 2), cai(.012)), entre(.3, 1.2)]);
    for (let i = 0; i < 40; i++) bolha(b, rnd() * d * .98, entre(900, 2200), .1, .03); return b; }); cama('l_chuva_forte', { v: .6 }, 5, d => {
    const b = filtra(chia(d, 'rosa'), 'lp', 5200, .6); soma(b, filtra(chia(d), 'hp', 2400), .3); return b; }); cama('l_vento', { me: 1, v: .34 }, 9, (d,
    c) => { const J = agita(40, .7), K = agita(40, .5), b = filtra(chia(d, 'rosa'), 'bp', t => 380 + 190 * J(t), .9); return molda(b, t => .62 + .38 * K(t));
    }); cama('l_ventania', { me: 1, v: .52 }, 9, () => { const d = 10.2, J = agita(60, 1.1), K = agita(60, .9), b = filtra(chia(d, 'rosa'), 'bp',
    t => 560 + 330 * J(t), 1.4); soma(b, filtra(chia(d), 'bp', t => 1500 + 700 * J(t), 9), .5); return molda(b, t => .6 + .4 * K(t)); });
  cama('l_areia', { v: .4 }, 7, d => { const J = agita(50, 1), b = filtra(chia(d), 'bp', t => 2600 + 900 * J(t), .7);
    return molda(b, t => .55 + .45 * J(t + 1)); }); cama('l_rio', { me: 1, v: .4 }, 6, d => { const b = filtra(chia(d, 'rosa'), 'bp', 760, .5);
    for (let i = 0; i < 150; i++) bolha(b, rnd() * (d - .2), entre(300, 1300), entre(.05, .22), entre(.03, .08)); return b; });
    cama('l_mar', { me: 1, v: .5 }, 14, (d, c) => { const b = filtra(chia(d, 'rosa'), 'lp', t => 380 + 1900 * pow(max(0, onda(t, 14, 2, c * .5)), 2), .6);
    return molda(b, t => .3 + .7 * pow(max(0, .5 + .5 * onda(t, 14, 2, c * .5)), 1.7)); }); cama('l_fogo', { v: .4, r: 18 }, 5, d => { const J = agita(90,
    11), b = filtra(chia(d, 'marrom'), 'lp', 420); molda(b, t => .9 + .4 * J(t)); soma(b, filtra(chia(d), 'bp', 1100, .6), .05);
    graos(b, 70, 0, d, () => [molda(filtra(chia(.02), 'bp', entre(1200, 5200), 2), cai(.008)), entre(.2, 1.4)]); return b; });
  cama('l_lava', { me: 1, v: .5, r: 24 }, 7, d => { const b = molda(filtra(chia(d, 'marrom'), 'lp', 190), () => .5);
    for (let i = 0; i < 26; i++) bolha(b, rnd() * (d - .4), entre(60, 170), entre(.3, .8), entre(.1, .22)); return b; });
    cama('l_caverna', { me: 1, v: .34 }, 10, (d, c) => { const b = filtra(chia(d, 'marrom'), 'lp', 150); osc(b, 'sen', t => 73 + .6 * onda(t, 10, 1),
    t => .12 + .06 * onda(t, 10, 2, c)); soma(b, filtra(chia(d, 'rosa'), 'bp', 240, 6), .3); return b; }); cama('l_floresta', { v: .26 }, 8, d => {
    const J = agita(50, .8), b = filtra(chia(d), 'hp', 2600, .6); return molda(filtra(b, 'lp', 7800), t => .4 + .5 * max(0, J(t))); });
    cama('l_grilos', { v: .16 }, 6, (d, c) => { const b = novo(d); for (let k = 0; k < 5; k++) { const f = entre(3900, 5200), T = entre(.42, .75),
    a = entre(.2, .6); for (let t = rnd() * T; t < d - .3; t += T) for (let i = 0; i < 3; i++) pio(b, t + i * .055, f, f * .995, .034, a); } return b; });
  const murmura = (d, n, g) => { const b = novo(d); for (let i = 0; i < n; i++) { const dur = entre(.16, .34), f = entre(105, 250), V = VOG[['a', 'e', 'o',
    'i', 'u'][floor(rnd() * 5)]], s = garganta(dur, { f: t => f * (1.05 - .15 * t / dur), F: V.slice(0, 3).map(([a, q, w]) => [a, pow(10, q / 20), 6]),
    rouco: .1, sopro: .1, amp: t => sen(PI * t / dur), sat: 1 }); soma(b, s, entre(.2, 1) * g, rnd() * (d - dur)); } return b; };
    cama('l_cidade', { me: 1, v: .22, rv: .2 }, 9, d => { const b = murmura(d, 90, .4); filtra(b, 'lp', 1700, .6); soma(b, filtra(chia(d, 'rosa'), 'bp', 420,
    .6), .12); for (let i = 0; i < 9; i++) modos(b, [[entre(900, 2600), .12, .08]], rnd() * (d - .3)); return b; }); cama('l_neon', { v: .2 }, 6, (d, c) => {
    const b = novo(d); for (const [f, a] of [[100, .3], [200, .22], [300, .12], [500, .07], [700, .04]]) osc(b, 'sen', f + (c ? .2 : 0), a, 0);
    soma(b, filtra(chia(d), 'bp', 7000, 3), .03); graos(b, 9, 0, d, () => [molda(filtra(chia(.03), 'hp', 3000), cai(.012)), .5]);
    soma(b, filtra(chia(d, 'marrom'), 'lp', 120), .5); return b; });
  cama('l_abismo', { me: 1, v: .44 }, 12, (d, c) => { const b = filtra(chia(d, 'marrom'), 'lp', 130); for (const [f, a] of [[36.7, .3], [55, .2], [58.3,
    .12]]) osc(b, 'sen', t => f + .3 * onda(t, 12, 1, c), t => a * (.7 + .3 * onda(t, 12, 2, c * 2)));
    soma(b, filtra(chia(d, 'rosa'), 'bp', t => 300 + 120 * onda(t, 12, 1), 7), .5); return b; }); cama('l_astral', { me: 1, v: .22, rv: .4 }, 12, (d, c) => {
    const b = novo(d); for (const [m, k] of [[64, 1], [71, 2], [76, 3], [83, 2], [88, 5]]) osc(b, 'sen', hz(m) * cent(c ? 4 : -4),
    t => .2 * pow(.5 + .5 * onda(t, 12, k, k + c), 2)); soma(b, filtra(chia(d), 'bp', t => 5200 + 1200 * onda(t, 12, 1), 5), .1); return b; });
  cama('l_motor', { me: 1, v: .5, r: 40 }, 2, (d, c) => { const b = novo(d), f = 44; osc(b, 'serra', t => f * (1 + .01 * onda(t, 2, 4)), .5, 0);
    osc(b, 'pulso', f * .5, .5, 0, .3); filtra(b, 'lp', 900, 1.2); for (let t = 0; t < d; t += 1 / 11) soma(b, molda(filtra(chia(.06), 'bp', 1500, .8),
    cai(.03)), .34, t || 0); return satura(b, 1.6); }); cama('l_helice', { me: 1, v: .5, r: 90 }, 4, d => { const b = filtra(chia(d, 'marrom'), 'lp', 300);
    osc(b, 'serra', 55, .2, 0); osc(b, 'serra', 82.6, .12, 0); filtra(b, 'lp', 700); return molda(b, t => .55 + .45 * pow(.5 + .5 * sen(TAU * 7 * t), 2));
    }); cama('l_mecha', { me: 1, v: .4, r: 40 }, 3, d => { const b = novo(d); osc(b, 'pulso', 62, .4, 0, .4); osc(b, 'sen', t => 310 + 8 * onda(t, 3, 3), .1,
    0); filtra(b, 'lp', 800); soma(b, filtra(chia(d), 'hp', 3000), .04); return b; }); cama('l_trem', { me: 1, v: .6, r: 90 }, 3, d => {
    const b = molda(filtra(chia(d, 'marrom'), 'lp', 420), () => .45); for (let t = .1; t < d - .2; t += .75) for (const u of [0, .11]) { baque(b, t + u, 90,
    .1, .8); modos(b, [[640, .2, .06], [1480, .12, .05]], t + u); } return b; });
  cama('l_portal', { me: 1, v: .4, r: 20, rv: .5 }, 8, (d, c) => { const b = novo(d); for (const [m, k] of [[45, 1], [52, 2], [57, 1], [61, 3]]) osc(b,
    'serra', hz(m) * cent(c ? 6 : -6), t => .14 * (.6 + .4 * onda(t, 8, k, c))); filtra(b, 'lp', t => 600 + 380 * onda(t, 8, 2, c), 2.2);
    soma(b, filtra(chia(d), 'bp', t => 2400 + 900 * onda(t, 8, 3), 5), .2); return b; }); cama('l_agua_dentro', { me: 1, v: .5 }, 7, d => {
    const b = filtra(chia(d, 'marrom'), 'lp', 260); for (let i = 0; i < 24; i++) bolha(b, rnd() * (d - .3), entre(160, 520), entre(.1, .35), entre(.06,
    .14)); return b; }); cama('l_magia', { v: .34, r: 24, rv: .4 }, 4, (d, c) => { const b = novo(d); osc(b, 'tri', t => 330 + 3 * onda(t, 4, 5), .3, 0);
    osc(b, 'tri', t => 495 + 4 * onda(t, 4, 7, c), .2, 0); soma(b, filtra(chia(d), 'bp', t => 3200 + 900 * onda(t, 4, 2), 5), .4); return b; });

  fx('motor', { n: 2, v: .55, r: 40 }, () => { const d = 1.1, b = novo(d), f = t => 40 + 46 * sen(PI * min(1, t / d)); osc(b, 'serra', f, .5, 0);
    osc(b, 'pulso', t => f(t) * .5, .5, 0, .3); filtra(b, 'lp', t => 500 + 1300 * sen(PI * min(1, t / d)), 1.2); soma(b, filtra(chia(d), 'bp', 1500, .8),
    .2); molda(b, t => pot(sen(PI * min(1, t / d)), .5)); return borda(satura(b, 1.6), .01, .1); });
  fx('trem', { n: 1, v: .8, r: 140, rv: .5 }, () => { const d = 3.6, b = molda(filtra(chia(d, 'marrom'), 'lp', 620), () => .8);
    for (let t = .1; t < d - .2; t += .3) for (const u of [0, .07]) { baque(b, t + u, 88, .1, .9); modos(b, [[640, .3, .06], [1480, .18, .05]], t + u);
    } soma(b, vulto(d, 1900, .7, .5), .7); return borda(molda(b, t => pot(sen(PI * min(1, t / d)), 1.4)), .02, .3); });

  // pedidos dos chefes, das telas e do mundo
  fx('areia', { n: 3, v: .6, r: 60 }, () => { const b = novo(1.1); soma(b, vulto(1, t => 2100 - 1300 * t, .5, .12, 1.5), 1.3); baque(b, .001, 58, .3, 1, .8);
    graos(b, 60, .05, .8, () => [molda(filtra(chia(.02), 'hp', entre(2200, 5200)), cai(.012)), .22]); return borda(b, .002, .2); });
  fx('casco', { n: 4, v: .4, r: 30, j: .07, rv: .1 }, () => { const b = novo(.34); for (const [t, g] of [[.001, 1], [entre(.085, .11), .7]]) {
    baque(b, t, entre(125, 150), .06, .9 * g, .7); modos(b, [[entre(400, 460), .4 * g, .05], [entre(900, 1050), .26 * g, .035]], t);
    estouro(b, t, 1500, .9, .03, .4 * g); } return borda(b, .0006, .05); });
  fx('cuspe', { n: 2, v: .72, r: 60, rv: .25 }, () => { const d = .9, b = garganta(d, { f: t => 92 + 60 * t, F: [[t => 380 + 900 * min(1, t / .25), 1, 3],
    [1500, .6, 4]], rouco: .9, sopro: .4, amp: t => min(1, t / .02) * exp(-t / .16), sat: 2 }); soma(b, vulto(.6, t => 700 + 2600 * t, .7, .2), 1, .1);
    for (let i = 0; i < 14; i++) bolha(b, .08 + rnd() * .5, entre(220, 900), entre(.15, .4), entre(.04, .09)); return borda(b, .002, .15); });
  fx('engole', { v: .85, r: 70, rv: .3 }, () => { const b = novo(1.5); osc(b, 'sen', t => 300 * exp(-t / .3) + 46, t => t < .04 ? t / .04
    : .9 * exp(-(t - .04) / .34), 0); for (const [t, f] of [[.05, 240], [.3, 190], [.52, 140]]) bolha(b, t, f, .8, .16); baque(b, .62, 44, .7, 1.4, 1);
    soma(b, vulto(.6, 420, .6, .3), .9); return borda(satura(b, 1.4), .002, .3); });
  fx('mordida', { n: 2, v: .85, r: 60, rv: .25 }, () => { const b = novo(.9); soma(b, vulto(.16, 900, .7, .8), .8); baque(b, .12, 62, .3, 1.5, 1.4);
    estouro(b, .12, 2300, .5, .06, 1.4); graos(b, 26, .12, .5, () => caco(entre(700, 2600), .04, .5)); return borda(satura(b, 1.6), .002, .15); });
  fx('pavio', { v: .5, r: 30, rv: .08 }, () => { const d = 3.8, J = agita(120, 40), b = filtra(filtra(chia(d), 'hp', 2600, .7), 'lp', t => 6000 + 1200 * t,
    .7); molda(b, t => min(1, t / .03) * (.45 + .55 * abs(J(t))) * (.55 + .45 * t / d)); graos(b, 60, 0, d, () => [molda(filtra(chia(.012), 'bp', entre(2500,
    7000), 2), cai(.007)), .8]); return borda(b, .002, .05); });
  fx('apagao', { v: .85, r: 0, rv: .5 }, () => { const b = novo(2.4), f = t => 24 + 200 * exp(-t / .42); osc(b, 'serra', f, t => .5 * exp(-t / .7), 0);
    osc(b, 'pulso', t => f(t) * 1.5, t => .22 * exp(-t / .5), 0); filtra(b, 'lp', t => 160 + 3600 * exp(-t / .4), 1.1); estouro(b, .002, 2400, .6, .03, 1.1);
    modos(b, [[310, .4, .12], [790, .3, .08]], .002); baque(b, .5, 40, 1.2, .9, .5); return borda(b, .0008, .5); });
  fx('lua', { v: .8, r: 0, rv: .8 }, () => { const b = novo(4.6); modos(b, [[110, .6, 4], [220.6, .5, 3.4], [261, .32, 2.8], [329, .26, 2.4], [466, .2, 1.8],
    [932, .08, .8]], .01); for (const [m, a] of [[45, .12], [52, .09], [53, .07]]) osc(b, 'serra', t => hz(m) * (1 + .003 * sen(TAU * 4.2 * t)),
    t => a * pot(sen(PI * min(1, t / 4.4)), 1.3)); filtra(b, 'lp', 1700, .7); soma(b, vulto(3.6, t => 260 + 420 * sen(PI * t / 3.6), 1.6, .5), .5);
    return borda(b, .004, 1); });
  fx('rasgo', { v: .9, r: 130, rv: .7 }, () => { const b = novo(2.6), J = agita(200, 75); const r = chia(1.1); filtra(r, 'bp', t => 700 + 5200 * pow(t / 1.1,
    1.6), .9); molda(r, t => (J(t) > -.2 ? 1 : .2) * pot(sen(PI * min(1, t / 1.05)), .7)); soma(b, r, 1.2); osc(b, 'serra', t => 46 + 210 * exp(-t / .5),
    t => .5 * exp(-t / .8), 0); baque(b, .95, 38, 1.4, 1.6, 1.6); [81, 80, 87, 86].forEach((m, i) => sininho(b, 1 + i * .06, m, .16, 1.3));
    return borda(satura(b, 1.3), .002, .6); });
  fx('veu', { v: .42, r: 0, rv: .7 }, () => { const b = novo(1.9); soma(b, vulto(1.3, t => 1100 + 3300 * sen(PI * t / 1.3), 1, .4, 1.4), .7);
    [81, 88, 86, 84].forEach((m, i) => sininho(b, .12 + i * .13, m, .16, 1.2)); return borda(b, .01, .5); });
  fx('ui_grande', { v: .66, r: 0, j: .004, rv: .5 }, () => { const b = novo(2.6); baque(b, .001, 65, .9, .8, .6);
    [60, 67, 72, 76, 79, 84].forEach((m, i) => { sininho(b, .02 + i * .035, m + 12, .24, 1.8); nota(b, .02 + i * .035, m, .16, .9, 'tri'); });
    soma(b, vulto(.9, t => 900 + 5600 * t, 1.3, .25), .5); return borda(b, .001, .7); });
  fx('derrota', { v: .6, r: 0, j: .004, rv: .7 }, () => { const b = novo(4.4); [[57, 0], [53, .55], [50, 1.1], [45, 1.75]].forEach(([m, t]) => {
    modos(b, [[hz(m), .5, 2.6], [hz(m) * 2.001, .22, 1.7], [hz(m) * 3.004, .09, 1], [hz(m) * 4.01, .05, .6]], t || 0); }); baque(b, 1.75, 41, 1.8, .7, .3);
    soma(b, vulto(3.8, 300, .7, .5), .3); return borda(b, .004, 1.2); });
  fx('dorme', { v: .5, r: 0, j: .004, rv: .7 }, () => { const b = novo(3.6); [[84, 0], [79, .32], [76, .64], [72, .96], [79, 1.5], [72, 1.9]].forEach(([m,
    t]) => sininho(b, t + .001, m, .3, 1.6)); soma(b, vulto(2.8, t => 700 - 130 * t, .8, .35), .2); return borda(b, .003, 1); });
  fx('guarda', { n: 3, v: .5, r: 36, rv: .2 }, k => { const d = [.3, .42, .26][k], f0 = [148, 132, 170][k];
    return garganta(d, { f: t => f0 * (1.22 - .4 * t / d), F: [[t => 480 + 180 * min(1, t / .1), 1, 4], [t => 1750 - 500 * (k === 1) * t / d, .55, 6], [2600,
    .22, 6]], rouco: .22, sopro: .12, larg: .32, amp: t => min(1, t / .014) * pot(1 - t / d, .55), sat: 1.5 }); });

  // balbucio das falas: cinco vogais em três registros, com um sopro de consoante na frente
  const REG = { g: [112, .86], m: [205, 1.04], f: [335, 1.22] }; for (const g in REG) for (const v of ['a', 'e', 'i', 'o', 'u']) fx('v_' + g + v, {
    n: 2, v: .4, r: 0, j: .03, rv: .06 }, k => { const [f, esc] = REG[g], d = .15, b = garganta(d, { f: t => f * (1.07 - .12 * t / d), F: VOG[v].slice(0,
    4).map(([a, q, w], i) => [t => a * esc * (i === 1 && t < .035 ? .82 + .18 * t / .035 : 1), pow(10, q / 20), i ? 9 : 5]), rouco: .03, sopro: .045,
    larg: .36, amp: t => min(1, t / .016) * (t > .085 ? pow(max(0, 1 - (t - .085) / .065), 1.3) : 1), sat: 1.1 });
    if (k) estouro(b, 0, g === 'f' ? 5200 : 3600, .9, .014, .12); return b; });

  function efeito(nome, k = 0) { const d = SOM[nome]; if (!d) throw new Error('efeito ' + nome); semente(nome + '#' + k); let S = d.faz(k);
    if (S instanceof Float32Array) S = { c: [S] }; else if (Array.isArray(S)) S = { c: S }; ajusta(S, d.l ? .1 : .17, d.l ? .8 : .07); let p = 0;
    for (const c of S.c) p = max(p, pico(c)); if (p > 1.25) for (const c of S.c) for (let i = 0; i < c.length; i++) c[i] *= 1.25 / p; S.sr = S.sr || SR;
    return S; }

  return { SR, INST, SOM, instrumento, efeito, sala, novo, chia, osc, filtra, modos, corda, molda, soma, borda, cai, curva };
};

// =====================================================================================================================
// 2. PARTITURA — da escrita em texto para a lista de notas
// =====================================================================================================================
/* Melodia: 'a4/1.5 e5/.5 d5 c5 | ...'  nota+oitava/duração em tempos (a duração vale até mudar; r = pausa; | separa compassos e é conferido).
     sinais no fim da nota: ! curta · ' acento · ~ chega deslizando · * repicada · ^ apojatura de cima
   Harmonia: 'Fmaj7 G Em7 Am' um acorde por compasso, ou 'G:2 A:2' com a duração em tempos.
   Camada: 'instrumento papel opções', separadas por ';'. Papéis:
     m melodia · c contracanto · cama acordes longos · guia uma nota-guia por acorde · ped nota pedal
     arp:NOME arpejo · bx:NOME baixo · bat:NOME bateria
     opções: v.6 volume · o1 oitava acima · p-.3 estéreo · r.5 reverberação · e.3 eco · c62 centro da cama · n3 vozes
             b48 base do arpejo · h segunda voz abaixo da melodia · s notas curtas
   Forma: [['A', camadas, 'opções'], ...]  opções: v.9 força · tom2 modula · cresce · prato · sobe · vira */
const NOTA = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, midi = s => { const m = /^([a-g])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error('nota ' + s);
  return NOTA[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const QUAL_ = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], 9: [0,
  4, 7, 10, 14], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], sus2: [0, 2, 7], sus4: [0, 5, 7],
  '7sus4': [0, 5, 7, 10], '9sus4': [0, 5, 7, 10, 14], 6: [0, 4, 7, 9], 69: [0, 4, 7, 9, 14], m6: [0, 3, 7, 9], dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0,
    3, 6, 10], aug: [0, 4, 8], 5: [0, 7], '7b9': [0, 4, 7, 10, 13], 13: [0, 4, 10, 14, 21], 'maj7#11': [0, 4, 7, 11, 18], mmaj7: [0, 3, 7, 11] };
function acorde(s, tom) { const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s); if (!m || !QUAL_[m[3]]) throw new Error('acorde ' + s);
  const pc = (a, b) => (NOTA[a.toLowerCase()] + (b === '#' ? 1 : b === 'b' ? -1 : 0) + tom + 24) % 12, r = pc(m[1], m[2]);
  return { nome: s, r, b: m[4] ? pc(m[4], m[5]) : r, pcs: [...new Set(QUAL_[m[3]].map(q => (q + r) % 12))] }; }
function harmonia(txt, comp, tom = 0) { let t = 0; return txt.trim().split(/[\s|]+/).map(s => { const [a, d] = s.split(':'), c = { t, d: d ? +d : comp,
  ...acorde(a, tom) }; t += c.d; return c; }); }
function melodia(txt, tom = 0) { let t = 0, d = 1; const L = []; for (const s of txt.trim().split(/[\s|]+/)) {
  const m = /^([a-g][#b]?\d|r)(?:\/([\d.]+))?([!'~*^]*)$/.exec(s); if (!m) throw new Error('melodia ' + s); if (m[2]) d = +m[2]; if (m[1] !== 'r') L.push({
  t, d, m: midi(m[1]) + tom, s: m[3] }); t += d; } L.dur = t; return L; }

// Arpejos: g = passo em tempos; números sobem pelos sons do acorde a partir do baixo (0); x = acorde inteiro; . = silêncio; _ = segura
const ARP = {
  aberto: [.5, '0 2 3 4 5 4 3 2'], largo: [.5, '0 2 4 . 5 . 4 2'], calmo: [1, '0 2 4 3'], onda: [.25, '0 2 3 4 5 6 7 8 9 8 7 6 5 4 3 2'], sobe: [.25,
    '0 1 2 3 4 5 6 7 8 9 10 11 12 _ _ _'], dedo: [.5, '0 3 2 4 0 5 2 4'], dedo2: [.5, '0 . 3 2 5 . 4 2'],
  sinc: [.5, '0 . 3 4 . 3 5 .'], bossa: [.5, 'x . . x . . x . . . x . . x . .'], bloco: [2, 'x x'], batida: [.5, 'x . x x . x x x'], repica: [.25,
    '3 3 4 3 5 3 4 3 3 3 4 3 5 3 6 5'], galope: [.25, '0 . 0 0 0 . 0 0 0 . 0 0 3 . 2 .'], oitavo: [.5, '3 3 3 3 3 3 3 3'], motor: [.25,
    '0 2 3 2 4 2 3 2 0 2 3 2 5 2 4 2'],
  neon: [.25, '3 5 6 5 7 5 6 5 3 5 6 5 8 7 6 5'], pontos: [1, '4 6 5 7'], raro: [.5, '. . 6 . . . 8 . . . 5 . . 7 . .'], coto: [.5, '0 3 4 5 6 . 5 4'],
    riff: [.5, '0 0 3 0 2 0 3 4'], corte: [.5, 'x . . x . . x .'], chora: [.5, '0 . . 3 4 3 . .'], bot: [.25, '0 . 3 . 2 3 . 0 . 3 2 . 4 . 3 .'],
  valsa: [1, '0 x x'], valsa2: [.5, '0 2 3 4 3 2'], valsa3: [.5, '0 2 4 5 6 4'], valsa4: [.25, '0 2 3 4 5 6 7 8 7 6 5 4'], seis: [1, '0 2 3 4 3 2'],
    seis2: [1, '0 3 4 0 5 4'], seis3: [.5, '0 2 3 4 5 6 7 6 5 4 3 2'], jiga: [1, 'x . x x . x'], sete: [1, '3 5 4 6 5 4 7'], sete2: [1, '0 3 4 0 3 5 4'],
    sete3: [.5, '3 5 7 5 4 6 8 6 5 7 9 7 8 6'],
  cinco: [1, '0 3 2 0 4'], cinco2: [.5, '0 . 3 4 . 3 2 . 5 .'], longo: [4, 'x'], longo3: [3, 'x'], longo6: [6, 'x'], longo7: [7, 'x'], longo5: [5, 'x'],
    tres: [1 / 3, '3 4 5 4 5 6 5 6 7 6 5 4'],
};
// Baixos: r fundamental · 5 quinta · 8 oitava · 3 terça · a aproximação do próximo acorde
const BX = { longo: [4, 'r'], meio: [2, 'r 5'], pop: [.5, 'r . . r 5 . r .'], anda: [1, 'r 5 8 a'], oito: [.5, 'r r r r r r r a'], oitavas: [.5,
  'r 8 r 8 r 8 r 8'], bossa: [.5, 'r . . 5 5 . . r'], galope: [.25, 'r . r r r . r r r . r r r . 5 a'], valsa: [3, 'r'], valsa2: [1, 'r . 5'], seis: [3,
  'r 5'], seis2: [1, 'r . . 5 . a'], jiga: [1, 'r . r 5 . a'], sete: [1, 'r . r . 5 . .'], cinco: [1, 'r . . 5 r'], cinco2: [.5, 'r . . . . . 5 . a .'],
  funk: [.25, 'r . . r . . r . 8 . . r . 5 . a'], synth: [.25, 'r . r r . r r . r . r r . r 8 r'], tango: [.5, 'r . . r 5 . 5 .'], marcha: [1, 'r 5 r 5'],
    pe: [4, 'r'], rock: [.5, 'r r r r r r 5 a'], seis3: [6, 'r'], cinco3: [5, 'r'], sete3: [7, 'r'] };
// Baterias: cada linha cobre um compasso (ou mais: 'xx|yy' alterna). X forte x médio o fraco - fantasma
const BAT = {
  leve: { ganza: '-.o.-.o.-.o.-.oo', pandeiro: '....o.......o...', bumbo: 'x.......o.......' }, passeio: { ganza: 'o.-.o.-.o.-.o.-.',
    aro: '....x.......x..o', bumbo: 'x..o....x.......', pandeiro: '..-...-...-...-.' }, balada: { bumbo: 'X.........o.....', aro: '........x.......',
    conducao: 'o...-...o...-...' }, balada2: { bumbo: 'X.....o.x.o.....', caixa: '....x.......x...', chimbal: 'o.-.o.-.o.-.o.-.' },
  pop: { bumbo: 'X.....x.x.......', caixa: '....X.......X..-', chimbal: 'x.o.x.o.x.o.x.oo' }, rock: { bumbo: 'X..x..x.X..x..x.', caixa: '....X.......X...',
    chimbal: 'x.x.x.x.x.x.x.x.' }, rock2: { bumbo: 'X.x.X.x.X.x.X.xx', caixa: '..X...X...X...X.', conducao: 'x.x.x.x.x.x.x.x.' }, refrao: {
    bumbo: 'X..x..x.X.x...x.', caixa: '....X.......X..o', conducao: 'x.x.x.x.x.x.x.x.', chimbal_a: 'X.......x.......' }, meia: { bumbo: 'X.....x.......x.',
    caixa: '........X.......', conducao: 'x...x...x...x...', taiko: 'X.......x.......' },
  matsuri: { taiko: 'X..x..x.X...x...', shime: 'x.oox.oox.oox.oo', taiko_aro: '..x...x...x...xx' }, matsuri2: { taiko: 'X...X..xX..xX...',
    shime: 'xoxoxoxoxoxoxoxo', palmas: '....x.......x...', crotalo: 'x.......x.......' }, guerra: { taiko: 'X..X..X.X...X.x.', taiko_m: '..x..x.x..xx.x.x',
    shime: 'x-x-x-x-x-x-x-x-' }, guerra2: { taiko: 'X.....X.X.......|X.....X.X..X..X.', taiko_m: '....x.....x.xx..|....x..x..x.xxxx' }, lento: {
    taiko: 'X...............|X.........x.....' },
  tenso: { taiko: 'X.....x.x.......|X.....x.x...x.x.', taiko_m: '...o...o...o..oo', shime: '-.-.o.-.-.-.o.-.' }, tenso3: {
    taiko: 'X...x.......|X...x...x...', taiko_m: '..o...o.o.o.' }, tenso6: { taiko: 'X..x..|X..x.x', taiko_m: '.oo.oo' }, tenso7: { taiko: 'X...x..',
    taiko_m: '..oo.oo' }, tenso5: { taiko: 'X..x.', taiko_m: '.oo.o' }, tensod: { dum: 'X.....X.X.......', tek: '..x.x..x..x.x.xx',
    taiko: 'X...............' },
  maqsum: { dum: 'X.......X.......', tek: '..x...x.....x...', ka: '-..-.-.--.-..-.-' }, saidi: { dum: 'X.....X.X.......', tek: '..x.........x.x.',
    ka: '.-.-.-.-.-.-.-.-', crotalo: 'x...o...x...o...', palmas: '....o.......o...' }, bossa: { ganza: 'o-oo-oo-o-oo-oo-', aro: 'x..x..x....x.x..',
    bumbo: 'x..o....x..o....' }, faroeste: { bumbo: 'X.......X..x....', aro: '....x.......x...', ganza: 'x.oox.oox.oox.oo', guizo: 'o...o...o...o...' },
    marcha: { caixa: 'x..-x.--x..-x---', bumbo: 'X...x...X...x...', prato: '' },
  synth: { bumbo: 'X...x...X...x.x.', caixa80: '....X.......X...', chimbal: 'o-x-o-x-o-x-o-xo' }, synth2: { bumbo: 'X.........x.....',
    caixa80: '........X.......', chimbal: '-.o.-.o.-.o.-.o.' }, valsa: { bumbo: 'x.....', aro: '..o.o.' }, valsa2: { bumbo: 'X.....', caixa: '..o.o-',
    chimbal: 'o-x-x-' }, valsaf: { bigorna: 'x...........|x.......o...', bumbo: 'X...........', vaporzinho: '....x...x...', ganza: '-.-.o.-.o.-.' }, voo: {
    bumbo: 'X.....|X...x.', caixa: '..x.x.|..x.xx', conducao: 'x.xxx.' },
  jiga: { bodhran: 'X.ox.o', pandeiro: '..-..x' }, jiga2: { bodhran: 'X.ox.o|X.oxox', pandeiro: 'o.-x.-', palmas: '...x..' }, mare: { bumbo: 'X..x..',
    caixa: '...x.-', ganza: 'o-oo-o', pandeiro: '..o..o' }, sete: { aro: '....x..', ganza: 'o-o-o--', bumbo: 'x...x..' }, cinco: { bumbo: 'x..o.',
    aro: '..x.x', ganza: 'o-o-o' }, oficina: { bigorna: 'x.......o.......', vaporzinho: '....x.......x.x.', bumbo: 'X...x...X...x...' },
  vira: { tom: '........x.x.xxxx', caixa: 'x.x.x.xxX.X.XXXX', bumbo: 'X...X...X...X...' }, virat: { taiko: 'X...X...X.X.XXXX', taiko_m: 'x.x.x.x.xxxxxxxx' },
    vira6: { bodhran: 'X.XXXX', taiko_m: 'x.xxxx' }, vira3: { taiko_m: 'x...x...x.xx', taiko: 'X.......X...' }, relogio: { aro: 'o...-...o...-...',
    ganza: '..-...-...-...-.' }, abalo: { taiko: 'X.......|X...x...', gongo: 'x.......|........' },
};
const FORCA = { X: 1, x: .74, o: .5, '-': .27 };



function camadas(txt) { return txt.split(';').map(s => s.trim()).filter(Boolean).map(s => { const p = s.split(/\s+/), k = { inst: p[0], papel: p[1] || 'm',
  v: 1, o: 0, p: null, r: null, e: 0 }; if (/^bat:/.test(p[0])) { k.inst = 'bateria'; k.papel = p[0]; p.splice(0, 0, ''); }
  for (const q of p.slice(2)) { const m = /^([vopretcnbhsd])(-?[\d.]*)$/.exec(q); if (!m) throw new Error('opção ' + q + ' em ' + s);
    k[m[1]] = m[2] === '' ? 1 : +m[2]; } const [a, n] = k.papel.split(':'); k.papel = a; k.nome = n; return k; }); }

// Voz da cama: a inversão que menos se mexe em relação ao acorde anterior
function abre(c, centro, n, antes) { let P = c.pcs.slice(); if (P.length > n) P = P.filter((q, i) => i !== (P.length > 4 && n < 4 ? 2 : 0)).slice(0, n);
  let best = null, bc = 1e9; for (let i = 0; i < P.length * 2; i++) { const v = []; let y = centro - 12 + i; while (!P.includes((y + 120) % 12)) y++;
  v.push(y); while (v.length < n) { y++; if (P.includes((y + 120) % 12) && (v.length + 1 < n || true)) v.push(y); }
    const med = v.reduce((a, b) => a + b) / n; let k = abs(med - centro) * .55; if (antes) for (let j = 0; j < n; j++) k += abs(v[j] - (antes[j] ?? v[j]));
      if (v[0] < 50 && v[1] - v[0] < 3) k += 6; if (k < bc) { bc = k; best = v; } } return best; }
const abs = Math.abs;

// Versões de um tema, para a mesma melodia não voltar igual: 0 como escrita · 1 com os solistas trocados · 2 íntima: três seções,
// sem bateria nem metais, um tom abaixo e mais devagar. Só têm versões os temas de lugar (os que trazem `troca`)
const VERSOES = T => T.troca ? 3 : 1, LONGO = { 3: 'valsa', 4: 'longo', 5: 'cinco3', 6: 'seis3', 7: 'sete3' },
  FORTES = /^(metais|guita\w*|timpano|lead|tubo|cordas_s)$/;
function versao(T, v) {
  if (!v || !T.troca) return T; T.vs = T.vs || []; if (T.vs[v]) return T.vs[v]; const solo = (a, b) => (T.troca[a] || a) + b;
  if (v === 1) return T.vs[1] = { ...T, usa: null, forma: T.forma.map(([s, t, o]) => [s, t.replace(/([a-z_0-9]+)( m(?= |;|$))/g, (q, a, b) => solo(a, b)),
    o]) };
  const F = T.forma, meio = F.findIndex(f => f[0] !== F[0][0]), S = [0, meio > 0 ? meio : 1, F.map(f => f[0]).lastIndexOf(F[0][0])].map(i => F[i]).map(([s,
    t, o = ''], i) => {
    let L = t.split(';').map(q => q.trim()).filter(q => !/^bat:|^\w+ bx:/.test(q) && !FORTES.test(q.split(' ')[0]));
      if (!L.some(q => /^\w+ m( |$)/.test(q))) L.unshift((T.solo2 || 'violino') + ' m v.55');
    if (i) L.push('contrabaixo bx:' + LONGO[T.comp || 4] + ' v.34'); return [s, L.join('; '), 'v.' + [84, 94, 80][i] + (i === 2 ? ' cai' : '')]; });
  return T.vs[2] = { ...T, usa: null, bpm: T.bpm * .94, grave: -2, forma: S };
}
// Uma passagem da forma → { dur, evs: [{ t, d, m, v, c, s }], c: canais }
function passagem(T, i, sorte) {
  const [sec, txt, op = ''] = T.forma[i], S = T[sec], comp = T.comp || 4, O = {}; for (const q of op.split(/\s+/)) {
    const m = /^(vira|tom|cresce|prato|sobe|cai|v)([:\d.-]*\w*)$/.exec(q); if (m) O[m[1]] = m[1] === 'vira' ? m[2].slice(1) || 'vira' : m[2] === '' ? 1
    : +m[2]; }
  const tom = (O.tom || 0) + (T.grave || 0), H = harmonia(S.h, comp, tom), corpo = H.reduce((a, c) => a + c.d, 0), nc = Math.round(corpo / comp),
    forca = O.v || 1, E = [], can = new Map(), acha = t => H.find(c => t < c.t + c.d - 1e-6) || H[H.length - 1];
  // Fecho: a última seção que termina suspensa ganha um ou dois compassos na tônica antes do silêncio
  let dur = corpo; if (i === T.forma.length - 1 && T.volta === undefined && !T.uma) { const p = harmonia(T[T.forma[0][0]].h, comp, tom)[0];
    if (H[H.length - 1].r !== p.r) { const d = comp * (comp * 60 / T.bpm < 1.7 ? 2 : 1); H.push({ ...p, t: corpo, d }); dur += d; } }
  const repousa = L => { if (dur > corpo && L.length) { const u = L[L.length - 1].m, c = H[H.length - 1]; let m = u, b = 99;
    for (let q = u - 7; q <= u + 7; q++) { const k = c.pcs.indexOf((q + 120) % 12), z = Math.abs(q - u) + (k === 0 ? 0 : 2.5);
    if (k >= 0 && k < 3 && z < b) { b = z; m = q; } } L.push({ t: corpo, d: (dur - corpo) * .96, m, s: '' }); } return L; };
  const canal = k => { const g = k.papel === 'bat' || k.papel === 'bx' ? 'ritmo' : k.papel === 'm' ? 'solo' : 'base',
    q = k.inst + '|' + g + '|' + (k.p ?? '') + '|' + (k.r ?? '') + '|' + k.e + '|' + (k.tenso ? 1 : 0); if (!can.has(q)) can.set(q, { q, inst: k.inst,
    g: k.tenso ? 'tenso' : g, p: k.p, r: k.r, e: k.e }); return can.get(q); };
  const poe = (c, t, d, m, v, s) => { if (t < dur - 1e-6) E.push({ t: t + (T.swing && abs(t * 2 % 2 - 1) < .01 ? T.swing : 0), d, m, v: v * forca * (O.cresce
    ? .62 + .38 * t / dur : 1) * (O.cai ? 1 - .45 * t / dur : 1), c, s }); }, hum = a => (sorte() - .5) * a;
  const lista = camadas(txt); if (T.tenso) for (const k of camadas(T.tenso)) { k.tenso = 1; lista.push(k); }
  for (const k of lista) {
    const C = canal(k), v = k.v;
    if (k.papel === 'm' || k.papel === 'c' || k.papel === 'n') { const L = repousa(melodia(S[k.papel] || '', tom)); let hi = 0;
      for (const n of L) hi = Math.max(hi, n.m); L.forEach((n, j) => { let m = n.m + 12 * k.o; if (k.h) { const c = acha(n.t); m -= 3;
      while (!c.pcs.includes((m + 120) % 12)) m--; } const forte = n.t % comp < .01 ? .1 : abs(n.t % 1) < .01 ? .03 : -.05;
      const V = v * (.8 + forte + (n.m - hi) * .009 + (n.s.includes("'") ? .16 : 0) + hum(.07)), d = n.s.includes('!') || k.s ? Math.min(n.d, .28) : n.d,
        viz = L[j + 1]; if (n.s.includes('*')) { const q = .25; for (let u = 0; u < n.d - .01; u += q) poe(C, n.t + u, q, m, V * (.62 + .3 * u / n.d));
        return; }
      if (n.s.includes('^')) poe(C, Math.max(0, n.t - .09), .1, m + 2, V * .5); poe(C, n.t, d, m, V, (n.s.includes('~') ? 1 : 0) | (viz &&
        viz.t - n.t - n.d < .02 ? 2 : 0) | (j && n.t - L[j - 1].t - L[j - 1].d < .02 ? 4 : 0)); }); }
    else if (k.papel === 'cama') { let a = null; const viva = new Map(), n = k.n || 4; for (const c of H) { a = abre(c, k.c || 62, n, a);
      const agora = new Set(a); for (const [m, e] of viva) if (!agora.has(m) || e.d > 11) viva.delete(m); for (const m of a) { const e = viva.get(m);
      if (e) e.d += c.d; else { poe(C, c.t, c.d, m, v * (.78 + hum(.08)) / Math.sqrt(n / 3)); viva.set(m, E[E.length - 1]); } } } }
    else if (k.papel === 'guia') { let p = k.c || 69, u = null; for (const c of H) { const T3 = c.pcs.slice(1); let b = p, bd = 99;
      for (let m = (k.c || 69) - 8; m <= (k.c || 69) + 8; m++) if (T3.includes((m + 120) % 12) && abs(m - p) < bd) { bd = abs(m - p); b = m;
      } if (u && b === p) u.d += c.d; else { poe(C, c.t, c.d, b, v * .8, 6); u = E[E.length - 1]; } p = b; } }
    else if (k.papel === 'ped') { const b = k.b || 38, m = b + (H[0].r - b % 12 + 12) % 12; for (let t = 0; t < dur; t += comp * 2) poe(C, t,
      Math.min(comp * 2, dur - t), m, v * .8); }
    else if (k.papel === 'arp') { const [g, s] = (T.arps && T.arps[k.nome]) || ARP[k.nome] || (() => { throw new Error('arpejo ' + k.nome);
      })(), P = s.split(' '), base = k.b || 48, esc = new Map(), cor = new Map(); let a = null;
      for (const c of H) { const L = [base + (c.b - base % 12 + 12) % 12]; for (let m = L[0] + 1; L.length < 16; m++) if (c.pcs.includes(m % 12)) L.push(m);
      esc.set(c, L); a = abre(c, base + 14, Math.min(4, k.n || 4), a); cor.set(c, a); }
      for (let j = 0, t = 0; t < dur - 1e-6; j++, t = j * g) { const q = P[j % P.length]; if (q === '.' || q === '_') continue; let n = 1;
        while (P[(j + n) % P.length] === '_' && n < 16) n++; const c = acha(t + 1e-4), w = v * (.72 + (t % comp < .01 ? .16 : t % 1 < .01 ? .06
        : 0) + hum(.12)), d = Math.min(k.s ? g * .5 : g * n * (g < 1 ? 1.6 : 1), c.t + c.d - t + (g < 1 ? .3 : 0));
        if (q === 'x') cor.get(c).forEach((m, u) => poe(C, t + u * .018 * (T.bpm / 100), d, m + 12 * k.o, w * .74));
          else poe(C, t, d, esc.get(c)[+q] + 12 * k.o, w); } }
    else if (k.papel === 'bx') { const [g, s] = BX[k.nome] || (() => { throw new Error('baixo ' + k.nome); })(), P = s.split(' '), base = k.b || 34;
      for (let j = 0, t = 0; t < dur - 1e-6; j++, t = j * g) { const q = P[j % P.length]; if (q === '.') continue;
      const c = acha(t + 1e-4), b = base + (c.b - base % 12 + 12) % 12; let n = 1; while (P[(j + n) % P.length] === '.' && n < 32) n++;
        const prox = acha(c.t + c.d + .001), pb = base + (prox.b - base % 12 + 12) % 12, ult = c.t + c.d - t <= g * n + .01,
          qt = c.pcs.includes((c.b + 7) % 12) ? 7 : c.pcs.map(x => (x - c.b + 12) % 12).filter(x => x > 4).sort((x, y) => abs(x - 7) - abs(y - 7))[0] || 12,
          m = q === '5' ? (b + qt > base + 14 ? b + qt - 12 : b + qt) : q === '8' ? b + 12 : q === 'a' ? (ult && prox !== c ? pb + (pb > b ? -1 : pb < b ? 1
          : 0) : b) : b;
        poe(C, t, Math.min(g * n * .94, c.t + c.d - t), m, v * (.82 + (t % comp < .01 ? .12 : 0) + hum(.06))); } }
    else if (k.papel === 'bat') { const B = BAT[k.nome]; if (!B) throw new Error('bateria ' + k.nome); const corta = O.vira && !k.tenso ? corpo - comp : 1e9;
      for (const p in B) { const L = B[p].split('|'), u = canal({ ...k, inst: p }); for (let c = 0; c < nc; c++) { if (c * comp >= corta - .01 &&
      nc > 1) break; const s = L[c % L.length], g = comp / Math.max(1, s.length); for (let j = 0; j < s.length; j++) if (FORCA[s[j]]) poe(u,
      c * comp + j * g, g, 60, v * FORCA[s[j]] * (1 + hum(.14)), 0); } } }
    else throw new Error('papel ' + k.papel);
  }
  const bate = (p, t, v) => poe(canal({ inst: p, papel: 'bat', p: null, r: null, e: 0 }), t, 1, 60, v); if (O.prato) bate('prato', 0, .62);
    if (O.sobe) { const t = corpo - Math.min(corpo, 2.1 * T.bpm / 60); bate('sobe', t, .5); }
  if (O.vira) { const B = BAT[O.vira]; for (const p in B) { const s = B[p], g = comp / s.length; for (let j = 0; j < s.length; j++) if (FORCA[s[j]]) bate(p,
    corpo - comp + j * g, FORCA[s[j]] * .62 * (.6 + .4 * j / s.length)); } }
  E.sort((a, b) => a.t - b.t); return { dur, evs: E, sec };
}
// Que amostras cada seção usa: [{ instrumento: Set(notas) }, ...]
function precisa(T) { return T.usa || (T.usa = T.forma.map((_, i) => { const U = new Map(); for (const e of passagem(T, i, () => .5).evs) {
  let s = U.get(e.c.inst); if (!s) U.set(e.c.inst, s = new Set()); s.add(e.m); } return U; })); }

// =====================================================================================================================
// 3. TEMAS — música original. O motivo do Véu é "lá · mi · ré · dó" (salto de quinta que desce em degraus): nasce no título,
//    sussurra nos campos, na noite, nos Umbrais e no Eco, invertido no Astral, vira arma no chefe final e despedida no final triste.
// =====================================================================================================================
const TEMAS = {
  titulo: { bpm: 76, volta: 1,
    I: { h: 'Fmaj7 G Em7 Am7', m: 'a5/1.5 e6/.5 d6/1 c6/1 | b5/1.5 c6/.5 d6/1 g5/1 | g5/1.5 d6/.5 c6/1 b5/1 | c6/1 a5/3' },
    A: { h: 'Fmaj7 G Em7 Am7 Dm7 G Cadd9 E7/G#', m: 'a4/1.5 e5/.5 d5/1 c5/1 | b4/1.5 c5/.5 d5/1 g4/1 | g4/1.5 d5/.5 c5/1 b4/1 | c5/1 a4/3 | ' +
      'a4/1.5 f5/.5 e5/1 d5/1 | d5/1.5 e5/.5 g5/1 b4/1 | e5/3 d5/1 | d5/1.5 c5/.5 b4/1 g#4/1',
      c: 'c4/4 | d4/2 b3/2 | b3/4 | c4/2 e4/2 | f4/4 | g4/2 f4/2 | e4/3 g4/1 | e4/2 d4/2' },
    B: { h: 'Fmaj7 Fm6 Em7 A7 Dm7 G7sus4:2 G7:2 Abmaj7 Bb', m: 'a4/.5 c5/.5 e5/1 g5/1.5 e5/.5 | f5/1.5 eb5/.5 d5/1 c5/1 | d5/1 e5/1 g5/1 b5/1 | ' +
      'a5/1.5 g5/.5 e5/1 c#5/1 | d5/.5 e5/.5 f5/1 a5/1.5 f5/.5 | g5/2 f5/1 e5/.5 d5/.5 | eb5/1.5 c5/.5 g5/2 | f5/1 d5/1 bb4/1 d5/1',
      c: 'c4/4 | d4/2 ab3/2 | g3/2 b3/2 | c#4/2 e4/2 | f4/2 a4/2 | c5/2 b4/2 | c4/2 eb4/2 | d4/2 f4/2' },
    Z: { h: 'Fmaj7 Fm6 Cadd9 Cadd9', m: 'a5/1.5 e6/.5 d6/1 c6/1 | ab5/1.5 d6/.5 c6/1 b5/1 | c6/4 | r/4' },
    forma: [['I', 'celesta m v.8 r.5; harpa arp:onda b53 v.32 p-.3; coro_o cama c66 v.26 n3', ''],
      ['A', 'piano m v.95; piano arp:aberto b41 v.5; cordas cama c60 v.3 n3', 'v.92'],
      ['A', 'cordas m o1 v.7; piano m v.5; piano arp:aberto b41 v.48; trompa c v.42 p.3; cordas cama c62 v.36; baixo bx:pop v.6; bat:balada v.5; ' +
        'harpa arp:onda b53 v.16 p-.4', 'sobe'],
      ['B', 'cordas m o1 v.8; flauta m o1 v.4; metais c v.3; coro cama c69 v.34 n3; cordas cama c60 v.4; piano arp:aberto b41 v.45; baixo bx:pop v.65; ' +
        'bat:balada2 v.62; timpano ped b38 v.4', 'prato sobe vira cresce'],
      ['A', 'cordas m o1 v.95; metais m v.36; coro cama c72 v.4 n3; trompa c v.5; cordas cama c60 v.45; glock m o2 v.16; piano arp:aberto b41 v.45; ' +
        'harpa arp:onda b53 v.18; baixo bx:oito v.6; bat:pop v.66; timpano ped b38 v.4', 'v1.04 tom2 prato'],
      ['Z', 'celesta m v.75 r.5; harpa arp:calmo b53 v.4; cordas cama c64 v.3 n3', 'tom2 v.85 cai']] },

  campos: { bpm: 106, tenso: 'bat:tenso v.5; cordas_s arp:repica b43 v.34',
    A: { h: 'D A/C# Bm7 G D/F# G Em7 A7sus4:2 A7:2', m: 'f#5/1.5 e5/.5 d5/1 a4/1 | e5/1.5 c#5/.5 a4/2 | d5/1.5 c#5/.5 b4/1 f#4/1 | b4/1 a4/.5 b4/.5 d5/2 | ' +
      'a4/1 d5/1 e5/.5 f#5/1.5 | g5/1.5 f#5/.5 e5/1 d5/1 | e5/1 g5/1 f#5/1 e5/1 | e5/3 r/1',
      c: 'd4/2 f#4/2 | e4/4 | d4/2 f#4/2 | g4/4 | f#4/2 a4/2 | b4/2 g4/2 | g4/2 b4/2 | d5/2 c#5/2' },
    B: { h: 'G A F#m7 Bm G D/F# C A', m: 'b4/.5 d5/.5 g5/2 f#5/1 | e5/.5 f#5/.5 a5/2 e5/1 | a5/1.5 f#5/.5 e5/1 c#5/1 | d5/3 c#5/.5 b4/.5 | ' +
      'b4/.5 d5/.5 g5/1.5 a5/.5 b5/1 | a5/1.5 f#5/.5 d5/2 | e5/1 g5/1 c6/1 g5/1 | a5/2 g5/.5 f#5/.5 e5/1',
      c: 'd4/4 | c#4/2 e4/2 | c#4/4 | d4/2 f#4/2 | g4/4 | f#4/2 a4/2 | g4/4 | e4/2 c#4/2' },
    V: { h: 'G A F#m7 Bm G A D D', m: 'b4/1.5 f#5/.5 e5/1 d5/1 | c#5/1.5 d5/.5 e5/1 a4/1 | a4/1.5 e5/.5 d5/1 c#5/1 | d5/1 b4/3 | b4/1.5 g5/.5 f#5/1 e5/1 | ' +
      'e5/1.5 f#5/.5 a5/1 c#5/1 | d5/4 | r/4' },
    forma: [['A', 'flauta m v.85; violao arp:dedo b45 v.6; cordas cama c62 v.24 n3', 'v.88'], ['A', 'flauta m v.85; cordas c o0 v.42; ' +
      'violao arp:dedo b45 v.6; baixo bx:pop v.5; bat:passeio v.42; cordas cama c62 v.25 n3', ''],
      ['B', 'cordas m o0 v.75; flauta m o1 v.4; trompa c v.5; violao arp:sinc b45 v.55; cordas cama c62 v.3; baixo bx:pop v.55; bat:leve v.5; ' +
        'glock guia c86 v.14', 'cresce prato'],
      ['V', 'trompa m v.7; harpa arp:aberto b50 v.42; cordas cama c64 v.3 n3; celesta m o1 v.24', 'v.85'], ['A', 'violino m v.7; flauta m h o1 v.35; ' +
        'trompa c v.36; violao arp:dedo b45 v.6; cordas cama c62 v.3; baixo bx:pop v.55; bat:passeio v.48', 'cai']],
    troca: { flauta: 'violino', violino: 'flauta', trompa: 'cordas' } },

  cerejeiras: { bpm: 80, tenso: 'bat:tenso v.5; koto arp:repica b45 v.4',
    A: { h: 'Am Fmaj7 Dm9 E7sus4 Am Fmaj7 G Am', m: 'e5/1~ f5/.5 e5/.5 c5/1 b4/1 | a4/2 e4/1 a4/1 | b4/.5 c5/.5 f5/1^ e5/2 | b4/3 r/1 | ' +
      'e5/1 f5/.5 e5/.5 a5/1~ e5/1 | f5/1.5 e5/.5 c5/2 | d5/1 b4/1 g4/1 b4/1 | a4/4', c: 'a3/4 | c4/4 | d4/2 f4/2 | e4/2 d4/2 | c4/4 | a3/2 c4/2 | b3/4 | ' +
      'c4/4' },
    B: { h: 'Fmaj7 G Cmaj7 Am7 Dm7 Em7 Fmaj7 E', m: 'a4/.5 c5/.5 e5/2 a5/1 | g5/1.5 e5/.5 d5/2 | e5/.5 g5/.5 b5/1.5 a5/.5 g5/1 | e5/3 d5/.5 c5/.5 | ' +
      'f5/1.5 e5/.5 d5/1 a4/1 | g5/1.5 e5/.5 d5/1 b4/1 | c5/1 e5/1 f5/1 a5/1 | g#5/2 e5/1 r/1', c: 'a3/4 | b3/4 | g4/2 e4/2 | c4/4 | f4/2 d4/2 | ' +
      'e4/2 g4/2 | a4/2 c5/2 | b4/4' },
    forma: [['A', 'koto m v.8; koto arp:raro b57 v.3 p.4; vidro cama c64 v.18 n3', 'v1.15'], ['A', 'shaku m v.8; koto arp:coto b45 v.5 p-.25; ' +
      'cordas cama c62 v.26 n3', ''],
      ['B', 'cordas m o0 v.7; shaku m o1 v.28; koto arp:coto b45 v.5 p-.25; harpa arp:onda b53 v.14 p.4; celo c v.36; cordas cama c62 v.3; ' +
        'baixo bx:meio v.4', 'cresce'],
      ['A', 'shaku m v.75; koto m h o1 v.34 p-.3; celo c v.4; cordas cama c62 v.3 n3; koto arp:raro b57 v.34 p.4; bat:lento v.22', 'cai']], troca: {
        shaku: 'violino' } },

  lume: { bpm: 168, comp: 6, tenso: 'bat:tenso6 v.45; cordas_s arp:seis b40 v.3',
    A: { h: 'Em9 A/E Cmaj7 G/B Em9 A Cmaj7 D', m: 'b4/3 e5/2 f#5/1 | g5/2 f#5/1 e5/3 | d5/2 e5/1 b4/3 | g4/2 a4/1 b4/3 | b4/3 e5/2 f#5/1 | ' +
      'a5/2 g5/1 e5/2 c#5/1 | e5/2 f#5/1 b5/3 | a5/2 f#5/1 d5/3', c: 'g3/6 | a3/3 c#4/3 | e4/6 | d4/6 | g3/6 | c#4/3 e4/3 | g4/6 | f#4/3 a4/3' },
    B: { h: 'Cmaj7 D6 Bm7 Em Am9 Bm7 Cmaj7 B7sus4:3 B7:3', m: 'g5/3 e5/2 g5/1 | f#5/3 d5/2 f#5/1 | a5/2 f#5/1 d5/2 a4/1 | b4/6 | c5/2 e5/1 g5/2 b5/1 | ' +
      'a5/3 f#5/3 | g5/2 e5/1 c5/2 e5/1 | f#5/3 d#5/3', c: 'e4/6 | f#4/6 | d4/3 f#4/3 | g4/6 | e4/3 g4/3 | f#4/6 | e4/6 | e4/3 d#4/3' },
    forma: [['A', 'celesta arp:seis3 b64 v.26 p.3 r.5; coro_o cama c64 v.3 n3; flauta m v.6 r.4', 'v.85'], ['A',
      'clarineta m v.75; harpa arp:seis3 b52 v.34 p-.3; coro_o cama c64 v.3 n3; celesta arp:seis2 b76 v.2 p.4 e.3; contrabaixo bx:seis3 v.4', ''],
      ['B', 'cordas m o0 v.62; flauta m o1 v.4; harpa arp:seis3 b52 v.36 p-.3; coro cama c67 v.3 n3; celo c v.42; contrabaixo bx:seis v.45', 'cresce'], ['A',
        'soprano m v.42 r.5; flauta m h v.35; harpa arp:seis3 b52 v.32 p-.3; vidro cama c67 v.28 n3; celesta arp:seis2 b76 v.2 p.4 e.3; celo c v.36',
        'cai']], troca: { clarineta: 'violino', soprano: 'flauta' } },

  outono: { bpm: 98, comp: 3, tenso: 'bat:tenso3 v.45; cordas_s arp:valsa2 b43 v.34',
    A: { h: 'Gm D/F# F C/E Ebmaj7 Bb/D Cm7 D7 Gm D/F# F C/E Ebmaj7 Cm7 D7sus4:1 D7:2 Gm', m: 'd5/1.5 eb5/.5 d5/1 | c5/1 bb4/.5 a4/.5 f#4/1 | ' +
      'a4/1.5 bb4/.5 c5/1 | g4/3 | g4/.5 bb4/.5 d5/1 g5/1 | f5/1.5 d5/.5 bb4/1 | eb5/1 d5/.5 c5/.5 bb4/1 | a4/3 | d5/1.5 eb5/.5 d5/1 | a5/1~ f#5/1 d5/1 | ' +
      'c5/.5 d5/.5 f5/2 | e5/1 c5/1 g4/1 | g4/.5 bb4/.5 eb5/1 g5/1 | g5/1 f5/.5 eb5/.5 c5/1 | d5/1 c5/1 a4/1 | g4/3',
      c: 'bb3/3 | a3/3 | c4/3 | c4/2 e4/1 | g4/3 | f4/3 | eb4/2 g4/1 | f#4/3 | g4/3 | f#4/2 d4/1 | f4/3 | e4/3 | eb4/3 | g4/3 | f#4/3 | d4/3' },
    B: { h: 'Ebmaj7 F Dm7 Gm Cm7 F7 Bbmaj7 D7', m: 'g5/2 f5/.5 eb5/.5 | c5/1 f5/1 a5/1 | a5/1.5 f5/.5 d5/1 | bb4/3 | c5/.5 d5/.5 eb5/1 g5/1 | ' +
      'f5/1.5 eb5/.5 c5/1 | d5/2 f5/1 | f#5/1 a5/1 c6/1', c: 'eb4/3 | a4/3 | f4/3 | d4/3 | g4/3 | eb4/3 | f4/3 | f#4/2 a4/1' },
    forma: [['A', 'piano m v.75; piano arp:valsa b43 v.42; cordas cama c60 v.18 n3', 'v.86'], ['B', 'violino m v.75; piano arp:valsa2 b43 v.42; ' +
      'celo c v.42; cordas cama c62 v.24 n3; contrabaixo bx:valsa v.45', 'cresce'],
      ['A', 'violino m v.85; celo c v.5; piano arp:valsa2 b43 v.42; cordas cama c62 v.3; contrabaixo bx:valsa v.5; bat:valsa v.26; harpa guia c79 v.24', ''],
        ['B', 'cordas m o0 v.7; clarineta m v.3; celo c v.42; piano arp:valsa2 b43 v.44; contrabaixo bx:valsa v.5; bat:valsa v.26', 'cresce'], ['A',
        'clarineta m v.62; piano arp:valsa b43 v.42; cordas cama c60 v.26 n3; celo c v.36', 'cai v1']], troca: { violino: 'flauta', clarineta: 'violino' } },

  dunas: { bpm: 90, tenso: 'bat:tensod v.55; alaude arp:repica b43 v.4',
    A: { h: 'D D Eb D Gm Eb Cm D', m: 'a4/1.5~ bb4/.5 a4/.5 g4/.5 f#4/1 | g4/.5 f#4/.5 eb4/1 d4/2 | g4/1 bb4/1 c5/.5 bb4/.5 g4/1 | a4/4 | ' +
      'd5/1.5~ eb5/.5 d5/.5 c5/.5 bb4/1 | c5/.5 bb4/.5 g4/1 bb4/2 | c5/.5 bb4/.5 a4/.5 g4/.5 eb4/1 g4/1 | f#4/.5 eb4/.5 d4/3',
      c: 'd3/4 | d3/4 | eb3/4 | d3/2 f#3/2 | g3/4 | eb3/4 | c3/4 | d3/4' },
    B: { h: 'Gm Cm F Bb Eb Cm D7 D', m: 'd5/1 g5/2~ f5/.5 eb5/.5 | eb5/1.5 d5/.5 c5/2 | c5/1 f5/2 eb5/.5 d5/.5 | d5/1.5 c5/.5 bb4/2 | ' +
      'bb4/1 eb5/1.5 d5/.5 c5/1 | c5/.5 d5/.5 eb5/1 d5/.5 c5/.5 bb4/1 | a4/1 c5/1 bb4/.5 a4/.5 g4/1 | f#4/3 r/1', c: 'bb3/4 | g3/4 | a3/4 | bb3/4 | g3/4 | ' +
      'eb3/2 g3/2 | f#3/4 | a3/4' },
    forma: [['A', 'ney m v.8 r.4; vidro ped b50 v.34; alaude arp:chora b38 v.4', 'v.84'], ['A', 'ney m v.8; alaude arp:chora b38 v.55; bat:maqsum v.45; ' +
      'cordas ped b38 v.36; contrabaixo bx:tango v.5', ''],
      ['B', 'violino m v.72; ney m o1 v.3; alaude arp:galope b38 v.42; cordas cama c60 v.3; celo c o1 v.36; bat:maqsum v.52; contrabaixo bx:tango v.55',
        'cresce'], ['A', 'alaude m v.8; violino m o1 v.4; ney m h v.3; cordas cama c58 v.28 n3; bat:maqsum v.5; contrabaixo bx:tango v.55', 'cai']], troca: {
        ney: 'violino', violino: 'ney' } },

  canion: { bpm: 100, tenso: 'bat:guerra2 v.42; cordas_s arp:repica b40 v.34',
    A: { h: 'Em D C Em G D Am B', m: 'e5/.5 g5/.5 b5/2~ a5/.5 g5/.5 | a5/1.5 f#5/.5 d5/2 | e5/.5 g5/.5 a5/1 g5/1 e5/1 | b4/4 | ' +
      'd5/.5 g5/.5 b5/1.5~ a5/.5 g5/1 | a5/1 f#5/.5 a5/.5 d5/2 | c5/.5 e5/.5 a5/1 g5/.5 f#5/.5 e5/1 | d#5/1 f#5/1 b4/2',
      c: 'g3/4 | f#3/4 | g3/2 e3/2 | e3/4 | b3/4 | a3/4 | c4/4 | b3/2 d#4/2' },
    B: { h: 'C D Em Em/D C D G B7', m: 'g4/1 c5/1 e5/1.5 d5/.5 | d5/1 f#5/1 a5/2 | g5/1.5 f#5/.5 e5/1 b4/1 | e5/3 r/1 | g4/1 c5/1 g5/1.5 e5/.5 | ' +
      'f#5/1 a5/1 d5/2 | b5/1.5 a5/.5 g5/1 d5/1 | f#5/2 d#5/1 b4/1', c: 'e4/2 g4/2 | f#4/2 a4/2 | g4/2 e4/2 | g4/4 | e4/2 g4/2 | a4/2 f#4/2 | b4/2 g4/2 | ' +
      'a4/4' },
    forma: [['A', 'assobio m v.7 r.5; violao arp:chora b40 v.5', 'v1.12'], ['A', 'assobio m v.92; aco arp:batida b40 n4 v.3; violao arp:dedo b40 v.42; ' +
      'baixo bx:tango v.5; bat:faroeste v.42; coro_g cama c50 v.2 n3', ''],
      ['B', 'metais m v.66; cordas m o0 v.55; trompa c v.42; aco arp:batida b40 v.34; baixo bx:tango v.55; bat:faroeste v.52; cordas cama c62 v.3; ' +
        'tubo guia c62 v.16', 'cresce prato'], ['A', 'aco m v.86 p-.2; assobio m v.52 r.5; clarineta c o1 v.36; violao arp:dedo b40 v.45; ' +
        'baixo bx:tango v.5; bat:faroeste v.4; cordas cama c60 v.24 n3', 'cai']], troca: { assobio: 'flauta', metais: 'trompa' } },

  neve: { bpm: 70, tenso: 'bat:tenso v.45; cordas_s arp:oitavo b42 v.28',
    A: { h: 'F#m9 Dmaj9 A/C# E F#m9 Dmaj9 Bm7 C#sus4:2 C#:2', m: 'c#5/1 g#5/2 f#5/1 | e5/1 c#5/3 | a4/1 e5/2 d5/1 | b4/4 | c#5/1 g#5/1.5 a5/.5 g#5/1 | ' +
      'f#5/1 e5/1 c#5/2 | d5/1 f#5/1 a5/1 f#5/1 | f#5/2 f5/2', c: 'a3/4 | f#3/4 | e4/2 c#4/2 | g#3/4 | a3/4 | f#4/4 | b3/2 d4/2 | c#4/4' },
    B: { h: 'Dmaj7 E6 Fdim7 F#m Bm7 E7 Amaj7 C#7', m: 'a5/2 g#5/.5 f#5/.5 e5/1 | g#5/2 f#5/.5 e5/.5 b4/1 | d5/1 g#5/1 b5/2 | a5/3 g#5/.5 a5/.5 | ' +
      'f#5/1 d5/1 b4/1 d5/1 | e5/1.5 d5/.5 g#4/2 | c#5/1 e5/1 g#5/2 | f5/2 g#5/1 b5/1', c: 'f#4/4 | g#4/4 | f4/2 g#4/2 | a4/4 | d4/4 | b3/2 d4/2 | c#4/4 | ' +
      'g#4/2 f4/2' },
    forma: [['A', 'caixinha m o1 v.7 r.5; vidro cama c66 v.24 n3', 'v1.15'], ['A', 'feltro m v.8; feltro arp:largo b42 v.42; cordas cama c66 v.24 n3; ' +
      'glock arp:pontos b73 v.1 p.4 e.3', ''], ['B', 'cordas m o0 v.62; coro_o cama c68 v.36 n3; feltro arp:largo b42 v.45; celo c v.42; ' +
      'harpa arp:onda b54 v.14 p-.4', 'cresce'],
      ['A', 'violino m v.55; celesta m o1 v.3 r.5; feltro arp:largo b42 v.42; coro_o cama c66 v.32 n3; celo c v.36', ''], ['A', 'caixinha m o1 v.55 r.6; ' +
        'vidro cama c66 v.24 n3; feltro arp:calmo b42 v.3', 'cai v1.05']], troca: { violino: 'flauta', feltro: 'harpa' } },

  pantano: { bpm: 132, comp: 5, tenso: 'bat:tenso5 v.5; cordas_s arp:cinco b43 v.34',
    A: { h: 'Cm6 Cm6 Db Cm Fm6 Cm/G Dm7b5 G7', m: 'g4/1 c5/.5 d5/.5 eb5/1 d5/.5 c5/.5 a4/1 | g4/3 r/2 | ab4/1 db5/.5 eb5/.5 f5/1 eb5/.5 db5/.5 ab4/1 | ' +
      'g4/3 r/2 | c5/1 f5/1 d5/1 ab4/1 c5/1 | eb5/1.5 d5/.5 c5/1 g4/2 | ab4/1 c5/1 f5/1 eb5/1 d5/1 | b4/1 d5/1 g4/3' },
    B: { h: 'Abmaj7 Bb Gm7 Cm Fm7 Db G7 G7', m: 'c5/2 eb5/1 g5/2 | f5/2 d5/1 bb4/2 | bb4/1 d5/1 f5/1 d5/1 bb4/1 | c5/3 g4/2 | ' +
      'ab4/1 c5/1 eb5/1 f5/1 ab5/1 | ab5/2 f5/1 db5/2 | d5/1 f5/1 ab5/1 g5/1 f5/1 | b4/2 g4/3', c: 'eb4/5 | d4/5 | f4/5 | eb4/3 c4/2 | c4/5 | f4/5 | ' +
      'g4/3 f4/2 | d4/5' },
    forma: [['A', 'pizz arp:cinco b43 v.6; marimba arp:cinco2 b60 v.2 p.4; clarineta m v.7', 'v.85'], ['A', 'clarineta m v.72; pizz arp:cinco b43 v.6; ' +
      'marimba arp:cinco2 b60 v.3 p.4; contrabaixo bx:cinco v.5; bat:cinco v.36; coro_o cama c60 v.16 n3', ''],
      ['B', 'celo m o-1 v.62; caixinha m o1 v.34 r.5; pizz arp:cinco b43 v.5; coro_o cama c64 v.36 n3; contrabaixo bx:cinco v.5; bat:cinco v.36; ' +
        'vidro cama c70 v.2 n3', 'cresce'], ['A', 'clarineta m v.65; pizz m h v.55 p-.3; celesta m o1 v.22; pizz arp:cinco b43 v.55; ' +
        'marimba arp:cinco2 b60 v.3 p.4; contrabaixo bx:cinco v.5; bat:cinco v.38', 'cai']], troca: { clarineta: 'marimba', celo: 'clarineta' } },

  brasas: { bpm: 74, tenso: 'bat:guerra2 v.45; cordas_s arp:repica b38 v.4',
    A: { h: 'Dm Eb Cm Dm Bb Gm Eb A', m: 'd4/2 a4/1.5 g4/.5 | bb4/1 g4/1 eb4/2 | eb4/1 g4/1 c5/1 bb4/1 | a4/4 | d5/1.5 c5/.5 bb4/1 f4/1 | ' +
      'bb4/1.5 a4/.5 g4/1 d4/1 | g4/1 bb4/1 eb5/1 d5/1 | c#5/2 a4/2', c: 'd3/4 | eb3/4 | c3/4 | d3/4 | bb3/4 | g3/4 | eb3/2 g3/2 | a3/4' },
    B: { h: 'Bb C Am Dm Gm Bb Eb A7', m: 'f4/1 bb4/1 d5/2 | e5/1.5 d5/.5 c5/1 g4/1 | c5/1.5 d5/.5 e5/1 a4/1 | d5/3 e5/.5 f5/.5 | g5/1.5 f5/.5 d5/1 bb4/1 | ' +
      'f5/1.5 d5/.5 bb4/1 d5/1 | eb5/1 g5/1 bb4/1 eb5/1 | c#5/2 e5/1 a4/1', c: 'd4/4 | e4/4 | c4/2 e4/2 | f4/4 | bb3/2 d4/2 | f4/4 | g4/4 | e4/2 c#4/2' },
    forma: [['A', 'celo m o-1 v.75; cordas ped b38 v.45; bat:lento v.5; coro_g cama c50 v.24 n3', 'v.85'], ['A', 'trompa m v.75; celo m o-1 v.4; ' +
      'cordas_s arp:riff b38 v.42; coro_g cama c52 v.34 n3; bat:lento v.6; sub ped b26 v.3', ''],
      ['B', 'cordas m o0 v.66; trompa c v.5; metais m o0 v.24; coro cama c66 v.24 n3; cordas_s arp:riff b38 v.42; bat:guerra2 v.42; cordas cama c56 v.3 n3',
        'cresce sobe'], ['A', 'ney m o0 v.72 r.45; celo c v.5; tremolo cama c58 v.24 n3; bat:lento v.5; coro_g cama c50 v.3 n3', 'cai']], troca: {
        celo: 'trompa', trompa: 'celo', ney: 'violino' } },

  costa: { bpm: 122, tenso: 'bat:tenso v.42; violao arp:repica b45 v.3',
    A: { h: 'Amaj9 Amaj9 F#m9 B7 Bm9 E7sus4 C#m7:2 F#7:2 Bm7:2 E7:2', m: 'c#5/1.5 b4/.5 e5/1.5 c#5/.5 | a4/1 r/.5 g#4/.5 a4/.5 b4/1.5 | ' +
      'a4/1.5 c#5/.5 e5/1 g#5/1 | f#5/1 d#5/.5 b4/2.5 | c#5/1.5 d5/.5 f#5/1.5 d5/.5 | e5/.5 d5/.5 b4/1 r/.5 a4/.5 b4/1 | e5/1.5 b4/.5 c#5/1 a#4/1 | ' +
      'b4/1.5 d5/.5 g#4/1 r/1', c: 'c#4/4 | e4/4 | a4/4 | f#4/4 | f#4/4 | a4/2 e4/2 | g#4/2 e4/2 | d4/2 g#4/2' },
    B: { h: 'Dmaj7 Dm6 C#m7 Cdim7 Bm7 E9 Amaj7 A7', m: 'f#5/2 e5/.5 d5/.5 c#5/1 | b4/1.5 d5/.5 f5/2 | e5/2 g#5/.5 e5/.5 b4/1 | d#5/1 a4/1 c5/1 d#5/1 | ' +
      'd5/1.5 c#5/.5 b4/1 f#4/1 | g#4/1 b4/1 d5/1 f#5/1 | e5/2.5 c#5/.5 b4/1 | c#5/1 e5/1 g5/2', c: 'c#5/4 | b4/2 a4/2 | g#4/4 | a4/4 | f#4/4 | ' +
      'd4/2 g#4/2 | g#4/4 | g4/2 c#5/2' },
    forma: [['A', 'flauta m v.75; violao arp:bossa b45 n4 v.6; baixo bx:bossa v.5; bat:bossa v.34', 'v.9'], ['A', 'flauta m v.75; marimba m h o0 v.3 p.3; ' +
      'violao arp:bossa b45 v.6; baixo bx:bossa v.55; bat:bossa v.42; cordas cama c66 v.2 n3', ''],
      ['B', 'cordas m o0 v.62; flauta m v.36; violao arp:bossa b45 v.58; fm arp:bloco b52 v.18; baixo bx:bossa v.55; bat:bossa v.45; clarineta c v.24 p-.3',
        'cresce'], ['A', 'marimba m o1 v.42 p.2; violao m v.6; violao arp:bossa b45 v.5; baixo bx:bossa v.55; bat:bossa v.45; cordas cama c66 v.24 n3; ' +
        'flauta c o1 v.22', ''], ['B', 'violino m v.68; flauta m h v.4; violao arp:bossa b45 v.58; baixo bx:bossa v.55; bat:bossa v.45; ' +
        'cordas cama c64 v.26 n3', ''], ['A', 'flauta m v.7; violao arp:bossa b45 v.58; baixo bx:bossa v.5; bat:bossa v.34', 'cai']], troca: {
        flauta: 'violao', violao: 'violao', marimba: 'flauta' } },

  umbral: { bpm: 56, tenso: 'bat:tenso v.5; tremolo cama c52 v.4 n3',
    A: { h: 'C#m Am C#m G F#m6 C#m/G# D G#7', m: 'g#4/2 e5/1 d#5/1 | c5/3 e4/1 | g#4/2 c#5/1 d#5/1 | d5/3 b4/1 | c#5/1.5 a4/.5 d#5/2 | e5/2 c#5/2 | ' +
      'f#4/1 a4/1 d5/2 | c5/2 g#4/2', c: 'c#3/4 | c3/4 | c#3/4 | b2/4 | a2/4 | g#2/4 | d3/4 | g#2/2 c3/2' },
    B: { h: 'A B G#m C#m D Am G#sus4 G#', m: 'c#5/1.5 g#5/.5 f#5/1 e5/1 | d#5/1.5 e5/.5 f#5/1 b4/1 | b4/1.5 f#5/.5 e5/1 d#5/1 | e5/1 c#5/3 | ' +
      'a4/1 d5/1 f#5/2 | e5/2 c5/2 | c#5/2 d#5/2 | c5/4', c: 'e4/4 | f#4/4 | d#4/4 | e4/4 | f#4/4 | e4/2 c4/2 | c#4/4 | d#4/4' },
    forma: [['A', 'feltro m v.62 r.6; coro_g cama c50 v.3 n3; sub ped b25 v.24', 'v.85'], ['A', 'celo m o-1 v.66; coro_o cama c62 v.32 n3; ' +
      'feltro arp:raro b49 v.28 r.6; coro_g ped b37 v.36', ''], ['B', 'soprano m v.72 r.55; cordas cama c62 v.3 n3; feltro arp:largo b37 v.4; celo c v.42; ' +
      'coro_g cama c50 v.28 n3', 'cresce'], ['A', 'caixinha m o1 v.74 r.6; tremolo cama c60 v.14 n3; coro_g cama c50 v.32 n3; feltro arp:raro b49 v.24',
      'cai']], troca: { celo: 'violino', soprano: 'flauta' } },

  pilares: { bpm: 142, comp: 3, tenso: 'bat:tenso3 v.5; cordas_s arp:valsa2 b43 v.36',
    A: { h: 'G G A/G A/G Cmaj7 G/B Am7 D G G A/G A/G Cmaj7 D G G', m: 'd5/2 g5/1 | b5/2 a5/.5 g5/.5 | a5/3 | c#5/1 e5/1 a5/1 | g5/2 e5/1 | d5/2 b4/1 | ' +
      'c5/1 e5/1 g5/1 | f#5/3 | d5/2 g5/1 | b5/2 c6/.5 b5/.5 | a5/2 e5/1 | c#6/2 a5/1 | b5/2 g5/1 | a5/2 f#5/1 | g5/3 | r/3',
      c: 'b3/3 | d4/3 | c#4/3 | e4/3 | e4/3 | d4/3 | c4/3 | d4/2 f#4/1 | b4/3 | g4/3 | a4/3 | e4/3 | g4/3 | f#4/3 | d4/3 | b3/3' },
    B: { h: 'Eb F G G Eb F Em A Cmaj7 Bm7 Am7 G/B C D Dsus4 D', m: 'bb4/1 eb5/1 g5/1 | a5/2 f5/1 | g5/2 d5/1 | b4/3 | bb4/1 eb5/1 bb5/1 | a5/2 c6/1 | ' +
      'b5/3 | c#6/2 a5/1 | b5/2 g5/1 | a5/2 f#5/1 | g5/2 e5/1 | d5/3 | e5/1 g5/1 c6/1 | d6/2 a5/1 | g5/3 | f#5/3',
      c: 'g4/3 | f4/3 | d4/3 | g4/3 | g4/3 | a4/3 | g4/3 | e4/3 | e4/3 | d4/3 | c4/3 | b3/2 d4/1 | e4/3 | f#4/3 | g4/3 | a4/3' },
    forma: [['A', 'flauta m v.7; harpa arp:valsa3 b43 v.5; cordas cama c64 v.24 n3', 'v.86'], ['A', 'cordas m o0 v.6; flauta m v.5; ' +
      'harpa arp:valsa3 b43 v.45; trompa c v.36; cordas cama c64 v.26; contrabaixo bx:valsa v.5; bat:voo v.34', 'cresce sobe'],
      ['B', 'cordas m o0 v.8; metais m v.36; trompa c v.5; harpa arp:valsa4 b43 v.28; coro cama c70 v.3 n3; cordas cama c62 v.36; ' +
        'contrabaixo bx:valsa2 v.55; bat:voo v.5; timpano ped b38 v.36', 'prato cresce'], ['A', 'trompa m v.62; flauta m h o1 v.36; ' +
        'harpa arp:valsa3 b43 v.46; cordas cama c64 v.34; contrabaixo bx:valsa v.5; bat:voo v.36; glock guia c84 v.12', 'cai']], troca: { flauta: 'violino',
        trompa: 'flauta' } },

  cristal: { bpm: 206, comp: 7, tenso: 'bat:tenso7 v.45; cordas_s arp:sete2 b43 v.32',
    A: { h: 'Dmaj9 Bm9 Gmaj7 A6 Dmaj9 F#m7 Gmaj7 A6', m: 'f#5/4 e5/3 | c#5/4 d5/3 | b4/4 d5/3 | c#5/7 | a5/4 f#5/3 | e5/4 c#5/3 | d5/2 f#5/2 b5/3 | a5/7',
      c: 'a3/7 | b3/7 | g3/4 b3/3 | e4/7 | f#4/7 | a4/7 | g4/7 | e4/4 c#4/3' },
    B: { h: 'Bbmaj7 C6 Dmaj9 Dmaj9 Gm6 D/F# Em9 A7sus4', m: 'd5/4 a5/3 | g5/4 e5/3 | f#5/7 | a5/2 e5/2 c#5/3 | bb4/4 d5/3 | a4/4 f#5/3 | g5/2 f#5/2 d5/3 | ' +
      'e5/7', c: 'f4/7 | e4/7 | f#4/7 | c#4/7 | d4/7 | d4/7 | g4/7 | d4/7' },
    forma: [['A', 'celesta arp:sete3 b62 v.4 p-.25 e.35; vidro cama c66 v.32 n3', 'v1.05'], ['A', 'violino m v.55; celesta arp:sete3 b62 v.38 p-.25 e.35; ' +
      'harpa arp:sete2 b50 v.36 p.3; vidro cama c66 v.32 n3; contrabaixo bx:sete3 v.4', ''], ['B', 'soprano m v.62 r.5; flauta m o1 v.4; ' +
      'harpa arp:sete2 b50 v.42 p.3; celesta arp:sete b74 v.3 e.35; cordas cama c64 v.32; contrabaixo bx:sete v.42; bat:sete v.26; celo c v.3', 'cresce'],
      ['A', 'cordas m o0 v.5; glock m o1 v.16; celesta arp:sete3 b62 v.38 p-.25 e.35; vidro cama c66 v.32 n3; contrabaixo bx:sete v.42; bat:sete v.24', ''],
        ['A', 'celesta arp:sete3 b62 v.36 p-.25 e.4; flauta m v.42; vidro cama c66 v.3 n3', 'cai']], troca: { violino: 'flauta', soprano: 'violino' } },

  cidade_solaria: { bpm: 112, tenso: 'bat:tenso v.42; cordas_s arp:repica b46 v.3',
    A: { h: 'Bb F/A Gm Dm Eb Bb/D Cm7 F', m: "d5/1' f5/.5 eb5/.5 d5/.5 c5/.5 bb4/1 | c5/1 f5/1 a4/1 c5/1 | bb4/.5 c5/.5 d5/1 g5/1.5 f5/.5 | " +
      "f5/1 d5/1 a4/2 | g4/.5 bb4/.5 eb5/1 g5/1 f5/.5 eb5/.5 | d5/1 f5/1 bb5/2 | g5/.5 f5/.5 eb5/1 d5/.5 c5/.5 eb5/1 | c5/1.5 d5/.5 c5/1 a4/1",
      c: 'bb3/2 d4/2 | c4/4 | bb3/2 d4/2 | f4/4 | eb4/4 | f4/2 d4/2 | c4/2 eb4/2 | f4/4' },
    B: { h: 'Eb F Bb Gm Ab Eb/G Cm7 F7', m: "bb4/.5! bb4/.5! eb5/1 g5/1.5 f5/.5 | f5/.5! f5/.5! a5/1 c5/2 | d5/.5! d5/.5! f5/1 bb5/1.5 a5/.5 | g5/3 r/1 | " +
      "eb5/.5! eb5/.5! ab5/1 c6/1.5 bb5/.5 | bb5/1 g5/1 eb5/2 | c5/.5 d5/.5 eb5/.5 f5/.5 g5/1 eb5/1 | f5/2 eb5/1 c5/1",
      c: 'g4/4 | a4/4 | f4/4 | d4/2 g4/2 | c5/4 | bb4/2 g4/2 | eb4/2 g4/2 | a4/4' },
    forma: [['A', 'cravo m v.55; cravo arp:aberto b46 v.3; flauta m v.42; contrabaixo bx:anda v.42', 'v1.2'], ['A', 'flauta m o1 v.5; violino m v.46; ' +
      'cravo arp:aberto b46 v.4; cordas_s arp:corte b46 v.36; contrabaixo bx:anda v.5; bat:marcha v.24; trompa c v.34', ''],
      ['B', 'metais m v.7; trompa c v.46; cordas cama c62 v.34; cordas_s arp:oitavo b50 v.34; contrabaixo bx:marcha v.55; bat:marcha v.36; ' +
        'timpano arp:bloco b41 n1 v.3', 'prato'], ['A', 'cordas m o0 v.6; clarineta m h v.34; harpa arp:aberto b46 v.46; contrabaixo bx:anda v.5; ' +
        'cordas cama c62 v.24 n3; trompa c v.36', ''], ['B', 'cordas m o1 v.62; metais m v.4; trompa c v.42; cordas cama c62 v.34; ' +
        'cravo arp:aberto b46 v.36; contrabaixo bx:marcha v.55; bat:marcha v.38; tubo guia c62 v.14', 'prato cai']], troca: { flauta: 'clarineta' } },

  cidade_hana: { bpm: 104, tenso: 'bat:guerra v.42; shamisen arp:repica b50 v.4',
    A: { h: 'Dm C Dm Am Bb C Dm Dm', m: "d5/.5 f5/.5 g5/.5 a5/1' g5/.5 f5/.5 d5/.5 | c5/.5 d5/.5 f5/1 g5/.5 f5/.5 c5/1 | " +
      "d5/.5 f5/.5 g5/.5 a5/1' c6/.5 a5/1 | g5/.5 a5/.5 g5/.5 e5/.5 c5/1 r/1 | f5/1 d5/.5 f5/.5 bb5/1^ a5/.5 g5/.5 | g5/1 e5/.5 g5/.5 c6/1 g5/1 | " +
      "a5/.5 g5/.5 f5/.5 d5/.5 c5/.5 d5/.5 f5/1 | d5/2* r/2" },
    B: { h: 'Bbmaj7 C Am7 Dm Gm7 Am7 Bbmaj7 A7sus4:2 A7:2', m: 'd5/1.5 f5/.5 a5/2 | g5/1.5 e5/.5 c5/2 | c5/.5 e5/.5 g5/1.5 e5/.5 c5/1 | d5/4 | ' +
      'bb4/.5 d5/.5 f5/1.5 d5/.5 bb4/1 | c5/.5 e5/.5 a5/2 g5/1 | f5/1 d5/1 a5/1.5 g5/.5 | d5/2 c#5/1 e5/1', c: 'f4/4 | e4/4 | g4/2 e4/2 | f4/2 a4/2 | ' +
      'g4/4 | c5/2 e4/2 | f4/4 | g4/4' },
    forma: [['A', 'shamisen m o-1 v.8; shime arp:oitavo v.14; koto arp:raro b57 v.3 p.4', 'v1.2'], ['A', 'shamisen m o-1 v.7 p-.2; flauta m o1 v.46; ' +
      'koto arp:coto b50 v.46 p.3; contrabaixo bx:pop v.5; bat:matsuri v.42', ''], ['B', 'shaku m v.66; koto arp:coto b46 v.55 p.3; ' +
      'harpa arp:onda b53 v.12; cordas cama c62 v.3 n3; celo c v.34; contrabaixo bx:meio v.42', ''],
      ['A', 'flauta m o1 v.55; shamisen m o0 v.6 p-.2; koto m h v.4 p.3; contrabaixo bx:pop v.55; bat:matsuri2 v.42; cordas cama c62 v.2 n3', 'prato'], ['B',
        'cordas m o0 v.55; shaku m o1 v.28; koto arp:coto b46 v.5 p.3; cordas cama c62 v.3; contrabaixo bx:pop v.5; bat:matsuri v.26', 'cai']], troca: {
        shaku: 'violino' } },

  cidade_sylva: { bpm: 272, comp: 6, tenso: 'bat:tenso6 v.45; cordas_s arp:seis b45 v.3',
    A: { h: 'Am G Am Em F G Am:3 G:3 Am', m: 'a4/2 c5/1 e5/2 d5/1 | d5/1 e5/1 d5/1 b4/2 g4/1 | a4/2 c5/1 e5/1 g5/1^ e5/1 | d5/2 b4/1 e5/3 | ' +
      'f5/2 e5/1 c5/2 a4/1 | b4/1 c5/1 d5/1 g5/2 d5/1 | e5/2 c5/1 d5/2 b4/1 | a4/5 r/1', c: 'e4/6 | d4/6 | c4/3 e4/3 | b3/6 | a3/6 | b3/3 d4/3 | ' +
      'c4/3 b3/3 | c4/6' },
    B: { h: 'C G Am Em F C/E Dm7 Esus4:3 E:3', m: 'g5/2 e5/1 c5/1 e5/1 g5/1 | b5/2 g5/1 d5/3 | c6/2 b5/1 a5/2 e5/1 | g5/2 e5/1 b4/3 | ' +
      'a4/1 c5/1 f5/1 a5/2 f5/1 | g5/2 e5/1 c5/2 e5/1 | f5/2 d5/1 a4/1 c5/1 d5/1 | b4/3 e5/3', c: 'e4/6 | g4/6 | a4/6 | g4/6 | f4/6 | e4/6 | a4/3 f4/3 | ' +
      'b4/3 g#4/3' },
    forma: [['A', 'harpa m v.6; harpa arp:seis b45 v.42; coro_o cama c64 v.2 n3', 'v.88'], ['A', 'flauta m v.76; harpa arp:seis b45 v.46 p-.3; ' +
      'violao arp:jiga b45 v.26 p.3; contrabaixo bx:jiga v.46; bat:jiga v.36; cordas cama c62 v.2 n3', ''], ['B', 'violino m v.76; flauta m h v.38; ' +
      'harpa arp:seis2 b45 v.42 p-.3; violao arp:jiga b45 v.28 p.3; coro cama c69 v.26 n3; contrabaixo bx:jiga v.5; bat:jiga2 v.4; celo c v.3', ''],
      ['A', 'violino m v.72; flauta m o1 v.44; harpa arp:seis b45 v.42 p-.3; violao arp:jiga b45 v.3 p.3; contrabaixo bx:jiga v.5; bat:jiga2 v.42; ' +
        'celo c v.32', ''], ['B', 'soprano m v.52 r.5; clarineta m v.48; harpa arp:seis3 b45 v.32 p-.3; cordas cama c62 v.3; celo c v.34; ' +
        'contrabaixo bx:seis v.42; celesta guia c84 v.16', ''], ['A', 'flauta m v.72; harpa arp:seis b45 v.46 p-.3; violao arp:jiga b45 v.22 p.3; ' +
        'bat:jiga v.26; contrabaixo bx:jiga v.4', 'cai']], troca: { flauta: 'clarineta' } },

  cidade_nivea: { bpm: 92, comp: 3, tenso: 'bat:tenso3 v.42; cordas_s arp:valsa2 b39 v.3',
    A: { h: 'Eb Bb/D Cm Gm Ab Eb/G Fm7 Bb Eb Bb/D Cm Ab Fm7 Bbsus4:2 Bb:1 Eb Eb', m: 'g4/2 bb4/1 | f4/2 bb4/1 | eb5/2 d5/.5 c5/.5 | bb4/3 | ' +
      'c5/1 ab4/1 c5/1 | bb4/2 g4/1 | ab4/1 c5/1 eb5/1 | d5/3 | g5/2 f5/.5 eb5/.5 | f5/1 d5/1 bb4/1 | eb5/2 g5/1 | c5/3 | ab4/1 c5/1 f5/1 | eb5/2 d5/1 | ' +
      'eb5/3 | r/3',
      c: 'eb4/3 | d4/3 | c4/3 | d4/3 | eb4/3 | eb4/3 | f4/3 | f4/2 ab4/1 | bb4/3 | f4/3 | g4/3 | ab4/2 eb4/1 | c4/3 | f4/3 | g4/3 | g4/3' },
    B: { h: 'Cm Ab Eb Bb Cm Fm G7sus4 G Ab Bb Gm Cm Fm Bb B Bb', m: 'c5/1 eb5/1 g5/1 | ab5/2 g5/.5 eb5/.5 | g5/2 bb4/1 | f5/3 | c5/1 eb5/1 g5/1 | ' +
      'ab5/2 c6/1 | c6/2 g5/1 | b5/3 | c6/2 ab5/1 | bb5/2 f5/1 | g5/1 bb5/1 d5/1 | eb5/3 | ab5/1 g5/1 f5/1 | d5/2 f5/1 | eb5/2 f#5/1 | f5/3',
      c: 'g4/3 | c4/3 | eb4/3 | d4/3 | g4/3 | f4/3 | f4/3 | g4/3 | eb4/3 | f4/3 | d4/3 | g4/3 | c4/3 | bb3/3 | b3/3 | d4/3' },
    forma: [['A', 'coro_o m v.62 r.5; coro_g cama c52 v.42 n3; orgao cama c55 v.12 n3', 'v.9'], ['A', 'coro m v.5; celesta m o1 v.3; ' +
      'harpa arp:valsa2 b51 v.4 p-.3; cordas cama c62 v.3; celo c v.36; contrabaixo bx:valsa v.45; guizo arp:valsa v.1', ''], ['B',
      'cordas m o0 v.72; coro m v.34; trompa c v.44; harpa arp:valsa4 b51 v.24; coro_g cama c52 v.34 n3; cordas cama c60 v.34; contrabaixo bx:valsa2 v.5; ' +
      'timpano ped b38 v.36; tubo guia c62 v.2', 'cresce'],
      ['A', 'metais m v.36; cordas m o1 v.5; coro m v.42; coro_g cama c52 v.42 n3; trompa c v.44; contrabaixo bx:valsa2 v.5; harpa arp:valsa2 b51 v.36; ' +
        'tubo guia c62 v.2; timpano ped b38 v.4', 'prato'], ['A', 'violao m v.6; caixinha m o1 v.22; harpa arp:valsa2 b51 v.36; cordas cama c62 v.24 n3',
        'cai v1']], troca: {} },

  cidade_forja: { bpm: 164, comp: 3, tenso: 'bat:tenso3 v.45; cordas_s arp:valsa2 b43 v.34',
    A: { h: 'Cm Cm G7 G7 G7 G7 Cm Cm Cm C7 Fm Fm Ab7 Cm/G G7 Cm', m: "g4/1 c5/1 eb5/1' | d5/1 c5/.5 b4/.5 c5/1 | d5/2 g4/1 | f5/3 | g4/1 b4/1 d5/1' | " +
      "ab5/1 g5/.5 f5/.5 d5/1 | eb5/2 c5/1 | g4/3 | g4/1 c5/1 eb5/1' | g5/1 f5/.5 e5/.5 bb4/1 | ab5/2 f5/1 | c5/3 | c5/1 eb5/1 f#5/1 | g5/2 eb5/1 | " +
      "d5/1 b4/1 g4/1 | c5/3" },
    B: { h: 'Eb Bb/D Cm G Ab Eb/G F7 Bb Eb Bb/D Cm Ab Fm G7 Cm G7', m: 'eb5/2 g5/1 | f5/2 bb4/1 | eb5/2 d5/.5 c5/.5 | d5/3 | c5/2 eb5/1 | bb4/2 g4/1 | ' +
      'a4/1 c5/1 eb5/1 | d5/3 | g5/2 bb5/1 | f5/2 d5/1 | eb5/2 g5/1 | ab5/3 | ab5/1 g5/1 f5/1 | b4/1 d5/1 f5/1 | eb5/1 d5/1 c5/1 | b4/2 g4/1',
      c: 'g4/3 | f4/3 | g4/3 | b4/3 | ab4/3 | g4/3 | eb4/3 | f4/3 | bb4/3 | bb4/3 | g4/3 | c5/3 | c5/3 | d4/3 | g4/3 | f4/3' },
    forma: [['A', 'acordeao m v.72; pizz arp:valsa b43 v.62; contrabaixo bx:valsa2 v.5; bat:valsaf v.2', 'v.9'], ['A',
      'clarineta m v.72; acordeao m h v.34 p.3; pizz arp:valsa b43 v.6; contrabaixo bx:valsa2 v.55; bat:valsaf v.28', ''], ['B',
      'cordas m o0 v.66; trompa c v.46; acordeao arp:valsa b55 v.2 p.3; pizz arp:valsa b43 v.5; metais c v.2; contrabaixo bx:valsa2 v.55; bat:valsa2 v.32',
      'prato'],
      ['A', 'violino m o0 v.55; marimba m o1 v.24 p-.3; acordeao arp:valsa b55 v.24 p.3; pizz arp:valsa b43 v.5; contrabaixo bx:valsa2 v.55; ' +
        'bat:valsaf v.28', ''], ['B', 'metais m v.42; cordas m o1 v.55; trompa c v.46; acordeao arp:valsa b55 v.22; contrabaixo bx:valsa2 v.6; ' +
        'bat:valsa2 v.4', 'prato cresce'], ['A', 'acordeao m v.72; pizz arp:valsa b43 v.6; contrabaixo bx:valsa2 v.5; bat:valsaf v.24', 'cai']], troca: {
        clarineta: 'acordeao', acordeao: 'clarineta' } },

  cidade_miragem: { bpm: 124, tenso: 'bat:tensod v.5; alaude arp:repica b45 v.4',
    A: { h: 'A Bb A Gm Dm Bb Gm A', m: "e5/.5 f5/.5 e5/.5 d5/.5 c#5/1' e5/1 | d5/.5 c#5/.5 bb4/.5 c#5/.5 d5/2 | a4/.5 bb4/.5 c#5/.5 d5/.5 e5/1 g5/1 | " +
      "f5/.5 e5/.5 d5/1 bb4/2 | a5/1^ f5/.5 a5/.5 g5/.5 f5/.5 d5/1 | bb5/1 a5/.5 g5/.5 f5/1 d5/1 | g5/.5 f5/.5 d5/1 bb4/1 d5/1 | c#5/.5 bb4/.5 a4/2* r/1" },
    B: { h: 'Dm Gm C F Bb Gm A A', m: 'a4/.5 d5/.5 f5/1 a5/1.5 g5/.5 | g5/.5 a5/.5 bb5/1 g5/2 | e5/.5 f5/.5 g5/1 bb5/1 a5/.5 g5/.5 | a5/2 f5/2 | ' +
      'd5/.5 f5/.5 bb5/1 a5/.5 g5/.5 f5/1 | g5/1 bb5/.5 a5/.5 g5/.5 f5/.5 d5/1 | e5/1 f5/.5 e5/.5 d5/.5 c#5/.5 bb4/1 | a4/3 r/1',
      c: 'f4/4 | g4/4 | e4/4 | c5/2 a4/2 | bb4/4 | d4/4 | c#4/4 | e4/4' },
    forma: [['A', 'alaude m v.75; bat:maqsum v.34; cordas ped b45 v.2', 'v1.1'], ['A', 'alaude m v.7 p-.2; violino m v.42; bat:saidi v.42; ' +
      'contrabaixo bx:tango v.55; aco arp:corte b45 v.2 p.3', ''], ['B', 'violino m o0 v.6; ney m h v.4; alaude arp:galope b45 v.4; ' +
      'cordas cama c62 v.28 n3; celo c v.32; bat:saidi v.46; contrabaixo bx:tango v.55', 'cresce'],
      ['A', 'ney m v.6; alaude m o-1 v.6 p-.2; crotalo arp:pontos v.1; bat:saidi v.48; contrabaixo bx:tango v.55; cordas_s arp:corte b45 v.34', ''], ['B',
        'cordas m o0 v.6; ney m v.34; alaude arp:galope b45 v.42; cordas cama c62 v.3; bat:saidi v.48; contrabaixo bx:tango v.55; trompa c v.3', ''], ['A',
        'alaude m v.7; bat:maqsum v.42; contrabaixo bx:tango v.5; violino m h v.28', 'cai']], troca: { violino: 'ney', ney: 'violino' } },

  cidade_zefira: { bpm: 262, comp: 6, tenso: 'bat:tenso6 v.45; cordas_s arp:seis b41 v.3',
    A: { h: 'F C/E Dm Bb F/A Bb Gm7 C7', m: 'c5/2 f5/1 a5/2 g5/1 | g5/2 e5/1 c5/3 | f5/2 a5/1 d5/2 f5/1 | bb5/2 a5/1 f5/3 | a5/2 f5/1 c5/2 f5/1 | ' +
      'd5/1 f5/1 bb5/1 a5/1 g5/1 f5/1 | g5/2 bb4/1 d5/2 g5/1 | e5/3 c5/3', c: 'a4/6 | g4/6 | f4/6 | d4/3 f4/3 | c5/6 | bb4/6 | bb4/3 g4/3 | bb4/6' },
    B: { h: 'Bb C Am Dm Bb C Db Eb', m: 'd5/1 f5/1 bb5/1 d6/2 bb5/1 | c6/2 g5/1 e5/3 | c5/1 e5/1 a5/1 c6/2 a5/1 | a5/2 f5/1 d5/3 | ' +
      'd5/1 f5/1 bb5/1 a5/2 g5/1 | g5/2 c6/1 bb5/2 g5/1 | ab5/2 f5/1 c#5/2 f5/1 | g5/2 bb5/1 eb5/1 g5/1 bb5/1', c: 'f4/6 | e4/6 | e4/3 a4/3 | f4/6 | ' +
      'd4/6 | e4/6 | ab4/6 | bb4/6' },
    forma: [['A', 'acordeao m v.62; violao arp:jiga b41 v.42; contrabaixo bx:seis v.42', 'v1.08'], ['A', 'flauta m v.7; acordeao m h v.34 p.3; ' +
      'violao arp:jiga b41 v.46 p-.3; contrabaixo bx:jiga v.5; bat:mare v.3; glock arp:pontos b67 v.07 e.3', ''], ['B',
      'cordas m o0 v.66; flauta m o1 v.34; trompa c v.44; harpa arp:seis3 b41 v.34; cordas cama c62 v.3; contrabaixo bx:jiga v.55; bat:mare v.42',
      'prato cresce'],
      ['A', 'violino m v.6; acordeao m v.28 p.3; violao arp:jiga b41 v.42 p-.3; contrabaixo bx:jiga v.55; bat:mare v.38; clarineta c v.32', ''], ['B',
        'metais m v.36; cordas m o0 v.66; flauta m o1 v.36; trompa c v.46; harpa arp:seis3 b41 v.32; cordas cama c62 v.34; contrabaixo bx:jiga v.55; ' +
        'bat:mare v.46; timpano ped b38 v.34', 'prato'], ['A', 'assobio m v.66 r.4; acordeao m v.36; violao arp:jiga b41 v.46; contrabaixo bx:seis v.45; ' +
        'ganza arp:jiga v.1', 'cai']], troca: { flauta: 'assobio', violino: 'flauta' } },

  noite: { bpm: 60, tenso: 'bat:tenso v.42; tremolo cama c55 v.3 n3',
    A: { h: 'Ebmaj9 Gm7/D Abmaj9 Bb6 Cm9 Gm7 Abmaj7 Abm6', m: 'g5/1.5 f5/.5 bb4/2 | d5/1 f5/1 bb4/2 | c5/1.5 eb5/.5 g5/2 | f5/3 r/1 | ' +
      'eb5/1 d5/.5 eb5/.5 g5/2 | f5/1 d5/1 bb4/2 | c5/1 eb5/1 g5/2 | f5/1 eb5/1 b4/2', c: 'bb3/4 | d4/4 | c4/2 eb4/2 | d4/4 | g4/4 | f4/2 d4/2 | eb4/4 | ' +
      'eb4/2 b3/2' },
    B: { h: 'Abmaj7 Bb Gm7 Cm Fm9 Bb7sus4 Ebmaj9 Ebmaj9', m: 'c5/1.5 g5/.5 f5/1 eb5/1 | d5/1.5 eb5/.5 f5/1 bb4/1 | bb4/1.5 f5/.5 eb5/1 d5/1 | eb5/1 c5/3 | ' +
      'ab4/1 c5/1 g5/2 | f5/2 eb5/2 | bb4/1 d5/1 g5/2 | r/4', c: 'eb4/4 | f4/4 | d4/4 | g4/4 | ab4/4 | ab4/2 f4/2 | g4/4 | g4/2 bb4/2' },
    forma: [['A', 'feltro m v.72; feltro arp:largo b39 v.42', 'v.86'], ['B', 'celesta m v.72 r.45; feltro arp:largo b39 v.42; cordas cama c64 v.24 n3; ' +
      'vidro cama c70 v.14 n3', ''], ['A', 'flauta m v.62 r.45; feltro arp:largo b39 v.42; harpa arp:raro b51 v.22 p.4; cordas cama c62 v.28 n3; ' +
      'celo c v.36; contrabaixo bx:longo v.34', ''], ['B', 'violino m v.66; feltro arp:largo b39 v.42; celo c v.4; cordas cama c62 v.3; ' +
      'contrabaixo bx:longo v.36; coro_o cama c66 v.16 n3', 'cresce'], ['A', 'feltro m v.62; vidro cama c67 v.18 n3', 'cai v.98']], troca: {
      flauta: 'violino', violino: 'flauta', celesta: 'caixinha' } },

  combate: { bpm: 152, volta: 1,
    I: { h: 'Am Am F G', m: "a4/.5' a4/.5 e5/.5' a4/.5 d5/.5 a4/.5 c5/.5 b4/.5 | a4/.5' a4/.5 e5/.5' a4/.5 d5/.5 a4/.5 c5/.5 e5/.5 | " +
      "f5/.5' c5/.5 a4/.5 c5/.5 f5/.5 c5/.5 a5/.5 f5/.5 | g5/.5' d5/.5 b4/.5 d5/.5 g5/.5 d5/.5 b5/.5 g5/.5" },
    A: { h: 'Am Am F G Am C Dm E', m: "a4/.5 e5/1' d5/.5 c5/.5 d5/.5 e5/1 | a4/.5 c5/1 b4/.5 a4/1 e4/1 | f4/.5 c5/1' b4/.5 a4/.5 b4/.5 c5/1 | " +
      "d5/1 b4/.5 d5/.5 g5/2 | a5/1' g5/.5 e5/1 d5/.5 c5/1 | e5/.5 g5/1 e5/.5 c5/1 d5/.5 e5/.5 | f5/1' e5/.5 d5/1 a4/.5 d5/1 | e5/1.5 d5/.5 b4/1 g#4/1",
      c: 'e4/4 | c4/4 | a3/2 c4/2 | b3/2 d4/2 | c4/2 e4/2 | g4/2 e4/2 | f4/2 a4/2 | g#4/4' },
    B: { h: 'F G Em Am F G C:2 E/G#:2 Am', m: "a5/1.5' g5/.5 f5/1 c5/1 | b4/.5 d5/.5 g5/1.5 a5/.5 b5/1 | b5/1' g5/.5 e5/1 d5/.5 e5/1 | c5/1 e5/1 a5/2 | " +
      "a5/1.5' g5/.5 f5/.5 g5/.5 a5/1 | b5/1.5 a5/.5 g5/.5 a5/.5 b5/1 | c6/1' g5/1 b5/1 g#5/1 | a5/3 r/1", c: 'c5/2 a4/2 | d5/2 b4/2 | g4/2 b4/2 | ' +
      'c5/2 e5/2 | c5/2 a4/2 | d5/2 g4/2 | e4/2 g#4/2 | c5/4' },
    C: { h: 'Dm F Bb E Dm F Bb E', m: "d4/1.5' a4/.5 g4/1 f4/1 | c5/2 a4/1 f4/1 | bb4/1.5' f5/.5 d5/1 bb4/1 | g#4/2 b4/1 e5/1 | d5/1.5' a5/.5 g5/1 f5/1 | " +
      "a5/2 f5/1 c5/1 | d5/1 f5/1 bb5/1 f5/1 | e5/1 g#5/1 b5/2", c: 'f3/4 | a3/4 | d4/4 | e4/4 | f4/4 | c5/4 | bb4/4 | b4/4' },
    forma: [['I', 'cordas_s m v.8; taiko arp:bloco v.3; guita_m arp:galope b40 v.36; tremolo cama c57 v.24 n3', 'sobe cresce vira:virat'], ['A',
      'violino m v.92; cordas m o0 v.56; guita_m arp:galope b40 v.42; cordas_s arp:repica b45 v.36 p.2; baixo bx:rock v.62; bat:rock v.6; trompa c v.36',
      'prato'],
      ['B', 'cordas m o0 v.8; lead m v.24; metais c v.4; guita arp:bloco b40 n1 v.42; cordas cama c62 v.34; baixo bx:rock v.62; bat:refrao v.62; ' +
        'timpano ped b38 v.34', 'prato vira'], ['C', 'metais m v.86; trompa m v.62; cordas_s arp:motor b38 v.42; guita_m arp:galope b38 v.36; ' +
        'bat:guerra2 v.55; baixo bx:oitavas v.5; coro_g cama c52 v.34 n3', 'prato cresce sobe'],
      ['A', 'guita_l m v.92; violino m o1 v.6; guita_m arp:galope b40 v.4; cordas_s arp:repica b45 v.34; metais arp:corte b52 v.24; baixo bx:rock v.62; ' +
        'bat:rock v.62; cordas c v.34', 'prato'], ['B', 'cordas m o1 v.8; metais m v.5; coro cama c69 v.34 n3; guita arp:bloco b40 n1 v.42; ' +
        'cordas_s arp:repica b45 v.3; baixo bx:rock v.62; bat:rock2 v.6; timpano ped b38 v.34; trompa c v.42', 'prato vira v1.04']] },

  chefe: { bpm: 160, volta: 1, tenso: 'coro cama c66 v.4 n3; bat:guerra v.4; guita arp:bloco b38 n1 v.3',
    I: { h: 'Dm Eb Dm Eb', m: "d4/1.5' d4/.5 eb4/1 d4/1 | bb4/2' g4/2 | d4/1.5' d4/.5 f4/1 a4/1 | bb4/2' eb5/2" },
    A: { h: 'Dm Dm Bb C Dm Gm Eb A7', m: "d5/1.5' c5/.5 d5/1 f5/1 | e5/.5 f5/.5 e5/.5 d5/.5 a4/2 | bb4/1.5' a4/.5 bb4/1 d5/1 | c5/1 g4/1 e5/2 | " +
      "d5/1.5' e5/.5 f5/1 a5/1 | g5/1 bb5/1 a5/.5 g5/.5 d5/1 | eb5/1 g5/1 bb5/1' g5/1 | a5/2 c#5/1 e5/1", c: 'a4/4 | f4/2 d4/2 | f4/4 | g4/4 | a4/2 f4/2 | ' +
      'bb4/2 g4/2 | g4/2 bb4/2 | c#4/2 g4/2' },
    B: { h: 'Bb C Am Dm Gm Dm/F Eb A', m: "f5/2' d5/.5 f5/.5 bb5/1 | g5/2 e5/.5 g5/.5 c6/1 | a5/1.5' g5/.5 e5/1 c5/1 | d5/1 f5/1 a5/2 | " +
      "bb5/1.5' a5/.5 g5/1 d5/1 | a5/1.5 g5/.5 f5/1 d5/1 | g5/1 bb5/1 eb5/1 g5/1 | e5/1 c#5/1 a4/2", c: 'd5/2 bb4/2 | e5/2 c5/2 | c5/2 a4/2 | a4/2 f4/2 | ' +
      'd5/2 bb4/2 | a4/4 | bb4/4 | c#5/2 e4/2' },
    C: { h: 'Dm Eb Dm Eb Dm F Gm A', m: "d4/1' d4/1 a4/1 bb4/1 | g4/2 eb4/2 | d4/1' d4/1 a4/1 d5/1 | eb5/2 bb4/2 | f5/1' e5/1 d5/1 a4/1 | c5/2 a4/2 | " +
      "bb4/1' d5/1 g5/1 d5/1 | c#5/2 e5/2", c: 'd3/4 | eb3/4 | d3/4 | eb3/4 | a3/4 | c4/4 | d4/4 | a3/2 c#4/2' },
    forma: [['I', 'coro_g m o-1 v.75; metais m v.4; orgao cama c52 v.2 n3; bat:guerra2 v.6; tremolo cama c57 v.24 n3', 'cresce sobe vira:virat prato'], ['A',
      'metais m v.82; cordas m o0 v.64; coro_g cama c52 v.42 n3; guita_m arp:galope b38 v.44; cordas_s arp:motor b50 v.34; baixo bx:galope v.6; ' +
      'bat:rock v.6', 'prato'],
      ['B', 'cordas m o0 v.75; coro m v.42; trompa c v.5; guita arp:bloco b38 n1 v.42; cordas cama c60 v.34; baixo bx:rock v.62; bat:refrao v.62; ' +
        'timpano ped b38 v.4', 'prato vira'], ['C', 'coro_g m o-1 v.75; trompa m v.5; cordas_s arp:riff b38 v.5; bat:guerra2 v.66; tubo guia c57 v.22; ' +
        'sub ped b26 v.34', 'prato cresce sobe'],
      ['A', 'guita_l m v.84; metais m v.68; coro cama c66 v.34 n3; guita_m arp:galope b38 v.42; cordas_s arp:motor b50 v.36; baixo bx:galope v.6; ' +
        'bat:rock2 v.6; trompa c v.42', 'prato'], ['B', 'cordas m o1 v.75; metais m v.5; coro m v.46; coro_g cama c50 v.36 n3; ' +
        'guita arp:bloco b38 n1 v.42; baixo bx:rock v.62; bat:rock2 v.6; timpano ped b38 v.4; trompa c v.46', 'prato vira v1.04']] },

  chefe_final: { bpm: 166, volta: 1, tenso: 'coro cama c69 v.36 n3; bat:guerra v.4; soprano guia c81 v.24',
    I: { h: 'Am F Dm E', m: "a4/3 e5/1 | d5/2 c5/2 | b4/3 c5/1 | g#4/4", c: 'a2/4 | f2/4 | d3/4 | e2/4' },
    A: { h: 'Am F Dm E Am F Bb E', m: "a4/1.5' e5/.5 d5/1 c5/1 | a4/1 c5/1 f5/1 e5/1 | d5/1.5' a5/.5 g5/1 f5/1 | e5/2 g#4/1 b4/1 | " +
      "a4/1.5' e5/.5 d5/1 c5/1 | f5/1 e5/.5 c5/.5 a5/2 | bb5/1' f5/1 d5/1 f5/1 | e5/1 g#5/1 b5/2", c: 'e4/4 | a4/2 c5/2 | f4/2 a4/2 | b4/4 | c5/2 a4/2 | ' +
      'a4/2 c5/2 | d5/2 bb4/2 | b4/2 e5/2' },
    B: { h: 'Fmaj7 G Em7 Am7 Dm7 G Cadd9 E7/G#', m: "a4/1.5' e5/.5 d5/1 c5/1 | b4/1.5 c5/.5 d5/1 g4/1 | g4/1.5' d5/.5 c5/1 b4/1 | c5/1 a4/3 | " +
      "a4/1.5' f5/.5 e5/1 d5/1 | d5/1.5 e5/.5 g5/1 b4/1 | e5/3' d5/1 | d5/1.5 c5/.5 b4/1 g#4/1", c: 'c5/4 | d5/2 b4/2 | b4/4 | e5/2 c5/2 | f4/2 a4/2 | ' +
      'b4/2 d5/2 | c5/2 g4/2 | b4/2 e4/2' },
    C: { h: 'Fmaj7 Fm6 Em7 A7 Dm7 Bb Am E7', m: 'a4/.5 c5/.5 e5/1 g5/1.5 e5/.5 | f5/1.5 eb5/.5 d5/1 c5/1 | d5/1 e5/1 g5/1 b5/1 | a5/1.5 g5/.5 e5/1 c#5/1 | ' +
      'd5/.5 e5/.5 f5/1 a5/1.5 f5/.5 | d5/1 f5/1 bb5/2 | a5/2 e5/2 | d5/1 b4/1 g#4/2', c: 'c4/4 | ab3/4 | b3/4 | c#4/4 | f4/4 | d4/4 | c4/4 | b3/4' },
    D: { h: 'Fmaj7 G Em7 Am7 Fmaj7 G Abmaj7 Bb', m: "a5/1.5' e6/.5 d6/1 c6/1 | b5/1.5 c6/.5 d6/1 g5/1 | g5/1.5' d6/.5 c6/1 b5/1 | c6/1 a5/3 | " +
      "a5/1.5' e6/.5 d6/1 c6/1 | b5/1.5 d6/.5 g6/2 | eb6/1.5' c6/.5 g5/2 | f5/1 bb5/1 d6/2", c: 'c5/2 e5/2 | d5/4 | b4/2 d5/2 | e5/4 | c5/2 a4/2 | ' +
      'd5/2 g5/2 | c5/2 eb5/2 | d5/2 f5/2' },
    forma: [['I', 'orgao m v.78; orgao cama c55 v.3 n3; coro_g cama c50 v.36 n3; sub ped b26 v.3; tubo c o1 v.3; bat:abalo v.4', 'cresce sobe vira:virat'],
      ['A', 'metais m o0 v.76; trompa m o-1 v.5; cordas m o0 v.56; guita_m arp:galope b40 v.44; cordas_s arp:motor b45 v.4; coro_g cama c50 v.36 n3; ' +
      'baixo bx:galope v.6; bat:rock v.6; orgao cama c57 v.14 n3', 'prato'],
      ['B', 'cordas m o1 v.82; violino m o1 v.46; coro cama c69 v.4 n3; metais c v.36; guita arp:bloco b40 n1 v.42; piano arp:oitavo b57 v.3; ' +
        'baixo bx:rock v.62; bat:refrao v.6; trompa c v.36; timpano ped b38 v.36', 'prato vira'], ['A', 'guita_l m v.92; metais arp:corte b52 v.3; ' +
        'cordas_s arp:motor b45 v.42; guita_m arp:galope b40 v.44; coro m v.54; baixo_syn bx:synth b33 v.36; baixo bx:galope v.45; bat:rock2 v.6; ' +
        'trompa c v.36', 'prato'],
      ['C', 'piano m v.75; piano arp:aberto b41 v.42; caixinha m o1 v.14 r.6; vidro cama c67 v.22 n3; pad cama c60 v.2 n3', 'cresce sobe v.8'], ['D',
        'cordas m o0 v.8; soprano m o-1 v.55; metais m o-1 v.58; coro cama c72 v.42 n3; trompa c o-1 v.42; guita arp:bloco b40 n1 v.42; ' +
        'cordas_s arp:motor b53 v.3; baixo bx:rock v.62; bat:rock2 v.58; timpano ped b38 v.4; glock m v.12; orgao cama c57 v.14 n3', 'tom2 prato vira']] },

  abismo: { bpm: 52, tenso: 'bat:guerra2 v.45; tremolo cama c50 v.36 n3',
    A: { h: 'Dm Dm Eb Dm Gm Eb Bb A', m: 'd3/2 eb3/1 d3/1 | a3/2 g3/1 f3/1 | g3/1.5 f3/.5 eb3/2 | d3/4 | g3/2 bb3/1 a3/1 | g3/2 eb3/2 | ' +
      'f3/1 bb3/1 d4/1 bb3/1 | a3/2 c#3/2', c: 'a4/4 | f4/4 | eb4/2 g4/2 | f4/2 d4/2 | d4/2 g4/2 | bb4/4 | d4/2 f4/2 | e4/4' },
    B: { h: 'Cm Gm Eb Dm Bb Gm Eb A', m: 'c4/1 eb4/1 g4/2 | d4/2 bb3/2 | g4/1.5 f4/.5 eb4/2 | f4/1 e4/1 d4/2 | d4/1 f4/1 bb4/2 | a4/1 g4/1 d4/2 | ' +
      'eb4/1 g4/1 bb3/2 | c#4/4', c: 'c3/4 | g2/4 | eb3/4 | d3/4 | bb2/4 | g2/4 | eb3/4 | a2/4' },
    forma: [['A', 'coro_g m v.8 r.6; sub ped b26 v.3; bat:abalo v.42', 'v.85'], ['A', 'coro_g m v.8 r.6; coro_g cama c45 v.36 n3; celo c o0 v.36; ' +
      'bat:abalo v.46; sub ped b26 v.34; tubo guia c50 v.18', ''], ['B', 'celo m v.72 r.4; coro_g cama c48 v.42 n3; tremolo cama c55 v.12 n3; ' +
      'sub ped b26 v.3; bat:lento v.46', 'cresce'], ['A', 'coro_g m o0 v.7 r.6; trompa m o0 v.36; orgao cama c50 v.14 n3; bat:abalo v.5; sub ped b26 v.34; ' +
      'coro_o c v.3', 'cai']], troca: {} },

  astral: { bpm: 62, tenso: 'tremolo cama c60 v.24 n3; bat:lento v.42; celesta arp:oitavo b64 v.24',
    A: { h: 'Emaj9 F#/E G#m7 C#m9 Amaj7 B6 E/G# F#7sus4', m: 'b5/1.5 e5/.5 f#5/1 g#5/1 | a#5/2 f#5/2 | f#5/1.5 b4/.5 d#5/1 f#5/1 | e5/1 g#5/3 | ' +
      'e5/1 g#5/1 c#6/2 | b5/2 g#5/1 f#5/1 | e5/1 b4/1 g#5/2 | f#5/4', c: 'g#4/4 | c#4/4 | d#4/4 | e4/2 b4/2 | c#5/4 | g#4/4 | b4/4 | b4/2 e4/2' },
    B: { h: 'Cmaj7 D Emaj7 Emaj7 Cmaj7 D G#m7 A6', m: 'b4/1 e5/1 g5/2 | f#5/1 a5/1 d6/2 | g#5/3 b5/1 | d#6/2 b5/2 | g5/1.5 e5/.5 b5/2 | ' +
      'a5/1.5 f#5/.5 d5/2 | d#5/1 f#5/1 b5/2 | c#6/2 a5/1 f#5/1', c: 'e4/4 | f#4/4 | g#4/4 | b4/2 d#5/2 | c5/4 | a4/4 | f#4/2 b4/2 | e4/4' },
    forma: [['A', 'celesta m v.6 r.6 e.3; vidro cama c68 v.4 n4; harpa arp:raro b52 v.36 p.3', 'v1.1'], ['A', 'soprano m o-1 v.54 r.55; ' +
      'coro_o cama c68 v.3 n3; vidro cama c66 v.3 n3; harpa arp:onda b52 v.24 p-.3; celesta arp:raro b64 v.24 e.4 p.4', ''], ['B',
      'flauta m v.6 r.55; coro cama c70 v.3 n3; cordas cama c66 v.28; harpa arp:onda b52 v.26 p-.3; celo c v.34; glock guia c88 v.1 e.3', 'cresce'], ['A',
      'violino m v.42 r.6; vidro cama c68 v.34 n4; celesta arp:largo b64 v.26 e.3; coro_o cama c66 v.24 n3; harpa arp:sobe b40 v.16', 'cai']], troca: {
      flauta: 'soprano', violino: 'flauta' } },

  eco: { bpm: 88, tenso: 'bat:synth v.4; baixo_syn bx:synth b30 v.4; serra arp:neon b54 v.2 e.2',
    A: { h: 'F#m9 Dmaj7 A E F#m Dmaj7 Bm7 C#7sus4:2 C#7:2', m: 'f#4/1.5 c#5/.5 b4/1 a4/1 | a4/1 c#5/1 f#4/2 | e4/1.5 c#5/.5 b4/1 a4/1 | b4/3 g#4/1 | ' +
      'f#4/1.5 c#5/.5 e5/1 c#5/1 | d5/1.5 c#5/.5 a4/2 | b4/1 d5/1 f#5/1 e5/1 | c#5/2 g#4/1 b4/1', c: 'c#5/4 | d5/2 c#5/2 | c#5/4 | b4/2 g#4/2 | a4/4 | ' +
      'f#4/2 a4/2 | f#4/4 | f#4/2 f4/2' },
    B: { h: 'D E C#m7 F#m D E A C#/F', m: 'f#5/1.5 e5/.5 d5/1 a4/1 | g#4/.5 b4/.5 e5/2 g#5/1 | g#5/1.5 e5/.5 c#5/1 b4/1 | a4/3 g#4/.5 a4/.5 | ' +
      'f#5/1.5 e5/.5 d5/1 f#5/1 | e5/1 g#5/1 b5/2 | a5/1.5 e5/.5 c#5/2 | f5/1 g#5/1 b5/2', c: 'a4/4 | b4/4 | g#4/4 | c#5/4 | a4/4 | b4/2 e4/2 | c#5/4 | ' +
      'g#4/4' },
    forma: [['A', 'fm m v.6 r.4 e.3; pad cama c60 v.4 n4; sub ped b26 v.22', 'v1.1'], ['A', 'lead m v.76 e.24; fm arp:sinc b54 v.3 p-.3; ' +
      'pad cama c60 v.42; baixo_syn bx:oito b30 v.45; bat:synth2 v.42', 'sobe'], ['B', 'lead m v.7 e.24; cordas m o0 v.4; pad cama c62 v.46; ' +
      'serra arp:neon b54 v.16 p.3 e.3; baixo_syn bx:synth b30 v.45; bat:synth v.42; glock guia c85 v.08 e.4', 'prato vira'],
      ['A', 'piano m v.6 r.4; serra arp:neon b54 v.14 p.3 e.3; pad cama c60 v.42; coro_o c v.24; baixo_syn bx:oito b30 v.4; bat:synth2 v.4', ''], ['B',
        'violino m v.72 r.4; lead m v.42 e.24; pad cama c62 v.46; serra arp:neon b54 v.16 p.3 e.3; baixo_syn bx:synth b30 v.45; bat:synth v.44; ' +
        'coro cama c69 v.2 n3', 'prato'], ['A', 'fm m v.55 r.5 e.35; pad cama c60 v.42; caixinha m o1 v.14 e.3', 'cai']], troca: { lead: 'violino' } },

  triste: { bpm: 58, volta: 0, descansa: 6,
    A: { h: 'Dm9 Em7 Cmaj9/E Fmaj7 Bbmaj7 G6/B Am9 E7/G#', m: 'a4/1.5 e5/.5 d5/1 c5/1 | b4/1.5 c5/.5 d5/1 g4/1 | g4/1.5 d5/.5 c5/1 b4/1 | c5/1 a4/3 | ' +
      'a4/1.5 f5/.5 e5/1 d5/1 | d5/1.5 e5/.5 g5/1 b4/1 | e5/3 d5/1 | d5/1.5 c5/.5 b4/1 g#4/1', c: 'f4/4 | g4/2 e4/2 | e4/2 d4/2 | c4/4 | d4/2 f4/2 | ' +
      'g4/4 | c5/2 g4/2 | e4/4' },
    B: { h: 'Fmaj7 Fm6 Em7 A7 Dm7 G7sus4:2 G7:2 Abmaj7 Bb', m: 'a4/.5 c5/.5 e5/1 g5/1.5 e5/.5 | f5/1.5 eb5/.5 d5/1 c5/1 | d5/1 e5/1 g5/1 b5/1 | ' +
      'a5/1.5 g5/.5 e5/1 c#5/1 | d5/.5 e5/.5 f5/1 a5/1.5 f5/.5 | g5/2 f5/1 e5/.5 d5/.5 | eb5/1.5 c5/.5 g5/2 | f5/1 d5/1 bb4/1 d5/1',
      c: 'c4/4 | d4/2 ab3/2 | g3/2 b3/2 | c#4/2 e4/2 | f4/2 a4/2 | c5/2 b4/2 | c4/2 eb4/2 | d4/2 f4/2' },
    Z: { h: 'Fmaj7 Fm6 Cadd9 Cadd9', m: 'a4/1.5 e5/.5 d5/1 c5/1 | ab4/1.5 d5/.5 c5/1 b4/1 | c5/4 | r/4' },
    forma: [['A', 'feltro m v.8; feltro arp:largo b38 v.42', 'v.84'], ['A', 'violino m v.55; feltro arp:largo b38 v.46; celo c v.42; ' +
      'cordas cama c62 v.26 n3', ''], ['B', 'cordas m o0 v.7; feltro arp:aberto b38 v.46; celo c v.46; cordas cama c60 v.36; contrabaixo bx:longo v.36; ' +
      'harpa arp:onda b53 v.12; coro_o cama c67 v.2 n3', 'cresce'], ['A', 'feltro m v.7; celo c v.36; cordas cama c62 v.22 n3; feltro arp:largo b38 v.4',
      'v.88'], ['Z', 'caixinha m o1 v.66 r.55; cordas cama c64 v.22 n3; feltro arp:calmo b41 v.3', 'v.8 cai']] },

  vitoria: { bpm: 124, uma: 1,
    A: { h: 'C Ab Bb C', m: "g4/.5! g4/.25! g4/.25! c5/1' e5/1 g5/1 | c6/1.5' bb5/.5 ab5/1 eb5/1 | f5/1 bb5/1 d6/1' bb5/1 | c6/4'",
      c: 'e4/2 g4/2 | c5/2 ab4/2 | bb4/2 f4/2 | g4/4' },
    B: { h: 'Fmaj7 G Em7 Am7 Fmaj7 G Cadd9 Cadd9', m: 'a4/1.5 e5/.5 d5/1 c5/1 | b4/1.5 c5/.5 d5/1 g4/1 | g4/1.5 d5/.5 c5/1 b4/1 | c5/1 a4/3 | ' +
      'a4/1.5 f5/.5 e5/1 d5/1 | d5/1.5 e5/.5 g5/1 b4/1 | c5/4 | r/4', c: 'c4/4 | d4/4 | b3/4 | c4/2 e4/2 | f4/4 | g4/2 d4/2 | e4/4 | e4/4' },
    forma: [['A', 'metais m v.7; cordas m o0 v.5; trompa c v.5; cordas cama c62 v.34; coro cama c72 v.3 n3; baixo bx:marcha v.55; bat:marcha v.4; ' +
      'timpano ped b36 v.46; glock m o1 v.14', 'prato'], ['B', 'flauta m v.82; violao arp:dedo b41 v.55; cordas cama c62 v.3 n3; baixo bx:pop v.45; ' +
      'bat:passeio v.3; harpa arp:onda b53 v.14; trompa c v.3', 'cai prato']] },
};

// =====================================================================================================================
// 4. ORQUESTRA — banco de amostras (esculpidas num worker, por prioridade), mesa de mixagem e o tocador que agenda as notas
// =====================================================================================================================
const INST = (() => { try { return oficina().INST; } catch (e) { return {}; } })(), zona = (D, m) => { const [a, b, p] = D.z, n = Math.round((b - a) / p);
  return a + p * Math.max(0, Math.min(n, Math.round((m - a) / p))); };
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

class Banco {
  constructor() { this.m = new Map(); this.fila = []; this.id = 0; this.esp = new Map(); this.trab = []; this.mb = 0; this.liga(); }
  liga() {
    const src = 'const O=(' + oficina.toString() + ')();onmessage=e=>{const [id,t,n,a]=e.data;let S=null,x="";try{S=t==="i"?O.instrumento(n,a):' +
      't==="s"?O.efeito(n,a):O.sala(n)}catch(q){x=String(q&&q.stack||q)}postMessage([id,S,x],S?S.c.map(b=>b.buffer):[])}';
    const nuc = navigator.hardwareConcurrency || 4, n = nuc > 7 ? 3 : nuc > 3 ? 2 : 1; try { const u = URL.createObjectURL(new Blob([src], {
      type: 'text/javascript' })); for (let i = 0; i < n; i++) { const w = { w: new Worker(u), livre: true, ligeiro: n > 2 && i === 0 };
      w.w.onmessage = e => { w.livre = true; this.chegou(e.data); this.anda(); }; w.w.onerror = e => { e.preventDefault && e.preventDefault();
      this.semWorker(); }; this.trab.push(w); } } catch (e) { this.semWorker(); } }
  // Sem worker (página que os proíbe): esculpe aqui, uma amostra por vez e com folga entre elas
  semWorker() { if (this.local) return; for (const w of this.trab) try { w.w.terminate(); } catch (e) {} this.trab = []; this.local = oficina();
    for (const [, j] of this.esp) this.fila.unshift(j); this.esp.clear(); this.anda(); }
  // tipo: i instrumento | s efeito | r sala. prio menor sai antes. Devolve a promessa da amostra
  pede(tipo, nome, arg, prio = 5) { const k = tipo + ':' + (tipo === 'r' ? nome.dur : nome) + ':' + (arg ?? ''), a = this.m.get(k);
    if (a) { if (a.job && prio < a.job.prio) a.job.prio = prio; return a.p; } const r = { k, buf: null, uso: 0 }; r.p = new Promise(ok => { r.ok = ok; });
    r.job = { id: ++this.id, tipo, nome, arg, prio, r }; this.m.set(k, r); this.fila.push(r.job); this.anda(); return r.p; }
  // O trabalhador ligeiro só esculpe efeitos e salas: um golpe não espera um coro ficar pronto
  tira(ligeiro) { let b = -1; for (let i = 0; i < this.fila.length; i++) if (!(ligeiro && this.fila[i].tipo === 'i') && (b < 0 ||
    this.fila[i].prio < this.fila[b].prio)) b = i; return b < 0 ? null : this.fila.splice(b, 1)[0]; }
  anda() { if (this.local) { if (this.tm || !this.fila.length) return; this.tm = setTimeout(() => { this.tm = 0; const j = this.tira();
    if (j) { let S = null, x = ''; try { S = j.tipo === 'i' ? this.local.instrumento(j.nome, j.arg) : j.tipo === 's' ? this.local.efeito(j.nome,
    j.arg) : this.local.sala(j.nome); } catch (e) { x = String(e); } this.esp.set(j.id, j); this.chegou([j.id, S, x]); } this.anda(); }, 24); return; }
    for (const w of this.trab) if (w.livre) { const j = this.tira(w.ligeiro); if (!j) continue; w.livre = false; this.esp.set(j.id, j);
      w.w.postMessage([j.id, j.tipo, j.nome, j.arg]); } }
  chegou([id, S, x]) { const j = this.esp.get(id); if (!j) return; this.esp.delete(id); const r = j.r; r.job = null;
    if (!S) { console.error('som ' + j.nome + ': ' + x); r.falhou = true; r.ok(null); return; } this.poe(r, S); r.ok(r); }
  poe(r, S) { const b = new AudioBuffer({ length: S.c[0].length, numberOfChannels: S.c.length, sampleRate: S.sr || 44100 });
    S.c.forEach((c, i) => b.copyToChannel(c, i)); r.buf = b; r.ini = S.ini; r.fim = S.fim; r.uso = performance.now();
    r.tam = b.length * b.numberOfChannels * 4 / 1048576; this.mb += r.tam; }
  tem(tipo, nome, arg) { const r = this.m.get(tipo + ':' + nome + ':' + (arg ?? '')); if (r && r.buf) { r.uso = performance.now(); return r; } return null; }
  // Solta as amostras de instrumento há mais tempo sem uso quando a memória passa do teto
  limpa(teto = 130) { if (this.mb < teto) return; const L = [...this.m.values()].filter(r => r.buf && r.k[0] === 'i' &&
    performance.now() - r.uso > 45000).sort((a, b) => a.uso - b.uso); for (const r of L) { if (this.mb < teto * .8) break; this.mb -= r.tam;
    this.m.delete(r.k); } }
  amostras(T, i) { const U = precisa(T); U.z = U.z || []; if (U.z[i]) return U.z[i]; const L = []; for (const [n, s] of U[i]) { const D = INST[n];
    for (const z of new Set([...s].map(m => D.z ? zona(D, m) : 0))) L.push([n, z]); } return U.z[i] = L; }
  secao(T, i, prio = 3) { return Promise.all(this.amostras(T, i).map(([n, z]) => this.pede('i', n, z, prio))); }
  // Um tema novo passa na frente: o que sobrou dos outros na fila vai para o fim
  foco() { for (const j of this.fila) if (j.tipo === 'i' && j.prio < 10) j.prio += 10; }
  // Pede o tema inteiro na ordem em que vai tocar; a promessa cumpre quando a seção de entrada está pronta (o resto chega enquanto ela toca)
  tema(T, i = 0, prio = 3) { const n = T.forma.length, p = this.secao(T, i % n, prio); for (let k = 1; k < n; k++) this.secao(T, (i + k) % n,
    prio + k * .15); return p; }
  // Falta quanto da seção (0 pronta .. 1)
  falta(T, i) { const L = this.amostras(T, i); let f = 0; for (const [n, z] of L) if (!this.tem('i', n, z)) f++; return f / Math.max(1, L.length); }
}

// Lugar de cada um no palco: [estéreo, reverberação, volume]
const PALCO = { cordas: [-.12, .34, 1], cordas_s: [.12, .26, .9], tremolo: [.05, .36, .9], violino: [-.22, .34, .82], celo: [.26, .32, 1], pizz: [.18, .3,
  .95], harpa: [-.36, .36, .9], violao: [.14, .2, .95], aco: [-.3, .2, .75], koto: [-.1, .3, .85], shamisen: [.12, .22, .8], alaude: [-.08, .22, .9],
  cravo: [.1, .26, .7], piano: [0, .24, 1], feltro: [0, .34, 1.05],
  flauta: [.12, .34, .8], shaku: [.06, .42, .85], ney: [-.06, .4, .85], clarineta: [-.18, .3, .8], assobio: [.05, .46, .55], acordeao: [.16, .2, .7],
    trompa: [-.3, .4, .95], metais: [.26, .32, .8], orgao: [0, .4, .8], coro: [0, .46, .9], coro_o: [0, .46, .95], coro_g: [0, .46, 1.05], soprano: [.05, .5,
    .75], celesta: [.3, .36, .75], caixinha: [-.12, .4, .7], glock: [.34, .4, .6], tubo: [-.34, .42, .8], marimba: [.3, .26, .95], vidro: [0, .5, .8],
  baixo: [0, .04, .9], contrabaixo: [.05, .12, .95], sub: [0, .02, .9], baixo_syn: [0, .03, .9], pad: [0, .34, .8], serra: [.1, .24, .6], lead: [0, .28, .7],
    fm: [0, .28, .85], guita: [0, .12, .62], guita_m: [0, .06, .62], guita_l: [.08, .24, .62], timpano: [.24, .36, 1],
  bumbo: [0, .04, 1.05], caixa: [.04, .16, .85], caixa80: [0, .3, .8], aro: [-.18, .16, .6], chimbal: [.3, .05, .44], chimbal_a: [.3, .08, .42],
    conducao: [-.32, .1, .42], prato: [0, .24, .66], sobe: [0, .3, .55], tom: [-.2, .18, .9], taiko: [0, .34, 1.15], taiko_m: [.2, .3, .85], shime: [-.24,
    .22, .5], taiko_aro: [.32, .24, .45], gongo: [0, .4, .9], dum: [0, .14, 1], tek: [.16, .16, .55], ka: [-.16, .16, .45], bodhran: [0, .2, 1],
    pandeiro: [.28, .16, .42], ganza: [-.34, .1, .44], guizo: [.36, .24, .36], crotalo: [-.3, .34, .34], palmas: [.14, .24, .55], bigorna: [-.36, .34, .4],
    vaporzinho: [.36, .24, .4], ondas: [0, .2, .4] };

// Mesa: música e efeitos em caminhos separados, reverberação de cada um, compressor suave e limitador no fim. Serve para tempo real e para ensaio fora dele
function mesa(x) {
  const G = (v, d) => { const g = x.createGain(); g.gain.value = v; if (d) g.connect(d); return g;
    }, M = { x, G, vivas: 0, teto: x.startRendering ? 1e9 : 150 };
  M.fim = G(1, x.destination); const teto = x.createWaveShaper(), n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) {
    const v = (i / (n - 1) * 2 - 1) * 1.6, a = Math.abs(v); c[i] = Math.sign(v) * (a < .8 ? a : .8 + .17 * Math.tanh((a - .8) / .17)); } teto.curve = c;
    teto.connect(M.fim);
  const pre = G(1 / 1.6, teto), comp = x.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 14; comp.ratio.value = 2.6;
    comp.attack.value = .012; comp.release.value = .22; M.comp = comp; M.pos = G(1.25, pre); comp.connect(M.pos); M.tudo = G(1, comp);
  M.mus = G(.6, M.tudo); M.abaixa = G(1, M.mus); M.musF = x.createBiquadFilter(); M.musF.type = 'lowpass'; M.musF.frequency.value = 20000;
    M.musF.Q.value = .5; M.musF.connect(M.abaixa); const ar = x.createBiquadFilter(), lama = x.createBiquadFilter(); ar.type = 'highshelf';
    ar.frequency.value = 4200; ar.gain.value = 4; lama.type = 'peaking'; lama.frequency.value = 330; lama.Q.value = .8; lama.gain.value = -1.8;
  lama.connect(ar); ar.connect(M.musF); M.entraMus = G(1, lama);
  M.salao = x.createConvolver(); M.salao.normalize = false; M.salao.connect(G(.9, M.musF)); const hp = x.createBiquadFilter(); hp.type = 'highpass';
    hp.frequency.value = 190; hp.connect(M.salao); M.musRev = hp;
  M.fx = G(.8, M.tudo); M.fxF = x.createBiquadFilter(); M.fxF.type = 'lowpass'; M.fxF.frequency.value = 20000; M.fxF.Q.value = .5; M.fxF.connect(M.fx);
    M.entraFx = G(1, M.fxF); M.entraAmb = G(1, M.fxF); M.voz = G(.7, M.tudo);
  M.ar = x.createConvolver(); M.ar.normalize = false; M.arV = G(.8, M.fxF); M.ar.connect(M.arV); M.ca = x.createConvolver(); M.ca.normalize = false;
    M.caV = G(0, M.fxF); M.ca.connect(M.caV); M.fxRev = G(1); M.fxRev.connect(M.ar); M.caE = G(0); M.fxRev.connect(M.caE); M.caE.connect(M.ca); return M; }
const SALAS = { salao: { dur: 2.4, claro: 7600, escuro: 1100, denso: 1, ecos: 10, pre: .022 }, ar: { dur: .9, claro: 6200, escuro: 1500, denso: .5, ecos: 14,
  pre: .012 }, caverna: { dur: 3.2, claro: 3800, escuro: 700, denso: 1, ecos: 12, pre: .035, grave: 90 } };
const carregaSalas = async (B, M) => { for (const [k, d] of [['salao', M.salao], ['ar', M.ar], ['caverna', M.ca]]) { const r = await B.pede('r', SALAS[k],
  undefined, 1); if (r) try { d.buffer = r.buf.sampleRate === M.x.sampleRate ? r.buf : await outraTaxa(r.buf, M.x.sampleRate);
  } catch (e) { console.error('sala ' + k, e); } } };
// O convolver só aceita a taxa do contexto (48 kHz em muitas placas)
const outraTaxa = (b, sr) => { const o = new OfflineAudioContext(b.numberOfChannels, Math.ceil(b.duration * sr), sr), s = o.createBufferSource();
  s.buffer = b; const g = o.createGain(); g.gain.value = b.sampleRate / sr; s.connect(g); g.connect(o.destination); s.start(); return o.startRendering(); };

class Tocador {
  // o: { t0, entra (s), i (seção de entrada), v (versão) }
  constructor(M, B, nome, o = {}) { this.M = M; this.B = B; this.nome = nome; this.v = o.v || 0; this.T = versao(TEMAS[nome], this.v); this.can = new Map();
    this.i = (o.i || 0) % this.T.forma.length; this.j = 0; this.repete = 0; this.voltas = 0; this.P = null; this.fim = false; this.pausa = 0; this.tens = 0;
    this.calmo = 0; this.tb = 60 / this.T.bpm; const x = M.x, g = this.g = x.createGain(), r = this.r = x.createGain(), t = o.t0 ?? x.currentTime + .12,
    e = o.entra ?? .05;
    for (const k of [g, r]) { k.gain.setValueAtTime(e > .06 ? .0001 : 1, x.currentTime); if (e > .06) { k.gain.setValueAtTime(.0001, t);
      k.gain.linearRampToValueAtTime(1, t + e); } } const v = this.T.g ?? 1; this.nv = v; g.connect(M.entraMus); r.connect(M.musRev); this.gr = {};
      for (const k of ['ritmo', 'base', 'solo', 'tenso']) { const s = M.G(k === 'tenso' ? 0 : v, g), w = M.G(k === 'tenso' ? 0 : v, r); this.gr[k] = [s, w];
      } this.t = t; this.rnd = rngLocal(nome.length * 7919 + (o.semente || 0)); }
  grupo(k, v, s = .8) { const t = this.M.x.currentTime; for (const n of this.gr[k]) { n.gain.cancelScheduledValues(t);
    n.gain.setTargetAtTime(v * this.nv, t, s / 3); } }
  tensao(k) { if (Math.abs(k - this.tens) < .02) return; this.tens = k; this.grupo('tenso', k ? .35 + .65 * k : 0, k ? 1.4 : 2.4); }
  calma(k) { if (k === this.calmo) return; this.calmo = k; this.grupo('ritmo', 1 - .72 * k, 3); this.grupo('solo', 1 - .2 * k, 3); }
  canal(c) { let n = this.can.get(c.q); if (n) return n; const M = this.M, [pan, rev, vol] = PALCO[c.inst] || [0, .25, .8], p = M.x.createStereoPanner(),
    e = M.G(vol, p), [s, w] = this.gr[c.g]; p.pan.value = c.p ?? pan; p.connect(s); const q = M.G(c.r ?? rev, w); p.connect(q);
    if (c.e) p.connect(this.eco(c.e)); n = { e, ant: null, D: INST[c.inst] }; this.can.set(c.q, n); return n; }
  // Eco em ping-pong no tempo da música (colcheia pontuada)
  eco(v) { const M = this.M, x = M.x; if (!this.ec) { const a = x.createDelay(2), b = x.createDelay(2), f = x.createBiquadFilter(), k = M.G(.36),
    pa = x.createStereoPanner(), pb = x.createStereoPanner(), d = this.tb * (this.T.comp > 4 ? 3 : .75);
    a.delayTime.value = b.delayTime.value = Math.min(1.9, d); f.type = 'lowpass'; f.frequency.value = 3200; pa.pan.value = -.6; pb.pan.value = .6;
    f.connect(a); a.connect(pa); a.connect(b); b.connect(pb); b.connect(k); k.connect(f); for (const p of [pa, pb]) { p.connect(this.gr.solo[0]);
    const w = M.G(.4, this.gr.solo[1]); p.connect(w); } this.ec = f; } const g = M.G(v, this.ec); return g; }
  toca(e, t) {
    const C = this.canal(e.c), D = C.D, x = this.M.x, z = D.z ? zona(D, e.m) : 0, S = this.B.tem('i', e.c.inst, z);
      if (!S || this.M.vivas > this.M.teto && e.v < .4) return; const f = x.createBufferSource(), g = x.createGain(), r = D.z ? 2 ** ((e.m - z) / 12) : 1,
      v = Math.max(.001, e.v * e.v * .55 + e.v * .45), d = e.d * this.tb, P = g.gain; f.buffer = S.buf; f.connect(g); g.connect(C.e); let ini = 0, para = 0;
    if (r !== 1) f.playbackRate.value = r; if (D.lig && (e.s & 1) && C.ant !== null) { f.playbackRate.setValueAtTime(r * 2 ** ((C.ant - e.m) / 12), t);
      f.playbackRate.exponentialRampToValueAtTime(r, t + .1); }
    if (D.t === 'perc') { P.value = v; if (D.sobe) t = Math.max(x.currentTime, t); } else if (D.t === 'ped') { P.value = v; if (!D.deixa || e.d < 0) {
      P.setValueAtTime(v, t + d); P.setTargetAtTime(0, t + d, D.rel / 3); para = t + d + D.rel * 2.2; } }
    else { const liga = D.lig && (e.s & 4), a = Math.min(liga ? .035 : D.atk, d * .5), fim = t + d + (D.lig && (e.s & 2) ? .03 : 0), longo = d > 1.1;
      f.loop = true; f.loopStart = S.ini; f.loopEnd = S.fim; if (liga) ini = .09; P.setValueAtTime(0, t); P.linearRampToValueAtTime(v * (longo ? .8 : 1),
      t + a); if (longo) { P.linearRampToValueAtTime(v * 1.04, t + d * .5); P.linearRampToValueAtTime(v * .84, fim);
      } else P.setValueAtTime(v, Math.max(t + a, fim - .001)); P.setTargetAtTime(0, fim, (D.lig && (e.s & 2) ? .05 : D.rel) / 3);
      para = fim + D.rel * 2.2 + .05; C.ant = e.m; }
    this.M.vivas++; f.onended = () => { this.M.vivas--; g.disconnect(); }; f.start(t, ini); if (para) f.stop(para); }
  // Agenda tudo que começa antes de `ate` (segundos do contexto). Devolve false quando a música acabou
  agenda(ate) {
    for (let n = 0; n < 400 && !this.fim; n++) { const T = this.T; if (!this.P) { if (this.t > ate) return true;
        // amostras atrasadas: repete a seção anterior em vez de tocar com buracos
        if (this.i && this.repete < 2 && this.B.falta(T, this.i) > .12) { this.i--; this.repete++; } else this.repete = 0;
          this.P = passagem(T, this.i, this.rnd); this.j = 0; if (this.i + 1 < T.forma.length || T.volta !== undefined) this.B.secao(T,
          this.i + 1 < T.forma.length ? this.i + 1 : T.volta, 2.5); this.rit = this.i === T.forma.length - 1 && !T.volta && T.bpm < 125 ? (T.comp || 4) : 0; }
      const E = this.P.evs, e = E[this.j], dur = this.P.dur, tm = b => { const u = this.rit ? b - (dur - this.rit * 2) : 0;
        return this.t + (b + (u > 0 ? .055 * u * u / this.rit : 0)) * this.tb; };
      if (!e) { const f = tm(dur); if (f > ate + .5) return true; this.t = f; this.P = null; this.i++; if (this.i >= T.forma.length) { this.i = T.volta || 0;
        this.voltas++; if (T.uma) { this.fim = true; this.tFim = f + 1; return false; } if (T.volta === undefined || T.descansa) { this.pausa = T.descansa ||
        20 + this.rnd() * 26; this.t += this.pausa; this.livre = f; this.tVolta = this.t; this.v = (this.v + 1) % VERSOES(TEMAS[this.nome]);
        this.T = versao(TEMAS[this.nome], this.v); this.tb = 60 / this.T.bpm; this.B.tema(this.T, 0, 5); } } continue; }
      const t = tm(e.t); if (t > ate) return true; this.j++; if (e.c.g === 'tenso' && !this.tens) continue; const q = this.M.x.currentTime;
        if (t < q - .05) continue; this.toca(e, Math.max(q, t + (this.rnd() - .5) * (e.c.g === 'ritmo' ? .006 : .014))); } return !this.fim; }
  // Próximo tempo forte, para trocar de tema sem tropeço
  get descansando() { return !!this.livre && this.M.x.currentTime > this.livre + 1 && this.M.x.currentTime < this.tVolta; }
  compasso(min) { const c = (this.T.comp || 4) * this.tb, k = Math.ceil((min - this.t) / c); return this.t > min ? min : this.t + k * c; }
  some(t, s) { if (this.saindo) return; this.saindo = t + s; this.fim = true; for (const k of [this.g, this.r]) { const a = k.gain;
    a.cancelScheduledValues(this.M.x.currentTime); a.setTargetAtTime(0, t, s / 4); } }
  solta() { this.g.disconnect(); this.r.disconnect(); for (const n of this.can.values()) n.e.disconnect(); this.can.clear(); }
}
const rngLocal = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// =====================================================================================================================
// 5. SOM DO JOGO — escuta o Bus, escolhe tema, ambiente e efeitos
// =====================================================================================================================
const SONS = (() => { try { return oficina().SOM; } catch (e) { console.error('oficina', e); return {}; } })(), ELEM = ['fogo', 'gelo', 'raio', 'vento',
  'agua', 'terra', 'luz', 'sombra', 'eter', 'vapor', 'fisico', 'natureza', 'cura', 'veneno', 'ruido'];
// Nomes que os outros módulos usam → efeito de verdade
const APELIDO = { abre: 'ui_abre', fecha: 'ui_fecha', click: 'ui_clique', clique: 'ui_clique', clica: 'ui_clique', passa: 'ui_passa', hover: 'ui_passa',
  escolhe: 'ui_confirma', confirma: 'ui_confirma', ok: 'ui_confirma', ordena: 'ui_pagina', volta: 'ui_volta', cancela: 'ui_volta', erro: 'ui_erro',
  nega: 'magia_nega', equipa: 'ui_equipa', carimbo: 'ui_carimbo', pagina: 'ui_pagina', encaixa: 'ui_encaixa', avanca: 'ui_texto', texto: 'ui_texto',
  digita: 'ui_texto', aviso: 'ui_aviso', alerta: 'ui_alerta', aba: 'ui_aba', compra: 'moedas', vende: 'moedas', dinheiro: 'moedas', craft: 'fabrica',
  bigorna: 'forja', forno: 'magia_fogo', quest: 'missao_nova', missao: 'missao_nova', conclui: 'missao_feita', level: 'nivel', sobe_nivel: 'nivel',
  aprendeu: 'aprende', desbloqueia: 'aprende', bau_abre: 'bau',
  boom: 'magia_boom', corte: 'magia_corte', metal: 'impacto_metal', quebra: 'quebra_pedra', pedra: 'quebra_pedra', bate: 'impacto_metal',
    suprema: 'magia_suprema', conjura: 'magia_conjura', invocacao: 'invoca', parry: 'aparo', apara: 'aparo', escudo_quebra: 'guarda_quebra',
    bloqueia: 'bloqueio', flecha: 'golpe_arco', arco: 'golpe_arco', tiro: 'golpe_pistola', pistola: 'golpe_pistola', espada: 'golpe_espada',
    golpe: 'golpe_espada', explode: 'explosao', roar: 'rugido', grita: 'rugido', uiva: 'uivo', terremoto: 'tremor', treme: 'tremor', desaba: 'desmorona',
    portal: 'portal_passa', teleporte: 'magia_eter', teleporta: 'magia_eter', some: 'magia_eter', surge: 'magia_eter', brilho: 'magia_luz',
    estrela: 'magia_luz', gelo_quebra: 'impacto_gelo', trovoada: 'trovao', relampago: 'trovao_perto', sussurro: 'sombra', risada: 'diabrete',
    glitch: 'ruido', estatica: 'ruido', tv: 'ruido',
  pop: 'item', pega: 'item', splash: 'splash', mergulho: 'splash', hurt: 'dor', fere: 'dor', die: 'morte', eat: 'come', shatter: 'vidro', squeak: 'lebre',
    purr: 'raposa', arara: 'gaivota', hiss: 'vapor', chama: 'apito', assobio: 'apito', engrenagem: 'engate', porta: 'engate', alavanca: 'engate',
    coracao: 'batida', heartbeat: 'batida', passo: 'passo_terra', pulo_duplo: 'pulo2', dash: 'esquiva', planar: 'planador', chuva: 'l_chuva',
    fogueira: 'l_fogo', sinos: 'sino', campainha: 'ui_aviso', telefone: 'ui_alerta', freio: 'vapor', despertador: 'ui_alerta', ui_ok: 'ui_confirma',
    ui_mover: 'ui_passa', magia: 'magia_luz', lanca: 'golpe_montante', portal_sai: 'portal_passa', chegada: 'conquista', dormir: 'dorme',
    mordida_: 'mordida' };
for (const e of ELEM) if (!SONS[e] && !APELIDO[e]) APELIDO[e] = 'magia_' + e;
// Voz de cada criatura (quando a ficha não diz)
const VOZ_DE = { gosma_gigante: 'gosma', gosma_rei: 'gosma', goblin_arqueiro: 'goblin', goblin_xama: 'goblin', lobo_sombrio: 'lobo', lobo_boreal: 'lobo',
  lobo_lunar: 'lobo', esqueleto_arqueiro: 'esqueleto', lanterna_viva: 'lanterna', golem_runico: 'golem', cavaleiro_umbral: 'cavaleiro',
  cavaleiro_espectral: 'espectro', lebre_lume: 'lebre', cervo_lume: 'cervo', arraia_celeste: 'arraia', serpente_mare: 'serpente', dragao_ancestral: 'dragao',
  filhote_dragao: 'filhote', rainha_espinho: 'rainha', tita_latao: 'tita', general_carmesim: 'general', rei_sem_nome: 'rei' };
const DURO = { golem: 'metal', golem_runico: 'metal', automato: 'metal', tita_latao: 'metal', cavaleiro_umbral: 'metal', mecha: 'metal', colosso: 'metal',
  esqueleto: 'metal', gosma: 'mole', gosma_gigante: 'mole', gosma_rei: 'mole', olho: 'mole', devorador: 'mole' }, CORTA = { espada: 1, katana: 1,
  montante: 1, lanca: 1, adagas: 1 };
const SONS_CHEFE = { oni: ['taiko', 'golpe_montante'], rainha_espinho: ['flor', 'raiz', 'chicote'], skaldrun: ['asas', 'sopro', 'garra', 'cristal',
  'impacto_gelo'], tita_latao: ['vapor', 'canhao', 'engate', 'impacto_metal'], devorador: ['areia', 'mordida', 'engole', 'cuspe', 'pavio'],
  general_carmesim: ['golpe_montante', 'golpe_espada', 'magia_fogo'], rei_sem_nome: ['apagao', 'ruido', 'trem', 'vidro', 'corda'] };
const TEMA_BIOMA = { campos: 'campos', cerejeiras: 'cerejeiras', lume: 'lume', outono: 'outono', dunas: 'dunas', canion: 'canion', boreal: 'neve',
  geleiras: 'neve', pantano: 'pantano', brasas: 'brasas', costa: 'costa', umbral: 'umbral', pilares: 'pilares', cristal: 'cristal', abismo: 'abismo',
  floresta_rubra: 'abismo', ossario: 'abismo', astral: 'astral', eco: 'eco', palco: 'campos' }, NOITE_PROPRIA = new Set(['lume', 'pantano', 'brasas',
  'umbral', 'cristal']), TEMA_ALIAS = { batalha: 'combate', luta: 'combate', final: 'triste', final_triste: 'triste', creditos: 'titulo', menu: 'titulo',
  nerine: 'astral', misterio: 'umbral', cidade: 'cidade_solaria', silencio: '', nada: '' };
const AVES = { campos: 1, cerejeiras: 1, lume: .5, outono: .8, costa: .4, pilares: .7, cristal: .5, pantano: .4, canion: .2 }, GRILOS = {
  campos: 1, cerejeiras: .9, lume: .8, outono: .9, costa: .5, pantano: 1, pilares: .5, canion: .4 }, MATA = { campos: .5, cerejeiras: .8, lume: 1, outono: 1,
  pantano: .6, boreal: .5, pilares: .4, cristal: .5 };
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t);
  }, semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

class Sound {
  constructor() {
    this.on = false; this.vol = .8; this.mus = .6; this.vozV = .7; this.G = null; this.toc = null; this.saindo = []; this.forcado = undefined;
      this.quer = ''; this.tQuer = 0; this.tn = 0; this.pedeTn = 0; this.comb = 0; this.ultLuta = -99; this.faltam = new Set(); this.ult = new Map();
      this.vivas = 0; this.amb = new Map(); this.lac = new Set(); this.ev = {}; this.onde = {}; this.descanso = 0; this.canta = 2; this.fala = null;
      this.B = null; this.nomes = new Map(); this.nToc = 0; this.tUi = 0; this.cedo = new Map(); this.lp = 0;
    if (typeof document === 'undefined') return; const vai = () => this.start(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e,
      vai, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!this.on) return; if (document.hidden) this.x.suspend(); else this.x.resume(); });
      this.toque(); this.escuta();
    try { this.B = new Banco(); setTimeout(() => { this.B.tema(TEMAS.titulo, 0, 2); this.B.secao(TEMAS.eco, 0, 8); this.B.secao(TEMAS.astral, 0, 8.2);
      for (const n of ['ui_clique', 'ui_passa', 'ui_abre', 'ui_fecha', 'ui_confirma']) this.B.pede('s', n, 0, 1); }, 1500);
      } catch (e) { console.error('som', e); }
  }
  start() {
    if (this.on) { if (this.x.state === 'suspended' && !document.hidden) this.x.resume(); return;
      } const A = window.AudioContext || window.webkitAudioContext; if (!A || !this.B) return; try { this.x = new A({ latencyHint: 'interactive' });
      this.M = mesa(this.x); this.andou = performance.now(); this.x.onerror = () => setTimeout(() => this.renasce(), 600);
      } catch (e) { console.error('som', e); return; }
    this.on = true; if (this.x.state === 'suspended') this.x.resume(); this.levels(); carregaSalas(this.B, this.M); this.tm = setInterval(() => { try {
      this.pulso(); } catch (e) { if (!this.caiu) { this.caiu = true; console.error('som', e); } } }, 80);
    const cedo = ['passo_folha', 'passo_terra', 'passo_pedra', 'passo_madeira', 'passo_areia', 'passo_neve', 'golpe_espada', 'golpe_punho', 'impacto',
      'impacto_corte', 'pulo', 'pouso', 'esquiva', 'item', 'dor', 'critico', 'aparo', 'bloqueio', 'moeda']; for (const n of cedo) this.prepara(n, 4);
      setTimeout(() => { if (this.on) { this.B.tema(TEMAS.combate, 0, 7);
      for (const n in SONS) if (/^(ui_|golpe_|bate_|quebra_|poe_|magia_|impacto_|passo_|nivel|missao|crava|pulo2|splash|come|bebe)/.test(n)) this.prepara(n,
      9); } }, 9000);
  }
  // Contexto novo no lugar do que travou: as amostras continuam no banco
  renasce() {
    const n = performance.now(); if (n - (this.tNasc || 0) > 60000) this.nasc = 0; if ((this.nasc = (this.nasc || 0) + 1) > 4) return; this.tNasc = n;
      clearInterval(this.tm); this.x.onerror = null; if (this.x.state !== 'closed') this.x.close().catch(() => {});
    this.on = false; this.toc = null; this.saindo = []; this.indo = undefined; this.fala = null; this.amb.clear(); this.lac.clear(); this.mt = null;
      this.vivas = 0; this.ult.clear(); this.cav = undefined; this.respira = 0; this.tAnt = undefined; this.tQuer = 9; this.start(); }
  prepara(n, prio = 6) { const D = SONS[n]; if (D) for (let k = 0; k < D.n; k++) this.B.pede('s', n, k, prio); }
  levels() { if (!this.on) return; const t = this.x.currentTime, M = this.M, p = (a, v) => a.setTargetAtTime(v, t, .06);
    p(M.mus.gain, lim(this.mus, 0, 1) ** 1.5 * 1.85); p(M.fx.gain, lim(this.vol, 0, 1) ** 1.5 * 1.1);
    p(M.voz.gain, lim(this.vozV, 0, 1) ** 1.5 * lim(this.vol, 0, 1) * 1.75); }
  abaixa(k, s = 1.2) { if (!this.on) return; const g = this.M.abaixa.gain, t = this.x.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .05);
    g.setTargetAtTime(this.nivMus ?? 1, t + s, .5); }

  // ---------- efeitos ----------
  tem(n) { return !!SONS[n] || (typeof Reg !== 'undefined' && typeof Reg.som[n] === 'function'); }
  acha(nome) { let k = this.nomes.get(nome); if (k !== undefined) return k; k = null; const s = semAcento(nome).replace(/[\s-]+/g, '_');
    if (this.tem(nome)) k = nome; else if (this.tem(s)) k = s; else if (APELIDO[s]) k = APELIDO[s]; else { const P = s.split('_');
    for (const q of [P.slice(0, 2).join('_'), ...P, P.slice(1).join('_')]) if (this.tem(q) || APELIDO[q]) { k = this.tem(q) ? q : APELIDO[q]; break;
    } } if (!k) this.faltam.add(nome); this.nomes.set(nome, k); return k; }
  // Onde o som está para quem ouve: volume pela distância, lado, abafamento
  lugar(o, r) { const G = this.G || window.VEU, P = G && G.player; if (!P || o.x === undefined || !r) return { g: 1, p: o.pan || 0, f: 0, d: 0 };
    const dx = o.x - P.x, dy = (o.y ?? P.y) - P.y - 1.2, dz = o.z - P.z, d = Math.hypot(dx, dy, dz), D = G.camDir || [0, 0, -1], h = Math.hypot(D[0],
    D[2]) || 1, lado = (-D[2] * dx + D[0] * dz) / h / Math.max(d, .01), fr = (D[0] * dx + D[2] * dz) / h / Math.max(d, .01);
    if (d >= r) return { g: 0, p: 0, f: 0, d }; return { g: (1 - d / r) ** 1.3 / (1 + (d / (r * .3)) ** 1.6), p: lim(lado * .85 * Math.min(1, d / 2.5), -.9,
      .9), f: Math.max(500, 18000 * Math.exp(-d / (r * .42)) * (fr < -.2 ? .72 : 1)), d }; }
  play(nome, o) {
    if (!this.on || !nome || this.x.state === 'closed') return null; o = o || {}; const k = this.acha(nome); if (!k) return null;
      if (k.startsWith('ui_') && k !== 'ui_passa') this.tUi = performance.now(); const x = this.x, D = SONS[k] || { n: 1, v: .7, r: 26, j: .04, rv: .2 },
      t = x.currentTime + (o.atraso || 0), u = this.ult.get(k); if (D.l) { const l = this.laco(k, o); setTimeout(() => l && l.para(.6), 1600); return l;
      } if (u && Math.abs(t - u.t) < (D.r === 0 && k.startsWith('ui_') && k !== 'ui_passa' && k !== 'ui_texto' ? .14 : .045) && !o.forca) return null;
    const L = this.lugar(o, D.r * (o.alc || 1)), v = (o.v ?? 1) * D.v * L.g; if (v < .006) return null;
      if (this.vivas > 34 && v < .3 || this.vivas > 48) return null; if (u && u.n > 5 && t - u.t < .5 && v < .5) return null;
      const q = u || { t: 0, n: 0, k: -1 }; q.t = t; q.n++; q.k = D.n > 1 ? (q.k + 1 + (Math.random() * (D.n - 1) | 0)) % D.n : 0; this.ult.set(k, q);
    const h = { parou: false, para(s = .1) { h.parou = true; if (h.g) { const a = x.currentTime; h.g.gain.cancelScheduledValues(a);
      h.g.gain.setTargetAtTime(0, a, s / 3); h.f.stop(a + s * 1.8); } } }, r = this.amostra(k, q.k), vai = (r, at) => this.solta1(r, at, v, L, D, o, q, h);
      if (r) vai(r, t); else { const t0 = x.currentTime; this.pega(k, q.k).then(r => { if (r && !h.parou && x.currentTime - t0 < (D.v >= .7 ? .6
      : .26) + (o.atraso || 0)) vai(r, Math.max(x.currentTime, t)); else q.n--; }); } return h; }
  hit(mat, v = 1, p = 1) { return this.play('bate_' + (MATS.has(mat) ? mat : 'terra'), { v, p }); }     // batida simples num material
  amostra(k, i) { return this.B.tem('s', k, i); }
  pega(k, i) { if (SONS[k]) return this.B.pede('s', k, i, 0); const B = this.B, id = 's:' + k + ':' + i; if (!B.m.has(id)) { const r = { k: id, buf: null };
    try { this.of = this.of || oficina(); const s = Reg.som[k](this.of, i); B.poe(r, { c: Array.isArray(s) ? s : [s], sr: 44100 });
    } catch (e) { console.error('som ' + k, e); } B.m.set(id, r); } const r = B.m.get(id); return Promise.resolve(r.buf ? r : null); }
  solta1(r, t, v, L, D, o, q, h) {
    const x = this.x, M = this.M, f = x.createBufferSource(), g = x.createGain(), p = x.createStereoPanner(); f.buffer = r.buf;
      const lento = this.G && this.G.mult < 1 ? .55 + .45 * this.G.mult : 1; f.playbackRate.value = lim((o.p ?? 1) * (1 + (Math.random() * 2 - 1) * D.j) *
      lento, .2, 4); g.gain.value = v; p.pan.value = L.p; let u = f; if (L.f && L.f < 9000) { const b = x.createBiquadFilter(); b.type = 'lowpass';
      b.frequency.value = L.f; b.Q.value = .4; f.connect(b); u = b; } u.connect(g); g.connect(p); p.connect(M.entraFx);
    const rv = D.rv * (this.eco ?? .5) * (1 + Math.min(1.4, L.d / 24)); let s = null; if (rv > .02) { s = x.createGain(); s.gain.value = rv; p.connect(s);
      s.connect(M.fxRev); } this.vivas++; h.f = f; h.g = g; f.onended = () => { this.vivas--; q.n--; p.disconnect(); if (s) s.disconnect(); }; f.start(t);
      if (h.parou) f.stop(t + .05); }
  // Som contínuo. Devolve { muda, para }; sem lugar (x) toca no centro
  laco(nome, o = {}) {
    if (!this.on) return null; let k = this.acha(nome); if (SONS['l_' + nome]) k = 'l_' + nome; if (!k) return null;
      const x = this.x, M = this.M, D = SONS[k], h = { k, o: { ...o }, vivo: true, v: 0 }; h.g = M.G(0); h.p = x.createStereoPanner(); h.g.connect(h.p);
      h.p.connect(M.entraAmb); if (D.rv > .06) { h.s = M.G(D.rv * .6, M.fxRev); h.p.connect(h.s); }
    h.poe = (s = .25) => { if (!h.vivo) return; const L = this.lugar(h.o, D.r), t = x.currentTime; h.v = (h.o.v ?? 1) * D.v * L.g;
      h.g.gain.setTargetAtTime(h.v, t, s); h.p.pan.setTargetAtTime(L.p, t, .15); if (h.f) h.f.playbackRate.setTargetAtTime(lim(h.o.p ?? 1, .2, 3), t, .12);
      }; h.muda = (q, s) => { Object.assign(h.o, q); h.poe(s); return h; }; h.para = (s = .5) => { if (!h.vivo) return; h.vivo = false; this.lac.delete(h);
      const t = x.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, s / 3); if (h.f) h.f.stop(t + s * 2);
      setTimeout(() => { h.p.disconnect(); if (h.s) h.s.disconnect(); }, s * 2200 + 100); };
    this.lac.add(h); this.B.pede('s', k, 0, 2).then(r => { if (!r || !h.vivo) return; const f = h.f = x.createBufferSource(); f.buffer = r.buf;
      if (r.fim) { f.loop = true; f.loopStart = r.ini; f.loopEnd = r.fim; } f.playbackRate.value = lim(h.o.p ?? 1, .2, 3); f.connect(h.g);
      f.start(x.currentTime, r.ini ? r.ini + Math.random() * (r.fim - r.ini) * .9 : 0); h.poe(o.entra ?? .25); }); return h; }

  // ---------- falas ----------
  voz(texto, tom = .5) {
    if (!this.on || !texto) return 0; const x = this.x, t0 = x.currentTime, s = String(texto).replace(/<[^>]*>/g, '');
      if (this.fala && this.fala.s === s && t0 - this.fala.t < 2.5) return 0; this.cala(); if (typeof tom !== 'number' || !(tom >= 0)) tom = .5;
      tom = lim(tom, 0, 1); const reg = tom < .36 ? 'g' : tom < .7 ? 'm' : 'f', p0 = reg === 'g' ? .82 + tom : reg === 'm' ? .84 + (tom - .36) * 1.1
      : .92 + (tom - .7) * 1.5;
    const pul = .098 - tom * .026, F = { s, t: t0, L: [] }, sil = []; const T = semAcento(s); let t = .02, pal = 0;
      for (const m of T.matchAll(/[bcdfghjklmnpqrstvwxyz]*([aeiou])[aeiou]*|[.!?…]+|[,;:—]|\s+/g)) { if (sil.length >= 30 || t > 3.4) break;
      if (m[1]) { sil.push({ t, v: m[1], c: /^[sfxzcpt]/.test(m[0]) ? 1 : 0, i: pal++ }); t += pul * (m[0].length > 3 ? 1.12 : 1);
      } else if (/[.!?…]/.test(m[0])) { t += .2; pal = 0; } else if (/[,;:—]/.test(m[0])) t += .12; else { t += pul * .22; } }
    const n = sil.length; if (!n) return 0; const sobe = /\?\s*$/.test(s), grita = /!\s*$/.test(s), g = this.M.G(1, this.M.voz); F.g = g; let h = 7;
      for (const c of T) h = h * 31 + c.charCodeAt(0) | 0; sil.forEach((q, i) => { h = h * 1103515245 + 12345 | 0;
      const u = i / n, mel = ((h >>> 16) % 7 - 3) * .028, pr = p0 * (1.06 - .1 * u + mel + (q.i === 0 ? .05 : 0) + (sobe && i > n - 4 ? .09 * (i - n + 4)
      : 0) + (grita ? .06 : 0) - (i === n - 1 && !sobe ? .07 : 0)), nome = 'v_' + reg + q.v, toca = r => { if (!r || F.fim) return;
      const at = Math.max(x.currentTime, t0 + q.t), f = x.createBufferSource(), a = x.createGain(); f.buffer = r.buf; f.playbackRate.value = pr;
      a.gain.value = SONS[nome].v * (.72 + .28 * (q.i === 0) + (grita ? .14 : 0)) * (i > n - 3 ? .85 : 1); f.connect(a); a.connect(g); f.start(at);
      F.L.push(f); }; const r = this.B.tem('s', nome, q.c); if (r) toca(r); else this.B.pede('s', nome, q.c, 0).then(toca); });
    this.fala = F; this.abaixa((this.nivMus ?? 1) * .72, t + .1); return t; }
  cala() { const F = this.fala; if (!F || F.fim) return; F.fim = true; const t = this.x.currentTime; F.g.gain.setTargetAtTime(0, t, .012);
    setTimeout(() => F.g.disconnect(), 120); }

  // ---------- música ----------
  tema(nome, seg) { if (!nome) { this.forcado = undefined; this.tQuer = 9; this.troca = seg; return; } const n = TEMAS[nome] ? nome : TEMA_ALIAS[nome];
    if (n === undefined) { this.faltam.add('tema:' + nome); return; } const G = this.G || window.VEU; this.forcado = { n, seg, em: G ? G.state : '',
    solto: 0 }; if (this.on) this.muda(n, seg); }
  tenso(k, s = 4) { this.pedeTn = k; this.tPede = performance.now() + s * 1000; }
  get atual() { return this.toc ? this.toc.nome : ''; }
  // Troca de tema: espera as amostras, entra no próximo tempo forte e cruza com o anterior
  muda(nome, seg, jeito) {
    if (!this.on || this.indo === nome || (!this.indo && this.atual === nome && !(this.toc && this.toc.fim))) return;
      const x = this.x, B = this.B, U = TEMAS[nome] && !TEMAS[nome].uma && !/titulo|chefe|triste|combate/.test(nome) && this.onde[nome] || { i: 0, v: 0 };
      this.indo = nome; if (!nome) { this.indo = undefined; this.larga(seg ?? 1.6); return; }
    const T = TEMAS[nome], prio = nome === 'combate' || /^chefe/.test(nome) || nome === 'vitoria' ? 0 : 2;
    // o tema de antes não fica tocando na cena errada se as amostras demorarem (computador lento): ele sai de cena
    if (prio === 0 || seg !== undefined || this.forcado || /^(eco|astral|abismo|titulo)$/.test(nome) || this.atual === 'titulo') { const v = this.toc;
      if (v) setTimeout(() => { if (this.indo === nome && this.toc === v && !v.saindo) this.larga(1.6); }, prio ? 2200 : 700); }
    B.foco(); B.tema(versao(T, U.v), U.i, prio).then(() => { if (this.indo !== nome || !this.on) return; this.indo = undefined;
      const v = this.toc, agora = x.currentTime, urgente = prio === 0, ant = v && !v.fim ? v : null; let t0 = agora + .1; if (ant && !ant.descansando) {
      const c = ant.compasso(agora + .12); t0 = Math.min(c, agora + (urgente ? .8 : 2.6)); } const sai = seg ?? (urgente ? .7 : 3.2);
      this.larga(sai, t0 - (urgente ? .05 : Math.min(1, sai * .3))); const entra = urgente || T.uma ? .02 : jeito === 'seco' ? .02 : Math.min(3, sai * .8);
        if (!urgente && ant && !ant.descansando) t0 += Math.min(1.2, sai * .35); const K = this.toc = new Tocador(this.M, B, nome, { t0, entra, i: U.i,
        v: U.v, semente: ++this.nToc }); K.calma(this.calmo || 0); K.agenda(agora + 1.7); }); }
  larga(s, t) { const v = this.toc; if (!v) return; this.toc = null; if (!v.fim) this.onde[v.nome] = { i: v.descansando ? 0 : v.i, v: v.v };
    v.some(t ?? this.x.currentTime, Math.max(.15, s)); this.saindo.push(v); }
  escolhe(G) {
    const S = G.state; if (this.forcado) { const f = this.forcado; if ((f.em === 'cena' || f.em === 'dialogo') && S === 'jogo') { f.solto += .4;
      if (f.solto > 8) this.forcado = undefined; } else f.solto = 0; if (this.forcado) return f.n; } if (S === 'titulo') return 'titulo';
      if (S === 'fim') return ''; const P = G.player, C = G.chefe, K = typeof Reg !== 'undefined' && Reg.kitChefe;
      if (K && K.luta && K.emCena && !C) return '';
    /* na chegada e na queda do chefe a música cala */ if (C && C.ent && !C.ent.morto) return C.ent.tipo === 'rei_sem_nome' ? 'chefe_final' : 'chefe';
      if (this.toc && this.toc.T.uma && !this.toc.fim) return this.toc.nome; if (this.comb > .5) return 'combate';
    const dim = typeof DIMS !== 'undefined' && DIMS[G.dim] ? DIMS[G.dim].key : 'auren'; if (dim === 'abismo' || dim === 'astral' || dim === 'eco') {
      this.cid = null; return dim; } const c = this.cidade(G); if (c) return c.reino ? 'cidade_' + c.reino : 'umbral';
      const b = typeof BIOMAS !== 'undefined' && BIOMAS[G.bio] ? BIOMAS[G.bio].key : 'campos', t = TEMA_BIOMA[b] || 'campos';
      return this.noite > .6 && !NOITE_PROPRIA.has(b) ? 'noite' : t; }
  cidade(G) { if (typeof Atlas === 'undefined' || !G.world || G.world.seed === undefined) return this.cid = null; const P = G.player; let b = null;
    try { for (const l of Atlas.lugares(G.world.seed, G.dim)) { if (!l.reino && l.key !== 'cidadela_umbral') continue;
    const d = Math.hypot(P.x - l.x, P.z - l.z); if (d < l.r * (this.cid && this.cid.key === l.key ? 1.3 : 1.08) && (!l.aereo || P.y > l.y - 40)) b = l;
    } } catch (e) {} return this.cid = b; }
  // Deixa pronto o que está para acontecer: arena de chefe, portal, cidade. Pedir de novo o que já existe não custa nada
  antecipa(G) {
    const P = G.player, W = G.world, B = this.B, agora = performance.now(), uma = (k, f) => { if (this.cedo.get(k) > agora - 60000) return;
      this.cedo.set(k, agora); f(); }, marcas = (r, t) => { try { return W.marcasPerto(P.x, P.z, r, t); } catch (e) { return []; } };
    for (const m of marcas(130, 'chefe')) uma(m.quem, () => { B.tema(TEMAS[m.quem === 'rei_sem_nome' ? 'chefe_final' : 'chefe'], 0, 6);
      B.secao(TEMAS.vitoria, 0, 8); this.preparaVoz(m.quem, 5); for (const n of ['despertar', 'rugido', 'queda', 'tremor', 'desmorona', 'passo_gigante',
      'explosao', 'aparo', 'descoberta', 'selo', ...(SONS_CHEFE[m.quem] || [])]) this.prepara(n, 5.5); });
    for (const m of marcas(60, 'portal')) if (TEMAS[m.dim]) uma('p' + m.dim, () => { B.secao(TEMAS[m.dim], 0, 7); this.prepara('portal_passa', 6); });
    if (typeof Atlas !== 'undefined' && W.seed !== undefined) try { for (const l of Atlas.lugares(W.seed, G.dim)) if (l.reino && Math.hypot(P.x - l.x,
      P.z - l.z) < l.r * 1.3 + 90) uma('c' + l.reino, () => B.secao(TEMAS['cidade_' + l.reino], 0, 7)); } catch (e) { /* mapa ainda não veio */ } }
  preparaVoz(tipo, prio) { const v = this.vozDe({ tipo, def: null }); if (v) for (const a of ['', '_ataque', '_dor', '_morte']) this.prepara(v + a, prio); }
  // Quanto perigo há em volta: 0 nada · até .5 alguém por perto · 1 luta
  perigo(G, dt) { const P = G.player, L = G.ents ? G.ents.list : []; let n = 0, perto = 0; for (const e of L) { if (e.morto || (e.time !== 'monstro' &&
    e.time !== 'chefe')) continue; const d = Math.hypot(e.x - P.x, (e.y - P.y) * .7, e.z - P.z); if (d > 40 || e.est === 'dorme') continue;
    const m = e.alvo && (e.alvo === P || e.alvo.time === 'aliado'); if (m && d < 28) n += e.elite || e.def.elite || e.time === 'chefe' ? 2.4 : e.def.xp > 30 ? 1.5 : 1;
    if (d < 30) perto = Math.max(perto, (1 - d / 30) * (m ? 1.4 : .7)); }
    const seg = performance.now() / 1000 - this.ultLuta, briga = n > 0 && (seg < 6 || n >= 2) ? 1 : 0; this.comb = lim(this.comb + (briga ? dt * (n >= 2 ? .9
      : n > 1 ? .4 : .14) : seg > 5 ? -dt * .16 : 0), 0, 1); if (n === 0 && seg > 4) this.comb = Math.max(0, this.comb - dt * .3);
      let k = Math.min(1, perto + (n ? .35 : 0)); if (this.tPede > performance.now()) k = Math.max(k, this.pedeTn); const C = G.chefe;
      if (C && C.ent) k = C.fases ? lim((C.fase - 1) / Math.max(1, C.fases - 1), 0, 1) : 0; this.tn += (k - this.tn) * (k > this.tn ? .5 : .12);
      if (this.tn < .06) this.tn = 0; }

  // Dez vezes por segundo: agenda as notas com folga e limpa o que já saiu
  pulso() {
    const x = this.x, t = x.currentTime, agora = performance.now(); if (x.state !== 'running' || document.hidden) { this.andou = agora;
      if (x.state !== 'closed' && !document.hidden && !(this.tRes > agora)) { this.tRes = agora + 1000; x.resume().catch(() => {}); } return; }
    if (t !== this.tAnt) { this.tAnt = t; this.andou = agora; } else if (agora - this.andou > 4000) return void this.renasce(); const K = this.toc;
      if (K) { K.agenda(t + 1.7); if (K.fim && !K.saindo && t > K.tFim) { this.toc = null; if (K.T.uma) this.respira = t + 4; this.saindo.push(K);
      K.saindo = t; this.tQuer = 9; } } for (let i = this.saindo.length - 1; i >= 0; i--) if (t > this.saindo[i].saindo + 3.5) { this.saindo[i].solta();
      this.saindo.splice(i, 1); } for (const h of this.lac) if (h.o.seg) { const e = h.o.seg; h.o.x = e.x; h.o.y = e.y; h.o.z = e.z;
      if (e.fora || e.morto) h.para(.4); else h.poe(.1); } else if (h.o.x !== undefined) h.poe(.12); }

  // ---------- a cada 0,4 s: maestro e ambiente ----------
  devagar(G, dt) {
    this.G = G; if (!this.on) return; const S = G.state, P = G.player, W = G.world, M = this.M, t = this.x.currentTime; if (this.vozV !== G.opt.voz / 100) {
      this.vozV = (G.opt.voz ?? 70) / 100; this.levels(); } this.noite = G.sky ? lim(G.sky.night || 0, 0, 1) : 0; if (S === 'jogo') this.perigo(G, dt);
      else if (S !== 'menu') this.tn *= .8;
    const lutaC = !!(G.chefe && G.chefe.ent); if (this.tinhaC && !lutaC) { this.comb = 0; this.ultLuta = -99; this.respira = t + 8;
      if (/^chefe/.test(this.atual)) this.larga(2.6); } this.tinhaC = lutaC; if (this.lp % 8 === 3 && S !== 'titulo') this.antecipa(G);
    const q = this.escolhe(G); if (q !== this.quer) { this.quer = q; this.tQuer = 0; } else this.tQuer += dt;
      const at = this.indo ?? this.atual, rapido = q === 'combate' || /^chefe|^titulo|^vitoria/.test(q) || !q || this.virou || at === 'titulo' ||
      at === 'combate' || !at || S === 'fim' || this.forcado || (this.toc && this.toc.descansando); if (at !== q && this.tQuer >= (rapido ? 0 : 5) &&
      !(at === 'combate' && this.tQuer < 1.2)) { if (at === 'combate' && q !== 'combate' && !this.forcado && !/^chefe|vitoria/.test(q)) { this.larga(3.6);
      this.respira = t + 6 + Math.random() * 5; } if (!(t < (this.respira || 0)) || rapido && /combate|chefe|vitoria/.test(q) || this.forcado) this.muda(q,
      this.troca); this.troca = undefined; this.virou = 0; }
    const K = this.toc; if (K && !K.saindo) { K.tensao(/^(combate|titulo|triste|vitoria)$/.test(K.nome) ? 0 : this.tn > .12 ? this.tn : 0);
      this.calmo = /^cidade_/.test(K.nome) && this.noite > .6 ? 1 : S === 'dialogo' ? .8 : 0; K.calma(this.calmo); }
    const sub = !!P.under && S !== 'titulo', menu = S === 'menu', fraca = S === 'jogo' && P.hp < P.hpMax * .25 && !P.morto;
      this.nivMus = menu ? .5 : S === 'dialogo' ? .62 : S === 'fim' ? .5 : 1; M.abaixa.gain.setTargetAtTime(this.nivMus, t, .35);
      M.musF.frequency.setTargetAtTime(sub ? 620 : menu ? 1500 : fraca ? 2600 : 20000, t, .25); M.fxF.frequency.setTargetAtTime(sub ? 520 : menu ? 1800
      : 20000, t, .12); M.entraAmb.gain.setTargetAtTime(menu ? .3 : S === 'titulo' ? .7 : this.toc && !this.toc.descansando ? 1.3 : 1.75, t, 1.2);
          // sem música, o lugar aparece mais
    
    if (fraca) { this.bat = (this.bat || 0) - dt; if (this.bat <= 0) { this.bat = .95; this.play('batida', { v: 1 - P.hp / (P.hpMax * .25) * .5 });
      } } if (S !== 'menu') this.ambiente(G, dt, sub); if (++this.lp % 40 === 0) this.B.limpa(); }
  // Liga, ajusta e desliga as camas do ambiente
  cama(k, v, p, pos) { let h = this.amb.get(k); if (!h) { if (v < .03) return; h = this.laco(k, { v: 0, entra: .8 }); if (!h) return; h.zero = 0;
    this.amb.set(k, h); } if (v < .02) { h.zero += .4; if (h.zero > 9) { this.amb.delete(k); h.para(1); return; } } else h.zero = 0;
    if (pos) Object.assign(h.o, pos); h.muda({ v, p: p ?? 1 }, .55); }
  ambiente(G, dt, sub) {
    const P = S0(G) ? { x: G.centro[0], y: G.centro[1], z: G.centro[2], vx: 0, vy: 0, vz: 0 } : G.player, W = G.world, dim = typeof DIMS !== 'undefined'
      ? DIMS[G.dim].key : 'auren', b = typeof BIOMAS !== 'undefined' && BIOMAS[G.bio] ? BIOMAS[G.bio].key : 'campos', ar = dim === 'auren' ||
      dim === 'palco', noite = this.noite, C = typeof Clima !== 'undefined' ? Clima : null; let ceu = G.lz && !S0(G) ? G.lz[3] : 1;
      const teto = ceu < .75 && W.roof(Math.floor(P.x), Math.floor(P.z)) > P.y + 2.6, fundo = ar && ceu < .2 && teto, dentro = teto ? lim((.8 - ceu) * 1.8,
      0, 1) : 0, fora = 1 - dentro * .78; this.dentro = dentro;
    // água, lava e gente por perto, por amostragem
    let ag = 0, lv = 0, ax = 0, az = 0, n = 0, dm = 99; const y0 = Math.floor(P.y); for (let i = 0; i < 22; i++) { const a = i * 2.4 + this.lp * .37,
      r = 2 + (i / 22) * 17, x = Math.floor(P.x + Math.cos(a) * r), z = Math.floor(P.z + Math.sin(a) * r); for (let y = y0 + 1; y > y0 - 6; y--) {
      const q = W.get(x, y, z); if (q > 0 && typeof LIQ !== 'undefined' && LIQ[q]) { if (LIQ[q] === 2) lv += 1; else { ag++; ax += x; az += z;
      dm = Math.min(dm, r); } break; } if (q > 0 && SOLID[q]) break; } n++; } this.ag = (this.ag || 0) + (ag / n - (this.ag || 0)) * .3;
      this.lv = (this.lv || 0) + (lv / n - (this.lv || 0)) * .3; if (ag) this.apos = { x: ax / ag, y: P.y, z: az / ag };
    const mar = (b === 'costa' || this.ag > .55) && Math.abs(P.y - (typeof SEA !== 'undefined' ? SEA : 64)) < 26, vel = Math.hypot(P.vx || 0, P.vy || 0,
      P.vz || 0), forca = C && ar ? C.forca : .8, chove = C && ar ? C.chove : 0, tipo = C ? C.tipo : '', alto = ar ? suave(120, 190, P.y) : 0,
      queda = suave(11, 34, vel) * (P.swim ? 0 : 1), c = this.cid; let gente = 0; for (const e of G.ents.list) if (e.visual && !e.morto &&
      Math.abs(e.x - P.x) < 26 && Math.abs(e.z - P.z) < 26) gente++;
    const A = {}; if (sub) A.l_agua_dentro = 1; else { A.l_vento = (ar ? .34 + forca * .2 + alto * .6 : dim === 'astral' ? .2 : .12) * fora + queda * 1.3;
      A.l_ventania = ar ? suave(1.7, 3, forca) * (tipo === 'areia' ? .4 : .62) * fora : 0; A.l_areia = tipo === 'areia' && ar ? .9 * fora : 0;
      A.l_chuva = Math.max(chove * .62, dim === 'eco' ? .4 : 0) * (1 - dentro * .7); A.l_chuva_forte = tipo === 'tempestade' && ar ? .42 * (1 - dentro * .7)
      : 0; A.l_mar = ar && mar ? Math.min(1, this.ag * 2 + (b === 'costa' ? .3 : 0)) * fora : 0; A.l_rio = ar && !mar ? Math.min(.9, this.ag * 2.6) : 0;
      A.l_lava = Math.min(1, this.lv * 3) + (dim === 'abismo' ? .12 : 0);
      A.l_floresta = ar && !c ? (MATA[b] || 0) * (.35 + forca * .3) * fora * (1 - chove * .5) : 0; A.l_grilos = ar && !fundo ? (GRILOS[b] || 0) * suave(.5,
        .85, noite) * (1 - chove) * (c ? .4 : 1) * fora : 0; A.l_caverna = fundo ? .9 : 0; A.l_cidade = lim(gente / 9, 0, 1) * (1 - noite * .6) * (c ? 1
        : .6); A.l_neon = dim === 'eco' ? .55 : 0; A.l_abismo = dim === 'abismo' ? .8 : 0; A.l_astral = dim === 'astral' ? .8 : 0; }
    for (const k of ['l_agua_dentro', 'l_vento', 'l_ventania', 'l_areia', 'l_chuva', 'l_chuva_forte', 'l_mar', 'l_rio', 'l_lava', 'l_floresta', 'l_grilos',
      'l_caverna', 'l_cidade', 'l_neon', 'l_abismo', 'l_astral']) this.cama(k, A[k] || 0, k === 'l_vento' ? 1 + queda * .5 : 1);
    if (!S0(G)) { const perto = (t, f, r) => { let m = null, bd = r * r; try { for (const q of W.marcasPerto(P.x, P.z, r, t)) {
      const d = (q.x - P.x) ** 2 + (q.y - P.y) ** 2 + (q.z - P.z) ** 2; if (d < bd && f(q)) { bd = d; m = q; } } } catch (e) {} return m;
      }, f = perto('luz_fx', q => q.tipo === 'fogueira', 18), p = perto('portal', () => true, 20); this.cama('l_fogo', f ? 1 : 0, 1, f && { x: f.x, y: f.y,
      z: f.z }); this.cama('l_portal', p ? 1 : 0, 1, p && { x: p.x, y: p.y + 1, z: p.z }); this.veiculo(G, dt); }
    const M = this.M, t = this.x.currentTime, cav = fundo || dim === 'abismo' ? 1 : 0; this.eco = dim === 'astral' ? 1 : dim === 'eco' ? .8 : fundo ? .9
      : dentro ? .75 : c ? .5 : .32; if (cav !== this.cav) { this.cav = cav; M.caE.gain.setTargetAtTime(cav, t, .4); M.caV.gain.setTargetAtTime(cav * .55, t,
      .4); M.arV.gain.setTargetAtTime(cav ? .4 : .8, t, .4); }
    // vozes soltas do lugar
    this.canta -= dt; if (this.canta > 0 || sub || G.chefe || this.comb > .5 || G.state === 'cena') return;     // na luta e nas cenas os bichos calam
     const a = Math.random() * 6.28, d = 9 + Math.random() * 22, pos = { x: P.x + Math.cos(a) * d, y: P.y + 5 + Math.random() * 7,
       z: P.z + Math.sin(a) * d }; if (S0(G)) return void (this.canta = 9); this.canta = .8 + Math.random() * 3.2;
    if (fundo) { this.play('gota', { ...pos, y: P.y + 1, v: .8 }); this.canta = 1.6 + Math.random() * 6; } else if (dim === 'eco') {
      this.canta = 14 + Math.random() * 24; this.play(Math.random() < .6 ? 'trem' : 'ruido', { ...pos, v: .35, alc: 1.6 }); } else if (dim === 'abismo') {
      this.canta = 9 + Math.random() * 18; this.play(Math.random() < .5 ? 'tremor' : 'dragao', { v: .22, p: .7 }); } else if (ar && chove < .4) {
      if (noite > .6) { const r = Math.random(); if (b === 'pantano' && r < .6) this.play('sapo', { ...pos, y: P.y });
      else if (r < .13 && AVES[b]) this.play('coruja', { ...pos, v: .8 }); else if (r < .17 && !c) this.play('uivo', { x: P.x + Math.cos(a) * 70, y: P.y,
      z: P.z + Math.sin(a) * 70, v: .9 }); else this.canta += 2; }
      else { const r = Math.random(); if (b === 'costa' && r < .3 || mar && r < .15) this.play('gaivota', { ...pos, y: P.y + 14 });
        else if (r < (AVES[b] || 0) * .75 * fora) this.play('passaro', { ...pos }); if (c && Math.random() < .12) this.play('forja', {
        x: P.x + Math.cos(a) * 30, y: P.y, z: P.z + Math.sin(a) * 30, v: .5 }); } }
    // bichos perto resmungam de vez em quando
    if (Math.random() < .45) { const L = G.ents.list.filter(e => !e.morto && !e.visual && e.tipo !== 'item' && Math.abs(e.x - P.x) < 30 &&
      Math.abs(e.z - P.z) < 30 && this.vozDe(e)); if (L.length) { const e = L[Math.random() * L.length | 0], m = e.time === 'monstro';
      if (!(e.tVoz > performance.now()) && e.est !== 'dorme' && !e.def.veiculo && !(e.def.comp && e.def.comp.veiculo)) {
      e.tVoz = performance.now() + 5000 + Math.random() * 9000; this.play(this.vozDe(e), { x: e.x, y: e.y + 1, z: e.z, v: m ? .5 : .7, p: this.tom(e) });
      } } }
    this.tb = (this.tb || 12) - 1; if (this.tb < 0) { this.tb = 6; const e = G.ents.list.find(e => e.tipo === 'baleia' && Math.hypot(e.x - P.x,
      e.z - P.z) < 400); if (e) this.play('baleia', { x: e.x, y: e.y, z: e.z }); }
    const h = Math.floor(G.time * 24); if (c && c.reino && h !== this.hora && this.hora !== undefined && (h === 6 || h === 12 ||
      h === 18)) for (let i = 0; i < (h === 12 ? 4 : 3); i++) this.play('sino', { x: c.x, y: P.y + 24, z: c.z, atraso: i * 2.1, forca: 1, v: .8, p: {
      hana: .6, nivea: 1.12, forja: .84, miragem: .94, zefira: 1.26 }[c.reino] || 1 }); this.hora = h; }
  veiculo(G, dt) { const A = typeof Veiculos !== 'undefined' ? Veiculos.atual || (Veiculos.bordo && { chave: 'aeronave', vel: Veiculos.bordo.pil.velR, max: 15 }) : null, k = A ? { moto_vapor: 'l_motor', aeronave: 'l_helice',
    mecha: 'l_mecha', trem_eco: 'l_trem' }[A.chave] : null; if (this.mt && this.mt.k !== k) { this.mt.para(.6); this.mt = null;
    } if (k) { const u = lim(Math.abs(A.vel || 0) / (A.max || 12), 0, 1.2); if (!this.mt) this.mt = this.laco(k, { v: .5 }); if (this.mt) this.mt.muda({
    v: .5 + .5 * u, p: k === 'l_motor' ? .8 + u * 1.1 : .85 + u * .4 }, .2); } }
  vozDe(e) { const s = e.def && e.def.som; if (s && SONS[s]) return s; const k = VOZ_DE[e.tipo] || e.tipo; return SONS[k] && SONS[k + '_dor'] ? k : null; }
  tom(e) { const s = +e.escala || 1, n = 1 / Math.sqrt(s * (/gigante|rei$/.test(e.tipo) ? 2 : 1)); return lim(n, .5, 1.5); }

  // ---------- eventos do jogo ----------
  ouve(ev, f) { Bus.on(ev, (...a) => { if (this.on) f(...a); }); }
  escuta() {
    if (typeof Bus === 'undefined') return; const ou = (e, f) => this.ouve(e, f), G = () => this.G || window.VEU, em = (e, y = 1) => ({ x: e.x, y: e.y + y,
      z: e.z }), eu = q => { const g = G(); return !!g && q === g.player; }, pl = (n, o) => this.play(n, o), simples = { 'pulo-duplo': 'pulo2',
      rolou: 'rola', cansou: 'cansou', 'esquiva-perfeita': 'esquiva_perfeita', renasceu: 'renasce', 'guarda-quebrada': 'guarda_quebra',
      'carga-cheia': 'carga', recarregando: 'recarrega', 'quebrou-ferramenta': 'snap', nivel: 'nivel', aprendeu: 'aprende', esqueceu: 'ui_volta',
      classe: 'ui_despertar', fabricou: 'fabrica', comprou: 'moedas', vendeu: 'moedas', melhorou: 'forja', encantou: 'runa', equipou: 'ui_equipa',
      viajou: 'viagem', 'veiculo-novo': 'conquista', atracou: 'engate', 'ninho-limpo': 'conquista', lore: 'ui_pagina', marcador: 'ui_encaixa',
      dorme: 'dorme', proeza: 'conquista', bastiao: 'escudo', 'carta-pacto': 'item_raro', recarregou: 'ui_encaixa' };
      for (const k in simples) ou(k, () => pl(simples[k])); const mat = id => (typeof BLOCKS !== 'undefined' && BLOCKS[id] && MATS.has(BLOCKS[id].snd)
      ? BLOCKS[id].snd : 'terra');
    ou('passo', f => { const g = G(), P = g.player, W = g.world, pe = W.em(P.x, P.y + .2, P.z); let b = W.em(P.x, P.y - .15, P.z);
      if (!(b > 0)) b = W.em(P.x, P.y - .7, P.z); const m = pe > 0 && LIQ[pe] ? 'agua' : b > 0 ? mat(b) : 'terra'; pl('passo_' + m, { v: .45 + .6 * f });
      if (pe > 0 && !LIQ[pe] && BLOCKS[pe].planta && m !== 'folha') pl('passo_folha', { v: .35 }); }); ou('pulou', () => pl('pulo'));
      ou('pousou-baleia', b => pl('baleia', b && b.x !== undefined ? em(b, 0) : {})); ou('evento-fim', q => { if (q && q.exito) pl('conquista'); });
      ou('criou', e => { if (e && e.def && !e.visual && e.tipo !== 'item' && (e.time === 'monstro' || e.time === 'chefe') && !this.cedo.has('v' + e.tipo)) {
      this.cedo.set('v' + e.tipo, 1); this.preparaVoz(e.tipo, 6); } });
    ou('pousou', v => { const g = G(), P = g.player; if (v > 15) pl('pouso_forte', { v: lim(v / 26, .6, 1.2) }); else if (v > 5) { const b = g.world.em(P.x,
      P.y - .2, P.z); pl('pouso', { v: lim(v / 13, .35, 1) }); if (b > 0) pl('bate_' + mat(b), { v: .6 }); } });
    ou('esquivou', ar => pl('esquiva', { p: ar ? 1.15 : 1 })); ou('planou', k => { if (k) pl('planador'); }); ou('mergulhou', k => pl(k ? 'splash' : 'nada',
      { v: k ? 1 : .8 })); ou('lasca', h => pl('bate_' + mat(h.b), { x: h.x + .5, y: h.y + .5, z: h.z + .5 }));
      ou('quebrou', (x, y, z, id) => pl('quebra_' + mat(id), { x: x + .5, y: y + .5, z: z + .5 })); ou('colocou', (x, y, z, id) => pl('poe_' + mat(id), {
      x: x + .5, y: y + .5, z: z + .5 })); ou('comeu', it => pl(it && it.tipo === 'pocao' ? 'bebe' : 'come')); ou('vaso', (x, y, z) => pl('vaso', {
      x, y, z }));
    ou('pegou', id => { const i = typeof ITEMS !== 'undefined' ? ITEMS[id] : null; pl(i && i.key === 'moeda' ? 'moeda' : i && i.rar >= 2 ? 'item_raro'
      : 'item'); }); ou('moedas', n => { if (n > 0) pl(n > 20 ? 'moedas' : 'moeda'); }); ou('escolheu', () => pl('ui_passa', { v: 1.4 }));
    ou('golpe', (q, it, g) => { const c = it && it.classe && SONS['golpe_' + it.classe] ? it.classe : 'punho', f = g && (g.carregado || g.pesado ||
      /3|giro|salto/.test(g.ac || '')) ? .86 : 1; pl('golpe_' + c, { ...(q && !eu(q) ? em(q) : {}), p: f, v: f < 1 ? 1.15 : 1 }); });
      ou('disparou', t => { if (!t || !t.de || eu(t.de)) return; const a = String(t.aparencia || '');
      pl(/flecha|virote/.test(a) ? 'golpe_arco' : /bala/.test(a) ? 'golpe_pistola' : 'magia_' + (ELEM.includes(t.elem) ? t.elem : 'eter'), {
      ...em(t, 0), v: .7 }); });
    ou('tiro-bateu', (t, e) => { const a = String(t && t.aparencia || ''); pl(/flecha|virote/.test(a) ? (e ? 'impacto_corte' : 'crava') : t &&
      SONS['impacto_' + t.elem] ? 'impacto_' + t.elem : 'tiro_bate', { x: t.x, y: t.y, z: t.z }); }); ou('aparou', g => { pl('aparo');
      this.abaixa((this.nivMus ?? 1) * .55, .35); }); ou('bloqueou', () => pl('bloqueio')); ou('golpe-final', e => { pl('golpe_final', e ? em(e) : {});
      this.abaixa((this.nivMus ?? 1) * .5, .5); });
    ou('feriu', (e, g) => { this.luta(g && g.de, e); if (!e || !e.def) return; const o = em(e, (e.h || 1) * .5), d = DURO[e.tipo], a = g.de && eu(g.de) &&
      G().player.arma, k = g.crit ? 'critico' : d ? 'impacto_' + d : a && CORTA[a.classe] || g.tipo === 'corte' ? 'impacto_corte' : 'impacto';
      const cb = a && typeof Combate !== 'undefined' && Combate.combo ? Combate.combo.n || 0 : 0; pl(k, { ...o, v: lim(.7 + g.dano / 60, .7, 1.2),
      p: 1 + Math.min(14, cb) * .012 });     // a sequência sobe de tom
      if (g.elem && SONS['impacto_' + g.elem]) pl('impacto_' + g.elem, { ...o, v: .5 }); if (e.hp > 0 && !(e.tDor > performance.now()) && !e.visual) {
        e.tDor = performance.now() + 450; const v = this.vozDe(e); if (v) pl(v + '_dor', { ...o, p: this.tom(e), v: .8, atraso: .03 }); } });
    ou('morreu', e => { if (!e || !e.def) return; const v = this.vozDe(e); if (v && !e.visual) pl(v + '_morte', { ...em(e), p: this.tom(e) }); });
      ou('jogador-ferido', g => { this.luta(g && g.de, G().player); if (g && g.elem && SONS['impacto_' + g.elem]) pl('impacto_' + g.elem, { v: .6 });
      pl('dor', { v: lim(.6 + (g ? g.dano : 5) / 50, .6, 1.2) }); }); ou('jogador-morreu', () => { this.forcado = undefined; this.larga(1.4); pl('morte'); });
    ou('percebeu', (e, q) => { if (!e || !e.def || e.def.som || e.time !== 'monstro') return; const v = this.vozDe(e);
      if (v) pl(v, { ...em(e), p: this.tom(e) }); }); ou('golpe-bicho', (e, g) => { if (!e || !g) return;
      const v = this.vozDe(e), o = em(e), p = this.tom(e), n = +g.prep || .2, gr = (e.h || 1) * (+e.escala || 1) > 1.9, T = g.tipo;
      if (v && Math.random() < .75) pl(v + '_ataque', { ...o, p, v: .75, atraso: n * .35 });
      const s = T === 'projetil' || T === 'chuva' ? null : T === 'sopro' ? 'sopro' : T === 'area' ? (gr ? 'passo_gigante' : 'pouso_forte') : gr
        ? 'golpe_montante' : 'golpe_punho'; if (s) pl(s, { ...o, atraso: n, v: .8 }); if (g.elem && T !== 'corpo' && T !== 'projetil' &&
        SONS['magia_' + g.elem]) pl('magia_' + g.elem, { ...o, atraso: n, v: .7 }); });
    ou('magia', (q, k) => { const m = typeof Reg !== 'undefined' && Reg.magia[k]; if (!m) return; const o = q && !eu(q) ? em(q) : {};
      if (m.tipo === 'suprema') { pl('magia_suprema', o); this.abaixa((this.nivMus ?? 1) * .45, 1); } else if (m.tipo === 'invoca') pl('invoca', o);
      else if (m.tipo === 'buff' && m.elem !== 'cura') pl('buff', { ...o, v: .7 }); }); ou('invocou', e => pl('invoca', e ? em(e) : {})); let tc = 0;
      ou('curou', (q, n) => { const t = performance.now(); if (t - tc < 1400 || !(n > (q && q.hpMax || 100) * .07)) return; tc = t;
      pl('magia_cura', { ...(q && !eu(q) ? em(q) : {}), v: .7 }); });
    let te = 0; ou('efeito', (e, k) => { if (!eu(e) || performance.now() - te < 500) return; te = performance.now(); if (k === 'escudo') pl('escudo');
      else if (/forca|defesa|agilidade|regen/.test(k)) pl('buff', { v: .8 }); else if (/veneno|lento|atordoado|medo|gelo/.test(k)) pl('debuff', { v: .8 });
      });
    ou('missao', (id, s) => { if (s === 'ativa') { pl('missao_nova'); this.abaixa((this.nivMus ?? 1) * .6, 1.2); } else if (s === 'feita') {
      pl('missao_feita'); this.abaixa((this.nivMus ?? 1) * .4, 2); } else if (s === 'passo' || s === 'pronta') pl('missao_passo'); });
      ou('selo', (r, s) => { if (s === 'ganhou') { pl('selo'); this.abaixa(.3, 3.2); } }); ou('nivel', () => this.abaixa((this.nivMus ?? 1) * .45, 1.8));
      ou('bau', (m, L) => { let r = m && /epico|chefe/.test(m.saque || ''); if (Array.isArray(L) && typeof ITEMS !== 'undefined') for (const q of L) {
      const id = Array.isArray(q) ? q[0] : q && (q.id ?? q.item ?? q.k), i = ITEMS[typeof id === 'string' ? ID[id] : id]; if (i && i.rar >= 3) r = true;
      } if (r) { this.ult.set('bau', { t: this.x.currentTime, n: 0, k: 0 }); pl('bau_raro'); } else pl('bau'); });
    ou('descobriu', d => { if (d && (d.tipo === 'viagem' || d.tipo === 'lugar')) pl('conquista'); else if (d && d.tipo === 'obra') pl('missao_passo', {
      v: .7 }); }); ou('companheiro', (k, s) => { if (s === 'entrou') pl('conquista'); else if (s === 'caiu') pl('debuff');
      else if (s === 'levantou') pl('buff'); else if (s === 'presente') pl('presente'); }); ou('dupla', (k, s) => { if (s === 'inicio') pl('dupla');
      else if (s === 'pronta') pl('carga'); }); ou('ordem', () => pl('ui_confirma')); ou('travou', e => { if (e) pl('ui_encaixa', { v: .6 }); });
    ou('abriu', () => pl('ui_abre')); ou('fechou', () => pl('ui_fecha')); ou('aviso', (t, s) => pl(/ruim|erro/.test(s || '') ? 'ui_erro' : 'ui_aviso', {
      v: .6 })); ou('montou', () => pl('engate')); ou('desmontou', () => pl('pouso')); ou('chamou-veiculo', () => pl('apito'));
      ou('relampago', r => { const d = r.dist || 200, perto = d < 130; pl(perto ? 'trovao_perto' : 'trovao', { atraso: r.atraso || d / 330,
      v: perto ? lim(1.15 - d / 260, .6, 1.1) : lim(1.1 - d / 520, .3, .9), forca: 1 }); if (perto) this.abaixa((this.nivMus ?? 1) * .7, 1.4 + (r.atraso ||
      0)); });
    ou('chefe', (e, s) => { if (s === 'inicio') { this.ultLuta = performance.now() / 1000; this.tQuer = 9; } else if (s === 'fim') { this.comb = 0;
      const f = e && e.tipo === 'rei_sem_nome'; if (!f && !this.forcado) { this.indo = undefined; this.muda('vitoria', 1.2); } else this.larga(2.5);
      } else if (s === 'fuga') this.comb = 0; }); ou('evento-mundo', q => { if (!q || q.fim === true) return; const o = q.x !== undefined ? {
      x: q.x, y: (G().player.y || 80) + 20, z: q.z } : {}; if (q.tipo === 'invasao') for (let i = 0; i < 5; i++) pl('sino', { atraso: i * .7, forca: 1,
      v: .7, p: 1.2 }); else if (q.tipo === 'dragao') pl('dragao', { v: .8 }); else if (q.tipo === 'lua_rubra' || q.tipo === 'rasgo') pl('despertar', {
      v: .7 }); else if (q.tipo === 'chuva_estrelas') pl('magia_luz', {}); else if (q.tipo === 'festival') for (let i = 0; i < 4; i++) pl('taiko', {
      atraso: i * .4, forca: 1, v: .6 }); });
    ou('dialogo', d => { if (!d) return void this.cala(); const n = typeof Reg !== 'undefined' && Reg.npc[d.quem], v = d.voz ?? (n ? n.voz : d.quem === 'pip'
      ? .95 : .5); if (d.quem !== 'jogador') this.voz(d.texto, v); }); ou('mundo', () => { this.onde = {}; this.comb = 0; this.tn = 0; this.cid = null;
      this.ultLuta = -99; if (this.forcado) this.forcado = undefined; }); ou('titulo', () => { this.forcado = undefined; });
      ou('dimensao', () => { this.cid = null; this.comb = 0; this.tQuer = 9; this.virou = 1; }); }
  luta(de, em) { const g = this.G || window.VEU; if (!g) return; const P = g.player, d = de && de.time, q = em && em.time;
    if ((de === P || em === P || d === 'aliado' || q === 'aliado') && (d === 'monstro' || q === 'monstro' || d === 'chefe' ||
    q === 'chefe')) this.ultLuta = performance.now() / 1000; }
  // Botões da interface soam sozinhos (quem já toca o próprio som não duplica: nomes iguais em 45 ms viram um)
  toque() { const alvo = e => e.target && e.target.closest && e.target.closest('button,.botao,.aba,.slot,[role=button],input[type=range],select');
    let u = null; document.addEventListener('pointerover', e => { const b = alvo(e); if (b && b !== u && !b.disabled && this.on) this.play('ui_passa');
    u = b; }, { passive: true }); document.addEventListener('click', e => { const b = alvo(e);
    if (b && this.on && performance.now() - this.tUi > 70) this.play(b.matches('.aba') ? 'ui_aba' : 'ui_clique'); }, { passive: true }); }
}
const S0 = G => G.state === 'titulo', MATS = new Set(['terra', 'folha', 'areia', 'neve', 'pedra', 'madeira', 'metal', 'vidro', 'pano', 'agua']);
Sound.temas = Object.keys(TEMAS); Sound.efeitos = Object.keys(SONS); Sound.estudio = { oficina, TEMAS, INST, Banco, Tocador, mesa, carregaSalas, SALAS,
  passagem, versao, VERSOES };
if (typeof Reg !== 'undefined' && Reg.sistema) Reg.sistema.push({ nome: 'som', ordem: 95, devagar(G, dt) { G.snd.devagar(G, dt);
  }, ajustes(G) { G.snd.vozV = (G.opt.voz ?? 70) / 100; G.snd.levels(); } });
return Sound;
})();
