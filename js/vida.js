// Isekai Sandbox — vida do mundo: rotina do povo, sono, viajantes e carroças na estrada, e os acontecimentos que surpreendem no caminho.
'use strict';
/* Vida.evento            acontecimento em curso ou null: { tipo, nome, texto, x, y, z, dur, fim (G.t), feito, de } · Vida.inicia(tipo, { x, z })
                         começa um agora · Vida.encerra(êxito)
   Vida.dorme(x, y, z)    deita o jogador nessa cama: passa a noite (ou o dia), cura tudo e marca o ponto de volta · Vida.dormindo
   Vida.lanternas(x, y, z, raio, n, segundos)   solta lanternas de papel no céu · Vida.pode() → false durante chefe, conversa, cena ou briga
   Bus 'evento-mundo' { tipo, x, z, nome, texto, dur, fim } no começo · 'evento-mundo' { tipo, acabou: true, exito } e 'evento-fim' { tipo, exito } no fim ·
                            'dormiu'(dia)
   O povo é criado por js/historia/npcs.js. Aqui cada um ganha e.rotina = 1 e um dia: posto, passeio, banco, conversa, fuga,
                            cama. e.semRotina = 1 deixa a pessoa em paz. */
const Vida = (() => {
  let G = null, W = null, hora = 0, noite = false, chove = 0, quietoT = 0;
  const PI = Math.PI, TAU = PI * 2, sen = Math.sin, cos = Math.cos, hip = Math.hypot, abs = Math.abs, F = Reg.feras;
  const H = () => typeof Historia !== 'undefined' ? Historia : null, povo = () => { const h = H(); return h && h.povo && h.povo.vivos || null; };
  const chao = (x, z, y, d) => Grupo.chao(x, z, y, d), dist = (a, b) => hip(a.x - b.x, a.z - b.z);
  const visto = (x, y, z, r = 60) => {
    const c = G.cam0, d = G.camDir, X = x - c[0], Y = y - c[1], Z = z - c[2], l = hip(X, Y, Z) || 1;
    return l < r && (X * d[0] + Y * d[1] + Z * d[2]) / l > .55 && W.livre(c[0], c[1], c[2], x, y, z);
  };
  const diz = (e, t, seg) => {
    const h = H(); if (h && h.povo && h.povo.balao && e.tipo === 'humano') h.povo.balao(e, t, seg);
    else Grupo.balao(e, t, seg || 2 + t.length * .05, { povo: 1 });
  };
  const gesto = (e, n) => { e.gestoN = n; e.gestoK = 0; }, raioDe = o => o.r || (Reg.obra[o.key] || {}).r || 20;

  // Tira alguém do mundo depois de `seg` segundos, assim que ninguém estiver olhando
  const recolhe = (e, seg) => Grupo.insiste(
    seg, () => { if (!e || e.fora) return true; if (visto(e.x, e.y + 1, e.z, 46)) return false; return e.fora = true; }, 120
  );

  // ============================== o povo ==============================
  // Só estes têm rotina de rua; quem atende balcão fica no posto para o jogador achar
  const LIVRE = new Set(['aldeao', 'crianca', 'nobre', 'marinheiro', 'engenheiro', 'monge', 'sabio', 'curandeiro']);
  const OFICIO = {
    aldeao: ['pega', 'pensa', 'pega'], crianca: ['ri', 'acena', 'danca'], nobre: ['pensa', 'acena'], marinheiro: ['pega', 'martela', 'pensa'],
    engenheiro: ['martela', 'martela', 'pensa'], monge: ['conjura', 'pensa'], sabio: ['pensa', 'pega'], curandeiro: ['pega', 'conjura']
  };
  const SUSTO = [
    'MONSTRO!', 'Socorro! Guardas!', 'Corre! Corre!', 'Minha torta ficou no forno! CORRE!', 'Entra! Entra!', 'Eu sou só o figurante!',
    'Deixa a sacola! Deixa a sacola!'
  ], ALIVIO = ['Já foi embora?', 'Meu coração está na garganta.', 'Obrigado, viajante!', 'Eu não gritei. Foi o vento.', 'Amanhã eu conto que lutei.'];
  const SONO = [
    'Que dia comprido.', 'Boa noite, vizinhança.', 'Tranca a porta. Tranca a janela. Confere a porta.', 'Hoje eu durmo antes do galo pensar.',
    'Quem apagou a lua? Ah. Nuvem.'
  ], PEGA = ['Peguei você!', 'Não valeu! Eu estava amarrando a bota!', 'Agora é você!', 'Mais rápido que o Pip!'];
  const NINA = ['Zzz... mais cinco minutos...', 'Zzz... essa galinha não é minha...', 'Zzz... três moedas... última oferta...', 'Zzz... eu sei voar...'];
  const BANCO = new Set(); for (let b = 1; b < 256; b++) if (BLOCKS[b] && (KIND[b] === K.SLAB && !BLOCKS[b].uso || KIND[b] === K.STAIR)) BANCO.add(b);
  let vezCam = 0; const camas = new Map();                                       // cama ocupada → pessoa
  // O corpo do povo sobe degrau sem dar tranco; em cama ou banco, a altura vem de e.baixa
  let DEF = null;
  const defPovo = () => DEF || (DEF = Object.assign(
    Object.create(Reg.bicho.humano),
    {
      desenha(e, R, cam, g) {
        if (e.alfa !== undefined && e.alfa < .04) return; const y = e.y; e.y -= (e.lift || 0) + (e.baixa || 0); Personagem.desenha(R, e, cam, null, g);
        e.y = y;
      }
    }
  ));
  let DEFS = null; const defSono = () => DEFS || (DEFS = Object.assign(Object.create(defPovo()), { interage: null }));      // quem dorme não conversa
  function anda(e, r, p, vel, dt) {
    const x = p[0] - e.x, z = p[2] - e.z, d = hip(x, z) || 1; Grupo._corpo(e, dt, x / d * vel, z / d * vel); r.quieto = 0;
    if (hip(e.x - (r.px ?? 1e9), e.z - (r.pz ?? 0)) < vel * dt * .3) r.preso = (r.preso || 0) + dt; else r.preso = 0; r.px = e.x; r.pz = e.z; return d;
  }
  function parado(e, r, dt, yaw) {
    if (r.quieto > .4 && !e.vx && !e.vz) { if (yaw !== undefined) e.yaw += angDif(yaw, e.yaw) * (1 - Math.exp(-dt * 5)); return; }
    Grupo._corpo(e, dt, 0, 0, yaw); if (e.was && hip(e.vx, e.vz) < .06) { e.vx = e.vz = 0; r.quieto = (r.quieto || 0) + dt; }
  }
  // Pede caminho até (x, y, z). Um por vez no mundo todo, para não pesar
  function pede(e, r, x, y, z, max) {
    if (vezCam > 0) return false; vezCam = .14; const c = Grupo.caminho(e, { x, y, z }, max || 420); r.cam = c && c.length ? c : null; r.ci = 0; r.preso = 0;
    return true;
  }
  // Segue r.cam. Devolve true quando chega ou desiste
  function trilha(e, r, vel, dt) {
    const c = r.cam; if (!c) return true; while (r.ci < c.length && hip(c[r.ci][0] - e.x, c[r.ci][2] - e.z) < .42) r.ci++;
    if (r.ci >= c.length || r.preso > 1.6) { r.cam = null; return true; } anda(e, r, c[r.ci], vel, dt); return false;
  }
  const hostilPerto = (e, n) => {
    let b = null, m = n * n;
    for (const q of G.ents.list) if ((q.time === 'monstro' || q.time === 'chefe') && !q.morto && q.est !== 'dorme') {
      const d = (q.x - e.x) ** 2 + (q.z - e.z) ** 2 + (q.y - e.y) ** 2 * 2; if (d < m) { m = d; b = q; }
    }
    return b;
  };
  function achaBanco(e, r) {
    const X = Math.floor(e.x), Y = Math.floor(e.y), Z = Math.floor(e.z), L = [];
    for (let z = -7; z <= 7; z++) for (let x = -7; x <= 7; x++) for (let y = -1; y <= 1; y++) {
      const b = W.get(X + x, Y + y, Z + z);
      if (b > 0 && BANCO.has(b) && !W.solid(X + x, Y + y + 1, Z + z) && !W.solid(X + x, Y + y + 2, Z + z)) L.push([X + x, Y + y, Z + z, b]);
    }
    for (let t = 0; t < 6 && L.length; t++) {
      const i = Math.random() * L.length | 0, [x, y, z, b] = L.splice(i, 1)[0];
      if ([...(povo() || new Map()).values()].some(q => q !== e && q.rv && q.rv.banco && q.rv.banco[0] === x && q.rv.banco[2] === z)) continue;
      for (const [dx, dz] of sorteia([[[1, 0], [0, 1], [-1, 0], [0, -1]], [[0, -1], [-1, 0], [0, 1], [1, 0]]])) if (
        !W.solid(x + dx, y, z + dz) && W.solid(x + dx, y - 1, z + dz) && !W.solid(x + dx, y + 1, z + dz) &&
          (KIND[b] !== K.STAIR || !W.solid(x - dx, y + 1, z - dz))
      ) return [x, y, z, dx, dz];
    }
    return null;
  }
  function achaCama(e) {
    const c = e.casa, L = W.marcasPerto(c[0], c[2], 34, 'cama').filter(
      m => !camas.has(m.id) && W.em(m.x, m.y, m.z) > 0 && KIND[W.em(m.x, m.y, m.z)] === K.BED
    );
    L.sort((a, b) => hip(a.x - c[0], a.z - c[2]) + abs(a.y - c[1]) * 3 - hip(b.x - c[0], b.z - c[2]) - abs(b.y - c[1]) * 3); return L[0] || null;
  }
  // Corpo sobre a cama, com a cabeça no travesseiro (o mesmo rumo que a malha desenha)
  function deitado(m) { const q = rumoCama((x, y, z) => W.em(x, y, z), Math.floor(m.x), Math.floor(m.y), Math.floor(m.z)); return { x: m.x + q.dx, z: m.z + q.dz, yaw: Math.atan2(q.hx, q.hz) }; }
  function deita(e, r, m) {
    const q = deitado(m), y = Math.floor(m.y) + .5; e.x = q.x; e.z = q.z; e.y = y; e.yaw = q.yaw; e.vx = e.vy = e.vz = 0; r.f = 'dorme'; r.cama = m;
    r.cam = null; e.def = defSono(); e.semPapo = true; camas.set(m.id, e);
  }
  function levantaDaCama(e, r) {
    if (r.cama) {
      const m = r.cama; camas.delete(m.id); r.cama = null;
      for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) {
        const y = chao(m.x + x, m.z + z, Math.floor(m.y) + .1, 1.2); if (y !== null) { e.x = m.x + x; e.z = m.z + z; e.y = y; break; }
      }
    }
    e.baixa = 0; e.oculto = false; e.semPapo = false; e.def = defPovo(); r.f = 'posto'; r.t = rnd(2, 20);
  }
  const casaCoberta = c => { const t = W.roof(Math.floor(c[0]), Math.floor(c[2])); return t > c[1] + 2; };

  // O dia de uma pessoa. r.f: posto passeio banco brinca encontro foge abrigo recolhe dorme festa
  function vivePessoa(e, dt) {
    const r = e.rv || (
      e.rv = { f: '', t: rnd(4, 30), fuso: rnd(-.018, .018), vel: e.papel === 'crianca' ? 2.1 : rnd(1.25, 1.6) }
    ), P = G.player, a = e.anim, cr = e.papel === 'crianca';
    if (!e.rotina) { e.rotina = 1; e.def = defPovo(); e.anda = null; }
    e.lift = (e.lift || 0) * Math.exp(-dt * 12);
    if (e.conversando) { if (r.f === 'dorme') { levantaDaCama(e, r); r.acordado = G.t + 40; } r.cam = null; e.baixa = 0; e.ajusta = null; return; }
    const h = (hora + r.fuso + 1) % 1, tarde = (h > .795 || h < .235) && G.dim === 0 && !(r.acordado > G.t),
      festa = ev && ev.tipo === 'festival' && hip(ev.x - e.x, ev.z - e.z) < 90;
    // nasceu de noite: já está recolhido
    if (!r.f) {
      r.f = 'posto'; if (tarde && !festa) { const m = achaCama(e); if (m) deita(e, r, m); else if (!casaCoberta(e.casa)) { r.f = 'dorme'; r.fora = 1; } }
    }
    a.mov = 'parado'; a.vel = 0; e.baixa = 0; e.ajusta = null; const d2 = (e.x - P.x) ** 2 + (e.z - P.z) ** 2;
    // perigo antes de tudo
    if ((r.tv = (r.tv || 0) - dt) < 0) {
      r.tv = rnd(.4, .7); const q = r.f === 'dorme' ? null : hostilPerto(e, 11);
      if (q && r.f !== 'foge') {
        r.f = 'foge'; r.de = q; r.t = 7; r.cam = null; r.pediu = 0; if (d2 < 500 && Math.random() < .45) diz(e, sorteia(SUSTO)); gesto(e, 'dor');
      } else if (q) { r.de = q; r.t = Math.max(r.t, 5); }
    }
    if (tarde && !festa && !/foge|recolhe|dorme/.test(r.f)) {
      r.f = 'recolhe'; r.cam = null; r.pediu = 0; r.alvoC = achaCama(e); if (d2 < 120 && Math.random() < .3) diz(e, sorteia(SONO));
    }
    if (!tarde && r.f === 'dorme') {
      if (r.fora) { r.fora = 0; e.x = e.casa[0]; e.y = e.casa[1]; e.z = e.casa[2]; } levantaDaCama(e, r); gesto(e, 'vitoria');
    }
    if (!tarde && r.f === 'recolhe') { r.f = 'posto'; r.cam = null; }
    if (festa && !/foge|festa/.test(r.f)) { if (r.f === 'dorme') levantaDaCama(e, r); r.f = 'festa'; r.t = 0; r.cam = null; }
    if (!festa && r.f === 'festa') { r.f = 'posto'; r.t = rnd(2, 9); e.olhaCeu = 0; }
    if (e.troca && !/foge|recolhe|dorme/.test(r.f)) {
      const o = e.troca.a === e ? e.troca.b : e.troca.a; parado(e, r, dt, Math.atan2(-(o.x - e.x), -(o.z - e.z))); r.cam = null; return mostra(e, r);
    }
    r.t -= dt;
    switch (r.f) {
      case 'foge': {
        const q = r.de, dx = e.x - q.x, dz = e.z - q.z, d = hip(dx, dz) || 1; if (!r.pediu && pede(e, r, ...abrigo(e, q), 320)) r.pediu = 1;
        if (r.cam) { if (trilha(e, r, 4.9, dt)) r.chegou = 1; } else if (d < 9) {
          const w = Math.atan2(dz, dx) + sen(G.t * 1.3 + e.id) * .7, x = e.x + cos(w) * 1.2, z = e.z + sen(w) * 1.2;
          if (chao(x, z, e.y, 2) !== null && !Grupo.chao.agua) anda(e, r, [x, 0, z], 4.7, dt); else parado(e, r, dt);
        } else parado(e, r, dt, Math.atan2(dx, dz) + PI);
        a.expr = 'surpreso';
        if (r.t < 0) { r.f = 'posto'; r.t = rnd(3, 9); r.cam = null; a.expr = undefined; if (d2 < 260 && Math.random() < .5) diz(e, sorteia(ALIVIO)); } break;
      }
      case 'recolhe': {
        const m = r.alvoC, alvo = m ? [m.x, m.y, m.z] : e.casa; if (!r.pediu) { if (pede(e, r, ...alvo, 900)) r.pediu = 1; else { parado(e, r, dt); break; } }
        if (trilha(e, r, r.vel * 1.25, dt)) {
          if (m && !camas.has(m.id) && hip(m.x - e.x, m.z - e.z) < 3.4 && abs(m.y - e.y) < 2.4) deita(e, r, m);
          else if (d2 > 500 || !visto(e.x, e.y + 1, e.z)) {
            if (m && !camas.has(m.id)) deita(e, r, m); else { r.f = 'dorme'; r.fora = 1; }
          } else if (r.pediu < 4 && (r.espera = (r.espera || 0) + dt) > 3) {
            r.espera = 0; r.pediu++; r.alvoC = m && r.pediu > 2 ? null : m; pede(e, r, ...alvo, 900);
          }
          parado(e, r, dt);
        }
        break;
      }
      case 'dorme': if (r.fora) { e.oculto = true; e.semPapo = true; e.vx = e.vz = 0; return; } e.semPapo = true; a.mov = 'deita'; a.expr = 'pisca';
        a.olhaY = a.olhaP = 0; e.vx = e.vy = e.vz = 0; e.baixa = -.02; if (d2 < 30 && Math.random() < dt * .05) diz(e, sorteia(NINA)); a.acao = undefined;
        e.gestoN = null; return;
      case 'festa': {
        if (!r.ponto) { const w = rnd(0, TAU), q = rnd(5, 13); r.ponto = [ev.x + cos(w) * q, ev.y, ev.z + sen(w) * q]; r.pediu = 0; }
        if (!r.pediu && dist(e, ev) > 16) { if (pede(e, r, ...r.ponto, 700)) r.pediu = 1; } if (r.cam) { trilha(e, r, 2.6, dt); break; }
        parado(e, r, dt, Math.atan2(-(ev.x - e.x), -(ev.z - e.z)) + sen(e.id) * .8); a.olhaP = .55; a.expr = 'feliz';
        if (r.t < 0) {
          r.t = rnd(4, 9); gesto(e, sorteia(cr ? ['danca', 'vitoria', 'ri'] : ['danca', 'acena', 'ri', 'vitoria']));
          if (Math.random() < .3 && d2 < 300) diz(e, sorteia(FESTA));
        }
        break;
      }
      case 'passeio': case 'encontro': if (trilha(e, r, r.vel, dt)) {
        r.f = 'posto'; r.t = rnd(6, 16); r.longe = 1; parado(e, r, dt); if (Math.random() < .5) gesto(e, sorteia(['pensa', 'pega', 'acena']));
      }
        break;
      case 'banco': {
        const b = r.banco; if (r.cam) { if (trilha(e, r, r.vel, dt) && hip(b[0] + .5 - e.x, b[2] + .5 - e.z) > 2) { r.f = 'posto'; r.banco = null; } break; }
        e.x = lerp(e.x, b[0] + .5 + b[3] * .12, 1 - Math.exp(-dt * 6)); e.z = lerp(e.z, b[2] + .5 + b[4] * .12, 1 - Math.exp(-dt * 6)); e.y = b[1] + .5;
        e.vx = e.vy = e.vz = 0; e.yaw += angDif(Math.atan2(-b[3], -b[4]), e.yaw) * (1 - Math.exp(-dt * 6)); a.mov = 'senta'; e.baixa = .45;
        if (r.t < 0) { e.x = b[0] + .5 + b[3]; e.z = b[2] + .5 + b[4]; e.y = b[1] + .05; r.banco = null; r.f = 'posto'; r.t = rnd(5, 14); } a.fase = e.andou;
        return;
      }
      case 'brinca': {
        const o = r.com; if (!o || o.fora || o.conversando || r.t < 0 || !o.rv) { r.f = 'posto'; r.t = rnd(5, 18); r.com = null; break; }
        const x = o.x - e.x, z = o.z - e.z, d = hip(x, z) || 1;
        if (r.pega) {
          if (d < .9) { r.pega = 0; o.rv.pega = 1; o.rv.tonto = .9; if (d2 < 300) diz(e, sorteia(PEGA)); gesto(e, 'ri'); }
          if (r.tonto > 0) { r.tonto -= dt; parado(e, r, dt); break; } const y = chao(e.x + x / d, e.z + z / d, e.y, 1.3);
          if (y !== null && !Grupo.chao.agua) anda(e, r, [o.x, 0, o.z], 3.9, dt); else parado(e, r, dt);
        }
        else {
          const c = e.casa, hx = c[0] - e.x, hz = c[2] - e.z, lh = hip(hx, hz),
            w = d < 7 ? Math.atan2(-z, -x) + sen(G.t * .9 + e.id) * .9 + (lh > 9 ? angDif(Math.atan2(hz, hx), Math.atan2(-z, -x)) * .7 : 0) : r.w || 0;
          if (d < 7) {
            const nx = e.x + cos(w), nz = e.z + sen(w); if (chao(nx, nz, e.y, 1.3) !== null && !Grupo.chao.agua) anda(e, r, [nx, 0, nz], 3.7, dt);
            else { r.w = rnd(0, TAU); parado(e, r, dt); }
          } else parado(e, r, dt, Math.atan2(-x, -z));
        }
        a.expr = 'riso'; break;
      }
      default: {
        const lj = hip(e.casa[0] - e.x, e.casa[2] - e.z); if (r.t < 0) { decide(e, r, cr, lj); break; }
        parado(e, r, dt, lj < 2.5 && d2 > 14 ? e.yawCasa : undefined);
        if (d2 < 9 && !e.gestoN) {
          const y = Math.atan2(-(P.x - e.x), -(P.z - e.z)); if (abs(angDif(y, e.yaw)) > .8) e.yaw += angDif(y, e.yaw) * Math.min(1, dt * 4);
        }
        if (!e.gestoN && Math.random() < dt * .16) gesto(e, sorteia(OFICIO[e.papel] || OFICIO.aldeao)); }
    }
    mostra(e, r);
  }
  function mostra(e, r) {
    const a = e.anim, v = hip(e.vx, e.vz); a.vel = v; a.fase = e.andou; a.vy = e.vy;
    a.mov = e.swim ? 'nada' : !e.was && e.vy < -6 ? 'cai' : v > 3 ? 'corre' : v > .25 ? 'anda' : 'parado';
    if (!/foge|festa|brinca/.test(r.f) && a.expr && !e.conversando && !e.falandoB) a.expr = undefined;
    if (chove > .5 && v < .3 && !e.gestoN && !casaCoberta([e.x, e.y, e.z]) && Math.random() < .01) gesto(e, 'dor');
  }
  // Para onde correr: lugar coberto perto de casa, longe do monstro
  function abrigo(e, q) {
    let b = e.casa, bv = -1e9;
    for (const m of W.marcasPerto(e.x, e.z, 26)) {
      if (m.t !== 'npc' && m.t !== 'cama' && m.t !== 'loja') continue;
      const v = hip(m.x - q.x, m.z - q.z) * 1.4 - hip(m.x - e.x, m.z - e.z) - abs(m.y - e.y) * 2 + (casaCoberta([m.x, m.y, m.z]) ? 9 : 0);
      if (v > bv) { bv = v; b = [m.x, m.y, m.z]; }
    }
    return b;
  }
  function decide(e, r, cr, lj) {
    r.t = rnd(8, 26);
    if (chove > .45 && !casaCoberta([e.x, e.y, e.z])) {
      const L = W.marcasPerto(e.x, e.z, 24, 'npc').filter(m => casaCoberta([m.x, m.y, m.z]) && abs(m.y - e.y) < 4); const m = L.length ? sorteia(L) : null;
      if (m && pede(e, r, m.x + rnd(-1, 1), m.y, m.z + rnd(-1, 1))) { r.f = 'passeio'; r.vel = Math.max(r.vel, 1.5); return; }
    }
    const k = Math.random(), viz = [...(povo() || new Map()).values()].filter(
      q => q !== e && q.rv && q.rv.f === 'posto' && !q.conversando && !q.oculto && dist(q, e) < 22 && abs(q.y - e.y) < 3
    );
    if (cr) {
      const o = viz.find(q => q.papel === 'crianca' && dist(q, e) < 16);
      if (o && k < .8) {
        for (const [q, w, p] of [[e, o, 1], [o, e, 0]]) {
          q.rv.f = 'brinca'; q.rv.com = w; q.rv.pega = p; q.rv.t = rnd(18, 34); q.rv.tonto = p; q.rv.cam = null;
        }
        return;
      }
    }
    if (r.longe && lj > 4 && k < .4) { if (pede(e, r, ...e.casa)) { r.f = 'passeio'; r.longe = 0; } else r.t = .3; return; }
    if (k < .3) {
      const b = achaBanco(e, r);
      if (b && pede(e, r, b[0] + b[3] + .5, b[1], b[2] + b[4] + .5, 260)) { r.f = 'banco'; r.banco = b; r.t = rnd(18, 40); return; }
    }
    if (k < .58 && viz.length) {
      const o = sorteia(viz), w = rnd(0, TAU); if (pede(e, r, o.x + cos(w) * 1.7, o.y, o.z + sen(w) * 1.7)) { r.f = 'encontro'; return; } r.t = .3; return;
    }
    if (k < .92) {
      const L = W.marcasPerto(e.casa[0], e.casa[2], 27).filter(m => (m.t === 'npc' || m.t === 'loja' || m.t === 'viagem') && abs(m.y - e.y) < 5);
      const m = L.length && sorteia(L); if (m && pede(e, r, m.x + rnd(-2, 2), m.y, m.z + rnd(-2, 2))) { r.f = 'passeio'; return; } r.t = .4; return;
    }
    gesto(e, sorteia(OFICIO[e.papel] || OFICIO.aldeao));
  }
  function vivePovo(dt) {
    const V = povo(), P = G.player; if (!V) return; vezCam -= dt; for (const [id, e] of camas) if (e.fora) camas.delete(id);
    for (const e of V.values()) {
      if (
        e.npc || e.fixo || e.escolta || e.semRotina || !LIVRE.has(e.papel) || !e.casa
      ) { if (e.rotina && e.escolta) { e.rotina = 0; e.baixa = 0; } continue; }
      if (abs(e.x - P.x) > 48 || abs(e.z - P.z) > 48) {
        // longe: congela de pé, não andando no lugar
        if (e.anim && e.anim.vel > 0) { e.vx = e.vz = 0; e.anim.vel = 0; if (/anda|corre/.test(e.anim.mov)) e.anim.mov = 'parado'; } continue;
      } if (W.em(e.x, e.y, e.z) === -1) continue; vivePessoa(e, dt);
    }
  }

  // ============================== dormir ==============================
  const SONHOS = [
    'Você sonha com uma plataforma vazia. O trem apita. Ninguém embarca.', 'Você sonha que voa. Pip reclama do vento.',
    'Uma voz conta as estações. Depois da última, ela diz o seu nome.', 'Você sonha com chuva numa janela que não existe mais.',
    'No sonho, as duas luas são faróis. Algo vem pelo trilho.', 'Alguém sem rosto pergunta as horas. Você não sabe em que mundo.',
    'Você sonha com cheiro de café e barulho de catraca.', 'Nerine está sentada na beira da cama. Ela sorri e apaga a luz.',
    'Você sonha com uma cidade que chove para dentro.', 'Uma raposa pequena guarda a porta do seu sonho. Ela leva o trabalho muito a sério.'
  ];
  let sono = null, veuS = null;
  function dorme(x, y, z) {
    if (sono || G.state !== 'jogo') return false; const P = G.player;
    if (G.chefe || Grupo.emLuta || hostilPerto(P, 15)) { G.aviso('Não dá para dormir com inimigos por perto', 'ruim'); return false; }
    if (G.dim !== 0) { G.aviso('Aqui o tempo não passa. O corpo descansa mesmo assim.', 'info'); }
    const m = { x: Math.floor(x) + .5, y: Math.floor(y), z: Math.floor(z) + .5 }, q = deitado(m), dia = G.time > .24 && G.time < .74;
    for (const [id, e] of camas) {
      const c = e.rv && e.rv.cama;
      if (c && hip(c.x - m.x, c.z - m.z) < 1.2 && abs(c.y - m.y) < 1) {
        G.aviso('Já tem gente dormindo nesta cama', 'info'); diz(e, sorteia(NINA)); sono = null; return true;
      }
    }
    sono = { t: 0, m, q, dia, de: [P.x, P.y, P.z, P.yaw, P.pitch], cam3: G.cam3, sonho: sorteia(SONHOS), foi: 0, alvo: dia ? .765 : .262, spd: 0 };
    Vida.dormindo = true; G.vai('cena'); G.solta && 0; P.vx = P.vy = P.vz = 0;
    if (!veuS) {
      veuS = document.createElement('div'); veuS.id = 'veu-sono'; veuS.innerHTML = '<canvas></canvas><p></p><h2></h2>'; document.body.append(veuS);
    }
    veuS.className = ''; veuS.querySelector('p').textContent = ''; veuS.querySelector('h2').textContent = ''; Bus.emit('dorme', m); return true;
  }
  // Linha do tempo: 0–2 deita · 2–3 escurece · 3–6,2 céu passando · 6,2–8 amanhece
  function andaSono(dt) {
    const S = sono, P = G.player, t0 = S.t; S.t += dt; const em = s => t0 < s && S.t >= s; P.vx = P.vy = P.vz = 0; P.corpoYawDono = P.guardada = true;
    if (S.t < 5.6) {
      P.x = S.q.x; P.z = S.q.z; P.y = S.m.y + .5; P.yaw = P.corpoYaw = S.q.yaw; Grupo.veste({ mov: 'deita', expr: S.t > .8 ? 'pisca' : 'neutro' });
    } else {
      P.x = S.de[0]; P.y = S.de[1] + .02; P.z = S.de[2]; P.yaw = P.corpoYaw = S.de[3] + PI; const k = clamp((S.t - 6.3) / 1.5, 0, 1);
      Grupo.veste({ mov: 'parado', acao: k < 1 ? 'vitoria' : undefined, k, expr: k < .75 ? 'pisca' : 'feliz' });
    }
    if (em(5.6)) { S.cam = null; S.pe = 1; }
    if (!G.cam3) G.cam3 = 1;
    if (em(1.5)) veuS.className = 'liga'; if (em(2.7)) veuS.querySelector('p').textContent = S.sonho; if (S.t > 1.4) pintaSono(S);
    if (em(4.4)) {
      const t = G.time; if (G.dim === 0 && !Juntos.dorme(S.alvo)) { G.time = S.alvo; if (t > S.alvo) { G.dias++; Bus.emit('dia', G.dias); } } P.hp = P.hpMax; P.mana = P.manaMax;
      P.vigor = P.vigorMax; for (const e of Grupo.membros) { if (e.caido > 0) Grupo.levanta(e, 1); e.hp = e.hpMax; }
      for (const k of Grupo.membros.map(e => e.comp)) Grupo.ganha(k, 1); P.spawn = [Math.floor(S.de[0]), S.de[1], Math.floor(S.de[2])];
      if (typeof RPG !== 'undefined' && RPG.efeito) RPG.efeito(P, 'agilidade', 240, .08);
      if (typeof Clima !== 'undefined' && Clima.chove > .3) Clima.muda('limpo', 1);
      veuS.querySelector('h2').textContent = S.dia ? 'O sol se pôs' : `Dia ${G.dias + 1}`;
    }
    if (em(6)) veuS.className = 'liga sai'; if (em(7.1)) veuS.className = ''; if (S.t > 8.1) { fimSono(); return; }
  }
  function fimSono() {
    const S = sono, P = G.player; sono = null; Vida.dormindo = false; P.x = S.de[0]; P.y = S.de[1] + .05; P.z = S.de[2]; P.yaw = S.de[3];
    P.yaw += PI; P.pitch = -.1; P.corpoYawDono = false; P.guardada = undefined; Grupo.veste({}); Grupo.veste(null); G.cam3 = S.cam3;
    if (veuS) veuS.className = ''; if (G.state === 'cena') G.joga(); G.salva();
    G.aviso(S.dia ? 'Descansou até o anoitecer. Vida e mana cheias.' : 'Bom dia! Vida e mana cheias.', 'bom'); Bus.emit('dormiu', G.dias);
  }
  // Procura em volta da cama o ângulo com mais espaço livre e fica nele
  function camSono(dt) {
    const S = sono, q = S.pe ? { x: S.de[0], z: S.de[2], yaw: S.de[3] + PI } : S.q, h = [q.x, S.pe ? S.de[1] + 1.2 : S.m.y + .75, q.z], alcance = (a, e) => {
      const d = [-sen(a) * cos(e), sen(e), -cos(a) * cos(e)], b = W.ray(h[0], h[1], h[2], ...d, 3.6, true); return b ? b.t - .3 : 3.3;
    };
    if (!S.cam) {
      let b = null;
      // de pé, a câmera prefere ver o rosto
      for (let i = 0; i < 12; i++) for (const e of S.pe ? [.12, .28] : [.42, .62, .85]) {
        const a = i / 12 * TAU, l = alcance(a, e), frente = abs(angDif(a, q.yaw)),
          v = l - abs(e - .55) * .8 + (S.pe ? frente > 2.2 ? 1.3 : 0 : frente > 1 ? .3 : 0);
        if (!b || v > b.v) b = { a, e, v };
      }
      S.cam = b;
    }
    const a = S.cam.a + S.t * .03, l = clamp(alcance(a, S.cam.e), .9, 3.1 - S.t * .05), c = [
      h[0] - sen(a) * cos(S.cam.e) * l, h[1] + sen(S.cam.e) * l, h[2] - cos(a) * cos(S.cam.e) * l
    ], x = h[0] - c[0], y = h[1] - .1 - c[1], z = h[2] - c[2];
    return { cam: c, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, hip(x, z)), roll: .02, fov: 58 };
  }
  // Céu do sono: as duas luas e as estrelas atravessam a tela, e o horizonte clareia
  function pintaSono(S) {
    const c = veuS.firstChild, w = c.width = Math.round(innerWidth / 2), h = c.height = Math.round(innerHeight / 2), g = c.getContext('2d'),
      k = clamp((S.t - 1.6) / 5, 0, 1), claro = smooth(.72, 1, k) * (S.dia ? 0 : 1), sg = g.createLinearGradient(0, 0, 0, h),
      mx = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)).join();
    sg.addColorStop(0, `rgb(${mx([8, 11, 34], [64, 104, 190], claro)})`); sg.addColorStop(.62, `rgb(${mx([26, 28, 78], [246, 168, 150], claro)})`);
    sg.addColorStop(1, `rgb(${mx([48, 38, 100], [255, 222, 160], claro)})`); g.fillStyle = sg; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h * 1.35); g.rotate((k - .5) * 1.7);
    for (let i = 0; i < 190; i++) {
      const a = h01(i, 1, 3, 9) * TAU, r = h * (.45 + h01(i, 2, 3, 9) * 1.25), s = .5 + h01(i, 4, 3, 9) * 1.2;
      g.globalAlpha = (1 - claro) * (.35 + .65 * abs(sen(S.t * 2 + i))); g.fillStyle = i % 7 ? '#dfe8ff' : '#ffe2b0'; g.beginPath();
      g.arc(cos(a) * r, sen(a) * r, s, 0, 7); g.fill();
    }
    g.globalAlpha = 1 - claro * .7;
    for (const [a, r, R, c1, c2] of [[-PI / 2 - .12, 1.0, .085, '#fff3da', '#e8c9a8'], [-PI / 2 + .3, 1.13, .04, '#c9f2ff', '#7fc4e8']]) {
      const x = cos(a) * h * r, y = sen(a) * h * r, q = g.createRadialGradient(x, y, 0, x, y, h * R * 3.4); q.addColorStop(0, c1);
      q.addColorStop(.3, c1 + '55'); q.addColorStop(1, c1 + '00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, h * R * 3.4, 0, 7); g.fill(); g.fillStyle = c1;
      g.beginPath(); g.arc(x, y, h * R, 0, 7); g.fill(); g.fillStyle = c2;
      for (const [u, v, s] of [[-.3, -.2, .22], [.35, .25, .16], [-.05, .45, .12]]) {
        g.beginPath(); g.arc(x + u * h * R, y + v * h * R, s * h * R, 0, 7); g.fill();
      }
    }
    g.restore();
    // trem ao longe, na linha do horizonte
    const y = h * .86, x = w * (1.15 - k * 1.5); g.fillStyle = `rgba(10,12,34,${1 - claro * .3})`; g.beginPath(); g.moveTo(0, h);
    for (let i = 0; i <= 24; i++) g.lineTo(i / 24 * w, y + 6 + sen(i * 1.7) * 5 + sen(i * .6 + 2) * 8); g.lineTo(w, h); g.fill();
    for (let i = 0; i < 7; i++) {
      const X = x + i * 25; g.fillStyle = '#0c0f2c'; g.fillRect(X, y - 6, 23, 9); g.fillStyle = `rgba(255,214,130,${.9 - claro * .6})`;
      for (let j = 0; j < 3; j++) g.fillRect(X + 3 + j * 7, y - 4, 4, 3.5);
    }
  }
  const CSS_SONO = `#veu-sono{position:fixed;inset:0;z-index:40;opacity:0;pointer-events:none;transition:opacity 1.1s ease;color:#f5f7ff;text-align:center;
    display:grid;align-content:center;justify-items:center;gap:26px;font-family:"M PLUS Rounded 1c",system-ui,sans-serif}
#veu-sono.liga{opacity:1}#veu-sono.sai{opacity:0}#veu-sono canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
#veu-sono p{margin:0;max-width:min(620px,84vw);font-size:clamp(16px,1.7vw,24px);font-weight:500;line-height:1.5;text-wrap:balance;
  text-shadow:0 2px 14px #0a0d2ccc,0 0 3px #0a0d2c}
#veu-sono h2{margin:0;min-height:1.1em;font:400 clamp(34px,5vw,72px)/1.1 "Reggae One",serif;color:#fff;text-shadow:0 0 30px #f3cf7a99,0 3px 0 #0d1230}`;

  // ============================== estrada: viajantes e carroças ==============================
  let rotas = null, rotasDe = null, tEstrada = 6; const viaj = [];
  function pegaRotas() {
    if (rotasDe === W.gen) return rotas; rotasDe = W.gen; rotas = new Map();
    try { for (const s of W.gen.estradas().l) { let l = rotas.get(s.id); if (!l) rotas.set(s.id, l = []); l.push(s); } } catch (e) { rotas = new Map(); }
    return rotas;
  }
  // Ponto da estrada na distância s (blocos): { x, z, y, dx, dz } com direção unitária
  function naRota(l, s) {
    const i = clamp(Math.floor(s / 4), 0, l.length - 1), q = l[i], k = clamp(s / 4 - i, 0, 1);
    return { x: q.x + q.dx * k, z: q.z + q.dz * k, y: q.y + q.dy * k, dx: q.dx / q.c, dz: q.dz / q.c };
  }
  function rotaPerto(x, z, r = 70) {
    let b = null, bd = r * r;
    for (const [id, l] of pegaRotas()) for (let i = 0; i < l.length; i += 2) {
      const d = (l[i].x - x) ** 2 + (l[i].z - z) ** 2; if (d < bd) { bd = d; b = { l, id, s: i * 4, d: Math.sqrt(d) }; }
    }
    return b;
  }
  const REINO_DE = {
    campos: 'solaria', cerejeiras: 'hana', outono: 'hana', lume: 'sylva', pantano: 'sylva', boreal: 'nivea', geleiras: 'nivea', canion: 'forja',
    brasas: 'forja', dunas: 'miragem', pilares: 'zefira', costa: 'zefira'
  };
  const TIPOS = {
    peregrino: {
      n: 1, papel: 'monge', v: 1.5,
      f: [
        'Caminho a pé há onze luas. Minhas botas têm nome. Esta é a Esperança.', 'O Véu sussurra mais alto nas encruzilhadas. Hoje ele pediu meias secas.',
        'Que a estrada te trate bem. A mim ela trata no tornozelo.'
      ]
    },
    comerciante: {
      n: 1, papel: 'mercador', v: 1.55, loja: 'geral',
      f: [
        'Mercadoria fresca! Bem, a estrada é longa. Mercadoria!', 'Compro, vendo, troco e, se insistir, empresto um ombro.',
        'De Engrena a Safira em nove dias. Oito, se a mula colaborasse. Não tenho mula.'
      ]
    },
    entrega: {
      n: 1, papel: 'crianca', v: 4.3, alt: 1.45,
      f: ['Entrega expressa! Sai da frente!', 'Carta urgente! É de amor! Eu li!', 'Não posso parar! Ganho por passo!']
    },
    casal: {
      n: 2, papel: 'aldeao', v: 1.4,
      f: [
        'Ele jura que é por aqui. Há três dias.', 'Lua de mel a pé. Foi ideia dela. Foi ideia dele.',
        'Estamos indo ver as cerejeiras. Trouxemos lanche. Sobrou nada.'
      ]
    },
    aventureiros: {
      n: 2, papel: 'guilda', v: 1.9,
      f: [
        'Você também é da guilda? Me diz que o café melhorou.', 'Matamos sete gosmas! Seis. Uma escorregou.',
        'Se vir um esqueleto sem braço, o braço está comigo.'
      ]
    },
    estudioso: {
      n: 1, papel: 'sabio', v: 1.2,
      f: ['Catalogando pedras. Esta é a de número quatro mil. Bonita, não?', 'Sabia que a estrada é mais velha que o reino? Ela não se gaba.']
    },
  };
  const cumpre = {
    manha: ['Bom dia, viajante!', 'Dia bonito para gastar sola.'], tarde: ['Boa tarde!', 'Cuidado com o sol. Ele é um só, mas trabalha por dois.'],
    noite: ['Boa noite. Fique na luz.', 'Você também ouviu isso? ... Ótimo. Eu também não.']
  };
  // Boato útil: aponta o lugar interessante mais próximo que ainda não está à vista
  const RUMOS = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'], BOATO = {
    cripta: 'uma cripta velha. Seis salas, dizem. Ninguém contou as seis', torre_mago: 'a torre de um mago. A luz do quinto andar acende sozinha',
    navio_caido: 'um navio. No chão. Longe do mar. Não perguntei', templo_musgo: 'um templo comido pelo musgo',
    acampamento_goblins: 'um acampamento goblin. Cheira antes de aparecer', ninho_aranhas: 'um ninho de aranhas. Eu dei a volta. Dê a volta',
    dragao_petrificado: 'um dragão virado em pedra. Eu fiz carinho. Estava morno', castelo_ruinas: 'as ruínas de um castelo',
    jardim_secreto: 'um jardim que não está em mapa nenhum', robo_adormecido: 'um gigante de latão dormindo no mato',
    espada_na_pedra: 'uma espada do tamanho de uma casa', biblioteca_enterrada: 'uma biblioteca debaixo da areia. Os livros ainda estão bravos',
    santuario: 'um santuário com uma pedra que brilha', termas: 'umas termas com capivaras. Vá. Não discuta, vá', farol: 'um farol sem marujo',
    casa_bruxa: 'a casa de uma bruxa. Ela faz um bolo ótimo. Pergunte do que é antes', moinho_solitario: 'um moinho que gira sem vento',
    estalagem: 'uma estalagem com cama macia', ilha_templo: 'uma ilha no céu, com um templo em cima'
  };
  function boato(e) {
    const P = G.player, L = [...W.obras.values()].filter(
      o => BOATO[o.key] && hip(o.x - P.x, o.z - P.z) > 60 && !(boatos.has(o.id))
    ).sort((a, b) => hip(a.x - P.x, a.z - P.z) - hip(b.x - P.x, b.z - P.z));
    const o = L[0]; if (!o) return null; boatos.add(o.id); const a = Math.atan2(o.z - P.z, o.x - P.x), d = hip(o.x - P.x, o.z - P.z);
    return `Ao ${RUMOS[Math.round((a + TAU) / (PI / 4)) % 8]} daqui, uns ${Math.round(d / 20) * 20} passos, vi ${BOATO[o.key]}.`;
  }
  const boatos = new Set();
  function criaViajante(tipo, x, y, z, o = {}) {
    const t = TIPOS[tipo], rn = o.reino || REINO_DE[(BIOMAS[G.bio] || {}).key] || 'solaria',
      v = Personagem.sorteia(Math.random, { reino: rn, papel: t.papel }), g = v.genero === 'f' ? 1 : 0, h = H(), N = h && h.povo && h.povo.NOMES[rn];
    if (t.alt) v.altura = t.alt;
    const e = G.ents.cria(
      'humano', x, y, z,
      {
        visual: v, time: 'povo', invul: Infinity, papel: t.papel === 'crianca' ? 'aldeao' : t.papel, reino: rn, nome: N ? sorteia(N[g]) : 'Viajante',
        titulo: 'Viajante da estrada', anim: { mov: 'anda' }, casa: [x, y, z], semRotina: 1, viaja: tipo, loja: t.loja,
        idHist: 'via' + (Math.random() * 1e9 | 0), voz: g ? .6 : .25
      }
    );
    if (e) { e.def = defPovo(); e.alfa = 0; } return e;
  }
  function nasceNaEstrada() {
    const P = G.player; if (G.dim !== 0 || viaj.length > 3) return; const r = rotaPerto(P.x, P.z, 64); if (!r) return;
    const lado = Math.random() < .5 ? 1 : -1, total = r.l.length * 4, s = r.s + lado * rnd(58, 78); if (s < 24 || s > total - 24) return;
    const p = naRota(r.l, s);
    if (
      W.em(p.x, p.y, p.z) < 0 || (visto(p.x, p.y + 1, p.z, 76) && hip(p.x - P.x, p.z - P.z) < 66) || W.gen.lug.some(l => hip(l.x - p.x, l.z - p.z) < l.r + 6)
    ) return;
    const y = chao(p.x, p.z, p.y + 1, 5); if (y === null || Grupo.chao.agua) return;
    const sent = Math.random() < .75 ? -lado : lado, dia = !noite; if (viaj.some(v => abs(v.s - s) < 26 && v.l === r.l)) return;
    if (dia && Math.random() < .4 && Reg.bicho.carroca && !viaj.some(v => v.carroca)) { viaj.push(fazCarroca(r.l, s, sent, y)); return; }
    const k = sorteia(
      noite ? ['peregrino', 'aventureiros', 'entrega'] : ['peregrino', 'comerciante', 'entrega', 'casal', 'casal', 'aventureiros', 'estudioso']
    ), t = TIPOS[k], G_ = [];
    for (let i = 0; i < t.n; i++) {
      const e = criaViajante(k, p.x + rnd(-.6, .6) + i * .9, y, p.z + rnd(-.6, .6)); if (e) { if (noite) e.maos = { D: 'tocha' }; G_.push(e); }
    }
    if (G_.length) viaj.push({ l: r.l, s, sent, g: G_, t, v: t.v * rnd(.92, 1.08), off: rnd(.5, 1.5), falou: 0 });
  }
  // Carroça: nuvelha grande puxando, condutor no banco, mercadoria atrás
  function fazCarroca(l, s, sent, y) {
    const p = naRota(l, s), yaw = Math.atan2(-p.dx * sent, -p.dz * sent), c = G.ents.cria('carroca', p.x, y, p.z, { yaw, montado: 1, intoc: 1 }),
      b = G.ents.cria(
      'nuvelha', p.x, y, p.z, { yaw, escala: 1.75, semIA: 1, est: 'anda', invul: Infinity }
    ), e = criaViajante('comerciante', p.x, y + 1, p.z);
    c.def = Object.assign(Object.create(Reg.bicho.carroca), { ia: null, intocavel: 1 });
    b.def = Object.assign(Object.create(Reg.bicho.nuvelha), { ia: null, intocavel: 1, interage: null }); e.titulo = 'Mercador de carroça'; e.fixo = true;
    return { l, s, sent, g: [e], carroca: c, puxa: b, t: TIPOS.comerciante, v: 2.3, vel: 2.3, off: 0, falou: 0, y };
  }
  function andaCarroca(v, dt) {
    const c = v.carroca, b = v.puxa, e = v.g[0], P = G.player, p = naRota(v.l, v.s), f = naRota(v.l, v.s + v.sent * 3.1), dP = hip(P.x - f.x, P.z - f.z),
      preso = v.para || (dP < 2.6 && abs(P.y - c.y) < 3) || e.conversando;
    if (dP < 2.6 && !v.buzina && !v.para) {
      v.buzina = 1; diz(e, sorteia(['Ei! Olha a carroça!', 'A Fofura não tem freio! A Fofura é a ovelha!', 'Dá licença, meu bem?']));
    }
    if (dP > 8) v.buzina = 0;
    v.vel = lerp(v.vel, preso ? 0 : v.v, 1 - Math.exp(-dt * 3)); v.s += v.sent * v.vel * dt; const x0 = c.x, z0 = c.z; c.x = p.x; c.z = p.z;
    const yc = chao(p.x, p.z, c.y + .4, 3) ?? p.y, yb = chao(f.x, f.z, b.y + .4, 3) ?? yc; c.y = lerp(c.y, yc, 1 - Math.exp(-dt * 7)); b.x = f.x; b.z = f.z;
    b.y = lerp(b.y, yb, 1 - Math.exp(-dt * 8)); const yaw = Math.atan2(-(b.x - c.x), -(b.z - c.z)); c.yaw += angDif(yaw, c.yaw) * (1 - Math.exp(-dt * 3));
    b.yaw = yaw; c.pitch = lerp(c.pitch || 0, clamp(Math.atan2(b.y - c.y, 3.1), -.35, .35), 1 - Math.exp(-dt * 5));
    c.vx = (c.x - x0) / Math.max(dt, .001); c.vz = (c.z - z0) / Math.max(dt, .001); c.vel = v.vel; b.vx = c.vx; b.vz = c.vz;
    b.est = v.vel > .3 ? 'anda' : 'parado'; const as = c.def.assento || [0, 1.5, -1.05], cy = cos(c.yaw), sy = sen(c.yaw); e.x = c.x + as[2] * sy;
    e.z = c.z + as[2] * cy; e.y = c.y + as[1] + Math.sin(c.pitch) * 1.05; e.baixa = .42; e.lift = 0; e.yaw = c.yaw; e.vx = e.vy = e.vz = 0;
    e.anim.mov = 'senta'; e.anim.vel = 0; e.ajusta = REDEA;
    if (noite) G.pl.length < 20 && G.pl.push({ x: c.x + cy * .72 - sy * 1.6, y: c.y + 1.7, z: c.z - sy * .72 - cy * 1.6, r: 9, c: [1.6, 1, .45] });
  }
  const REDEA = p => { p.r('bracoD', .85, .1, .1).r('antebracoD', .7, 0, 0).r('bracoE', .85, -.1, -.1).r('antebracoE', .7, 0, 0); };
  function tiraViajante(v) { for (const e of [...v.g, v.carroca, v.puxa]) if (e) e.fora = true; viaj.splice(viaj.indexOf(v), 1); }
  function viveEstrada(dt) {
    const P = G.player; if ((tEstrada -= dt) < 0) { tEstrada = rnd(5, 10); if (!(ev && /caravana|invasao/.test(ev.tipo))) nasceNaEstrada(); }
    for (const v of viaj.slice()) {
      const e0 = v.g[0], d = hip(e0.x - P.x, e0.z - P.z), total = v.l.length * 4;
      if (d > 112 || v.s < 6 || v.s > total - 6 || e0.fora) { tiraViajante(v); continue; } if (W.em(e0.x, e0.y, e0.z) === -1) continue;
      for (const e of [...v.g, v.carroca, v.puxa]) if (e && e.alfa < 1) e.alfa = Math.min(1, (e.alfa || 0) + dt * .8);
      if (d < 7.5 && !v.falou && !Grupo.emLuta && G.state === 'jogo') {
        v.falou = 1; const b = Math.random() < .55 && !v.carroca && boato(e0), L = cumpre[noite ? 'noite' : hora < .5 ? 'manha' : 'tarde'];
        gesto(e0, 'acena'); diz(e0, Math.random() < .5 ? sorteia(L) : sorteia(v.t.f));
        if (b) Grupo.depois(3.4, () => { if (!e0.fora && hip(e0.x - P.x, e0.z - P.z) < 14) diz(e0, b, 6); }); v.espera = b ? 7 : 1.4;
      }
      if (v.carroca) { andaCarroca(v, dt); continue; }
      if (v.espera > 0) v.espera -= dt; const medo = hostilPerto(e0, 9), pausa = v.espera > 0 || v.g.some(e => e.conversando);
      if (!pausa) v.s += v.sent * v.v * (medo ? 2.6 : 1) * dt; v.g.forEach(
        (e, i) => {
        e.lift = (e.lift || 0) * Math.exp(-dt * 12); if (e.conversando) return;
        const p = naRota(v.l, v.s + v.sent * (1.4 - i * .5)), o = v.off * (v.sent > 0 ? 1 : -1) + i * 1.05, tx = p.x - p.dz * o, tz = p.z + p.dx * o,
          x = tx - e.x, z = tz - e.z, l = hip(x, z);
        if (pausa) Grupo._corpo(e, dt, 0, 0, Math.atan2(-(P.x - e.x), -(P.z - e.z)));
        else {
          const q = clamp(l * 1.6, 0, v.v * (medo ? 3 : 1.7)); Grupo._corpo(e, dt, x / (l || 1) * q, z / (l || 1) * q); if (l > 9) v.s -= v.sent * v.v * dt;
        }
        if (e.y < p.y - 9) e.y = p.y + .5; mostra(e, { f: '' });
        if (e.maos && e.maos.D === 'tocha' && G.pl.length < 20) G.pl.push({ x: e.x, y: e.y + 1.3, z: e.z, r: 8, c: [1.6, .95, .4] });
      });
    }
  }

  // ============================== lanternas de papel (instanciadas, sobem sozinhas na placa) ==============================
  const VL = GL_HEAD + `layout(location=0) in vec4 aP; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; uniform mat4 uVP; uniform float uT;
    out vec3 vP; out vec3 vK; flat out vec4 vF;
    ` + GL_ENV + `
    // aP: raio, altura, ângulo, borda · iA: x y z (relativo à câmera) e nascimento · iB: subida, semente, tamanho, cor
    void main(){ float t=uT-iA.w, s=iB.y*6.2832; if(t<0.||t>iB.w*0.+150.){ gl_Position=vec4(2.,2.,2.,1.); vP=vec3(0.); vK=vec3(0.); vF=vec4(0.); return; }
      float sobe=iB.x*(t+2.2*exp(-t*.45)-2.2), e=iB.z*smoothstep(0.,.8,t);
        vec3 c=iA.xyz+vec3(sin(t*.31+s)*1.1+sin(t*.13+s*3.)*2.4+t*.10,sobe+sin(t*.9+s)*.16,cos(t*.27+s*2.)*1.1+t*.05);
      float a=aP.z+s+t*.18, b=sin(t*1.1+s)*.12, cb=cos(b), sb=sin(b); vec3 p=vec3(cos(a)*aP.x,aP.y,sin(a)*aP.x); p=vec3(p.x*cb-p.y*sb,p.x*sb+p.y*cb,p.z);
      float f=.86+.09*sin(t*9.+s*7.)+.05*sin(t*23.+s*3.); vP=c+p*e; vK=vec3(aP.y,aP.w,f); vF=vec4(iB.w,s,t,smoothstep(150.,120.,t));
        gl_Position=uVP*vec4(vP,1.); }`;
  const FL = GL_HEAD + `in vec3 vP, vK; flat in vec4 vF; out vec4 o; ` + GL_ENV + `
    void main(){ if(vF.w<=0.) discard; vec3 a=vF.x<.5?vec3(1.,.42,.12):vF.x<1.5?vec3(1.,.30,.34):vF.x<2.5?vec3(1.,.66,.22):vec3(1.,.55,.72);
      float h=clamp(vK.x*1.1+.5,0.,1.);
      vec3 c=mix(vec3(1.,.74,.34)*1.75,a*.62,smoothstep(.02,.80,h)); float gomo=.90+.10*sin(h*44.); c*=vK.z*gomo; c*=1.-.5*vK.y;
        c=mix(c,vec3(.16,.05,.04),step(.955,h)*.8); c=mix(c,vec3(.20,.07,.04),step(h,.035)*.75); o=vec4(fogged(c*vF.w,vP),1.); }`;
  const VG = GL_HEAD + `layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; uniform mat4 uVP; uniform vec3 uDirC, uCimC; uniform float uT;
    out vec2 vQ; out vec3 vP; flat out vec2 vF;
    void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float t=uT-iA.w, s=iB.y*6.2832; if(t<0.||t>150.){ gl_Position=vec4(2.,2.,2.,1.);
      vQ=vec2(0.); vP=vec3(0.); vF=vec2(0.); return; } float sobe=iB.x*(t+2.2*exp(-t*.45)-2.2);
      vec3 c=iA.xyz+vec3(sin(t*.31+s)*1.1+sin(t*.13+s*3.)*2.4+t*.10,sobe+sin(t*.9+s)*.16,cos(t*.27+s*2.)*1.1+t*.05); float L=length(c), e=iB.z*(2.3+L*.012);
        vP=c+(uDirC*q.x+uCimC*q.y)*e; vQ=q; vF=vec2(iB.w,smoothstep(0.,1.5,t)*smoothstep(150.,120.,t)*(.85+.15*sin(t*9.+s*7.)));
        gl_Position=uVP*vec4(vP,1.); }`;
  const FG = GL_HEAD + `in vec2 vQ; in vec3 vP; flat in vec2 vF; out vec4 o; ` + GL_ENV + `
    void main(){ float r=length(vQ), g=pow(max(0.,1.-r),2.6); if(g<.003) discard; vec3 a=vF.x<1.5?vec3(1.,.42,.14):vec3(1.,.55,.26);
      float T=clamp(fogged(vec3(1.),vP).g-fogged(vec3(0.),vP).g,0.,1.); o=vec4(a*g*.30*vF.y*T,0.); }`;
  let gLan = null; const MAXL = 640;
  function preparaLan(R) {
    const gl = R.gl, P = [], S = 12, A = [
      [.20, -.50, 1], [.27, -.44, 0], [.36, -.20, 0], [.40, .06, 0], [.36, .30, 0], [.24, .46, .2], [.20, .50, 1], [.0, .50, 1]
    ];
    for (let i = 0; i < A.length - 1; i++) for (let k = 0; k < S; k++) {
      const a = k / S * TAU, b = (k + 1) / S * TAU, p = A[i], q = A[i + 1], v = (n, w) => P.push(n[0], n[1], w, n[2]); v(p, a); v(q, a); v(q, b); v(p, a);
      v(q, b); v(p, b);
    }
    R.P.vida_lan = R.prog(VL, FL); R.P.vida_glo = R.prog(VG, FG); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW); const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    gl.bufferData(gl.ARRAY_BUFFER, MAXL * 32, gl.DYNAMIC_DRAW);
    const va = corpo => {
      const a = gl.createVertexArray(); gl.bindVertexArray(a);
      if (corpo) { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }
      gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      for (const [i, o] of [[1, 0], [2, 16]]) {
        gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1);
      }
      return a;
    };
    gLan = { n: P.length / 4, ib, a: va(true), b: va(false), L: [], buf: new Float32Array(MAXL * 8), q: 0 }; gl.bindVertexArray(null);
    R.ganchos.opaco.push(pintaLan); R.ganchos.fx.push(brilhoLan);
  }
  function pintaLan(R, s) {
    const g = gLan; if (!g || !g.L.length) return; const gl = R.gl, c = s.cam, b = g.buf; g.q = Math.min(MAXL, g.L.length);
    for (let i = 0; i < g.q; i++) {
      const l = g.L[i], o = i * 8; b[o] = l[0] - c[0]; b[o + 1] = l[1] - c[1]; b[o + 2] = l[2] - c[2]; b[o + 3] = l[3]; b[o + 4] = l[4]; b[o + 5] = l[5];
      b[o + 6] = l[6]; b[o + 7] = l[7];
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b, 0, g.q * 8); gl.disable(gl.CULL_FACE); R.use('vida_lan', { uT: G.t });
    gl.bindVertexArray(g.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, g.n, g.q); gl.bindVertexArray(null);
  }
  function brilhoLan(R, s) {
    const g = gLan; if (!g || !g.q || !g.L.length) return; const gl = R.gl; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); R.use('vida_glo', { uT: G.t, uDirC: R.camR, uCimC: R.camU }); gl.bindVertexArray(g.b);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.q); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function solta1(x, y, z, atraso = 0, tam = 1) {
    if (gLan) {
      if (gLan.L.length >= MAXL) gLan.L.shift(); gLan.L.push([x, y, z, G.t + atraso, rnd(1.2, 2.5), Math.random(), rnd(.72, 1.1) * tam, Math.random() * 4 | 0]);
    }
  }
  function lanternas(x, y, z, raio = 20, n = 60, seg = 30) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * raio, X = x + cos(a) * d, Z = z + sen(a) * d, h = W.top(Math.floor(X), Math.floor(Z));
      solta1(X, Math.max(y, h > 0 ? h + 1.4 : y), Z, seg < 0 ? -rnd(0, -seg) : rnd(0, seg));
    }
  }

  // ============================== acontecimentos ==============================
  let ev = null, prox = 260, ultimo = '', luaDia = -1, festaDia = -9, contagem = 0;
  const FESTA = [
    'Que a minha chegue bem alto!', 'Olha a sua! Está dançando!', 'Eu pedi arroz. E paz. Arroz primeiro.', 'Minha avó soltava uma por filho. Eram nove.',
    'Shh... elas estão indo embora em silêncio.', 'Todo ano eu choro. Todo ano digo que é a fumaça.'
  ];
  const livreE = () => !G.chefe && G.state === 'jogo' && G.ready && !G.player.morto && !sono, nivel = () => G.player.nivel || 1;
  const pode = () => livreE() && !Grupo.emLuta && !(typeof Veiculos !== 'undefined' && Veiculos.atual),
    ceuAberto = P => P.y > SEA - 4 && W.light(P.x, P.y + 1.5, P.z)[3] > .8;
  const protegido = (x, z, folga = 14) => W.gen.lug.some(l => hip(l.x - x, l.z - z) < l.r + folga) ||
    [...W.obras.values()].some(o => hip(o.x - x, o.z - z) < raioDe(o) + folga * .6);
  // Ponto de chão aberto a uma distância do jogador, de preferência à frente
  function pontoAberto(r0, r1, ok) {
    const P = G.player;
    for (let t = 0; t < 26; t++) {
      const a = P.yaw + rnd(-1.1, 1.1) * (t < 12 ? 1 : 3), d = rnd(r0, r1), x = P.x - sen(a) * d, z = P.z - cos(a) * d,
        y = W.top(Math.floor(x), Math.floor(z));
      if (
        y < SEA || !W.chunk(Math.floor(x), Math.floor(z)) || W.em(x, y + 1.5, z) === 8 || abs(y - P.y) > 14 ||
          [[3, 0], [-3, 0], [0, 3], [0, -3]].some(([u, v]) => abs(W.top(Math.floor(x + u), Math.floor(z + v)) - y) > 2) || (ok && !ok(x, z))
      ) continue;
      return { x, y: y + 1, z };
    }
    return null;
  }
  const premia = (xp, moedas, itens) => {
    const P = G.player; if (typeof RPG !== 'undefined' && RPG.xp) RPG.xp(Math.round(xp)); else P.xp += Math.round(xp); P.moedas += Math.round(moedas);
    for (const [k, n] of itens || []) { if (ID[k] === undefined) continue; if (typeof RPG !== 'undefined' && RPG.da) RPG.da(k, n); else P.bag.add(k, n); }
  };
  const bicho = (tipo, x, y, z, o = {}) => {
    if (typeof IA !== 'undefined' && IA.nasce) { const L = IA.nasce(tipo, x, y, z, 1, { nivel: Math.max(1, nivel() + (o.mais || 0)), ...o }); return L[0]; }
    return G.ents.cria(tipo, x, y, z, o);
  };
  const ataca = (e, q) => {
    if (!e || !q) return; e.alvo = q; if (typeof IA !== 'undefined' && IA.alerta) try { IA.alerta(e, q); } catch (x) {}
  }, vai = (e, x, y, z) => { if (typeof IA !== 'undefined' && IA.vai) try { IA.vai(e, x, y, z, true); } catch (x) {} };
  const HORDA = {
    boreal: ['lobo_boreal', 'esqueleto', 'yeti'], geleiras: ['lobo_boreal', 'esqueleto', 'yeti'], dunas: ['escorpiao', 'goblin', 'goblin_arqueiro'],
    canion: ['automato', 'goblin', 'goblin_arqueiro'], brasas: ['diabrete', 'escorpiao'], pantano: ['aranha', 'lanterna_viva', 'esqueleto'],
    lume: ['aranha', 'lobo_sombrio', 'esqueleto'], umbral: ['sombra', 'cavaleiro_umbral', 'cultista']
  }, hordaDe = () => (HORDA[(BIOMAS[G.bio] || {}).key] || ['goblin', 'goblin_arqueiro', 'lobo', 'goblin_xama']).filter(k => Reg.bicho[k]);

  const EV = {
    invasao: {
      peso: 3, onde() {
        const P = G.player, L = [...W.obras.values()].filter(o => /^vila_/.test(o.key) && hip(o.x - P.x, o.z - P.z) > 12 && hip(o.x - P.x, o.z - P.z) < 190);
        const o = L.sort((a, b) => hip(a.x - P.x, a.z - P.z) - hip(b.x - P.x, b.z - P.z))[0];
        return o ? { x: o.x, y: o.y + 1, z: o.z, r: raioDe(o), obra: o } : null;
      }, dur: 260,
      nome: 'Invasão na vila', texto: 'Monstros avançam sobre as casas. A vila pede ajuda!', ini(E) {
        E.r = E.r || 30; E.onda = 0; E.L = []; E.de = 3; E.feito = 0; E.ang = Math.atan2(G.player.z - E.z, G.player.x - E.x) + PI + rnd(-.9, .9);
        E.pip = 'Fumaça na vila! Tem gente correndo na direção errada, que é a certa! Vamos!';
      },
      anda(E, dt) {
        const P = G.player, perto = hip(P.x - E.x, P.z - E.z) < E.r + 45; if (!perto) return; E.L = E.L.filter(q => !q.morto && !q.fora);
        E.tOnda = E.L.length ? (E.tOnda || 0) + dt : 0; if (E.tOnda > 26 && E.L.length < 3) { E.tOnda = 20; for (const q of E.L) ataca(q, P); }
        if (!E.L.length && (E.esp = (E.esp ?? 1.5) - dt) < 0) {
          if (E.onda >= 3) return encerra(true); E.onda++; E.esp = 3; E.feito = E.onda - 1;
          const H_ = hordaDe(), n = 3 + E.onda + Math.min(3, nivel() / 8 | 0), a0 = E.ang + (E.onda - 1) * 1.9;
          for (let i = 0; i < n; i++) {
            const a = a0 + rnd(-.35, .35), d = E.r * rnd(.8, 1), x = E.x + cos(a) * d, z = E.z + sen(a) * d,
              y = chao(x, z, W.top(Math.floor(x), Math.floor(z)) + 1.2, 6);
            if (y === null) continue;
            const q = bicho(H_[Math.min(H_.length - 1, Math.random() ** 1.4 * H_.length | 0)], x, y, z, { elite: E.onda === 3 && i === 0, evento: 1 });
            if (q) { E.L.push(q); vai(q, E.x + rnd(-6, 6), E.y, E.z + rnd(-6, 6)); }
          }
          if (E.onda > 1) G.aviso(E.onda === 3 ? 'Última onda!' : 'Mais inimigos chegando!', 'ruim'); toca('sino', E);
        }
          for (const q of E.L) if (!q.alvo && Math.random() < dt * .5) {
            const g = G.ents.list.find(o => o.time === 'reino' && !o.morto && dist(o, q) < 16); ataca(q, g || (dist(P, q) < 18 ? P : null));
            if (!q.alvo) vai(q, E.x + rnd(-9, 9), E.y, E.z + rnd(-9, 9));
          }
          if (Math.random() < dt * 3) {
            const a = E.ang + rnd(-.8, .8), x = E.x + cos(a) * E.r * .55, z = E.z + sen(a) * E.r * .55, y = W.top(Math.floor(x), Math.floor(z)) + 1;
            Fx.solta('fumaca', x, y + 1, z, { n: .6, esc: 1.6 }); Fx.solta('brasa', x, y + .4, z, { n: .8 });
          }
        },
      fim(E, ok) {
        if (ok) {
          premia(45 + 22 * nivel(), 30 + 9 * nivel(), [['pocao_vida', 2], ['torta_frutas', 1]]);
          festeja(E, ['Vencemos! Quer dizer, vocês venceram!', 'Vou batizar a minha cabra com o seu nome!', 'A vila deve uma torta a você. Várias.']);
        }
        for (const q of E.L || []) if (!q.morto) {
          q._sai = 1; vai(q, E.x + cos(E.ang) * E.r * 2.4, E.y, E.z + sen(E.ang) * E.r * 2.4); recolhe(q, 5);
        }
      }, bom: 'A vila está salva', ruim: 'Os monstros recuaram com o que puderam carregar'
    },
    chuva_estrelas: {
      peso: 2.4, noite: 1, dur: 165, onde: P => ceuAberto(P) ? { x: P.x, y: P.y, z: P.z, segue: 1 } : null, nome: 'Chuva de estrelas',
        texto: 'Pedaços do céu estão caindo. Recolha o pó antes que esfrie.',
      ini(E) {
        E.q = []; E.de = 10; E.feito = 0; E.t1 = 5; E.t2 = 0; E.caidas = 0;
        E.pip = 'Olha para cima! São estrelas! De verdade! Se cair uma perto, corre e pega antes que ela perceba que caiu!';
        if (typeof Clima !== 'undefined') Clima.muda('limpo', 5);
      },
      anda(E, dt) {
        const P = G.player; E.x = P.x; E.z = P.z; if ((E.t2 -= dt) < 0) { E.t2 = rnd(.08, .4); risco(P); }
        if ((E.t1 -= dt) < 0 && E.caidas < 14) {
          E.t1 = rnd(7, 12); const p = pontoAberto(9, 30);
          if (p) {
            E.caidas++; const a = rnd(0, TAU), q = { x: p.x, y: p.y, z: p.z, t: 0, dur: 1.7, dx: cos(a) * 34, dz: sen(a) * 34 }; E.q.push(q);
            Fx.circulo(p.x, p.y + .05, p.z, { tipo: 'flor', raio: 1.6, cor: [.7, .75, 1], dur: 1.8 });
          }
        }
        for (const q of E.q.slice()) {
          q.t += dt; const k = Math.min(1, q.t / q.dur), x = q.x + q.dx * (1 - k), y = q.y + 62 * (1 - k), z = q.z + q.dz * (1 - k);
          Fx.rastro(q, [x, y + .35, z], [x, y - .35, z], { cor: [.75, .82, 1], dur: .55 });
          Fx.parte({ x, y, z, vida: .1, tam: 2.4, tam2: 2, cel: 'brilho', cor: [.8, .86, 1], soma: 1, nucleo: 1, forca: 2.4 });
          for (let i = 0; i < 2; i++) Fx.parte({
            x: x + rnd(-.3, .3), y: y + rnd(-.3, .3), z: z + rnd(-.3, .3), vx: rnd(-1, 1), vy: rnd(0, 2), vz: rnd(-1, 1), vida: rnd(.5, 1.1),
            tam: rnd(.12, .3), tam2: 0, cel: 'estrela', cor: sorteia([[.7, .8, 1], [1, .85, .6], [.95, .7, 1]]), soma: 1, nucleo: .6
          });
          G.pl.length < 20 && G.pl.push({ x, y, z, r: 16, c: [1.2, 1.4, 2.2] });
          if (k >= 1) {
            E.q.splice(E.q.indexOf(q), 1); Fx.solta('estrela', q.x, q.y + .3, q.z, { n: 3, esc: 1.5, cor: [.8, .86, 1] });
            Fx.onda(q.x, q.y + .1, q.z, { raio: 5, cor: [.75, .82, 1], dur: .6 }); Fx.luz(q.x, q.y + 1, q.z, 16, [1.5, 1.7, 2.6], .8); toca('estrela', q);
            if (hip(P.x - q.x, P.z - q.z) < 14) G.treme(.22); const it = G.ents.solta('po_estelar', 1, q.x, q.y + .4, q.z);
            if (it) { it.vx = it.vz = 0; it.estelar = 1; } E.chao = E.chao || []; E.chao.push({ x: q.x, y: q.y, z: q.z, it });
          }
        }
        if (E.chao) for (const c of E.chao.slice()) {
          if (!c.it || c.it.fora) {
            E.chao.splice(E.chao.indexOf(c), 1); E.feito++; Fx.solta('pegou', c.x, c.y + .8, c.z, { cor: [.8, .86, 1] }); if (E.feito === E.de) todas(E);
            continue;
          }
          if (Math.random() < dt * 8) Fx.parte({
            x: c.x + rnd(-.25, .25), y: c.y + rnd(0, .4), z: c.z + rnd(-.25, .25), vy: rnd(1.4, 3), vida: rnd(.8, 1.6), tam: rnd(.1, .24), tam2: 0,
            cel: 'estrela', cor: [.78, .84, 1], soma: 1, nucleo: .6
          });
          G.pl.length < 18 && G.pl.push({ x: c.x, y: c.y + .6, z: c.z, r: 6, c: [.7, .85, 1.6] });
        }
      },
      fim(E) { if (E.feito) premia(10 * E.feito + 4 * nivel(), 0); }, bom: 'As últimas estrelas esfriaram', sempre: 1 },
    caravana: {
      peso: 3, dia: 1, dur: 200, onde(P) {
        const r = rotaPerto(P.x, P.z, 90); if (!r) return null; const total = r.l.length * 4;
        for (const l of [1, -1]) {
          const s = r.s + l * rnd(46, 62); if (s < 40 || s > total - 40) continue; const p = naRota(r.l, s);
          if (W.em(p.x, p.y, p.z) < 0 || W.gen.lug.some(q => hip(q.x - p.x, q.z - p.z) < q.r + 14)) continue; const y = chao(p.x, p.z, p.y + 1, 5);
          if (y !== null && !Grupo.chao.agua) return { x: p.x, y, z: p.z, rota: r.l, s, sent: -l };
        }
        return null;
      }, nome: 'Caravana atacada', texto: 'Uma carroça foi cercada na estrada. Alguém está gritando por ajuda e pelo preço do frete.',
      ini(E) {
        for (const v of viaj.slice()) if (v.carroca) tiraViajante(v); const v = E.v = fazCarroca(E.rota, E.s, E.sent, E.y); v.para = 1; v.vel = 0;
        v.falou = 1; viaj.push(v); E.L = []; const L = hordaDe(), n = 4 + Math.min(3, nivel() / 7 | 0);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + rnd(-.3, .3), x = E.x + cos(a) * rnd(3.5, 5.5), z = E.z + sen(a) * rnd(3.5, 5.5), y = chao(x, z, E.y + .5, 4);
          if (y === null) continue; const q = bicho(L[i % Math.min(3, L.length)], x, y, z, { evento: 1 }); if (q) E.L.push(q);
        }
        E.de = E.L.length; E.feito = 0; const h = chao(E.x + 1.8, E.z + 1.4, E.y + .3, 3);
        if (Reg.bicho.soldado) {
          const s = E.guarda = G.ents.cria(
            'soldado', E.x + 1.8, h ?? E.y, E.z + 1.4,
            {
              visual: Personagem.sorteia(Math.random, { reino: 'solaria', papel: 'soldado' }), maos: { D: 'espada_ferro', E: 'escudo' },
              hpMax: 240 + 30 * nivel()
            }
          );
          if (s) { s.casa0 = 1; s.nome = 'Guarda da caravana'; }
        }
        E.vale = () => E.feito < E.de - 1; E.pip = 'Gritaria na estrada! Uma carroça cercada! A ovelha está bem, eu conferi primeiro a ovelha!';
      },
      anda(E, dt) {
        const P = G.player, v = E.v; if (!viaj.includes(v)) return encerra(false);
        if ((E.tg = (E.tg || 3) - dt) < 0 && dist(P, E) < 34) {
          E.tg = rnd(4, 7);
          diz(
            v.g[0],
            sorteia([
              'Não é seguro! Quer dizer, não TEM seguro!', 'Leva o repolho! Deixa a Fofura!', 'Alguém! Qualquer um! Você serve!',
              'Sai! Xô! Eu conheço o seu chefe!'
            ]),
            3
          );
          gesto(v.g[0], 'dor');
        }
        v.g[0].anim.expr = 'surpreso';
        for (const q of E.L) if (!q.morto && !q.alvo && Math.random() < dt) ataca(q, dist(P, q) < 13 ? P : E.guarda && !E.guarda.morto ? E.guarda : null);
        E.feito = E.L.filter(q => q.morto || q.fora).length; if (E.feito >= E.L.length) encerra(true);
      },
      fim(E, ok) {
        const v = E.v, e = v && v.g[0]; if (!v) return;
        if (ok && e) {
          premia(35 + 16 * nivel(), 45 + 11 * nivel(), [[sorteia(['pocao_vida', 'pocao_mana', 'pao', 'lingote_ferro', 'la_nuvem']), 2]]);
          e.anim.expr = 'feliz';
          Grupo.depois(
            4.8, () => !e.fora && diz(e, 'Você salvou a mim, a Fofura e o repolho! Pegue, pegue! E se quiser comprar algo, hoje eu nem pechincho.', 7)
          );
          gesto(e, 'vitoria'); v.para = 1; v.falou = 1; Grupo.depois(16, () => { v.para = 0; if (e.anim) e.anim.expr = undefined; });
        } else v.para = 0;
        const g = E.guarda; if (g && !g.morto) { g.time = 'reino'; recolhe(g, ok ? 20 : 5); }
      }, bom: 'A caravana está a salvo', ruim: 'A caravana fugiu como pôde'
    },
    festival: {
      peso: 6, noite: 1, dur: 230, onde(P) {
        if (G.dias - festaDia < 2) return null; const h = Atlas.lugar(W.seed, 'hanamori');
        if (h && h.dim === G.dim && hip(h.x - P.x, h.z - P.z) < 150) {
          const o = [...W.obras.values()].find(q => q.key === 'hanamori'), v = o && o.marcas.find(m => m.t === 'viagem'); const b = pracaDe(o) || v;
          if (o) return { x: b ? b.x : o.x, y: b ? b.y : o.y + 1, z: b ? b.z : o.z, cid: o };
        }
        const v = [...W.obras.values()].find(q => q.key === 'vila_hana' && hip(q.x - P.x, q.z - P.z) < 90);
        return v ? { x: v.x, y: v.y + 1, z: v.z, cid: v } : null;
      }, nome: 'Festival das Lanternas', texto: 'Hanamori solta ao céu um desejo por pessoa. Há uma lanterna sobrando para você.',
      ini(E) {
        festaDia = G.dias; E.t1 = 0; E.R = Math.min(64, raioDe(E.cid) * .64); E.de = 1; E.feito = 0;
        const longe = hip(G.player.x - E.x, G.player.z - E.z) > 50; lanternas(E.x, E.y, E.z, E.R * .34, 90, longe ? -34 : 9);
        lanternas(E.x, E.y, E.z, E.R, 150, longe ? -40 : 22);
        E.pip = 'O Festival das Lanternas! Cada luz é um desejo. A minha já está acesa, é a cauda. Vai, solta a sua!';
        if (typeof Clima !== 'undefined') Clima.muda('petalas', 6); if (G.snd.tema) Bus.emit('festival', E);
      },
      anda(E, dt) {
        if (!noite) return encerra(true);
        if ((E.t1 -= dt) < 0 && E.t < E.dur - 25) {
          E.t1 = rnd(.1, .3); const n = gLan ? gLan.L.length : 0;
          if (n < MAXL - 6) { const k = Math.random() < .55 ? .45 : 1; lanternas(E.x, E.y, E.z, E.R * k, 1, .4); }
        }
        if (Math.random() < dt * 1.5) {
          const P = G.player; if (hip(P.x - E.x, P.z - E.z) < 90) Fx.solta('petala', P.x + rnd(-9, 9), P.y + rnd(3, 6), P.z + rnd(-9, 9), { n: .4 });
        }
      },
      inter(E, P) {
        if (E.soltou || hip(P.x - E.x, P.z - E.z) > E.R + 10 || !ceuAberto(P)) return null;
        return {
          rotulo: 'Soltar', nome: 'Lanterna de papel', x: P.x - sen(P.yaw) * 1.1, y: P.y + 1.1, z: P.z - cos(P.yaw) * 1.1, raio: 3, prio: -.4,
          usa: () => soltaDesejo(E)
        };
      }, fim(E, ok) { if (E.soltou) premia(30 + 8 * nivel(), 0); }, bom: 'As últimas lanternas viraram estrelas', sempre: 1
    },
    rasgo: {
      peso: 2.8, dur: 240, onde(P) {
        if (!ceuAberto(P) || (!noite && !/umbral|pantano|cristal/.test((BIOMAS[G.bio] || {}).key))) return null;
        const p = pontoAberto(22, 36, (x, z) => !protegido(x, z, 26)); return p;
      }, nome: 'Rasgo no Véu', texto: 'O mundo abriu uma costura. Vença as Sombras e feche o rasgo.',
      ini(E) {
        E.de = 7 + Math.min(5, nivel() / 6 | 0); E.feito = 0; E.L = []; E.k = 0; E.t1 = 1.6; E.sem = Math.random() * 9;
        E.yaw = Math.atan2(G.player.x - E.x, G.player.z - E.z); toca('rasgo', E); G.treme(.5);
        E.pip = 'O Véu rasgou! Bem ali! Se a gente não costurar, vai sair coisa que nem eu tenho piada para descrever!';
        Fx.onda(E.x, E.y + 3, E.z, { raio: 9, cor: [.8, .5, 1], dur: .9 });
      },
      anda(E, dt) {
        const P = G.player; E.k = Math.min(1, E.k + dt * .5);
        if (E.fecha) {
          E.fecha += dt; P.vx = P.vz = 0; E.k = 1 + .25 * sen(E.fecha * 20) * (E.fecha / 2.2) - Math.max(0, E.fecha - 1.7) * 2;
          const p = [P.x - sen(P.yaw) * .5, P.y + 1.3, P.z - cos(P.yaw) * .5];
          Fx.feixe(...p, E.x, E.y + 3, E.z, { id: 'costura', cor: [.55, .92, 1], larg: .3 + E.fecha * .12, dur: .15 });
          if (Math.random() < .5) Fx.raio(
            E.x + rnd(-1, 1), E.y + rnd(1, 6), E.z + rnd(-1, 1), E.x + rnd(-3, 3), E.y + rnd(0, 7), E.z + rnd(-3, 3),
            { cor: [.8, .55, 1], larg: .1, dur: .16 }
          );
          if (E.fecha > 2.2) encerra(true); return;
        }
        for (const q of E.L.slice()) if (q.morto || q.fora) {
          E.L.splice(E.L.indexOf(q), 1);
          if (q.morto) { E.feito = Math.min(E.de, E.feito + 1); Fx.feixe(q.x, q.y + 1, q.z, E.x, E.y + 3, E.z, { cor: [.7, .4, 1], larg: .2, dur: .5 }); }
        }
        if (E.feito >= E.de && !E.fraco) {
          E.fraco = 1; G.aviso('O rasgo enfraqueceu. Chegue perto e feche!', 'missao');
          Grupo.falaPip('Ele está fraco! Encosta nele e costura! Eu seguro a linha!', 'bravo');
        }
        if (E.fraco) E.k = .62 + .1 * sen(G.t * 9);
        if (!E.fraco && (E.t1 -= dt) < 0 && E.L.length < 4 && dist(P, E) < 60 && E.feito + E.L.length < E.de) {
          E.t1 = rnd(1.6, 3.4);
          const a = E.yaw + rnd(-1, 1), k = Math.random() < .16 && nivel() > 5 ? 'olho' : 'sombra', q = bicho(
            k, E.x + sen(a) * 1.6, E.y + (k === 'olho' ? 2.5 : .2), E.z + cos(a) * 1.6, { evento: 1 }
          );
          if (q) { E.L.push(q); ataca(q, P); Fx.solta('sombra', q.x, q.y + 1, q.z, { n: 1.2 }); }
        }
        for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) {
          const a = rnd(0, TAU), d = rnd(2, 6), y = E.y + rnd(.2, 6);
          Fx.parte({
            x: E.x + cos(a) * d, y, z: E.z + sen(a) * d, vx: -cos(a) * d * .9, vy: (E.y + 3 - y) * .5, vz: -sen(a) * d * .9, vida: 1, tam: rnd(.12, .4),
            tam2: 0, cel: sorteia(['alma', 'losango', 'brilho']), cor: sorteia([[.6, .3, 1], [.35, .15, .8], [.5, .9, 1]]), soma: .7
          });
        }
        G.pl.push({ x: E.x, y: E.y + 3, z: E.z, r: 17, c: [1.1 * E.k, .45 * E.k, 1.9 * E.k] });
      },
      desenha(E, cam) {
        if (typeof Magia === 'undefined' || !Magia.k || E.k <= .02) {
          const c = Fx.cel.brilho; G.R.letreiro(E.x - cam[0], E.y + 3 - cam[1], E.z - cam[2], 2.4 * E.k, 9, c, [1.2, .5, 2, 1], true); return;
        }
        const dx = cam[0] - E.x, dz = cam[2] - E.z, l = hip(dx, dz) || 1, rx = dz / l, rz = -dx / l, S = 4.4, T_ = 4.6;
        Magia.k.energia(
          'quadro', 'rasgo', [0, -rx * T_, dx / l, E.x, S, 0, 0, E.y + 3.6, 0, -rz * T_, dz / l, E.z], [.72, .36, 1], { k: clamp(E.k, 0, 1.3), sem: E.sem }
        );
        Magia.k.halo(E.x, E.y + 3.4, E.z, 9 * E.k, [.45, .18, .9], .55, .55, 1);
      },
      inter(E, P) {
        return E.fraco && !E.fecha ? {
          rotulo: 'Fechar', nome: 'Rasgo no Véu', x: E.x, y: P.y + 1, z: E.z, raio: 6.5, prio: 4,
          usa: () => { E.fecha = .01; P.yaw = Math.atan2(-(E.x - P.x), -(E.z - P.z)); P.gesto = { nome: 'conjura', t: 0, dur: 2.3 }; toca('eter', E); }
        } : null;
      },
      fim(E, ok) {
        Fx.solta('explosao', E.x, E.y + 3, E.z, { cor: [.72, .45, 1], esc: ok ? 2.4 : 1.2 });
        Fx.onda(E.x, E.y + 3, E.z, { raio: 15, cor: [.6, .9, 1], dur: .9 }); Fx.onda(E.x, E.y + .2, E.z, { raio: 11, cor: [.8, .6, 1], dur: .8 });
        G.treme(ok ? .8 : .4);
        if (ok) {
          Fx.coluna(E.x, E.y, E.z, { raio: 1.6, alt: 26, cor: [.55, .92, 1], dur: 1.6, runas: true });
          premia(60 + 26 * nivel(), 20 + 6 * nivel(), [['essencia_sombra', 3], ['eter', 1]]); for (const q of E.L) if (!q.morto) G.ents.mata(q, G.player);
        } else for (let i = 0; i < 2; i++) { const q = bicho('sombra', E.x + rnd(-2, 2), E.y + .2, E.z + rnd(-2, 2)); ataca(q, G.player); }
      }, bom: 'O Véu foi costurado', ruim: 'O rasgo se fechou sozinho, de barriga cheia'
    },
    lua_rubra: {
      peso: 2, noite: 1, dur: 300,
      onde: P => G.dias >= 1 && luaDia !== G.dias && ceuAberto(P) && hora > .77 && hora < .95 ? { x: P.x, y: P.y, z: P.z, segue: 1 } : null,
      nome: 'Lua Rubra', texto: 'As criaturas ficam mais ferozes e guardam mais tesouros até a lua clarear.',
      ini(E) {
        luaDia = G.dias; E.k = 0; E.de = 15; E.feito = 0; toca('lua', E);
        E.pip = 'A lua... ficou vermelha. Os bichos vão sair todos juntos e com fome. Mas o que eles deixam cair vale em dobro!';
        Grupo.depois(9, () => Grupo.comenta('lua_rubra', { luta: 1, folga: 4 }));
      },
      anda(E, dt) {
        E.k = Math.min(1, E.k + dt * .22); const P = G.player; E.x = P.x; E.z = P.z; if (!noite && E.t > 20) return encerra(true);
        if (Math.random() < dt * 5) Fx.parte({
          x: P.x + rnd(-14, 14), y: P.y + rnd(0, 5), z: P.z + rnd(-14, 14), vy: rnd(.2, .8), vx: rnd(-.3, .3), vida: 3, tam: rnd(.06, .16), tam2: 0,
          cel: 'brilho', cor: [1, .2, .18], soma: 1, nucleo: .4
        });
      },
      fim(E) { luaK = E.k; if (E.feito) premia(12 * E.feito, 5 * E.feito); }, bom: 'A lua voltou à cor de sempre', sempre: 1
    },
    baleia: {
      tipo: 'chuva_estrelas', peso: 2, dia: 1, dur: 210, onde(P) {
        if (!ceuAberto(P) || !Reg.bicho.baleia) return null; const p = pontoAberto(13, 24, (x, z) => W.gen.lug.every(l => hip(l.x - x, l.z - z) > l.r + 20));
        return p;
      }, nome: 'Baleia baixa', texto: 'Uma baleia celeste desceu para descansar perto do chão. Cabe mais gente nas costas dela.',
      ini(E) {
        const P = G.player, a = Math.atan2(E.z - P.z, E.x - P.x) + PI / 2, alt = maisAlto(E.x, E.z, 26) + 5; E.alt = alt;
        const b = E.b = G.ents.cria('baleia', E.x - cos(a) * 150, alt + 58, E.z - sen(a) * 150, { yaw: Math.atan2(-cos(a), -sen(a)), vel: 13, evento: 1 });
        b.rota = [[E.x, alt, E.z]]; b.def = Object.assign(Object.create(Reg.bicho.baleia), { ia: (e, dt) => nadaBaleia(E, e, dt) }); E.fase = 'desce';
        E.vale = () => E.fase === 'desce';
        E.pip = 'Aquela baleia está descendo! Elas só fazem isso perto de quem sonha acordado! Quando ela parar, vai até ela!'; E.de = 1; E.feito = 0;
        toca('baleia', E);
      },
      anda(E, dt) {
        const b = E.b, P = G.player; E.x = b.x; E.z = b.z; E.y = b.y; E.montou = P._sobre && P._sobre.e === b;
        if (E.montou && !E.feito) {
          E.feito = 1; premia(40 + 6 * nivel(), 0, [['la_nuvem', 2]]); for (const e of Grupo.membros) Grupo.ganha(e.comp, 2);
          Grupo.falaPip('A GENTE ESTÁ EM CIMA DE UMA BALEIA! Pausa. Respira. A GENTE ESTÁ EM CIMA DE UMA BALEIA!', 'feliz');
        }
        if (E.montou && E.fase === 'para' && E.tp > 5) {
          E.fase = 'sobe'; E.dur = Math.max(E.dur, E.t + 150); Object.assign(E.pub, { fim: G.t + 150, dur: E.dur });
        }
        if (E.fase === 'para' && !E.montou && E.tp > 62) encerra(E.feito > 0);
        if (E.fase === 'sobe' && !E.montou && E.t - (E.tDesceu || (E.tDesceu = E.t)) > 9) encerra(true); if (E.montou) E.tDesceu = 0;
      },
      inter(E, P) {
        const b = E.b, d = hip(P.x - b.x, P.z - b.z);
        if (P._sobre && P._sobre.e === b) return {
          rotulo: 'Descer', nome: 'da baleia', x: P.x - sen(P.yaw), y: P.y + 1, z: P.z - cos(P.yaw), raio: 3, prio: -1.5, usa: () => bolha(E, false)
        };
        return E.fase === 'para' && d < 24 && P.y < b.y + 9 ? {
          rotulo: 'Subir', nome: 'na baleia celeste', x: P.x - sen(P.yaw) * 1.2, y: P.y + 1.4, z: P.z - cos(P.yaw) * 1.2, raio: 4, prio: 2,
          usa: () => bolha(E, true)
        } : null;
      },
      fim(E) {
        const b = E.b; E.fase = 'vai'; b.vel = 9; b._vai = 0; if (bol && bol.b === b) bol = null;
        if (G.player._sobre && G.player._sobre.e === b) bolha(E, false);
      }, bom: 'A baleia voltou para as nuvens', sempre: 1
    },
  };
  function todas(E) {
    const P = G.player; premia(40 + 12 * nivel(), 0, [['eter', 2]]);
    faixa({ tipo: 'vitoria', alto: E.nome, titulo: 'Uma constelação inteira', sub: 'O céu deixou um presente a mais', dur: 4 });
    Fx.solta('estrela', P.x, P.y + 1.4, P.z, { n: 4, esc: 1.6, cor: [.8, .86, 1] }); for (const e of Grupo.membros) Grupo.ganha(e.comp, 2);
  }
  const toca = (n, p) => { try { G.snd && G.snd.play && G.snd.play(n, { x: p.x, y: p.y, z: p.z, v: .9 }); } catch (e) {} };
  const maisAlto = (x, z, r) => {
    let m = 0; for (let i = -r; i <= r; i += 6) for (let j = -r; j <= r; j += 6) m = Math.max(m, W.roof(Math.floor(x + i), Math.floor(z + j))); return m;
  };
  const pracaDe = o => {
    if (!o) return null; const L = o.marcas.filter(m => m.t === 'npc'); let b = null, bv = -1;
    for (const m of L) {
      if (casaCoberta([m.x, m.y, m.z])) continue; const v = L.filter(q => dist(q, m) < 18 && abs(q.y - m.y) < 3).length; if (v > bv) { bv = v; b = m; }
    }
    return b;
  };
  function festeja(E, L) {
    let i = 0;
    for (const e of (povo() || new Map()).values()) if (!e.oculto && dist(e, E) < 60 && !e.conversando) {
      gesto(e, sorteia(['vitoria', 'danca', 'acena']));
      if (i < L.length && dist(e, G.player) < 24) { const t = L[i++]; Grupo.depois(3.6 + i * 1.6, () => !e.fora && diz(e, t)); }
      if (e.rv && e.rv.f === 'foge') { e.rv.f = 'posto'; e.rv.t = 5; }
    }
    for (let k = 0; k < 6; k++) Grupo.depois(
      k * .5,
      () => {
        const a = rnd(0, TAU), x = E.x + cos(a) * 9, z = E.z + sen(a) * 9, y = E.y + rnd(8, 14);
        Fx.solta('estrela', x, y, z, { n: 2.4, esc: 1.6, cor: sorteia([[1, .8, .4], [1, .5, .7], [.5, .85, 1], [.6, 1, .6]]) });
        Fx.luz(x, y, z, 14, [1.5, 1.2, 1], .4);
      }
    );
  }
  // Risco no céu, longe, só para olhar
  function risco(P) {
    const a = P.yaw + rnd(-2.2, 2.2) + PI, d = rnd(70, 130), x = P.x + sen(a) * d, z = P.z + cos(a) * d, y = P.y + rnd(50, 110), l = rnd(26, 60),
      w = a + PI / 2 + rnd(-.5, .5), c = sorteia([[.8, .88, 1], [1, .9, .7], [.92, .75, 1]]), v = rnd(90, 170), vx = cos(w) * v, vz = sen(w) * v,
      vy = -v * rnd(.35, .7), vida = l / v * 1.6;
    Fx.parte(
      { x, y, z, vx, vy, vz, vida, tam: rnd(.9, 1.7), tam2: .3, estica: rnd(.12, .22), cel: 'faisca', cor: c, soma: 1, nucleo: 1, forca: 2.6, curva: 1 }
    );
    Fx.parte({ x, y, z, vx, vy, vz, vida, tam: rnd(2.5, 4.5), tam2: 1, cel: 'estrela', cor: c, soma: 1, nucleo: 1, forca: 2 });
  }
  function soltaDesejo(E) {
    const P = G.player; E.soltou = 1; E.feito = 1; P.gesto = { nome: 'vitoria', t: 0, dur: 1.2 };
    const p = [P.x - sen(P.yaw) * .8, P.y + 1.9, P.z - cos(P.yaw) * .8]; solta1(...p, .5, 1.25); Fx.solta('luz', ...p, { cor: [1, .7, .35], n: .8 });
    Fx.circulo(P.x, P.y + .05, P.z, { tipo: 'flor', raio: 2, cor: [1, .6, .4], dur: 1.6 });
    for (const e of Grupo.membros) { Grupo.ganha(e.comp, 3); Grupo.depois(rnd(1, 4), () => { if (!e.fora) solta1(e.x, e.y + 1.9, e.z, 0, 1.05); }); }
    G.aviso(
      sorteia([
        'Seu desejo foi para o céu. Se contar, não vale.', 'A lanterna sobe. Por um instante, dá para ver um trem na luz dela.',
        'Você pediu em silêncio. Pip fingiu que não ouviu.'
      ]),
      'bom'
    );
    Grupo.depois(6, () => Grupo.comenta('festival', { folga: 3, expr: 'feliz' }));
  }

  // ---------- a baleia que desce, e a bolha de vento que leva o jogador até o jardim dela ----------
  let bol = null, luaK = 0;
  function nadaBaleia(E, e, dt) {
    e.est = 'voa';
    if (E.fase === 'desce') {
      E.td = (E.td || 0) + dt;
      const T = 14, k = Math.min(1, E.td / T), s = 1 - (1 - k) ** 2.4, d = e.anc, x = lerp(d[0], E.rx ?? (E.rx = E.x0), s),
        z = lerp(d[2], E.rz ?? (E.rz = E.z0), s), y = lerp(d[1], E.alt, k * k * (3 - 2 * k));
      e.vx = (x - e.x) / Math.max(dt, .001); e.vy = (y - e.y) / Math.max(dt, .001); e.vz = (z - e.z) / Math.max(dt, .001);
      if (k < .96) e.yaw += angDif(Math.atan2(-(E.rx - d[0]), -(E.rz - d[2])), e.yaw) * dt; e.x = x; e.y = y; e.z = z;
      if (k >= 1) { E.fase = 'para'; E.tp = 0; if (!E.montou) G.aviso('A baleia parou. Chegue perto para subir.', 'missao'); } return;
    }
    if (E.fase === 'para') { E.tp += dt; const y = E.alt + sen(E.tp * .5) * .5; e.vx = e.vz = 0; e.vy = (y - e.y) / Math.max(dt, .001); e.y = y; return; }
    const sobe = E.fase === 'sobe';
    if (sobe) {
      E.ts = (E.ts || 0) + dt; const v = Math.min(8.5, E.ts * .6), a = E.ts * .045, R_ = 62;
      if (!E.c) E.c = [e.x + cos(e.yaw) * R_, e.z - sen(e.yaw) * R_, e.yaw]; const w = Math.min(.14, v / R_); e.yaw -= w * dt; e._w = lerp(e._w || 0, -w, dt);
      e.vx = -sen(e.yaw) * v; e.vz = -cos(e.yaw) * v; e.vy = lerp(e.vy || 0, e.y < E.alt + 52 ? 2.1 : sen(a * 6) * .5, dt * .6);
      const top = maisAlto(e.x + e.vx * 3, e.z + e.vz * 3, 6); if (e.y < top + 9) e.vy = 3.6; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; return;
    }
    e._vai = (e._vai || 0) + dt; const v = Math.min(12, 3 + e._vai); e.vx = -sen(e.yaw) * v; e.vz = -cos(e.yaw) * v; e.vy = 3.4; e.x += e.vx * dt;
    e.y += e.vy * dt; e.z += e.vz * dt; if (e._vai > 22) { e.alfa = Math.max(0, 1 - (e._vai - 22) / 5); if (e._vai > 27) e.fora = true; }
  }
  const jardimDe = b => {
    const c = cos(b.yaw), s = sen(b.yaw), k = b.escala || 1, lx = .4 * k, lz = -3 * k, x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
    return [x, (b.def.dorso(b, x, z) ?? b.y + 9) + .15, z];
  };
  function bolha(E, sobe) {
    const P = G.player, b = E.b; if (bol) return; let fim;
    if (!sobe) {
      for (const [u, v] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [12, 5], [-12, -5], [18, 0], [0, 18]]) {
        const X = P.x + u, Z = P.z + v, y = W.top(Math.floor(X), Math.floor(Z));
        if (y > 0 && W.em(X, y + 1.5, Z) === 0 && !W.hit(X, y + 1.05, Z, .3, 1.8)) { fim = [X, y + 1.05, Z]; break; }
      }
      fim = fim || [P.x, W.top(Math.floor(P.x), Math.floor(P.z)) + 1.2, P.z];
    }
    P._sobre = null; bol = { t: 0, dur: sobe ? 2.6 : clamp((P.y - fim[1]) / 13, 1.6, 6), de: [P.x, P.y, P.z], fim, b, sobe }; toca('vento', P);
    Fx.solta('vento', P.x, P.y + .8, P.z, { n: 2, cor: [.65, .9, 1] });
  }
  function andaBolha(dt) {
    const B = bol, P = G.player; B.t += dt;
    const k = Math.min(1, B.t / B.dur), s = k * k * (3 - 2 * k), f = B.sobe ? jardimDe(B.b) : B.fim, arco = B.sobe ? sen(k * PI) * 3.5 : 0; P._sobre = null;
    P.x = lerp(B.de[0], f[0], B.sobe ? smooth(.25, 1, k) : s); P.z = lerp(B.de[2], f[2], B.sobe ? smooth(.25, 1, k) : s); P.y = lerp(B.de[1], f[1], s) + arco;
    P.vx = P.vy = P.vz = 0; P.fall = 0; P.was = P.ground = k >= 1; const c = Fx.cel.bolha, C = G.cam0, w = 2.6 + .12 * sen(G.t * 6);
    G.R.letreiro(P.x - C[0], P.y + .95 - C[1], P.z - C[2], w, w, c, [.7, 1.1, 1.4, .7], true, G.t * .7);
    for (let i = 0; i < 2; i++) {
      const a = G.t * 9 + i * PI, r = 1.15;
      Fx.parte({
        x: P.x + cos(a) * r, y: P.y + rnd(0, .5), z: P.z + sen(a) * r, vy: -1.5, vida: .8, tam: .2, tam2: 0, cel: i ? 'petala' : 'brilho',
        cor: i ? [1, .8, .9] : [.6, .92, 1], soma: i ? .2 : 1
      });
    }
    if (k >= 1) { bol = null; Fx.onda(P.x, P.y + .1, P.z, { raio: 3, cor: [.7, .95, 1], dur: .4 }); }
  }

  // ============================== quem começa e quem acaba ==============================
  const auto = () => !G.test || G.forcaCena, faixa = o => { if (Reg.kitHud && Reg.kitHud.faixa) try { Reg.kitHud.faixa(o); } catch (e) {} };
  function inicia(k, o) {
    const d = EV[k]; if (!d) { console.error('acontecimento não existe: ' + k); return null; } if (ev) return null; let p = null;
    try {
      p = o && o.x !== undefined ? { y: o.y ?? W.top(Math.floor(o.x), Math.floor(o.z)) + 1, ...o } : d.onde(G.player);
    } catch (e) { console.error('acontecimento ' + k, e); }
    if (!p) return null;
    const E = ev = { chave: k, tipo: d.tipo || k, nome: d.nome, texto: d.texto, t: 0, dur: d.dur, feito: 0, de: 0, x0: p.x, z0: p.z, ...p }; Vida.evento = E;
    ultimo = k; contagem++;
    E.pub = { tipo: E.tipo, chave: k, nome: E.nome, texto: E.texto, dur: E.dur, fim: G.t + E.dur, ...(p.segue ? {} : { x: p.x, y: p.y, z: p.z }) }; d.ini(E);
    Bus.emit('evento-mundo', E.pub);
    if (E.pip) Grupo.insiste(4.9, () => ev !== E || E.vale && !E.vale() || Grupo.silencio() && Grupo.falaPip(E.pip, 'surpreso'));
    if (!p.segue) Grupo.olhaPip({ x: p.x, y: p.y + 2, z: p.z }, 9); return E;
  }
  function encerra(ok = false, quieto) {
    const E = ev; if (!E) return; const d = EV[E.chave]; ev = null; Vida.evento = null; E.pub.acabou = true; E.exito = ok;
    try { d.fim(E, ok); } catch (e) { console.error('fim de ' + E.chave, e); } prox = rnd(260, 440);
    Bus.emit('evento-fim', { tipo: E.tipo, chave: E.chave, exito: ok });
    Bus.emit('evento-mundo', { tipo: E.tipo, chave: E.chave, acabou: true, exito: ok, dur: .1 }); if (quieto) return;
    const t = ok || d.sempre ? d.bom : d.ruim;
    if (ok && !d.sempre) {
      faixa({ tipo: 'vitoria', alto: E.nome, titulo: t, sub: '', dur: 4.2 }); for (const e of Grupo.membros) Grupo.ganha(e.comp, 2.5);
    } else G.aviso(t, ok ? 'bom' : 'info');
  }
  function sorteiaEvento() {
    const P = G.player, L = [];
    for (const k in EV) {
      const d = EV[k]; if (k === ultimo || (d.noite && !noite) || (d.dia && noite) || G.dim !== 0) continue;
      if (k === 'lua_rubra' && Math.random() > .3) continue; L.push([k, d.peso * (.35 + Math.random())]);
    }
    L.sort((a, b) => b[1] - a[1]); for (const [k] of L) if (inicia(k)) return true; return false;
  }
  // Perto de uma arena, no meio de uma escolta ou de uma cena marcada, o mundo espera a vez dele
  function ocupado(P) {
    const h = H(); if (h && h.escoltas && Object.values(h.escoltas).some(c => c && c.escolta && !c.escolta.fora)) return true;
    return W.gen.lug.some(l => /^(arena|cidadela|portao)/.test(l.key) && hip(l.x - P.x, l.z - P.z) < (l.r || 30) + 45);
  }
  function agenda(dt) {
    if (!auto() || ev || !livreE() || Criativo.semEvento) return; const P = G.player; if (!pode() || ocupado(P)) { prox = Math.max(prox, 14); return; } prox -= dt;
    if (noite && G.dim === 0 && hora > .8 && G.dias - festaDia >= 2 && prox > 14 && EV.festival.onde(P)) prox = 14; if (prox > 0) return;
    if (!sorteiaEvento()) prox = 26;
  }
  function andaEvento(dt) {
    const E = ev; if (!E) return; if (G.chefe && !E.fecha) { E.exito = false; return encerra(false, true); } if (G.state !== 'jogo') return; E.t += dt;
    const d = EV[E.chave]; d.anda(E, dt); if (ev !== E) return;
    if (!E.segue && E.chave !== 'baleia' && hip(G.player.x - E.x, G.player.z - E.z) > 260) return encerra(false, true);
    if (E.t > E.dur && !E.fecha) encerra(!!d.sempre);
  }

  // ============================== ligações com o jogo ==============================
  const ocupada = m => [...camas.values()].some(e => { const c = e.rv && e.rv.cama; return c && hip(c.x - m.x, c.z - m.z) < 1.2 && abs(c.y - m.y) < 1; });
  const camasPerto = (g, P) => {
    if (sono || bol) return [];
    return W.marcasPerto(P.x, P.z, 2.6, 'cama').filter(m => abs(m.y - P.y) < 1.4 && KIND[Math.max(0, W.em(m.x, m.y, m.z))] === K.BED && !ocupada(m)).map(
      m => ({ rotulo: noite ? 'Dormir' : 'Descansar', nome: 'Cama', x: m.x, y: m.y + .6, z: m.z, raio: 2.4,
        prio: abs(angDif(Math.atan2(P.x - m.x, P.z - m.z), P.yaw)) < .7 ? 2.3 : .7, usa: () => dorme(m.x, m.y, m.z) })
    );
  };
  const provedor = (g, P) => { if (!ev || !EV[ev.chave].inter || bol || sono) return []; const c = EV[ev.chave].inter(ev, P); return c ? [c] : []; };
  function limpa() {
    for (const v of viaj) for (const e of [...v.g, v.carroca, v.puxa]) if (e) e.fora = true; viaj.length = 0; camas.clear(); ev = null; Vida.evento = null;
    bol = null; if (gLan) gLan.L.length = 0; luaK = 0; tEstrada = 5;
    if (sono) { sono = null; Vida.dormindo = false; if (veuS) veuS.className = ''; if (G.player) { G.player.corpoYawDono = false; Grupo.veste(null); } }
  }
  const mxc = (a, b, k) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k; };
  Reg.programas.push(() => [[VL, FL], [VG, FG]]);
  Reg.sistema.push({ nome: 'vida', ordem: 63,
    inicia(g) {
      G = g; W = g.world; const st = document.createElement('style'); st.textContent = CSS_SONO; document.head.append(st); preparaLan(g.R);
      for (const p of [provedor, camasPerto]) { Grupo.provedores.push(p); if (typeof Interacao !== 'undefined' && Interacao.provedor) Interacao.provedor(p); }
      Bus.on(
        'morreu',
        (q, de) => {
          if (!ev || ev.chave !== 'lua_rubra' || !q || q.time !== 'monstro' || !de || !(de === G.player || de.comp)) return; ev.feito++;
          if (Math.random() < .5) G.ents.solta('essencia_sombra', 1, q.x, q.y + .5, q.z);
          if (
            typeof RPG !== 'undefined' && RPG.saque && RPG.solta && Math.random() < .5
          ) try { RPG.solta(RPG.saque(q, q.nivel || 1), q.x, q.y + .5, q.z); } catch (e) {}
        }
      );
    },
    novo(g) {
      G = g; W = g.world; limpa(); prox = 240 + Math.random() * 80; ultimo = ''; luaDia = -1; festaDia = -9; boatos.clear(); rotasDe = null;
    }, saiDim() { if (ev) encerra(false, true); limpa(); },
    salva() { return { prox: Math.round(prox), ultimo, luaDia, festaDia, boatos: [...boatos].slice(-40) }; }, carrega(g, s) {
      prox = Math.max(60, s.prox || 200); ultimo = s.ultimo || ''; luaDia = s.luaDia ?? -1; festaDia = s.festaDia ?? -9;
      for (const b of s.boatos || []) boatos.add(b);
    },
    usaBloco(g, uso, h) { if (uso !== 'cama') return false; dorme(h.x, h.y, h.z); return true; },
    controla() { return !!(sono || bol || ev && ev.fecha); }, camera(g, dt) { return sono ? camSono(dt) : null; },
    ceu(g, s) {
      W = g.world; hora = g.time; noite = hora > .77 || hora < .23; chove = typeof Clima !== 'undefined' ? Clima.chove || 0 : 0;
      const al = ev && ev.chave === 'lua_rubra' ? ev.k || 0 : 0; if (luaK > al) luaK = Math.max(al, luaK - .004); else luaK = al;
      const k = luaK * (s.night || 0); if (k < .01 || g.dim !== 0) return; mxc(s.zen, [.022, .001, .005], k * .95); mxc(s.mei, [.075, .004, .009], k * .95);
      mxc(s.hor, [.27, .020, .016], k * .95); mxc(s.opo, [.15, .010, .014], k * .95); mxc(s.nad, [.10, .006, .010], k * .9);
      mxc(s.sun, [.62, .070, .050], k * .95); mxc(s.amb, [.150, .038, .052], k * .85); s.tom = [1 + .08 * k, 1 - .10 * k, 1 - .10 * k];
    },
    atualiza(g, dt) {
      G = g; W = g.world; if (!G.ready || G.state === 'titulo') return; if (sono) andaSono(dt); vivePovo(dt); viveEstrada(dt); andaEvento(dt);
      if (gLan && gLan.L.length && G.t % 2 < dt) gLan.L = gLan.L.filter(l => G.t - l[3] < 150);
    },
    desenha(g, R, cam) {
      if (bol && G.state !== 'menu') andaBolha(Math.min(.05, G.t - (bol.g ?? G.t))), bol && (bol.g = G.t);
      if (ev && EV[ev.chave].desenha) EV[ev.chave].desenha(ev, cam);
      if (luaK > .02 && g.dim === 0 && noite && g.sky.moon[1] > .06) {
        const m = g.sky.moon, D = 170, c = Fx.cel.disco;
        R.letreiro(m[0] * D, m[1] * D, m[2] * D, D * .1445, D * .1445, c, [.80, .035, .025, .74 * luaK * smooth(.06, .16, m[1])], false);
        R.letreiro(m[0] * D, m[1] * D, m[2] * D, D * .62, D * .62, Fx.cel.brilho, [.55 * luaK, .05 * luaK, .045 * luaK, 1], true);
      }
    },
    devagar(g, dt) { if (!G.ready || G.state === 'titulo') return; agenda(dt); } });

  return {
    evento: null, dormindo: false, get naBolha() { return !!bol; }, inicia, encerra, dorme, lanternas, pode, viajantes: viaj, nomes: Object.keys(EV),
      hostilPerto, get prox() { return prox; },
    set prox(v) { prox = v; }
  };
})();
