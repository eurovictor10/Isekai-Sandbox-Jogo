// Isekai Sandbox — diário: missões com passos e prêmio, bestiário com retratos 3D dos bichos vistos e os livros que o jogador já leu.
'use strict';
(() => {
const T = Telas, { el, limpa, icone, som, plural, milhar } = T;
const S = { aba: 'missoes', mis: null, bicho: null, livro: null, feitas: false }; let G = null, c = null, vivo = null, vez = 0;
// tipo → [título, ícone, emblema grande]
const TIPOS = {
  principal: ['História principal', 'missao', 'portal'], reino: ['Reinos', 'cidade', 'cidade'], companheiro: ['Companheiros', 'grupo', 'coracao'],
  guilda: ['Contratos da guilda', 'bandeira', 'bandeira'], mundo: ['Pelo mundo', 'mapa', 'mapa'],
};

Reg.tela.diario = {
  abre(g, arg) {
    G = g; if (arg && arg.aba) S.aba = arg.aba;
    if (arg && arg.missao) { S.aba = 'missoes'; S.mis = arg.missao; }
    if (arg && arg.bicho) { S.aba = 'bestiario'; S.bicho = arg.bicho; }
    c = T.casca(G, 'diario', { titulo: 'Diário', sub: '', pe: [['↑ ↓', 'escolher'], [['Q', 'E'], 'trocar de tela'], ['J', 'fechar']] });
    T.mem.novo = 0; this.pinta();
  },
  // controle: o manche direito gira o bicho e rola o texto
  controle(k, dt) { if (this.gira && S.aba === 'bestiario') this.gira(k.rx * 3 * dt); return 0; },
  rolo() { return c && c.querySelector('.di-pag.rola,.di-bc.rola,.di-carta .rola'); },
  fecha() { vez++; vivo = null; T.fechaCasca(); },
  pinta() {
    vez++; vivo = null; limpa(c); c.dataset.aba = S.aba;
    const n = Object.keys(T.mem.bichos).length, abas = el('div.abas.di-abas', { role: 'tablist' },
      [['missoes', 'Missões', 0], ['bestiario', 'Bestiário', n], ['livros', 'Livros', livros().length]].map(([k, t, q]) =>
          el('button.aba',
        { role: 'tab', 'aria-selected': String(S.aba === k), onclick: () => { if (S.aba !== k) { S.aba = k; som('click'); this.pinta(); } } },
        t, q > 0 && el('small', q))));
    ({ missoes, bestiario, livros: biblioteca })[S.aba](abas);
  },
  tecla(g, k, e) {
    if (/^Digit[1-3]$/.test(k)) { S.aba = ['missoes', 'bestiario', 'livros'][+k[5] - 1]; som('click'); this.pinta(); return true; }
    return T.teclas(G, k, e);
  },
};

// ---------- missões ----------
const Hi = () => typeof Historia !== 'undefined' && Historia.estado ? Historia : null;
function lista() {
  const H = Hi(); if (H && H.lista) return H.lista(); const txt = v => typeof v === 'function' ? v(G) : v;
  return Object.entries(Reg.missao).map(([k, m]) => {
    const e = H ? H.estado(k) : 'nova', p = H && H.passo ? H.passo(k) || { i: 0, n: 0 } : { i: 0, n: 0 };
    return { chave: k, nome: m.nome, tipo: m.tipo, estado: e, desc: txt(m.desc), reino: m.reino, dada: m.dada, nivel: m.nivel || 1,
      premio: m.premio || {},
      passos: (m.passos || []).slice(0, e === 'ativa' ? p.i + 1 : undefined).map((q, i) => ({
        t: txt(q.t), feito: e !== 'ativa' || i < p.i, atual: e === 'ativa' && i === p.i, n: i < p.i ? q.n || 1 : p.n, de: q.n || 1
      })) };
  }).filter(q => q.estado !== 'nova');
}
function missoes(abas) {
  const H = Hi(), L = lista(), ativas = L.filter(q => q.estado !== 'feita'), feitas = L.filter(q => q.estado === 'feita');
  const r = H && H.rastreada && H.rastreada(), rk = r && r.chave, nf = feitas.length;
  T.sub((Juntos.on ? 'Campanha do grupo · ' : '') + (ativas.length ? `${plural(ativas.length, 'missão ativa', 'missões ativas')}, ${nf} ${nf === 1 ? 'concluída' : 'concluídas'}` : 'Nenhuma missão ativa'));
  if (!L.some(q => q.chave === S.mis)) S.mis = rk || (ativas[0] || feitas[0] || {}).chave || null;
  const col = el('div.di-lista.rola'), det = el('section.painel.di-carta'), bts = {};
  const linha = q => {
    const p = q.passos.find(x => x.atual), segue = q.chave === rk;
    return bts[q.chave] = el('button.di-m' + (q.estado === 'feita' ? '.feita' : q.estado === 'pronta' ? '.pronta' : ''),
            { onclick: () => { som('click'); S.mis = q.chave; pinta(); },
          onfocus: e => { if (Controle.visivel(e.target) && S.mis !== q.chave) { S.mis = q.chave; pinta(); } } },
      el('i.di-pt' + (segue ? '.on' : ''), { title: segue ? 'Rastreada' : null }),
      el('span', el('b', q.nome), el('small', q.estado === 'feita' ? 'Concluída' : q.estado === 'pronta' ? 'Pronta para entregar' : p ? p.t : '')),
      p && p.de > 1 && el('em', `${p.n}/${p.de}`));
  };
  for (const t in TIPOS) {
    const l = ativas.filter(q => q.tipo === t).sort((a, b) => (b.chave === rk) - (a.chave === rk));
    if (l.length) col.append(el('h4', icone(TIPOS[t][1]), TIPOS[t][0]), ...l.map(linha));
  }
  const soltas = ativas.filter(q => !TIPOS[q.tipo]); if (soltas.length) col.append(...soltas.map(linha));
  if (nf) {
    const d = el('div', feitas.slice().reverse().map(linha)); d.hidden = !S.feitas;
    const abre = e => { S.feitas = !S.feitas; d.hidden = !S.feitas; e.currentTarget.setAttribute('aria-expanded', String(S.feitas)); som('click'); };
    col.append(el('button.di-feitas', { 'aria-expanded': String(S.feitas), onclick: abre }, icone('seta'), `Concluídas (${nf})`), d);
  }
  if (!L.length) col.append(el('p.tl-vazio', 'O diário ainda está em branco. Converse com alguém que pareça ter um problema.'));
  const pinta = () => { for (const k in bts) bts[k].classList.toggle('sel', k === S.mis); carta(det, L.find(x => x.chave === S.mis), rk); };
  c.append(el('section.painel.di-col', abas, col), det); pinta();
  const b = bts[S.mis]; if (b) col.scrollTop = Math.max(0, b.offsetTop - col.offsetTop - col.clientHeight * .4);
}
// A ficha de uma missão: quem pediu, o que fazer, o prêmio e um pedaço do mapa com o lugar
function carta(det, q, rk) {
  if (!q) { limpa(det, el('div.mo-nada', icone('diario'), el('p', 'Nenhuma missão escolhida.'))); return; }
  const H = Hi(), tp = TIPOS[q.tipo] || TIPOS.mundo, n = q.dada && Reg.npc[q.dada], R = q.reino && REINOS[q.reino], segue = rk === q.chave, P = G.player;
  const alvo = q.estado === 'feita' ? null : T.alvoDe(q.chave), aqui = alvo && (alvo.dim === undefined || alvo.dim === G.dim);
    const dist = aqui ? Math.hypot(alvo.x - P.x, alvo.z - P.z) : null, longe = dist === null ? null : dist < 8 ? 'Você está no lugar certo' :
    `A ${milhar(dist)} blocos daqui`;
  const lugar = alvo && alvo.lugar || R && R.capital, ve = () => G.abre('mapa', { ver: { x: alvo.x, z: alvo.z } });
  const ret = q.dada && (T.visual(q.dada) || Reg.bicho[q.dada]) ? T.quadro(q.dada, 260, 260, { expr: q.estado === 'feita' ? 'feliz' : 'neutro' }) :
    lugar && T.mapa ? T.mapa.ilustra(lugar, 260) : null;
  const passo = p => el('li' + (p.feito ? '.feito' : p.atual ? '.atual' : ''), el('i', { html: p.feito ? T.ic('check') : '' }), el('div', el('p', p.t),
    p.de > 1 && !p.feito && el('div.di-prog', el('div.barra', { st: `--v:${clamp(p.n / p.de, 0, 1)}` }, el('i')), el('b', `${p.n} de ${p.de}`))));
    const mini = aqui && T.mapa && innerWidth > 1100 && innerHeight > 600 ?
    el('button.di-mini', { onclick: ve, title: 'Abrir o mapa', 'aria-label': 'Ver no mapa' }) : null;
  limpa(det,
    el('div.di-ct', { st: R ? `--rc:${T.cor(R.cor)}` : null },
      el('div', el('p.di-tipo', icone(tp[1]), tp[0], R ? ` · ${R.nome}` : ''), el('h2', q.nome),
        n ? el('p.di-de', 'Pedido de ', el('b', n.nome), n.titulo ? `, ${String(n.titulo).toLowerCase()}` : '') :
          el('p.di-de', q.nivel > 1 ? `Bom para o nível ${q.nivel}` : 'Bom para começar')),
      ret ? el('div.di-ret' + (n ? '' : '.lugar'), ret) : el('div.di-ret.selo', icone(tp[2]))),
    el('div.di-cc.rola', el('div.di-t', el('p.di-desc', q.desc), el('h4', 'Passos'), el('ol.di-passos', q.passos.map(passo)),
      Object.keys(q.premio || {}).length ? [el('h4', q.estado === 'feita' ? 'Recebido' : 'Prêmio'), T.premio(q.premio)] : null), mini),
    q.estado !== 'feita' && el('div.di-pe',
      H && H.rastreia && el('button.botao' + (segue ? '' : '.pri'), {
        onclick: () => { H.rastreia(segue ? null : q.chave); som('carimbo'); T.refaz(c, () => Reg.tela.diario.pinta(), '.di-pe'); },
      }, segue ? 'Parar de rastrear' : 'Rastrear'),
      aqui && el('button.botao.fantasma', { onclick: ve }, 'Ver no mapa'), longe && el('span.tl-fraco', longe)));
  if (mini) miniMapa(mini, alvo, dist);
}
// O recorte espera o relevo ser amostrado; até lá o papel fica em branco
function miniMapa(b, alvo, dist) {
  const minha = vez, vai = () => {
    if (minha !== vez || !b.isConnected) return; const w = b.clientWidth || 300, h = b.clientHeight || 300, e = clamp(w * .42 / Math.max(60, dist), .16, .8);
    const P = G.player, k = dist < 900 ? .3 : 0, m = T.mapa.recorte(lerp(alvo.x, P.x, k), lerp(alvo.z, P.z, k), w, h, e, alvo);
    if (m) { b.replaceChildren(m); b.classList.add('on'); if (T.mapa.atlas.pronto) return; }
    // o primeiro desenho é grosseiro: refaz quando o relevo estiver inteiro
        const espera = () => { if (minha !== vez || !b.isConnected) return; T.mapa.trabalha(9); T.mapa.atlas.terra && (!m || T.mapa.atlas.pronto) ? vai() :
        requestAnimationFrame(espera); };
    requestAnimationFrame(espera);
  };
  setTimeout(vai, 60);
}

// ---------- bestiário ----------
const FAUNA = {
  lebre_lume: 'As orelhas acendem quando ela está curiosa. Ou seja, sempre.',
  cervo_lume: 'Os galhos florescem na primavera e brilham no resto do ano. Dá passagem a quem anda devagar.',
  raposa: 'Uma cauda a mais para cada segredo que guardou.',
  nuvelha: 'Pasta neblina de manhã e chove um pouquinho quando se assusta.',
  capivara: 'Dona de todas as fontes termais de Hanamori. Ninguém contestou até hoje.',
  passaro: 'Canta melhor quando acha que ninguém está ouvindo.',
  borboleta: 'Dizem que uma delas começou a tempestade de outro mundo.',
  peixe: 'Nada em círculos porque esqueceu aonde ia.',
  carpa: 'As mais velhas aprendem a nadar no ar. As outras só contam vantagem.',
  arraia_celeste: 'Voa em formação sobre as nuvens. Quem se perde segue a sombra delas.',
  baleia: 'Carrega um jardim nas costas e não tem pressa. Dá para pousar, com educação.',
  dragao: 'Dorme sobre o que ama, que quase nunca é ouro.',
  dragao_longo: 'Persegue a mesma pérola há mil anos. Parece feliz.',
  filhote_dragao: 'Espirra fogo. Peça desculpas às cortinas com antecedência.',
  lobo_lunar: 'Atende ao uivo de quem fez o pacto certo.',
  golem_runico: 'Pedra, runa e uma teimosia admirável.',
  fenix: 'Morre de vez em quando, por hábito.',
  serpente_mare: 'Onde ela passa, o chão lembra que já foi mar.',
  cavaleiro_espectral: 'O juramento sobreviveu ao cavaleiro.',
  dragao_ancestral: 'Quando ele chega, os outros dragões ficam em pé.',
  grifo: 'Aceita carinho atrás da orelha e recusa sela mal apertada.',
};
const tempo = k => Reg.bicho[k].chefe ? 'chefe' : Reg.bicho[k].time || 'monstro';
const CLS = [['Perigos', k => tempo(k) === 'monstro'], ['Guardiões', k => tempo(k) === 'chefe'], ['Bichos de Auren', k => tempo(k) === 'neutro'],
  ['Aliados e pactos', k => tempo(k) === 'aliado']];
// Quem tem cauda, espada ou asa comprida pede a câmera mais longe
const LONGE = { escorpiao: .78, cavaleiro_umbral: .86, baleia: 1, dragao: .95 }, zoomDe = k => LONGE[k] || .93;
const retr = (k, w) => T.retrato(k, w, w, { zoom: zoomDe(k) });
function bestiario(abas) {
  const M = T.mem.bichos, todos = Object.keys(Reg.bicho).filter(T.ehBicho), vistos = todos.filter(k => M[k] && M[k].v),
      grade = el('div.di-bichos.rola'), det = el('section.painel.di-bicho'), minha = vez, bts = {}, fila = [];
  T.sub(`${vistos.length} de ${todos.length} criaturas vistas`);
  if (!vistos.includes(S.bicho)) S.bicho = vistos[0] || null;
  for (const [n, f] of CLS) {
    const l = todos.filter(f); if (!l.length) continue; const v = l.filter(k => vistos.includes(k));
    grade.append(el('h4', n, el('small', `${v.length}/${l.length}`)),
      el('div.di-gb',
        l.map(k => {
          const ve = vistos.includes(k), cv = el('canvas', { width: 150, height: 150 }), b = bts[k] = el(
            'button.di-b' + (ve ? '' : '.nao') + (tempo(k) === 'chefe' ? '.chefe' : '') + (T.mem.vistos['b_' + k] ? '.novo' : ''),
            {
              disabled: !ve, onclick: () => { S.bicho = k; delete T.mem.vistos['b_' + k]; b.classList.remove('novo'); som('click'); pinta(); },
                  'aria-label': ve ? Reg.bicho[k].nome : 'Criatura desconhecida'
            }, ve ? cv : el('b.di-int', '?'), el('span', ve ? Reg.bicho[k].nome : '???'));
          if (ve) fila.push([k, cv]); return b;
        })));
  }
  // um retrato por quadro: esculpir um dragão pela primeira vez pesa
  const anda = () => {
    if (minha !== vez) return; const q = fila.shift(); if (!q) return; const r = retr(q[0], 150);
    if (r) q[1].getContext('2d').drawImage(r, 0, 0); requestAnimationFrame(anda);
  };
  setTimeout(anda, 60);
  const pinta = () => {
    for (const k in bts) bts[k].classList.toggle('sel', k === S.bicho);
    const k = S.bicho; vivo = null;
    if (!k) { limpa(det, el('div.mo-nada', icone('bicho'), el('p', 'Nenhuma criatura vista ainda. Elas costumam vir até você.'))); return; }
    const d = Reg.bicho[k], m = M[k].m || 0, cv = el('canvas.di-3d', { width: 400, height: 400 }), t = tempo(k), sab = m > 0 || t === 'neutro' ||
        t === 'aliado', saq = (d.saque || []).filter(s => ID[s[0]] !== undefined);
    const nasce = d.nasce || {}, onde = [...(nasce.biomas || []).map(b => typeof b === 'number' ? BIOMAS[b] : BIOMAS[BIO[b]]).filter(Boolean).map(b =>
          b.nome), ...(nasce.noite ? ['de noite'] : []), ...(nasce.caverna ? ['cavernas'] : [])];
    limpa(det, el('div.di-palco', el('i.di-anel'), cv), el('div.di-bt',
      el('p.di-tipo', t === 'chefe' ? 'Guardião' : t === 'neutro' ? 'Fauna' : t === 'aliado' ? 'Aliado' : 'Hostil',
        d.elem && d.elem !== 'fisico' && el('span', { st: `color:${(T.ELEM[d.elem] || T.ELEM.fisico)[1]}` },
          ` · ${(T.ELEM[d.elem] || [d.elem])[0]}`)), el('h2', d.nome), d.titulo && el('p.tl-ouro', d.titulo)),
      el('div.di-bc.rola', el('p.di-frase', d.desc || FAUNA[k] || 'Ninguém escreveu sobre esta criatura ainda.'), el('dl.hb-num',
        t !== 'neutro' && el('div', el('dt', 'Derrotados'), el('dd', m)),
        d.hp < 90000 && el('div', el('dt', 'Vida'), el('dd', sab ? milhar(d.hp) : '???')),
        d.dano > 0 && t !== 'neutro' && el('div', el('dt', 'Dano'), el('dd', sab ? d.dano : '???')),
        t !== 'neutro' && t !== 'aliado' && el('div', el('dt', 'Fraqueza'),
          el('dd',
            sab ? d.fraco && Object.keys(d.fraco).length ? Object.keys(d.fraco).map(f => el('span',
              { st: `color:${(T.ELEM[f] || T.ELEM.fisico)[1]}` }, (T.ELEM[f] || [f])[0] + ' ')) : 'Nenhuma' : '???'))),
        onde.length ? el('p.di-onde', icone('mapa'),
          onde.length > 5 ? onde.slice(0, 4).join(', ') + ` e mais ${onde.length - 4} regiões` : onde.join(', ')) : null, saq.length &&
            t !== 'neutro' ? [el('h4', 'O que deixa'),
          el('div.tl-premios',
            saq.map(s => {
              if (m < 3) return el('span.slot.peq.vazio', el('b', '?'));
              const x = T.espaco({ id: ID[s[0]], n: 1, classe: 'peq' });
              T.dica(x, () => T.dicaItem(G, ID[s[0]], { comparar: false }));
              return x;
            })), m < 3 && el('p.tl-fraco', `Derrote mais ${3 - m} para descobrir.`)] : null));
    let giro = -.5, alvo = -.5, x0 = 0, seg = false, ult = 0;
    cv.addEventListener('pointerdown', e => { seg = true; x0 = e.clientX; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (seg) { alvo += (e.clientX - x0) * .012; x0 = e.clientX; } });
    cv.addEventListener('pointerup', () => { seg = false; });
    const eu = vivo = {}; Reg.tela.diario.gira = d => { alvo += d; };
    const g = cv.getContext('2d'), roda = tq => {
      if (vivo !== eu || minha !== vez) return; requestAnimationFrame(roda);
      if (tq - ult < 50 || (fila.length && ult)) return; ult = tq; if (!seg) alvo += .012; giro += (alvo - giro) * .3;
            try { const r = T.bicho3d(k, 400, 400, { giro, andou: tq * .001, zoom: zoomDe(k) });
        if (r) { g.clearRect(0, 0, 400, 400); g.drawImage(r, 0, 0); } } catch (e) {
        vivo = null; console.error('bestiário', e);
      }
    };
    requestAnimationFrame(roda);
  }; c.append(el('section.painel.di-col.larga', abas, grade), det); pinta();
}

// ---------- livros ----------
const livros = () => { const H = Hi(); try { return H && H.lore ? H.lore() : []; } catch (e) { return []; } };
const TIPOL = { livro: 'Livro', pedra: 'Inscrição', segredo: 'Segredo', carta: 'Carta' };
// A gravura no pé da página sai do assunto do texto; sem assunto claro, um arabesco
const GRAVURA = [[/gosma/i, '*gosma'], [/drag(ão|ões)|serpe\b/i, '*serpe'], [/gob(lin|lins)/i, '*goblin'], [/raposa/i, '*raposa'],
    [/nuvelha|ovelha/i, '*nuvelha'],
  [/capivara|terma/i, '*capivara'], [/caldeira|vapor|engrena|ferrovia|trem|latão/i, 'engrena'], [/cerejeira|hanamori|daimyo|pagode/i, 'hanamori'],
    [/bosque|folha|árvore|raiz|semente|sylva/i, 'folhalta'], [/neve|gelo|nívea|inverno|cristália|ivarr/i, 'cristalia'],
    [/deserto|areia|sult|oásis|safira|miragem/i, 'safira'],
    [/zéfira|vento|nuvens|balão|ilhas? /i, 'zefira'], [/baleia/i, 'baleia'], [/mar\b|barco|navio|marinh|porto/i, 'navio'],
    [/véu|portal|rasgo|porta\b/i, 'portal'],
  [/sem nome|umbral|sombra/i, 'cidadela_umbral'], [/estrela|lua|céu/i, 'cristais'], [/muralha|alvorada|rainha|hélia|cavaleir|castelo|pão|broa/i, 'alvorada'],
  [/cogumelo/i, 'cogumelo'], [/flor|botânic|jardim/i, 'cerejeira'], [/moinho|trigo/i, 'moinho'], [/pedra|runa|ruína/i, 'ruina']];
function gravura(q) {
  const s = q.titulo + ' ' + q.texto, a = GRAVURA.find(([r]) => r.test(q.titulo)) || GRAVURA.find(([r]) => r.test(s)); if (!a) return el('i.di-orn');
  const k = a[1], cv = k[0] === '*' ? T.quadro(k.slice(1), 300, 240, { giro: -.5 }) : T.mapa.ilustra(k, 300, 240); cv.classList.add('di-grav'); return cv;
}
function biblioteca(abas) {
  const L = livros(), total = Hi() && Historia.povo && Historia.povo.LORE ? Object.keys(Historia.povo.LORE).length : 0;
  const col = el('div.di-lista.rola'), pag = el('section.di-livro'), bts = {};
  T.sub(total ? `${L.length} de ${total} textos encontrados` : 'O que você já leu por aí');
  if (!L.some(q => q.chave === S.livro)) S.livro = L[0] ? L[0].chave : null;
  const abre = k => { if (S.livro === k) return; S.livro = k; som('pagina'); pinta(); };
    for (const q of L) col.append(bts[q.chave] = el('button.di-m',
        { onclick: () => abre(q.chave), onfocus: e => { if (Controle.visivel(e.target)) abre(q.chave); } },
    icone(q.tipo === 'pedra' ? 'runas' : q.tipo === 'segredo' ? 'especial' : 'livro'), el('span', el('b', q.titulo), el('small', TIPOL[q.tipo] || 'Texto'))));
  if (!L.length) col.append(el('p.tl-vazio', 'Nenhum texto ainda. Bibliotecas, estantes e pedras com inscrições guardam histórias.'));
  const pinta = () => {
    for (const k in bts) bts[k].classList.toggle('sel', k === S.livro); const i = L.findIndex(x => x.chave === S.livro), q = L[i];
    if (!q) { limpa(pag, el('div.di-pag.vazia', el('p', 'As páginas esperam.'))); return; }
    const vira = d => el('button.di-vira', { disabled: !L[i + d], onclick: () => { abre(L[i + d].chave); bts[S.livro].scrollIntoView({ block: 'nearest' }); },
      'aria-label': d < 0 ? 'Texto anterior' : 'Próximo texto' }, icone(d < 0 ? 'volta' : 'seta'));
    limpa(pag, el('div.di-pag.rola', el('article', el('small', TIPOL[q.tipo] || 'Texto'), el('h2', q.titulo), el('i.di-orn'),
      String(q.texto).split(/\n+/).map((x, j) => el('p' + (j ? '' : '.cap'), x)), gravura(q)),
      el('footer', vira(-1), el('span', `${i + 1} de ${L.length}`), vira(1))));
  };
  c.append(el('section.painel.di-col', abas, col), pag); pinta();
}
})();
