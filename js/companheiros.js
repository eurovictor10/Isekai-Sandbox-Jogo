// Isekai Sandbox — companheiros: formação, papéis de combate, conversas, laço, golpe em dupla, e Pip, o guia.
'use strict';
/* Grupo.membros (até 3 em campo) · .conhecidos · .laco[k] 0..100 · .pip · .entra(k) .sai(k) .ordem('segue|espera|ataca|solto') .ordemAtual
   Grupo.fala(quem, texto, { seg, expr }) balão no mundo + Bus 'fala' { quem, nome, texto, seg, cor, ent } · Grupo.conversa([[quem, texto], ...])
   Grupo.balao(ent, texto, seg, { nome, cor }) só o balão (povo da rua) · Grupo.presente(k, item) · Grupo.ganha(k, pontos)
   Grupo.dupla: { quem, nome, carga 0..1, pronto, tecla } para o HUD (ou null) · Grupo.usaDupla() · Grupo.esconde(sim) para cenas
   Grupo.chao(x, z, y) altura onde dá para pisar · Grupo.caminho(a, b, max) lista de pontos · Grupo.plataforma = { ent, y(x,z), pontos } (dorso, convés)
   Grupo.silencio() → dá para falar agora (sem conversa, letreiro ou menu) · Grupo.depois(s, fn) · Grupo.insiste(s, fn, vezes) repete fn até ela dizer true
   Na entidade: ent.comp = chave, ent.caido = segundos até levantar (ou 0). Bus 'companheiro'(chave, 'entrou|saiu|caiu|levantou|laco|presente', valor) */
const Grupo = (() => {
  let G = null;
  const PI = Math.PI, sen = Math.sin, cos = Math.cos, hip = Math.hypot, abs = Math.abs, F = Reg.feras;

  // ============================== quem é quem ==============================
  // arma: [a partir do nível, mão direita, mão esquerda] · dist: [mínima, máxima] em luta · gosta: presentes preferidos
  const FICHA = {
    lyra: {
      nome: 'Lyra', titulo: 'Escudeira de Solária', papel: 'Protetora', cor: '#8fb8ff', rgb: [.45, .66, 1], elem: 'luz', hp: 1.55, dano: .95, def: 9,
        tom: .62,
      arma: [[1, 'espada_ferro', 'escudo'], [12, 'espada_solar', 'escudo']], dist: [1.1, 2.1], gosta: ['torta_frutas', 'pao'], dupla: 'Juramento de Aço',
      desc: 'Provoca os inimigos, segura a linha com o escudo e tropeça só de vez em quando.' },
    kaede: {
      nome: 'Kaede', titulo: 'Arqueira sem senhor', papel: 'Caçadora', cor: '#ff8f9e', rgb: [1, .45, .55], elem: 'vento', hp: .95, dano: 1.15, def: 4,
        tom: .5,
      arma: [[1, 'arco_madeira', null], [10, 'arco_sylva', null]], dist: [7, 13], gosta: ['dango', 'onigiri', 'ramen'], dupla: 'Flor de Mil Flechas',
      desc: 'Marca o alvo mais perigoso: tudo que está marcado sofre mais dano.' },
    tobias: {
      nome: 'Tobias', titulo: 'Engenheiro de Brasaforja', papel: 'Artilheiro', cor: '#ffc46b', rgb: [1, .7, .3], elem: 'fogo', hp: 1.05, dano: 1, def: 5,
        tom: .42,
      arma: [[1, 'pistola_vapor', null]], dist: [6, 11], gosta: ['engrenagem_item', 'nucleo_vapor', 'latao_item'], dupla: 'Caldeira Máxima',
      desc: 'Atira, monta torreta e solta o Parafuso, que é pequeno mas dá choque.' },
    nyx: { nome: 'Nyx', titulo: 'Maga das sombras', papel: 'Controle', cor: '#c79bff', rgb: [.68, .4, 1], elem: 'sombra', hp: .85, dano: 1.2, def: 3, tom: .72,
      arma: [[1, 'cajado_aprendiz', null], [14, 'grimorio_abissal', null]], dist: [6, 11], gosta: ['peixe_assado', 'essencia_sombra'], dupla: 'Eclipse a Dois',
      desc: 'Prende os inimigos na própria sombra e some quando chegam perto.' },
    soren: {
      nome: 'Soren', titulo: 'Curandeiro de Nívea', papel: 'Cura', cor: '#9af0e6', rgb: [.45, .95, .9], elem: 'gelo', hp: 1.35, dano: .7, def: 6, tom: .12,
      arma: [[1, 'cajado_lume', null]], dist: [5, 9], gosta: ['erva', 'la_nuvem'], dupla: 'Aurora Partilhada',
      desc: 'Cura quem mais precisa, ergue barreiras e levanta quem caiu.' },
  };
  const PIP = { nome: 'Pip', cor: '#7fe6ff', tom: .95 };
  const NIVEIS_LACO = [[0, 'Conhecidos'], [20, 'Colegas'], [40, 'Amigos'], [60, 'Confidentes'], [80, 'Laço de alma']];

  // ============================== falas ==============================
  // Cada linha é dita uma vez só. As listas com * no nome podem voltar depois de esgotadas (coisas de combate).
  const FALAS = {
    lyra: {
      '*volta': ['Voltei! Sentiu a minha falta? Eu senti a sua. E a do lanche.', 'De folga eu poli o escudo. Dá para ver o meu cansaço nele!'],
      entrou: ['Escudeira Lyra se apresentando! Prometo não quebrar nada. Nada importante.'],
      bio_campos: ['Aprendi a cavalgar nestes campos. E a cair do cavalo também.', 'Quando o trigo dobra assim, minha avó dizia que o vento está lendo.'],
      bio_cerejeiras: ['Tem pétala até dentro da minha bota. Eu não reclamo.'], bio_lume: [
        'As árvores aqui brilham sozinhas. Eu preciso de três velas para achar a meia.'
      ],
      bio_outono: ['Se a gente cair rolando nesse monte de folha... seria indigno de uma escudeira. Vamos?'],
      bio_dunas: [
        'Armadura no deserto. Que ideia brilhante, Lyra. Literalmente, estou brilhando.'
      ], bio_canion: ['EI! ... ouviu? O cânion respondeu. Mais educado que muita gente.'],
      bio_boreal: ['Se eu ficar quieta, me sacode. Pode ser que eu tenha congelado.'],
        bio_geleiras: ['Escudo no chão, sentar em cima, descer a montanha. Tática militar.'],
      bio_pantano: [
        'Perdi uma bota no brejo quando tinha nove anos. Talvez eu ache hoje.'
      ], bio_brasas: ['O chão está quente. O ar está quente. Meu elmo virou panela.'],
      bio_costa: ['O mar! Nunca sei se faço continência para ele.'], bio_umbral: ['Fica atrás de mim. Não é ordem, é... tá, é ordem.'],
      bio_pilares: ['Não olha para baixo. Não olha para baixo. Olhei para baixo.'], bio_cristal: ['Tanta coisa que quebra em volta de mim. Que situação.'],
      bio_abismo: ['Pela rainha... tem um mar de fogo lá embaixo. A gente segue junto, combinado?'], bio_astral: ['Se eu cair aqui, eu caio para onde?'],
      bio_eco: ['Então era assim a sua terra? Tão acesa. E tão sozinha.'],
      noite: ['Eu fico com o primeiro turno. E com o segundo, se você dormir bonito.', 'As duas luas saíram. Lá no quartel, isso era hora de sopa.'],
      manha: ['Bom dia! Já fiz cem flexões. Tá, doze. Mas doze sinceras.'], chuva: [
        'Chuva em armadura faz um barulhinho bom. Depois enferruja, mas o barulhinho é bom.'
      ],
      tempestade: [
        'Eu sou a pessoa mais alta de metal por aqui. Alguém mais acha isso um problema?'
      ], neve: ['Primeira pessoa a fazer uma bola de neve ganha. Eu nem disse o quê.'],
      parado: [
        'Está pensando em casa? ... Pode pensar. Eu espero.', 'Você para, eu treino. É assim que se vira lenda. Ou se torce o tornozelo.',
        'Se a gente ficar mais tempo aqui, eu dou nome para aquela pedra.'
      ],
      baleia: ['Olha! Lá em cima! Uma baleia celeste! Faz um pedido, faz, faz!'], chefe: [
        'É grande. Ótimo. Mais lugar para acertar!', 'Escudo erguido! Ninguém passa por mim!'
      ],
      chefe_fim: ['A gente conseguiu? A gente conseguiu! Me belisca! Ai. Conseguiu!'], cidade_solaria: [
        'Lar, doce lar. Se alguém perguntar da estátua sem nariz, eu estava com você.'
      ],
      cidade_hana: [
        'Tiro a bota antes de entrar ou... todo mundo está olhando para a minha meia furada.'
      ], cidade_outra: ['Cidade nova! Onde fica a padaria? É para reconhecimento do terreno.'],
      nada: ['Armadura não boia! Eu sou a prova! Me ajuda a parecer digna!'], queda: ['Isso foi uma queda ou um pouso? Vou dizer que foi um pouso.'],
      nivel: [
        'Você está cada dia mais forte. Preciso treinar em dobro. Em triplo!'
      ], colheita: ['Lenha! Hoje a fogueira vai ser de respeito.'], minera: ['Brilhou! Ali! Não, ali! Ah, era o meu escudo.'],
      festival: [
        'Eu escrevi um pedido na minha lanterna. Não conto. É sobre a gente continuar viajando. Droga, contei.'
      ], lua_rubra: ['Lua vermelha. Dorme de bota hoje.'],
      voo: ['Estou voando! ESTOU VOANDO! Avisa a minha avó!'], comida: ['Vai comer isso tudo? Não que eu esteja olhando. Estou olhando.'],
      '*luta': ['Por Solária!', 'Vem para cá, feioso!', 'Atrás de mim!', 'Essa foi de propósito!'], '*provoca': [
        'EI! Aqui! Eu sou a mais apetitosa!', 'Sua mãe era uma gosma!', 'Olha para MIM quando eu te desafio!'
      ],
      '*vida_baixa': [
        'Você está sangrando! Recua, eu seguro!', 'Bebe uma poção! Agora! Por favor!'
      ], '*caiu': ['Eu só vou... contar as nuvens... um pouquinho...'], '*levantou': ['De pé! Eu nem gostava daquele chão.'],
      '*obrigado': ['Obrigada! Você tem mãos boas. Quer dizer, de cura. Mãos de cura.'], '*vitoria': [
        'Limpo! Alguém viu onde foi parar a minha dignidade?', 'Todo mundo inteiro? Conta os dedos!'
      ],
      presente: [
        'Para mim? Ninguém nunca... vou dividir. Metade. Um terço. Tá, um pedaço.'
      ], presente_ok: ['Obrigada! Vou guardar junto com o meu dente de leite.'],
      laco20: [
        'Sabe, eu fui reprovada três vezes no teste de escudeira. Com você eu nem lembro da nota.'
      ], laco40: ['Treinei um golpe para dois. Precisa de confiança e de não pisar no meu pé.'],
      laco60: [
        'Se um dia o trem voltar para te buscar... você me avisa antes? Só para eu me despedir direito.'
      ], laco80: ['Eu jurei à rainha proteger Solária. Hoje eu jurei outra coisa. Baixinho. Para você.'],
    },
    kaede: {
      '*volta': ['Descansei. Comi. Descansei de novo. Vamos.', 'Estava no meio de um cochilo. Que seja importante.'],
      entrou: ['Kaede. Arco. Pago a minha comida quando dá. Vamos.'], bio_campos: ['Aberto demais. Bom para atirar. Ruim para cochilar.'],
      bio_cerejeiras: ['Cheiro de casa. E de dango. Principalmente de dango.', 'Meu mestre dizia: pétala não escolhe onde cai. Ele também caía muito.'],
      bio_lume: ['Cogumelo que brilha não se come. Já testei. Vi o avô de um pato.'], bio_outono: ['Folha seca denuncia passo. Pisa onde eu piso.'],
        bio_dunas: ['Areia no arroz. Eu declaro guerra.'],
      bio_canion: [
        'O vento aqui puxa a flecha para a esquerda. Mire no arrependimento.'
      ], bio_boreal: ['Frio conserva. Peixe, principalmente.'], bio_geleiras: ['Bonito. Escorregadio. Como um príncipe que conheci.'],
      bio_pantano: [
        'Tem alguma coisa nos seguindo. Não olha. É um sapo. Está com fome também.'
      ], bio_brasas: ['Dá para cozinhar um ovo nessa pedra. Alguém tem um ovo?'], bio_costa: ['Peixe fresco. Fiquem quietos. Isto é sagrado.'],
      bio_umbral: ['Nenhum pássaro. Mau sinal. Os pássaros sempre sabem.'], bio_pilares: ['Alto. Vista limpa. Eu moraria aqui se entregassem comida.'],
        bio_cristal: ['Tudo reflete. Conto quatro de mim. Todas com fome.'],
      bio_abismo: ['Já vi lugares piores. Mentira. Não vi.'], bio_astral: ['Sem chão, sem vento. Uma flecha aqui voa para sempre.'],
        bio_eco: ['Tanta loja. Nenhuma comida de verdade. Que inferno triste.'],
      noite: [
        'Durma. Eu escuto melhor no escuro.', 'Noite clara. Duas luas, nenhuma desculpa para errar.'
      ],
      manha: ['Acordei antes do sol. Comi antes de você. Sobrou meio.'], chuva: ['Corda molhada estica. Vou precisar de três flechas em vez de uma. Tédio.'],
      tempestade: ['Trovão cobre passo. O nosso e o deles.'], neve: ['Pegadas na neve. O mundo dedurando todo mundo.'], parado: [
        'Se vamos parar, vamos parar para comer.', '...', 'Contei as nuvens. Onze. Uma parecia um bolinho.'
      ],
      baleia: [
        'Baleia. Vento sul. Diz a lenda que quem monta nela esquece a fome. Duvido.'
      ], chefe: ['Grande. Lento. Convencido. Três alvos em um.'], chefe_fim: ['Caiu. Eu disse ao meu estômago que seria antes do jantar.'],
      cidade_hana: [
        'A barraca da esquina ainda me deve um ramen. Ou eu devo a ela. Finja que não me conhece.'
      ], cidade_solaria: ['Muita torre. Pouco tempero.'], cidade_outra: ['Primeiro a comida. Depois o heroísmo.'],
      nada: ['Molhou o arroz. Alguém vai pagar.'], queda: ['Gato faz isso melhor.'], nivel: ['Hm. Melhorou. Não deixe subir à cabeça. Nem descer à mira.'],
        colheita: ['A árvore não fez nada para você. Fez sombra, até.'],
      minera: ['Isso compra quantos dangos? Muitos. Bom trabalho.'], festival: [
        'Soltei uma lanterna para o meu mestre. Ele ia dizer que ficou torta.'
      ], lua_rubra: ['Lua rubra. Hoje até sombra tem fome. Eu entendo a sombra.'],
      voo: ['Voar é só cair com educação.'], comida: ['Mastigue devagar. É respeito. Me dá um pedaço. É mais respeito ainda.'],
      '*luta': [
        'Achei.', 'Um a menos.', 'Fique parado. Dói menos.', 'Errar? Não conheço.'
      ], '*marca': ['Marcado. Batam naquele.', 'Esse. Agora.'], '*vida_baixa': [
        'Você está vermelho demais. Recue.', 'Morrer dá trabalho para quem fica. Cure-se.'
      ],
      '*caiu': ['Hm. Me avisem... quando a comida ficar pronta...'], '*levantou': ['Sonhei com ramen. Alguém vai pagar por ter me acordado.'],
        '*obrigado': ['Obrigada. Fico te devendo. Não conte a ninguém.'],
      '*vitoria': ['Recolham as flechas. As boas.', 'Acabou? Então: jantar.'], presente: [
        '... Você lembrou. Fica aqui. Não fala nada. Estou emocionada e mastigando.'
      ], presente_ok: ['Não se come. Mas obrigada.'],
      laco20: ['Quem anda sem senhor come sozinho. Hoje eu notei que faz tempo que não como sozinha.'], laco40: [
        'Tenho uma técnica guardada. Precisa de alguém que não corra na frente da flecha. Você serve.'
      ],
      laco60: [
        'Meu clã caiu porque ninguém ficou de guarda. Eu estava de guarda. ... Obrigada por não perguntar nada.'
      ], laco80: ['Eu procurava um senhor para servir. Achei gente para jantar. É melhor.'],
    },
    tobias: {
      '*volta': ['Voltei com melhorias! Não perguntem em quê!', 'O Parafuso arrumou a mala sozinho. Trouxe só parafusos.'],
      entrou: ['Tobias, engenheiro! Este é o Parafuso. Ele morde. Em corrente alternada!'], bio_campos: [
        'Terreno plano, vento de doze nós. Dava para pôr um trilho aqui! Ou três! Ninguém me segura!'
      ],
      bio_cerejeiras: [
        'Pétalas no radiador. De novo. O Parafuso acha lindo. O Parafuso está errado.'
      ], bio_lume: ['Luz sem combustível, sem fumaça, sem conta para pagar. A natureza trapaceia.'],
      bio_outono: ['Folha seca, faísca, pistola a vapor. Vamos todos torcer juntos.'], bio_dunas: ['Areia na engrenagem é o som que eu ouço nos pesadelos.'],
        bio_canion: ['Casa! Quase! Sente o cheiro? Carvão, cobre e decisões ruins!'],
      bio_boreal: ['O óleo endureceu. O Parafuso está andando igual ao meu tio.'], bio_geleiras: [
        'Teoricamente o gelo aguenta 200 quilos por passo. Teoricamente. Pisem com teoria.'
      ], bio_pantano: ['Metano! Que maravilha! Ninguém acende nada! NINGUÉM ACENDE NADA!'],
      bio_brasas: [
        'Lava de graça! Sabe quanto custa aquecer uma caldeira? E está aqui, no chão, DESPERDIÇADA!'
      ], bio_costa: ['Água salgada mais latão: ferrugem. Eu amo o mar de longe. De bem longe.'], bio_umbral: [
        'Meus instrumentos dizem que este lugar não existe. Meus instrumentos e eu queremos ir embora.'
      ],
      bio_pilares: [
        'Pedra flutuando. Sem hélice. Sem balão. Vou sentar um pouco e questionar o meu diploma.'
      ], bio_cristal: ['Ressonância pura! Se eu cantar a nota certa, a gente... melhor eu não cantar.'],
      bio_abismo: ['Temperatura: sim. Pressão: também.'], bio_astral: [
        'Meio grama de gravidade a menos e eu já chutei o Parafuso para a constelação. VOLTA AQUI!'
      ], bio_eco: [
        'Trens sem trilho fumegante, luz sem lampião... Você veio DAQUI? Tenho quatrocentas perguntas.'
      ],
      noite: [
        'Hora de ligar a lanterna do Parafuso. Ele finge que não tem medo do escuro. Eu também.'
      ],
      manha: ['Café, óleo, café, óleo. Não errar a ordem. Ontem errei a ordem.'], chuva: [
        'Dezoito por cento de chance de curto. É mais do que ontem! Estatística é emocionante!'
      ],
      tempestade: ['Se um raio cair EXATAMENTE aqui, a gente carrega o Parafuso por um mês!'], neve: [
        'Vou inventar um esquentador de bota. Protótipo um: pegou fogo. Protótipo dois: também. Estou chegando perto.'
      ],
      parado: [
        'Já que paramos: posso desmontar a sua espada? Só para olhar. Eu monto de volta. Quase sempre.',
        'O Parafuso calculou que estamos parados há bastante tempo. Ele calcula coisas tristes.',
        'Sabia que dá para medir o tédio? Estamos em sete vírgula dois.'
      ],
      baleia: [
        'São quarenta toneladas NO AR. Sem um rebite sequer. Eu vou chorar. Parafuso, anota.'
      ], chefe: ['Isso aí tem ponto fraco. Tudo tem ponto fraco! Eu tenho uns nove!'], chefe_fim: [
        'FUNCIONOU! Quer dizer, claro que funcionou. Eu disse que ia. Alguém anotou que eu disse?'
      ],
      cidade_forja: [
        'ENGRENA! Sente o vapor! Se a mestra Octávia perguntar, a explosão foi ANTES de eu nascer.'
      ], cidade_solaria: ['Muralha bonita. Zero chaminés. Coitados.'], cidade_outra: ['Será que aqui vendem mola de torção? Não riam. É uma pergunta séria.'],
      nada: ['O Parafuso NÃO é à prova d’água! Ninguém pergunte como eu descobri!'], queda: [
        'Aceleração de nove vírgula oito! Aterrissagem: nota cinco. Pontos por estar vivo.'
      ], nivel: ['Sua curva de desempenho é uma beleza. Fiz um gráfico. Quer ver? Tem cores.'],
      colheita: ['Madeira! O carvão que ainda não sabe que é carvão.'], minera: ['MINÉRIO! Não gastem! Não derretam! Me deem!'], festival: [
        'Papel, vela, ar quente. Voa. Duzentos anos de engenharia aérea, e a melhor aeronave é uma lanterna.'
      ],
      lua_rubra: ['Comprimento de onda alterado, monstros agitados. Tradução: corram.'], voo: [
        'Sustentação perfeita! Não mexam em nada! NÃO RESPIREM NA DIREÇÃO DA ASA!'
      ], comida: ['Se sobrar gordura, eu quero. Não, não é para comer.'],
      '*luta': [
        'Pressão no talo!', 'Isso foi ciência!', 'Parafuso, AGORA!', 'Recarregando! Conversem com ele um minuto!'
      ], '*torreta': ['Torreta montada! Não fiquem na frente! De novo!', 'Conheçam a Gertrudes! Ela não gosta de ninguém!'],
      '*vida_baixa': [
        'Seus níveis estão no vermelho! Vermelho é ruim! Exceto em trem!', 'Poção! Poção! Eu já fiz essa conta e ela termina mal!'
      ], '*caiu': ['Parafuso... cuida das minhas... chaves de fenda...'], '*levantou': ['Reiniciado! Ainda tenho dez dedos? Oito, ótimo, igual a antes.'],
      '*obrigado': ['Reparo concluído! Você daria um belo mecânico de gente.'], '*vitoria': [
        'Resultado do teste: aprovado! Danos colaterais: alguns!', 'Alguém pegou uma peça que saiu voando? Era importante? Descobriremos!'
      ],
      presente: [
        'Dente reto, passo fino, sem folga... Isto é a coisa mais romântica que já me deram.'
      ], presente_ok: ['Para mim? Vou transformar em alguma coisa. Fiquem a três metros.'],
      laco20: [
        'Todo mundo na oficina tinha um apelido para mim. Nenhum era bom. Você me chama de Tobias. Gostei.'
      ], laco40: ['Projetei um golpe para dois operadores. Risco de explosão: total. A graça É a explosão!'],
      laco60: [
        'O Parafuso era do meu irmão. Eu consertei. Uma parte dele, pelo menos. Bip. Ele disse obrigado.'
      ], laco80: ['Fiz um projeto novo. Uma oficina. Com um quarto a mais, para você. Está em escala.'],
    },
    nyx: {
      '*volta': ['Você aguentou quanto tempo sem mim? Patético. Comovente.', 'Eu já estava vindo. Coincidência.'],
      entrou: ['Nyx. Não faço carinho, não busco graveto. Peixe, aceito.'], bio_campos: ['Sol, flores, passarinhos. Que lugar ameaçador.'],
        bio_cerejeiras: ['Tudo cor-de-rosa. Vou precisar de um banho de lua.'],
      bio_lume: [
        'Enfim um lugar com iluminação decente. Fraca e misteriosa. Como eu.'
      ], bio_outono: ['Folhas mortas. As pessoas acham bonito. E a estranha sou eu.'], bio_dunas: [
        'Uma caixa de areia deste tamanho e ninguém vai fazer a piada? Obrigada.'
      ],
      bio_canion: [
        'Muita pedra laranja. O deserto quis ser elegante e quase conseguiu.'
      ],
      bio_boreal: ['Minhas orelhas estão congelando. Se alguém comentar, eu mordo.'], bio_geleiras: ['Gelo por todo lado e nenhuma peixaria. Desperdício.'],
      bio_pantano: ['Névoa, luzes flutuantes, gente que sumiu. Passei férias aqui.'], bio_brasas: ['Quente. Seco. Silencioso. Me acordem na semana que vem.'],
        bio_costa: ['Peixe. Quer dizer: paisagem. Bela paisagem. Cheira a peixe.'],
      bio_umbral: [
        'As sombras daqui sabem o meu nome. Eu fingi que não ouvi. Faça igual.', 'Cresci perto daqui. A vizinhança piorou.'
      ], bio_pilares: ['Alto, com sol e vista. Sou forçada a admitir que é um bom lugar.'],
      bio_cristal: [
        'Tanta luz se quebrando. Minhas sombras saíram com sete cores. Constrangedor.'
      ], bio_abismo: ['Cheira a promessa quebrada. O Rei passou por aqui.'], bio_astral: ['Aqui não existe sombra. Estou oficialmente sem emprego.'],
      bio_eco: [
        'Uma cidade inteira feita de saudade. Magia mais triste que já vi. E a mais bem feita.'
      ], noite: ['Agora sim. Bom dia.', 'Finalmente apagaram aquela coisa amarela.'], manha: ['Já é de manhã? Quem permitiu?'],
      chuva: ['Água. Caindo. Em mim. De graça. Que mundo gentil.'], tempestade: [
        'Isso não foi medo. Eu sempre fico com o rabo assim. Eu nem tenho rabo.'
      ], neve: ['Flocos nas orelhas. Se alguém disser "que fofo", vira sapo.'],
      parado: [
        'Se você vai ficar aí, eu vou deitar aqui. Me avise se o mundo acabar.', 'Está olhando o horizonte de novo. Ele não vai piscar primeiro.',
        'Este silêncio é tão agradável. Que ninguém estrague. Principalmente eu.'
      ],
      baleia: [
        'Um peixe de quarenta toneladas. No céu. Os deuses estão zombando de mim.'
      ], chefe: ['Que sombra enorme ele tem. Obrigada pela contribuição.'], chefe_fim: ['Morto. E sem estragar o meu cabelo. Um dia raro.'],
      cidade_solaria: ['Guardas me olhando torto em três, dois... aí está. Saudades.'], cidade_hana: ['Tem um altar para gatos ali. Povo culto.'],
        cidade_outra: ['Se perguntarem, eu sou sua contadora.'],
      nada: ['EU NÃO. QUERO. COMENTAR.'], queda: ['Sempre de pé. Sempre. Aprenda.'], nivel: ['Você brilhou agora. Foi irritante. Parabéns.'],
        colheita: ['Machado, árvore, suor. Vocês inventam cada passatempo.'], minera: ['Coisa brilhante. Minha. Quer dizer: nossa. Minha.'],
      festival: [
        'Pontinhos de luz indo embora. As pessoas chamam de desejo. Eu chamo de... tá. É bonito.'
      ], lua_rubra: ['Lua rubra. O Véu fica fino. Fique perto. Não por você. Por mim. Está frio.'], voo: ['Se eu cair, caio de pé. Se você cair, eu narro.'],
      comida: ['Isso é peixe? Não? Então por que você está comendo?'], '*luta': [
        'Sua sombra trabalha para mim.', 'Boa noite.', 'Que tédio. Morra.', 'Shh.'
      ], '*laco': ['Quietinho.', 'Fique. Bom menino.', 'Olhe para baixo. Surpresa.'],
      '*vida_baixa': [
        'Você está quase virando sombra. Ainda não quero você na coleção.', 'Não morra. Dá uma papelada horrível.'
      ], '*caiu': ['Faltam... oito vidas. Relaxem...'], '*levantou': ['Sete vidas. Quem está contando? Eu estou contando.'],
      '*obrigado': ['Eu ia levantar sozinha. Mas... foi gentil.'], '*vitoria': [
        'Acabou? Eu tinha acabado de me interessar.', 'Sombras alimentadas. Unhas intactas. Vitória.'
      ], presente: ['Peixe. Você trouxe peixe. ... Pode fazer carinho na orelha. Uma vez.'],
      presente_ok: ['O que eu faço com isso? ... Não, não precisa pegar de volta. É meu agora.'], laco20: [
        'Normalmente as pessoas correm quando a minha sombra se mexe sozinha. Você deu tchau para ela.'
      ],
      laco40: ['Tenho um feitiço que só funciona com duas sombras. Empresta a sua? Eu devolvo.'], laco60: [
        'O Rei sem Nome me ofereceu um lugar quando eu não tinha nenhum. Eu quase aceitei. Pronto. Agora você sabe.'
      ],
      laco80: ['Gatos não têm dono. Têm pessoas a quem voltam. Não me faça repetir.'],
    },
    soren: {
      '*volta': ['Que bom ouvir o meu nome. O chá ainda está quente.', 'Trouxe casacos. Três são seus.'],
      entrou: [
        'Paz, viajante. Sou Soren. Trouxe chá, ataduras e um cachecol a mais. É seu.'
      ], bio_campos: ['Camomila, melissa, dente-de-leão. O chão aqui é uma farmácia com flores.'],
      bio_cerejeiras: [
        'Que delicadeza. Vou andar devagar, para não pisar em nenhuma pétala. Vou chegar atrasado.'
      ],
      bio_lume: ['As árvores respiram juntas. Escute. Dá para acertar o coração por elas.'], bio_outono: [
        'Em Nívea não temos esta estação. Passamos direto do gelo ao gelo com sol.'
      ],
      bio_dunas: ['Beba água. Você também. E você. Eu bebo por último.'], bio_canion: ['Pedras que viram o mar secar. Imagine a paciência.'],
        bio_boreal: ['Ah... casa. Este frio me conhece pelo nome.'],
      bio_geleiras: [
        'Minha mãe dizia que o gelo guarda as vozes. Se ouvir alguém cantando mal, é meu tio.'
      ],
      bio_pantano: [
        'Cuidado com a raiz. E com a aranha. ... Pode tirar a aranha? Por favor? Agora?'
      ], bio_brasas: ['Meu cachecol e eu não fomos feitos para isto. Mas seguimos.'],
      bio_costa: ['Sal, algas, vento. Bom para o pulmão e para o pensamento.'],
        bio_umbral: ['A terra aqui está doente, não é má. Há diferença. Lembre-se dela.'], bio_pilares: [
        'Se alguém tiver vertigem, pode segurar no meu braço. Se eu tiver, seguro no de vocês.'
      ],
      bio_cristal: [
        'Alguém plantou luz e ela cresceu. É a única explicação de que eu gosto.'
      ],
      bio_abismo: [
        'Tanta dor num lugar só. Ninguém nasce aqui. Alguém foi deixado aqui.'
      ], bio_astral: ['Se as estrelas são lareiras, alguém está em casa em todas elas.'],
      bio_eco: ['Ele reconstruiu tudo, menos as pessoas. Foi do que ele mais sentiu falta.'], noite: [
        'Vou ferver água. Chá não vence batalha, mas ajuda a esperar por ela.', 'Durmam. Eu ronco baixo. Dizem que parece um urso educado.'
      ],
      manha: [
        'Bom dia, corações valentes. Sonhei que éramos todos ovelhas. Foi agradável.'
      ],
      chuva: ['A chuva é o céu lavando as mãos antes do jantar.'], tempestade: [
        'Contem os segundos entre o clarão e o trovão. Assim o medo tem o que fazer.'
      ], neve: ['Está nevando! Ninguém se mexe. Olhem só. Olhem.'],
      parado: [
        'Descansar também é caminho.', 'Estou tricotando uma luva. Ou um gorro. O fio ainda não me contou.',
        'Vê aquela formiga? Carrega dez vezes o próprio peso. Vou perguntar o que ela toma.'
      ],
      baleia: [
        'Uma baleia celeste... Meu povo diz que elas carregam os sonhos que ninguém acordou para contar.'
      ],
      chefe: ['Respirem. Eu estou bem atrás de vocês. O tempo todo.'], chefe_fim: [
        'Acabou. Que descanse. Agora venham cá, um por um, deixem eu ver esses cortes.'
      ],
      cidade_nivea: [
        'Cristália. Aquela janela acesa é a da minha irmã. Ela vai dizer que eu emagreci. Todo ano diz.'
      ],
      cidade_solaria: ['Portas altas! Que gentileza. Quase não bati a cabeça.'], cidade_outra: [
        'Vou procurar uma casa de chá. Quem quiser colo de urso, venha junto.'
      ],
      nada: ['A água está ótima! ... Só eu acho?'], queda: ['Dobre os joelhos. Isso. Mostre o tornozelo. Isso. Agora prometa.'],
        nivel: ['Você cresceu. Não de altura. Dá para ver mesmo assim.'], colheita: ['Peça licença à árvore. Não custa nada, e ela lembra.'],
      minera: ['A montanha guardou isso por mil anos. Seja gentil ao guardar também.'], festival: [
        'Cada lanterna é alguém dizendo "ainda penso em você". Que barulho bonito faz o silêncio.'
      ], lua_rubra: ['A lua está com febre. Os bichos sentem. Tenham pena deles, mas de longe.'],
      voo: [
        'Fechei os olhos. Está tudo bem. Me contem quando acabar. Está bonito? Não contem.'
      ], comida: ['Coma com calma. Feridas fecham mais rápido em barriga cheia.'], '*luta': [
        'Desculpe. Desculpe. Desculpe.', 'Durma, criatura.', 'Fiquem dentro da luz!', 'Isto dói mais em mim. Mentira. Desculpe.'
      ],
      '*cura': ['Pronto. Respire.', 'Já passa.', 'Peguei você.'], '*barreira': ['Atrás do gelo!', 'Nada passa por aqui.'], '*vida_baixa': [
        'Venha para perto! Estou com você!', 'Não feche os olhos. Olhe para mim. Isso.'
      ], '*caiu': ['Cuidem... uns dos outros... eu já volto...'],
      '*levantou': ['Obrigado. Curandeiro no chão é péssima propaganda.'],
        '*obrigado': ['Obrigado, coração valente. É estranho estar deste lado da atadura.'], '*vitoria': [
        'Todos de pé? Então foi uma boa luta. A única boa parte dela.', 'Quem quer chá? Quem quer curativo? Quem quer os dois?'
      ],
      presente: ['Que ramo bonito! Vou secar metade e conversar com a outra metade.'],
        presente_ok: ['Você pensou em mim no meio do caminho. Isso já é o presente.'], laco20: [
        'Fiz uma luva para você. As duas são da mão esquerda. Fiz com carinho e sem atenção.'
      ],
      laco40: ['Existe uma oração de Nívea que só se reza em dupla. O gelo floresce. Quer aprender?'], laco60: [
        'Eu era soldado antes de ser curandeiro. Estas mãos passaram a vida pedindo desculpas. Com você, elas descansam.'
      ], laco80: ['Em Nívea, a família é quem divide o fogo. Olhe em volta desta fogueira.'],
    },
  };
  // Conversas em dupla: de = quem está em campo; f = [índice de quem fala, texto]
  const PAPOS = [
    {
      de: ['lyra', 'kaede'], f: [
        [0, 'Kaede, como você consegue ficar tão calma?'], [1, 'Fome.'], [0, 'Fome te deixa calma?'], [1, 'Me deixa focada.'],
        [0, 'Vou tentar. ... Só fiquei com fome.']
      ]
    },
    {
      de: ['lyra', 'kaede'], f: [
        [1, 'Você tropeçou onze vezes hoje.'], [0, 'Você CONTOU?'], [1, 'Apostei com o Pip em doze.'], [0, 'Ainda não anoiteceu.'],
        [1, 'Eu sei. Tenho esperança.']
      ]
    },
    {
      de: ['lyra', 'kaede'], f: [
        [0, 'Me ensina a atirar?'], [1, 'Regra um: não segure a flecha pela ponta.'], [0, 'E a regra dois?'], [1, 'Nunca precisei passar da um com você.']
      ]
    },
    {
      de: ['lyra', 'tobias'], f: [
        [1, 'Lyra, posso pôr uma mola no seu escudo?'], [0, 'Para quê?'], [1, 'Para ele bater de volta!'], [0, '...'], [0, 'Duas molas.']
      ]
    },
    {
      de: ['lyra', 'tobias'], f: [
        [0, 'O Parafuso me fez continência!'], [1, 'Na verdade ele estava com a junta travada.'], [0, 'Bip?'], [1, 'Ele disse que era continência.']
      ]
    },
    {
      de: ['lyra', 'nyx'], f: [
        [0, 'Suas orelhas são de verdade?'], [1, 'Sua pergunta é de verdade?'], [0, 'Posso encostar?'], [1, 'Pode viver sem a mão?'],
        [0, '... Só com um dedo?']
      ]
    },
    {
      de: ['lyra', 'nyx'], f: [
        [1, 'Você fala enquanto dorme.'], [0, 'O que eu falo?'], [1, '"Às ordens, senhora vassoura."'], [0, 'Isso é informação militar sigilosa.']
      ]
    },
    {
      de: ['lyra', 'soren'], f: [
        [1, 'Deixe-me ver esse joelho.'], [0, 'Foi em combate!'], [1, 'Vi você dar de cara com um poste.'], [0, 'Um combate contra um poste.'],
        [1, 'Quem ganhou?'], [0, 'O poste.']
      ]
    },
    {
      de: ['lyra', 'soren'], f: [
        [0, 'Soren, você já ficou bravo alguma vez?'], [1, 'Uma vez. Com um pão muito duro.'], [0, 'E o que você fez?'], [1, 'Sopa.']
      ]
    },
    {
      de: ['kaede', 'tobias'], f: [
        [1, 'Fiz uma flecha a vapor para você!'], [0, 'Pesa?'], [1, 'Dois quilos.'], [0, 'Voa?'], [1, 'Defina "voa".'], [0, 'Fica com ela.']
      ]
    },
    {
      de: ['kaede', 'tobias'], f: [
        [0, 'Seu robô está olhando para o meu bolinho.'], [1, 'Ele não come!'], [0, 'Bip, disse ele. Com a boca cheia.'], [1, 'PARAFUSO!']
      ]
    },
    {
      de: ['kaede', 'nyx'], f: [
        [1, 'Você também anda sem fazer barulho.'], [0, 'Também.'], [1, '...'], [0, '...'], [1, 'Melhor conversa que já tive.'], [0, 'Hm.']
      ]
    },
    {
      de: ['kaede', 'nyx'], f: [
        [0, 'Sobrou um peixe.'], [1, 'Que coincidência. Sobrou uma de mim.'], [0, 'Metade.'], [1, 'A metade com cabeça.'], [0, 'Negócio fechado.']
      ]
    },
    { de: ['kaede', 'soren'], f: [[1, 'Você comeu o emplastro.'], [0, 'Cheirava a hortelã.'], [1, 'Era para o tornozelo.'], [0, 'O tornozelo não reclamou.']] },
    {
      de: ['kaede', 'soren'], f: [
        [0, 'Seu chá está bom.'], [1, 'Obrigado! É a primeira vez que você elogia algo que não se mastiga.'], [0, 'Tinha um biscoito no fundo.']
      ]
    },
    {
      de: ['tobias', 'nyx'], f: [
        [1, 'Seu robô me seguiu a noite toda.'], [0, 'Ele gosta de coisas que ronronam.'], [1, 'Eu não ronrono.'], [0, 'Ele gravou.'],
        [1, 'Quanto você quer pela gravação?']
      ]
    },
    {
      de: ['tobias', 'nyx'], f: [
        [0, 'Como você entra numa sombra? Qual é a física disso?'], [1, 'A sombra abre. Eu entro.'], [0, 'Mas e a massa? O volume?'],
        [1, 'Continue essa frase. Eu imploro.'], [0, 'Retiro a física!']
      ]
    },
    {
      de: ['tobias', 'soren'], f: [
        [0, 'Soren, isto aqui no meu braço é grave?'], [1, 'Isto é graxa.'], [0, 'E isto?'], [1, 'Isto é uma queimadura de terceiro grau, Tobias.'],
        [0, 'Ah, essa é velha.']
      ]
    },
    {
      de: ['tobias', 'soren'], f: [
        [1, 'Tricotei um gorro para o Parafuso.'], [0, 'Ele não sente frio, Soren.'], [1, 'Bip?'], [0, '... Ele perguntou se tem cachecol combinando.']
      ]
    },
    {
      de: ['nyx', 'soren'], f: [
        [0, 'Por que você sempre deixa um pires do lado da minha cama?'], [1, 'Leite morno. Ajuda a dormir.'], [0, 'Isso é ofensivo.'],
        [1, 'O pires volta vazio.'], [0, 'Foi a sombra.']
      ]
    },
    {
      de: ['nyx', 'soren'], f: [
        [1, 'Você tem medo de alguma coisa, Nyx?'], [0, 'De nada. E você?'], [1, 'De aranha.'], [0, 'Não se mexa.'], [1, 'Por quê?'], [0, 'Curiosidade.']
      ]
    },
    {
      de: ['lyra', 'kaede'], noite: 1, f: [
        [0, 'Você acha que o Rei sem Nome já foi gente boa?'], [1, 'Todo mundo já foi. O difícil é continuar.'], [0, '... Isso foi profundo.'],
        [1, 'Foi o ramen.']
      ]
    },
    {
      de: ['nyx', 'lyra'], noite: 1, f: [
        [1, 'De que lado da fogueira você quer ficar?'], [0, 'Do escuro.'], [1, 'Eu sento do escuro também, então.'],
        [0, '... Você é uma criatura muito irritante, Lyra.'], [1, 'De nada!']
      ]
    },
    {
      de: ['tobias', 'kaede'], noite: 1, f: [
        [0, 'Quantas estrelas você acha que tem?'], [1, 'Quatro mil e doze.'], [0, 'Você CONTOU?'], [1, 'Você nunca ficou de guarda com fome.']
      ]
    },
    {
      de: ['soren', 'lyra'], noite: 1, f: [
        [1, 'Soren, canta aquela de novo?'], [0, 'A da neve ou a da cabra?'], [1, 'A da cabra!'], [0, 'A da cabra é muito triste.'],
        [1, 'Eu sei. Eu trouxe lenço.']
      ]
    },
    {
      de: ['lyra', 'kaede', 'nyx'], f: [
        [0, 'Se a gente fosse um bicho, qual seria?'], [1, 'Urso. Come e dorme.'], [2, 'Prefiro não participar.'], [0, 'A Nyx seria um...'],
        [2, 'Escolha com cuidado.'], [0, '... um cisne?'], [2, 'Aceitável.']
      ]
    },
    {
      de: ['tobias', 'soren', 'nyx'], f: [
        [0, 'Votação! Quem acha que o Parafuso devia ganhar asas?'], [1, 'Se ele quiser, sim.'], [2, 'Se ele cair no meu colo, não respondo por mim.'],
        [0, 'Dois votos a favor!']
      ]
    },
    {
      de: ['lyra', 'tobias', 'soren'], f: [
        [0, 'Pessoal, eu achei um atalho!'], [2, 'Da última vez era um poço.'], [1, 'Da penúltima também.'], [0, 'Era um poço MUITO rápido.']
      ]
    },
  ];

  // O que o grupo diz depois de um capítulo da história. Falam até dois dos que estão em campo (três nos capítulos com n: 3) e, às vezes, Pip fecha
  const REACAO = {
    p07_colosso: {
      lyra: 'Eu cresci olhando para aquelas ruínas. Hoje, pela primeira vez, elas dormiram.', kaede: 'Alvo de pedra. Gastei nove flechas. Quero reembolso.',
      tobias: 'Um gigante sem uma engrenagem sequer! Só pedra e mágoa!', nyx: 'Ele só queria ter sido convidado. Conheço a sensação.',
      soren: 'Nasceu flor em cima dele. A terra perdoa rápido.', pip: 'Um selo! Faltam cinco! Eu não sei ler, mas sei contar!'
    },
    p08_oni: {
      kaede: 'Passei por aquele portão uma vez, correndo. Hoje passei andando.', lyra: 'Ele riu da minha piada antes de cair. Eu ouvi! Vocês ouviram?',
      tobias: 'Um porteiro daquele tamanho e nenhuma campainha. Falha de projeto.',
        nyx: 'Outra letra. Alguém está soletrando para nós. Não confio em quem soletra.',
      soren: 'Séculos guardando uma porta, em pé. Deviam ter dado um banco para ele.'
    },
    p09_rainha: {
      lyra: 'Ela só queria que alguém voltasse. Que coisa triste de se vencer.', kaede: 'Quem promete voltar, volta. Ou manda carta. É o mínimo.',
      tobias: 'Raiz, espinho, seiva... e no meio de tudo, uma promessa. Não tem conserto para isso.', nyx: 'Espera demais vira espinho. Anotem. Não repito.',
      soren: 'Guardei uma semente dela. Desta vez, alguém vai regar.'
    },
    p10_skaldrun: {
      soren: 'Hoje alguém vai cantar numa cozinha de Nívea. Queria estar lá para ouvir.',
        lyra: 'EU LUTEI COM UM DRAGÃO. Minha avó não vai acreditar. Vai sim. Vai contar para a rua toda.',
      kaede: 'Dragão não se come. Perguntei.', tobias: 'Trinta metros de asa, em pleno ar. Eu vi. Eu desenhei. Eu chorei no desenho.',
      nyx: 'Ele estava cansado. Dava para ver na sombra.'
    },
    p11_tita: {
      tobias: 'Ela só queria terminar a viagem. Todo trem quer.', lyra: 'Nunca tinha pedido desculpa para uma locomotiva. Hoje pedi.',
      kaede: 'Grande. Barulhento. Terminou com um apito. Respeito.', nyx: 'Até as máquinas daqui têm saudade. Que mundo sentimental.',
      soren: 'Deixei uma manta na caldeira. Sim, eu sei que é metal.'
    },
    p12_devorador: {
      nyx: 'Um verme do tamanho de uma rua, e ninguém trouxe um anzol à altura.', tobias: 'Areia em todas as juntas. Do Parafuso. Minhas. Da minha alma.',
      kaede: 'Acertei sete vezes. Ele notou na oitava.', lyra: 'Ele ENGOLIU o meu elmo. Depois devolveu. Não sei o que é pior.',
      soren: 'O deserto parou. Escutem. É assim que soa o alívio.'
    },
    p13_passageiro: {
      n: 3, lyra: 'Eu olhei bem para ele. Bem mesmo. E agora não lembro do rosto. Isso é normal?', kaede: 'Não ouvi os passos dele. Eu ouço todo mundo.',
      tobias: 'Sombra, calor, eco: tudo errado naquele homem. Menos a educação.', nyx: 'Aquele guarda-chuva... Não. Deixa. Depois eu conto.',
      soren: 'Ele estava com frio. Reparei nas mãos.'
    },
    p14_zefira: {
      lyra: 'Dizer não a seis reinos no mesmo dia. Eu não digo não nem para sobremesa.',
        kaede: 'Lá em cima o peixe voa. Preciso voltar. Por motivos culturais.',
      tobias: 'Uma cidade inteira no ar, movida a teimosia! É o melhor combustível que existe!', nyx: 'Gostei da capitã. Não contem a ninguém.',
      soren: 'Eles disseram não quando era difícil. Hoje disseram sim. Também é difícil.'
    },
    p15_seis: {
      n: 3, lyra: 'Então é um nome. Parece nome de gente que acorda cedo.', kaede: 'Nome complica. Fica mais difícil mirar.',
      tobias: 'Seis selos, seis chefes, sete reinos... para esconder um nome. Quem projeta uma coisa dessas?',
        nyx: 'Conheço a voz que combina com esse nome. Me deem um dia.',
      soren: 'Vou guardar esse nome com cuidado. Alguém devia ter guardado antes.', pip: 'Esse tempo todo... era só o nome de alguém.'
    },
    p18_general: {
      lyra: 'A gente venceu, e eu não me sinto vencedora.', kaede: 'Boa guerreira. Causa errada. Acontece com os melhores.',
        tobias: 'Tem coisa que não tem peça de reposição.',
      nyx: 'Ela também foi esquecida por alguém. É assim que ele encontra gente.', soren: 'Fiquei mais um pouco com ela. Ninguém devia ir embora sem companhia.'
    },
    p19_confissao: {
      n: 3, lyra: 'A Guardiã errou. A GUARDIÃ. Então eu estou em ótima companhia.', kaede: 'Trezentos anos para pedir desculpa. Atrasado. Ainda vale.',
      tobias: 'Todo mundo já esqueceu uma peça na bancada. A dela tinha nome.', nyx: 'Eu devia estar com raiva. Estou com pena. Que nojo.',
      soren: 'Ela chorou como quem tira uma flecha antiga. Dói. Depois fecha.',
        pip: 'Ela me acendeu para guiar gente. Acho que era para eu não deixar ela esquecer de novo.'
    },
    p20_umbral: {
      n: 3, lyra: 'Amanhã a gente entra lá. Hoje eu queria que o dia demorasse.', kaede: 'Jantar farto. É regra antes de castelo mau.',
      tobias: 'Revisei tudo três vezes. Na quarta eu só estava com medo.', nyx: 'Se alguém fizer discurso, eu vou para o telhado. ... Tá. Um curto.',
      soren: 'Fiz uma luva para cada um. Sobrou uma. Levo também. Vai que ele esteja com frio.'
    },
  };
  // Lugares que pedem comentário: o primeiro da lista que estiver presente fala, uma vez por tipo de lugar
  const LUGAR = {
    termas: [['kaede', 'Água quente. Pedra lisa. Ninguém me chame por uma hora.'], ['soren', 'A capivara me olhou como quem já sabe de tudo. Acho que sabe.'],
      ['pip', 'Eu fico na beirada. Raposa de fogo em água quente vira sopa.']],
    cripta: [['nyx', 'Porão, poeira e gente morta. Finalmente, decoração.'], ['lyra', 'Eu não estou com medo. A minha armadura é que está tremendo.'],
      ['pip', 'Aviso do sistema: cheiro de osso. E de tesouro. Mais de osso.']],
    torre_mago: [
      [
        'tobias', 'Cinco andares sem uma única coluna de sustentação! Isso não é magia, é falta de respeito!'
      ], ['nyx', 'A janela acesa é isca. Eu faria igual.'],
      ['pip', 'Bata antes de entrar. Se a porta responder, não discuta com ela.']],
    navio_caido: [
      [
        'tobias', 'Quilha intacta! Hélice torta! Alguém errou o freio por uns dois quilômetros!'
      ], ['kaede', 'Navio sem mar. Marujo sem jantar. Vamos ver a despensa.'],
      ['pip', 'Caiu do céu, igual a você. Só que ele não levantou.']],
    templo_musgo: [
      ['soren', 'O musgo rezou aqui mais tempo do que as pessoas. Entrem de leve.'], [
        'lyra', 'Verde, quieto e escorregadio. Se eu cair, finjam que foi reverência.'
      ],
      ['pip', 'As paredes estão respirando. Quer dizer, o musgo. Espero que seja o musgo.']],
    acampamento_goblins: [['kaede', 'Goblins. Sete. Um está dormindo de guarda. Vergonhoso.'], ['lyra', 'Cheiro de meia e sopa. É quase igual ao quartel!'],
      ['pip', 'Goblins à frente! Eles roubam tudo que brilha. Eu brilho. Me esconde.']],
    ninho_aranhas: [
      [
        'soren', 'Teia. Muita teia. Eu vou... ali atrás. Bem atrás. Podem ir. Com carinho.'
      ], ['nyx', 'Oito olhos e nenhuma conversa. Já fui a festas piores.'],
      ['pip', 'Não encosta nos fios! Cada fio é uma campainha!']],
    dragao_petrificado: [
      [
        'tobias', 'Pedra por fora. Morno por dentro. Mor-no. Ninguém mais acha isso um problema?'
      ], ['lyra', 'Vou fazer carinho no focinho. Se ele acordar, foi um prazer conhecer vocês.'],
      ['pip', 'Fala baixo. Ele não está morto. Está pensando devagar.']],
    castelo_ruinas: [
      [
        'lyra', 'Já teve estandarte ali. Dá para ver a marca na parede. ... Vamos entrar com respeito.'
      ], ['nyx', 'Teto aberto, vista boa, sem vizinhos. Eu alugaria.'],
      ['pip', 'Alguém defendeu isto aqui até o fim. Dá para sentir nas pedras.']],
    jardim_secreto: [['soren', 'Quem plantou isto sabia que não ia ver florir. Que gesto bonito.'], ['nyx', 'Ninguém marque isto num mapa. É sério. Eu mordo.'],
      ['pip', 'Este lugar não está em lista nenhuma. Nem na minha. E a minha é ótima.']],
    robo_adormecido: [
      [
        'tobias', 'É... É... Alguém me belisca. ALGUÉM ME BELISCA. Olha o TAMANHO desse atuador!'
      ], ['lyra', 'Tem passarinho morando no ombro dele. Acho que ele não se importa.'],
      ['pip', 'Ele sonha com alguma coisa. A luz do peito pisca igual a quem procura o nome de uma música.']],
    espada_na_pedra: [
      ['lyra', 'Só uma puxadinha. Só para saber. ... Não. Mas ela mexeu! Mexeu, não mexeu?'], [
        'kaede', 'Espada grande. O dono devia ter braços grandes. E contas grandes no mercado.'
      ],
      ['pip', 'Tem fila de heróis marcada no chão. Você é o número quatrocentos e doze.']],
    biblioteca_enterrada: [
      ['nyx', 'Livros que preferiram ser enterrados a ser emprestados. Quanto caráter.'], [
        'soren', 'Tirem a areia das páginas com um sopro. Sem esfregar. Elas são velhinhas.'
      ],
      ['pip', 'Shhh! Mesmo debaixo da areia, ainda é uma biblioteca!']],
    santuario: [
      [
        'soren', 'Descansem aqui um pouco. Lugar assim escuta melhor do que gente.'
      ], ['lyra', 'Sempre deixo uma moeda. Uma vez deixei um botão. Funcionou igual.'],
      ['pip', 'A pedra me conhece! Ela fez cócegas na minha cauda!']],
    farol: [
      ['tobias', 'A lente ainda gira! Quem dá corda nisto? QUEM DÁ CORDA NISTO?'], [
        'kaede', 'Subo eu. Lá de cima dá para contar navios. E gaivotas. E jantar.'
      ],
      ['pip', 'Farol é igual a mim, só que alto, quieto e sem piadas. Coitado.']],
    casa_bruxa: [
      ['nyx', 'Conheço a dona. Se ela oferecer bolo, aceite. Se oferecer dois, corra.'], ['kaede', 'Cheiro de canela. Estou disposta a correr o risco.'],
      ['pip', 'A casa piscou. A CASA piscou. Uma janela de cada vez.']],
    moinho_solitario: [
      [
        'tobias', 'Gira sem vento. Sem vento! Eu vou desmontar. Não, vou. Não. Alguém me segure.'
      ], ['soren', 'Ele espera alguém trazer trigo. Está treinando para o dia.'],
      ['pip', 'Não tem vento nenhum. Eu conferi com o rabo. Ele gira de saudade.']],
    estalagem: [
      ['lyra', 'Cama! De colchão! Com DOIS travesseiros! Eu quero ser enterrada aqui!'], ['kaede', 'Estalagem. Cozinha acesa. Vamos ficar três dias.'],
      ['pip', 'Uma estalagem! Dormir passa a noite, cura tudo e não custa pontos de habilidade.']],
    ilha_templo: [
      [
        'soren', 'Construíram uma casa de oração onde só chega quem perdeu o medo. Ou quem trouxe asas.'
      ], ['tobias', 'Templo. Flutuante. Sem motor. Eu desisto. Quem quer pão?'],
      ['pip', 'Aqui em cima o Véu é tão limpo que dá para ouvir a Nerine cantarolando.']],
  };

  // ============================== chão e caminhos ==============================
  const TOPO = new Float32Array(256);
  for (let b = 1; b < 256; b++) if (BLOCKS[b] && SOLID[b]) { const C = CAIXAS[b]; TOPO[b] = C ? Math.max(...C.map(q => q[4])) : 1; }
  const solido = (x, y, z) => { const b = G.world.get(x, y, z); return b < 0 || SOLID[b] === 1; };
  // Altura do bloco naquele ponto dele: o degrau tem uma metade baixa e uma alta
  const topoEm = (b, x, z) => {
    if (KIND[b] !== K.STAIR) return TOPO[b]; const u = x - Math.floor(x), v = z - Math.floor(z); let t = 0;
    for (const q of CAIXAS[b]) if (u >= q[0] && u <= q[3] && v >= q[2] && v <= q[5] && q[4] > t) t = q[4]; return t || 1;
  };
  /* Altura onde uma pessoa fica de pé em (x, z), partindo de quem está em y: sobe até 1,1 e desce até `desce`. null = não dá.
     chao.agua diz se o ponto é de nado (a altura devolvida é a da superfície) */
  function chao(x, z, y, desce = 3.2) {
    const W = G.world, X = Math.floor(x), Z = Math.floor(z), fim = Math.floor(y - desce) - 1; chao.agua = chao.vazio = chao.fofo = false;
    for (let Y = Math.floor(y + 1.12); Y >= fim; Y--) {
      const b = W.get(X, Y, Z); if (b < 0) return null; if (!b) continue;
      if (LIQ[b] === 2) return null;
      if (LIQ[b] === 1) { const c = W.get(X, Y + 1, Z); if (c > 0 && (LIQ[c] || SOLID[c])) return null; chao.agua = true; return Y + .35; }
      if (!SOLID[b]) continue;
      const t = Y + topoEm(b, x, z); if (t > y + 1.12) continue; if (t < y - desce) { chao.vazio = true; return null; }
      if (solido(X, Math.floor(t + .06), Z) && Math.floor(t + .06) !== Y || solido(X, Math.floor(t + 1), Z) || solido(X, Math.floor(t + 1.6), Z)) return null;
      chao.fofo = FOFO[b] === 1; return t;
    }
    chao.vazio = true; return null;
  }
  const teto = (x, z, y) => solido(Math.floor(x), Math.floor(y + 1.62), Math.floor(z));
  // Um passo de (x0, z0, y0) para (x, z): além do chão, a cabeça tem de caber no meio do caminho (verga de porta, vão de escada)
  function pisa(x0, z0, y0, x, z) {
    const t = chao(x, z, y0); if (t === null || chao.fofo && t > y0 + .3 || t < y0 - .3 && teto(x, z, y0) || t > y0 + .3 && teto(x0, z0, t)) return null;
    return t;
  }
  // Um corpo inteiro (não só o meio dele) passa em linha reta de a até p [x, y, z]? Beirada de precipício vale; canto de parede, não
  const beira = (x, z, y) => chao(x, z, y) !== null || chao.vazio;
  function passa(a, p) {
    const dx = p[0] - a.x, dz = p[2] - a.z, d = hip(dx, dz), n = Math.ceil(d / .45); if (d < .05) return abs(p[1] - a.y) < 1.6; if (n > 40) return false;
    const ux = dx / d * .27, uz = dz / d * .27; let y = a.y, x0 = a.x, z0 = a.z;
    for (let i = 1; i <= n; i++) {
      const X = a.x + dx * i / n, Z = a.z + dz * i / n, h = pisa(x0, z0, y, X, Z);
      if (h === null || !beira(X - uz, Z + ux, y) || !beira(X + uz, Z - ux, y)) return false;
      y = h; x0 = X; z0 = Z;
    }
    return abs(y - p[1]) < 1.6;
  }
  // Dá para ir em linha reta de a até (x, z)? Devolve a altura de chegada ou null
  function andavel(a, x, z, alvoY, nado) {
    const d = hip(x - a.x, z - a.z), n = Math.ceil(d / .5); let y = a.y, x0 = a.x, z0 = a.z; if (n > 48) return null;
    for (let i = 1; i <= n; i++) {
      const X = a.x + (x - a.x) * i / n, Z = a.z + (z - a.z) * i / n, h = pisa(x0, z0, y, X, Z); if (h === null || (chao.agua && !nado)) return null;
      y = h; x0 = X; z0 = Z;
    }
    return alvoY === undefined || abs(y - alvoY) < 2.4 ? y : null;
  }
  // Caminho pela grade (A*). a e b: { x, y, z }. Devolve [[x, y, z], ...] ou null. `max` limita os passos da busca
  const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function caminho(a, b, max = 620, nado = false) {
    const bx = Math.floor(b.x), bz = Math.floor(b.z), h = (x, z) => { const p = abs(x - bx), q = abs(z - bz); return Math.max(p, q) + .42 * Math.min(p, q); };
    const falta = n => h(n.x, n.z) + abs(n.y - b.y) * .7, chv = (x, z, y) => x * 4194304 + (z & 65535) * 64 + (Math.round(y) & 63);
    const nos = [{ x: Math.floor(a.x), z: Math.floor(a.z), y: a.y, g: 0, f: 0, p: -1, agua: 1 }], visto = new Map(), abre = [];
    // fila de prioridade (monte binário) pelos índices de nos
    const poe = i => {
      let k = abre.push(i) - 1; while (k) { const p = (k - 1) >> 1; if (nos[abre[p]].f <= nos[i].f) break; abre[k] = abre[p]; k = p; } abre[k] = i;
    };
    const tira = () => {
      const r = abre[0], u = abre.pop(), n = abre.length; if (!n) return r; let k = 0;
      for (;;) {
        let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && nos[abre[c + 1]].f < nos[abre[c]].f) c++; if (nos[abre[c]].f >= nos[u].f) break;
        abre[k] = abre[c]; k = c;
      }
      abre[k] = u; return r;
    };
    nos[0].f = h(nos[0].x, nos[0].z); visto.set(chv(nos[0].x, nos[0].z, a.y), 0); poe(0); let perto = 0, menos = falta(nos[0]), passos = 0;
    while (abre.length && passos < max) {
      const i = tira(), n = nos[i]; if (n.fechado) continue; n.fechado = 1; passos++;
      const fl = falta(n); if (fl < menos) { menos = fl; perto = i; }
      if (abs(n.x - bx) + abs(n.z - bz) <= 1 && abs(n.y - b.y) < 2.6) { perto = i; break; }
      for (let k = 0; k < 8; k++) {
        const [dx, dz] = VIZ[k]; if (k > 3 && (!(n.ok & (dx > 0 ? 1 : 2)) || !(n.ok & (dz > 0 ? 4 : 8)))) continue;
        const X = n.x + dx, Z = n.z + dz, y = pisa(n.x + .5, n.z + .5, n.y, X + .5, Z + .5), agua = chao.agua ? 1 : 0;
        if (y === null || (agua && !nado && !n.agua)) continue;
        if (k < 4) n.ok = (n.ok || 0) | 1 << k;
        const g = n.g + (k > 3 ? 1.41 : 1) + abs(y - n.y) * .4 + (abs(y - n.y) > .9 ? 1.6 : 0) + agua * 2, c = chv(X, Z, y), o = visto.get(c);
        if (o !== undefined) { if (nos[o].fechado || nos[o].g <= g) continue; nos[o].fechado = 1; }
        visto.set(c, nos.length); nos.push({ x: X, z: Z, y, g, f: g + h(X, Z) * 1.05, p: i, agua }); poe(nos.length - 1);
      }
    }
    const fim = nos[perto]; if (perto === 0) return null; const L = []; for (let n = fim; n && n.p >= 0; n = nos[n.p]) L.push([n.x + .5, n.y, n.z + .5]);
    L.reverse();
    L.chegou = abs(fim.x - bx) + abs(fim.z - bz) <= 2; return L;
  }

  // ============================== balões e falas ==============================
  const CSS = `#baloes{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4;font-family:"M PLUS Rounded 1c",system-ui,sans-serif}
.semhud #baloes,[data-estado=titulo] #baloes,[data-estado=menu] #baloes,[data-estado=dialogo] #baloes,[data-estado=cena] #baloes{visibility:hidden}
.gb{position:absolute;left:0;top:0;width:max-content;max-width:min(292px,64vw);will-change:transform,opacity;transform-origin:50% 100%}
.gb .cx{position:relative;padding:1.5px;background:linear-gradient(150deg,var(--c),#f3cf7a55 55%,var(--c));
 clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}
.gb p{margin:0;padding:8px 14px 9px;background:rgba(14,19,50,.93);color:#f5f7ff;font-size:15px;line-height:1.34;font-weight:500;text-wrap:balance;
 clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}
.gb p i{font-style:normal;opacity:0}
.gb b{display:inline-block;margin:0 0 -5px 12px;position:relative;z-index:1;padding:1px 9px 2px;font-size:12px;font-weight:800;letter-spacing:.03em;
  color:#0d1230;background:var(--c);
 clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%)}
.gb u{display:block;width:14px;height:9px;margin:-1px auto 0;background:var(--c);clip-path:polygon(0 0,100% 0,50% 100%);opacity:.9}
.gb.povo p{font-size:13.5px;padding:6px 11px 7px;background:rgba(14,19,50,.82)}.gb.povo b{font-size:11px;font-weight:700}
.gb.borda u{visibility:hidden}
@media (max-width:820px),(max-height:420px){.gb p{font-size:13px;padding:6px 10px 7px}.gb{max-width:min(230px,56vw)}}
#hud,#hist-camada,#baloes{transition:opacity .15s}.em-dupla #hud,.em-dupla #hist-camada,.em-dupla #baloes{opacity:0}
#corte-dupla{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:30;visibility:hidden}
#corte-dupla.liga{visibility:visible}
#corte-dupla .cd-faixa{position:absolute;left:-12%;right:-12%;top:50%;height:52vh;transform:translateY(-50%) rotate(-7deg) scaleY(0);
  transition:transform .16s cubic-bezier(.2,1.6,.4,1);
 background:linear-gradient(90deg,#0d1230f5,color-mix(in srgb,var(--c) 38%,#141a48) 50%,#0d1230f5);border-block:3px solid var(--c);
   box-shadow:0 0 60px -6px var(--c)}
#corte-dupla.liga .cd-faixa{transform:translateY(-50%) rotate(-7deg) scaleY(1)}#corte-dupla.sai .cd-faixa{transform:translateY(-50%) rotate(-7deg) scaleY(0);
  transition:transform .14s ease-in}
#corte-dupla .cd-risco{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 34px,
   #ffffff14 34px 37px,transparent 37px 71px,var(--c) 71px 72px,transparent 72px 113px);
 opacity:.5;animation:dupla-ri .22s linear infinite}
@keyframes dupla-ri{to{background-position:-226px 0}}
#corte-dupla img{position:absolute;bottom:-3%;height:122%;filter:drop-shadow(0 0 18px #000a)}
#corte-dupla .cd-eu{left:14%;transform:translateX(-40vw)}#corte-dupla .cd-par{right:14%;transform:translateX(40vw)}
#corte-dupla.liga .cd-eu,#corte-dupla.liga .cd-par{transform:none;transition:transform .3s cubic-bezier(.1,1.2,.3,1)}
#corte-dupla h3{position:absolute;left:0;right:0;top:69%;margin:0;transform:translateY(-50%) scale(1.5);opacity:0;text-align:center;
  font:400 clamp(26px,5.2vw,74px)/1 "Reggae One",serif;color:#fff;-webkit-text-stroke:10px #0d1230;paint-order:stroke fill;
 text-shadow:0 4px 0 #0d1230,0 0 34px var(--c),0 0 70px var(--c)}
#corte-dupla.liga h3{transform:translateY(-50%) scale(1);opacity:1;transition:all .2s .12s cubic-bezier(.2,1.5,.4,1)}
#corte-dupla h3 small{display:block;margin-bottom:.5em;font:800 clamp(11px,1.3vw,17px)/1 "M PLUS Rounded 1c",sans-serif;letter-spacing:.34em;
  -webkit-text-stroke:5px #0d1230;color:var(--c)}`;
  const baloes = []; let caixaB = null;
  const corDe = e => e.comp && FICHA[e.comp] ? FICHA[e.comp].cor : e.tipo === 'pip' ? PIP.cor : '#cfd8f6';
  // Cria (ou troca) o balão de uma entidade
  function balao(ent, texto, seg, o = {}) {
    if (!caixaB) return; calaBalao(ent);
    if (baloes.length > 6) { const k = baloes.findIndex(b => b.povo); if (k < 0) return; baloes[k].el.remove(); baloes.splice(k, 1); }
    const el = document.createElement('div'); el.className = 'gb' + (o.povo ? ' povo' : ''); el.style.setProperty('--c', o.cor || corDe(ent));
    el.style.opacity = 0;
    const cx = document.createElement('div'), p = document.createElement('p'), v = document.createElement('span'), r = document.createElement('i');
    cx.className = 'cx'; r.textContent = texto; p.append(v, r); cx.append(p);
    if (o.nome) { const b = document.createElement('b'); b.textContent = o.nome; el.append(b); } el.append(cx, document.createElement('u')); caixaB.append(el);
    const q = { ent, texto, t: 0, seg, el, v, r, n: 0, povo: o.povo, lim: o.lim || (o.povo ? 17 : 46), a: 0, w: 0, h: 0, gruda: !o.povo }; baloes.push(q);
    ent.falaAte = G.t + Math.min(seg - .3, texto.length * .045 + .4); return q;
  }
  const calaBalao = e => { const i = baloes.findIndex(b => b.ent === e); if (i >= 0) { baloes[i].el.remove(); baloes.splice(i, 1); } };
  const altura = e => e.tipo === 'pip' ? .72 : e.visual ?
    (e.visual.altura || 1.7) * (e.escala || 1) + .16 - (e.baixa || 0) - (e.tipo === 'companheiro' && e.caido ? 1.1 : 0) : (e.h || 1) + .3;
  // Ponto do mundo → tela. null se está atrás da câmera
  function projeta(x, y, z) {
    const R = G.R, c = G.cam0, d = G.camDir, X = x - c[0], Y = y - c[1], Z = z - c[2], pr = X * d[0] + Y * d[1] + Z * d[2], A = R.camR, U = R.camU;
    if (!A) return null;
    const f = 1 / Math.tan((G.vfov || 1.2) / 2), H = innerHeight, k = f * H / 2 / Math.max(.05, abs(pr));
    return { x: innerWidth / 2 + (X * A[0] + Y * A[1] + Z * A[2]) * k, y: H / 2 - (X * U[0] + Y * U[1] + Z * U[2]) * k, d: pr };
  }
  // Pedaços da tela que um balão não pode cobrir: barras, retratos, mapa, missão, letreiro do chefe e balões do povo. Mede quatro vezes por segundo
  let muros = [], tMuros = 0;
  function medeMuros(dt) {
    if ((tMuros -= dt) > 0) return; tMuros = .25; muros = [];
    for (const n of document.querySelectorAll('#hud .h-bars, #hud .h-comp, #hud .h-dir > *, #hud .h-chefe, #hud .h-faixa > *, #hist-camada .balao > p')) {
      if (n.hidden) continue; const r = n.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) muros.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6]);
    }
  }
  // Empurra o retângulo do balão (x no meio, y embaixo) para fora dos muros, pelo lado mais curto que ainda cabe na tela
  function desvia(q, W, H) {
    for (let n = 0; n < 4; n++) {
      const m = muros.find(m => q.x + q.w > m[0] && q.x - q.w < m[2] && q.y > m[1] && q.y - q.h < m[3]); if (!m) return;
      const L = [[m[2] + q.w - q.x + .5, 0], [m[0] - q.w - q.x - .5, 0], [0, m[3] + q.h - q.y + .5], [0, m[1] - q.y - .5]].filter(([x, y]) =>
        q.x + x - q.w >= 0 && q.x + x + q.w <= W && q.y + y - q.h >= 56 && q.y + y < H * .8);
      L.sort((a, b) => abs(a[0]) + abs(a[1]) - abs(b[0]) - abs(b[1])); if (!L.length) return; q.x += L[0][0]; q.y += L[0][1];
    }
  }
  function andaBaloes(dt) {
    if (!baloes.length || G.state === 'menu') return; const L = [], W = innerWidth, H = innerHeight; medeMuros(dt);
    for (let i = baloes.length - 1; i >= 0; i--) {
      const b = baloes[i], e = b.ent; b.t += dt; const n = Math.min(b.texto.length, Math.floor(b.t * 38));
      if (n !== b.n) { b.n = n; b.v.textContent = b.texto.slice(0, n); b.r.textContent = b.texto.slice(n); }
      const morre = b.t > b.seg || e.fora || (e.morto && !e.comp) || e.oculto || G.state === 'cena' && !b.cena;
      const dist = hip(e.x - G.cam0[0], e.y - G.cam0[1], e.z - G.cam0[2]);
      const q = projeta(e.x, e.y + altura(e), e.z), some = !q || dist > b.lim || (b.povo && q.d < .5);
      b.a += ((morre || some ? 0 : 1) - b.a) * Math.min(1, dt * 11);
      if (morre && b.a < .04) { b.el.remove(); baloes.splice(i, 1); continue; } if (!q) { b.el.style.opacity = 0; continue; }
      if (!b.w) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; }
      const s = b.povo ? clamp(1.12 - dist * .022, .72, 1) : clamp(1.08 - dist * .012, .82, 1), w = b.w * s / 2 + 8;
      let x = q.x, y = q.y;
      if (q.d < .3) { x = x > W / 2 ? 0 : W; y = H * .6; }
      const bx = clamp(x, w, W - w), by = clamp(y, b.h * s + 64, H * .74), fora = abs(bx - x) > 6 || abs(by - y) > 40;
      const u = { b, x: fora ? bx : x, y: fora ? by : y, s, w, h: b.h * s, x0: x, y0: y }; if (fora && !b.gruda) b.a *= .6; else desvia(u, W, H);
      b.el.classList.toggle('borda', abs(u.x - x) > w * .7 || abs(u.y - y) > 40); L.push(u);
    }
    L.sort((a, b) => b.y - a.y);
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) {
      const A = L[i], B = L[j]; if (abs(A.x - B.x) < A.w + B.w - 10 && A.y > B.y - B.h - 4 && A.y - A.h < B.y) A.y = B.y - B.h - 6;
    }
    for (const q of L) {
      const b = q.b, pop = b.t < .22 ? .7 + .3 * sen(Math.min(1, b.t / .22) * PI * .62) / .93 : 1;
      const dx = q.x - q.x0, dy = q.y - q.y0, k = 1 - Math.exp(-dt * 14); b.dx = b.dx === undefined ? dx : lerp(b.dx, dx, k);
      b.dy = b.dy === undefined ? dy : lerp(b.dy, dy, k); const X = q.x0 + b.dx, Y = q.y0 + b.dy;
      b.el.style.opacity = b.a.toFixed(3);
      b.el.style.transform = `translate(${(X - b.w / 2).toFixed(1)}px,${(Y - b.h).toFixed(1)}px) scale(${(q.s * pop).toFixed(3)})`;
    }
  }
  const duracao = t => clamp(1.5 + t.length * .062, 2.2, 7.5);
  const quemE = q => typeof q === 'string' ? q === 'pip' ? pip : campo.find(e => e.comp === q) : q;
  // Mesma conta de hud.js: quem está fora da vista fala pela caixa com retrato, e aí não há balão
  function naTela(e) {
    const K = Reg.kitHud; if (!K || !K.projeta || G.state !== 'jogo') return true; const p = K.projeta(G, e.x, e.y + (e.h || 1), e.z);
    return p.frente && p.d < 20 && p.x > innerWidth * .06 && p.x < innerWidth * .94 && p.y > innerHeight * .03 && p.y < innerHeight * .86;
  }
  let ultFala = -99, tVez = 0, ditos = [];
  const ritmo = () => { ditos = ditos.filter(t => G.t - t < 60 && t <= G.t); return 3 + ditos.length * 3.6; };
  function fala(quem, texto, o = {}) {
    const e = quemE(quem); if (!e || !texto) return false;
    const f = e.comp ? FICHA[e.comp] : e === pip ? PIP : null, seg = o.seg || duracao(texto), k = e.comp || (e === pip ? 'pip' : e.npc || null);
    if (naTela(e)) balao(e, texto, seg, { nome: o.nome ?? (f ? f.nome : e.nome), cor: o.cor }); else calaBalao(e); ditos.push(G.t);
    e.falaAte = G.t + Math.min(seg - .3, texto.length * .045 + .4); e.exprFala = o.expr || null; ultFala = G.t; if (f) f.ult = G.t;
    if (G.snd && G.snd.voz) try { G.snd.voz(texto, f ? f.tom : .5); } catch (x) {}
    Bus.emit('fala', { quem: k, nome: f ? f.nome : e.nome || '', texto, seg, ent: e, cor: f ? f.cor : corDe(e), expr: o.expr }); return true;
  }
  // Conversa em fila: [[quem, texto, expr?], ...]
  let fila = null;
  function conversa(L, o = {}) { if (fila && !o.fura) return false; fila = { L, i: 0, t: o.espera || 0, luta: o.luta }; return true; }
  function andaFila(dt) {
    if (!fila || (fila.t -= dt) > 0 || (!fila.i && letreiro())) return;
    if (fila.i >= fila.L.length || (emLuta() && !fila.luta) || !calmo()) { fila = null; return; }
    const [q, t, x] = fila.L[fila.i++]; if (!fala(q, t, { expr: x })) { fila = null; return; } fila.t = duracao(t) * .82 + .25; const e = quemE(q);
    for (const c of campo) if (c !== e) c.olhaPara = e;
    if (e) { const alvo = fila.L[fila.i] ? quemE(fila.L[fila.i][0]) : null; e.olhaPara = alvo && alvo !== e ? alvo : null; }
  }
  const calmo = () => G.state === 'jogo' && G.ready && !G.player.morto, letreiro = () => !!document.querySelector('#hud .h-faixa > *');
  const emLuta = () => tLuta > 0;

  // Escolhe uma linha ainda não dita da lista; as de nome *assim podem repetir
  const ditas = new Set(), hoje = {};
  function linha(k, ctx) {
    const f = FALAS[k], L = f && f[ctx]; if (!L) return null; const novas = L.filter(t => !ditas.has(strSeed(k + t)));
    if (!novas.length) { if (ctx[0] !== '*') return null; for (const t of L) ditas.delete(strSeed(k + t)); return linha(k, ctx); }
    const t = sorteia(novas); ditas.add(strSeed(k + t)); return t;
  }
  /* Alguém do grupo comenta o momento. o: { quem, prob, folga (silêncio exigido antes, s), luta, expr, outra: lista de reserva } */
  function comenta(ctx, o = {}) {
    if (!campo.length || !calmo() || fila || (o.prob !== undefined && Math.random() > o.prob)) return false; if (G.t - ultFala < (o.folga ?? 7)) return false;
    if (!o.luta && (emLuta() || letreiro() || G.t - ultFala < ritmo())) return false;
    const L = (
      o.quem ? [em(o.quem)] : campo.slice().sort((a, b) => (FICHA[a.comp].ult || 0) - (FICHA[b.comp].ult || 0) + rnd(-6, 6))
    ).filter(e => e && !(e.caido > 0) && !e.oculto);
    for (const e of L) for (const c of [ctx, o.outra]) { const t = c && linha(e.comp, c); if (t) return fala(e, t, { expr: o.expr }); } return false;
  }

  // ============================== estado do grupo ==============================
  const campo = [], laco = {};
  let conhecidos = [], ordem = 'segue', pip = null, robo = null, tLuta = 0, tParado = 0, nParado = 0, rumo = 0, carga = 0, pendente = null, escondido = false,
    lume = [];
  const presentes = {}, tarefas = [], tiros = [], trilha = []; let baseTr = 0, tAmeaca = 0, ameacas = [];
  const em = k => campo.find(e => e.comp === k) || null;
  const depois = (s, fn) => tarefas.push({ t: s, fn });
  // Tenta de novo a cada segundo até fn dizer que deu certo (ou cansar): o momento de falar pode estar ocupado
  // Falas que não podem se perder nem se atropelar: uma de cada vez, quando houver silêncio
  const vez = []; const naVez = fn => vez.push(fn);
  function andaVez() { if (vez.length && calmo() && !emLuta() && !fila && !letreiro() && G.t - ultFala > 4.5) vez.shift()(); }
  const insiste = (s, fn, vezes = 12) => depois(s, () => { if (!fn() && vezes > 0) insiste(1, fn, vezes - 1); });
  const veiculo = () => typeof Veiculos !== 'undefined' && Veiculos.atual || null;
  // O jogador é o protagonista: contra guardiões o grupo ajuda e protege, mas quem decide a luta é ele
  const poder = e => e.dano * (e.alvo && e.alvo.time === 'chefe' ? .19 : .72);

  // ============================== corpo ==============================
  // Anda com a velocidade pedida (vx, vz); sobe degraus, pula, nada. yaw: para onde olhar (padrão: para onde anda)
  function corpo(e, dt, vx, vz, yaw) {
    const W = G.world, k = 1 - Math.exp(-dt * (e.was ? 11 : e.swim ? 4 : 2.2)); if (e.was) e.tChao = G.t;
    // beira de abismo: ninguém dá o passo que falta, nem empurrado
    if (!e.swim && G.t - (e.tChao || 0) < .4 && (vx || vz || e.vx || e.vz)) {
      const sx = Math.sign(e.vx + vx) * .4, sz = Math.sign(e.vz + vz) * .4, y = Math.max(e.y, e.yChao ?? e.y); if (e.was) e.yChao = e.y;
      const cai = (x, z) => chao(x, z, y + .1, 3.4) === null && chao.vazio;
      if (sx && cai(e.x + sx, e.z)) { vx = 0; e.vx = 0; } if (sz && cai(e.x, e.z + sz)) { vz = 0; e.vz = 0; }
    }
    e.vx += (vx - e.vx) * k; e.vz += (vz - e.vz) * k; const v = hip(e.vx, e.vz);
    e.yaw += angDif(yaw ?? (v > .5 ? Math.atan2(-e.vx, -e.vz) : e.yaw), e.yaw) * (1 - Math.exp(-dt * 9));
    const b = W.molha(e.x, e.y + .75, e.z); e.swim = b > 0 && LIQ[b] === 1;
    if (e.swim) {
      const s = W.em(e.x, e.y + 1.2, e.z); e.vy = lerp(e.vy, s > 0 && LIQ[s] ? 2.6 : -.25, 1 - Math.exp(-dt * 5));
    } else e.vy = Math.max(-34, e.vy - 25 * DIMS[G.dim].grav * dt);
    W.move(e, dt); e.lift = (e.lift || 0) * Math.exp(-dt * 13); if (e.wall && e.swim && hip(vx, vz) > .6) e.vy = 6.6;
  }
  /* Direção para chegar a g { x, y, z }: em linha reta; senão pelas pegadas do jogador (o.trilha), a mais recente que dá para alcançar em linha reta;
     senão por um caminho calculado, cortando as curvas que dá para cortar. Devolve { x, z, d } (unitário, distância) ou null */
  function rota(e, g, dt, o = {}) {
    const reta = p => { const x = p[0] - e.x, z = p[2] - e.z, d = hip(x, z) || 1; return { x: x / d, z: z / d, d }; };
    if ((e.tReto = (e.tReto || 0) - dt) <= 0) {
      e.tReto = rnd(.16, .26); e.reto = !(e.preso > .6) && passa(e, [g.x, g.y, g.z]); e.pega = null;
      if (!e.reto && o.trilha) {
        const n = trilha.length, m = 6; let ok = -1;                             // procura de m em m, da pegada mais nova para a mais velha, e depois afina
        for (let i = n - 1; i >= 0 && ok < 0; i -= m) if (hip(trilha[i][0] - e.x, trilha[i][2] - e.z) < 15 && passa(e, trilha[i])) ok = i;
        if (ok >= 0) { for (let i = Math.min(n - 1, ok + m - 1); i > ok; i--) if (passa(e, trilha[i])) { ok = i; break; }
          if (ok < n - 1 && hip(trilha[ok][0] - e.x, trilha[ok][2] - e.z) < .55) ok++; e.pega = trilha[ok]; }
      }
    }
    if (e.reto) { e.cam = null; return reta([g.x, g.y, g.z]); }
    if (e.pega) { e.cam = null; return reta(e.pega); }
    if (!e.cam && (e.tCam = (e.tCam || 0) - dt) <= 0 && vezCam <= 0) { vezCam = .12; e.tCam = 1.1; e.cam = caminho(e, g, 900, true); e.ci = 0; }
    const c = e.cam; if (!c) return null;
    if ((e.tPula = (e.tPula || 0) - dt) <= 0) {
      e.tPula = .2; for (let i = Math.min(c.length - 1, e.ci + 7); i > e.ci; i--) if (passa(e, c[i])) { e.ci = i; break; }
    }
    while (e.ci < c.length && hip(c[e.ci][0] - e.x, c[e.ci][2] - e.z) < .4) e.ci++;
    if (e.ci >= c.length || e.preso > 1.6) { e.cam = null; return null; } return reta(c[e.ci]);
  }
  let vezCam = 0;
  // Some de onde está e surge perto do jogador, num chão válido e de preferência fora da vista
  function aparece(e, quieto) {
    const P = G.player; let p = null;
    for (const r of [3, 4.2, 2.2, 5.5]) {
      for (const a of [2.5, -2.5, 2, -2, 1.4, -1.4, .8, -.8]) {
        const w = P.yaw + a, x = Math.floor(P.x - sen(w) * r) + .5, z = Math.floor(P.z - cos(w) * r) + .5, y = chao(x, z, P.y, 6);
        if (y !== null && !G.world.hit(x, y + .02, z, .3, 1.7) && andavel({ x: P.x, y: P.y, z: P.z }, x, z, undefined, true) !== null) { p = [x, y, z]; break; }
      }
      if (p) break;
    }
    if (!p) for (const r of [2.6, 4.5, 1.5, 7, 10]) {
      for (let i = 0; i < 8 && !p; i++) {
        const w = P.yaw + 2.4 + i * .785, x = Math.floor(P.x - sen(w) * r) + .5, z = Math.floor(P.z - cos(w) * r) + .5, y = chao(x, z, P.y, 16);
        if (y !== null && !G.world.hit(x, y + .02, z, .3, 1.7)) p = [x, y, z];
      }
      if (p) break;
    }
    p = p || [P.x, P.y + .1, P.z]; const c = FICHA[e.comp] ? FICHA[e.comp].rgb : [.5, .9, 1];
    if (!quieto) { Fx.solta('portal', e.x, e.y + .9, e.z, { cor: c, n: .7 }); }
    e.x = p[0]; e.y = p[1]; e.z = p[2]; e.vx = e.vy = e.vz = 0; e.lift = 0; e.cam = e.pega = e.trilho = null; e.preso = 0; e.surge = G.t;
    e.yaw = Math.atan2(-(P.x - e.x), -(P.z - e.z)); e.canto = null;
    if (!quieto) {
      Fx.solta('portal', e.x, e.y + .9, e.z, { cor: c }); Fx.circulo(e.x, e.y + .05, e.z, { tipo: 'invoca', raio: 1.1, cor: c, dur: .8 });
      Fx.luz(e.x, e.y + 1, e.z, 6, c.map(v => v * 1.6), .5);
    }
  }

  // ============================== formação ==============================
  // Empurra para o lado quem está na frente da mira do jogador, para não tapar a vista nem o caminho
  function abreAlas(e) {
    const P = G.player, s = sen(P.yaw), c = cos(P.yaw), dx = e.x - P.x, dz = e.z - P.z, frente = -s * dx - c * dz, lado = c * dx - s * dz;
    // atrás: o ombro por onde a câmera olha
    const tras = G.cam3 === 1 && frente < -.2 && frente > -(G.camD || 4.6) * (G.camZ || 1) - .8, u = tras ? lado - .5 : lado;
    if (!tras && (frente < .2 || frente > 7) || abs(u) > 1.15) return null;
    const k = (1.25 - abs(u)) * 3.2 * (frente < 4 ? 1 : .6), j = u < 0 || (u === 0 && e.id % 2) ? -1 : 1; return [c * j * k, -s * j * k];
  }
  // Lugares em cunha [lado, atrás]: ninguém fica entre a câmera e o jogador
  const CUNHA = [[2.05, 1.15], [-2.15, 1.35], [-3.6, .1]], CANTOS = [-1.25, 1.3, .72, -.68, 1.75, -1.8, 2.3, -2.3];
  function destino(e, i) {
    const P = G.player; if (ordem === 'espera' && e.posto) return { ...e.posto, folga: .5 };
    if (ordem === 'solto') {
      if (!e.canto || G.t > e.cantoT || hip(P.x - e.canto.x, P.z - e.canto.z) > 16) {
        e.cantoT = G.t + rnd(6, 14); const a = rnd(0, 6.28), r = rnd(4, 11), x = P.x + cos(a) * r, z = P.z + sen(a) * r, y = chao(x, z, P.y, 5);
        e.canto = y === null || chao.agua ? e.canto || { x: P.x + 3, y: P.y, z: P.z } : { x, y, z };
      }
      return { ...e.canto, folga: .5, passeia: 1 };
    }
    if (tParado > .9) {
      // parado bem na frente da câmera: depois de um instante, sai de fininho
      const cx = e.x - G.cam0[0], cy = e.y + 1.1 - G.cam0[1], cz = e.z - G.cam0[2], cd = hip(cx, cy, cz), D = G.camDir;
      e.tapando = G.cam3 && cd < 2.9 && (cx * D[0] + cy * D[1] + cz * D[2]) / cd > .55 ? (e.tapando || 0) + .016 : 0;
      if (e.tapando > 1.1) { e.canto = null; e.tapando = 0; fimMania(e); }
      if (!e.canto || e.nCanto !== nParado) {
        e.nCanto = nParado; e.canto = null; const usados = campo.filter(c => c !== e && c.canto && c.nCanto === nParado).map(c => c.canto);
        for (let t = 0; t < CANTOS.length && !e.canto; t++) {
          const a = P.yaw + CANTOS[(t + i) % CANTOS.length] + rnd(-.2, .2), r = rnd(2.3, 3.5), x = P.x - sen(a) * r, z = P.z - cos(a) * r,
            y = andavel({ x: P.x, y: P.y, z: P.z }, x, z);
          if (
            y !== null && abs(y - P.y) < .7 + t * .1 && hip(x - G.cam0[0], z - G.cam0[2]) > 2.9 && !usados.some(u => hip(u.x - x, u.z - z) < 1.5)
          ) e.canto = { x, y, z };
        } if (!e.canto) e.canto = { x: e.x, y: e.y, z: e.z, aqui: 1 }; }
      return { ...e.canto, folga: .4, calma: 1 };
    }
    e.canto = null;
    const [l, a] = CUNHA[i % 3], n = Math.sin(G.t * .37 + i * 2.1) * .4, c = cos(rumo), s = sen(rumo), pv = .22, L = l + n,
      A = a + Math.cos(G.t * .29 + i) * .4;
    return { x: P.x + c * L + s * A + P.vx * pv, y: P.y, z: P.z - s * L + c * A + P.vz * pv, folga: .35 };
  }
  /* Quem enrosca refaz os passos do jogador, um por um: ele passou por ali, então dá. Sem colisão, para nunca travar.
     Volta ao normal quando sobra espaço e já dá para seguir em linha reta */
  function entraNoTrilho(e) {
    let b = -1, bd = 16;
    trilha.forEach((p, i) => { const d = (p[0] - e.x) ** 2 + (p[2] - e.z) ** 2 + (p[1] - e.y) ** 2 * 1.5; if (d <= bd) { bd = d; b = i; } });
    if (b < 0) return false; e.trilho = { i: b + baseTr, t: 0, v: .3 }; e.preso = e.perdido = 0; e.cam = e.pega = null; return true;
  }
  function noTrilho(e, dt) {
    const P = G.player, T = e.trilho; T.t += dt; if (ordem !== 'segue' || T.i < baseTr) { e.trilho = null; return false; }
    const vP = P.spd || 0, dP = hip(P.x - e.x, P.z - e.z);
    let anda = Math.min(9, Math.max(5, vP * 1.25 + 1)) * dt * Math.min(1, T.t * 3 + .3), y0 = e.y, x0 = e.x, z0 = e.z;
    if (dP < 2 && abs(P.y - e.y) < 1.2) anda = 0;
    while (anda > 0) {
      const p = trilha[T.i - baseTr]; if (!p) break; const x = p[0] - e.x, y = p[1] - e.y, z = p[2] - e.z, d = hip(x, y, z);
      if (d <= anda) { anda -= d; e.x = p[0]; e.y = p[1]; e.z = p[2]; T.i++; continue; }
      e.x += x / d * anda; e.y += y / d * anda; e.z += z / d * anda; anda = 0;
    }
    if (dt > 0) { e.vx = (e.x - x0) / dt; e.vz = (e.z - z0) / dt; } e.vy = 0; e.was = e.ground = true;
    e.lift = ((e.lift || 0) + (e.y - y0)) * Math.exp(-dt * 13);
    if (hip(e.vx, e.vz) > .5) e.yaw += angDif(Math.atan2(-e.vx, -e.vz), e.yaw) * (1 - Math.exp(-dt * 9));
    if ((T.v -= dt) < 0) {
      T.v = .25; const n = trilha.length - 1, q = trilha[Math.min(n, T.i - baseTr + 5)];
      if (T.t > .6 && !G.world.hit(e.x, e.y + .03, e.z, e.w, e.h) && (!q || passa(e, q))) { e.trilho = null; e.preso = 0; }
    }
    return true;
  }
  // O jogador saiu do descanso andando na direção de alguém: essa pessoa percebe e fica
  function esperaVisita(e) {
    const P = G.player; if (ordem !== 'segue' || emLuta() || !e.canto && !(e.visita > G.t) || (P.spd || 0) > 5.4) return false;
    const x = e.x - P.x, z = e.z - P.z, d = hip(x, z);
    if (d > 5.5 || d < .5 || abs(angDif(Math.atan2(-x, -z), P.yaw)) > .42) return false; if (tParado > .9) return false; if (e.canto) e.visita = G.t + 3;
    return true;
  }
  function segue(e, i, dt) {
    if (e.trilho && noTrilho(e, dt)) return;
    if (esperaVisita(e)) { fimMania(e); e.olhaPara = null; return corpo(e, dt, 0, 0, Math.atan2(e.x - G.player.x, e.z - G.player.z)); }
    const P = G.player, g = destino(e, i), dP = hip(P.x - e.x, P.z - e.z), r = rota(e, g, dt, { trilha: ordem === 'segue' }); let vx = 0, vz = 0, yaw;
    const vP = P.spd || 0;
    if (r) {
      const chega = e.reto ? r.d < g.folga : dP < 2.4 && abs(P.y - e.y) < 1.6;
      let v = chega ? 0 : g.passeia ? 2 : g.calma ? (r.d > 5 ? 6.4 : r.d > 2 ? 3.4 : 1.9) : Math.min(vP + r.d * 1.7, Math.max(9, vP * 1.4 + 1));
      if (!e.reto && ordem === 'segue') v = Math.max(5.2, Math.min(11, vP * 1.2 + 1.5)); vx = r.x * v; vz = r.z * v;
      if (chega && !g.calma && vP > .5) { vx = P.vx; vz = P.vz; }
    }
    // abre espaço: de quem está perto e do jogador
    for (const c of campo) if (c !== e) {
      const x = e.x - c.x, z = e.z - c.z, d = hip(x, z); if (d < 1.15 && d > .01) { const q = (1.15 - d) * 3.4; vx += x / d * q; vz += z / d * q; }
    }
    if (dP < 1.1 && !g.aqui) {
      const x = e.x - P.x || .01, z = e.z - P.z, d = hip(x, z) || .1, q = (1.1 - d) * 5.5; vx += x / d * q; vz += z / d * q;
      if (e.nCanto === nParado && tParado > .9) e.canto = null;
    }
    const al = tParado > .9 && !emLuta() ? null : abreAlas(e); if (al) { vx += al[0]; vz += al[1]; }
    // preso: conta o tempo sem sair do lugar quando queria andar
    if (hip(vx, vz) > 1 && hip(e.x - (e.px ?? 1e9), e.z - (e.pz ?? 0)) < .35 * dt * hip(vx, vz)) e.preso = (e.preso || 0) + dt;
    else e.preso = Math.max(0, (e.preso || 0) - dt * .7); e.px = e.x; e.pz = e.z;
    e.perdido = r || dP < 6 ? 0 : (e.perdido || 0) + dt; 
    if (ordem === 'segue' && dP > 2.4 && (e.preso > .9 || e.perdido > .9) && entraNoTrilho(e)) return;
    if (ordem !== 'espera' && dP > 5 && (e.preso > 2.6 || e.perdido > 2.6)) return aparece(e);
    if (hip(vx, vz) < .5) {
      const q = olhado(e); if (q && !e.ato) { const y = Math.atan2(-(q.x - e.x), -(q.z - e.z)); if (abs(angDif(y, e.yaw)) > (e.mania ? 9 : .9)) yaw = y; }
      vx *= .2; vz *= .2;
    }
    corpo(e, dt, vx, vz, yaw); if (tParado > 5 && ordem !== 'solto' && e.was && !e.swim && r && r.d < 1.2) manias(e, dt); else if (e.mania) fimMania(e);
  }
  // Para quem ou o que olhar quando não há nada para fazer
  function olhado(e) {
    if (e.olhaPara && !e.olhaPara.fora) return e.olhaPara; if (e.olhaAte > G.t) return e.olhaPt;
    if (Math.random() < .004) {
      e.olhaAte = G.t + rnd(2, 5); const a = rnd(0, 6.28); e.olhaPt = { x: e.x + cos(a) * 9, y: e.y + rnd(0, 4), z: e.z + sen(a) * 9 };
    }
    return G.player;
  }

  // ============================== manias: o que cada um faz quando o grupo descansa ==============================
  const SENTADO = (p, a, t) => {
    p.r('coxaD', 1.5, -.62, .3).r('canelaD', -2.05, 0, 0).r('coxaE', 1.42, .62, -.3).r('canelaE', -2.15, 0, 0).r('peD', -.5, 0, 0).r('peE', -.5, 0, 0);
  };
  const MANIAS = {
    lyra: [
      {
        n: 'treina', seg: 5.5, ini: e => { e.passoM = 0; }, faz(e, dt) {
          if (!e.ato && e.mania.t > e.passoM * .85 + .3 && e.passoM < 5) {
            const k = e.passoM++;
            if (k === 4 && Math.random() < .5) {
              age(e, 'dor', .7, null); if (Math.random() < .5) fala(e, sorteia(['Foi de propósito.', 'Ninguém viu isso.', 'O chão se mexeu!']));
            } else age(e, 'golpe' + (k % 3 + 1), .62, () => corta(e, k));
          }
        }
      },
      { n: 'senta', seg: 14, senta: 1 }, { n: 'acena', seg: 2, ini: e => age(e, 'acena', 1.8, null) }],
    kaede: [
      { n: 'come', seg: 7, senta: 1, maos: { D: 'onigiri' }, faz(e) { if (!e.ato && Math.random() < .02) age(e, 'pensa', 1.4, null); } },
      { n: 'senta', seg: 12, senta: 1 },
      {
        n: 'vigia', seg: 5, ini: e => { const a = rnd(0, 6.28); e.olhaPt = { x: e.x + cos(a) * 20, y: e.y + 3, z: e.z + sen(a) * 20 }; e.olhaAte = G.t + 5; }
      }
    ],
    tobias: [
      {
        n: 'conserta', seg: 6, maos: { D: 'picareta_ferro' }, ini: e => {
          if (robo && hip(robo.x - e.x, robo.z - e.z) < 4) { e.olhaPara = robo; robo.quieto = G.t + 6; }
        }, faz(e) {
          if (!e.ato) age(
            e, 'martela', .7,
            () => {
              const x = e.x - sen(e.yaw) * .8, z = e.z - cos(e.yaw) * .8; Fx.solta('faisca', x, e.y + .5, z, { n: .7 });
              if (Math.random() < .3) Fx.solta('vapor', x, e.y + .5, z, { n: .4, esc: .5 });
            }
          );
        }
      },
      { n: 'senta', seg: 10, senta: 1 }, { n: 'pensa', seg: 3, ini: e => age(e, 'pensa', 2.8, null) }],
    nyx: [
      { n: 'senta', seg: 15, senta: 1 }, { n: 'cochila', seg: 20, deita: 1, minimo: 22 },
      {
        n: 'sombra', seg: 4,
        ini: e => age(
          e, 'conjura', 2.6,
          () => { for (let i = 0; i < 3; i++) depois(i * .3, () => Fx.solta('sombra', e.x + rnd(-1, 1), e.y + .4, e.z + rnd(-1, 1), { n: .3, esc: .6 })); }
        )
      }
    ],
    soren: [
      { n: 'ervas', seg: 5, ini: e => age(e, 'pega', 1.6, () => Fx.solta('folha', e.x - sen(e.yaw) * .6, e.y + .4, e.z - cos(e.yaw) * .6, { n: .4 })) },
      { n: 'senta', seg: 16, senta: 1 }, { n: 'reza', seg: 4, ini: e => age(e, 'conjura', 3, () => Fx.solta('neve', e.x, e.y + 1.8, e.z, { n: .8 })) }
    ],
  };
  function manias(e, dt) {
    if (e.ato && !e.mania) return; const m = e.mania;
    if (m) { m.t += dt; if (m.d.faz) m.d.faz(e, dt); e.baixaAlvo = m.d.senta ? .33 : 0; if (m.t > m.d.seg) fimMania(e); return; }
    e.tMania = (e.tMania ?? rnd(1, 7)) - dt; if (e.tMania > 0 || fila) return;
    const L = MANIAS[e.comp].filter(q => (!q.minimo || tParado > q.minimo) && q.n !== e.ultMania && (!q.deita || !(G.world.em(e.x, e.y - .3, e.z) <= 0)));
    const d = sorteia(L); if (!d) return;
    e.mania = { d, t: 0 }; e.ultMania = d.n; if (d.maos) e.maosM = d.maos; if (d.ini) d.ini(e);
  }
  function fimMania(e) {
    if (!e.mania) return; e.mania = null; e.maosM = null; e.tMania = rnd(3, 11); e.baixaAlvo = 0; if (e.olhaPara === robo) e.olhaPara = null;
  }

  // ============================== luta ==============================
  const viva = q => q && !q.morto && !q.fora && (q.time === 'monstro' || q.time === 'chefe');
  function verAmeacas() {
    const P = G.player, L = []; for (const q of G.ents.list) {
      if (!viva(q) || q.est === 'dorme' || q.def.intocavel || q.oculto) continue; const d = hip(q.x - P.x, q.z - P.z);
      if (d > 30 || abs(q.y - P.y) > 22) continue;
      const perto = campo.some(e => !(e.caido > 0) && hip(q.x - e.x, q.z - e.z) < 4), al = q.alvo;
      if (
        (al && (al === P || al.time === 'aliado' || al.time === 'reino')) || q.bravo > 0 || d < 7 || perto || (ordem === 'ataca' && d < 22) ||
          q.time === 'chefe' && G.chefe
      ) L.push(q);
    }
    ameacas = L; if (L.some(q => hip(q.x - P.x, q.z - P.z) < 22)) tLuta = 3;
  }
  const vizinhos = (q, r) => ameacas.filter(o => viva(o) && hip(o.x - q.x, o.z - q.z) < r + (o.w || .4));
  const marcado = q => q._marca > G.t || (typeof RPG !== 'undefined' && RPG.tem && RPG.tem(q, 'marca'));
  function escolheAlvo(e, base, raio) {
    const P = G.player, tr = typeof Combate !== 'undefined' && Combate.trava; let b = null, bv = -1e9; for (const q of ameacas) {
      if (!viva(q)) continue; const d = hip(q.x - e.x, q.z - e.z), db = hip(q.x - base.x, q.z - base.z); if (db > raio) continue; let v = -d;
      if (q === e.alvo) v += 3; if (q === tr) v += ordem === 'ataca' ? 30 : 5; if (q === ultimoDoJogador && G.t - tUltimo < 6) v += ordem === 'ataca' ? 14 : 4;
      switch (e.comp) {
        case 'lyra': v += q.alvo === P ? 7 : q.alvo && q.alvo !== e ? 5 : 0; if (q.voa && q.y - e.y > 3) v -= 20; break;
        case 'kaede': v += marcado(q) ? 8 : 0; v += q.voa ? 5 : 0; v -= q.hp / Math.max(1, q.hpMax) * 4; break;
        case 'nyx': v += Math.min(12, q.hpMax / 60) + vizinhos(q, 4).length * 1.5; break;
        case 'tobias': v += vizinhos(q, 4).length * 1.2; break;
        default: v += q.alvo === P ? 3 : 0;
      }
      if (v > bv) { bv = v; b = q; } } return b;
  }
  let ultimoDoJogador = null, tUltimo = -99;
  // Uma ação do corpo: `faz` acontece em imp (0..1) da duração. o.mov(a) → [vx, vz] move o corpo; o.anda deixa andar durante
  function age(e, acao, dur, faz, o = {}) { e.ato = { acao, t: 0, dur, imp: o.imp ?? .4, faz, ...o }; return true; }
  const pode = (e, k) => !((e.rc || (e.rc = {}))[k] > 0), gasta = (e, k, s) => { e.rc[k] = s; };
  // Estados (atordoado, lento, marca...). Sem o módulo de RPG, os mais importantes são tratados aqui
  function estado(q, k, s, f = 1) {
    if (typeof RPG !== 'undefined' && RPG.efeito) { RPG.efeito(q, k, s, f); if (k === 'marca') q._marca = G.t + s; return; }
    if (k === 'atordoado') q._preso = G.t + s * (q.time === 'chefe' ? .3 : 1); else if (k === 'marca') q._marca = G.t + s;
    else if (k === 'lento') q._lento = G.t + s;
  }
  function fere(e, q, m, o = {}) {
    if (!viva(q)) return 0; const dx = q.x - e.x, dz = q.z - e.z, l = hip(dx, dz) || 1, k = o.emp ?? 2.5;
    return G.ents.fere(
      q,
      {
        dano: poder(e) * m * (q._marca > G.t && typeof RPG === 'undefined' ? 1.25 : 1), elem: o.elem ?? FICHA[e.comp].elem, de: e, kx: dx / l * k,
        kz: dz / l * k, ky: o.ky || 0, tipo: o.tipo || 'corpo', comp: e.comp
      }
    );
  }
  function area(e, x, y, z, r, m, o) {
    let n = 0;
    for (const q of G.ents.list) if (viva(q) && abs(q.y + q.h / 2 - y) < r + q.h && hip(q.x - x, q.z - z) < r + (q.w || .4)) { fere(e, q, m, o); n++; }
    return n;
  }
  const corta = (e, k = 0, o = {}) => Fx.corte(
    e.x, e.y + 1.05, e.z,
    { yaw: e.yaw, giro: [.35, -.4, .05][k % 3], sentido: k % 2 ? -1 : 1, raio: 2.1, arco: 2.7, larg: .7, elem: FICHA[e.comp].elem, ...o }
  );
  const boca = (e, h = 1.3, a = .55) => [e.x - sen(e.yaw) * a, e.y + h * ((e.visual.altura || 1.7) / 1.7), e.z - cos(e.yaw) * a];
  // Projétil com mira adiantada. Usa o sistema de projéteis do combate quando existe
  function atira(e, q, o) {
    const p = o.de || boca(e), v = o.vel || 26, dx = q.x - p[0], dz = q.z - p[2], t = Math.min(1.2, hip(dx, dz) / v), X = dx + (q.vx || 0) * t * .8,
      Z = dz + (q.vz || 0) * t * .8, Y = q.y + q.h * .55 - p[1] + (o.grav || 0) * t * t / 2, l = hip(X, Y, Z) || 1, a = o.leque || 0, c = cos(a), s = sen(a),
      d = [(X * c + Z * s) / l, Y / l, (Z * c - X * s) / l];
    const el = o.elem ?? (o.ap === 'bala' ? 'fisico' : FICHA[e.comp || 'tobias'].elem), dano = poder(e) * o.m, ac = o.ac;
    if (typeof Combate !== 'undefined' && Combate.projetil) {
      Combate.projetil({
        de: e, x: p[0], y: p[1], z: p[2], dir: d, vel: v, grav: o.grav || 0, raio: o.raio || .28, dano, elem: el, vida: 2.2, area: o.area || 0,
        aparencia: o.ap || 'orbe', aoAcertar: ac
      });
      return;
    }
    tiros.push({
      e, x: p[0], y: p[1], z: p[2], vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, g: o.grav || 0, t: 2.2, dano, el, area: o.area || 0, ap: o.ap || 'orbe', ac,
      r: o.raio || .28
    });
  }
  function andaTiros(dt) {
    for (let i = tiros.length - 1; i >= 0; i--) {
      const p = tiros[i], n = Math.max(1, Math.ceil(hip(p.vx, p.vy, p.vz) * dt / .5)), d = dt / n; let fim = (p.t -= dt) <= 0, alvo = null; p.vy -= p.g * dt;
      for (let k = 0; k < n && !fim; k++) {
        p.x += p.vx * d; p.y += p.vy * d; p.z += p.vz * d; const b = G.world.em(p.x, p.y, p.z); if (b !== 0 && (b < 0 || SOLID[b])) { fim = true; break; }
        for (const q of G.ents.list) if (
          viva(q) && !q.def.intocavel && abs(q.x - p.x) < q.w + p.r && abs(q.z - p.z) < q.w + p.r && p.y > q.y - p.r && p.y < q.y + q.h + p.r
        ) { alvo = q; fim = true; break; }
      }
      const v = hip(p.vx, p.vy, p.vz) || 1, L = p.ap === 'flecha' ? .9 : p.ap === 'bala' ? .5 : .4, c = Fx.elem && Fx.elem[p.el] || [1, .9, .7];
      Fx.rastro(p, [p.x, p.y - .03, p.z], [p.x - p.vx / v * L, p.y - p.vy / v * L + .03, p.z - p.vz / v * L], { cor: c, dur: .14 });
      if (p.ap === 'orbe' || p.ap === 'lanca_gelo') Fx.parte(
        { x: p.x, y: p.y, z: p.z, vida: .22, tam: .5, tam2: .1, cor: c, cel: 'brilho', soma: 1, nucleo: 1 }
      );
      if (!fim) continue; tiros.splice(i, 1);
      Fx.solta(
        p.el === 'fogo' ? 'faisca' : p.el === 'gelo' ? 'gelo' : p.el === 'sombra' ? 'sombra' : 'impacto', p.x, p.y, p.z, { n: .6, elem: p.el, esc: .7 }
      );
      if (p.area) {
        for (const q of G.ents.list) if (
          viva(q) && hip(q.x - p.x, q.z - p.z) < p.area + q.w && abs(q.y - p.y) < p.area + 1
        ) G.ents.fere(q, { dano: p.dano, elem: p.el, de: p.e, tipo: 'area' });
        Fx.solta('explosao', p.x, p.y, p.z, { esc: .6 }); if (p.ac && alvo) p.ac(alvo);
      } else if (alvo) { G.ents.fere(alvo, { dano: p.dano, elem: p.el, de: p.e, kx: p.vx / v * 2, kz: p.vz / v * 2, tipo: 'projetil' }); if (p.ac) p.ac(alvo); }
    }
  }
  // Feitiço do módulo de magia. Devolve false se ele não existe, e aí o companheiro usa o golpe próprio
  function feitico(e, k, alvo, m = 1) {
    const d = Reg.magia[k]; if (!d || typeof Magia === 'undefined' || !Magia.lanca || e.conjurando) return false; const t = (d.tempo || .4) + .55;
    return age(
      e, d.pose === 'vitoria' ? 'vitoria' : 'conjura', t,
      () => { if (!alvo || alvo === e || viva(alvo) || alvo === G.player) Magia.lanca(e, k, alvo, clamp(poder(e) / 9, .3, 6) * m); }, { imp: .01 }
    );
  }
  const orbe = (e, q, o) => {
    if (!viva(q)) return; if (typeof Magia === 'undefined' || !Magia.orbe) return atira(e, q, o);
    const p = boca(e, 1.35, .6), d = X34.un([q.x - p[0], q.y + q.h * .55 - p[1], q.z - p[2]]);
    Magia.orbe({
      de: e, x: p[0], y: p[1], z: p[2], dir: d, vel: o.vel, elem: o.elem || FICHA[e.comp].elem, dano: poder(e) * o.m, raio: .4, guia: 3, alvo: q, vida: 2.4,
      estilo: o.ap === 'lanca_gelo' ? 'lanca' : 'orbe', aoAcertar: o.ac
    });
  };
  const grita = (e, ctx, p) => { if (Math.random() < p && G.t - ultFala > 5 && !fila) { const t = linha(e.comp, ctx); if (t) fala(e, t, { seg: 2.2 }); } };

  // Papéis: cada função decide a próxima ação contra q, a uma distância d
  const PAPEL = {
    lyra(e, q, d) {
      if (q.est === 'ataque' && (q.gk || 0) < .45 && d < 3.8 && pode(e, 'bloqueio')) {
        gasta(e, 'bloqueio', 3.4); e.bloq = 1; return age(e, 'bloqueia', 1, null);
      }
      const outros = ameacas.filter(o => viva(o) && o.alvo !== e && o._prov?.e !== e && hip(o.x - e.x, o.z - e.z) < 11);
      if (outros.length && pode(e, 'provoca')) {
        gasta(e, 'provoca', 13); grita(e, '*provoca', .8);
        if (ameacas.length > 2 && pode(e, 'brado')) {
          gasta(e, 'brado', 28); for (const o of outros) { o._prov = { e, t: G.t + 7 }; o.alvo = e; } if (feitico(e, 'grito_guerra', e, .6)) return true;
        }
        return age(
          e, 'vitoria', .95, () => {
        for (const o of outros) { o._prov = { e, t: G.t + 6 }; o.alvo = e; Fx.solta('faisca', o.x, o.y + o.h + .3, o.z, { cor: [1, .5, .25], n: .6 }); }
        Fx.onda(e.x, e.y + .15, e.z, { raio: 10, cor: [1, .8, .35], dur: .6 }); Fx.solta('luz', e.x, e.y + 1.4, e.z, { n: .7 });
      }); }
      if (d > 3.2 && d < 9 && pode(e, 'investida') && e.reto !== false) {
        gasta(e, 'investida', 8); return age(
          e, 'estocada', .62, () => {
            area(e, e.x - sen(e.yaw), e.y + 1, e.z - cos(e.yaw), 2.1, 1.5, { emp: 7, ky: 3, elem: 'luz' });
            for (const o of vizinhos(e, 2.8)) estado(o, 'atordoado', 1.3);
            Fx.onda(e.x - sen(e.yaw), e.y + .8, e.z - cos(e.yaw), { raio: 2.6, cor: [1, .85, .45], dur: .35, normal: [sen(e.yaw), .15, cos(e.yaw)] });
            G.treme && hip(e.x - G.player.x, e.z - G.player.z) < 8 && G.treme(.18);
          },
        {
          imp: .55, mov: a => {
            const f = a.t / a.dur, l = hip(q.x - e.x, q.z - e.z), v = f < .6 && l > 1.5 ? 15 : 0; return [-sen(e.yaw) * v, -cos(e.yaw) * v];
          }
        }
      ); }
      if (d < 2.3 && pode(e, 'golpe')) {
        gasta(e, 'golpe', .72); const k = e.combo = ((e.combo || 0) + 1) % 3; grita(e, '*luta', .05);
        return age(
          e, 'golpe' + (k + 1), .58,
          () => {
            corta(e, k);
            for (const o of vizinhos(e, 2.6)) if (abs(angDif(Math.atan2(-(o.x - e.x), -(o.z - e.z)), e.yaw)) < 1.3)
              fere(e, o, k === 2 ? 1.35 : .9, { emp: k === 2 ? 5 : 2 });
          }
        );
      }
    },
    kaede(e, q, d) {
      if (d < 3 && pode(e, 'recua')) {
        gasta(e, 'recua', 3.6);
        return age(
          e, 'esquiva', .5, () => { Fx.solta('vento', e.x, e.y + .7, e.z, { n: .6 }); fere(e, q, .5, { emp: 6 }); corta(e, 1, { raio: 1.7 }); },
          { imp: .1, mov: a => { const v = a.t < .32 ? 10.5 : 1; return [sen(e.yaw) * v, cos(e.yaw) * v]; } }
        );
      }
      if (!marcado(q) && pode(e, 'marca')) {
        gasta(e, 'marca', 10); grita(e, '*marca', .45);
        return age(
          e, 'arco', .85,
          () => atira(
            e, q,
            {
              m: .7, vel: 38, ap: 'flecha',
              ac: o => {
                if (!o) return; estado(o, 'marca', 9, .25); Fx.solta('petala', o.x, o.y + o.h, o.z, { n: .7 });
                Fx.onda(o.x, o.y + o.h * .6, o.z, { raio: 1.6, cor: [1, .35, .5], dur: .4 });
              }
            }
          ),
          { imp: .42, anda: 1 }
        );
      }
      if (vizinhos(q, 4.2).length > 2 && pode(e, 'chuva')) {
        gasta(e, 'chuva', 15); if (feitico(e, 'chuva_flechas', q, .8)) return true;
        return age(e, 'arco', 1.1, () => chuvaFlechas(e, q.x, q.y, q.z, 4.4, 16, .55), { imp: .45 });
      }
      if (d < 26 && pode(e, 'tiro')) {
        gasta(e, 'tiro', rnd(1.05, 1.35)); grita(e, '*luta', .06);
        return age(e, 'arco', .78, () => { if (viva(q)) atira(e, q, { m: 1.05, vel: 40, ap: 'flecha', grav: 3 }); }, { imp: .42, anda: 1 });
      }
    },
    tobias(e, q, d) {
      if (pode(e, 'torreta') && (ameacas.length > 1 || q.time === 'chefe')) {
        gasta(e, 'torreta', 24); grita(e, '*torreta', .8); return age(e, 'martela', .9, () => montaTorreta(e, q));
      }
      if (vizinhos(q, 3.4).length > 1 && pode(e, 'granada')) {
        gasta(e, 'granada', 10); if (feitico(e, 'bomba_eter', q, .7)) return true;
        return age(e, 'conjura', .8, () => viva(q) && atira(e, q, { m: 1.5, vel: 15, grav: 14, ap: 'orbe', area: 3, elem: 'fogo' }));
      }
      if (d < 24 && pode(e, 'tiro')) {
        gasta(e, 'tiro', rnd(1.5, 1.9)); grita(e, '*luta', .06);
        for (let i = 1; i < 3; i++) depois(
          .3 + i * .16,
          () => {
            if (viva(q) && e.ato) {
              atira(e, q, { m: .42, vel: 46, ap: 'bala', leque: rnd(-.04, .04) }); Fx.solta('vapor', ...boca(e, 1.25, .8), { n: .35, esc: .4 });
            }
          }
        );
        return age(
          e, 'golpe1', .9, () => { if (viva(q)) atira(e, q, { m: .42, vel: 46, ap: 'bala' }); Fx.solta('faisca', ...boca(e, 1.25, .9), { n: .4 }); },
          { imp: .33, anda: 1 }
        );
      }
    },
    nyx(e, q, d) {
      if (d < 3 && pode(e, 'some')) {
        gasta(e, 'some', 6);
        return age(
          e, 'esquiva', .5,
          () => {
            Fx.solta('sombra', e.x, e.y + .9, e.z, { n: 1.2 });
            for (const a of [rnd(2, 4.2), PI, 2.2, -2.2, 1.2]) {
              const w = Math.atan2(-(q.x - e.x), -(q.z - e.z)) + a, x = e.x - sen(w) * 6, z = e.z - cos(w) * 6, y = andavel(e, x, z);
              if (y !== null) { e.x = x; e.y = y; e.z = z; e.vx = e.vz = 0; break; }
            }
            Fx.solta('sombra', e.x, e.y + .9, e.z, { n: 1 });
          },
          { imp: .3 }
        );
      }
      if (pode(e, 'laco')) {
        gasta(e, 'laco', 11); grita(e, '*laco', .5); return age(
          e, 'conjura', .95, () => {
            const x = q.x, z = q.z, y = chaoBaixo(q); Fx.circulo(x, y + .06, z, { tipo: 'arcano', raio: 4, cor: [.62, .3, 1], dur: 2.8 });
        for (const o of G.ents.list) if (viva(o) && hip(o.x - x, o.z - z) < 4 + o.w) {
          fere(e, o, .6, { emp: 0 }); estado(o, 'atordoado', 1.6); estado(o, 'lento', 4, .5);
          for (let i = 0; i < 7; i++) {
            const a = i / 7 * 6.28;
            Fx.parte({
              x: o.x + cos(a) * .8, y: y + .1, z: o.z + sen(a) * .8, vx: -cos(a) * .3, vy: 1.7, vz: -sen(a) * .3, vida: 1.1, tam: .5, tam2: .1,
              cor: [.4, .12, .75], cel: 'alma', soma: .35, estica: .2
            });
          }
        }
      }); }
      if ((vizinhos(q, 5).length > 2 || q.time === 'chefe') && pode(e, 'eclipse')) {
        gasta(e, 'eclipse', 22); if (feitico(e, 'esfera_sombria', q)) return true; return age(e, 'invoca', 1.2, () => eclipse(e, q, 1.7, 5));
      }
      if (d < 24 && pode(e, 'tiro')) {
        gasta(e, 'tiro', rnd(1.15, 1.45)); grita(e, '*luta', .06);
        return age(e, 'golpe' + rndi(1, 2), .75, () => orbe(e, q, { m: 1.05, vel: 23, ap: 'orbe' }), { anda: 1 });
      }
    },
    soren(e, q, d) {
      if (vizinhos(q, 4).length > 2 && pode(e, 'prisao')) { gasta(e, 'prisao', 18); if (feitico(e, 'prisao_gelo', q, .7)) return true; }
      if (d < 26 && pode(e, 'tiro')) {
        gasta(e, 'tiro', rnd(1.7, 2.1)); grita(e, '*luta', .06);
        return age(e, 'golpe1', .85, () => orbe(e, q, { m: 1, vel: 25, ap: 'lanca_gelo', ac: o => o && estado(o, 'lento', 2, .35) }), { anda: 1 });
      }
    },
  };
  const chaoBaixo = q => chao(q.x, q.z, q.y + .2, 12) ?? q.y;
  function chuvaFlechas(e, x, y, z, r, n, m) {
    Fx.circulo(x, y + .06, z, { tipo: 'flor', raio: r, cor: [1, .45, .6], dur: 1.6 }); for (let i = 0; i < n; i++) depois(
      .25 + i * 1.1 / n, () => { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * r, X = x + cos(a) * d, Z = z + sen(a) * d;
      Fx.feixe(X + .6, y + 11, Z + .3, X, y + .1, Z, { cor: [1, .7, .8], larg: .09, dur: .16 }); Fx.solta('petala', X, y + .3, Z, { n: .22 });
    }); for (let i = 1; i < 5; i++) depois(.2 + i * .28, () => area(e, x, y + 1, z, r, m, { emp: .5, tipo: 'area' }));
  }
  function eclipse(e, q, m, r) {
    const x = q.x, z = q.z, y = chaoBaixo(q) + 1.4; Fx.circulo(x, y - 1.3, z, { tipo: 'arcano', raio: r, cor: [.6, .25, 1], dur: 1.6 });
    for (let i = 0; i < 26; i++) {
      const a = rnd(0, 6.28), d = rnd(r * .7, r * 1.2), v = d / .7;
      Fx.parte({
        x: x + cos(a) * d, y: y + rnd(-.8, 2), z: z + sen(a) * d, vx: -cos(a) * v, vy: rnd(-.5, .2), vz: -sen(a) * v, vida: .7, tam: .7, tam2: .15,
        cor: [.45, .15, .9], cel: 'alma', soma: .4, estica: .12
      });
    }
    for (const o of G.ents.list) if (viva(o) && o.time !== 'chefe' && hip(o.x - x, o.z - z) < r + 1) {
      o.vx += (x - o.x) * 2.2; o.vz += (z - o.z) * 2.2; estado(o, 'atordoado', 1);
    }
    depois(
      .7,
      () => {
        area(e, x, y, z, r, m, { emp: 3, ky: 4, tipo: 'area' }); Fx.solta('explosao', x, y, z, { cor: [.6, .3, 1], esc: 1.1 });
        Fx.onda(x, y, z, { raio: r * 1.2, cor: [.7, .4, 1], dur: .5 }); G.treme && G.treme(.2);
      }
    );
  }

  // Soren cuida dos outros, com ou sem luta. Devolve true se começou alguma coisa
  function cuida(e) {
    if (e.ato) return false;
    const P = G.player, L = [P, ...campo.filter(c => c !== e && !(c.caido > 0)), e], falta = q => 1 - q.hp / Math.max(1, q.hpMax),
      perto = q => hip(q.x - e.x, q.z - e.z) < 18;
    const caido = campo.find(c => c.caido > 0 && hip(c.x - e.x, c.z - e.z) < 3.4);
    if (caido && pode(e, 'ergue')) {
      gasta(e, 'ergue', 12); e.olhaPara = caido; return age(e, 'invoca', 1.7, () => { if (caido.caido > 0) levanta(caido, .5); }, { imp: .8 });
    }
    const doente = L.filter(q => !q.morto && perto(q)).sort((a, b) => falta(b) * (b === P ? 1.25 : 1) - falta(a) * (a === P ? 1.25 : 1))[0];
    if (doente && falta(doente) > (emLuta() ? .38 : .25) && pode(e, 'cura')) {
      gasta(e, 'cura', 6.5); grita(e, '*cura', .3);
      if (
        L.filter(q => perto(q) && falta(q) > .3).length > 1 && pode(e, 'flor') && hip(P.x - e.x, P.z - e.z) < 6.5
      ) { gasta(e, 'flor', 24); if (feitico(e, 'cura_luz', e, .7)) return true; }
      return age(
        e, 'conjura', .95, () => {
      const n = Math.round(16 + e.nivel * 4 + doente.hpMax * .1); if (doente === P) P.cura(n); else { doente.hp += n; Bus.emit('curou', doente, n); }
      const p = boca(e, 1.7, .4); Fx.feixe(...p, doente.x, doente.y + 1, doente.z, { cor: [.55, 1, .85], larg: .22, dur: .35 });
      Fx.circulo(doente.x, doente.y + .05, doente.z, { tipo: 'flor', raio: 1.3, cor: [.5, 1, .8], dur: 1 });
    }); }
    if (
      emLuta() && pode(e, 'barreira') && !P.morto && (falta(P) > .5 || ameacas.filter(q => q.alvo === P).length > 2 || G.chefe && Math.random() < .02)
    ) { gasta(e, 'barreira', 19); grita(e, '*barreira', .6); return age(e, 'invoca', 1.05, () => barreira(P, 7, e)); }
    return false;
  }
  // Bolha de gelo: com RPG vira o efeito 'escudo'; sem ele, reduz o dano por alguns segundos
  let bolha = null;
  function barreira(q, s, e) {
    bolha = { q, t: s, d: 0 }; if (typeof RPG !== 'undefined' && RPG.efeito) RPG.efeito(q, 'escudo', s, 20 + e.nivel * 6);
    else if (q === G.player) { bolha.d = 10; q.defesa += 10; } Fx.solta('gelo', q.x, q.y + 1, q.z, { n: .5, esc: .8 });
    Fx.onda(q.x, q.y + .1, q.z, { raio: 2.4, cor: [.6, .95, 1], dur: .5 });
    Fx.circulo(q.x, q.y + .05, q.z, { tipo: 'invoca', raio: 1.7, cor: [.55, .92, 1], dur: 1.4, segue: q });
  }

  /* Todo golpe forte é avisado no chão por Fx.circulo ('aviso' ou 'faixa'). O grupo lê os mesmos avisos que o jogador vê:
     cada um tem o seu tempo de reação, e às vezes não dá tempo. É assim que parecem gente */
  const zonas = [], REFLEXO = { lyra: .5, kaede: .22, tobias: .55, nyx: .26, soren: .6 };
  function ouveAvisos() {
    if (typeof Fx === 'undefined' || Fx._grupo) return; const antes = Fx.circulo; Fx._grupo = 1;
    Fx.circulo = (x, y, z, o = {}) => {
      if (G && campo.length && (o.tipo === 'aviso' || o.tipo === 'faixa')) {
        const c = Array.isArray(o.cor) ? o.cor : null, apara = !!c && c[1] > .7 && c[0] > .8 && c[2] < .5, yaw = o.yaw || 0;
        if (zonas.length > 24) zonas.shift();
        zonas.push({
          x, y, z, o, t0: G.t, fim: G.t + (o.dur || 1.6), r: o.raio || 2, faixa: o.tipo === 'faixa', arco: o.arco || 6.3, s: sen(yaw), c: cos(yaw), yaw,
          apara
        });
      }
      return antes(x, y, z, o);
    };
  }
  // Direção de saída [x, z] se (x, z) está dentro da zona, ou null
  function dentroDe(q, e) {
    if (abs(e.y - q.y) > 3) return null; const cx = q.o.segue ? q.o.segue.x : q.x, cz = q.o.segue ? q.o.segue.z : q.z, dx = e.x - cx, dz = e.z - cz;
    if (q.faixa) {
      const f = -q.s * dx - q.c * dz, l = q.c * dx - q.s * dz, m = (q.o.larg || 1.4) / 2 + .45;
      if (f < -.4 || f > (q.o.comp || 8) + .4 || abs(l) > m) return null;
      const j = l < 0 ? -1 : 1; return [q.c * j, -q.s * j];
    }
    const d = hip(dx, dz) || .01; if (d > q.r + .4) return null;
    if (q.arco < 6 && d > .9 && abs(angDif(Math.atan2(-dx, -dz), q.yaw)) > q.arco / 2 + .15) return null; return [dx / d, dz / d];
  }
  function desviaGolpe(e, dt) {
    for (let k = zonas.length - 1; k >= 0; k--) if (zonas[k].fim < G.t) zonas.splice(k, 1);
    if (!zonas.length || e.ato && (e.ato.mov || e.ato.acao === 'esquiva')) return null;
    for (const q of zonas) {
      if (G.t - q.t0 < REFLEXO[e.comp]) continue; const v = dentroDe(q, e); if (!v) continue; const falta = q.fim - G.t;
      if (e.comp === 'lyra' && (q.apara || falta < .3) && pode(e, 'bloqueio')) {
        gasta(e, 'bloqueio', 2.6); e.bloq = Math.max(.7, falta + .35); age(e, 'bloqueia', e.bloq, null); return [0, 0];
      }
      let [x, z] = v; if (!livrePara(e, x, z)) { const g = [[z, -x], [-z, x], [-x, -z]].find(([a, b]) => livrePara(e, a, b)); if (!g) continue; [x, z] = g; }
      if (falta < .75 && pode(e, 'rola') && e.was) {
        gasta(e, 'rola', 2.2); fimMania(e); e.yaw = Math.atan2(-x, -z); Fx.solta('poeira', e.x, e.y + .1, e.z, { n: .5 });
        age(e, 'esquiva', .46, null, { imp: .1, mov: a => { const w = a.t < .34 ? 9.5 : 2; return [x * w, z * w]; } }); return [x * 9, z * 9];
      }
      return [x * 6.2, z * 6.2];
    }
    return null;
  }
  const livrePara = (e, x, z) => andavel(e, e.x + x * 2.4, e.z + z * 2.4) !== null;

  function luta(e, i, dt) {
    const P = G.player, base = ordem === 'espera' && e.posto || P, raio = ordem === 'espera' ? 13 : ordem === 'ataca' ? 27 : 20;
    if (e.folga > 0) { e.folga -= dt; return false; }
    if ((e.tPensa = (e.tPensa || 0) - dt) <= 0) { e.tPensa = rnd(.2, .34); e.alvo = ameacas.length ? escolheAlvo(e, base, raio) : null; } const q = e.alvo;
    const foge = desviaGolpe(e, dt); if (foge && !(e.ato && e.ato.mov)) { corpo(e, dt, foge[0], foge[1]); return true; }
    if (e.comp === 'soren' && !e.ato && Math.random() < dt * 5) cuida(e);
    if (!viva(q)) { e.alvo = null; return !!(e.ato && !e.mania && emLuta()) && (corpo(e, dt, 0, 0), true); }
    if (e.mania) fimMania(e); if (ordem !== 'espera' && hip(P.x - e.x, P.z - e.z) > 25) { e.alvo = null; e.folga = 1.6; return false; }
    const dx = q.x - e.x, dz = q.z - e.z, L = hip(dx, dz) || .1, d = Math.max(0, L - (q.w || .4)), yaw = Math.atan2(-dx, -dz), [mi, ma] = FICHA[e.comp].dist;
    if ((e.tVe = (e.tVe || 0) - dt) <= 0 || e.veDe !== q) {
      e.tVe = .3; e.veDe = q; e.ve = G.world.livre(e.x, e.y + 1.35, e.z, q.x, q.y + (q.h || 1) * .6, q.z);
    }
    if (!e.ato && (e.ve || e.comp === 'lyra')) PAPEL[e.comp](e, q, d); const a = e.ato; let vx = 0, vz = 0;
    if (a && a.mov) [vx, vz] = a.mov(a); else if (!a || a.anda) {
      const lado = e.lado || (e.lado = Math.random() < .5 ? 1 : -1), lento = a ? .45 : 1;
      if (d > ma || !e.ve && d > 2) { const r = rota(e, q, dt), v = (d > ma + 5 ? 8 : 5.4) * lento; if (r) { vx = r.x * v; vz = r.z * v; } }
      else if (d < mi) {
        const x = e.x - dx / L * 1.2, z = e.z - dz / L * 1.2; if (andavel(e, x, z) !== null) { vx = -dx / L * 3.9 * lento; vz = -dz / L * 3.9 * lento; }
      }
      else if (e.comp !== 'lyra') {
        const x = e.x - dz / L * lado, z = e.z + dx / L * lado; if (Math.random() < dt * .4 || andavel(e, x, z) === null) e.lado = -lado;
        else { vx = -dz / L * lado * 1.5 * lento; vz = dx / L * lado * 1.5 * lento; }
      }
    }
    for (const c of campo) if (c !== e) {
      const x = e.x - c.x, z = e.z - c.z, s = hip(x, z); if (s < 1.2 && s > .01) { vx += x / s * (1.2 - s) * 4; vz += z / s * (1.2 - s) * 4; }
    }
    const al = !(a && a.mov) && !(e.comp === 'lyra' && d < 3) && abreAlas(e); if (al) { vx += al[0]; vz += al[1]; }
    corpo(e, dt, vx, vz, yaw); return true;
  }

  // ============================== cair e levantar ==============================
  function cai(e) {
    if (e.caido > 0) return; e.caido = 16; e.time = 'neutro'; e.ato = null; e.alvo = null; fimMania(e);
    if (robo && e.comp === 'tobias') robo.triste = G.t + 16; Fx.solta('poeira', e.x, e.y + .2, e.z, { n: .8 }); const t = linha(e.comp, '*caiu');
    if (t) fala(e, t, { seg: 3 }); Bus.emit('companheiro', e.comp, 'caiu');
    for (const q of G.ents.list) if (q.alvo === e) q.alvo = null;
    if (pip && G.t - ultPip > 6) depois(
      3.4,
      () => pip && e.caido > 0 && falaPip(
        `${FICHA[e.comp].nome} caiu! Chegue perto e aperte ${tc('E')} para ajudar, ou aguente firme que a teimosia faz o resto.`, 'triste'
      )
    );
  }
  function levanta(e, f, porMim) {
    e.caido = 0; e.time = 'aliado'; e.hp = Math.max(1, e.hpMax * f); e.invul = 2; e.idadeQueda = 0; Fx.solta('cura', e.x, e.y + .6, e.z, {});
    Fx.coluna(e.x, e.y, e.z, { raio: .7, alt: 5, cor: FICHA[e.comp].rgb, dur: .8 }); Bus.emit('companheiro', e.comp, 'levantou');
    const t = linha(e.comp, porMim ? '*obrigado' : '*levantou'); if (t) depois(.6, () => fala(e, t)); if (porMim) ganha(e.comp, 4);
  }

  // ============================== Parafuso e a torreta ==============================
  function montaTorreta(e, q) {
    const y = Math.atan2(-(q.x - e.x), -(q.z - e.z)); let x = e.x - sen(y) * 1.4, z = e.z - cos(y) * 1.4; const h = andavel(e, x, z) ?? e.y;
    for (const o of G.ents.list) if (o.tipo === 'torreta') o.vida = Math.min(o.vida, .1);
    const t = G.ents.cria('torreta', x, h, z, { yaw: y, dono: e, nivel: e.nivel, hpMax: Math.round(e.hpMax * .6), vida: 16, dano: e.dano });
    Fx.solta('vapor', x, h + .3, z, { n: 1.6 }); Fx.circulo(x, h + .05, z, { tipo: 'engenho', raio: 1.4, cor: [1, .7, .3], dur: 1.2 }); return t;
  }
  Reg.bicho.torreta = {
    nome: 'Torreta Gertrudes', modelo: 'torreta', w: .35, h: 1.1, hp: 80, dano: 6, vel: 0, def: 6, xp: 0, peso: 0, time: 'aliado', som: 'motor', saque: [],
      tMorte: .5, comp: { tipo: 'passivo' }, golpes: [],
    ia(e, dt) {
      e.vida -= dt; if (e.vida <= 0) { Fx.solta('vapor', e.x, e.y + .5, e.z, { n: 2 }); Fx.solta('faisca', e.x, e.y + .6, e.z, {}); e.fora = true; return; }
      e.vy -= 24 * dt; G.world.move(e, dt); e.coice = Math.max(0, (e.coice || 0) - dt * 6);
      if (!viva(e.alvo) || hip(e.alvo.x - e.x, e.alvo.z - e.z) > 20) {
        e.alvo = null; let b = 19; for (const q of ameacas) { const d = hip(q.x - e.x, q.z - e.z); if (viva(q) && d < b) { b = d; e.alvo = q; } }
      }
      const q = e.alvo; if (!q) return; G.ents.vira(e, q.x - e.x, q.z - e.z, dt, 7);
      e.mira = Math.atan2(q.y + q.h * .5 - e.y - .85, hip(q.x - e.x, q.z - e.z));
      if (e.cd <= 0) {
        e.cd = .55; e.coice = 1; const p = [e.x - sen(e.yaw) * .75, e.y + .86, e.z - cos(e.yaw) * .75]; atira(e, q, { de: p, m: .3, vel: 48, ap: 'bala' });
        Fx.solta('faisca', ...p, { n: .4, esc: .8 });
      }
    },
    anima(e, p, t) {
      const s = Math.min(1, e.idade * 3, e.vida * 4);
      p.s('raiz', s, s, s).r('cabeca', clamp(e.mira || 0, -.5, .8), 0, 0).t('cano', 0, 0, (e.coice || 0) * .12)
        .r('roda', 0, 0, t * (e.alvo ? 9 : 2)).r('tampa', -.3 * (e.coice || 0), 0, 0);
    }
  };
  Reg.bicho.parafuso = {
    nome: 'Parafuso', modelo: 'parafuso', w: .16, h: .5, escala: 1.12, hp: 999, dano: 4, vel: 6, xp: 0, peso: 0, time: 'neutro', intocavel: 1, som: 'motor',
      saque: [], longe: 60, comp: { tipo: 'passivo', segue: 1 }, golpes: [],
    ia(e, dt) {
      const d = e.dono;
      if (!d || d.fora || !campo.includes(d)) { Fx.solta('vapor', e.x, e.y + .2, e.z, { n: .6 }); e.fora = true; if (robo === e) robo = null; return; }
      e.oculto = d.oculto;
      if (d.emPlat || d.voando || d.oculto) {
        const c = cos(d.yaw), s = sen(d.yaw); e.x = d.x + c * .62 + s * .3; e.y = d.y + (d.voando ? .8 : 0); e.z = d.z - s * .62 + c * .3; e.yaw = d.yaw;
        e.vx = e.vz = 0; return;
      }
      const a = G.t * .5 + e.ph, longe = hip(d.x - e.x, d.z - e.z), q = d.alvo && viva(d.alvo) && !(d.caido > 0) ? d.alvo : null,
        g = q && (e.zap || 0) <= .8 ? { x: q.x + cos(a) * 1.6, z: q.z + sen(a) * 1.6, v: 7.5 } : e.quieto > G.t ? null : {
        x: d.x + cos(a * .8) * 1.35, z: d.z + sen(a * .8) * 1.35, v: longe > 4 ? 8.5 : 2.4
      };
      if (longe > 18 || abs(d.y - e.y) > 6) {
        e.x = d.x + .7; e.y = d.y + .2; e.z = d.z; e.vx = e.vy = e.vz = 0; Fx.solta('vapor', e.x, e.y, e.z, { n: .4 });
      }
      let vx = 0, vz = 0;
      if (g) { const x = g.x - e.x, z = g.z - e.z, l = hip(x, z); if (l > .35) { const v = Math.min(g.v, l * 4); vx = x / l * v; vz = z / l * v; } }
      corpo(e, dt, vx, vz, !g && d ? Math.atan2(-(d.x - e.x), -(d.z - e.z)) : undefined);
      e.zap = (e.zap || 0) - dt;
      if (q && e.zap <= 0 && hip(q.x - e.x, q.z - e.z) < 3 + q.w) {
        e.zap = 2.3; e.pulo = 1; Fx.raio(e.x, e.y + .6, e.z, q.x, q.y + q.h * .5, q.z, { cor: [.55, .95, 1], larg: .1, dur: .28, galhos: 2 });
        fere(d, q, .45, { elem: 'raio', emp: .5 }); Fx.solta('raio', q.x, q.y + q.h * .5, q.z, { n: .5, esc: .6 });
      }
      if (e.was && Math.random() < dt * .25) e.vy = 3.6;
      e.fumo = (e.fumo || 0) - dt;
      if (e.fumo < 0) { e.fumo = rnd(1.5, 3.5); Fx.solta('vapor', e.x + sen(e.yaw) * .15, e.y + .5, e.z + cos(e.yaw) * .15, { n: .25, esc: .22 }); }
    },
    anima(e, p, t) {
      const v = hip(e.vx, e.vz), tr = e.triste > G.t, pul = Math.max(0, 1 - ((e.zap ?? 9) > 1.8 ? (2.3 - e.zap) * 2 : 1)); e.pulo = 0;
      const pis = (t * .37 + e.ph) % 1 > .95 ? .1 : 1;
      p.r('corpo', -.05 * v * .3, 0, sen(t * 7 + e.ph) * .03 * Math.min(1, v)).t('corpo', 0, abs(sen(t * 9)) * .012 * Math.min(1, v), 0).r(
        'cabeca', (tr ? -.5 : 0) + sen(t * 1.3 + e.ph) * .08, F.ruido.n2(t * .5, e.ph) * .7 * (v < 1 ? 1 : .2), sen(t * .9 + e.ph) * .1
      ).s('olho', 1, tr ? .45 : pis, 1)
        .r('rosca', 0, t * (pul > 0 ? 30 : 1.5) + e.andou * 3, 0).t('rosca', 0, pul * .07, 0);
        for (const [s, j] of [['D', 1], ['E', -1]]) p.r(
          'braco' + s, pul > 0 ? 2.4 : sen(t * 5 + j) * .2 - v * .08, 0, j * (.15 + pul * .6)
        ).r('roda' + s, -e.andou * 8, 0, 0);
        if (G && G.sky && G.sky.night > .3) F.luz(G, e.x, e.y + .5, e.z, 3.4, [.2, .7, .9]);
      } };
  Reg.modelo.parafuso = () => {
    const { bola, torno, aro, ossos, mix } = F, { lat, cob, fer, cano, peca } = F.pecas, m = F.nova(), sm = smooth,
      creme = (p, n) => mix(0xb9c4e4, 0xfff6e2, sm(-.7, .3, n[1]));
    ossos(
      m,
      [
        ['corpo', 'raiz', 0, .12, 0], ['cabeca', 'corpo', 0, .27, 0], ['olho', 'cabeca', 0, .4, -.13], ['rosca', 'cabeca', 0, .54, 0],
        ['braco#', 'corpo', .14, .23, 0], ['roda#', 'corpo', .1, .075, 0]
      ]
    );
    m.usa('corpo'); torno(m, [[.03, .07], [.1, .08], [.135, .13], [.14, .19], [.12, .245], [.07, .275], [0, .28]], { seg: 16, mat: 'metal', cor: lat });
    aro(m, [0, .165, 0], .139, .014, { seg: 18, lados: 5, mat: 'metal', cor: cob }); m.cor([.35, .95, 1], { emis: .9, contorno: 0 });
    bola(m, [0, .2, -.128], [.034, .034, .014], { seg: 9 });
    cano(m, [[.06, .2, .1], [.065, .24, .17], [.065, .36, .18]], .018, cob, { sub: 3, seg: 6 }); m.usa('cabeca');
    torno(m, [[.05, .27], [.13, .285], [.165, .34], [.17, .41], [.145, .49], [.08, .535], [0, .545]], { seg: 18, mat: 'metal', cor: creme });
    aro(m, [0, .315, 0], .158, .012, { seg: 18, lados: 5, mat: 'metal', cor: lat });
    m.cor(0x1b2144, { contorno: .6 }); bola(m, [0, .4, -.115], [.118, .083, .068], { seg: 14 }); m.usa('olho');
    m.cor([.42, .95, 1], { emis: 1, contorno: 0 }); m.dupla(() => bola(m, [.043, .402, -.172], [.021, .036, .014], { seg: 10 })); m.usa('cabeca');
    m.dupla(() => peca(m, [[.045, 0], [.045, .025], [.028, .04], [0, .04]], [.16, .4, 0], [0, 0, -PI / 2], lat, { seg: 10 }));
    m.usa('rosca'); torno(m, [[.022, .53], [.022, .6]], { seg: 8, mat: 'metal', cor: fer });
    for (let i = 0; i < 3; i++) aro(m, [0, .555 + i * .017, 0], .024, .006, { seg: 9, lados: 4, mat: 'metal', cor: lat }); m.cor(0xf0b95a, { mat: 'metal' });
    m.cone(0, .6, 0, .062, .062, .034, 6); m.cor(0x4a3a50, { contorno: 0 }); m.caixa(0, .635, 0, .09, .006, .016);
    for (const S of [0]) m.dupla(
      (s, X) => {
        m.usa('braco' + X); cano(m, [[.14, .23, 0], [.185, .2, -.01], [.2, .14, -.03]], .017, cob, { sub: 3, seg: 6 }); m.cor(0xf0b95a, { mat: 'metal' });
        for (const a of [-1, 1]) cano(m, [[.2, .14, -.03], [.2 + a * .025, .115, -.045], [.2 + a * .012, .09, -.06]], .009, lat, { sub: 2, seg: 5 });
      m.usa('roda' + X);
      m.em(
        { p: [.105, .075, 0], r: [0, PI / 2, 0] },
        () => {
          aro(m, [0, 0, 0], .058, [.018, .03], { seg: 14, lados: 6, cor: () => F.rgb(0x353150) });
          torno(m, [[.045, -.02], [.045, .02], [0, .026]], { seg: 10, mat: 'metal', cor: lat });
        }
      );
    });
    return m;
  };
  Reg.modelo.torreta = () => {
    const { torno, aro, ossos, bola } = F, { lat, cob, fer, cano, peca, engrenagem } = F.pecas, m = F.nova();
    ossos(m, [['cabeca', 'raiz', 0, .82, 0], ['cano', 'cabeca', 0, .86, -.2], ['roda', 'cabeca', 0, .84, .26], ['tampa', 'cabeca', 0, 1.02, .1]]);
    m.usa('raiz');
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * PI * 2 + PI / 2, c = cos(a), s = sen(a);
      cano(m, [[c * .06, .66, s * .06], [c * .24, .42, s * .24], [c * .4, .03, s * .4]], [.035][0], fer, { sub: 2, seg: 7 });
      peca(m, [[.07, 0], [.07, .025], [.03, .06], [0, .06]], [c * .4, 0, s * .4], null, cob, { seg: 9 });
    }
    torno(m, [[.05, .5], [.1, .6], [.11, .7], [.07, .74]], { seg: 14, mat: 'metal', cor: cob });
    m.usa('cabeca'); torno(m, [[0, .7], [.13, .72], [.19, .8], [.19, .92], [.14, 1.0], [0, 1.02]], { seg: 18, mat: 'metal', cor: lat });
    aro(m, [0, .86, 0], .192, .014, { seg: 18, lados: 5, mat: 'metal', cor: cob }); m.cor([1, .35, .2], { emis: .9, contorno: 0 });
    bola(m, [.09, .93, -.15], .028, { seg: 8 }); m.dupla(() => cano(m, [[.17, .8, .05], [.25, .86, .1], [.22, 1.0, .14]], .016, cob, { sub: 3, seg: 5 }));
    m.usa('tampa'); peca(m, [[.05, 0], [.055, .05], [.02, .09], [0, .09]], [0, 1.0, .08], null, cob, { seg: 10 }); m.usa('cano');
    m.em(
      { p: [0, .86, 0], r: [-PI / 2, 0, 0] },
      () => torno(
        m, [[.075, .14], [.07, .3], [.052, .32], [.05, .62], [.075, .64], [.075, .74], [.05, .76], [.036, .74], [.03, .6]],
        { seg: 14, mat: 'metal', cor: fer }
      )
    );
    aro(m, [0, .86, -.4], .06, .012, { seg: 12, lados: 5, mat: 'metal', cor: lat });
    m.usa('roda'); m.em({ p: [0, .84, .24] }, () => engrenagem(m, .15, .05, 10)); return m;
  };

  // ============================== laço, presentes e ordens ==============================
  const RITMO = { lyra: 1.12, kaede: .92, tobias: 1.02, nyx: .82, soren: .97 };                                  // uns se abrem mais depressa que outros
  const coracao = e => Fx.parte({ x: e.x + rnd(-.4, .4), y: e.y + 1.7, z: e.z + rnd(-.4, .4), vy: rnd(.5, 1), vida: 1.4, tam: .22, tam2: .1,
    cel: 'coracao', cor: [1, .45, .6], soma: .3 });
  const nivelLaco = k => { let n = 0; NIVEIS_LACO.forEach(([v], i) => { if ((laco[k] || 0) >= v) n = i; }); return n; };
  function ganha(k, n) {
    if (!conhecidos.includes(k)) return; const a = nivelLaco(k); laco[k] = clamp((laco[k] || 0) + n * (n < 3 ? RITMO[k] : 1), 0, 100); const b = nivelLaco(k);
    if (b <= a) return;
    const v = NIVEIS_LACO[b][0], e = em(k), f = FICHA[k]; Bus.emit('companheiro', k, 'laco', b); G.aviso(`Laço com ${f.nome}: ${NIVEIS_LACO[b][1]}`, 'laco');
    if (e) {
      Fx.solta('estrela', e.x, e.y + 1.9, e.z, { cor: [1, .5, .7], n: 1.2 });
      for (let i = 0; i < 5; i++) coracao(e);
    }
    const t = linha(k, 'laco' + v); if (t && e) naVez(() => { if (!e.fora) { e.olhaPara = null; fala(e, t, { seg: 7 }); } });
    if (v === 40) naVez(() => falaPip(`Você e ${f.nome} aprenderam um golpe em dupla: ${f.dupla}! Lute até a carga encher e aperte ${tc('Y')}.`, 'feliz'));
    if (v === 80) naVez(() => falaPip(`${f.dupla} ficou bem mais forte. Eu chorei um pouquinho. Só um pouquinho.`, 'feliz'));
  }
  const gostaDe = (k, item) => FICHA[k].gosta.some(g => g === item || (g === 'erva' && ID[item] < 256 && BLOCKS[ID[item]].erva));
  // Entrega o item da mão. O primeiro presente do dia vale laço; o preferido vale o dobro
  function presente(k, chave) {
    const P = G.player, e = em(k), it = chave || P.item && thing(P.item.id).key; if (!e || !it || !P.bag.take(it, 1)) return false;
    const bom = gostaDe(k, it), dia = presentes[k] === G.dias; presentes[k] = G.dias; ganha(k, (bom ? 8 : 3) * (dia ? .25 : 1));
    age(e, bom ? 'vitoria' : 'pega', 1.2, null); e.maosM = { D: it }; depois(2.6, () => { if (!e.mania) e.maosM = null; });
    Fx.solta(bom ? 'estrela' : 'luz', e.x, e.y + 1.7, e.z, { cor: [1, .6, .7], n: .8 });
    fala(
      e,
      linha(k, bom ? 'presente' : 'presente_ok') || sorteia(
        bom ? ['De novo? Assim eu acostumo.', 'Este é ainda melhor que o último!', 'Você me conhece bem demais.'] : [
          'Obrigado pela lembrança!'.replace('Obrigado', k === 'tobias' || k === 'soren' ? 'Obrigado' : 'Obrigada'), 'Vou guardar com cuidado.'
        ]
      )
    );
    Bus.emit('companheiro', k, 'presente', it); return true;
  }
  const ORDENS = { segue: 'Fiquem comigo', espera: 'Esperem aqui', ataca: 'Ao ataque', solto: 'À vontade' }, RESP = {
    segue: { lyra: 'Colada em você!', kaede: 'Hm. Atrás.', tobias: 'Em formação! Parafuso, formação!', nyx: 'Se eu devo.', soren: 'Estou aqui.' }, espera: {
      lyra: 'Daqui eu não saio!', kaede: 'Traga comida.', tobias: 'Vou desmontar algo enquanto isso.', nyx: 'Meu tipo de ordem.', soren: 'Espero com chá.'
    },
    ataca: { lyra: 'AGORA SIM!', kaede: 'Finalmente.', tobias: 'Pressão máxima!', nyx: 'Alguém vai se arrepender.', soren: 'Que seja breve.' }, solto: {
      lyra: 'Folga?! Posso correr?', kaede: 'Vou achar uma barraca.', tobias: 'Ninguém mexa nas minhas peças!', nyx: 'Me procurem num telhado.',
      soren: 'Vou ver as plantas.'
    }
  };
  function daOrdem(o) {
    if (!ORDENS[o]) return ordem; ordem = o; Grupo.ordemAtual = o;
    for (const e of campo) { e.posto = o === 'espera' ? { x: e.x, y: e.y, z: e.z } : null; e.canto = null; e.alvo = null; fimMania(e); }
    if (campo.length && G.ready) { G.aviso('Grupo: ' + ORDENS[o], 'grupo'); const e = sorteia(campo); fala(e, RESP[o][e.comp], { seg: 2.2 }); }
    Bus.emit('ordem', o); return o;
  }

  // ============================== entrar e sair ==============================
  function ajusta(e, cheio) {
    const n = G.player.nivel || 1, f = FICHA[e.comp], q = e.hpMax ? e.hp / e.hpMax : 1; e.nivel = n; e.hpMax = Math.round((85 + 17 * n) * f.hp);
    e.dano = (6 + 2.1 * n) * f.dano; e.defesa = f.def + n * .6; if (cheio) e.hp = e.hpMax; else if (q < 1) e.hp = Math.max(1, e.hpMax * q);
    else e.hp = e.hpMax;
    let a = f.arma[0]; for (const w of f.arma) if (n >= w[0]) a = w; e.maos0 = { D: a[1], E: a[2] };
  }
  // npc: quem está ali parado, e que passa a ser o companheiro sem sair do lugar
  function cria(k, quieto, npc) {
    const P = G.player, f = FICHA[k], e = G.ents.cria(
      'companheiro', P.x, P.y + .1, P.z,
      { comp: k, nome: f.nome, visual: Personagem.prontos[k], segue: true, hpMax: 1, sem: strSeed(k) % 60, rc: {}, caido: 0, tMania: rnd(1, 6) }
    );
    let hp = 1;
    Object.defineProperty(
      e, 'hp',
      {
        configurable: true, enumerable: true, get: () => hp,
        set(v) {
          if (v < hp) {
            if (e.caido > 0 || e.invul > 0 && v > 0) return; if (e.bloq > 0) { v = hp - (hp - v) * .3; Fx.solta('bloqueio', ...boca(e, 1.1, .6), { n: .6 }); }
            e.tDano = G.t;
          }
          hp = clamp(v, 0, e.hpMax); if (hp <= 0) { hp = 1; cai(e); }
        }
      }
    );
    ajusta(e, true); e.maos = { ...e.maos0 }; campo.push(e);
    if (npc) {
      Object.assign(e, { x: npc.x, y: npc.y, z: npc.z, yaw: npc.yaw, canto: null }); npc.fora = true; const c = f.rgb;
      Fx.circulo(e.x, e.y + .05, e.z, { tipo: 'invoca', raio: 1.5, cor: c, dur: 1.4 }); Fx.solta('estrela', e.x, e.y + 1.8, e.z, { cor: c, n: 1.4 });
      for (let i = 0; i < 4; i++) coracao(e);
    } else aparece(e, quieto);
    if (k === 'tobias' && !(robo && !robo.fora)) robo = G.ents.cria('parafuso', e.x + .8, e.y + .1, e.z, { dono: e, segue: true }); return e;
  }
  function entra(k, quieto) {
    if (!FICHA[k]) { console.error('companheiro não existe: ' + k); return null; } const novo = !conhecidos.includes(k);
    if (novo) { conhecidos.push(k); laco[k] = laco[k] || 0; } if (em(k)) return em(k); const espera = pendente || [], outro = Juntos.on && G.ents.list.find(e => e.remoto && e.comp === k && !e.fora);
    if (outro) { const a = Juntos.gente.get(outro.remoto); G.aviso(`${FICHA[k].nome} já está viajando com ${a ? a.nome : 'alguém do grupo'}`, 'grupo'); return null; }
    if (espera.some(q => q.k === k)) return null;
    if (campo.length + espera.length >= 3) {
      const f = FICHA[k]; insiste(1.2, () => {
        if (!calmo()) return false; if (em(k)) return true;
        G.aviso(novo ? `${f.nome} vai esperar por você na guilda de Alvorada` : 'O grupo já tem três pessoas', 'grupo');
        return falaPip(`Três pessoas em campo é o limite! Eu não faço as regras, só as leio. Em ${tc('N')} você troca quem viaja e quem descansa.`, 'normal');
      });
      if (novo) Bus.emit('companheiro', k, 'conhecido'); return null;
    }
    const conv = G.state === 'dialogo' || G.state === 'cena'; if (!G.ready || conv) { (pendente = espera).push({ k, quieto, conv }); return null; }
    return chega(k, quieto, false);
  }
  // conv: acabou de aceitar o convite numa conversa; quem disse que vinha já está ali, e não precisa se apresentar
  function chega(k, quieto, conv) {
    const P = G.player, n = conv && G.ents.list.find(q => q.npc === k && !q.fora && !q.comp && hip(q.x - P.x, q.z - P.z) < 12) || null, e = cria(k, quieto, n);
    if (conv) { age(e, 'vitoria', 1.1, null); for (const t of FALAS[k].entrou) ditas.add(strSeed(k + t)); } else if (!quieto) {
      const t = linha(k, 'entrou') || linha(k, '*volta'); if (t) depois(.9, () => fala(e, t)); age(e, 'acena', 1.6, null);
    }
    Bus.emit('companheiro', k, 'entrou'); return e;
  }
  function sai(k) {
    const e = em(k); if (!e) return false; Fx.solta('portal', e.x, e.y + .9, e.z, { cor: FICHA[k].rgb }); e.fora = true; campo.splice(campo.indexOf(e), 1);
    if (dupla && dupla.e === e) fimDupla(); Bus.emit('companheiro', k, 'saiu'); return true;
  }

  // ============================== golpe em dupla ==============================
  let dupla = null, corteEl = null;
  const prontoPara = () => campo.filter(e => (laco[e.comp] || 0) >= 40 && !(e.caido > 0) && !e.oculto).sort((a, b) => laco[b.comp] - laco[a.comp])[0] || null;
  function usaDupla() {
    const P = G.player, e = prontoPara(); if (dupla || !e || P.morto || G.state !== 'jogo') return false;
    if (carga < 1) { G.aviso(`Carga da dupla: ${Math.floor(carga * 100)}%`, 'grupo'); return false; }
    const tr = typeof Combate !== 'undefined' && Combate.trava, d = q => hip(q.x - P.x, q.z - P.z);
    let q = viva(tr) && d(tr) < 18 ? tr : viva(G.aim.e) ? G.aim.e : null;
    if (!q) for (const o of G.ents.list) if (viva(o) && !o.def.intocavel && !o.oculto && d(o) < 16 && abs(o.y - P.y) < 9 && (!q || d(o) < d(q))) q = o;
    if (!q) { G.aviso('Nenhum inimigo por perto', 'grupo'); return false; }
    carga = 0; fimMania(e); e.alvo = q; const x = q.x - P.x, z = q.z - P.z, l = hip(x, z) || 1;
    if (hip(e.x - P.x, e.z - P.z) > 3.5 || !e.was) {
      const sx = P.x + z / l * 1.5, sz = P.z - x / l * 1.5, y = chao(sx, sz, P.y);
      if (y !== null) { Fx.solta('portal', e.x, e.y + 1, e.z, { cor: FICHA[e.comp].rgb, n: .5 }); e.x = sx; e.y = y; e.z = sz; }
    }
    const f = FICHA[e.comp], forte = laco[e.comp] >= 80;
    dupla = { e, q, f, forte, t: 0, x: q.x, y: chaoBaixo(q), z: q.z, yaw: Math.atan2(-x, -z), l, bateu: 0, m: (forte ? 13 : 8.5), cam: null };
    P.yaw = dupla.yaw; P.invul = Math.max(P.invul || 0, 4); e.invul = 4; e.yaw = dupla.yaw;
    if (corteEl) {
      const v = Personagem.visualJogador ? Personagem.visualJogador(P) : P.visual; corteEl.style.setProperty('--c', f.cor);
      try {
        corteEl.querySelector('.cd-eu').src = Personagem.foto(v, 360, 360, { corte: 'busto', expr: 'determinado', yaw: -.45 });
        corteEl.querySelector('.cd-par').src = Personagem.foto(e.visual, 360, 360, { corte: 'busto', expr: 'bravo', yaw: .45 });
      } catch (x) {}
      corteEl.querySelector('h3').innerHTML = `<small>${(P.nome || 'Você')} e ${f.nome}</small>${f.dupla}`; corteEl.className = 'liga';
      document.body.classList.add('em-dupla');
    }
    G.snd.play && G.snd.play('dupla', { v: 1 }); Bus.emit('dupla', e.comp, 'inicio'); return true;
  }
  function fimDupla() {
    if (!dupla) return; G.mult = 1; document.body.classList.remove('em-dupla'); if (corteEl) corteEl.className = ''; const d = dupla; dupla = null;
    Bus.emit('dupla', d.e.comp, 'fim');
  }
  // Tempo real (não o do jogo, que fica lento): 0–0,95 corte de cena · 0,95–2,3 golpe · até 2,75 volta
  function andaDupla(dt) {
    const D = dupla, { e, q, f } = D, P = G.player; if (!campo.includes(e) || P.morto || G.state !== 'jogo') return fimDupla(); const t0 = D.t; D.t += dt;
    const em_ = s => t0 < s && D.t >= s; G.mult = D.t < .98 ? .06 : D.t < 2.25 ? .55 : 1; if (em_(.8) && corteEl) corteEl.className = 'liga sai';
    if (em_(.98) && corteEl) corteEl.className = '';
    if (viva(q)) { D.x = q.x; D.z = q.z; }
    const { x, y, z } = D, dano = m => {
      for (const o of G.ents.list.slice()) if (viva(o) && hip(o.x - x, o.z - z) < 5.6 + o.w && abs(o.y - y) < 7) {
        G.ents.fere(o, { dano: e.dano * m * D.m / 8.5, elem: f.elem, de: e, crit: m > 3, tipo: 'dupla', ky: 3 });
      }
      G.treme(.35);
    };
    const lado = a => { const w = D.yaw + a; return [x - sen(w) * 2.4, z - cos(w) * 2.4]; };
    if (em_(.98)) { Fx.onda(P.x, P.y + .2, P.z, { raio: 5, cor: f.rgb, dur: .5 }); Fx.solta('vento', P.x, P.y + 1, P.z, { cor: f.rgb }); }
    switch (e.comp) {
      case 'lyra': for (const [i, s] of [[0, 1.05], [1, 1.25], [2, 1.45], [3, 1.62]]) if (em_(s)) {
        const [X, Z] = lado(i * 2.3 + .6); if (i < 3) { e.x = X; e.z = Z; e.y = y; e.yaw = Math.atan2(-(x - X), -(z - Z)); }
        Fx.corte(
          x, y + 1.1, z,
          { yaw: D.yaw + i * 1.3, giro: i % 2 ? .75 : -.75, raio: 3.4, arco: 3.4, larg: 1.2, cor: i % 2 ? [.5, .72, 1] : [1, .86, .45], dur: .34 }
        );
        Fx.solta('critico', x, y + 1.2, z, { cor: [1, .85, .5], n: .6 }); dano(1.3);
      }
        if (em_(1.85)) {
          Fx.coluna(x, y, z, { raio: 3, alt: 22, cor: [1, .86, .5], dur: 1.1, runas: true }); Fx.onda(x, y + .2, z, { raio: 8, cor: [1, .9, .6], dur: .7 });
          Fx.solta('explosao', x, y + 1, z, { cor: [1, .85, .5], esc: 1.4 }); Fx.solta('estrela', x, y + 2, z, { n: 2 }); dano(4.6);
        }
        break;
      case 'kaede': if (em_(1)) { Fx.circulo(x, y + .06, z, { tipo: 'flor', raio: 6, cor: [1, .5, .68], dur: 1.7 }); }
        if (D.t > 1.05 && D.t < 1.95) for (let i = 0; i < 3; i++) {
          const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * 5.4, X = x + cos(a) * d, Z = z + sen(a) * d;
          Fx.feixe(X + 2, y + 15, Z + 1, X, y, Z, { cor: Math.random() < .3 ? [1, .95, .8] : [1, .6, .75], larg: .12, dur: .2 });
          Fx.solta('petala', X, y + .4, Z, { n: .3, esc: 1.3 });
        }
        for (const s of [1.15, 1.35, 1.55, 1.75]) if (em_(s)) dano(1.25);
        if (em_(2)) {
          Fx.corte(x, y + 1, z, { yaw: D.yaw, raio: 6, arco: 6.2, larg: 1.5, cor: [1, .7, .82], dur: .45, giro: 0 });
          Fx.solta('petala', x, y + 1, z, { n: 5, esc: 1.7 }); Fx.onda(x, y + .2, z, { raio: 8, cor: [1, .7, .85], dur: .6 }); dano(4.2);
        }
        break;
      case 'tobias': if (em_(1)) {
        Fx.circulo(x, y + .06, z, { tipo: 'engenho', raio: 5.6, cor: [1, .65, .25], dur: 1.7 }); if (robo) { robo.quieto = G.t + 3; }
      }
        for (const [i, s] of [[0, 1.15], [1, 1.35], [2, 1.55]]) if (em_(s)) {
          const [X, Z] = lado(i * 2.1), p = boca(e, 1.3, .7); Fx.feixe(...p, x, y + 1, z, { cor: [1, .7, .3], larg: .5, dur: .2 });
          Fx.solta('explosao', (X + x) / 2, y + .9, (Z + z) / 2, { esc: .9 }); Fx.solta('vapor', X, y + .4, Z, { n: 2, esc: 1.4 }); dano(1.6);
        }
        if (em_(1.95)) {
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * 6.28; Fx.raio(x + cos(a) * 5, y + .3, z + sen(a) * 5, x, y + 1.6, z, { cor: [.55, .95, 1], larg: .16, dur: .4, galhos: 2 });
            Fx.solta('vapor', x + cos(a) * 3, y + .3, z + sen(a) * 3, { n: 1.2, esc: 1.8, dir: [cos(a) * .5, 1, sen(a) * .5] });
          }
          Fx.solta('explosao', x, y + 1.2, z, { esc: 2.1 }); Fx.solta('fogo', x, y + .5, z, { n: 3, r: 2, esc: 1.7 });
          Fx.onda(x, y + .2, z, { raio: 9, cor: [1, .7, .35], dur: .7 }); dano(4.8);
        }
        break;
      case 'nyx': if (em_(1)) { Fx.circulo(x, y + .06, z, { tipo: 'arcano', raio: 6, cor: [.6, .28, 1], dur: 1.8 }); D.noite = 1; }
        if (D.t > 1 && D.t < 1.8) for (let i = 0; i < 2; i++) {
          const a = rnd(0, 6.28), d = rnd(4.5, 7);
          Fx.parte({
            x: x + cos(a) * d, y: y + rnd(.2, 4), z: z + sen(a) * d, vx: -cos(a) * d * 2.2, vy: -1, vz: -sen(a) * d * 2.2, vida: .42, tam: 1.1, tam2: .2,
            cor: [.36, .1, .8], cel: 'alma', soma: .35, estica: .12
          });
        }
        for (const [i, s] of [[0, 1.1], [1, 1.22], [2, 1.34], [3, 1.46], [4, 1.58], [5, 1.7]]) if (em_(s)) {
          const [X, Z] = lado(i * 2.6); e.x = X; e.y = y; e.z = Z; e.yaw = Math.atan2(-(x - X), -(z - Z)); Fx.solta('sombra', X, y + 1, Z, { n: .4 });
          Fx.corte(
            x, y + .8 + i * .22, z,
            { yaw: D.yaw + i * 1.9, giro: rnd(-1.1, 1.1), raio: 3.7, arco: 3, larg: .95, cor: i % 2 ? [.75, .4, 1] : [.4, .15, .95], dur: .32 }
          );
          dano(.95);
        }
        if (em_(1.98)) {
          Fx.solta('explosao', x, y + 1.3, z, { cor: [.72, .4, 1], esc: 1.9 }); Fx.onda(x, y + 1.2, z, { raio: 9, cor: [.8, .5, 1], dur: .6 });
          Fx.onda(x, y + .2, z, { raio: 7, cor: [.5, .2, 1], dur: .8 }); Fx.luz(x, y + 2, z, 16, [1.4, .6, 2.6], .6); dano(4.4);
        }
        break;
      default: if (em_(1)) {
        Fx.circulo(x, y + .06, z, { tipo: 'invoca', raio: 6.4, cor: [.5, .95, 1], dur: 1.9 });
        for (const o of [P, ...campo]) if (!(o.caido > 0)) {
          const n = o.hpMax * (D.forte ? .8 : .55); if (o === P) P.cura(n); else o.hp += n;
          Fx.coluna(o.x, o.y, o.z, { raio: .8, alt: 6, cor: [.55, 1, .85], dur: 1.1 });
        }
      }
        for (let i = 0; i < 6; i++) if (em_(1.15 + i * .1)) {
          const [X, Z] = lado(i * 1.047);
          for (let j = 0; j < 4; j++) Fx.parte({
            x: X, y: y + .4 + j * .75, z: Z, vida: 1.1, tam: 1.5 - j * .22, tam2: 1.3 - j * .22, cel: 'cristal', cor: [.8, .96, 1], soma: .2,
            giro: rnd(-.3, .3)
          });
          Fx.solta('gelo', X, y + .5, Z, { n: .8 }); dano(.8); for (const o of vizinhos({ x, z }, 6)) estado(o, 'atordoado', 2.4);
        }
        if (em_(1.98)) {
          Fx.coluna(x, y, z, { raio: 2.6, alt: 24, cor: [.5, .95, 1], dur: 1.2, runas: true }); Fx.solta('gelo', x, y + 1.4, z, { n: 3, esc: 1.7 });
          Fx.onda(x, y + .2, z, { raio: 9, cor: [.7, .97, 1], dur: .7 }); dano(3.8);
        }
    }
    if (D.t > 2.75) fimDupla();
  }
  function camDupla(dt) {
    andaDupla(dt); const D = dupla; if (!D) return null; const P = G.player, k = D.t; let cam, alvo;
    if (k < .98) {
      const w = D.yaw + PI + .5 - k * .35, m = [(P.x + D.e.x) / 2, P.y + 1.25, (P.z + D.e.z) / 2], r = 3.4;
      cam = [m[0] + sen(w) * r, m[1] - .25, m[2] + cos(w) * r]; const inv = D.yaw + .42 - k * .3; cam = [m[0] - sen(inv) * r, m[1] - .2, m[2] - cos(inv) * r];
      alvo = m;
    }
    else {
      const w = D.yaw + .85 + (k - .98) * .42, r = 9.2 - Math.min(1, (k - .98) * .6) * 1.6; cam = [D.x + sen(w) * r, D.y + 3.1, D.z + cos(w) * r];
      alvo = [D.x, D.y + 1.5, D.z];
    }
    const d = [cam[0] - alvo[0], cam[1] - alvo[1], cam[2] - alvo[2]], l = hip(...d), h = G.world.ray(...alvo, d[0] / l, d[1] / l, d[2] / l, l, true);
    if (h) { const q = Math.max(1.2, h.t - .3) / l; cam = alvo.map((v, i) => v + d[i] * q); }
    const x = alvo[0] - cam[0], y = alvo[1] - cam[1], z = alvo[2] - cam[2], v = {
      cam, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, hip(x, z)), roll: k < .98 ? -.08 : .03, fov: k < .98 ? 48 : 62, veloz: k > .98 && k < 2.2 ? .35 : 0
    };
    const tr = G.tremor ** 2 * .14; G.tremor = Math.max(0, G.tremor - dt * 2.4); v.yaw += tr * sen(k * 61); v.pitch += tr * sen(k * 53);
    if (k > 2.45) { const q = smooth(2.45, 2.75, k); v.fov = lerp(v.fov, G.opt.fov, q); } return v;
  }

  // ============================== veículos, voo e plataformas ==============================
  // Dorso da baleia: cada um tem um lugar no jardim, em coordenadas dela. No convés da aeronave quem os coloca é veiculos.js (e.abordo)
  const JARDIM = [[2.4, -4.5], [-2.6, -3], [1.6, 2.2], [-1.8, -7], [.4, -9]];
  function plataforma() {
    if (Grupo.plataforma && Grupo.plataforma.ent && !Grupo.plataforma.ent.fora) return Grupo.plataforma; const s = G.player._sobre, b = s && s.e;
    if (platB.ent && !platB.ent.fora && typeof Vida !== 'undefined' && Vida.naBolha && campo.some(e => e.emPlat === platB.ent)) return platB;
    if (!b || b.fora || b.tipo !== 'baleia' || !b.def.dorso) return null;
    return platB.ent === b ? platB : Object.assign(platB, { ent: b, y: (x, z) => b.def.dorso(b, x, z), pontos: JARDIM, solta: 1 });
  }
  const platB = { ent: null }, naNave = () => { const v = veiculo(); return v && v.chave === 'aeronave' || typeof Veiculos !== 'undefined' && Veiculos.bordo; };
  function naPlataforma(e, i, pl, dt) {
    const B = pl.ent, c = cos(B.yaw), s = sen(B.yaw);
    if (e.emPlat !== B) {
      e.emPlat = B; const p = pl.pontos[i % pl.pontos.length]; e.lx = p[0]; e.lz = p[1]; e.tPlat = rnd(5, 12); e.gx = e.lx; e.gz = e.lz; fimMania(e);
      if (hip(e.x - B.x, e.z - B.z) > 12 || abs(e.y - B.y) > 9) Fx.solta('portal', e.x, e.y + 1, e.z, { cor: FICHA[e.comp].rgb, n: .5 }); e.surge = G.t;
    }
    if ((e.tPlat -= dt) < 0) {
      e.tPlat = rnd(6, 16); const p = sorteia(pl.pontos); e.gx = p[0] + rnd(-.5, .5) * (pl.solta || 0); e.gz = p[1] + rnd(-.5, .5) * (pl.solta || 0);
      if (campo.some(o => o !== e && hip((o.gx ?? 99) - e.gx, (o.gz ?? 99) - e.gz) < 1.1)) { e.gx = e.lx; e.gz = e.lz; }
    }
    const x = e.gx - e.lx, z = e.gz - e.lz, l = hip(x, z), v = l > .1 ? 1.7 : 0; if (v) { e.lx += x / l * v * dt; e.lz += z / l * v * dt; }
    const wx = B.x + e.lx * c + e.lz * s, wz = B.z - e.lx * s + e.lz * c, y = pl.y(wx, wz); e.x = wx; e.z = wz; e.y = y ?? e.y;
    e.vx = v ? (x / l * c + z / l * s) * v : 0; e.vz = v ? (-x / l * s + z / l * c) * v : 0; e.vy = 0; e.was = e.ground = true; e.lift = 0; e.swim = false;
    const q = emLuta() && ameacas.find(o => viva(o) && hip(o.x - e.x, o.z - e.z) < 24);
    let yaw = v ? Math.atan2(-e.vx, -e.vz) : B.yaw + (e.olhaLado ?? (e.olhaLado = rnd(-1.4, 1.4)));
    if (q && e.comp !== 'lyra') {
      e.alvo = q; yaw = Math.atan2(-(q.x - e.x), -(q.z - e.z));
      if (!e.ato && pode(e, 'tiro')) {
        gasta(e, 'tiro', 1.3);
        age(
          e, e.comp === 'kaede' ? 'arco' : 'golpe1', .8,
          () => viva(q) && atira(e, q, { m: .9, vel: 34, ap: e.comp === 'kaede' ? 'flecha' : e.comp === 'tobias' ? 'bala' : 'orbe' })
        );
      }
    }
    e.yaw += angDif(yaw, e.yaw) * (1 - Math.exp(-dt * 6));
  }
  const planando = P => P.anim && P.anim.mov === 'planador' || P.planando || P.planador === true;
  // Planam ao lado, cada um no seu planador de lona
  function plana(e, i, dt) {
    const P = G.player, v = veiculo(), A = v && v.ent || P, L = [[4.2, 2.6], [-4.4, 3.4], [6.4, 6]][i % 3], w = A.yaw, c = cos(w), s = sen(w),
      b = sen(G.t * .9 + i * 2) * .6, gx = A.x + c * L[0] + s * L[1], gz = A.z - s * L[0] + c * L[1], gy = A.y + (v ? .6 : .2) + b;
    if (!e.voando) {
      e.voando = 1; fimMania(e); if (hip(gx - e.x, gz - e.z) > 26) { e.x = gx; e.z = gz; e.y = gy - 3; } Fx.solta('vento', e.x, e.y + 1, e.z, { n: .7 });
      e.vy = 6;
    }
    const dx = gx - e.x, dy = gy - e.y, dz = gz - e.z, d = hip(dx, dy, dz); if (d > 60) return aparece(e);
    const vm = (v ? v.vel || hip(A.vx || 0, A.vz || 0) : P.spd || 0) + d * 1.5, q = 1 - Math.exp(-dt * 2.6); e.vx += (dx / (d || 1) * vm - e.vx) * q;
    e.vy += (dy / (d || 1) * vm - e.vy) * q; e.vz += (dz / (d || 1) * vm - e.vz) * q;
    const X = e.x, Y = e.y, Z = e.z; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
    if (G.world.hit(e.x, e.y, e.z, .3, 1.7)) { e.x = X; e.z = Z; e.y = Y + 5 * dt; if (G.world.hit(e.x, e.y, e.z, .3, 1.7)) e.y = Y; }
    const h = hip(e.vx, e.vz), al = h > 1.2 ? Math.atan2(-e.vx, -e.vz) : w, g = angDif(al, e.yaw); e.yaw += g * (1 - Math.exp(-dt * 4));
    e.roll = lerp(e.roll || 0, clamp(g * .9, -.5, .5), 1 - Math.exp(-dt * 4)); e.lift = 0; e.was = false;
  }
  // Em veículo rápido de chão, viram luzes que acompanham
  function viraLuz(e, i, dt) {
    const P = G.player, v = veiculo().ent || P, t = G.t * 2.4 + i * 2.1, c = cos(v.yaw), s = sen(v.yaw), l = cos(t) * 1.5, a = 1.7 + i * .9,
      gx = v.x + c * l + s * a, gy = v.y + 1.3 + sen(t * 1.4) * .5, gz = v.z - s * l + c * a;
    if (!e.luz) {
      e.luz = 1; e.oculto = true; Fx.solta('portal', e.x, e.y + 1, e.z, { cor: FICHA[e.comp].rgb, n: .7 }); e.ox = e.x; e.oy = e.y + 1; e.oz = e.z;
    }
    const q = 1 - Math.exp(-dt * 9), x0 = e.ox, y0 = e.oy, z0 = e.oz; e.ox += (gx - e.ox) * q; e.oy += (gy - e.oy) * q; e.oz += (gz - e.oz) * q; e.x = e.ox;
    e.y = e.oy - 1; e.z = e.oz; e.vx = e.vy = e.vz = 0; const cor = FICHA[e.comp].rgb;
    Fx.rastro('luz' + e.comp, [e.ox, e.oy + .12, e.oz], [e.ox, e.oy - .12, e.oz], { cor, dur: .5 });
    Fx.parte({ x: e.ox, y: e.oy, z: e.oz, vida: .07, tam: .85, tam2: .8, cel: 'brilho', cor, soma: 1, nucleo: 1, forca: 1.6 });
    G.pl.length < 20 && G.pl.push({ x: e.ox, y: e.oy, z: e.oz, r: 5, c: cor });
  }

  // ============================== a vida de cada um, quadro a quadro ==============================
  function vive(e, dt) {
    const P = G.player, i = campo.indexOf(e); if (i < 0 || G.state === 'titulo') return; if (e.nivel !== (P.nivel || 1)) ajusta(e);
    for (const k in e.rc) if (e.rc[k] > 0) e.rc[k] -= dt; const a = e.ato; if (e.bloq > 0) e.bloq -= dt;
    if (a) { a.t += dt; if (!a.fez && a.t >= a.dur * a.imp) { a.fez = 1; if (a.faz) a.faz(); } if (a.t >= a.dur && e.ato === a) e.ato = null; }
    e.baixa = lerp(e.baixa || 0, e.baixaAlvo || 0, 1 - Math.exp(-dt * 7));
    if (e.caido > 0) {
      e.caido -= dt * (emLuta() ? 1 : 2.2); e.idadeQueda = (e.idadeQueda || 0) + dt; corpo(e, dt, 0, 0); if (e.caido <= 0) levanta(e, .45);
      else if (hip(P.x - e.x, P.z - e.z) > 48) { aparece(e); } return anima(e);
    }
    if (dupla && dupla.e === e) {
      e.vx = e.vz = 0; e.vy = 0; const D = dupla; if (D.t > .98 && !e.ato && D.t < 2) age(e, sorteia(['golpe1', 'golpe2', 'golpe3']), .4, null);
      else if (D.t < .98) e.ato = { acao: e.comp === 'kaede' ? 'arco' : 'conjura', t: D.t * .5, dur: 1.2, fez: 1, imp: 1 }; return anima(e);
    }
    if (G.t - (e.tDano ?? -99) > 5 && !emLuta() && e.hp < e.hpMax) e.hp += e.hpMax * .05 * dt; if (e.falaAte < G.t) e.exprFala = null;
    if (naNave() && e.abordo) { if (e.luz) voltaLuz(e); e.voando = 0; e.roll = 0; fimMania(e); return anima(e); }
    const pl = plataforma(), v = veiculo(), ar = !pl && ordem !== 'espera' && (
      P.fly && G.modo === 'criativo' && P.y - (chao(P.x, P.z, P.y, 7) ?? -99) > 5 ||
        v && v.ent && (v.ent.def.voa || v.ent.voando || v.ent.est === 'voa') && !v.ent.was && v.chave !== 'aeronave' || planando(P)
    );
    if (!pl && e.emPlat) { e.emPlat = null; if (abs(P.y - e.y) > 3) aparece(e); }
    if (pl && ordem !== 'espera') { if (e.luz) voltaLuz(e); e.voando = 0; naPlataforma(e, i, pl, dt); return anima(e); }
    if (ar) { if (e.luz) voltaLuz(e); plana(e, i, dt); return anima(e); } if (e.voando) { e.voando = 0; e.roll = 0; }
    if (v && !ar && ordem !== 'espera' && (v.max || 12) > 11) { viraLuz(e, i, dt); return; } if (e.luz) voltaLuz(e);
    const d = hip(P.x - e.x, P.z - e.z), dy = abs(P.y - e.y);
    if (ordem !== 'espera' && P.was !== false && (d > 40 || dy > 24 || (dy > 9 && d < 14 && (e.preso = (e.preso || 0) + dt) > 2.5)) || e.y < -12) aparece(e);
    const b = G.world.em(e.x, e.y + .3, e.z);
    if (b > 0 && LIQ[b] === 2 || !e.was && e.vy < -9 && P.was && chao(e.x, e.z, e.y, 16) === null && chao.vazio) aparece(e);
    if (G.state === 'dialogo') { corpo(e, dt, 0, 0, d < 9 ? Math.atan2(-(P.x - e.x), -(P.z - e.z)) : undefined); return anima(e); }
    if (e.trilho && G.world.hit(e.x, e.y + .03, e.z, e.w, e.h)) { segue(e, i, dt); return anima(e); }
    if (emLuta() || ameacas.length || (e.ato && !e.mania)) { e.trilho = null; if (luta(e, i, dt)) return anima(e); } else {
      e.alvo = null; if (e.comp === 'soren' && Math.random() < dt * 1.5) cuida(e);
    }
    segue(e, i, dt); anima(e);
  }
  const voltaLuz = e => { e.luz = 0; e.oculto = false; aparece(e); };
  function anima(e) {
    const a = e.anim || (e.anim = {}), P = G.player, v = hip(e.vx, e.vz), t = e.ato, m = e.mania; a.acao = undefined; a.expr = e.exprFala || undefined;
    a.vel = v; a.fase = e.andou; a.vy = e.vy;
    const guarda = emLuta() || t && !/acena|pensa|pega|dor|vitoria|conjura|invoca/.test(t.acao) || G.t - (e.tLuta || -9) < 4;
    const lx = e.x - P.x, lz = e.z - P.z, mira = hip(lx, lz) < 3.4 && abs(angDif(Math.atan2(-lx, -lz), P.yaw)) < .55;
    e.semPapo = emLuta() || !!dupla || !!e.oculto || ((P.spd || 0) > 1.2 || !mira) && !(typeof Historia !== 'undefined' && Historia.sinal && Historia.sinal(e));
    if (emLuta()) e.tLuta = G.t; e.guardada = !guarda && !e.maosM;
    const w = e.maosM || e.maos0; e.maos.D = w.D; e.maos.E = w.E || null;
    if (e.caido > 0) {
      a.mov = 'parado'; a.acao = 'morre'; a.k = e.caido < .5 ? e.caido * 2 : clamp((e.idadeQueda || 0) / .9, 0, 1); a.falando = false; e.ajusta = null;
      return;
    }
    a.mov = e.voando ? 'planador' : e.swim ? 'nada' : m && m.d.deita && m.t > .3 ? 'deita' : m && m.d.senta && v < .4 ? 'senta' : !e.was &&
      e.vy > 2 ? 'pula' : !e.was && e.vy < -6 ? 'cai' : v > 5 ? 'corre' : v > .3 ? 'anda' : 'parado';
    e.ajusta = a.mov === 'senta' ? SENTADO : null; if (t) { a.acao = t.acao; a.k = clamp(t.t / t.dur, 0, 1); }
    a.falando = e.falaAte > G.t && !(t && t.acao !== 'acena');
    const q = e.alvo && !e.mania ? e.alvo : e.falaAte > G.t || G.state === 'dialogo' ? P : olhado(e), dx = q ? q.x - e.x : 0, dz = q ? q.z - e.z : 0,
      l = hip(dx, dz);
    if (q && l < 30 && l > .4 && a.mov !== 'deita') {
      const y = angDif(Math.atan2(-dx, -dz), e.yaw); a.olhaY = abs(y) < 1.9 ? clamp(y, -1.1, 1.1) : 0;
      a.olhaP = clamp(Math.atan2((q === P ? P.y + 1.5 : q.y + (q.h || 0) * .7) - e.y - 1.5, l), -.6, .7);
    } else a.olhaY = a.olhaP = 0;
    if (emLuta() && !a.expr) a.expr = 'determinado'; if (m && m.d.deita) a.expr = 'pisca';
    const c = G.cam0, d = hip(e.x - c[0], e.y + 1.1 - c[1], e.z - c[2]); 
    let tapa = 1;                                                                 // some um pouco quando tapa o jogador
    if (G.cam3 && G.state === 'jogo') {
      const px = P.x - c[0], py = P.y + 1.2 - c[1], pz = P.z - c[2], L = hip(px, py, pz) || 1,
        f = ((e.x - c[0]) * px + (e.y + 1 - c[1]) * py + (e.z - c[2]) * pz) / L;
      if (f > 0 && f < L - .5) { const q = hip(e.x - c[0] - px / L * f, e.z - c[2] - pz / L * f); if (q < .75) tapa = .3 + .7 * smooth(.35, .75, q); }
    }
    e.tapa = lerp(e.tapa ?? 1, tapa, .15); if (dupla && dupla.e !== e) e.tapa = Math.min(e.tapa, smooth(3, 5, d));
    e.alfa = e.tapa * clamp((d - 1) / 1.3, .06, 1) * clamp((G.t - (e.surge || -9)) * 3, 0, 1);
  }
  Reg.bicho.companheiro = Object.assign(
    {}, Reg.bicho.humano, {
      nome: 'Companheiro', time: 'aliado', w: .3, h: 1.7, hp: 100, vel: 5, def: 5, peso: .4, longe: 150, tMorte: 1.6,
        comp: { tipo: 'passivo', companheiro: 1 }, golpes: [], xp: 0, saque: [],
    ia(e, dt) { try { vive(e, dt); } catch (x) { if (!e.avisou) { e.avisou = 1; console.error('companheiro ' + e.comp, x); } } },
    desenha(e, R, cam, G) {
      const y = e.y; e.y -= (e.lift || 0) + (e.baixa || 0); if (e.alfa > .05) { Personagem.desenha(R, e, cam, null, G); if (e.voando) asaDelta(e, R, cam); }
      e.y = y;
    }
  });
  function asaDelta(e, R, cam) {
    if (!Reg.modelo.planador) return; const m = R.malha('planador'); if (!e.poseA || e.poseA.m !== m) e.poseA = new Pose(m); const p = e.poseA; p.zera();
    Reg.bicho.planador.anima && Reg.bicho.planador.anima(e, p, G.t, G);
    p.monta(e.x - cam[0], e.y - cam[1], e.z - cam[2], e.yaw, 1, e.pitch || 0, e.roll || 0);
    R.desenha(m, p.mats, { luz: G.world.light(e.x, e.y + 1, e.z).slice(), alfa: e.alfa });
  }

  // ============================== Pip, o guia ==============================
  let ultPip = -99, pipOlha = null, pipOlhaAte = 0, guiando = 0, semRumo = 0, melhorD = 1e9, chaveRumo = '', tJogo = 0, lentoT = 0;
  const dicas = new Set(), achados = new Set();
  const tc = k => Controle.on ? Controle.tc(k) : !G.touch ? k : {
    E: 'o botão de interagir', Y: 'o botão da dupla', Q: 'o botão de esquiva', T: 'o botão de mira', B: 'o botão do veículo', M: 'o mapa', K: 'habilidades',
    J: 'o diário', N: 'o grupo', O: 'as ordens'
  }[k] || k;
  const falaPip = (t, expr, o = {}) => { if (!pip) return false; ultPip = G.t; return fala('pip', Controle.txt(t), { expr: expr || 'normal', ...o }); };
  const PIP_F = {
    parado: [
      'Estou contando os seus piscares de olho. Você está ganhando.', 'Se quiser, eu conto a história da raposa que virou guia. É curta. Fim.',
      'Aviso do sistema: o herói parou. O mundo continua. Que falta de respeito do mundo.',
      'Sabia que a minha cauda acende sozinha? Também não sei desligar.', 'Trem não passa por aqui. Eu conferi. Duas vezes. Sinto muito.'
    ],
    noite: [
      'Anoiteceu! As Sombras não gostam de luz. Eu sou luz. Pequenininha, mas sou.', 'Se vir dois olhos no escuro, conte de novo. Se forem quatro, corra.'
    ], manha: ['Bom dia! Você ainda está em Auren. Eu ia avisar se tivesse mudado.'],
    chuva: [
      'Chuva apaga fogo. Eu sou meio de fogo. Posso ficar embaixo do seu queixo?'
    ], tempestade: ['Raio cai no que é alto. Eu sempre quis ser alto. Hoje não quero.'], neve: ['Neve! Vou deixar pegadas! ... Eu flutuo. Droga.'],
    bio_campos: ['Campos de Alvorada! Ótimo lugar para começar uma lenda. Ou um piquenique.'], bio_cerejeiras: [
      'Vale das Cerejeiras! Se cair uma pétala no seu nariz, é boa sorte. Se cair em mim, é um cobertor.'
    ], bio_lume: ['Floresta-Lume! As árvores são minhas primas. De terceiro grau. Mandam postais.'],
    bio_outono: ['Bosque Rubro! Aqui é outono desde sempre. O calendário desistiu.'], bio_dunas: [
      'Dunas de Miragem! Se vir um oásis, pisque. Se ele piscar de volta, corra.'
    ], bio_canion: ['Cânion de Cobre! Os trilhos levam a Engrena. As faíscas também.'],
    bio_boreal: ['Planície Boreal! Meu nariz congelou. Eu nem tenho certeza se tenho nariz.'], bio_geleiras: [
      'Picos de Cristal! Algo muito grande dorme lá em cima. Vamos falar baixo. BAIXO!'
    ], bio_pantano: ['Pântano das Lanternas! Não siga as luzinhas. Siga só esta luzinha. Eu.'],
    bio_brasas: [
      'Terras de Brasa! Dica do sistema: o chão que brilha não é seu amigo.'
    ], bio_costa: ['Costa Safira! Eu queria nadar, mas viro vapor.'], bio_umbral: [
      'Terras Umbrais... O Véu está fino como papel aqui. Fica pertinho de mim, tá?'
    ], bio_pilares: ['Pilares do Vento! Se cair, grite. Eu aviso onde fica o chão.'],
    bio_cristal: [
      'Jardins de Cristal! Olha quantos Pips no reflexo! Finalmente uma equipe competente.'
    ], bio_abismo: ['Abismo Rubro. Regra um: não caia. Regra dois: releia a regra um.'], bio_astral: [
      'O Mar Astral... Foi aqui que a Nerine me acendeu. Com um sopro. Eu era só uma faísca.'
    ], bio_eco: [
      'Este lugar parece com o que você me contou. Mas ninguém olha no olho de ninguém. É assim mesmo lá?'
    ],
    nivel: [
      'Ding! Você ficou mais forte. Eu faço o "ding". É parte do serviço.', 'Subiu de nível! Se eu tivesse mãos maiores, batia palmas.'
    ],
    chefe: [
      'Aviso do sistema: ISSO É MUITO GRANDE.', 'Olha o chão! Quando ele brilha vermelho, é aí que NÃO é para ficar!'
    ], chefe_fim: ['Você viu isso?! Eu vi isso! Eu vou contar isso para TODO MUNDO!'],
    baleia: [
      'Uma baleia celeste! Tem até jardim nas costas dela! Será que ela deixa a gente subir?'
    ], queda: ['Aviso do sistema: aquilo era um chão.'], comida: ['Isso cheira tão bem que quase virei chama alta.'],
    segredo: [
      'Psiu... tem um ventinho estranho saindo daqui de perto.', 'Minha cauda está apontando sozinha. Tem alguma coisa escondida por aqui.',
      'Hmm! Cheiro de segredo. É parecido com cheiro de poeira, só que mais convencido.', 'Quem construiu isto escondeu alguma coisa. Eu também esconderia.'
    ],
    rumo: [
      'É por ali! Me siga!', 'O caminho é para lá. Eu tenho certeza. Oitenta por cento.', 'Psiu, a missão mora naquela direção.',
      'Se quiser passear, passeie. Se quiser ser herói, é para lá.'
    ],
  };
  const pipDiz = (ctx, expr, o = {}) => {
    if (!pip || G.t - ultFala < (o.folga ?? 6) || fila || !calmo() || !emLuta() && (letreiro() || !o.luta && G.t - ultFala < ritmo())) return false;
    const L = (PIP_F[ctx] || []).filter(t => !ditas.has(strSeed('pip' + t)));
    if (!L.length) { if (!o.repete) return false; for (const t of PIP_F[ctx]) ditas.delete(strSeed('pip' + t)); return pipDiz(ctx, expr, o); }
    const t = sorteia(L); ditas.add(strSeed('pip' + t)); return falaPip(t, expr);
  };
  const marcaPerto = (t, r, ok) => {
    const P = G.player; let b = null, bd = r * r;
    for (const m of G.world.marcasPerto(P.x, P.z, r, t)) {
      const d = (m.x - P.x) ** 2 + (m.z - P.z) ** 2 + (m.y - P.y) ** 2 * 2; if (d < bd && (!ok || ok(m))) { bd = d; b = m; }
    }
    return b;
  };
  const bichoPerto = (tipo, r) => {
    const P = G.player; return G.ents.list.find(e => e.tipo === tipo && !e.morto && hip(e.x - P.x, e.y - P.y, e.z - P.z) < r) || null;
  };
  const EL = {
    fogo: 'fogo', gelo: 'gelo', raio: 'raio', vento: 'vento', luz: 'luz', sombra: 'sombra', terra: 'terra', agua: 'água', eter: 'éter', veneno: 'veneno'
  };
  const tenho = k => {
    try { return ID[k] !== undefined && G.player.bag.count(k) > 0; } catch (e) { return false; }
  }, noite = () => G.sky && G.sky.night > .5 && G.dim === 0;
  // Dicas: ditas uma vez na vida, só quando a condição é verdadeira agora. luta: pode falar durante a briga · olha: para onde ele aponta
  const DICAS = [
    { k: 'oi', se: () => tJogo > 5, t: 'Oi! Eu sou o Pip, seu guia certificado. O certificado fui eu que desenhei.', x: 'feliz' },
    {
      k: 'andar', se: () => tJogo > 16 && G.player.andou < 5,
        t: () => G.touch ? 'O dedo esquerdo anda, o direito olha em volta. Os meus não fazem nada, são patinhas.' :
          'W, A, S e D andam. O mouse olha. Espaço pula. Eu cuido da parte de ser adorável.'
    },
    {
      k: 'correr', se: () => G.player.andou > 45 && !G.player.corre && G.player.spd > 3,
        t: () => G.touch ? 'Empurre a alavanca até o fim para correr!' : 'Segure Shift para correr! A não ser que esteja admirando a vista. Aí pode andar.'
    },
    {
      k: 'npc', se: () => G.ents.list.some(e => e.npc && hip(e.x - G.player.x, e.z - G.player.z) < 5),
        t: () => `Alguém importante! Chegue perto e aperte ${tc('E')} para conversar. Eu fico calado. Vou tentar.`,
        olha: () => G.ents.list.find(e => e.npc && hip(e.x - G.player.x, e.z - G.player.z) < 6)
    },
    {
      k: 'bau', se: () => marcaPerto('bau', 7), t: 'Um baú! Baús são presentes de pessoas que esqueceram que tinham presentes.', x: 'surpreso',
        olha: () => marcaPerto('bau', 9)
    },
    {
      k: 'viagem', se: () => marcaPerto('viagem', 9),
        t: () =>
          `Pedra de viagem! Encoste nela com ${tc('E')} e ela decora o seu cheiro. Depois é só pedir pelo ${G.touch ? 'mapa' : 'mapa (M)'} para voltar aqui.`,
        olha: () => marcaPerto('viagem', 12)
    },
    {
      k: 'esquiva', luta: 1, se: () => emLuta() && ameacas.some(q => hip(q.x - G.player.x, q.z - G.player.z) < 7),
        t: () => `Inimigo! Aperte ${tc('Q')} para esquivar. Durante a cambalhota nada te acerta. Nem opinião.`, x: 'bravo'
    },
    { k: 'mira', luta: 1, se: () => emLuta() && ameacas.length > 2, t: () => `Muita gente feia! ${tc('T')} trava a mira em um de cada vez.`, x: 'bravo' },
    {
      k: 'pocao', luta: 1, se: () => G.player.hp < G.player.hpMax * .42 && (tenho('pocao_vida') || tenho('pocao_vida_g')),
        t: 'Você tem poção de vida na mochila! Poção guardada não cura ninguém!', x: 'triste'
    },
    {
      k: 'comer', se: () => G.player.hp < G.player.hpMax * .6 && !emLuta() && ['maca', 'pao', 'onigiri', 'carne_assada', 'peixe_assado', 'dango'].some(tenho),
        t: 'Comida cura! Segure um lanche e use. Mastigar é opcional, mas recomendo.'
    },
    {
      k: 'mana', se: () => G.player.mana < G.player.manaMax * .15 && G.player.manaMax > 0,
        t: 'Sua mana acabou. Ela volta sozinha, igual a gato. Ou com poção azul, igual a gato com peixe.'
    },
    {
      k: 'pontos', se: () => (G.player.pontos || 0) > 0,
        t: () => `Você tem ponto de habilidade sobrando! Aperte ${tc('K')} e escolha uma coisa bonita e perigosa.`, x: 'feliz'
    },
    {
      k: 'madeira', se: () => ['carvalho', 'cerejeira', 'pinheiro', 'betula', 'palmeira'].some(tenho) && !tenho('bancada'),
        t: 'Madeira! Com ela dá para montar uma bancada. E com uma bancada, quase todo o resto.'
    },
    {
      k: 'escuro', se: () => noite() && !G.player.swim,
        t: () => tenho('tocha') ? 'Escureceu. Você tem tochas! Sombras odeiam tochas. É recíproco.' :
          'Escureceu! Carvão com graveto vira tocha. Sombra que vê luz dá meia-volta.',
        x: 'surpreso'
    },
    {
      k: 'cama', se: () => noite() && marcaPerto('cama', 14),
        t: () => `Tem uma cama aqui perto! Dormir pula a noite, cura tudo e marca onde você acorda se... você sabe. Se tropeçar.`,
        olha: () => marcaPerto('cama', 14)
    },
    {
      k: 'grupo', se: () => campo.length > 0 && tJogo > 60,
        t: () => `Agora somos um grupo! ${tc('N')} mostra todo mundo e ${tc('O')} troca as ordens: seguir, atacar, esperar ou folga.`, x: 'feliz'
    },
    {
      k: 'presente', se: () => campo.length > 0 && G.player.item && campo.some(e => gostaDe(e.comp, thing(G.player.item.id).key)), t: () => {
        const e = campo.find(q => gostaDe(q.comp, thing(G.player.item.id).key));
        return `Psiu! ${FICHA[e.comp].nome} adora o que você tem na mão. Fique perto e aperte ${tc('E')}. Presente fortalece o laço!`;
      }, x: 'feliz'
    },
    {
      k: 'dupla', se: () => carga >= 1 && prontoPara(), luta: 1, t: () => `A carga da dupla encheu! Aperte ${tc('Y')} perto de um inimigo e segure o queixo!`,
        x: 'surpreso'
    },
    {
      k: 'lava', se: () => [1, 2, 3, 4].some(
        i => { const P = G.player, b = G.world.em(P.x - sen(P.yaw) * i, P.y - .5, P.z - cos(P.yaw) * i); return b > 0 && LIQ[b] === 2; }
      ), t: 'LAVA! Laranja, bonita, péssima para nadar!', x: 'surpreso', luta: 1
    },
    { k: 'fundo', se: () => G.player.under && G.player.air < 5, t: 'Glub! Ar! O ar fica PARA CIMA!', x: 'surpreso', luta: 1 },
    {
      k: 'planador', se: () => tenho('planador') && G.player.y > 90,
        t: 'Lugar alto e um planador na mochila... Pule e segure Espaço no ar. Confia. Eu não caio, mas confia.'
    },
    {
      k: 'capivara', se: () => bichoPerto('capivara', 10), t: 'Uma capivara com uma laranja na cabeça. Não faça perguntas. Apenas respeite.', x: 'feliz',
        olha: () => bichoPerto('capivara', 12)
    },
    {
      k: 'cervo', se: () => bichoPerto('cervo_lume', 14), t: 'Um cervo-lume! Devagar... eles só chegam perto de quem não tem pressa.',
        olha: () => bichoPerto('cervo_lume', 16)
    },
    {
      k: 'gosma', se: () => bichoPerto('gosma', 11), t: 'Gosma à vista! Molenga, saltitante e com uma opinião horrível sobre joelhos.', luta: 1,
        olha: () => bichoPerto('gosma', 13)
    },
    {
      k: 'selo', se: () => marcaPerto('selo', 10), t: 'Sente isso? É a pedra de um selo. Seis delas seguram o Véu. Eu fico todo arrepiado.', x: 'surpreso',
        olha: () => marcaPerto('selo', 12)
    },
    {
      k: 'portal', se: () => marcaPerto('portal', 14), t: 'Um portal! Do outro lado é outro mundo. Leve poção, coragem e um lanche.', x: 'surpreso',
        olha: () => marcaPerto('portal', 16)
    },
    {
      k: 'loja', se: () => marcaPerto('loja', 5) && G.player.moedas > 20, t: 'Uma loja! Suas moedas estão pulando de alegria. Ou são meus ouvidos.',
        olha: () => marcaPerto('loja', 7)
    },
    { k: 'cheia', se: () => G.player.bag.s.every(s => s), t: 'Sua mochila está cheia! Se eu couber em cima, é porque transbordou.' },
    {
      k: 'armadura', se: () => G.player.bag.s.some(
        s => s && ITEMS[s.id] && ITEMS[s.id].tipo === 'armadura' && !G.player.equip[ITEMS[s.id].parte]
      ), t: () => `Você está carregando uma armadura em vez de vestir! Abra a mochila${G.touch ? '' : ' (Tab)'} e vista. Fica melhor em você do que na bolsa.`
    },
    { k: 'mapa', se: () => tJogo > 150 && G.dim === 0, t: () => `Perdido? Eu nunca. Mas ${tc('M')} abre o mapa, só para você conferir que eu tenho razão.` },
    { k: 'camera', se: () => tJogo > 230 && !G.touch, t: 'Aperte V para mudar a câmera. O seu melhor ângulo é o esquerdo. Eu fico nele.' },
    {
      k: 'grifo', se: () => marcaPerto('veiculo', 9),
        t: () => `Dá para montar nisso! ${tc('B')} chama o que for seu. Cinto de segurança ainda não foi inventado.`, x: 'surpreso',
        olha: () => marcaPerto('veiculo', 12)
    },
    {
      k: 'chuva', se: () => typeof Clima !== 'undefined' && Clima.tipo === 'tempestade',
        t: 'Trovoada! Raio dá mais trabalho a quem está molhado. Vale para eles também. Pense nisso.'
    },
  ];
  function dica() {
    if (!pip || !calmo() || fila || G.t - ultFala < 5 || G.t - ultPip < 16 || G.flags.semDicas) return false; const lut = emLuta();
    if (!lut && (letreiro() || G.t - ultFala < ritmo() || G.t - ultPip < 22)) return false;
    if (lut) for (const q of ameacas) {
      const fr = q.def.fraco && Object.entries(q.def.fraco).sort((a, b) => b[1] - a[1])[0], k = 'fraco:' + q.tipo;
      if (fr && fr[1] > 1 && EL[fr[0]] && dicas.has('esquiva') && !dicas.has(k)) {
        dicas.add(k); olhaPip(q, 5); return falaPip(`${q.nome || q.def.nome}: ponto fraco, ${EL[fr[0]]}. De nada!`, 'bravo');
      }
    }
    for (const d of DICAS) {
      if (dicas.has(d.k) || (lut && !d.luta)) continue; let ok = false; try { ok = d.se(); } catch (e) {} if (!ok) continue; dicas.add(d.k);
      if (d.olha) { const o = d.olha(); if (o) olhaPip(o, 6); } return falaPip(typeof d.t === 'function' ? d.t() : d.t, d.x);
    }
    const s = !lut && marcaPerto('segredo', 13, m => !achados.has(m.id));
    if (s && abs(s.y - G.player.y) < 9 && G.t - ultPip > 25) { achados.add(s.id); olhaPip(s, 9); return pipDiz('segredo', 'surpreso', { repete: 1 }); }
    return false;
  }
  function olhaPip(p, s) { pipOlha = p; pipOlhaAte = G.t + s; }
  // Coisas que chamam a atenção dele mesmo sem fala
  function curioso() {
    if (G.t < pipOlhaAte || !pip) return; const P = G.player; let b = null, bv = 0;
    const ve = (o, v, r) => { const d = hip(o.x - P.x, o.y - P.y, o.z - P.z); if (d < r && v * (1 - d / r) > bv) { bv = v * (1 - d / r); b = o; } };
    for (const e of G.ents.list) if (e !== pip && !e.comp && e.tipo !== 'item') ve(
      e, { baleia: 3, borboleta: .7, dragao_longo: 3, capivara: 1.2, raposa: 1.4, lebre_lume: 1, cervo_lume: 1.3 }[e.tipo] || (e.npc ? .9 : .25),
      e.tipo === 'baleia' || e.tipo === 'dragao_longo' ? 160 : 13
    );
    for (const t of ['bau', 'segredo', 'portal', 'selo', 'viagem']) { const m = marcaPerto(t, 11); if (m) ve(m, 1.1, 14); }
    if (b && Math.random() < .5) olhaPip(b, rnd(2, 5)); else pipOlhaAte = G.t + rnd(1, 3); }
  const iaPip = Reg.bicho.pip && Reg.bicho.pip.ia;
  function guia(e, dt) {
    const P = G.player, s = sen(P.yaw), c = cos(P.yaw), t = G.t, pri = !G.cam3; let l = -.78, a = .05, h = 1.62;
    if (pri) { l = -.8; a = -1.7; h = 1.3; } else if (emLuta()) { l = -1; a = .3; h = 1.95; }
    const pv = Math.min(.24, .24 * (P.spd || 0) / 6 + .02), vx = P.vx || 0, vz = P.vz || 0;
    let B = [P.x + c * l + s * a + vx * pv, P.y + h + sen(t * 1.7) * .08 + sen(t * .63) * .05, P.z - s * l + c * a + vz * pv];
    const o = t < pipOlhaAte && pipOlha && !pipOlha.fora ? pipOlha : null;
    if (guiando > t && rumoAlvo) {
      const x = rumoAlvo.x - P.x, z = rumoAlvo.z - P.z, d = hip(x, z) || 1, r = Math.min(3.6, d * .5);
      B = [P.x + x / d * r, P.y + 1.5 + sen(t * 3) * .15, P.z + z / d * r];
      if (Math.random() < dt * 22) Fx.parte({
        x: e.x + rnd(-.1, .1), y: e.y + .2, z: e.z + rnd(-.1, .1), vx: x / d * 3.4, vz: z / d * 3.4, vy: .2, vida: .9, tam: .2, tam2: 0, cel: 'brilho',
        cor: [.5, .95, 1], soma: 1, nucleo: 1
      });
    }
    else if (o && !emLuta() && (P.spd || 0) < 5) {
      const x = o.x - e.x, y = o.y + (o.h || 1) * .5 - e.y, z = o.z - e.z, d = hip(x, y, z) || 1, r = Math.min(1.1, d * .3); B[0] += x / d * r;
      B[1] += clamp(y / d * r, -.4, .7); B[2] += z / d * r;
    }
    e.alvoPos = B; e.falando = e.falaAte > t;
    const x = e.exprFala || (P.morto ? 'triste' : P.hp < P.hpMax * .25 && !P.morto ? 'triste' : emLuta() ? 'bravo' : tParado > 75 ? 'dorme' : 'normal');
    e.expr = e.falando && x === 'normal' ? 'fala' : x; const yaw0 = e.yaw; iaPip(e, dt, G);
    const pt = guiando > t ? rumoAlvo : o;
    if (pt && hip(e.vx, e.vz) < 2.4) { e.yaw = yaw0 + angDif(Math.atan2(-(pt.x - e.x), -(pt.z - e.z)), yaw0) * (1 - Math.exp(-dt * 6)); }
  }
  function nascePip() {
    if (!iaPip) return; const P = G.player; pip = G.ents.cria('pip', P.x - cos(P.yaw), P.y + 1.6, P.z + sen(P.yaw), { segue: true, escala: .74 });
    pip.def = { ...Reg.bicho.pip, ia: guia }; Grupo.pip = pip; Fx.solta('estrela', pip.x, pip.y, pip.z, { cor: [.5, .95, 1], n: .8 });
  }
  // Pip mostra o caminho da missão quando o jogador passa um bom tempo sem chegar mais perto
  let rumoAlvo = null, tRumo = 0;
  function verRumo(dt) {
    let r = null; try { r = typeof Historia !== 'undefined' && Historia.rastreada && Historia.rastreada(); } catch (e) {} const a = r && r.alvo;
    if (!a || (a.dim !== undefined && a.dim !== G.dim && DIM[a.dim] !== G.dim)) { rumoAlvo = null; semRumo = 0; return; }
    const P = G.player, d = hip(a.x - P.x, a.z - P.z), k = r.chave + '|' + r.texto; if (k !== chaveRumo) { chaveRumo = k; melhorD = d; semRumo = 0; }
    rumoAlvo = a; if (d < melhorD - 8) { melhorD = d; semRumo = 0; } else if (!emLuta()) semRumo += dt;
    if (d > 28 && semRumo > 45 && G.t - tRumo > 95 && calmo() && !fila && G.t - ultFala > 6) {
      tRumo = G.t; guiando = G.t + 7; melhorD = d; semRumo = 0; if (!pipDiz('rumo', 'feliz', { repete: 1 })) return;
    }
  }

  // ============================== comentários sobre o que acontece ==============================
  const auto = () => !G.test || G.forcaCena; let tPapo = 70, mortes = 0, tVida = -99, tNivel = -999, eraNoite = null, tAmb = 0, tBaleia = 0;
  const cidades = new Set();
  const comentaOuPip = (ctx, o = {}) => {
    const p = Math.random() < (campo.length ? .22 : 1); return (p && pipDiz(ctx, o.expr, o)) || comenta(ctx, o) || (!campo.length && pipDiz(ctx, o.expr, o));
  };
  Bus.on(
    'bioma',
    b => {
      if (!G || !G.ready || !BIOMAS[b] || !auto()) return;
      insiste(4.5, () => G.bio !== b || emLuta() || comentaOuPip('bio_' + BIOMAS[b].key, { folga: 6 }));
    }
  );
  Bus.on(
    'clima',
    n => {
      if (!G || !auto()) return; const c = { chuva: 'chuva', tempestade: 'tempestade', neve: 'neve', nevasca: 'neve' }[n];
      if (c) insiste(6, () => G.dim !== 0 || comentaOuPip(c, { folga: 10 }));
    }
  );
  Bus.on(
    'chefe',
    (e, s) => {
      if (!G) return;
      if (s === 'inicio') { depois(1.6, () => comenta('chefe', { luta: 1, folga: 0 }) || pipDiz('chefe', 'surpreso', { folga: 0 })); } else if (s === 'fim') {
        for (const c of campo) ganha(c.comp, 8); insiste(6, () => comentaOuPip('chefe_fim', { luta: 1, folga: 1, expr: 'feliz' }));
      }
    }
  );
  Bus.on(
    'morreu',
    (q, de) => {
      if (!G || !q || !(q.time === 'monstro' || q.time === 'chefe')) return; const P = G.player; if (hip(q.x - P.x, q.z - P.z) > 36) return;
      if (prontoPara()) carga = Math.min(1, carga + (q.time === 'chefe' ? .5 : .045));
      if (de === P || de && de.comp) { mortes++; for (const c of campo) ganha(c.comp, .35); }
    }
  );
  Bus.on(
    'feriu',
    (q, g) => {
      if (!G || !g || !g.de) return; const P = G.player;
      if (g.de === P) {
        if (viva(q)) { ultimoDoJogador = q; tUltimo = G.t; }
        if (typeof RPG === 'undefined' && q._marca > G.t && g.tipo !== 'marca' && q.hp > 0) G.ents.fere(q, { dano: g.dano * .25, de: P, tipo: 'marca' });
      }
      if ((g.de === P || g.de.comp) && g.tipo !== 'dupla' && prontoPara()) {
        const c0 = carga; carga = Math.min(1, carga + (g.de === P ? .014 : .005));
        if (c0 < 1 && carga >= 1) {
          Bus.emit('dupla', prontoPara().comp, 'pronta'); const e = prontoPara(); Fx.solta('estrela', e.x, e.y + 2, e.z, { cor: FICHA[e.comp].rgb, n: .8 });
        }
      }
    }
  );
  Bus.on(
    'jogador-ferido',
    g => {
      if (!G) return; const P = G.player; if (g && g.tipo === 'queda') { depois(.8, () => comentaOuPip('queda', { folga: 1, luta: 1 })); return; }
      if (prontoPara()) carga = Math.min(1, carga + .012);
      if (P.hp > 0 && P.hp < P.hpMax * .32 && G.t - tVida > 24) { tVida = G.t; comenta('*vida_baixa', { luta: 1, folga: .8 }); }
    }
  );
  Bus.on(
    'nivel',
    () => {
      if (!G) return; for (const e of campo) ajusta(e, true);
      if (G.t - tNivel > 150) { tNivel = G.t; insiste(5, () => !auto() || comentaOuPip('nivel', { folga: 3, expr: 'feliz' }), 8); }
    }
  );
  Bus.on('comeu', () => { if (G && auto()) comentaOuPip('comida', { prob: .35, folga: 8 }); });
  Bus.on(
    'quebrou',
    (x, y, z, b) => {
      if (!G || !auto() || !BLOCKS[b]) return; if (BLOCKS[b].tronco) comenta('colheita', { prob: .12, folga: 14 });
      else if (/^veio_(?!carvao|cobre)/.test(BLOCKS[b].key)) comenta('minera', { prob: .35, folga: 14 });
    }
  );
  Bus.on('montou', () => { if (G) depois(5, () => { if (campo.some(e => e.voando || e.emPlat)) comenta('voo', { folga: 5 }); }); });
  Bus.on(
    'renasceu',
    () => {
      if (!G) return; ameacas = []; tLuta = 0; for (const e of campo) { e.caido = 0; e.time = 'aliado'; e.hp = e.hpMax; e.alvo = null; aparece(e, true); }
    }
  );
  Bus.on(
    'dimensao',
    () => {
      trilha.length = 0; baseTr = 0; for (const e of campo) { e.cam = e.pega = e.trilho = null; e.canto = null; e.emPlat = null; e.voando = 0; e.posto = null; }
      if (ordem === 'espera') { ordem = 'segue'; Grupo.ordemAtual = ordem; } if (Grupo.plataforma) Grupo.plataforma = null;
    }
  );
  // Chegou por portal ou pedra de viagem: cada um no seu lugar, em chão firme, em vez de todos em cima do jogador
  for (const ev of ['viajou', 'carregou']) Bus.on(ev, () => { if (G && G.ready) for (const e of campo) if (!e.abordo && !e.emPlat) aparece(e, true); });
  Bus.on('dia', () => { if (G) for (const e of campo) ganha(e.comp, 1.5); });
  // Depois de um capítulo, quando a poeira baixa, o grupo conversa sobre o que viveu
  Bus.on('missao', (k, s) => {
    if (!G || s !== 'feita' || !auto() || !REACAO[k]) return; const R = REACAO[k];
    depois(7, () => naVez(() => {
      const L = campo.filter(e => R[e.comp] && !(e.caido > 0) && !e.oculto).sort(() => Math.random() - .5).slice(0, R.n || 2).map(e => [e.comp, R[e.comp]]);
      if (R.pip) L.push(['pip', R.pip, 'normal']); if (L.length) conversa(L);
    }));
  });
  function noLugar(P) {
    for (const o of G.world.obras.values()) {
      const L = LUGAR[o.key], r = L && (o.r || (Reg.obra[o.key] || {}).r || 16) + 10;
      if (!L || achados.has('l:' + o.key) || hip(o.x - P.x, o.z - P.z) > r || abs(o.y - P.y) > 40) continue;
      if (emLuta() || fila || letreiro() || G.t - ultFala < 6) return; achados.add('l:' + o.key); olhaPip({ x: o.x, y: o.y + 3, z: o.z }, 6);
      const q = L.filter(([k]) => k === 'pip' ? pip : em(k) && !em(k).oculto), c = q.length > 1 && Math.random() < .7 ? q.filter(([k]) => k !== 'pip') : q;
      if (c.length) fala(...sorteia(c)); return;
    }
  }
  function ambiente(dt) {
    const P = G.player; if (!auto() || !calmo()) return; const n = noite(); noLugar(P);
    if (eraNoite !== null && n !== eraNoite && G.dim === 0) insiste(rnd(3, 9), () => noite() !== n || comentaOuPip(n ? 'noite' : 'manha', { folga: 8 }));
    eraNoite = n;
    if (!emLuta() && mortes >= 3) { mortes = 0; comenta('*vitoria', { folga: 3, prob: .7 }); } else if (!emLuta() && G.t - tUltimo > 12) mortes = 0;
    if (G.dim === 0) for (const l of Atlas.lugares(G.world.seed, 0)) if (
      l.reino && !cidades.has(l.key) && hip(l.x - P.x, l.z - P.z) < l.r * .75 && (!l.aereo || P.y > 160)
    ) {
      cidades.add(l.key); for (const e of campo) ganha(e.comp, 1); insiste(6, () => comenta('cidade_' + l.reino, { folga: 4, outra: 'cidade_outra' }));
    }
    if (G.t - tBaleia > 60) {
      const b = G.ents.list.find(e => e.tipo === 'baleia' && hip(e.x - P.x, e.z - P.z) < 190);
      if (b) {
        const q = projeta(b.x, b.y, b.z);
        if (q && q.d > 0 && q.x > 0 && q.x < innerWidth && q.y > 0 && q.y < innerHeight) {
          tBaleia = G.t; olhaPip(b, 8); for (const c of campo) { c.olhaAte = G.t + 7; c.olhaPt = b; } comentaOuPip('baleia', { folga: 5, expr: 'surpreso' });
        }
      }
    }
    if (tParado > 38 && G.t - ultFala > 34) comentaOuPip('parado', { folga: 30 });
    if (campo.some(e => e.swim) && Math.random() < .06) comenta('nada', { folga: 12, quem: campo.find(e => e.swim).comp });
    tPapo -= dt;
    if (tPapo < 0 && !emLuta() && !fila && G.t - ultFala > 12 && campo.length > 1) {
      const L = PAPOS.filter((p, i) => !ditas.has(9e5 + i) && p.de.every(k => em(k) && !em(k).caido && !em(k).oculto) && (!p.noite || n));
      const p = L.length ? sorteia(L) : null; tPapo = p ? rnd(95, 170) : 60;
      if (p) { ditas.add(9e5 + PAPOS.indexOf(p)); conversa(p.f.map(([i, t]) => [p.de[i], t])); for (const k of p.de) ganha(k, .5); }
    }
  }

  // ============================== interação ==============================
  function provedor(g, P) {
    const L = [];
    for (const e of campo) {
      if (e.oculto) continue; const it = P.item && thing(P.item.id), gosta = it && gostaDe(e.comp, it.key), cd = e.caido > 0;
      if (!cd && !gosta && typeof Historia !== 'undefined') continue;
      L.push({
        rotulo: cd ? 'Ajudar a levantar' : gosta ? 'Dar ' + it.name : 'Conversar', nome: FICHA[e.comp].nome, x: e.x, y: e.y + (cd ? .4 : 1.1), z: e.z,
        ent: e, raio: 3.1, prio: cd ? 6 : gosta ? 1 : -1, usa: () => cd ? levanta(e, .6, true) : gosta ? presente(e.comp, it.key) : papo(e)
      });
    }
    return L;
  }
  const RESPOSTAS = {
    lyra: [
      'Às ordens! Ou só batendo papo? Também sou boa nisso!', 'Meu escudo tem trinta e dois amassados. Quer que eu conte a história de cada um?',
      'Hoje eu não caí nenhuma vez! ... O dia ainda não acabou, eu sei.'
    ],
    kaede: ['Hm?', 'Se for para dividir comida, sente-se.', 'Estou ouvindo. E mastigando.'], tobias: [
      'Rápido, segura este fio! Brincadeira! Não segura!', 'O Parafuso disse oi. Disse "bip", mas com intenção.',
      'Você sabia que noventa por cento das minhas invenções não explodiram HOJE?'
    ],
    nyx: [
      'Você está na minha luz. Fique. Faz sombra.', 'Se é carinho na orelha, a fila está fechada.',
      'O que foi? Estava ocupada não fazendo nada. É um trabalho minucioso.'
    ], soren: ['Chegue mais. Como está esse coração?', 'Já bebeu água hoje? Não responda. Beba.', 'Eu estava ouvindo o vento. Ele também gosta de você.']
  };
  function papo(e) {
    const k = e.comp;
    try {
      if (typeof Historia !== 'undefined' && Historia.conversa && (Reg.npc[k] && Reg.npc[k].dialogo || Reg.dialogo[k])) return Historia.conversa(k);
    } catch (x) { console.error('conversa ' + k, x); }
    if (G.t - (e.tPapo || -9) < 4) return; e.tPapo = G.t; fala(e, linha(k, 'parado') || sorteia(RESPOSTAS[k])); if (!e.ato) age(e, 'acena', 1.2, null);
    if (hoje[k] !== G.dias) { hoje[k] = G.dias; ganha(k, 1); }
  }

  // ============================== ligações com o jogo ==============================
  function limpa() {
    campo.length = 0; for (const k in laco) delete laco[k]; for (const k in presentes) delete presentes[k]; conhecidos = Grupo.conhecidos = [];
    ordem = Grupo.ordemAtual = 'segue'; pip = Grupo.pip = null; robo = null; dupla = null; fila = null; bolha = null; carga = 0; tJogo = 0; tParado = 0;
    tLuta = 0; mortes = 0; tPapo = 70; eraNoite = null; pendente = null; ameacas = []; ultFala = ultPip = -99; tNivel = -999; ditos = [];
    Grupo.plataforma = null;
    tarefas.length = tiros.length = trilha.length = vez.length = zonas.length = 0; baseTr = 0; for (const s of [ditas, dicas, achados, cidades]) s.clear();
    for (const b of baloes) b.el.remove(); baloes.length = 0; if (corteEl) corteEl.className = '';
  }
  Reg.sistema.push({ nome: 'companheiros', ordem: 62,
    inicia(g) {
      G = g; ouveAvisos(); const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); caixaB = document.createElement('div');
      caixaB.id = 'baloes'; document.body.append(caixaB); corteEl = document.createElement('div'); corteEl.id = 'corte-dupla';
      corteEl.innerHTML = '<div class="cd-faixa"><div class="cd-risco"></div><img class="cd-eu" alt=""><img class="cd-par" alt=""></div><h3></h3>';
      document.body.append(corteEl);
      if (typeof Interacao !== 'undefined' && Interacao.provedor) Interacao.provedor(provedor);
    },
    novo(g) { G = g; limpa(); },
    salva() {
      return {
        con: conhecidos, campo: [...campo.map(e => e.comp), ...(pendente || []).map(q => q.k)], laco: { ...laco },
          ordem: ordem === 'espera' ? 'segue' : ordem, ditas: [...ditas], dicas: [...dicas],
        ach: [...achados].filter((v, i, L) => i > L.length - 80 || String(v).startsWith('l:')), cid: [...cidades], pre: { ...presentes }, carga, tJogo
      };
    },
    carrega(g, s) {
      conhecidos = Grupo.conhecidos = (s.con || []).filter(k => FICHA[k]); Object.assign(laco, s.laco || {}); ordem = Grupo.ordemAtual = s.ordem || 'segue';
      pendente = (s.campo || []).filter(k => FICHA[k]).slice(0, 3).map(k => ({ k, salvo: 1 })); if (!pendente.length) pendente = null;
      for (const [S, L] of [[ditas, s.ditas], [dicas, s.dicas], [achados, s.ach], [cidades, s.cid]]) for (const v of L || []) S.add(v);
      Object.assign(presentes, s.pre || {}); carga = s.carga || 0; tJogo = s.tJogo || 0;
    },
    atualiza(g, dt) {
      if (!G.ready || G.state === 'titulo') return; const P = G.player; tJogo += dt; vezCam -= dt;
      if (pendente && (G.state === 'jogo' || pendente[0].salvo)) {
        const L = pendente; pendente = null;
        for (const q of L) if (campo.length < 3 && !em(q.k)) { if (q.salvo) cria(q.k, true); else chega(q.k, q.quieto, q.conv); }
      }
      if (!pip && !G.flags.semPip) nascePip(); if (pip && G.flags.semPip) { pip.fora = true; pip = Grupo.pip = null; }
      const v = hip(P.vx, P.vz);
      if (v > .6) {
        rumo += angDif(Math.atan2(-P.vx, -P.vz), rumo) * (1 - Math.exp(-dt * 2.2)); tParado = 0;
      } else { if (tParado <= .9 && tParado + dt > .9) nParado++; tParado += dt; }
      if (emLuta()) tParado = Math.min(tParado, .5); if (G.state !== 'jogo') tParado = Math.min(tParado, 2);
      const u = trilha[trilha.length - 1];
      if ((P.was || P.swim) && (!u || hip(u[0] - P.x, u[1] - P.y, u[2] - P.z) > .8)) {
        if (u && hip(u[0] - P.x, u[1] - P.y, u[2] - P.z) > 9) { baseTr += trilha.length; trilha.length = 0; } trilha.push([P.x, P.y, P.z]);
        if (trilha.length > 90) { trilha.shift(); baseTr++; }
      }
      if ((tAmeaca -= dt) < 0) { tAmeaca = .25; verAmeacas(); } if (tLuta > 0 && !ameacas.length) tLuta -= dt;
      for (const q of ameacas) {
        if (q._prov) { if (q._prov.t < G.t || q._prov.e.caido > 0) q._prov = null; else q.alvo = q._prov.e; }
        if (q._preso > G.t) { q.vx = q.vz = 0; q.est = 'parado'; q.cd = Math.max(q.cd, .4); } else if (q._lento > G.t) { q.vx *= .93; q.vz *= .93; }
      }
      for (let i = tarefas.length - 1; i >= 0; i--) if ((tarefas[i].t -= dt) <= 0) {
        const f = tarefas[i].fn; tarefas.splice(i, 1); try { f(); } catch (e) { console.error('companheiros, tarefa', e); }
      }
      andaTiros(dt); andaFila(dt); if ((tVez -= dt) < 0) { tVez = .5; andaVez(); }
      if (bolha && (bolha.t -= dt) <= 0) { if (bolha.d) bolha.q.defesa -= bolha.d; bolha = null; }
      if (G.t % .5 < dt) { for (let i = campo.length - 1; i >= 0; i--) if (campo[i].fora) campo.splice(i, 1); }
      const f = prontoPara(), D = Grupo._du;
      if (f) { D.quem = f.comp; D.nome = FICHA[f.comp].dupla; D.carga = carga; D.pronto = carga >= 1; Grupo.dupla = D; } else Grupo.dupla = null;
      if (dupla) { P.vx = P.vz = 0; G.semAcao = true; } else if (Grupo._trava) { Grupo._trava = false; G.semAcao = false; } if (dupla) Grupo._trava = true;
    },
    desenha(g, R, cam) {
      for (const q of ameacas) if (q._marca > G.t && viva(q)) {
        const c = Fx.cel.losango, s = (.42 + .05 * sen(G.t * 9)) * (q.h > 3 ? 2 : 1), x = q.x - cam[0], y = q.y + q.h * (+q.escala || 1) + .55 - cam[1],
          z = q.z - cam[2];
        R.letreiro(x, y, z, s * 1.5, s * 1.5, c, [2.2, .5, .8, .9], true, G.t * 1.6);
        R.letreiro(x, y, z, s * .7, s * .7, c, [2.4, 1.6, 1.8, 1], true, -G.t * 2);
      }
      if (bolha) {
        const q = bolha.q, k = Math.min(1, bolha.t * 2) * (.32 + .05 * sen(G.t * 5)), c = Fx.cel.bolha;
        R.letreiro(q.x - cam[0], q.y + .95 - cam[1], q.z - cam[2], 2.7, 2.7, c, [.5 * k * 2, 1 * k * 2, 1.1 * k * 2, k], true, G.t * .3);
      }
    },
    hud(g, dt) {
      if (G.state === 'titulo') { if (caixaB.childElementCount) { for (const b of baloes) b.el.remove(); baloes.length = 0; } return; } andaBaloes(dt);
    },
    devagar(g, dt) {
      if (!G.ready || G.state === 'titulo' || !calmo()) return; lentoT = (lentoT + 1) % 4;
      if (auto()) { if (lentoT === 0) dica(); else if (lentoT === 2) verRumo(dt * 4); } if (lentoT === 1) curioso(); else if (lentoT === 3) ambiente(dt * 4);
    },
    controla() { return !!dupla; }, camera(g, dt) { return dupla ? camDupla(dt) : null; }, saiDim() {
      fimDupla(); fila = null; if (bolha) { if (bolha.d) bolha.q.defesa -= bolha.d; bolha = null; }
    },
    tecla(g, k) {
      if (G.state !== 'jogo') return false; if (k === 'KeyY') { usaDupla(); return true; }
      if (k === 'KeyO' && campo.length) { const L = ['segue', 'ataca', 'espera', 'solto']; daOrdem(L[(L.indexOf(ordem) + 1) % 4]); return true; }
      if (k === 'KeyE' && typeof Interacao === 'undefined') {
        const P = G.player; let b = null, bd = 9e9;
        for (const f of Grupo.provedores) for (const c of f(G, P) || []) {
          const d = hip(c.x - P.x, c.y - P.y - 1, c.z - P.z) - (c.prio || 0) * .4; if (d < (c.raio || 3) && d < bd) { bd = d; b = c; }
        }
        if (b) { b.usa(G); return true; }
      }
      return false;
    } });
  // Assume o corpo do jogador com estes campos de anim (ou devolve o controle, com null)
  function veste(o) {
    const P = G.player, a = P.anim || (P.anim = {}); if (!o) { if (P._veste) { P._veste = 0; P.animDono = false; } return; } P._veste = 1; P.animDono = true;
    Object.assign(
      a, { mov: 'parado', vel: 0, vy: 0, acao: undefined, k: undefined, olhaY: 0, olhaP: 0, expr: undefined, falando: undefined, menu: undefined }, o
    );
  }
  // No golpe em dupla o corpo do jogador também entra na coreografia: gira em volta do alvo e volta para onde estava
  Reg.sistema.push({ nome: 'dupla-corpo', ordem: 97, atualiza() {
    const D = dupla, P = G && G.player;
    if (!D) {
      if (P && P._dup) { const q = P._dup; P._dup = null; P.x = q.x; P.y = q.y; P.z = q.z; veste(null); G.cam3 = q.cam3; P.vx = P.vy = P.vz = 0; } return;
    }
    if (!P._dup) { P._dup = { x: P.x, y: P.y, z: P.z, cam3: G.cam3 }; if (!G.cam3) G.cam3 = 1; } const t = D.t - .98;
    let acao = 'conjura', k = clamp(D.t * .45, 0, .42);
    if (t > 0) {
      const i = Math.floor(t / .3), w = D.yaw + PI * .5 + i * 2.2; acao = 'golpe' + (i % 3 + 1); k = clamp((t - i * .3) / .34, 0, 1);
      if (D.t < 2.3) { P.x = D.x - sen(w) * 2.1; P.z = D.z - cos(w) * 2.1; P.y = D.y; P.yaw = Math.atan2(-(D.x - P.x), -(D.z - P.z)); } else {
        P.x = P._dup.x; P.y = P._dup.y; P.z = P._dup.z; P.yaw = D.yaw; acao = 'vitoria'; k = clamp((D.t - 2.3) * 1.4, 0, 1);
      }
    }
    veste({ acao, k, expr: 'determinado' }); P.corpoYaw = P.yaw; P.vy = 0; } });

  return {
    membros: campo, conhecidos, laco, ficha: FICHA, niveis: NIVEIS_LACO, pip: null, dupla: null, _du: { tecla: 'KeyY' }, plataforma: null,
      ordemAtual: 'segue', ordens: ORDENS, provedores: [provedor], entra, sai, ordem: daOrdem, em, fala, conversa, insiste,
        silencio: () => calmo() && !letreiro() && !fila, balao, presente, gostaDe, ganha,
      ganhaLaco: ganha, nivelLaco, usaDupla,
    chao, andavel, caminho, projeta, veste, aparece, levanta, comenta, falaPip, olhaPip, depois, get emLuta() { return emLuta(); },
      get ameacas() { return ameacas; }, get carga() { return carga; }, set carga(v) { carga = clamp(v, 0, 1); }, get parafuso() { return robo; },
    esconde(v) {
      escondido = v; for (const e of campo) e.oculto = !!v; if (pip) pip.oculto = !!v; if (robo) robo.oculto = !!v;
    }, falas: FALAS, papos: PAPOS, dicas: DICAS, _corpo: corpo
  };
})();
