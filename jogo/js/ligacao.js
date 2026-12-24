// Isekai Sandbox — salas fora do Claude: até 64 pessoas, ligadas direto no aparelho de quem abriu a sala (WebRTC), sem conta e sem servidor de jogo.
'use strict';
/* FORMA DA SALA
   Estrela: cada visita se liga só no dono. O dono junta as notícias de todos e repassa a cada um o que interessa a ele (a "casa"). Assim cada visita manda e
   recebe pouco, e quem precisa de internet boa é só quem abriu a sala.
   O próprio dono joga por um "posto" igual ao das visitas, ligado na casa por dentro da memória. O mesmo código serve aos dois.
   Como se acham: um servidor público de apresentação (PeerServer) guarda o endereço da sala. A visita chama esse endereço, os dois trocam os dados da ligação e
   dali em diante a conversa é direta.
   Três canais por visita: "u" perde pacotes mas nunca atrasa (posições, criaturas) · "r" entrega tudo em ordem (golpes, blocos, recados) · "g" leva o mundo a quem entra.
   O QUE A CASA REPASSA
   Posições: quem está perto chega umas 15 vezes por segundo, quem está longe uma vez por segundo. Cada visita tem uma cota de envio, que encolhe se a internet não dá conta.
   Criaturas: só as que estão ao alcance da vista. A ficha de cada uma (tipo, nome, vida) segue na primeira vez que ela aparece para a pessoa.
   Recados ('r'): a tabela ROTA diz quais vão a uma pessoa, quais vão só a quem está perto e quais vão a todos.
   Ligacao.rede tem a mesma interface da rede do Claude em juntos.js. */
const Ligacao = (() => {
  const VERSAO = 4, MAX = 64, PRE = 'isekaisandbox4-', SERV = (typeof window !== 'undefined' && window.SERVIDOR_SALAS) || 'wss://0.peerjs.com/peerjs', NAV = typeof navigator === 'undefined' ? 'chrome' : /firefox/i.test(navigator.userAgent) ? 'firefox' : /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ? 'safari' : 'chrome';
  // stun: diz a cada um qual é o seu endereço visto de fora. turn: repassa os dados quando as duas redes recusam a ligação direta (os que a biblioteca PeerJS oferece a quem usa o servidor dela)
  const GELO = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }];
  const pode = () => typeof window !== 'undefined' && !window.claude && typeof RTCPeerConnection !== 'undefined' && typeof WebSocket !== 'undefined';
  const agora = () => performance.now(), hyp = Math.hypot, piso = Math.floor, espera = t => new Promise(r => setTimeout(r, t)), erro = (code, m) => Object.assign(new Error(m || code), { code });
  const LETRAS = 'abcdefghijklmnopqrstuvwxyz0123456789', acaso = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => LETRAS[b % 36]).join('');
  const ESPERA = 25000, MUDO = 100000;                                 // quem caiu tem este tempo para voltar · ligação aberta sem nenhuma notícia

  // ================= números curtos: base 90 =================
  const ALF = (() => { let s = ''; for (let i = 33; s.length < 90; i++) if (i !== 34 && i !== 92) s += String.fromCharCode(i); return s; })(), INV = {}; for (let i = 0; i < 90; i++) INV[ALF[i]] = i;
  const poe = (n, d) => { n = Math.max(0, Math.min(90 ** d - 1, Math.round(n) || 0)); let s = ''; for (let i = 0; i < d; i++) { s = ALF[n % 90] + s; n = piso(n / 90); } return s; };
  const tira = (s, i, d) => { let n = 0; for (let k = 0; k < d; k++) n = n * 90 + (INV[s[i + k]] ?? 0); return n; };
  const RODA = 8100, novoT = (t, u) => u === undefined || (t - u + RODA) % RODA < RODA / 2;                // o relógio de cada um dá a volta: "mais novo" é estar menos de meia volta à frente

  // ================= posição da pessoa: metade rápida em letras, metade lenta em JSON =================
  const M28 = 2 ** 28, DV = Math.PI * 2, giro = a => ((a % DV) + DV) % DV / DV * 8099, LENTOS = [7, 8, 14, 15, 16, 17, 18, 19, 20], TAMP = 32;
  const escreveP = p => poe(p[0], 1) + poe(p[1] * 128 + M28, 5) + poe((p[2] + 64) * 128, 3) + poe(p[3] * 128 + M28, 5) + poe(giro(p[4]), 2) + poe(giro(p[5]), 2) + poe((p[6] + 1.6) / 3.2 * 8099, 2) + poe(p[9] * 8099, 2) + poe(p[10] * 100, 2) + poe((p[11] + 80) * 50, 2)
    + poe((p[12] + 1.5) / 3 * 89, 1) + poe((p[13] + 1.5) / 3 * 89, 1) + poe(giro(p[21]), 2) + poe(giro(p[22]), 2);
  const volta = v => { const a = v / 8099 * DV; return a > Math.PI ? a - DV : a; }, lugarP = s => ({ dim: tira(s, 0, 1), x: (tira(s, 1, 5) - M28) / 128, z: (tira(s, 9, 5) - M28) / 128 });
  function leP(s, l) {
    if (typeof s !== 'string' || s.length !== TAMP || !Array.isArray(l) || l.length !== LENTOS.length) return null; const p = [tira(s, 0, 1), (tira(s, 1, 5) - M28) / 128, tira(s, 6, 3) / 128 - 64, (tira(s, 9, 5) - M28) / 128, volta(tira(s, 14, 2)), volta(tira(s, 16, 2)), tira(s, 18, 2) / 8099 * 3.2 - 1.6, 0, 0, tira(s, 20, 2) / 8099, tira(s, 22, 2) / 100, tira(s, 24, 2) / 50 - 80,
      tira(s, 26, 1) / 89 * 3 - 1.5, tira(s, 27, 1) / 89 * 3 - 1.5, 0, 0, 0, 0, 0, 0, 0, volta(tira(s, 28, 2)), volta(tira(s, 30, 2))]; LENTOS.forEach((k, i) => { p[k] = l[i]; }); if (abs(p[11]) < .03) p[11] = 0; return p;
  }
  const abs = Math.abs, TAMC = 25, M25 = 2 ** 25;                       // criatura: 25 letras, na ordem de minhasCriaturas (juntos.js)
  const lugarC = (s, i) => [tira(s, i, 3), (tira(s, i + 3, 4) - M25) / 16, (tira(s, i + 9, 4) - M25) / 16, (tira(s, i + 21, 1) >> 3 & 3) === 3];
  // entrada no canal u: quem(4) parte(1) relógio(2) tamanho(2) dados. Partes: P posição · S metade lenta · V montaria · E criaturas · C companheiros · B luta · X escoltas · W hora e clima
  const PARTES = 'PSVECBXW', entrada = (c, k, t, s) => c + k + poe(t, 2) + poe(s.length, 2) + s;
  function* entradas(s, i) { while (i + 9 <= s.length) { const n = tira(s, i + 7, 2), f = i + 9 + n; if (f > s.length) return; const k = s[i + 4]; if (PARTES.includes(k)) yield [s.slice(i, i + 4), k, tira(s, i + 5, 2), s.slice(i + 9, f)]; i = f; } }

  // ================= recados: para quem vai cada um =================
  // número: a posição, no recado, de quem deve receber (vazio = todos) · 'perto': quem está à vista · 'dono': só quem abriu a sala
  const ROTA = { V: 1, R: 1, F: 1, D: 1, X: 1, Y: 1, H: 1, h: 1, P: 1, Q: 1, E: 1, U: 1, T: 'perto', S: 'perto', K: 'perto', G: 'perto', A: 'perto', L: 'perto', I: 'perto', O: 'dono' }, SO_DONO = /^[avkib]$/;

  // ================= cano: recados em ordem, que sobrevivem a uma queda da ligação =================
  const TETO = 6e6;
  function Cano() {
    let n = 0, ult = 0, voo = [], fila = [], peso = 0; const o = {
      canal: null, cheio: false, get ult() { return ult; }, get peso() { return peso; }, get fila() { return fila.length; },
      poe(s) { fila.push(s); peso += s.length; if (peso > TETO) o.cheio = true; },
      solta() {                                                         // junta os recados à espera em pacotes de até 14 mil letras
        const c = o.canal; if (!c || c.readyState !== 'open') return; while (fila.length && c.bufferedAmount < 500000) { let t = 0, i = 0; while (i < fila.length && (!i || t + fila[i].length < 14000)) t += fila[i++].length + 1; const q = [++n, '[' + fila.splice(0, i).join(',') + ']']; voo.push(q); try { c.send(q[0] + '|' + q[1]); } catch (e) { return; } }
      },
      recebe(s) { const i = s.indexOf('|'), k = +s.slice(0, i); if (!(k === ult + 1)) return null; let L; try { L = JSON.parse(s.slice(i + 1)); } catch (e) { L = []; } ult = k; return Array.isArray(L) ? L : []; },
      visto(k) { while (voo.length && voo[0][0] <= k) peso -= voo.shift()[1].length - 1; if (peso < 0 || !voo.length && !fila.length) peso = 0; },
      // a ligação voltou: repete tudo o que o outro lado não chegou a ler
      volta(canal, k) { o.canal = canal; o.visto(k); for (const q of voo) try { canal.send(q[0] + '|' + q[1]); } catch (e) { return; } o.solta(); } }; return o;
  }

  // ================= casa: o repasse, no aparelho de quem abriu a sala =================
  // sai(c, texto): entrega no canal u de c, false = não coube · chega(c, [de, recado]) entrega na hora a quem não tem cano (o próprio dono)
  function Casa({ sai, chega, foiEmbora, cota = 26000, teto = 60000, total = 2200000 }) {
    const gente = new Map(), medidas = { u: 0, r: 0 }; let dono = null, vez = 0;
    const nova = (c, lugar, j) => ({ c, lugar, j, cano: null, est: {}, veste: null, fichas: new Map(), sabe: new Map(), env: new Map(), perdi: new Map(), cota, sal: 0, salE: 0, t: agora() });
    function cadeira() { const u = new Set(); for (const a of gente.values()) u.add(a.lugar); for (let i = 0; i < MAX; i++) if (!u.has(i)) return i; return -1; }
    const cola = (de, s) => `["${de}",${s}]`;
    function para(V, de, s) { if (V.cano) { V.cano.poe(cola(de, s)); medidas.r += s.length + 9; } else chega(V.c, de, JSON.parse(s)); }
    function todos(de, s, menos) { for (const V of gente.values()) if (V.c !== menos) para(V, de, s); }
    function entra(j, cano) {
      const i = cadeira(); if (i < 0) return null; const c = LETRAS[piso(i / 36)] + LETRAS[i % 36] + acaso(2), a = nova(c, i, j); a.cano = cano || null; if (!dono) dono = c;
      const L = [...gente.values()].map(q => [q.c, q.j]); todos('', JSON.stringify(['+', c, j]), c); gente.set(c, a); return { a, gente: L };
    }
    // quem chega recebe a aparência de quem já estava
    const apresenta = a => { for (const q of gente.values()) if (q !== a && q.veste) para(a, q.c, q.veste); };
    function tira_(c, por) { const a = gente.get(c); if (!a) return; gente.delete(c); for (const q of gente.values()) { q.sabe.delete(c); q.env.delete(c); q.perdi.delete(c); } todos('', JSON.stringify(['-', c])); if (foiEmbora) foiEmbora(c, por); }

    // ---- notícias (canal u) ----
    function noticia(a, k, t, s) {
      const e = a.est, u = e[k]; a.visto = agora(); if (u && !(k === 'E' && u.t === t) && (!novoT(t, u.t) || u.t === t)) return;
      if (k === 'E') { if (s.length % TAMC) return; const q = u && u.t === t ? u : e.E = { t, L: [], em: agora() }; for (let i = 0; i < s.length && q.L.length < 90; i += TAMC) { const [id, x, z, chefe] = lugarC(s, i); q.L.push({ id, x, z, chefe, s: s.slice(i, i + TAMC) }); const f = a.fichas.get(id); if (f) f.em = q.em; else pedeFicha(a, id); } return; }
      const q = e[k] = { t, s, v: u ? u.s === s ? u.v : u.v + 1 : 1, em: agora() }; if (k === 'P') { if (s.length !== TAMP) { delete e.P; return; } Object.assign(q, lugarP(s)); }
    }
    const pedeFicha = (a, id) => { const t = agora(); if (t - (a.perdi.get(id) || -9999) < 2500) return; a.perdi.set(id, t); if (a.perdi.size > 200) a.perdi.clear(); para(a, '', JSON.stringify(['n', id])); };
    function guardaFicha(a, m, s) {
      const id = m[1] % 729000; if (!(id >= 0)) return; const velha = a.fichas.get(id), t = agora(); a.fichas.set(id, { s, em: t }); if (velha && velha.s !== s || velha && m[3] && m[3].luta) for (const V of gente.values()) { const q = V.sabe.get(a.c); if (q && q.has(id)) para(V, a.c, s); }
      if (a.fichas.size > 700) { const L = [...a.fichas].sort((x, y) => x[1].em - y[1].em).slice(0, 200); for (const [i] of L) { a.fichas.delete(i); for (const V of gente.values()) { const q = V.sabe.get(a.c); if (q) q.delete(i); } } }
    }
    const perto = (a, b, r) => { const p = a.est.P, q = b.est.P; return !!p && !!q && p.dim === q.dim && hyp(p.x - q.x, p.z - q.z) < r; };
    function recado(a, m) {
      if (!Array.isArray(m) || typeof m[0] !== 'string') return; const k = m[0];
      if (k === '=') { if (m[1] && typeof m[1] === 'object') { a.j = m[1]; todos('', JSON.stringify(['+', a.c, a.j]), a.c); } return; } if (k === '>') { const V = gente.get(m[1]); if (V && V !== a) para(V, a.c, JSON.stringify(m[2])); return; }
      const s = JSON.stringify(m); if (s.length > 30000) return; if (k === 'N') return guardaFicha(a, m, s);
      if (k === 'M') { const id = m[1] % 729000; a.fichas.delete(id); for (const V of gente.values()) { const q = V !== a && V.sabe.get(a.c); if (q && q.delete(id)) para(V, a.c, s); } return; }
      const r = Object.prototype.hasOwnProperty.call(ROTA, k) ? ROTA[k] : 0; if (k === 'V' && !m[1]) a.veste = s;
      if (r === 1 && m[1]) { const V = gente.get(m[1]); if (V && V !== a) para(V, a.c, s); } else if (r === 'dono' || k === 'c' && SO_DONO.test(m[1])) { const V = gente.get(dono); if (V && V !== a) para(V, a.c, s); }
      else for (const V of gente.values()) if (V !== a && (r !== 'perto' || perto(a, V, 170))) para(V, a.c, s);
    }

    // ---- repasse das notícias a uma pessoa ----
    const PASSO = 1050, cada = d => d < 28 ? 45 : d < 60 ? 95 : d < 120 ? 190 : d < 280 ? 420 : 1300;
    function reparte(V, t, dt, max) {
      const eu = V.est.P; if (!eu) return; // a cota se divide em duas: pessoas e criaturas. Assim uma multidão de bichos não congela os amigos, nem o contrário
      const mE = max * .4, mP = max - mE; V.sal = Math.min(mP * .3, V.sal + mP * dt); V.salE = Math.min(mE * .4, V.salE + mE * dt); let buf = '', cabe = true; const poeE = s => { if (buf.length + s.length > PASSO) solta(); buf += s; return s.length + 4; }, solta = () => { if (buf) { medidas.u += buf.length; if (!sai(V.c, buf)) cabe = false; } buf = ''; };
      const L = []; for (const A of gente.values()) {
        const P = A.est.P; if (A === V || !P) continue; const d = P.dim === eu.dim ? hyp(P.x - eu.x, P.z - eu.z) : 1e9; let m = V.env.get(A.c); if (!m) V.env.set(A.c, m = { p: -1, tp: -1e9, e: -1, te: -1e9, n: 0, sv: 0, sn: 0, ts: -1e9, v: '', c: -1, b: 0, tb: -1e9, x: 0, tx: -1e9, w: 0, tw: -1e9 });
        const at = (t - m.tp) / cada(d); if (at >= .85 && (P.t !== m.p || t - m.tp > 1200)) L.push([at * (d < 28 ? 3 : d < 60 ? 2 : 1), A, m, d]);
      }
      L.sort((a, b) => b[0] - a[0]);
      for (const [, A, m, d] of L) {
        if (V.sal < 0 && V.cano || !cabe) break; const e = A.est, c = A.c; m.p = e.P.t; m.tp = t; if (e.S && (m.sv !== e.S.v || m.sn < 3 || t - m.ts > (d < 120 ? 1500 : 5000))) { if (m.sv !== e.S.v) m.sn = 0; m.sv = e.S.v; m.sn++; m.ts = t; V.sal -= poeE(entrada(c, 'S', e.S.t, e.S.s)); }
        V.sal -= poeE(entrada(c, 'P', e.P.t, e.P.s)); if (e.V && d < 400) { if (e.V.s !== '0' || m.v !== '0' || m.sn < 3) V.sal -= poeE(entrada(c, 'V', e.V.t, e.V.s)); m.v = e.V.s; } if (e.C && d < 90 && e.C.t !== m.c && t - e.C.em < 1500) { m.c = e.C.t; V.sal -= poeE(entrada(c, 'C', e.C.t, e.C.s)); }
        if (e.B && d < 150 && t - e.B.em < 2500 && (e.B.v !== m.b || t - m.tb > 900)) { m.b = e.B.v; m.tb = t; V.sal -= poeE(entrada(c, 'B', e.B.t, e.B.s)); } if (e.X && t - e.X.em < 2500 && (e.X.t !== m.x && (d < 150 || t - m.tx > 1200))) { m.x = e.X.t; m.tx = t; V.sal -= poeE(entrada(c, 'X', e.X.t, e.X.s)); } if (e.W && t - m.tw > 900) { m.tw = t; V.sal -= poeE(entrada(c, 'W', e.W.t, e.W.s)); }
      }
      // criaturas: quem as tem pode estar longe; o que conta é a distância de cada uma até esta pessoa
      const F = []; for (const A of gente.values()) { const E = A.est.E, m = V.env.get(A.c); if (A !== V && E && m && E.t !== m.e && t - m.te >= 95 && t - E.em < 1200 && A.est.P && A.est.P.dim === eu.dim) F.push([m.te, A, m, E]); }
      F.sort((a, b) => a[0] - b[0]); for (const [, A, m, E] of F) {
        if (V.salE < 0 && V.cano || !cabe) break;
        m.e = E.t; m.te = t; m.n++; let sb = V.sabe.get(A.c), s = ''; for (const q of E.L) {
          const d = hyp(q.x - eu.x, q.z - eu.z); if (d > (q.chefe ? 160 : 100) || !q.chefe && d > 55 && (q.id + m.n) % 3) continue; if (!sb) V.sabe.set(A.c, sb = new Set()); if (!sb.has(q.id)) { const f = A.fichas.get(q.id); if (!f) continue; sb.add(q.id); para(V, A.c, f.s); } s += q.s; if (s.length >= TAMC * 38) { V.salE -= poeE(entrada(A.c, 'E', E.t, s)); s = ''; } }
        if (s) V.salE -= poeE(entrada(A.c, 'E', E.t, s));
      }
      solta(); return cabe;
    }
    let tu = 0;
    function passo(t) {
      const dt = Math.min(.5, (t - (tu || t - 50)) / 1000); tu = t; const n = Math.max(1, gente.size - 1), geral = total / n; vez++;
      for (const V of gente.values()) { const ok = reparte(V, t, dt, Math.min(V.cota, geral)); if (V.cano) { V.cota = ok === false ? Math.max(5000, V.cota * .85) : Math.min(teto, V.cota * 1.004); V.cano.solta(); if (V.cano.cheio) { tira_(V.c, 'lenta'); continue; } } }
    }
    return { gente, entra, apresenta, tira: tira_, noticia, recado, passo, para, medidas, get dono() { return dono; } };
  }

  // ================= posto: o lado de quem joga, dono ou visita =================
  // publica(texto) manda no canal u · diz(recado) manda no canal r
  function Posto(ao, { publica, diz }) {
    const gente = new Map(); let eu = '', t = 0, env = {}, tE = 0, jS = '', dentro = true;
    const pessoa = (c, j, antes) => { let q = gente.get(c); if (!q) { gente.set(c, q = { c, vez: '', j, o: { j }, lt: {}, visto: agora(), antes: !!antes, num: tira2(c) + 1 }); if (ao.chegou) ao.chegou(q); } q.j = j; q.o = { ...q.o, j }; if (ao.estado) ao.estado(q, { j, v: q.o.v }); return q; }, tira2 = c => LETRAS.indexOf(c[0]) * 36 + LETRAS.indexOf(c[1]);
    const JS = { S: 1, V: 1, C: 1, B: 1, X: 1, W: 1 }, NOME = { V: 'v', C: 'c', B: 'b', X: 's', W: 'w' };
    function noticias(s, i = 0) {
      const mex = new Map(); for (const [c, k, tt, d] of entradas(s, i)) {
        const q = gente.get(c); if (!q) continue; const u = q.lt[k]; if (u !== undefined && !(k === 'E' && u === tt) && (u === tt || !novoT(tt, u))) continue; q.lt[k] = tt; q.visto = agora(); let v = d; if (JS[k]) try { v = JSON.parse(d); } catch (e) { continue; }
        if (k === 'E') { ao.estado(q, { j: q.j, v: q.o.v, e: d }); continue; } let o = mex.get(q); if (!o) mex.set(q, o = { j: q.j, v: q.o.v }); if (k === 'S') q.lento = v; else if (k === 'P') q.rapido = d; else o[NOME[k]] = v || null; if (k === 'V') q.o.v = o.v; if (k === 'P' || k === 'S') o.p = 1;
      }
      for (const [q, o] of mex) { if (o.p) { o.p = q.rapido && q.lento ? leP(q.rapido, q.lento) : null; q.o.p = o.p; } ao.estado(q, o); }
    }
    function recado(de, m) {
      if (!Array.isArray(m)) return; if (de) { const q = gente.get(de); if (q && ao.msg) try { ao.msg(q, m); } catch (e) { console.error('recado da sala ' + m[0], e); } return; }
      if (m[0] === '+' && typeof m[1] === 'string' && m[1].length === 4 && m[2] && typeof m[2] === 'object') pessoa(m[1], m[2]); else if (m[0] === '-') { const q = gente.get(m[1]); if (q) { gente.delete(m[1]); if (ao.saiu) ao.saiu(q); } } else if (m[0] === 'n' && ao.ficha) ao.ficha(m[1]);
    }
    const j = cod => { const o = ao.monta(cod); return [o, o.j]; };
    // o que mudou em mim desde a última vez
    function conta(cod, agora_) {
      const [o, jj] = j(cod), s = JSON.stringify(jj); if (s !== jS) { jS = s; if (eu) diz(['=', jj]); } if (!o.p || !dentro) return; t = (t + 1) % RODA; let b = ''; const L = [], poeE = (k, d) => { const e = entrada(eu, k, t, d); if (b.length + e.length > 1050) { L.push(b); b = ''; } b += e; };
      const muda = (k, v, cada, rep = 3) => { const d = v === null || v === undefined ? '0' : JSON.stringify(v), q = env[k] || (env[k] = { d: '0', n: 9, t: -1e9 }); if (d !== q.d) { q.d = d; q.n = 0; } if (q.n < rep || d !== '0' && agora_ - q.t > cada) { q.n++; q.t = agora_; poeE(k, d); } };
      muda('S', LENTOS.map(k => o.p[k]), 900); const p = escreveP(o.p), q = env.P || (env.P = { d: '', t: 0 }); if (p !== q.d || agora_ - q.t > 380) { q.d = p; q.t = agora_; poeE('P', p); } muda('V', o.v, 300); muda('B', o.b, 800); muda('X', o.s, 700, 1);
      if (o.w) { const w = env.W || (env.W = { t: 0, c: null }); if (agora_ - w.t > 950 || w.c !== o.w[2]) { w.t = agora_; w.c = o.w[2]; poeE('W', JSON.stringify(o.w)); } }
      if (agora_ - tE > 95) { tE = agora_; if (o.e) for (let i = 0; i < o.e.length; i += TAMC * 38) poeE('E', o.e.slice(i, i + TAMC * 38)); if (o.c) poeE('C', JSON.stringify(o.c)); } if (b) L.push(b); for (const f of L) publica(f);
    }
    return { gente, noticias, recado, conta, pessoa, set eu(v) { eu = v; jS = ''; }, get eu() { return eu; }, fecha() { dentro = false; gente.clear(); } };
  }

  // ================= servidor de apresentação =================
  // Só repassa mensagens no formato da PeerJS (OFFER, ANSWER, CANDIDATE), entre endereços registrados
  function Porteiro(id, ouve, mudou) {
    const token = acaso(10); let ws = null, fim = false, bate = 0;
    const abre = () => new Promise((ok, ruim) => {
      const s = new WebSocket(`${SERV}?key=peerjs&id=${encodeURIComponent(id)}&token=${token}&version=1.5.4`); let feito = false; const acaba = (f, v) => { if (feito) return; feito = true; clearTimeout(t); f(v); }, t = setTimeout(() => { s.close(); acaba(ruim, erro('upstream_error', 'sem resposta do servidor de salas')); }, 9000);
      s.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (feito) { if (s === ws) ouve(m); return; } if (m.type === 'OPEN') { ws = s; if (mudou) mudou(true); acaba(ok, true); } else if (m.type === 'ID-TAKEN') { s.close(); acaba(ok, false); } else if (m.type === 'ERROR') { s.close(); acaba(ruim, erro('upstream_error', 'servidor de salas: ' + (m.payload && m.payload.msg))); } };
      s.onerror = () => acaba(ruim, erro('upstream_error', 'sem ligação com o servidor de salas')); s.onclose = () => { acaba(ruim, erro('upstream_error', 'servidor de salas fechou')); if (s === ws) { ws = null; if (mudou) mudou(false); if (!fim) volta_(); } };
    });
    // Caiu só a apresentação: quem já está ligado continua jogando. Volta para o mesmo endereço, para novos amigos poderem entrar
    async function volta_() { for (let i = 0; !fim && !ws; i++) { await espera(Math.min(15000, 1500 + i * 1500)); if (fim || ws) return; try { await abre(); } catch (e) { /* tenta de novo */ } } }
    bate = setInterval(() => { if (ws && ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000);
    return { abre, id, diz(dst, type, payload) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, src: id, dst, payload })); }, get aberto() { return !!ws; }, fecha() { fim = true; clearInterval(bate); const s = ws; ws = null; if (s) s.close(); } };
  }

  // ================= fio: a ligação direta entre dois aparelhos =================
  // oferta: quem recebe a chamada (o dono). Sem ela, é quem chama (a visita). ao: { pronto, u, r, g, caiu }
  function Fio(porteiro, longe, oferta, ao) {
    const pc = new RTCPeerConnection({ iceServers: GELO, bundlePolicy: 'max-bundle' }), n = oferta ? oferta.connectionId : 'dc_' + acaso(12); let morto = false, resp = !!oferta, pronta = false, disse = false, tq = 0, meuSdp = null; const guarda = [], chegou = [];
    const canal = (nome, id, o) => { const c = pc.createDataChannel(nome, { negotiated: true, id, ...o }); c.binaryType = 'arraybuffer'; return c; }, r = canal('r', 1, { ordered: true }), u = canal('u', 2, { ordered: false, maxRetransmits: 0 }), g = canal('g', 3, { ordered: true }); g.bufferedAmountLowThreshold = 64000; r.bufferedAmountLowThreshold = 100000;
    const cai = por => { if (morto) return; morto = true; clearTimeout(tq); clearTimeout(lim); try { pc.close(); } catch (e) { /* já fechou */ } ao.caiu(F, por); }, lim = setTimeout(() => { if (r.readyState !== 'open') cai(resp ? 'redes' : 'sem_resposta'); }, 25000);
    r.onopen = () => { clearTimeout(lim); if (!morto) ao.pronto(F); }; r.onmessage = e => { if (!morto && typeof e.data === 'string' && e.data.length < 70000) ao.r(F, e.data); }; u.onmessage = e => { if (!morto && typeof e.data === 'string' && e.data.length < 9000) ao.u(F, e.data); }; g.onmessage = e => { if (!morto && ao.g) ao.g(F, e.data); }; g.onbufferedamountlow = () => { if (!morto && ao.vazou) ao.vazou(F); }; r.onclose = () => cai('fechou');
    pc.onicecandidate = e => { if (morto || !e.candidate || !e.candidate.candidate) return; const c = e.candidate.toJSON(); if (resp && disse) manda(c); else guarda.push(c); }; const manda = c => porteiro.diz(longe, 'CANDIDATE', { candidate: c, type: 'data', connectionId: n });
    pc.onconnectionstatechange = () => { const s = pc.connectionState; clearTimeout(tq); if (s === 'failed' || s === 'closed') cai(r.readyState === 'open' ? 'fechou' : 'redes'); else if (s === 'disconnected') tq = setTimeout(() => cai('sumiu'), 7000); };
    const poeGelo = () => { pronta = true; for (const c of chegou.splice(0)) pc.addIceCandidate(c).catch(() => {}); }, chama = () => porteiro.diz(longe, 'OFFER', { sdp: meuSdp, type: 'data', connectionId: n, label: n, reliable: true, serialization: 'json', browser: NAV }), responde = () => porteiro.diz(longe, 'ANSWER', { sdp: meuSdp, type: 'data', connectionId: n, browser: NAV });
    const F = { n, longe, pc, r, u, g, get vivo() { return !morto; }, fecha: () => cai('fim'), larga() { morto = true; clearTimeout(tq); clearTimeout(lim); try { pc.close(); } catch (e) { /* já fechou */ } },
      ouve(m) { const q = m.payload; if (m.type === 'ANSWER' && !resp && q.sdp) { resp = true; if (ao.respondeu) ao.respondeu(); for (const c of guarda.splice(0)) manda(c); pc.setRemoteDescription(q.sdp).then(poeGelo).catch(() => cai('redes')); } else if (m.type === 'CANDIDATE' && q.candidate) { if (pronta) pc.addIceCandidate(q.candidate).catch(() => {}); else if (chegou.length < 60) chegou.push(q.candidate); } else if (m.type === 'OFFER' && oferta && disse) responde(); } };       // a visita chamou de novo: a minha resposta se perdeu
    (async () => { try {
      if (!oferta) { await pc.setLocalDescription(await pc.createOffer()); if (morto) return; meuSdp = { type: 'offer', sdp: pc.localDescription.sdp }; chama(); disse = true; for (const t of [2500, 6000]) setTimeout(() => { if (!morto && !resp) chama(); }, t); setTimeout(() => { if (!resp) cai('sem_resposta'); }, 11000); }
      else { await pc.setRemoteDescription(oferta.sdp); poeGelo(); await pc.setLocalDescription(await pc.createAnswer()); if (morto) return; meuSdp = { type: 'answer', sdp: pc.localDescription.sdp }; responde(); disse = true; for (const c of guarda.splice(0)) manda(c); }
    } catch (e) { console.warn('ligação', e); cai('redes'); } })(); return F;
  }

  // ================= rede: o que juntos.js usa =================
  const rede = (() => {
    const ao = {}; let porteiro = null, casa = null, posto = null, cod = '', tmr = 0, tPasso = 0, geral = 0, achou = 0, bloqueou = 0, envios = 0, lig = true;
    let fio = null, cano = null, chave = '', tCaiu = 0, chegando = null, so = null;                                     // lado da visita: um fio só, até o dono
    const visitas = new Map(), fios = new Map(), NUNCA = new Map();                                                    // lado do dono: c → { fio, chave, g: cargas à espera } · connectionId → { fio, c }
    const passo = () => { if (!posto) return; const t = agora(), parei = t - tPasso > 3000; tPasso = t; posto.conta(cod, t); if (casa) {
      // se foi este aparelho que ficou parado, as notícias dos outros estão na fila: ninguém sumiu
      if (parei) { for (const a of casa.gente.values()) a.visto = t; for (const v of visitas.values()) if (v.caiu) v.caiu = t; }
      for (const [c, v] of visitas) { const a = casa.gente.get(c); if (!v.fio && t - v.caiu > ESPERA || a && a.visto && t - a.visto > MUDO) casa.tira(c, 'sumiu'); } casa.passo(t); bombeia(); } else if (cano) { cano.solta(); } };
    const talvez = () => { if (agora() - tPasso > 70) passo(); };            // página em segundo plano: o relógio do navegador quase para, mas as mensagens que chegam continuam acordando o jogo

    // ---- dono ----
    function criaCasa() {
      casa = Casa({ sai: (c, s) => { if (posto && c === posto.eu) { posto.noticias(s); return true; } const v = visitas.get(c), u = v && v.fio && v.fio.u; if (!u || u.readyState !== 'open') return true; if (u.bufferedAmount > 30000) return false; try { u.send(poe(v.cano.ult % 65000000, 4) + s); envios++; } catch (e) { return false; } return true; },
        chega: (c, de, m) => { if (posto) posto.recado(de, m); }, foiEmbora: (c, por) => { const v = visitas.get(c); if (!v) return; visitas.delete(c); if (v.fio) { if (por !== 'saiu') try { v.fio.r.send('!' + JSON.stringify({ q: 'fora', por })); } catch (e) { /* já caiu */ } const f = v.fio; v.fio = null; setTimeout(() => f.fecha(), 150); } } });
    }
    const AO_DONO = {
      pronto() {}, caiu(F) { const q = fios.get(F.n); fios.delete(F.n); const v = q && visitas.get(q.c); if (v && v.fio === F) { v.fio = null; v.cano.canal = null; v.caiu = agora(); if (v.g[0]) v.g[0].i = -1; } }, vazou() { bombeia(); },
      u(F, s) { const q = fios.get(F.n), a = q && q.c && casa && casa.gente.get(q.c); if (!a) return; visitas.get(q.c).cano.visto(tira(s, 0, 4)); for (const [, k, t, d] of entradas(s, 4)) casa.noticia(a, k, t, d); talvez(); },
      r(F, s) {
        const q = fios.get(F.n); if (!q || !casa) return; if (s[0] !== '!') { const v = q.c && visitas.get(q.c), a = v && casa.gente.get(q.c), L = a && v.cano.recebe(s); if (!L) return; a.visto = agora(); for (const m of L) casa.recado(a, m); for (const w of visitas.values()) w.cano.solta(); talvez(); return; }
        let m; try { m = JSON.parse(s.slice(1)); } catch (e) { return; } if (m.q === 'tchau') { if (q.c) casa.tira(q.c, 'saiu'); return; } if (m.q !== 'oi' || q.c) return; const nao = p => { try { F.r.send('!' + JSON.stringify({ q: 'nao', p })); } catch (e) { /* já caiu */ } setTimeout(() => F.fecha(), 400); };
        if (m.v !== VERSAO) return nao('versao'); if (typeof m.chave !== 'string' || !/^[a-z0-9]{20}$/.test(m.chave) || !m.j || typeof m.j !== 'object' || JSON.stringify(m.j).length > 600) return nao('versao');
        for (const [c, v] of visitas) if (v.chave === m.chave) { if (v.fio) { fios.delete(v.fio.n); v.fio.larga(); } v.fio = F; q.c = c; F.r.send('!' + JSON.stringify({ q: 'ola', c, ult: v.cano.ult, volta: 1 })); v.cano.volta(F.r, m.ult | 0); if (v.g[0]) v.g[0].i = -1; bombeia(); return; }
        if (m.ult) return nao('sumiu'); const cn = Cano(), e = casa.entra(m.j, cn); if (!e) return nao('cheia'); q.c = e.a.c; visitas.set(q.c, { fio: F, chave: m.chave, cano: cn, g: [], caiu: 0 }); e.a.visto = agora(); F.r.send('!' + JSON.stringify({ q: 'ola', c: q.c, ult: 0, gente: e.gente })); cn.canal = F.r; casa.apresenta(e.a); cn.solta();
      } };
    // o mundo vai em pedaços, só quando o canal esvazia, para não atrasar o jogo de ninguém
    let sobra = 0, tBomba = 0;
    function bombeia() {
      const t = agora(); sobra = Math.min(700000, sobra + (t - tBomba) * 2500); tBomba = t;
      for (const v of visitas.values()) { const q = v.g[0], c = v.fio && v.fio.g; if (!q || !c || c.readyState !== 'open') continue; try { if (q.i < 0) { c.send(JSON.stringify(q.cab)); q.i = 0; } while (q.i < q.b.length && c.bufferedAmount < 200000 && sobra > 0) { c.send(q.b.subarray(q.i, q.i += 15000)); sobra -= 15000; } if (q.i >= q.b.length && !c.bufferedAmount) v.g.shift(); } catch (e) { /* o canal fechou: recomeça quando voltar */ } }
    }
    async function grande(para, tipo, obj) {
      const v = visitas.get(para); if (!v) return; let b = new TextEncoder().encode(typeof obj === 'string' ? obj : JSON.stringify(obj)), z = 0; if (typeof CompressionStream !== 'undefined') try { b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); z = 1; } catch (e) { z = 0; }
      v.g.push({ cab: { tipo, n: b.length, z }, b, i: -1 }); bombeia();
    }
    async function abreCasa(c, g) {
      criaCasa(); porteiro = Porteiro(PRE + c, m => {
        const q = m.payload, de = m.src; if (!q || typeof q.connectionId !== 'string' || typeof de !== 'string' || !de.startsWith(PRE + c + '-')) return; const f = fios.get(q.connectionId); if (f) { if (f.fio.longe === de) f.fio.ouve(m); return; }
        if (m.type !== 'OFFER' || !q.sdp || fios.size > MAX + 20) return; achou = agora(); const o = { fio: null, c: '' }; fios.set(q.connectionId, o); o.fio = Fio(porteiro, de, q, AO_DONO); }, v => { lig = v; });
      const ok = await porteiro.abre(); if (g !== geral) return false; if (!ok) throw erro('ocupado', 'código em uso'); posto = Posto(ao, { publica: s => { for (const [, k, t, d] of entradas(s, 0)) casa.noticia(casa.gente.get(posto.eu), k, t, d); }, diz: m => casa.recado(casa.gente.get(posto.eu), m) });
      cod = c; const e = casa.entra(ao.monta(c).j, null); posto.eu = e.a.c; return true;
    }

    // ---- visita ----
    const AO_VISITA = {
      respondeu() { achou = agora(); }, pronto(F) { F.r.send('!' + JSON.stringify({ q: 'oi', v: VERSAO, chave, ult: cano.ult, j: ao.monta(cod).j })); }, caiu(F, por) { if (F !== fio) return; fio = null; cano.canal = null; if (por === 'redes') bloqueou = agora(); if (espera_) { const f = espera_; espera_ = null; f.ruim(erro(por === 'redes' ? 'bloqueado' : 'sem_sala')); } else if (posto) { if (!tCaiu) { tCaiu = agora(); if (ao.ligacao) ao.ligacao(false); } religa(geral); } },
      u(F, s) { if (!posto || F !== fio) return; cano.visto(tira(s, 0, 4)); posto.noticias(s, 4); talvez(); },
      r(F, s) {
        if (F !== fio) return; if (s[0] !== '!') { const L = posto && cano.recebe(s); if (L) for (const q of L) { if (!posto) return; if (Array.isArray(q)) posto.recado(q[0], q[1]); } return; } let m; try { m = JSON.parse(s.slice(1)); } catch (e) { return; }
        if (m.q === 'ola') { cano.volta(F.r, m.ult | 0); if (m.volta) { tCaiu = 0; if (ao.ligacao) ao.ligacao(true); return; } if (typeof m.c !== 'string' || m.c.length !== 4) return; posto.eu = m.c; for (const q of Array.isArray(m.gente) ? m.gente : []) if (Array.isArray(q) && typeof q[0] === 'string' && q[0].length === 4 && q[1]) posto.pessoa(q[0], q[1], true); if (porteiro) { porteiro.fecha(); porteiro = null; } if (espera_) { const f = espera_; espera_ = null; f.ok(true); } }
        else if (m.q === 'nao') { const f = espera_; espera_ = null; fio = null; if (f) f.ruim(erro(m.p === 'cheia' ? 'limit_reached' : m.p === 'versao' ? 'versao' : 'sem_sala')); else perdeu('A ligação com a sala caiu.'); } else if (m.q === 'fora') perdeu(m.por === 'lenta' ? 'A sua internet não acompanhou a sala, e a ligação caiu.' : 'A ligação com a sala caiu.'); else if (m.q === 'fim') perdeu('Quem abriu a sala saiu. Você voltou para o seu mundo.');
      },
      g(F, d) {
        if (F !== fio || !posto) return; if (typeof d === 'string') { try { const m = JSON.parse(d); chegando = m.n > 0 && m.n < 3e8 ? { ...m, L: [], f: 0 } : null; } catch (e) { chegando = null; } return; } const c = chegando; if (!c) return; c.L.push(new Uint8Array(d)); c.f += d.byteLength; const q = [...posto.gente.values()].find(p => p.j && p.j.h); if (!q) return; if (ao.carga) ao.carga(q, c.tipo, Math.min(1, c.f / c.n)); if (c.f < c.n) return; chegando = null;
        (async () => { try { let b = new Blob(c.L); if (c.z) b = b.stream().pipeThrough(new DecompressionStream('deflate-raw')); const o = JSON.parse(await new Response(b).text()); if (posto) ao.grande(q, c.tipo, o); } catch (e) { console.error('carga da sala', e); if (posto) ao.grande(q, c.tipo, null); } })();
      } };
    let espera_ = null; const perdeu = m => { rede.sai(); if (ao.caiu) ao.caiu(m); };
    async function chama(g) { if (!porteiro) { const p = Porteiro(PRE + cod + '-' + acaso(10), m => { const q = m.payload; if (m.src === PRE + cod && fio && q && q.connectionId === fio.n) fio.ouve(m); }, null); porteiro = p; try { await p.abre(); } catch (e) { if (porteiro === p) porteiro = null; p.fecha(); throw e; } if (g !== geral) { p.fecha(); return; } } fio = Fio(porteiro, PRE + cod, null, AO_VISITA); }
    async function religa(g) { if (religa.on) return; religa.on = true; try { for (let i = 0; g === geral && posto && tCaiu; i++) { if (agora() - tCaiu > ESPERA) { perdeu('A ligação com a sala caiu. Você voltou para o seu mundo.'); return; } if (!fio) try { await chama(g); } catch (e) { /* tenta de novo */ } await espera(1200); } } finally { religa.on = false; } }

    const rede = {
      ao, get gente() { return posto ? posto.gente : NUNCA; }, liga: async () => rede, salas: () => [], fora: () => 0, anuncia() {}, lado: false, direto: true, espelho: false, ramal: true, motivo: '', pronto: true, vez: '', max: MAX, VERSAO,
      get achou() { return achou; }, get bloqueou() { return bloqueou; }, get ligado() { return lig; }, get eu() { return posto ? posto.eu : ''; }, get dentro() { return !!posto; }, get envios() { return envios; }, get caido() { return !!tCaiu; },
      get fila() { if (cano) return cano.canal && cano.canal.bufferedAmount > 150000 || cano.fila > 60 ? 99 : 0; return 0; }, num: c => { const q = c === rede.eu ? 0 : rede.gente.get(c); return c === rede.eu ? LETRAS.indexOf(c[0]) * 36 + LETRAS.indexOf(c[1]) + 1 : q ? q.num : 0; }, deNum(n) { if (!n) return ''; if (rede.eu && rede.num(rede.eu) === n) return rede.eu; for (const q of rede.gente.values()) if (q.num === n) return q.c; return ''; },
      // dono: abre a casa neste código. Visita: chama a casa. Erros: ocupado · sem_sala · bloqueado · limit_reached · versao · upstream_error
      async entra(c, dono) {
        rede.sai(); const g = ++geral; achou = bloqueou = 0; cod = c; sobra = 0; tBomba = agora(); if (dono) { try { if (!await abreCasa(c, g)) return false; } catch (e) { rede.sai(); throw e; } }
        else {
          cano = Cano(); chave = acaso(20); posto = Posto(ao, { publica: s => { const u = fio && fio.u; if (!u || u.readyState !== 'open' || u.bufferedAmount > 30000) return; try { u.send(poe(cano.ult % 65000000, 4) + s); envios++; } catch (e) { /* caiu */ } }, diz: m => cano.poe(JSON.stringify(m)) });
          try { await new Promise((ok, ruim) => { espera_ = { ok, ruim }; chama(g).catch(e => { if (espera_) { espera_ = null; ruim(e); } }); }); } catch (e) { if (g === geral) rede.sai(); throw e; } if (g !== geral) return false;
        } tmr = setInterval(passo, 50); return true;
      },
      sai() {
        geral++; clearInterval(tmr); const f = fio, F = [...fios.values()].map(q => q.fio), p = porteiro; fio = null; if (cano) cano.solta(); if (f) { try { f.r.send('!{"q":"tchau"}'); } catch (e) { /* já caiu */ } } if (casa) for (const v of visitas.values()) { v.cano.solta(); if (v.fio) try { v.fio.r.send('!{"q":"fim"}'); } catch (e) { /* já caiu */ } }
        if (espera_) { const q = espera_; espera_ = null; q.ok(false); } if (posto) posto.fecha(); posto = casa = cano = porteiro = chegando = null; tCaiu = 0; visitas.clear(); fios.clear(); lig = true; setTimeout(() => { if (f) f.larga(); for (const q of F) if (q) q.larga(); if (p) p.fecha(); }, 200);
      },
      manda(m) { if (!posto) return; const q = so ? ['>', so, m] : m; if (casa) casa.recado(casa.gente.get(posto.eu), q); else if (cano) cano.poe(JSON.stringify(q)); },
      // tudo o que for mandado dentro de f vai só para esta pessoa
      paraSo(c, f) { so = c; try { f(); } finally { so = null; } }, grande, passo() { passo(); if (casa) for (const v of visitas.values()) v.cano.solta(); },
      get medidas() { return casa ? { ...casa.medidas, gente: casa.gente.size, cotas: [...casa.gente.values()].map(a => Math.round(a.cota)) } : null; }, _: { get casa() { return casa; }, get fio() { return fio; }, visitas, derruba() { if (fio) fio.fecha(); } }
    };
    if (typeof addEventListener === 'function') addEventListener('pagehide', () => { if (fio) try { fio.r.send('!{"q":"tchau"}'); } catch (e) { /* já caiu */ } for (const v of visitas.values()) if (v.fio) try { v.fio.r.send('!{"q":"fim"}'); } catch (e) { /* já caiu */ } }); return rede;
  })();
  return { pode, rede, poe, tira, MAX, VERSAO, _: { Casa, Posto, Cano, escreveP, leP, entradas, entrada } };
})();
