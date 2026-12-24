// Isekai Sandbox — conteúdo extra, parte 1: fichas dos itens. Carrega logo depois de itens.js; modelos, receitas e lojas ficam em mais/vitrine.js.
'use strict';
// ---- materiais que os bichos e monstros novos deixam ----
[['casco', 'Lasca de casco', [96, 170, 120], 1, 14], ['galhada', 'Galhada caída', [232, 214, 180], 1, 16], ['pluma_rosa', 'Pluma rosada', [255, 160, 190], 0, 8],
  ['quitina', 'Placa de quitina', [226, 96, 84], 1, 15], ['escama_brasa', 'Escama em brasa', [255, 110, 50], 1, 24], ['gelo_eterno', 'Lasca de gelo eterno', [170, 226, 255], 2, 46],
  ['nucleo_magma', 'Núcleo de magma', [255, 90, 30], 2, 70], ['perola', 'Pérola do fundo', [240, 236, 255], 2, 90]].forEach(([k, n, col, rar, preco]) => item(k, n, { col, rar, preco }));
// ---- armas: duas por classe ----
arma('espada_coral', 'Lâmina de Coral', 'espada', 1, 14, .39, 3.2, { col: [255, 140, 150], elem: 'gelo', desc: 'Cresceu sozinha no fundo da baía. O ferreiro só pôs o cabo.' });
arma('espada_obsidiana', 'Dente do Vulcão', 'espada', 3, 34, .37, 3.4, { col: [255, 110, 40], elem: 'fogo', desc: 'Vidro que já foi montanha. Ainda guarda rancor.' });
arma('katana_trovao', 'Relâmpago Surdo', 'katana', 2, 23, .29, 3.4, { col: [255, 232, 110], elem: 'raio', desc: 'Primeiro o corte. O barulho chega quando pode.' });
arma('katana_outono', 'Última Folha', 'katana', 3, 32, .3, 3.5, { col: [240, 130, 50], elem: 'vento', desc: 'Jubei diz que ela só pesa em novembro.' });
arma('montante_inverno', 'Portão do Inverno', 'montante', 2, 37, .84, 4.1, { col: [150, 214, 250], elem: 'gelo', desc: 'Era mesmo a tranca de um portão. O portão não reclamou.' });
arma('montante_ancora', 'Âncora do Céu', 'montante', 3, 54, .86, 4.2, { col: [120, 150, 170], elem: 'terra', desc: 'De um navio que caiu para cima e depois para baixo.' });
arma('lanca_bambu', 'Lança de Bambu', 'lanca', 1, 15, .43, 4.5, { col: [140, 200, 100], elem: 'vento', desc: 'Enverga, não quebra e assobia quando está certa.' });
arma('lanca_trovao', 'Para-Raios', 'lanca', 3, 34, .42, 4.8, { col: [255, 236, 130], elem: 'raio', desc: 'Não segure em dias de chuva. Ou segure, você que sabe.' });
arma('adagas_quitina', 'Pinças Gêmeas', 'adagas', 1, 10, .19, 2.6, { col: [230, 90, 80], crit: .17, desc: 'O caranguejo trocou de casca e deixou estas. Foi um acordo.' });
arma('adagas_espinho', 'Espinhos da Rainha', 'adagas', 2, 15, .18, 2.7, { col: [90, 200, 120], crit: .2, elem: 'terra', desc: 'Ainda brotam, se regadas.' });
arma('arco_aurora', 'Arco da Aurora', 'arco', 2, 29, .6, 54, { col: [120, 240, 210], elem: 'gelo', desc: 'A corda é um pedaço de céu do norte, bem esticado.' });
arma('arco_osso', 'Costela de Dragão', 'arco', 3, 44, .58, 62, { col: [240, 226, 200], elem: 'fogo', desc: 'O dragão tinha outras vinte e três.' });
arma('cajado_mares', 'Cajado das Marés', 'cajado', 1, 14, .47, 28, { col: [90, 190, 230], mana: 9, elem: 'gelo', desc: 'Encha com água do mar. Ele sabe a diferença.' });
arma('cajado_noite', 'Galho da Meia-Noite', 'cajado', 3, 32, .43, 34, { col: [140, 90, 230], mana: 28, elem: 'sombra', desc: 'De uma árvore que só dá sombra depois que escurece.' });
arma('grimorio_receitas', 'Receitas de Dona Okiku', 'grimorio', 1, 12, .54, 24, { col: [255, 150, 90], mana: 11, elem: 'fogo', desc: 'Página 12: chá. Página 13: labareda. Não confunda.' });
arma('grimorio_trovao', 'Almanaque do Trovão', 'grimorio', 3, 29, .49, 30, { col: [255, 230, 120], mana: 31, elem: 'raio', desc: 'Previsão do tempo com cem por cento de acerto, porque é ele que decide.' });
arma('martelo_gelo', 'Quebra-Gelo', 'martelo', 2, 37, .94, 3.4, { col: [160, 220, 255], elem: 'gelo', desc: 'Também serve para começar conversa.' });
arma('martelo_sino', 'Sino Rachado', 'martelo', 3, 57, .94, 3.6, { col: [250, 206, 100], elem: 'luz', desc: 'Toca uma vez por golpe. Ninguém pede bis.' });
arma('pistola_concha', 'Pistola-Concha', 'pistola', 1, 13, .38, 32, { col: [255, 190, 170], elem: 'gelo', desc: 'Encoste no ouvido: dá para escutar o próximo tiro.' });
arma('pistola_neon', 'Interfone', 'pistola', 3, 37, .5, 46, { col: [80, 240, 250], elem: 'raio', desc: 'Toca, toca, e ninguém desce.' });
// ---- armaduras: quatro conjuntos completos ----
const CONJ_MAIS = { mares: ['das marés', 1, 6, [80, 190, 210]], obsidiana: ['de obsidiana', 2, 10, [70, 60, 80]], aurora: ['da aurora', 3, 12, [255, 180, 200]], eclipse: ['do eclipse', 4, 17, [60, 70, 150]] };
for (const k in CONJ_MAIS) { const [n, rar, def, col] = CONJ_MAIS[k];
  for (const [p, nome, f] of [['cabeca', 'Elmo', .7], ['corpo', 'Peitoral', 1.4], ['botas', 'Botas', .6]]) item(`${p}_${k}`, `${nome} ${n}`, { tipo: 'armadura', parte: p, conj: k,
    rar, def: Math.round(def * f), max: 1, col, preco: Math.round([40, 110, 320, 950, 2800][rar] * f), mana: k === 'eclipse' || k === 'mares' ? 7 * f | 0 : 0 }); }
escudo('escudo_casco', 'Escudo-casco', 1, 6, [110, 180, 120], { bonus: { hp: 12 }, elem: 'terra', desc: 'O antigo dono se mudou para um maior.' });
escudo('escudo_magma', 'Escudo de magma', 3, 12, [255, 120, 50], { bonus: { elemental: 12 }, elem: 'fogo', desc: 'Segure pelo lado frio. Não, pelo outro.' });
escudo('escudo_eclipse', 'Escudo do eclipse', 4, 17, [80, 90, 190], { bonus: { resist: 14, hp: 40 }, elem: 'eter', desc: 'Por um instante, nada passa. Nem a luz.' });
// ---- acessórios ----
aces('anel_mare', 'Anel da maré', 'anel', 1, { hp: 15, mana: 15 }, [90, 200, 230], 'Aperta na cheia e folga na vazante.');
aces('anel_faisca', 'Anel-faísca', 'anel', 2, { dano: 7, cad: 5 }, [255, 232, 110], 'Dá choque em quem aperta a sua mão. Em você também.');
aces('anel_capivara', 'Anel da paz interior', 'anel', 2, { regen: 1.5, resist: 5 }, [200, 140, 90], 'Uma capivara o usou por dez anos. Nada a tirou do sério.');
aces('anel_penumbra', 'Anel da penumbra', 'anel', 3, { roubo: 3, crit: .05 }, [120, 90, 200], 'Some quando você olha direto.');
aces('amuleto_concha', 'Concha cantora', 'amuleto', 1, { mana: 20, regenMana: .5 }, [255, 200, 190], 'Desafina, mas com sentimento.');
aces('amuleto_casco', 'Pingente de casco', 'amuleto', 2, { def: 5, espinhos: 6 }, [110, 180, 120], 'Devagar também se chega.');
aces('amuleto_panda', 'Broto da preguiça', 'amuleto', 2, { hp: 30, vigor: 25 }, [150, 210, 110], 'Descansar é uma técnica.');
aces('amuleto_passagem', 'Passagem perfurada', 'amuleto', 3, { recarga: 10, elemental: 10 }, [230, 240, 250], 'Vale uma ida. O resto está apagado.');
aces('capa_outono', 'Capa de folhas', 'capa', 1, { vel: 5, xp: 5 }, [230, 130, 60], 'Troca de cor quando você não está vendo.');
aces('capa_aurora', 'Manto da aurora', 'capa', 3, { mana: 40, regenMana: 1.5 }, [120, 230, 210], 'Tecido na única noite em que o céu ficou parado.');
// ---- comida e poções ----
come('pao_queijo', 'Pão de queijo', 28, [250, 210, 120], { desc: 'Tobias jura que inventou. Ninguém acredita, todo mundo repete.' });
come('tapioca', 'Tapioca recheada', 32, [252, 248, 238], { efeito: 'agilidade', desc: 'Dobrada ao meio, como toda boa ideia.' });
come('espetinho', 'Espetinho da feira', 50, [200, 110, 60], { desc: 'Não pergunte do quê. É bom.' });
come('cocada', 'Cocada de mel-lume', 26, [255, 236, 190], { mana: 20, desc: 'Brilha um pouco no escuro da boca.' });
come('mochi_flor', 'Mochi de flor', 30, [255, 200, 220], { efeito: 'regen', forca: 1.5, desc: 'Elástico, doce e perigoso para quem ri comendo.' });
come('chocolate_quente', 'Chocolate quente', 35, [130, 80, 60], { rar: 1, efeito: 'defesa', desc: 'Item obrigatório por lei em Nívea.' });
come('salada_lume', 'Salada-lume', 44, [110, 220, 160], { mana: 30, rar: 1, desc: 'Os cogumelos assinaram autorização.' });
come('caril_dunas', 'Caril das dunas', 78, [240, 160, 50], { rar: 1, efeito: 'forca', desc: 'Samira cobra a água à parte.' });
come('moqueca', 'Moqueca da baía', 98, [250, 130, 60], { rar: 1, efeito: 'defesa', desc: 'A capitã Alba parou uma briga servindo isto.' });
come('bolo_festa', 'Bolo de festa', 120, [255, 180, 210], { rar: 2, efeito: 'agilidade', efeito2: 'regen', dura: 150, desc: 'Sempre é aniversário de alguém.' });
poc('tonico_estrada', 'Tônico de estrada', [150, 240, 190], { cura: 20, efeito: 'agilidade', efeito2: 'regen', dura: 60, rar: 1, preco: 60, desc: 'Para quem errou o caminho e insiste.' });
poc('frasco_mare', 'Frasco da maré', [90, 200, 240], { cura: 70, limpa: 1, rar: 1, preco: 65, desc: 'Lava por dentro. Tem gosto de domingo na praia.' });
poc('pocao_muralha', 'Poção da muralha', [200, 180, 140], { efeito: 'defesa', efeito2: 'escudo', forca: 60, dura: 40, rar: 2, preco: 110, desc: 'Uma muralha inteira, em dose única.' });
poc('pocao_aurora', 'Poção da aurora', [160, 250, 220], { cura: 90, mana: 90, rar: 2, preco: 130, desc: 'Agite até ela mudar de cor. Depois pare de olhar e beba.' });
poc('pocao_brasa', 'Gole de brasa', [255, 110, 50], { cura: 30, efeito: 'forca', dura: 90, rar: 2, preco: 95, desc: 'A garganta reclama. O braço agradece.' });
