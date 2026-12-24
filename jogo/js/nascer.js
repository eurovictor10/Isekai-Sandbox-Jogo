// Isekai Sandbox — nascimento de criaturas: fauna e monstros por bioma, hora e lugar, ninhos das obras, soldados do reino, elites e o céu vivo.
'use strict';
/* COMO USAR (tudo pendurado em IA)
   IA.nasce(tipo, x, y, z, n, { raio, nivel, elite, alvo, ...opções da entidade }) → lista de entidades, com o nível da região
   IA.elite(ent)            transforma em elite (nome próprio, aura, um dom) · IA.nivelEm(x, z) → nível da região
   IA.soldado(marca)        cria o guarda de uma marca 'soldado' · IA.perigo  multiplica os monstros da noite (eventos podem mexer)
   Bus 'ninho-limpo'(marca) quando o último bicho de um ninho cai */
(() => {
  const { cos, sin: sen, hypot: hyp, floor: piso, abs, random: R, PI } = Math, TAU = PI * 2, temFx = () => typeof Fx !== 'undefined';
  let G = null, W = null, tick = 0, perigo = 1, fimPerigo = 0, enchendo = 0, avisouNoite = -1;
  const ult = [0, 0], NINHOS = new Map(), GUARDAS = new Map(), CAIDOS = new Map(), SURGE = [], ELITES = [], CEU = { baleiaT: 0, dragaoT: 0, rotas: new Map() };
  const MIUDO = new Set(['passaro', 'borboleta', 'peixe', 'carpa']), NA_CIDADE = MIUDO,
    PROPRIO = new Set(['baleia', 'dragao_longo', 'arraia_celeste', 'dragao']);
  // Nível de região a partir do qual cada família aparece com peso cheio
  const DIF = {
    gosma: 1, lebre: 1, goblin: 2, lobo: 2, sombra: 2, lanterna: 3, esqueleto: 3, aranha: 4, escorpiao: 5, golem: 6, serpe: 6, automato: 7, olho: 8,
    diabrete: 8, yeti: 8, cultista: 8, cavaleiro: 11, dragao: 12, ruido: 1
  };
  const dimKey = () => DIMS[G.dim].key, noite = () => IA.noite || 0, fam = t => t.split('_')[0];
  const cidadesDe = () => Atlas.lugares(W.seed, G.dim);

  // ================= região: bioma, nível, proteção =================
  function regiao(x, z) { W.gen.col(piso(x), piso(z), W.gcol); return (BIOMAS[W.gcol.d] || {}).key; }
  // Em Auren o perigo cresce com a distância de Alvorada; em volta dela há um cinturão manso até uns 340 blocos
  const baseEm = d => d < 340 ? 1 + Math.max(0, d - 200) / 140 : 2 + (d - 340) / 80;
  function nivelEm(x, z) {
    const P = G.player, d = hyp(x, z), base = G.dim === 0 ? baseEm(d) : G.dim === DIM.abismo ? 14 : G.dim === DIM.astral ? 12 : G.dim === DIM.eco ? 20 : 1;
    if (berco(x, z)) return clamp(Math.round(base), 1, Math.max(1, P.nivel));
    const n = Math.max(1, Math.round(Math.max(base * .8, lerp(base, Math.max(base, P.nivel - 1), .6))));
    return G.dim === 0 && P.nivel < 5 && d < 520 ? Math.min(n, P.nivel + 1) : n;
  }
  // Berço: perto de Alvorada, enquanto o jogador é novato, só surge o que um novato vence
  const berco = (x, z) => G.dim === 0 && G.player.nivel < 5 && hyp(x, z) < 340;
  const NO_BERCO = {                                                             // família: [distância mínima de Alvorada, tamanho do bando, só à noite]
    gosma: [0, 2, 0], goblin: [255, 1, 0], sombra: [150, 2, 1], lanterna: [220, 1, 1], esqueleto: [270, 1, 1], lobo: [300, 2, 1]
  };
  // 2 = dentro de cidade ou vila (só miudezas) · 1 = na beira ou dentro de outra obra (sem monstros soltos) · 0 = mato
  const MANSAS = /^(vila|estalagem|moinho|caravana|santuario|termas|acampamento$|farol|casa_bruxa|ponte|torre_vigia|jardim)/;
  function protecao(x, z) {
    for (const p of cidadesDe()) { const d = hyp(x - p.x, z - p.z); if (p.reino && d < p.r + 4) return 2; if (d < p.r + (p.reino ? 20 : 4)) return 1; }
    for (const o of W.obras.values()) if (MANSAS.test(o.key)) { const d = hyp(x - o.x, z - o.z), r = raioO(o); if (d < r) return 2; if (d < r + 14) return 1; }
    return 0;
  }
  const carregado = (x, z) => !!W.chunk(piso(x), piso(z));
  // O jogador veria algo surgir aqui?
  function visivel(x, y, z, alem = 74) {
    const c = G.cam0, f = G.camDir, dx = x - c[0], dy = y - c[1], dz = z - c[2], d = hyp(dx, dy, dz) || 1; if (d > alem) return false; if (d < 7) return true;
    if ((dx * f[0] + dy * f[1] + dz * f[2]) / d < .5) return false; return W.livre(c[0], c[1], c[2], x, y, z); }

  // ================= criar =================
  function surge(e, t = .8) { e._al = e.alfa; e.alfa = 0; e._st = t; SURGE.push(e); return e; }
  function cria1(tipo, x, y, z, o = {}) {
    const { nivel, elite, alvo, raio, ...op } = o, e = G.ents.cria(tipo, x, y, z, op); if (!e) return null; e.solto = 1;
    if (e.time === 'monstro' || e.def.comp && e.def.golpes && e.def.golpes.length) IA.nivela(e, nivel || nivelEm(x, z)); surge(e); if (elite) fazElite(e);
    if (alvo) IA.alerta(e, alvo); return e;
  }
  // O corpo cabe ali, em chão firme e seco (folha de copa não conta como chão)?
  function cabe(d, x, y, z) {
    const w = (d.w ?? .4) * 1.05, h = d.h ?? 1; if (W.hit(x, y + .03, z, w, h)) return false; if (d.voa) return true;
    const c = W.em(x, y - .5, z), b = W.em(x, y + .2, z);
    return c > 0 && !!SOLID[c] && !FOFO[c] && !(b > 0 && LIQ[b]);
  }
  // Procura lugar para o i-ésimo do bando em volta do ponto; null se não há
  function vagaPerto(d, x, y, z, r, alt) {
    for (let k = 0; k < 12; k++) {
      const a = R() * TAU, q = rnd(1.1 + (d.w || .3), r + 1), X = piso(x + cos(a) * q) + .5, Z = piso(z + sen(a) * q) + .5,
        Y = d.voa ? y + rnd(-.8, .8) : IA.chao(X, Z, y + [0, 0, 1, 2, 3, -1][k % 6], alt);
      if (Y !== null && cabe(d, X, Y, Z)) return [X, Y, Z];
    }
    return null;
  }
  function nasce(tipo, x, y, z, n = 1, o = {}) {
    const L = [], d = Reg.bicho[tipo]; if (!d) { console.error('nasce: bicho não existe: ' + tipo); return L; }
    const r = o.raio ?? 1.6 + n * .55, alt = Math.max(1, Math.ceil((d.h || 1) - .2)), agua = d.nasce && d.nasce.agua;
    for (let i = 0; i < n; i++) {
      let p = [x, y, z];
      if (agua) { if (i) p = [x + rnd(-.8, .8), y, z + rnd(-.8, .8)]; } else if (i || !cabe(d, x, y, z)) p = vagaPerto(d, x, y, z, r, alt) || (i ? null : p);
      if (!p) continue;
      const e = cria1(tipo, p[0], p[1] + (d.voa ? 0 : .02), p[2], { ...o, elite: i === 0 && o.elite }); if (e) L.push(e);
    }
    return L;
  }

  // ================= elites =================
  const NOMES = {
    lobo: ['Presa-Cinza', 'Três-Luas', 'Uivante', 'Lamento', 'Garoa'],
    goblin: ['Zurrapa', 'Mandrico', 'Beliscão', 'Tranqueira', 'Muxoxo'],
    gosma: ['Bololô', 'Gelatão', 'Melequim', 'Pudim'],
    esqueleto: ['Sem-Tumba', 'Ossudo', 'Velho Capitão', 'Chocalho'],
    sombra: ['Vulto Primeiro', 'Meia-Noite', 'Ausência', 'Sussurro'],
    aranha: ['Fiandeira', 'Oito-Agulhas', 'Dona Teia'],
    escorpiao: ['Agulha do Sol', 'Rei das Dunas', 'Ferrão'],
    yeti: ['Avalanche', 'Avô da Neve', 'Barba-Gelo'],
    golem: ['Pedra Que Lembra', 'Vigia Antigo', 'Runa-Mãe'],
    automato: ['Unidade Zero', 'Caldeira Louca', 'Parafusão'],
    cultista: ['Irmã Cinza', 'Irmão Sem Rosto', 'Voz do Rasgo'],
    cavaleiro: ['Sir Ninguém', 'Juramento Quebrado', 'Capitão Vazio'],
    olho: ['Insônia', 'Pálpebra', 'O Que Vê'],
    diabrete: ['Fagulha', 'Capetinha', 'Brasa Viva'],
    serpe: ['Rasga-Nuvem', 'Escama de Cobre', 'Viúva do Vento'],
    lanterna: ['Candeia', 'Fogo-Fátuo', 'Última Luz'],
    ruido: ['Canal Morto', 'Interferência', 'Sinal Perdido']
  };
  const DONS = [
    { k: 'veloz', t: 'Veloz', cor: [.45, 1, .85], faz(e) { e.vel *= 1.32; } },
    { k: 'colossal', t: 'Colossal', cor: [1, .8, .4], faz(e) {
      e.escala *= 1.22; e.w *= 1.15; e.h *= 1.15; e.hpMax = Math.round(e.hpMax * 1.35); e.hp = e.hpMax;
    } },
    { k: 'flamejante', t: 'em Chamas', cor: [1, .42, .14], elem: 'fogo', faz() {} },
    { k: 'gelido', t: 'da Geada', cor: [.45, .82, 1], elem: 'gelo', faz() {} },
    { k: 'trovejante', t: 'do Trovão', cor: [1, .88, .3], elem: 'raio', faz(e) { e.vel *= 1.1; } },
    { k: 'voraz', t: 'Voraz', cor: [1, .3, .5], faz(e) { e.voraz = .5; } },
    { k: 'couracado', t: 'de Ferro', cor: [.75, .8, 1], faz(e) { e.defesa += 7; if (e.mente) e.mente.defB = e.defesa; } }
  ];
  function fazElite(e) {
    if (!e || e.elite && e.dom) return e;
    const d = sorteia(DONS.filter(q => q.elem !== (e.elem || e.def.elem) || !q.elem)), L = NOMES[fam(e.tipo)] || [e.def.nome];
    IA.nivela(e, (e.nivel || 1) + 1, 1); e.dom = d.k; e.corDom = d.cor; e.elemElite = d.elem; e.nome = `${sorteia(L)}, ${e.def.nome.split(' ')[0]} ${d.t}`;
    e.escala *= 1.22; e.w *= 1.12; e.h *= 1.18; if (e.mente) e.mente.alt = clamp(Math.ceil(e.h - .15), 1, 4); d.faz(e); ELITES.push(e); return e;
  }
  function aura(e, dt) {
    if (!temFx()) return; const P = G.player, d = (e.x - P.x) ** 2 + (e.z - P.z) ** 2; if (d > 2500 || e.oculto || e.alfa < .3) return;
    const c = e.corDom, w = e.w * 1.5 + .2; e._au = (e._au || 0) - dt; e._ac = (e._ac || 0) - dt;
    if (!e.mente || !e.mente.g) { const k = .1 + .07 * sen(G.t * 3.2 + e.ph); e.brilho = [c[0], c[1], c[2], k]; }
    if (e._ac <= 0) { e._ac = 1.5; Fx.onda(e.x, e.y + .12, e.z, { raio: w * 2.1, cor: c, dur: 1.1, larg: .22 }); }
    if (e._au <= 0) {
      e._au = .07; const a = R() * TAU, k = w * rnd(.6, 1.15);
      Fx.parte({
        x: e.x + cos(a) * k, y: e.y + rnd(0, .5), z: e.z + sen(a) * k, vy: rnd(1, 2.4), vx: -sen(a) * .7, vz: cos(a) * .7, vida: rnd(.6, 1.1),
        tam: rnd(.1, .22), tam2: 0, cor: c, cel: 'brilho', soma: 1, nucleo: .6, forca: 1.8
      });
    }
  }

  // ================= fauna e monstros soltos =================
  let QTD = {};                                                                  // quantos de cada tipo andam soltos por perto
  function conta() { QTD = {}; for (const e of G.ents.list) if (e.solto && !e.morto && !e.fora && !e.ninho) QTD[e.tipo] = (QTD[e.tipo] || 0) + 1; }
  const TETO = () => {
    const k = { min: .35, baixa: .6, media: .85 }[Graf.v('vida')] || 1, n = noite(), P = G.player, b = berco(P.x, P.z), am = Juntos.on ? Juntos.corpos().filter(e => hyp(e.x - P.x, e.z - P.z) < 80).length : 0;   // com amigos por perto há mais monstros, até o dobro e meio
    return { hostil: Math.round((b ? 5 + n * 4 : 10 + n * 7) * k * (n > .4 ? perigo : 1) * Math.min(2.5, 1 + am * .15)), bicho: Math.round(17 * k), miudo: Math.round(14 * k) };
  };
  // Rebanhos maiores que o da ficha, para se ver de longe: [mínimo, máximo, quantos ao todo]
  const REBANHO = { nuvelha: [4, 7, 12], cervo_lume: [2, 4, 6], lebre_lume: [2, 4, 7] };
  function sorteiaTipo(grupo, bio, zona, agua, d0) {
    let s = 0, r = null; const n = noite(), dia = n < .5, dk = dimKey();
    for (const k in Reg.bicho) {
      const d = Reg.bicho[k], q = d.nasce; if (!q || PROPRIO.has(k) || q.so || q.biomas && !q.biomas.includes(bio) || q.dims && !q.dims.includes(dk)) continue;
      if (dk === 'auren' && !(dia ? q.dia : q.noite)) continue;
      const g = (d.time || 'monstro') === 'monstro' ? 'hostil' : MIUDO.has(k) ? 'miudo' : 'bicho', ha = QTD[k] || 0,
        max = REBANHO[k] ? REBANHO[k][2] : k === 'gosma' ? (zona > 2 ? 4 : 6) : q.max || 6;
      if (g !== grupo || !!q.agua !== !!agua || q.caverna && !q.noite && !q.dia || ha >= max) continue; let p = q.peso || 1;
      if (g === 'hostil') {
        const f = DIF[fam(k)] || 1, z = zona + (dia ? 0 : 1.5), B = d0 !== undefined && NO_BERCO[fam(k)];
        if (d0 !== undefined) { if (!B || d0 < B[0] || B[2] && dia || k === 'gosma_gigante' || k === 'lobo_sombrio') continue; if (k !== 'gosma') p *= .5; }
        else {
          if (z < f) p *= z < f - 2.5 ? .015 : .22; if (k === 'gosma_gigante' && zona < 3) p *= .15; if (k === 'gosma') p *= zona > 8 ? .3 : zona > 2 ? .5 : 1;
        }
      }
      p /= 1 + ha * .45; s += p; if (R() * s < p) r = k;                         // o que já anda por perto dá a vez a outro
    }
    return r;
  }
  function tentaSolto(grupo) { for (let i = 0; i < 9; i++) { const L = tenta1(grupo); if (L && L.length) return L; } return null; }
  // Onde: a fauna surge à frente de quem caminha, ao longe, para haver o que ver; os monstros, atrás de uma dobra do terreno
  function onde(grupo) {
    const P = G.player, v = hyp(P.vx || 0, P.vz || 0), rumo = v > 1.5 ? Math.atan2(-P.vx, -P.vz) : P.yaw, k = R();
    if (grupo === 'miudo') return [R() < .6 ? rumo + rnd(-1.2, 1.2) : R() * TAU, rnd(16, 42)];
    if (enchendo > 0) return [k < .45 ? rumo + rnd(-1, 1) : R() * TAU, grupo === 'bicho' ? rnd(16, 58) : rnd(34, 70)];
    if (grupo === 'bicho') return k < .78 ? [rumo + rnd(-.8, .8), rnd(30, 66)] : [R() * TAU, rnd(24, 54)];
    return k < .55 ? [rumo + rnd(-1.2, 1.2), rnd(36, 74)] : [R() * TAU, rnd(30, 62)];
  }
  // Topo do chão numa coluna. Em mundo com teto (Abismo) procura o piso na altura do jogador, não a rocha de cima
  function solo(x, z) {
    if (!DIMS[G.dim].fechado) return W.top(x, z); const y0 = piso(G.player.y), ar = y => { const b = W.get(x, y, z); return b >= 0 && !SOLID[b]; };
    for (let y = y0 + 16, vao = 0; y > Math.max(2, y0 - 30); y--) { if (ar(y)) { vao++; continue; } if (vao > 2 && W.get(x, y, z) > 0) return y; vao = 0; }
    return -1;
  }
  function tenta1(grupo) {
    const P = G.player, miudo = grupo === 'miudo', bicho = grupo === 'bicho', hostil = grupo === 'hostil', [a, D] = onde(grupo);
    const x = piso(P.x - sen(a) * D) + .5, z = piso(P.z - cos(a) * D) + .5; if (!carregado(x, z)) return;
    const bio = regiao(x, z), prot = protecao(x, z), t = solo(piso(x), piso(z)); if (t < 2 || prot && hostil || prot === 2 && !miudo) return;
    const zona = nivelEm(x, z), b = W.get(piso(x), t + 1, piso(z)); let y = t + 1, agua = false; if (b > 0 && LIQ[b] === 2) return;
    if (b > 0 && LIQ[b] === 1) {
      let f = 1; while (f < 24 && LIQ[Math.max(0, W.get(piso(x), y + f, piso(z)))] === 1) f++; if (f < 2) return; agua = true; y += rnd(.2, f - 1.1);
    } else { const c = W.get(piso(x), t, piso(z)); if (KIND[c] === K.FENCE || KIND[c] === K.SLOPE || abs(y - P.y) > 34) return; }
    const novato = hostil && berco(x, z), k = sorteiaTipo(grupo, bio, zona, agua, novato ? hyp(x, z) : undefined);
    if (!k || !NA_CIDADE.has(k) && prot === 2) return;
    const d = Reg.bicho[k], q = d.nasce, n = noite(); if (q.ceu) y += rnd(8, 16); else if (d.voa && !agua) y += k === 'passaro' ? 0 : rnd(.8, 1.8);
    if (!agua && !cabe(d, x, y, z) || bicho && !agua && aberto(piso(x), y, piso(z)) < 6) return;
    // surgir à vista só ao longe (some no ar da distância) ou enquanto a região ainda está sendo povoada
    const ve = visivel(x, y + 1, z, miudo ? 13 : 90); if (ve && !(enchendo > 0 ? D > (bicho ? 16 : 34) : D > (bicho ? 44 : 60))) return;
    if (hostil && P.nivel < 3 && P.spawn && hyp(x - P.spawn[0], z - P.spawn[2]) < 46) return;
    const reb = REBANHO[k], g = reb || q.grupo || [1, 1], teto = novato ? NO_BERCO[fam(k)][1] : reb ? reb[2] : q.max || 6,
      verde = hostil && zona + n * 1.5 < (DIF[fam(k)] || 1);
    let m = verde && !novato ? 1 : Math.min(rndi(g[0], g[1]) + (n > .5 && hostil && R() < .35 ? 1 : 0), teto);
    if (hostil && P.nivel < 4 && hyp(x, z) < 520) m = Math.min(m, 2);
    const elite = hostil && !novato && P.nivel > 2 && zona > 1 && (d.xp || 0) >= 13 && R() < (.035 + n * .06) * perigo;
    const L = nasce(k, x, y, z, m, { elite, nivel: novato ? zona : Math.max(1, zona + rndi(-1, 1) + (n > .6 ? 1 : 0)) });
    if (ve && enchendo <= 0) for (const e of L) e._st = 2.6;
    return L;
  }
  // Quantas das 9 casas em volta estão sem planta alta: bicho no meio do capinzal ninguém vê
  function aberto(x, y, z) { let n = 0; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) if (W.get(x + i, y, z + k) === 0) n++; return n; }
  // Debaixo da terra: esqueletos, aranhas, golens e gosmas nos salões escuros
  function tentaCaverna() {
    const P = G.player; let x, z, y = null;
    for (let i = 0; i < 14 && y === null; i++) {
      const a = R() * TAU, D = rnd(11, 36); x = piso(P.x + cos(a) * D) + .5; z = piso(P.z + sen(a) * D) + .5; if (!carregado(x, z)) continue; const S = [];
      for (let q = piso(P.y) + 11, vao = 0; q > Math.max(3, P.y - 15); q--) {     // pisos de salão na altura do jogador
        const b = W.get(piso(x), q, piso(z)); if (b === 0) { vao++; continue; } if (vao > 2 && b > 0 && SOLID[b]) S.push(q + 1); vao = 0;
      }
      if (!S.length) continue; const q = sorteia(S), L = W.light(x, q + .5, z);
      if (L[3] < .1 && Math.max(L[0], L[1], L[2]) < .45 && !visivel(x, q + 1, z, 60)) y = q;
    }
    if (y === null || protecao(x, z) === 2) return;
    const zona = nivelEm(x, z) + 1, dk = dimKey(), bio = regiao(x, z); let s = 0, r = null;
    for (const k in Reg.bicho) {
      const d = Reg.bicho[k], q = d.nasce;
      if (!q || !q.caverna && k !== 'gosma' || q.dims && !q.dims.includes(dk) || k !== 'esqueleto' && q.biomas && !q.biomas.includes(bio) && R() < .7) continue;
      const f = DIF[fam(k)] || 1, p = (k === 'gosma' ? 2.5 : q.peso || 1) * (zona < f - 2 ? .1 : 1); if ((QTD[k] || 0) >= (q.max || 6)) continue; s += p;
      if (R() * s < p) r = k;
    }
    if (r) nasce(
      r, x, y, z, rndi(...(Reg.bicho[r].nasce.grupo || [1, 2])), { nivel: P.nivel < 4 ? Math.max(1, P.nivel) : zona, elite: P.nivel > 3 && R() < .05 });
  }
  const subsolo = () => { const P = G.player; return G.dim === 0 && W.light(P.x, P.y + 1, P.z)[3] < .05 && W.top(piso(P.x), piso(P.z)) > P.y + 6; };
  function povoa() {
    const T = TETO(), P = G.player; if (G.dim === DIM.palco) return; const titulo = G.state === 'titulo', cav = subsolo(); let h = 0, b = 0, m = 0;
    for (const e of G.ents.list) if (e.solto && !e.morto && !e.ninho && !e.ceu) {
      if (cav && abs(e.y - P.y) > 16) continue; if (e.time === 'monstro') h++; else if (MIUDO.has(e.tipo)) m++; else b++; }
    if (h + b + m > 46) return; conta(); const v = enchendo > 0 ? 6 : 1; if (enchendo > 0) enchendo--;
    for (let i = 0; i < v; i++) {
      if (cav) { if (!Criativo.semMonstro && h < (P.nivel < 4 ? 4 : 9) && R() < .7) tentaCaverna(); break; }
      if (!titulo && !Criativo.semMonstro && h < T.hostil && R() < (noite() > .5 ? .55 : .3)) h += (tentaSolto('hostil') || []).length;
      if (Criativo.semBicho) continue; if (b < T.bicho && R() < .55) b += (tentaSolto('bicho') || []).length; if (m < T.miudo && R() < .6) m += (tentaSolto('miudo') || []).length;
      if (i % 2) conta();
    }
  }
  function recolhe() {
    const P = G.player, cav = subsolo(), dia = noite() < .5, anda = hyp(P.vx || 0, P.vz || 0) > 2; for (const e of G.ents.list) {
      if (!e.solto || e.morto || e.fora || e.ceu || e.montado || e.dono || e.remoto) continue;
      if (abs(e.y - P.y) > (cav ? 20 : 30) && !e.voa && !e.guarda && e.alvo !== P && e.time !== 'reino' && (cav || e.y < P.y - 30) && R() < .3
      ) { e.fora = true; continue; }
      const d = hyp(e.x - P.x, e.z - P.z), lim = e.ninho || e.guarda ? 118 : MIUDO.has(e.tipo) ? 62 : e.time === 'neutro' ? 84 : 96;
      if (d > lim && !(e.alvo === P && d < 130)) { e.fora = true; continue; }
      if (e.ninho || e.guarda || e.alvo || e.elite || e.missao || e.evento || d < 26) continue;
      // quem ficou para trás de quem caminha dá lugar ao que vem pela frente
      if (d > (e.time === 'neutro' ? 40 : 54) && anda && (e.x - P.x) * P.vx + (e.z - P.z) * P.vz < 0 && R() < .2 && !visivel(e.x, e.y + 1, e.z, 200)
      ) { e.fora = true; continue; }
      const q = e.def.nasce;
      if (q && G.dim === 0 && (dia ? !q.dia : !q.noite) && !(e.def.comp || {}).some && R() < .12 && !visivel(e.x, e.y + .5, e.z)) e.fora = true;
      else if (d > 58 && e.idade > 100 && R() < .02 && !visivel(e.x, e.y + 1, e.z)) e.fora = true;
    }
  }

  // ================= caçadas da noite =================
  // Quem anda no escuro é farejado: de tempos em tempos um grupo vem até a beira da vista do jogador. Perto de gente, de dia ou no subsolo, não
  const FARO = /^(sombra|lobo|esqueleto|goblin|aranha|ruido|olho|diabrete|cultista|cavaleiro)/; let proxCaca = 0;
  function cacada() {
    const P = G.player, escuro = G.dim === 0 ? noite() > .6 && !subsolo() : G.dim === DIM.eco || G.dim === DIM.abismo;
    if (!escuro || G.state !== 'jogo' || Criativo.semMonstro || Criativo.paz || G.chefe || P.fly || protecao(P.x, P.z)) { proxCaca = Math.max(proxCaca, G.t + 14); return; }
    if (G.t < proxCaca) return;
    const manso = berco(P.x, P.z),
      L = G.ents.list.filter(e => e.time === 'monstro' && e.solto && !e.ninho && !e.morto && !e.alvo && !e.oculto && FARO.test(e.tipo) && abs(e.y - P.y) < 16);
    if (G.ents.list.some(e => e.time === 'monstro' && e.alvo === P)) { proxCaca = G.t + 12; return; }
    const d = e => hyp(e.x - P.x, e.z - P.z), a = L.filter(e => d(e) > 20 && d(e) < 78).sort((p, q) => d(p) - d(q))[0]; if (!a) { proxCaca = G.t + 5; return; }
    const max = manso ? 1 : 2 + (P.nivel > 5 ? 1 : 0) + (perigo > 1 ? 1 : 0),
      grupo = [a, ...L.filter(e => e !== a && fam(e.tipo) === fam(a.tipo) && hyp(e.x - a.x, e.z - a.z) < 18)].slice(0, max);
    const k = Math.max(0, 1 - 9 / d(a)); for (const e of grupo) IA.fareja(e, e.x + (P.x - e.x) * k + rnd(-3, 3), P.y, e.z + (P.z - e.z) * k + rnd(-3, 3), 30);
    proxCaca = G.t + (manso ? rnd(90, 140) : rnd(40, 75)) / Math.sqrt(perigo);
  }

  // ================= ninhos marcados nas obras =================
  function ninhos() {
    const P = G.player; for (const m of W.marcasPerto(P.x, P.z, 70, 'ninho')) {
      const d = Reg.bicho[m.bicho]; if (!d) continue; let s = NINHOS.get(m.id); if (!s) NINHOS.set(m.id, s = { mortos: 0, limpo: -1, L: [] });
      if (Juntos.on && Juntos.ninhoDeOutro(m.id)) continue;
      if (s.limpo >= 0) { if (G.dias < s.limpo) continue; s.limpo = -1; s.mortos = 0; } s.L = s.L.filter(e => !e.fora && !e.morto);
      const falta = (m.n || 1) - s.mortos - s.L.length; if (falta <= 0 || s.L.length) continue;
      // sombra não nasce ao sol; ossada de ruína aguenta
      const D = hyp(m.x - P.x, m.z - P.z, (m.y - P.y) * 1.5);
      if (D > 66 || !carregado(m.x, m.z) || !carregado(m.x + 6, m.z + 6) || !carregado(m.x - 6, m.z - 6)) continue;
      if (D < 24 && visivel(m.x, m.y + 1, m.z) && G.t - (s.t || -99) < 20) continue;
      if (G.dim === 0 && noite() < .3 && (d.comp || {}).some === 'dia' && W.light(m.x, m.y + 1, m.z)[3] > .5) continue;
      s.t = G.t; const zona = nivelEm(m.x, m.z) + (m.manso ? 0 : 1), r = Math.max(1.5, (m.r || 4) * .8);
      const L = nasce(m.bicho, m.x, m.y, m.z, falta, {
        raio: r, nivel: zona, elite: !m.manso && (m.n || 1) >= 3 && s.mortos === 0 && h01(piso(m.x), 7, piso(m.z), W.seed) < .4
      });
      for (const e of L) {
        e.ninho = m.id; e.marcaN = m; e.firme = 1; if (D < 24) { e._st = 1.6; if (temFx() && !m.manso) Fx.solta('sombra', e.x, e.y + .6, e.z, { n: 1.5 }); }
      }
      s.L = L;
    }
  }

  // ================= soldados =================
  const TERRA = {
    solaria: 'de Solária', hana: 'de Hanamori', sylva: 'de Sylvaren', nivea: 'de Nívea', forja: 'de Brasaforja', miragem: 'de Miragem', zefira: 'de Zéfira'
  };
  const GIRADAS = /^(cristalia|engrena|safira|zefira)/;                          // nestas cidades a rota da ronda gira junto com a marca
  // Para onde um guarda parado olha: a direção mais aberta, de preferência para fora da obra
  function frente(m, o) {
    let b = 0, bv = -1; const dx = o ? m.x - o.x : 0, dz = o ? m.z - o.z : 0, l = hyp(dx, dz) || 1;
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2, x = -sen(a), z = -cos(a), h = W.ray(m.x, m.y + 1.5, m.z, x, 0, z, 26, true), v = (h ? h.t : 26) + (x * dx + z * dz) / l * 7;
      if (v > bv) { bv = v; b = a; }
    }
    return b;
  }
  function soldado(m) {
    const rng = rngOf(strSeed(m.id)), o = W.obras.get(m.id.split('#')[0]), alto = o && m.y - o.y >= 6 && !m.rota, q = rng(),
      ronda = m.posto === 'ronda' && m.rota && m.rota.length > 1,
      tipo = alto ? q < .65 ? 'soldado_arco' : 'soldado_lanca' : ronda ? q < .55 ? 'soldado' : q < .85 ? 'soldado_lanca' : 'soldado_arco' : q < .55
        ? 'soldado_lanca' : q < .88 ? 'soldado' : 'soldado_arco';
    const d = Reg.bicho[tipo], reino = REINOS[m.reino] ? m.reino : 'solaria', y = IA.chao(m.x, m.z, m.y, 2) ?? m.y,
      e = G.ents.cria('humano', m.x, y + .02, m.z, {
        def: d, papel: 'soldado', reino, npc: null, time: 'reino', hpMax: d.hp, dano: d.dano, defesa: d.def, vel: d.vel, guarda: m.id, solto: 1, maos: {},
        nome: `${d.nome} ${TERRA[reino]}`, visual: typeof Personagem !== 'undefined' ? Personagem.sorteia(rng, { reino, papel: 'soldado' }) : null
      });
    if (!e) return null; IA.nivela(e, nivelEm(m.x, m.z) + 3); const c = IA.mente(e); c.casa = [m.x, y, m.z]; e.yaw = c.frente = frente(m, o);
    if (ronda) {
      const g = GIRADAS.test(m.id) ? m.rot || 0 : 0;
      c.rota = m.rota.map(([x, z]) => { const [X, Z] = g === 1 ? [-z, x] : g === 2 ? [-x, -z] : g === 3 ? [z, -x] : [x, z]; return [m.x + X, y, m.z + Z]; });
      const a = c.rota[0], b = c.rota[c.rota.length - 1]; c.fecha = c.rota.length > 2 && hyp(a[0] - b[0], a[2] - b[2]) < 9; c.ri = rng() * c.rota.length | 0;
      const p = c.rota[c.ri], Y = IA.chao(p[0], p[2], y, 2); if (Y !== null) { e.x = p[0]; e.z = p[2]; e.y = Y + .02; } } return surge(e, .6);
  }
  function guardas() {
    const P = G.player, max = { min: 5, baixa: 8, media: 11 }[Graf.v('vida')] || 15; let n = 0;
    for (const [k, e] of GUARDAS) { if (e.morto) { GUARDAS.delete(k); CAIDOS.set(k, G.t + 320); } else if (e.fora) GUARDAS.delete(k); else n++; }
    if (n >= max) return;
    const L = W.marcasPerto(P.x, P.z, 84, 'soldado').filter(m => !GUARDAS.has(m.id) && !(CAIDOS.get(m.id) > G.t) && carregado(m.x, m.z)); if (!L.length) return;
    const D = m => (m.x - P.x) ** 2 + (m.z - P.z) ** 2 + ((m.y - P.y) * 2) ** 2; L.sort((a, b) => D(a) - D(b));
    for (const m of L.slice(0, 3)) {
      const d = Math.sqrt(D(m)); if (d > 80 || enchendo <= 0 && d < 34 && visivel(m.x, m.y + 1, m.z)) continue; const e = soldado(m);
      if (e) GUARDAS.set(m.id, e); if (++n >= max) return;
    }
  }

  // ================= céu vivo =================
  const CEU_MAX = 6; let ceuL = [];
  function noCeu(tipo, x, y, z, o = {}) { const e = G.ents.cria(tipo, x, y, z, { solto: 1, ceu: 1, ...o }); if (e) { ceuL.push(e); surge(e, 3); } return e; }
  // Voo de passagem: entra por um lado do horizonte, cruza e vai embora
  function passagem(tipo, alt, lado, longe, vel, o = {}) {
    const P = G.player, a = R() * TAU, l = (R() < .5 ? 1 : -1) * lado, dx = cos(a), dz = sen(a), x = P.x - dx * longe - dz * l, z = P.z - dz * longe + dx * l,
      y = Math.max(W.gen.altura(piso(P.x), piso(P.z)), P.y) + alt, d0 = Reg.bicho[tipo], d = Object.create(d0);
    d.ia = (e, dt) => {
      const q = e.meta; e.vel = vel; e.est = 'voa'; e.voa = true;
      if (Reg.feras && Reg.feras.voaPara) Reg.feras.voaPara(e, q[0], q[1] + sen(G.t * .12 + e.ph) * 10, q[2], vel, .16, dt);
      if (hyp(q[0] - e.x, q[2] - e.z) < 40 || hyp(e.x - G.player.x, e.z - G.player.z) > longe * 1.7 + 200) {
        e._vai = (e._vai || 0) + dt; e.alfa = Math.max(0, 1 - e._vai / 3); if (e._vai > 3) e.fora = true;
      }
    };
    d.comp = { tipo: 'passivo', voa: 1 }; const e = noCeu(tipo, x, y, z, { def: d, voa: true, est: 'voa', yaw: Math.atan2(-dx, -dz), ...o });
    if (e) { e.meta = [P.x + dx * longe * 1.3 - dz * l, y, P.z + dz * longe * 1.3 + dx * l]; } return e;
  }
  // Rota de baleia pelas marcas: passa por elas e dá a volta larga em torno da cidade
  const raioO = o => o.r || (Reg.obra[o.key] || {}).r || 20;                    // o aviso do trabalhador pode vir sem o raio
  function rotaDe(o, L) {
    const pts = L.map(m => [m.x, m.y + 4, m.z]), r = raioO(o) + 95;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU, x = o.x + cos(a) * r, z = o.z + sen(a) * r; if (L.some(m => hyp(m.x - x, m.z - z) < 95)) continue;
      pts.push([x, o.y + 34 + sen(a * 2 + 1) * 26, z]);
    }
    return pts.sort((p, q) => Math.atan2(p[2] - o.z, p[0] - o.x) - Math.atan2(q[2] - o.z, q[0] - o.x)); }
  function ceu() {
    const P = G.player, dk = dimKey(), titulo = G.state === 'titulo'; ceuL = ceuL.filter(e => !e.fora && G.ents.list.includes(e));
    if (G.dim === DIM.palco || G.dim === DIM.eco || G.dim === DIM.abismo) return;
    // baleias das cidades e santuários
    const por = new Map();
    for (const m of W.marcasPerto(P.x, P.z, 620, 'baleia')) { const k = m.id.split('#')[0]; if (!por.has(k)) por.set(k, []); por.get(k).push(m); }
    for (const [k, L] of por) {
      const o = W.obras.get(k), v = CEU.rotas.get(k) || []; if (!o) continue;
      const vivas = v.filter(e => !e.fora && ceuL.includes(e)), rot = L.some(m => m.rota), n = rot ? 2 : 1;
      while (vivas.length < n && ceuL.length < CEU_MAX) {
        let e;
        if (rot) {
          const rota = rotaDe(o, L), i = (vivas.length * rota.length / 2 | 0) % rota.length, p = rota[i];
          e = noCeu('baleia', p[0], p[1], p[2], { rota, vel: 5 + vivas.length, escala: vivas.length ? .72 : 1 }); if (e) e.ri = (i + 1) % rota.length;
        } else e = noCeu('baleia', L[0].x + 120, L[0].y + 16, L[0].z, { raioRota: 110, vel: 4.2 });
        if (!e) break; e.lar = k; if (!rot) e.anc = [L[0].x, L[0].y + 10, L[0].z]; vivas.push(e);
      }
      CEU.rotas.set(k, vivas);
    }
    for (const e of ceuL) if ((e.lar || e.tipo === 'dragao_longo') && hyp(e.x - P.x, e.z - P.z) > 1000) e.fora = true;
    else if (e.tipo === 'arraia_celeste' && hyp(e.x - P.x, e.z - P.z) > 330) e.fora = true;
    if (dk === 'auren') {
      const h = cidadesDe().find(p => p.key === 'hanamori');
      if (h && hyp(h.x - P.x, h.z - P.z) < 460 && !ceuL.some(e => e.tipo === 'dragao_longo')) {
        const y = W.gen.altura(h.x, h.z) + 74; const e = noCeu('dragao_longo', h.x + 95, y, h.z, { raioRota: 96 }); if (e) e.anc = [h.x, y, h.z];
      }
    }
    // arraias em bando onde o vento é forte
    const bio = regiao(P.x, P.z), A = Reg.bicho.arraia_celeste;
    if (A && A.nasce.biomas.includes(bio) && !ceuL.some(e => e.tipo === 'arraia_celeste') && R() < .1) {
      const a = R() * TAU, d = rnd(80, 130), x = P.x + cos(a) * d, z = P.z + sen(a) * d, y = Math.max(P.y, W.gen.altura(piso(x), piso(z))) + rnd(24, 40),
        n = rndi(4, 7);
      for (let i = 0; i < n; i++) { const e = noCeu('arraia_celeste', x + rnd(-4, 4), y, z + rnd(-4, 4)); if (e && e.bando) e.bando.y = y; }
    }
    if (titulo || dk !== 'auren') return; const passa = ceuL.some(e => e.meta);
    if (G.t > CEU.baleiaT && !passa && !ceuL.some(e => e.tipo === 'baleia')) {
      CEU.baleiaT = G.t + rnd(300, 520); passagem('baleia', rnd(66, 92), rnd(40, 85), 360, 7.5); if (G.snd) G.snd.play('baleia', { v: .5 });
    }
    else if (G.t > CEU.dragaoT && !passa) {
      CEU.dragaoT = G.t + rnd(260, 480); passagem('dragao', rnd(48, 80), rnd(80, 150), 300, 15, { variante: 'fogo' });
      if (G.snd) G.snd.play('dragao', { v: .35 });
    }
  }
  // Dragões livres: um por vez, longe, no alto dos lugares bravos
  function dragoes() {
    const P = G.player, bio = regiao(P.x, P.z), q = Reg.bicho.dragao && Reg.bicho.dragao.nasce;
    if (!q || G.dim !== 0 || !q.biomas.includes(bio) || R() > .012 || G.ents.list.some(e => e.tipo === 'dragao' && !e.meta)) return;
    const a = R() * TAU, d = rnd(120, 150), x = P.x + cos(a) * d, z = P.z + sen(a) * d; if (protecao(x, z)) return;
    const y = (carregado(x, z) ? W.top(piso(x), piso(z)) : W.gen.altura(piso(x), piso(z))) + 22, e = noCeu('dragao', x, y, z, { voa: true, est: 'voa' });
    if (e) { IA.nivela(e, Math.max(8, nivelEm(x, z) + 2)); e.solto = 0; e.livre = 1; }
  }

  // ================= sistema =================
  function limpa() {
    NINHOS.clear(); GUARDAS.clear(); CAIDOS.clear(); CEU.rotas.clear(); SURGE.length = ELITES.length = 0; ceuL = []; enchendo = 14; proxCaca = 0;
  }
  Reg.sistema.push({ nome: 'nascer', ordem: 46,
    inicia(g) { G = g; W = g.world; Object.assign(IA, { nasce, elite: fazElite, brilhaElite: e => { ELITES.push(e); }, nivelEm, soldado, guardas: GUARDAS, ninhosAtivos: NINHOS, passagem }); },
    novo() { limpa(); CEU.baleiaT = G ? G.t + rnd(70, 130) : 100; CEU.dragaoT = G ? G.t + rnd(200, 330) : 260; perigo = 1; }, comeca() { avisouNoite = -1; },
    saiDim() { for (const s of NINHOS.values()) s.L = []; GUARDAS.clear(); CEU.rotas.clear(); SURGE.length = ELITES.length = 0; ceuL = []; enchendo = 14; },
    atualiza(g, dt) {
      G = g; W = g.world;
      for (let i = SURGE.length - 1; i >= 0; i--) {
        const e = SURGE[i]; if (e.mente && e.mente.some !== undefined || e.morto) { SURGE.splice(i, 1); continue; } e.alfa = Math.min(1, e.alfa + dt / e._st);
        if (e.alfa >= 1) { e.alfa = e._al ?? 1; SURGE.splice(i, 1); }
      }
      for (let i = ELITES.length - 1; i >= 0; i--) { const e = ELITES[i]; if (e.fora || e.morto) ELITES.splice(i, 1); else aura(e, dt); }
    },
    devagar(g) {
      // viajou: povoa a região de uma vez
      G = g; W = g.world; if (!g.ready) return; tick++; const P = g.player; if (hyp(P.x - ult[0], P.z - ult[1]) > 45) enchendo = 12; ult[0] = P.x; ult[1] = P.z;
      if (fimPerigo && G.t > fimPerigo) { perigo = 1; fimPerigo = 0; } if (g.state !== 'titulo') { ninhos(); guardas(); } povoa(); if (tick % 2) recolhe();
      cacada();
      if (tick % 5 === 0 || enchendo === 11) { ceu(); dragoes(); }
      if (noite() > .55 && G.dim === 0 && g.state === 'jogo' && avisouNoite !== G.dias && !g.test && G.dias < 3 && protecao(g.player.x, g.player.z) < 2
      ) { avisouNoite = G.dias; g.aviso('A noite caiu. As Sombras evitam a luz: leve uma tocha.', 'noite'); }
    },
    desenha(g) {
      for (const e of ELITES) if (g.pl.length < 18 && !e.oculto && (e.x - g.player.x) ** 2 + (e.z - g.player.z) ** 2 < 1600) {
        const c = e.corDom; g.pl.push({ x: e.x, y: e.y + e.h * .6, z: e.z, r: 5 + e.w * 3, c: [c[0] * .8 * e.alfa, c[1] * .8 * e.alfa, c[2] * .8 * e.alfa] });
      }
    },
    salva() { const o = {}; for (const [k, s] of NINHOS) if (s.mortos || s.limpo >= 0) o[k] = [s.mortos, s.limpo]; return { n: o }; },
    carrega(g, o) { for (const k in o && o.n || {}) NINHOS.set(k, { mortos: o.n[k][0], limpo: o.n[k][1], L: [] }); } });
  Bus.on('morreu', e => {
    if (!e.ninho) return; if (e.remoto && !NINHOS.has(e.ninho)) NINHOS.set(e.ninho, { mortos: 0, limpo: -1, L: [] }); const s = NINHOS.get(e.ninho), m = e.marcaN; if (!s || !m) return; s.mortos++;
    if (s.mortos >= (m.n || 1)) { s.limpo = G.dias + 3; Bus.emit('ninho-limpo', m); }
  });
  Bus.on('evento-mundo', ev => {
    if (!G || !ev) return; if (ev.tipo === 'lua_rubra' || ev.tipo === 'rasgo') { perigo = 1.7; fimPerigo = G.t + (ev.dur || 240); }
  });
  Object.defineProperty(IA, 'perigo', { get: () => perigo, set: v => { perigo = v; }, configurable: true });
})();
