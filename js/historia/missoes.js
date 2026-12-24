// Isekai Sandbox — missões: campanha, reinos, companheiros, mundo e os contratos sorteados da guilda.
'use strict';
(() => {
const H = Historia, em = H.noLugar, marca = H.naMarca, perto = H.perto;
/* Um passo é { t, ev, testa(G, ...args do evento), n, alvo(G, m) } como no contrato, mais o que o motor entende:
     conta(G) número medido por estado · ja(G) pronto sem evento · npc + dialogo quem conversar e o quê · raio basta chegar perto do alvo
     usa { rotulo, nome, dialogo, se } ponto de uso no alvo · cria { bicho, n, r, max } inimigos que nascem no alvo · escolta { nome, papel, reino }
     cena 'dialogo' abre sozinha · papel conversar com gente daquele ofício · entra(G, m) / sai(G, m) ao começar e ao terminar o passo
     leva [[item, n]] o passo consome isto (quem gastou antes volta a juntar) · usa.coisa item que aparece no ponto · monta(G, alvo, m) prepara o lugar quando ele carrega */

// ================= ferramentas para escrever passos =================
const fala = (npc, dialogo, t, o = {}) => ({ t, npc, dialogo, ev: 'falou', alvo: H.doNpc(npc), testa: (G, k, e, d) => d === dialogo, ...o });
const vai = (lugar, t, raio, o) => ({ t, ev: 'chegou', testa: (G, l) => l === lugar, alvo: em(lugar),
  ja: () => H.dist(em(lugar)()) < (raio || Atlas.lugar(G_().world.seed, lugar).r * .9), ...o });
const ate = (alvo, raio, t, o) => ({ t, raio, alvo, ev: 'perto', testa: () => false, ...o });
const eh = (e, L) => L === '*' ? hostil(e, G_().player) : [].concat(L).some(q => e.tipo === q || e.tipo.startsWith(q + '_'));
const minha = (e, de) => { const P = G_().player; return de === P || !!de && de.time === 'aliado' || Math.hypot(e.x - P.x, e.z - P.z) < 40; };
const mata = (tipos, n, t, alvo, cria, o) => ({ t, n, ev: 'morreu', testa: (G, e, de) => !!e && eh(e, tipos) && minha(e, de), alvo, cria: cria === undefined
  ? { bicho: [].concat(tipos), r: 9 } : cria, ...o });
const junta = (item, n, t, alvo, o) => ({ t, n, item, ev: 'mochila', testa: () => false, conta: () => H.conta(item), alvo: alvo || (() => null), ...o });
const usa = (alvo, rotulo, nome, dialogo, t, o = {}) => {
  const p = { t, alvo, usa: { rotulo, nome, dialogo, se: o.se, coisa: o.coisa, raio: o.raioE }, ...o };
  if (dialogo) { p.ev = 'falou'; p.testa = (G, k, e, d) => d === dialogo; } else { p.ev = 'usou'; p.testa = (G, k, q) => q === p; } return p;
};
const venceu = quem => !!(Reg.kitChefe && Reg.kitChefe.venceu && Reg.kitChefe.venceu(quem));      // vale também para quem derrubou o guardião antes da hora
const chefe = (quem, lugar, reino, t) => ({ t, ev: ['chefe', 'morreu'], testa: (G, e, q) => !!e && e.tipo === quem && !['inicio', 'fase', 'fuga'].includes(q),
  alvo: marca(lugar, 'chefe', null, 30), ja: () => venceu(quem) || !!reino && H.selos().includes(reino) });
const cena = (dlg, t, o) => ({ t, cena: dlg, ev: 'falou', testa: (G, k, e, d) => d === dlg, alvo: () => null, ...o });
const mundo = (dim, porta, t) => ({ t, ev: 'dimensao', testa: (G, d) => d === DIM[dim], ja: G => G.dim === DIM[dim], alvo: em(porta) });
const povo = (papel, n, dialogo, t, o) => ({ t, n, papel, dialogo, ev: 'falou', testa: (G, k, e, d) => d === dialogo, ...o, alvo: (G, m) => {
  const c = o.alvo(); return c && c.dim === G.dim && H.dist(c) < 130 && H.povo.alguem(papel, o.reino, m && m.quem) || c;
} });
// Uma cama vaga em Alvorada, a mais perto da guilda (à noite o povo também dorme nelas)
const camaLivre = G => {
  const o = G.world.obras.get('alvorada'); if (!o || G.dim !== 0) return em('alvorada', -46, 8, 2)(); let b = null, bd = 1e9;
  for (const m of o.marcas) {
    if (m.t !== 'cama') continue; const d = Math.hypot(m.x - o.x + 40, m.z - o.z - 6);
    if (d < bd && !G.ents.list.some(e => e.tipo === 'humano' && !e.oculto && Math.hypot(e.x - m.x, e.z - m.z) < 1.5 && Math.abs(e.y - m.y) < 2)) {
      bd = d; b = m; }
  }
  return b ? { x: b.x, y: b.y, z: b.z, dim: 0, r: 3 } : em('alvorada', -46, 8, 2)();
};
let G0 = null; const G_ = () => G0;
// Um canto plano e seco à beira da estrada, perto de (x, z) de um lugar. Usa só contas do gerador: vale antes de o chão carregar
const beiras = new Map();
const naBeira = (k, x, z) => (G, m) => {
  if (m && m.lugar) return { ...m.lugar }; G = G_(); const l = H.lugar(k), c = [G.world.seed, k, x, z].join(); let p = beiras.get(c); if (p) return { ...p };
  if (G.dim !== l.dim || !G.world.gen) return em(k, x, 1, z)();
  const g = G.world.gen; let bv = 1e9; for (let j = -14; j <= 14; j += 2) for (let i = -8; i <= 8; i++) {
    const X = l.x + x + i, Z = l.z + z + j, d = g.distEstrada(X, Z); if (d < 3 || d > 7.5) continue; const y = g.altura(X, Z); if (y < SEA + 2) continue;
    let torto = 0; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]]) torto += Math.abs(g.altura(X + a, Z + b) - y);
    const v = torto * 5 + Math.abs(d - 4.2) + Math.abs(j) * .25;
    if (v < bv) { bv = v; p = { x: X + .5, y: y + 1, z: Z + .5, dim: l.dim, r: 4 }; } }
  if (!p) p = em(k, x, 1, z)(); beiras.set(c, p); return { ...p };
};
// A poça da estrada: dois dedos de água por cima de uma rua que não é daqui. O semáforo do outro lado pinta a água
// Achado o chão de verdade (sem lavoura, cerca ou degrau), a missão guarda o ponto exato
function relvado(G, a) {
  const W = G.world, g = W.gen; let b = null, bv = 1e9; for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) {
    const X = Math.floor(a.x) + i, Z = Math.floor(a.z) + j, y = W.top(X, Z), v = Math.hypot(i, j);
    if (y < SEA + 1 || v >= bv || W.get(X, y, Z) !== ID.capim) continue; const e = g.distEstrada(X, Z); if (e < 2.8 || e > 12) continue;
    let ok = true;
    for (let q = -2; q <= 2 && ok; q++) for (let p = -2; p <= 2; p++) if (Math.hypot(p, q) < 2.6) {
      const c = W.get(X + p, y + 1, Z + q); if (W.top(X + p, Z + q) !== y || W.get(X + p, y, Z + q) !== ID.capim || c > 0 && SOLID[c]) { ok = false; break; }
    }
    if (ok) { bv = v; b = { x: X + .5, y: y + 1, z: Z + .5, dim: G.dim, r: 4 }; } }
  return b;
}
const SEMAFORO = [[.25, 1, .55], [1, .8, .25], [1, .22, .2]];
function poca(G, a, m) {
  const W = G.world; if (!m.poca) {
    if (!W.chunk(Math.floor(a.x) - 15, Math.floor(a.z) - 15) || !W.chunk(Math.floor(a.x) + 15, Math.floor(a.z) + 15) || !W.chunk(Math.floor(a.x) + 15,
      Math.floor(a.z) - 15) || !W.chunk(Math.floor(a.x) - 15, Math.floor(a.z) + 15)) return;
    // sem gramado por perto: nivela um pedacinho
    const b = relvado(G, a); if (b) a = b; else { const X = Math.floor(a.x), Z = Math.floor(a.z), y = Math.max(W.top(X, Z), SEA + 1); a = { ...a, y: y + 1 };
      for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, z) < 3.4) {
        W.set(X + x, y, Z + z, ID.capim); for (let h = 1; h < 4; h++) if (W.get(X + x, y + h, Z + z) > 0) W.set(X + x, y + h, Z + z, 0);
      }
      }
    m.lugar = { x: a.x, y: a.y, z: a.z, dim: G.dim, r: 4 }; m.poca = 1; const X = Math.floor(a.x), Y = Math.floor(a.y), Z = Math.floor(a.z);
    // nada tapando a vista
    for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) {
      const c = W.get(X + x, Y, Z + z); if (Math.hypot(x, z) < 3.5 && c > 0 && !SOLID[c] && !LIQ[c]) W.set(X + x, Y, Z + z, 0);
    }
    for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) { if (Math.hypot(x * .85, z) > 1.9) continue; const cheio = (i, j) => {
      const b = W.get(X + i, Y - 1, Z + j); return b > 0 && SOLID[b]; };
    if (W.top(X + x, Z + z) !== Y - 1 || ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => cheio(x + i, z + j) || W.get(X + x + i, Y - 1,
      Z + z + j) === ID.agua)) continue;
    if (W.get(X + x, Y, Z + z) > 0) W.set(X + x, Y, Z + z, 0); W.set(X + x, Y - 1, Z + z, ID.agua); } return; }
  if (typeof Fx === 'undefined' || H.dist(a) > 42) return; const f = Math.floor(G.t / 2.4) % 3, c = SEMAFORO[f];
  Fx.luz(a.x, a.y + .35, a.z, 5.5, c.map(v => v * 1.5), .62);
  const px = a.x + (f - 1) * .52, py = a.y - .02;
  Fx.parte({ x: px, y: py, z: a.z, vida: .7, tam: .26, tam2: .26, cel: 'disco', cor: c, alfa: .9, soma: 1, nucleo: 1 });
  Fx.parte({ x: px, y: py, z: a.z, vida: .7, tam: 1.5, tam2: 1.7, cel: 'brilho', cor: c, alfa: .55, soma: 1 });
  for (let i = 0; i < 2; i++) Fx.onda(a.x + rnd(-1.2, 1.2), a.y - .08, a.z + rnd(-1.2, 1.2), { raio: rnd(.25, .5), cor: c.map(v => .5 + v * .5),
    dur: .7, larg: .3 });
}
// Prêmio: xp é uma fração do que o nível pede para subir
const precisa = n => 28 + 18 * n + 2 * n * n + .11 * n ** 3, X = (nivel, f) => Math.max(20, Math.round(precisa(nivel) * f / 5) * 5);
const M = (k, d) => { Reg.missao[k] = d; };
const principal = (k, nivel, nome, desc, passos, premio, o) => M(k, { nome, tipo: 'principal', desc, nivel, passos, premio: { xp: X(nivel, .6), ...premio },
  auto: true, ...o });
const reino = (k, r, dada, nivel, nome, tema, desc, passos, premio, o) => M(k, { nome, tipo: 'reino', reino: r, desc, dada, tema, oferta: k, nivel, passos,
  premio: { xp: X(nivel, .4), ...premio }, req: ['p03_guilda'], ...o });
const amigo = (k, dada, nivel, nome, tema, desc, passos, premio, o) => M(k, { nome, tipo: 'companheiro', desc, dada, tema, oferta: k, nivel, passos,
  premio: { xp: X(nivel, .45), ...premio }, req: ['p03_guilda'], ...o });

// ================= 1. campanha =================
// ----- Ato 1: o último trem -----
principal('p01_queda', 1, 'Estação terminal',
  'Você dormiu no último trem e acordou caindo do céu. Tem uma raposa falando com você. E tem alguém gritando numa moita.', [
  fala('lyra', 'p01_lyra', 'Siga a estrada e descubra quem está gritando na moita', { entra: () => {
    if (H.auto()) H.agenda('p01_pip', 'pip', 2.2, () => H.estado('p01_queda') === 'ativa' && H.passo('p01_queda').i === 0);
  } }),
  mata('gosma', 3, 'Derrote as gosmas que cercam a escudeira', em('alvorada', 8, 1, 200)),
  fala('lyra', 'p01_lyra2', 'Fale com a escudeira'),
], { itens: [['pao', 3], ['pocao_vida', 2]] }, { req: [] });
const ESTRADA_IDA = ['Se vir um escudo rolando, grita!', 'Cuidado com esse buraco. A gente já se conhece.',
  'Você anda bem para quem caiu do céu. Eu caio andando.', 'Ele é redondo, azul e não me obedece. O escudo.'];
const ESTRADA_CIDADE = ['...Era sol aqui e chuva lá. Você também viu, né?', 'Olha as torres! São doze. Pode contar.',
  'Sente esse cheiro? É a broa da Zulmira. Dá para se guiar por ele.', 'Finge que eu cheguei com o escudo, tá? Ombro reto. Assim.'];
principal('p02_estrada', 1, 'A escudeira e a moita', 'Lyra jura que Alvorada fica "logo ali". Ela também jurou que a moita era estratégica.', [
  usa(naBeira('alvorada', 0, 152), 'Olhar', 'Poça na beira da estrada', 'p02_poca', 'Siga a estrada com Lyra e procure o escudo dela',
    { monta: poca, raioE: 5, escolta: { npc: 'lyra', papos: ESTRADA_IDA } }),
  ate(em('alvorada', 0, 1, 104), 14, 'Continue com Lyra até o portão sul de Alvorada', { escolta: { npc: 'lyra', papos: ESTRADA_CIDADE } }),
  fala('lyra', 'p02_portao', 'Fale com Lyra no portão'),
], { moedas: 25 }, { req: ['p01_queda'] });
principal('p03_guilda', 2, 'Ocupação anterior: passageiro',
  'Para falar com a rainha é preciso um registro. Para o registro é preciso a guilda. Para a guilda é preciso paciência.', [
  fala('brites', 'p03_registro', 'Registre-se na guilda de Alvorada'),
], { moedas: 40, itens: [['pocao_vida', 2]] }, { req: ['p02_estrada'] });
principal('p04_prova', 2, 'Prova prática', 'Brites carimbou metade da sua ficha. A outra metade se carimba com barulho.', [
  mata('*', 6, 'Derrote 6 criaturas hostis nos arredores da cidade', em('alvorada', 30, 1, 156), { bicho: ['goblin', 'gosma', 'goblin'], r: 12, raio: 60 }),
  fala('brites', 'p04_volta', 'Volte a falar com Brites'),
], { moedas: 60, itens: [['amuleto_guia', 1]] }, { req: ['p03_guilda'] });
principal('p05_rainha', 3, 'A rainha que não dorme', 'A luz da janela mais alta do castelo não se apaga há onze anos. A dona da janela quer ver você.', [
  fala('rainha_helia', 'p05_rainha', 'Suba ao castelo e fale com a rainha Hélia'),
  mata('sombra', 6, 'Defenda a praça das sombras', em('alvorada', 0, 8, 32), { bicho: ['sombra'], r: 13, raio: 70, o: { firme: 1 } }, { entra: G => {
    G.time = .8; if (typeof Clima !== 'undefined') Clima.muda('nublado', 3); G.aviso('O sino da muralha tocou. As sombras entraram na cidade.', 'missao');
  } }),
  fala('rainha_helia', 'p05_depois', 'Volte à rainha'),
], { moedas: 120, itens: [['carta_helia', 1]] }, { req: ['p04_prova'] });
principal('p06_vagao', 4, 'O vagão vazio', 'Foi um dia comprido e a cama era macia. Você fechou os olhos por um instante. O trem ainda estava lá.', [
  { t: 'Durma numa cama: a guilda e a estalagem têm quartos', ev: 'dormiu', testa: () => true, alvo: camaLivre, ja: () => typeof Vida === 'undefined' },
  cena('p06_sonho', 'Sonhe', { atraso: 1.6 }),
  fala('lyra', 'p06_lyra', 'Conte o sonho para Lyra, na guilda'),
], { itens: [['pocao_vida', 3], ['pocao_mana', 3]] }, { req: ['p05_rainha'] });
// ----- Ato 2: seis letras -----
principal('p07_colosso', 5, 'O gigante que não foi convidado',
  'O primeiro selo dorme com quem ergueu a muralha de Alvorada. Ele não foi chamado para a inauguração. Ficou sentido.', [
  vai('arena_colosso', 'Vá até as Ruínas do Colosso', 46),
  chefe('colosso', 'arena_colosso', 'solaria', 'Derrote o Colosso e pegue o selo de Solária'),
  fala('rainha_helia', 'p07_letra', 'Mostre o selo à rainha Hélia'),
], { moedas: 200, itens: [['espada_solar', 1]] }, { req: ['p06_vagao'] });
principal('p08_oni', 10, 'O porteiro do Bosque Rubro',
  'O segundo selo está com um porteiro que só abre para quem o faz rir ou cair. O daimyo tentou a poesia. O porteiro chorou.', [
  vai('hanamori', 'Viaje até Hanamori'), fala('daimyo_ren', 'p08_ren', 'Fale com o daimyo Ren no castelo-pagode'),
  chefe('oni', 'arena_oni', 'hana', 'Derrote o Oni no portão do Bosque Rubro'), fala('daimyo_ren', 'p08_letra', 'Volte ao daimyo com o selo'),
], { moedas: 280, itens: [['ramen', 3], ['anel_furia', 1]] }, { req: ['p07_colosso'] });
principal('p09_rainha', 14, 'A muda que esperou', 'Alguém plantou uma rosa e prometeu voltar. Ela esperou tanto que virou rainha.', [
  vai('folhalta', 'Viaje até Folhalta, a cidade na Grande Árvore'), fala('anciao_thaliel', 'p09_thaliel', 'Fale com a anciã Thaliel no tronco oco'),
  usa(marca('folhalta', 'segredo', perto(25, 26)), 'Encher', 'Regador da anciã', 'p09_agua', 'Encha o regador entre as raízes da Árvore'),
  chefe('rainha_espinho', 'arena_rainha', 'sylva', 'Enfrente a Rainha Espinho em seu jardim'), fala('anciao_thaliel', 'p09_letra', 'Volte à anciã com o selo'),
], { moedas: 300, itens: [['torta_frutas', 3], ['anel_mana', 1]] }, { req: ['p07_colosso'] });
principal('p10_skaldrun', 18, 'O inverno que respira', 'Em Nívea ninguém canta. O rei proibiu. Lá em cima, o motivo tem asas de cristal.', [
  vai('cristalia', 'Viaje até Cristália'), fala('rei_ivarr', 'p10_ivarr', 'Fale com o rei Ivarr no palácio de cristal'),
    fala('frida', 'p10_frida', 'Peça a Frida, no observatório, o caminho do ninho'),
  chefe('skaldrun', 'arena_dragao', 'nivea', 'Suba ao ninho e derrote Skaldrun'), fala('rei_ivarr', 'p10_letra', 'Volte ao rei Ivarr'),
], { moedas: 380, itens: [['corpo_boreal', 1]] }, { req: ['p07_colosso'] });
principal('p11_tita', 21, 'Fim da linha', 'A última locomotiva de Brasaforja foi montada em pé para uma guerra. Ninguém avisou a ela que a guerra acabou.', [
  vai('engrena', 'Viaje até Engrena'), fala('mestra_octavia', 'p11_octavia', 'Fale com a mestra Octávia na oficina'),
    fala('dita', 'p11_dita', 'Desça à fundição e peça o apito a Dita'),
  chefe('tita_latao', 'arena_tita', 'forja', 'Pare o Titã de Latão na Fundição Abandonada'), fala('mestra_octavia', 'p11_letra', 'Volte à mestra Octávia'),
], { moedas: 460, itens: [['nucleo_vapor', 2], ['pistola_vapor', 1]] }, { req: ['p07_colosso'] });
principal('p12_devorador', 24, 'O que o deserto engoliu', 'Sultões acorrentaram um verme com ouro. O deserto ficou com o ouro. E com os sultões.', [
  vai('safira', 'Viaje até Safira, o oásis de Miragem'), fala('sultana_zahira', 'p12_zahira', 'Negocie com a sultana Zahira'),
    fala('farid', 'p12_farid', 'Peça a Farid o sino de areia'),
  chefe('devorador', 'arena_devorador', 'miragem', 'Derrote o Devorador no Mar de Areia'), fala('sultana_zahira', 'p12_letra', 'Volte à sultana'),
], { moedas: 560, itens: [['anel_eter', 1]] }, { req: ['p07_colosso'] });
principal('p13_passageiro', 13, 'O homem do guarda-chuva',
  'Pip ficou com o pelo em pé. Tem alguém parado na praça de Alvorada, na chuva, esperando uma condução.', [
  fala('passageiro', 'p13_passageiro', 'Encontre o estranho junto à fonte de Alvorada', { entra: G => {
    G.aviso('Pip sente cheiro de chuva de outro mundo, lá para os lados de Alvorada.', 'missao');
  }, alvo: G => { const a = em('alvorada', 5, 8, 49)(); if (H.dist(a) < 70 && typeof Clima !== 'undefined' && Clima.tipo !== 'chuva') Clima.muda('chuva', 5);
    return a; } }),
  cena('p13_pip', 'Ouça Pip', { npc: 'pip', atraso: 1.4 }),
], { itens: [['pocao_vida_g', 1]] }, { req: ['p07_colosso'], se: 'selos:2' });
principal('p14_zefira', 21, 'O reino que disse não',
  'Seis reinos assinaram um papel. O sétimo subiu para o céu e nunca mais desceu. Está na hora de perguntar por quê.', [
  vai('zefira', 'Suba até Zéfira, a cidade nas nuvens', 90), fala('capita_alba', 'p14_alba', 'Fale com a capitã Alba na capitania'),
  usa(marca('zefira', 'segredo', m => m.quem === 'sino_baleia'), 'Tocar', 'Sino das baleias', 'p14_sino', 'Toque o sino do anfiteatro e escute'),
    fala('capita_alba', 'p14_depois', 'Conte à capitã o que você ouviu'),
], { moedas: 320, itens: [['pena_grifo', 3], ['planador', 1]] }, { req: ['p07_colosso'], se: 'selos:4' });
principal('p15_seis', 26, 'Seis letras, nenhuma palavra', 'R, E, N, A, T, O. Você ficou olhando um tempão. Ninguém em Auren sabe ler isso. Você sabe.', [
  fala('rainha_helia', 'p15_conselho', 'Reúna os selos diante da rainha Hélia'),
], { moedas: 600, itens: [['capa_real', 1]] }, { req: ['p08_oni', 'p09_rainha', 'p10_skaldrun', 'p11_tita', 'p12_devorador', 'p13_passageiro', 'p14_zefira'] });
// ----- Ato 3: a guardiã e a general -----
principal('p16_astral', 27, 'Cais das Estrelas', 'A Guardiã mora onde o céu acaba. Leve casaco. E perguntas.', [
  mundo('astral', 'portao_astral', 'Atravesse o Portão Astral'), vai('santuario_astral', 'Siga as ilhas até o Santuário de Nerine', 44),
    fala('nerine', 'p16_nerine', 'Fale com Nerine'),
], { itens: [['po_estelar', 6]] }, { req: ['p15_seis'] });
principal('p17_abismo', 27, 'Embaixo de tudo', 'O Olho do Abismo abre a Cidadela. Quem o guarda já teve um lar. Ela não fala disso. Ela queima quem fala.', [
  mundo('abismo', 'portao_abismo', 'Desça pelo Portão do Abismo'), fala('tadeu', 'p17_tadeu', 'Fale com o único comerciante do Abismo'),
    vai('fortaleza_carmesim', 'Atravesse o mar de lava até a Fortaleza Carmesim', 58),
], { moedas: 500 }, { req: ['p16_astral'] });
principal('p18_general', 28, 'A última cavaleira', 'Seis asas de fogo e uma carta dobrada muitas vezes.', [
  chefe('general_carmesim', 'fortaleza_carmesim', null, 'Derrote a General Carmesim'),
  usa(marca('fortaleza_carmesim', 'chefe'), 'Ler', 'Carta dobrada', 'p18_carta', 'Leia a carta que ela deixou cair', { coisa: 'carta_helia' }),
], { moedas: 800, itens: [['olho_abismo', 1]] }, { req: ['p17_abismo'] });
principal('p19_confissao', 29, 'O que a Guardiã esqueceu', 'Você tem um nome, uma carta e uma pergunta. Nerine tem trezentos anos de resposta atrasada.', [
  fala('nerine', 'p19_nerine', 'Volte ao Santuário e confronte Nerine'),
], { itens: [['estrela_nerine', 1], ['amuleto_nerine', 1]] }, { req: ['p18_general'] });
// ----- Ato 4: quem esquece primeiro -----
principal('p20_umbral', 30, 'A véspera', 'Sete governantes numa sala só. Nenhuma cadeira do mesmo tamanho. Amanhã, a Cidadela.', [
  fala('rainha_helia', 'p20_vespera', 'Vá à reunião dos sete reinos em Alvorada'), vai('cidadela_umbral', 'Marche até a Cidadela Umbral', 84),
], { moedas: 900, itens: [['pocao_vida_g', 5], ['pocao_mana_g', 5]] }, { req: ['p19_confissao'] });
principal('p21_eco', 31, 'Eco', 'Chove. As placas estão quase certas. O semáforo abre para ninguém. Você conhece este cheiro.', [
  mundo('eco', 'cidadela_umbral', 'Atravesse o portal da Cidadela'), fala('vendedora_eco', 'p21_atendente', 'Entre na loja 24 horas'),
  mata('ruido', 6, 'Limpe os ruídos da estação', em('chegada_eco', -20, 2, -14), { bicho: ['ruido'], r: 10, raio: 60 }), fala('chefe_estacao', 'p21_chefe',
    'Fale com o chefe da estação'),
], { itens: [['chip_eco', 3]] }, { req: ['p20_umbral'] });
principal('p22_banco', 31, 'O banco da frente', 'O último vagão está aberto. Tem um guarda-chuva esquecido no banco da frente ao seu.', [
  usa(marca('chegada_eco', 'segredo'), 'Entrar', 'Último vagão', 'p22_vagao', 'Entre no último vagão da estação'),
    cena('p22_pip', 'Respire', { npc: 'pip', atraso: 1.2 }),
], { itens: [['bilhete_trem', 1]] }, { req: ['p21_eco'] });
principal('p23_torre', 32, 'Ele atendeu', 'A torre tem interfone. Claro que tem.', [
  usa(marca('torre_eco', 'viagem'), 'Tocar', 'Interfone da torre', 'p23_interfone', 'Vá até a torre e toque o interfone', { ja: () => venceu('rei_sem_nome') }),
  chefe('rei_sem_nome', 'torre_eco', null, 'Suba a torre e enfrente o Rei sem Nome'),
], { moedas: 1500 }, { req: ['p22_banco'] });
principal('p24_escolha', 33, 'O último trem', 'Um trem. Um lugar. Duas pessoas que dormiram no ponto errado.', [
  fala('rei', 'p24_rei', 'Fale com ele'),
], { xp: X(38, 1) }, { req: ['p23_torre'] });
principal('p25_depois', 33, 'Baldeação', 'Existe um dia depois do fim. Ninguém nunca conta o que se faz com ele.', [
  cena('p25_queda', 'Abra os olhos', { npc: 'pip', atraso: 2.4, ja: () => H.flags.final !== 'voltar' }), fala('lyra', 'p25_lyra', 'Encontre Lyra em Alvorada'),
], { itens: [['asas_veu', 1]] }, { req: ['p24_escolha'] });

// ================= 2. os sete reinos =================
// ----- Solária: um reino que não olha para baixo -----
reino('s1_pao', 'solaria', 'zulmira', 2, 'Pão para depois da muralha', 'A senhora parece preocupada.',
  'Quem mora para lá da muralha não ouve o sino do pão. Zulmira ouve a barriga deles.', [
  junta('trigo_item', 10, 'Colha 10 trigos nas lavouras em volta da cidade', em('alvorada', -120, 1, 120, 80)),
    fala('zulmira', 's1_fornada', 'Leve o trigo a Tia Zulmira', { leva: [['trigo_item', 10]] }),
  povo('aldeao', 3, 's1_entrega', 'Entregue pão a 3 moradores', { reino: 'solaria', tema: 'A Zulmira mandou pão.', alvo: em('alvorada', -86, 1, 87, 20) }),
    fala('zulmira', 's1_fim', 'Conte a Zulmira como foi'),
], { moedas: 70, itens: [['torta_frutas', 2]] });
reino('s2_placa', 'solaria', 'quintino', 4, 'A rainha sem rodapé', 'Falta alguma coisa nos registros?',
  'A placa da estátua da Primeira Rainha tem uma linha raspada. Quintino passou quarenta anos fingindo que era ferrugem.', [
  usa(em('alvorada', 0, 8, 46), 'Examinar', 'Placa da Primeira Rainha', 's2_estatua', 'Examine a placa da fonte, na praça'),
    fala('ferraz', 's2_ferraz', 'Pergunte a Mestre Ferraz, cuja família fundiu a placa'), fala('quintino', 's2_fim', 'Leve o molde a Quintino'),
], { moedas: 90, itens: [['pergaminho', 3], ['anel_vida', 1]] });
reino('s3_gil', 'solaria', 'gil', 3, 'Escudeiro de panela', 'Que panela é essa na sua cabeça?',
  'Gil tem oito anos, uma panela e um plano. O plano é a parte preocupante.', [
  fala('ferraz', 's3_ferraz', 'Encomende uma espada de treino a Mestre Ferraz'), fala('gil', 's3_treino', 'Entregue a espada a Gil'),
  mata('gosma', 4, 'Vença as gosmas do portão, com plateia', em('alvorada', 14, 1, 122)), fala('gil', 's3_fim', 'Volte a Gil'),
], { moedas: 50, itens: [['capa_viajante', 1]] });
// ----- Hanamori: a província que ri para não chorar -----
reino('h1_cha', 'hana', 'okiku', 8, 'Chá para um fantasma', 'Para quem é a segunda xícara?',
  'Toda noite Dona Okiku serve duas xícaras. Uma amanhece vazia. Ela mora sozinha.', [
  junta('lavanda', 5, 'Colha 5 lavandas', em('hanamori', 0, 1, 110, 60)), fala('okiku', 'h1_xicara', 'Leve as lavandas a Dona Okiku',
    { leva: [['lavanda', 5]] }),
  usa(marca('hanamori', 'npc', perto(-24, 60)), 'Esperar', 'Segunda xícara', 'h1_fantasma', 'Volte à casa de chá à noite e espere', { se: 'noite' }),
    fala('okiku', 'h1_fim', 'Fale com Dona Okiku'),
], { moedas: 110, itens: [['dango', 5], ['pocao_mana', 3]] });
reino('h2_mascara', 'hana', 'tenko', 8, 'Três caretas', 'Perdeu alguma coisa?',
  'Uma menina de máscara perdeu outras três. Ou escondeu. Com raposa nunca se sabe. Quer dizer, com criança.', [
  usa(em('hanamori', 0, 1, 82), 'Pegar', 'Máscara da raiva', 'h2_a', 'Procure a máscara perto do grande torii'),
    usa(marca('hanamori', 'segredo', perto(22, -34)), 'Pegar', 'Máscara do riso', 'h2_b', 'Procure a máscara na gruta do riacho'),
  usa(marca('hanamori', 'segredo', perto(0, -53)), 'Pegar', 'Máscara do choro', 'h2_c', 'Procure a máscara atrás do castelo'),
    fala('tenko', 'h2_fim', 'Devolva as máscaras a Tenko'),
], { moedas: 100, itens: [['katana_ferro', 1]] });
reino('h3_dojo', 'hana', 'jubei', 10, 'O bambu torto', 'O senhor aceita alunos?',
  'Mestre Jubei ensina uma técnica só. Leva trinta anos ou uma noite, depende de quanto o aluno fala.', [
  mata('lanterna_viva', 5, 'Vença 5 lanternas vivas na trilha ao sul de Hanamori', em('hanamori', 6, 1, 124), { bicho: ['lanterna_viva'], r: 12, raio: 50 }),
    fala('jubei', 'h3_licao', 'Volte ao mestre e responda à pergunta dele'),
], { moedas: 130, itens: [['katana_sakura', 1]] });
// ----- Sylvaren: quem se lembra de tudo tem de olhar para isso -----
reino('y1_rega', 'sylva', 'irial', 15, 'Quem devia ter voltado', 'Você conheceu a Rainha Espinho?',
  'Irial tinha seis anos quando plantou uma rosa longe de casa e disse "já volto". Faz duzentos e oitenta anos.', [
  usa(marca('arena_rainha', 'selo'), 'Plantar', 'Terra do jardim', 'y1_jardim', 'Plante a muda no jardim da Rainha Espinho'),
    fala('irial', 'y1_fim', 'Volte a Irial, no alto da Árvore'),
], { moedas: 160, itens: [['arco_sylva', 1]] }, { req: ['p09_rainha'] });
reino('y2_cogumelo', 'sylva', 'muru', 12, 'Conselho dos chapéus', 'O que os cogumelos estão dizendo?',
  'Os cogumelos têm uma reclamação formal. Muru é só o porta-voz. Alguém precisa ser as pernas.', [
  junta('cogumelo_lume', 6, 'Colha 6 cogumelos-lume (com licença deles)', em('folhalta', 30, 1, 110, 70)),
    fala('muru', 'y2_conselho', 'Leve os representantes a Muru', { leva: [['cogumelo_lume', 6]] }),
  fala('anciao_thaliel', 'y2_thaliel', 'Leia a reclamação para a anciã Thaliel'), fala('muru', 'y2_fim', 'Leve a resposta ao conselho'),
], { moedas: 120, itens: [['pocao_mana_g', 1], ['pocao_vento', 2]] });
reino('y3_folha', 'sylva', 'broto', 12, 'A folha sem nome', 'O que você faz aqui em cima?',
  'Cada morador de Folhalta tem uma folha com o próprio nome. No topo da Árvore há uma em branco. Broto quer saber de quem é.', [
  usa(marca('folhalta', 'segredo', perto(4, 1)), 'Tocar', 'Folha em branco', 'y3_topo', 'Suba ao topo da Grande Árvore'), fala('anciao_thaliel', 'y3_thaliel',
    'Pergunte à anciã Thaliel'), fala('broto', 'y3_fim', 'Conte a Broto. Ou não conte.'),
], { moedas: 120, itens: [['botas_lume', 1]] });
// ----- Nívea: o reino que parou de cantar -----
reino('n1_la', 'nivea', 'dagna', 15, 'Frio de criança', 'Que caixa de cobertores é essa?',
  'Dagna caçou três iétis e não tem medo de nada. Só do inverno chegar antes dos cobertores.', [
  junta('la_nuvem', 8, 'Junte 8 lãs de nuvem (nuvelhas soltam quando assustadas)', em('cristalia', 0, 1, 120, 80)),
    fala('dagna', 'n1_volta', 'Leve a lã a Dagna', { leva: [['la_nuvem', 8]] }),
  povo('crianca', 2, 'n1_crianca', 'Entregue cobertores a 2 crianças de Cristália', { reino: 'nivea', tema: 'Trouxe um cobertor para você.',
    alvo: em('cristalia', 5, 1, 1, 20) }),
], { moedas: 140, itens: [['botas_boreal', 1]] });
reino('n2_estrela', 'nivea', 'frida', 17, 'A estrela que pisca errado', 'O que você vê nessa luneta?',
  'Frida catalogou nove mil estrelas. Uma delas acende em fila: primeiro uma janela, depois outra, depois outra.', [
  usa(marca('cristalia', 'npc', perto(56, -38)), 'Olhar', 'Luneta torta', 'n2_luneta', 'Olhe pela luneta à noite', { se: 'noite' }),
  usa(G => achado('circulo_runico', 'cristalia'), 'Examinar', 'Coisa que caiu do céu', 'n2_queda', 'Ache onde caiu um pedaço da "estrela"',
    { cria: { bicho: ['lobo_boreal', 'lobo'], n: 2, max: 2, r: 9 }, coisa: 'lingote_prata' }), fala('frida', 'n2_fim', 'Leve o achado a Frida'),
], { moedas: 160, itens: [['po_estelar', 4], ['eter', 2]] });
reino('n3_cancao', 'nivea', 'asgerd', 19, 'A canção que ninguém canta', 'Por que a estalagem é tão quieta?',
  'Uma canção de ninar foi proibida em Nívea. Todo mundo sabe um pedaço. Ninguém canta a parte do outro.', [
  fala('torv', 'n3_torv', 'Peça a primeira parte ao Velho Torv'), fala('lis', 'n3_lis', 'Peça a segunda parte à Irmã Lis'),
    fala('rei_ivarr', 'n3_ivarr', 'Cante para o rei Ivarr'),
], { moedas: 180, itens: [['cabeca_boreal', 1]] }, { req: ['p10_skaldrun'] });
// ----- Brasaforja: o que se faz com quem trabalha -----
reino('f1_turno', 'forja', 'dita', 20, 'Greve das engrenagens', 'Por que a forja sete parou?',
  'O terceiro turno quer dormir. O primeiro quer pão. O segundo quer que os outros dois falem mais baixo.', [
  fala('mestra_octavia', 'f1_octavia', 'Leve a pauta à mestra Octávia'), fala('dita', 'f1_proposta', 'Leve a resposta a Dita'),
    fala('mestra_octavia', 'f1_acordo', 'Feche o acordo com Octávia'),
], { moedas: 220, itens: [['engrenagem_item', 6]] });
reino('f2_relogio', 'forja', 'quilate', 21, 'Oito horas em ponto', 'O relógio da torre está parado?',
  'O relógio de Engrena marca oito horas desde sempre. O professor garante que não está quebrado. Está esperando.', [
  junta('engrenagem_item', 4, 'Consiga 4 engrenagens (autômatos enguiçados têm de sobra)', em('engrena', 0, 1, 112, 60),
    { cria: { bicho: ['automato'], n: 3, max: 3, r: 14, raio: 45 } }), usa(marca('engrena', 'segredo', perto(7, -40)), 'Abrir', 'Mecanismo do relógio',
    'f2_mecanismo', 'Suba a torre e abra o mecanismo'),
  fala('quilate', 'f2_fim', 'Fale com o Professor Quilate'),
], { moedas: 240, itens: [['corpo_vapor', 1]] });
reino('f3_bilhete', 'forja', 'zeca', 22, 'Linha Sul-Nenhures', 'Para onde vai esse trem?',
  'Zeca vende passagens há dezoito anos para uma linha que nunca abriu. Ontem alguém devolveu uma. Usada.', [
  usa(marca('engrena', 'segredo', perto(67, 19)), 'Examinar', 'Trilho no fundo da garganta', 'f3_tunel', 'Siga o trilho velho no fundo da garganta'),
    fala('zeca', 'f3_fim', 'Volte ao guichê do Zeca'),
], { moedas: 200, itens: [['botas_vapor', 1]] });
// ----- Miragem: tudo tem preço, menos o que importa -----
reino('g1_preco', 'miragem', 'samira', 24, 'Preço de amiga', 'Vinte por esse saco de açafrão?',
  'Samira vai te ensinar a pechinchar. A aula não é de graça. A aula é justamente isso.', [
  fala('farid', 'g1_farid', 'Venda o açafrão a Farid pelo maior preço que conseguir'), fala('samira', 'g1_fim', 'Preste contas a Samira'),
], { itens: [['pocao_forca', 3], ['rubi', 1]] });
reino('g2_livro', 'miragem', 'idris', 25, 'O livro que mente', 'Há livros perigosos aqui?',
  'Um volume da biblioteca muda uma palavra por noite. Sempre a mesma palavra. Sempre um nome.', [
  usa(marca('safira', 'segredo', perto(54, -45)), 'Ler', 'Volume inquieto', 'g2_lido', 'Leia o volume no segundo andar'),
    fala('quintino', 'g2_quintino', 'Compare com a cópia de Quintino, em Alvorada'), fala('idris', 'g2_fim', 'Volte ao velho Idris'),
], { moedas: 300, itens: [['grimorio_pactos', 1], ['pergaminho', 4]] });
reino('g3_poco', 'miragem', 'farid', 26, 'Desejos atrasados', 'O que tem no fundo do poço?',
  'As pessoas jogam moedas no poço de Safira há séculos. Farid ouviu uma delas cair ontem. De baixo para cima.', [
  usa(marca('safira', 'segredo', perto(-43, 25)), 'Vasculhar', 'Fundo do poço', 'g3_fundo', 'Desça o poço do bazar', { coisa: 'moeda' }),
    fala('sultana_zahira', 'g3_zahira', 'Leve a moeda à sultana'), fala('farid', 'g3_fim', 'Volte a Farid'),
], { moedas: 320, itens: [['corpo_solar', 1]] });
// ----- Zéfira: a borda e quem mora nela -----
reino('z1_farol', 'zefira', 'jonas', 17, 'Luz para quem chega tarde', 'Esse farol ilumina o quê?',
  'O farol de Zéfira não aponta para o mar. Aponta para um pedaço vazio do céu. Todas as noites. Por via das dúvidas.', [
  junta('geleia', 8, 'Junte 8 geleias de gosma (óleo de farol, segredo de família)', () => null), fala('jonas', 'z1_oleo', 'Leve a geleia a Jonas',
    { leva: [['geleia', 8]] }),
  usa(marca('zefira', 'segredo', perto(48, 57)), 'Acender', 'Lampião do farol', 'z1_topo', 'Suba ao topo e acenda o farol'),
    fala('jonas', 'z1_fim', 'Desça e fale com Jonas'),
], { moedas: 200, itens: [['luz_cristal', 4], ['pocao_vento', 3]] });
reino('z2_pipa', 'zefira', 'nilo', 18, 'Correio que caiu', 'Cadê a sua pipa?',
  'Nilo mandou uma carta por pipa. O vento devolveu. O endereço era "Papai, onde a baleia levar".', [
  usa(marca('zefira', 'viagem', (m, x, z) => m.y > 150 ? 999 : Math.hypot(x, z)), 'Pegar', 'Pipa rasgada', 'z2_achou',
    'Procure a pipa na base da Coluna da Ascensão', { coisa: 'pergaminho' }), fala('capita_alba', 'z2_alba', 'Pergunte à capitã Alba sobre o pai de Nilo'),
    fala('nilo', 'z2_fim', 'Devolva a pipa a Nilo'),
], { moedas: 200, itens: [['botas_couro', 1], ['pena_grifo', 2]] });
reino('z3_baleia', 'zefira', 'iara', 22, 'O que as baleias guardam', 'As baleias cantam sempre a mesma coisa?',
  'Uma baleia celeste vive novecentos anos e não esquece uma nota. Iara passou a vida anotando. Falta o fim da frase.', [
  usa(marca('zefira', 'segredo', m => m.quem === 'sino_baleia'), 'Tocar', 'Sino das baleias', 'z3_sino', 'Toque o sino três vezes'),
  {
    t: 'Espere a baleia passar bem perto', ev: 'perto', testa: () => false, alvo: G => {
      const e = G.ents.list.find(q => q.tipo === 'baleia'); return e ? { x: e.x, y: e.y, z: e.z, dim: G.dim, r: 60 } : em('zefira', 0, -3, -84)();
    }, entra: G => chamaBaleia(G), ja: G => { const P = G.player;
      return G.ents.list.some(q => q.tipo === 'baleia' && Math.hypot(q.x - P.x, q.y - P.y, q.z - P.z) < 72); }
  },
  fala('iara', 'z3_fim', 'Conte a Iara o fim da canção'),
], { moedas: 260, itens: [['arco_astral', 1]] }, { req: ['p14_zefira'] });
function chamaBaleia(G) {
  if (G.dim !== 0 || G.ents.list.some(e => e.tipo === 'baleia') || !Reg.bicho.baleia) return; const a = em('zefira', 0, -10, -130)();
  G.ents.cria('baleia', a.x - 90, a.y + 4, a.z - 40, { rota: [[a.x - 90, a.y + 4, a.z - 40], [a.x, a.y, a.z + 6], [a.x + 90, a.y + 6, a.z - 40],
    [a.x, a.y + 20, a.z - 130]] });
}

// ================= 3. companheiros =================
amigo('c_lyra2', 'lyra', 8, 'O escudo que range', 'Você sempre olha para as ruínas.',
  'Caled, irmão de Lyra, foi para Umbral há três anos com doze cavaleiros. Um pastor viu um escudo com o nome dele. Num castelo caído.', [
  mata('esqueleto', 5, 'Procure o castelo em ruínas e vença quem o ocupa', G => achado('castelo_ruinas', 'alvorada'),
    { bicho: ['esqueleto', 'esqueleto_arqueiro'], r: 10, raio: 45 }), usa(G => achado('castelo_ruinas', 'alvorada'), 'Pegar', 'Escudo amassado',
    'c_lyra2_escudo', 'Encontre o escudo de Caled', { coisa: 'escudo_solar' }), fala('lyra', 'c_lyra2_fim', 'Fale com Lyra'),
], { faz: 'laco:lyra*20', moedas: 150 }, { req: ['p07_colosso'] });
amigo('c_lyra3', 'lyra', 5, 'Torta de desculpas', 'O que você quebrou desta vez?', 'Lyra treinou estocada dentro da padaria. A vitrine perdeu.', [
  fala('zulmira', 'c_lyra3_zulmira', 'Leve as desculpas a Tia Zulmira'), junta('torta_frutas', 1, 'Consiga uma torta de frutas', H.doNpc('zulmira')),
    fala('lyra', 'c_lyra3_fim', 'Divida a torta com Lyra', { leva: [['torta_frutas', 1]] }),
], { faz: 'laco:lyra*12' }, { req: ['p06_vagao'] });
amigo('c_kaede1', 'kaede', 8, 'Quarenta e três dangos', 'Esses palitinhos são todos seus?',
  'Uma arqueira ronin, uma casa de chá e uma conta do tamanho do lago.', [
  fala('okiku', 'c_kaede1_okiku', 'Negocie a dívida de Kaede com Dona Okiku'), mata(['lobo', 'gosma'], 5, 'Espante os bichos que assustam os fregueses',
    em('hanamori', -20, 1, 112), { bicho: ['lobo', 'gosma'], r: 11, raio: 50 }), fala('kaede', 'c_kaede1_fim', 'Dê a boa notícia a Kaede'),
], { moedas: 60 });
amigo('c_kaede2', 'kaede', 12, 'A flecha que não soltei', 'Você e o daimyo se conhecem.',
  'Kaede teve um senhor, um alvo e um segundo para decidir. Escolheu o segundo.', [
  fala('daimyo_ren', 'c_kaede2_ren', 'Pergunte ao daimyo Ren o que houve naquela noite'), usa(marca('arena_oni', 'selo'), 'Examinar', 'Flecha cravada',
    'c_kaede2_portao', 'Procure a flecha no Portão do Oni'), fala('kaede', 'c_kaede2_fim', 'Devolva a flecha a Kaede'),
], { faz: 'laco:kaede*20', moedas: 200 }, { req: ['c_kaede1', 'p08_oni'] });
amigo('c_tobias1', 'tobias', 19, 'Parafuso solto', 'Perdeu alguma coisa?', 'O robozinho de Tobias fugiu levando o jantar, um núcleo e o orgulho do dono.', [
  usa(em('engrena', 28, 1, 47), 'Examinar', 'Rastro de óleo', 'c_tobias1_rastro', 'Siga o rastro de óleo no mercado de peças'),
    mata('automato', 2, 'Tire os autômatos enguiçados do caminho', em('engrena', 4, 1, 108), { bicho: ['automato'], r: 9, raio: 50 }),
  usa(em('engrena', 6, 1, 110), 'Chamar', 'Parafuso', 'c_tobias1_parafuso', 'Convença Parafuso a voltar'),
    fala('tobias', 'c_tobias1_fim', 'Leve Parafuso a Tobias'),
], { moedas: 120, itens: [['engrenagem_item', 3]] });
amigo('c_tobias2', 'tobias', 24, 'Herança com vazamento', 'De quem são essas plantas antigas?',
  'As plantas do Titã têm uma assinatura. É o mesmo sobrenome da etiqueta no avental de Tobias.', [
  fala('mestra_octavia', 'c_tobias2_octavia', 'Pergunte a Octávia quem desenhou o Titã'), usa(marca('arena_tita', 'selo'), 'Abrir', 'Cabine do Titã',
    'c_tobias2_cabine', 'Abra a cabine do Titã de Latão'), fala('tobias', 'c_tobias2_fim', 'Entregue o que encontrou a Tobias'),
], { faz: 'laco:tobias*20', moedas: 260 }, { req: ['c_tobias1', 'p11_tita'] });
amigo('c_nyx1', 'nyx', 23, 'Gata escaldada', 'Estão te procurando, sabia?',
  'Um grimório sumiu da biblioteca de Safira. Todo mundo sabe quem foi. A única testemunha tem orelhas e muita ironia.', [
  fala('idris', 'c_nyx1_idris', 'Ouça a acusação do velho Idris'), mata('cultista', 4, 'Siga os verdadeiros ladrões nas dunas ao sul',
    em('safira', 10, 1, 122), { bicho: ['cultista'], r: 10, raio: 55 }), fala('nyx', 'c_nyx1_fim', 'Conte a Nyx'),
], { moedas: 160, itens: [['pocao_mana_g', 1]] });
amigo('c_nyx2', 'nyx', 28, 'O nome que eu usava', 'Você reconheceu o homem do guarda-chuva.',
  'Antes de ser Nyx, ela teve outro nome e um professor paciente. Os dois ficaram num obelisco.', [
  mata('cultista', 5, 'Vá ao obelisco umbral e afaste os cultistas', G => achado('obelisco_umbral', 'safira'), { bicho: ['cultista', 'sombra'], r: 9,
    raio: 45, o: { firme: 1 } }), usa(G => achado('obelisco_umbral', 'safira'), 'Tocar', 'Nome riscado', 'c_nyx2_obelisco',
    'Encontre o nome riscado na pedra'), fala('nyx', 'c_nyx2_fim', 'Fale com Nyx'),
], { faz: 'laco:nyx*20', itens: [['adagas_sombra', 1]] }, { req: ['c_nyx1', 'p13_passageiro'] });
amigo('c_soren1', 'soren', 15, 'Mãos frias', 'Suas mãos estão tremendo.',
  'Uma criança dorme há quatro dias com um pedaço de Véu no peito. O melhor curandeiro de Nívea tem medo de tocar nela.', [
  junta('flor_branca', 6, 'Colha 6 flores brancas', em('cristalia', 60, 1, 120, 80)), fala('soren', 'c_soren1_volta', 'Leve as flores a Soren',
    { leva: [['flor_branca', 6]] }), fala('olli', 'c_soren1_olli', 'Peça a Olli algo que a irmã dele ame'),
    fala('soren', 'c_soren1_fim', 'Volte à enfermaria'),
], { moedas: 120, itens: [['pocao_vida_g', 2]] });
amigo('c_soren2', 'soren', 20, 'O paciente que não acordou', 'Você conheceu o príncipe?',
  'Soren cuidou do filho do rei Ivarr até a última noite. Ele nunca contou ao rei qual foi a última palavra.', [
  usa(marca('arena_dragao', 'selo'), 'Examinar', 'Trenó pequeno', 'c_soren2_treno', 'Procure o trenó no ninho de Skaldrun'),
    fala('rei_ivarr', 'c_soren2_ivarr', 'Leve o trenó ao rei'), fala('soren', 'c_soren2_fim', 'Fale com Soren'),
], { faz: 'laco:soren*20', moedas: 220 }, { req: ['c_soren1', 'p10_skaldrun'] });

// ================= 4. segredos do mundo (começam ao examinar um lugar) =================
const segredo = (k, nivel, nome, desc, passos, premio) => M(k, { nome, tipo: 'mundo', desc, nivel, passos, premio: { xp: X(nivel, .35), ...premio } });
const ali = (G, m) => m.pos || null;                                            // o lugar onde a missão começou
segredo('w1_ninhada', 14, 'Ninhada', 'O dragão virou pedra em volta dos ovos. Um deles ainda está morno.', [
  junta('carvao', 10, 'Junte 10 carvões para aquecer o ninho'), usa(ali, 'Aquecer', 'Ovos de dragão', 'w1_ovos',
    'Volte ao dragão petrificado e aqueça os ovos', { leva: [['carvao', 10]] }),
], { itens: [['escama_dragao', 2]] });
segredo('w2_espada', 12, 'A espada que ninguém perdeu', 'Uma espada do tamanho de uma casa, uma fila de heróis e um aviso que ninguém leu.', [
  mata('*', 4, 'Vença os que vieram disputar a espada', ali, { bicho: ['goblin', 'esqueleto'], r: 10 }), usa(ali, 'Ler', 'Aviso ao pé da espada', 'w2_altar',
    'Leia o aviso, já que está aqui'),
], { moedas: 150, itens: [['montante_ferro', 1]] });
segredo('w3_robo', 16, 'Bom dia, gigante', 'Dentro do robô coberto de musgo há uma cadeira, uma manta e uma luz que pede para ser trocada.', [
  junta('nucleo_vapor', 1, 'Consiga um núcleo de vapor'), usa(ali, 'Encaixar', 'Peito do gigante', 'w3_peito', 'Encaixe o núcleo no gigante',
    { leva: [['nucleo_vapor', 1]] }),
], { moedas: 200, itens: [['chave_moto', 1]] });
segredo('w4_carta', 31, 'Frete para o inferno', 'Tadeu montou a banca no Abismo por engano. Faz seis anos. Ele escreveu para a sogra.', [
  fala('zulmira', 'w4_zulmira', 'Leve a carta de Tadeu à Tia Zulmira'), fala('tadeu', 'w4_fim', 'Leve a resposta a Tadeu'),
], { moedas: 400, itens: [['pocao_vida_g', 3]] });
Object.assign(Reg.missao.w4_carta, { dada: 'tadeu', oferta: 'w4_carta', tema: 'O que você está escrevendo?', nivel: 31, req: ['p17_abismo'] });
segredo('w5_bilhetes', 10, 'Sete pedaços', 'Um papel rasgado em sete, cada parte guardada em segredo numa capital. Quem rasgou queria que alguém juntasse.', [
  {
    t: 'Ache os 7 pedaços nos segredos das sete capitais', n: 7, ev: 'lore', testa: () => false,
      conta: () => Object.keys(REINOS).filter(r => H.flags['pedaco_' + r]).length, alvo: G => proximoPedaco(G)
  }, cena('w5_junta', 'Junte os pedaços', { atraso: 1 }),
], { moedas: 700, itens: [['capa_sombra', 1]] });
segredo('w6_capivara', 7, 'Conselho das águas',
  'Uma capivara com uma laranja na cabeça ocupou a melhor pedra da fonte. Ela não sai. Ela aguarda uma oferenda.', [
  junta('maca', 3, 'Consiga 3 maçãs'), usa(ali, 'Oferecer', 'Capivara', 'w6_capivara_fim', 'Faça a oferenda à capivara', { leva: [['maca', 3]] }),
], { moedas: 60, itens: [['anel_vida', 1]] });
segredo('w7_faixa', 35, 'Achados e perdidos', 'No meio de uma faixa de pedestre, na chuva, há uma coisa redonda que você já viu rolar ladeira abaixo.', [
  usa(em('chegada_eco', 2, 1, -23), 'Pegar', 'Escudo na faixa', 'w7_faixa', 'Veja o que brilha na faixa de pedestre, em frente à estação',
    { coisa: 'escudo_carvalho' }), fala('lyra', 'w7_lyra', 'Devolva o escudo a Lyra'),
], { faz: 'laco:lyra*15', itens: [['escudo_solar', 1]] });
Object.assign(Reg.missao.w7_faixa, { auto: true, req: ['p02_estrada'], se: 'dim:eco' });
function proximoPedaco(G) {
  let b = null, bd = 1e9; const P = G.player;
  for (const r in REINOS) {
    if (H.flags['pedaco_' + r]) continue; const a = marca(REINOS[r].capital, 'segredo')(); const d = a ? Math.hypot(a.x - P.x, a.z - P.z) : 1e9;
    if (d < bd) { bd = d; b = a; }
  }
  return b;
}

// ================= 5. procura de obras sorteadas (um quadradinho por vez, sem engasgar) =================
let obras = {}, fila = [], varrido = 0, semVar = null;                                        // obras[tipo] = [{ id, x, y, z }]
function recomeca(G) {
  if (semVar === G.world.seed) return; semVar = G.world.seed; obras = {}; varrido = 0; fila = []; const R = 22;
  for (let r = 0; r <= R; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r) fila.push(x * 4 + 2,
    z * 4 + 2);
}
function varre(G) {
  if (varrido >= fila.length || G.dim !== 0 || !G.world.gen) return; const g = G.world.gen, t = performance.now();
  while (varrido < fila.length && performance.now() - t < .8) {
    const x = fila[varrido++], z = fila[varrido++];
    try {
      for (const p of g.obrasPerto(x, z)) {
        const L = obras[p.key] || (obras[p.key] = []); if (!L.some(q => q.id === p.id)) L.push({ id: p.id, key: p.key, x: p.x, y: p.y, z: p.z, r: p.r });
      }
    } catch (e) { console.error('varredura', e); varrido = fila.length; }
  }
}
// A obra do tipo pedido mais perto de um lugar do Atlas (ou do jogador). Quando ela já carregou, aponta a marca 'segredo'
function achado(tipo, lugar) {
  const G = G_(); if (!G || G.dim !== 0) return em(lugar || 'alvorada')(); const c = lugar ? H.lugar(lugar) : G.player; let b = null, bd = 1e9;
  for (const o of obras[tipo] || []) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < bd) { bd = d; b = o; } }
  if (!b) return varrido >= fila.length && fila.length ? em('arena_colosso', -30, 1, 0)() : null;
  const w = G.world.obras.get(b.id), m = w && (w.marcas.find(q => q.t === 'segredo') || w.marcas.find(q => q.t === 'bau'));
  return m ? { x: m.x, y: m.y, z: m.z, dim: 0, r: 3 } : { x: b.x, y: b.y + 1, z: b.z, dim: 0, r: b.r, longe: !w };
}

// ================= 6. guilda: contratos sorteados =================
/* Um contrato é só um punhado de parâmetros { tipo, sem, reino, nivel, x, z, ... }; fazContrato monta a missão a partir deles (também ao carregar) */
const CACA = { solaria: ['goblin', 'gosma', 'lobo'], hana: ['lanterna_viva', 'aranha', 'lobo'], sylva: ['aranha', 'gosma', 'lobo_sombrio'],
  nivea: ['lobo_boreal', 'yeti', 'golem'], forja: ['automato', 'escorpiao', 'diabrete'], miragem: ['escorpiao', 'cultista', 'golem'],
  zefira: ['serpe', 'golem', 'goblin'] };
const NOME_BICHO = { goblin: 'goblins', gosma: 'gosmas', lobo: 'lobos', lanterna_viva: 'lanternas vivas', aranha: 'aranhas', lobo_sombrio: 'lobos sombrios',
  lobo_boreal: 'lobos boreais', yeti: 'iétis', golem: 'golems', automato: 'autômatos', escorpiao: 'escorpiões', diabrete: 'diabretes', cultista: 'cultistas',
  serpe: 'serpes' };
const COLETA = { solaria: [['flor_amarela', 'flores amarelas', 8], ['trigo_item', 'trigos', 12], ['geleia', 'geleias', 6]], hana: [['lavanda', 'lavandas', 8],
  ['seda', 'sedas de aranha', 3], ['bambu', 'bambus', 10]], sylva: [['cogumelo_lume', 'cogumelos-lume', 6], ['lirio_lua', 'lírios-da-lua', 5],
  ['cogumelo', 'cogumelos vermelhos', 6]], nivea: [['pele_boreal', 'peles boreais', 3], ['la_nuvem', 'lãs de nuvem', 6], ['flor_azul', 'flores azuis', 6]],
  forja: [['engrenagem_item', 'engrenagens', 5], ['carvao', 'carvões', 12], ['cobre_bruto', 'cobres brutos', 8]], miragem: [['cacto', 'pedaços de cacto', 6],
    ['arenito_a', 'arenitos claros', 16], ['couro', 'couros', 5]], zefira: [['flor_branca', 'flores brancas', 8], ['geleia', 'geleias', 8],
    ['graveto', 'gravetos', 12]] };
const DEST = [['zulmira', 'Tia Zulmira, em Alvorada'], ['okiku', 'Dona Okiku, em Hanamori'], ['muru', 'Muru, em Folhalta'],
  ['asgerd', 'Asgerd, em Cristália'], ['dita', 'Dita, em Engrena'], ['samira', 'Samira, em Safira'], ['jonas', 'Jonas, em Zéfira']];
const PACOTE = ['uma caixa que ronca', 'três cartas e um queijo', 'um vaso embrulhado em ameaças', 'um relógio que anda para trás',
  'um cachecol de dois metros e meio', 'um pote com a etiqueta "NÃO"', 'sementes que cochicham', 'um retrato virado para a parede'];
const VIAJANTE = [['Seu Nicanor', 'm', 'mercador'], ['Dona Filó', 'f', 'aldeao'], ['Irmão Tito', 'm', 'monge'], ['Lavínia', 'f', 'nobre'],
  ['Professor Abel', 'm', 'sabio'], ['Marina', 'f', 'marinheiro']];
const LUGAR_EXP = { cripta: 'uma cripta esquecida', templo_musgo: 'um templo tomado pelo musgo', torre_mago: 'uma torre de mago',
  navio_caido: 'um navio caído do céu', castelo_ruinas: 'um castelo em ruínas', jardim_secreto: 'um jardim que não está nos mapas',
  circulo_runico: 'um círculo de runas', ninho_aranhas: 'um bosque enredado em teias', dragao_petrificado: 'um dragão de pedra',
  robo_adormecido: 'um gigante de latão adormecido', casa_bruxa: 'uma casa torta com luz acesa' };
const PARADA = { estalagem: 'uma estalagem', santuario: 'um santuário', moinho_solitario: 'um moinho', caravana: 'uma caravana',
  acampamento: 'um acampamento', torre_vigia: 'uma torre de vigia' };
const PEDIDO = {
  caca: ['Eles comeram o varal. O VARAL.', 'Passam de noite, fazem barulho e não pagam pedágio.',
    'O prefeito diz que é exagero. O prefeito não abre mais a janela.', 'Meu cachorro foi negociar com eles. Voltou do lado deles.'],
  coleta: ['É para um remédio. Ou para uma sopa. O remédio É a sopa.', 'Pago bem, pergunto pouco, espirro muito.',
    'Eu mesma iria, mas a última vez que me abaixei foi em outubro.', 'Encomenda de um cliente que sussurra. Não pergunte.'],
  entrega: ['Frágil. O pacote também.', 'Se balançar e fizer barulho, está certo. Se parar de fazer, corra.', 'O correio se recusa desde o incidente.',
    'Entregue em mãos. Mãos de gente, de preferência.'],
  explorar: ['O mapa tem um buraco bem aí. Não é metáfora, foi a traça.', 'Vá, olhe, volte e conte. A última parte é a que costumam esquecer.',
    'Meu avô dizia que havia algo ali. Meu avô dizia muita coisa.'],
  escolta: ['Não gosto de andar sozinh{o}. Nem acompanhad{o}. Mas acompanhad{o} é pior para os lobos.',
    'Eu ando devagar, falo muito e pago adiantado. Metade.', 'Preciso chegar inteir{o}. Ou quase.'],
};
const titulo = s => s[0].toUpperCase() + s.slice(1);
function fazContrato(k, q) {
  const r = rngOf(q.sem), de = l => l[Math.min(l.length - 1, r() * l.length | 0)], nv = q.nivel;
  let nome, passos, desc = de(PEDIDO[q.tipo]), f = .3, moedas = 30 + nv * 13;
  const ali_ = () => ({ x: q.x, y: q.y ?? H.yDe({ key: k + q.x, x: q.x, z: q.z, dim: 0 }) + 1, z: q.z, dim: 0, r: q.r || 12 });
  if (q.tipo === 'caca') {
    const b = de(CACA[q.reino]), forte = ['yeti', 'golem', 'automato', 'serpe'].includes(b), n = forte ? 2 + (r() * 2 | 0) : 4 + (r() * 4 | 0);
    nome = 'Caça: ' + NOME_BICHO[b]; passos = [mata(b, n, `Derrote ${n} ${NOME_BICHO[b]}`, ali_, { bicho: [b], r: 11, raio: 60 })];
    moedas *= forte ? 1.5 : 1.1;
  }
  else if (q.tipo === 'coleta') {
    const [i, n1, n] = de(COLETA[q.reino]); nome = 'Encomenda: ' + n1;
    passos = [junta(i, n, `Junte ${n} ${n1}`, null, { sai: () => H.cobra([[i, n]]) })]; f = .24;
  }
  else if (q.tipo === 'entrega') {
    const [quem, onde] = DEST[q.dest]; nome = 'Entrega para ' + onde.split(',')[0]; const o = de(PACOTE); desc = titulo(o) + '. ' + desc;
    passos = [fala(quem, 'entrega_guilda', `Entregue o pacote a ${onde}`, { tema: 'Tenho uma entrega para você.' })]; moedas *= 1.6; f = .34;
  }
  else if (q.tipo === 'explorar') {
    nome = 'Mapear: ' + LUGAR_EXP[q.obra].replace(/^uma? /, ''); passos = [ate(ali_, 16, 'Encontre ' + LUGAR_EXP[q.obra] + ' e volte com notícias')];
    moedas *= 1.2; f = .32;
  }
  else {
    const [n1, g, p] = de(VIAJANTE), a = g === 'f' ? 'a' : 'o'; nome = 'Escolta: ' + n1; desc = desc.replace(/\{o\}/g, a);
    passos = [ate(ali_, 14, `Leve ${n1} até ${PARADA[q.obra]}`, { escolta: { nome: n1, papel: p, reino: q.reino, genero: g },
      emboscada: { bicho: CACA[q.reino].slice(0, 2), n: 3 } })];
    moedas *= 1.7; f = .42;
  }
  const d = { nome, tipo: 'guilda', desc, nivel: nv, reino: q.reino, passos, entrega: true, contrato: q,
    premio: { xp: X(nv, f), moedas: Math.round(moedas / 5) * 5, itens: r() < .4 ? [[de(['pocao_vida', 'pocao_mana', 'pocao_forca', 'pocao_vento', 'ramen']),
    1]] : [], faz: G => { H.estadoSalvo.guilda++; } } };
  Reg.missao[k] = d; return d;
}
// As ofertas mudam a cada dia e a cada reino
let chaveOfertas = '';
function reinoAqui(G) {
  let b = 'solaria', bd = 1e9; const P = G.player;
  for (const r in REINOS) { const l = H.lugar(REINOS[r].capital), d = Math.hypot(l.x - P.x, l.z - P.z); if (d < bd) { bd = d; b = r; } } return b;
}
const registrado = G => G.modo === 'criativo' || !H.auto() || H.estado('p03_guilda') === 'feita';      // sem carimbo, sem contrato
function ofertas(G, forca) {
  if (G.dim !== 0 || !registrado(G)) return []; const r = reinoAqui(G), ch = r + ':' + G.dias + ':' + G.world.seed; if (ch !== chaveOfertas || forca) {
    chaveOfertas = ch; for (const k in Reg.missao) if (Reg.missao[k].contrato && H.estado(k) === 'nova') delete Reg.missao[k];
    const c = H.lugar(REINOS[r].capital), rng = rngOf(strSeed(ch)), nv = Math.max(1, G.player.nivel), T_ = ['caca', 'coleta', 'entrega', rng() < .5
      ? 'explorar' : 'escolta', rng() < .5 ? 'caca' : 'escolta', 'explorar'];
    const usadas = new Set();
    T_.forEach((tipo, i) => { const q = { tipo, sem: Math.floor(rng() * 1e9), reino: r, nivel: Math.max(1, nv + (rng() * 3 | 0) - 1) };
      if (tipo === 'caca') {
        for (let t = 0; t < 12; t++) {
          const a = rng() * 6.283, R = c.r + 40 + rng() * 110; q.x = Math.round(c.x + Math.cos(a) * R); q.z = Math.round(c.z + Math.sin(a) * R);
          const y = G.world.gen.altura(q.x, q.z); if (y > SEA + 1) { q.y = y + 1; break; }
        }
      }
      else if (tipo === 'entrega') { do q.dest = rng() * DEST.length | 0; while (Reg.npc[DEST[q.dest][0]].reino === r); }
      else if (tipo === 'explorar' || tipo === 'escolta') {
        const L = [];
        for (const k in tipo === 'explorar' ? LUGAR_EXP : PARADA) for (const o of obras[k] || []) {
          const d = Math.hypot(o.x - c.x, o.z - c.z);
          if (d > c.r + 30 && d < (tipo === 'explorar' ? 900 : 480) && !usadas.has(o.id)) L.push([d * (.6 + rng() * .8), o, k]);
        }
        if (!L.length) return; L.sort((a, b) => a[0] - b[0]); const [, o, k] = L[Math.min(L.length - 1, rng() * 3 | 0)]; usadas.add(o.id);
        Object.assign(q, { x: o.x, y: o.y + 1, z: o.z, obra: k, r: 14 });
      }
      const k = `g_${r}_${G.dias}_${i}`; if (H.estado(k) === 'nova' && !H.estadoSalvo.visto['q:' + k]) fazContrato(k, q); });
  }
  return Object.keys(Reg.missao).filter(k => Reg.missao[k].contrato && H.estado(k) === 'nova');
}
Bus.on('missao', (k, s) => {
  const d = Reg.missao[k]; if (!d || !d.contrato) return; const S = H.estadoSalvo; if (s === 'ativa') { S.contratos[k] = d.contrato; S.visto['q:' + k] = 1; }
});
const prontas = () => H.ativas().filter(k => H.estado(k) === 'pronta');
const quadro = {
  opcoes() {
    const L = []; if (prontas().length) L.push({ t: 'Vim receber um contrato.', vai: null, faz: () => H.depois(() => H.conversa(H.ultimo, pagamento())) });
    if (registrado(G_())) L.push({ t: 'Mostre os contratos.', vai: null, faz: () => H.depois(() => abreQuadro()) }); return L;
  },
};
function abreQuadro() { const G = G_(); ofertas(G); if (Reg.tela.quadro) G.abre('quadro'); else H.conversa(H.ultimo, mural()); }
function pagamento() {
  const L = prontas(), k = L[0], d = Reg.missao[k];
  const FR = ['Assinado, carimbado, tossido em cima. Está valendo.', 'Inteiro? Os dois? Que semana boa.',
    'Conferido. Se tiver sangue na ficha, é decorativo.', 'Mais um. Se continuar assim, vou ter que comprar tinta.'];
  return { inicio: 'a', nos: { a: { quem: '@', expr: 'riso', fala: `${FR[H.estadoSalvo.guilda % FR.length]} "${d.nome}": ${d.premio.moedas} áureos.`,
    faz: () => H.conclui(k), vai: L.length > 1 ? 'b' : null },
    b: { quem: '@', expr: 'feliz', fala: 'E ainda tem mais um na pilha. Volte ao balcão que eu acerto o outro.', vai: null } } };
}
// Mural em forma de conversa, para quando a tela do quadro não existir
function mural() {
  const G = G_(), L = ofertas(G), nos = { a: { quem: 'narrador', fala: L.length ? 'Papéis presos com faca, prego e um garfo. Qual deles?'
    : 'O quadro está vazio. Alguém rabiscou: "amanhã tem".', vai: null,
    opcoes: [...L.slice(0, 5).map((k, i) => ({ t: `${Reg.missao[k].nome} (nível ${Reg.missao[k].nivel}, ${Reg.missao[k].premio.moedas} áureos)`,
    vai: 'c' + i })), { t: 'Deixar para depois.', vai: null }] } };
  L.forEach((k, i) => {
    nos['c' + i] = { quem: 'narrador', fala: Reg.missao[k].desc + ' ' + Reg.missao[k].passos[0].t + '.', vai: null,
      opcoes: [{ t: 'Arrancar o papel e aceitar.', vai: null, faz: () => H.aceita(k) }, { t: 'Voltar.', vai: 'a' }] };
  });
  return { inicio: 'a', nos };
}
H.kitMissao = { fala, vai, ate, mata, junta, usa, povo, reino, amigo, segredo, em, marca, perto, achado, CACA, COLETA, NOME_BICHO, X };       // usado por js/mais/missoes.js
Object.assign(H, { fazContrato, quadro, ofertas, obrasAchadas: () => obras, achado, abreQuadro, mural });
// O papel na parede também só vale para gente registrada (antes de telas.js abrir o quadro)
Reg.sistema.push({ nome: 'guilda-porta', ordem: 2, usaBloco(G, u) {
  if (u !== 'quadro' || registrado(G)) return false; G.aviso('Só para gente registrada. Fale com Brites, no balcão.'); return true;
} });
Reg.sistema.push({ nome: 'guilda', ordem: 53, inicia(G) {
  G0 = G; Bus.on('mundo', () => recomeca(G)); Bus.on('dimensao', () => recomeca(G));
}, novo(G) { G0 = G; chaveOfertas = ''; }, atualiza(G) { if (G.ready && G.state === 'jogo') varre(G); }, devagar(G) {
  if (G.state === 'jogo' && G.ready && varrido > 60) ofertas(G); }, usaBloco(G, u) { if (u === 'quadro' && !Reg.tela.quadro) { H.conversa(null, mural());
  return true; } return false; } });
})();
