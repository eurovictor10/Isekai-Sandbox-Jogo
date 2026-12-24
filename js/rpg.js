// Isekai Sandbox — RPG: atributos, dano, efeitos de estado, experiência, equipamento, afixos e saque.
// A árvore e as classes ficam em habilidades.js; receitas, lojas, bigorna, runas, baús e vasos em receitas.js. Tudo mora no mesmo global RPG.
'use strict';
/* GUIA RÁPIDO PARA OS OUTROS MÓDULOS
   ATRIBUTOS (RPG.at, sempre prontos; quem mexe em algo que conta chama RPG.recalcula())
     hp mana vigor  máximos              ataque magia  poder físico e mágico: 10 = normal, 20 = o dobro do dano
     defesa  número de vitrine (P.defesa já vem convertida para a fórmula de fere)
     crit 0..1   critDano 1.6 = +60%     vel 1 = normal (já aplicada em P.velMult)
     recarga  REDUÇÃO, de 0 a .5: tempo final = magia.recarga * (1 - RPG.at.recarga)
     xp sorte .1 = +10%   regen regenMana por segundo   roubo espinhos resist chefe elemental 0..1
   DANO       RPG.dano(quem, base, elem, { magia, item, crit }) → número que também traz .dano e .crit. RPG.critou diz se o último saiu crítico (repasse em g.crit).
              Escolhe o atributo assim: magia: true|false manda; senão item (cajado e grimório = magia, o resto = ataque); item vazio com elemento = feitiço.
   PASSIVAS   RPG.passiva('pulo_duplo') → 0 (não tem) ou o nível. Lista comentada em RPG.PASSIVAS (habilidades.js).
   EFEITOS    RPG.efeito(ent, 'fogo', segundos, f, de). O que f quer dizer: fogo veneno = dano por segundo · gelo 1 = lento, 2 = congela ·
              lento forca defesa agilidade marca = fração (.3) · escudo = vida extra · regen = cura por segundo · atordoado medo raio = tanto faz.
              RPG.tem(ent, k) → { k, t, f, t0 } ou null · RPG.cura(ent, k) encerra · RPG.EFEITOS[k] = { nome, cor, bom, svg (caminho 24×24) }.
              Atordoar, congelar, assustar e frear já funcionam sozinhos em qualquer bicho: a IA não precisa conferir nada.
   MOCHILA    espaço = { id, n, d?, af?, m?, e? }: af = afixos [[chave, valor]], m = melhoria 1..5, e = runa. Mova o objeto inteiro; não recrie.
              RPG.nome(espaco) .rar(espaco) .preco(espaco) .ficha(espaco) → o item com tudo somado · RPG.dica(espaco) → texto pronto para a tela.
              RPG.da(chave|espaco, n) guarda na mochila e solta no chão o que não couber.
   EQUIPAR    P.equip[parte] = espaço | null · RPG.PARTES · RPG.equipa(i) · RPG.tira(parte) · RPG.compara(espaco) → [{ k, nome, de, para, bom }]
   XP         RPG.xp(n). P.xp é o progresso dentro do nível; RPG.precisa(P.nivel) é quanto o nível pede.
   SAQUE      RPG.saque('comum'|'raro'|'epico'|'chefe' | [[item, chance, min, max]...] | entidade, nivel) → [espaços] · RPG.solta(lista, x, y, z)
              Bicho morto pelo jogador ou por aliado já dá xp, moedas e saque sozinho (Bus 'morreu'), chefes inclusive.
   NÍVEL      RPG.nivelaBicho(ent, n) escala vida e dano de uma entidade · RPG.escalaVida(n) · RPG.escalaDano(n)
   EVENTOS    xp(n) nivel(n) atributos(at) aprendeu(chave) classe(k) equipou(parte, espaco) efeito(ent, k, seg) bau(marca, lista) melhorou(espaco)
              encantou(espaco) fabricou(id, n) moedas(n, total) comprou(id, n) vendeu(id, n) */
const RPG = (() => {
  let G = null, sujo = true;
  const MAX = 50, at = {}, BASE = { hp: 100, mana: 50, vigor: 100 };
  const PARTES = ['cabeca', 'corpo', 'botas', 'escudo', 'capa', 'anel', 'amuleto'];
  const NOME_PARTE = { cabeca: 'Cabeça', corpo: 'Corpo', botas: 'Botas', escudo: 'Escudo', capa: 'Capa', anel: 'Anel', amuleto: 'Amuleto' };
  const temFx = () => typeof Fx !== 'undefined';
  const hex01 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  // ================= bônus: tudo que itens, nós, conjuntos, runas e afixos podem dar. pc = aparece com % =================
  const BONUS = {
    hp: { nome: 'Vida' }, hpPc: { nome: 'Vida', pc: 1 }, mana: { nome: 'Mana' }, manaPc: { nome: 'Mana', pc: 1 }, vigor: { nome: 'Vigor' },
    dano: { nome: 'Ataque', pc: 1 }, magia: { nome: 'Magia', pc: 1 }, def: { nome: 'Defesa' }, defPc: { nome: 'Defesa', pc: 1 },
    crit: { nome: 'Chance de crítico', pc: 1, x: 100 }, critDano: { nome: 'Dano crítico', pc: 1 }, vel: { nome: 'Velocidade', pc: 1 },
    recarga: { nome: 'Recarga mais rápida', pc: 1 }, xp: { nome: 'Experiência', pc: 1 }, sorte: { nome: 'Sorte', pc: 1 },
    regen: { nome: 'Vida por segundo' }, regenMana: { nome: 'Mana por segundo' }, roubo: { nome: 'Roubo de vida', pc: 1 },
    espinhos: { nome: 'Dano devolvido', pc: 1 }, resist: { nome: 'Resistência elemental', pc: 1 }, chefe: { nome: 'Dano em chefes', pc: 1 },
    cad: { nome: 'Rapidez do golpe', pc: 1 }, elemental: { nome: 'Dano elemental', pc: 1 },
  };
  const num = v => (Math.abs(v) < 10 && Math.abs(v % 1) > .04 ? (Math.round(v * 10) / 10).toString().replace('.', ',') : Math.round(v).toString());
  const textoBonus = (k, v) => {
    const b = BONUS[k]; if (!b) return `${k} ${v}`;
    const q = v * (b.x || 1); return `${q >= 0 ? '+' : '−'}${num(Math.abs(q))}${b.pc ? '%' : ''} ${b.nome}`;
  };

  // ================= afixos: os sobrenomes que o acaso dá às peças raras =================
  // onde: A arma, V armadura e capa, E escudo, J anel e amuleto. faixa = [mínimo, máximo]; épicos e lendários puxam para cima
  const AFIXOS = {
    furia: { nome: 'da Fúria', onde: 'AJ', b: 'dano', faixa: [6, 13] }, falcao: { nome: 'do Falcão', onde: 'AJ', b: 'crit', faixa: [.03, .07] },
    carrasco: { nome: 'do Carrasco', onde: 'A', b: 'critDano', faixa: [12, 28] }, sede: { nome: 'da Sede', onde: 'A', b: 'roubo', faixa: [2, 4] },
    sabio: { nome: 'do Sábio', onde: 'AVJ', b: 'magia', faixa: [6, 13] }, brisa: { nome: 'da Brisa', onde: 'A', b: 'cad', faixa: [5, 11] },
    gigante: { nome: 'do Mata-Gigantes', onde: 'A', b: 'chefe', faixa: [10, 20] }, prisma: { nome: 'do Prisma', onde: 'AJ', b: 'elemental', faixa: [8, 18] },
    urso: { nome: 'do Urso', onde: 'VEJ', b: 'hp', faixa: [12, 30] }, rocha: { nome: 'da Rocha', onde: 'VE', b: 'def', faixa: [2, 4] },
    lua: { nome: 'da Lua', onde: 'VJ', b: 'mana', faixa: [10, 26] }, vento: { nome: 'do Vento', onde: 'V', b: 'vel', faixa: [2, 5] },
    primavera: {
      nome: 'da Primavera', onde: 'VEJ', b: 'regen', faixa: [.4, 1.2]
    }, espinho: { nome: 'dos Espinhos', onde: 'VE', b: 'espinhos', faixa: [6, 14] },
    ampulheta: { nome: 'da Ampulheta', onde: 'VJ', b: 'recarga', faixa: [3, 7] }, fortuna: { nome: 'da Fortuna', onde: 'VJ', b: 'sorte', faixa: [6, 14] },
    veu: { nome: 'do Véu', onde: 'VE', b: 'resist', faixa: [5, 11] }, mestre: { nome: 'do Mestre', onde: 'J', b: 'xp', faixa: [4, 9] },
  };
  const ondeDe = it => it.tipo === 'arma' ? 'A' : it.parte === 'escudo' ? 'E' : it.parte === 'anel' || it.parte === 'amuleto' ? 'J' : it.parte ? 'V' : '';
  const arredonda = v => v < 1 ? Math.round(v * 1000) / 1000 : v < 5 ? Math.round(v * 10) / 10 : Math.round(v);
  // Cria um espaço de mochila com afixos sorteados. o: { rng, af: quantos (padrão pela raridade), m: melhoria }
  function sorteiaItem(k, o = {}) {
    const id = qualId(k), it = thing(id), s = { id, n: 1 }, r = o.rng || Math.random;
    if (it.dur) s.d = it.dur;
    if (id < 256 || !ondeDe(it)) return s;
    const rr = it.rar || 0, n = o.af ?? [0, 0, 1, 2, 3][rr], af = [], magica = it.tipo !== 'arma' || it.mana > 0;
    const pool = Object.keys(AFIXOS).filter(q => AFIXOS[q].onde.includes(ondeDe(it)) && (magica || AFIXOS[q].b !== 'magia'));
    while (af.length < n && pool.length) {
      const q = pool.splice(Math.min(pool.length - 1, r() * pool.length | 0), 1)[0], [a, b] = AFIXOS[q].faixa;
      const f = Math.min(1, r() * .8 + rr * .08); af.push([q, arredonda((a + (b - a) * f) * (1 + Math.max(0, rr - 2) * .22))]);
    }
    if (af.length) s.af = af; if (o.m) s.m = o.m; return s;
  }

  // ================= ficha: o item com afixos, melhoria e runa somados =================
  // Aceita espaço de mochila, espaço salvo ({ k }), definição de item, chave ou número
  function espaco(s) {
    if (!s) return null; if (typeof s !== 'object') return { id: qualId(s), n: 1 };
    if (s.key) return { id: s.id, n: 1 }; if (s.id !== undefined) return s;
    return s.k !== undefined && ID[s.k] !== undefined ? Object.assign(s, { id: ID[s.k], n: s.n || 1 }) : null;
  }
  const especial = s => !!(s && (s.af || s.m || s.e)), fichas = new Map();
  const sigDe = s => s.id + '|' + (s.m || 0) + '|' + (s.e || '') + '|' + (s.af ? s.af.join() : '');
  const runaDe = s => s.e && RPG.RUNAS ? RPG.RUNAS[s.e] : null;
  function ficha(q) {
    const s = espaco(q), it = s && thing(s.id); if (!it || s.id < 256) return it || null;
    const sg = sigDe(s); let f = fichas.get(sg); if (f) return f;
    const B = {}, soma = (k, v) => { B[k] = (B[k] || 0) + v; }, m = s.m || 0, ru = runaDe(s);
    f = Object.create(it); f.base = it; f.bonusTotal = B; f.m = m; f.runa = s.e || null;
    for (const k in it.bonus || {}) soma(k, it.bonus[k] * (1 + m * .08));
    for (const [a, v] of s.af || []) if (AFIXOS[a]) soma(AFIXOS[a].b, v);
    if (it.def) f.def = Math.round((it.def * (1 + m * .1) + (it.def > 2 ? 0 : m * .4)) * 10) / 10;
    if (ru) { const b = it.tipo === 'arma' ? ru.arma : ru.veste; for (const k in b) soma(k, b[k]); if (it.tipo === 'arma') f.elem = ru.elem; }
    if (it.tipo === 'arma') {
      f.dano = Math.round(it.dano * (1 + m * .09) * (ru ? 1.08 : 1) * 10) / 10;
      if (B.cad) f.cad = it.cad / (1 + B.cad / 100); f.crit = (it.crit || 0) + (B.crit || 0);
    }
    f.name = nome(s); if (fichas.size > 400) fichas.clear(); fichas.set(sg, f); return f;
  }
  function nome(q) {
    const s = espaco(q), it = s && thing(s.id); if (!it) return ''; if (s.id < 256) return it.name;
    const a = s.af && s.af[0] && AFIXOS[s.af[0][0]]; return it.name + (a ? ' ' + a.nome : '') + (s.m ? ' +' + s.m : '');
  }
  const rar = q => { const s = espaco(q), it = s && thing(s.id); return it && s.id >= 256 ? it.rar || 0 : 0; };
  // Valor justo em áureos (a loja vende um pouco acima e compra bem abaixo)
  const precoBloco = b => /^bloco_/.test(b.key) || b.key === 'motor_eter' ? 260 : b.light[0] + b.light[1] + b.light[2] > 18 ? 8 : b.build ? 3 : 1;
  function preco(q) {
    const s = espaco(q), it = s && thing(s.id); if (!it) return 0; if (s.id < 256) return it.preco ?? precoBloco(it); if (it.tipo === 'missao') return 0;
    const gasto = s.d !== undefined && it.dur ? .25 + .75 * s.d / it.dur : 1, luxo = 1 + (s.af ? s.af.length * .3 : 0) + (s.m || 0) * .25 + (s.e ? .35 : 0);
    return Math.max(1, Math.round((it.preco || 0) * luxo * gasto));
  }

  // ================= conjuntos: 2 peças acordam o primeiro bônus; 3 peças, o segundo =================
  const CONJ = {
    couro: { nome: 'Pele de Caçador', 2: { vel: 4 }, 3: { crit: .04, vigor: 15 }, frase: 'Leve como quem não quer ser notado.' },
    ferro: { nome: 'Juramento de Ferro', 2: { hp: 20 }, 3: { defPc: 12, espinhos: 6 }, frase: 'Aguenta primeiro, reclama depois.' },
    mago: { nome: 'Primeira Lição', 2: { mana: 20 }, 3: { magia: 12, regenMana: 1 }, frase: 'O chapéu pontudo não é opcional.' },
    ronin: { nome: 'Caminho sem Senhor', 2: { crit: .05 }, 3: { critDano: 25, dano: 6 }, frase: 'Um corte, uma decisão.' },
    lume: { nome: 'Canto da Folha', 2: { regen: 1 }, 3: { vel: 6, regenMana: 1.5 }, frase: 'A floresta empresta o fôlego.' },
    boreal: { nome: 'Coração do Inverno', 2: { resist: 10, hp: 25 }, 3: { defPc: 14 }, passiva: 'gelo_eterno', frase: 'Quem bate em você sente frio.' },
    vapor: { nome: 'Pressão Máxima', 2: { dano: 8 }, 3: { dano: 6, recarga: 8 }, passiva: 'valvula', frase: 'Se apitar, corra. Para cima deles.' },
    solar: {
      nome: 'Guarda da Alvorada', 2: { hp: 40, resist: 6 }, 3: { defPc: 12, elemental: 10 }, passiva: 'luz_guardia', frase: 'Hélia só entrega a quem volta.'
    },
    umbral: { nome: 'Pacto da Meia-Noite', 2: { crit: .06 }, 3: { roubo: 4, critDano: 25 }, frase: 'A sombra também protege, se você pedir com jeito.' },
    draconico: {
      nome: 'Sangue de Dragão', 2: { dano: 10, resist: 10 }, 3: { hpPc: 12, dano: 8 }, passiva: 'sopro_fatal', frase: 'As escamas ainda estão quentes.'
    },
    astral: {
      nome: 'Véu de Estrelas', 2: { magia: 14, mana: 60 }, 3: { recarga: 15, magia: 10 }, passiva: 'estrela_guia',
      frase: 'Costurado com o céu que sobrou do outro lado.'
    },
  };
  const TEXTO_CONJ = {
    gelo_eterno: 'Quem acerta você fica lento por 2 s.', valvula: 'Abaixo de metade da vida, ataque +20%.',
    luz_guardia: 'Ao cair abaixo de 30% da vida, ganha um escudo de luz (a cada 45 s).', sopro_fatal: 'Golpes críticos incendeiam.',
    estrela_guia: 'Derrotar inimigos devolve 6% da mana.',
  };
  // Conjuntos vestidos agora: [{ k, tem, nome, 2, 3, passiva, frase }]
  function conjuntos(eq = G.player.equip) {
    const n = {};
    for (const p of ['cabeca', 'corpo', 'botas']) { const s = espaco(eq[p]), it = s && ITEMS[s.id]; if (it && it.conj) n[it.conj] = (n[it.conj] || 0) + 1; }
    return Object.keys(n).filter(k => CONJ[k]).map(k => ({ k, tem: n[k], ...CONJ[k] }));
  }

  // ================= atributos =================
  let passivas = {};
  const junta = (S, b, k = 1) => { for (const q in b) S[q] = (S[q] || 0) + b[q] * k; };
  function calcula(P, eq = P.equip, mao = P.item) {
    const S = {}, ps = {}, L = P.nivel || 1; let armadura = 0, v = 1;
    for (const p of PARTES) {
      const f = eq[p] && ficha(eq[p]); if (!f) continue; junta(S, f.bonusTotal); armadura += f.def || 0;
      if (f.mana) junta(S, { mana: f.mana * 2, magia: f.mana });
    }
    const a = mao && mao.id >= 256 ? ficha(mao) : null;
    if (a && a.tipo === 'arma') { junta(S, { ...a.bonusTotal, crit: a.crit || 0, cad: 0 }); if (a.mana) junta(S, { magia: a.mana * 1.6 }); }
    for (const c of conjuntos(eq)) { if (c.tem >= 2) junta(S, c[2]); if (c.tem >= 3) { junta(S, c[3]); if (c.passiva) ps[c.passiva] = 1; } }
    for (const k in P.nos || {}) {
      const n = Reg.no[k], q = P.nos[k]; if (!n || !q) continue; if (n.bonus) junta(S, n.bonus, q);
      if (n.passiva) ps[n.passiva] = Math.max(ps[n.passiva] || 0, q);
    }
    const cl = RPG.CLASSES && RPG.CLASSES[P.classe]; if (cl) { junta(S, cl.bonus || {}); junta(S, cl.cresce || {}, L - 1); }
    for (const e of P.efeitos || []) {
      if (e.k === 'forca') junta(S, { dano: e.f * 100, magia: e.f * 60 }); else if (e.k === 'defesa') junta(S, { defPc: e.f * 100 });
      else if (e.k === 'medo') junta(S, { dano: -25 });
      else if (e.k === 'agilidade') { v += e.f; junta(S, { crit: e.f * .2 }); } else if (e.k === 'lento') v *= 1 - Math.min(.8, e.f);
      else if (e.k === 'gelo') v *= e.f >= 2 ? .15 : .6;
    }
    if (ps.valvula && P.hp < P.hpMax * .5) junta(S, { dano: 20 });
    const g = q => S[q] || 0, cresce = 1 + .055 * (L - 1), poder = q => Math.round(100 * cresce * Math.max(.2, 1 + g(q) / 100)) / 10;
    const A = {
      hp: Math.round((BASE.hp + 9 * (L - 1) + g('hp')) * (1 + g('hpPc') / 100)), mana: Math.round(
        (BASE.mana + 4 * (L - 1) + g('mana')) * (1 + g('manaPc') / 100)),
      vigor: Math.round(BASE.vigor + .8 * (L - 1) + g('vigor')), ataque: poder('dano'), magia: poder('magia'),
      defesa: Math.round((armadura + g('def') + .3 * (L - 1)) * (1 + g('defPc') / 100) * 10) / 10,
      crit: Math.min(.8, .05 + g('crit')), critDano: 1.6 + g('critDano') / 100, vel: Math.max(.1, v + g('vel') / 100
      ), recarga: Math.min(.5, g('recarga') / 100),
      xp: g('xp') / 100, sorte: g('sorte') / 100, regen: g('regen'), regenMana: g('regenMana'), roubo: g('roubo') / 100, espinhos: g('espinhos') / 100,
      resist: Math.min(.6, g('resist') / 100), chefe: g('chefe') / 100, elemental: g('elemental') / 100,
    };
    // defesa de vitrine → defesa da fórmula de fere: a mesma armadura protege menos contra o mundo de nível alto
    A.reducao = A.defesa / (A.defesa + 13 + 1.1 * L); A.defFere = 10 * A.reducao / (1 - A.reducao); return { A, ps };
  }
  function recalcula() {
    const P = G && G.player; if (!P) return at; sujo = false;
    const cheio = P.hp >= P.hpMax - .5, manaCheia = P.mana >= P.manaMax - .5, { A, ps } = calcula(P); Object.assign(at, A); passivas = ps;
    P.hpMax = A.hp; P.manaMax = A.mana; P.vigorMax = A.vigor; P.defesa = A.defFere; P.velMult = A.vel;
    if (!P.morto) { P.hp = cheio && P.hp > 0 ? A.hp : Math.min(P.hp, A.hp); P.mana = manaCheia ? A.mana : Math.min(P.mana, A.mana); }
    P.vigor = Math.min(P.vigor ?? A.vigor, A.vigor); Bus.emit('atributos', at); return at;
  }
  const passiva = k => passivas[k] || 0;
  // O que muda se eu vestir (ou empunhar) isto? → [{ k, nome, de, para, bom, pc }]
  const ROTULO = {
    hp: 'Vida', mana: 'Mana', vigor: 'Vigor', ataque: 'Ataque', magia: 'Magia', defesa: 'Defesa', crit: 'Crítico', critDano: 'Dano crítico', vel: 'Velocidade',
    sorte: 'Sorte', roubo: 'Roubo de vida', regen: 'Vida por segundo', regenMana: 'Mana por segundo', resist: 'Resistência',
  };
  const PC = { crit: 1, critDano: 1, vel: 1, sorte: 1, roubo: 1, resist: 1 };
  function compara(q) {
    const s = espaco(q), it = s && ITEMS[s.id], P = G.player, L = []; if (!it) return L; const arma = it.tipo === 'arma';
    if (!arma && !PARTES.includes(it.parte)) return L;
    const a = calcula(P).A, b = arma ? calcula(P, P.equip, s).A : calcula(P, { ...P.equip, [it.parte]: s }).A;
    if (arma) { const x = P.arma, y = ficha(s); L.push({ k: 'dano', nome: 'Dano por golpe', de: x ? x.dano : 0, para: y.dano, bom: !x || y.dano > x.dano }); }
    for (const k in ROTULO) if (Math.abs(a[k] - b[k]) > 1e-4) L.push({ k, nome: ROTULO[k], de: a[k], para: b[k], bom: b[k] > a[k], pc: !!PC[k] }); return L;
  }

  // ================= dica: o texto de um item, pronto para a tela =================
  const CLASSE = {
    espada: 'Espada', katana: 'Katana', montante: 'Montante', lanca: 'Lança', adagas: 'Adagas', arco: 'Arco', cajado: 'Cajado', grimorio: 'Grimório',
    martelo: 'Martelo', pistola: 'Pistola' };
  const TIPO = {
    material: 'Material', ferramenta: 'Ferramenta', armadura: 'Armadura', acessorio: 'Acessório', comida: 'Comida', pocao: 'Poção', missao: 'Item de missão',
    especial: 'Especial' };
  const ELEM = {
    fogo: 'Fogo', gelo: 'Gelo', raio: 'Raio', vento: 'Vento', luz: 'Luz', sombra: 'Sombra', terra: 'Terra', eter: 'Éter', agua: 'Água', veneno: 'Veneno'
  };
  /* → { nome, rar, raridade, tipo, linhas: [{ t: texto, cor? }], frase, preco, conjunto: { nome, tem, frase, partes: [{ n, t, ativo }] } } */
  function dica(q) {
    const s = espaco(q), it = s && thing(s.id); if (!it) return null;
    const o = { nome: nome(s), rar: rar(s), raridade: RAR[rar(s)].nome, tipo: 'Bloco', linhas: [], frase: Controle.txt(it.desc || ''), preco: preco(s) },
      l = (t, cor) => o.linhas.push({ t, cor });
    if (s.id < 256) { if (it.uso) l(Controle.txt('Use com o botão direito')); return o; }
    const f = ficha(s), m = s.m || 0, ru = runaDe(s); o.tipo = it.tipo === 'arma' ? CLASSE[it.classe] : it.parte ? NOME_PARTE[it.parte] : TIPO[it.tipo];
    if (it.tipo === 'arma') {
      l(`${num(f.dano)} de dano por golpe`, '#ffffff'); l(`${num(1 / f.cad)} golpes por segundo · alcance ${num(f.alc)}`);
      if (f.elem) l(`Elemento ${ELEM[f.elem]}`, EL_COR[f.elem]);
      if (it.mana) l(textoBonus('magia', it.mana * 1.6)); if (it.crit) l(textoBonus('crit', it.crit));
    }
    if (it.tool) l(`Força de mineração ${it.tier}`); if (f.def) l(`${num(f.def)} de defesa`, '#ffffff');
    if (it.parte && it.mana) { l(textoBonus('mana', it.mana * 2)); l(textoBonus('magia', it.mana)); }
    for (const k in it.bonus || {}) l(textoBonus(k, it.bonus[k] * (1 + m * .08)));
    for (const [a, v] of s.af || []) if (AFIXOS[a]) l(textoBonus(AFIXOS[a].b, v), '#8fe3ff');
    if (ru) l(`Runa ${ru.nome}: ${ru.texto(ondeDe(it))}`, ru.cor); if (it.cura) l(`Recupera ${it.cura} de vida`);
    if (it.mana && it.tipo === 'pocao') l(`Recupera ${it.mana} de mana`);
    if (EFEITOS[it.efeito]) l(`${EFEITOS[it.efeito].nome} por ${it.dura || (it.tipo === 'pocao' ? 60 : 90)} s`, EFEITOS[it.efeito].cor);
    if (s.d !== undefined && it.dur) l(`Durabilidade ${s.d} de ${it.dur}`);
    const c = CONJ[it.conj]; if (c) {
      const t = (conjuntos().find(x => x.k === it.conj) || { tem: 0 }).tem, b = q => Object.keys(q).map(k => textoBonus(k, q[k])).join(', ');
      o.conjunto = { nome: c.nome, tem: t, frase: c.frase, partes: [{ n: 2, t: b(c[2]), ativo: t >= 2 }, {
        n: 3, t: b(c[3]) + (c.passiva ? '. ' + TEXTO_CONJ[c.passiva] : ''), ativo: t >= 3
      }] };
    } return o;
  }
  const EL_COR = {
    fogo: '#ff8a4a', gelo: '#8fdcff', raio: '#ffe45c', vento: '#9df5cf', luz: '#ffeaa0', sombra: '#b07cff', terra: '#d9a56c', eter: '#d59bff', agua: '#6ab8ff',
    veneno: '#9fe05a'
  };

  // ================= dano =================
  // Devolve um Number com { dano, crit } pendurados: serve em conta direta e em quem prefere ler os campos
  const MAGICAS = { cajado: 1, grimorio: 1 }, pacote = (v, crit) => Object.assign(Object(v), { dano: v, crit });
  let critou = false;
  function dano(quem, base, elem, o = {}) {
    critou = false; const P = G && G.player; if (!P || quem !== P) return pacote(base, false); if (sujo) recalcula();
    const it = 'item' in o ? o.item : P.item && ITEMS[P.item.id], mag = o.magia ?? (it ? !!MAGICAS[it.classe] : !!elem),
      chance = at.crit + (+o.crit || 0) + (RPG.critExtra ? RPG.critExtra(P, elem, mag) : 0);
    let v = base * (mag ? at.magia : at.ataque) / 10; if (elem) v *= 1 + at.elemental; if (!('item' in o)) v *= .93 + Math.random() * .14;
    const crit = critou = Math.random() < chance; return pacote(Math.max(1, crit ? v * at.critDano : v), crit);
  }

  // ================= efeitos de estado =================
  const EFEITOS = {
    fogo: { nome: 'Queimando', cor: '#ff8a3c', svg: 'M12 2C13 7 6 9 6 15a6 6 0 0 0 12 0c0-3-2-4-2-7-2 1-3 3-3 5-2-2-2-7-1-11Z' },
    gelo: {
      nome: 'Congelado', cor: '#8fe3ff',
      svg: 'M11 2h2v5l3-2 1 2-4 3v1l5-3 1 2-5 2 5 2-1 2-5-3v1l4 3-1 2-3-2v5h-2v-5l-3 2-1-2 4-3v-1l-5 3-1-2 5-2-5-2 1-2 5 3v-1L7 7l1-2 3 2Z'
    },
    raio: { nome: 'Eletrizado', cor: '#ffe95c', svg: 'M14 2 5 14h6l-2 8 10-13h-6l3-7Z' },
    veneno: { nome: 'Envenenado', cor: '#8ee05a', svg: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Zm-4 13a4 4 0 0 0 4 4v-2a2 2 0 0 1-2-2Z' },
    lento: { nome: 'Lento', cor: '#a9b3d8', svg: 'M6 3h12v3l-4.500 6 4.500 6v3H6v-3l4.500-6L6 6Z' },
    atordoado: { nome: 'Atordoado', cor: '#ffd35c', svg: 'M12 3l2 5 5 .4-4 3.300 1.300 5L12 14l-4.300 2.700L9 11.700 5 8.400 10 8Zm-8 15h16v2H4Z' },
    forca: { nome: 'Força', cor: '#ff9d4d', bom: 1, svg: 'M14 3l7 7-2 2-1-1-7 7 1 1-2 2-2-3-3 3-2-2 3-3-3-2 2-2 1 1 7-7-1-1Z' },
    defesa: { nome: 'Pele de pedra', cor: '#c3cbe0', bom: 1, svg: 'M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5Z' },
    agilidade: {
      nome: 'Agilidade', cor: '#9dffd9', bom: 1,
      svg: 'M3 7h11a2.500 2.500 0 1 0-2.500-2.500h-2A4.500 4.500 0 1 1 14 9H3Zm0 4h15a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H3Zm0 4h8a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H3Z'
    },
    regen: { nome: 'Regeneração', cor: '#7ff0a0', bom: 1, svg: 'M12 21C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 21Z' },
    escudo: { nome: 'Barreira', cor: '#8fc8ff', bom: 1, svg: 'M12 2l9 5v10l-9 5-9-5V7Zm0 3L6 8.500v7l6 3.500 6-3.500v-7Z' },
    marca: {
      nome: 'Marcado', cor: '#ff6a8a', svg: 'M11 2h2v3a7 7 0 0 1 6 6h3v2h-3a7 7 0 0 1-6 6v3h-2v-3a7 7 0 0 1-6-6H2v-2h3a7 7 0 0 1 6-6Zm1 5a5 5 0 1 0 .1 0Z'
    },
    medo: { nome: 'Apavorado', cor: '#b48cff', svg: 'M12 2a8 8 0 0 1 8 8v12l-3-2-2.500 2-2.500-2-2.500 2L7 20l-3 2V10a8 8 0 0 1 8-8Z' },
  };
  const COR_EF = {}; for (const k in EFEITOS) COR_EF[k] = hex01(EFEITOS[k].cor);
  // Tingimento do corpo: [r, g, b, força]
  const TINTA = {
    fogo: [1, .42, .1, .2], gelo: [.45, .8, 1, .42], raio: [1, .95, .4, .16], veneno: [.45, .95, .25, .24], medo: [.55, .35, 1, .22], marca: [1, .3, .45, .1]
  };
  const tem = (ent, k) => { const L = ent && ent.efeitos; if (L) for (let i = 0; i < L.length; i++) if (L[i].k === k) return L[i]; return null; };
  const ehChefe = e => !!(e.def && e.def.chefe) || e.time === 'chefe';
  // Reações: misturar elementos compensa
  const REACAO = {
    'fogo+gelo': { t: 'DERRETEU', cor: [1, .72, .42], fx: 'vapor', dano: 1.2, some: 1 }, 'gelo+fogo': {
      t: 'CHOQUE TÉRMICO', cor: [.62, .9, 1], fx: 'vapor', dano: 1.2, some: 1
    },
    'raio+gelo': { t: 'ESTILHAÇOU', cor: [.82, .95, 1], fx: 'gelo', dano: 1.6 }, 'fogo+veneno': {
      t: 'EXPLODIU', cor: [.85, 1, .42], fx: 'explosao', dano: 1.4, area: 3.2
    },
  };
  function reage(ent, k, de) {
    for (const e of ent.efeitos) {
      const r = REACAO[k + '+' + e.k]; if (!r) continue; cura(ent, e.k); const h = ent.h || 1.75, n = (ent._ultDano || 8) * r.dano * .5;
      if (temFx()) {
        Fx.numero(ent.x, ent.y + h + .5, ent.z, r.t, { cor: r.cor, tam: .72, vy: 1.1 }); Fx.solta(r.fx, ent.x, ent.y + h * .5, ent.z, { esc: 1.1 });
      }
      if (ent !== G.player) golpeSeco(ent, n, k, de);
      if (r.area) for (const q of G.ents.perto(ent.x, ent.y + 1, ent.z, r.area, q => q !== ent && hostil(de, q))) golpeSeco(q, n * .7, k, de);
      return r;
    } return null;
  }
  function efeito(ent, k, seg = 3, f = 1, de = null) {
    const E = EFEITOS[k]; if (!G || !ent || !E || ent.morto || (ent.def && ent.def.intocavel)) return null; const P = G.player;
    if (ent.remoto || Juntos.encena) return Juntos.efeito(ent, k, seg, f, de);
    if (!ent.efeitos) ent.efeitos = [];
    if (!E.bom) {
      if (ent === P) { if (P.invul > 0 || G.modo === 'criativo' && Criativo.op.imortal) return null; seg *= 1 - (at.resist || 0); }
      // chefe não para: só freia (force com f ≥ 2)
      if (ehChefe(ent)) {
        if (k === 'medo') return null; if (k === 'atordoado' && f < 2) { k = 'lento'; f = .25; seg *= .6; } else if (k === 'gelo') { f = 1; seg *= .5; }
      }
      if (de) { const r = reage(ent, k, de); if (ent.morto || (r && r.some)) return null; }
    }
    let e = tem(ent, k);
    if (e) {
      e.t = Math.max(e.t, seg); e.f = Math.max(e.f, f); e.de = de || e.de; e.t0 = Math.max(e.t0 || 0, e.t);
    } else ent.efeitos.push(e = { k, t: seg, f, t0: seg, de, tic: .5, fx: 0 });
    if (ent === P) sujo = true; Bus.emit('efeito', ent, k, seg); return e;
  }
  function cura(ent, k) {
    const L = ent.efeitos, i = L ? L.findIndex(e => e.k === k) : -1; if (i >= 0) L.splice(i, 1); if (G && ent === G.player) sujo = true; return i >= 0;
  }
  // Dano direto, sem empurrão nem parada de tempo: queimadura, veneno, espinhos e reações. Não mata o jogador
  function golpeSeco(e, n, k, de) {
    if (!e || e.morto || !(n > 0)) return; n = Math.max(1, Math.round(n)); if (e.remoto) return void Juntos.seco(e, n, k, de); if (e === G.player) { e.hp = Math.max(1, e.hp - n); return; }
    e.hp -= n; e.flash = Math.max(e.flash || 0, .35); if (de === G.player) e._doJogador = G.t;
    if (temFx() && G.opt.numeros !== false) Fx.numero(
      e.x + (Math.random() - .5) * .5, e.y + e.h + .15, e.z, n, { cor: COR_EF[k] || [1, 1, 1], tam: .62, vy: 1.2 });
    if (e.hp <= 0) G.ents.mata(e, de);
  }
  // Bicho atordoado, congelado ou com medo troca de cérebro: ganha uma `ia` provisória por cima da definição, e a original volta depois
  function iaPresa(e, dt, G) {
    const m = tem(e, 'medo'), E = G.ents, foge = m && !tem(e, 'atordoado');
    if (foge) {
      const d = m.de || G.player, k = Math.hypot(e.x - d.x, e.z - d.z) || 1; e.est = e.voa ? 'voa' : 'corre';
      E.anda(e, (e.x - d.x) / k, (e.z - d.z) / k, (e.vel || 2.5) * 1.15, dt, 9);
    }
    else { E.para(e, dt); e.est = 'parado'; }
    if (e.voa) { e.vy *= Math.exp(-dt * 5); G.world.move(e, dt); } else E.fisica(e, dt, !!foge);
  }
  function ajustaCerebro(e) {
    if (e.remoto) return;
    const g = tem(e, 'gelo'), p = tem(e, 'atordoado') || tem(e, 'medo') || (g && g.f >= 2);
    if (p && !e._defLivre) {
      e._defLivre = e.def; e.def = Object.create(e.def); e.def.ia = iaPresa; e.gk = 0;
    } else if (!p && e._defLivre) { e.def = e._defLivre; e._defLivre = null; e.est = 'parado'; }
  }
  const CEL_EF = { fogo: 'chama1', gelo: 'floco', raio: 'eletrica0', veneno: 'bolha', lento: 'poeirinha', medo: 'alma', escudo: 'losango', regen: 'trevo' };
  function marcaVisual(ent, e, h) {
    if (!temFx()) return; const w = (ent.w || .35) * 1.1, s = () => (Math.random() - .5) * 2, c = COR_EF[e.k], k = e.k;
    if (k === 'atordoado') {
      for (const q of [0, 2.094, 4.189]) {
        const a = G.t * 5 + q;
        Fx.parte({
          x: ent.x + Math.cos(a) * (w + .12), y: ent.y + h + .28, z: ent.z + Math.sin(a) * (w + .12), vida: .2, tam: .2, tam2: .1, cor: c, cel: 'estrela',
          soma: 1
        });
      }
      return;
    }
    if (k === 'marca') { Fx.parte({ x: ent.x, y: ent.y + h + .5, z: ent.z, vida: .45, tam: .5, tam2: .34, cor: c, cel: 'anel', soma: 1 }); return; }
    const x = ent.x + s() * w, z = ent.z + s() * w, bom = EFEITOS[k].bom, y = ent.y + (bom && k !== 'escudo' ? .1 : Math.random() * h);
    if (bom) Fx.parte({
      x, y, z, vy: k === 'escudo' ? .5 : 1.3, vida: .65, tam: k === 'escudo' ? .15 : .09, tam2: .02, cor: c, cel: CEL_EF[k] || 'brilho', soma: 1,
      estica: k === 'escudo' ? 0 : .05
    });
    else Fx.parte({
      x, y, z, vx: s() * .2, vy: k === 'gelo' ? -.3 : .9, vz: s() * .2, vida: .6, tam: k === 'veneno' ? .16 : .13, tam2: .03, cor: c,
      cel: CEL_EF[k] || 'brilho', soma: k === 'lento' ? 0 : 1, giro: Math.random() * 6
    });
  }
  function ticEfeitos(ent, dt) {
    const L = ent.efeitos, P = G.player, h = ent === P ? 1.75 : ent.h || 1; let mudou = false, freio = 1, tinta = null;
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i], k = e.k; if (e.t0 === undefined) { e.t0 = e.t; e.tic = .5; e.fx = 0; mudou = true; } e.t -= dt;
      if (e.t <= 0 || (k === 'escudo' && e.f <= 0) || (k === 'fogo' && ent.swim)) { L.splice(i, 1); mudou = true; continue; }
      e.fx -= dt; if (e.fx <= 0) { e.fx = k === 'atordoado' ? .12 : k === 'marca' ? .4 : .14 + Math.random() * .12; marcaVisual(ent, e, h); }
      if (k === 'lento') freio *= 1 - Math.min(.85, e.f); else if (k === 'gelo' && e.f < 2) freio *= .6;
      if (TINTA[k] && (!tinta || TINTA[k][3] > tinta[3])) tinta = TINTA[k];
      if (k === 'fogo' || k === 'veneno') {
        e.tic -= dt; if (e.tic <= 0) { e.tic += .5; golpeSeco(ent, e.f * .5, k, e.de); if (ent.morto) return; }
      } else if (k === 'regen') ent.hp = Math.min(ent.hpMax, ent.hp + e.f * dt);
    }
    if (ent === P) { if (mudou) sujo = true; return; } ajustaCerebro(ent);
    // desfaz parte do passo deste quadro
    if (freio < 1 && !ent._defLivre) {
      const q = 1 - freio; ent.x -= ent.vx * dt * q; ent.z -= ent.vz * dt * q; ent.andou -= Math.hypot(ent.vx, ent.vz) * dt * q;
    }
    if (tinta) {
      if (ent._tinta === undefined) ent._tinta = ent.brilho || null;
      ent.brilho = [tinta[0], tinta[1], tinta[2], tinta[3] * (.75 + .25 * Math.sin(G.t * 7 + (ent.id || 0)))];
    } else limpaTinta(ent);
  }
  const limpaTinta = e => { if (e._tinta !== undefined) { e.brilho = e._tinta; e._tinta = undefined; } };

  // ================= ganchos no dano: valem para qualquer combate que passe por fere =================
  // elemento → [chance, efeito, segundos, força a partir do dano]
  const PROC = {
    fogo: [.3, 'fogo', 3.5, d => Math.max(2, d * .22)], gelo: [.34, 'gelo', 2.4, () => 1], raio: [.24, 'raio', 3, () => 1], veneno: [
      .45, 'veneno', 5, d => Math.max(2, d * .16)],
    sombra: [.14, 'medo', 1.8, () => 1], luz: [.22, 'marca', 5, () => .15], terra: [.2, 'lento', 2.5, () => .35],
  };
  function absorve(quem, o) {
    const q = tem(quem, 'escudo'); if (!q) return o; const a = Math.min(q.f, o.dano); q.f -= a;
    if (temFx()) Fx.solta('bloqueio', quem.x, quem.y + (quem.h || 1.7) * .6, quem.z, {}); return { ...o, dano: o.dano - a };
  }
  function ferirBicho(fere0, E, e, g) {
    const P = G.player; let k = 1, q; if ((q = tem(e, 'marca'))) k *= 1 + q.f; if (tem(e, 'raio')) k *= 1.15; if ((q = tem(e, 'defesa'))) k /= 1 + q.f;
    if (g.de && g.de !== P && (q = tem(g.de, 'forca'))) k *= 1 + q.f; if (g.de === P && ehChefe(e)) k *= 1 + at.chefe;
    let o = { ...g, dano: g.dano * k }; if (g.de === P && RPG.antes) RPG.antes(e, o, P); if (g.de === P && Criativo.fatal && !e.pessoa) o.dano = 1e8; o = absorve(e, o); if (o.dano < .5) return 0;
    const n = fere0.call(E, e, o); if (!(n > 0)) return n; e._ultDano = n;
    if (g.de === P) { e._doJogador = G.t; if (at.roubo) roubaVida(P, n * at.roubo); if (RPG.depois) RPG.depois(e, o, n, P); }
    const p = PROC[o.elem]; if (p && g.de && !g.semEfeito && !e.morto && !e.pessoa && Math.random() < p[0]) efeito(e, p[1], p[2], p[3](n), g.de); return n;
  }
  // O que sobra de um golpe depois do bloqueio: resistência, marca, laços e barreira. null = nada passou
  // Os golpes dos guardiões crescem com o nível deles; contra um herói mais novo, a diferença é perdoada quase toda (a vida deles, não)
  const forcaChefe = n => (100 + 14 * (n - 1)) * (1 + .035 * n), folga = (nc, n) => nc > n + 1 ? forcaChefe(n + 1) / forcaChefe(nc) : 1;
  function suaviza(P, g) {
    let k = g.elem ? 1 - at.resist : 1, q; if (g.de && g.de.def && ehChefe(g.de)) k *= folga(g.de.nivel || 1, P.nivel || 1);
    if ((q = tem(P, 'marca'))) k *= 1 + q.f; if (g.de && (q = tem(g.de, 'forca'))) k *= 1 + q.f;
    if (g.de && tem(g.de, 'medo')) k *= .7;
    let o = { ...g, dano: g.dano * k }; if (RPG.aoSofrer) RPG.aoSofrer(P, o); o = absorve(P, o); return o.dano < .5 ? null : o;
  }
  const AMB = /^(queda|afogamento|vazio|lava)$/, FOLGA = 1e7; let defende0 = null;
  function ferirJogador(pf0, P, g) {
    if (P.morto || G.state !== 'jogo' || Criativo.intocado) return pf0.call(P, g); let o = g;
    const segura = g.tipo !== 'vazio' && passiva('ultimo_bastiao') > 0;
    if (!defende0 && !AMB.test(g.tipo || '') && !(P.invul > 0)) { o = suaviza(P, g); if (!o) return 0; } // sem combate.js não há bloqueio: suaviza aqui mesmo
    if (segura) P.hp += FOLGA; let n; try { n = pf0.call(P, o); } finally { if (segura) P.hp -= FOLGA; }
    if (segura && P.hp <= 0) { if (RPG.seguraMorte && RPG.seguraMorte(P)) P.hp = 1; else { P.hp = 0; P.morto = true; P.tMorto = 0; G.morre(g); } }
    if (!(n > 0) || P.morto) return n;
    if (at.espinhos && g.de && g.de !== P && !g.de.morto) golpeSeco(g.de, n * at.espinhos, 'defesa', P);
    const p = PROC[g.elem];
    if (p && !g.semEfeito && g.tipo !== 'lava' && Math.random() < p[0]) efeito(
      P, p[1], p[2], p[1] === 'fogo' || p[1] === 'veneno' ? Math.max(1, n * .14) : p[3](n), g.de);
    if (RPG.sofreu) RPG.sofreu(P, o, n); return n;
  }
  let rouboResto = 0; function roubaVida(P, n) {
    rouboResto += Math.min(n, P.hpMax * .06); if (rouboResto < 1 || P.hp >= P.hpMax) { rouboResto = Math.min(rouboResto, 1); return; }
    P.hp = Math.min(P.hpMax, P.hp + rouboResto); rouboResto = 0;
    if (temFx() && Math.random() < .5) Fx.parte({
      x: P.x, y: P.y + 1.3, z: P.z, vy: .8, vida: .5, tam: .18, tam2: .05, cor: [1, .4, .5], cel: 'coracao', soma: .4
    });
  }
  function liga() {
    if (Ents.prototype._rpg) return; Ents.prototype._rpg = 1; const fere0 = Ents.prototype.fere, pf0 = Player.prototype.fere, add0 = Bag.prototype.add;
    Ents.prototype.fere = function (e, g) { return !e || e === G.player || e.morto || e.invul > 0 ? fere0.call(this, e, g) : ferirBicho(fere0, this, e, g); };
    Player.prototype.fere = function (g) { return ferirJogador(pf0, this, g); };
    // moeda nunca ocupa espaço
    Bag.prototype.add = function (k, n = 1, d) {
      if (G && this === G.player.bag && qualId(k) === ID.moeda) { moedas(n); return 0; } return add0.call(this, k, n, d);
    };
    // P.arma já vem com melhoria, afixos e runa: quem lê dano, cad, crit e elem recebe os números certos
    Object.defineProperty(Player.prototype, 'arma', { configurable: true, get() {
      const s = this.item, i = s && ITEMS[s.id]; return i && i.tipo === 'arma' ? ficha(s) : null;
    } });
    const D = Reg.bicho.item, desenha0 = D.desenha; D.ia = iaItem;
    D.desenha = function (e, R, cam, G) {
      desenha0(e, R, cam, G); const r = e.slot ? rar(e.slot) : e.rara || 0;
      if (r >= 2 && temFx()) facho(R, e.x - cam[0], e.y - cam[1], e.z - cam[2], hex01(RAR[r].cor), Math.min(1, e.idade * 1.6), r);
    };
  }
  // Item no chão: cai, espera a hora e voa até o jogador. Se a mochila encheu, fica quieto e tenta de novo mais tarde
  function iaItem(e, dt, G) {
    const P = G.player;
    if (e.revela && e.idade < e.espera) {                                       // a melhor peça do baú sobe e se exibe
      const q = 1 - (1 - Math.min(1, e.idade / .8)) ** 3; e.x = e.revela[0]; e.y = e.revela[1] + q * 1.15; e.z = e.revela[2]; e.vx = e.vy = e.vz = 0; return;
    }
    const dx = P.x - e.x, dy = P.y + .9 - e.y, dz = P.z - e.z, d = Math.hypot(dx, dy, dz); e.vy -= 18 * dt; if (e.idade > 300) e.fora = true;
    const f = Math.exp(-dt * (e.was ? 8 : .8)); e.vx *= f; e.vz *= f; if (e.cheio > 0) e.cheio -= dt;
    if (e.idade < Math.max(.6, e.espera || 0) || d > 3.2 || P.morto || G.state === 'titulo' || e.cheio > 0) { G.world.move(e, dt); return; }
    const k = 10 / Math.max(d, .4) * dt; e.x += dx * k; e.y += dy * k; e.z += dz * k; if (d > .8) return;
    if (e.partilha && !Juntos.pega(e)) return;
    if (e.slot) { if (guarda(P.bag, e.slot)) { e.fora = true; Bus.emit('pegou', e.item, 1); } else e.cheio = 2; return; }
    const s = P.bag.add(e.item, e.n, e.d), moeda = e.item === ID.moeda;
    if (moeda) { if (temFx()) Fx.solta('moeda', P.x, P.y + 1, P.z, { n: .5 }); som('moeda'); } else if (s < e.n) Bus.emit('pegou', e.item, e.n - s);
    else e.cheio = 2; e.n = s; if (!s) e.fora = true;
  }
  // Facho de luz em cima do saque raro, sempre de frente para a câmera
  // cor sem o branco: contra o céu claro ela não some
  const viva = c => { const m = Math.min(...c) * .75, M = Math.max(...c) - m; return c.map(v => (v - m) / M); };
  function facho(R, x, y, z, c, k, r = 2) {
    c = viva(c);
    const l = Math.hypot(x, z) || 1, sx = -z / l, sz = x / l, w = .1 + r * .03, h = (1.1 + r * .55) * k, C = Fx.cel, b = [c[0], c[1], c[2], .5 * k];
    if (!C.feixe) return;
    R.quad([x - sx * w, y + .05, z - sz * w], [x - sx * w * .2, y + h, z - sz * w * .2], [x + sx * w * .2, y + h, z + sz * w * .2],
      [x + sx * w, y + .05, z + sz * w], C.feixe, [c[0], c[1], c[2], .8 * k], .3);   // pouca soma: roxo somado a relva verde viraria cinza
    R.letreiro(x, y + .26, z, 1.1, 1.1, C.brilho, [c[0], c[1], c[2], .7 * k], .4, 0);
    R.letreiro(x, y + .28, z, .9, .9, C.estrela, [c[0], c[1], c[2], .35 * k], 1, G.t * .7);
  }

  // ================= mochila, moedas e equipamento =================
  // um espaço único, com afixos
  function guarda(bag, s) { for (let i = 0; i < bag.s.length; i++) if (!bag.s[i]) { bag.s[i] = s; Bus.emit('mochila'); return true; } return false; }
  function da(q, n = 1) {
    const P = G.player, s = typeof q === 'object' ? q : { id: qualId(q), n }; if (s.id === ID.moeda) { moedas(s.n); return 0; }
    if (especial(s)) { if (guarda(P.bag, s)) { Bus.emit('pegou', s.id, 1); return 0; } soltaUm(s, P.x, P.y + 1, P.z); return 1; }
    const r = P.bag.add(s.id, s.n, s.d); if (r < s.n) Bus.emit('pegou', s.id, s.n - r); if (r) soltaUm({ id: s.id, n: r, d: s.d }, P.x, P.y + 1, P.z); return r;
  }
  function moedas(n) { const P = G.player; P.moedas = Math.max(0, (P.moedas || 0) + n); Bus.emit('moedas', n, P.moedas); return P.moedas; }
  function normaliza(P) { // aceita equip salvo como chave, número ou espaço; devolve sempre espaço com k e id
    const E = P.equip || (P.equip = {}); for (const p of PARTES) {
      let s = E[p]; if (!s) { E[p] = null; continue; } if (typeof s !== 'object') s = { k: typeof s === 'number' ? (ITEMS[s] || {}).key : s };
      const k = s.k || (ITEMS[s.id] || {}).key; E[p] = ID[k] !== undefined ? { ...s, k, id: ID[k], n: 1 } : null; }
  }
  const semChave = s => { const v = { ...s }; delete v.k; return v; };
  // Veste o que está no espaço i da mochila (ou manda arma e ferramenta para a mão)
  function equipa(i) {
    const P = G.player, B = P.bag.s, s = B[i], it = s && ITEMS[s.id]; if (!it) return false;
    if (it.tipo === 'arma' || it.tipo === 'ferramenta') {
      if (i !== P.sel) { B[i] = B[P.sel]; B[P.sel] = s; } Bus.emit('mochila'); Bus.emit('escolheu', P.sel); recalcula(); return true;
    }
    if (!PARTES.includes(it.parte)) return false; const a = P.equip[it.parte]; P.equip[it.parte] = { ...s, k: it.key }; B[i] = a ? semChave(a) : null;
    Bus.emit('mochila'); Bus.emit('equipou', it.parte, P.equip[it.parte]); recalcula(); return true;
  }
  function tira(p) {
    const P = G.player, s = P.equip[p]; if (!s) return false; if (!guarda(P.bag, semChave(s))) { G.aviso('A mochila está cheia', 'ruim'); return false; }
    P.equip[p] = null; Bus.emit('equipou', p, null); recalcula(); return true;
  }
  // Toca o som pelo nome novo; enquanto audio.js não o conhecer, usa um parecido
  const PARECIDO = { bau: 'quest', moeda: 'pop', forja: 'craft', runa: 'quest', vaso: 'shatter', compra: 'pop', bebe: 'eat' };
  const som = (n, o) => {
    try { G.snd.play(Reg.som[n] || !PARECIDO[n] || (G.snd.tem && G.snd.tem(n)) ? n : PARECIDO[n], o); } catch (e) { /* sem som, sem drama */ }
  };

  // ================= experiência =================
  // Medida na campanha inteira (missões, chefes, lutas do caminho): nível 5 em uns 20 minutos, o Rei sem Nome entre 30 e 33, sem repetir combate
  const precisa = n => n >= MAX ? Infinity : Math.round((26 + 17 * n + 3 * n * n + .2 * n * n * n) / 2) * 2;
  function xp(n) {
    const P = G.player; if (!(n > 0) || P.nivel >= MAX) return 0; const v = Math.max(1, Math.round(n * (1 + (at.xp || 0)))); P.xp = (P.xp || 0) + v;
    Bus.emit('xp', v); let subiu = 0;
    while (P.nivel < MAX && P.xp >= precisa(P.nivel)) { P.xp -= precisa(P.nivel); P.nivel++; P.pontos = (P.pontos || 0) + 1; subiu++; }
    if (P.nivel >= MAX) P.xp = 0; if (!subiu) return v;
    P.efeitos = (P.efeitos || []).filter(e => EFEITOS[e.k] && EFEITOS[e.k].bom); recalcula();
    if (!P.morto) { P.hp = P.hpMax; P.mana = P.manaMax; P.vigor = P.vigorMax; } Bus.emit('nivel', P.nivel); return v;
  }
  const escalaVida = n => 1 + .13 * (n - 1) + .0012 * (n - 1) ** 2, escalaDano = n => 1 + .115 * (n - 1) + .0006 * (n - 1) ** 2;
  function nivelaBicho(e, n) {
    const d = e.def, k = e.hp / e.hpMax || 1; e.nivel = n; e.hpMax = Math.round((d.hp ?? 10) * escalaVida(n)); e.hp = e.hpMax * k;
    e.dano = Math.round((d.dano || 0) * escalaDano(n) * 10) / 10; e.escalaDano = escalaDano(n); return e;
  }
  // Guardião vale quase um nível inteiro do nível dele; o eco, que se pode repetir, vale um terço
  const xpDe = e => {
    const n = e.nivel || 1, dif = G.player.nivel - n;
    if (ehChefe(e) && e.def.xp) return (26 + 17 * n + 3 * n * n + .09 * n * n * n) * (e.eco ? .35 : .95);
    return (e.def.xp || 0) * (1 + .12 * (n - 1)) * (e.elite ? 2.5 : 1) * (dif > 8 ? .35 : dif > 4 ? .7 : 1);
  };

  // ================= saque =================
  // O conjunto que combina com cada bioma sai mais nos baús dali
  const TEMA = {
    campos: 'solar', cerejeiras: 'ronin', outono: 'ronin', lume: 'lume', pantano: 'lume', boreal: 'boreal', geleiras: 'boreal', canion: 'vapor',
      brasas: 'draconico', dunas: 'couro',
    umbral: 'umbral', cristal: 'astral', astral: 'astral', abismo: 'draconico', floresta_rubra: 'draconico', ossario: 'umbral', eco: 'umbral' };
  const MIUDEZAS = {                                                           // [chave, peso, mínimo, máximo]
    comum: [
      ['pocao_vida', 14, 1, 2], ['pocao_mana', 9, 1, 2], ['pao', 9, 1, 3], ['maca', 8, 2, 4], ['carvao', 8, 3, 8], ['lingote_cobre', 8, 2, 4
      ], ['lingote_ferro', 7, 1, 3], ['couro', 7, 2, 4],
      ['pergaminho', 6, 1, 3], ['tocha', 6, 4, 8], ['osso_item', 4, 2, 5], ['seda', 3, 1, 3], ['engrenagem_item', 3, 1, 2]],
    raro: [
      ['pocao_vida', 12, 2, 3], ['pocao_mana', 10, 2, 3], ['lingote_ferro', 10, 3, 6
      ], ['lingote_prata', 9, 2, 4], ['lingote_ouro', 7, 1, 3], ['eter', 6, 1, 2], ['po_estelar', 5, 1, 2],
      ['pocao_forca', 5, 1, 1], ['pocao_pedra', 5, 1, 1], ['pocao_vento', 5, 1, 1], ['mitril_bruto', 4, 1, 2], ['essencia_sombra', 5, 1, 3
      ], ['nucleo_vapor', 2, 1, 1], ['rubi', 4, 1, 1]
    ],
    epico: [
      ['pocao_vida_g', 12, 1, 2], ['pocao_mana_g', 10, 1, 2], ['lingote_mitril', 9, 1, 3
      ], ['eter', 10, 2, 4], ['rubi', 8, 1, 3], ['po_estelar', 8, 2, 4], ['nucleo_vapor', 5, 1, 2],
      ['escama_dragao', 3, 1, 1], ['lingote_ouro', 8, 3, 6]],
    chefe: [
      ['pocao_vida_g', 10, 2, 4], ['lingote_mitril', 10, 3, 6], ['eter', 10, 4, 8], ['escama_dragao', 7, 1, 3], ['chip_eco', 3, 1, 2], ['po_estelar', 8, 4, 7],
      ['nucleo_vapor', 5, 1, 3], ['rubi', 7, 2, 5]],
  };
  // pecas: [chance, raridade mínima, máxima]
  const BAU = {
    comum: { nome: 'Baú', ouro: [10, 26], n: 2, pecas: [[.22, 0, 1]] }, raro: { nome: 'Baú raro', ouro: [35, 80], n: 3, pecas: [[1, 1, 2], [.12, 2, 2]] },
    epico: { nome: 'Baú épico', ouro: [110, 210], n: 3, pecas: [[1, 2, 3], [.4, 1, 2]] }, chefe: {
      nome: 'Tesouro do guardião', ouro: [260, 480], n: 4, pecas: [[1, 3, 4], [1, 2, 3]]
    },
  };
  const peso = (L, r) => { let v = 0; for (const q of L) v += q[1]; v *= r(); for (const q of L) if ((v -= q[1]) <= 0) return q; return L[L.length - 1]; };
  const entre = (a, b, r) => a + Math.floor(r() * (b - a + 1)), temaAqui = () => G && BIOMAS[G.bio] ? TEMA[BIOMAS[G.bio].key] : null;
  const GOSTO = {
    lamina: ['espada', 'katana', 'montante', 'lanca'], arcano: ['cajado'], pacto: ['grimorio', 'cajado'], engenho: ['pistola', 'martelo'],
    vento: ['arco', 'adagas']
  };
  // Sorteia uma peça entre as raridades a..b, puxando para o tema do lugar e para as armas da classe do jogador
  // Raridade máxima que o acaso entrega a este herói. Baú épico achado cedo demais dá uma peça rara com um afixo a mais
  const tetoRar = nv => nv < 8 ? 2 : nv < 22 ? 3 : 4;
  function sorteiaPeca(a, b, o = {}) {
    const r = o.rng || Math.random, sorte = at.sorte || 0, g = GOSTO[G && G.player.classe] || [],
      T = G ? Math.min(4, tetoRar(G.player.nivel) + (o.trono ? 1 : 0)) : 4;
    const extra = b > T ? 1 : 0; a = Math.min(a, T); b = Math.min(b, T); let q = a; while (q < b && r() < .22 + sorte * .5) q++;
    if (q >= 4 && r() > .3 + sorte) q = 3;
    const L = [];
    for (const i of ITEMS) if (i && i.rar === q && ondeDe(i) && !i.unico) L.push([
      i.key, i.conj && i.conj === o.tema ? 5 : i.classe ? g.includes(i.classe) ? 4 : 1.4 : i.tipo === 'acessorio' ? 1.6 : 1]);
    return L.length ? sorteiaItem(peso(L, r)[0], { rng: r, af: extra && q >= 2 ? [0, 0, 2, 3, 3][q] : undefined }) : null;
  }
  function poeNaLista(L, k, n, r) {
    const id = ID[k]; if (id === undefined) { console.error('saque cita item que não existe: ' + k); return; }
    if (id >= 256 && maxStack(id) === 1) for (let i = 0; i < n; i++) L.push(sorteiaItem(k, { rng: r })); else L.push({ id, n });
  }
  const jaTem = k => G.player.bag.count(k) > 0 || PARTES.some(p => G.player.equip[p] && G.player.equip[p].k === k);
  function saqueDeBicho(e, r) {
    const d = e.def, L = [], nv = e.nivel || 1, sorte = at.sorte || 0; if (e._saqueado) return L; e._saqueado = true;
    for (const [k, c, a = 1, b = a] of d.saque || []) {
      // item de história vai direto para a mochila; os selos são de chefes.js
      const it = Reg.item[k]; if (it && it.tipo === 'missao') { if (!/^selo_/.test(k) && !G.player.bag.count(k)) da(k, 1); continue; }
      if (it && it.unico && jaTem(k)) continue;
      if (r() < (c >= 1 ? 1 : c * (1 + sorte))) poeNaLista(L, k, entre(a, b, r), r);
    }
    const [a, b] = d.moedas || [0, 0], m = Math.round((a + r() * (b - a)) * (1 + .09 * (nv - 1)) * (e.elite ? 3 : 1) * (1 + sorte));
    if (m > 0) L.push({ id: ID.moeda, n: m }); let p = null;
    if (ehChefe(e)) p = sorteiaPeca(2, 4, { rng: r, tema: temaAqui(), trono: 1 });
    else if (d.xp > 6 && e.time === 'monstro' && r() < (e.elite ? .5 : .02 + Math.min(.05, d.xp / 1500)) * (1 + sorte)
    ) p = sorteiaPeca(e.elite ? 1 : 0, e.elite ? 3 : nv > 18 ? 2 : 1, { rng: r, tema: temaAqui() });
    if (p) L.push(p); return L;
  }
  // rng permite resultado fixo por baú
  function saque(tab, nivel, rng) {
    const r = rng || Math.random, L = [], nv = nivel ?? (G ? G.player.nivel : 1), sorte = at.sorte || 0; if (tab && tab.def) return saqueDeBicho(tab, r);
    if (Array.isArray(tab)) { for (const [k, c, a = 1, b = a] of tab) if (r() < (c >= 1 ? 1 : c * (1 + sorte))) poeNaLista(L, k, entre(a, b, r), r); return L; }
    const T = BAU[tab] || BAU.comum, M = (MIUDEZAS[tab] || MIUDEZAS.comum).slice();
    L.push({ id: ID.moeda, n: Math.round(entre(T.ouro[0], T.ouro[1], r) * (1 + .06 * (nv - 1)) * (1 + sorte)) });
    for (let i = 0; i < T.n; i++) { const q = peso(M, r); M.splice(M.indexOf(q), 1); poeNaLista(L, q[0], entre(q[2], q[3], r), r); }
    for (const [c, a, b] of T.pecas) if (r() < c) { const p = sorteiaPeca(a, b, { rng: r, tema: temaAqui(), trono: tab === 'chefe' }); if (p) L.push(p); }
    return L;
  }
  // o: { forca: velocidade para os lados, alto: para cima, espera: segundos até poder ser puxado }
  function soltaUm(s, x, y, z, o = {}) {
    const a = Math.random() * 6.283, v = (o.forca ?? 1.6) * (.6 + Math.random() * .6),
      e = G.ents.cria('item', x, y, z, {
        item: s.id, n: s.n || 1, d: s.d, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.alto ?? 3) + Math.random() * 1.4, espera: o.espera || 0
      });
    if (e && especial(s)) e.slot = { ...s, n: 1 }; else if (e && rar(s) >= 2) e.rara = rar(s); return e;
  }
  function solta(L, x, y, z, o = {}) {
    for (const s of L) {
      if (s.id !== ID.moeda) { soltaUm(s, x, y, z, o); continue; } const p = Math.min(6, 1 + Math.floor(s.n / 6)); let f = s.n;
      for (let i = 0; i < p; i++) { const q = i === p - 1 ? f : Math.floor(s.n / p); f -= q; if (q > 0) soltaUm({ id: s.id, n: q }, x, y, z, o); }
    }
  }
  Bus.on('morreu', (e, de) => {
    if (!G || !e.def || e === G.player || e.time === 'aliado' || e.time === 'reino' || (e.def.xp === undefined && !e.def.saque)) return;
    const P = G.player, meu = de === P || (de && de.time === 'aliado') || (e._doJogador !== undefined && G.t - e._doJogador < 12); if (!meu) return;
    const chefe = ehChefe(e); xp(xpDe(e));
    if (!e.def.semSaque) solta(saqueDeBicho(e, Math.random), e.x, e.y + (chefe ? 1.5 : e.h * .5), e.z, chefe ? { forca: 4, alto: 7, espera: 1.4 } : {});
    if (RPG.aoMatar) RPG.aoMatar(e, P);
  });
  // O combate resolve aparo e bloqueio em Combate.defende; o que passar dali vem para suaviza
  Bus.on('pronto', () => {
    if (defende0 || typeof Combate === 'undefined' || !Combate.defende) return; defende0 = Combate.defende;
    Combate.defende = (P, g) => { const o = defende0(P, g); return o ? suaviza(P, o) : o; };
  });
  // O herói do fim do jogo bate muito mais que o do começo: a vida dos guardiões acompanha, para a luta ter tempo de ser luta
  Bus.on('chefe', (e, q) => {
    if (q !== 'inicio' || !e || e._vidaRpg || !(e.nivel > 1)) return; e._vidaRpg = 1; const k = e.hp / e.hpMax;
    e.hpMax = Math.round(e.hpMax * (1 + .03 * (e.nivel - 1))); e.hp = e.hpMax * k;
  });
  Bus.on('mochila', () => { sujo = true; }); Bus.on('renasceu', () => { sujo = true; });

  // ================= sistema =================
  let mao = null, sigMao = ''; const ehMagia = k => k && (Reg.magia[k] || !Object.keys(Reg.magia).length) ? k : null;
  Reg.sistema.push({ nome: 'rpg', ordem: 30,
    inicia(g) { RPG._liga(g); liga(); normaliza(g.player); if (RPG.prepara) RPG.prepara(g); },
    novo(g) {
      RPG._liga(g); const P = g.player; normaliza(P);
      Object.assign(P, { nos: {}, pontos: 0, classe: null, magias: [null, null, null, null], suprema: null, efeitos: [], moedas: P.moedas || 0 }); mao = null;
      sigMao = ''; if (RPG.esqueceMundo) RPG.esqueceMundo(); recalcula();
    },
    comeca(g) {
      const P = g.player; P.nivel = 1; P.xp = 0; if (g.modo === 'criativo') { P.nivel = MAX; P.pontos = 60; } if (RPG.kitInicial) RPG.kitInicial(P);
      recalcula(); P.hp = P.hpMax; P.mana = P.manaMax; P.vigor = P.vigorMax;
    },
    salva(g) {
      const P = g.player, bag = []; P.bag.s.forEach((s, i) => { if (especial(s)) bag.push([i, thing(s.id).key, { af: s.af, m: s.m, e: s.e }]); });
      const ef = (P.efeitos || []).filter(e => EFEITOS[e.k] && EFEITOS[e.k].bom).map(e => [e.k, Math.round(e.t), e.f]);
      return {
        nos: P.nos, pontos: P.pontos, classe: P.classe, nome: P.nome, magias: P.magias, suprema: P.suprema, bag, ef,
        mundo: RPG.salvaMundo ? RPG.salvaMundo() : undefined
      };
    },
    carrega(g, o) {
      const P = g.player; if (!o) return; P.nos = {}; for (const k in o.nos || {}) if (Reg.no[k]) P.nos[k] = o.nos[k]; P.pontos = o.pontos || 0;
      P.classe = o.classe || null; if (o.nome) P.nome = o.nome;
      P.magias = [0, 1, 2, 3].map(i => ehMagia((o.magias || [])[i])); P.suprema = ehMagia(o.suprema);
      for (const [i, k, x] of o.bag || []) { const s = P.bag.s[i]; if (s && thing(s.id).key === k) for (const q in x) if (x[q] !== undefined) s[q] = x[q]; }
      if (RPG.carregaMundo) RPG.carregaMundo(o.mundo); normaliza(P); P.efeitos = []; for (const [k, t, f] of o.ef || []) efeito(P, k, t, f); recalcula();
    },
    atualiza(g, dt) {
      const P = g.player, s = P.item;
      if (s !== mao || s) { const sg = s && s.id >= 256 ? sigDe(s) : ''; mao = s; if (sg !== sigMao) { sigMao = sg; sujo = true; } }
      if (P.efeitos && P.efeitos.length) ticEfeitos(P, dt);
      for (const e of g.ents.list) {
        if (e.morto || e.fora) continue; if (e.efeitos && e.efeitos.length) ticEfeitos(e, dt);
        else if (e._defLivre || e._tinta !== undefined) { ajustaCerebro(e); limpaTinta(e); }
      }
      if (!P.morto && g.state !== 'titulo') {
        const calmo = (P.ultGolpe ?? 99) > 6;
        if (P.hp > 0 && P.hp < P.hpMax) P.hp = Math.min(P.hpMax, P.hp + (at.regen + (calmo ? .5 + P.hpMax * .011 : 0)) * dt);
        if (P.mana < P.manaMax) P.mana = Math.min(P.manaMax, P.mana + (at.regenMana + 1.1 + P.manaMax * (calmo ? .022 : .011)) * dt);
      }
      if (passivas.valvula && (P.hp < P.hpMax * .5) !== !!P._valvula) { P._valvula = P.hp < P.hpMax * .5; sujo = true; } if (sujo) recalcula();
      if (RPG.passo) RPG.passo(g, dt);
    },
    // jogador atordoado ou congelado não anda nem golpeia
    controla(g, dt) {
      const P = g.player, q = tem(P, 'gelo'), preso = tem(P, 'atordoado') || (q && q.f >= 2);
      if (!preso) { if (P._preso) { P._preso = 0; g.semAcao = P._acao0; } return false; }
      if (!P._preso) { P._preso = 1; P._acao0 = !!g.semAcao; g.semAcao = true; } P.update(dt, { x: 0, z: 0 }); return true;
    },
  });

  const RPG = {
    G: null, MAX, at, PARTES, NOME_PARTE, BONUS, AFIXOS, CONJ, TEXTO_CONJ, EFEITOS, ELEM, EL_COR, BAU, MIUDEZAS, TEMA, get critou() { return critou; },
      get passivas() { return passivas; }, recalcula, calcula, passiva, dano, efeito, tem, cura, golpeSeco,
    espaco, especial, ficha, nome, rar, preco, dica, compara, conjuntos, textoBonus, ondeDe, sorteiaItem, sorteiaPeca, saque, solta, soltaUm, facho, da, guarda,
      moedas, equipa, tira, xp, precisa, xpDe, folga, nivelaBicho, escalaVida, escalaDano, ehChefe, som, hex01, num,
    suja() { sujo = true; }, _liga(g) { G = RPG.G = g; }, _patch: liga,
  };
  return RPG;
})();
