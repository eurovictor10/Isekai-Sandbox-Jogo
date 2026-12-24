// Isekai Sandbox — modo criativo: as regras que o jogador liga e desliga, criar criaturas, ir a qualquer lugar e mandar no céu.
// A tela fica em js/telas/criativo.js; a mesma lista de regras aparece em Ajustes › Criativo.
'use strict';
/* Criativo.op             regras em vigor (só valem com G.modo === 'criativo'); Criativo.poe(chave, valor) muda uma delas
   Criativo.REGRAS         [{ k, nome, desc, min?, max?, passo?, fmt? }] sem min = chave de ligar
   Criativo.cria(tipo, o)  o: { n, nivel, elite, modo: 'normal'|'parado'|'amigo', em: {x,y,z} } → lista do que nasceu
   Criativo.luta(chefe)    começa a luta com um guardião onde o jogador está
   Criativo.carimbo        { tipo, ...o } enquanto o botão de usar cria em vez de usar · Criativo.solta() larga
   Criativo.vai({ x, z, y?, dim, nome, lugar? })   leva o jogador · Criativo.procura(tipo, ok) acha a construção mais perto
   paz, intocado, fatal, semMonstro, semBicho, semEvento, semRelogio: perguntas prontas para os outros arquivos */
const Criativo = (() => {
  const pct = v => String(v).replace('.', ',') + '×';
  const PADRAO = { atacam: true, imortal: true, mostra: true, fatal: false, semEspera: false, monstros: true, bichos: true, eventos: true, relogio: true, clima: '',
    atravessa: false, voo: 1, passo: 1, pulo: 1, alcance: 6.2 };
  const REGRAS = [
    { g: 'Luta', k: 'atacam', nome: 'Inimigos atacam', desc: 'Bichos, chefes e guardiões vêm atrás de você. Desligado, eles ignoram você' },
    { g: 'Luta', k: 'imortal', nome: 'Não perder vida', desc: 'Os golpes acertam e empurram, mas não ferem. Quedas e lava também não' },
    { g: 'Luta', k: 'mostra', nome: 'Mostrar o dano que levaria', desc: 'O número entre parênteses é a vida que o golpe tiraria' },
    { g: 'Luta', k: 'fatal', nome: 'Vencer com um golpe', desc: 'Guardiões ainda passam por cada fase' },
    { g: 'Luta', k: 'semEspera', nome: 'Magias sem espera', desc: 'Todas prontas de novo na mesma hora' },
    { g: 'Mundo', k: 'monstros', nome: 'Monstros surgem sozinhos', desc: '' },
    { g: 'Mundo', k: 'bichos', nome: 'Animais surgem sozinhos', desc: '' },
    { g: 'Mundo', k: 'eventos', nome: 'Acontecimentos', desc: 'Invasões, chuvas de estrelas, caravanas, rasgos no Véu' },
    { g: 'Mundo', k: 'relogio', nome: 'O tempo passa', desc: 'Desligado, a hora fica parada onde está' },
    { g: 'Movimento', k: 'atravessa', nome: 'Voar através das paredes', desc: 'Vale enquanto você voa' },
    { g: 'Movimento', k: 'voo', nome: 'Velocidade do voo', desc: '', min: .5, max: 8, passo: .5, fmt: pct },
    { g: 'Movimento', k: 'passo', nome: 'Velocidade a pé', desc: '', min: 1, max: 5, passo: .5, fmt: pct },
    { g: 'Movimento', k: 'pulo', nome: 'Força do pulo', desc: '', min: 1, max: 4, passo: .25, fmt: pct },
    { g: 'Movimento', k: 'alcance', nome: 'Alcance para construir', desc: 'Até onde você quebra e coloca blocos', min: 6.2, max: 40.2, passo: 2, fmt: v => Math.round(v) + ' blocos' },
  ];
  const op = { ...PADRAO }, hyp = Math.hypot, piso = Math.floor; let G = null, pontos = [], carimbo = null, chegando = null, seq = 0, tClima = 0, feitos = [];
  const cri = () => !!G && G.modo === 'criativo' && G.state !== 'titulo', visita = () => typeof Juntos !== 'undefined' && Juntos.on && Juntos.visita;
  const aviso = (t, tipo) => { if (G) G.aviso(t, tipo || 'info'); };

  function poe(k, v) {
    if (!(k in PADRAO)) return; op[k] = v; if (k === 'monstros' && !v) limpa('monstros', 200, true);
    if (k === 'atacam' && !v && cri()) for (const e of G.ents.list) if (e.alvo === G.player || e.alvo && e.alvo.pessoa) { e.alvo = null; e.bravo = 0; if (e.mente) { e.mente.m = 'calmo'; e.mente.visto = null; } }
    Bus.emit('regra-criativo', k, v);
  }

  // ================= criaturas =================
  const PACTO = () => typeof Invoca !== 'undefined' ? Object.keys(Invoca.ficha) : [];
  const FORA = /^(torreta|torreta_vapor|parafuso|grifo_|_)/, EXTRA = ['soldado'];
  // Tudo que dá para criar, com a parte da lista em que aparece
  function lista() {
    const P = new Set(PACTO()), L = []; for (const k in Reg.bicho) {
      if (!Telas.ehBicho(k) || FORA.test(k)) continue; const d = Reg.bicho[k];
      L.push({ k, nome: d.nome, g: P.has(k) ? 'pacto' : d.time === 'chefe' ? 'chefe' : d.time === 'monstro' ? 'monstro' : /^(baleia|dragao|dragao_longo|arraia_celeste|filhote_dragao|grifo)$/.test(k) ? 'lenda' : 'bicho' }); }
    L.push({ k: 'soldado', nome: 'Guarda do reino', g: 'pacto' }); return L;
  }
  // chão firme logo abaixo (ou acima) de um ponto; null = não há
  function chao(x, y, z, desce = 60) {
    const W = G.world, X = piso(x), Z = piso(z); for (let q = piso(y) + 3; q > y - desce && q > 0; q--) { const b = W.get(X, q - 1, Z); if (b < 0) return null; if (b > 0 && SOLID[b] && !W.solid(X, q, Z)) return q + (BLOCKS[b].h < 1 ? BLOCKS[b].h - 1 : 0); }
    return null;
  }
  function agua(x, y, z, r = 16) {
    const W = G.world; let m = null, md = 1e9; for (let dy = -8; dy <= 3; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const d = dx * dx + dz * dz + dy * dy * 2; if (d >= md) continue; const X = piso(x) + dx, Y = piso(y) + dy, Z = piso(z) + dz, b = W.get(X, Y, Z), c = W.get(X, Y - 1, Z); if (b > 0 && LIQ[b] === 1 && c > 0 && LIQ[c] === 1) { md = d; m = [X + .5, Y - .4, Z + .5]; } }
    return m;
  }
  function frente(d, alto = 0) { const P = G.player, s = -Math.sin(P.yaw), c = -Math.cos(P.yaw); return { x: P.x + s * d, y: P.y + alto, z: P.z + c * d }; }
  function cria(tipo, o = {}) {
    if (!cri()) return []; const d = Reg.bicho[tipo === 'soldado' ? 'gosma' : tipo]; if (!d) return []; const P = G.player, n = clamp(o.n || 1, 1, 20), gordo = d.w ?? .4, h = d.h || 1; let em = o.em;
    if (d.time === 'chefe') { luta(tipo, em); return []; }
    if (G.ents.list.length > 260) { aviso('Já há criaturas demais por perto. Tire algumas antes', 'aviso'); return []; }
    if (tipo === 'baleia' || tipo === 'dragao_longo') { if (!em || em.y < P.y + 12) em = { ...frente(tipo === 'baleia' ? 34 : 24), y: Math.max(P.y, G.world.top(piso(P.x), piso(P.z))) + (P.fly ? 0 : 16) }; }
    else if (!em) { em = frente(3 + gordo * 2.2 + Math.min(4, n * .3)); if (G.world.hit(em.x, em.y + .1, em.z, gordo, Math.min(h, 3)) && !d.voa) em = { ...frente(2 + gordo) }; }
    let { x, y, z } = em; const molhado = d.nasce && d.nasce.agua;
    if (molhado) { const a = agua(x, y, z); if (!a) { aviso(`${d.nome} precisa de água por perto`, 'aviso'); return []; } [x, y, z] = a; }
    else if (!d.voa) { const c = chao(x, y, z); if (c === null) { aviso('Não há chão embaixo para pôr ' + d.nome, 'aviso'); return []; } y = c; }
    else if (!o.em && tipo !== 'baleia') y += 1.2 + (P.fly ? 0 : gordo);
    let L = [];
    if (tipo === 'soldado') { for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = n > 1 ? 1.4 + n * .2 : 0, e = IA.soldado({ id: `cri${++seq}#0`, x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, rot: 0, posto: 'guarda', reino: o.reino || 'solaria' }); if (e) { e.guarda = null; L.push(e); } } }
    else if (PACTO().includes(tipo)) { const e = Invoca.chama(tipo, P, { x, y, z, vida: 1e6, extra: 1, quieto: 1 }); if (e && e.def) L.push(e); }
    else { const lv = o.nivel || (IA.nivelEm ? IA.nivelEm(x, z) : 1); L = IA.nasce(tipo, x, y, z, n, { nivel: lv, elite: false, ...(d.time === 'monstro' && op.atacam && (o.modo || 'normal') === 'normal' ? { alvo: P } : {}), ...(o.variante ? { variante: o.variante } : {}) }); if (o.elite) for (const e of L) if (e.time === 'monstro') IA.elite(e); }
    for (const e of L) {
      e.solto = 0; e.feito = 1; e.yaw = Math.atan2(e.x - P.x, e.z - P.z); feitos.push(e); if (o.modo === 'parado' && !e.invocado) { e.semIA = 1; e.alvo = null; e.vx = e.vy = e.vz = 0; e.est = 'parado'; }
      else if (o.modo === 'amigo' && e.time !== 'reino') { e.time = 'aliado'; e.alvo = null; }
    }
    if (!L.length) aviso('Não coube ali. Tente num lugar mais aberto', 'aviso'); else if (typeof Fx !== 'undefined') try { Fx.onda(x, y + .1, z, { cor: 0xffe08a, raio: 1.6 + gordo * 1.5 }); } catch (e) { /* só enfeite */ }
    return L;
  }
  function luta(k, em) {
    if (!cri() || !Reg.chefe[k]) return false; const K = Reg.kitChefe, P = G.player; if (visita() && Juntos.lutaDe && Juntos.lutaDe(k)) { aviso('Esse guardião já está lutando nesta sala', 'aviso'); return false; }
    if (K.luta) K.encerra('troca'); let p = em || frente(12); const y = chao(p.x, p.y, p.z, 90) ?? chao(P.x, P.y, P.z, 90); if (y === null) { aviso('Guardião precisa de chão. Pouse num lugar aberto e plano', 'aviso'); return false; }
    const m = { x: p.x, y, z: p.z, rot: 0, id: `cri${++seq}#0`, quem: k }; return !!K.comeca(k, m, { semCena: true });
  }
  // Tira criaturas de perto. quais: 'monstros' | 'bichos' | 'criados' | 'itens' | 'tudo'
  function limpa(quais, r = 90, quieto) {
    if (!G || !G.ents) return 0; const P = G.player; let n = 0; if (quais === 'tudo' && Reg.kitChefe.luta) Reg.kitChefe.encerra('fuga');
    for (const e of G.ents.list) {
      if (e.fora || e.morto || e.remoto || e.pessoa || e.comp || e.segue || e.pil || e.evento || e.deLuta || e.deArena || e.time === 'chefe' || /^(pip|humano|orbe)$/.test(e.tipo) && !e.feito || hyp(e.x - P.x, e.z - P.z) > r) continue;
      const item = e.tipo === 'item', dono = e.dono === P && !e.feito;
      if (quais === 'itens' ? item : !item && !dono && (quais === 'criados' ? e.feito : quais === 'monstros' ? e.time === 'monstro' : quais === 'bichos' ? e.time === 'neutro' && !e.def.intocavel || e.time === 'neutro' && e.feito : e.time === 'monstro' || e.time === 'neutro' || e.feito)) {
        n++; e.fora = true; if (!quieto && !item && n < 24 && typeof Fx !== 'undefined') Fx.solta('portal', e.x, e.y + e.h / 2, e.z, { n: .4 }); }
    }
    return n;
  }
  function derrota(r = 60) { let n = 0; const P = G.player; for (const e of [...G.ents.list]) if (!e.morto && !e.fora && e.time === 'monstro' && hyp(e.x - P.x, e.z - P.z) < r) { G.ents.mata(e, P); n++; } return n; }

  // ================= ir a qualquer lugar =================
  const gens = new Map(); let semente = null;
  const gen = dim => { if (dim === G.dim && G.world.gen) return G.world.gen; if (semente !== G.world.seed) { gens.clear(); semente = G.world.seed; } let g = gens.get(dim); if (!g) gens.set(dim, g = new Gen(G.world.seed, dim)); return g; };
  // Pedra de viagem do lugar: é onde há chão livre e se chega de frente para ele
  function pedra(l, dim) {
    const g = gen(dim); try {
      const o = g.obra({ id: l.id || l.key, key: l.obra || l.key, x: l.x, y: l.y ?? g.altura(l.x, l.z), z: l.z, r: l.r, seed: l.seed, lugar: l.lugar || l });
      const V = o.marcas.filter(m => m.t === 'viagem').sort((a, b) => hyp(a.x - l.x, a.z - l.z) - hyp(b.x - l.x, b.z - l.z)); return V[0] || null;
    } catch (e) { return null; }
  }
  function vai(d) {
    if (!cri()) return false; const P = G.player, dim = d.dim ?? G.dim, g = gen(dim); let { x, y, z } = d; if (!isFinite(x) || !isFinite(z)) return false; x = clamp(x, -2e5, 2e5); z = clamp(z, -2e5, 2e5);
    if (Reg.kitChefe.luta) Reg.kitChefe.encerra('fuga'); if (typeof Veiculos !== 'undefined' && Veiculos.atual) try { Veiculos.desce({ guarda: true }); } catch (e) { console.error(e); }
    if (d.lugar) { const m = pedra(d.lugar, dim); if (m) { x = m.x; y = m.y; z = m.z; } }
    const exato = y !== undefined && y !== null && isFinite(y) && !d.lugar; if (!exato && !(d.lugar && y !== undefined)) { y = g.altura(x, z) + 1; if (dim === 0) y = Math.max(y, SEA + 1); }
    if (dim === DIM.astral && y < 4) { const L = g.astrais(x, z, 220).sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z)); if (L[0] && !exato) { x = L[0].x; z = L[0].z; y = g.altura(x, z) + 1; } else if (!exato) y = 120; }
    y = clamp(y, 2, CH - 4); carimbo = null; chegando = { x, y, z, dim, exato: exato && !d.solo, t: G.t };
    if (!Telas.viaja(G, null, { x, y, z, dim, nome: d.nome || `${Math.round(x)}, ${Math.round(z)}` })) { chegando = null; return false; } return true;
  }
  // Chegou: confere se há mesmo onde pisar; sem chão, fica voando em vez de cair
  function ajeita() {
    const c = chegando, P = G.player, W = G.world; chegando = null; if (!c || !cri()) return;
    if (c.exato) { P.x = c.x; P.y = c.y; P.z = c.z; P.vx = P.vy = P.vz = 0; P.fly = true; if (W.hit(P.x, P.y, P.z, P.w, P.h)) sobe(); return; }
    const longe = Math.abs(P.y - c.y) > 24, cai = () => chao(P.x, P.y + 1, P.z, 14) === null || LIQ[Math.max(0, W.em(P.x, P.y - .2, P.z))];
    if (longe || W.hit(P.x, P.y + .02, P.z, P.w, P.h) || cai()) {
      for (let r = 0; r < 26; r++) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i / 12 * 6.283 + r, X = piso(c.x + Math.cos(a) * r) + .5, Z = piso(c.z + Math.sin(a) * r) + .5, y = chao(X, c.y + 10, Z, 26);
        if (y !== null && !W.hit(X, y + .05, Z, P.w, P.h) && !LIQ[Math.max(0, W.em(X, y + .2, Z))]) { P.x = X; P.y = y + .06; P.z = Z; P.vy = 0; P.fly = false; return; } }
      P.x = c.x; P.y = c.y + 3; P.z = c.z; P.vy = 0; P.fly = true; if (W.hit(P.x, P.y, P.z, P.w, P.h)) sobe(); return;
    }
    P.fly = false;
  }
  // Ficou dentro da parede (desligou o atravessar, por exemplo): sai pelo vão livre mais perto para cima
  function sobe() { const P = G.player, W = G.world; for (let y = piso(P.y) + 1; y < CH + 4; y++) if (!W.hit(P.x, y + .02, P.z, P.w, P.h)) { P.y = y + .02; P.vy = 0; return true; } return false; }
  const TIPOS = dim => { const g = gen(dim); return g.tipos ? g.tipos().map(n => n.k) : []; };
  // Construção sorteada mais perto, olhada em anéis e em pedaços para não travar. ok(ponto | null)
  let busca = 0;
  function procura(tipo, dim, ok) {
    const g = gen(dim), n = g.tipos().find(q => q.k === tipo), eu = ++busca, P = G.player, cx = dim === G.dim ? P.x : 0, cz = dim === G.dim ? P.z : 0; if (!n) { ok(null); return; }
    const gx = piso(cx / n.G), gz = piso(cz / n.G), visto = Telas.ultimaBusca === tipo ? Telas.buscaVista || (Telas.buscaVista = new Set()) : (Telas.ultimaBusca = tipo, Telas.buscaVista = new Set()); let r = 0;
    const passo = () => {
      if (eu !== busca) return; const t = performance.now();
      while (performance.now() - t < 12) {
        const L = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const c = g.candidata(n, gx + i, gz + j); if (c && !visto.has(c.id) && g.vence(c)) L.push(c); }
        if (L.length) { L.sort((a, b) => hyp(a.x - cx, a.z - cz) - hyp(b.x - cx, b.z - cz)); visto.add(L[0].id); ok(L[0]); return; } if (++r > 24) { if (visto.size) { visto.clear(); r = 0; continue; } ok(null); return; }
      }
      setTimeout(passo, 0);
    }; passo();
  }

  // ================= céu e relógio =================
  function hora(t) { t = ((t % 1) + 1) % 1; if (visita()) { Juntos.dorme(t); aviso('Pedido enviado ao dono do mundo', 'info'); } G.time = t; }
  function clima(q, segura) { if (visita()) { aviso('Só o dono do mundo muda o tempo', 'aviso'); return; } op.clima = segura ? q : ''; tClima = 0; Clima.muda(q, 3); }
  function evento(k) {
    if (visita()) { aviso('Só o dono do mundo começa um acontecimento', 'aviso'); return false; } if (G.dim !== 0) { aviso('Os acontecimentos são de Auren', 'aviso'); return false; }
    if (Vida.evento) Vida.encerra(false); const P = G.player, em = frente(26), y = chao(em.x, Math.max(P.y, G.world.top(piso(em.x), piso(em.z)) + 1), em.z, 90); let E = null;
    if (/lua_rubra|chuva_estrelas/.test(k)) { if (G.time > .23 && G.time < .8) G.time = .82; E = Vida.inicia(k, { x: P.x, y: P.y, z: P.z, segue: 1 }); }
    else E = Vida.inicia(k) || (y !== null && /rasgo|baleia/.test(k) ? Vida.inicia(k, { x: em.x, y, z: em.z }) : null);
    if (!E) aviso({ invasao: 'A invasão precisa de uma vila por perto. Vá a uma em Lugares', caravana: 'A caravana precisa de uma estrada por perto', festival: 'O festival acontece em Hanamori ou numa Vila das Cerejeiras' }[k] || 'Aqui não há espaço para isso', 'aviso');
    return !!E;
  }

  // ================= o que o jogador recebe =================
  function pega(id, n = 1, o = {}) {
    const P = G.player, it = thing(id); if (!it) return 0; if (o.m || o.e || o.af && o.af.length) {
      const s = { id, n: 1 }; if (it.dur) s.d = it.dur; if (o.m) s.m = o.m; if (o.e) s.e = o.e; if (o.af && o.af.length) s.af = o.af.map(q => [...q]); const B = P.bag.s, i = B.findIndex(q => !q); if (i < 0) return 0; B[i] = s; Bus.emit('mochila'); RPG.recalcula(); return 1; }
    return n - P.bag.add(id, n);
  }
  // Põe na mão: troca de lugar com o que estiver na casa escolhida
  function naMao(id, n, o) {
    const P = G.player, B = P.bag.s; let i = o && (o.m || o.e) ? -1 : B.findIndex(s => s && s.id === id); if (i < 0) { if (!pega(id, n, o)) { const s = B[P.sel]; B[P.sel] = null; if (!pega(id, n, o)) B[P.sel] = s; }
      for (let j = B.length - 1; j >= 0; j--) if (B[j] && B[j].id === id && (!o || !o.m && !o.e || B[j].m === o.m && B[j].e === o.e)) { i = j; break; } }
    if (i >= 0 && i !== P.sel) { const a = B[P.sel]; B[P.sel] = B[i]; B[i] = a; } Bus.emit('mochila'); Bus.emit('escolheu', P.sel); return i >= 0;
  }
  function aprende() { const P = G.player; for (const k in Reg.no) P.nos[k] = Reg.no[k].max || 1; RPG.recalcula(); Bus.emit('aprendeu', Object.keys(Reg.no)[0], 1); }
  function nivel(n) { const P = G.player; P.nivel = clamp(Math.round(n), 1, RPG.MAX); P.xp = 0; RPG.recalcula(); P.hp = P.hpMax; P.mana = P.manaMax; P.vigor = P.vigorMax; }
  function encaixa(casa, k) { const P = G.player; if (casa === 4) P.suprema = k; else { const j = P.magias.indexOf(k); if (j >= 0) P.magias[j] = P.magias[casa]; P.magias[casa] = k; } Bus.emit('magias', P.magias, P.suprema); }

  // ================= sistema =================
  const usa0 = Player_ => { const u = Player_.prototype.usa; Player_.prototype.usa = function () { if (carimbo && this.G.modo === 'criativo') { if (this.soltou === false && G.t - (this.tCar ?? -9) < .3) return true; this.tCar = G.t; this.soltou = false; carimba(); return true; } return u.call(this); }; };
  function carimba() {
    const c = G.cam0, d = G.camDir, W = G.world, h = W.ray(c[0], c[1], c[2], d[0], d[1], d[2], 70), t = h ? h.t : 26, em = { x: c[0] + d[0] * t + (h ? h.n[0] * .6 : 0), y: c[1] + d[1] * t + (h ? h.n[1] * .1 : 0), z: c[2] + d[2] * t + (h ? h.n[2] * .6 : 0) };
    const L = cria(carimbo.tipo, { ...carimbo, em }); if (L.length) { G.player.sw = 1; Telas.som('invoca', { v: .4 }); }
  }
  Reg.sistema.push({ nome: 'criativo', ordem: 43,
    inicia(g) { G = g; usa0(Player);
      Bus.on('viajou', () => { if (chegando) ajeita(); }); Bus.on('mundo', () => { gens.clear(); }); },
    novo() { Object.assign(op, PADRAO); pontos = []; carimbo = chegando = null; feitos = []; },
    comeca(g) { if (g.modo === 'criativo') convida(); },
    salva(g) { if (g.modo !== 'criativo') return undefined; const o = {}; for (const k in PADRAO) if (op[k] !== PADRAO[k]) o[k] = op[k]; return { op: o, pontos }; },
    carrega(g, s) { Object.assign(op, PADRAO); if (!s || g.modo !== 'criativo') return; for (const k in s.op || {}) if (k in PADRAO && typeof s.op[k] === typeof PADRAO[k]) op[k] = s.op[k]; pontos = Array.isArray(s.pontos) ? s.pontos.slice(0, 60) : []; },
    tecla(g, k) { if (carimbo && g.state === 'jogo' && !g.tela && k === 'Escape') { carimbo = null; aviso('Parou de criar', 'info'); return true; } return false; },
    // botão do meio: põe na mão o bloco que está na mira, como no Minecraft
    rato(g, b, desce) { if (b !== 1 || !desce || !cri()) return false; const h = g.aim && g.aim.h; if (!h) return true; let id = h.b; const B = BLOCKS[id]; if (B && B.dir) id = ID[B.key.replace(/_\d$/, '_0')] ?? id; naMao(id, 1); return true; },
    atualiza(g) { if (!cri()) { carimbo = null; return; } const P = g.player; if (g.ready && g.state === 'jogo' && !(P.fly && op.atravessa) && !P.montado && !P.agachado && g.world.hit(P.x, P.y + .05, P.z, P.w * .8, P.h * .9)) { if ((g._preso = (g._preso || 0) + 1) > 3) { g._preso = 0; sobe(); } } else g._preso = 0; },
    devagar(g) {
      if (!cri()) return; const P = g.player; feitos = feitos.filter(e => { if (e.fora || e.morto) return false; if (hyp(e.x - P.x, e.z - P.z) > 320) { e.fora = true; return false; } return true; });
      if (op.clima && !visita()) { tClima += .4; if (Clima.tipo !== op.clima || tClima > 150) { tClima = 0; Clima.muda(op.clima, 3); } }
    },
    saiDim() { feitos = []; carimbo = null; } });
  const convida = () => setTimeout(() => { if (cri() && G.state === 'jogo') aviso(G.touch ? 'Modo criativo: toque no botão da estrela para criar, viajar e mudar as regras' : Controle.on ? `Modo criativo: ${Controle.nome('magia')} com ${Controle.nome('corre')} abre o painel` : 'Modo criativo: U abre o painel para criar, viajar e mudar as regras', 'dica'); }, 6000);

  const tem = f => ({ get: f, enumerable: true }), C = { op, PADRAO, REGRAS, poe, lista, cria, luta, limpa, derrota, vai, procura, tipos: TIPOS, pedra, gen, hora, clima, evento, pega, naMao, aprende, nivel, encaixa, convida, frente,
    solta() { carimbo = null; }, get carimbo() { return carimbo; }, set carimbo(v) { carimbo = v; }, get pontos() { return pontos; }, set pontos(v) { pontos = v; }, get visita() { return visita(); }, get feitos() { return feitos; } };
  Object.defineProperties(C, { on: tem(cri), paz: tem(() => cri() && !op.atacam), intocado: tem(() => cri() && op.imortal && !op.atacam), fatal: tem(() => cri() && op.fatal), semMonstro: tem(() => cri() && !op.monstros), semBicho: tem(() => cri() && !op.bichos),
    semEvento: tem(() => cri() && !op.eventos), semRelogio: tem(() => cri() && !op.relogio) });
  return C;
})();
