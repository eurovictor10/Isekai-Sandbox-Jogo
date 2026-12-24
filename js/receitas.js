// Isekai Sandbox — economia: receitas, estações, lojas, bigorna, runas, uso de itens, baús com abertura animada e vasos. Estende o global RPG.
'use strict';
/* COMO LER
   Reg.receita = [{ sai, n, de: [[chave, n], ...], em: null|'bancada'|'forno'|'bigorna'|'caldeirao'|'runas', nivel, cat }]
     'tronco' e 'erva' valem por qualquer um do grupo.
   RPG.estacoes() → Set com as estações perto · RPG.receitas(estacoes?) → as que dá para fazer ali
   RPG.avalia(r) → { ok, max, nivel, lugar, falta: [[k, tem, pede]] }
   RPG.fabrica(r, n) → true se fez
   RPG.loja(tipo, reino) → [{ item, preco, n, rar, espaco? }] (muda a cada dia) · RPG.lojaInfo(tipo, reino) → { nome, fala }
   RPG.compra(oferta | chave, n) · RPG.vende(indice, n) · RPG.precoVenda(espaco, n)
   RPG.custoMelhora(espaco) → { de, moedas } ou null no máximo · RPG.melhora(espaco, perfeito)
   RPG.RUNAS · RPG.custoRuna(espaco, runa) · RPG.encanta(espaco, runa)
   RPG.abreBau(marca) · RPG.bauAberto(marca) · Telas próprias: G.abre('forja', { modo: 'bigorna'|'runas' }) e G.abre('bau', { x, y, z }) */
(() => {
const R = RPG, temFx = () => typeof Fx !== 'undefined', jogador = () => R.G.player, criativo = () => R.G.modo === 'criativo';

// ================= receitas =================
let em = null, cat = 'blocos';
const r = (sai, n, de, nivel) => {                                             // de: 'chave quantidade chave quantidade'
  const p = de.split(' '), L = []; for (let i = 0; i < p.length; i += 2) L.push([p[i], +p[i + 1]]);
  Reg.receita.push({ sai, n, de: L, em, nivel: nivel || 1, cat });
};
const onde = (e, c, f) => { em = e; cat = c; f(); };
// --- com as mãos ---
onde(null, 'materiais', () => {
  r('graveto', 4, 'tabua 2'); r('graveto', 2, 'bambu 1'); r('pergaminho', 3, 'trigo_item 3'); r('lingote_ouro', 9, 'bloco_ouro 1');
  r('lingote_mitril', 9, 'bloco_mitril 1');
});
onde(
  null, 'blocos', () => {
    r('tabua', 4, 'tronco 1'); r('tabua_cerejeira', 4, 'cerejeira 1'); r('tabua_escura', 4, 'pinheiro 1'); r('tabua_escura', 4, 'tronco_umbral 1');
    r('tabua_clara', 4, 'betula 1'); r('tabua_clara', 4, 'palmeira 1');
  r('caminho', 2, 'terra 2'); r('feno', 1, 'trigo_item 6'); r('petalas', 4, 'folha_cerejeira 1'); r('folhas_caidas', 4, 'folha_rubra 1');
  r('musgo', 2, 'terra 2 erva 1');
});
onde(null, 'moveis', () => r('bancada', 1, 'tabua 4'));
onde(null, 'luzes', () => { r('tocha', 4, 'graveto 1 carvao 1'); r('tocha', 2, 'graveto 1 geleia 1'); });
onde(null, 'comidas', () => { r('onigiri', 2, 'arroz 3'); r('sashimi', 1, 'peixe_cru 2 arroz 1', 4); });
// --- bancada: madeira, pano, pedra trabalhada ---
onde('bancada', 'ferramentas', () => {
  r('picareta_madeira', 1, 'tabua 3 graveto 2'); r('machado_madeira', 1, 'tabua 3 graveto 2'); r('picareta_pedra', 1, 'rocha 3 graveto 2');
  r('machado_pedra', 1, 'rocha 3 graveto 2');
});
onde('bancada', 'armas', () => {
  r('espada_madeira', 1, 'tabua 2 graveto 1'); r('arco_madeira', 1, 'graveto 4 couro 1'); r('cajado_aprendiz', 1, 'graveto 3 ponta_azul 1');
  r('cajado_aprendiz', 1, 'graveto 3 geleia 4'); r('grimorio_pactos', 1, 'pergaminho 6 couro 2 essencia_sombra 1', 4);
});
onde('bancada', 'armaduras', () => {
  r('escudo_carvalho', 1, 'tabua 5 lingote_ferro 1'); r('capa_viajante', 1, 'la_nuvem 3 couro 1', 2);
  r('capa_real', 1, 'pano_azul 4 lingote_ouro 2 seda 3', 14); r('capa_sombra', 1, 'seda 6 essencia_sombra 10 eter 3', 24);
});
onde('bancada', 'moveis', () => {
  r('bau', 1, 'tabua 8'); r('barril', 1, 'tabua 5 lingote_ferro 1'); r('caixote', 1, 'tabua 6'); r('estante', 1, 'tabua 6 pergaminho 3');
  r('cama', 1, 'tabua 3 la_nuvem 3'); r('cama', 1, 'tabua 3 pano_branco 3'); r('cerca', 3, 'tabua 2 graveto 2');
  r('escada_mao', 3, 'graveto 7'); r('vaso', 1, 'argila 3'); r('noren', 2, 'pano_azul 1 graveto 1'); r('tapete', 4, 'pano_vermelho 1');
  r('quadro_missoes', 1, 'tabua 6 pergaminho 4 lingote_cobre 1', 3); r('helice', 2, 'pano_branco 1 graveto 4');
});
onde('bancada', 'moveis', () => {
  r('forno', 1, 'rocha 8'); r('bigorna', 1, 'lingote_ferro 6 rocha 4', 2); r('caldeirao', 1, 'lingote_ferro 5 erva 3', 2);
  r('mesa_runas', 1, 'pedra_lisa 6 eter 1 pergaminho 3', 5);
});
onde('bancada', 'blocos', () => {
  r('cantaria', 4, 'rocha 4'); r('pedra_lisa', 2, 'rocha 2'); r('cantaria_musgo', 2, 'cantaria 2 musgo 1'); r('cantaria_rachada', 2, 'cantaria 2');
  r('calcamento', 4, 'cascalho 2 rocha 2'); r('marmore_polido', 2, 'marmore 2'); r('coluna', 2, 'marmore 3');
  r('tijolo_branco', 4, 'marmore 2 areia 2'); r('piso_xadrez', 4, 'marmore 2 basalto 2'); r('reboco', 4, 'areia 2 argila 2');
  r('enxaimel', 4, 'reboco 4 tabua 2'); r('arenito_liso', 4, 'arenito_c 4'); r('arenito_entalhado', 2, 'arenito_liso 2');
  r('azulejo_safira', 4, 'argila 3 flor_azul 1'); r('tijolo_gelo', 4, 'gelo 4'); r('tijolo_umbral', 4, 'basalto 3 essencia_sombra 1');
  r('tijolo_rubro', 4, 'rocha_rubra 4'); r('tijolo_astral', 4, 'pedra_astral 4'); r('tatame', 3, 'trigo_item 6');
  r('laca', 4, 'tabua_escura 4 flor_vermelha 1'); r('shoji', 3, 'tabua 2 pergaminho 2'); r('janela', 2, 'tabua 3 vidro 1'); r('estatua', 1, 'marmore 3', 5);
  r('concreto', 6, 'cascalho 3 areia 3'); r('asfalto', 6, 'cascalho 4 carvao 2'); r('asfalto_faixa', 2, 'asfalto 2 flor_branca 1');
});
onde(
  'bancada', 'blocos', () => {
    for (const [k, m] of [['pedra', 'cantaria'], ['madeira', 'tabua'], ['branca', 'marmore_polido']]) r(`escada_${k}_0`, 4, `${m} 3`);
    for (const [k, m] of [['pedra', 'cantaria'], ['madeira', 'tabua'], ['branca', 'marmore_polido'], ['escura', 'tabua_escura']]) r('laje_' + k, 4, m + ' 2');
  const T = {
    azul: 'argila 4 flor_azul 1', vermelha: 'argila 4 flor_vermelha 1', preta: 'argila 4 carvao 1', verde: 'argila 4 musgo 1', cobre: 'lingote_cobre 2',
    neve: 'argila 4 neve 1', palha: 'trigo_item 6'
  };
  for (const k in T) { r(`telha_${k}_0`, 6, T[k]); r('telha_' + k, 2, `telha_${k}_0 2`); }
});
onde('bancada', 'tecidos', () => {
  r('pano_branco', 2, 'la_nuvem 1'); r('pano_branco', 1, 'seda 2');
  for (const [k, f] of [
    ['vermelho', 'flor_vermelha 1'], ['azul', 'flor_azul 1'], ['dourado', 'flor_amarela 1'], ['roxo', 'lavanda 1'], ['verde', 'flor_amarela 1 flor_azul 1']
  ]) r('pano_' + k, 3, 'pano_branco 3 ' + f);
  for (const [k, p, m] of [
    ['solaria', 'azul', 'lingote_ouro 1'], ['sylva', 'verde', 'folha_lume 2'], ['forja', 'dourado', 'engrenagem_item 1'], ['nivea', 'branco', 'pele_boreal 1'],
    ['miragem', 'dourado', 'azulejo_safira 1'], ['hana', 'vermelho', 'folha_cerejeira 3']]) r('estandarte_' + k, 1, `pano_${p} 2 graveto 1 ${m}`);
});
onde('bancada', 'luzes', () => {
  r('lanterna_papel', 2, 'pergaminho 2 graveto 1 carvao 1'); r('lanterna_azul', 2, 'pergaminho 2 graveto 1 lirio_lua 1');
  r('lampiao', 2, 'latao_item 1 vidro 1 carvao 1'); r('lanterna_abobora', 1, 'trigo_item 4 tocha 1');
});
onde('bancada', 'especiais', () => r('planador', 1, 'pano_branco 4 graveto 6 couro 2', 3));
// --- fornalha: metal, vidro, barro e comida ---
onde('forno', 'materiais', () => {
  r('carvao', 2, 'tronco 1'); r('lingote_cobre', 1, 'cobre_bruto 2 carvao 1'); r('lingote_ferro', 1, 'ferro_bruto 2 carvao 1');
  r('lingote_prata', 1, 'prata_bruta 2 carvao 1', 5); r('lingote_ouro', 1, 'ouro_bruto 2 carvao 1', 8);
  r('lingote_mitril', 1, 'mitril_bruto 3 carvao 2', 14); r('latao_item', 2, 'lingote_cobre 2 areia 1 carvao 1', 4);
});
onde('forno', 'blocos', () => {
  r('vidro', 2, 'areia 2 carvao 1'); r('vitral', 3, 'vidro 3 flor_vermelha 1 flor_azul 1'); r('tijolo', 4, 'argila 4 carvao 1');
  r('azulejo_metro', 4, 'argila 4 flor_branca 1'); r('janela_escura', 2, 'vidro 2 carvao 1'); r('gelo_azul', 1, 'gelo 4');
  r('obsidiana', 1, 'basalto 4 carvao 4', 12);
});
onde('forno', 'comidas', () => {
  r('pao', 1, 'trigo_item 3'); r('carne_assada', 1, 'carne_crua 1'); r('peixe_assado', 1, 'peixe_cru 1'); r('torta_frutas', 1, 'trigo_item 3 maca 3', 3);
  r('dango', 3, 'arroz 3 folha_cerejeira 1', 3); r('bolo_mel', 2, 'trigo_item 4 mel_lume 1 maca 1', 7);
  r('banquete', 1, 'carne_assada 2 torta_frutas 1 pao 2 sashimi 1', 20);
});
// --- bigorna: tudo que se faz no martelo ---
onde('bigorna', 'ferramentas', () => {
  r('picareta_ferro', 1, 'lingote_ferro 3 graveto 2'); r('machado_ferro', 1, 'lingote_ferro 3 graveto 2');
  r('picareta_mitril', 1, 'lingote_mitril 3 couro 2', 15); r('machado_mitril', 1, 'lingote_mitril 3 couro 2', 15);
});
onde('bigorna', 'armas', () => {
  r('espada_ferro', 1, 'lingote_ferro 3 couro 1'); r('lanca_ferro', 1, 'lingote_ferro 2 graveto 3'); r('adagas_ferro', 1, 'lingote_ferro 2 couro 1');
  r('martelo_ferro', 1, 'lingote_ferro 5 graveto 2', 3); r('pistola_cobre', 1, 'lingote_cobre 5 engrenagem_item 1', 2);
  r('katana_ferro', 1, 'lingote_ferro 4 seda 2', 5); r('montante_ferro', 1, 'lingote_ferro 7 couro 2', 6);
  r('pistola_vapor', 1, 'latao_item 5 engrenagem_item 4 nucleo_vapor 1', 11); r('martelo_vapor', 1, 'latao_item 6 lingote_ferro 4 nucleo_vapor 1', 12);
  r('espada_solar', 1, 'lingote_ouro 4 lingote_prata 4 po_estelar 1', 13); r('lanca_aurora', 1, 'lingote_ouro 3 lingote_prata 4 po_estelar 1', 13);
  r('katana_sakura', 1, 'lingote_prata 5 folha_cerejeira 12 seda 4 eter 1', 14); r('adagas_sombra', 1, 'lingote_prata 3 essencia_sombra 8', 13);
  r('espada_mitril', 1, 'lingote_mitril 4 couro 2', 16); r('katana_oni', 1, 'lingote_mitril 4 rubi 4 essencia_sombra 8', 24);
  r('montante_colosso', 1, 'lingote_mitril 5 eter 4 runa 6', 25); r('lanca_boreal', 1, 'lingote_mitril 4 pele_boreal 4 cristal_azul 3 eter 2', 25);
  r('adagas_vendaval', 1, 'lingote_mitril 3 pena_grifo 5 eter 3', 25); r('martelo_vulcao', 1, 'lingote_mitril 5 rubi 5 nucleo_vapor 2', 26);
  r('canhao_tita', 1, 'lingote_mitril 4 nucleo_vapor 4 engrenagem_item 12', 27);
  r('katana_lua', 1, 'lingote_mitril 8 po_estelar 10 lirio_lua 6 escama_dragao 2', 36); r('lanca_carmesim', 1, 'lingote_mitril 8 rubi 10 escama_dragao 3', 38);
  r('montante_dragao', 1, 'lingote_mitril 10 escama_dragao 8 rubi 6', 40);
  r('canhao_estrela', 1, 'lingote_mitril 8 nucleo_vapor 6 po_estelar 12 chip_eco 2', 40);
  r('adagas_ruido', 1, 'lingote_mitril 6 chip_eco 5 essencia_sombra 12', 39);
});
const conjunto = (c, q, nivel, e) => onde(e, 'armaduras', () => {
  for (const [p, f] of [['cabeca', .7], ['corpo', 1.3], ['botas', .6]]) r(
    `${p}_${c}`, 1, q.map(([k, n]) => `${k} ${Math.max(1, Math.round(n * f))}`).join(' '), nivel);
});
conjunto('couro', [['couro', 5]], 1, 'bancada'); conjunto('mago', [['pano_azul', 4], ['seda', 2]], 3, 'bancada');
conjunto('lume', [['folha_lume', 8], ['couro', 3], ['seda', 3]], 9, 'bancada'); conjunto('ferro', [['lingote_ferro', 5]], 3, 'bigorna');
conjunto('ronin', [['lingote_ferro', 4], ['pano_vermelho', 3], ['couro', 2]], 8, 'bigorna');
conjunto('boreal', [['pele_boreal', 4], ['lingote_prata', 3], ['ponta_azul', 3]], 16, 'bigorna');
conjunto('vapor', [['latao_item', 6], ['engrenagem_item', 4], ['nucleo_vapor', 1]], 17, 'bigorna');
conjunto('solar', [['lingote_prata', 6], ['lingote_ouro', 4], ['pano_azul', 1]], 19, 'bigorna');
conjunto('umbral', [['lingote_mitril', 4], ['essencia_sombra', 10], ['eter', 2]], 27, 'bigorna');
conjunto('draconico', [['escama_dragao', 4], ['lingote_mitril', 4], ['rubi', 2]], 31, 'bigorna');
onde('bigorna', 'armaduras', () => {
  r('escudo_solar', 1, 'lingote_prata 5 lingote_ouro 4 po_estelar 1', 15); r('escudo_boreal', 1, 'lingote_prata 5 cristal_azul 4 pele_boreal 2', 16);
  r('escudo_umbral', 1, 'lingote_mitril 5 essencia_sombra 10 eter 2', 25);
});
onde('bigorna', 'materiais', () => { r('engrenagem_item', 3, 'latao_item 1', 2); r('nucleo_vapor', 1, 'latao_item 3 vidro 1 eter 1', 9); });
onde('bigorna', 'blocos', () => {
  r('latao', 2, 'latao_item 1'); r('latao_rebite', 2, 'latao 2'); r('cobre', 2, 'lingote_cobre 1'); r('cobre_velho', 2, 'cobre 2 musgo 1');
  r('ferro_placa', 2, 'lingote_ferro 1'); r('engrenagem', 2, 'engrenagem_item 2 latao 1'); r('cano', 4, 'lingote_cobre 1'); r('grade', 4, 'lingote_ferro 1');
  r('grade_ferro', 6, 'lingote_ferro 2'); r('corrente', 4, 'lingote_ferro 1'); r('manometro', 1, 'latao 1 vidro 1 engrenagem_item 1');
  r('caldeira', 1, 'latao_rebite 2 carvao 4'); r('friso_dourado', 4, 'lingote_ouro 1'); r('bloco_ouro', 1, 'lingote_ouro 9');
  r('bloco_mitril', 1, 'lingote_mitril 9', 14);
});
onde('bigorna', 'luzes', () => { r('poste_luz', 1, 'lingote_ferro 1 vidro 1 carvao 1'); r('braseiro', 1, 'lingote_ferro 3 carvao 2'); });
onde('bigorna', 'veiculos', () => {
  r('chave_moto', 1, 'engrenagem_item 10 latao_item 8 nucleo_vapor 2 couro 4', 10); r('motor_eter', 1, 'nucleo_vapor 2 latao_item 4 eter 3', 18);
  r('chave_aeronave', 1, 'motor_eter 2 tabua 40 pano_branco 16 engrenagem_item 12', 26);
  r('chave_mecha', 1, 'motor_eter 2 lingote_mitril 8 engrenagem_item 24 nucleo_vapor 4', 30);
});
// --- caldeirão ---
onde('caldeirao', 'pocoes', () => {
  r('pocao_vida', 1, 'erva 3 geleia 1'); r('pocao_mana', 1, 'lirio_lua 1 geleia 1'); r('pocao_mana', 1, 'cogumelo_lume 2 geleia 1');
  r('antidoto', 1, 'erva 2 carvao 1'); r('pocao_forca', 1, 'presa 2 flor_vermelha 2', 4); r('pocao_pedra', 1, 'osso_item 2 rocha 4 geleia 1', 4);
  r('pocao_vento', 1, 'la_nuvem 2 flor_azul 2', 4); r('pocao_seiva', 1, 'folha_lume 3 erva 2', 6); r('pocao_barreira', 1, 'ponta_azul 2 po_estelar 1', 8);
  r('pocao_vida_g', 1, 'pocao_vida 3 rubi 1', 12); r('pocao_mana_g', 1, 'pocao_mana 3 eter 1', 12);
  r('elixir_veu', 1, 'pocao_vida_g 1 pocao_mana_g 1 po_estelar 2 escama_dragao 1', 28); r('cha_esquecer', 1, 'lavanda 6 lirio_lua 3 essencia_sombra 10', 8);
});
onde('caldeirao', 'comidas', () => {
  r('sopa_cogumelo', 1, 'cogumelo 3'); r('cha_lavanda', 2, 'lavanda 3'); r('ramen', 1, 'trigo_item 2 carne_crua 1 cogumelo 1', 3);
  r('ensopado', 1, 'carne_crua 2 cogumelo 2 erva 1', 5); r('mel_lume', 1, 'flor_amarela 3 cogumelo_lume 1', 4);
});
// --- mesa de runas ---
onde('runas', 'materiais', () => { r('runa_vazia', 2, 'pedra_lisa 2 eter 1', 5); r('po_estelar', 1, 'eter 1 cristal_rosa 1', 10); });
onde('runas', 'ferramentas', () => {
  r('picareta_eter', 1, 'eter 6 lingote_mitril 2 po_estelar 2', 28); r('machado_eter', 1, 'eter 6 lingote_mitril 2 po_estelar 2', 28);
});
onde('runas', 'armas', () => {
  r('cajado_lume', 1, 'arvore_lume 3 folha_lume 6 eter 2', 12); r('arco_sylva', 1, 'arvore_lume 4 seda 4 folha_lume 4', 12);
  r('grimorio_lunar', 1, 'pergaminho 10 lirio_lua 4 couro 3 eter 2', 13); r('cajado_tempestade', 1, 'lingote_mitril 3 eter 5 nucleo_vapor 1 po_estelar 2', 25);
  r('grimorio_abissal', 1, 'pergaminho 12 rubi 4 essencia_sombra 12 couro 4', 25);
  r('arco_astral', 1, 'lingote_mitril 3 po_estelar 6 eter 4', 26); r('arco_fenix', 1, 'lingote_mitril 5 rubi 8 pena_grifo 8 escama_dragao 2', 38);
  r('cajado_nerine', 1, 'lingote_mitril 5 po_estelar 12 eter 10 cristal_rosa 6', 40); r('grimorio_sem_nome', 1, 'pergaminho 20 chip_eco 6 eter 10', 40);
});
conjunto('astral', [['po_estelar', 8], ['eter', 6], ['seda', 6], ['chip_eco', 1]], 40, 'runas');
onde('runas', 'acessorios', () => {
  r('anel_vida', 1, 'lingote_prata 2 geleia 6', 4); r('anel_mana', 1, 'lingote_prata 2 ponta_azul 4', 4); r('anel_brisa', 1, 'lingote_prata 2 la_nuvem 4', 5);
  r('anel_furia', 1, 'lingote_ouro 2 rubi 1 presa 6', 13); r('anel_gatuno', 1, 'lingote_ouro 2 essencia_sombra 6', 13);
  r('anel_runico', 1, 'lingote_ouro 2 eter 2 runa_vazia 2', 14);
  r('anel_eter', 1, 'lingote_mitril 2 eter 5', 24); r('anel_coracao', 1, 'lingote_mitril 2 rubi 5', 24); r('amuleto_presa', 1, 'presa 5 couro 1');
  r('amuleto_guia', 1, 'lingote_prata 2 vidro 1 pergaminho 2', 5); r('amuleto_sol', 1, 'lingote_ouro 4 po_estelar 2', 14);
  r('amuleto_engrenagem', 1, 'latao_item 4 engrenagem_item 6 vidro 1', 13); r('amuleto_abismo', 1, 'lingote_mitril 2 rubi 4 essencia_sombra 10', 26);
  r('amuleto_estrela', 1, 'lingote_mitril 4 po_estelar 14 chip_eco 2', 40);
});
onde('runas', 'luzes', () => {
  r('luz_cristal', 2, 'cristal_azul 1 vidro 1'); r('neon_rosa', 2, 'vidro 2 cristal_rosa 1', 6); r('neon_ciano', 2, 'vidro 2 cristal_azul 1', 6);
  r('letreiro_a', 1, 'neon_rosa 1 concreto 1', 6); r('letreiro_b', 1, 'neon_ciano 1 concreto 1', 6); r('janela_acesa', 2, 'janela_escura 2 lampiao 1', 6);
});
onde('runas', 'blocos', () => {
  r('runa', 2, 'cantaria 2 ponta_azul 1'); r('runa_rubra', 2, 'tijolo_rubro 2 rubi 1'); r('altar', 1, 'marmore_polido 4 runa_vazia 2', 8);
  r('maquina', 1, 'ferro_placa 4 neon_ciano 1 pocao_mana 2', 12);
  for (const [k, c] of [['azul', 'azul'], ['rosa', 'rosa'], ['roxo', 'roxa']]) r('cristal_' + k, 1, `ponta_${c} 4`);
});
onde('runas', 'especiais', () => {
  r('pergaminho_volta', 2, 'pergaminho 2 eter 1', 3); r('apito_grifo', 1, 'pena_grifo 3 lingote_ouro 2 po_estelar 1', 15);
  r('sino_dragao', 1, 'escama_dragao 10 lingote_ouro 8 eter 8 rubi 4', 34);
});

// ================= fabricar =================
// altar também serve de mesa
const ESTACAO = { bancada: 'bancada', forno: 'forno', bigorna: 'bigorna', caldeirao: 'caldeirao', runas: 'runas', altar: 'runas' };
R.estacoes = () => {
  const S = new Set(), P = jogador(), W = R.G.world, X = Math.floor(P.x), Y = Math.floor(P.y), Z = Math.floor(P.z);
  for (let y = -2; y <= 3; y++) for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) {
    const b = W.get(X + x, Y + y, Z + z); if (b > 0 && ESTACAO[BLOCKS[b].uso]) S.add(ESTACAO[BLOCKS[b].uso]);
  }
  return S;
};
const temEst = (E, k) => !k || !E || (E.has ? E.has(k) : Array.isArray(E) ? E.includes(k) : E === k);
R.receitas = E => { const S = E === undefined ? R.estacoes() : E; return Reg.receita.filter(q => ID[q.sai] !== undefined && temEst(S || [], q.em)); };
R.avalia = (q, E) => {
  const P = jogador(), nivel = (P.nivel || 1) >= (q.nivel || 1), lugar = criativo() || temEst(E || R.estacoes(), q.em), falta = []; let max = 99;
  if (!criativo()) for (const [k, n] of q.de) { const t = P.bag.count(k); max = Math.min(max, Math.floor(t / n)); if (t < n) falta.push([k, t, n]); }
  return { ok: nivel && lugar && max > 0, max, nivel, lugar, falta };
};
R.fabrica = (q, n = 1) => {
  const P = jogador(), a = R.avalia(q), id = ID[q.sai]; if (id === undefined) return false; n = Math.min(n, a.max); if (!a.ok || n < 1) return false;
  if (!criativo()) for (const [k, m] of q.de) P.bag.take(k, m * n);
  if (R.passiva('sucata') && !criativo()) for (let i = 0; i < n; i++) if (Math.random() < .25) {
    const [k] = q.de[Math.random() * q.de.length | 0];
    if (k !== 'tronco' && k !== 'erva') { P.bag.add(k, 1); R.G.aviso('Nada se perde: +1 ' + thing(ID[k]).name, 'bom'); }
  }
  const it = thing(id); if (id >= 256 && maxStack(id) === 1) for (let i = 0; i < n * (q.n || 1); i++) guardaOuSolta(R.sorteiaItem(q.sai));
  else { const s = P.bag.add(id, n * (q.n || 1)); if (s) R.G.ents.solta(id, s, P.x, P.y + 1, P.z); }
  R.som('forja'); if (it.tipo && it.tipo !== 'material') R.xp((2 + (it.rar || 0) * 8) * n); Bus.emit('fabricou', q.sai, n * (q.n || 1)); return true;
};
const guardaOuSolta = s => { const P = jogador(); if (R.guarda(P.bag, s)) return true; R.soltaUm(s, P.x, P.y + 1, P.z); return false; };

// ================= lojas =================
// itens: sempre à venda [chave, estoque]. pecas: classes ou partes que entram no rodízio do dia
const LOJAS = {
  geral: {
    nome: 'Armazém', fala: 'Se não tem aqui, tem ali atrás. Se não tem ali atrás, tem amanhã.',
    itens: [
      'tocha', 'pocao_vida', 'pao', 'maca', 'pergaminho', 'couro', 'graveto', 'carvao', 'vidro', 'bancada', 'bau', 'lampiao', 'pergaminho_volta',
        'capa_viajante',
      'pocao_vida_g', 'pocao_mana_g']
  },
  armas: {
    nome: 'Armeiro', fala: 'Essa aí? Só tem fio dos dois lados.',
    itens: ['espada_ferro', 'lanca_ferro', 'adagas_ferro', 'arco_madeira', 'martelo_ferro', 'katana_ferro', 'montante_ferro', 'escudo_carvalho'],
    pecas: i => i.tipo === 'arma' || i.parte === 'escudo', n: 3
  },
  ferraria: {
    nome: 'Ferraria', fala: 'Cuidado com a bigorna. Ela não se mexe por ninguém.',
    itens: ['lingote_ferro', 'lingote_cobre', 'lingote_prata', 'carvao', 'picareta_ferro', 'machado_ferro', 'espada_ferro', 'cabeca_ferro', 'corpo_ferro',
      'botas_ferro', 'lingote_ouro', 'lingote_mitril'],
    pecas: i => i.tipo === 'arma' && !i.mana || i.parte === 'escudo', n: 2
  },
  pocoes: {
    nome: 'Boticário', fala: 'O gosto é ruim de propósito. É assim que se sabe que funciona.',
    itens: ['pocao_vida', 'pocao_mana', 'antidoto', 'pocao_forca', 'pocao_pedra', 'pocao_vento', 'pocao_seiva', 'pocao_barreira', 'pocao_vida_g', 'pocao_mana_g'
    ]
  },
  alquimia: { nome: 'Alquimia', fala: 'Não respire muito perto do verde. Nem do roxo.', itens: [
    'pocao_vida', 'pocao_mana', 'antidoto', 'pocao_seiva', 'pocao_barreira', 'geleia', 'lirio_lua', 'cogumelo_lume', 'mel_lume', 'essencia_sombra', 'eter',
    'pocao_vida_g', 'pocao_mana_g', 'cha_esquecer'] },
  itens: {
    nome: 'Variedades', fala: 'Tudo usado uma vez só. Pelo menos uma.',
    itens: ['tocha', 'pocao_vida', 'pocao_mana', 'pao', 'pergaminho', 'planador', 'pergaminho_volta', 'escada_mao', 'lanterna_papel', 'lampiao', 'capa_viajante'
    ],
    pecas: i => i.tipo === 'acessorio', n: 1
  },
  comida: {
    nome: 'Barraca de comida', fala: 'Come primeiro, pergunta depois.',
    itens: ['pao', 'maca', 'carne_assada', 'peixe_assado', 'torta_frutas', 'trigo_item', 'arroz', 'sopa_cogumelo']
  },
  peixe: { nome: 'Peixaria', fala: 'Fresco? Ele piscou para mim agora há pouco.', itens: ['peixe_cru', 'peixe_assado', 'sashimi', 'arroz', 'alga'] },
  estalagem: {
    nome: 'Estalagem', fala: 'Quarto, sopa e silêncio. Escolha dois.',
    itens: ['sopa_cogumelo', 'ensopado', 'pao', 'carne_assada', 'cha_lavanda', 'bolo_mel', 'pergaminho_volta', 'pocao_vida', 'pocao_vida_g']
  },
  magia: {
    nome: 'Casa do Véu', fala: 'Não toque no que estiver flutuando. Nem no que estiver quase.',
    itens: ['cajado_aprendiz', 'pocao_mana', 'pocao_mana_g', 'runa_vazia', 'eter', 'pergaminho', 'pergaminho_volta', 'cabeca_mago', 'corpo_mago', 'botas_mago',
      'cha_esquecer'],
    pecas: i => i.mana > 0 && i.tipo === 'arma', n: 2
  },
  livros: {
    nome: 'Livraria', fala: 'Este aqui mordeu o último dono, mas de leve.',
    itens: ['pergaminho', 'estante', 'grimorio_pactos', 'pergaminho_volta', 'runa_vazia', 'estrela_saber'], pecas: i => i.classe === 'grimorio', n: 1
  },
  roupas: {
    nome: 'Alfaiataria', fala: 'O segredo é fingir que o rasgo é estilo.',
    itens: [
      'cabeca_couro', 'corpo_couro', 'botas_couro', 'capa_viajante', 'pano_branco', 'pano_vermelho', 'pano_azul', 'pano_dourado', 'pano_roxo', 'pano_verde',
      'tapete'],
    pecas: i => i.tipo === 'armadura' && i.parte !== 'escudo' || i.parte === 'capa', n: 3
  },
  joias: {
    nome: 'Joalheria', fala: 'Brilha mais do lado de fora. Aqui dentro tem concorrência.',
    itens: ['anel_vida', 'anel_mana', 'anel_brisa', 'amuleto_guia', 'rubi', 'po_estelar', 'lingote_ouro'],
    pecas: i => i.parte === 'anel' || i.parte === 'amuleto', n: 3
  },
  pecas: {
    nome: 'Peças e parafusos', fala: 'Sobrou um parafuso? Então está quase certo.',
    itens: ['engrenagem_item', 'latao_item', 'lingote_cobre', 'lingote_ferro', 'nucleo_vapor', 'cano', 'manometro', 'caldeira', 'pistola_cobre'],
    pecas: i => i.classe === 'pistola' || i.classe === 'martelo' || i.conj === 'vapor', n: 2
  },
  guilda: {
    nome: 'Balcão da guilda', fala: 'Volte vivo. A papelada de quem não volta é enorme.',
    itens: ['pocao_vida', 'pocao_mana', 'pocao_forca', 'antidoto', 'pergaminho_volta', 'tocha', 'picareta_ferro', 'carne_assada', 'cha_esquecer',
      'pocao_vida_g', 'pocao_mana_g'],
    pecas: i => R.ondeDe(i) !== '', n: 2
  },
  conveniencia: {
    nome: 'Loja 24 horas', sub: 'Eco, saída sul', fala: 'Obrigado pela preferência. Obrigado pela preferência. Obrigado pela preferência.',
    itens: [
      'onigiri', 'ramen', 'sashimi', 'dango', 'cha_lavanda', 'pocao_vida', 'pocao_vida_g', 'pocao_mana_g', 'pocao_barreira', 'pergaminho_volta', 'chip_eco',
        'neon_rosa',
      'neon_ciano', 'letreiro_a', 'letreiro_b', 'maquina', 'asfalto_faixa'],
    pecas: i => i.parte === 'anel' || i.parte === 'amuleto', n: 1
  },
  fim_da_estrada: {
    nome: 'Tenda do fim da estrada', sub: 'Abismo Rubro', fala: 'O estoque é pequeno, o calor é grande e devolução só se você voltar.',
    itens: [
      'pocao_vida', 'pocao_vida_g', 'pocao_mana_g', 'antidoto', 'pocao_barreira', 'pocao_forca', 'pocao_pedra', 'elixir_veu', 'carne_assada', 'ensopado',
        'rubi',
      'lingote_mitril', 'obsidiana', 'runa_rubra', 'pergaminho_volta'],
    pecas: i => i.tipo === 'arma' || i.tipo === 'armadura', n: 3
  },
};
// fora de Auren, o armazém comum vira outra coisa
const DE_FORA = { eco: 'conveniencia', abismo: 'fim_da_estrada' };
const APELIDO = {
  mercador: 'geral', ferreiro: 'ferraria', alquimista: 'alquimia', estalajadeiro: 'estalagem', engenheiro: 'pecas', marinheiro: 'peixe', curandeiro: 'pocoes',
  sabio: 'livros', monge: 'magia', ferramentas: 'ferraria', armaduras: 'roupas', taverna: 'estalagem', armazem: 'geral'
};
// O que cada reino tem de seu
const TERRA = {
  solaria: {
    comida: ['torta_frutas', 'bolo_mel'], roupas: ['cabeca_solar', 'corpo_solar', 'botas_solar', 'capa_real'], armas: ['espada_solar', 'escudo_solar'],
    geral: ['estandarte_solaria', 'telha_azul_0']
  },
  hana: {
    comida: ['onigiri', 'dango', 'ramen', 'sashimi'], roupas: ['cabeca_ronin', 'corpo_ronin', 'botas_ronin'], armas: ['katana_ferro', 'katana_sakura'],
    geral: ['arroz', 'lanterna_papel', 'estandarte_hana', 'tatame', 'shoji']
  },
  sylva: {
    comida: ['mel_lume', 'cha_lavanda', 'sopa_cogumelo'], roupas: ['cabeca_lume', 'corpo_lume', 'botas_lume'], armas: ['arco_sylva', 'cajado_lume'],
    geral: ['folha_lume', 'lanterna_azul', 'estandarte_sylva']
  },
  nivea: {
    comida: ['ensopado', 'cha_lavanda'], roupas: ['cabeca_boreal', 'corpo_boreal', 'botas_boreal'], armas: ['lanca_ferro', 'escudo_boreal'],
    geral: ['pele_boreal', 'la_nuvem', 'cama', 'estandarte_nivea']
  },
  forja: {
    comida: ['ensopado', 'carne_assada'], roupas: ['cabeca_vapor', 'corpo_vapor', 'botas_vapor'], armas: ['pistola_cobre', 'pistola_vapor', 'martelo_vapor'],
    geral: ['engrenagem_item', 'latao_item', 'estandarte_forja']
  },
  miragem: {
    comida: ['cha_lavanda', 'maca'], roupas: ['pano_dourado', 'capa_viajante', 'tapete'], armas: ['adagas_ferro', 'adagas_sombra'],
    geral: ['azulejo_safira', 'arenito_entalhado', 'vitral', 'estandarte_miragem']
  },
  zefira: {
    comida: ['peixe_assado', 'torta_frutas'], roupas: ['capa_viajante', 'botas_lume'], armas: ['arco_madeira', 'lanca_aurora'],
    geral: ['planador', 'pena_grifo', 'la_nuvem', 'pocao_vento']
  },
};
const NIVEL_RAR = [1, 1, 8, 20, 34], ofertas = new Map(); let dosDias = -1;
R.lojaInfo = (tipo, reino) => {
  let k = LOJAS[tipo] ? tipo : APELIDO[tipo] || 'geral'; if (k === 'geral' && R.G) k = DE_FORA[DIMS[R.G.dim].key] || k;
  return { tipo: k, nome: LOJAS[k].nome, fala: LOJAS[k].fala, reino, sub: LOJAS[k].sub };
};
// Lista do dia. O rodízio usa a semente do mundo, o dia, o reino e o tipo: voltar amanhã compensa
R.loja = (tipo, reino = 'solaria') => {
  const G = R.G, k = R.lojaInfo(tipo).tipo, T = LOJAS[k], E = TERRA[reino] || {}, nv = G.player.nivel || 1;
  if (dosDias !== G.dias) { ofertas.clear(); dosDias = G.dias; } const ch = k + reino + NIVEL_RAR.filter(q => nv >= q).length; let L = ofertas.get(ch);
  if (L) return L.filter(o => o.n > 0);
  const rng = rngOf(hash3((G.world && G.world.seed || 7) | 0, G.dias | 0, strSeed(ch), 11)), ja = new Set(); L = [];
  const poe = (q, e, est) => {
    const s = e || { id: qualId(q), n: 1 }, it = thing(s.id), rr = s.id < 256 ? 0 : it.rar || 0; if (!e && ja.has(q)) return;
    if (!e && nv < NIVEL_RAR[rr]) return; ja.add(q);
    L.push({
      item: q, preco: Math.max(1, Math.round(R.preco(s) * (e ? 1.45 : 1.2))), n: est || (maxStack(s.id) === 1 ? 1 : s.id < 256 ? 64 : 20), rar: rr,
      ...(e ? { espaco: e } : {})
    });
  };
  for (const q of T.itens) poe(q); for (const q of E[k === 'ferraria' ? 'armas' : k === 'estalagem' ? 'comida' : k === 'itens' ? 'geral' : k] || []) poe(q);
  if (T.pecas) {
    const teto = nv >= 34 ? 4 : nv >= 20 ? 3 : nv >= 8 ? 2 : 1,
      P = ITEMS.filter(i => i && T.pecas(i) && !i.unico && i.rar >= Math.max(0, teto - 2) && i.rar <= teto);
    for (let i = 0; i < (T.n || 1) && P.length; i++) {
      const it = P.splice(rng() * P.length | 0, 1)[0]; poe(it.key, R.sorteiaItem(it.key, { rng, af: Math.max(1, it.rar - 1) }));
    }
  }
  ofertas.set(ch, L); return L.slice();
};
const cabe = (s, n) => {
  const B = jogador().bag.s, M = maxStack(s.id); let v = 0; for (const q of B) v += !q ? M : q.id === s.id && M > 1 && !R.especial(s) ? M - q.n : 0;
  return v >= n;
};
R.compra = (o, n = 1) => {
  const P = jogador(); if (typeof o === 'string') { let a = null; for (const L of ofertas.values()) a = a || L.find(q => q.item === o && q.n > 0); o = a; }
  if (!o) return false; n = Math.min(n, o.n ?? n); const c = o.preco * n, s = o.espaco || { id: qualId(o.item), n: 1 };
  if (n < 1 || (!criativo() && P.moedas < c) || !cabe(s, n)) return false; if (!criativo()) R.moedas(-c); if (o.n !== undefined) o.n -= n;
  if (o.espaco) guardaOuSolta({ ...o.espaco });
  else { const it = thing(s.id); if (it.dur) for (let i = 0; i < n; i++) P.bag.add(s.id, 1); else P.bag.add(s.id, n); } R.som('compra');
  Bus.emit('comprou', s.id, n); return true;
};
R.precoVenda = (s, n = 1) => { const it = thing(s.id); return it.tipo === 'missao' || s.id === ID.moeda ? 0 : Math.floor(R.preco(s) * .38 * n + .0001); };
R.vende = (i, n) => {
  const P = jogador(), s = typeof i === 'object' ? i : P.bag.s[i], j = P.bag.s.indexOf(s); if (!s || j < 0 || thing(s.id).tipo === 'missao') return false;
  n = Math.min(n || s.n, s.n); const v = R.precoVenda(s, n); s.n -= n; if (s.n <= 0) P.bag.s[j] = null; R.moedas(v); Bus.emit('mochila'); R.som('compra');
  Bus.emit('vendeu', s.id, n); return true;
};

// ================= bigorna: +1 a +5 =================
const LIGA = ['lingote_ferro', 'lingote_prata', 'lingote_ouro', 'lingote_mitril', 'lingote_mitril'];
R.podeMelhorar = s => !!(s && s.id >= 256 && (ITEMS[s.id].tipo === 'arma' || ITEMS[s.id].tipo === 'armadura' || ITEMS[s.id].tipo === 'acessorio'));
R.custoMelhora = s => {
  if (!R.podeMelhorar(s)) return null; const m = s.m || 0, q = ITEMS[s.id].rar || 0; if (m >= 5) return null; const de = [[LIGA[q], 1 + m + (q > 2 ? 1 : 0)]];
  if (m >= 2) de.push(['eter', m - 1]); if (m === 4) de.push([q >= 3 ? 'escama_dragao' : 'po_estelar', 1]);
  return { de, moedas: Math.round(18 * (q + 1) ** 1.7 * (m + 1) ** 1.25) };
};
const paga = c => {
  const P = jogador(); if (criativo()) return true; if (P.moedas < c.moedas || c.de.some(([k, n]) => P.bag.count(k) < n)) return false;
  for (const [k, n] of c.de) P.bag.take(k, n); R.moedas(-c.moedas); return true;
};
R.podePagar = c => criativo() || !!c && jogador().moedas >= c.moedas && c.de.every(([k, n]) => jogador().bag.count(k) >= n);
// perfeito: acertou as três marteladas. A peça sobe de nível do mesmo jeito; o capricho devolve metade do material
R.melhora = (s, perfeito) => {
  const c = R.custoMelhora(s); if (!c || !paga(c)) return false; s.m = (s.m || 0) + 1;
  if (perfeito && !criativo()) for (const [k, n] of c.de) if (n > 1) jogador().bag.add(k, Math.floor(n / 2)); R.recalcula(); R.som('forja');
  Bus.emit('mochila'); Bus.emit('melhorou', s); return true;
};

// ================= runas =================
R.RUNAS = {
  ignea: { nome: 'ígnea', elem: 'fogo', cor: '#ff8a4a', de: ['rubi', 1], arma: { dano: 4 }, veste: { dano: 3 }, frase: 'Faz a lâmina suar.' }, glacial: {
    nome: 'glacial', elem: 'gelo', cor: '#8fdcff', de: ['ponta_azul', 4], arma: { critDano: 14 }, veste: { resist: 6 }, frase: 'Conserva bem os alimentos.'
  },
  trovao: {
    nome: 'do trovão', elem: 'raio', cor: '#ffe45c', de: ['lingote_ouro', 1], arma: { cad: 7 }, veste: { recarga: 4 },
    frase: 'O cabelo volta ao normal em três dias.'
  }, brisa: {
    nome: 'da brisa', elem: 'vento', cor: '#9df5cf', de: ['la_nuvem', 3], arma: { crit: .04 }, veste: { vel: 3 }, frase: 'Assobia quando ninguém está olhando.'
  },
  aurora: {
    nome: 'da aurora', elem: 'luz', cor: '#ffeaa0', de: ['po_estelar', 1], arma: { regen: 1 }, veste: { hp: 22 },
    frase: 'Desaconselhada para quem dorme com a arma ao lado.'
  }, umbra: {
    nome: 'da umbra', elem: 'sombra', cor: '#b07cff', de: ['essencia_sombra', 5], arma: { roubo: 2.5 }, veste: { crit: .02 },
    frase: 'Ela escreve o próprio nome. Não leia.'
  },
  raiz: { nome: 'da raiz', elem: 'terra', cor: '#d9a56c', de: ['musgo', 6], arma: { chefe: 10 }, veste: { def: 3 }, frase: 'Paciente. Pesada. Vence.' }, veu: {
    nome: 'do Véu', elem: 'eter', cor: '#d59bff', de: ['eter', 3], arma: { magia: 8, mana: 15 }, veste: { mana: 18, regenMana: .5 },
    frase: 'Encoste o ouvido: dá para ouvir um trem.'
  },
};
for (const k in R.RUNAS) {
  const q = R.RUNAS[k], l = b => Object.keys(b).map(x => R.textoBonus(x, b[x])).join(', '); q.chave = k;
  q.texto = o => o === 'A' ? `${R.ELEM[q.elem]} na lâmina, ${l(q.arma)}` : l(q.veste);
}
R.podeEncantar = s => !!(s && s.id >= 256 && (ITEMS[s.id].tipo === 'arma' || ITEMS[s.id].tipo === 'armadura'));
R.custoRuna = (s, k) => {
  const q = R.RUNAS[k]; return R.podeEncantar(s) && q ? { de: [['runa_vazia', 1], q.de], moedas: 60 + 50 * (ITEMS[s.id].rar || 0) } : null;
};
R.encanta = (s, k) => {
  const c = R.custoRuna(s, k); if (!c || s.e === k || !paga(c)) return false; s.e = k; R.recalcula(); R.som('runa'); Bus.emit('mochila');
  Bus.emit('encantou', s); return true;
};

// ================= comer, beber, ler =================
const PADRAO = { forca: .2, defesa: .3, agilidade: .15, regen: 3, escudo: 60 },
  RUINS = ['fogo', 'gelo', 'raio', 'veneno', 'lento', 'atordoado', 'marca', 'medo'];
Bus.usaItem = s => {
  const G = R.G, P = G && G.player, it = s && ITEMS[s.id]; if (!it || P.morto) return false;
  const gasta = () => { if (criativo()) return; const i = P.bag.s.indexOf(s); if (--s.n <= 0 && i >= 0) P.bag.s[i] = null; };
  if (it.usa) { if (!USOS[it.usa](P, G)) return false; gasta(); Bus.emit('mochila'); return true; }
  if (it.tipo !== 'comida' && it.tipo !== 'pocao') return false;
  const dura = it.dura || (it.tipo === 'pocao' ? 60 : 90), pede = k => { const e = k && R.tem(P, k); return k && (!e || e.t < dura * .6); },
    ruim = it.limpa && RUINS.some(k => R.tem(P, k));
  if (!(it.cura && P.hp < P.hpMax - .5) && !(it.mana && P.mana < P.manaMax - .5) && !pede(it.efeito) && !ruim) return false;
  if (it.cura) P.cura(it.cura); if (it.mana) P.mana = Math.min(P.manaMax, P.mana + it.mana); if (it.limpa) for (const k of RUINS) R.cura(P, k);
  for (const k of [it.efeito, it.efeito2]) if (k) R.efeito(P, k, dura, k === it.efeito && it.forca || PADRAO[k] || .2);
  gasta(); if (it.tipo === 'pocao') { R.som('bebe'); if (temFx()) Fx.solta('cura', P.x, P.y + .2, P.z, { cor: it.col.map(v => v / 255), n: .8 }); }
  if (!P.gesto) P.gesto = { nome: 'pega', t: 0, dur: .6 }; Bus.emit('comeu', it); Bus.emit('mochila'); return true;
};
const USOS = {
  volta(P, G) {
    if (!P.spawn || G.chefe) { G.aviso(G.chefe ? 'As palavras não saem. O guardião está ouvindo.' : 'Nenhum lugar seguro ainda', 'ruim'); return false; }
    if (temFx()) { Fx.coluna(P.x, P.y, P.z, { raio: 1, alt: 9, cor: 0x9fe6ff, dur: 1 }); Fx.solta('portal', P.x, P.y + 1, P.z, {}); } const s = P.spawn;
    P.x = s[0] + .5; P.y = s[1] + .3; P.z = s[2] + .5; P.vx = P.vy = P.vz = 0; P.invul = 1.5; R.som('runa'); Bus.emit('viajou', 'retorno'); return true;
  },
  esquece(P, G) { const n = R.esquece(); G.aviso(`${n} ${n === 1 ? 'ponto devolvido' : 'pontos devolvidos'}`, 'bom'); R.som('runa'); return true; },
  ponto(P, G) {
    P.pontos = (P.pontos || 0) + 1; G.aviso('Uma estrela nova espera por você: +1 ponto de habilidade', 'bom');
    if (temFx()) Fx.solta('nivel', P.x, P.y, P.z, { n: .6 }); R.som('runa'); return true;
  },
};

// ================= baús das marcas =================
const chaveBau = m => `bau:${R.G.dim}:${m.id}`; let perto = [], abrindo = [];
R.bauAberto = m => !!R.G.flags[chaveBau(m)];
const COR_BAU = { comum: '#ffd98a', raro: '#5cb8ff', epico: '#c98bff', chefe: '#ffc94a' };
R.abreBau = m => {
  const G = R.G; if (!m || R.bauAberto(m)) return false;
  const P = G.player, b = [Math.floor(m.x), Math.floor(m.y), Math.floor(m.z)], tipo = R.BAU[m.saque] ? m.saque : 'comum',
    L = R.saque(tipo, undefined, rngOf(hash3(G.world.seed | 0, strSeed(m.id), P.nivel, 3)));
  G.flags[chaveBau(m)] = 1; L.sort((x, y) => (x.id === ID.moeda ? -1 : R.rar(x)) - (y.id === ID.moeda ? -1 : R.rar(y)));
  if (BLOCKS[G.world.get(...b)] && G.world.get(...b) === ID.bau) G.world.set(b[0], b[1], b[2], 0);
  const v = perto.find(q => q.m.id === m.id) || prepara(m); v.aberto = true; abrindo.push({ v, t: 0, L, i: 0, cor: R.hex01(COR_BAU[tipo]), tipo, prox: .62 });
  P.gesto = { nome: 'pega', t: 0, dur: .8 }; R.som('bau', { x: m.x, y: m.y, z: m.z }); Bus.emit('bau', m, L);
  R.xp(tipo === 'comum' ? 6 : tipo === 'raro' ? 18 : 45); return true;
};
// Vira a fechadura para o lado livre: frente aberta e, se der, parede atrás
function prepara(m) {
  const W = R.G.world, x = Math.floor(m.x), y = Math.floor(m.y), z = Math.floor(m.z),
    S = (a, b) => { const q = W.get(x + a, y, z + b); return q > 0 && SOLID[q] ? 1 : 0; };
  let mb = -9, g = 0;
  [[0, -1, 0], [-1, 0, Math.PI / 2], [0, 1, Math.PI], [1, 0, -Math.PI / 2]].forEach(([a, b, yaw], i) => {
    const p = (S(a, b) ? 0 : 2) + S(-a, -b) + (i === ((m.rot || 0) & 3) ? .5 : 0); if (p > mb) { mb = p; g = yaw; }
  });
  return {
    m, yaw: g, k: R.bauAberto(m) ? 1 : 0, aberto: R.bauAberto(m), tipo: R.BAU[m.saque] ? m.saque : 'comum', x: x + .5, y, z: z + .5, brilho: 0, treme: 0
  };
}
function procuraBaus(G) {
  const P = G.player, ids = new Set(perto.map(v => v.m.id)), L = [];
  for (const m of G.world.marcasPerto(P.x, P.z, 52, 'bau')) {
    if (Math.abs(m.y - P.y) > 46) continue; const c = G.world.chunk(Math.floor(m.x), Math.floor(m.z)); if (!c) continue;
    const v = ids.has(m.id) ? perto.find(q => q.m.id === m.id) : prepara(m); v.aberto = R.bauAberto(m); L.push(v);
  }
  perto = L.concat(abrindo.map(a => a.v).filter(v => !L.includes(v)));
}
function passoBaus(G, dt) {
  for (let i = abrindo.length - 1; i >= 0; i--) {
    const a = abrindo[i], v = a.v, t = a.t += dt, x = v.x, y = v.y, z = v.z, f = [-Math.sin(v.yaw), -Math.cos(v.yaw)], c = a.cor;
    if (t < .5) {
      v.treme = Math.sin(t * 70) * .035 * (t / .5); v.k = Math.max(0, Math.sin(t * 26)) * .03;
      if (temFx() && Math.random() < dt * 34) Fx.parte({
        x: x + f[0] * .45 + (Math.random() - .5) * .6, y: y + .6, z: z + f[1] * .45 + (Math.random() - .5) * .6, vx: f[0] * .6, vy: .8, vz: f[1] * .6,
        vida: .45, tam: .1, tam2: .02, cor: c, cel: 'brilho', soma: 1
      });
    }
    else {
      if (!a.abriu) {
        a.abriu = 1; v.treme = 0; const g = a.tipo === 'comum' ? 1 : a.tipo === 'raro' ? 1.4 : 2;
        if (temFx()) {
          Fx.coluna(x, y + .5, z, { raio: .34 * g, alt: 3 + g * 3, cor: c, dur: .8 + g * .35 }); Fx.solta('estrela', x, y + .8, z, { cor: c, n: g });
          Fx.luz(x, y + 1.1, z, 7 + g * 3, c, 1.6); if (g > 1) Fx.onda(x, y + .1, z, { raio: 2.2 * g, cor: c, dur: .6 });
        }
        G.treme(.08 * g);
      }
      const q = Math.min(1, (t - .5) / .42); v.k = 1 - Math.cos(q * 7.5) * Math.exp(-q * 4.2);
      v.brilho = Math.max(0, 1 - (t - .5 - a.L.length * .2) / 1.2) * Math.min(1, (t - .5) * 6);
      if (a.i < a.L.length && t > a.prox) {
        const s = a.L[a.i++], melhor = a.i === a.L.length && R.rar(s) >= 2; a.prox = t + (melhor ? 0 : .17);
        if (melhor) {
          const e = R.soltaUm(s, x, y + .55, z, { forca: 0, alto: 0, espera: 2.1 });
          if (e) {
            e.revela = [x, y + .55, z];
            if (temFx()) Fx.circulo(x, y + 1.95, z, { tipo: 'arcano', raio: .95, cor: R.hex01(RAR[R.rar(s)].cor), dur: 1.9, normal: [f[0], 0, f[1]] });
          }
        }
        else R.solta([s], x + f[0] * .1, y + .7, z + f[1] * .1, { forca: 1.5, alto: 4.2, espera: 1.05 }); R.som('moeda', { x, y, z }); } }
    if (t > 3.4) { v.k = 1; v.brilho = 0; abrindo.splice(i, 1); }
  }
  // baús valiosos chamam de longe com fagulhas da própria cor
  for (const v of perto) if (!v.aberto && v.tipo !== 'comum' && temFx() && Math.random() < dt * (v.tipo === 'raro' ? 2.4 : 5)) Fx.parte({
    x: v.x + (Math.random() - .5) * .9, y: v.y + .5 + Math.random() * .5, z: v.z + (Math.random() - .5) * .9, vy: .5, vida: 1.1, tam: .09, tam2: .01,
    cor: R.hex01(COR_BAU[v.tipo]), cel: 'estrela', soma: 1
  });
}
// modelo: caixa com tampa de osso próprio, no estilo do bloco, mais rica conforme o prêmio
const MADEIRA = {
  comum: [0xb9733c, 0x8a4e2c, 0xaab4cc], raro: [0x3767c8, 0x23439a, 0xdfe8fa], epico: [0x6a3cb4, 0x45267e, 0xf2c45a], chefe: [0xa62a3e, 0x6e1a2e, 0xffd05c]
};
for (const k in MADEIRA) Reg.modelo['bau_' + k] = () => {
  const M = new Malha(), [c, e, m] = MADEIRA[k], W = .9, H = .54, luxo = k !== 'comum'; M.osso('tampa', null, 0, H, W / 2 - .04);
  M.osso('luz', null, 0, H - .08, 0);
  const tabua = (y, h, w, d, z = 0) => {
    for (let i = 0; i < 3; i++) { M.cor(i % 2 ? c : e, {}); M.caixa(0, y + h * (i + .5) / 3, z, w, h / 3 - .008, d, .012); }
  };
  M.usa('raiz'); tabua(.03, H - .05, W - .04, W - .04); M.cor(0x1a1226, { contorno: 0 }); M.caixa(0, H - .025, 0, W - .16, .01, W - .16);
  M.cor(m, { mat: 'metal' });
  for (const s of [-1, 1]) for (const t of [-1, 1]) M.caixa(s * (W / 2 - .05), H / 2, t * (W / 2 - .05), .12, H, .12, .02);
  for (const y of [.035, H - .03]) {
    for (const s of [-1, 1]) { M.caixa(0, y, s * (W / 2 - .02), W, .06, .05, .012); M.caixa(s * (W / 2 - .02), y, 0, .05, .06, W, .012); }
  }
  M.usa('luz'); M.cor(0xffffff, { mat: 'energia', slot: 1, contorno: 0 }); M.caixa(0, .02, 0, W - .18, .05, W - .18, .02);
  M.usa('tampa');
  const n = 7,
    arco = (rx, ry, w, cor, o) => {
      const P = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; P.push([-Math.cos(a) * rx, Math.sin(a) * ry]); } M.cor(cor, o);
      M.em({ p: [0, H + .02, 0], r: [0, Math.PI / 2, 0] }, () => M.extruda(P, w, 0, 0, 0, { chanfro: .01 }));
    };
  arco(W / 2 - .02, .37, W - .06, c, {});
  for (const x of [-W / 2 + .06, 0, W / 2 - .06]) M.em({ p: [x, 0, 0] }, () => arco(W / 2, .4, .1, m, { mat: 'metal' })); M.cor(m, { mat: 'metal' });
  M.caixa(0, H + .03, -W / 2 + .015, W, .05, .05, .012);
  M.cor(luxo ? 0xffe08a : m, { mat: 'metal' }); M.caixa(0, H + .01, -W / 2 - .005, .2, .22, .06, .03);
  M.cor(luxo ? 0xffffff : 0x2a2034, luxo ? { mat: 'energia', slot: 1, contorno: .4 } : { contorno: 0 }); M.esfera(0, H + .02, -W / 2 - .04, .035, .035, .02, 8);
  if (k === 'chefe' || k === 'epico') {
    M.cor(m, { mat: 'metal' });
    for (const s of [-1, 1]) M.mecha([s * .28, H + .34, -.18], [s * .46, H + .5, -.2], [s * (k === 'chefe' ? .36 : .5), H + .7, -.12], .06, .05, { n: 6 });
  }
  return M;
};
const poses = {}, CZ = [0, 0, 0, 0];
function desenhaBaus(G, Rd, cam) {
  for (const v of perto) {
    const dx = v.x - cam[0], dy = v.y - cam[1], dz = v.z - cam[2]; if (dx * dx + dz * dz > 3000) continue;
    if (!v.aberto && G.world.get(Math.floor(v.x), v.y, Math.floor(v.z)) !== ID.bau) continue;
    const m = Rd.malha('bau_' + v.tipo), p = poses[v.tipo] || (poses[v.tipo] = new Pose(m)), c = R.hex01(COR_BAU[v.tipo]);
    p.zera(); p.r('tampa', v.k * 1.75, 0, 0); const b = v.brilho; p.s('luz', b > .02 ? 1 : .001, b > .02 ? 1 : .001, b > .02 ? 1 : .001);
    p.monta(dx + v.treme, dy, dz, v.yaw, v.aberto ? 1 : 1.03, 0, v.treme * .6);
    Rd.desenha(m, p.mats, { luz: G.world.light(v.x, v.y + 1, v.z, CZ).slice(), traco: .9, pal: [null, c.map(q => .35 + q * (.5 + b))] });
  }
}

// ================= vasos: quebrar é obrigatório =================
const VASO = [['maca', .1, 1, 2], ['pocao_vida', .06, 1, 1], ['pocao_mana', .04, 1, 1], ['eter', .015, 1, 1], ['carvao', .06, 1, 2], ['pergaminho', .05, 1, 1]];
Bus.on('quebrou', (x, y, z, b) => {
  const G = R.G, B = BLOCKS[b]; if (!G || !B) return; if (B.quebra === 'vaso') {
    R.som('vaso', { x, y, z }); if (temFx()) Fx.solta('poeira', x + .5, y + .3, z + .5, { cor: [.6, .75, .95], n: 1.2 }); if (criativo()) return;
    const L = R.saque(VASO), n = Math.random() < .6 ? 1 + Math.floor(Math.random() * (4 + G.player.nivel * .3)) : 0; if (n) L.push({ id: ID.moeda, n });
    R.solta(L, x + .5, y + .4, z + .5, { forca: 1.2 }); Bus.emit('vaso', x, y, z); return;
  }
  if (b === ID.bau) {
    const k = [G.dim, x, y, z].join(), a = arm[k]; if (a) { delete arm[k]; R.solta(a.filter(Boolean), x + .5, y + .5, z + .5); }
    const m = G.world.marcasPerto(x + .5, z + .5, 1, 'bau').find(q => Math.floor(q.y) === y); if (m && !R.bauAberto(m)) R.abreBau(m);
  }
});
// a lâmina também quebra vaso
Bus.on('golpe', (quem, it) => {
  const G = R.G, P = G && G.player;
  if (quem !== P || (it && (it.classe === 'arco' || it.classe === 'pistola' || it.classe === 'cajado' || it.classe === 'grimorio'))) return;
  const a = Math.min(3.2, it && it.alc || 2.2), yaw = P.corpoYaw ?? P.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), X = Math.floor(P.x),
    Y = Math.floor(P.y + .2), Z = Math.floor(P.z), r = Math.ceil(a);
  for (let y = 0; y < 2; y++) for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) {
    const b = G.world.get(X + x, Y + y, Z + z); if (b <= 0 || !BLOCKS[b].quebra) continue;
    const dx = X + x + .5 - P.x, dz = Z + z + .5 - P.z, d = Math.hypot(dx, dz);
    if (d < a && (dx * fx + dz * fz) / (d || 1) > .2) G.quebra(X + x, Y + y, Z + z, false);
  }
});

// ================= baú de guardar coisas (bloco posto pelo jogador) =================
let arm = {}; R.armazem = (x, y, z) => { const k = [R.G.dim, x, y, z].join(); return arm[k] || (arm[k] = new Array(27).fill(null)); };
R.salvaMundo = () => {
  const o = {}; for (const k in arm) if (arm[k].some(Boolean)) o[k] = arm[k].map(s => s && { k: thing(s.id).key, n: s.n, d: s.d, af: s.af, m: s.m, e: s.e });
  return { arm: o };
};
R.carregaMundo = o => {
  arm = {};
  for (const k in o && o.arm || {}) arm[k] = o.arm[k].map(s => {
    if (!s || ID[s.k] === undefined) return null; const q = { id: ID[s.k], n: s.n };
    for (const c of ['d', 'af', 'm', 'e']) if (s[c] !== undefined && s[c] !== null) q[c] = s[c]; return q;
  });
};
R.esqueceMundo = () => { arm = {}; perto = []; abrindo = []; ofertas.clear(); };

R.prepara = G => {
  for (const k of ['peixe', 'carpa']) {
    const d = Reg.bicho[k]; if (d && d.saque) d.saque = d.saque.map(q => q[0] === 'peixe_assado' ? ['peixe_cru', Math.min(1, q[1] * 3), 1, 1] : q);
  }
  if (Reg.bicho.golem && !Reg.bicho.golem.saque.some(q => q[0] === 'rocha')) Reg.bicho.golem.saque.push(['rocha', .9, 4, 9]);
};
// ================= fogueira: o que está cru na mochila sobe, gira no calor e volta assado =================
const CRU = { carne_crua: 'carne_assada', peixe_cru: 'peixe_assado' }; let grelha = [];
function fogueira(x, y, z) {
  const P = jogador(), k = Object.keys(CRU).filter(q => P.bag.count(q) > 0); if (!k.length || grelha.length) return null;
  const n = k.reduce((a, q) => a + P.bag.count(q), 0), nome = k.length > 1 ? 'Carne e peixe' : thing(ID[k[0]]).name;
  return {
    rotulo: 'Assar', nome: nome + (n > 1 ? ' × ' + n : ''), x: x + .5, y: y + 1.3, z: z + .5, raio: 2.6, base: -.3, h: { x, y, z },
    usa: () => assa(k, x + .5, y + .9, z + .5)
  };
}
function assa(k, x, y, z) {
  const P = jogador(), L = [];
  for (const q of k) {
    const n = P.bag.count(q), p = Math.min(3, n); P.bag.take(q, n); for (let i = 0; i < p; i++) L.push([q, Math.floor(n / p) + (i < n % p ? 1 : 0)]);
  }
  L.forEach(([q, n], i) => {
    const a = i / L.length * 6.283 + .5, r = L.length > 1 ? .5 : 0, e = R.soltaUm({ id: ID[q], n }, x, y, z, { forca: 0, alto: 0, espera: 2.5 + i * .16 });
    if (!e) return;
    e.revela = [x + Math.cos(a) * r, y - .35, z + Math.sin(a) * r]; grelha.push({ e, vira: ID[CRU[q]], n, t: 0, ate: 1.5 + i * .16 });
  });
  P.gesto = { nome: 'pega', t: 0, dur: .8 }; R.som('fogo', { x, y, z }); if (temFx()) Fx.solta('brasa', x, y, z, { n: 1.2 }); Bus.emit('mochila');
  procuraOficio(R.G);
}
function passoGrelha(dt) {
  for (let i = grelha.length - 1; i >= 0; i--) {
    const g = grelha[i], e = g.e; g.t += dt;
    if (temFx() && Math.random() < dt * 9) Fx.solta(g.pronto ? 'vapor' : 'brasa', e.x, e.y + .2, e.z, { n: .25, esc: .4 });
    if (!g.pronto && g.t > g.ate) {
      g.pronto = 1; e.item = g.vira; R.som('vapor', { x: e.x, y: e.y, z: e.z, v: .5, p: 1.5 });
      if (temFx()) { Fx.solta('vapor', e.x, e.y + .2, e.z, { n: .7, esc: .6 }); Fx.solta('estrela', e.x, e.y + .3, e.z, { cor: 0xffc070, n: .4 }); }
      Bus.emit('fabricou', ITEMS[g.vira].key, g.n); R.xp(g.n * 2);
    }
    if (g.t > g.ate + 1.2 || e.fora) grelha.splice(i, 1);
  }
}

// ================= receitas que o novo nível abriu =================
let nivelVisto = 0, novidade = null;
Bus.on('nivel', n => {
  const G = R.G; if (!G || criativo() || typeof n !== 'number') return; const de = nivelVisto || n - 1; nivelVisto = n; if (n <= de) return;
  const L = [...new Set(Reg.receita.filter(q => q.nivel > de && q.nivel <= n).map(q => q.sai))].filter(k => ID[k] >= 256).sort(
    (a, b) => (Reg.item[b].rar - Reg.item[a].rar) || (R.ondeDe(Reg.item[b]) > '') - (R.ondeDe(Reg.item[a]) > ''));
  if (L.length) novidade = { t: 4.2, L: novidade ? [...new Set([...L, ...novidade.L])] : L };
});
function passoNovidade(G, dt) {
  if (!novidade || G.state !== 'jogo' || (novidade.t -= dt) > 0) return; const L = novidade.L, n = L.length; novidade = null;
  G.aviso(
    `${n === 1 ? 'Receita nova' : 'Receitas novas'}: ${L.slice(0, 2).map(k => Reg.item[k].name).join(n === 2 ? ' e ' : ', ')}${n > 2 ? ` e mais ${n - 2}` : ''}`,
    'bom');
}

// Estações de trabalho atendem mesmo sem mirar bem no bloco
const VERBO = { bancada: 'Fabricar', forno: 'Fundir', bigorna: 'Forjar', caldeirao: 'Preparar', runas: 'Encantar', altar: 'Encantar', bau: 'Abrir' };
let oficio = [], cand = [];
function procuraOficio(G) {
  const P = G.player, W = G.world, X = Math.floor(P.x), Y = Math.floor(P.y), Z = Math.floor(P.z),
    marcado = new Set(perto.map(v => [Math.floor(v.x), v.y, Math.floor(v.z)].join()));
  oficio = [];
  for (let y = -1; y <= 2; y++) for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) {
    const b = W.get(X + x, Y + y, Z + z), u = b > 0 && BLOCKS[b].uso;
    if (b === ID.braseiro) { const f = fogueira(X + x, Y + y, Z + z); if (f) oficio.push(f); continue; }
    if (!u || !VERBO[u] || marcado.has([X + x, Y + y, Z + z].join())) continue;
    const h = { x: X + x, y: Y + y, z: Z + z, b, n: [0, 1, 0], t: 1 };
    oficio.push({ rotulo: VERBO[u], nome: BLOCKS[b].name, x: h.x + .5, y: h.y + 1.1, z: h.z + .5, raio: 2.6, base: -.6, h, usa: g => g.usaBloco(h) });
  }
}
Reg.sistema.push({ nome: 'rpg-mundo', ordem: 31,
  pronto(G) {
    if (typeof Interacao !== 'undefined') Interacao.provedor((g, P) => {
      cand.length = 0;
      for (const v of perto) if (!v.aberto && Math.abs(v.x - P.x) < 4 && Math.abs(v.z - P.z) < 4 && Math.abs(v.y - P.y) < 3) cand.push({
        rotulo: 'Abrir', nome: R.BAU[v.tipo].nome, x: v.x, y: v.y + 1.1, z: v.z, raio: 2.7, prio: .6, usa: () => R.abreBau(v.m)
      });
      // a estação bem na mira ganha da cama ao lado; com alguém na frente, a conversa vem primeiro
      const h = g.aim && !g.aim.e && g.aim.h; for (const o of oficio) o.prio = h && o.h && h.x === o.h.x && h.y === o.h.y && h.z === o.h.z ? 1.3 : o.base;
      return cand.concat(oficio);
    });
    if (typeof Telas !== 'undefined') Telas.estacoesPerto = () => R.estacoes();
    if (typeof Telas !== 'undefined' && Telas.solta) {
      const s0 = Telas.solta;
      Telas.solta = (g, i, n) => {
        const s = g.player.bag.s[i], q = R.especial(s) ? { ...s, n: 1 } : null, id = g.ents.prox; s0(g, i, n);
        if (q) for (const e of g.ents.list) if (e.id >= id && e.tipo === 'item' && e.item === q.id) e.slot = q;
      };
    }
  },
  devagar(G) {
    if (G.state !== 'titulo') { procuraBaus(G); procuraOficio(G); }
  }, atualiza(G, dt) {
    passoBaus(G, dt); if (grelha.length) passoGrelha(dt); passoNovidade(G, dt);
  }, desenha(G, Rd, cam) { if (G.state !== 'titulo') desenhaBaus(G, Rd, cam); }, saiDim() { perto = []; abrindo = []; grelha = []; },
  usaBloco(G, u, h) {
    if (u === 'bau') {
      const m = G.world.marcasPerto(h.x + .5, h.z + .5, 1, 'bau').find(q => Math.floor(q.y) === h.y && Math.floor(q.x) === h.x && Math.floor(q.z) === h.z);
      if (m && !R.bauAberto(m)) return R.abreBau(m); G.abre('bau', { x: h.x, y: h.y, z: h.z }); return true;
    }
    if (u === 'bigorna' || u === 'runas') { G.abre('forja', { modo: u }); return true; } return false;
  } });
Reg.sistema.push({ nome: 'rpg-altar', ordem: 86, usaBloco(G, u) { if (u !== 'altar') return false; G.abre('forja', { modo: 'runas' }); return true; } });
Bus.on('mundo', () => { perto = []; abrindo = []; grelha = []; novidade = null; nivelVisto = R.G ? R.G.player.nivel || 1 : 1; });
Bus.on('comeca', () => { nivelVisto = R.G.player.nivel || 1; novidade = null; });
R._economia = { LOJAS, TERRA, MIUDEZAS: R.MIUDEZAS, VASO, APELIDO };
})();

// ================= vitrine: modelos dos itens novos, feitos com as peças de armas.js, e os ícones deles =================
(() => {
if (typeof Armas === 'undefined') return; const F = Armas.modelos, I = Armas.itens, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sen = Math.sin;
const lum = (r, g, b) => r * .3 + g * .59 + b * .11, mis = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = hexRgb;
// Redesenha um modelo pronto com outra alma: cada material (fosco, metal, luz) ganha um degradê novo pela luminosidade original
function realma(base, o) {
  return (M, it) => {
    const i0 = M.P.length / 3; base(M, it);
    const n = M.P.length / 3, g = [[9, -9], [9, -9], [9, -9]], gr = i => { const m = M.EX[i * 4 + 2]; return m === 3 ? 1 : m === 5 || m === 6 ? 2 : 0; };
    for (let i = i0; i < n; i++) {
      const l = lum(M.CO[i * 4], M.CO[i * 4 + 1], M.CO[i * 4 + 2]), q = g[gr(i)]; q[0] = Math.min(q[0], l); q[1] = Math.max(q[1], l);
    }
    for (let i = i0; i < n; i++) {
      const k = gr(i), c = o[['fosco', 'metal', 'luz'][k]]; if (!c) continue;
      const l = lum(M.CO[i * 4], M.CO[i * 4 + 1], M.CO[i * 4 + 2]), t = g[k][1] > g[k][0] ? (l - g[k][0]) / (g[k][1] - g[k][0]) : .6,
        q = mis(rgb(c[0]), rgb(c[1]), t);
      for (let j = 0; j < 3; j++) M.CO[i * 4 + j] = q[j];
    }
    if (o.mais) o.mais(M, it);
  };
}
Armas.realma = realma;                                                          // usado por js/mais/vitrine.js
const cristal = (M, p, d, r, l, c) => {
  M.cor(rgb(c), { mat: 'olho', emis: .4, contorno: .6 }); const u = X34.un(d);
  M.mecha([p[0] - u[0] * l * .2, p[1] - u[1] * l * .2, p[2] - u[2] * l * .2], [p[0] + u[0] * l * .4, p[1] + u[1] * l * .4, p[2] + u[2] * l * .4],
    [p[0] + u[0] * l, p[1] + u[1] * l, p[2] + u[2] * l], r * 1.5, r * 1.3, { n: 4, seg: 5 });
};
const chama = (M, y0, y1, c, n = 4) => {
  M.cor(rgb(c), { mat: 'energia', contorno: 0 });
  for (let i = 0; i < n; i++) {
    const y = y0 + (y1 - y0) * i / n, s = i % 2 ? 1 : -1;
    M.mecha([s * .03, y, 0], [s * .1, y + .06, 0], [s * .085, y + .17, 0], .022, .01, { cima: [0, 0, 1], n: 4 });
  }
};
F.pistola_cobre = realma(F.pistola_vapor, { fosco: [0x5a3428, 0x9a6040], metal: [0x7a4030, 0xf0a878], luz: [0xd87038, 0xffd890] });
F.martelo_ferro = realma(F.martelo_vapor, { fosco: [0x4a3028, 0x8a5a3c], metal: [0x5a6480, 0xe4eaf8], luz: [0x6a7490, 0xb8c4dc] });
F.martelo_vulcao = realma(F.martelo_vapor, {
  fosco: [0x3a1c24, 0x8a3a34], metal: [0x4a2830, 0xd87048], luz: [0xff5a1a, 0xffe08a],
  mais: M => {
    for (const s of [-1, 1]) {
      cristal(M, [s * .1, .9, 0], [s, .7, 0], .045, .17, 0xff7a2a); cristal(M, [s * .05, .94, 0], [s * .3, 1, 0], .034, .14, 0xffb040);
    }
  }
});
F.lanca_aurora = realma(F.lanca_boreal, { fosco: [0x8a4a3a, 0xf4d8b0], metal: [0xc88a30, 0xfff0c0], luz: [0xffa860, 0xfff4d0] });
F.lanca_carmesim = realma(F.lanca_boreal, {
  fosco: [0x24141e, 0x6a1a2c], metal: [0x5a1424, 0xf05060], luz: [0xff2a44, 0xffc090], mais: M => chama(M, .55, .95, 0xff4a3a)
});
F.adagas_vendaval = realma(F.adagas_sombra, { fosco: [0x1a5a50, 0xa8f0d8], metal: [0x2a8a78, 0xe8fff6], luz: [0x5af0c0, 0xf0fff8] });
F.adagas_ruido = realma(F.adagas_sombra, { fosco: [0x141224, 0x34305a], metal: [0x1a1838, 0xff62d8], luz: [0x3af0ff, 0xffffff] });
F.katana_lua = realma(F.katana_oni, { fosco: [0x141a3a, 0x3a4a8a], metal: [0x2a3a78, 0xdce8ff], luz: [0x9ac8ff, 0xffffff], mais: M => {
  M.cor(0xf4f0d8, { mat: 'energia', contorno: .4 }); const P = [];
  for (let i = 0; i <= 10; i++) { const a = -1.2 + i / 10 * 2.4; P.push([cos(a) * .055, sen(a) * .055]); }
  for (let i = 10; i >= 0; i--) { const a = -1.2 + i / 10 * 2.4; P.push([cos(a) * .045 - .02, sen(a) * .042]); } M.extruda(P, .012, .02, -.2, 0);
} });
F.montante_dragao = realma(F.montante_colosso, { fosco: [0x2a1018, 0x9a2430], metal: [0x3a1a20, 0xf0a040], luz: [0xff5a20, 0xffe090], mais: M => {
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    M.cor(rgb(i % 2 ? 0xd83a34 : 0x8a1e28), {});
    M.mecha([s * .08, .34 + i * .19, 0], [s * .16, .4 + i * .19, 0], [s * .15, .52 + i * .19, 0], .035, .03, { n: 4 });
  }
} });
F.arco_fenix = realma(F.arco_astral, { fosco: [0x7a1e1e, 0xf07030], metal: [0xa82a20, 0xffc860], luz: [0xff6a20, 0xfff0a0], mais: M => {
  M.cor(0xffd890, { mat: 'energia', contorno: 0 }); M.tubo([[-.17, -.74, 0], [-.17, 0, 0], [-.17, .74, 0]], .0035, { seg: 4 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    M.cor(rgb([0xff5a28, 0xff9a38, 0xffd860][i]), { mat: 'energia', contorno: .5 });
    M.mecha([.04 - i * .03, s * (.2 + i * .16), 0], [.13 - i * .02, s * (.3 + i * .16), 0], [.1 - i * .05, s * (.42 + i * .17), 0], .03, .008,
      { cima: [0, 0, 1], n: 4 });
  }
} });
F.cajado_nerine = realma(F.cajado_lume, {
  fosco: [0x6a7ab8, 0xf6f8ff], metal: [0x8a9ad8, 0xffffff], luz: [0x7ad0ff, 0xffffff],
  mais: M => {
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; cristal(M, [cos(a) * .1, .98, sen(a) * .1], [cos(a) * .4, 1, sen(a) * .4], .016, .11, 0xb8dcff); }
  }
});
F.grimorio_lunar = realma(F.grimorio_pactos, { fosco: [0x2a3468, 0xf0f4ff], metal: [0x7a88b8, 0xf4f8ff], luz: [0x9ac0ff, 0xffffff] });
F.grimorio_sem_nome = realma(F.grimorio_abissal, { fosco: [0x0e1020, 0xc8d0e8], metal: [0x1a2038, 0x7af0ff], luz: [0x2ae0f0, 0xff8ae0] });
F.canhao_estrela = realma(F.canhao_tita, { fosco: [0x1a1e48, 0x4a54a8], metal: [0x2a3070, 0xffe08a], luz: [0xffc850, 0xffffff] });
// itens de mão
const de = (k, o) => realma(I[k], o); Object.assign(I, {
  arroz: de('po_estelar', {
    fosco: [0xc8a070, 0xf0dcb0], metal: [0x9a7a4a, 0xe0c080], luz: [0xf0ece0, 0xffffff]
  }
), mel_lume: de('po_estelar', {
  fosco: [0xd88a20, 0xffc850], metal: [0x8a5a2a, 0xd8a050], luz: [0xffc040, 0xfff0b0]
}), peixe_cru: de('peixe_assado', { fosco: [0x4a78b0, 0xc8e4f8] }),
  sopa_cogumelo: de('ramen', { fosco: [0x6a3a2a, 0xf4e0b8] }), ensopado: de('ramen', { fosco: [0x3a2a30, 0xe08a4a] }),
    bolo_mel: de('torta_frutas', { fosco: [0xa8602a, 0xffe08a] }),
    estrela_saber: de('estrela_nerine', { luz: [0xffb030, 0xfff8d0], metal: [0xd89030, 0xfff0b0] }),
    pergaminho_volta: de('pergaminho', { fosco: [0x2a5a9a, 0xd8f0ff], metal: [0x9ad8ff, 0xffffff] }),
  sashimi(M) {
    M.cor(0x2a2434); M.caixa(0, -.05, 0, .3, .03, .16, .012);
    for (let i = 0; i < 3; i++) {
      M.cor(0xfffaf2); M.capsula([-.085 + i * .085, -.015, -.03], [-.085 + i * .085, -.015, .03], .03, .03, 8); M.cor(i === 1 ? 0xfff0ea : 0xff8a6a);
      M.em({ p: [-.085 + i * .085, .018, 0], r: [0, 0, .06] }, () => M.caixa(0, 0, 0, .062, .022, .12, .01));
    }
  },
  cha_lavanda(M, it) {
    const c = it.col.map(v => v / 255); M.cor(0xf4eefc); M.torno([[0, -.09], [.045, -.09], [.05, -.07], [.09, -.01], [.1, .06], [.092, .064]], 0, 0, 0, 16);
    M.cor(c, { mat: 'olho', emis: .25, contorno: 0 }); M.torno([[.092, .04], [0, .045]], 0, 0, 0, 16); M.cor(0xb89ae0);
    M.tubo([[.09, .03, 0], [.145, .02, 0], [.14, -.04, 0], [.075, -.04, 0]], .011, { seg: 6 }); M.cor(0x8a62d0);
    for (let i = 0; i < 4; i++) M.esfera(-.03 + i * .02, .052, (i % 2) * .03 - .01, .012, .012, .012, 6);
  },
  runa_vazia(M) {
    M.cor(0x8c98bc);
    M.em({ r: [.15, .3, .1] }, () => {
      M.extruda([[-.08, -.12], [.06, -.13], [.1, -.03], [.08, .1], [0, .14], [-.09, .09], [-.105, -.02]], .05, 0, 0, 0, { chanfro: .016 });
      M.cor(0x9fd8ff, { mat: 'energia', contorno: 0 }); const P = [];
      for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU; P.push([cos(a) * .055, sen(a) * .055, .03]); } M.tubo(P, .005, { seg: 4 });
    });
  },
  banquete(M, it) {
    M.cor(0xe8eefc, { mat: 'metal' }); M.torno([[0, -.1], [.13, -.1], [.17, -.075], [.165, -.07], [0, -.085]], 0, 0, 0, 20);
    M.em({ p: [0, .0, 0], s: .85 }, () => I.carne_assada(M, it));
    for (const [x, z, k] of [[-.1, .06, 'maca'], [.1, .05, 'pao'], [.03, .1, 'maca']]) M.em({ p: [x, -.055, z], s: .42 }, () => I[k](M, it));
  },
}); I.cha_esquecer = I.cha_lavanda;
// ---- escudos: um corpo para cada povo. Alto em +y, face para +z ----
const E = {
  escudo_carvalho(M) {
    const n = 7, R0 = .23;
    for (let i = 0; i < n; i++) {
      const x = -R0 + (i + .5) * 2 * R0 / n, h = Math.sqrt(R0 * R0 - x * x) * 2; M.cor(i % 2 ? 0xb9804e : 0x9a6540);
      M.caixa(x, 0, .012 - x * x * .5, 2 * R0 / n - .004, h, .026, .006);
    }
    M.cor(0x8a94ac, { mat: 'metal' }); const P = [];
    for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; P.push([cos(a) * R0, sen(a) * R0, .012 - cos(a) ** 2 * R0 * R0 * .5]); }
    M.tubo(P, [...P].map(() => [.016, .022]), { seg: 6, cima: [0, 0, 1], fecha: false });
    M.em({ p: [0, 0, .02], r: [PI / 2, 0, 0] }, () => M.torno([[.075, 0], [.07, .02], [.045, .045], [0, .055]], 0, 0, 0, 14));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5; M.esfera(cos(a) * .19, sen(a) * .19, .026, .012, .012, .01, 6); }
  },
  escudo_solar(M) {
    const C = [[-.18, .2], [0, .25], [.18, .2], [.19, .0], [.12, -.18], [0, -.3], [-.12, -.18], [-.19, .0]]; M.cor(0xf0bd4a, { mat: 'metal' });
    M.extruda(C, .022, 0, 0, 0, { chanfro: .007 }); M.cor(0xfaf6ff); M.extruda(C.map(([x, y]) => [x * .87, y * .89]), .022, 0, 0, .01, { chanfro: .005 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU; M.cor(i % 2 ? 0xffd860 : 0xf0a830, { mat: 'metal' });
      M.mecha(
        [cos(a) * .05, sen(a) * .05, .03], [cos(a) * .09, sen(a) * .09, .034], [cos(a) * (i % 2 ? .125 : .15), sen(a) * (i % 2 ? .125 : .15), .026], .022, .008,
        { cima: [0, 0, 1], n: 3 });
    }
    M.cor(0xf0bd4a, { mat: 'metal' }); M.em({ p: [0, 0, .03], r: [PI / 2, 0, 0] }, () => M.torno([[.06, -.005], [.06, .012], [0, .022]], 0, 0, 0, 16));
    M.cor(0xfff2b0, { mat: 'energia', contorno: 0 }); M.esfera(0, 0, .05, .028, .028, .014, 10); M.cor(0x2f63d8);
    M.extruda([[-.035, -.17], [.035, -.17], [0, -.255]], .012, 0, 0, .024, { chanfro: .003 });
  },
  escudo_boreal(M) {
    const C = [[-.1, .24], [0, .3], [.1, .24], [.2, .1], [.16, -.12], [0, -.33], [-.16, -.12], [-.2, .1]]; M.cor(0xdfeafc, { mat: 'metal' });
    M.extruda(C, .024, 0, 0, 0, { chanfro: .008 }); M.cor(0x3f7fc8); M.extruda(C.map(([x, y]) => [x * .84, y * .86]), .024, 0, 0, .01, { chanfro: .006 });
    M.cor(0x9fe4ff, { mat: 'olho', emis: .3, contorno: .5 });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + PI / 2;
      M.mecha([cos(a) * .02, sen(a) * .02, .03], [cos(a) * .07, sen(a) * .075, .044], [cos(a) * .125, sen(a) * .15, .028], .03, .018,
        { cima: [0, 0, 1], n: 4, seg: 5 });
    }
    M.cor(0xffffff, { mat: 'energia', contorno: 0 }); M.esfera(0, 0, .046, .022, .022, .012, 8);
    for (const s of [-1, 1]) for (const [x, y, l] of [[.17, .15, .11], [.185, .02, .08]]) cristal(M, [s * x, y, 0], [s * 1, .7, 0], .016, l, 0xa8ecff);
  },
  escudo_umbral(M) {
    const C = [[-.05, .2], [0, .3], [.05, .2], [.16, .26], [.13, .12], [.22, .04], [.13, -.06], [.12, -.2], [0, -.34], [-.12, -.2], [-.13, -.06], [-.22, .04],
      [-.13, .12], [-.16, .26]];
    M.cor(0x3a3052, { mat: 'metal' }); M.extruda(C, .026, 0, 0, 0, { chanfro: .01 }); M.cor(0x1c1630, { mat: 'metal' });
    M.extruda(C.map(([x, y]) => [x * .78, y * .8]), .026, 0, 0, .01, { chanfro: .006 }); M.cor(0x9a5af0, { mat: 'energia', contorno: 0 });
    for (const s of [-1, 1]) M.tubo([[s * .03, .15, .028], [s * .085, .06, .028], [s * .07, -.06, .028], [0, -.2, .028]], [.003, .007, .007, .003], { seg: 4 });
    M.cor(0xe8d8ff, { mat: 'olho', emis: .2 }); M.em({ p: [0, .02, .03] }, () => M.esfera(0, 0, 0, .062, .04, .022, 12));
    M.cor(0xb04aff, { mat: 'energia', contorno: .4 }); M.esfera(0, .02, .046, .02, .032, .012, 8); M.cor(0x5a4a80, { mat: 'metal' });
    for (const s of [-1, 1]) M.mecha([s * .1, .1, .01], [s * .2, .16, .04], [s * .27, .3, .02], .03, .024, { n: 5 });
  },
};
Armas.escudos = E;                                                              // js/mais/vitrine.js acrescenta os dele
for (const k in E) Reg.modelo['arma.' + k] = () => {
  const M = new Malha(); E[k](M); M.cor(0x6b4032);
  M.tubo([[-.07, .02, -.012], [-.06, .02, -.05], [.06, .02, -.05], [.07, .02, -.012]], .008, { seg: 5, cima: [0, 1, 0] }); return M;
};
// Na mão do jogador, o escudo é o que ele vestiu: troca a malha só durante o desenho dele
for (const f of ['prende', 'guarda']) { const f0 = Armas[f], ip = f === 'prende' ? 3 : 2; Armas[f] = (...a) => {
  const G = RPG.G, P = G && G.player, s = a[ip] === 'escudo' && P && a[1] === (P.corpo && P.corpo._pose) && P.equip.escudo, k = s && 'arma.' + s.k;
  if (!k || !E[s.k]) return f0(...a); const Rd = a[0], g0 = Rd.gm.get('arma.escudo'); Rd.gm.set('arma.escudo', Rd.malha(k));
  try { return f0(...a); } finally { if (g0) Rd.gm.set('arma.escudo', g0); else Rd.gm.delete('arma.escudo'); }
}; }
// Escudo no chão ou em vitrine: de frente, e não pelas costas como as outras armaduras
const parado = m => { const o = new Float32Array(12); for (let i = 0; i < 12; i++) o[i] = m[i]; return o; };
const centrada = (m, b, k) => {
  const t = Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) || 1, q = X34.sc(m, k / t, k / t, k / t);
  return X34.tr(q, -(b[0] + b[3]) / 2, -(b[1] + b[4]) / 2, -(b[2] + b[5]) / 2);
};
const mini0 = Armas.mini; Armas.mini = (Rd, m, it, L, s = .28, ...o) => {
  const q = typeof it === 'object' ? it : typeof it === 'number' ? ITEMS[it] : Reg.item[it]; if (!q || !E[q.key]) return mini0(Rd, m, it, L, s, ...o);
  const g = Rd.malha('arma.' + q.key); Rd.desenha(g, parado(centrada(m, g.bb, s * 1.5)), { luz: L, traco: .8 }); return true;
};
// Ícones: quem não tem desenho em texturas.js ganha uma foto do modelo 3D, recortada na silhueta, com contorno escuro e halo da raridade
const TAM = 96, INK = '#1d1734', cache = new Map(),
  INCLINA = { cha_lavanda: .75, cha_esquecer: .75, sopa_cogumelo: .55, ensopado: .55, bolo_mel: .5, banquete: .45, sashimi: .5 };
const tela = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true }); };
function fotografa(it) {
  const Rd = RPG.G && RPG.G.R; if (!Rd) return '';
  const g = Rd.malha(Armas.malha(it.key)), arma = it.tipo === 'arma', comprida = arma && !/pistola|grimorio/.test(it.classe);
  let m = X34.ry(X34.at(0, 0, -2), comprida ? .25 : it.classe === 'pistola' ? .2 : -.35);
  if (comprida) m = X34.rz(m, -.75); if (it.classe === 'grimorio') m = X34.rx(m, .9); if (INCLINA[it.key]) m = X34.rx(m, INCLINA[it.key]);
  const n = 384,
    c = Rd.retrato([{ malha: g, mats: parado(centrada(m, g.bb, .86)), traco: .45 }], n, n,
      { fov: .44, yaw: 0, sol: [-.4, .7, .75], luzSol: [1.65, 1.55, 1.42], amb: [.56, .57, .68] }),
    x = tela(n);
  x.drawImage(c, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data; let a = n, b = n, e = 0, h = 0;
  for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) if (d[(j * n + i) * 4 + 3] > 40) {
    if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > h) h = j;
  }
  if (e <= a) return '';
  const l = Math.max(e - a, h - b), k = TAM * 2 * .88 / l, w = (e - a) * k, q = (h - b) * k, X = TAM - w / 2, Y = TAM - q / 2, y = tela(TAM * 2),
    z = tela(TAM * 2), o = tela(TAM);
  y.imageSmoothingQuality = z.imageSmoothingQuality = o.imageSmoothingQuality = 'high';
  y.drawImage(x.canvas, a, b, e - a, h - b, X, Y, w, q); y.globalCompositeOperation = 'source-in'; y.fillStyle = INK; y.fillRect(0, 0, TAM * 2, TAM * 2);
  if (it.rar >= 2) {
    const c = it.col, r = z.createRadialGradient(TAM, TAM, 6, TAM, TAM, TAM); r.addColorStop(0, `rgba(${c},.6)`); r.addColorStop(1, `rgba(${c},0)`);
    z.fillStyle = r; z.fillRect(0, 0, TAM * 2, TAM * 2);
  }
  for (let i = 0; i < 12; i++) z.drawImage(y.canvas, Math.cos(i * .5236) * 4.2, Math.sin(i * .5236) * 4.2);
  z.drawImage(x.canvas, a, b, e - a, h - b, X, Y, w, q); o.drawImage(z.canvas, 0, 0, TAM, TAM); return o.canvas.toDataURL();
}
if (typeof Icons !== 'undefined') {
  const g0 = Icons.get; Icons.get = id => {
    const it = ITEMS[id]; if (!it || Icons.tem(it.key) || it.tipo === 'pocao' || it.tipo === 'ferramenta') return g0(id); let u = cache.get(id);
    if (u) return u; try { u = fotografa(it); } catch (e) { console.error('ícone 3D ' + it.key, e); } if (!u) return g0(id); cache.set(id, u); return u;
  };
}
})();

// ================= telas próprias: bigorna (martelar no compasso), mesa de runas e baú de guardar =================
(() => {
const R = RPG; let T = null, el = null, G = null, S = null;
const GLIFO = {                                                                // um traço por runa, em 24×24
  ignea: 'M12 2c1 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-9zM12 20c-2-1-2-3 0-5 2 2 2 4 0 5z',
    glacial: 'M12 2v20M4 7l16 10M20 7L4 17M9 4l3 3 3-3M9 20l3-3 3 3', trovao: 'M7 3h10L9 12h8L7 21M5 12h3',
    brisa: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a3 3 0 1 1-3 3',
  aurora: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 8l4 4-4 4-4-4zM5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
    umbra: 'M17 4a9 9 0 1 0 0 16A11 11 0 0 1 17 4zM10 12h4M12 10v4', raiz: 'M12 3v18M12 9L6 5M12 9l6-4M12 21l-6-4M12 21l6-4M8 13h8',
    veu: 'M12 2l9 10-9 10L3 12zM12 7v10M8 12h8M12 2v5M12 17v5',
};
const CSS = `
.fj{display:grid;grid-template-columns:minmax(220px,300px) 1fr minmax(240px,320px);gap:20px;height:100%;min-height:0}.fj>*{min-height:0;min-width:0}
.fj .painel{padding:18px;display:flex;flex-direction:column;min-height:0}.fj h3{font:700 17px/1.2 var(--f-texto);color:var(--ouro2);margin:0 0 12px}
.fj-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:8px;align-content:start;flex:1}
.fj-lista p{grid-column:1/-1;color:var(--texto2);font-size:14px;margin:10px 0 2px}
.fj-lista .tl-slot{position:relative}
.fj-m{position:absolute;left:4px;top:2px;font-size:12px;font-weight:800;color:var(--ouro);z-index:3;text-shadow:0 0 3px #0b0f2c,0 1px 2px #0b0f2c}
.fj-meio{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}
.fj-palco{position:relative;width:min(46vh,340px);aspect-ratio:1;display:grid;place-items:center;flex:none}
.fj-palco svg.fj-anel{position:absolute;inset:0;color:var(--cor,var(--ouro));opacity:.5;animation:fjgira 60s linear infinite}
.fj-palco::before{content:"";position:absolute;inset:16%;border-radius:50%;
  background:radial-gradient(circle,color-mix(in srgb,var(--cor,var(--ouro)) 46%,transparent),transparent 68%)}
.fj-peca{position:relative;width:46%;aspect-ratio:1;filter:drop-shadow(0 8px 10px rgba(5,6,24,.6));z-index:2}
.fj-peca img{width:100%;height:100%;object-fit:contain;image-rendering:auto}
.fj-peca.bate{animation:fjbate .2s}.fj-peca.pronto{animation:fjpronto .9s var(--mola)}@keyframes fjgira{to{transform:rotate(360deg)}}
@keyframes fjbate{40%{transform:translateY(5px) scale(1.08,.88);filter:brightness(2.4)}}
@keyframes fjpronto{0%{filter:brightness(4) saturate(0);transform:scale(.7)}45%{transform:scale(1.22) rotate(4deg)}}
.fj-nome{font:400 clamp(20px,3vh,28px)/1.2 var(--f-titulo);color:var(--rar,#fff)}.fj-est{display:flex;gap:7px;justify-content:center;height:18px}
.fj-est i{width:14px;height:14px;transform:rotate(45deg);background:rgba(120,134,200,.28);box-shadow:inset 0 0 0 1.5px rgba(200,210,255,.45)}
.fj-est i.on{background:linear-gradient(135deg,#fff6d2,var(--ouro));box-shadow:0 0 9px rgba(243,207,122,.8)}
.fj-est i.vem{animation:fjpisca 1.1s infinite alternate}@keyframes fjpisca{to{background:rgba(243,207,122,.65)}}
.fj-barra{position:relative;width:min(420px,86%);height:26px;background:rgba(7,9,30,.8);transform:skewX(-20deg);
  box-shadow:inset 0 0 0 2px rgba(243,207,122,.55);overflow:hidden}
.fj-barra b{position:absolute;top:0;bottom:0;left:calc(var(--z)*100%);width:calc(var(--l)*100%);background:linear-gradient(180deg,#fff2c0,#f0a83a);
  box-shadow:0 0 16px #ffb84a}
.fj-barra i{position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2.500px;left:0;background:#fff;box-shadow:0 0 10px #fff}
.fj-golpes{display:flex;gap:10px;justify-content:center;min-height:24px;font-weight:800}.fj-golpes span{color:var(--texto2)}
.fj-golpes .bom{color:var(--ouro)}.fj-golpes .mau{color:#9aa6d8}
.fj-num{width:100%;list-style:none;display:grid;gap:5px}
.fj-num li{display:grid;grid-template-columns:1fr auto 20px auto;gap:8px;align-items:baseline;font-size:15px}.fj-num span{color:var(--texto2)}
.fj-num b{font-weight:800}.fj-num em{font-style:normal;color:var(--bom);font-weight:800}.fj-num i{font-style:normal;color:var(--texto2);text-align:center}
.fj-custo{display:grid;gap:8px;margin:0 0 14px}.fj-custo li{display:flex;align-items:center;gap:10px;font-weight:700}.fj-custo img{width:34px;height:34px}
.fj-custo li>b{margin-left:auto}.fj-custo .falta b{color:var(--ruim)}.fj-custo .ok b{color:var(--bom)}
.fj-pe{margin-top:auto;display:grid;gap:10px}.fj-pe .botao{width:100%}.fj-frase{color:var(--texto2);font-size:14.500px;line-height:1.45;margin-bottom:14px}
.fj-runa{position:absolute;width:52px;height:52px;margin:-26px;left:calc(50% + var(--x)*50%);top:calc(50% + var(--y)*50%);display:grid;place-items:center;
  border-radius:50%;background:radial-gradient(circle at 40% 30%,color-mix(in srgb,var(--c) 36%,#141a40),#10143a);
  box-shadow:0 0 0 1.5px color-mix(in srgb,var(--c) 60%,transparent);z-index:3;transition:transform .2s var(--mola),box-shadow .2s}
.fj-runa svg{width:26px;height:26px;fill:none;stroke:var(--c);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.fj-runa:hover,.fj-runa:focus-visible,.fj-runa.sel{transform:scale(1.2);box-shadow:0 0 0 2.500px var(--c),0 0 20px var(--c)}
.fj-runa.tem::after{content:"";position:absolute;right:0;top:0;width:12px;height:12px;border-radius:50%;background:var(--bom)}
.fj-vazio{color:var(--texto2);max-width:320px}.bx{display:grid;grid-template-columns:1fr 1fr;gap:20px;height:100%;min-height:0}
.bx .painel{padding:18px;display:flex;flex-direction:column;min-height:0}.bx h3{font:700 18px/1.2 var(--f-texto);color:var(--ouro2);margin:0 0 12px}
.bx-g{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:7px;align-content:start;flex:1}
.bx-g .tl-slot,.fj-lista .tl-slot{width:100%;height:auto;aspect-ratio:1}.bx-a{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
@media (max-width:980px){
  .fj{grid-template-columns:minmax(150px,210px) 1fr minmax(190px,240px);gap:10px}.fj .painel,.bx .painel{padding:12px}.fj-palco{width:min(40vh,250px)}
  .fj-runa{width:44px;height:44px;margin:-22px}
}
@media (max-width:640px){
  .fj{grid-template-columns:1fr;grid-template-rows:auto auto auto;overflow:auto;height:100%}.fj-lista{max-height:148px}.fj-palco{width:min(62vw,240px)}
  .bx{grid-template-columns:1fr;grid-template-rows:1fr 1.4fr;gap:10px}.bx-g{grid-template-columns:repeat(6,minmax(0,1fr))}
}
@media (max-height:460px){.fj-palco{width:44vh}.fj-meio{gap:5px}.fj-frase{display:none}.fj-nome{font-size:18px}}`;
const pronto = g => {
  if (typeof Telas === 'undefined') { g.aviso('A oficina ainda está em obras'); return false; } T = Telas; el = T.el; G = g;
  if (!document.getElementById('rpg-css')) document.head.append(el('style', { id: 'rpg-css' }, CSS)); return true;
};
const pecas = f => { const P = G.player, v = R.PARTES.map(p => P.equip[p]).filter(s => s && f(s)), b = P.bag.s.filter(s => s && f(s)); return [v, b]; };
const espacoUI = (s, sel, ao) => {
  const b = T.espaco({ st: s }); if (s.m) b.append(el('b.fj-m', '+' + s.m)); if (s === sel) b.classList.add('sel');
  if (s !== sel) T.dica(b, () => T.dicaItem(G, s.id, { st: s, comparar: false })); b.addEventListener('click', () => { T.fechaDica(); ao(); }); return b;
};
const imagem = id => el('img', { src: Icons.get(id), alt: '' }), svgRuna = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GLIFO[k]}"/></svg>`;
const ANEL = '<svg class="fj-anel" viewBox="-100 -100 200 200"><g fill="none" stroke="currentColor"><circle r="97"/><circle r="90" stroke-width=".6"/><circle r="60" stroke-width=".6"/>' + Array.from({ length: 24 }, (_, i) => `<path d="M0 -97v7M0 -86l${i % 2 ? 4 : -4} 5" transform="rotate(${i * 15})"/>`).join('') + '</g></svg>';
const NUMS = [['dano', 'Dano por golpe'], ['def', 'Defesa']];

function custoUI(c) {
  const P = G.player,
    L = c.de.map(([k, n]) => {
      const t = k === 'erva' ? P.bag.count('erva') : P.bag.count(k);
      return el('li.' + (t >= n ? 'ok' : 'falta'), imagem(ID[k]), thing(ID[k]).name, el('b', `${Math.min(t, 999)}/${n}`));
    });
  L.push(el('li.' + (P.moedas >= c.moedas ? 'ok' : 'falta'), imagem(ID.moeda), 'Áureos', el('b', T.milhar(c.moedas)))); return el('ul.fj-custo', L);
}
// antes → depois de cada número da peça
function numeros(s, depois) {
  const a = R.ficha(s), b = R.ficha(depois), L = [];
  for (const [k, n] of NUMS) if (a[k] !== undefined && a[k] !== b[k] || (k === 'dano' && a.tipo === 'arma') || (k === 'def' && a.def)
  ) L.push([n, R.num(a[k] || 0), R.num(b[k] || 0), a[k] !== b[k]]);
  const A = a.bonusTotal || {}, B = b.bonusTotal || {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const x = A[k] || 0, y = B[k] || 0, q = R.BONUS[k]; if (Math.abs(x - y) < 1e-6 || !q) continue; const f = v => R.num(v * (q.x || 1)) + (q.pc ? '%' : '');
    L.push([q.nome, f(x), f(y), true]);
  }
  if (a.elem !== b.elem) L.push(['Elemento', a.elem ? R.ELEM[a.elem] : 'nenhum', R.ELEM[b.elem], true]);
  return el('ul.fj-num', L.map(([n, x, y, m]) => el('li', el('span', n), el('b', x), el('i', m ? '→' : ''), m ? el('em', y) : el('span', ''))));
}

Reg.tela.forja = {
  abre(g, arg) {
    if (!pronto(g)) { g.fecha(); return; } S = { modo: arg && arg.modo === 'runas' ? 'runas' : 'bigorna', sel: null, runa: null, jogo: null };
    S.c = T.casca(G, 'forja',
      S.modo === 'bigorna' ? { titulo: 'Bigorna', sub: 'Três marteladas no brilho certo', pe: [['Espaço', 'martelar'], ['Esc', 'fechar']] } : {
        titulo: 'Mesa de runas', sub: 'Toda arma sabe ler um pouco', pe: [['Clique', 'escolher a runa'], ['Esc', 'fechar']]
      });
    this.pinta();
  },
  fecha() { if (S && S.jogo) cancelAnimationFrame(S.jogo.q); S = null; if (T) T.fechaCasca(); },
  botao(b) { if (!S || !S.jogo || b !== 'ok') return false; bate(); return true; },
  tecla(g, k, e) {
    if (S && S.jogo && (k === 'Space' || k === 'KeyE' || k === 'Enter')) { bate(); return true; }
    if (S && !S.jogo && k === 'Space' && S.sel && S.modo === 'bigorna') { comecaJogo(); return true; } return T.teclas(g, k, e);
  },
  pinta() {
    if (!S) return; const f = S.modo === 'bigorna' ? R.podeMelhorar : R.podeEncantar, [v, b] = pecas(f), todos = [...v, ...b];
    if (!todos.includes(S.sel)) S.sel = G.player.item && todos.includes(G.player.item) ? G.player.item : todos[0] || null;
    const s = S.sel, esc = q => () => { if (S.jogo) return; S.sel = q; T.som('click'); this.pinta(); }, lista = el('div.fj-lista.rola');
    if (v.length) lista.append(el('p', 'Vestido'), ...v.map(q => espacoUI(q, s, esc(q))));
    if (b.length) lista.append(el('p', 'Na mochila'), ...b.map(q => espacoUI(q, s, esc(q))));
    const troca = el('button.botao.fantasma', { onclick: () => G.abre('mochila', { aba: 'fabricar', estacao: S.modo }) },
      S.modo === 'bigorna' ? 'Fabricar na bigorna' : 'Fabricar na mesa'),
      esq = el('section.painel', el('h3', S.modo === 'bigorna' ? 'O que vai ao fogo?' : 'O que vai aprender a ler?'), lista,
        el('div.fj-pe', { st: 'margin-top:12px' }, troca));
    if (!s) {
      T.limpa(S.c, el('div.fj', esq, el('section.fj-meio', el('p.fj-vazio', 'Traga uma arma ou armadura. Tábuas não contam, por mais afiadas que estejam.'
      )), el('section.painel')));
      return;
    }
    if (S.modo === 'bigorna') bigorna(s, esq); else runas(s, esq);
  },
};
function palco(s, cor, dentro) {
  return el('div.fj-palco', { st: `--cor:${cor}` }, el('div', { html: ANEL }).firstChild, S.peca = el('div.fj-peca', imagem(s.id)), dentro);
}
const estrelas = (n, vem) => el('div.fj-est', [1, 2, 3, 4, 5].map(i => el('i' + (i <= n ? '.on' : i === n + 1 && vem ? '.vem' : ''))));
function bigorna(s, esq) {
  const c = R.custoMelhora(s), m = s.m || 0, ok = c && R.podePagar(c), d = c && { ...s, m: m + 1 };
  S.zona = el('div.fj-golpes'); S.barra = el('div.fj-barra', { hidden: true, st: '--z:.4;--l:.2' }, el('b'), S.agulha = el('i'));
  S.botao = el(
    'button.botao.pri', { disabled: !ok, onclick: () => S.jogo ? bate() : comecaJogo() }, !c ? 'No limite da forja' : ok ? `Forjar +${m + 1}` : 'Falta material'
  );
  const dir = el('section.painel', el('h3', c ? `De +${m} para +${m + 1}` : 'Não há mais o que tirar'), c && numeros(s, d),
    el('p.fj-frase', { st: 'margin-top:14px' },
      c ? 'A peça sempre sobe. Três marteladas certeiras devolvem metade do material.' : 'Cinco estrelas. O ferreiro tirou o chapéu.'),
    c && custoUI(c), el('div.fj-pe', S.botao));
  T.limpa(S.c, el('div.fj', esq, el(
    'section.fj-meio', { d: { rar: R.rar(s) } }, palco(s, RAR[R.rar(s)].cor), el('div.fj-nome', R.nome(s)), estrelas(m, !!c), S.barra, S.zona), dir));
}
// O compasso: a agulha vai e volta, cada vez mais rápida, e a zona de brilho encolhe e muda de lugar
function comecaJogo() {
  const s = S.sel, c = s && R.custoMelhora(s); if (!c || !R.podePagar(c)) { T.recado('Falta material', 'ruim'); return; }
  const J = S.jogo = { n: 0, bons: 0, t0: performance.now(), p: 0 }; S.barra.hidden = false; S.botao.textContent = 'Martelar!';
  T.limpa(S.zona, el('span', 'Acerte quando a agulha passar no brilho')); novaZona();
  const anda = t => {
    if (!S || S.jogo !== J) return; const v = 1.05 + J.n * .28, q = ((t - J.t0) / 1000 * v) % 2; J.p = q < 1 ? q : 2 - q; S.agulha.style.left = J.p * 100 + '%';
    J.q = requestAnimationFrame(anda);
  };
  J.q = requestAnimationFrame(anda);
}
const novaZona = () => {
  const J = S.jogo; J.l = .23 - J.n * .035; J.z = .12 + Math.random() * (.76 - J.l); S.barra.style.setProperty('--z', J.z);
  S.barra.style.setProperty('--l', J.l);
};
function bate() {
  const J = S.jogo; if (!J || J.fim) return; const bom = J.p >= J.z - .012 && J.p <= J.z + J.l + .012; J.n++; if (bom) J.bons++;
  if (J.n === 1) S.zona.replaceChildren(); S.zona.append(el('span.' + (bom ? 'bom' : 'mau'), bom ? 'Clang!' : 'Tonc.'));
  T.som(bom ? 'forja' : 'click', { p: 1 + J.n * .12 }); if (!Reg.som.forja && bom) R.som('forja');
  S.peca.classList.remove('bate'); void S.peca.offsetWidth; S.peca.classList.add('bate'); if (J.n < 3) { novaZona(); return; } J.fim = 1;
  cancelAnimationFrame(J.q);
  setTimeout(() => {
    if (!S || S.jogo !== J) return; const s = S.sel, ok = R.melhora(s, J.bons === 3); S.jogo = null; Reg.tela.forja.pinta(); T.bolsa(G);
    if (!ok) { T.recado('Não deu para forjar', 'ruim'); return; } S.peca.classList.add('pronto');
    T.recado(J.bons === 3 ? `${R.nome(s)}: têmpera perfeita, metade do material de volta` : `${R.nome(s)}`, 'bom');
  }, 380);
}
function runas(s, esq) {
  const k = S.runa && R.RUNAS[S.runa] ? S.runa : s.e || null, q = k && R.RUNAS[k], onde = R.ondeDe(ITEMS[s.id]), c = k && R.custoRuna(s, k), igual = s.e === k,
    ok = c && !igual && R.podePagar(c), L = Object.keys(R.RUNAS);
  const roda = L.map((r, i) => {
    const a = i / L.length * 6.283 - 1.571, x = R.RUNAS[r];
    return el('button.fj-runa' + (r === k ? '.sel' : '') + (s.e === r ? '.tem' : ''), {
      st: `--c:${x.cor};--x:${(Math.cos(a) * .86).toFixed(3)};--y:${(Math.sin(a) * .86).toFixed(3)}`, html: svgRuna(r), 'aria-label': `Runa ${x.nome}`,
      title: `Runa ${x.nome}`, onclick: () => { S.runa = r; T.som('click'); Reg.tela.forja.pinta(); }
    });
  });
  const grava = () => {
    if (!R.encanta(s, k)) { T.recado('Não deu para gravar', 'ruim'); return; } Reg.tela.forja.pinta(); T.bolsa(G); S.peca.classList.add('pronto');
    T.recado(`Runa ${q.nome} gravada em ${R.nome(s)}`, 'bom');
  };
  const dir = el('section.painel', el('h3', q ? `Runa ${q.nome}` : 'Escolha uma runa'),
    q ? el('p.fj-frase', q.frase) : el('p.fj-frase', 'Oito palavras antigas. Cada uma muda a peça de um jeito, e só cabe uma por vez.'),
    q && !igual && numeros(s, { ...s, e: k }), q && el('p.fj-frase', { st: `margin-top:14px;color:${q.cor}` }, q.texto(onde)), c && !igual && custoUI(c),
    el('div.fj-pe', q && el(
      'button.botao.pri', { disabled: !ok, onclick: grava }, igual ? 'Já está gravada' : ok ? s.e ? 'Trocar a runa' : 'Gravar a runa' : 'Falta material')));
  T.limpa(S.c, el('div.fj', esq, el('section.fj-meio', { d: { rar: R.rar(s) } }, palco(s, q ? q.cor : '#9fb0ff', roda), el('div.fj-nome', R.nome(s)),
    el('p.sub', s.e ? `Runa atual: ${R.RUNAS[s.e].nome}` : 'Sem runa')), dir));
}

// ---- baú ----
Reg.tela.bau = {
  abre(g, a) {
    if (!pronto(g)) { g.fecha(); return; }
    S = { L: R.armazem(a.x, a.y, a.z), c: T.casca(G, 'bau', {
      titulo: 'Baú', sub: 'O que ficar aqui, fica aqui', pe: [['Clique', 'mover a pilha'], ['Esc', 'fechar']]
    }) };
    R.som('bau'); this.pinta();
  },
  fecha() { S = null; if (T) T.fechaCasca(); }, tecla(g, k, e) { return T.teclas(g, k, e); },
  pinta() {
    const B = G.player.bag.s,
      casa = (de, para, i) => {
        const s = de[i], b = T.espaco(s ? { st: s } : { id: null });
        if (s) {
          T.dica(b, () => T.dicaItem(G, s.id, { st: s, comparar: false }));
          b.addEventListener('click', () => {
            T.fechaDica(); if (!move(de, para, i)) T.recado('Não cabe mais nada desse lado', 'ruim'); else T.som('pop'); Bus.emit('mochila'); this.pinta();
          });
        }
        return b;
      };
    const iguais = () => {
      const tem = new Set(S.L.filter(Boolean).map(s => s.id)); B.forEach((s, i) => { if (s && i >= 9 && tem.has(s.id)) move(B, S.L, i); }); T.som('pop');
      Bus.emit('mochila'); this.pinta();
    },
      tudo = () => { S.L.forEach((s, i) => { if (s) move(S.L, B, i); }); T.som('pop'); Bus.emit('mochila'); this.pinta(); };
    T.limpa(S.c, el('div.bx', el('section.painel', el('h3', 'No baú'), el('div.bx-g.rola', S.L.map((_, i) => casa(S.L, B, i))),
      el('div.bx-a', el('button.botao', { onclick: iguais }, 'Guardar os iguais'), el('button.botao', { onclick: tudo }, 'Pegar tudo'))
    ), el('section.painel', el('h3', 'Na mochila'), el('div.bx-g.rola', B.map((_, i) => casa(B, S.L, i))))));
  },
};
function move(de, para, i) {
  const s = de[i], M = maxStack(s.id), n0 = s.n; if (ITEMS[s.id] && ITEMS[s.id].tipo === 'missao') return false;
  if (M > 1) for (const q of para) if (q && q.id === s.id && q.n < M) {
    const k = Math.min(s.n, M - q.n); q.n += k; s.n -= k; if (!s.n) { de[i] = null; return true; }
  }
  const j = para.findIndex((q, x) => !q && (para.length < 40 || x >= 9)), v = j >= 0 ? j : para.indexOf(null); if (v < 0) return s.n < n0; para[v] = s;
  de[i] = null; return true;
}
})();
