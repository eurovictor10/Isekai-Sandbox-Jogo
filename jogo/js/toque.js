// Isekai Sandbox — controles de toque: manche à esquerda, olhar à direita, botões em leque em volta do golpe.
// Cada botão imita a tecla do teclado (KeyboardEvent), então qualquer sistema que escute teclas funciona igual no celular.
'use strict';
(() => {
  /* chave: [ícone, rótulo, tecla, tamanho]. md = golpe (botão esquerdo), rd = usar (botão direito). O lugar de cada um sai de arruma() */
  const BOT = {
    golpe: ['espada', 'Golpear', 'md', 78], usar: ['mao', 'Usar', 'rd', 54], pulo: ['pulo', 'Pular', 'Space', 56],
      esquiva: ['esquiva', 'Esquivar', 'KeyQ', 54],
    m0: [null, 'Magia 1', 'KeyR', 50], m1: [null, 'Magia 2', 'KeyF', 50], m2: [null, 'Magia 3', 'KeyZ', 50], m3: [null, 'Magia 4', 'KeyX', 50],
      m4: [null, 'Suprema', 'KeyG', 60],
    trava: ['trava', 'Travar mira', 'KeyT', 44], desce: ['desce', 'Descer', 'KeyC', 44], monta: ['montaria', 'Montaria', 'KeyB', 44],
      dupla: ['estrela', 'Golpe em dupla', 'KeyY', 46], troca: ['troca', 'Trocar item', 'troca', 44],
    pausa: ['pausa', 'Pausa', 'pausa', 44], mochila: ['mochila', 'Mochila', 'KeyI', 44], mapa: ['mapa', 'Mapa', 'KeyM', 44],
    recado: ['fala', 'Recado para o grupo', 'Enter', 44], cria: ['estrela', 'Painel do criativo', 'KeyU', 44],
  };
  // o que golpe e usar fazem em cada veículo
  const PILOTA = { dragao: ['fogo', 'corre'], mecha: ['mao', 'luz'], aeronave: ['luz', 'olho'], moto_vapor: ['nevoa', 'olho'], grifo: ['asa', 'olho'] };
  let G, raiz, B = {}, man, miolo, falar, W = 0, A = 0, S = 1, ult = 0, ctx = '', manId = null, base = [0, 0], olhos = new Map(), apertos = new Map(),
    DPR = 1;
  const kit = () => Reg.kitHud,
    tecla = (code, desce) => dispatchEvent(new KeyboardEvent(desce ? 'keydown' : 'keyup',
        { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true }));
  const vibra = n => { try { if (navigator.vibrate) navigator.vibrate(n); } catch (e) { /* nem todo aparelho vibra */ } };

  function liga(on) { if (!!G.touch === on) return; G.touch = on; document.body.classList.toggle('modo-toque', on); if (!on) soltaTudo();
    else { G.solta(); arruma(); } }
  function soltaTudo() { for (const [, k] of apertos) solta(k); apertos.clear(); olhos.clear(); manId = null; G.joy = [0, 0]; G.jr = false;
    if (raiz) { for (const k in B) B[k].n.classList.remove('on'); pintaManche(0, 0); man.classList.remove('on', 'corre'); } }

  function aperta(k) {
    const c = BOT[k][2]; vibra(k === 'golpe' ? 10 : 7); B[k].n.classList.add('on'); G.snd.start && G.snd.start();
    if (c === 'md') { G.sist('rato', 0, true); G.md = true; } else if (c === 'rd') { G.sist('rato', 2, true); G.rd = true; G.rt = 0; }
    else if (c === 'pausa') G.pausa();
    else if (c === 'troca') { const s = G.player.bag.s; let i = G.player.sel; for (let n = 0; n < 9; n++) { i = (i + 1) % 9; if (s[i]) break; }
      G.escolhe(i); } else tecla(c, true);
  }
  function solta(k) { const c = BOT[k][2]; B[k].n.classList.remove('on'); if (c === 'md') { G.md = false; G.sist('rato', 0, false); }
    else if (c === 'rd') { G.rd = false; G.sist('rato', 2, false); } else if (c !== 'pausa' && c !== 'troca') tecla(c, false); }

  function monta() {
    raiz = document.createElement('div'); raiz.id = 'toque';
    raiz.innerHTML = '<div class="t-man" aria-hidden="true"><i class="t-aro"></i><i class="t-mio"></i></div>'; document.body.append(raiz);
    man = raiz.firstChild; miolo = man.lastChild;
    for (const k in BOT) { const [ic, rot, , tam] = BOT[k], n = document.createElement('button'); n.type = 'button'; n.className = 't-bot t-' + k;
      n.setAttribute('aria-label', rot); n.tabIndex = -1; n.innerHTML = ic ? kit().svg(ic) : '<canvas></canvas>'; raiz.append(n);
      B[k] = { n, tam, c: ic ? null : n.firstChild, sig: '' };
      n.addEventListener('pointerdown', e => { if (!G.touch || G.state !== 'jogo') return; e.preventDefault(); e.stopPropagation();
          try { n.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro já solto */ } apertos.set(e.pointerId, k);
          if (/^(golpe|usar|m\d)$/.test(k)) olhos.set(e.pointerId, { x: e.clientX, y: e.clientY, bot: 1 }); aperta(k); });
      const fim = e => { if (apertos.get(e.pointerId) !== k) return; apertos.delete(e.pointerId); olhos.delete(e.pointerId); solta(k); };
      n.addEventListener('pointerup', fim); n.addEventListener('pointercancel', fim); n.addEventListener('contextmenu', e => e.preventDefault()); }
    falar = document.createElement('button'); falar.type = 'button'; falar.className = 't-inter'; falar.hidden = true; falar.tabIndex = -1;
    falar.innerHTML = `${kit().svg('mao')}<span><small></small><b></b></span>`; raiz.append(falar);
    falar.addEventListener('pointerdown', e => { e.preventDefault(); vibra(12); tecla('KeyE', true); });
    falar.addEventListener('pointerup', () => tecla('KeyE', false));
    // a tela: metade esquerda anda, o resto olha
    const c = $('tela'); c.addEventListener('touchstart', e => { if (G.state === 'jogo') e.preventDefault(); }, { passive: false });
    c.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || G.state !== 'jogo') return; G.snd.start && G.snd.start();
        try { c.setPointerCapture(e.pointerId); } catch (x) { /* ponteiro já solto */ }
      if (manId === null && e.clientX < W * (W > A ? .42 : .48) && e.clientY > A * (W > A ? .34 : .5)) { manId = e.pointerId; const r = 56 * S;
        base = [clamp(e.clientX, r + 6, W * .5 - r * .4), clamp(e.clientY, A * .4, A - r * .8 - 8)];
        man.style.transform = `translate(${base[0]}px,${base[1]}px)`; man.classList.add('on'); vibra(5); anda(e); }
      else olhos.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }); });
    addEventListener('pointermove', e => { if (!G.touch || G.state !== 'jogo') return; if (e.pointerId === manId) { anda(e); return; }
        const o = olhos.get(e.pointerId);
        if (o) { const k = Math.min(W, A) < 700 ? 2.5 : 1.8; G.olha(e.clientX - o.x, e.clientY - o.y, k * (o.bot ? .8 : 1)); o.x = e.clientX;
          o.y = e.clientY; } });
    const fim = e => { if (e.pointerId === manId) { manId = null; G.joy = [0, 0]; G.jr = false; man.classList.remove('on', 'corre');
        man.style.transform = repouso(); pintaManche(0, 0); return; } const o = olhos.get(e.pointerId);
      if (o && !o.bot) { olhos.delete(e.pointerId);
        if (G.state === 'jogo' && G.inter && performance.now() - o.t < 240 && Math.hypot(e.clientX - o.x0, e.clientY - o.y0) < 10) { tecla('KeyE', true);
          tecla('KeyE', false); } } };   // toque curto = interagir
    addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
    // atalhos: retrato, minimapa, missão e grupo abrem as telas deles
    for (const [q, k] of [['jog', 'KeyK'], ['mapaC', 'KeyM'], ['mis', 'KeyJ'], ['grupo', 'KeyN']]) { const n = $('hud').querySelector(`[data-h=${q}]`);
      if (n) { n.classList.add('tocavel'); n.addEventListener('click', () => { if (G.touch && G.state === 'jogo') { tecla(k, true); tecla(k, false); } });
        } }
  }
  function anda(e) {
    const r = 46 * S; let x = (e.clientX - base[0]) / r, y = (e.clientY - base[1]) / r; const l = Math.hypot(x, y), m = Math.min(1, l);
    if (l > 1) { x /= l; y /= l; } pintaManche(x * r, y * r); const z = clamp((m - .14) / .7, 0, 1), k = l > .001 ? z / m : 0; G.joy = [x * k, y * k];
    const c = l > 1.02 && y < .3; if (c !== G.jr) { G.jr = c; man.classList.toggle('corre', c); if (c) vibra(8); } }
  const pintaManche = (x, y) => { miolo.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  let rep = [0, 0]; const repouso = () => `translate(${rep[0]}px,${rep[1]}px)`;

  // Leque: o golpe no canto; primeiro anel com usar, pulo e esquiva; segundo anel com as magias e a suprema
  function arruma() {
    if (!raiz) return; W = innerWidth; A = innerHeight; DPR = Math.min(2.5, devicePixelRatio || 1);
    const pe = W < A, sg = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sgpx-' + k)) || 0, z = kit().escala;
    S = clamp(Math.min(W, A) / 400, .92, 1.3); const sr = sg('r'), sb = sg('b'), sl = sg('l'), bar = pe ? 62 * z / .85 : 0;
    const cx = W - 56 * S - sr, cy = A - 54 * S - sb - bar, poe = (k, x, y, e = S) => { const q = B[k], d = Math.max(44, q.tam * e); q.d = d;
      q.n.style.cssText = `width:${d}px;height:${d}px;left:${(x - d / 2).toFixed(1)}px;top:${(y - d / 2).toFixed(1)}px;font-size:${(d * .4).toFixed(1)}px`;
      if (q.c) { q.c.width = q.c.height = Math.round(d * 1.3 * DPR); q.sig = ''; } };
    const anel = (k, R, a) => { const q = a * Math.PI / 180; poe(k, cx + Math.cos(q) * R * S, cy - Math.sin(q) * R * S); }; poe('golpe', cx, cy);
    anel('esquiva', 79, 183); anel('usar', 80, 136); anel('pulo', 79, 89); [180, 158.5, 137, 115.5].forEach((a, i) => anel('m' + i, 139, a));
    anel('m4', 143, 91);
    rep = [sl + 66 * S, A - 66 * S - sb - bar]; if (manId === null) man.style.transform = repouso(); man.style.setProperty('--t', 112 * S + 'px');
    const y1 = A - 132 * S - sb - bar - 26; poe('trava', sl + 34, y1, 1); poe('desce', sl + 84, y1, 1); poe('monta', sl + 134, y1, 1);
    pe ? poe('dupla', sl + 34, y1 - 52, 1) : poe('dupla', sl + 184, y1, 1); poe('troca', W / 2 + 144 * z + 26, A - 8 * z - sb - 26 * z, 1);
    const mp = 128 * z + sr; if (pe) ['pausa', 'mochila', 'mapa', 'cria', 'recado'].forEach((k, i) => poe(k, sl + 36 + i * 50, 172 * z + 30, 1));
    else ['pausa', 'mochila', 'mapa', 'cria', 'recado'].forEach((k, i) => poe(k, W - mp - 30 - i * 50, 30, 1));
    falar.style.left = (pe ? W * .37 : W * .5 + 118 * S) + 'px'; falar.style.top = (pe ? cy - 206 * S : A * .62) + 'px'; ctx = '';
  }

  Reg.sistema.push({ nome: 'toque', ordem: 89, liga: on => { if (kit()) liga(on); },
    inicia(g) { G = g; if (!kit()) return; monta(); const st = document.createElement('style');
      st.textContent = ':root{--sgpx-r:env(safe-area-inset-right,0px);--sgpx-b:env(safe-area-inset-bottom,0px);--sgpx-l:env(safe-area-inset-left,0px)}';
      document.head.append(st); arruma(); addEventListener('resize', arruma);
      if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) liga(true);
      addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { ult = performance.now(); liga(true); } }, true);
      addEventListener('pointermove',
          e => { if (e.pointerType === 'mouse' && G.touch && performance.now() - ult > 1500
            && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) liga(false); }); Bus.on('estado', soltaTudo); },
    ajustes() { if (raiz && G) arruma(); },
    hud(g) {
      if (!g.touch || g.state !== 'jogo' || !raiz) return; if (B.recado.n.hidden !== !Juntos.on) B.recado.n.hidden = !Juntos.on; if (B.cria.n.hidden !== (g.modo !== 'criativo')) B.cria.n.hidden = g.modo !== 'criativo'; const P = g.player, H = kit(), q = H.inter; if (falar.hidden !== !q) falar.hidden = !q;
      if (q) { const s = q.rotulo + q.nome; if (falar.s !== s) { falar.s = s; falar.querySelector('small').textContent = q.rotulo || 'Interagir';
          falar.querySelector('b').textContent = q.nome || '';
          falar.classList.toggle('leve', q.rotulo === 'Conversar' && typeof Grupo !== 'undefined' && Grupo.membros.some(e => e.nome === q.nome)); } }
      // pilotando não há magia nem trava: somem e dão lugar ao velocímetro
      const vc = typeof Veiculos !== 'undefined' && Veiculos.atual || null; if (B.trava.n.hidden !== !!vc) B.trava.n.hidden = !!vc;
      for (let i = 0; i < 5; i++) { const b = B['m' + i], e = H.estadoMagia(i), vz = !e.chave || !!vc; if (b.vz !== vz) { b.vz = vz; b.n.hidden = vz; }
        if (e.nega > .85 && !b.treme) { b.treme = 1; vibra(30);
          if (b.n.animate) b.n.animate([{ translate: '-5px 0' }, { translate: '5px 0' }, { translate: '-3px 0' }, { translate: '0 0' }], 260); }
        if (!e.nega) b.treme = 0;
        if (b.vz) continue; const vi = i === 4 && e.k <= 0 && !e.falta, s = e.chave + Math.round(e.k * 90) + e.falta + Math.round(e.pronta * 10)
          + '/' + Math.round((e.nega || 0) * 10)
          + (vi ? Math.floor(g.t * 14) : ''); if (s === b.sig) continue; b.sig = s; const c = b.c, x = c.getContext('2d'), m = c.width / DPR;
        x.setTransform(DPR, 0, 0, DPR, 0, 0); x.clearRect(0, 0, m, m);
        H.pintaMagia(x, m / 2, m / 2, b.d / 2 - 2, e.chave, { ...e, t: vi ? g.t : undefined }); }
      const du = typeof Grupo !== 'undefined' && Grupo.dupla, dv = !(du && du.pronto) || !!vc; if (B.dupla.n.hidden !== dv) B.dupla.n.hidden = dv;
      const it = P.item && ITEMS[P.item.id], cl = it && it.classe, pv = vc && PILOTA[vc.chave], ig = pv ? pv[0] : !it ? 'mao'
        : it.tipo === 'ferramenta' ? 'espada' : cl === 'arco' ? 'arco'
        : cl === 'cajado' || cl === 'grimorio' ? 'estrela' : cl === 'pistola' ? 'trava' : 'espada', iu = pv ? pv[1] : P.item && P.item.id < 256
          ? 'poe' : it && it.cura
        ? 'coracao' : cl === 'arco' ? 'olho' : it && it.tipo === 'arma' ? 'escudo' : 'mao', c = ig + iu;
      if (c !== ctx) { ctx = c; B.golpe.n.innerHTML = H.svg(ig); B.usar.n.innerHTML = H.svg(iu); }
    } });
})();
