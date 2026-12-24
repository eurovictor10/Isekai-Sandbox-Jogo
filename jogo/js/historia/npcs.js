// Isekai Sandbox — habitantes: personagens com nome, povo sorteado pelas marcas 'npc', falas do dia a dia, balões e sinais.
'use strict';
(() => {
/* Reg.npc.chave = { nome, titulo, reino, visual: 'pronto' | objeto, voz 0..1, papel, loja, dialogo: apresentação (1ª conversa),
     cargo: { l: lugar, papel | quem, perto: [x, z] }   assume a marca 'npc' mais próxima daquele ponto local
     posto(G) → { l, x, y, z, olha } | null             ou fica num ponto escolhido conforme a história
     visita(G) → igual a posto, só enquanto durar (reunião, festa); fora disso vale o cargo ou a marca
     oi: [ 'texto' | ['condição', 'texto'] ],  papo: [ ['pergunta', 'dialogo', 'condição'?] ] } */
const gente = (gen, altura, pele, est, cor, cor2, olho, iris, roupa, cores, extra = 'nenhum', mais = {}) =>
  ({ genero: gen, altura, pele, cabelo: { estilo: est, cor, cor2 }, olhos: { estilo: olho, cor: iris }, extra, roupa, cores, armadura: {}, ...mais });
const npc = (k, d) => { Reg.npc[k] = { voz: .5, ...d }; };
const F = k => Historia.estado(k) === 'feita', A = k => Historia.estado(k) === 'ativa', emGrupo = k => Historia.conhece(k);
// quem já entrou e ficou de fora descansa na guilda
const BANCO = { lyra: [-40, 8, 9], kaede: [-36, 8, 8], tobias: [-43, 8, 10], nyx: [-44, 8, 7], soren: [-45, 8, 11] };
// Na véspera, os sete reinos cabem numa sala: cada um fica num ponto em volta do trono (deslocamento a partir de Hélia)
const reuniao = (x, z) => () => { if (!A('p20_umbral') || Historia.estadoSalvo.m.p20_umbral.i > 0) return null; const l = Historia.lugar('alvorada'),
  h = marcas.find(m => m.quem === 'rainha_helia'); if (!h || Historia.acha('rainha_helia') === null) return null;
  return { l: 'alvorada', x: h.x - l.x - .5 + x, y: h.y - Historia.yDe(l) - 3, z: h.z - l.z - .5 + z, olha: x < 0 ? -1.2 : 1.2 }; };
const descansa = k => { const b = BANCO[k]; return { l: 'alvorada', x: b[0], y: b[1], z: b[2], olha: -1.57 }; };

// ================= 1. companheiros e protagonistas =================
npc('pip', { nome: 'Pip', titulo: 'Voz do Sistema, em tese', voz: .98, papel: 'guia',
  oi: ['Notificação: você olhou para mim. Recompensa: eu olhando de volta.', 'Se está perdido, eu também. Mas eu flutuo, então perco com estilo.',
    ['noite', 'Aviso do sistema: está escuro. Sugestão do sistema: não gostei.'],
    ['chuva', 'Raposa molhada pesa o dobro. Eu pesava nada. Agora peso dois nadas.'], ['selos:3', 'Três letras já! Em mais três eu aprendo a soletrar.'],
      ['ato:4', 'Eu fui feito para guiar gente até aqui. Ninguém me disse o que vem depois de "até aqui".']],
  papo: [['O que é você, afinal?', 'pip_origem'], ['Tem algum conselho?', 'pip_dica'], ['Você conhecia o Rei?', 'pip_rei', 'feita:p19_confissao']] });
npc('lyra', { nome: 'Lyra', titulo: 'Escudeira de Solária', reino: 'solaria', visual: 'lyra', dialogo: 'lyra_ola', voz: .7, papel: 'companheiro',
  posto: () => emGrupo('lyra') ? descansa('lyra') : F('p02_estrada') ? { l: 'alvorada', x: -40, y: 8, z: 1, olha: 1.57 } : A('p02_estrada')
    && Historia.estadoSalvo.m.p02_estrada.i > 1 ? { l: 'alvorada', x: 3, y: 1, z: 94, olha: 3.14 } : { l: 'alvorada', x: 10, y: 1, z: 213, olha: 3.14 },
  oi: ['Pronta! Espada, escudo, lanche. Nessa ordem de importância, dependendo da hora.', 'Eu ouvi um barulho ali. Era eu.',
    ['noite', 'Turno da noite é o melhor. Ninguém vê quando eu tropeço.'], ['feita:c_lyra2', 'O escudo do Caled range quando chove. Ele também rangia.'],
    ['ato:4', 'Estou com medo. Queria te contar antes de ficar corajosa de novo.']],
  papo: [['Por que você quis ser escudeira?', 'lyra_porque'], ['Me conta do seu irmão.', 'lyra_irmao', 'conhece:lyra'],
    ['Você confia na Nerine?', 'lyra_nerine', 'feita:p16_astral']] });
npc('kaede', { nome: 'Kaede', titulo: 'Arqueira sem senhor', reino: 'hana', visual: 'kaede', dialogo: 'kaede_ola', voz: .45, papel: 'companheiro',
  posto: () => emGrupo('kaede') ? descansa('kaede') : { l: 'hanamori', x: -16, y: 2, z: 58, olha: 0 },
  oi: ['Fale. Mastigo enquanto escuto.', 'Tem comida?', 'Vento de leste. Três nós. Cheiro de peixe grelhado.', ['noite', 'De noite as flechas ouvem melhor.'],
    ['chuva', 'Chuva molha a corda. Me irrita. Muito.'], ['laco:kaede*40', 'Guardei um dango para você. Metade. Um terço.']],
  papo: [['Quem era o seu senhor?', 'kaede_senhor', 'conhece:kaede'], ['Qual a melhor comida de Auren?', 'kaede_comida']] });
npc('tobias', { nome: 'Tobias', titulo: 'Engenheiro, dizem as faíscas', reino: 'forja', visual: 'tobias', dialogo: 'tobias_ola', voz: .58, papel: 'companheiro',
  posto: () => emGrupo('tobias') ? descansa('tobias') : { l: 'engrena', x: -19, y: 1, z: -40, olha: 3.14 },
  oi: ['Não encosta nesse! Nem nesse. Esse aí pode. Não, péra, não pode.', 'O Parafuso disse oi. Ou "vazamento". A sílaba é parecida.',
    'Setenta por cento de chance de funcionar. Trinta de ser inesquecível.', ['noite', 'Dormir é um defeito de projeto.'],
    ['laco:tobias*40', 'Fiz uma alça nova para a sua mochila. Ela só explode se você correr de costas.']],
  papo: [['O Parafuso entende o que eu digo?', 'tobias_parafuso'], ['Como é ter a Octávia de chefe?', 'tobias_octavia', 'conhece:tobias']] });
npc('nyx', { nome: 'Nyx', titulo: 'Maga das sombras, por conta própria', reino: 'miragem', visual: 'nyx', dialogo: 'nyx_ola', voz: .62, papel: 'companheiro',
  posto: () => emGrupo('nyx') ? descansa('nyx') : { l: 'safira', x: 51, y: 1, z: -30, olha: 3.14 },
  oi: ['Se for sermão, já ouvi. Se for peixe, estou ouvindo.', 'Turista. Que surpresa. Você ainda está vivo{|}.',
    'Minhas orelhas? São minhas. Próxima pergunta.', ['dia', 'Sol demais. Volte quando o mundo tiver bom gosto.'],
    ['laco:nyx*40', 'Não me olhe assim. Eu só trouxe o seu casaco porque ele estava no caminho.']],
  papo: [['Quem te ensinou magia?', 'nyx_mestre', 'conhece:nyx'], ['Você faz ronronar?', 'nyx_ronrona']] });
npc('soren', { nome: 'Soren', titulo: 'Curandeiro de Nívea', reino: 'nivea', visual: 'soren', dialogo: 'soren_ola', voz: .12, papel: 'companheiro',
  posto: () => emGrupo('soren') ? descansa('soren') : { l: 'cristalia', x: -47, y: 1, z: -29, olha: 0 },
  oi: ['Cuidado com a porta. Ela já se machucou comigo hoje.', 'Chá? Está quente. Eu soprei. Já está morno. Desculpe.',
    'Respire. De novo. Pronto. Metade do meu trabalho é isso.', ['noite', 'Você dormiu? Não minta para o curandeiro.'],
    ['laco:soren*40', 'Sua pulsação muda quando você chega em casa. Mesmo quando a casa é uma fogueira.']],
  papo: [['Por que um gigante virou curandeiro?', 'soren_porque'], ['Qual foi a cura mais difícil?', 'soren_dificil', 'conhece:soren']] });
npc('nerine', { nome: 'Nerine', titulo: 'Guardiã do Véu', visual: 'nerine', voz: .76, papel: 'guardia',
  oi: ['Você ainda cheira a chuva de outro mundo. Não perca isso.',
    ['!feita:p15_seis', 'Você chegou cedo. Volte com as seis letras, por favor. Eu... também vou usar esse tempo.'],
    ['ativa:p17_abismo', 'O Abismo fica embaixo de tudo. Principalmente do que a gente não conta.'],
    ['feita:p19_confissao', 'Hoje eu disse o nome dele em voz alta. As estrelas não caíram. Eu achava que cairiam.']],
  papo: [['Por que eu?', 'nerine_porque', 'feita:p16_astral'], ['Você pode me mandar para casa?', 'nerine_casa', 'feita:p16_astral']] });
npc('passageiro', { nome: 'Estranho do guarda-chuva', titulo: 'Espera alguém, ou algo', voz: .3, papel: 'viajante',
  visual: gente('m', 1.78, 0xeed8d4, 'franja_lado', 0x24222e, 0x6a6478, 'cansado', 0x7ab0c0, 'viajante', [0x3a4060, 0xc8c4d0, 0x6a3a48], 'cachecol'),
  posto: () => A('p13_passageiro') ? { l: 'alvorada', x: 5, y: 8, z: 49, olha: 2.4 } : null, oi: ['Boa noite. Ou bom dia. Aqui eu nunca acerto.'] });
// Depois da luta: o mesmo rapaz, sem coroa e sem estática
const RENATO = typeof Personagem === 'undefined' ? 'rei_sem_nome' : { ...Personagem.prontos.rei_sem_nome, extra: 'nenhum', brilho: undefined };
npc('rei', { nome: 'Renato', titulo: 'O Rei que tinha nome', visual: RENATO, voz: .28, papel: 'rei',
  posto: () => A('p24_escolha') ? { l: 'torre_eco', x: 0, y: 57, z: -12, olha: 0 } : null, oi: ['...'] });
npc('rei_sombra', { nome: 'Rei sem Nome', titulo: 'Uma voz no escuro', visual: 'rei_sem_nome', voz: .2, papel: 'rei', oi: ['...'] });
npc('rei_sem_nome', { nome: 'Rei sem Nome', titulo: 'Passageiro do último trem', visual: 'rei_sem_nome', voz: .24, papel: 'rei', oi: ['...'] });
npc('general', { nome: 'General Carmesim', titulo: 'Última cavaleira de um mundo apagado', voz: .5, papel: 'general',
  visual: gente('f', 1.84, 0xf0d0c4, 'longo_liso', 0xb01c34, 0xff6a4a, 'afiado', 0xf0a030, 'escudeira', [0x8a1828, 0x2a1c28, 0xf0a04a], 'chifres'),
    oi: ['...'] });
npc('caled', { nome: 'Caled', titulo: 'Cavaleiro de Solária', reino: 'solaria', voz: .35, papel: 'soldado',
  visual: gente('m', 1.8, 0xffe0cc, 'curto_espetado', 0xd8a040, 0xffe08a, 'gentil', 0x2f8ae8, 'guarda_solaria', [0x2f63d8, 0xf6f4fb, 0xe8b84a]),
  oi: ['...'] });
npc('parafuso', { nome: 'Parafuso', titulo: 'Robozinho, funcionário do mês', voz: 1, papel: 'robo', oi: ['Bip.'] });

// ================= 2. governantes =================
npc('rainha_helia', { nome: 'Rainha Hélia', titulo: 'Coroa de Solária', reino: 'solaria', visual: 'rainha_helia', voz: .6, papel: 'governante',
  oi: ['Fale à vontade. O trono é desconfortável de propósito: encurta reuniões.',
    ['!feita:p04_prova', 'Você caiu do céu e entrou pela porta da frente. Gostei. Mas primeiro a guilda carimba. Nem eu furo essa fila.'],
    ['noite', 'Não, eu não durmo. Alguém tem que contar as janelas acesas.'],
    ['selos:6', 'Seis letras. E eu, que passei a vida assinando papéis, não sei ler nenhuma.'],
    ['ato:5', 'Alvorada dormiu a noite inteira. Eu também. Foi estranho. Recomendo.']],
  papo: [['Por que a senhora não dorme?', 'helia_insonia', 'feita:p05_rainha'], ['O que Solária deve ao mundo?', 'helia_divida', 'selos:1']] });
npc('daimyo_ren', { nome: 'Daimyo Ren', titulo: 'Senhor de Hanamori, poeta sofrível', reino: 'hana', visual: 'daimyo_ren', voz: .3, papel: 'governante',
  visita: reuniao(-6, 6),
  oi: [ ['passo:p20_umbral*0',
    "Vim a pé. Dezessete sílabas de estrada, de ida."],'"Visita chega cedo. O chá ainda está frio. Culpa da visita." Cinco, sete, cinco. Quase.',
    ['noite', 'A lua é a única súdita que não me pede imposto menor.'], ['chuva', '"Chove no telhado. O conselheiro me fala. Prefiro a chuva."']],
  papo: [['Os seus poemas são sempre assim?', 'ren_poemas'], ['Quem é o Oni?', 'ren_oni']] });
npc('anciao_thaliel', { nome: 'Anciã Thaliel', titulo: 'A que se lembra', reino: 'sylva', visual: 'anciao_thaliel', voz: .55, papel: 'governante',
  visita: reuniao(-6, 9),
  oi: [ ['passo:p20_umbral*0', "A cadeira é jovem demais. Estou ensinando a ela a ser cadeira."],'Sente-se. Só um instante. Uns quarenta anos.',
    ['noite', 'A Árvore sonha a esta hora. Fale baixo, senão entra no sonho.'],
    ['ato:4', 'Eu poderia ter dito "não" há trezentos anos. Era uma palavra tão curta.']],
  papo: [['A senhora estava lá, no pacto?', 'thaliel_pacto', 'feita:p14_zefira'], ['Como é viver tanto?', 'thaliel_tempo']] });
npc('rei_ivarr', { nome: 'Rei Ivarr', titulo: 'Trovão de Nívea', reino: 'nivea', visual: 'rei_ivarr', voz: .08, papel: 'governante',
  visita: reuniao(-6, 12),
  oi: [ ['passo:p20_umbral*0', "TROUXE SOPA PARA QUARENTA! ...Somos sete. TROUXE SOPA PARA QUARENTA!"],'VISITA! Ótimo! Alguém traga ALGUMA COISA QUENTE!',
    'Fale alto! O palácio é de cristal, ele aguenta! ...Aguenta, não aguenta?',
    ['feita:n3_cancao', 'Hoje cantaram na cozinha. Eu fingi que não ouvi. Fiquei uma hora fingindo atrás da porta.']],
  papo: [['Por que ninguém canta no palácio?', 'ivarr_silencio'], ['Skaldrun sempre foi inimigo?', 'ivarr_dragao']] });
npc('mestra_octavia', { nome: 'Mestra Octávia', titulo: 'Presidente da União, turno integral', reino: 'forja', visual: 'mestra_octavia', voz: .48,
  papel: 'governante',
  visita: reuniao(6, 6),
  oi: [ ['passo:p20_umbral*0', "Os canhões estão na ponte. Eu estou aqui. Prefiro a ponte."],'Trinta segundos. Já gastou quatro.',
    'Se não está vazando, não é urgente.', ['noite', 'Terceiro turno. O melhor. Só fica quem gosta.'],
    ['feita:f1_turno', 'Desde o acordo, a produção subiu nove por cento. Não conte para o sindicato. Conte. Já sabem.']],
  papo: [['Presidente ou mestra?', 'octavia_titulo'], ['O que foi a última locomotiva?', 'octavia_loco']] });
npc('sultana_zahira', { nome: 'Sultana Zahira', titulo: 'Dona do último preço', reino: 'miragem', visual: 'sultana_zahira', voz: .5, papel: 'governante',
  visita: reuniao(6, 9),
  oi: [ ['passo:p20_umbral*0',
    "Contei as janelas do castelo. Faria um preço bom. Não estou comprando. Estou nervosa."],'Entre. A sombra é de graça. A cadeira a gente conversa.',
    'Você tem cara de quem paga o primeiro preço. Que Deus-Areia te proteja.',
    ['noite', 'De noite o deserto devolve o calor que tomou emprestado. Sem juros. Um amador.']],
  papo: [['Tudo aqui tem preço?', 'zahira_preco'], ['O que é o Devorador?', 'zahira_verme']] });
npc('capita_alba', { nome: 'Capitã Alba', titulo: 'Zéfira não ajoelha', reino: 'zefira', visual: 'capita_alba', voz: .56, papel: 'governante',
  visita: reuniao(6, 12),
  oi: [ ['passo:p20_umbral*0', "Chão firme. Que coisa parada. Como vocês dormem?"],'Pisa firme, marinheir{o|a}! Aqui, quem cai tem tempo de se arrepender!',
    'Olho tapado? Está ótimo. Eu descanso um de cada vez.', ['noite', 'As baleias passam mais baixo à noite. Escuta. ...Isso não era eu.']],
  papo: [['Como a cidade foi parar no céu?', 'alba_ceu'], ['Você acredita na Nerine?', 'alba_nerine', 'feita:p14_zefira']] });

// ================= 3. gente com nome =================
npc('brites', { nome: 'Brites', titulo: 'Mestra da Guilda', reino: 'solaria', voz: .4, papel: 'guilda', cargo: { l: 'alvorada', papel: 'guilda',
  perto: [-46, 2] },
  visual: gente('f', 1.76, 0xdc9f76, 'tranca', 0xb8452c, 0xf0904a, 'afiado', 0x2fae72, 'aventureiro', [0x7a3a30, 0xf0e4cc, 0xe0a83c], 'tapa_olho+perna_pau'),
  oi: ['Formulário na esquerda, espada na direita. Não confunda, já aconteceu.',
    ['!feita:p02_estrada', 'Registro só com testemunha da queda. Uma escudeira passou gritando que viu. Volte com ela.'],
    'Perna de pau, sim. A outra ainda está no dragão. Ele que devolva.',
    ['guilda:5', 'Cinco contratos e nenhuma reclamação carimbada. Estou quase orgulhosa.']], papo: [['Como você perdeu a perna?', 'brites_perna']] });
npc('zulmira', { nome: 'Tia Zulmira', titulo: 'Padeira da praça', reino: 'solaria', voz: .66, papel: 'mercador', loja: 'comida',
  cargo: { l: 'alvorada', papel: 'mercador', perto: [-12, 37] },
  visual: gente('f', 1.56, 0xb87850, 'coque', 0xc9d0ea, 0xf4f6ff, 'gentil', 0x9c6434, 'campones', [0xd8a04a, 0xfdf4e2, 0xb86a5a], 'oculos', { idoso: 1 }),
  oi: ['Tá magr{o|a}. Todo mundo que cai do céu chega magro. Senta.', 'Pão de hoje, broa de ontem e fofoca de amanhã. O que vai ser?',
    ['noite', 'Massa cresce no escuro, meu bem. Gente também.']] });
npc('ferraz', { nome: 'Mestre Ferraz', titulo: 'Ferreiro, surdo do lado do martelo', reino: 'solaria', voz: .1, papel: 'ferreiro', loja: 'armas',
  cargo: { l: 'alvorada', papel: 'ferreiro', perto: [-37, 24] },
  visual: gente('m', 1.86, 0x8f573c, 'careca', 0x26263c, 0x4a5a96, 'firme', 0xe89a2a, 'engenheiro', [0xe0d0b8, 0x6b4a3a, 0xa84a3a], 'barba_curta',
    { porte: 'forte' }),
  oi: ['HEIN? Ah. Espada. Tenho.', 'Fala do outro lado. Esse ouvido é do martelo.'] });
npc('anselmo', { nome: 'Irmão Anselmo', titulo: 'Zelador da Igreja do Véu', reino: 'solaria', voz: .34, papel: 'monge',
  cargo: { l: 'alvorada', papel: 'monge', perto: [45, 9] },
  visual: gente('m', 1.7, 0xf2c49c, 'careca', 0x74788c, 0xb4bace, 'sereno', 0x4a4a60, 'sacerdotisa', [0xf4f0e6, 0x3060ce, 0xe0b04a], 'oculos'),
  oi: ['A Guardiã ouve todas as preces. Responde poucas. Escreve torto.',
    ['feita:p19_confissao', 'Então ela errou. Que alívio. Eu já não aguentava rezar para alguém perfeito.']] });
npc('gil', { nome: 'Gil', titulo: 'Futuro cavaleiro, oito anos', reino: 'solaria', voz: .92, papel: 'crianca', cargo: { l: 'alvorada', papel: 'crianca',
  perto: [4, 47] },
  visual: gente('m', 1.2, 0xffe0cc, 'baguncado', 0x9c6a3a, 0xe4b468, 'brilhante', 0x2fae72, 'campones', [0x4a78b8, 0xf6ecd6, 0xd8574c], 'panela'),
  oi: ['Alto lá! Quem vem lá? Fala a senha! A senha é "senha".', 'Minha panela aguenta três flechadas. Testei com pedra.',
    ['feita:s3_gil', 'Escudeiro Gil de Alvorada, às ordens! Até as oito, que é hora de dormir.']] });
npc('quintino', { nome: 'Quintino', titulo: 'Arquivista real', reino: 'solaria', voz: .44, papel: 'sabio', cargo: { l: 'alvorada', papel: 'sabio',
  perto: [21, -29] },
  visual: gente('m', 1.68, 0xffeadd, 'curto_liso', 0xc9d0ea, 0xf4f6ff, 'cansado', 0x8ea4c4, 'mago', [0x46508c, 0xf4ecd8, 0xc88a3a],
    'monoculo+barba_longa', { idoso: 1 }),
  oi: ['Xiu. ...Pronto, pode falar. Eu só gosto de dizer "xiu".', 'Todo livro devolvido com atraso conta duas histórias.'] });
npc('okiku', { nome: 'Dona Okiku', titulo: 'Casa de Chá do Lago', reino: 'hana', voz: .58, papel: 'mercador', loja: 'comida',
  cargo: { l: 'hanamori', papel: 'mercador', perto: [-24, 60] },
  visual: gente('f', 1.58, 0xffeadd, 'coque', 0x26263c, 0x4a5a96, 'sereno', 0x9c6434, 'quimono', [0x7a4a6a, 0xfff3f0, 0xe8a0b8], 'flor_cabelo'),
  oi: ['Tire os sapatos. O mundo lá fora é sujo; o chá é inocente.', ['noite', 'A segunda xícara não é para você. Mas sente-se ao lado dela.']] });
npc('jubei', { nome: 'Mestre Jubei', titulo: 'Dojo do Bambu Torto', reino: 'hana', voz: .18, papel: 'sabio', cargo: { l: 'hanamori', papel: 'sabio',
  perto: [-41, -33] },
  visual: gente('m', 1.62, 0xf2c49c, 'samurai', 0xe8e8f0, 0xffffff, 'cansado', 0x8ea4c4, 'quimono', [0x3a4a5a, 0xf4f0ff, 0x7aa86a],
    'barba_longa', { idoso: 1 }),
  oi: ['Entrou com o pé esquerdo. Ótimo. O direito teria apanhado.', 'Sou cego desde os vinte. Foi quando comecei a acertar.'] });
npc('tenko', { nome: 'Tenko', titulo: 'Menina da máscara', reino: 'hana', voz: .95, papel: 'crianca', cargo: { l: 'hanamori', papel: 'crianca',
  perto: [2, 50] },
  visual: gente('f', 1.18, 0xffeadd, 'maria_chiquinha', 0xf0904a, 0xfff0d8, 'felino', 0xe89a2a, 'quimono', [0xd8574c, 0xfff0e8, 0xf0b84a], 'mascara_raposa'),
  oi: ['Hihi. Adivinha qual cauda é a verdadeira. Ops. Que cauda?',
    ['feita:h2_mascara', 'Você não contou pra ninguém, né? Raposa que é raposa cobra promessa.']] });
npc('irial', { nome: 'Irial', titulo: 'Curandeira da copa', reino: 'sylva', voz: .52, papel: 'curandeiro', cargo: { l: 'folhalta', papel: 'curandeiro',
  perto: [11, 6] },
  visual: gente('f', 1.66, 0xf0e4d8, 'ondulado', 0xc9d0ea, 0x90ecc8, 'gentil', 0x3fc890, 'sacerdotisa', [0x4a9a6a, 0xf0ecd0, 0xe0b04a],
    'orelhas_longas', { idoso: 1 }),
  oi: ['Suba devagar. A altura cura metade das pressas.', ['feita:y1_rega', 'Plantei outra. Desta vez, na porta de casa.']] });
npc('muru', { nome: 'Muru', titulo: 'Porta-voz dos cogumelos', reino: 'sylva', voz: .72, papel: 'alquimista', loja: 'pocoes',
  cargo: { l: 'folhalta', papel: 'alquimista', perto: [-64, 22] },
  visual: gente('m', 1.6, 0xd9c4ee, 'cacheado', 0x54c090, 0xe8f08a, 'brilhante', 0x9a56e6, 'mago', [0x7ab86a, 0xfaf6e0, 0x9a6ac8],
    'orelhas_longas+chapeu_mago'),
  oi: ['Eles disseram que você vinha. Também disseram "quinta-feira". Hoje é?', 'Fala baixo. O amarelo está de ressaca.'] });
npc('broto', { nome: 'Broto', titulo: 'Cento e doze anos, quase gente grande', reino: 'sylva', voz: .9, papel: 'crianca',
  cargo: { l: 'folhalta', papel: 'crianca', perto: [-10, -4] },
  visual: gente('m', 1.22, 0xf0e4d8, 'baguncado', 0x54c090, 0xe8f08a, 'grande', 0x22b8c4, 'viajante', [0x7ab86a, 0xfaf6e0, 0xf0a05a], 'orelhas_longas'),
  oi: ['Você tem quantos anos? SÓ? E já deixam você sair sozinh{o|a}?', 'Eu escalo até o topo. Desce é que é o problema.'] });
npc('dagna', { maos: { D: 'lanca_ferro' }, nome: 'Dagna', titulo: 'Guilda do Norte, arpão próprio', reino: 'nivea', voz: .3, papel: 'guilda', cargo: { l: 'cristalia', papel: 'guilda',
  perto: [15, 50] },
  visual: gente('f', 1.82, 0xfbd0ba, 'duas_trancas', 0xeec56a, 0xfbe6a4, 'firme', 0x2f8ae8, 'inverno', [0x9a5a6a, 0xf8f0f0, 0xf0c060]),
  oi: ['Fecha a porta que o frio paga aluguel do lado de fora.', 'Contrato tem. Coragem eu não alugo.'] });
npc('frida', { nome: 'Frida', titulo: 'Astrônoma da luneta torta', reino: 'nivea', voz: .74, papel: 'sabio', cargo: { l: 'cristalia', papel: 'sabio',
  perto: [56, -38] },
  visual: gente('f', 1.6, 0xffeadd, 'repicado', 0x6f9be6, 0xc4e6ff, 'brilhante', 0x8ea4c4, 'inverno', [0x46508c, 0xffffff, 0xf0c060], 'oculos+cachecol'),
  oi: ['Oi! Não pisa no giz! É a constelação da Cabra. Ela tem três pernas, eu conferi.',
    ['noite', 'Shh, elas acabaram de chegar. As estrelas. Sempre atrasadas, coitadas, vêm de longe.']] });
npc('olli', { nome: 'Olli', titulo: 'Campeão de bola de neve', reino: 'nivea', voz: .94, papel: 'crianca', cargo: { l: 'cristalia', papel: 'crianca',
  perto: [49, 60] },
  visual: gente('m', 1.16, 0xfbd0ba, 'curto_espetado', 0xeec56a, 0xfbe6a4, 'grande', 0x2f8ae8, 'inverno', [0x4a78b8, 0xf4f8ff, 0xd8604a], 'cachecol'),
  oi: ['Tenho uma bola de neve atrás das costas. Não estou te ameaçando. Só estou te contando.'] });
npc('asgerd', { nome: 'Asgerd', titulo: 'Estalagem do Urso Surdo', reino: 'nivea', voz: .36, papel: 'estalajadeiro', loja: 'comida',
  cargo: { l: 'cristalia', papel: 'estalajadeiro', perto: [-49, 21] },
  visual: gente('f', 1.72, 0xffe0cc, 'coque', 0xb8452c, 0xf0904a, 'gentil', 0x9c6434, 'inverno', [0x5a8a8a, 0xf0faf8, 0xe89a5a]),
    oi: ['Sopa, cama ou conselho? A sopa é a melhor dos três.'] });
npc('torv', { nome: 'Velho Torv', titulo: 'Pescador do lago congelado', reino: 'nivea', voz: .14, papel: 'marinheiro',
  cargo: { l: 'cristalia', papel: 'marinheiro', perto: [-11, 23] },
  visual: gente('m', 1.74, 0xf2c49c, 'curto_liso', 0xc9d0ea, 0xf4f6ff, 'cansado', 0x2f8ae8, 'inverno', [0x5a6a8a, 0xf4f8ff, 0x6ac0d8], 'barba_longa',
    { idoso: 1 }), oi: ['Trinta anos nesse buraco. O peixe já me chama pelo nome.'] });
npc('lis', { nome: 'Irmã Lis', titulo: 'Guarda da estufa', reino: 'nivea', voz: .68, papel: 'monge', cargo: { l: 'cristalia', papel: 'monge',
  perto: [-58, -43] },
  visual: gente('f', 1.62, 0xffeadd, 'longo_liso', 0xf2eaf2, 0xffa8c4, 'sereno', 0xf0609a, 'sacerdotisa', [0xf4f8ff, 0xd86a8a, 0x8fe4e0]),
    oi: ['Temos uma cerejeira, sabia? Uma. Ela acha que é primavera e ninguém tem coragem de contar.'] });
npc('dita', { nome: 'Benedita "Dita"', titulo: 'Chefe da fundição', reino: 'forja', voz: .32, papel: 'ferreiro', loja: 'ferraria',
  cargo: { l: 'engrena', papel: 'ferreiro', perto: [40, 3] },
  visual: gente('f', 1.78, 0x643c30, 'moicano', 0x2c2230, 0xe85a3a, 'firme', 0xe89a2a, 'engenheiro', [0xd8d4d0, 0x5a4a58, 0xc88a3a]),
    oi: ['Capacete. Agora fala.', 'Aqui embaixo o céu é laranja e o patrão é lenda.'] });
npc('quilate', { nome: 'Professor Quilate', titulo: 'Relojoeiro-mor, sempre às oito', reino: 'forja', voz: .64, papel: 'sabio',
  cargo: { l: 'engrena', papel: 'sabio', perto: [2, -43] },
  visual: gente('m', 1.64, 0xf2c49c, 'baguncado', 0xc9d0ea, 0xf4f6ff, 'brilhante', 0x9c6434, 'nobre', [0x5a4a58, 0xe0d0b8, 0xc88a3a], 'monoculo+barba_curta',
    { idoso: 1 }), oi: ['São oito horas. São sempre oito horas. É muito prático, nunca me atraso.'] });
npc('zeca', { nome: 'Zeca Bilheteiro', titulo: 'Linha Sul-Nenhures, guichê único', reino: 'forja', voz: .46, papel: 'engenheiro',
  cargo: { l: 'engrena', papel: 'engenheiro', perto: [-31, 44] },
  visual: gente('m', 1.7, 0xb87850, 'curto_liso', 0x26263c, 0x4a5a96, 'gentil', 0x9c6434, 'nobre', [0x2f5a98, 0xf4ead4, 0xe0b04a], 'barba_curta'),
    oi: ['Bom dia! O trem parte assim que existir. Senha?'] });
npc('samira', { nome: 'Samira', titulo: 'Especiarias e meias-verdades', reino: 'miragem', voz: .6, papel: 'mercador', loja: 'geral',
  cargo: { l: 'safira', papel: 'mercador', perto: [-56, -1] },
  visual: gente('f', 1.65, 0x8f573c, 'cacheado', 0x26263c, 0x4a5a96, 'felino', 0xe89a2a, 'dancarino', [0xc8508a, 0xf6d06a, 0x3a5ab0], 'tiara'),
    oi: ['Para você, preço de amigo. Para amigo, preço de família. Para família, nem queira saber.'] });
npc('idris', { nome: 'Velho Idris', titulo: 'Bibliotecário do oásis', reino: 'miragem', voz: .26, papel: 'sabio', cargo: { l: 'safira', papel: 'sabio',
  perto: [55, -34] },
  visual: gente('m', 1.7, 0x8f573c, 'careca', 0xc9d0ea, 0xf4f6ff, 'sereno', 0x9c6434, 'mago', [0x3a8a6a, 0xf8d880, 0xe07a3a], 'barba_longa', { idoso: 1 }),
    oi: ['Livro é o único camelo que carrega a gente sem reclamar.'] });
npc('farid', { nome: 'Farid', titulo: 'Capitão de uma faluca só', reino: 'miragem', voz: .42, papel: 'marinheiro', cargo: { l: 'safira', papel: 'marinheiro',
  perto: [25, 24] },
  visual: gente('m', 1.8, 0xb87850, 'samurai', 0x26263c, 0x4a5a96, 'gentil', 0x22b8c4, 'pirata', [0x2a9ab8, 0xf6c04c, 0xe8485a], 'barba_curta'),
    oi: ['O maior navegador do deserto! Também o único. Os outros acharam que era piada.'] });
npc('jonas', { nome: 'Jonas', titulo: 'Faroleiro de Zéfira', reino: 'zefira', voz: .24, papel: 'marinheiro', cargo: { l: 'zefira', papel: 'marinheiro',
  perto: [40, 49] },
  visual: gente('m', 1.76, 0xdc9f76, 'curto_liso', 0xc9d0ea, 0xf4f6ff, 'cansado', 0x2f8ae8, 'pirata', [0x4a5a7a, 0xf8f8f0, 0xf0b84a], 'barba_longa+cachecol',
    { idoso: 1 }), oi: ['Farol não serve para ver. Serve para ser visto. Pense nisso subindo a escada, são muitas.'] });
npc('iara', { nome: 'Iara', titulo: 'Quem ouve as baleias', reino: 'zefira', voz: .7, papel: 'monge', cargo: { l: 'zefira', papel: 'monge', perto: [0, -75] },
  visual: gente('f', 1.66, 0xb87850, 'laco_longo', 0x3a9c8c, 0x90ecc8, 'sereno', 0x22b8c4, 'sacerdotisa', [0x9ad8ff, 0xf8f8f0, 0xf0b84a]),
    oi: ['Elas cantam devagar. Uma palavra leva a tarde inteira. A gente é que é apressado.'] });
npc('nilo', { nome: 'Nilo', titulo: 'Piloto de pipa', reino: 'zefira', voz: .9, papel: 'crianca', cargo: { l: 'zefira', papel: 'crianca', perto: [6, 14] },
  visual: gente('m', 1.24, 0x8f573c, 'cacheado', 0x26263c, 0x4a5a96, 'grande', 0x9ccc34, 'viajante', [0x3aa0a0, 0xfaf6e6, 0xe87a5a], 'cachecol'),
    oi: ['Regra um de morar no céu: não soltar a pipa. Regra dois: não SER a pipa.'] });
npc('tadeu', { nome: 'Tadeu', titulo: 'Mercador do lugar errado', reino: 'solaria', voz: .56, papel: 'mercador', loja: 'geral',
  cargo: { l: 'chegada_abismo', papel: 'mercador', perto: [-8, -2] },
  visual: gente('m', 1.66, 0xf2c49c, 'baguncado', 0x9c6a3a, 0xe4b468, 'cansado', 0x9c6434, 'viajante', [0xb86a5a, 0xfaf0e0, 0x4a78b8], 'chapeu_palha'),
    oi: ['Bem-vind{o|a} ao ponto comercial com o pior movimento de Auren! O aluguel, em compensação, é barato.'] });
npc('barqueiro', { nome: 'Barqueira Véspera', titulo: 'Cais das Estrelas', reino: 'zefira', voz: .4, papel: 'marinheiro',
  cargo: { l: 'chegada_astral', papel: 'marinheiro', perto: [-3, -8] },
  visual: gente('f', 1.7, 0xdfe2f6, 'longo_liso', 0x2a2344, 0x9a5cf0, 'sereno', 0x9a56e6, 'pirata', [0x2e2648, 0xe8f0ff, 0xc8a8ff], 'tapa_olho'),
    oi: ['Não caia. Quer dizer, pode cair. Só demora a chegar em algum lugar.'] });
npc('vendedora_eco', { nome: 'Atendente', titulo: 'Loja 24 horas, desde sempre', voz: .66, papel: 'mercador', loja: 'geral',
  cargo: { l: 'chegada_eco', papel: 'mercador', perto: [9, -16] },
  visual: gente('f', 1.6, 0xeed8d4, 'chanel', 0x24222e, 0x7ae8f0, 'cansado', 0x7ae8f0, 'colegial', [0x2a4a6a, 0xf0f4ff, 0xe84a8a], 'estatica'),
    oi: ['Boa noite. Vai querer sacola? Boa noite. Vai querer sacola?'] });
npc('chefe_estacao', { nome: 'Chefe da Estação', titulo: 'Última plataforma', voz: .22, papel: 'sabio', cargo: { l: 'chegada_eco', papel: 'sabio',
  perto: [-16, 2] },
  visual: gente('m', 1.74, 0xeed8d4, 'curto_liso', 0x74788c, 0xb4bace, 'cansado', 0x7ae8f0, 'nobre', [0x24304a, 0xe8ecf8, 0xe84a5a], 'estatica'),
    oi: ['Afaste-se da faixa amarela. O trem não vem. Mas afaste-se.'] });

// ================= 4. nomes do povo =================
const NOMES = {
  solaria: ['Aurélio Bento Caetano Davi Elias Heitor Inácio Joaquim Lauro Martim Nestor Otelo Raimundo Tomé Valentim'.split(' '),
    'Alice Beatriz Cecília Dalva Estela Flora Helena Isaura Jacinta Luzia Marta Noêmia Olívia Rosa Teresa'.split(' ')],
  hana: ['Akio Daichi Eiji Genta Hideo Isamu Jiro Kenta Masaru Naoki Riku Shiro Takeo Yuto Goro'.split(' '),
    'Aiko Chiyo Emi Fumiko Hana Izumi Kiku Mei Natsu Reiko Sayo Tomoe Ume Yuki Midori'.split(' ')],
  sylva: ['Aelin Caldir Dorell Eran Faolim Ithil Loriam Nérion Orlen Rielo Sael Tavrin Uriel Velan'.split(' '),
    'Aerin Celina Elowe Faelis Ilyra Liriel Mirae Naeva Oriane Selie Thessa Vaela Yliana Zefine'.split(' ')],
  nivea: ['Arvid Bjarn Einar Gunnar Halvard Isak Knut Leif Magnus Olaf Ragni Sten Tormod Ulf'.split(' '),
    'Astrid Brenna Eira Gudrun Helga Ingrid Kaja Liv Maren Runa Sigrid Solveig Tove Ylva'.split(' ')],
  forja: ['Anísio Belmiro Cosme Damião Edgar Firmino Geraldo Hermes Jurandir Lázaro Norberto Osvaldo Plínio Ubaldo'.split(' '),
    'Adélia Berta Carmela Dolores Edite Germana Irene Judite Lourdes Matilde Norma Odete Palmira Zélia'.split(' ')],
  miragem: ['Amin Basir Dário Faruk Hassan Jamil Karim Latif Munir Nabil Omar Rachid Salim Tarik Zaki'.split(' '),
    'Amira Basma Dalila Farah Halima Inaya Jade Layla Mariam Nadira Rania Salma Soraya Yasmin Zaina'.split(' ')],
  zefira: ['Ariel Bóreas Caio Dino Everaldo Flávio Gaspar Ícaro Juca Leandro Moacir Noel Rui Sandro Tito'.split(' '),
    'Airam Brisa Coral Dora Elisa Gaia Heloísa Ísis Janaína Lua Marina Nina Pérola Sílvia Tainá'.split(' ')],
};
const TITULO = { mercador: ['Mercador', 'Mercadora'], ferreiro: ['Ferreiro', 'Ferreira'], alquimista: ['Alquimista', 'Alquimista'],
  estalajadeiro: ['Estalajadeiro', 'Estalajadeira'], guilda: ['Atendente da Guilda', 'Atendente da Guilda'], aldeao: ['Morador', 'Moradora'],
  crianca: ['Criança', 'Criança'],
  sabio: ['Estudioso', 'Estudiosa'], marinheiro: ['Tripulante', 'Tripulante'], monge: ['Monge', 'Monja'], nobre: ['Nobre', 'Nobre'],
    engenheiro: ['Mecânico', 'Mecânica'], curandeiro: ['Curandeiro', 'Curandeira'], soldado: ['Guarda', 'Guarda'], cultista: ['Mascarado', 'Mascarada'] };
const LOJA = { mercador: 'geral', ferreiro: 'armas', alquimista: 'pocoes', estalajadeiro: 'comida', engenheiro: null };

// ================= 5. o que o povo diz =================
// [condição ou null, texto]. Condição entre chaves de Historia.cond, mais papel e reino já filtrados pela tabela.
const PAPEIS = {
  mercador: ['Olha com os olhos, compra com o bolso. Mão só depois.', 'Preço fixo! Fixo até você fazer essa cara.',
    'Vendi um guarda-sol para um homem no meio da chuva. Meu auge.', ['chuva', 'Chuva é ruim para o movimento. Ótima para quem vende lona. Eu vendo pão.']],
  ferreiro: ['Lâmina boa canta. Lâmina ruim reclama. A sua está quieta, o que me preocupa.', 'O segredo do aço? Paciência. O outro segredo? Mais aço.',
    'Quebrou? Não conte como. Todo mundo mente. "Caiu sozinha."'],
  alquimista: ['A vermelha cura, a azul acorda, a verde... a verde é chá. Não confunda, o chá é caro.', 'Se borbulha, está pronto. Se canta, corre.',
    'Perdi as sobrancelhas em nome da ciência. A ciência não agradeceu.'],
  estalajadeiro: ['Cama limpa, sopa quente e nenhuma pergunta. As perguntas são cobradas à parte.',
    'Já hospedei três heróis. Dois roncavam. O terceiro era o ronco.',
    ['noite', 'Ainda acordad{o|a}? Então senta. Gente acordada a essa hora sempre tem história.']],
  aldeao: ['Bom te ver de pé. Tem dias que é o máximo que se pede.', 'Meu vizinho jura que viu você cair do céu. Meu vizinho também jura que planta batata.',
    'Se precisar de alguma coisa, bate na porta azul. Não é a minha, mas a dona é simpática.',
    ['noite', 'Já devia ter entrado. A sombra do poste anda mexendo sem o poste.'],
    ['chuva', 'Roupa no varal desde cedo. A chuva espera eu estender, é pessoal.']],
  sabio: ['Toda resposta é uma pergunta que cansou.', 'Estudo o Véu há trinta anos. Resumo: é fino.',
    'Há um buraco nos registros. Sempre no mesmo ano. As traças não são tão pontuais.',
    ['selos:2', 'Deixe-me ver esses riscos no selo... Não é runa. Não é nada nosso. Você consegue ler? Que cara é essa?']],
  marinheiro: ['Ventinho traiçoeiro. Gosto dele. Fomos noivos.', 'Já naveguei em água, areia e nuvem. Em sopa foi uma vez só, e foi aposta.',
    'Quem enjoa no céu enjoa para baixo. Fique do lado de cá.'],
  monge: ['Silêncio também é conversa. Eu falo muito bem.', 'Varri o pátio. As folhas voltaram. Agradeci às duas partes.',
    'Dizem que a Guardiã nunca dorme. Rezo para que cochile.'],
  nobre: ['Você é {o viajante|a viajante}? Achei que seria mais... seco.', 'Minha família está aqui há onze gerações. Nenhuma aprendeu a cozinhar.',
    'Vim à praça ver o povo. O povo veio ver meu chapéu. Todos ganham.'],
  engenheiro: ['Aperta até o fim e volta um quarto. Serve para parafuso e para sogra.',
    'Se fizer "tuc", é normal. Se fizer "tuc-tuc", é música. Se parar de fazer, corre.', 'Vapor não gosta de pressa. Ele É a pressa.'],
  curandeiro: ['Mostre a língua. ...Certo. Agora me diga: quem te ensinou a não dormir?',
    'Metade das minhas ervas é para dor. A outra metade é para quem cuida de quem tem dor.',
    ['noite', 'Machucados de sombra coçam no frio. Se coçar, volte aqui.']],
  crianca: ['Você caiu do céu DE VERDADE? Doeu? Faz de novo?', 'Eu tenho um dente mole. Quer ver? Quer pôr a mão?',
    'A gente tá brincando de Rei sem Nome. Eu sou o Rei. É só ficar triste e apontar.', ['noite', 'Não tô com medo do escuro. Tô só segurando a mão dele.'],
    ['feita:p24_escolha', 'Agora ninguém quer ser o Rei na brincadeira. Todo mundo quer ser o trem!']],
  soldado: ['Circulando. Ou parado. Só não meio-termo, dá dor nas costas.', 'Tudo calmo no meu posto. Falei baixo, para não estragar.',
    ['noite', 'Três sombras ontem. Duas eram minhas. Sobra uma.'],
    ['feita:p05_rainha', 'Você lutou na praça com a gente. Aqui a primeira caneca é sua. A segunda é minha.']],
  guilda: ['Contrato aceito é contrato lido. Contrato lido é milagre.', 'Temos lobo, temos gosma, temos um senhor que perdeu as chaves de novo.'],
  cultista: ['...'],
};
const REINO = {
  solaria: ['Alvorada tem doze torres. Eu conto todo dia. Um dia deram treze. Não gosto de falar disso.',
    'A rainha acena da janela às três da manhã. A gente acena de volta. É o nosso jeito.',
    'Dizem que a muralha foi erguida por um gigante. O gigante não foi convidado para a inauguração.',
    'Trigo bom, pão bom, gente teimosa. Solária em três palavras. Contei seis, mas arredondo.'],
  hana: ['As cerejeiras aqui não param de florir. A gente varre pétala como quem varre neve. Com menos poesia.',
    'O daimyo publicou outro haicai. Evacuamos a biblioteca por precaução.', 'Capivara na fonte não é decoração. É cliente antigo.',
    'Um torii marca onde o mundo troca de roupa. Passe devagar.'],
  sylva: ['Você fala tão rápido. Seus antepassados também. Eu lembro.', 'A Árvore perdeu uma folha ontem. Fizemos silêncio por ela. Um mês é o costume.',
    'Não temos pressa. Ela é que já teve pressa de nós.', 'Cada um de nós tem uma folha com o nome. A minha faz sombra na sua cabeça agora.'],
  nivea: ['Aqui abraço é equipamento de segurança.', 'Dez palavras para neve e nenhuma para "calor demais". Nunca precisou.',
    'O rei fala alto porque a sala do trono faz eco. Ou o contrário. Ninguém teve coragem de testar.',
    'Aurora verde é sorte. Azul é visita. Vermelha a gente fecha a janela.'],
  forja: ['Escuta. ...Ouviu? Não? É porque parou o martelo sete. Já vão consertar.', 'Aqui o sol nasce por turnos.',
    'Meu avô construiu a ponte, minha mãe consertou, eu atravesso. Evolução.', 'O relógio marca oito horas. É cedo ou é tarde, depende do seu contrato.'],
  miragem: ['Água aqui se serve primeiro à visita. Depois é que se pergunta quem é a visita.', 'Areia no sapato é documento de identidade.',
    'Se um tapete te oferecer carona, recuse. Se insistir, negocie.',
    'A sultana perdeu uma aposta uma vez. Quem ganhou nunca mais foi feliz. De tanto imposto.'],
  zefira: ['Primeira vez aqui em cima? Respira pela boca. Os joelhos param de tremer lá pela terça.', 'A gente não tem muro. Tem borda.',
    'Quando a baleia passa, todo mundo cala. Até o ferreiro. Até a capitã, e isso é raro.', 'Correio aqui é pipa. Se cair na sua cabeça, é urgente.'],
};
const NOVAS = [
  ['ato:1', 'Você soube? As sombras chegaram até a ponte. Antes paravam no bosque.'],
    ['ato:1', 'Meu primo viu um rasgo no céu. Do outro lado, ele jura, tinha chuva. E uma luz que piscava verde, amarelo, vermelho.'],
  ['feita:p06_vagao e !selos:1',
    'A guilda pagou uma rodada por conta da noite das sombras. {O tal viajante|A tal viajante} vai atrás dos selos, dizem. Ah. É você. Oi.'],
  ['feita:p07_colosso', 'O Colosso caiu, e sabe o que nasceu em cima dele? Flor. Em um dia.'],
    ['feita:p08_oni', 'Em Hanamori o portão do Oni ficou aberto. Ninguém tem coragem de passar, por educação.'],
    ['feita:p09_rainha', 'Pararam de crescer espinhos na estrada do pântano. Agora são só rosas. O carroceiro reclama igual.'],
  ['feita:p10_skaldrun', 'Dizem que em Nívea choveu. Chuva mesmo, líquida. Teve gente chorando na rua.'],
    ['feita:p11_tita', 'Os trilhos velhos de Brasaforja apitaram sozinhos. Uma vez só. Como quem se despede.'],
    ['feita:p12_devorador', 'As dunas de Miragem pararam. O deserto ficou parecendo uma foto. Seja lá o que for uma foto, foi você que falou.'],
  ['feita:p13_passageiro', 'Tinha um homem de guarda-chuva na praça ontem. Não chovia. Quando fui olhar, só tinha a poça.'],
    ['feita:p14_zefira', 'Zéfira desceu um pouco. Dois palmos. Os velhos dizem que é sinal de que ela perdoou alguém.'],
    ['selos:5', 'Uma mulher de asas vermelhas foi vista no Portão do Abismo. Ela só ficou olhando para o lado de cá. Uma hora inteira.'],
  ['feita:p18_general', 'A tal general... caiu? Que estranho. Esperava ficar mais contente.'],
    ['feita:p19_confissao', 'A luz da igreja piscou a noite toda. O irmão Anselmo disse que era a Guardiã chorando. Depois disse que era o pavio.'],
  ['ato:4', 'O céu para os lados de Umbral está da cor de televisão. Não sei o que é isso. Sonhei a palavra.'],
    ['ato:5', 'As sombras viraram sombra. Só sombra. Fiquei meia hora olhando a minha, de tão boazinha.'],
    ['final:ficar', 'Você FICOU. Quer dizer, eu sabia. Eu disse para todo mundo que sabia. Perdi cinco áureos, mas sabia.'],
  ['final:voltar', 'Espera. Você não tinha pegado o trem? ...Dormiu de novo, né. Não conto para ninguém.'],
];
const TEMPO = [['noite', 'Boa noite. Ande pelo lado das lanternas.'],
  ['noite', 'Hora em que gente boa dorme e gente interessante aparece. Qual das duas é você?'],
  ['chuva', 'Entra, entra. Molhad{o|a} assim você vira história de resfriado.'], ['dia', 'Dia bonito. Suspeito, mas bonito.']];
// O que se diz enquanto um evento do mundo (vida.js) acontece por perto
const EVENTO = {
  invasao: ['Fecha a porta! Não, abre! Não, espera eu entrar e AÍ fecha!', 'Conto com você. Eu conto daqui, de trás da janela.',
    'Elas têm medo de luz! Acende tudo! A conta eu vejo depois!'],
  chuva_estrelas: ['Olha para cima! Faz um pedido! Rápido! Não me conta!',
    'Minha avó dizia que cada uma é alguém voltando para casa. Hoje tem bastante gente na estrada.'],
  caravana: ['A caravana chegou! Já comprei três coisas de que não preciso. Vou voltar para a quarta.',
    'Dizem que o carroceiro aceita troca. Eu ofereci meu cunhado. Ele está pensando.'],
  festival: ['Hoje ninguém trabalha! Quer dizer, eu trabalho. Mas sorrindo.', 'Dança comigo? Eu não sei dançar. É por isso que preciso de testemunha.',
    'Cuidado com o ponche. O ponche venceu o ferreiro.'],
  rasgo: ['O céu está com a costura aberta. Ouviu? Barulho de trilho.', 'Vem um cheiro de chuva lá de cima. Meu gato não sai da janela.'],
  lua_rubra: ['Lua vermelha. Minha mãe mandava ficar em casa contando história. Eu obedeço mãe e lua.', 'Hoje até a minha sombra está de mau humor.'],
  dragao: ['Passou uma sombra do tamanho da rua. E a rua é grande!', 'Dragão! DRAGÃO! ...Desculpa. Eu queria muito ser {o primeiro|a primeira} a gritar.'],
};
// Conversas em balão: [reino ou papel ou null, condição ou null, [A, B, A, ...]]
const TROCAS = [
  [null, null, ['Você viu minhas chaves?', 'Na sua mão.', 'As outras.', 'Na outra mão.']], [null, null, ['Sonhei que voava.', 'E?', 'Acordei no telhado.']],
    [null, 'dia', ['Bom dia!', 'Prove.']], [null, 'noite', ['Ouviu isso?', 'Foi a minha barriga.', 'Rosna, a sua barriga?']],
  [null, 'chuva', ['Vai parar logo.', 'Você disse isso ontem.', 'E parou!', 'E voltou.']],
    [null, null, ['Emprestei meu balde.', 'Para quem?', 'Para nunca mais.']], [null, null, ['Se eu fosse um herói...', 'Você tem medo de galinha.',
    'De UMA galinha.']],
  [null, 'ato:1', ['Dizem que caiu gente do céu.', 'De novo?', 'Como assim "de novo"?', '...Nada. Coisa da minha avó.']],
    [null, 'selos:1', ['Quantos selos já foram?', 'Mais que ontem.', 'E a rainha?', 'Dormiu. Dez minutos. Teve festa.']],
    [null, 'ato:5', ['E agora?', 'Agora é segunda-feira.', 'Que maravilha.']],
  ['solaria', null, ['A muralha tem um olho.', 'É uma janela.', 'Que pisca?', 'É uma janela VELHA.']],
    ['solaria', null, ['Broa da Zulmira?', 'Última.', 'Metade?', 'Última é última.']], ['solaria', 'noite', ['A luz da rainha acendeu.', 'Ela nunca apaga.',
    'Então por que eu olho?', 'Porque sim. Eu também.']],
  ['hana', null, ['Novo haicai do daimyo.', 'É bom?', 'É... novo.']], ['hana', null, ['Aquela capivara está me julgando.', 'Ela julga todos.',
    'E o veredito?', 'Quer uma laranja.']], ['hana', null, ['Varri as pétalas.', 'Olha pra trás.', '...Vou varrer as pétalas.']],
  ['sylva', null, ['Passou aqui ontem.', 'Quem?', 'O cervo. Ou foi no século passado.', 'Foi ontem, então.']],
    ['sylva', null, ['Sua folha está amarela.', 'É charme.', 'É outono.', 'É CHARME.']],
    ['sylva', 'noite', ['A Árvore suspirou.', 'Ela sonha com o rapaz.', 'Que rapaz?', '...Não sei por que eu disse isso.']],
  ['nivea', null, ['Frio, né?', 'Hoje?', 'Em geral.', 'Ah. Sim.']], ['nivea', null, ['O gelo do lago estalou.', 'Aguenta.', 'Você pesou quanto?',
    'Ele AGUENTA.']], ['nivea', null, ['Quase cantei hoje.', 'Shh!', 'Quase!', 'Que música?', '...Aquela.']],
  ['forja', null, ['Pressão?', 'Boa.', 'Boa quanto?', 'Não me peça número perto do chefe.']],
    ['forja', null, ['Que horas são?', 'Oito.', 'E ontem, a essa hora?', 'Oito também. Consistente.']],
    ['forja', null, ['Greve amanhã?', 'Amanhã é folga.', 'Greve depois, então.']],
  ['miragem', null, ['Vinte.', 'Quinze.', 'Você nem sabe o que é.', 'Doze.']],
    ['miragem', null, ['A duna mudou de lugar.', 'Foi visitar a irmã.', 'Dunas têm irmãs?', 'Têm primas.']],
    ['miragem', 'noite', ['Conta uma história.', 'Verdadeira ou boa?', 'Boa.', 'Era uma vez eu, rico...']],
  ['zefira', null, ['Caiu meu chapéu.', 'Onde?', 'Em Alvorada, acho.']], ['zefira', null, ['Hoje balança mais.', 'É a baleia se coçando.', 'Na cidade?',
    'Onde mais?']], ['zefira', null, ['Você olha para baixo?', 'Só quando subo.', 'Você não desce?', 'Por isso.']],
  ['crianca', null, ['Tá com você!', 'Tá com você ao contrário!', 'Isso não existe!', 'Agora existe!']],
    ['crianca', null, ['Aposto que ele é herói.', 'Aposto que ele fede.', 'Pode ser os dois.']],
    ['mercador', null, ['Vendeu bem?', 'Vendi o banquinho.', 'O que você senta?', 'Por isso estou em pé.']],
  ['soldado', null, ['Turno de quem?', 'Seu.', 'E ontem?', 'Seu também. Você não reclamou.']],
];
const SOZINHO = {
  passa: ['Opa, desculpa!', 'Oi, viajante!', 'Cuidado com o degrau.', 'É {ele|ela}! ...Será?', 'Que roupa é essa?', 'Bom caminho!'],
    heroi: ['Obrigad{o|a} pela noite das sombras.', 'Minha filha quer ser você.', 'Olha! Do trem!', 'Hoje é por minha conta. Amanhã não.'],
  chuva: ['Atchim!', 'Que aguaceiro.', 'Corre que molha!'], noite: ['*boceja*', 'Já é tarde...', 'Shh. Tem gente dormindo.'],
    crianca: ['Pega! Pega!', 'Eu sou o dragão!', 'Um, dois, três... trinta! Lá vou eu!'], golpe: ['Ei! Guarda isso!', 'Calma, calma!', 'Minha orelha!',
    'Tem criança olhando!'],
};

// ================= 6. gerência: quem existe agora no mundo =================
const LONGE = 62, SOME = 82, MAX = 44; let G = null, marcas = [], donos = new Map(), vivos = new Map(), trocas = [], tT = 0, camada = null, jaVi = new Set();
const cont = {};                                                               // contadores de fala por pessoa
const dono = m => {                                                            // esta marca pertence a alguém com nome?
  if (m.quem) return m.quem; return donos.get(m.id) || null;
};
function novaObra(o) {
  const L = o.marcas.filter(m => m.t === 'npc').map(m => ({ ...m, obra: o.key, lx: m.x - o.x, lz: m.z - o.z })); if (!L.length) return;
  for (const k in Reg.npc) {
    const c = Reg.npc[k].cargo; if (!c || c.l !== o.key) continue; let b = null, bd = 1e9;
    for (const m of L) if (!m.quem && !donos.has(m.id) && m.papel === c.papel) {
      const d = Math.hypot(m.lx - c.perto[0], m.lz - c.perto[1]); if (d < bd) { bd = d; b = m; }
    }
    if (b) donos.set(b.id, k);
  }
  marcas = marcas.filter(m => m.id.split('#')[0] !== o.id).concat(L);
}
const olhaRot = r => Math.PI - (r || 0) * Math.PI / 2;                         // a frente da marca é +z girado
const visual = k => { const v = Reg.npc[k] && Reg.npc[k].visual; return typeof v === 'string' ? Personagem.prontos[v] : v; };
// Posto atual de um personagem com nome (no mundo, em coordenadas globais)
function posto(k) {
  const d = Reg.npc[k]; if (!d || !G) return null; const vis = d.visita && d.visita(G);
  if (vis || d.posto) {
    const p = vis || d.posto(G); if (!p) return null; const l = Historia.lugar(p.l);
    return l && { x: l.x + p.x + .5, y: Historia.yDe(l) + p.y, z: l.z + p.z + .5, dim: l.dim, olha: p.olha || 0, lugar: p.l };
  }
  for (const m of marcas) if (dono(m) === k) return { x: m.x, y: m.y, z: m.z, dim: G.dim, olha: olhaRot(m.rot), marca: m };
  const c = d.cargo, l = c ? Historia.lugar(c.l) : null;
  if (l) return { x: l.x + c.perto[0], y: Historia.yDe(l) + 1, z: l.z + c.perto[1], dim: l.dim, olha: 0, lugar: c.l, longe: true };
  for (const r in REINOS) if (REINOS[r].governa === k) {
    const q = Historia.lugar(REINOS[r].capital); return q && { x: q.x, y: Historia.yDe(q) + 1, z: q.z, dim: q.dim, longe: true };
  }
  if (k === 'nerine') { const q = Historia.lugar('santuario_astral'); return { x: q.x, y: q.y + 5, z: q.z + 8, dim: q.dim, longe: true }; } return null;
}
function cria(id, x, y, z, o) {
  const W = G.world; if (W.em(x, y, z) < 0) return null; const py = Historia.chao(x, y + .02, z, 4);
  const e = G.ents.cria('humano', x, py ?? y, z, { time: 'povo', invul: Infinity, vel: 1.5, anim: { mov: 'parado', vel: 0, fase: 0 }, idHist: id,
    casa: [x, py ?? y, z], tV: rnd(1, 5), ...o });
  if (!e) return null;
  e.yaw = o.yaw ?? 0; e.yawCasa = e.yaw; e.h = (e.visual && e.visual.altura || 1.7) + .04; vivos.set(id, e); return e;
}
const PARADOS = new Set(['mercador', 'ferreiro', 'alquimista', 'estalajadeiro', 'guilda', 'sabio', 'monge', 'curandeiro']);
function criaMarca(m) {
  const k = dono(m);
  if (k) {
    const d = Reg.npc[k]; if (!d || d.visita && d.visita(G)) return null;
    return cria(m.id, m.x, m.y, m.z, { npc: k, papel: d.papel, reino: d.reino || m.reino, nome: d.nome, titulo: d.titulo, visual: visual(k), voz: d.voz,
      loja: d.loja, yaw: olhaRot(m.rot), fixo: true, marca: m, ...(d.maos ? { maos: { ...d.maos } } : {}) });
  }
  const s = strSeed(m.id) ^ G.world.seed, rng = rngOf(s), v = Personagem.sorteia(rng, { reino: m.reino, papel: m.papel }), g = v.genero === 'f' ? 1 : 0,
    N = NOMES[m.reino] || NOMES.solaria, nome = N[g][Math.min(N[g].length - 1, rng() * N[g].length | 0)];
  if (m.eco) { v.extra = v.extra === 'nenhum' ? 'estatica' : v.extra + '+estatica'; }
  const lj = G.world.marcasPerto(m.x, m.z, 3.2, 'loja').find(q => Math.abs(q.y - m.y) < 2);
  return cria(m.id, m.x, m.y, m.z, { papel: m.papel || 'aldeao', reino: m.reino || 'solaria', nome, titulo: (TITULO[m.papel] || TITULO.aldeao)[g], visual: v,
    voz: m.papel === 'crianca' ? .92 : g ? .5 + rng() * .3 : .12 + rng() * .35, loja: lj ? lj.tipo : LOJA[m.papel] && LOJA[m.papel], yaw: olhaRot(m.rot),
    fixo: !!lj || PARADOS.has(m.papel), marca: m, eco: m.eco });
}
function povoa() {
  const P = G.player, W = G.world; if (typeof Personagem === 'undefined' || G.dim > 3) return; let n = 0;
  for (const [id, e] of vivos) {
    if (e.fora) { vivos.delete(id); continue; } const d = Math.hypot(e.x - P.x, e.z - P.z);
    if (d > SOME && !e.conversando) { e.fora = true; vivos.delete(id); }
  }
  // personagens que mudam de lugar com a história
  for (const k in Reg.npc) { const d = Reg.npc[k]; if (!d.posto && !d.visita) continue; const id = 'npc:' + k, e = vivos.get(id), p = d.posto || d.visita(G)
    ? posto(k) : null, dentro = temGrupo(k);
    if (e && (!p || dentro || Math.hypot(e.casa[0] - p.x, e.casa[2] - p.z) > 3) && !e.conversando && !e.escolta) {
      e.fora = true; vivos.delete(id); if (typeof Fx !== 'undefined' && Math.hypot(e.x - P.x, e.z - P.z) < 30) Fx.solta('luz', e.x, e.y + 1, e.z); continue;
    }
    if (e || !p || dentro || p.dim !== G.dim || Math.hypot(p.x - P.x, p.z - P.z) > LONGE || W.em(p.x, p.y, p.z) < 0) continue; if (Historia.acha(k)) continue;
    let y = Historia.chao(p.x, p.y, p.z, 6), x = p.x, z = p.z;
    if (y === null) { const q = Historia.espalha(p.x, p.y, p.z, 3); if (!q) continue; [x, y, z] = q; }
    const c = cria(id, x, y, z, { npc: k, papel: d.papel, reino: d.reino, nome: d.nome, titulo: d.titulo, visual: visual(k), voz: d.voz,
      yaw: p.olha, fixo: true, ...(d.maos ? { maos: { ...d.maos } } : {}) });
    if (c && k === 'lyra' && A('p01_queda')) moita(c); if (++n >= 2) return; }
  if (vivos.size >= MAX) return; const L = [];
  for (const m of marcas) {
    if (vivos.has(m.id)) continue; const d = Math.hypot(m.x - P.x, m.z - P.z) + Math.abs(m.y - P.y) * .4 - (dono(m) ? 12 : 0); if (d < LONGE) L.push([d, m]);
  }
  // poucos por vez, para não engasgar
  L.sort((a, b) => a[0] - b[0]); for (const [, m] of L) { if (vivos.size >= MAX || n >= 3) break; if (criaMarca(m)) n++; }
}
// A moita onde Lyra está "patrulhando": folhas em volta dela, aberta só do lado da estrada
function moita(e) {
  const W = G.world, f = Historia.flags; if (f.moita || W.dim === DIM.palco) return; f.moita = 1;
  const X = Math.floor(e.x), Y = Math.floor(e.y), Z = Math.floor(e.z);
  for (let z = -2; z <= 1; z++) for (let x = -2; x <= 2; x++) { if ((!x && z > -1) || Math.abs(x) + Math.abs(z) > 3) continue; const alt = Math.abs(x) < 2
    && z < 1 && z > -2 ? 2 : 1;
    for (let y = 0; y < alt; y++) {
      const b = W.get(X + x, Y + y, Z + z); if (b > 0 && SOLID[b]) continue; if (!W.get(X + x, Y + y - 1, Z + z)) break;
      W.set(X + x, Y + y, Z + z, ID[y ? 'folha' : (x + z) & 1 ? 'folha' : 'folha_betula']);
    }
    }
}
const temGrupo = k => Historia.noGrupo(k);

// ================= 7. jeito de andar e olhar (vida.js pode assumir marcando e.rotina) =================
function comporta(e, dt) {
  const P = G.player, a = e.anim, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), W = G.world; if (e.escolta) return;
  if (e.conversando) {
    e.vx = e.vz = 0; a.mov = 'parado'; a.vel = 0; G.ents.vira(e, dx, dz, dt, 7); a.olhaY = clamp(angDif(Math.atan2(-dx, -dz), e.yaw), -1, 1);
    a.olhaP = clamp((P.y + P.eye - e.y - e.h * .9) / Math.max(1, d), -.5, .5); return;
  }
  const perto = d < 6.5 && Math.abs(P.y - e.y) < 3, dy = angDif(Math.atan2(-dx, -dz), e.yaw); a.olhaY = perto && Math.abs(dy) < 1.9 ? clamp(dy, -1, 1) : 0;
  a.olhaP = perto ? clamp((P.y + 1.5 - e.y - e.h * .9) / Math.max(1, d), -.4, .4) : 0;
  if (e.gestoN) { e.gestoK += dt / 1.5; a.acao = e.gestoN; a.k = Math.min(1, e.gestoK); if (e.gestoK >= 1) { e.gestoN = null; a.acao = undefined; } }
  if (e.falandoB) { a.falando = true; } else if (!e.conversando) a.falando = false;
  if (e.rotina) return; e.tV -= dt;
  if (perto && d < 3.2 && !e.anda) {
    if (Math.abs(dy) > .9) G.ents.vira(e, dx, dz, dt, 3); if (!jaVi.has(e.idHist)) { jaVi.add(e.idHist); if (e.npc || Math.random() < .3) gesto(e, 'acena'); }
  }
  else if (!e.anda && e.fixo && Math.abs(angDif(e.yawCasa, e.yaw)) > .1) e.yaw += clamp(angDif(e.yawCasa, e.yaw), -2 * dt, 2 * dt);
  if (e.anda) {
    const [tx, tz, v] = e.anda, qx = tx - e.x, qz = tz - e.z; G.ents.anda(e, qx, qz, v, dt, 6);
    const fx = e.x - Math.sin(e.yaw) * .7, fz = e.z - Math.cos(e.yaw) * .7, chao = W.em(fx, e.y - .4, fz) > 0 || W.em(fx, e.y - 1.2, fz) > 0;
    if (!chao) { e.vx = e.vz = 0; } G.ents.fisica(e, dt, false); a.vel = Math.hypot(e.vx, e.vz); a.fase = e.andou;
    a.mov = a.vel > 3.4 ? 'corre' : a.vel > .25 ? 'anda' : 'parado';
    if (Math.hypot(qx, qz) < .5 || e.wall || !chao || e.tV < -6) { e.anda = null; e.tV = rnd(1.5, 6); }
  } else {
    if (e.vx || e.vz || !e.assentou) {
      G.ents.para(e, dt); G.ents.fisica(e, dt, false); if (e.was) e.assentou = true; if (Math.hypot(e.vx, e.vz) < .05) e.vx = e.vz = 0;
    }
    a.mov = 'parado'; a.vel = 0;
    if (e.tV < 0) { e.tV = rnd(2, 7); const cr = e.papel === 'crianca', r = cr ? 8 : 5; if (e.fixo || (d < 3.5 && !cr)) {
      if (Math.random() < .35 && !e.gestoN) gesto(e, e.papel === 'ferreiro' ? 'martela' : sorteia(['pensa', 'pensa', 'acena', 'pega'])); return; }
      const an = rnd(0, 6.28), R = rnd(1.5, r), tx = e.casa[0] + Math.cos(an) * R, tz = e.casa[2] + Math.sin(an) * R;
      if (W.livre(e.x, e.y + .7, e.z, tx, e.y + .7, tz)) {
        const y = Historia.chao(tx, e.y, tz, 1); if (y !== null && Math.abs(y - e.y) < 1.1) { e.anda = [tx, tz, cr ? 4.2 : 1.5]; e.tV = 1; }
      }
      }
  }
}
const gesto = (e, n) => { e.gestoN = n; e.gestoK = 0; };

// ================= 8. balões e sinais (HTML por cima do mundo) =================
const CSS = `#hist-camada{position:fixed;inset:0;z-index:8;pointer-events:none;overflow:hidden;contain:strict}.semhud #hist-camada,body:not([data-estado=jogo]):not([data-estado=dialogo]) #hist-camada{visibility:hidden}
.balao{position:absolute;left:0;top:0;will-change:transform}.balao>p{position:absolute;left:0;bottom:0;transform:translateX(-50%);width:max-content;max-width:230px;margin:0;padding:7px 14px 8px;font:700 14.5px/1.28 var(--f-texto);color:#221a3c;background:#fffdf4;border:2px solid #221a3c;border-radius:16px 16px 16px 5px;text-align:center;box-shadow:0 3px 0 rgba(20,14,50,.28);animation:balao .22s var(--mola,ease-out) both}
.balao>p::after{content:"";position:absolute;left:50%;bottom:-9px;width:14px;height:9px;margin-left:-7px;background:#221a3c;clip-path:polygon(0 0,100% 0,42% 100%)}.balao>p::before{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:7px;margin-left:-4.6px;background:#fffdf4;clip-path:polygon(0 0,100% 0,42% 100%);z-index:1}
.balao.crianca>p{border-radius:20px;color:#7a2f55}.balao.noite>p{background:#e9ecff}
@keyframes balao{from{opacity:0;transform:translateX(-50%) translateY(8px) scale(.7)}}
.sinal{position:absolute;left:0;top:0;will-change:transform}.sinal>svg{position:absolute;left:-19px;top:-42px;width:38px;height:42px;overflow:visible;filter:drop-shadow(0 2px 2px rgba(10,8,40,.55));animation:sinal 1.7s ease-in-out infinite alternate}@keyframes sinal{to{transform:translateY(-5px)}}`;
const LOSANGO = (c1, c2,
  miolo) => `<svg viewBox="0 0 38 42" aria-hidden="true"><path d="M19 1 36 19 19 41 2 19Z" fill="#1b1540"/><path d="M19 4.5 32.5 19 19 37 5.500 19Z" fill="${c1}"/><path d="M19 4.500 32.500 19H5.500Z" fill="${c2}"/>${miolo}</svg>`;
const EXCLAMA = '<path d="M16.300 10h5.400l-1.200 11h-3z" fill="#1b1540"/><circle cx="19" cy="25" r="2.600" fill="#1b1540"/>',
  FALA = '<circle cx="12.500" cy="19" r="2.500" fill="#1b1540"/><circle cx="19" cy="19" r="2.500" fill="#1b1540"/><circle cx="25.500" cy="19" r="2.500" fill="#1b1540"/>';
const DESENHO = { missao: LOSANGO('#f0b63c', '#ffe9a8', EXCLAMA), entrega: LOSANGO('#46b9ea', '#c4f2ff', FALA) };
const baloes = [], sinais = new Map();                                         // baloes: { e, t, dur, el }
function abreCamada() {
  if (camada || typeof document === 'undefined') return camada; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  camada = document.createElement('div'); camada.id = 'hist-camada'; document.body.appendChild(camada); return camada;
}
// Mundo → tela. Devolve [x, y, distância] ou null se está atrás da câmera
function projeta(x, y, z) {
  const c = G.cam0, f = G.camDir, dx = x - c[0], dy = y - c[1], dz = z - c[2], n = Math.hypot(f[0], f[2]) || 1e-4, rx = -f[2] / n, rz = f[0] / n,
    ux = -rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1], w = dx * f[0] + dy * f[1] + dz * f[2];
  if (w < .3) return null;
  const T = Math.tan((G.vfov || 1.22) / 2), W = innerWidth, H = innerHeight, k = H / 2 / T / w;
  return [W / 2 + (dx * rx + dz * rz) * k, H / 2 - (dx * ux + dy * uy + dz * uz) * k, w];
}
function balao(e, t, dur) {
  if (!abreCamada() || !e) return null; const v = baloes.find(b => b.e === e); if (v) tiraBalao(v); if (baloes.length > 5) tiraBalao(baloes[0]);
  const el = document.createElement('div'), p = document.createElement('p');
  el.className = 'balao' + (e.papel === 'crianca' ? ' crianca' : '') + (Historia.noite() ? ' noite' : ''); p.textContent = Historia.texto(t);
  el.appendChild(p); camada.appendChild(el);
  const b = { e, t: 0, dur: dur || 1.5 + t.length * .055, el }; baloes.push(b); e.falandoB = true; return b;
}
function tiraBalao(b) { b.el.remove(); b.e.falandoB = false; const i = baloes.indexOf(b); if (i >= 0) baloes.splice(i, 1); }
function pintaCamada(dt) {
  const viva = G.state === 'jogo';
  for (const b of baloes.slice()) {
    b.t += dt; if (b.t > b.dur || b.e.fora || !viva) { tiraBalao(b); continue; } const q = projeta(b.e.x, b.e.y + b.e.h + .32, b.e.z), c = G.cam0;
    if ((b.tv = (b.tv || 0) - dt) < 0) { b.tv = .25; b.vis = G.world.livre(c[0], c[1], c[2], b.e.x, b.e.y + b.e.h + .1, b.e.z); }
    if (!q || q[2] > 22 || !b.vis) { b.el.style.display = 'none'; continue; } b.el.style.display = ''; const s = clamp(1.25 - q[2] * .035, .62, 1.05);
    b.el.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) scale(${s.toFixed(3)})`;
    b.el.style.opacity = clamp((b.dur - b.t) * 5, 0, 1).toFixed(2);
  }
  for (const [e, s] of sinais) {
    const q = s.vis && !e.fora && viva && projeta(e.x, e.y + e.h + (e.falandoB ? 1 : .34), e.z); if (!q) { s.el.style.display = 'none'; continue; }
    s.el.style.display = '';
    s.el.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) scale(${clamp(1.15 - q[2] * .016, .5, 1).toFixed(3)})`;
  }
}
function atualizaSinais() {
  if (!abreCamada()) return; const P = G.player, quer = new Map();
  for (const e of G.ents.list) {
    if (e.tipo !== 'humano' || e.fora) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d > 46) continue; const s = Historia.sinal(e);
    e.marcaMissao = s || null; if (s) quer.set(e, s);
  }
  // gente do povo: só os mais perto
  const soltos = [...quer.keys()].filter(e => !e.npc && !e.comp && e.papel !== 'guilda').sort((a, b) => Math.hypot(a.x - P.x,
    a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
  for (const e of soltos.slice(4)) { quer.delete(e); e.marcaMissao = null; }
  for (const [e, s] of sinais) if (quer.get(e) !== s.tipo) { s.el.remove(); sinais.delete(e); }
  for (const [e, t] of quer) {
    let s = sinais.get(e);
    if (!s) {
      const el = document.createElement('div'); el.className = 'sinal'; el.innerHTML = DESENHO[t] || DESENHO.missao; camada.appendChild(el);
      sinais.set(e, s = { el, tipo: t });
    }
    const c = G.cam0; s.vis = Math.hypot(e.x - P.x, e.z - P.z) < 9 || G.world.livre(c[0], c[1], c[2], e.x, e.y + e.h + .5, e.z);
  }
}
// Papo entre vizinhos e exclamações
const serve = (c, e) => !c || c === e.papel || c === e.reino;
function conversinhas(dt) {
  for (const t of trocas.slice()) { t.t -= dt; if (t.t > 0) continue; const e = t.i % 2 ? t.b : t.a;
    if (t.i >= t.L.length || t.a.fora || t.b.fora || t.a.conversando || t.b.conversando) { t.a.troca = t.b.troca = null;
    trocas.splice(trocas.indexOf(t), 1); continue; }
    const b = balao(e, t.L[t.i]); t.t = (b ? b.dur : 2) + .25; t.i++; if (!e.gestoN && Math.random() < .4) gesto(e, sorteia(['pensa', 'ri', 'acena'])); }
  tT -= dt; if (tT > 0) return; tT = 2.6; if (document.querySelector('#baloes .gb:not(.povo)')) return; const P = G.player, L = [];
  for (const e of vivos.values()) if (!e.troca && !e.conversando && !e.falandoB && Math.hypot(e.x - P.x, e.z - P.z) < 17
    && Math.abs(e.y - P.y) < 4) L.push(e);
  if (!L.length) return;
  if (trocas.length < 2) for (const a of L) { const b = L.find(q => q !== a && Math.hypot(q.x - a.x, q.z - a.z) < 4.6 && Math.abs(q.y - a.y) < 2
    && G.world.livre(a.x, a.y + 1.2, a.z, q.x, q.y + 1.2, q.z)); if (!b || Math.random() < .35) continue;
    const T = TROCAS.filter(([c, q]) => serve(c, a) && serve(c, b) && (!q || Historia.cond(q)(G))), esp = T.filter(q => q[0]),
      t = sorteia(esp.length && Math.random() < .65 ? esp : T);
    if (!t) continue; const tr = { a, b, L: t[2], i: 0, t: 0 }; a.troca = b.troca = tr; a.anda = b.anda = null; a.tV = b.tV = 12;
    if (!a.fixo) a.yaw = Math.atan2(a.x - b.x, a.z - b.z); if (!b.fixo) b.yaw = Math.atan2(b.x - a.x, b.z - a.z); trocas.push(tr); return; }
  if (Math.random() < .4) {
    const e = sorteia(L), d = Math.hypot(e.x - P.x, e.z - P.z); if (d > 9) return;
    const q = e.papel === 'crianca' ? 'crianca' : typeof Clima !== 'undefined' && Clima.chove > .4 && Math.random() < .5 ? 'chuva' : Historia.noite()
      && Math.random() < .5 ? 'noite' : Historia.estado('p05_rainha') === 'feita' && Math.random() < .5 ? 'heroi' : 'passa';
    if (!e.npc) balao(e, sorteia(SOZINHO[q]));
  }
}

// ================= 9. a conversa certa para cada um =================
const passa = L => (L || []).filter(q => typeof q === 'string' || Historia.cond(q[0])(G)).map(q => typeof q === 'string' ? q : q[1]);
// sem repetir até dar a volta
const gira = (id, L) => { if (!L.length) return '...'; const n = cont[id] = (cont[id] ?? Math.abs(strSeed(id) % 7)) + 1; return L[n % L.length]; };
function escolhe(k, e) { return k && Reg.npc[k] ? comNome(k, e) : e ? doPovo(e) : null; }
function comNome(k, e) {
  const d = Reg.npc[k], H = Historia, passos = [], ofertas = [];
  for (const q of H.ativas()) { const p = H.passoDe(q); if (p && p.npc === k && p.dialogo && !p.cena) passos.push([q, p]); }
  for (const q in Reg.missao) if (Reg.missao[q].dada === k && Reg.missao[q].oferta && H.podeAceitar(q)) ofertas.push(q);
  passos.sort((a, b) => (Reg.missao[b[0]].tipo === 'principal') - (Reg.missao[a[0]].tipo === 'principal'));
  if (passos.length === 1 || passos.length && Reg.missao[passos[0][0]].tipo === 'principal') return passos[0][1].dialogo;
  const v = H.estadoSalvo.visto; if (!passos.length && d.dialogo && !v['d:' + d.dialogo] && (d.papel !== 'companheiro' || H.conhece(k))) return d.dialogo;
  const op = [];
  for (const [q, p] of passos) op.push({ t: p.tema || Reg.missao[q].nome, dlg: p.dialogo });
  for (const q of ofertas) op.push({ t: Reg.missao[q].tema || 'Precisa de ajuda?', dlg: Reg.missao[q].oferta });
  if (d.papel === 'guilda' && H.quadro) op.push(...H.quadro.opcoes(e));
  if (d.loja || e && e.loja) op.push({ t: 'Quero ver as mercadorias.', faz: () => H.abreLojaDepois(e), vai: null });
  if (d.papel === 'companheiro' && H.conhece(k) && !temGrupo(k) && !(e && e.comp)) op.push({ t: 'Vem comigo?', vai: 'vem' });
  for (const [t, dl, c] of d.papo || []) if (!c || H.cond(c)(G)) op.push({ t, dlg: dl }); if (op.length) op.push({ t: 'Até mais.', vai: null });
  return { inicio: 'oi', nos: { oi: { quem: k, expr: 'feliz', fala: gira(k, d.oi ? preferir(d.oi) : ['...']), vai: null, opcoes: op },
    vem: { quem: k, expr: 'riso', fala: VEM[k] || 'Vamos.', vai: null, faz: () => H.ACOES.entra(k) } } };
}
const VEM = { lyra: 'Vou! Já fui! Espera, minha espada. Pronto, vou!', kaede: 'Hm. Você paga o jantar.',
  tobias: 'Parafuso, pega a mala! Não ESSA mala, essa faz bum!', nyx: 'Que remédio. Alguém precisa narrar os seus erros.', soren: 'Claro. Levo o chá.' };
// Fala ligada ao momento (passo de missão, chegada fora de hora) vence as outras
const preferir = L => { const agora = L.filter(q => typeof q !== 'string' && /^(passo:|ativa:|!)/.test(q[0]) && Historia.cond(q[0])(G)).map(q => q[1]);
  if (agora.length) return agora;
  const c = L.filter(q => typeof q !== 'string' && Historia.cond(q[0])(G)).map(q => q[1]);
  return c.length ? c.concat(passa(L.filter(q => typeof q === 'string')).slice(0, 2)) : passa(L); };
let evento = null;
Bus.on('evento-mundo', q => { evento = q && !q.acabou && EVENTO[q.tipo] && G ? { tipo: q.tipo, x: q.x, z: q.z, ate: G.t + (q.dur || 180) } : null; });
const eventoPerto = e => evento && G.t < evento.ate && Math.hypot(evento.x - e.x, evento.z - e.z) < 220 ? EVENTO[evento.tipo] : null;
function doPovo(e) {
  const H = Historia, id = e.idHist || 'e' + e.id, cr = e.papel === 'crianca', pr = passa(PAPEIS[e.papel] || PAPEIS.aldeao), tp = passa(TEMPO),
    nv = passa(NOVAS).slice(-6), rn = REINO[e.reino] || REINO.solaria, op = [], ev = eventoPerto(e);
  if (e.escolta) return { inicio: 'oi',
    nos: { oi: { quem: '@', expr: 'feliz', fala: gira(id, ['Estou logo atrás. Bem atrás. Bem perto, mas atrás.',
    'Falta muito? Não que eu esteja contando. Mil e duzentos passos.', 'Se aparecer bicho, eu grito. Já fico avisando.']), vai: null } } };
  const pool = [...pr, ...pr, ...tp, ...(cr ? [] : rn.slice(0, 2)), ...(nv.length ? [nv[nv.length - 1]] : [])];
  if (e.papel === 'guilda' && H.quadro) op.push(...H.quadro.opcoes(e));
  if (e.loja) op.push({ t: 'O que tem para vender?', faz: () => H.abreLojaDepois(e), vai: null });
  const ps = H.ativas().map(q => [q, H.passoDe(q)]).filter(([, p]) => p && p.papel && [].concat(p.papel).includes(e.papel)
    && (!p.reino || p.reino === e.reino));
  for (const [q, p] of ps) if (!H.jaFalou(q, id)) op.unshift({ t: p.tema || Reg.missao[q].nome, dlg: p.dialogo });
  if (!cr) {
    if (nv.length) op.push({ t: 'Quais são as novidades?', vai: 'nova' });
    op.push({ t: e.papel === 'soldado' ? 'Como anda a ronda?' : 'Como é viver aqui?', vai: 'vida' });
  }
  if (op.length) op.push({ t: 'Até mais.', vai: null });
  return { inicio: 'oi', nos: { oi: { quem: '@', expr: ev ? 'surpreso' : cr ? 'riso' : 'feliz', fala: ev ? gira(id + 'v' + evento.tipo, ev) : gira(id, pool),
    vai: null, opcoes: op }, nova: { quem: '@', expr: 'surpreso', fala: gira(id + 'n', nv), vai: null }, vida: { quem: '@', expr: 'neutro',
    fala: gira(id + 'v', rn), vai: null } } };
}
// Morador mais perto com um destes ofícios, sem contar quem já foi atendido: primeiro quem está à vista, depois as casas
function alguem(papeis, reino, ja = {}) {
  const P = G.player, L = [].concat(papeis), serve_ = (p, r, id) => L.includes(p) && (!reino || reino === r) && !ja[id]; let b = null, bd = 90;
  for (const [id, e] of vivos) if (!e.npc && !e.fora && !e.oculto && !e.semPapo && serve_(e.papel, e.reino, id)) {
    const d = Math.hypot(e.x - P.x, e.z - P.z) + Math.abs(e.y - P.y); if (d < bd) { bd = d; b = e; }
  }
  if (!b) {
    bd = 1e9;
    for (const m of marcas) if (!dono(m) && !vivos.has(m.id) && serve_(m.papel, m.reino, m.id)) {
      const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; b = m; }
    }
  }
  return b && { x: b.x, y: b.y, z: b.z, dim: G.dim, r: 4 };
}
// Balcão de guilda mais perto (para entregar contratos)
function guildaPerto() {
  const P = G.player; let b = null, bd = 1e9;
  for (const m of marcas) if (m.papel === 'guilda') { const d = Math.hypot(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; b = m; } }
  if (b) return { x: b.x, y: b.y, z: b.z, dim: G.dim, r: 3 }; const p = posto('brites'); return p && { ...p, r: 3 };
}

// Coisa de missão: um item de verdade pousado no lugar onde se usa a tecla E
Reg.bicho.hist_coisa = { nome: 'Achado', w: .2, h: .5, time: 'neutro', intocavel: 1, step: 0, hp: 1, peso: 0, ia() {},
  desenha(e, R, cam, g) { const L = g.world.light(e.x, e.y + .5, e.z).slice(); L[3] = Math.max(L[3], .25);
    g.itemMini(R, X34.ry(X34.at(e.x - cam[0], e.y - cam[1] + .55 + Math.sin(e.idade * 2) * .07, e.z - cam[2]), e.idade * 1.1), e.coisa, L, .52); } };

// ================= 10. tecla E e sistema =================
function candidatos(P) {
  const L = [];
  for (const e of G.ents.list) { if (e.fora || e.morto || e.remoto && !e.comp || (e.tipo !== 'humano' && !e.comp) || e.time === 'monstro' || e.time === 'chefe'
    || e.semPapo) continue; const d = Math.abs(e.x - P.x) + Math.abs(e.z - P.z); if (d > 6 || Math.abs(e.y - P.y) > 2.6) continue;
    const s = Historia.sinal(e);
    L.push({ rotulo: 'Conversar', nome: Historia.texto(e.nome || e.npc && Reg.npc[e.npc].nome || e.comp && Reg.npc[e.comp] && Reg.npc[e.comp].nome
      || 'Habitante'), x: e.x, y: e.y + e.h * .7, z: e.z, raio: 3, prio: s === 'entrega' ? 2.5 : e.comp ? s ? 0 : -1 : s ? 2 : 1, ent: e,
      usa: () => Historia.conversa(e) });
    }
  for (const q of leituras(P)) L.push(q); return L;
}
function leituras(P) {
  const L = [], H = Historia, LO = povo.leitura; if (!LO) return L;
  for (const m of G.world.marcasPerto(P.x, P.z, 5, 'segredo')) {
    if (Math.abs(m.y - P.y) > 3) continue; const q = LO.segredo(m);
    if (q) L.push({ rotulo: q.rotulo || 'Examinar', nome: q.nome, x: m.x, y: m.y + .7, z: m.z, raio: 3, prio: 1.5, usa: () => q.usa(m) });
  }
  const h = G.aim && G.aim.h;
  if (h && G.state === 'jogo') {
    const q = LO.bloco(h); if (q) L.push({ rotulo: q.rotulo, nome: q.nome, x: h.x + .5, y: h.y + .5, z: h.z + .5, raio: 3.4, prio: 0, usa: q.usa });
  }
  return L;
}
Reg.sistema.push({
  nome: 'povo', ordem: 54,
  inicia(g) {
    G = g; Bus.on('obra', novaObra); Bus.on('mundo', () => this.limpa()); Bus.on('dimensao', () => this.limpa());
    Reg.bicho.humano.interage = e => e.time !== 'monstro' && Historia.conversa(e); Reg.bicho.humano.rotulo = 'Conversar'; abreCamada();
  },
  novo(g) { G = g; this.limpa(); jaVi = new Set(); evento = null; },
  limpa() {
    marcas = []; donos.clear(); vivos.clear(); trocas = []; for (const b of baloes.slice()) tiraBalao(b); for (const [, s] of sinais) s.el.remove();
    sinais.clear();
  },
  atualiza(g, dt) {
    if (G.state === 'titulo') return;
    for (const e of vivos.values()) { if (Math.abs(e.x - G.player.x) > 55 || Math.abs(e.z - G.player.z) > 55) continue; comporta(e, dt); }
    if (G.state === 'jogo') {
      conversinhas(dt); const a = G.player.anim;
      if (a && /^golpe/.test(a.acao || '') && a.acao !== this.ga) for (const e of vivos.values()) if (!e.falandoB && Math.hypot(e.x - G.player.x,
        e.z - G.player.z) < 2.2 && Math.random() < .5) { balao(e, sorteia(SOZINHO.golpe)); gesto(e, 'dor'); break; }
      this.ga = a && a.acao;
    }
  },
  devagar(g) { if (!G.ready || !['jogo', 'dialogo', 'cena'].includes(G.state)) return; povoa(); atualizaSinais(); },
  hud(g, dt) { if (camada) pintaCamada(dt); },
});
// Ninguém fica dentro de ninguém: quem parou no lugar de outra pessoa dá um passo para o lado. Sentinela de posto não sai do lugar; os outros saem
const FOLGA = .74, sentado = e => /senta|deita/.test(e.anim && e.anim.mov || ''), firme = e => e.guarda && !(e.rota && e.rota.length > 1) && !e.alvo ? 0 : e.fixo && !e.escolta ? .35 : 1;
Reg.sistema.push({ nome: 'espaco', ordem: 58, atualiza(g, dt) {
  if (g.state !== 'jogo' && g.state !== 'dialogo') return; const P = g.player, W = g.world, L = [];
  for (const e of g.ents.list) if (e.visual && e.anim && !e.morto && !e.fora && !e.oculto && !e.montado && !e.remoto && !e.voa && Math.abs(e.x - P.x) < 34 && Math.abs(e.z - P.z) < 34 && !sentado(e)) L.push(e);
  const cabe = (e, x, z) => !W.hit(x, e.y + .04, z, .27, 1.6) && (W.em(x, e.y - .4, z) > 0 || W.em(x, e.y - 1.2, z) > 0);
  const move = (e, x, z) => { if (cabe(e, e.x + x, e.z + z)) { e.x += x; e.z += z; return true; } return false; };
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > FOLGA || Math.abs(a.y - b.y) > 1.4) continue; let p = firme(a), q = firme(b); if (!p && !q) q = 1;
    if (d < .06) { const y = (a.id * 2.4 + b.id) % 6.283; dx = Math.cos(y); dz = Math.sin(y); d = 1; } dx /= d; dz /= d; const s = Math.min(FOLGA + .02 - Math.min(d, FOLGA), 1.7 * dt), k = s / (p + q);
    for (const [e, f, l] of [[a, p * k, -1], [b, q * k, 1]]) { if (!f) continue;       // sem espaço para trás, desliza de lado
      if (!move(e, dx * f * l, dz * f * l) && !move(e, -dz * f, dx * f)) move(e, dz * f, -dx * f); if (f > .004 && e.anim.mov === 'parado') { e.anim.mov = 'anda'; e.anim.vel = 1.3; e.anim.fase = (e.anim.fase || 0) + f; } }
  } } });
const povo = Historia.povo = { NOMES, TITULO, PAPEIS, REINO, NOVAS, TROCAS, LORE: {}, leitura: null, visual, posto, alguem, escolhe, candidatos, guildaPerto,
  balao, gesto, projeta, get vivos() { return vivos; }, get marcas() { return marcas; }, dono };
})();
