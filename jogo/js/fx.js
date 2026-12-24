// Isekai Sandbox — efeitos visuais: partículas, cortes, círculos mágicos, raios, feixes, ondas, colunas, rastros, números e luzes.
'use strict';
/* COMO USAR (coordenadas sempre do MUNDO; cor = 0xRRGGBB ou [r,g,b] 0..1; elem = nome de Fx.elem; todo `o` é opcional)
   Fx.solta(preset, x, y, z, { cor, elem, n: multiplica a quantidade, esc: tamanho, r: espalha, dir: [x,y,z], bloco: id })
      presets: impacto critico faisca poeira passo fumaca vapor fogo brasa gelo neve raio vento agua respingo folha petala luz sombra terra eter
               cura nivel estrela portal invoca explosao morte moeda pegou comer bloqueio estatica
   Fx.parte({ x,y,z, vx,vy,vz, vida, tam, tam2, cor, cor2, alfa, cel:'brilho', soma:0..1, grav, arrasto, giro, vgiro, estica, vento, colide, luz, nucleo, curva })
   Fx.corte(x, y, z, { yaw, pitch, giro: inclinação do plano, raio: 1.9, arco: 2.6, larg: .8, sentido: 1|-1, cor, dur: .24, elem })   golpe em meia-lua à frente de yaw
   Fx.circulo(x, y, z, { tipo: 'arcano'|'invoca'|'engenho'|'flor'|'aviso'|'faixa', raio: 2, cor, dur: 1.6, normal: [x,y,z], arco, yaw, larg, comp, segue: ent }) → efeito
      deitado, ele se projeta no terreno; com `normal` fica solto no ar. 'aviso' enche até a hora do golpe (arco < 6.28 vira cone); 'faixa' é a linha de investida
   Fx.raio(x0,y0,z0, x1,y1,z1, { cor, larg: .12, dur: .3, galhos: 3, tremor: 1 })   relâmpago ramificado
   Fx.feixe(x0,y0,z0, x1,y1,z1, { cor, larg: .35, dur: .5, id })   com `id`, chamar de novo a cada quadro move o mesmo feixe
   Fx.onda(x, y, z, { raio: 5, cor, dur: .55, larg: .35, normal })   anel de choque
   Fx.coluna(x, y, z, { raio: 1, alt: 9, cor, dur: 1.2, runas: true })   coluna de luz
   Fx.rastro(chave, base:[x,y,z], ponta:[x,y,z], { cor, dur: .16 })   chamar todo quadro enquanto a arma corta; chave = qualquer objeto ou texto
   Fx.numero(x, y, z, texto, { cor, tam: 1, crit, vx, vy })
   Fx.luz(x, y, z, r, [r,g,b], dur)   luz que se apaga · efeito.fim() encerra antes da hora · Fx.cel.nome = [u0,v0,u1,v1] no atlas, para R.quad */
const Fx = (() => {
  // ---------- atlas (2048², unidades de 128 px) ----------
  const TA = 2048, U = 128, CEL = {}, NOMES = [], IDC = {};
  const cel = (n, x, y, w = 1, h = w) => { const e = 1.5 / TA; IDC[n] = NOMES.length; NOMES.push(n);
    CEL[n] = [x * U / TA + e, y * U / TA + e, (x + w) * U / TA - e, (y + h) * U / TA - e]; };
  ['circ0', 'circ1', 'circ2', 'circ3'].forEach((n, i) => cel(n, i * 4, 0, 4));
  ['brilho', 'estrela', 'anel', 'onda', 'fumaca0', 'fumaca1', 'fumaca2', 'fumaca3'].forEach((n, i) => cel(n, i * 2, 4, 2));
  ['chama0', 'chama1', 'chama2', 'chama3', 'explosao', 'impacto', 'cristal', 'poeirinha'].forEach((n, i) => cel(n, i * 2, 6, 2));
  ['petala', 'petala2', 'folha', 'bordo', 'floco', 'gota', 'pena', 'nota', 'coracao', 'faisca', 'eletrica0', 'eletrica1', 'coroa', 'esporo', 'bolha',
    'estatica'].forEach((n, i) => cel(n, i, 8));
  const LETRAS = '0123456789+-×!?%ABCDEFGHIJKLMNOPQRSTUVWXYZÁÂÃÇÉÊÍÓÔÕÚ. '; [...LETRAS].forEach((c, i) => { if (c !== ' ') cel('l' + c, i % 16, 9 + (i >> 4));
    });
  cel('corte', 0, 13, 8, 1); cel('fita', 8, 13, 4, 1); cel('risco', 12, 13, 1); cel('moeda', 13, 13); cel('disco', 14, 13); cel('alma', 15, 13);
  cel('runas', 0, 14, 8, 1); cel('listras', 8, 14, 4, 2); cel('po', 12, 14); cel('grao', 13, 14); cel('losango', 14, 14); cel('trevo', 15, 14);
    cel('feixe', 0, 15, 8, 1);
  const larguraLetra = {};

  function pinta() {
    const c = document.createElement('canvas'); c.width = c.height = TA;
      const g = c.getContext('2d', { willReadFrequently: true }), r = rngOf(77), W = (a, b) => a + r() * (b - a), PI = Math.PI;
    // desenha dentro da célula com origem no centro e raio útil = 1
    const em = (n, fn) => { const q = CEL[n], x = q[0] * TA, y = q[1] * TA, w = (q[2] - q[0]) * TA, h = (q[3] - q[1]) * TA; g.save(); g.beginPath();
      g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); const s = Math.min(w, h) / 2; g.scale(s, s); g.lineCap = g.lineJoin = 'round';
      fn(w / s, h / s); g.restore(); };
    const cor = (v, a = 1) => Array.isArray(v) ? `rgba(${v[0]},${v[1]},${v[2]},${a})` : `rgba(${v},${v},${v},${a})`, rad = (x, y, R, L) => {
      const q = g.createRadialGradient(x, y, 0, x, y, R); for (const [t, k, a] of L) q.addColorStop(t, cor(k, a)); return q; };
    const disco = (x, y, R) => { g.beginPath(); g.arc(x, y, R, 0, 7); }, traco = (pts, fecha) => { g.beginPath();
      pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (fecha) g.closePath(); }, pol = (a, R) => [Math.cos(a) * R, Math.sin(a) * R];
    em('brilho', () => { g.fillStyle = rad(0, 0, .97, [[0, 255, 1], [.12, 255, .86], [.32, 255, .36], [.62, 255, .09], [1, 255, 0]]);
      g.fillRect(-1, -1, 2, 2); });
    em('disco', () => { g.fillStyle = rad(0, 0, .86, [[0, 255, 1], [.86, 255, 1], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2); });
    em('estrela', () => { g.fillStyle = rad(0, 0, .5, [[0, 255, .8], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2);
      for (const [R, L, a] of [[.95, .10, 0], [.5, .09, PI / 4]]) {
      g.fillStyle = rad(0, 0, .95, [[0, 255, 1], [.22, 255, .95], [.5, 255, .6], [1, 255, .42]]); g.beginPath();
      for (let i = 0; i < 4; i++) { const b = a + i * PI / 2, p = pol(b, R), q = pol(b + PI / 4, L); i ? g.lineTo(...p) : g.moveTo(...p);
      g.quadraticCurveTo(q[0] * .6, q[1] * .6, ...pol(b + PI / 2, R)); } g.fill(); } });
    em('anel', () => { for (const [w, a] of [[.2, .12], [.11, .3], [.045, 1]]) { g.lineWidth = w; g.strokeStyle = cor(255, a); disco(0, 0, .82); g.stroke();
      } });
    em('onda', () => { for (let i = 0; i < 150; i++) { const a = W(0, 6.283), l = W(.06, .3), R = .9 - W(0, .06); g.lineWidth = W(.008, .035);
      g.strokeStyle = cor(255, W(.2, .8)); traco([pol(a, R), pol(a + W(-.05, .05), R - l)]); g.stroke(); } g.lineWidth = .05; g.strokeStyle = '#fff';
      disco(0, 0, .89); g.stroke(); });
    // fumaça de cartum: bolas somadas em três degraus de tom, luz vindo de cima à esquerda
    for (let k = 0; k < 4; k++) em('fumaca' + k, () => { const B = [[0, 0, .5]]; const n = 6 + k;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + W(-.25, .25), R = W(.26, .36); B.push([Math.cos(a) * W(.4, .54), Math.sin(a) * W(.38, .5), R]);
      } for (const [dx, dy, e, t] of [[0, 0, 1, [150, 154, 186]], [-.035, -.05, .9, [205, 208, 228]], [-.085, -.12, .68, [255, 255, 255]]]) {
      g.fillStyle = cor(t); for (const b of B) { disco(b[0] + dx, b[1] + dy, b[2] * e - (e < .7 ? .02 : 0)); g.fill(); } } });
    em('poeirinha', () => { for (let i = 0; i < 9; i++) { const a = W(0, 6.283), d = W(0, .5), R = W(.16, .4);
      g.fillStyle = rad(Math.cos(a) * d, Math.sin(a) * d, R, [[0, 255, .5], [.6, 250, .28], [1, 240, 0]]); g.fillRect(-1, -1, 2, 2); } });
    // chamas em degraus: borda vermelha, meio laranja, miolo amarelo e branco
    for (let k = 0; k < 4; k++) em('chama' + k, () => { const L = [W(-.18, .18), W(-.2, .2), W(-.12, .12)]; const f = (s, y0) => { g.beginPath();
      g.moveTo(0, .86 - y0 * .2); g.bezierCurveTo(-.86 * s, .84 - y0 * .3, -.7 * s, .1, -.38 * s + L[0] * .3, -.18 + y0);
      g.bezierCurveTo(-.34 * s, .0 + y0, -.2 * s, .02 + y0, -.16 * s, .02 + y0);
      g.bezierCurveTo(-.3 * s, -.42 + y0, (-.05 + L[0]) * s, -.6 + y0, (.06 + L[1]) * s, -.92 + y0 * 1.7);
      g.bezierCurveTo(.1 * s, -.5 + y0, .42 * s, -.36 + y0, .4 * s, 0 + y0);
      g.bezierCurveTo(.5 * s, -.04 + y0, (.5 + L[2]) * s, -.16 + y0, (.52 + L[2]) * s, -.3 + y0);
      g.bezierCurveTo(.82 * s, .2, .8 * s, .84 - y0 * .3, 0, .86 - y0 * .2); g.fill(); }; g.fillStyle = cor([255, 70, 32]); f(1, 0);
      g.fillStyle = cor([255, 146, 38]); f(.78, .16); g.fillStyle = cor([255, 214, 84]); f(.54, .36); g.fillStyle = cor([255, 250, 214]); f(.3, .56); });
    // explosão de linhas de anime: cunhas finas saindo do centro
    em('explosao', () => { g.fillStyle = '#fff';
      for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + W(-.05, .05), l = W(.012, .042), R0 = W(.2, .46), R1 = W(.7, .97);
      traco([pol(a - l, R1), pol(a + l, R1), pol(a, R0)], 1); g.globalAlpha = W(.5, 1); g.fill(); } });
    em('impacto', () => { const n = 11, P = []; for (let i = 0; i < n * 2; i++) { const a = i / n * PI + W(-.05, .05);
      P.push(pol(a, i & 1 ? W(.26, .36) : W(.66, .97))); } g.fillStyle = rad(0, 0, .95, [[0, 255, 1], [.30, 255, .95], [.46, 255, .62], [1, 255, .5]]);
      traco(P, 1); g.fill(); g.fillStyle = rad(0, 0, .9, [[0, 255, .5], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2); });
    em('cristal', () => { const f = (p, t) => { g.fillStyle = cor(t); traco(p, 1); g.fill(); };
      f([[0, -.95], [.34, -.3], [.24, .8], [0, .95], [-.26, .7], [-.36, -.24]], [168, 200, 240]);
      f([[0, -.95], [.02, -.1], [-.02, .95], [-.26, .7], [-.36, -.24]], [226, 242, 255]);
      f([[0, -.95], [.02, -.1], [-.2, -.1], [-.36, -.24]], [255, 255, 255]); f([[.02, -.1], [.34, -.3], [.24, .8]], [130, 168, 224]); });
    for (const [n, m] of [['petala', 1], ['petala2', .72]]) em(n, () => { g.beginPath(); g.moveTo(0, .84);
      g.bezierCurveTo(-.86 * m, .4, -.78 * m, -.62, -.2 * m, -.84); g.lineTo(0, -.62); g.lineTo(.2 * m, -.84);
      g.bezierCurveTo(.78 * m, -.62, .86 * m, .4, 0, .84); const q = g.createLinearGradient(0, -.9, 0, .9); q.addColorStop(0, '#fff');
      q.addColorStop(.6, '#ffe6ef'); q.addColorStop(1, '#ff9cc0'); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(255,150,190,.55)'; g.lineWidth = .035;
      g.beginPath(); g.moveTo(0, .6); g.quadraticCurveTo(.05, 0, 0, -.45); g.stroke(); });
    em('folha', () => { g.beginPath(); g.moveTo(0, .9); g.bezierCurveTo(-.72, .4, -.56, -.5, 0, -.92); g.bezierCurveTo(.56, -.5, .72, .4, 0, .9);
      g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.moveTo(0, .9); g.bezierCurveTo(.72, .4, .56, -.5, 0, -.92); g.fillStyle = 'rgba(150,160,190,.6)';
      g.fill(); g.strokeStyle = 'rgba(120,130,160,.8)'; g.lineWidth = .04; traco([[0, .9], [0, -.7]]); g.stroke(); });
    em('bordo', () => { const P = [[0, -.95], [.2, -.5], [.44, -.62], [.4, -.24], [.9, -.3], [.66, .06], [.78, .24], [.3, .34], [.3, .52], [.05, .42]],
      q = [...P, ...P.slice(1).reverse().map(p => [-p[0], p[1]])]; g.fillStyle = '#fff'; traco(q, 1); g.fill(); g.strokeStyle = 'rgba(150,110,120,.75)';
      g.lineWidth = .045; for (const p of [[0, -.7], [.62, -.18], [-.62, -.18], [.5, .22], [-.5, .22]]) { traco([[0, .3], p]); g.stroke();
      } traco([[0, .3], [.03, .92]]); g.strokeStyle = '#d8c8d0'; g.lineWidth = .07; g.stroke(); });
    em('floco', () => { g.fillStyle = rad(0, 0, .6, [[0, 255, .45], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2); g.strokeStyle = '#fff'; g.lineWidth = .085;
      for (let i = 0; i < 6; i++) { const a = i * PI / 3; traco([[0, 0], pol(a, .88)]); g.stroke();
      for (const R of [.42, .66]) for (const s of [-1, 1]) { const p = pol(a, R);
      traco([p, [p[0] + Math.cos(a + s * .8) * .22, p[1] + Math.sin(a + s * .8) * .22]]); g.stroke(); } } });
    em('gota', () => { g.beginPath(); g.moveTo(0, -.92); g.bezierCurveTo(.16, -.3, .56, .1, .5, .44); g.bezierCurveTo(.44, .98, -.44, .98, -.5, .44);
      g.bezierCurveTo(-.56, .1, -.16, -.3, 0, -.92); g.fillStyle = 'rgba(214,236,255,.86)'; g.fill(); g.fillStyle = '#fff'; disco(-.18, .42, .14); g.fill();
      });
    em('pena', () => { g.beginPath(); g.moveTo(.1, .92); g.bezierCurveTo(-.62, .4, -.5, -.6, .12, -.94); g.bezierCurveTo(.56, -.4, .46, .4, .1, .92);
      g.fillStyle = '#fff'; g.fill(); g.strokeStyle = 'rgba(160,176,214,.8)'; g.lineWidth = .04; g.beginPath(); g.moveTo(.1, .94);
      g.quadraticCurveTo(.12, 0, .1, -.8); g.stroke(); for (let i = 0; i < 5; i++) { traco([[.1, .5 - i * .26], [-.26, .3 - i * .26]]); g.lineWidth = .025;
      g.stroke(); } });
    em('nota', () => { g.fillStyle = '#fff'; g.save(); g.translate(-.24, .56); g.rotate(-.35); g.scale(1.25, 1); disco(0, 0, .28); g.fill(); g.restore();
      g.lineWidth = .12; g.strokeStyle = '#fff'; traco([[.04, .5], [.04, -.8]]); g.stroke(); g.beginPath(); g.moveTo(.04, -.84);
      g.bezierCurveTo(.2, -.4, .7, -.4, .46, .14); g.bezierCurveTo(.5, -.2, .2, -.24, .04, -.3); g.fill(); });
    em('coracao', () => { g.beginPath(); g.moveTo(0, .8); g.bezierCurveTo(-1.2, -.06, -.72, -.94, 0, -.42); g.bezierCurveTo(.72, -.94, 1.2, -.06, 0, .8);
      g.fillStyle = '#fff'; g.fill(); g.fillStyle = 'rgba(255,205,220,1)'; g.beginPath(); g.moveTo(0, .8); g.bezierCurveTo(1.2, -.06, .74, -.84, .3, -.62);
      g.bezierCurveTo(.7, -.2, .3, .4, 0, .8); g.fill(); });
    em('faisca', () => { g.fillStyle = rad(0, 0, 1, [[0, 255, 1], [.3, 255, .5], [1, 255, 0]]); g.save(); g.scale(.3, .95); disco(0, 0, 1); g.fill();
      g.restore(); g.fillStyle = '#fff'; g.save(); g.scale(.09, .8); disco(0, 0, 1); g.fill(); g.restore(); });
    for (let k = 0; k < 2; k++) em('eletrica' + k, () => { const P = []; let x = 0; for (let i = 0; i <= 7; i++) { P.push([x, -.88 + i * .25]);
      x = W(-.36, .36) * (i < 6 ? 1 : .2); } for (const [w, a] of [[.3, .13], [.17, .35], [.07, 1]]) { g.lineWidth = w; g.strokeStyle = cor(255, a); traco(P);
      g.stroke(); g.lineWidth = w * .6; traco([P[3], [P[3][0] + .4, P[3][1] + .3], [P[3][0] + .34, P[3][1] + .5]]); g.stroke(); } });
    em('coroa', () => {                            // coroa de respingo: taça de água que se abre, com gotas saltando da borda
      const q = g.createLinearGradient(0, .8, 0, -.4); q.addColorStop(0, 'rgba(255,255,255,.10)'); q.addColorStop(.55, 'rgba(235,247,255,.42)');
        q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q;
        const X = [-.74, -.50, -.25, 0, .25, .50, .74], Y = [-.02, -.24, -.12, -.38, -.14, -.26, -.04]; g.beginPath(); g.moveTo(-.34, .78);
        g.quadraticCurveTo(-.46, .30, X[0], Y[0]);
      for (let i = 1; i < 7; i++) g.quadraticCurveTo((X[i - 1] + X[i]) / 2, Math.max(Y[i - 1], Y[i]) + .30, X[i], Y[i]);
        g.quadraticCurveTo(.46, .30, .34, .78); g.quadraticCurveTo(0, .92, -.34, .78); g.fill(); g.fillStyle = '#fff';
        [[-.86, -.20, .06], [-.54, -.46, .075], [-.02, -.70, .085], [.30, -.42, .05], [.58, -.52, .07], [.88, -.22, .055]].forEach(p => { disco(...p);
        g.fill(); }); });
    em('esporo', () => { g.fillStyle = rad(0, 0, .95, [[0, 255, 1], [.16, 255, .9], [.24, 255, .3], [.7, 255, .09], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = .02; for (let i = 0; i < 9; i++) { traco([[0, 0], pol(i / 9 * 6.283, .5)]); g.stroke();
      disco(...pol(i / 9 * 6.283, .52), .03); g.stroke(); } });
    em('bolha', () => { g.fillStyle = rad(0, 0, .85, [[0, 255, .02], [.7, 255, .1], [.96, 255, .55], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2);
      g.lineWidth = .05; g.strokeStyle = 'rgba(255,255,255,.9)'; disco(0, 0, .8); g.stroke(); g.lineWidth = .13; g.beginPath(); g.arc(0, 0, .56, 3.5, 4.4);
      g.stroke(); });
    em('estatica', () => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = r(); if (q < .4) continue;
      const t = q < .6 ? [255, 70, 220] : q < .8 ? [70, 240, 255] : q < .94 ? [255, 255, 255] : [20, 10, 40]; g.fillStyle = cor(t);
      g.fillRect(-.96 + x * .24, -.96 + y * .24, .24 * (r() < .3 ? 2 : 1), .24 * (r() < .4 ? .5 : 1)); } });
    em('risco', () => { const q = g.createLinearGradient(0, -1, 0, 1); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.75, 'rgba(255,255,255,.75)');
      q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -1); g.lineTo(.34, .75); g.quadraticCurveTo(0, 1.05, -.34, .75);
      g.fill(); });
    em('moeda', () => { g.fillStyle = cor([196, 120, 24]); disco(0, 0, .86); g.fill(); g.fillStyle = cor([255, 206, 66]); disco(-.03, -.04, .76); g.fill();
      g.fillStyle = cor([255, 238, 150]); disco(-.1, -.12, .5); g.fill(); g.fillStyle = cor([236, 164, 40]); traco([[0, -.4], [.3, 0], [0, .4], [-.3, 0]], 1);
      g.fill(); });
    em('alma', () => { g.fillStyle = rad(0, .25, .75, [[0, 255, 1], [.5, 240, .9], [.75, 220, .35], [1, 200, 0]]); g.fillRect(-1, -1, 2, 2); g.beginPath();
      g.moveTo(-.36, .2); g.bezierCurveTo(-.4, -.3, .1, -.4, .06, -.92); g.bezierCurveTo(.4, -.5, .44, -.2, .36, .24); g.fillStyle = 'rgba(255,255,255,.75)';
      g.fill(); });
    em('po', () => { g.fillStyle = rad(0, 0, .9, [[0, 255, .5], [.5, 255, .22], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2); });
    em('grao', () => { g.fillStyle = '#fff'; traco([[-.7, -.3], [-.1, -.76], [.66, -.42], [.76, .3], [.1, .74], [-.66, .44]], 1); g.fill();
      g.fillStyle = 'rgba(150,140,170,.7)'; traco([[-.66, .44], [.1, .1], [.76, .3], [.1, .74]], 1); g.fill(); });
    em('losango', () => { g.fillStyle = '#fff'; traco([[0, -.9], [.46, 0], [0, .9], [-.46, 0]], 1); g.fill(); g.fillStyle = 'rgba(190,200,240,.8)';
      traco([[0, -.9], [.46, 0], [0, .9]], 1); g.fill(); });
    em('trevo', () => { g.lineWidth = .3; g.strokeStyle = '#fff'; traco([[0, -.72], [0, .72]]); g.stroke(); traco([[-.72, 0], [.72, 0]]); g.stroke();
      g.fillStyle = rad(0, 0, .95, [[0, 255, .4], [1, 255, 0]]); g.fillRect(-1, -1, 2, 2); });
    // tira do corte: u ao longo do arco, v = 0 na borda de fora. Núcleo claro na borda e pinceladas que se desfazem para dentro
    em('corte', (w, h) => { const A = g.createLinearGradient(0, -1, 0, 1); A.addColorStop(0, 'rgba(255,255,255,0)');
      A.addColorStop(.07, 'rgba(255,255,255,1)'); A.addColorStop(.3, 'rgba(255,255,255,.95)'); A.addColorStop(.42, 'rgba(255,255,255,.5)');
      A.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = A; g.fillRect(-w / 2, -1, w, 2);
      for (let i = 0; i < 110; i++) { const y = -.5 + Math.pow(r(), 1.3) * 1.45, x = W(-w / 2, w / 2), l = W(.6, 4.2); g.lineWidth = W(.012, .06);
      g.strokeStyle = cor(255, W(.12, .6) * (1 - (y + .5) * .5)); traco([[x, y], [x + l, y + W(-.03, .03)]]); g.stroke();
      } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 46; i++) { const y = W(-.1, .95), x = W(-w / 2, w / 2);
      g.lineWidth = W(.015, .07); g.strokeStyle = cor(0, W(.3, .9)); traco([[x, y], [x + W(.5, 3), y]]); g.stroke(); } });
    em('fita', (w) => { const A = g.createLinearGradient(0, -1, 0, 1); A.addColorStop(0, 'rgba(255,255,255,0)'); A.addColorStop(.38, 'rgba(255,255,255,.28)');
      A.addColorStop(.5, 'rgba(255,255,255,1)'); A.addColorStop(.62, 'rgba(255,255,255,.28)'); A.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = A;
      g.fillRect(-w / 2, -1, w, 2); });
    em('feixe', (w) => { const A = g.createLinearGradient(0, -1, 0, 1); A.addColorStop(0, 'rgba(255,255,255,0)'); A.addColorStop(.3, 'rgba(255,255,255,.35)');
      A.addColorStop(.5, 'rgba(255,255,255,.75)'); A.addColorStop(.7, 'rgba(255,255,255,.35)'); A.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = A;
      g.fillRect(-w / 2, -1, w, 2); for (let k = 0; k < 7; k++) { const f = 1 + k % 4, p = W(0, 6.3), a = W(.18, .5); g.lineWidth = W(.03, .1);
      g.strokeStyle = cor(255, W(.25, .7)); g.beginPath(); for (let i = 0; i <= 90; i++) { const x = i / 90, y = Math.sin(x * 6.2832 * f + p) * a;
      i ? g.lineTo((x - .5) * w, y) : g.moveTo((x - .5) * w, y); } g.stroke(); } });
    em('listras', (w, h) => { for (let i = 0; i < 40;
      i++) { const x = W(-w / 2 + .05, w / 2 - .05), l = W(.4, 1.9), q = g.createLinearGradient(0, 1, 0, 1 - l); q.addColorStop(0, cor(255, W(.25, .8)));
      q.addColorStop(1, cor(255, 0)); g.strokeStyle = q; g.lineWidth = W(.012, .07); traco([[x, 1], [x, 1 - l]]); g.stroke(); } });
    // runas inventadas: haste com ramos, arcos e pontos
    const RU = []; for (let i = 0; i < 26; i++) { const q = rngOf(900 + i * 7), S = [], t = q() * 4 | 0; S.push(['l', 0, -.8, 0, .8]);
      if (t !== 1) S.push(['l', 0, -.8 + q() * .5, .5, -.3 + q() * .3]); if (q() < .65) S.push(['l', 0, .1 + q() * .3, -.46, .5 - q() * .5]);
      if (q() < .5) S.push(['l', -.42, -.8, .42, -.8 + (q() < .5 ? .28 : 0)]);
      if (q() < .45) S.push(['a', 0, q() < .5 ? .36 : -.3, .3, q() * 3, 2.4 + q() * 2]);
      if (q() < .4) S.push(['p', q() < .5 ? .42 : -.42, q() < .5 ? .5 : -.5]); if (t === 1) S.push(['l', .4, -.5, .4, .5], ['l', 0, 0, .4, -.5]); RU.push(S);
      }
    const runa = (i, x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineWidth = .19;
      for (const q of RU[(i % 26 + 26) % 26]) { if (q[0] === 'l') { traco([[q[1], q[2]], [q[3], q[4]]]); g.stroke(); } else if (q[0] === 'a') { g.beginPath();
      g.arc(q[1], q[2], q[3], q[4], q[4] + q[5]); g.stroke(); } else { g.beginPath(); g.arc(q[1], q[2], .1, 0, 7); g.stroke(); } } g.restore(); };
    em('runas', (w) => { g.strokeStyle = '#fff'; for (let i = 0; i < 16; i++) runa(i * 5 + 2, -w / 2 + (i + .5) * w / 16, 0, 0, .5); g.lineWidth = .05;
      for (const y of [-.8, .8]) { traco([[-w / 2, y], [w / 2, y]]); g.stroke(); } });
    // círculos mágicos. Três coroas separadas (0–.38, .38–.70, .70–1) para girarem em sentidos opostos
    const circ = (n, fn) => em(n, () => { g.scale(.965, .965); g.strokeStyle = g.fillStyle = '#fff'; const D = () => fn(); g.save(); g.globalAlpha = .16;
      g.shadowColor = '#fff'; g.shadowBlur = 16; D(); g.restore(); g.save(); D(); g.restore(); }), an = (R, w) => { g.lineWidth = w; disco(0, 0, R);
      g.stroke(); }, reg = (n, R, a, salto = 1, w = .012) => { g.lineWidth = w; for (let s = 0; s < (n % salto === 0 ? salto : 1); s++) { const P = [];
      for (let i = 0; i < (n % salto === 0 ? n / salto : n); i++) P.push(pol(a + (i * salto + s) / n * 6.2832, R)); traco(P, 1); g.stroke(); } };
    const bolas = (n, R, a, q, w = .01) => { g.lineWidth = w; for (let i = 0; i < n; i++) { disco(...pol(a + i / n * 6.2832, R), q); g.stroke();
      } }, marcas = (n, R0, R1, w, cada = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, f = cada && i % cada === 0;
      g.lineWidth = f ? w * 2 : w; traco([pol(a, R0 - (f ? .015 : 0)), pol(a, R1)]); g.stroke(); } }, letras = (n, R, s, k) => { for (let i = 0; i < n;
      i++) { const a = i / n * 6.2832; runa(i * k + 3, ...pol(a, R), a + PI / 2, s); } };
    circ('circ0', () => { an(.985, .018); an(.945, .006); letras(24, .868, .05, 5); an(.79, .008); marcas(72, .745, .772, .006, 6); an(.735, .006);
      an(.665, .012); reg(6, .665, PI / 2, 2, .013); reg(6, .53, 0, 2, .006); bolas(6, .56, 0, .046); reg(6, .5, PI / 2, 1, .006); an(.42, .007);
      an(.345, .012); an(.315, .005); reg(8, .3, 0, 3, .008); an(.115, .008); g.beginPath();
      for (let i = 0; i < 8; i++) { const p = pol(i * PI / 4 - PI / 2, i & 1 ? .03 : .1); i ? g.lineTo(...p) : g.moveTo(...p); } g.closePath(); g.fill(); });
    circ('circ1', () => { an(.985, .008); an(.955, .02); marcas(48, .885, .925, .008, 4); letras(16, .815, .048, 7); an(.745, .008); an(.72, .004);
      reg(7, .67, -PI / 2, 3, .012); an(.67, .006); an(.45, .007); for (let i = 0; i < 7; i++) { const p = pol(-PI / 2 + (i + .5) / 7 * 6.2832, .575);
      g.lineWidth = .009; disco(...p, .058); g.stroke(); runa(i * 3 + 1, ...p, 0, .034); } an(.4, .004); an(.35, .012);
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; g.lineWidth = .006; g.beginPath(); g.moveTo(...pol(a - .13, .335));
      g.quadraticCurveTo(...pol(a, .4 - .13), ...pol(a, .235)); g.quadraticCurveTo(...pol(a, .4 - .13), ...pol(a + .13, .335)); g.stroke(); } g.beginPath();
      g.arc(0, 0, .19, .6, 5.68); g.arc(.075, 0, .15, 5.44, .84, true); g.closePath(); g.fill(); });
    circ('circ2', () => { const dente = (R, n, d, w) => { g.lineWidth = w; g.beginPath();
      for (let i = 0; i < n; i++) { const a = i / n * 6.2832, s = 6.2832 / n;
      for (const [q, v] of [[0, R - d], [.18, R], [.5, R], [.68, R - d]]) { const p = pol(a + q * s, v); g.lineTo(...p); } } g.closePath(); g.stroke(); };
      dente(.985, 24, .055, .014); an(.89, .008); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; g.lineWidth = .008; g.beginPath();
      g.arc(0, 0, .83, a + .05, a + .47); g.stroke(); g.beginPath(); g.arc(0, 0, .77, a + .05, a + .47); g.stroke(); disco(...pol(a, .8), .024); g.fill();
      } an(.725, .006); dente(.68, 16, .045, .011); reg(4, .61, 0, 1, .01); reg(4, .61, PI / 4, 1, .01); an(.43, .012); bolas(8, .52, PI / 8, .032);
      dente(.365, 10, .05, .011); an(.25, .007); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; g.lineWidth = .014;
      traco([pol(a, .09), pol(a, .24)]); g.stroke(); } an(.085, .016); });
    circ('circ3', () => { an(.985, .012); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; g.lineWidth = .008; g.beginPath();
      g.moveTo(...pol(a - .12, .77)); g.quadraticCurveTo(...pol(a - .1, .92), ...pol(a, .96)); g.quadraticCurveTo(...pol(a + .1, .92), ...pol(a + .12, .77));
      g.stroke(); if (i % 2) { disco(...pol(a, .85), .016); g.fill(); } } an(.765, .008); an(.725, .004);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; g.lineWidth = .009; g.beginPath(); disco(...pol(a, .39), .285); g.stroke(); } an(.675, .01);
      an(.4, .005); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; g.lineWidth = .011; g.beginPath(); g.moveTo(0, 0);
      g.quadraticCurveTo(...pol(a - .5, .24), ...pol(a, .355)); g.quadraticCurveTo(...pol(a + .5, .24), 0, 0); g.stroke(); } an(.365, .008);
      disco(0, 0, .045); g.fill(); });
    // letras e números com contorno grosso
    for (const ch of LETRAS) if (ch !== ' ') em('l' + ch, () => { g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.font = '800 1.42px "Reggae One","M PLUS Rounded 1c","Arial Black",sans-serif'; const m = g.measureText(ch), w = Math.max(.3, m.width);
      larguraLetra[ch] = Math.min(1.75, w); if (w > 1.66) g.scale(1.66 / w, 1); g.lineJoin = 'round'; g.strokeStyle = '#1a1030'; g.lineWidth = .34;
      g.strokeText(ch, 0, .5); const q = g.createLinearGradient(0, -.6, 0, .55); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#fff');
      q.addColorStop(.52, '#e4def0'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.fillText(ch, 0, .5); g.restore(); });
    // cor sob os pixels vazios, para as bordas não escurecerem ao reduzir
    const I = g.getImageData(0, 0, TA, TA), D = I.data;
      for (const n of NOMES) { const q = CEL[n], x0 = Math.floor(q[0] * TA) - 1, y0 = Math.floor(q[1] * TA) - 1, x1 = Math.ceil(q[2] * TA) + 1,
      y1 = Math.ceil(q[3] * TA) + 1; let a = 0, R = 0, G = 0, B = 0; if (n[0] !== 'l' || n === 'listras' || n === 'losango') { for (let y = y0; y < y1;
      y += 3) for (let x = x0; x < x1; x += 3) { const i = (y * TA + x) * 4, k = D[i + 3]; if (k) { a += k; R += D[i] * k; G += D[i + 1] * k;
      B += D[i + 2] * k; } } a = a || 1; R /= a; G /= a; B /= a; } else { R = 26; G = 16; B = 48; } for (let y = y0; y < y1;
      y++) for (let x = x0, i = (y * TA + x0) * 4; x < x1; x++, i += 4) if (D[i + 3] === 0) { D[i] = R; D[i + 1] = G; D[i + 2] = B; } }
    return I;
  }

  // ---------- cores ----------
  const ELEM = { fisico: [1, .93, .82], fogo: [1, .42, .1], gelo: [.42, .82, 1], raio: [1, .86, .3], vento: [.55, 1, .82], agua: [.22, .58, 1],
    terra: [.9, .62, .32], luz: [1, .9, .55], sombra: [.56, .2, .95], eter: [.72, .46, 1], natureza: [.46, 1, .4], cura: [.42, 1, .6], ruido: [1, .28, .86],
    veneno: [.62, .95, .2], vapor: [.95, .95, 1] };
  let cr = 1, cg = 1, cb = 1;                       // última cor lida, em luz linear
  const leCor = (c, k = 1) => { if (typeof c === 'string') c = ELEM[c] || ELEM.fisico; if (typeof c === 'number') { cr = (c >> 16 & 255) / 255;
    cg = (c >> 8 & 255) / 255; cb = (c & 255) / 255; } else { cr = c[0]; cg = c[1]; cb = c[2]; } cr *= cr * k; cg *= cg * k; cb *= cb * k; };
  const corDe = (o, pad) => (o && (o.cor ?? (o.elem && ELEM[o.elem]))) ?? pad;

  // ---------- partículas ----------
  // Uma linha por partícula: X Y Z | VX VY VZ | T(idade) V(vida) | S0 S1 tamanho | GI VG giro | GR gravidade AR arrasto | R G B A | R2 G2 B2 | CE célula SO soma ES estica NU núcleo | AS aspecto LU luz VE vento CO colide | CU curva QD quadros
  const MAX = 4000, F = 32, D = new Float32Array(MAX * F), INS = new Float32Array(MAX * 16), ORD = new Uint16Array(MAX), CHV = new Uint8Array(MAX),
    CONTA = new Uint16Array(65); let np = 0, dens = 1;
  const Q = {}, PAD = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, vida: 1, tam: .3, tam2: null, cor: null, cor2: null, alfa: 1, cel: 'brilho', soma: 1, grav: 0,
    arrasto: 0, giro: 0, vgiro: 0, estica: 0, vento: 0, colide: 0, luz: 0, nucleo: 0, curva: 0, asp: 1, quadros: 0, forca: 1, k: 1.45 };
  const novo = (x, y, z) => { Object.assign(Q, PAD); Q.x = x; Q.y = y; Q.z = z; return Q; };
  const nasce = q => {
    let i = np; if (np >= MAX) i = Math.random() * MAX | 0; else np++; let o = i * F; D[o] = q.x; D[o + 1] = q.y; D[o + 2] = q.z; D[o + 3] = q.vx;
      D[o + 4] = q.vy; D[o + 5] = q.vz; D[o + 6] = 0; D[o + 7] = Math.max(.01, q.vida); D[o + 8] = q.tam * q.k; D[o + 9] = (q.tam2 ?? q.tam) * q.k;
      D[o + 10] = q.giro; D[o + 11] = q.vgiro; D[o + 12] = q.grav; D[o + 13] = q.arrasto;
    leCor(q.cor ?? ELEM.fisico, q.forca); D[o + 14] = cr; D[o + 15] = cg; D[o + 16] = cb; D[o + 17] = q.alfa;
      if (q.cor2 !== null && q.cor2 !== undefined) leCor(q.cor2, q.forca); D[o + 18] = cr; D[o + 19] = cg; D[o + 20] = cb;
      D[o + 21] = typeof q.cel === 'number' ? q.cel : IDC[q.cel] ?? 0; D[o + 22] = q.soma; D[o + 23] = q.estica; D[o + 24] = q.nucleo; D[o + 25] = q.asp;
    let l = -1; if (q.luz) { const L = G ? G.world.light(q.x, q.y + .3, q.z, LT) : LT;
      l = Math.round(Math.max(L[3] * L[3], .02) * 15) + Math.min(.98, Math.max(L[0], L[1], L[2])); } D[o + 26] = l; D[o + 27] = q.vento; D[o + 28] = q.colide;
      D[o + 29] = q.curva; D[o + 30] = q.quadros; D[o + 31] = Math.random(); return i;
  };
  const LT = [0, 0, 0, 1], R = Math.random, e = (a, b) => a + R() * (b - a), quantos = (n, o) => { const k = n * (o && o.n || 1) * dens;
    return (k | 0) + (R() < k % 1 ? 1 : 0); };
  // curvas de tamanho: 0 liga-e-solta (cresce rápido, some encolhendo) · 1 linear de tam a tam2 com alfa caindo · 2 pisca · 3 constante e some no fim · 4 estouro (nasce grande e encolhe)
  function anda(dt) {
    const vx = Clima_ ? Clima_.vento[0] : 1, vz = Clima_ ? Clima_.vento[1] : 0, W = G.world;
    for (let i = 0; i < np; i++) {
      const o = i * F; if ((D[o + 6] += dt) >= D[o + 7]) { np--; if (i < np) D.copyWithin(o, np * F, np * F + F); i--; continue; }
      const f = Math.exp(-D[o + 13] * dt), ve = D[o + 27]; D[o + 3] *= f; D[o + 5] *= f; D[o + 4] = (D[o + 4] - D[o + 12] * dt) * f;
        if (ve) { D[o + 3] += vx * ve * dt; D[o + 5] += vz * ve * dt; }
      D[o] += D[o + 3] * dt; D[o + 1] += D[o + 4] * dt; D[o + 2] += D[o + 5] * dt; D[o + 10] += D[o + 11] * dt;
      const co = D[o + 28]; if (co && W.solid(Math.floor(D[o]), Math.floor(D[o + 1] - .04), Math.floor(D[o + 2]))) { if (co > 1.5) D[o + 6] = D[o + 7];
        else { D[o + 1] -= D[o + 4] * dt; if (D[o + 4] < -1.2) D[o + 4] *= -.38; else { D[o + 4] = 0; D[o + 11] = 0; } D[o + 3] *= .7; D[o + 5] *= .7; } }
    }
  }
  function enche(cam) {                             // ordena do fundo para a frente (64 faixas de distância) e escreve as instâncias
    CONTA.fill(0); for (let i = 0; i < np;
      i++) { const o = i * F, a = D[o] - cam[0], b = D[o + 1] - cam[1], c = D[o + 2] - cam[2],
      q = 63 - Math.min(63, Math.sqrt(a * a + b * b + c * c) * .8 | 0); CHV[i] = q; CONTA[q + 1]++; }
    for (let i = 1; i < 65; i++) CONTA[i] += CONTA[i - 1]; for (let i = 0; i < np; i++) ORD[CONTA[CHV[i]]++] = i;
    for (let j = 0, w = 0; j < np; j++, w += 16) {
      const o = ORD[j] * F, t = D[o + 6], k = t / D[o + 7], cu = D[o + 29]; let s = D[o + 8], a = D[o + 17];
      if (cu === 0) { const g = Math.min(1, k * 6); s = (s + (D[o + 9] - s) * k) * (g * (2 - g)) * (k > .55 ? 1 - ((k - .55) / .45) ** 2 : 1);
        } else if (cu === 1) { s += (D[o + 9] - s) * (1 - (1 - k) * (1 - k)); a *= 1 - k * k;
        } else if (cu === 2) { s *= Math.min(1, k * 8) * (1 - k * k) * (.62 + .38 * Math.sin(t * 17 + D[o + 31] * 9));
        } else if (cu === 3) { s += (D[o + 9] - s) * k; a *= Math.min(1, k * 7) * Math.min(1, (1 - k) * 3.5); } else { const q = 1 - k;
        s = D[o + 9] + (s - D[o + 9]) * q * q; a *= Math.min(1, q * 2.4); }
      INS[w] = D[o] - cam[0]; INS[w + 1] = D[o + 1] - cam[1]; INS[w + 2] = D[o + 2] - cam[2]; INS[w + 3] = s; const es = D[o + 23];
      if (es > 0) { const v = Math.hypot(D[o + 3], D[o + 4], D[o + 5]) || 1, l = (s + v * es) / v; INS[w + 4] = D[o + 3] * l; INS[w + 5] = D[o + 4] * l;
        INS[w + 6] = D[o + 5] * l; } else { INS[w + 4] = INS[w + 6] = 0; INS[w + 5] = es < 0 ? 999 : 0; } INS[w + 7] = D[o + 10];
      INS[w + 8] = D[o + 14] + (D[o + 18] - D[o + 14]) * k; INS[w + 9] = D[o + 15] + (D[o + 19] - D[o + 15]) * k;
        INS[w + 10] = D[o + 16] + (D[o + 20] - D[o + 16]) * k; INS[w + 11] = a; const qd = D[o + 30];
        INS[w + 12] = D[o + 21] + (qd ? Math.min(qd - 1, (k * qd + D[o + 31] * qd | 0) % qd) : 0) + D[o + 24] * .98; INS[w + 13] = D[o + 22];
        INS[w + 14] = D[o + 26]; INS[w + 15] = D[o + 25];
    }
  }

  // ---------- estilhaços de bloco: cubinhos texturizados ----------
  const NE = 260, E = new Float32Array(NE * 14), EB = new Uint8Array(NE), M12 = new Array(12).fill(0), EC = [1, 1, 1], EL = [0, 0, 0, 1]; let ne = 0;
  const estilhaco = (x, y, z, vx, vy, vz, s, b, vida) => { let i = ne; if (ne >= NE) i = R() * NE | 0; else ne++; const o = i * 14; E[o] = x; E[o + 1] = y;
    E[o + 2] = z; E[o + 3] = vx; E[o + 4] = vy; E[o + 5] = vz; E[o + 6] = 0; E[o + 7] = vida; E[o + 8] = s; E[o + 9] = R() * 6; E[o + 10] = R() * 6;
    E[o + 11] = e(-9, 9); E[o + 12] = e(-9, 9); let t = -1; if (BLOCKS[b] && BLOCKS[b].tint) { const c = G.world.chunk(Math.floor(x), Math.floor(z));
    t = c && c.tint ? c.tint[(Math.floor(z) & 15) << 4 | Math.floor(x) & 15] & 15 : 7; } E[o + 13] = t; EB[i] = b; };
  const TIN = []; for (let i = 0; i < 16; i++) TIN.push(rampAt(i).map(v => (v / 255) ** 2 * 1.3));
  function andaE(dt) { const W = G.world; for (let i = 0; i < ne; i++) { const o = i * 14; if ((E[o + 6] += dt) > E[o + 7]) { ne--;
    if (i < ne) { E.copyWithin(o, ne * 14, ne * 14 + 14); EB[i] = EB[ne]; } i--; continue; } E[o + 4] -= 21 * dt;
    for (let a = 0; a < 3; a++) { const v = E[o + 3 + a] * dt; E[o + a] += v;
    if (W.solid(Math.floor(E[o]), Math.floor(E[o + 1]), Math.floor(E[o + 2]))) { E[o + a] -= v; E[o + 3 + a] *= a === 1 ? -.32 : -.2;
    if (a === 1) { E[o + 3] *= .7; E[o + 5] *= .7; E[o + 11] *= .5; E[o + 12] *= .5; } } } E[o + 9] += E[o + 11] * dt; E[o + 10] += E[o + 12] * dt; } }
  function desenhaE(Rr, cam) { const W = G.world;
    for (let i = 0; i < ne; i++) { const o = i * 14, k = E[o + 6] / E[o + 7], s = E[o + 8] * (k > .7 ? (1 - k) / .3 : 1), a = E[o + 9], b = E[o + 10],
    ca = Math.cos(a), sa = Math.sin(a), cb_ = Math.cos(b), sb = Math.sin(b), B = BLOCKS[EB[i]]; M12[0] = ca * s; M12[1] = sa * sb * s; M12[2] = sa * cb_ * s;
    M12[3] = E[o] - cam[0]; M12[4] = 0; M12[5] = cb_ * s; M12[6] = -sb * s; M12[7] = E[o + 1] - cam[1] + s * .4; M12[8] = -sa * s; M12[9] = ca * sb * s;
    M12[10] = ca * cb_ * s; M12[11] = E[o + 2] - cam[2]; W.light(E[o], E[o + 1] + .3, E[o + 2], EL); const t = E[o + 13], topo = EB[i] === 3 && i % 3;
    Rr.box(M12, t >= 0 && !topo ? TIN[t] : EC, B.light[0] + B.light[1] + B.light[2] > 14 ? .25 : 0, EL, topo ? TERRA : B.tex, .34); } }
  const TERRA = BLOCKS[2].tex;

  // ---------- fitas: geometria livre (cortes, raios, feixes, colunas, rastros, números) ----------
  const FV = 12, MAXV = 24000, fitas = new Float32Array(MAXV * FV); let nv = 0, cx = 0, cy = 0, cz = 0, nNum = 0;
  const vt = (x, y, z, u, v, r, g, b, a, so, mo, nu) => { const o = nv * FV; fitas[o] = x - cx; fitas[o + 1] = y - cy; fitas[o + 2] = z - cz;
    fitas[o + 3] = u; fitas[o + 4] = v; fitas[o + 5] = r; fitas[o + 6] = g; fitas[o + 7] = b; fitas[o + 8] = a; fitas[o + 9] = so; fitas[o + 10] = mo;
    fitas[o + 11] = nu; nv++; };
  const cabe = n => nv + n <= MAXV;
  // tira virada para a câmera entre pontos P (x,y,z,...) — n pontos, largura w(k), cor (r,g,b) e alfa a(k)
  const PT = new Float32Array(256 * 3); let npt = 0;
  function tira(w0, w1, r, g, b, a0, a1, cn, so, nu, u0 = 0, u1 = 1) {
    if (npt < 2 || !cabe((npt - 1) * 4)) return; const q = CEL[cn]; let ax = 0, ay = 0, az = 0, A0 = 0; let lx, ly, lz, rx, ry, rz, lu;
    for (let i = 0; i < npt; i++) { const p = Math.max(0, i - 1) * 3, n = Math.min(npt - 1, i + 1) * 3, o = i * 3, dx = PT[n] - PT[p],
      dy = PT[n + 1] - PT[p + 1], dz = PT[n + 2] - PT[p + 2], ex = PT[o] - cx, ey = PT[o + 1] - cy, ez = PT[o + 2] - cz; ax = dy * ez - dz * ey;
      ay = dz * ex - dx * ez; az = dx * ey - dy * ex;
      const l = Math.hypot(ax, ay, az) || 1, k = i / (npt - 1), w = (w0 + (w1 - w0) * k) * .5 / l, a = a0 + (a1 - a0) * k,
      u = q[0] + (q[2] - q[0]) * (u0 + (u1 - u0) * k); ax *= w; ay *= w; az *= w;
      const Lx = PT[o] - ax, Ly = PT[o + 1] - ay, Lz = PT[o + 2] - az, Rx = PT[o] + ax, Ry = PT[o + 1] + ay, Rz = PT[o + 2] + az;
      if (i) { vt(lx, ly, lz, lu, q[1], r, g, b, A0, so, 1, nu); vt(rx, ry, rz, lu, q[3], r, g, b, A0, so, 1, nu);
        vt(Rx, Ry, Rz, u, q[3], r, g, b, a, so, 1, nu); vt(Lx, Ly, Lz, u, q[1], r, g, b, a, so, 1, nu); } lx = Lx; ly = Ly; lz = Lz; rx = Rx; ry = Ry;
        rz = Rz; lu = u; A0 = a; }
  }
  const quadro = (x, y, z, w, h, cn, r, g, b, a, so, nu, giro = 0, mo = 1) => { if (!cabe(4)) return;
    const q = CEL[cn], c = Math.cos(giro), s = Math.sin(giro), W = w / 2, H = h / 2;
    for (let i = 0; i < 4; i++) { const kx = (i === 1 || i === 2 ? W : -W), ky = i > 1 ? H : -H, m = kx * c - ky * s, n = kx * s + ky * c;
    vt(x + DR[0] * m + CM[0] * n, y + DR[1] * m + CM[1] * n, z + DR[2] * m + CM[2] * n, i === 1 || i === 2 ? q[2] : q[0], i > 1 ? q[1] : q[3], r, g, b, a, so,
    mo, nu); } };
  const DR = [1, 0, 0], CM = [0, 1, 0];             // direita e cima da câmera

  const vivos = [], decal = []; const poe = (l, f) => { f.t = 0; f.fim = () => { f.dur = Math.min(f.dur, f.t + (f.sai || .15)); };
    if (l.length > 60) l.shift(); l.push(f); return f; };
  const suave = k => k * k * (3 - 2 * k), sai = k => 1 - (1 - k) ** 3, seg = (s, d) => [Math.cos(s) * Math.cos(d), Math.sin(d), Math.sin(s) * Math.cos(d)];

  function corte(x, y, z, o = {}) {
    const yaw = o.yaw ?? 0, pit = o.pitch ?? 0, g = o.giro ?? 0, cp = Math.cos(pit), f = [-Math.sin(yaw) * cp, Math.sin(pit), -Math.cos(yaw) * cp],
      d0 = [Math.cos(yaw), 0, -Math.sin(yaw)], u0 = [d0[1] * f[2] - d0[2] * f[1], d0[2] * f[0] - d0[0] * f[2], d0[0] * f[1] - d0[1] * f[0]], c = Math.cos(g),
      s = Math.sin(g), lado = [0, 1, 2].map(i => d0[i] * c + u0[i] * s); leCor(corDe(o, ELEM.fisico), 1);
    const q = poe(vivos, { tipo: 1, x, y, z, f, lado, raio: o.raio ?? 1.9, arco: o.arco ?? 2.6, larg: o.larg ?? .8, sen: o.sentido ?? 1, dur: o.dur ?? .24,
      r: cr, g: cg, b: cb, seg: o.segue || null, nx: f[1] * lado[2] - f[2] * lado[1], ny: f[2] * lado[0] - f[0] * lado[2],
      nz: f[0] * lado[1] - f[1] * lado[0] });
    const n = quantos(o.faiscas ?? 7, o);
      for (let i = 0; i < n; i++) { const a = (R() - .5) * q.arco, k = q.raio * e(.85, 1.02), ca = Math.cos(a) * k, sa = Math.sin(a) * k * q.sen,
      p = novo(x + f[0] * ca + lado[0] * sa, y + f[1] * ca + lado[1] * sa, z + f[2] * ca + lado[2] * sa), t = 5 * q.sen;
      p.vx = lado[0] * t * e(.4, 1.3) + f[0] * e(0, 3); p.vy = lado[1] * t * e(.4, 1.3) + e(-1, 2); p.vz = lado[2] * t * e(.4, 1.3) + f[2] * e(0, 3);
      p.vida = e(.12, .34); p.tam = e(.05, .12); p.cel = 'faisca'; p.estica = .06; p.cor = corDe(o, ELEM.fisico); p.forca = 2.6; p.nucleo = 1; p.arrasto = 4;
      p.curva = 4; p.tam2 = 0; nasce(p); }
    return q;
  }
  function desCorte(q, k) {
    const vs = (q.x - cx) * q.nx + (q.y - cy) * q.ny + (q.z - cz) * q.nz > 0 ? -1 : 1, incl = .62 * vs;
      const N = 26, cab = sai(Math.min(1, k * 2.1)), cau = suave(clamp((k - .28) / .72, 0, 1)), R0 = q.raio * (1 + .1 * k), al = 1 - k * k * k, c = CEL.corte;
      if (!cabe(N * 8)) return; let x = q.x, y = q.y, z = q.z; if (q.seg) { x = q.seg.x; y = q.seg.y + (q.dy ?? (q.dy = q.y - q.seg.y)); z = q.seg.z; }
    for (let cam = 0; cam < 2; cam++) {           // camada 0: aura colorida larga; camada 1: núcleo branco fino
      const W = q.larg * (cam ? .5 : 1), Rr = R0 * (cam ? .985 : 1.02), so = cam ? .3 : .3, r = cam ? 2.6 + q.r : q.r * 2.2, g = cam ? 2.6 + q.g : q.g * 2.2,
        b = cam ? 2.6 + q.b : q.b * 2.2;
      for (let i = 0; i < N; i++) for (let v = 0; v < 4;
        v++) { const j = i + (v === 1 || v === 2 ? 1 : 0), dentro = v > 1, u = j / N, m = cau + (cab - cau) * u, a = (m - .5) * q.arco,
        w = W * Math.pow(Math.sin(Math.PI * Math.min(1, u * .82 + .06)), .8) * (.35 + .65 * Math.sin(Math.PI * clamp(m, .02, .98))),
        rr = Rr - (dentro ? w : 0), ca = Math.cos(a) * rr, sa = Math.sin(a) * rr * q.sen, A = al * Math.pow(u, cam ? 1.5 : .8), nn = dentro ? w * incl : 0;
        vt(x + q.f[0] * ca + q.lado[0] * sa + q.nx * nn, y + q.f[1] * ca + q.lado[1] * sa + q.ny * nn, z + q.f[2] * ca + q.lado[2] * sa + q.nz * nn,
        c[0] + (c[2] - c[0]) * u, dentro ? c[3] : c[1], r, g, b, A, so, 0, 0); }
    }
  }
  function raio(x0, y0, z0, x1, y1, z1, o = {}) { leCor(corDe(o, [.62, .78, 1]), 1);
    return poe(vivos, { tipo: 2, a: [x0, y0, z0], b: [x1, y1, z1], larg: o.larg ?? .12, dur: o.dur ?? .3, gal: o.galhos ?? 3, tr: o.tremor ?? 1, r: cr, g: cg,
    az: cb, s: R() * 1e6 | 0, sol: o.solido || 0 }); }
  const RG = { s: 1 }, rg = () => { RG.s = Math.imul(RG.s ^ RG.s >>> 15, 0x2c1b3c6d) + 0x6D2B79F5 | 0; return ((RG.s ^ RG.s >>> 13) >>> 0) / 4294967296; };
  function zigue(ax, ay, az, bx, by, bz, n, amp) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1;
    let ox = 0, oy = 0, oz = 0; npt = 0; for (let i = 0; i <= n; i++) { const k = i / n, f = Math.sin(Math.PI * Math.min(1, k * 1.15 + .02)) * amp * l;
    ox = ox * .45 + (rg() - .5) * f; oy = oy * .45 + (rg() - .5) * f; oz = oz * .45 + (rg() - .5) * f; if (i === n) ox = oy = oz = 0;
    PT[npt * 3] = ax + dx * k + ox; PT[npt * 3 + 1] = ay + dy * k + oy; PT[npt * 3 + 2] = az + dz * k + oz; npt++; } }
  function desRaio(q, k) {
    const al = (1 - k) * (q.sol ? 1 : .55 + .45 * Math.sin(q.t * 90 + q.s)), l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]),
      n = clamp(Math.round(l * 1.6), 7, 26); RG.s = q.s + (q.sol ? 0 : Math.floor(q.t * 22) * 7919);
      const amp = .16 * q.tr * Math.min(1, 3.5 / Math.sqrt(l) + .15);
    zigue(q.a[0], q.a[1], q.a[2], q.b[0], q.b[1], q.b[2], n, amp); const w = q.larg;
      tira(w * 9, w * 7, q.r * 1.2, q.g * 1.2, q.az * 1.2, al * .6, al * .6, 'fita', .6, 0);
      tira(w * 2, w * 1.4, 2 + q.r * 2, 2 + q.g * 2, 2 + q.az * 2, al, al, 'fita', 1, 0);
    const gs = []; for (let i = 0; i < q.gal; i++) { const j = 1 + (rg() * (n - 2) | 0); gs.push([PT[j * 3], PT[j * 3 + 1], PT[j * 3 + 2], j / n]);
      } for (const p of gs) { const m = l * (.16 + .3 * rg()) * (1 - p[3] * .5), d = [(q.b[0] - q.a[0]) / l, (q.b[1] - q.a[1]) / l, (q.b[2] - q.a[2]) / l];
      zigue(p[0], p[1], p[2], p[0] + (d[0] + (rg() - .5) * 1.7) * m, p[1] + (d[1] + (rg() - .5) * 1.7) * m, p[2] + (d[2] + (rg() - .5) * 1.7) * m, 7,
      amp * 1.2); tira(w * 4, 0, q.r * 1.2, q.g * 1.2, q.az * 1.2, al * .5, 0, 'fita', 1, 0);
      tira(w * 1.1, 0, 1.6 + q.r * 2, 1.6 + q.g * 2, 1.6 + q.az * 2, al, al * .2, 'fita', 1, 0); }
  }
  function feixe(x0, y0, z0, x1, y1, z1, o = {}) { let q = o.id !== undefined ? vivos.find(v => v.id === o.id && v.tipo === 3) : null;
    leCor(corDe(o, ELEM.luz), 1); if (!q) q = poe(vivos, { tipo: 3, id: o.id, a: [0, 0, 0], b: [0, 0, 0], larg: 0, dur: 0, sai: .12 });
    const a = q.a, b = q.b; a[0] = x0; a[1] = y0; a[2] = z0; b[0] = x1; b[1] = y1; b[2] = z1; q.larg = o.larg ?? .35;
    q.dur = o.id !== undefined ? q.t + (o.dur ?? .14) : o.dur ?? .5; q.r = cr; q.g = cg; q.b_ = cb; return q; }
  function desFeixe(q) {
    const ab = Math.min(1, q.t * 14) * Math.min(1, (q.dur - q.t) * 9), w = q.larg * ab * (1 + .1 * Math.sin(q.t * 60)), l = Math.hypot(q.b[0] - q.a[0],
      q.b[1] - q.a[1], q.b[2] - q.a[2]) || 1, n = 24, r = q.r, g = q.g, b = q.b_, c = CEL.feixe; const linha = () => { npt = 0;
      for (let i = 0; i <= n; i++) { const k = i / n; PT[npt * 3] = q.a[0] + (q.b[0] - q.a[0]) * k; PT[npt * 3 + 1] = q.a[1] + (q.b[1] - q.a[1]) * k;
      PT[npt * 3 + 2] = q.a[2] + (q.b[2] - q.a[2]) * k; npt++; } }; linha();
    tira(w * 5, w * 5, r * 1.1, g * 1.1, b * 1.1, .6, .6, 'fita', .45, 0);
    // textura correndo: repete a célula em trechos
    const rep = Math.max(1, Math.round(l / (6 * Math.max(.3, q.larg)))), des = (q.t * 3.2) % 1; for (let s = -1; s < rep;
      s++) { const k0 = clamp((s + des) / rep, 0, 1), k1 = clamp((s + 1 + des) / rep, 0, 1); if (k1 <= k0) continue; npt = 2;
      for (let j = 0; j < 2; j++) { const k = j ? k1 : k0; for (let i = 0; i < 3; i++) PT[j * 3 + i] = q.a[i] + (q.b[i] - q.a[i]) * k;
      } const u0 = k0 * rep - s - des, u1 = k1 * rep - s - des; tira(w * 2.6, w * 2.6, r * 2.2, g * 2.2, b * 2.2, .95, .95, 'feixe', .3, 0, u0, u1); }
    linha(); tira(w * 1.1, w * 1.1, 2.4 + r, 2.4 + g, 2.4 + b, 1, 1, 'fita', .6, 0); const s = w * (4.6 + .6 * Math.sin(q.t * 47));
      quadro(...q.a, s, s, 'brilho', r * 2.4 + .6, g * 2.4 + .6, b * 2.4 + .6, .9, 1, 1);
      quadro(...q.b, s * 1.5, s * 1.5, 'estrela', r * 2.4 + .6, g * 2.4 + .6, b * 2.4 + .6, .9, 1, 1, q.t * 5);
      quadro(...q.b, s * 1.7, s * 1.7, 'brilho', r * 2, g * 2, b * 2, .7, 1, 1);
  }
  function coluna(x, y, z, o = {}) { leCor(corDe(o, ELEM.luz), 1);
    return poe(vivos, { tipo: 4, x, y, z, raio: o.raio ?? 1, alt: o.alt ?? 9, dur: o.dur ?? 1.2, runas: o.runas !== false, r: cr, g: cg, b: cb }); }
  function desColuna(q, k) {
    const ab = sai(Math.min(1, k * 5)) * (1 - suave(clamp((k - .6) / .4, 0, 1))), N = 20, L = CEL.listras, Ru = CEL.runas, F_ = CEL.fita;
      if (!cabe(N * 16 + 8)) return; const r = q.r * 2, g = q.g * 2, b = q.b * 2, H = q.alt * sai(Math.min(1, k * 4));
    const tubo = (R0, R1, y0, y1, c, rep, gi, a0, a1, m) => { for (let i = 0; i < N; i++) for (let v = 0; v < 4;
      v++) { const j = i + (v === 1 || v === 2 ? 1 : 0), top = v > 1, an = j / N * 6.2832 + gi, rr = top ? R1 : R0,
      uu = (i * rep / N) % 1 + (v === 1 || v === 2 ? rep / N : 0);
      vt(q.x + Math.cos(an) * rr, q.y + (top ? y1 : y0), q.z + Math.sin(an) * rr, c[0] + (c[2] - c[0]) * uu, top ? c[1] : c[3], r * m, g * m, b * m,
      (top ? a1 : a0) * ab, .55, .6, 0); } };
    const R0 = q.raio * (.55 + .45 * ab); tubo(R0, R0 * .9, 0, H, L, 2, q.t * 1.3, .75, .12, .9);
      tubo(R0 * .72, R0 * .6, 0, H * 1.1, L, 1, -q.t * 2.1, .55, 0, 1.2); if (q.runas) for (let i = 0; i < 2;
      i++) { const yy = (i ? .62 : .24) * Math.min(q.alt, 7) + Math.sin(q.t * 2 + i * 2) * .12;
      tubo(R0 * (1.22 + i * .12), R0 * (1.22 + i * .12), yy, yy + .5 * Math.max(.7, q.raio * .7), Ru, 1, (i ? -1 : 1) * q.t * 1.6, .95, .95, 1.3); }
    npt = 2; PT[0] = PT[3] = q.x; PT[2] = PT[5] = q.z; PT[1] = q.y; PT[4] = q.y + H * 1.15;
      tira(q.raio * 1.5 * ab, q.raio * .9 * ab, .7 + r * .9, .7 + g * .9, .7 + b * .9, .6 * ab, 0, 'fita', .6, 0);
      quadro(q.x, q.y + .3, q.z, q.raio * 5 * ab, q.raio * 3.4 * ab, 'brilho', r, g, b, .6, 1, 1);
  }
  // rastros: histórico de base e ponta por chave
  const rastros = new Map();
  function rastro(k, a, b, o = {}) { let q = rastros.get(k); if (!q) rastros.set(k, q = { h: new Float32Array(28 * 7), n: 0, d: .16, ult: 0 });
    leCor(corDe(o, ELEM.fisico), 1); q.r = cr; q.g = cg; q.b = cb; q.d = o.dur ?? .16; q.ult = tempo; if (q.n === 28) { q.h.copyWithin(0, 7); q.n--;
    } const i = q.n++ * 7, h = q.h; h[i] = a[0]; h[i + 1] = a[1]; h[i + 2] = a[2]; h[i + 3] = b[0]; h[i + 4] = b[1]; h[i + 5] = b[2]; h[i + 6] = tempo; }
  function desRastro(k, q) {
    const h = q.h; let i0 = 0; while (i0 < q.n && tempo - h[i0 * 7 + 6] > q.d) i0++; if (i0) { h.copyWithin(0, i0 * 7, q.n * 7); q.n -= i0;
      } if (!q.n) { if (tempo - q.ult > 1) rastros.delete(k); return; } if (q.n < 2) return; const SUB = 3, n = (q.n - 1) * SUB, c = CEL.corte;
      if (!cabe(n * 8)) return;
    const pt = (j, s, out) => { const i = Math.min(q.n - 2, j / SUB | 0), t = j / SUB - i, a = Math.max(0, i - 1) * 7, b = i * 7, d = (i + 1) * 7,
      f = Math.min(q.n - 1, i + 2) * 7, t2 = t * t, t3 = t2 * t;
      for (let m = 0; m < 3; m++) { const A = h[a + s + m], B = h[b + s + m], C_ = h[d + s + m], E_ = h[f + s + m];
      out[m] = .5 * (2 * B + (C_ - A) * t + (2 * A - 5 * B + 4 * C_ - E_) * t2 + (3 * B - A - 3 * C_ + E_) * t3);
      } return 1 - (tempo - (h[b + 6] + (h[d + 6] - h[b + 6]) * t)) / q.d; };
    for (let cam = 0; cam < 2; cam++) for (let j = 0; j < n; j++) { const a0 = clamp(pt(j, 0, V0), 0, 1); pt(j, 3, V1);
      const a1 = clamp(pt(j + 1, 0, V2), 0, 1); pt(j + 1, 3, V3);
      const e0 = cam ? .72 : 0, M = (A, B) => A + (B - A) * e0, r = cam ? 2 + q.r : q.r * 2.4, g = cam ? 2 + q.g : q.g * 2.4, b = cam ? 2 + q.b : q.b * 2.4,
      u0 = c[0] + (c[2] - c[0]) * j / n, u1 = c[0] + (c[2] - c[0]) * (j + 1) / n, so = cam ? .3 : .4, s0 = a0 * a0 * (cam ? .9 : .85),
      s1 = a1 * a1 * (cam ? .9 : .85); vt(M(V0[0], V1[0]), M(V0[1], V1[1]), M(V0[2], V1[2]), u0, c[3], r, g, b, s0, so, 0, 0);
      vt(M(V2[0], V3[0]), M(V2[1], V3[1]), M(V2[2], V3[2]), u1, c[3], r, g, b, s1, so, 0, 0); vt(V3[0], V3[1], V3[2], u1, c[1], r, g, b, s1, so, 0, 0);
      vt(V1[0], V1[1], V1[2], u0, c[1], r, g, b, s0, so, 0, 0); }
  }
  const V0 = [0, 0, 0], V1 = [0, 0, 0], V2 = [0, 0, 0], V3 = [0, 0, 0];

  // ---------- círculos e ondas: projetados no terreno pela profundidade, ou soltos no ar ----------
  const TIPOC = { arcano: 0, invoca: 1, engenho: 2, flor: 3, cura: 3, onda: 4, aviso: 5, faixa: 6 };
  function circulo(x, y, z, o = {}) { leCor(corDe(o, ELEM.eter), 1); const t = TIPOC[o.tipo || 'arcano'] ?? 0;
    return poe(decal, { tipo: t, x, y, z, raio: o.raio ?? 2, dur: o.dur ?? 1.6, n: o.normal || null, r: cr, g: cg, b: cb, arco: o.arco ?? 6.2832,
    yaw: o.yaw ?? 0, larg: o.larg ?? 1, comp: o.comp ?? 8, segue: o.segue || null, forca: o.forca ?? 1, sai: .25, vel: o.vel ?? 1 }); }
  const onda = (x, y, z, o = {}) => { const q = circulo(x, y, z, { ...o, cor: corDe(o, ELEM.fisico), tipo: 'onda', dur: o.dur ?? .55, raio: o.raio ?? 5 });
    q.larg = o.larg ?? .35; return q; };

  // ---------- números ----------
  const NUM = []; const numero = (x, y, z, texto, o = {}) => { if (G && G.opt && G.opt.numeros === false) return null; if (NUM.length > 40) NUM.shift();
    leCor(o.cor ?? (o.crit ? [1, .8, .2] : [1, 1, 1]), 1);
    const q = { x: x + e(-.25, .25), y, z: z + e(-.25, .25), s: String(texto).toUpperCase(), t: 0, dur: o.dur ?? (o.crit ? 1.15 : .85),
    tam: (o.tam ?? 1) * (o.crit ? 1.6 : 1), crit: !!o.crit, vx: o.vx ?? e(-.7, .7), vy: o.vy ?? e(2.2, 2.9), g: o.g ?? 5.2, r: cr, gg: cg, b: cb };
    NUM.push(q); return q; };
  function desNumeros() {
    for (const q of NUM) { const k = q.t / q.dur, d = Math.hypot(q.x - cx, q.y - cy, q.z - cz), px = clamp(d, 3, 34) * .052 * q.tam,
      pop = k < .1 ? 1.9 - 9 * k : 1 + Math.sin(clamp((k - .1) / .14, 0, 1) * Math.PI) * -.1, a = k > .68 ? 1 - (k - .68) / .32 : 1,
      tr = q.crit && k < .35 ? Math.sin(q.t * 80) * .05 * px : 0; let w = 0; for (const c of q.s) w += (larguraLetra[c] ?? .8) * .56 + .02;
      const h = px * pop; let X = -w / 2; if (q.crit) { const s = h * (w + 2.1);
      quadro(q.x, q.y, q.z, s * 1.25, s * .95, 'impacto', 1.5, .3, .06, a * .85, .2, 0, .16, 0); }
      for (const c of q.s) { const L = (larguraLetra[c] ?? .8) * .56 + .02, mx = (X + L / 2) * h + tr, on = 'l' + c; X += L;
        if (CEL[on]) quadro(q.x + DR[0] * mx, q.y + DR[1] * mx + tr, q.z + DR[2] * mx, h * 1.26, h * 1.26, on, q.r * 1.7, q.gg * 1.7, q.b * 1.7, a, 0, 0, 0,
        0); } }
  }

  // ---------- luzes móveis ----------
  const LZ = Array.from({ length: 32 }, () => ({ x: 0, y: 0, z: 0, r: 0, c: [0, 0, 0], b: [0, 0, 0], t: 1, dur: 0 })); let li = 0;
  const luz = (x, y, z, r, c, dur = .4) => { const q = LZ[li++ % 32]; q.x = x; q.y = y; q.z = z; q.r = r; q.t = 0; q.dur = dur;
    if (typeof c === 'string') c = ELEM[c] || ELEM.luz; if (typeof c === 'number') c = hexRgb(c); q.b[0] = c[0]; q.b[1] = c[1]; q.b[2] = c[2]; return q; };

  // ---------- presets ----------
  const esfera = (p, v, up = 0) => { const a = R() * 6.283, c = R() * 2 - 1, s = Math.sqrt(1 - c * c); p.vx = Math.cos(a) * s * v; p.vy = c * v + up;
    p.vz = Math.sin(a) * s * v; return p; }, junto = (x, y, z, r) => { const a = R() * 6.283, d = Math.sqrt(R()) * r;
    return novo(x + Math.cos(a) * d, y, z + Math.sin(a) * d); };
  const fagulhas = (x, y, z, n, v, c, o, s = 1) => { for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), v * e(.4, 1.2), v * .2);
    if (o && o.dir) { p.vx += o.dir[0] * v; p.vy += o.dir[1] * v; p.vz += o.dir[2] * v; } p.vida = e(.16, .42); p.tam = e(.06, .13) * s; p.tam2 = 0;
    p.cel = 'faisca'; p.estica = .055; p.cor = c; p.forca = 2.8; p.nucleo = 1; p.arrasto = 3.4; p.grav = 7; p.curva = 4; nasce(p); } };
  const clarao = (x, y, z, s, c, cn = 'estrela', vida = .16, f = 2.2, giro = R() * 6) => { const p = novo(x, y, z); p.k = 1.15; p.tam = s; p.tam2 = s * 1.25;
    p.vida = vida; p.cel = cn; p.cor = c; p.forca = f; p.nucleo = 1; p.giro = giro; p.curva = 4; return nasce(p); };
  const baforada = (x, y, z, n, s, v, c, o, up = .5) => { for (let i = 0; i < n;
    i++) { const a = R() * 6.283, p = novo(x + Math.cos(a) * s * .3, y, z + Math.sin(a) * s * .3); p.vx = Math.cos(a) * v * e(.6, 1.2);
    p.vz = Math.sin(a) * v * e(.6, 1.2); p.vy = up * e(.4, 1.3); p.vida = e(.4, .8); p.tam = s * e(.5, 1); p.tam2 = s * e(.9, 1.3);
    p.cel = IDC.fumaca0 + (R() * 4 | 0); p.soma = 0; p.luz = 1; p.cor = c; p.arrasto = 3; p.giro = R() * 6; p.vgiro = e(-1, 1); p.vento = .5; nasce(p); } };
  const P = {
    impacto(x, y, z, o, s) { const c = corDe(o, ELEM.fisico); clarao(x, y, z, 1.35 * s, c, 'impacto', .15, 1.7);
      clarao(x, y, z, 1.9 * s, c, 'explosao', .24, 1.6); fagulhas(x, y, z, quantos(9, o), 6.5 * s, c, o, s); },
    critico(x, y, z, o, s) { const c = corDe(o, [1, .72, .2]); clarao(x, y, z, 2.3 * s, c, 'impacto', .2, 1.6);
      clarao(x, y, z, 3.4 * s, c, 'explosao', .3, 1.6); clarao(x, y, z, 1.7 * s, [1, .95, .8], 'estrela', .16, 1.8, .3);
      fagulhas(x, y, z, quantos(20, o), 10 * s, c, o, s * 1.2);
      onda(x, y, z, { raio: 1.8 * s, cor: c, dur: .3, normal: [-DR[1] * CM[2] + DR[2] * CM[1], -DR[2] * CM[0] + DR[0] * CM[2],
      -DR[0] * CM[1] + DR[1] * CM[0]] }); luz(x, y, z, 6, [2.4, 1.6, .7], .25); },
    faisca(x, y, z, o, s) { fagulhas(x, y, z, quantos(8, o), 5 * s, corDe(o, [1, .78, .35]), o, s); },
    poeira(x, y, z, o, s) { baforada(x, y + .1, z, quantos(6, o), .55 * s, 1.9 * s, corDe(o, [.86, .8, .72]), o); },
    passo(x, y, z, o, s) { baforada(x, y + .08, z, quantos(2, o), .24 * s, .5, corDe(o, [.86, .8, .72]), o, .45); },
    fumaca(x, y, z, o, s) { const n = quantos(3, o); for (let i = 0; i < n; i++) { const p = junto(x, y, z, .25 * s); p.vy = e(.7, 1.5); p.vx = e(-.2, .2);
      p.vz = e(-.2, .2); p.vida = e(1.4, 2.6); p.tam = .35 * s; p.tam2 = 1.5 * s * e(.8, 1.2); p.cel = IDC.fumaca0 + (R() * 4 | 0); p.soma = 0; p.luz = 1;
      p.cor = corDe(o, [.42, .4, .48]); p.alfa = .9; p.vgiro = e(-.5, .5); p.giro = R() * 6; p.vento = .35; p.arrasto = .4; nasce(p); } },
    vapor(x, y, z, o, s) { const n = quantos(4, o), d = o && o.dir || [0, 1, 0]; for (let i = 0; i < n; i++) { const p = novo(x, y, z), v = e(2.2, 3.8) * s;
      p.vx = d[0] * v + e(-.4, .4); p.vy = d[1] * v + e(-.1, .5); p.vz = d[2] * v + e(-.4, .4); p.vida = e(.7, 1.4); p.tam = .18 * s;
      p.tam2 = 1.1 * s * e(.8, 1.2); p.cel = IDC.fumaca0 + (R() * 4 | 0); p.soma = 0; p.luz = 1; p.cor = corDe(o, [1, 1, 1]); p.alfa = .8; p.arrasto = 1.9;
      p.grav = -.8; p.giro = R() * 6; p.vgiro = e(-1, 1); p.vento = .4; nasce(p); } },
    fogo(x, y, z, o, s) { const n = quantos(9, o), c = corDe(o, null); for (let i = 0; i < n; i++) { const p = junto(x, y, z, (o && o.r || .22) * s);
      p.vy = e(1, 2.4) * s; p.vx = e(-.3, .3); p.vz = e(-.3, .3); if (o && o.dir) { p.vx += o.dir[0] * 5; p.vy += o.dir[1] * 5; p.vz += o.dir[2] * 5;
      } p.vida = e(.36, .8); p.tam = e(.42, .78) * s; p.tam2 = .26 * s; p.cel = IDC.chama0 + (R() * 4 | 0); p.soma = .62; p.cor = c || [1, 1, 1];
      p.forca = 1.5; p.giro = e(-.25, .25); p.arrasto = .8; nasce(p); } if (R() < .6) P.brasa(x, y + .2, z, { n: .4 }, s); },
    brasa(x, y, z, o, s) { const n = quantos(6, o); for (let i = 0; i < n; i++) { const p = junto(x, y, z, .35 * s); p.vy = e(1, 3.2); p.vx = e(-.8, .8);
      p.vz = e(-.8, .8); p.vida = e(.7, 1.8); p.tam = e(.05, .1) * s; p.tam2 = .02; p.cel = 'disco'; p.cor = [1, .75, .3]; p.cor2 = [1, .2, .04]; p.forca = 4;
      p.curva = 2; p.vento = .8; p.arrasto = .7; p.grav = -.5; nasce(p); } },
    gelo(x, y, z, o, s) { const c = corDe(o, ELEM.gelo); clarao(x, y, z, 1.4 * s, c, 'explosao', .2, 1.8); const n = quantos(11, o);
      for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(2, 6) * s, 3); p.vida = e(.6, 1.1); p.tam = e(.24, .5) * s; p.tam2 = p.tam;
      p.cel = 'cristal'; p.soma = .15; p.cor = [.8, .94, 1]; p.forca = 1.5; p.giro = R() * 6; p.vgiro = e(-7, 7); p.grav = 13; p.colide = 1; p.arrasto = .6;
      nasce(p); } P.neve(x, y, z, { n: 1.4 }, s); baforada(x, y - .2, z, quantos(3, o), .6 * s, 1.6, [.86, .95, 1], o, .3);
      luz(x, y, z, 5, [.4, .9, 1.5], .3); },
    neve(x, y, z, o, s) { const n = quantos(10, o); for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(.6, 2.4) * s, .6); p.vida = e(.8, 1.7);
      p.tam = e(.08, .2) * s; p.tam2 = p.tam; p.cel = R() < .5 ? 'floco' : 'brilho'; p.soma = .4; p.cor = [.86, .96, 1]; p.forca = 1.6; p.grav = .9;
      p.arrasto = 1.6; p.giro = R() * 6; p.vgiro = e(-2, 2); p.vento = .8; nasce(p); } },
    raio(x, y, z, o, s) { const c = corDe(o, ELEM.raio); clarao(x, y, z, 1.8 * s, c, 'estrela', .14, 3); const n = quantos(7, o);
      for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(1, 5) * s); p.vida = e(.08, .26); p.tam = e(.35, .85) * s; p.tam2 = p.tam * .7;
      p.cel = IDC.eletrica0 + (R() * 2 | 0); p.cor = c; p.forca = 2.6; p.nucleo = 1; p.giro = R() * 6; p.curva = 4; p.arrasto = 5; nasce(p);
      } fagulhas(x, y, z, quantos(8, o), 7 * s, c, o, s); luz(x, y, z, 7, c, .18); },
    vento(x, y, z, o, s) { const c = corDe(o, ELEM.vento), n = quantos(16, o);
      for (let i = 0; i < n; i++) { const a = R() * 6.283, d = e(.4, 1.1) * s, p = novo(x + Math.cos(a) * d, y + e(-.4, .9) * s, z + Math.sin(a) * d);
      p.vx = -Math.sin(a) * 6 * s + (o && o.dir ? o.dir[0] * 7 : 0); p.vz = Math.cos(a) * 6 * s + (o && o.dir ? o.dir[2] * 7 : 0); p.vy = e(.2, 1.6);
      p.vida = e(.3, .6); p.tam = .15 * s; p.tam2 = 0; p.cel = 'faisca'; p.estica = .2; p.cor = c; p.forca = 1.7; p.soma = .3; p.arrasto = 2; p.curva = 4;
      p.nucleo = 1; nasce(p); } clarao(x, y, z, 1.9 * s, c, 'onda', .3, 1.2); if (R() < .6) P.folha(x, y, z, { n: .3 }, s); },
    agua(x, y, z, o, s) { const n = quantos(20, o); for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(2, 5) * s, 2.6);
      if (o && o.dir) { p.vx += o.dir[0] * 6; p.vy += o.dir[1] * 6; p.vz += o.dir[2] * 6; } p.vida = e(.4, .8); p.tam = e(.1, .24) * s; p.tam2 = p.tam * .5;
      p.cel = 'gota'; p.soma = .25; p.cor = corDe(o, [.62, .86, 1]); p.forca = 1.4; p.estica = .035; p.grav = 13; p.colide = 2; nasce(p);
      } baforada(x, y, z, quantos(2, o), .5 * s, 1.4, [.8, .93, 1], o, 1); },
    respingo(x, y, z, o, s) { const p = novo(x, y + .22 * s, z); p.tam = .3 * s; p.tam2 = .85 * s; p.vida = .28; p.cel = 'coroa'; p.soma = .3;
      p.cor = [.85, .95, 1]; p.curva = 1; nasce(p); const q = novo(x, y + .03, z); q.tam = .15 * s; q.tam2 = 1.7 * s; q.vida = .55; q.cel = 'anel';
      q.soma = .5; q.estica = -1; q.cor = [.8, .94, 1]; q.curva = 1; q.alfa = .7; nasce(q); const n = quantos(7, o);
      for (let i = 0; i < n; i++) { const g = esfera(novo(x, y + .1, z), 1.4 * s, 3 * s); g.vida = e(.3, .6); g.tam = e(.07, .15) * s; g.cel = 'gota';
      g.soma = .3; g.cor = [.75, .92, 1]; g.estica = .03; g.grav = 13; g.colide = 2; nasce(g); } },
    folha(x, y, z, o, s) { const n = quantos(10, o); for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(1, 3.2) * s, 1.4); p.vida = e(.9, 2);
      p.tam = e(.12, .24) * s; p.tam2 = p.tam; p.cel = o && o.cel || 'folha'; p.soma = 0; p.luz = 1; p.cor = corDe(o, [.5, .86, .36]); p.grav = 2.4;
      p.arrasto = 1.6; p.giro = R() * 6; p.vgiro = e(-5, 5); p.vento = 1; p.colide = 1; nasce(p); } },
    petala(x, y, z, o, s) { const n = quantos(14, o); for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(.8, 2.8) * s, 1.2); p.vida = e(1.4, 3);
      p.tam = e(.12, .22) * s; p.tam2 = p.tam; p.cel = R() < .5 ? 'petala' : 'petala2'; p.soma = 0; p.luz = 1; p.cor = corDe(o, [1, .8, .89]); p.forca = 1.25;
      p.grav = 1.3; p.arrasto = 1.5; p.giro = R() * 6; p.vgiro = e(-4, 4); p.vento = 1.4; p.colide = 1; nasce(p); } },
    luz(x, y, z, o, s) { const c = corDe(o, ELEM.luz); clarao(x, y, z, 2.6 * s, c, 'brilho', .3, 1.7); clarao(x, y, z, 2 * s, c, 'estrela', .34, 2.6, 0);
      const n = quantos(10, o); for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(.6, 3) * s, .6); p.vida = e(.5, 1.2); p.tam = e(.16, .4) * s;
      p.tam2 = 0; p.cel = 'estrela'; p.cor = c; p.forca = 2.6; p.nucleo = 1; p.arrasto = 2.4; p.curva = 2; p.grav = -.6; nasce(p); } },
    sombra(x, y, z, o, s) { const c = corDe(o, ELEM.sombra), n = quantos(8, o);
      for (let i = 0; i < n; i++) { const a = R() * 6.283, p = novo(x + Math.cos(a) * .4 * s, y + e(-.3, .4) * s, z + Math.sin(a) * .4 * s);
      p.vx = Math.cos(a) * 1.3 * s; p.vz = Math.sin(a) * 1.3 * s; p.vy = e(.3, 1.6); p.vida = e(.5, 1.1); p.tam = .5 * s * e(.7, 1.2); p.tam2 = .9 * s;
      p.cel = IDC.fumaca0 + (R() * 4 | 0); p.soma = 0; p.cor = [.24, .1, .38]; p.cor2 = [.1, .03, .2]; p.alfa = .92; p.giro = R() * 6; p.vgiro = e(-2, 2);
      p.arrasto = 1.6; nasce(p); } for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(.6, 2.6) * s, 1); p.vida = e(.4, 1);
      p.tam = e(.08, .2) * s; p.tam2 = 0; p.cel = 'losango'; p.cor = c; p.forca = 3; p.nucleo = .5; p.curva = 2; p.arrasto = 1.6; p.grav = -1; nasce(p); } },
    terra(x, y, z, o, s) { const b = o && o.bloco || 2, n = quantos(10, o); for (let i = 0; i < n; i++) { const a = R() * 6.283, v = e(1.5, 5) * s;
      estilhaco(x + Math.cos(a) * .3 * s, y + .1, z + Math.sin(a) * .3 * s, Math.cos(a) * v, e(3, 8) * Math.sqrt(s), Math.sin(a) * v, e(.1, .3) * s, b,
      e(.7, 1.4)); } P.poeira(x, y, z, { cor: [.8, .68, .55], ...o }, s * 1.2); },
    eter(x, y, z, o, s) { const c = corDe(o, ELEM.eter), n = quantos(10, o);
      for (let i = 0; i < n; i++) { const a = R() * 6.283, d = e(.3, 1) * s, p = novo(x + Math.cos(a) * d, y + e(-.5, .6) * s, z + Math.sin(a) * d);
      p.vx = -Math.sin(a) * 1.6; p.vz = Math.cos(a) * 1.6; p.vy = e(.6, 2); p.vida = e(.6, 1.5); p.tam = e(.1, .28) * s; p.tam2 = 0;
      p.cel = R() < .4 ? 'losango' : R() < .5 ? 'estrela' : 'brilho'; p.cor = c; p.forca = 2.6; p.nucleo = 1; p.curva = 2; p.arrasto = .8; nasce(p); } },
    cura(x, y, z, o, s) { const c = corDe(o, ELEM.cura), n = quantos(14, o); for (let i = 0; i < n; i++) { const p = junto(x, y + e(0, .8), z, .65 * s);
      p.vy = e(.8, 2.1); p.vida = e(.7, 1.3); p.tam = e(.12, .3) * s; p.tam2 = 0; p.cel = i % 3 === 0 ? 'trevo' : i % 3 === 1 ? 'estrela' : 'brilho';
      p.cor = c; p.forca = 2.2; p.nucleo = .8; p.curva = 2; p.arrasto = .5; nasce(p); } circulo(x, y, z, { tipo: 'flor', raio: 1.3 * s, cor: c, dur: 1.1 });
      luz(x, y + 1, z, 5, [.4, 1.4, .7], .8); },
    nivel(x, y, z, o, s) { const c = corDe(o, [1, .84, .36]); coluna(x, y, z, { raio: 1.1 * s, alt: 14, cor: c, dur: 1.9 });
      circulo(x, y, z, { tipo: 'arcano', raio: 2.6 * s, cor: c, dur: 2.2 }); onda(x, y + .1, z, { raio: 7 * s, cor: c, dur: .7 }); const n = quantos(46, o);
      for (let i = 0; i < n; i++) { const p = junto(x, y + e(0, 2), z, 1.4 * s); p.vy = e(1.4, 6); p.vx = e(-1, 1); p.vz = e(-1, 1); p.vida = e(.9, 2.2);
      p.tam = e(.14, .42) * s; p.tam2 = 0; p.cel = i % 4 ? 'estrela' : 'pena'; p.soma = i % 4 ? 1 : .3; p.cor = i % 4 ? c : [1, .97, .88]; p.forca = 2.4;
      p.nucleo = 1; p.curva = i % 4 ? 2 : 0; p.arrasto = 1.2; p.giro = R() * 6; p.vgiro = e(-2, 2); nasce(p); } luz(x, y + 1.5, z, 14, [2.6, 2, .9], 1.6); },
    estrela(x, y, z, o, s) { const c = corDe(o, [1, .92, .6]), n = quantos(6, o);
      for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(1, 3) * s, 1.2); p.vida = e(.4, .9); p.tam = e(.2, .45) * s; p.tam2 = 0;
      p.cel = 'estrela'; p.cor = c; p.forca = 2.4; p.nucleo = 1; p.grav = 3; p.curva = 2; p.vgiro = e(-3, 3); nasce(p); } },
    portal(x, y, z, o, s) { const c = corDe(o, [.45, .8, 1]), n = quantos(12, o);
      for (let i = 0; i < n; i++) { const a = R() * 6.283, d = e(1.6, 2.6) * s, p = novo(x + Math.cos(a) * d, y + Math.sin(a) * d, z + e(-.4, .4));
      p.vx = -Math.cos(a) * 2.6 - Math.sin(a) * 2.2; p.vy = -Math.sin(a) * 2.6 + Math.cos(a) * 2.2; p.vida = e(.5, .9); p.tam = e(.1, .24) * s; p.tam2 = 0;
      p.cel = i % 3 ? 'faisca' : 'losango'; p.estica = i % 3 ? .08 : 0; p.cor = c; p.forca = 2.8; p.nucleo = 1; p.curva = 3; nasce(p); } },
    invoca(x, y, z, o, s) { const c = corDe(o, ELEM.eter); circulo(x, y, z, { tipo: 'invoca', raio: 2.6 * s, cor: c, dur: 2 });
      coluna(x, y, z, { raio: 1.5 * s, alt: 7 * s, cor: c, dur: 1.5 }); onda(x, y + .1, z, { raio: 5 * s, cor: c }); const n = quantos(34, o);
      for (let i = 0; i < n; i++) { const a = R() * 6.283, d = e(.8, 2.6) * s, p = novo(x + Math.cos(a) * d, y + e(0, .6), z + Math.sin(a) * d);
      p.vx = -Math.sin(a) * 2.4 - Math.cos(a) * .8; p.vz = Math.cos(a) * 2.4 - Math.sin(a) * .8; p.vy = e(1.5, 5); p.vida = e(.6, 1.6);
      p.tam = e(.12, .32) * s; p.tam2 = 0; p.cel = i & 1 ? 'losango' : 'estrela'; p.cor = c; p.forca = 2.6; p.nucleo = 1; p.curva = 2; p.arrasto = .6;
      nasce(p); } luz(x, y + 1.4, z, 10 * s, c, 1.3); },
    explosao(x, y, z, o, s) { const c = corDe(o, ELEM.fogo); clarao(x, y, z, 5.4 * s, c, 'explosao', .3, 1.9);
      clarao(x, y, z, 5 * s, [1, .82, .5], 'brilho', .24, 1.8); clarao(x, y, z, 2.8 * s, [1, .9, .6], 'impacto', .16, 1.8); const n = quantos(20, o);
      for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(4, 13) * s, 2.4); p.vida = e(.4, .85); p.tam = e(.8, 1.4) * s; p.tam2 = .5 * s;
      p.cel = IDC.chama0 + (R() * 4 | 0); p.soma = .5; p.cor = o && (o.cor !== undefined || o.elem) ? c : [1, 1, 1]; p.forca = 1.7; p.giro = R() * 6;
      p.vgiro = e(-3, 3); p.arrasto = 3.4; nasce(p); } for (let i = 0; i < n * .8; i++) { const p = esfera(novo(x, y, z), e(2, 8) * s, 2.4);
      p.vida = e(.9, 2); p.tam = e(.6, 1) * s; p.tam2 = 1.9 * s; p.cel = IDC.fumaca0 + (R() * 4 | 0); p.soma = 0; p.luz = 1; p.cor = [.44, .38, .42];
      p.giro = R() * 6; p.vgiro = e(-1, 1); p.arrasto = 2.6; p.grav = -.8; nasce(p); } fagulhas(x, y, z, quantos(26, o), 13 * s, c, o, 1.5 * s);
      P.brasa(x, y, z, { n: 3 }, s); onda(x, y - .3, z, { raio: 5.5 * s, cor: c, dur: .5 });
      luz(x, y + .5, z, 13 * s, [3.4 * c[0], 3 * c[1], 2.6 * c[2]], .5); },
    morte(x, y, z, o, s) { const c = corDe(o, [.72, .56, 1]); baforada(x, y, z, quantos(8, o), .75 * s, 2 * s, [.95, .93, 1], o, 1);
      clarao(x, y, z, 1.8 * s, c, 'explosao', .24, 1.6); const n = quantos(12, o);
      for (let i = 0; i < n; i++) { const p = junto(x, y + e(-.3, .6) * s, z, .5 * s); p.vy = e(1, 3); p.vx = e(-.7, .7); p.vz = e(-.7, .7);
      p.vida = e(.8, 1.7); p.tam = e(.12, .3) * s; p.tam2 = 0; p.cel = i % 4 ? 'losango' : 'alma'; if (i % 4 === 0) p.tam *= 1.7; p.cor = c; p.forca = 2.2;
      p.nucleo = .7; p.curva = 2; p.arrasto = .7; nasce(p); } },
    moeda(x, y, z, o, s) { const n = quantos(6, o); for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), 1.8 * s, 4); p.vida = e(.7, 1.2);
      p.tam = .2 * s; p.tam2 = p.tam; p.cel = 'moeda'; p.soma = .1; p.cor = [1, 1, 1]; p.forca = 1.5; p.grav = 13; p.colide = 1; p.giro = e(-.4, .4);
      nasce(p); } P.estrela(x, y, z, { cor: [1, .85, .35], n: .7 }, s * .8); },
    pegou(x, y, z, o, s) { const c = corDe(o, [1, .95, .7]), n = quantos(5, o); for (let i = 0; i < n; i++) { const p = junto(x, y, z, .4 * s);
      p.vy = e(.8, 2); p.vida = e(.3, .6); p.tam = e(.12, .26) * s; p.tam2 = 0; p.cel = 'estrela'; p.cor = c; p.forca = 2; p.nucleo = 1; p.curva = 2;
      nasce(p); } },
    comer(x, y, z, o, s) { const n = quantos(8, o); for (let i = 0; i < n; i++) { const p = esfera(novo(x, y, z), e(.6, 1.7) * s, 1.4); p.vida = e(.35, .7);
      p.tam = e(.05, .11) * s; p.tam2 = p.tam; p.cel = 'grao'; p.soma = 0; p.luz = 1; p.cor = corDe(o, [.95, .72, .4]); p.grav = 9; p.colide = 1;
      p.giro = R() * 6; nasce(p); } const p = novo(x, y + .5, z); p.vy = .8; p.vida = .9; p.tam = .3 * s; p.tam2 = .34 * s; p.cel = 'coracao'; p.soma = .1;
      p.cor = [1, .45, .6]; p.forca = 1.6; nasce(p); },
    bloqueio(x, y, z, o, s) { const c = corDe(o, [.7, .88, 1]); clarao(x, y, z, 1.7 * s, c, 'estrela', .18, 3, 0);
      clarao(x, y, z, 1.6 * s, c, 'anel', .24, 1.6); fagulhas(x, y, z, quantos(14, o), 8 * s, [1, .9, .6], o, s); luz(x, y, z, 5, c, .18); },
    estatica(x, y, z, o, s) { const n = quantos(14, o);
      for (let i = 0; i < n; i++) { const p = novo(x + Math.round(e(-3, 3)) * .22 * s, y + Math.round(e(-3, 4)) * .22 * s,
      z + Math.round(e(-3, 3)) * .22 * s); p.vx = e(-1, 1) * (R() < .2 ? 6 : .4); p.vida = e(.1, .45); p.tam = e(.12, .55) * s; p.tam2 = p.tam;
      p.asp = R() < .5 ? 1 : e(1.6, 4); p.cel = R() < .5 ? 'estatica' : 'grao'; if (R() < .4) p.cel = 'risco'; p.soma = .55;
      p.cor = R() < .5 ? [1, .3, .85] : [.3, .95, 1]; p.forca = 1.8; p.curva = 3; nasce(p); } },
  };
  const solta = (k, x, y, z, o) => { const f = P[k]; if (!f) { if (!solta.av) solta.av = new Set(); if (!solta.av.has(k)) { solta.av.add(k);
    console.warn('efeito não existe: ' + k); } return; } f(x, y, z, o, o && o.esc || 1); };
  const parte = o => { const q = novo(o.x, o.y, o.z); q.k = 1; for (const k in o) if (o[k] !== undefined) q[k] = o[k]; return nasce(q); };

  // ---------- programas ----------
  const GL_MISTO = `in vec3 vP; in vec2 vT; in vec4 vC; in vec4 vX; out vec4 o; uniform sampler2D uFx, uDepth; uniform vec2 uRes, uNF; uniform float uMole;
    ` + GL_ENV + `
    // vX: núcleo branco, soma (1) ou mistura (0), luz do lugar (<0 = brilha sozinho), maciez contra a cena
    void main(){ vec4 t=texture(uFx,vT); float a=t.a*vC.a; if(uMole>.5&&vX.w>.01){ float z=texture(uDepth,gl_FragCoord.xy/uRes).r;
      z=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); a*=clamp((z-1./gl_FragCoord.w)*2.2/vX.w,0.,1.); }
      if(a<.004) discard; vec3 c=t.rgb*t.rgb*vC.rgb; c=mix(c,vec3(max(max(vC.r,vC.g),vC.b)*.6+1.2),smoothstep(.55,1.,t.a)*vX.x);
      if(vX.z>=0.){ float s=floor(vX.z)/15., b=fract(vX.z); c*=(uAmb*1.15+uSunCol*.42)*s+vec3(1.3,1.02,.75)*b*b+.02; }
      vec3 n=fogged(vec3(0.),vP); float T=clamp(fogged(vec3(1.),vP).g-n.g,0.,1.); o=vec4(c*a*T+n*a*(1.-vX.y),a*(1.-vX.y)); }`;
  const V_PART = GL_HEAD + `layout(location=0) in vec4 iA; layout(location=1) in vec4 iB; layout(location=2) in vec4 iC; layout(location=3) in vec4 iD;
    uniform mat4 uVP; uniform vec3 uDirC, uCimC; uniform vec4 uCel[${NOMES.length}]; out vec3 vP; out vec2 vT; out vec4 vC, vX;
    void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1), k=q*2.-1.; vec3 p=iA.xyz; float L=dot(iB.xyz,iB.xyz), s=iA.w*.5;
      if(iB.y>900.){ float c=cos(iB.w), d=sin(iB.w); p+=vec3(k.x*c-k.y*d,0.,k.x*d+k.y*c)*s; }
      else if(L>1e-7){ vec3 r=cross(iB.xyz,p); float l=length(r); r=l>1e-5?r/l:uDirC; p+=r*k.x*s*iD.w+iB.xyz*k.y*.5; }
      else { float c=cos(iB.w), d=sin(iB.w); vec2 m=vec2(k.x*iD.w,k.y)*s; p+=uDirC*(m.x*c-m.y*d)+uCimC*(m.x*d+m.y*c); }
      vec4 u=uCel[int(iD.x)]; vP=p; vT=vec2(mix(u.x,u.z,q.x),mix(u.w,u.y,q.y)); vC=iC;
        vX=vec4(fract(iD.x),iD.y>.99?.62:iD.y,iD.z,clamp(iA.w*1.4,.15,1.6)*(iB.y>900.?0.:1.)); gl_Position=uVP*vec4(p,1.); }`;
  const V_FITA = GL_HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; layout(location=2) in vec4 aC; layout(location=3) in vec3 aX;
    uniform mat4 uVP; out vec3 vP; out vec2 vT; out vec4 vC, vX;
    void main(){ vP=aP; vT=aT; vC=aC; vX=vec4(aX.z,aX.x,-1.,aX.y); gl_Position=uVP*vec4(aP,1.); }`;
  const V_CIRC = GL_HEAD + `uniform mat4 uVP; uniform vec3 uCtr, uEx, uEy, uEz; uniform vec3 uMed; uniform float uSolto; out vec3 vP;
    const vec3 C[8]=vec3[8](vec3(-1,-1,-1),vec3(1,-1,-1),vec3(1,1,-1),vec3(-1,1,-1),vec3(-1,-1,1),vec3(1,-1,1),vec3(1,1,1),vec3(-1,1,1));
    const int I[36]=int[36](0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,3,6,2,3,7,6,1,2,6,1,6,5,0,4,7,0,7,3); const int J[6]=int[6](0,1,2,0,2,3);
    void main(){ vec3 q=uSolto>.5?C[J[gl_VertexID%6]]*vec3(1.,1.,0.):C[I[gl_VertexID]]; vP=uCtr+(uEx*q.x*uMed.x+uEy*q.y*uMed.y+uEz*q.z*uMed.z);
      gl_Position=uVP*vec4(vP,1.); }`;
  const F_CIRC = GL_HEAD + `in vec3 vP; out vec4 o; uniform sampler2D uFx, uDepth; uniform vec2 uRes; uniform mat4 uIVP;
    uniform vec3 uCtr, uEx, uEy, uEz, uMed, uCorC; uniform vec4 uParC, uParD, uCelC; uniform float uSolto, uPix;` + GL_ENV + `
    // uParC: tipo, progresso 0..1, tempo, alfa · uParD: raio, arco, largura, giro
    vec4 le(vec2 m, float g, float lod){ float c=cos(g), s=sin(g); m=vec2(m.x*c-m.y*s,m.x*s+m.y*c)*.965;
      return textureLod(uFx,mix(uCelC.xy,uCelC.zw,m*.5+.5),lod); }
    void main(){ vec3 p=vP; float fa=1.; if(uSolto<.5){ vec2 uv=gl_FragCoord.xy/uRes; vec4 a=uIVP*vec4(vec3(uv,texture(uDepth,uv).r)*2.-1.,1.); p=a.xyz/a.w;
      vec3 q=p-uCtr; if(any(greaterThan(abs(vec3(dot(q,uEx),dot(q,uEy),dot(q,uEz))),uMed))) discard; fa=smoothstep(uMed.z,uMed.z*.55,abs(dot(q,uEz))); }
      vec3 q=p-uCtr; vec2 m=vec2(dot(q,uEx),dot(q,uEy))/uParD.x;
        float r=length(m), an=atan(m.y,m.x), k=uParC.y, t=uParC.z, L=length(p), lod=max(0.,log2(L*uPix*256./uParD.x)); vec3 c=vec3(0.); float a=0.;
        int tp=int(uParC.x+.5);
      if(tp<4){ if(r>1.) discard; float ab=min(k*3.2,1.), giro=t*.55; float v=r>.705?le(m,giro,lod).a:r>.385?le(m,-giro*.8,lod).a:le(m,giro*1.7,lod).a;
        float re=r>.705?step(fract(an/6.2832+.5+t*.09),ab*1.02):r>.385?smoothstep(0.,.12,ab*1.25-r*1.05):smoothstep(.45,.9,ab);
          float fio=r>.705&&ab<1.?exp(-abs(fract(an/6.2832+.5+t*.09)-ab)*60.)*smoothstep(.7,.76,r)*smoothstep(1.,.95,r):0.;
        float sa=1.-smoothstep(.78,1.,k); v*=re; float pul=.85+.15*sin(t*7.); c=uCorC*(v*2.3*pul+fio*3.)+vec3(1.)*smoothstep(.72,1.,v)*.75;
          c+=uCorC*.30*(1.-r)*ab*(.6+.4*sin(t*3.)); c+=uCorC*exp(-abs(r-(1.-sa))*18.)*step(.001,1.-sa)*2.;
          a=min(1.,v*.9+fio)+.34*ab*smoothstep(1.,.93,r)*(1.-v); c*=sa; a*=sa; }
      else if(tp==4){ float e=1.-pow(1.-k,3.), w=uParD.z*(1.-k*.75)+.02, n=texture(uNoise,vec2(an*.95493,k*.3+r*.05)).r, d=(r-e*(1.-w*.4))/w;
        float b=smoothstep(-1.6,0.,d)*smoothstep(.35,.0,d); b*=mix(1.,smoothstep(.25,.62,n),smoothstep(0.,-1.1,d));
        float nu=smoothstep(-.28,-.06,d)*smoothstep(.2,.04,d); c=(uCorC*1.9*b+vec3(1.5)*nu)*(1.-k*k); a=max(b*.75,nu)*(1.-k*k); if(r>1.) discard; }
      else if(tp==5){ float ar=uParD.y; if(r>1.||(ar<6.2&&abs(an)>ar*.5)) discard;
        float bd=smoothstep(.93,.965,r)+(ar<6.2?smoothstep(.05,.03,(ar*.5-abs(an))*r):0.), ch=smoothstep(0.,-.02,r-k), fr=exp(-abs(r-k)*34.),
        li=.5+.5*sin((r*uParD.x*5.-t*7.)); bd=min(bd,1.); float pi=k>.82?.6+.4*sin(t*46.):1.; a=.16+.26*ch+.05*li;
        c=uCorC*(a+bd*1.6+fr*1.2)*pi+vec3(.8)*bd*.25*pi; a=(.36+.12*ch+.4*bd)*pi; }
      else { vec2 z=m*uParD.x/uMed.xy; float v=z.x*.5+.5, w=abs(z.y);
        float bd=max(smoothstep(.88,.95,w),smoothstep(1.-.12*uMed.y/uMed.x,1.-.05*uMed.y/uMed.x,abs(z.x))), sq=abs(fract(v*uMed.x/uMed.y*.55-t*1.2+w*.42)-.5),
        se=smoothstep(.2,.12,sq); c=uCorC*(.12+.22*step(v,k)+bd*1.6+se*.5*(1.-w*.4))*(k>.82?.6+.4*sin(t*46.):1.); a=.36+.3*bd; }
      vec3 n=fogged(vec3(0.),p); float T=clamp(fogged(vec3(1.),p).g-n.g,0.,1.); o=vec4(c*fa*uParC.w*T,a*fa*uParC.w*T); }`;
  let G = null, tempo = 0, Clima_ = null, vaoP, vbP, vaoF, vbF, ibF, vazio, tex = null, REN = null, cels;
  function monta(Rr) {
    const gl = Rr.gl; REN = Rr; Rr.P.fx_part = Rr.prog(V_PART, GL_HEAD + GL_MISTO); Rr.P.fx_fita = Rr.prog(V_FITA, GL_HEAD + GL_MISTO);
      Rr.P.fx_circ = Rr.prog(V_CIRC, F_CIRC); cels = new Float32Array(NOMES.flatMap(n => CEL[n]));
    vaoP = gl.createVertexArray(); vbP = gl.createBuffer(); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vbP);
      gl.bufferData(gl.ARRAY_BUFFER, INS.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); }
    vaoF = gl.createVertexArray(); vbF = gl.createBuffer(); ibF = gl.createBuffer(); gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, vbF);
      gl.bufferData(gl.ARRAY_BUFFER, fitas.byteLength, gl.DYNAMIC_DRAW);
      [[0, 3, 0], [1, 2, 12], [2, 4, 20], [3, 3, 36]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, FV * 4, o); });
    const q = MAXV / 4, ix = new Uint16Array(q * 6); for (let i = 0; i < q; i++) { const a = i * 4, b = i * 6; ix[b] = a; ix[b + 1] = a + 1;
      ix[b + 2] = a + 2; ix[b + 3] = a; ix[b + 4] = a + 2; ix[b + 5] = a + 3; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibF);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); vazio = gl.createVertexArray(); gl.bindVertexArray(null);
    Rr.atlasFx(pinta()); Rr.ganchos.fx.push(desenhaGL);
    // as letras são refeitas quando a fonte do jogo termina de chegar
    if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('80px "Reggae One"', '0123'),
      document.fonts.load('800 80px "M PLUS Rounded 1c"', 'ABC')]), new Promise(r => setTimeout(r, 8000))]).then(l => {
      if (l && l.some(f => f.length)) Rr.atlasFx(pinta()); }).catch(() => {});
  }
  // copia a profundidade da cena para as partículas macias e os círculos projetados
function profundidade(Rr) { const gl = Rr.gl; if (Rr.q.simples) return false; if (Rr.copiaCena) { if (!Rr.copiou) Rr.copiaCena(false); Rr.bind(5, gl.TEXTURE_2D, Rr.copy.d); return true;
  } const m = Rr.main, c = Rr.copy; if (!m || !c || !c.d) return false; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, m.f);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, c.f); gl.blitFramebuffer(0, 0, Rr.w, Rr.h, 0, 0, Rr.w, Rr.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); Rr.bind(5, gl.TEXTURE_2D, c.d); return true; }
  const ez = [0, 1, 0], ex = [1, 0, 0], ey = [0, 0, 1], md = [1, 1, 1], ct = [0, 0, 0], pc = [0, 0, 0, 0], pd = [0, 0, 0, 0], cc = [0, 0, 0];
  function desenhaGL(Rr, s) {
    const gl = Rr.gl, cam = s.cam; if (!np && !nv && !decal.length) return; const mole = profundidade(Rr); Rr.bind(9, gl.TEXTURE_2D, Rr.fxT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
    if (decal.length) { const M = Rr.env.uVP, pix = 2 / (Math.hypot(M[1], M[5], M[9]) * Rr.h); Rr.use('fx_circ', { uDepth: 5, uFx: 9, uPix: pix });
      gl.bindVertexArray(vazio);
      for (const q of decal) { const solto = q.n || !mole; if (q.n) { const l = Math.hypot(...q.n) || 1; ez[0] = q.n[0] / l; ez[1] = q.n[1] / l;
        ez[2] = q.n[2] / l; const v = Math.abs(ez[1]) > .98, a = v ? 1 : ez[2], c = v ? 0 : -ez[0], h = v ? 1 : Math.hypot(a, c) || 1; ex[0] = a / h;
        ex[1] = 0; ex[2] = c / h; ey[0] = ez[1] * ex[2] - ez[2] * ex[1]; ey[1] = ez[2] * ex[0] - ez[0] * ex[2]; ey[2] = ez[0] * ex[1] - ez[1] * ex[0];
        } else { ez[0] = 0; ez[1] = 1; ez[2] = 0; const c = Math.cos(q.yaw), n = Math.sin(q.yaw); ex[0] = -n; ex[1] = 0; ex[2] = -c; ey[0] = c; ey[1] = 0;
        ey[2] = -n; }
        const fx = q.tipo === 6; md[0] = fx ? q.comp / 2 : q.raio; md[1] = fx ? q.larg / 2 : q.raio; md[2] = solto ? .01 : 2.2; let x = q.x, y = q.y, z = q.z;
          if (q.segue) { x = q.segue.x; y = q.segue.y; z = q.segue.z; } if (fx) { x += ex[0] * q.comp / 2; z += ex[2] * q.comp / 2; } ct[0] = x - cam[0];
          ct[1] = y - cam[1] + (solto && !q.n ? .06 : 0); ct[2] = z - cam[2]; cc[0] = q.r; cc[1] = q.g; cc[2] = q.b; pc[0] = q.tipo;
          pc[1] = Math.min(1, q.t / q.dur); pc[2] = q.t * q.vel; pc[3] = q.forca * Math.min(1, (q.dur - q.t) / Math.min(.2, q.dur * .3));
          pd[0] = fx ? 1 : q.raio; pd[1] = q.arco; pd[2] = q.larg; pd[3] = 0;
        if (solto) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST); if (!solto) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
          } Rr.set({ uCtr: ct, uEx: ex, uEy: ey, uEz: ez, uMed: md, uCorC: cc, uParC: pc, uParD: pd, uSolto: solto ? 1 : 0,
          uCelC: CEL['circ' + Math.min(3, q.tipo)] }); gl.drawArrays(gl.TRIANGLES, 0, solto ? 6 : 36); if (!solto) { gl.cullFace(gl.BACK);
          gl.disable(gl.CULL_FACE); } } gl.enable(gl.DEPTH_TEST); }
    if (np) { gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, vbP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, INS, 0, np * 16);
      Rr.use('fx_part', { uDepth: 5, uFx: 9, uMole: mole ? 1 : 0, uDirC: DR, uCimC: CM, uCel: cels }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, np); }
    if (nv) { gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, vbF); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fitas, 0, nv * FV);
      Rr.use('fx_fita', { uDepth: 5, uFx: 9, uMole: mole ? 1 : 0 }); if (nNum) gl.drawElements(gl.TRIANGLES, nNum * 1.5, gl.UNSIGNED_SHORT, 0);
      if (nv > nNum) { gl.disable(gl.DEPTH_TEST); gl.drawElements(gl.TRIANGLES, (nv - nNum) * 1.5, gl.UNSIGNED_SHORT, nNum * 3); gl.enable(gl.DEPTH_TEST); } }
    gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }

  // ---------- marcas luz_fx e chamas de blocos por perto ----------
  const EMI = []; const FOGOS = new Set([ID.tocha, ID.braseiro, ID.caldeirao]), idx = new Map(); let vezE = 0;
  function acha() {
    EMI.length = 0; const Pl = G.player, W = G.world, X = Pl.x, Z = Pl.z;
      for (const m of W.marcasPerto(X, Z, 56, 'luz_fx')) { const d = (m.x - X) ** 2 + (m.z - Z) ** 2 + (m.y - Pl.y) ** 2;
      EMI.push({ x: m.x, y: m.y, z: m.z, tipo: m.tipo || 'fogueira', d, ac: R(), esc: m.esc || 1, rot: m.rot || 0 }); }
    const cx_ = Math.floor(X / 16), cz_ = Math.floor(Z / 16); let feitos = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2;
      i++) { const c = W.ch.get((cx_ + i) * 65536 + cz_ + j); if (!c || !c.b) continue; const k = c.cx + ',' + c.cz; let q = idx.get(k);
      if ((!q || q.v !== c.v) && feitos < 2) { feitos++; q = { v: c.v, l: [] }; const b = c.b, y1 = Math.min(CH, (c.hi || CH) + 1) << 8;
      for (let n = Math.max(0, c.lo || 0) << 8; n < y1;
      n++) if (FOGOS.has(b[n])) q.l.push([c.cx * 16 + (n & 15) + .5, n >> 8, c.cz * 16 + (n >> 4 & 15) + .5, b[n]]); idx.set(k, q);
      if (idx.size > 80) idx.delete(idx.keys().next().value);
      } if (q) for (const f of q.l) { const d = (f[0] - X) ** 2 + (f[2] - Z) ** 2 + (f[1] - Pl.y) ** 2;
      if (d < 700) EMI.push({ x: f[0], y: f[1], z: f[2], tipo: f[3] === ID.tocha ? 'tocha' : f[3] === ID.braseiro ? 'braseiro' : 'pocao', d, ac: R(),
      esc: 1 }); } }
    EMI.sort((a, b) => a.d - b.d); if (EMI.length > 26) EMI.length = 26;
  }
  const TAXA = { fogueira: 16, vapor: 7, fagulha: 2.4, petala: 2.2, fonte: 34, magia: 6, tocha: 3.5, braseiro: 9, pocao: 2.5 };
  function emite(dt) {
    for (const m of EMI) { m.ac += dt * (TAXA[m.tipo] || 4) * (m.d > 900 ? .5 : 1); while (m.ac > 1) { m.ac--; const { x, y, z, esc: s } = m;
      switch (m.tipo) {
      case 'fogueira': P.fogo(x, y + .25, z, { n: .16, r: .3 }, 1.15 * s); if (R() < .12) P.fumaca(x, y + 1.2, z, { n: .34 }, .9 * s); break;
      case 'braseiro': P.fogo(x, y + .8, z, { n: .16, r: .16 }, .72); if (R() < .05) P.fumaca(x, y + 1.6, z, { n: .3 }, .5); break;
      case 'tocha': P.fogo(x, y + .78, z, { n: .15, r: .03 }, .32); break;
      case 'vapor': P.vapor(x, y + .1, z, { n: .25 }, 1.1 * s); break;
      case 'fagulha': P.faisca(x, y, z, { n: .5 }, .8 * s); if (R() < .25) clarao(x, y, z, .8, [1, .8, .4], 'estrela', .1); break;
      case 'petala': P.petala(x + e(-3, 3), y + e(0, 3), z + e(-3, 3), { n: .12 }, 1); break;
      case 'fonte': { const p = novo(x + e(-.06, .06), y, z + e(-.06, .06)); const a = R() * 6.283, v = e(.7, 1.5) * s; p.vx = Math.cos(a) * v;
        p.vz = Math.sin(a) * v; p.vy = e(5, 6.4) * Math.sqrt(s); p.vida = 1.1; p.tam = e(.09, .17); p.tam2 = .07; p.cel = 'gota'; p.soma = .35;
        p.cor = [.72, .92, 1]; p.forca = 1.4; p.estica = .035; p.grav = 11; p.colide = 2; nasce(p); break; }
      case 'pocao': { const p = junto(x, y + .8, z, .22); p.vy = .7; p.vida = .9; p.tam = .14; p.tam2 = .2; p.cel = 'bolha'; p.cor = [.4, 1, .7];
        p.forca = 1.6; p.curva = 3; nasce(p); break; }
      default: P.eter(x, y + .4, z, { n: .1 }, 1.1 * s); } } }
  }

  // ---------- eventos de base ----------
  const corBloco = b => (BLOCKS[b] && BLOCKS[b].col || [200, 190, 180]).map(v => v / 255), pe = () => { const Pl = G.player, W = G.world;
    let b = W.em(Pl.x, Pl.y - .2, Pl.z); if (!(b > 0)) b = W.em(Pl.x, Pl.y + .1, Pl.z); return b > 0 ? b : 2; };
  const CORD = { fogo: [1, .55, .2], gelo: [.6, .9, 1], raio: [1, .92, .45], sombra: [.78, .5, 1], luz: [1, .95, .65], vento: [.65, 1, .86],
    agua: [.5, .78, 1], terra: [.95, .75, .45], eter: [.84, .62, 1], veneno: [.7, 1, .35], natureza: [.62, 1, .5], ruido: [1, .5, .92] };
  Bus.on('quebrou', (x, y, z, b) => { if (!G || !BLOCKS[b]) return; const B = BLOCKS[b], pl = KIND[b] === K.CROSS || KIND[b] === K.FLAT; if (LIQ[b]) return;
    if (pl || B.fofo) { P.folha(x + .5, y + .4, z + .5, { cor: B.tint ? [.5, .82, .34] : corBloco(b), n: pl ? .8 : 1.4 }, .8); if (pl) return;
    } const n = quantos(B.fofo ? 4 : 15); for (let i = 0; i < n;
    i++) estilhaco(x + e(.15, .85), y + e(.15, .85), z + e(.15, .85), e(-2.6, 2.6), e(1.6, 6), e(-2.6, 2.6), e(.10, .25), b, e(.6, 1.2));
    if (!B.fofo) baforada(x + .5, y + .4, z + .5, quantos(3), .5, .9, corBloco(b).map(v => .35 + v * .6), null, .4);
    if (B.snd === 'vidro') P.estrela(x + .5, y + .5, z + .5, { cor: corBloco(b), n: .7 }, .8); });
  Bus.on('lasca', h => { if (!G || !BLOCKS[h.b]) return;
    const n = h.n, c = [h.x + .5 + n[0] * .53, h.y + .5 + n[1] * .53, h.z + .5 + n[2] * .53], pl = KIND[h.b] === K.CROSS; for (let i = 0, m = quantos(4);
    i < m; i++) { const a = [n[0] ? 0 : e(-.35, .35), n[1] ? 0 : e(-.35, .35), n[2] ? 0 : e(-.35, .35)]; if (pl) continue;
    estilhaco(c[0] + a[0], c[1] + a[1], c[2] + a[2], n[0] * 2 + e(-1.3, 1.3), n[1] * 2 + e(.4, 2.6), n[2] * 2 + e(-1.3, 1.3), e(.06, .13), h.b, e(.4, .8));
    } if (BLOCKS[h.b].tool === 'pic') fagulhas(...c, quantos(3), 3, [1, .8, .4], null, .6); });
  Bus.on('colocou', (x, y, z, id) => { if (!G) return; for (let i = 0, n = quantos(6); i < n;
    i++) { const a = i / n * 6.283, p = novo(x + .5 + Math.cos(a) * .62, y + .08, z + .5 + Math.sin(a) * .62); p.vx = Math.cos(a) * 1.2;
    p.vz = Math.sin(a) * 1.2; p.vy = .4; p.vida = e(.25, .42); p.tam = .16; p.tam2 = .3; p.cel = IDC.fumaca0 + (i & 3); p.soma = 0; p.luz = 1;
    p.cor = [.92, .9, .88]; p.arrasto = 3; nasce(p); } });
  Bus.on('passo', f => { if (!G || f < .8 && R() < .5) return; const Pl = G.player, b = pe(), B = BLOCKS[b]; if (!B) return;
    if (LIQ[b]) { P.respingo(Pl.x, Math.floor(Pl.y) + .9, Pl.z, { n: .5 }, .6); return;
    } if (B.snd === 'folha') P.folha(Pl.x, Pl.y + .1, Pl.z, { n: .3, cor: B.tint ? [.5, .82, .34] : corBloco(b) }, .5);
    if (B.snd !== 'metal' && B.snd !== 'vidro') P.passo(Pl.x + Math.sin(Pl.yaw) * .2, Pl.y, Pl.z + Math.cos(Pl.yaw) * .2,
    { cor: corBloco(b).map(v => .4 + v * .55), n: f }, B.snd === 'areia' || B.snd === 'neve' ? 1.35 : 1); });
  Bus.on('pousou', v => { if (!G || v < 6) return; const Pl = G.player, c = corBloco(pe()).map(q => .4 + q * .55), k = clamp((v - 6) / 14, 0, 1);
    baforada(Pl.x, Pl.y + .1, Pl.z, quantos(4 + k * 8), .36 + k * .4, 2 + k * 3, c, null, .4);
    if (v > 15) { onda(Pl.x, Pl.y + .1, Pl.z, { raio: 2 + k * 3, cor: [.95, .95, 1], dur: .4 }); if (G.treme) G.treme(.3 + k * .5); } });
  Bus.on('pulou', () => { if (G) P.passo(G.player.x, G.player.y, G.player.z, { cor: corBloco(pe()).map(v => .4 + v * .55), n: 1.4 }); });
  Bus.on('feriu', (q, g) => { if (!G) return;
    const s = clamp(Math.max(q.w * 1.6, q.h * .5) * (q.escala || 1), .5, 3), y = q.y + q.h * .62, c = g.elem && ELEM[g.elem] || ELEM.fisico;
    numero(q.x, q.y + q.h + .25, q.z, g.dano, { crit: g.crit, cor: g.crit ? undefined : g.elem && CORD[g.elem] || [1, 1, 1], tam: g.fraco ? 1.25 : 1 });
    if (g.fraco && !g.crit) clarao(q.x, y, q.z, 2 * s, c, 'explosao', .22, 2); let dx = 0, dz = 0; if (g.de) { dx = g.de.x - q.x; dz = g.de.z - q.z;
    const l = Math.hypot(dx, dz) || 1; dx *= q.w / l; dz *= q.w / l;
    } P[g.crit ? 'critico' : 'impacto'](q.x + dx, y, q.z + dz, { cor: c, n: .8 }, .65 + s * .3); });
  Bus.on('jogador-ferido', g => { if (!G) return; const Pl = G.player; if (!g.imune) numero(Pl.x, Pl.y + 2, Pl.z, g.dano, { cor: [1, .32, .3], tam: 1.05 }); else if (Criativo.op.mostra) numero(Pl.x, Pl.y + 2, Pl.z, `(${g.dano})`, { cor: [.72, .86, 1], tam: .9 });
    P.impacto(Pl.x, Pl.y + 1.1, Pl.z, { cor: g.elem && ELEM[g.elem] || [1, .3, .3], n: .7 }, .8); });
  Bus.on('morreu', q => { if (!G || q.tipo === 'item') return; const s = clamp(Math.max(q.w * 1.8, q.h * .6) * (q.escala || 1), .5, 4);
    P.morte(q.x, q.y + q.h * .5, q.z, { cor: q.def && q.def.elem && ELEM[q.def.elem] || undefined }, s);
    if (s > 2) { P.explosao(q.x, q.y + q.h * .5, q.z, { cor: [.75, .5, 1], n: .7 }, s * .5); } });
  Bus.on('curou', (q, n) => { if (!G || !q) return;
    if (n >= 1) numero(q.x, q.y + (q.h || 1.7) + .25, q.z, '+' + Math.round(n), { cor: [.45, 1, .55], vx: 0 });
    if (n >= 3) P.cura(q.x, q.y + .05, q.z, null, clamp((q.w || .3) * 3, .7, 2)); });
  Bus.on('pegou', id => { if (G) P.pegou(G.player.x, G.player.y + 1.1, G.player.z, { cor: id < 256 ? corBloco(id).map(v => .5 + v * .5) : undefined }); });
  Bus.on('comeu', it => { if (G) { const Pl = G.player, d = Pl.dir();
    P.comer(Pl.x + d[0] * .35, Pl.y + 1.4, Pl.z + d[2] * .35, { cor: it && it.col ? it.col.map(v => v / 255) : undefined }); } });
  Bus.on('nivel', () => { if (G) P.nivel(G.player.x, G.player.y + .05, G.player.z, null, 1); });

  Reg.programas.push(() => [[V_PART, GL_HEAD + GL_MISTO], [V_FITA, GL_HEAD + GL_MISTO], [V_CIRC, F_CIRC]]);
  Reg.sistema.push({ nome: 'fx', ordem: 80,
    inicia(g) { G = g; Clima_ = typeof Clima !== 'undefined' ? Clima : null; monta(g.R); },
    novo() { np = ne = 0; vivos.length = decal.length = NUM.length = EMI.length = 0; rastros.clear(); idx.clear(); for (const q of LZ) q.dur = 0;
      }, saiDim() { this.novo(); },
    atualiza(g, dt) { G = g; tempo += dt; dens = { nao: .22, baixa: .5, media: .75, alta: 1, ultra: 1.2 }[Graf.v('part')] || 1; anda(dt); andaE(dt); emite(dt);
      for (const q of LZ) if (q.t < q.dur) q.t += dt; for (const L of [vivos, decal, NUM]) for (let i = 0; i < L.length; i++) { const q = L[i]; q.t += dt;
      if (q.t >= q.dur) { L.splice(i--, 1); continue; } if (L === NUM) { q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; } } },
    devagar(g) { if (g.state !== 'titulo' && g.ready) acha(); },
    desenha(g, Rr, cam) {
      if (!REN) return; cx = cam[0]; cy = cam[1]; cz = cam[2]; enche(cam); nv = 0; const f = g.camDir, l = Math.hypot(f[0], f[2]) || 1; DR[0] = -f[2] / l;
        DR[1] = 0; DR[2] = f[0] / l; CM[0] = DR[1] * f[2] - DR[2] * f[1]; CM[1] = DR[2] * f[0] - DR[0] * f[2]; CM[2] = DR[0] * f[1] - DR[1] * f[0];
      for (const q of vivos) { const k = q.t / q.dur; if (q.tipo === 1) desCorte(q, k); else if (q.tipo === 2) desRaio(q, k);
        else if (q.tipo === 3) desFeixe(q); else desColuna(q, k); } for (const [k, q] of rastros) desRastro(k, q); nNum = nv;
        if (!document.body.classList.contains('semhud')) desNumeros(); if (ne) desenhaE(Rr, cam);
      for (const q of LZ) if (q.t < q.dur) { const k = Math.max(0, 1 - q.t / q.dur); q.c[0] = q.b[0] * k; q.c[1] = q.b[1] * k; q.c[2] = q.b[2] * k;
        g.pl.push(q); } let nl = 0; for (const m of EMI) if (nl < 2 && m.tipo === 'fogueira' && m.d < 900) {
        const q = m.l || (m.l = { x: m.x, y: m.y + .9, z: m.z, r: 9, c: [0, 0, 0] }),
        b = .85 + .1 * Math.sin(tempo * 11 + m.x) + .08 * Math.sin(tempo * 23 + m.z); q.c[0] = 1.5 * b; q.c[1] = .72 * b; q.c[2] = .26 * b; g.pl.push(q);
        nl++; }
    } });
  return { solta, parte, corte, circulo, raio, feixe, onda, coluna, rastro, numero, luz, elem: ELEM, cel: CEL, presets: P, get vivas() { return np;
    }, get densidade() { return dens; }, decalques: decal, emissores: EMI, estilhaco, idCel: IDC, profundidade, get direita() { return DR;
    }, get cima() { return CM; } };
})();
