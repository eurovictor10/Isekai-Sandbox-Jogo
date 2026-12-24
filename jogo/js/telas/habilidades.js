// Isekai Sandbox — habilidades: um céu de cinco constelações que gira quando se troca de ramo. Cada nó aprendido acende a linha até ele.
'use strict';
(() => {
const T = Telas, { el, limpa, icone, som } = T, TAU = Math.PI * 2;
const RAMOS = {
  lamina: ['Lâmina', [255, 122, 106], 'O caminho de quem fica na frente. Golpes largos, corpo firme.', 'espada'],
  arcano: ['Arcano', [150, 140, 255], 'Fogo, gelo, raio e luz. Paciência é um feitiço também.', 'especial'],
  pacto: ['Pacto', [84, 224, 176], 'Criaturas que atendem pelo nome. Trate bem todas elas.', 'bicho'],
  engenho: ['Engenho', [255, 184, 82], 'Vapor, torretas e a certeza de que mais um parafuso resolve.', 'bigorna'],
  vento: ['Vento', [120, 222, 255], 'Arco, adagas e nunca estar onde o golpe cai.', 'bota'],
};
const doRPG = () => {
  const R = typeof RPG !== 'undefined' && RPG.RAMOS;
  if (R) for (const k in RAMOS) if (R[k]) {
    RAMOS[k][2] = R[k].frase || RAMOS[k][2]; RAMOS[k][4] = R[k].constelacao;
    if (/^#\w{6}$/.test(R[k].cor)) { const h = parseInt(R[k].cor.slice(1), 16); RAMOS[k][1] = [h >> 16, h >> 8 & 255, h & 255]; }
  }
};
const ORD = Object.keys(RAMOS), CASAS = ['R', 'F', 'Z', 'X', 'G'];
const cor = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, mis = (c, k) => c.map(v => Math.round(v + (255 - v) * k));
let G = null, S = null;                                          // S: estado da tela aberta

// ---------- disposição: cada ramo é um braço que sai do centro ----------
function monta() {
  const N = {}; ORD.forEach((r, i) => {
    const L = Object.entries(Reg.no).filter(([, n]) => n.ramo === r);
    if (!L.length) return;
    const xy = n => n.pos ? n.pos : [n.x ?? 0, n.y ?? 0], xs = L.map(([, n]) => xy(n)[0]), ys = L.map(([, n]) => xy(n)[1]);
    const cem = Math.max(...xs, ...ys) > 24, x0 = cem ? 0 : Math.min(...xs), x1 = cem ? 100 : Math.max(...xs), y0 = cem ? 0 : Math.min(...ys),
        y1 = cem ? 100 : Math.max(...ys), raiz = L.filter(([, n]) => !(n.req || []).length).map(([, n]) => xy(n)[1]), inv = raiz.length &&
        raiz.reduce((a, b) => a + b, 0) / raiz.length > (y0 + y1) / 2; // aceita árvore que cresce para cima ou para baixo
    const a = i / ORD.length * TAU, c = Math.cos(a), s = Math.sin(a);
    for (const [k, n] of L) { const [x, y] = xy(n), u = x1 > x0 ? (x - x0) / (x1 - x0) * 2 - 1 : 0, v0 = y1 > y0 ? (y - y0) / (y1 - y0) : .5,
        v = inv ? 1 - v0 : v0, h = h01(k.length, i, x * 7 + y * 13 | 0, 5) - .5, q = u * (cem ? 330 : 205) + h * (cem ? 14 : 26), d = 250 +
        v * 560 + h * 20;
      N[k] = { k, n, r, i, x: q * c + d * s, y: q * s - d * c, sup: ehSuprema(n), nasce: 0 }; }
  }); return N;
}
const mag = n => n.magia && Reg.magia[n.magia] || null, ehSuprema = n => { const m = mag(n); return !!(n.suprema || m && m.tipo === 'suprema'); };
const nivel = k => (G.player.nos || {})[k] || 0, maxDe = n => n.max || 1;
function pode(k) {                                               // → { ok, motivo }
  const n = Reg.no[k], P = G.player;
  if (nivel(k) >= maxDe(n)) return { ok: false, motivo: 'Já está no nível máximo' };
  const f = (n.req || []).filter(r => !nivel(r));
  if (f.length) return { ok: false, preso: 1, motivo: 'Precisa de: ' + f.map(r => Reg.no[r] ? Reg.no[r].nome : r).join(' e ') };
  if (typeof RPG !== 'undefined' && RPG.motivo) { const m = RPG.motivo(k); return { ok: !m, motivo: m }; }
  const c = n.custo || 1;
  if ((P.pontos || 0) < c) return { ok: false, motivo: `Faltam ${c - (P.pontos || 0)} ${c - (P.pontos || 0) === 1 ? 'ponto' : 'pontos'}` };
  if (n.nivel && (P.nivel || 1) < n.nivel) return { ok: false, motivo: `Pede nível ${n.nivel}` };
  return { ok: true };
}

// ---------- a tela ----------
Reg.tela.habilidades = {
  abre(g) {
    G = g; doRPG();
    const P = G.player, c = T.casca(G, 'habilidades',
      {
        titulo: 'Habilidades', sub: 'O céu guarda o que você já aprendeu', pe: [['Arraste', 'mover o céu'], ['Roda', 'aproximar'],
          ['1–5', 'ramos'], ['0', 'céu inteiro'], ['Enter', 'aprender']]
      }), cv = el('canvas.hb-ceu', { 'aria-label': 'Constelações de habilidades', tabindex: '0' });
    S = { c, cv, g: cv.getContext('2d'), nos: monta(), cam: { x: 0, y: 0, z: .1, r: 0 }, alvo: null, sel: null, sobre: null, ramo: null, fx: [],
      t0: performance.now(), pont: new Map(), vivo: true, est: null };
    S.lado = el('aside.painel.hb-ficha'); S.ramos = el('div.hb-ramos'); S.casas = el('div.hb-casas');
    S.pts = el('div.hb-pts'); c.append(cv, S.ramos, S.pts, S.casas, S.lado); entradas(cv); mede();
    S.obs = new ResizeObserver(mede); S.obs.observe(cv);
    foca(RAMOS[P.classe] ? P.classe : null, true);
    S.cam = { ...S.alvo, z: S.alvo.z * .5, r: S.alvo.r - .5 };
    lateral();
    if (S.ramo) {
      const p = Object.values(S.nos).filter(q => q.r === S.ramo).sort((a, b) => (pode(b.k).ok - pode(a.k).ok) || nivel(a.k) - nivel(b.k))[0];
      if (p && !baixo()) escolhe(p.k, true);
    }
    ficha(); requestAnimationFrame(quadro);
  },
  fecha() { if (S) { S.vivo = false; S.obs.disconnect(); S = null; } T.fechaCasca(); },
  // controle: o direcional anda de estrela em estrela, o manche direito move o céu, os gatilhos trocam de ramo
  controle(k, dt) {
    if (!S || noPainel() || Math.hypot(k.rx, k.ry) < .08) return 0; const m = S.cam, a = Math.cos(-m.r), b = Math.sin(-m.r), X = k.rx * 760 * dt / m.z, Y = k.ry * 760 * dt / m.z, L = 1150;
    S.alvo = null; m.x = clamp(m.x + X * a - Y * b, -L, L); m.y = clamp(m.y + X * b + Y * a, -L, L); return 2;
  },
  direcao(dx, dy) { if (!S || noPainel()) return false; vizinho(dx, dy); return true; },
  modo() { if (S) ficha(); },
  botao(b) {
    if (!S) return false; const p = noPainel(), fichaB = () => S.lado.querySelector('.hb-t,.hb-acao button:not([disabled])');
    if (b === 'ok') { if (p) return false; if (!S.sel) vizinho(0, 0); else if (!pode(S.sel).ok && fichaB()) Controle.foca(fichaB()); else aprende(); return true; }
    if (b === 'X') { const q = fichaB(); if (p || !q) Controle.foca(S.cv, true); else Controle.foca(q); return true; }
    if (b === 'volta' && p) { Controle.foca(S.cv, true); return true; }
    if (b === 'LT' || b === 'RT') {
      const i = ORD.indexOf(S.ramo), r = ORD[(i + (b === 'RT' ? 1 : i < 0 ? 0 : -1) + ORD.length) % ORD.length]; foca(r); Controle.foca(S.cv, true);
      const q = Object.values(S.nos).filter(x => x.r === r).sort((x, y) => (pode(y.k).ok - pode(x.k).ok) || nivel(x.k) - nivel(y.k))[0]; if (q) escolhe(q.k, true); return true;
    }
    if (b === 'R3') { foca(S.ramo ? null : S.sel ? S.nos[S.sel].r : ORD[0]); return true; }
    return false;
  },
  tecla(g, k, e) {
    if (/^Digit[1-5]$/.test(k)) { foca(ORD[+k[5] - 1]); return true; }
    if (k === 'Digit0' || k === 'Backspace') { foca(null); return true; }
    if (k === 'Enter' && S.sel && !(document.activeElement && document.activeElement.closest('.hb-ficha,.hb-casas,.hb-ramos,.tl-topo'))) {
      aprende(); return true;
    }
    const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (s && !(document.activeElement && document.activeElement.closest('.hb-ficha,.hb-casas,.hb-ramos,.tl-topo'))) {
      vizinho(...s); return true;
    }
    const i = { KeyR: 0, KeyF: 1, KeyZ: 2, KeyX: 3, KeyG: 4 }[k]; if (i !== undefined && S.sel && atribui(S.sel, i)) return true;
    return T.teclas(G, k, e, { volta: () => { if (S.sel && baixo()) { escolhe(null); return true; } return false; } });
  },
};
const noPainel = () => !!(document.activeElement && document.activeElement.closest('.hb-ficha,.hb-casas,.hb-ramos,.tl-topo'));
const teclaDe = i => Controle.on ? el('i.ctl-k', { html: Controle.glifos(Controle.casa(i)) }) : null, naTecla = i => Controle.on ? `em ${Controle.nomeCasa(i)}` : `na tecla ${CASAS[i]}`;
const baixo = () => innerWidth < 900 || innerHeight < 520;
const mede = () => {
  if (!S) return;
  const r = S.cv.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1);
  S.w = r.width; S.h = r.height; S.d = d; S.cv.width = Math.max(2, r.width * d | 0);
  S.cv.height = Math.max(2, r.height * d | 0); S.fundo = null; if (S.alvo) foca(S.ramo, true);
};
// área livre do céu, descontando os painéis que ficam por cima
const livreDe = sel => {
  if (!baixo()) { const z = T.escala(); return { x: 210 * z, y: 0, w: S.w - 582 * z, h: S.h - 84 * z }; } const f = sel ? S.lado : null;
  if (innerHeight > innerWidth) return { x: 0, y: 60, w: S.w, h: S.h - 60 - (f ? f.offsetHeight + 72 : 150) };
  return { x: 60, y: 0, w: S.w - 60 - (f ? f.offsetWidth + 10 : 0), h: S.h - 56 };
};
const area = () => S.A || (S.A = livreDe(S.sel));                // desliza até a área livre do momento, sem pulo
function foca(r, mudo) {
  if (!S) return; S.ramo = r; const A = livreDe(S.sel); if (!r) S.alvo = { x: 0, y: 0, z: Math.min(A.w / 2050, A.h / 2050), r: 0 };
  else {
    const i = ORD.indexOf(r), a = i / ORD.length * TAU, d = 535;
    S.alvo = { x: Math.sin(a) * d, y: -Math.cos(a) * d, z: Math.min(A.w / 700, A.h / 860), r: -a };
  }
  if (!mudo) { som('click'); lateral(); }
}
const naTela = (x, y) => {
  const c = S.cam, A = area(), a = Math.cos(c.r), b = Math.sin(c.r), X = (x - c.x) * c.z, Y = (y - c.y) * c.z;
  return [A.x + A.w / 2 + X * a - Y * b, A.y + A.h / 2 + X * b + Y * a];
};
const raioDe = q => (q.sup ? 40 : 29) * clamp(S.cam.z * 1.05, .34, 1.35);
const acha = (x, y) => {
  let m = null, md = 1e9;
  for (const k in S.nos) {
    const q = S.nos[k], [a, b] = naTela(q.x, q.y), d = Math.hypot(a - x, b - y);
    if (coberto(a, b) < .5 && d < Math.max(24, raioDe(q) + 6) && d < md) { md = d; m = q; }
  }
  return m;
};
// Quanto um ponto do céu está debaixo de um painel: 0 livre, 1 coberto. O desenho se apaga ali e o clique não pega
const coberto = (x, y) => {
  const A = area(); return Math.max(smooth(34, -6, x - A.x), smooth(-10, 26, y - A.y - A.h), smooth(-6, 30, x - A.x - A.w));
};
function vizinho(dx, dy) {
  const o = S.sel && S.nos[S.sel];
  if (!o) { const p = Object.values(S.nos).find(q => q.r === (S.ramo || ORD[0])); if (p) escolhe(p.k); return; }
  const [x, y] = naTela(o.x, o.y); let m = null, md = 1e9;
  for (const k in S.nos) {
    const q = S.nos[k]; if (q === o) continue;
    const [a, b] = naTela(q.x, q.y), f = (a - x) * dx + (b - y) * dy, l = Math.abs((a - x) * dy) + Math.abs((b - y) * dx);
    if (f < 8) continue; const d = f + l * 1.9;
    if (d < md) { md = d; m = q; }
  }
  if (m) { escolhe(m.k); if (m.r !== S.ramo && S.ramo) foca(m.r); }
}
function escolhe(k, mudo) {
  const antes = S.sel; S.sel = k; if (!mudo) som('click'); ficha();
  if (baixo()) {                                                 // no celular a ficha cobre parte do céu: a estrela vai para o que sobrou
    if (k) { const q = S.nos[k], c = S.alvo || S.cam; S.alvo = { ...c, x: q.x, y: q.y, z: Math.max(c.z, .6) }; }
    else if (antes) foca(S.ramo, true);
  } else if (k && !mudo) {
    const q = S.nos[k], [a, b] = naTela(q.x, q.y);
    if (coberto(a, b) > 0) S.alvo = { ...S.cam, x: lerp(S.cam.x, q.x, .7), y: lerp(S.cam.y, q.y, .7) };
  }
}

function entradas(cv) {
  let ini = null; const P2 = () => [...S.pont.values()];
  cv.addEventListener('pointerdown',
    e => {
      cv.setPointerCapture(e.pointerId);
      S.pont.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      const l = P2();
      ini = { x: e.offsetX, y: e.offsetY, cam: { ...S.cam }, andou: false, d: l.length > 1 ? Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y) : 0 };
    });
  cv.addEventListener('pointermove', e => { const p = S.pont.get(e.pointerId);
  if (!p) {
    const q = acha(e.offsetX, e.offsetY);
    if (q !== S.sobre) { S.sobre = q; cv.style.cursor = q ? 'pointer' : 'grab'; if (q) som('passa'); }
    return;
  }
  p.x = e.offsetX; p.y = e.offsetY; const l = P2();
    if (l.length > 1 && ini.d) {
      const d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y); S.cam.z = clamp(ini.cam.z * d / ini.d, .16, 2.2);
      S.alvo = null; ini.andou = true; return;
    }
    const dx = e.offsetX - ini.x, dy = e.offsetY - ini.y; if (!ini.andou && Math.hypot(dx, dy) < 6) return;
    ini.andou = true; cv.style.cursor = 'grabbing'; S.alvo = null;
    const c = ini.cam, a = Math.cos(-c.r), b = Math.sin(-c.r), X = dx / c.z, Y = dy / c.z, L = 1150;
    S.cam.x = clamp(c.x - (X * a - Y * b), -L, L); S.cam.y = clamp(c.y - (X * b + Y * a), -L, L); });
  const sai = e => {
    const era = S.pont.delete(e.pointerId); cv.style.cursor = 'grab';
    if (era && ini && !ini.andou && e.type === 'pointerup') {
      const q = acha(e.offsetX, e.offsetY);
      if (q) { if (S.ramo !== q.r && S.cam.z < .55) foca(q.r); escolhe(q.k); } else if (S.sel && baixo()) escolhe(null);
      else if (S.cam.z < .55) {
        const c = S.cam, A = area(), a = Math.atan2(e.offsetX - A.x - A.w / 2, -(e.offsetY - A.y - A.h / 2)) - c.r,
            i = ((Math.round(a / TAU * 5) % 5) + 5) % 5;
        foca(ORD[i]);
      }
    }
  };
  cv.addEventListener('pointerup', sai); cv.addEventListener('pointercancel', sai);
  cv.addEventListener('dblclick', e => { if (acha(e.offsetX, e.offsetY)) aprende(); });
  cv.addEventListener('wheel',
    e => {
      e.preventDefault(); const c = S.cam;
      S.alvo = { ...(S.alvo || c), z: clamp((S.alvo || c).z * Math.exp(-e.deltaY * .0016), .16, 2.2) };
    }, { passive: false });
}

// ---------- painéis ----------
function lateral() {
  const P = G.player, pts = P.pontos || 0;
  limpa(S.ramos, el('button.hb-ramo.todos' + (S.ramo ? '' : '.sel'), { onclick: () => foca(null) }, icone('tudo'),
    el('span', el('b', 'Céu inteiro'))), ORD.map((r, i) => { const L = Object.values(S.nos).filter(q => q.r === r),
      n = L.filter(q => nivel(q.k)).length, d = L.some(q => pode(q.k).ok);
    return el('button.hb-ramo' + (S.ramo === r ? '.sel' : ''), { st: `--rc:${cor(RAMOS[r][1])}`, onclick: () => foca(r), title: RAMOS[r][2] },
      icone(RAMOS[r][3]), el('span', el('b', RAMOS[r][0]), el('small', L.length ? `${n} de ${L.length}` : 'em breve')),
      P.classe === r && el('i.hb-bencao', { title: 'Sua bênção' }), d && el('b.tl-pingo'));
    }));
  limpa(S.pts, el('b', pts), el('span', pts === 1 ? 'ponto para gastar' : 'pontos para gastar')); S.pts.classList.toggle('tem', pts > 0); casas();
}
const naCasa = i => i === 4 ? G.player.suprema : (G.player.magias || [])[i];
const desenhoMagia = (k, tam) => {
  const cv = el('canvas', { width: tam, height: tam });
  try { const g = cv.getContext('2d'), m = Reg.magia[k]; if (m && m.icone) m.icone(g, tam); } catch (e) { /* ícone falhou: fica vazio */ }
  return cv;
};
function casas() {
  limpa(S.casas,
    CASAS.map((t, i) => {
      const k = naCasa(i), m = k && Reg.magia[k], n = S.sel && Reg.no[S.sel], serve = n && n.magia && nivel(S.sel) && (ehSuprema(n) === (i === 4));
      const b = el('button.slot.hb-casa' + (m ? '' : '.vazio') + (serve ? '.serve' : '') + (i === 4 ? '.g' : ''),
        {
          'aria-label': `Tecla ${t}: ${m ? m.nome : 'vazia'}`, onclick: () => {
            if (serve) atribui(S.sel, i);
            else if (m) { const q = Object.values(S.nos).find(x => x.n.magia === k); if (q) { foca(q.r); escolhe(q.k); } }
          }
        }, m && desenhoMagia(k, 96), !Controle.on && el('kbd.tecla', t));
      if (m) T.dica(b, () => fichaMagia(k)); return el('div', b, teclaDe(i));
    }));
}
const ELEM = T.ELEM, seg = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' s';
const linhasMagia = m => el('dl.hb-num', m.custo ? el('div', el('dt', 'Mana'), el('dd', m.custo)) : null,
  m.recarga ? el('div', el('dt', 'Recarga'), el('dd', seg(m.recarga))) : null,
  m.tempo >= .3 ? el('div', el('dt', 'Conjuração'), el('dd', seg(m.tempo))) : null,
  el('div', el('dt', 'Elemento'), el('dd', { st: `color:${(ELEM[m.elem] || ELEM.fisico)[1]}` }, (ELEM[m.elem] || [m.elem || 'Nenhum'])[0])));
const fichaMagia = k => {
  const m = Reg.magia[k];
  return el('div.tl-ficha', el('h3', m.nome), m.desc ? el('p.tl-ficha-d', m.desc) : null, linhasMagia(m));
};
const bonusTexto = (k, v) => typeof RPG !== 'undefined' && RPG.textoBonus ? RPG.textoBonus(k, v) : `${v > 0 ? '+' : ''}${v} ${k}`;
function ficha() {
  const F = S.lado, k = S.sel; F.classList.toggle('on', !!k); casas();
  if (!k) {
    const r = S.ramo && RAMOS[S.ramo];
    limpa(F,
      el('div.mo-nada', icone(r ? r[3] : 'habilidades'), r && el('h2', { st: `color:${cor(mis(r[1], .3))}` }, r[0]),
        el('p', r ? r[2] : 'Cinco bênçãos, cinco constelações. Dá para misturar todas: escolha uma estrela para ler.')));
    return;
  }
  const n = Reg.no[k], q = S.nos[k], m = mag(n), nv = nivel(k), mx = maxDe(n), R = RAMOS[q.r], p = pode(k), prox = Math.min(mx, nv + 1),
      ic = el('div.hb-ico');
  if (m) ic.append(desenhoMagia(n.magia, 160)); else ic.append(icone(glifoDe(n)));
  const bon = n.bonus ? el('ul.hb-bon',
    Object.keys(n.bonus).map(b => el('li', nv > 0 && el('span', bonusTexto(b, n.bonus[b] * nv)),
      nv < mx && el('b', (nv > 0 ? '→ ' : '') + bonusTexto(b, n.bonus[b] * prox))))) : null;
  limpa(F, el('button.mo-ff', { onclick: () => escolhe(null), 'aria-label': 'Fechar' }, icone('fechar')), el('div.hb-topo',
    { st: `--rc:${cor(R[1])}` }, ic,
    el('div', el('small', `${R[0]} · ${q.sup ? 'Suprema' : m ? 'Magia' : n.passiva ? 'Passiva' : 'Atributo'}`), el('h2', n.nome),
      el('div.hb-nv', { 'aria-label': `Nível ${nv} de ${mx}` }, Array.from({ length: mx }, (_, i) => el('i' + (i < nv ? '.on' : '')))))),
    el('div.hb-txt.rola', el('p', textoDe(n, prox) || (m && m.desc) || ''), bon, m && linhasMagia(m),
      (n.req || []).length ? el('p.hb-req', 'Vem depois de ',
        n.req.map((r, i) => [i ? ' e ' : '', el('b' + (nivel(r) ? '.ok' : ''), Reg.no[r] ? Reg.no[r].nome : r)])) : null),
    el('div.hb-acao', nv < mx && el('button.botao.pri', { disabled: !p.ok, onclick: aprende },
      p.ok ? `${nv ? 'Melhorar' : 'Aprender'} · ${n.custo || 1} ${(n.custo || 1) === 1 ? 'ponto' : 'pontos'}` : p.motivo), nv >= mx &&
        el('p.hb-cheio', 'Constelação completa neste ponto'),
      m && nv > 0 && el('div.hb-tec', el('span', q.sup ? 'Usar como suprema' : Controle.on ? 'Pôr em qual botão?' : 'Pôr em qual tecla?'),
        el('div',
          (q.sup ? [4] : [0, 1, 2, 3]).map(i => el('button.hb-t' + (naCasa(i) === n.magia ? '.on' : ''),
            { onclick: () => atribui(k, i), title: naCasa(i) ? `Agora: ${Reg.magia[naCasa(i)] ? Reg.magia[naCasa(i)].nome : ''}` : 'Livre' },
            teclaDe(i) || CASAS[i]))))));
}
const textoDe = (n, nv) => typeof n.desc === 'function' ? n.desc(nv, G) : n.desc;
const glifoDe = n => {
  const b = n.bonus || {};
  return n.glifo && T.GLIFO[n.glifo] ? n.glifo : b.hp || b.hpPc || b.regen ? 'coracao' : b.mana || b.manaPc || b.regenMana ? 'gota' : b.def ||
      b.defPc || b.resist ? 'escudo' : b.crit || b.critDano ? 'alvo' : b.vel || b.vigor ? 'bota' : b.dano ? 'espada' : b.magia || b.elemental ?
      'especial' : n.passiva ? 'olho' : RAMOS[n.ramo] ? RAMOS[n.ramo][3] : 'especial';
};
function atribui(k, i) {
  const n = Reg.no[k], P = G.player; if (!n || !n.magia || !nivel(k)) return false;
  if (ehSuprema(n) !== (i === 4)) { T.recado(i === 4 ? 'Esse lugar é só para supremas' : `Supremas só cabem ${naTecla(4)}`, 'ruim'); return true; }
  const ja = naCasa(i) === n.magia; if (typeof RPG !== 'undefined' && RPG.poeMagia) RPG.poeMagia(i === 4 ? 'suprema' : i, ja ? null : n.magia);
  else {
    if (i === 4) P.suprema = ja ? null : n.magia;
    else {
      const M = P.magias = P.magias || [null, null, null, null], j = M.indexOf(n.magia);
      if (ja) M[i] = null;
      else { if (j >= 0) M[j] = M[i]; M[i] = n.magia; }
    }
    Bus.emit('magias', P.magias, P.suprema);
  }
  som('encaixa'); T.recado(ja ? `${Controle.on ? Controle.nomeCasa(i) : 'Tecla ' + CASAS[i]} livre` : `${Reg.magia[n.magia].nome} ${naTecla(i)}`, 'bom'); ficha(); return true;
}
function aprende() {
  const k = S.sel; if (!k) return; const p = pode(k);
  if (!p.ok) { T.recado(p.motivo, 'ruim'); return; }
  const n = Reg.no[k], P = G.player, antes = nivel(k); let ok;
  if (typeof RPG !== 'undefined' && RPG.aprende) ok = RPG.aprende(k) !== false;
  else { P.nos = P.nos || {}; P.nos[k] = antes + 1; P.pontos -= n.custo || 1; ok = true; }
  if (!ok || nivel(k) === antes) { T.recado('As estrelas não responderam', 'ruim'); return; }
  const q = S.nos[k]; q.nasce = performance.now(); const L = (n.req || []).map(r => S.nos[r]).filter(Boolean);
  S.fx.push({ t: 'linha', q, L, t0: performance.now() });
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * TAU, v = 40 + Math.random() * 190;
    S.fx.push({
      t: 'p', x: q.x, y: q.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: performance.now() + 380, d: 500 + Math.random() * 700, c:
          RAMOS[q.r][1], r: 1.5 + Math.random() * 3
    });
  }
  som('aprende');
  if (n.magia && !antes && !(typeof RPG !== 'undefined' && RPG.poeMagia)) {
    const s = ehSuprema(n);
    if (s) { if (!P.suprema) P.suprema = n.magia; } else {
      const M = P.magias = P.magias || [null, null, null, null], i = M.indexOf(null);
      if (!M.includes(n.magia) && i >= 0) M[i] = n.magia;
    }
    Bus.emit('magias', P.magias, P.suprema);
  }
  lateral(); ficha(); T.bolsa(G);
}

// ---------- o céu ----------
const spr = new Map();                                           // brilhos prontos por cor
const brilho = c => {
  const k = c.join(); let s = spr.get(k); if (s) return s; s = document.createElement('canvas');
  s.width = s.height = 128;
  const g = s.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.12, cor(mis(c, .55), .75));
  r.addColorStop(.38, cor(c, .28)); r.addColorStop(1, cor(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  spr.set(k, s); return s;
};
const EST = (() => {
  const r = rngOf(77), L = [];
  for (let i = 0; i < 420; i++) L.push([r() * 2 - 1, r() * 2 - 1, .25 + r() * .75, r() * TAU, r() < .1 ? 1 : 0, r()]);
  return L;
})();
function quadro(t) {
  if (!S || !S.vivo) return; requestAnimationFrame(quadro);
  const { g, d, w, h } = S, dt = Math.min(.05, (t - (S.ult || t)) / 1000);
  S.ult = t; const c = S.cam;
  if (S.alvo) {
    const k = 1 - Math.exp(-dt * 4.6), a = S.alvo; c.x += (a.x - c.x) * k; c.y += (a.y - c.y) * k;
    c.z *= (a.z / c.z) ** k; let e = (a.r - c.r) % TAU; if (e > Math.PI) e -= TAU; if (e < -Math.PI) e += TAU;
    c.r += e * k;
  }
  { const L = livreDe(S.sel), q = 1 - Math.exp(-dt * 9), o = area(); for (const k in L) o[k] += (L[k] - o[k]) * q; }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  const A = area(), cx = A.x + A.w / 2, cy = A.y + A.h / 2, s = t / 1000;
  g.globalCompositeOperation = 'lighter';
  // névoa colorida de cada ramo
  ORD.forEach((r, i) => {
    const a = i / 5 * TAU, [x, y] = naTela(Math.sin(a) * 560, -Math.cos(a) * 560), R = 760 * c.z * (1 + .04 * Math.sin(s * .5 + i)),
        v = S.ramo === r ? .34 : S.ramo ? .10 : .22;
    g.globalAlpha = v;
    g.drawImage(brilho(RAMOS[r][1]), x - R, y - R * .9, R * 2, R * 1.8);
  });
  // estrelas em três profundidades
  const D = Math.hypot(w, h) * .62;
  for (const [a, b, p, f, gr, u] of EST) { const q = p * .5, X = a * D * 1.2 - c.x * c.z * q * .5, Y = b * D * 1.2 - c.y * c.z * q * .5,
      W = D * 1.2, mx = ((X + W) % (2 * W) + 2 * W) % (2 * W) - W, my = ((Y + W) % (2 * W) + 2 * W) % (2 * W) - W,
      k = Math.cos(c.r * (.4 + q)), l = Math.sin(c.r * (.4 + q)), x = cx + mx * k - my * l, y = cy + mx * l + my * k;
  if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
    g.globalAlpha = (.25 + .6 * p) * (.6 + .4 * Math.sin(s * (1 + u) + f));
    if (gr) { g.fillStyle = '#fff'; estrela(g, x, y, 3.4 + 2.4 * p); } else {
      g.fillStyle = u < .2 ? '#ffd9b0' : u > .8 ? '#ffc4ec' : '#dfe6ff';
      g.fillRect(x, y, 1 + p, 1 + p);
    } }
  g.globalAlpha = 1;
  // desenho antigo de atlas celeste atrás de cada braço
  ORD.forEach((r, i) => {
    const a = i / 5 * TAU, [x, y] = naTela(Math.sin(a) * 540, -Math.cos(a) * 540);
    g.save(); g.translate(x, y); g.rotate(a + c.r); const e = 24 * c.z; g.scale(e, e); g.translate(-12, -12);
    g.lineWidth = .11 / Math.max(.6, c.z);
    g.strokeStyle = cor(mis(RAMOS[r][1], .2), S.ramo === r ? .32 : .15);
    g.stroke(traco(RAMOS[r][3])); g.restore();
  });
  if (!(S.sel && baixo())) ORD.forEach((r, i) => {
    if (S.ramo && S.ramo !== r) return; const topo = Object.values(S.nos).find(q => q.r === r && q.sup), a = i / 5 * TAU, f = clamp(34 * c.z, 13, 24);
    let [x, y] = topo ? naTela(topo.x, topo.y) : naTela(Math.sin(a) * 810, -Math.cos(a) * 810); const R = topo ? raioDe(topo) * 1.6 : 20;
    const ys = Object.values(S.nos).filter(q => q.r === r).map(q => naTela(q.x, q.y)[1]);
        if (S.ramo) { x = naTela(Math.sin(a) * 905, -Math.cos(a) * 905)[0]; y = Math.min(y - R - 16, A.y + 60); } else y = y < cy ?
      Math.min(...ys) - R - 7 : Math.max(...ys) + R + f + 3;
    g.globalAlpha = .85; g.font = `400 ${f}px "Reggae One",sans-serif`; g.textAlign = 'center'; g.fillStyle = cor(mis(RAMOS[r][1], .45));
    g.fillText(RAMOS[r][4] || RAMOS[r][0], clamp(x, A.x + 70, A.x + A.w - 70), clamp(y, A.y + 30, h - 90));
  });
  g.globalAlpha = 1;
  // centro: a bênção
  {
    const [x, y] = naTela(0, 0), e = c.z; g.strokeStyle = 'rgba(243,207,122,.5)'; g.lineWidth = 1.2;
    for (const [R, v] of [[130, .12], [108, -.2], [60, .3]]) {
      g.save(); g.translate(x, y); g.rotate(s * v + c.r); g.beginPath(); g.arc(0, 0, R * e, 0, TAU);
      if (R === 108) for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU; g.moveTo(Math.sin(a) * R * e, -Math.cos(a) * R * e);
        g.lineTo(Math.sin(a + TAU * .4) * R * e, -Math.cos(a + TAU * .4) * R * e);
      }
      g.stroke(); g.restore();
    }
    g.globalAlpha = .75 + .2 * Math.sin(s * 2); const R = 150 * e;
    g.drawImage(brilho([255, 214, 130]), x - R, y - R, R * 2, R * 2);
    g.globalAlpha = 1;
  }
  // linhas
  for (const k in S.nos) { const q = S.nos[k], C = RAMOS[q.r][1], nv = nivel(k), [x1, y1] = naTela(q.x, q.y),
      L = (q.n.req || []).map(r => S.nos[r]).filter(Boolean);
  if (!L.length) L.push(null);
    for (const o of L) {
      const R = !o, P0 = R ? [Math.sin(q.i / 5 * TAU) * 130, -Math.cos(q.i / 5 * TAU) * 130] : [o.x, o.y], [x0, y0] = naTela(...P0),
          on = nv > 0 && (R || nivel(o.k) > 0), meio = !on && (R || nivel(o.k) > 0), vj = q.nasce ? clamp((t - q.nasce) / 420, 0, 1) : 1;
      // quem chega por baixo para antes do nome, para não riscar o texto
      const reta = y0 > y1 && Math.abs(x1 - x0) < (y0 - y1) * .55, fim = raioDe(q) + (reta ? altoDoNome(q) : 0);
      linha(g, x0, y0, x1, y1, C, on ? 2 : meio ? 1 : 0, s, vj, R ? 0 : raioDe(o), fim);
    } }
  g.globalCompositeOperation = 'source-over'; for (const k in S.nos) no(g, S.nos[k], s, t); g.globalCompositeOperation = 'lighter';
  // faíscas
  S.fx = S.fx.filter(f => {
    if (f.t !== 'p') return t - f.t0 < 700; const q = (t - f.t0) / f.d; if (q >= 1) return false;
    if (q < 0) return true;
    const e = 1 - (1 - q) ** 3, [x, y] = naTela(f.x + f.vx * e * 1.4, f.y + f.vy * e * 1.4);
    g.globalAlpha = 1 - q; const R = f.r * 5 * (1 - q * .6); g.drawImage(brilho(f.c), x - R, y - R, R * 2, R * 2);
    return true;
  });
  g.globalAlpha = 1; apaga(g, A, w, h);
}
// O céu se desmancha debaixo dos painéis
function apaga(g, A, w, h) {
  g.globalCompositeOperation = 'destination-out';
  const faixa = (x0, y0, x1, y1, X, Y, W, H) => {
    const r = g.createLinearGradient(x0, y0, x1, y1); r.addColorStop(0, 'rgba(0,0,0,.96)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(X, Y, W, H);
  };
  if (A.x > 4) faixa(A.x - 20, 0, A.x + 44, 0, 0, 0, A.x + 44, h);
  faixa(0, A.y + A.h + 26, 0, A.y + A.h - 14, 0, A.y + A.h - 14, w, h);
  if (A.y > 4) faixa(0, A.y - 14, 0, A.y + 14, 0, 0, w, A.y + 14);
  g.globalCompositeOperation = 'source-over';
}
const estrela = (g, x, y, r) => {
  const k = r * .16; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + k, y - k, x + r, y);
  g.quadraticCurveTo(x + k, y + k, x, y + r); g.quadraticCurveTo(x - k, y + k, x - r, y);
  g.quadraticCurveTo(x - k, y - k, x, y - r); g.fill();
};
const tr = {}, traco = n => tr[n] || (tr[n] = new Path2D([...T.GLIFO[n].matchAll(/<path d="([^"]+)"/g)].map(m => m[1]).join('')));
function linha(g, x0, y0, x1, y1, C, est, s, k, r0, r1) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); if (l < 1) return; const ux = dx / l, uy = dy / l;
  x0 += ux * r0; y0 += uy * r0; x1 -= ux * r1; y1 -= uy * r1; const X = lerp(x0, x1, k), Y = lerp(y0, y1, k);
  g.lineCap = 'round';
  if (est < 2) {
    g.strokeStyle = est ? cor(mis(C, .3), .5) : 'rgba(150,164,220,.2)';
    g.lineWidth = est ? 1.6 : 1.2; g.setLineDash(est ? [2, 7] : [1.5, 8]); g.lineDashOffset = est ? -s * 12 : 0;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); return;
  }
  for (const [w, a] of [[11, .10], [5, .28], [1.8, .95]]) {
    g.strokeStyle = cor(w < 2 ? mis(C, .65) : C, a); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(X, Y);
    g.stroke();
  }
  if (k < 1) { const R = 34; g.drawImage(brilho(C), X - R, Y - R, R * 2, R * 2); return; }
  for (let i = 0; i < 2; i++) {
    const q = (s * .22 + i / 2 + r1 * .013) % 1, R = 9 + 3 * Math.sin(q * 3.14);
    g.globalAlpha = Math.sin(q * Math.PI);
    g.drawImage(brilho(C), lerp(x0, x1, q) - R, lerp(y0, y1, q) - R, R * 2, R * 2);
  }
  g.globalAlpha = 1;
}
const icM = new Map(), pintado = k => {
  let c = icM.get(k);
  if (!c) { c = desenhoMagia(k, 96); icM.set(k, c); setTimeout(() => icM.delete(k), 4000); }
  return c;
};
function no(g, q, s, t) {
  const [x, y] = naTela(q.x, q.y), r = raioDe(q), C = RAMOS[q.r][1], nv = nivel(q.k), mx = maxDe(q.n), p = nv < mx && pode(q.k),
      sel = S.sel === q.k, sobre = S.sobre === q, on = nv > 0, livre = p && p.ok;
  if (x < -90 || y < -90 || x > S.w + 90 || y > S.h + 90) return;
  const nasce = q.nasce ? clamp((t - q.nasce - 380) / 500, 0, 1) : 1, esc = (sobre || sel ? 1.09 : 1) * (q.nasce && nasce < 1 && nasce > 0 ? 1 +
      .35 * Math.sin(nasce * Math.PI) : 1), R = r * esc;
  g.globalCompositeOperation = 'lighter';
  if (on || livre) {
    g.globalAlpha = on ? .85 : .38 + .22 * Math.sin(s * 3 + q.i); const B = R * (q.sup ? 3.2 : 2.6);
    g.drawImage(brilho(C), x - B, y - B, B * 2, B * 2); g.globalAlpha = 1;
  }
  if (q.sup) {
    g.save(); g.translate(x, y); g.rotate(s * .35);
    g.strokeStyle = cor(on ? mis(C, .5) : [160, 170, 220], on ? .9 : .34);
    g.lineWidth = 1.4; g.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, e = i % 3 ? 1.32 : 1.55; g.moveTo(Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2);
      g.lineTo(Math.cos(a) * R * e, Math.sin(a) * R * e);
    }
    g.stroke(); g.restore();
  }
  g.globalCompositeOperation = 'source-over'; losango(g, x, y, R);
  const gr = g.createLinearGradient(x, y - R, x, y + R);
  if (on) { gr.addColorStop(0, cor(C.map(v => v * .62 | 0))); gr.addColorStop(1, cor(C.map(v => v * .24 + 14 | 0))); } else {
    gr.addColorStop(0, livre ? '#2b3673' : '#1b2250'); gr.addColorStop(1, livre ? '#161c49' : '#10142f');
  }
  g.fillStyle = gr; g.fill();
  g.save(); g.clip(); g.globalAlpha = on ? 1 : livre ? .82 : .4;
  if (q.n.magia && Reg.magia[q.n.magia]) {
    if (!on) g.filter = livre ? 'saturate(.65)' : 'grayscale(1) brightness(.75)';
    g.drawImage(pintado(q.n.magia), x - R * .86, y - R * .86, R * 1.72, R * 1.72);
    g.filter = 'none';
  } else {
    const e = R * 1.12 / 24; g.translate(x - 12 * e, y - 12 * e); g.scale(e, e);
    g.strokeStyle = on ? '#fff' : livre ? '#dfe6ff' : '#8c98cc'; g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round';
    g.stroke(traco(glifoDe(q.n)));
  }
  g.restore(); g.globalAlpha = 1;
  losango(g, x, y, R); g.lineWidth = sel ? 3.2 : 2;
  g.strokeStyle = sel ? '#fff' : on ? cor(mis(C, .55)) : livre ? '#f3cf7a' : 'rgba(140,152,206,.45)';
  g.stroke();
  if (sel) { losango(g, x, y, R + 6 + 1.5 * Math.sin(s * 4)); g.lineWidth = 1.4; g.strokeStyle = 'rgba(127,230,255,.9)'; g.stroke(); }
  if (mx > 1 && S.cam.z > .42) {
    const e = 8 * clamp(S.cam.z, .6, 1.2);
    for (let i = 0; i < mx; i++) {
      const X = x + (i - (mx - 1) / 2) * e * 1.5, Y = y + R + 9 * clamp(S.cam.z, .6, 1.2);
      g.save(); g.translate(X, Y); g.rotate(Math.PI / 4);
      g.fillStyle = i < nv ? cor(mis(C, .5)) : 'rgba(10,13,40,.9)';
      g.strokeStyle = i < nv ? '#fff' : 'rgba(160,172,224,.7)'; g.lineWidth = 1;
      g.fillRect(-e * .36, -e * .36, e * .72, e * .72); g.strokeRect(-e * .36, -e * .36, e * .72, e * .72);
      g.restore();
    }
  }
  if (temNome(q)) {
    const f = letraDoNome(); g.font = `700 ${f}px "M PLUS Rounded 1c",system-ui,sans-serif`;
    g.textAlign = 'center'; g.lineJoin = 'round';
    const Y = y + R + (mx > 1 ? 18 : 6) * clamp(S.cam.z, .7, 1.2) + f;
    g.lineWidth = 4; g.strokeStyle = 'rgba(9,11,36,.85)'; g.fillStyle = on ? '#fff' : livre ? '#ffeebf' : '#a9b4e2';
    emLinhas(q.n.nome).forEach((l, i) => { g.strokeText(l, x, Y + i * f * 1.08); g.fillText(l, x, Y + i * f * 1.08); });
  }
}
// De longe só o que importa tem nome: o que já brilha e o que dá para acender
const temNome = q => S.cam.z > .6 || S.sel === q.k || S.sobre === q || (S.ramo && S.cam.z > .42 && (nivel(q.k) > 0 || pode(q.k).ok));
const letraDoNome = () => clamp(13.5 * S.cam.z, 12.5, 18);
const altoDoNome = q => temNome(q) ? (maxDe(q.n) > 1 ? 18 : 6) * clamp(S.cam.z, .7, 1.2) + emLinhas(q.n.nome).length * letraDoNome() * 1.08 + 7 : 0;
const nl = {}, emLinhas = s => {
  if (nl[s]) return nl[s]; const p = s.split(' '); let b = null, bd = 1e9;
  if (s.length > 11) for (let i = 1; i < p.length; i++) {
    const d = Math.abs(p.slice(0, i).join(' ').length - p.slice(i).join(' ').length);
    if (d < bd) { bd = d; b = i; }
  }
  return nl[s] = b ? [p.slice(0, b).join(' '), p.slice(b).join(' ')] : [s];
};
const losango = (g, x, y, r) => {
  const k = r * .42; g.beginPath();
  for (let i = 0; i < 4; i++) {
    const c = [1, 0, -1, 0][i], s = [0, 1, 0, -1][i]; g.lineTo(x + c * r + s * k, y + s * r - c * k);
    g.lineTo(x + c * r - s * k, y + s * r + c * k);
  }
  g.closePath();
};
})();
