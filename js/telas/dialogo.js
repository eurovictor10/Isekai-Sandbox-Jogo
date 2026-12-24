// Isekai Sandbox — diálogo: caixa de novela visual. Escuta Bus 'dialogo'; o motor da conversa é de historia.js.
// Retratos de busto mudam de expressão, piscam e mexem a boca; quem não está falando fica na penumbra.
'use strict';
(() => {
const T = Telas, { el, limpa, icone, som } = T;
let G = null, F = null; const HIST = []; // F: conversa aberta · HIST: últimas falas

// ---------- abrir, mostrar, fechar ----------
Bus.on('dialogo', d => { G = window.VEU; if (!d) { fecha(); return; } if (!F) abre(); mostra(d); });
function abre() {
  F = { raiz: el('div.fl', { role: 'dialog', 'aria-label': 'Conversa' }), lados: {}, i: 0, tx: [], pausa: 0, t: performance.now(),
    auto: T.autoFala || false, pula: false, vivo: true };
  F.e = el('div.fl-gente.e'); F.d = el('div.fl-gente.d'); F.nome = el('div.fl-nome');
  F.texto = el('p.fl-texto', { 'aria-live': 'polite' });
  F.seta = el('i.fl-seta'); F.ops = el('div.fl-ops');
  F.bts = el('div.fl-bts', botao('historico', 'Histórico', 'L', historico), F.bAuto = botao('segue', 'Automático', 'O', autom),
    F.bPula = botao('pular', 'Pular', 'Esc', pular));
  F.quem = el('p.fl-quem');
  F.caixa = el('div.fl-caixa', el('div.painel.fl-painel', F.texto, F.seta, F.quem), F.nome, F.bts);
  F.raiz.append(el('div.fl-luz'), F.e, F.d, F.ops, F.caixa);
  F.raiz.addEventListener('click', e => { if (!e.target.closest('button,.fl-hist')) toca(); });
  $('telas').append(F.raiz); requestAnimationFrame(() => F && F.raiz.classList.add('on'));
  F.bAuto.classList.toggle('on', F.auto); requestAnimationFrame(quadro);
}
const botao = (g, n, t, f) => el('button.fl-bt', { title: `${n} (${t})`, 'aria-label': n, onclick: e => { e.currentTarget.blur(); f(); } },
  el('i.ctl-so', { html: Controle.svg({ L: 'X', O: 'Y', Esc: 'volta' }[t]) }), icone(g), el('span', n));
function fecha() { if (!F) return; const r = F.raiz; F.vivo = false; F = null; r.classList.remove('on'); setTimeout(() => r.remove(), 260); }
function mostra(d) {
  // acompanhando a conversa de um amigo: mostra por um instante o que ele escolheu
  if (d.plateia && d.escolheu >= 0 && F.opAberta && F.ops.children[d.escolheu]) {
    const b = F.ops.children[d.escolheu]; F.opAberta = false; HIST.push({ n: '', t: F.d0.opcoes[d.escolheu], op: 1 });
    for (const q of F.ops.children) q.classList.add(q === b ? 'foi' : 'nao'); setTimeout(() => { if (F && F.espera === d) mostra({ ...d, escolheu: -1 }); }, 650); F.espera = d; return;
  }
  F.espera = null; F.votos = {}; F.raiz.classList.toggle('plateia', !!d.plateia); F.quem.textContent = d.plateia ? `${d.plateia} está conduzindo a conversa` : '';
  F.bPula.lastChild.textContent = d.plateia ? 'Sair' : 'Pular'; F.bPula.setAttribute('aria-label', d.plateia ? 'Sair da conversa' : 'Pular'); F.bAuto.hidden = !!d.plateia; if (d.plateia) F.pula = false;
  F.d0 = d; F.opAberta = false; F.ops.replaceChildren(); F.raiz.classList.remove('escolha');
  F.raiz.classList.toggle('narra', !!d.narrador || !d.nome); F.raiz.classList.toggle('eu', d.quem === 'jogador' || !!d.direita); F.hist && !d.plateia && fechaHist();
  if (d.nome) limpa(F.nome, el('b', d.nome), d.titulo ? el('small', d.titulo) : null);
  F.nome.classList.toggle('on', !!d.nome); F.nome.classList.toggle('dir', d.quem === 'jogador' || !!d.direita);
  const t = String(d.texto ?? ''); let enf = false; F.tx = [];
  limpa(F.texto,
    t.split(/(\s+)/).map(p => {
      if (/^\s+$/.test(p)) return ' '; const w = el('span.fl-p');
      for (const c of p) {
        if (c === '*') { enf = !enf; continue; }
        const s = el('span' + (enf ? '.enf' : ''), c); w.append(s); F.tx.push([s, c]);
      }
      return w;
    }));
  F.i = 0; F.pausa = .12; F.t = performance.now(); F.fim = 0; F.seta.classList.remove('on');
  F.raiz.classList.toggle('tenso', d.expr === 'bravo');
  HIST.push({ n: d.nome, t: t.replace(/\*/g, ''), eu: d.quem === 'jogador' });
  if (HIST.length > 120) HIST.shift(); gente(d);
  try { if (G.snd && G.snd.voz && !F.pula) G.snd.voz(t, d.voz ?? .5); } catch (e) { /* mudo */ }
}

// ---------- retratos ----------
// Cada lado guarda { chave, fr: { expr: canvas }, cv, d }. Os quadros da boca e da piscada saem um por vez, sem engasgar a entrada
const medida = () => {
  const pe = innerWidth < innerHeight, h = Math.round(clamp(innerHeight * (pe ? .52 : .64), 210, 760));
  return [Math.round(h * .95), h];
};
function gente(d) {
  const eu = d.quem === 'jogador', dir = eu || !!d.direita, lado = dir ? 'd' : 'e', q = F.lados[lado], outro = F.lados[dir ? 'e' : 'd'];
  const vis = eu && T.visualDe(G) || d.visual || (Reg.bicho[d.quem] && Reg.bicho[d.quem].modelo ? d.quem : null);      // o herói fala com a roupa que veste
  if (outro) outro.el.classList.add('fundo');
  if (d.narrador || !vis) { if (q) q.el.classList.add('fundo'); F.fala = null; return; }
  const ch = typeof vis === 'string' ? vis : d.quem === 'povo' || d.quem === 'amigo' ? JSON.stringify(vis) : d.quem;
  let L = q;
  if (!L || L.ch !== ch) {
    if (L) { const v = L.el; v.classList.add('sai'); setTimeout(() => v.remove(), 300); }
    const [w, h] = medida(), cv = el('canvas.fl-ret', { width: w, height: h });
    L = F.lados[lado] = { ch, vis, fr: {}, cv, w, h, el: el('div.fl-r.entra', cv), pisca: 2, eu: dir, meu: eu,
      bicho: typeof vis === 'string' && !T.visual(vis) };
    F[lado].append(L.el);
    requestAnimationFrame(() => requestAnimationFrame(() => L.el.classList.remove('entra')));
  }
  L.el.classList.remove('fundo'); L.vis = vis; L.expr = d.expr || 'neutro'; F.fala = L; quadroDe(L, L.expr);
  poeQ(L, L.expr);
  if (L.uexpr && L.uexpr !== L.expr) L.cv.animate([{ transform: 'translateY(0)' },
      { transform: `translateY(${/surpreso|bravo/.test(L.expr) ? -14 : -5}px)` }, { transform: 'translateY(0)' }],
    { duration: 260, easing: 'ease-out' });
  L.uexpr = L.expr;
  const falta = (L.bicho ? ['fala1'] : ['fala1', 'fala2', 'pisca']).filter(x => !L.fr[x + L.expr] && !L.fr[x]), ad = () => {
    if (!F || !F.vivo || !falta.length) return; quadroDe(L, falta.shift()); setTimeout(ad, 40);
  };
  setTimeout(ad, 90);
}
function quadroDe(L, x) {
  if (L.fr[x]) return L.fr[x];
  const o = L.bicho ? { expr: ({ riso: 'feliz', determinado: 'normal', neutro: 'normal', fala1: 'fala', fala2: 'fala', dor: 'triste' })[x] || x,
        falando: /^fala/.test(x), zoom: .86, giro: -.35 } : { expr: x, corte: 'busto', yaw: L.eu ? -.36 : .36, sem: 1.7,
        zoom: L.meu && (G.player.equip || {}).cabeca ? .84 : undefined };
  return L.fr[x] = T.retrato(L.vis, L.w, L.h, o);
}
function poeQ(L, x) {
  const c = L.fr[x] || L.fr[L.expr]; if (!c || L.at === c) return; L.at = c; const g = L.cv.getContext('2d');
  g.clearRect(0, 0, L.w, L.h); g.drawImage(c, 0, 0, L.w, L.h);
}

// ---------- escrita ----------
const PAUSA = { '.': .26, '!': .24, '?': .26, ',': .11, ';': .15, ':': .17, '…': .3, '\u2014': .16 };
function quadro(t) {
  if (!F || !F.vivo) return; requestAnimationFrame(quadro); const dt = Math.min(.1, (t - F.t) / 1000); F.t = t;
  const d = F.d0, L = F.fala; if (!d) return;
  if (F.i < F.tx.length) { F.pausa -= dt * (F.pula ? 40 : 1);
  let n = 0;
  while (F.pausa <= 0 && F.i < F.tx.length && n++ < 60) {
    const [s, c] = F.tx[F.i++], prox = F.tx[F.i]; s.className = (s.className ? s.className + ' ' : '') + 'on';
    F.pausa += .021 + (prox && prox[1] !== '.' && prox[1] !== '!' && prox[1] !== '?' && s === s.parentNode.lastChild ? PAUSA[c] || 0 : 0);
  }
    if (L) { const m = F.pausa > .1 ? 2 : Math.floor(t / 82) % 4; poeQ(L, m === 0 ? 'fala1' : m === 1 ? 'fala2' : m === 3 ? 'fala1' : L.expr); }
    if (F.i >= F.tx.length) termina(); }
  else {
    F.fim += dt;
    if (L) {
      L.pisca -= dt; if (L.pisca < 0) L.pisca = 2.2 + Math.random() * 3;
      poeQ(L, L.pisca < .11 && !/feliz|riso|dor/.test(L.expr) ? 'pisca' : L.expr);
    }
    if (!F.opAberta && !F.hist && !d.plateia && (F.pula ? F.fim > .06 : F.auto && F.fim > 1.1 + F.tx.length * .028)) avanca();
  }
}
function termina() { if (F.i < F.tx.length) for (; F.i < F.tx.length; F.i++) F.tx[F.i][0].classList.add('on');
F.fim = 0; const L = F.fala; if (L) poeQ(L, L.expr); const o = F.d0.opcoes || []; F.opAberta = o.length > 0; F.tOp = performance.now();
if (!o.length) { if (!F.d0.plateia) F.seta.classList.add('on'); return; }
F.pula = false; F.bPula.classList.remove('on'); F.raiz.classList.add('escolha');
  limpa(F.ops,
    o.map((x, i) => el('button.fl-op',
      { st: `--at:${i * .06}s`, onclick: () => escolhe(i), onpointerenter: e => { if (e.pointerType !== 'touch') e.currentTarget.focus(); } },
      el('kbd.tecla', i + 1), el('span', x), el('span.fl-votos')))); pintaVotos();
  if (!T.toque()) setTimeout(() => { const b = F && F.ops.querySelector('button'); if (b) b.focus({ focusVisible: false }); }, 60);
  }
function toca() {
  if (!F || F.hist) return;
  if (F.pula) { pular(); return; }
  if (F.i < F.tx.length) { termina(); som('passa'); return; }
  if (!F.opAberta) avanca();
}
function avanca() { if (!F || F.d0.plateia) return; const d = F.d0; F.opAberta = false; som('avanca'); if (d.avanca) d.avanca(); }
function escolhe(i) {
  const d = F && F.d0, o = d && d.opcoes && d.opcoes[i]; if (!o || !F.opAberta) return; if (d.plateia) { som('passa'); d.escolhe(i); return; } F.opAberta = false;
  HIST.push({ n: '', t: o, op: 1 });
  som('escolhe'); const b = F.ops.children[i];
  for (const q of F.ops.children) q.classList.add(q === b ? 'foi' : 'nao');
  setTimeout(() => d.escolhe(i), 130);
}
function autom() { F.auto = T.autoFala = !F.auto; F.bAuto.classList.toggle('on', F.auto); som('click'); F.fim = Math.min(F.fim, .4); }
function pular() { if (F.d0 && F.d0.plateia) { som('click'); F.d0.sai(); return; } F.pula = !F.pula; F.bPula.classList.toggle('on', F.pula); som('click'); }
function historico() {
  if (F.hist) { fechaHist(); return; }
  som('pagina');
  F.hist = el('div.painel.solido.fl-hist',
    el('div.fl-ht', el('h2', 'Histórico'), el('button.tl-x', { onclick: fechaHist, 'aria-label': 'Fechar' }, icone('fechar'))),
    el('div.rola', HIST.map(h => el('div.fl-h' + (h.op ? '.op' : h.eu ? '.eu' : ''), h.n && el('b', h.n), el('p', h.t)))));
  F.raiz.append(F.hist); const r = F.hist.querySelector('.rola'); r.scrollTop = r.scrollHeight;
}
function fechaHist() { if (F && F.hist) { F.hist.remove(); F.hist = null; } }

Reg.sistema.push({ nome: 'dialogo-tela', ordem: 1, tecla(g, k) {
  if (!F || g.state !== 'dialogo') return false;
  if (F.hist) {
    if (k === 'Escape' || k === 'KeyL') fechaHist();
    else if (k === 'ArrowUp' || k === 'ArrowDown') F.hist.querySelector('.rola').scrollBy(0, k === 'ArrowUp' ? -90 : 90);
    return true;
  }
  if (k === 'KeyL') { historico(); return true; }
  if (k === 'KeyO') { autom(); return true; }
  if (k === 'Escape') { pular(); return true; }
  if (F.opAberta) {
    if (/^(Digit|Numpad)[1-9]$/.test(k)) escolhe(+k.slice(-1) - 1);
    else if (k === 'ArrowUp' || k === 'KeyW') muda(-1); else if (k === 'ArrowDown' || k === 'KeyS') muda(1);
    else if ((k === 'KeyE' || k === 'Space') && performance.now() - F.tOp > 450) { const i = [...F.ops.children].indexOf(document.activeElement); escolhe(Math.max(0, i)); }
    return true;
  }
  if (k === 'KeyE' || k === 'Space' || k === 'Enter') toca(); return true; } });
const muda = d => {
  const L = [...F.ops.children], i = L.indexOf(document.activeElement), b = L[((i < 0 ? 0 : i + d) + L.length) % L.length];
  if (b) { b.focus(); som('passa'); }
};
// Palpite de quem acompanha: o nome aparece na resposta que ele daria. Vale o último
function pintaVotos() {
  if (!F || !F.votos) return; const L = [...F.ops.children]; for (const b of L) { const v = b.querySelector('.fl-votos'); if (v) v.replaceChildren(); }
  for (const n in F.votos) { const [i, cor] = F.votos[n], v = L[i] && L[i].querySelector('.fl-votos'); if (v) { const q = el('i', n); q.style.setProperty('--c', cor); v.append(q); } }
}
T.dialogo = { get aberto() { return !!F; }, historico: HIST, voto(nome, i, cor) { if (!F || !F.votos || !(F.d0.opcoes || [])[i]) return; F.votos[nome] = [i, /^#[0-9a-f]{6}$/i.test(cor) ? cor : '#fff6d8']; pintaVotos(); som('passa'); } };
})();
