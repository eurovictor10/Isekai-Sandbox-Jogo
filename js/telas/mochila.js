// Isekai Sandbox — mochila: herói 3D com o que veste, 45 espaços (arrastar, dividir, ordenar, filtrar), fabricação e catálogo do modo criativo.
'use strict';
(() => {
const T = Telas, { el, limpa, icone, img, som, nome, semAcento } = T;
// S lembra as escolhas entre uma abertura e outra
const S = { aba: 'itens', filtro: 'tudo', busca: '', sel: null, estacao: null, soDa: false, rec: null, cat: 'blocos' };
let G = null, c = null, V = null, B = {}, ouvinte = null;

const GRUPOS = {
  armas: ['Armas e ferramentas', 'espada', t => t.tipo === 'arma' || t.tipo === 'ferramenta'],
  defesa: ['Equipamento', 'escudo', t => !!t.parte],
  consumo: ['Comida e poções', 'pocao', t => t.tipo === 'comida' || t.tipo === 'pocao'],
  materiais: ['Materiais', 'material', t => t.tipo === 'material'],
  blocos: ['Blocos', 'bloco', t => t.id < 256],
  especiais: ['Especiais', 'especial', t => t.tipo === 'especial' || t.tipo === 'missao'],
};
const grupoDe = id => { const t = thing(id); for (const k in GRUPOS) if (GRUPOS[k][2](t)) return k; return 'materiais'; };
const ORDEM = ['armas', 'defesa', 'consumo', 'especiais', 'materiais', 'blocos'];
const passa = (id, f, b) => (f === 'tudo' || GRUPOS[f][2](thing(id))) && (!b || semAcento(nome(id)).includes(semAcento(b)));

// ---------- a tela ----------
Reg.tela.mochila = {
  abre(g, arg) {
    G = g; S.aba = arg && arg.aba || (arg ? S.aba : 'itens'); S.estacao = arg && arg.estacao || null;
    if (S.aba === 'catalogo' && G.modo !== 'criativo') S.aba = 'itens';
    S.sel = S.selE = null; S.busca = '';
    c = T.casca(G, 'mochila', { titulo: 'Mochila', sub: '', pe: PE[S.aba] });
    T.mochila = this; this.pinta();
    if (ouvinte) Bus.off('mochila', ouvinte); ouvinte = Bus.on('mochila', () => { if (G.tela === 'mochila' && !T.arrasta) renova(); });
  },
  fecha() { if (ouvinte) Bus.off('mochila', ouvinte); ouvinte = null; largaPego(); largaTudo(); if (V) V.para(); V = null; B = {}; T.fechaCasca(); },
  pinta() {
    B = {};
    if (V) { V.para(); V = null; }
    T.fechaDica(); c.dataset.aba = S.aba; T.pe(PE[S.aba]); limpa(c); const E = ESTACOES.find(e => e[0] === S.estacao);
    T.sub(S.aba === 'fabricar' ? (E && E[0] ? E[1] : 'Faça você mesmo') : S.aba === 'catalogo' ? 'Tudo que existe, ao alcance da mão' :
        `${G.player.bag.s.filter(q => q).length} de 45 espaços em uso`);
    const abas = el('div.abas.mo-abas', { role: 'tablist' }, [['itens', 'Itens'], ['fabricar', 'Fabricar'],
      ...(G.modo === 'criativo' ? [['catalogo', 'Catálogo']] : [])].map(([k, n]) =>
      el('button.aba',
        {
          role: 'tab', 'aria-selected': String(S.aba === k), onclick: () => {
            if (S.aba === k) return; S.aba = k; S.busca = ''; S.sel = null; som('click'); this.pinta();
          }
        }, n)));
    if (S.aba === 'itens') itens(abas); else if (S.aba === 'fabricar') fabricar(abas); else catalogo(abas);
  },
  tecla(g, k, e) {
    if (k === 'KeyF' && !e.ctrlKey) { const b = c.querySelector('input[type=text]'); if (b) { b.focus(); return true; } }
    const i = alvoSlot();
    if (S.aba !== 'fabricar' && i !== null) {
      if (/^Digit[1-9]$/.test(k)) { move({ t: 'b', i }, { t: 'b', i: +k[5] - 1 }); return true; }
      if (k === 'KeyX') { T.solta(G, i, e.shiftKey ? undefined : 1); return true; }
    }
    if (k === 'KeyR' && S.aba === 'itens') { ordena(); return true; }
    // Enter fabrica quando o foco está numa receita ou em lugar nenhum
    const f = document.activeElement;
    if (S.aba === 'fabricar' && k === 'Enter' && B.fazer && !T.popAberto() && (!f || f === document.body || f.matches('.mo-r'))) { B.fazer(); return true; }
    return T.teclas(G, k, e);
  },
  // controle: X pega e solta, Y manda para a barra, o manche direito gira o herói
  controle(k, dt) {
    if (V) V.alvo += k.rx * 3.4 * dt; const a = document.activeElement;
    const q = Controle.ponteiro; if (pego && q) pego.g.style.transform = `translate(${q[0]}px,${q[1]}px)`; else if (pego && a) { const r = a.getBoundingClientRect(); pego.g.style.transform = `translate(${r.right - 6}px,${r.bottom - 6}px)`; }
    return 0;
  },
  botao(b) {
    const a = document.activeElement, q = a && a.closest && a.closest('.tl-slot[data-i],.tl-slot[data-p]'),
      o = q ? q.dataset.i !== undefined ? { t: 'b', i: +q.dataset.i } : { t: 'e', p: q.dataset.p } : null;
    if (S.aba === 'fabricar') { if (b !== 'ok' || !a || !a.matches('.mo-r') || !B.fazer) return false; if (!a.matches('.sel')) a.click(); B.fazer(); return true; }
    if (pego) {
      if (b === 'volta') { largaPego(); renova(); return true; } if (b !== 'ok' && b !== 'X') return !/^D/.test(b);
      if (o) { const de = pego.o; largaPego(); move(de, o); renova(); } return true;
    }
    if (b === 'X' && o && conteudo(o)) {
      const s = conteudo(o); T.fechaDica(); pego = { o, g: el('div.tl-leva', img(s.id), s.n > 1 && el('b.n', s.n)) }; $('telas').append(pego.g); T.arrasta = true;
      q.classList.add('leva'); som('click'); T.recado('Escolha o lugar e aperte de novo'); return true;
    }
    if (b === 'Y' && o) {
      if (o.t === 'e') { T.tira(G, o.p); renova(); return true; }
      const j = o.i < 9 ? vazio() : [0, 1, 2, 3, 4, 5, 6, 7, 8].find(n => !G.player.bag.s[n]);
      if (!G.player.bag.s[o.i]) return true; if (j === undefined || j < 0) T.recado('Não há espaço livre desse lado', 'ruim'); else move(o, { t: 'b', i: j }); return true;
    }
    if (b === 'L3' && S.aba === 'itens') { ordena(); return true; }
    if (b === 'R3' && o && o.t === 'b' && G.player.bag.s[o.i]) { T.solta(G, o.i, 1); return true; }
    return false;
  },
};
let pego = null;                                                 // o que o controle está carregando: { o: origem, g: miniatura }
const largaPego = () => { if (!pego) return; pego.g.remove(); pego = null; T.arrasta = false; document.querySelectorAll('.tl-slot.leva').forEach(q => q.classList.remove('leva')); };
const PE = { itens: [['Duplo clique', 'usar ou equipar'], ['Botão direito', 'atalho'], ['1–9', 'mandar para a barra'], ['X', 'soltar um'],
    ['R', 'ordenar'], ['Shift + clique', 'barra ou mochila']], fabricar: [['Enter', 'fabricar'], ['F', 'buscar'], ['Esc', 'fechar']],
  catalogo: [['Clique', 'pega um punhado'], ['F', 'buscar']] };
// espaço sob o mouse ou com foco
const alvoSlot = () => {
  const q = document.querySelector('.tl-slot:hover[data-i]') || (document.activeElement && document.activeElement.closest &&
      document.activeElement.closest('.tl-slot[data-i]'));
  return q ? +q.dataset.i : null;
};

// ---------- aba Itens ----------
const ESQ = ['cabeca', 'corpo', 'botas', 'escudo'], DIR = ['capa', 'amuleto', 'anel'];
function itens(abas) {
  const P = G.player, vw = innerWidth, baixo = innerHeight < 560 || vw < 700, w = baixo ? 250 : 330, h = baixo ? 320 : 540; B.sl = [];
  const vis = T.visualDe(G), her = el('section.mo-heroi');
  V = vis ? T.vitrine(w, h, { visual: () => T.visualDe(G), maos: () => T.maosDe(G), pose: 'heroi' }) : null;
  const eq = p => { const b = B['e_' + p] = el('div.mo-eq', { d: { p } }); return b; },
      partes = Object.keys(P.equip || {}).filter(p => !ESQ.includes(p) && !DIR.includes(p) && T.PARTE[p]);
  her.append(el('div.mo-nome', el('h2', P.nome || 'Viajante'), el('p', classe(P))),
    el('button.botao.peq.fantasma.mo-ver', { onclick: () => { c.classList.toggle('ver-atr'); som('click'); } }, 'Atributos'),
    el('div.mo-pal', el('i.mo-chao', { html: PEDESTAL }), V && V.el), el('div.mo-eqs.e', ESQ.map(eq)),
    el('div.mo-eqs.d', DIR.concat(partes).map(eq)), el('div.mo-fora', icone('soltar'), 'Soltar no chão'));
  const grade = el('div.mo-grade', { role: 'grid' }), barra = el('div.mo-barra');
  for (let i = 0; i < 45; i++) (i < 9 ? barra : grade).append(B.sl[i] = el('div.mo-c'));
  const lista = el('section.painel.mo-lista', el('div.mo-topo', abas,
    el('div.mo-ferr', busca(() => filtra()),
      el('button.botao.icone.fantasma', { onclick: ordena, title: 'Ordenar (R)', 'aria-label': 'Ordenar a mochila' }, icone('ordenar')))),
    B.filtros = filtros(() => filtra()), el('div.mo-corpo.rola', grade, el('p.mo-sep', el('span', 'Barra rápida')), barra, B.rod = el('div.mo-rod')));
    const lado = el('section.mo-lado', B.atr = el('div.painel.mo-atr', { d: { livre: 1 } }), B.ficha = el('div.painel.mo-ficha'));
  c.append(her, lista, lado); renova();
}
const classe = P => {
  const N = { lamina: 'Bênção da Lâmina', arcano: 'Bênção Arcana', pacto: 'Bênção do Pacto', engenho: 'Bênção do Engenho',
    vento: 'Bênção do Vento' };
  return N[P.classe] || 'Sem bênção ainda';
};
const PEDESTAL = (() => {
  let s = '<svg viewBox="-100 -100 200 200"><g fill="none" stroke="currentColor" stroke-width="1.6"><circle r="96"/>'
    + '<circle r="84" stroke-width=".8"/><circle r="52" stroke-width=".8"/>';
  for (let i = 0; i < 24; i++) s += `<path d="M0 -94V-86" transform="rotate(${i * 15})"/>`;
  for (let i = 0; i < 2; i++) s += `<path d="M0 -84L72.700 42L-72.700 42Z" stroke-width="1" transform="rotate(${i * 60})"/>`;
  return s + '</g></svg>';
})();
const busca = f => el('label.mo-busca', icone('busca'),
  el('input.campo',
    {
      type: 'text', placeholder: 'Buscar', 'aria-label': 'Buscar', value: S.busca, oninput: e => { S.busca = e.target.value; f(); }, onkeydown:
          e => { if (e.code === 'Escape' || e.code === 'Enter') { e.stopPropagation(); e.target.blur(); } }
    }));
const filtros = (f, E = S) => {
  const d = el('div.mo-filtros', { role: 'group', 'aria-label': 'Filtrar' });
  for (const k of ['tudo', ...ORDEM]) {
    const n = k === 'tudo' ? 'Tudo' : GRUPOS[k][0], b = el('button.mo-f' + (E.filtro === k ? '.sel' : ''),
      {
        title: n, 'aria-label': n, 'aria-pressed': String(E.filtro === k), onclick: () => {
          E.filtro = k;
          for (const q of d.children) { q.classList.toggle('sel', q === b); q.setAttribute('aria-pressed', String(q === b)); }
          som('click'); f();
        }
      }, icone(k === 'tudo' ? 'tudo' : GRUPOS[k][1]), el('span', n));
    d.append(b);
  }
  return d;
};
T.filtros = (E, f) => filtros(f, E); T.passa = passa; T.grupos = ORDEM; T.grupoDe = grupoDe;      // a loja usa os mesmos filtros

function renova() {
  if (S.aba === 'fabricar') { if (B.renova) B.renova(); T.bolsa(G); return; } if (!B.sl) return; const P = G.player;
  for (let i = 0; i < 45; i++) { const s = P.bag.s[i], sig = s ? `${s.id},${s.n},${s.d ?? ''},${s.m || ''},${s.e || ''}` : '', q = B.sl[i];
  if (q.sig === sig && q.firstChild) { marca(q.firstChild, i); continue; }
  const foco = q.firstChild === document.activeElement, muda = q.sig !== undefined && sig;
  q.sig = sig;
    const b = T.espaco({ st: s, tecla: i < 9 ? i + 1 : null, classe: muda ? 'novo' : '' });
    b.dataset.i = i;
    b.querySelectorAll('img').forEach(m => { m.draggable = false; });
    liga(b, { t: 'b', i });
    T.dica(b, () => { const x = P.bag.s[i]; previa(x); return x && S.sel !== i && T.dicaItem(G, x.id, { st: x }); });
    b.addEventListener('pointerleave', () => previa(escolhido())); marca(b, i); limpa(q, b); if (foco) b.focus(); }
  for (const p of [...ESQ, ...DIR, ...Object.keys(P.equip || {})]) {
    const q = B['e_' + p]; if (!q) continue; const id = T.equipado(G, p), sig = id + '|' + (S.selE === p);
    if (q.sig === sig && q.firstChild) continue; q.sig = sig;
    const b = T.espaco({ id, n: 1, ja: 1, vazio: p, rotulo: `${T.PARTE[p]}: vazio` });
    b.dataset.p = p; b.classList.toggle('sel', S.selE === p && id !== null);
    liga(b, { t: 'e', p });
    T.dica(b,
      () => id !== null ? T.dicaItem(G, id, { comparar: false, st: P.equip[p] && typeof P.equip[p] === 'object' ? P.equip[p] : undefined }) :
          el('p.tl-fraco', T.PARTE[p] || p));
    limpa(q, b, el('span', T.PARTE[p] || p));
  }
  if (S.aba === 'itens') { T.sub(`${P.bag.s.filter(q => q).length} de 45 espaços em uso`); previa(escolhido()); rodape(); } ficha(); T.bolsa(G); filtra();
}
const escolhido = () => S.sel !== null ? G.player.bag.s[S.sel] : null;
// Embaixo da barra: conjuntos vestidos e efeitos no corpo, com o que falta para acordar o próximo bônus
function rodape() {
  if (!B.rod) return; const R = typeof RPG !== 'undefined' ? RPG : null, P = G.player, L = [];
  const junta = b => Object.keys(b || {}).map(k => R.textoBonus(k, b[k])).join(', ');
  for (const q of R && R.conjuntos ? R.conjuntos() : []) {
    const passo = (n, extra) => el('p' + (q.tem >= n ? '.on' : ''), el('b', `${n} peças`), junta(q[n]) + (extra ? '. ' + extra : ''));
    L.push(el('div.mo-cj', { title: q.frase }, el('h4', q.nome, el('span', [1, 2, 3].map(i => el('i' + (i <= q.tem ? '.on' : ''))))),
      passo(2), passo(3, q.passiva && R.TEXTO_CONJ[q.passiva])));
  }
  const E = (P.efeitos || []).filter(e => R && R.EFEITOS[e.k] && e.t > 0);
  if (E.length) L.push(el('div.mo-ef', E.map(e => {
    const d = R.EFEITOS[e.k], s = Math.ceil(e.t);
    return el('span', { st: `--c:${d.cor}` }, el('i', { html: `<svg viewBox="0 0 24 24"><path d="${d.svg}"/></svg>` }), d.nome,
      el('b', s >= 60 ? `${Math.floor(s / 60)}min${String(s % 60).padStart(2, '0')}` : s + ' s'));
  })));
  limpa(B.rod, L.length ? L : el('p.tl-fraco', 'Três peças do mesmo conjunto acordam um bônus. Pip jura que combinar cores também ajuda.'));
}
const marca = (b, i) => { b.classList.toggle('sel', S.sel === i); b.classList.toggle('mao', i === G.player.sel); };
const filtra = () => {
  if (B.sl) for (let i = 0; i < 45; i++) {
    const s = G.player.bag.s[i], b = B.sl[i].firstChild;
    if (b) b.classList.toggle('apagado', S.aba === 'itens' && !!s && !passa(s.id, S.filtro, S.busca));
  }
  if (S.aba === 'catalogo' && B.catalogo) B.catalogo();
};

// ---------- atributos com prévia do que mudaria ----------
const ATR = [['hp', 'Vida', 'coracao', 0], ['mana', 'Mana', 'gota', 0], ['vigor', 'Vigor', 'raio', 0], ['ataque', 'Ataque', 'espada', 0],
  ['magia', 'Magia', 'especial', 0], ['defesa', 'Defesa', 'escudo', 0], ['crit', 'Crítico', 'alvo', 2], ['vel', 'Velocidade', 'bota', 2]];
function numerosDoHeroi() {
  const P = G.player, R = typeof RPG !== 'undefined' && RPG.at;
  if (R) return { ...R, vel: R.vel === undefined ? 1 : R.vel > 3 ? R.vel / 100 : R.vel < .6 ? 1 + R.vel : R.vel };
  const o = { hp: P.hpMax, mana: P.manaMax, vigor: P.vigorMax, ataque: P.arma ? P.arma.dano : 3, magia: P.arma && P.arma.mana || 0, defesa: 0,
    crit: .05 + (P.arma && P.arma.crit || 0), vel: 1 };
  for (const p in P.equip) {
    const id = T.equipado(G, p), it = id !== null && ITEMS[id]; if (!it) continue; o.defesa += it.def || 0;
    const b = it.bonus || {}; o.crit += b.crit || 0; o.vel += (b.vel || 0) / 100; o.defesa += b.def || 0;
  }
  return o;
}
const PARA = { def: 'defesa', mana: 'mana', b_hp: 'hp', b_mana: 'mana', b_def: 'defesa', b_crit: 'crit', b_vel: 'vel', dano: 'ataque', crit: 'crit' };
const previa = s => {
  if (S.aba !== 'itens' || !B.atr) return; const it = s && ITEMS[s.id];
  atributos(it && (it.parte || it.tipo === 'arma') ? s : null);
};
// Quanto cada atributo mudaria ao vestir s
function mudancas(s) {
  const d = {}, it = ITEMS[s.id];
  if (typeof RPG !== 'undefined' && RPG.compara) { if (s !== G.player.item) for (const q of RPG.compara(s)) d[q.k] = q.para - q.de; return d; }
  const R = T.rival(G, it);
  for (const [L, x] of [[T.numeros(T.fichaDe(s)), 1], [R ? T.numeros(T.fichaDe(R)) : [], -1]]) for (const [k, , v] of L) {
    const q = it.tipo === 'arma' && k === 'mana' ? 'magia' : PARA[k];
    if (q) d[q] = (d[q] || 0) + x * (k === 'b_vel' ? v / 100 : v);
  }
  return d;
}
function atributos(s) {
  const P = G.player, A = numerosDoHeroi(), d = s ? mudancas(s) : {};
  const xp = typeof RPG !== 'undefined' && (RPG.xpPara || RPG.precisa), prox = typeof xp === 'function' ? xp.call(RPG, P.nivel || 1) : P.xpProx || 0;
  limpa(B.atr, el('div.mo-xp', el('b', `Nível ${P.nivel || 1}`),
    isFinite(prox) && prox > 0 && el('div.barra.xp', { st: `--v:${clamp((P.xp || 0) / prox, 0, 1)}` }, el('i')),
    prox > 0 && el('small', !isFinite(prox) ? 'Nível máximo' : `${T.milhar(P.xp)} / ${T.milhar(prox)}`)),
    el('dl.mo-ats',
      ATR.map(([k, n, g, u]) => {
        const v = A[k] ?? 0, q = d[k] || 0, f = x => u === 2 ? Math.round(x * 100) + '%' : Math.round(x);
        return el('div' + (Math.abs(q) > .004 ? q > 0 ? '.sobe' : '.desce' : ''), el('dt', icone(g), n),
          el('dd', f(v), Math.abs(q) > .004 && el('em', (q > 0 ? '+' : '−') + f(Math.abs(q)))));
      })));
}
const fechaF = () => el('button.mo-ff', { onclick: () => { S.sel = S.selE = null; renova(); }, 'aria-label': 'Fechar ficha' }, icone('fechar'));
// Ficha do item escolhido, com as ações
function ficha() {
  const F = B.ficha; if (!F) return; const pe = S.selE && S.sel === null ? G.player.equip[S.selE] : null;
  if (pe) {
    const id = T.id(pe); F.classList.add('on');
    limpa(F, fechaF(), el('div.mo-fr.rola', T.dicaItem(G, id, { comparar: false, st: typeof pe === 'object' ? pe : undefined })),
      el('div.mo-acoes', el('button.botao.pri', { onclick: () => { const p = S.selE; S.selE = null; T.tira(G, p); renova(); } }, 'Tirar')));
    return;
  }
  const s = S.sel !== null ? G.player.bag.s[S.sel] : null; F.classList.toggle('on', !!s);
  if (!s) {
    S.sel = null;
    limpa(F, el('div.mo-nada', icone('mochila'), el('p', 'Escolha um item para ver o que dá para fazer com ele.')));
    return;
  }
  const it = thing(s.id), i = S.sel, a = acao(it);
  limpa(F, fechaF(), el('div.mo-fr.rola', T.dicaItem(G, s.id, { st: s })), el('div.mo-acoes', a &&
      el('button.botao.pri', { onclick: () => aciona(i) }, a), s.n > 1 && el('button.botao.fantasma',
    { onclick: e => divide(i, e.currentTarget) }, 'Dividir'),
    !(it.tipo === 'missao') && el('button.botao.fantasma',
      {
        onclick: e => s.n > 1 ? T.quantia(e.currentTarget,
          { rotulo: 'Soltar quantos?', max: s.n, val: s.n, ok: n => { T.solta(G, i, n); }, botao: 'Soltar' }) : T.solta(G, i)
      }, 'Soltar')));
}
const acao = it => it.parte ? 'Equipar' : it.tipo === 'arma' || it.tipo === 'ferramenta' ? 'Empunhar' : it.tipo === 'comida' ? 'Comer' :
    it.tipo === 'pocao' ? 'Beber' : it.veiculo ? 'Chamar' : it.usa ? (it.usa === 'volta' ? 'Ler' : 'Usar') : null;
function aciona(i) {
  const s = G.player.bag.s[i]; if (!s) return; const it = thing(s.id);
  if (it.parte || it.tipo === 'arma' || it.tipo === 'ferramenta') {
    if (T.equipa(G, i)) {
      if (V) V.gesto(it.tipo === 'arma' ? 'golpe1' : 'vitoria', it.tipo === 'arma' ? .7 : 1.3);
      if (S.sel === i) S.sel = null; renova();
    }
    return;
  }
  if (acao(it)) {
    const r = T.usa(G, i);
    if (!r) T.recado(it.cura && G.player.hp >= G.player.hpMax ? 'Sua vida já está cheia' : 'Agora não dá para usar isso', 'ruim');
    else if (G.tela === 'mochila') { som(it.tipo === 'pocao' ? 'bebe' : 'eat'); if (V) V.gesto('pega', .8); renova(); }
    return;
  }
  if (i < 9) return; const j = G.player.bag.s.slice(0, 9).indexOf(null);
  if (j < 0) T.recado('A barra rápida está cheia', 'ruim'); else move({ t: 'b', i }, { t: 'b', i: j });
}
const vazio = (de = 9) => {
  const b = G.player.bag.s; for (let i = de; i < 45; i++) if (!b[i]) return i;
  for (let i = 0; i < 45; i++) if (!b[i]) return i; return -1;
};
function divide(i, perto) {
  const s = G.player.bag.s[i], j = vazio(); if (!s || s.n < 2) return;
  if (j < 0) return T.recado('Sem espaço para dividir', 'ruim');
  T.quantia(perto,
    {
      rotulo: 'Separar quantos?', max: s.n - 1, ok: n => {
        G.player.bag.s[j] = { ...s, n };
        s.n -= n; som('pop'); S.sel = j; Bus.emit('mochila');
      }, botao: 'Separar'
    });
}
function metade(i) {
  const s = G.player.bag.s[i], j = vazio(); if (!s || s.n < 2 || j < 0) return; const n = s.n >> 1;
  G.player.bag.s[j] = { ...s, n };
  s.n -= n; som('pop'); Bus.emit('mochila');
}
function ordena() {
  const b = G.player.bag.s, L = [];
  for (let i = 9; i < 45; i++) {
    const s = b[i]; if (!s) continue; const M = maxStack(s.id); let r = s.n;
    if (M > 1) for (const q of L) if (q.id === s.id && q.n < M) { const k = Math.min(r, M - q.n); q.n += k; r -= k; if (!r) break; }
    if (r) L.push({ ...s, n: r });
  }
  L.sort((x, y) => ORDEM.indexOf(grupoDe(x.id)) - ORDEM.indexOf(grupoDe(y.id)) || T.rar(y.id) - T.rar(x.id) ||
      nome(x.id).localeCompare(nome(y.id)) || y.n - x.n);
  for (let i = 9; i < 45; i++) b[i] = L[i - 9] || null; S.sel = null; som('ordena'); Bus.emit('mochila');
}

// ---------- arrastar, soltar, clicar ----------
let D = null, uc = null;
const largaTudo = () => {
  if (D && D.g) D.g.remove(); D = null; T.arrasta = false; if (c) c.classList.remove('levando');
  document.querySelectorAll('.tl-slot.sobre,.tl-slot.leva').forEach(q => q.classList.remove('sobre', 'leva'));
};
const conteudo = o => o.t === 'b' ? G.player.bag.s[o.i] : o.t === 'e' ? T.equipado(G, o.p) !== null ? { id: T.equipado(G, o.p), n: 1 } : null : {
  id: o.id, n: maxStack(o.id) };
function liga(b, o) {
  b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (e.detail === 0) clica(o, e, b); });
  b.addEventListener('pointerdown', e => { if (D) return;
  if (e.button === 2) { e.preventDefault(); direito(o); return; }
  if (e.button !== 0) return; const s = conteudo(o);
  D = { o, b, x: e.clientX, y: e.clientY, id: e.pointerId, s, ctrl: e.ctrlKey };
  try { b.releasePointerCapture(e.pointerId); } catch (x) { /* mouse não captura */ }
    const mv = q => { if (!D || q.pointerId !== D.id) return;
    if (!D.g) {
      if (!D.s || Math.hypot(q.clientX - D.x, q.clientY - D.y) < 7) return;
      T.fechaDica(); T.arrasta = true; D.n = D.ctrl && D.s.n > 1 ? D.s.n >> 1 : D.s.n;
      D.g = el('div.tl-leva', img(D.s.id), D.n > 1 && el('b.n', D.n)); $('telas').append(D.g);
      b.classList.add('leva'); c.classList.add('levando'); som('click');
    }
      D.g.style.transform = `translate(${q.clientX}px,${q.clientY}px)`;
      const u = sob(q);
      if (u !== D.u) { if (D.u) D.u.classList.remove('sobre'); D.u = u; if (u) u.classList.add('sobre'); } };
    const up = q => {
      if (q.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up); const d = D; if (!d) return;
      const levou = !!d.g; largaTudo(); if (q.type === 'pointercancel') return; if (levou) solta(d, q);
      else if (q.target === b || b.contains(q.target)) clica(o, q, b);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
}
const sob = e => {
  const q = document.elementFromPoint(e.clientX, e.clientY);
  return q && q.closest ? q.closest('.tl-slot[data-i],.tl-slot[data-p]') : null;
};
function solta(d, e) {
  const q = sob(e);
  if (q) { move(d.o, q.dataset.i !== undefined ? { t: 'b', i: +q.dataset.i } : { t: 'e', p: q.dataset.p }, d.n); return; }
  const z = document.elementFromPoint(e.clientX, e.clientY);
  if (z && z.closest('.mo-fora') && d.o.t === 'b') { T.solta(G, d.o.i, d.n); return; }
  if (z && z.closest('.mo-heroi') && d.o.t === 'b') {
    if (acao(thing(d.o.id ?? conteudo(d.o).id))) aciona(d.o.i); else { T.recado('Isso não é de vestir nem de comer', 'ruim'); renova(); }
    return;
  }
  if (z && !z.closest('.painel') && d.o.t === 'b') { T.solta(G, d.o.i, d.n); return; }
  renova();
}
function move(a, b, n) {
  const P = G.player, s = P.bag.s;
  if (a.t === 'c') {
    if (b.t !== 'b') return;
    s[b.i] = { id: a.id, n: maxStack(a.id), ...(ITEMS[a.id] && ITEMS[a.id].dur ? { d: ITEMS[a.id].dur } : {}) };
    som('pop'); Bus.emit('mochila'); return;
  }
  if (a.t === 'e') {                                               // tirar uma peça do corpo e pôr no espaço escolhido
    if (b.t !== 'b') return; const x = s[b.i], it = x && ITEMS[x.id]; if (it && it.parte === a.p) { T.equipa(G, b.i); renova(); return; }
    const antes = s.slice();
    if (T.tira(G, a.p) && !s[b.i]) { const v = s.findIndex((q, j) => q && !antes[j]); if (v >= 0) { s[b.i] = s[v]; s[v] = null; } }
    Bus.emit('mochila'); renova(); return;
  }
  const x = s[a.i]; if (!x) return;
  if (b.t === 'e') {
    const it = ITEMS[x.id]; if (it && it.parte === b.p) aciona(a.i);
    else { T.recado(`Isso não vai em ${(T.PARTE[b.p] || b.p).toLowerCase()}`, 'ruim'); renova(); }
    return;
  }
  if (a.i === b.i) return; const y = s[b.i], M = maxStack(x.id); n = Math.min(n || x.n, x.n);
  if (y && y.id === x.id && M > 1) { const k = Math.min(n, M - y.n); y.n += k; x.n -= k; if (!x.n) s[a.i] = null; } else if (n < x.n) {
    if (y) return renova();
    s[b.i] = { ...x, n };
    x.n -= n;
  } else { s[b.i] = x; s[a.i] = y || null; }
  if (S.sel === a.i) S.sel = b.i; som('pop'); Bus.emit('mochila');
}
function clica(o, e, b) {
  T.fechaDica();
  const agora = performance.now(), dois = uc && uc.b === (o.i ?? o.p ?? o.id) && uc.t === o.t && agora - uc.q < 340;
  uc = { b: o.i ?? o.p ?? o.id, t: o.t, q: agora };
  if (o.t === 'c') {
    const n = maxStack(o.id);
    if (G.player.bag.add(o.id, n) === n) T.recado('A mochila está cheia', 'ruim');
    else { som('pop'); T.recado(`${nome(o.id)}${n > 1 ? ' × ' + n : ''} na mochila`, 'bom'); }
    return;
  }
  if (o.t === 'e') {
    if (dois || (e.detail === 0 && S.selE === o.p)) { S.selE = null; T.tira(G, o.p); } else if (T.equipado(G, o.p) !== null) {
      S.selE = o.p; S.sel = null; c.classList.remove('ver-atr'); som('click');
    }
    renova(); return;
  }
  S.selE = null;
  const s = G.player.bag.s[o.i]; if (!s) { if (S.sel !== null) { move({ t: 'b', i: S.sel }, o); S.sel = null; renova(); } return; }
  if (e.shiftKey) {
    const j = o.i < 9 ? vazio() : [0, 1, 2, 3, 4, 5, 6, 7, 8].find(q => !G.player.bag.s[q]);
    if (j !== undefined && j >= 0) move(o, { t: 'b', i: j });
    return;
  }
  if (dois || (e.detail === 0 && S.sel === o.i)) { uc = null; aciona(o.i); return; }
  S.sel = S.sel === o.i && T.toque() ? null : o.i; c.classList.remove('ver-atr'); som('click'); renova();
}
function direito(o) {
  if (o.t === 'e') { T.tira(G, o.p); renova(); return; }
  if (o.t !== 'b') return; const s = G.player.bag.s[o.i]; if (!s) return; if (acao(thing(s.id))) aciona(o.i);
  else metade(o.i);
}

// ---------- aba Fabricar ----------
const ESTACOES = [[null, 'Com as mãos', 'maos'], ['bancada', 'Bancada', 'bancada'], ['forno', 'Fornalha', 'forno'],
  ['bigorna', 'Bigorna', 'bigorna'], ['caldeirao', 'Caldeirão', 'caldeirao'], ['runas', 'Mesa de runas', 'runas']];
const nomeIng = k => k === 'tronco' ? 'Qualquer tronco' : k === 'erva' ? 'Qualquer erva' : nome(qualId(k)), idIng = k => k === 'tronco' ?
    TRONCOS[0] : k === 'erva' ? ID.flor_vermelha : ID[k];
function fabricar(abas) {
  const perto = T.estacoesPerto(G); if (S.estacao) perto.add(S.estacao); let est = S.estacao || 'todas', n = 1;
  const P = G.player, bag = P.bag, receitas = Reg.receita.filter(r => ID[r.sai] !== undefined);
  const tem = r => {
    const nivel = !r.nivel || (P.nivel || 1) >= r.nivel, lug = !r.em || perto.has(r.em) || G.modo === 'criativo';
    let max = 99;
    if (G.modo !== 'criativo') for (const [k, q] of r.de) max = Math.min(max, Math.floor(bag.count(k) / q));
    return { nivel, lug, max, ok: nivel && lug && max > 0 };
  };
  const chips = el('div.mo-est'), grade = el('div.mo-recs.rola'), det = el('section.painel.mo-rec'), so = el('button.chave',
    {
      role: 'switch', 'aria-checked': String(S.soDa), 'aria-label': 'Só o que dá para fazer agora', onclick: () => {
        S.soDa = !S.soDa; so.setAttribute('aria-checked', String(S.soDa)); som('click'); lista();
      }
    });
  for (const [k, nm, g] of [['todas', 'Todas', 'tudo'], ...ESTACOES]) chips.append(el('button.mo-e',
    { d: { e: String(k) }, onclick: () => { est = k; som('click'); lista(); } }, icone(g), el('span', nm),
    k && k !== 'todas' ? el('small' + (perto.has(k) ? '.tem' : ''), perto.has(k) ? 'por perto' : 'longe') : null));
  c.append(el('section.painel.mo-lista.fab', el('div.mo-topo', abas, el('div.mo-ferr', busca(() => lista()))),
      el('div.mo-fab', chips,
        el('div.mo-fd', el('div.mo-fl', B.filtros = filtros(() => lista()), el('label.mo-so', so, 'Só o que dá agora')), grade))),
    el('section.mo-lado.fab', det));
  let L = [];
  const lista = () => {
    for (const q of chips.children) { const s = q.dataset.e === String(est); q.classList.toggle('sel', s); if (s) noMeio(chips, q); }
    L = receitas.map(r => ({ r, t: tem(r) })).filter(({ r, t }) => (est === 'todas' || (r.em || null) === est) &&
        passa(ID[r.sai], S.filtro, S.busca) && (!S.soDa || t.ok)).sort((a, b) => b.t.ok - a.t.ok ||
        T.rar(ID[a.r.sai]) - T.rar(ID[b.r.sai]) || ORDEM.indexOf(grupoDe(ID[a.r.sai])) - ORDEM.indexOf(grupoDe(ID[b.r.sai])));
    if (!L.some(q => q.r === S.rec)) S.rec = L[0] ? L[0].r : null;
    limpa(grade,
      L.length ? L.map(({ r, t }) => {
        const pega = () => { if (S.rec === r) return; S.rec = r; n = 1; for (const q of grade.children) q.classList.toggle('sel', q === b); detalhe(); };
        const id = ID[r.sai], b = el('button.mo-r' + (t.ok ? '' : '.nao') + (r === S.rec ? '.sel' : ''),
                    { d: { rar: T.rar(id) }, onclick: () => { som('click'); pega(); }, onfocus: () => { if (Controle.visivel(b)) pega(); },
              ondblclick: () => faz() }, el('span.slot', { d: { rar: T.rar(id) } }, img(id), (r.n || 1) > 1 && el('b.n', r.n)),
          el('span', el('b.rar-cor', nome(id)),
            el('small',
              !t.nivel ? `Pede nível ${r.nivel}` : !t.lug ? ESTACOES.find(q => q[0] === r.em)[1] : t.max ?
                  `Dá para fazer ${Math.min(99, t.max * (r.n || 1))}` : 'Falta material')));
        return b;
      }) : el('p.tl-vazio', receitas.length ? 'Nada por aqui com esse filtro.' : 'Você ainda não conhece nenhuma receita.'));
    detalhe();
  };
  const detalhe = () => {
    const r = S.rec;
    if (!r) { limpa(det, el('div.mo-nada', icone('bancada'), el('p', 'Escolha uma receita.'))); return; }
    const id = ID[r.sai], t = tem(r), max = Math.max(1, Math.min(99, t.max));
    n = clamp(n, 1, max);
    const E = ESTACOES.find(q => q[0] === (r.em || null)) || ESTACOES[0], num = el('b.mo-qn', n), ing = el('ul.mo-ing');
    const conta = () => {
      num.textContent = n * (r.n || 1);
      limpa(ing,
        r.de.map(([k, q]) => {
          const h = bag.count(k), ok = h >= q * n || G.modo === 'criativo', s = T.espaco({ id: idIng(k), n: 1, classe: 'peq' });
          T.dica(s, () => T.dicaItem(G, idIng(k), { comparar: false }));
          return el('li' + (ok ? '.ok' : '.falta'), s, el('span', nomeIng(k)), el('b', `${Math.min(h, 9999)}/${q * n}`));
        }));
    };
    conta();
    limpa(det, el('div.mo-rt.rola', T.dicaItem(G, id), el('h4', 'Ingredientes'), ing,
      el('p.mo-onde' + (t.lug ? '.ok' : ''), icone(E[2]),
        r.em ? t.lug ? `${E[1]} por perto` : `Precisa de: ${E[1]}` : 'Dá para fazer com as mãos')), el('div.mo-faz', el('div.tl-q',
      el('button.botao.icone.fantasma', { onclick: () => { n = Math.max(1, n - 1); conta(); }, 'aria-label': 'Menos' }, icone('menos')), num,
      el('button.botao.icone.fantasma', { onclick: () => { n = Math.min(max, n + 1); conta(); }, 'aria-label': 'Mais' }, icone('mais')),
      max > 2 && el('button.botao.fantasma.peq', { onclick: () => { n = max; conta(); som('click'); } }, 'Máximo')),
      B.faz = el('button.botao.pri.mo-bf', { disabled: !t.ok, onclick: () => faz() },
        t.ok ? 'Fabricar' : !t.nivel ? `Nível ${r.nivel}` : !t.lug ? 'Longe da estação' : 'Falta material')));
  };
  const faz = () => {
    const r = S.rec, t = r && tem(r); if (!t || !t.ok) { som('erro'); return; } let ok; n = Math.min(n, t.max);
    if (typeof RPG !== 'undefined' && RPG.fabrica) ok = RPG.fabrica(r, n) !== false;
    else {
      if (G.modo !== 'criativo') for (const [k, q] of r.de) bag.take(k, q * n);
      const sobra = bag.add(r.sai, (r.n || 1) * n); if (sobra) G.ents.solta(r.sai, sobra, P.x, P.y + 1, P.z);
      ok = true; Bus.emit('fabricou', r.sai, (r.n || 1) * n);
    }
    if (!ok) { T.recado('Não deu para fabricar', 'ruim'); return; }
    som('craft');
    T.recado(`Feito: ${nome(ID[r.sai])}${n * (r.n || 1) > 1 ? ' × ' + n * (r.n || 1) : ''}`, 'bom');
    const q = det.querySelector('.tl-ficha-i');
    if (q) q.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(6deg)', filter: 'brightness(2.2)' }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    lista();
  }; B.renova = lista; B.fazer = faz; lista();
}
// Centraliza um filho numa fita que rola de lado
const noMeio = (fita, q) => { if (fita.scrollWidth > fita.clientWidth +
      4) fita.scrollLeft = q.offsetLeft - fita.offsetLeft - (fita.clientWidth - q.offsetWidth) / 2; };

// ---------- catálogo do modo criativo ----------
const CATS = { blocos: ['Natureza', 'bloco', t => t.id < 256 && !t.build && !t.uso],
  obra: ['Construção', 'cidade', t => t.id < 256 && (t.build || t.uso)], armas: ['Armas', 'espada', GRUPOS.armas[2]],
  defesa: ['Equipamento', 'escudo', GRUPOS.defesa[2]], consumo: ['Consumo', 'pocao', GRUPOS.consumo[2]],
  materiais: ['Materiais', 'material', GRUPOS.materiais[2]], especiais: ['Especiais', 'especial', GRUPOS.especiais[2]] };
function catalogo(abas) {
  const todos = [...BLOCKS.filter(b => b && b.id !== 25 && (b.dir === 0 || (b.kind !== K.SLOPE && b.kind !== K.STAIR)) &&
        !/^(rachadura|branco)$/.test(b.key)), ...ITEMS.filter(i => i)], grade = el('div.mo-cat.rola'), barra = el('div.mo-barra'),
      lado = el('div.mo-est.cat');
  B.sl = [];
  for (let i = 0; i < 45; i++) { B.sl[i] = el('div.mo-c'); if (i < 9) barra.append(B.sl[i]); }
  for (const k in CATS) lado.append(el('button.mo-e', { d: { e: k }, onclick: () => { S.cat = k; som('click'); B.catalogo(); } },
    icone(CATS[k][1]), el('span', CATS[k][0])));
  B.catalogo = () => {
    for (const q of lado.children) { const s = !S.busca && q.dataset.e === S.cat; q.classList.toggle('sel', s); if (s) noMeio(lado, q); }
    const L = todos.filter(t => S.busca ? semAcento(t.name).includes(semAcento(S.busca)) || t.key.includes(semAcento(S.busca)) : CATS[S.cat][2](t));
    grade.scrollTop = 0;
    limpa(grade,
      L.length ? L.map(t => {
        const b = T.espaco({ id: t.id, n: 1 });
        liga(b, { t: 'c', id: t.id });
        T.dica(b, () => T.dicaItem(G, t.id, { comparar: false }));
        return b;
      }) : el('p.tl-vazio', 'Nada com esse nome.'));
    T.sub(`${L.length} de ${todos.length} coisas`);
  };
  c.append(el('section.painel.mo-lista.fab.largo', el('div.mo-topo', abas, el('div.mo-ferr', busca(() => B.catalogo()))),
    el('div.mo-fab', lado, el('div.mo-fd', grade, el('p.mo-sep', el('span', 'Barra rápida')), barra))));
  renova(); B.catalogo();
}
})();
