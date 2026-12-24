// Isekai Sandbox — interface de jogo (HUD): retrato e barras, grupo, magias, minimapa, bússola, missão, chefe, mira, avisos e festas.
// O que muda todo quadro vive em <canvas>; o resto é DOM tocado só quando o valor muda. Só lê os outros sistemas (tudo protegido por typeof).
'use strict';
/* PARA OS OUTROS MÓDULOS
   Bus 'aviso'(texto, tipo)     tipo: info | bom | ruim | missao | moeda | dica       → pílula no alto da tela
   Bus 'fala'({ quem, texto, expr, nome, dur })   quem = chave (lyra, pip...) ou entidade com visual → fala curta com retrato, sem parar o jogo
   Reg.kitHud.faixa({ tipo:'lugar'|'bioma'|'missao'|'nivel'|'vitoria'|'evento', titulo, sub, alto, cor, dur })   letreiro central, em fila
   Reg.kitHud.svg(nome, classe) → '<svg>'   ·   Reg.kitHud.icone(g, nome, x, y, tam, cor) em canvas   ·   Reg.kitHud.nomes: lista de ícones
   Reg.kitHud.projeta(G, x, y, z) → { x, y, d, frente } em pixels da janela   ·   Reg.kitHud.retrato(G, quem, tam, expr) → dataURL
   Reg.kitHud.pintaMagia(g, x, y, r, chave, { k: recarga 0..1, seg, falta, pronta, t })   usado também pelos botões de toque
   Reg.kitHud.estadoMagia(i 0..4) → { chave, k, seg, falta, custo, pronta, nega }   ·   Reg.kitHud.inter: a interação que está na tela (ou null)
   Bus 'descobriu' de tipo 'bicho' vira uma linha discreta de bestiário no canto, agrupada e só fora de luta
   G.marcador { x, z, dim } (posto na tela do mapa) aparece na bússola e no minimapa e some quando o jogador chega
   Reg.kitHud.nomeObra(obra) → { nome, sub } de construções sorteadas (vilas têm nome próprio pela semente) */
(() => {
  const TAU = Math.PI * 2, calmo = matchMedia('(prefers-reduced-motion:reduce)');

  // ================= ícones: [preenchido, traçado] numa caixa de 24 =================
  const IC = {
    espada: ['M21 3 19.4 8.6 10.7 17.3 6.7 13.3 15.4 4.6z', 'M4.4 12.4 11.6 19.6M7.2 16.8 3.6 20.4'],
      escudo: ['M12 2.4 20 5.4v6.2c0 5-3.3 8.4-8 10-4.7-1.6-8-5-8-10V5.4z', ''],
    arco: ['', 'M6 3c9 2 13 6 15 15M6 3 21 18M3.5 20.5 14 10M14 10h-4.5M14 10v4.5'],
    pulo: ['', 'M5 12.5 12 5.5l7 7M5 19l7-7 7 7'], esquiva: ['', 'M3 7h8M5 12h8M3 17h8M14 5.5l6.5 6.5-6.5 6.5'],
    mao: ['M8.2 12V5.6a1.4 1.4 0 0 1 2.8 0V10V3.9a1.4 1.4 0 0 1 2.8 0V10V5.3a1.4 1.4 0 0 1 2.8 0V11.5V8a1.4 1.4 0 0 1 2.8 0v6.8c0 4.2-2.6 6.9-6.4 6.9-3.3 0-5-1.5-6.5-4.1L4 13.7c-.7-1.3 1-2.6 2-1.6z', ''],
    mochila: ['M8 6V5a4 4 0 0 1 8 0v1h.5A3.5 3.5 0 0 1 20 9.5V20a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20V9.5A3.5 3.5 0 0 1 7.5 6zM10 6h4V5a2 2 0 0 0-4 0zM7.3 12.5v2.3H11v2h2v-2h3.7v-2.3z', ''],
    mapa: ['', 'M3 6l6-2.5 6 2.5 6-2.5V18l-6 2.5L9 18l-6 2.5zM9 3.5V18M15 6v14.5'], pausa: ['M6 4h4.2v16H6zM13.8 4H18v16h-4.2z', ''],
    troca: ['', 'M4 9h14l-4-4M20 15H6l4 4'], desce: ['', 'M12 4v15M5.5 12.5 12 19l6.5-6.5'], corre: ['', 'M4 6l6 6-6 6M12 6l6 6-6 6'],
    trava: ['', 'M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M12 2v5M12 17v5M2 12h5M17 12h5'],
      montaria: ['', 'M7.5 20c-2.2-3-3.5-6-3.5-9a8 8 0 0 1 16 0c0 3-1.3 6-3.5 9M6 20h3M15 20h3'],
    fogo: ['M12.5 2c1 4 6 6 6 12a6.5 6.5 0 0 1-13 0c0-2.6 1.2-4.3 2.5-5.500.2 1.600.9 2.6 2 3C10 8.5 10.6 5 12.5 2z', ''],
    gelo: ['', 'M12 2.5v19M3.8 7.3l16.4 9.4M20.2 7.3 3.8 16.7M9.4 4 12 6.4 14.6 4M9.4 20 12 17.6 14.6 20M3.6 10.8l3.4-.9L6 6.5M20.4 13.2l-3.400.9 1 3.4'],
    raio: ['M13.5 2 5 13.5h5.2L8.8 22 18.5 9.8h-5.6z', ''], veneno: ['M12 2.5C9 7 6 10.5 6 14.7a6 6 0 0 0 12 0C18 10.5 15 7 12 2.5z', ''],
    lento: ['M6 3h12v2.3L13.8 12 18 18.7V21H6v-2.3L10.2 12 6 5.3z', ''],
      atordoado: ['M7 4l1.3 3.2L11.5 8.5 8.3 9.8 7 13 5.7 9.8 2.5 8.5 5.7 7.2zM17 2.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM15 12l1.7 4.3L21 18l-4.3 1.7L15 24l-1.7-4.3L9 18l4.3-1.7z', ''],
    asa: ['M3 19c0-8 5-14 18.5-15-1 3-3 5-6.2 5.6 1.500.2 3 0 4-.5-1 3-3.5 4.7-7 5 1.100.4 2.200.4 3.200.2C13.5 17 10 18 7 17.5L4.5 21z', ''],
    coracao: ['M12 20.5C5 15.5 3 12 3 8.6A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 9 2.1c0 3.4-2 6.9-9 11.9z', ''],
    olho: ['M1.8 12c3-5 6.6-7.2 10.2-7.2S19.2 7 22.2 12c-3 5-6.6 7.2-10.2 7.2S4.8 17 1.8 12zM12 7.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z', ''],
    caveira: ['M12 2.8a8.2 8.2 0 0 0-8.2 8.2c0 3 1.4 5 3.5 6.3V20.5h9.4v-3.2c2.1-1.3 3.5-3.3 3.5-6.3A8.2 8.2 0 0 0 12 2.8zM8.5 9.3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM15.5 9.3a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z', ''],
    estrela: ['M12 1.5l2.8 7.7L22.5 12l-7.7 2.8L12 22.5l-2.8-7.7L1.5 12l7.7-2.8z', ''],
      petala: ['M12 21.5C4.5 17.5 3.5 7.5 9.8 2.5L12 5.2l2.2-2.7c6.3 5 5.3 15-2.2 19z', ''],
    folha: ['M20.5 3.5C9 2.5 3 8.5 5 16.8l-2.2 3.2 1.5 1.3L6.8 19C15 20.5 20.5 14 20.5 3.5z', ''],
    sol: ['M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
        'M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M19.2 4.8l-1.7 1.7M6.5 17.5l-1.7 1.7'],
    lua: ['M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11z', ''], nuvem: ['M7 18.5a4.6 4.6 0 0 1-.5-9.2A6.2 6.2 0 0 1 18.2 10.5a4 4 0 0 1-.7 8z', ''],
    chuva: ['M7 14a4 4 0 0 1-.4-8A5.6 5.6 0 0 1 17.3 7a3.6 3.6 0 0 1-.6 7z', 'M8 17.5l-1.2 3.5M12.5 17.5l-1.2 3.5M17 17.5l-1.2 3.5'],
    tempestade: ['M7 13a4 4 0 0 1-.4-8A5.6 5.6 0 0 1 17.3 6a3.6 3.6 0 0 1-.6 7zM13 14l-4.5 5h3L10 23.5l5.5-6h-3z', ''],
    areia: ['', 'M3 7c3-3 6 3 9 0s6 3 9 0M3 12.5c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0'], nevoa: ['', 'M5 7h13M3 12h13M8 17h13'],
    cidade: ['M2.5 21V10.5L7 7.5v3.8L12 4l5 7.3V7.5l4.5 3V21h-6.8v-5.2H9.3V21z', ''], casa: ['M12 3 2.3 11.3H5v9.2h5.2v-6h3.6v6H19v-9.2h2.7z', ''],
    portal: ['M12 7l1.3 3.7L17 12l-3.7 1.3L12 17l-1.3-3.7L7 12l3.7-1.3z', 'M12 2.5c4.7 0 7 4.5 7 9.5s-2.3 9.5-7 9.5S5 17 5 12s2.3-9.5 7-9.5z'],
    missao: ['M12 1.5 21 12l-9 10.5L3 12z', ''], exclama: ['M10.3 3h3.4l-.7 11h-2zM12 16.5a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2z', ''],
    ok: ['', 'M4.5 12.5l5 5L19.5 7'], livro: ['M4 4h7l1 1 1-1h7v15h-7l-1 1.3-1-1.3H4z', ''],
      dica: ['M12 2.5a7 7 0 0 0-4 12.7V18h8v-2.8A7 7 0 0 0 12 2.5zM8.5 19.5h7V21h-7z', ''],
    fala: ['M3 4.5h18v12h-9.5L6 21.5v-5H3zM7.5 9.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM12 9.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM16.5 9.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z', ''],
    bolha: ['M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM9 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', ''],
      dragao: ['M3 5c5 0 7 2 8.5 5L14 4l1.5 5.5L21 7l-2.5 5 3 2.5-4.500.8c-1 3.5-4 5.7-8 5.7 1.3-1 2-2 2-3.5C7 17 4 13 3 5z', ''],
    luz: ['M12 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z', 'M12 2v2M12 20v2M2 12h2M20 12h2'],
      vento: ['', 'M3 9h11a3 3 0 1 0-3-3M3 13.5h15a3 3 0 1 1-3 3M3 18h7'],
    poe: ['M12 2.5 21 7v10l-9 4.5L3 17V7zM12 5.2 6.6 7.9 12 10.6l5.4-2.7z', ''], marca: ['M7 3.5h12l-3 4.2 3 4.3H7z', 'M6 2.5v19'],
      espera: ['M7 4h10v16H7z', ''],
  };
  const svg = (n, c = '') => { const q = IC[n] || IC.missao;
    return `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${q[0] ? `<path d="${q[0]}" fill="currentColor" fill-rule="evenodd"/>` : ''}${
    q[1] ? `<path d="${q[1]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>`; };
  const P2 = {};
  function icone(g, n, x, y, t, cor) {
    const q = P2[n] || (P2[n] = (IC[n] || IC.missao).map(d => d ? new Path2D(d) : null)); g.save(); g.translate(x - t / 2, y - t / 2);
    g.scale(t / 24, t / 24);
    if (q[0]) { g.fillStyle = cor; g.fill(q[0], 'evenodd'); } if (q[1]) { g.strokeStyle = cor; g.lineWidth = 2.3; g.lineCap = g.lineJoin = 'round';
      g.stroke(q[1]); } g.restore();
  }

  // ================= utilidades: só mexem na página quando o valor muda =================
  const txt = (n, v) => { if (n._t !== v) { n._t = v; n.textContent = v; } }, htm = (n, v) => { if (n._t !== v) { n._t = v; n.innerHTML = v; } };
  const va = (n, k, v) => { const c = n._v || (n._v = {}); if (c[k] !== v) { c[k] = v; n.style.setProperty(k, v); } };
  const cl = (n, k, on) => { on = !!on; const c = n._c || (n._c = {}); if (c[k] !== on) { c[k] = on; n.classList.toggle(k, on); } };
  const novo = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const mexe = (n, q, o) => { if (!calmo.matches && n.animate) n.animate(q, typeof o === 'number' ? { duration: o, easing: 'cubic-bezier(.16,.84,.3,1)' }
      : o); };
  const milhar = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
    limpa = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dist = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km', corHex = c => typeof c === 'number'
    ? '#' + c.toString(16).padStart(6, '0') : c;
  const EL = { fogo: '#ff8a4a', gelo: '#8fdcff', raio: '#ffe45c', vento: '#9df5cf', luz: '#ffeaa0', sombra: '#b07cff', terra: '#d9a56c', eter: '#d59bff',
      agua: '#6ab8ff', cura: '#8df2ae', natureza: '#8ee05a', vapor: '#f0b070' };
  const OURO = '#f3cf7a', OURO2 = '#ffeebf', NOITE = '#0d1230', CIANO = '#7fe6ff', VIDA = '#ff5b7a', TEXTO = '#f5f7ff',
    FN = '"M PLUS Rounded 1c",system-ui,sans-serif', FT = '"Reggae One","M PLUS Rounded 1c",sans-serif';

  let E = {}, raiz = null, G = null, Z = 1, DPR = 1, layout = '', pequena = false, t = 0, tq = 0, vivo = false, tMapa = 0, tBus = 0;
  // Canvas que acompanha o zoom da interface: g.novo() devolve o contexto limpo e na escala certa
  function tela(n, w, h) { const g = n.getContext('2d'); let k = 0; n.style.width = w + 'px'; n.style.height = h + 'px';
    return { n, g, w, h, limpo() { const q = Math.min(3, Z * DPR); if (q !== k) { k = q; n.width = Math.round(w * q); n.height = Math.round(h * q); }
        g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); return g; },
      tam(a, b) { if (a === w && b === h) return; w = this.w = a; h = this.h = b; k = 0; n.style.width = w + 'px'; n.style.height = h + 'px'; } }; }

  // Ponto do mundo → pixel da janela. frente = false quando está atrás da câmera
  function projeta(G, x, y, z, o = {}) {
    const c = G.cam0, d = G.camDir, yaw = Math.atan2(-d[0], -d[2]), rx = Math.cos(yaw), rz = -Math.sin(yaw), ux = -rz * d[1],
      uy = rz * d[0] - rx * d[2], uz = rx * d[1];
    const X = x - c[0], Y = y - c[1], Q = z - c[2], f = X * d[0] + Y * d[1] + Q * d[2], r = X * rx + Q * rz, u = X * ux + Y * uy + Q * uz,
      k = innerHeight / 2 / Math.tan((G.vfov || 1.22) / 2);
    o.frente = f > .1; const q = Math.max(Math.abs(f), .1); o.x = innerWidth / 2 + r / q * k; o.y = innerHeight / 2 - u / q * k;
    o.d = Math.hypot(X, Y, Q); return o;
  }

  // ================= retratos =================
  const RETR = new Map(); const NOMES_P = { lyra: 'Lyra', kaede: 'Kaede', tobias: 'Tobias', nyx: 'Nyx', soren: 'Soren', pip: 'Pip', nerine: 'Nerine' };
  function retrato(G, quem, tam = 128, expr = 'neutro') {
    try {
      const k = typeof quem === 'string' ? quem : quem && (quem.comp || quem.npc) || '';
      if (k === 'pip' || quem && quem.tipo === 'pip') { const q = 'pip' + tam + expr; let u = RETR.get(q); if (!u && Reg.kitMonstro) {
        const ex = { neutro: 'normal', riso: 'feliz', fala1: 'fala', determinado: 'bravo' }[expr] || expr;
        const c = Reg.kitMonstro.retrato(G, 'pip', tam, tam, { expr: ex, zoom: 1.12, giro: -.35 }); u = c ? c.toDataURL() : ''; RETR.set(q, u); }
        return u || ''; }
      if (typeof Personagem === 'undefined') return '';
      const v = quem && quem.visual || (Reg.npc[k] && (typeof Reg.npc[k].visual === 'object' ? Reg.npc[k].visual : Personagem.prontos[Reg.npc[k].visual]))
        || Personagem.prontos[k];
      if (v) return Personagem.foto(v, tam, tam, { corte: 'busto', expr, zoom: 1.18, dy: .02 });
      if (quem && quem.tipo && Reg.kitMonstro) { const q = quem.tipo + tam; let u = RETR.get(q);
        if (!u) { const c = Reg.kitMonstro.retrato(G, quem.tipo, tam, tam, {}); u = c ? c.toDataURL() : ''; RETR.set(q, u); } return u; }
    } catch (e) { if (!retrato.av) { retrato.av = 1; console.error('retrato do hud', e); } } return '';
  }
  const visJog = P => typeof Personagem === 'undefined' ? null : Personagem.visualJogador ? Personagem.visualJogador(P) : P.visual || Personagem.padrao();
  const fotoJog = (P, expr) => { const v = visJog(P);
    try { return v ? Personagem.foto(v, 200, 220, { corte: 'busto', expr, yaw: .34, zoom: 1.2, dy: .035 }) : ''; } catch (e) { return ''; } };

  // ================= montagem =================
  function monta() {
    raiz = $('hud'); raiz.classList.add('fora');
    raiz.innerHTML = `<div class="h-jog" data-h="jog"><div class="h-ret" data-h="ret"><div class="h-ret-f"></div><img class="h-ret-i" data-h="retI" alt="">
        <div class="h-ret-a"></div><div class="h-ret-d" data-h="dor"></div>
        <div class="h-niv" data-h="niv"><b data-h="nivN">1</b></div></div>
      <div class="h-bars"><p class="h-nome"><b data-h="nome"></b><span data-h="classe"></span><em data-h="xpM"></em></p>
        <div class="h-lin vida" data-h="bVida"><div class="barra vida"><i class="ras"></i><i class="cheio"></i><u></u></div>
          <b class="h-num" data-h="nVida"></b></div>
        <div class="h-lin mana" data-h="bMana"><div class="barra mana"><i class="ras"></i><i class="cheio"></i></div><b class="h-num" data-h="nMana"></b></div>
        <div class="h-lin vigor" data-h="bVigor"><div class="barra vigor"><i class="cheio"></i></div></div><ul class="h-efs" data-h="efs"></ul></div></div>
      <div class="h-lado"><div class="h-grupo" data-h="grupo"></div><p class="h-ordem" data-h="ordem" hidden></p></div>
      <div class="h-topo" data-h="topo"><canvas data-h="bus"></canvas>
        <div class="h-chefe" data-h="chefe" hidden><h3 data-h="chNome"></h3><p data-h="chTit"></p>
          <div class="h-ch-b"><i class="p"></i><div class="barra"><i class="ras"></i><i class="cheio"></i><u></u></div><i class="p"></i></div>
          <i class="h-post" data-h="chPost"></i><div class="h-ch-f" data-h="chFases"></div></div>
        <div class="h-alvo" data-h="alvo" hidden><p><small data-h="alNv"></small><b data-h="alNome"></b><span data-h="alFr"></span></p>
          <div class="barra"><i class="ras"></i><i class="cheio"></i></div></div>
        <div class="h-avisos" data-h="avisos" role="status" aria-live="polite"></div></div>
      <div class="h-dir" data-h="dir"><div class="h-mapa" data-h="mapaC"><canvas data-h="mapa"></canvas></div>
        <div class="h-hora" data-h="hora"><canvas data-h="dial"></canvas><b data-h="horaT"></b><small data-h="diaT"></small><i data-h="cliI"></i></div>
        <p class="h-onde" data-h="onde"></p>
        <div class="h-missao" data-h="mis" hidden><h4>${svg('missao')}<span data-h="misT"></span></h4><p data-h="misP"></p>
          <div class="h-mis-r"><span data-h="misN"></span><em data-h="misD"><i data-h="misS"></i><b data-h="misM"></b></em></div></div>
        <div class="h-evento" data-h="evt" hidden><i data-h="evtI"></i><span><b data-h="evtN"></b><small data-h="evtT"></small></span></div></div>
      <canvas class="h-mira" data-h="mira"></canvas>
      <div class="h-inter" data-h="inter" hidden><i class="lo"></i>
        <div>${Controle.kbd('E', 'interage')}<span><small data-h="inR"></small><b data-h="inN"></b></span></div></div>
      <div class="h-combo" data-h="combo" hidden><b data-h="coN"></b><span><em data-h="coR"></em><small>golpes</small></span><i data-h="coT"></i></div>
      <div class="h-feed" data-h="feed"></div><div class="h-falas" data-h="falas" role="log"></div><div class="h-faixa" data-h="faixa" role="status"></div>
      <div class="h-base" data-h="base"><div class="h-ar" data-h="ar" hidden>${'<i></i>'.repeat(10)}</div><p class="h-item" data-h="item"></p>
        <div class="h-mao" data-h="mao"></div></div>
      <canvas class="h-mag" data-h="mag"></canvas><canvas class="h-vei" data-h="vei"></canvas>`;
    E = {}; for (const n of raiz.querySelectorAll('[data-h]')) E[n.dataset.h] = n;
    E.mundo = novo('h-mundo'); E.mundo.id = 'hud-mundo'; raiz.before(E.mundo);      // vida dos inimigos: camada por baixo dos balões de fala
    for (let i = 0; i < 9; i++) {
      const s = novo('slot vazio', `<img alt="" hidden><b class="n"></b><i class="dur" hidden></i><span class="k">${i + 1}</span>`); s.dataset.i = i;
      s.q = [...s.children]; E.mao.append(s); }
    E.C = { bus: tela(E.bus, 480, 50), mapa: tela(E.mapa, 184, 184), mira: tela(E.mira, 260, 260), mag: tela(E.mag, 330, 104),
        vei: tela(E.vei, 250, 160), dial: tela(E.dial, 30, 30) };
    E.mao.addEventListener('pointerdown', e => { const s = e.target.closest('.slot');
        if (s && G.touch && G.state === 'jogo') { e.preventDefault(); G.escolhe(+s.dataset.i); if (navigator.vibrate) navigator.vibrate(8); } });
    // réguas de vida e afins: guardam a fração e escolhem o rastro (dano: branco atrasado; cura: verde à frente)
    for (const k of ['bVida', 'bMana', 'bVigor', 'chefe', 'alvo']) { const b = E[k]; b.regua = regua(b.querySelector('.barra')); }
  }
  function regua(b) { const ch = b.querySelector('.cheio'), ra = b.querySelector('.ras'); let v = -1;
    return (f, seco) => { f = Math.round(clamp(f, 0, 1) * 1000) / 1000; if (f === v) return; const cura = f > v && v >= 0; cl(b, 'cura', cura);
      cl(b, 'seco', !!seco || v < 0); v = f;
    ch.style.transform = `scaleX(${f})`; if (ra) ra.style.transform = `scaleX(${f})`; }; }

  // Tamanho: a interface é desenhada para 1280×720 e ampliada por zoom. Telas pequenas ganham arranjo próprio.
  function mede() {
    const W = innerWidth, A = innerHeight, peq = W < 900 || A < 520, l = (peq ? W < A ? 'pe' : 'deitado' : 'normal') + (G.touch ? ' toque' : ''),
      r = Math.min(W / 1280, A / 720), op = (G.opt.escalaHud || 100) / 100;
    // o ajuste de tamanho vale até onde barra rápida, magias e barra de chefe ainda cabem lado a lado
    Z = peq ? clamp(Math.min(W, A) / 440, .74, 1.15) * clamp(op, .8, 1.08) : Math.min(clamp(r > 1 ? 1 + (r - 1) * .86 : r, .78, 2.6) * op, W / 1180,
        A / 620);
    DPR = Math.min(2, devicePixelRatio || 1); raiz.style.setProperty('--z', Z.toFixed(3));
    raiz.style.zoom = E.mundo.style.zoom = Z; pequena = peq; document.body.classList.toggle('hud-peq', peq);
    if (l !== layout) { layout = l; for (const k of ['normal', 'deitado', 'pe', 'toque']) raiz.classList.toggle(k, l.split(' ').includes(k));
      const c = l.startsWith('deitado'); (c ? E.topo : E.dir).insertBefore(E.mis, c ? E.avisos : E.evt);
      E.C.mapa.tam(...(peq ? [118, 118] : [184, 184])); E.C.bus.tam(peq ? 300 : 480, peq ? 28 : 50); }
    for (const k in E.C) E.C[k].sig = ''; mosX = NaN; tq = 0;
  }

  // ================= jogador =================
  let exprT = 0, exprF = '', fotoK = '', expr0 = '', aquece = [], pontoDor = 0, efs = new Map();
  function pedeExpr(e, s) { exprF = e; exprT = s; }
  function atualizaJogador(P, dt) {
    const cri = G.modo === 'criativo', f = P.hp / P.hpMax; exprT -= dt; const luta = tLuta > 0, ex = exprT > 0 ? exprF : P.morto ? 'pisca' : f < .28
      ? 'dor' : f < .55 ? 'determinado' : luta ? 'determinado' : 'neutro';
    if (ex !== expr0) { expr0 = ex; const u = fotoJog(P, ex); if (u && E.retI._u !== u) { E.retI._u = u; E.retI.src = u; } }
    cl(E.jog, 'criativo', cri && Criativo.op.imortal); E.bVida.regua(f); E.bMana.regua(P.manaMax ? P.mana / P.manaMax : 0);
    E.bVigor.regua(P.vigorMax ? P.vigor / P.vigorMax : 1); cl(E.bVida, 'baixa', f < .28 && !cri); cl(E.bVigor, 'cheia', P.vigor >= P.vigorMax - .5);
    cl(E.bVigor, 'baixa', P.vigor < P.vigorMax * .18);
    htm(E.nVida, `${Math.ceil(P.hp)}<small>/${Math.round(P.hpMax)}</small>`);
    htm(E.nMana, `${Math.floor(P.mana)}<small>/${Math.round(P.manaMax)}</small>`); txt(E.nivN, String(P.nivel)); const nx = xpNivel(P);
    va(E.niv, '--v', (nx ? clamp(P.xp / nx, 0, 1) : 0).toFixed(3));
  }
  const xpNivel = P => { if (typeof RPG !== 'undefined') for (const k of ['precisa', 'xpNivel']) { const q = RPG[k];
      if (typeof q === 'function') { const v = q.call(RPG, P.nivel); if (v > 0) return v; } else if (q > 0) return q; }
    return P.xpProx || Math.round(60 * P.nivel ** 1.5); };
  const EF = { fogo: ['fogo', 'fogo', 'Em chamas'], gelo: ['gelo', 'gelo', 'Congelando'], raio: ['raio', 'raio', 'Eletrizado'],
      veneno: ['veneno', '#9be35a', 'Envenenado'], lento: ['lento', '#9aa8d8', 'Lento'], atordoado: ['atordoado', '#ffe45c', 'Atordoado'],
    forca: ['espada', '#ff9a5a', 'Força', 1], defesa: ['escudo', '#c9d4ee', 'Defesa', 1], agilidade: ['asa', '#9df5cf', 'Agilidade', 1],
      regen: ['coracao', '#86eba0', 'Regeneração', 1], escudo: ['escudo', '#7fe6ff', 'Barreira', 1], marca: ['trava', '#ff5b7a', 'Marcado'],
      medo: ['caveira', '#b07cff', 'Medo'] };
  function atualizaEfeitos(P) {
    const vis = new Set(); for (const q of P.efeitos || []) { const d = EF[q.k]; if (!d || !(q.t > 0) || vis.has(q.k)) continue; vis.add(q.k);
      let o = efs.get(q.k);
      if (!o) { const n = novo('h-ef' + (d[3] ? ' bom' : ''), `<u></u>${svg(d[0])}`, 'li'); n.title = d[2];
        n.style.setProperty('--el', EL[d[1]] || d[1]); E.efs.append(n); efs.set(q.k, o = { n, max: q.t0 || q.t });
        mexe(n, [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 260); }
      o.max = Math.max(o.max, q.t); va(o.n, '--v', (q.t / o.max).toFixed(2)); cl(o.n, 'acaba', q.t < 3); }
    for (const [k, o] of efs) if (!vis.has(k)) { o.n.remove(); efs.delete(k); }
  }

  // ---------- grupo: companheiros, invocações e o golpe em dupla ----------
  const grupo = new Map(), ORD = { espera: ['espera', 'Esperando'], ataca: ['espada', 'Atacando'], solto: ['vento', 'À vontade'] };
  let falante = null, falanteT = 0;
  const listaDe = f => { try { return Array.from(f() || []).filter(Boolean); } catch (e) { return []; } };
  function atualizaGrupo() {
    const M = listaDe(() => typeof Grupo !== 'undefined' && Grupo.membros),
      I = listaDe(() => typeof Invoca !== 'undefined' && Invoca.ativas).filter(e => e && e.hpMax).slice(0, 3), vis = new Set(),
      D = typeof Grupo !== 'undefined' && Grupo.dupla || null;
    for (const e of M.concat(I)) {
      if (vis.has(e)) continue; vis.add(e); let o = grupo.get(e); const k = e.comp || e.npc || '', cai = !!(e.morto || e.caido > 0 || e.hp <= 0),
        inv = !e.comp && !e.visual;
      if (!o) { const n = novo('h-comp' + (inv ? ' inv' : ''), `<div class="f"><u></u><img alt=""><em></em></div>
          <div class="b"><b>${limpa(e.nome || NOMES_P[k] || Reg.npc[k] && Reg.npc[k].nome || e.def && e.def.nome || 'Aliado')}</b>
          <div class="barra vida"><i class="ras"></i><i class="cheio"></i></div><p></p></div>`);
        E.grupo.append(n);
        grupo.set(e, o = { n, r: regua(n.querySelector('.barra')), i: n.querySelector('img'), u: n.querySelector('u'), c: n.querySelector('em'),
              d: n.querySelector('p'), ex: '' }); mexe(n, [{ transform: 'translateX(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380); }
      const f = e.hp / e.hpMax, fala_ = falante === e && falanteT > 0, ex = cai ? 'pisca' : fala_ ? 'riso' : f < .3 ? 'dor' : 'neutro';
      o.r(cai ? 0 : f); if (o.ex !== ex) { o.ex = ex; const u = retrato(G, e, 112, ex); if (u) o.i.src = u; } cl(o.n, 'caido', cai);
      cl(o.n, 'baixa', f < .3 && !cai); cl(o.n, 'falando', fala_); txt(o.c, e.caido > 0 ? String(Math.ceil(e.caido)) : '');
      const du = D && D.quem === k && k, q = du ? clamp(+D.carga || 0, 0, 1) : 0; va(o.u, '--v', q.toFixed(2)); cl(o.n, 'pronto', du && D.pronto);
      if (o.dp !== (du && D.pronto)) { o.dp = du && D.pronto;
        o.d.innerHTML = o.dp
          ? `${G.touch ? '' : Controle.kbd(limpa(String(D.tecla || 'Y').replace(/^Key/, '')), 'dupla')}<span>${limpa(D.nome || 'Golpe em dupla')}</span>` : ''; if (o.dp) mexe(o.d, [{ transform: 'translateX(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320); }
    }
    for (const [e, o] of grupo) if (!vis.has(e)) { o.n.remove(); grupo.delete(e); }
    const od = M.length && Grupo.ordemAtual || 'segue'; if (E.ordem._o !== od) { E.ordem._o = od; const q = ORD[od]; E.ordem.hidden = !q;
      if (q) { E.ordem.innerHTML = svg(q[0]) + `<span>${q[1]}</span>` + (G.touch ? '' : Controle.kbd('O', 'ordem'));
        mexe(E.ordem, [{ opacity: 0 }, { opacity: 1 }], 260); } }
  }

  // ================= barra rápida =================
  let maoSuja = true, itemT = 0, sel0 = -1;
  function atualizaMao(P) {
    maoSuja = false; const S = P.bag.s;
    [...E.mao.children].forEach((n, i) => { const s = S[i], q = s ? s.id + ':' + s.n + ':' + (s.d ?? '') + (s.af ? 'a' + s.af.length : '') + (s.m || '')
          : ''; cl(n, 'sel', i === P.sel); cl(n, 'viz', Math.abs(i - janela(P.sel)) < 3); if (n._q === q) return;
        const [im, nu, du] = n.q, v = n._id, vn = n._n || 0; n._q = q; n._id = s && s.id; n._n = s ? s.n : 0;
      cl(n, 'vazio', !s); if (!s) { im.hidden = true; nu.textContent = ''; du.hidden = true; delete n.dataset.rar; return; }
      const it = thing(s.id), mx = s.id >= 256 && it.dur, ra = raridade(s);
      if (v !== s.id) { im.src = Icons.get(s.id); im.hidden = false; } if (n.dataset.rar !== String(ra)) n.dataset.rar = ra;
      nu.textContent = s.n > 1 ? s.n : ''; du.hidden = !(mx && s.d !== undefined && s.d < mx);
      if (!du.hidden) du.style.setProperty('--v', Math.max(.04, s.d / mx).toFixed(3));
      if (s.n > vn && vivo) mexe(im, [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 240); });
    if (P.sel !== sel0) { sel0 = P.sel; mostraItem(P); }
  }
  // Nome e raridade já com afixos e melhorias, quando o RPG existe
  const raridade = s => { try { if (s.af && typeof RPG !== 'undefined' && RPG.rar) return RPG.rar(s) || 0; } catch (e) { /* cai no catálogo */ }
    return thing(s.id).rar || 0; };
  const nomeItem = s => { try { if ((s.af || s.m) && typeof RPG !== 'undefined' && RPG.nome) return RPG.nome(s); } catch (e) { /* cai no catálogo */ }
    return thing(s.id).name; };
  const janela = s => clamp(s, 2, 6);                 // no toque aparecem 5 espaços em volta do escolhido
  function mostraItem(P) { const s = P.item; if (!s) { itemT = 0; cl(E.item, 'on', false); return; }
    const it = thing(s.id), ex = it.tipo === 'arma' ? `Dano ${it.dano}` : it.cura ? `Cura ${it.cura}` : it.mana && it.tipo === 'pocao' ? `Mana ${it.mana}`
      : '';
    E.item.dataset.rar = raridade(s);
    htm(E.item, `<b>${limpa(nomeItem(s))}</b>${ex ? `<small>${ex}</small>` : ''}${it.elem ? `<small class="elem-cor" data-elem="${it.elem}">${it.elem[0].toUpperCase() + it.elem.slice(1)}</small>` : ''}`); cl(E.item, 'on', true); itemT = 1.9; }

  // ================= magias =================
  const TEC = ['R', 'F', 'Z', 'X', 'G'], icM = new Map(), pronta = [0, 0, 0, 0, 0], era = [0, 0, 0, 0, 0], nega = [0, 0, 0, 0, 0];
  const TREME = [{ translate: '-6px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '3px 0' }, { translate: '0 0' }];
  function negou(k, motivo) {
    const P = G.player, i = k && k === P.suprema ? 4 : (P.magias || []).indexOf(k); if (i >= 0) nega[i] = 1;
    if (motivo === 'mana') { mexe(E.bMana, TREME, 320); mexe(E.bMana, [{ filter: 'brightness(2.2) saturate(.4)' }, { filter: 'none' }], 480); } }
  function iconeMagia(k, tam) { const q = k + tam; let c = icM.get(q);
    if (!c) { c = document.createElement('canvas'); c.width = c.height = tam; const g = c.getContext('2d'), m = Reg.magia[k];
      try { if (m && m.icone) m.icone(g, tam); else icone(g, IC[m && m.elem] ? m.elem : 'estrela', tam / 2, tam / 2, tam * .7, '#fff');
        } catch (e) { icone(g, 'estrela', tam / 2, tam / 2, tam * .7, '#fff'); } icM.set(q, c); } return c; }
  function pintaMagia(g, x, y, r, k, o = {}) {
    const m = k && Reg.magia[k], cor = m ? EL[m.elem] || CIANO : '#6d7bb8', sup = o.sup; g.save(); g.translate(x, y);
    if (sup && m && o.k <= 0 && !o.falta && o.t !== undefined) { g.save(); g.rotate(o.t * .5); g.fillStyle = cor;
      for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.globalAlpha = i & 1 ? .28 : .5; g.beginPath(); g.moveTo(-r * .16, -r * .9);
        g.lineTo(0, -r * (i & 1 ? 1.24 : 1.36)); g.lineTo(r * .16, -r * .9); g.fill(); } g.restore(); }
    const forma = R => { g.beginPath();
      if (sup) for (let i = 0; i < 8; i++) { const a = TAU / 16 + i * TAU / 8; g.lineTo(Math.cos(a) * R * 1.04, Math.sin(a) * R * 1.04); }
      else g.arc(0, 0, R, 0, TAU); g.closePath(); };
    forma(r); g.fillStyle = 'rgba(9,12,34,.84)'; g.fill(); const q = g.createRadialGradient(0, r * .7, 0, 0, r * .3, r * 1.3); q.addColorStop(0, cor);
    q.addColorStop(1, 'rgba(20,26,66,0)'); g.globalAlpha = m ? .55 : .15; g.fillStyle = q; g.fill(); g.globalAlpha = 1;
    if (m) { g.save(); forma(r - 2); g.clip(); const T = r * 2.24; if (o.falta) g.globalAlpha = .42; else if (o.k > 0) g.globalAlpha = .6;
      g.drawImage(iconeMagia(k, 96), -T / 2, -T / 2, T, T); g.globalAlpha = 1;
      if (o.falta) { g.fillStyle = 'rgba(30,60,170,.35)'; g.fillRect(-r, -r, r * 2, r * 2); }
      if (o.k > 0) { g.fillStyle = 'rgba(6,8,28,.72)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.5, -TAU / 4 + TAU * (1 - o.k), TAU * .75);
        g.fill(); } g.restore(); }
    forma(r); g.lineWidth = r * .16; g.strokeStyle = NOITE; g.stroke(); g.lineWidth = r * .085;
    g.strokeStyle = m && o.k <= 0 && !o.falta ? cor : 'rgba(150,162,215,.6)'; g.stroke();
    if (m && o.k > 0) { g.beginPath(); g.arc(0, 0, r, -TAU / 4, -TAU / 4 + TAU * (1 - o.k)); g.strokeStyle = cor; g.stroke();
      if (o.seg > .05) { g.font = `800 ${r * .72}px ${FN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4;
        g.strokeStyle = 'rgba(8,10,32,.9)'; const s = o.seg < 1 ? o.seg.toFixed(1).replace('.', ',') : String(Math.ceil(o.seg)); g.strokeText(s, 0, 1);
        g.fillStyle = '#fff'; g.fillText(s, 0, 1); } }
    if (o.nega > 0) { g.globalAlpha = o.nega; forma(r); g.fillStyle = 'rgba(255,60,96,.5)'; g.fill(); g.lineWidth = r * .16; g.strokeStyle = VIDA;
      g.stroke();
      g.globalAlpha = 1; }
    if (o.pronta > 0) { const p = 1 - o.pronta; g.globalAlpha = o.pronta; forma(r * (1 + p * .5)); g.lineWidth = r * .16 * o.pronta;
      g.strokeStyle = '#fff'; g.stroke(); g.globalAlpha = o.pronta * .5; forma(r); g.fillStyle = '#fff'; g.fill(); }
    g.restore();
  }
  // Estado de cada magia do jogador (também para os botões de toque)
  function estadoMagia(P, i) { const k = i < 4 ? P.magias && P.magias[i] : P.suprema, m = k && Reg.magia[k]; if (!m) return { chave: null, k: 0 };
    const q = typeof Magia !== 'undefined' && Magia.recarga ? clamp(+Magia.recarga(k) || 0, 0, 1) : 0,
      seg = typeof Magia !== 'undefined' && Magia.falta ? Magia.falta(k) : q * (m.recarga || 0),
      mana = typeof Magia !== 'undefined' && Magia.custo ? Magia.custo(k) : m.custo || 0;
    return { chave: k, k: q, seg, falta: G.modo !== 'criativo' && P.mana < mana, custo: mana, sup: i === 4,
        pronta: pronta[i], nega: nega[i] }; }
  function atualizaMagias(P, dt) {
    const C = E.C.mag, tem = !!(P.magias && P.magias.some(Boolean) || P.suprema), usa = tem && !veic(); cl(C.n, 'on', usa && !G.touch);
    if (!tem) return; const L = [0, 1, 2, 3, 4].map(i => estadoMagia(P, i)); let sig = '';
    L.forEach((q, i) => { if (era[i] > 0 && q.k <= 0 && q.chave) pronta[i] = 1; era[i] = q.k; pronta[i] = Math.max(0, pronta[i] - dt * 2.4);
        nega[i] = Math.max(0, nega[i] - dt * 2.6); q.nega = nega[i]; q.pronta = pronta[i];
        sig += (q.nega ? q.nega.toFixed(2) : '') + q.chave + ':' + Math.round(q.k * 120) + (q.falta ? 'f' : '') + Math.round(q.pronta * 12) + ','; });
    est.mag = L; if (!usa || G.touch) return; const viva = L[4].chave && L[4].k <= 0 && !L[4].falta && !calmo.matches;
    if (viva) sig += Math.floor(t * 20); const ct = Controle.on, mg = Controle.magia; if (ct) sig += 'c' + mg + Controle.estilo + Controle.figuras;
    if (sig === C.sig) return; C.sig = sig; const g = C.limpo();
    let x = C.w - (L[4].chave ? 94 : 14);
    for (const i of [4, 3, 2, 1, 0]) { const q = L[i]; if (!q.chave) continue;
      const r = i < 4 ? 23 : 35, y = 44, X = i < 4 ? (x -= i === 3 || !L.slice(i + 1, 4).some(m => m.chave) ? 25 : 58) : C.w - 45;
      pintaMagia(g, X + (calmo.matches ? 0 : Math.sin(q.nega * 26) * q.nega * 5), y, r, q.chave, { ...q, t });
      if (mg) { g.strokeStyle = '#ffe08a'; g.lineWidth = 2.5; g.beginPath(); g.arc(X, y, r + 3.5, 0, 7); g.stroke(); }
      if (ct) { Controle.pinta(g, X - (i < 4 ? 10 : 15), y + r + 13, 19, Controle.casa(i)); if (!mg) Controle.pinta(g, X, y - r - 6, 13, 'magia'); } else tecla(g, X - (i < 4 ? 9 : 11), y + r + 13, TEC[i]);
      g.font = `800 13px ${FN}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,10,34,.85)';
      g.strokeText(q.custo, X + 5, y + r + 13.5); g.fillStyle = q.falta ? '#ff9a9a' : '#a9d0ff'; g.fillText(q.custo, X + 5, y + r + 13.5); }
  }
  function tecla(g, x, y, s) { g.fillStyle = '#8e9bd4'; rr(g, x - 9, y - 8, 18, 18, 4); g.fill(); g.fillStyle = '#f4f6ff';
    rr(g, x - 9, y - 9, 18, 16, 4); g.fill(); g.fillStyle = '#1b1530'; g.font = `800 12px ${FN}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, x, y - .5); }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  // ================= bússola =================
  const CARD = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']; let marcos = [];
  const COR_M = { missao: OURO, cidade: '#ffffff', arena: '#ff8f9f', portal: '#d59bff', evento: '#ff9ecb', viagem: CIANO, grupo: '#86eba0',
      marcador: CIANO };
  function atualizaBussola(P) {
    const C = E.C.bus, W = C.w, A = C.h, h = -P.yaw, k = W / 2.5,
      sig = (Math.round(h * k * 1.5) + '|' + marcos.map(m => Math.round(angDif(Math.atan2(m.x - P.x, P.z - m.z), h) * k) + ':' + Math.round(m.d)).join());
    if (sig === C.sig) return; C.sig = sig; const g = C.limpo(), cx = W / 2, y = 15;
    const F = g.createLinearGradient(0, 0, W, 0); F.addColorStop(0, 'rgba(9,12,34,0)'); F.addColorStop(.22, 'rgba(9,12,34,.62)');
    F.addColorStop(.78, 'rgba(9,12,34,.62)'); F.addColorStop(1, 'rgba(9,12,34,0)'); g.fillStyle = F; g.fillRect(0, 3, W, 24);
    const L = g.createLinearGradient(0, 0, W, 0); L.addColorStop(0, 'rgba(243,207,122,0)'); L.addColorStop(.3, 'rgba(243,207,122,.9)');
    L.addColorStop(.7, 'rgba(243,207,122,.9)'); L.addColorStop(1, 'rgba(243,207,122,0)'); g.fillStyle = L; g.fillRect(0, 26, W, 1.5);
    g.fillRect(0, 2.5, W, .8);
    g.textAlign = 'center'; g.textBaseline = 'middle'; const alfa = x => clamp((W / 2 - Math.abs(x)) / (W * .2), 0, 1);
    // lugar de cada marco: o mais importante escolhe primeiro (missão, depois o mais perto); quem não cabe fica de fora
    const lim = W * .4, postos = [], cabe = (d, r) => !postos.some(q => Math.abs(q - d) < r);
    for (let i = marcos.length - 1; i >= 0; i--) { const m = marcos[i]; let d = angDif(Math.atan2(m.x - P.x, P.z - m.z), h) * k;
      m.borda = Math.abs(d) > lim; m.ve = false;
      if (m.borda) { if (!m.gruda) continue; d = Math.sign(d) * lim; }
      if (!cabe(d, 21)) { if (!m.gruda) continue; for (let n = 0; n < 9 && !cabe(d, 21); n++) d -= (Math.sign(d) || 1) * 7; }
      m.px = d; m.ve = true; postos.push(d); }
    for (let i = 0; i < 24; i++) { const d = angDif(i * TAU / 24, h) * k; if (Math.abs(d) > W / 2 || !cabe(d, i % 3 ? 12 : i % 6 ? 23 : 18)) continue;
      g.globalAlpha = alfa(d);
      if (i % 3 === 0) { const s = CARD[i / 3], gr = s.length === 1; g.font = `${gr ? 400 : 700} ${gr ? 17 : 12}px ${gr ? FT : FN}`;
        g.fillStyle = s === 'N' ? '#ffb0bd' : gr ? '#fff' : '#b9c3ea'; g.fillText(s, cx + d, y + .5); }
      else { g.fillStyle = 'rgba(200,210,255,.6)'; g.fillRect(cx + d - .7, y - 4, 1.4, 8); } }
    // marcos: do mais longe para o mais perto; a missão gruda na borda quando sai da faixa
    let foco = null, fd = 26;
    for (const m of marcos) { if (!m.ve) continue; const d = m.px, fora = m.borda;
      if (m.tipo !== 'missao' && Math.abs(d) < fd) { fd = Math.abs(d); foco = m; } g.globalAlpha = m.gruda ? 1 : alfa(d);
      const cor = m.cor || COR_M[m.tipo] || '#fff', X = cx + d;
      if (m.tipo === 'missao') { g.fillStyle = NOITE; losango(g, X, y, 11); g.fill(); g.fillStyle = cor; losango(g, X, y, 8.5); g.fill();
        g.fillStyle = NOITE; losango(g, X, y, 3); g.fill();
        if (fora) { g.fillStyle = cor; const s = Math.sign(d); g.beginPath(); g.moveTo(X + s * 14, y - 5); g.lineTo(X + s * 20, y);
          g.lineTo(X + s * 14, y + 5); g.fill(); } }
      else { g.beginPath(); g.arc(X, y, 10, 0, TAU); g.fillStyle = 'rgba(13,18,48,.85)'; g.fill(); g.lineWidth = 1.3; g.strokeStyle = cor;
        g.stroke(); icone(g, m.icone || 'cidade', X, y - .3, 13, cor); } }
    g.globalAlpha = 1; const leg = (m, forte) => { g.font = `${forte ? 800 : 700} 12px ${FN}`; g.lineWidth = 3.5; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(9,12,34,.8)'; const s = m.tipo === 'missao' ? dist(m.d) : `${m.nome}  ${dist(m.d)}`, x = clamp(cx + m.px, 50, W - 50);
      g.strokeText(s, x, 37.5); g.fillStyle = m.tipo === 'missao' ? OURO2 : '#fff'; g.fillText(s, x, 37.5); };
    const mi = marcos.find(m => m.tipo === 'missao' && m.ve); if (A < 40) { /* tela pequena: sem legendas */ }
    else { if (foco && !(mi && Math.abs(mi.px - foco.px) < 70)) leg(foco); if (mi) leg(mi, 1); }
    g.fillStyle = OURO2; g.beginPath(); g.moveTo(cx - 5, 0); g.lineTo(cx + 5, 0); g.lineTo(cx, 6); g.fill();
  }
  const losango = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); };

  // ================= minimapa: cada chunk vira um ladrilho 16×16 com a cor do topo e sombra de relevo =================
  const MOS = 18, mos = document.createElement('canvas'); mos.width = mos.height = MOS * 16; const mg = mos.getContext('2d');
  let mosX = NaN, mosZ = 0, corte = 255, moldura = null; const TINTA = Array.from({ length: 16 }, (_, i) => rampAt(i));
  function ladrilho(W, c, P) {
    const b = c.b, I = c.hudm || (c.hudm = new ImageData(16, 16)), H = c.hudh || (c.hudh = new Uint8Array(256)), d = I.data, ast = G.dim === 2;
    c.hudv = c.v + ':' + corte;
    for (let i = 0; i < 256; i++) {
      let y = corte; if (corte < 255) while (y > 1 && b[y << 8 | i] && SOLID[b[y << 8 | i]]) y--; const parede = corte < 255 && y < corte - 14;
      if (parede) y = corte; while (y > 0 && !b[y << 8 | i]) y--; let id = b[y << 8 | i], flor = null; let q;
      while (y > 1 && id && (KIND[id] === K.CROSS || KIND[id] === K.FLAT || KIND[id] === K.CLUSTER || KIND[id] === K.HANG)) {
        if (!flor) flor = BLOCKS[id].tint ? null : BLOCKS[id].col; y--; id = b[y << 8 | i]; } H[i] = y;   // planta só tinge o chão
      if (y <= 0 || !id) { q = ast ? [20, 18, 54] : [30, 34, 62]; d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2];
        d[i * 4 + 3] = ast ? 120 : 255; continue; }
      const B = BLOCKS[id]; q = B.tint ? TINTA[c.tint[i] & 15] : B.col; let r = q[0], v = q[1], a = q[2], k = 1;
      if (flor) { r = lerp(r, flor[0], .2); v = lerp(v, flor[1], .2); a = lerp(a, flor[2], .2); } if (parede) { r = 44; v = 42; a = 70; }
      else if (LIQ[id] === 1) { let p = 0; while (p < 14 && LIQ[b[y - p << 8 | i]]) p++; const m = p / 14; r = lerp(104, 34, m);
        v = lerp(206, 112, m); a = lerp(226, 196, m); }
      else { const n = i >= 16 && (i & 15) ? H[i - 17] : i >= 16 ? viz(W, c, -1, 0, i + 15 - 16, y) : (i & 15) ? viz(W, c, 0, -1, 240 + i - 1, y)
          : y, dh = clamp(y - n, -5, 5); k = 1.02 + dh * .085 + clamp((y - 66) * .0016, -.06, .16); }
      d[i * 4] = Math.min(255, r * k); d[i * 4 + 1] = Math.min(255, v * k); d[i * 4 + 2] = Math.min(255, a * (k < 1 ? k * .97 + .05 : k));
      d[i * 4 + 3] = 255;
    }
  }
  const viz = (W, c, dx, dz, i, y) => { const n = W.ch.get((c.cx + dx) * 65536 + c.cz + dz); return n && n.hudh ? n.hudh[i] : y; };
  function montaMosaico(W, P) {
    const X = Math.floor(P.x / 16) - MOS / 2, Q = Math.floor(P.z / 16) - MOS / 2, tudo = X !== mosX || Q !== mosZ;
    if (tudo) { mosX = X; mosZ = Q; mg.clearRect(0, 0, mos.width, mos.height); }
    let melhor = null, md = 1e9; const rr_ = est.raioMapa / 16 + 1.5;
    for (let z = 0; z < MOS; z++) for (let x = 0; x < MOS; x++) { const c = W.ch.get((X + x) * 65536 + Q + z); if (!c || !c.b) continue;
      if (c.hudv !== c.v + ':' + corte) { const d = (x - MOS / 2 + .5) ** 2 + (z - MOS / 2 + .5) ** 2;
        if (d < md && d < rr_ * rr_) { md = d; melhor = [c, x, z]; } } if (tudo && c.hudm) mg.putImageData(c.hudm, x * 16, z * 16); }
    if (melhor) { ladrilho(W, melhor[0], P); mg.putImageData(melhor[0].hudm, melhor[1] * 16, melhor[2] * 16); } return !!melhor || tudo;
  }
  function pintaMoldura(R, w) {                       // aro dourado com marcas, desenhado uma vez por tamanho
    const k = Math.min(3, Z * DPR), c = document.createElement('canvas'); c.width = c.height = Math.round(w * k); const g = c.getContext('2d');
    g.scale(k, k); g.translate(w / 2, w / 2); c.k = k; c.w0 = w;
    const v = g.createRadialGradient(0, 0, R * .72, 0, 0, R); v.addColorStop(0, 'rgba(9,12,40,0)'); v.addColorStop(1, 'rgba(9,12,40,.55)');
    g.fillStyle = v; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.lineWidth = 7; g.strokeStyle = 'rgba(13,18,48,.92)'; g.beginPath(); g.arc(0, 0, R + 1, 0, TAU); g.stroke();
    const o = g.createLinearGradient(-R, -R, R, R); o.addColorStop(0, OURO2); o.addColorStop(.35, OURO); o.addColorStop(.55, '#a9803a');
    o.addColorStop(.8, OURO); o.addColorStop(1, OURO2); g.strokeStyle = o; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, R + 3.2, 0, TAU); g.stroke();
    g.lineWidth = .9; g.globalAlpha = .7; g.beginPath(); g.arc(0, 0, R - 2, 0, TAU); g.stroke(); g.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(TAU / 8 + i * TAU / 4); g.translate(0, -R - 2.8); g.fillStyle = NOITE; losango(g, 0, 0, 6.5);
      g.fill(); g.fillStyle = OURO; losango(g, 0, 0, 4.3); g.fill(); g.fillStyle = '#fff8df'; losango(g, 0, -.8, 1.6); g.fill(); g.restore(); } return c;
  }
  function atualizaMapa(P, dt) {
    tMapa += dt; if (tMapa < 1 / 30) return; tMapa = 0; const W = G.world, C = E.C.mapa, w = C.w, R = w / 2 - 11, v = veic(), alvo = v ? 100 : w < 150
      ? 44 : 56; est.raioMapa = lerp(est.raioMapa, alvo, .06); const mexeu = montaMosaico(W, P), h = -P.yaw, esc = R / est.raioMapa, noite = G.sky
      && G.sky.night || 0;
    const B = est.pontos, sig = [Math.round(P.x * 3), Math.round(P.z * 3), Math.round(h * 90), Math.round(est.raioMapa * 4), Math.round(noite * 20),
        B.length, B.some(q => q.e) ? Math.floor(t * 15) : 0].join(); if (!mexeu && sig === C.sig) return; C.sig = sig;
    if (!moldura || moldura.w0 !== w || moldura.k !== Math.min(3, Z * DPR)) moldura = pintaMoldura(R, w);
    const g = C.limpo(); g.save(); g.translate(w / 2, w / 2); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); g.fillStyle = '#1a2150';
    g.fillRect(-R, -R, R * 2, R * 2); g.save(); g.rotate(-h); g.scale(esc, esc); g.imageSmoothingEnabled = esc < 1.2;
    g.drawImage(mos, mosX * 16 - P.x, mosZ * 16 - P.z); g.restore();
    if (noite > .02) { g.globalAlpha = noite * .42; g.fillStyle = '#101650'; g.fillRect(-R, -R, R * 2, R * 2); g.globalAlpha = 1; }
    const s = Math.sin(-h), c = Math.cos(-h), poe = (x, z) => { const a = (x - P.x) * esc, b = (z - P.z) * esc; return [a * c - b * s, a * s + b * c]; };
    // cone de visão e seta do jogador
    const co = g.createRadialGradient(0, 0, 4, 0, 0, R * .62); co.addColorStop(0, 'rgba(255,248,220,.5)'); co.addColorStop(1, 'rgba(255,248,220,0)');
    g.fillStyle = co; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .62, -TAU / 4 - .62, -TAU / 4 + .62); g.fill();
    for (const q of B) { const e = q.e; let [x, y] = poe(e ? e.x : q.x, e ? e.z : q.z), l = Math.hypot(x, y);
      if (l > R - 8) { if (!q.gruda) continue; const m = R - (q.t === 'missao' ? 15 : 12); x *= m / l; y *= m / l; }
      if (e && (e.morto || e.fora)) continue; pintaPonto(g, q, x, y, e); }
    g.fillStyle = NOITE; g.beginPath(); g.moveTo(0, -11); g.lineTo(8.5, 9); g.lineTo(0, 4.5); g.lineTo(-8.5, 9); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -8); g.lineTo(5.6, 6); g.lineTo(0, 2.6); g.lineTo(-5.6, 6); g.closePath(); g.fill();
    g.fillStyle = CIANO; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 2.6); g.lineTo(-5.6, 6); g.closePath(); g.fill(); g.restore();
    g.drawImage(moldura, 0, 0, w, w); const nx = w / 2 + Math.sin(-h) * (R + 2), ny = w / 2 - Math.cos(-h) * (R + 2); g.fillStyle = NOITE;
    g.beginPath(); g.arc(nx, ny, 9, 0, TAU); g.fill(); g.lineWidth = 1.4; g.strokeStyle = OURO; g.stroke(); g.font = `400 11px ${FT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffb0bd'; g.fillText('N', nx, ny + .5);
  }
  function pintaPonto(g, q, x, y, e) {
    const cor = q.cor, longeY = e && Math.abs(e.y - G.player.y) > 9; g.globalAlpha = longeY ? .5 : 1;
    if (q.t === 'missao') { g.fillStyle = NOITE; losango(g, x, y, 9); g.fill(); g.fillStyle = OURO; losango(g, x, y, 6.5); g.fill();
      g.fillStyle = '#fff8df'; losango(g, x, y, 2.5); g.fill(); }
    else if (q.icone) { g.fillStyle = 'rgba(13,18,48,.85)'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); icone(g, q.icone, x, y, 11, cor); }
    else if (q.t === 'grupo') { g.save(); g.translate(x, y); g.rotate(-(e.yaw - G.player.yaw)); g.fillStyle = NOITE; g.beginPath(); g.moveTo(0, -7);
      g.lineTo(5.8, 5.5); g.lineTo(-5.8, 5.5); g.closePath(); g.fill(); g.fillStyle = cor; g.beginPath(); g.moveTo(0, -4.8); g.lineTo(3.8, 4);
      g.lineTo(-3.8, 4); g.closePath(); g.fill(); g.restore(); }
    else { const r = q.r || 3; g.fillStyle = NOITE; g.beginPath(); g.arc(x, y, r + 1.5, 0, TAU); g.fill(); g.fillStyle = cor; g.beginPath();
      g.arc(x, y, r, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  const sinalDe = e => { try { return typeof Historia !== 'undefined' && Historia.sinal ? Historia.sinal(e) : null; } catch (x) { return null; } };
  // Lista do que aparece no mapa e na bússola (a cada 0,4 s)
  const ICL = { arena: 'caveira', portao: 'portal', chegada: 'portal' }, iconeLugar = l => { for (const k in ICL) if (l.key.startsWith(k)) return ICL[k];
    return l.key === 'cidadela_umbral' || l.key === 'fortaleza_carmesim' || l.key === 'torre_eco' ? 'caveira' : 'cidade'; };
  function recolhe(P) {
    const B = [], M = [], W = G.world, r = est.raioMapa + 8, lug = Atlas.lugares(W.seed, G.dim);
    for (const l of lug) { const d = Math.hypot(l.x - P.x, l.z - P.z), ic = iconeLugar(l), tp = ic === 'cidade' ? 'cidade' : ic === 'portal' ? 'portal'
        : 'arena'; if (d < r && d > 24) B.push({ x: l.x, z: l.z, icone: ic, cor: COR_M[tp] });
      if (d > l.r * .8 && (d < 1700)) M.push({ x: l.x, z: l.z, d, nome: l.nome, tipo: tp, icone: ic }); }
    M.sort((a, b) => a.d - b.d); M.length = Math.min(M.length, 7);
    for (const m of W.marcasPerto(P.x, P.z, r, 'viagem')) B.push({ x: m.x, z: m.z, icone: 'estrela', cor: CIANO });
    const GR = typeof Grupo !== 'undefined' && Grupo.membros || []; let n = 0;
    for (const e of Juntos.corpos()) { const d = Math.hypot(e.x - P.x, e.z - P.z); B.push({ e, x: e.x, z: e.z, cor: e.corNome, r: 5, gruda: 1 });
      if (d > 12) M.push({ x: e.x, z: e.z, d, nome: e.nome, tipo: 'grupo', icone: 'escudo', cor: e.corNome, gruda: 1 }); }
    for (const e of G.ents.list) { if (e.morto || e.tipo === 'item' || e.pessoa || n > 70) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d > r) continue;
      if (GR.includes(e)) { B.push({ e, t: 'grupo', cor: '#86eba0' }); n++; }
      else if (hostil(P, e) && e.time !== 'neutro') { B.push({ e, cor: e.time === 'chefe' ? '#ff4a6a' : VIDA, r: e.time === 'chefe' ? 6 : 3.2 }); n++; }
      else if (e.tipo === 'humano' && !e.def.intocavel) { const q = sinalDe(e);
        B.push(q ? { e, icone: q === 'entrega' ? 'fala' : 'exclama', cor: q === 'entrega' ? '#8fe0ff' : OURO }
          : { e, cor: e.npc ? '#fff2c2' : '#cfd8f8', r: e.npc ? 3.4 : 2.5 }); n++; } }
    const ms = est.missao;
    if (ms && ms.alvo && (ms.alvo.dim === undefined || ms.alvo.dim === G.dim)) { const a = ms.alvo, d = Math.hypot(a.x - P.x, a.z - P.z);
      B.push({ x: a.x, z: a.z, t: 'missao', gruda: 1 }); M.unshift({ x: a.x, z: a.z, d, tipo: 'missao', gruda: 1 }); }
    const mc = G.marcador;                            // posto pelo jogador na tela do mapa; some quando ele chega
    if (mc && mc.dim === G.dim) { const d = Math.hypot(mc.x - P.x, mc.z - P.z);
      if (d < (veic() ? 22 : 7)) { G.marcador = null; Bus.emit('marcador', null); avisa('Você chegou ao seu marcador', 'bom'); }
      else { B.push({ x: mc.x, z: mc.z, icone: 'marca', cor: CIANO, gruda: 1 });
        M.push({ x: mc.x, z: mc.z, d, nome: 'Seu marcador', tipo: 'marcador', icone: 'marca', cor: CIANO, gruda: 1 }); } }
    if (evento && evento.x !== undefined) { const d = Math.hypot(evento.x - P.x, evento.z - P.z);
      if (d > 12) M.push({ x: evento.x, z: evento.z, d, nome: evento.nome, tipo: 'evento', icone: evento.icone, cor: evento.cor, gruda: d < 900 });
      B.push({ x: evento.x, z: evento.z, icone: evento.icone, cor: evento.cor, gruda: d < 400 }); }
    M.sort((a, b) => (a.tipo === 'missao') - (b.tipo === 'missao') || b.d - a.d); marcos = M; est.pontos = B;
    // embaixo da terra o mapa mostra a fatia em volta do jogador
    const fechado = DIMS[G.dim].fechado || W.light(P.x, P.y + 1.2, P.z)[3] < .05 && W.top(Math.floor(P.x), Math.floor(P.z)) > P.y + 9;
    corte = fechado ? Math.min(250, Math.floor(P.y / 6) * 6 + 9) : 255;
  }

  // ---------- relógio, tempo e lugar ----------
  const CLI = { limpo: ['sol', 'Limpo'], nublado: ['nuvem', 'Nublado'], chuva: ['chuva', 'Chuva'], tempestade: ['tempestade', 'Tempestade'],
      neve: ['gelo', 'Neve'], nevasca: ['vento', 'Nevasca'], petalas: ['petala', 'Chuva de pétalas'], folhas: ['folha', 'Folhas ao vento'],
      cinzas: ['fogo', 'Cinzas'], esporos: ['luz', 'Esporos de luz'], areia: ['areia', 'Tempestade de areia'], nevoa: ['nevoa', 'Névoa'],
      estrelas: ['estrela', 'Poeira de estrelas'], chuva_neon: ['chuva', 'Chuva eterna'], brasas: ['fogo', 'Brasas'] };
  function atualizaHora() {
    const T = G.time, h = Math.floor(T * 24), m = Math.floor(T * 144 % 6) * 10;
    txt(E.horaT, G.dim === 3 ? '03:33' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    const l = est.nomeLugar || BIOMAS[G.bio] && BIOMAS[G.bio].nome || ''; txt(E.diaT, `Dia ${G.dias + 1}`); txt(E.onde, l);
    const c = typeof Clima !== 'undefined' && CLI[Clima.tipo] || CLI.limpo, ic = c[0] === 'sol' && (T < .24 || T > .77) ? 'lua' : c[0];
    if (E.cliI._t !== ic) { htm(E.cliI, svg(ic)); E.cliI._t = ic; E.cliI.title = c[1]; }
    const D = E.C.dial, sg = String(Math.floor(T * 96)); if (D.sig === sg) return; D.sig = sg; const g = D.limpo(), dia = T > .24 && T < .77;
    g.translate(15, 15); g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.save(); g.clip(); const f = g.createLinearGradient(0, -13, 0, 13);
    f.addColorStop(0, dia ? '#4a9cf0' : '#141a4c'); f.addColorStop(1, dia ? '#c4e8fb' : '#4a3a86'); g.fillStyle = f; g.fillRect(-13, -13, 26, 26);
    const a = dia ? (T - .24) / .53 : ((T + (T < .5 ? 1 : 0)) - .77) / .47, x = -10 + a * 20, y = 5 - Math.sin(a * Math.PI) * 11;
    if (dia) { g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); }
    else { g.fillStyle = '#fff'; for (const [p, q] of [[-7, -5], [6, -7], [2, 1], [-3, -9]]) g.fillRect(p, q, 1.2, 1.2);
      icone(g, 'lua', x, y, 9, '#f4f0ff'); } g.fillStyle = dia ? '#5fb86a' : '#1d2f52'; g.beginPath(); g.ellipse(0, 14, 17, 8, 0, 0, TAU); g.fill();
    g.restore(); g.lineWidth = 1.8; g.strokeStyle = OURO; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.stroke();
  }

  // ---------- missão rastreada ----------
  const est = { mag: [], pontos: [], raioMapa: 56, missao: null, nomeLugar: '' }; let misSig = '', misK = '';
  function atualizaMissao(P) {
    let q = null; try { q = typeof Historia !== 'undefined' && Historia.rastreada ? Historia.rastreada() : null; } catch (e) { q = null; }
    est.missao = q; const S = q ? [q.nome || q.titulo, q.texto || q.passo, q.n, q.de].join('|') : '';
    if (S !== misSig) { const nova = !q || q.chave !== misK, avanca = !nova && misSig; misSig = S; misK = q && q.chave; E.mis.hidden = !q;
      if (q) { txt(E.misT, q.nome || q.titulo || 'Missão'); txt(E.misP, q.texto || q.passo || ''); const c = q.de > 1; E.misN.hidden = !c;
        if (c) htm(E.misN, `<u class="barra xp" style="--v:${clamp(q.n / q.de, 0, 1)}"><i></i></u>${q.n}/${q.de}`);
      if (avanca) { mexe(E.misP,
            [{ color: OURO2, transform: 'translateX(-10px)', opacity: .2 }, { color: OURO2, transform: 'none', opacity: 1, offset: .3 }, { color: TEXTO }],
            1400); } else mexe(E.mis, [{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420); } }
    const a = q && q.alvo; E.misD.hidden = !a;
    if (a) { if (a.dim !== undefined && a.dim !== G.dim) { txt(E.misM, 'Em ' + (DIMS[a.dim] ? DIMS[a.dim].nome : 'outro mundo')); E.misS.hidden = true; }
      else if (!isFinite(a.x) || !isFinite(a.z)) E.misD.hidden = true;
      else { const d = Math.hypot(a.x - P.x, a.z - P.z), dy = a.y !== undefined ? a.y - P.y : 0;
        txt(E.misM, (a.portal ? `Portal para ${LEVA[a.lugar] || 'outro mundo'} · ` : '') + dist(d)
            + (d < 60 && Math.abs(dy) > 7 ? dy > 0 ? ' · acima' : ' · abaixo' : '')); E.misS.hidden = false; } }
  }
  const LEVA = { portao_abismo: 'o Abismo Rubro', portao_astral: 'o Mar Astral', cidadela_umbral: 'o Eco', chegada_abismo: 'Auren', chegada_astral: 'Auren',
      chegada_eco: 'Auren' };
  function giraSeta(P) { const a = est.missao && est.missao.alvo;
    if (a && !E.misD.hidden && !E.misS.hidden) va(E.misS, '--g', Math.round(angDif(Math.atan2(a.x - P.x, P.z - a.z), -P.yaw) * 57.3 / 3) * 3 + 'deg'); }

  // ================= chefe, alvo travado e vida dos inimigos =================
  let chK = null, chFase = 0, chSai = 0; const nomeDe = e => e.nome || e.npc && Reg.npc[e.npc] && Reg.npc[e.npc].nome || e.def && e.def.nome || 'Inimigo';
  function atualizaChefe() {
    const c = G.chefe, e = c && c.ent; cl(raiz, 'comchefe', !!c); if (c && e && !e.morto) {
      if (chK !== e) { chK = e; chFase = c.fase || 1; chSai = 0; E.chefe.hidden = false; cl(E.chefe, 'sai', false);
        txt(E.chNome, c.nome || nomeDe(e)); txt(E.chTit, c.titulo || ''); E.chefe.regua(1, 1); const n = c.fases > 1 ? c.fases : 0;
        htm(E.chFases, Array.from({ length: n }, () => '<i></i>').join('')); est.chT = 0; E.chefe.classList.remove('entra'); void E.chefe.offsetWidth;
        E.chefe.classList.add('entra'); }
      E.chefe.regua(e.hp / e.hpMax); va(E.chPost, '--v', clamp(c.postura || 0, 0, 1).toFixed(2)); cl(E.chPost, 'on', c.postura > .01);
      if (E.chFases.children.length) [...E.chFases.children].forEach((n, i) => { cl(n, 'foi', i < (c.fase || 1) - 1);
          cl(n, 'agora', i === (c.fase || 1) - 1); });
      if ((c.fase || 1) !== chFase) { chFase = c.fase; if (c.nome) txt(E.chNome, c.nome); if (c.titulo) txt(E.chTit, c.titulo);
        mexe(E.chefe, [{ transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }],
            520); }
    } else if (chK) { if (!chSai) { chSai = 1.1; if (chK.hp <= 0 || chK.morto) E.chefe.regua(0); cl(E.chefe, 'sai', true); } }
  }
  const vids = [], pv = {};
  function vidaInimigos(P, dt) {                    // barrinhas sobre quem levou golpe há pouco: 8 elementos reaproveitados
    if (!vids.length) for (let i = 0; i < 8; i++) {
      const n = novo('h-vid', '<b></b><div class="barra"><i class="ras"></i><i class="cheio"></i></div>'); E.mundo.append(n);
      vids.push({ n, r: regua(n.querySelector('.barra')), e: null, b: n.firstChild }); }
    const tr = trava(), quer = []; for (const [e, v] of feridos) { v.t -= dt; if (v.t <= 0 || e.fora || e.morto > .5) { feridos.delete(e); continue; }
      if (!(G.chefe && G.chefe.ent === e) && e !== tr) quer.push([e, v]); } if (quer.length > 8) quer.sort((a, b) => b[1].t - a[1].t).length = 8;
    for (const o of vids) if (o.e && !quer.some(q => q[0] === o.e)) { o.e = null; some(o.n); }
    for (const [e, v] of quer) { let o = vids.find(q => q.e === e);
      if (!o) { o = vids.find(q => !q.e); if (!o) continue; o.e = e; o.r(v.f0, 1); const nv = e.nivel > 1 ? `Nv ${e.nivel} ` : '';
        txt(o.b, nv + nomeDe(e)); }
      projeta(G, e.x, e.y + e.h * (+e.escala || 1) + .42, e.z, pv); const vis = pv.frente && pv.d < 40 && pv.x > -80 && pv.x < innerWidth + 80
        && pv.y > -60 && pv.y < innerHeight + 60; if (!vis) { some(o.n); continue; } cl(o.n, 'on', true); o.r(e.hp / e.hpMax);
      o.n.style.transform = `translate(${(pv.x / Z).toFixed(1)}px,${(pv.y / Z).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.25 - pv.d * .022, .62, 1.05).toFixed(2)})`; }
  }
  // Fora da tela volta para o canto: um transform gigante estoura a camada do navegador e apaga o que divide a camada com ele
  const some = n => { cl(n, 'on', false); n.style.transform = 'translate(-200px,-200px)'; };
  const feridos = new Map(), trava = () => { const q = typeof Combate !== 'undefined' && Combate.trava; return q && !q.morto && !q.fora ? q : null; };
  // Alvo travado: nome, nível, fraquezas e vida no alto. O anel em volta dele é desenhado no mundo por combate.js
  function atualizaAlvo() {
    const e = chK && !chSai ? null : trava();
    if (e !== est.alvo) { est.alvo = e; E.alvo.hidden = !e;
      if (e) { txt(E.alNome, nomeDe(e)); txt(E.alNv, 'Nv ' + (e.nivel || 1));
        const F = e.def && e.def.fraco || {}, L = Object.keys(F).filter(k => F[k] > 1).slice(0, 3);
      htm(E.alFr, L.length
          ? 'fraqueza ' + L.map(k => `<i style="color:${EL[k] || '#fff'}" title="${k}">${svg(IC[k] ? k : IEL[k] || 'estrela')}</i>`).join('') : '');
      E.alvo.regua(e.hp / e.hpMax, 1); mexe(E.alvo, [{ opacity: 0, transform: 'scaleX(.7)' }, { opacity: 1, transform: 'none' }], 220); } }
      if (e) E.alvo.regua(e.hp / e.hpMax);
  }
  const IEL = { sombra: 'lua', terra: 'poe', eter: 'portal', agua: 'veneno', cura: 'coracao', natureza: 'folha', vapor: 'nuvem' };

  // ================= dica de interação =================
  let interK = '', ix = 0, iy = 0; const pi = {};
  function atualizaInter(P, dt) {
    let q = G.inter; if (q && tLuta > 0 && q.rotulo === 'Conversar') q = null; est.inter = q;      // ninguém puxa papo no meio da luta
    const k = q ? q.rotulo + '|' + q.nome : '';
    if (k !== interK) { interK = k; if (q) { const nova = E.inter.hidden; E.inter.hidden = false; cl(E.inter, 'sai', false);
        txt(E.inR, q.rotulo || 'Interagir'); txt(E.inN, q.nome || ''); E.inN.hidden = !q.nome;
        cl(E.inter, 'leve', q.rotulo === 'Conversar' && [...grupo.keys()].some(e => e.comp && e.nome === q.nome));
             // do grupo: sempre por perto, então discreto
        if (nova) { ix = 0; mexe(E.inter.lastElementChild, [{ transform: 'translateX(-18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220); } }
      else E.inter.hidden = true; }
    if (!q) return; const W = innerWidth, A = innerHeight; let x = W * .5 + 70 * Z, y = A * .6;
    if (q.x !== undefined) { projeta(G, q.x, q.y, q.z, pi); if (pi.frente) { x = clamp(pi.x, W * .24, W * .7); y = clamp(pi.y, A * .28, A * .66); } }
    const s = ix ? 1 - Math.exp(-dt * 16) : 1; ix = lerp(ix || x, x, s); iy = lerp(iy || y, y, s);
    E.inter.style.transform = `translate(${(ix / Z).toFixed(1)}px,${(iy / Z).toFixed(1)}px)`;
  }

  // ================= mira =================
  let acerto = 0, acCrit = false, golpes = [], tLuta = 0;
  const CLM = { arco: 'arco', pistola: 'pistola', cajado: 'magia', grimorio: 'magia' };
  function atualizaMira(P, dt) {
    const C = E.C.mira, it = P.item && ITEMS[P.item.id], cls = it && it.tipo === 'arma' ? CLM[it.classe] || 'arma' : it && it.tipo === 'ferramenta'
      ? 'ferramenta' : 'bloco'; acerto = Math.max(0, acerto - dt * 4.5); for (const q of golpes) q.t -= dt;
    if (golpes.length && golpes[0].t <= 0) golpes = golpes.filter(q => q.t > 0);
    const CB = typeof Combate !== 'undefined' ? Combate : {}, M = CB.mira || {}, puxa = cls === 'arco' ? clamp(+M.k || 0, 0, 1) : 0,
      carga = cls === 'arma' ? clamp(+CB.carga || 0, 0, 1) : 0, pente = cls === 'pistola' ? CB.pente : null, abre = M.on ? clamp(+(M.abre ?? 1), 0, 1) : 1;
    const e = G.aim.e, hos = e && hostil(P, e), tr = trava(), cav = P.dig ? P.dig.p : 0, forma = veic() && cls !== 'pistola' ? 'ponto' : cls,
      sig = golpes.length || acerto > 0 ? t : forma + (hos ? 1 : 0) + (tr ? 'T' : '') + cav.toFixed(2) + puxa.toFixed(2) + carga.toFixed(2)
      + abre.toFixed(1) + (pente ? pente.n + ':' + (pente.recarga || 0).toFixed(2) : '') + (cls === 'magia' ? Math.floor(t * 12) : '')
      + (P.escudo ? 'E' : ''); if (sig === C.sig) return; C.sig = sig; const g = C.limpo(); g.translate(130, 130); g.lineCap = 'round';
    g.lineJoin = 'round';
    const cor = hos ? '#ff7f97' : '#ffffff', faz = (fn, l = 2) => { g.lineWidth = l + 2.6; g.strokeStyle = 'rgba(10,12,40,.62)'; fn(); g.stroke();
      g.lineWidth = l; g.strokeStyle = cor; fn(); g.stroke(); }, ponto = r => { g.fillStyle = 'rgba(10,12,40,.62)'; g.beginPath();
      g.arc(0, 0, r + 1.3, 0, TAU); g.fill(); g.fillStyle = cor; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
    if (!tr) {
      if (forma === 'ponto') ponto(2.2);
      else if (forma === 'arma') { ponto(1.9);
        faz(() => { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 9, -6); g.lineTo(s * 14, 0); g.lineTo(s * 9, 6); } }, 2); }
      else if (forma === 'bloco' || forma === 'ferramenta') { ponto(1.7);
        if (forma === 'ferramenta') faz(() => { g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(a * 12, b * 7);
            g.lineTo(a * 12, b * 12); g.lineTo(a * 7, b * 12); } }, 1.9);
        else faz(() => { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
            g.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); } }, 1.9); }
      else if (forma === 'pistola') { ponto(1.7);
        faz(() => { g.beginPath();
            for (let i = 0; i < 3; i++) { const a = -TAU / 4 + i * TAU / 3, q = 6 + abre * 6; g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
            g.lineTo(Math.cos(a) * (q + 8), Math.sin(a) * (q + 8)); } }, 2.2);
        if (pente && pente.max) { const n = Math.min(12, pente.max), rec = pente.recarga < 1 ? pente.recarga : 0;      // recarga 1 = pronta
          for (let i = 0; i < n; i++) { const a = TAU * .25 + (n - 1) * .07 - i * .14, x = Math.cos(a) * 34, y = Math.sin(a) * 34,
              cheia = rec > 0 ? i < rec * n : i < pente.n; g.save(); g.translate(x, y); g.rotate(a - TAU / 4);
            g.fillStyle = 'rgba(10,12,40,.7)'; g.fillRect(-2.6, -5.6, 5.2, 11.2);
            g.fillStyle = cheia ? rec > 0 ? CIANO : OURO : 'rgba(190,200,240,.35)'; g.fillRect(-1.5, -4.5, 3, 9); g.restore(); } } }
      else if (forma === 'arco') { const r = (M.on ? 24 : 19) - puxa * 13; ponto(1.9);
        faz(() => { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * r, -10); g.quadraticCurveTo(s * (r + 6), 0, s * r, 10); } }, 2.2);
        if (puxa > .02) { g.lineWidth = 3; g.strokeStyle = 'rgba(10,12,40,.55)'; g.beginPath(); g.arc(0, 0, 32, TAU * .125, TAU * .375); g.stroke();
          g.strokeStyle = puxa > .97 ? OURO : CIANO; g.beginPath(); g.arc(0, 0, 32, TAU * .25 - TAU * .125 * puxa, TAU * .25 + TAU * .125 * puxa);
          g.stroke(); } if (puxa > .97) { g.fillStyle = OURO; losango(g, 0, -20, 4); g.fill(); } }
      else { ponto(1.9); g.save(); g.rotate(calmo.matches ? 0 : Math.floor(t * 12) / 12 * .7); faz(() => { losango(g, 0, 0, 14); }, 1.7);
        g.restore(); faz(() => { g.beginPath(); g.arc(0, 0, 19, -TAU * .19, -TAU * .06); g.moveTo(-19 * Math.cos(TAU * .06), -19 * Math.sin(TAU * .06));
            g.arc(0, 0, 19, TAU * .56, TAU * .69); }, 1.6); }
    }
    if (carga > .02) { const cheia = carga >= 1; g.lineWidth = 7; g.strokeStyle = 'rgba(10,12,40,.6)'; g.beginPath(); g.arc(0, 0, 26, 0, TAU);
      g.stroke(); g.lineWidth = 3.6; g.strokeStyle = cheia ? '#fff' : OURO; g.beginPath(); g.arc(0, 0, 26, -TAU / 4, -TAU / 4 + TAU * carga); g.stroke();
      if (cheia) { g.fillStyle = OURO; for (let i = 0; i < 4; i++) { losango(g, Math.cos(i * TAU / 4) * 26, Math.sin(i * TAU / 4) * 26, 5); g.fill(); } } }
    if (cav > .01) { g.lineWidth = 6; g.strokeStyle = 'rgba(10,12,40,.6)'; g.beginPath(); g.arc(0, 0, 23, 0, TAU); g.stroke(); g.lineWidth = 3.2;
      g.strokeStyle = OURO; g.beginPath(); g.arc(0, 0, 23, -TAU / 4, -TAU / 4 + TAU * cav); g.stroke(); }
    if (acerto > 0) { const p = 1 - acerto, a = 9 + p * 7, b = a + (acCrit ? 13 : 9); g.globalAlpha = Math.min(1, acerto * 1.8);
      for (const [c, l] of [['rgba(10,12,40,.6)', acCrit ? 6.5 : 5], [acCrit ? OURO : '#fff', acCrit ? 3.6 : 2.5]]) { g.strokeStyle = c; g.lineWidth = l;
        g.beginPath(); for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(x * a * .72, y * a * .72); g.lineTo(x * b * .72, y * b * .72);
          } g.stroke(); } g.globalAlpha = 1; }
    for (const q of golpes) { const k = Math.min(1, q.t * 1.6),
        a = (q.x === undefined ? 0 : angDif(Math.atan2(q.x - P.x, P.z - q.z), -P.yaw)) - TAU / 4, R = 104 + (1 - q.t / 1.3) * 5; g.save(); g.rotate(a);
      const f = g.createRadialGradient(R - 4, 0, 2, R - 4, 0, 74); f.addColorStop(0, `rgba(255,70,104,${k})`); f.addColorStop(1, 'rgba(255,40,90,0)');
      g.fillStyle = f; g.beginPath(); g.arc(0, 0, R + 8, -.56, .56);
      g.quadraticCurveTo(R - 26 - q.f * 26, 0, Math.cos(.56) * (R + 8), -Math.sin(.56) * (R + 8)); g.fill(); g.fillStyle = `rgba(255,236,240,${k})`;
      g.beginPath(); g.moveTo(R + 21, 0); g.lineTo(R + 9, -9); g.lineTo(R + 12, 0); g.lineTo(R + 9, 9); g.fill(); g.restore(); }
  }

  // ================= combo =================
  const GRAU = [[60, 'De Outro Mundo', '#7fe6ff'], [40, 'Lendário', '#ffc94a'], [25, 'Incrível', '#ff9ecb'], [14, 'Feroz', '#ff8a5a'],
      [7, 'Bom', '#9df5cf'], [0, '', '#ffffff']]; let coN = 0, coSai = 0, coT = 0, coMax = 2.6, grau0 = '';
  function atualizaCombo(dt) {
    const C = typeof Combate !== 'undefined' && Combate.combo; let n = coN; if (C) { n = C.n || 0; if (n > coN) { coT = coMax; } } coT -= dt;
    if (!C && coT <= 0) n = 0; const ve = n >= 3 && !veic() && (C || coT > 0);
    if (n !== coN || ve === E.combo.hidden) { const sobe = n > coN; coN = n;
      if (ve) { coSai = 0; E.combo.hidden = false; cl(E.combo, 'sai', false); txt(E.coN, String(n)); const q = GRAU.find(q => n >= q[0]);
        va(E.combo, '--cor', q[2]);
        if (q[1] !== grau0) { grau0 = q[1]; txt(E.coR, q[1]);
          if (q[1]) mexe(E.coR, [{ transform: 'skewX(-12deg) scale(2.2)', opacity: 0 }, { transform: 'skewX(-12deg) scale(1)', opacity: 1 }], 300); }
        if (sobe) mexe(E.coN, [{ transform: 'skewX(-12deg) scale(1.55)' }, { transform: 'skewX(-12deg) scale(1)' }], 190); }
      else if (!E.combo.hidden && !coSai) { coSai = .32; cl(E.combo, 'sai', true); } }
    if (coSai > 0 && (coSai -= dt) <= 0) { coSai = 0; E.combo.hidden = true; grau0 = ''; }
    if (ve) { const f = C && C.t > 0 ? clamp(C.t / 3.2, 0, 1) : clamp(coT / coMax, 0, 1); va(E.coT, '--v', (Math.round(f * 50) / 50).toFixed(2)); }
  }

  // ================= itens pegos, avisos e falas =================
  const feed = [], avisos = [], falas = []; let falaT = 0, falaN = null, moedas = -1, xpAc = 0, xpT = 0;
  function pega(id, n) {
    const k = String(id); let o = feed.find(q => q.k === k && q.t > .4);
    if (o) { o.n += n; o.t = 3.4; txt(o.q, '+' + milhar(o.n)); mexe(o.q, [{ transform: 'scale(1.5)', color: OURO2 }, { transform: 'scale(1)' }], 260);
      return; }
    const moeda = id === 'moedas' || id === ID.moeda, it = moeda ? { name: 'Áureos', rar: 4 } : thing(id); if (!it) return;
    const e = novo('h-peg',
        `${moeda ? '<i class="moeda"></i>' : `<img alt="" src="${Icons.get(id)}">`}<span>${limpa(it.name)}</span><b>+${milhar(n)}</b>`);
    e.dataset.rar = it.rar || 0; E.feed.append(e); feed.push(o = { k, n, t: it.rar > 1 ? 4.6 : 3.4, e, q: e.lastElementChild });
    while (feed.length > (layout.startsWith('normal') ? 6 : 3)) feed.shift().e.remove();
  }
  function avisa(s, tipo = 'info') {
    if (!s || /^Novo no bestiário/.test(s)) return; if (tipo === 'titulo') { fila.push({ tipo: 'bioma', titulo: s }); return; }
    const v = avisos.find(q => q.s === s);
    if (v) { v.t = 3.2; v.n++; txt(v.c, '×' + v.n); mexe(v.e, [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 200); return; }
    const TI = { ruim: 'exclama', erro: 'exclama', bom: 'ok', missao: 'missao', moeda: 'estrela', dica: 'dica', info: 'estrela', nivel: 'estrela',
        perigo: 'caveira', aviso: 'exclama', noite: 'lua', laco: 'coracao', grupo: 'escudo' };
    const e = novo('h-avi', `${svg(TI[tipo] || 'estrela')}<span>${limpa(s)}</span><em></em>`); e.dataset.t = tipo; E.avisos.append(e);
    avisos.push({ s, e, n: 1, t: 2.6 + s.length * .035, c: e.lastElementChild });
    while (avisos.length > (layout.startsWith('normal') ? 4 : chK ? 1 : 2)) avisos.shift().e.remove();
  }
  const juntaNomes = L => L.length < 2 ? L[0] : L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1];
  function entrou(n) {
    const v = avisos.find(q => q.nomes && q.t > .4); if (!v) { avisa(`${n} entrou no grupo`, 'bom'); avisos[avisos.length - 1].nomes = [n]; return; }
    if (v.nomes.includes(n)) return; v.nomes.push(n); v.t = 3.8; v.s = juntaNomes(v.nomes) + ' entraram no grupo'; txt(v.e.children[1], v.s); }
  // Bestiário: espera a luta acabar, junta os achados numa linha pequena e fica um tempo calado antes da próxima
  const bestas = []; let tBesta = 2;
  function anotaBestas() {
    const n = bestas.length, nome = bestas[n - 1]; bestas.length = 0; tBesta = 14;
    const e = novo('h-peg leve', `${svg('livro')}<small>Bestiário</small><span>${limpa(nome)}</span><b>${n > 1 ? `e mais ${n - 1}` : ''}</b>`);
    E.feed.append(e); feed.push({ k: 'bestiario', n, t: 4, e, q: e.lastElementChild }); }
  function passaListas(dt) {
    if (pequena && chK && avisos.length > 1) avisos.shift().e.remove();      // com chefe na tela pequena só cabe um aviso
    if (bestas.length && tLuta <= 0 && !G.chefe && !fx && (tBesta -= dt) <= 0) anotaBestas();
    const quieto = pequena && fx && /missao|evento|nivel/.test(fx.e.className);
    for (const L of quieto ? [feed] : [feed, avisos]) for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= dt;
      if (q.t < .3) cl(q.e, 'sai', true);
      if (q.t <= 0) { q.e.remove(); L.splice(i, 1); } }
    if (falaN) { falaT -= dt; if (falaT < .3) cl(falaN, 'sai', true); if (falaT <= 0) { falaN.remove(); falaN = null; } }
    if (!falaN && falas.length) mostraFala(falas.shift());
    if (falanteT > 0) falanteT -= dt; const P = G.player; if (moedas < 0) moedas = P.moedas;
    if (P.moedas !== moedas) { if (P.moedas > moedas) pega('moedas', P.moedas - moedas); moedas = P.moedas; }
    if (xpT > 0 && (xpT -= dt) <= 0) { cl(E.xpM, 'on', false); xpAc = 0; }
  }
  function fala(o, texto) {
    if (typeof o === 'string') o = { quem: o, texto }; if (!o || !o.texto) return; if (falas.length > 3) falas.shift(); falas.push(o); }
  // Quem fala dentro da tela já tem o balão de companheiros.js em cima da cabeça: aqui só o retrato do grupo reage. Fora da tela, entra a caixa com retrato.
  function ouveFala(o, texto) {
    const e = o && o.ent; if (!e) return fala(o, texto); falante = e; falanteT = o.seg || 3; atualizaGrupo();
    projeta(G, e.x, e.y + (e.h || 1), e.z, pv); const W = innerWidth, A = innerHeight, ve = !pequena && pv.frente && pv.d < 20 && pv.x > W * .06
      && pv.x < W * .94
      && pv.y > A * .03 && pv.y < A * .86; if (!ve) fala({ ...o, quem: e, dur: o.seg ? o.seg + .4 : undefined, mudo: 1 }); }
  function mostraFala(o) {
    const q = o.quem, k = typeof q === 'string' ? q : q && (q.comp || q.npc || q.tipo) || '', nome = o.nome || NOMES_P[k] || Reg.npc[k]
      && Reg.npc[k].nome || q && q.nome || '', u = o.foto || retrato(G, q, 144, o.expr || 'fala1');
    falaN = novo('h-fala',
        `<div class="f">${u ? `<img alt="" src="${u}">` : svg('estrela')}</div><div class="t"><b>${limpa(nome)}</b><p>${limpa(typeof o.texto === 'function' ? o.texto(G) : o.texto)}</p></div>`); falaN.dataset.quem = k; E.falas.append(falaN); falaT = o.dur || 2.4 + String(o.texto).length * .055;
    if (G.snd && G.snd.voz && !o.mudo) try { G.snd.voz(String(o.texto), Reg.npc[k] && Reg.npc[k].voz || (k === 'pip' ? .95 : .5));
      } catch (e) { /* som é opcional */ }
  }

  // ================= letreiros centrais, um de cada vez =================
  const fila = []; let fx = null;
  function faixa(o) { if (o.tipo === 'bioma' && (fx || fila.length)) return;
    if (fila.length > 4) { const i = fila.findIndex(q => q.tipo === 'bioma' || q.tipo === 'lugar'); fila.splice(i < 0 ? 0 : i, 1); }
    if (o.tipo === 'vitoria' || o.tipo === 'nivel') fila.unshift(o); else fila.push(o); }
  const letras = s => `<h2 aria-label="${limpa(s)}">${[...s].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : limpa(c)}</span>`).join('')}</h2>`, FIO = '<i class="fio"><u></u></i>';
  const MOLDE = {
    lugar: o => `${o.alto ? `<p class="alto">${limpa(o.alto)}</p>` : ''}${letras(o.titulo)}${FIO}<p>${limpa(o.sub || '')}</p>`,
      bioma: o => `${letras(o.titulo)}${FIO}${o.sub ? `<p>${limpa(o.sub)}</p>` : ''}`,
    missao: o => `<div class="banda"><p class="alto">${svg(o.icone || 'missao')}${limpa(o.alto || 'Nova missão')}</p><h2>${limpa(o.titulo)}</h2>${o.sub ? `<p>${limpa(o.sub)}</p>` : ''}</div>`,
    nivel: o => `<div class="raios"></div><div class="aro"></div><div class="aro b"></div><p class="alto">Nível</p><h2>${limpa(o.titulo)}</h2>${FIO}<p>${o.sub || ''}</p>${Array.from({ length: 14 }, (_, i) => `<s style="--a:${i * 25.7}deg;--l:${130 + i % 3 * 46}px;--at:${(i % 5) * .05}s"></s>`).join('')}`,
    vitoria: o => `<div class="raios"></div><p class="alto">${limpa(o.alto || 'Vitória')}</p>${letras(o.titulo)}${FIO}<p>${limpa(o.sub || '')}</p>`,
    evento: o => `<div class="banda"><p class="alto">${svg(o.icone || 'estrela')}${limpa(o.alto || 'Evento')}</p><h2>${limpa(o.titulo)}</h2>${o.sub ? `<p>${limpa(o.sub)}</p>` : ''}</div>`,
  };
  const DUR = { lugar: 4.6, bioma: 3.2, missao: 4, nivel: 4.2, vitoria: 5, evento: 4.6 };
  function passaFaixa(dt) {
    cl(raiz, 'comfaixa', !!fx && /missao|evento|nivel/.test(fx.e.className));
    if (fx) { fx.t -= dt; if (fx.t < .5) cl(fx.e, 'sai', true); if (fx.t <= 0) { fx.e.remove(); fx = null; } return; } const o = fila.shift();
    if (!o) return; const e = novo('fx fx-' + o.tipo, (MOLDE[o.tipo] || MOLDE.missao)(o)); if (o.cor) e.style.setProperty('--cor', corHex(o.cor));
    E.faixa.append(e); fx = { e, titulo: o.titulo, t: o.dur || DUR[o.tipo] || 4 };
    if (o.tipo === 'nivel') pedeExpr('riso', 3.5);
  }

  // ---------- onde o jogador está ----------
  const OBRAS = { vila_campos: 'Vila de Campos', vila_hana: 'Vila das Cerejeiras', vila_neve: 'Vila Nevada', vila_deserto: 'Vila do Oásis',
      vila_lume: 'Vila dos Cogumelos', vila_pantano: 'Vila das Palafitas', vila_canion: 'Vila Mineira', moinho_solitario: 'Moinho solitário',
      estalagem: 'Estalagem da estrada', torre_vigia: 'Torre de vigia', acampamento: 'Acampamento', caravana: 'Caravana', santuario: 'Santuário',
      farol: 'Farol', casa_bruxa: 'Casa da bruxa', termas: 'Fontes termais', templo_musgo: 'Templo de musgo', cripta: 'Cripta',
      torre_mago: 'Torre do mago', acampamento_goblins: 'Acampamento goblin', ninho_aranhas: 'Ninho de aranhas', navio_caido: 'Navio caído' };
  const REINO_B = { campos: 'solaria', cerejeiras: 'hana', lume: 'sylva', boreal: 'nivea', geleiras: 'nivea', canion: 'forja', dunas: 'miragem',
      pilares: 'zefira' };
  const VILAS = { vila_campos: ['Trigal', 'Ribeira Clara', 'Campo Manso', 'Vila Girassol', 'Pão Dourado'],
      vila_hana: ['Koharu', 'Vila das Lanternas', 'Hanazumi', 'Ponte do Salgueiro'],
      vila_neve: ['Lã Branca', 'Fiorde Calmo', 'Lareira Azul', 'Vila do Trenó'],
      vila_deserto: ['Poço das Tâmaras', 'Duna Quieta', 'Sombra Fresca', 'Vila da Palmeira'],
      vila_lume: ['Folha Miúda', 'Vaga-lume', 'Raiz Serena', 'Orvalho'], vila_pantano: ['Palafita Velha', 'Lodo Manso', 'Vila Lanterna'],
      vila_canion: ['Trilho Seco', 'Cobre Velho', 'Beira do Cânion', 'Pó de Latão'] };
  // telas.js tem a lista oficial de nomes (a mesma do mapa); a daqui é reserva
  function nomeObra(o) { const V = VILAS[o.key];
    if (V && !o.nome) return { nome: V[Math.abs(hash3(Math.round(o.x), Math.round(o.z), G ? G.world.seed | 0 : 0, 5)) % V.length], sub: 'Vila' };
    const T = typeof Telas !== 'undefined' && Telas.NOME_OBRA || OBRAS, n = o.nome || T[o.key] || OBRAS[o.key]; return n ? { nome: n, sub: o.sub || '' }
    : null; }
  let lugar = '', bioT = 0, bioK = -1, vistos = new Map(), tJogo = 0;
  function ondeEsta(P, dt) {
    const W = G.world; let a = null; for (const l of Atlas.lugares(W.seed, G.dim)) { const d = Math.hypot(l.x - P.x, l.z - P.z), k = l.key;
      if (d < l.r * (lugar === k ? 1.12 : .94) && Math.abs(P.y - (l.y ?? P.y)) < 90) { a = { k, r: l.reino, nome: l.nome, sub: l.sub, grande: 1 }; break; }
      }
    if (!a) for (const o of W.obras.values()) { if (Atlas.lugares(W.seed, G.dim).some(l => l.key === o.key)) continue;
      const d = Math.hypot(o.x - P.x, o.z - P.z); if (d < o.r * (lugar === o.id ? 1.05 : .85) && Math.abs(P.y - o.y) < 40) { const q = nomeObra(o);
        if (q) { a = { k: o.id, nome: q.nome, sub: q.sub, vila: /^vila_/.test(o.key) }; break; } } }
    est.nomeLugar = a ? a.nome : ''; const k = a ? a.k : '';
    if (k !== lugar && tJogo > 1.2) { lugar = k; if (a && !(tJogo - (vistos.get(k) ?? -999) < 150)) { vistos.set(k, tJogo); const R = a.r && REINOS[a.r];
        if (a.grande) faixa({ tipo: 'lugar', titulo: a.nome, sub: [a.sub, R && R.nome].filter(Boolean).join(' · '), cor: R ? R.cor2 : undefined });
        else { const r = a.vila && REINOS[REINO_B[(BIOMAS[G.bio] || {}).key]];
          faixa({ tipo: a.vila ? 'lugar' : 'bioma', titulo: a.nome, sub: a.vila ? r ? r.nome : 'Vila' : a.sub }); } } }
    if (G.bio !== bioK) { bioT += dt;
      if (bioT > 2.6 && tJogo > 3) { bioK = G.bio; bioT = 0; const b = BIOMAS[bioK];
        if (b && b.key !== 'palco' && !a && !(tJogo - (vistos.get('b' + bioK) ?? -999) < 240)) { vistos.set('b' + bioK, tJogo);
          const r = REINOS[REINO_B[b.key]]; faixa({ tipo: 'bioma', titulo: b.nome, sub: r ? r.nome : DIMS[G.dim].nome }); } } } else bioT = 0;
  }

  // ---------- evento do mundo ----------
  const EVT = { baleia: ['estrela', '#9fd8ff', 'Baleia celeste'], invasao: ['caveira', '#ff7f97', 'Invasão'], chuva_estrelas: ['estrela', '#c9b8ff', 'Fenômeno'], caravana: ['montaria', OURO, 'Caravana'],
      festival: ['petala', '#ff9ecb', 'Festival'], rasgo: ['portal', '#d59bff', 'Rasgo no Véu'], lua_rubra: ['lua', '#ff6a7a', 'Lua Rubra'],
      dragao: ['dragao', '#ff9a5a', 'Dragão'] }; let evento = null;
  function comecaEvento(q) { if (!q || q.acabou || q.estado === 'fim') { evento = null; E.evt.hidden = true; return; }
    const d = EVT[q.tipo] || EVT.festival;
    evento = { x: q.x, z: q.z, nome: q.nome || d[2], icone: d[0], cor: d[1], fim: typeof q.fim === 'number' ? q.fim : null, t: 180, q };
    faixa({ tipo: 'evento', titulo: evento.nome, sub: q.texto || '', alto: d[2], icone: d[0], cor: d[1] }); htm(E.evtI, svg(d[0]));
    txt(E.evtN, evento.nome); va(E.evt, '--cor', d[1]); E.evt.hidden = false;
    mexe(E.evt, [{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420); }
  // `fim` pode ser o instante em G.t ou a duração em segundos: distingue pelo tamanho
  function atualizaEvento(P, dt) { if (!evento) return; if (evento.dur === undefined) evento.dur = evento.fim === null ? 180 : evento.fim > G.t
      ? evento.fim - G.t : evento.fim; evento.dur -= dt; if (evento.dur <= 0 || evento.q.acabou) { evento = null; E.evt.hidden = true; return; }
    const s = Math.ceil(evento.dur), d = evento.x === undefined ? '' : dist(Math.hypot(evento.x - P.x, evento.z - P.z)) + ' · ';
    const V = typeof Vida !== 'undefined' && Vida.evento, pr = V && V.tipo === evento.q.tipo && V.de > 0 ? `${Math.min(V.feito, V.de)}/${V.de} · ` : '';
    txt(E.evtT, `${pr}${d}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); }

  // ================= veículo =================
  const veic = () => typeof Veiculos !== 'undefined' && Veiculos.atual || null; let veK = '';
  function atualizaVeiculo(P) {
    const v = veic(), C = E.C.vei; cl(C.n, 'on', !!v); if (!v) { veK = ''; return; } const vel = v.vel ?? P.spd ?? 0, mx = v.max || 14,
      f = clamp(Math.abs(vel) / mx, 0, 1), alt = v.altura ?? 0, cb = v.combustivel,
      sig = [Math.round(vel * 4), Math.round(alt), cb === undefined ? '' : Math.round(cb * 100), v.chave].join(); if (sig === C.sig) return; C.sig = sig;
    const g = C.limpo(), cx = 168, cy = 84, R = 62, a0 = TAU * .375, ar = TAU * .75;
    g.fillStyle = 'rgba(12,16,46,.74)'; g.beginPath(); g.arc(cx, cy, R + 9, 0, TAU); g.fill(); g.lineWidth = 2; g.strokeStyle = OURO; g.stroke();
    g.lineCap = 'butt'; g.lineWidth = 9; g.strokeStyle = 'rgba(120,134,200,.3)'; g.beginPath(); g.arc(cx, cy, R - 4, a0, a0 + ar); g.stroke();
    const q = g.createLinearGradient(cx - R, 0, cx + R, 0); q.addColorStop(0, CIANO); q.addColorStop(.6, OURO); q.addColorStop(1, VIDA); g.strokeStyle = q;
    g.beginPath(); g.arc(cx, cy, R - 4, a0, a0 + ar * f); g.stroke();
    for (let i = 0; i <= 10; i++) { const a = a0 + ar * i / 10; g.lineWidth = i % 5 ? 1.2 : 2.2; g.strokeStyle = 'rgba(245,247,255,.8)'; g.beginPath();
      g.moveTo(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12));
      g.lineTo(cx + Math.cos(a) * (R - (i % 5 ? 16 : 20)), cy + Math.sin(a) * (R - (i % 5 ? 16 : 20))); g.stroke(); }
    const a = a0 + ar * f; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1));
    g.lineTo(cx + Math.cos(a + .16) * (R - 20), cy + Math.sin(a + .16) * (R - 20));
    g.lineTo(cx + Math.cos(a - .16) * (R - 20), cy + Math.sin(a - .16) * (R - 20)); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `400 32px ${FT}`;
    g.fillText(String(Math.round(Math.abs(vel) * 3.6)), cx, cy - 2); g.font = `700 11px ${FN}`; g.fillStyle = '#b9c3ea'; g.fillText('km/h', cx, cy + 21);
    if (alt > 2) { g.textAlign = 'right'; g.lineWidth = 4; g.strokeStyle = 'rgba(9,12,34,.75)'; g.font = `800 21px ${FN}`;
      g.strokeText(Math.round(alt) + ' m', 88, 60); g.fillStyle = '#fff'; g.fillText(Math.round(alt) + ' m', 88, 60); g.font = `700 11px ${FN}`;
      g.strokeText('altura', 88, 78); g.fillStyle = '#b9c3ea'; g.fillText('altura', 88, 78); }
    if (cb !== undefined) { g.strokeStyle = 'rgba(9,12,34,.8)'; const w = 72, y = 98; g.save(); g.transform(1, 0, -.4, 1, 0, 0); const x = 52;
      g.fillStyle = 'rgba(7,9,30,.78)';
      g.fillRect(x, y, w, 9); g.fillStyle = cb < .2 ? VIDA : OURO; g.fillRect(x + 1.5, y + 1.5, (w - 3) * clamp(cb, 0, 1), 6); g.restore();
      g.textAlign = 'right'; g.font = `700 11px ${FN}`; g.lineWidth = 3.5; const vivoM = /grifo|dragao/.test(v.chave), nm = vivoM ? 'fôlego' : 'vapor';
      g.strokeText(nm, 88, 118); g.fillStyle = '#b9c3ea'; g.fillText(nm, 88, 118); }
  }

  // ================= sistema =================
  let arI = 10, oculto = null;
  let guarda_ = 0, vez_ = false;
  Reg.sistema.push({ nome: 'hud', ordem: 88,
    inicia(g) {
      G = g; monta(); layout = ''; mede(); addEventListener('resize', mede);
      if (document.fonts && document.fonts.load) {
        Promise.all([document.fonts.load(`400 20px "Reggae One"`), document.fonts.load(`800 14px "M PLUS Rounded 1c"`)]).then(mede, () => {}); }
      if (G.opt.escalaHud === undefined) G.opt.escalaHud = 100;                    // liga o ajuste 'Tamanho da interface' em titulo.js
      Bus.on('magia-negada', negou); Bus.on('cansou', () => mexe(E.bVigor, TREME, 320));
      Bus.on('mochila', () => { maoSuja = true; }); Bus.on('escolheu', () => { maoSuja = true; }); Bus.on('pegou', pega); Bus.on('aviso', avisa);
      for (const k of ['fala', 'fala-grupo']) Bus.on(k, ouveFala); Bus.on('evento-mundo', comecaEvento);
      Bus.on('jogador-ferido', q => { pedeExpr('dor', .55); tLuta = 6; const de = q && q.de, max = G.player.hpMax || 100;
          golpes.push({ x: de ? de.x : undefined, z: de ? de.z : undefined, t: 1.3, f: clamp((q && q.dano || 5) / max * 4, .2, 1) });
          if (golpes.length > 5) golpes.shift(); if (!de) golpes.pop();
          mexe(E.ret, [{ translate: '-6px 2px' }, { translate: '5px -2px' }, { translate: '-3px 1px' }, { translate: '0 0' }], 360);
          mexe(E.dor, [{ opacity: .85 }, { opacity: 0 }], 420); });
      Bus.on('feriu', (e, q) => { if (!e || e === G.player) return; const v = feridos.get(e); if (v) v.t = 6;
          else if (e.time !== 'aliado' && e.time !== 'jogador' && e.time !== 'reino') feridos.set(e,
            { t: 6, f0: clamp((e.hp + (q && q.dano || 0)) / e.hpMax, 0, 1) });
          if (q && q.de === G.player) { acerto = 1; acCrit = !!q.crit; tLuta = 6;
            if (typeof Combate === 'undefined' || !Combate.combo) { coN++; coT = coMax; est.soma = 1; } } });
      Bus.on('nivel', n => { const N = typeof n === 'number' ? n : G.player.nivel;
          faixa({ tipo: 'nivel', titulo: String(N),
            sub: (G.player.pontos ? `${G.player.pontos} ponto${G.player.pontos > 1 ? 's' : ''} de habilidade para usar` : 'Vida, mana e vigor renovados')
            + (G.touch ? '' : ' ' + Controle.kbd('K', 'magia+DR')) }); });
      Bus.on('xp', n => { if (!(n > 0)) return; xpAc += n; xpT = 2.2; txt(E.xpM, `+${milhar(xpAc)} XP`); cl(E.xpM, 'on', true);
          mexe(E.xpM, [{ transform: 'scale(1.25)' }, { transform: 'none' }], 200); });
      Bus.on('missao', (k, s) => { const m = Reg.missao[k]; if (!m) return; const pr = m.premio || {};
          if (s === 'ativa' || s === 'nova' || s === 'aceita') {
            if (s !== 'nova') faixa({ tipo: 'missao', titulo: m.nome, sub: m.passos && m.passos[0] ? m.passos[0].t : m.desc,
            alto: { principal: 'História principal', reino: 'Missão do reino', companheiro: 'Missão de companheiro', guilda: 'Contrato da guilda' }[m.tipo]
            || 'Nova missão' }); } else if (s === 'feita') faixa({ tipo: 'missao', titulo: m.nome, icone: 'ok', alto: 'Missão concluída',
            sub: [pr.xp && `+${milhar(pr.xp)} XP`, pr.moedas && `+${milhar(pr.moedas)} áureos`].filter(Boolean).join('  ·  '), cor: '#86eba0' });
          else if (s === 'pronta') avisa('Objetivo cumprido: ' + m.nome, 'missao'); });
      Bus.on('chefe', (e, s) => {
          if (s === 'fim' && e) { const n = E.chNome._t || nomeDe(e);
            let q = 0; try { q = Historia.selos().length; } catch (x) { /* sem história */ }
            const sub = est.selo ? `${(thing(ID['selo_' + est.selo]) || {}).name || 'Selo'} conquistado${q ? ` · ${q} de 6` : ''}`
              : 'Guardião derrotado'; est.selo = '';
            fila.push({ tipo: 'vitoria', titulo: n, alto: 'Vitória', sub, cor: OURO }); } });
      Bus.on('selo', (r, s) => { if (s === 'ganhou') est.selo = r; });
      Bus.on('companheiro', (k, s) => { const n = NOMES_P[k] || Reg.npc[k] && Reg.npc[k].nome;
          if (n && /entra|entrou|novo/.test(s || '')) entrou(n); });
      Bus.on('quebrou-ferramenta', id => { const it = thing(id); if (it) avisa(`${it.name} quebrou`, 'ruim'); });
      Bus.on('descobriu', q => { if (q && q.tipo === 'bicho' && q.nome) { bestas.push(q.nome); return; } if (!q || q.tipo !== 'lugar') return;
          const p = fila.find(o => o.titulo === q.nome);
          if (p) p.alto = 'Lugar descoberto'; else if (fx && fx.titulo === q.nome && fx.t > 2.5) { const n = novo('alto', '', 'p');
            n.textContent = 'Lugar descoberto'; fx.e.prepend(n); } });
      Bus.on('mundo', () => this.zera()); Bus.on('dimensao', () => { mosX = NaN; lugar = ''; bioK = -1; bioT = 0; vistos.clear(); });
    },
    zera() { feridos.clear(); golpes = []; for (const L of [feed, avisos]) { for (const q of L) q.e.remove(); L.length = 0; }
      falas.length = fila.length = bestas.length = 0; tBesta = 2; if (falaN) { falaN.remove(); falaN = null; } if (fx) { fx.e.remove(); fx = null; }
      evento = null;
      E.evt.hidden = true; moedas = -1; lugar = ''; bioK = -1; bioT = 0; tJogo = 0; vistos.clear(); mosX = NaN; maoSuja = true; expr0 = '';
      aquece = ['neutro', 'dor', 'determinado', 'riso']; chK = null; chSai = 0; E.chefe.hidden = true; coN = 0; vivo = false; sel0 = -1; },
    ajustes() { if (E.C) mede(); },
    devagar(g) {
      if (g.state !== 'jogo' || !E.C) return; const P = g.player; ondeEsta(P, .4); atualizaMissao(P); recolhe(P); atualizaHora(); atualizaGrupo();
      atualizaEfeitos(P); const c = { lamina: 'Lâmina', arcano: 'Arcano', pacto: 'Pacto', engenho: 'Engenho', vento: 'Vento' }[P.classe] || '';
      txt(E.nome, P.nome || 'Viajante'); txt(E.classe, c);
      if (g.touch !== est.touch) { est.touch = g.touch; mede(); } if (aquece.length && g.ready) fotoJog(P, aquece.shift());
      // uma expressão por vez, para a troca de rosto não engasgar no meio da luta
    },
    hud(g, dt) {
      if (g.R.q.simples && g.state === 'jogo' && oculto) { guarda_ += dt; if (vez_ = !vez_) return; dt = guarda_; guarda_ = 0; }      // no Batata, um quadro sim, outro não
      const v = g.state === 'jogo'; if (v !== oculto) { oculto = v; cl(raiz, 'fora', !v); } if (!v || !E.C) return; const P = g.player; t += dt;
      tJogo += dt; tLuta -= dt; if (innerWidth !== est.w || innerHeight !== est.a) { est.w = innerWidth; est.a = innerHeight; mede(); }
      atualizaJogador(P, dt); if (maoSuja) atualizaMao(P); vivo = true; if (itemT > 0 && (itemT -= dt) <= 0) cl(E.item, 'on', false);
      atualizaMagias(P, dt); atualizaMira(P, dt); atualizaMapa(P, dt); tBus += dt;
      if (tBus > (g.R.q.simples ? 1 / 14 : 1 / 40)) { tBus = 0; for (const m of marcos) m.d = Math.hypot(m.x - P.x, m.z - P.z); atualizaBussola(P); giraSeta(P); }
      atualizaChefe(); if (chSai > 0 && (chSai -= dt) <= 0) { chK = null; chSai = 0; E.chefe.hidden = true; } vidaInimigos(P, dt); atualizaAlvo();
      atualizaInter(P, dt); atualizaCombo(dt); atualizaVeiculo(P); passaListas(dt); passaFaixa(dt); atualizaEvento(P, dt);
      const ar = g.modo !== 'criativo' && P.air < 9.7 ? Math.ceil(P.air) : 11;
      if (ar !== arI) { arI = ar; E.ar.hidden = ar > 10; if (ar <= 10) [...E.ar.children].forEach((n, i) => cl(n, 'foi', i >= ar));
        cl(E.ar, 'pouco', ar <= 3); }
    } });
  Reg.kitHud = { svg, icone, nomes: Object.keys(IC), projeta, retrato, faixa, pintaMagia, estadoMagia: i => estadoMagia(G.player, i), nomeObra, fala,
      avisa, cores: EL, get escala() { return Z; }, get inter() { return est.inter; } };
})();
