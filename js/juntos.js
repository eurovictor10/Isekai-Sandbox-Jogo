// Isekai Sandbox — jogar junto: sala por código, corpos dos amigos, blocos, criaturas, lutas, itens, recados e a visita ao mundo de outra pessoa.
'use strict';
/* COMO FUNCIONA
   A página usa a sala do artefato (claude.use('room')), que liga quem está com ela aberta agora. Nada fica guardado em servidor.
   Quem abre a sala é o DONO: o mundo é o dele, e é no jogo dele que as construções ficam salvas. Quem entra é VISITA: recebe o mundo, anda nele com o
   próprio personagem e, ao sair, volta para o próprio mundo com o que ganhou (nível, itens, magias). O mundo da visita não é tocado.
   A campanha é a do dono: as missões andam juntas para a sala inteira (ver "campanha em grupo" em historia.js).
   Cada criatura vive no jogo de quem a fez nascer; nos outros ela é um boneco que segue as notícias. Golpe num boneco vai pela rede até o dono dele,
   e o golpe do bicho num amigo vai até o jogo do amigo, que decide se defendeu, esquivou ou levou.
   Rede: há duas, com a mesma interface. No site, no programa de PC e no celular é a ligação direta, até 64 pessoas (ligacao.js). Dentro do Claude é a presença
   da sala, até 6 pessoas: cada um publica um objeto pequeno, e por cima dela corre uma fila numerada com confirmação, para nada se perder.
   Tudo o que chega é dado de outra pessoa: números são conferidos, nomes passam por textContent e chave desconhecida é ignorada.
   Juntos.on · Juntos.visita · Juntos.corpos() amigos nesta dimensão · Juntos.vivos() os que estão de pé · Reg.tela.juntos · Reg.tela.recado */
const Juntos = (() => {
  const VERSAO = 3, hyp = Math.hypot, agora = () => performance.now(), piso = Math.floor, abs = Math.abs;
  let G = null, papel = '', estado = 'fora', codigo = '', aviso_ = '', pct = 0, espera = '', abreDepois = false, encena = false, morrendo = null;
  const ID_NAV = (() => { let s = null; try { s = localStorage.getItem('veu.id.v1'); if (!s) localStorage.setItem('veu.id.v1', s = Math.random().toString(36).slice(2, 12)); } catch (e) { s = Math.random().toString(36).slice(2, 12); } return s; })();
  const CORES = ['#7fc8ff', '#ffb26b', '#b6f27c', '#ff9ecb', '#d2a8ff', '#ffe27a', '#7ff0d6', '#ff8f8f'];

  // ================= conferir o que chega =================
  const num = (v, a, b, p = 0) => { v = +v; return Number.isFinite(v) ? v < a ? a : v > b ? b : v : p; };
  const chaveOk = s => typeof s === 'string' && /^[a-z0-9_]{1,40}$/i.test(s) && !(s in Object.prototype) ? s : null;
  // letras, números, pontuação e emoji; sem controle nem marcas invisíveis de direção
  const texto = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, cor3 = c => Array.isArray(c) && c.length === 3 ? c.map(v => num(v, 0, 8, 1)) : undefined;
  const tamB = (enc => s => enc.encode(s).length)(new TextEncoder());
  // Aparência: só os campos conhecidos, só chaves e números
  function limpaVisual(v) {
    if (!v || typeof v !== 'object') return null; const o = {}, cor = x => num(x, 0, 0xffffff, 0xcccccc) | 0;
    o.genero = v.genero === 'f' ? 'f' : 'm'; o.altura = num(v.altura, 1.2, 2.1, 1.7); o.pele = cor(v.pele); if (chaveOk(v.porte)) o.porte = v.porte;
    const c = v.cabelo || {}; o.cabelo = { estilo: chaveOk(c.estilo) || 'curto_espetado', cor: cor(c.cor), cor2: cor(c.cor2 ?? c.cor) };
    const ol = v.olhos || {}; o.olhos = { estilo: chaveOk(ol.estilo) || 'firme', cor: cor(ol.cor) };
    o.extra = (Array.isArray(v.extra) ? v.extra : String(v.extra || '').split('+')).map(chaveOk).filter(Boolean).slice(0, 6).join('+') || 'nenhum';
    o.roupa = chaveOk(v.roupa) || 'viajante'; o.cores = (Array.isArray(v.cores) ? v.cores : []).slice(0, 5).map(cor); while (o.cores.length < 3) o.cores.push(0x8899cc);
    const a = v.armadura || {}; o.armadura = {}; for (const k of ['cabeca', 'corpo', 'botas', 'capa']) if (chaveOk(a[k])) o.armadura[k] = a[k]; return o;
  }

  const { poe, tira } = Ligacao;                                      // números curtos: base 90
  const MEIO = 2 ** 25;

  // ================= rede: presença da sala e, por cima, fila com confirmação =================
  const RedeClaude = () => {
    let api = null, buscando = null, motivo = '', sala = null, ramal = null, espelho = false, tSo = 0, cod = '', eu = '', soltar = [], tmr = 0, ult = '', bate = 0, tBate = 0, geral = 0, vez = '', lado = false;   // lado: o jogo está aberto no painel ao lado de uma conversa · vez: muda a cada entrada, para a numeração da fila não se misturar com a de antes
    const nova = () => ({ n: 0, f: [] }); let Q = nova(), L = nova(), envio = 0;
    const gente = new Map(), curto = p => String(p).slice(0, 10), ao = {}, PART = new Map();
    // Pega a sala uma vez só. null = esta pessoa não pode se ligar (entrou só pelo link público, ou a página está fora do Claude)
    function liga() {
      if (api || motivo) return Promise.resolve(api); if (buscando) return buscando;
      buscando = (async () => { try { const c = window.claude; api = c && c.use ? await c.use('room') : null; } catch (e) { api = null; } if (!api) motivo = 'sem'; buscando = null;
        if (api) try { api.onPeers(() => { if (ao.lista) ao.lista(); }, () => { motivo = 'caiu'; api = null; if (sala) queda('A ligação com a sala caiu.'); }); if (api.onConnection) api.onConnection(() => { if (ao.lista) ao.lista(); }); if (api.canSendToClaudeSession) api.canSendToClaudeSession().then(r => { lado = r === 'available'; if (lado && ao.lista) ao.lista(); }).catch(() => {}); } catch (e) { /* segue sem a lista */ } return api; })(); return buscando;
    }
    const salas = () => { const o = []; if (!api) return o; for (const p of api.peers()) { const s = p.presence && p.presence.sala; if (p.sameTab || p.kind !== 'viewer' || !s || !/^[a-z]{4}$/.test(s.c)) continue;
      o.push({ c: s.c, n: texto(s.n, 16) || 'Alguém', q: num(s.q, 1, 99, 1) | 0, m: s.m === 'criativo' ? 'Criativo' : 'Aventura', nv: num(s.nv, 1, 99, 1) | 0, v: num(s.v, 0, 1e6) }); } return o; };
    // Quantas outras pessoas estão com esta mesma página aberta, em sala ou não. null = ainda não sei
    const fora = () => { if (!api) return null; const v = new Set(); for (const p of api.peers()) if (p.kind === 'viewer' && !p.sameTab) v.add(p.peer); return v.size; };
    const anuncia = o => { if (api) api.presence({ sala: o }).catch(() => {}); };
    /* Dois caminhos. O ramal é a sala com o nome do código. O saguão é o canal de quem está com a página aberta. O Claude pode negar o ramal a uma pessoa
       (um convidado de fora, por exemplo) e dar a outra; por isso cada um lê os dois e repete no saguão o que publica enquanto houver alguém que só se vê lá. */
    async function entra(c) {
      const g = ++geral; if (!await liga()) return false; let r = null;
      try { r = await api.join('veu-' + c); } catch (e) { if (!e || !/^(not_permitted|upstream_error|limit_reached)$/.test(e.code)) throw e; }
      if (g !== geral) { if (r) r.leave().catch(() => {}); return false; }
      ramal = r; sala = r || api; cod = c; Q = nova(); L = nova(); gente.clear(); PART.clear(); ult = ''; eu = ''; envio = 0; espelho = false; tSo = -1e9; vez = Math.random().toString(36).slice(2, 5);
      soltar = [api.onPeers(le)]; if (r) soltar.push(r.onPeers(le, () => { if (ramal === r) { ramal = null; sala = api; ult = ''; } })); tmr = setInterval(passo, 55);
      for (let i = 0; i < 100 && !eu; i++) { achaEu(); if (!eu) await new Promise(f => setTimeout(f, 100)); if (g !== geral) return false; } if (!eu) { sai(); throw new Error('sem resposta'); } return true;
    }
    // Quem está nesta sala, por qualquer um dos dois caminhos
    function pares() {
      const L = [], v = new Set(); if (ramal) for (const p of ramal.peers()) { L.push(p); if (p.sameTab || p.presence && p.presence.j && p.presence.j.s === cod) v.add(p.peer); }
      if (api) for (const p of api.peers()) if (!v.has(p.peer) && !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.j && p.presence.j.s === cod) { L.push(p); tSo = agora(); } return L;
    }
    const achaEu = () => { if (!sala) return; const p = sala.peers().find(q => q.sameTab) || api && api.peers().find(q => q.sameTab); if (p) eu = curto(p.peer); };
    const NADA = { j: null, p: null, v: null, c: null, e: null, w: null, b: null, s: null, q: null, g: null, k: null, l: null, t: null };
    function sai() {
      geral++; clearInterval(tmr); for (const f of soltar) try { f(); } catch (e) { /* já solto */ } soltar = []; const r = ramal, e = espelho || sala && !r; sala = ramal = null; espelho = false; gente.clear(); PART.clear();
      if (r || e) setTimeout(() => { if (r && ramal !== r) r.leave().catch(() => {}); if (e && api && !(sala && (espelho || !ramal))) api.presence(NADA).catch(() => {}); }, 450);
    }
    const queda = m => { sai(); if (ao.caiu) ao.caiu(m); };
    // Mensagem curta para todos, em ordem e sem perda. Endereço, quando há, vai dentro dela
    function manda(m) { if (!sala || !gente.size) return; const s = JSON.stringify(m); Q.f.push({ m, t: tamB(s) + 1, em: agora() }); if (Q.f.length > 900) { Q.f.shift(); Q.n++; } }
    // Carga grande para uma pessoa só: comprimida, em pedaços, numa fila à parte que não atrasa as outras
    async function grande(para, tipo, obj) {
      let b = new TextEncoder().encode(JSON.stringify(obj)), z = 0; if (typeof CompressionStream !== 'undefined') try { b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); z = 1; } catch (e) { z = 0; }
      let s = ''; for (let i = 0; i < b.length; i += 8190) s += btoa(String.fromCharCode(...b.subarray(i, i + 8190))); const id = Math.random().toString(36).slice(2, 7), N = 1100, n = Math.ceil(s.length / N) || 1;
      for (let i = 0; i < n; i++) { const m = [para, tipo, id, i, n, z, s.slice(i * N, (i + 1) * N)]; L.f.push({ m, para, t: tamB(JSON.stringify(m)) + 1, em: agora() }); }
    }
    async function junta(p, m) {
      const [, tipo, id, i, n, z, s] = m; if (!(n > 0 && n < 6000 && i >= 0 && i < n) || typeof s !== 'string') return; const k = p.c + id; let o = PART.get(k); if (!o) PART.set(k, o = { L: new Array(n), n: 0 });
      if (o.L[i] === undefined) { o.L[i] = s; o.n++; } if (ao.carga) ao.carga(p, tipo, o.n / n); if (o.n < n) return; PART.delete(k);
      try { const pe = []; for (const q of o.L.join('').match(/[^=]+=*/g) || []) for (let a = 0; a < q.length; a += 10920) pe.push(Uint8Array.from(atob(q.slice(a, a + 10920)), c => c.charCodeAt(0)));
        let b = new Blob(pe); if (z) b = b.stream().pipeThrough(new DecompressionStream('deflate-raw')); const t = await new Response(b).text(); if (ao.grande) ao.grande(p, tipo, JSON.parse(t)); } catch (e) { console.error('carga da sala', e); if (ao.grande) ao.grande(p, tipo, null); }
    }
    // Lê o que cada um publicou. Só trabalha quando o objeto da pessoa mudou
    function le() {
      if (!sala) return; if (!eu) achaEu(); const t = agora(), vistos = new Set();
      for (const p of pares()) {
        if (p.sameTab || p.kind !== 'viewer') continue; const o = p.presence; if (!o || !o.j || o.j.s !== cod || o.j.v !== VERSAO) { if (o && o.j && o.j.s === cod && ao.versao) ao.versao(o.j.v); continue; }
        const c = curto(p.peer); vistos.add(c); let q = gente.get(c); if (q && q.vez !== o.j.i) { gente.delete(c); if (ao.saiu) ao.saiu(q); if (!sala) return; q = null; } const novo = !q;
        if (novo) gente.set(c, q = { c, vez: o.j.i, nq: null, nl: null, aq: 0, al: 0, o: null, visto: t, fora: 0 }); q.fora = 0; if (q.o === o) continue; q.o = o; q.visto = t;
        const meu = eu + vez; if (o.k && Number.isFinite(o.k[meu])) q.aq = o.k[meu]; if (o.l && Number.isFinite(o.l[meu])) q.al = o.l[meu];
        if (novo) { if (ao.chegou) ao.chegou(q); } if (ao.estado) ao.estado(q, o);
        if (Array.isArray(o.q) && Array.isArray(o.q[1])) { const b = o.q[0] | 0; if (q.nq === null) q.nq = b; if (b > q.nq) { q.nq = b; if (ao.buraco) ao.buraco(q); }
          for (let i = Math.max(0, q.nq - b); i < o.q[1].length; i++) { q.nq = b + i + 1; const m = o.q[1][i]; if (Array.isArray(m) && ao.msg) try { ao.msg(q, m); } catch (e) { console.error('recado da sala ' + m[0], e); } if (!sala) return; } }
        if (Array.isArray(o.g) && Array.isArray(o.g[1])) { const b = o.g[0] | 0; if (q.nl === null || b > q.nl) q.nl = b;
          for (let i = Math.max(0, q.nl - b); i < o.g[1].length; i++) { q.nl = b + i + 1; const m = o.g[1][i]; if (Array.isArray(m) && m[0] === eu) junta(q, m); } }
      }
      for (const [c, q] of gente) if (!vistos.has(c) || t - q.visto > 100000) { if (!q.fora) q.fora = t; else if (t - q.fora > 9000 || t - q.visto > 100000) { gente.delete(c); if (ao.saiu) ao.saiu(q); } }
    }
    const LIM = 3850;
    function janela(F, max) { const l = []; let t = 0; for (const q of F.f) { if (l.length && t + q.t > max || l.length > 60) break; t += q.t; l.push(q.m); if (t > max) break; } return [[F.n, l], t]; }
    function passo() {
      if (!sala) return; le(); if (!sala || !eu) return; const t = agora();
      // confirmado por todos: sai da fila. Quem está mudo há mais de cinco segundos é esperado só enquanto isso não atrasa os outros
      let min = Infinity, todos = Infinity, peso = 0; for (const q of gente.values()) { todos = Math.min(todos, q.aq); if (!q.fora && t - q.visto < 5000) min = Math.min(min, q.aq); } if (min === Infinity) min = Q.n + (gente.size ? 0 : Q.f.length); for (const q of Q.f) if ((peso += q.t) > 2400) break;
      while (Q.f.length && (Q.n < todos && todos < Infinity || !gente.size || t - Q.f[0].em > 20000 || Q.n < min && peso > 2400)) { peso -= Q.f[0].t; Q.f.shift(); Q.n++; }
      while (L.f.length) { const q = gente.get(L.f[0].para); if (q && !q.fora && q.al <= L.n) break; L.f.shift(); L.n++; }
      const k = {}, l = {}; for (const q of gente.values()) { if (q.nq !== null) k[q.c + q.vez] = q.nq; if (q.nl !== null) l[q.c + q.vez] = q.nl; } if (t - tBate > 900) { tBate = t; bate = (bate + 1) % 1000; }
      const o = { ...(ao.monta ? ao.monta(cod) : {}), k, l, t: bate }, base = tamB(JSON.stringify(o)); const [q, tq] = janela(Q, Math.max(300, Math.min(L.f.length ? 1400 : 2600, LIM - base - 40))); o.q = q;
      const sobra = LIM - base - tq - 40; o.g = sobra > 400 && L.f.length ? janela(L, sobra)[0] : [L.n, []]; if (o.g[1].length === 1 && L.f[0].t > sobra) o.g = [L.n, []];
      const dois = !!ramal && (t - tSo < 5000 || !gente.size && !(o.j && o.j.h)); if (dois !== espelho) { espelho = dois; if (dois) ult = ''; else if (ramal && api) api.presence(NADA).catch(() => {}); }
      const s = JSON.stringify(o); if (s === ult) return; ult = s; envio++; if (espelho && api) api.presence(o).catch(() => {}); sala.presence(o).catch(e => { if (e && /revoked|not_granted|capability/.test(e.code || '')) queda('A sala não está mais disponível.'); });
    }
    return { liga, salas, fora, get lado() { return lado; }, direto: false, achou: 0, bloqueou: 0, max: 6, num: c => ordemGente().indexOf(c) + 1, deNum: n => ordemGente()[n - 1] || '', paraSo(c, f) { f(); }, get ligado() { try { return !api || !api.connected || api.connected(); } catch (e) { return true; } }, anuncia, get espelho() { return espelho; }, get ramal() { return !!ramal; }, entra, sai, manda, grande, gente, ao, passo, get motivo() { return motivo; }, get pronto() { return !!api; }, get eu() { return eu; }, get vez() { return vez; }, get dentro() { return !!sala; }, get fila() { return Q.f.length; }, get envios() { return envio; } };
  };
  const Rede = Ligacao.pode() ? Ligacao.rede : RedeClaude(), MAX = Rede.max;
  const manda = (...m) => Rede.manda(m);

  // ================= pessoas =================
  const gente = new Map();                                            // curto → { c, nome, visual, p (estado), ent, bon: criaturas dele, ... }
  const nomeMeu = () => texto(G.player.nome, 16) || 'Viajante', on = () => papel !== '' && Rede.dentro && estado === 'dentro';
  const DEF_AMIGO = () => DEF_AMIGO.d || (DEF_AMIGO.d = Object.assign(Object.create(Reg.bicho.humano), {
    nome: 'Amigo', time: 'aliado', peso: 0, xp: 0, saque: [], golpes: [], comp: null, longe: 170, ia: null, morre: null, interage: null, modelo: null,
    desenha(e, R, cam, G_) {
      const a = e.pessoa; if (!a || a.escondido || e.cortado) return;
      if (a.veic) try { Veiculos.desenhaBoneco(a.veic, R, cam); } catch (x) { if (!a.avisouV) { a.avisouV = 1; console.warn('montaria do amigo', x); } }
      try { Personagem.desenha(R, e, cam, null, G_); } catch (x) { if (!a.ruim) { a.ruim = 1; console.warn('aparência do amigo', x); e.visual = Personagem.padrao ? Personagem.padrao() : undefined; e.maos = {}; } }
    } }));
  const vesteMeu = () => { const P = G.player, v = Personagem.visualJogador(P); return { visual: { ...v, armadura: { ...(v.armadura || {}) } }, nome: nomeMeu(), classe: P.classe || '' }; };
  let vesteSig = '', tVeste = 0;
  const mandaVeste = para => { const o = vesteMeu(); vesteSig = JSON.stringify(o); manda('V', para || 0, o); };
  // as oito primeiras cores são escolhidas a dedo; dali em diante, tons bem separados na roda de cores
  const matiz = n => { const h = n * 137.5 % 360, f = k => { const x = (k + h / 30) % 12; return Math.round(255 * (.8 - .2 * Math.max(-1, Math.min(x - 3, 9 - x, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  function pessoa(q) { let a = gente.get(q.c); if (!a) { let i = 0; if (q.num) i = q.num - 1; else for (const c of q.c) i = (i * 31 + c.charCodeAt(0)) >>> 0; gente.set(q.c, a = { c: q.c, rede: q, nome: 'Viajante', visual: null, p: null, t: 0, ent: null, bon: new Map(), info: new Map(), cor: q.num && i >= CORES.length ? matiz(i) : CORES[i % CORES.length], fala: null, apres: q.antes ? 1 : 0 }); } a.rede = q; return a; }
  function tiraPessoa(a) { if (a.ent) { a.ent.fora = true; a.ent = null; } for (const b of a.bon.values()) if (!b.e.morto) b.e.fora = true; a.bon.clear(); a.veic = null; if (a.rot) { a.rot.remove(); a.rot = null; } }
  const presentes = () => [...gente.values()].filter(a => !a.foi);
  const corpos = () => { const L = []; if (!on()) return L; for (const a of gente.values()) if (a.ent && !a.ent.fora) L.push(a.ent); return L; };
  const vivos = () => corpos().filter(e => !e.pessoa.caido && !e.pessoa.ausente);

  // --- o que eu publico ---
  const EST = ['parado', 'anda', 'corre', 'ataque', 'conjura', 'voa', 'dorme', 'senta', 'salta', 'nada', 'bloqueia', 'chegada', 'adulto', 'filhote', 'ovo'];
  function meuEstado() {
    const P = G.player, A = P.anim || {}, S = G.state, f = (P.morto ? 1 : 0) | (P.guardada ? 2 : 0) | (P.invisivel ? 4 : 0) | (document.hidden ? 8 : 0) | (S === 'menu' || S === 'titulo' ? 16 : 0) | (S === 'cena' ? 32 : 0) | (P.montado ? 64 : 0) | (G.ready ? 0 : 128),
      M = P.maos || {}, it = P.item && P.item.id >= 256 ? ITEMS[P.item.id].key : null;
    return [G.dim, r2(P.x), r2(P.y - (P.lift || 0)), r2(P.z), r2(P.corpoYaw ?? P.yaw), r2(P.yaw), r2(P.pitch), A.mov || 'parado', A.acao || 0, A.acao ? r2(A.k || 0) : 0, r2(A.vel || 0), r2(P.vy || 0), r2(A.olhaY || 0), r2(A.olhaP || 0), f, Math.round(P.hp), Math.round(P.hpMax), P.nivel || 1,
      M.D || (P.maos ? 0 : it || 0), M.E || 0, A.expr || 0, r2(P.corpoRoll || 0), r2(P.corpoPitch || 0)];
  }
  function minhaMontaria() { const V = typeof Veiculos !== 'undefined' && Veiculos.ent; if (!V || V.fora) return null; const p = V.pil; return [p.chave, V.variante || 0, r2(V.x), r2(V.y - (V.lift || 0)), r2(V.z), r3(V.yaw), r2(V.pitch || 0), r2(V.roll || 0), Math.max(0, EST.indexOf(V.est)), p.modo === 'voo' ? 1 : 0, r2(p.velR || 0), r2(p.mer || 0)]; }
  let eTxt = '', eT = 0, cTxt = null, meuNivel = 0;
  Rede.ao.monta = cod => {
    const P = G.player, o = { j: { v: VERSAO, s: cod, h: papel === 'dono' ? 1 : 0, n: nomeMeu(), nav: ID_NAV, i: Rede.vez } }; if (estado !== 'dentro') { o.p = null; return o; }
    o.p = meuEstado(); o.v = minhaMontaria(); const t = agora(); if (t - eT > 110) { eT = t; eTxt = minhasCriaturas(); cTxt = meusCompanheiros(); } o.e = eTxt || null; o.c = cTxt;
    o.w = papel === 'dono' ? [r3(G.time), G.dias, typeof Clima !== 'undefined' ? Clima.tipo : 0, Math.round(P.x / 8), Math.round(P.z / 8), G.dim] : null; o.b = minhaLuta(); o.s = Historia.grupo.escoltas(); return o;
  };
  Rede.ao.chegou = q => { const a = pessoa(q); if (papel === '') return; if (estado === 'dentro' && !Rede.direto) { mandaVeste(q.c); reanuncia(); } a.tCheg = agora(); };
  Rede.ao.saiu = q => { const a = gente.get(q.c); if (!a) return; Historia.grupo.saiu(a.c); tiraPessoa(a); gente.delete(q.c); if (a.apres && !a.foi) diz(null, `${a.nome} saiu`); if (a.dono && papel === 'visita') sai('Quem abriu a sala saiu. Você voltou para o seu mundo.'); anunciaSala(); };
  Rede.ao.caiu = m => { if (papel) { if (estado === 'entrando') falha(m); else fim(m); } };
  // Só na ligação direta: a minha internet oscilou, e o jogo está tentando voltar para a sala
  Rede.ao.ligacao = ok => { if (estado === 'dentro') G.aviso(ok ? 'A ligação com a sala voltou' : 'A ligação com a sala caiu. Tentando voltar…', ok ? 'grupo' : 'aviso'); };
  // A casa perdeu a ficha de uma criatura minha que alguém está vendo
  Rede.ao.ficha = id => { const e = meus.get(idCheio(id)); if (e && !e.morto && !e.fora) manda('N', e.id, e.tipo0 || e.tipo, ficha(e)); };
  Rede.ao.versao = () => { if (estado === 'entrando') falha('Um de vocês está com uma versão antiga do jogo. Recarreguem a página e tentem de novo.'); };
  // O outro perdeu um pedaço da minha fila (página em segundo plano): peço que ele repita o que importa
  Rede.ao.buraco = q => { if (estado === 'dentro') manda('R', q.c); };

  // --- o que os outros publicam ---
  Rede.ao.estado = (q, o) => {
    const a = pessoa(q), j = o.j; a.nome = texto(j.n, 16) || 'Viajante'; a.dono = !!j.h; a.nav = typeof j.nav === 'string' ? j.nav : ''; if (estado !== 'dentro' || a.foi) return;
    const p = o.p; if (Array.isArray(p) && p !== a.pBruto) lePessoa(a, p); if (o.v !== a.vBruto) { a.vBruto = o.v; leMontaria(a, o.v); }
    if (typeof o.e === 'string' && o.e !== a.eBruto) { a.eBruto = o.e; leCriaturas(a, o.e); } else if (!o.e) a.eBruto = '';
    if (Array.isArray(o.c)) leCompanheiros(a, o.c); if (Array.isArray(o.w) && a.dono && papel === 'visita') leHora(a, o.w); if (Array.isArray(o.b)) leLuta(a, o.b); if (Array.isArray(o.s)) Historia.grupo.leEscoltas(a.c, o.s);
  };
  const MOV = /^[a-z0-9_]{1,24}$/i;
  function lePessoa(a, p) {
    const t = agora(), s = a.p, n = { dim: num(p[0], 0, 9) | 0, x: num(p[1], -2e6, 2e6), y: num(p[2], -64, 500), z: num(p[3], -2e6, 2e6), yaw: num(p[4], -1e4, 1e4), olha: num(p[5], -1e4, 1e4), mira: num(p[6], -1.6, 1.6), mov: MOV.test(p[7]) ? p[7] : 'parado', acao: p[8] && MOV.test(p[8]) ? p[8] : null, k: num(p[9], 0, 1),
      vel: num(p[10], 0, 60), vy: num(p[11], -80, 80), olhaY: num(p[12], -1.5, 1.5), olhaP: num(p[13], -1.5, 1.5), f: num(p[14], 0, 255) | 0, hp: num(p[15], 0, 1e7), hpMax: num(p[16], 1, 1e7, 100), nivel: num(p[17], 1, 999, 1) | 0, D: chaveOk(p[18]), E: chaveOk(p[19]), expr: p[20] && MOV.test(p[20]) ? p[20] : undefined, roll: num(p[21], -7, 7), pitch: num(p[22], -7, 7), t, vx: 0, vz: 0, vY: 0 };
    a.pBruto = p; if (s && s.dim === n.dim) { const dt = Math.max(.03, Math.min(.6, (t - s.t) / 1000)), d = hyp(n.x - s.x, n.z - s.z); if (d < 14) { const k = .6; n.vx = lerp(s.vx, (n.x - s.x) / dt, k); n.vz = lerp(s.vz, (n.z - s.z) / dt, k); n.vY = lerp(s.vY, (n.y - s.y) / dt, k); } if (n.acao && n.acao === s.acao && n.k < s.k - .02) a.kv = 0; else if (n.acao === s.acao && n.k > s.k) a.kv = (n.k - s.k) / dt; if (n.acao !== s.acao) { a.kv = n.k > 0 ? n.k / .08 : 2.2; novoGolpe(a, n); } }
    a.p = n; a.caido = !!(n.f & 1); a.ausente = !!(n.f & 8); a.escondido = !!(n.f & 4) || !!(n.f & 32) || !!(n.f & 128); if (!a.apres && a.visual) { a.apres = 1; diz(null, `${a.nome} entrou`); if (G.state !== 'titulo') G.aviso(`${a.nome} entrou no mundo`, 'grupo'); anunciaSala(); }
  }
  // Rastro da lâmina do amigo: o corpo dele já faz o movimento, aqui sai a luz do corte
  function novoGolpe(a, n) { const e = a.ent; if (!e || !n.acao || !/^golpe/.test(n.acao) || typeof Fx === 'undefined' || !n.D) return; const it = Reg.item[n.D]; if (!it || !/^(espada|katana|adagas|montante|lanca|machado|martelo|foice)/.test(it.classe || '')) return;
    if (hyp(e.x - G.player.x, e.z - G.player.z) > 40) return; IA.depois(.13, () => { if (!e.fora) Fx.corte(e.x, e.y + 1.1, e.z, { yaw: a.p.olha, giro: [.5, -.5, 1.3][(a.nG = (a.nG || 0) + 1) % 3], raio: 1.55, larg: .5, dur: .22, cor: [.8, .92, 1] }); }); if (G.snd) G.snd.play('golpe', { x: e.x, y: e.y + 1, z: e.z, v: .5 }); }
  function leMontaria(a, v) {
    if (!Array.isArray(v) || !chaveOk(v[0]) || !Reg.veiculo[v[0]]) { a.veic = null; return; } const vr = chaveOk(v[1]); if (!a.veic || a.veic.pil.chave !== v[0] || (a.veic.variante || null) !== vr) { a.veic = Veiculos.boneco(v[0], vr || undefined); if (!a.veic) return; a.vt = null; }
    const n = { x: num(v[2], -2e6, 2e6), y: num(v[3], -64, 500), z: num(v[4], -2e6, 2e6), yaw: num(v[5], -1e4, 1e4), pitch: num(v[6], -7, 7), roll: num(v[7], -7, 7), est: EST[v[8] | 0] || 'parado', voo: !!v[9], vel: num(v[10], 0, 90), mer: num(v[11], 0, 1), t: agora(), vx: 0, vy: 0, vz: 0 }, s = a.vt;
    if (s) { const dt = Math.max(.03, Math.min(.6, (n.t - s.t) / 1000)); if (hyp(n.x - s.x, n.z - s.z) < 30) { n.vx = lerp(s.vx, (n.x - s.x) / dt, .6); n.vy = lerp(s.vy, (n.y - s.y) / dt, .6); n.vz = lerp(s.vz, (n.z - s.z) / dt, .6); } } else Object.assign(a.veic, { x: n.x, y: n.y, z: n.z, yaw: n.yaw }); a.vt = n;
  }
  const chega = (e, k, alvo, dt, f = 14) => { e[k] += (alvo - e[k]) * (1 - Math.exp(-dt * f)); };
  function andaPessoa(a, dt) {
    const p = a.p; if (!p) return; const aqui = p.dim === G.dim && G.ready && G.state !== 'titulo';
    if (!aqui || a.ausente && agora() - p.t > 60000) { if (a.ent) { a.ent.fora = true; a.ent = null; } return; }
    let e = a.ent; if (!e || e.fora || !G.ents.list.includes(e)) {
      e = a.ent = G.ents.cria('humano', p.x, p.y, p.z, { yaw: p.yaw, remoto: a.c, pessoa: a, semIA: 1, nome: a.nome, time: 'aliado', anim: {}, maos: {}, npc: undefined }); if (!e) return; e.def = DEF_AMIGO(); e.w = .3; e.h = 1.8; e.corNome = a.cor; e._st = 0; }
    const at = Math.min(.28, (agora() - p.t) / 1000), X = p.x + p.vx * at, Z = p.z + p.vz * at, Y = p.y + (Math.abs(p.vY) > 1.2 ? p.vY * at : 0), longe = hyp(X - e.x, Z - e.z) > 9 || abs(Y - e.y) > 14; e.vx0 = e.x; e.vz0 = e.z;
    if (longe) { e.x = X; e.y = Y; e.z = Z; e.vx = e.vz = 0; } else { const x0 = e.x, z0 = e.z; chega(e, 'x', X, dt); chega(e, 'y', Y, dt, 18); chega(e, 'z', Z, dt); if (dt > 0) { e.vx = lerp(e.vx, (e.x - x0) / dt, .3); e.vz = lerp(e.vz, (e.z - z0) / dt, .3); } }
    e.vy = p.vy; e.yaw += angDif(p.yaw, e.yaw) * (1 - Math.exp(-dt * 15)); chega(e, 'pitch', p.pitch, dt); e.roll = (e.roll || 0) + (p.roll - (e.roll || 0)) * (1 - Math.exp(-dt * 12)); e.nome = a.nome; e.nivel = p.nivel;
    if (e.hp0 !== undefined && p.hp < e.hp0 - .5 && e.hpMax === p.hpMax) e.flash = 1; e.hpMax = p.hpMax; e.hp = e.hp0 = p.hp; e.time = a.caido ? 'neutro' : 'aliado'; e.visual = a.visual || undefined; e.maos = { D: p.D && Reg.item[p.D] ? p.D : null, E: p.E && Reg.item[p.E] ? p.E : null }; e.guardada = !!(p.f & 2); e.was = abs(p.vy) < 1; e.idade += 0;
    const A = e.anim, k = p.acao ? Math.min(1, p.k + (a.kv || 0) * at) : undefined; e.andou += hyp(e.vx, e.vz) * dt; Object.assign(A, { mov: p.mov, vel: p.vel, vy: p.vy, fase: e.andou, acao: p.acao || undefined, k, olhaY: p.olhaY, olhaP: p.olhaP, expr: p.expr }); if (a.fala && a.fala.t > G.t) A.falando = true; else A.falando = undefined;
    const v = a.veic, q = a.vt; if (v && q) { const t2 = Math.min(.28, (agora() - q.t) / 1000), VX = q.x + q.vx * t2, VY = q.y + q.vy * t2, VZ = q.z + q.vz * t2, sx = v.x, sz = v.z; if (hyp(VX - v.x, VZ - v.z) > 25) { v.x = VX; v.y = VY; v.z = VZ; } else { chega(v, 'x', VX, dt); chega(v, 'y', VY, dt); chega(v, 'z', VZ, dt); }
      v.yaw += angDif(q.yaw, v.yaw) * (1 - Math.exp(-dt * 14)); v.pitch = lerp(v.pitch || 0, q.pitch, 1 - Math.exp(-dt * 14)); v.roll = lerp(v.roll || 0, q.roll, 1 - Math.exp(-dt * 14)); v.est = q.est; v.idade += dt; v.voa = v.voando = q.voo; v.was = v.ground = !q.voo; v.vx = q.vx; v.vz = q.vz; v.vy = q.vy; const d = hyp(v.x - sx, v.z - sz); v.andou += d; v.fez = d; v.pil.modo = q.voo ? 'voo' : 'chao'; v.pil.velR = v.pil.v = q.vel; v.pil.mer = q.mer; v.vel = v.vel || 5; }
  }

  // ================= criaturas: as minhas, contadas aos outros =================
  const meus = new Map(), contadas = new WeakSet();                   // id → entidade já apresentada
  const LEVA = ['var', 'variante', 'nome', 'rotulo', 'dom', 'elemElite', 'elite', 'eco', 'comp', 'capanga', 'deLuta', 'tam', 'nivel', 'hpMax', 'escala', 'w', 'h', 'vel', 'defesa', 'ninho', 'corDom', 'cor', 'pal', 'pele', 'corP', 'brilhoI', 'alto', 'sem', 'ph', 'meu', 'invocado', 'missao'];
  const NAO = /^(item|pip|humano|hist_coisa|carroca|baleia|planador|moto_vapor|grifo|aeronave|mecha|parafuso)$|^soldado/;
  function partilha(e) {
    if (e.remoto || e.fora || e.morto || e.pil || e.montado || e.oculto || NAO.test(e.tipo) || e.ceu && !e.livre || e.time === 'reino' || e.time === 'povo' || e.def.soldado) return false;
    if (e.deArena) { const l = Reg.kitChefe.luta; return !!(l && !l.assiste && l.e === e); } if (e.deLuta) return true;
    if (e.time === 'monstro' || e.time === 'chefe') return !e.def.intocavel; if (e.time === 'aliado') return !!(e.comp || e.invocado || /torreta|automato/.test(e.tipo)); return e.time === 'neutro' && !!e.def.comp && !e.def.intocavel && !e.deMissao;
  }
  const simples = v => typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' ? v.length < 80 : typeof v === 'boolean' || Array.isArray(v) && v.length < 9 && v.every(x => typeof x === 'number' || Array.isArray(x) && x.every(y => typeof y === 'number') || x === null);
  function ficha(e) {
    const o = {}, d = e.def; for (const k of LEVA) { const v = e[k]; if (v === undefined || v === null || !simples(v) || (typeof v === 'number' && k !== 'ph' && v === d[k === 'hpMax' ? 'hp' : k === 'defesa' ? 'def' : k])) continue; o[k] = typeof v === 'number' ? r3(v) : v; }
    if (e.visual && e.comp) o.visual = 0; else if (e.visual) o.visual = limpaVisual(e.visual); const l = e.deArena && Reg.kitChefe.luta; if (l && l.e === e) o.luta = { k: l.k, x: l.m.x, y: l.m.y, z: l.m.z, rot: l.m.rot || 0, id: String(l.m.id ?? ''), eco: l.eco ? 1 : 0 }; return o;
  }
  const apresenta = e => { contadas.add(e); meus.set(e.id, e); manda('N', e.id, e.tipo0 || e.tipo, ficha(e)); };
  const reanuncia = () => { for (const [id, e] of meus) if (e.fora || e.morto) meus.delete(id); else manda('N', id, e.tipo0 || e.tipo, ficha(e)); };
  const refDe = e => !e ? 0 : e === G.player ? 'j' + Rede.eu : e.pessoa ? 'j' + e.pessoa.c : e.remoto ? 'c' + e.remoto + ':' + e.rid : meus.has(e.id) ? 'c' + Rede.eu + ':' + e.id : 0;
  function entDe(r) { if (typeof r !== 'string') return null; if (r[0] === 'j') { const c = r.slice(1); if (c === Rede.eu) return G.player; const a = gente.get(c); return a && a.ent || null; } const [c, id] = r.slice(1).split(':'); if (c === Rede.eu) return meus.get(+id) || null; const a = gente.get(c), b = a && a.bon.get(+id); return b && b.e || null; }
  const EF = ['fogo', 'gelo', 'veneno', 'raio', 'lento', 'atordoado'];
  const outrosAqui = () => { const L = []; for (const a of gente.values()) if (!a.foi && a.p && a.p.dim === G.dim && !a.ausente) L.push(a.p); return L; };
  const ordemGente = () => [Rede.eu, ...gente.keys()].sort();
  function minhasCriaturas() {
    const O = outrosAqui(); if (!O.length || !G.ready || G.state === 'titulo') return ''; const L = [];
    for (const e of G.ents.list) { if (!partilha(e)) continue; let d = 1e9; for (const p of O) d = Math.min(d, hyp(p.x - e.x, p.z - e.z)); if (d < (e.time === 'chefe' || e.w > 1.5 ? 150 : 92)) L.push([e.time === 'chefe' ? -1 : d, e]); }
    L.sort((a, b) => a[0] - b[0]); if (L.length > 46) L.length = 46; let s = '';
    for (const [, e] of L) {
      if (!contadas.has(e)) apresenta(e); const g = e.def.golpes || [], gi = e.gn ? g.findIndex(q => q.nome === e.gn) + 1 : 0, al = e.alvo && !e.alvo.morto ? e.alvo === G.player ? Rede.eu : e.alvo.pessoa ? e.alvo.pessoa.c : '' : ''; let ef = 0; for (const q of e.efeitos || []) { const i = EF.indexOf(q.k); if (i >= 0) ef |= 1 << i; }
      s += poe(e.id % 729000, 3) + poe(e.x * 16 + MEIO, 4) + poe((e.y - (e.lift || 0) + 64) * 16, 2) + poe(e.z * 16 + MEIO, 4) + poe((((e.yaw % 6.28319) + 6.28319) % 6.28319) / 6.28319 * 8099, 2) + poe((clamp(e.pitch || 0, -1.5, 1.5) + 1.5) / 3 * 89, 1) + poe(Math.max(0, EST.indexOf(e.est)), 1) + poe(gi, 1) + poe(clamp(e.gk || 0, 0, 1) * 89, 1)
        + poe(Math.max(e.hp > 0 ? 1 : 0, clamp(e.hp / e.hpMax, 0, 1) * 8099), 2) + poe((e.voa || e.voando ? 1 : 0) | (e.swim ? 2 : 0) | (e.mente && e.mente.oculto ? 4 : 0) | ({ monstro: 0, neutro: 1, aliado: 2, chefe: 3, jogador: 2 }[e.time] ?? 0) << 3, 1) + poe(al ? Rede.num(al) : 0, 1) + poe(ef, 1) + poe(clamp(e.fundo || 0, 0, 1) * 89, 1);
    } return s;
  }
  const TAM = 25;
  function leCriaturas(a, s) {
    const t = agora(); if (s.length % TAM || s.length > TAM * 60) return;
    for (let i = 0; i < s.length; i += TAM) {
      const id = tira(s, i, 3), n = { x: (tira(s, i + 3, 4) - MEIO) / 16, y: tira(s, i + 7, 2) / 16 - 64, z: (tira(s, i + 9, 4) - MEIO) / 16, yaw: tira(s, i + 13, 2) / 8099 * 6.28319, pitch: tira(s, i + 15, 1) / 89 * 3 - 1.5, est: EST[tira(s, i + 16, 1)] || 'parado', gi: tira(s, i + 17, 1), gk: tira(s, i + 18, 1) / 89, hp: tira(s, i + 19, 2) / 8099, f: tira(s, i + 21, 1), al: Rede.deNum(tira(s, i + 22, 1)), ef: tira(s, i + 23, 1), fundo: tira(s, i + 24, 1) / 89, t, vx: 0, vy: 0, vz: 0 };
      const b = a.bon.get(id); if (b) { const q = b.n, dt = Math.max(.04, Math.min(.6, (t - q.t) / 1000)); if (hyp(n.x - q.x, n.z - q.z) < 12) { n.vx = lerp(q.vx, (n.x - q.x) / dt, .6); n.vy = lerp(q.vy, (n.y - q.y) / dt, .6); n.vz = lerp(q.vz, (n.z - q.z) / dt, .6); } b.n = n; b.visto = t; }
      else if (a.info.has(id) && G.ready && G.state !== 'titulo' && a.p && a.p.dim === G.dim) nasceBoneco(a, id, a.info.get(id), n, t);
    }
  }
  function nasceBoneco(a, id, inf, n, t) {
    const d0 = Reg.bicho[inf.t]; if (!d0 || inf.morto) return; const o = {}; for (const k of LEVA) if (inf.o[k] !== undefined && simples(inf.o[k])) o[k] = inf.o[k]; if (o.nome) o.nome = texto(o.nome, 48); if (typeof o.nivel === 'number') o.nivel = num(o.nivel, 1, 200, 1); o.hpMax = num(o.hpMax ?? d0.hp, 1, 1e7, 10); o.escala = num(o.escala ?? d0.escala, .1, 8, 1);
    if (o.comp && Personagem.prontos[o.comp]) o.visual = Personagem.prontos[o.comp]; else if (inf.o.visual) o.visual = limpaVisual(inf.o.visual); if (inf.t === 'companheiro' && !o.visual) return;
    const e = G.ents.cria(inf.t, n.x, n.y, n.z, { ...o, yaw: n.yaw, remoto: a.c, rid: id, semIA: 1 }); if (!e) return; Object.assign(e, o); e.hpMax = o.hpMax; e.hp = Math.max(1, n.hp * e.hpMax); const D = e.def = Object.create(e.def); D.ia = null; D.morre = null; D.interage = null; if (e.comp) { D.companheiro = 0; e.anim = {}; e.maos = {}; const des = D.desenha; if (des) D.desenha = (q, ...m) => { if (!q.cortado) des.call(D, q, ...m); }; }
    if (e.ninho) { const m = G.world.marcasPerto(n.x, n.z, 70, 'ninho').find(q => String(q.id) === String(e.ninho)); if (m) { e.marcaN = m; e.ninho = m.id; } else e.ninho = undefined; } else e.solto = d0.nasce && !e.invocado && !e.comp ? 1 : 0;
    if (e.elite && e.corDom && IA.brilhaElite) IA.brilhaElite(e); e.menteR = { d2: 0, g: null }; e._al0 = e.alfa ?? 1; e.alfa = 0; const b = { e, n, visto: t, nasc: t, max: e.hpMax }; a.bon.set(id, b); if (inf.o.luta && typeof inf.o.luta === 'object') b.luta = inf.o.luta;
  }
  const TIME = ['monstro', 'neutro', 'aliado', 'chefe'];
  function andaBonecos(a, dt) {
    const t = agora(); for (const [id, b] of a.bon) {
      const e = b.e, n = b.n; if (e.morto || e.fora || !G.ents.list.includes(e)) { if (!e.morto || e.fora) a.bon.delete(id); continue; } if (t - b.visto > (a.ausente ? 700 : Rede.direto ? 3200 : 1500) || !a.p || a.p.dim !== G.dim) { b.some = (b.some ?? 1) - dt * 2.5; e.alfa = Math.min(e.alfa ?? 1, Math.max(0, b.some)); if (b.some <= 0) { e.fora = true; a.bon.delete(id); } continue; }
      b.some = undefined; if (t - b.nasc < 700) e.alfa = Math.min(e._al0, (t - b.nasc) / 600); else if (e.time !== 'chefe' && e.alfa < e._al0) e.alfa = Math.min(e._al0, e.alfa + dt * 3); const at = Math.min(.3, (t - n.t) / 1000), X = n.x + n.vx * at, Y = n.y + (abs(n.vy) > 1 || n.f & 1 ? n.vy * at : 0), Z = n.z + n.vz * at;
      if (hyp(X - e.x, Z - e.z) > 9 || abs(Y - e.y) > 12) { e.x = X; e.y = Y; e.z = Z; } else { chega(e, 'x', X, dt, 11); chega(e, 'y', Y, dt, 13); chega(e, 'z', Z, dt, 11); }
      e.vx = n.vx; e.vz = n.vz; e.vy = n.vy; e.yaw += angDif(n.yaw, e.yaw) * (1 - Math.exp(-dt * 12)); chega(e, 'pitch', n.pitch, dt, 10); e.est = n.est; const g = n.gi && (e.def.golpes || [])[n.gi - 1]; e.gn = g ? g.nome : undefined; e.gk = g ? Math.min(1, n.gk + at / Math.max(.2, g.prep + g.dur + g.rec)) : n.gk;
      e.voa = e.voando = !!(n.f & 1); e.swim = !!(n.f & 2); e.was = e.ground = !e.voa; e.time = TIME[n.f >> 3 & 3]; e.fundo = n.fundo; if (n.fundo > .02) e.y = Math.min(e.y, Y); if (!e.anim || !e.comp) e.andou += hyp(n.vx, n.vz) * dt;
      e.hpMax = b.max; const h = Math.max(1, n.hp * e.hpMax); if (h < (b.hpVisto ?? h) - .5 && !(b.bati > t)) e.flash = Math.max(e.flash, .8); b.hpVisto = h; if (b.bati > t) e.hp = Math.min(e.hp, h); else e.hp = h; e.alvo = n.al ? n.al === Rede.eu ? G.player : (gente.get(n.al) || {}).ent || null : null; if (e.alvo === G.player && e.time === 'monstro') e.bravo = 2;
      if (n.ef) { e.efeitos = e.efeitos || []; for (let i = 0; i < EF.length; i++) if (n.ef >> i & 1) { const q = e.efeitos.find(z => z.k === EF[i]); if (q) q.t = .5; else e.efeitos.push({ k: EF[i], t: .5, t0: 3, f: EF[i] === 'gelo' || EF[i] === 'lento' ? .5 : 0, tic: 9, fx: 0 }); } }
      const m = e.menteR; m.d2 = (e.x - G.player.x) ** 2 + (e.z - G.player.z) ** 2;
      if (b.luta) { const l = b.luta, K = Reg.kitChefe, d = hyp(num(l.x, -2e6, 2e6) - G.player.x, num(l.z, -2e6, 2e6) - G.player.z), R = Reg.chefe[l.k]; if (R && !K.luta && !G.player.morto && G.state === 'jogo' && d < (R.raio || 21) + 9) K.assiste(l.k, { x: num(l.x, -2e6, 2e6), y: num(l.y, 0, 300), z: num(l.z, -2e6, 2e6), rot: num(l.rot, 0, 3) | 0, id: l.id }, !!l.eco, e); }
    }
  }
  // Companheiros andam com pose de gente: vão com um pouco mais de detalhe
  function meusCompanheiros() { const L = []; if (typeof Grupo === 'undefined' || !Grupo.membros) return null; for (const e of Grupo.membros) if (contadas.has(e) && !e.morto && L.length < 3) { const A = e.anim || {}, m = e.maos || {}; L.push([e.id, A.mov || 0, A.acao || 0, r2(A.k || 0), m.D || 0, m.E || 0, e.guardada ? 1 : 0]); } return L.length ? L : null; }
  function leCompanheiros(a, L) { for (const c of L.slice(0, 3)) { const b = Array.isArray(c) && a.bon.get(c[0]); if (!b || !b.e.comp) continue; const A = b.e.anim, ok = v => v && MOV.test(v) ? v : undefined; A.mov = ok(c[1]); A.acao = ok(c[2]); A.k = A.acao ? num(c[3], 0, 1) : undefined; const D = chaveOk(c[4]), E = chaveOk(c[5]); b.e.maos = { D: D && Reg.item[D] ? D : null, E: E && Reg.item[E] ? E : null }; b.e.guardada = !!c[6]; } }
  const ninhoDeOutro = id => { for (const a of gente.values()) for (const b of a.bon.values()) if (b.e.ninho === id && !b.e.fora) return true; return false; };
  const lutaDe = k => { for (const a of gente.values()) for (const b of a.bon.values()) if (b.luta && b.luta.k === k && !b.e.fora) return true; return false; };

  // ================= golpes, efeitos e curas que atravessam =================
  const bonecoDe = e => { const a = gente.get(e.remoto); return a && a.bon.get(e.rid) || null; };
  // Alguém daqui (eu, companheiro, guarda ou bicho meu) acertou um amigo ou um boneco. Devolve o dano, para o resto do golpe seguir
  function fere(e, g) {
    if (!on() || !(g.dano > 0)) return 0;
    if (e.pessoa) { if (e.pessoa.caido || g.de && g.de.remoto) return 0; const n = Math.max(1, Math.round(g.dano)); manda('D', e.pessoa.c, r2(g.dano), g.elem || 0, r2(g.kx || 0), r2(g.ky || 0), r2(g.kz || 0), g.tipo || 0, refDe(g.de), g.chefe ? 1 : 0); return n; }
    if (e.time === 'aliado' && g.de && (g.de.time === 'aliado' || g.de.time === 'jogador')) return 0;
    const f = e.def.fraco && g.elem && e.def.fraco[g.elem] || 1, n = Math.max(1, Math.round(g.dano * f * 40 / (40 + (e.defesa || 0) * 4))), b = bonecoDe(e); if (!b) return 0; e.flash = 1; e.hp = Math.max(1, e.hp - n); b.bati = agora() + 450; e.bravo = 6; b.contrib = G.t;
    manda('F', e.remoto, e.rid, n, r2(g.kx || 0), r2(g.ky || 0), r2(g.kz || 0), g.elem || 0, g.crit ? 1 : 0, g.tipo || 0); Bus.emit('feriu', e, { ...g, dano: n, fraco: f > 1 }); return n;
  }
  function seco(e, n, k, de) { if (e.pessoa || !on()) return; const b = bonecoDe(e); if (!b) return; e.hp = Math.max(1, e.hp - n); e.flash = Math.max(e.flash || 0, .35); b.bati = agora() + 450; if (de === G.player) { e._doJogador = G.t; b.contrib = G.t; } manda('F', e.remoto, e.rid, n, 0, 0, 0, k || 0, 0, 'seco'); }
  function efeito(ent, k, seg, f, de) { if (encena || !on() || !ent.remoto) return null; const s = [k, r2(seg), r3(f)], v = ent._efR || (ent._efR = {}); if (agora() - (v[k] || -999) < 250) return null; v[k] = agora(); if (ent.pessoa) manda('Y', ent.pessoa.c, ...s, refDe(de)); else manda('X', ent.remoto, ent.rid, ...s); return null; }
  function cura(e, n) { if (!on() || !(n > 0)) return 0; if (e.pessoa) manda('H', e.pessoa.c, Math.round(n)); else if (e.time === 'aliado') manda('h', e.remoto, e.rid, Math.round(n)); return n; }
  // Alguém daqui quer dar fim a um boneco: vira um golpe do tamanho da vida dele. A morte de verdade é anunciada pelo dono
  function mata(e) { if (morrendo === e) return true; if (!e.pessoa && on()) manda('F', e.remoto, e.rid, Math.ceil(e.hpMax * 2), 0, 0, 0, 0, 0, 'seco'); return false; }
  function levaGolpe(a, m) {
    const e = meus.get(m[2]); if (!e || e.morto || e.fora || e.invul > 0 && !e.deLuta) return; const n = num(m[3], 0, 1e5), de = a.ent, p = e.def.peso ?? 1; if (!(n > 0)) return; e.hp -= n; e.flash = 1; e.vx += num(m[4], -40, 40) * p; e.vz += num(m[6], -40, 40) * p; const ky = num(m[5], 0, 30); if (ky && p) e.vy = Math.max(e.vy, ky * p); if (de && hostil(e, de)) e.alvo = de; e.bravo = 6; e._amigo = G.t;
    if (m[9] !== 'seco') Bus.emit('feriu', e, { dano: n, elem: chaveOk(m[7]) || undefined, de, crit: !!m[8], tipo: chaveOk(m[9]) || 'golpe', kx: 0, kz: 0 }); if (e.hp <= 0 && !e.morto) G.ents.mata(e, de);
  }
  function levoGolpe(a, m) { const P = G.player, de = entDe(m[8]), g = { dano: num(m[2], 0, 1e5), elem: chaveOk(m[3]) || undefined, kx: num(m[4], -40, 40), ky: num(m[5], 0, 30), kz: num(m[6], -40, 40), tipo: chaveOk(m[7]) || 'golpe', de: de && de.remoto === a.c ? de : null };
    if (m[9]) { g.chefe = true; g.dano = Math.min(g.dano, P.hpMax * .46 * (40 + (P.defesa || 0) * 4) / 40); } const r = P.fere(g); if (r && m[9]) { P.invul = Math.max(P.invul, .4); if (g.ky > 6) P.vy = Math.max(P.vy, g.ky); } }
  Bus.on('morreu', (e, de) => { if (!on() || e.remoto || !contadas.has(e)) return; meus.delete(e.id); manda('M', e.id, de && de.pessoa ? de.pessoa.c : de === G.player ? Rede.eu : de && de.time === 'aliado' ? Rede.eu : 0); });
  // Morreu no jogo do dono: aqui também, e cada um que estava por perto recebe a própria parte
  function morreuBoneco(a, m) {
    const inf = a.info.get(m[1]); if (inf) inf.morto = 1; const b = a.bon.get(m[1]); if (!b || b.e.morto) return; const e = b.e, P = G.player, eu = m[2] === Rede.eu, perto = hyp(e.x - P.x, e.z - P.z) < 48 || b.contrib !== undefined && G.t - b.contrib < 15, inim = e.time === 'monstro' || e.time === 'chefe' || e.time === 'neutro';
    const de = !inim ? null : eu ? P : perto && m[2] && e.time !== 'neutro' ? (gente.get(m[2]) || {}).ent || a.ent : null; morrendo = e; try { e.invul = 0; e.alfa = e._al0; G.ents.mata(e, de); } finally { morrendo = null; }
  }

  // ================= cenas que atravessam: tiros, magias, avisos de golpe, a luta do guardião =================
  const plateia = (x, z, r = 95) => { for (const p of outrosAqui()) if (hyp(p.x - x, p.z - z) < r) return true; return false; }; let cota = 0;
  const podeCena = (x, z, r) => { if (!on() || cota > 26 || !plateia(x, z, r)) return false; cota++; return true; }, daqui = q => q === G.player || q && !q.remoto && (meus.has(q.id) || q.time === 'aliado');
  Bus.on('disparou', t => { if (!on() || t.visual || !(t.de === G.player || t.de && daqui(t.de)) || !podeCena(t.x, t.z)) return; manda('T', t.nome, r2(t.x), r2(t.y), r2(t.z), r2(t.vx), r2(t.vy), r2(t.vz), r2(t.grav), r2(t.vida), r2(t.tam), chaveOk(t.elem) || 0, t.elem ? 0 : t.cor.map(r2), r2(t.area || 0), t.guia && t.alvo ? refDe(t.alvo) : 0, r2(t.guia || 0)); });
  Bus.on('magia', (quem, k, al) => { if (!on() || !al || !daqui(quem) || !podeCena(quem.x, quem.z, 120)) return; const q = refDe(quem); if (q) manda('S', q, k, r2(al.x), r2(al.y), r2(al.z), r2(al.chao ?? al.y), al.yaw === undefined ? 0 : r2(al.yaw), refDe(al.e)); });
  Bus.on('conjura', (quem, k, t) => { if (!on() || !daqui(quem) || !podeCena(quem.x, quem.z, 70)) return; const q = refDe(quem); if (q) manda('K', q, k, r2(t)); });
  Bus.on('telegrafa', (e, g, c, q) => { if (!on() || e.remoto || !meus.has(e.id) || !podeCena(e.x, e.z, 60)) return; manda('G', e.id, (e.def.golpes || []).indexOf(g), refDe(q), c.p ? c.p.map(r2) : 0, r2(c.y1)); });
  Bus.on('golpe-area', o => { if (!on() || !o.de || o.de.remoto || !meus.has(o.de.id) || !podeCena(o.x, o.z, 70)) return; manda('A', r2(o.x), r2(o.y), r2(o.z), r2(o.raio), o.elem || 0, r2(o.aviso || 0), r2(o.treme || 0)); });
  const minhaLuta = () => { const l = Reg.kitChefe && Reg.kitChefe.luta; return l && !l.assiste && meus.has(l.e.id) ? [l.e.id, l.fase, Math.round(l.post)] : null; };
  const leLuta = (a, b) => { const l = Reg.kitChefe.luta, q = a.bon.get(b[0]); if (l && l.assiste && q && l.e === q.e) Reg.kitChefe.mudaFase(num(b[1], 1, 5, 1) | 0, num(b[2], 0, 100)); };
  const CAMPOS_T = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'grav', 'r', 'vida', 'esc', 'gira', 'r0', 'dur'], limpaD = d => { const o = {}; for (const k of CAMPOS_T) if (typeof d[k] === 'number' && Number.isFinite(d[k])) o[k] = r2(d[k]); for (const k of ['malha', 'modo', 'elem', 'tipo']) if (chaveOk(d[k])) o[k] = d[k]; if (d.fura) o.fura = 1; if (d.amigo) o.amigo = 1; if (Array.isArray(d.cor) && d.cor.length < 5 && d.cor.every(Number.isFinite)) o.cor = d.cor.map(r2); else if (chaveOk(d.cor)) o.cor = d.cor; return o; };
  function luta(e, a) { if (!on() || !meus.has(e.id) || !plateia(e.x, e.z, 70)) return; manda('L', e.id, ...a.map(v => v === undefined ? null : typeof v === 'number' ? r2(v) : Array.isArray(v) ? v.map(r2) : typeof v === 'object' && v ? limpaD(v) : v)); }
  const aparou = e => { if (on() && e.remoto) manda('P', e.remoto, e.rid); };

  // ================= blocos =================
  const obra = [], meusBlocos = new Map(); let pend = null;           // pend: blocos que chegaram antes de o mundo do dono estar aqui
  function bloco(x, y, z, id) { if (!on()) return; const s = poe(x + MEIO, 4) + poe(y, 2) + poe(z + MEIO, 4) + poe(id, 2); obra.push(s); let m = meusBlocos.get(G.dim); if (!m) meusBlocos.set(G.dim, m = new Map()); m.set(s.slice(0, 10), s.slice(10)); }
  // obra grande vai aos poucos, para não atrasar golpes e recados
  const soltaObra = () => { while (obra.length && Rede.fila < 6) manda('B', G.dim, obra.splice(0, 90).join('')); };
  const INDICE = new WeakMap();
  function anota(dim, x, y, z, id) { const D = G.edDim[dim] || (G.edDim[dim] = []); let I = INDICE.get(D); if (!I) { INDICE.set(D, I = new Map()); for (const q of D) I.set(q[0], q); } const k = (x >> 4) + ',' + (z >> 4); let q = I.get(k); if (!q) { D.push(q = [k, []]); I.set(k, q); } q[1].push([y << 8 | (z & 15) << 4 | x & 15, id]); }
  const blocoOk = b => b === 0 || (b < 256 ? !!BLOCKS[b] : b < 4096 && (b & 255) === 8);           // a água traz a origem acima dos 8 bits
  function leBlocos(m) {
    const dim = num(m[1], 0, 9) | 0, s = m[2]; if (typeof s !== 'string' || s.length % 12) return; if (pend) { pend.push(m); return; } let fx = 0;
    for (let i = 0; i < s.length; i += 12) { const x = tira(s, i, 4) - MEIO, y = tira(s, i + 4, 2), z = tira(s, i + 6, 4) - MEIO, id = tira(s, i + 10, 2); if (y < 1 || y > 254 || !blocoOk(id)) continue;
      if (dim !== G.dim) { anota(dim, x, y, z, id); continue; } const b = G.world.get(x, y, z); G.world.poe(x, y, z, id); if (b > 0 && !id && fx++ < 4 && SOLID[b] && hyp(x - G.player.x, z - G.player.z) < 24 && typeof Fx !== 'undefined') { for (let j = 0; j < 7; j++) Fx.estilhaco(x + rnd(.2, .8), y + rnd(.2, .8), z + rnd(.2, .8), rnd(-2.4, 2.4), rnd(1.6, 5.5), rnd(-2.4, 2.4), rnd(.1, .22), b, rnd(.6, 1.1)); if (G.snd) G.snd.play('quebra', { x, y, z, v: .5 }); } }
  }
  function repete() { for (const [d, m] of meusBlocos) { const L = [...m].map(([k, v]) => k + v); while (L.length) manda('B', d, L.splice(0, 90).join('')); } mandaVeste(); reanuncia(); Historia.grupo.repete(); }

  // ================= itens largados no chão =================
  const largados = new Map(); let nItem = 1;
  function larga(e) { if (!e || !on()) return; const id = nItem++, s = e.slot ? { af: e.slot.af, m: e.slot.m, e: e.slot.e } : 0; e.partilha = { dono: Rede.eu, id }; largados.set(Rede.eu + ':' + id, e); manda('I', id, thing(e.item).key, e.n, e.d ?? null, [e.x, e.y, e.z, e.vx, e.vy, e.vz].map(r2), s, G.dim); }
  function chegaItem(a, m) {
    if (m[7] !== G.dim || !G.ready || G.state === 'titulo') return; const k = chaveOk(m[2]), v = m[5]; if (!k || ID[k] === undefined || !Array.isArray(v)) return; const it = ITEMS[ID[k]]; if (it && it.tipo === 'missao') return;
    const e = G.ents.solta(k, num(m[3], 1, 999, 1) | 0, num(v[0], -2e6, 2e6), num(v[1], 0, 400), num(v[2], -2e6, 2e6)); if (!e) return; e.vx = num(v[3], -9, 9); e.vy = num(v[4], -9, 9); e.vz = num(v[5], -9, 9); e.idade = -.6; if (typeof m[4] === 'number') e.d = num(m[4], 0, 1e6);
    const s = m[6]; if (s && typeof s === 'object' && JSON.stringify(s).length < 500) { const q = { id: ID[k], n: 1, ...(e.d !== undefined ? { d: e.d } : {}) }; if (Array.isArray(s.af)) q.af = s.af.filter(x => Array.isArray(x) && chaveOk(x[0]) && Number.isFinite(x[1])).slice(0, 4).map(x => [x[0], num(x[1], -1e4, 1e4)]); if (Number.isFinite(s.m)) q.m = num(s.m, 0, 20) | 0; if (chaveOk(s.e)) q.e = s.e; if (q.af || q.m || q.e) e.slot = q; }
    e.partilha = { dono: a.c, id: m[1] }; largados.set(a.c + ':' + m[1], e);
  }
  // Cheguei em cima de um item que está à vista de todos. true = é meu, pode guardar
  function pega(e) { const p = e.partilha; if (!on() || !p) return true; const k = p.dono + ':' + p.id; if (p.dono === Rede.eu) { largados.delete(k); e.partilha = null; manda('J', p.dono, p.id, Rede.eu); return true; }
    if (!gente.has(p.dono)) { e.fora = true; return false; } if (!(p.pedi > G.t)) { p.pedi = G.t + 1.2; manda('Q', p.dono, p.id); } e.cheio = .25; return false; }
  function entregaItem(k, para) { const e = largados.get(k); if (!e) return; largados.delete(k); if (para === Rede.eu) { e.partilha = null; e.cheio = 0; } else { e.fora = true; const a = gente.get(para); if (a && a.ent && typeof Fx !== 'undefined') Fx.solta('pegou', a.ent.x, a.ent.y + 1.2, a.ent.z, { n: .6 }); } }

  // ================= hora, clima e sono =================
  let segura = 0;
  function leHora(a, w) {
    const t = num(w[0], 0, 1), d = num(w[1], 0, 1e6) | 0; if (agora() < segura || G.state === 'titulo') return; if (d !== G.dias) { G.dias = d; Bus.emit('dia', d); } let df = t - G.time; if (df > .5) df -= 1; if (df < -.5) df += 1; if (abs(df) > .012) G.time = t; else G.time = (G.time + df * .05 + 1) % 1;
    if (typeof Clima !== 'undefined' && w[5] === G.dim && Clima.tipos.includes(w[2]) && Clima.tipo !== w[2] && hyp(w[3] * 8 - G.player.x, w[4] * 8 - G.player.z) < 380 && agora() - (leHora.t || 0) > 2500) { leHora.t = agora(); Clima.muda(w[2], 5); }
  }
  // Visita que dorme pede a hora ao dono do mundo. true = já resolvido aqui
  function dorme(alvo) { if (!on()) return false; if (papel === 'dono') { diz(null, `${nomeMeu()} dormiu. O tempo passou para todos.`, true); return false; } manda('O', r3(alvo)); G.time = alvo; segura = agora() + 1500; return true; }

  // ================= recados =================
  const FRASES = ['Venha aqui!', 'Cuidado!', 'Ajuda!', 'Vamos por ali', 'Espere um pouco', 'Obrigado!', 'Boa!', 'Achei uma coisa', 'Bora enfrentar o guardião?', 'Volto já'];
  function fala(s) { s = texto(s, 140); if (!s || !on()) return; manda('C', s); diz(null, s, false, nomeMeu(), '#fff6d8'); }
  function chegaFala(a, s) { s = texto(s, 140); if (!s) return; if (agora() - (a.tFala || 0) < 250) return; a.tFala = agora(); a.fala = { s, t: G.t + Math.min(8, 2.5 + s.length * .06) }; diz(a, s, false, a.nome, a.cor); if (G.snd) G.snd.play('ui_passa', { v: .7 }); }

  // ================= mensagens =================
  const MSG = {
    V(a, m) { if (m[1] && m[1] !== Rede.eu) return; const o = m[2] || {}; a.visual = limpaVisual(o.visual); a.classe = chaveOk(o.classe) || ''; if (o.nome) a.nome = texto(o.nome, 16) || a.nome; },
    N(a, m) { if (Number.isFinite(m[1]) && chaveOk(m[2]) && Reg.bicho[m[2]] && !NAO.test(m[2]) && m[3] && typeof m[3] === 'object') { const id = m[1] % 729000, b = a.bon.get(id); a.info.set(id, { t: m[2], o: m[3] }); if (b && m[3].luta) b.luta = m[3].luta; if (a.info.size > 600) a.info.delete(a.info.keys().next().value); } },
    M(a, m) { morreuBoneco(a, [0, m[1] % 729000, m[2]]); }, F(a, m) { if (m[1] === Rede.eu) levaGolpe(a, [0, 0, idCheio(m[2]), ...m.slice(3)]); }, D(a, m) { if (m[1] === Rede.eu) levoGolpe(a, m); },
    X(a, m) { const e = m[1] === Rede.eu && meus.get(idCheio(m[2])); if (e && !e.morto && chaveOk(m[3])) RPG.efeito(e, m[3], num(m[4], 0, 60), num(m[5], 0, 1e4), a.ent); },
    Y(a, m) { if (m[1] === Rede.eu && chaveOk(m[2])) RPG.efeito(G.player, m[2], num(m[3], 0, 60), num(m[4], 0, 1e4), entDe(m[5])); }, H(a, m) { if (m[1] === Rede.eu && !G.player.morto) G.player.cura(num(m[2], 0, G.player.hpMax)); },
    h(a, m) { const e = m[1] === Rede.eu && meus.get(idCheio(m[2])); if (e && !e.morto) e.hp = Math.min(e.hpMax, e.hp + num(m[3], 0, e.hpMax)); },
    T(a, m) { if (!a.p || a.p.dim !== G.dim || typeof Combate === 'undefined' || !chaveOk(m[1])) return; const v = [5, 6, 7].map(i => num(m[i], -200, 200)), l = hyp(...v) || 1, al = m[14] ? entDe(m[14]) : null;
      Combate.projetil({ visual: 1, de: a.ent || undefined, time: 'aliado', x: num(m[2], -2e6, 2e6), y: num(m[3], -64, 500), z: num(m[4], -2e6, 2e6), dir: v.map(q => q / l), vel: l, grav: num(m[8], -60, 60), vida: num(m[9], .05, 12, 3), tam: num(m[10], .1, 5, 1), aparencia: m[1], elem: chaveOk(m[11]) || undefined, cor: cor3(m[12]), area: num(m[13], 0, 12), dano: 0, alvo: al || undefined, guia: al ? num(m[15], 0, 12) : 0 }); },
    S(a, m) { const q = entDe(m[1]); if (!q || !q.remoto || !chaveOk(m[2])) return; const al = { x: num(m[3], -2e6, 2e6), y: num(m[4], -64, 500), z: num(m[5], -2e6, 2e6), chao: num(m[6], -64, 500), yaw: num(m[7], -1e4, 1e4), e: entDe(m[8]) }, dx = al.x - q.x, dz = al.z - q.z, l = hyp(dx, dz); al.d = l > .4 ? [dx / l, 0, dz / l] : [-Math.sin(q.yaw), 0, -Math.cos(q.yaw)]; if (q.pessoa) q.yaw = Math.atan2(-dx, -dz); encena = true; try { Magia.encena(q, m[2], al); } finally { encena = false; } },
    K(a, m) { const q = entDe(m[1]), d = chaveOk(m[2]) && Magia.def(m[2]); if (q && q.remoto && d) Magia.visualConjura(q, d, num(m[3], .05, 4, .4)); },
    G(a, m) { const b = a.bon.get(m[1] % 729000), g = b && (b.e.def.golpes || [])[m[2]]; if (g) IA.encena(b.e, g, entDe(m[3]), Array.isArray(m[4]) ? m[4].slice(0, 3).map(v => num(v, -2e6, 2e6)) : null, num(m[5], -1e4, 1e4)); },
    A(a, m) { if (!a.p || a.p.dim !== G.dim) return; const x = num(m[1], -2e6, 2e6), y = num(m[2], -64, 500), z = num(m[3], -2e6, 2e6), r = num(m[4], .2, 20, 2), el = chaveOk(m[5]) || undefined, s = num(m[6], 0, 8), t = num(m[7], 0, 2), f = () => IA.impactoChao(x, y, z, r, el, t); if (s > 0) { IA.avisoChao(x, y, z, r, s, el); IA.depois(s, f); } else f(); },
    L(a, m) { const l = Reg.kitChefe.luta, b = a.bon.get(m[1] % 729000); if (!l || !l.assiste || !b || l.e !== b.e) return; const q = m.slice(2).map(v => v === null ? undefined : v); for (let i = 1; i < q.length; i++) if (typeof q[i] === 'object' && q[i] && !Array.isArray(q[i])) q[i] = limpaD(q[i]); if (/^[tb]$/.test(q[0])) { const mal = q[0] === 't' ? q[1].malha : q[1]; if (mal && !Reg.modelo[mal]) return; } Reg.kitChefe.mostra(q); },
    P(a, m) { const l = Reg.kitChefe.luta; if (m[1] === Rede.eu && l && !l.assiste && l.e.id % 729000 === m[2]) Reg.kitChefe.abala(); },
    B(a, m) { leBlocos(m); }, R(a, m) { if (m[1] !== Rede.eu || !(agora() - (a.tRep || -9e9) > 4000)) return; a.tRep = agora(); if (Rede.direto) { Historia.grupo.publica(); Rede.paraSo(a.c, () => Historia.grupo.repete()); } else repete(); }, C(a, m) { chegaFala(a, m[1]); }, I(a, m) { chegaItem(a, m); },
    Q(a, m) { if (m[1] !== Rede.eu) return; const k = Rede.eu + ':' + m[2], e = largados.get(k); if (!e || e.fora) return; manda('J', Rede.eu, m[2], a.c); entregaItem(k, a.c); }, J(a, m) { if (a.c === m[1]) entregaItem(m[1] + ':' + m[2], m[3]); },
    O(a, m) { if (papel !== 'dono') return; const t = num(m[1], 0, 1); if (G.dim === 0 || true) { const era = G.time; G.time = t; if (era > t) { G.dias++; Bus.emit('dia', G.dias); } diz(null, `${a.nome} dormiu. O tempo passou para todos.`, true); G.aviso(`${a.nome} dormiu e o tempo passou`, 'noite'); } },
    E(a, m) { if (m[1] === Rede.eu && papel === 'dono') mandaMundo(a); }, U(a, m) { if (a.dono && m[1] === Rede.eu && estado === 'entrando') falha(m[2] === 'cheia' ? 'Essa sala já está cheia.' : 'Não deu para entrar agora. Tente de novo em um instante.'); },
    c(a, m) { Historia.grupo.chega(a, m); }, d(a, m) { if (!a.foi) Historia.grupo.ouve(a, m); },      // campanha em grupo e conversas de missão: historia.js
    W(a) { if (a.foi) return; a.foi = 1; Historia.grupo.saiu(a.c); tiraPessoa(a); diz(null, `${a.nome} saiu`); anunciaSala(); },
    Z(a) { if (a.dono && papel === 'visita') sai(estado === 'dentro' ? `${a.nome} fechou a sala. Você voltou para o seu mundo.` : 'A sala foi fechada.'); },
  };
  const idCheio = n => { if (meus.has(n)) return n; for (const id of meus.keys()) if (id % 729000 === n) return id; return n; };
  Rede.ao.msg = (q, m) => { const a = pessoa(q), f = Object.prototype.hasOwnProperty.call(MSG, m[0]) && MSG[m[0]]; if (!f) return; if (estado === 'entrando' && !/^[VNBUZC]$/.test(m[0])) return; f(a, m); };

  // ================= abrir a sala do meu mundo =================
  const LETRAS = 'abcdefghjkmnpqrstuvwxyz', sorteiaCod = () => Array.from({ length: 4 }, () => LETRAS[Math.random() * LETRAS.length | 0]).join('');
  const falha = m => { if (hospede) { fim(m); return; } Rede.sai(); limpaTudo(); papel = ''; estado = 'fora'; aviso_ = m; pinta(); }, limpaTudo = () => { for (const a of gente.values()) tiraPessoa(a); gente.clear(); meus.clear(); obra.length = 0; meusBlocos.clear(); largados.clear(); pend = null; codigo = ''; pct = 0; if (G && G.world) G.world.aoPor = null; for (const e of G ? G.ents.list : []) if (contadas.has(e)) contadas.delete(e); };
  const anunciaSala = () => { if (papel === 'dono' && estado === 'dentro') Rede.anuncia({ c: codigo, n: nomeMeu(), q: presentes().length + 1, m: G.modo, nv: G.player.nivel || 1, v: VERSAO }); };
  async function abre() {
    if (papel || estado !== 'fora') return; if (G.state === 'titulo') { abreDepois = true; G.fechaTela(); Reg.titulo.continua(); return; } estado = 'abrindo'; aviso_ = ''; pinta();
    try { let c = sorteiaCod(); papel = 'dono'; for (let i = 0; ; i++) try { if (!await Rede.entra(c, true)) { if (papel === 'dono') falha(porque()); return; } break; } catch (e) { if (i > 3 || !e || e.code !== 'ocupado') throw e; c = sorteiaCod(); } codigo = c; estado = 'dentro'; comecou(); anunciaSala(); diz(null, `Sala aberta. Código: ${c.toUpperCase()}`); pinta(); } catch (e) { console.warn('abrir sala', e); falha(erroDe(e)); }
  }
  const ligaCampanha = p => Historia.grupo.liga(p, (...m) => manda('c', ...m), (...m) => manda('d', ...m));
  function comecou() { G.world.aoPor = bloco; vesteSig = ''; mandaVeste(); eTxt = ''; if (papel === 'dono') ligaCampanha('dono'); else Historia.grupo.conhece(); }
  const erroDe = e => e && e.code === 'limit_reached' ? 'Essa sala já está cheia.' : e && e.code === 'versao' ? 'Um de vocês está com uma versão antiga do jogo. Fechem e abram o jogo de novo, e tentem outra vez.' : e && e.code === 'sem_sala' ? 'Nenhuma sala aberta com esse código agora. Confira as letras com quem abriu.'
    : e && e.code === 'bloqueado' ? 'Achei a sala, mas as duas redes não deixaram um aparelho se ligar no outro. Tente com um dos dois em outra internet, como a do celular.' : Rede.direto && e && e.code === 'upstream_error' ? 'Não consegui falar com o serviço que encontra as salas. Veja a sua internet e tente de novo em um instante.' : 'A sala não respondeu. Tente de novo em um instante.';
  const porque = () => Rede.motivo === 'sem' ? SEM_SALA : 'Não deu para ligar a sala agora.';
  const SOZINHO = () => !Rede.ligado ? 'Esta página ainda não se ligou às outras. Espere alguns segundos ou recarregue.' : Rede.lado ? 'Ninguém mais aparece com este jogo aberto. Você abriu o jogo ao lado de uma conversa. Tente abrir o endereço dele numa aba só para o jogo, igual ao seu amigo.' : 'Ninguém mais aparece com este jogo aberto. Os dois precisam abrir o mesmo endereço, cada um numa aba só para o jogo, sem ser ao lado de uma conversa nem numa cópia.';
  const quantos = () => { if (Rede.direto) return ''; const n = Rede.fora(); return n === null ? '' : n ? `${n === 1 ? 'Uma pessoa está' : n + ' pessoas estão'} com o jogo aberto agora.` : SOZINHO(); };
  const SEM_SALA = window.claude ? 'Aqui dentro do Claude não dá para jogar junto. No site do jogo, dá.' : 'Este navegador não permite jogar junto. Tente no Chrome, Edge, Firefox ou Safari atualizado.';
  // Fora do Claude: o convite é um endereço com o código no fim (#sala=abcd)
  const CONVITE = ['Aperte Copiar convite e mande o endereço para o seu amigo.', 'Ele abre o endereço e escolhe: o jogo instalado no PC ou o navegador. Não precisa de conta.', 'Deixe o jogo aberto. O mundo está no seu aparelho: se você fechar, a sala fecha.'];
  const PC = window.IsekaiApp || null, enderecoDe = c => PC || /\.github\.io$|\.netlify\.app$/.test(location.hostname) ? `${PC ? PC.site : 'https://isekaisandbox.netlify.app'}/entrar/#sala=${c}` : location.href.split('#')[0] + '#sala=' + c, doEndereco = () => { const m = /^#sala=([a-z]{4})$/i.exec(location.hash); return m ? m[1].toLowerCase() : ''; };
  async function copiaConvite(b) {
    const u = enderecoDe(codigo), t = `Entra no meu mundo em Isekai Sandbox: ${u}`; if (PC && PC.compartilha) { PC.compartilha(t); return; } if (G.touch && navigator.share) try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch (x) { /* sem cópia */ } a.remove(); } b.textContent = ok ? 'Convite copiado' : u; setTimeout(() => { if (b.isConnected && ok) b.textContent = 'Copiar convite'; }, 2500);
  }
  // Dentro do Claude a sala não liga quem foi convidado de fora; o caminho para amigos é o site
  const NOSITE = ['Abra o jogo pelo site, fora do Claude. Lá entra quem tiver o código, sem conta.', 'Para continuar esta jornada lá: aqui, em Jornadas, aperte Levar. No site, em Jornadas, aperte Trazer jornada e cole.', 'No site, abra a sala em Jogar junto e mande o convite.'];
  function mandaMundo(a) {
    if (presentes().length >= MAX) { manda('U', a.c, 'cheia'); return; } const W = G.world; G.edDim[G.dim] = W.salvaEdits(); const ed = {}; for (const d in G.edDim) { const L = G.edDim[d]; if (L && L.length) ed[d] = L.map(([k, l]) => { const m = new Map(l), o = []; for (const [i, b] of m) o.push(i, b); return [k, o]; }); }
    const P = G.player, T = typeof Telas !== 'undefined' && Telas.mem || {}, palco = DIMS[G.dim] && DIMS[G.dim].key === 'palco', s = P.spawn || [P.x, P.y, P.z], via = {}; for (const k in T.via || {}) via[k] = T.via[k];
    Rede.grande(a.c, 'mundo', { v: VERSAO, seed: W.seed, modo: G.modo, t: r3(G.time), dias: G.dias, clima: typeof Clima !== 'undefined' ? Clima.tipo : null, dim: palco ? 0 : G.dim, pos: palco ? s : [r2(P.x), r2(P.y), r2(P.z)], yaw: r2(P.yaw), ed, lug: T.lug || {}, via, hist: Historia.grupo.foto(), con: [...Grupo.conhecidos], chefes: { feitos: Reg.kitChefe.registro.feitos, restaurados: Reg.kitChefe.registro.restaurados }, fim: G.flags.final || 0, id: ID_NAV + ':' + W.seed + (Saves.id > 1 ? ':' + Saves.id : '') });
  }

  // ================= visitar o mundo de alguém =================
  let chamado = '', base = null, visitaId = '', semGuardar = '', hospede = false;    // hospede: o mundo que está carregado é de outra pessoa
  const MEMO = 'veu.visitas.v1', copia = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
  async function entra(c) {
    chamado = ''; c = String(c || '').toLowerCase().replace(/[^a-z]/g, ''); if (papel || estado !== 'fora') return; if (c.length !== 4) { aviso_ = 'O código tem quatro letras.'; pinta(); return; }
    if (G.state !== 'titulo') G.salva(); if (!G.temSalvo()) { espera = c; G.abre('criador', { de: 'nova' }); return; } espera = ''; aviso_ = ''; papel = 'visita'; estado = 'entrando'; pct = 0; pend = []; pinta();
    try { if (!await Rede.entra(c)) { if (papel) falha(porque()); return; } codigo = c; let d = null; for (let i = 0; !d && i < 90; i++) { d = [...gente.values()].find(a => a.dono); if (!d) await new Promise(f => setTimeout(f, 100)); if (estado !== 'entrando') return; }
      if (!d) return falha('Nenhuma sala aberta com esse código agora.' + (Rede.direto || Rede.fora() ? '' : ' ' + SOZINHO())); if (presentes().length >= MAX) return falha('Essa sala já está cheia.'); manda('E', d.c); const t0 = agora(); let p0 = 0, tp = t0;
      while (estado === 'entrando' && pct < 1) { await new Promise(f => setTimeout(f, 250)); if (pct !== p0) { p0 = pct; tp = agora(); } if (agora() - tp > 20000) return falha('O mundo não chegou inteiro. Tente de novo.'); }
    } catch (e) { console.warn('entrar na sala', e); falha(erroDe(e)); }
  }
  Rede.ao.carga = (a, tipo, k) => { if (tipo === 'mundo' && estado === 'entrando') { pct = Math.min(.99, k); pinta(); } };
  Rede.ao.grande = (q, tipo, o) => { const a = gente.get(q.c); if (tipo !== 'mundo' || estado !== 'entrando' || !a || !a.dono) return; if (!o || !Number.isFinite(o.seed) || o.v !== VERSAO && !Rede.direto) return falha('O mundo não chegou inteiro. Tente de novo.'); pct = 1; pinta(); chegaMundo(a, o); };
  // A campanha é a do dono do mundo. O que é só meu nela (quem já conheci, o que já li lá) fica guardado por mundo visitado; livros lidos valem em qualquer lugar
  const livros = (L, daqui) => { const o = {}; for (const k in L || {}) if (k.startsWith('m:') === daqui) o[k] = L[k]; return o; }, vitorias = o => { const r = {}; for (const k in o || {}) if (Reg.chefe[k] && o[k]) r[k] = typeof o[k] === 'object' ? { n: num(o[k].n, 0, 999) | 0, eco: !!o[k].eco } : 1; return r; };
  function chegaMundo(a, o) {
    base = copia(Saves.le()); if (!base) return falha('Crie um personagem antes de entrar.'); const mesmo = a.nav && a.nav === ID_NAV, B = base, S = B.sis || {}, modo = o.modo === 'criativo' ? 'criativo' : 'aventura';
    semGuardar = mesmo ? 'navegador' : modo === 'criativo' && B.modo !== 'criativo' ? 'criativo' : ''; visitaId = texto(o.id, 40) + (Saves.id > 1 ? '#' + Saves.id : ''); const M = (store.get(MEMO) || {})[visitaId] || {}, dim = DIMS[o.dim | 0] ? o.dim | 0 : 0, ed = {};
    for (const d in o.ed || {}) if (DIMS[d]) ed[d] = (o.ed[d] || []).filter(q => Array.isArray(q) && /^-?\d{1,6},-?\d{1,6}$/.test(q[0]) && Array.isArray(q[1])).map(([k, l]) => { const L = []; for (let i = 0; i + 1 < l.length; i += 2) { const b = l[i + 1] | 0; if (l[i] >= 0 && l[i] < 65536 && blocoOk(b)) L.push([l[i] | 0, b]); } return [k, L]; });
    const pos = [0, 1, 2].map(i => num((o.pos || [])[i], i === 1 ? 1 : -2e6, i === 1 ? 400 : 2e6, i === 1 ? 90 : 0)), via = {}; for (const k in o.via || {}) { const v = o.via[k]; if (v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z) && DIMS[v.dim]) via[k] = { nome: texto(v.nome, 60), dim: v.dim | 0, x: v.x, y: v.y, z: v.z, rot: num(v.rot, 0, 3) | 0, ...(chaveOk(v.lugar) ? { lugar: v.lugar } : {}) }; }
    const lug = {}; for (const k in o.lug || {}) if (chaveOk(k)) lug[k] = 1; const Hc = Historia.grupo.limpa(o.hist), Hm = M.hist || {}, con = (Array.isArray(o.con) ? o.con : []).filter(k => chaveOk(k) && Grupo.ficha[k]), C0 = M.comp || {}, H = { ...Hc, lidos: { ...livros(S.historia && S.historia.lidos, false), ...Hm.lidos }, visto: { ...Hm.visto, ...Hc.visto }, rastro: Hm.rastro && Hc.m[Hm.rastro] && Hc.m[Hm.rastro].e !== 'feita' ? Hm.rastro : Hc.rastro };
    const fl = {}; for (const k in B.flags || {}) if (!/^bau:/.test(k)) fl[k] = B.flags[k]; for (const k of M.bau || []) fl[k] = 1; delete fl.final; if (o.fim === 'ficar' || o.fim === 'voltar') fl.final = o.fim;
    const s = { v: 1, seed: o.seed, dim, modo, t: num(o.t, 0, 1, .3), dias: num(o.dias, 0, 1e6) | 0, flags: fl, bag: copia(B.bag), ed, P: { ...copia(B.P), x: pos[0], y: pos[1] + .05, z: pos[2], yaw: num(o.yaw, -1e4, 1e4), pitch: 0, fly: false, spawn: pos.map(piso) },
      sis: { ...(S.rpg ? { rpg: { ...copia(S.rpg), mundo: M.loja } } : {}), historia: H, companheiros: { ...copia(C0), con, campo: [] }, ...(S.invocacao ? { invocacao: copia(S.invocacao) } : {}), ...(S.titulo ? { titulo: copia(S.titulo) } : {}),
        chefes: { feitos: vitorias(o.chefes && o.chefes.feitos), restaurados: Object.fromEntries(Object.keys(o.chefes && o.chefes.restaurados || {}).filter(chaveOk).map(k => [k, 1])), quedas: {}, dragao: null }, ...(S.veiculos ? { veiculos: { ...copia(S.veiculos), est: null, bal: null } } : {}), telas: { ...copia(S.telas || {}), exp: M.exp || {}, lug: { ...lug, ...(M.lug || {}) }, obras: M.obras || {}, via: { ...via, ...(M.via || {}) } }, clima: { tipo: chaveOk(o.clima) || 'limpo', prox: 9999 } } };
    // o save de casa fica parado em `base`; daqui em diante quem escreve nele é guarda()
    Reg.titulo.visita(s, () => { hospede = true; ligaCampanha('visita'); }, () => { if (papel !== 'visita') return; estado = 'dentro'; comecou(); const L = pend || []; pend = null; for (const m of L) leBlocos(m); manda('R', a.c); G.aviso(`Você está no mundo de ${a.nome}. As missões agora são do grupo.`, 'grupo'); if (semGuardar === 'navegador') G.aviso('Teste no mesmo navegador: o que você ganhar aqui não fica salvo.', 'dica'); else if (semGuardar === 'criativo') G.aviso('Mundo criativo: o que você pegar aqui fica aqui.', 'dica'); pinta(); });
  }
  // Salvar durante a visita: o personagem segue para o save de casa; mundo, posição, mapa e baús de casa continuam como estavam
  function guarda(s) {
    const S = s.sis || {}, id = visitaId, T = S.telas || {}; if (id) { const M = store.get(MEMO) || {}; M[id] = { t: Date.now(), bau: Object.keys(s.flags || {}).filter(k => /^bau:/.test(k)), exp: T.exp, lug: T.lug, obras: T.obras, via: T.via, loja: S.rpg && S.rpg.mundo, comp: S.companheiros, hist: S.historia && { lidos: livros(S.historia.lidos, true), visto: S.historia.visto, rastro: S.historia.rastro } }; const L = Object.keys(M).sort((a, b) => M[b].t - M[a].t); for (const k of L.slice(6)) delete M[k]; store.set(MEMO, M); }
    if (!base || semGuardar) return true; if (Saves.grava(casa(s))) return true; if (!G.avisou || G.t - G.avisou > 240) { G.avisou = G.t || 1; G.aviso(Saves.falha()); } return false;
  }
  function casa(s) {
    const B = base, r = copia(B), S = s.sis || {}, R = r.sis = r.sis || {}; for (const k of ['hpMax', 'mana', 'manaMax', 'vigorMax', 'nivel', 'xp', 'moedas', 'sel', 'equip', 'visual', 'hp']) r.P[k] = s.P[k]; r.bag = s.bag; const fl = {}; for (const k in s.flags || {}) if (!/^bau:/.test(k)) fl[k] = s.flags[k]; for (const k in B.flags || {}) if (/^bau:/.test(k)) fl[k] = B.flags[k]; delete fl.final; if (B.flags && B.flags.final) fl.final = B.flags.final; r.flags = fl;
    if (S.rpg) R.rpg = { ...S.rpg, mundo: B.sis && B.sis.rpg && B.sis.rpg.mundo }; if (S.invocacao) R.invocacao = S.invocacao; if (S.titulo) R.titulo = S.titulo;
    if (S.historia) R.historia = { ...(R.historia || { m: {}, flags: {} }), lidos: { ...(R.historia && R.historia.lidos), ...livros(S.historia.lidos, false) } };
    if (S.veiculos) R.veiculos = { ...(R.veiculos || {}), lib: S.veiculos.lib, ult: S.veiculos.ult, vari: S.veiculos.vari, dicas: S.veiculos.dicas };
    if (S.telas) R.telas = { ...(R.telas || {}), bichos: S.telas.bichos, livros: S.telas.livros, novo: S.telas.novo, vistos: S.telas.vistos }; return copia(r);
  }
  // Sair. Dono: fecha a sala e segue jogando. Visita: guarda o personagem e volta para casa
  function sai(motivo) {
    if (!papel) return; if (papel === 'dono') { manda('Z'); Rede.passo(); Rede.anuncia(null); setTimeout(() => { if (papel === 'dono') fim(motivo); }, 350); estado = 'saindo'; pinta(); return; } if (estado !== 'dentro') { falha(motivo || ''); return; } fim(motivo);
  }
  function fim(motivo) {
    const era = papel, volta_ = hospede; if (volta_ && estado === 'dentro' && G.state !== 'titulo') G.salva(); if (era === 'visita' && Rede.dentro) { manda('W'); Rede.passo(); } Rede.sai(); if (era === 'dono') { Rede.anuncia(null); Historia.grupo.desliga(); } limpaTudo(); papel = ''; estado = 'fora'; aviso_ = motivo || ''; if (Reg.kitChefe.luta && Reg.kitChefe.luta.assiste) Reg.kitChefe.encerra('fuga');
    if (volta_) { const v = Saves.le() || base; base = null; visitaId = ''; Reg.titulo.paraCasa(v, () => { hospede = false; Historia.grupo.desliga(); }); if (motivo) setTimeout(() => G.aviso(motivo, 'aviso'), 2500); } else if (motivo && G.state !== 'titulo') G.aviso(motivo, 'aviso'); pinta();
  }
  // "Salvar e sair" da pausa. true = a visita já cuidou da volta
  function paraTitulo() { if (papel === 'visita') { sai(); return true; } if (papel === 'dono') { manda('Z'); Rede.passo(); fim(); } return false; }
  function criou() { if (!espera) return; const c = espera; espera = ''; G.salva(); setTimeout(() => { G.abre('juntos'); entra(c); }, 300); }
  function vaiAte(a) { const p = a.p; if (!p || G.chefe || p.f & 32) return; Telas.viaja(G, null, { x: p.x, y: p.y, z: p.z, dim: p.dim, nome: a.nome }); }

  // ================= na tela: nomes sobre a cabeça e recados =================
  let raiz = null, nomes = null, log = null, campo = null; const pv = {};
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  function monta() {
    raiz = el('div'); raiz.id = 'juntos-hud'; nomes = el('div', 'jn-nomes'); log = el('div', 'jn-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite'); campo = el('input', 'jn-campo'); campo.type = 'text'; campo.maxLength = 140; campo.placeholder = 'Escreva e aperte Enter'; campo.setAttribute('aria-label', 'Recado para o grupo'); campo.hidden = true; campo.autocomplete = 'off';
    raiz.append(nomes, log, campo); document.body.append(raiz);
    campo.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { fala(campo.value); fechaCampo(); e.preventDefault(); } else if (e.key === 'Escape') { fechaCampo(); e.preventDefault(); } }); campo.addEventListener('blur', () => { if (!campo.hidden) fechaCampo(true); });
  }
  function abreCampo() { G.keys = {}; G.md = G.rd = false; G.tinha = false; campo.value = ''; campo.hidden = false; raiz.classList.add('escreve'); setTimeout(() => campo.focus({ preventScroll: true }), 0); } function fechaCampo(so) { campo.hidden = true; raiz.classList.remove('escreve'); if (!so) campo.blur(); if (document.pointerLockElement) G.tinha = true; else if (G.state === 'jogo') G.tranca(); }
  function diz(a, s, sis, quem, cor) { if (!log) return; const l = el('p'); if (quem) { const b = el('b', '', quem); b.style.color = cor; l.append(b, ' ', el('span', '', s)); } else { l.className = 'sis'; l.textContent = s; } l._t = G.t; log.append(l); while (log.children.length > 30) log.firstChild.remove(); }
  function rotulo(a) { const r = el('div', 'jn-nome'), b = el('b'), i = el('i'), u = el('u'), f = el('p'); i.append(u); r.append(f, b, i); r.style.setProperty('--cor', a.cor); r._b = b; r._u = u; r._f = f; nomes.append(r); return r; }
  const NOMES = 18;
  function andaNomes() {
    const pj = Reg.kitHud && Reg.kitHud.projeta, W = innerWidth, H = innerHeight, mostra = on() && G.state !== 'titulo' && G.state !== 'cena' && !document.body.classList.contains('semhud'); raiz.classList.toggle('on', mostra); if (!mostra || !pj) return; log.classList.toggle('aberto', !campo.hidden || G.tela === 'recado');
    for (const l of log.children) l.classList.toggle('velho', G.t - l._t > 11 || G.t < l._t - 1);
    // com muita gente junta, só os nomes de quem está mais perto (e de quem está falando)
    const N = [...gente.values()]; if (N.length > NOMES) { const P = G.player, d = a => a.fala && a.fala.t > G.t ? -1 : a.ent ? hyp(a.ent.x - P.x, a.ent.z - P.z) : 1e9; for (const a of N) a._d = d(a); N.sort((a, b) => a._d - b._d); for (const a of N.splice(NOMES)) if (a.rot) a.rot.hidden = true; }
    for (const a of N) {
      const e = a.foi ? null : a.ent; let v = false; if (e && !a.escondido) { pj(G, e.x, e.y + (a.veic ? 2.5 : 2.25), e.z, pv); v = pv.frente && pv.d < 90 && pv.x > -100 && pv.x < W + 100 && pv.y > -60 && pv.y < H + 60; }
      if (!v) { if (a.rot) a.rot.hidden = true; continue; } const r = a.rot || (a.rot = rotulo(a)); r.hidden = false; const p = a.p, sub = a.ausente ? ' (ausente)' : a.caido ? ' (caído)' : p.f & 16 ? ' (no menu)' : '', n = a.nome + sub; if (r._b.textContent !== n) r._b.textContent = n;
      const k = Math.round(clamp(p.hp / p.hpMax, 0, 1) * 100); if (r._k !== k) { r._k = k; r._u.style.width = k + '%'; r.classList.toggle('baixa', k < 30); } const fl = a.fala && a.fala.t > G.t ? a.fala.s : ''; if (r._f.textContent !== fl) r._f.textContent = fl; r.classList.toggle('fala', !!fl);
      r.style.transform = `translate(${pv.x.toFixed(1)}px,${pv.y.toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.2 - pv.d * .012, .66, 1.05).toFixed(2)})`;
    }
  }

  // ================= tela "Jogar junto" =================
  let te = null, teDe = '', tLista = 0;
  const botao = (t, cls, f) => { const b = el('button', 'botao ' + (cls || ''), t); b.type = 'button'; b.onclick = () => { if (G.snd) G.snd.play('ui_ok', { v: .7 }); f(b); }; return b; };
  function pinta() {
    if (!te) return; const c = te.querySelector('.conteudo'), foco = document.activeElement && c.contains(document.activeElement) ? document.activeElement.dataset.k : null, val = (c.querySelector('input') || {}).value || ''; c.replaceChildren(); const P = (t, cls) => { const p = el('p', cls, t); c.append(p); return p; };
    const passos = (tit, L, onde = c) => { const b = el('div', 'jn-passos'), o = el('ol'); for (const s of L) o.append(el('li', '', s)); b.append(el('h3', '', tit), o); onde.append(b); };
    if (aviso_ && aviso_ !== SEM_SALA) P(aviso_, 'jn-aviso').setAttribute('role', 'alert');
    if (estado === 'abrindo') P('Abrindo a sala…', 'jn-espera'); else if (estado === 'saindo') P('Fechando a sala…', 'jn-espera');
    else if (estado === 'entrando') { P(pct > 0 ? 'Recebendo o mundo…' : 'Procurando a sala…', 'jn-espera'); const b = el('div', 'jn-barra'), u = el('u'); u.style.width = Math.round(pct * 100) + '%'; b.append(u); c.append(b); const q = botao('Cancelar', 'fantasma', () => falha('')); q.dataset.k = 'cancela'; c.append(q); }
    else if (estado === 'dentro') {
      if (papel === 'dono') { const d = el('div', 'jn-cod'); d.append(el('small', '', 'Código da sala'), el('strong', '', codigo.toUpperCase().split('').join(' '))); c.append(d); if (Rede.direto) { const b = botao('Copiar convite', 'pri', copiaConvite); b.dataset.k = 'convite'; d.append(b); } else P('Dentro do Claude, amigos convidados de fora não conseguem entrar. Para jogar com eles, use o site do jogo.', 'jn-sub'); }
      else P(`Você está no mundo de ${([...gente.values()].find(a => a.dono) || { nome: 'alguém' }).nome}. O que for construído fica nesse mundo. O que você ganhar volta com você.`, 'jn-sub'); P(papel === 'dono' ? 'A campanha é uma só: missões, avanços e prêmios valem para todos, e ficam salvos no seu mundo.' : 'As missões são as da campanha do grupo. As do seu mundo ficam paradas, do jeito que você deixou.', 'jn-sub');
      const L = el('ul', 'jn-gente'); const li = (nome, cor, d, a) => { const i = el('li'), b = el('b', '', nome), s = el('small', '', d); b.style.color = cor; const q = el('span'); q.append(b, s); i.append(q); if (a) { const g = botao('Ir até lá', 'peq', () => vaiAte(a)); g.dataset.k = 'ir' + a.c; g.disabled = !!G.chefe || !a.p || G.state === 'titulo'; i.append(g); } L.append(i); };
      li(nomeMeu() + ' (você)', '#fff6d8', `Nível ${G.player.nivel || 1}${papel === 'dono' ? ' · dono do mundo' : ''}`); const longe = a => a.dono ? -1 : !a.p ? 1e9 : a.p.dim !== G.dim ? 1e8 : hyp(a.p.x - G.player.x, a.p.z - G.player.z); if (presentes().length > 5) P(`${presentes().length + 1} de ${MAX} pessoas na sala`, 'jn-sub'); for (const a of presentes().sort((x, y) => longe(x) - longe(y))) { const p = a.p, d = p && p.dim !== G.dim ? DIMS[p.dim] && DIMS[p.dim].nome || 'outro lugar' : p ? (n => `a ${n} ${n === 1 ? 'passo' : 'passos'}`)(Math.round(hyp(p.x - G.player.x, p.z - G.player.z))) : 'chegando'; li(a.nome, a.cor, `Nível ${p ? p.nivel : '?'} · ${a.ausente ? 'ausente' : d}${a.dono ? ' · dono do mundo' : ''}`, a); } c.append(L);
      if (!presentes().length) { P('Ninguém entrou ainda. ' + (Rede.fora() || !Rede.ligado || Rede.lado ? quantos() : ''), 'jn-sub'); if (papel === 'dono') passos('Como chamar um amigo', Rede.direto ? CONVITE : NOSITE); } const b = botao(papel === 'dono' ? 'Fechar a sala' : 'Voltar para o meu mundo', papel === 'dono' ? 'fantasma' : 'pri', () => sai()); b.dataset.k = 'sai'; c.append(b);
    } else if (Rede.motivo === 'sem') { P(SEM_SALA, 'jn-sub'); if (window.claude) passos('Para jogar com amigos', NOSITE); }
    else {
      // com mais de uma jornada, dá para escolher com qual jogar antes de abrir ou entrar
      const eu = G.state === 'titulo' && G.temSalvo() && Reg.titulo.partes(Saves.le()); if (eu) { const d = el('div', 'jn-eu'), q = el('span'); q.append(el('small', '', 'Você joga com'), el('b', '', eu.nome), el('small', '', [eu.nivel, eu.modo, eu.onde].filter(Boolean).join(' · '))); d.append(q); const t = botao('Trocar', 'peq', () => { G.fechaTela(); G.abre('jornadas', { de: 'juntos' }); }); t.dataset.k = 'troca'; if (Saves.lista().length > 1) d.append(t); c.append(d); }
      const A = el('div', 'jn-bloco'); A.append(el('h3', '', 'Abrir o meu mundo'), el('p', 'jn-sub', G.temSalvo() ? `Até ${MAX} pessoas. Os amigos entram no seu mundo, e tudo o que construírem fica nele.${Rede.direto ? '' : ' Dentro do Claude, amigos convidados de fora não conseguem entrar: para jogar com eles, use o site do jogo.'}` : 'Primeiro comece uma jornada. Depois você pode abrir o seu mundo aqui.')); const ab = botao('Abrir sala', 'pri', abre); ab.dataset.k = 'abre'; ab.disabled = !G.temSalvo() && G.state === 'titulo'; A.append(ab);
      const E = el('div', 'jn-bloco'); E.append(el('h3', '', 'Entrar no mundo de alguém')); const L = Rede.salas(); if (Rede.direto) E.append(el('p', 'jn-sub', chamado ? `Você recebeu um convite para a sala ${chamado.toUpperCase()}.` : 'Digite o código de quatro letras que o seu amigo passou, ou abra o convite que ele mandou.')); else if (!Rede.pronto) E.append(el('p', 'jn-sub', 'Procurando salas abertas…')); else if (!L.length) E.append(el('p', 'jn-sub', 'Nenhuma sala aberta agora. Quando um amigo abrir a dele, ela aparece aqui. ' + quantos()));
      if (L.length) { const u = el('ul', 'jn-gente'); for (const s of L.slice(0, 8)) { const i = el('li'), q = el('span'); q.append(el('b', '', `Mundo de ${s.n}`), el('small', '', `${s.m} · nível ${s.nv} · ${s.q} de ${MAX}`)); const b = botao('Entrar', 'peq', () => entra(s.c)); b.dataset.k = 'sala' + s.c; b.disabled = s.q >= MAX; i.append(q, b); u.append(i); } E.append(u); }
      const f = el('div', 'jn-form'), i = el('input', 'campo'); i.type = 'text'; i.maxLength = 6; i.placeholder = 'Código'; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'Código da sala'); i.value = val || chamado.toUpperCase(); i.dataset.k = 'cod'; i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); entra(i.value); } else if (e.key === 'Escape') i.blur(); }); const b = botao('Entrar com código', '', () => entra(i.value)); b.dataset.k = 'entra'; f.append(i, b); E.append(f); if (chamado) { b.classList.add('pri'); ab.classList.remove('pri'); c.append(E, A); } else c.append(A, E);
    }
    if (foco) { const q = c.querySelector(`[data-k="${foco}"]`); if (q) q.focus({ preventScroll: true }); }
  }
  Rede.ao.lista = () => { if (te && estado === 'fora' && agora() - tLista > 400) { tLista = agora(); pinta(); } };
  const navega = (r, k) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[k]; if (!d || !r) return false; const L = [...r.querySelectorAll('button:not([disabled]),input')].filter(b => b.offsetParent), i = L.indexOf(document.activeElement); const q = L[(i + d + L.length) % L.length] || L[0]; if (q) q.focus({ preventScroll: true }); return true; };
  const acionar = (r, k, e) => { if (k !== 'Enter' && k !== 'KeyE' && k !== 'NumpadEnter') return false; const b = document.activeElement; if (!b || b.tagName !== 'BUTTON' || !r || !r.contains(b)) return false; if (e) e.preventDefault(); b.click(); return true; };
  const volta = de => { G.fechaTela(); if (G.state === 'titulo') G.abre('titulo'); else if (de) G.abre(de); else G.fecha(); };
  Reg.tela.juntos = {
    abre(g, de) { teDe = typeof de === 'string' ? de : ''; te = el('section', 'tt juntos fundo-tela'); te.setAttribute('aria-label', 'Jogar junto'); const p = el('div', 'painel'); p.append(el('h2', 'titulo-tela', 'Jogar junto'), el('div', 'conteudo rola')); const f = el('footer'); f.append(botao('Voltar', 'fantasma', () => volta(teDe))); p.append(f); te.append(p); document.getElementById('telas').append(te); Rede.liga().then(pinta); pinta(); const b = te.querySelector('.conteudo button:not([disabled])') || te.querySelector('footer button'); if (b) b.focus({ preventScroll: true }); },
    fecha() { if (te) te.remove(); te = null; if (estado === 'fora') aviso_ = ''; }, tecla(g, k, e) { if (k === 'Escape') { volta(teDe); return true; } if (acionar(te, k, e)) return true; if (navega(te, k)) { if (e) e.preventDefault(); return true; } return true; }, modo() { pinta(); },
  };
  // Recados prontos, para quem está no controle ou no toque
  let re = null;
  Reg.tela.recado = {
    abre() { re = el('section', 'tt recado fundo-tela'); re.setAttribute('aria-label', 'Recado para o grupo'); const p = el('div', 'painel'); p.append(el('h2', 'titulo-tela', 'Recado')); const g = el('div', 'jn-frases'); for (const s of FRASES) g.append(botao(s, 'peq', () => { fala(s); G.fecha(); })); const f = el('div', 'jn-form'), i = el('input', 'campo'); i.type = 'text'; i.maxLength = 140; i.placeholder = 'Escreva um recado'; i.setAttribute('aria-label', 'Recado'); i.autocomplete = 'off'; const vai = () => { if (texto(i.value, 140)) { fala(i.value); G.fecha(); } }; i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); vai(); } else if (e.key === 'Escape') i.blur(); }); f.append(i, botao('Enviar', 'pri', vai)); p.append(g, f); const r = el('footer'); r.append(botao('Fechar', 'fantasma', () => G.fecha())); p.append(r); re.append(p); document.getElementById('telas').append(re); g.firstChild.focus({ preventScroll: true }); },
    fecha() { if (re) re.remove(); re = null; }, tecla(g, k, e) { if (k === 'Escape') { G.fecha(); return true; } if (acionar(re, k, e)) return true; if (navega(re, k)) { if (e) e.preventDefault(); return true; } return true; },
  };

  // ================= sistema =================
  // Multidão: desenha quem está mais perto, até o que o nível gráfico aguenta. Os outros continuam no mapa e na lista
  let tCorte = 0; const CABEM = { min: 12, baixa: 20, media: 34 };
  function corta() {
    if (G.t < tCorte && tCorte - G.t < 1) return; tCorte = G.t + .3; const L = [], P = G.player, max = (typeof Graf !== 'undefined' && CABEM[Graf.v('vida')]) || MAX; for (const a of gente.values()) { if (a.ent && !a.ent.fora) L.push(a.ent); for (const b of a.bon.values()) if (b.e.comp) L.push(b.e); }
    if (L.length > max) { const d = e => hyp(e.x - P.x, e.z - P.z) * (e.comp ? 1.5 : 1); L.sort((a, b) => d(a) - d(b)); } L.forEach((e, i) => { e.cortado = i >= max; });
  }
  let tDev = 0;
  Reg.sistema.push({ nome: 'juntos', ordem: 44, inicia(g) { G = g; monta(); addEventListener('pagehide', () => { if (papel === 'dono') { manda('Z'); Rede.passo(); } });
      const chega = () => { const c = doEndereco(); if (!c || !Rede.direto) return; history.replaceState(null, '', location.href.split('#')[0]); if (papel) return; chamado = c; const abreTela = () => { if (g.state === 'titulo' && g.tela === 'titulo') { g.fechaTela(); g.abre('juntos'); } else if (g.state === 'titulo') setTimeout(abreTela, 300); else aviso_ = ''; }; abreTela(); }; chega(); addEventListener('hashchange', chega); if (PC) PC.aoConvite(c => { location.hash = '#sala=' + c; }); },
    // Enter abre a escrita. O resto do teclado segue como sempre
    tecla(g, k, e) { if (k === 'Enter' && on() && g.state === 'jogo' && !g.tela) { if (e) e.preventDefault(); if (g.touch || Controle.on) g.abre('recado'); else abreCampo(); return true; } return false; },
    atualiza(g, dt) { if (!on()) return; for (const a of gente.values()) if (!a.foi) { andaPessoa(a, dt); andaBonecos(a, dt); } corta(); Historia.grupo.passo(dt); soltaObra(); cota = Math.max(0, cota - dt * 26); },
    hud() { if (raiz) andaNomes(); },
    devagar(g) {
      if (abreDepois && g.state === 'jogo' && g.ready) { abreDepois = false; g.abre('juntos'); abre(); } if (!on()) return; if (G.world.aoPor !== bloco) G.world.aoPor = bloco; const s = JSON.stringify(vesteMeu()); if (s !== vesteSig) mandaVeste(); if (meuNivel !== g.player.nivel) { meuNivel = g.player.nivel; anunciaSala(); }
      for (const [id, e] of meus) if (e.fora || e.morto && e.morto > 2) meus.delete(id); for (const [k, e] of largados) if (e.fora || !g.ents.list.includes(e)) largados.delete(k); if (++tDev % 5 === 0 && te && estado === 'dentro') pinta();
    },
    saiDim() { if (on()) while (obra.length) manda('B', G.dim, obra.splice(0, 90).join('')); for (const a of gente.values()) { a.ent = null; a.bon.clear(); } meus.clear(); }, novo() { for (const a of gente.values()) { a.ent = null; a.bon.clear(); } } });
  Bus.on('mundo', () => { if (G && papel === 'dono' && estado === 'dentro' && G.state === 'titulo') fim(); });
  return { Rede, gente, texto, abre, entra, sai, fala, corpos, vivos, fere, seco, efeito, cura, mata, luta, aparou, larga, pega, dorme, guarda, paraTitulo, criou, ninhoDeOutro, lutaDe, meus, abreCampo, _: { casa, limpaVisual, get base() { return base; } },
    get on() { return on(); }, get viva() { return on(); }, get visita() { return hospede; }, get papel() { return papel; }, get estado() { return estado; }, get codigo() { return codigo; }, get encena() { return encena; }, get espera() { return espera; }, get aviso() { return aviso_; }, get pct() { return pct; } };
})();
