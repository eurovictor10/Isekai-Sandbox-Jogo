// Isekai Sandbox — catálogo de itens (ID >= 256). Os números de combate são o ponto de partida; rpg.js usa tudo daqui.
'use strict';
const ITEMS = [];                          // por ID
let _pi = 256;
// Campos comuns: { id, key, name, tipo, max, col, rar, preco, desc }. tipo: material | ferramenta | arma | armadura | acessorio | comida | pocao | missao | especial
const RAR = [{ nome: 'Comum', cor: '#dfe6f2' }, { nome: 'Incomum', cor: '#7ee08a' }, { nome: 'Raro', cor: '#5cb8ff' }, { nome: 'Épico', cor: '#c98bff' }, { nome: 'Lendário', cor: '#ffc94a' }];
const item = (key, name, o = {}) => { const id = _pi++; ITEMS[id] = Reg.item[key] = Object.assign({ id, key, name, tipo: 'material', max: 99, col: [200, 190, 180], rar: 0, preco: 4, desc: '' }, o); ID[key] = id; return ITEMS[id]; };
// ---- materiais ----
[['graveto', 'Graveto', [170, 120, 80], 0, 1], ['carvao', 'Carvão', [60, 60, 74], 0, 3], ['cobre_bruto', 'Cobre bruto', [222, 132, 92], 0, 5], ['ferro_bruto', 'Ferro bruto', [206, 170, 160], 0, 8], ['prata_bruta', 'Prata bruta', [214, 224, 240], 1, 14], ['ouro_bruto', 'Ouro bruto', [250, 206, 90], 1, 22], ['mitril_bruto', 'Mitril bruto', [120, 220, 240], 2, 50],
  ['lingote_cobre', 'Lingote de cobre', [236, 140, 96], 0, 10], ['lingote_ferro', 'Lingote de ferro', [214, 220, 232], 0, 16], ['lingote_prata', 'Lingote de prata', [232, 240, 252], 1, 28], ['lingote_ouro', 'Lingote de ouro', [255, 214, 84], 1, 44], ['lingote_mitril', 'Lingote de mitril', [150, 236, 250], 2, 100], ['latao_item', 'Lingote de latão', [230, 182, 92], 1, 24],
  ['eter', 'Fragmento de éter', [190, 130, 255], 2, 60], ['rubi', 'Rubi-ígneo', [255, 80, 80], 2, 70], ['couro', 'Couro', [176, 116, 78], 0, 6], ['pele_boreal', 'Pele boreal', [230, 240, 250], 1, 18], ['la_nuvem', 'Lã de nuvem', [246, 248, 255], 1, 12], ['seda', 'Seda de aranha', [236, 236, 248], 1, 14],
  ['geleia', 'Geleia de gosma', [120, 220, 250], 0, 4], ['presa', 'Presa de lobo', [240, 232, 214], 0, 7], ['osso_item', 'Osso', [236, 228, 210], 0, 4], ['essencia_sombra', 'Essência de sombra', [120, 70, 190], 1, 16], ['escama_dragao', 'Escama de dragão', [230, 70, 70], 3, 220], ['engrenagem_item', 'Engrenagem', [226, 170, 90], 0, 12], ['nucleo_vapor', 'Núcleo de vapor', [120, 220, 230], 2, 90], ['pena_grifo', 'Pena de grifo', [250, 230, 180], 1, 26],
  ['po_estelar', 'Pó estelar', [200, 190, 255], 2, 64], ['chip_eco', 'Fragmento de memória', [250, 110, 230], 3, 160], ['trigo_item', 'Trigo', [250, 206, 96], 0, 2], ['pergaminho', 'Pergaminho em branco', [246, 232, 200], 0, 10],
  ['arroz', 'Arroz de Hanamori', [252, 250, 240], 0, 3], ['peixe_cru', 'Peixe fresco', [130, 180, 220], 0, 6], ['mel_lume', 'Mel de flor-lume', [255, 200, 90], 1, 12],
  ['runa_vazia', 'Runa em branco', [180, 200, 240], 1, 40]].forEach(([k, n, col, rar, preco]) => item(k, n, { col, rar, preco }));
// ---- ferramentas ----  tier: o que consegue minerar; vel: velocidade
const TIERS = [null, { k: 'madeira', n: 'madeira', col: [206, 152, 102], dur: 80, spd: 2.4 }, { k: 'pedra', n: 'pedra', col: [160, 164, 180], dur: 180, spd: 3.8 }, { k: 'ferro', n: 'ferro', col: [220, 226, 238], dur: 480, spd: 6 }, { k: 'mitril', n: 'mitril', col: [140, 232, 248], dur: 1600, spd: 9.5 }, { k: 'eter', n: 'éter', col: [196, 140, 255], dur: 4000, spd: 14 }];
TIERS.forEach((t, i) => { if (!t) return; item('picareta_' + t.k, 'Picareta de ' + t.n, { tipo: 'ferramenta', tool: 'pic', tier: i, max: 1, dur: t.dur, spd: t.spd, dano: 2 + i, col: t.col, rar: Math.max(0, i - 2), preco: 10 * 3 ** (i - 1) }); });
TIERS.forEach((t, i) => { if (!t) return; item('machado_' + t.k, 'Machado de ' + t.n, { tipo: 'ferramenta', tool: 'mac', tier: i, max: 1, dur: t.dur, spd: t.spd, dano: 3 + i * 2, col: t.col, rar: Math.max(0, i - 2), preco: 10 * 3 ** (i - 1) }); });
// ---- armas ----  classe: espada | katana | montante | lanca | adagas | arco | cajado | grimorio | martelo | pistola
//  dano por golpe, cad = segundos entre golpes, alc = alcance em blocos, elem opcional (fogo, gelo, raio, vento, luz, sombra, terra, eter), mana = bônus de poder mágico
const arma = (key, name, classe, rar, dano, cad, alc, o = {}) => item(key, name, { tipo: 'arma', classe, rar, dano, cad, alc, max: 1, preco: [30, 90, 260, 800, 2500][rar], ...o });
arma('espada_madeira', 'Espada de treino', 'espada', 0, 5, .42, 3, { col: [206, 152, 102] });
arma('espada_ferro', 'Espada de ferro', 'espada', 0, 10, .4, 3.1, { col: [220, 226, 238] });
arma('espada_solar', 'Lâmina Solar', 'espada', 2, 20, .38, 3.3, { col: [255, 220, 120], elem: 'luz', desc: 'Forjada para a guarda da rainha Hélia. Brilha perto de sombras.' });
arma('espada_mitril', 'Espada de mitril', 'espada', 2, 24, .36, 3.3, { col: [140, 232, 248] });
arma('espada_veu', 'Corta-Véu', 'espada', 4, 46, .34, 3.8, { col: [170, 210, 255], elem: 'eter', unico: 1, desc: 'A lâmina que abre caminho entre os mundos.' });
arma('katana_ferro', 'Katana', 'katana', 1, 12, .32, 3.3, { col: [226, 232, 244] });
arma('katana_sakura', 'Katana Sakura', 'katana', 2, 21, .3, 3.4, { col: [255, 178, 208], elem: 'vento', desc: 'Cada corte solta pétalas.' });
arma('katana_oni', 'Presa do Oni', 'katana', 3, 34, .3, 3.5, { col: [240, 70, 70], elem: 'fogo' });
arma('montante_ferro', 'Montante de ferro', 'montante', 1, 22, .85, 3.9, { col: [206, 212, 226] });
arma('montante_colosso', 'Quebra-Colosso', 'montante', 3, 52, .82, 4.3, { col: [150, 200, 130], elem: 'terra' });
arma('lanca_ferro', 'Lança de ferro', 'lanca', 0, 11, .46, 4.4, { col: [220, 226, 238] });
arma('lanca_boreal', 'Lança Boreal', 'lanca', 3, 32, .42, 4.8, { col: [150, 220, 255], elem: 'gelo' });
arma('adagas_ferro', 'Adagas gêmeas', 'adagas', 0, 7, .2, 2.5, { col: [214, 220, 232], crit: .15 });
arma('adagas_sombra', 'Presas da Sombra', 'adagas', 2, 14, .18, 2.7, { col: [150, 90, 230], crit: .25, elem: 'sombra' });
arma('arco_madeira', 'Arco de caça', 'arco', 0, 13, .7, 40, { col: [206, 152, 102] });
arma('arco_sylva', 'Arco de Sylvaren', 'arco', 2, 27, .6, 52, { col: [130, 240, 190], elem: 'vento' });
arma('arco_astral', 'Arco Astral', 'arco', 3, 43, .55, 64, { col: [190, 170, 255], elem: 'eter' });
arma('cajado_aprendiz', 'Cajado de aprendiz', 'cajado', 0, 9, .5, 26, { col: [130, 190, 255], mana: 4 });
arma('cajado_lume', 'Cajado-lume', 'cajado', 2, 19, .45, 30, { col: [110, 240, 220], mana: 14, elem: 'luz' });
arma('cajado_tempestade', 'Cajado da Tempestade', 'cajado', 3, 31, .42, 34, { col: [255, 236, 120], mana: 28, elem: 'raio' });
arma('grimorio_pactos', 'Grimório dos Pactos', 'grimorio', 1, 9, .55, 24, { col: [140, 90, 210], mana: 10, desc: 'Cada página guarda o nome de uma criatura.' });
arma('grimorio_abissal', 'Grimório Abissal', 'grimorio', 3, 27, .5, 28, { col: [220, 50, 80], mana: 30, elem: 'sombra' });
arma('martelo_vapor', 'Martelo a vapor', 'martelo', 2, 34, .95, 3.4, { col: [226, 178, 88], elem: 'fogo' });
arma('pistola_vapor', 'Pistola a vapor', 'pistola', 2, 18, .34, 36, { col: [220, 150, 84] });
arma('canhao_tita', 'Punho do Titã', 'pistola', 3, 44, .8, 44, { col: [120, 230, 240], elem: 'raio' });
arma('pistola_cobre', 'Pistola de cobre', 'pistola', 0, 9, .4, 30, { col: [226, 140, 100], desc: 'Faz mais fumaça que estrago. Mas a fumaça impressiona.' });
arma('martelo_ferro', 'Martelo de guerra', 'martelo', 0, 19, .95, 3.2, { col: [180, 188, 206] });
arma('martelo_vulcao', 'Coração do Vulcão', 'martelo', 3, 58, .92, 3.7, { col: [255, 110, 50], elem: 'fogo', desc: 'Ainda pulsa. Não encoste no cabelo.' });
arma('lanca_aurora', 'Lança da Aurora', 'lanca', 2, 21, .43, 4.6, { col: [255, 210, 140], elem: 'luz' });
arma('adagas_vendaval', 'Garras do Vendaval', 'adagas', 3, 23, .17, 2.8, { col: [120, 240, 200], crit: .2, elem: 'vento' });
arma('grimorio_lunar', 'Códice Lunar', 'grimorio', 2, 18, .5, 26, { col: [170, 190, 250], mana: 18, elem: 'luz', desc: 'Só se deixa ler à noite. De dia, resmunga.' });
arma('katana_lua', 'Lua Partida', 'katana', 4, 45, .29, 3.7, { col: [170, 200, 255], crit: .12, elem: 'gelo', desc: 'Uma das luas tem uma falta. Dizem que é esta.' });
arma('montante_dragao', 'Devora-Dragões', 'montante', 4, 74, .8, 4.5, { col: [240, 90, 50], elem: 'fogo', desc: 'O nome é um pedido, não um relato.' });
arma('lanca_carmesim', 'Asa Carmesim', 'lanca', 4, 43, .4, 5, { col: [230, 40, 70], elem: 'fogo', desc: 'A lança que a general jurou nunca largar.' });
arma('adagas_ruido', 'Falha Dupla', 'adagas', 4, 30, .16, 2.9, { col: [250, 90, 220], crit: .28, elem: 'raio', desc: 'Às vezes o golpe chega antes da mão.' });
arma('arco_fenix', 'Arco da Fênix', 'arco', 4, 58, .52, 70, { col: [255, 150, 60], elem: 'fogo', desc: 'As flechas voltam em cinzas.' });
arma('cajado_nerine', 'Cetro da Guardiã', 'cajado', 4, 42, .4, 38, { col: [190, 220, 255], mana: 44, elem: 'luz', desc: 'Nerine finge que não sentiu falta dele.' });
arma('grimorio_sem_nome', 'O Livro sem Nome', 'grimorio', 4, 38, .46, 32, { col: [120, 230, 240], mana: 46, elem: 'eter', desc: 'A última página está em branco. É a sua.' });
arma('canhao_estrela', 'Estrela Cadente', 'pistola', 4, 58, .7, 52, { col: [255, 220, 120], elem: 'eter', desc: 'Faça um pedido. Rápido.' });
// ---- armaduras ----  conj = conjunto visual (personagem.js desenha); parte: cabeca | corpo | botas
const CONJUNTOS = { couro: ['de couro', 0, 2, [176, 116, 78]], ferro: ['de ferro', 0, 4, [200, 206, 222]], mago: ['de aprendiz', 1, 3, [70, 90, 190]], ronin: ['do ronin', 1, 5, [170, 50, 60]], lume: ['de Sylvaren', 1, 5, [60, 170, 120]], boreal: ['boreal', 2, 7, [180, 220, 250]], vapor: ['a vapor', 2, 8, [214, 166, 84]], solar: ['do cavaleiro solar', 2, 9, [250, 236, 200]], umbral: ['umbral', 3, 11, [90, 60, 140]], draconico: ['dracônico', 3, 13, [210, 50, 56]], astral: ['astral', 4, 16, [190, 180, 255]] };
for (const k in CONJUNTOS) { const [n, rar, def, col] = CONJUNTOS[k]; for (const [p, nome, f] of [['cabeca', k === 'mago' ? 'Chapéu' : 'Elmo', .7], ['corpo', k === 'mago' ? 'Manto' : 'Peitoral', 1.4], ['botas', 'Botas', .6]]) item(`${p}_${k}`, `${nome} ${n}`, { tipo: 'armadura', parte: p, conj: k, rar, def: Math.round(def * f), max: 1, col, preco: Math.round([40, 110, 320, 950, 2800][rar] * f), mana: k === 'mago' || k === 'astral' ? 8 * f | 0 : 0 }); }
// escudos: parte própria (P.equip.escudo). Com um deles o bloqueio segura mais
const escudo = (key, name, rar, def, col, o = {}) => item(key, name, { tipo: 'armadura', parte: 'escudo', rar, def, max: 1, col, preco: [36, 100, 300, 900, 2700][rar], ...o });
escudo('escudo_carvalho', 'Escudo de carvalho', 0, 3, [190, 132, 86], { desc: 'Já foi porta de taverna. Continua barrando gente.' });
escudo('escudo_solar', 'Escudo solar', 2, 8, [250, 226, 150], { bonus: { hp: 20 }, elem: 'luz', desc: 'O sol de Solária, sempre virado para o inimigo.' });
escudo('escudo_boreal', 'Escudo boreal', 2, 9, [160, 220, 250], { bonus: { resist: 10 }, elem: 'gelo', desc: 'Gelo que nunca derreteu, nem de vergonha.' });
escudo('escudo_umbral', 'Escudo umbral', 3, 12, [110, 76, 170], { bonus: { espinhos: 14 }, elem: 'sombra', desc: 'Morde de volta.' });
// ---- acessórios ----  bônus: { hp, mana, dano (%), def, crit, vel (%), xp (%) }
const aces = (key, name, parte, rar, bonus, col, desc) => item(key, name, { tipo: 'acessorio', parte, rar, bonus, col, desc, max: 1, preco: [50, 140, 380, 1000, 3000][rar] });
aces('capa_viajante', 'Capa do viajante', 'capa', 0, { vel: 4 }, [90, 120, 160], 'Já viu mais estradas que você.');
aces('capa_real', 'Capa real', 'capa', 2, { def: 4, hp: 20 }, [48, 96, 206], ''); aces('capa_sombra', 'Manto da meia-noite', 'capa', 3, { crit: .1, vel: 8 }, [60, 40, 100], ''); aces('asas_veu', 'Asas do Véu', 'capa', 4, { vel: 12, mana: 40 }, [180, 220, 255], 'Permite planar por mais tempo.');
aces('anel_vida', 'Anel de vida', 'anel', 1, { hp: 25 }, [255, 90, 120], ''); aces('anel_mana', 'Anel de mana', 'anel', 1, { mana: 25 }, [90, 150, 255], ''); aces('anel_furia', 'Anel da fúria', 'anel', 2, { dano: 12 }, [255, 140, 60], ''); aces('anel_eter', 'Anel de éter', 'anel', 3, { dano: 10, mana: 50 }, [200, 140, 255], '');
aces('amuleto_guia', 'Amuleto-guia', 'amuleto', 1, { xp: 10 }, [250, 220, 130], ''); aces('amuleto_nerine', 'Lágrima de Nerine', 'amuleto', 3, { hp: 40, mana: 40, crit: .05 }, [150, 230, 255], 'Um presente da Guardiã do Véu.');
aces('anel_brisa', 'Anel da brisa', 'anel', 1, { vel: 5, vigor: 15 }, [150, 240, 210], ''); aces('anel_gatuno', 'Anel do gatuno', 'anel', 2, { crit: .06, sorte: 8 }, [180, 140, 90], 'Ninguém viu você ganhar isto.');
aces('anel_runico', 'Anel rúnico', 'anel', 2, { recarga: 8, magia: 8 }, [120, 160, 255], ''); aces('anel_coracao', 'Coração de rubi', 'anel', 3, { hp: 60, regen: 1.5 }, [255, 70, 90], '');
aces('amuleto_presa', 'Amuleto de presa', 'amuleto', 0, { dano: 4 }, [240, 232, 214], 'O lobo não está usando.'); aces('amuleto_sol', 'Medalhão do sol', 'amuleto', 2, { resist: 12, regen: 1 }, [255, 206, 90], '');
aces('amuleto_engrenagem', 'Relógio de Octávia', 'amuleto', 2, { recarga: 10, vigor: 20 }, [226, 170, 90], 'Atrasa os outros.'); aces('amuleto_abismo', 'Olho rubro', 'amuleto', 3, { dano: 12, roubo: 3 }, [230, 40, 60], 'Pisca quando você não olha.');
aces('amuleto_estrela', 'Estrela do último desejo', 'amuleto', 4, { hp: 60, mana: 60, sorte: 20 }, [230, 220, 255], '');
// ---- comida e poções ----
const come = (key, name, cura, col, o) => item(key, name, { tipo: 'comida', cura, col, max: 30, preco: Math.max(2, cura / 3 | 0), ...o });
come('maca', 'Maçã', 12, [240, 70, 70]); come('pao', 'Pão', 24, [230, 176, 104]); come('onigiri', 'Onigiri', 30, [250, 250, 250]); come('carne_assada', 'Carne assada', 45, [190, 100, 66]); come('ramen', 'Ramen fumegante', 70, [250, 190, 100], { rar: 1, efeito: 'forca' }); come('torta_frutas', 'Torta de frutas', 60, [240, 130, 110], { rar: 1 }); come('peixe_assado', 'Peixe assado', 38, [240, 170, 120]); come('carne_crua', 'Carne crua', 6, [230, 110, 110]); come('dango', 'Dango', 20, [255, 190, 210], { efeito: 'agilidade' });
come('sopa_cogumelo', 'Sopa de cogumelos', 48, [230, 190, 130], { efeito: 'regen', forca: 2 }); come('cha_lavanda', 'Chá de lavanda', 10, [190, 150, 240], { mana: 35, efeito: 'regen', forca: 1.5 });
come('bolo_mel', 'Bolo de mel-lume', 55, [250, 200, 110], { rar: 1, efeito: 'agilidade' }); come('ensopado', 'Ensopado do caçador', 85, [180, 100, 70], { rar: 1, efeito: 'defesa' });
come('sashimi', 'Sashimi de carpa', 42, [255, 160, 130], { efeito: 'forca' }); come('banquete', 'Banquete da rainha', 140, [255, 220, 150], { rar: 2, efeito: 'forca', efeito2: 'defesa', dura: 180 });
const poc = (key, name, col, o) => item(key, name, { tipo: 'pocao', col, max: 20, ...o });
poc('pocao_vida', 'Poção de vida', [255, 70, 90], { cura: 60, preco: 25 }); poc('pocao_vida_g', 'Elixir de vida', [255, 40, 70], { cura: 160, rar: 2, preco: 90 }); poc('pocao_mana', 'Poção de mana', [80, 140, 255], { mana: 60, preco: 25 }); poc('pocao_mana_g', 'Elixir de mana', [50, 110, 255], { mana: 160, rar: 2, preco: 90 }); poc('pocao_forca', 'Poção de força', [255, 150, 50], { efeito: 'forca', rar: 1, preco: 45 }); poc('pocao_pedra', 'Poção pele de pedra', [170, 180, 190], { efeito: 'defesa', rar: 1, preco: 45 }); poc('pocao_vento', 'Poção do vento', [170, 255, 220], { efeito: 'agilidade', rar: 1, preco: 45 });
poc('pocao_seiva', 'Poção de seiva', [120, 230, 130], { efeito: 'regen', forca: 6, dura: 20, rar: 1, preco: 40 }); poc('pocao_barreira', 'Poção de barreira', [140, 190, 255], { efeito: 'escudo', forca: 80, dura: 30, rar: 1, preco: 55 });
poc('antidoto', 'Antídoto', [180, 240, 90], { limpa: 1, cura: 15, preco: 18, desc: 'Apaga fogo, veneno, gelo e arrependimentos recentes.' });
poc('elixir_veu', 'Elixir do Véu', [210, 170, 255], { cura: 120, mana: 120, efeito: 'forca', efeito2: 'defesa', dura: 90, rar: 3, preco: 420, desc: 'Gosto de céu às três da manhã.' });
// ---- especiais, chaves de veículo e de missão ----
const esp = (key, name, col, o) => item(key, name, { tipo: 'especial', col, max: 1, rar: 2, preco: 400, ...o });
esp('planador', 'Planador de lona', [240, 220, 180], { desc: 'Segure espaço no ar para planar.', rar: 1, preco: 120 }); esp('chave_moto', 'Chave da moto a vapor', [220, 150, 84], { veiculo: 'moto_vapor' }); esp('apito_grifo', 'Apito do grifo', [250, 220, 160], { veiculo: 'grifo' }); esp('chave_aeronave', 'Timão da aeronave', [230, 180, 90], { veiculo: 'aeronave', rar: 3, preco: 2400 }); esp('chave_mecha', 'Núcleo do autômato', [120, 220, 230], { veiculo: 'mecha', rar: 3, preco: 3000 }); esp('sino_dragao', 'Sino do dragão', [230, 80, 70], { veiculo: 'dragao', rar: 4, preco: 9000 });
esp('pergaminho_volta', 'Pergaminho de retorno', [150, 220, 255], { max: 10, rar: 1, preco: 60, usa: 'volta', desc: 'Leia em voz alta e volte ao último lugar seguro.' });
esp('cha_esquecer', 'Chá do esquecimento', [200, 180, 240], { max: 5, rar: 2, preco: 500, usa: 'esquece', desc: 'Devolve todos os pontos de habilidade. O resto você lembra.' });
esp('estrela_saber', 'Estrela do saber', [255, 236, 150], { max: 5, rar: 3, preco: 1500, usa: 'ponto', desc: 'Concede 1 ponto de habilidade.' });
const mis = (key, name, col, desc) => item(key, name, { tipo: 'missao', col, desc, rar: 3, max: 1, preco: 0 });
mis('selo_solaria', 'Selo de Solária', [255, 214, 90], 'Um sétimo da chave do Véu.'); mis('selo_hana', 'Selo de Hanamori', [255, 150, 190], ''); mis('selo_sylva', 'Selo de Sylvaren', [110, 230, 160], ''); mis('selo_nivea', 'Selo de Nívea', [150, 220, 255], ''); mis('selo_forja', 'Selo de Brasaforja', [230, 150, 80], ''); mis('selo_miragem', 'Selo de Miragem', [250, 200, 90], ''); mis('carta_helia', 'Carta da rainha Hélia', [250, 240, 220], ''); mis('bilhete_trem', 'Bilhete do último trem', [230, 240, 250], 'Só de ida. O horário já passou.'); mis('olho_abismo', 'Olho do Abismo', [240, 60, 60], ''); mis('estrela_nerine', 'Estrela de Nerine', [220, 230, 255], '');
item('moeda', 'Áureo', { tipo: 'especial', col: [255, 210, 80], max: 9999, preco: 1, desc: 'A moeda dos sete reinos.' });

const thing = id => id < 256 ? BLOCKS[id] : ITEMS[id];
const maxStack = id => id < 256 ? 99 : ITEMS[id].max;
const qualId = k => typeof k === 'number' ? k : ID[k] ?? (() => { throw new Error('item ou bloco não existe: ' + k); })();
