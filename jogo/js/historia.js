// Isekai Sandbox — história: motor de diálogos e missões. O conteúdo mora em js/historia/ (npcs, missoes, dialogos).
'use strict';
/* PARA AS TELAS E OS OUTROS SISTEMAS
   Historia.conversa(ent | 'npc' | null, 'dialogo'?)  abre uma conversa (sem diálogo, o motor escolhe: missão, oferta ou papo). → true se abriu
   Bus 'dialogo'(d | null)   a cada fala. d = { quem, nome, titulo, visual, expr, texto, opcoes:[t], avanca(), escolhe(i),
                             narrador, voz (0..1), ent (quem fala, se existe no mundo), com (o NPC da conversa), chave, npc,
                             foco ({ x,y,z } do objeto examinado, ou null: para a câmera olhar para ele quando o narrador fala) }
   Historia.estado(k) 'nova'|'ativa'|'pronta'|'feita' · aceita(k) · ativas() → [chaves] · feitas() → [chaves] · passo(k) → { i, n, de, texto }
   Historia.rastreada() → { chave, nome, tipo, texto, passo, n, de, alvo:{ x,y,z,dim, r } | null } | null · rastreia(k)
     Se o alvo fica em outro mundo, `alvo` já é o portal que leva até lá (alvo.portal) e `texto` ensina o caminho; o passo de verdade continua em `passo`
   Historia.lista() → [{ chave, nome, tipo, estado, desc, reino, dada, nivel, premio, passos:[{ t, feito, atual, n, de }] }]   para o diário
   Historia.lore() → [{ chave, titulo, texto, tipo }]   livros, pedras e segredos já lidos
   Historia.sinal(ent) → 'missao' | 'fala' | 'entrega' | null   o que flutua sobre a cabeça de um NPC
   Historia.onde('npc') → { x,y,z,dim } | null · Historia.flags · Historia.selos() → [reinos] · Historia.ato() → 1..5
   Bus 'missao'(chave, 'ativa'|'passo'|'pronta'|'feita') · 'falou'(npc, ent, dialogo) · 'chegou'(lugar) · 'lore'(chave) · 'final'('ficar'|'voltar') */
const Historia = (() => {
  let G = null, S = null, C = null;                                            // G: jogo · S: estado salvo · C: conversa aberta
  const novoEstado = () => ({ m: {}, flags: {}, rastro: null, lidos: {}, visto: {}, contratos: {}, nContrato: 0, guilda: 0, laco: {}, nomes: {} });
  S = novoEstado();
  const FICA = { 0: null, 1: 'abismo', 2: 'astral', 3: 'eco' }, SELOS = ['solaria', 'hana', 'sylva', 'nivea', 'forja', 'miragem'];
  const temG = k => typeof Grupo !== 'undefined' && Grupo && (!k || Grupo[k]);
  const auto = () => !!G && (!G.test || !!G.forcaCena);                        // cenas automáticas não disparam em ?teste

  // ================= 1. texto, condições e ações =================
  const genero = () => G && G.player.visual && G.player.visual.genero || 'm';
  const nomeJ = () => G && (G.player.nome || G.player.visual && G.player.visual.nome) || 'Viajante';
  // {nome} vira o nome do jogador; {o|a} escolhe pelo gênero; {x} procura em `v`
  const texto = (t, v) => {
    if (typeof t === 'function') t = t(G);
    return String(t ?? '').replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, a, b) => genero() === 'f' ? b : a)
      .replace(/\{(\w+)\}/g, (q, k) => k === 'nome' ? nomeJ() : v && v[k] !== undefined ? v[k] : S.nomes[k] ?? q);
  };
  const noite = () => G.time < .23 || G.time > .77;
  const conta = k => { try { return G.player.bag.count(k); } catch (e) { return 0; } };
  const lacoDe = k => temG('laco') ? Grupo.laco[k] || 0 : S.laco[k] || 0;
  const noGrupo = k => temG('membros') ? Grupo.membros.some(e => (e.comp || e) === k) || comAmigo(k) : !!S.flags['grupo_' + k];
  const conhece = k => temG('conhecidos') ? Grupo.conhecidos.includes(k) : !!S.flags['grupo_' + k];
  // numa visita, o selo que veio de casa na mochila não conta: vale a campanha do dono
  const selos = () => SELOS.filter(k => S.flags['selo_' + k] || (G && !visita() && conta('selo_' + k) > 0));
  const ato = () => {
    const f = k => estado(k) === 'feita'; return f('p24_escolha') ? 5 : f('p19_confissao') ? 4 : f('p15_seis') ? 3 : f('p06_vagao') ? 2 : 1;
  };
  const [CONDS, ACOES] = [{
    flag: a => S.flags[a], feita: a => estado(a) === 'feita', ativa: a => ['ativa', 'pronta'].includes(estado(a)), nova: a => estado(a) === 'nova',
    pode: a => podeAceitar(a), passo: (a, n) => S.m[a] && S.m[a].e === 'ativa' && S.m[a].i === n, tem: (a, n) => conta(a) >= n, noite, dia: () => !noite(),
    chuva: () => typeof Clima !== 'undefined' && Clima.chove > .3, grupo: noGrupo, conhece, laco: (a, n) => lacoDe(a) >= n, moedas: a => G.player.moedas >= +a,
    nivel: a => G.player.nivel >= +a, selos: a => selos().length >= +a, ato: a => ato() >= +a, final: a => S.flags.final === a, dim: a => DIMS[G.dim].key === a,
    genero: a => genero() === a, classe: a => G.player.classe === a, sorte: a => Math.random() < +a, guilda: a => S.guilda >= +a,
      criativo: () => G.modo === 'criativo',
  }, {
    flag: (a, n) => { S.flags[a] = n ?? 1; }, semflag: a => { delete S.flags[a]; }, da: (a, n) => { daItem(a, n ?? 1); paraTodos('da', a, n ?? 1); }, tira: (a, n) => {
      G.player.bag.take(a, n ?? 1); },
    moedas: a => { G.player.moedas = Math.max(0, G.player.moedas + +a); Bus.emit('mochila'); paraTodos('moedas', +a); }, xp: a => { ganhaXp(+a); paraTodos('xp', +a); }, laco: (a, n) => mudaLaco(a, n ?? 1),
    aceita: a => aceita(a), conclui: a => {
      const m = S.m[a]; if (m && m.e !== 'feita') conclui(a);
    }, avanca: a => { if (S.m[a] && S.m[a].e === 'ativa') avanca(a, 1); },
    entra: a => { S.flags['grupo_' + a] = 1; if (gr.papel) gr.envia('e', a); if (temG('entra')) Grupo.entra(a); else Bus.emit('companheiro', a, 'entrou'); },
    sai: a => { if (temG('sai')) Grupo.sai(a); }, loja: a => { depois(() => abreLoja(C0, a)); },
      tela: (a, n) => depois(() => { if (Reg.tela[a]) G.abre(a, n); }),
    dlg: a => { const e = C && C.ent, n = C && C.npc; depois(() => conversa(e || n, a)); }, cura: () => {
      const P = G.player; P.hp = P.hpMax; P.mana = P.manaMax; Bus.emit('curou', P, P.hpMax);
    },
    aviso: a => G.aviso(a), tema: a => G.snd && G.snd.tema && G.snd.tema(a === 'nada' ? null : a, 2), clima: a => typeof Clima !== 'undefined'
      && Clima.muda(a, 4),
    treme: a => G.treme(+(a || .5)), adia: () => { if (C) C.adiou = true; }, som: a => G.snd && G.snd.play && G.snd.play(a, {}), final: a => daFinal(a),
    hora: a => { G.time = +a; }, gesto: a => { if (C && C.ent && C.ent.anim) { C.ent.anim.acao = a; C.ent.gestoT = 0; C.ent.gesto = a; } },
    vai: a => depois(() => { const l = Atlas.lugar(G.world.seed, a); if (l) viaja(l); }),
  }];
  const cacheC = new Map(), cacheA = new Map();
  // 'feita:p02 e !noite e tem:pao*3' → função(G)
  const cond = (q, fn) => {
    if (!q) return () => true; if (typeof q === 'function') return q; if (!fn && cacheC.has(q)) return cacheC.get(q);
    const L = q.split(/\s+e\s+/).map(s => { const m = /^(!?)(@?\w+)(?::([\w.-]+))?(?:[*=](-?[\d.]+))?$/.exec(s.trim());
      if (!m) throw new Error('condição mal escrita: ' + s);
      const nao = !!m[1], n = m[4] !== undefined ? +m[4] : undefined, f = m[2][0] === '@' ? fn && fn[m[2].slice(1)] : CONDS[m[2]];
      if (!f) throw new Error('condição desconhecida: ' + s); return g => !!f(m[3] ?? g, n ?? 1) !== nao; });
    const r = g => L.every(f => f(g)); if (!fn) cacheC.set(q, r); return r;
  };
  // 'da:pao*2, flag:x, @minha' → função(G)
  const acao = (q, fn) => {
    if (!q) return () => {}; if (typeof q === 'function') return q; if (!fn && cacheA.has(q)) return cacheA.get(q);
    const L = q.split(',').map(s => { const m = /^(@?\w+)(?::([^*]+?))?(?:\*(-?[\d.]+))?$/.exec(s.trim()); if (!m) throw new Error('ação mal escrita: ' + s);
      const f = m[1][0] === '@' ? fn && fn[m[1].slice(1)] : ACOES[m[1]]; if (!f) throw new Error('ação desconhecida: ' + s);
      return g => f(m[2] ?? g, m[3] !== undefined ? +m[3] : undefined); });
    const r = g => { for (const f of L) f(g); }; if (!fn) cacheA.set(q, r); return r;
  };
  function daItem(k, n) {
    const P = G.player; let s = n; try { s = P.bag.add(k, n); } catch (e) { console.error('história: item ' + k, e); return; }
    if (s > 0) G.ents.solta(k, s, P.x, P.y + 1, P.z); if (s < n) Bus.emit('pegou', qualId(k), n - s);
  }
  function ganhaXp(n) { if (typeof RPG !== 'undefined' && RPG.xp) RPG.xp(n); else { G.player.xp += n; Bus.emit('xp', n); } }
  function mudaLaco(k, n) {
    if (!temG('laco')) S.laco[k] = clamp((S.laco[k] || 0) + n, 0, 100); else if (Grupo.ganha) Grupo.ganha(k, n);
    else Grupo.laco[k] = clamp((Grupo.laco[k] || 0) + n, 0, 100);
    Bus.emit('laco', k, n);
  }
  // cenas.js toca o final; o grupo vai esperar na guilda
  function daFinal(q, eco) {
    if (gr.papel && !eco) gr.envia('z', q);
    S.flags.final = q; G.flags.final = q;
    depois(() => { Bus.emit('final', q); if (temG('membros') && temG('sai')) for (const e of Grupo.membros.slice()) Grupo.sai(e.comp); });
  }
  function viaja(l) { const P = G.player; if (l.dim !== G.dim) G.vaiPara(l.dim, [l.x, (l.y ?? 80) + 2, l.z]); else { P.x = l.x; P.z = l.z; P.y = yDe(l) + 3; } }

  // ================= 2. roteiro: texto corrido → Reg.dialogo =================
  /* roteiro('chave', `
       lyra/surpreso: Ai! Eu estava... patrulhando esta moita.      fala: quem/expressão: texto   (quem: npc, jogador, pip, narrador ou @ = o interlocutor)
       > A moita está vencendo. | se flag:x | faz laco:lyra*2       escolha; o que vier recuado embaixo dela é a resposta, e depois tudo continua junto
         lyra/riso: Está. Me ajuda?
       > Tchau. -> fim                                              escolha que pula para um rótulo
       [noite] lyra: Está escuro, hein.                              fala que só existe se a condição valer
       = rotulo          ponto para onde pular        -> rotulo      pula           ? cond -> rotulo    pula se
       * da:pao*2, flag:x                                            ações silenciosas (ver ACOES)
     `, { funcoes })   cond @nome e ação @nome usam as funções do terceiro argumento */
  function roteiro(chave, fonte, fn) { return Reg.dialogo[chave] = compila(chave, fonte, fn); }
  function compila(chave, fonte, fn) {
    const nos = {}, erro = m => { throw new Error(`roteiro ${chave}: ${m}`); }; let nid = 0;
    const linhas = fonte.split('\n').filter(l => l.trim() && !l.trim().startsWith('//')).map(l => ({ r: /^ */.exec(l)[0].length, s: l.trim() })),
      b0 = Math.min(...linhas.map(l => l.r));
    for (const l of linhas) l.r = Math.round((l.r - b0) / 2);
    const ALVO = s => s === 'fim' ? null : s;
    let p = 0;
    const bloco = nivel => {                                                    // lê até sair do recuo
      const L = [];
      while (p < linhas.length && linhas[p].r >= nivel) {
        const { r, s } = linhas[p]; if (r > nivel) erro('recuo inesperado em "' + s + '"'); p++; let m;
        if ((m = /^= (\w+)$/.exec(s))) L.push({ k: 'rotulo', id: m[1] });
        else if ((m = /^-> (\w+)$/.exec(s))) L.push({ k: 'pula', a: ALVO(m[1]) });
        else if ((m = /^\? (.+?) -> (\w+)$/.exec(s))) L.push({ k: 'se', c: cond(m[1], fn), a: ALVO(m[2]) });
        else if (s.startsWith('* ')) L.push({ k: 'faz', f: acao(s.slice(2), fn) });
        else if (s.startsWith('> ')) {
          let q = s.slice(2), se = null, faz = null, vai;
          q = q.replace(/\s*\|\s*(se|faz)\s+([^|]+)/g, (_, t, v) => { if (t === 'se') se = cond(v.trim(), fn); else faz = acao(v.trim(), fn); return ''; });
          if ((m = /^(.*?)\s*->\s*(\w+)\s*$/.exec(q))) { q = m[1]; vai = ALVO(m[2]); }
          const dentro = p < linhas.length && linhas[p].r > nivel ? bloco(nivel + 1) : null, o = { t: q.trim(), se, faz, vai, dentro }, u = L[L.length - 1];
          if (u && u.k === 'opcoes') u.l.push(o); else L.push({ k: 'opcoes', l: [o] });
        } else if ((m = /^(?:\[([^\]]+)\] )?([\w@]+)(?:\/(\w+))?: (.+)$/.exec(s))) L.push({ k: 'fala', se: m[1] ? cond(m[1], fn) : null, quem: m[2],
          expr: m[3] || 'neutro', fala: m[4] });
        else erro('não entendi "' + s + '"');
      } return L;
    };
    // de trás para a frente: cada item já sabe para onde continua
    const emite = (L, fim) => {
      let vai = fim;
      for (let i = L.length - 1; i >= 0; i--) { const q = L[i], id = 'n' + nid++;
        if (q.k === 'pula') { vai = q.a; continue; } if (q.k === 'rotulo') { nos[q.id] = { vai }; vai = q.id; continue; }
        if (q.k === 'se') nos[id] = { ramo: [[q.c, q.a]], vai }; else if (q.k === 'faz') nos[id] = { faz: q.f, vai };
        else if (q.k === 'fala') nos[id] = { quem: q.quem, expr: q.expr, fala: q.fala, vai, ...(q.se ? { se: q.se } : {}) };
        else { const a = L[i - 1]; if (!a || a.k !== 'fala') erro('escolhas sem fala antes: ' + q.l[0].t); const cont = vai;
          const op = q.l.map(o => ({ t: o.t, se: o.se, faz: o.faz, vai: o.dentro ? emite(o.dentro, o.vai !== undefined ? o.vai : cont) : o.vai !== undefined
            ? o.vai : cont }));
          nos[id] = { quem: a.quem, expr: a.expr, fala: a.fala, vai: cont, opcoes: op, ...(a.se ? { se: a.se } : {}) }; i--; }
        vai = id; }
      return vai;
    };
    const L = bloco(0); if (p < linhas.length) erro('sobrou texto em "' + linhas[p].s + '"'); return { inicio: emite(L, null), nos, fonte: chave };
  }

  // ================= 3. conversa =================
  let C0 = null; const espera = [];                                             // C0: última conversa · espera: o que fazer quando a conversa fechar
  const depois = f => { if (C) espera.push(f); else f(); };
  const EXPR_PIP = { neutro: 'normal', riso: 'feliz', dor: 'triste', determinado: 'bravo' };
  const chaveDe = e => !e ? null : typeof e === 'string' ? e : e.npc || e.comp || (e.tipo === 'pip' ? 'pip' : null);
  // Acha no mundo a entidade de um personagem com nome
  function acha(k) {
    if (!k || !G) return null; if (k === 'pip') return temG('pip') || G.ents.list.find(e => e.tipo === 'pip') || null;
    for (const e of G.ents.list) if (!e.fora && !e.morto && (e.npc === k || e.comp === k)) return e; return null;
  }
  // Quem fala um nó: ficha para a tela
  function ficha(q) {
    if (q === 'jogador') return { quem: q, nome: nomeJ(), titulo: '', visual: G.player.visual || (typeof Personagem !== 'undefined' ? Personagem.padrao()
      : null), ent: null, voz: genero() === 'f' ? .62 : .42 };
    if (q === 'narrador' || !q) return { quem: 'narrador', nome: '', titulo: '', visual: null, ent: null, narrador: true, voz: .3 };
    if (q === '@' && C && C.ent && !chaveDe(C.ent)) {
      const e = C.ent; return { quem: 'povo', nome: e.nome || 'Habitante', titulo: e.titulo || '', visual: e.visual, ent: e, voz: e.voz ?? .5 };
    }
    if (q === '@') q = C && C.npc || 'narrador'; const d = Reg.npc[q] || { nome: q }, e = q === (C && C.npc) && C.ent || acha(q);
    const v = typeof d.visual === 'string' ? (typeof Personagem !== 'undefined' ? Personagem.prontos[d.visual] : null) : d.visual;
    return { quem: q, nome: texto(d.nome), titulo: texto(d.titulo || ''), visual: v || e && e.visual || null, ent: e, voz: d.voz ?? .5,
      narrador: !!d.narrador };
  }
  let foco = null;                                                              // objeto que a próxima conversa examina
  function conversa(quem, dlg, no) {
    if (!G || C || PL || !['jogo', 'cena'].includes(G.state)) return false; let ent = quem && typeof quem === 'object' ? quem : acha(quem), npc = chaveDe(quem);
    let D = typeof dlg === 'object' && dlg ? dlg : dlg ? Reg.dialogo[dlg] : null, chave = typeof dlg === 'string' ? dlg : null;
    if (!D && !dlg && H.povo) {
      const r = H.povo.escolhe(npc, ent); if (!r) return false; if (typeof r === 'string') { chave = r; D = Reg.dialogo[r]; } else D = r;
    }
    if (!D) { console.error('diálogo não existe: ' + dlg); return false; }
    C = C0 = { ent, npc, D, chave, no: null, volta: G.state, t: 0, foco }; foco = null; if (ent) { ent.conversando = true; ent.vx = ent.vz = 0; }
    G.falando = ent;
    G.vai('dialogo'); vaiNo(no || (typeof D.inicio === 'function' ? D.inicio(G) : D.inicio)); return true;
  }
  function vaiNo(id) {
    for (let i = 0; i < 80; i++) {
      if (id === null || id === undefined) return encerra(); const n = C.D.nos[id];
      if (!n) { console.error(`diálogo ${C.chave}: nó "${id}" não existe`); return encerra(); }
      if (n.se && !n.se(G)) { id = n.vai; continue; } if (n.faz) try { n.faz(G); } catch (e) { console.error('ação do diálogo ' + C.chave, e); } if (!C) return;
      if (n.ramo) { const r = n.ramo.find(([f]) => f(G)); id = r ? r[1] : n.vai; continue; } if (n.fala === undefined) { id = n.vai; continue; }
      C.no = n; C.id = id; C.t = 0; C.op = (typeof n.opcoes === 'function' ? n.opcoes(G) : n.opcoes || []).filter(o => !o.se || o.se(G)); return mostra();
    }
    console.error(`diálogo ${C.chave}: laço sem fala`); encerra();
  }
  function mostra() {
    const n = C.no, f = ficha(n.quem), t = texto(n.fala, C.D.vars); solta(C.fala); C.fala = f.ent; C.dur = .5 + t.length * .034;
    if (f.ent) {
      const e = f.ent;
      if (e.tipo === 'pip') { e.falando = true; e.expr = EXPR_PIP[n.expr] || n.expr || 'normal'; } else {
        const a = e.anim || (e.anim = { mov: 'parado' }); a.falando = true; a.expr = n.expr || 'neutro'; if (!e.gesto) { a.acao = 'fala'; a.k = 0; }
      }
    }
    const no = n, de = C, vale = () => C === de && C.no === no;
    C.d = { ...f, expr: n.expr || 'neutro', texto: t, opcoes: C.op.map(o => texto(o.t, C.D.vars)), com: C.ent, npc: C.npc, chave: C.chave, foco: C.foco,
      avanca: () => { if (vale() && !C.op.length) vaiNo(no.vai); }, escolhe: i => { if (vale() && C.op[i]) escolhe(i); } };
    if (!Bus.m.get('dialogo') || !Bus.m.get('dialogo').length) caixa(C.d); Bus.emit('dialogo', C.d); contaFala(n, f, t);
  }
  const solta = e => {
    if (!e) return;
    if (e.tipo === 'pip') { e.falando = false; e.expr = 'normal'; } else if (e.anim) {
      e.anim.falando = false; if (e.anim.acao === 'fala') e.anim.acao = undefined;
    }
  };
  function escolhe(i) {
    // o assunto muda sem fechar a caixa
    const o = C.op[i]; C.escolhi = i;
    if (o.dlg) {
      const D = Reg.dialogo[o.dlg]; if (!D) { console.error('diálogo não existe: ' + o.dlg); return encerra(); } C.D = D; C.chave = o.dlg;
      return vaiNo(typeof D.inicio === 'function' ? D.inicio(G) : D.inicio);
    }
    if (o.faz) try { o.faz(G); } catch (e) { console.error('escolha ' + C.chave, e); } if (C) vaiNo(o.vai === undefined ? C.no.vai : o.vai);
  }
  function encerra() {
    const c = C; if (!c) return; C = null; G.falando = null; solta(c.fala); if (c.gid && gr.papel) gr.fala(c.gid, 0);
    if (c.ent) { c.ent.conversando = false; if (c.ent.anim) { c.ent.anim.expr = undefined; c.ent.anim.acao = undefined; } c.ent.gesto = null; }
    caixa(null); Bus.emit('dialogo', null); if (G.state === 'dialogo') { if (c.volta === 'cena') G.vai('cena'); else G.joga(); }
    if (c.chave) S.visto['d:' + c.chave] = (S.visto['d:' + c.chave] || 0) + 1;
    if (!c.adiou) Bus.emit('falou', c.npc || c.ent && c.ent.papel || null, c.ent, c.chave);
    for (const f of espera.splice(0)) try { f(); } catch (e) { console.error('depois da conversa', e); } mapaSinais.clear();
  }
  function abreLoja(c, tipo) { const e = c && c.ent, d = c && c.npc && Reg.npc[c.npc], t = typeof tipo === 'string' && tipo || d && d.loja || e && e.loja
    || 'geral', reino = d && d.reino || e && e.reino || 'solaria';
    if (Reg.tela.loja) G.abre('loja', { tipo: t, reino, npc: c && c.npc, nome: d ? d.nome : e && e.nome, visual: e && e.visual, ent: e });
    else G.aviso('A loja ainda está arrumando as prateleiras'); }
  // Caixa de reserva: só aparece se nenhuma tela escuta 'dialogo'
  let cx = null;
  function caixa(d) {
    if (typeof document === 'undefined') return; if (!d) { if (cx) cx.hidden = true; return; }
    if (!cx) {
      cx = document.createElement('div'); cx.className = 'painel';
      cx.style.cssText = 'position:fixed;left:50%;bottom:4vh;transform:translateX(-50%);width:min(860px,94vw);padding:20px 34px;z-index:40;pointer-events:auto;font-size:19px';
      document.body.appendChild(cx);
    }
    cx.hidden = false; cx.textContent = '';
    const el = (t, s, c) => { const q = document.createElement(t); q.textContent = s; if (c) q.className = c; cx.appendChild(q); return q; };
    if (d.nome) { const b = el('b', d.nome); b.style.color = 'var(--ouro)'; if (d.titulo) b.textContent += ' · ' + d.titulo; } el('p', d.texto);
    d.opcoes.forEach((o, i) => { const b = el('button', (i + 1) + '. ' + o, 'botao peq'); b.style.margin = '8px 8px 0 0'; b.onclick = () => d.escolhe(i); });
  }

  // ================= 4. missões =================
  const estado = k => S.m[k] ? S.m[k].e : 'nova', def = k => Reg.missao[k];
  let vivas = [];                                                               // chaves ativas ou prontas, na ordem em que foram aceitas
  const recontaVivas = () => { vivas = Object.keys(S.m).filter(k => S.m[k].e !== 'feita' && def(k)); mapaSinais.clear(); rast = null; };
  function podeAceitar(k) {
    const d = def(k); return !!d && estado(k) === 'nova' && (d.req || []).every(r => estado(r) === 'feita') && (!d.se || !!cond(d.se)(G));
  }
  function aceita(k, dados) {                                                   // dados: campos a guardar na missão (por exemplo pos)
    const d = def(k); if (!d) { console.error('missão não existe: ' + k); return false; } if (estado(k) !== 'nova') return false;
    if (visita()) { gr.envia('a', k, d.contrato || 0, dados || 0); return true; }
    nasceMissao(k, d, { e: 'ativa', i: 0, n: 0, ...dados }); return true;
  }
  function nasceMissao(k, d, m) {
    S.m[k] = m; ouveMissao(d); const r = S.rastro && estado(S.rastro) !== 'feita' && def(S.rastro);
    if (!r || d.tipo === 'principal' && (r.tipo !== 'principal' || (d.nivel || 1) < (r.nivel || 1))) S.rastro = k; recontaVivas();
    Bus.emit('missao', k, 'ativa'); comecaPasso(k);
  }
  const passoDe = k => { const m = S.m[k], d = def(k); return m && d && m.e === 'ativa' ? d.passos[m.i] : null; };
  function comecaPasso(k) {
    const p = passoDe(k); if (!p) return; limpaCorpo(k); if (p.cena && p.ja && p.ja(G, S.m[k], p)) return visita() ? undefined : proximo(k);
    if (p.entra) try { p.entra(G, S.m[k]); } catch (e) { console.error('passo de ' + k, e); }
    if (p.cena) {
      // em grupo cada um vê a cena, mesmo que outro já tenha passado dela
      if (auto()) agenda(p.cena, p.npc || null, p.atraso ?? 1.2, () => passoDe(k) === p || !!gr.papel); else depois(() => { if (passoDe(k) === p) avanca(k, 1); });
    }
    confere(k);
  }
  // Passos medidos por estado (ter itens, estar no lugar) em vez de evento
  function confere(k) {
    const p = passoDe(k); if (!p || !G || !G.player) return; const m = S.m[k];
    if (visita()) { if (p.ja && !p.cena && PRESENCA.test(p.ev) && p.ja(G, m, p)) pede(k); return; }
    if (p.leva && falta(p)) return recua(k);
    if (p.conta) {
      const n = Math.min(p.item ? total(p.item) : p.conta(G, m), p.n || 1); if (n !== m.n) { m.n = n; rast = null; if (n < (p.n || 1)) Bus.emit('missao', k, 'passo'); }
      if (n >= (p.n || 1)) return proximo(k);
    }
    else if (p.ja && p.ja(G, m, p)) proximo(k);
  }
  // Itens que o passo consome. Quem os gastou antes da hora volta ao passo de juntar, em vez de ficar preso
  const falta = p => (p.leva || []).find(([i, n]) => total(i) < n);
  function recua(k) {
    const m = S.m[k], L = def(k).passos; let i = m.i - 1; while (i >= 0 && !L[i].conta) i--; if (i < 0) return;
    const f = falta(L[m.i]), q = thing(qualId(f[0]));
    limpaCorpo(k); m.i = i; m.n = 0; rast = null; mapaSinais.clear();
    G.aviso(`Ficou faltando ${(q && q.name || f[0]).toLowerCase()} para "${texto(def(k).nome)}"`); Bus.emit('missao', k, 'passo'); comecaPasso(k);
  }
  function avanca(k, n, id) {
    const m = S.m[k], p = passoDe(k); if (!p) return; if (visita()) { gr.envia('v', k, m.i, n, id || 0); return; } m.n += n; rast = null; if (m.n >= (p.n || 1)) proximo(k); else Bus.emit('missao', k, 'passo');
  }
  function proximo(k) {
    const m = S.m[k], d = def(k), p = d.passos[m.i]; if (p.sai) try { p.sai(G, m); } catch (e) { console.error('fim de passo de ' + k, e); }
    if (!S.m[k] || S.m[k] !== m || m.e !== 'ativa') return; limpaCorpo(k); m.i++; m.n = 0; rast = null; mapaSinais.clear();
    if (m.i >= d.passos.length) {
      if (d.entrega) { m.e = 'pronta'; Bus.emit('missao', k, 'pronta'); } else conclui(k);
    } else { Bus.emit('missao', k, 'passo'); comecaPasso(k); }
  }
  function conclui(k) {
    const m = S.m[k]; if (!m || m.e === 'feita') return; if (visita()) { gr.envia('k', k); return; }
    if (gr.papel) { gr.env[k] = cifra(m); publica(); gr.envia('f', k); } fechaMissao(k);
  }
  function fechaMissao(k) {
    const m = S.m[k], d = def(k); if (!m || !d || m.e === 'feita') return; limpaCorpo(k); m.e = 'feita'; m.n = 0; m.dia = G.dias || 0;
    if (S.rastro === k) S.rastro = null; const q = d.premio || {};
    if (q.moedas) { G.player.moedas += q.moedas; } for (const [i, n] of q.itens || []) daItem(i, n || 1);
    if (q.faz && !(visita() && d.contrato)) try { typeof q.faz === 'string' ? acao(q.faz)(G) : q.faz(G); } catch (e) { console.error('prêmio de ' + k, e); }
    recontaVivas(); Bus.emit('mochila'); Bus.emit('missao', k, 'feita'); if (q.xp) ganhaXp(q.xp);
    if (d.contrato) { delete S.contratos[k]; delete S.m[k]; delete Reg.missao[k]; } encadeia();
    if (!S.rastro) S.rastro = vivas.filter(x => def(x).tipo === 'principal').sort((a, b) => (def(a).nivel || 1) - (def(b).nivel || 1))[0] || vivas[0] || null;
  }
  function encadeia() { if (visita()) return; for (const k in Reg.missao) if (Reg.missao[k].auto && podeAceitar(k)) aceita(k); }       // a campanha anda sozinha
  // Eventos do Bus: um ouvinte por nome, criado quando alguma missão precisa
  const ouvidos = new Set();
  const ouve = ev => { if (!ev || ouvidos.has(ev)) return; ouvidos.add(ev); Bus.on(ev, (...a) => evento(ev, a)); };
  const ouveMissao = d => { for (const p of d.passos) for (const e of [].concat(p.ev || [])) ouve(e); };
  function evento(ev, a) {
    if (!G || !vivas.length) return; if (gr.papel && ev === 'morreu' && a[0] && a[0].remoto) return;      // em grupo, quem conta a queda é o jogo de quem fez o bicho nascer
    for (const k of vivas.slice()) { const p = passoDe(k); let id = 0; if (!p || !p.ev || (p.ev !== ev && !(Array.isArray(p.ev) && p.ev.includes(ev)))) continue;
      let r = true;
      try { if (p.testa) r = p.testa(G, ...a); } catch (e) { console.error('teste do passo de ' + k, e); r = false; } 
      if (r && p.leva && !visita()) { if (falta(p)) { recua(k); continue; } cobra(p.leva); }
      // gente diferente a cada vez
      if (r && p.papel) { id = a[1] && (a[1].idHist || 'e' + a[1].id); const q = S.m[k].quem || (S.m[k].quem = {}); if (q[id]) continue; q[id] = 1; }
      if (r) avanca(k, r === true ? 1 : +r, id); }
  }

  // ================= 5. lugares e alvos =================
  const memoY = new Map();
  function yDe(l) {
    if (l.y !== undefined) return l.y; const o = G.world && G.dim === l.dim && G.world.obras.get(l.key); if (o) return o.y; const k = G.world.seed + l.key;
    if (memoY.has(k)) return memoY.get(k); if (G.dim !== l.dim || !G.world.gen) return 76; const y = G.world.gen.altura(l.x, l.z); memoY.set(k, y); return y;
  }
  const lugar = k => Atlas.lugar(G.world.seed, k);
  const noLugar = (k, x = 0, y = 1, z = 0, r) => () => {
    const l = lugar(k); return l && { x: l.x + x + .5, y: yDe(l) + y, z: l.z + z + .5, dim: l.dim, r: r ?? 6, lugar: k };
  };
  // Marca de uma obra já carregada (senão, o centro do lugar). filtro: função(marca, xLocal, zLocal)
  function marcaDe(k, t, filtro) {
    const o = G.world.obras.get(k); if (!o) return null; let b = null, bd = 1e9;
    for (const m of o.marcas) if (m.t === t) {
      const v = filtro ? filtro(m, m.x - o.x, m.z - o.z) : 1; if (v === false || v === null) continue; const d = v === true ? 0 : +v;
      if (d < bd) { bd = d; b = m; }
    }
    return b;
  }
  const naMarca = (k, t, filtro, r) => () => {
    const l = lugar(k); if (!l) return null; const m = l.dim === G.dim && marcaDe(k, t, filtro);
    return m ? { x: m.x, y: m.y, z: m.z, dim: l.dim, r: r ?? 3, lugar: k, marca: m } : { x: l.x, y: yDe(l) + 1, z: l.z, dim: l.dim, r: r ?? 3,
      lugar: k, longe: true };
  };
  const perto = (x, z) => (m, a, b) => Math.hypot(a - x, b - z);                // filtro: a marca mais próxima de um ponto local
  // Onde está um personagem com nome: no mundo, no posto dele, ou null
  function onde(k) {
    const e = acha(k); if (e) return { x: e.x, y: e.y, z: e.z, dim: G.dim, r: 3, ent: e }; if (!H.povo) return null; const p = H.povo.posto(k);
    return p && { ...p, r: 3 };
  }
  const doNpc = k => () => onde(k);
  const PORTAO = { 1: 'portao_abismo', 2: 'portao_astral', 3: 'cidadela_umbral' }, SAIDA = { 1: 'chegada_abismo', 2: 'chegada_astral', 3: 'chegada_eco' };
  const IDA = { 1: 'Entre no Portão do Abismo', 2: 'Atravesse o Portão Astral', 3: 'Atravesse o portal da Cidadela Umbral' };
  const VOLTA = { 1: 'Volte a Auren pelo portal do Abismo', 2: 'Volte a Auren pelo portal do Cais das Estrelas',
    3: 'Volte a Auren pelo portal da Última Estação' };
  // Todo alvo diz em que mundo está (sem dizer, é Auren)
  const alvoDe = k => {
    const p = passoDe(k); let a = null;
    if (p) {
      try { a = p.alvo ? p.alvo(G, S.m[k]) : null; } catch (e) { a = null; }
    } else if (S.m[k] && S.m[k].e === 'pronta') a = H.povo ? H.povo.guildaPerto() : null;
    return a && a.dim === undefined ? { ...a, dim: 0 } : a;
  };
  function rota(a) {                                                            // alvo em outro mundo → o portal que leva até lá, com o texto do caminho
    if (!a || a.dim === G.dim) return a; if (G.dim > 3) return null; const k = G.dim === 0 ? PORTAO[a.dim] : SAIDA[G.dim]; if (!k) return null;
    const p = naMarca(k, 'portal')(); return p && { ...p, portal: true, guia: G.dim === 0 ? IDA[a.dim] : VOLTA[G.dim] };
  }
  let rast = null, rastT = -9;
  function rastreada() {
    if (!G || !S.rastro || !S.m[S.rastro] || !def(S.rastro)) return null; if (rast && G.t - rastT < .4) return rast; rastT = G.t;
    const k = S.rastro, d = def(k), m = S.m[k], p = passoDe(k);
    const al = rota(alvoDe(k)), t = p ? texto(p.t, m) : 'Volte à guilda e receba', g = al && al.guia;
    return rast = { chave: k, nome: texto(d.nome), tipo: d.tipo, texto: g || t, passo: t, n: p && !g ? m.n : 1, de: p && !g ? p.n || 1 : 1, alvo: al };
  }
  const dist = a => { const P = G.player; return a && a.dim === G.dim ? Math.hypot(a.x - P.x, (a.y - P.y) * .6, a.z - P.z) : 1e9; };

  // ================= 6. coisas da missão no mundo: pontos de uso, inimigos e escoltas =================
  const corpo = {}; let pontos = [];                                            // corpo[k] = { bichos, escolta, t }: só na memória
  const soltos = [];                                                            // quem já foi entregue e só espera o jogador se afastar
  function limpaCorpo(k) {
    const e = corpo[k] && corpo[k].escolta;
    if (e) {
      e.escolta = null; e.vx = e.vz = 0; e.casa = [e.x, e.y, e.z]; if (e.anim) { e.anim.mov = 'parado'; e.anim.vel = 0; }
      if (!H.povo || !H.povo.vivos.has(e.idHist)) soltos.push({ e, t: 0 });
    }
    if (corpo[k] && corpo[k].coisa) corpo[k].coisa.fora = true; delete corpo[k];
  }
  function cuidaSoltos(dt) {
    for (let i = soltos.length - 1; i >= 0; i--) {
      const q = soltos[i]; if (q.e.fora || q.e.escolta) { soltos.splice(i, 1); continue; }
      if ((q.t += dt) > 6 && Math.hypot(q.e.x - G.player.x, q.e.z - G.player.z) > 30) q.e.fora = true;
    }
  }
  // Chão firme com espaço para uma pessoa perto de (x,y,z); null se não carregou ou não há
  function chao(x, y, z, alt = 10) {
    const W = G.world, X = Math.floor(x), Z = Math.floor(z), Y = Math.floor(y); if (W.get(X, Y, Z) < 0) return null;
    for (let i = 0; i <= alt * 2; i++) {
      const q = Y + (i & 1 ? 1 : -1) * ((i + 1) >> 1), b = W.get(X, q - 1, Z);
      if (b > 0 && SOLID[b] && !LIQ[b] && !FOFO[b] && !W.hit(x, q + .02, z, .3, 1.8) && !(LIQ[W.get(X, q, Z)] > 0)) return q + .02;
    }
    return null;
  }
  function espalha(x, y, z, r, i = 0) {
    for (let t = 0; t < 14; t++) {
      const a = (i * 2.4 + t * 1.7 + G.t) % 6.283, R = r * (.35 + .65 * ((t * .37 + i * .21) % 1)), px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R,
        py = chao(px, y, pz);
      if (py !== null) return [px, py, pz];
    }
    return null;
  }
  function cuidaBichos(k, p, al, dt) {
    if (!lidera(k)) return;
    const q = p.cria, c = corpo[k] || (corpo[k] = {}); c.t = (c.t ?? 0) - dt;
    c.bichos = gr.papel ? G.ents.list.filter(e => e.missao === k && !e.morto && !e.fora && e.tipo !== 'hist_coisa' && e.time !== 'aliado')
      : (c.bichos || []).filter(e => !e.morto && !e.fora);
    const falta = Math.min(q.max || 6, (p.n || 1) - S.m[k].n) - c.bichos.length;
    if (falta <= 0 || c.t > 0 || dist(al) > (q.raio || 38) || (q.noite && !noite())) return; let n = 0;
    for (let i = 0; i < falta; i++) { const b = [].concat(q.bicho); const pos = espalha(al.x, al.y, al.z, q.r || 9, i + c.bichos.length),
      t = b[(i + S.m[k].n) % b.length]; if (!pos || !Reg.bicho[t]) continue;
      const nivel = clamp(def(k).nivel || 1, 1, G.player.nivel + 2), o = { missao: k, ...(q.o || {}) }, e = typeof IA !== 'undefined' && IA.nasce
        ? IA.nasce(t, ...pos, 1, { nivel, ...o })[0] : G.ents.cria(t, ...pos, o);
      if (e) { c.bichos.push(e); n++; if (typeof Fx !== 'undefined') Fx.solta('portal', pos[0], pos[1] + .8, pos[2], { esc: .8 }); } }
    c.t = n ? 9 : 1.5;
  }
  function cuidaEscolta(k, p) {
    const c = corpo[k] || (corpo[k] = {}), guia = !lidera(k) && (gr.pos[k] || {}), P = guia || G.player; let e = c.escolta; if (e && !e.fora && !e.morto) return;
    if (guia && !(guia.t > relogio() - 2500 && Math.hypot(guia.x - G.player.x, guia.z - G.player.z) < 90)) return;      // outro cuida: aqui ela só aparece perto de onde ele a levou
    if (e && e.morto && !c.avisou) { c.avisou = true; c.volta = G.t + 5; G.aviso(`${e.nome} precisa de um minuto para respirar`); }
    if (c.volta && G.t < c.volta) return; c.volta = 0; c.avisou = false; const pos = espalha(P.x, P.y, P.z, 4);
    if (!pos || typeof Personagem === 'undefined') return; const o = p.escolta, d = o.npc && Reg.npc[o.npc];
    if (o.npc) { const j = acha(o.npc); if (j) { c.escolta = j; j.escolta = k; j.anda = null; return; } }
    e = c.escolta = G.ents.cria('humano', ...pos, { visual: d ? H.povo.visual(o.npc) : Personagem.sorteia(rngOf(strSeed(k + (o.nome || ''))),
      { reino: o.reino, papel: o.papel, genero: o.genero }), npc: o.npc, nome: o.nome || d && d.nome, papel: o.papel || 'mercador', reino: o.reino,
      time: 'aliado', escolta: k, hpMax: 160 + G.player.nivel * 20, anim: { mov: 'parado', vel: 0, fase: 0 } });
  }
  // No meio do caminho de uma escolta, alguém aparece
  function embosca(k, p, al) {
    const c = corpo[k], P = G.player, d = dist(al); if (!c || !c.escolta || c.emb || !lidera(k)) return; if (c.d0 === undefined) c.d0 = d;
    if (d > c.d0 * .6 || d < 30) return; c.emb = 1; G.aviso('Emboscada!', 'ruim');
    for (let i = 0; i < p.emboscada.n; i++) {
      const q = espalha(P.x, P.y, P.z, 11, i), b = [].concat(p.emboscada.bicho);
      if (q && Reg.bicho[b[i % b.length]]) {
        const t = b[i % b.length]; if (typeof IA !== 'undefined' && IA.nasce) IA.nasce(t, ...q, 1, { missao: k, alvo: P });
        else G.ents.cria(t, ...q, { missao: k });
      }
    }
  }
  // Um passo de escolta termina com os dois perto do alvo
  const juntos = (k, al, r) => {
    const e = corpo[k] && corpo[k].escolta; return dist(al) < r && !!e && !e.morto && Math.hypot(e.x - al.x, e.z - al.z) < r + 8;
  };
  const PAPO_ESTRADA = ['Bonito aqui. Dá até vontade de não morrer.', 'Se ouvir um barulho, fui eu. Se ouvir dois, corre.',
    'Falta muito? Estou só perguntando. De novo.', 'Você tem cara de quem conhece o caminho. Você conhece o caminho, né?',
    'Na volta eu pago o lanche. Na ida também seria simpático.'];
  function moveEscolta(dt) {
    const P = G.player;
    for (const k in corpo) { const e = corpo[k].escolta, q = passoDe(k); if (e && (!q || !q.escolta)) { limpaCorpo(k); continue;
      } if (e && !e.morto && !lidera(k)) { segueGuia(k, e, dt); continue; } if (!e || e.morto || e.conversando || G.state !== 'jogo') continue; const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), a = e.anim;
      if (d > 34 || Math.abs(P.y - e.y) > 14) { const q = espalha(P.x, P.y, P.z, 4); if (q) [e.x, e.y, e.z] = q; } const v = d > 9 ? 6.6 : d > 3.4 ? 4.4 : 0;
      if (v) G.ents.anda(e, dx, dz, v, dt); else G.ents.para(e, dt);
      G.ents.fisica(e, dt); a.vel = Math.hypot(e.vx, e.vz); a.mov = a.vel > 5 ? 'corre' : a.vel > .4 ? 'anda' : 'parado'; a.fase = e.andou;
      const c = corpo[k], p = passoDe(k), L = p && p.escolta && p.escolta.papos || PAPO_ESTRADA;
      if (d < 13 && H.povo && (c.tPapo = (c.tPapo ?? 4) - dt) < 0 && !e.falandoB) {
        const m = S.m[k], i = m.papo = (m.papo ?? -1) + 1; if (L[i]) H.povo.balao(e, L[i]); c.tPapo = 11;
      }
      }
  }
  let mapaSinais = new Map(), tPonto = 0;
  function cuidaPassos(dt) {
    pontos = [];
    for (const k of vivas.slice()) { const p = passoDe(k); if (!p) continue; confere(k); if (passoDe(k) !== p) continue;
      if (!p.usa && !p.cria && !p.escolta && !p.raio && !p.monta) continue; const al = alvoDe(k); if (p.escolta && (!al || al.dim === G.dim)) cuidaEscolta(k,
      p); if (!al || al.dim !== G.dim) continue;
      if (p.monta && dist(al) < 56 && G.world.chunk(Math.floor(al.x), Math.floor(al.z))) try { const m = S.m[k], tinha = m.poca; p.monta(G, al, m); if (visita() && !tinha && m.poca) gr.envia('b', k, m.i, { poca: m.poca, lugar: m.lugar }); } catch (e) {
        console.error('lugar de ' + k, e); }
      if (p.raio && (p.escolta ? juntos(k, al, p.raio) : dist(al) < p.raio)) { if (visita()) pede(k); else avanca(k, 1); continue; } if (p.emboscada) embosca(k, p, al);
      if (p.cria) cuidaBichos(k, p, al, dt);
      if (p.usa && !al.longe && dist(al) < 60 && (!p.usa.se || cond(p.usa.se)(G))) {
        pontos.push({ k, p, x: al.x, y: al.y, z: al.z, rotulo: p.usa.rotulo || 'Examinar', nome: texto(p.usa.nome || '') });
        if (p.usa.coisa) poeCoisa(k, p.usa.coisa, al);
      }
      }
  }
  // Um objeto de verdade no lugar do ponto: gira e brilha até ser pego
  function poeCoisa(k, item, a) {
    const c = corpo[k] || (corpo[k] = {}); if (c.coisa && !c.coisa.fora) return;
    if (Reg.bicho.hist_coisa) c.coisa = G.ents.cria('hist_coisa', a.x, a.y, a.z, { coisa: qualId(item), missao: k });
  }
  function usaPonto(q) {
    const u = q.p.usa;
    if (u.dialogo) { foco = { x: q.x, y: q.y, z: q.z }; conversa(null, u.dialogo); foco = null; } else if (passoDe(q.k) === q.p) {
      if (typeof Fx !== 'undefined') Fx.solta('luz', q.x, q.y + .6, q.z); G.player.anim && (G.player.anim.acao = 'pega'); Bus.emit('usou', q.k, q.p);
    }
  }
  // ================= 6b. campanha em grupo =================
  /* Numa sala, a campanha é uma só: a do dono do mundo. O jogo dele é quem anda com as missões; o das visitas mostra o mesmo estado e avisa o que aconteceu lá
     (falou com alguém, derrubou um bicho, chegou a um lugar, juntou um item). Cada um recebe a própria recompensa, e as missões de casa de quem visita ficam paradas.
     Recados ('c', tipo, ...) · do dono: m missão · x missão que saiu · f concluída, com prêmio · F todas as marcas · l quem cuida dos bichos e da escolta · u carimbos da guilda · t entregue itens
     das visitas: a aceitar · v avançar · k receber · i o que tenho na mochila · b lugar preparado · de qualquer um: g marca · p presente · e companheiro · q guardião vencido · s selo devolvido · z final */
  const gr = { papel: '', envia() {}, fala() {}, env: {}, f0: {}, gui: 0, moch: new Map(), minha: '', lid: {}, pos: {}, pedi: {}, larguei: new Set(), t: 0, tL: 0, nG: 0 };
  let PL = null;                                                                // conversa de um amigo que estou acompanhando: { c, gid, nome, d, t }
  const visita = () => gr.papel === 'visita', relogio = () => performance.now(), PRESENCA = /^(chegou|dimensao|perto)$/, eu = () => Juntos.Rede.eu;
  const lidera = k => !gr.papel || (gr.lid[k] ? gr.lid[k] === eu() : !visita());
  const comAmigo = k => !!gr.papel && !!G && G.ents.list.some(e => e.remoto && e.comp === k && !e.fora);
  const paraTodos = (...m) => { if (gr.papel) gr.envia('p', ...m); };
  // Itens somados de todo mundo na sala
  const total = i => { let n = conta(i); if (gr.papel === 'dono') for (const o of gr.moch.values()) n += o[i] || 0; return n; };
  // Tira os itens da missão: primeiro de quem entregou, depois do dono, depois dos outros
  function cobra(L, quem) {
    for (const [i, n] of L) {
      let r = n; const daqui = () => { const q = Math.min(r, conta(i)); if (q > 0) { G.player.bag.take(i, q); r -= q; } }, de = c => { const o = gr.moch.get(c), q = o ? Math.min(r, o[i] || 0) : 0;
        if (q > 0) { o[i] -= q; r -= q; gr.envia('t', c, i, q); } };
      if (quem) de(quem); daqui(); if (r > 0 && gr.papel === 'dono') for (const c of gr.moch.keys()) de(c);
    }
  }
  // Passo que termina por estar num lugar: a visita pede ao dono, sem repetir a cada instante
  function pede(k) { const m = S.m[k], id = k + ':' + m.i; if (gr.pedi[id] > relogio()) return; gr.pedi[id] = relogio() + 2500; gr.envia('v', k, m.i, 1, 0); }

  // ----- o que chega é dado de outra pessoa: só chaves conhecidas, números e textos sem marcação -----
  const chaveM = k => typeof k === 'string' && /^[a-z0-9_]{1,40}$/i.test(k) && !(k in Object.prototype);
  const simples = (v, f = 0) => typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean' || v === null ? true : typeof v === 'string' ? /^[\w:.,\- ]{0,60}$/.test(v)
    : typeof v === 'object' && f < 3 && Object.keys(v).length < 40 && Object.keys(v).every(k => /^[\w:.,\- ]{1,60}$/.test(k) && !(k in Object.prototype) && simples(v[k], f + 1));
  function limpaM(o) {
    if (!o || typeof o !== 'object' || !['ativa', 'pronta', 'feita'].includes(o.e)) return null; const m = { e: o.e, i: clamp(o.i | 0, 0, 60), n: clamp(o.n | 0, 0, 9999) };
    for (const k of Object.keys(o).slice(0, 12)) if (!(k in m) && chaveM(k) && simples(o[k])) m[k] = o[k]; return m;
  }
  const TIPOS_C = ['caca', 'coleta', 'entrega', 'explorar', 'escolta'];
  // Contrato de guilda descrito por outra pessoa: monta para ver se fecha. true = existe aqui
  function poeContrato(k, q) {
    if (!/^g_[a-z]+_\d+_\d$/.test(k) || !q || typeof q !== 'object' || !TIPOS_C.includes(q.tipo) || !REINOS[q.reino] || !simples(q) || !H.fazContrato) return false;
    const o = { ...q, sem: Math.abs(q.sem | 0), nivel: clamp(q.nivel | 0, 1, 99) }; try { H.fazContrato(k, o); } catch (e) { delete Reg.missao[k]; return false; } return true;
  }
  const limpaF = o => { const f = {}; for (const k of Object.keys(o || {}).slice(0, 300)) if (chaveM(k) && typeof o[k] !== 'object' && simples(o[k])) f[k] = o[k]; return f; };
  const cifra = m => JSON.stringify({ ...m, papo: undefined });
  // Retrato da campanha para quem está entrando, e a conferência dele do outro lado
  const foto = () => { const v = {}, d = '_' + (G.dias || 0) + '_'; for (const k in S.visto) if (k.startsWith('q:') && k.includes(d)) v[k] = 1; return { m: JSON.parse(JSON.stringify(S.m)), flags: { ...S.flags }, contratos: S.contratos, guilda: S.guilda, rastro: S.rastro, visto: v }; };
  function limpa(o) {
    const r = { m: {}, flags: limpaF(o && o.flags), contratos: {}, guilda: clamp((o && o.guilda) | 0, 0, 1e5), rastro: null, visto: {} }; if (!o) return r;
    for (const k in o.contratos || {}) if (poeContrato(k, o.contratos[k])) r.contratos[k] = Reg.missao[k].contrato; for (const k in o.m || {}) { const m = chaveM(k) && (def(k) || r.contratos[k]) && limpaM(o.m[k]); if (m) r.m[k] = m; }
    for (const k in o.visto || {}) if (/^q:g_[a-z]+_\d+_\d$/.test(k)) r.visto[k] = 1; if (chaveM(o.rastro) && r.m[o.rastro]) r.rastro = o.rastro; return r;
  }

  // ----- contar o que mudou -----
  function publica() {
    if (!gr.papel) return; for (const k in S.flags) if (S.flags[k] !== gr.f0[k]) { gr.f0[k] = S.flags[k]; if (k !== 'final') gr.envia('g', k, S.flags[k]); } for (const k in gr.f0) if (!(k in S.flags)) { delete gr.f0[k]; gr.envia('g', k, null); }
    if (visita()) return; for (const k in S.m) { const s = cifra(S.m[k]); if (gr.env[k] !== s) { gr.env[k] = s; gr.envia('m', k, JSON.parse(s), S.contratos[k] || 0); } }
    for (const k in gr.env) if (!S.m[k]) { delete gr.env[k]; gr.envia('x', k); } if (S.guilda !== gr.gui) { gr.gui = S.guilda; gr.envia('u', S.guilda); }
  }
  function publicaMochila() {
    const o = {}; for (const k of vivas) { const p = passoDe(k); if (!p) continue; for (const i of [p.item, ...(p.leva || []).map(q => q[0])]) if (i && o[i] === undefined) { const n = conta(i); if (n) o[i] = n; } }
    const s = JSON.stringify(o); if (s !== gr.minha) { gr.minha = s; gr.envia('i', o); }
  }
  // Quem faz nascer os bichos e leva a escolta: alguém que esteja lá. O posto só troca quando quem o tem se afasta
  function escolheLider() {
    const L = [{ c: eu(), dim: G.dim, x: G.player.x, z: G.player.z }]; for (const a of Juntos.gente.values()) if (!a.foi && !a.ausente && a.p) L.push({ c: a.c, dim: a.p.dim, x: a.p.x, z: a.p.z });
    for (const k of vivas) {
      const p = passoDe(k); if (!p || !p.cria && !p.escolta) { if (gr.lid[k]) delete gr.lid[k]; continue; } const al = alvoDe(k), era = gr.lid[k] || eu();
      const d = q => al && q.dim === al.dim ? Math.hypot(q.x - al.x, q.z - al.z) : al ? 1e9 : 0, V = L.map(q => [d(q), q.c]).sort((a, b) => a[0] - b[0]), at = V.find(q => q[1] === era);
      const novo = !at || V[0][0] < at[0] - 45 ? V[0][1] : era; if (gr.lid[k] !== novo) { gr.lid[k] = novo; gr.envia('l', k, novo); }
    }
  }
  function passoGrupo(dt) {
    if (!gr.papel || !G.ready) return; if ((gr.t -= dt) > 0) return; gr.t = .2;
    if (visita()) publicaMochila(); else { if ((gr.tL -= .2) <= 0) { gr.tL = .8; escolheLider(); } if (G.state !== 'jogo' && G.state !== 'titulo' && !C) for (const k of vivas.slice()) confere(k); } publica();
  }
  // Alguém chegou ou perdeu um pedaço: conta tudo de novo
  function repete() { if (gr.papel !== 'dono') return; gr.env = {}; gr.gui = -1; gr.envia('F', { ...S.flags }); publica(); for (const k in gr.lid) gr.envia('l', k, gr.lid[k]); }

  // ----- receber -----
  // Missão como está no jogo do dono: aqui muda só o que é diferente, com os mesmos avisos de sempre
  function espelha(k, o, q) {
    if (!chaveM(k)) return; const n = limpaM(o); if (!n) return; if (q && !S.contratos[k] && !poeContrato(k, q)) return; const d = def(k), m = S.m[k]; if (!d) return; if (q) S.contratos[k] = d.contrato;
    if (!m) { if (n.e === 'ativa') nasceMissao(k, d, n); else { S.m[k] = n; ouveMissao(d); recontaVivas(); if (n.e === 'pronta') Bus.emit('missao', k, 'pronta'); } return; }
    if (n.e === 'feita') { if (m.e !== 'feita') fechaMissao(k); return; } if (m.e === 'feita') { S.m[k] = n; recontaVivas(); comecaPasso(k); return; }
    const passo = m.i !== n.i || m.e !== n.e, conta_ = m.n !== n.n; n.papo = passo ? undefined : m.papo; if (passo) limpaCorpo(k); S.m[k] = n; if (!passo && !conta_) return; rast = null; mapaSinais.clear();
    if (n.e === 'pronta') { recontaVivas(); Bus.emit('missao', k, 'pronta'); } else { Bus.emit('missao', k, 'passo'); if (passo) comecaPasso(k); }
  }
  const DONO = {
    m(a, m) { espelha(m[2], m[3], m[4]); }, f(a, m) { if (chaveM(m[2]) && S.m[m[2]]) fechaMissao(m[2]); }, l(a, m) { if (chaveM(m[2]) && typeof m[3] === 'string') gr.lid[m[2]] = m[3]; }, u(a, m) { S.guilda = clamp(m[2] | 0, 0, 1e5); },
    x(a, m) { const k = m[2]; if (!chaveM(k) || !S.m[k]) return; limpaCorpo(k); delete S.m[k]; delete S.contratos[k]; if (def(k) && def(k).contrato) delete Reg.missao[k]; if (S.rastro === k) S.rastro = null; recontaVivas(); },
    F(a, m) { const f = limpaF(m[2]); for (const k in S.flags) if (!(k in f)) delete S.flags[k]; Object.assign(S.flags, f); gr.f0 = { ...S.flags }; },
    t(a, m) { if (m[2] !== eu() || !chaveM(m[3])) return; const n = Math.min(conta(m[3]), clamp(m[4] | 0, 0, 999)), q = thing(qualId(m[3])); if (n > 0) { G.player.bag.take(m[3], n); Bus.emit('mochila'); G.aviso(`${n} ${(q && q.name || m[3]).toLowerCase()} da sua mochila ${n > 1 ? 'foram' : 'foi'} para a missão`, 'missao'); } },
  };
  const VISITA = {
    a(a, m) { const k = m[2]; if (!chaveM(k) || estado(k) !== 'nova') return; if (m[3] && !poeContrato(k, m[3])) return; if (!def(k)) return; const d = m[4] && typeof m[4] === 'object' && simples(m[4]) && m[4].pos ? { pos: m[4].pos } : undefined; aceita(k, d); },
    v(a, m) {
      const k = m[2], q = S.m[k], p = chaveM(k) && passoDe(k); if (!p || q.i !== m[3]) return; const n = clamp(m[4] | 0, 1, 99);
      if (p.papel && m[5]) { const id = String(m[5]).slice(0, 60), L = q.quem || (q.quem = {}); if (!/^[\w:.,\- ]+$/.test(id) || L[id]) return; L[id] = 1; } if (p.leva) { if (falta(p)) return recua(k); cobra(p.leva, a.c); } avanca(k, n);
    },
    k(a, m) { const k = m[2]; if (chaveM(k) && S.m[k] && (estado(k) === 'pronta' || G.modo === 'criativo')) conclui(k); }, i(a, m) { const o = {}; if (m[2] && typeof m[2] === 'object') for (const k of Object.keys(m[2]).slice(0, 40)) if (chaveM(k)) o[k] = clamp(m[2][k] | 0, 0, 9999); gr.moch.set(a.c, o); },
    b(a, m) { const q = S.m[m[2]], o = m[4]; if (chaveM(m[2]) && q && q.i === m[3] && !q.poca && o && simples(o) && o.lugar) { q.poca = 1; q.lugar = o.lugar; } },
  };
  const TODOS = {
    g(a, m) { const k = m[2], v = m[3]; if (!chaveM(k) || typeof v === 'object' && v !== null || !simples(v)) return; if (v === null) { delete S.flags[k]; delete gr.f0[k]; } else gr.f0[k] = S.flags[k] = v; mapaSinais.clear(); },
    p(a, m) { const n = +m[3]; if (m[2] === 'da') { if (chaveM(m[3]) && ID[m[3]] !== undefined) daItem(m[3], clamp(m[4] | 0, 1, 99)); } else if (m[2] === 'xp') { if (n > 0) ganhaXp(Math.min(n, 5000)); } else if (m[2] === 'moedas' && n > 0) { G.player.moedas += Math.min(n, 5000); Bus.emit('mochila'); } },
    e(a, m) { const k = m[2]; if (!temG('ficha') || !Grupo.ficha[k]) return; gr.f0['grupo_' + k] = S.flags['grupo_' + k] = 1; const novo = !Grupo.conhecidos.includes(k); if (novo) { Grupo.conhecidos.push(k); Grupo.laco[k] = Grupo.laco[k] || 0; } G.aviso(`${Grupo.ficha[k].nome} está com ${a.nome}`, 'grupo'); },
    q(a, m) { const K = Reg.kitChefe, k = m[2]; if (!K || !Reg.chefe[k]) return; const f = K.registro.feitos; if (f[k] && f[k].n) return; f[k] = { n: 1, eco: false }; G.aviso(`${a.nome} venceu ${Reg.bicho[k].nome}`, 'missao'); },
    s(a, m) { const K = Reg.kitChefe, r = m[2]; if (!K || !SELOS.includes(r) || K.registro.restaurados[r]) return; K.registro.restaurados[r] = 1; G.aviso(`${a.nome} devolveu um selo ao lugar`, 'bom'); },
    z(a, m) { if (!/^(ficar|voltar)$/.test(m[2]) || S.flags.final === m[2]) return; fechaPlateia(); daFinal(m[2], true); },
  };
  function chega(a, m) {
    if (!gr.papel || !G || G.state === 'titulo') return; const t = m[1], L = visita() ? a.dono && DONO : VISITA, tem = (o, k) => o && Object.prototype.hasOwnProperty.call(o, k); const f = tem(TODOS, t) ? TODOS[t] : tem(L, t) ? L[t] : null; if (!f) return; f(a, m); if (!visita()) publica();
  }
  Bus.on('chefe', (e, q) => { if (gr.papel && q === 'fim' && e && !e.remoto) gr.envia('q', e.tipo); }); Bus.on('selo', (r, q) => { if (gr.papel && q === 'restaurado') gr.envia('s', r); });

  // ----- a escolta anda no jogo de quem cuida dela; nos outros ela segue a posição contada -----
  function escoltas() { if (!gr.papel) return null; const L = []; for (const k in corpo) { const e = corpo[k].escolta; if (e && !e.fora && !e.morto && lidera(k) && L.length < 3) L.push([k, ...[e.x, e.y, e.z, e.yaw].map(v => Math.round(v * 100) / 100), G.dim]); } return L.length ? L : null; }
  function leEscoltas(c, L) { for (const q of L.slice(0, 3)) if (Array.isArray(q) && chaveM(q[0]) && gr.lid[q[0]] === c && q.slice(1, 6).every(Number.isFinite) && q[5] === G.dim) gr.pos[q[0]] = { x: q[1], y: q[2], z: q[3], yaw: q[4], t: relogio() }; }
  function segueGuia(k, e, dt) {
    const g = gr.pos[k], a = e.anim || (e.anim = { mov: 'parado' }), x0 = e.x, z0 = e.z; e.invul = 2; if (g && relogio() - g.t < 2500) { const l = 1 - Math.exp(-dt * 9); if (Math.hypot(g.x - e.x, g.z - e.z) > 14 || Math.abs(g.y - e.y) > 8) [e.x, e.y, e.z] = [g.x, g.y, g.z];
      else { e.x += (g.x - e.x) * l; e.y += (g.y - e.y) * l; e.z += (g.z - e.z) * l; } e.yaw += angDif(g.yaw, e.yaw) * l; }
    const v = dt > 0 ? Math.hypot(e.x - x0, e.z - z0) / dt : 0; e.vx = e.vy = e.vz = 0; e.velG = (e.velG || 0) + (v - (e.velG || 0)) * Math.min(1, dt * 8); e.andou = (e.andou || 0) + v * dt; if (e.conversando) return; a.vel = e.velG; a.mov = e.velG > 5 ? 'corre' : e.velG > .4 ? 'anda' : 'parado'; a.fase = e.andou;
  }

  // ----- conversa de missão: quem está perto lê junto e opina; quem começou é quem escolhe -----
  let falas_ = null; const deMissao = k => { if (!falas_) { falas_ = new Set(); for (const q in Reg.missao) { const d = Reg.missao[q]; if (d.oferta) falas_.add(d.oferta); for (const p of d.passos) { if (p.dialogo) falas_.add(p.dialogo); if (p.usa && p.usa.dialogo) falas_.add(p.usa.dialogo); } } } return falas_.has(k); };
  function contaFala(n, f, t) {
    if (!gr.papel || !deMissao(C.chave)) return; if (!C.gid) C.gid = eu() + (++gr.nG); const q = n.quem === '@' ? C.npc || 'povo' : n.quem;
    gr.fala(C.gid, { k: C.chave, q, e: n.expr || 'neutro', n: f.nome, i: f.titulo || 0, x: t, o: C.d.opcoes, c: C.escolhi ?? -1, ...(q === 'povo' && f.visual ? { v: f.visual } : {}) }); C.escolhi = undefined;
  }
  const linhaT = (s, n) => Juntos.texto(s, n);
  function ouveFala(a, m) {
    const gid = String(m[1] || '').slice(0, 24), o = m[2], T = typeof Telas !== 'undefined' && Telas.dialogo; if (!gr.papel || !G) return;
    if (o === 'v') { if (T && T.voto && (C && C.gid === gid || PL && PL.gid === gid)) T.voto(a.nome, m[3] | 0, a.cor); return; }
    if (!o) { if (PL && PL.gid === gid) fechaPlateia(); return; } if (typeof o !== 'object') return;
    if (!PL || PL.gid !== gid) {
      const p = a.p, P = G.player; if (PL || C || gr.larguei.has(gid) || G.state !== 'jogo' || G.tela || G.chefe || P.morto || !p || p.dim !== G.dim || Math.hypot(p.x - P.x, p.z - P.z) > 24 || Math.abs(p.y - P.y) > 9 || temG('emLuta')) return;
      PL = { c: a.c, gid, nome: a.nome }; G.vai('dialogo');
    }
    PL.t = relogio(); const eu_ = o.q === 'jogador', q = eu_ ? 'amigo' : o.q === 'povo' || o.q === 'narrador' || Reg.npc[o.q] || o.q === 'pip' ? o.q : 'narrador', f = eu_ || q === 'povo' ? { quem: q, visual: eu_ ? a.visual : Juntos._.limpaVisual(o.v), ent: eu_ ? a.ent : null, voz: .45 } : ficha(q);
    if (f.ent && f.ent !== G.falando) { G.falando = f.ent; } const pl = PL;
    PL.d = { ...f, direita: eu_, nome: linhaT(o.n, 40), titulo: linhaT(o.i || '', 60), expr: chaveM(o.e) ? o.e : 'neutro', texto: linhaT(o.x, 700), opcoes: (Array.isArray(o.o) ? o.o : []).slice(0, 9).map(s => linhaT(s, 200)), com: f.ent, npc: q, chave: chaveM(o.k) && deMissao(o.k) ? o.k : null, foco: null, plateia: a.nome, escolheu: o.c | 0,
      avanca() {}, escolhe(i) { if (PL === pl) { gr.fala(gid, 'v', i); if (T && T.voto) T.voto(nomeJ(), i, '#fff6d8'); } }, sai() { if (PL === pl) { gr.larguei.add(gid); fechaPlateia(); } } };
    Bus.emit('dialogo', PL.d);
  }
  function fechaPlateia() { if (!PL) return; PL = null; G.falando = null; Bus.emit('dialogo', null); if (G.state === 'dialogo') G.joga(); }
  function olhaPlateia() { const a = Juntos.gente.get(PL.c); if (!gr.papel || !a || a.foi || G.player.dor > .6 || G.player.morto || relogio() - PL.t > 180000) fechaPlateia(); }

  const GR = {
    get papel() { return gr.papel; }, get lideres() { return gr.lid; }, get plateia() { return PL; }, total, foto, limpa, repete, publica, chega, ouve: ouveFala, escoltas, leEscoltas, passo: passoGrupo,
    liga(papel, envia, fala) { Object.assign(gr, { papel, envia, fala, env: {}, f0: {}, gui: S.guilda, minha: '', lid: {}, pos: {}, pedi: {}, t: 0, tL: 0 }); gr.moch.clear(); gr.larguei.clear(); falas_ = null; gr.f0 = { ...S.flags }; if (papel === 'dono') for (const k in S.m) gr.env[k] = cifra(S.m[k]); },
    // as marcas que vieram com o mundo já são conhecidas: não contar de volta
    conhece() { gr.f0 = { ...S.flags }; }, saiu(c) { gr.moch.delete(c); for (const k in gr.lid) if (gr.lid[k] === c) delete gr.lid[k]; if (PL && PL.c === c) fechaPlateia(); },
    desliga() { if (!gr.papel) return; fechaPlateia(); gr.papel = ''; gr.envia = gr.fala = () => {}; gr.moch.clear(); gr.lid = {}; gr.pos = {}; },
  };

  // Cenas que abrem sozinhas quando o jogador está livre
  const fila = []; let tFila = 0;
  function agenda(dlg, npc, atraso = 1, vale) { if (fila.some(q => q.dlg === dlg)) return; fila.push({ dlg, npc, vale });   // vale(): a cena ainda faz sentido?
    tFila = Math.max(tFila, atraso); }
  function cuidaFila(dt) {
    if (!fila.length || C || G.state !== 'jogo' || G.chefe || !G.ready || !(G.player.was || G.player.swim || G.player.fly)) return; tFila -= dt;
    if (tFila > 0) return; const q = fila.shift(); if (q.vale && !q.vale()) return; if (!conversa(q.npc, q.dlg)) fila.unshift(q); tFila = .6;
  }

  // O Eco só se abre na véspera do fim. Mar Astral e Abismo são livres: cenas.js avisa do perigo e a história aceita quem se adianta
  const PASSE = { 3: ['p20_umbral', () => 'Do outro lado, chove. A porta não reconhece você. Ainda.'] };
  function passe(m) {
    const d = typeof m.dim === 'string' ? DIM[m.dim] : m.dim, q = PASSE[d];
    return !q || G.dim !== 0 || !auto() || G.modo === 'criativo' || S.flags.final || estado(q[0]) === 'feita' ? true : q[1]();
  }
  // O Rei sem Nome não se vira antes de alguém tocar o interfone
  let gatilhoRei;
  function seguraRei() {
    const R = Reg.chefe && Reg.chefe.rei_sem_nome; if (!R || G.dim !== 3) return; if (gatilhoRei === undefined) gatilhoRei = R.gatilho || 14;
    const m = S.m.p23_torre, pode = !auto() || G.modo === 'criativo' || m && (m.e === 'feita' || m.i > 0); R.gatilho = pode ? gatilhoRei : .001;
    if (!pode && !S.flags.rei_costas) {
      const a = naMarca('torre_eco', 'chefe')();
      if (a && !a.longe && dist(a) < 16) { S.flags.rei_costas = 1; G.aviso('Ele olha a cidade e não se vira. Ninguém tocou o interfone.'); }
    }
  }

  // ================= 7. leitura (livros, pedras, segredos) =================
  function leu(k) { if (S.lidos[k]) return false; S.lidos[k] = Date.now(); ganhaXp(12); Bus.emit('lore', k); return true; }
  const lore = () => !H.povo ? [] : Object.keys(S.lidos).filter(k => H.povo.LORE[k]).map(k => ({ chave: k, ...H.povo.LORE[k] }));

  // ================= 8. sinais, lista e sistema =================
  function sinal(e) {
    const k = chaveDe(e); if (!e || !k && !e.papel) return null; const id = k || 'e' + e.id; if (mapaSinais.has(id)) return mapaSinais.get(id); let r = null;
    for (const q of vivas) {
      const p = passoDe(q); if (p && p.npc === k && k) r = def(q).tipo === 'principal' ? 'entrega' : r || 'entrega';
      else if (p && p.papel && !k && [].concat(p.papel).includes(e.papel) && (!p.reino || p.reino === e.reino)
        && !(S.m[q].quem && S.m[q].quem[e.idHist])) r = 'entrega';
    }
    if (!r && e.papel === 'guilda' && vivas.some(q => S.m[q].e === 'pronta')) r = 'entrega';
    if (!r && k) for (const q in Reg.missao) if (Reg.missao[q].dada === k && podeAceitar(q)) { r = 'missao'; break; } mapaSinais.set(id, r); return r;
  }
  function lista() {
    return Object.keys(S.m).filter(def).map(k => { const d = def(k), m = S.m[k]; return { chave: k, nome: texto(d.nome), tipo: d.tipo, estado: m.e,
      desc: texto(d.desc || ''), reino: d.reino || null, dada: d.dada || null, nivel: d.nivel || 1, premio: d.premio || {},
      passos: d.passos.slice(0, m.e === 'ativa' ? m.i + 1 : undefined).map((p, i) => ({ t: texto(p.t, m), feito: m.e !== 'ativa' || i < m.i,
        atual: m.e === 'ativa' && i === m.i, n: i < m.i || m.e !== 'ativa' ? p.n || 1 : m.n, de: p.n || 1 })) }; });
  }
  Reg.sistema.push({
    nome: 'historia', ordem: 52,
    inicia(g) { G = g; for (const k in Reg.missao) ouveMissao(Reg.missao[k]); Bus.on('mochila', () => { this.suja = true; });
      Bus.on('chefe', (e, q) => {
      if (q === 'fim' && e) for (const k of SELOS) if ((e.def && e.def.saque || []).some(s => s[0] === 'selo_' + k)) S.flags['selo_' + k] = 1; });
      if (typeof Interacao !== 'undefined' && Interacao.provedor) Interacao.provedor((g2, P) => candidatos(P)); else this.sozinho = true; },
    pronto() {
      if (typeof Cenas !== 'undefined' && Cenas.trava) Cenas.trava(passe);
      // ele já se apresentou na queda
      const oi = temG('dicas') && Grupo.dicas.find && Grupo.dicas.find(d => d.k === 'oi');
      if (oi) oi.t = 'Anote aí: eu flutuo do seu lado esquerdo. Do direito eu fico esquisito.';
    },
    novo(g) {
      G = g; soltos.length = 0; if (C || PL) { C = PL = null; caixa(null); Bus.emit('dialogo', null); } S = novoEstado(); H.flags = S.flags;
      for (const k in corpo) delete corpo[k]; for (const k in Reg.missao) if (Reg.missao[k].contrato) delete Reg.missao[k]; fila.length = espera.length = 0;
      pontos = []; memoY.clear(); recontaVivas();
    },
    comeca() { encadeia(); },
    salva() { return S; },
    carrega(g, o) { S = Object.assign(novoEstado(), JSON.parse(JSON.stringify(o))); H.flags = S.flags;
      for (const k in S.contratos) if (H.fazContrato) H.fazContrato(k, S.contratos[k]); for (const k in S.m) if (def(k)) ouveMissao(def(k)); recontaVivas();
      for (const k of vivas.slice()) {
        const m = S.m[k], L = def(k).passos; if (m.e === 'ativa' && !L[m.i]) { m.i = L.length - 1; m.n = 0; } const p = passoDe(k);
        if (p && p.cena) {
          if (p.ja && p.ja(G, m, p)) { if (!visita()) proximo(k); } else if (auto()) agenda(p.cena, p.npc || null, 2.5, () => passoDe(k) === p || !!gr.papel); else avanca(k, 1);
        }
      }
      encadeia(); },
    atualiza(g, dt) {
      if (C) {
        C.t += dt; const e = C.fala;
        if (e && e.anim && e.tipo !== 'pip') {
          if (e.gesto) {
            e.gestoT = (e.gestoT || 0) + dt; e.anim.k = Math.min(1, e.gestoT / 1.4); if (e.anim.k >= 1) e.gesto = null;
          } else if (C.t < C.dur) { e.anim.acao = 'fala'; e.anim.k = (C.t % 2.1) / 2.1; } else if (e.anim.acao === 'fala') e.anim.acao = undefined;
          if (C.t > C.dur) e.anim.falando = false;
        } else if (e && C.t > C.dur) e.falando = false;
      }
      if (PL) olhaPlateia(dt); if (G.state !== 'jogo') return; cuidaFila(dt); moveEscolta(dt);
      if (this.suja) { this.suja = false; for (const k of vivas.slice()) { const p = passoDe(k); if (p && p.conta) confere(k); } }
    },
    devagar(g, dt) {
      if (G.state !== 'jogo' || !G.ready) return; mapaSinais.clear(); this.lugar(); cuidaPassos(dt); cuidaSoltos(dt); seguraRei();
      this.te = (this.te || 0) + dt; if (this.te > 2) { this.te = 0; encadeia(); }
      if (typeof Fx !== 'undefined') for (const q of pontos) if (dist(q) < 40) Fx.solta('luz', q.x, q.y + .5, q.z, { n: .35, esc: .7 });
    },
    lugar() {
      const P = G.player; let a = null;
      for (const l of Atlas.lugares(G.world.seed, G.dim)) if (Math.hypot(l.x - P.x, l.z - P.z) < l.r * .92
        && (!l.aereo || Math.abs(P.y - l.y) < 60)) a = l.key;
      if (a !== this.la) { this.la = a; if (a) { S.visto['l:' + a] = 1; Bus.emit('chegou', a); } }
    },
    entraDim() { this.la = null; for (const k in corpo) delete corpo[k]; pontos = []; rast = null; },
    tecla(g, k) {
      if (C && cx && !cx.hidden) {
        if (/^Digit[1-9]$/.test(k)) { C.d.escolhe(+k[5] - 1); return true; }
        if (['KeyE', 'Space', 'Enter'].includes(k)) { if (C.d.opcoes.length === 1) C.d.escolhe(0); else C.d.avanca(); return true; }
      }
      if (this.sozinho && k === 'KeyE' && G.state === 'jogo') {
        const P = G.player, L = candidatos(P).filter(q => Math.hypot(q.x - P.x, q.z - P.z) < q.raio + .5).sort((a, b) => Math.hypot(a.x - P.x,
          a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
        if (L[0]) { L[0].usa(G); return true; }
      }
    },
  });
  // Candidatos da tecla E: gente, pontos de missão, segredos e livros
  function candidatos(P) {
    if (!G || G.state !== 'jogo') return []; const L = H.povo ? H.povo.candidatos(P) : [];
    for (const q of pontos) if (Math.abs(q.x - P.x) < 7 && Math.abs(q.z - P.z) < 7) L.push({ rotulo: q.rotulo, nome: q.nome, x: q.x, y: q.y + .6, z: q.z,
      raio: q.p.usa.raio || 3.4, prio: 3, usa: () => usaPonto(q) });
    return L;
  }

  const H = {
    roteiro, compila, cond, acao, conversa, fala: conversa, encerra, abreLojaDepois: () => depois(() => abreLoja(C0)),
      jaFalou: (k, id) => !!(S.m[k] && S.m[k].quem && S.m[k].quem[id]), acha, ficha, agenda, depois, texto, abreLoja, candidatos, chaveDe, auto,
    grupo: GR, cobra, estado, podeAceitar, aceita, conclui, avanca, passoDe, comecaPasso, encadeia, ativas: () => vivas.slice(),
      feitas: () => Object.keys(S.m).filter(k => S.m[k].e === 'feita'), lista,
    passe, alvoDe, passo: k => {
      const m = S.m[k], p = passoDe(k); return m ? { i: m.i, n: m.n, de: p ? p.n || 1 : 1, texto: p ? texto(p.t, m) : '' } : null;
    }, rastreada, rastreia: k => { S.rastro = k; rast = null; Bus.emit('rastreia', k); },
    lugar, yDe, noLugar, naMarca, marcaDe, perto, onde, doNpc, rota, dist, chao, espalha, noite, conta, selos, ato, noGrupo, conhece, lacoDe, sinal, leu,
      lore, daItem, ganhaXp, genero, nomeJ, flags: S.flags,
    get estadoSalvo() { return S; }, get ultimo() { return C0 && C0.ent; }, get aberta() { return C; }, get pontos() { return pontos; }, get escoltas() {
      return corpo; }, ACOES, CONDS, SELOS, FICA,
  };
  return H;
})();
