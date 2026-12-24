// Isekai Sandbox — controle (gamepad): lê o aparelho, traduz para o jogo e para as telas, desenha os botões nas dicas e cuida dos ajustes.
// Como no toque, cada botão imita a tecla do teclado: qualquer sistema que escute teclas funciona igual.
'use strict';
/* COMO USAR
   Controle.on                     o jogador está no controle agora? (volta para falso ao mexer no mouse ou no teclado)
   Controle.txt(frase)             troca as teclas citadas numa frase pelos botões do controle (sem controle, devolve igual)
   Controle.kbd('E', 'interage')   HTML de uma tecla que vira botão quando o controle assume
   Controle.glifos('LB+X DR')      HTML dos botões. Aceita botões, ações (pulo, esquiva...) e ok / volta
   Reg.tela.x.controle(c, dt)      opcional: recebe os manches { lx, ly, rx, ry, lt, rt }. Devolve 1 se usou o esquerdo, 2 se usou o direito, 3 os dois
   Reg.tela.x.direcao(dx, dy)      opcional: um passo do direcional ou do manche. Devolver true: já tratou
   Reg.tela.x.rolo()               opcional: o que o manche direito rola
   Controle.ponteiro               [x, y] do cursor do analógico, ou null quando ele não está na tela
   Reg.tela.x.botao(b)             opcional: recebe 'ok','volta','X','Y','L3','R3','LT','RT','ST'. Devolver true: já tratou */
const Controle = (() => {
  const BOTS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SEL', 'ST', 'L3', 'R3', 'DU', 'DD', 'DL', 'DR'], DIR = { DU: [0, -1], DD: [0, 1], DL: [-1, 0], DR: [1, 0] };
  // ação a pé: [botão de fábrica, nome nos ajustes]
  const ACOES = { pulo: ['A', 'Pular, planar e subir'], esquiva: ['B', 'Esquivar'], interage: ['X', 'Conversar, abrir, atravessar'], monta: ['Y', 'Montaria (segurar escolhe)'],
    golpe: ['RT', 'Golpear e minerar'], usar: ['LT', 'Usar, colocar, bloquear, mirar'], magia: ['LB', 'Magias (segurar)'], agacha: ['RB', 'Agachar, descer, mergulhar'],
    corre: ['L3', 'Correr'], trava: ['R3', 'Travar a mira'], dupla: ['DU', 'Golpe em dupla'], ordem: ['DD', 'Ordem do grupo'], ant: ['DL', 'Item anterior'], prox: ['DR', 'Próximo item'] };
  const PADRAO = { ctlSens: 100, ctlInv: false, ctlMorta: 12, ctlVibra: 70, ctlAjuda: true, ctlTroca: false, ctlEstilo: 'auto', ctlConf: 'auto', ctlCursor: 'cursor', ctlCurV: 100, ctlBotoes: {} };
  const MAGIA = { X: 'KeyR', Y: 'KeyF', B: 'KeyZ', A: 'KeyX', RT: 'KeyG' }, CASA = ['X', 'Y', 'B', 'A', 'RT'];
  let G = null, on = false, ult = 0, atual = -1, idAtual = '', negado = false, visto = false;
  const v = {}, era = {}, preso = {}, mudo = {}, rep = {}; for (const b of BOTS) v[b] = 0;
  const c = { lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0 };
  let captura = null, corre = false, soltoT = 0, giroT = 0, flick = false, selT = -1, foco = null, focoT = 0, pede = false, dirAtual = null, bruto = null, tMexe = 0;
  const opt = k => (G && G.opt[k] !== undefined ? G.opt[k] : PADRAO[k]);

  // ---------- 1. ler o aparelho ----------
  // Aparelho no formato padrão do navegador: direto. Fora dele: o que foi ensinado em Ajustes, ou um palpite pelos eixos.
  const PERFIS = 'veu.controle.v1'; let perfis = null;
  const perfil = id => { if (!perfis) { try { perfis = JSON.parse(localStorage.getItem(PERFIS)) || {}; } catch (e) { perfis = {}; } } return perfis[id]; };
  const guardaPerfil = (id, p) => { perfil(id); if (p) perfis[id] = p; else delete perfis[id]; try { localStorage.setItem(PERFIS, JSON.stringify(perfis)); } catch (e) { /* sem onde guardar: vale só agora */ } };
  const valB = (gp, i) => { const b = gp.buttons[i]; return b ? typeof b === 'object' ? Math.max(b.value || 0, b.pressed ? 1 : 0) : b : 0; };
  const eixo = (gp, i) => { const x = gp.axes[i]; return x === undefined || !isFinite(x) ? 0 : x; };
  const PAD_XB = [0, 1, 2, 3, 4, 5, null, null, 6, 7, 9, 10], PAD_PS = [0, 1, 3, 2, 4, 5, 6, 7, 8, 9, 11, 12];
  const sony = id => /054c|sony|dualsense|dualshock|playstation/i.test(id) || /^wireless controller/i.test(id) && !/045e/.test(id), nintendo = id => /057e|nintendo|switch|joy-?con|pro controller/i.test(id);
  const usaP = (gp, q) => !q ? 0 : q.b !== undefined ? valB(gp, q.b) : q.h !== undefined ? Math.abs(eixo(gp, q.e) - q.h) < .1 ? 1 : 0
    : clamp((eixo(gp, q.e) - q.r) / ((q.s - q.r) || 1), 0, 1);
  function le(gp, s) {                                                  // → s: { A..DR: 0..1, e: [lx, ly, rx, ry] }
    const p = perfil(gp.id);
    if (p) { for (const b of BOTS) s[b] = usaP(gp, p[b]); s.e = [usaP(gp, p.LD) - usaP(gp, p.LE), usaP(gp, p.LB_) - usaP(gp, p.LC), usaP(gp, p.RD) - usaP(gp, p.RE), usaP(gp, p.RB_) - usaP(gp, p.RC)]; return s; }
    if (gp.mapping === 'standard') { BOTS.forEach((b, i) => { s[b] = valB(gp, i); }); s.e = [eixo(gp, 0), eixo(gp, 1), eixo(gp, 2), eixo(gp, 3)]; return s; }
    const M = sony(gp.id) ? PAD_PS : PAD_XB;
    if (gp.axes.length >= 6 && gp.buttons.length < 16) {                 // gatilhos nos eixos 2 e 5, manche direito em 3 e 4
      const g = i => gp.axes[i] === 0 ? 0 : (eixo(gp, i) + 1) / 2;          // antes do primeiro aperto o eixo marca zero, e não -1
      BOTS.forEach((b, i) => { s[b] = i < 12 && M[i] !== null ? valB(gp, M[i]) : 0; }); s.LT = Math.max(s.LT, g(2)); s.RT = Math.max(s.RT, g(5));
      const x = eixo(gp, 6), y = eixo(gp, 7); s.DL = x < -.5 ? 1 : 0; s.DR = x > .5 ? 1 : 0; s.DU = y < -.5 ? 1 : 0; s.DD = y > .5 ? 1 : 0; s.e = [eixo(gp, 0), eixo(gp, 1), eixo(gp, 3), eixo(gp, 4)];
    } else { BOTS.forEach((b, i) => { s[b] = valB(gp, i); }); s.e = [eixo(gp, 0), eixo(gp, 1), eixo(gp, 2), eixo(gp, 3)]; }
    const h = gp.axes.length > 9 ? gp.axes[9] : 9;                       // direcional num eixo só, em oito passos
    if (h >= -1.01 && h <= 1.01 && gp.axes.length === 10) { const k = Math.round((h + 1) * 3.5); s.DU = k === 7 || k < 2 ? 1 : 0; s.DR = k > 0 && k < 4 ? 1 : 0; s.DD = k > 2 && k < 6 ? 1 : 0; s.DL = k > 4 && k < 8 ? 1 : 0; }
    return s;
  }
  let tNeg = 0;                                                        // página em volta proibiu: tenta de novo só de vez em quando
  const lista = () => { if (negado && performance.now() - tNeg < 3000) return []; try { const L = navigator.getGamepads ? navigator.getGamepads() : []; negado = false; return L; } catch (e) { negado = true; tNeg = performance.now(); return []; } };
  const S0 = {}, S1 = {};
  const mexe = s => BOTS.some(b => s[b] > .5) || s.e.some(x => Math.abs(x) > .55);
  function escolhePad() {
    const L = lista(); let m = null, n = null;
    for (const gp of L) { if (!gp || !gp.connected) continue; le(gp, S1); if (mexe(S1)) m = gp; if (gp.index === atual) n = gp; }
    const q = m && (!n || m.index === n.index || !mexe(le(n, S1))) ? m : n; if (!q) { atual = -1; return null; } if (q.index !== atual || q.id !== idAtual) { atual = q.index; idAtual = q.id; if (on) refaz(); } return q;
  }
  const morta = (x, y) => { const d = opt('ctlMorta') / 100, m = Math.hypot(x, y); if (m <= d) return [0, 0]; const k = Math.min(1, (m - d) / (.96 - d)) / m; return [x * k, y * k]; };

  // ---------- 2. quem manda agora: controle ou mouse e teclado ----------
  function liga(q) {
    if (on === q) return; on = q; G.ctl = q; document.body.classList.toggle('modo-controle', q);
    if (q) { const t = G.sis && G.sis.toque; if (G.touch) { if (t && t.liga) t.liga(false); else G.touch = false; } G.cursor = null; G.livre = false; ult = 0; pede = true;
      if (!visto) { visto = true; if (G.state === 'jogo') G.aviso('Controle ligado. Os botões estão em Pausa › Como jogar', 'dica'); somPreso(); } }
    else { soltaTudo(); larga(); G.joy = [0, 0]; G.jr = corre = false; }
    refaz();
  }
  // Alguns navegadores só soltam o som depois de um clique: avisa uma vez, em vez de deixar o jogo mudo
  function somPreso() { setTimeout(() => { if (on && G.snd && G.snd.x && G.snd.x.state === 'suspended') G.aviso('Para ligar o som, clique uma vez no jogo', 'dica'); }, 2500); }
  // Tudo que mostra tecla na tela se pinta de novo
  function refaz() {
    for (const k of document.querySelectorAll('kbd[data-ctl]')) pintaKbd(k); if (typeof Telas !== 'undefined' && Telas.pe) Telas.pe();
    Bus.emit('modo-controle', on); if (G.state === 'dialogo') return; const t = G.tela && Reg.tela[G.tela]; if (t && t.modo) t.modo();
  }

  // ---------- 3. apertar e soltar ----------
  const tecla = (code, desce) => dispatchEvent(new KeyboardEvent(desce ? 'keydown' : 'keyup', { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true }));
  const toque = code => { tecla(code, true); tecla(code, false); };
  const botaoDe = a => (opt('ctlBotoes') || {})[a] || ACOES[a][0], acaoDe = b => { for (const a in ACOES) if (botaoDe(a) === b) return a; return null; };
  const segura = (b, code) => { preso[b] = () => tecla(code, false); tecla(code, true); };
  function golpe(b) { preso[b] = () => { G.md = false; G.sist('rato', 0, false); }; G.sist('rato', 0, true); G.md = true; }
  function usa(b) { preso[b] = () => { G.rd = false; G.player.soltou = true; G.sist('rato', 2, false); }; G.sist('rato', 2, true); G.rd = true; G.rt = 0; }
  function soltaTudo() { if (cur.seg) sobe(true); for (const b in preso) { const f = preso[b]; delete preso[b]; f(); } for (const b of BOTS) if (era[b]) mudo[b] = 1; selT = -1; dirAtual = null; }
  const veic = () => typeof Veiculos !== 'undefined' && Veiculos.atual, roda = () => typeof Veiculos !== 'undefined' && Veiculos._t && Veiculos._t.Roda.aberta;
  const modal = () => document.querySelector('#telas > .ctl-modal');
  function onde() {
    if (modal()) return 'menu'; const s = G.state; if (s === 'jogo') return roda() ? 'roda' : veic() ? 'veic' : 'mundo'; if (s === 'dialogo') return 'dialogo'; if (s === 'cena') return 'cena'; return 'menu';
  }
  const direita = () => { const q = opt('ctlConf'); return q === 'direita' || (q === 'auto' && estilo() === 'nin'); };          // confirma com o botão da direita?
  const papel = b => b === 'A' ? direita() ? 'volta' : 'ok' : b === 'B' ? direita() ? 'ok' : 'volta' : b;

  function aperta(b) {
    if (captura) { const f = captura; captura = null; mudo[b] = 1; f(b); return; }
    if (G.snd && G.snd.start) G.snd.start(); const o = onde();
    if (o === 'mundo') return mundo(b); if (o === 'veic') return pilota(b); if (o === 'menu') return cur.on && noCursor(b) ? undefined : menu(papel(b));
    if (o === 'roda') { const p = papel(b); if (p === 'ok') tecla('KeyB', false); else if (p === 'volta' || b === 'ST') tecla('Escape', true); return; }
    if (o === 'cena') { if (/^(A|B|X|Y|ST)$/.test(b)) segura(b, 'KeyE'); return; }
    const p = papel(b); if (p === 'ok') toque('KeyE'); else if (p === 'volta') toque('Escape'); else if (b === 'X') toque('KeyL'); else if (b === 'Y') toque('KeyO'); else if (DIR[b] && DIR[b][1]) segue(b, () => toque(DIR[b][1] < 0 ? 'ArrowUp' : 'ArrowDown'));
  }
  // Repetição de quem segura o direcional
  const segue = (b, f) => { rep[b] = { t: .36, f }; preso[b] = () => { delete rep[b]; }; f(); };
  const combina = () => era[botaoDe('magia')] && !mudo[botaoDe('magia')];
  function mundo(b) {
    if (b === 'ST') { if (combina()) toque('F1'); else G.pausa(); return; }
    if (b === 'SEL') { if (combina()) toque('KeyJ'); else { selT = 0; preso.SEL = () => { if (selT >= 0) { selT = -1; toque('KeyI'); } }; } return; }
    if (combina() && b !== botaoDe('magia')) {
      if (b === 'R3' && Juntos.on) return G.abre('recado'); if (b === 'L3' && G.modo === 'criativo') return toque('KeyU');
      if (MAGIA[b]) return segura(b, MAGIA[b]); if (b === 'DU') return toque('KeyV'); if (b === 'DD') return toque('KeyH'); if (b === 'DL') return toque('KeyL'); if (b === 'DR') return toque('KeyK');
    }
    switch (acaoDe(b)) {
      case 'pulo': return segura(b, 'Space'); case 'esquiva': return segura(b, 'KeyQ'); case 'interage': return segura(b, 'KeyE'); case 'monta': return segura(b, 'KeyB');
      case 'agacha': return segura(b, 'KeyC'); case 'golpe': return golpe(b); case 'usar': return usa(b); case 'corre': corre = !corre; soltoT = 0; if (corre) vibra(0, .25, 40); return;
      case 'trava': return segura(b, 'KeyT'); case 'dupla': return segura(b, 'KeyY'); case 'ordem': return segura(b, 'KeyO');
      case 'ant': return segue(b, () => G.escolhe(G.player.sel - 1)); case 'prox': return segue(b, () => G.escolhe(G.player.sel + 1)); default: preso[b] = () => {};
    }
  }
  function pilota(b) {
    if (b === 'ST') return G.pausa(); if (b === 'SEL') { selT = 0; preso.SEL = () => { if (selT >= 0) { selT = -1; toque('KeyI'); } }; return; }
    switch (acaoDe(b)) {
      case 'pulo': return segura(b, 'Space'); case 'esquiva': return segura(b, 'KeyC'); case 'interage': return segura(b, 'KeyE'); case 'monta': return segura(b, 'KeyB');
      case 'agacha': return segura(b, 'ShiftLeft'); case 'magia': return segura(b, 'KeyQ'); case 'golpe': return golpe(b); case 'usar': return usa(b); case 'corre': corre = !corre; soltoT = 0; return;
      case 'dupla': return toque('KeyV'); case 'ant': return segue(b, () => G.escolhe(G.player.sel - 1)); case 'prox': return segue(b, () => G.escolhe(G.player.sel + 1)); default: preso[b] = () => {};
    }
  }

  // ---------- 4. telas: foco pelo direcional ----------
  const ativo = () => { const a = document.activeElement; return a && a !== document.body && a.closest('#telas') ? a : null; };
  const camada = () => modal() || document.querySelector('#telas > .tl-pop') || $('telas');
  const rola = e => { for (let q = e && e.parentElement; q && q.id !== 'telas'; q = q.parentElement) { const s = getComputedStyle(q); if (/auto|scroll/.test(s.overflowY) && q.scrollHeight > q.clientHeight + 2) return q; } return null; };
  const topo = (x, y, q) => { const e = document.elementFromPoint(clamp(x, 1, innerWidth - 2), clamp(y, 1, innerHeight - 2)); return !!e && (q.contains(e) || e.contains(q)); };
  // Só conta quem dá para ver: nada por baixo de outra camada. O que rolou para fora da lista ainda conta
  function vale(q, a) {
    if (q === a) return true; const r = q.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || q.closest('[hidden],[aria-hidden=true]')) return false; if (q.checkVisibility && !q.checkVisibility({ visibilityProperty: true })) return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2, s = rola(q);
    if (s) { const w = s.getBoundingClientRect(); if (y < w.top + 2 || y > w.bottom - 2) return topo(w.left + w.width / 2, w.top + w.height / 2, s); }
    else if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    return topo(x, y, q) || (r.height > 30 && topo(x, r.top + 6, q));
  }
  const quem = raiz => [...raiz.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex="0"]')].filter(q => q.tabIndex >= 0 && !q.closest('.fl-bts'));
  function poe(q, mudoS) {
    if (!q) return; q.focus({ focusVisible: true, preventScroll: true }); q.scrollIntoView({ block: 'nearest', inline: 'nearest' }); foco = null;
    if (!mudoS && !q.closest('.menu,.pausa nav')) try { G.snd.play('ui_passa'); } catch (e) { /* sem som */ }
  }
  const ENTRA = ['.ctl-tecs button', '.mo-r.sel', '.di-m.sel', '.di-b.sel', '.lj-i.sel', '.lj-i', '.mo-grade .tl-slot', '.mo-cat .tl-slot', '.bx-g .tl-slot:not(.vazio)', '.bx-g .tl-slot', '.fj-pe .botao.pri', '.fj-lista .tl-slot', '.tl-papel .botao',
    '.tl-g button', '.mp-cv', '.hb-ceu', '#pactos .sel', '.menu button', '.pausa nav button', '.bencao [aria-checked=true]', '.jornada .segue', '.conteudo button,.conteudo input', '.bts button', '.segue', '.ok', '.tl-corpo button', 'button', '[tabindex="0"]'];
  function primeiro(raiz) { raiz = raiz || camada(); for (const s of ENTRA) for (const q of raiz.querySelectorAll(s)) if (!q.disabled && q.tabIndex >= 0 && !q.closest('.tl-topo,.abas') && vale(q)) { poe(q, true); return q; } return null; }
  function anda(dx, dy) {
    const a = ativo(), raiz = camada(); if (!a || !raiz.contains(a)) { primeiro(raiz); return; }
    if (a.type === 'range' && dx) { dx > 0 ? a.stepUp() : a.stepDown(); a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let m = null, md = 1e9;
    for (const q of quem(raiz)) {
      if (q === a) continue; const b = q.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      const f = dx ? (x - cx) * dx : (y - cy) * dy; if (f < 5) continue; const vao = dx ? dx > 0 ? b.left - r.right : r.left - b.right : dy > 0 ? b.top - r.bottom : r.top - b.bottom;
      if (vao < -Math.min(dx ? r.width : r.height, dx ? b.width : b.height) * .55) continue;
      const lado = dx ? Math.max(0, b.top - r.bottom, r.top - b.bottom) : Math.max(0, b.left - r.right, r.left - b.right), des = Math.abs(dx ? y - cy : x - cx);
      const d = Math.max(0, vao) + lado * 2.6 + des * .3 + (lado > 2 ? 160 : 0); if (d < md && vale(q)) { md = d; m = q; }
    }
    if (m) { poe(m); return; }
    const L = dy && a.closest('.menu,nav,.bts,.lista'); if (L) { const Q = quem(L); if (Q.length > 1) { poe(Q[dy > 0 ? 0 : Q.length - 1]); return; } }
    const s = dy && (rola(a) || maior()); if (s) s.scrollBy({ top: dy * 90, behavior: 'smooth' });
  }
  const maior = () => { let m = null, k = 0; for (const q of camada().querySelectorAll('.rola,.tl-corpo,.conteudo')) { const h = q.scrollHeight - q.clientHeight, r = q.getBoundingClientRect(), a = r.width * r.height; if (h > 4 && a > k && getComputedStyle(q).overflowY !== 'hidden') { k = a; m = q; } } return m; };
  // Abas: anterior ou próxima
  function troca(sel, d) {
    const L = [...camada().querySelectorAll(sel)].filter(q => q.offsetParent && !q.disabled); if (L.length < 2) return false;
    const i = L.findIndex(q => q.getAttribute('aria-selected') === 'true' || q.getAttribute('aria-pressed') === 'true' || q.classList.contains('sel')); L[((i < 0 ? 0 : i + d) + L.length) % L.length].click(); pede = true; foco = null; const a = ativo(); if (a) a.blur(); return true;
  }
  const NAV = ['mochila', 'habilidades', 'diario', 'mapa', 'grupo', 'criativo'], PAINEL = '.lj-det,.mo-ficha,.mo-rec,.di-livro,.di-carta';
  function menu(b) {
    const m = modal(), t = G.tela && Reg.tela[G.tela], a = ativo();
    if (m) { if (m.botao && m.botao(b)) return; if (DIR[b]) return segue(b, () => anda(...DIR[b])); if (b === 'ok' && a && m.contains(a)) return a.click(); if (b === 'volta') m.fecha(); return; }
    if (G.state === 'titulo' && document.querySelector('#tt[data-fase=toque].on')) return toque('Enter');
    const pop = document.querySelector('#telas > .tl-pop');
    if (!pop && t && t.botao && !(cur.on && b === 'volta' && /^(mapa|viagem|habilidades)$/.test(G.tela)) && t.botao(b)) return;
    if (DIR[b]) return segue(b, () => { const q = Reg.tela[G.tela]; if (!document.querySelector('#telas > .tl-pop') && q && q.direcao && q.direcao(...DIR[b])) return; anda(...DIR[b]); });
    if (b === 'ok') {
      if (!a) { primeiro(); return; } if (a.type === 'text') return teclado(a); if (a.type === 'color') return cor(a); if (a.type === 'range') { const q = pop && pop.querySelector('.botao.pri'); if (q) q.click(); return; }
      if (a.tagName === 'BUTTON' || a.type === 'checkbox') { a.click(); return; } return toque('Enter');
    }
    if (b === 'volta') { const p = a && !pop && !cur.on && a.closest(PAINEL), s = p && [...camada().querySelectorAll('.lj-i.sel,.mo-r.sel,.di-m.sel,.di-b.sel,.tl-slot.sel')].find(q => !p.contains(q) && vale(q)); if (s) return poe(s); return toque('Escape'); }
    if (b === 'ST' || b === 'SEL') { if (G.state !== 'titulo' && G.state !== 'fim' && t) toque('Escape'); return; }
    if (b === 'LB' || b === 'RB') { const d = b === 'RB' ? 1 : -1; if (NAV.includes(G.tela)) { pede = true; return toque(d > 0 ? 'KeyE' : 'KeyQ'); } troca('.abas [role=tab],.tt-abas button', d); return; }
    if (b === 'LT' || b === 'RT') { const d = b === 'RT' ? 1 : -1; if (NAV.includes(G.tela) && troca('.abas [role=tab]', d)) return; troca('.mo-filtros .mo-f', d); }
  }
  // O foco nunca some: se a tela se refez, vai para o que ficou mais perto de onde estava
  const jeito = q => q.tagName + String(q.className).split(' ').filter(x => x && !/^(sel|novo|leva|sobre|mao|on|feito|vazio|tem|ok|nao|falta|ouve)$/.test(x)).sort().join('.');
  function guarda(dt) {
    const a = ativo(); if (a && camada().contains(a)) { const r = a.getBoundingClientRect(); foco = [r.left + r.width / 2, r.top + r.height / 2, G.tela, jeito(a)]; if (!pede) return; }
    focoT -= dt; if (focoT > 0) return; focoT = .09; if (a && pede && !a.closest('.abas,.tt-abas,.tl-nav') && camada().contains(a)) { pede = false; return; }
    if (!pede && foco && foco[2] === G.tela) {                          // primeiro um botão do mesmo tipo; senão, o vizinho mais perto
      const L = quem(camada()).map(q => { const r = q.getBoundingClientRect(); return [Math.hypot(r.left + r.width / 2 - foco[0], r.top + r.height / 2 - foco[1]) + (jeito(q) === foco[3] ? 0 : 400), q]; }).filter(q => q[0] < 560).sort((a, b) => a[0] - b[0]);
      const m = L.find(q => vale(q[1])); if (m) { poe(m[1], true); return; }
    }
    if (primeiro()) pede = false;
  }

  // ---------- 4b. cursor: o analógico esquerdo vira um mouse nas telas ----------
  /* O cursor manda os mesmos eventos de um mouse (entrar, mover, apertar, soltar, clicar), então tudo o que o mouse faz numa tela ele também faz: clicar,
     arrastar itens, puxar réguas, girar o herói. Quem está embaixo dele também recebe o foco, e assim X, Y e as fichas seguem funcionando.
     O direcional devolve a escolha de botão em botão. */
  const ID_CUR = 7777, cur = { on: false, x: 0, y: 0, el: null, alvo: null, seg: false, de: null, cap: null, faixa: null, v: 0 }; let seta = null, molde = null;
  const cursorLigado = () => opt('ctlCursor') !== 'pula', FOCAVEL = 'button,input,[tabindex="0"]';
  function capturas() {                                                 // o navegador não conhece o "mouse" do cursor: a captura dele é guardada aqui
    const E = Element.prototype, s = E.setPointerCapture, r = E.releasePointerCapture; if (!s || E._ctl) return; E._ctl = 1;
    E.setPointerCapture = function (id) { if (id === ID_CUR) { cur.cap = this; return; } return s.call(this, id); }; E.releasePointerCapture = function (id) { if (id === ID_CUR) { if (cur.cap === this) cur.cap = null; return; } return r.call(this, id); };
  }
  function manda(t, e, bot = -1, bots = cur.seg ? 1 : 0) {
    if (!e || !e.isConnected) return; const o = { bubbles: !/enter|leave/.test(t), cancelable: true, composed: true, clientX: cur.x, clientY: cur.y, screenX: cur.x, screenY: cur.y, button: bot, buttons: bots };
    e.dispatchEvent(/^pointer/.test(t) ? new PointerEvent(t, { ...o, pointerId: ID_CUR, pointerType: 'mouse', isPrimary: true }) : new MouseEvent(t, { ...o, detail: 1 }));
  }
  const pais = e => { const L = []; for (; e && e.nodeType === 1; e = e.parentElement) L.push(e); return L; };
  function passa(e) {                                                   // saiu de um elemento e entrou em outro
    if (e === cur.el) return; const A = pais(cur.el), B = pais(e); if (cur.el) manda('pointerout', cur.el); for (const q of A) if (!B.includes(q)) manda('pointerleave', q); cur.el = e; if (e) manda('pointerover', e); for (const q of B.reverse()) if (!A.includes(q)) manda('pointerenter', q);
  }
  const debaixo = () => { const e = document.elementFromPoint(cur.x, cur.y); return e && e.closest('#telas') && camada().contains(e) ? e : null; };
  const focavel = e => { let q = e && e.closest(FOCAVEL + ',label'); if (q && q.tagName === 'LABEL') q = q.querySelector('input') || q; return q && !q.disabled && (q.matches(FOCAVEL)) ? q : null; };
  function aponta(andou) {
    if (cur.seg) { if (cur.faixa) puxaFaixa(); else if (andou) manda('pointermove', cur.cap && cur.cap.isConnected ? cur.cap : document.elementFromPoint(cur.x, cur.y) || document.body); return; }
    const e = debaixo(), a = focavel(e);
    if (a !== cur.alvo || a && document.activeElement !== a) { const era = cur.alvo; cur.alvo = a; if (a) { if (document.activeElement !== a) a.focus({ preventScroll: true, focusVisible: true }); } else if (era && document.activeElement === era) era.blur(); }
    // a tela nova pode ter posto o foco num botão longe do cursor: com o cursor na tela, só vale o que está embaixo dele
    if (!a) { const f = document.activeElement; if (f && f !== document.body && f.matches('button,input:not([type=text]),[tabindex="0"]:not(canvas)') && camada().contains(f)) f.blur(); }
    passa(e); if (andou && e) manda('pointermove', e);
  }
  const puxaFaixa = () => { const i = cur.faixa, r = i.getBoundingClientRect(), a = +i.min || 0, b = i.max === '' ? 100 : +i.max, m = 9, k = clamp((cur.x - r.left - m) / Math.max(1, r.width - m * 2), 0, 1), antes = i.value; i.value = a + (b - a) * k; if (i.value !== antes) i.dispatchEvent(new Event('input', { bubbles: true })); };
  function desce() {
    aponta(false); cur.seg = true; cur.de = cur.el; cur.cap = null; if (!cur.de) return; const a = cur.alvo; if (a && a.type === 'range') { cur.faixa = a; puxaFaixa(); return; }
    manda('pointerdown', cur.de, 0, 1); manda('mousedown', cur.de, 0, 1);
  }
  function sobe(cancela) {
    if (!cur.seg) return; const de = cur.de, i = cur.faixa; cur.seg = false; cur.faixa = cur.de = null; if (i) { i.dispatchEvent(new Event('change', { bubbles: true })); return; } if (!de) { cur.cap = null; return; }
    const q = cur.cap && cur.cap.isConnected ? cur.cap : document.elementFromPoint(cur.x, cur.y) || document.body; cur.cap = null; manda(cancela ? 'pointercancel' : 'pointerup', q, 0, 0); if (cancela) return; manda('mouseup', q, 0, 0);
    if (!de.isConnected || !cur.on) return; const f = debaixo(), a = focavel(de), b = focavel(f); if (a) { if (a !== b) return; if (a.type === 'text') return teclado(a); if (a.type === 'color') return cor(a); manda('click', a, 0, 0); } else if (f && (f === de || de.contains(f) || f.contains(de))) manda('click', de, 0, 0);
  }
  function larga() { if (!cur.on) return; if (cur.seg) sobe(true); passa(null); cur.on = false; cur.alvo = null; cur.v = 0; document.body.classList.remove('ctl-cur'); }
  // Botões enquanto o cursor está na tela. true = já tratou
  function noCursor(b) {
    const p = papel(b); if (p === 'ok') { if (G.state === 'titulo' && document.querySelector('#tt[data-fase=toque].on')) return false; preso[b] = () => sobe(); desce(); return true; }
    if (cur.seg && p === 'volta') { sobe(true); return true; }
    if (DIR[b]) { const a = cur.alvo, x = cur.x, y = cur.y; larga(); if (a) return false; pede = false; foco = [x, y, G.tela, '']; focoT = 0; guarda(0); return true; }
    return false;
  }
  function ponteiro(dt) {
    const m = Math.hypot(c.lx, c.ly);
    if (!cur.on) {
      if (m < .16) return; const a = ativo(), r = a && a.tagName !== 'CANVAS' && camada().contains(a) && a.getBoundingClientRect(), t = G.tela && Reg.tela[G.tela], q = t && t.cursor && !modal() && t.cursor();
      [cur.x, cur.y] = q || (r && r.width ? [r.left + Math.min(r.width / 2, 160), r.top + r.height * .6] : [innerWidth / 2, innerHeight / 2]); cur.on = true; cur.v = 0; cur.el = cur.alvo = null; document.body.classList.add('ctl-cur'); pede = false; Bus.emit('cursor', true);
    }
    let andou = false;
    if (m > .001) {                                                     // devagar perto do centro do manche, mais rápido quem segura até o fim; freia em cima de um botão
      cur.v = m > .9 ? Math.min(1, cur.v + dt / .55) : Math.max(0, cur.v - dt * 4); const V = Math.max(innerWidth, innerHeight, 720) * .82 * opt('ctlCurV') / 100 * m ** 1.35 * (1 + cur.v * .8) * (cur.alvo && !cur.seg && m < .8 ? .62 : 1), k = V * dt / m;
      const x = clamp(cur.x + c.lx * k, 1, innerWidth - 2), y = clamp(cur.y + c.ly * k, 1, innerHeight - 2); andou = x !== cur.x || y !== cur.y; cur.x = x; cur.y = y; beira(dt);
    }
    aponta(andou);
  }
  // Empurrar para a beirada de uma lista rola a lista
  function beira(dt) {
    if (abs2(c.ly) < .25) return; const s = cur.el && (rola(cur.el.firstElementChild || cur.el) || rola(cur.el)); if (!s) return; const r = s.getBoundingClientRect(), h = Math.min(54, r.height * .2);
    if (c.ly > 0 && cur.y > Math.min(r.bottom, innerHeight) - h || c.ly < 0 && cur.y < r.top + h) s.scrollTop += c.ly * 760 * dt;
  }
  const abs2 = x => x < 0 ? -x : x;
  /* Moldura do que está escolhido e seta do cursor. Ficam por cima de tudo, fora dos painéis: vários botões são recortados em diagonal,
     e um contorno dentro deles sairia cortado. Só mudam transform e tamanho; nada de filter, que em algumas placas de vídeo pinta o painel inteiro. */
  let mT = 0; const mR = { x: 0, y: 0, w: 0, h: 0, v: false };
  function mostraMolde() {
    const ag = performance.now(), dt = Math.min(.1, (ag - mT) / 1000); mT = ag; if (!molde) { molde = document.createElement('div'); molde.id = 'ctl-molde'; molde.innerHTML = '<i></i>'; seta = document.createElement('div'); seta.id = 'ctl-seta';
      seta.innerHTML = '<svg viewBox="0 0 36 40"><path d="M4 3l27 15.500-12.200 2.900L12.500 33z"/></svg>'; document.body.append(molde, seta); }
    const o = on ? onde() : '', a = o === 'menu' ? cur.on ? cur.alvo : ativo() : o === 'dialogo' && document.activeElement && document.activeElement.matches('.fl-op,.fl button') ? document.activeElement : null; let r = null;
    if (a && a.isConnected && a.tagName !== 'CANVAS' && !a.matches('.toque') && !(cur.seg && T_leva())) { const q = a.type === 'range' && a.closest('.tt-faixa,label') || a; r = q.getBoundingClientRect(); let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom; const s = rola(a); if (s) { const w = s.getBoundingClientRect(), m = (y0 + y1) / 2; if (m < w.top || m > w.bottom) r = null; else { y0 = Math.max(y0, w.top); y1 = Math.min(y1, w.bottom); } } if (r) r = r.width > 3 && r.height > 3 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null; }
    if (r) { const k = mR.v && !cur.on ? 1 - Math.exp(-dt * 26) : 1; for (const q of ['x', 'y', 'w', 'h']) mR[q] = Math.abs(r[q] - mR[q]) < .6 ? r[q] : mR[q] + (r[q] - mR[q]) * k; molde.style.transform = `translate(${(mR.x - 5).toFixed(1)}px,${(mR.y - 5).toFixed(1)}px)`; molde.style.width = (mR.w + 10).toFixed(1) + 'px'; molde.style.height = (mR.h + 10).toFixed(1) + 'px'; }
    const tem = !!r, larg = tem && mR.w > 130 && mR.x > 34 && !cur.on; if (mR.v !== tem) { mR.v = tem; molde.classList.toggle('on', tem); } if (molde._l !== larg) { molde._l = larg; molde.classList.toggle('seta', larg); }
    const c1 = on && cur.on && o === 'menu'; if (seta._v !== c1) { seta._v = c1; seta.classList.toggle('on', c1); } if (c1) { seta.style.transform = `translate(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px)`; const k = (cur.seg ? 'aperta ' : '') + (cur.alvo ? 'sobre' : ''); if (seta._k !== k) { seta._k = k; seta.firstChild.setAttribute('class', k); } }
  }
  const T_leva = () => !!document.querySelector('#telas > .tl-leva');

  // ---------- 5. cada quadro ----------
  function quadro() {
    const ag = performance.now(), dt = ult ? Math.min(.1, (ag - ult) / 1000) : .016; ult = ag; const gp = escolhePad(); if (!gp) { if (on) for (const b of BOTS) v[b] = 0; return; }
    bruto = gp; le(gp, S0); if (calibra && calibra.passo) { calibra.passo(gp, dt); return; }
    let e = S0.e; if (opt('ctlTroca')) e = [e[2], e[3], e[0], e[1]];
    const m0 = mexe(S0); if (m0) tMexe = ag; if (!on) { if (!m0) return; liga(true); }
    [c.lx, c.ly] = morta(e[0], e[1]); [c.rx, c.ry] = morta(e[2], e[3]); c.lt = S0.LT; c.rt = S0.RT; G.cursor = null; G.livre = false;
    for (const b of BOTS) {
      v[b] = S0[b]; const q = era[b] ? v[b] > .22 : v[b] > .42; if (q === !!era[b]) continue; era[b] = q;
      if (q) { if (!mudo[b]) aperta(b); } else { delete mudo[b]; const f = preso[b]; if (f) { delete preso[b]; f(); } }
    }
    for (const b in rep) { const r = rep[b]; if ((r.t -= dt) <= 0) { r.t = .11; r.f(); } }
    if (selT >= 0 && (selT += dt) > .34) { selT = -1; toque('KeyM'); }
    const o = onde(); if (cur.on && o !== 'menu') larga(); if (o === 'mundo' || o === 'veic') { andaOlha(dt, o); return; } G.joy = [0, 0]; G.jr = false; corre = false;
    if (o === 'roda') { const x = Math.hypot(c.rx, c.ry) > .5 ? [c.rx, c.ry] : [c.lx, c.ly]; if (Math.hypot(x[0], x[1]) > .5 && Veiculos.apontaRoda) Veiculos.apontaRoda(x[0], x[1]); return; }
    if (o === 'cena') return;
    const t = o === 'menu' && !modal() && !document.querySelector('#telas > .tl-pop') && G.tela && Reg.tela[G.tela], tomou = t && t.controle && t.controle(c, dt) || 0, usaCur = o === 'menu' && cursorLigado();
    if (usaCur && !(tomou & 1)) ponteiro(dt); else if (cur.on) larga(); if (o === 'menu' && !cur.on) guarda(dt);
    if (!(tomou & 1) && !usaCur) mancheNavega(dt, o); else dirAtual = null;
    if (Math.abs(c.ry) > .15 && !(tomou & 2)) { const h = o === 'dialogo' ? document.querySelector('.fl-hist .rola') : cur.on && cur.el && rola(cur.el.firstElementChild || cur.el) || t && t.rolo && t.rolo() || rola(ativo()) || maior(); if (h) h.scrollTop += c.ry * Math.abs(c.ry) * 1100 * dt; }
  }
  function mancheNavega(dt, o) {                                        // o manche esquerdo faz o papel do direcional
    const m = Math.hypot(c.lx, c.ly); if (m < .45) { dirAtual = null; return; } if (m < .6 && !dirAtual) return;
    const d = Math.abs(c.lx) > Math.abs(c.ly) ? c.lx > 0 ? 'DR' : 'DL' : c.ly > 0 ? 'DD' : 'DU'; if (!dirAtual || dirAtual.d !== d) { dirAtual = { d, t: .36 }; vai(d, o); } else if ((dirAtual.t -= dt) <= 0) { dirAtual.t = .11; vai(d, o); }
  }
  const vai = (d, o) => { if (o === 'dialogo') { if (DIR[d][1]) toque(DIR[d][1] < 0 ? 'ArrowUp' : 'ArrowDown'); return; } const q = Reg.tela[G.tela]; if (!modal() && !document.querySelector('#telas > .tl-pop') && q && q.direcao && q.direcao(...DIR[d])) return; anda(...DIR[d]); };
  function andaOlha(dt, o) {
    G.joy = [c.lx, c.ly]; const m = Math.hypot(c.lx, c.ly); if (m < .3) { if ((soltoT += dt) > .18) corre = false; } else soltoT = 0; G.jr = corre;
    const P = G.player, T = typeof Combate !== 'undefined' && Combate; let x = c.rx, y = c.ry; const k = Math.hypot(x, y);
    if (o === 'mundo' && T && T.trava) { if (Math.abs(x) > .7 && !flick) { flick = true; T.trocaAlvo(x > 0 ? 1 : -1); } else if (Math.abs(x) < .35) flick = false; return; }
    if (k < .001) { giroT = 0; return; } const f = k ** .9; x *= f; y *= f; giroT = k > .93 ? giroT + dt : 0;
    let s = opt('ctlSens') / 100 * (1 + .45 * clamp((giroT - .22) / .5, 0, 1)); if (P.mira3) s *= .42; const e = G.aim && G.aim.e;
    if (opt('ctlAjuda') && o === 'mundo' && e && (e.time === 'monstro' || e.time === 'chefe') && !e.morto) s *= .58;
    P.yaw -= x * 3.35 * s * dt; P.pitch = clamp(P.pitch - y * 2.15 * s * dt * (opt('ctlInv') ? -1 : 1), -1.5, 1.5);
  }

  // ---------- 6. vibração ----------
  function vibra(forte, fraco, ms) {
    const n = opt('ctlVibra') / 100; if (!on || !n || atual < 0) return; const gp = lista()[atual], a = gp && gp.vibrationActuator; forte = clamp(forte * n, 0, 1); fraco = clamp(fraco * n, 0, 1);
    try { if (a && a.playEffect) { const p = a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: forte, weakMagnitude: fraco }); if (p && p.catch) p.catch(() => {}); }
      else if (gp && gp.hapticActuators && gp.hapticActuators[0]) gp.hapticActuators[0].pulse(Math.max(forte, fraco), ms); } catch (e) { /* este não vibra */ }
  }

  // ---------- 7. desenho dos botões ----------
  const estilo = () => { const q = opt('ctlEstilo'); return q !== 'auto' ? q : sony(idAtual) ? 'ps' : nintendo(idAtual) ? 'nin' : 'xb'; };
  const LETRA = { xb: { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', LT: 'LT', RT: 'RT', SEL: 'View', ST: 'Menu' },
    ps: { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', SEL: 'Create', ST: 'Options' }, nin: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', SEL: '−', ST: '+' } };
  const COR = { xb: { A: '#8ee06a', B: '#ff8080', X: '#7fbcff', Y: '#ffd968' }, ps: { A: '#9ab8ff', B: '#ff94a4', X: '#f0a8e4', Y: '#7fe6c4' }, nin: { A: '#fff', B: '#fff', X: '#fff', Y: '#fff' } };
  const FORMA = { A: 'M8.5 8.5l7 7M15.500 8.500l-7 7', B: 'M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z', X: 'M8.300 8.300h7.400v7.400H8.300z', Y: 'M12 7l5 8.700H7z' };
  const NOME = { L3: 'o manche esquerdo', R3: 'o manche direito', DU: 'a seta para cima', DD: 'a seta para baixo', DL: 'a seta para a esquerda', DR: 'a seta para a direita' };
  const qual = t => t === 'ok' ? direita() ? 'B' : 'A' : t === 'volta' ? direita() ? 'A' : 'B' : ACOES[t] ? botaoDe(t) : t;
  const nome = t => { const b = qual(t); return NOME[b] || LETRA[estilo()][b] || b; };
  function svg(t) {
    const b = qual(t), E = estilo(), l = LETRA[E][b], ab = (w, s) => `<svg class="ctl-g" viewBox="0 0 ${w} 24" style="width:${(w / 24 * 1.75).toFixed(2)}em" aria-hidden="true">${s}</svg>`, tx = (x, s, q, cr = '#fff') => `<text x="${x}" y="${12 + q * .36}" font-size="${q}" fill="${cr}">${s}</text>`;
    if (/^[ABXY]$/.test(b)) { const cr = COR[E][b]; return ab(24, `<circle cx="12" cy="12" r="10.700" fill="#10163a" stroke="${cr}" stroke-width="1.500"/>` + (E === 'ps' ? `<path d="${FORMA[b]}" fill="none" stroke="${cr}" stroke-width="2.100" stroke-linejoin="round" stroke-linecap="round"/>` : tx(12, l, 14, cr))); }
    if (b === 'LB' || b === 'RB') return ab(32, `<path d="${b === 'LB' ? 'M2 20V11a7 7 0 0 1 7-7h19a2 2 0 0 1 2 2v14z' : 'M30 20V11a7 7 0 0 0-7-7H4a2 2 0 0 0-2 2v14z'}" fill="#e8edff"/>` + tx(16, l, 12.5, '#1b1530'));
    if (b === 'LT' || b === 'RT') return ab(32, `<path d="${b === 'LT' ? 'M3 22V14C3 6 8 2 15 2h11a3 3 0 0 1 3 3v17z' : 'M29 22V14C29 6 24 2 17 2H6a3 3 0 0 0-3 3v17z'}" fill="#e8edff"/>` + tx(16, l, 12.5, '#1b1530'));
    if (b === 'SEL') return ab(28, '<rect x="1.500" y="4" width="25" height="16" rx="8" fill="#e8edff"/>' + (E === 'xb' ? '<path d="M9.500 8.500h6v5h-6zM12.500 11h6v5h-6z" fill="none" stroke="#1b1530" stroke-width="1.500"/>' : E === 'ps' ? '<path d="M14 7.500v9M10.300 9l.9 7M17.700 9l-.9 7" stroke="#1b1530" stroke-width="1.600" stroke-linecap="round"/>' : tx(14, '−', 16, '#1b1530')));
    if (b === 'ST') return ab(28, '<rect x="1.500" y="4" width="25" height="16" rx="8" fill="#e8edff"/>' + (E === 'nin' ? tx(14, '+', 16, '#1b1530') : '<path d="M9.500 8.800h9M9.500 12h9M9.500 15.200h9" stroke="#1b1530" stroke-width="1.700" stroke-linecap="round"/>'));
    if (/^(LS|RS|L3|R3)$/.test(b)) return ab(24, `<circle cx="12" cy="12" r="10.700" fill="#10163a" stroke="#e8edff" stroke-width="1.300"/><circle cx="12" cy="12" r="8" fill="#e8edff"/>` + tx(12, b[1] === '3' ? b : b[0], b[1] === '3' ? 9.5 : 11.5, '#1b1530'));
    const P = { DU: 'M9 3h6v6l-3 3-3-3z', DD: 'M9 21h6v-6l-3-3-3 3z', DL: 'M3 9v6h6l3-3-3-3z', DR: 'M21 9v6h-6l-3-3 3-3z' }, ac = b === 'DLR' ? 'DL DR' : b === 'DUD' ? 'DU DD' : b === 'DP' ? 'DU DD DL DR' : b;
    return ab(24, '<path d="M8 2h8v6h6v8h-6v6H8v-6H2V8h6z" fill="#10163a" stroke="#e8edff" stroke-width="1.400" stroke-linejoin="round"/>' + ac.split(' ').map(q => P[q] ? `<path d="${P[q]}" fill="#ffe08a"/>` : '').join(''));
  }
  const glifos = s => String(s).split(' ').map(q => q.split('+').map(svg).join('<i class="ctl-mais">+</i>')).join('');
  const KBD_ = (t, a, cls = 'tecla') => on ? `<kbd class="${cls} ctl" data-ctl="${a}" data-t="${t}">${glifos(a)}</kbd>` : `<kbd class="${cls}" data-ctl="${a}" data-t="${t}">${t}</kbd>`;
  const pintaKbd = k => { k.classList.toggle('ctl', on); if (on) k.innerHTML = glifos(k.dataset.ctl); else k.textContent = k.dataset.t; };
  // O mesmo botão, pintado num canvas (a fila de magias da interface)
  const figs = new Map();
  function pinta(g, x, y, h, t) {
    const b = qual(t), k = estilo() + b; let f = figs.get(k);
    if (!f) { const q = svg(b).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('viewBox="0 0 ', 'data-w="').replace(/data-w="(\d+) 24"/, 'width="$1" height="24" viewBox="0 0 $1 24"').replace(/<text /g, '<text text-anchor="middle" font-weight="800" font-family="system-ui,sans-serif" ');
      const u = q.replace(/(width|height)="(\d+)"/g, (m, a, n) => q.indexOf(m) < 140 ? `${a}="${n * 3}"` : m); f = new Image(); f.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(u); f.w = +(q.match(/width="(\d+)"/) || [0, 24])[1] / 24; f.onload = () => { f.ok = true; figs.v = (figs.v || 0) + 1; }; figs.set(k, f); }
    if (f.ok) g.drawImage(f, x - h * f.w / 2, y - h / 2, h * f.w, h); return f.w * h;
  }

  // ---------- 8. frases que citam teclas ----------
  const TROCA = [[/W, A, S e D andam\. O mouse olha\. Espaço pula\./, () => `O manche esquerdo anda. O direito olha. ${nome('pulo')} pula.`], [/Segure Shift para correr/, () => `Aperte ${nome('corre')} para correr`],
    [/mapa \(M\)/, () => `mapa (segure ${nome('SEL')})`], [/ \(Tab\)/, () => ` (${nome('SEL')})`], [/Aperte V para/, () => `Segure ${nome('magia')} e aperte ${nome('DU')} para`], [/^V troca/, () => `${nome('magia')} com ${nome('DU')} troca`],
    [/Aperte L para abrir o livro e pôr a carta numa tecla/, () => `Segure ${nome('magia')} e aperte ${nome('DL')} para abrir o livro e escolher um botão`], [/([Aa]perte) Espaço/g, (m, a) => `${a} ${nome('pulo')}`],
    [/([Ss]egur(?:e|ando)) [Ee]spaço/g, (m, a) => `${a} ${nome('pulo')}`], [/^Espaço para/, () => `${nome('pulo')} para`], [/com Espaço/g, () => `com ${nome('pulo')}`], [/Shift queima/, () => `${nome('agacha')} queima`], [/mergulha com C\b/, () => `mergulha com ${nome('esquiva')}`],
    [/Botão esquerdo sopra; o direito/, () => `${nome('golpe')} sopra; ${nome('usar')}`], [/Garra no botão esquerdo, canhão no direito/, () => `Garra no ${nome('golpe')}, canhão no ${nome('usar')}`], [/timão com E\b/, () => `timão com ${nome('interage')}`],
    [/([Ss]egur(?:e|ar)) o botão direito/, (m, a) => `${a} ${nome('usar')}`], [/com o botão direito/, () => `com ${nome('usar')}`], [/^B: /, () => `${nome('monta')}: `], [/: B de novo/, () => `: ${nome('monta')} de novo`], [/: B chama, segure B/, () => `: ${nome('monta')} chama, segure ${nome('monta')}`],
    [/de alvo com T\b/, () => 'de alvo com o manche direito'], [/^Q na hora/, () => `${nome('esquiva')} na hora`]];
  const txt = s => { if (!on || typeof s !== 'string') return s; for (const [r, f] of TROCA) s = s.replace(r, f); return s; };
  const TC = { E: 'interage', Y: 'dupla', Q: 'esquiva', T: 'trava', B: 'monta', O: 'ordem' };
  const tc = k => TC[k] ? nome(TC[k]) : k === 'M' ? `${nome('SEL')} segurado` : k === 'K' ? `${nome('magia')} com ${nome('DR')}` : k === 'J' ? `${nome('magia')} com ${nome('SEL')}` : k;
  // Rodapé das telas: o que cada botão faz em cada uma
  const TELAS = ['LB RB', 'telas'], SAI = ['volta', 'voltar'], PE = {
    mochila: () => { const a = document.querySelector('.tl-c-mochila'); return { fabricar: [['ok', 'fabricar'], ['LT RT', 'abas'], TELAS, SAI], catalogo: [['ok', 'pegar'], ['LT RT', 'abas'], TELAS, SAI] }[a && a.dataset.aba] || [['ok', 'escolher; de novo, usa'], ['X', 'mover'], ['Y', 'barra'], ['L3', 'ordenar'], ['R3', 'soltar'], ['LT RT', 'abas'], TELAS]; },
    habilidades: [['LS', 'estrelas'], ['ok', 'aprender'], ['X', 'pôr num botão'], ['LT RT', 'ramos'], ['RS', 'mover'], ['R3', 'céu inteiro'], TELAS], diario: [['DUD', 'escolher'], ['LT RT', 'abas'], ['RS', 'ler, girar'], TELAS, SAI],
    mapa: [['LS', 'mover'], ['LT RT', 'zoom'], ['ok', 'ver'], ['X', 'marcador'], ['Y', 'onde estou'], ['DP', 'lista'], TELAS], viagem: [['DUD', 'escolher'], ['ok', 'ver; de novo, viaja'], ['LS', 'mover o mapa'], SAI], grupo: [['DP', 'escolher'], ['ok', 'confirmar'], TELAS, SAI], criativo: [['DP', 'escolher'], ['ok', 'confirmar'], ['LT RT', 'partes'], ['X', 'pegar, criar'], TELAS, SAI],
    loja: [['ok', 'escolher; de novo, negocia'], ['LB RB', 'comprar ou vender'], ['LT RT', 'filtro'], SAI], quadro: [['DP', 'escolher'], ['ok', 'aceitar'], SAI], bau: [['ok', 'mover a pilha'], ['DP', 'escolher'], SAI], forja: [['ok', 'escolher, martelar'], ['DP', 'andar'], SAI], ajuda: [['RS', 'rolar'], SAI] };
  const COM_CURSOR = { mapa: [['LS', 'cursor'], ['RS', 'mover o mapa'], ['LT RT', 'zoom'], ['ok', 'ver'], ['X', 'marcador'], ['Y', 'onde estou'], TELAS], viagem: [['LS', 'cursor'], ['RS', 'mover o mapa'], ['LT RT', 'zoom'], ['ok', 'ver'], SAI], habilidades: [['LS', 'cursor'], ['DP', 'estrelas'], ['ok', 'escolher, aprender'], ['X', 'pôr num botão'], ['LT RT', 'ramos'], ['RS', 'mover'], TELAS] };
  const pe = (tela, l) => { let q = on && PE[tela]; if (!q) return l; q = typeof q === 'function' ? q() : q; if (cursorLigado()) q = COM_CURSOR[tela] || [['LS', 'cursor'], ...q]; return q.map(([b, t]) => [b, t, 1]); };

  // ---------- 9. teclado na tela e cor livre ----------
  const novoEl = (h, cls) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = h; return d; };
  function abreModal(d, fecha) { const volta = ativo(); d.classList.add('ctl-modal'); d.fecha = () => { d.remove(); if (fecha) fecha(); if (volta && volta.isConnected) poe(volta, true); }; $('telas').append(d); return d; }
  const LINHAS = ['1234567890', 'qwertyuiop', 'asdfghjklç', 'zxcvbnm-\'.', 'áàãâéêíóõô', 'úüñ,!?&()'];
  function teclado(i) {
    let alto = !i.value; const max = i.maxLength > 0 ? i.maxLength : 60, d = novoEl(`<div class="painel ctl-tec"><p class="ctl-txt"></p><div class="ctl-tecs">${LINHAS.map(l => `<div>${[...l].map(x => `<button type="button" data-k="${x === '&' ? '&amp;' : x}">${x === '&' ? '&amp;' : x}</button>`).join('')}</div>`).join('')}
      <div><button type="button" class="g" data-a="alto">${svg('LB')}Maiúscula</button><button type="button" class="g e" data-a="esp">${svg('Y')}Espaço</button><button type="button" class="g" data-a="apaga">${svg('X')}Apagar</button><button type="button" class="g p" data-a="pronto">${svg('ST')}Pronto</button></div></div></div>`, 'ctl-fundo');
    const mostra = () => { d.querySelector('.ctl-txt').textContent = i.value || i.placeholder || ''; d.querySelector('.ctl-txt').classList.toggle('vazio', !i.value); for (const b of d.querySelectorAll('[data-k]')) b.textContent = alto ? b.dataset.k.toUpperCase() : b.dataset.k; };
    const poeT = t => { i.value = t.slice(0, max); i.dispatchEvent(new Event('input', { bubbles: true })); mostra(); };
    const faz = a => { if (a === 'alto') { alto = !alto; mostra(); } else if (a === 'esp') { poeT(i.value + ' '); alto = true; mostra(); } else if (a === 'apaga') { poeT(i.value.slice(0, -1)); if (!i.value) { alto = true; mostra(); } } else d.fecha(); };
    d.onclick = e => { const b = e.target.closest('button'); if (!b) { if (e.target === d) d.fecha(); return; } if (b.dataset.a) return faz(b.dataset.a); poeT(i.value + (alto ? b.dataset.k.toUpperCase() : b.dataset.k)); if (alto) { alto = false; mostra(); } };
    d.botao = b => { const a = { X: 'apaga', Y: 'esp', LB: 'alto', RB: 'alto', ST: 'pronto' }[b]; if (!a) return false; if (a === 'apaga') segue('X', () => faz('apaga')); else faz(a); return true; };
    abreModal(d); mostra(); poe(d.querySelector('[data-k=q]'), true);
  }
  function cor(i) {
    const n = parseInt(String(i.value).slice(1), 16) || 0, R = (n >> 16 & 255) / 255, V = (n >> 8 & 255) / 255, A = (n & 255) / 255, mx = Math.max(R, V, A), mn = Math.min(R, V, A), q = mx - mn, l0 = (mx + mn) / 2;
    const h0 = !q ? 0 : mx === R ? ((V - A) / q + 6) % 6 : mx === V ? (A - R) / q + 2 : (R - V) / q + 4, s0 = !q ? 0 : q / (1 - Math.abs(2 * l0 - 1)), H = n ? [h0 * 60, s0 * 100, l0 * 100] : [210, 70, 55];   // sem cor ainda: parte de um azul, porque no preto o tom não aparece
    const d = novoEl(`<div class="painel ctl-cor"><h3>Cor livre</h3><i class="ctl-am"></i>${[['Tom', 360, 6], ['Vivacidade', 100, 4], ['Luz', 100, 3]].map(([t, m, p], k) => `<label><span>${t}</span><input type="range" class="faixa" min="0" max="${m}" step="${p}" data-i="${k}" value="${Math.round(H[k])}"></label>`).join('')}<button type="button" class="botao pri">Usar esta cor</button></div>`, 'ctl-fundo');
    const hex = () => { const [h, s, l] = H, a = s / 100 * Math.min(l / 100, 1 - l / 100), f = k => { const z = (k + h / 30) % 12; return Math.round((l / 100 - a * Math.max(-1, Math.min(z - 3, 9 - z, 1))) * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
    const mostra = () => { d.querySelector('.ctl-am').style.background = hex(); for (const e of d.querySelectorAll('input')) e.style.setProperty('--v', e.value / e.max); };
    d.oninput = e => { H[+e.target.dataset.i] = +e.target.value; mostra(); }; d.querySelector('button').onclick = () => { i.value = hex(); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); d.fecha(); };
    abreModal(d); mostra(); poe(d.querySelector('input'), true);
  }

  // ---------- 10. ensinar um controle fora do padrão ----------
  const PASSOS = [['A', 'o botão de baixo, dos quatro que ficam juntos'], ['B', 'o da direita, dos mesmos quatro'], ['X', 'o da esquerda, dos mesmos quatro'], ['Y', 'o de cima, dos mesmos quatro'], ['LB', 'o botão de cima do ombro esquerdo'], ['RB', 'o botão de cima do ombro direito'], ['LT', 'o gatilho esquerdo'], ['RT', 'o gatilho direito'],
    ['SEL', 'o botão pequeno do meio, à esquerda'], ['ST', 'o botão pequeno do meio, à direita'], ['L3', 'o manche esquerdo, para dentro'], ['R3', 'o manche direito, para dentro'], ['DU', 'a seta para cima'], ['DD', 'a seta para baixo'], ['DL', 'a seta para a esquerda'], ['DR', 'a seta para a direita'],
    ['LC', 'o manche esquerdo para cima', 1], ['LB_', 'o manche esquerdo para baixo', 1], ['LE', 'o manche esquerdo para a esquerda', 1], ['LD', 'o manche esquerdo para a direita', 1], ['RC', 'o manche direito para cima', 1], ['RB_', 'o manche direito para baixo', 1], ['RE', 'o manche direito para a esquerda', 1], ['RD', 'o manche direito para a direita', 1]];
  let calibra = null;
  function ensina(fim) {
    const gp0 = bruto || [...lista()].find(Boolean); if (!gp0) return false; const p = {}; let i = 0, livre = 0, parado = 0, base = null;
    const d = novoEl('<div class="painel ctl-ens"><h3>Configurar o controle</h3><p class="ctl-p"></p><p class="ctl-n"></p><div class="ctl-bts"><button type="button" class="botao" data-a="pula">Não tem este</button><button type="button" class="botao fantasma" data-a="sai">Cancelar</button></div><small>Estes dois botões são do mouse. Sem resposta por 20 segundos, tudo volta ao que era.</small></div>', 'ctl-fundo');
    const mostra = () => { d.querySelector('.ctl-p').textContent = (PASSOS[i][2] ? 'Empurre ' : 'Aperte ') + PASSOS[i][1]; d.querySelector('.ctl-n').textContent = `${i + 1} de ${PASSOS.length}`; };
    const acaba = ok => { calibra = null; for (const b of BOTS) { era[b] = true; mudo[b] = 1; } if (ok) guardaPerfil(gp0.id, p); d.fecha(); if (fim) fim(ok); };
    const segueP = () => { i++; parado = 0; livre = 0; if (i >= PASSOS.length) acaba(true); else mostra(); };
    d.onclick = e => { const a = e.target.dataset.a; if (a === 'pula') segueP(); else if (a === 'sai') acaba(false); };
    calibra = { passo(gp, dt) {
      if (!base) base = { e: [...gp.axes] }; parado += dt; if (parado > 20) return acaba(false);
      const bt = gp.buttons.findIndex((q, k) => valB(gp, k) > .6), ex = gp.axes.findIndex((x, k) => Math.abs(x - base.e[k]) > .6);
      if (livre < .15) { livre = bt < 0 && ex < 0 ? livre + dt : 0; return; } if (bt < 0 && ex < 0) return; const [k] = PASSOS[i];
      if (bt >= 0) p[k] = { b: bt }; else { const x = gp.axes[ex], r = base.e[ex]; p[k] = Math.abs(r) > 1.05 ? { e: ex, h: x } : { e: ex, r: Math.abs(r) > .8 ? Math.sign(r) : 0, s: x > r ? 1 : -1 }; }
      segueP();
    } };
    d.fecha0 = 1; abreModal(d); mostra(); return true;
  }

  // ---------- 11. ajustes ----------
  function desenho() {
    const bt = (b, x, y) => `<g data-b="${b}" transform="translate(${x} ${y})">${/^D/.test(b) ? '' : ''}`, circ = (b, x, y, r = 9) => `${bt(b, x, y)}<circle r="${r}"/><text y="4">${/^[ABXY]$/.test(b) ? LETRA[estilo()][b] : ''}</text></g>`;
    return `<svg class="ctl-des" viewBox="0 0 320 190" aria-hidden="true"><g data-b="LT" transform="translate(74 16)"><path d="M-26 14v-8a18 18 0 0 1 18-18h16a18 18 0 0 1 18 18v8z"/><text y="6">${LETRA[estilo()].LT}</text></g><g data-b="RT" transform="translate(246 16)"><path d="M-26 14v-8a18 18 0 0 1 18-18h16a18 18 0 0 1 18 18v8z"/><text y="6">${LETRA[estilo()].RT}</text></g>
      <g data-b="LB" transform="translate(74 40)"><rect x="-34" y="-7" width="68" height="14" rx="7"/><text y="4">${LETRA[estilo()].LB}</text></g><g data-b="RB" transform="translate(246 40)"><rect x="-34" y="-7" width="68" height="14" rx="7"/><text y="4">${LETRA[estilo()].RB}</text></g>
      <path class="corpo" d="M70 52h180c30 0 44 24 54 66 9 40 4 62-16 62-22 0-34-36-56-38H88c-22 2-34 38-56 38-20 0-25-22-16-62 10-42 24-66 54-66z"/>
      <g class="man" data-m="l" transform="translate(84 88)"><circle r="19"/><circle class="bola" data-b="L3" r="12"/></g><g class="man" data-m="r" transform="translate(196 122)"><circle r="19"/><circle class="bola" data-b="R3" r="12"/></g>
      ${[['DU', 0, -12], ['DD', 0, 12], ['DL', -12, 0], ['DR', 12, 0]].map(([b, x, y]) => `<g data-b="${b}" transform="translate(${124 + x} ${122 + y})"><rect x="-6" y="-6" width="12" height="12" rx="2.500"/></g>`).join('')}
      ${circ('Y', 238, 70)}${circ('X', 219, 88)}${circ('B', 257, 88)}${circ('A', 238, 106)}${circ('SEL', 140, 84, 6)}${circ('ST', 180, 84, 6)}</svg>`;
  }
  let tabela = null;
  function ajustes(U) {
    const { linha, faixa, chave, escolha, el } = U, pct = x => x + '%', q = [...lista()].filter(Boolean), gp = q.find(x => x.index === atual) || q[0];
    const st = !navigator.getGamepads || negado ? 'Este navegador ou a página em volta não deixa o jogo ler controles. Tente abrir o jogo em tela própria, no Chrome, Edge ou Firefox.' : gp ? gp.id.replace(/\s*\((?:STANDARD GAMEPAD )?Vendor.*\)$/i, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '') + (gp.mapping !== 'standard' && !perfil(gp.id) ? '. Formato diferente do comum: se algum botão sair trocado, use Configurar.' : '')
      : 'Nenhum controle respondeu ainda. Ligue o seu, clique uma vez no jogo e aperte qualquer botão.';
    const cab = el(`<div class="ctl-cab">${desenho()}<p><b>${gp ? 'Controle ligado' : 'Sem controle'}</b><small></small></p></div>`); cab.querySelector('small').textContent = st;
    const bts = el(`<div class="ctl-acoes">${Object.keys(ACOES).map(a => `<button type="button" data-a="${a}"><span>${ACOES[a][1]}</span><i></i></button>`).join('')}</div>`), pintaA = () => { for (const b of bts.children) b.lastChild.innerHTML = svg(botaoDe(b.dataset.a)); }; pintaA();
    bts.onclick = e => { const b = e.target.closest('button'); if (!b || !on) return; const a = b.dataset.a; b.lastChild.textContent = 'aperte…'; b.classList.add('ouve');
      captura = n => { b.classList.remove('ouve'); if (ACOES[a] && /^(SEL|ST)$/.test(n)) { pintaA(); return; } const M = { ...opt('ctlBotoes') }, de = botaoDe(a), x = acaoDe(n); M[a] = n; if (x && x !== a) M[x] = de; G.opt.ctlBotoes = M; G.aplica('ctlBotoes'); pintaA(); refaz(); }; };
    const volta = el('<button type="button" class="botao peq">Voltar ao original</button>'); volta.onclick = () => { G.opt.ctlBotoes = {}; G.aplica('ctlBotoes'); pintaA(); refaz(); };
    const ens = el('<button type="button" class="botao peq">Configurar</button>'); ens.onclick = () => { if (!ensina(() => { if (tabela) tabela(); })) ens.textContent = 'Aperte um botão antes'; }; ens.disabled = !gp;
    const treme = faixa('ctlVibra', 0, 100, 10, pct); treme.querySelector('input').addEventListener('change', () => vibra(.7, .5, 160)); const cs = escolha('ctlCursor', [['cursor', 'Cursor'], ['pula', 'De botão em botão']]); cs.addEventListener('click', () => { if (!cursorLigado()) larga(); refaz(); }); const est = escolha('ctlEstilo', [['auto', 'Automático'], ['xb', 'Xbox'], ['ps', 'PlayStation'], ['nin', 'Nintendo']]); est.addEventListener('click', () => { refaz(); if (tabela) tabela(); });
    const conf = escolha('ctlConf', [['auto', 'Automático'], ['baixo', 'De baixo'], ['direita', 'Da direita']]); conf.addEventListener('click', refaz); tabela = U.monta;
    return [cab, linha('Velocidade da câmera', '', faixa('ctlSens', 20, 250, 5, pct)), linha('Inverter o eixo vertical', 'Manche para cima olha para baixo', chave('ctlInv')), linha('Ajuda de mira', 'A câmera desacelera em cima do inimigo', chave('ctlAjuda')), linha('Vibração', '', treme), linha('Zona morta', 'Aumente se a câmera andar sozinha', faixa('ctlMorta', 4, 40, 2, pct)),
      linha('Analógico nos menus', 'As setas sempre andam de botão em botão', cs), linha('Velocidade do cursor', '', faixa('ctlCurV', 40, 200, 10, pct)), linha('Trocar os manches', 'Anda com o direito, olha com o esquerdo', chave('ctlTroca')), linha('Botão de confirmar', '', conf), linha('Botões desenhados na tela', '', est), linha('Mudar os botões', on ? 'Escolha uma ação e aperte o botão novo. A outra ação fica com o antigo' : 'Com o controle na mão, escolha uma ação e aperte o botão novo', volta), bts,
      linha('Controle com botões trocados', gp && perfil(gp.id) ? 'Este já foi configurado aqui. Configure de novo se precisar' : 'Ensine ao jogo onde fica cada botão', ens)];
  }
  function vivo() {                                                    // o desenho acende com o que está apertado
    const d = document.querySelector('.ctl-des'); if (!d) return; for (const b of d.querySelectorAll('[data-b]')) { const k = b.dataset.b, q = v[k] > .2; if (b._q !== q) { b._q = q; b.classList.toggle('ac', q); } }
    for (const m of d.querySelectorAll('.man')) { const l = m.dataset.m === 'l'; m.lastChild.setAttribute('transform', `translate(${((l ? c.lx : c.rx) * 8).toFixed(1)} ${((l ? c.ly : c.ry) * 8).toFixed(1)})`); }
  }

  // ---------- 12. como jogar ----------
  const COMO = {
    mover: [['LS', 'andar'], ['RS', 'olhar em volta'], ['pulo', 'pular; segurar no ar abre o planador'], ['corre', 'correr, gasta vigor'], ['agacha', 'agachar, mergulhar, descer'], ['monta', 'montaria ou veículo; segurar escolhe'], ['magia+DU', 'trocar a câmera']],
    lutar: [['golpe', 'golpear; em sequência vira combo; segurar carrega'], ['usar', 'bloquear; no instante exato, apara'], ['esquiva', 'esquivar sem levar dano'], ['trava', 'travar a mira; o manche direito troca de alvo'], ['magia+X Y', 'magias 1 e 2'], ['magia+B A', 'magias 3 e 4'], ['magia+RT', 'golpe supremo'], ['dupla', 'golpe em dupla'], ['ordem', 'ordem do grupo']],
    construir: [['magia+L3', 'painel do criativo: itens, criaturas, viagens e regras'], ['ant prox', 'escolher o que está na mão'], ['golpe', 'minerar com ferramenta ou bloco na mão'], ['usar', 'colocar bloco, usar, comer'], ['SEL', 'mochila e fabricação'], ['magia+DD', 'esconder a interface']],
    viver: [['interage', 'conversar, abrir, atravessar'], ['LS', 'nas telas, move o cursor; confirmar clica, e segurar arrasta'], ['SEL', 'mochila; de lá, LB e RB trocam de tela'], ['SEL', 'segurar abre o mapa e a viagem rápida'], ['magia+R3', 'recado, jogando junto'], ['magia+SEL', 'diário de missões'], ['magia+DR', 'habilidades'], ['magia+DL', 'livro de pactos'], ['ST', 'pausa; o jogo também salva sozinho']] };
  const troca1 = t => t.replace('LB e RB', `${nome('LB')} e ${nome('RB')}`), como = k => on ? COMO[k].map(([b, t]) => [glifos(b), troca1(t)]) : null;
  const ajuda = () => on ? [['Andar e olhar', COMO.mover], ['Lutar', COMO.lutar], ['Montarias', [['monta', 'chama ou desce; segurar abre a escolha'], ['pulo', 'sobe, salta ou derrapa'], ['esquiva', 'mergulha, desce ou pisa'], ['agacha', 'turbo'], ['golpe usar', 'armas do veículo'], ['magia', 'gira de lado no voo'], ['interage', 'pousa, atraca ou larga o timão'], ['dupla', 'troca a câmera']]], ['Construir', COMO.construir], ['Aventura e telas', COMO.viver]].map(([t, l]) => [t, l.map(([b, x]) => [b, troca1(x)])]) : null;

  // ---------- 13. sistema ----------
  Reg.sistema.push({ nome: 'controle', ordem: 0,
    inicia(g) {
      G = g; G.ctl = false; capturas(); for (const k in PADRAO) if (G.opt[k] === undefined) G.opt[k] = k === 'ctlBotoes' ? {} : PADRAO[k];
      let and = 0, tm = 0; // programas que traduzem o controle em mouse (Steam, por exemplo) mexem junto com ele: não contam como troca
      const sai = e => { if (on && e.isTrusted && performance.now() - tMexe > 400) liga(false); };
      addEventListener('keydown', e => { if (!/^(Tab|Meta|Alt|Control|Shift)/.test(e.code)) sai(e); }, true); addEventListener('pointerdown', sai, true);
      addEventListener('pointermove', e => { if (!on || !e.isTrusted) return; const t = performance.now(); if (t - tm > 400) and = 0; tm = t; and += Math.abs(e.movementX) + Math.abs(e.movementY); if (and > 24) { and = 0; sai(e); } }, true);
      addEventListener('gamepadconnected', e => { if (G.state === 'jogo') G.aviso('Controle ligado', 'dica'); if (document.querySelector('.ctl-cab') && tabela) tabela(); });
      addEventListener('gamepaddisconnected', e => { if (e.gamepad && e.gamepad.index !== atual) return; atual = -1; bruto = null; if (on) { soltaTudo(); for (const b of BOTS) { era[b] = false; delete mudo[b]; } if (G.state === 'jogo') G.pausa(); G.aviso('O controle desligou', 'aviso'); } if (calibra) calibra = null; });
      Bus.on('estado', () => { soltaTudo(); pede = true; foco = null; }); Bus.on('abriu', () => { pede = true; foco = null; focoT = .05; captura = null; });
      Bus.on('jogador-ferido', () => vibra(.6, .5, 170)); Bus.on('aparou', () => vibra(.2, .9, 110)); Bus.on('quebrou', () => vibra(.12, .3, 45)); Bus.on('colocou', () => vibra(0, .22, 35)); Bus.on('jogador-morreu', () => vibra(1, .8, 520)); Bus.on('carga-cheia', () => vibra(.1, .6, 90));
    },
    ceu() { quadro(); mostraMolde(); if (document.querySelector('.ctl-des')) vivo(); } });

  return { get on() { return on; }, get estilo() { return estilo(); }, get magia() { return on && combina(); }, get figuras() { return figs.v || 0; }, txt, tc, nome, svg, glifos, kbd: KBD_, pinta, pe, como, ajuda, ajustes, vibra, padrao: () => ({ ...PADRAO, ctlBotoes: {} }),
    casa: i => CASA[i], nomeCasa: i => `${nome('magia')} + ${nome(CASA[i])}`, treme: f => { if (f > .12) vibra(Math.min(1, f * .9), Math.min(1, f * .5), 90 + Math.min(260, f * 240)); }, foca: (q, m) => { if (cur.on && q && q.tagName !== 'CANVAS') larga(); poe(q, m); }, get ponteiro() { return cur.on ? [cur.x, cur.y] : null; }, get cursor() { return on && cursorLigado(); }, primeiro, visivel: e => on || e.matches(':focus-visible'), estado: v, manche: c };
})();
