// Isekai Sandbox — laço principal, estados, câmera, entrada e salvamento. Os sistemas (Reg.sistema) se penduram aqui.
'use strict';
const AJUSTES = 'veu.ajustes.v1', $ = i => document.getElementById(i), $$ = q => [...document.querySelectorAll(q)];
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); store.cheio = false; return true; } catch (e) { store.cheio = /quota/i.test(e && e.name || '') || !!e && e.code === 22; return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
/* Jornadas salvas neste navegador. A primeira mora na chave de sempre; as outras levam um número no fim.
   Cada aba aberta lembra qual jornada é a sua (id), então duas abas com jornadas diferentes não gravam uma por cima da outra. */
const Saves = (() => {
  const BASE = 'veu.mundo.v1', IND = 'veu.saves.v1', VIS = 'veu.visitas.v1', MAX = 8; let id = 1;
  const chave = n => n === 1 ? BASE : `${BASE}.${n}`, todas = [...Array(MAX)].map((_, i) => i + 1), cru = n => { try { return localStorage.getItem(chave(n)); } catch (e) { return null; } };
  const le = (n = id) => { const s = store.get(chave(n)); return s && s.v === 1 ? s : null; }, indice = () => { const i = store.get(IND) || {}; return { ativo: i.ativo | 0 || 1, copias: i.copias || {} }; };
  const marca = f => { const i = indice(), a = JSON.stringify(i); f(i); if (JSON.stringify(i) !== a) store.set(IND, i); };
  // da mais recente para a mais antiga
  const lista = () => todas.map(n => ({ id: n, s: le(n) })).filter(q => q.s).sort((a, b) => (b.s.q || 0) - (a.s.q || 0) || a.id - b.id);
  const livre = () => todas.find(n => cru(n) === null) || todas.find(n => !le(n)) || 0;
  return {
    MAX, le, lista, livre, get id() { return id; }, copiada: n => !!indice().copias[n],
    // ao abrir o jogo: a última usada nesta máquina; se ela sumiu, a mais recente
    abre() { const a = indice().ativo; id = todas.includes(a) && le(a) ? a : (lista()[0] || { id: 1 }).id; return le(); },
    usa(n) { id = n; marca(i => { i.ativo = n; }); },
    // reserva a vaga; ela só entra na lista quando o mundo novo for salvo
    nova() { const n = livre(); if (!n) return false; id = n; marca(i => { delete i.copias[n]; }); return true; },
    grava(s) { s.q = Date.now(); const ok = store.set(chave(id), s); if (ok) { marca(i => { i.ativo = id; }); Bus.emit('gravou', id); } return ok; },
    muda(s) { return store.set(chave(id), s); },
    copia(n) { const v = cru(n), m = livre(); if (!v || !m) return 0; try { localStorage.setItem(chave(m), v); } catch (e) { return 0; } marca(i => { i.copias[m] = 1; }); return m; },
    // A jornada como texto, para levar a outro navegador: JSON comprimido em base64, com uma marca na frente
    async texto(n) { const v = cru(n); if (!v || !le(n)) return ''; const b = new Uint8Array(await new Response(new Blob([v]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8190) s += btoa(String.fromCharCode(...b.subarray(i, i + 8190))); return 'ISEKAI1:' + s; },
    // Devolve a vaga em que a jornada entrou, ou 'cheio', 'espaco', 'ruim'. em: vaga a substituir · q: quando ela foi jogada
    async recebe(t, { em, q } = {}) {
      t = String(t || '').replace(/\s+/g, ''); if (!t.startsWith('ISEKAI1:') || t.length > 6e6) return 'ruim'; let s; try { const c = atob(t.slice(8)), b = Uint8Array.from(c, q => q.charCodeAt(0)); s = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); } catch (e) { return 'ruim'; }
      const ok = s && s.v === 1 && Number.isFinite(s.seed) && s.P && [s.P.x, s.P.y, s.P.z].every(Number.isFinite) && (!s.ed || typeof s.ed === 'object') && (!s.bag || Array.isArray(s.bag)); if (!ok) return 'ruim'; const m = em || livre(); if (!m) return 'cheio'; s.q = q || Date.now(); if (!store.set(chave(m), s)) return 'espaco'; marca(i => { delete i.copias[m]; }); return m;
    },
    apaga(n) {
      Bus.emit('apagou', n); store.del(chave(n)); marca(i => { delete i.copias[n]; }); const M = store.get(VIS); if (M) { for (const k in M) if (n === 1 ? !k.includes('#') : k.endsWith('#' + n)) delete M[k]; store.set(VIS, M); }
      if (n === id) { const q = lista()[0]; id = q ? q.id : 1; marca(i => { i.ativo = id; }); }
    },
    tamanho() { let t = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); t += k.length + (localStorage.getItem(k) || '').length; } } catch (e) { /* sem acesso */ } return t; },
    falha: () => store.cheio ? 'O espaço de salvar deste navegador acabou. No menu inicial, apague uma jornada em Jornadas.' : 'Este navegador não deixa salvar o mundo',
  };
})();
const TESTE = /[?&]teste/.test(location.search);

class Game {
  constructor() {
    const touch = matchMedia('(pointer:coarse)').matches; this.opt = Object.assign({ qual: touch ? 'baixa' : 'alta', sens: 100, fov: 70, som: 80, mus: 60, voz: 70, inv: false, fps: false, cam: 1, tremor: true, numeros: true }, store.get(AJUSTES)); if (TESTE) this.test = true;
    this.state = 'titulo'; this.tela = null; this.modo = 'aventura'; this.dim = 0; this.time = .32; this.t = 0; this.dias = 0; this.cam0 = [0, 100, 0]; this.camDir = [0, 0, -1]; this.keys = {}; this.joy = [0, 0]; this.aim = { h: null, e: null }; this.cam3 = this.opt.cam; this.camD = 4.6; this.tremor = 0; this.flags = {}; this.edDim = {}; this.mult = 1; this.pl = []; this.auto = { n: 0, s: 0 }; this.slow = 0; this.erros = {};
    this.sky = skyAt(this.time, 0); this.snd = new Sound(); Graf.liga(this.opt); this.R = new Renderer($('tela')); this.world = new World(this.R); this.ents = new Ents(this); this.player = new Player(this); Reg.sistema.sort((a, b) => (a.ordem || 50) - (b.ordem || 50)); this.sis = {}; for (const s of Reg.sistema) this.sis[s.nome] = s; this.aplica(); this.entrada();
  }
  // Chama um gancho em todos os sistemas. Um sistema que falha 5 vezes no mesmo gancho é desligado, sem derrubar o jogo.
  sist(g, ...a) { for (const s of Reg.sistema) { if (!s[g] || (s.off && s.off[g])) continue; try { if (s[g](this, ...a) === true && g === 'tecla') return true; } catch (e) { const k = s.nome + '.' + g, n = this.erros[k] = (this.erros[k] || 0) + 1; if (n < 4) console.error('sistema ' + k, e); if (n >= 5) (s.off = s.off || {})[g] = true; } } return false; }
  aplica(k) { const O = this.opt; document.body.classList.toggle('simples', Graf.v('simples')); if (!k || k === 'qual') { this.R.quality(O.qual); this.R.dyn = 1; } else { if (k === 'g_r') this.R.quality(); if (/^g_/.test(k) && !Graf.v('auto')) this.R.dyn = 1; } this.snd.vol = O.som / 100; this.snd.mus = O.mus / 100; this.snd.levels(); store.set(AJUSTES, O); this.sist('ajustes', k); }
  async boot() { await this.R.textures(p => carga(.45 + p * .15)); this.sist('inicia'); this.carrega(Saves.abre()); requestAnimationFrame(t => this.loop(t)); this.sist('pronto'); Bus.emit('pronto'); }
  temSalvo() { return !!Saves.le(); }

  // ---------- mundos ----------
  novoPlayer() { const P = this.player = new Player(this); P.visual = store.get('veu.visual.v1') || null; return P; }
  carrega(s) {
    this.vaga = Saves.id; const P = this.novoPlayer(); this.ents.limpa(true); this.salvo = s; this.flags = s ? s.flags || {} : {}; this.edDim = s ? s.ed || {} : {}; this.dim = s ? s.dim : 0; this.modo = s ? s.modo : 'aventura'; this.time = s ? s.t : .3; this.dias = s ? s.dias || 0 : 0;
    if (s) { Object.assign(P, s.P); P.bag = new Bag((s.bag || []).map(q => q && ID[q.k] !== undefined ? { id: ID[q.k], n: q.n, ...(q.d !== undefined ? { d: q.d } : {}) } : null)); this.world.onSpawn = p => { P.spawn = P.spawn || p; }; }
    else this.world.onSpawn = p => { P.x = p[0] + .5; P.y = p[1] + .1; P.z = p[2] + .5; P.spawn = p; this.centro = [P.x, P.y, P.z]; };
    this.sist('novo', s); if (s) for (const q of Reg.sistema) if (q.carrega && s.sis && s.sis[q.nome] !== undefined) try { q.carrega(this, s.sis[q.nome]); } catch (e) { console.error('carrega ' + q.nome, e); }
    this.world.start(s ? s.seed : this.seed0 ?? 2026, this.dim, this.edDim[this.dim]); this.centro = [P.x, P.y, P.z]; this.ready = false; Bus.emit('mundo');
  }
  novoMundo(seed, modo, extra) { this.seed0 = seed; this.carrega(null); this.modo = modo; Object.assign(this.player, extra || {}); this.fresco = true; this.sist('comeca'); Bus.emit('comeca', modo); this.joga(); }
  // Troca de dimensão: pos = [x,y,z] ou null para a chegada padrão
  vaiPara(dim, pos) { if (typeof dim === 'string') dim = DIM[dim]; const P = this.player; this.edDim[this.dim] = this.world.salvaEdits(); this.sist('saiDim', this.dim); this.ents.limpa(false); this.dim = dim; this.ready = false; this.world.onSpawn = p => { const q = pos || p; P.x = q[0] + .5; P.y = q[1] + .2; P.z = q[2] + .5; P.vx = P.vy = P.vz = 0; P.spawn = q; for (const e of this.ents.list) { e.x = P.x; e.y = P.y + 1; e.z = P.z; } }; this.world.start(this.world.seed, dim, this.edDim[dim]); this.sist('entraDim', dim); Bus.emit('dimensao', dim); }
  // true = gravou. O mundo carregado só grava na vaga de onde veio
  salva() { if (!this.fresco && !this.salvo || this.vaga !== Saves.id) return false; const P = this.player, sis = {}; for (const q of Reg.sistema) if (q.salva) try { sis[q.nome] = q.salva(this); } catch (e) { console.error('salva ' + q.nome, e); } this.edDim[this.dim] = this.world.salvaEdits(); const c = {}; for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'hpMax', 'mana', 'manaMax', 'vigorMax', 'nivel', 'xp', 'moedas', 'sel', 'equip', 'visual', 'spawn', 'fly']) c[k] = P[k]; c.hp = P.hp || P.hpMax; const s = { v: 1, seed: this.world.seed, dim: this.dim, modo: this.modo, t: this.time, dias: this.dias, P: c, bag: P.bag.s.map(q => q && { k: thing(q.id).key, n: q.n, d: q.d }), flags: this.flags, sis, ed: this.edDim }; if (Juntos.visita) { this.salvo = s; return Juntos.guarda(s); } if (Saves.grava(s)) { this.salvo = s; this.avisou = 0; return true; } if (!this.avisou || this.t - this.avisou > 240) { this.avisou = this.t || 1; this.aviso(Saves.falha()); } return false; }

  // ---------- estados: titulo | jogo | menu | dialogo | cena | fim ----------
  vai(s) { const a = this.state; this.state = s; document.body.dataset.estado = s; this.keys = {}; this.md = this.rd = false; if (a !== s) Bus.emit('estado', s, a); }
  joga() { this.fechaTela(); this.vai('jogo'); this.recusas = 0; this.tranca(); }
  // Prende o mouse. O navegador pode negar (fora de um clique, logo depois do Esc ou dentro de um quadro protegido): aí o mouse fica
  // solto, a borda da tela continua girando a câmera (borda) e cada clique tenta prender de novo, até três recusas seguidas.
  tranca(clique) {
    if (this.touch || this.test || this.ctl) return; const c = $('tela'), nao = () => { this.livre = true; if (clique) this.recusas = (this.recusas || 0) + 1; };
    try { const p = c.requestPointerLock && c.requestPointerLock(); if (p && p.catch) p.catch(nao); else if (!c.requestPointerLock) nao(); } catch (e) { nao(); }
  }
  borda(dt) {
    const q = this.cursor; if (!q || !this.livre || this.touch || this.state !== 'jogo' || document.pointerLockElement) return;
    const f = v => { const a = Math.abs(v * 2 - 1); return a < .72 ? 0 : Math.sign(v * 2 - 1) * ((a - .72) / .28) ** 1.5; }, x = f(q[0] / innerWidth), y = f(q[1] / innerHeight);
    if ((x || y || this.recusas) && !this.avisouBorda) { this.avisouBorda = 1; this.aviso('O navegador deixou o mouse solto. Para girar mais, leve o cursor até a borda da tela.'); }
    if (x || y) this.olha(x * 1050 * dt, y * 520 * dt);
  }
  solta() { if (document.pointerLockElement) document.exitPointerLock(); }
  // Telas de menu (Reg.tela). Abrir uma tela pausa o mundo e solta o mouse.
  abre(k, arg) { const T_ = Reg.tela[k]; if (!T_) { console.error('tela não existe: ' + k); return; } if (this.tela && this.tela !== k) this.fechaTela(); this.tela = k; if (this.state === 'jogo' || this.state === 'dialogo') this.vai('menu'); this.solta(); try { T_.abre(this, arg); } catch (e) { console.error('tela ' + k, e); } Bus.emit('abriu', k); }
  fechaTela() { const k = this.tela; if (!k) return; this.tela = null; try { Reg.tela[k].fecha && Reg.tela[k].fecha(this); } catch (e) { console.error('fecha ' + k, e); } Bus.emit('fechou', k); }
  fecha() { this.fechaTela(); if (this.state === 'menu') this.joga(); }
  pausa() { if (this.state !== 'jogo') return; this.salva(); this.abre('pausa'); }
  paraTitulo(semSalvar) { if (!semSalvar) { if (Juntos.paraTitulo()) return; this.salva(); } this.fechaTela(); this.solta(); this.vai('titulo'); this.centro = [this.player.x, this.player.y, this.player.z]; Bus.emit('titulo'); }
  morre(g) { this.vai('fim'); this.solta(); Bus.emit('jogador-morreu', g); if (Reg.tela.fim) this.abre('fim', g); else setTimeout(() => { this.respawn(); this.joga(); }, 1500); }
  respawn() { const P = this.player, s = P.spawn || [0, 100, 0]; Object.assign(P, { x: s[0] + .5, y: s[1] + .3, z: s[2] + .5, vx: 0, vy: 0, vz: 0, hp: P.hpMax, mana: P.manaMax, air: 10, morto: false, dor: 0, invul: 2, efeitos: [] }); Bus.emit('renasceu'); }
  aviso(t, tipo) { Bus.emit('aviso', Controle.txt(t), tipo); }
  treme(f) { Controle.treme(f); if (this.opt.tremor) this.tremor = Math.min(1.5, this.tremor + f); }
  // ---------- blocos ----------
  quebra(x, y, z, cai) { const W = this.world, b = W.get(x, y, z); if (b <= 0) return; const B = BLOCKS[b]; W.set(x, y, z, 0); Bus.emit('quebrou', x, y, z, b); if (cai && B.drop) { if (ID[B.drop] !== undefined) this.ents.solta(B.drop, 1, x + .5, y + .4, z + .5); else console.error('queda inexistente ' + B.drop); } const u = W.get(x, y + 1, z); if (u > 0 && (KIND[u] === K.CROSS || KIND[u] === K.FLAT || KIND[u] === K.CLUSTER) && u !== 72) this.quebra(x, y + 1, z, cai); else if (u === ID.cacto) setTimeout(() => this.quebra(x, y + 1, z, cai), 60); }
  usaBloco(h) { const u = BLOCKS[h.b].uso; for (const s of Reg.sistema) if (s.usaBloco && s.usaBloco(this, u, h)) return true; return false; }
  // Item em miniatura (bloco = caixa texturizada; item = modelo de armas.js, se houver)
  itemMini(R, m, id, L, s, view) { const b = id < 256 ? BLOCKS[id] : null; if (!b && typeof Armas !== 'undefined' && Armas.mini && Armas.mini(R, m, ITEMS[id], L, s, view)) return; const t = b ? b.tex : [0, 0, 0], tint = b && b.tint ? rampAt(7).map(v => (v / 255) ** 2 * 1.3) : b ? [1, 1, 1] : (ITEMS[id].col || [200, 180, 140]).map(v => (v / 255) ** 2); if (b && (b.kind === K.CROSS || b.kind === K.FLAT)) { for (const a of [.78, -.78]) R.box(X34.sc(X34.ry(m, a), s * 1.35, s * 1.35, .004), tint, 0, L, t, 1, view); return; } R.box(X34.sc(m, s, s * (b && b.h < 1 ? .5 : 1), s), tint, 0, L, t, 1, view); }

  // ---------- entrada ----------
  olha(dx, dy, k = 1) { const s = this.opt.sens / 100 * .0023 * k, P = this.player; P.yaw -= dx * s; P.pitch = clamp(P.pitch - dy * s * (this.opt.inv ? -1 : 1), -1.5, 1.5); }
  entrada() {
    const c = $('tela'); addEventListener('keydown', e => { if (e.target.matches && e.target.matches('input[type=text],textarea')) return; const k = e.code; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'Slash', 'Quote', 'F1'].includes(k) && this.state !== 'titulo') e.preventDefault(); if (e.repeat) return; if (this.tela && Reg.tela[this.tela].tecla && Reg.tela[this.tela].tecla(this, k, e)) return; if (this.sist('tecla', k, e)) return;
      if (this.state === 'jogo') { if (k === 'Space') { const n = performance.now(); if (this.modo === 'criativo' && n - (this.lsp || 0) < 280) { this.player.fly = !this.player.fly; this.player.vy = 0; } this.lsp = n; } this.keys[k] = true; if (/^Digit[1-9]$/.test(k)) this.escolhe(+k[5] - 1); else if (k === 'KeyV') this.opt.cam = this.cam3 = (this.cam3 + 1) % 3; else if (k === 'KeyH') document.body.classList.toggle('semhud'); else if (k === 'Escape' || k === 'KeyP') this.pausa(); } else if (this.state === 'menu' && k === 'Escape') this.fecha(); });
    addEventListener('keyup', e => { this.keys[e.code] = false; this.sist('soltaTecla', e.code); }); addEventListener('blur', () => { this.keys = {}; this.md = this.rd = false; if (!this.test) this.pausa(); });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { this.livre = false; this.tinha = true; this.recusas = 0; } else if (this.tinha) { this.tinha = false; if (this.state === 'jogo') this.pausa(); } }); document.addEventListener('pointerlockerror', () => { this.livre = true; });
    c.addEventListener('mousedown', e => { if (this.touch || this.state !== 'jogo') return; this.snd.start(); if (!document.pointerLockElement && !this.test && (this.recusas || 0) < 3) { const solto = this.livre; this.tranca(true); if (!solto) return; } if (this.sist('rato', e.button, true) === true) return; if (e.button === 0) this.md = true; else if (e.button === 2) { this.rd = true; this.rt = 0; } });
    addEventListener('mouseup', e => { if (e.button === 0) this.md = false; if (e.button === 2) this.rd = false; this.sist('rato', e.button, false); }); document.addEventListener('mouseleave', () => { this.cursor = null; }); addEventListener('mousemove', e => { this.cursor = [e.clientX, e.clientY]; if (this.state !== 'jogo' || this.touch) return; if (document.pointerLockElement) this.olha(clamp(e.movementX, -260, 260), clamp(e.movementY, -260, 260)); else if (this.livre || this.test) this.olha(e.movementX, e.movementY, 1.7); });
    c.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (this.state === 'jogo') this.escolhe(this.player.sel + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state !== 'titulo') this.salva(); if (!this.test) this.pausa(); } }); addEventListener('pagehide', () => { if (this.state !== 'titulo') this.salva(); });
  }
  escolhe(i) { this.player.sel = (i + 9) % 9; Bus.emit('escolheu', this.player.sel); }

  // ---------- quadro ----------
  loop(t) { requestAnimationFrame(q => this.loop(q)); if (this.meio && !this.halt) { this.meio = false; if (this.R.guardado()) return; } const dt = Math.min(.1, (t - (this.lt0 || t)) / 1000); this.lt0 = t; if (this.halt) return; try { this.frame(dt); this.meio = this.R.fgOn; } catch (e) { if (!this.caiu) { this.caiu = true; fail(e); } throw e; } }
  frame(dt0) {
    const P = this.player, W = this.world, S = this.state, KK = this.keys, viva = S !== 'menu' || Juntos.viva, dt = dt0 * this.mult; if (viva) this.t += dt; const dia = this.time > .23 && this.time < .77, t0 = this.time; if (viva && !this.paraTempo && !Criativo.semRelogio) this.time = (this.time + dt / (S === 'titulo' ? 1600 : dia ? 1100 : 640)) % 1; if (this.time < t0) { this.dias++; Bus.emit('dia', this.dias); } this.sky = skyAt(this.time, this.dim, this); this.sist('ceu', this.sky);
    if (this.livre) this.borda(dt0);
    if (S === 'jogo') { const j = this.joy, I = this.I = { x: (KK.KeyD || KK.ArrowRight ? 1 : 0) - (KK.KeyA || KK.ArrowLeft ? 1 : 0) + j[0], z: (KK.KeyS || KK.ArrowDown ? 1 : 0) - (KK.KeyW || KK.ArrowUp ? 1 : 0) + j[1], pula: !!KK.Space, corre: !!(KK.ShiftLeft || KK.ShiftRight || this.jr), agacha: !!KK.KeyC }; if (!this.sist2('controla', dt, I)) P.update(dt, I); this.aim = P.mira(); if (this.state === 'jogo' && !this.semAcao) { P.bate(dt, this.md); if (this.rd) { this.rt -= dt; if (this.rt <= 0) { P.usa(); this.rt = .24; } } } }
    else if (viva && S !== 'titulo' && !P.morto && !this.sist2('controla', dt, { x: 0, z: 0 })) P.update(dt, { x: 0, z: 0 });
    if (viva) { this.ents.atualiza(dt); this.sist('atualiza', dt); }
    const V = this.camera(dt0); this.cam0 = V.cam; const c = Math.cos(V.pitch); this.camDir = [-Math.sin(V.yaw) * c, Math.sin(V.pitch), -Math.cos(V.yaw) * c]; W.view(S === 'titulo' ? this.centro[0] : P.x, S === 'titulo' ? this.centro[2] : P.z, this.R.q.r); W.tick(dt0); if (!this.ready) this.carregando();
    this.vfov = ((V.fov ?? this.opt.fov) + (this.fk || 0) * 7) * Math.PI / 180; const R = this.R, cam = V.cam, L = W.light(P.x, P.y + 1.2, P.z).slice(), eyeB = W.molha(cam[0], cam[1], cam[2]), under = eyeB > 0 && LIQ[eyeB] === 1 && !(!LIQ[Math.max(0, W.em(cam[0], cam[1] + 1, cam[2]))] && cam[1] % 1 > .87); this.pl.length = 0;                    // pl: luzes móveis { x,y,z, r, c:[r,g,b] }, no máximo 4 usadas (as mais fortes perto da câmera)
    this.sist('desenha', R, cam, L); this.ents.desenha(R, cam); const D = P.dig, sb = R.nb; const h = this.aim.h; if (h && S === 'jogo' && !document.body.classList.contains('semhud') && !P.arma) this.contorno(R, h, cam);
    const pl = this.pl.sort((a, b) => ((a.x - cam[0]) ** 2 + (a.y - cam[1]) ** 2 + (a.z - cam[2]) ** 2) / a.r ** 2 - ((b.x - cam[0]) ** 2 + (b.y - cam[1]) ** 2 + (b.z - cam[2]) ** 2) / b.r ** 2);
    this.fk = lerp(this.fk || 0, S === 'jogo' && P.spd > 6 && !P.swim ? 1 : 0, 1 - Math.exp(-dt * 7)); R.frame({ cam, yaw: V.yaw, pitch: V.pitch, roll: V.roll, fov: ((V.fov ?? this.opt.fov) + this.fk * 7) * Math.PI / 180, chunks: W.ch.values(), sky: this.sky, time: this.t, under, pl, dim: this.dim, perto: V.perto ?? (this.cam3 ? 3.6 : 1.2), foco: V.foco ?? this.foco, veloz: V.veloz ?? this.veloz, brk: D ? [D.x, D.y, D.z, Math.max(.05, D.p)] : null, hurt: P.dor * .6 + (P.hp < P.hpMax * .25 && S === 'jogo' ? .22 + .1 * Math.sin(this.t * 4) : 0), solidBoxes: sb, fluido: this.ready && (S === 'jogo' || S === 'cena'), movs: this.R.q.fg ? this.movidos(cam) : null });
    this.slow -= dt0; if (this.slow < 0) { this.slow = .4; this.devagar(L); } this.sist('hud', dt0); this.perf(dt0);
  }
  // Quem andou desde o último quadro desenhado: [x, y, z, raio, altura, dx, dy, dz]. Só para os quadros intermediários
  movidos(cam) {
    const P = this.player, L = [], poe = (e, r, h) => { const u = e._ult || (e._ult = [e.x, e.y, e.z]); L.push([e.x, e.y - (e.lift || 0), e.z, r, h, e.x - u[0], e.y - u[1], e.z - u[2]]); u[0] = e.x; u[1] = e.y; u[2] = e.z; }; if (this.cam3) poe(P, .85, 2.3);
    const Q = []; for (const e of this.ents.list) { if (e.fora) continue; const d = (e.x - cam[0]) ** 2 + (e.z - cam[2]) ** 2; if (d < 1600) Q.push([d, e]); else if (e._ult) e._ult = null; } Q.sort((a, b) => a[0] - b[0]);
    for (const [, e] of Q.slice(0, 15)) { const k = e.escala || 1; poe(e, Math.max(.5, (e.w || .4) * k * 1.5 + .25), (e.h || 1.6) * k * 1.2 + .2); } for (const [, e] of Q.slice(15)) e._ult = null; return L;
  }
  sist2(g, ...a) { for (const s of Reg.sistema) if (s[g] && !(s.off && s.off[g])) try { if (s[g](this, ...a)) return true; } catch (e) { const k = s.nome + '.' + g, n = this.erros[k] = (this.erros[k] || 0) + 1; if (n < 4) console.error('sistema ' + k, e); if (n >= 5) (s.off = s.off || {})[g] = true; } return false; }
  // Câmera. Um sistema pode assumir devolvendo { cam, yaw, pitch, roll, fov } em `camera(G, dt)` (cenas, diálogo, veículos)
  camera(dt) {
    const P = this.player, W = this.world, S = this.state; for (const s of Reg.sistema) if (s.camera) { let v = null; try { v = s.camera(this, dt); } catch (e) { console.error('camera ' + s.nome, e); } if (v) return { roll: 0, ...v }; }
    if (S === 'titulo') { const c = this.centro, a = this.t * .03 + 2.2, r = 30, cam = [c[0] + Math.cos(a) * r, 0, c[2] + Math.sin(a) * r]; let g = 0; for (let i = -2; i < 3; i++) g = Math.max(g, W.roof(Math.floor(cam[0] + i * 3), Math.floor(cam[2])), W.roof(Math.floor(cam[0]), Math.floor(cam[2] + i * 3))); if (this.ty === undefined || !this.ready) this.ty = c[1] + 14; this.ty = lerp(this.ty, Math.max(c[1] + 11, g + 5), 1 - Math.exp(-dt * .8)); cam[1] = this.ty; return { cam, yaw: Math.atan2(cam[0] - c[0], cam[2] - c[2]) + .5, pitch: -.16, roll: 0, fov: 60 }; }
    this.tremor = Math.max(0, this.tremor - dt * 2.6); const q = this.tremor ** 2 * .16, sh = k => q * Math.sin(this.t * 47 + k * 9.1) * Math.cos(this.t * 31 + k * 5.3); let yaw = P.yaw + sh(1), pitch = P.pitch + sh(2), cam = [P.x, P.y + P.eye - P.lift, P.z];
    if (this.cam3) { const s = this.cam3 === 2 ? 1 : -1, d = P.dir(), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw), om = .55 * (this.cam3 === 2 ? 0 : 1); cam[1] += .18; let D = this.camD * (this.camZ || 1); const O = [cam[0] + rx * om, cam[1], cam[2] + rz * om], T0 = [d[0] * s, d[1] * s, d[2] * s], h = W.ray(cam[0], cam[1], cam[2], T0[0], T0[1], T0[2], D + .4, true), h2 = W.ray(O[0], O[1], O[2], T0[0], T0[1], T0[2], D + .4, true); if (h) D = Math.min(D, Math.max(.4, h.t - .35)); if (h2) D = Math.min(D, Math.max(.4, h2.t - .35)); this.cD = this.cD === undefined || D < this.cD ? D : lerp(this.cD, D, 1 - Math.exp(-dt * 6)); cam = [O[0] + T0[0] * this.cD, O[1] + T0[1] * this.cD, O[2] + T0[2] * this.cD]; if (this.cam3 === 2) { yaw += Math.PI; pitch = -pitch; } }
    return { cam, yaw, pitch, roll: sh(3) + P.dor * .03 * Math.sin(P.dor * 9) };
  }
  contorno(R, h, cam) { const C = CAIXAS[h.b], b = C ? C.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.min(a[2], q[2]), Math.max(a[3], q[3]), Math.max(a[4], q[4]), Math.max(a[5], q[5])], [1, 1, 1, 0, 0, 0]) : KIND[h.b] === K.CUBE ? [0, 0, 0, 1, 1, 1] : [.1, 0, .1, .9, KIND[h.b] === K.FLAT ? .06 : .9, .9], e = .004, w = .014, o = [h.x - cam[0], h.y - cam[1], h.z - cam[2]], L = [0, 0, 0, 0], x0 = o[0] + b[0] - e, y0 = o[1] + b[1] - e, z0 = o[2] + b[2] - e, x1 = o[0] + b[3] + e, y1 = o[1] + b[4] + e, z1 = o[2] + b[5] + e, B = (x, y, z, a, c, d) => R.box([a, 0, 0, x, 0, c, 0, y, 0, 0, d, z], [1, 1, 1], .35, L, [0, 0, 0]); for (const i of [0, 1]) for (const j of [0, 1]) { B((x0 + x1) / 2, i ? y1 : y0, j ? z1 : z0, x1 - x0 + w, w, w); B(i ? x1 : x0, (y0 + y1) / 2, j ? z1 : z0, w, y1 - y0 + w, w); B(i ? x1 : x0, j ? y1 : y0, (z0 + z1) / 2, w, w, z1 - z0 + w); } }
  carregando() { let n = 0, need = 0; const c = this.state === 'titulo' ? this.centro : [this.player.x, 0, this.player.z], X = Math.floor(c[0] / 16), Z = Math.floor(c[2] / 16), r = Math.min(4, this.R.q.r - 1); for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { if (x * x + z * z > r * r) continue; need++; if (this.world.ch.has((X + x) * 65536 + Z + z)) n++; } this.pctMundo = n / need; if (!this.abriu) carga(.6 + n / need * .4); if (n === need) this.abriu = true; if (n === need) { this.ready = true; Bus.emit('carregou'); } }
  devagar(L) { const P = this.player, W = this.world, S = this.state; if (S !== 'titulo') { W.gen.col(Math.floor(P.x), Math.floor(P.z), W.gcol); const b = W.gcol.d; if (b !== this.bio) { const a = this.bio; this.bio = b; Bus.emit('bioma', b, a); } this.st = (this.st || 0) + .4; if (this.st > 15 && S === 'jogo') { this.st = 0; this.salva(); } } this.lz = L; this.sist('devagar', .4); }
  // Aparelho que não dá conta nem com a resolução no mínimo: oferece o nível mais leve, uma vez só
  sugereBatata() {
    if (this.state !== 'titulo') { if (this.state === 'jogo') { this.opt.semBatata = true; store.set(AJUSTES, this.opt); this.aviso('O jogo está pesado neste aparelho. Em Ajustes, Imagem, experimente o gráfico Batata.', 'dica'); } return; }
    if ($('sug')) return; const c = document.createElement('div'); c.id = 'sug'; c.setAttribute('role', 'status'); const p = document.createElement('p'); p.textContent = 'O jogo está pesado neste aparelho. Quer usar o gráfico Batata, o mais leve de todos?'; c.append(p);
    for (const [n, k] of [['Usar Batata', 1], ['Agora não', 0]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'botao peq' + (k ? ' pri' : ' fantasma'); b.textContent = n; b.onclick = e => { e.stopPropagation(); c.remove(); this.opt.semBatata = true; if (k) Graf.nivel('batata'); store.set(AJUSTES, this.opt); }; c.append(b); } $('telas').append(c);
  }
  perf(dt) { const A = this.auto; if (dt <= 0) return; A.n++; A.s += dt; if (A.s < 1.5) return; const f = A.n / A.s * (this.R.fgOn ? 2 : 1); this.fps = Math.round(f); A.n = A.s = 0; if (this.ready && !document.hidden && !this.test && !this.R.q.simples && !this.opt.semBatata && f < (this.R.dyn > .5 && Graf.v('auto') ? 14 : 24)) { if ((A.batata = (A.batata || 0) + 1) > 3) this.sugereBatata(); } else A.batata = 0; if (!this.ready || document.hidden || this.test || !Graf.v('auto')) return; A.ruim = f < 38 ? (A.ruim || 0) + 1 : 0; A.bom = f > 56 ? (A.bom || 0) + 1 : 0; const piso = this.R.q.simples ? .65 : .5; if (A.ruim >= 2 && this.R.dyn > piso) { this.R.dyn = Math.max(piso, this.R.dyn - .15); A.ruim = 0; } else if (A.bom >= 6 && this.R.dyn < 1) { this.R.dyn = Math.min(1, this.R.dyn + .1); A.bom = 0; } }
}
function fail(e) { const f = $('falha'); f.hidden = false; f.querySelector('p').textContent = e && e.message === 'webgl2' ? 'Este navegador está sem WebGL 2. Atualize o navegador ou ligue a aceleração de hardware.' : 'Erro: ' + (e && e.message || e); console.error(e); }
// Abertura: compila os programas em segundo plano (0-45%), pinta as texturas (45-60%) e espera o primeiro pedaço do mundo (60-100%).
const carga = p => { document.documentElement.style.setProperty('--carga', p.toFixed(3)); Bus.emit('carga', p); };
addEventListener('DOMContentLoaded', async () => { try { carga(.02); { const o = store.get(AJUSTES) || {}; if (location.hash === '#batata' && !o.linkBatata) { for (const k in o) if (/^g_/.test(k)) delete o[k]; o.qual = 'batata'; o.linkBatata = 1; store.set(AJUSTES, o); }      // endereço do jogo com #batata no fim: já abre no mais leve
    Renderer.leve = o.g_simples ?? o.qual === 'batata'; } await Renderer.prepara($('tela'), p => carga(.02 + p * .43)); window.VEU = new Game(); await window.VEU.boot(); } catch (e) { fail(e); } });
