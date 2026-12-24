// Isekai Sandbox — painel do criativo (tecla U): itens, criaturas, guardiões, runas, magias, montarias e grupo, lugares, mundo, herói e regras.
// Aqui só há tela. O que cada botão faz mora em js/criativo.js.
'use strict';
(() => {
const T = Telas, { el, limpa, icone, img, som, nome, semAcento, milhar } = T, C = Criativo;
const PARTES = [['itens', 'Itens', 'mochila'], ['bichos', 'Criaturas', 'bicho'], ['chefes', 'Guardiões', 'caveira'], ['runas', 'Runas e forja', 'runas'], ['magias', 'Magias e cartas', 'especial'],
  ['monta', 'Montarias e grupo', 'grupo'], ['lugares', 'Lugares', 'viagem'], ['mundo', 'Mundo', 'mapa'], ['heroi', 'Herói', 'coracao'], ['regras', 'Regras', 'cadeado']];
// S lembra as escolhas entre uma abertura e outra
const S = { parte: 'itens', cat: 'armas', busca: '', item: null, qtd: 1, m: 0, e: '', bg: 'monstro', bicho: 'gosma', bn: 1, niv: 0, elite: false, modo: 'normal', vari: '', chefe: 'colosso', alvo: null, mg: 'magia', magia: null, dim: null, casa: 0 };
let G = null, c = null, raiz = null, corpo = null, vez = 0;

// ---------- peças ----------
const botao = (t, f, cls = '', o = {}) => el('button.botao' + cls, { ...o, onclick: e => { som('click'); f(e); } }, t);
const chip = (t, on, f, o = {}) => el('button.cr-chip' + (on ? '.sel' : ''), { 'aria-pressed': String(!!on), ...o, onclick: e => { som('click'); f(e); } }, t);
const grupo = (t, ...f) => el('section.cr-gr', t && el('h3', t), ...f);
const linha = (...f) => el('div.cr-li', ...f);
const nota = t => el('p.cr-nota', t);
const ok = (t, tipo = 'bom') => T.recado(t, tipo);
function chave(val, muda, rot) { const b = el('button.chave', { role: 'switch', 'aria-checked': String(!!val), 'aria-label': rot, onclick: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); som('click'); muda(v); } }); return b; }
function regua(min, max, passo, val, fmt, muda, rot) {
  const i = el('input.faixa', { type: 'range', min: String(min), max: String(max), step: String(passo), 'aria-label': rot }), b = el('b'), v = () => { i.style.setProperty('--v', (i.value - min) / (max - min)); b.textContent = fmt(+i.value); };
  i.value = val; v(); i.addEventListener('input', () => { v(); muda(+i.value); }); return el('div.cr-re', i, b);
}
const regra = (t, d, q) => el('div.cr-regra', el('span', el('b', t), d && el('small', d)), q);
// busca: o campo de texto não deixa as teclas passarem para o jogo
const busca = (dica, f) => el('label.mo-busca', icone('busca'), el('input.campo', { type: 'text', placeholder: dica, 'aria-label': dica, value: S.busca, oninput: e => { S.busca = e.target.value; f(); }, onkeydown: e => { if (e.code === 'Escape' || e.code === 'Enter') { e.stopPropagation(); e.target.blur(); } } }));
const campo = (rot, val, o = {}) => el('input.campo.cr-num', { type: 'text', 'aria-label': rot, placeholder: rot, value: val ?? '', autocomplete: 'off', ...o, onkeydown: e => { if (e.code === 'Escape' || e.code === 'Enter') { e.stopPropagation(); e.target.blur(); if (e.code === 'Enter' && o.ok) o.ok(); } } });
const fecha = f => { G.fecha(); if (f) setTimeout(f, 60); };
// retratos, um por quadro
function pinta1(fila) { const eu = vez, anda = () => { if (eu !== vez || !c) return; const q = fila.shift(); if (!q) return; try { let r = q[1](); const poe = i => { const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, k = Math.min(q[0].width / w, q[0].height / h); q[0].getContext('2d').drawImage(i, (q[0].width - w * k) / 2, (q[0].height - h * k) / 2, w * k, h * k); }; if (typeof r === 'string' && r) { const i = new Image(); i.onload = () => poe(i); i.src = r; } else if (r) poe(r); } catch (e) { console.error('retrato', e); } requestAnimationFrame(anda); }; setTimeout(anda, 40); }

// ---------- a tela ----------
Reg.tela.criativo = {
  abre(g, arg) {
    G = g; if (G.modo !== 'criativo') { G.fecha(); return; } C.solta(); if (arg && arg.parte) S.parte = arg.parte; if (S.dim === null || !DIMS[S.dim]) S.dim = G.dim;
    c = T.casca(G, 'criativo', { titulo: 'Criativo', sub: 'Tudo o que o mundo tem, na sua mão', pe: [['Clique', 'escolher'], [['Q', 'E'], 'trocar de tela'], ['U', 'fechar']] });
    raiz = el('section.painel.mo-lista.fab.largo.cr-p'); c.append(raiz); this.pinta(); if (Controle.on) this.entra();
  },
  // Controle: o foco entra pelo que está escolhido; direita sai da lista de partes e esquerda volta a ela
  entra() { const q = corpo.querySelector('.rola .sel:not([disabled])') || corpo.querySelector('.rola button:not([disabled]),.rola input[type=range]') || corpo.querySelector('button:not([disabled])'); if (q) { q.focus({ focusVisible: true, preventScroll: true }); q.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } return !!q; },
  direcao(dx) {
    const a = document.activeElement; if (!dx || !a || !raiz || !raiz.contains(a) || a.type === 'range') return false;
    if (a.classList.contains('mo-e')) return dx > 0 && getComputedStyle(a.parentElement).gridAutoFlow !== 'column' && this.entra();
    if (dx > 0) return false; const r = a.getBoundingClientRect(); for (const q of corpo.querySelectorAll('button:not([disabled]),input')) { const b = q.getBoundingClientRect(); if (q !== a && b.width && b.right <= r.left + 6 && b.bottom > r.top + 4 && b.top < r.bottom - 4) return false; }
    const e = raiz.querySelector('.mo-e.sel'); if (!e) return false; e.focus({ focusVisible: true, preventScroll: true }); return true;
  },
  fecha() { vez++; c = raiz = corpo = null; T.fechaCasca(); },
  pinta() {
    vez++; T.fechaDica(); T.fechaPop(); S.busca = '';
    const lado = el('div.mo-est.cat', { role: 'tablist', 'aria-label': 'Partes do painel' }, PARTES.map(([k, n, i]) => el('button.mo-e' + (S.parte === k ? '.sel' : ''), { role: 'tab', 'aria-selected': String(S.parte === k), title: n, onclick: () => { if (S.parte === k) return; S.parte = k; som('click'); this.pinta(); const b = raiz.querySelector('.mo-e.sel'); if (b && !T.toque()) b.focus({ preventScroll: true }); } }, icone(i), el('span', n))));
    corpo = el('div.cr-m', { d: { parte: S.parte } }); limpa(raiz, el('div.mo-fab', lado, corpo)); TELA[S.parte](); const s = lado.querySelector('.sel'); if (s && lado.scrollWidth > lado.clientWidth + 4) lado.scrollLeft = s.offsetLeft - lado.clientWidth / 2 + s.offsetWidth / 2;
  },
  tecla(g, k, e) { if (k === 'KeyF' && e && !e.ctrlKey) { const b = c.querySelector('.mo-busca input'); if (b) { e.preventDefault(); b.focus(); return true; } } return T.teclas(G, k, e); },
  botao(b) {
    if (b === 'LT' || b === 'RT') { const i = PARTES.findIndex(p => p[0] === S.parte), n = PARTES.length; S.parte = PARTES[(i + (b === 'RT' ? 1 : n - 1)) % n][0]; som('click'); this.pinta(); this.entra(); return true; }
    if (b === 'X') { const q = corpo && corpo.querySelector('[data-x]'); if (q && !q.disabled) { q.click(); return true; } } return false;
  },
};
const refaz = () => { if (raiz) { const s = corpo.querySelector('.rola'), y = s ? s.scrollTop : 0, f = corpo.contains(document.activeElement) ? [...corpo.querySelectorAll('button,input')].indexOf(document.activeElement) : -1; vez++; limpa(corpo); TELA[S.parte](); const r = corpo.querySelector('.rola'); if (r) r.scrollTop = y; const b = f >= 0 && corpo.querySelectorAll('button,input')[f]; if (b) b.focus({ preventScroll: true }); } };

// ---------- 1. itens ----------
const CATS = [['armas', 'Armas', 'espada', t => t.tipo === 'arma' || t.tipo === 'ferramenta'], ['veste', 'Equipamento', 'escudo', t => !!t.parte], ['consumo', 'Comida e poções', 'pocao', t => t.tipo === 'comida' || t.tipo === 'pocao'],
  ['material', 'Materiais', 'material', t => t.tipo === 'material'], ['especial', 'Especiais', 'especial', t => t.tipo === 'especial' || t.tipo === 'missao'], ['natureza', 'Natureza', 'bloco', t => t.id < 256 && !t.build && !t.uso], ['obra', 'Construção', 'cidade', t => t.id < 256 && (t.build || t.uso)]];
let todos = null; const coisas = () => todos || (todos = [...BLOCKS.filter(b => b && b.id !== 25 && (b.dir === 0 || (b.kind !== K.SLOPE && b.kind !== K.STAIR)) && !/^(rachadura|branco)$/.test(b.key)), ...ITEMS.filter(i => i)]);
const pilha = id => Math.max(1, maxStack(id));
function itens() {
  const grade = el('div.mo-cat.rola.cr-itens'), det = el('aside.cr-d'), abas = el('div.cr-chips'); const pintaAbas = () => limpa(abas, CATS.map(([k, n]) => chip(n, !S.busca && S.cat === k, () => { S.cat = k; S.busca = ''; const i = corpo.querySelector('.mo-busca input'); if (i) i.value = ''; mostra(); })));
  const sel = (t, b) => { if (S.item === t.id && b.classList.contains('sel')) { dar(); return; } S.item = t.id; S.qtd = Math.min(S.qtd, pilha(t.id)); for (const q of grade.querySelectorAll('.sel')) q.classList.remove('sel'); b.classList.add('sel'); som('click'); ficha(); };
  const mostra = () => {
    pintaAbas(); const f = CATS.find(q => q[0] === S.cat)[3], b = semAcento(S.busca), L = coisas().filter(t => b ? semAcento(t.name).includes(b) || t.key.includes(b) : f(t)); grade.scrollTop = 0; if (L.length && !L.some(t => t.id === S.item)) S.item = L[0].id;
    limpa(grade, L.length ? L.map(t => { const q = T.espaco({ id: t.id, n: 1 }); if (t.id === S.item) q.classList.add('sel'); q.addEventListener('click', () => sel(t, q)); T.dica(q, () => T.dicaItem(G, t.id, { comparar: false })); return q; }) : el('p.tl-vazio', 'Nada com esse nome.')); ficha();
  };
  const encanta = () => S.item !== null && RPG.podeEncantar({ id: S.item }), extra = () => encanta() ? { m: S.m, e: S.e } : {};
  const dar = () => { const t = thing(S.item), n = C.pega(S.item, S.qtd, extra()); if (n > 0) ok(`${t.name}${n > 1 ? ' ×' + n : ''} na mochila`); else ok('A mochila está cheia', 'ruim'); T.bolsa(G); };
  function ficha() {
    const t = S.item !== null && thing(S.item); if (!t) { limpa(det); return; } const M = pilha(t.id), q = [...new Set([1, 8, M].filter(n => n <= M))];
    if (!q.includes(S.qtd)) S.qtd = 1;
    limpa(det, el('div.cr-rola.rola', T.dicaItem(G, t.id, { comparar: false, st: { id: t.id, n: 1, ...(encanta() ? { m: S.m || undefined, e: S.e || undefined } : {}) } }),
      M > 1 && [el('h4', 'Quantos'), linha(q.map(n => chip(String(n), S.qtd === n, () => { S.qtd = n; ficha(); })))],
      encanta() && [el('h4', 'Melhoria'), linha([0, 1, 2, 3, 4, 5].map(n => chip(n ? '+' + n : 'Sem', S.m === n, () => { S.m = n; ficha(); }))),
        el('h4', 'Runa'), linha(chip('Sem', !S.e, () => { S.e = ''; ficha(); }), Object.keys(RPG.RUNAS).map(k => chip(RPG.RUNAS[k].nome.replace(/^d[aoe] /, ''), S.e === k, () => { S.e = k; ficha(); }, { st: `--cc:${RPG.RUNAS[k].cor}` })))]),
    el('div.cr-acoes', botao('Pegar', dar, '.pri', { d: { x: 1 } }), botao('Pôr na mão', () => { C.naMao(t.id, S.qtd, extra()); ok(`${t.name} na mão`); }),
      t.parte && botao('Vestir', () => { G.player.equip[t.parte] = { k: t.key, id: t.id, n: 1, ...(encanta() ? { m: S.m || undefined, e: S.e || undefined } : {}) }; RPG.recalcula(); Bus.emit('equipou', t.parte, G.player.equip[t.parte]); ok(`${t.name} vestido`); })));
  }
  limpa(corpo, el('div.cr-topo', abas, busca('Buscar em tudo', mostra)), el('div.cr-duas', grade, det)); mostra();
}

// ---------- 2. criaturas ----------
const GB = [['monstro', 'Monstros'], ['bicho', 'Animais'], ['lenda', 'Dragões e gigantes'], ['pacto', 'Aliados']], ZOOM = { escorpiao: .78, cavaleiro_umbral: .86, baleia: 1, dragao: .95 };
const foto = k => k === 'soldado' ? T.retrato('soldado_cri', 150, 150) || T.retrato(Personagem.sorteia(rngOf(5), { reino: 'solaria', papel: 'soldado' }), 150, 150) : T.retrato(k, 150, 150, { zoom: ZOOM[k] || .93 });
const tile = (k, n, on, f, fila, pinta = () => foto(k)) => { const cv = el('canvas', { width: 150, height: 150 }), b = el('button.di-b' + (on ? '.sel' : ''), { onclick: () => { som('click'); f(b); }, 'aria-label': n }, cv, el('span', n)); fila.push([cv, pinta]); return b; };
function bichos() {
  const todos_ = C.lista(), grade = el('div.di-bichos.rola'), det = el('aside.cr-d'), abas = el('div.cr-chips'), casa = () => IA.nivelEm(G.player.x, G.player.z);
  const pacto = () => { const q = todos_.find(x => x.k === S.bicho); return q && q.g === 'pacto' && q.k !== 'soldado'; }, conta = () => S.bn > 1 && !pacto() ? ` ×${S.bn}` : '', op = () => ({ n: S.bn, nivel: S.niv || 0, elite: S.elite, modo: S.modo, variante: (Reg.bicho[S.bicho] || {}).variantes && S.vari || undefined });
  const mostra = () => {
    vez++; const fila = [], b = semAcento(S.busca), L = todos_.filter(q => q.g !== 'chefe' && (b ? semAcento(q.nome).includes(b) : q.g === S.bg)); if (L.length && !L.some(q => q.k === S.bicho)) S.bicho = L[0].k;
    limpa(abas, GB.map(([k, n]) => chip(n, !S.busca && S.bg === k, () => { S.bg = k; S.busca = ''; const i = corpo.querySelector('.mo-busca input'); if (i) i.value = ''; mostra(); }))); grade.scrollTop = 0;
    limpa(grade, L.length ? el('div.di-gb', L.map(q => tile(q.k, q.nome, q.k === S.bicho, b_ => { if (S.bicho === q.k && b_.classList.contains('sel')) { criar(); return; } S.bicho = q.k; for (const x of grade.querySelectorAll('.sel')) x.classList.remove('sel'); b_.classList.add('sel'); ficha(); }, fila))) : el('p.tl-vazio', 'Nenhuma criatura com esse nome.')); pinta1(fila); ficha();
  };
  const criar = () => { const q = todos_.find(x => x.k === S.bicho), L = C.cria(S.bicho, op()); if (L.length) ok(`${q.nome}${L.length > 1 ? ' ×' + L.length : ''}: já está no mundo, à sua frente`); };
  function ficha() {
    const q = todos_.find(x => x.k === S.bicho); if (!q) return; const d = Reg.bicho[q.k] || {}, hostil_ = q.g === 'monstro' || q.k === 'dragao', M = clamp(S.niv, 0, 60);
    limpa(det, el('div.cr-rola.rola', el('h2', q.nome), d.desc && el('p.cr-nota', d.desc),
      q.g === 'pacto' && q.k !== 'soldado' ? nota('Luta ao seu lado até você dispensar. Uma de cada tipo por vez.') : [el('h4', 'Quantos'), regua(1, 12, 1, S.bn, v => String(v), v => { S.bn = v; acoes(); }, 'Quantos')],
      hostil_ && [el('h4', 'Nível'), regua(0, 60, 1, M, v => v ? String(v) : `Daqui (${casa()})`, v => { S.niv = v; }, 'Nível')],
      q.g === 'monstro' && regra('Versão de elite', 'Mais forte, com um dom e tesouro melhor', chave(S.elite, v => { S.elite = v; }, 'Versão de elite')),
      d.variantes && [el('h4', 'Tipo'), linha(chip('Sorteado', !S.vari, () => { S.vari = ''; ficha(); }), d.variantes.map(v => chip((T.ELEM[v] || [v])[0], S.vari === v, () => { S.vari = v; ficha(); }, { st: `--cc:${(T.ELEM[v] || T.ELEM.fisico)[1]}` })))],
      !(q.g === 'pacto' && q.k !== 'soldado') && [el('h4', 'Como se comporta'), linha([['normal', 'Normal'], ['parado', 'Parado'], ...(q.g === 'pacto' ? [] : [['amigo', 'Do meu lado']])].map(([k, n]) => chip(n, S.modo === k, () => { S.modo = k; ficha(); })))],
      d.nasce && d.nasce.agua && nota('Vive na água: precisa de água funda por perto.'), q.k === 'baleia' && nota('Aparece no céu, à sua frente. Desça nas costas dela para passear.')), el('div.cr-acoes'));
    const A = det.lastChild, acoes = () => limpa(A, botao('Criar' + conta(), criar, '.pri', { d: { x: 1 } }), botao(G.touch ? 'Escolher o lugar' : 'Pôr com a mira', () => { G.player.soltou = true; fecha(() => { C.carimbo = { tipo: q.k, nome: q.nome, ...op() }; }); }, '', { title: 'Fecha o painel. O botão de usar cria onde você mirar' }));
    ficha.acoes = acoes; acoes();
  }
  const acoes = () => ficha.acoes && ficha.acoes();
  const tira = (k, t) => { const n = C.limpa(k); ok(n ? `${n} ${n === 1 ? 'removido' : 'removidos'}` : `Nada para tirar: ${t}`, n ? 'bom' : 'info'); };
  limpa(corpo, el('div.cr-topo', abas, busca('Buscar criatura', mostra)), el('div.cr-duas', grade, det),
    el('div.cr-pe', el('span', 'Por perto:'), botao('Tirar monstros', () => tira('monstros', 'nenhum monstro'), '.peq.fantasma'), botao('Tirar animais', () => tira('bichos', 'nenhum animal'), '.peq.fantasma'), botao('Tirar o que criei', () => tira('criados', 'nada criado por você'), '.peq.fantasma'),
      botao('Derrotar monstros', () => { const n = C.derrota(); ok(n ? `${n} ${n === 1 ? 'derrotado' : 'derrotados'}` : 'Nenhum monstro por perto', n ? 'bom' : 'info'); }, '.peq.fantasma'))); mostra();
}

// ---------- 3. guardiões ----------
const ARENA = { colosso: 'arena_colosso', oni: 'arena_oni', rainha_espinho: 'arena_rainha', skaldrun: 'arena_dragao', tita_latao: 'arena_tita', devorador: 'arena_devorador', general_carmesim: 'fortaleza_carmesim', rei_sem_nome: 'torre_eco' };
function chefes() {
  const fila = [], L = Object.keys(Reg.chefe), det = el('aside.cr-d'), grade = el('div.di-bichos.rola', el('div.di-gb.cr-gg', L.map(k => { const b = tile(k, Reg.bicho[k].nome, k === S.chefe, () => { S.chefe = k; for (const x of grade.querySelectorAll('.sel')) x.classList.remove('sel'); b.classList.add('sel'); ficha(); }, fila); b.classList.add('chefe'); return b; })));
  function ficha() {
    const k = S.chefe, d = Reg.bicho[k], l = Atlas.lugar(G.world.seed, ARENA[k]), em = Reg.kitChefe.luta;
    limpa(det, el('div.cr-rola.rola', el('h2', d.nome), d.rotulo && el('p.tl-ouro', d.rotulo), nota(d.desc || ''), nota(`Nível ${Reg.chefe[k].nivel || 5} · ${milhar(d.hp)} de vida`),
      regra('Inimigos atacam', 'Desligado, o guardião não vem atrás de você', chave(C.op.atacam, v => C.poe('atacam', v), 'Inimigos atacam')), regra('Não perder vida', 'Os golpes chegam, mas não ferem', chave(C.op.imortal, v => C.poe('imortal', v), 'Não perder vida')),
      nota('Para lutar aqui, fique num lugar aberto e plano.')),
    el('div.cr-acoes', botao('Lutar aqui', () => fecha(() => C.luta(k)), '.pri', { d: { x: 1 } }), l && botao('Ir até a arena', () => C.vai({ lugar: l, dim: l.dim, nome: l.nome, x: l.x, z: l.z, y: l.y })), em && botao('Encerrar a luta', () => { Reg.kitChefe.encerra('fuga'); ficha(); ok('Luta encerrada'); }, '.fantasma')));
  }
  limpa(corpo, el('div.cr-duas', grade, det)); pinta1(fila); ficha();
}

// ---------- 4. runas e forja ----------
function alvos() { const P = G.player, L = []; P.bag.s.forEach((s, i) => { if (s && RPG.podeEncantar(s)) L.push({ id: 'b' + i, s, t: i === P.sel ? 'Na mão' : i < 9 ? `Barra ${i + 1}` : 'Mochila' }); }); for (const p of RPG.PARTES) { const s = P.equip[p]; if (s && RPG.podeEncantar(s)) L.unshift({ id: 'e' + p, s, t: 'Vestido' }); } return L; }
function runas() {
  const L = alvos(), P = G.player; let a = L.find(q => q.id === S.alvo) || L.find(q => q.t === 'Na mão') || L[0]; const muda = () => { RPG.recalcula(); Bus.emit('mochila'); som('runa'); refaz(); };
  if (!a) { limpa(corpo, el('div.mo-nada', icone('runas'), el('p', 'Nada para encantar. Pegue uma arma ou armadura em Itens.')), el('div.cr-acoes', botao('Ir para Itens', () => { S.parte = 'itens'; S.cat = 'armas'; Reg.tela.criativo.pinta(); }, '.pri'))); return; }
  S.alvo = a.id; const s = a.s, it = ITEMS[s.id], onde = RPG.ondeDe(it), af = s.af || [], AF = Object.keys(RPG.AFIXOS).filter(k => RPG.AFIXOS[k].onde.includes(onde));
  const lista = el('div.cr-alvos.rola', L.map(q => { const b = T.espaco({ st: q.s, classe: q === a ? 'sel' : '' }); b.addEventListener('click', () => { S.alvo = q.id; som('click'); refaz(); }); T.dica(b, () => T.dicaItem(G, q.s.id, { st: q.s, comparar: false })); return el('div', b, el('small', q.t)); }));
  limpa(corpo, lista, el('div.cr-duas.cr-larga', el('div.rola.cr-col',
    grupo('Runa', el('div.cr-runas', el('button.cr-runa' + (s.e ? '' : '.sel'), { onclick: () => { s.e = undefined; muda(); } }, el('b', 'Sem runa')), Object.keys(RPG.RUNAS).map(k => { const q = RPG.RUNAS[k]; return el('button.cr-runa' + (s.e === k ? '.sel' : ''), { st: `--cc:${q.cor}`, onclick: () => { s.e = k; Bus.emit('encantou', s); muda(); } }, el('b', 'Runa ' + q.nome), el('small', q.texto(onde))); }))),
    grupo('Melhoria na bigorna', linha([0, 1, 2, 3, 4, 5].map(n => chip(n ? '+' + n : 'Sem', (s.m || 0) === n, () => { s.m = n || undefined; muda(); })))),
    grupo(`Sobrenomes mágicos (${af.length} de 4)`, linha(AF.map(k => { const q = RPG.AFIXOS[k], i = af.findIndex(x => x[0] === k); return chip([q.nome, ' ', el('small', RPG.textoBonus(q.b, q.faixa[1]))], i >= 0, () => { const N = af.slice(); if (i >= 0) N.splice(i, 1); else if (N.length < 4) N.push([k, q.faixa[1]]); else { ok('No máximo quatro', 'ruim'); return; } s.af = N.length ? N : undefined; muda(); }); }))),
    grupo('Para montar no mundo', linha([['runa_vazia', 16], ['mesa_runas', 1], ['runa', 16], ['runa_rubra', 16], ['altar', 1]].filter(q => ID[q[0]] !== undefined).map(([k, n]) => botao([img(ID[k]), `${nome(ID[k])}${n > 1 ? ' ×' + n : ''}`], () => { C.pega(ID[k], n); ok(`${nome(ID[k])} na mochila`); }, '.peq.cr-comimg'))))),
  el('aside.cr-d', el('div.cr-rola.rola', T.dicaItem(G, s.id, { st: s, comparar: false })), el('div.cr-acoes', botao('Tudo no máximo', () => { s.m = 5; const N = AF.slice(0, 4).map(k => [k, RPG.AFIXOS[k].faixa[1]]); s.af = N; if (!s.e) s.e = onde === 'A' ? 'ignea' : 'aurora'; muda(); }, '.pri', { d: { x: 1 } }), botao('Limpar', () => { s.m = s.e = s.af = undefined; muda(); }, '.fantasma')))));
}

// ---------- 5. magias e cartas ----------
const TIPOM = { projetil: 'Projétil', area: 'Área', feixe: 'Feixe', buff: 'Reforço', movimento: 'Movimento', invoca: 'Invocação', suprema: 'Suprema' };
function magias() {
  const P = G.player, todas = Object.keys(Reg.magia), grade = el('div.rola.cr-mgs'), det = el('aside.cr-d'), abas = el('div.cr-chips'), CASAS = Controle.on ? ['X', 'Y', 'B', 'A', 'RT'].map(b => Controle.nome(b)) : ['R', 'F', 'Z', 'X', 'G'];
  const F = { magia: k => !/^pacto_/.test(k) && Reg.magia[k].tipo !== 'suprema', suprema: k => Reg.magia[k].tipo === 'suprema', carta: k => /^pacto_/.test(k) };
  const mostra = () => {
    vez++; const b = semAcento(S.busca), L = todas.filter(k => b ? semAcento(Reg.magia[k].nome).includes(b) : F[S.mg](k)), fila = []; if (L.length && !L.includes(S.magia)) S.magia = L[0]; limpa(abas, [['magia', 'Magias'], ['suprema', 'Supremas'], ['carta', 'Cartas de pacto']].map(([k, n]) => chip(n, !S.busca && S.mg === k, () => { S.mg = k; S.busca = ''; const i = corpo.querySelector('.mo-busca input'); if (i) i.value = ''; mostra(); }))); grade.scrollTop = 0;
    limpa(grade, L.length ? L.map(k => { const d = Reg.magia[k], cv = el('canvas', { width: 96, height: 96 }), tem = P.magias.indexOf(k), q = el('button.cr-mg' + (k === S.magia ? '.sel' : ''), { onclick: () => { S.magia = k; som('click'); for (const x of grade.querySelectorAll('.sel')) x.classList.remove('sel'); q.classList.add('sel'); ficha(); }, st: `--cc:${(T.ELEM[d.elem] || T.ELEM.fisico)[1]}` }, cv, el('span', d.nome.replace(/^Pacto: /, '')), (tem >= 0 || P.suprema === k) && el('kbd.tecla', CASAS[tem >= 0 ? tem : 4])); fila.push([cv, () => { Magia.pintaIcone(cv.getContext('2d'), 96, k); }]); return q; }) : el('p.tl-vazio', 'Nenhuma magia com esse nome.')); pinta1(fila); ficha();
  };
  function ficha() {
    const k = S.magia, d = k && Reg.magia[k]; if (!d) { limpa(det); return; } const e = T.ELEM[d.elem] || [d.elem, '#fff'], sup = d.tipo === 'suprema', carta = /^pacto_/.test(k), bicho = k.replace('pacto_', '');
    limpa(det, el('div.cr-rola.rola', el('h2', d.nome), el('p.tl-ouro', TIPOM[d.tipo] || d.tipo, ' · ', el('span', { st: `color:${e[1]}` }, e[0])), nota(Controle.txt(d.desc || '')),
      el('h4', 'Pôr no botão'), linha(CASAS.map((t, i) => (sup ? i === 4 : i < 4) && chip(t, (i === 4 ? P.suprema : P.magias[i]) === k, () => { if (carta && !Invoca.cartas[bicho]) Invoca.cartas[bicho] = 5; C.encaixa(i, k); ok(`${d.nome} em ${t}`); mostra(); }))),
      carta && nota(Invoca.cartas[bicho] ? `Você tem esta carta (${Invoca.cartas[bicho]} de 5).` : 'Você ainda não tem esta carta.')),
    el('div.cr-acoes', botao('Lançar agora', () => fecha(() => { P.mana = P.manaMax; Magia.lanca(P, k, null, 1); }), '.pri', { d: { x: 1 } }), carta && botao('Ganhar a carta', () => { Invoca.cartas[bicho] = 5; ok('Carta no livro de pactos'); mostra(); })));
  }
  limpa(corpo, el('div.cr-topo', abas, busca('Buscar magia', mostra)), el('div.cr-duas', grade, det), el('div.cr-pe', botao('Aprender todas as magias e habilidades', () => { C.aprende(); ok('Todas as estrelas acesas'); mostra(); }, '.peq'), botao('Ganhar todas as cartas', () => { for (const k of todas) if (F.carta(k)) Invoca.cartas[k.replace('pacto_', '')] = 5; ok('Todas as cartas de pacto são suas'); mostra(); }, '.peq'), regra('Magias sem espera', '', chave(C.op.semEspera, v => C.poe('semEspera', v), 'Magias sem espera')))); mostra();
}

// ---------- 6. montarias e grupo ----------
function monta() {
  const fila = [], P = G.player, V = Veiculos, comp = Object.keys(T.COMP), em = k => (Grupo.membros || []).some(e => e.comp === k);
  const cart = (k, n, sub, on, f, pinta) => { const cv = el('canvas', { width: 150, height: 150 }); fila.push([cv, pinta]); return el('button.di-b.cr-cart' + (on ? '.sel' : ''), { onclick: () => { som('click'); f(); }, 'aria-label': n }, cv, el('span', el('b', n), el('small', sub))); };
  limpa(corpo, el('div.rola.cr-col',
    grupo('Montarias e veículos', el('div.di-gb.cr-gg', V.ordem.map(k => cart(k, V.fichas[k].nome, V.atual && V.atual.chave === k ? 'Você está nela' : 'Chamar', V.atual && V.atual.chave === k, () => fecha(() => V.chama(k, { forca: 1, fixo: 1 })), () => V.retrato(k)))),
      linha(el('span.cr-nota', 'Dragão de'), Reg.bicho.dragao.variantes.map(v => chip((T.ELEM[v] || [v])[0], V.variante === v, () => { V.variante = v; refaz(); }, { st: `--cc:${(T.ELEM[v] || T.ELEM.fisico)[1]}` }))),
      V.atual && linha(botao('Descer da montaria', () => fecha(() => V.desce({ guarda: true })), '.peq.fantasma'))),
    grupo('Companheiros (até três em campo)', el('div.di-gb.cr-gg', comp.map(k => cart(k, T.COMP[k][0], em(k) ? 'No grupo: dispensar' : 'Chamar', em(k), () => { if (em(k)) { Grupo.sai(k); ok(`${T.COMP[k][0]} foi descansar`); } else if ((Grupo.membros || []).length >= 3) { ok('O grupo já tem três pessoas', 'ruim'); return; } else { Grupo.entra(k); ok(`${T.COMP[k][0]} vem com você`); } setTimeout(refaz, 80); }, () => T.retrato(k, 150, 150, { zoom: 1.02 })))),
      linha(botao('Laço no máximo com todos', () => { for (const k of comp) { if (!Grupo.conhecidos.includes(k)) Grupo.conhecidos.push(k); Grupo.laco[k] = 100; } ok('Laço de alma com os cinco'); }, '.peq'))))); pinta1(fila);
}

// ---------- 7. lugares ----------
const RUMO = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
const longe = (x, z, dim) => { if (dim !== G.dim) return DIMS[dim].nome; const dx = x - G.player.x, dz = z - G.player.z, d = Math.hypot(dx, dz); return d < 40 ? 'Você está aqui' : `${milhar(d)} blocos ao ${RUMO[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8]}`; };
const lug = (i, n, d, f, o = {}) => el('button.mp-v', { ...o, onclick: () => { som('click'); f(); } }, icone(i), el('span', el('b', n), el('small', d)));
function lugares() {
  const P = G.player, dim = S.dim, L = Atlas.lugares(G.world.seed, dim), pts = C.pontos, tipos = C.tipos(dim), vila = tipos.filter(k => /^vila_/.test(k)), outras = tipos.filter(k => !/^vila_/.test(k)); let espera = false;
  const acha = (k, b) => { if (espera) return; espera = true; ok(`Procurando ${T.nomeLugar(k)}…`, 'info'); C.procura(k, dim, q => { espera = false; if (!c) return; if (!q) { ok('Não achei nenhuma neste mundo', 'ruim'); return; } C.vai({ x: q.x, z: q.z, y: q.y + 1, dim, nome: T.nomeLugar(k), lugar: { key: q.key, obra: q.key, ...q } }); }); };
  const x = campo('X', Math.round(P.x)), y = campo('Altura', ''), z = campo('Z', Math.round(P.z)), num = q => { const v = parseFloat(String(q.value).replace(',', '.')); return isFinite(v) ? v : undefined; }, vai = () => { const X = num(x), Z = num(z), Y = num(y); if (X === undefined || Z === undefined) { ok('Escreva X e Z', 'ruim'); return; } C.vai({ x: X, z: Z, y: Y, dim }); };
  const nm = campo('Nome do lugar', '', { maxLength: 30 }), guarda = () => { pts.push({ n: (nm.value || '').trim() || `Lugar ${pts.length + 1}`, x: Math.round(P.x * 10) / 10, y: Math.round(P.y * 10) / 10, z: Math.round(P.z * 10) / 10, dim: G.dim }); ok('Lugar guardado'); refaz(); };
  const gente = Object.keys(Reg.npc).map(k => { let q = null; try { q = Historia.onde(k); } catch (e) { /* ainda sem lugar */ } return q && q.dim === dim && { k, n: Reg.npc[k].nome, d: Reg.npc[k].titulo || '', q }; }).filter(q => q && q.n).sort((a, b) => a.n.localeCompare(b.n)), amigos = Juntos.on ? [...Juntos.gente.values()].filter(a => a.p && !a.foi) : [], mc = G.marcador && G.marcador.dim === dim ? G.marcador : null;
  const usaMapa = () => G.abre('mapa');
  limpa(corpo, el('div.cr-topo', el('div.cr-chips', DIMS.slice(0, 4).map((d, i) => chip(d.nome, i === dim, () => { S.dim = i; refaz(); corpo.querySelector('.rola').scrollTop = 0; }))), botao('Abrir o mapa', usaMapa, '.peq')),
    el('div.rola.cr-col',
      !!amigos.length && grupo('Amigos na sala', el('div.cr-lg', amigos.map(a => lug('grupo', a.nome, longe(a.p.x, a.p.z, a.p.dim), () => C.vai({ x: a.p.x, y: a.p.y, z: a.p.z, dim: a.p.dim, nome: a.nome, solo: 1 }))))),
      grupo(dim ? 'Lugares deste mundo' : 'Cidades, arenas e portões', el('div.cr-lg', L.map(l => lug(l.reino ? 'cidade' : /^arena|fortaleza|torre_eco|cidadela/.test(l.key) ? 'caveira' : 'portal', l.nome, longe(l.x, l.z, dim), () => C.vai({ lugar: l, dim, nome: l.nome, x: l.x, z: l.z, y: l.y }))))),
      !!tipos.length && grupo('Vilas, ruínas e achados', nota('Leva ao mais perto. Escolha de novo para ir a outro.'), el('div.cr-lg', [...vila, ...outras].map(k => lug(/^vila_/.test(k) ? 'cidade' : 'mapa', T.nomeLugar(k), 'O mais perto', () => acha(k))))),
      grupo('Um ponto exato', linha(x, y, z, botao('Ir', vai, '.pri')), nota('Sem altura, você chega ao chão. Com altura, chega voando. No mapa, clique em qualquer ponto e escolha Ir para cá.'), linha(mc && botao('Ir ao meu marcador', () => C.vai({ x: mc.x, z: mc.z, dim, nome: 'Seu marcador' }), '.peq'), dim === 0 && botao('Ir ao começo do mundo', () => { const q = C.gen(0).spawn(); C.vai({ x: q[0] + .5, y: q[1] + 1, z: q[2] + .5, dim: 0, nome: 'Onde tudo começou', solo: 1 }); }, '.peq'))),
      grupo('Meus lugares', linha(nm, botao('Guardar onde estou', guarda)), pts.length ? el('div.cr-lg', pts.map((q, i) => el('div.cr-pt', lug('bandeira', q.n, longe(q.x, q.z, q.dim), () => C.vai({ x: q.x, y: q.y, z: q.z, dim: q.dim, nome: q.n, solo: 1 })), el('button.mo-ff', { 'aria-label': `Apagar ${q.n}`, title: 'Apagar', onclick: () => { pts.splice(i, 1); som('click'); refaz(); } }, icone('fechar'))))) : null),
      !!gente.length && grupo('Pessoas', el('div.cr-lg', gente.map(q => lug('grupo', q.n, q.d, () => C.vai({ x: q.q.x, y: q.q.y, z: q.q.z, dim, nome: q.n, solo: 1 })))))));
}

// ---------- 8. mundo ----------
const CEUS = { limpo: 'Céu limpo', nublado: 'Nublado', chuva: 'Chuva', tempestade: 'Tempestade', neve: 'Neve', nevasca: 'Nevasca', petalas: 'Pétalas', folhas: 'Folhas ao vento', cinzas: 'Cinzas', esporos: 'Esporos', areia: 'Tempestade de areia', nevoa: 'Névoa', estrelas: 'Pó de estrelas', chuva_neon: 'Chuva neon', brasas: 'Brasas' };
const EVS = { invasao: ['Invasão na vila', 'Perto de uma vila'], chuva_estrelas: ['Chuva de estrelas', 'De noite'], caravana: ['Caravana atacada', 'Perto de uma estrada'], festival: ['Festival das Lanternas', 'Em Hanamori'], rasgo: ['Rasgo no Véu', 'Em qualquer lugar'], lua_rubra: ['Lua Rubra', 'De noite'], baleia: ['Baleia baixa', 'Em lugar aberto'] };
const relogio = t => { const m = Math.round(t * 1440) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
function mundo() {
  const op = C.op, poeHora = t => { C.hora(t); refaz(); }; let tH = 0;
  limpa(corpo, el('div.rola.cr-col',
    grupo('Hora do dia', regua(0, .999, 1 / 288, G.time, relogio, v => { clearTimeout(tH); if (C.visita) tH = setTimeout(() => C.hora(v), 500); else G.time = v; }, 'Hora do dia'), linha([['Amanhecer', .26], ['Meio-dia', .5], ['Pôr do sol', .745], ['Noite', .88], ['Meia-noite', 0]].map(([n, t]) => botao(n, () => poeHora(t), '.peq'))), regra('O tempo passa', 'Desligado, a hora fica parada', chave(op.relogio, v => C.poe('relogio', v), 'O tempo passa'))),
    grupo('Tempo', linha(Clima.tipos.map(k => chip(CEUS[k] || k, Clima.tipo === k, () => { C.clima(k, !!op.clima); setTimeout(refaz, 30); }))), regra('Segurar este tempo', 'O céu fica assim até você mudar', chave(!!op.clima, v => { C.clima(Clima.tipo, v); if (!v) op.clima = ''; }, 'Segurar este tempo'))),
    grupo('Acontecimentos', el('div.cr-lg', Vida.nomes.map(k => lug('especial', (EVS[k] || [k])[0], (EVS[k] || ['', ''])[1], () => fecha(() => { if (C.evento(k)) G.aviso('Começou: ' + EVS[k][0], 'bom'); })))), Vida.evento && linha(botao('Encerrar o que está acontecendo', () => { Vida.encerra(false); refaz(); }, '.peq.fantasma'))),
    grupo('Surgem sozinhos', regra('Monstros', '', chave(op.monstros, v => C.poe('monstros', v), 'Monstros surgem sozinhos')), regra('Animais', '', chave(op.bichos, v => C.poe('bichos', v), 'Animais surgem sozinhos')), regra('Acontecimentos', '', chave(op.eventos, v => C.poe('eventos', v), 'Acontecimentos'))),
    grupo('Limpar em volta', linha([['monstros', 'Monstros'], ['bichos', 'Animais'], ['itens', 'Itens no chão'], ['criados', 'O que eu criei']].map(([k, n]) => botao(n, () => { const q = C.limpa(k); ok(q ? `${q} ${q === 1 ? 'removido' : 'removidos'}` : 'Nada para tirar', q ? 'bom' : 'info'); }, '.peq.fantasma'))))));
}

// ---------- 9. herói ----------
function heroi() {
  const P = G.player, bons = Object.keys(RPG.EFEITOS).filter(k => RPG.EFEITOS[k].bom), FORCA = { forca: .5, defesa: .5, agilidade: .3, regen: 6, escudo: 200 }; let r = null; try { r = Historia.rastreada(); } catch (e) { /* sem missão */ }
  const dinheiro = n => { RPG.moedas(n); T.bolsa(G); ok(`+${milhar(n)} áureos`); }, conj = Object.keys(RPG.CONJ).filter(k => ['cabeca', 'corpo', 'botas'].some(p => ID[`${p}_${k}`] !== undefined));
  const mapa = () => { for (const d of [0, 1, 2, 3]) for (let z = -1900; z <= 1900; z += 300) for (let x = -1900; x <= 1900; x += 300) T.revela(d, x, z, 330); ok('O mapa dos quatro mundos está aberto'); };
  const pedras = () => { const F = []; for (const d of [0, 1, 2, 3]) for (const l of Atlas.lugares(G.world.seed, d)) F.push([l, d]); let n = 0; const um = () => { const q = F.shift(); if (!q) { ok(`${n} pedras de viagem despertas`); return; } const m = C.pedra(q[0], q[1]); if (m) { n++; T.mem.via[m.id] = { nome: q[0].nome, dim: q[1], x: m.x, y: m.y, z: m.z, rot: m.rot || 0, lugar: q[0].key }; T.mem.lug[q[0].key] = 1; } setTimeout(um, 0); }; ok('Despertando as pedras…', 'info'); um(); };
  limpa(corpo, el('div.rola.cr-col',
    grupo('Força', regua(1, RPG.MAX, 1, P.nivel || 1, v => 'Nível ' + v, v => { C.nivel(v); T.bolsa(G); }, 'Nível'), linha(botao('Curar tudo', () => { P.hp = P.hpMax; P.mana = P.manaMax; P.vigor = P.vigorMax; P.efeitos = (P.efeitos || []).filter(e => RPG.EFEITOS[e.k] && RPG.EFEITOS[e.k].bom); ok('Vida, mana e vigor cheios'); }, '.peq'),
      botao('+20 pontos de habilidade', () => { P.pontos = (P.pontos || 0) + 20; ok(`${P.pontos} pontos para usar`); }, '.peq'), botao('Aprender tudo', () => { C.aprende(); ok('Todas as estrelas acesas'); }, '.peq'), botao('+1.000 áureos', () => dinheiro(1000), '.peq'), botao('+100.000 áureos', () => dinheiro(100000), '.peq'))),
    grupo('Bênção', linha(Object.keys(RPG.CLASSES).map(k => chip(RPG.CLASSES[k].nome, P.classe === k, () => { P._kitProv = false; RPG.escolheClasse(k); ok(`Agora você é ${RPG.CLASSES[k].nome}`); refaz(); }, { st: `--cc:${RPG.CLASSES[k].cor}` })))),
    grupo('Efeitos por cinco minutos', linha(bons.map(k => chip(RPG.EFEITOS[k].nome, RPG.tem(P, k), () => { if (RPG.tem(P, k)) RPG.cura(P, k); else RPG.efeito(P, k, 300, FORCA[k] || .3); refaz(); }, { st: `--cc:${RPG.EFEITOS[k].cor}` })))),
    grupo('Vestir um conjunto inteiro', linha(conj.map(k => chip(RPG.CONJ[k].nome, ['cabeca', 'corpo', 'botas'].every(p => ID[`${p}_${k}`] === undefined || P.equip[p] && P.equip[p].id === ID[`${p}_${k}`]), () => { for (const p of ['cabeca', 'corpo', 'botas', 'capa']) { const id = ID[`${p}_${k}`]; if (id !== undefined) { P.equip[p] = { k: `${p}_${k}`, id, n: 1 }; Bus.emit('equipou', p, P.equip[p]); } } RPG.recalcula(); som('equipa'); ok(`${RPG.CONJ[k].nome} vestido`); refaz(); })))),
    grupo('Mapa e história', linha(botao('Revelar o mapa', mapa, '.peq'), botao('Despertar todas as pedras de viagem', pedras, '.peq')), r ? [nota(`Missão seguida: ${r.nome}. ${r.texto || ''}`), linha(botao('Cumprir este passo', () => { const m = Historia.passo(r.chave); Historia.avanca(r.chave, Math.max(1, m ? m.de - m.n : 1)); ok('Passo cumprido'); setTimeout(refaz, 60); }, '.peq'), botao('Concluir a missão', () => { Historia.conclui(r.chave); ok('Missão concluída'); setTimeout(refaz, 60); }, '.peq'))] : nota('Nenhuma missão seguida agora. Escolha uma no Diário.'))));
}

// ---------- 10. regras ----------
// Também usada por Ajustes › Criativo (titulo.js)
function regras() {
  const g = {}; for (const r of C.REGRAS) (g[r.g] = g[r.g] || []).push(r); const ctl = r => r.min === undefined ? chave(C.op[r.k], v => C.poe(r.k, v), r.nome) : regua(r.min, r.max, r.passo, C.op[r.k], r.fmt, v => C.poe(r.k, v), r.nome), P = G.player;
  limpa(corpo, el('div.rola.cr-col', nota('Valem só no criativo e ficam guardadas neste mundo. Também estão em Pausa › Ajustes.'), Object.keys(g).map(k => grupo(k, k === 'Movimento' && regra('Voar', Controle.on ? `${Controle.nome('pulo')} duas vezes também liga e desliga` : 'Espaço duas vezes também liga e desliga', chave(P.fly, v => { P.fly = v; P.vy = 0; }, 'Voar')), g[k].map(r => regra(r.nome, r.desc, ctl(r))))),
    linha(botao('Voltar ao padrão', () => { for (const k in C.PADRAO) C.poe(k, C.PADRAO[k]); ok('Regras no padrão'); refaz(); }, '.peq.fantasma'))));
}
const TELA = { itens, bichos, chefes, runas, magias, monta, lugares, mundo, heroi, regras };

// ---------- faixa que lembra o que o botão de usar está criando ----------
let selo = null, seloK = '';
Reg.sistema.push({ nome: 'criativo-tela', ordem: 90, hud(g) {
  const q = C.carimbo, on = q && g.state === 'jogo'; if (!on) { if (selo && !selo.hidden) selo.hidden = true; return; } if (!selo) { selo = el('div#cr-selo', { role: 'status' }); document.body.append(selo); }
  const k = [q.tipo, q.n, g.touch, Controle.on].join(); if (seloK !== k) { seloK = k; limpa(selo, el('b', `Criando ${q.nome}${q.n > 1 ? ' ×' + q.n : ''}`), el('span', g.touch ? 'Toque em usar para pôr onde mirar. A estrela abre o painel e encerra.' : Controle.on ? `${Controle.nome('usar')} põe onde você mirar. ${Controle.nome('magia')} com ${Controle.nome('corre')} encerra.` : 'O botão direito põe onde você mirar. U encerra.')); } selo.hidden = false; } });
T.criativo = { regua, chave, regra };
})();
