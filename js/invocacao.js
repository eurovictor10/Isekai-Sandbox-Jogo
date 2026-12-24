// Isekai Sandbox — invocações: ritual, criaturas do pacto com vontade própria, a ordem especial de cada uma e as cartas de pacto (tecla L).
'use strict';
/* USO
   Invoca.ativas → criaturas do jogador em campo · Invoca.max → quantas cabem (nível + passiva invocacao_extra) · Invoca.chama(tipo, dono, o) → entidade
     o: { x,y,z, vida: segundos, poder, nome, casca: cor da pele etérea | null, quieto: sem ritual, extra: não conta no limite }
   Invoca.ordena(e) manda usar a habilidade especial · Invoca.dispensa(e | nada) · Invoca.pronta(e) → 0..1 da habilidade especial
   Invoca.cartas = { tipo: cópias } · Invoca.daCarta(tipo) · Reg.magia['pacto_' + tipo] invoca a criatura da carta em versão etérea · Reg.tela.pactos = livro de pactos
   Apertar de novo a tecla de uma criatura que já está em campo dá a ordem especial dela.
   Bus: 'invocou'(e) · 'ordem-pacto'(e, nome) · 'carta-pacto'(tipo, copias) · 'desfez'(e) */
const Invoca = (() => {
  const M = Magia.k, TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, R_ = Math.random, e_ = (a, b) => a + R_() * (b - a),
    un = X34.un;
  const { feitico, espera, energia, solo, halo, luz, parte, solta, onda, circ, raioFx, choque, solido, pe, mirado, erguido, chao, meio, inimigos, amigos,
      explode, rumo, frente, lado, estoura, fulgor, casca, som, treme, corE, quantos, fere, efeito, cura } = M;
  let G = null; const ativas = [], temRPG = () => typeof RPG !== 'undefined' && RPG;
  const maximo = () => { const n = G && G.player ? G.player.nivel || 1 : 1;
    return Math.min(4, 1 + (n >= 10 ? 1 : 0) + (n >= 25 ? 1 : 0)) + (temRPG() && RPG.passiva ? RPG.passiva('invocacao_extra') || 0 : 0); };

  // ================= as seis criaturas do ramo do pacto =================
  // tam: raio do círculo do ritual · esp: ordem especial { nome, cd, faz(e, alvo) }
  const FICHA = {
    lobo_lunar: { nome: 'Lobo Lunar', elem: 'gelo', cor: [.50, .82, 1], custo: 26, recarga: 20, tempo: .7, vida: 45, tam: 2.6,
        desc: 'Caça ao seu lado e salta sobre quem foge. Ordem: Matilha, cinco espíritos correm pela presa.', esp: { nome: 'Matilha', cd: 14, faz: matilha }
      },
    golem_runico: { nome: 'Golem Rúnico', elem: 'terra', cor: [.95, .72, .38], custo: 40, recarga: 32, tempo: .9, vida: 50, tam: 3.6,
        desc: 'Lento e enorme. Puxa os golpes para si. Ordem: Bastião, muralha de pedra e escudo para o grupo.',
        esp: { nome: 'Bastião', cd: 18, faz: bastiao } },
    fenix: { nome: 'Fênix', elem: 'fogo', cor: [1, .50, .16], custo: 38, recarga: 30, tempo: .8, vida: 42, tam: 3,
        desc: 'Lança penas em brasa do alto. Ordem: Renascer, onda de fogo que fere inimigos e cura aliados.',
        esp: { nome: 'Renascer', cd: 18, faz: renascer } },
    serpente_mare: { nome: 'Serpente-Maré', elem: 'agua', cor: [.28, .66, 1], custo: 42, recarga: 32, tempo: .9, vida: 45, tam: 3.4,
        desc: 'Jatos de água a distância e ondas de perto. Ordem: Maré Alta, um vagalhão que arrasta tudo à frente.',
        esp: { nome: 'Maré Alta', cd: 18, faz: mareAlta } },
    cavaleiro_espectral: { nome: 'Cavaleiro Espectral', elem: 'eter', cor: [.58, .62, 1], custo: 44, recarga: 34, tempo: .9, vida: 50, tam: 3,
        desc: 'Corta, gira e estoca sem se cansar. Ordem: Sentença, uma espada do tamanho de uma torre cai do céu.',
        esp: { nome: 'Sentença', cd: 20, faz: sentenca } },
    dragao_ancestral: { nome: 'Dragão Ancestral', elem: 'luz', cor: [1, .88, .52], custo: 80, recarga: 110, tempo: 1.5, vida: 32, tam: 8.5, sup: 1,
        desc: 'O último nome do grimório. Sobrevoa o campo de batalha e sopra luz de estrela. Ordem: Aurora Final.',
        esp: { nome: 'Aurora Final', cd: 12, faz: aurora } },
  };

  // ================= corpo e vontade =================
  const vivoE = e => e && !e.morto && !e.fora, nivelDe = q => q.nivel || 1;
  // Bloco sólido acima de um ponto. Um fio de inclinação evita o raio exatamente vertical sobre coordenada inteira, que World.ray não percorre
  const olhaTeto = (x, y, z, alc) => G.world.ray(x, y + 1, z, .0013, 1, .0017, alc, true);
  // Procura em volta de d um lugar onde o corpo caiba, no mesmo piso e com caminho livre: nada de nascer dentro da parede nem no andar de cima
  function vaga(d, w, h, yaw, dist) { const W = G.world;
    for (const f of [1, .6]) for (const [g, k] of [[0, 1], [.6, 1], [-.6, 1], [0, .62], [1.2, .9], [-1.2, .9], [2, .8], [-2, .8], [PI, .75], [0, .35],
          [PI, .4]]) { const a = yaw + g, x = d.x - sin(a) * dist * k, z = d.z - cos(a) * dist * k, y = chao(x, z, d.y + 1.1);
      if (Math.abs(y - d.y) < 3.2 && !W.hit(x, y + .04, z, w * f, h * f) && W.livre(d.x, d.y + 1.2, d.z, x, y + Math.min(1.1, h * .7), z)) return [x, y, z]; }
      return null; }
  // Traz a criatura para junto do dono: ficou presa, ficou para trás ou acabou de atravessar um portal
  function traz(e, quieto) { const d = e.dono, v = vaga(d, e.w, e.h, d.yaw + (ativas.indexOf(e) % 2 ? 1.12 : -1.12), 2.3 + e.w * 2) || [d.x, d.y, d.z],
      c = e.corP || [.6, .7, 1]; if (!quieto) M.fantasma(e, c, .4); e.x = v[0]; e.z = v[2]; e.y = v[1] + (e.voa ? 2.4 : .05); e.vx = e.vy = e.vz = 0;
    e.yaw = d.yaw;
    e.g = e.faz = e.rota = e.alvo = null; e.trava = e.imovel = 0; e.pede = 0; e.chega = 0; e.est = e.voa ? 'voa' : 'parado';
    solta('eter', e.x, e.y + 1, e.z, { esc: 1, cor: c }); circ(e.x, v[1] + .06, e.z, { tipo: 'invoca', raio: 1 + e.w * 1.6, cor: c, dur: .9 });
    feitico(.6, (f, dt, k) => { if (!vivoE(e)) return; casca(e, c, 1 - k, Math.min(1.2, k * 1.6), .5 * (1 - k)); }); }
  function chama(tipo, dono, o = {}) {
    G = G || window.VEU; const f = FICHA[tipo], B0 = Reg.bicho[tipo]; if (!B0) return null; const es0 = +B0.escala || 1,
      lg = o.x === undefined ? vaga(dono, B0.voa ? .6 : (B0.w || .4) * es0, B0.voa ? 1.8 : (B0.h || 1.5) * es0, dono.yaw || 0, 3.4) || [dono.x, dono.y,
        dono.z] : [o.x, 0, o.z], x = lg[0], z = lg[2], y = o.y ?? (o.x === undefined ? lg[1] : chao(x, z, dono.y + 1)), jog = dono === G.player,
      cor = o.casca !== undefined && o.casca ? corE(o.casca) : f ? f.cor : [.5, .7, 1];
    if (jog && !o.extra) { const L = ativas.filter(e => vivoE(e) && !e.semVaga); while (L.length >= maximo()) dispensa(L.shift()); }
    const ig = L => L.filter(e => vivoE(e) && e.tipo0 === tipo && e.dono === dono); if (jog) for (const e of ig(ativas)) dispensa(e);
    const nasce = () => {
      const e = G.ents.cria(tipo, x, y + .02, z, { yaw: dono === G.player ? dono.yaw : dono.yaw || 0, time: dono.time === 'jogador' ? 'aliado' : dono.time,
            dono, invocado: 1, fixo: 1, segue: jog, vida: o.vida ?? (f ? f.vida : 40), nivel: nivelDe(dono) }); if (!e) return null; const n = nivelDe(dono),
        D = e.def;
      if (e.def.ia !== vive) { e.def = Object.create(e.def); e.def.ia = vive; e.def.invocado = 1; e.def.saque = []; e.def.moedas = [0, 0]; e.def.xp = 0;
        e.def.morre = null; } e.def0 = D; e.tipo0 = tipo; e.nome = o.nome || (f ? f.nome : D.nome);
      e.hpMax = e.hp = Math.round((D.hp || 60) * (1 + .10 * (n - 1)) * (f ? 1 : 1.5)); e.poder = (o.poder ?? 1) * (1 + .05 * (n - 1)); e.cds = {}; e.espT = 5;
      e.semVaga = !!o.extra;
      if (o.casca || (!f && o.casca !== null)) e.pele = cor; e.brilhoI = 1.1; e.corP = cor; if (jog) ativas.push(e); Bus.emit('invocou', e); return e; };
    if (o.quieto) return nasce(); ritual(x, y, z, cor, f ? f.tam : clamp((Reg.bicho[tipo].h || 1.5) * 1.3, 1.6, 4),
        f ? f.nome : o.nome || Reg.bicho[tipo].nome, !!(f && f.sup), tipo, nasce); return true; }

  // Círculo grande que se desenha, runas que sobem, coluna de luz e a criatura tomando corpo de baixo para cima
  function ritual(x, y, z, c, R, nome, sup, tipo, nasce) {
    const T = sup ? 1.0 : .42, esc = R / 3; som('eter', x, y, z, 1.1, sup ? .5 : .8); circ(x, y + .06, z, { tipo: 'invoca', raio: R, cor: c, dur: T + 1.9 });
    circ(x, y + .06, z, { tipo: 'arcano', raio: R * 1.42, cor: c, dur: T + 1.7, vel: -.8, forca: .55 });
    if (sup) circ(x, y + .06, z, { tipo: 'invoca', raio: R * 2, cor: c, dur: T + 1.9, vel: .5, forca: .4 });
    solo('sombra', x, y, z, { raio: R * .62, cor: c, dur: T + .7, entra: .3, sai: .4, a: .7 });
    for (let i = 0; i < (sup ? 5 : 3); i++) espera(i * .09,
        () => circ(x, y + .7 + i * esc * .95, z, { tipo: i & 1 ? 'arcano' : 'invoca', raio: R * (.72 - i * .1), cor: c, dur: T + .85 - i * .06,
            normal: [0, 1, 0], vel: i & 1 ? -2.4 : 2.4 }));
    feitico(T + .5, (f, dt) => { luz(x, y + 1.5, z, 7 + R * 2, c, 1.3 * smooth(0, T, f.t));
        for (let i = quantos(46 + R * 12, dt); i > 0; i--) { const a = R_() * TAU, r = R * e_(.35, 1);
          parte({ x: x + cos(a) * r, y: y + e_(0, .5), z: z + sin(a) * r, vx: -sin(a) * 2.4 - cos(a) * r * .5, vy: e_(1.6, 5) * esc,
                vz: cos(a) * 2.4 - sin(a) * r * .5, vida: e_(.5, 1.2), tam: e_(.08, .24) * Math.sqrt(esc), tam2: 0, cor: c, forca: 2.5,
                cel: i % 3 ? 'losango' : 'estrela', nucleo: 1, curva: 2, arrasto: .5 }); }
      if (R_() < dt * 14) { const a = R_() * TAU; raioFx(x + cos(a) * R, y + .1, z + sin(a) * R, x + cos(a + 2) * R * .3, y + e_(1, 3) * esc,
            z + sin(a + 2) * R * .3, { cor: c, larg: .05, dur: .16, galhos: 2 }); } });
    espera(T, () => { const e = nasce(); if (!e) return; const k = c.map(v => v * .55);
        if (typeof Fx !== 'undefined') { Fx.coluna(x, y, z, { raio: R * .30, alt: 6 + R * 1.6, cor: k, dur: .95, runas: R > 2 });
          Fx.numero(x, y + (e.h || 1.5) * (+e.escala || 1) + 1, z, nome, { tam: sup ? 1.7 : 1.05, cor: c.map(v => v * .5 + .5), dur: 1.7, vx: 0, vy: .5,
                g: 0 }); } onda(x, y + .1, z, { raio: R * 1.9, cor: k, dur: .6 }); choque(x, y + 1, z, R * 1.5, .5, k); treme(x, y, z, .2 + R * .07);
        M.puff && 0; som('boom', x, y, z, .25 + R * .06, 1.5); if (G.snd && G.snd.play && e.def.som) try { G.snd.play(e.def.som, { x, y, z, v: .9 }); }
        catch (q) {}
      e.nasceu = 0; if (tipo === 'fenix') descida(e, 9); if (tipo === 'dragao_ancestral') portal(e, x, y, z, c);
      if (tipo === 'serpente_mare') agua(x, y, z, 2.6);
      if (tipo === 'golem_runico') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.espigao(x + cos(a) * 2.2, y, z + sin(a) * 2.2, .55, 1.1); } }
      feitico(1.05, (f, dt, q) => { if (!vivoE(e)) { f.t = 9; return; } casca(e, c, 1 - q * .75, q * 1.25, .5 * (1 - q));
          luz(e.x, e.y + 1.2, e.z, 6 + R, c, 1.4 * (1 - q)); }); }); }
  // fênix entra em cena descendo do céu; o dragão sai de um portal deitado no ar
  const descida = (e, h) => { const y0 = e.y; e.y += h; e.preso = .9;
    feitico(.9, (f, dt, k) => { if (!vivoE(e)) return; e.y = y0 + 3.2 + (h - 3.2) * (1 - k) ** 2;
        for (let i = quantos(70, dt); i > 0; i--) parte({ x: e.x + e_(-.8, .8), y: e.y + 1.5, z: e.z + e_(-.8, .8), vx: e_(-1, 1), vy: 3, vz: e_(-1, 1),
              vida: e_(.4, 1), tam: e_(.1, .3), cor: [1, .7, .25], cor2: [1, .2, .05], forca: 3.4, cel: 'disco', curva: 2 }); }); };
  const portal = (e, x, y, z, c) => { const te = olhaTeto(x, y, z, 24), H = te ? clamp(te.t - 5, 2, 17) : 17; e.y = y + H;
    e.preso = 1.5; for (const [r, v] of [[7.5, 1.6], [10.5, -1]]) circ(x, y + H + 1.5, z, { tipo: 'invoca', raio: r, cor: c, dur: 2.4, normal: [0, 1, 0],
          vel: v }); feitico(1.5, (f, dt, k) => { if (!vivoE(e)) return; e.y = y + H - Math.min(8, H * .5) * k * k * (3 - 2 * k); e.est = 'conjura';
        halo(x, y + H + 1.4, z, 15 * (1 - k * .6), c, .7); luz(x, y + H - 2, z, 26, c, 1.6);
        for (let i = quantos(90, dt); i > 0; i--) { const a = R_() * TAU, r = e_(1, 7);
          parte({ x: x + cos(a) * r, y: y + H + 1, z: z + sin(a) * r, vx: -sin(a) * 2, vy: e_(-7, -2), vz: cos(a) * 2, vida: e_(.6, 1.6), tam: e_(.12, .4),
                tam2: 0, cor: c, forca: 2.4, cel: i & 1 ? 'estrela' : 'pena', nucleo: .6, curva: 2 }); } }, { fim() { if (vivoE(e)) e.est = 'voa'; } }); };
  const agua = (x, y, z, r) => { for (let i = 0; i < 26; i++) { const a = R_() * TAU, v = e_(1.5, 5);
      parte({ x: x + cos(a) * r * .5, y: y + .3, z: z + sin(a) * r * .5, vx: cos(a) * v, vy: e_(3, 8), vz: sin(a) * v, vida: e_(.5, 1), tam: e_(.12, .3),
            cor: [.62, .86, 1], forca: 1.4, cel: 'gota', soma: .25, estica: .035, grav: 14, colide: 2 }); }
    onda(x, y + .1, z, { raio: r * 1.8, cor: [.3, .55, .8], dur: .5 }); };

  function dispensa(e) { if (!e) { for (const q of ativas.slice()) dispensa(q); return; } if (!vivoE(e)) return; e.vida = Math.min(e.vida, .5); }
  function some(e) { if (e.fora) return; e.fora = true; const h = e.h * (+e.escala || 1), s = clamp(h * .5, .6, 3);
    M.fantasma(e, e.corP || 'eter', .6, { cheio: .5 }); solta('eter', e.x, e.y + h * .5, e.z, { esc: s, n: 1.5, cor: e.corP });
    onda(e.x, e.y + .1, e.z, { raio: 1.6 * s, cor: (e.corP || [.6, .4, 1]).map(v => v * .7), dur: .4 }); som('eter', e.x, e.y, e.z, .5, 1.5);
    Bus.emit('desfez', e); }

  // Alvo: quem o jogador está enfrentando, quem ameaça o dono, ou o mais perto
  function escolhe(e, d) { const C = typeof Combate !== 'undefined' ? Combate : null, meu = d === G.player && C ? C.trava || C.alvo : null,
      vis = Math.max(16, (e.def.comp && e.def.comp.visao || 16));
    if (meu && M.vale(e, meu) && !(e.deixa && e.deixa.q === meu && e.deixa.t > G.t) && hyp(meu.x - d.x, meu.z - d.z) < vis + 8) return meu;
    let b = null, bd = 1e9;
    for (const q of inimigos(e, d.x, d.y + 1, d.z, vis)) { if (q.est === 'dorme' || q.enterrado) continue;
      if (e.deixa && e.deixa.q === q && e.deixa.t > G.t) continue;
      let l = hyp(q.x - e.x, q.z - e.z) - (q.alvo === d || q.alvo === e ? 5 : 0) + (Math.abs(q.y - e.y) > 6 && !e.voa ? 20 : 0);
      if (l < bd && !G.world.livre(e.x, e.y + e.h * .7, e.z, q.x, q.y + (q.h || 1) * .6, q.z)) l += 13; if (l < bd) { bd = l; b = q; } } return b; }
  const danoDe = (e, g) => (g.dano ?? e.dano ?? 10) * e.poder * (temRPG() && RPG.at && e.dono === G.player ? Math.max(.6,
        (RPG.at.magia || 10) / 14 + .25) : 1) * .8;
  const bate = (e, q, g, o) => fere(e, q, danoDe(e, g), g.elem || e.def.elem, { k: 4, ky: 2.5, ...o });

  const es0 = e => +e.escala || 1;
  const alcanca = (e, a) => { const W = G.world, m = meio(a), h = e.h * es0(e); return W.livre(e.x, e.y + h * .55, e.z, ...m) || W.livre(e.x, e.y + h * .9, e.z, ...m); };
  function vive(e, dt, Gg) {
    G = Gg; const d = e.dono, E = G.ents, calmo = G.state !== 'jogo'; if (!calmo) e.vida -= dt; if (e.vida <= 0 || !d || d.fora) return some(e);
    if (d.morto) { e.vida = Math.min(e.vida, 3); } if (e.pele) casca(e, e.pele, .5 + .1 * sin(G.t * 3 + e.ph), 2, .14);
    if (e.pele && R_() < dt * 5) parte({ x: e.x + e_(-1, 1) * e.w, y: e.y + R_() * e.h, z: e.z + e_(-1, 1) * e.w, vy: e_(.3, 1), vida: .9, tam: .14, tam2: 0,
          cor: e.pele, forca: 2.2, cel: 'losango', nucleo: .6, curva: 2 });
    // entre a câmera e o dono, fica quase transparente: ninguém perde a luta atrás do próprio golem
    { const c = G.cam0, P = G.player; let f = 1; if (d === P && G.cam3) { const es = es0(e), my = e.y + e.h * es * .5, vx = P.x - c[0], vy = P.y + 1.2 - c[1],
          vz = P.z - c[2], k = clamp(((e.x - c[0]) * vx + (my - c[1]) * vy + (e.z - c[2]) * vz) / (vx * vx + vy * vy + vz * vz || 1), 0, .92),
        r = Math.max(e.w * es + .5, e.h * es * (e.voa ? .95 : .5)); if (hyp(c[0] + vx * k - e.x, c[1] + vy * k - my, c[2] + vz * k - e.z) < r) f = .22; }
        e.alfa += (f - e.alfa) * Math.min(1, dt * 9); if (e.alfa > .985) e.alfa = 1; }
    e.espT = Math.max(0, e.espT - dt); for (const k in e.cds) e.cds[k] -= dt; const voa = e.voa, L = hyp(d.x - e.x, d.z - e.z),
      fisica = () => { if (voa) { E.G.world.move(e, dt); } else E.fisica(e, dt); };
    if (e.preso > 0) { e.preso -= dt; e.vx = e.vz = 0; if (voa) e.vy = 0; if (!voa) fisica(); return; }
    // ficou para trás: reaparece ao lado do dono
    if (L > 38 || Math.abs(d.y - e.y) > (voa ? 40 : 22)) return traz(e);
    if (calmo) { e.alvo = e.g = e.gn = null; e.busca = .3; }                                                      // conversa ou cena em curso: só acompanha
    e.busca = (e.busca || 0) - dt; if (!calmo && (e.busca <= 0 || e.alvo && !vivoE(e.alvo))) { e.busca = .35; e.alvo = L > 24 ? null : escolhe(e, d); }
    const a = e.alvo; if (e.g) return golpeia(e, dt, a, fisica);
    if (e.faz) { e.faz.t += dt; if (e.faz.t < e.faz.dur) { e.est = 'conjura'; e.gk = e.faz.t / e.faz.dur; if (e.faz.mexe) e.faz.mexe(dt);
        else { E.para(e, dt); if (a) E.vira(e, a.x - e.x, a.z - e.z, dt, 6); } if (voa) e.vy *= Math.exp(-dt * 5); return fisica(); } e.faz = null;
      e.est = 'parado'; }
    const i = Math.max(0, ativas.indexOf(e)), vai = hyp(d.vx || 0, d.vz || 0) > 1;
    if (e.norte === undefined || vai || Math.abs(angDif(d.yaw, e.norte)) > 1.5) e.norte = d.yaw;
    const an = e.norte + (i % 2 ? 1 : -1) * (1.12 + (i >> 1) * .42), ds = 2.3 + e.w * 2.3 + (i >> 1) * .9, alt = e.def.comp && e.def.comp.altura || 4;
    if (a) { const es = +a.escala || 1, dx = a.x - e.x, dz = a.z - e.z, l = Math.max(.01, hyp(dx, dz)), util = l - a.w * es - e.w * .5; let g = null;
      for (const q of e.def.golpes || []) if (!(e.cds[q.nome] > 0) && util < q.alc && util > (q.min || 0) && !q.fase && (!g || (q.cd || 0) > (g.cd || 0))) g =
        q;
      // sem linha de visão não há golpe: tenta dar a volta e, se em alguns segundos não achar passagem, desiste deste alvo
      const ve = alcanca(e, a); e.cego = ve ? 0 : (e.cego || 0) + dt;
      if (e.cego > 4.5) { e.cego = 0; e.deixa = { q: a, t: G.t + 8 }; e.alvo = e.rota = null; return fisica(); }
      if (g && (ve || g.tipo === 'area')) {
          e.g = { g, t: 0, tot: g.prep + g.dur + g.rec, foi: 0, tic: 0 }; e.est = 'ataque'; e.gn = g.nome; e.gk = 0; return fisica(); }
      const quer = e.def.comp && e.def.comp.tipo === 'atirador' ? 7 : voa ? Math.max(5.5, e.w * es0(e) * 5.5) : Math.max(.8,
          Math.min(...(e.def.golpes || [{ alc: 2 }]).map(q => q.alc)) * .7);
      if (voa) voaPara(e, a.x - dx / l * quer, Math.max(a.y + alt * .7, chao(e.x, e.z, e.y) + 2.2), a.z - dz / l * quer, e.vel, dt, a);
      else if (util > quer || !ve) { if (vaiAte(e, a.x, a.y, a.z, e.vel * (util > 5 ? 1.25 : 1), dt, 9) > 3) { e.deixa = { q: a, t: G.t + 5 }; e.alvo = null;
          e.trava = e.imovel = 0; e.rota = null; } e.est = 'anda'; } else { e.trava = e.imovel = 0; E.para(e, dt); E.vira(e, a.x - e.x, a.z - e.z, dt, 9);
        e.est = 'parado'; } }
    else { const tx = d.x - sin(an) * ds, tz = d.z - cos(an) * ds, l = hyp(tx - e.x, tz - e.z);
      if (voa) { const t = G.t * .5 + e.ph; voaPara(e, d.x - sin(an) * ds * 1.6 + cos(t) * 1.2,
            chao(e.x, e.z, d.y + 2) + Math.min(alt, 3.4 + e.h * .5) + sin(t * 1.7) * .4, d.z - cos(an) * ds * 1.6 + sin(t) * 1.2,
            Math.min(e.vel, 2 + l * 1.6), dt, null); } else if (l > (e.est === 'parado' ? 1.7 : .7)) {
          if (vaiAte(e, l > 6 ? d.x : tx, d.y, l > 6 ? d.z : tz, clamp(1.4 + l * 1.5, 1, e.vel * 1.35), dt, 8) > (L > 7 ? 1.8 : 4)) return traz(e);
        e.est = 'anda'; } else { e.trava = e.imovel = 0; e.rota = null; E.para(e, dt); e.est = 'parado'; } }
    fisica(); }
  // Anda em linha reta enquanto dá; se empaca, pede um caminho à IA e segue os pontos. Devolve há quantos segundos está sem sair do lugar
  function vaiAte(e, x, y, z, v, dt, giro) { const E = G.ents; e._tm = (e._tm || 0) + dt; if (e._ux === undefined) { e._ux = e.x; e._uz = e.z; }
    if (e._tm > .45) { const an = hyp(e.x - e._ux, e.z - e._uz); const pa = an < Math.min(v, 3) * .12;
      e.trava = pa ? (e.trava || 0) + e._tm : Math.max(0, (e.trava || 0) - e._tm * 2);
      e.imovel = pa ? (e.imovel || 0) + e._tm : Math.max(0, (e.imovel || 0) - e._tm * 1.5); e._ux = e.x; e._uz = e.z; e._tm = 0;
      if (e.trava > .4 && !(e.pede > G.t) && typeof IA !== 'undefined' && IA.caminho) { e.pede = G.t + 1.6;
        IA.caminho(e, x, y, z, L => { if (!vivoE(e)) return; e.rota = L && L.length > 1 ? { L, i: 0, ate: G.t + 6 } : null; if (e.rota) e.trava = 0;
            else e.imovel = (e.imovel || 0) + .5; }); } }
    let tx = x, tz = z; const r = e.rota; if (r) { while (r.i < r.L.length && hyp(r.L[r.i][0] - e.x, r.L[r.i][2] - e.z) < .55 + e.w * .4) r.i++;
      if (r.i >= r.L.length || G.t > r.ate) e.rota = null; else { tx = r.L[r.i][0]; tz = r.L[r.i][2]; } }
    E.anda(e, tx - e.x, tz - e.z, v, dt, giro); return e.imovel || 0; }      // Ents.anda e Ents.vira pedem direção, não lugar
  function voaPara(e, x, y, z, v, dt, a) { const dx = x - e.x, dy = y - e.y, dz = z - e.z, l = hyp(dx, dy, dz) || 1, k = Math.min(1, l / 2.5),
      q = 1 - Math.exp(-dt * 2.6); e.vx += (dx / l * v * k - e.vx) * q; e.vy += (dy / l * v * k - e.vy) * q; e.vz += (dz / l * v * k - e.vz) * q;
    const w = a ? [a.x - e.x, a.z - e.z] : hyp(e.vx, e.vz) > .8 ? [e.vx, e.vz] : null;
    if (w) { const y0 = e.yaw; e.yaw += clamp(angDif(Math.atan2(-w[0], -w[1]), e.yaw), -4 * dt, 4 * dt); e._w = angDif(e.yaw, y0) / Math.max(dt, .001) * .3; }
    e.est = 'voa'; }

  // Um golpe da ficha, do preparo ao acerto. O impacto cai em prep/(prep+dur+rec), junto com a animação
  function golpeia(e, dt, a, fisica) {
    const s = e.g, g = s.g, E = G.ents, voa = e.voa, t0 = s.t; s.t += dt; e.gk = Math.min(1, s.t / s.tot); e.est = 'ataque';
    const ini = g.prep, fim = g.prep + g.dur, c = e.corP || corE(g.elem || e.def.elem), f = frente(e.yaw), es = +e.escala || 1, h = e.h * es;
    if (a && s.t < ini) E.vira(e, a.x - e.x, a.z - e.z, dt, 7);
    if (g.tipo === 'investida' || g.tipo === 'salto') { if (s.t < ini) E.para(e, dt);
      else if (s.t < fim) { if (!s.foi) { s.foi = 1; s.ja = new Set();
          s.d = a ? rumo([e.x, e.y + h * .4, e.z], [a.x, a.y + (voa ? a.h * .5 : 0), a.z]) : [f[0], 0, f[2]]; som('vento', e.x, e.y, e.z, .7, 1);
          if (g.tipo === 'salto' && !voa) { const l = a ? hyp(a.x - e.x, a.z - e.z) : 5; e.vy = 4 + g.dur * 9;
            s.v = Math.min(g.vel || 14, l / Math.max(.2, g.dur * 1.15)); } else s.v = g.vel || 14; }
          e.vx = s.d[0] * s.v; e.vz = s.d[2] * s.v; if (voa) e.vy = s.d[1] * s.v; if (R_() < dt * 26) M.fantasma(e, c, .28, { cheio: .25, a: .6 });
          for (const q of inimigos(e, e.x + f[0] * e.w, e.y + h * .4, e.z + f[2] * e.w, .9 + e.w * es)) if (!s.ja.has(q)) { s.ja.add(q);
            bate(e, q, g, { k: 7, ky: 4 }); estoura(g.elem || e.def.elem, ...meio(q), .8, { onda: false }); } }
          else { E.para(e, dt); if (voa) e.vy *= Math.exp(-dt * 5); } }
    else { E.para(e, dt); if (voa) { e.vx *= Math.exp(-dt * 3); e.vz *= Math.exp(-dt * 3);
        e.vy = (chao(e.x, e.z, e.y) + (e.def.comp.altura || 4) * .75 - e.y) * .8; } if (!s.foi && s.t >= ini) { s.foi = 1; acerta(e, g, a, c, f, h, es); } }
    if (s.t >= s.tot) { e.cds[g.nome] = g.cd * .8; e.g = null; e.gn = null; e.gk = 0; e.est = voa ? 'voa' : 'parado'; } fisica(); }
  function acerta(e, g, a, c, f, h, es) {
    const el = g.elem || e.def.elem || 'eter', yaw = e.yaw, alc = g.alc + e.w * es;
    if (g.tipo === 'corpo') { const L = inimigos(e, e.x + f[0] * alc * .5, e.y + h * .45, e.z + f[2] * alc * .5, alc * .62); for (const q of L) bate(e, q, g);
      const p = [e.x + f[0] * alc * .55, e.y + h * .5, e.z + f[2] * alc * .55];
        if (typeof Fx !== 'undefined') Fx.corte(e.x + f[0] * .4, e.y + h * .55, e.z + f[2] * .4,
            { yaw, giro: e_(-.7, .7), raio: alc * .8, larg: .5 + h * .16, cor: c, dur: .24, sentido: R_() < .5 ? 1 : -1 });
        som(h > 2.4 ? 'terra' : 'corte', ...p, .7, h > 2.4 ? .8 : 1.1);
        if (h > 2.4) { onda(p[0], chao(p[0], p[2], e.y + 1) + .1, p[2], { raio: 2.6, cor: c.map(v => v * .7) }); treme(...p, .3); } return; }
    if (g.tipo === 'area') { const R = g.raio || 4, y = chao(e.x, e.z, e.y + 1); explode(e, e.x, y + .6, e.z, R, danoDe(e, g), el, { ky: 7, k: 7 });
      treme(e.x, y, e.z, .5); som(el, e.x, y, e.z, 1, .7); choque(e.x, y + .6, e.z, R * 1.2, .4, c.map(v => v * .6));
      onda(e.x, y + .1, e.z, { raio: R * 1.3, cor: c.map(v => v * .7), dur: .5 });
      if (el === 'terra') { solo('rachadura', e.x, y, e.z, { raio: R, cor: c, dur: 4, sai: 1.5, entra: .04, esfria: 2 });
        for (let i = 0; i < 7; i++) { const w = i / 7 * TAU; espera(.03 * i, () => M.espigao(e.x + cos(w) * R * .72, y, e.z + sin(w) * R * .72, .6, 1.1)); } }
      else if (el === 'agua') { agua(e.x, y, e.z, R * .8);
        feitico(.6, (F, dt, k) => { for (let i = 0; i < 6; i++) { const w = i / 6 * TAU, r = R * (.25 + .8 * k);
              energia('chapa', 'onda', pe(e.x - sin(w) * r, y - .1, e.z - cos(w) * r, w, r * .62, 1.7 * (1 - k * .6), 1), [.28, .66, 1],
                  { k: 1 - k * k, sem: i, q: [r * 1.2, 0, 0, 0] }); } }); }
      else if (typeof Fx !== 'undefined') for (let i = 0; i < 2; i++) Fx.corte(e.x, y + h * (.35 + i * .2), e.z,
          { yaw: yaw + i * PI, giro: .05, raio: R * .9, arco: 5.6, larg: 1.1, cor: c, dur: .34 }); return; }
    if (g.tipo === 'projetil') { const n = g.n || 1, m = [e.x + f[0] * (e.w + .5), e.y + h * .7, e.z + f[2] * (e.w + .5)],
        t = a ? meio(a) : [m[0] + f[0] * 10, m[1] - 1, m[2] + f[2] * 10];
      for (let i = 0; i < n; i++) espera(i * .07, () => { const d = rumo(m, t), w = (i - (n - 1) / 2) * .16, C = cos(w), S = sin(w);
          Magia.orbe({ de: e, x: m[0], y: m[1], z: m[2], dir: [d[0] * C + d[2] * S, d[1], -d[0] * S + d[2] * C], vel: g.vel || 18, elem: el, cor: c,
                dano: danoDe(e, g), raio: Math.max(.35, (g.raio || .4) * .8), guia: 3, alvo: a,
                estilo: el === 'fogo' ? 'lanca' : el === 'gelo' ? 'lasca' : e.def0.modelo && /arqueiro/.test(String(e.def0.modelo)) ? 'flecha' : 'orbe',
                quieto: i > 0, area: el === 'fogo' ? 1.4 : 0 }); }); return; }
    if (g.tipo === 'sopro') { const bo = e.def.boca;
      Magia.sopro({ de: e, elem: el, cor: c, alc: g.alc, abre: el === 'agua' ? .22 : .34, dano: danoDe(e, g) * .5, dur: g.dur + .2,
            boca: () => { if (bo && e.pose && e.pose.W) { const q = e.pose.ponto(bo.osso, bo.p), k = G.cam0; return [q[0] + k[0], q[1] + k[1], q[2] + k[2]]; }
            const w = frente(e.yaw); return [e.x + w[0] * (e.w + .8), e.y + h * .82, e.z + w[2] * (e.w + .8)]; },
            dir: () => { const w = frente(e.yaw), q = vivoE(a) ? rumo([e.x, e.y + h * .8, e.z], meio(a)) : [0, -.3, 0];
            return [w[0], clamp(q[1], -.9, .5), w[2]]; } }); return; }
    if (g.tipo === 'chuva' && a) Magia.chuva({ de: e, x: a.x, z: a.z, y: a.y, raio: 4, n: g.n || 5, dur: 1.6, elem: el, dano: danoDe(e, g), mira: 1 }); }

  // ================= ordens especiais =================
  const alvoP = (e, alc = 22) => { const m = e.dono === G.player ? Magia.mira(alc) : null, a = m && m.e || (vivoE(e.alvo) ? e.alvo : null);
    if (a) { const p = meio(a); return { x: p[0], y: p[1], z: p[2], e: a, chao: chao(a.x, a.z, a.y + .5) }; } if (m) return m; const f = frente(e.yaw),
      x = e.x + f[0] * 8, z = e.z + f[2] * 8; return { x, y: e.y + 1, z, e: null, chao: chao(x, z, e.y + 1) }; };
  const poe = (e, dur, mexe) => { e.g = null; e.gn = null; e.faz = { t: 0, dur, mexe }; };
  function ordena(e) { const f = FICHA[e.tipo0], s = f ? f.esp : { nome: 'Fúria', cd: 14, faz: furia };
    if (!vivoE(e) || e.espT > 0 || e.preso > 0) return false; e.espT = s.cd; const c = e.corP || [.6, .7, 1];
    if (typeof Fx !== 'undefined') Fx.numero(e.x, e.y + e.h * (+e.escala || 1) + .7, e.z, s.nome,
        { cor: c.map(v => v * .5 + .5), tam: 1, dur: 1.3, vx: 0, vy: .7, g: 0 });
    circ(e.x, e.y + .06, e.z, { tipo: 'invoca', raio: 1.2 + e.w * 2, cor: c, dur: 1.1, segue: e.voa ? null : e }); s.faz(e, alvoP(e), c);
    Bus.emit('ordem-pacto', e, s.nome); return true; }
  const pronta = e => { const f = FICHA[e.tipo0]; return 1 - clamp(e.espT / (f ? f.esp.cd : 14), 0, 1); };

  function furia(e, a, c) { poe(e, .5); efeito(e, 'forca', 8, .5); efeito(e, 'agilidade', 8, .3); fulgor(...meio(e), c, .6);
    for (const q of inimigos(e, e.x, e.y + 1, e.z, 4)) bate(e, q, { dano: e.dano || 12 }, { k: 8, ky: 5 }); }
  // cinco lobos de luz partem do lobo e atravessam a presa
  function matilha(e, a, c) { poe(e, .9); som('gelo', e.x, e.y, e.z, .8, .6); onda(e.x, e.y + 1.6, e.z, { raio: 5, cor: c, dur: .6 });
    efeito(e.dono, 'agilidade', 8, .2); const D = danoDe(e, { dano: 26 }), o = [e.x, e.y, e.z];
    for (let i = 0; i < 5; i++) espera(.35 + i * .11, () => { if (!vivoE(e)) return; const t = vivoE(a.e) ? [a.e.x, a.e.z] : [a.x, a.z], w = (i - 2) * .32,
          d0 = un([t[0] - o[0], 0, t[1] - o[2]]), s = [o[0] - d0[2] * (i - 2) * 1.5, o[2] + d0[0] * (i - 2) * 1.5], d = un([t[0] - s[0], 0, t[1] - s[1]]),
          L = hyp(t[0] - s[0], t[1] - s[1]) + 5, ja = new Set(), dur = L / 24, yaw = Math.atan2(-d[0], -d[2]); som('vento', s[0], o[1], s[1], .5, 1.3);
        let ac = 0;
      feitico(dur, (f, dt, k) => { const l = L * k, x = s[0] + d[0] * l, z = s[1] + d[2] * l, y = chao(x, z, o[1] + 1), p = e.pose; ac += dt;
          if (p && p.W) espectroMovel(e, x, y + Math.abs(sin(k * 9)) * .35, z, yaw, c, .9); luz(x, y + 1, z, 5, c, .9);
          for (let j = quantos(50, dt); j > 0; j--) parte({ x: x + e_(-.3, .3), y: y + e_(.2, 1.4), z: z + e_(-.3, .3), vx: -d[0] * 4, vy: e_(-.5, 1),
                vz: -d[2] * 4, vida: e_(.2, .5), tam: .14, tam2: 0, cor: c, forca: 2.2, cel: 'faisca', estica: .09, nucleo: 1, curva: 4 });
        for (const q of inimigos(e, x, y + .8, z, 1.3)) if (!ja.has(q)) { ja.add(q); fere(e, q, D, 'gelo', { k: 3, ky: 4, efeito: ['lento', 2, .4] });
          estoura('gelo', ...meio(q), .7, { onda: false }); } }); }); }
  // desenha a pose atual da criatura noutro lugar, como espírito
  function espectroMovel(e, x, y, z, yaw, c, a) { const p = e.pose; if (!p || !p.base) return; const q = M.fantasma(e, c, .05, { cheio: .45, a });
    if (!q) return; const s = +e.escala || 1, inv = p.base, dy = yaw - e.yaw, C = cos(dy), S = sin(dy), k0 = [e.x, e.y, e.z], m = q.M;
    for (let i = 0; i < m.length; i += 12) { for (let j = 0; j < 4; j++) { const X = m[i + j] - (j === 3 ? k0[0] : 0),
          Y = m[i + 4 + j] - (j === 3 ? k0[1] : 0), Z = m[i + 8 + j] - (j === 3 ? k0[2] : 0); m[i + j] = X * C + Z * S + (j === 3 ? x : 0);
        m[i + 4 + j] = Y + (j === 3 ? y : 0); m[i + 8 + j] = -X * S + Z * C + (j === 3 ? z : 0); } } }
  function bastiao(e, a, c) { poe(e, .7); espera(.35, () => { if (!vivoE(e)) return; const { x, y, z } = e; som('terra', x, y, z, 1.4, .6);
        treme(x, y, z, .7); solo('rachadura', x, y, z, { raio: 6, cor: c, dur: 6, sai: 2, entra: .05, esfria: 4 });
        explode(e, x, y + .6, z, 5.5, danoDe(e, { dano: 44 }), 'terra', { ky: 10, k: 6 });
        for (let i = 0; i < 12; i++) { const w = i / 12 * TAU;
          espera(i * .02, () => M.espigao(x + cos(w) * 4.6, chao(x + cos(w) * 4.6, z + sin(w) * 4.6, y + 1), z + sin(w) * 4.6, .8, 4.5, w)); }
      for (const q of amigos(e, 12)) { efeito(q, 'escudo', 8, (q.hpMax || 100) * .3, e); efeito(q, 'defesa', 8, .3);
        feitico(1.6, (f, dt, k) => { if (q.fora) return; energia('geo', 'cupula', pe(q.x, q.y + (q.h || 1.7) * .5, q.z, f.t, (q.h || 1.7) * .8), c,
                { k: Math.min(1, k * 3), a: .8 * (1 - k), q: [0, 1, 0, 9] }); }); } for (const q of inimigos(e, x, y + 1, z, 16)) { q.alvo = e;
        if (q.mente) q.mente.visto = null; } }); }
  function renascer(e, a, c) { poe(e, .8); const k = [1, .62, .2];
    espera(.4, () => { if (!vivoE(e)) return; const y = chao(e.x, e.z, e.y), x = e.x, z = e.z; som('fogo', x, y, z, 1.4, .7); som('luz', x, y, z, .8);
        fulgor(x, e.y + 1, z, k, 1.8, { n: 2 }); choque(x, e.y + 1, z, 11, .6, k);
        if (typeof Fx !== 'undefined') Fx.coluna(x, y, z, { raio: 1.6, alt: 18, cor: [.8, .32, .08], dur: 1.1, runas: false });
        explode(e, x, y + 1, z, 9, danoDe(e, { dano: 40 }), 'fogo', { ky: 6, k: 8, efeito: ['fogo', 4, 6] });
        for (let i = 0; i < 3; i++) espera(i * .1, () => onda(x, y + .12, z, { raio: 9 + i * 2, cor: i ? [.7, .45, .15] : [.9, .34, .08], dur: .6 }));
      for (let i = 0; i < 5; i++) { const w = i / 5 * TAU; M.labareda(x + cos(w) * 4, chao(x + cos(w) * 4, z + sin(w) * 4, y + 1), z + sin(w) * 4, .9, 2.6, 2,
            c); } for (const q of amigos(e, 14)) { cura(q, (q.hpMax || 100) * .28); efeito(q, 'regen', 5, (q.hpMax || 100) * .02); }
      for (let i = 0; i < 40; i++) { const w = R_() * TAU, r = e_(.5, 8);
        parte({ x: x + cos(w) * r, y: y + e_(4, 9), z: z + sin(w) * r, vx: e_(-.5, .5), vy: -e_(.8, 2), vz: e_(-.5, .5), vida: e_(1.5, 3), tam: e_(.2, .42),
              cor: [1, .72, .4], forca: 1.8, cel: 'pena', soma: .5, giro: R_() * 6, vgiro: e_(-2, 2), vento: .6 }); } }); }
  function mareAlta(e, a, c) { poe(e, .9); const d = un([a.x - e.x, 0, a.z - e.z]), yaw = Math.atan2(-d[0], -d[2]), D = danoDe(e, { dano: 46 }),
      o = [e.x, e.y, e.z], az = [.24, .60, 1]; som('agua', ...o, 1.5, .5);
    espera(.4, () => { treme(...o, .6); const ja = new Set(), Lm = 18;
        feitico(1.35, (f, dt, k) => { const l = 1.5 + Lm * k, x = o[0] + d[0] * l, z = o[2] + d[2] * l, s = smooth(0, .16, k) * smooth(1, .74, k),
              y = chao(x, z, o[1] + 2), r = [-d[2], d[0]]; for (let i = -1; i < 2; i++) { const X = x + r[0] * i * 3.1 - d[0] * Math.abs(i) * .7,
                Z = z + r[1] * i * 3.1 - d[2] * Math.abs(i) * .7;
              energia('chapa', 'onda', pe(X, y - .2, Z, yaw - i * .22, 1.9, 3.9 * (.35 + .65 * s) * (1 - Math.abs(i) * .16), 1.7), az,
                  { k: Math.min(1, s * 1.5), sem: i * 1.3 + 2, q: [3.8, 0, 0, 0] });
            energia('chapa', 'onda', pe(X - d[0] * .9, y - .2, Z - d[2] * .9, yaw - i * .22, 2, 3 * (.35 + .65 * s), 1.4), az,
                { k: Math.min(1, s * 1.5) * .8, sem: i * 1.3 + 7, q: [3.8, 0, 0, 0] });
            for (let j = quantos(60 * s, dt); j > 0; j--) parte({ x: X + r[0] * e_(-1.8, 1.8) + d[0] * 1.2, y: y + 3.4 * s + e_(-.6, .3),
                  z: Z + r[1] * e_(-1.8, 1.8) + d[2] * 1.2, vx: d[0] * e_(6, 13), vy: e_(-1, 4), vz: d[2] * e_(6, 13), vida: e_(.4, .8), tam: e_(.12, .3),
                  cor: [.8, .94, 1], forca: 1.3, cel: R_() < .5 ? 'gota' : 'fumaca1', soma: .2, grav: 13, estica: .02 }); }
          luz(x, y + 2, z, 10, az, .8 * s); if (R_() < dt * 20) onda(x, y + .1, z, { raio: 4, cor: [.2, .4, .6], dur: .4 });
          for (const q of inimigos(e, x, y + 1.4, z, 5)) { const p = (q.x - x) * d[0] + (q.z - z) * d[2]; if (Math.abs(p) > 1.8) continue;
            if (!ja.has(q)) { ja.add(q); fere(e, q, D, 'agua', { k: 2, ky: 5 }); }
            M.arrasta(q, d[0] * Lm / 1.35 * dt * .9, .5 * dt, d[2] * Lm / 1.35 * dt * .9); } }); }); }
  function sentenca(e, a, c) { poe(e, 1.1); const y = a.chao, R = 5, D = danoDe(e, { dano: 120 }), T = .75;
    circ(a.x, y + .06, a.z, { tipo: 'invoca', raio: R, cor: c, dur: T + .9 });
    circ(a.x, y + 17, a.z, { tipo: 'arcano', raio: 4.6, cor: c, dur: T + .3, normal: [0, 1, 0], vel: 3 }); som('luz', a.x, y, a.z, 1, .5);
    feitico(T, (f, dt, k) => { const h = k < .55 ? 13 : 13 - 13 * ((k - .55) / .45) ** 2, s = 7;
        energia('espada', 'espectro', mirado(a.x, y + h + s * .98, a.z, [0, -1, .001], 0, s * 1.15, s * 1.15, s), c,
            { k: Math.min(1, k * 2.2), sem: 2, q: [.1, 0, 0, 0] }); luz(a.x, y + h, a.z, 16, c, 1.4); halo(a.x, y + h + 4, a.z, 7, c, .5); },
      { fim() { som('boom', a.x, y, a.z, 1.4, .8); som('corte', a.x, y, a.z, 1.2, .5); treme(a.x, y, a.z, 1.1);
          explode(e, a.x, y + .6, a.z, R + .6, D, 'eter', { ky: 9, k: 8 }); fulgor(a.x, y + 1.2, a.z, c, 1.7, { n: 1.6 }); choque(a.x, y + 1, a.z, 11, .5, c);
          onda(a.x, y + .1, a.z, { raio: 10, cor: c.map(v => v * .7), dur: .6 });
          solo('rachadura', a.x, y, a.z, { raio: R + 1, cor: c, dur: 6, sai: 2, entra: .03, esfria: 4 });
          feitico(1.5, (f, dt, k) => { energia('espada', 'espectro', mirado(a.x, y + 6.4, a.z, [0, -1, .001], 0, 8, 8, 7), c,
                  { k: 1, a: smooth(1, .5, k), sem: 2 }); luz(a.x, y + 3, a.z, 12, c, 1 - k); }); } }); }
  // o dragão para no ar e varre o chão com um feixe de estrela
  function aurora(e, a, c) { const dur = 3.1, D = danoDe(e, { dano: 24 }), id = {}, y0 = chao(a.x, a.z, a.y); let tic = 0, nq = 0;
    som('luz', e.x, e.y, e.z, 1.4, .4); poe(e, dur + .6, dt => { G.ents.para(e, dt); const t = vivoE(a.e) ? a.e : a;
        G.ents.vira(e, t.x - e.x, t.z - e.z, dt, 3); });
    feitico(dur + .6, (f, dt) => { if (!vivoE(e)) { f.t = 99; return; } e.est = 'ataque'; e.gn = 'sopro';
        e.gk = f.t < .6 ? f.t / .6 * .25 : .3 + .35 * ((f.t - .6) / dur); const bo = e.def.boca, k = G.cam0; let b;
        if (bo && e.pose && e.pose.W) { const q = e.pose.ponto(bo.osso, bo.p); b = [q[0] + k[0], q[1] + k[1], q[2] + k[2]]; }
        else { const w = frente(e.yaw); b = [e.x + w[0] * 5, e.y + 5, e.z + w[2] * 5]; }
        halo(...b, 2 + f.t * 1.4, c, 1); luz(...b, 16, c, 1.6);
        if (f.t < .6) { for (let i = quantos(90, dt); i > 0; i--) { const d = un([e_(-1, 1), e_(-1, 1), e_(-1, 1)]), r = e_(2, 5);
            parte({ x: b[0] + d[0] * r, y: b[1] + d[1] * r, z: b[2] + d[2] * r, vx: -d[0] * r * 3, vy: -d[1] * r * 3, vz: -d[2] * r * 3, vida: .32, tam: .22,
                  tam2: .02, cor: c, forca: 2.6, cel: 'faisca', estica: .06, nucleo: 1, curva: 3 }); } return; }
        const s = (f.t - .6) / dur, t = vivoE(a.e) ? [a.e.x, a.e.z] : [a.x, a.z], w = lado(e.yaw), g = sin(s * PI * 3) * 5.5, x = t[0] + w[0] * g,
          z = t[1] + w[2] * g, y = chao(x, z, y0 + 2), d = rumo(b, [x, y, z]), L = hyp(x - b[0], y - b[1], z - b[2]),
          p = smooth(0, .08, s) * smooth(1, .93, s);
        energia('tubo', 'feixe', erguido(b[0], b[1], b[2], d, f.t * 3, 1.05 * p, L, 1.05 * p), c, { k: p, sem: 1, q: [L, 0, 0, 0] });
        energia('tubo', 'feixe', erguido(b[0], b[1], b[2], d, -f.t * 4, .5 * p, L, .5 * p), [1, 1, .95], { k: p, sem: 4, q: [L, 0, 0, 0] });
        if (typeof Fx !== 'undefined') Fx.feixe(...b, x, y + .2, z, { id, cor: c, larg: .8 * p, dur: .1 }); halo(x, y + .6, z, 4, c, .8);
        luz(x, y + 2, z, 15, c, 1.2);
        for (let i = quantos(100, dt); i > 0; i--) { const u = R_() * TAU, v = e_(3, 11);
          parte({ x, y: y + .3, z, vx: cos(u) * v, vy: e_(3, 11), vz: sin(u) * v, vida: e_(.4, 1), tam: e_(.1, .32), tam2: .02, cor: c, forca: 2.6,
                cel: i & 1 ? 'estrela' : 'faisca', nucleo: 1, grav: 9, estica: i & 1 ? 0 : .05, curva: 4 }); }
        tic -= dt; if (tic <= 0) { tic = .13; explode(e, x, y + .6, z, 3.6, D, 'luz', { ky: 3, k: 3, seco: 1 }); treme(x, y, z, .22);
          if (++nq % 3 === 0) solo('brasa', x, y, z, { raio: 2, cor: c, dur: 2, sai: 1.4, entra: .05, a: .6 });
          if (R_() < .5) onda(x, y + .1, z, { raio: 4, cor: c.map(v => v * .5), dur: .35 }); som('luz', x, y, z, .35, e_(.6, 1)); } },
      { fim() { if (vivoE(e)) { e.gn = null; e.est = 'voa'; const t = vivoE(a.e) ? a.e : a, y = chao(t.x, t.z, y0 + 2);
            fulgor(t.x, y + 1.5, t.z, c, 2.4, { n: 2 }); choque(t.x, y + 1.5, t.z, 16, .7, c); explode(e, t.x, y + 1, t.z, 8, D * 5, 'luz', { ky: 10, k: 9 });
            treme(t.x, y, t.z, 1.1); som('boom', t.x, y, t.z, 1.6, .7);
            solo('rachadura', t.x, y, t.z, { raio: 7, cor: c, dur: 8, sai: 3, entra: .04, esfria: 6 }); } } }); }

  // ================= magias do ramo =================
  const minha = tipo => ativas.find(e => vivoE(e) && e.tipo0 === tipo);
  const jaEsta = tipo => P => { const e = minha(tipo); if (!e || e.preso > 0) return false; if (!ordena(e) && (e.avisoT || 0) < G.t) { e.avisoT = G.t + 1;
      const f = FICHA[tipo]; G.aviso(`${f ? f.esp.nome : 'Fúria'} volta em ${Math.ceil(e.espT)} s`); som('nega'); } return true; };
  for (const k in FICHA) { const f = FICHA[k]; M.magia(k, { nome: f.nome, desc: f.desc, elem: f.elem, ramo: 'pacto', tipo: f.sup ? 'suprema' : 'invoca',
          lema: 'SUPREMA DO PACTO', custo: f.custo, recarga: f.recarga, tempo: f.tempo, alc: 14, pose: 'invoca', selo: 'invoca', frente: false, rec: .5,
          cena: 3, cam: { dist: 6.5, alto: 2.4, fov: 12, inclina: .16 }, antes: jaEsta(k), usa(G, q, a, p) { return !!chama(k, q, { poder: p }); },
          pode: f.sup ? P => { const t = olhaTeto(P.x, P.y, P.z, 11); return t ? 'O teto é baixo demais para o Dragão Ancestral' : ''; }
        : null });
    if (Reg.bicho[k]) Reg.bicho[k].ia = vive; }

  // ================= cartas de pacto =================
  const cartas = {}; let azar = 0, ultima = null; const PALIDO = [.46, .80, 1], podeCarta = k => { const d = Reg.bicho[k];
    return !!d && d.time === 'monstro' && !!d.comp && !!d.golpes && !d.titulo && !/gigante|rei_|^cria_/.test(k); };
  const custoDe = d => Math.round(clamp(14 + (d.hp || 30) * .11 + (d.dano || 8) * .5, 16, 56));
  for (const k in Reg.bicho) if (podeCarta(k)) { const d = Reg.bicho[k];
    M.magia('pacto_' + k, { nome: 'Pacto: ' + d.nome,
          desc: `Assinado a contragosto. ${d.nome} volta em corpo de éter e luta do seu lado por quarenta segundos.`, elem: d.elem || 'eter', ramo: 'pacto',
          tipo: 'invoca', pacto: k, custo: custoDe(d), recarga: 24, tempo: .7, pose: 'invoca', selo: 'invoca', frente: false, rec: .5, antes: jaEsta(k),
    pode: () => cartas[k] ? '' : 'Você ainda não tem esta carta',
      usa(G, q, a, p) { return !!chama(k, q, { poder: p * (1 + .18 * ((cartas[k] || 1) - 1)), casca: PALIDO, vida: 40 }); } }); }
  function daCarta(k, x, y, z) { if (!podeCarta(k)) return false; const novo = !cartas[k]; cartas[k] = Math.min(5, (cartas[k] || 0) + 1); ultima = k;
    Bus.emit('carta-pacto', k, cartas[k]); if (x !== undefined) voaCarta(x, y, z, () => mostraCarta(k, novo)); else mostraCarta(k, novo); return true; }
  Reg.modelo.mag_carta = () => { const m = new Malha(), q = (w, h, c) => [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h],
        [-w, h - c], [-w, -h + c]]; m.cor(0xf3cf7a, { emis: .35, contorno: .6 }); m.extruda(q(.30, .42, .06), .03);
    for (const s of [1, -1]) { m.cor(0x1c1f58, { emis: .3, contorno: 0 }); m.extruda(q(.26, .38, .05), .004, 0, 0, s * .017);
      m.cor([.55, .88, 1], { emis: 1, contorno: 0 });
      m.extruda([[0, .2], [.035, .035], [.16, 0], [.035, -.035], [0, -.2], [-.035, -.035], [-.16, 0], [-.035, .035]], .004, 0, 0, s * .021); } return m; };
  // a carta sai do corpo, gira no ar e vem para a mão
  function voaCarta(x, y, z, fim) { const P = G.player, c = PALIDO; som('eter', x, y, z, 1, 1.4);
    circ(x, y + .06, z, { tipo: 'invoca', raio: 1.4, cor: c, dur: 1.5 }); fulgor(x, y + 1, z, c, .5, { onda: false });
    feitico(1.5, (f, dt, k) => { const s = smooth(.55, 1, k), h = y + .6 + 1.5 * (1 - (1 - Math.min(1, k * 2)) ** 2), X = lerp(x, P.x, s),
          Y = lerp(h, P.y + 1.2, s), Z = lerp(z, P.z, s); solido('mag_carta', X34.sc(X34.ry(X34.at(X, Y, Z), f.t * 7), 1 - .6 * s, 1 - .6 * s, 1 - .6 * s),
            { traco: .6 }); halo(X, Y, Z, 1.5, c, .8); luz(X, Y, Z, 5, c, 1.2);
        for (let i = quantos(34, dt); i > 0; i--) parte({ x: X + e_(-.2, .2), y: Y + e_(-.3, .3), z: Z + e_(-.2, .2), vx: e_(-.6, .6), vy: e_(-.4, .8),
              vz: e_(-.6, .6), vida: e_(.4, .9), tam: e_(.08, .2), tam2: 0, cor: c, forca: 2.4, cel: 'estrela', nucleo: 1, curva: 2 }); }, { fim }); }
  Bus.on('morreu', (e, de) => { if (!G || !e || !podeCarta(e.tipo) || e.invocado || e.time !== 'monstro') return;
      const P = G.player, meu = de && (de === P || de.dono === P || de.time === 'aliado') || e._doJogador && G.t - e._doJogador < 8; if (!meu) return;
      const pac = P.classe === 'pacto', c = cartas[e.tipo] || 0; if (c >= 5) return; azar++;
    const ch = ((pac ? .055 : .025) + azar * (pac ? .006 : .002)) * (1 + (temRPG() && RPG.at ? RPG.at.sorte || 0 : 0)) * (e.elite ? 3 : 1) / (1 + c * .7);
    if (R_() < ch) { azar = 0; const { x, y, z, tipo } = e; espera(.5, () => daCarta(tipo, x, chao(x, z, y + 1), z)); } });

  // ---------- retratos ----------
  const FOTO = new Map(); function retrato(k, tam = 200) { let c = FOTO.get(k + tam); if (c !== undefined) return c; c = null;
    try { if (Reg.kitMonstro && Reg.kitMonstro.retrato) c = Reg.kitMonstro.retrato(G, k, tam, tam, {}); } catch (e) {} FOTO.set(k + tam, c); return c; }
  const el = (t, c, ...f) => { const n = document.createElement(t); if (c) n.className = c; for (const q of f) if (q !== null && q !== undefined) n.append(q);
    return n; };
  const CSS = `.pacto-carta{position:relative;width:132px;aspect-ratio:3/4.15;padding:7px;
      background:linear-gradient(160deg,#fff1c6,#e2ab45 38%,#9a6420 70%,#f3cf7a);
      clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 12px,100% calc(100% - 12px),calc(100% - 12px) 100%,12px 100%,0 calc(100% - 12px),0 12px);
      color:#fff;text-align:center}
    .pacto-carta>.m{position:absolute;inset:6px;background:radial-gradient(90% 60% at 50% 38%,rgba(116,190,255,.75),rgba(48,58,150,.85) 55%,
      #11153f);clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px);
      overflow:hidden}
    .pacto-carta .m::before{content:"";position:absolute;left:50%;top:38%;width:150%;aspect-ratio:1;translate:-50% -50%;
      background:repeating-conic-gradient(rgba(255,255,255,.13) 0 6deg,transparent 6deg 18deg);border-radius:50%}
    .pacto-carta canvas{position:absolute;left:-6%;top:-1%;width:112%;height:auto;filter:drop-shadow(0 0 7px rgba(140,215,255,.9)) hue-rotate(8deg)}
    .pacto-carta b{position:absolute;left:4px;right:4px;bottom:21px;font:700 13px/1.12 var(--f-texto,sans-serif);
      text-shadow:0 1px 3px #0a0d30,0 0 7px #0a0d30} .pacto-carta i{position:absolute;left:0;right:0;bottom:6px;font:normal 10px/1 sans-serif;
      letter-spacing:4px;color:#ffdf8a} .pacto-carta.falta{filter:grayscale(1) brightness(.42)}
    .pacto-carta.falta canvas{filter:brightness(0) opacity(.55)}
    #carta-nova{position:fixed;left:50%;bottom:17%;translate:-50% 0;z-index:26;display:flex;gap:18px;align-items:center;pointer-events:none;
      opacity:0;visibility:hidden} #carta-nova.on{visibility:visible;animation:cartaNova 4.2s cubic-bezier(.16,.84,.3,1) both}
    #carta-nova .t{font:400 26px/1.15 var(--f-titulo,serif);color:#fff;text-shadow:0 2px 10px rgba(6,8,30,.9)}
    #carta-nova .t small{display:block;font:700 13px/1.5 var(--f-texto,sans-serif);letter-spacing:.2em;color:#9fdcff}
    #carta-nova .t em{display:block;font:500 14px/1.4 var(--f-texto,sans-serif);color:#d5ddff}
    @keyframes cartaNova{0%{opacity:0;transform:translateY(60px)}9%{opacity:1;transform:none}86%{opacity:1;transform:none}100%{opacity:0;
      transform:translateY(-24px)}} #carta-nova.on .pacto-carta{animation:cartaGira .9s cubic-bezier(.16,.84,.3,1) both}
    @keyframes cartaGira{from{transform:perspective(600px) rotateY(540deg) scale(.4)}to{transform:none}}
    #pactos{position:absolute;inset:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center}
    #pactos .painel{width:min(1120px,100%);height:min(720px,100%);min-height:0;display:flex;flex-direction:column;padding:22px 26px}
    #pactos .corpo{flex:1;min-height:0;display:grid;grid-template-columns:1fr 300px;gap:22px}
    #pactos .lista{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:12px;align-content:start;
      padding:4px 8px 8px 4px}
    #pactos .lista button{display:block;transition:transform .16s} #pactos .lista .pacto-carta{width:100%}
    #pactos .lista button:hover,#pactos .lista button:focus-visible{transform:translateY(-4px)}
    #pactos .lista button.sel .pacto-carta{box-shadow:none;filter:brightness(1.2)}
    #pactos .lista button.sel{transform:translateY(-4px) scale(1.03)}
    #pactos .fic{display:flex;flex-direction:column;gap:10px;min-height:0;overflow:auto} #pactos .fic .pacto-carta{width:190px;margin:0 auto}
    #pactos h3{font:400 22px/1.2 var(--f-titulo,serif);margin:0} #pactos .fic p{color:var(--texto2);font-size:14px;margin:0}
    #pactos dl{display:grid;grid-template-columns:auto 1fr;gap:2px 14px;margin:0;font-size:14px} #pactos dt{color:var(--texto2)}
    #pactos dd{margin:0;text-align:right;font-weight:700} #pactos .casas{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
    #pactos .casas button{min-height:44px;display:grid;place-items:center}
    #pactos .topo{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}
    #pactos .vazio{grid-column:1/-1;color:var(--texto2);padding:30px 10px;text-align:center}
    @media (max-width:760px){#pactos .corpo{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto;gap:12px}
    #pactos .fic{max-height:46vh;gap:7px} #pactos .fic .pacto-carta{display:none} #pactos .painel{padding:14px}
    #pactos .lista{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}} @media (max-height:460px){#pactos .fic .pacto-carta{display:none}
    #pactos .corpo{grid-template-columns:1fr 270px} #pactos .painel{padding:12px 18px} #pactos .topo{margin-bottom:6px} #pactos .fic{gap:6px}}
    @media (prefers-reduced-motion:reduce){#carta-nova.on .pacto-carta{animation:none}}`; let cssOn = false;
  const estilo = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); };
  function carta(k, tem = true) { const d = Reg.bicho[k], n = cartas[k] || 0, c = el('div', 'pacto-carta' + (tem ? '' : ' falta')), f = retrato(k),
      v = document.createElement('canvas'); if (f) { v.width = f.width; v.height = f.height; v.getContext('2d').drawImage(f, 0, 0); }
    c.append(el('div', 'm', f ? v : null, el('b', '', tem ? d.nome : '???'), el('i', '', tem ? '★'.repeat(n) + '☆'.repeat(5 - n) : ''))); return c; }
  let nova = null; function mostraCarta(k, novo) { if (typeof document === 'undefined') return; estilo(); som('luz');
    if (!nova) { nova = el('div'); nova.id = 'carta-nova'; nova.setAttribute('role', 'status');
      nova.addEventListener('click', () => { if (G.state === 'jogo') { nova.classList.remove('on'); G.abre('pactos'); } });
      nova.addEventListener('animationend', e => { if (e.target === nova) nova.classList.remove('on'); }); document.body.append(nova); }
    nova.style.pointerEvents = G.touch ? 'auto' : ''; nova.textContent = '';
    const t = el('div', 't', el('small', '', novo ? 'CARTA DE PACTO' : 'PACTO FORTALECIDO'), Reg.bicho[k].nome,
        el('em', '', novo ? (G.touch ? 'Toque aqui para abrir o livro e escolher um botão' : Controle.txt('Aperte L para abrir o livro e pôr a carta numa tecla')) :
          `Cópia ${cartas[k]} de 5: volta mais forte`)); nova.append(carta(k), t); nova.classList.remove('on'); void nova.offsetWidth;
    nova.classList.add('on'); }

  // ---------- livro de pactos (tecla L) ----------
  let raiz = null, sel = null; const TEC = ['R', 'F', 'Z', 'X'];
  Reg.tela.pactos = { abre(g) { estilo(); G = g; const L = Object.keys(cartas); if (!sel || !cartas[sel]) sel = ultima || L[0] || null; raiz = el('div');
      raiz.id = 'pactos'; raiz.className = 'fundo-tela'; $('telas').append(raiz); pinta(); }, fecha() { if (raiz) raiz.remove(); raiz = null; },
      tecla(g, k) { if (k === 'Escape' || k === 'KeyL') { g.fecha(); return true; } const i = ['KeyR', 'KeyF', 'KeyZ', 'KeyX'].indexOf(k);
      if (i >= 0 && sel) { poeNaCasa(i); return true; } const T = Object.keys(cartas);
      if (T.length && /^Arrow(Left|Right)$/.test(k)) { sel = T[(T.indexOf(sel) + (k === 'ArrowRight' ? 1 : -1) + T.length) % T.length]; pinta(); return true;
        } return false; }, modo() { if (raiz) pinta(); } };
  function poeNaCasa(i) { const P = G.player, k = 'pacto_' + sel; P.magias = P.magias || [null, null, null, null]; const j = P.magias.indexOf(k);
    if (j >= 0) P.magias[j] = P.magias[i]; P.magias[i] = k; som('eter'); Bus.emit('magias', P.magias, P.suprema); pinta(); }
  function pinta() {
    const P = G.player, T = Object.keys(Reg.bicho).filter(podeCarta), tenho = T.filter(k => cartas[k]), falta = T.filter(k => !cartas[k]);
    raiz.textContent = ''; const h = el('h2', 'titulo-tela', 'Livro de Pactos',
        el('small', '', `${tenho.length} de ${T.length} nomes · ${maximo()} ${maximo() > 1 ? 'criaturas' : 'criatura'} por vez`)),
      x = el('button', 'botao', 'Fechar'); x.onclick = () => G.fecha(); const lista = el('div', 'lista rola');
    if (!tenho.length) lista.append(el('div', 'vazio', 'Nenhum nome escrito ainda. Criaturas vencidas às vezes preferem assinar a sumir: continue lutando.'));
    for (const k of [...tenho, ...falta]) { const b = el('button', k === sel ? 'sel' : '', carta(k, !!cartas[k]));
      b.setAttribute('aria-label', cartas[k] ? Reg.bicho[k].nome : 'Carta desconhecida'); if (cartas[k]) b.onclick = () => { sel = k; pinta(); };
      else b.disabled = true; lista.append(b); }
    const fic = el('div', 'fic'); if (sel && cartas[sel]) { const d = Reg.bicho[sel], m = Reg.magia['pacto_' + sel], dl = el('dl'),
        l = (a, b) => dl.append(el('dt', '', a), el('dd', '', b)); l('Mana', m.custo); l('Recarga', m.recarga + ' s');
      l('Vida', Math.round(d.hp * 1.5 * (1 + .1 * (P.nivel - 1)))); l('Força da carta', '+' + Math.round(((cartas[sel] || 1) - 1) * 18) + '%');
      const cs = el('div', 'casas'); TEC.forEach((t, i) => { const tem = P.magias && P.magias[i] === 'pacto_' + sel,
            b = el('button', 'botao' + (tem ? ' pri' : ''), t); if (Controle.on) b.innerHTML = Controle.glifos(Controle.casa(i)); b.setAttribute('aria-label', `Pôr na tecla ${t}`); b.setAttribute('aria-pressed', tem);
          b.onclick = () => poeNaCasa(i); cs.append(b); });
      fic.append(carta(sel), el('h3', '', d.nome), el('p', '', d.desc || ''), dl, el('p', '', Controle.on ? `Pôr em qual botão, com ${Controle.nome('magia')}?` : 'Pôr na tecla:'), cs); }
      raiz.append(el('div', 'painel', el('div', 'topo', h, x), el('div', 'corpo', lista, fic))); const s = lista.querySelector('.sel'); if (s) s.focus(); }

  Reg.sistema.push({ nome: 'invocacao', ordem: 67, inicia(g) { G = g; }, novo(g) { G = g; ativas.length = 0; for (const k in cartas) delete cartas[k];
        azar = 0; sel = ultima = null; },
    // as criaturas do pacto atravessam portais com o dono
    saiDim() { for (const e of ativas) { e.g = e.gn = e.faz = e.rota = e.alvo = null; e.preso = 0; e.chega = 1; } },
    tecla(g, k) { if (k === 'KeyL' && g.state === 'jogo') { g.abre('pactos'); return true; } return false; },
      atualiza(g) { let j = 0; for (const e of ativas) if (vivoE(e)) ativas[j++] = e; ativas.length = j; if (!j || !g.ready) return;
      const W = g.world, P = g.player; if (W.em(P.x, P.y, P.z) === -1) return;
      // ents.js congela quem está em terreno descarregado: sem este resgate a criatura ficaria presa lá, ocupando a vaga para sempre
      for (const e of ativas) if (e.chega || W.em(e.x, e.y, e.z) === -1 && !(e.y > CH - 2)) traz(e, 1); },
    salva() { return { cartas: { ...cartas }, azar }; },
      carrega(g, o) { for (const k in o.cartas || {}) if (podeCarta(k)) cartas[k] = clamp(o.cartas[k] | 0, 1, 5); azar = o.azar || 0; } });
  return { ativas, get max() { return maximo(); }, chama, ordena, dispensa, pronta, cartas, daCarta, ficha: FICHA };
})();
