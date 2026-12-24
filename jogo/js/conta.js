// Isekai Sandbox — conta: entrar com Google e levar as jornadas para qualquer aparelho. O servidor é nuvem/contas.js. A tela fica em titulo.js.
'use strict';
/* As jornadas continuam salvas no aparelho; a conta guarda uma cópia. O mapa diz, para cada vaga, qual jornada da conta ela é e em que versão as duas estavam iguais:
     só a conta andou  → a vaga recebe a da conta        só o aparelho andou → sobe para a conta
     as duas andaram   → ficam as duas: a daqui vira uma cópia, e a da conta entra na vaga
   Nada é apagado do aparelho por causa da conta. Jornada apagada em outro lugar fica aqui, solta.
   A troca de arquivos só acontece no menu inicial; durante o jogo, a jornada em uso só sobe. */
const Conta = (() => {
  const API = window.SERVIDOR_CONTAS || 'https://contas.isekaisandbox.workers.dev', SITE = window.SITE_CONTAS || (window.IsekaiApp && window.IsekaiApp.site) || 'https://isekaisandbox.netlify.app', CH = 'veu.conta.v1', MP = 'veu.conta.mapa.v1', FILA = 'veu.conta.apagar.v1', CADA = 150000;
  const pode = !window.claude && typeof CompressionStream !== 'undefined' && !!(window.crypto && crypto.subtle) && typeof fetch === 'function', ouvem = new Set();
  let c = pode && store.get(CH) || null, estado = '', recado = '', ult = 0, rodando = null, espera = null, tSobe = 0, sujo = false, relogio = 0;
  const avisa = () => { for (const f of ouvem) try { f(); } catch (e) { console.error('conta', e); } }, poe = (e, r) => { estado = e; if (r !== undefined) recado = r; avisa(); }, noMenu = () => { const G = window.VEU; return !!G && G.state === 'titulo'; };
  const mapas = () => store.get(MP) || {}, mapa = () => mapas()[c.conta] || {}, marca = f => { const M = mapas(), m = M[c.conta] || (M[c.conta] = {}); f(m); store.set(MP, M); };
  const hex = b => Array.from(new Uint8Array(b), v => v.toString(16).padStart(2, '0')).join('');

  async function pede(metodo, caminho, { texto, json, resumo } = {}) {
    const k = c && c.chave, a = new AbortController(), t = setTimeout(() => a.abort(), 30000), h = {}; if (k) h.Authorization = 'Bearer ' + k; if (resumo) h['X-Resumo'] = encodeURIComponent(JSON.stringify(resumo));
    try { const r = await fetch(API + caminho, { method: metodo, headers: h, body: texto ?? (json ? JSON.stringify(json) : undefined), signal: a.signal, cache: 'no-store' }), s = await r.text(); let o = s; if (/json/.test(r.headers.get('content-type') || '')) try { o = JSON.parse(s); } catch (e) { o = {}; }
      if (r.status === 401 && c && c.chave === k) { c = null; store.del(CH); poe('', 'A entrada venceu. Entre de novo com o Google.'); } return { status: r.status, o, seq: +r.headers.get('x-seq') || 0 }; } catch (e) { return { status: 0, o: {} }; } finally { clearTimeout(t); }
  }

  // ---------- subir e baixar uma jornada ----------
  async function sobe(n) {
    const s = Saves.le(n); if (!s || !c) return 'nada'; const m = mapa()[n] || { id: crypto.randomUUID(), seq: 0, q: 0 }; if (m.solto || m.q === s.q) return 'nada'; const p = Reg.titulo.partes(s), t = await Saves.texto(n); if (!t || !c) return 'nada';
    const r = await pede('PUT', `/v1/jornadas/${m.id}?base=${m.seq}&feita=${s.q || 0}`, { texto: t, resumo: { nome: p.nome, nivel: p.nivel, modo: p.modo, onde: p.onde } }); if (!c) return 'fora';
    if (r.status === 200) { marca(M => { M[n] = { id: m.id, seq: r.o.seq, q: s.q }; }); return 'subiu'; } if (r.status === 0) return 'rede'; if (r.status === 409 && r.o.erro === 'apagada') { marca(M => { M[n] = { ...m, solto: 1 }; }); return 'nada'; } return r.status === 409 ? r.o.erro === 'cheia' ? 'cheia' : 'choque' : r.status === 429 ? 'devagar' : r.status === 413 ? 'cheia' : 'rede';
  }
  async function baixa(j, n) {
    const r = await pede('GET', '/v1/jornadas/' + j.id); if (r.status !== 200 || typeof r.o !== 'string') return r.status ? 'ruim' : 'rede'; if (!noMenu()) return 'jogando'; const v = await Saves.recebe(r.o, { em: n, q: j.feita }); if (typeof v !== 'number') return v;
    marca(M => { M[v] = { id: j.id, seq: r.seq || j.seq, q: j.feita }; }); if (v === Saves.id) Reg.titulo.troca(v); return v;
  }

  // ---------- acertar tudo ----------
  function acerta() { if (!c || rodando) return rodando || Promise.resolve(); poe('acertando'); rodando = roda().catch(e => { console.error('conta', e); return 'rede'; }).then(r => { rodando = null; if (!c) return; if (r === 'rede') poe('rede'); else { ult = Date.now(); poe(r === 'cheia' ? 'cheia' : 'certo'); } }); return rodando; }
  async function roda() {
    let fim = 'certo'; const vazio = !Saves.lista().length; for (const id of store.get(FILA) || []) { const r = await pede('DELETE', '/v1/jornadas/' + id); if (r.status === 0) return 'rede'; if (!c) return; store.set(FILA, (store.get(FILA) || []).filter(q => q !== id)); }
    const r = await pede('GET', '/v1/jornadas'); if (r.status !== 200 || !Array.isArray(r.o.jornadas)) return 'rede'; if (r.o.conta && c.conta !== r.o.conta) { c.conta = r.o.conta; store.set(CH, c); }
    for (const j of r.o.jornadas) {
      if (!c) return; const M = mapa(); let n = +Object.keys(M).find(k => M[k].id === j.id) || 0; const s = n && Saves.le(n); if (n && !s) { marca(m => { delete m[n]; }); n = 0; } if (j.fora) { if (n) marca(m => { m[n].solto = 1; }); continue; }
      // a mesma jornada, trazida à mão antes de haver conta: reconhece pela hora em que foi jogada
      if (!n) { const q = Saves.lista().find(x => x.s.q === j.feita && !mapa()[x.id]); if (q) { marca(m => { m[q.id] = { id: j.id, seq: j.seq, q: j.feita }; }); continue; } if (!noMenu()) continue; const v = Saves.livre() ? await baixa(j) : 'cheio'; if (v === 'rede') return 'rede'; if (v === 'cheio' || v === 'espaco') { fim = 'cheia'; recado = v === 'cheio' ? 'Há jornadas na conta que não couberam aqui: as vagas deste aparelho estão ocupadas.' : 'Há jornadas na conta que não couberam no espaço deste aparelho.'; } continue; }
      const m = M[n], andou = s.q !== m.q; if (j.seq <= m.seq || !noMenu() || n === emUso()) continue;
      if (andou) { const k = Saves.copia(n); if (!k) { recado = 'Uma jornada mudou em dois aparelhos, e não há vaga para guardar as duas. Apague ou duplique alguma e tente de novo.'; fim = 'cheia'; continue; } recado = `A jornada de ${Reg.titulo.partes(s).nome} foi jogada em dois aparelhos ao mesmo tempo. Guardei as duas: a deste aparelho ficou marcada como cópia.`; } if (await baixa(j, n) === 'rede') return 'rede';
    }
    for (const { id: n } of Saves.lista()) { if (!c) return; if (deOutro(n)) continue; let q = await sobe(n); if (q === 'devagar') { await new Promise(f => setTimeout(f, 4500)); q = await sobe(n); } if (q === 'rede') return 'rede'; if (q === 'cheia') { fim = 'cheia'; recado = 'A conta está cheia. Apague uma jornada para guardar outra.'; } }
    if (vazio && noMenu()) { const L = Saves.lista()[0]; if (L && !(window.VEU.salvo)) Reg.titulo.troca(L.id); } sujo = false; return fim;
  }
  const emUso = () => { const G = window.VEU; return G && G.state !== 'titulo' ? Saves.id : 0; };
  // a vaga é de uma jornada de outra conta que já entrou neste aparelho: não vai para esta
  const deOutro = n => { const M = mapas(); return !M[c.conta]?.[n] && Object.keys(M).some(k => k !== c.conta && M[k][n]); };

  // ---------- entrar: o jogo mostra um código, a página do site mostra o mesmo ----------
  async function comeca() {
    const b = crypto.getRandomValues(new Uint8Array(32)), segredo = hex(b), pedido = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segredo))); return { segredo, pedido, codigo: codigoDe(pedido), url: `${SITE}/conta/#p=${pedido}` };
  }
  const codigoDe = p => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += L[parseInt(p.slice(i * 4, i * 4 + 4), 16) % L.length]; return s; };
  function abre(p) {
    if (window.IsekaiApp) window.IsekaiApp.abre(p.url); else { const a = document.createElement('a'); a.href = p.url; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }
    cancela(); const e = espera = { ate: Date.now() + 6 * 6e4 }; poe('esperando', ''); (async () => {
      while (espera === e) { await new Promise(f => setTimeout(f, 2200)); if (espera !== e) return; if (Date.now() > e.ate) { espera = null; poe('', 'O tempo para entrar acabou. Tente de novo.'); return; }
        const r = await pede('POST', '/v1/espera', { json: { segredo: p.segredo } }); if (espera !== e) return; if (r.status === 200 && r.o.chave) { espera = null; c = { chave: r.o.chave, nome: String(r.o.nome || '').slice(0, 40), conta: '' }; store.set(CH, c); poe('acertando', ''); acerta(); return; } } })();
  }
  const cancela = () => { if (espera) { espera = null; poe('', ''); } };
  async function sai() { if (!c) return; await pede('POST', '/v1/sai'); c = null; store.del(CH); poe('', 'Você saiu da conta. As jornadas continuam neste aparelho.'); }
  async function some() { const r = await pede('DELETE', '/v1/conta'); if (r.status !== 200) { poe(estado, 'Não consegui falar com o servidor. Tente de novo.'); return; } const M = mapas(); if (c) delete M[c.conta]; store.set(MP, M); c = null; store.del(CH); poe('', 'Conta apagada. As jornadas continuam neste aparelho.'); }

  // ---------- quando ----------
  // durante o jogo: a cada dois minutos e meio, no máximo, e ao esconder a janela
  async function sobeAtual() { if (!c || !c.conta || rodando || !sujo || deOutro(Saves.id)) return; tSobe = Date.now(); sujo = false; const r = await sobe(Saves.id); if (r === 'rede' || r === 'devagar') sujo = true; if (r === 'subiu') { ult = Date.now(); if (estado !== 'cheia') estado = 'certo'; } else if (r === 'cheia') estado = 'cheia'; avisa(); }
  if (pode) {
    Bus.on('gravou', () => { sujo = true; if (!c || noMenu()) return; const f = tSobe + CADA - Date.now(); clearTimeout(relogio); if (f <= 0) sobeAtual(); else relogio = setTimeout(sobeAtual, f); }); Bus.on('titulo', () => { clearTimeout(relogio); setTimeout(acerta, 60); });
    Bus.on('apagou', n => { const M = mapas(); let id = ''; for (const k in M) { if (c && k === c.conta && M[k][n] && !M[k][n].solto) id = M[k][n].id; delete M[k][n]; } store.set(MP, M); if (id) { store.set(FILA, [...(store.get(FILA) || []), id]); if (!rodando) acerta(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) sobeAtual(); else if (c && noMenu() && Date.now() - ult > 60000) acerta(); }); addEventListener('online', () => { if (c && estado === 'rede') acerta(); });
  }
  return { pode, comeca, abre, cancela, sai, some, acerta, codigoDe, ouve(f) { ouvem.add(f); return () => ouvem.delete(f); }, naConta: n => !!(c && c.conta && mapa()[n] && !mapa()[n].solto), atrasada: n => { const s = Saves.le(n), m = c && c.conta && mapa()[n]; return !!(s && m && m.q !== s.q); },
    // ao fechar o programa: dá um tempo curto para a jornada terminar de subir
    async despede() { if (!c) return; await Promise.race([rodando || (sujo ? acerta() : null), new Promise(f => setTimeout(f, 5000))]); },
    get dentro() { return !!c; }, get nome() { return c && c.nome || ''; }, get estado() { return estado; }, get recado() { return recado; }, set recado(v) { recado = v; }, get ult() { return ult; }, get esperando() { return !!espera; }, _: { sobe, roda } };
})();
