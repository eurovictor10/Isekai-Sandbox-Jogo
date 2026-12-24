// Isekai Sandbox — loja: comprar e vender, com o lojista reagindo ao que você olha, leva e deixa.
'use strict';
(() => {
const T = Telas, { el, limpa, icone, img, som, milhar } = T;
let G = null, L = null; // L: { tipo, reino, aba, sel, ... } da loja aberta
const FALA = {
  oi: ['Pode olhar. Olhar é de graça, encostar também, quebrar não.', 'Chegou na hora certa. Qualquer hora é a hora certa, na verdade.',
    'Entre, entre! Cuidado com o degrau. Com os dois.'],
  caro: ['Bom olho. Mau preço, mas bom olho.', 'Esse aí me dá até pena de vender. Quase.', 'Feito para lendas. Ou para quem economiza muito.'],
  arma: ['Segure pelo lado sem fio. Isso.', 'Já foi de um herói. Ele trocou de ramo.', 'Corta pão, corda e discussão.'],
  comida: ['Fresquinho. De hoje. Ontem também era de hoje.', 'Prove antes de julgar. Julgue depois de pagar.'],
  veste: ['Cai bem em você. Cai bem em todo mundo, é o corte.', 'Resiste a garra, fogo e sogra.'], coisa: [
    'Útil. Não sei para quê, mas muito útil.', 'Vende bem em dia de chuva. E de sol. E de dragão.', 'Todo mundo leva um. Por que será?'],
  comprou: ['Negócio fechado! Sem devolução, com carinho.', 'Vá com cuidado. Volte com dinheiro.', 'Uma beleza. Digo, a venda.'], vendeu: [
    'Fico com isso. Não pergunte para quê.', 'Hum. Aceito. Meu sócio vai reclamar, mas eu não tenho sócio.',
    'Já sei exatamente quem vai querer isto.'],
  pobre: ['Faltou um pouquinho. E esse pouquinho é meu almoço.', 'Fiado só para maiores de noventa acompanhados dos pais.'], cheio: [
    'Você não tem onde pôr. Eu espero.', 'Essa mochila está pedindo socorro.'], vende: ['Mostre o que trouxe. Prometo não rir.',
    'Ah, tralha! Digo... tesouros.'], tchau: ['Volte sempre!'],
};
const BRAVO = { pobre: 'triste', cheio: 'surpreso', comprou: 'feliz', vendeu: 'feliz', caro: 'feliz' };
const sorte = l => l[Math.random() * l.length | 0];
const temR = () => typeof RPG !== 'undefined' && RPG.loja;
const estoque = () => temR() ? RPG.loja(L.tipo, L.reino) : ['pocao_vida', 'pocao_mana', 'tocha', 'pao', 'espada_ferro', 'corpo_couro',
  'anel_vida'].map(k => ({ item: k, preco: Math.round((ITEMS[ID[k]] ? ITEMS[ID[k]].preco : 2) * 1.2) + 1, n: 9 }));
const idO = o => o.espaco ? o.espaco.id : T.id(o.item), espO = o => o.espaco || { id: idO(o), n: 1 }, valeV = (s, n) =>
    typeof RPG !== 'undefined' && RPG.precoVenda ? RPG.precoVenda(s, n) : Math.floor((thing(s.id).preco || 0) * .38 * n);

Reg.tela.loja = {
  abre(g, arg) {
    G = g;
    const o = typeof arg === 'string' ? { tipo: arg } : arg || {}, i = typeof RPG !== 'undefined' && RPG.lojaInfo ?
        RPG.lojaInfo(o.tipo || 'geral', o.reino) : { nome: 'Armazém', fala: FALA.oi[0], tipo: o.tipo };
    const vis = o.visual || o.npc && T.visual(o.npc) || (typeof Personagem !== 'undefined' ? Personagem.sorteia(
      rngOf(strSeed((o.tipo || 'x') + (o.reino || ''))), { reino: o.reino || 'solaria', papel: 'mercador' }) : null);
    L = { tipo: o.tipo || 'geral', reino: o.reino || 'solaria', info: i,
      nome: o.nome || o.npc && Reg.npc[o.npc] && Reg.npc[o.npc].nome || 'Lojista', vis, aba: 'comprar', sel: null, n: 1, ent: o.ent,
      voz: o.npc && Reg.npc[o.npc] ? Reg.npc[o.npc].voz ?? .5 : .5 };
    const c = T.casca(G, 'loja',
      {
        titulo: i.nome || 'Loja', sub: i.sub || (REINOS[L.reino] ? REINOS[L.reino].nome : ''), semNav: 1, pe: [['Duplo clique', 'negociar um'],
          ['Tab', 'comprar ou vender'], ['Esc', 'sair']]
      });
    L.palco = el('div.lj-gente');
    L.fala = el('div.lj-fala', { 'aria-live': 'polite' });
    L.grade = el('div.lj-grade.rola'); L.det = el('section.painel.lj-det');
    L.abas = el('div.abas', { role: 'tablist' });
    L.filtro = 'tudo'; L.filtros = el('div.lj-filtros');
    c.append(el('section.lj-dono', L.palco, L.fala), el('section.painel.lj-lista', el('div.lj-topo', L.abas, L.filtros), L.grade), L.det);
    this.pinta(); fala(null, i.fala || sorte(FALA.oi));
    L.ouve = Bus.on('mochila', () => { if (L) { T.bolsa(G); } });
  },
  fecha() { if (L) { Bus.off('mochila', L.ouve); clearTimeout(L.tt); clearInterval(L.tl); L = null; } T.fechaCasca(); },
  tecla(g, k, e) {
    if (k === 'Tab') { troca(L.aba === 'comprar' ? 'vender' : 'comprar'); return true; }
    return T.teclas(G, k, e, { semAbas: 1 });
  }, pinta() { abas(); lista(); detalhe(); },
};
// O lojista fala: texto que se escreve, retrato que muda de cara e mexe a boca
function fala(tipo, texto) {
  const t = texto || sorte(FALA[tipo] || FALA.coisa); if (L.ult === t) return; L.ult = t;
  const ex = BRAVO[tipo] || 'neutro', letras = [...t].map(x => el('span', x)), eu = L; limpa(L.fala, el('b', L.nome), el('p', letras));
  let i = 0; clearInterval(L.tl);
  try { if (G.snd && G.snd.voz) G.snd.voz(t, L.voz); } catch (e) { /* mudo */ }
  const cara = q => {
    if (!L || !L.vis) return;
    const k = T.retrato(L.vis, 420, 470, { expr: q, yaw: .3 });
    if (k) {
      if (!L.cv) { L.cv = el('canvas', { width: 420, height: 470 }); limpa(L.palco, L.cv); }
      const g = L.cv.getContext('2d'); g.clearRect(0, 0, 420, 470); g.drawImage(k, 0, 0);
    }
  };
  cara(ex);
  const passo = L.tl = setInterval(() => {
    if (L !== eu) { clearInterval(passo); return; }
    for (let q = 0; q < 2 && i < letras.length; q++) letras[i++].className = 'on';
    if (i % 8 < 2) cara(i % 16 < 8 ? 'fala1' : 'fala2');
    if (i >= letras.length) { clearInterval(passo); cara(ex); }
  }, 34);
}
const troca = a => { if (L.aba === a) return; L.aba = a; L.sel = null; som('click'); Reg.tela.loja.pinta(); fala(a === 'vender' ? 'vende' : 'oi'); };
const abas = () => {
  limpa(L.abas, [['comprar', 'Comprar'], ['vender', 'Vender']].map(([k, n]) => el('button.aba',
    { role: 'tab', 'aria-selected': String(L.aba === k), onclick: () => troca(k) }, n)));
  limpa(L.filtros, L.aba === 'vender' ? T.filtros(L, lista) : null);
};
function lista() {
  const P = G.player, topo = L.grade.scrollTop;
  L.L = L.aba === 'comprar' ? estoque().map(o => ({ o, id: idO(o), s: espO(o), p: o.preco, n: o.n })) : P.bag.s.map((s, i) => s &&
      thing(s.id).tipo !== 'missao' && s.id !== ID.moeda ? { i, s, id: s.id, p: valeV(s, 1), n: s.n } : null).filter(Boolean);
  if (L.aba === 'comprar') {
    const O = { arma: 0, ferramenta: 1, armadura: 2, acessorio: 3, pocao: 4, comida: 5 };
    L.L.sort((a, b) => (O[thing(a.id).tipo] ?? 7) - (O[thing(b.id).tipo] ?? 7) || a.p - b.p);
  }
  const mesmo = q => L.sel && (L.aba === 'comprar' ? q.o === L.sel.o || (q.id === L.sel.id && !q.o.espaco) : q.s === L.sel.s);
  L.sel = L.L.find(mesmo) || null;
  const compra = L.aba === 'comprar', V = L.L.filter(q => compra || T.passa(q.id, L.filtro)), vazia = L.L.length && !V.length;
    limpa(L.grade, V.length ? V.map(cartaz) : el('p.tl-vazio', vazia ? 'Nada desse tipo na mochila.' : compra ? 'Prateleiras vazias. Volte amanhã.' :
        'Você não tem nada para vender.'));
  L.grade.scrollTop = topo; T.bolsa(G);
}
// Um produto da prateleira ou da mochila
function cartaz(q) {
  const P = G.player, t = thing(q.id), compra = L.aba === 'comprar', caro = compra && G.modo !== 'criativo' && P.moedas < q.p, r = { d: { rar: T.rar(q.id) } };
  const pega = e => {
        if (L.sel === q) { const b = e.detail === 0 && L.det.querySelector('.mo-bf'); if (b) b.focus(); return;
      }      // Enter de novo leva ao botão de fechar negócio
    T.fechaDica(); L.sel = q; L.n = 1; som('click'); for (const x of L.grade.children) x.classList.toggle('sel', x === b); detalhe();
    if (compra) fala(q.p > P.moedas * .8 && q.p > 80 ? 'caro' : t.tipo === 'arma' ? 'arma' : t.parte ? 'veste' : t.tipo === 'comida' ? 'comida' : 'coisa');
  };
  const resto = compra ? q.o.espaco ? 'Peça única' : q.n === 1 ? T.tipoDe(t) : `${q.n} em estoque` : T.tipoDe(t);
  const b = el('button.lj-i' + (caro ? '.caro' : '') + (q === L.sel ? '.sel' : ''), { ...r, onclick: pega, ondblclick: () => { L.sel = q; negocia(1); } },
    el('span.slot', r, img(q.id), q.n > 1 && !compra && el('b.n', q.n)), el('span', el('b.rar-cor', T.nomeDe(q.s)), el('small', resto)),
    el('span.lj-p', icone('moeda'), milhar(q.p)));
    T.dica(b, () => L && L.sel !== q && T.dicaItem(G, q.id,
        { st: q.s, preco: `${compra ? 'Custa' : 'Rende'} ${milhar(q.p)} ${q.p === 1 ? 'áureo' : 'áureos'}` }));
  return b;
}
function detalhe() {
  const q = L.sel, P = G.player;
  if (!q) {
    limpa(L.det,
      el('div.mo-nada', icone('saco'), el('p', L.aba === 'comprar' ? 'Escolha algo da prateleira.' : 'Escolha o que quer deixar por aqui.')));
    return;
  }
  const cri = G.modo === 'criativo', max = L.aba === 'vender' ? q.n : Math.max(1,
    Math.min(q.n || 1, cri ? 99 : Math.floor(P.moedas / Math.max(1, q.p)) || 1, maxStack(q.id) === 1 ? 5 : 99));
  L.n = clamp(L.n, 1, max);
  const num = el('b.mo-qn', L.n), tot = el('span'), falta = el('p.lj-falta'), bt = el('button.botao.pri.mo-bf', { onclick: () => negocia(L.n) });
  const at = () => {
    const v = L.aba === 'vender' ? valeV(q.s, L.n) : q.p * L.n, ok = L.aba === 'vender' || cri || P.moedas >= v;
    num.textContent = L.n; limpa(tot, icone('moeda'), milhar(v)); bt.disabled = !ok;
    limpa(bt, L.aba === 'vender' ? 'Vender' : 'Comprar', tot);
    falta.textContent = ok ? L.aba === 'vender' ? '' : `Sobram ${milhar(P.moedas - v)}` : `Faltam ${milhar(v - P.moedas)}`;
    falta.classList.toggle('ruim', !ok);
  };
  const mais = d => { L.n = clamp(L.n + d, 1, max); som('click'); at(); };
  limpa(L.det, el('div.rola', T.dicaItem(G, q.id, { st: q.s, preco: ' ' })),
    el('div.mo-faz',
      max > 1 && el('div.tl-q', el('button.botao.icone.fantasma', { onclick: () => mais(-1), 'aria-label': 'Menos' }, icone('menos')), num,
        el('button.botao.icone.fantasma', { onclick: () => mais(1), 'aria-label': 'Mais' }, icone('mais')),
        el('button.botao.fantasma.peq', { onclick: () => mais(999) }, 'Máximo')), falta, bt));
  at();
}
function negocia(n) {
  const q = L.sel, P = G.player, foco = L.det.contains(document.activeElement); if (!q) return;
  if (L.aba === 'vender') {
    let ok;
    if (typeof RPG !== 'undefined' && RPG.vende) ok = RPG.vende(q.i, n);
    else { const v = valeV(q.s, n); q.s.n -= n; if (q.s.n <= 0) P.bag.s[q.i] = null; P.moedas += v; Bus.emit('mochila'); ok = true; }
    if (ok) { fala('vendeu'); salta(); }
  }
  else {
    const v = q.p * n;
    if (G.modo !== 'criativo' && P.moedas < v) { som('erro'); fala('pobre'); return; }
    let ok;
    if (typeof RPG !== 'undefined' && RPG.compra) ok = RPG.compra(q.o, n);
    else { ok = !P.bag.add(q.id, n); if (ok) P.moedas -= v; }
    if (!ok) { som('erro'); fala('cheio'); T.recado('A mochila está cheia', 'ruim'); return; }
    fala('comprou'); salta();
  }
  L.n = 1; lista(); detalhe(); const b = foco && (L.det.querySelector('.mo-bf') || L.grade.querySelector('.lj-i')); if (b) b.focus();
}
const salta = () => {
  const b = document.querySelector('.tl-moedas');
  if (b) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)', filter: 'brightness(1.6)' }, { transform: 'scale(1)' }],
    { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' });
};
})();
