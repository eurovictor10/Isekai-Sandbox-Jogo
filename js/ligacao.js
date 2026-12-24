// Isekai Sandbox — salas fora do Claude: cada computador se liga direto nos outros (WebRTC), sem conta e sem servidor de jogo.
'use strict';
/* Ligacao.api() devolve a mesma interface da sala do Claude (join, presence, peers, onPeers, connected...), e juntos.js usa uma ou outra sem saber qual é.
   Como dois computadores se acham: um servidor público de apresentação (PeerServer) guarda até VAGAS endereços por código de sala. Quem chega pega a primeira vaga livre,
   bate na porta das outras e, com quem responde, troca os dados da ligação. Dali em diante a conversa é direta, e o servidor só serve para quem ainda vai chegar.
   Dois canais por par: "u" perde pacotes mas nunca atrasa (posição, golpes; o jogo repete o que faltou) e "r" entrega tudo em ordem (cargas grandes). */
const Ligacao = (() => {
  const SERV = (typeof window !== 'undefined' && window.SERVIDOR_SALAS) || 'wss://0.peerjs.com/peerjs', PRE = 'isekaisandbox-', VAGAS = 8, NAV = typeof navigator === 'undefined' ? 'chrome' : /firefox/i.test(navigator.userAgent) ? 'firefox' : /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ? 'safari' : 'chrome';   // duas vagas a mais que o limite do jogo: quem fechou de repente ocupa a dele por um minuto
  // stun: diz a cada um qual é o seu endereço visto de fora. turn: repassa os dados quando as duas redes recusam a ligação direta (os que a biblioteca PeerJS oferece a quem usa o servidor dela)
  const GELO = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }];
  const pode = () => typeof window !== 'undefined' && !window.claude && typeof RTCPeerConnection !== 'undefined' && typeof WebSocket !== 'undefined';
  const acaso = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''), espera = t => new Promise(r => setTimeout(r, t)), erro = (code, m) => Object.assign(new Error(m || code), { code });
  let unica = null;

  function cria() {
    const eu = acaso(16), salas = new Map(), ouvLig = new Set(); let lig = false;
    const avisaLig = () => { const c = api.connected(); if (c !== lig) { lig = c; for (const h of ouvLig) h(c); } };
    // a parte comum a qualquer sala: quem está nela e o que cada um publicou
    function base(nome) {
      let meu = {}, snap = null, sujo = false, ouv = new Set(); const pares = new Map();                  // pares: vaga → { pc, u, r, peer, o, s, ... }
      const lista = () => snap || (snap = [{ peer: eu, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: meu, updatedAt: Date.now() }, ...[...pares.values()].filter(p => p.o).map(p => p.o)]);
      const muda = () => { snap = null; if (sujo) return; sujo = true; const f = () => { if (!sujo) return; sujo = false; const c = { peers: lista(), joined: [], left: [], updated: [] }; for (const h of [...ouv]) h(c); }; setTimeout(f, 8); };
      return { nome, pares, lista, muda, get meu() { return meu; }, junta(p) { const o = { ...meu, ...p }; for (const k in o) if (o[k] === null) delete o[k]; meu = o; muda(); },
        onPeers(h) { ouv.add(h); setTimeout(() => { if (ouv.has(h)) h({ peers: lista(), joined: [], left: [], updated: [] }); }); return () => ouv.delete(h); }, larga() { ouv.clear(); } };
    }

    function sala(nome) {
      const B = base(nome), id = v => PRE + nome + '-' + v, token = acaso(10); let ws = null, vaga = -1, fechada = false, bate = 0, seq = 0, tEnvio = 0, marcado = false; const foram = new Set();          // foram: quem avisou que saiu
      const diz = (para, type, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, src: id(vaga), dst: id(para), payload })); }, vagaDe = s => { const m = typeof s === 'string' && s.startsWith(PRE + nome + '-') ? +s.slice(id('').length) : -1; return m >= 0 && m < VAGAS && m !== vaga ? m : -1; };

      // ---- servidor de apresentação ----
      function abre(v) {
        return new Promise((ok, ruim) => {
          const s = new WebSocket(`${SERV}?key=peerjs&id=${encodeURIComponent(id(v))}&token=${token}&version=1.5.4`); let feito = false; const t = setTimeout(() => { if (!feito) { feito = true; s.close(); ruim(erro('upstream_error', 'sem resposta do servidor de salas')); } }, 9000);
          s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!feito) { if (m.type === 'OPEN') { feito = true; clearTimeout(t); ws = s; vaga = v; avisaLig(); ok(true); } else if (m.type === 'ID-TAKEN') { feito = true; clearTimeout(t); s.close(); ok(false); } else if (m.type === 'ERROR') { feito = true; clearTimeout(t); s.close(); ruim(erro('upstream_error', 'servidor de salas: ' + (m.payload && m.payload.msg))); } return; } if (s === ws) ouve(m); };
          s.onerror = () => { if (!feito) { feito = true; clearTimeout(t); ruim(erro('upstream_error', 'sem ligação com o servidor de salas')); } };
          s.onclose = () => { if (!feito) { feito = true; clearTimeout(t); ruim(erro('upstream_error', 'servidor de salas fechou')); } else if (s === ws) { ws = null; avisaLig(); if (!fechada) volta(); } };
        });
      }
      // Caiu só a apresentação: quem já está ligado continua jogando. Volta para a mesma vaga, ou para outra se alguém a pegou, para novos amigos poderem entrar
      async function volta() { for (let i = 0; !fechada && !ws; i++) { await espera(Math.min(15000, 1500 + i * 1500)); if (fechada || ws) return; try { if (await abre(vaga)) break; if (i > 0) for (let v = 0; v < VAGAS && !ws && !fechada; v++) if (v !== vaga && !B.pares.has(v) && await abre(v)) break; } catch (e) { /* tenta de novo */ } } if (ws) chama(); }
      const chama = () => { for (let v = 0; v < VAGAS; v++) if (v !== vaga && !B.pares.has(v)) liga(v); };
      // O servidor só repassa mensagens no formato da PeerJS (OFFER, ANSWER, CANDIDATE) e responde EXPIRE quando a vaga está vazia
      function ouve(m) {
        const v = vagaDe(m.src), q = m.payload; if (v < 0 || fechada) return; const p = B.pares.get(v); if (m.type === 'EXPIRE') { if (p && p.meu && !p.resp) solta(v); return; } if (!q || typeof q.connectionId !== 'string') return;
        if (m.type === 'OFFER') { if (!q.sdp) return; api.achou = Date.now(); if (p && p.meu && !p.o && !p.resp && vaga < v) { setTimeout(() => { if (B.pares.get(v) === p && !p.resp) { solta(v); if (!fechada) liga(v, q); } }, 1100); return; } if (p) solta(v); liga(v, q); }          // os dois chamaram ao mesmo tempo: vale a chamada de quem tem a vaga menor. A outra espera um segundo, porque a minha pode ter se perdido por sair antes de a pessoa entrar
        else if (!p || p.n !== q.connectionId) return;
        else if (m.type === 'ANSWER') { if (!p.meu || p.resp || !q.sdp) return; p.resp = true; api.achou = Date.now(); for (const c of p.guarda.splice(0)) gelo(v, p, c); p.pc.setRemoteDescription(q.sdp).then(() => { p.pronta = true; for (const c of p.gelo.splice(0)) p.pc.addIceCandidate(c).catch(() => {}); }).catch(() => { if (B.pares.get(v) === p) solta(v); }); }
        else if (m.type === 'CANDIDATE' && q.candidate) { if (p.pronta) p.pc.addIceCandidate(q.candidate).catch(() => {}); else p.gelo.push(q.candidate); }
      }

      // ---- ligação direta com uma pessoa ----
      const gelo = (v, p, c) => diz(v, 'CANDIDATE', { candidate: c, type: 'data', connectionId: p.n });
      async function liga(v, oferta) {
        const meu = !oferta, pc = new RTCPeerConnection({ iceServers: GELO, bundlePolicy: 'max-bundle' }), p = { pc, meu, n: meu ? 'dc_' + acaso(10) : oferta.connectionId, resp: !meu, pronta: false, guarda: [], gelo: [], o: null, s: 0 }; B.pares.set(v, p);
        p.r = pc.createDataChannel('r', { negotiated: true, id: 1, ordered: true }); p.u = pc.createDataChannel('u', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 }); const eMeu = () => B.pares.get(v) === p;
        for (const c of [p.r, p.u]) { c.bufferedAmountLowThreshold = 9000; c.onbufferedamountlow = () => { if (p.deve && eMeu()) manda(p, JSON.stringify({ s: ++seq, p: B.meu })); }; }
        p.r.onopen = () => { if (eMeu()) p.r.send(JSON.stringify({ eu, s: ++seq, p: B.meu })); }; const chega = e => { if (eMeu()) recebe(v, p, e.data); }; p.r.onmessage = p.u.onmessage = chega; p.r.onclose = () => { if (eMeu()) cai(v, p); };
        pc.onicecandidate = e => { if (e.candidate && e.candidate.candidate && eMeu()) { const c = e.candidate.toJSON(); if (p.resp && p.disse) gelo(v, p, c); else p.guarda.push(c); } };
        pc.onconnectionstatechange = () => { const s = pc.connectionState; clearTimeout(p.tq); if (s === 'failed' || s === 'closed') cai(v, p); else if (s === 'disconnected') p.tq = setTimeout(() => cai(v, p), 7000); };
        p.lim = setTimeout(() => { if (eMeu() && !p.o) { if (p.resp) api.bloqueou = Date.now(); solta(v); } }, 25000); setTimeout(() => { if (eMeu() && !p.resp) solta(v); }, 9000);
        try {
          if (meu) { await pc.setLocalDescription(await pc.createOffer()); if (!eMeu()) return; diz(v, 'OFFER', { sdp: { type: 'offer', sdp: pc.localDescription.sdp }, type: 'data', connectionId: p.n, label: p.n, reliable: true, serialization: 'json', browser: NAV }); p.disse = true; }
          else { await pc.setRemoteDescription(oferta.sdp); p.pronta = true; for (const c of p.gelo.splice(0)) pc.addIceCandidate(c).catch(() => {}); await pc.setLocalDescription(await pc.createAnswer()); if (!eMeu()) return; diz(v, 'ANSWER', { sdp: { type: 'answer', sdp: pc.localDescription.sdp }, type: 'data', connectionId: p.n, browser: NAV }); p.disse = true; for (const c of p.guarda.splice(0)) gelo(v, p, c); }
        } catch (e) { console.warn('ligação', e); if (eMeu()) solta(v); }
      }
      function solta(v) { const p = B.pares.get(v); if (!p) return; B.pares.delete(v); clearTimeout(p.tq); clearTimeout(p.lim); try { p.pc.close(); } catch (e) { /* já fechou */ } B.muda(); avisaLig(); }
      // caiu no meio do jogo: tenta de novo com quem ainda estiver lá
      function cai(v, p) { if (B.pares.get(v) !== p) return; if (!p.o && p.resp) api.bloqueou = Date.now(); solta(v); if (!fechada) for (const t of [600 + vaga * 250, 5000 + vaga * 400]) setTimeout(() => { if (!fechada && ws && !B.pares.has(v)) liga(v); }, t); }
      function recebe(v, p, txt) {
        let m; if (typeof txt !== 'string' || txt.length > 60000) return; try { m = JSON.parse(txt); } catch (e) { return; } if (!m || typeof m !== 'object') return; if (m.x) { if (p.peer) foram.add(p.peer); solta(v); return; } if (!p.peer && typeof m.eu === 'string' && /^[a-z0-9]{16}$/.test(m.eu) && m.eu !== eu && ![...B.pares.values()].some(q => q.peer === m.eu && q.o)) p.peer = m.eu; if (!p.peer || !(m.s > p.s) || !m.p || typeof m.p !== 'object') return;
        const novo = !p.o; p.s = m.s; clearTimeout(p.lim); p.o = { peer: p.peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: m.p, updatedAt: Date.now() }; B.muda(); if (novo) avisaLig();
      }
      // Cada envio leva o estado inteiro; numa internet lenta, pula os que não couberem e manda o mais novo quando a fila baixar, para nada chegar atrasado
      function manda(p, t) { const c = t.length < 1150 && p.u.readyState === 'open' ? p.u : p.r; if (c.readyState !== 'open') return; if (c.bufferedAmount > 40000) { p.deve = true; return; } p.deve = false; try { c.send(t); } catch (e) { /* fechando */ } }
      function envia() {
        if (marcado || fechada) return; marcado = true; setTimeout(() => { marcado = false; if (fechada) return; tEnvio = performance.now(); const t = JSON.stringify({ s: ++seq, p: B.meu });
          for (const p of B.pares.values()) manda(p, t); }, Math.max(0, 30 - (performance.now() - tEnvio)));
      }
      const S = { name: nome, peers: B.lista, onPeers: B.onPeers, connected: () => !!ws || [...B.pares.values()].some(p => p.o), onConnection: h => { setTimeout(() => h(S.connected())); return () => {}; }, on: () => () => {}, emit: async () => {},
        async presence(p) { if (fechada) throw erro('invalid_argument', 'fora da sala'); B.junta(p); envia(); },
        async leave() { if (fechada) return; fechada = true; if (salas.get(nome) === S) salas.delete(nome); clearInterval(bate); for (const p of B.pares.values()) try { p.r.send('{"x":1}'); } catch (e) { /* já caiu */ } await espera(120); for (const v of [...B.pares.keys()]) solta(v); const s = ws; ws = null; if (s) s.close(); B.larga(); avisaLig(); },
        async _entra() { api.achou = api.bloqueou = 0; let ok = false; for (let v = 0; v < VAGAS && !ok; v++) ok = await abre(v); if (!ok) throw erro('limit_reached', 'sala cheia'); bate = setInterval(() => { if (ws && ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000); chama(); for (const t of [10500 + Math.random() * 2500, 24000 + Math.random() * 4000]) setTimeout(() => { if (!fechada && ws) chama(); }, t); return S; },
        saiu: c => { for (const q of foram) if (q.startsWith(c)) return true; return false; }, _pares: B.pares, get _vaga() { return vaga; } };
      return S;
    }

    const lobby = base('');
    const api = { direto: true, limite: 15000, achou: 0, bloqueou: 0, peers: lobby.lista, onPeers: lobby.onPeers, presence: async p => lobby.junta(p), on: () => () => {}, emit: async () => {},
      connected: () => !salas.size || [...salas.values()].some(s => s.connected()), onConnection: h => { ouvLig.add(h); setTimeout(() => h(api.connected())); return () => ouvLig.delete(h); },
      async join(n) { if (salas.has(n)) return salas.get(n); const s = sala(n); salas.set(n, s); try { await s._entra(); } catch (e) { salas.delete(n); throw e; } return s; }, _salas: salas };
    addEventListener('pagehide', () => { for (const s of salas.values()) for (const p of s._pares.values()) try { p.r.send('{"x":1}'); } catch (e) { /* já caiu */ } });
    return api;
  }
  return { pode, api: () => unica || (unica = cria()) };
})();
