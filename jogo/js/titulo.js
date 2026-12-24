// Isekai Sandbox — título, criador de personagem, bênção, jornada, pausa, ajustes, como jogar e derrota. As cenas ficam em cenas.js.
'use strict';
/* Telas: titulo · criador { de: 'titulo'|'nova'|'pausa' } · bencao · jornada · pausa · ajustes · como · creditos · fim
   Eventos que emite: Bus 'visual'(visual) quando a aparência muda. Guarda em localStorage: veu.visual.v1 e veu.nome.v1 */
(() => {
const DOC = document, PI = Math.PI, TAU = PI * 2, sen = Math.sin, cos = Math.cos, VIS = 'veu.visual.v1', NOME = 'veu.nome.v1';
let G = null, R = null; const cl = (v, a, b) => Math.min(b, Math.max(a, v)), sv = k => { k = cl(k, 0, 1); return k * k * (3 - 2 * k); };
const el = (html, pai) => { const d = DOC.createElement('div'); d.innerHTML = html.trim(); const e = d.firstElementChild; if (pai) pai.append(e); return e; };
const limpa = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const som = (n, o) => { try { G.snd.start(); G.snd.play(n, o); } catch (e) {} }, clica = () => som('ui_clique'), passa_ = () => som('ui_passa');
const clone = o => JSON.parse(JSON.stringify(o)), hex = c => '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6), telas = () => DOC.getElementById('telas');

// ---------- ícones (traço 24×24) ----------
const IC = {
  prontos: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z', corpo: 'M12 3.2a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2zM5 11.5c3-1.6 11-1.6 14 0M9 11v5.5L8 21M15 11v5.5l1 4.5M9.2 15.5h5.6',
  rosto: 'M12 3.5c5 0 7.5 3.4 7.5 8.2S16 20.5 12 20.5 4.500 16.500 4.500 11.700 7 3.500 12 3.500zM8 11.200c.8-1 2.200-1 3 0M13 11.200c.8-1 2.200-1 3 0M9.500 15.600c1.500 1.300 3.500 1.300 5 0', cabelo: 'M5 20c-1.500-7 0-15.500 7-15.500S20.500 13 19 20M5.500 11c3 .5 6-1.500 7-4 1 2.500 3.500 4 6 4M9 20c-1-2-1.300-4-1.200-6.500M15 20c1-2 1.300-4 1.200-6.500',
  roupa: 'M8.500 4L4 6.500 2.500 11 6 12.200V20h12v-7.800L21.500 11 20 6.500 15.500 4c-1 2-6 2-7 0zM12 8v12', cores: 'M12 3.500c5 0 9 3.400 9 7.600 0 3-2.200 4.400-4.600 4.400h-2c-1.500 0-1.700 1.500-1 2.300.9 1.100.2 2.700-1.400 2.700-5 0-9-3.800-9-8.500s4-8.500 9-8.500zM7.500 12h.01M9.500 7.800h.01M14.500 7.800h.01M17 11.500h.01',
  extras: 'M4 13c.5-5 3.500-8.500 8-8.500s7.500 3.500 8 8.500M3 12.500l3-6.500 3 2M21 12.500l-3-6.500-3 2M4 13c2 5 5 7 8 7s6-2 8-7', armaduras: 'M12 3l8 2.500v6.500c0 5-3.500 8-8 9.500-4.500-1.500-8-4.500-8-9.500V5.500zM12 3v18.500M4 10.500h16',
  dado: 'M4.500 8.200L12 4l7.500 4.200v7.600L12 20l-7.500-4.200zM4.500 8.200L12 12.400l7.500-4.200M12 12.400V20M8.200 11.900v.01M8.200 15v.01M15 10.500v.01M16.800 14.200v.01M12 7.900v.01', desfaz: 'M8.500 5L4 9.500 8.500 14M4 9.500h10.500a5 5 0 0 1 0 10H9', volta: 'M14.500 5L7.500 12l7 7', mais: 'M12 5v14M5 12h14',
  lamina: 'M19.500 4.500l-10 10M19.500 4.500v4L11 16.800M19.500 4.500h-4L7.200 13M6 12l6 6M8.800 15.200L4.500 19.500M3.500 18l2.500 2.500', arcano: 'M12 2.800l2 5.200 5.200 2-5.200 2-2 5.200-2-5.200-5.200-2 5.200-2zM18.500 15.500l.9 2.100 2.100.9-2.100.9-.9 2.100-.9-2.100-2.100-.9 2.100-.9zM5.500 16.500v4M3.500 18.500h4',
  pacto: 'M4.500 5.500c3-1.500 5.500-1 7.500.5 2-1.500 4.500-2 7.500-.5v13c-3-1.500-5.500-1-7.500.5-2-1.500-4.500-2-7.500-.5zM12 6v13M7 9.500c1-.4 2-.4 3 0M14.500 11.500l1.800-2.500 1.700 2.500-1.700 2.500z', engenho: 'M12 8.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zM10.300 3.500h3.400l.5 2.600 2.200 1.300 2.500-.9 1.700 3-2 1.700v2.600l2 1.700-1.700 3-2.500-.9-2.200 1.300-.5 2.600h-3.400l-.5-2.600-2.200-1.300-2.500.9-1.700-3 2-1.700v-2.600l-2-1.700 1.700-3 2.500.9 2.200-1.300z',
  vento: 'M6 20C4 13 8 6 19 4.500 18 15 12 20 6 20zM6 20c2-5 5-8.500 9-11M3 9h4M2.500 13h2.500', livro: 'M5 4.500h11.500a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11.500M9 8.500h6M9 11.500h4', cubo: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
  video: 'M3.500 5.500h17v11h-17zM8.500 20h7M12 16.500V20', olho: 'M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z', som: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9c1.300 1.800 1.300 4.200 0 6M18 6.500c2.800 3.300 2.800 7.700 0 11', jogo: 'M7 7.500h10c3 0 4.500 3 4.500 6.500 0 3-2.800 3.800-4.300 1.800L15.700 14H8.300l-1.500 1.800C5.300 17.800 2.500 17 2.500 14 2.500 10.500 4 7.500 7 7.500zM8 9.500v3M6.500 11h3M15.500 10.200v.01M17.300 11.800v.01',
};
const ic = (k, c = '') => `<svg class="tt-ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k] || ''}"/></svg>`;

// ============================== logotipo ==============================
// Caligrafia própria: cada letra é um esqueleto de curvas e uma pena larga e inclinada passa por ele; a espessura nasce da direção do traço.
const LETRAS = {
  I: [58, 'M6 20C14 4 30 -4 46 2C56 6 64 2 68 -6', '|M40 2C34 34 34 68 30 84C26 100 10 106 0 94', 'M12 102C26 94 40 104 56 94'],
  S: [82, 'M76 16C68 -6 26 -8 18 14C10 40 72 44 74 72C76 102 30 110 8 92C0 84 2 74 12 74'],
  s: [46, 'M42 50C36 38 12 38 11 52C10 66 42 66 42 83C42 102 14 106 2 92'], e: [48, 'M7 70C24 70 43 63 42 50C41 39 28 38 19 45C6 55 3 74 8 87C14 102 34 102 48 86'],
  k: [62, 'M2 6C8 -6 16 -8 16 4L16 101', 'M52 40C46 56 30 66 18 70', 'M24 67C38 70 38 100 62 92'], a: [62, 'M48 47C34 35 6 44 5 72C4 100 30 108 48 80', 'M50 40L50 84C50 99 57 103 68 92'],
  i: [32, 'M2 50C8 40 16 39 16 50L16 82C16 98 24 103 35 92', 'M12 14C16 18 20 20 23 25'], n: [64, 'M2 50C8 40 16 39 16 50L16 101', 'M16 62C24 44 46 36 46 54L46 84C46 99 54 103 66 92'],
  d: [62, 'M50 47C34 35 6 44 5 72C4 100 30 108 50 80', 'M36 0C44 -12 52 -10 52 2L52 84C52 99 59 103 69 92'], b: [60, 'M2 6C8 -6 16 -8 16 4L16 84C22 104 52 104 55 72C57 42 32 36 16 58'],
  o: [58, 'M30 40C10 41 3 60 6 78C9 99 30 104 42 92C58 76 54 42 30 40C36 46 48 48 60 42'], x: [86, 'M2 50C12 34 24 42 31 62C39 88 48 108 68 90', 'M66 50C58 34 46 44 38 64C30 88 18 106 2 92'],
};
function pena(txt, larg, ang) {
  const a0 = txt[0] === '|', b0 = txt.endsWith('|'), n = txt.match(/[A-Z]|-?[\d.]+/g), P = []; let i = 0, x = 0, y = 0, c = '';
  const q = () => +n[i++], bez = (p, a, b, d, t) => { const u = 1 - t; return u * u * u * p + 3 * u * u * t * a + 3 * u * t * t * b + t * t * t * d; };
  while (i < n.length) { if (/[A-Z]/.test(n[i])) c = n[i++]; if (c === 'M') { x = q(); y = q(); P.push([x, y]); } else if (c === 'L') { const a = q(), b = q(); for (let k = 1; k <= 10; k++) P.push([x + (a - x) * k / 10, y + (b - y) * k / 10]); x = a; y = b; }
    else { const [a, b, e, f, g, h] = [q(), q(), q(), q(), q(), q()]; for (let k = 1; k <= 22; k++) P.push([bez(x, a, e, g, k / 22), bez(y, b, f, h, k / 22)]); x = g; y = h; } }
  const dx = cos(ang) * larg / 2, dy = -sen(ang) * larg / 2, N = P.length, F = [], w = k => { const t = k / (N - 1); return Math.min(1, a0 ? 1 : .42 + t * 5, b0 ? 1 : .30 + (1 - t) * 5); };
  for (let k = 0; k < N - 1; k++) { const a = P[k], b = P[k + 1], p = w(k), r = w(k + 1); F.push([a[0] - dx * p, a[1] - dy * p, a[0] + dx * p, a[1] + dy * p, b[0] + dx * r, b[1] + dy * r, b[0] - dx * r, b[1] - dy * r]); } return F;
}
const LOGO = { L: 552, A: 304, x: 30, y: 34, linhas: [['Isekai', 14, 0, 1.12], ['Sandbox', 34, 135, 1.0]] };
let logoP = null;
function contornoLogo() {
  if (logoP) return logoP; const p = new Path2D(); for (const [txt, x0, y0, s] of LOGO.linhas) { let x = x0; for (const c of txt) { const L = LETRAS[c], tr = L.slice(1);
    for (const d of tr) for (const f of pena(d, 17, .72)) { let A = 0; for (let i = 0; i < 8; i += 2) A += f[i] * f[(i + 3) % 8] - f[(i + 2) % 8] * f[i + 1]; (A >= 0 ? [0, 2, 4, 6] : [6, 4, 2, 0]).forEach((j, i) => { const X = x + f[j] * s, Y = y0 + f[j + 1] * s; i ? p.lineTo(X, Y) : p.moveTo(X, Y); }); p.closePath(); }
    x += (L[0] + 2) * s; } } return logoP = p;
}
// Letras prontas numa tela só; o véu e o brilho que se mexem são desenhados por cima a cada quadro
function letrasLogo(k) {
  const c = DOC.createElement('canvas'); c.width = LOGO.L * k; c.height = LOGO.A * k; const g = c.getContext('2d'), p = contornoLogo(); g.scale(k, k); g.translate(LOGO.x, LOGO.y); g.lineJoin = 'round';
  g.save(); g.shadowColor = 'rgba(8,10,44,.55)'; g.shadowBlur = 20 * k; g.shadowOffsetY = 3 * k; g.strokeStyle = '#111642'; g.lineWidth = 12; g.stroke(p); g.restore(); let q = g.createLinearGradient(0, 0, 340, 240); q.addColorStop(0, '#fff3c9'); q.addColorStop(.4, '#e9b95c'); q.addColorStop(.6, '#fff0bd'); q.addColorStop(1, '#c98f3e');
  g.strokeStyle = q; g.lineWidth = 6; g.stroke(p); g.strokeStyle = '#1a2163'; g.lineWidth = 3.2; g.stroke(p); g.save(); g.clip(p); for (const [y0, h] of [[-12, 138], [122, 128]]) { q = g.createLinearGradient(0, y0, 0, y0 + h); q.addColorStop(0, '#ffffff'); q.addColorStop(.46, '#f1f9ff'); q.addColorStop(.52, '#a9ddff'); q.addColorStop(.78, '#8fb4ff'); q.addColorStop(1, '#c0a4ff'); g.fillStyle = q; g.fillRect(-40, y0, 620, h); }
  g.restore(); return c;
}
class Logo {
  constructor(cv) { this.cv = cv; this.t = 0; this.k = 0; this.entra = 0; }
  desenha(dt) {
    const c = this.cv, r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), k = Math.max(.4, r.width / LOGO.L * d); if (r.width < 4) return; if (Math.abs(k - this.k) > .01) { this.k = k; c.width = LOGO.L * k; c.height = LOGO.A * k; this.letras = letrasLogo(k); this.tmp = DOC.createElement('canvas'); this.tmp.width = c.width; this.tmp.height = c.height; }
    this.t += dt; this.entra = Math.min(1, this.entra + dt / 1.7); const g = c.getContext('2d'), t = this.t, e = sv(this.entra); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(k, k);
    // véu: fitas translúcidas que passam por trás e saem pelo braço do V
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const f = i / 6, P = [], n = 26; for (let j = 0; j <= n; j++) { const u = j / n * e, x = 8 + u * 536, m = 168 - 118 * u * u * (1.1 - .2 * f) + (f - .5) * lerp(14, 74, sen(u * PI)) + 15 * sen(u * 6.2 - t * .8 + f * 2.4) * sen(u * PI); P.push([x, m]); }
      const a = .20 + .10 * sen(t * .9 + i * 1.3), q = g.createLinearGradient(0, 0, 500, 0), cor = [[110, 230, 255], [120, 160, 255], [178, 128, 255], [255, 140, 205]][i % 4].join(); q.addColorStop(0, `rgba(${cor},0)`); q.addColorStop(.25, `rgba(${cor},${a})`); q.addColorStop(.8, `rgba(${cor},${a * 1.3})`); q.addColorStop(1, `rgba(${cor},0)`);
      g.beginPath(); P.forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); for (let j = n; j >= 0; j--) { const u = j / n; g.lineTo(P[j][0], P[j][1] + (10 + 20 * sen(u * PI)) * (.6 + .5 * sen(t * .7 + u * 5 + i))); } g.closePath(); g.fillStyle = q; g.fill(); }
    g.globalCompositeOperation = 'source-over'; const T = this.tmp.getContext('2d'); T.setTransform(1, 0, 0, 1, 0, 0); T.globalCompositeOperation = 'source-over'; T.clearRect(0, 0, c.width, c.height); T.drawImage(this.letras, 0, 0); T.scale(k, k); T.globalCompositeOperation = 'source-atop';
    const b = (t * .16 % 1) * 1.7 - .3, x = b * 560; let q = T.createLinearGradient(x, 0, x + 90, 40); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); T.fillStyle = q; T.fillRect(0, 0, LOGO.L, LOGO.A);
    if (e < 1) { T.globalCompositeOperation = 'destination-in'; q = T.createLinearGradient(0, 0, LOGO.L, 60); q.addColorStop(cl(e * 1.35 - .35, 0, 1), '#000'); q.addColorStop(cl(e * 1.35, .001, 1), 'rgba(0,0,0,0)'); T.fillStyle = q; T.fillRect(0, 0, LOGO.L, LOGO.A); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.tmp, 0, 0); g.scale(k, k);
    for (let i = 0; i < 9; i++) { const u = (i * .618 + t * .05) % 1, px = 30 + (i * 137.5 % 440), py = 40 + (i * 71 % 190), a = Math.max(0, sen(u * PI)) ** 3 * e, z = 3 + i % 3 * 2.4; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); for (let j = 0; j < 8; j++) { const an = j * PI / 4, rr = j % 2 ? z * .16 : z * (1 + (j % 4 ? 0 : .5)); g.lineTo(px + cos(an) * rr, py + sen(an) * rr); } g.fill(); }
  }
}

// ============================== carregamento ==============================
const FRASES = [[0, 'Acendendo as estrelas'], [.18, 'Afinando as cores do céu'], [.45, 'Pintando pedra, folha e telha'], [.6, 'Erguendo montanhas'], [.8, 'Acordando a cidade'], [.97, 'Abrindo o Véu']];
const abertura = { el: null, p: 0, v: 0, logo: null };
(function montaCarga() {
  const e = abertura.el = el(`<div id="tt-carga" class="tt" role="status"><div class="est"></div><canvas class="logo" width="10" height="10"></canvas><p class="jp">異世界サンドボックス</p><div class="linha"><i></i><b></b></div><p class="frase"></p></div>`, DOC.body); abertura.logo = new Logo(e.querySelector('.logo')); const bar = e.querySelector('i'), nib = e.querySelector('b'), fr = e.querySelector('.frase'); let t0 = 0, ult = '';
  Bus.on('carga', p => { abertura.p = Math.max(abertura.p, p); }); const anda = t => { if (!abertura.el) return; const dt = Math.min(.05, (t - (t0 || t)) / 1000); t0 = t; abertura.v += (abertura.p - abertura.v) * (1 - Math.exp(-dt * 6)); const v = Math.min(1, abertura.v); bar.style.transform = `scaleX(${v})`; nib.style.left = v * 100 + '%'; const f = FRASES.filter(q => q[0] <= abertura.p + .001).pop()[1]; if (f !== ult) fr.textContent = ult = f; abertura.logo.desenha(dt); requestAnimationFrame(anda); }; requestAnimationFrame(anda);
})();
function tiraCarga() { const e = abertura.el; if (!e) return; abertura.el = null; e.classList.add('sai'); setTimeout(() => e.remove(), 1300); }

// ============================== véu de passagem ==============================
// Cobre a tela com o Véu, roda `ao` escondido, espera `ate` e descobre
let pv = null, progEl = null;
// o.ja: já começa coberto · o.titulo: pertence à tela de título e morre com ela
function passaVeu(ao, o = {}) { if (pv) return false; pv = { e: o.ja ? 1 : 0, t: 0, ao, ate: o.ate || (() => true), min: o.min ?? .35, fim: o.fim, aoFim: o.aoFim, corta: o.corta, dica: o.dica, titulo: o.titulo }; if (o.ja) { Cenas.tela.modo = 0; Cenas.tela.k = 1; if (ao) ao(); } else som('veu', { v: .8 }); return true; }
const DICAS = ['Dá para pousar nas costas de uma baleia celeste. Ela não liga.', 'Pip não come. Mas aceita ser convidado.', 'À noite, fique perto da luz. As Sombras ficam longe dela.', 'Toda cama que você achar serve. Só não olhe embaixo.', 'Pedras de viagem lembram de você. Toque em cada uma que encontrar.', 'As capivaras de Hanamori cobram a entrada em laranjas.', 'Apare no último instante e o inimigo é que se assusta.', 'Quase tudo o que você vê pode ser desmontado e levado. Quase.'];
function andaVeu(dt) {
  if (!pv) return; const T = Cenas.tela, q = pv; q.t += dt; T.modo = 0; if (!progEl) progEl = el('<div id="tt-prog" class="tt"><span></span><i><u></u></i></div>', telas());
  const dica = () => { q.dica = 0; progEl.children[0].textContent = DICAS[Math.random() * DICAS.length | 0]; progEl.classList.add('on'); };
  if (q.e === 0) { T.k = sv(q.t / 1.0); if (q.t >= 1.0) { q.e = 1; q.t = 0; T.k = 1; if (q.ao) try { q.ao(); } catch (e) { console.error('passagem', e); } if (pv !== q) return; if (q.corta && q.corta()) { pv = null; return; } if (q.dica) dica(); } }
  else if (q.e === 1) { T.k = 1; if (q.dica && q.t > .15) dica(); progEl.style.setProperty('--p', G.ready ? 1 : (G.pctMundo || 0)); if (q.t >= q.min && (q.ate() || q.t > 45)) { q.e = 2; q.t = 0; progEl.classList.remove('on'); if (q.fim) q.fim(); } }
  else { T.k = 1 + sv(q.t / 1.25); if (q.t >= 1.25) { T.k = 0; pv = null; if (q.aoFim) q.aoFim(); } }
}

// ============================== visuais prontos ==============================
const S_ = (chave, nome, hist, pose, arma, genero, altura, pele, est, c1, c2, olho, iris, roupa, cores, extra = 'nenhum', armadura = {}, mais = {}) => ({ chave, nome, hist, pose, arma, visual: { genero, altura, pele, cabelo: { estilo: est, cor: c1, cor2: c2 }, olhos: { estilo: olho, cor: iris }, extra, roupa, cores, armadura, ...mais } });
const conj = (k, capa, sem = []) => { const a = {}; for (const p of ['cabeca', 'corpo', 'botas']) if (!sem.includes(p)) a[p] = k; if (capa) a.capa = capa; return a; };
const PRONTOS = [
  S_('ultimo', 'Último Passageiro', 'Dormiu no ponto. Acordou em outro mundo.', 'relaxada', 'espada_madeira', 'm', 1.72, 0xffe0cc, 'franja_lado', 0x26263c, 0x4a5a96, 'cansado', 0x2f8ae8, 'colegial', [0x2f3d6e, 0x7a86b8, 0xd8414e], 'fones'),
  S_('horizonte', 'Viajante do Horizonte', 'Prometeu voltar antes do jantar. Faz três anos.', 'heroi', 'espada_ferro', 'f', 1.66, 0xf2c49c, 'rabo_alto', 0xb8452c, 0xf0904a, 'grande', 0x2fae72, 'viajante', [0x4f7fd0, 0xf3ead8, 0xd8574c], 'cachecol', { capa: 'capa_viajante' }),
  S_('sakura', 'Dança das Cerejeiras', 'As pétalas caem no ritmo dela. Ou o contrário.', 'timida', 'katana_sakura', 'f', 1.62, 0xffeadd, 'laco_longo', 0xee86ac, 0xffc6d8, 'brilhante', 0xf0609a, 'quimono', [0xf2a6c0, 0xfff3f0, 0xc23a5a], 'flor_cabelo'),
  S_('corvo', 'Corvo sem Nome', 'Ninguém sabe como ele se chama. Ele também esqueceu.', 'bracos_cruzados', 'adagas_sombra', 'm', 1.76, 0xffe0cc, 'repicado', 0x2a2344, 0x9a5cf0, 'afiado', 0x9a56e6, 'ninja', [0x35344c, 0x55587c, 0xd6323e], 'mascara_raposa'),
  S_('estrelas', 'Aprendiz de Estrelas', 'Derrubou uma lua tentando acender uma vela.', 'magia', 'cajado_lume', 'f', 1.58, 0xfbd0ba, 'duas_trancas', 0x6f9be6, 0xc4e6ff, 'brilhante', 0xf2c22e, 'mago', [0x3b4ea8, 0xf0e6d2, 0xe8b84a], 'chapeu_mago'),
  S_('corsaria', 'Corsária das Nuvens', 'Já roubou um navio. Devolveu com flores.', 'confiante', 'pistola_vapor', 'f', 1.7, 0xdc9f76, 'ondulado', 0x3a9c8c, 0x90ecc8, 'felino', 0x22b8c4, 'pirata', [0x8a2f3e, 0xf4ead4, 0xe0b04a], 'tapa_olho'),
  S_('trovao', 'Mecânica do Trovão', 'Conserta tudo, menos a própria fama.', 'alegre', 'martelo_vapor', 'f', 1.68, 0xb87850, 'raspado', 0x9c6a3a, 0xe4b468, 'firme', 0xe89a2a, 'engenheiro', [0xf0e4cc, 0x8a5638, 0x3f6e78], 'monoculo', { botas: 'vapor' }),
  S_('meiodia', 'Paladino do Meio-Dia', 'Nunca lutou na sombra. Nem para descansar.', 'heroi', 'espada_solar', 'm', 1.84, 0xffe0cc, 'curto_liso', 0xeec56a, 0xfbe6a4, 'firme', 0xe89a2a, 'guarda_solaria', [0x2f63d8, 0xf6f4fb, 0xf0bd4a], 'nenhum', conj('solar', 'capa_real', ['cabeca']), { porte: 'forte' }),
  S_('meianoite', 'Duquesa da Meia-Noite', 'Convida todos para o baile. Poucos voltam a pé.', 'confiante', 'grimorio_abissal', 'f', 1.72, 0xdfe2f6, 'princesa', 0xc9d0ea, 0xf4f6ff, 'sereno', 0xdc3e4c, 'maga_sombria', [0x2e2648, 0x8a2f4e, 0xe8b84a], 'chifres', { capa: 'capa_sombra' }),
  S_('neve', 'Raposa da Primeira Neve', 'Aparece quando neva. Some com o último bolinho.', 'alegre', 'lanca_boreal', 'f', 1.6, 0xffeadd, 'cacheado', 0xf2eaf2, 0xffa8c4, 'gentil', 0x2f8ae8, 'inverno', [0xe8f0fa, 0x6a90c8, 0x9ae4ff], 'orelhas_raposa'),
  S_('miragem', 'Miragem Dourada', 'O deserto inteiro jura que a viu ontem.', 'flutuando', 'adagas_ferro', 'f', 1.7, 0x8f573c, 'longo_liso', 0x26263c, 0x4a5a96, 'felino', 0x2fae72, 'dancarino', [0x2a9ab8, 0xf6c04c, 0xe8485a], 'tiara'),
  S_('bosque', 'Arco do Bosque', 'Pede licença às árvores. Às vezes elas negam.', 'pensativa', 'arco_sylva', 'm', 1.78, 0xffe0cc, 'longo_liso', 0x54c090, 0xe8f08a, 'sereno', 0x9ccc34, 'guarda_sylva', [0x2f8a5a, 0xe8dcb0, 0x8ff5d8], 'orelhas_longas+coroa_flores', conj('lume', null, ['cabeca'])),
  S_('dragao', 'Herdeiro do Dragão', 'Achou um ovo. O ovo achou que ele era a mãe.', 'bracos_cruzados', 'montante_colosso', 'm', 1.84, 0xf2c49c, 'moicano', 0xc02c42, 0xff7a6a, 'afiado', 0xf2c22e, 'aventureiro', [0xb8523e, 0x6b4a3a, 0xe8d9b8], 'chifres_carneiro', conj('draconico', null, ['cabeca']), { porte: 'forte' }),
  S_('veu', 'Véu Estelar', 'Um pedaço do Véu que aprendeu a andar.', 'flutuando', 'espada_veu', 'f', 1.7, 0xd9c4ee, 'eterea', 0x9270d2, 0xd8b8ff, 'brilhante', 0x9a56e6, 'sacerdotisa', [0xfdfaf4, 0xc9b0ff, 0x8fc4ee], 'nenhum', conj('astral', 'asas_veu', ['cabeca'])),
  S_('gata', 'Gata de Telhado', 'Sempre cai de pé. Nem sempre no telhado certo.', 'relaxada', 'adagas_ferro', 'f', 1.56, 0xf2c49c, 'chanel', 0x2c2230, 0xe85a3a, 'felino', 0x9ccc34, 'aventureiro', [0x3c3a44, 0x8a5638, 0xf0c04a], 'orelhas_gato'),
  S_('ronin', 'Ronin da Estrada', 'Perdeu o mestre, a guerra e o caminho. Guardou o chapéu.', 'pensativa', 'katana_ferro', 'm', 1.8, 0xdc9f76, 'samurai_longo', 0x26263c, 0x74788c, 'cansado', 0x9c6434, 'ronin', [0x3c4a5c, 0x2e2c40, 0xd8a860], 'chapeu_palha+barba_curta', { botas: 'ronin' }),
  S_('fuga', 'Nobre em Fuga', 'Trocou a coroa por um par de botas que não aperta.', 'timida', 'cajado_aprendiz', 'f', 1.68, 0xfbd0ba, 'coque', 0x9c6a3a, 0xe4b468, 'gentil', 0x9a56e6, 'nobre', [0x7a3a8a, 0xf6f0ff, 0xf0c45a], 'laco'),
  S_('mares', 'Monge das Marés', 'Fez três votos: silêncio, paciência e sobremesa.', 'ajoelhada', 'lanca_ferro', 'm', 1.74, 0x643c30, 'careca', 0xc9d0ea, 0xf4f6ff, 'sereno', 0x22b8c4, 'sacerdotisa', [0x2a8ea8, 0xf0faf6, 0xf6a04a], 'barba_longa'),
];
const CLASSES_ = {                                                                     // reserva, caso rpg.js não esteja presente
  lamina: { nome: 'Lâmina', titulo: 'Bênção da Lâmina', lema: 'Fique entre eles e o perigo.', cor: '#ff7a6a', arma: 'espada_ferro', estilo: 'Corpo a corpo', desc: 'Espada, escudo e teimosia.', barras: { vida: 5, dano: 4, magia: 1, agil: 3 } },
  arcano: { nome: 'Arcano', titulo: 'Bênção Arcana', lema: 'O mundo é feito de perguntas.', cor: '#7ab8ff', arma: 'cajado_aprendiz', estilo: 'Longa distância', desc: 'Fogo, gelo, raio, luz e sombra na ponta de um cajado.', barras: { vida: 2, dano: 5, magia: 5, agil: 2 } },
  pacto: { nome: 'Pacto', titulo: 'Bênção do Pacto', lema: 'Ninguém luta sozinho.', cor: '#c98bff', arma: 'grimorio_pactos', estilo: 'Invocações', desc: 'Um grimório cheio de nomes, e cada nome atende.', barras: { vida: 3, dano: 3, magia: 4, agil: 2 } },
  engenho: { nome: 'Engenho', titulo: 'Bênção do Engenho', lema: 'Se não funcionar, aumente a pressão.', cor: '#ffb45c', arma: 'pistola_vapor', estilo: 'Média distância', desc: 'Pistola, bombas e torretas a vapor.', barras: { vida: 3, dano: 4, magia: 2, agil: 3 } },
  vento: { nome: 'Vento', titulo: 'Bênção do Vento', lema: 'Quando notarem, você já passou.', cor: '#7cf0c4', arma: 'arco_madeira', estilo: 'Mobilidade', desc: 'Arco para longe, adagas para perto.', barras: { vida: 2, dano: 4, magia: 2, agil: 5 } },
};
const classes = () => (typeof RPG !== 'undefined' && RPG.CLASSES) || CLASSES_, ORDEM = ['lamina', 'arcano', 'pacto', 'engenho', 'vento'];
const visualSalvo = () => { const v = (G && G.player && G.player.visual) || store.get(VIS); return v && v.cabelo ? v : null; };
const nomeSalvo = () => (G && G.player && G.player.nome) || store.get(NOME) || '';

// ============================== tela de título: vistas do mundo ==============================
/* Cada vista escolhe sozinha um ponto alto e livre perto de `dx,dz` (blocos a partir do lugar) com vista para ele.
   alvo: [x, y, z] em relação ao lugar · hx, ax: onde o herói e a cidade caem na tela (-1..1) · d: distância da câmera */
const VISTAS = [
  { lugar: 'alvorada', dx: 6, dz: 226, raio: 34, alvo: [0, 34, 40], hora: .395, clima: 'petalas', d: 5.4, hx: .56, ax: .20, baleia: [-70, 46, 20, 1] },
  { lugar: 'hanamori', dx: 0, dz: 118, raio: 30, alvo: [0, 26, 10], hora: .728, clima: 'petalas', d: 5.6, hx: .58, ax: .22 },
  { lugar: 'folhalta', dx: 0, dz: 112, raio: 34, alvo: [0, 46, 0], hora: .90, clima: 'esporos', d: 5.4, hx: .56, ax: .20 },
  { lugar: 'zefira', dx: 0, dz: 40, raio: 62, alvo: [0, 12, -40], hora: .36, clima: 'limpo', d: 5.6, hx: .56, ax: .16, baleia: [-70, 22, -130, 1] },
  { lugar: 'cristalia', dx: 0, dz: 116, raio: 34, alvo: [0, 34, 0], hora: .93, clima: 'neve', d: 5.6, hx: .56, ax: .22, aurora: 1 },
  { lugar: 'safira', dx: 0, dz: 112, raio: 34, alvo: [0, 26, 0], hora: .765, clima: 'limpo', d: 5.6, hx: .56, ax: .22 },
];
const T = { on: false, i: -1, v: null, t: 0, h: null, fase: 'toque', mx: 0, my: 0, px: 0, py: 0, n: 0, dono: null };
let mundos = 0; Bus.on('mundo', () => { mundos++; });
const PLANTA = b => b > 0 && !SOLID[b] && !LIQ[b];
function larguraMeia(fov) { return Math.tan(fov * PI / 360) * innerWidth / Math.max(1, innerHeight); }
// Câmera que põe o alvo em ax e o herói em hx (frações da tela)
function enquadra(H, alvo, v, d, fov, alt) {
  const w = larguraMeia(fov), ret = innerHeight > innerWidth, ax = ret ? 0 : v.ax, hx = ret ? .24 : v.hx; let cx = H[0], cz = H[2], yaw = 0;
  for (let i = 0; i < 4; i++) { yaw = Math.atan2(-(alvo[0] - cx), -(alvo[2] - cz)) + Math.atan(ax * w); const f = [-sen(yaw), -cos(yaw)], r = [cos(yaw), -sen(yaw)]; cx = H[0] - f[0] * d - r[0] * hx * d * w; cz = H[2] - f[1] * d - r[1] * hx * d * w; }
  return { cam: [cx, H[1] + alt, cz], yaw };
}
function achaPonto(v, L, Y) {
  const W = G.world, alvo = [L.x + v.alvo[0], Y + v.alvo[1], L.z + v.alvo[2]], X0 = L.x + v.dx, Z0 = L.z + v.dz; let melhor = null, bs = -1e9; const g = rngOf(W.seed + strSeed(v.lugar));
  for (let i = 0; i < 520; i++) { const a = g() * TAU, r = Math.sqrt(g()) * v.raio, x = Math.floor(X0 + cos(a) * r), z = Math.floor(Z0 + sen(a) * r), y = W.top(x, z); if (y <= 0 || W.roof(x, z) > y + 2) continue; const ac = W.get(x, y + 1, z); if (ac > 0 && LIQ[ac]) continue; const b = BLOCKS[W.get(x, y, z)]; if (!b || CAIXAS[b.id]) continue;
    const H = [x + .5, y + 1, z + .5], q = enquadra(H, alvo, v, v.d, 52, 1.75), c = q.cam, cx = Math.floor(c[0]), cz = Math.floor(c[2]), cy = W.top(cx, cz); if (cy < 0) continue; let sobe = Math.max(0, cy + 2.1 - c[1]); if (sobe > 1.6 || W.roof(cx, cz) > c[1] + 1.2 && W.roof(cx, cz) - cy > 1 && W.solid(cx, Math.floor(c[1] + sobe), cz)) continue; c[1] += sobe;
    if (!W.livre(...c, H[0], H[1] + 1.4, H[2]) || !W.livre(...c, H[0], H[1] + .5, H[2])) continue; const d = [alvo[0] - c[0], alvo[1] - c[1], alvo[2] - c[2]], l = Math.hypot(...d), vis = (dx, dy) => { const e = [d[0] / l + cos(q.yaw) * dx, d[1] / l + dy, d[2] / l - sen(q.yaw) * dx], n = Math.hypot(...e), h = W.ray(...c, e[0] / n, e[1] / n, e[2] / n, 130, true); return h ? h.t : 130; };
    const V1 = vis(0, 0), V2 = vis(.22, -.05), V3 = vis(-.22, -.05); let pl = 0; for (let k = -2; k <= 2; k++) for (let j = -2; j <= 2; j++) { const px = Math.floor(c[0] + (H[0] - c[0]) * .35) + k, pz = Math.floor(c[2] + (H[2] - c[2]) * .35) + j, py = W.top(px, pz); if (py > 0 && PLANTA(W.get(px, py + 1, pz))) pl += PLANTA(W.get(px, py + 2, pz)) ? 2 : 1; }
    const s = Math.min(V1, 110) * .10 + Math.min(V2, 70) * .05 + Math.min(V3, 70) * .05 + (y - Y) * .32 - pl * .22 - sobe * 1.5 - r * .02; if (s > bs) { bs = s; melhor = { H, sobe, s, alvo }; } }
  return melhor || { H: [X0 + .5, Math.max(1, W.top(X0, Z0)) + 1, Z0 + .5], sobe: 1, alvo };
}
function visualVista(i) { const v = visualSalvo(); if (v) return { v: { ...v, armadura: { ...(v.armadura || {}), capa: v.armadura && v.armadura.capa || 'capa_viajante' } }, arma: armaDoTitulo() }; const p = PRONTOS[[1, 2, 11, 5, 9, 10][i % 6]]; return { v: p.visual, arma: p.arma }; }
const armaDoTitulo = () => { const P = G.player, c = classes()[P.classe]; return c ? c.arma : 'espada_ferro'; };
// Prepara a vista i: o centro do mundo muda e os atores entram quando o terreno chega
function vaiVista(i) {
  const v = VISTAS[i], L = Atlas.lugar(G.world.seed, v.lugar), Y = T.Y = L.y ?? G.world.gen.altura(L.x, L.z); T.i = i; T.v = v; T.L = L; T.t = 0; T.pt = null; G.centro = [L.x + v.dx, Y, L.z + v.dz]; G.ready = false; G.time = v.hora; if (typeof Clima !== 'undefined') Clima.muda(v.clima, .05); if (Cenas.palco) Cenas.limpa(); T.nome = L; mostraLugar(L);
}
function monta() {
  const v = T.v, W = G.world, p = T.pt = achaPonto(v, T.L, T.Y), q = visualVista(T.i), vis = clone(q.v), c = enquadra(p.H, p.alvo, v, v.d, 52, 1.75); Cenas.limpa();
  T.heroi = Cenas.gente(vis, ...p.H, c.yaw + .12, { maos: { D: q.arma }, guardada: true, anim: { mov: 'parado' } }); T.pip = Cenas.bicho('pip', p.H[0], p.H[1] + 1.6, p.H[2], c.yaw + .5, { expr: 'feliz' }); if (v.baleia) { const [x, y, z, s] = v.baleia, f = [-sen(c.yaw), -cos(c.yaw)], r = [cos(c.yaw), -sen(c.yaw)], P = k => [p.H[0] + f[0] * 175 + r[0] * (x + k), T.Y + y + 26, p.H[2] + f[1] * 175 + r[1] * (x + k)];
    T.bal = Cenas.bicho('baleia', ...P(60), Math.atan2(-r[0], -r[1]) * s, { rota: [P(420), P(560), P(700)], vel: 4.2 }, true); } W.view(G.centro[0], G.centro[2], R.q.r);
}
const chunksBons = () => { const c = G.centro, X = Math.floor(c[0] / 16), Z = Math.floor(c[2] / 16), r = Math.min(6, R.q.r - 1); let n = 0, m = 0; for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { if (x * x + z * z > r * r) continue; m++; if (G.world.ch.has((X + x) * 65536 + Z + z)) n++; } return n / m; };
const vistaPronta = () => { if (T.pt) return true; if (!G.ready || (chunksBons() < .94 && T.t < 7)) return false; monta(); return true; };
function camTitulo(dt) {
  T.t += dt; if (!T.pt) { if (abertura.el) { if (!vistaPronta()) return camReserva(); T.t = 0; tiraCarga(); setTimeout(() => entraMenu(), 250); } else if (!vistaPronta()) return camReserva(); }
  const v = T.v, p = T.pt, k = Math.min(1, T.t / 34), s = 1 - (1 - k) ** 2, fov = 52, d = v.d * lerp(1.14, .86, s), c = enquadra(p.H, p.alvo, v, d, fov, lerp(2.25, 1.62, s) + p.sobe * .8); T.px += (T.mx - T.px) * (1 - Math.exp(-dt * 3)); T.py += (T.my - T.py) * (1 - Math.exp(-dt * 3));
  const r = [cos(c.yaw), -sen(c.yaw)], b = T.px * .16 + sen(T.t * .13) * .12; c.cam[0] += r[0] * b; c.cam[2] += r[1] * b; const W = G.world, y = W.top(Math.floor(c.cam[0]), Math.floor(c.cam[2])); if (y > 0) c.cam[1] = Math.max(c.cam[1], y + 1.75); c.cam[1] += T.py * -.10;
  const D = Math.hypot(p.alvo[0] - c.cam[0], p.alvo[2] - c.cam[2]), sobe = Math.atan2(p.alvo[1] - c.cam[1], D); return { ...c, yaw: c.yaw - T.px * .014, pitch: cl(sobe * .62 + .015, -.1, .32) + T.py * .010, fov, roll: 0 };
}
const camReserva = () => { const c = G.centro; return { cam: [c[0], (c[1] || 80) + 60, c[2] + 20], yaw: 0, pitch: -.2, fov: 52 }; };
function andaVista(dt) {
  if (!T.pt) return; const h = T.heroi, t = Cenas.relogio, raj = .5 + .5 * sen(t * .43) * sen(t * .27 + 1); if (h) { h.anim.vy = -1.8 - 3.4 * raj - .5 * sen(t * 2.1); h.anim.olhaY = .28 * sen(t * .21); h.anim.olhaP = .08; } const e = T.pip; if (e) { const l = h.yaw, r = [cos(l), -sen(l)], f = [-sen(l), -cos(l)], a = -.62 + .10 * sen(t * .5); e.x = h.x + r[0] * a + f[0] * .15; e.z = h.z + r[1] * a + f[1] * .15; e.y = h.y + 1.34 + .06 * sen(t * 1.7); e.yaw = l + .35 * sen(t * .31) - .3; e.expr = sen(t * .17) > .5 ? 'normal' : 'feliz'; } Cenas.anda(dt);
}
const TROCA = 30;                                                                      // segundos em cada vista
function cicla() { if (T.fase !== 'menu' && T.fase !== 'toque' || pv || C.on || !T.pt || T.t < TROCA || DOC.hidden) return; passaVeu(() => vaiVista((T.i + 1) % VISTAS.length), { titulo: 1, ate: vistaPronta, min: 1.6, fim: () => { T.t = 0; } }); }

// ============================== tela de título: menu ==============================
let tt = null, logo = null;
function criaTitulo() {
  if (tt) return; tt = el(`<section id="tt" class="tt" aria-label="Isekai Sandbox"><div class="sombra"></div><h1 class="so-leitor">Isekai Sandbox</h1><canvas class="logo" width="10" height="10" aria-hidden="true"></canvas><p class="jp" lang="ja">異世界サンドボックス</p>
    <button class="toque" type="button"><span>Clique ou aperte qualquer botão</span></button><nav class="menu" aria-label="Menu principal"></nav><div class="lugar"><small></small><b></b></div></section>`, telas());
  logo = new Logo(tt.querySelector('.logo')); tt.querySelector('.toque').addEventListener('click', entraToque); tt.addEventListener('pointerdown', () => { if (T.fase === 'toque') entraToque(); });
  addEventListener('pointermove', e => { T.mx = e.clientX / innerWidth * 2 - 1; T.my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
}
const touch = () => matchMedia('(pointer:coarse)').matches;
function mostraLugar(L) { if (!tt) return; const q = tt.querySelector('.lugar'); q.classList.remove('on'); setTimeout(() => { q.children[0].textContent = L.sub || ''; q.children[1].textContent = L.nome; q.classList.add('on'); }, 900); }
function montaMenu() {
  const s = G.salvo || Saves.le(), n = s ? Saves.lista().length : 0, m = tt.querySelector('.menu'), its = []; if (s) its.push(['continua', 'Continuar', resumoSalvo(s)], ['jornadas', 'Jornadas', n > 1 ? `${n} salvas` : '']); its.push(['nova', 'Nova jornada'], ['juntos', 'Jogar junto'], ...(Conta.pode ? [['conta', Conta.dentro ? 'Conta' : 'Entrar com Google', Conta.dentro ? limpa(Conta.nome) : '']] : []), ...(s ? [] : [['jornadas', 'Trazer jornada']]), ['criador', 'Personagem'], ['ajustes', 'Ajustes'], ['como', 'Como jogar'], ['creditos', 'Créditos'], ...(window.IsekaiApp ? [['sair', 'Sair do jogo']] : []));
  m.innerHTML = its.map(([k, n, d], i) => `<button type="button" data-k="${k}" style="--i:${i}"><i></i><span>${n}</span>${d ? `<small>${d}</small>` : ''}</button>`).join('');
  m.onclick = e => { const b = e.target.closest('button'); if (b && !pv) escolheMenu(b.dataset.k); }; for (const b of m.children) { b.addEventListener('pointerenter', () => { if (DOC.activeElement !== b) b.focus({ preventScroll: true }); }); b.addEventListener('focus', passa_); }
}
function partes(s) {
  const P = s.P || {}, r = s.sis && s.sis.rpg || {}, L = Atlas.lugares(s.seed, s.dim).map(l => [Math.hypot(l.x - P.x, l.z - P.z) - l.r, l]).sort((a, b) => a[0] - b[0])[0], h = s.sis && s.sis.titulo && s.sis.titulo.horas || 0, K = classes()[r.classe];
  return { nome: r.nome || 'Viajante', nivel: 'Nível ' + (P.nivel || 1), classe: K ? K.nome : '', modo: s.modo === 'criativo' ? 'Criativo' : 'Aventura', onde: L && L[0] < 60 ? L[1].nome : DIMS[s.dim] ? DIMS[s.dim].nome : '', horas: h > 59 ? tempoJogo(h) : '', dia: 'Dia ' + ((s.dias || 0) + 1), quando: s.q ? quando(s.q) : '' };
}
function resumoSalvo(s) { const p = partes(s); return limpa([p.nome, p.nivel, p.onde, p.horas].filter(Boolean).join(' · ')); }
function quando(q) { const d = new Date(q), h = new Date(), dias = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return dias <= 0 ? 'hoje às ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : dias === 1 ? 'ontem' : dias < 7 ? `há ${dias} dias` : `${d.getDate()} de ${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][d.getMonth()]}.`; }
const tempoJogo = s => s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + String(Math.floor(s / 60) % 60).padStart(2, '0');
function entraToque() { if (T.fase !== 'toque') return; som('ui_abre', { v: .8 }); try { G.snd.start(); G.snd.tema && G.snd.tema('titulo', 2); } catch (e) {} T.fase = 'menu'; tt.dataset.fase = 'menu'; montaMenu(); setTimeout(() => foca(tt.querySelector('.menu button')), 60); }
function entraMenu() { if (!tt || G.state !== 'titulo') return; tt.classList.add('on'); if (T.jaTocou) { T.fase = 'menu'; tt.dataset.fase = 'menu'; montaMenu(); foca(tt.querySelector('.menu button')); } else { T.fase = tt.dataset.fase = 'toque'; tt.querySelector('.toque span').textContent = touch() ? 'Toque para começar' : 'Clique ou aperte qualquer botão'; T.jaTocou = true; } }
const foca = b => { if (b) b.focus({ preventScroll: true }); };
function escolheMenu(k) {
  clica(); if (k === 'sair') Conta.despede().then(() => window.IsekaiApp.sair()); else if (k === 'continua') continua(); else if (k === 'nova') { if (Saves.livre()) G.abre('criador', { de: 'nova' }); else G.abre('jornadas', { cheio: true }); } else if (k === 'criador') G.abre('criador', { de: 'titulo' }); else if (k === 'creditos') { T.fase = 'fora'; tt.classList.remove('on'); passaVeu(() => { Cenas.toca('creditos', { depois: () => entra(true) }); }, { corta: () => !!Cenas.ativa }); } else G.abre(k);
}
// Enter (ou E) aciona o botão em foco, sem depender do clique nativo do navegador
function aciona(raiz, k, e) { if (k !== 'Enter' && k !== 'NumpadEnter' && k !== 'KeyE') return false; const b = DOC.activeElement; if (!b || b.tagName !== 'BUTTON' || !raiz || !raiz.contains(b)) return false; if (e) e.preventDefault(); b.click(); return true; }
// Setas, Tab e Enter em qualquer lista de botões
function navega(raiz, k) {
  const d = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[k]; if (!d || !raiz) return false; const L = [...raiz.querySelectorAll('button:not([disabled]),input')].filter(b => b.offsetParent), i = L.indexOf(DOC.activeElement); foca(L[(i + d + L.length) % L.length] || L[0]); return true;
}
Reg.tela.titulo = { abre(g) { if (g.state !== 'titulo') { g.tela = null; return; } criaTitulo(); tt.hidden = false; entraMenu(); }, fecha() { if (tt) { tt.classList.remove('on'); } }, tecla(g, k, e) { if (T.fase === 'toque') { if (e) e.preventDefault(); entraToque(); return true; } if (aciona(tt, k, e)) return true; if (k === 'KeyW' || k === 'KeyS' || k.startsWith('Arrow')) { e.preventDefault(); return navega(tt.querySelector('.menu'), k); } return k === 'Escape'; } };
// Entra no estado de título: guarda a hora e o clima do jogo e leva a câmera para a primeira vista
function entra(deCreditos) {
  criaTitulo(); if (G.state !== 'titulo') G.vai('titulo'); T.on = true; T.guarda = T.guarda && T.guarda.n === mundos ? T.guarda : { n: mundos, hora: G.time, dim: G.dim, clima: typeof Clima !== 'undefined' ? Clima.tipo : null }; if (G.dim !== 0) { G.edDim[G.dim] = G.world.salvaEdits(); G.ents.limpa(false); G.dim = 0; G.world.onSpawn = null; G.world.start(G.world.seed, 0, G.edDim[0]); Bus.emit('dimensao', 0); T.trocou = true; }
  Cenas.palco.externo = true; Cenas.palco.on = false; vaiVista(deCreditos && T.i >= 0 ? T.i : 0); if (deCreditos) { T.fase = 'menu'; Cenas.tela.modo = 0; Cenas.tela.k = 1; pv = { e: 1, t: 0, titulo: 1, ate: vistaPronta, min: .4, fim: () => G.abre('titulo') }; } else if (!abertura.el) { pv = { e: 1, t: 0, titulo: 1, ate: vistaPronta, min: .4, fim: () => G.abre('titulo') }; Cenas.tela.modo = 0; Cenas.tela.k = 1; } else { G.tela = null; }
}
function sai(novo) {
  T.on = false; if (tt) tt.classList.remove('on'); if (pv && pv.titulo) { pv = null; Cenas.tela.k = 0; if (progEl) progEl.classList.remove('on'); } if (!C.on) { Cenas.palco.externo = false; if (!Cenas.ativa) Cenas.limpa(); } if (novo === 'jogo' && T.guarda && T.guarda.n === mundos && !T.trocou) devolve(); tiraCarga();
}
function devolve() { const q = T.guarda; if (!q) return; G.time = q.hora; if (q.clima && typeof Clima !== 'undefined') Clima.muda(q.clima, .1); T.guarda = null; }
function continua() {
  T.fase = 'indo'; tt.classList.remove('on'); G.fechaTela(); passaVeu(() => { const s = G.salvo || Saves.le(); if (T.trocou && s) { T.trocou = false; T.guarda = null; G.vai('cena'); G.carrega(s); } else { devolve(); G.vai('cena'); G.ready = false; } }, { dica: 1, ate: () => G.ready, fim: () => G.joga() });
}
// Começa uma jornada nova; em Aventura, a abertura toca enquanto o mundo carrega
function comeca(q) {
  const v = clone(q.visual); store.set(VIS, v); store.set(NOME, q.nome || ''); T.fase = 'indo'; passaVeu(() => { fechaCriador(); T.trocou = false; T.guarda = null; Saves.nova(); G.novoMundo(q.semente, q.modo, { nome: q.nome || 'Viajante', classe: q.classe, visual: v }); if (typeof RPG === 'undefined') G.player.bag.add((classes()[q.classe] || CLASSES_.lamina).arma, 1);
    if (q.modo === 'aventura' && (!G.test || G.forcaCena) && !Juntos.espera) { if (!Cenas.ativa) Cenas.toca('abertura', { veu: 1 }); } else G.vai('cena'); }, { dica: 1, corta: () => !!Cenas.ativa, ate: () => G.ready, fim: () => { G.joga(); Juntos.criou(); } });
}

// ============================== criador de personagem ==============================
const C = { on: false, aba: 'prontos', passo: 'visual', v: null, nome: '', pose: 'heroi', expr: 'neutro', giro: 0, vg: 0, parado: 9, zoom: 1, hist: [], arma: 'espada_ferro', cam: null, classe: 'lamina', modo: 'aventura', semente: '' };
const ABAS = [['prontos', 'Prontos'], ['corpo', 'Corpo'], ['cabelo', 'Cabelo'], ['rosto', 'Rosto'], ['roupa', 'Roupa'], ['cores', 'Cores'], ['extras', 'Extras'], ['armaduras', 'Trajes']];
const EXPRS = [['neutro', 'Calma'], ['feliz', 'Alegria'], ['determinado', 'Coragem'], ['surpreso', 'Espanto'], ['bravo', 'Fúria'], ['triste', 'Saudade'], ['riso', 'Riso']];
// enquadramento por aba: [altura do olhar, altura que cabe na tela]
const QUADRO = { prontos: [.90, 2.30], corpo: [.90, 2.30], cabelo: [1.40, .98], rosto: [1.42, .64], roupa: [.88, 2.25], cores: [.92, 2.20], extras: [1.24, 1.35], armaduras: [.92, 2.30], bencao: [.98, 2.75], jornada: [1.35, 4.2] };
const GRUPO_EX = { orelhas_gato: 'orelha', orelhas_raposa: 'orelha', orelhas_longas: 'orelha', chifres: 'chifre', chifres_carneiro: 'chifre', oculos: 'olho', monoculo: 'olho', tapa_olho: 'olho', mascara_raposa: 'mascara', laco: 'topo', tiara: 'topo', fones: 'topo', chapeu_mago: 'topo', chapeu_palha: 'topo', coroa_flores: 'topo', flor_cabelo: 'flor', barba_curta: 'barba', barba_longa: 'barba', cachecol: 'pescoco' };
const TINTAS = [0xf6f4fb, 0xe8dcc0, 0xc8c4cc, 0x7a7ea6, 0x3c3a44, 0x26263c, 0xd8414e, 0xb03044, 0xe85a3a, 0xf0906a, 0xe89a2a, 0xf0c45a, 0x9ccc34, 0x6e9a52, 0x2f7e5a, 0x3a9c8c, 0x22b8c4, 0x2f8ae8, 0x2f5cd0, 0x2a2344, 0x8a68c8, 0x9a56e6, 0xe86aa8, 0xf2a6c0, 0x8a5638, 0x5a3630];
const mini = { fila: [], cache: new Map() };
let tc = null;
// Miniaturas do personagem são fotografadas aos poucos, uma por quadro, e guardadas
// o.solo: a mesma figura pode aparecer em mais de um lugar ao mesmo tempo, então cada lugar recebe uma cópia
const poeMini = (host, c, o) => { if (o && o.solo) { const d = DOC.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); c = d; } host.replaceChildren(c); host.classList.add('ok'); };
function pedeMini(host, v, w, h, o) { const k = JSON.stringify([v, w, h, o]), c = mini.cache.get(k); if (c) { poeMini(host, c, o); host.classList.add('ok'); return; } mini.fila.push({ host, k, v, w, h, o }); }
function andaMini() {
  const t0 = performance.now(); while (mini.fila.length) { const q = mini.fila.shift(); if (q.host && !q.host.isConnected) continue; let c = mini.cache.get(q.k); if (!c) { try { c = Personagem.vivo(q.v, q.w, q.h, q.o); } catch (e) { console.error('miniatura', e); continue; } if (!c) continue; if (mini.cache.size > 420) mini.cache.delete(mini.cache.keys().next().value); mini.cache.set(q.k, c); } if (q.host) poeMini(q.host, c, q.o); if (performance.now() - t0 > 7) break; }
}
const escalaMini = () => Math.min(2, Math.max(1, Math.round((devicePixelRatio || 1) * 2) / 2));
function cartao(o) {                                                                   // { nome, sub, v, corte, w, h, sel, usa, mini }
  const e = el(`<button type="button" class="tt-cartao${o.larg ? ' ' + o.larg : ''}" aria-pressed="${!!o.sel}"><span class="fig" style="aspect-ratio:${o.w || 116}/${o.h || 124}"></span><span class="nome">${limpa(o.nome)}</span>${o.sub ? `<small>${limpa(o.sub)}</small>` : ''}</button>`); e.addEventListener('click', () => { clica(); o.usa(); }); const z = escalaMini(), w = Math.round((o.w || 116) * z), h = Math.round((o.h || 124) * z); if (o.v) pedeMini(e.firstChild, o.v, w, h, { corte: 'rosto', ...o.mini }); return e;
}
const secao = (t, cont, cls = '') => { const s = el(`<section class="tt-sec ${cls}"><h3>${t}</h3><div></div></section>`); s.lastElementChild.append(...[].concat(cont)); return s; };
function amostras(L, atual, usa, livre = true) {                                       // L: [{ nome, cor, cor2 }] ou números
  const d = el('<div class="tt-cores" role="group"></div>'); for (const q of L) { const c = typeof q === 'number' ? { cor: q } : q, b = el(`<button type="button" style="--a:${hex(c.cor)};--b:${hex(c.cor2 ?? c.cor)}" aria-pressed="${atual(c)}" ${c.nome ? `title="${c.nome}" aria-label="${c.nome}"` : `aria-label="Cor ${hex(c.cor)}"`}></button>`); b.onclick = () => { clica(); usa(c); }; d.append(b); }
  if (livre) { const l = el(`<label class="livre" title="Cor livre"><input type="color" aria-label="Escolher outra cor">${ic('mais')}</label>`); const i = l.querySelector('input'); i.addEventListener('input', () => usa({ cor: parseInt(i.value.slice(1), 16) }, true)); i.addEventListener('change', () => montaAba()); d.append(l); } return d;
}
const semAdorno = v => ({ ...v, extra: (v.extra || '').split('+').filter(k => !/chapeu|coroa|fones|tiara/.test(k)).join('+') || 'nenhum', armadura: {} });
const extrasDe = v => (v.extra && v.extra !== 'nenhum' ? v.extra.split('+') : []);
function muda(fn, mudo) { if (!mudo) { C.hist.push(JSON.stringify(C.v)); if (C.hist.length > 40) C.hist.shift(); } const v = clone(C.v); fn(v); C.v = v; aplicaVisual(!mudo); if (!mudo) montaAba(); }
// Em Cabelo e Rosto o elmo sai da frente, só na tela
const visualNaTela = () => (C.aba === 'cabelo' || C.aba === 'rosto') && C.passo === 'visual' && C.v.armadura && C.v.armadura.cabeca ? { ...C.v, armadura: { ...C.v.armadura, cabeca: undefined } } : C.v;
function aplicaVisual(brilha) { const h = C.heroi; if (h) { h.visual = visualNaTela(); if (brilha) { h.flash = .9; C.brilho = 1; C.giro = 0; C.parado = 0; } } const u = tc && tc.querySelector('.desfaz'); if (u) u.disabled = !C.hist.length; }
const CONTEUDO = {
  prontos: () => { const m = PRONTOS.find(p => JSON.stringify(p.visual) === JSON.stringify(C.v)); return [el(`<p class="hist">${m ? `<b>${m.nome}</b> ${m.hist}` : 'Escolha alguém para ser. Depois mude o que quiser.'}</p>`), secao('', PRONTOS.map(p => cartao({ nome: p.nome, v: p.visual, w: 148, h: 176, sel: m === p, mini: { corte: 'inteiro', pose: p.pose, yaw: .32, zoom: 1.06, maos: { D: p.arma }, guardada: p.pose === 'ajoelhada' || p.pose === 'bracos_cruzados' || p.pose === 'timida' }, usa: () => { C.pose = p.pose; C.arma = p.arma; C.exprFixa = false; poeEtiquetas(); muda(v => { for (const k in v) delete v[k]; Object.assign(v, clone(p.visual)); }); } })), 'g3')]; },
  corpo: () => { const O = Personagem.opcoes, v = C.v, alt = el(`<label class="tt-faixa"><span>Altura</span><input type="range" class="faixa" min="${O.alturas.min}" max="${O.alturas.max}" step=".01" value="${v.altura}"><b></b></label>`), i = alt.querySelector('input'), rot = () => { alt.querySelector('b').textContent = (+i.value).toFixed(2).replace('.', ',') + ' m'; i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min)); }; rot(); i.addEventListener('pointerdown', () => { C.hist.push(JSON.stringify(C.v)); }); i.addEventListener('input', () => { rot(); muda(q => { q.altura = +i.value; }, true); });
    return [secao('Silhueta', O.generos.map(g => cartao({ nome: g.nome, w: 176, h: 150, sel: v.genero === g.chave, v: { ...v, genero: g.chave, porte: g.chave === 'f' ? 'normal' : v.porte }, mini: { corte: 'inteiro', pose: 'confiante', yaw: .3, zoom: 1.7, dy: .34 }, usa: () => muda(q => { q.genero = g.chave; if (g.chave === 'f') q.porte = 'normal'; }) })), 'g2'),
      v.genero === 'm' ? secao('Porte', O.portes.map(g => cartao({ nome: g.nome, w: 176, h: 130, sel: (v.porte || 'normal') === g.chave, v: { ...v, porte: g.chave }, mini: { corte: 'inteiro', yaw: .1, zoom: 1.9, dy: .40 }, usa: () => muda(q => { q.porte = g.chave; }) })), 'g2') : '', secao('Altura', alt), secao('Pele', amostras(O.peles, c => c.cor === v.pele, (c, m) => muda(q => { q.pele = c.cor; }, m)))].filter(Boolean); },
  cabelo: () => { const O = Personagem.opcoes, v = C.v, b = semAdorno(v); return [secao('Cor', amostras(O.coresCabelo, c => c.cor === v.cabelo.cor && c.cor2 === v.cabelo.cor2, (c, m) => muda(q => { q.cabelo.cor = c.cor; if (!m) q.cabelo.cor2 = c.cor2; }, m))), secao('Pontas', amostras(TINTAS, c => c.cor === v.cabelo.cor2, (c, m) => muda(q => { q.cabelo.cor2 = c.cor; }, m))), secao('Penteado', O.penteados.map(p => cartao({ nome: p.nome, sel: v.cabelo.estilo === p.chave, v: { ...b, cabelo: { ...v.cabelo, estilo: p.chave } }, mini: { zoom: .66, yaw: .55, dy: .06 }, usa: () => muda(q => { q.cabelo.estilo = p.chave; }) })), 'g3')]; },
  rosto: () => { const O = Personagem.opcoes, v = C.v, b = semAdorno(v); return [secao('Cor dos olhos', amostras(O.coresOlhos, c => c.cor === v.olhos.cor, (c, m) => muda(q => { q.olhos.cor = c.cor; }, m))), secao('Olhar', O.olhos.map(p => cartao({ nome: p.nome, h: 100, sel: v.olhos.estilo === p.chave, v: { ...b, olhos: { ...v.olhos, estilo: p.chave } }, mini: { zoom: 1.5, yaw: .12, dy: -.035 }, usa: () => muda(q => { q.olhos.estilo = p.chave; }) })), 'g3')]; },
  roupa: () => { const O = Personagem.opcoes, v = C.v, NG = { comuns: 'Do dia a dia', reinos: 'Uniformes dos reinos', lendas: 'De quem virou lenda' }; return Object.keys(NG).map(g => secao(NG[g], O.roupas.filter(r => r.grupo === g).map(r => cartao({ nome: r.nome, h: 168, sel: v.roupa === r.chave && !(v.armadura && v.armadura.corpo), v: { ...v, roupa: r.chave, cores: r.cores.slice(), armadura: {}, extra: extrasDe(v).filter(k => !/chapeu/.test(k)).join('+') || 'nenhum' }, mini: { corte: 'inteiro', yaw: .3, zoom: 1.16, dy: -.03 }, usa: () => muda(q => { q.roupa = r.chave; q.cores = r.cores.slice(); q.armadura = { capa: q.armadura && q.armadura.capa || undefined }; }) })), 'g3')); },
  cores: () => { const O = Personagem.opcoes, v = C.v, n = ['Tecido principal', 'Tecido claro', 'Detalhes'], pal = O.paletas.map(p => { const b = el(`<button type="button" class="tt-trio" aria-pressed="${p.cores.every((c, i) => c === v.cores[i])}"><i style="background:${hex(p.cores[0])}"></i><i style="background:${hex(p.cores[1])}"></i><i style="background:${hex(p.cores[2])}"></i><span>${p.nome}</span></button>`); b.onclick = () => { clica(); muda(q => { q.cores = p.cores.slice(); }); }; return b; }); return [secao('Paletas', pal, 'g3'), ...n.map((t, i) => secao(t, amostras(TINTAS, c => c.cor === v.cores[i], (c, m) => muda(q => { q.cores[i] = c.cor; }, m))))]; },
  extras: () => { const O = Personagem.opcoes, v = C.v, tem = extrasDe(v), b = { ...v, armadura: { ...(v.armadura || {}), cabeca: undefined, capa: undefined } }; return [el('<p class="hist">Combine à vontade: um de cada tipo.</p>'), secao('', O.extras.map(x => cartao({ nome: x.nome, sel: x.chave === 'nenhum' ? !tem.length : tem.includes(x.chave), v: { ...b, extra: x.chave }, mini: /gato|raposa$/.test(x.chave) && !/mascara/.test(x.chave) ? { corte: 'inteiro', yaw: .9, zoom: 1.35, dy: .1 } : { corte: 'busto', yaw: .42, zoom: 1.05, dy: .05 }, usa: () => muda(q => { if (x.chave === 'nenhum') q.extra = 'nenhum'; else { let L = extrasDe(q); if (L.includes(x.chave)) L = L.filter(k => k !== x.chave); else { L = L.filter(k => GRUPO_EX[k] !== GRUPO_EX[x.chave]); L.push(x.chave); } q.extra = L.join('+') || 'nenhum'; } }) })), 'g3')]; },
  armaduras: () => { const v = C.v, A = v.armadura || {}, L = Object.keys(CONJUNTOS), NC = { couro: 'Couro', ferro: 'Ferro', mago: 'Aprendiz', ronin: 'Ronin', lume: 'Sylvaren', boreal: 'Boreal', vapor: 'Vapor', solar: 'Solar', umbral: 'Umbral', draconico: 'Dracônico', astral: 'Astral' }, cheio = k => A.corpo === k && A.botas === k;
    const pecas = [['cabeca', 'Elmo'], ['corpo', 'Peitoral'], ['botas', 'Botas']].map(([p, n]) => { const b = el(`<button type="button" class="tt-chip" aria-pressed="${!!A[p]}" ${A[p] ? '' : 'disabled'}>${n}</button>`); b.onclick = () => { clica(); muda(q => { q.armadura[p] = undefined; }); }; return b; });
    return [el('<p class="hist">Trajes são só aparência. A armadura que você equipar no jogo aparece por cima.</p>'), secao('Conjuntos', [cartao({ nome: 'Só a roupa', h: 168, sel: !A.corpo && !A.cabeca && !A.botas, v: { ...v, armadura: {} }, mini: { corte: 'inteiro', yaw: .3, zoom: 1.16, dy: -.03 }, usa: () => muda(q => { q.armadura = { capa: q.armadura && q.armadura.capa }; }) }), ...L.map(k => cartao({ nome: NC[k] || k, h: 168, sel: cheio(k), v: { ...v, armadura: { cabeca: k, corpo: k, botas: k } }, mini: { corte: 'inteiro', yaw: .3, zoom: 1.12, dy: -.03 }, usa: () => muda(q => { q.armadura = { cabeca: k, corpo: k, botas: k, capa: q.armadura && q.armadura.capa }; }) }))], 'g3'), secao('Peças em uso (toque para tirar)', pecas, 'fila'),
      secao('Capas', [{ chave: undefined, nome: 'Sem capa' }, ...Personagem.opcoes.capas].map(c => cartao({ nome: c.nome, h: 150, sel: A.capa === c.chave, v: { ...v, armadura: { ...A, cabeca: undefined, capa: c.chave } }, mini: { corte: 'inteiro', yaw: PI - .5, zoom: 1.12 }, usa: () => muda(q => { q.armadura = { ...(q.armadura || {}), capa: c.chave }; C.costas = c.chave ? 2.6 : 0; }) })), 'g3')]; },
};
function montaAba() { if (!tc || C.passo !== 'visual') return; const c = tc.querySelector('.conteudo'), y = C.abaFeita === C.aba ? c.scrollTop : 0, f = DOC.activeElement && c.contains(DOC.activeElement) ? [...c.querySelectorAll('button,input')].indexOf(DOC.activeElement) : -1; C.abaFeita = C.aba; mini.fila.length = 0; c.replaceChildren(...CONTEUDO[C.aba]()); c.scrollTop = y; if (f >= 0) foca([...c.querySelectorAll('button,input')][f]); for (const b of tc.querySelectorAll('.tt-abas button')) b.setAttribute('aria-selected', b.dataset.k === C.aba); }
function poeEtiquetas() { if (!tc) return; const p = Personagem.poses[C.pose], e = EXPRS.find(q => q[0] === exprAtual()); tc.querySelector('[data-p=pose] b').textContent = p ? p.nome : 'Livre'; tc.querySelector('[data-p=expr] b').textContent = e ? e[1] : 'Calma'; }
const exprAtual = () => C.exprFixa ? C.expr : (Personagem.poses[C.pose] && Personagem.poses[C.pose].expr) || 'neutro';
function sorteia() { const r = Math.random, d = l => l[r() * l.length | 0], O = Personagem.opcoes, v = Personagem.sorteia(r, { reino: d(Object.keys(REINOS)) }); v.cabelo.estilo = d(O.penteados.filter(p => p.chave !== 'careca' || r() < .2)).chave; if (r() < .55) { const q = d(O.roupas); v.roupa = q.chave; v.cores = r() < .5 ? q.cores.slice() : d(O.paletas).cores.slice(); } if (r() < .3) { const c = d(O.coresCabelo); v.cabelo.cor = c.cor; v.cabelo.cor2 = c.cor2; } v.olhos = { estilo: d(O.olhos).chave, cor: d(O.coresOlhos).cor }; const ex = []; if (r() < .55) ex.push(d(O.extras.slice(1)).chave); v.extra = ex.filter(k => !/barba/.test(k) || v.genero === 'm').join('+') || 'nenhum'; if (r() < .28) v.armadura = { capa: d(O.capas).chave }; delete v.idoso; v.altura = Math.max(1.5, v.altura); C.pose = d(Object.keys(Personagem.poses)); C.exprFixa = false; poeEtiquetas(); muda(q => { for (const k in q) delete q[k]; Object.assign(q, v); }); }

// ---- montagem do palco e da tela ----
function abreCriador(arg) {
  const de = arg.de || 'titulo'; Object.assign(C, { on: true, de, passo: 'visual', aba: C.aba || 'prontos', v: clone(visualSalvo() || PRONTOS[0].visual), nome: nomeSalvo(), hist: [], giro: 0, vg: 0, parado: 0, zoom: 1, cam: null, exprFixa: false, brilho: 0, costas: 0, abaFeita: null }); if (!visualSalvo()) { C.pose = PRONTOS[0].pose; C.arma = PRONTOS[0].arma; } else if (de !== 'nova') { const p = PRONTOS.find(q => JSON.stringify(q.visual) === JSON.stringify(C.v)), it = de === 'pausa' && G.player.item && ITEMS[G.player.item.id]; C.arma = it && it.tipo === 'arma' ? it.key : p ? p.arma : armaDoTitulo(); if (p) C.pose = p.pose; } if (de === 'nova') C.semente = '';
  const P = Cenas.palco; P.externo = true; P.on = true; P.modo = 0; P.k = 0; P.luz = Cenas.luzes.criador || Cenas.luzes.limiar; P.par = [-.62, 0, 0, 1]; const c = G.state === 'titulo' ? G.centro : [G.player.x, 0, G.player.z]; P.cx = Math.round(c[0]); P.cz = Math.round(c[2]); Cenas.limpa(); Cenas.objeto('cena_limiar', ...Cenas.no(0, 0, 0), 0, { traco: .55, anima: Cenas.animaLimiar });
  C.heroi = Cenas.gente(C.v, ...Cenas.no(0, .008, 0), PI, { anim: { mov: 'parado' } }); suavizaPose(C.heroi); P.enfeita = () => enfeitaCriador(); criaTela(); mostraPasso('visual');
}
function fechaCriador() { if (!C.on) return; C.on = false; mini.fila.length = 0; if (tc) { tc.remove(); tc = null; } Cenas.limpa(); const P = Cenas.palco; P.on = false; P.externo = G.state === 'titulo'; P.luz = null; C.heroi = null; }
// Troca de pose sem salto: mistura a pose antiga com a nova por um instante
function suavizaPose(h) { h.ajusta = p => { const t = Cenas.relogio, k0 = C.pose + '|' + (h.anim.acao || '') + '|' + (h.maos.D || ''); if (h.kp !== k0) { if (h.uR) { h.sR = h.uR.slice(); h.sD = h.uD.slice(); h.tk = t; } h.kp = k0; } if (h.sR) { const k = sv((t - h.tk) / .42); if (k >= 1) h.sR = null; else { for (let i = 0; i < p.R.length; i++) { p.R[i] = h.sR[i] + (p.R[i] - h.sR[i]) * k; p.D[i] = h.sD[i] + (p.D[i] - h.sD[i]) * k; } } } if (!h.uR || h.uR.length !== p.R.length) { h.uR = p.R.slice(); h.uD = p.D.slice(); } else { h.uR.set(p.R); h.uD.set(p.D); } }; }
function enfeitaCriador() {
  const K = classes()[C.classe], cor = C.passo === 'visual' ? [.5, .85, 1] : corRGB(K.cor); C.corA = C.corA ? C.corA.map((v, i) => v + (cor[i] - v) * .06) : cor; Cenas.limiar(C.corA, C.passo === 'jornada' ? 1.8 : C.passo === 'bencao' ? 1.35 : 1); const b = C.brilho; if (b > 0) { const c = C.corA; for (let i = 0; i < 26; i++) { const a = i * 2.4 + b * 2, r = .35 + (1 - b) * (1 + i % 4 * .25), y = (i * .618 % 1) * 1.9 + (1 - b) * .5; Cenas.ponto(Cenas.no(cos(a) * r, y, sen(a) * r), .10 + .16 * (i % 3) * b, 'estrela', [c[0] * 1.4 + .3, c[1] * 1.4 + .3, c[2] * 1.4 + .3, b], a); } Cenas.roda(Cenas.no(0, .04, 0), .5 + (1 - b) * 2.2, 'onda', [c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, b], 0); }
}
const corRGB = h => { const c = parseInt(String(h).slice(1), 16); return [16, 8, 0].map(s => ((c >> s & 255) / 255) ** 1.5); };
const SO = b => `<i class="ctl-so">${Controle.svg(b)}</i>`;
function criaTela() {
  if (tc) tc.remove(); tc = el(`<section id="tc" class="tt" aria-label="Criador de personagem"><div class="area" aria-hidden="true"></div>
    <ol class="passos" ${C.de === 'nova' ? '' : 'hidden'}><li data-q="visual">Aparência</li><li data-q="bencao">Bênção</li><li data-q="jornada">Jornada</li></ol>
    <div class="painel lado" data-q="visual"><div class="tt-abas" role="tablist" aria-orientation="vertical">${ABAS.map(([k, n]) => `<button type="button" role="tab" data-k="${k}">${ic(k)}<span>${n}</span></button>`).join('')}</div><div class="conteudo rola"></div></div>
    <div class="base" data-q="visual"><label class="nome"><span class="so-leitor">Nome</span><input type="text" class="campo" maxlength="16" placeholder="Seu nome" autocomplete="off" spellcheck="false"></label>${[['pose', 'Pose'], ['expr', 'Expressão']].map(([k, n]) => `<div class="tt-gira" data-p="${k}"><button type="button" data-d="-1" aria-label="${n} anterior">${ic('volta')}</button><span><small>${n}</small><b></b></span><button type="button" data-d="1" aria-label="Próxima ${n.toLowerCase()}">${ic('volta', 'inv')}</button></div>`).join('')}</div>
    <div class="acoes" data-q="visual"><button type="button" class="botao peq desfaz" disabled>${ic('desfaz')}<span>Desfazer</span>${SO('X')}</button><button type="button" class="botao peq sorte">${ic('dado')}<span>Surpresa</span>${SO('Y')}</button></div>
    <div class="bencao" data-q="bencao"></div><div class="jornada" data-q="jornada"></div><footer class="pe"><button type="button" class="botao fantasma volta">${ic('volta')}<span>Voltar</span>${SO('volta')}</button><button type="button" class="botao pri segue"></button></footer></section>`, telas());
  const q = s => tc.querySelector(s); q('.nome input').value = C.nome; q('.nome input').addEventListener('input', e => { C.nome = e.target.value.trim(); }); q('.nome input').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); });
  for (const b of tc.querySelectorAll('.tt-abas button')) b.onclick = () => { passa_(); C.aba = b.dataset.k; C.zoom = 1; C.giro = 0; C.parado = 0; aplicaVisual(); montaAba(); }; q('.desfaz').onclick = () => { if (!C.hist.length) return; clica(); C.v = JSON.parse(C.hist.pop()); aplicaVisual(true); montaAba(); }; q('.sorte').onclick = () => { clica(); sorteia(); };
  for (const g of tc.querySelectorAll('.tt-gira')) g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; passa_(); const d = +b.dataset.d; if (g.dataset.p === 'pose') { const L = Object.keys(Personagem.poses); C.pose = L[(L.indexOf(C.pose) + d + L.length) % L.length]; } else { const i = EXPRS.findIndex(x => x[0] === exprAtual()); C.expr = EXPRS[(i + d + EXPRS.length) % EXPRS.length][0]; C.exprFixa = true; } poeEtiquetas(); });
  q('.volta').onclick = voltaPasso; q('.segue').onclick = seguePasso; const a = q('.area'); let ult = null; a.addEventListener('pointerdown', e => { ult = e.clientX; a.setPointerCapture(e.pointerId); C.arrasta = true; }); a.addEventListener('pointermove', e => { if (ult === null) return; const d = e.clientX - ult; ult = e.clientX; C.giro += d * .011; C.vg = d * .011 * 60; C.parado = 0; }); for (const v of ['pointerup', 'pointercancel']) a.addEventListener(v, () => { ult = null; C.arrasta = false; }); tc.addEventListener('wheel', e => { if (e.target.closest('.rola')) return; C.zoom = cl(C.zoom * (e.deltaY > 0 ? .92 : 1.09), .8, 2.2); }, { passive: true });
}
function mostraPasso(p) {
  C.passo = p; tc.dataset.passo = p; for (const e of tc.querySelectorAll('[data-q]')) if (e.tagName !== 'LI') e.hidden = e.dataset.q !== p; else e.className = e.dataset.q === p ? 'atual' : ['visual', 'bencao', 'jornada'].indexOf(e.dataset.q) < ['visual', 'bencao', 'jornada'].indexOf(p) ? 'feito' : '';
  tc.querySelector('.segue').classList.remove('perigo'); tc.querySelector('.segue').textContent = p === 'jornada' ? 'Começar a jornada' : C.de !== 'nova' ? 'Pronto' : p === 'visual' ? 'Escolher a bênção' : 'Aceitar bênção'; tc.querySelector('.segue').insertAdjacentHTML('beforeend', SO('ST')); const h = C.heroi; h.anim.acao = undefined; C.giro = 0; C.zoom = 1; if (C.lobo) { C.lobo.fora = true; C.lobo = null; } h.visual = visualNaTela(); if (p === 'visual') { h.maos = {}; montaAba(); poeEtiquetas(); } else if (p === 'bencao') montaBencao(); else montaJornada();
}
function guardaVisual() { store.set(VIS, C.v); store.set(NOME, C.nome || ''); const P = G.player; P.visual = clone(C.v); if (C.nome) P.nome = C.nome; if (G.state === 'titulo' && C.de !== 'nova') { const s = Saves.le(); if (s && s.P) { s.P.visual = P.visual; if (C.nome && s.sis && s.sis.rpg) s.sis.rpg.nome = C.nome; if (Saves.muda(s)) G.salvo = s; } } Bus.emit('visual', P.visual); }
function seguePasso() { if (pv) return; clica(); if (C.passo === 'visual') { if (C.de === 'nova') { if (!C.nome) { C.nome = 'Viajante'; tc.querySelector('.nome input').value = C.nome; } mostraPasso('bencao'); } else { guardaVisual(); saiCriador(); } } else if (C.passo === 'bencao') mostraPasso('jornada'); else if (!Saves.livre()) { som('ui_alerta', { v: .6 }); const a = tc.querySelector('.perde'); if (a) { a.classList.remove('treme'); void a.offsetWidth; a.classList.add('treme'); } } else { som('ui_grande', { v: 1 }); G.tranca(); const s = C.semente.trim(); comeca({ visual: C.v, nome: C.nome, classe: C.classe, modo: C.modo, semente: sementeDe(s) }); } }
function voltaPasso() { if (pv) return; clica(); if (C.passo === 'jornada') mostraPasso('bencao'); else if (C.passo === 'bencao') mostraPasso('visual'); else saiCriador(); }
const sementeDe = s => !s ? (C.sorteada = C.sorteada || (Math.random() * 1e9 | 0)) : /^\d{1,9}$/.test(s) ? +s : strSeed(s) >>> 0 & 0x3fffffff;
function saiCriador() { const pausa = C.de === 'pausa'; tc.style.pointerEvents = 'none'; passaVeu(() => { G.fechaTela(); fechaCriador(); if (!pausa) vaiVista(Math.max(0, T.i)); }, { ate: pausa ? () => true : vistaPronta, fim: () => G.abre(pausa ? 'pausa' : 'titulo') }); }
Reg.tela.criador = {
  // controle: o manche direito gira e aproxima; X desfaz, Y sorteia, os gatilhos trocam a pose, Start segue
  controle(k, dt) { if (!C.on || !tc) return 0; if (Math.abs(k.rx) > .06) { C.giro += k.rx * 3.4 * dt; C.vg = 0; C.parado = 0; } if (Math.abs(k.ry) > .2) C.zoom = cl(C.zoom * Math.exp(-k.ry * 1.3 * dt), .8, 2.2); return 2; },
  botao(b) {
    if (!C.on || !tc) return true; if (b === 'ST') { seguePasso(); return true; } if (C.passo !== 'visual') return false;
    const s = { X: '.desfaz', Y: '.sorte', LT: '.tt-gira[data-p=pose] [data-d="-1"]', RT: '.tt-gira[data-p=pose] [data-d="1"]', R3: '.tt-gira[data-p=expr] [data-d="1"]' }[b], q = s && tc.querySelector(s); if (!q) return false; if (!q.disabled) q.click(); return true;
  },
  abre(g, arg) { const o = arg || { de: G.state === 'titulo' ? 'titulo' : 'pausa' }; if (tt) tt.classList.remove('on'); if (!passaVeu(() => abreCriador(o), {})) abreCriador(o); }, fecha() { if (C.on && !pv) fechaCriador(); }, tecla(g, k, e) { if (!C.on || !tc) return true; if (k === 'Escape') { voltaPasso(); return true; } if (k !== 'KeyE' && aciona(tc, k, e)) return true; if (C.passo === 'visual' && k.startsWith('Arrow') && !(DOC.activeElement && DOC.activeElement.type === 'range')) { const L = [...tc.querySelectorAll('.conteudo button, .conteudo input')], a = DOC.activeElement, r = a && a.getBoundingClientRect(); if (!L.includes(a)) { foca(L[0]); return true; } let m = null, bd = 1e9; for (const b of L) { if (b === a) continue; const q = b.getBoundingClientRect(), x = q.left + q.width / 2 - r.left - r.width / 2, y = q.top + q.height / 2 - r.top - r.height / 2, s = k === 'ArrowRight' ? x > 4 && Math.abs(y) < r.height * .6 : k === 'ArrowLeft' ? x < -4 && Math.abs(y) < r.height * .6 : k === 'ArrowDown' ? y > 4 : y < -4, d = Math.abs(x) * (k === 'ArrowDown' || k === 'ArrowUp' ? 2 : 1) + Math.abs(y) * (k === 'ArrowDown' || k === 'ArrowUp' ? 1 : 3); if (s && d < bd) { bd = d; m = b; } } if (m) m.focus(); e.preventDefault(); } return true; } };
// ---- câmera do criador ----
function camCriador(dt) {
  const ret = innerHeight > innerWidth, e = Personagem.escala(C.v || {}), Q = QUADRO[C.passo === 'visual' ? C.aba : C.passo], alvo = { y: Q[0] * e, h: Q[1] * e / C.zoom, hx: .3, hy: 0, a: C.passo === 'jornada' ? 1 : 0 };
  if (tc) { const l = C.passo === 'visual' ? tc.querySelector('.lado') : C.passo === 'bencao' ? tc.querySelector('.bencao .lista') : tc.querySelector('.jornada > div'), r = l && l.getBoundingClientRect(); if (r && r.width) { if (ret) { alvo.hx = 0; const c = (r.top + (C.passo === 'visual' ? 60 : 40)) / 2; alvo.hy = 1 - c / innerHeight * 2; alvo.h *= innerHeight / Math.max(120, r.top - 60) * .98; } else { const R2 = C.passo === 'bencao' ? tc.querySelector('.bencao .ficha').getBoundingClientRect().left : innerWidth; alvo.hx = (r.right + R2) / innerWidth - 1; } } }
  const c = C.cam || (C.cam = { ...alvo }), k = 1 - Math.exp(-dt * 6); for (const n in alvo) c[n] += (alvo[n] - c[n]) * k; const fov = 30, m = Math.tan(fov * PI / 360), D = c.h / 2 / m, h = C.heroi, w = larguraMeia(fov);
  C.parado += dt; if (!C.arrasta) { C.giro += C.vg * dt; C.vg *= Math.exp(-dt * 4); } const rosto = C.passo === 'visual' && (C.aba === 'rosto' || C.aba === 'cabelo' || C.aba === 'extras'); C.costas = Math.max(0, C.costas - dt); let base = C.passo === 'bencao' ? { lamina: .5, arcano: .95, pacto: .4, engenho: .85, vento: .8 }[C.classe] : C.passo === 'jornada' ? PI : rosto ? .28 + .34 * sen(Cenas.relogio * .5) : .30 + .12 * sen(Cenas.relogio * .4); if (C.costas > 0) base = PI * .82; if (C.parado > 7 && !rosto && C.passo === 'visual') C.giro += dt * .22 * sv((C.parado - 7) / 2); else if (C.parado > 5) C.giro = angDif(C.giro, 0) * Math.exp(-dt * 1.5);
  C.base = C.base === undefined ? base : C.base + angDif(base, C.base) * (1 - Math.exp(-dt * 5)); if (h) h.yaw = PI + C.base + C.giro; const y = c.y + D * .035, cam = Cenas.no(0, y + (1 - c.a) * .04, D), yaw = Math.atan(c.hx * w), pitch = -.035 - Math.atan(c.hy * m); return { cam, yaw, pitch, roll: 0, fov, foco: { d: D, f: rosto ? .9 : .45 } };
}
function andaCriador(dt) {
  const h = C.heroi; if (!h) return; C.brilho = Math.max(0, C.brilho - dt * 1.5); h.flash = Math.max(0, (h.flash || 0) - dt * 2.6); const a = h.anim; a.expr = C.passo === 'visual' ? exprAtual() : undefined; if (C.passo === 'visual') { a.menu = C.pose; a.acao = undefined; a.vy = -.6 + .4 * sen(Cenas.relogio * .7); const p = Personagem.poses[C.pose]; h.maos = p && p.maos && C.arma ? { D: C.arma } : {}; } else if (C.passo === 'bencao') andaBencao(dt); else { a.menu = undefined; a.acao = undefined; a.vy = -2.4 - 1.2 * sen(Cenas.relogio * .6); h.guardada = true; } if (C.passo !== 'jornada') h.guardada = false; Cenas.anda(dt);
}

// ============================== bênção: a classe, mostrada ao vivo ==============================
// roteiro: [ação, duração]; o efeito sai quando k passa de .42
const RITO = {
  lamina: { maos: { D: 'espada_ferro', E: 'escudo' }, seq: [['golpe1', .52], ['golpe2', .52], ['golpe3', .85], [null, .9], ['bloqueia', 1.2], [null, 1.1]] }, arcano: { maos: { D: 'cajado_aprendiz' }, seq: [['conjura', 1.5], [null, 1.6]] },
  pacto: { maos: { D: 'grimorio_pactos' }, seq: [['invoca', 1.8], [null, 2.6]] }, engenho: { maos: { D: 'pistola_vapor' }, seq: [['golpe1', .5], ['golpe1', .5], ['golpe1', .5], [null, 1.8]] }, vento: { maos: { D: 'arco_madeira' }, seq: [['arco', 1.1], ['arco', 1.1], [null, 1.5]] },
};
const BARRAS = [['vida', 'Resistência'], ['dano', 'Dano'], ['magia', 'Magia'], ['agil', 'Agilidade']];
function montaBencao() {
  const d = tc.querySelector('.bencao'), K = classes(); d.innerHTML = `<div class="lista" role="radiogroup" aria-label="Bênçãos">${ORDEM.map(k => `<button type="button" role="radio" data-k="${k}" style="--cor:${K[k].cor}"><i>${ic(k)}</i><span><b>${K[k].nome}</b><small>${K[k].estilo}</small></span></button>`).join('')}</div><div class="painel ficha"></div>`;
  d.querySelector('.lista').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.k !== C.classe) { clica(); poeClasse(b.dataset.k); } }; poeClasse(C.classe);
}
function poeClasse(k) {
  C.classe = k; const K = classes()[k], d = tc.querySelector('.bencao'), arma = K.arma, it = Reg.item[arma]; for (const b of d.querySelectorAll('.lista button')) b.setAttribute('aria-checked', b.dataset.k === k); let img = ''; try { img = typeof Armas !== 'undefined' && Armas.icone ? Armas.icone(arma, 160) : Icons.get(ID[arma]); } catch (e) {}
  const f = d.querySelector('.ficha'); f.style.setProperty('--cor', K.cor); f.innerHTML = `<div class="surge"><small class="ti">${K.titulo}</small><h2>${K.nome}</h2><p class="lema">“${K.lema}”</p><p class="desc">${K.desc}</p>${BARRAS.map(([b, n]) => `<div class="med"><span>${n}</span><i aria-label="${K.barras[b]} de 5">${[1, 2, 3, 4, 5].map(i => `<u class="${i <= K.barras[b] ? 'on' : ''}" style="--i:${i}"></u>`).join('')}</i></div>`).join('')}<div class="arma">${img ? `<img src="${img}" alt="">` : ''}<span><small>Começa com</small><b>${it ? it.name : ''}</b></span></div></div>`;
  C.rito = { i: 0, t: -.35, fez: false }; const h = C.heroi; h.maos = { ...RITO[k].maos }; if (RITO[k].maos.D !== arma && Reg.item[arma]) h.maos.D = arma; h.flash = .7; C.brilho = 1; if (C.lobo) { C.lobo.fora = true; C.lobo = null; } som('conjura', { v: .5 });
}
function andaBencao(dt) {
  const r = C.rito, h = C.heroi, a = h.anim, S = RITO[C.classe].seq; if (!r) return; a.menu = undefined; a.mov = 'parado'; r.t += dt; const q = S[r.i % S.length]; if (r.t >= q[1]) { r.i++; r.t = 0; r.fez = false; } const [ac, dur] = S[r.i % S.length], k = cl(r.t / dur, 0, 1); a.acao = r.t < 0 || !ac ? undefined : ac; a.k = k; if (ac && k > .42 && !r.fez && r.t > 0) { r.fez = true; efeitoClasse(ac, r); }
  const e = C.lobo; if (e) { e.anda = (e.anda || 0) + dt; e.y = Cenas.no(0, 0, 0)[1]; e.yaw = h.yaw - .15; }
}
function efeitoClasse(ac, r) {
  if (typeof Fx === 'undefined') return; const h = C.heroi, y = h.yaw, f = [-sen(y), -cos(y)], K = corRGB(classes()[C.classe].cor), p = [h.x + f[0] * .7, h.y + 1.15, h.z + f[1] * .7], longe = [h.x + f[0] * 5, h.y + 1.3, h.z + f[1] * 5];
  if (C.classe === 'lamina') { if (ac === 'bloqueia') { Fx.solta('bloqueio', ...p, { esc: 1 }); som('bloqueio', { v: .5 }); } else { Fx.corte(h.x, h.y + 1.1, h.z, { yaw: y, giro: [.5, -.5, 1.35][r.i % 6] || 0, raio: 1.55, larg: .6, sentido: r.i % 2 ? -1 : 1, cor: K, dur: .26 }); if (ac === 'golpe3') Fx.solta('faisca', ...p, { n: 1.5, cor: K }); som('golpe', { v: .5 }); } }
  else if (C.classe === 'arcano') { Fx.circulo(p[0], p[1] + .15, p[2], { tipo: 'arcano', raio: .72, cor: K, dur: 1.3, normal: [f[0], .05, f[1]] }); [['fogo', -.5], ['gelo', 0], ['raio', .5]].forEach(([n, l], i) => setTimeout(() => { if (C.on && C.passo === 'bencao') Fx.solta(n, p[0] + cos(y) * l + f[0] * .5, p[1] + .5 + (i === 1 ? .25 : 0), p[2] - sen(y) * l + f[1] * .5, { n: .6, esc: .34 }); }, i * 130)); som('magia', { v: .5 }); }
  else if (C.classe === 'pacto') { const l = [cos(y), -sen(y)], q = [h.x + l[0] * .95 - f[0] * .25, h.y, h.z + l[1] * .95 - f[1] * .25]; Fx.circulo(q[0], q[1] + .03, q[2], { tipo: 'invoca', raio: .85, cor: K, dur: 1.8, normal: [0, 1, 0] }); Fx.coluna(...q, { raio: .45, alt: 2.6, cor: K, dur: 1 }); if (C.lobo) C.lobo.fora = true; if (Reg.bicho.lobo_lunar) C.lobo = Cenas.bicho('lobo_lunar', ...q, y, { escala: .5, est: 'parado' }); som('invoca', { v: .5 }); }
  else if (C.classe === 'engenho') { Fx.solta('faisca', ...p, { n: 1, cor: K }); Fx.solta('vapor', p[0], p[1] + .1, p[2], { n: .4, esc: .28 }); Fx.feixe(...p, ...longe, { cor: K, larg: .05, dur: .14 }); som('tiro', { v: .4 }); }
  else { Fx.feixe(...p, ...longe, { cor: K, larg: .06, dur: .3 }); Fx.solta('vento', ...p, { n: 1, esc: .8, dir: [f[0], 0, f[1]] }); som('flecha', { v: .5 }); }
}

// ============================== jornada: modo, semente e mapa do mundo que vai nascer ==============================
const MODOS = [['aventura', 'Aventura', 'História, missões, monstros e a escolha final. Quem cai, levanta na última cama.', 'livro'], ['criativo', 'Criativo', 'Controle total: voe, pegue qualquer item, crie criaturas e guardiões, viaje para onde quiser e mude as regras.', 'cubo']];
function montaJornada() {
  const d = tc.querySelector('.jornada'); d.innerHTML = `<div class="painel"><h2 class="titulo-tela">Como vai ser?</h2><div class="modos" role="radiogroup" aria-label="Modo">${MODOS.map(([k, n, t, i]) => `<button type="button" role="radio" data-k="${k}" aria-checked="${C.modo === k}">${ic(i)}<span><b>${n}</b><small>${t}</small></span></button>`).join('')}</div>
    <div class="mundo"><canvas width="220" height="220" aria-label="Mapa do mundo sorteado"></canvas><div><label><span>Semente <small>(opcional)</small></span><input type="text" class="campo" maxlength="24" placeholder="Sorteada" autocomplete="off" spellcheck="false"></label><p class="sub">A mesma semente sempre faz o mesmo mundo. Vale número, palavra ou o nome de alguém.</p><button type="button" class="botao peq">${ic('dado')}<span>Outro mundo</span></button></div></div>${!Saves.livre() ? `<p class="perde"><b>As ${Saves.MAX} vagas estão ocupadas.</b> Volte ao menu e apague uma em Jornadas.</p>` : Saves.le() ? '<p class="sub">As jornadas que você já tem continuam salvas.</p>' : ''}</div>`;
  d.querySelector('.modos').onclick = e => { const b = e.target.closest('button'); if (!b) return; clica(); C.modo = b.dataset.k; for (const q of d.querySelectorAll('.modos button')) q.setAttribute('aria-checked', q === b); }; const i = d.querySelector('input'); i.value = C.semente; i.addEventListener('input', () => { C.semente = i.value; clearTimeout(C.tm); C.tm = setTimeout(novoMapa, 350); }); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') i.blur(); });
  d.querySelector('.botao').onclick = () => { clica(); C.semente = ''; i.value = ''; C.sorteada = Math.random() * 1e9 | 0; novoMapa(); }; novoMapa();
}
function novoMapa() { const c = tc && tc.querySelector('.jornada canvas'); if (!c) return; const s = sementeDe(C.semente.trim()); C.mapa = { c, g: c.getContext('2d'), gen: new Gen(s, 0), s, y: 0, o: null, L: null, I: null }; C.mapa.I = C.mapa.g.createImageData(220, 220); }
// O mapa se pinta em faixas, alguns milissegundos por quadro
function andaMapa() {
  const m = C.mapa; if (!m || m.y >= 220) return; const N = 220, E = 3500 / N, t = performance.now(), o = m.o || (m.o = m.gen.newCol()), I = m.I.data; m.L = m.L || new Float32Array(N); while (m.y < N && performance.now() - t < 6) { let ha = 0; for (let x = 0; x < N; x++) { const X = (x - N / 2) * E, Z = (m.y - N / 2) * E; m.gen.longe(X, Z, o); const h = o.h + (o.copa || 0) * .4, i = (m.y * N + x) * 4, l = o.agua ? 1 : cl(1 + (h - ha) * .035 + (h - (m.y ? m.L[x] : h)) * .035, .62, 1.35), r = Math.hypot(x - N / 2, m.y - N / 2) / (N / 2); ha = h; m.L[x] = h; I[i] = o.r * l; I[i + 1] = o.g * l; I[i + 2] = o.b * l * 1.02; I[i + 3] = 255 * cl((1 - r) * 14, 0, 1); } m.y++; }
  m.g.putImageData(m.I, 0, 0); if (m.y >= N) { const g = m.g; g.textAlign = 'center'; for (const L of Atlas.lugares(m.s, 0)) { if (!L.reino) continue; const x = L.x / E + N / 2, y = L.z / E + N / 2, a = L.key === 'alvorada'; g.save(); g.translate(x, y); g.rotate(PI / 4); g.fillStyle = '#10163c'; g.fillRect(-5, -5, 10, 10); g.fillStyle = hex(REINOS[L.reino].cor); g.fillRect(-3.4, -3.4, 6.8, 6.8); g.restore(); g.font = `800 ${a ? 11 : 9.5}px "M PLUS Rounded 1c",sans-serif`; g.lineWidth = 3; g.strokeStyle = '#10163ce0'; g.strokeText(L.nome, x, y - 8); g.fillStyle = '#fff'; g.fillText(L.nome, x, y - 8); } }
}

// ============================== pausa ==============================
let pa = null;
const ondeEsta = () => { const P = G.player, L = Atlas.lugares(G.world.seed, G.dim).find(l => Math.hypot(l.x - P.x, l.z - P.z) < l.r + 8); return L ? L.nome : G.dim === 0 && G.bio !== undefined && BIOMAS[G.bio] ? BIOMAS[G.bio].nome : DIMS[G.dim].nome; };
Reg.tela.pausa = {
  abre() {
    const P = G.player, K = classes()[P.classe], h = Math.floor(G.time * 24), m = Math.floor(G.time * 1440 % 60); let q = null; try { q = typeof Historia !== 'undefined' && Historia.rastreada && Historia.rastreada(); } catch (e) {} const ouro = P.moedas || 0;
    pa = el(`<section class="tt pausa fundo-tela" aria-label="Pausa"><nav class="lado"><h2>Pausa</h2>${[['volta', 'Continuar'], ...(G.modo === 'criativo' ? [['criativo', 'Painel do criativo']] : []), ['juntos', 'Jogar junto'], ['criador', 'Personagem'], ['ajustes', 'Ajustes'], ['como', 'Como jogar'], ['salva', 'Salvar agora'], ['titulo', 'Salvar e sair']].map(([k, n], i) => `<button type="button" data-k="${k}" style="--i:${i}"><i></i><span>${n}</span></button>`).join('')}</nav>
      <aside class="painel cartaz"><div class="foto"><canvas width="10" height="10"></canvas></div><h3>${limpa(P.nome || 'Viajante')}</h3><p class="cls" style="--cor:${K ? K.cor : '#f3cf7a'}">${K ? ic(P.classe) + K.nome + ' · ' : ''}Nível ${P.nivel || 1}</p>
      <dl><div><dt>Lugar</dt><dd>${limpa(ondeEsta())}</dd></div><div><dt>Dia ${G.dias + 1}</dt><dd>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}</dd></div><div><dt>Tempo de jogo</dt><dd>${tempoJogo(sis.horas)}</dd></div><div><dt>Áureos</dt><dd>${ouro.toLocaleString('pt-BR')}</dd></div></dl>${q ? `<div class="mis"><small>${limpa(q.nome || 'Missão')}</small><p>${limpa(q.texto || '')}</p></div>` : ''}</aside></section>`, telas());
    pa.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (!b || pv) return; clica(); const k = b.dataset.k; if (k === 'volta') G.fecha(); else if (k === 'criador') G.abre('criador', { de: 'pausa' }); else if (k === 'salva') { const ok = G.salva(); b.querySelector('span').textContent = ok ? 'Jornada salva' : 'Não deu para salvar'; b.classList.toggle('feito', ok); setTimeout(() => { if (b.isConnected) { b.querySelector('span').textContent = 'Salvar agora'; b.classList.remove('feito'); } }, 1800); } else if (k === 'titulo') { b.disabled = true; passaVeu(() => G.paraTitulo(), { corta: () => T.on }); } else G.abre(k, 'pausa'); };
    for (const b of pa.querySelectorAll('nav button')) { b.addEventListener('pointerenter', () => foca(b)); b.addEventListener('focus', passa_); } foca(pa.querySelector('nav button')); this.t = 9;
  },
  fecha() { if (pa) pa.remove(); pa = null; },
  tecla(g, k, e) { if (k === 'Escape' || k === 'KeyP') { if (!pv) G.fecha(); return true; } if (aciona(pa, k, e)) return true; if (navega(pa && pa.querySelector('nav'), k)) { e.preventDefault(); return true; } return false; },
  // retrato vivo, uns 12 quadros por segundo
  anda(dt) { if (!pa) return; this.t += dt; if (this.t < .085) return; this.t = 0; const f = pa.querySelector('.foto'), r = f.getBoundingClientRect(); if (r.width < 40) return; const z = Math.min(1.5, devicePixelRatio || 1), P = G.player, it = P.item && P.item.id >= 256 ? ITEMS[P.item.id].key : null; const c = Personagem.vivo(Personagem.visualJogador(P), Math.round(r.width * z), Math.round(r.height * z), { corte: 'inteiro', t: Cenas.relogio, yaw: .45 + .25 * sen(Cenas.relogio * .4), pisca: true, maos: it ? { D: it } : {}, guardada: false, est: this.est || (this.est = {}) }); if (c) f.replaceChildren(c); },
};
// Volta para a tela de onde esta foi aberta
const voltaTela = de => { G.fechaTela(); if (de) G.abre(de); else if (G.state === 'titulo') G.abre('titulo'); else G.fecha(); };

// ============================== jornadas salvas ==============================
let js = null;
// Passa a usar outra jornada no menu inicial. O mundo dela só carrega em Continuar, Abrir sala ou Entrar
function trocaJornada(id) {
  const s = Saves.le(id); if (!s) return false; Saves.usa(id); G.salvo = s; G.fresco = false; T.trocou = true; T.guarda = null;
  const P = G.player, r = s.sis && s.sis.rpg || {}; P.visual = s.P && s.P.visual ? clone(s.P.visual) : P.visual; P.nome = r.nome || 'Viajante'; P.nivel = s.P && s.P.nivel || 1; if (r.classe) P.classe = r.classe; store.set(VIS, P.visual); store.set(NOME, P.nome); if (T.on && !C.on) vaiVista(Math.max(0, T.i)); return true;
}
Reg.tela.jornadas = {
  abre(g, o) {
    o = o || {}; this.de = o.de || ''; this.apaga = 0; if (g.state !== 'titulo') { g.tela = null; return; }
    js = el(`<section class="tt jornadas fundo-tela" aria-label="Jornadas"><div class="painel"><h2 class="titulo-tela">Jornadas</h2><p class="nota" role="status"></p><ul class="conteudo rola"></ul><footer><button type="button" class="botao fantasma volta">Voltar</button>${this.de === 'juntos' ? '' : `<span class="dir"><button type="button" class="botao traz">Trazer jornada</button><button type="button" class="botao nova">${ic('mais')}<span>Nova jornada</span></button></span>`}</footer></div></section>`, telas());
    js.querySelector('.volta').onclick = () => { clica(); this.volta(); }; const n = js.querySelector('.nova'); if (n) n.onclick = () => { if (!Saves.livre()) { this.diz(this.cheio()); som('ui_alerta', { v: .6 }); return; } clica(); G.fechaTela(); G.abre('criador', { de: 'nova' }); };
    js.querySelector('ul').onclick = e => { const b = e.target.closest('button'); if (b && !pv) this.faz(b.dataset.f, +b.closest('li').dataset.id); }; this.monta(); this.diz(o.cheio ? this.cheio() : ''); const tz = js.querySelector('.traz'); if (tz) tz.onclick = () => { clica(); this.traz(); }; foca(js.querySelector('li button') || js.querySelector('.traz') || js.querySelector('footer button'));
  },
  // Levar e trazer: a jornada inteira vira um texto, copiado aqui e colado no outro aparelho ou no outro endereço do jogo
  async leva(id) {
    let t = ''; try { t = await Saves.texto(id); } catch (e) { console.warn('levar', e); } if (!js) return; if (!t) { som('ui_alerta', { v: .6 }); this.diz('Não consegui ler essa jornada.'); return; }
    let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = DOC.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; DOC.body.append(a); a.select(); try { ok = DOC.execCommand('copy'); } catch (x) { /* sem cópia */ } a.remove(); }
    if (!js) return; if (ok) this.diz('Jornada copiada. Agora abra o jogo no outro lugar, vá em Jornadas, aperte Trazer jornada e cole. Não copie outra coisa antes.'); else this.painel('Este navegador não deixou copiar sozinho. Selecione tudo e copie.', t);
  },
  traz() { this.painel('Cole aqui a jornada que você copiou em Levar.', ''); },
  painel(rot, txt) {
    const v = js.querySelector('.caixa'); if (v) v.remove(); const c = el(`<div class="caixa" role="dialog" aria-label="Trazer jornada"><label><span>${rot}</span><textarea class="campo" rows="4" spellcheck="false" autocomplete="off"></textarea></label><div class="ac"><button type="button" class="botao fantasma nao">${txt ? 'Fechar' : 'Cancelar'}</button>${txt ? '' : '<button type="button" class="botao pri sim">Trazer</button>'}</div></div>`), a = c.querySelector('textarea'); js.querySelector('.nota').after(c); a.value = txt; a.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') a.blur(); }); a.focus(); if (txt) a.select();
    c.querySelector('.nao').onclick = () => { clica(); c.remove(); foca(js.querySelector('footer button')); };
    const s = c.querySelector('.sim'), vai = async () => { if (this.lendo) return; this.lendo = true; let r; try { r = await Saves.recebe(a.value); } catch (e) { r = 0; } this.lendo = false; if (!js) return; if (typeof r !== 'number' || !r) { som('ui_alerta', { v: .6 }); this.diz(r === 'cheio' ? this.cheio() : r === 'espaco' ? Saves.falha() : 'Isso não é uma jornada deste jogo, ou o texto veio cortado. Copie de novo em Levar.'); return; } clica(); c.remove(); trocaJornada(r); this.monta([r, 'joga']); this.diz('Jornada trazida. Ela já está em uso.'); };
    if (s) { s.onclick = vai; a.addEventListener('paste', () => setTimeout(() => { if (a.value.startsWith('ISEKAI1:')) vai(); }, 30)); }
  },
  cheio: () => `As ${Saves.MAX} vagas estão ocupadas. Apague uma jornada para começar outra.`,
  diz(t) { const n = js.querySelector('.nota'), L = Saves.lista().length; n.classList.toggle('alerta', !!t); n.textContent = t || !L && 'Nenhuma jornada neste aparelho ainda. ' + (Conta.pode && !Conta.dentro ? 'Se você já joga em outro lugar, entre com o Google nos dois, ou aperte Levar lá e Trazer jornada aqui.' : 'Se você já joga em outro lugar, aperte Levar lá e Trazer jornada aqui.') || `${L === 1 ? 'Uma jornada salva' : L + ' jornadas salvas'} neste aparelho, de ${Saves.MAX} possíveis.${Saves.tamanho() > 4e6 ? ' O espaço está quase no fim.' : ''}`; },
  volta() { const d = this.de; G.fechaTela(); G.abre(d === 'juntos' || d === 'ajustes' ? d : 'titulo'); },
  monta(foco) {
    const u = js.querySelector('ul'), y = u.scrollTop, z = escalaMini(), usar = this.de === 'juntos';
    u.replaceChildren(...Saves.lista().map(({ id, s }) => {
      const p = partes(s), a = id === Saves.id, v = s.P && s.P.visual, L = [p.nivel, p.classe, p.modo].filter(Boolean).join(' · '), M = [p.onde, p.dia, p.horas].filter(Boolean).join(' · ');
      const e = el(`<li data-id="${id}" class="${a ? 'atual' : ''}"><span class="fig"></span><div class="txt"><b>${limpa(p.nome)}</b>${a ? '<em>Em uso</em>' : ''}${Saves.copiada(id) ? '<em class="cp">Cópia</em>' : ''}${Conta.dentro ? Conta.naConta(id) && !Conta.atrasada(id) ? '<em class="ct">Na conta</em>' : '<em class="cp">Só neste aparelho</em>' : ''}<p>${limpa(L)}</p><small>${limpa(M)}${p.quando ? `<span>Jogada ${p.quando}</span>` : ''}</small></div><div class="ac">${this.apaga === id ? `<p>Apagar? Não tem volta.</p><button type="button" class="botao peq perigo" data-f="sim">Apagar</button><button type="button" class="botao peq fantasma" data-f="nao">Cancelar</button>` : `<button type="button" class="botao peq pri" data-f="joga">${usar ? 'Usar esta' : 'Jogar'}</button><button type="button" class="botao peq" data-f="copia">Duplicar</button><button type="button" class="botao peq" data-f="leva">Levar</button><button type="button" class="botao peq fantasma" data-f="apaga">Apagar</button>`}</div></li>`);
      pedeMini(e.querySelector('.fig'), Personagem.visualJogador({ visual: v && v.cabelo ? v : null, equip: s.P && s.P.equip }), Math.round(96 * z), Math.round(96 * z), { corte: 'busto', solo: 1 }); return e;
    })); u.scrollTop = y; if (foco) { const b = u.querySelector(`[data-id="${foco[0]}"] [data-f=${foco[1]}]`) || u.querySelector('li button') || js.querySelector('footer button'); foca(b); if (b) b.scrollIntoView({ block: 'nearest' }); }
  },
  faz(f, id) {
    if (f === 'joga') { clica(); if (this.de === 'juntos') { trocaJornada(id); this.volta(); return; } if (id !== Saves.id || !G.salvo) trocaJornada(id); continua(); }
    else if (f === 'leva') { clica(); this.leva(id); }
    else if (f === 'copia') { const n = Saves.copia(id); if (n) clica(); else som('ui_alerta', { v: .6 }); this.diz(n ? '' : Saves.livre() ? 'Não há espaço neste navegador para mais uma cópia.' : this.cheio()); this.monta([n || id, 'copia']); }
    else if (f === 'apaga') { som('ui_alerta', { v: .6 }); this.apaga = id; this.monta([id, 'nao']); } else if (f === 'nao') { clica(); this.apaga = 0; this.monta([id, 'apaga']); }
    else if (f === 'sim') {
      clica(); this.apaga = 0; const era = id === Saves.id; Saves.apaga(id); if (era && !trocaJornada(Saves.id)) { G.salvo = null; G.fresco = false; T.trocou = true; }
      if (!Saves.lista().length) { this.de = ''; this.volta(); return; } this.monta([Saves.id, 'joga']); this.diz('');
    }
  },
  fecha() { if (js) js.remove(); js = null; if (!C.on) mini.fila.length = 0; },
  tecla(g, k, e) { if (k === 'Escape') { const cx = js && js.querySelector('.caixa'); if (cx) cx.remove(); else if (this.apaga) this.faz('nao', this.apaga); else this.volta(); return true; } if (aciona(js, k, e)) return true; if (/^Arrow(Left|Right)$/.test(k)) k = k === 'ArrowLeft' ? 'ArrowUp' : 'ArrowDown'; if (e && k.startsWith('Arrow')) e.preventDefault(); return navega(js, k) || true; },
};

// ============================== conta ==============================
let ct = null, ctP = null, ctSolta = null, ctCerto = 0;
const botaoT = (t, cls, f, k) => { const b = el(`<button type="button" class="botao ${cls}"${k ? ` data-k="${k}"` : ''}></button>`); b.textContent = t; b.onclick = () => { clica(); f(b); }; return b; };
Reg.tela.conta = {
  abre(g) {
    if (g.state !== 'titulo' || !Conta.pode) { g.tela = null; g.abre('titulo'); return; } ct = el('<section class="tt conta fundo-tela" aria-label="Conta"><div class="painel"><h2 class="titulo-tela">Conta</h2><div class="conteudo"></div><footer></footer></div></section>', telas()); ct.querySelector('footer').append(botaoT('Voltar', 'fantasma', () => this.volta(), 'volta'));
    ctCerto = 0; if (!ctP) Conta.comeca().then(p => { ctP = p; this.pinta(); }); ctSolta = Conta.ouve(() => this.pinta()); this.pinta(); if (Conta.dentro) Conta.acerta(); foca(ct.querySelector('.conteudo button') || ct.querySelector('footer button'));
  },
  pinta() {
    if (!ct) return; const c = ct.querySelector('.conteudo'), era = c.contains(DOC.activeElement) || DOC.activeElement === DOC.body ? DOC.activeElement.dataset && DOC.activeElement.dataset.k || '' : null; c.replaceChildren(); const P = (t, cls) => { const p = el(`<p class="${cls || ''}"></p>`); p.textContent = t; c.append(p); return p; }, A = (...b) => { const d = el('<div class="ac"></div>'); d.append(...b); c.append(d); };
    if (Conta.esperando && ctP) {
      P('Abri a página de entrada no seu navegador. Confira se lá aparece este mesmo código e entre com o Google.'); const d = el('<div class="cod"><small>Código</small><strong></strong></div>'); d.querySelector('strong').textContent = ctP.codigo.split('').join(' '); c.append(d); P('Depois é só voltar para cá.', 'fraco').setAttribute('role', 'status'); A(botaoT('Abrir a página de novo', '', () => Conta.abre(ctP), 'denovo'), botaoT('Cancelar', 'fantasma', () => { ctP = null; Conta.comeca().then(p => { ctP = p; this.pinta(); }); Conta.cancela(); }, 'cancela'));
    } else if (!Conta.dentro) {
      if (Conta.recado) P(Conta.recado, 'nota').setAttribute('role', 'status'); P('Entre com a sua conta Google para continuar as mesmas jornadas no PC, no celular e no navegador.'); P('O jogo guarda só o seu primeiro nome, o número da conta e as jornadas. Nada de e-mail ou senha. Sem conta, o jogo funciona igual, e as jornadas ficam só neste aparelho.', 'fraco'); const b = botaoT('Entrar com Google', 'pri', () => { if (ctP) Conta.abre(ctP); }, 'entra'); b.disabled = !ctP; A(b);
    } else {
      const n = Saves.lista().filter(q => Conta.naConta(q.id)).length, e = Conta.estado; const h = el('<p class="quem"></p>'); h.textContent = Conta.nome; c.append(h);
      P(e === 'acertando' ? 'Conferindo as jornadas…' : e === 'rede' ? 'Sem ligação com o servidor. As jornadas estão salvas neste aparelho e sobem quando a internet voltar.' : `${n === 1 ? 'Uma jornada guardada' : n + ' jornadas guardadas'} na conta.${Conta.ult ? ` Conferido ${quando(Conta.ult)}.` : ''}`).setAttribute('role', 'status'); if (Conta.recado) P(Conta.recado, 'nota');
      P('A jornada sobe sozinha enquanto você joga e quando você volta ao menu.', 'fraco'); if (ctCerto) { P(`Apagar a conta e as jornadas guardadas nela? Não tem volta. O que está neste aparelho continua aqui.`, 'nota'); A(botaoT('Apagar a conta', 'perigo', () => { ctCerto = 0; ctP = null; Conta.comeca().then(p => { ctP = p; this.pinta(); }); Conta.some(); }, 'sim'), botaoT('Cancelar', 'fantasma', () => { ctCerto = 0; this.pinta(); }, 'nao')); }
      else { const g = botaoT('Conferir agora', '', () => { Conta.recado = ''; Conta.acerta(); }, 'agora'); g.disabled = e === 'acertando'; A(g, botaoT('Sair da conta', 'fantasma', () => { ctP = null; Conta.comeca().then(p => { ctP = p; this.pinta(); }); Conta.sai(); }, 'sai'), botaoT('Apagar a conta', 'fantasma', () => { ctCerto = 1; this.pinta(); }, 'apaga')); }
    }
    if (era !== null) foca((era && c.querySelector(`[data-k="${era}"]:not([disabled])`)) || c.querySelector('button:not([disabled])') || ct.querySelector('footer button'));
  },
  volta() { G.fechaTela(); G.abre('titulo'); }, fecha() { if (ctSolta) ctSolta(); ctSolta = null; if (ct) ct.remove(); ct = null; if (!Conta.dentro) Conta.recado = ''; },
  tecla(g, k, e) { if (k === 'Escape') { if (ctCerto) { ctCerto = 0; this.pinta(); } else this.volta(); return true; } if (aciona(ct, k, e)) return true; if (/^Arrow(Left|Right)$/.test(k)) k = k === 'ArrowLeft' ? 'ArrowUp' : 'ArrowDown'; if (e && k.startsWith('Arrow')) e.preventDefault(); return navega(ct, k) || true; },
};

// ============================== ajustes ==============================
const LBRB = '<i class="ctl-so ctl-lr"></i>', poeLR = r => { const q = r && r.querySelector('.ctl-lr'); if (q) q.innerHTML = Controle.glifos('LB RB'); };
let aj = null; const AJ0 = [['video', 'Imagem', 'video'], ['camera', 'Câmera', 'olho'], ['som', 'Som', 'som'], ['controle', 'Controle', 'jogo'], ['jogo', 'Jogo', 'cubo']], abasAj = () => Criativo.on ? [['criativo', 'Criativo', 'dado'], ...AJ0] : AJ0; let ajAba = 'video';
const QUALI = [['batata', 'Batata', 'Para celular fraco e PC bem antigo'], ['baixa', 'Leve', 'Para notebook sem placa de vídeo'], ['media', 'Média', 'Sombras longas e reflexos na água'], ['alta', 'Alta', 'Relva cheia, raios de sol, horizonte longo'], ['ultra', 'Ultra', 'Tudo ligado e resolução extra']];
const linha = (t, d, c) => { const e = el(`<div class="tt-linha"><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span></div>`); e.append(c); return e; };
const faixa = (k, a, b, p, fmt) => { const e = el(`<div class="tt-faixa"><input type="range" class="faixa" min="${a}" max="${b}" step="${p}" value="${G.opt[k]}"><b></b></div>`), i = e.firstChild, m = () => { i.style.setProperty('--v', (i.value - a) / (b - a)); e.lastChild.textContent = fmt(+i.value); }; m(); i.addEventListener('input', () => { G.opt[k] = +i.value; m(); G.aplica(k); }); i.addEventListener('change', () => { if (k === 'som' || k === 'voz') clica(); }); return e; };
const chave = (k, inv) => { const e = el(`<button type="button" class="chave" role="switch" aria-checked="${!!G.opt[k] !== !!inv}"></button>`); e.onclick = () => { G.opt[k] = !G.opt[k]; e.setAttribute('aria-checked', !!G.opt[k] !== !!inv); G.aplica(k); clica(); }; return e; };
const escolha = (k, L) => { const e = el(`<div class="tt-esc" role="radiogroup">${L.map(([v, n]) => `<button type="button" role="radio" class="tt-chip" data-v="${v}" aria-checked="${String(G.opt[k]) === String(v)}">${n}</button>`).join('')}</div>`); e.onclick = q => { const b = q.target.closest('button'); if (!b) return; clica(); const v = L.find(l => String(l[0]) === b.dataset.v)[0]; G.opt[k] = v; if (k === 'cam') G.cam3 = v; G.aplica(k); for (const o of e.children) o.setAttribute('aria-checked', o === b); }; return e; };
const pct = v => v + '%';
const AJC = {
  // as regras do criativo valem para este mundo; a lista mora em js/criativo.js
  criativo: () => Criativo.REGRAS.map(r => { const q = r.min === undefined ? Telas.criativo.chave(Criativo.op[r.k], v => Criativo.poe(r.k, v), r.nome) : Telas.criativo.regua(r.min, r.max, r.passo, Criativo.op[r.k], r.fmt, v => Criativo.poe(r.k, v), r.nome); if (r.min !== undefined) q.classList.add('tt-faixa'); return linha(r.nome, r.desc, q); }),
  video: () => {
    const q = el(`<div class="quali" role="radiogroup" aria-label="Qualidade">${QUALI.map(([k, n, d]) => `<button type="button" role="radio" data-k="${k}"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`), nota = el('<p class="tt-nota" role="status"></p>'), L = [];
    const mostra = () => { const m = Graf.mexido(), n = QUALI.find(x => x[0] === G.opt.qual) || QUALI[3]; for (const o of q.children) o.setAttribute('aria-checked', !m && o.dataset.k === n[0]); nota.textContent = m ? `Personalizado a partir de ${n[1]}. Escolher um nível desfaz os ajustes de detalhe.` : 'O nível escolhe tudo de uma vez. Cada ajuste abaixo pode ser trocado sozinho.'; for (const f of L) f(); };
    q.onclick = e => { const b = e.target.closest('button'); if (!b) return; clica(); Graf.nivel(b.dataset.k); mostra(); };
    const muda = (k, v) => { Graf.poe(k, v); mostra(); };
    const linhaG = o => {
      let c, poe; if (o.L) { c = el(`<div class="tt-esc" role="radiogroup" aria-label="${o.n}">${o.L.map(([v, n]) => `<button type="button" role="radio" class="tt-chip" data-v="${v}">${n}</button>`).join('')}</div>`); c.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; clica(); muda(o.k, b.dataset.v); }; poe = (v, no) => { for (const b of c.children) { b.setAttribute('aria-checked', b.dataset.v === v); b.disabled = no; } }; }
      else if (o.min !== undefined) { c = el(`<div class="tt-faixa"><input type="range" class="faixa" min="${o.min}" max="${o.max}" step="${o.passo}" aria-label="${o.n}"><b></b></div>`); const i = c.firstChild, m = v => { i.style.setProperty('--v', (v - o.min) / (o.max - o.min)); c.lastChild.textContent = o.fmt(+v); }; i.addEventListener('input', () => m(+i.value)); i.addEventListener('change', () => muda(o.k, +(+i.value).toFixed(3))); poe = (v, no) => { if (+i.value !== v) i.value = v; m(v); i.disabled = no; }; }
      else { c = el(`<button type="button" class="chave" role="switch" aria-label="${o.n}"></button>`); c.onclick = () => { clica(); muda(o.k, !Graf.v(o.k)); }; poe = (v, no) => { c.setAttribute('aria-checked', v && !no); c.disabled = no; }; }
      const e = linha(o.n, ' ', c), s = e.querySelector('small'); if (o.L && o.L.length > 4) e.classList.add('larga'); L.push(() => { const no = !!(o.some && o.some()), d = no ? typeof o.porque === 'function' ? o.porque() : o.porque : typeof o.d === 'function' ? o.d() : o.d; if (s.textContent !== d) s.textContent = d; s.hidden = !d; e.classList.toggle('presa', no); poe(Graf.v(o.k), no); }); return e; };
    const d = el('<div class="desemp"><canvas width="260" height="56"></canvas><dl></dl></div>'); aj.desemp = { g: d.querySelector('canvas').getContext('2d'), dl: d.querySelector('dl'), L: [], t: 0 };
    const R_ = [q, nota, linha('Desempenho agora', 'Se cair abaixo de 40, desça o nível ou a resolução', d), linha('Campo de visão', 'Mais largo mostra mais e deforma as bordas', faixa('fov', 55, 95, 1, v => v + '°')), linha('Mostrar quadros por segundo', '', chave('fps'))]; for (const [t, O] of Graf.OPC) R_.push(el(`<h3 class="tt-gr">${t}</h3>`), ...O.map(linhaG)); mostra(); return R_; },
  camera: () => [linha('Posição', Controle.txt('V troca durante o jogo'), escolha('cam', [[1, 'Atrás'], [2, 'De frente'], [0, 'Primeira pessoa']])), linha('Sensibilidade do olhar', '', faixa('sens', 20, 250, 5, pct)), linha('Inverter o eixo vertical', 'Empurrar o mouse olha para baixo', chave('inv')), linha('Tremor da tela', 'Impactos, explosões e pousos pesados', chave('tremor'))],
  controle: () => Controle.ajustes({ linha, faixa, chave, escolha, el, monta: () => { if (aj && ajAba === 'controle') montaAjustes(); } }),
  som: () => [linha('Efeitos', '', faixa('som', 0, 100, 5, pct)), linha('Música', '', faixa('mus', 0, 100, 5, pct)), linha('Vozes', 'O balbucio das conversas', faixa('voz', 0, 100, 5, pct))],
  jogo: () => { const L = [linha('Números de dano', 'Quanto cada golpe tirou', chave('numeros'))]; if (G.opt.autosalto !== undefined) L.push(linha('Subir degraus sozinho', '', chave('autosalto'))); if (G.opt.escalaHud !== undefined) L.push(linha('Tamanho da interface', '', faixa('escalaHud', 80, 130, 5, pct))); if (G.state === 'titulo' && G.temSalvo()) { const b = el('<button type="button" class="botao peq">Ver jornadas</button>'); b.onclick = () => { clica(); G.fechaTela(); G.abre('jornadas', { de: 'ajustes' }); }; L.push(linha('Jornadas salvas', 'Trocar, copiar ou apagar', b)); } return L; },
};
function montaAjustes() { if (!abasAj().some(q => q[0] === ajAba)) ajAba = 'video'; poeLR(aj); for (const b of aj.querySelectorAll('.aba')) b.setAttribute('aria-selected', b.dataset.k === ajAba); aj.desemp = null;
  // a mesma aba refeita guarda a altura da lista e o botão em foco; aba nova começa do alto
  const c = aj.querySelector('.conteudo'), Q = 'button,input', mesma = aj.aba === ajAba, y = mesma ? c.scrollTop : 0, f = mesma && c.contains(DOC.activeElement) ? [...c.querySelectorAll(Q)].indexOf(DOC.activeElement) : -1; aj.aba = ajAba;
  c.replaceChildren(...AJC[ajAba]()); c.scrollTop = y; const n = f < 0 ? null : c.querySelectorAll(Q)[f]; if (n) n.focus({ preventScroll: true }); }
Reg.tela.ajustes = {
  abre(g, de) { this.de = de || (G.state === 'titulo' ? 'titulo' : 'pausa'); aj = el(`<section class="tt ajustes fundo-tela" aria-label="Ajustes"><div class="painel"><h2 class="titulo-tela">Ajustes</h2><div class="abas" role="tablist">${abasAj().map(([k, n, i]) => `<button type="button" class="aba" role="tab" data-k="${k}">${ic(i)}<span>${n}</span></button>`).join('')}${LBRB}</div><div class="conteudo rola"></div><footer><button type="button" class="botao fantasma padrao">Restaurar padrão</button><button type="button" class="botao pri ok">Pronto</button></footer></div></section>`, telas());
    aj.querySelector('.abas').onclick = e => { const b = e.target.closest('button'); if (b) { passa_(); ajAba = b.dataset.k; montaAjustes(); } }; aj.querySelector('.ok').onclick = () => { clica(); voltaTela(this.de); }; aj.querySelector('.padrao').onclick = () => { clica(); Graf.padrao(); if (ajAba === 'criativo') { for (const k in Criativo.PADRAO) Criativo.poe(k, Criativo.PADRAO[k]); montaAjustes(); return; } Object.assign(G.opt, { qual: touch() ? 'baixa' : 'alta', sens: 100, fov: 70, som: 80, mus: 60, voz: 70, inv: false, fps: false, cam: 1, tremor: true, numeros: true, autosalto: true, ...Controle.padrao(), ...(G.opt.escalaHud !== undefined ? { escalaHud: 100 } : {}) }); G.cam3 = 1; G.aplica(); montaAjustes(); }; montaAjustes(); foca(aj.querySelector('.aba')); },
  modo() { if (aj) montaAjustes(); },
  // Controle: para cima e para baixo vai de linha em linha, sem pular a chave que fica no canto
  direcao(dx, dy) {
    const a = DOC.activeElement, C = aj && aj.querySelector('.conteudo'); if (!C || !a || !C.contains(a)) return false; if (dx) { const g = a.closest('.tt-esc'), k = g && [...g.children], b = k && k[k.indexOf(a) + dx]; if (b) b.focus({ focusVisible: true, preventScroll: true }); return !!g; } const q = 'button:not([disabled]),input:not([disabled])', L = [...C.children].filter(r => r.matches('.tt-linha,.quali') && r.querySelector(q)), i = L.findIndex(r => r.contains(a)), n = i < 0 ? null : L[i + dy]; if (!n) return false;
    const b = n.querySelector('[aria-checked=true]:not([disabled])') || n.querySelector(q); b.focus({ focusVisible: true, preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); return true;
  },
  fecha() { if (aj) aj.remove(); aj = null; }, tecla(g, k, e) { if (k === 'Escape') { voltaTela(this.de); return true; } if (aciona(aj, k, e)) return true; if (/^Arrow(Up|Down)$/.test(k) && !(DOC.activeElement && DOC.activeElement.type === 'range' && false)) { e.preventDefault(); return navega(aj, k); } return false; },
  anda(dt) { const d = aj && aj.desemp; if (!d || dt <= 0) return; d.L.push(dt * 1000); if (d.L.length > 130) d.L.shift(); d.t += dt; if (d.t < .2) return; d.t = 0; const g = d.g; g.clearRect(0, 0, 260, 56); for (const [ms, c] of [[16.7, '#7fe6ff66'], [33.3, '#f3cf7a66']]) { g.fillStyle = c; g.fillRect(0, 56 - ms * 1.3, 260, 1); } g.fillStyle = '#7fe6ff'; d.L.forEach((v, i) => { g.fillStyle = v > 34 ? '#ff7d7d' : v > 20 ? '#f3cf7a' : '#7fe6ff'; const h = Math.min(56, v * 1.3); g.fillRect(i * 2, 56 - h, 1.6, h); }); const m = d.L.reduce((a, b) => a + b, 0) / d.L.length; d.dl.innerHTML = `<div><dt>Quadros/s</dt><dd>${Math.round(1000 / m)}</dd></div><div><dt>Triângulos</dt><dd>${(R.stats.tri / 1e6).toFixed(1).replace('.', ',')} mi</dd></div><div><dt>Resolução</dt><dd>${R.w} × ${R.h}</dd></div>`; },
};

// ============================== como jogar ==============================
let cj = null, cjAba = 'mover'; const K_ = t => `<kbd class="tecla">${t}</kbd>`;
const COMO = {
  mover: ['Andar', [['W A S D', 'andar'], ['Mouse', 'olhar em volta'], ['Espaço', 'pular; segurar no ar abre o planador'], ['Shift', 'correr, gasta vigor'], ['C', 'agachar, mergulhar, descer'], ['B', 'chamar montaria ou veículo'], ['V', 'trocar a câmera']], ['Manche', 'andar'], 'Cair de alto machuca. Cair na água, não.'],
  lutar: ['Lutar', [['Clique', 'golpear; em sequência vira combo'], ['Segurar', 'golpe carregado'], ['Direito', 'bloquear; no instante exato, apara'], ['Q', 'esquivar sem levar dano'], ['T', 'travar a mira em alguém'], ['R F Z X', 'magias'], ['G', 'golpe supremo']], null, 'O chão se pinta antes de todo golpe grande. Saia da tinta.'],
  construir: ['Construir', [['U', 'no criativo: itens, criaturas, viagens e regras'], ['1 a 9', 'escolher o que está na mão'], ['Clique', 'minerar com ferramenta ou bloco na mão'], ['Direito', 'colocar bloco, usar, comer'], ['Tab', 'mochila e fabricação'], ['H', 'esconder a interface']], null, 'Bancada, forno e bigorna perto de você liberam mais receitas.'],
  viver: ['Conhecer', [['E', 'conversar, abrir, atravessar'], ['J', 'diário de missões'], ['M', 'mapa e viagem rápida'], ['K', 'constelação de habilidades'], ['N', 'companheiros'], ['Enter', 'recado, jogando junto'], ['Esc', 'pausa; o jogo também salva sozinho']], null, 'Durma em qualquer cama para passar a noite e marcar seu ponto de volta.'],
};
const TOQUE = [['Lado esquerdo', 'manche para andar; empurre até o fim para correr'], ['Lado direito', 'arraste para olhar'], ['Botão grande', 'golpear ou minerar; segure para carregar'], ['Botões em arco', 'pulo, esquiva e magias'], ['Balão', 'conversar, abrir e atravessar']];
function montaComo() { poeLR(cj); const [t, L, , d] = COMO[cjAba], ctl = Controle.como(cjAba), toq = !ctl && cjAba === 'mover' && touch(); for (const b of cj.querySelectorAll('.aba')) b.setAttribute('aria-selected', b.dataset.k === cjAba); const M = ctl || (toq ? TOQUE : L); cj.querySelector('.conteudo').innerHTML = `<dl class="surge">${M.map(([k, x]) => `<div><dt>${ctl ? k : toq ? `<b>${k}</b>` : k.split(' ').length > 1 && k !== '1 a 9' ? k.split(' ').map(K_).join('') : K_(k)}</dt><dd>${x}</dd></div>`).join('')}</dl><p class="pipdiz"><img alt="" src="${pipFoto()}"><span>${d}</span></p>`; }
let pipU = ''; function pipFoto() { if (pipU) return pipU; try { const m = R.malha('pip'), p = new Pose(m); p.zera(); const e = { ph: 1, vx: 0, vz: 0, vy: 0, yaw: 0, est: 'parado', expr: 'feliz' }; Reg.bicho.pip.anima(e, p, 2.2, G); p.monta(0, -.27, -1.32, PI + .35); pipU = R.retrato([{ malha: m, mats: p.mats }], 128, 128, { fov: .46 }).toDataURL(); } catch (e) { pipU = 'data:,'; } return pipU; }
Reg.tela.como = {
  abre(g, de) { this.de = de || (G.state === 'titulo' ? 'titulo' : 'pausa'); cj = el(`<section class="tt como fundo-tela" aria-label="Como jogar"><div class="painel"><h2 class="titulo-tela">Como jogar</h2><div class="abas" role="tablist">${Object.keys(COMO).map(k => `<button type="button" class="aba" role="tab" data-k="${k}">${COMO[k][0]}</button>`).join('')}${LBRB}</div><div class="conteudo rola"></div><footer><button type="button" class="botao pri ok">Entendi</button></footer></div></section>`, telas()); cj.querySelector('.abas').onclick = e => { const b = e.target.closest('button'); if (b) { passa_(); cjAba = b.dataset.k; montaComo(); } }; cj.querySelector('.ok').onclick = () => { clica(); voltaTela(this.de); }; montaComo(); foca(cj.querySelector('.aba')); },
  modo() { if (cj) montaComo(); },
  fecha() { if (cj) cj.remove(); cj = null; }, tecla(g, k, e) { if (k === 'Escape') { voltaTela(this.de); return true; } if (aciona(cj, k, e)) return true; if (k === 'ArrowRight' || k === 'ArrowLeft') { const L = Object.keys(COMO); cjAba = L[(L.indexOf(cjAba) + (k === 'ArrowRight' ? 1 : -1) + L.length) % L.length]; passa_(); montaComo(); e.preventDefault(); return true; } return false; },
};
Reg.tela.creditos = { abre(g) { const de = G.state; G.tela = null; if (!Cenas.ativa) Cenas.toca('creditos', { depois: () => { if (de === 'titulo') entra(true); else G.joga(); } }); }, fecha() {} };

// ============================== derrota ==============================
let fi = null;
const CAUSA = { queda: 'A gravidade de Auren é igual à de casa. Uma pena.', afogamento: 'Pip jura que avisou sobre a parte de respirar.', lava: 'Estava quente. Bem quente.', vazio: 'Você olhou para o vazio, e ele puxou assunto.' };
const CONSELHO = ['Coma alguma coisa antes de lutar. Vale para a vida.', 'Troque de alvo com T quando cercarem você.', 'Poções funcionam melhor antes da hora do aperto.', 'Suba de nível nos arredores de Alvorada e volte com raiva.', 'Q na hora certa atravessa quase tudo.'];
Reg.tela.fim = {
  abre(g, q) {
    const de = q && q.de, quem = de && de !== G.player && (de.nome || de.def && de.def.nome), t = q && CAUSA[q.tipo] || (quem ? `Quem fez isso: ${quem}. Pip anotou o nome.` : 'O Véu treme, mas não solta a sua mão.'); this.pode = performance.now() + 1500;
    fi = el(`<section class="tt fim" aria-label="Derrota"><div class="miolo"><h2>O Véu segura você</h2><i class="traco"></i><p>${limpa(t)}</p><p class="cons">${Controle.txt(CONSELHO[Math.random() * CONSELHO.length | 0])}</p><div class="bts"><button type="button" class="botao pri" data-k="volta">Levantar</button><button type="button" class="botao fantasma" data-k="titulo">Voltar ao título</button></div></div></section>`, telas()); som('derrota', { v: .8 });
    fi.onclick = e => { const b = e.target.closest('button'); if (!b || pv) return; clica(); b.dataset.k === 'volta' ? this.levanta() : passaVeu(() => { G.respawn(); G.paraTitulo(); }, { corta: () => T.on }); }; setTimeout(() => fi && foca(fi.querySelector('button')), 1500);
  },
  levanta() { if (pv || performance.now() < this.pode) return; G.tranca(); passaVeu(() => { G.fechaTela(); G.respawn(); G.ready = false; G.vai('cena'); }, { ate: () => G.ready, min: .5, fim: () => G.joga() }); },
  fecha() { if (fi) fi.remove(); fi = null; }, tecla(g, k) { if (['Enter', 'Space', 'KeyE'].includes(k)) { if (!(DOC.activeElement && DOC.activeElement.dataset.k === 'titulo' && k !== 'KeyE')) this.levanta(); else return false; } return true; },
};

// ============================== contador de quadros e sistema ==============================
let fpsE = null, fpsT = 0; function andaFps(dt) { const q = G.opt.fps && G.state !== 'titulo'; if (!q) { if (fpsE) { fpsE.remove(); fpsE = null; } return; } if (!fpsE) fpsE = el('<output id="tt-fps" class="tt"></output>', DOC.body); fpsT += dt; if (fpsT > .4) { fpsT = 0; fpsE.textContent = (G.fps || 0) + ' q/s' + (R.fgOn ? `, ${Math.round((G.fps || 0) / 2)} desenhados` : ''); } }
const sis = { nome: 'titulo', ordem: 2, horas: 0,
  inicia(g) { G = g; R = g.R; if (G.opt.autosalto === undefined) G.opt.autosalto = true; Cenas.luzes.criador = { ...Cenas.luzes.limiar, sun: [.60, .55, .60], amb: [.155, .165, .36], exp: .98 }; Bus.on('estado', (n, a) => { if (a === 'titulo') sai(n); }); Bus.on('titulo', () => entra()); Bus.on('fechou', k => { if (k === 'criador' && C.on && !pv) fechaCriador(); }); },
  pronto() { if (G.state === 'titulo') entra(); },
  novo() { if (!pv) sis.horas = 0; }, salva() { return { horas: Math.round(sis.horas) }; }, carrega(g, o) { sis.horas = o && o.horas || 0; },
  comeca() { sis.horas = 0; if (T.on) sai('jogo'); },
  desenha() { const t = Cenas.relogio, dt = cl(t - (sis.t0 ?? t), 0, .1); sis.t0 = t; andaVeu(dt); },
  camera(g, dt) { if (Cenas.ativa) return null; if (C.on) { andaCriador(dt); return camCriador(dt); } if (g.state === 'titulo' && T.on) { andaVista(dt); return camTitulo(dt); } return null; },
  controla(g) { return !!pv && g.state === 'cena'; },
  tecla(g, k) { if (pv && g.state !== 'jogo') return true; if (g.state === 'titulo' && !g.tela && T.on && T.fase === 'toque' && tt && tt.classList.contains('on')) { entraToque(); return true; } return false; },
  atualiza(g, dt) { if (g.state === 'jogo') sis.horas += dt; else if (g.state === 'titulo' && T.on) cicla(); },
  ceu(g, S) { if (g.state === 'titulo' && T.v && T.v.aurora && !C.on) { S.aurora = .9; S.nuvens = .35; } },
  hud(g, dt) { if (g.state !== 'titulo' && !C.on && !g.tela) { if (fpsE || g.opt.fps) andaFps(dt); return; } if (g.state === 'titulo' && tt && tt.classList.contains('on')) logo.desenha(dt); if (C.on) { andaMini(); if (C.passo === 'jornada') andaMapa(); } else if (g.tela === 'jornadas') andaMini(); else if (g.state === 'titulo' && T.fase === 'menu' && T.t > 3 && !pv) aquece(); if (g.tela === 'pausa') Reg.tela.pausa.anda(dt); if (g.tela === 'ajustes') Reg.tela.ajustes.anda(dt); andaFps(dt); if (g.tela === null && g.state === 'titulo' && T.on && !pv && tt && tt.classList.contains('on')) g.tela = 'titulo'; },
};
// Com o menu parado, deixa prontas as miniaturas dos visuais (uma a cada tanto, para não engasgar o fundo)
let aqT = 0, aqI = 0; function aquece() { const t = performance.now(); if (t - aqT < 420 || aqI >= PRONTOS.length) return; aqT = t; const p = PRONTOS[aqI++], z = escalaMini(), o = { corte: 'inteiro', pose: p.pose, yaw: .32, zoom: 1.06, maos: { D: p.arma }, guardada: p.pose === 'ajoelhada' || p.pose === 'bracos_cruzados' || p.pose === 'timida' }, k = JSON.stringify([p.visual, Math.round(148 * z), Math.round(176 * z), o]); if (!mini.cache.has(k)) try { mini.cache.set(k, Personagem.vivo(p.visual, Math.round(148 * z), Math.round(176 * z), o)); } catch (e) { aqI = 99; } }
Reg.sistema.push(sis);
// Entrar no mundo de um amigo e voltar para o meu, com o véu por cima da troca
const visita = (s, antes, fim) => { if (tt) tt.classList.remove('on'); G.fechaTela(); T.fase = 'indo'; const vai = () => passaVeu(() => { T.trocou = false; T.guarda = null; G.vai('cena'); antes(); G.carrega(s); }, { dica: 1, ate: () => G.ready, fim: () => { G.joga(); fim(); } }); if (!vai()) { const i = setInterval(() => { if (vai()) clearInterval(i); }, 150); } };
const paraCasa = (s, antes) => { const vai = () => passaVeu(() => { G.fechaTela(); T.trocou = false; T.guarda = null; antes(); G.carrega(s); G.paraTitulo(true); }, { corta: () => T.on }); if (!vai()) { const i = setInterval(() => { if (vai()) clearInterval(i); }, 150); } };
Reg.titulo = { partes, troca(id) { const ok = trocaJornada(id); if (ok && G.tela === 'titulo' && T.fase === 'menu') montaMenu(); return ok; }, visita, paraCasa, continua, PRONTOS, C, T, vista: i => vaiVista(i), VISTAS, passaVeu };
})();
