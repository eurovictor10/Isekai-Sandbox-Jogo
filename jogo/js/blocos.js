// Isekai Sandbox — blocos. IDs 1..255 cabem em um byte; itens ficam em itens.js com ID >= 256.
// A textura de cada bloco é um NOME; textures são pintadas em texturas.js com o mesmo nome.
'use strict';
const CH = 256, SEA = 64;                 // altura do mundo e nível do mar
const K = { NONE: 0, CUBE: 1, CROSS: 2, WATER: 3, SLAB: 4, LAMP: 5, POT: 6, FLAT: 7, CACTUS: 8, SLOPE: 9, STAIR: 10, FENCE: 11, POLE: 12, TORCH: 13,
  CHEST: 14, BANNER: 15, LADDER: 16, CLUSTER: 17, HANG: 18, BED: 19, PANE: 20, PIPE: 21 };
// Direção de rampas e escadas: o lado ALTO fica em 0:+x  1:-x  2:+z  3:-z
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const TEX = [], T = {};                   // nome da textura → camada (0..255), na ordem de primeiro uso
const camada = n => { if (T[n] === undefined) { T[n] = TEX.length; TEX.push(n); } return T[n]; };
camada('branco'); camada('rachadura');

const BLOCKS = [], ID = {};
// tex: 'nome' (tudo) | [topo, base, lado]. Campos: ver docs/CONTRATO.md
function def(id, key, name, o) {
  if (BLOCKS[id]) throw new Error('bloco repetido ' + id + ' ' + key);
  const b = Object.assign({ id, key, name, kind: K.CUBE, solid: true, opaque: true, att: 15, light: [0, 0, 0], hard: 1, tool: null, tier: 0, drop: undefined, snd: 'terra',
    tint: 0, sway: 0, cut: false, h: 1, col: [150, 120, 100], dir: 0, fofo: 0 }, o);
  let t = b.tex ?? key; if (!Array.isArray(t)) t = [t, t, t]; b.texn = t; b.tex = t.map(camada);
  if (!b.opaque && (!o || o.att === undefined)) b.att = 0;
  if (b.drop === undefined) b.drop = key;       // chave do que cai; '' = nada
  BLOCKS[id] = b; ID[key] = id; return b;
}
const planta = { kind: K.CROSS, solid: false, opaque: false, hard: 0, snd: 'folha', cut: true, sway: 2, planta: 1 };
const copa = { opaque: false, att: 1, hard: .25, snd: 'folha', cut: true, sway: 1, drop: '', fofo: 1 };
const chao = { kind: K.FLAT, solid: false, opaque: false, hard: 0, snd: 'folha', cut: true, h: .06 };
const pedra = { hard: 1.6, tool: 'pic', tier: 1, snd: 'pedra' }, obra = { hard: 1.4, tool: 'pic', snd: 'pedra', build: 1 }, mad = { hard: 1, tool: 'mac', snd: 'madeira', build: 1 };
const metal = { hard: 1.8, tool: 'pic', tier: 1, snd: 'metal', build: 1 }, pano = { hard: .4, snd: 'pano', build: 1 }, moveis = { opaque: false, hard: .8, snd: 'madeira', build: 1 };

// ---- naturais ----
def(1, 'rocha', 'Rocha', { ...pedra, col: [142, 148, 168] });
def(2, 'terra', 'Terra', { hard: .5, col: [136, 92, 66] });
def(3, 'capim', 'Relva', { tex: ['capim_topo', 'terra', 'capim_lado'], hard: .55, tint: 1, drop: 'terra', snd: 'folha', col: [116, 190, 84] });
def(4, 'areia', 'Areia', { hard: .45, snd: 'areia', col: [250, 226, 172] });
def(5, 'arenito_a', 'Arenito cobre', { ...pedra, hard: 1.2, col: [222, 128, 82] });
def(6, 'arenito_b', 'Arenito rubro', { ...pedra, hard: 1.2, col: [186, 86, 70] });
def(7, 'arenito_c', 'Arenito claro', { ...pedra, hard: 1.2, col: [244, 190, 138] });
def(8, 'agua', 'Água', { kind: K.WATER, solid: false, opaque: false, att: 2, hard: 0, drop: '', snd: 'agua', col: [56, 168, 214] });
def(9, 'lava', 'Lava', { kind: K.WATER, solid: false, opaque: false, att: 2, hard: 0, drop: '', snd: 'agua', light: [15, 7, 2], col: [255, 130, 40] });
def(10, 'neve', 'Neve', { hard: .35, snd: 'neve', col: [240, 248, 255] });
def(11, 'gelo', 'Gelo', { opaque: false, att: 1, hard: .5, snd: 'vidro', gelo: 1, col: [170, 224, 250] });
def(12, 'gelo_azul', 'Gelo eterno', { hard: 1.4, tool: 'pic', snd: 'vidro', gelo: 1, col: [110, 184, 240] });
def(13, 'capim_neve', 'Relva nevada', { tex: ['neve', 'terra', 'capim_neve_lado'], hard: .5, drop: 'terra', snd: 'neve', col: [236, 246, 255] });
def(14, 'basalto', 'Basalto', { ...pedra, hard: 2, col: [74, 72, 92] });
def(15, 'cinza', 'Cinza vulcânica', { hard: .4, snd: 'areia', col: [98, 92, 104] });
def(16, 'obsidiana', 'Obsidiana', { ...pedra, hard: 6, tier: 3, snd: 'vidro', col: [40, 30, 62] });
def(17, 'cascalho', 'Cascalho', { hard: .5, snd: 'areia', col: [156, 152, 162] });
def(18, 'argila', 'Argila', { hard: .5, col: [176, 168, 186] });
def(19, 'musgo', 'Musgo', { tint: 1, hard: .4, snd: 'folha', col: [92, 160, 84] });
def(20, 'rocha_musgo', 'Rocha musgosa', { ...pedra, col: [120, 150, 128] });
def(21, 'terra_umbral', 'Terra umbral', { hard: .5, col: [66, 50, 82] });
def(22, 'capim_umbral', 'Relva umbral', { tex: ['capim_umbral_topo', 'terra_umbral', 'capim_umbral_lado'], hard: .55, drop: 'terra_umbral', snd: 'folha', col: [116, 72, 158] });
def(23, 'capim_astral', 'Relva astral', { tex: ['capim_astral_topo', 'pedra_astral', 'capim_astral_lado'], hard: .55, drop: 'pedra_astral', snd: 'folha', col: [146, 214, 226] });
def(24, 'pedra_astral', 'Pedra astral', { ...pedra, col: [186, 176, 226] });
def(25, 'alicerce', 'Alicerce do mundo', { hard: Infinity, snd: 'pedra', drop: '', col: [38, 34, 52] });
def(26, 'nuvem', 'Nuvem firme', { opaque: false, att: 1, hard: .2, snd: 'neve', macio: 1, col: [250, 250, 255] });
def(27, 'marmore', 'Mármore', { ...pedra, build: 1, col: [240, 238, 244] });
def(28, 'rocha_rubra', 'Rocha rubra', { ...pedra, hard: 1.1, col: [130, 44, 52] });
def(29, 'capim_rubro', 'Tapete rubro', { tex: ['capim_rubro_topo', 'rocha_rubra', 'capim_rubro_lado'], hard: .8, drop: 'rocha_rubra', snd: 'folha', col: [204, 44, 66] });
def(30, 'osso', 'Osso ancestral', { ...pedra, hard: 1.2, col: [232, 222, 200] });
def(31, 'lama', 'Lama', { hard: .5, col: [92, 78, 72] });
// ---- troncos ----
def(32, 'carvalho', 'Tronco de carvalho', { ...mad, tex: ['carvalho_topo', 'carvalho_topo', 'carvalho'], tronco: 1, col: [122, 86, 62] });
def(33, 'cerejeira', 'Tronco de cerejeira', { ...mad, tex: ['cerejeira_topo', 'cerejeira_topo', 'cerejeira'], tronco: 1, col: [110, 74, 78] });
def(34, 'pinheiro', 'Tronco de pinheiro', { ...mad, tex: ['pinheiro_topo', 'pinheiro_topo', 'pinheiro'], tronco: 1, col: [92, 68, 60] });
def(35, 'betula', 'Tronco de bétula', { ...mad, tex: ['betula_topo', 'betula_topo', 'betula'], tronco: 1, col: [232, 228, 222] });
def(36, 'arvore_lume', 'Tronco de árvore-lume', { ...mad, tex: ['lume_topo', 'lume_topo', 'arvore_lume'], tronco: 1, light: [1, 4, 5], col: [72, 104, 120] });
def(37, 'palmeira', 'Tronco de palmeira', { ...mad, tex: ['palmeira_topo', 'palmeira_topo', 'palmeira'], tronco: 1, col: [190, 152, 112] });
def(38, 'tronco_umbral', 'Tronco umbral', { ...mad, tex: ['umbral_topo', 'umbral_topo', 'tronco_umbral'], tronco: 1, col: [58, 44, 72] });
def(39, 'talo_rubro', 'Talo de fungo rubro', { ...mad, tex: ['talo_topo', 'talo_topo', 'talo_rubro'], tronco: 1, col: [226, 178, 168] });
def(40, 'bambu', 'Bambu', { kind: K.POLE, opaque: false, hard: .4, snd: 'madeira', tex: ['bambu_topo', 'bambu_topo', 'bambu'], col: [150, 200, 92] });
// ---- copas ----
def(41, 'folha', 'Folhagem', { ...copa, tint: 1, col: [92, 168, 72] });
def(42, 'folha_cerejeira', 'Flor de cerejeira', { ...copa, drop: 'folha_cerejeira', col: [255, 178, 208] });
def(43, 'folha_rubra', 'Bordo rubro', { ...copa, drop: 'folha_rubra', col: [226, 72, 56] });
def(44, 'folha_dourada', 'Bordo dourado', { ...copa, drop: 'folha_dourada', col: [250, 170, 52] });
def(45, 'folha_pinho', 'Ramos de pinho', { ...copa, col: [44, 108, 98] });
def(46, 'folha_neve', 'Ramos nevados', { ...copa, col: [206, 230, 240] });
def(47, 'folha_lume', 'Folha-lume', { ...copa, light: [1, 7, 7], drop: 'folha_lume', col: [84, 228, 206] });
def(48, 'folha_palmeira', 'Folha de palmeira', { ...copa, tint: 1, col: [116, 190, 84] });
def(49, 'folha_umbral', 'Folha umbral', { ...copa, col: [120, 64, 170] });
def(50, 'folha_astral', 'Folha astral', { ...copa, light: [5, 4, 8], col: [196, 170, 255] });
def(51, 'chapeu_rubro', 'Chapéu rubro', { hard: .5, snd: 'folha', col: [222, 48, 60] });
def(52, 'chapeu_lume', 'Chapéu-lume', { hard: .5, snd: 'folha', light: [2, 8, 12], col: [70, 180, 250] });
def(53, 'folha_betula', 'Folha de bétula', { ...copa, col: [196, 220, 96] });
// ---- plantas ----
def(54, 'relva_alta', 'Relva alta', { ...planta, tint: 1, drop: '', col: [116, 190, 84] });
def(55, 'samambaia', 'Samambaia', { ...planta, tint: 1, drop: '', col: [80, 160, 80] });
def(56, 'flor_azul', 'Campânula azul', { ...planta, erva: 1, col: [86, 130, 255] });
def(57, 'flor_amarela', 'Girassolino', { ...planta, erva: 1, col: [255, 214, 60] });
def(58, 'flor_vermelha', 'Papoula', { ...planta, erva: 1, col: [240, 60, 70] });
def(59, 'flor_branca', 'Margarida', { ...planta, erva: 1, col: [255, 255, 250] });
def(60, 'lavanda', 'Lavanda', { ...planta, erva: 1, col: [170, 130, 240] });
def(61, 'lirio_lua', 'Lírio-da-lua', { ...planta, erva: 1, light: [5, 7, 10], col: [190, 220, 255] });
def(62, 'cogumelo', 'Cogumelo vermelho', { ...planta, erva: 1, sway: 0, col: [226, 70, 60] });
def(63, 'cogumelo_lume', 'Cogumelo-lume', { ...planta, erva: 1, sway: 0, light: [2, 9, 8], col: [90, 240, 220] });
def(64, 'junco', 'Junco', { ...planta, drop: '', col: [150, 180, 90] });
def(65, 'arbusto_seco', 'Arbusto seco', { ...planta, drop: 'graveto', col: [180, 140, 90] });
def(66, 'broto_umbral', 'Broto umbral', { ...planta, light: [6, 2, 8], col: [170, 70, 230] });
def(67, 'coral_rosa', 'Coral rosa', { ...planta, solid: false, agua: 1, light: [3, 1, 2], col: [255, 120, 170] });
def(68, 'coral_azul', 'Coral azul', { ...planta, agua: 1, light: [1, 2, 4], col: [90, 150, 255] });
def(69, 'alga', 'Alga', { ...planta, agua: 1, drop: '', col: [60, 160, 110] });
def(70, 'trigo', 'Trigo', { ...planta, drop: 'trigo_item', col: [250, 206, 96] });
def(71, 'cacto', 'Cacto', { tex: ['cacto_topo', 'cacto_topo', 'cacto'], kind: K.CACTUS, opaque: false, hard: .5, snd: 'folha', col: [92, 166, 96] });
def(72, 'ninfeia', 'Ninfeia', { ...chao, hard: .1, col: [90, 180, 100] });
def(73, 'petalas', 'Pétalas de cerejeira', { ...chao, col: [255, 186, 212] });
def(74, 'folhas_caidas', 'Folhas caídas', { ...chao, col: [240, 136, 50] });
def(75, 'flor_rubra', 'Lírio-aranha', { ...planta, erva: 1, col: [240, 40, 60] });
// ---- veios e cristais ----
const veio = (id, key, name, tier, drop, col, light, hard) => def(id, key, name, { ...pedra, tier, drop, col, light: light || [0, 0, 0], hard: hard || 1.9 });
veio(76, 'veio_carvao', 'Veio de carvão', 1, 'carvao', [70, 70, 84]);
veio(77, 'veio_cobre', 'Veio de cobre', 1, 'cobre_bruto', [222, 132, 92]);
veio(78, 'veio_ferro', 'Veio de ferro', 2, 'ferro_bruto', [206, 170, 160]);
veio(79, 'veio_prata', 'Veio de prata', 2, 'prata_bruta', [214, 224, 240]);
veio(80, 'veio_ouro', 'Veio de ouro', 3, 'ouro_bruto', [250, 206, 90]);
veio(81, 'veio_mitril', 'Veio de mitril', 3, 'mitril_bruto', [120, 220, 240], [1, 4, 5], 2.6);
veio(82, 'veio_eter', 'Veio de éter', 3, 'eter', [190, 130, 255], [6, 3, 9], 2.6);
veio(83, 'veio_rubi', 'Veio de rubi-ígneo', 3, 'rubi', [255, 80, 80], [8, 2, 1], 2.6);
const crist = { hard: 1.2, tool: 'pic', snd: 'vidro', build: 1 }, ponta = { kind: K.CLUSTER, solid: false, opaque: false, hard: .4, snd: 'vidro' };
def(84, 'cristal_azul', 'Cristal azul', { ...crist, light: [3, 8, 13], col: [96, 180, 255] });
def(85, 'cristal_rosa', 'Cristal rosa', { ...crist, light: [13, 6, 10], col: [255, 150, 210] });
def(86, 'cristal_verde', 'Cristal verde', { ...crist, light: [4, 12, 7], col: [120, 240, 170] });
def(87, 'cristal_roxo', 'Cristal roxo', { ...crist, light: [9, 4, 13], col: [176, 110, 255] });
def(88, 'ponta_azul', 'Pontas de cristal azul', { ...ponta, tex: 'cristal_azul', light: [2, 7, 11], col: [96, 180, 255] });
def(89, 'ponta_rosa', 'Pontas de cristal rosa', { ...ponta, tex: 'cristal_rosa', light: [11, 5, 8], col: [255, 150, 210] });
def(90, 'ponta_roxa', 'Pontas de cristal roxo', { ...ponta, tex: 'cristal_roxo', light: [8, 3, 11], col: [176, 110, 255] });
// ---- construção ----
def(91, 'tabua', 'Tábua de carvalho', { ...mad, col: [206, 152, 102] });
def(92, 'tabua_cerejeira', 'Tábua de cerejeira', { ...mad, col: [226, 152, 142] });
def(93, 'tabua_escura', 'Tábua escura', { ...mad, col: [104, 72, 62] });
def(94, 'tabua_clara', 'Tábua clara', { ...mad, col: [240, 216, 172] });
def(95, 'pedra_lisa', 'Pedra lisa', { ...obra, col: [176, 180, 196] });
def(96, 'cantaria', 'Cantaria', { ...obra, col: [152, 158, 178] });
def(97, 'cantaria_musgo', 'Cantaria musgosa', { ...obra, col: [130, 156, 140] });
def(98, 'cantaria_rachada', 'Cantaria rachada', { ...obra, col: [146, 150, 168] });
def(99, 'tijolo', 'Tijolo', { ...obra, col: [204, 104, 82] });
def(100, 'tijolo_branco', 'Alvenaria real', { ...obra, col: [240, 240, 248] });
def(101, 'marmore_polido', 'Mármore polido', { ...obra, col: [250, 248, 252] });
def(102, 'coluna', 'Coluna de mármore', { ...obra, tex: ['coluna_topo', 'coluna_topo', 'coluna'], col: [246, 242, 246] });
def(103, 'reboco', 'Reboco', { ...obra, col: [250, 238, 214] });
def(104, 'enxaimel', 'Enxaimel', { ...obra, col: [240, 220, 186] });
def(105, 'arenito_liso', 'Arenito liso', { ...obra, col: [250, 214, 160] });
def(106, 'arenito_entalhado', 'Arenito entalhado', { ...obra, tex: ['arenito_liso', 'arenito_liso', 'arenito_entalhado'], col: [240, 200, 140] });
def(107, 'azulejo_safira', 'Azulejo safira', { ...obra, snd: 'vidro', col: [40, 150, 200] });
def(108, 'tijolo_gelo', 'Tijolo de gelo', { ...obra, snd: 'vidro', col: [180, 224, 250] });
def(109, 'tijolo_umbral', 'Tijolo umbral', { ...obra, col: [80, 66, 108] });
def(110, 'tijolo_rubro', 'Tijolo rubro', { ...obra, col: [130, 38, 48] });
def(111, 'tijolo_astral', 'Tijolo astral', { ...obra, col: [206, 198, 246] });
def(112, 'calcamento', 'Calçamento', { ...obra, col: [178, 176, 188] });
def(113, 'piso_xadrez', 'Piso xadrez', { ...obra, col: [190, 190, 210] });
def(114, 'tatame', 'Tatame', { ...pano, col: [206, 212, 142] });
def(115, 'caminho', 'Caminho de terra', { hard: .5, drop: 'terra', col: [200, 164, 118] });
// ---- metais e vapor ----
def(116, 'latao', 'Chapa de latão', { ...metal, col: [226, 178, 88] });
def(117, 'latao_rebite', 'Latão rebitado', { ...metal, col: [206, 154, 74] });
def(118, 'cobre', 'Chapa de cobre', { ...metal, col: [226, 130, 90] });
def(119, 'cobre_velho', 'Cobre esverdeado', { ...metal, col: [104, 190, 168] });
def(120, 'ferro_placa', 'Placa de ferro', { ...metal, col: [130, 138, 156] });
def(121, 'engrenagem', 'Engrenagens', { ...metal, col: [190, 140, 70] });
def(122, 'cano', 'Cano de vapor', { ...metal, kind: K.PIPE, opaque: false, tex: 'cobre', col: [220, 130, 90] });
def(123, 'caldeira', 'Caldeira', { ...metal, tex: ['latao_rebite', 'latao_rebite', 'caldeira'], light: [12, 6, 2], col: [200, 120, 60] });
def(124, 'grade', 'Grade de metal', { ...metal, opaque: false, cut: true, col: [120, 120, 130] });
def(125, 'manometro', 'Painel de manômetros', { ...metal, tex: ['latao', 'latao', 'manometro'], col: [214, 170, 90] });
// ---- cidade moderna (dimensão Eco) ----
def(126, 'concreto', 'Concreto', { ...obra, col: [168, 172, 184] });
def(127, 'asfalto', 'Asfalto', { ...obra, col: [58, 60, 74] });
def(128, 'asfalto_faixa', 'Faixa de pedestre', { ...obra, tex: ['asfalto_faixa', 'asfalto', 'asfalto'], col: [140, 142, 152] });
def(129, 'janela_acesa', 'Janela acesa', { ...obra, snd: 'vidro', light: [8, 7, 4], col: [255, 226, 160] });
def(130, 'janela_escura', 'Janela escura', { ...obra, snd: 'vidro', col: [50, 60, 90] });
def(131, 'neon_rosa', 'Neon rosa', { ...obra, snd: 'vidro', light: [15, 4, 11], col: [255, 80, 200] });
def(132, 'neon_ciano', 'Neon ciano', { ...obra, snd: 'vidro', light: [3, 13, 15], col: [80, 240, 255] });
def(133, 'letreiro_a', 'Letreiro rosa', { ...obra, light: [11, 4, 9], col: [255, 110, 190] });
def(134, 'letreiro_b', 'Letreiro azul', { ...obra, light: [4, 8, 13], col: [110, 170, 255] });
def(135, 'maquina', 'Máquina de bebidas', { ...metal, tex: ['ferro_placa', 'ferro_placa', 'maquina'], light: [7, 9, 11], col: [230, 70, 80] });
def(136, 'azulejo_metro', 'Azulejo de estação', { ...obra, snd: 'vidro', col: [220, 236, 236] });
// ---- tecidos ----
def(137, 'pano_vermelho', 'Tecido vermelho', { ...pano, col: [214, 50, 62] });
def(138, 'pano_azul', 'Tecido azul', { ...pano, col: [48, 96, 206] });
def(139, 'pano_dourado', 'Tecido dourado', { ...pano, col: [246, 196, 80] });
def(140, 'pano_branco', 'Tecido branco', { ...pano, col: [248, 246, 248] });
def(141, 'pano_roxo', 'Tecido roxo', { ...pano, col: [122, 70, 190] });
def(142, 'pano_verde', 'Tecido verde', { ...pano, col: [52, 150, 96] });
def(143, 'tapete', 'Tapete real', { ...chao, ...pano, kind: K.FLAT, solid: false, opaque: false, cut: false, col: [196, 40, 56] });
// ---- vidros ----
def(144, 'vidro', 'Vidro', { opaque: false, cut: true, hard: .4, snd: 'vidro', build: 1, col: [210, 236, 250] });
def(145, 'vitral', 'Vitral', { opaque: false, cut: true, hard: .4, snd: 'vidro', build: 1, light: [3, 3, 4], col: [160, 120, 220] });
def(146, 'shoji', 'Shoji', { ...mad, hard: .5, light: [4, 4, 3], col: [252, 244, 224] });
def(147, 'janela', 'Janela de madeira', { ...mad, hard: .6, light: [7, 6, 3], col: [255, 222, 150] });
// ---- luzes ----
const luz = { solid: false, opaque: false, hard: .15, snd: 'vidro', build: 1 };
def(148, 'lampiao', 'Lampião', { ...luz, tex: ['latao', 'latao', 'lamp_vidro'], kind: K.LAMP, light: [15, 11, 6], col: [255, 206, 110] });
def(149, 'lanterna_papel', 'Lanterna de papel', { ...luz, tex: ['tabua_escura', 'tabua_escura', 'lanterna_papel'], kind: K.HANG, light: [15, 8, 4], col: [255, 120, 80] });
def(150, 'lanterna_azul', 'Lanterna espiritual', { ...luz, tex: ['ferro_placa', 'ferro_placa', 'lanterna_azul'], kind: K.HANG, light: [4, 11, 15], col: [110, 210, 255] });
def(151, 'tocha', 'Tocha', { ...luz, tex: ['chama', 'tabua_escura', 'tabua_escura'], kind: K.TORCH, light: [15, 10, 4], snd: 'madeira', col: [255, 180, 80] });
def(152, 'luz_cristal', 'Luz de cristal', { hard: .5, light: [11, 13, 15], snd: 'vidro', build: 1, col: [220, 240, 255] });
def(153, 'poste_luz', 'Lampião de rua', { hard: .5, light: [15, 13, 9], snd: 'vidro', build: 1, tex: ['ferro_placa', 'ferro_placa', 'lamp_vidro'], col: [255, 236, 190] });
def(154, 'braseiro', 'Braseiro', { ...metal, kind: K.POT, opaque: false, tex: ['chama', 'ferro_placa', 'ferro_placa'], light: [15, 9, 3], col: [255, 150, 60] });
// ---- móveis e máquinas de uso ----
def(155, 'bancada', 'Bancada', { ...mad, tex: ['bancada_topo', 'tabua', 'bancada_lado'], uso: 'bancada', col: [206, 146, 90] });
def(156, 'forno', 'Fornalha', { ...obra, tex: ['cantaria', 'cantaria', 'forno_frente'], uso: 'forno', light: [10, 5, 2], col: [170, 130, 120] });
def(157, 'bigorna', 'Bigorna', { ...metal, kind: K.SLAB, h: .5, opaque: false, tex: 'ferro_placa', uso: 'bigorna', col: [90, 94, 110] });
def(158, 'caldeirao', 'Caldeirão de alquimia', { ...metal, kind: K.POT, opaque: false, tex: ['pocao', 'ferro_placa', 'ferro_placa'], uso: 'caldeirao', light: [3, 9, 6], col: [80, 200, 150] });
def(159, 'mesa_runas', 'Mesa de runas', { ...obra, tex: ['mesa_runas_topo', 'tijolo_umbral', 'mesa_runas_lado'], uso: 'runas', light: [6, 4, 11], col: [130, 100, 220] });
def(160, 'bau', 'Baú', { ...moveis, kind: K.CHEST, tex: ['bau_topo', 'bau_topo', 'bau_lado'], uso: 'bau', tool: 'mac', col: [200, 130, 60] });
def(161, 'estante', 'Estante de livros', { ...mad, tex: ['tabua', 'tabua', 'estante'], col: [170, 110, 80] });
def(162, 'barril', 'Barril', { ...mad, tex: ['barril_topo', 'barril_topo', 'barril'], col: [176, 120, 74] });
def(163, 'caixote', 'Caixote', { ...mad, col: [210, 164, 106] });
def(164, 'cama', 'Cama', { ...moveis, kind: K.BED, tex: ['cama_topo', 'tabua', 'cama_lado'], h: .5, uso: 'cama', snd: 'pano', col: [220, 80, 90] });
def(165, 'cerca', 'Cerca', { ...mad, kind: K.FENCE, opaque: false, tex: 'tabua', col: [200, 150, 100] });
def(166, 'grade_ferro', 'Grade de ferro', { ...metal, kind: K.FENCE, opaque: false, tex: 'ferro_placa', fino: 1, col: [90, 96, 114] });
const portal = { opaque: false, solid: false, hard: Infinity, snd: 'vidro', drop: '', kind: K.PANE, cut: true };
def(167, 'portal_veu', 'Portal do Véu', { ...portal, light: [6, 11, 15], col: [130, 210, 255] });
def(168, 'portal_rubro', 'Portal rubro', { ...portal, light: [15, 5, 4], col: [255, 80, 70] });
def(169, 'portal_neon', 'Portal de estática', { ...portal, light: [13, 5, 14], col: [240, 100, 255] });
def(170, 'pedra_viagem', 'Pedra de viagem', { ...obra, hard: Infinity, drop: '', tex: ['cristal_azul', 'cantaria', 'pedra_viagem'], uso: 'viagem', light: [4, 9, 14], col: [120, 190, 255] });
def(171, 'selo', 'Pedra do selo', { ...obra, hard: Infinity, drop: '', tex: ['selo_topo', 'marmore', 'selo_lado'], uso: 'selo', light: [12, 10, 5], col: [255, 226, 140] });
def(172, 'quadro_missoes', 'Quadro da guilda', { ...mad, tex: ['tabua', 'tabua', 'quadro_missoes'], uso: 'quadro', col: [230, 200, 150] });
def(173, 'altar', 'Altar rúnico', { ...obra, kind: K.SLAB, h: .5, opaque: false, tex: ['mesa_runas_topo', 'marmore', 'selo_lado'], uso: 'altar', light: [7, 6, 12], col: [180, 160, 240] });
def(174, 'feno', 'Fardo de feno', { hard: .5, snd: 'folha', build: 1, tex: ['feno_topo', 'feno_topo', 'feno'], col: [240, 200, 100] });
def(175, 'lanterna_abobora', 'Abóbora-lanterna', { hard: .5, snd: 'madeira', build: 1, tex: ['abobora_topo', 'abobora_topo', 'lanterna_abobora'], light: [13, 8, 2], col: [246, 140, 40] });
def(176, 'vaso', 'Vaso', { ...moveis, kind: K.POT, tex: ['vaso_topo', 'vaso', 'vaso'], hard: .2, snd: 'vidro', drop: '', quebra: 'vaso', col: [90, 140, 210] });
def(177, 'corrente', 'Corrente', { ...metal, kind: K.POLE, opaque: false, solid: false, tex: 'ferro_placa', fino: 1, col: [120, 126, 144] });
const est = (id, k, name, col) => def(id, 'estandarte_' + k, name, { kind: K.BANNER, solid: false, opaque: false, hard: .2, snd: 'pano', build: 1, cut: true, sway: 0, col });
est(178, 'solaria', 'Estandarte de Solária', [48, 96, 206]); est(179, 'sylva', 'Estandarte de Sylvaren', [52, 150, 96]); est(180, 'forja', 'Estandarte de Brasaforja', [200, 120, 50]);
est(181, 'nivea', 'Estandarte de Nívea', [150, 210, 250]); est(182, 'miragem', 'Estandarte de Miragem', [250, 190, 70]); est(183, 'hana', 'Estandarte de Hanamori', [214, 50, 62]);
// ---- telhados: rampas (4 direções) + cumeeira cheia. Chave da rampa: telha_X_0..3 ----
const TELHAS = ['azul', 'vermelha', 'preta', 'verde', 'cobre', 'neve', 'palha'], tcol = [[64, 116, 214], [214, 88, 70], [66, 70, 92], [70, 156, 120], [110, 196, 172], [232, 242, 252], [226, 184, 104]];
TELHAS.forEach((k, i) => { const n = ['azul', 'vermelha', 'preta', 'verde', 'de cobre', 'nevada', 'de palha'][i], o = { ...obra, hard: .8, tex: 'telha_' + k, col: tcol[i], snd: k === 'palha' ? 'folha' : 'pedra' };
  for (let d = 0; d < 4; d++) def(184 + i * 4 + d, `telha_${k}_${d}`, 'Telhado ' + n, { ...o, kind: K.SLOPE, opaque: false, dir: d, drop: `telha_${k}_0` });
  def(212 + i, 'telha_' + k, 'Cumeeira ' + n, o); });
// ---- escadas: escada_X_0..3 ----
[['pedra', 'cantaria', 'Escada de cantaria', obra, [152, 158, 178]], ['madeira', 'tabua', 'Escada de madeira', mad, [206, 152, 102]], ['branca', 'marmore_polido', 'Escada de mármore', obra, [250, 248, 252]]].forEach(([k, t, n, o, col], i) => {
  for (let d = 0; d < 4; d++) def(219 + i * 4 + d, `escada_${k}_${d}`, n, { ...o, tex: t, kind: K.STAIR, opaque: false, dir: d, col, drop: `escada_${k}_0` }); });
[['pedra', 'cantaria', 'Laje de cantaria', obra, [152, 158, 178]], ['madeira', 'tabua', 'Laje de madeira', mad, [206, 152, 102]], ['branca', 'marmore_polido', 'Laje de mármore', obra, [250, 248, 252]], ['escura', 'tabua_escura', 'Laje escura', mad, [104, 72, 62]]].forEach(([k, t, n, o, col], i) =>
  def(231 + i, 'laje_' + k, n, { ...o, tex: t, kind: K.SLAB, h: .5, opaque: false, col }));
def(235, 'escada_mao', 'Escada de mão', { ...mad, kind: K.LADDER, solid: false, opaque: false, cut: true, hard: .4, col: [200, 150, 100] });
def(236, 'noren', 'Cortina noren', { kind: K.BANNER, solid: false, opaque: false, cut: true, hard: .2, snd: 'pano', build: 1, col: [40, 60, 130] });
def(237, 'espinhos', 'Espinhos', { ...planta, sway: 0, hard: .8, dano: 2, col: [90, 60, 80] });
def(238, 'ovo_dragao', 'Ovo de dragão', { ...moveis, kind: K.POT, tex: ['ovo_dragao', 'ovo_dragao', 'ovo_dragao'], light: [8, 3, 2], uso: 'ovo', hard: 3, snd: 'pedra', col: [220, 70, 80] });
def(239, 'teia', 'Teia', { ...planta, sway: 0, hard: .6, lento: 1, col: [230, 232, 244] });
def(240, 'runa', 'Pedra rúnica', { ...obra, light: [3, 8, 12], tex: ['cantaria', 'cantaria', 'runa'], col: [120, 190, 240] });
def(241, 'runa_rubra', 'Pedra rúnica rubra', { ...obra, light: [12, 3, 2], tex: ['tijolo_rubro', 'tijolo_rubro', 'runa_rubra'], col: [230, 70, 60] });
def(242, 'pedra_ceu', 'Pedra celeste', { ...pedra, col: [206, 214, 236] });
def(243, 'capim_ceu', 'Relva celeste', { tex: ['capim_ceu_topo', 'pedra_ceu', 'capim_ceu_lado'], hard: .55, drop: 'pedra_ceu', snd: 'folha', col: [130, 224, 160] });
def(244, 'laca', 'Madeira laqueada', { ...mad, col: [222, 56, 44] });
def(245, 'friso_dourado', 'Friso dourado', { ...metal, col: [255, 210, 100] });
def(246, 'bloco_ouro', 'Bloco de ouro', { ...metal, col: [255, 214, 84] });
def(247, 'bloco_mitril', 'Bloco de mitril', { ...metal, tier: 3, light: [1, 3, 4], col: [150, 230, 246] });
def(248, 'estatua', 'Pedra esculpida', { ...obra, col: [206, 206, 220] });
def(249, 'helice', 'Pá de moinho', { ...pano, opaque: false, cut: true, col: [250, 240, 220] });
def(250, 'motor_eter', 'Motor de éter', { ...metal, tex: ['latao', 'latao', 'motor_eter'], light: [4, 9, 12], col: [120, 210, 230] });

// ---- tabelas rápidas ----
const N_ID = 256, tab8 = () => new Uint8Array(N_ID);
const OPQ = tab8(), ATT = tab8(), KIND = tab8(), SOLID = tab8(), CUT = tab8(), AOC = tab8(), LIQ = tab8(), FOFO = tab8(), LUM = new Uint16Array(N_ID), HGT = new Float32Array(N_ID);
const CAIXAS = [];                        // colisão: null = cubo inteiro; senão lista de [x0,y0,z0,x1,y1,z1] em blocos
const GIRA = [new Uint8Array(N_ID), new Uint8Array(N_ID), new Uint8Array(N_ID), new Uint8Array(N_ID)]; // GIRA[r][id] = id girado r × 90°
const GDIR = [0, 2, 1, 3];                // +x → +z → -x → -z → +x
for (let i = 0; i < N_ID; i++) for (let r = 0; r < 4; r++) GIRA[r][i] = i;
for (const b of BLOCKS) { if (!b) continue; const i = b.id;
  OPQ[i] = b.opaque ? 1 : 0; ATT[i] = b.att; KIND[i] = b.kind; SOLID[i] = b.solid ? 1 : 0; CUT[i] = b.cut ? 1 : 0; LIQ[i] = b.kind === K.WATER ? (i === 9 ? 2 : 1) : 0; FOFO[i] = b.fofo;
  AOC[i] = b.opaque || (b.kind === K.CUBE && b.sway === 1) ? 1 : 0; HGT[i] = b.h; LUM[i] = b.light[0] << 8 | b.light[1] << 4 | b.light[2];
  if (b.kind === K.SLOPE || b.kind === K.STAIR) { const p = GDIR.indexOf(b.dir), base = i - b.dir; for (let r = 0; r < 4; r++) GIRA[r][i] = base + GDIR[(p + r) % 4]; }
  let c = null; const lado = (q, a) => q === 0 ? [a, 0, 0, 1, 1, 1] : q === 1 ? [0, 0, 0, 1 - a, 1, 1] : q === 2 ? [0, 0, a, 1, 1, 1] : [0, 0, 0, 1, 1, 1 - a];
  if (b.kind === K.SLOPE) c = [0, .25, .5, .75].map(a => { const v = lado(b.dir, a); v[4] = a + .25; return v; });
  else if (b.kind === K.STAIR) c = [[0, 0, 0, 1, .5, 1], lado(b.dir, .5)];
  else if (b.kind === K.SLAB || b.kind === K.BED) c = [[0, 0, 0, 1, b.h, 1]];
  else if (b.kind === K.FENCE) c = [[.3, 0, .3, .7, 1.4, .7]];
  else if (b.kind === K.POLE) c = [[.35, 0, .35, .65, 1, .65]];
  else if (b.kind === K.PIPE) c = [[.2, 0, .2, .8, 1, .8]];
  else if (b.kind === K.CHEST) c = [[.06, 0, .06, .94, .85, .94]];
  else if (b.kind === K.POT || b.kind === K.CACTUS) c = [[.15, 0, .15, .85, .85, .85]];
  CAIXAS[i] = c; }
const TRONCOS = BLOCKS.filter(b => b && b.tronco).map(b => b.id);
/* Rumo de uma cama. em(x, y, z) → bloco. Duas em fila formam uma cama comprida: a cabeceira vai para a ponta que encosta em algo sólido (sem parede, ou com
   parede nas duas, a do norte ou do oeste). Sozinha, os pés vão para um lado livre.
   → { hx, hz: para onde a cabeceira aponta, parte: 'cabeca' | 'pe' | 'so', dx, dz: do centro deste bloco ao meio de quem deita } */
function rumoCama(em, x, y, z) {
  const id = (a, b) => em(x + a, y, z + b), cama = (a, b) => { const i = id(a, b); return i > 0 && KIND[i] === K.BED; }, duro = (a, b) => { const i = id(a, b); return i > 0 && !!SOLID[i] && KIND[i] !== K.BED; };
  for (const [a, b] of [[0, 1], [1, 0]]) { const antes = cama(-a, -b); if (!antes && !cama(a, b)) continue; const i = antes ? -1 : 0, fim = duro(a * (i + 2), b * (i + 2)) && !duro(a * (i - 1), b * (i - 1)), h = fim ? 1 : -1;
    return { hx: a * h, hz: b * h, parte: (i === 0) !== fim ? 'cabeca' : 'pe', dx: a * (i + .5), dz: b * (i + .5) }; }
  let m = null, mn = -1; for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const i = em(x + a, y + 1, z + b), n = (duro(a, b) || i > 0 && SOLID[i] ? 0 : 2) + (duro(-a, -b) ? 1 : 0); if (n > mn) { mn = n; m = [a, b]; } }
  return { hx: -m[0] || 0, hz: -m[1] || 0, parte: 'so', dx: m[0] * .38, dz: m[1] * .38 };
}
/* Água: acima dos 8 bits do número do bloco vai de onde ela vem.
   0 nascente do mundo · 1..6 corrente a tantos passos da nascente · 7 caindo · 8 cheia, entre duas nascentes · 9 sem apoio, vai secar · 15 nascente nova */
const NASCENTE = 8 | 15 << 8, ALT_AGUA = [14, 13, 11, 9, 7, 5, 3, 16, 14, 3];      // altura em 1/16 de bloco
