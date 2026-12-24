// Isekai Sandbox — telas: a casca comum dos menus, ícones, dicas de item, vitrine 3D, memória do que foi visto, viagem rápida,
// grupo, quadro da guilda e ajuda. As telas grandes (mochila, habilidades, diário, mapa, loja, diálogo) ficam em js/telas/*.js.
'use strict';
const Telas = (() => {
const T = {};

// ---------- 1. ferramentas ----------
// el('button.botao.pri', { onclick, title, d: { rar: 2 } }, filhos...)  →  elemento. Texto vira nó de texto; { html } aceita SVG nosso.
const el = T.el = (sel, a, ...filhos) => {
  const p = sel.split('.'), [tag, id] = p[0].split('#'), e = document.createElement(tag || 'div'); if (id) e.id = id;
  if (p.length > 1) e.className = p.slice(1).join(' '); if (p[0] === 'button') e.type = 'button';
  if (a !== null && a !== undefined && (typeof a !== 'object' || a.nodeType || Array.isArray(a))) { filhos.unshift(a); a = null; }
  if (a) for (const k in a) { const v = a[k];
  if (v === undefined || v === null || v === false) continue;
  if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v; else if (k === 'd') for (const q in v) { if (v[q] !== undefined && v[q] !== null) e.dataset[q] = v[q]; }
    else if (k === 'st') { if (typeof v === 'string') e.style.cssText = v; else for (const q in v) e.style.setProperty(q, v[q]); }
    else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  poe(e, filhos); return e;
};
const poe = (e, l) => {
  for (const f of l) if (Array.isArray(f)) poe(e, f);
  else if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : String(f));
};
const limpa = T.limpa = (e, ...f) => { e.replaceChildren(); poe(e, f); return e; };
const som = T.som = (n, o) => {
  const G = window.VEU;
  try { if (G && G.snd && G.snd.play) G.snd.play(n, o); } catch (x) { /* sem som, sem drama */ }
};
const plural = T.plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
// Refaz o miolo de uma tela sem perder a rolagem nem o foco do teclado. sel: para onde vai o foco, se ele estava num botão daquele grupo
T.refaz = (c, faz, sel) => {
  const f = c.contains(document.activeElement) ? document.activeElement : null, B = [...c.querySelectorAll('button')], i = B.indexOf(f);
    const volta = f && sel && f.closest(sel),
    rolou = [...c.querySelectorAll('*')].filter(q => q.scrollTop || q.scrollLeft).map(q => [q.className, q.scrollTop, q.scrollLeft]);
  c.replaceChildren(); faz();
  for (const [k, y, x] of rolou) { const q = [...c.querySelectorAll('*')].find(e => e.className === k); if (q) { q.scrollTop = y; q.scrollLeft = x; } }
  const N = [...c.querySelectorAll('button')], b = volta ? c.querySelector(sel + ' button:not([disabled])') : i >= 0 && N.length === B.length ? N[i] : null;
  if (b) b.focus({ preventScroll: true });
};
const milhar = T.milhar = n => String(Math.floor(n || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
T.semAcento = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cssCor = T.cor = (h, a = 1) => `rgba(${h >> 16 & 255},${h >> 8 & 255},${h & 255},${a})`;
T.apertado = () => innerHeight <= 520 || innerWidth <= 700;                        // tela de celular: as fichas ficam presas, sem balão solto
T.escala = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;       // a mesma ampliação do CSS
T.toque = () => !Controle.on && !!(window.VEU && VEU.touch) || !Controle.on && matchMedia('(pointer:coarse)').matches;

// Ícones em duas camadas: .d é o preenchimento suave, o resto é traço
const D = d => `<path class="d" d="${d}"/>`, P = d => `<path d="${d}"/>`;
const GLIFO = T.GLIFO = {
  mochila: D('M5 11a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z')
    + P('M5 11a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M8 21v-5h8v5M9.5 11h5'),
  habilidades: D('M12 3l2.3 5.9 6.2.5-4.8 4 1.6 6.1L12 16.2 6.7 19.5l1.6-6.1-4.8-4 6.2-.5z')
    + P('M12 3l2.3 5.9 6.2.5-4.8 4 1.6 6.1L12 16.2 6.7 19.5l1.6-6.1-4.8-4 6.2-.5z'),
  diario: D('M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z')
    + P('M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20'
      + 'M6.3 9c1.2 0 2.2.2 3.2.7M6.3 12.5c1.2 0 2.2.2 3.2.7M17.7 9c-1.2 0-2.2.2-3.2.7'),
  criativo: D('M12 2.500l1.900 6.600L20.500 11l-6.600 1.900L12 19.500l-1.900-6.600L3.500 11l6.600-1.900z') + P('M12 2.500l1.900 6.600L20.500 11l-6.600 1.900L12 19.500l-1.900-6.600L3.500 11l6.600-1.900zM19 16.500v5M16.500 19h5'),
  mapa: D('M9 4L3.5 6.5V20L9 17.5l6 2.5 5.5-2.5V4L15 6.5z') + P('M9 4L3.5 6.5V20L9 17.5l6 2.5 5.5-2.5V4L15 6.5zM9 4v13.5M15 6.5V20'),
  grupo: D('M8.5 11a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6zM2.5 20c0-4 2.5-6.5 6-6.5s6 2.5 6 6.5z')
    + P('M8.5 11a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6zM2.5 20c0-4 2.5-6.5 6-6.5s6 2.5 6 6.5zM15.5 10.8a3 3 0 1 0-1.3-5.6M16.5 14c3 .3 5 2.6 5 6h-3.5'),
  moeda: D('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z') + P('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5l3.2 4.5-3.2 4.5L8.8 12z'),
  fechar: P('M6 6l12 12M18 6L6 18'),
  check: P('M5 12.5l4.5 4.5L19 7'),
  mais: P('M12 5v14M5 12h14'),
  menos: P('M5 12h14'),
  busca: P('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20'),
  ordenar: P('M5 7h9M5 12h6.5M5 17h4M17.5 6v12M14.5 15l3 3 3-3'),
  dividir: P('M12 4v16M8.5 8.5L5 12l3.5 3.5M15.5 8.5L19 12l-3.5 3.5'),
  soltar: D('M5 14h14v6H5z') + P('M5 14v6h14v-6M12 3v11M8 10.5l4 4 4-4'),
  seta: P('M9 5l7 7-7 7'),
  volta: P('M15 5l-7 7 7 7'),
  cadeado: D('M6 11h12v9H6z') + P('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2.5'),
  espada: D('M19.5 4.5L9.5 14.5l-1-1 10-10z') + P('M20 4l-4.5.5L7.5 12.5l4 4 8-8zM5.5 12.5l6 6M8.5 15.5L4 20'),
  cabeca: D('M5 13a7 7 0 0 1 14 0v5l-4 2v-5h-6v5l-4-2z') + P('M5 13a7 7 0 0 1 14 0v5l-4 2v-5H9v5l-4-2zM12 6v5M12 6V3.5'),
  corpo: D('M8 4L4 7l2 5v8h12v-8l2-5-4-3-2 2.5h-4z') + P('M8 4L4 7l2 5v8h12v-8l2-5-4-3-2 2.5h-4zM12 9v11M6 14h12'),
  botas: D('M8 4h6v9l5.5 3v4H8z') + P('M8 4h6v9l5.5 3v4H8zM8 8h6M8 17h11.5'),
  capa: D('M8.5 4h7l4 16c-2.5-1.5-5-1.5-7.5 0-2.5-1.5-5-1.5-7.5 0z')
    + P('M8.5 4h7l4 16c-2.5-1.5-5-1.5-7.5 0-2.5-1.5-5-1.5-7.5 0zM12 8v8.5M9.5 4c0 2 5 2 5 0'),
  anel: D('M12 9.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z') + P('M12 9.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM9 3.5h6l1.5 2.5L12 9.5 7.5 6z'),
  amuleto: D('M12 11l3.5 4.5L12 21l-3.5-5.5z') + P('M5 3c0 5 3 7.5 7 8 4-.5 7-3 7-8M12 11l3.5 4.5L12 21l-3.5-5.5z'),
  escudo: D('M12 3l7.5 2.5V12c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V5.5z')
    + P('M12 3l7.5 2.5V12c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V5.5zM12 7v9.5M8.5 10.5h7'),
  pocao: D('M7 14.5h10l1 3a2.5 2.5 0 0 1-2.5 3h-7A2.5 2.5 0 0 1 6 17.5z')
    + P('M9.5 3.5h5M10.5 3.5V9L6 17.5a2.5 2.5 0 0 0 2.5 3h7a2.5 2.5 0 0 0 2.5-3L13.5 9V3.5M7 14.5h10'),
  bloco: D('M12 3l8 4.5-8 4.5-8-4.5z') + P('M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9'),
  material: D('M12 3.5L18.5 9 16 20H8L5.5 9z') + P('M12 3.5L18.5 9 16 20H8L5.5 9zM5.5 9h13M12 3.5L9.5 9 12 20l2.5-11z'),
  especial: D('M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z') + P('M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z'),
  tudo: P('M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z'),
  maos: D('M7 12V6.5a1.5 1.5 0 0 1 3 0V11l1-6a1.5 1.5 0 0 1 3 0v6l1-4a1.5 1.5 0 0 1 3 .5V15c0 3.5-2.5 6-6 6-3 0-5-2-6.5-5L4 13c1-1 2-1 3-1z')
    + P('M7 13V6.5a1.5 1.5 0 0 1 3 0V11M10 11V4.5a1.5 1.5 0 0 1 3 0V11M13 11V5.5a1.5 1.5 0 0 1 3 0V12'
      + 'M16 12V8.5a1.5 1.5 0 0 1 3 0V15c0 3.5-2.5 6-6 6-3.5 0-5-2-6.5-5L4.5 13c1-1.2 2-.8 2.5 0'),
  bancada: D('M3 7h18v4H3z') + P('M3 7h18v4H3zM5 11v9M19 11v9M5 16h14M8 7l2-3h4'),
  forno: D('M8 14h8v6H8z') + P('M4 20V9a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v11zM8 20v-6h8v6M12 14c-2-1.5 0-3 0-5 2 1.5 2 3.5 0 5M8 9h1M15 9h1'),
  bigorna: D('M3 7h18c-1 3-4 4-7 4v4h-4v-3c-4 0-6-2-7-5z') + P('M3 7h18c-1 3-4 4-7 4v4l3 4H7l3-4v-3c-4 0-6-2-7-5z'),
  caldeirao: D('M4.5 10h15c1 5-1.5 9-5 9h-5c-3.5 0-6-4-5-9z')
    + P('M4 10h16M4.5 10c-1 5 1.5 9 5 9h5c3.5 0 6-4 5-9M8 19l-1.5 2M16 19l1.5 2M9 7V5.5M12 6.5V3.5M15 7V5.5'),
  runas: D('M12 3l7 4v10l-7 4-7-4V7z') + P('M12 3l7 4v10l-7 4-7-4V7zM12 7v10M12 9l3 2-3 2M12 13l-3 2'),
  coracao: D('M12 20C5 15 3.5 11.5 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 2.5-1.5 6-8.5 11z')
    + P('M12 20C5 15 3.5 11.5 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 2.5-1.5 6-8.5 11z'),
  gota: D('M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z') + P('M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 14.5a3 3 0 0 0 3 3'),
  raio: D('M13.5 3L5 13.5h6L10 21l8.5-11h-6z') + P('M13.5 3L5 13.5h6L10 21l8.5-11h-6z'),
  alvo: P('M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v4M12 18v4M2 12h4M18 12h4'),
  bota: D('M8 4h6v9l5.5 3v4H8z') + P('M8 4h6v9l5.5 3v4H8zM3 9h3M2 13h4M3 17h3'),
  cidade: D('M4 20V9h4v3h3V5l2-2 2 2v7h3V9h2v11z') + P('M4 20V9h1.5v1.5H7V9h1.5v3H10V6l2-3 2 3v6h1.5V9H17v1.5h1.5V9H20v11zM10.5 20v-4a1.5 1.5 0 0 1 3 0v4'),
  caveira: D('M12 3a8 8 0 0 0-5 14v3.5h10V17a8 8 0 0 0-5-14z')
    + P('M12 3a8 8 0 0 0-5 14v3.5h10V17a8 8 0 0 0-5-14zM8.5 10.5h2v2.5h-2zM13.5 10.5h2v2.5h-2zM10.5 20.5V18M13.5 20.5V18'),
  portal: D('M12 3c4 0 6 4 6 9s-2 9-6 9-6-4-6-9 2-9 6-9z')
    + P('M12 3c4 0 6 4 6 9s-2 9-6 9-6-4-6-9 2-9 6-9zM12 7c2 0 3 2 3 5s-1 5-3 5-1.5-2-1.5-3.5S11 11 12 11'),
  viagem: D('M12 2.5l5 6.5-3 8h-4L7 9z') + P('M12 2.5l5 6.5-3 8h-4L7 9zM12 2.5V17M7 9h10M6 21h12M8 19h8'),
  missao: P('M12 3v11M12 18.5v1.5') + D('M10.5 3h3l-.7 11h-1.6z'),
  bandeira: D('M6 4h12l-3 4.5 3 4.5H6z') + P('M6 21V4h12l-3 4.5 3 4.5H6'),
  olho: D('M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z')
    + P('M2.5 12C5 7.5 8.5 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-6 6.5-9.5 6.5S5 16.5 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'),
  livro: D('M6 3.5h12v17H7.5A2.5 2.5 0 0 1 5 18V5z') + P('M18 3.5H7A2 2 0 0 0 5 5.5V18a2.5 2.5 0 0 0 2.5 2.5H18zM5 18a2.5 2.5 0 0 1 2.5-2.5H18M9 7.5h5'),
  bicho: D('M8 13c0-2 2-3 4-3s4 1 4 3 2 3 2 5-2 2.5-6 2.5S6 20 6 18s2-3 2-5z')
    + P('M8 13c0-2 2-3 4-3s4 1 4 3 2 3 2 5-2 2.5-6 2.5S6 20 6 18s2-3 2-5zM8.5 7.5a1.5 2 0 1 0-.1 0'
      + 'M15.5 7.5a1.5 2 0 1 0-.1 0M4 12a1.3 1.8 0 1 0-.1 0M20 12a1.3 1.8 0 1 0-.1 0'),
  ajuda: P('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.5'),
  segue: P('M4 12h11M11 7l5 5-5 5M20 5v14'),
  espera: D('M7 5h3.5v14H7zM13.5 5H17v14h-3.5z') + P('M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'),
  solto: P('M4 15c3 0 3-6 6-6s3 6 6 6 3-3 4-5M17 8l3.5 1.5L19 13'),
  historico: P('M5 6h14M5 11h14M5 16h9M17 14.5V20M14.5 17.5L17 20l2.5-2.5'),
  pular: D('M5 5l7 7-7 7zM12 5l7 7-7 7z') + P('M5 5l7 7-7 7zM12 5l7 7-7 7zM20.5 5v14'),
  saco: D('M9 8h6c3 3 5 6 5 9 0 2.5-2 4-8 4s-8-1.5-8-4c0-3 2-6 5-9z')
    + P('M9 8h6c3 3 5 6 5 9 0 2.5-2 4-8 4s-8-1.5-8-4c0-3 2-6 5-9zM9 8L7.5 3.5 12 5l4.5-1.5L15 8M10 14.5h4M12 12.5v4'),
};
const ic = T.ic = (n, c = '') => `<svg class="tl-ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${GLIFO[n] || GLIFO.especial}</svg>`;
const icone = T.icone = (n, c) => el('i.tl-i', { html: ic(n, c) });
const tecla = T.tecla = t => el('kbd.tecla.tl-tecla', t);

// ---------- 2. casca: cabeçalho, abas, rodapé. Fica de pé quando se troca de uma tela para outra ----------
const NAV = [['mochila', 'Mochila', 'I'], ['habilidades', 'Habilidades', 'K'], ['diario', 'Diário', 'J'], ['mapa', 'Mapa', 'M'],
  ['grupo', 'Grupo', 'N']];
const ATALHO = { Tab: 'mochila', KeyI: 'mochila', KeyK: 'habilidades', KeyJ: 'diario', KeyM: 'mapa', KeyN: 'grupo' };
// no criativo há mais uma tela na fileira
const fileira = G => G.modo === 'criativo' ? [...NAV, ['criativo', 'Criativo', 'U']] : NAV, atalho = (G, k) => ATALHO[k] || (k === 'KeyU' && G.modo === 'criativo' ? 'criativo' : null);
let casca = null, saindo = 0;
/* T.casca(G, 'mochila', { titulo, sub, pe: [[tecla, texto], ...], semNav }) → elemento <main> vazio para a tela preencher */
T.casca = (G, k, o = {}) => {
  saindo++; let c = casca; T.fechaDica(); T.fechaPop();
  if (!c) { c = casca = { raiz: el('div#tl.tl', { role: 'dialog' }) };
  c.raiz.id = 'tl'; c.raiz.className = 'tl';
  c.raiz.append(el('div.tl-fundo', el('i.tl-anel', { html: ANEL }), el('i.tl-po')),
    c.topo = el('header.tl-topo'), c.corpo = el('main.tl-corpo'), c.pe = el('footer.tl-pe'));
    $('telas').append(c.raiz); som('abre'); requestAnimationFrame(() => c.raiz.classList.add('on')); }
  else som('click');
  c.k = k; c.raiz.dataset.tela = k; c.raiz.setAttribute('aria-label', o.titulo);
  const NAV = fileira(G), i = NAV.findIndex(n => n[0] === k), an = c.i ?? i; c.i = i;
  c.corpo.className = 'tl-corpo tl-c-' + k + (an > i ? ' vem-e' : ' vem-d');
  limpa(c.corpo);
  // um miolo novo reinicia a animação de entrada e solta os ouvintes velhos; depois dela, refazer a tela não anima de novo
  const nova = c.corpo.cloneNode(false); c.corpo.replaceWith(nova); c.corpo = nova; setTimeout(() => nova.classList.remove('vem-e', 'vem-d'), 620);
  const nav = o.semNav ? null : el('nav.tl-nav' + (NAV.length > 5 ? '.seis' : ''), { 'aria-label': 'Telas' },
    NAV.map(([q, n, t]) => el('button.tl-nav-b' + (q === k ? '.sel' : ''),
      { onclick: () => q !== k && G.abre(q), 'aria-current': q === k ? 'page' : null, title: `${n} (${t})` }, icone(q), el('span', n),
      novidade(G, q) && el('b.tl-pingo'))));
  limpa(c.topo, el('div.tl-titulo', el('i.tl-losango'), el('div', el('h1', o.titulo), el('p', o.sub || ''))), nav,
    el('div.tl-lado', c.bolsa = el('div.tl-bolsa'),
      el('button.tl-x', { onclick: () => G.fecha(), title: 'Fechar (Esc)', 'aria-label': 'Fechar' }, icone('fechar'))));
  T.bolsa(G); limpa(c.pe, c.dic = el('div.tl-dicas'), c.rec = el('div.tl-recado', { role: 'status' })); T.pe(o.pe || []); return c.corpo;
};
// Com controle na mão, o rodapé mostra os botões (js/controle.js). Sem argumento, repinta o que já estava
T.pe = l => {
  if (!casca || !casca.dic) return; if (l) casca.pel = l;
  limpa(casca.dic, (Controle.pe(casca.k, casca.pel) || []).map(([t, x, ct]) =>
    el('span', ct ? el('i.ctl-k', { html: Controle.glifos(t) }) : [].concat(t).map(q => tecla(q)), x)));
};
T.sub = t => { const p = casca && casca.topo.querySelector('.tl-titulo p'); if (p) p.textContent = t; };
T.bolsa = G => {
  if (!casca || !casca.bolsa) return; const P = G.player;
  limpa(casca.bolsa, el('span.tl-nivel', el('small', 'Nível'), el('b', P.nivel || 1)),
    el('span.tl-moedas', icone('moeda'), el('b', milhar(P.moedas))));
};
T.fechaCasca = () => {
  const n = ++saindo; T.fechaDica(); T.fechaPop();
  queueMicrotask(() => {
    if (n !== saindo || !casca) return; const r = casca.raiz; casca = null; r.classList.remove('on');
    r.classList.add('sai'); som('fecha'); setTimeout(() => r.remove(), 220);
  });
};
const novidade = (G, k) => k === 'habilidades' ? (G.player.pontos || 0) > 0 : k === 'diario' ? T.mem && T.mem.novo > 0 : false;
const ANEL = (() => {
  const r = rngOf(9); let s = '<svg viewBox="-200 -200 400 400"><g fill="none" stroke="currentColor"><circle r="196"/><circle r="186" stroke-width=".6"/>'
    + '<circle r="150"/><circle r="96" stroke-width=".6"/>';
  for (let i = 0; i < 48; i++) {
    const g = 3 + (r() * 4 | 0), a = r() < .5 ? 5 : -5, y = r() < .5 ? 1 : 5, b = r() < .5 ? 5 : -5;
    s += `<g transform="rotate(${i * 7.5}) translate(0 -168)"><path d="M0 -9V9M0 ${-7 + g}l${a} ${g}M0 ${y}l${b} -4"/></g>`;
  }
  for (let i = 0; i < 3; i++) s += `<path d="M0 -150L129.9 75L-129.9 75Z" transform="rotate(${i * 40})" stroke-width=".7"/>`;
  return s + '</g></svg>';
})();
T.recado = (t, tipo = '') => {
  if (!casca || !casca.rec) return; const r = el('span.' + (tipo || 'info'), t); limpa(casca.rec, r);
  clearTimeout(casca.tr); casca.tr = setTimeout(() => r.classList.add('sai'), 2600); if (tipo === 'ruim') som('erro');
};

// Teclas comuns às telas. Devolve true quando consumiu
T.teclas = (G, k, e, mais) => {
  if (k === 'Escape') { if (T.fechaPop()) return true; if (mais && mais.volta && mais.volta()) return true; G.fecha(); return true; }
  if (mais && mais[k]) { mais[k](e); return true; }
  if (k === 'Enter' || k === 'NumpadEnter' || k === 'Space') {
    const a = document.activeElement;
    if (a && a.matches('#telas button')) { if (e && e.preventDefault) e.preventDefault(); if (!a.disabled) a.click(); return true; }
  }
  if (casca && !(mais && mais.semAbas)) { const NAV = fileira(G), q = atalho(G, k); if (q) { q === G.tela ? G.fecha() : G.abre(q); return true; }
    if (k === 'KeyQ' || k === 'KeyE') {
      const i = NAV.findIndex(n => n[0] === G.tela);
      if (i >= 0) { G.abre(NAV[(i + (k === 'KeyE' ? 1 : NAV.length - 1)) % NAV.length][0]); return true; }
    } }
  const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (s) { T.anda(...s); return true; } return false;
};
// Por onde o foco entra em cada tela, na ordem de preferência
const ENTRA = ['.mo-r.sel', '.di-m.sel', '.di-b.sel', '.lj-i.sel', '.lj-i', '.mo-grade .tl-slot', '.mo-cat .tl-slot', '.tl-papel button:not([disabled])',
  '.tl-g button:not([disabled])', '.mp-v:not(.aqui)', '.tl-corpo button:not([disabled])', '.tl-corpo [tabindex="0"]'];
const foca = q => { q.focus({ focusVisible: true }); q.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
// Foco pelas setas: vai para o controle mais perto na direção pedida
T.anda = (dx, dy, raiz) => {
  raiz = raiz || pop || (casca ? casca.raiz : $('telas'));
  const a = document.activeElement, L = [...raiz.querySelectorAll('button:not([disabled]),input,[tabindex="0"]')].filter(q => q.offsetParent &&
      q !== a);
  if (!L.length) return;
  if (!a || a === document.body || !raiz.contains(a)) {
    for (const q of ENTRA) { const p = raiz.querySelector(q); if (p && p.offsetParent) { foca(p); return; } }
    foca(L[0]); return;
  }
  if (a.matches('input[type=range]') && dx) {
    a.stepUp ? (dx > 0 ? a.stepUp() : a.stepDown()) : 0;
    a.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let m = null, md = 1e9;
  for (const q of L) { const b = q.getBoundingClientRect(), qx = clamp(x, b.left + 4, b.right - 4), qy = clamp(y, b.top + 4, b.bottom - 4),
      ex = (dx ? b.left + b.width / 2 : qx) - x, ey = (dy ? b.top + b.height / 2 : qy) - y, f = ex * dx + ey * dy;
  if (f < 6) continue;
    const l = Math.abs(dx ? ey : ex), d = f + l * 2.6 + (l > 2 ? 280 : 0); if (d < md) { md = d; m = q; } }
  if (m) foca(m);
};

// Dica flutuante: T.dica(elemento, () => conteúdo). Mouse e foco de teclado; no toque quem mostra é a tela
let dicaEl = null, dicaDe = null, mx = 0, my = 0;
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (dicaEl && dicaDe && !dicaEl.preso) lugarDica(); }, { passive: true });
T.dica = (e, faz) => { const m = q => {
  if (q.pointerType === 'touch' || T.apertado()) return; mx = q.clientX; my = q.clientY; mostraDica(e, faz);
};
e.addEventListener('pointerenter', m);
e.addEventListener('pointerleave', () => dicaDe === e && T.fechaDica());
  e.addEventListener('focus',
    () => {
      if (Controle.visivel(e) && !T.apertado()) {
        mostraDica(e, faz);
        if (dicaEl) { dicaEl.preso = 1; const r = e.getBoundingClientRect(); mx = r.right; my = r.top; lugarDica(); }
      }
    });
  e.addEventListener('blur', () => dicaDe === e && T.fechaDica()); return e; };
const mostraDica = (e, faz) => {
  T.fechaDica(); if (T.arrasta) return; const c = faz(); if (!c) return; dicaDe = e;
  dicaEl = el('div.dica.tl-dica', c); $('telas').append(dicaEl); dicaEl.preso = 0; lugarDica();
};
const lugarDica = () => {
    const r = dicaEl.getBoundingClientRect(), livre = document.querySelector('#telas [data-livre]'), q = livre && livre.offsetParent &&
    livre.getBoundingClientRect();
  const lim = q && mx < q.left ? q.left - 6 : innerWidth - 8;                       // não cobre o painel que mostra o efeito da peça
  let x = mx + 20, y = my + 16; if (x + r.width > lim) x = mx - r.width - 16;
  if (y + r.height > innerHeight - 8) y = innerHeight - 8 - r.height;
  dicaEl.style.left = (Math.max(8, x) | 0) + 'px'; dicaEl.style.top = (Math.max(8, y) | 0) + 'px';
};
T.fechaDica = () => { if (dicaEl) dicaEl.remove(); dicaEl = dicaDe = null; };
// Janelinha presa a um elemento (dividir pilha, quantidade, escolher espaço)
let pop = null;
T.pop = (perto, conteudo, classe = '') => {
  T.fechaPop(); T.fechaDica(); pop = el('div.tl-pop' + (classe ? '.' + classe : ''), conteudo);
  $('telas').append(pop);
  const r = perto.getBoundingClientRect ? perto.getBoundingClientRect() : perto, b = pop.getBoundingClientRect();
  let x = r.left + r.width / 2 - b.width / 2, y = r.bottom + 10;
  if (y + b.height > innerHeight - 8) y = r.top - b.height - 10;
  pop.style.left = clamp(x, 8, Math.max(8, innerWidth - b.width - 8)) + 'px';
  pop.style.top = clamp(y, 8, Math.max(8, innerHeight - b.height - 8)) + 'px';
  const f = pop.querySelector('input') || pop.querySelector('button');
  if (f && !T.toque()) f.focus();
  setTimeout(() => addEventListener('pointerdown', foraPop, true), 0);
  return pop;
};
T.popAberto = () => !!pop;
const foraPop = e => { if (pop && !pop.contains(e.target)) T.fechaPop(); };
T.fechaPop = () => { if (!pop) return false; pop.remove(); pop = null; removeEventListener('pointerdown', foraPop, true); return true; };
// Escolha de quantidade com régua. o: { rotulo, min, max, val, preco(n) → texto, ok(n), botao }
T.quantia = (perto, o) => {
  let n = o.val ?? Math.ceil(o.max / 2);
  const num = el('b.tl-q-n', n), pre = el('p.tl-q-p'), reg = el('input.faixa.tl-regua',
    { type: 'range', min: String(o.min ?? 1), max: String(o.max), 'aria-label': o.rotulo });
  reg.value = n;
  const muda = v => {
    n = clamp(v | 0, o.min ?? 1, o.max); reg.value = n; num.textContent = n;
    reg.style.setProperty('--v', o.max > (o.min ?? 1) ? (n - (o.min ?? 1)) / (o.max - (o.min ?? 1)) : 1);
    pre.textContent = o.preco ? o.preco(n) : '';
  };
  reg.oninput = () => muda(+reg.value);
  const ok = () => { T.fechaPop(); o.ok(n); };
  reg.addEventListener('keydown', e => { if (e.code === 'Enter') ok(); });
  T.pop(perto, [el('h4', o.rotulo), el('div.tl-q',
    el('button.botao.icone.fantasma', { onclick: () => muda(n - 1), 'aria-label': 'Menos um' }, icone('menos')), num,
    el('button.botao.icone.fantasma', { onclick: () => muda(n + 1), 'aria-label': 'Mais um' }, icone('mais'))), reg, pre,
    el('div.tl-linha', el('button.botao', { onclick: () => muda(o.max) }, 'Tudo'),
      el('button.botao.pri', { onclick: ok }, o.botao || 'Confirmar'))], 'quantia');
    muda(n);
};

// ---------- 3. itens ----------
const fila = []; let correndo = false; const prontos = new Set();
let rodou = 0;
const roda = () => {
  const t = performance.now();
  const folga = window.VEU && VEU.state === 'menu' ? clamp((t - rodou) * .4, 15, 60) : 7; rodou = t;      // com o mundo parado sobra tempo
  while (fila.length && performance.now() - t < folga) {
    const [im, id] = fila.shift(); if (!im.isConnected && fila.length > 40) continue;
    try { im.src = Icons.get(id); prontos.add(id); im.classList.remove('vem'); } catch (e) { /* sem ícone */ }
  }
  correndo = fila.length > 0; if (correndo) requestAnimationFrame(roda);
};
// Imagem do item. Os ícones são pintados aos poucos, para abrir o catálogo inteiro sem engasgo
const img = T.img = (id, c = '', ja) => {
  const i = el('img.tl-img' + (c ? '.' + c : ''), { alt: '', draggable: false });
  i.draggable = false; if (prontos.has(id)) i.src = Icons.get(id);
  else {
    i.classList.add('vem'); ja ? fila.unshift([i, id]) : fila.push([i, id]);
    if (!correndo) { correndo = true; requestAnimationFrame(roda); }
  }
  return i;
};
const idDe = T.id = v => v === null || v === undefined || v === false ? null : typeof v === 'object' ? idDe(v.id ?? v.k ?? v.key) :
    typeof v === 'number' ? v : ID[v] ?? null;
const rar = T.rar = id => { const t = thing(id); return t && t.rar || 0; };
const nome = T.nome = id => { const t = thing(id); return t ? t.name : '?'; };
const ELEM = T.ELEM = { fisico: ['Físico', '#dfe6f2'], fogo: ['Fogo', '#ff8a4a'], gelo: ['Gelo', '#8fe0ff'], raio: ['Raio', '#ffe066'],
  vento: ['Vento', '#9affd0'], agua: ['Água', '#5fb4ff'], luz: ['Luz', '#fff0a8'], sombra: ['Sombra', '#b48cff'], terra: ['Terra', '#c8d878'],
  eter: ['Éter', '#d59cff'], natureza: ['Natureza', '#8ff09a'], cura: ['Cura', '#8ff0b0'], vapor: ['Vapor', '#f0c890'] };
const CLASSE = { espada: 'Espada', katana: 'Katana', montante: 'Montante', lanca: 'Lança', adagas: 'Adagas', arco: 'Arco', cajado: 'Cajado',
  grimorio: 'Grimório', martelo: 'Martelo', pistola: 'Pistola' };
const PARTE = T.PARTE = { cabeca: 'Cabeça', corpo: 'Corpo', botas: 'Botas', capa: 'Capa', anel: 'Anel', amuleto: 'Amuleto', escudo: 'Escudo' };
const TIPO = { material: 'Material', ferramenta: 'Ferramenta', arma: 'Arma', armadura: 'Armadura', acessorio: 'Acessório', comida: 'Comida',
  pocao: 'Poção', missao: 'Item de missão', especial: 'Especial' };
const EFEITO = T.EFEITO = { forca: 'Aumenta a força por um tempo', defesa: 'Endurece a pele por um tempo',
  agilidade: 'Deixa os pés mais leves por um tempo', regen: 'Recupera vida aos poucos', escudo: 'Cria uma barreira de luz' };
const BONUS = { hp: ['Vida'], mana: ['Mana'], vigor: ['Vigor'], dano: ['Ataque', 1], magia: ['Magia', 1], def: ['Defesa'], crit: ['Crítico', 2],
  vel: ['Velocidade', 1], xp: ['Experiência', 1] };
const temRPG = () => typeof RPG !== 'undefined' && RPG.ficha;
// unidade: 0 número, 1 já em %, 2 fração → %, 3 uma casa
const fmt = T.fmt = (v, u) => u === 2 ? Math.round(v * 100) + '%' : u === 1 ? String(Math.round(v * 10) / 10).replace('.', ',') + '%' : u === 3 ?
    v.toFixed(1).replace('.', ',') : String(Math.round(v * 10) / 10).replace('.', ',');
// Item com afixos, melhoria e runa somados. s: espaço da mochila, id ou chave
const espacoDe = s => s && typeof s === 'object' ? s : { id: idDe(s), n: 1 };
const fichaDe = T.fichaDe = s => { const q = espacoDe(s); return temRPG() && q.id >= 256 ? RPG.ficha(q) || thing(q.id) : thing(q.id); };
T.nomeDe = s => { const q = espacoDe(s); return temRPG() && RPG.nome ? RPG.nome(q) : nome(q.id); };
T.precoDe = s => { const q = espacoDe(s); return temRPG() && RPG.preco ? RPG.preco(q) : (thing(q.id) || {}).preco || 0; };
// Números do item: [chave, rótulo, valor, unidade]
const numeros = T.numeros = it => {
  const L = []; if (!it || it.id < 256) return L;
  if (it.tipo === 'arma') {
    L.push(['dano', 'Dano', it.dano, 0], ['ritmo', 'Golpes por segundo', 1 / it.cad, 3], ['alc', 'Alcance', it.alc, 0]);
    if (it.crit) L.push(['crit', 'Crítico', it.crit, 2]); if (it.mana) L.push(['mana', 'Poder mágico', it.mana, 0]);
  }
  else if (it.tipo === 'ferramenta') L.push(['spd', 'Velocidade de mineração', it.spd, 3], ['tier', 'Nível de extração', it.tier, 0],
    ['dano', 'Dano', it.dano, 0]);
  else if (it.tipo === 'armadura') { L.push(['def', 'Defesa', it.def, 0]); if (it.mana) L.push(['mana', 'Mana', it.mana, 0]); }
  else if (it.cura) L.push(['cura', 'Recupera vida', it.cura, 0]);
  else if (it.tipo === 'pocao' && it.mana) L.push(['mana', 'Recupera mana', it.mana, 0]);
  if (it.def && it.tipo !== 'armadura') L.push(['def', 'Defesa', it.def, 0]);
  const b = it.bonusTotal || it.bonus || {};
  for (const k in b) {
    if (it.tipo === 'arma' && (k === 'crit' || k === 'cad')) continue;
    const r = temRPG() && RPG.BONUS[k], q = r ? [r.nome, r.pc ? r.x === 100 ? 2 : 1 : 0] : BONUS[k] || [k];
    if (b[k]) L.push(['b_' + k, q[0], b[k], q[1] || 0]);
  }
  return L;
};
const equipado = T.equipado = (G, p) => idDe((G.player.equip || {})[p]);
// Com o que comparar: a peça vestida no mesmo lugar ou a arma na mão (ou a primeira arma da barra) → espaço
const rival = T.rival = (G, it) => {
  if (!it || it.id < 256) return null; const P = G.player;
  if (it.parte) { const e = (P.equip || {})[it.parte]; return e ? espacoDe(e) : null; }
  if (it.tipo !== 'arma') return null;
  const B = P.bag.s, arma = s => s && ITEMS[s.id] && ITEMS[s.id].tipo === 'arma'; return arma(P.item) ? P.item : B.slice(0, 9).find(arma) || null;
};
T.tipoDe = it => it.id < 256 ? 'Bloco' : it.tipo === 'arma' ? CLASSE[it.classe] || 'Arma' : it.parte ? PARTE[it.parte] || 'Equipamento' :
    TIPO[it.tipo] || 'Item';
/* Dica rica de item. o: { st: espaço, comparar: true, preco: texto, pe: texto, vestido } */
T.dicaItem = (G, id, o = {}) => {
  const it = thing(id); if (!it) return null;
  const st = o.st || { id, n: 1 }, f = fichaDe(st) || it, r = it.rar || 0, riv = o.comparar === false ? null : rival(G, it), R = riv &&
      riv !== o.st ? riv : null, A = numeros(f), B = R ? numeros(fichaDe(R)) : [], dc = temRPG() && RPG.dica ? RPG.dica(st) : null;
  const lin = A.map(([k, n, v, u]) => { const b = B.find(q => q[0] === k), d = R ? v - (b ? b[2] : 0) : 0, c = Math.abs(d) < .005 ? '' : d > 0 ?
      'sobe' : 'desce';
    return el('li', el('span', n), el('b', fmt(v, u)), R && el('em.' + (c || 'igual'), c ? (d > 0 ? '+' : '−') + fmt(Math.abs(d), u) : '=')); });
  for (const [k, n, v, u] of B) if (!A.some(q => q[0] === k)) lin.push(el('li.falta', el('span', n), el('b', '0'), el('em.desce', '−' + fmt(v, u))));
  const dur = it.dur && st.d !== undefined ? st.d / it.dur : null, runa = st.e && temRPG() && RPG.RUNAS && RPG.RUNAS[st.e], cj = dc &&
      dc.conjunto, vale = T.precoDe(st), ef = it.efeito && temRPG() && RPG.EFEITOS && RPG.EFEITOS[it.efeito];
  return el('div.tl-ficha', { d: { rar: r } }, el('div.tl-ficha-t', el('div.tl-ficha-i', img(id, '', 1)),
    el('div', el('h3', T.nomeDe(st)),
      el('p', el('b', RAR[r].nome), ' · ', T.tipoDe(it),
        f.elem && el('span.tl-elem', { st: `--c:${(ELEM[f.elem] || ELEM.fisico)[1]}` }, (ELEM[f.elem] || [f.elem])[0])))),
    lin.length ? el('ul.tl-ficha-n', lin) : null, R && el('p.tl-ficha-c', 'Comparado a ',
      el('b', { d: { rar: thing(R.id).rar || 0 } }, T.nomeDe(R))), runa && el('p.tl-ficha-e', { st: `color:${runa.cor}` },
      `Runa ${runa.nome}: ${runa.texto(RPG.ondeDe(it))}`),
    it.efeito && el('p.tl-ficha-e', ef ? `${ef.nome} por ${it.dura || (it.tipo === 'pocao' ? 60 : 90)} s` : EFEITO[it.efeito] || it.efeito),
    dur !== null && el('div.tl-dur', { st: `--p:${(dur * 100).toFixed(0)}%;--c:${dur > .5 ? '#8ff09a' : dur > .2 ? '#ffd35c' : '#ff7a8c'}` },
      el('span', 'Resistência'), el('i'), el('b', `${st.d} / ${it.dur}`)),
    cj && el('div.tl-conj', el('p', el('b', cj.nome), ` ${cj.tem} de 3`),
      cj.partes.map(q => el('p' + (q.ativo ? '.on' : ''), `${q.n} peças: ${q.t}`))), it.desc ? el('p.tl-ficha-d', Controle.txt(it.desc)) : null,
    it.id < 256 && it.uso && USO[it.uso] && el('p.tl-ficha-e', USO[it.uso]), it.id < 256 && it.light && it.light.some(v => v > 3) &&
        el('p.tl-ficha-e', 'Ilumina em volta'),
    (o.preco || vale > 0) && el('p.tl-ficha-p', icone('moeda'), o.preco ? o.preco : `Vale ${milhar(vale)} ${vale === 1 ? 'áureo' : 'áureos'}`),
        o.pe && el('p.tl-ficha-pe', o.pe));
};
const USO = { bancada: 'Estação: móveis, ferramentas e blocos', forno: 'Estação: fundir minério e assar comida',
  bigorna: 'Estação: armas e armaduras', caldeirao: 'Estação: poções', runas: 'Estação: itens mágicos', cama: 'Serve para dormir até a manhã',
  viagem: 'Ponto de viagem rápida', quadro: 'Contratos da guilda', bau: 'Guarda tesouros' };
// Espaço de item. o: { st, id, n, vazio: glifo, tecla }
T.espaco = (o = {}) => { const s = o.st, id = s ? s.id : o.id, n = s ? s.n : o.n, it = id !== undefined && id !== null ? thing(id) : null,
    e = el('button.slot.tl-slot' + (it ? '' : '.vazio') + (o.classe ? '.' + o.classe : ''),
  { d: { rar: it ? it.rar || 0 : null }, 'aria-label': it ? `${it.name}${n > 1 ? ', ' + n : ''}` : o.rotulo || 'Espaço vazio' });
  if (it) {
    e.append(img(id, '', o.ja || o.classe === 'peq')); if (n > 1) e.append(el('b.n', n > 999 ? '999+' : n));
    if (it.dur && s && s.d !== undefined && s.d < it.dur) e.append(el('i.dur', { st: `--v:${s.d / it.dur}` }));
  } else if (o.vazio) e.append(icone(o.vazio, 'vz'));
  if (o.tecla) e.append(el('kbd.tecla', o.tecla)); return e; };
// Veste ou empunha o item do espaço i. Usa o RPG; sem ele, faz a troca aqui mesmo
T.equipa = (G, i) => {
  const P = G.player, s = P.bag.s[i], it = s && ITEMS[s.id]; if (!it) return false;
  if (it.parte) {
    if (typeof RPG !== 'undefined' && RPG.equipa) { const r = RPG.equipa(i); if (r === false) return false; } else {
      const v = idDe(P.equip[it.parte]); P.equip[it.parte] = it.key;
      P.bag.s[i] = v !== null ? { id: v, n: 1 } : null;
      Bus.emit('mochila');
    }
    som('equipa'); return true;
  }
  if (it.tipo === 'arma' || it.tipo === 'ferramenta') {
    if (i < 9) G.escolhe(i);
    else { const j = P.sel; P.bag.s[i] = P.bag.s[j]; P.bag.s[j] = s; Bus.emit('mochila'); }
    som('equipa'); return true;
  }
  return false;
};
T.tira = (G, p) => {
  const P = G.player, v = idDe(P.equip[p]); if (v === null) return false;
  if (typeof RPG !== 'undefined' && RPG.tira) { if (RPG.tira(p) === false) { T.recado('A mochila está cheia', 'ruim'); return false; } } else {
    if (P.bag.add(v, 1)) { T.recado('A mochila está cheia', 'ruim'); return false; }
    P.equip[p] = null; Bus.emit('mochila');
  }
  som('equipa'); return true;
};
// Usa comida, poção ou especial do espaço i sem olhar para o mundo
T.usa = (G, i) => {
  const P = G.player, s0 = P.sel, a = G.aim, st = G.state, ant = JSON.stringify([P.bag.s[i], P.hp, P.mana, (P.efeitos || []).length]);
  let r = false; P.sel = i;
  G.aim = { h: null, e: null };
  try { r = P.usa(); } catch (e) { console.error('usar item', e); }
  P.sel = s0; G.aim = a; if (G.state !== st && st === 'menu' && !G.tela) return true;
  return r === true || JSON.stringify([P.bag.s[i], P.hp, P.mana, (P.efeitos || []).length]) !== ant;
};
T.solta = (G, i, n) => {
  const P = G.player, s = P.bag.s[i]; if (!s) return; const it = ITEMS[s.id];
  if (it && it.tipo === 'missao') { T.recado('Isso é importante demais para deixar para trás', 'ruim'); return; }
  n = Math.min(n || s.n, s.n);
  const d = P.dir(), e = G.ents.solta(s.id, n, P.x + d[0] * .8, P.y + 1.3, P.z + d[2] * .8);
  if (e) { e.vx = d[0] * 6; e.vz = d[2] * 6; e.vy = 3; e.idade = -2.5; if (s.d !== undefined) e.d = s.d; if (s.af || s.m || s.e) e.slot = { ...s, n: 1 }; Juntos.larga(e); }
  s.n -= n; if (s.n <= 0) P.bag.s[i] = null; Bus.emit('mochila'); som('pop');
};

// ---------- 4. vitrine: o personagem vivo num canvas ----------
/* T.vitrine(w, h, { visual() , maos(), pose, corte }) → { el, gesto(nome), para() }. Arrastar gira. Para sozinha quando sai da página */
T.vitrine = (w, h, o = {}) => {
  const k = el('canvas.tl-vitrine', { width: w, height: h }), g = k.getContext('2d'), V = { el: k, yaw: o.yaw ?? .42, alvo: o.yaw ?? .42,
    t0: performance.now(), gn: null }, est = {};
  let ult = 0, on = false, ty = 0;
  V.gesto = (n, dur = .9) => { V.gn = n; V.gt = performance.now(); V.gd = dur * 1000; }; V.para = () => { on = false; };
  const passo = t => { if (!on) return;
  if (!k.isConnected) { if (++V.fora > 20) { on = false; return; } } else V.fora = 0;
  requestAnimationFrame(passo); if (t - ult < 38 || typeof Personagem === 'undefined') return;
  const dt = Math.min(.1, (t - ult) / 1000); ult = t; V.yaw += (V.alvo - V.yaw) * (1 - Math.exp(-dt * 9));
  let p = o.pose, q;
  if (V.gn) { q = (t - V.gt) / V.gd; if (q >= 1) V.gn = null; else p = V.gn; }
    try {
      const v = o.visual(), c = Personagem.vivo(v, w, h,
        {
          t: (t - V.t0) / 1000, yaw: V.yaw, pose: p, k: q, corte: o.corte, maos: o.maos ? o.maos() : undefined, est, pisca: 1, expr: V.gn ?
              undefined : o.expr, zoom: o.zoom
        });
      if (c) { g.clearRect(0, 0, w, h); g.drawImage(c, 0, 0); }
    } catch (e) { if (!V.erro) { V.erro = 1; console.error('vitrine', e); } on = false; } };
  k.addEventListener('pointerdown',
    e => {
      ty = e.clientX; const y0 = V.alvo;
      const m = q => { V.alvo = y0 + (q.clientX - ty) * .012; }, s = () => {
        removeEventListener('pointermove', m); removeEventListener('pointerup', s);
        removeEventListener('pointercancel', s);
      };
      addEventListener('pointermove', m); addEventListener('pointerup', s); addEventListener('pointercancel', s);
    });
  V.fora = 0; on = true; requestAnimationFrame(passo); return V;
};
T.maosDe = G => {
  const P = G.player, s = P.item, it = s && ITEMS[s.id], e = idDe((P.equip || {}).escudo);
  return { D: it && (it.tipo === 'arma' || it.tipo === 'ferramenta') ? it.key : null, E: e !== null && e !== undefined ? 'escudo' : null };
};
T.visualDe = G => typeof Personagem !== 'undefined' ? Personagem.visualJogador(G.player) : null;
// Retrato de quem fala, de companheiro ou de bicho → canvas. v: objeto visual, chave de Personagem.prontos, chave de npc ou de Reg.bicho
T.visual = v => {
  if (v && typeof v === 'object') return v; if (v === 'jogador') return T.visualDe(VEU);
  if (typeof Personagem !== 'undefined' && Personagem.prontos[v]) return Personagem.prontos[v];
  const n = Reg.npc[v]; return n && n.visual !== v ? T.visual(n.visual) : null;
};
// Bicho no canvas. O sorteio de cor de cada bicho fica preso, para o mesmo aparecer sempre igual
T.bicho3d = (k, w, h, o = {}) => {
  const r0 = Math.random, q = k === 'ruido' ? enquadraRuido(o) : o; let n = strSeed(k) >>> 0;
  Math.random = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
  try { return Reg.kitMonstro.retrato(VEU, k, w, h, q); } finally { Math.random = r0; }
};
// O Ruído é um enxame de cacos que só se junta na animação: a caixa da malha não diz o tamanho dele (2,1 de altura, meio a 0,95)
function enquadraRuido(o) {
  const a = VEU.R.malha('ruido').bb, c = VEU.R.malha('ruido_est').bb, mn = i => Math.min(i === 1 ? Math.max(a[1], -.3) : a[i], c[i]),
    mx = i => Math.max(a[i], c[i]), H = mx(4) - mn(1), L = Math.max(H, (mx(3) - mn(0)) * .55, (mx(5) - mn(2)) * .4);
  return { ...o, zoom: L / 2.1 * (o.zoom || 1), alto: ((mn(1) + mx(4)) / 2 - .95) / H };
}
const retratos = new Map();
T.retrato = (v, w, h, o = {}) => {
  const vis = T.visual(v), G = VEU, ch = (vis ? JSON.stringify(vis) : v) + w + 'x' + h + JSON.stringify(o);
  let c = retratos.get(ch); if (c) return c;
  try {
    if (vis) c = Personagem.vivo(vis, w, h, { corte: 'busto', ...o });
    else if (Reg.bicho[v] && Reg.bicho[v].modelo && Reg.kitMonstro) c = T.bicho3d(v, w, h,
      { expr: o.expr === 'neutro' ? 'normal' : o.expr, falando: o.falando, zoom: o.zoom, giro: o.giro });
  } catch (e) { console.error('retrato ' + v, e); }
  if (!c) return null;
  if (retratos.size > 90) retratos.delete(retratos.keys().next().value);
  retratos.set(ch, c); return c;
};
// Copia um retrato para um canvas novo (o cache guarda o original)
T.quadro = (v, w, h, o, c = '') => {
  const k = el('canvas.tl-ret' + (c ? '.' + c : ''), { width: w, height: h }), r = T.retrato(v, w, h, o);
  if (r) k.getContext('2d').drawImage(r, 0, 0); return k;
};
// O mesmo, um por quadro: a tela abre na hora e os rostos chegam em seguida
const vindo = [];
const chama = () => { const f = vindo.shift(); if (f) { f(); requestAnimationFrame(chama); } };
T.quadroLogo = (v, w, h, o, c = '') => {
  const k = el('canvas.tl-ret.vem' + (c ? '.' + c : ''), { width: w, height: h }); vindo.push(() => {
    if (!k.isConnected) return; const r = T.retrato(v, w, h, o); if (r) k.getContext('2d').drawImage(r, 0, 0); k.classList.remove('vem');
  });
  if (vindo.length === 1) requestAnimationFrame(chama); return k;
};

// ---------- 5. memória: o que já foi explorado, visto e lido ----------
const CEL = T.CEL = 48, LAD_ = T.LADO = 80, novaMem = () => ({ exp: {}, lug: {}, obras: {}, via: {}, bichos: {}, livros: [], novo: 0, vistos: {} });
T.mem = novaMem();
T.grade = d => T.mem.exp[d] || (T.mem.exp[d] = new Uint8Array(LAD_ * LAD_));
T.explorado = (x, z, d) => {
  const g = T.mem.exp[d]; if (!g) return 0;
  const i = Math.floor(x / CEL) + LAD_ / 2, j = Math.floor(z / CEL) + LAD_ / 2;
  return i < 0 || j < 0 || i >= LAD_ || j >= LAD_ ? 0 : g[j * LAD_ + i];
};
const revela = (d, x, z, r) => {
  const g = T.grade(d), R = Math.ceil(r / CEL), a = Math.floor(x / CEL) + LAD_ / 2, b = Math.floor(z / CEL) + LAD_ / 2;
  let m = false;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const u = a + i, v = b + j;
    if (u < 0 || v < 0 || u >= LAD_ || v >= LAD_ || (i * i + j * j) * CEL * CEL > r * r) continue;
    if (!g[v * LAD_ + u]) { g[v * LAD_ + u] = 1; m = true; }
  }
  if (m) T.mapaMudou = (T.mapaMudou || 0) + 1; return m;
};
T.revela = revela;
const emTexto = g => {
  let s = '';
  for (let i = 0; i < g.length; i += 6) {
    let v = 0; for (let k = 0; k < 6; k++) v = v << 1 | (g[i + k] ? 1 : 0); s += String.fromCharCode(48 + v);
  }
  return s;
}, deTexto = s => {
  const g = new Uint8Array(LAD_ * LAD_);
  for (let i = 0; i < s.length; i++) {
    const v = s.charCodeAt(i) - 48;
    for (let k = 0; k < 6; k++) if (i * 6 + k < g.length) g[i * 6 + k] = v >> (5 - k) & 1;
  }
  return g;
};
T.NOME_OBRA = { vila_campos: 'Vila de Campos', vila_hana: 'Vila das Cerejeiras', vila_neve: 'Vila Nevada', vila_deserto: 'Vila do Oásis',
  vila_lume: 'Vila dos Cogumelos', vila_pantano: 'Vila das Palafitas', vila_canion: 'Vila Mineira', moinho_solitario: 'Moinho solitário',
  estalagem: 'Estalagem da estrada', torre_vigia: 'Torre de vigia', acampamento: 'Acampamento', caravana: 'Caravana', santuario: 'Santuário',
  ponte_coberta: 'Ponte coberta', farol: 'Farol', casa_bruxa: 'Casa da bruxa', termas: 'Fontes termais', templo_musgo: 'Templo de musgo',
  cripta: 'Cripta', torre_mago: 'Torre do mago', acampamento_goblins: 'Acampamento goblin', ninho_aranhas: 'Ninho de aranhas',
  navio_caido: 'Navio caído', dragao_petrificado: 'Dragão petrificado', circulo_runico: 'Círculo rúnico', obelisco_umbral: 'Obelisco umbral',
  biblioteca_enterrada: 'Biblioteca enterrada', castelo_ruinas: 'Castelo em ruínas', ilha_templo: 'Templo nas nuvens',
  jardim_secreto: 'Jardim secreto', robo_adormecido: 'Gigante adormecido', espada_na_pedra: 'Espada na pedra' };
T.nomeLugar = (k, seed) => {
  if (!k) return 'Lugar sem nome'; const l = Atlas.lugar(seed ?? VEU.world.seed, k); if (l) return l.nome;
  const q = String(k).split('@')[0]; return T.NOME_OBRA[q] || q.replace(/_/g, ' ');
};
const nomeObra = o => {
  try { const q = Reg.kitHud && Reg.kitHud.nomeObra && Reg.kitHud.nomeObra(o); if (q && q.nome) return q.nome; } catch (e) { /* usa a tabela */ }
  return T.NOME_OBRA[o.key] || 'Ruínas';
};
const descobre = (G, marca) => { const M = T.mem, dim = G.dim, id = marca.id;
if (M.via[id]) return false;
const ob = String(id).split('#')[0], oq = G.world.obras.get(ob), nm = Atlas.lugar(G.world.seed, marca.lugar) || !oq ?
    T.nomeLugar(marca.lugar) : nomeObra(oq);
M.via[id] = { nome: nm, dim, x: marca.x, y: marca.y, z: marca.z, rot: marca.rot || 0, lugar: marca.lugar };
revela(dim, marca.x, marca.z, 260);
  if (typeof Fx !== 'undefined') try {
    Fx.coluna(marca.x, marca.y, marca.z, { cor: 0x7fe6ff, dur: 1.6 });
    Fx.solta('luz', marca.x, marca.y + 1.2, marca.z);
  } catch (e) { /* só enfeite */ }
  som('descoberta', { x: marca.x, y: marca.y, z: marca.z });
  G.aviso(`Pedra de viagem desperta: ${nm}`, 'bom');
  Bus.emit('descobriu', { tipo: 'viagem', chave: marca.lugar, nome: nm });
  if (typeof RPG !== 'undefined' && RPG.xp) RPG.xp(20); return true; };
T.usaPedra = (G, marca) => { if (marca && !T.mem.via[marca.id]) { descobre(G, marca); return; } G.abre('viagem', { de: marca && marca.id }); };
// Olha em volta de tempos em tempos: revela o mapa, marca lugares, bichos e construções
const olha = G => {
  if (G.state === 'titulo' || !G.ready || DIMS[G.dim].key === 'palco') { if (G.state !== 'titulo') vePerto(G); return; }
  const P = G.player, M = T.mem, alto = clamp((P.y - 90) / 90, 0, 1);
  revela(G.dim, P.x, P.z, 170 + alto * 150);
  for (const l of Atlas.lugares(G.world.seed, G.dim)) if (!M.lug[l.key] && Math.hypot(l.x - P.x, l.z - P.z) < l.r + 26 && (!l.aereo ||
      P.y > l.y - 40 || Math.hypot(l.x - P.x, l.z - P.z) < 40)) {
    M.lug[l.key] = 1; revela(G.dim, l.x, l.z, l.r + 120);
    Bus.emit('descobriu', { tipo: 'lugar', chave: l.key, nome: l.nome, sub: l.sub });
  }
  for (const o of G.world.obras.values()) if (!M.obras[o.id] && T.NOME_OBRA[o.key] && Math.hypot(o.x - P.x, o.z - P.z) < 34 &&
      Math.abs(o.y - P.y) < 40) {
    const nm = nomeObra(o);
    M.obras[o.id] = { k: o.key, n: nm, x: Math.round(o.x), z: Math.round(o.z), dim: G.dim };
    Bus.emit('descobriu', { tipo: 'obra', chave: o.key, nome: nm });
  }
  vePerto(G);
};
const NAO_BICHO = /^(humano|item|pip|planador|carroca|moto_vapor|mecha|aeronave|trem_eco|projetil)$/;
T.ehBicho = k => Reg.bicho[k] && Reg.bicho[k].modelo && !NAO_BICHO.test(k) && !/^_/.test(k);
const vePerto = G => {
  const P = G.player, M = T.mem;
  for (const e of G.ents.list) {
    if (e.morto || !T.ehBicho(e.tipo)) continue; const b = M.bichos[e.tipo]; if (b && b.v) continue;
    const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz), r = e.h > 3 ? 60 : 24;
    if (d < r && (d < 7 || (dx * G.camDir[0] + dz * G.camDir[2]) / d > .6)) {
      M.bichos[e.tipo] = { v: 1, m: b ? b.m : 0 };
      M.novo++; M.vistos['b_' + e.tipo] = 1;
      Bus.emit('descobriu', { tipo: 'bicho', chave: e.tipo, nome: e.def.nome });
      if (G.state === 'jogo') G.aviso(`Novo no bestiário: ${e.def.nome}`, 'dica');
      return;
    }
  }
};
Bus.on('morreu',
  (e, de) => {
    if (!e || !T.ehBicho(e.tipo) || !window.VEU) return;
    if (de && de !== VEU.player && !(de.time === 'aliado')) return;
    const M = T.mem, b = M.bichos[e.tipo] || (M.bichos[e.tipo] = { v: 1, m: 0 });
    b.v = 1; b.m++;
  });

// Para onde uma missão manda ir agora, mesmo sem estar rastreada → { x, y, z, dim, r, lugar } ou null
T.alvoDe = k => {
  const H = typeof Historia !== 'undefined' ? Historia : null; if (!H || !H.passoDe) return null;
  try {
    const r = H.rastreada(); if (r && r.chave === k) return r.alvo || null; const p = H.passoDe(k);
    const al = p ? p.alvo && p.alvo(VEU, H.estadoSalvo.m[k]) : H.estado(k) === 'pronta' && H.povo ? H.povo.guildaPerto() : null; return al ? H.rota(al) : null;
  } catch (e) { return null; }
};

// ---------- 6. viagem rápida ----------
T.viaja = (G, id, ponto) => {
  const d = ponto || T.mem.via[id]; if (!d || T.viajando) return false;
  if (G.chefe) { T.recado('A pedra não responde no meio desta luta', 'ruim'); return false; }
  T.viajando = true; if (G.tela) G.fechaTela(); G.solta(); G.vai('cena'); som('viagem');
  const P = G.player, v = el('div.tl-passa', el('i', { html: ANEL }), el('small', d.dim === G.dim ? 'Rumo a' : DIMS[d.dim].nome), el('p', d.nome));
  $('telas').append(v); requestAnimationFrame(() => v.classList.add('on'));
  if (typeof Fx !== 'undefined') try { Fx.coluna(P.x, P.y, P.z, { cor: 0x7fe6ff, dur: 1 }); } catch (e) { /* só enfeite */ }
  const chega = () => { const W = G.world, s = vaga(W, d);
  P.x = s[0]; P.y = s[1]; P.z = s[2]; P.vx = P.vy = P.vz = 0; P.fall = 0; P.yaw = s[3]; P.pitch = 0;
  for (const e of G.ents.list) if (e.segue || e.comp) {
    e.x = P.x + rnd(-1.5, 1.5); e.y = P.y + .5; e.z = P.z + rnd(-1.5, 1.5); e.vx = e.vy = e.vz = 0;
  }
    T.viajando = false; if (G.state === 'cena') G.joga(); v.classList.remove('on'); setTimeout(() => v.remove(), 700);
    Bus.emit('viajou', d);
    if (typeof Fx !== 'undefined') try { Fx.onda(P.x, P.y + .1, P.z, { cor: 0x7fe6ff, raio: 5 }); } catch (e) { /* só enfeite */ } };
  setTimeout(() => {
      const pos = [Math.floor(d.x), Math.floor(d.y) + 3, Math.floor(d.z)];
      if (d.dim !== G.dim) G.vaiPara(d.dim, pos);
      else {
        P.x = d.x; P.y = d.y + 3; P.z = d.z; P.vx = P.vy = P.vz = 0; G.ready = false;
        for (const e of G.ents.list) if (e.segue || e.comp) { e.x = P.x; e.y = P.y; e.z = P.z; }
      }
      const t0 = performance.now(), ve = () => {
        const ja = performance.now() - t0;                                          // o nome do lugar fica um instante, mesmo se o mundo já estiver pronto
        if ((ja > 750 && G.ready && G.world.em(d.x, d.y, d.z) !== -1) || ja > 25000) return chega();
        P.vy = 0;
        if (d.dim === G.dim) { P.x = d.x; P.y = d.y + 3; P.z = d.z; }
        setTimeout(ve, 80);
      };
      setTimeout(ve, 160);
    }, 520);
  return true;
};
// Chão livre em volta da pedra, de frente para ela
const vaga = (W, d) => {
  let m = null, md = 1e9;
  const X = Math.floor(d.x), Y = Math.floor(d.y), Z = Math.floor(d.z);
  for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
    const r = Math.hypot(dx, dz); if (r < 1.9 || r > 5.4) continue;
    for (let dy = -3; dy <= 2; dy++) {
      const y = Y + dy;
      if (!W.solid(X + dx, y - 1, Z + dz) || W.hit(X + dx + .5, y + .05, Z + dz + .5, .3, 1.8) || LIQ[Math.max(0, W.get(X + dx, y, Z + dz))]) continue;
      const q = Math.abs(r - 2.6) + Math.abs(dy) * .8 + (dz < 0 ? .3 : 0);
      if (q < md) { md = q; m = [X + dx + .5, y + .06, Z + dz + .5]; }
      break;
    }
  }
  if (!m) m = [d.x, Math.max(Y + 1, W.top(X, Z) + 1) + .1, d.z]; return [...m, Math.atan2(m[0] - d.x, m[2] - d.z)];
};

// ---------- 7. grupo ----------
const COMP = T.COMP = { lyra: ['Lyra', 'Escudeira de Solária', 'Defende na linha de frente. Tropeça com coragem.', 'escudo'],
  kaede: ['Kaede', 'Arqueira ronin', 'Acerta de longe o que você nem viu. Cobra em dango.', 'alvo'],
  tobias: ['Tobias', 'Engenheiro de Brasaforja', 'Pistola a vapor, torretas e o robozinho Parafuso.', 'bigorna'],
  nyx: ['Nyx', 'Maga das sombras', 'Prende, amaldiçoa e faz comentários.', 'especial'],
  soren: ['Soren', 'Curandeiro de Nívea', 'Cura o grupo e carrega as malas de todo mundo.', 'coracao'] };
const ORDENS = [['segue', 'Seguir', 'Anda com você e luta quando você luta'], ['espera', 'Esperar', 'Guarda este ponto até nova ordem'],
  ['ataca', 'Atacar', 'Avança em tudo que for hostil'], ['solto', 'Livre', 'Age por conta própria por perto']];
const LACO = [[0, 'Conhecidos'], [20, 'Colegas'], [40, 'Amigos'], [60, 'Confidentes'], [80, 'Laço de alma']];
Reg.tela.grupo = {
  abre(G) {
        const c = T.casca(G, 'grupo', { titulo: 'Grupo', sub: 'Quem caminha com você',
          pe: [['← →', 'escolher'], [['Q', 'E'], 'trocar de tela'], ['N', 'fechar']] });
    this.pinta(G, c);
  },
  fecha() { T.fechaCasca(); }, tecla(G, k, e) { return T.teclas(G, k, e); },
  pinta(G, c) {
    const Gr = typeof Grupo !== 'undefined' ? Grupo : null, con = Gr ? [...(Gr.conhecidos || [])] : [], n = con.length;
    const campo = Gr ? (Gr.membros || []).map(e => e.comp || e.npc) : [], refaz = () => T.refaz(c, () => this.pinta(G, c)), q = campo.length;
    const ordem = Gr && (Gr.ordemAtual || Gr.modo) || 'segue';
    c.append(
      el('section.tl-g-lista', Object.keys(COMP).map(k => cartao(G, Gr, k, con.includes(k), campo, refaz))),
      el('section.tl-g-ordens.painel', el('h2', 'Ordem do grupo'),
        el('div.tl-g-o', ORDENS.map(([k, nm, d]) => el('button.tl-ordem' + (q && ordem === k ? '.sel' : ''), {
          disabled: !q, 'aria-pressed': String(ordem === k), onclick: () => { Gr.ordem(k); som('click'); refaz(); },
        }, icone(k === 'ataca' ? 'espada' : k), el('b', nm), el('small', d)))),
        el('p.tl-fraco', q ? [`${plural(q, 'companheiro', 'companheiros')} em campo, de no máximo 3. No jogo, `, el('span', { html: Controle.kbd('O', 'ordem', 'tecla tl-tecla') }), ' troca a ordem.'] :
          n ? 'Chame alguém para o campo para dar ordens.' : 'Você viaja só com Pip por enquanto. Companheiros aparecem ao longo da história.')));
  },
};
// Um companheiro: retrato, laço, do que gosta, vida e o que dá para pedir
function cartao(G, Gr, k, sabe, campo, refaz) {
  const fi = Gr && Gr.ficha && Gr.ficha[k] || {}, [nome0, tit0, desc0, glifo] = COMP[k], aqui = campo.includes(k), cheio = campo.length >= 3;
  const l = Gr && Gr.laco ? Gr.laco[k] || 0 : 0, lv = (Gr && Gr.niveis || LACO).filter(q => l >= q[0]).pop();
  const ent = aqui ? Gr.membros.find(e => (e.comp || e.npc) === k) : null, caiu = ent && ent.caido > 0, tarefa = f => () => { f(); setTimeout(refaz, 60); };
  const ret = T.quadroLogo(k, 300, 340, { expr: !sabe ? 'neutro' : caiu ? 'dor' : aqui ? 'feliz' : 'neutro', zoom: 1.02 }, sabe ? '' : 'sombra');
  const cls = 'article.painel.tl-g' + (aqui ? '.aqui' : '') + (sabe ? '' : '.falta');
  if (!sabe) return el(cls, el('div.tl-g-r', ret), el('div.tl-g-t', el('h3', '???'), el('p.tl-ouro', icone(glifo), 'Ainda não se juntou a você')));
  const gosta = l >= 20 ? (fi.gosta || []).map(q => q === 'erva' ? ID.flor_vermelha : ID[q]).filter(q => q !== undefined) : [];
  return el(cls, el('div.tl-g-r', ret, aqui && el('span.tl-selo', 'Em campo')), el('div.tl-g-t',
    el('h3', fi.nome || nome0), el('p.tl-ouro', icone(glifo), fi.titulo || tit0), el('p', fi.desc || desc0),
    el('div.tl-g-mais',
            fi.papel && el('p.tl-g-papel', el('span', fi.papel), fi.elem && el('span', { st: `color:${(ELEM[fi.elem] || ELEM.fisico)[1]}` },
            (ELEM[fi.elem] || [fi.elem])[0])),
      fi.dupla && l >= 40 && el('p.tl-g-dupla', 'Golpe em dupla: ', el('b', fi.dupla)),
      gosta.length ? el('div.tl-g-gosta', el('span', 'Adora'), gosta.map(id => {
        const b = T.espaco({ id, n: 1, classe: 'peq', ja: 1 }); b.tabIndex = -1; T.dica(b, () => T.dicaItem(G, id, { comparar: false })); return b;
      })) : null),
    el('div.tl-laco', { title: `Laço ${Math.round(l)} de 100` }, el('div', el('span', lv[1]), el('b', Math.round(l))), el('i', { st: `--p:${l}%` }),
      el('div.tl-cor', LACO.map(q => el('i' + (l >= q[0] && l > 0 ? '.on' : ''), { html: ic('coracao') })))),
    ent && el('div.tl-vida', { st: `--p:${clamp(ent.hp / ent.hpMax, 0, 1) * 100}%` }, el('span', 'Vida'),
      el('b', caiu ? `de pé em ${Math.ceil(ent.caido)} s` : `${Math.ceil(ent.hp)}/${ent.hpMax}`)),
    el('div.tl-linha',
      aqui ? el('button.botao', { onclick: tarefa(() => { Gr.sai(k); som('click'); }) }, 'Descansar') :
        el('button.botao.pri', { disabled: cheio, onclick: tarefa(() => { Gr.entra(k); som('equipa'); }) }, cheio ? 'Grupo cheio' : 'Chamar'),
      aqui && Gr.presente && el('button.botao.fantasma', { onclick: e => presentear(G, k, e.currentTarget, refaz) }, 'Presente'))));
}

// Presente: mostra o que dá para oferecer; o coração marca o que a pessoa já disse que adora
function presentear(G, k, perto, fim) {
  const P = G.player, L = [], ja = new Set();
  for (const s of P.bag.s) {
    const it = s && ITEMS[s.id];
    if (!it || ja.has(s.id) || !(it.tipo === 'comida' || it.tipo === 'material' || Grupo.gostaDe && Grupo.gostaDe(k, it.key))) continue;
    ja.add(s.id); L.push([s, Grupo.gostaDe && Grupo.gostaDe(k, it.key)]);
  }
  L.sort((a, b) => (b[1] ? 1 : 0) - (a[1] ? 1 : 0));
  T.pop(perto,
    [el('h4', 'Oferecer o quê?'),
      L.length ? el('div.tl-dar',
        L.slice(0, 15).map(([s, bom]) => {
          const b = T.espaco({ st: s });
          if (bom && (Grupo.laco[k] || 0) >= 20) b.append(el('i.tl-ama', { html: ic('coracao') }));
          b.addEventListener('click',
            () => {
              T.fechaPop();
              if (Grupo.presente(k, ITEMS[s.id].key)) {
                som('presente'); T.recado(bom ? 'Acertou em cheio!' : 'Presente aceito', 'bom'); setTimeout(fim, 80);
              } else T.recado('Agora não', 'ruim');
            });
          return b;
        })) : el('p.tl-fraco', 'Nada na mochila serve de presente.')]);
}

// ---------- 8. quadro da guilda ----------
const passosDe = m => (m.passos || []).map(p => typeof p.t === 'function' ? p.t(VEU) : p.t);
T.premio = p => {
  if (!p) return null; const L = [];
  if (p.xp) L.push(el('span.tl-premio', el('b.tl-xp', 'XP'), milhar(p.xp)));
  if (p.moedas) L.push(el('span.tl-premio', icone('moeda'), milhar(p.moedas)));
  for (const q of p.itens || []) {
    const [k, n] = Array.isArray(q) ? q : [q, 1], id = ID[k];
    if (id !== undefined) { const s = T.espaco({ id, n: n || 1, classe: 'peq' }); T.dica(s, () => T.dicaItem(VEU, id)); L.push(s); }
  }
  return el('div.tl-premios', L);
};
const PES = { pronta: 0, nova: 1, ativa: 2, feita: 3 };
Reg.tela.quadro = {
  abre(G) {
    if (typeof Historia !== 'undefined' && Historia.ofertas) try { Historia.ofertas(G); } catch (e) { console.error('ofertas', e); }
    const c = T.casca(G, 'quadro',
      { titulo: 'Quadro da guilda', sub: 'Contratos para quem tem coragem ou contas a pagar', semNav: 1, pe: [['Esc', 'voltar']] });
    this.c = c; this.pinta(G);
  }, fecha() { T.fechaCasca(); }, tecla(G, k, e) { return T.teclas(G, k, e, { semAbas: 1 }); },
  // jogando junto, a resposta vem do dono do mundo um instante depois
  mudou(G) { if (this.c && this.c.isConnected) T.refaz(this.c, () => { this.pinta(G); this.c.querySelector('.tl-cortica').classList.add('calma'); }); },
  pinta(G) {
    const H = typeof Historia !== 'undefined' ? Historia : null, P = G.player, nv = P.nivel || 1;
    const est = k => { try { return H && H.estado ? H.estado(k) : 'nova'; } catch (e) { return 'nova'; } };
    const L = Object.entries(Reg.missao).filter(([, m]) => m.tipo === 'guilda')
      .map(([k, m]) => ({ k, m, e: est(k), trava: (m.req || []).some(r => est(r) !== 'feita') || (m.nivel || 0) > nv + 2 }))
      .filter(q => q.e !== 'feita').sort((a, b) => a.trava - b.trava || PES[a.e] - PES[b.e] || (a.m.nivel || 0) - (b.m.nivel || 0)).slice(0, 24);
    const ja = L.filter(q => q.e === 'ativa' || q.e === 'pronta').length;
    T.sub(ja ? `${plural(ja, 'contrato em andamento', 'contratos em andamento')}` : 'Contratos para quem tem coragem ou contas a pagar');
    limpa(this.c, el('div.tl-cortica', { st: `background-image:url(${cortica()})` }, L.length ? L.map((q, i) => this.papel(G, H, q, i)) :
      el('p.tl-vazio', 'Nenhum contrato hoje. A recepcionista jura que amanhã tem.')));
  },
  papel(G, H, q, i) {
    const m = q.m, faz = () => {
      if (q.e === 'pronta') { H.conclui(q.k); som('moeda'); T.recado(`Pago: ${milhar(m.premio.moedas || 0)} áureos`, 'bom'); T.bolsa(G); }
      else { if (H) H.aceita(q.k); som('carimbo'); T.recado(`Contrato aceito: ${m.nome}`, 'bom'); }
      T.refaz(this.c, () => this.pinta(G)); this.c.querySelector('.tl-cortica').classList.add('calma');
    };
    return el('article.tl-papel' + (q.trava ? '.trava' : '') + ({ ativa: '.aceita', pronta: '.pronta' }[q.e] || ''),
      { st: `--g:${((h01(i, 3, 7, 5) - .5) * 5).toFixed(1)}deg;--a:${i * 40}ms` },
      el('i.tl-tacha'), el('small', q.trava ? `Pede nível ${m.nivel || '?'}` : `Nível ${m.nivel || 1}`), el('h3', m.nome), el('p', m.desc),
      el('ul', passosDe(m).slice(0, 3).map(t => el('li', t))), T.premio(m.premio),
      el('button.botao.pri', { disabled: q.trava || q.e === 'ativa', onclick: faz },
        q.trava ? 'Ainda não' : { nova: 'Aceitar', pronta: 'Receber pagamento' }[q.e] || 'Em andamento'));
  },
};
Bus.on('missao', () => { const G = window.VEU; if (G && G.tela === 'quadro' && Juntos.on) setTimeout(() => { if (G.tela === 'quadro') Reg.tela.quadro.mudou(G); }, 0); });
// Cortiça pintada uma vez: grãos claros e escuros que ladrilham
let corti = null;
const cortica = () => {
  if (corti) return corti; const N = 320, k = document.createElement('canvas'); k.width = k.height = N; const g = k.getContext('2d'), r = rngOf(12);
  g.fillStyle = '#a5714a'; g.fillRect(0, 0, N, N);
  const grao = (x, y, a, b, gi, cor) => {
    g.fillStyle = cor; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, b, gi, 0, 6.3); g.fill(); }
  };
  const T3 = ['rgba(70,36,20,', 'rgba(255,214,158,', 'rgba(126,76,44,'];
  for (let i = 0; i < 26; i++) grao(r() * N, r() * N, 30 + r() * 60, 20 + r() * 40, r() * 3, T3[i % 3] + '.05)');
  for (let i = 0; i < 620; i++) grao(r() * N, r() * N, 1 + r() * 5, 1 + r() * 2.6, r() * 3, T3[i % 3] + (.08 + r() * .2).toFixed(2) + ')');
  return corti = k.toDataURL();
};

// ---------- 9. ajuda ----------
const AJUDA = [
  ['Andar e olhar', [[['W', 'A', 'S', 'D'], 'andar'], ['Mouse', 'olhar'], ['Espaço', 'pular; no ar, segurar abre o planador'], ['Shift', 'correr'],
    ['C', 'agachar, descer, mergulhar'], ['V', 'trocar a câmera'], ['H', 'esconder a interface']]],
  ['Lutar', [['Clique', 'golpear ou minerar'], ['Direito', 'usar, colocar, mirar, bloquear'], ['Q', 'esquivar'], [['R', 'F', 'Z', 'X'], 'magias'],
    ['G', 'suprema'], ['T', 'travar a mira'], ['Y', 'golpe em dupla']]],
  ['Montarias', [['B', 'chama ou desce; segurar abre a escolha'], ['Espaço', 'sobe, salta ou derrapa'], ['C', 'mergulha, desce ou pisa'],
    ['Shift', 'turbo'], ['Clique / Direito', 'armas do veículo'], ['E', 'pousa, atraca ou larga o timão']]],
  ['Aventura', [['E', 'conversar, abrir, atravessar'], ['1–9', 'escolher o que está na mão'], ['O', 'ordem do grupo'],
    ['Enter', 'recado para o grupo, jogando junto'], ['Esc', 'pausa; o jogo salva sozinho']]],
  ['Telas', [['I', 'mochila e fabricação'], ['K', 'habilidades'], ['J', 'diário, bestiário e livros'], ['M', 'mapa e viagem rápida'], ['N', 'grupo'],
    ['L', 'livro de pactos'], ['F1', 'esta ajuda']]]];
const AJUDA_TOQUE = [
  ['Andar e olhar', [['Lado esquerdo', 'arraste para andar; até o fim, corre'], ['Lado direito', 'arraste para olhar'],
    ['Pular', 'segure no ar para planar'], ['Descer', 'agachar e mergulhar']]],
  ['Lutar', [['Golpear', 'toque repetido vira combo; segurar carrega'], ['Usar', 'bloquear, mirar, comer, colocar'], ['Esquivar', 'na hora certa, nada acerta'],
    ['Magias', 'os botões em volta do golpe'], ['Mira', 'trava em um inimigo']]],
  ['Aventura', [['Aviso na tela', 'toque para conversar e abrir'], ['Montaria', 'chama ou desce; segurar abre a escolha'], ['Barra', 'toque no que quer segurar']]],
  ['Telas', [['Mochila', 'e as outras telas pelo menu'], ['Mapa', 'dois dedos aproximam'], ['Pausa', 'ajustes e como jogar']]]];
const CONSELHOS = ['As pedras de viagem despertam com um toque. Depois é só abrir o mapa.',
  'Estantes escondem livros. Quem lê ganha experiência, e às vezes uma boa piada.',
  'Sombras detestam luz: uma tocha no lugar certo vale um escudo.',
  'Bata no elemento em que o inimigo é fraco. O bestiário anota tudo para você.',
  'Comida cozida recupera muito mais que comida crua. Pip insiste nesse ponto.',
  'Segurar o botão direito com um escudo bloqueia; na hora exata, apara.'];
Reg.tela.ajuda = { abre(G) {
    const c = T.casca(G, 'ajuda', { titulo: 'Ajuda', sub: 'Tudo que Pip queria ter explicado com calma', semNav: 1, pe: [['Esc', 'voltar']] });
    c.append(el('div.tl-aj',
      (Controle.ajuda() || (T.toque() ? AJUDA_TOQUE : AJUDA)).map(([t, l]) => el('section.painel', el('h2', t),
        el('dl', l.map(([q, d]) => el('div', Controle.on ? el('dt', { html: Controle.glifos(q) }) : el('dt', [].concat(q).map(x => tecla(x))), el('dd', d)))))),
      el('section.painel.largo', el('h2', 'Conselhos do Pip'),
        el('div.tl-pip', T.quadro('pip', 180, 180, { expr: 'feliz' }), el('ul', CONSELHOS.map(q => el('li', Controle.txt(q))))))));
  }, fecha() { T.fechaCasca(); }, tecla(G, k, e) { return T.teclas(G, k, e, { semAbas: 1 }); } };

// ---------- 10. o sistema: atalhos, usos de bloco, provedores e salvamento ----------
const ESTACAO = { bancada: 1, forno: 1, bigorna: 1, caldeirao: 1, runas: 1 };
T.estacoesPerto = G => {
  const S = new Set(), P = G.player, W = G.world, X = Math.floor(P.x), Y = Math.floor(P.y), Z = Math.floor(P.z);
  for (let y = -2; y <= 3; y++) for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) {
    const b = W.get(X + x, Y + y, Z + z);
    if (b > 0 && BLOCKS[b].uso && ESTACAO[BLOCKS[b].uso]) S.add(BLOCKS[b].uso);
  }
  return S;
};
// Os ícones do que se carrega são pintados nas folgas do jogo, para a mochila já abrir pronta
let ocioso = false;
const aquece = G => {
  if (ocioso || !G.ready || G.state === 'titulo') return;
  const P = G.player, L = P.bag.s.map(s => s && s.id).concat(Object.values(P.equip || {}).map(idDe)).filter(i => i !== null && !prontos.has(i));
  if (!L.length) return; ocioso = true;
  const pinta = d => {
    ocioso = false;
    for (let n = 0; n < L.length && (n < 1 || d && d.timeRemaining() > 7); n++) {
      try { Icons.get(L[n]); } catch (e) { /* sem ícone */ }
      prontos.add(L[n]);
    }
  };
  if (window.requestIdleCallback) requestIdleCallback(pinta, { timeout: 800 }); else setTimeout(pinta, 40);
};
Reg.sistema.push({ nome: 'telas', ordem: 6,
  inicia() { if (document.fonts && document.fonts.load) for (const f of ['400 20px "Reggae One"', '700 16px "M PLUS Rounded 1c"',
    '800 16px "M PLUS Rounded 1c"']) document.fonts.load(f, 'Aé').catch(() => {});
    if (typeof Interacao !== 'undefined' && Interacao.provedor) Interacao.provedor((G, P) =>
        G.world.marcasPerto(P.x, P.z, 5, 'viagem').filter(m => Math.abs(m.y - P.y) < 4).map(m => ({
      rotulo: T.mem.via[m.id] ? 'Viajar' : 'Despertar', nome: T.mem.via[m.id] ? 'Pedra de viagem' : 'Pedra adormecida', x: m.x, y: m.y + 1.2, z:
          m.z, raio: 3.4, prio: 1, usa: () => T.usaPedra(G, m)
    })));
    },
  novo() { T.mem = novaMem(); T.mapaMudou = 0; }, devagar(G) { olha(G); aquece(G); },
  tecla(G, k) {
    if (G.state !== 'jogo') return false; const t = atalho(G, k) || (k === 'F1' ? 'ajuda' : null);
    if (!t || !Reg.tela[t]) return false; G.abre(t); return true;
  },
  usaBloco(G, u, h) {
    if (u === 'viagem') {
      const m = G.world.marcasPerto(h.x + .5, h.z + .5, 4, 'viagem')[0];
      T.usaPedra(G, m || { id: `livre@${h.x},${h.y},${h.z}`, lugar: 'santuario', x: h.x + .5, y: h.y, z: h.z + .5, rot: 0 });
      return true;
    }
    if (u === 'quadro') { G.abre('quadro'); return true; }
    if (ESTACAO[u] && !((u === 'bigorna' || u === 'runas') && Reg.tela.forja)) {
      G.abre('mochila', { aba: 'fabricar', estacao: u });
      return true;
    }
    return false;
  },
  salva() {
    const M = T.mem, exp = {}; for (const d in M.exp) exp[d] = emTexto(M.exp[d]);
    return { exp, lug: M.lug, obras: M.obras, via: M.via, bichos: M.bichos, livros: M.livros, novo: M.novo, vistos: M.vistos };
  },
  carrega(G, s) {
    if (!s) return; const M = T.mem = Object.assign(novaMem(), s); M.exp = {};
    for (const d in s.exp || {}) M.exp[d] = deTexto(s.exp[d]);
  },
});
return T;
})();
