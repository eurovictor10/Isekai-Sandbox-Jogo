// Isekai Sandbox — bênçãos (classes), a árvore de 40 estrelas e as passivas que ela acorda. Estende o global RPG.
'use strict';
/* COMO LER
   RPG.CLASSES[k] = { nome, titulo, lema, desc, estilo, cor, ramo, arma, kit, barras: { vida, dano, magia, agil } (1..5) }
   RPG.RAMOS[k]   = { nome, constelacao, cor, frase }. Reg.no[k].x e .y vão de 0 a 100 dentro do quadro do ramo (y cresce para baixo; a raiz fica embaixo).
   Reg.no[k]      = { chave, ramo, x, y, nome, desc, custo (por nível), max, req (todas), nivel (mínimo do herói), magia, bonus (por nível), passiva }
                    Um nó pode ter magia e passiva ao mesmo tempo. Todas as 31 magias de Reg.magia têm um nó.
   RPG.aprende(k) · RPG.podeAprender(k) · RPG.motivo(k) → por que ainda não dá ('' = dá)
   RPG.magiasConhecidas() → chaves para pôr em P.magias e P.suprema
   RPG.poeMagia(casa 0..3 | 'suprema', chave) · RPG.esquece() devolve os pontos · RPG.escolheClasse(k) */
(() => {
const R = RPG, raiz = 94;

// ================= as cinco bênçãos =================
R.CLASSES = {
  lamina: {
    nome: 'Lâmina', titulo: 'Bênção da Lâmina', lema: 'Fique entre eles e o perigo.', cor: '#ff7a6a', ramo: 'lamina', arma: 'espada_ferro',
      estilo: 'Corpo a corpo · resistente',
    desc: 'Espada, escudo e teimosia. Apara golpes, encadeia combos e aguenta o que ninguém mais aguenta.', barras: { vida: 5, dano: 4, magia: 1, agil: 3 },
    bonus: { hp: 20, def: 1 }, cresce: { hp: 3, def: .12 }, kit: [['espada_ferro', 1], ['escudo_carvalho', 1]
    ], veste: ['escudo_carvalho'], reserva: ['corpo_couro', 'botas_couro']
  },
  arcano: {
    nome: 'Arcano', titulo: 'Bênção Arcana', lema: 'O mundo é feito de perguntas. Algumas queimam.', cor: '#7ab8ff', ramo: 'arcano', arma: 'cajado_aprendiz',
      estilo: 'Longa distância · elementos',
    desc: 'Fogo, gelo, raio, luz e sombra na ponta de um cajado. Frágil de perto, inesquecível de longe.', barras: { vida: 2, dano: 5, magia: 5, agil: 2 },
    bonus: { mana: 30, regenMana: .4 }, cresce: { mana: 3, magia: .5 }, kit: [['cajado_aprendiz', 1], ['pocao_mana', 3]
    ], veste: [], reserva: ['cabeca_mago', 'corpo_mago']
  },
  pacto: {
    nome: 'Pacto', titulo: 'Bênção do Pacto', lema: 'Ninguém luta sozinho. Nem quem chegou sozinho.', cor: '#c98bff', ramo: 'pacto', arma: 'grimorio_pactos',
      estilo: 'Invocações · controle',
    desc: 'Um grimório cheio de nomes, e cada nome atende quando você chama. O lobo já está esperando.', barras: { vida: 3, dano: 3, magia: 4, agil: 2 },
    bonus: { mana: 20, hp: 8 }, cresce: { mana: 2.2, hp: 1, magia: .4 }, kit: [['grimorio_pactos', 1], ['pocao_mana', 3]
    ], veste: [], reserva: ['cabeca_mago', 'corpo_mago']
  },
  engenho: {
    nome: 'Engenho', titulo: 'Bênção do Engenho', lema: 'Se não funcionar, aumente a pressão.', cor: '#ffb45c', ramo: 'engenho', arma: 'pistola_cobre',
      estilo: 'Média distância · armadilhas',
    desc: 'Pistola, bombas e torretas a vapor. Prepare o terreno, puxe o gatilho e finja que era esse o plano.', barras: {
      vida: 3, dano: 4, magia: 2, agil: 3
    },
    bonus: { hp: 10, sorte: 5 }, cresce: { hp: 1.6, dano: .4 }, kit: [['pistola_cobre', 1], ['engrenagem_item', 4], ['lingote_cobre', 6]
    ], veste: [], reserva: ['corpo_couro', 'cabeca_couro']
  },
  vento: {
    nome: 'Vento', titulo: 'Bênção do Vento', lema: 'Quando notarem, você já passou.', cor: '#7cf0c4', ramo: 'vento', arma: 'arco_madeira',
      estilo: 'Arco e adagas · mobilidade',
    desc: 'Arco para quem está longe, adagas para quem chegou perto demais. Ninguém corre como você.', barras: { vida: 2, dano: 4, magia: 2, agil: 5 },
    bonus: { vel: 4, crit: .03, vigor: 15 }, cresce: { hp: .8, vigor: .5, crit: .001 }, kit: [['arco_madeira', 1], ['adagas_ferro', 1]
    ], veste: [], reserva: ['corpo_couro', 'botas_couro']
  },
};
const KIT_COMUM = [['picareta_madeira', 1], ['machado_madeira', 1], ['pocao_vida', 3], ['pao', 5], ['tocha', 8]];

// ================= os ramos: cada um é uma constelação =================
R.RAMOS = {
  lamina: { nome: 'Caminho da Lâmina', constelacao: 'A Espada Fincada', cor: '#ff7a6a', frase: 'Oito estrelas em linha reta. Dizem que apontam para casa.' },
  arcano: { nome: 'Caminho Arcano', constelacao: 'O Olho Aberto', cor: '#7ab8ff', frase: 'Quem olha para ela por muito tempo sente que ela olha de volta.' },
  pacto: {
    nome: 'Caminho do Pacto', constelacao: 'O Lobo que Espera', cor: '#c98bff', frase: 'No inverno ele deita sobre Cristália e não se mexe até a primavera.'
  },
  engenho: {
    nome: 'Caminho do Engenho', constelacao: 'A Grande Engrenagem', cor: '#ffb45c', frase: 'A única constelação com manual de instruções. Ninguém leu.'
  },
  vento: { nome: 'Caminho do Vento', constelacao: 'A Andorinha', cor: '#7cf0c4', frase: 'Os marinheiros de Zéfira seguem a ponta da asa.' },
};
const no = (chave, ramo, x, y, nome, desc, o = {}) => {
  Reg.no[chave] = { chave, ramo, x, y, nome, desc, custo: 1, max: 1, req: [], nivel: 1, bonus: null, passiva: null, magia: null, ...o };
};
// --- Lâmina: pomo, guarda em três estrelas, fio e ponta ---
no('lam_raiz', 'lamina', 50, raiz, 'Primeiro Corte', 'Toda lenda começa com um golpe torto. O seu solta uma lâmina de vento.',
  { max: 3, magia: 'lamina_vento', bonus: { dano: 3 } });
no('lam_grito', 'lamina', 24, 70, 'Grito de Guerra', 'Encha os pulmões e lembre a todos, inclusive a você, de que ainda há luta.',
  { req: ['lam_raiz'], magia: 'grito_guerra', bonus: { hp: 12 }, nivel: 2 });
no('lam_combo', 'lamina', 50, 73, 'Quarto Compasso',
  'A cada quatro acertos seguidos, o último causa 45% a mais e atordoa. O tempo também se marca com o pé: a terra responde com espinhos.',
  { req: ['lam_raiz'], magia: 'espinhos_terra', passiva: 'combo_maior', nivel: 3 });
no('lam_aparo', 'lamina', 76, 70, 'Espelho de Aço', 'Aparar no instante certo devolve o golpe em dobro para o dono e cura 5% da sua vida.',
  { req: ['lam_raiz'], passiva: 'aparo_perfeito', nivel: 4 });
no('lam_sede', 'lamina', 50, 51, 'Sede do Aço', 'A lâmina bebe, você se cura: 2% do dano causado vira vida por nível.',
  { req: ['lam_combo'], max: 3, bonus: { roubo: 2 }, passiva: 'roubo_vida', nivel: 7 });
no('lam_mil', 'lamina', 41, 30, 'Mil Lâminas', 'São vinte e quatro. O nome foi escolhido por alguém que estava do outro lado.',
  { req: ['lam_sede', 'lam_grito'], custo: 2, magia: 'mil_laminas', nivel: 11 });
no('lam_bastiao', 'lamina', 59, 30, 'Último Bastião',
  'Um golpe que mataria deixa você de pé, com 1 de vida, a cada 90 segundos. E a teimosia aprende a virar parede de luz.',
  { req: ['lam_sede', 'lam_aparo'], custo: 2, magia: 'barreira_luz', passiva: 'ultimo_bastiao', bonus: { hpPc: 5 }, nivel: 13 });
no('lam_dimensao', 'lamina', 50, 6, 'Corte Dimensional', 'Um único golpe, tão reto que o mundo demora a perceber que foi partido.',
  { req: ['lam_mil', 'lam_bastiao'], custo: 3, magia: 'corte_dimensional', bonus: { critDano: 15 }, nivel: 18 });
// --- Arcano: um olho com pupila de fogo ---
no('arc_raiz', 'arcano', 50, raiz, 'Primeira Centelha', 'Você pediu uma vela. Veio uma lança de fogo.', { max: 3, magia: 'lanca_ignea', bonus: { magia: 3 } });
no('arc_gelo', 'arcano', 22, 74, 'Inverno de Bolso', 'Estilhaços que freiam quem corre. Cabem na palma da mão, mas não por muito tempo.',
  { req: ['arc_raiz'], magia: 'estilhaco_glacial', bonus: { elemental: 4 }, nivel: 2 });
no('arc_raio', 'arcano', 78, 74, 'Dedos de Trovão', 'O raio salta de um inimigo a outro, como fofoca em vila pequena.',
  { req: ['arc_raiz'], magia: 'corrente_raios', bonus: { elemental: 4 }, nivel: 3 });
no('arc_fluxo', 'arcano', 50, 62, 'Rio Interior',
  'Respire. A mana sempre esteve ali, só faltava silêncio. E rio nenhum corre se você mandar parar: Prisão de Gelo.',
  { req: ['arc_raiz'], max: 3, magia: 'prisao_gelo', bonus: { mana: 12, regenMana: .8 }, passiva: 'fluxo', nivel: 4 });
no('arc_luz', 'arcano', 12, 45, 'Vela Acesa', 'Uma luz pequena que fecha feridas grandes. Funciona melhor em quem você gosta.',
  { req: ['arc_gelo'], magia: 'cura_luz', bonus: { hp: 15 }, nivel: 6 });
no('arc_sombra', 'arcano', 88, 45, 'O Outro Lado da Vela', 'Toda luz tem um lugar aonde não chega. Você acabou de arremessá-lo.',
  { req: ['arc_raio'], magia: 'esfera_sombria', bonus: { elemental: 6 }, nivel: 8 });
no('arc_eco', 'arcano', 50, 34, 'Eco Arcano',
  'Às vezes a magia gosta tanto de ser lançada que volta: 14% de chance por nível de não gastar mana e voltar quase pronta. E o maior eco que existe é a Tempestade.',
  { req: ['arc_fluxo', 'arc_luz', 'arc_sombra'], custo: 2, max: 2, magia: 'tempestade', passiva: 'eco_arcano', nivel: 12 });
no('arc_supremo', 'arcano', 50, 6, 'Assinatura no Céu', 'Escreva seu nome lá em cima. A tinta é um meteoro.',
  { req: ['arc_eco'], custo: 3, magia: 'meteoro', bonus: { magia: 10 }, nivel: 18 });
// --- Pacto: focinho, orelhas e olhos de um lobo ---
no('pac_raiz', 'pacto', 50, raiz, 'O Nome do Lobo', 'Ele tem um nome antigo, cheio de vento. Você é a primeira pessoa a pronunciar direito.',
  { max: 3, magia: 'lobo_lunar', bonus: { magia: 2, mana: 6 } });
no('pac_golem', 'pacto', 30, 76, 'Pedra que Escuta', 'Demora a responder. Depois não sai mais da sua frente.',
  { req: ['pac_raiz'], magia: 'golem_runico', nivel: 4 });
no('pac_fenix', 'pacto', 70, 76, 'Cinza Teimosa', 'Já morreu onze vezes. Conta cada uma com orgulho.', { req: ['pac_raiz'], magia: 'fenix', nivel: 5 });
no('pac_extra', 'pacto', 50, 60, 'Mesa Posta', 'Sempre cabe mais um: +1 criatura invocada ao mesmo tempo por nível.',
  { req: ['pac_raiz'], custo: 2, max: 2, passiva: 'invocacao_extra', nivel: 6 });
no('pac_mare', 'pacto', 16, 46, 'Carta ao Mar', 'Você escreveu, dobrou, jogou nas ondas. A resposta tem escamas.',
  { req: ['pac_golem'], magia: 'serpente_mare', nivel: 9 });
no('pac_cavaleiro', 'pacto', 84, 46, 'Juramento Vazio', 'A armadura está oca, mas o juramento lá dentro ainda pesa.',
  { req: ['pac_fenix'], magia: 'cavaleiro_espectral', nivel: 10 });
no('pac_elo', 'pacto', 50, 32, 'Elo Vital',
  'O que elas ferem cura você (8% por nível), e 12% do que fere você, elas dividem. Todo laço puxa. O Buraco Negro só não sabe a hora de parar.',
  { req: ['pac_extra', 'pac_mare', 'pac_cavaleiro'], custo: 2, max: 2, magia: 'buraco_negro', passiva: 'elo_vital', nivel: 13 });
no('pac_dragao', 'pacto', 50, 6, 'A Última Assinatura', 'Há um contrato no fim do grimório, em letra maior que a página. Assine.',
  { req: ['pac_elo'], custo: 3, magia: 'dragao_ancestral', bonus: { manaPc: 10 }, nivel: 20 });
// --- Engenho: uma roda dentada ---
no('eng_raiz', 'engenho', 50, raiz, 'Caixa de Ferramentas', 'Chave, pinça e uma bomba de éter que Octávia jura que é estável.',
  { max: 3, magia: 'bomba_eter', bonus: { dano: 3 } });
no('eng_torreta', 'engenho', 20, 78, 'Vigia de Latão', 'Três pernas, um cano e nenhuma paciência.', { req: ['eng_raiz'], magia: 'torreta_vapor', nivel: 2 });
no('eng_sucata', 'engenho', 80, 78, 'Nada se Perde', 'Fabricar tem 25% de chance de devolver um ingrediente, e máquinas deixam o dobro de peças.',
  { req: ['eng_raiz'], passiva: 'sucata', nivel: 3 });
no('eng_calibre', 'engenho', 50, 66, 'Calibre Fino', 'Pistolas e martelos causam 7% a mais por nível, e a pistola ganha 3% de crítico.',
  { req: ['eng_raiz'], max: 3, passiva: 'calibre', nivel: 4 });
no('eng_insone', 'engenho', 10, 46, 'Vigia Insone', 'Mola nova, óleo bom, café: torretas e autômatos com 30% a mais de vida e dano por nível.',
  { req: ['eng_torreta'], custo: 1, max: 2, passiva: 'torreta_melhor', nivel: 8 });
no('eng_valvula', 'engenho', 90, 46, 'Válvula de Alívio',
  'Quando você apanha, 30% de chance de a armadura soltar vapor e afastar todo mundo. Aberta de propósito, vira Muralha de Chamas.',
  { req: ['eng_sucata'], magia: 'muralha_chamas', passiva: 'armadura_reativa', bonus: { defPc: 6 }, nivel: 9 });
no('eng_automato', 'engenho', 50, 34, 'Parente do Parafuso', 'Tobias diz que é primo de segundo grau. Soca como parente próximo.',
  { req: ['eng_calibre', 'eng_insone'], custo: 2, magia: 'automato_aliado', nivel: 12 });
no('eng_sobrecarga', 'engenho', 50, 6, 'Sobrecarga', 'O ponteiro passou do vermelho. Existe uma cor depois do vermelho.',
  { req: ['eng_automato', 'eng_valvula'], custo: 3, magia: 'sobrecarga', bonus: { recarga: 8 }, nivel: 18 });
// --- Vento: asas abertas ---
no('ven_raiz', 'vento', 50, raiz, 'Pé na Estrada', 'Um passo, e o vento completa os outros dez.', { max: 3, magia: 'passo_vento', bonus: { vel: 2, dano: 1.5 } }
);
no('ven_pulo', 'vento', 34, 72, 'Degrau Invisível', 'O segundo pulo só existe para quem não olha para baixo. Pule de novo no ar.',
  { req: ['ven_raiz'], passiva: 'pulo_duplo', nivel: 2 });
no('ven_marca', 'vento', 66, 72, 'Marca do Caçador', 'Escolha um. Agora só existe ele no mundo.', { req: ['ven_raiz'], magia: 'marca_cacador', nivel: 3 });
no('ven_esquiva', 'vento', 12, 40, 'Onde Você Estava', 'A esquiva perfeita deixa você veloz por 4 s e devolve 12% da mana. O golpe seguinte é crítico.',
  { req: ['ven_pulo'], passiva: 'esquiva_critica', nivel: 6 });
no('ven_chuva', 'vento', 88, 40, 'Previsão do Tempo', 'Céu limpo com pancadas isoladas de flechas.', { req: ['ven_marca'], magia: 'chuva_flechas', nivel: 7 });
no('ven_olho', 'vento', 50, 54, 'Olho de Andorinha', 'Quanto mais longe o alvo, melhor: até 9% de dano a mais por nível a partir de dez blocos.',
  { req: ['ven_raiz'], max: 3, passiva: 'tiro_longo', bonus: { crit: .01 }, nivel: 5 });
no('ven_sombra', 'vento', 38, 26, 'Passo Sombrio', 'Entre uma piscada e outra, você troca de lado.',
  { req: ['ven_esquiva', 'ven_olho'], custo: 2, magia: 'passo_sombrio', nivel: 12 });
no('ven_salva', 'vento', 62, 8, 'Salva Astral', 'Uma flecha para cada estrela que você contou quando não conseguia dormir.',
  { req: ['ven_sombra', 'ven_chuva'], custo: 3, magia: 'salva_astral', bonus: { crit: .03 }, nivel: 18 });

// O que cada passiva promete. Quem escreve combate, magia e invocação pode ler com RPG.passiva(chave)
R.PASSIVAS = {
  combo_maior: 'a cada 4 acertos seguidos o golpe sai mais forte e atordoa (aqui)',
  aparo_perfeito: 'aparar devolve o dano em dobro e cura (aqui, no evento aparou)', roubo_vida: 'cura parte do dano (vem em RPG.at.roubo)',
  ultimo_bastiao: 'sobrevive a um golpe mortal a cada 90 s (aqui)', fluxo: 'mais mana (RPG.at)',
    eco_arcano: 'chance de a magia não custar nada (aqui, no evento magia)',
  invocacao_extra: 'nível = quantas invocações a mais (somar a Invoca.max)', elo_vital: 'invocações curam o dono e dividem o dano (aqui)',
    sucata: 'fabricar às vezes devolve material (receitas.js)',
  calibre: 'pistola e martelo mais fortes (aqui)', torreta_melhor: 'torretas e autômatos com +30% por nível (aqui, ao criar)',
    armadura_reativa: 'vapor ao apanhar (aqui)',
  pulo_duplo: 'um pulo a mais no ar (jogador.js)', esquiva_critica: 'velocidade, mana e crítico na esquiva perfeita (aqui, no evento esquiva-perfeita)',
    tiro_longo: 'dano cresce com a distância (aqui)',
};

// ================= aprender =================
const P_ = () => R.G.player;
R.magiasConhecidas = () => { const P = P_(), L = []; for (const k in P.nos) if (P.nos[k] && Reg.no[k] && Reg.no[k].magia) L.push(Reg.no[k].magia); return L; };
R.motivo = k => {
  const n = Reg.no[k], P = P_(); if (!n) return 'Estrela desconhecida'; const nv = P.nos[k] || 0; if (nv >= n.max) return 'Já brilha por inteiro';
  const f = n.req.find(q => !P.nos[q]); if (f) return `Acenda antes: ${Reg.no[f].nome}`; if ((P.nivel || 1) < n.nivel) return `Pede nível ${n.nivel}`;
  return (P.pontos || 0) < n.custo ? `Faltam pontos (${P.pontos || 0} de ${n.custo})` : '';
};
R.podeAprender = k => R.motivo(typeof k === 'object' ? k.chave : k) === '';
const ehSuprema = m => {
  const d = Reg.magia[m]; return d ? d.tipo === 'suprema' : /meteoro|tempestade|buraco|dimensional|sobrecarga|salva|ancestral/.test(m);
};
// Põe a magia nova na primeira casa livre, para o jogador sentir na hora que ganhou algo
function encaixa(P, m) {
  if (P.magias.includes(m) || P.suprema === m) return; if (ehSuprema(m)) { if (!P.suprema) P.suprema = m; return; } const i = P.magias.indexOf(null);
  if (i >= 0) P.magias[i] = m;
}
R.poeMagia = (casa, m) => {
  const P = P_(); if (m && !R.magiasConhecidas().includes(m)) return false;
  if (casa === 'suprema') { if (m && !ehSuprema(m)) return false; P.suprema = m || null; }
  else { if (m && ehSuprema(m)) return false; const j = m ? P.magias.indexOf(m) : -1; if (j >= 0) P.magias[j] = P.magias[casa]; P.magias[casa] = m || null; }
  Bus.emit('magias', P.magias, P.suprema); return true;
};
function acende(P, k) {
  const n = Reg.no[k], nv = P.nos[k] = (P.nos[k] || 0) + 1; if (nv === 1 && n.magia) encaixa(P, n.magia); R.recalcula(); Bus.emit('aprendeu', k, nv);
}
R.aprende = q => {
  const k = typeof q === 'object' ? q.chave : q, P = P_(); if (R.motivo(k)) return false; P.pontos -= Reg.no[k].custo; acende(P, k); return true;
};
// Devolve todos os pontos gastos. A raiz da bênção continua acesa no nível 1, porque foi presente
R.esquece = () => {
  const P = P_(), r = P.classe && raizDe(P.classe); let n = 0; for (const k in P.nos) if (Reg.no[k]) n += Reg.no[k].custo * (P.nos[k] - (k === r ? 1 : 0));
  P.nos = {}; P.pontos = (P.pontos || 0) + n;
  P.magias = [null, null, null, null]; P.suprema = null; if (r) acende(P, r); else R.recalcula(); Bus.emit('esqueceu', n); return n;
};
const raizDe = c => Object.keys(Reg.no).find(k => Reg.no[k].ramo === R.CLASSES[c].ramo && !Reg.no[k].req.length);

// ================= bênção inicial =================
function daKit(P, k, prov) {
  const c = R.CLASSES[k], s = []; P._kit = [];
  const poe = (q, n, vestir) => {
    const id = ID[q], it = thing(id); if (vestir && it.parte) { P.equip[it.parte] = { k: q, id, n: 1 }; return; } const antes = P.bag.s.slice();
    P.bag.add(q, n); P.bag.s.forEach((x, i) => { if (x && antes[i] !== x) s.push(x); });
  };
  for (const [q, n] of c.kit) poe(q, n, c.veste.includes(q)); for (const [q, n] of KIT_COMUM) poe(q, n); for (const q of c.reserva) poe(q, 1);
  P.moedas = Math.max(P.moedas || 0, 30); P._kit = s; P._kitProv = !!prov;
}
// Escolher a bênção: dá a arma, o equipamento e acende a primeira estrela do ramo
R.escolheClasse = (k, prov) => {
  const P = P_(), c = R.CLASSES[k]; if (!c) return false; const tinha = P._kitProv || !P.classe;
  if (P._kitProv) {
    P.bag.s = P.bag.s.map(s => P._kit.includes(s) ? null : s); for (const p in P.equip) P.equip[p] = null; P.nos = {}; P.magias = [null, null, null, null];
    P.suprema = null;
  }
  P.classe = k; if (tinha) daKit(P, k, prov); const r = raizDe(k); if (!P.nos[r]) acende(P, r); P.sel = 0; R.recalcula(); P.hp = P.hpMax; P.mana = P.manaMax;
  Bus.emit('mochila'); if (!prov) Bus.emit('classe', k); return true;
};
R.kitInicial = P => { const k = P.classe && R.CLASSES[P.classe] ? P.classe : null; P.classe = null; P._kitProv = false; R.escolheClasse(k || 'lamina', !k); };

// ================= passivas em ação =================
const temFx = () => typeof Fx !== 'undefined', texto = (P, t, cor) => { if (temFx()) Fx.numero(P.x, P.y + 2.3, P.z, t, { cor, tam: .8, vy: 1 }); };
let ecoMana = 0, comboN = 0, comboT = -9, critoAte = -9, bastiaoT = -999, guardiaT = -999;
R.critExtra = (P, elem, mag) => {
  if (critoAte > R.G.t) { critoAte = -9; return 1; } const a = P.arma; return !mag && a && a.classe === 'pistola' ? R.passiva('calibre') * .03 : 0;
};
R.garanteCritico = seg => { critoAte = R.G.t + seg; };
R.antes = (e, o, P) => {
  const G = R.G, a = P.arma, d = Math.hypot(e.x - P.x, e.z - P.z); let q;
  if ((q = R.passiva('calibre')) && a && (a.classe === 'pistola' || a.classe === 'martelo')) o.dano *= 1 + .07 * q;
  if ((q = R.passiva('tiro_longo')) && d > 10) o.dano *= 1 + .09 * q * Math.min(1, (d - 6) / 18);
  if (G.t - comboT > 2.6) comboN = 0; if (G.t - comboT > .05) comboN++; comboT = G.t;
  if (R.passiva('combo_maior') && comboN && comboN % 4 === 0) {
    o.dano *= 1.45; o.forte = 1; R.efeito(e, 'atordoado', .7, 1, P);
    if (temFx()) Fx.onda(e.x, e.y + e.h * .5, e.z, { raio: 1.8, cor: [1, .78, .4], dur: .3, normal: P.dir() });
  }
};
R.depois = (e, o, n, P) => { if ((o.crit || R.critou) && R.passiva('sopro_fatal')) R.efeito(e, 'fogo', 3, Math.max(3, n * .2), P); };
// Antes de o golpe virar perda de vida (já descontados bloqueio e aparo). Pode mudar g.dano
R.aoSofrer = (P, g) => {
  const elo = R.passiva('elo_vital'), L = elo && g.de && typeof Invoca !== 'undefined' && Invoca.ativas; if (!L) return;
  const e = L.find(q => q && !q.morto && q.hp > 0); if (!e) return;
  const v = g.dano * .12 * elo; g.dano -= v; R.golpeSeco(e, v, 'defesa', g.de);
};
// Pergunta feita quando um golpe levaria a vida a zero: true = o Último Bastião segura
R.seguraMorte = P => {
  const G = R.G; if (!R.passiva('ultimo_bastiao') || G.t - bastiaoT < 90) return false; bastiaoT = G.t; P.invul = Math.max(P.invul, 1.2);
  R.efeito(P, 'escudo', 6, P.hpMax * .3); texto(P, 'AINDA NÃO', [1, .85, .5]);
  if (temFx()) {
    Fx.coluna(P.x, P.y, P.z, { raio: 1.2, alt: 7, cor: [1, .8, .4], dur: .9 }); Fx.onda(P.x, P.y + .1, P.z, { raio: 4, cor: [1, .8, .4], dur: .5 });
  }
  G.treme(.7); Bus.emit('bastiao'); return true;
};
Bus.on('aparou', g => {
  const P = R.G && R.G.player, de = g && (g.de || (g.def ? g : null)); if (!P || !R.passiva('aparo_perfeito')) return;
  if (de && !de.morto) R.golpeSeco(de, Math.max((g.dano || de.dano || 8) * 2, R.at.ataque), 'raio', P);
  P.cura(Math.round(P.hpMax * .05)); const d = P.dir(); if (temFx()) Fx.solta('critico', P.x + d[0] * .8, P.y + 1.2, P.z + d[2] * .8, {});
});
Bus.on('esquiva-perfeita', () => {
  const P = R.G && R.G.player; if (!P || !R.passiva('esquiva_critica')) return; R.garanteCritico(3); R.efeito(P, 'agilidade', 4, .18);
  P.mana = Math.min(P.manaMax, P.mana + P.manaMax * .12);
});
R.sofreu = (P, g, n) => {
  const G = R.G, de = g.de && g.de !== P ? g.de : null; if (de && R.passiva('gelo_eterno')) R.efeito(de, 'lento', 2, .4, P);
  if (de && R.passiva('armadura_reativa') && Math.random() < .3) {
    if (temFx()) { Fx.solta('vapor', P.x, P.y + .9, P.z, { n: 2.5, esc: 1.5 }); Fx.onda(P.x, P.y + .4, P.z, { raio: 3.4, cor: [1, .9, .78], dur: .4 }); }
    for (const e of G.ents.perto(P.x, P.y + 1, P.z, 3.4, e => hostil(P, e))) {
      const d = Math.hypot(e.x - P.x, e.z - P.z) || 1;
      G.ents.fere(e, { dano: n * .6 + R.at.ataque * .5, de: P, kx: (e.x - P.x) / d * 9, kz: (e.z - P.z) / d * 9, ky: 4, tipo: 'reacao', semEfeito: 1 });
    }
  }
  if (R.passiva('luz_guardia') && P.hp > 0 && P.hp < P.hpMax * .3 && G.t - guardiaT > 45) {
    guardiaT = G.t; R.efeito(P, 'escudo', 10, P.hpMax * .28); texto(P, 'GUARDA DA ALVORADA', [1, .92, .6]);
  }
};
R.aoMatar = (e, P) => {
  if (R.passiva('estrela_guia')) P.mana = Math.min(P.manaMax, P.mana + P.manaMax * .06);
  if (R.passiva('sucata') && /automato|tita/.test(e.tipo)) R.solta(R.saque([['engrenagem_item', 1, 1, 3], ['latao_item', .6, 1, 2]]), e.x, e.y + .6, e.z);
};
Bus.on('feriu', (e, g) => {
  const n = R.passiva('elo_vital'), P = R.G && R.G.player, d = g.de;
  if (n && d && d !== P && (d.invocado || d.dono === P || (d.def && d.def.invocado)) && P.hp < P.hpMax && !P.morto
  ) P.hp = Math.min(P.hpMax, P.hp + g.dano * .08 * n);
});
Bus.on('magia', (quem, k) => {
  const n = R.passiva('eco_arcano'), P = R.G && R.G.player, m = Reg.magia[k];
  if (!n || quem !== P || !m || m.tipo === 'suprema' || Math.random() > .14 * n) return;
  // magia.js cobra a mana e a recarga logo depois deste evento: deixo a recarga em 20% e devolvo a mana no quadro seguinte
  R.at.recarga = .8; ecoMana = typeof Magia !== 'undefined' && Magia.custo ? Magia.custo(k) : m.custo || 0; texto(P, 'ECO', [.6, .8, 1]);
  if (temFx()) Fx.solta('estrela', P.x, P.y + 1.4, P.z, { cor: 0x9cc8ff });
});
// Torretas e autômatos ganham corpo no quadro seguinte ao nascimento, quando a magia já acertou os números deles
let insones = [];
Bus.on('criou', e => { if (R.passiva('torreta_melhor') && !e.remoto && /torreta|automato/.test(e.tipo) && (e.time === 'aliado' || e.dono)) insones.push(e); });
function acordaVigias() {
  const k = 1 + .3 * R.passiva('torreta_melhor'); for (const e of insones) { e.hpMax = Math.round(e.hpMax * k); e.hp = Math.round(e.hp * k); e.dano *= k; } insones = [];
}
R.passo = G => {
  if (insones.length) acordaVigias(); if (!ecoMana) return;
  const P = G.player; P.mana = Math.min(P.manaMax, P.mana + ecoMana); ecoMana = 0; R.suja();
};
Bus.on('mundo', () => { insones = []; ecoMana = 0; comboT = critoAte = -9; bastiaoT = guardiaT = -999; });
})();
